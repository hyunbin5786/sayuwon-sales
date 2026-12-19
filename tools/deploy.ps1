# 서버 코드(cloudflare\worker.js)를 Cloudflare 화면에 붙여 넣지 않고 올리는 도구 (2026-12-10 · 스킬 sayuwon-server 7절)
#   지금 어떤지만 보기:    powershell -ExecutionPolicy Bypass -File tools\deploy.ps1 -Status         (두 서버의 api 번호 · 이 폴더 파일의 번호 · 아무것도 안 바꿈)
#   테스트 서버에 올리기:  … -File tools\deploy.ps1 -Test        (sayuwon-api-test)
#   배포 서버에 올리기:    … -File tools\deploy.ps1 -Prod        (sayuwon-api · 사람이 「푸시」 라고 했을 때만 · 화면보다 서버 먼저 — CLAUDE.md 철칙 12)
#   올리지 않고 보기만:    … -Test -DryRun   또는   … -Prod -DryRun      (무엇을 어디에 올릴지 · 막히는 조건이 있는지)
#   같은 번호를 다시 올림: … -Test -Force    (테스트 서버에만 · 도구를 시험할 때)
#   짧은 링크 서버(cloudflare\go.js): … -Go -Status · -Go -Test (go-test) · -Go -Prod (go · 「푸시」 때만) — 번호는 파일의 app: 'sayuwon-go', v: 숫자 (2026-12-19 운영팀 「go · go-test 도 자동으로」)
#   대상 없이 부르면 아무것도 올리지 않고 쓰는 법만 보인다.
# 올리는 방식: Cloudflare API 「스크립트 내용만 바꾸기」(PUT …/workers/scripts/<이름>/content) — 코드만 바뀌고 서버에 걸린 연결(D1) · 비밀 값 · 환경 값 · 예약 작업은 그대로 둠.
#   올리기 앞뒤로 서버 설정의 연결 목록(이름 · 종류만 · 값은 읽지 않음)을 견주어 달라졌으면 「실패」로 알린다.
# 스스로 막는 것: ① 서버 이름은 아래 두 개로 고정 ② 파일의 api 번호가 서버보다 작으면 안 올림(옛 코드로 덮어쓰지 않음 · 같으면 「이미 같습니다」)
#   ③ -Prod 는 worker.js 에 저장 안 한 수정이 없고 · origin/test 에 올라간 것과 같고 · 테스트 서버가 이미 그 api 번호일 때만
# 열쇠 파일: tools\cf-deploy.json  {"accountId":"…","token":"…"}  — 저장소에 올리지 않음(.gitignore) · 없으면 빈 틀을 만들고 멈춤 · 메모장으로 직접 적음
#   ※ 이 토큰은 테스트 · 배포 두 서버의 코드를 모두 바꿀 수 있는 열쇠 — 저장소 · 답 · 클립보드에 넣지 않고 Claude 에게 말하지 않는다. 이 도구도 화면 · 오류 글에 찍지 않는다.
#   ※ 폴더 사본(세부 세션)에서 돌리면 저장소 폴더의 열쇠 파일을 그 자리에서 읽고(사본으로 옮기지 않음) -Test 만 된다 · -Prod 는 저장소 폴더에서만
#   ※ 이 파일이 없는 PC · 도구가 실패했을 때는 지금까지처럼 사람이 Cloudflare 화면에 붙여 넣는다 (스킬 sayuwon-server 7절 · 헌법 스물하나)
# 종료 코드: 0 = 됐음(또는 이미 같음) · 1 = 올리기 실패 또는 올린 뒤 확인이 안 맞음 · 2 = 올리지 않고 멈춤(열쇠 파일 없음 · 막는 조건)
param([switch]$Test, [switch]$Prod, [switch]$DryRun, [switch]$Status, [switch]$Force, [switch]$SelfTest, [switch]$Go)
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}   # 한글 출력이 어디서 돌려도 깨지지 않게
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$repo = Split-Path $PSScriptRoot -Parent
$file = Join-Path $repo $(if ($Go) { 'cloudflare\go.js' } else { 'cloudflare\worker.js' })
$fileRel = if ($Go) { 'cloudflare/go.js' } else { 'cloudflare/worker.js' }
$cfgPath = Join-Path $PSScriptRoot 'cf-deploy.json'
# 폴더 사본(git worktree · 세부 세션)에서 돌리면: 열쇠 파일은 사본에 두지 않고 저장소 폴더의 것을 그 자리에서 읽는다(옮기지 않음) · 올릴 수 있는 곳은 테스트 서버뿐 (2026-12-12 운영팀 「세부 세션에서도 테스트 서버에 · 메인은 메인 세션에서」)
$inCopy = $false; $cfgShown = 'tools\cf-deploy.json'
try {
  $common = [string](git -C $repo rev-parse --path-format=absolute --git-common-dir 2>$null)
  if ($common) {
    $mainRepo = [IO.Path]::GetFullPath((Split-Path $common.Trim() -Parent)).TrimEnd('\')
    if ($mainRepo -ne [IO.Path]::GetFullPath($repo).TrimEnd('\')) { $inCopy = $true; $cfgPath = Join-Path $mainRepo 'tools\cf-deploy.json'; $cfgShown = '저장소 폴더의 tools\cf-deploy.json' }
  }
} catch {}
# 서버는 이 두 개뿐 — 이름을 인자로 받지 않는다 (주소는 js\common.js 에 있는 것과 같음)
. "$PSScriptRoot\cf-url.ps1"   # 서버 주소 (계정 이름 바꾸기 전 · 뒤 모두)
#  짧은 링크 서버 go · go-test (cloudflare\go.js · DB · 비밀 값 없음): GET / 이 app = sayuwon-go 라고 답하는 주소
function Get-SyGoUrl([string]$name) {
  foreach ($sub in @('sayuwon', 'serendipity5786-9e7')) { $u = "https://$name.$sub.workers.dev/"; try { $j = Invoke-RestMethod -Uri $u -TimeoutSec 15; if ($j.ok -and $j.app -eq 'sayuwon-go') { return $u } } catch {} }
  return "https://$name.sayuwon.workers.dev/"
}
$servers = if ($Go) { @{
  test = @{ name = 'go-test'; label = '테스트 짧은 링크 서버'; url = (Get-SyGoUrl 'go-test') }
  prod = @{ name = 'go';      label = '배포 짧은 링크 서버';   url = (Get-SyGoUrl 'go') }
} } else { @{
  test = @{ name = 'sayuwon-api-test'; label = '테스트 서버'; url = (Get-SyApiUrl 'sayuwon-api-test') }
  prod = @{ name = 'sayuwon-api';      label = '배포 서버';   url = (Get-SyApiUrl 'sayuwon-api') }
} }
$cfApi = 'https://api.cloudflare.com/client/v4'

# ---- 올려도 되는지 (순수한 판단 · -SelfTest 가 가짜 값으로 돌려 봄). 돌려주는 것: @{ go = 올림? ; code = 종료 코드 ; msg = 알릴 글 }
function Test-Guard([string]$target, [int]$fileApi, [int]$serverApi, [int]$testApi, [bool]$dirty, [bool]$sameAsOriginTest, [bool]$force) {
  if ($target -ne 'test' -and $target -ne 'prod') { return @{ go = $false; code = 2; msg = '대상은 -Test 또는 -Prod 뿐입니다.' } }
  if ($fileApi -le 0) { return @{ go = $false; code = 2; msg = "cloudflare\worker.js 에서 api 번호를 찾지 못했습니다 (app: 'sayuwon-group-intake', api: 숫자)." } }
  if ($serverApi -lt 0) { return @{ go = $false; code = 2; msg = '서버가 응답하지 않아 지금 번호를 알 수 없습니다 — 올리지 않습니다 (인터넷 확인 뒤 다시).' } }
  if ($force -and $target -eq 'prod') { return @{ go = $false; code = 2; msg = '-Force 는 테스트 서버에만 씁니다 — 배포 서버에는 올리지 않습니다.' } }
  if ($target -eq 'prod') {
    if ($dirty) { return @{ go = $false; code = 2; msg = 'cloudflare\worker.js 에 저장(커밋)하지 않은 수정이 있습니다 — 배포 서버에는 저장해서 test 에 올린 것만 올립니다.' } }
    if (-not $sameAsOriginTest) { return @{ go = $false; code = 2; msg = '이 폴더의 cloudflare\worker.js 가 test 에 올라간 것(origin/test)과 다릅니다 — 먼저 test 에 올리거나 최신을 받은 뒤 다시.' } }
    if ($testApi -ne $fileApi) { return @{ go = $false; code = 2; msg = "테스트 서버가 api $testApi 입니다 (파일은 api $fileApi) — 테스트 서버에서 먼저 돌려 본 코드만 배포 서버에 올립니다. 먼저 -Test." } }
  }
  if ($fileApi -lt $serverApi) { return @{ go = $false; code = 2; msg = "파일의 api $fileApi 가 서버의 api $serverApi 보다 작습니다 — 옛 코드로 덮어쓰지 않습니다 (git 으로 최신을 받았는지 확인)." } }
  if ($fileApi -eq $serverApi -and -not $force) { return @{ go = $false; code = 0; msg = "이미 같습니다 (서버 api $serverApi = 파일 api $fileApi) — 올리지 않았습니다. 서버 코드를 고쳤다면 api 번호를 하나 올려야 합니다." } }
  return @{ go = $true; code = 0; msg = $(if ($fileApi -eq $serverApi) { "같은 번호(api $fileApi)를 다시 올립니다 (-Force)." } else { "api $serverApi → $fileApi" }) }
}
# 올린 뒤 서버 응답이 맞는지 (순수한 판단). $before · $after = 서버 주소를 부른 답(없으면 $null). 돌려주는 것: 안 맞는 것들의 글 (없으면 빈 목록)
function Test-After([string]$target, [int]$fileApi, $before, $after) {
  $bad = @()
  if (-not $after -or -not $after.ok) { return @('서버가 응답하지 않습니다') }
  if ([int]$after.api -ne $fileApi) { $bad += "api 번호가 $($after.api) 입니다 (파일은 $fileApi)" }
  if ([string]$after.db -ne 'd1') { $bad += 'db 가 d1 이 아닙니다' }
  if ($target -eq 'prod' -and $after.testSync) { $bad += '★ 배포 서버에 testSync 가 보입니다 (TEST_SYNC_KEY 가 들어 있음 · 철칙 4)' }
  if ($target -eq 'test' -and -not $after.testSync) { $bad += '테스트 서버의 testSync 가 사라졌습니다 (TEST_SYNC_KEY 연결이 풀림)' }
  if ($before) { foreach ($k in 'testSync', 'kma', 'naver') { if ([bool]$before.$k -ne [bool]$after.$k) { $bad += "$k 표시가 올리기 전과 다릅니다 (전 $([bool]$before.$k) · 후 $([bool]$after.$k))" } } }
  return $bad
}
function Get-FileApi([string]$text) { if ($text -match "app: 'sayuwon-group-intake', api: (\d+)") { return [int]$Matches[1] } return 0 }
function Get-FileGoVer([string]$text) { if ($text -match "app: 'sayuwon-go', v: (\d+)") { return [int]$Matches[1] } return 0 }
# 짧은 링크 서버를 올린 뒤 확인 (순수한 판단): app = sayuwon-go · 번호가 파일과 같은지
function Test-AfterGo([int]$fileApi, $after) {
  if (-not $after -or -not $after.ok -or [string]$after.app -ne 'sayuwon-go') { return @('짧은 링크 서버가 응답하지 않습니다 (app sayuwon-go)') }
  if ([int]$after.v -ne $fileApi) { return @("번호가 v $($after.v) 입니다 (파일은 v $fileApi)") }
  return @()
}

if ($SelfTest) {
  $t = @(
    @((Test-Guard 'test' 33 32 32 $true  $false $false), $true,  0),   # 테스트: 저장 안 한 수정이 있어도 올림
    @((Test-Guard 'test' 32 32 32 $false $true  $false), $false, 0),   # 같으면 「이미 같습니다」
    @((Test-Guard 'test' 32 32 32 $false $true  $true ), $true,  0),   # -Force 는 테스트에만
    @((Test-Guard 'test' 31 32 32 $false $true  $false), $false, 2),   # 옛 코드
    @((Test-Guard 'test' 31 32 32 $false $true  $true ), $false, 2),   # 옛 코드는 -Force 로도 안 됨
    @((Test-Guard 'test' 33 -1 -1 $false $true  $false), $false, 2),   # 서버 응답 없음
    @((Test-Guard 'test' 0  32 32 $false $true  $false), $false, 2),   # 번호 못 찾음
    @((Test-Guard 'prod' 33 32 33 $false $true  $false), $true,  0),   # 배포: 다 맞음
    @((Test-Guard 'prod' 33 32 33 $true  $true  $false), $false, 2),   # 저장 안 한 수정
    @((Test-Guard 'prod' 33 32 33 $false $false $false), $false, 2),   # origin/test 와 다름
    @((Test-Guard 'prod' 33 32 32 $false $true  $false), $false, 2),   # 테스트 서버가 아직 그 번호가 아님
    @((Test-Guard 'prod' 33 32 34 $false $true  $false), $false, 2),   # 테스트 서버가 다른 번호
    @((Test-Guard 'prod' 32 32 32 $false $true  $true ), $false, 2),   # 배포에는 -Force 없음
    @((Test-Guard 'prod' 32 32 32 $false $true  $false), $false, 0),   # 이미 같음
    @((Test-Guard 'prod' 31 32 31 $false $true  $false), $false, 2),   # 옛 코드
    @((Test-Guard 'other' 33 32 33 $false $true $false), $false, 2)
  )
  $i = 0; foreach ($c in $t) { $i++; if ($c[0].go -ne $c[1] -or $c[0].code -ne $c[2]) { throw "SelfTest 실패 (막는 조건 $i 번: $($c[0].msg))" } }
  $okT = [pscustomobject]@{ ok = $true; api = 33; db = 'd1'; testSync = $true; kma = $true }
  $okP = [pscustomobject]@{ ok = $true; api = 33; db = 'd1'; kma = $true }
  if ((Test-After 'test' 33 $okT $okT).Count) { throw 'SelfTest 실패 (확인 1)' }
  if ((Test-After 'prod' 33 $okP $okP).Count) { throw 'SelfTest 실패 (확인 2)' }
  if (-not (Test-After 'prod' 33 $okP $okT).Count) { throw 'SelfTest 실패 (배포 서버의 testSync 를 못 알아봄)' }
  if (-not (Test-After 'test' 33 $okT $okP).Count) { throw 'SelfTest 실패 (테스트 서버의 testSync 가 사라진 것을 못 알아봄)' }
  if (-not (Test-After 'test' 34 $okT $okT).Count) { throw 'SelfTest 실패 (번호가 다른 것을 못 알아봄)' }
  if (-not (Test-After 'test' 33 $okT ([pscustomobject]@{ ok = $true; api = 33; db = 'd1'; testSync = $true })).Count) { throw 'SelfTest 실패 (kma 가 사라진 것을 못 알아봄)' }
  if (-not (Test-After 'test' 33 $okT $null).Count) { throw 'SelfTest 실패 (응답 없음을 못 알아봄)' }
  if ((Get-FileApi "x app: 'sayuwon-group-intake', api: 32, db") -ne 32 -or (Get-FileApi 'api: 7') -ne 0) { throw 'SelfTest 실패 (번호 읽기)' }
  if ((Get-FileGoVer "{ ok: true, app: 'sayuwon-go', v: 3 }") -ne 3 -or (Get-FileGoVer 'v: 3') -ne 0) { throw 'SelfTest 실패 (짧은 링크 번호 읽기)' }
  if ((Test-AfterGo 2 ([pscustomobject]@{ ok = $true; app = 'sayuwon-go'; v = 2 })).Count) { throw 'SelfTest 실패 (짧은 링크 확인 1)' }
  if (-not (Test-AfterGo 2 ([pscustomobject]@{ ok = $true; app = 'sayuwon-go'; v = 1 })).Count) { throw 'SelfTest 실패 (짧은 링크 번호가 다른 것을 못 알아봄)' }
  if (-not (Test-AfterGo 2 $null).Count) { throw 'SelfTest 실패 (짧은 링크 응답 없음을 못 알아봄)' }
  'SelfTest 통과'; exit 0
}

# ---- 서버 주소를 불러 지금 상태를 읽음 (로그인 없이 되는 응답 · 토큰과 상관없음)
function Get-Server([string]$url) {
  try { $wc = New-Object Net.WebClient; $wc.Encoding = [Text.Encoding]::UTF8; try { return ($wc.DownloadString($url + '?t=' + [DateTime]::UtcNow.Ticks) | ConvertFrom-Json) } finally { $wc.Dispose() } } catch { return $null }
}
function Api-Of($j) { if ($Go) { if ($j -and $j.ok -and $j.app -eq 'sayuwon-go') { return [int]$j.v } return -1 }; if ($j -and $j.ok) { return [int]$j.api } return -1 }   # 짧은 링크 서버는 v 번호

if (-not (Test-Path -LiteralPath $file)) { "서버 코드 파일이 없습니다: $fileRel"; exit 2 }
$code = [IO.File]::ReadAllText($file, [Text.Encoding]::UTF8)
$fileApi = if ($Go) { Get-FileGoVer $code } else { Get-FileApi $code }
$vw = if ($Go) { 'v' } else { 'api' }   # 번호 이름 (짧은 링크 서버 = v)

# ---- 열쇠 파일 (값은 어디에도 찍지 않음)
function Read-Cfg {
  if (-not (Test-Path -LiteralPath $cfgPath)) { return $null }
  try { $c = Get-Content -LiteralPath $cfgPath -Raw -Encoding UTF8 | ConvertFrom-Json } catch { return @{ bad = '파일의 모양이 깨졌습니다 (따옴표 · 쉼표 확인)' } }
  $a = ([string]$c.accountId).Trim(); $t = ([string]$c.token).Trim()
  if (-not $a -or -not $t) { return @{ bad = '두 값이 아직 비어 있습니다' } }
  if ($a -notmatch '^[0-9a-fA-F]{32}$') { return @{ bad = 'accountId 는 영문 · 숫자 32자입니다 (Cloudflare › Workers & Pages 오른쪽의 Account ID)' } }
  if ($t -match '\s' -or $t.Length -lt 20) { return @{ bad = 'token 값이 너무 짧거나 빈칸이 들어 있습니다' } }
  return @{ accountId = $a.ToLower(); token = $t }
}
function Cfg-State { $c = Read-Cfg; if (-not $c) { return '없음' } elseif ($c.bad) { return '있지만 못 씀 — ' + $c.bad } else { return '있음' } }

if ($Status -or (-not $Test -and -not $Prod)) {
  $jt = Get-Server $servers.test.url; $jp = Get-Server $servers.prod.url
  "이 폴더의 파일 : $vw " + $fileApi + "  ($fileRel)"
  if ($Go) {
    $servers.test.label + ' : ' + $(if ((Api-Of $jt) -ge 0) { 'v ' + (Api-Of $jt) } else { '응답 없음' }) + '  (go-test)'
    $servers.prod.label + ' : ' + $(if ((Api-Of $jp) -ge 0) { 'v ' + (Api-Of $jp) } else { '응답 없음' }) + '  (go)'
  } else {
  '테스트 서버    : ' + $(if ($jt) { 'api ' + (Api-Of $jt) + $(if ($jt.testSync) { '' } else { '  ⚠ testSync 없음' }) } else { '응답 없음' })
  '배포 서버      : ' + $(if ($jp) { 'api ' + (Api-Of $jp) + $(if ($jp.testSync) { '  ★ 위험: testSync 가 보임 (철칙 4)' } else { '' }) } else { '응답 없음' })
  }
  '열쇠 파일      : ' + (Cfg-State) + "  ($cfgShown)" + $(if ($inCopy) { ' · 폴더 사본 — 테스트 서버에만 올릴 수 있음' } else { '' })
  if (-not $Status) {
    ''
    '쓰는 법 (대상을 적지 않아 아무것도 올리지 않았습니다):'
    '  tools\deploy.ps1 -Status          두 서버와 파일의 api 번호만 봄'
    '  tools\deploy.ps1 -Test            테스트 서버(sayuwon-api-test)에 올림'
    '  tools\deploy.ps1 -Prod            배포 서버(sayuwon-api)에 올림 — 「푸시」 때만 · 테스트 서버에 먼저 올린 코드만'
    '  … -Test -DryRun / -Prod -DryRun   올리지 않고 무엇을 어디에 올릴지만 봄'
    '  tools\deploy.ps1 -Go -Test        짧은 링크 서버(go-test · cloudflare\go.js)에 올림 · -Go -Prod = go (「푸시」 때만)'
  }
  exit 0
}
if ($Test -and $Prod) { '-Test 와 -Prod 를 함께 쓸 수 없습니다 — 테스트 서버에 먼저 올리고, 확인한 뒤 배포 서버에 올립니다.'; exit 2 }
$target = if ($Prod) { 'prod' } else { 'test' }
if ($inCopy -and $target -eq 'prod') { '폴더 사본(세부 세션)에서는 배포 서버에 올리지 않습니다 — 배포 서버는 저장소 폴더(큰 대화)에서 「푸시」 때만. 사본에서는 -Test 만 됩니다.'; exit 2 }
$sv = $servers[$target]

# ---- 지금 상태 · 막는 조건
$before = Get-Server $sv.url; $serverApi = Api-Of $before
$testApi = if ($target -eq 'test') { $serverApi } else { Api-Of (Get-Server $servers.test.url) }
$dirty = $false; $same = $true
if ($target -eq 'prod') {
  git -C $repo fetch --quiet origin 2>$null
  if ($LASTEXITCODE) { 'git fetch 가 안 됩니다 — test 에 올라간 것과 견줄 수 없어 배포 서버에 올리지 않습니다.'; exit 2 }
  $dirty = [bool](git -C $repo status --porcelain -- $fileRel)
  git -C $repo diff --quiet origin/test -- $fileRel; $same = ($LASTEXITCODE -eq 0)
}
$g = Test-Guard $target $fileApi $serverApi $testApi $dirty $same ([bool]$Force)
if ($Go) { $g.msg = $g.msg.Replace("(app: 'sayuwon-group-intake', api: 숫자)", "(app: 'sayuwon-go', v: 숫자)").Replace('cloudflare\worker.js', $fileRel).Replace('api ', 'v ').Replace('테스트 서버', '테스트 짧은 링크 서버').Replace('배포 서버', '배포 짧은 링크 서버') }   # 짧은 링크 서버의 글
'대상   : ' + $sv.label + ' (' + $sv.name + ')'
'파일   : ' + $fileRel + ' · ' + $vw + ' ' + $fileApi + ' · ' + ('{0:N0}' -f (Get-Item -LiteralPath $file).Length) + ' 바이트'
'서버   : ' + $(if ($serverApi -ge 0) { "$vw $serverApi" } else { '응답 없음' }) + $(if ($target -eq 'prod') { " · 테스트 쪽 $vw $testApi" } else { '' })
if ($DryRun) {
  '열쇠   : ' + (Cfg-State)
  '판단   : ' + $(if ($g.go) { '올릴 수 있습니다 — ' } else { '올리지 않습니다 — ' }) + $g.msg
  '(-DryRun — 아무것도 올리지 않았습니다)'
  exit $(if ($g.go) { 0 } else { $g.code })
}
if (-not $g.go) { $g.msg; exit $g.code }
if ($before -and $target -eq 'prod' -and $before.testSync) { '★ 배포 서버에 testSync 가 보입니다 (TEST_SYNC_KEY 가 들어 있음 · 철칙 4) — 올리지 않습니다. Cloudflare › sayuwon-api › Settings › Variables and Secrets 에서 먼저 지웁니다.'; exit 2 }

# ---- 열쇠 파일: 없으면 빈 틀을 만들고 멈춤
if ($inCopy -and -not (Test-Path -LiteralPath $cfgPath)) { '저장소 폴더에 열쇠 파일(tools\cf-deploy.json)이 없습니다 — 사본에서는 만들지 않습니다. 큰 대화에 알리거나 사람이 Cloudflare 화면에 붙여 넣습니다 (스킬 sayuwon-server 7절).'; exit 2 }
if (-not (Test-Path -LiteralPath $cfgPath)) {
  [IO.File]::WriteAllText($cfgPath, "{`r`n  `"accountId`": `"`",`r`n  `"token`": `"`"`r`n}`r`n", (New-Object Text.UTF8Encoding $false))
  "열쇠 파일을 만들었습니다: $cfgPath"
  '메모장으로 열어 accountId 의 "" 안에 Cloudflare 계정 번호(Account ID), token 의 "" 안에 API 토큰을 적고 저장한 뒤 다시 실행해 주세요.'
  '(이 값은 Claude 에게 말하지 않습니다 · 이 파일은 저장소에 올라가지 않습니다)'
  exit 2
}
$cfg = Read-Cfg
if ($cfg.bad) { "tools\cf-deploy.json 을 쓸 수 없습니다 — $($cfg.bad).  메모장으로 열어 고쳐 주세요: $cfgPath"; exit 2 }

# ---- Cloudflare API (오류 글에는 상태 번호와 Cloudflare 가 준 글만 — 토큰은 찍지 않음)
Add-Type -AssemblyName System.Net.Http
$http = New-Object Net.Http.HttpClient
$http.Timeout = [TimeSpan]::FromSeconds(120)
$http.DefaultRequestHeaders.Authorization = New-Object Net.Http.Headers.AuthenticationHeaderValue('Bearer', $cfg.token)
function Cf([string]$method, [string]$path, $content) {
  $req = New-Object Net.Http.HttpRequestMessage((New-Object Net.Http.HttpMethod $method), ($cfApi + $path))
  if ($content) { $req.Content = $content }
  try { $res = $http.SendAsync($req).GetAwaiter().GetResult() } catch { throw 'Cloudflare 에 닿지 못했습니다 (인터넷 확인)' }
  $text = $res.Content.ReadAsStringAsync().GetAwaiter().GetResult()
  $j = $null; try { $j = $text | ConvertFrom-Json } catch {}
  if (-not $res.IsSuccessStatusCode -or -not $j -or -not $j.success) {
    $why = if ($j -and $j.errors) { (@($j.errors) | ForEach-Object { "$($_.code) $($_.message)" }) -join ' · ' } else { '' }
    $hint = switch ([int]$res.StatusCode) { 400 { $(if ($why -like '*uthenticat*') { ' — 토큰이 틀렸거나 지워졌습니다 (tools\cf-deploy.json 의 token 확인)' } else { '' }) } 401 { ' — 토큰이 틀렸거나 지워졌습니다' } 403 { ' — 토큰에 이 일의 권한이 없습니다 (Workers Scripts: Edit)' } 404 { ' — 계정 번호(accountId)나 서버 이름이 맞지 않습니다' } default { '' } }
    throw ("Cloudflare 가 거절했습니다 (HTTP $([int]$res.StatusCode))$hint" + $(if ($why) { " : $why" } else { '' })).Replace($cfg.token, '***')
  }
  return $j
}
# 서버에 걸린 연결 목록을 「종류:이름」 글자로 (값은 읽지 않음 · 올리기 앞뒤를 견줌)
function Get-Bindings {
  $s = Cf 'GET' "/accounts/$($cfg.accountId)/workers/scripts/$($sv.name)/settings" $null
  $cron = '?'; try { $c = Cf 'GET' "/accounts/$($cfg.accountId)/workers/scripts/$($sv.name)/schedules" $null; $cron = (@(@($c.result.schedules) | Where-Object { $_ } | ForEach-Object { [string]$_.cron } | Sort-Object) -join ' , ') } catch {}   # 예약 작업(cron) — 못 읽으면 견주지 않음
  return @{ list = @(@($s.result.bindings) | Where-Object { $_ } | ForEach-Object { "$($_.type):$($_.name)" } | Sort-Object); compat = ([string]$s.result.compatibility_date + ' ' + ((@($s.result.compatibility_flags) | Where-Object { $_ } | Sort-Object) -join ',')).Trim(); cron = $cron }
}

try {
  $b0 = Get-Bindings
  if (-not $Go -and -not ($b0.list -like 'd1:*')) { throw '서버 설정에 D1 연결이 보이지 않습니다 — 서버 이름 · 계정이 맞는지 확인 (올리지 않았습니다)' }
  if ($target -eq 'prod' -and ($b0.list -like '*:TEST_SYNC_KEY')) { throw '★ 배포 서버에 TEST_SYNC_KEY 가 들어 있습니다 (철칙 4) — 올리지 않았습니다' }
  '연결   : ' + $b0.list.Count + '개' + $(if ($Go) { ' (짧은 링크 서버 — 그대로 둡니다)' } else { ' (D1 · 비밀 값 등 — 그대로 둡니다)' })
  '올리는 중… ' + $g.msg

  # 코드만 바꾸기: multipart — metadata(어느 조각이 본문인지) + worker.js(ES 모듈). 파일 바이트를 그대로 보냄(한글 주석이 깨지지 않게)
  $mp = New-Object Net.Http.MultipartFormDataContent
  $meta = New-Object Net.Http.StringContent('{"main_module":"worker.js"}', [Text.Encoding]::UTF8, 'application/json')
  $mp.Add($meta, 'metadata')
  $bytes = [IO.File]::ReadAllBytes($file)
  if ($bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF) { $bytes = $bytes[3..($bytes.Length - 1)] }   # 파일 맨 앞 표시(BOM)가 있으면 빼고 보냄
  $part = New-Object Net.Http.ByteArrayContent(, [byte[]]$bytes)
  $part.Headers.ContentType = [Net.Http.Headers.MediaTypeHeaderValue]::Parse('application/javascript+module')
  $mp.Add($part, 'worker.js', 'worker.js')
  Cf 'PUT' "/accounts/$($cfg.accountId)/workers/scripts/$($sv.name)/content" $mp | Out-Null

  # 올린 뒤 확인: 연결 목록이 그대로인지 · 서버 응답의 번호와 표시
  $b1 = Get-Bindings
  $bad = @()
  if (($b0.list -join '|') -ne ($b1.list -join '|')) { $bad += '서버에 걸린 연결 목록이 올리기 전과 다릅니다 (전 ' + $b0.list.Count + '개 · 후 ' + $b1.list.Count + '개)' }
  if ($b0.compat -ne $b1.compat) { $bad += "호환 날짜 · 표시(compatibility date · flags)가 바뀌었습니다 ($($b0.compat) → $($b1.compat))" }
  if ($b0.cron -ne '?' -and $b1.cron -ne '?' -and $b0.cron -ne $b1.cron) { $bad += "예약 작업(Cron Trigger)이 바뀌었습니다 (전 '$($b0.cron)' · 후 '$($b1.cron)')" }
  $after = $null
  for ($i = 0; $i -lt 15; $i++) { $after = Get-Server $sv.url; if ((Api-Of $after) -eq $fileApi -and ($i -gt 0 -or -not $Force)) { break }; Start-Sleep -Seconds 2 }
  $bad += $(if ($Go) { Test-AfterGo $fileApi $after } else { Test-After $target $fileApi $before $after })
  if ($bad.Count) {
    '실패 · 연결이 풀렸을 수 있음:'
    $bad | ForEach-Object { '  · ' + $_ }
    "볼 곳: Cloudflare › Workers & Pages › $($sv.name) › Settings › Bindings(D1 = DB) · Variables and Secrets · Trigger Events(Cron) — 안 되면 지금까지처럼 Edit code 에 붙여 넣기 (스킬 sayuwon-server 7절)"
    exit 1
  }
  if ($Go) { "됐습니다. $($sv.label)($($sv.name)) = v $([int]$after.v) · 연결 $($b1.list.Count)개 그대로"; exit 0 }
  "됐습니다. $($sv.label)($($sv.name)) = api $([int]$after.api) · db d1 · 연결 $($b1.list.Count)개 그대로" + $(if ($target -eq 'test') { ' · testSync 그대로' } else { ' · testSync 없음' })
  exit 0
} catch {
  '실패: ' + ([string]$_.Exception.Message).Replace($cfg.token, '***')
  '서버가 지금 어떤지: tools\deploy.ps1 -Status  ·  안 되면 지금까지처럼 Cloudflare 화면에 붙여 넣습니다 (스킬 sayuwon-server 7절)'
  exit 1
} finally { $http.Dispose() }
