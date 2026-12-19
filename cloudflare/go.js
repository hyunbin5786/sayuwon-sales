// ▣ cloudflare/go.js — 고객 짧은 링크 전용 작은 서버 (2026-12-19 운영팀 「링크는 최대한 짧게 · sayuwon 이 들어가게」)
//  Cloudflare Worker 두 개가 이 파일 하나를 같이 씀: 「go」 = 배포 사이트 화면 · 「go-test」 = 테스트 사이트 화면 (이름으로 가림)
//  하는 일은 하나: /a 일반 신청서(열쇠 없이 · v 2) · /a/열쇠 신청서 · /g/열쇠 안내서 · /p/열쇠 서약서 · /v/열쇠 사전답사 신청서(v 3 · 2026-12-19) → 사이트의 apply.html · gdoc.html · visit.html 을 받아 그대로 돌려줌 (주소창은 go… 그대로)
//  DB · 비밀 값 · 로그인이 없음 — 화면이 서버(sayuwon-api · sayuwon-api-test)를 열쇠로 부름(gdocGet …) · 같은 일을 cloudflare/worker.js 의 gdPage 도 함 (이 서버가 없을 때의 링크)
//  올리는 법: 도구 tools\deploy.ps1 -Go -Test (go-test) · -Go -Prod (go · 「푸시」 때만) — 고치면 아래 v 번호를 하나 올림 · 도구가 안 되면 Cloudflare › Workers & Pages › go (또는 go-test) › Edit code › 전체 지우고 붙여넣기 › Deploy · GET / 이 {"ok":true,"app":"sayuwon-go"} 면 단체 화면이 이 주소로 링크를 만듦
const CORS = { 'Access-Control-Allow-Origin': '*' };
//  문서 허브 짧은 링크의 화면: 테스트 서버(sayuwon-api-test) = 테스트 사이트 · 배포 서버 = 배포 사이트
const GO_SITE = host => 'https://hyunbin5786.github.io/sayuwon-sales/' + (/^(sayuwon-api-test|go-test)\./.test(host) ? 'test/' : '');   // 화면 파일을 가져오는 곳 (고객 주소창에는 보이지 않음)
async function gdPage(url, k, t) {
  const site = GO_SITE(url.hostname), file = k === 'a' ? 'apply.html' : k === 'v' ? 'visit.html' : 'gdoc.html';
  let html = '';
  try { const r = await fetch(site + file, { cf: { cacheTtl: 60 } }); if (r.ok) html = await r.text(); } catch (_) { html = ''; }
  if (!html || !/<head[^>]*>/i.test(html)) return new Response('잠시 후 다시 열어 주세요.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  const g = k === 'a' || k === 'v' ? { t } : { t, d: k === 'g' ? 'guide' : 'pledge' };
  html = html.replace(/<head[^>]*>/i, h => `${h}<base href="${site}"><script>window.SY_GD=${JSON.stringify(g)};</script>`);
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' } });
}
export default {
  async fetch(request) {
    const url = new URL(request.url);
    const gm = url.pathname.match(/^\/([agpv])\/([a-z0-9]{8}|[a-f0-9]{24})\/?$/);
    if (gm) return gdPage(url, gm[1], gm[2]);
    if (/^\/a\/?$/.test(url.pathname)) return gdPage(url, 'a', '');   // 열쇠 없는 일반 신청서 (고객이 내면 새 예약 · 2026-12-19 밤 · v 2)
    if (url.pathname === '/') return new Response(JSON.stringify({ ok: true, app: 'sayuwon-go', v: 3 }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS } });
    return new Response('링크가 올바르지 않습니다. 받으신 링크를 다시 열거나 사유원으로 연락해 주세요.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  },
};
