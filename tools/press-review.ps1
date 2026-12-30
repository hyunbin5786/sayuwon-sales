# 기자 구분 전체 검토를 Claude 가 할 때 쓰는 도구 (2026-12-30 · 홍보 기자 리스트 「기자 구분 검토」 › 「전체 검토」 · 서버 pressReview · pressReviewPut · CLAUDE.md 10절 「기자 구분 검토해줘」)
#   요청 · 마지막 검토 · 정하지 않은 결과 수 보기:  powershell -ExecutionPolicy Bypass -File tools\press-review.ps1 -Status     (요청이 있으면 종료 코드 3)
#   검토할 기자 목록 받기:                          … -File tools\press-review.ps1 -Get      → 내 문서\사유원-기자검토\기자목록-날짜.json (이름 · 직위 · 매체 · 지금 구분 · 근거 기사만 · 연락처는 받지 않음)
#   검토 결과 넣기:                                 … -File tools\press-review.ps1 -Put <결과.json>   (먼저 -DryRun 을 붙여 세어만 봄)
#     결과.json = {"n": 살펴본 기자 수, "items":[{"id":"기자 id","to":"제안 구분(여럿이면 「A, B」)","why":"근거 한 줄","src":["기사 주소", …]}]} — 바뀌는 기자만 · 지금 구분과 같으면 빠짐
#     넣으면 앞의 결과는 통째로 바뀌고 요청은 지워짐 · 첫 화면 공통 업무 「기자 구분 검토 n명」이 뜸 · 기자 구분은 사람이 화면에서 「바꾸기」 할 때만 바뀜
#   -Test 를 붙이면 테스트 서버(sayuwon-api-test)
# 로그인은 tools\my-login.json (name · emp · 저장소에 올리지 않음) · 결과 넣기(pressReviewPut)는 그 사람이 멤버관리의 관리자일 때만 됨
# ※ 받은 목록 · 결과 파일은 저장소 폴더 밖(내 문서\사유원-기자검토)에만 둔다 — 기자 이름 · 매체가 들어 있다 (철칙 11)
param([switch]$Status, [switch]$Get, [string]$Put, [switch]$DryRun, [switch]$Test)
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\cf-url.ps1"
$api = Get-SyApiUrl $(if ($Test) { 'sayuwon-api-test' } else { 'sayuwon-api' })
$dir = Join-Path ([Environment]::GetFolderPath('MyDocuments')) '사유원-기자검토'
$cfgPath = Join-Path $PSScriptRoot 'my-login.json'
if (-not (Test-Path $cfgPath)) { "로그인 파일이 없습니다: $cfgPath (tools\backup.ps1 을 한 번 돌리면 빈 틀이 생깁니다 · 이름 · 사번은 사람이 메모장으로 적음)"; exit 2 }
$cfg = Get-Content $cfgPath -Raw -Encoding UTF8 | ConvertFrom-Json
if (-not $cfg.name -or -not $cfg.emp) { "tools\my-login.json 에 name · emp 를 적어 주세요."; exit 2 }
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$utf8 = New-Object Text.UTF8Encoding $false
function Call-Sy($o) {
  $o.who = @{ name = [string]$cfg.name; emp = [string]$cfg.emp }
  $wc = New-Object Net.WebClient; $wc.Encoding = $utf8; $wc.Headers['Content-Type'] = 'application/json'
  try { $t = $wc.UploadString($api, 'POST', ($o | ConvertTo-Json -Depth 8 -Compress)) } finally { $wc.Dispose() }
  $j = $t | ConvertFrom-Json
  if (-not $j.ok) { $e = [string]$j.error; if ($e -eq 'bad_key') { $e = '로그인이 확인되지 않았습니다 (my-login.json 의 이름 · 사번)' } elseif ($e -eq 'not_admin') { $e = '관리자만 검토 결과를 넣을 수 있습니다 (멤버관리 › 관리자)' } elseif ($e -eq 'bad_action') { $e = '서버가 예전 코드입니다 (api 127 이상이어야 함)' }; throw "서버가 거절했습니다: $e" }
  return $j
}
$day = { param($s) if ($s) { ([datetime]$s).ToLocalTime().ToString('yyyy-MM-dd HH:mm') } else { '' } }
$where = if ($Test) { '테스트 서버' } else { '배포 서버' }

if ($Status -or (-not $Get -and -not $Put)) {
  $j = Call-Sy @{ action = 'pressReview'; peek = 1 }
  "[$where] 마지막 전체 검토: " + $(if ($j.run) { (& $day $j.run.at) + " · 살펴본 기자 $($j.run.n)명" } else { '없음' })
  "[$where] 정하지 않은 결과: $($j.n)명"
  if ($j.req) { "[$where] 화면에서 요청한 전체 검토가 있습니다: " + (& $day $j.req.at) + " · " + $j.req.by; exit 3 }
  "[$where] 요청 없음"; exit 0
}

if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
$repo = [IO.Path]::GetFullPath((Split-Path $PSScriptRoot -Parent)); if ([IO.Path]::GetFullPath($dir).StartsWith($repo, [StringComparison]::OrdinalIgnoreCase)) { '저장할 폴더가 저장소 안입니다 — 멈춥니다.'; exit 2 }

if ($Get) {
  $j = Call-Sy @{ action = 'pressList' }
  $L = @($j.items | ForEach-Object { [ordered]@{ id = $_.id; name = $_.name; pos = $_.pos; media = $_.media; cat = $_.cat; beat = $_.beat; beatsrc = (([string]$_.beatsrc) -split "`n" | Where-Object { $_ -match '^https?://' }) } })
  $f = Join-Path $dir ('기자목록-' + (Get-Date -Format 'yyyyMMdd-HHmm') + $(if ($Test) { '-test' } else { '' }) + '.json')
  [IO.File]::WriteAllText($f, ($L | ConvertTo-Json -Depth 5), $utf8)
  "[$where] 기자 $($L.Count)명을 받았습니다: $f"; exit 0
}

if ($Put) {
  if (-not (Test-Path -LiteralPath $Put)) { "결과 파일이 없습니다: $Put"; exit 2 }
  $R = Get-Content -LiteralPath $Put -Raw -Encoding UTF8 | ConvertFrom-Json
  $beats = '여행 · 레저','호텔 · 유통','문화 · 공연','미술 · 건축 · 디자인','라이프스타일 · 리빙','패션 · 뷰티','푸드 · 와인','경제 · 산업','사회 · 지역','연예 · 스포츠','정치 · 국제','기타','확인 필요'   # js/presslib.js BEATS 와 같게
  $now = @{}; (Call-Sy @{ action = 'pressList' }).items | ForEach-Object { $now[$_.id] = [string]$_.beat }
  $norm = { param($s) ((([string]$s) -split ',') | ForEach-Object { $_.Trim() } | Where-Object { $_ }) -join ', ' }
  $bad = @(); $same = 0; $out = @()
  foreach ($x in @($R.items)) {
    $id = [string]$x.id; $to = & $norm $x.to
    if (-not $now.ContainsKey($id)) { $bad += "없는 기자 id: $id"; continue }
    $miss = @(($to -split ', ') | Where-Object { $beats -notcontains $_ }); if (-not $to -or $miss.Count) { $bad += "$id 구분이 목록에 없음: $to"; continue }
    if ($to -eq (& $norm $now[$id])) { $same++; continue }
    $out += @{ id = $id; from = (& $norm $now[$id]); to = $to; why = [string]$x.why; src = ((@($x.src) | Where-Object { $_ }) -join "`n") }
  }
  $n = [Math]::Max([int]$R.n, $out.Count)
  "[$where] 살펴본 기자 $n명 · 바뀔 기자 $($out.Count)명 · 지금과 같아 뺀 것 $same명 · 문제 $($bad.Count)건"
  $bad | Select-Object -First 20
  if ($bad.Count) { '문제가 있는 줄을 고친 뒤 다시 넣어 주세요.'; exit 1 }
  if ($DryRun) { '(-DryRun: 보내지 않았습니다)'; exit 0 }
  $j = Call-Sy @{ action = 'pressReviewPut'; n = $n; items = $out }
  "[$where] 넣었습니다 — 정하지 않은 결과 $($j.n)명 (첫 화면 공통 업무 「기자 구분 검토」)"; exit 0
}
