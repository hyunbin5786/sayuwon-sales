# 큰 파일을 조각으로 나눈 뒤 「예전 파일과 내용이 바이트까지 같은지」 견주는 도구 (sayuwon-refactor 스킬 · 2026-12-21)
#   쓰기:  powershell -ExecutionPolicy Bypass -File .claude\skills\sayuwon-refactor\scripts\same-as-before.ps1 -File js/menu.js
#          (-Base 를 안 주면 HEAD — 아직 저장하지 않은 지금 파일을 마지막 저장과 견줌 · 이미 저장했으면 -Base <저장번호>^ )
#   견주는 법: 예전 파일(git 의 -Base 판)과 지금 합친 파일에서 「build 가 붙이는 안내 줄」(맨 위 「// !! 자동으로 합친 파일」 · 조각 첫 줄 「// ▣ js/…」)만 빼고 나머지 줄이 모두 같은지 본다
#   종료 코드: 0 = 같음 · 1 = 다름(처음 다른 줄을 보여 줌) · 2 = 견주지 못함
#   아무것도 바꾸지 않는다 (읽기만)
param([Parameter(Mandatory = $true)][string]$File, [string]$Base = 'HEAD')
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}
$root = (git rev-parse --show-toplevel 2>$null); if (-not $root) { '견주지 못함: git 저장소 안에서 돌려 주세요.'; exit 2 }
$rel = $File -replace '\\', '/'
$now = Join-Path $root $rel
if (-not (Test-Path -LiteralPath $now)) { "견주지 못함: $rel 이 없습니다."; exit 2 }

# 예전 파일을 바이트 그대로 받는다 (PowerShell 파이프는 한글을 바꿀 수 있어 쓰지 않음)
$psi = New-Object Diagnostics.ProcessStartInfo 'git', "cat-file blob ${Base}:$rel"
$psi.WorkingDirectory = $root; $psi.RedirectStandardOutput = $true; $psi.RedirectStandardError = $true; $psi.UseShellExecute = $false
$p = [Diagnostics.Process]::Start($psi); $ms = New-Object IO.MemoryStream; $p.StandardOutput.BaseStream.CopyTo($ms); $p.WaitForExit()
if ($p.ExitCode -ne 0) { "견주지 못함: ${Base} 에 $rel 이 없습니다."; exit 2 }
$utf8 = New-Object Text.UTF8Encoding($false)
function Lines([byte[]]$b) {
  $t = $utf8.GetString($b) -replace "`r`n", "`n"
  @($t.TrimEnd("`n").Split("`n") | Where-Object { -not ($_.StartsWith('// !! 자동으로 합친 파일') -or $_.StartsWith('// ▣ js/')) })
}
$a = Lines $ms.ToArray()
$b = Lines ([IO.File]::ReadAllBytes($now))
$n = [Math]::Max($a.Count, $b.Count)
for ($i = 0; $i -lt $n; $i++) {
  if ($i -ge $a.Count -or $i -ge $b.Count -or $a[$i] -cne $b[$i]) {
    "다름: 안내 줄을 뺀 $($i + 1)번째 줄부터 다릅니다 (예전 $($a.Count)줄 · 지금 $($b.Count)줄)"
    "  예전: " + $(if ($i -lt $a.Count) { $a[$i].Substring(0, [Math]::Min(150, $a[$i].Length)) } else { '(끝)' })
    "  지금: " + $(if ($i -lt $b.Count) { $b[$i].Substring(0, [Math]::Min(150, $b[$i].Length)) } else { '(끝)' })
    exit 1
  }
}
"같음: $rel — 안내 줄을 뺀 $($a.Count)줄이 ${Base} 판과 모두 같습니다."
exit 0
