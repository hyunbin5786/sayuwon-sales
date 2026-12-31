// !! 자동으로 합친 파일 — 직접 고치지 마세요. 소스는 js/common/*.js, 고친 뒤 tools/build.ps1 실행 (어느 조각에 무엇이 있는지: docs/코드-지도.md 3절) !!
// ▣ js/common/01-wall-backend-sy.js — 공통의 맨 앞: 가짜 DB · 테스트 사이트 칸막이(syWall · SY_MOCK_ON · SY_DB_NAME — 철칙 5 · 느슨하게 하지 않는다) · 서버로 가는 길(SY_BACKEND) · SY 묶음이 여기서 열림 const SY = Object.freeze({ — 서버 요청(call · fakePut) · esc · 날짜 · 저장소 · 스켈레톤 · 로그인(user) · 전화번호 · 관여한 사람
// ===== 공통 (모든 화면이 맨 먼저 읽음) =====
// 여러 파일에 똑같이 복사돼 있던 설정 · 작은 도구를 한곳에. 각 화면은 이것을 그대로 쓰거나 (const esc = SY.esc) 감싸서 씀
//
// ── 서버(공유 기록)로 가는 길은 이 파일 하나 (2026-11-23 리팩토링) ──
//  화면 코드는 fetch 로 서버 주소를 직접 부르지 않고 아래 넷만 씀. DB · 서버를 바꿀 때는 맨 아래 SY_BACKEND(주소 · 보내는 방법)만 바꾸면 됨
//   SY.call(body)     공유 기록 서버에 요청 {action:'put'|'del'|'list'|…} → 응답(JSON). ok 가 아니면 Error(e.code = 서버가 준 error) 를 던짐
//   SY.callRaw(body)  같은 요청, 던지지 않고 응답 그대로 (로그인 확인처럼 ok:false 도 직접 보는 곳)
//   SY.beacon(body)   창을 닫는 순간에 보내는 요청 (고치는 중 표시 풀기) — 응답을 기다리지 않음
//   SY.quote.get(query) · SY.quote.post(body)   견적서 (품목 목록 · 발급 내역 — 같은 서버의 quoteGet · quotePost)
//  모든 요청에 로그인(이름 + 사번 = who)을 붙임 → 서버가 멤버 목록으로 확인 (예전 팀 비밀번호 key 는 2026-11-23에 완전히 없앰)
//
//  로컬 미리보기에서 진짜 DB 에 쓰지 않고 시험하기: 주소 끝에 ?mock=1 (끄기 ?mock=0) → js/devcf.js 가 서버 코드(cloudflare/worker.js)를 브라우저 안 SQLite 로 돌림 (localhost 에서만 · docs 13절)
//
// ── 시험용 모드 칸막이 (2026-11-25 사고 뒤) ──
//  시험용 모드 화면과 진짜 화면이 같은 브라우저 저장소(localStorage · IndexedDB · 화면끼리 알림 BroadcastChannel)를 같이 쓰면
//  시험용에서 만든 저장 대기열 · 예약 사본이 진짜 화면으로 넘어가 진짜 DB 에 올라감 (2026-11-25 테스트 사이트에서 실제로 일어남 → 가짜 예약이 배포 사이트에 보임)
//  → 시험용 모드에서는 저장소 이름 앞에 「mock:」을 붙여 완전히 따로 씀 (로그인 sy_user · sayuwon_owner · 시험용 스위치 · 가짜 DB 자체는 그대로)
//  시험용 모드는 이 컴퓨터(localhost)에서만 켜짐 — 배포 · 테스트 사이트(github.io)에서는 ?mock=1 을 붙여도 아무 일도 없음
// 저장소 칸막이: 이름 앞에 pre(「mock:」 · 「test:」)를 붙여 다른 환경과 완전히 따로 씀 (로그인 · 시험용 스위치 · 가짜 DB 자체는 그대로)
//  테스트 사이트(「test:」)는 로그인(sy_user · sayuwon_owner)도 따로 (2026-11-25 · 테스트 DB 멤버는 배포와 다름 — 테스트 사이트에서 「테스트」로 로그인해도 배포 사이트 로그인은 그대로)
//  HTML 머리의 로그인 확인 줄도 테스트 사이트면 test:sy_user 를 읽음
function syWall(pre){ try{
  const KEEP = pre==='test:' ? /^(sy_mock|sy_cf_db|sy_cf_ver|mock:.*|test:.*)$/ : /^(sy_mock|sy_cf_db|sy_cf_ver|sy_user|sayuwon_owner|mock:.*|test:.*)$/, K=k=>KEEP.test(String(k)) ? k : pre+k, P=Storage.prototype;
  const g=P.getItem, s=P.setItem, r=P.removeItem;
  P.getItem=function(k){ return g.call(this, K(k)); }; P.setItem=function(k,v){ return s.call(this, K(k), v); }; P.removeItem=function(k){ return r.call(this, K(k)); };
  if(window.indexedDB){ const o=indexedDB.open.bind(indexedDB), d=indexedDB.deleteDatabase.bind(indexedDB); indexedDB.open=(n,v)=>o(pre+n, v); indexedDB.deleteDatabase=n=>d(pre+n); }
  if(window.BroadcastChannel){ const BC=window.BroadcastChannel; window.BroadcastChannel=function(n){ return new BC(pre+n); }; }
}catch(_){} }
const SY_MOCK_ON = (function(){
  if(!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return false;
  try{ const q=new URLSearchParams(location.search).get('mock'); if(q==='1' || q==='cf') localStorage.setItem('sy_mock', '1'); if(q==='0') localStorage.removeItem('sy_mock');
    if(!localStorage.getItem('sy_mock')) return false;
    syWall('mock:'); return true;
  }catch(_){ return false; } })();
// ── 테스트 DB 분리 (2026-11-25) ──
//  테스트 사이트(…/sayuwon-sales/test/)와 이 컴퓨터(localhost, 시험용 모드가 아닐 때)는 배포 사이트와 다른 서버 · DB(TEST_API_URL)를 씀
//  TEST_API_URL 이 비어 있으면 아직 따로 만든 서버가 없다는 뜻 → 예전처럼 배포 DB 를 씀 (테스트 사이트 위 빨간 이름표에 「DB = 배포」로 표시)
//  테스트 사이트는 배포 사이트와 같은 주소(github.io)라 브라우저 저장소를 같이 씀 → 「test:」 칸막이로 따로 (저장 대기열 · 예약 사본이 섞여 다른 DB 로 새지 않게)
const SY_TEST_API_URL = "sayuwon-api-test";   // 테스트용 Cloudflare Worker sayuwon-api-test + D1 sayuwon-test (2026-11-25) — 테스트 사이트 · localhost 가 이 DB 를 씀 · 비우면 배포 DB
const SY_TEST_SITE = /^\/sayuwon-sales\/test(\/|$)/.test(location.pathname) || /^(sayuwon-api-test|go-test)\./.test(location.hostname) || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !SY_MOCK_ON);
if(SY_TEST_SITE && /^\/sayuwon-sales\/test(\/|$)/.test(location.pathname)) syWall('test:');
const SY_DB_NAME = SY_MOCK_ON ? '시험용 가짜 DB' : SY_TEST_SITE && SY_TEST_API_URL ? '테스트 DB' : '배포 DB';
//  Cloudflare 계정 이름 = 서버 주소 가운데(이름.계정.workers.dev) · 2026-12-19 운영팀 「링크에 serendipity5786 이 안 보이게」 → 계정 이름을 sayuwon 으로 바꿈
//  바꾸는 순간에도 화면이 멈추지 않게: 두 이름을 다 알고, 지금 주소가 안 되면 다른 주소가 우리 서버(GET 의 app 이름)인지 먼저 본 뒤에만 옮겨 기억 (모르는 서버로 로그인을 보내지 않음)
//  DB 에 저장된 첨부 링크(/file/…)의 예전 주소도 화면에 보일 때 지금 주소로 바꿔 줌 (SY_HOST.fix · 아래 맨 끝)
const SY_CF_SUBS = ['serendipity5786-9e7', 'sayuwon'];   // [예전 · 새] — 바꾸기 전에는 예전 것이 먼저
const SY_HOST = {
  name: SY_TEST_SITE && SY_TEST_API_URL ? 'sayuwon-api-test' : 'sayuwon-api',
  sub: (()=>{ const h=location.hostname.match(/^[a-z0-9-]+\.([a-z0-9-]+)\.workers\.dev$/); if(h && SY_CF_SUBS.includes(h[1])) return h[1];
    try{ const s=localStorage.getItem('sy_cf_sub'); if(SY_CF_SUBS.includes(s)) return s; }catch(_){} return SY_CF_SUBS[0]; })(),
  url(sub){ return `https://${this.name}.${sub||this.sub}.workers.dev/`; },
  busy: null,
  swap(){ return this.busy || (this.busy = (async()=>{ for(const s of SY_CF_SUBS){ if(s===this.sub) continue;
      try{ const j=await fetch(this.url(s)).then(r=>r.json()); if(j && j.ok && j.app==='sayuwon-group-intake'){ this.sub=s; try{ localStorage.setItem('sy_cf_sub', s); }catch(_){} return true; } }catch(_){} }
      return false; })().finally(()=>{ this.busy=null; })); },
  fix(u){ return typeof u==='string' && u.includes('.workers.dev') ? u.replace(/(\/\/sayuwon-api(?:-test)?)\.([a-z0-9-]+)\.workers\.dev/g, (m, a, s)=> SY_CF_SUBS.includes(s) ? `${a}.${this.sub}.workers.dev` : m) : u; },
};
let syIdleRef = null;   // 하루에 한 번 로그인(SY_LOGIN · js/common/10-login-daily.js)이 준비되면 여기에 — 그 전에 부르는 요청 · SY.user() 는 예전 그대로
const SY_BACKEND = {
  get API_URL(){ return SY_HOST.url(); },   // 배포 서버 sayuwon-api · 테스트 사이트 · localhost 는 sayuwon-api-test (SY_HOST 위) · 예전 주소 "https://sayuwon-api.serendipity5786-9e7.workers.dev/"    // 공유 기록 (cloudflare/worker.js · 2026-11-23 구글 시트에서 옮김 · 되돌릴 때: https://script.google.com/macros/s/AKfycbwVW9NxrEhRDNRS-wmuXkgB1fOpt473vxCJpdksCfCmqV91eWnPhNmNgklmXaPc2GHi/exec)
  // Content-Type 을 붙이지 않아야 서버로 사전 확인(preflight) 요청 없이 바로 감 (cloudflare/worker.js 도 그렇게 받음)
  //  날짜가 바뀌어 「다시 로그인」 창이 덮인 동안(SY_LOGIN · js/common/10-login-daily.js)에는 요청을 보내지 않고 붙잡아 둠 → 같은 사람이 다시 로그인하면 그때 보냄 (화면이 스스로 부르던 요청이 오류를 쏟아 내지 않게 · 로그인 확인만 바로 감)
  main(body){ const go=b=>{ const s=JSON.stringify(b), once=()=>fetch(this.API_URL, {method:'POST', body:s}).then(r=>r.json()); return once().catch(e=>SY_HOST.swap().then(ok=>ok ? once() : Promise.reject(e))); }; return syIdleRef ? syIdleRef.hold(body, go) : go(body); },
  beacon(body){ const s=JSON.stringify(body); try{ if(navigator.sendBeacon && navigator.sendBeacon(this.API_URL, s)) return; }catch(_){} fetch(this.API_URL, {method:'POST', body:s, keepalive:true}).catch(()=>{}); },
  // 견적서 서버(품목 목록 · 발급 내역)도 2026-11-23부터 같은 서버의 동작(quoteGet · quotePost) — 예전에는 QUOTE_URL(다른 Apps Script · 로그인 확인 없음)로 따로 갔음
  quoteGet(query){ const p=new URLSearchParams(query||''); return this.main(SY.sign({action:'quoteGet', history:p.get('history') ? 1 : 0, limit:+p.get('limit')||0})); },
  quotePost(body){ return this.main(SY.sign({...body, action:'quotePost'})); },
};
//  저장된 첨부 링크의 예전 서버 주소 → 지금 주소 (SY_HOST.fix · 2026-12-19 계정 이름 바꿈) — 화면에 그려지는 링크 · 그림 · 새 창
(function(){ try{
  const fixEl=el=>{ for(const a of ['href','src']){ const v=el.getAttribute && el.getAttribute(a); if(v && v.includes('.workers.dev')){ const n=SY_HOST.fix(v); if(n!==v) el.setAttribute(a, n); } } };
  const scan=root=>{ if(!root || root.nodeType!==1) return; fixEl(root); root.querySelectorAll('[href*="workers.dev"],[src*="workers.dev"]').forEach(fixEl); };
  new MutationObserver(ms=>{ for(const m of ms){ if(m.type==='attributes') fixEl(m.target); else m.addedNodes.forEach(scan); } })
    .observe(document.documentElement, {subtree:true, childList:true, attributes:true, attributeFilter:['href','src']});
  const wo=window.open; window.open=function(u, ...r){ return wo.call(this, SY_HOST.fix(u), ...r); };
}catch(_){} })();
//  관리자 계정이 저장한 것을 관리자 접속 기록에 쌓는 고리 (2026-12-08 · 아래 SY_ADMLOG.note — 읽기만 하는 요청 · 관리자가 아니면 아무 일도 안 함)
const syAdmNote = b => { try{ SY_ADMLOG.note(b); }catch(_){} };
const SY = Object.freeze({
  get API_URL(){ return SY_BACKEND.API_URL; },
  USER_LS: 'sy_user',
  DOW: '일월화수목금토',
  // ---- 서버 요청 ----
  // 요청에 로그인을 붙임 (이미 who 가 있으면 그대로)
  //  관리자 계정으로 들어와 본인을 확인한 사람(SY.user().acct 가 있음)은 로그인은 관리자 계정으로 · 「누가」는 as 로 그 사람 (2026-12-15 · 서버 api 45 가 받음 · 예전 서버는 as 를 버리고 관리자 계정 이름 그대로)
  sign: body => { const b={...body}, u=SY.user(); if(u && !b.who) b.who = u.acct ? {name:u.acct, emp:u.emp, as:u.name} : {name:u.name, emp:u.emp}; return b; },
  // 시험용 가짜 예약(id mock0001 · fake001 · tst001 …)은 배포 DB 에 절대 저장하지 않음 (테스트 DB · 시험용 DB 는 됨) (2026-11-25 사고 뒤 안전장치 · 저장 대기열에 남아 있어도 「된 것」으로 치고 버림)
  callRaw: body => SY.fakePut(body) ? Promise.resolve({ok:true, skipped:'fake'}) : SY_BACKEND.main(SY.sign(body)).then(j=>{ if(j && j.ok) syAdmNote(body); return j; }),
  fakePut: body => SY_DB_NAME==='배포 DB' && !!body && body.action==='put' && !!body.item && /^(mock\d{4}|fake\d{3}|tst\d{3})$/.test(String(body.item.id||'')),
  call: async body => { if(SY.fakePut(body)) return {ok:true, skipped:'fake'}; const j=await SY_BACKEND.main(SY.sign(body)); if(!j || !j.ok){ const e=new Error((j && j.error)||'error'); e.code=j && j.error; throw e; } syAdmNote(body); return j; },
  beacon: body => SY_BACKEND.beacon(SY.sign(body)),
  quote: Object.freeze({ get: query => SY_BACKEND.quoteGet(query||''), post: body => SY_BACKEND.quotePost(body).then(j=>{ if(j && j.ok!==false) syAdmNote({...body, action:'quotePost'}); return j; }) }),
  // HTML 에 넣을 글자 (따옴표까지 바꿈)
  esc: s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
  // 날짜 → "YYYY-MM-DD" (그 컴퓨터 시간 기준)
  ymd: d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,
  // 저장된 시각 → 한국 날짜 "YYYY-MM-DD" · 한국 날짜와 시각 "YYYY-MM-DD HH:mm" (2026-12-22): new Date().toISOString() 으로 저장한 값은 세계 표준시라
  //  앞 10글자를 자르면 한국 아침 9시 전 것이 하루 전 날짜가 된다. 끝에 Z · +09:00 같은 시간대가 붙은 값과 숫자(ms)만 한국 시각으로 바꾸고,
  //  시간대가 없는 값(서버 kstStamp "2026-12-22 08:30" · 날짜만)은 이미 한국 시각이라 그대로 자른다. 보이는 글자만 바꾸고 저장 값은 건드리지 않는다.
  atStamp: v => { if(v==null || v==='') return ''; const s=String(v).trim(), zoned=/^\d+$/.test(s) || /T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/i.test(s);
    if(!zoned) return s.slice(0,16).replace('T',' '); const t=new Date(/^\d+$/.test(s) ? +s : s); return isNaN(t) ? s.slice(0,16).replace('T',' ') : new Date(t.getTime()+9*36e5).toISOString().slice(0,16).replace('T',' '); },
  atYmd: v => SY.atStamp(v).slice(0,10),
  // 브라우저 저장소 (막혀 있으면 기본값 · 조용히 넘어감)
  readJSON: (k, d) => { try{ const v=JSON.parse(localStorage.getItem(k)); return v==null ? d : v; }catch(_){ return d; } },
  writeJSON: (k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); }catch(_){} },
  // ===== 스켈레톤 (2026-11-27): 서버에서 불러오는 동안, 곧 나올 내용의 자리를 회색 덩어리로 미리 그려 둠 =====
  //  SY.skel(kind, n, opt) → HTML 글자. 받을 자리에 innerHTML 로 넣고, 받은 뒤에는 화면이 평소대로 다시 그리면 사라짐 (실패 · 빈 결과 때도 그 화면의 글이 덮어씀)
  //   kind: 'list' 목록 줄(opt.lines 1|2) · 'table' 표의 줄 <tr>…(opt.cols 칸 수 — <tbody> 안에 넣음) · 'cards' 카드(opt.h 높이) · 'cal' 달력(7칸 × n줄 · opt.h) · 'text' 글 줄
  //   opt.label: 읽는 프로그램에 들려줄 말 (기본 「불러오는 중」)
  //   표(table)는 opt.cls · opt.sz(칸마다 [] — 진짜 줄의 td class · 그 칸에 흔히 드는 내용 HTML)를 주면 열 너비가 받은 뒤의 표와 같아 덜컥거리지 않음
  //  ★ 보여 줄 것이 아직 없을 때만 쓴다 — 브라우저 사본으로 내용이 이미 보이는 중에는 덮지 않는다 (보이던 것이 깜빡이면 더 나쁨)
  //  모양(CSS)은 이 파일 아래쪽에서 직접 넣음 (.sy-skel · 메뉴가 없는 화면 · 로그인 없이 보는 화면도 같이 쓰도록). 0.18초 안에 끝나는 요청에서는 보이지 않음 · 인쇄에는 안 나옴
  skel: (kind, n, opt) => { opt=opt||{}; n=Math.max(1, +n||3);
    const W=[62,48,74,40,56,68,44,80], w=i=>W[i%W.length], sr=`<span class="sy-skel-sr">${SY.esc(opt.label||'불러오는 중')}</span>`, bar=(pct, cls)=>`<span class="sy-skel-b${cls?' '+cls:''}" style="width:${pct}%"></span>`;
    const h = opt.h ? ` style="height:${SY.esc(opt.h)}"` : '';
    if(kind==='table'){ const cols=Math.max(1, +opt.cols||4), C=opt.cls||[], T=opt.sz||[]; let s='';   // opt.cls = 칸마다 진짜 줄의 td class · opt.sz = 칸마다 진짜 내용만 한 보이지 않는 HTML(부르는 쪽이 정한 고정 글) → 열 너비가 진짜 표와 같게 (2026-12-29 · 사유원 기사)
      for(let r=0;r<n;r++){ s+=`<tr class="sy-skel-tr" aria-busy="true">`; for(let c=0;c<cols;c++) s+=`<td${C[c] ? ` class="${SY.esc(C[c])}"` : ''}>${!r && !c ? sr : ''}${bar(w(r*3+c*5))}${T[c] ? `<span class="sy-skel-sz" aria-hidden="true">${T[c]}</span>` : ''}</td>`; s+='</tr>'; }
      return s; }
    let s='';
    if(kind==='cards') for(let i=0;i<n;i++) s+=`<div class="sy-skel-card"${h}>${bar(w(i)*.6, 'lg')}${bar(w(i+3))}${bar(w(i+5)*.7)}</div>`;
    else if(kind==='cal'){ for(let i=0;i<n*7;i++) s+=`<div class="sy-skel-cell"${h}>${bar(28)}${i%3===1 ? bar(w(i)) : ''}</div>`; }
    else if(kind==='text') for(let i=0;i<n;i++) s+=bar(i%4===0 ? 38 : 60+w(i)*.5, i%4===0 ? 'lg' : '');
    else for(let i=0;i<n;i++) s+=`<div class="sy-skel-row"${h}>${bar(w(i))}${opt.lines===1 ? '' : bar(w(i+2)*.6, 'sm')}</div>`;
    return `<div class="sy-skel sy-skel-${kind==='cards'||kind==='cal'||kind==='text' ? kind : 'list'}" role="status" aria-busy="true">${sr}${s}</div>`; },
  // 서버를 쓸 수 있는 상태인지 (= 로그인했는지). 이름은 예전 팀 비밀번호 때의 것 — 로그인했으면 'login', 아니면 ''
  getKey: () => SY.user() ? 'login' : '',
  // 서버가 「확인 안 됨」(bad_key)이면: 팀 비밀번호를 묻지 않고, 로그인을 다시 하도록 안내
  authFail: () => '로그인 정보를 확인할 수 없습니다. 첫 화면에서 이름 · 전화번호로 다시 로그인해 주세요.',
  //  날짜가 바뀌어 「다시 로그인」 창이 덮인 동안에는 그 화면에 있던 사람을 그대로 돌려줌 — 뒤 화면이 「로그인 안 됨」으로 바뀌지 않고 멈춰 있다가 같은 사람이 다시 로그인하면 그대로 이어지게 (그동안 서버 요청은 나가지 않음 · 저장소의 로그인 값은 지워져 있음)
  //  관리자 계정으로 들어온 사람 (2026-12-15 운영팀 「admin 으로 활동하려면 이름 · 전화번호로 그 사람이 누구인지 확인하잖아 · 그 사람이 한 것」): 관리자 접속 확인 창(SY_ADMLOG)이 확인한 본인을 sy_adm_as {k:「관리자 계정|로그인 시각」, name} 에 기억
  //   → 그 로그인 동안 name = 그 사람(담당 · 발급자 · 수정 기록 · 과업 보낸 사람 모두) · acct = 관리자 계정 이름(로그인 · 관리자 권한은 이것으로 · SY.acct()) · 다시 로그인하면(시각이 바뀜) 확인 창이 다시 묻고 새로 기억
  //   예전에 확인만 하고 기억이 없는 브라우저는 관리자 계정 이름 그대로(다시 로그인하면 바뀜)
  user: () => { const g=syIdleRef && syIdleRef.ghost(); if(g) return g; const u=SY.acctUser(); if(!u) return null;
    if(!SY.admAcct(u.name)) return u;   // 본인 확인은 공용 관리자 계정(admin)에서만 — 개인 관리자(자기 이름으로 들어온 관리자)는 늘 그 사람 그대로 (2026-12-22)
    try{ const a=JSON.parse(localStorage.getItem('sy_adm_as')||'null'); if(a && a.name && a.k===u.name+'|'+(u.at||'') && a.name!==u.name) return {...u, name:a.name, acct:u.name}; }catch(_){} return u; },
  acctUser: () => { try{ const u=JSON.parse(localStorage.getItem('sy_user')||'null'); return u && u.name && u.emp ? u : null; }catch(_){ return null; } },   // 로그인한 계정 그대로(관리자 계정이면 그 이름)
  acct: () => (SY.acctUser()||{}).name||'',
  //  공용 관리자 계정(admin)의 이름인가 (2026-12-22 운영팀 「관리자 접속이 2가지 종류 · admin 계정은 지금과 동일 · 개인 관리자는 개인 계정과 모든 것이 동일한데 권한이 막히는 게 없다」)
  //   이름이 admin(뒤에 숫자 붙어도)인 멤버 = 여럿이 같이 쓰는 계정 → 관리자 접속 확인 · 나의 할일 없음 · 담당 후보에서 뺌 · 출근 안 셈 — 실제로 그런 계정인가는 직책 「관리자」 까지 봄(SY_TEAM.isAcct)
  //   그 밖의 관리자(직책 「관리자」 인 사람) = 개인 관리자: 개인 계정과 똑같고 권한(SY_TEAM.admin)만 풀림 · 서버 who.as 도 같은 기준(cloudflare/worker.js)
  admAcct: n => /^admin\d*$/i.test(String(n||'').trim()),
  // 날짜 칸 글자: "2026-12-05" → "2026-12-05 (토)"
  dateDisp: v => { if(!v) return ''; const t=new Date(v+'T00:00'); return isNaN(t) ? v : `${v} (${'일월화수목금토'[t.getDay()]})`; },
  // 직접 친 날짜 → "YYYY-MM-DD" (2026-12-05 · 2026.12.5 · 12/5 · 1205 · 12월 5일). 연도가 없으면 올해, 이미 지났으면 내년. 빈 칸 = '', 알 수 없음 = null
  parseDateText: s => {
    s=String(s||'').replace(/\([^)]*\)\s*$/,'').trim(); if(!s) return '';
    let y, m, d, x;
    if((x=s.match(/^(\d{4})\s*[-./년 ]?\s*(\d{1,2})\s*[-./월 ]?\s*(\d{1,2})\s*일?$/))){ y=+x[1]; m=+x[2]; d=+x[3]; }
    else if((x=s.match(/^(\d{1,2})\s*[-./월 ]\s*(\d{1,2})\s*일?$/)) || (x=s.match(/^(\d{2})(\d{2})$/))){
      m=+x[1]; d=+x[2]; const now=new Date(); y=now.getFullYear(); const t=new Date(y,m-1,d); now.setHours(0,0,0,0); if(t<now) y++; }
    else return null;
    const t=new Date(y,m-1,d); if(t.getFullYear()!==y || t.getMonth()!==m-1 || t.getDate()!==d) return null;
    return `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  },
  // 전화번호에 - (어떤 번호든 자릿수에 맞춰): 010-1234-5678 · 010-123-4567 · 02-123-4567 · 031-1234-5678 · 070 · 0505-123-4567 · 1588-1234 · 1234-5678
  fmtPhone: v => {
    const d=String(v||'').replace(/\D/g,'').slice(0,12);
    if(!d) return '';
    const g=a=>d.length<=a ? d : d.length<=a+4 ? `${d.slice(0,a)}-${d.slice(a)}` : `${d.slice(0,a)}-${d.slice(a,d.length-4)}-${d.slice(-4)}`;   // 앞자리 a개 - 가운데 - 끝 4자리
    if(/^02/.test(d))    return g(2);
    if(/^050\d/.test(d)) return g(4);   // 0505 · 0507 등 안심번호
    if(/^0\d\d/.test(d)) return g(3);   // 010 · 011 · 031 · 070 …
    if(/^1[5-9]\d\d/.test(d) && d.length<=8) return d.length<=4 ? d : `${d.slice(0,4)}-${d.slice(4)}`;   // 대표번호 1588-1234
    return d.length<=4 ? d : `${d.slice(0,d.length-4)}-${d.slice(-4)}`;   // 내선 등
  },
  // 연락처 칸에서 치는 동안: 자동으로 넣은 "010-" 뒤에 0 으로 시작하는 번호(02 · 031 …)를 치면 010 을 떼고, 지우는 중에는 끝 - 를 다시 붙이지 않음
  phoneTyping: (el, inputType) => {
    if(el.dataset.autop==='1'){ const dg=el.value.replace(/\D/g,''); if(/^0100/.test(dg)) el.value=dg.slice(3); else if(dg.length>4) delete el.dataset.autop; }
    const del=/^delete/.test(inputType||''); let f=SY.fmtPhone(el.value);
    if(del && el.value.endsWith('-') && f===el.value.replace(/-$/,'')) f=el.value.replace(/-$/,'');
    return f;
  },
  // 개인고객 통화에 관여한 사람 (2026-11-30 · 운영팀 요청 「다른 사람이 와서 추후과업을 추가하기도 하니 관여한 사람을 모두」): [{name, roles:[…]}] — 담당이 맨 앞
  //  담당(owner) · 받음(takenBy) · 과업 추가(tasks[].by) · 과업 완료(tasks[].doneBy) · 고침(수정 기록 h[].by · 저장한 사람 eds — js/personal.js toItem 이 적음). js/personal.js · js/portal.js 가 씀
  //  관리자 계정 이름(2026-12-16 전 개인고객 화면이 남긴 것)은 그때 그 계정을 쓴 사람으로 보임 — SY.realName · 그 사람을 가릴 수 없으면 관리자 계정 이름 그대로 (o.adm = 관리자 계정으로 한 일)
  involved: r => { let h={}; try{ h=JSON.parse((r&&r.history)||'{}')||{}; }catch(_){} const out=[];
    const add = (n0, role) => { n0=String(n0||'').trim(); if(!n0) return; const n=SY.realName(n0, r); let o=out.find(x=>x.name===n); if(!o) out.push(o={name:n, roles:[]}); if(n!==n0) o.adm=1; if(!o.roles.includes(role)) o.roles.push(role); };
    add(r&&r.owner, '담당'); add(r&&r.takenBy, '받음');
    (Array.isArray(h.tasks)?h.tasks:[]).forEach(t=>{ if(t){ SY.whoList(t).forEach(n=>add(n, '과업 담당')); add(t.by, '과업 추가'); add(t.doneBy, '과업 완료'); } });
    [...(Array.isArray(h.eds)?h.eds:[]), ...(Array.isArray(h.h)?h.h:[]).map(e=>e&&e.by)].forEach(n=>add(n, '고침'));
    return out; },
  //  보일 이름 (2026-12-16): 관리자 계정 이름이면 그때 그 계정을 쓴 사람(SY_ADMLOG.real) · 그 밖의 이름은 그대로 — 저장된 자료는 고치지 않음
  //   r = 그 기록(처음 · 마지막 시각을 기록 전체에서 찾음) 또는 시각 글(그 한 일의 시각) · 가릴 수 없으면 받은 이름 그대로
  realName: (n, r) => { n=String(n||'').trim(); if(!n || typeof SY_TEAM==='undefined' || typeof SY_ADMLOG==='undefined' || !SY_TEAM.isAcct(null, n)) return n;
    let from='', to=''; if(typeof r==='string'){ from=to=r; }
    else if(r){ let h={}; try{ h=JSON.parse(r.history||'{}')||{}; }catch(_){} const T=[r.callStart, r.saved, r.updated];
      (Array.isArray(h.tasks)?h.tasks:[]).forEach(t=>{ if(t){ T.push(t.at, t.doneAt); } }); (Array.isArray(h.h)?h.h:[]).forEach(e=>{ if(e) T.push(e.t||e.at); });
      const L=T.map(x=>{ const d=new Date(x||''); return isNaN(d) ? '' : d.toISOString(); }).filter(Boolean).sort(); from=L[0]||''; to=L[L.length-1]||''; }
    return SY_ADMLOG.real(n, from, to) || n; },
// ▣ js/common/02-sy-who-time-tools.js — SY 묶음 계속: 담당 여러 명(names · whoList · whoBtn · teamPick) · 과업 알림 시각(timeBtn · timeSel) · 작은 도구(toast · saveSt · ask)
  // ---- 담당 여러 명 (2026-11-30 · 운영팀 「추후과업에서 담당자를 1명 이상 · 모든 곳에서 마찬가지」) ----
  //  과업(단체 · 개인고객 추후 과업 t): t.who = 첫 사람(예전 화면이 읽음) · t.whos = 두 사람 이상일 때 모두. 누구든 체크하면 그 과업은 끝남(과업은 하나)
  //  개인 업무(「개인업무」 줄 d): d.owner = 첫 사람 · d.owners = 두 사람 이상일 때 모두. 「A, B」 처럼 쉼표로 적힌 글(설정 · 프로모션 담당자)도 SY.names 로 나눔
  names: v => [...new Set((Array.isArray(v) ? v : String(v||'').split(/\s*[,，]\s*/)).map(s=>String(s||'').trim()).filter(Boolean))],
  //  관리자 계정(admin)은 과업 담당이 될 수 없다 (2026-12-16 운영팀 「admin 은 단체고객과 개인고객 모두에서 추후과업의 담당자가 될 수 없어」): 과업 담당 · 과업을 할 사람을 읽는 곳은 관리자 계정 이름을 빼고 읽음
  //   저장된 이름은 고치지 않음(보일 때 판단) — 과업 담당이 관리자 계정뿐이면 담당이 없는 것으로 읽혀 기본(영업 담당 · 통화 담당)이 하고, 그 담당도 관리자 계정이면 taskOwn 이 비어 「담당 없는 예약 과업」(공통 업무)으로
  whoList: t => !t ? [] : SY.noAdm(Array.isArray(t.whos) && t.whos.length ? t.whos : [t.who]),
  //  예약 · 응대의 과업을 기본으로 할 사람 = 담당(owner · 없으면 받은 사람) · 관리자 계정이면 '' (위 whoList 와 같은 규칙 · 단체 나의 할일 taskForMe · 개인고객 pMine · pTaskWho · 첫 화면 dashRecs)
  taskOwn: r => { const o=String((r && (r.owner||r.takenBy)) || '').trim(); return o && !SY.noAdm([o]).length ? '' : o; },
  setWho: (t, list) => { const L=SY.names(list); if(L.length){ t.who=L[0]; if(L.length>1) t.whos=L; else delete t.whos; } else { delete t.who; delete t.whos; } return t; },
  ownersOf: (d, r) => SY.names(d && Array.isArray(d.owners) && d.owners.length ? d.owners : [(d && d.owner) || (r && r.takenBy)]),
  // 담당이 멤버관리에서 없어졌는지 (2026-12-11 운영팀 「담당자가 멤버관리에서 없어진 경우는 다 공통업무로 · 모두 들어가는 로직」): 담당들(owners) 가운데 지금 멤버(members)가 한 명도 없으면 그 이름들(= 전 담당), 아니면 null
  //  멤버 목록을 아직 모르면(빈 목록) 판단하지 않음(null) · 이름만 멤버(임시 사번)도 멤버 · 여러 명 중 한 명이라도 남아 있으면 그대로(남은 사람이 함)
  //  쓰는 곳: 첫 화면이 과업을 누구 줄에 둘지 정하는 한 곳(js/portal/02-dash-tasks.js dashRoute) — 어느 화면에서 만든 과업이든 여기를 지나감. 저장된 담당 이름은 고치지 않고 보일 때 판단
  gone: (owners, members) => { const M=SY.names(members), O=SY.names(owners); return M.length && O.length && !O.some(n=>M.includes(n)) ? O : null; },
  setOwners: (d, list) => { const L=SY.names(list); d.owner=L[0]||''; if(L.length>1) d.owners=L; else delete d.owners; return d; },
  // 통화 구분 없이 저장된 개인고객 응대 (2026-11-30 · js/personal.js toItem 에서 callType 이 주석 안에 들어가 빠졌던 것 — 16시쯤부터 새로 받은 응대):
  //  구분이 비면 단체 예약으로 읽혀 첫 화면 단체 칸 · 예약 현황에 뜨고 개인고객 목록에서 빠짐 → 개인고객 응대만 쓰는 수정 기록 칸(eds · reportTo · reserved)으로 알아보고
  //  pcFix 가 그 자리에서 「개인고객」으로 바꾼 뒤 서버에도 저장 (수정 기록 h 에 한 줄 · 한 브라우저에서 한 번)
  pcLost: r => { if(!r || r.deleted || r.callType) return false; try{ const h=JSON.parse(r.history||'{}'); return !!h && Array.isArray(h.eds) && 'reportTo' in h && 'reserved' in h; }catch(_){ return false; } },
  pcFix: items => { const L=(items||[]).filter(SY.pcLost); if(!L.length) return; const done=(SY._pcFixed ||= new Set()), now=new Date().toISOString(), me=(SY.user()||{}).name||'';
    L.forEach(r=>{ r.callType='개인고객'; if(done.has(r.id)) return; done.add(r.id); let h={}; try{ h=JSON.parse(r.history||'{}')||{}; }catch(_){}
      h.h=[...(Array.isArray(h.h)?h.h:[]), {t:now, by:me, what:'[통화 구분 복구] 개인고객'}]; r.history=JSON.stringify(h);
      const item={...r}; delete item._localAt; SY.call({action:'put', item}).then(()=>{ try{ SY.live.post({t:'put', item}); }catch(_){} }).catch(()=>done.delete(r.id)); }); },
  // 담당 여러 명 고르기 단추 — 누르면 멤버 체크 목록(아래 「담당 여러 명 고르기」). o = {sel:[고른 이름], names:[멤버], def:'기본 글자'(있으면 맨 위 「○○ (기본)」 = 아무도 안 고름), need:1(한 명 이상 꼭), attrs:'data-…', cls, title, what:'팀'(담당이 아닌 것을 고를 때 — 말풍선 · 빈 글 · 「멤버 아님」 빼기 · 2026-12-04)}
  //  고르고 「확인」(또는 바깥을 누름)하면 document 에 'sy-who' 이벤트: detail = {ds:단추의 data-…(복사), list:[고른 이름]} — 화면이 다시 그려져 단추가 없어져도 받음
  //  한 명만 · 볼 수 있는 팀 안에서 (2026-12-04 운영팀 「담당자는 볼 수 있는 팀 안에 있는 사람 중 1명」): one:1 = 하나만 체크(다른 사람을 고르면 앞 사람이 풀림) · team:'메뉴 열쇠'(1 = 지금 화면) = names 를 그 메뉴의 볼 수 있는 팀 소속만으로(SY_TEAM.pool · 팀이 안 정해졌으면 모두)
  //   이미 고른 사람이 팀 밖이면 지우지 않고 단추를 경고 글자색(.whopick.out) · 목록에 「(볼 수 있는 팀 밖)」 — 다시 고르게 · 팀 자료가 늦게 오면 그린 단추도 다시 맞춤(whoTeam)
  //  관리자 계정은 담당 후보에서 뺀다 (2026-12-11 운영팀 「담당에 admin 은 선택할 수 없게 · 관리자 계정이니 · 다른 곳도 모두」) — noAdm(이름들) = 멤버관리 직책 「관리자」를 뺀 것 · 이미 담당으로 들어 있는 것은 지우지 않음(목록에 체크된 채)
  //  pool:[이름] = 먼저 보일 후보를 화면이 정함(카페 메뉴 = F&B 팀) · 목록 아래 「다른 팀 보기」 = 모두 · 팀 밖 고른 사람은 경고 아님
  noAdm: names => { const N=SY.names(names); return typeof SY_TEAM!=='undefined' ? N.filter(n=>!SY_TEAM.isAcct(null, n)) : N; },
  whoBtn: o => { if(!o.what) o={...o, names:SY.noAdm(o.names)}; const sel=SY.names(o.sel), lab = sel.length ? sel[0]+(sel.length>1 ? ` 외 ${sel.length-1}` : '') : (o.def||'담당 없음');
    const tip = o.title || (sel.length ? (o.what||'담당')+': '+sel.join(', ') : (o.what||'담당')+' 고르기'), tk = o.team===1||o.team===true ? '' : String(o.team||'');
    //  only:[이름] · outLab:'이 팀 밖' = 후보를 화면이 직접 정함(근무일정표 = 보고 있는 근무표의 팀 · 2026-12-04) — 팀 밖 표시는 team 과 같음
    const ol = o.outLab || '볼 수 있는 팀 밖', t = o.only ? (()=>{ const ok=SY.names(o.only), names=SY.names(o.names).filter(n=>ok.includes(n)), outs=sel.filter(n=>!names.includes(n));
        return {names, outs, title: outs.length ? tip+' — '+outs.join(', ')+': '+ol+' · 다시 골라 주세요' : tip}; })()
      : o.pool ? (()=>{ const ok=SY.names(o.pool), names=SY.names(o.names).filter(n=>ok.includes(n)); return {names: names.length ? names : SY.names(o.names), outs:[], title:tip, free:1, pool:1}; })()
      : o.team ? SY.whoTeam({sel, all:SY.names(o.names), key:tk, tip})
      //  기본 = 내 팀 멤버만 (2026-12-05 운영팀 「멤버가 많아져서 담당자를 볼 때 내가 속한 팀에 있는 사람만 · 그게 기본」 · CLAUDE.md 헌법 스물넷) — 팀을 고르는 것(what) · mine:0 은 빼고
      //   이미 고른 팀 밖 사람은 그대로 보이고 체크됨(「(다른 팀)」 · 경고 아님) · 목록 아래 「다른 팀 보기」 = 모두 · 내 팀이 없거나 팀 자료를 아직 모르면 모두
      : (!o.what && o.mine!==0) ? SY.whoTeam({sel, all:SY.names(o.names), tip, mine:1}) : {names:SY.names(o.names), outs:[], title:tip};
    const mn = !o.only && !o.team && !o.pool && !o.what && o.mine!==0;
    return `<button type="button" class="whopick${o.cls?' '+o.cls:''}${sel.length?'':' def'}${t.outs.length && !mn && !t.free?' out':''}"${t.free?' data-wfree="1"':''} ${o.attrs||''} data-wsel="${SY.esc(JSON.stringify(sel))}" data-wnames="${SY.esc(JSON.stringify(t.names))}" data-wdef="${SY.esc(o.def||'')}"${o.what?` data-wwhat="${SY.esc(o.what)}"`:''}${o.need?' data-wneed="1"':''}${o.one?' data-wone="1"':''}${o.only?` data-wout="${SY.esc(ol)}"`:''}${t.pool?` data-wall="${SY.esc(JSON.stringify(SY.names(o.names)))}"`:''}${o.team && !o.only && !o.pool?` data-wout="볼 수 있는 팀 밖" data-wteam="${SY.esc(tk)}" data-wall="${SY.esc(JSON.stringify(SY.names(o.names)))}" data-wtip="${SY.esc(tip)}"`:''}${mn?` data-wmine="1" data-wall="${SY.esc(JSON.stringify(SY.names(o.names)))}" data-wtip="${SY.esc(tip)}"`:''} title="${SY.esc(t.title)}" aria-haspopup="true">${SY.esc(lab)}</button>`; },
  //  팀으로 좁힌 담당 후보 · 팀 밖인 고른 사람 · 말풍선 — x = {sel, all, key, tip} · 단추(.whopick[data-wteam])를 주면 그 단추를 지금 팀 자료로 다시 맞춤
  whoTeam: x => { const el = x && x.nodeType===1 ? x : null; let sel=[], all=[]; if(el){ try{ sel=JSON.parse(el.dataset.wsel||'[]'); all=JSON.parse(el.dataset.wall||'[]'); }catch(_){} }
    const key = el ? el.dataset.wteam||'' : x.key||'', tip = el ? el.dataset.wtip||'' : x.tip||''; if(!el){ sel=x.sel; all=x.all; } all=SY.noAdm(all);
    const T = typeof SY_TEAM!=='undefined' ? SY_TEAM : null, m0 = el ? el.dataset.wmine!=null : !!x.mine;   // 내 팀 멤버만 (기본 · whoBtn) — 팀 밖 고른 사람은 경고 아님
    //  team 인데 그 메뉴의 「볼 수 있는 팀」이 안 정해졌으면(모두) 기본처럼 내 팀만 · 「다른 팀 보기」 (2026-12-05 · free) — 정해져 있으면 지금처럼 그 팀
    const free = !m0 && !!T && !T.need(key || T.pageKey()).length, mn = m0 || free;
    const names = T ? (mn ? T.mine(all) : T.pool(all, key)) : all, outs = sel.filter(n=>!names.includes(n));
    const title = outs.length && !mn ? tip+' — '+outs.join(', ')+': 볼 수 있는 팀 밖 · 다시 골라 주세요' : tip;
    if(el){ el.dataset.wnames=JSON.stringify(names); el.classList.toggle('out', !!outs.length && !mn); if(free) el.dataset.wfree='1'; else delete el.dataset.wfree; el.title=title; }
    return {names, outs, title, free}; },
  //  한 사람만 고르는 맨 고르기 칸(<select>)도 기본은 내 팀 멤버만 (2026-12-05 · 헌법 스물넷 · 단체 영업 담당 · 품목 담당 · 사고 담당자 · 취소 요청 담당자 …)
  //   teamPick(멤버들, 지금 값) → {names: 내 팀 멤버 + 지금 값(팀 밖이어도 그대로), more: 맨 끝에 붙일 「다른 팀 보기…」 항목 HTML(다른 팀 멤버가 있을 때만)}
  //   「다른 팀 보기…」를 고르면 아래 공통 처리가 그 칸에 나머지 멤버를 더하고 앞에 고른 값으로 되돌림 — 화면의 change 처리에는 가지 않음
  //   teamPick(멤버들, 지금 값, '메뉴 열쇠') (2026-12-15 운영팀 「해당 메뉴를 볼 수 있는 사람만 담당자가 되도록」 · 단체예약 목록의 영업 담당) = 그 메뉴의 「볼 수 있는 팀」 소속만(SY_TEAM.pool · SY.whoBtn 의 team 과 같은 기준) · 이때는 「다른 팀 보기…」 없음 · 지금 값은 팀 밖이어도 그대로 · 그 메뉴에 볼 수 있는 팀이 안 정해졌으면(모두) 열쇠 없이 부른 것과 같음
  teamPick: (names, keep, key) => { const K=SY.names(keep), N=SY.names(names).filter(n=>K.includes(n) || SY.noAdm([n]).length), T=typeof SY_TEAM!=='undefined' ? SY_TEAM : null, strict=!!(T && key && T.need(key).length), M=!T ? N : strict ? T.pool(N, key) : T.mine(N), L=N.filter(n=>M.includes(n) || K.includes(n));
    return {names:L, more: !strict && L.length<N.length ? `<option value="__allteam" data-all="${SY.esc(JSON.stringify(N))}">다른 팀 보기…</option>` : ''}; },
  // 과업 알림 시각 (2026-12-01 · 2026-12-02 마감 날짜 칸에 합침 — 따로 있던 「시각」 단추는 없앰 · 아래 「마감 날짜 + 알림 시각 고르기」 — 날짜 칸을 누르면 직접 그린 달력 + 시각)
  //  timeAttrs(시각, 이름) = 마감 날짜 칸(.dpick)에 붙일 것 → 날짜를 고르면 시각 고르기가 뜸 · 그 '이름'(data-…)이 'sy-time' 이벤트의 ds 로 감
  //  timeBtn(시각, 이름) = 시각이 있을 때만 날짜 칸 옆 「14:30」(누르면 바꾸기 · 빼기) · label 을 주면 늘 보임(날짜 칸이 없는 반복 업무의 「12/1(화) 오늘」 글자)
  timeOk: v => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v||'')) ? String(v) : '',
  timeAttrs: (time, attrs) => `data-timeok="1" data-tval="${SY.timeOk(time)}" ${attrs||''}`,
  timeBtn: (time, attrs, label) => { const t=SY.timeOk(time); if(!t && !label) return '';
    return `<button type="button" class="timepick${t?' on':''}${label?' lab':''}" ${attrs||''} data-tval="${t}" title="${t ? '알림 시각 '+t+' · 눌러서 바꾸기 · 빼기' : '알림 시각 넣기'}" aria-haspopup="true">${label ? label+(t?` <b>${t}</b>`:'') : t}</button>`; },
  //  timeSel(시각, {attrs, none, label}) = 창 없이 칸 안에 놓는 시각 고르기 HTML (2026-12-04 · 운영팀 「시간은 다른 데 시간 선택 모듈이랑 동일하게 드롭다운으로」 · 전화응대 멘트 빈칸)
  //   캘린더 일정 시각 칸과 같은 [00시 ▾][00분 ▾] (24시간제 · 분 10분 단위 · 아래 「마감 날짜 + 알림 시각 고르기」의 hSel · mSel 모양) · 감싼 span.sy-timesel 에 attrs · 시를 고르면 분이 켜짐 · 모양 css/menu.css 「시각 고르기」
  //  timeRead(감싼 칸) = '14:30' 또는 '' (시를 안 고름)
  //   def = 기본 시각('08:00') — 주면 「기본 …」 빈 선택지 없이 0~23시 목록에서 그 시각이 처음부터 골라짐(2026-12-05 운영팀 「기본 8시 드롭다운을 따로 만들지 말고」) · 그때 timeRead 는 늘 시각을 돌려주니 기본과 같은지는 부르는 쪽이 견줌
  //   min · max = 고를 수 있는 범위('09:00' · '15:00' · 2026-12-21 사전답사 신청) — 그 밖의 시는 목록에 없고 맨 끝 시는 그 분까지만(아래 「시각 고르기」 change) · 이미 든 범위 밖 시각은 그것만 남겨 보임
  timeSel: (cur, o) => { o=o||{}; const d=SY.timeOk(o.def), c=SY.timeOk(cur)||d, lab=o.label||'시각', p=n=>String(n).padStart(2,'0'), h=c ? +c.slice(0,2) : -1, m=c ? +c.slice(3) : 0, mins=[0,10,20,30,40,50];
    if(c && !mins.includes(m)){ mins.push(m); mins.sort((a,b)=>a-b); }
    const lo=SY.timeOk(o.min), hi=SY.timeOk(o.max), hs=Array.from({length:24},(_,i)=>i).filter(i=>i===h || ((!lo || i>=+lo.slice(0,2)) && (!hi || i<=+hi.slice(0,2))));
    const ms = !c ? mins : mins.filter(x=>x===m || ((!lo || p(h)+':'+p(x)>=lo) && (!hi || p(h)+':'+p(x)<=hi)));
    return `<span class="sy-timesel" ${o.attrs||''}${lo?` data-tmin="${lo}"`:''}${hi?` data-tmax="${hi}"`:''}${c?` data-tkeep="${c}"`:''}><select data-cph aria-label="${lab} 시">${d ? '' : `<option value="">${o.none||'선택'}</option>`}${hs.map(i=>`<option value="${i}"${i===h?' selected':''}>${p(i)}시</option>`).join('')}</select>`
      + `<select data-cpm aria-label="${lab} 분"${c?'':' disabled'}>${ms.map(x=>`<option value="${x}"${x===m?' selected':''}>${p(x)}분</option>`).join('')}</select></span>`; },
  timeRead: box => { const h=box && box.querySelector('[data-cph]'), m=box && box.querySelector('[data-cpm]'); return !h || h.value==='' ? '' : `${String(+h.value).padStart(2,'0')}:${String(+(m&&m.value)||0).padStart(2,'0')}`; },
  telBlank: v => /^010-?$/.test(String(v||'').trim()),   // 저절로 넣은 010- 만 든 값 = 빈 것 (2026-11-28 · 맨 아래 「전화번호 · 연락처 칸 공통」)
  // ===== 화면마다 따로 있던 작은 도구 (2026-12-03 리팩토링 · 운영팀 「모든 것을 최대한 모듈로 불러와서」) =====
  // 아래 알림 · 저장 상태 · 확인 창은 그 화면 HTML 의 칸(#toast · #st · #askModal)을 그대로 씀 — 모양(CSS)은 화면 것 그대로
  //  toast(글, ms, 칸): 화면 아래 잠깐 뜨는 알림. 칸이 처음에 hidden 이면 hidden 으로, 아니면 class="on" 으로 보였다 숨김
  //   칸이 없는 화면(첫 화면 · 견적서 …)에서는 공통 알림 칸 .sy-toast 를 하나 만들어 씀 (2026-12-24 리팩토링 · 모양 css/menu.css 「공통 알림 · 확인 창」) — 칸이 있는 화면은 예전 그대로
  toast: (m, ms, el) => { el = el || document.getElementById('toast'); if(!el && document.body){ el=document.createElement('div'); el.className='sy-toast'; el.id='toast'; document.body.appendChild(el); } if(!el) return;
    if(!el._syMode) el._syMode = el.hasAttribute('hidden') ? 'hidden' : 'on';
    const show = v => { if(el._syMode==='hidden') el.hidden=!v; else el.classList.toggle('on', v); };
    el.textContent = m; show(true); clearTimeout(el._syT); el._syT = setTimeout(()=>show(false), ms||2600); },
  //  saveSt(글, 이름표, 칸, 기본 class): 「저장 중… · 저장됨」 같은 상태 글 (#st · class save-st)
  saveSt: (txt, cls, el, base) => { el = el || document.getElementById('st'); if(!el) return; el.textContent = txt; el.className = (base||'save-st')+' '+(cls||''); },
  //  ask(HTML, 「예」 때 할 일, 「예」 단추 글자): 화면의 확인 창 #askModal(#askMsg · #askYes · #askNo)
  //   2026-12-04: 단추 처리는 SY.ask 를 처음 부를 때만 · onclick 이 아니라 addEventListener — 예전에는 화면을 열 때 #askYes · #askNo 의 onclick 을 덮어써서
  //    자기 확인 창을 쓰는 화면(개인고객 · 운영보조 · 취소 요청 · 기자 · 대관 · 멘트 …)의 「삭제 / 확인」이 창만 닫고 일을 안 했음
  //    · 이 창을 SY.ask 가 띄운 것일 때만(글이 그대로일 때) 할 일을 부름 — 화면이 같은 창을 자기 것으로 띄웠으면 손대지 않음
  ask: (() => { let fn=null, nofn=null, shown=null, wired=false; const g=id=>document.getElementById(id);
    const mine = () => shown!==null && g('askMsg').innerHTML===shown;
    const wire = () => { if(wired) return; wired=true;
      g('askNo').addEventListener('click', () => { if(!mine()) return; g('askModal').hidden=true; const n=nofn; fn=null; nofn=null; shown=null; if(n) n(); });
      g('askYes').addEventListener('click', () => { if(!mine()) return; g('askModal').hidden=true; const f=fn; fn=null; nofn=null; shown=null; if(f) f(); });
      //  공통 확인 창(data-syask — 아래 make 가 만든 것 · 견적서 화면의 확인 창)은 Esc · 뒤를 누름 = 「취소」 · 다른 창의 Esc 보다 먼저
      const w=g('askModal'); if(w.dataset.syask===undefined) return;
      w.addEventListener('mousedown', e=>{ if(e.target===w) g('askNo').click(); });
      document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !w.hidden && mine()){ e.preventDefault(); e.stopImmediatePropagation(); g('askNo').click(); } }, true); };
    //  넷째 값 {title, one} — 알림 창으로 (제목 바꿈 · one 이면 「취소」 없이 「확인」 하나 · 2026-12-24 안내서 방문 정보 표)
    //  확인 창이 없는 화면에서는 공통 확인 창(.sy-set.sy-ask · 모양 css/menu.css)을 하나 만들어 씀 · Esc · 뒤를 누름 = 「취소」 (2026-12-24 리팩토링 · 칸이 있는 화면은 예전 그대로)
    const make = () => { if(g('askModal') || !document.body) return; const w=document.createElement('div'); w.className='sy-set sy-ask'; w.id='askModal'; w.dataset.syask=''; w.hidden=true;
      w.innerHTML='<section class="sy-askwin" role="dialog" aria-modal="true" aria-labelledby="askTitle"><h2 id="askTitle">확인</h2><div id="askMsg" class="sy-ask-msg"></div><div class="sy-ask-btns"><button type="button" class="btn" id="askNo">취소</button><button type="button" class="btn primary" id="askYes">삭제</button></div></section>';
      document.body.appendChild(w); };
    let T0=null; return (html, f, yes, o) => { make(); if(!g('askModal')) return; wire(); const t=g('askTitle'); if(t){ if(T0===null) T0=t.textContent; t.textContent=(o && o.title) || (/삭제|지우/.test(yes||'삭제') ? T0 : '확인'); }   /* 화면의 확인 창 제목이 「삭제 확인」 이어도 지우는 물음이 아니면(「닫기」 · 「확인」 …) 제목은 「확인」 (2026-12-26 단체 QA — 「저장하지 않고 닫을까요?」 가 「삭제 확인」 으로 뜨던 것) */
      g('askNo').hidden = !!(o && o.one); g('askMsg').innerHTML=html; shown=g('askMsg').innerHTML; g('askYes').textContent=yes||'삭제'; fn=f; nofn=(o && o.no) || null; g('askModal').hidden=false; }; })(),   // o.no = 「취소」 · Esc 일 때 부름
  //  브라우저 기본 확인 창(confirm) 대신 쓰는 것 — 글(줄바꿈 \n)을 그대로 받아 위 확인 창으로 · 「예」 = true · 「취소」 · Esc · 뒤를 누름 = false (2026-12-24 리팩토링)
  //   쓰는 법: if(!(await SY.yes('지울까요?', '삭제'))) return;  — 둘째 값은 「예」 단추 글(없으면 「확인」)
  yes: (text, lab, o) => new Promise(r => { SY.ask(SY.esc(text).replace(/\n/g, '<br>'), () => r(true), lab || '확인', {...(o || {}), no: () => r(false)}); }),
// ▣ js/common/03-sy-settings.js — SY 묶음 계속: 설정 창(settings) · 도움말 말풍선 · 아이콘 단추 · 순서 끌기 등 공통 모듈 · 복사 · 숫자 · 금액 · id
  // ===== 설정 창 (2026-12-03 운영팀 「설정 ui 를 하나로 · 사이드바」 · 헌법 열둘 · 모양 css/menu.css 「설정 창」) =====
  //  settings({id, title, sections:[{key, label, html, group}], top:'창 단추 HTML', active, onShow(key, 칸), onClose()}) → 창을 만들거나(같은 id 면 다시 씀) 내용을 바꿈 → {root, win, body, sec(key), show(key), open(key), close(), refresh()}
  //   onClose 가 false 를 돌려주면 닫지 않음(저장 안 한 수정 확인 등) · × · Esc 로 닫힘 (바깥을 눌러도 닫히지 않음 — 적던 것이 날아가지 않게)
  //  setWin(창 상자 .sy-setwin, {active, onShow, alerts}) = HTML 에 적어 둔 창 · 내용을 다시 그린 창의 사이드바를 (다시) 만듦 — 고른 항목은 그대로 · 항목 = .sy-setbody 바로 아래 .sy-setsec[data-sec][data-label] (data-group = 사이드바 묶음 이름 · data-nohead = 항목 제목을 붙이지 않음 — 내용 맨 위에 이름 칸이 있는 항목)
  //  setShow(창, key) = 그 항목으로 옮김
  setWin: (win, o) => { if(!win) return null; if(!win.classList.contains('sy-setwin')) win = win.querySelector('.sy-setwin'); if(!win) return null;
    win._setO = {...(win._setO||{}), ...(o||{})};
    const body = win.querySelector('.sy-setbody'); if(!body) return win;
    let grid = win.querySelector(':scope > .sy-setgrid'); if(!grid){ grid=document.createElement('div'); grid.className='sy-setgrid'; body.before(grid); grid.appendChild(body); }
    let nav = grid.querySelector(':scope > .sy-setnav'); if(!nav){ nav=document.createElement('nav'); nav.className='sy-setnav'; nav.setAttribute('aria-label','설정 항목'); grid.prepend(nav);
      nav.addEventListener('click', e=>{ const b=e.target.closest('[data-setgo]'); if(b) SY.setShow(win, b.dataset.setgo); }); }
    let top = nav.querySelector(':scope > .sy-setnavtop');   // 사이드바 맨 위 칸(찾기 등 · navTop) — 사이드바를 다시 그려도 그대로 둠(적던 글자 · 초점 유지)
    if(!top && win._setO.navTop){ top=document.createElement('div'); top.className='sy-setnavtop'; top.innerHTML=win._setO.navTop; nav.prepend(top); }
    [...nav.children].forEach(n=>{ if(n!==top) n.remove(); });
    const secs = [...body.querySelectorAll(':scope > .sy-setsec[data-sec]')]; let grp = null;
    nav.insertAdjacentHTML('beforeend', secs.map(s=>{ if(!s.hasAttribute('data-nohead') && !s.querySelector(':scope > .sy-setsec-h')) s.insertAdjacentHTML('afterbegin', `<h3 class="sy-setsec-h">${SY.esc(s.dataset.label||'')}</h3>`);
      const g = s.dataset.group||'', head = g && g!==grp ? `<div class="sy-setgrp">${SY.esc(g)}</div>` : ''; grp = g;
      return head+`<button type="button" data-setgo="${SY.esc(s.dataset.sec)}"${s.dataset.hide?' hidden':''}>${SY.esc(s.dataset.label||s.dataset.sec)}</button>`; }).join(''));
    const want = win._setO.active && !win.dataset.setOn ? win._setO.active : win.dataset.setOn;
    SY.setShow(win, secs.some(s=>s.dataset.sec===want) ? want : (secs[0] ? secs[0].dataset.sec : ''), 1);
    if(typeof SY_AUTO!=='undefined') SY_AUTO.decorate(win);   // {alerts:'id'} 를 주면 제목 옆에 구분 이름표 (2026-12-04 · 아래 SY_AUTO · 헌법 열여섯)
    return win; },
  setShow: (win, key, keep) => { if(!win) return; if(!win.classList.contains('sy-setwin')) win = win.querySelector('.sy-setwin'); if(!win) return;
    const body = win.querySelector('.sy-setbody'); if(!body) return; let on = null;
    body.querySelectorAll(':scope > .sy-setsec[data-sec]').forEach(s=>{ const y = s.dataset.sec===key; s.hidden = !y; if(y) on = s; });
    win.querySelectorAll('.sy-setnav > [data-setgo]').forEach(b=>{ const y = b.dataset.setgo===key; b.classList.toggle('on', y); if(y) b.setAttribute('aria-current','true'); else b.removeAttribute('aria-current'); });
    const changed = win.dataset.setOn!==key; win.dataset.setOn = key||'';
    if(changed && !keep){ body.scrollTop = 0; const g = win.querySelector('.sy-setgrid'); if(g && matchMedia('(max-width:700px)').matches) g.scrollTop = 0; }
    const f = (win._setO||{}).onShow; if(f && on && changed) f(key, on); },
  settings: o => { o = o||{}; let root = o.id && document.getElementById(o.id);
    if(!root){ root=document.createElement('div'); root.className='sy-set'; if(o.id) root.id=o.id; root.hidden=true;
      root.innerHTML = '<section class="sy-setwin" role="dialog" aria-modal="true" tabindex="-1"><h2 class="sy-setttl"></h2><div class="sy-settop"></div><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button><div class="sy-setbody"></div></section>';
      document.body.appendChild(root); }
    const win = root.querySelector('.sy-setwin'), body = win.querySelector('.sy-setbody'), ttl = win.querySelector('.sy-setttl');
    if(o.title!=null){ ttl.textContent = o.title; if(!ttl.id) ttl.id = (root.id||'sySet')+'Ttl'; win.setAttribute('aria-labelledby', ttl.id); }
    if(o.top!=null) win.querySelector('.sy-settop').innerHTML = o.top;
    if(o.sections) body.innerHTML = o.sections.map(s=>`<section class="sy-setsec" data-sec="${SY.esc(s.key)}" data-label="${SY.esc(s.label)}"${s.group?` data-group="${SY.esc(s.group)}"`:''}>${s.html||''}</section>`).join('');
    const api = root._setApi || (root._setApi = { root, win, body,
      sec: k => body.querySelector(`:scope > .sy-setsec[data-sec="${CSS.escape(k)}"]`),
      show: k => SY.setShow(win, k),
      open: k => { root.hidden = false; if(k) SY.setShow(win, k); win.focus({preventScroll:true}); document.dispatchEvent(new Event('sy-setopen')); },   // sy-setopen → 메뉴(js/menu.js)가 접힘
      close: () => { const f = (win._setO||{}).onClose; if(f && f()===false) return; root.hidden = true; },
      refresh: () => SY.setWin(win) });
    if(!root._setWired){ root._setWired = 1;
      win.querySelector(':scope > .win-x').addEventListener('click', ()=>api.close());
      root.addEventListener('keydown', e=>{ if(e.key==='Escape' && !root.hidden && !(e.target.dataset && e.target.dataset.editing)){ e.stopPropagation(); api.close(); } }); }   // 날짜를 직접 치는 중(data-editing)의 Esc 는 그 칸 것
    SY.setWin(win, Object.fromEntries(Object.entries({active:o.active, onShow:o.onShow, onClose:o.onClose, alerts:o.alerts}).filter(([, v])=>v!==undefined)));   // 준 값만 — 내용만 다시 그리는 부름(sections 만)이 앞서 건 onShow · onClose 를 빈 값으로 덮어 「닫을 때 묻기」 가 사라지던 것 (2026-12-28 공통 QA · 공통 업무 알림 관리)   // alerts = 자동 알림 목록 id → 제목 옆 구분 이름표 (SY_AUTO)
    if(o.active) SY.setShow(win, o.active);
    return api; },
  //  copy(글): 클립보드에 넣음 (막혀 있으면 옛 방식으로) → true / false
  copy: async s => { s=String(s==null?'':s); try{ await navigator.clipboard.writeText(s); return true; }catch(_){}
    const t=document.createElement('textarea'); t.value=s; t.style.position='fixed'; t.style.opacity='0'; document.body.appendChild(t); t.select(); let ok=false; try{ ok=document.execCommand('copy'); }catch(_){} t.remove(); return ok; },
  digits: s => String(s==null?'':s).replace(/\D/g,''),              // 숫자만 (전화번호 · 예약번호 견주기)
  // 비슷한 글 찾기 (2026-12-05 · 무료입장 명부 소속 찾기) — SY.fuzzy(글, 찾는 말) → 2 그대로 들어 있음(띄어쓰기 · 기호 · 대소문자 무시) · 1 비슷함(오타) · 0 아님
  //  한글은 자모로 풀어 견줌: 찾는 말 2~3글자 = 자모 1개 · 4~6글자 = 2개 · 7글자부터 3개까지 틀려도(받침 · 모음이 다름 · 빠짐 · 더 들어감) · 3글자부터는 글자 하나를 통째로 빠뜨린 것 · 4글자부터는 하나 더 친 것도 · 1글자는 그대로 든 것만
  norm: s => String(s==null?'':s).toLowerCase().replace(/[^\p{L}\p{N}]/gu,''),
  jamo: s => { let o=''; for(const ch of String(s==null?'':s)){ const c=ch.charCodeAt(0)-0xAC00; if(c>=0 && c<11172){ o+=String.fromCharCode(0x1100+Math.floor(c/588), 0x1161+Math.floor(c%588/28)); if(c%28) o+=String.fromCharCode(0x11A7+c%28); } else o+=ch; } return o; },
  fuzzy: (text, query) => { const t=SY.norm(text), q=SY.norm(query); if(!q) return 2; if(!t) return 0; if(t.includes(q)) return 2;
    const L=[...q].length; if(L<2) return 0;
    const near=(T, Q, sub, qx)=>{ const n=Q.length; let prev=[], best; for(let i=0;i<=n;i++) prev[i]=i*qx; best=prev[n];   // 찾는 말 Q 를 글 T 의 어느 토막과 맞출 때 드는 가장 적은 고침 수 (sub 바꿈 · qx 찾는 말에만 있는 글자 · 글에만 있는 글자는 1)
      for(let j=0;j<T.length;j++){ const cur=[0]; for(let i=1;i<=n;i++) cur[i]=Math.min(prev[i-1]+(Q[i-1]===T[j]?0:sub), prev[i]+1, cur[i-1]+qx); if(cur[n]<best) best=cur[n]; prev=cur; } return best; };
    if(near(SY.jamo(t), SY.jamo(q), 1, 1) <= (L<4 ? 1 : L<7 ? 2 : 3)) return 1;
    return L>=3 && near([...t], [...q], 2, L>=4 ? 1 : 9) <= 1 ? 1 : 0; },
  pasteText: cd => syPasteText(cd),   // 붙여 넣을 글(클립보드) — 메일 빈 줄 바로잡기 · \r\n → \n · 앞뒤 빈칸 빼기 (2026-12-04 · 아래 「붙여 넣을 때」 · 헌법 열넷)
  trimEdge: s => String(s==null?'':s).replace(/^[\s​-‍⁠﻿]+|[\s​-‍⁠﻿]+$/g,''),   // 맨 앞 · 맨 뒤 빈칸만 뺌 (띄어쓰기 · 탭 · 줄바꿈 · 전각 빈칸 · 폭 없는 빈칸 · BOM) · 가운데는 그대로 (헌법 열넷)
  //  openIcon(속성, {label, href, sm}) = 그 곳으로 가는 ↗ 화살표 아이콘 단추 HTML (2026-12-04 운영팀 「열기 버튼을 우측 위로 향하는 화살표로」 · 헌법 스물 · 모양 = .ic-btn 헌법 열)
  //   label = 말풍선 · 화면 읽기 이름(기본 「열기」) · href 를 주면 <a> · sm = 「btn sm」 줄에 둘 때 그 높이(28) · 그림은 누름을 받지 않음(누르면 단추 자신의 data-… 가 e.target)
  openIcon: (attrs, o) => { o=o||{}; const L=SY.esc(o.label||'열기'), cls='ic-btn ic-go'+(o.sm?' sm':'');
    const svg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" pointer-events="none"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>';
    return o.href!=null ? `<a class="${cls}" href="${SY.esc(o.href)}" title="${L}" aria-label="${L}" ${attrs||''}>${svg}</a>` : `<button type="button" class="${cls}" title="${L}" aria-label="${L}" ${attrs||''}>${svg}</button>`; },
  //  ===== 끌어서 순서 바꾸기 (2026-12-05 운영팀 「앞으로 모든 순서 변경은 드래그를 통해서」 · 헌법 스물셋 · 모양 css/menu.css 「끌어서 순서 바꾸기」) =====
  //  dragHandle(말풍선) = 줄 왼쪽에 둘 끄는 손잡이 HTML (선 그림 점 여섯 · 기본 말풍선 「끌어서 순서 바꾸기」)
  //  sortable(상자, {item, handle, onEnd}) = 상자 안에서 손잡이를 잡아 끌면 그 줄(item 고르개)이 같은 부모 안의 같은 줄들 사이로 따라 움직이고, 놓으면 onEnd(새 순서의 줄들, 옮긴 줄)
  //   마우스 · 터치 모두(pointer · 손잡이는 touch-action:none 이라 휴대폰에서 끄는 동안 화면이 같이 움직이지 않음) · 스크롤 상자 끝 가까이 끌면 저절로 스크롤 · 순서가 그대로면 onEnd 를 부르지 않음
  //   상자 안을 innerHTML 로 다시 그려도 그대로 돎(상자에 한 번만 걸어 둠) · 저장은 부르는 쪽이(놓으면 바로 저장 · 「저장」 단추 창이면 노란 점)
  //   움직임 (2026-12-05 운영팀 「확 들어가지지 않고 조금 더 사용자 친화적으로」 · 「다른 데도 동일한 그래픽」 — 순서를 끌어 바꾸는 곳은 모두 이 모듈 하나):
  //    끄는 줄은 떠서(.sy-dragging · 그림자) 손을 따라오고(목록 안에서만) · 놓일 자리는 점선 칸(.sy-sortlist::after)으로 보이고 ·
  //    옆 줄들은 짧게(MS) 미끄러져 비키고 · 놓으면 그 자리로 미끄러져 들어간 뒤 onEnd · Esc · 창이 가려짐 · 끌기가 끊김(pointercancel) = 처음 자리로 되돌리고 onEnd 를 부르지 않음(Esc 는 창을 닫지 않음)
  //    기기 설정이 「움직임 줄이기」면 미끄러짐 없이 바로 · 끄는 동안 · 들어가는 동안에는 html.sy-sorting (화면이 그 사이 목록을 다시 그리지 않게 볼 수 있음)
  //   모양이 다른 목록도 저절로: 위아래로 쌓인 줄(끄는 줄의 끝이 옆 줄의 가운데를 넘으면 자리 바꿈) · 가로로 늘어서 줄이 바뀌는 칩(같은 높이에 둘 이상 — 좌우로도 따라오고, 끄는 것의 가운데가 올라간 칩과 자리 바꿈) ·
  //    표의 줄(tr — 놓일 자리 칸은 표를 감싼 상자에 그림) · handle 이 줄 자신이면(칩처럼 눌러서 고르기도 하는 것) 조금 움직여야 끌기가 시작되고 끈 뒤의 누름(click)은 삼킴
  dragHandle: label => `<span class="sy-drag" title="${SY.esc(label||'끌어서 순서 바꾸기')}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" pointer-events="none"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg></span>`,
  sortable: (box, o) => { if(!box || box._sySort) return box; o=o||{}; box._sySort=1; const IT=o.item||'[data-sort]', HD=o.handle||'.sy-drag', MS=170;
    box.addEventListener('pointerdown', e=>{ const h=e.target.closest && e.target.closest(HD); if(!h || !box.contains(h) || box._syBusy || (e.pointerType==='mouse' && e.button!==0)) return;
      const row=h.closest(IT); if(!row || !box.contains(row)) return; const list=row.parentNode, sibs=()=>[...list.children].filter(x=>x.matches(IT));
      if(sibs().length<2) return;
      const begin = at => { if(box._syBusy || !row.isConnected) return;
        const from=sibs(), home=row.nextSibling, root=document.documentElement, sc=(()=>{ for(let p=list; p && p!==root; p=p.parentElement){ const s=getComputedStyle(p); if(/(auto|scroll)/.test(s.overflowY) && p.scrollHeight>p.clientHeight) return p; } return document.scrollingElement; })();
        const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
        const tbl=/^(TBODY|THEAD|TFOOT|TABLE)$/.test(list.tagName), host = tbl ? (list.closest('table').parentElement||list) : list, posWas=host.style.position;   // 놓일 자리 칸을 그릴 상자 (표는 표를 감싼 상자)
        if(getComputedStyle(host).position==='static') host.style.position='relative';
        const r0=row.getBoundingClientRect(), gx=e.clientX-r0.left, gy=e.clientY-r0.top; let x=at.clientX, y=at.clientY, dx=0, dy=0, raf=0, done=0, skip=null, geo=new Map(); const rad=getComputedStyle(row).borderRadius;
        //  geo = 줄마다 제자리(목록 기준 · 미끄러지는 중의 자리가 아니라 놓여 있는 자리) — 줄을 옮길 때마다 다시 잼
        const measure = () => { const L=list.getBoundingClientRect(); geo=new Map(); sibs().forEach(el=>{ const r=el.getBoundingClientRect(), me=el===row; geo.set(el, {l:r.left-L.left-(me?dx:0), t:r.top-L.top-(me?dy:0), w:r.width, h:r.height}); }); };
        measure(); const grid=from.some((el,i)=>i && Math.abs(geo.get(el).t-geo.get(from[i-1]).t)<1);   // 같은 높이에 둘 이상 = 가로로 늘어선 칩
        box._syBusy=1; row.classList.add('sy-dragging'); host.classList.add('sy-sortlist'); if(tbl) host.classList.add('sy-sorttbl'); root.classList.add('sy-sorting'); try{ h.setPointerCapture(e.pointerId); }catch(_){}
        const slot = () => { const g=geo.get(row); if(!g) return; const L=list.getBoundingClientRect(), H=host.getBoundingClientRect(), s=host.style;
          s.setProperty('--sy-slot-x', (L.left+g.l-H.left-host.clientLeft+host.scrollLeft)+'px'); s.setProperty('--sy-slot-y', (L.top+g.t-H.top-host.clientTop+host.scrollTop)+'px'); s.setProperty('--sy-slot-w', g.w+'px'); s.setProperty('--sy-slot-h', g.h+'px'); s.setProperty('--sy-slot-r', rad); };
        const lift = (vx, vy) => { dx=vx; dy=vy; row.style.transform = vx || vy ? `translate3d(${vx}px,${vy}px,0)` : ''; };
        const mid = (v, a, b) => Math.max(a, Math.min(b, v));
        //  끄는 줄을 손 자리로 (목록 밖으로는 나가지 않음 · 위아래 목록은 위아래로만)
        const follow = () => { const g=geo.get(row); if(!g) return; const L=list.getBoundingClientRect();
          lift(grid ? mid(x-gx, L.left, Math.max(L.left, L.right-g.w))-(L.left+g.l) : 0, mid(y-gy, L.top, Math.max(L.top, L.bottom-g.h))-(L.top+g.t)); };
        //  줄을 옮길 때 다른 줄들은 앞 자리에서 새 자리로 미끄러짐
        const shift = fn => { const kids=[...list.children].filter(k=>k!==row), was=calm ? null : kids.map(k=>k.getBoundingClientRect()), vis=row.getBoundingClientRect();
          fn(); if(!calm) kids.forEach(k=>{ k.style.transition='none'; k.style.transform=''; });
          const nr=row.getBoundingClientRect(); lift(dx+vis.left-nr.left, dy+vis.top-nr.top); measure(); if(calm) return;
          const d=kids.map((k,i)=>{ const r=k.getBoundingClientRect(); return [was[i].left-r.left, was[i].top-r.top]; });
          kids.forEach((k,i)=>{ if(d[i][0] || d[i][1]) k.style.transform=`translate3d(${d[i][0]}px,${d[i][1]}px,0)`; }); void list.offsetHeight;
          kids.forEach(k=>{ k.style.transition=`transform ${MS}ms ease`; k.style.transform=''; }); };
        const place = () => { if(!row.isConnected) return;
          for(let n=0; n<200; n++){ const S=sibs(), i=S.indexOf(row), g=geo.get(row); if(!g) break;
            if(grid){   // 칩: 끄는 것의 가운데가 올라간 칩과 자리 바꿈 (방금 바꾼 칩은 벗어났다 다시 올라와야 — 폭이 달라도 떨리지 않게)
              const cx=g.l+dx+g.w/2, cy=g.t+dy+g.h/2, on=el=>{ const q=geo.get(el); return q && cx>=q.l && cx<=q.l+q.w && cy>=q.t && cy<=q.t+q.h; };
              if(skip && !on(skip)) skip=null; const over=S.find(el=>el!==row && el!==skip && on(el)); if(!over) break;
              shift(()=>list.insertBefore(row, S.indexOf(over)>i ? over.nextSibling : over)); skip=over; break; }
            //  줄: 끄는 줄의 아래 끝이 다음 줄의 가운데를 넘으면 그 뒤로 · 위 끝이 앞 줄의 가운데를 넘으면 그 앞으로
            const top=g.t+dy, nx=S[i+1], pv=S[i-1], gn=nx && geo.get(nx), gp=pv && geo.get(pv);
            if(gn && top+g.h > gn.t+gn.h/2) shift(()=>list.insertBefore(row, nx.nextSibling));
            else if(gp && top < gp.t+gp.h/2) shift(()=>list.insertBefore(row, pv));
            else break; }
          slot(); };
        const tick = () => { raf=0; const r = sc===document.scrollingElement ? {top:0, bottom:innerHeight} : sc.getBoundingClientRect(), E=Math.min(40, (r.bottom-r.top)/4);   // 끝 가까이 = 저절로 스크롤 (낮은 상자에서는 끝 구역도 좁게 — 가운데에서는 멈춰 있게)
          const v = y < r.top+E ? -Math.ceil((r.top+E-y)/4) : y > r.bottom-E ? Math.ceil((y-(r.bottom-E))/4) : 0;
          if(v){ const was=sc.scrollTop; sc.scrollTop+=v; if(sc.scrollTop!==was){ follow(); place(); raf=requestAnimationFrame(tick); } } };
        const move = ev => { if(ev.pointerId!==e.pointerId) return; ev.preventDefault(); x=ev.clientX; y=ev.clientY; follow(); place(); if(!raf) raf=requestAnimationFrame(tick); };
        const finish = back => { if(done) return; done=1; cancelAnimationFrame(raf);
          document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', end); document.removeEventListener('pointercancel', stop); window.removeEventListener('keydown', key, true); window.removeEventListener('blur', stop);
          try{ h.releasePointerCapture(e.pointerId); }catch(_){}
          if(h===row){ const eat=ev=>{ ev.stopPropagation(); ev.preventDefault(); }; window.addEventListener('click', eat, true); setTimeout(()=>window.removeEventListener('click', eat, true), 60); }   // 끈 뒤의 누름은 삼킴
          if(back && row.isConnected && sibs().some((el,i)=>el!==from[i])) shift(()=>list.insertBefore(row, home && home.parentNode===list ? home : null));
          if(row.isConnected) slot();
          const clean = () => { row.classList.remove('sy-dragging', 'sy-dropping'); row.style.transition=''; row.style.transform='';
            [...list.children].forEach(k=>{ k.style.transition=''; k.style.transform=''; }); host.classList.remove('sy-sortlist', 'sy-sorttbl'); ['x','y','w','h','r'].forEach(k=>host.style.removeProperty('--sy-slot-'+k)); host.style.position=posWas;
            root.classList.remove('sy-sorting'); box._syBusy=0;
            const now=sibs(); if(!back && now.some((el,i)=>el!==from[i]) && o.onEnd) o.onEnd(now, row); };
          if(calm || (Math.abs(dx)<1 && Math.abs(dy)<1) || !row.isConnected) return clean();
          row.classList.replace('sy-dragging', 'sy-dropping'); row.style.transition=`transform ${MS}ms ease, box-shadow ${MS}ms ease`; lift(0, 0); setTimeout(clean, MS+30); };   // 놓으면 제자리로 미끄러져 들어감
        const end = ev => { if(ev.pointerId===e.pointerId) finish(false); };
        const stop = ev => { if(ev.type!=='pointercancel' || ev.pointerId===e.pointerId) finish(true); };
        const key = ev => { if(ev.key==='Escape'){ ev.preventDefault(); ev.stopImmediatePropagation(); finish(true); } };
        document.addEventListener('pointermove', move, {passive:false}); document.addEventListener('pointerup', end); document.addEventListener('pointercancel', stop); window.addEventListener('keydown', key, true); window.addEventListener('blur', stop);   // Esc 는 창(window)에서 먼저 받음 — 화면의 「Esc = 창 닫기」보다 앞
        slot(); if(at!==e){ follow(); place(); } };
      if(h!==row){ e.preventDefault(); return begin(e); }
      //  줄 자신을 잡는 곳: 조금(6px) 움직여야 끌기 시작 — 그냥 누르면 원래 하던 일(고르기)
      const off = () => { document.removeEventListener('pointermove', pre); document.removeEventListener('pointerup', off); document.removeEventListener('pointercancel', off); };
      const pre = ev => { if(ev.pointerId!==e.pointerId) return; if(Math.hypot(ev.clientX-e.clientX, ev.clientY-e.clientY)>6){ off(); begin(ev); } };
      document.addEventListener('pointermove', pre); document.addEventListener('pointerup', off); document.addEventListener('pointercancel', off); });
    return box; },
  //  bell(단추, {label, off, title, aria}) = 머리줄 종 아이콘 「알림」 단추를 그리거나 상태를 고침 (2026-12-04 운영팀 「각 페이지의 알림을 모두 종 아이콘 알림으로 · 모듈로」 · 헌법 스물둘 · 모양 css/menu.css 「알림 단추」 .sy-bell)
  //   label 기본 「알림」 · off = 알림이 꺼져 있음(「알림 · 꺼짐」 · 옅게) · 다시 부를 때 준 것만 바뀜 · HTML 에 적은 <button class="sy-bell"> 은 저절로 그려짐(아래 맨 끝)
  //  bellBtn({id, cls, label, off, title, aria, onClick}) = 새 단추를 만들어 돌려줌 (넣을 자리는 부르는 쪽이)
  bell: (b, o) => { if(!b) return b; o=o||{}; b.classList.add('sy-bell'); if(o.label!=null) b.dataset.bell=o.label;
    if(o.off!=null) b.classList.toggle('off', !!o.off); if(o.title!=null) b.title=o.title; if(o.aria) b.setAttribute('aria-label', o.aria);
    const lab=b.dataset.bell||'알림', off=b.classList.contains('off');
    b.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" pointer-events="none"><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9Z"/><path d="M10 19a2 2 0 0 0 4 0"/></svg>'
      +`<span>${SY.esc(lab)}${off ? ' · 꺼짐' : ''}</span>`; return b; },
  bellBtn: o => { o=o||{}; const b=document.createElement('button'); b.type='button'; b.className=('sy-bell '+(o.cls||'')).trim(); if(o.id) b.id=o.id;
    SY.bell(b, o); if(o.onClick) b.addEventListener('click', o.onClick); return b; },
  help: (btn, fn) => { if(btn) btn._syHelp = fn; },   // 기능 설명 ? 단추에 설명 글을 만드는 함수를 건다 — 올리면 · 누르면 공통 말풍선으로 (헌법 열하나 · 맨 아래 「말풍선」)
  fit: () => syFitRun(),   // 화면 맞춤(.sy-fit 상자들)을 다시 잼 — 보통은 저절로 · 위쪽 줄을 다시 그려 높이가 바뀌었을 때 불러도 됨 (헌법 스물다섯 · 맨 아래 「화면 맞춤」)
  key: s => String(s==null?'':s).replace(/\s/g,'').toLowerCase(),    // 견주기용 글자 (빈칸 없애고 소문자)
  won: n => Math.round(+n||0).toLocaleString('ko-KR'),               // 금액 글자 12,345 (원 단위 반올림)
  newId: (p, n) => (p||'')+Date.now().toString(36)+Math.random().toString(36).slice(2, 2+(n||4)),   // 새 기록 id (앞 글자 + 시각 + 무작위)
// ▣ js/common/04-sy-date-store-live.js — SY 묶음 끝: 날짜 칸 「방문일 방식」(dateBox) · 공유 기록 목록(store) · 바로 알리기(live) — 여기서 SY 묶음이 닫힘 }); · 시험용 모드 켜기(js/devcf.js 읽기) · 개발 중 기능 가리기(SY_DEV · DEV_PAGES)
  // ===== 날짜 칸 「방문일 방식」 (2026-12-03 · 개인고객 · 취소 요청 · 무료입장명부 · 고객 응대 매뉴얼 · document/js/datebox.js 에 따로 있던 것을 하나로 · CLAUDE.md 8절) =====
  //  dateBox(<input type="date">, o): 칸 안에 「2026-12-05 (토)」 · 누르면 달력 · 한 번 더 누르거나 숫자를 치면 직접 입력 (12/5 · 1205). 원래 칸은 숨긴 달력으로 남아 값 · 이벤트(input · change)는 그대로
  //   o.bad(글): 알아볼 수 없는 날짜일 때 (기본 alert) · o.clearKey: 직접 입력 아닐 때 Backspace · Delete 로 비움 · o.ph: 빈 칸 글자
  //   칸 옆에 이미 .dtxt 가 있으면(HTML 로 그려 둔 것) 그것을 씀
  dateBox: (pick, o) => { o=o||{}; if(!pick || pick.dataset.dbox) return; pick.dataset.dbox='1';
    let txt = pick.parentElement && pick.parentElement.classList.contains('dbox') ? pick.parentElement.querySelector('.dtxt') : null;
    if(!txt){ const box=document.createElement('span'); box.className='dbox'; pick.parentNode.insertBefore(box, pick);
      txt=document.createElement('input'); txt.className='dtxt'; txt.readOnly=true; txt.placeholder=o.ph||pick.dataset.ph||'누르면 달력'; txt.title='누르면 달력 · 한 번 더 누르면 직접 입력'; txt.setAttribute('inputmode','numeric');
      box.appendChild(txt); box.appendChild(pick); pick.classList.add('dpick'); pick.tabIndex=-1; }
    const bad = o.bad || (m=>alert(m));
    const paint=()=>{ if(!txt.dataset.editing) txt.value=SY.dateDisp(pick.value); };
    const set=v=>{ pick.value=v; pick.dispatchEvent(new Event('input',{bubbles:true})); pick.dispatchEvent(new Event('change',{bubbles:true})); paint(); };
    const openPick=()=>{ try{ pick.showPicker(); }catch(_){ pick.focus(); } };
    const startEdit=blank=>{ txt.dataset.editing='1'; txt.readOnly=false; txt.value = blank ? '' : pick.value; txt.focus(); if(!blank) txt.select(); };
    txt.addEventListener('mousedown', e=>{ if(txt.dataset.editing) return;
      if(Date.now()-(+txt.dataset.pickAt||0) < 20000){ e.preventDefault(); txt.dataset.pickAt=''; startEdit(false); return; }   // 두 번째 누름 = 직접 입력
      txt.dataset.pickAt=String(Date.now()); setTimeout(openPick,0); });
    txt.addEventListener('keydown', e=>{ if(!txt.dataset.editing && /^\d$/.test(e.key)) startEdit(true); else if(!txt.dataset.editing && (e.key==='Enter' || e.key===' ')){ e.preventDefault(); openPick(); } else if(txt.dataset.editing && e.key==='Enter'){ e.preventDefault(); txt.blur(); }
      else if(o.clearKey && !txt.dataset.editing && (e.key==='Backspace' || e.key==='Delete') && pick.value) set(''); });
    txt.addEventListener('blur', ()=>{ if(!txt.dataset.editing) return; const d=SY.parseDateText(txt.value);
      delete txt.dataset.editing; txt.readOnly=true;
      if(d===null){ bad('날짜를 알아볼 수 없습니다. 예) 2026-12-05, 12/5'); paint(); return; }
      if(d!==pick.value) set(d); else paint(); });
    pick.addEventListener('input', paint); pick.addEventListener('change', paint);
    pick.__paintBox = paint; paint(); },
  enhanceDates: (root, o) => (root||document).querySelectorAll('input[type=date]:not([data-dbox])').forEach(p=>SY.dateBox(p, o)),
  syncDates: root => (root||document).querySelectorAll('input[type=date][data-dbox]').forEach(p=>p.__paintBox && p.__paintBox()),   // 코드로 값을 바꾼 뒤 칸 글자 맞춤
  // 큰 사본 저장소 (2026-11-21): 브라우저 저장소(localStorage)는 사이트마다 약 5MB 라 단체 기록 사본이 커지면 조용히 못 씀 →
  // IndexedDB(수백 MB) 에 키 하나 = 값 하나. 막혀 있으면 null · 조용히 넘어감
  idb: (()=>{ let p=null; const open = () => p || (p = new Promise((ok, no)=>{ try{ const r=indexedDB.open('sayuwon', 1); r.onupgradeneeded=()=>r.result.createObjectStore('kv'); r.onsuccess=()=>ok(r.result); r.onerror=()=>no(r.error); }catch(e){ no(e); } }));
    const run = (mode, fn) => open().then(db=>new Promise((ok, no)=>{ const tx=db.transaction('kv', mode), q=fn(tx.objectStore('kv')); tx.oncomplete=()=>ok(q && q.result); tx.onerror=()=>no(tx.error); tx.onabort=()=>no(tx.error); }));
    return { get: k => run('readonly', s=>s.get(k)).catch(()=>null), set: (k, v) => run('readwrite', s=>s.put(v, k)).catch(()=>null), del: k => run('readwrite', s=>s.delete(k)).catch(()=>null) }; })(),
  // ===== 공유 기록 목록 (2026-11-21): 모든 화면이 같이 쓰는 사본 + 바뀐 것만 받기 =====
  //  예전: 화면마다 열 때 · 20~30초마다 시트 전체(최대 2,000줄 · 수정 기록 포함)를 통째로 받음 → 몇 초씩
  //  지금: 전체 사본은 IndexedDB 한 곳(모든 화면 · 창이 같이 씀). 서버가 api 5 이상이면 마지막으로 받은 뒤 바뀐 줄만 받아 합침
  //        (90초 겹쳐 받음 · 30분마다 한 번은 전체로 다시 맞춤)
  //  SY.list() → {ok, items, admin, ...} (예전 callApi({action:'list'}) 와 같은 모양) · SY.listCached() → 사본 items (없으면 null)
  listCached: async () => { const st=await SY.idb.get('sy_list_v1'); return st && Array.isArray(st.items) ? st.items : null; },
  //  테스트 사이트 · 이 컴퓨터(localhost)는 화면을 열고 처음 받을 때 늘 전체로 (2026-11-26): 테스트 DB 는 「새 개발 시작」 때 배포 DB 로 통째로 바뀌는데, 복사된 줄의 수정 시각은 예전 그대로라 「바뀐 줄만」으로는 안 받아져 옛 사본이 30분까지 남았음. 배포 사이트는 그대로(바뀐 줄만)
  list: (()=>{ let inflight=null, firstFull=SY_TEST_SITE || SY_MOCK_ON;
    const go = async (full) => {
      const st=await SY.idb.get('sy_list_v1'), now0=Date.now();
      if(firstFull){ full=true; firstFull=false; }
      const delta = !full && st && Array.isArray(st.items) && st.since && now0-(st.fullAt||0) < 30*60000;
      const body={action:'list'}; if(delta) body.since=new Date(Date.parse(st.since)-90000).toISOString();
      const j=await SY.call(body);
      let items;
      if(j.delta && delta){ const m=new Map(st.items.map(x=>[x.id,x])); (j.items||[]).forEach(x=>{ if(x.deleted) m.delete(x.id); else m.set(x.id, x); }); items=[...m.values()]; }
      else items=(j.items||[]).filter(x=>!x.deleted);
      try{ SY.pcFix(items); }catch(_){}   // 통화 구분 없이 저장된 개인고객 응대 → 모든 화면에서 개인고객으로 (2026-11-30 · 위 pcLost)
      SY.idb.set('sy_list_v1', {items, since:j.now||new Date(now0).toISOString(), fullAt: j.delta ? st.fullAt : now0, api:+j.api||0});
      return {...j, items, delta:!!j.delta};
    };
    // fresh: 방금 저장한 뒤 다시 받을 때 (이미 가고 있는 요청을 같이 쓰지 않음)
    return (opt={}) => { if(inflight && !opt.full && !opt.fresh) return inflight; const p=go(!!opt.full).finally(()=>{ if(inflight===p) inflight=null; }); inflight=p; return p; }; })(),
  // ===== 바로 알리기 (2026-11-23): 기록을 저장 · 삭제하는 순간, 같은 브라우저에 열려 있는 모든 화면(다른 탭 · 나의 할일 팝업 · 첫 화면 대시보드)에 그 기록을 그대로 보냄 =====
  //  예전: 저장한 화면만 바로 바뀌고, 다른 화면은 20~30초마다 서버에서 다시 받을 때에야 바뀜 → 끝낸 과업이 한동안 남아 있다가 갑자기 사라짐
  //  SY.live.post({t:'put', item} 또는 {t:'del', id})  저장 · 삭제를 알림 (서버 저장과 별개 — 서버에는 지금까지처럼 따로 올라감) + 같이 쓰는 사본(IndexedDB)에도 바로 넣어 새로 여는 화면도 처음부터 최신
  //  SY.live.on(fn)                                   알림을 받으면 fn(m)
  //  SY.live.apply(items)                             서버에서 받은 목록에, 방금 알림 받은(보낸) 기록을 덮어 돌려줌 — 서버에 아직 안 올라갔거나 먼저 떠난 요청이 옛 목록을 들고 와도 되돌아가지 않게.
  //                                                   서버 쪽 그 줄의 수정 일시(updated)가 바뀌면(= 서버가 더 새것을 줌) 그때부터는 서버 것 · 길어도 5분
  //  SY.live.onRev(fn)   다른 컴퓨터에서 바뀜 (2026-11-23): 서버의 「바뀜 기다리기」(동작 wait · cloudflare/worker.js)가 답하면 fn() — 화면은 여기서 목록을 다시 받음 (약 1초 안)
  //    브라우저 하나에서 창(탭 · 팝업) 하나만 서버에 묻고(Web Locks 'sy-watch'), 나머지 창에는 이 통로로 알림 → 창이 많아도 요청은 하나. 그 창을 닫으면 다른 창이 이어받음
  //    서버가 예전 것이면(wait 를 모름) 조용히 그만둠 → 예전처럼 20~30초마다 받기만
  //  SY.live.mem() · SY.live.onMem(fn)  멤버 목록(members 표 — 기록 줄이 아님)을 더하고 뺐음을 같은 브라우저의 다른 창에 알림 (2026-12-15 · 근무일정표 · 멤버관리가 멤버를 바로 다시 받음 · 다른 PC 는 20초마다 받기로)
  live: (()=>{ let ch=null; const subs=[], over=new Map(), revSubs=[], memSubs=[]; let watching=false;
    const fireRev = () => revSubs.forEach(f=>{ try{ f(); }catch(_){} });
    const sleep = ms => new Promise(r=>setTimeout(r, ms));
    //  2026-12-31 (D1 하루 읽기 한도): 이 브라우저의 창이 모두 안 보인 지 2분이 넘으면(최소화 · 다른 창에 가려짐 · 화면 잠금) 서버에 묻지 않고 쉼 — 다시 보이면 5초 안에 이어서 묻고, 그 사이 바뀐 것이 있으면 바로 알림(rev 는 그대로 들고 있음)
    //   창마다 보이는 동안 localStorage 'sy_vis_at' 에 지금 시각을 적음(15초마다 · 보이게 될 때)
    const VIS='sy_vis_at', visMark = () => { if(document.visibilityState==='visible'){ try{ localStorage.setItem(VIS, String(Date.now())); }catch(_){} } };
    visMark(); document.addEventListener('visibilitychange', visMark); setInterval(visMark, 15000);
    const anyVisible = () => { if(document.visibilityState==='visible') return true; let t=0; try{ t=+localStorage.getItem(VIS)||0; }catch(_){ return true; } return Date.now()-t < 120000; };
    const watchLoop = async () => { let rev='', fail=0;
      for(;;){
        if(!SY.user()){ await sleep(5000); continue; }
        if(!anyVisible()){ await sleep(5000); continue; }
        const t0=Date.now();
        try{ const j=await SY.callRaw({action:'wait', rev});
          if(j && j.error==='bad_action') return;   // 예전 서버
          if(!j || !j.ok){ await sleep(30000); continue; }
          fail=0;
          if(rev && j.rev!==rev){ fireRev(); try{ ch && ch.postMessage({t:'rev'}); }catch(_){} }
          rev=j.rev||'';
        }catch(_){ await sleep(Math.min(60000, 3000*(++fail))); continue; }
        if(Date.now()-t0 < 400) await sleep(400);   // 너무 빨리 도는 것 막기
      } };
    const startWatch = () => { if(watching) return; watching=true;
      if(navigator.locks && navigator.locks.request) navigator.locks.request('sy-watch', watchLoop).catch(()=>{}); else watchLoop(); };
    const idOf = m => m.t==='del' ? m.id : (m.item || {}).id;
    const pendDel = () => { const s=new Set(); ['sayuwon_personal_pending', 'sayuwon_intake_pending'].forEach(k=>{ try{ (JSON.parse(localStorage.getItem(k)||'[]')||[]).forEach(p=>{ if(p && (p.action==='del' || p.action==='delete') && p.id) s.add(p.id); }); }catch(_){} }); return s; };   // 저장 대기 중인 삭제 (apply)
    const take = m => { const id=idOf(m); if(!id) return false; over.set(id, {m, at:Date.now()}); return true; };
    try{ ch=new BroadcastChannel('sy-live'); ch.onmessage = e => { const m=e.data; if(m && m.t==='rev'){ fireRev(); return; } if(m && m.t==='mem'){ memSubs.forEach(f=>{ try{ f(); }catch(_){} }); return; } if(!m || !take(m)) return; subs.forEach(f=>{ try{ f(m); }catch(_){} }); }; }catch(_){ ch=null; }
    const patch = async m => { try{ const st=await SY.idb.get('sy_list_v1'); if(!st || !Array.isArray(st.items)) return; const id=idOf(m), i=st.items.findIndex(x=>x.id===id);
      if(m.t==='del'){ if(i<0) return; st.items.splice(i,1); } else { const it={...m.item}; delete it._pending; if(i>=0) st.items[i]={...st.items[i], ...it}; else st.items.push(it); }
      await SY.idb.set('sy_list_v1', st); }catch(_){} };
    return {
      post: m => { if(!take(m)) return; try{ ch && ch.postMessage(JSON.parse(JSON.stringify(m))); }catch(_){} patch(m); },
      on: f => { subs.push(f); },
      onRev: f => { revSubs.push(f); startWatch(); },
      mem: () => { try{ ch && ch.postMessage({t:'mem'}); }catch(_){} },
      onMem: f => { memSubs.push(f); },
      //  2026-12-05: 이 브라우저에서 지우고 아직 서버로 못 보낸 기록(단체 · 개인고객 화면의 저장 대기 'del')도 뺌 — 지운 화면을 바로 떠나면 삭제가 다음에 그 화면을 열 때까지 대기열에만 있어, 첫 화면 · 나의 할일에 과업이 남았음
      apply: items => { const gone=pendDel(); if(!over.size && !gone.size) return items; const now=Date.now(), map=new Map((items||[]).map(x=>[x.id, x]));
        over.forEach((o, id)=>{ const s=map.get(id), stamp = s ? String(s.updated||'') : null;
          if(o.base===undefined) o.base=stamp;
          if(now-o.at > 300000 || stamp!==o.base){ over.delete(id); return; }   // 5분이 지났거나 서버가 그 뒤에 바뀐 줄을 줌 → 서버 것
          if(s && s._pending) return;   // 이 화면이 아직 올리는 중인 것이 더 새것
          if(o.m.t==='del') map.delete(id); else map.set(id, s ? {...s, ...o.m.item, updated:s.updated} : o.m.item); });
        gone.forEach(id=>map.delete(id));
        return [...map.values()]; },
    }; })(),
});
// ===== 시험용 모드 (이 컴퓨터 localhost 에서만 · 2026-11-25: 테스트 사이트에서도 켜게 했다가 가짜 예약이 진짜 DB 로 새어 같은 날 되돌림) — 주소 끝에 ?mock=1 을 한 번 붙이면 그 브라우저에 기억 (끄기 ?mock=0) =====
//   js/devcf.js 가 서버 코드 cloudflare/worker.js 를 브라우저 안 SQLite 로 돌림 → 진짜 DB 에는 아무것도 가지 않음 (저장소 칸막이는 맨 위 SY_MOCK_ON)
(function(){ if(!SY_MOCK_ON) return;
  try{ const me=document.currentScript && document.currentScript.src; if(!me) return;
    document.write('<script src="'+me.replace(/common\.js.*$/, 'devcf.js')+'"><\/script>');
  }catch(_){} })();

// ===== 개발 중 기능 가리기 (2026-11-24) =====
// 배포 사이트(main = hyunbin5786.github.io/sayuwon-sales/)에서는 아래 화면을 열면 「아직 개발 중입니다」 · 테스트 사이트(…/sayuwon-sales/test/ · 다른 주소) · 이 컴퓨터(localhost)에서는 그대로
// 기능을 배포할 때 = 아래 DEV_PAGES 에서 그 줄을 지우면 끝 (메뉴의 「개발 중」 표시 · 첫 화면 공통 업무 알림도 같이 풀림)
// 이 컴퓨터에서 배포 사이트처럼 보기: 주소 끝에 ?asprod=1
const SY_DEV = (function(){
  const DEV_PAGES = {
    'stock.html':'재고관리',   // 2026-12-29 고객 응대 매뉴얼(manual.html)은 뺌 = 배포 사이트에서도 보임 (운영팀 「매뉴얼은 test 에서만 보이는데 메인에서도 보이게」) · 2026-12-19 밤 고객 단체예약 신청(apply.html) · 안내서 · 서약서(gdoc.html)는 뺌 = 배포 사이트에서 고객이 열 수 있음 (운영팀 「고객에게 링크를 보내려면 풀어줘」)   // 2026-12-11 카페 메뉴(cafe.html)는 뺌 = 배포 사이트에서도 보임 · 2026-12-09 홍보 보조(press.html · pressart.html)는 뺌 = 배포 사이트에서도 보임
  };
  const host=location.hostname, path=location.pathname;
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(host) || /\.localhost$/.test(host);
  const isTest = /^\/sayuwon-sales\/test(\/|$)/.test(path) || /[?&]test=1\b/.test(location.search);
  const isProd = /[?&]asprod=1\b/.test(location.search) || (host==='hyunbin5786.github.io' && /^\/sayuwon-sales(\/|$)/.test(path) && !isTest) || /^(sayuwon-api|go)\./.test(host);   // 배포 서버의 짧은 링크(/a · /g · /p)도 배포 사이트처럼
  const page = path.split('/').pop() || 'index.html';
  const devPage = p => Object.prototype.hasOwnProperty.call(DEV_PAGES, String(p||'').replace(/^.*\//,'').replace(/[?#].*$/,''));
  const off = p => isProd && devPage(p);
  const tag = p => !isProd && devPage(p);   // 메뉴 이름표 「test에만 보임」: 테스트 사이트 · 이 컴퓨터에서만 (배포 사이트엔 이름표 없음 · 2026-11-25)
  function block(){
    const name=DEV_PAGES[page]||'이 기능';
    const d=document.createElement('div'); d.id='syDevBlock';
    d.setAttribute('style','position:fixed;inset:0;z-index:99999;background:var(--bg);display:flex;align-items:center;justify-content:center;padding:20px;font-family:"Noto Sans KR",system-ui,sans-serif');
    d.innerHTML='<div style="background:var(--white);border:1px solid var(--line);border-radius:var(--r-16);padding:32px 28px;max-width:440px;width:100%;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.08)">'
      +'<div style="font-size:42px;line-height:1">🛠️</div><h1 style="font:600 var(--fs-22) \'Noto Serif KR\',serif;color:var(--pine);margin:14px 0 8px">아직 개발 중입니다</h1>'
      +'<p style="margin:0 0 20px;color:var(--gray-30);line-height:1.7;font-size:var(--fs-14-5)">「'+SY.esc(name)+'」은(는) 지금 만들고 확인하는 중인 기능입니다.<br>준비가 끝나면 이 메뉴에서 바로 쓸 수 있습니다.</p>'
      +'<a href="./" style="display:inline-block;background:var(--pine);color:var(--white);text-decoration:none;border-radius:var(--r-9);padding:10px 22px;font-weight:700;font-size:var(--fs-14)">첫 화면으로</a></div>';
    document.body.appendChild(d); document.documentElement.style.overflow='hidden';
  }
  if(off(page)){ if(document.body) block(); else document.addEventListener('DOMContentLoaded', block); }
  if(isTest && (!isLocal || /[?&]test=1\b/.test(location.search))){   // 테스트 사이트 표시 (배포 사이트와 헷갈리지 않게 · 2026-11-24: 화면 가장자리 빨간 테두리 + 왼쪽 아래 이름표 + 탭 제목 앞 [테스트])
    const t=()=>{ if(document.getElementById('syTestFrame')) return;
      const f=document.createElement('div'); f.id='syTestFrame'; f.setAttribute('aria-hidden','true');
      f.setAttribute('style','position:fixed;inset:0;z-index:99998;border:5px solid var(--red-47);pointer-events:none;box-sizing:border-box');
      const top=document.createElement('div'); top.textContent='테스트 사이트 · 배포 사이트 아님';
      top.setAttribute('style','position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:99999;background:var(--red-47);color:var(--white);font:700 var(--fs-12-5) "Noto Sans KR",sans-serif;padding:3px 14px 5px;border-radius:0 0 10px 10px;pointer-events:none;letter-spacing:.02em;white-space:nowrap');
      const b=document.createElement('div'); b.textContent='테스트 사이트 · '+(SY_DB_NAME==='배포 DB' ? 'DB = 배포 (아직 분리 전)' : SY_DB_NAME);   // 어느 DB 를 쓰는지 (2026-11-25)
      b.setAttribute('style','position:fixed;left:12px;bottom:12px;z-index:99999;background:var(--red-47);color:var(--white);font:700 var(--fs-12) "Noto Sans KR",sans-serif;padding:4px 10px;border-radius:var(--r-pill);pointer-events:none');
      document.body.append(f, b); document.title='[테스트] '+document.title; };   // 위 가운데 이름표(top)는 머리 줄 버튼을 가려서 안 붙임
    if(document.body) t(); else document.addEventListener('DOMContentLoaded', t);
  }
  return Object.freeze({isProd, isTest, isLocal, off, tag, DEV_PAGES});
})();

// ▣ js/common/05-team-admlog-skel.js — 팀 · 메뉴별 팀 권한(SY_TEAM) · 관리자 접속 확인 · 기록(SY_ADMLOG) · 스켈레톤 모양 · 팝업이 뜨면 뒤 화면 스크롤 잠금 · 직접 넣은 업무의 날짜 규칙(SY_TASK)
// ===== 팀 · 메뉴별 팀 권한 (2026-12-04 운영팀 「메뉴별로 팀별 권한 · 그 팀에 속한 사람만 이 보드를 볼 수 있도록 · 메뉴 설정에서」 · 「한 사람이 2개의 팀에 소속 · 멤버관리에서」) =====
//  팀 자료 = 공유 기록 설정 줄 teamdb {teams:[{id, name, lead}], of:{이름:첫 팀 id}, ofs:{이름:[팀 id …]}} — ofs 는 두 팀 이상일 때만 · of 는 예전 화면이 읽는 첫 팀 그대로
//   ofs 의 첫 팀이 of 와 다르면(예전 화면이 한 팀으로 고침) of 만 읽음 · 지운 팀은 읽지 않음 — 읽기 SY_TEAM.of(h, 이름) · 쓰기 SY_TEAM.set(h, 이름, [팀 id])
//  메뉴 권한 = 메뉴 설정(menudb · js/menu.js) cfg[메뉴 열쇠].t = [팀 id] — 비었거나 지운 팀만 남으면 모두에게 · 로그인한 사람에게만 해당(로그인 안 한 사람은 「로그인 없이」 칸 그대로)
//   ☰ 메뉴에서 빠지고(js/menu.js vis) · 주소로 열면 막힘 상자(syTeamBlock) · 팝업 안(나의 할일 · 품목관리 창)은 막지 않음 · 서버 자료는 막지 않음(화면만)
//   늘 보이는 것(EXEMPT): 첫 화면 · 멤버관리 · 품목관리 · 메뉴 설정 · 나의 할일 — 아무도 고치지 못하게 되는 일이 없게
//  내 팀 = 이 브라우저 사본 sy_my_teams {name, ids, teams} — 공유 기록 사본(IndexedDB)에서 바로 읽고 서버에서 받으면 다시 맞춤 · 바뀌면 document 에 'sy-teams'
const SY_TEAM = (function(){
  const ID='teamdb', KEY='sy_my_teams', EXEMPT={'index.html':1, './#members':1, './#catalog':1, 'menucfg':1, 'my':1};
  const okId = id => /^t[a-z0-9]{2,12}$/.test(String(id||''));
  const list = h => (h && Array.isArray(h.teams)) ? h.teams.filter(t=>t && okId(t.id) && String(t.name||'').trim()) : [];
  const of = (h, name) => { const V=new Set(list(h).map(t=>t.id)), one=((h && h.of)||{})[name]||'', many=((h && h.ofs)||{})[name];
    const L = Array.isArray(many) && many.length && many[0]===one ? many : (one ? [one] : []);
    return [...new Set(L)].filter(id=>V.has(id)); };
  const set = (h, name, ids) => { h.of=h.of||{}; h.ofs=(h.ofs && typeof h.ofs==='object') ? h.ofs : {}; const L=[...new Set((ids||[]).filter(okId))];
    if(!L.length){ delete h.of[name]; delete h.ofs[name]; } else { h.of[name]=L[0]; if(L.length>1) h.ofs[name]=L; else delete h.ofs[name]; }
    if(!Object.keys(h.ofs).length) delete h.ofs; return h; };
  const pageKey = () => { const p=location.pathname, f=p.replace(/.*\//,'')||'index.html';   // 지금 화면의 메뉴 열쇠 (js/menu.js G 의 key 와 같은 글자)
    if(/\/document\//.test(p)) return f==='index.html' ? 'document/' : 'document/'+f;
    if(f==='group.html'){ const q=new URLSearchParams(location.search); return q.get('my') ? 'my' : q.get('book') ? 'book' : 'group.html'; }
    return f; };
  let C=SY.readJSON(KEY, null);   // {name, ids:[내 팀 id], teams:[{id, name}]}
  const known = () => { const u=SY.user(); return !!(u && C && C.name===u.name); };
  //  관리자 (2026-12-08 운영팀 「영업담당자가 아니어서 막히는 것 · 그 팀이 아니라서 볼 수 없는 것이 다 없이 모든 것을 볼 수 있는 계정」): 멤버관리 「직책」 칸의 셋째 값 — teamdb 의 admins {이름:1}
  //   로그인한 사람이 관리자인가 = SY_TEAM.admin() (막는 곳은 모두 이 함수 하나만 봄 · 코드에 이름 · 번호를 적지 않음) · 어떤 사람이 관리자인가 isAdmin(h, 이름) · 쓰기 setAdmin(h, 이름, true|false)
  //   풀리는 것: 메뉴의 볼 수 있는 팀(ok · 주소로 열기) · 단체 예약의 영업 담당 잠금 · 사고 담당자 잠금 · 근무일정표 근태 관리자 — 풀리지 않는 것: 로그인 확인 · 「고치는 중」 · 덜 만든 화면(DEV_PAGES) · 삭제 사유 · 수정 기록(그 사람 이름으로 남음)
  //   화면에서 가리는 방식이다(서버는 로그인만 확인) · 내 팀과 같이 이 브라우저에 기억(sy_my_teams 의 adm)해 화면을 열자마자 맞음
  //   팀 자료를 아직 못 받았으면 이 브라우저가 지난번에 받은 관리자 이름(sy_admins)으로 — 과업 담당에서 관리자 계정을 뺄 때(SY.noAdm · SY.whoList) 화면을 열자마자 맞게 (2026-12-16)
  const isAdmin = (h, name) => { h=h||TH; if(!h){ const A=SY.readJSON('sy_admins', null); return !!(name && A && typeof A==='object' && A[name]); } return !!(name && h.admins && typeof h.admins==='object' && h.admins[name]); };
  //  공용 관리자 계정(admin)인가 = 직책 「관리자」 + 이름이 admin (SY.admAcct · 2026-12-22) — 개인 관리자(그 밖의 관리자)는 아님: 접속 확인 · 나의 할일 없음 · 담당 후보에서 빼기 · 출근 안 셈은 이것만 봄 · 권한은 admin() · isAdmin 그대로
  const isAcct = (h, name) => !!name && SY.admAcct(name) && isAdmin(h, String(name).trim());
  const setAdmin = (h, name, on) => { h.admins=(h.admins && typeof h.admins==='object' && !Array.isArray(h.admins)) ? h.admins : {};
    if(on) h.admins[name]=1; else delete h.admins[name]; if(!Object.keys(h.admins).length) delete h.admins; return h; };
  const admin = () => known() && !!C.adm;
  const lead = () => known() && !!C.lead;   // 내가 어느 팀의 팀장인가 (이 브라우저에 기억 · 2026-12-19)
  const menuCfg = () => SY.readJSON('sy_menu_cfg', {}) || {};
  //  그 메뉴를 볼 수 있는 팀 [{id, name}] (빈 배열 = 모두) — 지운 팀은 뺌
  const need = key => { const c=menuCfg()[key], T=(c && Array.isArray(c.t)) ? c.t.filter(okId) : []; if(!T.length) return [];
    const all=(C && Array.isArray(C.teams)) ? C.teams : null; return all ? T.map(id=>all.find(t=>t.id===id)).filter(Boolean) : T.map(id=>({id, name:''})); };
  //  볼 수 있나 — 내 팀을 아직 모르면 보임(메뉴가 잘못 빠지지 않게 · 알게 되면 다시 그림)
  const ok = key => { if(EXEMPT[key] || !SY.user() || admin()) return true; const T=need(key); if(!T.length || !known()) return true; return T.some(t=>C.ids.includes(t.id)); };
  const fromHist = h => { const u=SY.user(); if(!u) return; const n={name:u.name, ids:of(h, u.name), teams:list(h).map(t=>({id:t.id, name:t.name}))}; if(isAdmin(h, u.acct||u.name)) n.adm=1; if(isLead(h, u.name)) n.lead=1;   /* 팀장인가도 기억 — 어느 화면에서나 개인업무 보기 단추를 팀장 · 관리자에게만 (2026-12-19) */   // 내 팀 = 그 사람의 팀 · 관리자인가 = 로그인한 계정(관리자 계정으로 들어와 본인을 확인한 사람도 권한은 관리자 · 2026-12-15)
    if(JSON.stringify(n)===JSON.stringify(C)) return; C=n; SY.writeJSON(KEY, n); document.dispatchEvent(new Event('sy-teams')); };
  let TH=null;   // 팀 자료(teamdb 의 수정 기록 칸) — 담당 후보를 팀으로 좁힐 때(pool)
  const fromItems = items => { if(!Array.isArray(items)) return; const it=items.find(x=>x && x.id===ID && !x.deleted); let h=null; try{ h=JSON.parse((it && it.history)||'null'); }catch(_){}
    if(it && JSON.stringify(h)!==JSON.stringify(TH)){ TH=h; SY.writeJSON('sy_admins', (h && h.admins && typeof h.admins==='object') ? h.admins : {}); document.querySelectorAll('.whopick[data-wteam],.whopick[data-wmine]').forEach(b=>SY.whoTeam(b)); document.dispatchEvent(new Event('sy-teamdata')); }   // 이미 그린 담당 단추도 새 팀 자료로 · 고르기 칸을 그리는 화면은 sy-teamdata 를 받아 다시 그림
    fromHist(h); };
  //  그 메뉴의 담당 후보 = 볼 수 있는 팀에 속한 멤버만 (2026-12-04 · SY.whoBtn team) — 팀이 안 정해졌거나(모두) 정한 팀이 모두 지워졌거나 팀 자료를 아직 모르면 names 그대로
  const pool = (names, key) => { const N=SY.names(names), T=need(key||pageKey()).map(t=>t.id); if(!T.length || !TH) return N;
    const V=new Set(list(TH).map(t=>t.id)), TT=T.filter(id=>V.has(id)); if(!TT.length) return N;
    return N.filter(n=>of(TH, n).some(id=>TT.includes(id))); };
  //  내 팀 멤버만 (2026-12-05 · SY.whoBtn 기본 · SY.teamPick) — 나와 같은 팀(여럿이면 그 팀들)에 속한 멤버 · 나는 늘 · 내 팀이 없거나 팀 자료를 아직 모르면 names 그대로
  const mine = names => { const N=SY.names(names), u=SY.user(); if(!u || !TH) return N; const M=of(TH, u.name); if(!M.length) return N;
    return N.filter(n=>n===u.name || of(TH, n).some(id=>M.includes(id))); };
  //  팀장 · 팀원 (2026-12-05 운영팀 「팀장인지 팀원인지 선택 · 기본은 팀원」 · 멤버관리 표의 「직책」 칸): 사람마다 하나 — teamdb 의 leads {이름:1} (없으면 팀원) · 설정 창에서 팀마다 정한 팀장(teams[].lead)도 팀장으로 읽음
  //   읽기 SY_TEAM.isLead(h, 이름) (h 없으면 이 화면이 받은 팀 자료) · 쓰기 SY_TEAM.setLead(h, 이름, true|false) — 팀원으로 바꾸면 teams[].lead 에서도 뺌 · 권한 · 알림은 달라지지 않음(표시만)
  const isLead = (h, name) => { h=h||TH; return !!(h && name && ((h.leads && h.leads[name]) || list(h).some(t=>t.lead===name))); };
  const setLead = (h, name, on) => { h.leads=(h.leads && typeof h.leads==='object' && !Array.isArray(h.leads)) ? h.leads : {};
    if(on) h.leads[name]=1; else { delete h.leads[name]; (Array.isArray(h.teams) ? h.teams : []).forEach(t=>{ if(t && t.lead===name) delete t.lead; }); }
    if(!Object.keys(h.leads).length) delete h.leads; return h; };
  //  주소로 직접 연 화면 막기
  const check = () => { if(window.parent!==window || !document.body) return; const key=pageKey(), b=document.getElementById('syTeamBlock');
    if(ok(key)){ if(b){ b.remove(); document.documentElement.style.overflow=''; } return; } if(b) return;
    const names=need(key).map(t=>t.name).filter(Boolean);
    const d=document.createElement('div'); d.id='syTeamBlock';
    d.setAttribute('style','position:fixed;inset:0;z-index:99999;background:var(--bg);display:flex;align-items:center;justify-content:center;padding:20px;font-family:var(--sans)');
    d.innerHTML='<div style="background:var(--white);border:1px solid var(--line);border-radius:var(--r-16);padding:32px 28px;max-width:440px;width:100%;text-align:center;box-shadow:var(--shadow-3)">'
      +'<h1 style="font:600 var(--fs-22) var(--serif);color:var(--pine);margin:0 0 8px">볼 수 없는 화면입니다</h1>'
      +'<p style="margin:0 0 20px;color:var(--gray-30);line-height:1.7;font-size:var(--fs-14-5)">'+(names.length ? names.map(n=>'「'+SY.esc(n)+'」').join(' · ')+' 소속만 볼 수 있습니다.' : '정해진 팀 소속만 볼 수 있습니다.')+'</p>'
      +'<a href="'+(/\/document\//.test(location.pathname) ? '../' : './')+'" class="btn primary">첫 화면으로</a></div>';
    document.body.appendChild(d); document.documentElement.style.overflow='hidden'; };
  if(SY.user()){
    SY.listCached().then(fromItems).catch(()=>{});
    setTimeout(()=>{ SY.list().then(j=>fromItems(j && j.items)).catch(()=>{}); }, 600);   // 서버에서 받아 다시 맞춤 (다른 화면 코드가 이미 받고 있으면 같은 요청을 씀)
    try{ SY.live.on(m=>{ if(m && m.t==='put' && m.item && m.item.id===ID) fromItems([m.item]); }); }catch(_){}
    document.addEventListener('sy-teams', check); document.addEventListener('sy-menucfg', check);
    document.addEventListener('sy-menucfg', ()=>document.querySelectorAll('.whopick[data-wteam]').forEach(b=>SY.whoTeam(b)));   // 메뉴의 볼 수 있는 팀이 바뀌면 담당 단추도
    if(document.body) check(); else document.addEventListener('DOMContentLoaded', check);
  }
  //  관리자 계정(admin)에서는 「나의 할일」 이 없다 (2026-12-16 운영팀 「admin 으로 로그인한 사람은 자신이 말한 내용을 간략하게 처리하고 다시 자신의 본 계정으로 돌아가야 하니까」)
  //   noMy() = 로그인한 계정이 관리자 계정인가(본인을 확인한 사람이 있어도 · 팀 자료를 아직 못 받았으면 이 브라우저가 기억한 관리자 이름 sy_admins 로)
  //   → <html class="sy-nomy"> : 머리줄 · ☰ 메뉴의 나의 할일 단추 · 과업 수 · 나의 할일 창 · 첫 화면 「오늘까지」 칸을 숨김(css/menu.css · css/portal.css) · 나의 할일 창 열기 · 과업 알림 창은 js 가 막음(js/menu.js · SY_ALERT.show · js/group/14-task-sim.js · 15-lock-popups.js)
  const noMy = () => { const a=SY.acct(); return !!a && isAcct(null, a); };   // 공용 관리자 계정만 (개인 관리자는 나의 할일이 있음 · 2026-12-22)
  const nomyPaint = () => { try{ document.documentElement.classList.toggle('sy-nomy', noMy()); }catch(_){} };
  nomyPaint(); document.addEventListener('sy-teams', nomyPaint); document.addEventListener('sy-teamdata', nomyPaint);
  window.addEventListener('storage', e=>{ if(!e.key || e.key===KEY || e.key==='sy_user' || e.key==='sy_admins') nomyPaint(); });
  return Object.freeze({ID, EXEMPT, list, of, set, isLead, setLead, isAdmin, isAcct, setAdmin, admin, lead, noMy, pageKey, need, ok, known, check, pool, mine, take:fromItems});   // take([teamdb 줄]) = 이 창에서 방금 저장한 팀 자료로 내 팀을 바로 맞춤
})();

// ===== 남의 과업 조정 (2026-12-19 운영팀 「관리자가 각 개인으로 로그인하지 않아도 그 사람의 과업을 모두 조정 · 지정된 사람을 바꿀 수도」) =====
//  조정할 수 있는 사람 = 관리자(SY_TEAM.admin · 모든 팀 + 팀 없음) · 팀장(SY_TEAM.isLead — 자기 팀만: 내가 속한 팀 또는 내가 팀장으로 정해진 팀)
//  SY_MGR.teams(h) = 볼 수 있는 팀 [{id, name}] (관리자는 맨 끝에 팀 없음 id '') · SY_MGR.can(h, 이름) = 그 사람의 과업을 조정할 수 있나(나 자신은 늘)
//  h = 팀 자료(teamdb 의 수정 기록 칸) · 쓰는 곳: 첫 화면 「개인업무」 창(js/portal/06-team-work.js) · 그 사람의 나의 할일(group.html?my=1&as=이름 · js/group/02-state-form.js savedOwner)
//  화면에서 가리는 방식이다(다른 화면처럼 서버는 로그인만 확인 — 공통 업무 배정 · 고객 요청 사안 담당처럼 남의 과업을 만드는 길이 이미 여럿이라 서버에서 막지 않음)
const SY_MGR = Object.freeze({
  on: () => !!SY.user() && (SY_TEAM.admin() || SY_TEAM.lead()),   // 개인업무(팀원 과업) 단추를 보일까 — 관리자 · 팀장 (2026-12-19 · 첫 화면 「개인업무」 · ☰ 메뉴 맨 위 「개인 업무 보기」)
  teams: h => { const me=(SY.user()||{}).name||''; if(!me || !h) return []; const T=SY_TEAM.list(h);
    if(SY_TEAM.admin()) return [...T.map(t=>({id:t.id, name:t.name})), {id:'', name:'팀 없음'}];
    if(!SY_TEAM.isLead(h, me)) return [];
    const M=SY_TEAM.of(h, me); return T.filter(t=>M.includes(t.id) || t.lead===me).map(t=>({id:t.id, name:t.name})); },
  can: (h, name) => { const me=(SY.user()||{}).name||''; name=String(name||'').trim(); if(!me || !name) return false; if(name===me) return true; if(SY_TEAM.admin()) return true;
    const T=SY_MGR.teams(h).map(t=>t.id); if(!T.length) return false; return SY_TEAM.of(h, name).some(id=>T.includes(id)); }
});

// ===== 관리자 접속 확인 · 관리자 접속 기록 (2026-12-08 운영팀 「관리자로 로그인하면 팝업으로 실제 로그인한 사람의 이름 · 연락처 · 이유를 적게 · 이것을 볼 수 있는 메뉴도」) =====
//  관리자(SY_TEAM.admin)로 로그인하면 어느 화면에서든 확인 창이 뜸 — 실제 쓰는 사람의 이름 · 연락처 · 관리자로 접속한 이유를 적어야 닫힘(× · Esc 없음 · 뒤 화면은 못 누름 · 「로그아웃」은 됨)
//  로그인 한 번에 한 번: 적은 것을 이 브라우저에 「이름|로그인 시각」(sy_adm_ok)으로 기억 — 다시 로그인하면(sy_user 의 at 이 바뀜) 다시 물음
//  저장 = calls 설정 줄 admlogYYYYMM (달마다 한 줄 · 통화 구분 「관리자접속」 · 수정 기록 칸 {log:[{at, acct 관리자 계정 이름, name, phone, why}]}) — 줄이지 않고 쌓기만 함 · 서버 코드는 그대로
//  보기 = 기타 설정 › 관리자 접속 기록 (adminlog.html · js/adminlog.js) — 읽기 SY_ADMLOG.rows(items) (최근 것부터)
//  화면에서 받는 방식이다(서버는 로그인만 확인) · 고친 기록 자체는 그 화면의 수정 기록에 관리자 계정 이름으로 남고, 누가 그 계정을 썼는지는 이 기록의 시각으로 찾음
const SY_ADMLOG = (function(){
  const KEY='sy_adm_ok', TYPE='관리자접속', isRow = x => !!x && /^admlog\d{6}$/.test(String(x.id||'')) && !x.deleted;
  const rows = items => (items||[]).filter(isRow).flatMap(x=>{ try{ const h=JSON.parse(x.history||'null'); return (h && Array.isArray(h.log)) ? h.log : []; }catch(_){ return []; } }).filter(e=>e && e.at).sort((a,b)=>String(b.at).localeCompare(String(a.at)));
  const stamp = () => { const u=SY.acctUser()||{}; return (u.name||'')+'|'+(u.at||''); };   // 관리자 계정 이름 · 로그인 시각 (본인 확인 뒤 SY.user() 는 그 사람이라 계정으로)
  const done = () => SY.readJSON(KEY, '')===stamp();
  async function add(e){ const now=new Date(), id='admlog'+now.getFullYear()+String(now.getMonth()+1).padStart(2,'0'), iso=now.toISOString(), me=SY.acct();
    const j=await SY.list(), L=(SY.live && SY.live.apply) ? SY.live.apply(j.items||[]) : (j.items||[]), it=L.find(x=>x.id===id && !x.deleted);
    let h=null; try{ h=JSON.parse((it && it.history)||'null'); }catch(_){} h=(h && Array.isArray(h.log)) ? h : {log:[]};
    h.log.push({at:iso, acct:me, ...e});
    const item={...(it||{}), id, callType:TYPE, saved:(it && it.saved)||iso, takenBy:(it && it.takenBy)||me, owner:'', summary:`관리자 접속 기록 ${id.slice(6,10)}-${id.slice(10)} · ${h.log.length}건`, history:JSON.stringify(h)};
    delete item.date; delete item.org;
    await SY.call({action:'put', item}); try{ if(SY.live && SY.live.post) SY.live.post({t:'put', item}); }catch(_){} }
  const FLD='width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:var(--r-7);padding:0 10px;height:var(--field-h);font:400 var(--fs-14) var(--sans);color:var(--ink);background:var(--white)';
  const LAB='display:flex;flex-direction:column;gap:4px;margin:0 0 12px;font:400 var(--fs-12-5) var(--sans);color:var(--muted);text-align:left';
  const close = () => { const d=document.getElementById('syAdmAsk'); if(!d) return; d.remove(); document.documentElement.style.overflow=''; [...document.body.children].forEach(c=>{ if(c.dataset && c.dataset.syAdmInert){ c.inert=false; delete c.dataset.syAdmInert; } }); };
  function show(){ if(document.getElementById('syAdmAsk') || !document.body) return;
    const d=document.createElement('div'); d.id='syAdmAsk';
    d.setAttribute('style','position:fixed;inset:0;z-index:99998;background:var(--overlay);display:flex;align-items:center;justify-content:center;padding:16px;font-family:var(--sans)');
    d.innerHTML='<form role="dialog" aria-modal="true" aria-labelledby="syAdmT" style="background:var(--card);border:1px solid var(--line);border-radius:var(--r-12);padding:22px 22px 18px;max-width:420px;width:100%;box-sizing:border-box;box-shadow:var(--shadow-5);max-height:100%;overflow:auto">'
      +'<h2 id="syAdmT" style="font:600 var(--fs-18) var(--serif);color:var(--ink);margin:0 0 16px">관리자 접속 확인</h2>'
      +`<label style="${LAB}">이름 *<input id="syAdmName" style="${FLD}" maxlength="30" autocomplete="off" data-ime="ko"></label>`
      +`<label style="${LAB}">연락처 *<input id="syAdmPhone" type="tel" data-tel style="${FLD}" maxlength="20" inputmode="tel" placeholder="010-0000-0000" autocomplete="off"></label>`
      +`<label style="${LAB}">사유 *<textarea id="syAdmWhy" style="${FLD};height:84px;padding:8px 10px;line-height:1.5;resize:vertical" maxlength="500"></textarea></label>`
      +'<p id="syAdmErr" role="alert" style="margin:0 0 10px;min-height:1.4em;font-size:var(--fs-13);color:var(--alert);text-align:left"></p>'
      +'<div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="btn" id="syAdmOut">로그아웃</button><button type="submit" class="btn primary" id="syAdmOk">확인</button></div></form>';
    [...document.body.children].forEach(c=>{ if(!c.inert && c.id!=='toast'){ c.inert=true; c.dataset.syAdmInert='1'; } });   // 뒤 화면은 누르지도 · 키보드로 가지도 못함
    document.body.appendChild(d); document.documentElement.style.overflow='hidden';
    const g=id=>d.querySelector('#'+id), err=g('syAdmErr'); d.addEventListener('input', ()=>{ err.textContent=''; });
    g('syAdmOut').onclick=()=>{ ['sy_user','sayuwon_owner','sy_sender','sy_dash_cache','sy_mv_cache'].forEach(k=>{ try{ localStorage.removeItem(k); }catch(_){} }); location.href=(/\/document\//.test(location.pathname) ? '../' : './'); };
    //  Enter (2026-12-19 운영팀 「사유에서 enter 한 번이면 바로 확인 · 성명 · 전화번호에서는 다음 입력란으로」): 이름 → 연락처 → 사유 칸으로 옮겨 감 · 사유 칸에서는 「확인」 · 사유 칸 줄바꿈은 Shift+Enter
    //   한글을 치는 중(조합 중)의 Enter 도 한 번이면 됨 — 조합이 끝난 뒤(compositionend · 마지막 글자까지 들어간 값으로) 같은 일을 함 · 그 Enter 로 브라우저가 더하는 줄바꿈 · 보내는 제출은 받지 않음 · 두 번 눌러도 한 번만 저장
    const form=d.querySelector('form'); let imeAt=0, lbUntil=0, pend=null, mine=false, busy=false;
    const NEXT={syAdmName:'syAdmPhone', syAdmPhone:'syAdmWhy'};
    const act = t => { if(!t || !t.isConnected) return; const n=NEXT[t.id]; if(n){ const x=g(n); x.focus(); try{ const L=x.value.length; x.setSelectionRange(L, L); }catch(_){} return; }
      if(t.id==='syAdmWhy'){ mine=true; try{ form.requestSubmit(); } finally{ mine=false; } } };
    form.addEventListener('keydown', e=>{ if(e.key!=='Enter') return; const t=e.target;
      if(t.tagName==='BUTTON') return;
      if(e.shiftKey && t.tagName==='TEXTAREA') return;
      if(e.isComposing){ imeAt=Date.now(); pend=t; return; }   // 조합을 끝내는 Enter — 막지 않고(입력기가 글자를 마무리) compositionend 에서 함
      e.preventDefault(); if(!e.repeat) act(t); });   // 조합이 먼저 끝나고 오는 Enter(keyCode 229 · 사파리)도 여기서
    form.addEventListener('compositionend', ()=>{ if(!pend) return; const t=pend; pend=null; lbUntil=Date.now()+150; setTimeout(()=>act(t), 0); });
    form.addEventListener('beforeinput', e=>{ if(Date.now()<lbUntil && /^insert(LineBreak|Paragraph)$/.test(e.inputType)) e.preventDefault(); });
    form.addEventListener('submit', async e=>{ e.preventDefault();
      if(busy || (!mine && Date.now()-imeAt<300)) return;   // 조합 중 Enter 로 브라우저가 보낸 제출은 받지 않음(그 일은 act 가 함)
      busy=true; try{ await send(); } finally{ busy=false; } });
    const send = async () => {
      const name=g('syAdmName').value.trim(), pv=g('syAdmPhone').value.trim(), phone=SY.telBlank(pv) ? '' : SY.fmtPhone(pv), why=g('syAdmWhy').value.trim();   // 사유는 글로 꼭 적음 (2026-12-11 운영팀 「드롭다운을 없애고 바로 텍스트 박스에 사유를 · 필수」 — 같은 날 넣었던 사유 고르기는 뺌)
      if(!name){ err.textContent='이름을 적어 주세요.'; g('syAdmName').focus(); return; }
      if(SY.digits(phone).length<9){ err.textContent='연락처를 적어 주세요.'; g('syAdmPhone').focus(); return; }
      if(!why){ err.textContent='사유를 적어 주세요.'; g('syAdmWhy').focus(); return; }
      const ok=g('syAdmOk'); ok.disabled=true; err.textContent='';
      //  적은 이름 · 연락처가 멤버관리에 지금 있는 멤버의 것인지 서버가 확인 (2026-12-11 운영팀 · 서버 login 동작 그대로 — 빠진 멤버 · 없는 사람 · 번호가 다르면 통과 못 함 · 틀린 횟수 막기도 로그인과 같음)
      //   틀렸을 때 글은 한 가지(이름이 없는지 번호가 틀린지 가려 알리지 않음) · 관리자 계정 자신의 이름으로는 통과 못 함(실제 쓰는 사람을 적는 칸)
      let j=null; try{ j=await SY.callRaw({action:'login', name, id:phone, emp:phone}); }catch(_){ j=null; }
      if(!j || (!j.ok && j.error!=='too_many')){ err.textContent='확인하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.'; ok.disabled=false; return; }
      if(!j.ok){ err.textContent='틀린 입력이 여러 번 이어져 잠시 막혔습니다. 15분쯤 뒤에 다시 해 주세요.'; ok.disabled=false; return; }
      if(!j.member || j.empty || SY_TEAM.isAcct(null, name)){ err.textContent='멤버관리에 등록된 본인의 이름 · 연락처와 맞지 않습니다.'; ok.disabled=false; g('syAdmPhone').focus(); return; }
      try{ await add({name, phone, why}); SY.writeJSON(KEY, stamp()); SY.writeJSON('sy_adm_as', {k:stamp(), name}); close(); location.reload(); }   // 이 로그인 동안 「누가」 = 확인한 그 사람 (SY.user · 2026-12-15) — 이미 그린 화면(이름 · 새 예약의 담당 등)도 그 사람으로 다시 그림
      catch(ex){ err.textContent = ex && ex.code==='bad_key' ? '로그인이 맞지 않습니다. 로그아웃한 뒤 다시 로그인해 주세요.' : '저장하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.'; ok.disabled=false; } };
    setTimeout(()=>{ try{ g('syAdmName').focus(); }catch(_){} }, 0); }
  //  확인은 했지만 그 사람이 기억되지 않은 로그인(2026-12-15 전에 확인한 브라우저 등 · SY.user().acct 없음)도 다시 물음 — 그대로 두면 관리자 계정 이름이 담당 · 과업 담당 · 받은 사람으로 들어감 (2026-12-16 운영팀 「admin 은 추후과업의 담당자가 될 수 없어」)
  const check = () => { if(window.parent!==window) return; const u=SY.user(); if(u && SY_TEAM.admin() && SY_TEAM.isAcct(null, SY.acct()) && (!done() || !u.acct)) show(); else close(); };   // 공용 관리자 계정(admin)만 — 개인 관리자는 묻지 않음 (2026-12-22)
  if(SY.user()){ document.addEventListener('sy-teams', check); document.addEventListener('sy-teamdata', check); window.addEventListener('storage', e=>{ if(!e.key || e.key===KEY || e.key==='sy_user') check(); });   // 다른 탭에서 적었으면 이 탭의 창도 닫힘
    if(document.body) check(); else document.addEventListener('DOMContentLoaded', check); }
  // ---------- 관리자 계정이 고친 것 (2026-12-08 운영팀 「행을 누르면 이 계정으로 로그인해서 무엇을 수정했는지 자세하게」) ----------
  //  관리자로 로그인한 동안 서버에 보낸 저장 요청(읽기 · 「고치는 중」 표시 말고 전부)을 한 줄씩 — SY.call · SY.callRaw · SY.quote.post 가 성공한 뒤 note(body) 를 부름
  //  한 줄 = {k, at, acct 관리자 계정, act 서버 동작, id, type 통화 구분, sum 그 기록의 요약, what 그 저장에서 새로 한 일들(SEP 로 이음 · v:2 · 예전 줄은 v 없음 = 수정 기록의 마지막 줄 통째), page 화면 이름}
  //  먼저 이 브라우저(sy_adm_q)에 쌓고 1.2초 뒤 한꺼번에 calls 설정 줄 admeditYYYYMM {edits:[…]} 에 더함 — 못 보낸 것은 다음 저장 · 다음 화면을 열 때 다시(k 로 겹침을 거름)
  //  접속 기록 한 줄에 딸린 것 = 같은 계정 · 그 접속 시각부터 그 계정의 다음 접속 전까지 (js/adminlog.js)
  const QK='sy_adm_q', EID=/^adm(log|edit)\d{6}$/, READ=/^(login|list|wait|deleted|lock|members|memberDir|memberDuty|weather|export|quoteGet|pressNews|pressNewsScan|syncAdmin|mirror|import)$|(List|Get)$/;
  const isEdit = x => !!x && /^admedit\d{6}$/.test(String(x.id||'')) && !x.deleted;
  const edits = items => (items||[]).filter(isEdit).flatMap(x=>{ try{ const h=JSON.parse(x.history||'null'); return (h && Array.isArray(h.edits)) ? h.edits : []; }catch(_){ return []; } }).filter(e=>e && e.at).sort((a,b)=>String(a.at).localeCompare(String(b.at)));
  //  한 일 하나 = 한 줄 · 그 저장에서 새로 한 일만 (2026-12-11 운영팀 「내용이 누적 · 무엇을 했는지 한 행씩 · 행이 길어도 다 작성」)
  //   예전: 그 기록의 수정 기록에서 내 마지막 줄을 통째로 옮김 → 단체 화면은 한 번 연 동안의 바뀜을 한 줄(s 세션 · ch 흐름)에 이어 적으므로 저장할 때마다 앞의 것까지 다시 적혔고, 바뀐 것이 없는 저장은 지난 줄을 또 옮겼음
  //   지금: ① 이 화면을 연 뒤(T0) 내가 적은 줄 가운데 아직 안 옮긴 것만(SEEN) ② 단체의 이어 적는 줄은 지난번에 옮긴 흐름(ROW)과 견주어 새로 바뀐 칸만 — 칸 하나가 한 줄 · 메모는 앞 글 → 새 글까지
  //   what = 줄들을 SEP 로 이은 글(v:2) — 표는 js/adminlog.js 가 SEP 로 나눠 한 줄씩 · 단체 예약의 수정 기록(08-history-save.js)은 건드리지 않음(읽기만 · 칸 글은 그 화면의 chText 를 빌림)
  const SEP='\n\u001e', T0=Date.now()-2000, SEEN={}, ROW={};
  const chLine = (k, a, b) => { let s=''; try{ if(typeof chText==='function') s=String(chText(k, [a, b])||''); }catch(_){}
    if(!s) s = !a ? `${k} ${b} 입력` : !b ? `${k} ${a} 지움` : `${k} ${a} → ${b}`;
    if(/^(tmemo|tnote):/.test(k)) s+=`: ${a||'(빈칸)'} → ${b||'(빈칸)'}`;
    else if(k==='note') s+= (b.length>a.length && b.startsWith(a)) ? `: ${b.slice(a.length).trim()}` : `: ${a||'(빈칸)'} → ${b||'(빈칸)'}`;
    else if(k==='erpList' || /^tfile:/.test(k)) s+=`: ${b||'(없음)'}`;
    return s; };
  function fresh(it, me){ let h=null; try{ h=JSON.parse(it.history); }catch(_){ return null; } if(!h || typeof h!=='object') return null;
    const id=String(it.id||''), tm = x => String(x.t||x.at||''), out=[], seen=SEEN[id]||(SEEN[id]=new Set());
    const all=[...(Array.isArray(h) ? h : []), ...(Array.isArray(h.h) ? h.h : []), ...(Array.isArray(h.log) ? h.log : [])].filter(x=>x && x.by===me && x.what && Date.parse(tm(x))>=T0).sort((x,y)=>tm(x).localeCompare(tm(y)));
    const isS = x => !!(x.s && x.ch && typeof x.ch==='object'), S=all.filter(isS);
    all.forEach(x=>{ if(isS(x)) return; const g=tm(x)+'|'+x.what; if(seen.has(g)) return; seen.add(g); out.push(String(x.what)); });
    if(S.length){ const R=S[S.length-1], p=ROW[id];
      if(!(p && p.t===tm(R))){ const base=(p && p.o && p.s===R.s) ? p.ch : {};
        Object.entries(R.ch).forEach(([k,c])=>{ if(!Array.isArray(c) || !c.length) return; const q=Array.isArray(base[k]) && base[k].length ? base[k] : null, a=String((q ? q[q.length-1] : c[0])||''), b=String(c[c.length-1]||'');
          if(q ? (q.length===c.length && a===b) : c.length<2) return; out.push(chLine(k, a, b)); });
        let cp={}; try{ cp=JSON.parse(JSON.stringify(R.ch)); }catch(_){} ROW[id]={t:tm(R), o:!!R.o, s:R.s, ch:cp}; } }
    return {lines:out, hist:Array.isArray(h) || Array.isArray(h.h)}; }
  let qBusy=false, qTm=0; const soon = () => { clearTimeout(qTm); qTm=setTimeout(flush, 1200); };
  function note(b){ const a=b && b.action, u=SY.user(); if(!a || READ.test(a) || !u || !SY_TEAM.admin() || !SY_TEAM.isAcct(null, SY.acct())) return;   // 공용 관리자 계정이 고친 것만 (개인 관리자는 수정 기록에 자기 이름 · 2026-12-22)
    const it=(b.item && typeof b.item==='object') ? b.item : {}; if(EID.test(String(it.id||''))) return;
    let what=''; if(it.history){ const f=fresh(it, u.name); if(f) what = f.lines.length ? f.lines.join(SEP) : (f.hist && a==='put' && typeof chText==='function' ? '바뀐 내용 없음' : ''); }
    const page=(((document.querySelector('.sys-crumb')||{}).textContent||'').trim() || (/(^|\/)(index\.html)?$/.test(location.pathname) ? '첫 화면' : document.title||'')).slice(0,40);
    const e={k:SY.newId ? SY.newId() : String(Date.now())+Math.random().toString(36).slice(2,8), at:new Date().toISOString(), acct:u.acct||u.name, act:a, id:String(it.id||b.id||'').slice(0,80), type:String(it.callType||'').slice(0,30), sum:String(it.summary||it.title||it.name||'').slice(0,120), what:what.slice(0,30000), v:2, page};
    if(a==='memberAdd' && Array.isArray(b.list)) e.sum=b.list.map(m=>(m && m.name)||'').filter(Boolean).join(' · ').slice(0,120);
    const Q=SY.readJSON(QK, []); SY.writeJSON(QK, [...(Array.isArray(Q) ? Q : []), e].slice(-500)); soon(); }
  async function flush(){ if(qBusy || !SY.user()) return; const Q=SY.readJSON(QK, []); if(!Array.isArray(Q) || !Q.length) return; qBusy=true; let ok=false;
    try{ const j=await SY.list(), L=(SY.live && SY.live.apply) ? SY.live.apply(j.items||[]) : (j.items||[]), by={}, me=(SY.user()||{}).name||'';
      let C=[]; if(Q.some(e=>e.id && !e.sum)){ try{ C=(await SY.listCached())||[]; }catch(_){ C=[]; } }   // 삭제한 기록은 목록에서 빠지므로 이 브라우저 사본 · 앞서 쌓인 줄에서 이름을 찾음
      Q.forEach(e=>{ const d=new Date(e.at), id='admedit'+d.getFullYear()+String(d.getMonth()+1).padStart(2,'0'); (by[id]=by[id]||[]).push(e); });
      for(const id of Object.keys(by)){ const it=L.find(x=>x.id===id && !x.deleted); let h=null; try{ h=JSON.parse((it && it.history)||'null'); }catch(_){} h=(h && Array.isArray(h.edits)) ? h : {edits:[]};
        const have=new Set(h.edits.slice(-600).map(e=>e.k)); let n=0;
        by[id].forEach(e=>{ if(have.has(e.k)) return; if(e.id && (!e.sum || !e.type)){ const x=L.find(x=>x.id===e.id) || C.find(x=>x.id===e.id) || [...h.edits].reverse().map(p=>({callType:p.type, summary:p.sum, id:p.id})).find(p=>p.id===e.id && p.summary); if(x){ e.type=e.type||String(x.callType||'').slice(0,30); e.sum=e.sum||String(x.summary||'').slice(0,120); } } h.edits.push(e); n++; });
        if(!n) continue; const iso=new Date().toISOString();
        const item={...(it||{}), id, callType:TYPE, saved:(it && it.saved)||iso, takenBy:(it && it.takenBy)||me, owner:'', summary:`관리자 수정 기록 ${id.slice(7,11)}-${id.slice(11)} · ${h.edits.length}건`, history:JSON.stringify(h)}; delete item.date; delete item.org;
        await SY.call({action:'put', item}); try{ if(SY.live && SY.live.post) SY.live.post({t:'put', item}); }catch(_){} }
      const sent=new Set(Q.map(e=>e.k)), now=SY.readJSON(QK, []); SY.writeJSON(QK, (Array.isArray(now) ? now : []).filter(e=>!sent.has(e.k))); ok=true; }
    catch(_){} finally{ qBusy=false; if(ok){ const r=SY.readJSON(QK, []); if(Array.isArray(r) && r.length) soon(); } } }
  if(SY.user() && window.parent===window){ const go=()=>{ const r=SY.readJSON(QK, []); if(Array.isArray(r) && r.length) soon(); }; if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', go); else go(); }
  // ---------- 옛 기록의 관리자 계정 이름 → 그때 그 계정을 쓴 사람 (2026-12-16 운영팀 「관여한 사람에서 admin 이 나오면 안 되지 · admin 로그인한 사람이 나오게」) ----------
  //  2026-12-16 전(개인고객 화면) 저장된 기록에는 「누가」 가 관리자 계정 이름으로 남은 것이 있음 — 저장된 이름은 고치지 않고 보일 때만 바꿈
  //  하루에 한 번 로그인(2026-12-11 부터)이라 그날 관리자 계정으로 한 일은 그날 관리자 접속 확인을 한 사람 가운데 누군가가 한 것
  //   → 그 일의 날(그날 0시) ~ 그 일의 시각 사이에 그 계정으로 확인한 사람이 딱 한 명이면 그 사람 · 둘 이상이거나 없거나 12-11 전이면 '' (관리자 계정 이름 그대로 보임)
  //  읽는 자료 = 관리자 접속 기록(admlogYYYYMM)의 {at, acct, name} 만 — 이 브라우저에 sy_admlog_who 로 사본(연락처 · 사유는 담지 않음)
  const WK='sy_admlog_who', DAILY='2026-12-11';
  let WHO=(()=>{ const v=SY.readJSON(WK, []); return Array.isArray(v) ? v : []; })();
  function feed(items){ const add=rows(items).filter(e=>e.acct && e.name).map(e=>({at:String(e.at), acct:String(e.acct), name:String(e.name)})); if(!add.length) return;
    const k=e=>e.at+'|'+e.acct, have=new Set(WHO.map(k)), nw=add.filter(e=>!have.has(k(e))); if(!nw.length) return;
    WHO=[...WHO, ...nw].sort((a,b)=>a.at.localeCompare(b.at)).slice(-3000); SY.writeJSON(WK, WHO); try{ document.dispatchEvent(new Event('sy-admlog')); }catch(_){} }
  const dayStart = t => { const d=new Date(t); if(isNaN(d)) return ''; d.setHours(0,0,0,0); return d.toISOString(); };
  //  real(관리자 계정 이름, 처음 시각, 끝 시각) — 처음 시각이 속한 날 0시 ~ 끝 시각 사이에 확인한 사람이 한 명이면 그 이름
  function real(acct, from, to){ acct=String(acct||'').trim(); const F=String(from||''), T=String(to||from||''); if(!acct || !F || F.slice(0,10)<DAILY) return '';
    const s=dayStart(F); if(!s) return ''; const N=[...new Set(WHO.filter(e=>e.acct===acct && e.at>=s && e.at<=T).map(e=>e.name))]; return N.length===1 ? N[0] : ''; }
  if(SY.user() && window.parent===window){ SY.listCached().then(feed).catch(()=>{}); setTimeout(()=>{ SY.list().then(j=>feed(j && j.items)).catch(()=>{}); }, 700);
    try{ SY.live.on(m=>{ if(m && m.t==='put' && m.item && isRow(m.item)) feed([m.item]); }); }catch(_){} }
  return Object.freeze({rows, isRow, done, check, note, edits, isEdit, flush, feed, real});
})();

// ===== 스켈레톤 모양 (2026-11-27 · SY.skel 이 만드는 것) — 모든 화면이 이 파일을 읽으므로 여기서 직접 넣음 =====
//  색은 화면 바탕(#f6f4ee) · 선(#dfdace) 사이의 회색 · 크기는 em (글자 크기 조절을 따라감) · 0.18초 뒤에야 보임(금방 끝나는 요청에서 번쩍이지 않게) · 움직임 줄이기 설정이면 반짝임을 멈춤 · 인쇄 · 이미지 저장 자리에는 안 나옴
(function(){
  const st=document.createElement('style'); st.id='sySkelCss';
  st.textContent='@keyframes sySkelIn{from{opacity:0}to{opacity:1}}@keyframes sySkelMove{from{background-position:100% 0}to{background-position:0 0}}'
    +'.sy-skel{display:block;position:relative;grid-column:1/-1;opacity:0;animation:sySkelIn .2s ease .18s forwards;pointer-events:none;user-select:none;text-align:left}'
    +'.sy-skel-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}'
    +'.sy-skel-b{display:block;height:.85em;max-width:100%;border-radius:.4em;background:var(--yellow-91a) linear-gradient(90deg,var(--yellow-91a) 0,var(--yellow-91a) 40%,var(--bg) 50%,var(--yellow-91a) 60%,var(--yellow-91a) 100%) 0 0/300% 100% no-repeat;animation:sySkelMove 1.6s linear infinite}'
    +'.sy-skel-b.lg{height:1.1em}.sy-skel-b.sm{height:.7em}'
    +'.sy-skel-row{display:flex;flex-direction:column;justify-content:center;gap:.5em;padding:.75em .2em;border-bottom:1px solid var(--gray-92);box-sizing:border-box}.sy-skel-row:last-child{border-bottom:0}'
    +'.sy-skel-cards{display:grid;gap:.7em}.sy-skel-card{display:flex;flex-direction:column;justify-content:center;gap:.6em;padding:1em;border:1px solid var(--yellow-91a);border-radius:var(--r-10);background:var(--white);box-sizing:border-box}'
    +'.sy-skel-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.sy-skel-cell{display:flex;flex-direction:column;gap:.4em;min-height:4.2em;padding:.4em;border:1px solid var(--gray-92);border-radius:var(--r-6);background:var(--white);box-sizing:border-box}'
    +'.sy-skel-text{display:flex;flex-direction:column;gap:.75em;padding:.4em 0}'
    +'.sy-skel-sz{display:block;height:0;overflow:hidden;visibility:hidden}'
    +'tr.sy-skel-tr{pointer-events:none}tr.sy-skel-tr td{padding-top:.8em;padding-bottom:.8em}tr.sy-skel-tr .sy-skel-b{opacity:0;animation:sySkelIn .2s ease .18s forwards,sySkelMove 1.6s linear infinite}'
    +'@media (prefers-reduced-motion:reduce){.sy-skel-b{animation:none}.sy-skel{animation:none;opacity:1}tr.sy-skel-tr .sy-skel-b{animation:none;opacity:1}}'
    +'@media print{.sy-skel,tr.sy-skel-tr{display:none!important}}'
    +'.sheet .sy-skel,.sheet tr.sy-skel-tr,#shot .sy-skel,#shot tr.sy-skel-tr,#stShot .sy-skel,#stShot tr.sy-skel-tr,#stPrev .sy-skel,#stPrev tr.sy-skel-tr{display:none!important}';
  document.head.appendChild(st);
})();

// 팝업이 떠 있으면 뒤 화면은 스크롤 안 됨 (2026-11-24 · 모든 화면) — 팝업 안은 그대로 스크롤
//  팝업 = 화면 전체를 덮는 것들 (.modal · .pmodal · .mypop · 매뉴얼 · 사진 크게 보기 · 메뉴 등). 옆 패널(.peek) · 작은 시간 고르기(.tp-pop)는 뺌
(function(){
  const SEL='.modal,.pmodal,.mypop,.mn-modal,.cm-modal,.bk-imgview,.m-zoom,.man-zoom,.ph-view,.man-wrap,.smenu,.dg-wrap';
  const st=document.createElement('style');
  st.textContent='html.sy-noscroll{overflow:hidden!important;scrollbar-gutter:stable}html.sy-noscroll body{overscroll-behavior:none}';   // 2026-12-02: body 에는 overflow:hidden 을 걸지 않음 — html · body 둘 다 걸면 body 가 따로 스크롤 틀이 되어, 화면을 내린 채 팝업(메뉴 등)을 열면 따라붙던 머리줄(position:sticky)이 문서 맨 위로 돌아가 사라졌음 · html 하나로 뒤 화면은 멈춤
  document.head.appendChild(st);
  // 예약 현황 공유(group.html?book=… · html.book-only)의 #bookModal 은 팝업이 아니라 화면 그 자체(position:static)라 뺌 — 이것 때문에 그 화면이 늘 잠겨 휴대폰에서 스크롤이 안 됐음 (2026-11-27)
  const page = el => el.id==='bookModal' && document.documentElement.classList.contains('book-only');
  const shown = el => !el.hidden && !page(el) && el.getClientRects().length>0 && getComputedStyle(el).visibility!=='hidden';
  let t0=0;
  const check = () => { t0=0; const on=[...document.querySelectorAll(SEL)].some(shown); document.documentElement.classList.toggle('sy-noscroll', on); };
  const q = () => { if(!t0) t0=setTimeout(check, 0); };   // requestAnimationFrame 은 창이 뒤에 있으면 안 돌아서 setTimeout
  const start = () => { new MutationObserver(q).observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['hidden','class','style','open']}); q(); };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

// ===== 직접 넣은 업무(기타 개인 업무)의 날짜 규칙 (2026-11-26 · js/opslib.js 에서 옮김 — 개인고객 화면의 과업 알림도 같은 규칙을 쓰게) =====
// d = {repeat:'none'|'later'|'daily'|'weekly'|'monthly', dows:[0..6], dom:1..31 (31 = 말일까지), start, due, stop, done:{날짜:{at,by}}}
const SY_TASK = (function(){
  const ymd = x => `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;
  // 이 업무가 그 날짜(YYYY-MM-DD)에 해야 하는 날인지
  const occurs = (d, day) => {
    if(d.stop && day > d.stop) return false;
    if(d.repeat==='none' || !d.repeat) return day===(d.due||d.start);
    if(d.start && day < d.start) return false;
    const t=new Date(day+'T00:00');
    if(d.repeat==='daily') return true;
    if(d.repeat==='weekly') return (d.dows||[]).includes(t.getDay());
    if(d.repeat==='monthly'){ const last=new Date(t.getFullYear(), t.getMonth()+1, 0).getDate(), want=Math.min(+d.dom||1, last); return t.getDate()===want; }
    return false; };
  // 아직 안 한 날짜들: 오늘 할 것 + 지난 것 (반복 업무는 최근 7일까지만, 한 번 하는 업무는 마감이 지났으면 계속)
  const pending = (d, today=ymd(new Date())) => { const done=d.done||{}, out=[];
    if(d.repeat==='none' || !d.repeat){ const due=d.due||d.start||today; if(!done[due] && due<=today) out.push(due); return out; }
    for(let i=7;i>=0;i--){ const x=new Date(today+'T00:00'); x.setDate(x.getDate()-i); const day=ymd(x); if(occurs(d, day) && !done[day]) out.push(day); }
    return out; };
  // 그 날짜의 세부 과업 체크 {sid:1} (2026-12-19 운영팀 「마감일이 바뀌면 세부과업 완료도가 다음날로 안 넘어간다」)
  //  세부 체크는 날짜 열쇠로 저장된다(subDone:{날짜:{sid:1}}) — 반복 업무는 회차마다 새로 시작하지만, 반복 없음 · 마감 없음 업무는 한 번 하는 일이라
  //  마감일이 바뀌어도(직접 바꿈 · 다시 열어 오늘로 · 마감 없음 → 날짜) 같은 체크여야 함 → 그 날짜 열쇠가 아직 없으면 저장된 열쇠 중 가장 늦은 날짜의 것을 읽음
  //  (예전 날짜 열쇠는 지우지 않고 그대로 · 이미 날짜가 바뀌어 풀려 보이던 것도 다시 보임)
  const subsOf = (d, day) => { const sd=(d && d.subDone)||{};
    if(sd[day] || (d && d.repeat && d.repeat!=='none' && d.repeat!=='later')) return sd[day]||{};
    const ks=Object.keys(sd).filter(k=>sd[k] && Object.keys(sd[k]).length).sort(); return ks.length ? sd[ks[ks.length-1]] : {}; };
  return Object.freeze({ occurs, pending, subsOf });
})();

// ▣ js/common/06-auto.js — 자동 알림 · 과업 목록 SY_AUTO (헌법 열여섯 — 사이트가 저절로 만드는 알림 · 과업 · 공통 업무 · 팝업을 이 목록 한 곳에)
// ===== 과업 알림 시각 (2026-11-25 · 나의 할일 설정에서 사람마다 · 시각 · 횟수) =====
//  분 단위 목록(480 = 오전 8시) · 이 컴퓨터(sy_alert_times)에 두고, 단체 화면이 공유 기록(내 개인업무목록 줄의 alertTimes)과 맞춤
//  알림은 캘린더 새 창처럼 따로 뜨는 창(group.html?alert=1 · 창 이름 sy_alert)으로.
//  2026-11-26: 브라우저는 「누르지도 않았는데 뜨는 새 창」을 막는다(팝업 허용을 해 둔 브라우저만 됨) → 막히면 그 시각 뒤 화면을 처음 누를 때 연다
//  (누를 때 여는 창은 캘린더 ↗ 버튼처럼 팝업 허용 없이 열린다). 그래도 안 열리면 그 화면 안 팝업(fallback)으로.
//  한 시각에 한 번: 본 시각을 이 브라우저(sayuwon_task_slot)에 적어 두어 다른 화면 · 다른 탭으로 옮겨도 다시 뜨지 않는다.
// ===== 자동 알림 · 과업 목록 SY_AUTO (2026-12-04 운영팀 「알림 설정을 하나로 모아 · 하나의 api 로 여러 곳에」 · 헌법 열여섯) =====
//  사이트가 저절로 만드는 알림 · 과업 · 공통 업무 · 팝업을 이 목록 한 곳에 적는다. 아래 곳들이 모두 이 목록을 읽는다 — 고칠 때는 이 줄 하나만:
//   ① 첫 화면 머리줄 「알림」 단추(매뉴얼 왼쪽) → 모아보기 창 SY_AUTO.open() — 구분별 · 말풍선 · 「자세히 보기」(그림 SY_AUTO.wf) · 「설정 열기」
//   ② 각 화면의 알림 관리 · 추후과업 관리 창의 제목 옆 구분 이름표 — SY.setWin(창, {alerts:'id'}) 또는 SY_AUTO.tag(id)
//   ③ 첫 화면 공통 업무 「관리」의 기본 알림 목록(js/commonmgr.js CM_SYS = SY_AUTO.cmSys()) · 나의 할일 「구분」(SY_AUTO.listOf · ofTask)
//  구분은 셋: 운영 · 개인예약 · 단체예약 (나의 할일 구분 값: 운영 · @personal · @group · 「근태」는 2026-12-11 없앰 — 운영팀 「근무일정표를 수정하게 되어 해당 구분이 필요 없어졌어」) — 새 자동 과업을 만들 때 d.list = SY_AUTO.listOf('id')
//  한 줄 = {id, cat, name, kind(task 나의 할일 · common 첫 화면 공통 업무 · popup 저절로 뜨는 창), where(생기는 화면), when · due · who(짧은 말),
//           go:{label, href}(설정이 있는 곳 · href 끝 #sy-alerts = 그 화면 머리줄 종 아이콘 「알림」을 엶 · #sy-open=단추id = 그 단추를 누름), wf:{from, act, to, row}(그림), cm:{…}(공통 업무 관리의 기본 알림)}
const SY_AUTO = (function(){
  const CATS = ['운영', '개인예약', '단체예약'];
  const LIST_OF = {'운영':'운영', '개인예약':'@personal', '단체예약':'@group'};
  const CM = '첫 화면 공통 업무 › 관리', CMGO = 'index.html#sy-open=cmMgrBtn', TC = '단체고객 응대 › 추후과업 메시지 관리', TCGO = 'group.html#sy-open=tcfgBtn', MYSET = '나의 할일 › 설정';
  //  단체 추후 과업의 끝나는 조건 · 다시 열림 (2026-12-17 · js/group/09-tasks.js 에서 조사) · 예약상담 · 예약취소 단계에서도 생기는 과업(G_ONLY)
  const G_EA = {gvsend:['고객이 사전답사 신청서를 내면 · 직접 체크','체크를 풀었다 다시 켜도 (끝난 과업은 그대로)'], gasend:['고객이 신청서를 내면 · 직접 체크','체크를 풀었다 다시 켜도 (끝난 과업은 그대로)'], gdsend:['고객이 서약서에 서명하면 · 직접 체크','체크를 풀었다 다시 켜도 (끝난 과업은 그대로)'], gcall:['세부 과업 둘(예약내용 확인 후 전화 · 안내서와 서약서 메일로 송부)을 모두 체크 · 직접 체크','없음 (신청서를 다시 내도 새로 생기지 않음)'], gedit:['예약 내역을 고친 신청서대로 고치면 (바뀐 칸 · 품목이 모두 같아지면) · 직접 체크','고객이 신청서를 또 고쳐 내면 (메모가 새 바뀐 점으로)'], gerp:['전산 내역을 붙여 넣으면 (체크만으로는 안 끝남)','과업 체크를 풀면 (전산 등록 기록이 지워짐)'], wkcheck:['세부(미정 · 안 넣은 칸 · 현장 결제 확인)를 모두 체크 · 직접 체크','미정 · 안 넣은 칸이 새로 생기거나 현장 결제로 바뀌면'], erp:['전산 내역을 붙여 넣으면 (체크만으로는 안 끝남)','체크를 풀면'], erpcheck:['붙여 넣은 전산 내역의 총 금액 · 할인이 같으면 저절로','금액이 다시 달라지면'], erpfix:['예약 내용이 전산에 올린 때와 같아지면 · 체크','또 바뀌면 (마감 그날)'], erpkeep:['체크','전산 내역을 또 붙여 넣고 「예약 내용 그대로」를 또 고르면'], pplchk:['최근 전산 내역과 예약 내역이 같으면 저절로 · 체크','관람 인원이 또 바뀌면'], tour:['전산 내역을 붙여 넣어 확인하면 (체크만으로는 안 끝남)','고객이 사전답사 신청을 고쳐 다시 내면 (완료가 풀리고 메모가 새 내용 · 바뀐 점으로)'], mabang:['세부 넷 모두 체크 · 직접 체크','인원이 늘거나 줄면 (「마방측 보고」가 풀림 · 마감 그날) · 결제 미정 · 메뉴를 비우면'], coupon:['체크','매수 · 쿠폰 종류가 바뀌면 (마감 그날)'], progstaff:['담당 칸을 모두 채우면 저절로 (직접 체크 안 됨)','빈 담당 칸이 새로 생기면'], staffbrief:['담당자 줄(세부)을 모두 체크 · 직접 체크','새 담당자가 생기면 그 줄이 더해짐'], goodsprep:['체크','없음'], prep:['체크','담당을 바꾸면 새 사람에게 새로'], quote:['세부(생성 · 전송 · NAS) 모두 체크 · 출력하면 「생성」 저절로','금액이 바뀌면 (세부도 풀림 · 마감 그날 · 금액 연동)'], stmt:['세부(생성 · 전송 · NAS) 모두 체크 · 출력하면 「생성」 저절로','금액이 바뀌면 (세부도 풀림 · 마감 그날 · 금액 연동)'], tax:['체크','금액이 바뀌면 (과업 아래 「금액이 바뀌었습니다: 이전 → 새」 · 마감 그날 · 금액 연동)'], linksend:['「결제링크 전송」을 누르거나 체크','전송 기록을 지우면 · 금액이 바뀌면 (전송 기록도 지워짐 · 금액 연동)'], paycheck:['「입금 확인」 · 결제 확인 창 「입금 확인함」 · 체크','결제링크 전송을 풀면 · 금액이 바뀌면 (입금 기록도 지워짐 · 금액 연동)'], clergy:['세부(정보 요청 · 시트 기입) 모두 체크','없음'], memocheck:['안 읽은 메모가 없어지면 저절로 · 체크하면 모두 확인함','누가 또 고치면 (지운 뒤에도 · 마감 그날)'], remind:['체크 · 날짜를 지우거나 다른 단계로 되살리면 빠짐','리마인드 날짜를 새로 고르면 (마감 새 날짜)']};
  const G_ONLY = ['tour', 'clergy', 'memocheck', 'remind', 'gasend', 'gdsend', 'gvsend', 'gedit'];
  const L = [
    // ---------- 근태 ---------- (2026-12-09 운영팀 「퇴근찍기 없애기 · 알림과 관련된 것은 모두 삭제」: 퇴근 찍기 attout · 근무표 변경 attsch · 출근 찍기 attin · 퇴근 안 찍은 날 attmiss · 쉬는 날 출근 확인 attoff 다섯 줄을 뺌 · 2026-12-10 「휴가 근태 과업은 없애줘」: 휴가 · 근태 과업 lvt 도 뺌)
    //   2026-12-11 「근태」 구분을 없애며 하나 남았던 다음 달 근무표 만들기(work)도 뺌 — 공통 업무 · 근무일정표 알림 창 · 담당 한눈에 모두 이 목록을 읽어 함께 빠짐 · 이미 배정된 과업은 js/opslib.js opsTaskOff 가 가림
    // ---------- 운영 ----------
    {id:'dstatus', end:'그날 누가 엑셀을 넣으면 (담당 과업도 저절로 끝) · 공통 업무에서 체크', again:'다음 날 새로', cat:'운영', kind:'common', name:'예약 현황 공유 (매일 아침)', where:'예약 현황 공유', when:'담당이 없으면 08:30 까지 아무도 안 했을 때 공통 업무 · 담당이 있으면 공통 업무 대신 담당의 나의 할일 「운영」(08:30 시각 알림)', due:'그날', who:'담당 나의 할일 · 담당이 없으면 모두', go:{label:'예약 현황 공유 › 알림', href:'status.html#sy-alerts'}, wf:{from:'예약 현황 공유', act:'08:30 · 엑셀 아직', to:'common', row:'예약 현황 공유'},
      cm:{title:'예약 현황 공유', text:'', when:'매일 아침 · 공통 업무에 띄울 시각(처음 08:30)까지 아무도 안 했으면 (그 화면에서 엑셀을 넣으면 빠짐 · 시각 · 담당은 예약 현황 공유 화면 머리줄 「알림」에서도 고침)', href:'status.html', noText:1}},
    {id:'dnaver', end:'엑셀을 넣거나 텍스트 정리 · 「네이버 예약 없음」 · 공통 업무에서 체크', again:'다음 날 새로 · 「네이버 예약 없음」을 되돌리면 다시', cat:'운영', kind:'common', name:'네이버 → 사유원 전산 이관 (매일 아침)', where:'네이버 이관', when:'담당이 없으면 08:30 까지 아무도 안 했을 때 공통 업무 · 담당이 있으면 공통 업무 대신 담당의 나의 할일 「운영」(08:30 시각 알림)', due:'그날', who:'담당 나의 할일 · 담당이 없으면 모두', go:{label:'네이버 이관 › 알림', href:'naver.html#sy-alerts'}, wf:{from:'네이버 이관', act:'08:30 · 이관 아직', to:'common', row:'네이버 이관'},
      cm:{title:'네이버 → 사유원 전산 이관', text:'', when:'매일 아침 · 공통 업무에 띄울 시각(처음 08:30)까지 아무도 안 했으면 (그 화면에서 엑셀을 넣거나 텍스트를 정리하거나 「네이버 예약 없음」을 누르면 빠짐 · 시각 · 담당은 네이버 이관 화면 머리줄 「알림」에서도 고침)', href:'naver.html', noText:1}},
    {id:'dprep', end:'그날 방문자내역 엑셀을 넣으면 · 공통 업무에서 체크', again:'다음 날 새로', cat:'운영', kind:'common', name:'다음날 고객 응대 준비 (매일 오후)', where:'다음날 준비', when:'담당이 없으면 16:00 까지 아무도 방문자내역 엑셀을 안 넣었을 때 공통 업무 · 담당이 있으면 공통 업무 대신 담당의 나의 할일 「운영」(16:00 시각 알림)', due:'그날', who:'담당 나의 할일 · 담당이 없으면 모두', go:{label:'다음날 준비 › 알림', href:'prep.html#sy-alerts'}, wf:{from:'다음날 준비', act:'16:00 · 엑셀 아직', to:'common', row:'다음날 고객 응대 준비'},
      cm:{title:'다음날 고객 응대 준비', text:'', when:'매일 오후 · 공통 업무에 띄울 시각(처음 16:00)까지 아무도 안 했으면 (그 화면에서 방문자내역 엑셀을 넣으면 빠짐 · 시각 · 담당은 다음날 준비 화면 머리줄 「담당」 · 「알림」에서도 고침)', href:'prep.html', noText:1}},
    // 마감 시각 팝업(id 'ddue')은 2026-12-17 목록에서 뺌 — 그 창은 2026-12-04 에 없앴음(js/dailyguard.js) · 목록에만 남아 있었음
    {id:'ddup', end:'「메뉴로」 또는 「무시하고 시작하기」를 누르면 닫힘', again:'그 화면을 열 때마다 (오늘 다른 사람이 한 기록이 있으면)', cat:'운영', kind:'popup', name:'오늘 이미 한 작업', where:'예약 현황 공유 · 네이버 이관', when:'오늘 다른 사람이 이미 한 작업을 또 하려 하면', due:'그 화면을 열 때', who:'여는 사람', go:{label:'예약 현황 공유 · 네이버 이관 › 알림', href:'status.html#sy-alerts'}, wf:{from:'네이버 이관', act:'오늘 이미 함', to:'popup', row:'오늘 이미 한 작업입니다'}},
    {id:'quote', end:'요청이 「접수」에서 다른 상태로 바뀌면 · 공통 업무에서 체크', again:'없음', cat:'운영', kind:'common', name:'고객 견적 요청', where:'고객 견적 요청', when:'고객이 견적을 요청하고 아직 「접수」인 동안 · 견적서 담당이 있으면 공통 업무 대신 담당의 개인 업무', due:'요청한 날', who:'견적서 담당의 개인 업무 · 담당이 없으면 모두(공통 업무)', go:{label:CM, href:CMGO}, wf:{from:'고객 휴대폰', act:'견적 요청 보냄', to:'common', row:'고객 견적 요청 · ○○님'},
      cm:{title:'고객 견적 요청', text:'견적서 · 거래명세서 발급', when:'고객이 견적을 요청하고 아직 「접수」인 동안 (생성일 = 요청한 날)', href:'document/'}},
    {id:'noowner', end:'그 예약에서 과업을 끝내거나 담당을 정하면 (체크로 없앨 수 없음)', again:'담당이 다시 비거나 멤버에서 빠지면', cat:'운영', kind:'common', name:'담당 없는 예약 과업', where:'단체 · 개인고객 · 개인 업무', when:'단체 · 개인 예약의 과업 중 담당이 정해지지 않았거나 관리자 계정인 것 · 담당이 멤버관리에서 없어진 사람인 과업(남이 맡긴 업무 · 자동 알림으로 생긴 업무 — 단체 예약은 영업 담당이 없어지면 첫 화면 「단체 고객 응대」에 「담당 없음」)', due:'그 과업의 마감', who:'모두', go:{label:CM, href:CMGO}, wf:{from:'단체 예약', act:'과업 담당 없음', to:'common', row:'담당 없는 예약 과업'},
      cm:{title:'담당 없는 예약 과업', text:'', when:'단체 · 개인 예약의 과업 중 담당이 정해지지 않은 것', noText:1}},
    {id:'stock', end:'두 곳을 모두 세어 다음 조사일이 바뀌면 · 체크', again:'다음 조사일이 되면 다시', cat:'운영', kind:'common', name:'정기 재고조사', where:'재고관리', when:'재고관리의 다음 조사일이 되면', due:'다음 조사일', who:'모두 · 「관리」에서 담당을 정하면 그 사람 나의 할일', go:{label:CM, href:CMGO}, wf:{from:'재고관리', act:'다음 조사일', to:'common', row:'정기 재고조사'},
      cm:{title:'정기 재고조사', text:'붕정 · 차방을 세어 재고관리에 기록', when:'재고관리의 다음 조사일이 되면 (두 곳 모두 세면 다음 주기로)', href:'stock.html'}},
    {id:'promo', end:'프로모션 화면 「확인」 · 폐지 · 다음 해 연장 · 만료 7일이 지나면 · 체크', again:'2달 전을 끝내도 1달 전이 되면 새로', cat:'운영', kind:'common', name:'기업 프로모션 만료', where:'기업 프로모션', when:'할인 표의 기간 끝 몇 달 전 (처음 2달 · 1달 전)', due:'만료 n달 전', who:'모두 · 담당이 있으면 그 사람 나의 할일', go:{label:'기업 프로모션 › 알림', href:'promo.html#sy-alerts'}, wf:{from:'기업 프로모션', act:'만료 2달 전', to:'common', row:'기업 프로모션 만료 · ○○'},
      cm:{title:'기업 프로모션', text:'', when:'기업 프로모션 할인 표의 기간 끝(만료) 몇 달 전', months:'2, 1', href:'promo.html', noText:1}},
    {id:'agency', end:'그 기간 집계 기록을 넣으면 · 체크', again:'다음 기간이 끝나면 새로', cat:'운영', kind:'common', name:'협업 여행사 집계기록 넣기', where:'협업 여행사', when:'집계 기간(반기 · 분기)이 끝났는데 그 기간 기록이 없으면', due:'다음 기간 첫날', who:'모두 · 「관리」에서 담당을 정하면 그 사람 나의 할일', go:{label:CM, href:CMGO}, wf:{from:'협업 여행사', act:'반기 끝 · 기록 없음', to:'common', row:'협업 여행사 집계기록 넣기'},
      cm:{title:'협업 여행사 집계기록 넣기', text:'방문기록 엑셀을 넣어 여행사별 집계', when:'집계 기간(반기 · 분기)이 끝났는데 그 기간 기록이 없으면', href:'agency.html'}},
    {id:'agyear', end:'체크 · 배정 · 다음 해 1월 31일이 지나면', again:'2달 전을 끝내도 1달 전이 되면 새 줄로', cat:'운영', kind:'common', name:'협업 여행사 점검 (협업 만료)', where:'협업 여행사', when:'협업 끝(12월 31일) 몇 달 전 · 여행사마다', due:'만료 n달 전', who:'모두 · 담당자가 있으면 그 사람 나의 할일', go:{label:'협업 여행사 › 알림', href:'agency.html#sy-alerts'}, wf:{from:'협업 여행사', act:'12/31 두 달 전', to:'common', row:'협업 여행사 점검 · ○○'},
      cm:{title:'협업 여행사 점검', text:'', when:'협업 끝(그 해 12월 31일) 몇 달 전 · 명단의 여행사마다 (담당자가 있으면 그 사람에게 · 공통 업무에서 배정하면 그 사람이 담당자로)', months:'2, 1', href:'agency.html', noText:1}},
    {id:'gapply', end:'그 예약에 영업 담당이 정해짐(줄을 처음 누르면 「영업 담당자를 누구로 할까요?」 · 줄의 담당 칸 · 단체 화면) — 그 뒤로는 「단체 고객 응대」 칸 · 고객 요청 사안에서 체크(완료) · 그 예약을 삭제', again:'없음', cat:'단체예약', kind:'common', name:'고객 단체예약 신청', where:'고객 단체예약 신청', when:'고객이 단체예약 신청서를 보내면 · 단체 예약(예약상담)이 저절로 만들어지고 영업 담당이 정해지기 전까지', due:'신청한 날', who:'모두 (첫 화면 「고객 요청사안」)', go:{label:CM, href:CMGO}, wf:{from:'고객 휴대폰 · PC', act:'단체예약 신청서 보냄', to:'common', row:'고객 단체예약 신청 · 단체명'},
      cm:{title:'단체예약 신청', text:'예약 상담을 열어 영업 담당 정하기', when:'고객이 단체예약 신청서를 보내 예약 상담이 만들어지면 (생성일 = 신청한 날 · 처음 누른 사람이 영업 담당을 고름 · 영업 담당이 정해지면 빠지고 「단체 고객 응대」 에서 관리 · 그 예약을 삭제하거나 체크해도 빠짐)', href:'group.html'}},
    {id:'lost', end:'반환 완료 · 미반환 종료로 바꾸거나 접수일 + 기한(기본 7일 · 고객 요청 사안 › 관리)이 지남(저절로 미반환 종료) · 삭제 · 체크', again:'기한 안에 상태를 「찾는 중」으로 되돌리면 다시 (체크로 없앤 것은 안 옴)', cat:'운영', kind:'common', name:'분실물 신고', where:'분실물', when:'분실물 신고가 접수되고 「찾는 중」인 동안', due:'접수한 날', who:'모두 · 「관리」에서 담당을 정하면 그 사람 나의 할일', go:{label:CM, href:CMGO}, wf:{from:'분실물', act:'분실 신고 접수', to:'common', row:'분실물 신고 · 우산'},
      cm:{title:'분실물 신고', text:'찾아보고 신고자에게 안내', when:'분실물 신고가 새로 접수되고 「찾는 중」인 동안 (생성일 = 접수일 · 분실물 찾기에서 「반환 완료」 · 「미반환 종료」로 바꾸거나 접수일 + 기한(아래 설정 · 기본 7일)이 지나거나 체크해 없애면 빠짐)', href:'lost.html'}},
    {id:'mailfwd', end:'누구든 한 사람이 고객 요청 사안에서 체크 · 포워딩 대상이 나의 할일에서 체크 · 메일 포워딩 화면의 그 메일에서 「처리 완료」 (한 사람만 하면 모두에게서 빠짐) · 보낸 사람이 그 메일을 삭제하거나 대상에서 뺌', again:'메일 포워딩 화면에서 「처리 완료 되돌리기」', cat:'운영', kind:'common', name:'메일 포워딩', where:'메일 포워딩', when:'직원이 메일 포워딩(메일 제목 · 본문)을 보내면 · 포워딩 대상 모두에게', due:'보낸 날', who:'모두 (첫 화면 「고객 요청사안」 · 담당 = 포워딩 대상 · 체크는 누구나) · 포워딩 대상의 나의 할일 › 운영', go:{label:'첫 화면 고객 요청 사안 › 관리', href:'index.html#sy-open=reqMgrBtn'}, wf:{from:'메일 포워딩', act:'메일을 직원에게 넘김', to:'common', row:'메일 포워딩 · 메일 제목'},
      cm:{title:'메일 포워딩', text:'', when:'직원이 메일 포워딩을 보내면 처리 전인 동안 모두의 고객 요청 사안에 (담당 = 포워딩 대상 · 체크는 누구나 · 생성일 = 보낸 날 · 한 사람이 체크하면 모두에게서 빠지고 보낸 사람 화면에 「처리 완료」 · 2026-12-23)', href:'mailfwd.html', noText:1}},
    {id:'acc', end:'그 사고를 열어 저장(담당 정해짐) · 처리 완료 · 삭제 · 체크', again:'담당이 다시 비면 다시', cat:'운영', kind:'common', name:'사고 접수 (담당자 없음)', where:'사고현황 접수', when:'로그인 없이(휴대폰) 사고가 접수되고 아직 담당자가 없는 동안', due:'접수한 날', who:'모두 · 「관리」에서 담당을 정하면 그 사람 나의 할일', go:{label:CM, href:CMGO}, wf:{from:'휴대폰 사고 접수', act:'담당자 없이 접수', to:'common', row:'사고 접수 · 장소'},
      cm:{title:'사고 접수', text:'담당자를 정해 사고 처리', when:'로그인 없이(휴대폰) 사고가 접수되고 아직 담당자가 없는 동안 (생성일 = 접수일 · 사고현황 접수에서 그 사고를 열어 저장하면(담당자가 정해짐) · 처리 완료 · 삭제 · 체크해 없애면 빠짐)', href:'accident.html'}},
    {id:'acctask', end:'체크 · 사고를 처리 완료 · 삭제하면 남은 과업 모두 끝', again:'같은 일이 또 생기면 새 과업 (안 끝낸 같은 과업이 없을 때)', cat:'운영', kind:'task', name:'사고 추후과업', where:'사고현황 접수', when:'담당자로 지정되면 · 담당자가 아닌 사람이 메모를 남기면 (처음 규칙 둘 · 접수 · 단계 바뀜은 추후과업 관리에서 더하면)', due:'규칙의 마감 (며칠 뒤)', who:'그 사고의 담당자', go:{label:'사고현황 접수 › 추후과업 관리', href:'accident.html#sy-open=accTcfgBtn'}, wf:{from:'사고현황 접수', act:'담당자 지정', to:'task', row:'담당자로 지정됨 · 내용 확인', src:'사고'}},
    {id:'renttask', end:'체크 (세부 과제 모두) · 고객이 그 문서를 내면 「보내기」 과업은 저절로 · 그 체크를 풀거나 결제 방식을 바꾸면 안 끝난 과업은 빠짐', again:'체크를 풀었다 다시 켜면 (끝난 과업은 그대로)', cat:'운영', kind:'task', name:'대관 추후 과업 (신청서 · 안내서 · 서약서 · 사전답사 보내기 · 견적서 · 거래명세서 발급 · 세금계산서 발행 · 결제링크 전송 · 입금 확인)', where:'대관고객 응대', when:'대관 예약에서 문서 허브 · 견적서 · 거래명세서를 체크하면 바로 · 결제 방식을 세금계산서 · 결제링크로 저장하면', due:'그날 (입금 확인은 결제링크를 보낸 다음 날)', who:'추후과업 관리에서 고른 담당 · 없으면 영업 담당', go:{label:'대관고객 응대 › 추후과업 관리', href:'rentcs.html#sy-open=tcfgBtn'}, wf:{from:'대관고객 응대', act:'문서 허브 체크', to:'task', row:'대관 신청서 보내기'}},   // 2026-12-27 · 과업마다 이름 · 켜기 · 담당 · 세부 과제 · 문구는 그 창(js/rentcs.js TC_ID)
    {id:'cancel', end:'처리 완료 · 삭제 (고객 요청 사안의 체크 = 처리 완료로 바꿈 · 담당의 할일 끝냄으로는 빠지지 않음)', again:'처리 전으로 되돌리면 다시', cat:'운영', kind:'common', name:'예약 취소 요청 (담당자 없음)', where:'예약 취소 요청', when:'예약 취소 요청을 담당자 없이 보냈으면', due:'보낸 날', who:'모두', go:{label:CM, href:CMGO}, wf:{from:'예약 취소 요청', act:'담당자 없이 보냄', to:'common', row:'예약 취소 요청 · 이름'},
      cm:{title:'예약 취소 요청', text:'담당자를 정해 취소 처리', when:'예약 취소 요청을 담당자 없이 보냈거나 · 고른 담당자가 멤버에서 빠진 사람이면 (생성일 = 보낸 날 · 첫 화면 고객 요청 사안에 처리 완료할 때까지 늘 남음 — 체크하면 처리 완료로 바꿈 · 담당자를 골라 보낸 요청은 그 사람의 나의 할일에도 뜨고 처리 완료하면 함께 빠짐)', href:'cancel.html'}},
    {id:'cxtask', end:'체크 · 요청을 처리 완료하면 · 담당에서 빼면 빠짐 (할일을 체크해도 고객 요청 사안의 요청은 처리 완료까지 남음)', again:'담당을 바꾸면 새 사람에게 새로', cat:'운영', kind:'task', name:'예약 취소 요청 (담당자 과업)', where:'예약 취소 요청', when:'예약 취소 요청을 담당자를 골라 보내면 · 처리 완료하면 빠짐', due:'보낸 날', who:'고른 담당자', go:{label:'예약 취소 요청 › 알림', href:'cancel.html#sy-alerts'}, wf:{from:'예약 취소 요청', act:'담당자 골라 보냄', to:'task', row:'예약 취소 요청 · 이름', src:'예약 취소 요청'}},
    {id:'newmem', end:'멤버관리에서 사번을 넣으면 · 체크', again:'없음', cat:'운영', kind:'common', name:'사번 입력', where:'멤버관리', when:'이름만 넣어 만든 멤버(임시 사번)가 있으면 한 사람마다', due:'멤버를 만든 날', who:'모두 · 「관리」에서 담당을 정하면 그 사람 나의 할일', go:{label:CM, href:CMGO}, wf:{from:'담당 고르기', act:'＋ 새 멤버 (이름만)', to:'common', row:'사번 입력 · 이름'},
      cm:{title:'사번 입력', text:'멤버관리에서 사번을 넣기', when:'이름만 넣어 만든 멤버(단체 예약 담당 고르기 · 근무일정표 근무자 추가 등 · 임시 사번 NEW-…)가 있으면 한 사람마다 · 멤버관리에서 사번을 넣으면 빠짐', href:'index.html#members'}},
    {id:'pressnew', end:'판단전 기사를 모두 등록 · 삭제로 정하면 · 체크(그날만)', again:'정하지 않은 기사가 남으면 다음 날 또 · 새 기사가 나오면 지난번 기사 과업을 받은 사람에게 새로(옛 과업은 삭제 · 마감 · 메모는 이어 받음)', cat:'운영', kind:'common', name:'새 사유원 기사', where:'사유원 기사', when:'하루 한 번 뉴스 검색에서 새 「사유원」 기사를 찾으면', due:'찾은 날 (지난번 과업을 이어 받으면 그 마감)', who:'기자 리스트를 보는 팀 · 지난번 기사 과업을 받은 사람(지금 멤버)이 있으면 그 사람 나의 할일', go:{label:CM, href:CMGO}, wf:{from:'뉴스 검색 (하루 한 번)', act:'새 「사유원」 기사를 찾음', to:'common', row:'새 사유원 기사 3건'},
      cm:{title:'새 사유원 기사', text:'기사를 보고 등록 · 삭제 정하기', when:'서버가 하루 한 번 뉴스 검색에서 「사유원」 기사를 찾아 · 아직 정하지 않은 기사가 있으면 (생성일 = 마지막으로 찾은 날 · 누르면 사유원 기사 화면의 판단전 · 기사마다 「등록」(기자에게 달아 기자 리스트로) · 「삭제」를 모두 정하면 빠짐 · 홍보 기자 리스트를 볼 수 있는 팀에게만 · 이 알림으로 과업을 받은 사람(지금 멤버)이 있으면 새 기사가 나올 때 공통 업무 대신 그 사람에게 새 과업으로 가고 예전 과업은 삭제 — 끝내지 않은 과업이었으면 그 마감 · 메모를 그대로)', href:'press.html?news=1'}},
    {id:'pressrev', end:'검토 결과의 기자를 모두 「바꾸기 · 그대로」로 정하면 · 체크(그 검토만)', again:'다음 전체 검토(6개월마다 · 「전체 검토」 요청) 결과가 오면 새로', cat:'운영', kind:'common', name:'기자 구분 검토', where:'홍보 기자 리스트', when:'전체 검토(6개월마다 저절로 · 기자 리스트 「기자 구분 검토」 › 「전체 검토」 요청)에서 기자 구분이 바뀔 기자가 나오면', due:'검토한 날', who:'기자 리스트를 보는 팀 · 「관리」에서 담당을 정하면 그 사람 나의 할일 (사유원 기사 과업 담당과 상관없이 새로 뜸)', go:{label:CM, href:CMGO}, wf:{from:'전체 검토 (6개월마다)', act:'기자 구분이 바뀔 기자를 찾음', to:'common', row:'기자 구분 검토 12명'},
      cm:{title:'기자 구분 검토', text:'검토 결과를 보고 기자마다 바꾸기 · 그대로 정하기', when:'기자마다 최근 기사를 찾아 읽는 전체 검토(6개월마다 저절로 · 기자 리스트 「기자 구분 검토」 › 「전체 검토」 로 요청해도)에서 기자 구분이 바뀔 기자가 있으면 (생성일 = 검토한 날 · 누르면 기자 리스트의 검토 결과 창 · 모두 정하면 빠짐 · 홍보 기자 리스트를 볼 수 있는 팀에게만 · 사유원 기사 과업을 받은 사람과 상관없이 새로 뜸)', href:'press.html?review=1'}},
    {id:'ment', end:'유효기간을 새로 넣거나 비움 · 멘트 삭제 · 체크', again:'새 유효기간이 되면 다시', cat:'운영', kind:'common', name:'통화멘트 점검', where:'고객 응대 멘트', when:'멘트에 넣은 유효기간이 된 날부터 · 멘트마다', due:'유효기간', who:'모두 · 담당이 있으면 그 사람 나의 할일', go:{label:'고객 응대 멘트 › 알림', href:'ment.html#sy-alerts'}, wf:{from:'고객 응대 멘트', act:'유효기간이 됨', to:'common', row:'통화멘트 점검 · 제목'},
      cm:{title:'통화멘트 점검', text:'', when:'고객 응대 멘트에 넣은 유효기간이 된 날부터 · 멘트마다 (생성일 = 유효기간 · 누르면 그 멘트가 열림 · 멘트를 고쳐 유효기간을 새로 넣거나 비우면 · 멘트를 삭제하거나 · 체크해 없애면 빠짐 · 담당이 있으면 그 사람의 개인 업무로)', href:'ment.html', noText:1}},
    // 식음 메뉴 점검(id 'cafe' · 매월 1일)은 2026-12-12 에 없앰 — 운영팀 「매달마다 올려달라는 알림은 필요 없어」 · 이미 배정됐던 과업은 끝난 것으로 봄(js/opslib.js opsCmEnded)
    {id:'bookadd', end:'체크 · 그 예약을 목록에서 빼면 (날짜가 지나도 안 빠짐)', again:'없음', cat:'운영', kind:'common', name:'예약 현황 직접 추가', where:'예약 현황 공유', when:'몽몽마방 · 대관 · 도슨트 · 프로그램 · 음료쿠폰 현황에 예약을 직접 추가하면', due:'추가한 날', who:'모두 · 「관리」에서 담당을 정하면 그 사람 나의 할일', go:{label:CM, href:CMGO}, wf:{from:'예약 현황', act:'직접 추가', to:'common', row:'예약 현황 직접 추가 · 대관'},
      cm:{title:'예약 현황 직접 추가', text:'내용을 확인', when:'예약 현황 공유(몽몽마방 · 대관 · 도슨트 · 프로그램 · 음료쿠폰)에 예약을 직접 추가하면 (생성일 = 추가한 날 · 체크해 없애거나 그 예약을 목록에서 빼면 빠짐)', href:'group.html?book=mb'}},
    {id:'cmtask', end:'그 업무를 체크 · 원래 일이 끝나면 저절로 빠짐', again:'배정을 되돌리면 공통 업무로 돌아감', cat:'운영', kind:'task', name:'공통 업무 배정 · 담당 과업', where:'첫 화면 공통 업무', when:'공통 업무 줄에서 담당을 고르거나 · 그 알림에 담당이 정해져 있으면 그 사람 나의 할일로', due:'고른 날 · 생긴 날', who:'고른 담당', go:{label:CM, href:CMGO}, wf:{from:'첫 화면 공통 업무', act:'담당 고르기', to:'task', row:'분실물 신고 · 우산', src:'분실물'}},
    {id:'cmcustom', end:'그날 것을 체크 · 「관리」에서 끔 · 지움 · 끝 날짜', again:'반복 날마다 새로 (밀린 날은 한 줄로)', cat:'운영', kind:'common', name:'직접 더한 공통 업무', where:'첫 화면 공통 업무', when:'「관리」에서 더한 업무의 반복(한 번 · 매일 · 매주 · 매달 …)대로', due:'정한 날', who:'모두 · 「관리」에서 담당을 정하면 그 사람 나의 할일', go:{label:CM, href:CMGO}, wf:{from:'공통 업무 관리', act:'＋ 새 공통 업무', to:'common', row:'직접 더한 업무'}},
    {id:'attlate', cat:'운영', kind:'popup', name:'늦은 접속 출근 확인', where:'모든 화면 (PC · 휴대폰)', when:'근무표에 근무인 날 · 내 출근 시각(멤버관리 근무유형) + 2시간 뒤에 그날 처음 사이트를 열면 — 「계약대로 출근」 또는 「늦게 출근」(시각 · 사유)', due:'그날 처음 열 때', who:'본인 (관리자 계정에는 안 뜸)', end:'답하거나 × 로 닫으면 그날은 끝', again:'다음 근무일', go:{label:'근무일정표 › 알림', href:'work.html#sy-alerts'}, wf:{from:'10:30 첫 접속', act:'출근 + 2시간 지남', to:'popup', row:'계약대로 출근 · 늦게 출근'}},   // js/att.js askIn (2026-12-17 되살림)
    {id:'attoff', cat:'운영', kind:'popup', name:'쉬는 날 출근 확인', where:'모든 화면 (PC · 휴대폰)', when:'근무표에 쉬는 날 · 하루 휴가인 날 사이트를 열거나 출근이 찍히면 — 「출근 안 함 · 사이트만 봄」 또는 「출근함 · 휴일 근무」', due:'그날 처음 열 때', who:'본인 (관리자 계정에는 안 뜸)', end:'답하거나 × 로 닫으면 그날은 끝', again:'다음 쉬는 날', go:{label:'근무일정표 › 알림', href:'work.html#sy-alerts'}, wf:{from:'쉬는 날 접속', act:'근무표에 휴무', to:'popup', row:'오늘 출근했나요?'}},   // js/att.js offAsk · offCheck (2026-12-17 되살림 · 과업은 만들지 않음)
    {id:'talert', end:'창을 보면 그 시각은 끝 · 과업을 끝내면 안 울림', again:'다음 알림 시각 · 시각을 넣은 과업은 정한 간격마다', cat:'운영', kind:'popup', name:'과업 알림 창', where:'모든 화면 (PC · 휴대폰)', when:'정한 시각(처음 08:00 · 11:00 · 13:00 · 17:00)에 오늘 마감 · 지난 과업이 있으면 · 시각을 넣은 과업은 그 몇 분 전 · 시각이 지나도 안 끝냈으면 정한 간격(처음 10분)마다 다시', due:'정한 시각', who:'본인 (관리자 계정에는 안 뜸 · 휴대폰은 화면 안 창으로)', go:{label:MYSET+' › 과업 알림', href:'index.html#sy-myset'}, wf:{from:'11:00', act:'오늘 마감 과업 있음', to:'popup', row:'오늘 마감 · 지난 과업'}},
    // ---------- 개인예약 ----------
    {id:'pcask', end:'체크 (세부 과제 모두)', again:'없음', cat:'개인예약', kind:'task', name:'개인고객 과업 (문의 내용 · 없으면 문의 처리 현황 점검)', where:'개인고객 응대', when:'개인고객 통화를 처음 저장하면 · 과업을 넣으면 (고객 응대 멘트 과업이 있으면 생기지 않음)', due:'그날 · 정한 날', who:'통화 담당(마지막으로 저장한 사람) · 고른 담당 · 관리자 계정은 담당 아님', go:{label:'개인고객 응대 › 알림', href:'personal.html#sy-alerts'}, wf:{from:'개인고객 응대', act:'통화 저장', to:'task', row:'문의 처리 현황 점검'}},
    {id:'mentask', end:'체크 · 그 멘트 체크를 풀면 빠짐', again:'없음', cat:'개인예약', kind:'task', name:'고객 응대 멘트 과업', where:'개인고객 응대 › 추후 과업 아래 「고객 응대 멘트」', when:'개인고객 응대에서 그 고객에게 고객 응대 멘트를 체크하면 (여럿 가능 · 체크를 풀면 빠짐)', due:'멘트마다 정한 마감 (그날 · 며칠 뒤 · 방문 일시 · 그 하루 전)', who:'멘트마다 정한 담당 · 없으면 통화 담당', go:{label:'개인고객 응대 › 알림 › 멘트 과업', href:'personal.html#sy-alerts'}, wf:{from:'개인고객 응대', act:'고객 응대 멘트 체크', to:'task', row:'멘트마다 정한 과업'}},   // 2026-12-05 · js/personal.js 「고객 응대 멘트」 · 멘트마다 넣을 과업 = 알림 창 「멘트 과업」(commondb mentTask)
    {id:'paypop', cat:'단체예약', kind:'popup', name:'결제 확인 (입금 확인 안 된 예약)', where:'단체고객 응대', when:'결제링크를 보낸 다음날부터 입금 확인이 안 된 예약이 있으면 · 단체 화면을 열 때 하루 한 번', due:'단체 화면을 열 때', who:'단체 화면을 여는 사람', end:'창에서 「입금 확인함」 · 입금 확인 과업을 끝내면', again:'다음 날 단체 화면을 열 때 (아직 확인 안 된 것)', go:{label:`${TC} › 입금 확인`, href:`${TCGO}@b:paycheck`}, wf:{from:'단체 예약', act:'결제링크 보낸 다음날', to:'popup', row:'결제 확인'}},   // js/group/09-tasks.js duePayChecks · checkPayPopup (2026-12-17 목록에 더함)
    {id:'ownask', cat:'단체예약', kind:'popup', name:'담당이 없는 예약입니다', where:'단체고객 응대', when:'영업 담당이 멤버관리에서 없어진 예약을 처음 여는 사람에게 · 「내가 담당」 · 「다른 사람 지정」', due:'그 예약을 열 때', who:'그 예약을 여는 사람', end:'담당을 정하면', again:'없음', go:{label:'멤버관리', href:'index.html#members'}, wf:{from:'멤버관리', act:'영업 담당이 빠짐', to:'popup', row:'담당이 없는 예약입니다'}},   // js/group/15-lock-popups.js ownAsk (2026-12-17 목록에 더함)
    // ---------- 단체예약 (단체고객 응대의 자동 추후 과업 하나하나 — 2026-12-04 운영팀 「추후과업 메시지 관리 내용도 모아보기에 모두」)
    //  id = 'g:' + 과업 id (js/group/09-tasks.js AUTO_TASKS) · 이름 · 조건 · 마감 · 담당 · 켜기 · 끄기는 추후과업 메시지 관리(js/taskcfg.js)에서 고침 — 여기 글은 처음 규칙
    //  「설정 열기」 = 메시지 관리를 열고 그 과업 항목으로 (#sy-open=tcfgBtn@b:과업id) · 직원이 더한 과업은 모아보기를 열 때 그 설정 줄에서 읽어 더함(extra)
    ...[['wkcheck','다음주 예약 점검','미정 항목 · 안 넣은 칸이 있거나 방문일이 있으면 (지난 방문일은 안 생김 · 미정 · 안 넣은 칸 · 현장 결제 인원 확인은 세부 과업)','방문 전주 목요일 (지났으면 전날 · 미정 답변일이 더 이르면 그날)','방문일 저장'],
      ['gasend','단체예약 신청서 보내기','문서 허브의 단체예약 신청서 앞을 체크하면 (예약상담에서도 · 고객 링크가 든 멘트 복사 · 고객이 신청서를 내면 끝)','체크한 날','신청서 체크'],
      ['gdsend','단체예약 안내서 · 서약서 보내기','문서 허브의 안내서 · 서약서 앞을 체크하면 (예약상담에서도 · 고객 링크 둘이 든 멘트 복사 · 고객이 서약서에 서명하면 끝)','체크한 날','안내서 · 서약서 체크'],
      ['gvsend','사전답사 신청서 보내기','문서 허브의 사전답사 앞을 체크하면 (예약상담에서도 · 고객 사전답사 신청 링크가 든 멘트 복사 · 고객이 사전답사 신청서를 내면 끝)','체크한 날','사전답사 체크'],
      ['gcall','전화 상담 진행','고객이 문서 허브의 단체예약 신청서를 내면 (예약 전용 링크 · 일반 신청서 모두 · 세부 과업: 예약내용 확인 후 전화 · 단체관람 안내서와 서약서 메일로 송부)','신청서가 들어온 날','신청서 제출'],   // 문서 허브 (2026-12-19 · js/group/21-doc-hub.js)
      ['gedit','예약 신청서 변경 내용 검토하기','고객이 낸 단체예약 신청서를 고쳐 다시 내면 (예약 내역은 그대로 · 바뀐 점은 예약 메모와 이 과업 메모에)','고쳐 낸 날','신청서 수정'],   // 2026-12-19
      ['gerp','전산예약하기','고객이 문서 허브의 서약서에 서명하면 (안내서를 읽었는지와 상관없음 · 문서 허브로 신청서 · 서약서가 들어온 예약은 서명 전에 「전산 예약」이 생기지 않음 · 전산 내역을 붙여 넣으면 끝)','서명한 날','서약서 서명'],
      ['erp','전산 예약','가예약 · 예약확정이면 (전산 내역을 붙여 넣으면 끝)','그날','예약확정'],
      ['erpcheck','전산 내역 대조 (총 금액 · 할인)','가예약 · 예약확정이면 (붙여 넣은 전산 내역의 총 금액 · 할인이 같으면 끝)','그날','예약확정'],
      ['erpfix','전산 예약 수정','전산 등록 뒤 예약 내용(인원 · 날짜 · 품목 등)이 바뀌면','바뀐 날','인원 바꿈'],
      ['erpkeep','전산 예약을 예약 내용대로 수정','전산 내역을 붙여 넣고 「예약 내용 그대로」를 고르면','그날','예약 내용 그대로'],
      ['pplchk','전날 확인 변경 → 예약내역&전산 확인','저장한 예약의 관람 인원이 바뀌면 (단체 화면 · 다음날 고객 응대 준비)','그날','관람 인원 바꿈'],
      ['tour','사전답사 전산에 등록하기','사전 답사가 있으면 (고객이 사전답사 신청서를 내면 — 담당 = 영업 담당 · 예약상담에서도)','그날','사전답사 신청서 제출'],
      ['mabang','몽몽마방 관련 과업','몽몽마방 인원 · 시간이 있으면 (결제 · 메뉴는 세부 과업)','그날','몽몽마방 넣음'],
      ['coupon','음료쿠폰 관련 과업','음료쿠폰이 있으면 (문구 · 예약 목록 이미지를 담당자에게 · 지난 방문일은 안 생김)','그날','음료쿠폰 넣음'],
      ['progstaff','프로그램 · 굿즈 담당 입력','프로그램 · 굿즈 담당 칸이 비었으면','그날','프로그램 넣음'],
      ['staffbrief','담당자에게 일정 전달','방문일이 있고 프로그램 · 굿즈가 있으면 (담당자마다 세부 과업)','방문 전주 금요일 (지났으면 전날)','프로그램 넣음'],
      ['goodsprep','굿즈 준비','굿즈가 있으면','방문 전날','굿즈 넣음'],
      ['prep','단체 준비 (담당자마다)','프로그램 · 굿즈 담당으로 고른 사람마다 (지난 방문일은 안 생김)','방문 전날','담당자 고름','고른 담당자'],
      ['quote','견적서 발급','견적서 요청을 체크하면','그날','견적서 원함 체크'],
      ['stmt','거래명세서 발급','거래명세서 요청을 체크하면','그날','명세서 원함 체크'],
      ['tax','세금계산서 발행','결제 방식이 세금계산서이면','그날','세금계산서 고름'],
      ['linksend','결제링크 전송','결제 방식이 결제링크이면','그날','결제링크 고름'],
      ['paycheck','입금 확인','결제 방식이 결제링크이면','결제링크 보낸 다음날','결제링크 보냄'],
      ['clergy','대구대교구 정보 기입','대구대교구 특별 할인이 있으면','그날','대교구 할인 넣음'],
      ['memocheck','예약 메모 확인','영업 담당이 아닌 사람이 예약 메모를 고치거나 남기면','그날','남이 메모 고침'],
      ['remind','예약 취소 · 다시 연락할 날','예약취소 사유 창에서 리마인드 날짜를 넣으면 (「일정 변경」은 꼭)','리마인드 날짜','날짜를 넣어 취소','영업 담당 (멤버관리에서 없어진 사람이면 첫 화면 단체 고객 응대에 「담당 없음」)']]
      .map(([k, name, when, due, act, who])=>({id:'g:'+k, cat:'단체예약', kind:'task', name, where:'단체고객 응대', when:G_ONLY.includes(k) ? when : when+' · 예약상담 · 예약취소 단계에서는 안 생김', due, who:who||'영업 담당 (메시지 관리에서 고른 담당 · 관리자 계정이면 첫 화면 「담당 없는 예약 과업」)', end:G_EA[k][0], again:G_EA[k][1], go:{label:`${TC} › ${name}`, href:`${TCGO}@b:${k}`}, wf:{from:'단체 예약', act, to:'task', row:name}})),
  ];
  const byId = Object.fromEntries(L.map(x=>[x.id, x]));
  const get = id => byId[id] || null;
  const cat = id => (byId[id] || {}).cat || '운영';
  const listOf = idOrCat => LIST_OF[CATS.includes(idOrCat) ? idOrCat : cat(idOrCat)];
  const catOfList = v => Object.keys(LIST_OF).find(k=>LIST_OF[k]===v) || '';
  // 저장된 과업 d 의 나의 할일 구분 — d.list 가 없으면(예전에 구분 없이 만든 과업) 어디서 왔는지로: 사고 → 사고 추후과업 · 공통 업무 배정 → 그 공통 업무
  const ofTask = d => { if(!d) return ''; if(d.list && d.list!=='작업') return d.list;
    if(d.acc) return listOf('acctask'); if(d.cm && d.cm.id) return listOf(byId[d.cm.id] ? d.cm.id : 'cmtask'); return ''; };
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  // 대분류 = 어디에 뜨나 (2026-12-04 운영팀 「나의 할일에 뜨는 것 · 팝업으로 뜨는 것을 처음 대분류에서」): 나의 할일 과업 · 첫 화면 공통 업무 · 저절로 뜨는 창
  //  한 알림이 두 곳에 뜨면 둘 다 (공통 업무인데 담당이 있으면 담당 나의 할일에도 — who 에 「나의 할일」이 적힌 것)
  const KIND = {task:'나의 할일', common:'공통 업무', popup:'팝업'}, KINDS = Object.keys(KIND);
  const shows = x => !x ? [] : x.kind==='common' && /나의 할일/.test(x.who||'') ? ['common', 'task'] : [x.kind];
  const kindTxt = x => shows(x).map(k=>KIND[k]).join(' · ');
  const tip = x => `${x.name}\n어디에: ${kindTxt(x)}\n언제: ${x.when}\n마감: ${x.due}\n누구에게: ${x.who}\n구분: ${x.cat}${x.go ? '\n설정: '+x.go.label : ''}`;
  // 구분 이름표 (모양 css/menu.css 「자동 알림 목록」 .sy-acat) — id 나 구분 이름
  const tag = idOrCat => { const c = CATS.includes(idOrCat) ? idOrCat : cat(idOrCat), x = byId[idOrCat];
    return `<span class="sy-acat" data-acat="${esc(c)}"${x ? ` title="${esc(tip(x))}"` : ` title="나의 할일 구분: ${esc(c)}"`}>${esc(c)}</span>`; };
  // 나의 할일 구분 값(d.list) 그대로의 이름표 — 넷이면 위 tag · 사람이 만든 구분은 회색 · 없으면 빈 글자 (첫 화면 공통 업무 · 개인 업무 줄 · 2026-12-04)
  const listTag = v => { if(!v) return ''; const c = catOfList(v); return c ? tag(c) : `<span class="sy-acat" data-acat="기타" title="나의 할일 구분: ${esc(v)}">${esc(v)}</span>`; };
  // 첫 화면 공통 업무 관리의 기본 알림 (예전 js/commonmgr.js CM_SYS 그대로의 모양)
  const CM_ORDER = ['quote','noowner','stock','promo','agency','agyear','lost','mailfwd','acc','cancel','newmem','ment','dstatus','dnaver','bookadd','dprep','pressnew','pressrev'];   // 관리 창에 보이던 순서 그대로 (새 것은 맨 뒤)
  const cmSys = () => L.filter(x=>x.cm).map(x=>({id:x.id, ...x.cm})).sort((a, b)=>((CM_ORDER.indexOf(a.id)+1)||99)-((CM_ORDER.indexOf(b.id)+1)||99));
  // ---------- 켜기 · 끄기 (2026-12-04 운영팀 「설정 열기가 없는 것도 설정에서 손볼 수 있도록」) ----------
  //  설정이 따로 없던 알림(근무표 변경 · 퇴근 안 찍은 날 · 쉬는 날 출근 확인 · 오늘 이미 한 작업 · 취소 요청 담당 과업 · 개인고객 과업)의 켜기 · 끄기 한 곳
  //  저장 = 공통 업무 설정 줄 commondb 의 autoOff {알림 id: true(꺼짐)} — 없으면 켜짐 · 다른 설정(rules · done …)은 그대로 둠
  //  읽기 isOn(id, items?) (items 를 주면 거기서 · 없으면 마지막으로 읽은 값 · 처음에는 이 브라우저 사본) · 창 안 칸 switchHTML(ids, items) · 저장 switchSave(창, '어느 화면')
  //  각 화면 「알림 관리」 창에 칸을 두고(근무일정표 · 예약 현황 공유 · 네이버 이관) · 창이 없던 화면은 머리줄 「알림」을 만듦(headBtn — 예약 취소 요청 · 개인고객 응대)
  const CMROW = 'commondb', CMT = '공통업무설정';
  let OFF = null;
  const histOfCm = items => { const it=(items||[]).find(x=>x && x.id===CMROW && !x.deleted); if(!it) return null; try{ return JSON.parse(it.history||'null')||{}; }catch(_){ return {}; } };
  const offOf = items => { const h=items ? histOfCm(items) : null; if(h) OFF={...(h.autoOff||{})}; return OFF||{}; };
  const isOn = (id, items) => !offOf(items)[id];
  try{ if(typeof SY!=='undefined' && SY.listCached) setTimeout(()=>SY.listCached().then(I=>{ if(I && !OFF) offOf(I); }).catch(()=>{}), 0); }catch(_){}
  const switchHTML = (ids, items) => `<div class="sy-asw">${[].concat(ids).map(id=>{ const x=byId[id]; if(!x) return '';
    return `<label class="sy-alon" title="${esc(tip(x))}"><input type="checkbox" data-asw="${esc(id)}"${isOn(id, items) ? ' checked' : ''}><span>${esc(x.name)}</span>${tag(id)}<span class="sy-akind">${esc(kindTxt(x))}</span></label>`; }).join('')}</div>`;
  const switchSnap = root => JSON.stringify([...(root||document).querySelectorAll('[data-asw]')].map(c=>[c.dataset.asw, c.checked]));
  async function switchSave(root, where){ const want=[...(root||document).querySelectorAll('[data-asw]')].map(c=>[c.dataset.asw, c.checked]);
    const j=await SY.list(), items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]), it=items.find(x=>x.id===CMROW && !x.deleted), h=histOfCm(items)||{};
    const off={...(h.autoOff||{})}, ch=[];
    want.forEach(([id, on])=>{ if(!off[id]===on) return; if(on) delete off[id]; else off[id]=true; ch.push(`${(byId[id]||{}).name||id} ${on ? '켜짐' : '꺼짐'}`); });
    if(!ch.length) return false;
    const me=(SY.user()||{}).name||'', now=new Date().toISOString(), what=`${ch.join(' · ')}${where ? ` (${where})` : ''}`;
    const item={...(it||{}), id:CMROW, callType:(it && it.callType)||CMT, saved:(it && it.saved)||now, takenBy:(it && it.takenBy)||me, owner:'', summary:`공통 업무 알림 · ${what}`.slice(0,120),
      history:JSON.stringify({...h, autoOff:off, log:[...(Array.isArray(h.log) ? h.log : []), {at:now, by:me, what}].slice(-200)})};
    delete item.date; delete item.org;
    await SY.call({action:'put', item}); try{ SY.live.post({t:'put', item}); }catch(_){}
    OFF=off; return true; }
  //  창이 없던 화면의 머리줄 종 아이콘 「알림」 (공통 단추 SY.bellBtn · 헌법 스물둘 · 휴대폰에서는 숨김) → 켜기 · 끄기 창 하나
  function headBtn(ids, where){ const hd=document.querySelector('header'); if(!hd || hd.querySelector('.sy-albtn.sy-aswbtn')) return null;
    const b=SY.bellBtn({cls:'sy-albtn sy-aswbtn', title:`${where} 알림 켜기 · 끄기`});
    const fz=hd.querySelector(':scope > .fz-wrap'); if(fz) fz.before(b); else hd.appendChild(b);   // 자리 = 이 화면의 일(새 · 목록 · 관리) 뒤 · 「가가」 앞 (2026-12-17 헌법 서른 ②) — 「가가」가 아직 없으면 끝(js/menu.js 가 그 뒤에 가가 · 매뉴얼을 붙임)
    let W=null, base='';
    b.onclick = async () => { b.disabled=true; let items=null; try{ const j=await SY.list(); items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]); }catch(_){} b.disabled=false;
      if(!W){ W=SY.settings({id:'syAswWin', title:`알림 관리 · ${where}`, alerts:ids, top:'<button type="button" class="btn primary" data-aswsave>저장</button>', sections:[{key:'set', label:'알림 켜기 · 끄기', html:'<div data-aswbox></div><p class="err" data-aswerr hidden></p>'}]});
        const S=W.root.querySelector('[data-aswsave]'), dirty=()=>S.classList.toggle('dirty', switchSnap(W.root)!==base);
        W.root.addEventListener('change', e=>{ if(e.target.matches('[data-asw]')) dirty(); });
        S.onclick = async () => { const E=W.root.querySelector('[data-aswerr]'); if(switchSnap(W.root)===base){ W.close(); return; } S.disabled=true; E.hidden=true;
          try{ await switchSave(W.root, where); W.close(); SY.toast('저장했습니다.'); }
          catch(e){ E.textContent = e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||''); E.hidden=false; }
          finally{ S.disabled=false; } }; }
      W.root.querySelector('[data-aswbox]').innerHTML=switchHTML(ids, items); base=switchSnap(W.root); W.root.querySelector('[data-aswsave]').classList.remove('dirty'); W.open('set'); };
    return b; }
  // ---------- 그림 (와이어프레임) : 왼쪽 = 무슨 일이 생기면 · 오른쪽 = 어디에 뜨는지 ----------
  const cut = (s, n) => { s=String(s||''); return s.length>n ? s.slice(0, n-1)+'…' : s; };
  const T = (x, y, s, o) => `<text x="${x}" y="${y}" style="font:${(o&&o.w)||400} ${(o&&o.fs)||9}px var(--sans);fill:var(${(o&&o.c)||'--ink'})"${o&&o.mid?' text-anchor="middle"':''}>${esc(s)}</text>`;
  const R = (x, y, w, h, f, s, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r==null?3:r}" style="fill:var(${f})${s?`;stroke:var(${s})`:''}"/>`;
  const frame = (x, title) => R(x, 4, 150, 140, '--white', '--line', 6) + `<path d="M${x} 10a6 6 0 0 1 6-6h138a6 6 0 0 1 6 6v12H${x}z" style="fill:var(--pine)"/>` + T(x+8, 17, cut(title, 18), {c:'--white', w:600, fs:8.5});
  const lines = (x, y, n, w) => Array.from({length:n}, (_, i)=>R(x, y+i*11, (w||110)-(i%2)*24, 5, '--gray-92', '', 2)).join('');
  const hl = (x, y, w, s, o) => R(x, y, w, 20, (o&&o.f)||'--amber-soft', (o&&o.s)||'--amber', 4) + T(x+6, y+13.5, cut(s, (o&&o.n)||19), {fs:8.5, w:600, c:(o&&o.c)||'--ink'});
  function right(x, w){ const to=w.to, row=w.row;
    if(to==='common') return frame(x, '첫 화면') + Array.from({length:12}, (_, i)=>R(x+8+(i%3)*16, 32+Math.floor(i/3)*16, 13, 13, '--card-2', '--line', 2)).join('')
      + T(x+62, 38, '공통 업무', {fs:8, w:700, c:'--pine'}) + lines(x+62, 46, 2, 80) + hl(x+60, 70, 86, row, {f:'--pine-soft', s:'--pine', n:14}) + lines(x+62, 98, 3, 80);
    if(to==='task') return frame(x, '나의 할일') + CATS.map((c, i)=>{ const on=c===w.cat, cx=x+8+i*35; return R(cx, 28, 32, 13, on?'--pine':'--card-2', on?'':'--line', 6.5) + T(cx+16, 37.5, c.slice(0, 2), {fs:7, mid:1, w:on?700:400, c:on?'--white':'--muted'}); }).join('')
      + lines(x+10, 52, 2, 120) + R(x+8, 72, 134, 34, '--pine-soft', '--pine', 4) + R(x+14, 78, 9, 9, '--white', '--pine', 2) + T(x+28, 86, cut(row, 19), {fs:8.5, w:600})
      + (w.src ? R(x+28, 91, Math.min(100, 12+w.src.length*8), 11, '--pine', '', 5.5) + T(x+34, 99, cut(w.src, 11), {fs:7, w:600, c:'--white'}) : T(x+28, 99, '마감 오늘', {fs:7, c:'--muted'})) + lines(x+10, 114, 2, 120);
    // popup
    return frame(x, '화면') + lines(x+10, 32, 9, 120) + R(x, 22, 150, 122, '--overlay', '', 0) + R(x+14, 46, 122, 66, '--white', '--line', 5)
      + T(x+22, 62, cut(row, 19), {fs:8.5, w:700}) + lines(x+22, 70, 2, 90) + `<path d="M${x+114} 104 ${x+124} 94M${x+116} 94h8v8" style="stroke:var(--muted);stroke-width:1.8;fill:none;stroke-linecap:round;stroke-linejoin:round"/>`; }   // 그 곳으로 가는 ↗ (헌법 스물)
  const wf = x => { const w={...(x.wf||{}), cat:x.cat}; return `<svg class="sy-awf" viewBox="0 0 334 148" role="img" aria-label="${esc((w.from||'')+' · '+(w.act||'')+' → '+(w.row||''))}">`
    + frame(4, w.from||x.where) + lines(14, 32, 3, 120) + hl(12, 70, 134, w.act||x.when) + lines(14, 100, 3, 120)
    + `<path d="M158 80h12" style="stroke:var(--pine);stroke-width:2.2;fill:none"/><path d="M168 74l7 6-7 6z" style="fill:var(--pine)"/>`
    + right(180, w) + `</svg>`; };
  // ---------- 모아보기 창 (첫 화면 머리줄 「알림」 · SY.settings 모듈) — 대분류(어디에 뜨나) › 구분 항목 · 줄마다 이름표 · 말풍선 · 자세히 보기 · 설정 열기 ----------
  //  단체 추후과업은 메시지 관리의 설정 줄(taskcfg)을 읽어 바뀐 이름 · 꺼 둔 것을 보이고, 직원이 더한 과업도 한 줄씩 더함 (extra · 저장 자료는 그대로)
  function extra(items){ let j={}; try{ const r=(items||[]).find(x=>x && x.id==='taskcfg' && !x.deleted); j=JSON.parse((r && r.history)||'{}')||{}; }catch(_){ j={}; }
    const b=j.b && typeof j.b==='object' ? j.b : {}, cs=Array.isArray(j.c) ? j.c : [];
    const out=L.map(x=>{ if(!x.id.startsWith('g:')) return {...x, off:!isOn(x.id, items)}; const o=b[x.id.slice(2)]||{}, t=String(o.title||'').trim();
      return {...x, name:t || x.name, off:!!o.off, wf:{...x.wf, row:t || x.wf.row}}; });
    cs.forEach(c=>{ if(!c || !c.id) return; const name=String(c.title||'').trim() || '(이름 없는 과업)';
      out.push({id:'g:'+c.id, cat:'단체예약', kind:'task', name, where:'단체고객 응대', when:'직원이 더한 과업 · 메시지 관리에서 정한 조건이 맞으면', due:'메시지 관리에서 정한 마감', who:String(c.who||'').trim() || '영업 담당', off:!!c.off,
        go:{label:`${TC} › ${name}`, href:TCGO}, wf:{from:'단체 예약', act:'조건이 맞음', to:'task', row:name}}); });
    return out; }
  const rowHTML = x => `<li class="sy-arow${x.off ? ' off' : ''}" data-aid="${esc(x.id)}" data-aq="${esc([x.name, x.cat, kindTxt(x), x.where, x.when, x.due, x.who, x.go ? x.go.label : '', x.id].join(' ').toLowerCase())}"><div class="sy-ahead">${tag(byId[x.id] ? x.id : x.cat)}<b class="sy-aname" title="${esc(tip(x))}">${esc(x.name)}</b><span class="sy-akind">${esc(kindTxt(x))}${x.off ? ' · 꺼짐' : ''}</span>`
    + `<span class="sy-abtns"><button type="button" class="btn sm" data-adet aria-expanded="false">자세히 보기</button>${x.go && x.go.href ? SY.openIcon('', {href:x.go.href, label:`설정 열기 · ${x.go.label}`, sm:1}) : ''}</span></div>`
    + `<div class="sy-adet" hidden>${wf(x)}<dl><dt>어디에</dt><dd>${esc(kindTxt(x))}</dd><dt>언제</dt><dd>${esc(x.when)}</dd><dt>마감</dt><dd>${esc(x.due)}</dd><dt>누구에게</dt><dd>${esc(x.who)}</dd><dt>설정</dt><dd>${esc(x.go ? x.go.label : '따로 없음')}</dd></dl></div></li>`;
  const ul = A => `<ul class="sy-alist">${A.map(rowHTML).join('')}</ul><p class="sy-anone" hidden>찾는 알림이 없습니다.</p>`;
  //  찾기 칸 (창 오른쪽 위 · 2026-12-04 운영팀 「각 창에서 검색할 수 있도록 · 오른쪽 정렬」): 이름 · 구분 · 대분류 · 언제 · 누구에게 · 설정 곳에 든 글자로 모든 항목의 줄을 거름
  const find = (root, q) => { q=String(q||'').trim().toLowerCase(); root.querySelectorAll('.sy-alist').forEach(u=>{ let n=0; u.querySelectorAll(':scope > .sy-arow').forEach(li=>{ const on=!q || li.dataset.aq.includes(q); li.hidden=!on; if(on) n++; }); const e=u.nextElementSibling; if(e && e.classList.contains('sy-anone')) e.hidden=n>0; }); };
  let win = null;
  async function open(c){ let items=null; try{ items=await SY.listCached(); }catch(_){}
    const A=extra(items), sections=[{key:'all', label:`전체 (${A.length})`, html:ul(A)}];
    KINDS.forEach(k=>{ const K=A.filter(x=>shows(x).includes(k)); CATS.forEach(ct=>{ const B=K.filter(x=>x.cat===ct); if(B.length) sections.push({key:`${k}:${ct}`, label:`${ct} (${B.length})`, group:`${KIND[k]} (${K.length})`, html:ul(B)}); }); });
    win = SY.settings({id:'syAutoWin', title:'자동 알림 모아보기', sections, active:c||'all', top:'<input type="search" class="sy-afind" placeholder="알림 찾기" aria-label="알림 찾기" autocomplete="off">'}); win.root.classList.add('sy-autowin');
    if(!win.root._afind){ win.root._afind=1; win.root.addEventListener('input', e=>{ if(e.target.matches('.sy-afind')) find(win.root, e.target.value); }); }
    if(!win.root._adet){ win.root._adet=1; win.root.addEventListener('click', e=>{ const b=e.target.closest('[data-adet]'); if(!b) return; const d=b.closest('.sy-arow').querySelector('.sy-adet'), v=d.hidden; d.hidden=!v; b.setAttribute('aria-expanded', String(v)); b.textContent = v ? '접기' : '자세히 보기'; }); }
    win.open(sections.some(s=>s.key===c) ? c : 'all'); return win; }
  // ---------- 매뉴얼 「자동 알림」 탭 (2026-12-17 운영팀 「알림 모아보기는 헤더가 아니라 매뉴얼의 새 탭으로 · 새 자동 알림이 생기면 계속 여기에 · 직접 만든 알림도 바로 연동」) ----------
  //  첫 화면 「매뉴얼」 › 「자동 알림」 탭을 열 때마다 js/menu.js 가 manual(본문 상자)를 부름 — 이 목록(L) + 지금 설정(공유 기록)을 그때 읽어 그림
  //  · 코드로 정한 알림 = 위 L 그대로(새 줄을 넣으면 저절로 나옴) · 끝나는 조건 end · 다시 열림 again 칸
  //  · 바꾼 설정 = 공통 업무 관리(commondb rules — 이름 · 끔 · 지움 · 담당) · 추후과업 메시지 관리(taskcfg b — 이름 · 끔 · 담당) · 켜기 · 끄기(autoOff)
  //  · 직접 만든 것 = 공통 업무 관리 「＋ 새 공통 업무」(commondb rules 의 sys 아닌 줄) · 추후과업 메시지 관리에서 더한 과업(taskcfg c) · 사고 추후과업 관리에서 더한 과업(acctaskcfg c)
  const histOf = (items, id) => { const r=(items||[]).find(x=>x && x.id===id && !x.deleted); if(!r) return {}; try{ return JSON.parse(r.history||'{}')||{}; }catch(_){ return {}; } };
  const DOW = ['일','월','화','수','목','금','토'];
  const md = s => s ? `${+s.slice(5,7)}/${+s.slice(8,10)}` : '';
  const repTxt = r => r.repeat==='daily' ? '매일' : r.repeat==='weekly' ? `매주 ${(r.dows||[]).slice().sort((a,b)=>((a+6)%7)-((b+6)%7)).map(i=>DOW[i]).join('·')}`
    : r.repeat==='monthly' ? `매달 ${+r.dom>=31 ? '말일' : (r.dom||1)+'일'}` : r.repeat==='months' ? `${Math.max(1,+r.n||1)}달마다 (${md(r.start)}부터)` : r.repeat==='yearly' ? `매년 ${md(r.start)}` : r.start ? `${r.start} 한 번` : '날짜 없음';
  //  사고 추후과업의 「언제」 (js/accident.js ACC_WHENS 와 같은 글 — 거기를 바꾸면 여기도)
  const ACC_W = {new:'사고를 새로 접수했을 때', owner:'담당자로 지정되었을 때', memo:'담당자가 아닌 사람이 메모를 남겼을 때', st1:'단계가 「보험 접수」가 되었을 때', st2:'단계가 「손해사정사 현장 방문」이 되었을 때', st3:'단계가 「손해사정중」이 되었을 때', st4:'단계가 「처리 완료」가 되었을 때'};
  function manualRows(items){
    const cm=histOf(items, CMROW), rules=Array.isArray(cm.rules) ? cm.rules : [], rOf=id=>rules.find(r=>r && r.id===id) || null;
    const A=extra(items).map(x=>{ const r=rOf(x.id), o={...x};
      if(r){ const t=String(r.title||'').trim(), t0=t.replace(/^📋\s*/u,'').trim(); if(t) o.name = t!==t0 && (t0===(x.cm||{}).title || t0===x.name) ? t0 : t;   // 옛 이름(📋 붙은 것)은 지금 이름으로 (2026-12-28)
        if(r.on===false || r.removed) o.off=true; if(r.owner) o.now=r.owner; }
      if(x.id.startsWith('g:')){ const b=((histOf(items, 'taskcfg').b)||{})[x.id.slice(2)]||{}; if(b.who) o.now=[].concat(b.whos||b.who).join(', '); }
      if(o.mine===undefined && x.id.startsWith('g:') && !byId[x.id]) o.mine='단체고객 응대 › 추후과업 메시지 관리';
      return o; });
    rules.filter(r=>r && !r.sys && !byId[r.id] && r.id!=='work' && !r.removed && String(r.title||'').trim()).forEach(r=>{ const own=String(r.owner||'').trim();
      A.push({id:'cm:'+r.id, cat:'운영', kind:'common', name:String(r.title).trim(), where:'첫 화면 공통 업무', when:`${repTxt(r)}${r.stop ? ` (${r.stop} 까지)` : ''}${r.text ? ' · '+r.text : ''}`, due:'정한 날',
        who:own ? '담당의 나의 할일' : '모두', now:own, end:'첫 화면 공통 업무에서 체크해 없애면 (반복이면 그날 것만)', again:!r.repeat || r.repeat==='none' ? '없음' : '다음 반복 날에 새로', off:r.on===false,
        go:{label:CM, href:CMGO}, mine:'첫 화면 공통 업무 › 관리', wf:{from:'공통 업무 관리', act:repTxt(r), to:'common', row:String(r.title).trim()}}); });
    const ac=histOf(items, 'acctaskcfg'); (Array.isArray(ac.c) ? ac.c : []).forEach(c=>{ const t=String((c && c.title)||'').trim(); if(!t) return;
      A.push({id:'acc:'+c.id, cat:'운영', kind:'task', name:t, where:'사고현황 접수', when:ACC_W[c.when] || '사고 추후과업 관리에서 정한 때', due:+c.due ? `${+c.due}일 뒤` : '그날', who:c.when==='owner' ? '새 담당자' : '그 사고의 담당자',
        end:'나의 할일에서 체크하면', again:'없음 (같은 사고에 안 끝낸 같은 과업이 있으면 또 만들지 않음)', off:!!c.off, go:{label:'사고현황 접수 › 추후과업 관리', href:`accident.html#sy-open=accTcfgBtn@${c.id}`}, mine:'사고현황 접수 › 추후과업 관리', wf:{from:'사고현황 접수', act:ACC_W[c.when]||'', to:'task', row:t, src:'사고'}}); });
    return A; }
  const KIND_ORDER = ['task', 'common', 'popup'];
  const manRow = x => { const ks=shows(x);
    return `<li class="sy-arow${x.off ? ' off' : ''}" data-aid="${esc(x.id)}" data-ak="${esc(ks.join(' '))}" data-aq="${esc([x.name, x.cat, kindTxt(x), x.where, x.when, x.due, x.who, x.end, x.again, x.now, x.mine ? '직접 만든 것 '+x.mine : '', x.go ? x.go.label : ''].join(' ').toLowerCase())}">`
    + `<div class="sy-ahead">${tag(byId[x.id] ? x.id : x.cat)}${x.mine ? '<span class="sy-amine">직접 만듦</span>' : ''}<b class="sy-aname">${esc(x.name)}</b><span class="sy-akind">${esc(kindTxt(x))}${x.off ? ' · 꺼짐' : ''}</span>`
    + `<span class="sy-abtns"><button type="button" class="btn sm" data-adet aria-expanded="false">자세히 보기</button>${x.go && x.go.href ? SY.openIcon('', {href:x.go.href, label:`설정 열기 · ${x.go.label}`, sm:1}) : ''}</span></div>`
    + `<p class="sy-awhen">${esc(x.when)}</p>`
    + `<div class="sy-adet" hidden>${wf(x)}<dl><dt>어디에</dt><dd>${esc(kindTxt(x))} · ${esc(x.where)}</dd><dt>언제</dt><dd>${esc(x.when)}</dd><dt>마감</dt><dd>${esc(x.due)}</dd><dt>누구에게</dt><dd>${esc(x.who)}</dd>`
    + `${x.now ? `<dt>지금 담당</dt><dd>${esc(x.now)}</dd>` : ''}<dt>끝나는 조건</dt><dd>${esc(x.end || '나의 할일 · 공통 업무에서 체크하면')}</dd><dt>다시 열림</dt><dd>${esc(x.again || '없음')}</dd>`
    + `<dt>설정</dt><dd>${esc(x.go ? x.go.label : '따로 없음')}</dd>${x.mine ? `<dt>만든 곳</dt><dd>${esc(x.mine)}</dd>` : ''}</dl></div></li>`; };
  function manFilter(root){ const q=String((root.querySelector('.sy-amfind')||{}).value||'').trim().toLowerCase(), k=(root.querySelector('.sy-amchips .on')||{dataset:{}}).dataset.amk||'';
    root.querySelectorAll('.sy-amsec').forEach(s=>{ let n=0; s.querySelectorAll('.sy-arow').forEach(li=>{ const on=(!q || li.dataset.aq.includes(q)) && (!k || li.dataset.ak.split(' ').includes(k)); li.hidden=!on; if(on) n++; }); s.hidden=!n; });
    const e=root.querySelector('.sy-anone'); if(e) e.hidden=!!root.querySelector('.sy-amsec:not([hidden])'); }
  async function manual(body){ if(!body) return; let items=null;
    try{ const j=await SY.list(); items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]); }catch(_){ try{ items=await SY.listCached(); }catch(__){} }
    const A=manualRows(items), keep=body.querySelector('.sy-amfind'), q0=keep ? keep.value : '', k0=(body.querySelector('.sy-amchips .on')||{dataset:{}}).dataset.amk||'';
    const secs=[...CATS.map(c=>[c, A.filter(x=>x.cat===c && !x.mine)]), ['직접 만든 것', A.filter(x=>x.mine)]];
    const cnt=k=>A.filter(x=>shows(x).includes(k)).length;
    body.innerHTML = `<div class="sy-aman"><h1>자동 알림</h1><div class="sy-amtop"><input type="search" class="sy-amfind" placeholder="알림 찾기" aria-label="알림 찾기" autocomplete="off">`
      + `<div class="sy-amchips" role="group" aria-label="어디에 뜨나">${[['', `전체 ${A.length}`], ...KIND_ORDER.map(k=>[k, `${KIND[k]} ${cnt(k)}`])].map(([k, l])=>`<button type="button" class="${k===k0 ? 'on' : ''}" data-amk="${k}" aria-pressed="${k===k0}">${esc(l)}</button>`).join('')}</div></div>`
      + secs.map(([c, B])=>`<section class="sy-amsec"${B.length ? '' : ' hidden'}><h2>${esc(c)} <small>${B.length}</small></h2><ul class="sy-alist">${B.map(manRow).join('')}</ul></section>`).join('')
      + `<p class="sy-anone" hidden>찾는 알림이 없습니다.</p></div>`;
    if(q0) body.querySelector('.sy-amfind').value=q0;
    if(!body._aman){ body._aman=1;
      body.addEventListener('input', e=>{ if(e.target.matches('.sy-amfind')) manFilter(body); });
      body.addEventListener('click', e=>{ const c=e.target.closest('[data-amk]'); if(c){ body.querySelectorAll('[data-amk]').forEach(b=>{ const on=b===c; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); manFilter(body); return; }
        const b=e.target.closest('[data-adet]'); if(!b) return; const d=b.closest('.sy-arow').querySelector('.sy-adet'), v=d.hidden; d.hidden=!v; b.setAttribute('aria-expanded', String(v)); b.textContent = v ? '접기' : '자세히 보기'; }); }
    manFilter(body); return A.length; }
  // 각 화면 알림 관리 창 제목 옆 구분 이름표 + 대분류 글자 (SY.setWin(창, {alerts:'id' | ['id', …]}) 이 부름)
  function decorate(w){ const ids=[].concat((w._setO||{}).alerts||[]).filter(Boolean); if(!ids.length) return; const h=w.querySelector(':scope > .sy-setttl'); if(!h) return;
    const cs=[...new Set(ids.map(i=>CATS.includes(i) ? i : cat(i)))], ks=KINDS.filter(k=>ids.some(i=>shows(byId[i]).includes(k))); let box=h.querySelector(':scope > .sy-acats');
    if(!box){ box=document.createElement('span'); box.className='sy-acats'; h.appendChild(box); }
    const html=cs.map(c=>tag(ids.length===1 && !CATS.includes(ids[0]) ? ids[0] : c)).join('') + (ks.length ? `<span class="sy-akind">${esc(ks.map(k=>KIND[k]).join(' · '))}</span>` : ''); if(box.innerHTML!==html) box.innerHTML=html; }
  // 주소 끝 #sy-alerts = 머리줄 종 아이콘 「알림」(SY.bell · 헌법 스물둘)을 엶 · #sy-open=단추id = 그 단추를 누름 · #sy-open=단추id@항목 = 누른 뒤 설정 창의 그 항목으로 (모아보기의 「설정 열기」)
  (function(){ const h0=decodeURIComponent(location.hash||''); if(!/^#sy-(alerts|open=|myset$)/.test(h0)) return; const t0=Date.now(), at=h0.indexOf('@'), h=at>0 ? h0.slice(0, at) : h0, sec=at>0 ? h0.slice(at+1) : '';
    //  #sy-myset = 나의 할일 창(js/menu.js openMyPop)을 열고 그 안의 「설정」(#mySetBtn) — 과업 알림 시각 (2026-12-04)
    const myset = () => { if(typeof window.openMyPop!=='function') return null; if(!window.myPopOpen || !window.myPopOpen()) window.openMyPop();
      const fr=document.querySelector('#myPop iframe, .mypop iframe'); try{ return fr && fr.contentDocument ? fr.contentDocument.getElementById('mySetBtn') : null; }catch(_){ return null; } };
    const find = () => h==='#sy-myset' ? myset() : h==='#sy-alerts' ? [...document.querySelectorAll('header .sy-bell:not(.sy-autobtn)')].find(b=>b.offsetParent) : document.getElementById(h.slice(9));
    const go = (doc, key) => setTimeout(()=>{ const g=doc.querySelector(`.sy-setnav [data-setgo="${CSS.escape(key)}"]`); if(g) g.click(); }, 300);
    const tick = () => { const b=find(); if(b && !b.disabled){ try{ history.replaceState(null, '', location.pathname+location.search); }catch(_){} setTimeout(()=>{ b.click(); if(h==='#sy-myset') go(b.ownerDocument, 'alert'); else if(sec) go(document, sec); }, 150); return; } if(Date.now()-t0<10000) setTimeout(tick, 300); };
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', ()=>setTimeout(tick, 400)); else setTimeout(tick, 400); })();
  return Object.freeze({CATS, KIND, LIST:L, get, cat, shows, listOf, catOfList, ofTask, tag, listTag, tip, cmSys, wf, open, manual, manualRows, decorate, isOn, switchHTML, switchSnap, switchSave, headBtn});
})();
// ▣ js/common/07-alert.js — 과업 알림 시각 · 알림 창 SY_ALERT (시각 목록 · 알림 창 열기 · 한 시각에 한 번)
const SY_ALERT = (function(){
  const SLOT_LS='sayuwon_task_slot';
  const keyNow = () => { const d=new Date(), s=slot(d); return s==null ? '' : `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}|${s}`; };
  const seen = key => { try{ return (localStorage.getItem(SLOT_LS)||'').split(',').includes(key); }catch(_){ return false; } };
  //  2026-12-02: 여러 과업을 묶은 시각 알림(「날짜|t:…;날짜|t:…」)을 보면 그 과업 하나하나도 본 것으로 — 묶음이 합쳐진 뒤 남은 과업만으로 또 울리지 않게
  const mark = key => { if(key.includes(';')) key.split(';').forEach(mark1); mark1(key); };
  const mark1 = key => { try{ const day=key.split('|')[0]; localStorage.setItem(SLOT_LS, [...(localStorage.getItem(SLOT_LS)||'').split(',').filter(s=>s.startsWith(day) && s!==key), key].join(',')); }catch(_){} };
  let armed=false;
  // ── 팝업 창 허용 (2026-12-02 다시 · 운영팀 「윈도우 알림은 별로 — 없애 줘 · 팝업이 잘 뜨면 좋겠어 · 허용했는지 체크 · 안 됐으면 크롬 · 엣지 안내」)
  //  윈도우 알림(Notification)은 없앰. 알림은 팝업 창(group.html?alert=1)만 — 팝업을 허용한 브라우저는 다른 탭을 보고 있어도 그 시각에 창이 뜸
  //  브라우저는 팝업 허용 여부(사이트 설정 · 회사 그룹 정책 PopupsAllowedForUrls 무엇이든)를 미리 알려 주지 않음 → 사람이 누르지 않은 때 창을 실제로 열어 봐서 앎
  //  (누른 지 5초 안에는 막힌 브라우저도 열어 주므로 그때는 재지 않음 · userActivation) → 이 브라우저(sy_popup_ok = 'yes' · 'no' | 시각)에 적음. 알림 시각에 창을 열어 본 결과도 같이
  //  막혀 있으면 화면 아래 안내 줄 · 「허용 방법」 = 크롬 · 엣지 안내 창(guide) — 아래 「팝업이 막혀 있으면」
  const topWin = () => { try{ if(window.top!==window && window.top.document) return window.top; }catch(_){} return window; };
  const POP_LS='sy_popup_ok';
  const userActive = () => { try{ const a=topWin().navigator.userActivation || navigator.userActivation; return !!(a && a.isActive); }catch(_){ return false; } };
  const popState = () => { try{ return (localStorage.getItem(POP_LS)||'').split('|')[0]; }catch(_){ return ''; } };   // 'yes' · 'no' · '' (아직 모름)
  const setPop = ok => { try{ localStorage.setItem(POP_LS, (ok?'yes':'no')+'|'+Date.now()); }catch(_){} try{ topWin().dispatchEvent(new Event('sy-popup')); }catch(_){} };
  // 지금 열어 봄 (누른 바로 뒤면 null — 재지 않음) · 열리면 바로 닫음
  const popCheck = () => { if(userActive()) return null; let w=null; try{ w=topWin().open('about:blank', 'sy_poptest', 'width=160,height=80,left=0,top=0'); }catch(_){} if(w){ try{ w.close(); }catch(_){} } setPop(!!w); return !!w; };
  // 누른 뒤 5초가 지나기를 기다렸다가 열어 봄 (설정의 「확인」 · 안내 창의 「다시 확인」) → cb(true · false)
  const popCheckSoon = cb => { let n=0; const t=setInterval(()=>{ n++; if(!userActive() || n>40){ clearInterval(t); const r=popCheck(); if(cb) cb(!!r); } }, 500); };
  // ── 크롬 · 엣지 허용 방법 창 (모달 · 오른쪽 위 × · 위 탭 크롬 / 엣지 — 지금 브라우저가 먼저) · 모양은 css/menu.css .sy-pg
  const guide = () => { try{ const T=topWin(), D=T.document; if(!D.body) return; D.getElementById('syPopGuide')?.remove();
    const esc=s=>String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    const site=location.origin, edge0=/Edg\//.test(navigator.userAgent);
    const cp = v => `<code>${esc(v)}</code><button type="button" class="btn primary sm" data-pgcopy="${esc(v)}">복사</button>`;
    const steps = edge => { const cfg=(edge?'edge':'chrome')+'://settings/content/popups';
      return `<ol class="pg-steps">`
        + `<li><span>주소 칸 오른쪽 끝의 「팝업 차단됨」 그림을 누름 → 「항상 허용」 → 「완료」</span></li>`
        + `<li><span>그림이 없으면: 새 탭 주소 칸에 붙여 넣고 Enter</span><span class="pg-cp">${cp(cfg)}</span></li>`
        + `<li><span>${edge ? '「허용」' : '「팝업 전송 및 리디렉션 사용이 허용됨」'} 옆 「추가」</span></li>`
        + `<li><span>사이트 칸에 붙여 넣고 「추가」</span><span class="pg-cp">${cp(site)}</span></li>`
        + `<li><span>이 화면으로 돌아와 「다시 확인」</span></li></ol>`; };
    const wrap=D.createElement('div'); wrap.id='syPopGuide'; wrap.className='sy-pgwrap';
    wrap.innerHTML = `<div class="sy-pg" data-tabwin role="dialog" aria-modal="true" aria-label="팝업 창 허용 방법" tabindex="-1">`
      + `<h2 class="pg-title">팝업 창 허용 방법</h2><button type="button" class="win-x" title="닫기" aria-label="닫기" data-pgx>×</button>`
      + `<div class="pg-tabs" role="tablist"><button type="button" role="tab" data-pgtab="c">크롬</button><button type="button" role="tab" data-pgtab="e">엣지</button></div>`
      + `<div class="pg-body" data-tabpane data-pgbody="c">${steps(false)}</div><div class="pg-body" data-tabpane data-pgbody="e">${steps(true)}</div>`
      + `<div class="pg-foot"><span class="pg-say" data-pgsay></span><button type="button" class="btn primary" data-pgcheck>다시 확인</button></div></div>`;
    const tab = k => { wrap.querySelectorAll('[data-pgtab]').forEach(b=>{ const on=b.dataset.pgtab===k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on?'true':'false'); });
      wrap.querySelectorAll('[data-pgbody]').forEach(x=>{ x.hidden = x.dataset.pgbody!==k; }); };
    const close = () => { wrap.remove(); D.removeEventListener('keydown', key, true); };
    const key = e => { if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); close(); } };
    const say = wrap.querySelector('[data-pgsay]');
    const paintSay = () => { const s=popState(); say.textContent = s==='yes' ? '허용됨' : s==='no' ? '막혀 있음' : ''; say.className='pg-say'+(s==='yes'?' on':s==='no'?' off':''); };
    wrap.addEventListener('click', e=>{ const t=e.target;
      if(t===wrap || t.closest('[data-pgx]')){ close(); return; }
      const tb=t.closest('[data-pgtab]'); if(tb){ tab(tb.dataset.pgtab); return; }
      const c=t.closest('[data-pgcopy]'); if(c){ const v=c.dataset.pgcopy, done=()=>{ c.textContent='복사됨'; T.setTimeout(()=>{ c.textContent='복사'; }, 1500); };
        try{ T.navigator.clipboard.writeText(v).then(done, ()=>T.prompt('아래 글자를 복사하세요', v)); }catch(_){ T.prompt('아래 글자를 복사하세요', v); } return; }
      const ck=t.closest('[data-pgcheck]'); if(ck){ ck.disabled=true; say.className='pg-say'; say.textContent='확인 중…';
        popCheckSoon(ok=>{ ck.disabled=false; paintSay(); if(ok) T.setTimeout(close, 1200); }); } });
    D.addEventListener('keydown', key, true);
    tab(edge0 ? 'e' : 'c'); paintSay(); D.body.appendChild(wrap); wrap.querySelector('.sy-pg').focus();
  }catch(_){} };
  // 지금 시각의 알림을 띄움 (이미 본 시각이면 아무것도 안 함). fallback = 새 창이 끝내 안 열릴 때 그 화면 안에서 보일 함수(없어도 됨) · count = 알릴 것의 수
  //  ① 창을 열어 봄(팝업을 허용한 브라우저는 여기서 끝 — 다른 탭을 보고 있어도 창이 뜸) ② 막히면 화면을 처음 누를 때 창을 엶 (막혔다고 적어 두어 화면 아래 안내 줄이 뜸)
  //  2026-12-01: key = 과업 시각 알림(timedDue) — 그 과업 · 그 날 · 그 시각마다 한 번 (key = 「날짜|t:…」)
  //  2026-12-02: 누르기를 기다리는 동안 다음 알림 시각 · 다른 시각 과업이 오면 기다리던 것에 합침 (예전엔 앞 알림을 누를 때까지 뒤 알림을 아예 안 셈) — 누르면 모두 본 것으로
  const onlyOf = q => { const m=/[?&]only=([^&]*)/.exec(q||''); return m ? decodeURIComponent(m[1]).split(',').filter(Boolean) : null; };
  let pend=null;   // 누르기를 기다리는 알림 {keys, only(null = 전체), fallback}
  //  2026-12-03 휴대폰(폭 700 아래 · 손가락으로 쓰는 기기)에서는 저절로 띄우지 않음 — 운영팀 「다른 탭으로 열리니까 불편해」 (휴대폰 브라우저는 알림 창을 새 탭으로 엶)
  //  창 · 화면 안 팝업 · 「처음 누를 때 열기」 모두 안 함 · 본 것으로도 적지 않음(PC 는 그대로) · 나의 할일은 사람이 직접 열면 그대로 · 판단은 화면 아래 팝업 안내 줄과 같은 기준(맨 바깥 창의 폭)
  //  2026-12-04 바뀜 — 운영팀 「다른 탭으로 넘어가지 말고 그냥 그 화면에서 모달 · 여백을 둬서 모달인 것처럼」: 휴대폰은 새 창을 열어 보지 않고 지금 화면(맨 바깥) 위의 창으로 바로 띄움
  //  = 나의 할일 창(.mypop · js/menu.js openMyPop · 휴대폰 모양 css/mypop.css)에 알림 창(group.html?alert=1)을 넣어 보임 · 나의 할일 · 근태 창이 떠 있으면 닫을 때까지 기다림(1분마다 다시 봄)
  //  창 틀이 없는 화면이면 그 화면 안 팝업(fallback) · 그것도 없으면 다음에 (본 것으로 적지 않음)
  //  2026-12-04 휴대폰이 처음 열 때 화면 폭을 넓게 잡는 일이 있어(헌법 다섯 4) 기기 화면 폭(screen.width)도 같이 봄 — 둘 중 좁은 쪽이 700 아래면 휴대폰 · 화면 아래 팝업 안내 줄도 이 판단을 씀(SY_ALERT.mobile)
  const mobile = () => { try{ const T=topWin(); return navigator.maxTouchPoints>0 && Math.min(T.innerWidth, (T.screen && T.screen.width) || T.innerWidth)<700; }catch(_){ return false; } };
  let domWait=false;
  const inPage = (fallback, q) => { try{ const T=topWin(), D=T.document;
    if((typeof T.myPopOpen==='function' && T.myPopOpen()) || D.querySelector('.att-modal:not([hidden]),#syPopGuide')) return false;
    if(typeof T.openMyPop!=='function' && typeof T.syMyPop==='function') T.syMyPop();
    if(typeof T.openMyPop==='function'){ T.openMyPop('group.html?alert=1'+(q||'')); return true; }
    if(fallback){ fallback(); return true; } }catch(_){} return false; };
  const show = (fallback, count, key, text, q) => {   // q = 알림 창 주소에 덧붙임 (2026-12-02 · 시각 알림은 '&only=그 과업들' — 그 과업만 보임)
    if(typeof SY_TEAM!=='undefined' && SY_TEAM.noMy()) return;   // 관리자 계정에서는 과업 알림 창을 띄우지 않음 — 나의 할일이 없음 (2026-12-16)
    if(mobile()){ const k=key||keyNow(); if(!k || seen(k)) return;
      try{ const D=topWin().document; if(D.readyState==='loading'){ if(!domWait){ domWait=true; D.addEventListener('DOMContentLoaded', ()=>{ domWait=false; show(fallback, count, key, text, q); }, {once:true}); } return; } }catch(_){}   // 창 틀(js/menu.js)은 화면 맨 끝에 읽힘 — 다 읽은 뒤에
      if(inPage(fallback, q)) mark(k); return; }
    const k=key||keyNow(); if(!k || seen(k) || (pend && pend.keys.includes(k))) return;
    const quiet=!userActive();   // 사람이 누르지 않은 때 연 결과만 「팝업 허용 여부」로 적음
    if(openWin(null, pend ? '' : q)){ if(quiet) setPop(true); mark(k); if(pend){ pend.keys.forEach(mark); disarm(); } return; }
    if(quiet) setPop(false);
    const only=onlyOf(q);
    if(pend){ pend.keys.push(k); pend.only = pend.only && only ? [...new Set([...pend.only, ...only])] : null;   // 전체 알림이 하나라도 섞이면 전체
      if(!only || pend.only) pend.fallback=fallback; }
    else { pend={keys:[k], only, fallback}; armed=true; docs().forEach(d=>d.addEventListener('click', go, true)); } };
  const docs = () => { const a=[document]; try{ if(window.top!==window && window.top.document) a.push(window.top.document); }catch(_){} return a; };   // 첫 화면의 보이지 않는 과업 계산 창: 바깥 화면을 누를 때
  const disarm = () => { docs().forEach(d=>{ try{ d.removeEventListener('click', go, true); }catch(_){} }); pend=null; armed=false; };
  const go = e => { const p=pend; if(!p) return;
    if(e && e.target && e.target.closest && e.target.closest('#syPopGuide,.sy-popbar')) return;   // 허용 안내를 누를 때는 알림 창을 열지 않음
    disarm();
    try{ const ks=p.keys.filter(x=>!seen(x)); if(!ks.length) return;   // 그사이 다른 탭이 띄웠으면 또 띄우지 않음
      const q=p.only ? '&only='+encodeURIComponent(p.only.join(',')) : '', v=e && e.view, ok = openWin(v, q) || (v!==window && openWin(null, q)) || (v!==topWin() && openWin(topWin(), q));
      ks.forEach(mark); if(!ok && p.fallback) p.fallback(); }catch(_){} };
  const LS='sy_alert_times', DEF=[480,660,780,1020];
  const clean = a => [...new Set((a||[]).map(Number).filter(n=>Number.isFinite(n) && n>=0 && n<1440))].sort((x,y)=>x-y);
  const times = () => { try{ const a=JSON.parse(localStorage.getItem(LS)||'null'); if(Array.isArray(a)) return clean(a); }catch(_){} return DEF.slice(); };
  const set = a => { const L=clean(a); try{ localStorage.setItem(LS, JSON.stringify(L)); }catch(_){} return L; };
  const hm = n => `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
  const say = n => { const h=Math.floor(n/60), m=n%60, ap=h<12?'오전':'오후', hh=h%12||12; return `${ap} ${hh}시${m?` ${m}분`:''}`; };
  const label = (L=times()) => L.length ? L.map(say).join(' · ') : '알림 끔';
  // 지금 시각이 지난 마지막 알림 시각의 이름 (예전 기록과 같게 정시는 「8」, 그 밖은 분 「510」) · 없으면 null
  const slot = d => { const m=d.getHours()*60+d.getMinutes(), t=times().filter(x=>m>=x).pop(); return t==null ? null : String(t%60 ? t : t/60); };
  // 과업 시각 알림 (2026-12-01 · 나의 할일 설정 「시각 알림」): 시각을 넣은 과업을 그 시각 몇 분 전에 알림 — 사람마다 하나 (0 = 정각) · 이 컴퓨터(sy_alert_lead) + 공유 기록(내 개인업무목록 줄의 alertLead)
  const LEAD_LS='sy_alert_lead', LEAD_DEF=10, LEADS=[0,5,10,15,30,60];
  const lead = () => { try{ const v=localStorage.getItem(LEAD_LS); if(v!=null && LEADS.includes(+v)) return +v; }catch(_){} return LEAD_DEF; };
  const setLead = v => { v=LEADS.includes(+v) ? +v : LEAD_DEF; try{ localStorage.setItem(LEAD_LS, String(v)); }catch(_){} return v; };
  const leadSay = v => v ? (v>=60 ? `${v/60}시간 전` : `${v}분 전`) : '정각';
  // 그 과업의 알림을 띄울 때가 됐나: day = 그 과업의 날(오늘이어야) · time = 'HH:MM' · 이미 지난 시각도 (안 끝냈으면) 한 번
  const timedDue = (day, time, now=new Date()) => { const t=/^(\d\d):(\d\d)$/.exec(time||''); if(!t) return false; const today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
    return day===today && now.getHours()*60+now.getMinutes() >= (+t[1])*60+(+t[2])-lead(); };
  // 시각이 지난 뒤 다시 알림 (2026-12-04 · 운영팀 「알림 시각이 지난 후에는 10분 단위로 · 개인이 설정 · 나의 할일 설정에」): 안 끝낸 과업은 그 시각부터 정한 간격마다 다시 (0 = 다시 안 함)
  //  사람마다 하나 · 이 컴퓨터(sy_alert_again) + 공유 기록(내 개인업무목록 줄의 alertAgain) · timedRep = 그 시각에서 간격이 몇 번 지났나(0 = 아직) — 알림 기록 이름 「…@시각#번」(js/group/15-lock-popups.js timedKey)
  const AGAIN_LS='sy_alert_again', AGAIN_DEF=10, AGAINS=[0,5,10,15,20,30,60];
  const again = () => { try{ const v=localStorage.getItem(AGAIN_LS); if(v!=null && AGAINS.includes(+v)) return +v; }catch(_){} return AGAIN_DEF; };
  const setAgain = v => { v=AGAINS.includes(+v) ? +v : AGAIN_DEF; try{ localStorage.setItem(AGAIN_LS, String(v)); }catch(_){} return v; };
  const againSay = v => v ? (v>=60 ? `${v/60}시간마다` : `${v}분마다`) : '다시 안 함';
  const timedRep = (time, now=new Date()) => { const t=/^(\d\d):(\d\d)$/.exec(time||''), a=again(); if(!t || !a) return 0; const d=now.getHours()*60+now.getMinutes()-((+t[1])*60+(+t[2])); return d>0 ? Math.floor(d/a) : 0; };
  const openWin = (from, q) => { let w=null; try{ w=(from||window).open(new URL('group.html?alert=1'+(q||''), location.href).href, 'sy_alert', 'width=760,height=560,resizable=yes,scrollbars=yes'); }catch(_){} if(w){ try{ w.focus(); }catch(_){} } return !!w; };
  // 내가 맡은 고객 견적 요청 (나의 할일 메인의 「고객 견적 요청」과 같은 기준 · 단체 화면이 받아 이 브라우저에 적어 둔 것 sy_my_quotereq)
  const quoteReqs = me => { try{ const q=JSON.parse(localStorage.getItem('sy_my_quotereq')||'null')||{}; return me && (!(q.owners||[]).length || q.owners.includes(me)) ? (q.items||[]) : []; }catch(_){ return []; } };
  return Object.freeze({ DEF, times, set, hm, say, label, slot, openWin, show, keyNow, seen, mark, quoteReqs, guide, mobile, popState, popCheck, popCheckSoon, LEADS, lead, setLead, leadSay, timedDue, AGAINS, again, setAgain, againSay, timedRep });
})();
// ▣ js/common/08-ui-pickers.js — 화면 공통 동작 ①: 팝업 막힘 안내 줄 · 전화번호 칸(data-tel) · 마감 날짜 + 알림 시각 고르기 · 담당 여러 명 고르기 창 · 「다른 팀 보기…」
// ===== 팝업이 막혀 있으면 화면 아래 가운데 안내 줄 (2026-12-02 · 운영팀 「클로드처럼 하단에」 · 「팝업이 잘 뜨면 · 허용했는지 체크 · 안 됐으면 안내」) =====
//  로그인한 사람 · PC(휴대폰 폭 아님) · 맨 바깥 화면(팝업 · 계산 창 안 아님) · 알림 창 · 예약 현황 공유 · 고객 견적 요청 화면 아님 · 이 브라우저의 팝업이 막혀 있을 때(SY_ALERT.popState)
//  아직 모르면(처음) 화면을 연 뒤 사람이 누르지 않은 때 한 번 열어 봄(popCheck — 허용돼 있으면 작은 창이 잠깐 열렸다 닫힘 · 그 뒤로는 재지 않음) · 막혀 있으면 화면을 열 때마다 다시 재어 허용하면 바로 사라짐
//  「허용 방법」 = 크롬 · 엣지 안내 창(SY_ALERT.guide) · × = 오늘은 그만 (sy_popbar_day)
(function(){
  const DAY_LS='sy_popbar_day', today=()=>{ const d=new Date(); return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`; };
  //  2026-12-04 운영팀 「이 안내는 PC 에서만 · 휴대폰은 팝업이 아니라 화면 안 모달」: 휴대폰(SY_ALERT.mobile — 과업 알림을 모달로 띄우는 것과 같은 판단) · 좁은 창(폭 700 아래 = 휴대폰 모양)이면 안내도 · 팝업 검사(창을 열어 봄)도 안 함
  const place = () => { try{ return window.top===window && !/[?&](alert|book|embed|engine)=/.test(location.search) && !/(\/document\/request|\/apply|\/gdoc)\.html$/.test(location.pathname) && !SY_ALERT.mobile() && innerWidth>=700; }catch(_){ return false; } };
  const want = () => { try{ return place() && !!SY.user() && !SY_TEAM.noMy() && SY_ALERT.popState()==='no' && localStorage.getItem(DAY_LS)!==today(); }catch(_){ return false; } };
  let bar=null;
  const hide = () => { if(bar){ bar.remove(); bar=null; } };
  const paint = () => { if(!want()){ hide(); return; }
    if(!bar){ bar=document.createElement('div'); bar.className='sy-popbar'; bar.setAttribute('role','status'); document.body.appendChild(bar);
      bar.innerHTML = `<svg class="nb-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 9h18M9 13l6 5M15 13l-6 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
        + `<div class="nb-body"><div class="nb-msg">과업 알림 창(팝업)이 막혀 있어 다른 탭을 보고 있을 때 알림이 뜨지 않습니다.</div>`
        + `<button type="button" class="btn primary sm" data-nbgo>허용 방법</button></div>`
        + `<button type="button" class="win-x in-row" title="닫기" aria-label="닫기" data-nbx>×</button>`; } };
  document.addEventListener('click', e=>{ const t=e.target.closest && e.target.closest('.sy-popbar [data-nbgo],.sy-popbar [data-nbx]'); if(!t) return;
    if(t.dataset.nbx!=null){ try{ localStorage.setItem(DAY_LS, today()); }catch(_){} hide(); return; }
    SY_ALERT.guide(); });
  const start = () => { if(!place()) return;
    paint(); setInterval(paint, 30000);   // 같은 탭에서 로그인 · 로그아웃해도
    addEventListener('sy-popup', paint); document.addEventListener('sy-teams', paint); document.addEventListener('sy-teamdata', paint);   // 관리자 계정(SY_TEAM.noMy)은 과업 알림이 없어 이 안내도 없음 (2026-12-16)
    addEventListener('storage', e=>{ if(e.key==null || /sy_user|sy_popup_ok|sy_popbar_day/.test(e.key)) paint(); });   // 다른 탭에서 재거나 로그인 · ×
    let n=0; const t=setInterval(()=>{ n++; if(n>60){ clearInterval(t); return; } if(!SY.user() || SY_TEAM.noMy() || SY_ALERT.popState()==='yes'){ if(SY_ALERT.popState()==='yes') clearInterval(t); return; }   // 로그인하면 · 아직 모르거나 막혀 있으면 한 번 재어 봄
      if(document.hidden || !place()) return; const r=SY_ALERT.popCheck(); if(r!=null){ clearInterval(t); paint(); } }, 2000); };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', ()=>setTimeout(start, 1500)); else setTimeout(start, 1500);
})();
// ===== 전화번호 · 연락처 칸 공통 (2026-11-28 · 운영팀이 정한 화면 규칙 — CLAUDE.md 8절): 입력 칸에 data-tel 만 붙이면 됨 =====
//  ① 빈 칸을 누르면(들어가면) 010- 이 저절로 · 커서는 그 뒤  ② 치는 동안 - 를 저절로 (SY.phoneTyping — 02 · 031 · 1588 도 자릿수에 맞춰)  ③ 아무것도 더 안 치고 나가면 도로 비움 · 나갈 때 모양을 한 번 더 맞춤
//  값을 읽는 쪽은 그냥 el.value 를 읽으면 됨 (010- 만 든 채 저장을 누르는 경우만 SY.telBlank 로 거름). 예전부터 있던 칸(단체 · 개인 · 분실물)은 저마다 같은 동작을 따로 갖고 있어 그대로 둠
(function(){ const T = e => { const el=e.target; return el && el.matches && el.matches('input[data-tel]') && !el.readOnly && !el.disabled ? el : null; };
  document.addEventListener('focusin', e=>{ const el=T(e); if(!el || el.value) return; el.value='010-'; el.dataset.autop='1'; setTimeout(()=>{ try{ el.setSelectionRange(4,4); }catch(_){} }, 0); });
  document.addEventListener('input', e=>{ const el=T(e); if(!el) return; if(/^delete/.test(e.inputType||'')) delete el.dataset.autop; el.value=SY.phoneTyping(el, e.inputType); });
  document.addEventListener('focusout', e=>{ const el=T(e); if(!el) return; delete el.dataset.autop; if(SY.telBlank(el.value)){ el.value=''; return; } const f=SY.fmtPhone(el.value); if(f) el.value=f; });
})();
// ===== 마감 날짜 + 알림 시각 고르기 (2026-12-01 · 12-02 날짜 칸에 합침 · 12-02 오후 달력을 직접 그림) =====
//  운영팀 「브라우저 달력을 불러오면 시간 고르기가 달력 뒤로 가서 고를 수 없다 → 달력을 직접 그려서 날짜와 시간을 같이 입력」
//  ① 시각을 받는 날짜 칸(.dpick 에 data-timeok · SY.timeAttrs)을 누르면 브라우저 달력 대신 이 창: 위 = 달(‹ 2026년 12월 ›) · 날짜 칸 / 아래 = 시각(시각 없음 · 오전 12시 ~ 오후 11시 · 분 10분 단위) / 「확인」
//     날짜를 바꾸면 그 날짜 칸에 값을 넣고 input · change (그 화면이 예전처럼 저장) → 시각이 바뀌었으면 'sy-time' 이벤트 {ds:날짜 칸의 data-…, time:'14:30' 또는 ''}
//     data-nodue 가 있는 칸은 「마감 없음」(값을 비움 = 예전 달력의 「삭제」 · 단추 글자는 data-nonelab 으로 바꿈) · data-notime 이 있는 칸은 시각 줄 없이 날짜만 (2026-12-17 · 멤버관리 유효기간 「없음으로」)
//  ② 날짜 칸 옆 「14:30」(SY.timeBtn) · 반복 업무의 「12/2(수) 오늘」 글자: 옆에 날짜 칸이 있으면 같은 창, 없으면 시각만
//  화면 가운데 모달(뒤 가림 · 제목 · 오른쪽 위 ×) · ×(Esc · 뒤를 누름) = 바꾸지 않고 닫음
(function(){ let P=null;
  const pad = n => String(n).padStart(2,'0'), ymdOf = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  // 공휴일 = 빨간 글씨 (일요일처럼 · 2026-12-02) — 목록은 js/common/23-holidays.js SY_HOLI 한 곳(토 · 일이 아닌 날 · 2026-12-24 리팩토링 · 해마다 그 한 곳만 더함)
  const CP_HOLI = { has: v => SY_HOLI.wd.has(v) };   // 부를 때 읽음(SY_HOLI 는 이 파일보다 뒤 조각에서 만들어짐)
  window.syIsHoliday = v => CP_HOLI.has(String(v||''));   // 그 날(2026-12-25)이 공휴일인가 — 견적서 화면이 이용일에 맞는 품목만 보일 때 씀 (2026-12-14 · 토 · 일은 부르는 쪽이 따로 봄)
  const close = () => { if(!P) return; P.wrap.remove(); P=null; };
  const fire = (ds, time, el) => document.dispatchEvent(new CustomEvent('sy-time', {detail:{ds, time, el}}));
  // 2026-12-02 캘린더 일정: 날짜 칸에 data-trange 면 시각이 한 줄 「시간 [시][분] ~ [시][분]」 (24시간제 · 시작이 비면 하루 종일 · 끝은 없어도 됨 · 시작을 고르면 끝 = 1시간 뒤) — 값 '10:00' · '10:00~11:30' · data-ttitle = 창 제목
  //  (운영팀 「오전 오후를 나누지 말고 24시간제 · 시작을 누르면 +1시간으로 끝을 자동 · 시작과 끝을 한 줄에」 · 나의 할일의 알림 시각 한 줄은 그대로)
  const rangeOf = v => { const m=String(v||'').match(/^\s*(\d{1,2}):(\d{2})\s*(?:~\s*(\d{1,2}):(\d{2}))?\s*$/), f=(h,mi)=>SY.timeOk(`${pad(+h)}:${mi}`);
    if(!m || !f(m[1],m[2])) return ['','']; return [f(m[1],m[2]), m[3]!=null ? f(m[3],m[4]) : '']; };
  const rowHTML = (cur, lab, none, k, off, keep) => { const h=cur ? +cur.slice(0,2) : -1, mins=[0,10,20,30,40,50]; let m=cur ? +cur.slice(3) : 0;
    if(!keep) m=Math.floor(m/10)*10; else if(!mins.includes(m)){ mins.push(m); mins.sort((a,b)=>a-b); }   // 캘린더의 예전 값(10:05 등)은 그대로 보임
    return `<div class="cp-time"><span>${lab}</span><select data-cph${k} aria-label="${lab} 시"${off?' disabled':''}><option value="">${none}</option>${Array.from({length:24},(_,i)=>`<option value="${i}"${i===h?' selected':''}>${i<12?'오전':'오후'} ${i%12||12}시</option>`).join('')}</select>`
      + `<select data-cpm${k} aria-label="${lab} 분"${cur && !off?'':' disabled'}>${mins.map(x=>`<option value="${x}"${x===m?' selected':''}>${x ? x+'분' : '정각'}</option>`).join('')}</select></div>`; };
  const minsOf = cur => { const mins=[0,10,20,30,40,50], m=cur ? +cur.slice(3) : 0; if(!mins.includes(m)){ mins.push(m); mins.sort((a,b)=>a-b); } return mins; };   // 예전 값(10:05 등)은 그대로 보임
  const hSel = (k, cur, none, off, lab) => { const h=cur ? +cur.slice(0,2) : -1;
    return `<select data-cph${k} aria-label="${lab} 시"${off?' disabled':''}><option value="">${none}</option>${Array.from({length:24},(_,i)=>`<option value="${i}"${i===h?' selected':''}>${pad(i)}시</option>`).join('')}</select>`; };
  const mSel = (k, cur, off, lab) => { const m=cur ? +cur.slice(3) : 0;
    return `<select data-cpm${k} aria-label="${lab} 분"${cur && !off?'':' disabled'}>${minsOf(cur).map(x=>`<option value="${x}"${x===m?' selected':''}>${pad(x)}분</option>`).join('')}</select>`; };
  const timeHTML = (cur, range) => { if(!range) return rowHTML(cur, '알림', '시각 없음', '', false, false); const [a,b]=rangeOf(cur);
    return `<div class="cp-time cp-range"><span>시간</span>${hSel('', a, '하루 종일', false, '시작')}${mSel('', a, false, '시작')}<i>~</i>${hSel('2', b, '없음', !a, '끝')}${mSel('2', b, !a, '끝')}</div>`; };
  const readOne = (box, k) => { const h=box.querySelector(`[data-cph${k}]`).value; return h==='' ? '' : `${pad(+h)}:${pad(+box.querySelector(`[data-cpm${k}]`).value)}`; };
  // SY.timeSel 칸(span.sy-timesel): 「시」를 고르면 「분」이 켜짐 (위 SY.timeSel)
  document.addEventListener('change', e=>{ const t=e.target, b=t.matches && t.matches('.sy-timesel [data-cph]') && t.closest('.sy-timesel'); if(!b) return; const M=b.querySelector('[data-cpm]'); M.disabled = t.value==='';
    if(t.value==='' || !(b.dataset.tmin || b.dataset.tmax)) return;   // 범위(min · max)가 있으면 그 시에 고를 수 있는 분만 (이미 들어 있던 범위 밖 시각은 그 시를 다시 고르면 그대로)
    const p=n=>String(n).padStart(2,'0'), hh=p(+t.value), lo=b.dataset.tmin||'', hi=b.dataset.tmax||'', keep=b.dataset.tkeep||'', cur=+M.value||0;
    const ok=x=>{ const v=hh+':'+p(x); return v===keep || ((!lo || v>=lo) && (!hi || v<=hi)); }, ms=[0,10,20,30,40,50, ...(keep && keep.slice(0,2)===hh ? [+keep.slice(3)] : [])].filter((x,i,a)=>a.indexOf(x)===i).sort((a,b)=>a-b).filter(ok);
    M.innerHTML=ms.map(x=>`<option value="${x}">${p(x)}분</option>`).join(''); M.value=String(ms.includes(cur) ? cur : ms[0]); });
  const readTime = (box, range) => { const a=readOne(box, ''); if(!range || !a) return a; const b=readOne(box, '2'); return b && b>a ? `${a}~${b}` : a; };   // 끝이 시작보다 앞이면 끝은 뺌
  const gridHTML = () => { const {ym, sel}=P, co=!!(P.pick && P.pick.dataset.closedoff!=null), today=ymdOf(new Date()), [y,mo]=ym.split('-').map(Number), first=new Date(y, mo-1, 1), start=new Date(y, mo-1, 1-first.getDay());
    let h=`<div class="cp-head"><button type="button" data-cpmv="-1" aria-label="이전 달">‹</button><b>${y}년 ${mo}월</b><button type="button" data-cpmv="1" aria-label="다음 달">›</button></div><div class="cp-grid">`
      + ['일','월','화','수','목','금','토'].map((w,i)=>`<span class="cp-w${i===0?' sun':i===6?' sat':''}">${w}</span>`).join('');
    for(let i=0;i<42;i++){ const d=new Date(start); d.setDate(start.getDate()+i); const v=ymdOf(d);
      //  날짜 칸에 data-closedoff = 휴관일(SY_CLOSED) · 고를 수 있는 범위(min · max) 밖은 흐리게 막음 (고객 신청서 · 2026-12-22) · data-closedok="날짜 …" = 휴관일이어도 고를 수 있는 날(앞서 낸 날짜)
      const cl = co && window.SY_CLOSED && SY_CLOSED.has(v) && !String(P.pick.dataset.closedok||'').split(' ').includes(v), off = co && (cl || (P.pick.min && v<P.pick.min) || (P.pick.max && v>P.pick.max));
      h+=`<button type="button" class="cp-d${d.getMonth()!==mo-1?' out':''}${v===today?' today':''}${v===sel?' on':''}${d.getDay()===0 || CP_HOLI.has(v)?' sun':''}${off?' off':''}${cl?' closed':''}" data-cpd="${v}"${off?' disabled':''}${cl?' title="휴관" aria-label="'+d.getDate()+'일 휴관"':CP_HOLI.has(v)?' title="공휴일"':''}>${d.getDate()}${cl?'<i>휴관</i>':''}</button>`; }
    return h+'</div>'; };
  // 2026-12-02 저녁: 날짜 칸 아래에 붙여 띄우던 것 → 화면 가운데 모달(뒤 가림 · 제목 · 오른쪽 위 × · 운영팀 「모달로 뜨게」)
  // 날짜 + 시각 창 (pick = 날짜 칸 · 그 칸이 없으면 시각만)
  const open = (anchor, pick, ds, btn) => { close(); const range=ds.trange!=null, nt=ds.notime!=null, cur=nt ? '' : range ? rangeOf(ds.tval).filter(Boolean).join('~') : SY.timeOk(ds.tval), sel=pick ? (pick.value||'') : '';
    const title = ds.ttitle || (pick ? '마감 날짜 · 알림 시각' : '알림 시각');
    const wrap=document.createElement('div'); wrap.className='calmodal';
    const box=document.createElement('div'); box.className='calpop'+(pick?'':' only-time')+(range?' range':''); box.setAttribute('role','dialog'); box.setAttribute('aria-modal','true'); box.setAttribute('aria-label', title); box.tabIndex=-1;
    P={wrap, box, pick, ds, btn, cur, sel, range, ym:(sel||ymdOf(new Date())).slice(0,7)};
    const two = pick && pick.dataset.nodue!=null;   // 버튼이 하나(확인)면 × 옆으로 (CLAUDE.md 8절 · .win-top — 휴대폰은 아래 그대로)
    box.innerHTML = `<h2 class="cp-title">${SY.esc(title)}</h2><button type="button" class="win-x" title="닫기" aria-label="닫기" data-cpx>×</button>`
      + (pick ? `<div class="cp-cal">${gridHTML()}</div>` : '') + (nt && pick ? '' : timeHTML(cur, range))
      + `<div class="cp-foot row-btns${two?'':' win-top'}">${two ? `<button type="button" class="btn" data-cpnone>${SY.esc(pick.dataset.nonelab||'마감 없음')}</button>` : ''}<button type="button" class="btn primary" data-cpok>확인</button></div>`;
    wrap.appendChild(box); document.body.appendChild(wrap);
    (box.querySelector('.cp-d.on') || box.querySelector('[data-cph]') || box).focus(); };
  const findPick = b => { const ok = x => x && x.dataset.timeok!=null ? x : null;
    return ok(b.parentElement && b.parentElement.querySelector('.dpick[data-timeok]')) || ok(b.previousElementSibling && b.previousElementSibling.querySelector && b.previousElementSibling.querySelector('.dpick[data-timeok]')); };
  // 날짜 칸: 브라우저 달력 대신 (그 화면의 달력 여는 동작보다 먼저 받음 — 문서 맨 위 capture 에서 멈춤)
  const dtxtPick = t => { const p=t && t.parentElement && t.parentElement.querySelector('.dpick'); return p && p.dataset.timeok!=null && !t.dataset.editing ? p : null; };
  ['mousedown','click'].forEach(ev=>document.addEventListener(ev, e=>{ const t=e.target.closest && e.target.closest('.dtxt'), p=dtxtPick(t); if(!p) return;
    e.preventDefault(); e.stopPropagation(); if(ev==='click'){ if(P && P.pick===p) close(); else open(t.closest('.dbox')||t, p, {...p.dataset}, null); } }, true));
  document.addEventListener('keydown', e=>{ const t=e.target.closest && e.target.closest('.dtxt'), p=dtxtPick(t); if(!p || !['Enter',' ','ArrowDown'].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); open(t.closest('.dbox')||t, p, {...p.dataset}, null); }, true);
  // 「14:30」 · 반복 업무의 날짜 글자
  document.addEventListener('click', e=>{ const b=e.target.closest && e.target.closest('.timepick'); if(!b) return; e.preventDefault(); e.stopPropagation(); if(P && P.btn===b){ close(); return; }
    const p=findPick(b); open(p ? (p.closest('.dbox')||b) : b, p, {...(p ? p.dataset : b.dataset), tval:b.dataset.tval||''}, b); }, true);
  document.addEventListener('mousedown', e=>{ if(P && !P.box.contains(e.target) && !(e.target.closest && e.target.closest('.timepick,.dtxt'))) close(); }, true);
  document.addEventListener('change', e=>{ const t=e.target; if(!P || !(t.matches && t.matches('.calpop select'))) return; const B=P.box, q=s=>B.querySelector(s);
    if(t.matches('[data-cph]')) q('[data-cpm]').disabled = t.value==='';
    if(t.matches('[data-cph2]')) q('[data-cpm2]').disabled = t.value==='';
    if(!P.range) return;
    if(t.matches('[data-cph2],[data-cpm2]')){ P.autoEnd=false; return; }   // 끝을 손으로 고르면 그다음부터는 그대로
    const h2=q('[data-cph2]'), m2=q('[data-cpm2]'), a=readOne(B, '');
    if(!a){ h2.value=''; h2.disabled=true; m2.disabled=true; return; }   // 하루 종일이면 끝도 막음
    h2.disabled=false; const b=readOne(B, '2');
    if(P.autoEnd || !b || b<=a){ const H=+a.slice(0,2)+1, M=+a.slice(3); P.autoEnd=true;   // 시작을 고르면 끝 = 1시간 뒤 (23시대면 끝 없음)
      if(H>23){ h2.value=''; m2.disabled=true; return; }
      if(![...m2.options].some(o=>+o.value===M)) m2.add(new Option(pad(M)+'분', String(M)));
      h2.value=String(H); m2.value=String(M); m2.disabled=false; } });
  document.addEventListener('click', e=>{ if(!P || !(e.target.closest && e.target.closest('.calpop'))) return; const T=e.target;
    if(T.closest('[data-cpx]')){ e.preventDefault(); close(); return; }
    const mv=T.closest('[data-cpmv]'); if(mv){ e.preventDefault(); const [y,m]=P.ym.split('-').map(Number), d=new Date(y, m-1+(+mv.dataset.cpmv), 1); P.ym=ymdOf(d).slice(0,7); P.box.querySelector('.cp-cal').innerHTML=gridHTML(); return; }
    const dd=T.closest('[data-cpd]'); if(dd){ e.preventDefault(); if(dd.disabled) return; P.sel=dd.dataset.cpd; if(P.sel.slice(0,7)!==P.ym) P.ym=P.sel.slice(0,7); P.box.querySelector('.cp-cal').innerHTML=gridHTML(); P.box.querySelector(`[data-cpd="${P.sel}"]`)?.focus(); return; }
    const ok=T.closest('[data-cpok]'), none=T.closest('[data-cpnone]'); if(!ok && !none) return; e.preventDefault();
    //  창을 연 사이 그 화면이 다시 그려졌으면(30초마다 받기 등) 같은 이름의 날짜 칸을 다시 찾음 — 떨어져 나간 칸에 넣으면 저장되지 않음
    let {pick}=P; const {ds, btn, cur, sel}=P, same = x => Object.keys(ds).every(k=>k==='tval' || k==='dbox' || x.dataset[k]===ds[k]) && (!pick.id || x.id===pick.id);
    if(pick && !pick.isConnected) pick=[...document.querySelectorAll('.dpick[data-timeok]')].find(same) || pick;
    const oldDate=pick ? (pick.value||'') : '', t=none || !P.box.querySelector('[data-cph]') ? cur : readTime(P.box, P.range), date = none ? '' : sel, range=P.range;
    close();
    if(pick && date!==oldDate && (date || none)){ pick.value=date; pick.dispatchEvent(new Event('input', {bubbles:true})); pick.dispatchEvent(new Event('change', {bubbles:true})); }
    if(none ? cur : (t!==cur && (!pick || date))) fire(ds, none ? '' : t, btn); });   // 마감 없음 = 시각도 뺌
  document.addEventListener('sy-closed', ()=>{ const c=P && P.pick && P.box.querySelector('.cp-cal'); if(c) c.innerHTML=gridHTML(); });   // 휴관일을 늦게 받으면 열린 달력을 다시 그림
  document.addEventListener('keydown', e=>{ if(P && e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); close(); } }, true);
})();
// ===== 담당 여러 명 고르기 (2026-11-30 · SY.whoBtn 이 만든 단추): 누르면 단추 아래에 멤버 체크 목록 · 맨 위 「○○ (기본)」(있을 때) = 아무도 안 고름 =====
//  「확인」 또는 목록 바깥을 누르면 고른 것이 바뀐 때만 'sy-who' 이벤트 · Esc = 바꾸지 않고 닫음 · data-wneed 면 한 명 이상이어야 닫힘
(function(){ let P=null;
  const wall = btn => { try{ return SY.noAdm(JSON.parse(btn.dataset.wall||'[]')); }catch(_){ return []; } };   // 관리자 계정은 후보에서 뺌 (2026-12-11)
  //  내 팀만 보이는 단추(data-wmine)에서 아직 안 보이는 다른 팀 멤버 — 「다른 팀 보기」를 누르면 목록에 더함 (2026-12-05)
  const isMine = btn => btn.dataset.wmine!=null || btn.dataset.wfree!=null;   // 내 팀만 (기본 · 또는 볼 수 있는 팀이 안 정해진 메뉴)
  const mineMore = (btn, shown) => !isMine(btn) ? [] : wall(btn).filter(n=>!shown.includes(n));
  const rows = (btn, all, names, sel) => { const esc=SY.esc, what=btn.dataset.wwhat||'', mn=isMine(btn), A=mn ? wall(btn) : [];
    return all.map(n=>`<label><input type="checkbox" data-wn="${esc(n)}"${sel.includes(n)?' checked':''}><span>${esc(n)}${names.includes(n) || what ? '' : ' ('+esc(mn ? (A.includes(n) ? '다른 팀' : '멤버 아님') : (btn.dataset.wout||'멤버 아님'))+')'}</span></label>`).join('')
      || `<p class="wp-none">${what ? esc(what)+'이(가) 없습니다' : '멤버가 없습니다'}</p>`; };
  const close = apply => { if(!P) return; const {box, btn, ds, start}=P; P=null; box.remove();
    if(!apply) return; const list=[...box.querySelectorAll('input[data-wn]:checked')].map(x=>x.dataset.wn);
    if(ds.wneed && !list.length) return; if(JSON.stringify(list)===JSON.stringify(start)) return;
    document.dispatchEvent(new CustomEvent('sy-who', {detail:{ds, list, el:btn}})); };
  const open = btn => { if(btn.dataset.wteam!=null || btn.dataset.wmine!=null) SY.whoTeam(btn);   // 볼 수 있는 팀으로 좁힌 후보를 지금 팀 자료로 다시 (whoBtn team)
    let sel=[], names=[]; try{ sel=JSON.parse(btn.dataset.wsel||'[]'); names=JSON.parse(btn.dataset.wnames||'[]'); }catch(_){}
    const all=[...new Set([...names, ...sel])], def=btn.dataset.wdef||'', what=btn.dataset.wwhat||'', esc=SY.esc;   // what = 담당이 아닌 것을 고를 때의 이름 (2026-12-04 · 팀 — whoBtn 의 what)
    const box=document.createElement('div'); box.className='whopop'; box.setAttribute('role','dialog'); box.setAttribute('aria-label',(what||'담당')+' 고르기');
    box.innerHTML = (def && !btn.dataset.wneed ? `<label class="wp-def"><input type="checkbox" data-wdefck${sel.length?'':' checked'}><span>${esc(def)} (기본)</span></label>` : '')
      + `<div class="wp-list">${rows(btn, all, names, sel)}</div>`
      + `<div class="wp-foot">${mineMore(btn, all).length ? '<button type="button" class="btn sm" data-wmore>다른 팀 보기</button>' : ''}<button type="button" class="btn sm primary" data-wok>확인</button></div>`;
    document.body.appendChild(box);
    const r=btn.getBoundingClientRect(), bw=box.offsetWidth, bh=box.offsetHeight;
    box.style.left=Math.max(8, Math.min(r.left, innerWidth-bw-8))+'px'; box.style.top=(r.bottom+bh+8>innerHeight && r.top-bh-4>8 ? r.top-bh-4 : r.bottom+4)+'px';
    P={box, btn, ds:{...btn.dataset}, start:sel.slice()}; (box.querySelector('input:checked')||box.querySelector('input'))?.focus(); };
  document.addEventListener('click', e=>{ const b=e.target.closest && e.target.closest('.whopick'); if(!b) return; e.preventDefault(); e.stopPropagation(); const was=P && P.btn===b; close(true); if(!was && !b.disabled) open(b); }, true);
  document.addEventListener('mousedown', e=>{ if(P && !P.box.contains(e.target) && !(e.target.closest && e.target.closest('.whopick'))) close(true); }, true);
  document.addEventListener('change', e=>{ if(!P || !P.box.contains(e.target)) return; const t=e.target;
    if(t.dataset.wdefck!=null && t.checked) P.box.querySelectorAll('input[data-wn]').forEach(x=>{ x.checked=false; });
    if(t.dataset.wn!=null && t.checked && P.btn.dataset.wone) P.box.querySelectorAll('input[data-wn]').forEach(x=>{ if(x!==t) x.checked=false; });   // 한 명만 (whoBtn one)
    if(t.dataset.wn!=null){ const d=P.box.querySelector('[data-wdefck]'); if(d) d.checked=!P.box.querySelector('input[data-wn]:checked'); } });
  document.addEventListener('click', e=>{ if(P && e.target.closest && e.target.closest('.whopop [data-wok]')){ e.preventDefault(); close(true); } });
  document.addEventListener('click', e=>{ const m=P && e.target.closest && e.target.closest('.whopop [data-wmore]'); if(!m) return; e.preventDefault();   // 다른 팀 보기 — 체크는 그대로 두고 모두
    const L=P.box.querySelector('.wp-list'), on=[...L.querySelectorAll('input[data-wn]:checked')].map(x=>x.dataset.wn), shown=[...L.querySelectorAll('input[data-wn]')].map(x=>x.dataset.wn);
    const A=wall(P.btn), all=[...new Set([...shown, ...A])]; L.innerHTML=rows(P.btn, all, A, on); m.remove(); (L.querySelector('input:checked')||L.querySelector('input'))?.focus(); });
  document.addEventListener('keydown', e=>{ if(P && e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); close(false); } }, true);
  addEventListener('scroll', e=>{ if(P && !P.box.contains(e.target)) close(true); }, true); addEventListener('resize', ()=>close(true));
})();
// ===== 고르기 칸의 「다른 팀 보기…」 (2026-12-05 · SY.teamPick): 고르면 나머지 멤버를 그 칸에 더하고 앞 값으로 되돌림 · 칸을 다시 펼침 =====
(function(){
  const prev = e => { const s=e.target; if(s && s.tagName==='SELECT' && s.querySelector('option[value="__allteam"]')) s.dataset.syPrev=s.value; };
  document.addEventListener('focusin', prev, true); document.addEventListener('pointerdown', prev, true);
  document.addEventListener('input', e=>{ const s=e.target; if(s && s.tagName==='SELECT' && s.value==='__allteam') e.stopImmediatePropagation(); }, true);   // change 앞에 오는 input 도 화면에 가지 않게
  document.addEventListener('change', e=>{ const s=e.target; if(!s || s.tagName!=='SELECT') return; if(s.value!=='__allteam'){ if(s.dataset.syPrev!=null) s.dataset.syPrev=s.value; return; } e.stopImmediatePropagation();
    const o=s.querySelector('option[value="__allteam"]'); let A=[]; try{ A=JSON.parse(o.dataset.all||'[]'); }catch(_){}
    const has=new Set([...s.options].map(x=>x.value)); A.filter(n=>!has.has(n)).forEach(n=>{ const x=document.createElement('option'); x.value=n; x.textContent=n; s.insertBefore(x, o); });
    const back = s.dataset.syPrev!=null ? s.dataset.syPrev : ([...s.options].find(x=>x.defaultSelected)||{}).value;   // 앞 값을 못 적었으면 처음 그린 값
    o.remove(); s.value=back==null ? '' : back; if(s.selectedIndex<0) s.selectedIndex=0;
    try{ s.showPicker(); }catch(_){} }, true);
})();
// ▣ js/common/09-ui-paste-tip-fit.js — 화면 공통 동작 ②: 붙여 넣을 때 앞뒤 빈칸 없애기 · 말풍선(title) · 알림 단추(종) · 화면 맞춤(sy-fit)
// ===== 붙여 넣을 때 앞뒤 빈칸 없애기 (2026-12-03 · 헌법 열넷): 모든 글자 칸에 저절로 — 화면에서 따로 할 일 없음 =====
//  대상 = input(text · search · tel · email · url · number · type 없음) · textarea · contenteditable — 읽기 전용 · 꺼진 칸 · 비밀번호 · 파일 칸은 뺌
//  다른 곳(전산 · 엑셀 · 메일)에서 복사한 글의 맨 앞 · 맨 뒤 빈칸만 SY.trimEdge 로 빼고 커서 자리에 넣음 · 가운데 빈칸 · 줄바꿈은 그대로 · 빼낼 것이 없으면 브라우저에 맡김
//  execCommand('insertText') = 되돌리기(Ctrl+Z) 되고 input 이벤트가 나감(저장 · 노란 점 · 전화 모양) · 안 되면 setRangeText + input 이벤트
//  빼려면 칸(이나 감싼 상자)에 data-notrim · 화면이 먼저 처리한 붙여넣기(사진 붙여넣기 등 preventDefault)는 건드리지 않음 — 그래서 window 에서 맨 나중에 받음
  // 메일 글의 빈 줄이 세 배로 들어가는 것 막기 (2026-12-04 운영팀 「메일을 붙여넣을 때 길게 enter 가 쳐져 · 원문은 안 그래」):
  //  웹 메일은 줄마다 <p>(위아래 여백 0) · 빈 줄은 &nbsp; 만 든 <p> 로 씀 → 브라우저가 글자로 바꿀 때 <p> 마다 빈 줄을 하나 더 넣어 「A ⏎ ⏎ (빈칸) ⏎ ⏎ B」(빈 줄 1 → 3)
  //  그래서 글자에 빈 줄이 둘 넘게 이어지면(빈칸만 든 줄 포함) 함께 온 HTML 을 화면에 보이는 대로 줄로 바꿔 씀: 여백 없는 <p> · <div> = 줄 하나 · 여백 있는 <p>(보통 문단) = 빈 줄 하나 · <br> = 줄
  //  HTML 은 스크립트가 돌지 않는 숨은 창(sandbox)에 넣어 모양(<style> 포함)만 읽음 · 그림 · 바깥 주소는 부르지 않음 · 띄어쓰기 · 글자가 원래 글과 하나라도 다르면 원래 글 그대로
const SY_PASTE_BLANKS=/\n[ \t 　]*\n[ \t 　]*\n/;
function syHtmlText(html){ try{ let fr=syHtmlText.fr;
    if(!fr){ fr=syHtmlText.fr=document.createElement('iframe'); fr.setAttribute('sandbox','allow-same-origin'); fr.setAttribute('aria-hidden','true'); fr.tabIndex=-1;
      fr.style.cssText='position:fixed;left:-10000px;top:0;width:800px;height:10px;border:0;visibility:hidden'; document.body.appendChild(fr); }
    const doc=fr.contentDocument; if(!doc || !doc.body) return null;
    const src=new DOMParser().parseFromString(String(html).replace(/url\s*\(/gi,'x-url('), 'text/html');
    src.querySelectorAll('script,iframe,frame,object,embed,link,img,picture,video,audio,source,meta,base,form,svg,canvas').forEach(n=>n.remove());
    src.querySelectorAll('*').forEach(n=>[...n.attributes].forEach(a=>{ if(/^on|^(src|srcset|href|action|background)$/i.test(a.name)) n.removeAttribute(a.name); }));
    doc.head.innerHTML=[...src.querySelectorAll('style')].map(s=>s.outerHTML).join(''); src.querySelectorAll('style').forEach(s=>s.remove());
    doc.body.innerHTML=src.body ? src.body.innerHTML : ''; const W=fr.contentWindow;
    const out=[]; let line='';   // out = 글 조각 · 숫자 = 그 자리에 필요한 줄바꿈 수
    const brk = n => { out.push(line); line=''; out.push(n); };
    const walk = node => { for(const c of node.childNodes){
      if(c.nodeType===3){ const cs=W.getComputedStyle(c.parentElement), pre=/^pre/.test(cs.whiteSpace); let s=c.data;
        if(!pre){ s=s.replace(/[ \t\r\n\f]+/g,' '); if(!line || /[ ]$/.test(line)) s=s.replace(/^ /,''); } else s=s.replace(/\r\n?/g,'\n');
        if(pre && s.includes('\n')){ const p=s.split('\n'); p.forEach((x,i)=>{ if(i) brk(1); line+=x; }); } else line+=s; continue; }
      if(c.nodeType!==1) continue; const cs=W.getComputedStyle(c), d=cs.display; if(d==='none') continue;
      if(c.tagName==='BR'){ brk(1); continue; }
      if(d==='table-cell'){ if(c.previousElementSibling) line+='\t'; walk(c); continue; }
      if(/^(inline|contents|ruby)/.test(d)){ walk(c); continue; }   // 글 속 꾸밈(굵게 · 색 · 링크) = 같은 줄
      const fs=parseFloat(cs.fontSize)||16, gap=x=>parseFloat(x)>=fs*0.5;   // 위아래 여백이 글자 반 이상이면 빈 줄 하나
      brk(gap(cs.marginTop)?2:1); walk(c); brk(gap(cs.marginBottom)?2:1); } };
    walk(doc.body); out.push(line); doc.body.innerHTML=''; doc.head.innerHTML='';
    let txt='', need=0, started=false;
    for(const x of out){ if(typeof x==='number'){ need=Math.max(need,x); continue; } if(x===''){ continue; }
      if(started) txt+='\n'.repeat(need); txt+=x; need=0; started=true; }
    return txt.split('\n').map(l=>{ l=l.replace(/ /g,' '); return /^[ \t　]*$/.test(l) ? '' : l.replace(/[ ]+$/,''); }).join('\n');
  }catch(_){ return null; } }
// SY.pasteText(clipboardData) = 붙여 넣을 글 — 메일 빈 줄 바로잡기 → 줄바꿈 \r\n · \r 을 \n 으로 → 맨 앞 · 맨 뒤 빈칸 빼기 (붙여넣기를 직접 처리하는 화면도 이것을 씀)
function syPasteText(cd){ if(!cd) return ''; let t=String(cd.getData('text/plain')||'').replace(/\r\n?/g,'\n');
    if(SY_PASTE_BLANKS.test(t)){ const h=cd.getData('text/html'); if(h){ const v=syHtmlText(h), sq=s=>s.replace(/[\s 　​-‍⁠﻿]+/g,'');
      if(v!=null && sq(v)===sq(t)) t=v; } }   // 글자가 하나라도 다르면 쓰지 않음
    return SY.trimEdge(t); }
(function(){ const TXT=/^(text|search|tel|email|url|number)$/;
  const target = el => { if(!el || el.nodeType!==1 || el.readOnly || el.disabled || el.closest('[data-notrim]')) return null;
    if(el.tagName==='TEXTAREA') return el; if(el.tagName==='INPUT') return TXT.test(el.type) ? el : null;
    const ce=el.closest('[contenteditable]'); return ce && ce.isContentEditable ? ce : null; };
  addEventListener('paste', e=>{ if(e.defaultPrevented || !e.clipboardData) return; const el=target(e.target); if(!el) return;
    const raw=e.clipboardData.getData('text/plain'); if(!raw) return; const t=SY.pasteText(e.clipboardData); if(t===raw.replace(/\r\n?/g,'\n')) return;   // 바꿀 것이 없으면 브라우저 그대로 (\r\n 은 브라우저도 줄 하나로 넣음)
    e.preventDefault(); if(!t) return; let ok=false; try{ ok=document.execCommand('insertText', false, t); }catch(_){}
    if(ok) return;
    if(el.isContentEditable){ const s=getSelection(); if(!s.rangeCount) return; const r=s.getRangeAt(0); r.deleteContents(); const n=document.createTextNode(t); r.insertNode(n); r.setStartAfter(n); r.collapse(true); s.removeAllRanges(); s.addRange(r); }
    else { try{ el.setRangeText(t, el.selectionStart, el.selectionEnd, 'end'); }catch(_){ el.value=t; } }   // number · email 은 커서 자리를 못 읽음 → 칸 전체
    el.dispatchEvent(new Event('input', {bubbles:true})); });
})();
// ===== 말풍선 (2026-12-03 · 헌법 열다섯): title="글" 이 있는 모든 요소에 저절로 — 화면에서 따로 할 일 없음 · 모양은 css/menu.css 「말풍선」 =====
//  마우스를 올리면(키보드 초점도) 0.3초 뒤 공통 말풍선 · 올린 동안만 title 을 data-sy-title 로 잠시 옮겨 브라우저 기본 말풍선이 겹치지 않게 · 떠나면 되돌림
//  올린 동안 화면이 title 을 바꾸면(상태에 따라 바뀌는 단추) 그 글로 바뀜 · 비우면 사라짐 · aria-label 은 건드리지 않음 · 이벤트는 document 에 하나씩
//  터치(휴대폰)는 띄우지 않음 · 빼려면 data-notip (브라우저 기본 그대로) · 아예 안 뜨게는 data-tipoff (브라우저 기본도 막음) · css/menu.css 를 안 읽는 화면(고객 견적 요청)은 저절로 꺼짐
(function(){ if(typeof document==='undefined') return;
  let tip=null, cur=null, timer=0, poll=0, mo=null, off=false, viaKey=false, pinned=false;
  const make = () => { if(tip || off) return tip; if(!document.body) return null;
    tip=document.createElement('div'); tip.className='sy-tip'; tip.hidden=true; tip.setAttribute('role','tooltip'); tip.setAttribute('data-html2canvas-ignore','');
    document.body.appendChild(tip); if(getComputedStyle(tip).position!=='fixed'){ tip.remove(); tip=null; off=true; } return tip; };
  const textOf = el => el.getAttribute('data-sy-title') || '';
  const restore = el => { if(!el) return; if(el.hasAttribute('data-sy-title')){ if(!el.hasAttribute('title')) el.setAttribute('title', el.getAttribute('data-sy-title')); el.removeAttribute('data-sy-title'); }
    if(el.hasAttribute('data-sy-al')){ el.removeAttribute(el.getAttribute('data-sy-al')); el.removeAttribute('data-sy-al'); } };
  const keepName = (el, t) => {   // title 을 빼 둔 동안에도 화면 읽기 프로그램이 같은 이름 · 설명을 읽게 (글자 없는 단추 = 이름 · 글자 있는 단추 = 설명)
    if(el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby')) return; const a=el.textContent.trim() ? 'aria-description' : 'aria-label';
    if(el.hasAttribute(a)) return; el.setAttribute(a, t); el.setAttribute('data-sy-al', a); };
  const place = () => { if(!tip || !cur) return; const r=cur.getBoundingClientRect(), W=innerWidth, H=innerHeight, M=8, G=8;
    tip.style.left='0px'; tip.style.top='0px'; tip.style.width=''; const w=Math.ceil(tip.getBoundingClientRect().width), h=tip.offsetHeight, cx=r.left+r.width/2;
    tip.style.width=w+'px';   // 오른쪽으로 옮겨도 폭이 줄어 줄이 꺾이지 않게
    let x=Math.round(Math.min(Math.max(cx-w/2, M), Math.max(M, W-w-M))), below=r.top-h-G < M, y=below ? r.bottom+G : r.top-h-G;
    if(below && y+h > H-M) y=Math.max(M, H-h-M);
    tip.classList.toggle('below', below); tip.style.left=x+'px'; tip.style.top=Math.round(y)+'px';
    tip.style.setProperty('--tip-x', Math.round(Math.min(Math.max(cx-x, 10), w-10))+'px'); };
  const fade = () => { clearTimeout(timer); if(tip){ tip.classList.remove('on'); tip.hidden=true; } };   // 보이는 것만 숨김 — title 은 떠날 때까지 옮겨 둔 채(누른 뒤 기본 말풍선이 다시 뜨지 않게)
  const isHelp = el => !!(el && el.classList && el.classList.contains('sy-help'));   // 기능 설명 ? (헌법 열하나) — 설명은 SY.help 로 건 함수가 그때그때 만든 글(문단 · 목록)
  const helpHtml = el => { try{ return typeof el._syHelp==='function' ? String(el._syHelp()||'') : ''; }catch(_){ return ''; } };
  const mark = on => { if(isHelp(cur)){ cur.classList.toggle('on', on); cur.setAttribute('aria-expanded', String(on)); } };
  const hide = () => { fade(); clearInterval(poll); if(mo){ mo.disconnect(); mo=null; } mark(false); pinned=false; restore(cur); cur=null; };
  const show = () => { if(!cur || !cur.isConnected || !make()) return hide();
    if(isHelp(cur)){ const h=helpHtml(cur); if(!h.trim()) return; tip.innerHTML=h; tip.classList.add('rich'); }
    else { const t=textOf(cur); if(!t.trim()) return; tip.textContent=t; tip.classList.remove('rich'); }
    tip.hidden=false; place(); tip.classList.add('on'); };
  const watch = () => { clearInterval(poll); poll=setInterval(()=>{ if(!cur || !cur.isConnected || !cur.getClientRects().length || (!pinned && !(cur.matches(':hover') || (viaKey && cur===document.activeElement)))) hide(); else if(tip && !tip.hidden) place(); }, 400); };   // 다시 그려져 없어진 요소 · 닫힌 창 · 놓친 떠남
  const start = (el, key) => { if(el===cur){ if(key) viaKey=true; return; } hide(); if(off) return;
    if(isHelp(el)){ cur=el; viaKey=key; if(el.hasAttribute('title')) el.removeAttribute('title'); watch(); timer=setTimeout(show, 300); return; }
    const t=el.getAttribute('title') || el.getAttribute('data-sy-title'); if(!t || !t.trim()) return;   // 옮겨 둔 채 복사돼 다시 그려진 요소도
    cur=el; viaKey=key; el.setAttribute('data-sy-title', t); el.removeAttribute('title'); keepName(el, t);
    mo=new MutationObserver(()=>{ if(!cur || !cur.hasAttribute('title')) return; const n=cur.getAttribute('title'); cur.removeAttribute('title');
      if(!n.trim()){ cur.removeAttribute('data-sy-title'); const e=cur; hide(); e.setAttribute('title', n); return; }
      cur.setAttribute('data-sy-title', n); if(cur.hasAttribute('data-sy-al')) cur.setAttribute(cur.getAttribute('data-sy-al'), n); if(!tip || tip.hidden) return; tip.textContent=n; place(); });
    mo.observe(el, {attributes:true, attributeFilter:['title']});
    watch(); timer=setTimeout(show, 300); };
  //  2026-12-04 운영팀 「마우스가 금지이면 아예 툴팁도 안되게」: 마우스 모양이 금지(cursor:not-allowed — 막힌 칸 · 꺼진 단추 · 단체 화면의 남이 담당인 예약)인 곳에서는 띄우지 않음
  const banned = n => { try{ return !!(n && n.nodeType===1 && (n.closest('[data-tipoff]') || getComputedStyle(n).cursor==='not-allowed')); }catch(_){ return false; } };   // data-tipoff = 그 안은 말풍선이 아예 안 뜸(공통 · 브라우저 기본 모두 · 2026-12-31 홍보 기자 리스트 표)
  //  2026-12-24 운영팀 「전체를 나타내는 툴팁은 없애 줘 · 툴팁은 특정한 버튼들에만」: 창 · 상자 · 줄 · 카드 같은 넓은 자리에 걸린 title 은 띄우지 않음(브라우저 기본 말풍선도 — 아래 mute)
  //   내장 화면(iframe 등)의 title 은 화면 읽기 이름이라 말풍선이 아님 · 단추 · 링크 · 입력 칸은 크기와 상관없이 그대로
  const FRAME = /^(IFRAME|FRAME|OBJECT|EMBED)$/, CTRL = 'button,a[href],input,select,textarea,summary,[role="button"],.ic-btn,.btn';
  const wide = el => { if(FRAME.test(el.tagName)) return true; if(el.matches(CTRL)) return false;
    const r=el.getBoundingClientRect(); return r.height>120 || r.width*r.height>40000; };
  const find = n => { if(!n || !n.closest) return null; const h=n.closest('.sy-help'); if(h) return h;
    const el=n.closest('[title],[data-sy-title]'); return el && el!==document.documentElement && el!==document.body && !el.closest('[data-notip]') && !banned(n) && !banned(el) && !wide(el) ? el : null; };
  //  금지 자리에서는 브라우저 기본 말풍선도 안 뜨게: 올린 동안만 title 을 data-sy-mute 로 옮겨 두고, 떠나면 되돌림
  let muted=null; const unmute = () => { const m=muted; muted=null; if(m && m.hasAttribute('data-sy-mute')){ if(!m.hasAttribute('title')) m.setAttribute('title', m.getAttribute('data-sy-mute')); m.removeAttribute('data-sy-mute'); } };
  const mute = n => { const el=n && n.closest ? n.closest('[title]') : null; if(el===muted) return; if(el && FRAME.test(el.tagName)){ unmute(); return; } unmute(); if(!el || el===document.documentElement || el===document.body || el.closest('[data-notip]') || el.closest('.sy-help')) return;
    el.setAttribute('data-sy-mute', el.getAttribute('title')); el.removeAttribute('title'); muted=el; };
  document.addEventListener('pointerover', e=>{ if(e.pointerType==='touch' || pinned) return; if(muted && !muted.contains(e.target)) unmute();
    if(banned(e.target)){ if(cur && !viaKey) hide(); mute(e.target); return; }
    { const w=e.target.closest ? e.target.closest('[title]') : null; if(w && w!==document.body && w!==document.documentElement && !w.closest('[data-notip]') && !w.closest('.sy-help') && wide(w)){ if(cur && !viaKey) hide(); mute(e.target); return; } }
    const el=find(e.target); if(el) start(el, false); else if(cur && !viaKey && (!cur.contains(e.target) || banned(e.target))) hide(); }, true);
  addEventListener('blur', unmute);
  document.addEventListener('pointerout', e=>{ if(cur && !viaKey && !pinned && (!e.relatedTarget || !cur.contains(e.relatedTarget))) hide(); }, true);
  document.addEventListener('focusin', e=>{ if(pinned) return; const el=find(e.target); if(el && el===e.target && el.matches(':focus-visible')) start(el, true); else if(cur && viaKey) hide(); });
  document.addEventListener('focusout', e=>{ if(cur && viaKey && !pinned && e.target===cur) hide(); });
  document.addEventListener('pointerdown', e=>{ if(!cur) return; if(pinned && !cur.contains(e.target)) hide(); else fade(); }, true);
  document.addEventListener('click', e=>{ const b=e.target && e.target.closest ? e.target.closest('.sy-help') : null; if(!b) return;   // ? 를 누르면 말풍선이 붙어 있음(휴대폰은 이것뿐) · 다시 누르면 닫힘
    e.preventDefault(); if(pinned && cur===b){ hide(); return; } hide(); if(off) return; cur=b; pinned=true; mark(true); watch(); show(); });
  document.addEventListener('keydown', e=>{ if(!cur || !tip || tip.hidden) return; if(e.key==='Escape'){ if(pinned){ e.preventDefault(); e.stopPropagation(); hide(); } else fade(); } else if(viaKey && !pinned && e.key!=='Tab' && e.key!=='Enter' && e.key!==' ') fade(); }, true);
  addEventListener('scroll', ()=>{ if(!cur) return; if(pinned) place(); else fade(); }, true); addEventListener('blur', ()=>{ if(cur) hide(); });
})();
// ===== 알림 단추 (2026-12-04 · 헌법 스물둘): HTML 에 적어 둔 <button class="sy-bell"> 을 종 아이콘 「알림」으로 그림 — JS 로 만드는 것은 SY.bellBtn · 상태(꺼짐 · 말풍선)는 SY.bell(단추, {off, title}) =====
(function(){ const run = () => document.querySelectorAll('button.sy-bell').forEach(b=>{ if(!b.querySelector('svg')) SY.bell(b); });
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', run); else run(); })();
// ===== 화면 맞춤 (2026-12-05 · 헌법 스물다섯 「화면 전체가 스크롤되지 않게 · 표는 열 제목 아래만 스크롤」 · 모양 css/menu.css 「화면 맞춤」 · 본보기 무료입장 명부) =====
//  만드는 법: 창 높이에 맞출 상자에 class="sy-fit" (그 아래부터 화면 맨 아래까지가 그 상자의 높이) · 그 안에서 위아래로 쌓는 상자 sy-fit-col · 스크롤될 상자(표를 감싼 것) sy-fit-scroll · 짧은 옆 열 sy-fit-own
//   화면 JS 는 할 일 없음 — 여기서 상자가 시작하는 높이(--sy-fit-top)와 그 아래에 남길 높이(--sy-fit-bot · 바깥 상자들의 아래 여백 + 아래에 놓인 것)를 재어 넣고, 머리줄 · 위쪽 줄 높이나 창 크기가 바뀌면 다시 잼
//   넓은 화면에서만 켬(class on) — 기본 폭 901 부터 · 다르게는 data-fit-min="1181" · 휴대폰은 페이지 스크롤 그대로 · 위쪽 줄을 다시 그려 높이가 바뀌면 SY.fit() 을 한 번 불러도 됨
let syFitGo=null; function syFitRun(){ if(syFitGo) syFitGo(); }
(function(){ let ro=null, raf=0; const seen=new WeakSet();
  const below = el => { let bot=0; const base=el.getBoundingClientRect().bottom;
    for(let p=el; p && p!==document.documentElement; p=p.parentElement){ const cs=getComputedStyle(p); bot+=parseFloat(cs.marginBottom)||0; if(p!==el) bot+=(parseFloat(cs.paddingBottom)||0)+(parseFloat(cs.borderBottomWidth)||0);
      if(p!==document.body) for(let s=p.nextElementSibling; s; s=s.nextElementSibling){ if(!s.offsetParent || /SCRIPT|STYLE/.test(s.tagName)) continue; const ss=getComputedStyle(s); if(/fixed|absolute/.test(ss.position)) continue; const r=s.getBoundingClientRect(); if(!r.height || r.top < base-1) continue;
        bot+=r.height+(parseFloat(ss.marginTop)||0)+(parseFloat(ss.marginBottom)||0)+(parseFloat(getComputedStyle(p.parentElement).rowGap)||0); } }
    return bot; };
  const one = el => { const on = innerWidth >= (+el.dataset.fitMin||901) && !!el.offsetParent; el.classList.toggle('on', on); if(!on) return;
    const top=Math.ceil(el.getBoundingClientRect().top + scrollY)+'px', bot=Math.ceil(below(el))+'px';
    if(el.style.getPropertyValue('--sy-fit-top')!==top) el.style.setProperty('--sy-fit-top', top); if(el.style.getPropertyValue('--sy-fit-bot')!==bot) el.style.setProperty('--sy-fit-bot', bot); };
  const watch = el => { if(seen.has(el) || !ro) return; seen.add(el); ro.observe(el); for(let p=el; p && p!==document.body; p=p.parentElement) for(let s=p.previousElementSibling; s; s=s.previousElementSibling) ro.observe(s); };
  const run = () => { raf=0; document.querySelectorAll('.sy-fit').forEach(el=>{ watch(el); one(el); }); };
  const go = syFitGo = () => { if(!raf) raf=requestAnimationFrame(run); };
  try{ ro=new ResizeObserver(go); }catch(_){}
  const start = () => { run(); addEventListener('resize', go); addEventListener('load', go); try{ document.fonts.ready.then(go); }catch(_){} };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', start); else start(); })();
// ▣ js/common/10-login-daily.js — 하루에 한 번 로그인(SY_LOGIN · 날짜가 바뀌면 다시 로그인) · 로그인 확인 묻기(SY_LOGIN.ask)
// ===== 하루에 한 번 로그인 (2026-12-11 운영팀 「자동 로그아웃 기능은 빼줘 · 대신 하루에 한번 로그인 · 그 사람이 처음 접속할 때에는 꼭 로그인을 하도록」) =====
//  로그인한 날(sy_user 의 at · 이 컴퓨터 날짜)이 오늘이 아니면 로그인이 끝난 것으로 봄 → 그날 처음 접속할 때 다시 로그인 (같은 날에는 몇 시간을 비워도 그대로 — 「1시간 쓰지 않으면 로그아웃」은 같은 날 만들었다가 뺌)
//   · 화면을 새로 열 때 · 어제부터 열어 둔 화면(날짜가 바뀐 뒤 30초 안 · 누르거나 치는 순간) 모두: 로그인 값을 지우고 첫 화면(로그인 창)으로 감
//     (하던 화면 위에 「다시 로그인」 창을 덮던 것은 같은 날 없앰 — 운영팀 「팝업에 로그인을 띄우지 말고 로그인 화면으로 전환」)
//  로그인하지 않은 화면(예약 현황 공유를 로그인 없이 봄 · 고객 견적 요청 등)은 대상이 아님 · 출근 자동 찍기는 로그인과 따로 돎(js/att.js — 그날 처음 접속)
//  화면 쪽 장치다(서버는 요청마다 이름 + 사번만 확인 — 서버에는 로그인 「기간」이 없음)
const SY_LOGIN = (function(){
  const OUT=['sy_user','sayuwon_owner','sy_sender','sy_dash_cache','sy_mv_cache'], TOP = window.parent===window, STEP=30000;
  const LS = { get:k=>{ try{ return localStorage.getItem(k); }catch(_){ return null; } }, set:(k,v)=>{ try{ localStorage.setItem(k,v); }catch(_){} }, del:k=>{ try{ localStorage.removeItem(k); }catch(_){} } };
  const same = (a, b) => !!a && !!b && String(a.name||'').trim()===String(b.name||'').trim() && String(a.emp||'').trim().toUpperCase()===String(b.emp||'').trim().toUpperCase();
  const home = () => /\/document\//.test(location.pathname) ? '../' : './';
  const real = () => { try{ const u=JSON.parse(LS.get('sy_user')||'null'); return u && u.name && u.emp ? u : null; }catch(_){ return null; } };   // 저장소의 진짜 로그인 값 (SY.user() 는 덮인 동안 앞사람을 돌려주므로)
  const day = t => { const d=new Date(t); return isNaN(d) ? '' : SY.ymd(d); };
  const old = u => !!u && day(u.at)!==day(Date.now());   // 오늘 로그인한 것이 아님 (로그인 시각이 없는 예전 값도)

  // ---------- 로그인 확인 묻기: 첫 화면 로그인이 씀 ----------
  //  짧은 사번 (2026-12-08): 번호 칸은 누르면 010- 이 저절로 붙어 짧은 사번을 치면 「010-○○○○」 이 된다 — 숫자가 9자리가 안 되면 전화번호일 수 없으므로 앞의 010 을 뗀 값을 사번으로 먼저 물어보고, 아니면 넣은 값 그대로 한 번 더
  //  → {j 서버 응답(못 받았으면 null), emp 기억할 사번}
  async function ask(name, id){ const dg=SY.digits(id), alt = /^[0-9-]+$/.test(id) && /^010/.test(dg) && dg.length>=5 && dg.length<9 ? dg.slice(3) : '';
    const q=v=>SY.callRaw({action:'login', name, id:v, emp:v}); let j=null, emp0='';
    try{ if(alt){ j=await q(alt); if(j && j.ok && (j.member || j.dup)) emp0=alt; else j=null; } if(!j) j=await q(id); }catch(_){ j=null; }
    return {j, emp: j && j.ok && j.member && j.emp ? String(j.emp) : (emp0||id)}; }

  // ---------- 날짜가 바뀌면 로그인 화면으로 ----------
  //  2026-12-11 운영팀 「화면 내 모달에 로그인 화면을 띄우지 말고 그냥 로그인 화면으로 변경되게」: 같은 날 먼저 만든 하던 화면 위 「다시 로그인」 창(덮개 · 서버 요청 붙잡기)을 없앰
  //   → 열어 둔 화면도 날짜가 바뀌면 로그인 값을 지우고 첫 화면(로그인 창)으로 감 · 「저장 안 한 수정이 있습니다」 확인 창은 띄우지 않음(적던 글은 사라짐)
  //  hold · ghost 는 예전에 부르던 곳(SY_BACKEND.main · SY.user · 다른 화면 안의 화면)이 그대로 돌게 남긴 빈 껍데기
  const hold = (body, go) => go(body);
  let leaving=false;
  window.addEventListener('beforeunload', e=>{ if(leaving) e.stopImmediatePropagation(); }, true);
  function expire(){ if(leaving || !TOP) return; leaving=true;
    OUT.forEach(LS.del);
    location.href=home(); }

  // ---------- 날짜 확인 ----------
  function tick(){ if(leaving || !TOP) return; if(old(real())) expire(); }
  const U0=real(); let me=U0;
  if(U0 && TOP){
    if(old(U0)){   // 오늘 처음 접속 = 다시 로그인 (로그인 창에 안내 글은 띄우지 않음 — 2026-12-11 운영팀)
      OUT.forEach(LS.del);
      try{ window.stop(); }catch(_){} location.reload();
    } else {
      setInterval(tick, STEP); ['visibilitychange','focus','pageshow'].forEach(t=>window.addEventListener(t, ()=>tick()));
      ['pointerdown','keydown'].forEach(t=>window.addEventListener(t, ()=>tick(), {capture:true, passive:true}));
      window.addEventListener('storage', e=>{ if(e.key && !/sy_user$/.test(e.key)) return;
        const u=real(); if(!u && old(me)) expire(); else if(u) me=u; });   // 다른 탭이 먼저 로그인 화면으로 감(날짜가 바뀌어서) → 이 탭도 바로 · 손으로 로그아웃한 것이면 예전 그대로
    }
  }
  return (syIdleRef = Object.freeze({ask, hold, ghost:()=>null}));
})();
// ▣ js/common/11-img-share.js — 그림 복사 · 저장 공통 모듈 (2026-12-14 · 전화응대 멘트 js/ment.js 의 것을 옮김 · 식음업장 메뉴 js/cafe.js 도 같이 씀)
//  SY_IMG.copy(그림, 이름)   그림 = PNG Blob 또는 그것을 주는 Promise(미리 받아 둔 것이 좋음 — 누르는 순간 바로 써야 휴대폰이 막지 않음)
//    휴대폰(폭 700 아래): 공유 창으로 그림을 바로 보냄 → 'share' · 공유가 안 되면 클립보드 / 컴퓨터: 클립보드에 그림 그대로 → 'copy'
//  (SY 묶음은 잠겨 있어 따로 된 이름 SY_IMG 로 둠)
//  SY_IMG.save([PNG Blob], 이름)   휴대폰 「이미지 저장」 — 한 번에 한 장: 아이폰 · 아이패드 = 공유 창(「이미지 저장」) → 'share' / 그 밖 = 내려받기 → 'download'
//    그림이 여러 장인 화면은 장마다 단추를 따로 둠(본보기 js/ment.js imgBtns · js/cafe.js #saveBtns)
const SY_IMG = (function(){
  const clean = n => String(n||'이미지').replace(/[\/:*?"<>|]+/g,' ').trim() || '이미지';
  const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints>1);
  const copy = async (data, name) => {
    if(matchMedia('(max-width:700px)').matches && navigator.share){
      const f=new File([await data], clean(name)+'.png', {type:'image/png'});
      if(!navigator.canShare || navigator.canShare({files:[f]})){ await navigator.share({files:[f]}); return 'share'; }
    }
    await navigator.clipboard.write([new ClipboardItem({'image/png': data})]);   // 누르는 순간 바로 쓰기 (그림이 아직이면 받는 중인 것을 넘김 — 사파리 · 크롬 모두)
    return 'copy';
  };
  // 한 번 누르면 한 장 (2026-12-14 「2장인데 1장만 내려받아짐」 → 「공유 창에 모아 담는 것은 별로 · 단추를 따로」): 휴대폰 브라우저는 한 번 눌러 연달아 내려받으면 둘째부터 막음
  //  → 그림이 여러 장이면 화면이 장마다 단추를 따로 보이고(「이미지1 저장 · 이미지2 저장」) 누를 때마다 그 한 장만 이 함수로 넘김. 여러 장을 넘기면 예전처럼 차례로 내려받음(막힐 수 있음)
  const save = async (blobs, name) => { const base=clean(name);
    const files=blobs.map((b, i)=>new File([b], `${base}${blobs.length>1 ? '_'+(i+1) : ''}.png`, {type:'image/png'}));
    if(isIOS() && navigator.share && (!navigator.canShare || navigator.canShare({files}))){ await navigator.share({files}); return 'share'; }
    for(const f of files){ const u=URL.createObjectURL(f), a=document.createElement('a'); a.href=u; a.download=f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u), 20000); await new Promise(r=>setTimeout(r, 700)); }
    return 'download';
  };
  return {copy, save};
})();
// ▣ js/common/12-col-sort.js — 표의 열 제목 정렬 공통 모듈 (2026-12-15 · 처음 들어간 곳: 품목관리 표 document/js/document.js)
//  열 제목을 누르면 그 열로 정렬: 한 번 = 오름차순 · 또 한 번 = 내림차순 · 또 한 번 = 그 화면의 기본 순서로. 보기만 바꿈(저장 자료는 그대로).
//  숫자 열('num' · 인원 · 금액 등)만은 한 번 = 큰 것부터(내림) · 또 한 번 = 작은 것부터 · 또 한 번 = 기본 (2026-12-27 운영팀 · 모든 화면 같게) — bind 의 넷째 값으로 종류를 알려 준다.
//  (SY 묶음은 잠겨 있어 따로 된 이름 SY_SORT 로 둠 · 모양은 css/menu.css 「열 제목 정렬」 .sy-sortbtn)
//  만드는 법: 열 제목에 <th><button type="button" class="sy-sortbtn" data-sy-sort="열쇠">열 이름</button></th> (정렬할 뜻이 없는 열에는 두지 않음)
//    let S=null;                                             // 지금 정렬 = null(기본) 또는 {k:'열쇠', d:1 오름 | -1 내림}
//    SY_SORT.bind(thead, ()=>S, s=>{ S=s; 다시 그리기(); }, {가격:'num'});   // 누르기 · 화살표 그림 · aria-sort 를 맡음 · 넷째 값 = cmp 와 같은 종류 묶음(숫자 열이 큰 것부터 시작)
//    목록.sort((a,b)=> (S ? SY_SORT.cmp(S, (줄,열쇠)=>값, {가격:'num', 날짜:'date'})(a,b) : 0) || 기본순서(a,b));
//  값의 종류: 'num' = 숫자(글자면 쉼표 · 「원」을 빼고 읽음) · 'date' = 날짜(숫자만 견줌) · 적지 않으면 글자(한글 가나다). 빈 값은 방향과 상관없이 늘 맨 아래.
const SY_SORT = (function(){
  const IC = { 0:'<path d="M8 9l4-4 4 4"/><path d="M8 15l4 4 4-4"/>', 1:'<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>', '-1':'<path d="M12 5v14"/><path d="M6 13l6 6 6-6"/>' };
  const TIP = { 0:'정렬', 1:'오름차순으로 정렬 중', '-1':'내림차순으로 정렬 중' };
  const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[d] + '</svg>';
  const first = t => t==='num' ? -1 : 1;   // 숫자 열은 큰 것부터 (2026-12-27)
  const next = (st, k, t) => { const f = first(t); return st && st.k===k ? (st.d===f ? {k, d:-f} : null) : {k, d:f}; };
  const dirOf = (st, k) => st && st.k===k ? (st.d<0 ? -1 : 1) : 0;
  function paint(root, st){
    if(!root) return;
    root.querySelectorAll('[data-sy-sort]').forEach(b=>{
      const d = dirOf(st, b.dataset.sySort); let ic = b.querySelector('.sy-sortic');
      if(!ic){ ic = document.createElement('span'); ic.className='sy-sortic'; b.appendChild(ic); }
      if(ic.dataset.d !== String(d)){ ic.dataset.d = d; ic.innerHTML = svg(d); }
      b.classList.toggle('on', !!d);
      const th = b.closest('th'); if(th){ if(d) th.setAttribute('aria-sort', d>0 ? 'ascending' : 'descending'); else th.removeAttribute('aria-sort'); }
      if(!(th && (th.hasAttribute('title') || th.hasAttribute('data-sy-title'))) || b.dataset.syTip){ b.dataset.syTip = 1; b.title = TIP[d]; }   // 열 제목에 말풍선이 따로 있으면 그것을 그대로
    });
  }
  function bind(root, get, set, types){
    if(!root || root._sySortBound) return; root._sySortBound = 1;
    root.addEventListener('click', e=>{ const b = e.target.closest('[data-sy-sort]'); if(!b || !root.contains(b)) return; const k = b.dataset.sySort; const s = next(get(), k, (types||{})[k]); set(s); paint(root, s); });
    paint(root, get());
  }
  const blank = v => v==null || v==='' || (typeof v==='number' && isNaN(v));
  const numOf = v => typeof v==='number' ? v : (s=>s==='' || s==='-' ? NaN : Number(s))(String(v).replace(/[^0-9.\-]/g, ''));
  function cmp(st, val, types){
    const t = (types||{})[st.k], d = st.d<0 ? -1 : 1;
    const conv = t==='num' ? v => blank(v) ? null : numOf(v) : t==='date' ? v => blank(v) ? null : String(v).replace(/\D/g, '') : v => blank(v) ? null : String(v).trim();
    return (a, b) => { const x = conv(val(a, st.k)), y = conv(val(b, st.k)), bx = blank(x), by = blank(y);
      if(bx || by) return (bx?1:0) - (by?1:0);
      return d * (t==='num' ? x-y : t==='date' ? (x<y ? -1 : x>y ? 1 : 0) : x.localeCompare(y, 'ko')); };
  }
  return { next, paint, bind, cmp, dir:dirOf };
})();
// ▣ js/common/13-cat-kind.js — 품목관리 구분 읽기(SY_KIND): 엑셀의 상품 이름 → 품목관리 품목의 구분 (관람 · 관람+식사만 세는 화면이 같이 씀 · 2026-12-16)
// ===== 품목관리 구분 (2026-12-16 운영팀 「관람, 관람+식사 구분에 해당하는 것만 카운팅」 · 예약 현황 공유 status.html · 다음날 준비 prep.html) =====
//  품목 목록 = 단체 화면(js/group/10-price.js)과 같은 자료: DB 품목 자료의 base(2026-12-15 부터 DB 에만) + 품목관리에서 고친 것(edits · added)
//  구분을 정하는 법 = 품목관리(document/js/document.js 의 classify)와 같음 — 고친 구분이 먼저 · 없으면 이름으로. 숨긴 품목도 품목관리에 있는 것으로(구분 그대로)
//  이름은 빈칸을 빼고 견줌(단체 화면 normSrc 와 같음). 쓰는 법: await SY_KIND.load() → SY_KIND.of(상품 이름) = 'view' · 'package' · 'goods' … · 품목관리에 없으면 undefined
//   SY_KIND.list() = 품목관리 품목 [{n:이름, k:구분, a:1(새로 추가한 품목만)}] (2026-12-19 · a 는 2026-12-29) · SY_KIND.counts(이름) = 관람 · 관람+식사 · 관람+프로그램이면 true · SY_KIND.ready() = 목록을 읽었는지(못 읽었으면 화면이 예전 규칙으로)
//   SY_KIND.price(이름) = 품목관리 가격 {a: 성인, s: 학생(없으면 null)} · 없으면 null (2026-12-25 · 관람 + 패키지 함께인 예약의 금액 셈 VisitXL.meal) — 고친 가격(edits.price · sprice) 먼저 · 「(학생)」 품목은 그 성인 품목의 학생 가격
//  load() 는 부를 때마다 새로 읽음 → 품목관리를 고치면 다음에 엑셀을 넣을 때 반영. 서버를 못 읽으면 단체 화면이 받아 둔 것(sayuwon_quote_cat)의 고친 것
const SY_KIND = (function(){
  const KINDS={view:1, package:1, food:1, gtime:1, geach:1, goods:1, mabang:1, coupon:1, vprog:1}, COUNT={view:1, package:1, vprog:1};   // 「프로그램(입장 포함)」(program) 은 2026-12-25 없앰 — 예전에 고른 품목은 단체(개별)(geach · 세지 않음)   // vprog = 「관람+프로그램」(2026-12-18 · 관람+식사처럼 셈)   // program = 「프로그램(입장 포함)」(2026-12-17 운영팀 · 법진스님 스페셜 차회처럼 입장이 들어 있는 프로그램 · 이름으로 저절로 정해지지 않고 품목관리에서 고름)
  const ns = s => String(s||'').replace(/\s/g,'');
  let map=null, names=[], busy=null, prices={};   // names = 품목관리 품목 [{n:원래 이름, k:구분}] (2026-12-19 · 올데이 패키지 상품 찾기 VisitXL.adTarget)
  function build(raw, L, edits, added){
    const has=(a,s)=>(a||[]).some(x=>ns(x)===ns(s));
    const cls = src => /\(관람,/.test(src) ? 'package' : (/관람/.test(src) && !/관람권|관람식사권/.test(src)) ? 'view' : has(L.mabang,src) ? 'mabang' : has(L.gtime,src) ? 'gtime' : has(L.geach,src) ? 'geach' : has(L.goods,src) ? 'goods' : 'food';
    const out={}, put=(n,k,ad)=>{ if(n && !(ns(n) in out)){ out[ns(n)]=k; names.push(ad ? {n, k, a:1} : {n, k}); } };   // a:1 = 품목관리에서 「＋ 품목 추가」 로 새로 넣은 품목(added · 넣은 순서 그대로 base 뒤 · 2026-12-29 예약 현황 공유 새 구분은 맨 끝)
    const num=v=>v==null || v==='' || !Number.isFinite(+v) ? null : +v, pr={}, putP=(n,a,st)=>{ if(n && !(ns(n) in pr) && (a!=null || st!=null)) pr[ns(n)]={a, s:st}; };   // build 는 read 에서만 부름 — 부를 때 names 를 비움
    raw.forEach(line=>{ const src=String(line).split('|')[0].trim(); if(!src) return; const e=(edits||{})[src]||{}, src2=String(e.src||'').trim()||src, ek=e.kind==='program' ? 'geach' : e.kind, k=KINDS[ek] ? ek : cls(src2);
      put(src2, k); put(src, k); const pa=num(e.price)??num(String(line).split('|')[1]), ps=num(e.sprice); putP(src2, pa, ps); putP(src, pa, ps); });
    (added||[]).forEach(a=>{ const n=String(a.src||a.name||'').trim(); const ak=a.kind==='program' ? 'geach' : a.kind; put(n, KINDS[ak] ? ak : cls(n), 1); putP(n, num(a.price), num(a.sprice)); });
    Object.keys(pr).forEach(k=>{ if(k.indexOf('(학생)')<0) return; const b=pr[k.replace('(학생)','')]; if(b && b.s==null) b.s=pr[k].a; });   // 「…관람(학생)(…)」 = 그 성인 품목의 학생 가격
    prices=pr;
    return out;
  }
  async function read(){
    try{ const shared=await SY.quote.get().catch(()=>null);
      const B=shared && shared.data && shared.data.base; if(!B || !Array.isArray(B.raw) || !B.raw.length) return map;   // 기본 품목은 DB 에만 (2026-12-15) · 못 받으면 예전 map 그대로(처음이면 ready() 가 false → 화면이 예전 규칙으로)
      const raw=B.raw, L=B;
      const old=SY.readJSON('sayuwon_quote_cat', null)||{}, d=(shared && shared.data) || {edits:old.edits, added:old.added};
      names=[]; map=build(raw, L, d.edits||{}, d.added||[]);
    }catch(_){}
    return map;
  }
  const load = () => busy || (busy = read().finally(()=>{ busy=null; }));   // 같은 때 여러 번 불러도 한 번만 읽음
  const of = p => map ? map[ns(p)] : undefined;
  const counts = p => !!COUNT[of(p)];
  const ready = () => !!map;
  const price = p => prices[ns(p)] || null;
  const list = () => names.slice();   // 품목관리 품목 [{n, k}] (2026-12-19)
  return Object.freeze({ load, of, counts, ready, list, price });
})();
// ▣ js/common/14-grp-opts.js — 단체예약 고르기 목록 한 곳(SY_GOPT): 결제 방법 · 차종 · 프로그램 칸(묶음 · 이름 · 예약 상품명) · 품목 관리에서 새로 생긴 프로그램 — 단체 화면(js/group)과 고객 단체예약 신청(apply.html)이 같이 씀 (2026-12-18)
// ===== 단체예약 고르기 목록 (2026-12-18 운영팀 「고객 신청은 단체예약에 종속된 기능이니 단체예약과 항상 연동」) =====
//  여기를 고치면 단체 화면과 고객 신청 화면이 함께 바뀜. 서버(cloudflare/worker.js GA_PAYS · GA_VEH)도 고객 신청에서 받는 결제 · 차종을 같은 이름으로 확인 — 결제 · 차종을 더하면 그쪽도
//   고객 신청서에 보이는 결제 · 차량 선택지(이름 · 순서 · 숨김 · 안내 글 · 링크 · 직원이 더한 것)는 예약 신청서 관리에서 — js/common/20-form-fields.js SY_FORMF.ODEF · 서버 GA_OPTK (기본 선택지를 더하면 셋 다 · 2026-12-24)
//  PROGS = 단체 화면 FIELDS 의 프로그램 칸(js/group/01-fields.js 가 이것으로 만듦): {grp 묶음, key 칸 이름, label 화면 이름, col 예전 시트 열, src 품목 관리의 예약 상품명}
//  extraProgs(품목 자료) = 품목 관리에서 구분이 단체(개별) · 단체(시간) · 프로그램(입장 포함)인데 위 칸에 없는 품목 → [{grp, key:'px:이름', label, src}] (단체 화면 addCatalogProgs 가 칸으로 붙임)
const SY_GOPT = (function(){
  const PAYS = Object.freeze(['미정','결제링크','현장 결제','세금계산서','수기카드','기타']);   // 기타 = 단체 화면은 예약 메모에 결제 방법을 남김(고르면 팝업) · 고객 신청은 칸에 적음
  const VTYPES = Object.freeze(['버스','승용','혼합','미정']);
  const P = (grp, key, label, col, src) => Object.freeze({grp, key, label, col, src});
  const PROGS = Object.freeze([
    P('프로그램(개별)','yoga','요가','R','요가프로그램(단체)'),
    P('프로그램(개별)','gaga','음료쿠폰(가가빈빈)','S','음료쿠폰(가가빈빈)'),   // 음료쿠폰: 단체 화면은 품목 고르기에서 굿즈 묶음에 (COUPON_IN_GOODS)
    P('프로그램(개별)','sound','사운드워킹','','사운드워킹'),   // 시트 열 없음 → 비고 칸 '추가 프로그램'에
    P('프로그램(개별)','scent','사유의 향','','사유의 향'),
    P('프로그램(개별)','haeorum','새벽 해오름 산책','','사유원 새벽 해오름 산책(평일)'),   // 금 120,000 · 토/일(공휴일) 139,000(HAEORUM_WE), 관람료 포함(관람권 따로 없음) · 할인 없음
    P('프로그램(시간)','chabang','차방 대관','O','대관'),
    P('프로그램(시간)','dangdu','당두봉갈 대관','Q','대관'),
    P('프로그램(시간)','donghaeng','동행 도슨트','P','해설사도슨트(수정)'),
    P('프로그램(시간)','seminar','세미나 도슨트','','세미나'),
    P('프로그램(시간)','seminar2','세미나 도슨트(2)','','세미나'),   // 두 장소에서 함께 할 때 두 번째 세미나 도슨트 (견적서 · 전산은 세미나 한 품목으로 합침) · 고객 신청에는 보이지 않음
  ]);
  const HAEORUM_WE = '사유원 새벽 해오름 산책(주말)';
  // 칸으로 따로 두지 않는 단체 품목 (이것과 위 src 말고 새로 생긴 것만 프로그램 칸으로 붙임)
  const PROG_KNOWN = Object.freeze(['사유원 새벽 해오름 산책(주말)','대관','세미나','해설사도슨트(수정)','임원도슨트(수정)','사운드워킹','사유의 향','요가프로그램(단체)','음료쿠폰(가가빈빈)','음료쿠폰(몽몽차방)','사유의 밥상(단체)','당두봉갈 대관']);
  const GRP = { geach:'프로그램(개별)', gtime:'프로그램(시간)' };
  const nm = s => String(s||'').replace(/\s/g,'');
  function extraProgs(cat){
    const out=[]; if(!cat || !Array.isArray(cat.raw)) return out;
    const known=new Set([...PROG_KNOWN, ...PROGS.map(p=>p.src)].map(nm)), items=[];
    cat.raw.forEach(line=>{ const src=String(line).split('|')[0], e=(cat.edits||{})[src]||{}; if(e.hidden) return;
      const kind=(e.kind==='program' ? 'geach' : e.kind) || ((cat.gtime||[]).some(x=>nm(x)===nm(src)) ? 'gtime' : (cat.geach||[]).some(x=>nm(x)===nm(src)) ? 'geach' : ''); if(GRP[kind]) items.push([src,kind]); });
    (cat.added||[]).forEach(a=>{ const ak=a.kind==='program' ? 'geach' : a.kind; if(!a.hidden && GRP[ak]) items.push([a.src||a.name, ak]); });   // 프로그램(입장 포함) = 단체 화면에서는 단체(개별)처럼 (2026-12-17)
    const seen=new Set();
    items.forEach(([src,kind])=>{ const label=String(src).replace(/\((수정|변경|단체)\)/g,'').trim() || src, key='px:'+nm(label);
      if(known.has(nm(src)) || seen.has(key)) return; seen.add(key); out.push({grp:GRP[kind], key, label, src}); });
    return out;
  }
  return Object.freeze({ PAYS, VTYPES, PROGS, HAEORUM_WE, PROG_KNOWN, extraProgs });
})();
// ▣ js/common/15-req-owner.js — 고객 요청 사안(견적 요청 · 분실물 신고 · 예약 취소 요청 · 단체예약 신청 …)의 담당은 한 곳에서 읽음 (SY_REQ · 2026-12-18)
// 2026-12-18 운영팀 「다른 곳에서 담당을 바꾸면 여기서도 바뀌어 보이고 · 여기서 바꾸면 다른 곳에서도 바뀌는 · 상호적으로 다 바뀌는 구성」:
//  담당의 진짜 자리 = 그 요청을 가리키는 개인 업무 줄 하나(통화 구분 「개인업무」 · d.cm = {id:'quote'|'lost'|'cancel', keys:[요청 열쇠]}) — 담당 = 그 줄의 d.owners
//  쓰는 곳: 첫 화면 「고객 요청 사안」 · 「개인업무」 창 · 공통 업무 배정(js/commonmgr.js) · 예약 취소 요청 화면 담당 열(js/cancel.js syncTask 가 같은 줄을 만듦 · ownerOf 가 이 줄을 먼저 읽음)
//   · 나의 할일 「고객 견적 요청」 · 과업 알림(요청마다 담당을 따로 정한 견적 요청은 견적서 담당에게서 빠지고 그 담당의 개인 업무로만)
//  그 줄이 없으면 그 요청 쪽 값(취소 요청 줄의 owner · 견적서 담당)을 담당으로 봄 — fallback
//  task(items, 알림 id, 열쇠들) → {it, d} 또는 null · owners(items, 알림 id, 열쇠들, fallback) → ['이름', …]
var SY_REQ = (() => {
  const parse = x => { try{ return JSON.parse(x.history||'null'); }catch(_){ return null; } };
  const task = (items, cm, keys) => { const K=[].concat(keys||[]).map(String); if(!K.length) return null;
    for(const x of (items||[])){ if(!x || x.deleted || x.callType!=='개인업무') continue; const j=parse(x), d=j && j.d; if(d && d.cm && d.cm.id===cm && (d.cm.keys||[]).some(k=>K.includes(String(k)))) return {it:x, j, d}; }
    return null; };
  // 담당이 다른 기록에 있는 종류 (2026-12-18 운영팀 「고객 요청 사안에 입력되는 모든 거는 다 담당자를 거기에서 지정」): 알림 id → {opts(담당 고르기 단추에 더할 것), owners(items, keys), set(items, keys, 고른 이름들) → Promise}
  //  여기 없는 종류는 모두 위 개인 업무 줄이 담당(첫 화면 reqWho · 고르면 공통 업무 배정 창 → 개인 업무) — 새 종류가 보드에 더해져도 담당 고르기가 저절로 붙음
  //  gapply 고객 단체예약 신청 = 신청서가 가리키는 단체 예약(history.gid)의 영업 담당(한 명 · group.html 목록 상태 수정 · 담당 없는 예약 창과 같은 칸 owner) — 고르면 그 예약의 영업 담당이 바뀌어 단체 추후 과업이 그 사람의 나의 할일로
  const grpOf = (items, keys) => { const K=[].concat(keys||[]).map(String), a=(items||[]).find(x=>x && !x.deleted && K.includes(String(x.id))), j=a && parse(a), gid=j && j.gid;
    return gid ? (items||[]).find(x=>x && x.id===gid && !x.deleted) || null : null; };
  const grpPut = async (g, to) => { const me=(SY.user()||{}).name||'', at=new Date().toISOString(), was=SY.taskOwn(g)||'';
    const build = r => { let j; try{ j=JSON.parse(r.history||'null'); }catch(_){ j=null; } const line={t:at, by:me, what:`[담당 지정] 영업 담당 ${was||'없음'} → ${to} (고객 요청 사안)`};
      const hist = Array.isArray(j) ? [...j, line] : {...(j||{}), h:[...((j && j.h)||[]), line]};
      return {...r, owner:to, history:JSON.stringify(hist), saved:at}; };
    let item=build(g), res=await SY.call({action:'put', item, base:String(g.updated||'')});
    if(res && res.conflict==='changed' && res.item){ item=build(res.item); res=await SY.call({action:'put', item, base:String(res.item.updated||'')}); }   // 그사이 단체 화면에서 고친 것이 있으면 그 최신 기록 위에 한 번 더
    if(res && res.conflict) throw new Error('그사이 이 예약이 고쳐졌습니다. 다시 골라 주세요');
    item={...item, updated:(res && res.updated)||item.updated}; if(SY.live && SY.live.post) SY.live.post({t:'put', item}); return item; };
  const VIA = {
    gapply: { opts:{one:1, need:1, team:'group.html', def:'담당 없음'}, what:'영업 담당',
      owners: (items, keys) => { const g=grpOf(items, keys), o=g && SY.taskOwn(g); return o ? [o] : []; },
      set: async (items, keys, to) => { const g=grpOf(items, keys); if(!g) throw new Error('신청으로 만든 단체 예약을 찾지 못했습니다'); if(!to[0]) throw new Error('영업 담당은 비울 수 없습니다'); return grpPut(g, to[0]); } } };
  const via = cm => VIA[cm] || null;
  const owners = (items, cm, keys, fallback) => { const v=via(cm); if(v) return v.owners(items, keys); const t=task(items, cm, keys); return t ? SY.ownersOf(t.d, t.it) : SY.names(fallback||''); };
  return Object.freeze({task, owners, via});
})();
// ▣ js/common/16-apply-items.js — 고객 단체예약 신청(apply.html)의 「원하는 품목」 목록 한 곳(SY_APPLY): 품목 관리 → 고객에게 보일 줄 · 단체 화면 「신청서 관리」(보일지)가 같이 씀 (2026-12-18)
// ===== 고객 신청 품목 목록 (2026-12-18 운영팀 「원하는 품목에 들어가는 상품이 무엇인지 · 가격을 다 관리 · 품목관리에 있는 모든 것을 고객에게 보일 필요는 없다」) =====
//  build(품목 자료) = 품목 관리 → 품목 목록 (단체 화면 catalogBuild 와 같은 규칙) · lines(품목 자료, items, {we, menu}) = 고객에게 보일 줄 묶음 {view, meal, prog, goods}
//  묶음 = view 관람 · meal 관람+식사 · vprog 관람+프로그램 · prog 프로그램 · coupon 음료쿠폰 · goods 굿즈
//  ※ 묶음은 품목 관리 「구분」(kind · SY_KIND)으로 나눔 — 품목 관리에 구분이 새로 생기면 여기 lines() 에 묶음을 더해야 고객 신청서 · 예약 신청서 관리에 나옴 (2026-12-21 vprog)
//  할인(2026-12-18 운영팀 「사전예약 · 단체예약 · 특별 할인 반영」): 줄의 disc = 품목 관리 「할인 대상」(단체 화면 quoteBlocks 와 같음) · dpart / sdpart = 할인을 받는 몫(관람 + 몽몽마방을 관람권 + 메뉴로 셈할 때 = 관람권 가격만)
//  줄: {key, name, type(vw 관람 · pk 관람+식사 · mb 관람+몽몽마방 · pe 프로그램(개별) · pt 프로그램(시간) · gd 굿즈), unit, time, price, sprice, src, menus?}
//  신청서 관리 설정 = 품목 자료의 apply 칸 {hide:{열쇠:1}, nm:{열쇠:고객에게 보일 이름}, order:{view|meal|vprog|mbm|prog:[열쇠…]}, p:{열쇠:{a 평일 성인, s 평일 학생, wa 주말 성인, ws 주말 학생}}} — 몽몽마방 메뉴의 열쇠는 'mb:'+메뉴 이름(빈칸 뺌)
//   저장 = SY.quote.post({ops:[{op:'apply', apply}]}) (서버 applyOp · 로그인한 사람만) · 가격은 늘 품목 관리 가격(p 는 예전 자료로 남아 있어도 쓰지 않음 · 2026-12-18) · raw:true 로 부르면 설정을 쓰지 않은 목록(관리 화면용)
const SY_APPLY = (function(){
  const ns = s => String(s||'').replace(/\s/g,'');
  function build(d){
    const B=(d&&d.base)||{}, has=(a,s)=>(a||[]).some(x=>ns(x)===ns(s));
    //  구분을 고르지 않은 품목의 구분 = 품목 관리(document/js/document.js classify · SY_KIND)와 같은 순서 — 관람+식사 → 관람 → 몽몽마방 · 단체(시간) · 단체(개별) · 굿즈(품목 자료 base 의 목록) → 식사 (2026-12-21 · 예전엔 관람을 맨 뒤에 봄 · 지금 품목으로는 결과 같음)
    const kindOf = src => /\(관람,/.test(src) ? 'package' : (/관람/.test(src) && !/관람권|관람식사권/.test(src)) ? 'view' : has(B.mabang, src) ? 'mabang' : has(B.gtime,src) ? 'gtime' : has(B.geach,src) ? 'geach' : has(B.goods,src) ? 'goods' : 'food';
    const out=[], seen={};
    (B.raw||[]).forEach(line=>{ const c=String(line).split('|'), src0=c[0], price=c[1]; if(seen[ns(src0)]) return; seen[ns(src0)]=1; const e=((d&&d.edits)||{})[src0]||{};
      const src=String(e.src||'').trim()||src0; out.push({ src, orig:src0, name:e.name, day:e.day, kind:e.kind||kindOf(src0), hidden:!!e.hidden || c[3]==='old', disc:e.disc!=null ? !!e.disc : c[2]==='1', price:e.price!=null ? Number(e.price) : (price ? Number(price) : null), sprice:e.sprice!=null ? Number(e.sprice) : null, nostu:!!e.nostu }); });
    ((d&&d.added)||[]).forEach(a=>{ const src=a.src||a.name; out.push({ src, name:a.name, day:a.day, kind:a.kind||kindOf(src), hidden:!!a.hidden, disc:!!a.disc, price:a.price!=null ? Number(a.price) : null, sprice:a.sprice!=null ? Number(a.sprice) : null, nostu:!!a.nostu }); });
    const by={}; out.forEach(it=>{ by[ns(it.src)] ||= it; });
    out.forEach(it=>{ const s=String(it.src||''); if(s.indexOf('(학생)')<0) return; it.merged=true;   // 「(학생)」 품목 → 그 성인 품목의 학생 가격
      const base=[s.replace('(학생)',''), s.replace(/\s*관람\(학생\)/,'(관람)')].map(b=>by[ns(b)]).find(b=>b && b!==it); if(!base || base.nostu) return;
      if(base.sprice==null && it.price!=null) base.sprice=it.price; });
    return out.filter(it=>!it.hidden);
  }
  const stuP = it => !!it && !it.merged && it.sprice!=null && it.price!=null && it.sprice!==it.price ? it.sprice : null;   // 학생 가격이 성인과 다른 품목 (단체 화면 stuItemOf)
  const MB_DEF = {'사유의 밥상(단체)':'사유의 밥상','몽몽마방 런치':'비빔밥+녹두전+매실차','몽몽마방 단품':'더덕비빔밥'};   // 단체 화면 MB_DEF 이름
  const viewLabel = src => { const m=String(src).match(/\((\d\d):00~(\d\d):00\)/); return '관람' + (m ? ` (${+m[1]}~${+m[2]}시)` : ''); };
  const cfgOf = d => { const a=(d&&d.apply)||{}; return { hide:a.hide||{}, p:a.p||{}, order:a.order||{}, nm:a.nm||{}, tm:a.tm||{}, fld:a.fld||{}, opt:a.opt||{}, at:a.at||'' }; };   // opt = 드롭다운 선택지(결제 방법 · 차량 · SY_FORMF.opts · 2026-12-24) · fld = 받을 항목 · at = 저장 일시(충돌 알림) (2026-12-23 · js/common/20-form-fields.js SY_FORMF)
  //  고를 수 있는 시각 (2026-12-21 운영팀 「몽몽마방 10시반 ~ 7시 · 프로그램 9시 ~ 6시 · 해오름 산책 5시 ~ 9시 · 신청서 관리에서 각각」)
  //   시각을 받는 줄(time)마다 {a 시작, b 끝}('HH:MM' · 빈 값 = 그쪽 끝 없음) · 신청서 관리 apply.tm 에는 처음 값(TM_DEF)과 다를 때만 저장 · 고객 신청서 시각 고르기(SY.timeSel min · max)
  const TM_DEF = k => k==='mb' ? {a:'10:30', b:'19:00'} : k==='pg|haeorum' ? {a:'05:00', b:'09:00'} : /^pg\|/.test(String(k)) ? {a:'09:00', b:'18:00'} : {a:'', b:''};
  const tmOf = (cfg, k) => { const t=((cfg&&cfg.tm)||{})[k]; return t && typeof t==='object' ? {a:SY.timeOk(t.a)||'', b:SY.timeOk(t.b)||''} : TM_DEF(k); };
  //  고객에게 보일 이름 (신청서 관리 · 2026-12-18) — name 은 고객용 · oname 은 원래 이름(직원에게 보냄) · cname 은 바꾼 이름이 있을 때만
  //  기본 고객 이름 = 관람은 「관람」(9~18시 · 13~18시 모두 · 2026-12-18 운영팀) · 그 밖은 원래 이름
  //  처음엔 숨김 = 직원 · 가이드 할인 (신청서 관리에서 체크하면 hide 0 으로 보임 · 2026-12-18 운영팀 「예약 내역 특별 할인을 다 넣고 체크로」)
  //  「기타」 묶음(et|…)도 처음엔 숨김 — 어느 묶음에도 들지 않는 품목(구분 식사 · 새로 생긴 구분 · 묶음 이름 모양이 아닌 것)을 신청서 관리에 보이되 고객에게는 체크해야 보임 (2026-12-24)
  const DEF_OFF = new Set(['sp:dStaff','sp:dGuide']);
  const defOff = k => DEF_OFF.has(k) || /^et\|/.test(String(k));
  const hidden = (cfg, k) => { const h=((cfg&&cfg.hide)||{})[k]; return h===1 || h===true || (defOff(k) && h!==0); };
  const defName = r => r && r.type==='vw' && /^관람( \(\d+~\d+시\))?$/.test(String(r.name||'')) ? '관람' : String((r&&r.name)||'');   // 관람 (9~18시) · (13~18시) = 「관람」 · 품목 관리에서 더한 다른 이름의 관람은 그 이름 (2026-12-24)
  const named = (cfg, r) => { const v=String(((cfg&&cfg.nm)||{})[r.key]||'').trim() || defName(r); if(v && v!==r.name){ r.oname=r.oname||r.name; r.name=v; r.cname=v; } return r; };
  //  고객 이름이 같고 가격(성인 · 학생)도 같은 줄은 하나로 — 앞(순서가 먼저인) 줄을 씀 (2026-12-18 운영팀)
  const uniq = (arr, nameOf) => { const seen=new Set(); return arr.filter(r=>{ const k=[nameOf(r), r.price, r.sprice].join('|'); if(seen.has(k)) return false; seen.add(k); return true; }); };
  //  끌어서 정한 순서 (신청서 관리 · 2026-12-18) — 목록에 없는 열쇠(새 품목)는 지금 순서 그대로 맨 뒤 · 순서가 없는 묶음은 그대로
  const ordered = (arr, keys) => { if(!Array.isArray(keys) || !keys.length) return arr; const at=new Map(keys.map((k,i)=>[k,i])), ix=k=>at.has(k) ? at.get(k) : keys.length;
    return arr.map((r,i)=>({r,i})).sort((a,b)=>ix(a.r.key)-ix(b.r.key) || a.i-b.i).map(x=>x.r); };
  const mbKey = name => 'mb:'+ns(name);
  //  가격은 늘 품목 관리 가격 (2026-12-18 운영팀 「신청서 관리에서는 가격을 못 바꾸게 · 품목관리 가격과 같아야」) — 예전에 저장된 고객 가격(apply.p)은 지우지 않고 쓰지 않음
  const priced = (cfg, key, we, price, sprice) => ({ price, sprice });
  function lines(d, items, o){
    o=o||{}; const we=!!o.we, pre=we ? '주말/공휴일' : '평일', cfg=o.raw ? {hide:{}, p:{}} : cfgOf(d), off=k=>!o.raw && hidden(cfg, k);   // raw(신청서 관리) = 처음엔 숨김인 줄(기타)도 모두
    const find = src => items.find(x=>ns(x.src)===ns(src));
    const dayIt = it => !/네이버/.test(it.src) && String(it.src).startsWith(pre) && it.price!=null && !it.merged;
    const L={view:[], meal:[], vprog:[], prog:[], coupon:[], goods:[], etc:[]}, ord=o.order || cfgOf(d).order, tmc=cfgOf(d);
    //  used = 어느 묶음에 쓰인 품목(빈칸 뺀 이름 · 숨긴 줄도) — 나머지는 「기타」 (2026-12-24 운영팀 「품목 관리가 변동될 때마다 연동 · 꼭 되게」)
    const used = new Set(), use = src => { if(src) used.add(ns(src)); };
    //  그날 고를 수 있는가 = 단체 화면 itemSelectHTML 의 dayOk 와 같음(이름 앞 평일 · 주말/공휴일 → 품목 관리 「요일」 칸 → 이름 속 평일 · 주말 → 요일 무관)
    const red=we, dayOk = it => { const s=String(it.src); if(/^(평일|주말\/공휴일|공휴일)/.test(s)) return s.startsWith(pre);
      if(it.day==='day' || it.day==='end') return (it.day==='end')===red;
      return /주말|공휴일/.test(s) ? red : /평일/.test(s) ? !red : true; };
    const noDay = l => String(l).replace(/^(평일|주말\/공휴일|공휴일)\s*/,'').replace(/\s*\((평일|주말\/공휴일|주말|공휴일)\)/g,'').replace(/\s{2,}/g,' ').trim() || l;
    const sellable = it => it.price!=null && !it.merged && !/네이버/.test(it.src) && dayOk(it);   // 그날 파는 품목 (예전 dayIt = 이름 앞 평일 · 주말만 → 「요일」 칸 · 요일 없는 품목도 · 2026-12-24)
    const tmSet = r => { if(r.time){ const t=tmOf(tmc, r.key); r.tmin=t.a; r.tmax=t.b; } return r; };   // 고를 수 있는 시각 (신청서 관리 · 2026-12-21)
    const push = (arr, r) => { use(r.src); if(off(r.key)) return; tmSet(r); Object.assign(r, priced(cfg, r.key, we, r.price, r.sprice)); arr.push(o.raw ? r : named(cfg, r)); };
    const views=items.filter(it=>it.kind==='view' && sellable(it)), timed=views.filter(it=>/\(\d\d:00~/.test(it.src)), vb0=timed[0] || views[0];   // vb0 = 그날 관람권 (관람료만 받는 할인의 몫 vpart)
    //  이름 앞에 평일 · 주말이 없는 관람(품목 관리에서 새로 더한 것 · 「요일」 칸으로 나눔)은 품목 이름 그대로 (2026-12-24 · 예전 관람 줄의 열쇠 · 이름은 그대로)
    const vName = it => /^(평일|주말\/공휴일|공휴일)/.test(String(it.src)) ? viewLabel(it.src) : noDay(String(it.name||'').trim() || it.src);
    (timed.length ? timed : views).forEach(it=>push(L.view, { key:'vw|'+ns(vName(it)), name:vName(it), type:'vw', unit:'명', time:false, disc:!!it.disc, price:it.price, sprice:stuP(it), src:it.src }));
    //  몽몽마방 메뉴 = 기본 몽몽마방 메뉴(base.mabang) + 「(관람, 몽몽마방 ○○)」 묶음이 있는 메뉴 (2026-12-18 운영팀 「사유의 밥상은 넣고 한식 스페셜은 빼고」)
    const mbName = it => String(it.name||'').trim() || (((d&&d.base)||{}).mbName||{})[it.orig||it.src] || MB_DEF[it.orig||it.src] || it.src;
    const mbBase = new Set((((d&&d.base)||{}).mabang||[]).map(ns));
    const mbPkg = n => items.find(it=>it.kind==='package' && dayIt(it) && ns(it.src).includes(ns('(관람,몽몽마방'+n+')')));
    const anyPkg = n => items.some(it=>it.kind==='package' && ns(it.src).includes(ns('(관람,몽몽마방'+n+')')));
    const menus = items.filter(it=>it.price!=null && !it.merged && ((it.orig && mbBase.has(ns(it.orig))) || (it.kind==='mabang' && anyPkg(mbName(it)))))
      .map(it=>({ src:it.src, name:mbName(it), price:it.price })).sort((a,b)=>b.price-a.price);
    //  관람 + 식사: 이름이 「…(관람, ○○)」 모양이 아니어도(품목 관리에서 새로 더한 것) 품목 이름으로 · 요일은 dayOk (2026-12-24)
    items.filter(it=>it.kind==='package' && sellable(it) && !/몽몽마방/.test(it.src)).forEach(it=>{ const m=String(it.src).match(/\(관람,\s*(.+)\)$/); const name = m ? '관람 + '+m[1].trim() : noDay(String(it.name||'').trim() || it.src);
      push(L.meal, { key:'pk|'+ns(name), name, type:'pk', unit:'명', time:false, disc:!!it.disc, price:it.price, sprice:stuP(it), src:it.src, sadam:/사담/.test(name), vpart:vb0 ? vb0.price : null, svpart:vb0 ? stuP(vb0) : null }); });
    //  관람 + 프로그램 = 품목 관리 구분 「관람+프로그램」(vprog · 2026-12-21 운영팀 「품목관리와 연동 · 관람+프로그램 신설」) — 관람 + 식사와 같은 방식(type pk · 관람 몫 vpart)
    //   그날 고를 수 있는가 = 단체 화면 itemSelectHTML 의 dayOk 와 같음(이름 앞 평일 · 주말/공휴일 → 품목 관리 「요일」 칸 → 이름 속 평일 · 주말 → 요일 무관)
    //   해오름 산책(평일 · 주말): 품목관리에서 관람+프로그램이면 이 묶음에 「새벽 해오름 산책」 줄(열쇠 pg|haeorum 그대로 — 숨기기 · 이름 · 단체 예약 해오름 칸으로 가는 길 그대로)
    //    · 프로그램 묶음에서는 빠짐 · 관람과 함께 못 고름(pkg) (2026-12-21 운영팀 「해오름 산책도 관람+프로그램」) · 품목관리 구분이 다른 것이면 예전처럼 프로그램 묶음
    //   이름에 시각(10:00~11:00)이 있는 품목은 같은 이름 · 같은 가격이어도 줄이 따로 보이게 시각을 붙임(동행 산책 · 2026-12-21)
    const hae=new Set([SY_GOPT.PROGS.find(p=>p.key==='haeorum'), {src:SY_GOPT.HAEORUM_WE}].filter(Boolean).map(p=>ns(p.src)));
    let haeIn = false; const HAE = SY_GOPT.PROGS.find(p=>p.key==='haeorum');
    items.filter(it=>it.kind==='vprog' && !it.merged && it.price!=null && !/네이버/.test(it.src) && dayOk(it)).forEach(it=>{
      if(hae.has(ns(it.src))){ use(it.src); if(HAE && !haeIn){ haeIn=true; push(L.vprog, { key:'pg|haeorum', name:HAE.label, type:'pe', pkg:true, unit:'명', time:true, price:it.price, sprice:stuP(it), src:it.src }); } return; }
      const m=String(it.src).match(/\(관람,\s*(.+)\)$/), tm=(String(it.src).match(/\d\d:\d\d\s*~\s*\d\d:\d\d/)||[''])[0].replace(/\s/g,'');
      let name = m ? '관람 + '+noDay(m[1].trim()) : noDay(String(it.name||'').trim() || it.src); if(tm && !ns(name).includes(tm)) name += ' '+tm;
      push(L.vprog, { key:'vp|'+ns(name), name, type:'pk', unit:'명', time:false, disc:!!it.disc, price:it.price, sprice:stuP(it), src:it.src, sadam:false, vpart:vb0 ? vb0.price : null, svpart:vb0 ? stuP(vb0) : null }); });
    menus.forEach(m=>{ use(m.src); const p=mbPkg(m.name); if(p) use(p.src); });
    if(menus.length && !off('mb')){ const vb=timed[0] || views[0];
      const ms=menus.map(m=>{ const p=mbPkg(m.name); return { key:mbKey(m.name), name:m.name, src:p ? p.src : m.src, price:p ? p.price : (vb ? vb.price + m.price : m.price), sprice:p ? stuP(p) : (vb && stuP(vb)!=null ? stuP(vb) + m.price : null),
          disc:p ? !!p.disc : !!(vb && vb.disc), dpart:p || !vb ? null : vb.price, sdpart:p || !vb ? null : stuP(vb), vpart:p && vb ? vb.price : null, svpart:p && vb ? stuP(vb) : null }; })
        .filter(m=>!off(m.key)).map(m=>Object.assign(m, priced(cfg, m.key, we, m.price, m.sprice)));
      ms.splice(0, ms.length, ...ordered(ms, ord.mbm)); ms.forEach(m=>{ const v=String((cfg.nm||{})[m.key]||'').trim(); if(v) m.label=v; }); if(!o.raw) ms.splice(0, ms.length, ...uniq(ms, m=>m.label||m.name));   // 메뉴는 고르는 값(name)은 그대로 · 보이는 글만 label
      if(ms.length){ const r=tmSet({ key:'mb', name:'관람 + 몽몽마방', type:'mb', unit:'명', time:true, menus:ms }), cur=ms.find(m=>m.name===o.menu) || null;
        Object.assign(r, cur ? { price:cur.price, sprice:cur.sprice, src:cur.src, disc:cur.disc, dpart:cur.dpart, sdpart:cur.sdpart, vpart:cur.vpart, svpart:cur.svpart } : { price:null, sprice:null, src:'' }); L.meal.push(o.raw ? r : named(cfg, r)); } }
    //  차방 대관 · 당두봉갈 대관 = 「장소 대관」 한 줄 (2026-12-18 운영팀 「장소는 우리가 정함」 · 열쇠 pg|rent · 서버가 예약 메모에 「대관 신청 들어옴」)
    const RENT = Object.freeze({grp:'프로그램(시간)', key:'rent', label:'장소 대관', src:'대관'});
    const progs = [];
    [...SY_GOPT.PROGS.filter(p=>p.key!=='gaga' && p.key!=='seminar2'), ...SY_GOPT.extraProgs((d&&d.base) ? {...d.base, edits:d.edits, added:d.added} : d)].forEach(p=>{
      if(p.key==='chabang' || p.key==='dangdu'){ if(!progs.includes(RENT)) progs.push(RENT); return; } progs.push(p); });
    progs.forEach(p=>{ if(p.key==='haeorum' && haeIn) return;   // 해오름이 관람 + 프로그램 묶음에 있으면 여기서는 뺌
      const t=p.grp==='프로그램(시간)', src=p.key==='haeorum' && we ? SY_GOPT.HAEORUM_WE : p.src, it=find(src);
      push(L.prog, { key:'pg|'+p.key, name:p.label, type:t ? 'pt' : 'pe', unit:t ? (/^seminar/.test(p.key) ? '회' : '시간') : '명', time:true, price:it ? it.price : null, sprice:t ? null : stuP(it), src }); });
    //  음료쿠폰은 굿즈와 따로 묶음 (2026-12-18 운영팀 · 품목 관리 구분 coupon 이거나 이름에 「음료쿠폰」)
    //   단위: 음료쿠폰 = 「장」 · 굿즈 = 「개」 (2026-12-21 운영팀 · 글자만 — 보내는 수량은 그대로)
    items.filter(it=>(it.kind==='goods' || it.kind==='coupon') && !it.merged).forEach(it=>{ const cp=it.kind==='coupon' || /음료쿠폰/.test(it.src); push(cp ? L.coupon : L.goods, { key:'gd|'+ns(it.src), name:String(it.name||'').trim()||it.src, type:'gd', unit:cp ? '장' : '개', time:false, price:it.price, sprice:null, src:it.src }); });
    //  굿즈 · 음료쿠폰은 보이는 이름 가나다순 (2026-12-18 운영팀 · 신청서 관리 · 고객 신청서 같음)
    //  기타 = 위 어느 묶음에도 쓰이지 않은 그날 품목 (처음엔 숨김 · 신청서 관리에서 체크하면 보임 · 단체 예약에는 굿즈처럼 「이름 x수량」 · 2026-12-24)
    //   관람 · 관람+식사 · 관람+프로그램 · 식사 구분은 단위 「명」 · 그 밖 「개」 · 학생 따로 · 시각 · 할인은 없음
    progs.forEach(p=>{ use(p.src); if(p.key==='haeorum') use(SY_GOPT.HAEORUM_WE); });
    items.filter(it=>sellable(it) && !used.has(ns(it.src)) && !(it.orig && used.has(ns(it.orig)))).forEach(it=>{ const nm=String(it.name||'').trim() || it.src;
      if(L.etc.some(r=>r.src===it.src)) return; push(L.etc, { key:'et|'+ns(it.src), name:nm, type:'gd', unit:['view','package','vprog','food','mabang'].includes(it.kind) ? '명' : '개', time:false, price:it.price, sprice:null, src:it.src }); });
    [L.goods, L.coupon, L.etc].forEach(a=>a.sort((x,y)=>String(x.name).localeCompare(String(y.name),'ko')));
    ['view','meal','vprog','prog'].forEach(g=>{ L[g]=ordered(L[g], ord[g]); });   // 관람 · 관람+식사 · 관람+프로그램 · 프로그램 = 신청서 관리에서 끌어 정한 순서
    if(!o.raw) Object.keys(L).forEach(g=>{ L[g]=uniq(L[g], r=>r.name); });
    return L;
  }
  return Object.freeze({ build, lines, cfgOf, mbKey, viewLabel, ns, ordered, defName, hidden, DEF_OFF, defOff, TM_DEF, tmOf });
})();
// ▣ js/common/17-scroll-keep.js — 다시 그려도 스크롤 자리 그대로 (모든 화면 · 할 일 없음 · 2026-12-22 운영팀 「다시 그려도 스크롤이 맨 위로 올라가지 않게 · 개인업무 말고 나의 할일 · 다른 곳도」 · 헌법 서른하나)
//  까닭: 화면들은 다른 사람이 저장하면(SY.live) · 30초마다 · 체크할 때 목록을 innerHTML 로 통째로 다시 그림 → 그 안에서 스크롤하던 상자(칸 · 카드 목록 · 표)가 새 상자로 바뀌어 맨 위로 감
//  하는 일: 사람이 스크롤한 상자를 기억해 두고(scroll 이벤트) · 어떤 요소의 innerHTML 을 바꾸기 바로 전에 그 안의 스크롤 자리를 재어 · 바꾼 뒤 같은 자리의 새 상자에 되돌림
//   같은 자리 = 바꾼 요소에서 그 상자까지의 길(층마다 태그 · id · data-… · class · 같은 것 가운데 몇째) — 순서가 바뀌어도 id · data-… 가 있으면 따라감
//   새 내용에 그 상자가 없으면(잠깐 「불러오는 중」 등) 5초 안에 같은 요소를 다시 그릴 때 되돌림
//   일부러 맨 위로 보내는 곳(탭 · 구분을 바꿈)은 그리기 전에 그 상자의 scrollTop=0 을 하면 그대로 0 (그리기 바로 전 값을 재므로) · 아예 빼려면 그 요소(나 감싼 상자)에 data-noscrollkeep
(function syScrollKeep(){ if(window.__syScrollKeep) return; window.__syScrollKeep=1;
  const D=Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'); if(!D || !D.set) return;
  const seen=new Set();   // 사람이(또는 화면이) 스크롤한 상자
  document.addEventListener('scroll', e=>{ const t=e.target; if(t && t.nodeType===1 && t!==document.documentElement && t!==document.body) seen.add(t); }, {capture:true, passive:true});
  const step = el => { const p=el.parentElement, tag=el.tagName, id=el.id||'', da=[...el.attributes].filter(a=>/^data-/.test(a.name) && !/^data-sy-|^data-notip/.test(a.name)).map(a=>a.name+'='+a.value).join('&'),
      cls=[...el.classList].filter(c=>!/^(on|open|off|active|sel|selected|dirty|late|today|hidden|show|sy-drag\w*|sy-sort\w*)$/.test(c)).sort().join('.');
    const same = c => c.tagName===tag && (c.id||'')===id && (id || [...c.attributes].filter(a=>/^data-/.test(a.name) && !/^data-sy-|^data-notip/.test(a.name)).map(a=>a.name+'='+a.value).join('&')===da)
      && [...c.classList].filter(x=>!/^(on|open|off|active|sel|selected|dirty|late|today|hidden|show|sy-drag\w*|sy-sort\w*)$/.test(x)).sort().join('.')===cls;
    const n = p ? [...p.children].filter(same).indexOf(el) : 0; return {same, n, k:[tag, id, da, cls, n].join('|')}; };
  const pathOf = (root, el) => { const P=[]; for(let x=el; x && x!==root; x=x.parentElement) P.unshift(step(x)); return P; };
  const find = (root, P) => { let x=root; for(const s of P){ const c=[...x.children].filter(s.same)[s.n]; if(!c) return null; x=c; } return x; };
  const pend=new WeakMap();   // 되돌리지 못한 자리 (요소 → {L, at})
  const save = root => { const L=[]; seen.forEach(el=>{ if(!el.isConnected){ seen.delete(el); return; } if(el!==root && root.contains(el) && (el.scrollTop || el.scrollLeft) && !el.closest('[data-noscrollkeep]')){ const P=pathOf(root, el); L.push({P, k:P.map(s=>s.k).join('/'), t:el.scrollTop, l:el.scrollLeft}); } }); return L; };
  const put = (root, L) => L.filter(s=>{ const el=find(root, s.P); if(!el) return true; if(el.scrollTop!==s.t) el.scrollTop=s.t; if(el.scrollLeft!==s.l) el.scrollLeft=s.l; seen.add(el); return false; });
  Object.defineProperty(Element.prototype, 'innerHTML', {configurable:true, enumerable:D.enumerable, get(){ return D.get.call(this); },
    set(v){ if(!this.isConnected || !seen.size || this.closest('[data-noscrollkeep]')){ D.set.call(this, v); return; }
      let L=save(this), at=Date.now(); const old=pend.get(this); if(old && at-old.at<5000){ L=[...L, ...old.L.filter(o=>!L.some(s=>s.k===o.k))]; at=old.at; } pend.delete(this);
      D.set.call(this, v); if(!L.length) return;
      const left=put(this, L); if(left.length) pend.set(this, {L:left, at}); } });
})();
// ▣ js/common/18-tab-win.js — 탭이 있는 팝업은 가장 긴 탭 기준으로 윗변 고정 (2026-12-22 운영팀 「탭을 누를 때마다 높이가 달라져 가운데로 자꾸 맞춰지는 것은 별로 · 가장 긴 것에서 위로 고정」 · 헌법 스물여덟의 예외)
//  하는 일: 창을 열 때 모든 탭의 높이를 재어 가장 긴 높이를 구하고 · 창 윗변을 「가장 긴 탭이 화면 가운데일 때」 자리에 고정 → 탭을 바꿔도 윗변은 그대로 · 짧은 탭은 아래쪽만 줄어듦
//   가장 긴 탭이 화면보다 길면 윗변은 가림의 위 여백 자리(지금 규칙처럼 위부터 보이고 스크롤)
//   화면 크기가 바뀌면 다시 잼 · 열린 뒤 내용이 더 길어지면(불러오기 · 그림) 그 높이를 새 기준으로 · 닫으면 잊음(다음에 열 때 다시 잼)
//  만드는 법 (화면마다 자리를 적지 않음 · 모양은 css/menu.css 「탭이 있는 팝업」):
//   ① 탭 내용이 창 안에 모두 있고 hidden 으로 바꾸는 창 = 창 상자에 data-tabwin · 탭 내용마다 data-tabpane — 할 일 끝
//   ② 탭을 누를 때 내용을 새로 그리는 창 = SY_TABWIN.bind(창 상자, {keys:()=>['a','b'], cur:()=>지금 탭, show:k=>그 탭을 그림})
//      (열 때 탭마다 show 를 불러 잰 뒤 cur 로 되돌림 · 같은 순간 안이라 화면에는 보이지 않음) · 손으로 다시 재기 SY_TABWIN.update(창 상자)
//   ③ 거르기 · 찾기로 줄 수가 끝없이 바뀌는 목록 창 = bind(창 상자, {full:true}) (keys 와 함께 써도 됨) — 가장 긴 높이 = 창의 max-height(화면 CSS 가 정한 한계) · 짧은 목록도 윗변은 그 자리 (2026-12-24 단체예약 목록 · 예약 목록)
var SY_TABWIN = (function(){
  const D=document, CFG=new WeakMap(), ST=new WeakMap();
  const shown = b => !!(b.isConnected && b.getClientRects().length && b.offsetHeight);
  function measure(b){ let max=b.offsetHeight; const c=CFG.get(b);
    if(c && c.keys){ let cur; try{ cur=c.cur(); (c.keys()||[]).forEach(k=>{ c.show(k); max=Math.max(max, b.offsetHeight); }); }catch(_){} try{ c.show(cur); }catch(_){} }
    if(c && c.full){ const m=parseFloat(getComputedStyle(b).maxHeight); if(m>0 && isFinite(m)) max=Math.max(max, m); }   // ③ 창 높이의 한계까지 자랄 수 있는 목록 창
    const P=[...b.querySelectorAll('[data-tabpane]')];
    if(P.length>1){ const was=P.map(p=>p.hidden); P.forEach((_, i)=>{ P.forEach((q, j)=>{ q.hidden = j!==i; }); max=Math.max(max, b.offsetHeight); }); P.forEach((p, i)=>{ p.hidden=was[i]; }); }
    return max; }
  function place(b){ const s=ST.get(b), o=b.parentElement; if(!s || !o) return;
    const cs=getComputedStyle(o), pt=parseFloat(cs.paddingTop)||0, pb=parseFloat(cs.paddingBottom)||0, room=o.clientHeight-pt-pb;
    b.style.setProperty('--sy-tabtop', Math.max(0, Math.floor((room - s.max)/2))+'px'); b.classList.add('sy-tabtop'); }
  function open(b){ b.classList.remove('sy-tabtop'); ST.set(b, {max:measure(b)}); place(b); }
  function shut(b){ ST.delete(b); b.classList.remove('sy-tabtop'); b.style.removeProperty('--sy-tabtop'); }
  //  열림 · 닫힘 살피기: 가림의 hidden 이 바뀌거나 body 에 창이 붙으면 (그리기 전 · 같은 순간) · 크기가 바뀌면(ResizeObserver)
  const RO = typeof ResizeObserver==='function' ? new ResizeObserver(es=>es.forEach(e=>{ const b=e.target;
    if(!shown(b)){ if(ST.has(b)) shut(b); return; }
    if(!ST.has(b)){ requestAnimationFrame(()=>{ if(shown(b) && !ST.has(b)) open(b); }); return; }   // 다른 길로 열린 창 — 다음 순간에
    const s=ST.get(b), h=b.offsetHeight; if(h>s.max+1){ s.max=h; place(b); } })) : null;
  function scan(){ D.querySelectorAll('[data-tabwin]').forEach(b=>{ if(RO && !b._syTw){ b._syTw=1; RO.observe(b); }
    if(shown(b)){ if(!ST.has(b)) open(b); } else if(ST.has(b)) shut(b); }); }
  let q=0; const kick=()=>{ if(q) return; q=1; queueMicrotask(()=>{ q=0; scan(); }); };
  const MO=new MutationObserver(kick);
  const start=()=>{ MO.observe(D.documentElement, {attributes:true, attributeFilter:['hidden'], subtree:true}); if(D.body) MO.observe(D.body, {childList:true}); scan(); };
  if(D.readyState==='loading') D.addEventListener('DOMContentLoaded', start); else start();
  let rt=0; addEventListener('resize', ()=>{ clearTimeout(rt); rt=setTimeout(()=>{ D.querySelectorAll('[data-tabwin]').forEach(b=>{ if(ST.has(b) && shown(b)) open(b); }); }, 80); });
  return Object.freeze({
    bind(b, c){ if(!b) return; CFG.set(b, c||{}); b.setAttribute('data-tabwin', ''); kick(); },
    update(b){ if(b && ST.has(b) && shown(b)) open(b); }
  });
})();
// ▣ js/common/19-closed-days.js — 휴관일 SY_CLOSED: 첫 화면 캘린더 구분 「휴관」 · 하루 종일(시각 없음)인 일정의 날짜 (2026-12-22 운영팀 「휴장일 막아 줘」)
//  고객 신청서(apply · visit) = 서버 closedDays(로그인 없이 날짜만 · api 94) 를 SY_CLOSED.load() 로 받음 · 못 받으면 비어 있음(막지 않음)
//  직원 화면 = 이미 받은 기록(calls 의 calendardb)에서 SY_CLOSED.daysOf(items) · 규칙은 서버 cloudflare/worker.js closedDays 와 같게(기간이면 d ~ d2 · 지운 일정은 rows 에서 빠짐)
//  달력(js/common/08-ui-pickers.js 날짜 창)은 날짜 칸에 data-closedoff 가 있으면 휴관일 · min/max 밖 날을 흐리게 막음
(function(){
  const ok = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v||''));
  const fromRows = rows => { const out=new Set();
    (Array.isArray(rows) ? rows : []).forEach(r=>{ if(!r || typeof r!=='object' || String(r.cat||'')!=='휴관' || String(r.tm||'').trim() || !ok(r.d)) return;
      const end = ok(r.d2) && r.d2>r.d ? r.d2 : r.d, x=new Date(r.d+'T00:00:00Z');
      for(let i=0;i<800;i++){ const v=x.toISOString().slice(0,10); if(v>end) break; out.add(v); x.setUTCDate(x.getUTCDate()+1); } });
    return out; };
  const rowsOf = items => { const it=(items||[]).find(x=>x && x.id==='calendardb' && !x.deleted); let h={}; try{ h=JSON.parse((it||{}).history||'{}')||{}; }catch(_){ h={}; } return h.rows; };
  let days = new Set();
  const S = {
    has: v => days.has(String(v||'')),                 // 받아 둔 휴관일인가 (load 뒤)
    set: list => { days = new Set((list||[]).filter(ok)); document.dispatchEvent(new CustomEvent('sy-closed')); },
    load: () => SY.callRaw({action:'closedDays'}).then(j=>{ if(j && j.ok && Array.isArray(j.days)) S.set(j.days); return S; }).catch(()=>S),
    daysOf: items => fromRows(rowsOf(items)),          // 직원 화면: 받은 기록에서 바로 (Set)
    fromRows
  };
  window.SY_CLOSED = Object.freeze(S);
})();
// ▣ js/common/20-form-fields.js — 고객 신청서의 받을 항목 (단체예약 신청서 apply · 사전답사 신청서 visit) — 칸마다 보이기 · 필수 · 미정 버튼 · 칸 이름 · 안내 글 「?」 (2026-12-23)
// ===== 받을 항목 (2026-12-23 운영팀 「고객으로부터 받을 항목이랑 미정버튼을 만들지, 필수로 할지 등의 여부도 다 결정이 될 수 있도록」 · docs/화면/문서-설정.md) =====
//  설정 = {열쇠:{h:1 숨김 · r:1|0 필수 · t:1|0 미정 버튼 · l:'칸 이름' · q:'안내 글'(빈 글 = 「?」 없음)}} — 처음 값(아래 DEF)과 다를 때만 적음 · 하나도 없으면 지금 화면 그대로
//   단체예약 신청서 = 품목 자료(kv catalog)의 apply.fld (단체 「예약 신청서 관리」 › 받을 항목 · 서버 gaApplyCfg) · 사전답사 = kv gdoccfg 의 visit.fld (「사전답사 신청서 관리」 · 서버 gdocCfgSet)
//  잠금(lock) = 꼭 받아야 하는 칸 — s 보이기를 끌 수 없음 · r 필수를 끌 수 없음 (예약을 만들고 연락하는 데 필요하거나 휴관일 · 지난 날짜 · 인원 대조 같은 규칙이 기대는 칸 · why = 말풍선)
//  서버(cloudflare/worker.js FLD_DEF)에 같은 처음 값 · 잠금이 한 벌 더 있음 — 바꾸면 둘 다
var SY_FORMF = (()=>{
  const W_CONTACT = '예약을 만들고 고객께 연락하는 데 꼭 필요한 칸이라 끄거나 필수를 풀 수 없습니다.';
  const W_RULE = '휴관일 · 지난 날짜 · 인원 대조 같은 규칙이 이 칸을 보고 막기 때문에 숨길 수 없습니다. 필수 · 미정 버튼 · 이름은 바꿀 수 있습니다.';
  const W_ITEMS = '신청서의 중심이라 숨길 수 없습니다. 필수 · 이름은 바꿀 수 있습니다.';
  const DEF = {
    apply: [
      {k:'org', l:'단체명', r:1, lock:'sr', why:W_CONTACT},
      {k:'name', l:'담당자 성함', r:1, lock:'sr', why:W_CONTACT},
      {k:'phone', l:'연락처', r:1, lock:'sr', why:W_CONTACT},
      {k:'email', l:'이메일', r:1, q:'사유원 안내서와 견적서 등 방문에 필요한 서류를 보내 드리기 위해 미리 여쭙습니다.'},
      {k:'date', l:'방문일', r:1, t:1, tbd:1, lock:'s', why:W_RULE, q:'여러 날짜 중에서 정하고 싶으시면, 가장 원하시는 날을 방문일로 고르시고 다른 희망일은 아래 「기타 문의」 칸에 적어 주세요.'},
      {k:'tin', l:'입장 시각', r:1, t:1, tbd:1, q:'입장 마감은 오후 3시입니다. 오후 3시 전까지 입장해 주세요.'},
      {k:'people', l:'관람 인원', r:1, t:1, tbd:1, lock:'s', why:W_RULE},
      {k:'veh', l:'차량', r:1, t:1, tbd:1},
      {k:'pay', l:'결제 방법', r:1, t:1, tbd:1},
      {k:'items', l:'원하는 품목', r:1, lock:'s', why:W_ITEMS},
      {k:'memo', l:'기타 문의', r:0},
    ],
    visit: [
      {k:'date', l:'답사 희망일', r:1, tbd:1, lock:'s', why:W_RULE},
      {k:'tin', l:'입장 시각', r:0, tbd:1},
      {k:'people', l:'답사 인원', r:1, tbd:1, lock:'s', why:W_RULE},
      {k:'name', l:'신청자 성함', r:1, lock:'sr', why:W_CONTACT},
      {k:'phone', l:'연락처', r:1, lock:'sr', why:W_CONTACT},
      {k:'memo', l:'요청 사항', r:0},
    ],
    //  대관 신청서 (rapply.html · 대관고객 응대 문서 창 톱니 「대관 신청서 관리」 · kv gdoccfg 의 rapply.fld · 서버 FLD_DEF.rapply 와 같게 · 2026-12-26)
    rapply: [
      {k:'org', l:'업체명', r:1, lock:'sr', why:W_CONTACT},
      {k:'name', l:'담당자 성함', r:1, lock:'sr', why:W_CONTACT},
      {k:'phone', l:'연락처', r:1, lock:'sr', why:W_CONTACT},
      {k:'email', l:'이메일', r:0},
      {k:'date', l:'대관일', r:0, t:1, tbd:1},
      {k:'people', l:'예정 인원', r:0, t:1, tbd:1},
      {k:'tin', l:'입장 시각', r:0},
      {k:'tout', l:'퇴장 시각', r:0},
      {k:'pay', l:'결제 방법', r:0, t:1, tbd:1},
      {k:'veh', l:'차량', r:0, t:1, tbd:1},
      {k:'progs', l:'대관 프로그램', r:1, lock:'sr', why:W_ITEMS},
      {k:'memo', l:'기타 문의', r:0},
    ] };
  //  한 칸의 실제 값 {k, show, req, tbd, label, help, d(처음 값)} — 잠긴 것은 설정과 상관없이 처음 값
  const one = (d, c) => { c = c && typeof c==='object' ? c : {}; const L=d.lock||'';
    const show = L.includes('s') ? true : !c.h;
    const req = L.includes('r') ? !!d.r : ('r' in c ? !!c.r : !!d.r);
    const tbd = d.tbd ? ('t' in c ? !!c.t : !!d.t) : false;
    const label = String(c.l||'').trim() || d.l, help = 'q' in c ? String(c.q||'').trim() : (d.q||'');
    return {k:d.k, show, req, tbd, label, help, d}; };
  const eff = (form, fld) => { const F=fld && typeof fld==='object' ? fld : {}, out={}; (DEF[form]||[]).forEach(d=>{ out[d.k]=one(d, F[d.k]); }); return out; };
  //  설정 다듬기 (창에서 고친 것 → 처음 값과 다른 것만)
  const pack = (form, cur) => { const out={}; (DEF[form]||[]).forEach(d=>{ const c=(cur||{})[d.k]; if(!c) return; const L=d.lock||'', o={};
      if(!L.includes('s') && c.show===false) o.h=1;
      if(!L.includes('r') && !!c.req!==!!d.r) o.r=c.req ? 1 : 0;
      if(d.tbd && !!c.tbd!==!!d.t) o.t=c.tbd ? 1 : 0;
      const l=String(c.label||'').trim(); if(l && l!==d.l) o.l=l.slice(0, 40);
      const q=String(c.help==null ? (d.q||'') : c.help).trim(); if(q!==(d.q||'')) o.q=q.slice(0, 400);
      if(Object.keys(o).length) out[d.k]=o; }); return out; };
  // ===== 드롭다운 선택지 (2026-12-24 운영팀 「받을 항목에 드롭다운에 들어가는 것들도 다 수정 · 결제 방법 드롭다운에 해당되는 결제 링크 이런 것들도」) =====
  //  고객 신청서의 드롭다운 = 결제 방법(pay) · 차량(veh) — 선택지마다 이름 · 보이기 · 순서(끌기) · 안내 글(고르면 칸 아래) · 링크(고르면 칸 아래 주소) · 딸린 칸 이름(결제링크 = 현장 재결제 체크 · 세금계산서 = 발행일)
  //  설정 = 품목 자료의 apply.opt = {pay:[{id, k, c, l, h, q, u, x}…], veh:[…]} (순서 = 신청서 순서 · 처음 값과 같으면 저장하지 않음 · 서버 gaApplyCfg optClean)
  //   k = 단체 예약에 들어가는 값(SY_GOPT.PAYS · VTYPES 의 이름 — 저장되는 값은 늘 이것 · 이름만 바꿔도 단체 예약 · 이미 받은 신청서는 그대로)
  //   c = 직원이 더한 선택지(id 'c…') — 고객이 고르면 k 로 보내고 그 이름은 따로(결제 = 기타면 payEtc · 그 밖 pOpt / 차량 vOpt → 예약 메모)
  //   저장 목록에 없는 기본 선택지(나중에 코드에 더한 것)는 맨 뒤에 붙음 · 미정은 드롭다운이 아니라 칸 이름 줄의 「미정」 체크
  const ODEF = {
    pay: [ {k:'결제링크', x:'현장에서 카드로 다시 결제할 수 있음', xl:'현장 재결제 체크'}, {k:'현장 결제', h:1}, {k:'세금계산서', x:'발행일', xl:'발행일 칸'},
      {k:'수기카드', q:'담당자가 연락드려 카드번호 · 유효기간 · 생년월일(법인카드는 사업자번호) · 비밀번호 앞 2자리 · 할부 개월을 여쭤봅니다.'}, {k:'기타'} ],
    veh: [ {k:'버스'}, {k:'승용'}, {k:'혼합'} ] };
  const ONAME = { pay:'결제 방법', veh:'차량' };
  const okUrl = u => /^https?:\/\/[^\s/$.?#][^\s]*\.[^\s]+$/i.test(String(u||'').trim()) && String(u).trim().length<=300;
  const odef = (kind, k) => (ODEF[kind]||[]).find(d=>d.k===k) || null;
  //  실제 선택지 목록 (숨긴 것도 · 순서대로) → [{id, k, c, label, show, q, u, x, xl, d}]
  function opts(kind, saved){ const D=ODEF[kind]||[], S=Array.isArray(saved) ? saved : [], out=[], seen=new Set();
    const one = (s, c) => { const d=odef(kind, s.k); if(!d) return null; const id=c ? String(s.id||'') : d.k; if(!id || seen.has(id)) return null; seen.add(id);
      const label=String(s.l||'').trim() || (c ? '' : d.k); if(!label) return null;
      return { id, k:d.k, c:!!c, label, show: 'h' in s ? !s.h : !d.h, q: 'q' in s ? String(s.q||'').trim() : (d.q||''), u: okUrl(s.u) ? String(s.u).trim() : '', x: String(s.x||'').trim() || (d.x||''), xl:d.xl||'', d }; };
    S.forEach(s=>{ if(!s || typeof s!=='object') return; const r=one(s, !!s.c); if(r) out.push(r); });
    D.forEach(d=>{ if(!seen.has(d.k)){ const r=one({k:d.k}, false); if(r) out.push(r); } });
    return out; }
  //  창에서 고친 목록 → 저장할 설정 (처음 값과 같으면 null)
  function optPack(kind, list){ const D=ODEF[kind]||[], out=[];
    (list||[]).forEach(r=>{ const d=odef(kind, r.k); if(!d) return; const o=r.c ? {id:r.id, k:d.k, c:1, l:String(r.label||'').trim().slice(0,40)} : {k:d.k};
      if(!r.c){ const l=String(r.label||'').trim(); if(l && l!==d.k) o.l=l.slice(0,40); }
      if(!!r.show !== !d.h) o.h = r.show ? 0 : 1;
      const q=String(r.q||'').trim(); if(q!==(d.q||'')) o.q=q.slice(0,400);
      const u=String(r.u||'').trim(); if(u) o.u=u.slice(0,300);
      const x=String(r.x||'').trim(); if(d.x && x && x!==d.x) o.x=x.slice(0,60);
      out.push(o); });
    const plain = out.length===D.length && out.every((o,i)=>Object.keys(o).length===1 && o.k===D[i].k);
    return plain ? null : out; }
  //  사전답사 신청서의 글 (2026-12-24 운영팀 「사전 답사 신청서 설정에서 위에 노란색 글씨도 수정」) — notice = 위 노란 안내 · pop = 답사 인원을 2명 이상으로 바꾸면 뜨는 창
  //   저장 = kv gdoccfg 의 visit.txt (처음 값과 다른 것만 · 빈 글도 그대로 = 노란 상자 · 창을 안 보임) · 서버 gdocCfgSet · gdocGet 의 vtxt
  const VTXT = {
    notice:'단체 방문 전에 사유원을 미리 둘러보실 수 있습니다. 사유원 직원의 안내 · 해설 없이 자유롭게 둘러보는 방식이며, 답사는 방문일 이전에만 가능합니다.',
    pop:'사전 답사는 단체예약을 하시는 분들이 방문을 더 원활히 준비하실 수 있도록 1명에 한해 무료로 제공됩니다.\n답사 인원이 2명 이상이면 무료 1명을 뺀 인원의 관람료를 매표소에서 결제해 주세요.\n관람료: 평일 50,000원 · 주말 69,000원' };
  const vtxt = t => { const o={}; Object.keys(VTXT).forEach(k=>{ o[k] = t && typeof t==='object' && typeof t[k]==='string' ? t[k] : VTXT[k]; }); return o; };
  const vtxtPack = cur => { const o={}; Object.keys(VTXT).forEach(k=>{ const v=String((cur||{})[k]==null ? VTXT[k] : cur[k]).replace(/\r\n?/g,'\n').trim().slice(0, 1500); if(v!==VTXT[k]) o[k]=v; }); return o; };
  return { DEF, eff, pack, list:form=>DEF[form]||[], ODEF, ONAME, opts, optPack, okUrl, VTXT, vtxt, vtxtPack };
})();
// ▣ js/common/21-pop-stack.js — 팝업(창)은 나중에 뜬 것이 늘 앞 (2026-12-24 운영팀 「단체예약 목록에서 줄을 누르면 저장 안 한 내용 창이 목록 뒤에 떠서 안 보여 · 나중에 뜰수록 더 앞의 레이어에」 · 헌법 서른둘)
//  하는 일: 창 바깥 가림(아래 POP 목록)이 새로 보이게 되는 순간(그리기 전 · 같은 순간), 지금 열려 있는 다른 가림 가운데 가장 큰 z-index 보다 작거나 같으면
//   그 가림에 z-index = 가장 큰 값 + 1 을 줌 → 나중에 뜬 창이 늘 앞 · 이미 더 큰 값이면 그대로(화면 CSS 의 값이 먼저) · 닫히면 준 값을 거둠(다음에 열 때 다시 셈)
//   같은 순간에 여럿이 함께 뜨면 CSS 값 → HTML 순서대로 쌓음 · 처음 열릴 때 이미 떠 있던 것은 건드리지 않음
//  만드는 법: 할 일 없음 — 가림(.modal · .pmodal …)을 hidden · class · style 어느 것으로 열든 · body 에 새로 붙이든 저절로
//   화면 CSS 에 「이 창은 저 창보다 위」 를 위한 z-index 를 새로 적지 않는다 · 새 가림 이름을 만들면 아래 POP 에 더한다(css/menu.css 「팝업은 화면 가운데」 목록과 같게)
//  대상이 아닌 것: 말풍선(.sy-tip) · 담당 고르기 펼침(.whopop) · 달력 펼침(.calmodal) · 알림 줄(.sy-popbar) · ☰ 메뉴 · 매뉴얼 옆 창 — 이것들은 늘 창보다 위(z-index 가 훨씬 큼)
var SY_POPSTACK = (function(){
  const D=document;
  const POP='.modal,.pmodal,.mn-modal,.cm-modal,.wx-pop,.att-modal,.ap-modal,.gd-modal,.catadd,.dg-wrap,.mypop,.sy-set';
  const OPEN=new Set();     // 지금 보이는 가림
  const MINE=new WeakSet(); // 이 모듈이 z-index 를 준 가림
  const shown = el => !!(el.isConnected && (el.checkVisibility ? el.checkVisibility() : el.getClientRects().length));
  const zOf = el => { const z=parseInt(getComputedStyle(el).zIndex, 10); return isNaN(z) ? 0 : z; };
  const baseZ = el => { if(MINE.has(el)){ el.style.removeProperty('z-index'); MINE.delete(el); } return zOf(el); };
  let ready=false;
  function scan(){
    const all=[...D.querySelectorAll(POP)].filter(el=>!el.parentElement || !el.parentElement.closest(POP));   // 가림 안의 가림(창 안 상자)은 빼고 바깥 것만
    const now=all.filter(shown), fresh=now.filter(el=>!OPEN.has(el));
    [...OPEN].forEach(el=>{ if(!now.includes(el)){ OPEN.delete(el); if(MINE.has(el)){ el.style.removeProperty('z-index'); MINE.delete(el); } } });
    if(!fresh.length) return;
    if(!ready){ fresh.forEach(el=>OPEN.add(el)); return; }
    const order=fresh.map((el, i)=>({el, i, z:baseZ(el)})).sort((a, b)=>a.z-b.z || a.i-b.i);
    order.forEach(({el, z})=>{
      let top=-Infinity; OPEN.forEach(o=>{ top=Math.max(top, zOf(o)); });
      if(top>=z){ el.style.setProperty('z-index', String(top+1)); MINE.add(el); }
      OPEN.add(el);
    });
  }
  let q=0; const kick=()=>{ if(q) return; q=1; queueMicrotask(()=>{ q=0; scan(); }); };
  const MO=new MutationObserver(recs=>{ for(const r of recs){ if(r.type==='childList' ? (r.target===D.body || [...r.addedNodes].some(n=>n.nodeType===1 && n.matches(POP))) : r.target.nodeType===1 && (r.target.matches(POP) || r.attributeName==='hidden')){ kick(); return; } } });
  const start=()=>{ MO.observe(D.documentElement, {attributes:true, attributeFilter:['hidden','class','style','open'], childList:true, subtree:true}); scan(); ready=true; };
  if(D.readyState==='loading') D.addEventListener('DOMContentLoaded', start); else start();
  return Object.freeze({ scan, POP });
})();
//  안내서 「방문 정보 표」 이름 — 칸 이름 · 품목 이름 · 장소 이름 (고객 안내서 js/gdoc.js · 안내서 관리 js/group/23-doc-cfg.js 가 같이 씀 · 2026-12-24 운영팀 「예약 신청서 관리에 있는 명칭으로 · 명칭들이 어떻게 나갈지 새 설정」)
//   품목 이름 = 안내서 관리 › 방문 정보 표에서 고친 이름 → 예약 신청서 관리의 이름(「관람 + 」 뗌) → 예약 칸 이름 · 장소 = 고친 이름 → 처음 값(PL_DEF) → 그대로
//   설정 자료(서버 gdoccfg 의 info.names) = {row:{칸:이름}, off:{칸:1}, gate:입장문 글, it:{품목 열쇠:이름}, pl:{장소:이름}}
window.SY_GINFO = (()=>{
  const ROWS = [['org','단체명'],['date','방문 일시'],['people','확정 인원'],['gate','입장문'],['meal','식사 예약'],['prog','프로그램 신청'],['owner','사유원 담당자']];
  const ROWDEF = Object.fromEntries(ROWS), GATE = '방문 전날 전화로 안내';
  const PLACES = ['앵당삼거리','치허문','곡신문','사담','당두봉갈','차방'], PL_DEF = {'앵당삼거리':'소백세심대 앞 화장실'};
  //  예약 칸 → 신청서 줄 찾기 (식사는 품목 이름 · 그 밖은 신청서 열쇠)
  const ITEMS = [['sadam1','사담 런치 1부','meal',s=>/런치\s*1부/.test(s) && !/윈터/.test(s)],['sadam2','사담 런치 2부','meal',s=>/런치\s*2부/.test(s) && !/윈터/.test(s)],['sadamD','사담 디너','meal',s=>/사담\s*디너/.test(s) && !/윈터/.test(s)],
    ['mabang','몽몽마방','mb'],['gaga','음료쿠폰(가가빈빈)','coupon',s=>/가가빈빈/.test(s)]];
  const ns = s => String(s||'').replace(/\s+/g,''), strip = s => String(s||'').replace(/^관람\s*\+\s*/,'').trim();
  //  예약 신청서 관리의 이름 → {it:{열쇠:이름}, menu:{메뉴:이름}, base:{열쇠:처음 이름}, byName:{처음 이름:열쇠}}
  function apNames(cat){
    const out={it:{}, menu:{}, base:{}, byName:{}}; ITEMS.forEach(([k,n])=>{ out.base[k]=n; out.byName[ns(n)]=k; });
    [['donghaeng','동행 도슨트'],['chabang','차방 대관'],['dangdu','당두봉갈 대관'],['yoga','요가']].forEach(([k,n])=>{ out.base[k]=n; out.byName[ns(n)]=k; });
    if(!cat || !cat.base || typeof SY_APPLY==='undefined') return out;
    let L; try{ L=SY_APPLY.lines(cat, SY_APPLY.build(cat), {}); }catch(_){ return out; }
    ITEMS.forEach(([k,,g,hit])=>{ const arr=g==='mb' ? [] : (L[g]||[]); const r = g==='mb' ? (L.meal||[]).find(x=>x.type==='mb') : arr.find(x=>hit(String(x.src||'')+' '+(x.oname||x.name)));
      if(r){ out.it[k]=strip(r.name); if(r.menus) r.menus.forEach(m=>{ out.menu[ns(m.name)]=m.label||m.name; }); } });
    (L.prog||[]).forEach(r=>{ const k=String(r.key||'').replace(/^pg\|/,''); if(!k || k==='rent') return; const o=r.oname||r.name;
      if(!out.base[k]){ out.base[k]=o; out.byName[ns(o)]=k; } out.it[k]=strip(r.name); });
    return out;
  }
  //  이름 묻기 (cat = 품목 자료 · 없으면 신청서 이름 없이 · cfg = 설정의 names)
  function namer(cat, cfg){
    const A=apNames(cat), c=cfg||{}, N=c.it||{}, P={...PL_DEF, ...(c.pl||{})}, R=c.row||{}, F=c.off||{};
    const keyOf = (k, name) => k || A.byName[ns(name)] || '';
    return { item:(k, name)=>{ const kk=keyOf(k, name); return (kk && (N[kk] || A.it[kk])) || name || ''; },
      menu:m=>A.menu[ns(m)] || m, place:p=>P[p] || P[String(p||'').trim()] || p,
      row:k=>R[k] || ROWDEF[k], off:k=>!!F[k], gate:()=>c.gate || GATE };
  }
  //  설정 창의 품목 줄 [{k, base(예약 칸 이름), ap(신청서 이름)}]
  function itemRows(cat){ const A=apNames(cat); return Object.keys(A.base).map(k=>({k, base:A.base[k], ap:A.it[k]||''})); }
  return Object.freeze({ ROWS, ROWDEF, GATE, PLACES, PL_DEF, namer, itemRows, apNames });
})();
// ▣ js/common/23-holidays.js — 공휴일 목록 한 곳 (SY_HOLI · 날짜 → 이름 · 주말과 겹친 날까지) — 해마다 여기 한 곳만 더한다
// 2026-12-24 리팩토링(점검 표 2): 예전에는 같은 목록이 네 곳에 따로 있었음 — 공통 달력 CP_HOLI(js/common/08-ui-pickers.js) · 첫 화면 캘린더 CAL_HOLI_NM(js/portal/03-calendar.js)
//  · 단체 가격 HOLIDAYS(js/group/12-quote-stage-list.js) · 신규상품 HOL(js/newprodlib.js). 날짜 · 이름은 그대로 옮김(신규상품 것 = 가장 많은 것)
//  쓰는 법: SY_HOLI.names = 모든 날 {날짜:이름} (신규상품 — 설날 · 추석 당일 휴관을 봐야 해서 주말 것까지)
//           SY_HOLI.wd    = 토 · 일이 아닌 날만 Set (공통 달력 · 단체 가격 · 첫 화면 — 예전 세 목록은 주말과 겹친 날을 빼 두었음)
//           SY_HOLI.wdNames = 토 · 일이 아닌 날만 {날짜:이름} (첫 화면 캘린더 이름)
//  아직 따로인 것: 네이버 이관 js/naverxl.js HOLIDAYS(예전부터 날짜가 달라 이번에 합치지 않음 — README 「코드 리팩토링」 표 2) · 근무일정표 js/work/01-base-load-draw.js HOL(해마다 같은 기념일 이름 · 월-일)
//  관공서 공휴일 · 대체공휴일 · 선거일 기준(인사혁신처 고시)
var SY_HOLI = (function(){
  const NM = {'2026-01-01':'신정','2026-02-16':'설날 연휴','2026-02-17':'설날','2026-02-18':'설날 연휴','2026-03-01':'삼일절','2026-03-02':'대체공휴일(삼일절)','2026-05-01':'노동절','2026-05-05':'어린이날',
    '2026-05-24':'부처님오신날','2026-05-25':'대체공휴일(부처님오신날)','2026-06-03':'전국동시지방선거','2026-06-06':'현충일','2026-07-17':'제헌절','2026-08-15':'광복절','2026-08-17':'대체공휴일(광복절)',
    '2026-09-24':'추석 연휴','2026-09-25':'추석','2026-09-26':'추석 연휴','2026-10-03':'개천절','2026-10-05':'대체공휴일(개천절)','2026-10-09':'한글날','2026-12-25':'성탄절',
    '2027-01-01':'신정','2027-02-06':'설날 연휴','2027-02-07':'설날','2027-02-08':'설날 연휴','2027-02-09':'대체공휴일(설날)','2027-03-01':'삼일절','2027-05-01':'노동절','2027-05-03':'대체공휴일(노동절)',
    '2027-05-05':'어린이날','2027-05-13':'부처님오신날','2027-06-06':'현충일','2027-07-17':'제헌절','2027-07-19':'대체공휴일(제헌절)','2027-08-15':'광복절','2027-08-16':'대체공휴일(광복절)',
    '2027-09-14':'추석 연휴','2027-09-15':'추석','2027-09-16':'추석 연휴','2027-10-03':'개천절','2027-10-04':'대체공휴일(개천절)','2027-10-09':'한글날','2027-10-11':'대체공휴일(한글날)',
    '2027-12-25':'성탄절','2027-12-27':'대체공휴일(성탄절)'};
  const weekend = d => { const w=new Date(d+'T00:00:00Z').getUTCDay(); return w===0 || w===6; };
  const wdNames = {}; Object.keys(NM).forEach(d=>{ if(!weekend(d)) wdNames[d]=NM[d]; });
  return Object.freeze({ names:Object.freeze(NM), wdNames:Object.freeze(wdNames), wd:new Set(Object.keys(wdNames)) });
})();
// ▣ js/common/24-esc-top.js — Esc 는 맨 앞 창 하나만 닫는다 (2026-12-24 리팩토링 · 점검 보고서 5 · 운영팀 「6번까지 다」)
//  하는 일: 창(가림 — SY_POPSTACK.POP 목록)이 떠 있을 때 Esc 를 누르면, 맨 앞 창(z-index 가 가장 큰 것 · 같으면 HTML 에서 뒤의 것 · 창 안에 또 뜬 창이 있으면 그 안쪽)의
//   오른쪽 위 × (.win-x) 를 대신 누름 → 그 창의 닫기(「저장하지 않은 내용」 확인 포함)가 × 를 누를 때와 똑같이 돌고,
//   같은 Esc 가 뒤의 창 · 화면의 다른 Esc 코드에는 가지 않음 (예전: 화면마다 Esc 를 따로 받아 창 두 개가 한꺼번에 닫히거나, 뒤의 창이 먼저 닫히던 곳이 있었음)
//  그대로 두는 때 — 화면 · 다른 공통 모듈의 Esc 코드가 예전처럼 받음:
//   맨 앞 창에 보이는 × 가 없음 · 맨 앞이 확인 창(#askModal — 확인 창은 자기 Esc 가 「취소」) · 창 위의 펼침(달력 · 담당 고르기 · ☰ 메뉴 · 글자 크기 · 매뉴얼 · 안내 창 · 끌어 옮기는 중)이 떠 있음
//   · 한글 조합 중 · 그 자리에서 고치는 중(편집 글상자 · data-editing) · 창(또는 그 바깥)에 data-noesc
//  만드는 법: 할 일 없음 — 새 창은 오른쪽 위 × (.win-x · 8절) 만 있으면 Esc 로 닫힘 · 화면에 창 닫는 Esc 코드를 새로 만들지 않는다
//   (이미 있는 화면의 Esc 코드는 위 「그대로 두는 때」를 위해 남겨 둠)
var SY_ESCTOP = (function(){
  const D=document, POP=SY_POPSTACK.POP;
  const ABOVE='.calmodal,.whopop,.smenu,.fz-pop,.man-wrap,.man-zoom,.sy-pgwrap,.sy-dragging';
  const vis = el => !!(el && el.isConnected && !el.closest('[hidden]') && (el.checkVisibility ? el.checkVisibility() : el.getClientRects().length));
  const zOf = el => { const z=parseInt(getComputedStyle(el).zIndex, 10); return isNaN(z) ? 0 : z; };
  function top(){
    let best=null, bz=-Infinity;
    D.querySelectorAll(POP).forEach(el=>{ if(el.parentElement && el.parentElement.closest(POP)) return; if(!vis(el)) return; const z=zOf(el); if(z>=bz){ best=el; bz=z; } });
    for(let i=0; best && i<5; i++){ const inner=[...best.querySelectorAll(POP)].filter(vis).pop(); if(!inner) break; best=inner; }   // 창 안에 또 뜬 창
    return best;
  }
  const xOf = w => [...w.querySelectorAll('.win-x')].find(b=>vis(b) && !b.disabled && b.closest(POP)===w) || null;
  window.addEventListener('keydown', e=>{
    if(e.key!=='Escape' || e.isComposing || e.defaultPrevented) return;
    const t=e.target; if(t && t.nodeType===1 && (t.isContentEditable || (t.dataset && t.dataset.editing))) return;
    if([...D.querySelectorAll(ABOVE)].some(vis)) return;
    const w=top(); if(!w || w.id==='askModal' || w.closest('[data-noesc]')) return;
    const x=xOf(w); if(!x) return;
    e.preventDefault(); e.stopImmediatePropagation(); x.click();
  }, true);
  return Object.freeze({ top });
})();
// ▣ js/common/25-special-disc.js — 단체 특별 할인의 처음 목록 · 적용 범위 이름 · 지금 목록 읽기 (SY_SPD · 단체 화면과 고객 응대 매뉴얼이 같이 씀 · 2026-12-29)
//  처음 목록(BASE)은 예전 js/group/10-price.js 의 SPECIAL 그대로 — 단체 화면이 이 목록을 복사해 씀 · 직원이 「특별 할인 설정」에서 고친 목록은 공유 기록 id spdisc(통화 구분 「특별할인설정」)의 수정 기록 칸 {list:[{k,name,short,rate,proof,on,off,olds}]}
//  ※ 같은 처음 목록이 서버(cloudflare/worker.js)와 고객 신청서(js/apply.js SCOPE · SP_NOTE)에도 따로 있다 — 할인을 더하거나 바꾸면 거기도 본다
window.SY_SPD = (function(){
  const BASE = [
    {k:'dKansong', name:'간송미술관 제휴', short:'간송', rate:.15, proof:'간송미술관 방문 티켓 (방문일 기준 6개월 이내 것)', on:'view'},
    {k:'dMerit',   name:'국가유공자',       short:'국가유공자', rate:.30, proof:'국가유공자 증서', on:'sadam'},
    {k:'dGunwi',   name:'군위 주민',        short:'군위 주민', rate:.50, proof:'주민등록증 또는 등본 (거주지 확인)', on:'view'},
    {k:'dClergy',  name:'대구대교구 신부·수녀·신학생', short:'대구대교구', rate:1, proof:'소속 증명서 또는 신분증', on:'view'},
    {k:'dStaff',   name:'직원',             short:'직원', rate:.30, proof:'사원증 (직원 확인)', on:'all'},   // 2026-11-17 직원 할인 30%
    {k:'dGuide',   name:'가이드(무료)',     short:'가이드(무료)', rate:1, proof:'', on:'view'},   // 2026-11-20 여행사 가이드 무료 (전산: * 가이드(무료) 성인 1명 100%) · 증빙 없음
  ];
  const ON = [['view','관람료만'],['sadam','관람료 + 사담'],['all','모든 품목']];
  // 기록들(items)에서 지금 목록 — 단체 화면 spdList 와 같은 셈(공유 목록 + 그 목록에 없는 처음 것) · off 도 함께 돌려줌(가리는 것은 부르는 쪽)
  function list(items){ const r=(items||[]).find(x=>x && x.id==='spdisc' && !x.deleted); let j={}; try{ j=JSON.parse((r && r.history)||'{}')||{}; }catch(_){ j={}; }
    return Array.isArray(j.list) && j.list.length ? j.list.concat(BASE.filter(b=>!j.list.some(x=>x && x.k===b.k))) : BASE.map(s=>({...s})); }
  return Object.freeze({BASE:Object.freeze(BASE.map(s=>Object.freeze({...s}))), ON:Object.freeze(ON.map(x=>Object.freeze([...x]))), list});
})();
// ▣ js/common/26-apply-ment.js — 단체예약 · 대관예약 「신청서 링크」 복사 멘트 한 곳 (SY_APPLYMENT · 2026-12-31 운영팀 「고객 응대멘트에도 들어가고 · 수정 불가 · 복사 방식은 기존 멘트와 같게」)
//  처음 멘트(DEF) = 단체 「추후과업 메시지 관리」 › 단체예약 신청서 보내기(gasend) · 대관 「추후과업 관리」 › 대관 신청서 보내기(rasend) 의 복사 멘트 처음 값
//   단체 화면(js/group/21-doc-hub.js GASEND_MSG) · 대관 화면(js/rentcs.js TC_MEMO.rasend)이 이것을 처음 값으로 씀 — 문구를 바꾸려면 여기 한 곳
//  직원이 고친 멘트 = 공유 기록 줄 taskcfg 의 b.gasend.note · renttaskcfg 의 b.rasend.memo (비었으면 처음 멘트)
//  고객 응대 멘트 화면(js/ment.js)은 이 둘을 잠긴 멘트로 맨 위에 보임(멘트 기록 mentdb 에는 넣지 않음 — 고치기 · 지우기 · 순서 바꾸기 없음) · 복사하면 그때 새 링크를 만들어 {신청서링크} 자리에
var SY_APPLYMENT = (function(){
  const DEF = {
    group:`[사유원] 단체예약 신청서 송부
안녕하세요, 사유원입니다.

사유원 단체 방문을 계획해 주셔서 진심으로 감사드립니다.
아래 링크에서 단체예약 신청서를 작성해 주시면, 예약 담당자가 내용을 꼼꼼히 확인한 뒤 전화로 연락드리겠습니다.
(링크 : {신청서링크})

작성하시다가 궁금하신 점이 생기시면 언제든지 편하게 연락 주세요.
감사합니다.`,
    rent:`[사유원] 대관 신청서 송부
안녕하세요, 사유원입니다.

사유원 대관을 문의해 주셔서 진심으로 감사드립니다.
아래 링크에서 대관 신청서를 작성해 주시면, 담당자가 내용을 확인한 뒤 연락드리겠습니다.
(링크 : {신청서링크})

작성하시다가 궁금하신 점이 생기시면 언제든지 편하게 연락 주세요.
감사합니다.` };
  const SRC = { group:['taskcfg', 'gasend', 'note', '단체예약 신청서'], rent:['renttaskcfg', 'rasend', 'memo', '대관 신청서'] };
  const histOf = r => { try{ const h=JSON.parse((r && r.history) || '{}'); return h && typeof h==='object' ? h : {}; }catch(_){ return {}; } };
  //  지금 멘트 틀 (공유 기록 목록 items 에서 · 없거나 비었으면 처음 멘트)
  const tpl = (kind, items) => { const s=SRC[kind]; if(!s) return '';
    const r=(items||[]).find(x=>x && x.id===s[0] && !x.deleted), b=histOf(r).b, c=b && b[s[1]], v=c && c[s[2]];
    return typeof v==='string' && v.trim() ? v : DEF[kind]; };
  //  {신청서링크} 자리에 링크 (자리가 없으면 끝에 링크)
  const fill = (t, link) => /\{신청서링크\}/.test(t) ? String(t).split('{신청서링크}').join(link) : `${String(t).trimEnd()}\n${link}`;
  //  새 링크 — 단체 · 대관 첫 화면 「신청서 링크」 와 같음(서버 gdocBlank · 예약에 묶이지 않은 새 열쇠 · 고객이 처음 내면 새 예약) · 짧은 링크 서버(go)가 있으면 그 주소
  let goP=null;
  const goBase = () => goP || (goP = SY_MOCK_ON ? Promise.resolve({o:'', v:0}) : fetch(`https://${SY_HOST.name==='sayuwon-api-test' ? 'go-test' : 'go'}.${SY_HOST.sub}.workers.dev/`).then(r=>r.json()).then(j=>j && j.ok && j.app==='sayuwon-go' ? {o:`https://${SY_HOST.name==='sayuwon-api-test' ? 'go-test' : 'go'}.${SY_HOST.sub}.workers.dev`, v:+j.v||1} : {o:'', v:0}).catch(()=>({o:'', v:0})));
  async function link(kind){ const r=await SY.call(kind==='rent' ? {action:'gdocBlank', rent:1} : {action:'gdocBlank'});
    const t=String((r && r.t) || ''); if(!(r && r.ok && /^[a-z0-9]{8}$/.test(t)) || (kind==='rent' && !r.rent)) throw new Error('nolink');
    if(SY_MOCK_ON) return new URL(`${kind==='rent' ? 'rapply' : 'apply'}.html?t=${t}`, location.href).href;
    const g=await goBase(), base=(kind==='rent' ? (g.o && g.v>=6) : g.o) ? g.o : new URL(SY.API_URL).origin;
    return `${base}/${kind==='rent' ? 'r' : 'a'}/${t}`; }
  //  잠긴 멘트 두 개 (고객 응대 멘트 화면 · 매뉴얼 3열이 같이 씀 · 2026-12-31) — rows = 공유 기록 목록(taskcfg · renttaskcfg 줄이 들어 있으면 그 글)
  const items = rows => ['group', 'rent'].map(k=>{ const L=tpl(k, rows).split('\n'); return {id:'lock-'+k, lock:k, title:L[0], body:L.slice(1).join('\n')}; });
  const isRow = x => !!x && (x.id===SRC.group[0] || x.id===SRC.rent[0]);
  //  복사할 링크 — 새 링크 · 단체는 못 만들면(로그인 안 함 등) 열쇠 없는 신청서 링크(단체 첫 화면과 같음) · 대관은 못 만들면 ''
  async function copyLink(kind){ try{ return await link(kind); }catch(_){}
    if(kind!=='group') return '';
    try{ if(SY_MOCK_ON) return new URL('apply.html', location.href).href; const g=await goBase(); return (g.o || new URL(SY.API_URL).origin)+'/a'; }catch(_){ return ''; } }
  return Object.freeze({ DEF, SRC, tpl, fill, link, copyLink, items, isRow, kinds:['group', 'rent'] });
})();
// ▣ js/common/27-ment-card.js — 전화응대 멘트 휴대폰 카드 한 곳 (SY_MENTCARD · 2026-12-31 운영팀 「매뉴얼의 전화응대멘트는 모바일이랑 동일하게」)
//  카드 = [★(즐겨찾기한 것만 보임 · 누를 수 없음)] 제목(한 줄 · 길면 …) [복사] [그 밖의 단추] — 글은 보이지 않음 (멘트 화면 휴대폰 모양 그대로)
//  쓰는 곳: 고객 응대 멘트 화면 휴대폰 목록(js/ment.js card) · 고객 응대 매뉴얼 3열 「전화응대 멘트」(js/manual/03-edit.js mvHomeList)
//  모양 = css/menu.css 「멘트 카드」 .sy-mcard (여러 장은 .sy-mcards 상자에) — 화면 CSS 에 카드 모양을 따로 적지 않음
//  만드는 법: SY_MENTCARD.html(멘트, {cls:'더할 class', copy:'복사 단추 속성(기본 data-mcopy)', extra:'복사 옆 단추 HTML'})
var SY_MENTCARD = (function(){
  const esc = s => SY.esc(s);
  const ttl = m => String((m&&m.title)||'').replace(/^\s*\[?\s*사유원\s*\]\s*/,'').trim();
  const STAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.85-4.2 4.1 1 5.8L12 16.9l-5.2 2.75 1-5.8-4.2-4.1 5.8-.85z"/></svg>';
  const html = (m, o) => { o=o||{}; const fav=!!(m && m.fav), t=ttl(m)||'멘트';
    return `<div class="sy-mcard${fav?' fav':''}${o.cls?' '+o.cls:''}" data-id="${esc(m.id)}"><div class="m-head"><span class="m-star ic-btn${fav?' on':''}" aria-hidden="true">${STAR}</span><b title="${esc(t)}">${esc(t)}</b>`
      + `<button type="button" class="btn primary sm" ${o.copy||'data-mcopy'} title="제목과 글을 복사">${(m.imgs||[]).length?'글 복사':'복사'}</button>${o.extra||''}</div></div>`; };
  return Object.freeze({ html, ttl });
})();
// ▣ js/common/28-memo-log.js — 쌓이는 메모 기록 (SY_MEMO · 단체 「예약 메모」 와 같은 모양 · 줄마다 적은 시각 · 적은 사람 · 고치기 · 지우기 · 2026-12-31 홍보 기자 리스트부터)
//  저장 모양 = 글 한 칸 그대로: 기록마다 「[2026-12-31 14:20 이름] 내용」 줄로 시작 · 머리표 앞의 글 = 예전 메모(적은 사람 · 시각 모름)
//   고친 기록 = 고친 시각 · 고친 사람 + 처음 것: 「[2026-12-31 15:00 고친이 · 처음 2026-12-30 10:00 적은이 · 고침]」 · 예전 메모를 고치면 「… · 처음 예전 메모 · 고침]」
//   (2026-12-31 운영팀 「수정하면 수정한 날짜로」 · 보이는 날짜 = 고친 때 · 처음 적은 때는 「고침」 말풍선 · 줄 자리는 그대로 — 단체 예약 메모처럼)
//   → 예전 화면 · 엑셀 내보내기 · 검색 · 기자 구분 검토가 글 칸을 그대로 읽음 (단체 화면 note 글과 같은 머리표 · js/group/08-history-save.js noteJoin)
//  만드는 법: const M = SY_MEMO.mount(상자, {value:글, me:이름, input:숨은 칸, save: async 새 글 => {…}})
//   - save 가 있으면 「저장」 · Enter · 고치기 · 지우기 때 바로 그 함수로 저장(실패하면 throw → 화면은 그대로) · 없으면 화면 안에서만 쌓음(새로 만드는 창 — 바깥 「추가」 때 M.value(true))
//   - input(숨은 칸)을 주면 늘 지금 글을 넣고 input 이벤트를 냄 → 그 창의 저장 · 노란 점 · 견주기가 그대로 돎
//   - 고치기 · 지우기 = 내가 적은 기록 · 예전 메모만
//   - asc:true = 오래된 것이 위 · 최근 것이 아래(입력 칸 바로 위) — 홍보 기자 리스트 (2026-12-31 운영팀 「단체예약이랑 반대로」) · 없으면 최근 것이 위(단체 예약 메모와 같게)
//  모양 = css/menu.css 「메모 기록」 .sy-memo
window.SY_MEMO = (function(){
  const HDR = /^\[(\d{4}-\d\d-\d\d) (\d\d:\d\d)(?: ([^\]]*?))?\] ?/;
  const ED = ' · 고침';
  const ORG = /^(.*?)\s*·\s*처음 (?:(\d{4}-\d\d-\d\d \d\d:\d\d)(?: (.*))?|(예전 메모))$/;   // 고친 기록의 「처음 …」 (적은 때 · 적은 사람)
  const orgTxt = o => !o ? '' : o.old ? ' · 처음 예전 메모' : ` · 처음 ${o.t}${o.by?' '+o.by:''}`;
  const p2 = n => String(n).padStart(2, '0');
  const stamp = d => `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
  const WD = '일월화수목금토';
  const label = t => { const m=String(t||'').match(/^(\d{4})-(\d\d)-(\d\d) (\d\d:\d\d)$/); if(!m) return t||''; const d=new Date(+m[1], m[2]-1, +m[3]); return `${+m[2]}/${+m[3]}(${WD[d.getDay()]}) ${m[4]}`; };
  function parse(text){ const out=[]; let cur=null;
    String(text||'').replace(/\r\n?/g, '\n').split('\n').forEach(line=>{ const m=line.match(HDR);
      if(m){ let by=(m[3]||'').trim(), ed=false; if(by.endsWith(ED.trim()) ){ by=by.slice(0, -ED.trim().length).replace(/\s*·\s*$/, '').trim(); ed=true; } else if(by==='고침'){ by=''; ed=true; }
        let o=null; const om=ed && by.match(ORG); if(om){ by=om[1].trim(); o = om[4] ? {old:true} : {t:om[2], by:(om[3]||'').trim()}; }
        cur={t:m[1]+' '+m[2], by, ed, o, text:line.slice(m[0].length)}; out.push(cur); }
      else if(cur) cur.text+='\n'+line; else { cur={t:'', by:'', ed:false, text:line}; out.push(cur); } });
    out.forEach(n=>{ n.text=n.text.replace(/\s+$/, '').replace(/^\s+/, ''); });
    // 예전 메모(머리표 앞 글)는 「 / 」 · 줄바꿈마다 따로 된 기록으로 (2026-12-31 운영팀 「/ 가 입력되면 다른 메모로」 · 「1/5」 처럼 붙여 쓴 빗금은 그대로)
    return out.flatMap(n=>n.t ? [n] : n.text.split(/\n|[ \t\u00a0]+\/[ \t\u00a0]+/).map(x=>x.trim()).filter(Boolean).map(x=>({t:'', by:'', ed:false, text:x}))).filter(n=>n.text); }
  const join = L => { const A=(L||[]).filter(n=>n && String(n.text||'').trim());   // 머리표 없는 예전 메모는 늘 맨 앞 (머리표 뒤에 오면 앞 기록의 이어진 줄로 읽힘)
    return [...A.filter(n=>!n.t), ...A.filter(n=>n.t)].map(n=>n.t ? `[${n.t}${n.by?' '+n.by:''}${n.ed?orgTxt(n.o)+ED:''}] ${String(n.text).trim()}` : String(n.text).trim()).join('\n'); };
  const last = text => { const L=parse(text); return L.length ? L[L.length-1] : null; };   // 목록 표에 보일 최근 기록

  function mount(box, o){ o=o||{}; const esc=SY.esc; let L=parse(o.value), edit=-1, busy=false;
    box.classList.add('sy-memo');
    box.innerHTML=`<ul class="sy-memo-list" data-noscrollkeep></ul><div class="sy-memo-in"><textarea rows="1" data-ime="ko" lang="ko" spellcheck="false" autocomplete="off" aria-label="새 메모" placeholder="${esc(o.ph||'메모 입력 (Enter 저장 · Shift+Enter 줄바꿈)')}"></textarea><button type="button" class="btn primary">저장</button></div>`;
    const ul=box.querySelector('.sy-memo-list'), ta=box.querySelector('.sy-memo-in textarea'), ok=box.querySelector('.sy-memo-in .btn');
    const can = n => !n.t || (!!o.me && (n.by===o.me || (!!n.o && n.o.by===o.me)));   // 예전 메모 · 내가 적었거나 고친 기록
    const sync = () => { if(o.input){ o.input.value=join(L); o.input.dispatchEvent(new Event('input', {bubbles:true})); } };
    let seen=-1;   // asc: 처음 그릴 때 · 기록이 늘면 맨 아래(최근)로
    function paint(){ const y=ul.scrollTop, grew=L.length>seen; seen=L.length; ul.hidden=!L.length; const R=L.map((n,i)=>({n,i}));
      ul.innerHTML=(o.asc ? R : R.reverse()).map(({n,i})=>{ const when = n.t ? `<b class="sy-memo-when">${esc(label(n.t))}</b>${n.by?`<span class="sy-memo-by">${esc(n.by)}</span>`:''}` : '<b class="sy-memo-when">예전 메모</b>';
        if(edit===i) return `<li class="sy-memo-it editing" data-i="${i}"><div class="sy-memo-h">${when}</div><textarea class="sy-memo-edit" data-ime="ko" lang="ko" spellcheck="false" aria-label="메모 고치기">${esc(n.text)}</textarea><div class="sy-memo-ebtns"><button type="button" class="btn" data-mcancel>취소</button><button type="button" class="btn primary" data-mok>고친 내용 넣기</button></div></li>`;
        return `<li class="sy-memo-it" data-i="${i}"><div class="sy-memo-h">${when}${n.ed?`<span class="sy-memo-ed"${n.o?` title="${esc(n.o.old ? '처음: 예전 메모' : '처음 적음 '+label(n.o.t)+(n.o.by?' '+n.o.by:''))}"`:''}>고침</span>`:''}${can(n)?'<span class="sy-memo-acts"><button type="button" class="sy-memo-btn" data-medit>고치기</button><button type="button" class="sy-memo-btn" data-mdel>지우기</button></span>':''}</div><div class="sy-memo-tx">${esc(n.text)}</div></li>`; }).join('');
      ul.scrollTop=y; if(o.asc && grew){ const end=()=>{ ul.scrollTop=ul.scrollHeight; }; end(); requestAnimationFrame(end); setTimeout(end, 60); } }   // 창이 막 열리는 중이면 높이가 늦게 잡혀 한 번 더
    async function put(next, then){ if(busy) return false; busy=true; box.classList.add('busy');
      try{ const v=join(next); if(o.save) await o.save(v); L=parse(v); if(then) then(); paint(); sync(); return true; }
      catch(_){ return false; } finally{ busy=false; box.classList.remove('busy'); } }
    const grow = () => { ta.style.height=''; if(ta.value && ta.scrollHeight>ta.clientHeight+2) ta.style.height=Math.min(ta.scrollHeight+2, 120)+'px'; };
    async function add(){ const v=SY.trimEdge(ta.value); if(!v) return; const n={t:stamp(new Date()), by:o.me||'', ed:false, text:v};
      if(await put([...L, n], ()=>{ ta.value=''; grow(); edit=-1; })) ul.scrollTop=0; }
    ok.onclick=add;
    ta.addEventListener('input', ()=>{ grow(); if(o.onDraft) o.onDraft(); });
    ta.addEventListener('keydown', e=>{ if(e.key!=='Enter' || e.shiftKey || e.altKey || e.isComposing || e.keyCode===229) return; e.preventDefault(); e.stopPropagation(); add(); });
    ul.addEventListener('click', async e=>{ const b=e.target.closest('button'); if(!b) return; const li=b.closest('li'), i=+li.dataset.i, n=L[i]; if(!n) return;
      if(b.hasAttribute('data-medit')){ edit=i; paint(); const t=ul.querySelector('.sy-memo-edit'); if(t){ t.style.height=Math.min(200, t.scrollHeight+4)+'px'; t.focus(); t.setSelectionRange(t.value.length, t.value.length); } return; }
      if(b.hasAttribute('data-mcancel')){ edit=-1; paint(); return; }
      if(b.hasAttribute('data-mok')){ const v=SY.trimEdge(li.querySelector('.sy-memo-edit').value);
        if(!v){ b.parentNode.querySelector('[data-mcancel]').click(); return; }
        if(v===n.text){ edit=-1; paint(); return; }
        const org = n.ed && n.o ? n.o : n.t ? (n.ed ? null : {t:n.t, by:n.by}) : {old:true};   // 처음 적은 것은 첫 고침 때 한 번만 남김
        const next=L.slice(); next[i]={...n, t:stamp(new Date()), by:o.me||'', ed:true, o:org, text:v}; await put(next, ()=>{ edit=-1; }); return; }
      if(b.hasAttribute('data-mdel')){ if(!(await SY.yes('이 메모를 지울까요?', '지우기'))) return; await put(L.filter((_,j)=>j!==i)); } });
    ul.addEventListener('keydown', e=>{ if(!e.target.closest('.sy-memo-edit')) return;
      if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); edit=-1; paint(); }
      else if(e.key==='Enter' && !e.shiftKey && !e.isComposing && e.keyCode!==229){ e.preventDefault(); e.stopPropagation(); const b=e.target.closest('li').querySelector('[data-mok]'); if(b) b.click(); } });
    paint(); if(o.input) o.input.value=join(L);
    return {
      value: withDraft => { const v=SY.trimEdge(ta.value); return join(withDraft && v ? [...L, {t:stamp(new Date()), by:o.me||'', ed:false, text:v}] : L); },
      draft: () => SY.trimEdge(ta.value),
      set: text => { L=parse(text); edit=-1; paint(); if(o.input) o.input.value=join(L); },
      focus: () => ta.focus() };
  }
  return Object.freeze({parse, join, last, label, mount});
})();
