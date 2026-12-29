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
