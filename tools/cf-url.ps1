# tools\cf-url.ps1 — 서버 주소 고르기 (2026-12-19 Cloudflare 계정 이름 serendipity5786-9e7 → sayuwon) · 다른 도구가 . "$PSScriptRoot\cf-url.ps1" 로 읽음
#  두 이름 가운데 GET 으로 우리 서버(app = sayuwon-group-intake)라고 답하는 주소를 씀 — 계정 이름을 바꾸기 전 · 뒤 모두 돎 · 둘 다 안 되면 예전 주소(도구가 예전처럼 「응답 없음」)
function Get-SyApiUrl([string]$name) {
  foreach ($sub in @('serendipity5786-9e7', 'sayuwon')) {
    $u = "https://$name.$sub.workers.dev/"
    try { $j = Invoke-RestMethod -Uri $u -TimeoutSec 15; if ($j.ok -and $j.app -eq 'sayuwon-group-intake') { return $u } } catch {}
  }
  return "https://$name.serendipity5786-9e7.workers.dev/"
}
