# 기자 구분 전체 검토를 Claude 가 할 때 쓰는 도구 (2026-12-30 · 홍보 기자 리스트 「기자 구분 검토」 › 「전체 검토」 · 서버 pressReview · pressReviewPut · CLAUDE.md 10절 「기자 구분 검토해줘」)
#   요청 · 마지막 검토 · 정하지 않은 결과 수 보기:  powershell -ExecutionPolicy Bypass -File tools\press-review.ps1 -Status     (전체 검토 요청이면 종료 코드 3 · 「근거 기사 없는 기자만」 요청이면 4 · 요청이 없는데 매체 구분 「AI 대기」 기자가 있으면 5)
#   검토할 기자 목록 받기:                          … -File tools\press-review.ps1 -Get      → 내 문서\사유원-기자검토\기자목록-날짜.json (이름 · 직위 · 매체 · 지금 구분 · 근거 기사만 · 연락처는 받지 않음)
#     -Get -NoSrc = 근거 기사가 하나도 없는 기자만 (기자목록-날짜-nosrc.json)
#     -Get -CatWait = 매체 구분 「AI 대기」 기자만 (새 기사 · 직접 추가로 들어왔는데 매체 구분이 빈 기자 · 기자목록-날짜-cat.json · 2026-12-31)
#       기자마다 cwait = 매체 구분 AI 대기인가 · samecat = 같은 매체(빈칸 · 대소문자 무시) 기자들의 매체 구분(가장 많은 것) · 받을 때 「쓸 수 있는 매체 구분」 목록을 보여 줌
#   검토 결과 넣기:                                 … -File tools\press-review.ps1 -Put <결과.json>   (먼저 -DryRun 을 붙여 세어만 봄)
#     결과.json = {"mode":"all" 또는 "nosrc", "n": 살펴본 기자 수, "items":[{"id":"기자 id","to":"제안 구분(여럿이면 「A, B」)","why":"근거 한 줄","src":["기사 주소", …]}]}
#       기사를 찾은 기자는 모두 적는다 — 구분이 바뀌면 결과 표(사람이 「바꾸기 · 그대로」) · 구분이 그대로면(to 가 지금과 같거나 비었으면) 근거 기사만 바로 새 기사로 바꿈(수정일 그대로 · api 128 · 2026-12-30)
#       mode "nosrc" = 근거 기사 없는 기자만 살펴본 것 — 앞 결과에 더하고 「마지막 전체 검토」 날짜는 그대로 · 없으면 전체
#       "cat":"매체 구분" = 매체 구분 AI 대기 기자에게 제안할 매체 구분(쓸 수 있는 목록 안에서 · 지금 매체 구분이 있는 기자는 무시) → 결과 표(사람이 「바꾸기 · 그대로」 · api 131)
#       mode "cat" = 매체 구분 AI 대기 기자만 살펴본 것 — 앞 결과에 더하고 「마지막 전체 검토」 · 「근거 기사 찾기」 날짜는 그대로
#     넣으면 앞의 결과는 통째로 바뀌고 요청은 지워짐 · 첫 화면 공통 업무 「기자 구분 검토 n명」이 뜸 · 기자 구분은 사람이 화면에서 「바꾸기」 할 때만 바뀜
#   -Test 를 붙이면 테스트 서버(sayuwon-api-test)
# 로그인은 tools\my-login.json (name · emp · 저장소에 올리지 않음) · 결과 넣기(pressReviewPut)는 그 사람이 멤버관리의 관리자일 때만 됨
# ※ 받은 목록 · 결과 파일은 저장소 폴더 밖(내 문서\사유원-기자검토)에만 둔다 — 기자 이름 · 매체가 들어 있다 (철칙 11)
param([switch]$Status, [switch]$Get, [string]$Put, [switch]$DryRun, [switch]$Test, [switch]$NoSrc, [switch]$CatWait)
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
  if (-not $j.ok) { $e = [string]$j.error; if ($e -eq 'bad_key') { $e = '로그인이 확인되지 않았습니다 (my-login.json 의 이름 · 사번)' } elseif ($e -eq 'not_admin') { $e = '관리자만 검토 결과를 넣을 수 있습니다 (멤버관리 › 관리자)' } elseif ($e -eq 'bad_action') { $e = '서버가 예전 코드입니다 (api 131 이상이어야 함)' }; throw "서버가 거절했습니다: $e" }
  return $j
}
$day = { param($s) if ($s) { ([datetime]$s).ToLocalTime().ToString('yyyy-MM-dd HH:mm') } else { '' } }
$where = if ($Test) { '테스트 서버' } else { '배포 서버' }
# 매체 구분 「AI 대기」 (2026-12-31 · js/presslib.js catWait 와 같게) = 새 기사 · 직접 추가로 들어왔는데 매체 구분이 빈 기자
$cwOf = { param($r) (([string]$r.list) -eq '새 기사' -or ([string]$r.list) -eq '직접 추가') -and -not ([string]$r.cat).Trim() }
$mKey = { param($s) (([string]$s) -replace '\s', '').ToLower() }
$BKCATS = '온라인','경제지','종합지','잡지','멤버십지','통신사','방송사','지역지','스포츠지','푸드지'   # js/press.js BK_CATS 와 같게 · 쓸 수 있는 매체 구분 = 이것 + 지금 리스트에 쓰인 것
$catsOf = { param($items) @($BKCATS + @($items | ForEach-Object { ([string]$_.cat).Trim() } | Where-Object { $_ }) | Select-Object -Unique) }

if ($Status -or (-not $Get -and -not $Put)) {
  $j = Call-Sy @{ action = 'pressReview'; peek = 1 }
  "[$where] 마지막 전체 검토: " + $(if ($j.run) { (& $day $j.run.at) + " · 살펴본 기자 $($j.run.n)명" } else { '없음' })
  "[$where] 정하지 않은 결과: $($j.n)명"
  if ($j.srun) { "[$where] 마지막 근거 기사 찾기: " + (& $day $j.srun.at) + " · 살펴본 기자 $($j.srun.n)명" }
  if ($j.req -and $j.req.mode -eq 'nosrc') { "[$where] 화면에서 요청한 「근거 기사 없는 기자만」 찾기가 있습니다: " + (& $day $j.req.at) + " · " + $j.req.by; exit 4 }
  if ($j.crun) { "[$where] 마지막 매체 구분 판단: " + (& $day $j.crun.at) + " · 살펴본 기자 $($j.crun.n)명" }
  if ($j.req) { "[$where] 화면에서 요청한 전체 검토가 있습니다: " + (& $day $j.req.at) + " · " + $j.req.by; exit 3 }
  $cw = @((Call-Sy @{ action = 'pressList' }).items | Where-Object { & $cwOf $_ }).Count
  if ($cw -and [int]$j.api -ge 131) { "[$where] 매체 구분 「AI 대기」 기자: $($cw)명 (-Get -CatWait)"; exit 5 }   # 서버가 매체 구분 제안을 받을 때만 (api 131)
  if ($cw) { "[$where] 매체 구분 「AI 대기」 기자 $($cw)명 — 서버가 아직 예전 코드라(api 131 아래) 이번에는 건너뜁니다" }
  "[$where] 요청 없음"; exit 0
}

if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
$repo = [IO.Path]::GetFullPath((Split-Path $PSScriptRoot -Parent)); if ([IO.Path]::GetFullPath($dir).StartsWith($repo, [StringComparison]::OrdinalIgnoreCase)) { '저장할 폴더가 저장소 안입니다 — 멈춥니다.'; exit 2 }

if ($Get) {
  $j = Call-Sy @{ action = 'pressList' }
  $mc = @{}; foreach ($r in $j.items) { $c = ([string]$r.cat).Trim(); $k = & $mKey $r.media; if (-not $c -or -not $k) { continue }; if (-not $mc[$k]) { $mc[$k] = @{} }; $mc[$k][$c] = 1 + [int]$mc[$k][$c] }
  $same = { param($m) $k = & $mKey $m; if ($k -and $mc[$k]) { ($mc[$k].GetEnumerator() | Sort-Object -Property Value -Descending | Select-Object -First 1).Key } else { '' } }
  $L = @($j.items | Where-Object { (-not $NoSrc -or -not ((([string]$_.beatsrc) -split "`n") | Where-Object { $_.Trim() -match '^https?://' })) -and (-not $CatWait -or (& $cwOf $_)) } | ForEach-Object { $cw = [bool](& $cwOf $_); [ordered]@{ id = $_.id; name = $_.name; pos = $_.pos; media = $_.media; cat = $_.cat; cwait = $cw; samecat = $(if ($cw) { & $same $_.media } else { '' }); beat = $_.beat; beatsrc = (([string]$_.beatsrc) -split "`n" | Where-Object { $_ -match '^https?://' }) } })
  $f = Join-Path $dir ('기자목록-' + (Get-Date -Format 'yyyyMMdd-HHmm') + $(if ($NoSrc) { '-nosrc' } elseif ($CatWait) { '-cat' } else { '' }) + $(if ($Test) { '-test' } else { '' }) + '.json')
  [IO.File]::WriteAllText($f, ($L | ConvertTo-Json -Depth 5), $utf8)
  "[$where] 기자 $($L.Count)명을 받았습니다 (매체 구분 AI 대기 $(@($L | Where-Object { $_.cwait }).Count)명): $f"
  "[$where] 쓸 수 있는 매체 구분: " + ((& $catsOf $j.items) -join ' · '); exit 0
}

if ($Put) {
  if (-not (Test-Path -LiteralPath $Put)) { "결과 파일이 없습니다: $Put"; exit 2 }
  $R = Get-Content -LiteralPath $Put -Raw -Encoding UTF8 | ConvertFrom-Json
  $beats = '여행 · 레저','호텔 · 유통','문화 · 공연','미술 · 건축 · 디자인','라이프스타일 · 리빙','패션 · 뷰티','푸드 · 와인','경제 · 산업','사회 · 지역','연예 · 스포츠','정치 · 국제','기타','확인 필요'   # js/presslib.js BEATS 와 같게
  $now = @{}; $catNow = @{}; $PL = (Call-Sy @{ action = 'pressList' }).items; $PL | ForEach-Object { $now[$_.id] = [string]$_.beat; $catNow[$_.id] = ([string]$_.cat).Trim() }
  $cats = & $catsOf $PL
  $norm = { param($s) ((([string]$s) -split ',') | ForEach-Object { $_.Trim() } | Where-Object { $_ }) -join ', ' }
  $mode = if ([string]$R.mode -eq 'nosrc') { 'nosrc' } elseif ([string]$R.mode -eq 'cat') { 'cat' } else { 'all' }
  $srcOf = { param($v) (@($v) | ForEach-Object { [string]$_ } | Where-Object { $_ -match '^https?://\S+$' } | Select-Object -Unique -First 5) -join "`n" }
  $bad = @(); $same = 0; $out = @(); $srcs = @(); $sid = @{}; $catN = 0; $catHad = 0
  foreach ($x in @($R.items) + @($R.srcs)) {
    if (-not $x) { continue }
    $id = [string]$x.id; $to = & $norm $x.to; $src = & $srcOf $x.src
    if (-not $now.ContainsKey($id)) { $bad += "없는 기자 id: $id"; continue }
    if ($sid.ContainsKey($id)) { continue }; $sid[$id] = 1
    if ($to) { $miss = @(($to -split ', ') | Where-Object { $beats -notcontains $_ }); if ($miss.Count) { $bad += "$id 구분이 목록에 없음: $to"; continue } }
    $cto = ([string]$x.cat).Trim()   # 매체 구분 제안 (2026-12-31 · 매체 구분이 빈 기자만)
    if ($cto) { if ($cats -notcontains $cto) { $bad += "$id 매체 구분이 목록에 없음: $cto"; continue }; if ($catNow[$id]) { $cto = ''; $catHad++ } }
    $bch = $to -and $to -ne (& $norm $now[$id])
    if ($bch -or $cto) { $o = @{ id = $id; from = (& $norm $now[$id]); to = $(if ($bch) { $to } else { '' }); why = [string]$x.why; src = $src }; if ($cto) { $o.cto = $cto; $catN++ }; $out += $o; continue }
    if ($src) { $srcs += @{ id = $id; src = $src } } else { $same++ }   # 구분은 그대로 · 근거 기사만 새로 (api 128)
  }
  $n = [Math]::Max([int]$R.n, $out.Count + $srcs.Count)
  if ($mode -eq 'cat' -or $catN) { $pv = Call-Sy @{ action = 'pressReview'; peek = 1 }; if ([int]$pv.api -lt 131) { "[$where] 서버가 예전 코드입니다 (api 131 이상이어야 매체 구분 제안을 받음 · 지금 $($pv.api)) — 보내지 않았습니다"; exit 1 } }   # 예전 서버는 mode cat 을 전체 검토로 알아듣고 앞 결과를 지움
  "[$where] $(if ($mode -eq 'nosrc') { '근거 기사 없는 기자만' } elseif ($mode -eq 'cat') { '매체 구분 AI 대기만' } else { '전체 검토' }) · 살펴본 기자 $($n)명 · 결과 표 $($out.Count)명(그중 매체 구분 제안 $($catN)명) · 근거 기사만 새로 $($srcs.Count)명(바로) · 그대로(기사 없음) $($same)명 · 이미 매체 구분 있음 $($catHad)명 · 문제 $($bad.Count)건"
  $bad | Select-Object -First 20
  if ($bad.Count) { '문제가 있는 줄을 고친 뒤 다시 넣어 주세요.'; exit 1 }
  if ($DryRun) { '(-DryRun: 보내지 않았습니다)'; exit 0 }
  $j = Call-Sy @{ action = 'pressReviewPut'; mode = $mode; n = $n; items = $out; srcs = $srcs }
  $sn = if ($mode -eq 'nosrc') { $j.srun.src } elseif ($mode -eq 'cat') { $j.crun.src } else { $j.run.src }
  "[$where] 넣었습니다 — 근거 기사 새로 $($sn)명 · 정하지 않은 결과 $($j.n)명 (첫 화면 공통 업무 「기자 구분 검토」)"; exit 0
}
