# 테스트 환경을 새로 시작 (2026-11-25 · docs 45절) — 새 개발을 시작할 때마다 한 번
#   1) 코드:  test 브랜치를 main 과 똑같이 (test 에 main 에 없는 커밋이 있으면 멈추고 알림 — 지우지 않음)
#   2) DB:    배포 DB(sayuwon) 의 모든 표를 읽어 테스트 DB(sayuwon-test) 를 비우고 그대로 넣음 (배포 DB 는 읽기만 함)
#   실행:        powershell -ExecutionPolicy Bypass -File tools\test-start.ps1
#   DB 만:       … -DbOnly        코드만: … -CodeOnly
#   세어만 보기: … -DryRun        (배포 DB 를 읽어 줄 수만 셈 · 테스트 DB 는 건드리지 않음)
#   열쇠 복사:   … -CopyKey       (TEST_SYNC_KEY 값을 클립보드에 — Cloudflare 테스트 서버의 비밀 값에 붙여 넣을 때)
# 필요한 것 (처음 한 번):
#   · tools\my-login.json 의 name · emp (배포 DB 를 읽을 로그인 · 없으면 이 스크립트가 빈 틀을 만듦 · 저장소에 올리지 않음)
#   · tools\test-sync-key.txt (없으면 이 스크립트가 만듦 · 저장소에 올리지 않음) 의 값을 테스트 서버 sayuwon-api-test 의 비밀 값 TEST_SYNC_KEY 로
#     ※ 배포 서버 sayuwon-api 에는 TEST_SYNC_KEY 를 절대 넣지 않음 (넣지 않으면 배포 DB 는 이 동작으로 지워질 수 없음)
param([switch]$DbOnly, [switch]$CodeOnly, [switch]$DryRun, [switch]$CopyKey)
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}   # 한글 출력이 어디서 돌려도 깨지지 않게
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\cf-url.ps1"   # 서버 주소 (계정 이름 바꾸기 전 · 뒤 모두)
$src = (Get-SyApiUrl 'sayuwon-api')        # 배포 서버 (읽기만)
$dst = (Get-SyApiUrl 'sayuwon-api-test')   # 테스트 서버 (비우고 다시 채움)
if ($dst -notlike '*sayuwon-api-test*' -or $dst -eq $src) { throw '받는 쪽이 테스트 서버가 아닙니다 — 멈춤' }
$order = 'members', 'calls', 'quotereq', 'quote_history', 'kv', 'clergy', 'press', 'manual', 'files', 'file_chunks'   # 멤버를 맨 먼저 (멤버가 없는 동안은 누구나 로그인되므로)
$maxBytes = 700000   # 한 번에 보내는 줄 묶음의 크기 (D1 은 값 하나 2MB 까지)
$utf8 = New-Object Text.UTF8Encoding $false
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

# ---- 열쇠 (TEST_SYNC_KEY) ----
$keyPath = Join-Path $PSScriptRoot 'test-sync-key.txt'
$key = ''
if (-not $DryRun -and -not $CodeOnly) {   # 세어만 볼 때 · 코드만 맞출 때는 열쇠가 필요 없음 (파일도 만들지 않음)
  if (-not (Test-Path $keyPath)) {
    $b = New-Object byte[] 24; (New-Object Security.Cryptography.RNGCryptoServiceProvider).GetBytes($b)
    [IO.File]::WriteAllText($keyPath, (($b | ForEach-Object { $_.ToString('x2') }) -join ''), $utf8)
    "열쇠 파일을 새로 만들었습니다: $keyPath  (앞 담당자에게 받은 열쇠가 있으면 이 파일 내용을 그 값으로 바꿔 넣으세요)"
  }
  $key = ([IO.File]::ReadAllText($keyPath)).Trim()
}
if ($CopyKey) { Set-Clipboard -Value $key; '열쇠(TEST_SYNC_KEY 값)를 클립보드에 복사했습니다. Cloudflare › sayuwon-api-test › Settings › Variables and Secrets 에 붙여 넣으세요.'; exit 0 }

# ---- 1) 코드: test = main ----
if (-not $DbOnly -and -not $DryRun) {
  $repo = Split-Path $PSScriptRoot -Parent
  if (git -C $repo status --porcelain) { '저장하지 않은 수정이 있습니다 — 먼저 커밋하거나 되돌린 뒤 다시 실행해 주세요.'; exit 1 }
  git -C $repo fetch --quiet origin; if ($LASTEXITCODE) { throw 'git fetch 실패' }
  $ahead = [int](git -C $repo rev-list --count origin/main..origin/test) + [int](git -C $repo rev-list --count origin/main..test)
  if ($ahead) { 'test 브랜치에 main 에 없는 커밋이 있습니다 (아직 메인에 푸시하지 않은 작업).'; '먼저 메인에 푸시할지, 버릴지 정한 뒤 다시 실행해 주세요.  확인: git log --oneline origin/main..test'; exit 1 }
  git -C $repo checkout --quiet test; if ($LASTEXITCODE) { throw 'git checkout test 실패' }
  git -C $repo merge --quiet --ff-only origin/main; if ($LASTEXITCODE) { throw 'test 를 main 에 맞추지 못했습니다' }
  git -C $repo push --quiet origin test; if ($LASTEXITCODE) { throw 'git push 실패' }
  '1) 코드: test 브랜치 = main  (' + (git -C $repo rev-parse --short test) + ')'
}
if ($CodeOnly) { exit 0 }

# ---- 2) DB: 배포 → 테스트 ----
function Post([string]$url, [string]$body) { $wc = New-Object Net.WebClient; $wc.Encoding = $utf8; try { return $wc.UploadString($url, 'POST', $body) } finally { $wc.Dispose() } }
function Need-Ok([string]$text, [string]$what) { if (-not $text.StartsWith('{"ok":true')) { throw ("$what — 서버가 거절했습니다: " + $text.Substring(0, [Math]::Min(200, $text.Length))) } }
# 서버 답 {"ok":true,"table":"…","rows":[ … ],"next":123} 에서 rows 안쪽 글자와 next 를 꺼냄 (큰 답도 통째로 풀지 않고 글자로만 다룸)
function Split-Page([string]$text) {
  Need-Ok $text '배포 DB 읽기'
  $a = $text.IndexOf('"rows":['); $b = $text.LastIndexOf('],"next":')
  if ($a -lt 0 -or $b -lt $a) { throw '서버 답의 모양이 예상과 다릅니다' }
  return @{ rows = $text.Substring($a + 8, $b - $a - 8); next = $text.Substring($b + 9).TrimEnd('}') }
}
# 묶음 하나에 든 줄 수 (2026-12-07): 글자 모양이 아니라 JSON 으로 풀어서 셈. 파일 조각(file_chunks)은 한 번에 한 줄씩만 받으므로 풀지 않음 (값 하나가 100만 자)
$json = $null; try { Add-Type -AssemblyName System.Web.Extensions; $json = New-Object Web.Script.Serialization.JavaScriptSerializer; $json.MaxJsonLength = [int]::MaxValue } catch {}
function Count-Rows([string]$rows, [int]$limit) {
  if (-not $rows.Length) { return 0 }
  if ($limit -eq 1) { return 1 }
  if ($json) { return @($json.DeserializeObject('[' + $rows + ']')).Count }
  return ([regex]::Matches($rows, '\{"seq":\d+,')).Count   # JSON 도구가 없는 PowerShell 에서만
}

try {
  # 내 로그인 (배포 DB 를 읽을 이름 · 사번): tools\my-login.json — 없으면 빈 틀을 만들고 멈춤 (예전 backup-config.json 이 있으면 거기서 옮김)
  $cfgPath = Join-Path $PSScriptRoot 'my-login.json'; $oldPath = Join-Path $PSScriptRoot 'backup-config.json'
  if (-not (Test-Path $cfgPath)) {
    $o = if (Test-Path $oldPath) { Get-Content $oldPath -Raw -Encoding UTF8 | ConvertFrom-Json } else { $null }
    [IO.File]::WriteAllText($cfgPath, ("{`r`n  `"name`": " + (ConvertTo-Json ([string]$o.name)) + ",`r`n  `"emp`": " + (ConvertTo-Json ([string]$o.emp)) + "`r`n}`r`n"), (New-Object Text.UTF8Encoding $true))
    if (-not $o -or -not $o.name -or -not $o.emp) { "로그인 파일을 만들었습니다: $cfgPath"; '메모장으로 열어 name 의 "" 안에 내 이름, emp 의 "" 안에 내 사번을 적고 저장한 뒤 다시 실행해 주세요.'; exit 2 }
  }
  $cfg = Get-Content $cfgPath -Raw -Encoding UTF8 | ConvertFrom-Json
  if (-not $cfg.name -or -not $cfg.emp) { "tools\my-login.json 에 name(이름) 과 emp(사번) 을 적어 주세요: $cfgPath"; exit 2 }
  $who = '{"name":' + (ConvertTo-Json ([string]$cfg.name)) + ',"emp":' + (ConvertTo-Json ([string]$cfg.emp)) + '}'
  $keyJson = ConvertTo-Json $key

  if (-not $DryRun) {
    $wc = New-Object Net.WebClient; $wc.Encoding = $utf8; $st = $wc.DownloadString($dst) | ConvertFrom-Json; $wc.Dispose()
    if (-not $st.testSync) {
      '테스트 서버가 아직 준비되지 않았습니다 (처음 한 번 · docs 45-3절):'
      '  ① Cloudflare › Workers & Pages › sayuwon-api-test › Edit code → cloudflare\worker.js 를 통째로 붙여 넣고 Deploy'
      '  ② 같은 서버 › Settings › Variables and Secrets › Add › Type = Secret · 이름 TEST_SYNC_KEY · 값 = 열쇠  (열쇠 복사: tools\test-start.ps1 -CopyKey)'
      exit 2
    }
  }
  $have = (Post $src ('{"action":"export","who":' + $who + '}') | ConvertFrom-Json)
  if (-not $have.ok) { throw ('배포 DB 로그인이 확인되지 않았습니다 (' + $have.error + ') — tools\my-login.json 의 이름 · 사번 확인') }
  $tables = $order | Where-Object { $have.tables -contains $_ }
  $extra = $have.tables | Where-Object { $order -notcontains $_ }
  if ($extra) { throw ('배포 DB 에 이 스크립트가 모르는 표가 있습니다: ' + ($extra -join ', ') + ' — tools\test-start.ps1 의 $order 와 cloudflare\worker.js 의 MIRROR 에 더해 주세요') }

  if (-not $DryRun) { Need-Ok (Post $dst ('{"action":"mirror","key":' + $keyJson + ',"step":"begin"}')) '테스트 DB 비우기'; '2) DB: 테스트 DB 를 비웠습니다. 배포 DB 에서 복사하는 중…' }
  $counts = @{}; $put = @{}   # 배포 DB 에서 읽은 줄 수 · 테스트 서버가 「받았다」고 답한 줄 수
  foreach ($t in $tables) {
    $after = '0'; $n = 0; $m = 0; $limit = if ($t -eq 'file_chunks') { 1 } else { 100 }
    while ($true) {
      $p = Split-Page (Post $src ('{"action":"export","table":"' + $t + '","after":' + $after + ',"limit":' + $limit + ',"who":' + $who + '}'))
      if ($limit -gt 1 -and $utf8.GetByteCount($p.rows) -gt $maxBytes) { $limit = [Math]::Max(1, [int][Math]::Floor($limit / 4)); continue }   # 묶음이 너무 크면 더 잘게 다시 받음
      if ($p.rows.Length) {
        $c = Count-Rows $p.rows $limit; $n += $c
        if (-not $DryRun) {
          $r = Post $dst ('{"action":"mirror","key":' + $keyJson + ',"table":"' + $t + '","rows":[' + $p.rows + ']}'); Need-Ok $r "테스트 DB 에 넣기 ($t)"
          $m += $(if ($r -match '"rows":(\d+)') { [int]$Matches[1] } else { $c })
        }
      }
      if ($p.next -eq 'null') { break }
      $after = $p.next
    }
    $counts[$t] = $n; $put[$t] = $m; ('   {0,-14} {1,6} 줄' -f $t, $n)
  }
  if ($DryRun) { '세어만 봤습니다 (테스트 DB 는 그대로).'; exit 0 }

  $done = Post $dst ('{"action":"mirror","key":' + $keyJson + ',"step":"done"}'); Need-Ok $done '마무리'
  # 세 수를 견줌: 배포에서 읽은 수 · 테스트 서버가 받았다고 답한 수 · 끝난 뒤 테스트 DB 에 있는 수
  #   읽은 수 ≠ 받은 수, 또는 테스트 DB 가 더 적음 = 복사가 덜 됨 (실패)
  #   테스트 DB 가 더 많음 = 복사는 다 됐고, 복사하는 사이 열려 있던 테스트 화면(테스트 사이트 · ?mock 없는 localhost)이 테스트 DB 에 새로 저장한 것 (2026-12-07 calls 620 · 621 — 다시 돌려도 그 화면이 또 저장해 똑같이 나옴)
  $got = ($done | ConvertFrom-Json).counts; $bad = @(); $more = @()
  foreach ($t in $tables) {
    $g = [int]$got.$t
    if ($put[$t] -ne $counts[$t] -or $g -lt $counts[$t]) { $bad += "$t (배포 $($counts[$t]) · 보냄 $($put[$t]) · 테스트 $g)" }
    elseif ($g -gt $counts[$t]) { $more += "$t +$($g - $counts[$t]) (배포 $($counts[$t]) · 테스트 $g)" }
  }
  if ($bad) { '⚠ 복사가 덜 됐습니다: ' + ($bad -join ' · ') + ' — 다시 실행해 주세요'; exit 1 }
  if ($more) {
    '끝났습니다. 배포 DB 의 줄은 모두 테스트 DB 로 복사됐습니다 (' + (Get-Date -Format 'yyyy-MM-dd HH:mm') + ').'
    '⚠ 다만 복사하는 사이 테스트 DB 에 새로 저장된 줄이 있습니다: ' + ($more -join ' · ')
    '   열려 있던 테스트 화면(테스트 사이트 · ?mock 없는 localhost)이 저장한 것입니다 — 배포 DB 에는 없는 시험 자료입니다.'
    '   배포 DB 와 똑같게 하려면 그 화면을 모두 닫고 다시 실행해 주세요 (그대로 써도 복사된 자료에는 문제가 없습니다).'
    exit 0
  }
  '끝났습니다. 테스트 DB 가 지금의 배포 DB 와 같습니다 (' + (Get-Date -Format 'yyyy-MM-dd HH:mm') + ').'
  '테스트 사이트는 새로고침(F5) · 로그인은 배포 사이트와 같은 이름 · 사번입니다.'
  exit 0
} catch {
  $m = $_.Exception.Message
  if ($m -like '*too_many*') { $m = '틀린 로그인이 이어져 서버가 잠시 막았습니다 — 15분 뒤 다시' }
  elseif ($m -like '*bad_key*') { $m += '  (테스트 서버의 TEST_SYNC_KEY 가 tools\test-sync-key.txt 와 같은지 확인)' }
  '실패: ' + $m
  if (-not $DryRun) { '테스트 DB 가 반쯤 채워진 상태일 수 있습니다 — 다시 실행하면 처음부터 다시 채웁니다.' }
  exit 1
}
