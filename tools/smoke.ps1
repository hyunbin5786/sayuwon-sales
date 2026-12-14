# 전 화면 자동 점검 — 명령 하나로 모든 화면을 가짜 DB(?mock=1)로 열어 오류 · 빈 화면 · 주요 동작을 본다 (CLAUDE.md 6절 「고칠 때」 2번 · 2026-12-10)
#   실행:        powershell -ExecutionPolicy Bypass -File tools\smoke.ps1
#   한 화면만:   … -Page group.html          (이름 일부도 됨: -Page group)
#   오류만 빨리: … -Quick                    (주요 동작은 누르지 않고 열리는지 · 오류만)
#   이미 띄운 서버 쓰기: … -Port 8767        (안 주면 빈 번호로 tools\serve.ps1 을 스스로 띄웠다가 끔)
#   종료 코드: 0 = 모두 통과 · 1 = 실패한 화면이 있음 · 2 = 점검을 돌리지 못함 (브라우저 · 서버를 못 띄움)
#
# 하는 일: 이 PC 의 Edge(없으면 Chrome)를 화면 없이 띄워(새로 설치하는 것 없음) 화면마다
#   ① 자바스크립트 오류 (잡히지 않은 예외 · console.error · 못 불러온 파일 404)  ② 머리줄 · 본문이 그려졌는지  ③ 가짜 DB 인지 (SY_DB_NAME = 「시험용 가짜 DB」)
#   ④ 주요 동작 — tools\smoke-list.json 의 줄 (화면 · 누를 것 · 보여야 할 것). 기능을 만들면 그 파일에 한 줄 더한다
# 안전: 주소는 늘 localhost + ?mock=1 (MockUrl 한 곳에서만 만든다) · 테스트 · 배포 서버(workers.dev)로 가는 요청은 브라우저에서 아예 막는다 · 가짜 DB 가 아닌 화면은 실패로 적고 아무것도 누르지 않는다
#   로그인은 가짜 DB 전용 「테스트」 · 점검용 브라우저 프로필은 저장소 밖 임시 폴더에 만들고 끝나면 지운다 (점검이 만든 것은 그 안에만 남는다)
param([string]$Page = '', [switch]$Quick, [int]$Port = 0)
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}   # 한글 출력이 어디서 돌려도 깨지지 않게
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$total = [Diagnostics.Stopwatch]::StartNew()
function FreePort { $l = New-Object Net.Sockets.TcpListener([Net.IPAddress]::Loopback, 0); $l.Start(); $p = $l.LocalEndpoint.Port; $l.Stop(); $p }
function Http([string]$u) { try { $wc = New-Object Net.WebClient; $wc.Encoding = [Text.Encoding]::UTF8; $s = $wc.DownloadString($u); $wc.Dispose(); $s } catch { $null } }
function JsStr([string]$s) { '"' + ($s -replace '\\', '\\' -replace '"', '\"' -replace "`r", '' -replace "`n", '\n') + '"' }   # 글자 → 자바스크립트 글자

# ---- 점검할 화면 ----
$pages = @(Get-ChildItem -LiteralPath $root -Filter '*.html' -File | Sort-Object Name | ForEach-Object { $_.Name })
foreach ($x in 'document/index.html', 'document/request.html', 'tools/export.html', 'tools/restore.html') { if (Test-Path -LiteralPath (Join-Path $root $x)) { $pages += $x } }
if ($Page) { $want = $Page -replace '\\', '/'; $pages = @(if ($pages -contains $want) { $want } else { $pages | Where-Object { $_ -like "*$want*" } }); if (-not $pages.Count) { "그런 화면이 없습니다: $Page"; exit 2 } }
$listFile = Join-Path $PSScriptRoot 'smoke-list.json'; $acts = @()
if (-not $Quick -and (Test-Path -LiteralPath $listFile)) { try { $acts = @((Get-Content -LiteralPath $listFile -Raw -Encoding UTF8 | ConvertFrom-Json).checks) } catch { "tools\smoke-list.json 을 읽지 못했습니다 (쉼표 · 따옴표 확인): $($_.Exception.Message)"; exit 2 } }

# ---- 브라우저 찾기 ----
$browser = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe") | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
if (-not $browser) { '점검을 돌리지 못했습니다: 이 PC 에서 Edge · Chrome 을 찾지 못했습니다 (Windows 에 기본으로 있는 Edge 가 지워졌는지 확인해 주세요).'; exit 2 }

$server = $null; $proc = $null; $ws = $null; $code = 2
$profile = Join-Path ([IO.Path]::GetTempPath()) ('sayuwon-smoke-' + [Guid]::NewGuid().ToString('N').Substring(0, 10))
try {
  # ---- 로컬 서버 ----
  if ($Port) { if (-not (Http "http://localhost:$Port/index.html")) { "점검을 돌리지 못했습니다: http://localhost:$Port/ 에 서버가 없습니다 (-Port 를 빼면 스스로 띄웁니다)."; exit 2 } }
  else { $Port = FreePort
    $server = Start-Process powershell -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$PSScriptRoot\serve.ps1`"", '-Port', $Port -WindowStyle Hidden -PassThru
    $ok = $false; for ($i = 0; $i -lt 60 -and -not $ok; $i++) { Start-Sleep -Milliseconds 250; $ok = [bool](Http "http://localhost:$Port/index.html") }
    if (-not $ok) { '점검을 돌리지 못했습니다: 로컬 서버(tools\serve.ps1)를 띄우지 못했습니다.'; exit 2 } }
  $base = "http://localhost:$Port/"
  # 주소를 만드는 곳은 여기 하나 — 늘 localhost · 늘 ?mock=1 (가짜 DB). 다른 주소로는 열지 않는다
  function MockUrl([string]$rel) { if ($rel -match '^[a-z]+:|^//|\.\.') { throw "점검 도구는 이 폴더의 화면만 엽니다: $rel" }; $base + $rel + $(if ($rel.Contains('?')) { '&' } else { '?' }) + 'mock=1' }

  # ---- 브라우저 (화면 없이 · 따로 쓰는 임시 프로필) ----
  $dbg = FreePort
  $proc = Start-Process -FilePath $browser -ArgumentList '--headless=new', "--remote-debugging-port=$dbg", "--user-data-dir=`"$profile`"", '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--window-size=1400,900', 'about:blank' -PassThru
  $target = $null; for ($i = 0; $i -lt 80 -and -not $target; $i++) { Start-Sleep -Milliseconds 250; $j = Http "http://127.0.0.1:$dbg/json/list"; if ($j) { $target = (ConvertFrom-Json $j) | ForEach-Object { $_ } | Where-Object { $_.type -eq 'page' } | Select-Object -First 1 } }
  if (-not $target) { "점검을 돌리지 못했습니다: 브라우저를 화면 없이 띄우지 못했습니다 ($browser)."; exit 2 }
  $ws = New-Object Net.WebSockets.ClientWebSocket
  $ws.ConnectAsync([Uri]$target.webSocketDebuggerUrl, [Threading.CancellationToken]::None).Wait()

  # ---- 브라우저와 주고받기 (DevTools 프로토콜) ----
  $script:cid = 0; $script:rx = $null; $script:arr = New-Object byte[] 262144; $script:seg = New-Object 'ArraySegment[byte]' (, $script:arr); $script:buf = New-Object IO.MemoryStream
  $script:errs = New-Object Collections.Generic.List[string]; $script:warns = New-Object Collections.Generic.List[string]
  function Send([string]$json) { $b = [Text.Encoding]::UTF8.GetBytes($json); $ws.SendAsync((New-Object 'ArraySegment[byte]' (, $b)), [Net.WebSockets.WebSocketMessageType]::Text, $true, [Threading.CancellationToken]::None).Wait() }
  function Short([string]$s) { $s = ($s -replace '\s+', ' ').Trim(); if ($s.Length -gt 300) { $s.Substring(0, 300) + '…' } else { $s } }
  function OnEvent($m) {
    switch ($m.method) {
      'Runtime.exceptionThrown' { $d = $m.params.exceptionDetails; $t = if ($d.exception -and $d.exception.description) { $d.exception.description } else { $d.text }
        $script:errs.Add('오류(예외): ' + (Short $t) + $(if ($d.url) { ' @ ' + ($d.url -replace [regex]::Escape($base), '' -replace '\?.*$', '') + ':' + ($d.lineNumber + 1) } else { '' })) }
      'Runtime.consoleAPICalled' { if ($m.params.type -eq 'error' -or $m.params.type -eq 'assert') { $script:errs.Add('console.error: ' + (Short ((@($m.params.args) | ForEach-Object { if ($null -ne $_.value) { [string]$_.value } else { $_.description } }) -join ' '))) } }
      'Log.entryAdded' { $e = $m.params.entry; if ($e.level -eq 'error') { $u = [string]$e.url
          if ($u -match '/favicon\.ico') { }
          elseif ($u -match 'workers\.dev') { $script:errs.Add('★ 진짜 서버로 가려던 요청을 막음 (가짜 DB 가 아닌 길이 있음): ' + $u) }
          elseif ($e.source -eq 'network' -and $u -and -not $u.StartsWith($base)) { $script:warns.Add('밖(CDN)에서 못 받음: ' + (Short $u)) }
          else { $script:errs.Add('못 불러옴/오류: ' + (Short $e.text) + $(if ($u) { ' — ' + ($u -replace [regex]::Escape($base), '' -replace '\?.*$', '') } else { '' })) } } }
      'Page.javascriptDialogOpening' { Send ('{"id":' + (++$script:cid) + ',"method":"Page.handleJavaScriptDialog","params":{"accept":true}}') }   # alert · confirm 이 점검을 멈추지 않게 「확인」
    }
  }
  function Recv([int]$ms) {   # 메시지 하나 — 답(id 있음)이면 돌려주고, 알림(이벤트)이면 처리하고 $null
    $end = [DateTime]::UtcNow.AddMilliseconds($ms)
    while ($true) {
      if (-not $script:rx) { $script:rx = $ws.ReceiveAsync($script:seg, [Threading.CancellationToken]::None) }
      $left = [int]($end - [DateTime]::UtcNow).TotalMilliseconds; if ($left -lt 1) { $left = 1 }
      if (-not $script:rx.Wait($left)) { return $null }
      $r = $script:rx.Result; $script:rx = $null; $script:buf.Write($script:arr, 0, $r.Count)
      if (-not $r.EndOfMessage) { continue }
      $txt = [Text.Encoding]::UTF8.GetString($script:buf.ToArray()); $script:buf.SetLength(0)
      if ($txt.StartsWith('{"method":"Network.')) { return $null }   # 요청 알림은 보지 않는다 (막기만 씀)
      $m = $null; try { $m = $txt | ConvertFrom-Json } catch { return $null }
      if ($m.method) { OnEvent $m; return $null }
      return $m
    }
  }
  function Pump([int]$ms) { $end = [DateTime]::UtcNow.AddMilliseconds($ms); while ([DateTime]::UtcNow -lt $end) { [void](Recv ([int]($end - [DateTime]::UtcNow).TotalMilliseconds)) } }
  function Cdp([string]$method, $params = @{}, [int]$timeout = 20000) {
    $id = ++$script:cid; Send (@{ id = $id; method = $method; params = $params } | ConvertTo-Json -Compress -Depth 8)
    $end = [DateTime]::UtcNow.AddMilliseconds($timeout)
    while ([DateTime]::UtcNow -lt $end) { $m = Recv 500; if ($m -and $m.id -eq $id) { return $m } }
    throw "브라우저가 응답하지 않습니다 ($method)"
  }
  function Eval([string]$js) {   # 화면 안에서 식을 돌려 값을 받음 — 화면이 넘어가는 중이면 $null
    try { $m = Cdp 'Runtime.evaluate' @{ expression = $js; awaitPromise = $true; returnByValue = $true } 15000 } catch { return $null }
    if ($m.error -or $m.result.exceptionDetails) { return $null }
    $m.result.result.value
  }

  [void](Cdp 'Page.enable'); [void](Cdp 'Runtime.enable'); [void](Cdp 'Log.enable'); [void](Cdp 'Network.enable')
  [void](Cdp 'Network.setBlockedURLs' @{ urls = @('*workers.dev*') })   # 테스트 · 배포 서버로는 절대 가지 않는다
  # 화면이 열리기 전에: 가짜 DB 스위치 + 가짜 DB 전용 로그인 「테스트」 (localhost 에서만)
  [void](Cdp 'Page.addScriptToEvaluateOnNewDocument' @{ source = "(function(){ if(!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return; try{ localStorage.setItem('sy_mock','1'); if(!localStorage.getItem('sy_user')) localStorage.setItem('sy_user', JSON.stringify({name:'테스트', emp:'T001', at:new Date().toISOString(), setup:''})); if(!localStorage.getItem('sayuwon_owner')) localStorage.setItem('sayuwon_owner','테스트'); }catch(e){} })();" })

  $stateJs = "(()=>{ try{ if(window.SY_CF && !window.__smk){ window.__smk=1; SY_CF.ready.then(()=>{window.__smkCf=1}, ()=>{window.__smkCf=-1}); } }catch(e){} const b=document.body; return JSON.stringify({rs:document.readyState, path:location.pathname, db:(typeof SY_DB_NAME!=='undefined' ? SY_DB_NAME : ''), cf:window.__smkCf||0, res:performance.getEntriesByType('resource').length, skel:[...document.querySelectorAll('.sy-skel')].filter(e=>e.getClientRects().length).length, len:(b ? b.innerText.trim().length : 0), head:!!document.querySelector('header, .b-head, .sys-brand, h1, h2')}); })()"
  function Open([string]$rel) {   # 화면을 열고 다 그려질 때까지 기다림 → 마지막 상태
    [void](Cdp 'Page.navigate' @{ url = (MockUrl $rel) })
    $end = [DateTime]::UtcNow.AddSeconds(40); $st = $null; $same = 0; $last = ''; $t0 = [DateTime]::UtcNow
    while ([DateTime]::UtcNow -lt $end) {
      Pump 250; $s = Eval $stateJs; if (-not $s) { $same = 0; continue }
      $st = $s | ConvertFrom-Json
      if ($st.rs -ne 'complete') { $same = 0; continue }
      if ($st.db -and $st.db -ne '시험용 가짜 DB') { break }                    # 가짜 DB 가 아님 — 더 보지 않는다
      if ($st.db -and $st.cf -eq 0) { $same = 0; continue }                      # 가짜 DB 가 준비되는 중
      $key = "$($st.path)|$($st.res)|$($st.len)"; if ($key -eq $last) { $same++ } else { $same = 0; $last = $key }
      $waited = ([DateTime]::UtcNow - $t0).TotalSeconds
      if ($same -ge 3 -and ($st.skel -eq 0 -or $waited -gt 12)) { break }       # 0.75초쯤 그대로면 다 그려진 것
    }
    Pump 150; $st
  }
  function WaitJs([string]$js, [int]$sec) { $end = [DateTime]::UtcNow.AddSeconds($sec); $v = $null; while ([DateTime]::UtcNow -lt $end) { $v = Eval $js; if ($v -and $v -ne 'none' -and $v -ne 'hidden') { return $v }; Pump 200 }; $v }

  # ---- 화면마다 ----
  "사유원 운영 시스템 · 전 화면 점검 (가짜 DB) — 화면 $($pages.Count)개" + $(if ($Quick) { ' · 오류만' } else { " · 주요 동작 $(@($acts | Where-Object { $pages -contains $_.page }).Count)줄" })
  ''
  $failed = 0; $allWarn = New-Object Collections.Generic.List[string]
  foreach ($p in $pages) {
    $sw = [Diagnostics.Stopwatch]::StartNew(); $script:errs.Clear(); $script:warns.Clear(); $why = New-Object Collections.Generic.List[string]
    $st = Open $p; $mine = @($acts | Where-Object { $_.page -eq $p }); $done = 0; $moved = ''
    if (-not $st) { $why.Add('화면이 열리지 않음 (40초 안에 응답 없음)') }
    else {
      $here = $st.path.TrimStart('/'); if ($here -eq '' -or $here.EndsWith('/')) { $here += 'index.html' }
      if ($st.db -and $st.db -ne '시험용 가짜 DB') { $why.Add("★ 가짜 DB 가 아님 (SY_DB_NAME = $($st.db)) — 이 화면은 건너뜀") ; $mine = @() }
      elseif ($here -ne $p) { $moved = $here; $src = [IO.File]::ReadAllText((Join-Path $root $p))
        if ($src -notmatch 'location\.replace\(') { $why.Add("다른 화면으로 넘어감: $here") } elseif ($st.len -lt 20) { $why.Add("넘어간 화면($here)이 비어 있음") }; $mine = @() }   # mypage.html · ops.html 처럼 넘기기만 하는 주소는 넘어간 곳이 그려졌는지만
      else {
        if (-not $st.db) { $why.Add('공통 파일(js/common.js)이 돌지 않음 — SY_DB_NAME 이 없음') }
        if ($st.len -lt 20 -or -not $st.head) { $why.Add("빈 화면 (본문 글자 $($st.len)자 · 머리줄 " + $(if ($st.head) { '있음' } else { '없음' }) + ')') }
      }
    }
    if (-not $why.Count) {
      $first = $true
      foreach ($a in $mine) {
        if (-not $first -or $a.query) { [void](Open ($p + '?' + $a.query).TrimEnd('?')) }; $first = $false; $bad = ''
        foreach ($sel in @($a.click)) { if (-not $sel) { continue }
          $r = WaitJs ("(()=>{ const e=document.querySelector(" + (JsStr $sel) + "); if(!e) return 'none'; if(!e.getClientRects().length) return 'hidden'; e.click(); return 'ok'; })()") 6
          if ($r -ne 'ok') { $bad = "누를 것을 찾지 못함: $sel" + $(if ($r -eq 'hidden') { ' (있지만 숨어 있음)' } else { '' }); break }; Pump 250 }
        if (-not $bad -and $a.see) { $r = WaitJs ("(()=>{ const e=document.querySelector(" + (JsStr $a.see) + "); return e && e.getClientRects().length ? 'ok' : 'none'; })()") 8; if ($r -ne 'ok') { $bad = "보여야 할 것이 안 보임: $($a.see)" } }
        if (-not $bad -and $a.js) { $r = WaitJs ("(async()=>{ try{ return (await (" + $a.js + ")) ? 'ok' : 'none'; }catch(e){ return 'none'; } })()") 8;   # await: 확인 식이 (async()=>…)() 이면 끝난 값을 봄 (2026-12-14 — 전에는 약속 자체가 참이라 늘 통과)
          if ($r -ne 'ok') { $bad = "확인 식이 참이 아님: $($a.js)" } }
        Pump 300
        if ($bad) { $why.Add("동작 「$($a.name)」: $bad") } else { $done++ }
      }
    }
    foreach ($e in ($script:errs | Select-Object -Unique)) { $why.Add($e) }
    foreach ($w in ($script:warns | Select-Object -Unique)) { if (-not $allWarn.Contains($w)) { $allWarn.Add($w) } }
    if ($env:SMOKE_DEBUG) { '    ' + ($st | ConvertTo-Json -Compress) }
    $note = $(if ($moved) { "→ $moved " } else { '' }) + $(if ($mine.Count) { "동작 $done/$($mine.Count)" } else { '' })
    ('{0}  {1,-24} {2,5:N1}초  {3}' -f $(if ($why.Count) { '[ 실패 ]' } else { '[ 통과 ]' }), $p, $sw.Elapsed.TotalSeconds, $note)
    if ($why.Count) { $failed++; foreach ($w in $why) { "             - $w" } }
  }
  ''
  if ($allWarn.Count) { '참고 (실패로 치지 않음):'; foreach ($w in $allWarn) { "  - $w" }; '' }
  if ($failed) { "결과: 화면 $($pages.Count)개 가운데 $failed 개 실패 · $([int]$total.Elapsed.TotalSeconds)초"; $code = 1 } else { "결과: 화면 $($pages.Count)개 모두 통과 · $([int]$total.Elapsed.TotalSeconds)초"; $code = 0 }
}
catch { "점검을 돌리지 못했습니다: $($_.Exception.Message)"; $code = 2 }
finally {
  try { if ($ws -and $ws.State -eq 'Open') { Send ('{"id":999999,"method":"Browser.close"}'); Start-Sleep -Milliseconds 400 } } catch {}
  try { $tag = Split-Path $profile -Leaf; Get-CimInstance Win32_Process -Filter "Name='msedge.exe' OR Name='chrome.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($tag) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue } } catch {}
  try { if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue } } catch {}
  for ($i = 0; $i -lt 8 -and (Test-Path -LiteralPath $profile); $i++) { try { Remove-Item -LiteralPath $profile -Recurse -Force -ErrorAction Stop } catch { Start-Sleep -Milliseconds 400 } }
}
exit $code
