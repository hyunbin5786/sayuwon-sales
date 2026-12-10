# js/○○/NN-*.js (구역별 조각) → js/○○.js (화면이 읽는 파일 하나) 로 합치기 — 조각 폴더가 있는 파일 모두 (group · personal · portal · work · common …)
#   고치는 곳은 js/○○/ 안의 조각. 합친 js/○○.js 는 직접 고치지 않음 (다음에 합칠 때 덮어씀)
#   쓰기:      powershell -ExecutionPolicy Bypass -File tools/build.ps1                (조각 폴더가 있는 것 모두)
#   하나만:    powershell -ExecutionPolicy Bypass -File tools/build.ps1 -Only common
#   확인만:    powershell -ExecutionPolicy Bypass -File tools/build.ps1 -Check         (합친 파일이 조각과 다르면 오류로 끝남 · 종료 코드 1)
# 파일 이름 순서(01- 02- …)대로 그대로 이어 붙임 — 한 파일일 때와 동작이 똑같음 (순서를 바꾸면 안 됨: 뒤 조각이 앞 조각의 이름을 씀)
# 조각 폴더 = js/ 아래 폴더 가운데 「숫자 두 자리-이름.js」 파일이 든 것. 새로 나누려면 그런 폴더를 만들면 됨 (화면 HTML 은 그대로 js/○○.js 를 읽음)
param([switch]$Check, [string]$Only = '')
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}   # 한글 출력이 어디서 돌려도 깨지지 않게
$root = Split-Path $PSScriptRoot -Parent
$dirs = @(Get-ChildItem (Join-Path $root 'js') -Directory | Where-Object { @(Get-ChildItem $_.FullName -Filter '*.js' | Where-Object { $_.Name -match '^\d\d-' }).Count } | Sort-Object Name)
if ($Only) { $dirs = @($dirs | Where-Object { $_.Name -eq ($Only -replace '\.js$', '') }); if (-not $dirs.Count) { Write-Output "조각 폴더가 없습니다: js/$Only/"; exit 2 } }
$bad = 0
foreach ($d in $dirs) {
  $n = $d.Name; $out = Join-Path $root "js\$n.js"
  $head = [Text.Encoding]::UTF8.GetBytes("// !! 자동으로 합친 파일 — 직접 고치지 마세요. 소스는 js/$n/*.js, 고친 뒤 tools/build.ps1 실행 (어느 조각에 무엇이 있는지: docs/코드-지도.md 3절) !!`n")
  $ms = New-Object IO.MemoryStream
  $ms.Write($head, 0, $head.Length)
  Get-ChildItem $d.FullName -Filter '*.js' | Sort-Object Name | ForEach-Object {
    $b = [IO.File]::ReadAllBytes($_.FullName)
    $ms.Write($b, 0, $b.Length)
    if ($b.Length -and $b[$b.Length-1] -ne 10) { $ms.WriteByte(10) }   # 파일 끝에 줄바꿈이 없으면 붙임 (다음 파일 첫 줄과 붙지 않게)
  }
  $new = $ms.ToArray()
  $old = if (Test-Path $out) { [IO.File]::ReadAllBytes($out) } else { @() }
  $same = ($old.Length -eq $new.Length) -and ([Convert]::ToBase64String($old) -eq [Convert]::ToBase64String($new))
  if ($Check) { if ($same) { Write-Output "js/$n.js = js/$n/*.js (같음)" } else { Write-Output "js/$n.js 가 js/$n/*.js 와 다릅니다. tools/build.ps1 을 실행하세요."; $bad++ } }
  elseif ($same) { Write-Output "js/$n.js: 바뀐 것 없음" } else { [IO.File]::WriteAllBytes($out, $new); Write-Output ("js/$n.js: {0:N0} 바이트로 다시 만듦" -f $new.Length) }
}
exit $(if ($bad) { 1 } else { 0 })
