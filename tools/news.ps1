# 새 「사유원」 기사를 이 PC 가 찾아 서버에 넘김 — 구글 뉴스(여러 신문사 기사를 모아 보여 주는 곳)의 검색 결과를 읽어 서버 동작 pressNewsPut 으로 보냄 (docs/화면/31 의 31-7)
#   왜 PC 가 하나: 서버(Cloudflare)에서 구글 뉴스를 부르면 구글이 거절(503)함 — 2026-12-07 확인. PC 에서는 됨.
#   처음 한 번 (지금 한 번 찾고 + 매일 자동으로 걸기):   powershell -ExecutionPolicy Bypass -File tools\news.ps1 -Setup
#   지금 한 번만 찾기:                                   powershell -ExecutionPolicy Bypass -File tools\news.ps1
#   걸려 있는지 · 마지막으로 찾은 때:                    … -File tools\news.ps1 -Status      (괜찮으면 종료 코드 0 · 손봐야 하면 3)
#   자동 걸어 둔 것 풀기 (담당이 바뀌어 이 PC 에서 그만둘 때): … -File tools\news.ps1 -Unregister
#   세어만 보기 (서버에 보내지 않음):                    … -File tools\news.ps1 -DryRun
#   지난 기사까지 모두 찾기 (한 번 · 몇 분 걸림):           … -File tools\news.ps1 -Deep        (-From 2015 = 그 해부터 · 기본 2010 · -DryRun 과 함께면 세어만)
#     구글 뉴스는 한 번에 100건까지만 주므로 기간을 나눠(한 해 → 넘치면 반씩) 여러 번 묻고, 「사유원 군위」 같은 말로도 한 번씩 더 묻는다
#   주소 목록으로 넣기 (웹 검색으로 찾은 원문 주소 등):     … -File tools\news.ps1 -Add 목록.txt  (글 파일 · 한 줄에 주소 하나 → 그 쪽을 열어 제목 · 매체 · 날짜 · 기자 이름을 읽어 보냄 · 구글 뉴스 주소로 들어와 있던 같은 기사는 원문 주소로 바뀜)
# 바깥으로 나가는 것은 검색어 「사유원」 · 「Sayuwon」(영어 구글 뉴스 · 2026-12-29)뿐. 서버에는 기사 제목 · 매체 · 날짜 · 주소만 보냄(기자 · 고객 자료 없음). 받은 글은 자료로만 씀.
# 보내는 곳: 배포 서버 + 테스트 서버 (서버가 예전 코드면 그 서버는 건너뜀 · 서버가 같은 기사는 한 번만 올림 · 사람이 「추가」 · 「아님」을 정함)
# 로그인은 tools\my-login.json 의 name · emp (저장소에 올리지 않음 · tools\backup.ps1 과 같은 파일)
# ※ 매일 자동은 이 PC 의 작업 스케줄러가 돌림 → 이 PC 가 켜져 있을 때만 (꺼져 있었으면 켠 뒤에)
param([switch]$Setup, [switch]$Status, [switch]$Unregister, [switch]$DryRun, [switch]$SelfTest, [switch]$Deep, [int]$From = 2010, [string]$Add, [string]$List)
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\cf-url.ps1"   # 서버 주소 (계정 이름 바꾸기 전 · 뒤 모두)
$apis = @(@('배포 서버', (Get-SyApiUrl 'sayuwon-api')), @('테스트 서버', (Get-SyApiUrl 'sayuwon-api-test')))
$taskName = '사유원 기사 찾기'
$query = '사유원'
$logPath = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'sayuwon-news-log.txt'   # 저장소 밖 · 수만 적음

# RSS 글자 → 기사 목록 (제목 끝의 「 - 매체」는 뗌 · 날짜는 한국 날짜)
function Read-Rss([string]$text) {
  $x = New-Object Xml.XmlDocument; $x.XmlResolver = $null; $x.LoadXml($text)
  $kst = [TimeSpan]::FromHours(9); $out = @()
  foreach ($it in $x.SelectNodes('//item')) {
    $src = $it.SelectSingleNode('source'); $m = if ($src) { [Net.WebUtility]::HtmlDecode($src.InnerText).Trim() } else { '' }
    $tn = $it.SelectSingleNode('title'); $t = if ($tn) { [Net.WebUtility]::HtmlDecode($tn.InnerText).Trim() } else { '' }
    if ($m -and $t.EndsWith(" - $m")) { $t = $t.Substring(0, $t.Length - $m.Length - 3).Trim() }
    $ln = $it.SelectSingleNode('link'); $u = if ($ln) { $ln.InnerText.Trim() } else { '' }
    $pn = $it.SelectSingleNode('pubDate'); $d = ''
    if ($pn) { $dt = [DateTimeOffset]::MinValue; if ([DateTimeOffset]::TryParse($pn.InnerText, [Globalization.CultureInfo]::InvariantCulture, [Globalization.DateTimeStyles]::None, [ref]$dt)) { $d = $dt.ToOffset($kst).ToString('yyyy-MM-dd') } }
    if ($t -and $u -match '^https?://\S+$') { $out += @{ u = $u; t = $t; m = $m; d = $d } }
  }
  return , $out
}
if ($SelfTest) {
  $r = Read-Rss '<rss><channel><item><title>사유원 &amp;amp; 숲 - 시험일보</title><link>https://example.com/a</link><pubDate>Sun, 06 Dec 2026 20:00:00 GMT</pubDate><source url="https://example.com">시험일보</source></item><item><title>주소 없는 기사</title><link>javascript:x</link></item></channel></rss>'
  if ($r.Count -ne 1 -or $r[0].t -ne '사유원 & 숲' -or $r[0].m -ne '시험일보' -or $r[0].d -ne '2026-12-07' -or $r[0].u -ne 'https://example.com/a') { throw 'SelfTest 실패' }
  'SelfTest 통과'; exit 0
}
if ($Unregister) {
  if (Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue) { Unregister-ScheduledTask -TaskName $taskName -Confirm:$false; '매일 자동 기사 찾기를 풀었습니다.' } else { '걸려 있는 자동 기사 찾기가 없습니다.' }
  exit 0
}
$cfgPath = Join-Path $PSScriptRoot 'my-login.json'
$cfg = if (Test-Path $cfgPath) { Get-Content $cfgPath -Raw -Encoding UTF8 | ConvertFrom-Json } else { $null }
if ($Status) {
  $task = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
  $last = if (Test-Path -LiteralPath $logPath) { Get-Content -LiteralPath $logPath -Encoding UTF8 | Where-Object { $_ -match '  성공  ' } | Select-Object -Last 1 } else { $null }
  '로그인 파일 : ' + $(if ($cfg -and $cfg.name -and $cfg.emp) { '있음' } else { '없음 또는 비어 있음 (tools\my-login.json)' })
  '매일 자동   : ' + $(if ($task) { '걸려 있음 (' + $task.State + ')' } else { '안 걸려 있음' })
  $days = 9999; if ($last) { $days = [int]((Get-Date) - [datetime]::ParseExact($last.Substring(0, 16), 'yyyy-MM-dd HH:mm', $null)).TotalDays; '마지막 찾기 : ' + $last } else { '마지막 찾기 : 없음' }
  if ($task -and $days -le 3) { '→ 괜찮습니다.'; exit 0 }
  '→ 기사 찾기 설정이 필요합니다:  powershell -ExecutionPolicy Bypass -File tools\news.ps1 -Setup'; exit 3
}
if (-not $DryRun -and (-not $cfg -or -not $cfg.name -or -not $cfg.emp)) { "tools\my-login.json 에 name(이름) 과 emp(사번) 을 적어 주세요: $cfgPath  (없으면 tools\backup.ps1 을 한 번 돌리면 빈 틀이 생깁니다)"; exit 2 }
function Write-Log([string]$line) { $t = (Get-Date -Format 'yyyy-MM-dd HH:mm') + '  ' + $line; $t; try { [IO.File]::AppendAllText($logPath, $t + "`r`n", (New-Object Text.UTF8Encoding $true)) } catch {} }

try {
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  $utf8 = New-Object Text.UTF8Encoding $false
  $seen = @{}; $items = New-Object Collections.ArrayList; $asked = 0
  function Get-News([string]$q, [switch]$En) {   # -En = 영어(미국) 구글 뉴스 — 외국 기사 (2026-12-29 운영팀 「영어도 찾기」)
    for ($try = 1; $try -le 3; $try++) {
      try { $wc = New-Object Net.WebClient; $wc.Encoding = $utf8; $wc.Headers['User-Agent'] = 'Mozilla/5.0'
        $text = $wc.DownloadString('https://news.google.com/rss/search?q=' + [Uri]::EscapeDataString($q) + $(if ($En) { '&hl=en-US&gl=US&ceid=US:en' } else { '&hl=ko&gl=KR&ceid=KR:ko' })); $wc.Dispose()
        $script:asked++; $list = Read-Rss $text; $new = 0
        foreach ($a in $list) { if (-not $seen.ContainsKey($a.u)) { $seen[$a.u] = 1; [void]$items.Add($a); $new++ } }
        return @($list.Count, $new)
      } catch { if ($try -eq 3) { throw }; Start-Sleep -Seconds (20 * $try) }
    }
  }
  if ($Add) {
    # 주소 목록(글 파일 · 한 줄에 하나)의 기사 쪽을 열어 제목 · 매체 · 날짜를 읽음 — 웹 검색으로 찾은 원문 주소 등 구글 뉴스에 없는 기사 (2026-12-08)
    function Read-Meta([string]$html, [string]$name) {
      foreach ($p in @("<meta[^>]+(?:property|name)=[""']$name[""'][^>]*content=[""']([^""']*)[""']", "<meta[^>]+content=[""']([^""']*)[""'][^>]*(?:property|name)=[""']$name[""']")) { $m = [regex]::Match($html, $p, 'IgnoreCase'); if ($m.Success) { return [Net.WebUtility]::HtmlDecode($m.Groups[1].Value).Trim() } }
      return ''
    }
    # 쪽에서 기자 이름 읽기 (서버 worker.js 의 pnByline 과 같은 순서: author 메타 → JSON-LD author → 본문의 「○○○ 기자」 중 가장 많이 나온 이름 · 2026-12-08)
    function Test-Name([string]$s) {
      $s = ($s -replace '\s*(기자|특파원|객원기자|에디터|편집장|논설위원)\s*$', '').Trim()
      if ($s -match '(하는|되는|있는|없는|같은|전문|담당|소속|기자단|에게|에서|으로|부터|까지|이며|이고|라며|했다|한다|이다|들이|님이|씨는)$|^(미술|질문|기사|관련|이번|지난|해외|국내|공동|특별|전담|단독|중앙|지방|주간|일간|외신|통신|객원|사회부|문화부|경제부|정치부|사진부|편집자|칼럼|기고|독자|관계|담당자|문화재|건축)$') { return '' }   # 이름이 아닌 낱말 (서버 PN_NOT2 와 같게 · 2026-12-29)
      if ($s -match '^[가-힣]{2,4}$' -and $s -notmatch '(신문|일보|뉴스|경제|방송|투데이|타임즈|저널|매거진|코리아|닷컴|편집국|편집부|취재팀)$' -and $s -notmatch '^(취재|사진|담당|수습|인턴|선임|전문|본지|편집|객원|현장|해당|다른|일부|여러|동료|출입|방송|신문|후배|선배|본보|작성|영상|시민|대표|명예|스포츠|온라인|디지털|산업|경제|문화|사회|정치|여행|레저|전직|현직|일간지|주재|지역)$') { return $s }
      return ''
    }
    function Read-Byline([string]$html) {
      foreach ($k in @('author', 'article:author', 'dable:author', 'og:article:author')) { $n = Test-Name (Read-Meta $html $k); if ($n) { return $n } }
      foreach ($p in @('"author"\s*:\s*\[?\s*\{[^}]{0,200}?"name"\s*:\s*"([^"]{1,40})"', '"author"\s*:\s*"([^"]{1,40})"')) { $m = [regex]::Match($html, $p); if ($m.Success) { $n = Test-Name $m.Groups[1].Value; if ($n) { return $n } } }
      $body = [regex]::Replace([regex]::Replace($html, '<script[\s\S]*?</script>|<style[\s\S]*?</style>', ' ', 'IgnoreCase'), '<[^>]*>', ' ')
      $c = @{}; foreach ($m in [regex]::Matches($body, '([가-힣]{2,4})\s*(?:기자|특파원)(?![가-힣])')) { $n = Test-Name $m.Groups[1].Value; if ($n) { $c[$n] = 1 + [int]$c[$n] } }
      $best = ''; $max = 0; foreach ($k in $c.Keys) { if ($c[$k] -gt $max) { $best = $k; $max = $c[$k] } }
      return $best
    }
    $bad = 0; $named = 0

    foreach ($u in @(Get-Content -LiteralPath $Add -Encoding UTF8 | ForEach-Object { $_.Trim() } | Where-Object { $_ -match '^https?://\S+$' } | Select-Object -Unique)) {
      try { $wc = New-Object Net.WebClient; $wc.Headers['User-Agent'] = 'Mozilla/5.0'; $bytes = $wc.DownloadData($u); $ct = [string]$wc.ResponseHeaders['Content-Type']; $wc.Dispose()
        $head = [Text.Encoding]::ASCII.GetString($bytes, 0, [Math]::Min($bytes.Length, 4096))
        $cs = if ($ct -match 'charset=([\w-]+)') { $Matches[1] } elseif ($head -match 'charset=["'']?([\w-]+)') { $Matches[1] } else { 'utf-8' }
        $enc = try { [Text.Encoding]::GetEncoding($cs) } catch { $utf8 }
        $html = $enc.GetString($bytes)
        $t = Read-Meta $html 'og:title'; if (-not $t) { $m = [regex]::Match($html, '<title[^>]*>([\s\S]*?)</title>', 'IgnoreCase'); if ($m.Success) { $t = [Net.WebUtility]::HtmlDecode($m.Groups[1].Value).Trim() } }
        $site = Read-Meta $html 'og:site_name'; if (-not $site) { $site = ([Uri]$u).Host -replace '^(www|m|news)\.', '' }
        $d = ''; foreach ($k in @('article:published_time', 'og:article:published_time', 'article:published', 'pubdate', 'date')) { $v = Read-Meta $html $k; if ($v -match '(\d{4})[-./](\d{1,2})[-./](\d{1,2})') { $d = '{0}-{1:00}-{2:00}' -f $Matches[1], [int]$Matches[2], [int]$Matches[3]; break } }
        if (-not $d -and $html -match '"datePublished"\s*:\s*"(\d{4})-(\d{2})-(\d{2})') { $d = "$($Matches[1])-$($Matches[2])-$($Matches[3])" }
        $t = ($t -replace '\s+', ' ').Trim()
        if ($t -and (($html -like "*$query*") -or ($html -match 'Sayuwon'))) { $by = [string](Read-Byline $html); if ($by) { $named++ }; [void]$items.Add(@{ u = [string]$u; t = [string]$t; m = [string]$site; d = [string]$d; by = $by; src = 'web' }) } else { $bad++ }
      } catch { $bad++ }
      Start-Sleep -Milliseconds 300
    }
    "  주소 $($items.Count + $bad)개 중 읽은 기사 $($items.Count)건 (그중 기자 이름을 읽은 것 $named · 못 읽었거나 「$query」 가 없는 쪽 $bad)"
    if (-not $items.Count) { throw '읽은 기사가 하나도 없습니다' }
  } elseif ($Deep) {

    # 기간을 나눠 묻기: 100건 가까이 나오면(더 있음) 그 기간을 반으로 나눠 다시
    function Get-Range([datetime]$a, [datetime]$b) {
      $r = Get-News ('"' + $query + '" after:' + $a.ToString('yyyy-MM-dd') + ' before:' + $b.ToString('yyyy-MM-dd'))
      Start-Sleep -Milliseconds 900
      $days = ($b - $a).TotalDays
      if ($r[0] -ge 95 -and $days -gt 2) { $mid = $a.AddDays([Math]::Floor($days / 2)); Get-Range $a $mid; Get-Range $mid $b }
      else { "  $($a.ToString('yyyy-MM-dd')) ~ $($b.ToString('yyyy-MM-dd'))  $($r[0])건 (새것 $($r[1]))" }
    }
    $end = (Get-Date).Date.AddDays(1)
    for ($y = $From; $y -le $end.Year; $y++) { $a = Get-Date -Year $y -Month 1 -Day 1 -Hour 0 -Minute 0 -Second 0; $b = $a.AddYears(1); if ($b -gt $end) { $b = $end }; Get-Range $a.Date $b }
    [void](Get-News '"Sayuwon"' -En); Start-Sleep -Milliseconds 900   # 영어(미국) 구글 뉴스 (2026-12-29)
    foreach ($q in @($query, 'Sayuwon')) {   # 낱말을 덧붙여 묻지 않음(2026-12-10) — 「사유원 여행」처럼 물으면 구글이 「여행」만 맞는 기사까지 채워 줘서 상관없는 기사가 많이 들어왔음
      $r = Get-News $q; "  「$q」 $($r[0])건 (새것 $($r[1]))"; Start-Sleep -Milliseconds 900 }
  } else {
    # 걸리는 것 모두(100건까지) + 최근 14일 — 서버가 같은 기사는 한 번만 올림
    foreach ($q in @($query, "$query when:14d")) { [void](Get-News $q) }
    [void](Get-News '"Sayuwon"' -En)   # 영어(외국) 기사 — 영어(미국) 구글 뉴스 (2026-12-29 운영팀 「영어도 찾기」)
  }
  if (-not $items.Count) { throw '구글 뉴스에서 기사를 하나도 받지 못했습니다' }
  if ($List) { [IO.File]::WriteAllLines($List, [string[]]@($items | ForEach-Object { [string]$_.t }), (New-Object Text.UTF8Encoding $false)); "찾은 기사 $($items.Count)건의 제목을 파일에 적음 — 서버에 보내지 않음"; exit 0 }
  if ($DryRun) { "찾은 기사 $($items.Count)건 · 물은 횟수 $asked (제목에 「$query」 $(@($items | Where-Object { $_.t -like "*$query*" }).Count)건) — 세어만 봄 · 서버에 보내지 않음"; exit 0 }
  Add-Type -AssemblyName System.Web.Extensions
  $js = New-Object Web.Script.Serialization.JavaScriptSerializer; $js.MaxJsonLength = 2147483647
  $res = @(); $okN = 0
  foreach ($s in $apis) {
    try { $add = 0; $r = $null; $bn = 0
      # 먼저 서버에게 빙(Bing) 뉴스도 찾게 함 (2026-12-15 운영팀 「PC 가 찾을 때 구글이랑 빙이랑 같이」 · 서버 pressNewsScan force · api 44 부터 빙 · 넣기(pressNewsPut) 뒤에 부르면 「방금 찾음(5분)」 으로 거절돼서 먼저)
      try { $wc0 = New-Object Net.WebClient; $wc0.Encoding = $utf8; $wc0.Headers['Content-Type'] = 'text/plain;charset=UTF-8'
        $r0 = $js.DeserializeObject($wc0.UploadString($s[1], 'POST', $js.Serialize(@{ action = 'pressNewsScan'; force = 1; who = @{ name = [string]$cfg.name; emp = [string]$cfg.emp } }))); $wc0.Dispose()
        if ($r0.ok -and $r0.scanned) { $bn = [int]$r0.added } } catch { }
      for ($i = 0; $i -lt $items.Count; $i += 300) {   # 서버가 한 번에 300건까지 받음
        $part = @($items[$i..([Math]::Min($i + 299, $items.Count - 1))])
        $body = $js.Serialize(@{ action = 'pressNewsPut'; items = $part; who = @{ name = [string]$cfg.name; emp = [string]$cfg.emp } })
        $wc = New-Object Net.WebClient; $wc.Encoding = $utf8; $wc.Headers['Content-Type'] = 'text/plain;charset=UTF-8'
        $r = $js.DeserializeObject($wc.UploadString($s[1], 'POST', $body)); $wc.Dispose()
        if (-not $r.ok) { break }; $add += [int]$r.added
      }
      if ($r.ok) { $okN++; $res += "$($s[0]) 새 기사 구글 $($add)건 · 빙 $($bn)건 (정하기 전 $($r.n)건)" }
      elseif ($r.error -eq 'bad_action') { $res += "$($s[0]) 건너뜀 (서버가 예전 코드)" }
      elseif ($r.error -eq 'bad_key') { $res += "$($s[0]) 로그인이 확인되지 않음" }
      else { $res += "$($s[0]) 거절: $($r.error)" } }
    catch { $res += "$($s[0]) 연결 못 함" }
  }
  # 구글 뉴스로만 들어온 기사의 원문 주소를 구글 뉴스에 물어 서버에 넘김 (2026-12-29 운영팀 「영남경제 신문은 옆에 띄우게 할 수 없나」 · 서버 pressNewsOrig · api 115)
  #   구글 뉴스 주소는 원문이 아니라 서버가 제목으로 원문을 찾는데, 영남경제처럼 검색에 안 나오는 매체는 못 찾음 · 구글에 묻는 길은 서버(Cloudflare)에서는 거절(429)되고 PC 에서는 됨
  #   한 번에 $maxOrig 건까지(구글이 너무 잦은 물음을 막으므로 천천히) · 남은 것은 다음 날 · 찾아 둔 기사의 주소는 바꾸지 않고 따로 된 표에만 더함
  $maxOrig = if ($Deep) { 400 } else { 80 }; $origDone = @{}; $origAsked = 0; $origUntil = (Get-Date).AddMinutes($(if ($Deep) { 90 } else { 15 }))   # 구글이 느릴 때(한 건 20~30초)도 매일 찾기가 너무 길어지지 않게
  function Get-GoogleOrig([string]$gu) {
    $id = [regex]::Match($gu, 'news\.google\.com/(?:rss/)?articles/([A-Za-z0-9_-]+)').Groups[1].Value; if (-not $id) { return '' }
    $UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
    $pg = Invoke-WebRequest -UseBasicParsing ('https://news.google.com/rss/articles/' + $id) -UserAgent $UA -TimeoutSec 15
    $x = [Text.Encoding]::UTF8.GetString($pg.RawContentStream.ToArray())
    $sg = [regex]::Match($x, 'data-n-a-sg="([^"]+)"').Groups[1].Value; $ts = [regex]::Match($x, 'data-n-a-ts="(\d+)"').Groups[1].Value; if (-not $sg -or -not $ts) { return '' }
    $inner = '["garturlreq",[["X","X",["X","X"],null,null,1,1,"US:en",null,1,null,null,null,null,null,0,1],"X","X",1,[1,1,1],1,1,null,0,0,null,0],"' + $id + '",' + $ts + ',"' + $sg + '"]'
    $freq = $js.Serialize(@(, @(, @('Fbv4je', $inner, $null, 'generic'))))
    $p = Invoke-WebRequest -UseBasicParsing -Method Post 'https://news.google.com/_/DotsSplashUi/data/batchexecute' -UserAgent $UA -ContentType 'application/x-www-form-urlencoded;charset=UTF-8' -Body ('f.req=' + [Uri]::EscapeDataString($freq)) -TimeoutSec 15
    foreach ($ln in ([Text.Encoding]::UTF8.GetString($p.RawContentStream.ToArray()) -split "`n")) {
      if ($ln -notmatch '^\s*\[\["wrb\.fr"') { continue }
      try { $v = $js.DeserializeObject([string]($js.DeserializeObject($ln)[0][2])); if ($v[0] -eq 'garturlres') { $o = [string]$v[1]; if ($o -match '^https?://\S+$' -and $o -notmatch '^https?://[^/]*google\.com/') { return $o } } } catch { }
    }
    return ''
  }
  # 기사 쪽에 적힌 날짜 (2026-12-29 · 서버 api 120): 구글 뉴스 날짜는 구글이 다시 모은 날일 때가 있고(2025-11-28 기사가 2026-12-03) 서버(Cloudflare)가 못 여는 사이트(환경과조경 등)가 있어 PC 가 원문 쪽을 열어 읽음
  function Get-PageDate([string]$u) {
    $UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
    $b = $null; $cu = Get-Command curl.exe -ErrorAction SilentlyContinue   # curl.exe 먼저 — 몇몇 사이트(환경과조경)는 PowerShell 로 부르면 막고(403) curl 은 받음
    if ($cu) { $tf = [IO.Path]::GetTempFileName(); try { $code = & $cu.Source -s -L -m 20 -A $UA -o $tf -w '%{http_code}' $u; if ($code -eq '200') { $b = [IO.File]::ReadAllBytes($tf) } } finally { Remove-Item $tf -ErrorAction SilentlyContinue } }
    if ($null -eq $b) { $r = Invoke-WebRequest -UseBasicParsing $u -UserAgent $UA -TimeoutSec 15; $b = $r.RawContentStream.ToArray() }
    $h = [Text.Encoding]::UTF8.GetString($b)
    $cs = [regex]::Match($h.Substring(0, [Math]::Min(3000, $h.Length)), 'charset=["'']?([\w-]+)', 'IgnoreCase').Groups[1].Value
    if ($cs -and $cs -notmatch '^utf-?8$') { try { $h = [Text.Encoding]::GetEncoding($cs).GetString($b) } catch { } }
    $max = (Get-Date).AddDays(1).ToString('yyyy-MM-dd')
    $ok = { param($y, $mo, $d) $y = [int]$y; $mo = [int]$mo; $d = [int]$d; if ($y -lt 2000 -or $mo -lt 1 -or $mo -gt 12 -or $d -lt 1 -or $d -gt 31) { return '' }; $v = '{0}-{1:00}-{2:00}' -f $y, $mo, $d; if ($v -le $max) { $v } else { '' } }
    foreach ($p in @('<meta[^>]+(?:property|name|itemprop)=["''](?:article:published_time|og:article:published_time|datePublished|pubdate|publish-date|article:published|dable:published_time)["''][^>]*content=["''](\d{4})-?(\d{2})-?(\d{2})', '<meta[^>]+content=["''](\d{4})-?(\d{2})-?(\d{2})[^"'']*["''][^>]*(?:property|name|itemprop)=["''](?:article:published_time|datePublished)["'']', '"datePublished"\s*:\s*"(\d{4})-(\d{2})-(\d{2})')) {
      $m = [regex]::Match($h, $p, 'IgnoreCase'); if ($m.Success) { $v = & $ok $m.Groups[1].Value $m.Groups[2].Value $m.Groups[3].Value; if ($v) { return $v } } }
    $body = [regex]::Replace([regex]::Replace($h, '(?is)<script.*?</script>|<style.*?</style>', ' '), '<[^>]*>', ' ')
    $m = [regex]::Match($body, '(?:기사\s*)?(?:입력|등록|승인|발행|게재|작성)(?:일|일시)?\s*[:：]?\s*(20\d\d)\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})')
    if ($m.Success) { return (& $ok $m.Groups[1].Value $m.Groups[2].Value $m.Groups[3].Value) }
    return ''
  }
  $maxDate = if ($Deep) { 60 } else { 40 }; $dateDone = @{}
  foreach ($s in $apis) {
    try { $who = @{ name = [string]$cfg.name; emp = [string]$cfg.emp }
      $wc = New-Object Net.WebClient; $wc.Encoding = $utf8; $wc.Headers['Content-Type'] = 'text/plain;charset=UTF-8'
      $known = $js.DeserializeObject($wc.UploadString($s[1], 'POST', $js.Serialize(@{ action = 'pressNewsOrig'; who = $who }))); $wc.Dispose()
      if (-not $known.ok) { continue }   # 예전 서버(api 115 전)는 건너뜀
      $have = @{}; foreach ($k in @($known.ids)) { $have[[string]$k] = 1 }
      $wc = New-Object Net.WebClient; $wc.Encoding = $utf8; $wc.Headers['Content-Type'] = 'text/plain;charset=UTF-8'
      $nv = $js.DeserializeObject($wc.UploadString($s[1], 'POST', $js.Serialize(@{ action = 'pressNews'; all = 1; who = $who }))); $wc.Dispose()
      $map = @{}
      # 정하기 전 · 새 기사부터 물음
      foreach ($it in @(@($nv.items) | Sort-Object @{ e = { if ([string]$_.st) { 1 } else { 0 } } }, @{ e = { [string]$_.d }; Descending = $true })) { $gu = [string]$it.u; $id = [regex]::Match($gu, '^https?://news\.google\.com/(?:rss/)?articles/([A-Za-z0-9_-]+)').Groups[1].Value
        if (-not $id -or $have.ContainsKey($id)) { continue }
        if (-not $origDone.ContainsKey($id)) { if ($origAsked -ge $maxOrig -or (Get-Date) -gt $origUntil) { continue }; $origAsked++; $o = ''; try { $o = Get-GoogleOrig $gu } catch { }; $origDone[$id] = $o; Start-Sleep -Milliseconds 800 }
        if ($origDone[$id]) { $map[$id] = $origDone[$id] } }
      $oa = 0; $keys = @($map.Keys)
      for ($i = 0; $i -lt $keys.Count; $i += 300) { $part = @{}; foreach ($k in $keys[$i..([Math]::Min($i + 299, $keys.Count - 1))]) { $part[$k] = $map[$k] }
        $wc = New-Object Net.WebClient; $wc.Encoding = $utf8; $wc.Headers['Content-Type'] = 'text/plain;charset=UTF-8'
        $ro = $js.DeserializeObject($wc.UploadString($s[1], 'POST', $js.Serialize(@{ action = 'pressNewsOrig'; map = $part; who = $who }))); $wc.Dispose(); if ($ro.ok) { $oa += [int]$ro.added } }
      $res += "$($s[0]) 원문 주소 $($oa)건 더함"
      if ($known.need) {   # 서버 api 120 부터 — 날짜를 읽어 줄 기사
        $dm = @{}; foreach ($nd in @($known.need)) { $id = [string]$nd['id']; $u = [string]$nd['u']; if (-not $id -or $u -notmatch '^https?://\S+$') { continue }
          if (-not $dateDone.ContainsKey($id)) { if ($dateDone.Count -ge $maxDate -or (Get-Date) -gt $origUntil.AddMinutes(10)) { continue }; $v = ''; try { $v = Get-PageDate $u } catch { $v = $null }; $dateDone[$id] = $v; Start-Sleep -Milliseconds 400 }
          if ($null -ne $dateDone[$id]) { $dm[$id] = [string]$dateDone[$id] } }   # 못 연 쪽($null)은 보내지 않음 — 다음 날 다시
        if ($dm.Count) { $wc = New-Object Net.WebClient; $wc.Encoding = $utf8; $wc.Headers['Content-Type'] = 'text/plain;charset=UTF-8'
          $rd = $js.DeserializeObject($wc.UploadString($s[1], 'POST', $js.Serialize(@{ action = 'pressNewsOrig'; dates = $dm; who = $who }))); $wc.Dispose(); if ($rd.ok) { $res += "$($s[0]) 기사 날짜 $([int]$rd.dated)건 바로잡음" } }
      }
    } catch { $res += "$($s[0]) 원문 주소 못 넘김" }
  }
  if (-not $okN) { throw ("받은 서버가 없습니다 — " + ($res -join ' · ')) }
  Write-Log ("성공  찾은 기사 $($items.Count)건 → " + ($res -join ' · '))
} catch {
  Write-Log ("실패  " + $_.Exception.Message)
  exit 1
}

if ($Setup) {
  # 매일 8시 30분 · 그때 꺼져 있었으면 켠 뒤에. 이미 걸려 있으면 이 PC · 이 폴더 것으로 다시 검
  $action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument ('-NoProfile -ExecutionPolicy Bypass -File "' + $PSCommandPath + '"')
  $trigger = New-ScheduledTaskTrigger -Daily -At '8:30am'
  Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings (New-ScheduledTaskSettingsSet -StartWhenAvailable) -Force | Out-Null
  '매일 자동 기사 찾기를 걸었습니다 (8시 30분 · 꺼져 있었으면 켠 뒤에).'
  '이 저장소 폴더를 옮기면 다시 -Setup 을 해 주세요.'
}
exit 0
