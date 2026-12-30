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

