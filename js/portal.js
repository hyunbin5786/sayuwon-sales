// !! 자동으로 합친 파일 — 직접 고치지 마세요. 소스는 js/portal/*.js, 고친 뒤 tools/build.ps1 실행 (어느 조각에 무엇이 있는지: docs/코드-지도.md 3절) !!
// ▣ js/portal/01-login-members-team.js — 첫 화면(index.html)의 바탕: 로그인 · 로그아웃 · 메뉴 · 멤버관리(목록 · 추가 · 고치기) · 팀(팀 설정 · 볼 수 있는 팀)
// ===== 첫 화면 (index.html): 로그인 · 메뉴 · 품목관리 · 멤버관리 =====
// 공통 도구(SY: 공유 주소 · 날짜 · 전화 · esc · 저장소)는 js/common.js, 전체 구조는 docs 14절

// 로그인 정보: localStorage 'sy_user' = {name, emp, at}. 같은 주소(hyunbin5786.github.io)의 단체 화면 · 견적서 사이트가 함께 씀
const $ = s => document.querySelector(s);
const USER_KEY = 'sy_user';
const QUOTE = 'document/index.html';   // 견적서 · 거래명세서 (이 사이트 안 document/, 예전 주소 sayuwon-invoice-quotation 도 그대로 있음)
const getUser = () => SY.user();   // 공통과 같은 확인 (「다시 로그인」 창으로 덮인 동안에는 그 화면에 있던 사람 — js/common/10-login-daily.js)
const setLS = (k,v) => { try{ v==null ? localStorage.removeItem(k) : localStorage.setItem(k,v); }catch(_){} };

let view = location.hash==='#members' ? 'members' : 'menu';
function paint(){
  const u=getUser();
  $('#loginForm').hidden = !!u; $('#who').hidden = !u;
  $('#menuView').hidden = view!=='menu' && !!u; $('#memberView').hidden = !u || view!=='members';
  $('#menuView').classList.toggle('guest', !u); $('#hello').hidden = !u;   // 로그인 전에는 3열 「예약 현황 공유」만 (보기 전용)
  { const cr=$('#crumb'); if($('#catWrap').hidden){ cr.textContent = u && view==='members' ? '멤버관리' : ''; cr.hidden = !cr.textContent; } }   // 헤더: 시스템 이름 › 지금 화면
  if(u && view==='members') setTimeout(()=>{ if(typeof startEngine==='function') startEngine(); }, 0);   // 주소로 멤버관리를 바로 열어도 머리줄 「나의 할일」 옆 과업 수가 뜨게 — 과업 계산 창은 첫 화면 칸을 그릴 때만 띄웠음 (2026-12-28 공통 QA)
  if(u){
    $('#whoName').textContent = u.name; $('#whoName').title = `사번 ${u.emp}`;
    $('#hello').innerHTML = `${esc(u.name)}님, 무엇을 할까요?`;
    if($('#quoteLink')) $('#quoteLink').href = QUOTE;
    $('#setupBar').hidden = !u.setup;
    $('#setupBar').textContent = u.setup==='empty' ? '아직 등록된 멤버가 없어 누구나 로그인할 수 있습니다. 「관리 › 멤버관리」에서 직원(본인 포함)을 추가하면 그때부터 이름 · 전화번호(또는 사번)를 확인합니다.'
      : '';
    if(location.hash==='#catalog') openCatalog();
    if(view==='members') loadMembers();
    if(view==='menu') setTimeout(()=>loadDash(), 0);   // 대시보드: 저장해 둔 것을 바로 그리고 새로 받음 (스크립트를 다 읽은 뒤)
  } else { setTimeout(()=>$('#inName').focus(), 0);
  }
}
const esc = SY.esc;   // 공통 도구 (js/common.js)

// ===================== 공유 저장소 (단체 화면과 같은 서버) =====================
const getKey = SY.getKey;

// ===================== 로그인: 멤버 목록(이름 + 전화번호 또는 사번 · 2026-12-04)과 맞아야 =====================
// 휴대폰: 로그인 전에는 「로그인」 버튼 하나만 → 누르면 로그인 상자가 창(모달)으로 뜸 · 어두운 바탕 · 「닫기」 · Esc 로 닫음 (2026-11-27 · 모양은 css/portal.css .login.open). 로그인 전 바로가기 상자는 PC · 휴대폰 모두 펼친 채로
{ const lf=$('#loginForm'), shut=()=>lf.classList.remove('open');
  $('#loginOpen').addEventListener('click', ()=>{ lf.classList.add('open'); $('#inName').focus(); });
  $('#loginX').addEventListener('click', shut); $('#loginBg').addEventListener('click', shut);
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && lf.classList.contains('open')) shut(); }); }
//  로그인 정보 기억하기 (2026-12-11 운영팀 「로그인 정보 기억하기 버튼을 만들어서 기존에 로그인했던 정보를 기억」): 체크하고 로그인하면 이 브라우저에 이름 · 넣은 번호를 적어 두고(sy_login_keep)
//   다음에 로그인 창이 뜰 때 채워 둠(「시작하기」는 눌러야 함 — 하루에 한 번 로그인은 그대로) · 체크를 풀고 로그인하면 지움 · 「다시 로그인」 창(js/common/10-login-daily.js)도 같은 값을 채움
const KEEP_KEY='sy_login_keep';
{ let k=null; try{ k=JSON.parse(localStorage.getItem(KEEP_KEY)||'null'); }catch(_){}
  if(k && k.name && k.id){ $('#inName').value=k.name; $('#inEmp').value=k.id; $('#inKeep').checked=true; } }
$('#loginForm').addEventListener('submit', async e=>{
  e.preventDefault();
  //  이름 + 전화번호 (2026-12-04 운영팀 「사번을 모르는 분들도 많을 것 같아」): 칸 하나에 전화번호 또는 사번 → 서버 login 이 맞는 사람의 사번(j.emp)을 돌려줌
  //   → 예전처럼 sy_user = {name, emp} 로 기억 (다른 화면 · 서버 확인 · 기록은 그대로). 예전 서버(api 21 까지)는 j.emp 를 안 주므로 넣은 값 그대로 = 사번 로그인
  const name=$('#inName').value.trim(), id=SY.telBlank($('#inEmp').value) ? '' : $('#inEmp').value.trim(), err=$('#loginErr'), btn=e.submitter||$('#loginForm button');
  if(!name || !id){ err.textContent='이름과 전화번호를 모두 넣어 주세요.'; return; }
  if(!/^[0-9A-Za-z-]{2,20}$/.test(id)){ err.textContent='전화번호는 숫자로 넣어 주세요.'; return; }
  err.textContent='확인하는 중…'; btn.disabled=true; let emp0='';
  //  짧은 사번 (2026-12-08 운영팀 「짧은 번호로 로그인이 왜 안 돼」): 이 칸은 누르면 010- 이 저절로 붙어 짧은 사번을 치면 「010-○○○○」 이 된다 — 숫자가 9자리가 안 되면 전화번호일 수 없으므로
  //   (서버는 9자리부터 전화번호로 견줌) 앞의 010 을 뗀 값을 사번으로 먼저 물어보고, 아니면 넣은 값 그대로 한 번 더. 서버 코드는 그대로
  //   묻는 일은 공통 SY_LOGIN.ask (js/common/10-login-daily.js — 날짜가 바뀐 화면의 「다시 로그인」 창과 같이 씀 · 2026-12-11)
  const R=await SY_LOGIN.ask(name, id), j=R.j; emp0=R.emp;
  btn.disabled=false;
  if(!j){ err.textContent='확인하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.'; return; }
  let setup='', emp=emp0||id;
  if(j.ok && j.member){ setup = j.empty ? 'empty' : ''; if(j.emp) emp=String(j.emp); }
  else if(j.ok){ err.textContent = j.dup ? '같은 이름 · 번호의 멤버가 여럿입니다. 멤버관리에서 확인해 주세요.' : '이름과 전화번호가 맞지 않습니다. 다시 확인해 주세요.'; $('#inEmp').select(); return; }
  else if(j.error==='too_many'){ err.textContent='틀린 로그인이 여러 번 이어져 잠시 막혔습니다. 15분쯤 뒤에 다시 해 주세요.'; return; }
  else { err.textContent='확인하지 못했습니다: '+(j.error||''); return; }
  setLS(USER_KEY, JSON.stringify({name, emp, at:new Date().toISOString(), setup}));
  try{ if($('#inKeep').checked) localStorage.setItem(KEEP_KEY, JSON.stringify({name, id})); else localStorage.removeItem(KEEP_KEY); }catch(_){}   // 로그인 정보 기억하기 — 체크했을 때만 · 풀고 로그인하면 지움
  setLS('sayuwon_owner', name);   // 단체 화면의 영업 담당
  setLS('sy_sender', name);       // 견적서 담당
  //  근태: 로그인한 시각으로 출근 (2026-12-01 운영팀 「출근찍기는 운영 시스템을 로그인한 시각으로 자동으로」 · 그날 출근이 이미 있으면 그대로 · js/opslib.js opsAttPunch)
  //   배포 사이트에서는 근무일정표(DEV_PAGES)를 가리는 동안 안 함 · 못 찍어도 로그인은 그대로 (5초까지만 기다림)
  if(!devOff('work.html') && typeof opsAttPunch==='function'){ err.textContent='출근을 찍는 중…';
    await Promise.race([opsAttPunch(name, 'in', '로그인').catch(()=>{}), new Promise(r=>setTimeout(r, 5000))]); }
  err.textContent=''; view='menu'; location.reload();   // 메뉴(☰ · 펼친 메뉴)를 로그인한 상태로 다시 그림
});
$('#logoutBtn').onclick=async ()=>{
  if(!(await SY.yes('로그아웃할까요? 다음 사람이 이름과 전화번호로 다시 로그인합니다.', '로그아웃'))) return;
  [USER_KEY,'sayuwon_owner','sy_sender','sy_dash_cache','sy_mv_cache'].forEach(k=>setLS(k,null));
  $('#inName').value=''; $('#inEmp').value=''; view='menu'; history.replaceState(null,'',location.pathname); location.reload();   // 메뉴도 로그아웃 상태로
};
// 메뉴
document.addEventListener('click', e=>{
  const c=e.target.closest('[data-go]'); if(!c) return;
  if(c.dataset.go==='catalog'){ e.preventDefault(); openCatalog(); }
  if(c.dataset.go==='members'){ e.preventDefault(); view='members'; history.replaceState(null,'','#members'); paint(); }
});
// 헤더의 「사유원 운영 시스템」 = 메뉴로 (품목관리는 남은 변경을 저장한 뒤)
$('#brand').addEventListener('click', e=>{ if(!getUser()) return; e.preventDefault(); if(!$('#catWrap').hidden){ askClose(); return; } view='menu'; history.replaceState(null,'',location.pathname); paint(); });

// ===================== 멤버관리 (로그인으로 확인, 2026-11-21) =====================
let members=[], roles=null;   // roles = {quote:[사번…]} 견적서 · 거래명세서 담당 (2026-11-23 · 서버가 예전 것이면 null)
//  팀별 보기 · 찾기 (2026-12-03 운영팀 「팀별로 볼 수 있도록 · ㄱㄴㄷ 순 · 검색창」 · 2026-12-12 운영팀 「기본은 전체로 · 무조건 전체에서 검색」): 처음 = 늘 전체(내 팀이 무엇이든 · 다시 열어도) · 늘 가나다 순 · 찾기 = 이름 · 사번 · 연락처(숫자만도)
//   찾기 칸에 글이 있으면 고른 팀과 상관없이 모든 멤버에서 찾음 — 그동안 팀 고르기는 「전체」로 보이고, 찾기 칸을 비우면 고른 팀 보기로 돌아감 · 찾는 중에 팀을 고르면 찾기 칸을 비우고 그 팀을 보임
let mTF='';   // '' 전체 · '__none' 팀 없음 · 팀 id
function mFilterPaint(all){ const s=$('#mTeamF'); if(!s) return; const T=opsTeams(teamH);
  if(mTF && mTF!=='__none' && teamH!==null && !T.some(t=>t.id===mTF)) mTF='';
  s.innerHTML=`<option value="">전체</option>${T.map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}<option value="__none">팀 없음</option>`; s.value=all ? '' : (mTF||''); }
//  「빼기」 = 쓰레기통 아이콘 단추 (2026-12-17 운영팀 「빼기 버튼은 쓰레기통 아이콘으로」 · 공통 .ic-btn · 근무 기본 팀 지우기와 같은 그림)
//  연락처 칸: 번호마다 한 줄 (2026-12-19 운영팀 「연락처를 2개 이상 · 그 경우 연락처 열이 2행 · 쉼표로 · 순서는 다른 번호, 010으로 시작하는 번호」) · 「＋」 = 번호 한 줄 더 · 번호를 비우고 나가면 그 번호는 빠짐
//  저장 = 그 칸의 번호를 모아 「A, B」 로 memberPhone (순서 · 같은 번호 정리는 서버 memPhone) · 로그인은 어느 번호로도 됨(서버 findLogin)
const memPhoneList = v => String(v||'').split(/\s*,\s*/).map(x=>x.trim()).filter(Boolean);
const M_PLUS='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const phoneInput = (emp, v, miss) => `<input class="mphone${miss ? ' miss' : ''}" type="tel" data-tel data-mphone="${esc(emp)}" value="${esc(v)}" inputmode="tel" placeholder="010-0000-0000" maxlength="20" title="고치고 Enter 또는 다른 곳을 누르면 저장">`;
function phoneCell(m){ const L=memPhoneList(m.phone);
  return `<div class="mphs">${(L.length ? L : ['']).map(v=>phoneInput(m.emp, v, !L.length)).join('')}<button type="button" class="ic-btn mph-add" data-mphadd="${esc(m.emp)}" title="연락처 더하기" aria-label="${esc(m.name)} 연락처 더하기">${M_PLUS}</button></div>`; }
const M_TRASH='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';
function paintMembers(){
  const u=getUser()||{};
  const q=(($('#mQ')||{}).value||'').trim().toLowerCase(), qd=q.replace(/\D/g,''); mFilterPaint(!!q);
  const L=members.filter(m=>{ const t=opsTeamsOf(teamH, m.name); if(!q && (mTF==='__none' ? t.length : (mTF && !t.includes(mTF)))) return false;   // 팀 여럿이면 그 팀들 어디서나 보임 (2026-12-04)
      return !q || String(m.name||'').toLowerCase().includes(q) || String(m.emp||'').toLowerCase().includes(q) || (qd.length>=3 && String(m.phone||'').replace(/\D/g,'').includes(qd)); })
    .sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''), 'ko'));
  $('#memberHint').textContent = members.length ? (L.length===members.length ? `${members.length}명` : `${L.length} / ${members.length}명`) : '';
  if(members.length && !L.length){ $('#memberList').innerHTML='<tr><td colspan="10" class="hint">맞는 멤버가 없습니다.</td></tr>'; return; }
  $('#memberList').innerHTML = L.map(m=>`<tr class="${m.emp===u.emp?'me':''}"><td>${esc(m.name)}</td><td>${/^NEW-/.test(m.emp) ? `<input class="mphone memp miss" data-memp="${esc(m.emp)}" placeholder="사번 입력" maxlength="20" title="담당 고르기에서 이름만 만든 멤버 · 사번을 넣고 Enter (같은 이름 · 연락처로 사번만 바뀜)">` : esc(m.emp)}</td><td>${teamSel(m.name)}</td><td>${roleSel(m.name)}</td><td>${phoneCell(m)}</td>${wmCells(m.name)}${untilCell(m.name)}<td class="r"><button type="button" class="ic-btn" data-mdel="${esc(m.emp)}" data-mname="${esc(m.name)}" title="빼기" aria-label="${esc(m.name)} 빼기">${M_TRASH}</button></td></tr>`).join('')
    || '<tr><td colspan="10" class="hint">아직 멤버가 없습니다. 위에서 추가하면 그때부터 로그인할 때 이름 · 전화번호(또는 사번)를 확인합니다.</td></tr>';
  SY.enhanceDates($('#memberList'));
  // 칸 이름 말풍선 (2026-12-28 공통 QA): 폭 1399 아래는 열 제목 줄을 숨기고 두 줄로 놓아 「팀원 · 없음 · 휴무」 가 무슨 칸인지 몰랐음 — 칸마다 그 열 제목을 말풍선으로 (이미 말풍선이 있는 칸은 그대로)
  const H=[...document.querySelectorAll('.mtable thead th')].map(th=>th.textContent.trim());
  $('#memberList').querySelectorAll('tr').forEach(tr=>[...tr.children].forEach((td, i)=>{ if(!H[i] || i<2) return; td.querySelectorAll('select, button.whopick, input.dtxt, .wm-dows').forEach(c=>{ if(!c.title) c.title=H[i]; }); }));
}
// ===================== 팀 (2026-12-03 운영팀 「멤버관리에서 팀을 추가 · 팀별로 근무 일정표 · 팀은 바뀔 수 있어 설정 버튼」) =====================
//  저장 = calls 설정 줄 teamdb {teams:[{id, name}], of:{이름:팀 id}, log} (모양 js/opslib.js 「팀」 · 서버 코드는 그대로)
//  표의 「팀」 칸을 고르면 바로 저장 · 머리 「설정」 = 팀 목록(더하기 · 이름 고치기 · 순서 · 빼기) 설정 창(SY.settings · 「저장」 노란 점)
let teamH=null, wmH=null, wcfgH=null;   // wmH = 근무 기본(workmem) · wcfgH = 근무일정표 설정(workcfg — 구분 목록) — 표의 「기본 구분 · 근무유형 · 근무 요일」 칸 (2026-12-12)
//  팀 여럿 (2026-12-04 운영팀 「한 사람이 2개의 팀에 소속 · 멤버관리에서 수정」): 표의 팀 칸 = 체크 목록 단추(SY.whoBtn · what 팀) · 고르면 바로 저장(SY_TEAM.set — of = 첫 팀 · ofs = 모두)
const teamSel = name => { const T=opsTeams(teamH), v=opsTeamsOf(teamH, name);
  return SY.whoBtn({sel:v.map(id=>opsTeamName(teamH, id)), names:T.map(t=>t.name), def:'팀 없음', what:'팀', cls:'sy-sel mteam', attrs:`data-mteam="${esc(name)}" aria-label="${esc(name)} 팀"`}); };
//  팀장 · 팀원 (2026-12-05 운영팀 「팀장인지 팀원인지 선택 · 기본은 팀원」): 표의 「직책」 칸 = 고르기 칸 · 고르면 바로 저장 (SY_TEAM.setLead — teamdb leads {이름:1} · 없으면 팀원)
//  관리자 (2026-12-08 운영팀 「모든 것을 다 볼 수 있는 계정」): 같은 칸의 셋째 값 「관리자」 (SY_TEAM.setAdmin — teamdb admins {이름:1} · 권한은 SY_TEAM.admin() 을 보는 곳들이 풂)
//   관리자를 주고 빼는 것은 이미 관리자인 사람만 · 관리자가 (지금 멤버 가운데) 한 명도 없을 때만 누구나 첫 관리자를 정함 — 그 밖의 사람에게는 「관리자」 선택지가 없고 관리자의 칸은 꺼져 있음 · 저장 직전에 최신 자료로 한 번 더 봄
const adminAny = h => members.some(m=>SY_TEAM.isAdmin(h||{}, m.name));
const adminCan = h => { const me=SY.acct();   // 로그인한 계정(관리자 계정으로 들어와 본인을 확인해도 관리자 · 2026-12-15)
  return !adminAny(h) || SY_TEAM.isAdmin(h||{}, me); };
const roleSel = name => { const adm=SY_TEAM.isAdmin(teamH||{}, name), on=!adm && SY_TEAM.isLead(teamH||{}, name), can=adminCan(teamH);
  return `<select class="sy-sel mjob" data-mjob="${esc(name)}" aria-label="${esc(name)} 직책"${adm && !can ? ' disabled' : ''}><option value=""${on||adm?'':' selected'}>팀원</option><option value="1"${on?' selected':''}>팀장</option>${adm || can ? `<option value="a"${adm?' selected':''}>관리자</option>` : ''}</select>`; };
document.addEventListener('change', async e=>{ const s=e.target.closest && e.target.closest('select[data-mjob]'); if(!s) return; const name=s.dataset.mjob, adm=s.value==='a', on=s.value==='1';
  s.disabled=true;
  try{ const r=await teamPut(h=>{ if((adm || SY_TEAM.isAdmin(h, name)) && !adminCan(h)) return false; SY_TEAM.setAdmin(h, name, adm); SY_TEAM.setLead(h, name, on); }, `${name} → ${adm ? '관리자' : on ? '팀장' : '팀원'}`);
    if(r) teamMsg(''); else { await teamLoad(); teamMsg('관리자는 관리자만 정할 수 있습니다.'); } }
  catch(err){ teamMsg(err && err.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다. 다시 골라 주세요.'); }
  finally{ paintMembers(); } });
async function teamLoad(){ try{ const j=await SY.list(), L=SY.live.apply(j.items||[]), it=L.find(x=>x.id===OPS_TEAM_ID && !x.deleted); teamH=JSON.parse((it && it.history)||'null');
    const hh=id=>{ const x=L.find(z=>z.id===id && !z.deleted); try{ return JSON.parse((x && x.history)||'null'); }catch(_){ return null; } }; wmH=hh(OPS_WM_ID)||{}; wcfgH=hh('workcfg')||{}; }catch(_){ return; } paintMembers(); if(members.length) memberSweep(members, teamH); }
//  최신 줄을 받아 fn 으로 고쳐 저장 (fn 이 false 면 저장하지 않음)
async function teamPut(fn, what){ const j=await SY.list(), L=SY.live.apply(j.items||[]), it=L.find(x=>x.id===OPS_TEAM_ID && !x.deleted);
  let h=null; try{ h=JSON.parse((it && it.history)||'null'); }catch(_){} h=h||{}; h.teams=Array.isArray(h.teams) ? h.teams : []; h.of=h.of||{};
  if(fn(h)===false) return null; const now=new Date().toISOString(), me=(getUser()||{}).name||'';
  h.log=[...(h.log||[]), {at:now, by:me, what}].slice(-200);
  const item={...(it||{}), id:OPS_TEAM_ID, callType:(it && it.callType)||'팀설정', saved:(it && it.saved)||now, takenBy:(it && it.takenBy)||me, owner:'', summary:('팀 · '+what).slice(0,120), history:JSON.stringify(h)};
  delete item.date; delete item.org;
  await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item}); teamH=h; SY_TEAM.take([item]); return h; }
const teamMsg = (t, ok) => { const e=$('#memberErr'); e.textContent=t; e.style.color = ok ? 'var(--pine)' : ''; if(ok) setTimeout(()=>{ e.style.color=''; }, 3000); };
document.addEventListener('sy-who', async e=>{ const d=e.detail||{}, name=d.ds && d.ds.mteam; if(name==null) return;
  const T=opsTeams(teamH), ids=(d.list||[]).map(n=>(T.find(t=>t.name===n)||{}).id).filter(Boolean), tn=ids.length ? ids.map(id=>opsTeamName(teamH, id)).join(', ') : '팀 없음';
  if(d.el) d.el.disabled=true;
  try{ await teamPut(h=>{ SY_TEAM.set(h, name, ids); }, `${name} → ${tn}`); teamMsg(''); }   // 바꾼 내용을 글로 되풀이하지 않음 — 칸에 보임 (2026-12-05)
  catch(err){ teamMsg(err && err.code==='bad_key' ? SY.authFail() : '팀을 저장하지 못했습니다. 다시 골라 주세요.'); }
  finally{ paintMembers(); } });
//  「설정」 단추(팀 목록 창 · 이름 · 순서 · 팀장 · 더하기 · 빼기)는 2026-12-17 없앰 (운영팀 「설정이라는 버튼은 없애줘」) — 팀 더하기 · 빼기 · 이름 · 순서 = 「근무 기본」 › 팀 기본 구분 (js/workmem.js) · 팀장 = 표의 「직책」 칸
//  근무 기본 (2026-12-09 운영팀 「사람 근무유형 · 팀별 기본 구분 — 멤버관리에서도 넣고 근무 화면에서도」): 멤버마다 기본 구분 · 근무유형 · 근무 요일 창 — 근무일정표와 같은 창 (js/workmem.js SY_WM)
// ===================== 유효기간 (2026-12-12 운영팀 「단기직원들과 같은 경우 유효기간도 · 있음과 없음 · 있으면 언제까지 · 각 개인마다」 · 「기한이 지나면 저절로 멤버에서 빠짐」 · 누구나 고침) =====================
//  저장 = 팀 설정 줄 teamdb 의 until {이름:'YYYY-MM-DD'} (그 날까지 멤버 · 서버 코드 · 멤버 표는 그대로) — 표의 「유효기간」 칸 = 날짜 칸 하나 · 고르면 바로 저장
//   2026-12-17 운영팀 「있음 없음을 해서 있음일 때 달력이 나오게 하지 말고 · 기본으로는 유효기간 없음 · 누르면 달력으로 설정」: 「없음 / 있음」 고르기를 없앰 — 칸에 「유효기간 없음」 또는 「2026-12-31 (목)」
//   누르면 공통 날짜 창(js/common/08-ui-pickers.js · data-timeok · 시각 없이 data-notime) · 창의 「없음으로」(data-nodue · data-nonelab) = 유효기간 없음(until 에서 뺌) · 숫자를 치면 직접 입력(SY.dateBox)
//  그 날이 지나면(다음 날부터) 저절로 빼기 = memberSweep: 첫 화면을 열 때(대시보드가 자료를 받을 때) · 멤버관리를 열 때 「빼기」와 같은 서버 동작(memberDel · 지운 표시)으로 뺌 · 뺀 사람의 until 은 지움
//   그 사람이 담당인 것이 남아 있으면 서버가 빼기를 거절함 → 멤버에 남고 칸에 「기한 지남」 — 사람이 「빼기」로 담당을 넘기고 뺌 · 거절된 사람은 이 탭에서 그날 다시 시도하지 않음
const untilOf = (h, name) => { const v=String(((h && h.until)||{})[name]||''); return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ''; };
const untilCell = name => { const v=untilOf(teamH, name), past=!!v && v<opsToday();
  return `<td class="muntil"><span class="muntil-w"><span class="dbox"><input class="dtxt" readonly placeholder="유효기간 없음" value="${esc(SY.dateDisp(v))}" title="누르면 달력" aria-label="${esc(name)} 유효기간" inputmode="numeric">`
    + `<input type="date" class="dpick" tabindex="-1" data-muntild="${esc(name)}" data-timeok data-notime data-nodue data-nonelab="없음으로" data-ttitle="유효기간" value="${esc(v)}" aria-hidden="true"></span>${past ? '<span class="muntil-x">기한 지남</span>' : ''}</span></td>`; };
$('#memberList').addEventListener('change', async e=>{ const t=e.target, d=t.dataset||{};
  if(d.muntild!=null){ const name=d.muntild, v=String(t.value||''), was=untilOf(teamH, name);
    if(v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
    if(v===was) return;
    if(v && v<opsToday()){ teamMsg('유효기간은 오늘이나 그 뒤 날짜로 넣어 주세요.'); paintMembers(); return; }
    try{ await teamPut(h=>{ if(v) h.until={...(h.until||{}), [name]:v}; else if(h.until) delete h.until[name]; }, `${name} 유효기간 ${v || '없음'}`); teamMsg(''); }catch(err){ teamMsg(err && err.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다. 다시 넣어 주세요.'); }
    paintMembers(); } });
let sweepBusy=false;
async function memberSweep(mem, h){ if(sweepBusy || !getUser() || !h || !h.until) return 0; const today=opsToday(), by='유효기간';
  let tried=[]; try{ tried=JSON.parse(sessionStorage.getItem('sy_until_try')||'[]'); if(tried[0]!==today) tried=[today]; }catch(_){ tried=[today]; }
  const L=(mem||[]).filter(m=>{ const v=untilOf(h, String(m.name||'').trim()); return v && v<today && !tried.includes(m.emp); }); if(!L.length) return 0;
  sweepBusy=true; let n=0; const gone=[];
  try{ for(const m of L){ let j=null; try{ j=await SY.callRaw({action:'memberDel', emp:m.emp, by}); }catch(_){}
      if(j && j.ok){ n++; gone.push(String(m.name||'').trim()); try{ if(SY.live.mem) SY.live.mem(); }catch(_){} if(j.members){ members=j.members; if(j.roles) roles=j.roles; } } else tried.push(m.emp); }
    try{ sessionStorage.setItem('sy_until_try', JSON.stringify(tried)); }catch(_){}
    if(gone.length){ try{ await teamPut(x=>{ if(!x.until) return false; gone.forEach(g=>{ if(!members.some(m=>String(m.name||'').trim()===g)) delete x.until[g]; }); }, `유효기간이 지나 멤버에서 뺌 · ${gone.length}명`); }catch(_){} } }
  finally{ sweepBusy=false; }
  if(n && view==='members') paintMembers();
  return n; }
//  표에서 바로 고치기 (2026-12-12 운영팀 「멤버관리에서 근무 기본을 수정할 수 있도록 · 누구나」): 멤버마다 기본 구분 · 근무유형 · 근무 요일 칸 — 근무 기본 창 · 근무일정표 설정과 같은 칸(SY_WM.cells)이고 같은 자료(workmem)
//   고르면 바로 저장(SY_WM.setOne — 그 사람 것만) · 근무 기본 창 · 근무일정표 설정에서 저장한 것은 'sy-wm' · 다른 창의 바뀜 알림 · 이 창으로 돌아올 때 다시 받아 보임
const wmCells = name => window.SY_WM && SY_WM.cells && wmH ? SY_WM.cells(name, (wmH.by||{})[name], wmH, opsWmTypes(wmH), teamH, opsWorkPos(wcfgH||{})).replace(/<td>/g, '<td class="mwm">') : '<td class="mwm"></td><td class="mwm"></td><td class="mwm"></td><td class="mwm"></td>';
$('#memberList').addEventListener('change', async e=>{ const t=e.target, d=t.dataset||{}; if(d.wmpos==null && d.wmtype==null && d.wmday==null && d.wmhol==null) return; if(!window.SY_WM) return;
  const name = d.wmday!=null ? d.wmday.split('|')[0] : d.wmhol!=null ? d.wmhol : (d.wmpos!=null ? d.wmpos : d.wmtype), v=t.value, on=t.checked, w = d.wmday!=null ? +d.wmday.split('|')[1] : 0;
  t.disabled=true;
  try{ wmH=await SY_WM.setOne(name, o=>{ if(d.wmhol!=null){ if(v) o.hol=1; else delete o.hol; } else if(d.wmpos!=null){ if(v==='__off') o.off=1; else { delete o.off; o.pos=v || opsWmTeamPos(wmH, teamH, name); } } else if(d.wmtype!=null) o.type=v || opsWmTeamType(wmH, teamH, name); else {   /* 팀 기본과 같은 것을 골라도 자기 값으로 남김 (2026-12-12) */ const S=new Set(Array.isArray(o.days) ? o.days : (opsWmTeamDays(wmH, teamH, name)||[0,1,2,3,4,5,6])); if(on) S.add(w); else S.delete(w); o.days=[...S]; } }); teamMsg(''); }
  catch(err){ teamMsg(err.message||'저장하지 못했습니다. 다시 골라 주세요.'); }
  paintMembers(); });
//  다른 창 · 다른 PC 에서 바뀐 것도 저절로 (2026-12-15 운영팀 「나의 할일이 실시간으로 연동되듯 · 양쪽에서 변경된 자료가 자동으로」 — 첫 화면 대시보드 · 근무일정표와 같은 길 · 같은 간격):
//   같은 브라우저의 다른 창이 저장하면 그 순간(SY.live.on — 근무 기본 · 근무일정표 설정 · 팀 · 멤버를 더하고 뺀 것은 onMem) · 다른 PC 가 저장하면 약 1초 안(SY.live.onRev) · 20초마다 · 이 창으로 돌아올 때
//   멤버 목록(이름 · 사번 · 연락처)도 같이 다시 받음(mem) — 받은 것이 지금과 같으면 다시 그리지 않음 · 표의 칸을 고치는 중(글자 칸 · 고르기 칸에 커서 · 팀 고르기 목록이 열림)이면 건너뛰고 1.5초 뒤 다시 봄
{ let wmT=0, wmMem=false, wmSig='';
  const busy=()=>{ const a=document.activeElement; return !!(a && a.closest && a.closest('#memberList') && /^(INPUT|SELECT)$/.test(a.tagName) && a.type!=='checkbox') || !!document.querySelector('.whopop:not([hidden])') || document.documentElement.classList.contains('sy-sorting'); };
  const pull=async mem=>{ let L=null, M=null;
    try{ const [j, m]=await Promise.all([SY.list(), mem ? SY.callRaw({action:'members'}).catch(()=>null) : null]); L=SY.live.apply(j.items||[]); if(m && m.ok && m.members) M=m; }catch(_){ return; }
    if(view!=='members' || !getUser()) return; if(busy()){ again(mem, 1500); return; }
    const row=id=>{ const x=L.find(z=>z.id===id && !z.deleted); return (x && x.history)||''; }, sig=[row(OPS_TEAM_ID), row(OPS_WM_ID), row('workcfg'), M ? JSON.stringify([M.members, M.roles||null]) : JSON.stringify([members, roles])].join('\u0001');
    const hh=id=>{ try{ return JSON.parse(row(id)||'null'); }catch(_){ return null; } };
    if(M && !$('#memberBody').hidden){ members=M.members; if(M.roles) roles=M.roles; }
    if(sig===wmSig) return; wmSig=sig; teamH=hh(OPS_TEAM_ID); wmH=hh(OPS_WM_ID)||{}; wcfgH=hh('workcfg')||{}; paintMembers(); };
  function again(mem, ms){ if(mem) wmMem=true; if(view!=='members' || !getUser()) return; clearTimeout(wmT);
    wmT=setTimeout(()=>{ if(view!=='members' || document.visibilityState!=='visible') return; if(busy()){ again(false, 1500); return; } const m=wmMem; wmMem=false; pull(m); }, ms==null ? 300 : ms); }
  document.addEventListener('sy-wm', ()=>again()); window.addEventListener('focus', ()=>again(true));
  document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible') again(true); });
  setInterval(()=>again(true), 20000);
  try{ SY.live.on(m=>{ if(m && m.t==='put' && m.item && (m.item.id===OPS_WM_ID || m.item.id==='workcfg' || m.item.id===OPS_TEAM_ID)) again(); }); SY.live.onRev(()=>again());   /* 멤버 목록까지는 20초마다 · 돌아올 때 · onMem 에서만 — 예약이 저장될 때마다 멤버를 다시 묻지 않게 */ if(SY.live.onMem) SY.live.onMem(()=>again(true)); }catch(_){} }
$('#wmBtn').addEventListener('click', ()=>{ if(window.SY_WM) SY_WM.open().catch(()=>{ $('#memberErr').textContent='불러오지 못했습니다. 다시 눌러 주세요.'; }); });
$('#mTeamF').addEventListener('change', e=>{ mTF=e.target.value; $('#mQ').value=''; paintMembers(); });
$('#mQ').addEventListener('input', ()=>paintMembers());
async function memberCall(body){
  $('#memberErr').textContent='';
  let j=null; try{ j=await SY.callRaw(body); }catch(_){}
  { const sk=$('#memberSkel'); if(sk) sk.remove(); }   // 받는 동안 보이던 스켈레톤 걷기 (받았든 못 받았든)
  if(!j){ $('#memberErr').textContent='연결하지 못했습니다. 잠시 뒤 다시 해 주세요.'; return null; }
  if(j.error==='bad_key'){ $('#memberBody').hidden=true; $('#memberKey').hidden=false; $('#memberKeyErr').textContent = ''; return null; }
  if(j.error==='bad_action' || (j.ok && !j.members)){ $('#memberErr').textContent='멤버 목록을 받지 못했습니다: '+(j.error||''); $('#memberBody').hidden=false; $('#memberKey').hidden=true; return null; }
  if(!j.ok){ $('#memberErr').textContent='실패했습니다: '+(j.error||''); return null; }
  $('#memberKey').hidden=true; $('#memberBody').hidden=false;
  members=j.members||[]; if(j.roles) roles=j.roles; paintMembers();
  if(body.action!=='members'){ try{ if(SY.live.mem) SY.live.mem(); }catch(_){} }   // 멤버를 더하고 뺐으면 열려 있는 다른 창(근무일정표 등)이 멤버를 바로 다시 받게 (2026-12-15)
  return j;
}
const loadMembers = () => { if(!getKey()){ $('#memberKey').hidden=false; $('#memberBody').hidden=true; return; }
  if(!members.length && $('#memberBody').hidden && !$('#memberSkel')) $('#memberBody').insertAdjacentHTML('beforebegin', `<div id="memberSkel">${SY.skel('list', 5, {lines:1, label:'멤버 목록을 불러오는 중'})}</div>`);   // 처음 받는 동안 (2026-11-27)
  memberCall({action:'members'}); teamLoad(); };
// (멤버관리 팀 비밀번호 칸은 없앰 · 2026-11-21 — 로그인으로 확인)
async function addList(list){
  const bad=list.filter(x=>x.bad), ok=list.filter(x=>!x.bad);
  if(!ok.length){ $('#memberErr').textContent = bad.length ? `읽지 못한 줄: ${bad.map(b=>b.bad).join(' / ')}` : '이름과 사번을 넣어 주세요.'; return false; }
  const before=members.length, j=await memberCall({action:'memberAdd', list:ok, by:(getUser()||{}).name||''}); if(!j) return false;
  const skipped=ok.length-j.added;
  $('#memberErr').textContent = [skipped?`${skipped}명은 이미 있는 사번이라 건너뜀`:'', bad.length?`읽지 못한 줄: ${bad.map(b=>b.bad).join(' / ')}`:''].filter(Boolean).join(' · ');   // 추가한 수는 글로 알리지 않음 — 목록에 보임 (2026-12-05)
  if(before===0 && j.added){ const u=SY.acctUser(); if(u && u.setup==='empty'){ u.setup=''; setLS(USER_KEY, JSON.stringify(u)); $('#setupBar').hidden=true; } }
  return true;
}
// 멤버 추가 창 (2026-12-03 운영팀 「추가랑 검색이 잘 구분이 안 돼 · 추가는 모달로」): 제목 줄 「추가」 → 이름 · 사번 · 연락처 · 팀 → 「추가」
//  팀 = 지금 보고 있는 팀이 처음 값 (넣고 나서 목록에서 바로 보이게)
function mAddOpen(){ const T=opsTeams(teamH||{}), s=$('#mAddTeam');
  s.innerHTML=`<option value="">팀 없음</option>${T.map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}`;
  s.value = mTF && mTF!=='__none' && T.some(t=>t.id===mTF) ? mTF : ''; s.closest('.cal-f').hidden = !T.length;
  ['#mName','#mEmp','#mPhone'].forEach(k=>{ $(k).value=''; });
  //  기본 구분 · 근무유형 · 근무 요일 (2026-12-12 운영팀 「추가를 할 때 채워지게 · 팀을 고르면 팀의 기본값으로 · 변경할 수 있도록」 · 「팀을 다시 바꾸어도 이전의 것을 유지 — 계약서대로 적는 것」)
  //   팀을 고르면 아직 비어 있는 칸만 그 팀의 기본으로 채움(한 번 채워졌거나 사람이 고친 칸은 팀을 바꿔도 그대로) · 「추가」 때 칸에 든 값은 모두 그 사람의 값으로 저장(SY_WM.setOne) — 나중에 팀 기본을 바꿔도 그대로
  const W=wmH||{}, P=opsWorkPos(wcfgH||{}), TY=opsWmTypes(W), o=(v, l)=>`<option value="${esc(v)}">${esc(l)}</option>`;
  $('#mAddPos').innerHTML=o('', '없음')+P.map(p=>o(p.id, p.name)).join(''); $('#mAddType').innerHTML=o('', '고르기')+TY.map(t=>o(t.id, opsWmTypeLab(t))).join('');
  $('#mAddHol').value=''; $('#mAddDays').innerHTML=[1,2,3,4,5,6,0].map(w=>`<label class="wm-dw"><input type="checkbox" data-madday="${w}" checked><span>${SY.DOW[w]}</span></label>`).join(''); mAddDaysSet=false;
  $('#mAddWm').hidden = !window.SY_WM || !wmH; mAddFill();
  $('#mAddErr').textContent=''; $('#mAddModal').hidden=false; setTimeout(()=>$('#mName').focus(), 0); }
let mAddDaysSet=false;
function mAddFill(){ const t=$('#mAddTeam').value, W=wmH||{}; if(!t || (W.teamOff||{})[t]) return;
  const p=$('#mAddPos'), y=$('#mAddType'), tp=(W.teamPos||{})[t], tt=(W.teamType||{})[t], td=(W.teamDays||{})[t];
  if(!p.value && tp && [...p.options].some(x=>x.value===tp)) p.value=tp;
  if(!y.value && tt && [...y.options].some(x=>x.value===tt)) y.value=tt;
  if(!mAddDaysSet && Array.isArray(td)){ $('#mAddDays').querySelectorAll('[data-madday]').forEach(c=>{ c.checked=td.includes(+c.dataset.madday); }); mAddDaysSet=true; } }
$('#mAddTeam').addEventListener('change', mAddFill);
$('#mAddDays').addEventListener('change', ()=>{ mAddDaysSet=true; });
const mAddClose = () => { $('#mAddModal').hidden=true; };
$('#mAddBtn').onclick=mAddOpen;
$('#mAddModal').addEventListener('click', e=>{ if(e.target===e.currentTarget || e.target.closest('[data-maddx]')) mAddClose(); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#mAddModal').hidden) mAddClose(); });
$('#memberAdd').addEventListener('submit', async e=>{ e.preventDefault(); const er=$('#mAddErr'), btn=e.target.querySelector('[type=submit]');
  const name=$('#mName').value.trim(), emp=$('#mEmp').value.trim(), phone=SY.telBlank($('#mPhone').value) ? '' : SY.fmtPhone($('#mPhone').value.trim()), tv=$('#mAddTeam').value;
  if(!name || !/^[0-9A-Za-z-]{2,20}$/.test(emp)){ er.textContent='이름과 사번(숫자 · 영문)을 넣어 주세요.'; return; }
  if(members.some(m=>m.emp===emp)){ er.textContent='이미 있는 사번입니다.'; return; }
  er.textContent=''; btn.disabled=true;
  try{
    if(!await addList([{name, emp, phone}])){ er.textContent=$('#memberErr').textContent || '추가하지 못했습니다.'; return; }
    if(tv){ try{ await teamPut(h=>{ SY_TEAM.set(h, name, [tv]); },`${name} → ${opsTeamName(teamH, tv)}`); }catch(_){ teamMsg(`${name} 님은 추가했지만 팀을 저장하지 못했습니다. 표에서 팀을 골라 주세요.`); } }
    if(!$('#mAddWm').hidden && window.SY_WM){ const pv=$('#mAddPos').value, yv=$('#mAddType').value, dv=[...$('#mAddDays').querySelectorAll('[data-madday]')].filter(c=>c.checked).map(c=>+c.dataset.madday);
      try{ wmH=await SY_WM.setOne(name, o=>{ o.pos=pv; o.type=yv; o.days=dv; if($('#mAddHol').value) o.hol=1; }); }catch(_){ teamMsg(`${name} 님은 추가했지만 근무 기본을 저장하지 못했습니다. 표에서 골라 주세요.`); } }
    mAddClose(); paintMembers();
  } finally { btn.disabled=false; } });
// 멤버 연락처 고치기 (2026-11-24): 표의 칸을 고치고 Enter 또는 다른 곳을 누르면 저장 (분실물 습득 접수 때 습득자 연락처로 자동)
document.addEventListener('keydown', e=>{ if(e.key==='Enter' && e.target.matches && e.target.matches('input[data-mphone]')){ e.preventDefault(); e.target.blur(); } });
//  빈 사번 · 연락처 칸 = 빨간 바탕(.miss · 단체 예약의 빈 칸과 같은 모양 · css/portal.css) — 치는 대로 바로 없어짐 · 010- 만 든 값은 빈 것 (2026-12-04 운영팀 「밑에 글씨로 쓰지 말고 입력칸을 단체예약처럼 빨간색 배경으로」)
document.addEventListener('input', e=>{ const p=e.target; if(!p.matches || !p.matches('#memberList input[data-mphone], #memberList input[data-memp]')) return;
  const box=p.dataset.mphone!=null ? p.closest('.mphs') : null, all=box ? [...box.querySelectorAll('input[data-mphone]')] : [p];
  const none=all.every(x=>{ const v=String(x.value||'').trim(); return !v || (x.dataset.mphone!=null && SY.telBlank(v)); });   // 번호가 여럿이면 모두 비었을 때만 빨간 칸
  all.forEach(x=>x.classList.toggle('miss', none && all.length===1)); });
//  「＋」: 그 사람 연락처 칸에 빈 번호 한 줄 (넣고 나가면 저장)
document.addEventListener('click', e=>{ const b=e.target.closest && e.target.closest('#memberList [data-mphadd]'); if(!b) return;
  const box=b.closest('.mphs'), emp=b.dataset.mphadd;
  if([...box.querySelectorAll('input[data-mphone]')].some(x=>!String(x.value||'').trim() || SY.telBlank(x.value))){ const x=[...box.querySelectorAll('input[data-mphone]')].find(x=>!String(x.value||'').trim() || SY.telBlank(x.value)); x.focus(); return; }
  b.insertAdjacentHTML('beforebegin', phoneInput(emp, '', false)); box.querySelector('input[data-mphone]:last-of-type').focus(); });
document.addEventListener('change', async e=>{ const p=e.target.closest && e.target.closest('input[data-mphone]'); if(!p) return;
  const emp=p.dataset.mphone, box=p.closest('.mphs'), cur=(members.find(m=>m.emp===emp)||{}).phone||'';
  const L=[...(box ? box.querySelectorAll('input[data-mphone]') : [p])].map(x=>SY.telBlank(x.value) ? '' : SY.fmtPhone(String(x.value||'').trim())).filter(Boolean);
  const phone=L.join(', ');
  if(phone===cur){ p.value=SY.telBlank(p.value) ? '' : SY.fmtPhone(String(p.value||'').trim()); return; }
  const j=await memberCall({action:'memberPhone', emp, phone});
  if(!j){ if($('#memberErr').textContent.includes('bad_action')) $('#memberErr').textContent='연락처 저장은 서버(Cloudflare Worker)를 새 코드로 바꾼 뒤부터 됩니다.'; p.value=cur; return; } });
// ===================== 멤버 빼기 · 담당 넘기기 (2026-12-11 운영팀 「빼려는 사람이 담당으로 지정된 것이 있으면 다른 사람으로 바꾸게 · 담당한 것이 없을 때에만 빠지게 · 선택지는 담당자 변경 · 담당자 해제 둘」) =====================
//  「빼기」 → 서버 memberDuty 가 그 사람이 담당인 것(앞으로 할 일이 남은 것 · cloudflare/worker.js dutyWalk)을 찾음 → 없으면 지금까지처럼 확인하고 뺌 · 있으면 아래 창
//  창: 종류별 묶음 · 줄마다 「담당자 변경」(공통 담당 고르기 SY.whoBtn) · 「담당자 해제」(이 사람만 뺌 — 담당이 혼자인 줄은 못 고름) · 묶음 · 전체 한꺼번에 고르기
//  모두 정하면 「담당을 넘기고 멤버에서 빼기」 → memberHand(그 자리만 고침 · 기록마다 수정 기록 한 줄) → 남은 것이 없을 때만 memberDel · 서버도 남은 것이 있으면 빼기를 거절함
//  닫으면 아무것도 바뀌지 않음(고른 것이 있으면 한 번 물음) · 예전 서버(memberDuty 없음)면 지금까지처럼 바로 뺌
const MH_G = [['gown','단체 예약 · 영업 담당'],['gstf','단체 예약 · 품목 담당'],['gtask','단체 예약 · 과업 담당'],['pown','개인고객 · 통화 담당'],['ptask','개인고객 · 과업 담당'],['task','업무 (나의 할일)'],['acc','사고 담당'],['cx','예약 취소 요청 담당'],['bk','예약 현황 직접 추가 · 담당'],['promo','기업 프로모션 담당'],['agency','협업 여행사 담당'],['alert','알림 · 공통 업무 담당'],['gcfg','단체 추후 과업 담당 설정'],['ment','멘트 과업 담당'],['att','근태 관리자']];
const MH_ONE = ['gown','gstf','pown','bk'];   // 한 사람만 맡는 것 (영업 담당 · 품목 담당 · 통화 담당)
let mhD=null;   // {emp, name, items, sel:{열쇠:{to:[이름]} | {off:1}}, busy}
const mhToast = msg => { if(typeof cmToast==='function') cmToast(msg); else if(SY.toast) SY.toast(msg); };
const mhAuto = id => ((typeof SY_AUTO!=='undefined' && SY_AUTO.LIST)||[]).find(x=>x.id===id) || {};
function mhLabel(it){   // 줄의 글: 제목 · 작은 글 · 가는 곳 (알림 · 설정은 이름을 자동 알림 목록에서)
  if(it.g==='alert'){ const A=mhAuto(it.s), c=((typeof SY_AUTO!=='undefined' && SY_AUTO.cmSys && SY_AUTO.cmSys())||[]).find(x=>x.id===it.s)||{}; return {t:it.t||c.title||A.name||'공통 업무', s:'', href:(A.go||{}).href||'index.html#sy-open=cmMgrBtn'}; }
  if(it.g==='gcfg'){ const A=mhAuto('g:'+it.s); return {t:it.t||A.name||it.s, s:'담당을 따로 정해 둔 추후 과업', href:it.href}; }
  if(it.g==='att') return {t:'근무일정표 근태 관리자', s:it.s ? opsTeamName(teamH||{}, it.s)||'' : '전체', href:it.href};
  if(it.g==='ment') return {t:it.t||'멘트 과업', s:'', href:it.href};
  return {t:it.t||'(이름 없음)', s:[it.d && /^\d{4}-\d{2}-\d{2}/.test(it.d) ? SY.dateDisp(String(it.d).slice(0,10)) : '', it.s].filter(Boolean).join(' · '), href:it.href}; }
const mhDone = k => { const v=mhD.sel[k]; return !!(v && (v.off || (v.to||[]).length)); };
const mhNames = () => members.map(m=>m.name).filter(n=>n!==mhD.name).sort((a,b)=>a.localeCompare(b,'ko'));
function mhPaint(){ if(!mhD) return; const P=$('#mHandBody'), N=mhNames(), all=mhD.items, done=all.filter(x=>mhDone(x.k)).length, multi=all.some(x=>!x.solo);
  const bulk = g => `<span class="mh-bulk">${SY.whoBtn({sel:[], names:N, def:'모두 변경', need:1, cls:'btn sm', title:(g ? '이 묶음' : '전체')+'을 모두 고른 사람에게 변경', attrs:`data-mhall="${esc(g)}" aria-label="${g ? '이 묶음' : '전체'} 모두 변경"`})}${(g ? all.filter(x=>x.g===g) : all).some(x=>!x.solo) ? `<button type="button" class="btn sm" data-mhoff="${esc(g)}" title="담당이 여러 명인 줄은 ${esc(mhD.name)} 님만 뺌">여러 명인 것은 모두 해제</button>` : ''}</span>`;
  $('#mHandTtl').textContent=`${mhD.name} 님 담당 넘기기 · ${all.length}건`;
  P.innerHTML=`<div class="mh-top"><span class="mh-cnt">정한 것 <b>${done}</b> / ${all.length}</span>${bulk('')}</div>`
    + MH_G.map(([g, gl])=>{ const L=all.filter(x=>x.g===g); if(!L.length) return '';
      return `<section class="mh-g"><div class="mh-gh"><span>${esc(gl)}</span><span class="n">${L.length}건</span>${bulk(g)}</div>${L.map(it=>{ const lb=mhLabel(it), v=mhD.sel[it.k]||{}, to=v.to||[];
        return `<div class="mh-r${mhDone(it.k)?' ok':''}"><div class="mh-m"><span class="mh-t"><b>${esc(lb.t)}</b>${lb.s ? `<span class="mh-s">${esc(lb.s)}</span>` : ''}</span><span class="mh-ow">${(it.own||[]).map(n=>`<span class="mh-o${n===mhD.name?' me':''}">${esc(n)}</span>`).join('')}${v.off ? `<span class="mh-ar">→ ${esc((it.own||[]).filter(n=>n!==mhD.name).join(', '))}</span>` : to.length ? `<span class="mh-ar">→ ${esc((it.own||[]).flatMap(n=>n===mhD.name ? to : [n]).filter((n,i,A)=>A.indexOf(n)===i).join(', '))}</span>` : ''}</span></div>`
          + (lb.href ? SY.openIcon(`target="_blank" rel="noopener"`, {href:lb.href, sm:1}) : '')
          + `<div class="mh-c">${SY.whoBtn({sel:to, names:N, def:'담당자 변경', need:1, one:MH_ONE.includes(it.g)?1:0, cls:'btn sm mh-ch'+(to.length?' on':''), title:'담당자 변경 — '+mhD.name+' 님 자리를 다른 사람으로', attrs:`data-mhk="${esc(it.k)}" aria-label="${esc(lb.t)} 담당자 변경"`})}<button type="button" class="btn sm mh-off${v.off?' on':''}" data-mhrel="${esc(it.k)}" aria-pressed="${v.off?'true':'false'}"${it.solo ? ' disabled' : ` title="담당자 해제 — ${esc(mhD.name)} 님만 뺌"`}>담당자 해제</button></div></div>`; }).join('')}</section>`; }).join('');
  const ok = done===all.length && !mhD.busy; $('#mHandGo').disabled=!ok; $('#mHandOnly').disabled=!(done && !mhD.busy);
  $('#mHandOnly').textContent = done && done<all.length ? `정한 ${done}건만 넘기기` : '담당만 넘기기'; }
function mhOpen(emp, name, items){ mhD={emp, name, items, sel:{}, busy:false}; $('#mHandErr').textContent=''; $('#mHandModal').hidden=false; mhPaint(); $('#mHandModal .cm-panel').focus(); }
async function mhClose(force){ if(!mhD) return; if(mhD.busy) return; if(!force && Object.keys(mhD.sel).some(mhDone) && !(await SY.yes('고른 것을 버리고 닫을까요?\n아무것도 바뀌지 않습니다.', '버리기'))) return; mhD=null; $('#mHandModal').hidden=true; }
document.addEventListener('sy-who', e=>{ if(!mhD) return; const ds=e.detail.ds||{}, L=SY.names(e.detail.list).filter(n=>n!==mhD.name); if(!L.length) return;
  if(ds.mhk){ mhD.sel[ds.mhk]={to:L}; mhPaint(); }
  else if(ds.mhall!==undefined){ mhD.items.filter(x=>!ds.mhall || x.g===ds.mhall).forEach(x=>{ mhD.sel[x.k]={to: MH_ONE.includes(x.g) ? [L[0]] : L}; }); mhPaint(); } });
document.addEventListener('click', e=>{ if(!mhD || mhD.busy) return; const r=e.target.closest('[data-mhrel]'), o=e.target.closest('[data-mhoff]');
  if(r){ const k=r.dataset.mhrel, it=mhD.items.find(x=>x.k===k); if(!it || it.solo) return; if((mhD.sel[k]||{}).off) delete mhD.sel[k]; else mhD.sel[k]={off:1}; mhPaint(); }
  else if(o){ mhD.items.filter(x=>(!o.dataset.mhoff || x.g===o.dataset.mhoff) && !x.solo).forEach(x=>{ mhD.sel[x.k]={off:1}; }); mhPaint(); }
  else if(e.target.closest('[data-mhx]')) mhClose(); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && mhD && !$('#mHandModal').hidden && !document.querySelector('.whopop')){ e.preventDefault(); mhClose(); } });
async function mhSave(del){ if(!mhD || mhD.busy) return; const u=getUser()||{}, D=mhD, picked=D.items.filter(x=>mhDone(x.k)); if(!picked.length) return;
  if(del){ if(picked.length!==D.items.length) return;
    if(!(await SY.yes(`담당 ${picked.length}건을 넘기고 ${D.name}(${D.emp}) 님을 멤버에서 뺄까요?${D.emp===u.emp?'\n본인입니다. 빼면 다음 로그인부터 들어올 수 없습니다.':''}`, '빼기'))) return; }
  D.busy=true; mhPaint(); const err=$('#mHandErr'), t0=Date.now(); err.textContent=''; let left=null, n=0;
  try{
    for(let i=0;i<picked.length;i+=60){ const ops={}; picked.slice(i, i+60).forEach(x=>{ const v=D.sel[x.k]; ops[x.k]=v.off ? [] : v.to; });
      $('#mHandGo').textContent=`넘기는 중… ${Math.min(i+60, picked.length)} / ${picked.length}`;
      const j=await SY.callRaw({action:'memberHand', emp:D.emp, ops, by:u.name||''});
      if(!j || !j.ok) throw new Error((j && j.error)==='bad_key' ? SY.authFail() : '넘기지 못했습니다. 다시 눌러 주세요.'+((j && j.error) ? ' ('+j.error+')' : ''));
      left=j.left||[]; n+=j.done||0; }
  }catch(e2){ err.textContent=e2.message||'넘기지 못했습니다.'; }
  D.busy=false; $('#mHandGo').textContent='담당을 넘기고 멤버에서 빼기';
  if(left){ const keep={}; left.forEach(x=>{ if(D.sel[x.k] && !picked.some(p=>p.k===x.k)) keep[x.k]=D.sel[x.k]; }); D.items=left; D.sel=keep; }   // 서버가 다시 찾은 「남은 것」으로 (그사이 다른 사람이 고친 줄 · 새로 생긴 것 포함)
  mhD=D; mhD.ms=Date.now()-t0;
  if(err.textContent){ mhPaint(); return; }
  if(!D.items.length){ if(del){ mhClose(true); const j=await memberCall({action:'memberDel', emp:D.emp, by:u.name||''}); if(j) mhToast(`${D.name} 님을 멤버에서 뺐습니다 · 담당 ${picked.length}건 넘김`); }
    else { mhClose(true); mhToast(`${D.name} 님의 담당 ${picked.length}건을 넘겼습니다`); } return; }
  if(del) err.textContent=`그사이 바뀌었거나 새로 생긴 것이 ${D.items.length}건 남았습니다. 마저 정해 주세요.`;
  mhPaint(); }
document.addEventListener('click', async e=>{ const b=e.target.closest('[data-mdel]'); if(!b || b.disabled) return;
  const u=getUser()||{}, emp=b.dataset.mdel, name=b.dataset.mname, self=emp===u.emp;
  b.disabled=true; let j=null; try{ j=await SY.callRaw({action:'memberDuty', emp}); }catch(_){} b.disabled=false;
  if(j && j.error==='bad_key'){ memberCall({action:'members'}); return; }
  if(j && j.ok && (j.items||[]).length){ mhOpen(emp, j.name||name, j.items); return; }
  if(!j){ $('#memberErr').textContent='연결하지 못했습니다. 잠시 뒤 다시 해 주세요.'; return; }
  if(!(await SY.yes(`${name}(${emp}) 님을 멤버에서 뺄까요?${self?'\n본인입니다. 빼면 다음 로그인부터 들어올 수 없습니다.':''}`, '빼기'))) return;
  memberCall({action:'memberDel', emp, by:u.name||''}); });
window.addEventListener('DOMContentLoaded', ()=>{ const g=$('#mHandGo'), o=$('#mHandOnly'), h=$('#mHandHelp'); if(g) g.onclick=()=>mhSave(true); if(o) o.onclick=()=>mhSave(false);
  if(h) SY.help(h, ()=>'<p>이 사람이 <b>담당으로 지정된 것 가운데 앞으로 할 일이 남은 것</b>입니다. 모두 넘겨야 멤버에서 뺄 수 있습니다.</p><ul><li>단체 예약: 방문일이 30일 전부터 앞으로인 예약의 영업 담당 · 안 끝난 과업의 담당 · 오늘부터인 예약의 품목 담당</li><li>개인고객: 안 끝난 과업이 있는 통화 · 과업의 담당</li><li>남이 맡겼거나 다른 화면과 이어진 안 끝난 업무 · 사고 · 예약 취소 요청 · 프로모션 · 여행사 · 알림 담당</li></ul><p>끝난 과업 · 지난 예약 · 수정 기록 속 이름 · 혼자 적은 개인 업무는 그대로 둡니다. 담당이 이 사람 혼자인 줄은 「담당자 변경」만 됩니다.</p>'); });
// 견적서 · 거래명세서 담당 지정 (2026-11-23): 체크하면 바로 저장. 여러 명도 가능 — 2026-11-24 멤버관리 표에서 열을 뺌 (아래 처리는 남겨 둠 · 이미 지정된 사람은 그대로)
document.addEventListener('change', async e=>{ const c=e.target.closest('[data-mrole]'); if(!c) return;
  const j=await memberCall({action:'memberRole', role:c.dataset.mrole, emp:c.dataset.emp, on:c.checked});
  if(!j || !j.roles){ c.checked=!c.checked; if(j) $('#memberErr').textContent='담당 지정은 서버(Cloudflare Worker)를 새 코드로 바꾼 뒤부터 됩니다.'; return; }
  dashSoon(300); });
// 품목관리 (#catalog): 메뉴에서 열면 이 화면 안의 한 페이지 (헤더 아래 꽉 차게), 닫기(저장이 끝난 뒤) · ← 메뉴 로 메뉴에
function openCatalog(){ $('#catFrame').src = QUOTE + (QUOTE.includes('?')?'&':'?') + 'catalog=1&page=1&t=' + Date.now();   /* page=1: 페이지 모양 (팝업 테두리 · × 없음) */ $('#catWrap').hidden=false; document.querySelector('main').hidden=true; $('#crumb').textContent='품목관리'; $('#crumb').hidden=false; if(location.hash!=='#catalog') history.replaceState(null,'','#catalog'); }
function closeCatalog(){ $('#catWrap').hidden=true; document.querySelector('main').hidden=false; view='menu'; $('#crumb').hidden=true; $('#catFrame').src='about:blank'; history.replaceState(null,'',location.pathname); }
window.addEventListener('message', e=>{ if(!e.data || e.data.type!=='sy-catalog' || e.source!==$('#catFrame').contentWindow) return; if(e.data.ev==='close') closeCatalog(); });
const askClose = () => $('#catFrame').contentWindow?.postMessage({type:'sy-catalog', ev:'close-request'}, '*');

document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#catWrap').hidden){ e.preventDefault(); askClose(); } });
paint();
// 이미 로그인한 브라우저도 첫 화면을 열 때 다시 확인: 멤버에서 빠졌거나 이름 · 사번이 다르면 로그아웃
(async()=>{ const u=SY.acctUser(); if(!u) return; let j=null; try{ j=await SY.callRaw({action:'login', name:u.name, emp:u.emp}); }catch(_){ return; }   // 로그인한 계정 그대로(관리자 계정으로 들어와 본인을 확인한 사람도 계정으로 확인 · 저장소에 다시 적음 · 2026-12-15)
  if(!j || !j.ok) return;   // 연결 안 됨 · 예전 버전이면 그대로 둠
  if(!j.member){ [USER_KEY,'sayuwon_owner','sy_sender','sy_dash_cache','sy_mv_cache'].forEach(k=>setLS(k,null)); view='menu'; paint(); window.syMenu && window.syMenu(false); $('#loginErr').textContent='등록된 멤버가 아니어서 로그아웃했습니다. 이름과 전화번호로 다시 로그인해 주세요.'; return; }
  const setup = j.empty ? 'empty' : ''; if((u.setup||'')!==setup){ u.setup=setup; setLS(USER_KEY, JSON.stringify(u)); paint(); } })();


// ▣ js/portal/02-dash-tasks.js — 대시보드: 모든 사용자의 나의 할일(받기 · 마감 기간 단추 · 검색) · 과업 계산(나의 할일과 똑같이) · 그리기(renderDash)
// ===================== 대시보드: 모든 사용자의 나의 할일 (단체 · 개인고객 추후 과업 + 기타 개인 업무) =====================
// 단체: 영업 담당(owner)별, 방문 뒤 30일이 지난 예약은 빼고 (나의 할일과 같은 기준). 예약상담은 사전답사 · 담당자 확정 · 대구대교구 · 직접 추가한 과업만
// 개인고객: 받은(저장한) 사람별 안 끝난 과업 · 기타 개인 업무: 오늘 할 것 + 지난 것(반복은 최근 7일)
const GROUP_TYPES = ['단체예약','예약상담','가예약','예약확정','예약접수','상담','공식예약'];   // 예약취소는 대시보드에서 뺌 (2026-11-18 4단계)
// 다음주 예약 점검 (2026-11-20): 방문일 전주 목요일 (지났으면 방문 전날, 그것도 지났으면 오늘) · 예전 주간 점검 기록(id wk+이름+목요일)에서 체크한 예약은 끝난 것
const wkHash = s => { let h=5381; for(const c of String(s)) h=((h*33) ^ c.codePointAt(0))>>>0; return h.toString(36); };
const wkPrevThu = d => { const t=new Date(d+'T00:00'); t.setDate(t.getDate()-((t.getDay()+6)%7)-4); return opsYmd(t); };
const wkLimit = d => { const thu=wkPrevThu(d), today=opsToday(); if(thu>=today) return thu; const p=new Date(d+'T00:00'); p.setDate(p.getDate()-1); const pd=opsYmd(p); return pd>=today ? pd : today; };
const booked = r => ['가예약','예약확정','예약접수','공식예약'].includes(r.callType) || (/^adm/.test(r.id||'') && (r.callType||'단체예약')==='단체예약');
const histTasks = r => { try{ const j=JSON.parse(r.history||'{}'); return Array.isArray(j.tasks) ? j.tasks : []; }catch(_){ return []; } };
// 단체 과업이 예약 내용으로 이미 끝났는지 (단체 화면 추후 과업과 같은 기준, 2026-11-18): 저장 전이라 「오늘 마감」으로 남던 것
//  전산 예약 = 전산 등록 · 결제링크 전송 · 입금 확인 = 비고 칸에 그 일시 · 하위 과업이 모두 체크 · 예전 기준(담당자 이름 등)으로 생긴 전산 예약 수정
const memoVal = (r, label) => { const parts=String(r.memo||'').split(' / ').map(s=>s.trim()), p=parts.find(s=>s.startsWith(label+' ')); return p ? p.slice(label.length+1).trim() : ''; };   // 비고 칸 「항목 값 / 항목 값」에서 그 항목의 값
const memoHas = (r, label) => !!memoVal(r, label);
// 미정 항목 (단체 화면과 같은 기준): 비고 칸 '미정 체크' 에서 정해진 것은 뺌 — 결제 · 차량을 정했으면 빠짐
function tbdLeft(r){ const s=memoVal(r,'미정 체크').split(/\s*,\s*/).filter(Boolean);
  return s.filter(x=> !(x==='결제 방법' && r.pay && r.pay!=='미정') && !(x==='차량 대수' && r.vehicle && r.vehicle!=='미정') && !(x==='몽몽마방 결제' && memoVal(r,'마방 결제') && memoVal(r,'마방 결제')!=='미정')); }
function doneByRec(t, r){
  if(t.id==='erp' || t.id==='gerp') return /^adm/.test(r.id) || memoHas(r,'전산 등록');
  if(t.id==='linksend') return memoHas(r,'결제링크 전송');
  if(t.id==='paycheck') return memoHas(r,'입금 확인');
  if(t.id==='tbdcall') return !tbdLeft(r).length;   // 미정 항목이 다 정해지면
  if(t.id==='onsitecall') return r.pay!=='현장 결제';   // 현장 결제가 아니면 필요 없음
  if(t.id==='erpfix') return !(t.v===4 && (t.changes||[]).length) && !(t.changes||[]).some(c=>/전산 비고/.test(c)) && !t.memo && !(t.xsubs||[]).length;
  const st=[...Object.values(t.subs||{}).map(Boolean), ...(t.xsubs||[]).map(x=>!!x.done)];
  return st.length>0 && st.every(Boolean);
}
const dueOf = (t, r) => t.due || (t.at ? opsYmd(t.at) : r.saved ? opsYmd(r.saved) : opsToday());
// 첫 화면 = 대시보드만 (2026-11-18): ① 개인고객 전화 ② 단체고객 전화 ③ 기타 개인 할일 ④ 개인 할일 보기(1행 1명 · 숫자)
//  ①② 줄 = 예약 · 통화 하나: 단체명 / 접수자 이름 (없으면 전화번호) → 아래 회색으로 오늘까지(기한 지난 것 포함) 할 과업. 「내일 마감도 보기」면 내일 것도
//  ③ 줄 = 업무 하나 · ④ 이름을 누르면 ①②③을 그 사람 것만 · 위 검색: 전화번호 · 단체명 · 이름
//  처음 그림 = 서버에서 받은 뒤 한 번 (2026-12-28 운영팀 「새로고침하면 옛 화면이 1초 떴다가 바뀐다 · 처음부터 바뀐 모습으로」): 예전에는 이 브라우저의 사본(sy_dash_cache)으로 먼저 그렸는데
//  사본에는 이미 끝난 공통 업무가 남고 · 기록(lastItems)이 없어 캘린더 표시 · 근무 · 공지 · 고객 요청 사안이 빈 채로 그려져 1초 뒤 통째로 바뀌었음 → 받기 전에는 칸 자리 스켈레톤(dashSkel)만 · 사본은 읽지 않음(쓰기는 그대로 — 해가 없음)
const DASH_LS = 'sy_dash_cache';
let dashData = null;
// 공통 업무 · 고객 요청 사안 줄 앞 이름표 = 그 줄이 들어온 곳 (2026-12-23 운영팀 「운영이라는 태그는 없애고 이 요청사안이 들어온 것을 거기에 · 모든 것이 운영태그이다 보니 이상」)
//  모양 · 색은 예전 「운영」 이름표 그대로(sy-acat · data-acat 운영) · 글자만 들어온 곳 · 말풍선 = SY_AUTO 의 where · 목록에 없는 알림 id 는 SY_AUTO 의 where · 사람이 직접 만든 공통 업무는 「직접 등록」 · 그래도 모르면 「기타」
const PW_SRC = {quote:'견적 요청', gapply:'단체 신청', lost:'분실물', mailfwd:'메일 포워딩', cancel:'예약 취소', acc:'사고', stock:'재고조사', promo:'프로모션', agency:'여행사', agyear:'여행사', newmem:'멤버',
  pressnew:'기사', pressrev:'기자 구분', ment:'응대 멘트', bookadd:'예약 현황', dstatus:'예약 현황', dnaver:'네이버 이관', dprep:'다음날 준비', ddup:'예약 현황', noowner:'예약 과업'};
function pwSrcTag(cm, lab){ const x=cm && SY_AUTO.get(cm), t=lab || PW_SRC[cm] || (x ? (String(x.where||'').split(/\s*[·›]\s*/)[0] || '기타') : cm ? '직접 등록' : '기타');
  return `<span class="sy-acat" data-acat="${lab ? '운영' : '들어온곳'}" title="${esc('들어온 곳: '+(lab || (x && x.where) || (cm ? '첫 화면 공통 업무 (직접 등록)' : t)))}">${esc(t)}</span>`; }
// 줄 제목에서 이름표와 같은 종류 이름 빼기 (2026-12-23 운영팀 「동일 정보가 2번 · 예약 취소 요청 · 메일 포워딩 · 분실물 신고는 이미 뱃지에 · 공통 업무도 동일」)
//  보이는 글만 — 저장된 이름 · 배정한 개인 업무 제목(data-name)은 그대로 · 「알림 이름 · 내용」 에서 알림 이름(cmRule title)이 이름표와 같은 뜻인 종류만 · 뒤에 내용이 없으면 그대로
//  빼지 않는 것: 이름표가 다른 뜻인 줄(사번 입력 · 여행사 집계 · 점검 · 프로모션 · 기사 · 직접 등록)
const PW_SAME = ['quote','gapply','lost','mailfwd','cancel','acc','ment','bookadd'];
function pwName(cm, name){ const n=String(name||''), T=PW_SAME.includes(cm) && typeof cmRule==='function' && String(cmRule(cm).title||'').trim();
  if(!T || !n.startsWith(T+' · ')) return n; return n.slice(T.length+3).trim() || n; }
// 들어온 곳 이름표(공통 업무 · 고객 요청 사안) = 초록(.sy-acat 기본 · 단체예약과 같은 값) · lab 을 준 「개인 업무」 는 운영 그대로 (2026-12-23)
const PW_REQ_CM = ['quote','lost','cancel','gapply','mailfwd'];
const PW_REQ_KEEP = ['lost','cancel'];   // 그 기록의 상태로만 빠지는 줄 (분실물 = 찾는 중 · 2026-12-22 / 예약 취소 요청 = 처리 전 · 2026-12-29 운영팀 「분실물처럼 처리 완료 전까지 남게」) — 고객 요청 사안의 체크 표시 · 맡은 사람의 할일 끝냄으로는 빠지지 않음 · 체크 = 그 기록의 상태를 바꾸는 창(js/commonmgr.js cmxAsk)   // mailfwd = 메일 포워딩 (2026-12-23 · 대상자 본인에게만 · js/portal/07-mailfwd.js — 켜기 · 끄기 · 이름은 고객 요청 사안 › 관리)
//   // 고객 요청 사안 칸으로 옮기는 공통 업무 알림 (고객 견적서 · 거래명세서 요청 · 분실물 신고 · 예약 취소 요청(담당이 없는 것 — 담당을 정하면 그 사람의 할일로 · 2026-12-18)) — 고객용 단체예약 신청이 생기면 여기에 그 알림 id 를 더함
let pwAll = [];
//  고객 요청 사안을 맡은 사람의 할일 (2026-12-18 운영팀 「모든 사안에 담당 지정 · 담당이 있어도 고객 요청 사안에 계속」): 그 요청(알림 id · 열쇠)을 가리키는 개인 업무 줄(d.cm) — 첫 화면 배정 · 취소 요청 화면 담당 · 담당 자동 배정 모두
const pwReqTask = (cm, keys) => SY_REQ.task(lastItems, cm, keys);   // 담당의 진짜 자리는 js/common/15-req-owner.js 한 곳
const pwReqDone = t => !!(t && t.d && (t.d.done||{})[t.d.due||t.d.start||'']);   // renderDash 가 넣음 — 「개인업무」 창(js/portal/06-team-work.js)이 읽음
let dashTomorrow = new Set(), dashWho = '', dashLoading = false, dashMem = (()=>{ try{ return localStorage.getItem('sy_dash_mem')||''; }catch(_){ return ''; } })();   // dashMem: 개인 업무에서 고른 멤버 (2026-11-24 · '' = 전체)
// ===== 대시보드 마감 기간 버튼 (2026-11-24): 위 왼쪽 — 오늘 마감 · 내일 마감 · 이번주 마감 · 이번달 마감 · 기간설정(시작일 ~ 끝날) · 오른쪽 = 검색 =====
//  오늘 · 내일 · 이번주(이번 일요일까지) · 이번달(말일까지) = 그날까지 마감인 것 (지난 것 포함) · 기간설정 = 고른 시작일 ~ 끝날 마감인 것만
//  고른 것은 이 브라우저에 기억 (sy_dash_range)
const DASH_RANGES = [['today','오늘까지'],['tomorrow','내일까지'],['week','이번주까지'],['month','이번달까지'],['custom','기간설정']];
let dashRange = (()=>{ try{ const v=JSON.parse(localStorage.getItem('sy_dash_range')||'null'); return v && v.k ? v : {k:'today'}; }catch(_){ return {k:'today'}; } })();
function dashRangeDates(today){   // [시작('' = 처음부터), 끝]
  const d=new Date(today+'T00:00'), add=n=>{ const x=new Date(d); x.setDate(x.getDate()+n); return opsYmd(x); };
  if(dashRange.k==='tomorrow') return ['', add(1)];
  if(dashRange.k==='week') return ['', add((7-d.getDay())%7)];   // 이번 일요일까지 (일요일이면 오늘)
  if(dashRange.k==='month') return ['', opsYmd(new Date(d.getFullYear(), d.getMonth()+1, 0))];
  if(dashRange.k==='custom'){ const f=dashRange.from||today, t=dashRange.to||f; return f<=t ? [f, t] : [t, f]; }
  return ['', today];
}
function paintRange(){ const box=$('#dashRange'); if(!box) return; const today=opsToday();
  const sig=JSON.stringify(dashRange); if(box.dataset.sig===sig) return; box.dataset.sig=sig;   // 날짜 칸을 고르는 중에 다시 그리지 않게
  box.innerHTML = DASH_RANGES.map(([k,l])=>`<button type="button" class="dr-btn${dashRange.k===k?' on':''}" data-drange="${k}">${l}</button>`).join('')
    + (dashRange.k==='custom' ? `<span class="dr-cus"><input type="date" id="drFrom" value="${esc(dashRange.from||today)}"><span>~</span><input type="date" id="drTo" value="${esc(dashRange.to||dashRange.from||today)}"></span>` : ''); }
function setRange(r){ dashRange=r; try{ localStorage.setItem('sy_dash_range', JSON.stringify(r)); }catch(_){} paintRange(); renderDash(); }
document.addEventListener('click', e=>{ const b=e.target.closest('[data-drange]'); if(!b) return; const k=b.dataset.drange, t=opsToday();
  setRange(k==='custom' ? {k, from:dashRange.from||t, to:dashRange.to||t} : {k}); });
document.addEventListener('change', e=>{ if(e.target.id==='drFrom' || e.target.id==='drTo'){ const f=$('#drFrom').value, t=$('#drTo').value; if(f && t) setRange({k:'custom', from:f, to:t}); } });
// ===== 과업 계산 = 나의 할일과 똑같이 (2026-11-21) =====
// 단체 예약의 과업은 단체 화면 규칙(group.js)으로 계산해야 저장 안 된 과업(아무도 그 예약을 아직 안 열었을 때)까지 나옴 →
// 첫 화면에 보이지 않는 창(#dashEngine = group.html?my=1&embed=1)을 띄워 그 tasksOf 로 계산. 준비 전에는 저장된 과업으로 (예전처럼)
let lastItems=null, engineWait=null, lastReq=(()=>{ try{ return JSON.parse(localStorage.getItem('sy_dash_req')||'null')||{items:[], owners:[]}; }catch(_){ return {items:[], owners:[]}; } })();   // 고객 견적 요청(접수 상태) · 견적서 담당자 이름들
function engine(){ try{ const w=$('#dashEngine').contentWindow; return w && typeof w.tasksOf==='function' && w.__tasksReady && w.eval('typeof quoteCat!=="undefined" && !!quoteCat') ? w : null; }catch(_){ return null; } }
function startEngine(){ const f=$('#dashEngine'); if(!f || f.src || !getUser()) return; f.src='group.html?my=1&embed=1&engine=1&t='+Date.now();
  clearInterval(engineWait); let n=0; engineWait=setInterval(()=>{ n++; if(engine()){ clearInterval(engineWait); if(lastItems){ dashData={...(dashData||{}), recs:dashRecs(lastItems)}; renderDash(); } } else if(n>60) clearInterval(engineWait); }, 500); }
function dashRecs(items){
  const recs=[], E=engine();
  items.forEach(r=>{
    const ct=r.callType||'단체예약';
    if(GROUP_TYPES.includes(ct) || ct==='예약취소'){   // 예약취소는 취소 리마인드 과업만 (아래)
      if(r.date && (new Date(opsToday()) - new Date(r.date))/864e5 > 30 && ct!=='예약취소') return;
      if(ct==='예약취소'){   // 예약취소는 과업 없음 — 취소 리마인드(2026-12-11 · 일정 변경으로 취소하며 고른 날이 되면 · js/group/14-task-sim.js remindOf)만
        if(E && /취소 리마인드 \d{4}-/.test(String(r.memo||''))){ try{ const own=SY.taskOwn(r), by={}; (E.tasksOf(r)||[]).filter(t=>t.id==='remind' && !t.done && !t.removed).forEach(t=>{ const w=SY.whoList(t); (w.length ? w : [own]).forEach(o=>{ (by[o] ||= []).push({id:t.id, title:t.title, due:t.due||dueOf(t,r), who:w}); }); });
          Object.entries(by).forEach(([o, L])=>recs.push({kind:'단체', rid:r.id, owner:o, name:r.org||r.contact||r.phone||'(업체 미정)', q:[r.org,r.contact,r.phone].join(' '), tasks:L, href:'group.html?open='+encodeURIComponent(r.id)})); }catch(_){} }
        return; }
      const consult = ct==='예약상담' || ct==='상담';
      if(E){   // 나의 할일과 같은 규칙 (안 끝난 과업 모두 · 마감 = 나의 할일과 같음)
        let ts=[]; try{ ts=(E.tasksOf(r)||[]).filter(t=>!t.done && !t.removed).map(t=>({id:t.id, title:t.title, due:t.due||dueOf(t,r), who:SY.whoList(t)})); }catch(_){ ts=null; }
        // 담당자 준비 과업(who)은 그 담당자의 줄로 따로 (2026-11-24 · 영업 담당 줄에는 안 나옴)
        if(ts){ const own=SY.taskOwn(r), by={}; ts.forEach(t=>{ (t.who.length ? t.who : [own]).forEach(w=>{ (by[w] ||= []).push(t); }); });
          Object.entries(by).forEach(([o, L])=>recs.push({kind:'단체', rid:r.id, owner:o, name:r.org||r.contact||r.phone||'(업체 미정)', q:[r.org,r.contact,r.phone].join(' '), tasks:L, href:'group.html?open='+encodeURIComponent(r.id)})); return; } }
      const d00=String(r.date||'').slice(0,10), wkSoon = histTasks(r).some(t=>t.id==='wkcheck' && !t.removed) || (booked(r) && d00>=opsToday());   // 다음주 예약 점검이 따로 나올 예약인지
      const ts=histTasks(r).filter(t=>!t.done && !t.removed && !doneByRec(t, r) && (!consult || ['tour','clergy'].includes(t.id) || t.custom) && !((t.id==='tbdcall' || t.id==='onsitecall') && wkSoon))   // 예전 「미정 항목 확인 연락」 · 「현장 결제 인원 확인 연락」은 다음주 예약 점검에 합침 (2026-11-23)
        .map(t=>({id:t.id, title: t.id==='tbdcall' ? '다음주 예약 점검' : t.title, due:dueOf(t,r), who:SY.whoList(t)}));
      // 다음주 예약 점검 (2026-11-20 · group.js wkcheck 와 같은 기준): 가예약 · 예약확정이고 방문일이 오늘 이후면 예약마다 방문일 전주 목요일 마감 (아직 저장된 과업이 없어도)
      const d0=String(r.date||'').slice(0,10), o0=(r.owner||r.takenBy||'').trim();
      if(booked(r) && d0>=opsToday() && !histTasks(r).some(t=>t.id==='wkcheck')){ const thu=wkPrevThu(d0), w=items.find(x=>x.id==='wk'+wkHash(o0)+thu.replace(/-/g,'')); let dn={}; try{ dn=(JSON.parse((w||{}).history||'{}')||{}).done||{}; }catch(_){}
        if(!dn[r.id]) ts.push({id:'wkcheck', title:'다음주 예약 점검', due:wkLimit(d0), who:[]}); }   // who:[] = 영업 담당 줄로 (2026-12-19 · 없으면 아래 t.who.length 에서 멈춰 대시보드 받기가 통째로 실패 → 멤버 이름이 안 와 고객 요청 사안 담당이 고를 수 없는 모양으로 남았음)
      { const own=SY.taskOwn(r), by={}; ts.forEach(t=>{ (t.who.length ? t.who : [own]).forEach(w=>{ (by[w] ||= []).push(t); }); }); Object.entries(by).forEach(([o, L])=>recs.push({kind:'단체', rid:r.id, owner:o, name:r.org||r.contact||r.phone||'(업체 미정)', q:[r.org,r.contact,r.phone].join(' '), tasks:L, href:'group.html?open='+encodeURIComponent(r.id)})); }   // 담당자 준비 과업은 그 담당자 줄로 (2026-11-24)
    } else if(ct==='개인고객'){
      const ts=histTasks(r).filter(t=>!t.done).map(t=>({id:t.id, title:t.title, due:dueOf(t,r), who:SY.whoList(t)}));
      const own=SY.taskOwn(r);   // 줄 아래 「관여」(담당 말고 관여한 사람)는 없앰 (2026-12-28 운영팀 「관여는 필요 없어」)
      // 과업 담당(who · 2026-11-30)이 정해진 과업은 그 사람의 줄로 따로 (단체와 같음) · 통화 담당 줄에만 담당자 바꾸기(recOwn)
      //  2026-11-30 운영팀 「같은 과업이 2명에게 할당되었으니까 하나로」: 사람마다가 아니라 담당 묶음(t.whos 전체)마다 한 줄 · owners = 그 묶음 → 담당 칸은 「첫 사람 외 n」(SY.whoBtn)
      const by={}; ts.forEach(t=>{ const W=t.who.length ? t.who : [own]; (by[JSON.stringify(W)] ||= {W, L:[]}).L.push(t); });
      let hx={}; try{ hx=JSON.parse(r.history||'{}')||{}; }catch(_){}
      const tags=[hx.cat, hx.channel].map(s=>String(s||'').trim()).filter(Boolean);   // 2026-11-30 운영팀 요청: 개인고객 응대 화면의 구분 · 채널을 줄에도 (이름표)
      Object.values(by).forEach(({W, L})=>recs.push({kind:'개인', rid:r.id, owner:W[0]||'', owners:W, recOwn:W.length===1 && W[0]===own, tags, name:r.contact||r.phone||'(이름 없음)', q:[r.contact,r.phone].join(' '), tasks:L, href:'personal.html?open='+encodeURIComponent(r.id)}));
    } else if(ct===OPS_TYPES.task){
      const j=opsParse(r); if(!j) return; if(j.d && j.d.cm && opsCmEnded(j.d, items)) return; if(opsTaskOff(j.d)) return;   // 없앤 「근태」 자동 과업 (2026-12-11)
        // 공통 업무에서 배정받은 업무: 원래 일이 끝났으면 뺌 (2026-11-30)
      const d=j.d||{}, today=opsToday(), tm=new Date(today+'T00:00'); tm.setDate(tm.getDate()+1); const t2=opsYmd(tm);
      const days=opsPending(d, today); if(opsOccurs(d, t2) && !(d.done||{})[t2]) days.push(t2);
      for(let i=2;i<400;i++){ const x=new Date(today+'T00:00'); x.setDate(x.getDate()+i); const day=opsYmd(x); if(opsOccurs(d, day) && !(d.done||{})[day]){ days.push(day); break; } }   // 그 뒤 다음 할 날도 (개인 할일 보기의 이번주 · 전체 숫자용)
      const subs=d.subs||[], subTxt = day => subs.length ? `세부 과업 ${subs.filter(s=>SY_TASK.subsOf(d, day)[s.id]).length}/${subs.length}` : opsRepeatLabel(d);
      if(days.length) recs.push({kind:'기타', rid:r.id, owner:SY.ownersOf(d, r)[0]||'', owners:SY.ownersOf(d, r), name:d.title||'(업무)', q:d.title||'', tasks:days.map(day=>({day, title:subTxt(day), due:day})), list:SY_AUTO.ofTask(d), cmid:(d.cm && d.cm.id)||'', href:(opsTaskLink(d)||{}).href||'#mypop', acc:d.acc||'', go:(opsTaskLink(d)||{}).href||'', gsrc:(opsTaskLink(d)||{}).src||'', shared:!!(d.cm || d.acc || opsTaskLink(d) || (String(r.takenBy||'').trim() && !SY.ownersOf(d, r).includes(String(r.takenBy).trim()))), dupCx:!!(d.cm && d.cm.id==='cancel')});   // shared = 혼자 적은 개인 업무가 아닌 것(자동 알림 · 공통 업무 배정 · 사고 · 다른 화면과 이어진 것 · 남이 맡긴 것) → 담당이 없어지면 공통 업무로 (2026-12-11 · 아래 dashRoute)   // acc = 사고현황 접수에서 만든 과업의 사고 id (바로가기 · 2026-11-28)
    }
  });
  // 고객 견적 요청 (2026-11-23 · 2026-11-24 바꿈): 아직 「접수」인 요청 = 담당 없는 공통 업무 (대시보드 4열 2행) · 마감 = 접수한 날
  //  2026-12-10 운영팀 「견적서 담당이 정해지면 개인업무 · 담당이 없으면 공통업무」: 견적서 · 거래명세서 담당(멤버관리 · lastReq.owners)이 있으면 그 사람들의 개인 업무 줄로(공통 업무에서 빠짐 · 체크 없이 견적서 화면에서 끝내면 모두에게서 빠짐 · 구분 「운영」) — 없으면 예전처럼 공통 업무
  const qOwn=SY.names(lastReq.owners||[]);
  (lastReq.items||[]).forEach(r=>{ const qk=String(r.at||[r.org,r.name,r.date].join('|')), qa=pwReqTask('quote', [qk]);   // 이 요청에 담당을 따로 정했으면(고객 요청 사안의 담당 · 2026-12-18) 견적서 담당 대신 그 사람(배정한 개인 업무)
    [(qa || r.ended ? '' : qOwn[0])||''].forEach(o=>recs.push({kind:'기타', owner:o, src:'quote', ...(r.ended ? {ended:1} : {}), ...(o ? {owners:qOwn, list:SY_AUTO.listOf('quote')} : {cm:'quote'}), cmKeys:[String(r.at||[r.org,r.name,r.date].join('|'))], made:String(r.at||'').slice(0,10)||opsToday(), at:String(r.at||''), name:`${(typeof cmRule==='function' && cmRule('quote').title)||'견적 요청'} · ${r.org||''} ${r.name?r.name+'님':''}`.trim(), q:[r.org,r.name,r.phone].join(' '),
    tasks:[{title:((typeof cmRule==='function' && cmRule('quote').text)||'견적서 · 거래명세서 발급')+(r.date?` (방문 ${opsDateLabel(r.date)})`:''), due:String(r.at||'').slice(0,10)||opsToday()}], href:QUOTE})); });   // 이름 · 할 일은 공통 업무 관리(js/commonmgr.js)에서 고침
  return recs;
}
// ===== 담당이 멤버관리에서 없어진 과업 → 공통 업무 (2026-12-11 운영팀 「담당자가 멤버관리에서 없어진 경우는 다 공통업무로 · 모두 들어가는 로직」) =====
//  과업이 누구 줄에 갈지를 정하는 한 곳 — 단체 추후 과업(영업 담당 · 과업 담당) · 개인고객 과업 · 개인 업무 줄(자동 알림 · 공통 업무 배정 · 사고 · 남이 맡긴 것) · 취소 리마인드 모두 dashRecs 가 만든 줄을 여기서 한 번 거름
//  담당(들)이 지금 멤버에 한 명도 없으면(js/common.js SY.gone) owner 를 비워 「담당 없는 예약 과업」과 같은 길(공통 업무 · noown)로 보내고 ex = 전 담당 이름(줄에 「전 담당 ○○」)
//  저장된 담당은 고치지 않음(보일 때 판단) → 이미 있던 과업도 바로 적용 · 그 사람이 멤버로 돌아오면 다시 그 사람 줄로
//  보내지 않는 것: 혼자 적은 개인 업무(shared 아님 — 남에게 보일 일이 아님 · 예전처럼 개인 업무 칸에) · 고객 견적 요청 · 공통 업무 알림 줄 · 예약 취소 요청 담당 업무(dupCx — 취소 요청 자체가 공통 업무에 다시 뜸 · commonExtra)
function dashRoute(recs, names){ if(!(names||[]).length) return recs||[];
  return (recs||[]).map(r=>{ if(!r || r.cm || r.src==='quote' || !r.owner) return r; const ex=SY.gone(r.owners||[r.owner], names); if(!ex) return r;
    if(r.kind==='기타' && r.dupCx) return null; if(r.kind==='기타' && !r.shared) return r;
    let tasks=r.tasks; if(r.kind==='단체'){ tasks=(r.tasks||[]).filter(t=>!(t.who||[]).length || SY.gone(t.who, names)); if(!tasks.length) return null; }   // 과업 담당이 여럿인데 남은 멤버가 있으면 그 사람 줄에 이미 있음
    return {...r, tasks, owner:'', owners:[], ex, q:[r.q, ...ex].join(' ')}; }).filter(Boolean); }
// 받는 동안의 대시보드 자리 (2026-11-27 · js/common.js SY.skel): 진짜와 같은 칸 배치(캘린더 · 오늘 마감 · 공지 · 전화 · 업무)에 회색 줄
const dashSkel = () => `<div class="dcols d2" aria-busy="true">${[['dcal-col','cal',4],['dpc','list',4],['dgc','list',4],['dtoday','list',3],['dnotice','list',3],['dcommon','list',3],['dmine','list',3]].map(([c,k,n],i)=>`<div class="dcol ${c}">${SY.skel(k, n, {label: i ? ' ' : '할일을 불러오는 중'})}</div>`).join('')}</div>`;
let pnAsked=false;   // 새 사유원 기사: 오늘 찾기를 이 화면에서 이미 시켰는지
async function loadDash(){
  if(!getUser()) return;
  if(!getKey()){ $('#dashKey').hidden=false; $('#dashBody').innerHTML=''; return; }
  $('#dashKey').hidden=true;
  if(dashData) renderDash(); else { paintRange(); if(!$('#dashBody').firstElementChild) $('#dashBody').innerHTML=dashSkel(); }   // 처음 받기 전: 기간 단추는 바로 · 대시보드 칸 자리에 스켈레톤 (2026-11-27 · 2026-12-28 사본으로 먼저 그리지 않음 · 못 받았다는 글이 떠 있으면 그대로 둠)
  if(dashLoading) return; dashLoading=true;
  try{
    const [j, m, qr, pn, prv] = await Promise.all([SY.list(), SY.callRaw({action:'members'}).catch(()=>null), SY.callRaw({action:'quoteReqList'}).catch(()=>null), SY.callRaw({action:'pressNews', peek:1}).catch(()=>null), SY.callRaw({action:'pressReview', peek:1}).catch(()=>null)]);   // 목록 · 멤버 · 고객 견적 요청을 함께 받음
    if(m && m.ok && qr && qr.ok){ const up=s=>String(s||'').trim().toUpperCase(), es=((m.roles||{}).quote||[]).map(up);
      lastReq={items:(qr.items||[]).filter(r=>(r.status||'접수')==='접수' || String(r.at||'')>=REQ_KEEP_FROM).map(r=>({org:r.org, name:r.name, phone:r.phone, date:r.date, at:r.at, ...((r.status||'접수')==='접수' ? {} : {ended:1})})), owners:(m.members||[]).filter(x=>es.includes(up(x.emp))).map(x=>String(x.name||'').trim()).filter(Boolean)};
      try{ localStorage.setItem('sy_dash_req', JSON.stringify(lastReq)); }catch(_){} }
    if(j.ok && m && m.ok){ try{ const ti=SY.live.apply(j.items||[]).find(x=>x.id===OPS_TEAM_ID && !x.deleted), th=JSON.parse((ti && ti.history)||'null'); if(th && th.until) memberSweep(m.members||[], th).then(n=>{ if(n) dashSoon(500); }); }catch(_){} }   // 유효기간이 지난 멤버는 저절로 뺌 (2026-12-12 · js/portal/01 memberSweep)
    if(!j.ok){ if(j.error==='bad_key'){ $('#dashKey').hidden=false; $('#dashBody').innerHTML='<p class="err">'+SY.authFail()+'</p>'; return; } throw new Error(j.error); }
    const names = m && m.ok ? (m.members||[]).map(x=>String(x.name||'').trim()).filter(Boolean) : ((dashData && dashData.names)||[]);
    lastItems=SY.live.apply(j.items||[]); startEngine();   // 방금 다른 화면이 고친 기록이 옛 목록으로 되돌아가지 않게
    const newmem = m && m.ok ? (m.members||[]).filter(x=>/^NEW-/i.test(String(x.emp||''))).map(x=>({name:String(x.name||'').trim(), emp:String(x.emp), added:String(x.added||'')})) : ((dashData && dashData.newmem)||[]);   // 사번 입력 공통 업무 (2026-12-01)
    const pressnew = pn && pn.ok ? {n:+pn.n||0, last:String(pn.last||'')} : ((dashData && dashData.pressnew)||null);   // 새 사유원 기사 공통 업무 (2026-12-07 · 예전 서버면 없음)
    if(pn && pn.ok && pn.stale && !pnAsked){ pnAsked=true; SY.callRaw({action:'pressNewsScan'}).then(r=>{ if(r && r.ok && r.added) dashSoon(0); }).catch(()=>{}); }   // 오늘 아직 안 찾았으면 기다리지 않고 찾게 함 (화면을 연 동안 한 번)
    const pressrev = prv && prv.ok ? {n:+prv.n||0, at:String((prv.run && prv.run.at)||'')} : ((dashData && dashData.pressrev)||null);   // 기자 구분 검토 공통 업무 (2026-12-30 · 예전 서버면 없음)
    dashData = {recs:dashRecs(lastItems), names, newmem, pressnew, pressrev, at:Date.now()};
    try{ localStorage.setItem(DASH_LS, JSON.stringify(dashData)); }catch(_){}
    renderDash();
  }catch(e){ if(!dashData) $('#dashBody').innerHTML='<p class="err">불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</p>'; }
  finally{ dashLoading=false; if(dashAgain){ dashAgain=false; dashSoon(0); } }
}
// 정기 재고조사 알림 (2026-11-24 · 재고관리 js/stockx.js): 설정 줄(stockcfg)의 다음 조사일이 오늘이거나 지났으면 모두에게 대시보드 맨 위에
// 공통 업무에 더할 것 (2026-11-24): 기업 프로모션 만료 2달 · 1달 전 알림 (promodb · 「확인」 전까지) · 협업 여행사 집계기록 넣기 (agencydb · 끝난 기간의 기록이 없으면)
const histOf = id => { const it=(lastItems||[]).find(x=>x.id===id && !x.deleted); try{ return JSON.parse((it && it.history)||'null'); }catch(_){ return null; } };
//  2026-11-24: 무엇을 알릴지(켜기 · 이름 · 할 일 · 만료 몇 달 전 · 새 공통 업무)는 「공통 업무」 옆 「관리」 — js/commonmgr.js (cmOn · cmRule · cmRecs)
const devOff = p => typeof SY_DEV!=='undefined' && SY_DEV.off(p);   // 배포 사이트에서 개발 중인 화면(재고관리 · 기업 프로모션 · 협업 여행사)의 알림은 숨김 (2026-11-24 · js/common.js SY_DEV)
var CX_TASK_FROM = '2026-11-30';   // 이 날(보낸 시각 기준)부터 보낸 예약 취소 요청만 공통 업무에 올림 (아래 commonExtra · js/cancel.js CX_FROM 과 같음)
// 고객 요청 사안은 체크로 완료할 때까지 남음 (2026-12-18 운영팀 「담당자가 있어도 체크표시를 해서 완료를 하지 않는 한 계속 · 고객 요청 사안의 모든 항목」):
//  원래 일이 끝나도(견적 처리 — 분실물은 반환되면 · 예약 취소 요청은 처리 완료면 빠짐(2026-12-19)) 빠지지 않고 ended 표시로 남음 — 이 날부터 들어온 요청만(그 전에 이미 끝난 요청이 한꺼번에 올라오지 않게)
var REQ_KEEP_FROM = '2026-12-18';
var LOST_TASK_FROM = '2026-11-27';   // 이 날(저장 시각 기준)부터 접수된 분실물 신고만 공통 업무에 올림 (아래 commonExtra)
function commonExtra(today){ const out=[];
  // 2026-11-30 고침: 「만료 n달 전」 알림은 그 날짜(a.due)가 된 날부터만 — 11-28 에 마감 기간 거르기를 없앤 뒤로 아직 때가 안 된 알림(생성일이 앞날)까지 미리 떠 있었음
  if(cmOn('promo') && !devOff('promo.html')){ const R=cmRule('promo');
    opsPromoAlerts(histOf('promodb'), today, cmMonths()).filter(a=>a.due<=today).forEach(a=>out.push({kind:'공통', owner:'', cm:'promo', cmKeys:[a.id+'|'+a.kind], made:a.due, name:`${R.title||'기업 프로모션'} ${a.label} · ${a.name}`, q:a.name, href:'promo.html',
      end:a.end, to:a.owner||'', tasks:[{title:'', due:a.due}]})); }   // 2026-11-30 (운영팀 요청): 할 일 풀이 글(「연장 여부 확인 …」)을 없애고 만료일은 생성일과 한 줄에 · 같은 날짜 모양으로 (아래 cmLi)
  const ag=cmOn('agency') && !devOff('agency.html') && opsAggDue(histOf('agencydb'), today), RA=cmRule('agency');
  if(ag) out.push({kind:'공통', owner:'', cm:'agency', cmKeys:[ag.label], made:ag.due, name:`${RA.title||'협업 여행사 집계기록 넣기'} · ${ag.label}`, q:'협업 여행사 집계 '+(RA.title||''), href:'agency.html',
    tasks:[{title:`${opsDateLabel(ag.from)} ~ ${opsDateLabel(ag.to)} · ${RA.text||'방문기록 엑셀을 넣어 여행사별 집계'}`, due:ag.due}]});
  // 협업 여행사 점검 (2026-11-30 · 운영팀 요청 — 협업은 1년 단위 · 처음에는 매년 12월 1일에 하나 · 2026-12-01 여행사마다 · 담당자 있으면 그 사람의 개인 업무(js/commonmgr.js cmAuto · r.to) · 없으면 공통 업무 · 공통 업무에서 배정하면 그 사람이 그 여행사의 담당자(cmAgOwner) · 누르면 agency.html?open=)
  //  2026-12-01 오후 운영팀 요청(「기업 프로모션 할인처럼 2달이랑 1달 전 알림 · 담당자가 있으면 개인과업 · 없으면 공통업무 · 알림 주기를 고칠 수 있게」):
  //  12/1 하나 대신 그 해 명단의 여행사마다 협업 끝(그 해 12월 31일)의 n 달 전(공통 업무 설정 rules 의 agyear.months · 기본 「2, 1」 · 협업 여행사 화면 머리줄 「알림」에서 고침)
  //  열쇠 「연도|여행사 id|m달」 · 여행사마다 날이 된 것 가운데 가장 늦은 것 하나만(1달 전이 되면 2달 전 것은 안 나옴) · 다음 해 1월 말까지 · 담당 · 배정은 아래 그대로
  if(cmOn('agyear') && !devOff('agency.html') && window.AG){ const RY=cmRule('agyear'), A=histOf('agencydb'), ty=+today.slice(0,4), M=opsAgMonths(RY.months);
    if(A) [ty-1, ty].filter(y=>y>=2026 && today<=`${y+1}-01-31` && !cmGone('agyear', String(y))).forEach(y=>{ const end=`${y}-12-31`;
      const hit=M.map(n=>({n, due:opsAddMonths(end, -n)})).filter(a=>a.due<=today).sort((a,b)=>b.due.localeCompare(a.due))[0]; if(!hit) return;
      AG.listOf(A, y).forEach(r=>{ const nm=String(r.name||'').split('\n')[0].trim(); if(!nm) return;
        out.push({kind:'공통', owner:'', cm:'agyear', cmKeys:[`${y}|${r.id}|m${hit.n}`], made:hit.due, name:`${RY.title||'협업 여행사 점검'} 만료 ${hit.n}달 전 · ${nm}`, q:'협업 여행사 점검 '+nm+' '+(RY.title||''), href:`agency.html?open=${encodeURIComponent(r.id)}`,
          end, to:String(r.owner||'').trim(), tasks:[{title:RY.text||'', due:hit.due}]}); }); }); }
  // 사고 접수 (2026-12-01 · 운영팀 「사고현황도 모바일에서 로그인 없이」): 로그인 없이 접수돼(d.guest · 서버 accAdd) 담당자가 없는 사고 하나 = 공통 업무 하나 · 생성일 = 접수일 · 누르면 그 사고가 열림 (accident.html?open=)
  //  따로 저장하지 않고 사고 기록(통화 구분 「사고」)을 읽어 보임. 빠지는 때: 사고현황 접수에서 그 사고를 열어 저장(연 사람 · 고른 사람이 담당자) · 처리 완료 · 삭제 · 체크. 고객 이름 · 연락처는 넣지 않음 (장소 · 구분만)
  if(cmOn('acc')){ const RA2=cmRule('acc');
    (lastItems||[]).forEach(r=>{ if(r.deleted || r.callType!==OPS_TYPES.accident || String(r.owner||'').trim()) return;
      const j=opsParse(r), d=j && j.d; if(!d || !d.guest || String(d.owner||'').trim() || /완료|종결/.test(d.status||'')) return;
      const made=/^\d{4}-\d{2}-\d{2}$/.test(d.date||'') ? d.date : opsYmd(r.saved||today);
      out.push({kind:'공통', owner:'', cm:'acc', cmKeys:[r.id], made, at:String(r.saved||''), name:`${RA2.title||'사고 접수'} · ${d.place||'(장소 없음)'}`, q:[RA2.title, d.place, d.type, '사고 접수'].join(' '), href:'accident.html?open='+encodeURIComponent(r.id),
        tasks:[{title:`${d.type ? d.type+' · ' : ''}${RA2.text||'담당자를 정해 사고 처리'}`, due:made}]}); }); }
  // 고객 단체예약 신청 (2026-12-18 · apply.html · 서버 grpApplyAdd): 신청서(통화 구분 「단체신청」) 하나 = 고객 요청 사안 한 줄 · 생성일 = 신청한 날 · 누르면 서버가 같이 만든 단체 예약(예약상담 · history.gid)이 열림
  //  따로 저장하지 않고 신청서 · 그 예약을 읽어 보임. 빠지는 때: 그 예약 삭제 · 체크. 고객 연락처는 넣지 않음 (단체명 · 방문일 · 인원만)
  //  2026-12-18 저녁: 영업 담당이 정해져도 빠지지 않음(다른 고객 요청 사안과 같게 · 체크할 때까지) — 담당은 이 줄에서 고름 = 그 예약의 영업 담당(js/common/15-req-owner.js SY_REQ.via)
  //  → 2026-12-19 바꿈: 영업 담당이 정해지면 빠짐(그 뒤로는 「단체 고객 응대」 칸) · 담당이 없는 줄을 누르면 먼저 「영업 담당자를 누구로 할까요?」 창(js/portal/06-team-work.js gaAsk)
  //  2026-12-19 운영팀 「이게 왜 2개나 뜨는지」: 같은 예약에 신청서가 여럿(다시 냄 · 신청한 내용 수정하기)이어도 예약마다 한 줄 — 처음 낸 신청서의 날 · 마지막 신청서의 내용 · 열쇠(cmKeys) = 처음 신청서 id 하나(고쳐 내도 열쇠가 그대로 · 바뀐 점은 단체 화면 과업 「예약 신청서 변경 내용 검토하기」)
  if(cmOn('gapply')){ const RG=cmRule('gapply'), byG=new Map();
    (lastItems||[]).forEach(r=>{ if(r.deleted || r.callType!=='단체신청') return; const j=opsParse(r), gid=j && j.gid; if(!gid) return; (byG.get(gid) || byG.set(gid, []).get(gid)).push(r); });
    byG.forEach((rs, gid)=>{ rs.sort((a,b)=>String(a.saved||'').localeCompare(String(b.saved||'')));
      const r=rs[rs.length-1], r0=rs[0], j=opsParse(r), d=(j && j.d)||{};
      const g=(lastItems||[]).find(x=>x.id===gid); if(!g || g.deleted || SY.taskOwn(g)) return;   // 2026-12-19 운영팀 「담당자가 지정되면 고객 요청 사안에서는 빠지고 단체 고객 응대에서 관리」 — 영업 담당이 정해진 예약은 줄을 내지 않음 (12-18 저녁 「체크할 때까지 남음」을 바꿈)
      const made=opsYmd(r0.saved||today), when=[d.date ? opsDateLabel(d.date) : '방문일 미정', d.people ? d.people+'명' : '인원 미정'].join(' · ');
      out.push({kind:'공통', owner:'', cm:'gapply', cmKeys:[r0.id], made, at:String(r0.saved||''), name:`${RG.title||'단체예약 신청'} · ${d.org||g.org||'(단체명 없음)'}`, q:[RG.title, d.org, '단체예약 신청'].join(' '), href:'group.html?open='+encodeURIComponent(gid),
        tasks:[{title:`${when}${RG.text ? ' · '+RG.text : ''}`, due:made}]}); }); }
  // 분실물 신고 (2026-11-27): 새로 접수돼 아직 「찾는 중」인 신고 하나 = 공통 업무 하나 · 마감 = 접수일 · 누르면 그 신고가 열림 (lost.html?open=) · 분실물 찾기에서 「처리완료」로 바꾸면(또는 삭제하면) 빠짐.
  //  따로 저장하지 않고 분실물 기록(통화 구분 「분실물」)을 읽어 보임 → 같은 신고가 두 번 생기지 않고, 로그인 없이 접수한 신고도 그대로 나옴. 고객 이름 · 전화번호는 넣지 않음.
  //  LOST_TASK_FROM 보다 먼저 접수된 예전 신고는 올리지 않음 (이 기능을 넣은 날부터). 켜기 · 이름 · 할 일은 공통 업무 「관리」(js/commonmgr.js CM_SYS 의 lost)
  if(cmOn('lost')){ const RL=cmRule('lost');
    (lastItems||[]).forEach(r=>{ if(r.deleted || r.callType!==OPS_TYPES.lost) return;   // 2026-12-22 운영팀 「찾는 중이면 무조건」 — 이 기능 전(LOST_TASK_FROM) 접수한 신고도 찾는 중이면 올림
      const j=opsParse(r), d=j && j.d, end=false; if(!opsLostSearching(d, today)) return;   // 찾는 중만 — 접수일 + 1주일이 지나면(미반환 종료 · js/opslib.js opsLostSearching · 2026-12-22) · 반환 완료면 빠짐 — 분실물은 반환 · 폐기 · 처리완료면 고객 요청 사안에서도 빠짐(2026-12-18 운영팀 「분실물은 반환이 되어도 사라지게」 · 견적 · 취소 요청만 체크할 때까지 남음) (js/lost.js lostStatus 와 같은 기준)
      const due=/^\d{4}-\d{2}-\d{2}$/.test(d.date||'') ? d.date : opsYmd(r.saved||today);
      out.push({kind:'공통', owner:'', cm:'lost', cmKeys:[r.id], ...(end ? {ended:1} : {}), made:due, at:String(r.saved||''), name:`${RL.title||'분실물 신고'} · ${d.item||'(물품 없음)'}`, q:[RL.title, d.item, d.feature, d.place, '분실물 신고'].join(' '), href:'lost.html?open='+encodeURIComponent(r.id),
        tasks:[{title:`${d.place ? d.place+' · ' : ''}${RL.text||'찾아보고 신고자에게 안내'}`, due}]}); }); }
  // 예약 현황 직접 추가 (2026-11-28 · 운영팀 요청 「분실물 신고 접수처럼」): 예약 현황 공유에 직접 넣은 예약 한 건 = 공통 업무 하나 · 마감 = 넣은 날 · 누르면 그 목록이 열림 (group.html?book=)
  //  따로 저장하지 않고 직접 추가 줄(설정 줄 bookdb · mabangdb 의 rows)을 읽어 보임 — 넣은 일시(at)가 있는 줄만 (이 기능을 넣은 뒤에 추가한 것 · js/group/06-booking-status.js bookAddSave)
  //  빠지는 때: 「확인」을 누름(공통 업무 설정 줄 done.bookadd[넣은 일시] — 아래 cmKey) · 그 예약을 목록에서 뺌 · 예약 날짜가 지남. 켜기 · 이름 · 할 일은 공통 업무 「관리」(js/commonmgr.js CM_SYS 의 bookadd)
  if(cmOn('bookadd')){ const RB=cmRule('bookadd'), dn=(cmData().done||{}).bookadd||{}, CAT={mb:'몽몽마방', rent:'대관', docent:'도슨트', prog:'프로그램', coupon:'음료쿠폰'};
    const rowsOf = id => { const h=histOf(id); return h && Array.isArray(h.rows) ? h.rows : []; };
    [...rowsOf('mabangdb').map(x=>({at:x.at, c:'mb', d:x.d, tm:x.t, org:x.n, by:x.by})), ...rowsOf('bookdb').map(x=>({at:x.at, c:x.cat, d:x.d, tm:x.tm, org:x.org, by:x.by}))]
      .forEach(x=>{ if(!x.at || dn[x.at] || !CAT[x.c] || !x.d) return;   // 2026-11-28: 예약 날짜가 지나도 빠지지 않음 (없앨 때까지 계속)
        out.push({kind:'공통', owner:'', name:`${RB.title||'예약 현황 직접 추가'} · ${CAT[x.c]} · ${x.org||'(이름 없음)'}`, q:[RB.title, CAT[x.c], x.org, x.by, '예약 현황 직접 추가'].join(' '), href:'group.html?book='+x.c, cm:'bookadd', cmKeys:[x.at], made:opsYmd(x.at), at:String(x.at||''),
          tasks:[{title:`${opsDateLabel(x.d)}${x.tm?' '+x.tm:''} 예약${x.by?` · ${x.by} 추가`:''} · ${RB.text||'내용을 확인'}`, due:opsYmd(x.at)}]}); }); }
  // 예약 취소 요청 (2026-11-30 · 운영팀 요청 「담당자가 저장이 안 되거나 해지된 상태면 공통 업무에」): 처리 전인 요청 한 건 = 공통 업무 하나 · 생성일 = 보낸 날 · 누르면 그 요청이 열림 (cancel.html?open=)
  //  담당자가 정해진 요청은 그 사람의 개인 업무(통화 구분 「개인업무」 · d.cm.id 'cancel' · js/cancel.js syncTask)로 가므로 여기 안 나옴 — 담당 업무가 없거나 · 그 담당이 멤버에서 빠진 사람이면 여기에.
  //  빠지는 때: 취소 요청을 처리 완료(또는 삭제)했을 때만 (2026-12-29 · 체크 · 담당의 할일 끝냄으로는 빠지지 않음 — PW_REQ_KEEP · 체크 = 처리 완료로 바꾸는 창). CX_TASK_FROM 보다 먼저 보낸 예전 요청은 올리지 않음. 켜기 · 이름 · 할 일은 공통 업무 「관리」(js/commonmgr.js CM_SYS 의 cancel)
  if(cmOn('cancel') && typeof opsCxRows==='function'){ const RC=cmRule('cancel'), names=new Set(((typeof dashData!=='undefined' && dashData && dashData.names)||[]).map(s=>String(s).trim())), act = n => !!n && (!names.size || names.has(n));
    const owned=new Set(); (lastItems||[]).forEach(x=>{ if(x.deleted || x.callType!==OPS_TYPES.task) return; const j=opsParse(x), d=j && j.d; if(d && d.cm && d.cm.id==='cancel' && act(String(d.owner||x.owner||'').trim())) (d.cm.keys||[]).forEach(k=>owned.add(k)); });
    opsCxRows(lastItems).forEach(r=>{ if(!r || !r.id || String(r.at||'')<CX_TASK_FROM || r.done) return;   // 처리 완료한 요청은 고객 요청 사안에서도 빠짐(2026-12-19 운영팀 「예약 취소 요청은 처리 완료로 변경이 되면 자동으로 없어지도록」 · 자료는 그대로 — 예약 취소 요청 화면 「처리 완료」 목록 · 거기서 처리 전으로 되돌리면 다시 나옴)   // 담당이 정해진 요청도 올림(own · 고객 요청 사안에 담당과 함께 · 2026-12-18) — 공통 업무에는 안 나옴
      const made=opsYmd(r.at||today), who=String(r.owner||'').trim(), gone=SY.names(who).filter(n=>!act(n)), hasOwn=SY.names(who).some(act);   // 2026-12-23 「멤버 아님」은 멤버관리에 없는 이름만 (예전엔 담당 이름이 있으면 늘 붙음 — 담당이 있어도 이 칸에 남게 된 2026-12-18 뒤로 틀려 보였음)
      out.push({kind:'공통', owner:'', cm:'cancel', cmKeys:[r.id], ...(owned.has(r.id) ? {own:1} : {}), rowOwn:who, made, at:String(r.at||''), name:`${RC.title||'예약 취소 요청'} · ${r.name||r.no||'(이름 없음)'}`, q:[RC.title, r.name, r.no, r.phone, who, '예약 취소 요청'].join(' '), href:'cancel.html?open='+encodeURIComponent(r.id),
        tasks:[{title:[r.date ? opsDateLabel(r.date)+' 방문' : '', gone.length ? gone.join(', ')+' (멤버 아님)' : '', hasOwn ? '취소 처리' : (RC.text||'담당자를 정해 취소 처리')].filter(Boolean).join(' · '), due:made}]}); }); }
  // 다음 달 근무표 만들기 (2026-12-01 · 운영팀 요청 「매월 마지막 주 월요일」): 이번 달 마지막 월요일부터 · 다음 달 근무표(workYYYYMM)를 「확정」하면 빠짐 · 담당(rules 의 work.owner · 근무일정표 머리줄 「알림」)이 있으면 그 사람의 개인 업무(cmAuto) · 누르면 그 달 근무표(work.html?open=)
  //  팀마다 하나 (2026-12-04 운영팀 「담당자는 팀마다 달라야」): 이번 달 · 다음 달에 팀 근무표(work…t…)가 있는 팀마다 열쇠 「YYYY-MM|팀 id」 · 담당 = rules work.ownerBy[팀](없으면 예전 owner · js/work.js 알림 창) · 그 팀 다음 달 근무표를 확정하면 빠짐(opsCmEnded)
  //   팀 근무표가 하나도 없으면(예전) 전처럼 하나(열쇠 「YYYY-MM」 · 모두 확정되면 빠짐)
  //  (2026-12-11 없앰 — 운영팀 「근태 구분이 필요 없어졌어 · 해당 내용 삭제」: 이 공통 업무를 더는 만들지 않음 · 근무표 확정은 근무일정표에서 그대로)
  // 사번 입력 (2026-12-01 · 운영팀 요청 「운영 시스템에 없는 사람은 이름만 넣어 두고 사번을 넣으라는 공통 업무」): 임시 사번(NEW-…)인 멤버 한 사람 = 공통 업무 하나 · 멤버관리에서 사번을 넣으면 그 멤버가 바뀌어 빠짐 · 누르면 멤버관리(index.html#members)
  if(cmOn('newmem')){ const RN=cmRule('newmem');
    ((typeof dashData!=='undefined' && dashData && dashData.newmem)||[]).forEach(m=>{ const made=/^\d{4}-\d{2}-\d{2}/.test(m.added||'') ? String(m.added).slice(0,10) : today;
      out.push({kind:'공통', owner:'', cm:'newmem', cmKeys:[m.emp], made, at:String(m.added||''), name:`${RN.title||'사번 입력'} · ${m.name}`, q:[RN.title, m.name, '사번 입력 멤버'].join(' '), href:'index.html#members', tasks:[{title:RN.text||'멤버관리에서 사번을 넣기', due:made}]}); }); }
  // 새 사유원 기사 (2026-12-07 · 운영팀 「하루 1회 인터넷에 사유원을 검색해서 … 사람이 추가 / 삭제 결정」): 서버가 찾아 둔 후보 가운데 아직 정하지 않은 것이 있으면 공통 업무 하나 · 생성일 = 마지막으로 찾은 날 · 누르면 기자 리스트의 「새 사유원 기사」 창(press.html?news=1) · 모두 추가 · 아님으로 정하면 빠짐 · 기자 리스트를 볼 수 있는 팀에게만
  if(cmOn('pressnew') && !devOff('press.html') && SY_TEAM.ok('press.html')){ const RP=cmRule('pressnew'), P=(typeof dashData!=='undefined' && dashData && dashData.pressnew)||null;
    //  2026-12-19: 생성일 = 마지막으로 찾은 날(예전엔 날짜 검사 글이 틀려 늘 오늘이었음) · 열쇠는 그대로 오늘(체크 · 배정은 그날만 — 정하지 않은 기사가 남으면 다음 날 또)
    //   운영팀 「새 기사가 나오면 그 사람의 이전 과업에서 마감일을 기억하고 · 새 기사를 그 사람의 과업으로 · 기존 과업은 삭제 · 메모는 유지 · 담당자로 기억하지는 마」:
    //   가장 최근의 새 사유원 기사 과업(공통 업무 배정 · 저절로 배정)을 받은 사람이 지금 멤버이면 공통 업무에 띄우지 않음(own) —
    //    그 과업이 이번 기사(가장 늦게 찾은 날)보다 앞의 것이면 mv = 그 과업 → js/commonmgr.js pnCarry 가 그 사람에게 새 과업을 만들고 예전 것을 삭제
    //    이번 기사까지 받은 과업이면 아무것도 안 함 · 그 과업을 끝냈고 새 기사도 없으면 예전처럼 공통 업무(남은 기사 다시 알림)
    //   과업 받은 사람이 없거나 멤버에서 빠졌으면 예전처럼 공통 업무
    if(P && P.n>0){ const made=/^\d{4}-\d{2}-\d{2}$/.test(P.last) && P.last<=today ? P.last : today, mem=(typeof dashData!=='undefined' && dashData && dashData.names)||[];
      const last=(lastItems||[]).filter(x=>!x.deleted && x.callType===OPS_TYPES.task).map(x=>{ const j=opsParse(x), d=j && j.d; return d && d.cm && d.cm.id==='pressnew' ? {x, d} : null; }).filter(Boolean)
        .sort((p, q)=>String(p.x.saved||'').localeCompare(String(q.x.saved||''))).pop();
      const who=last ? SY.ownersOf(last.d, last.x).filter(n=>mem.includes(n)) : [], fin=!!(last && (last.d.done||{})[last.d.due||last.d.start||'']);
      const was=last ? String(last.d.cm.made || (last.d.cm.keys||[])[0] || '').slice(0,10) : '', fresh=!!last && was<made;
      const pn = who.length && (fresh || !fin) ? {own:1, ...(fresh ? {mv:{id:last.x.id, who, fin}} : {})} : {};
      out.push({kind:'공통', owner:'', cm:'pressnew', cmKeys:[today], ...pn, made, name:`${RP.title||'새 사유원 기사'} ${P.n}건`, q:[RP.title, '새 사유원 기사 판단전 홍보'].join(' '), href:'pressart.html?st=new', tasks:[{title:RP.text||'기사를 보고 등록 · 삭제 정하기', due:made}]}); } }
  // 기자 구분 검토 (2026-12-30 · 운영팀 「6개월에 한 번 · 공통 알림에 평가한 거 봐 달라 · 사유원 기사 과업이 배정됐더라도 무시하고 새롭게」): 전체 검토 결과에 정하지 않은 기자가 남아 있으면 공통 업무 하나 · 생성일 = 검토한 날 · 열쇠 = 검토한 때(새 검토면 다시 뜸) · 누르면 press.html?review=1 · 기자 리스트를 볼 수 있는 팀에게만
  if(cmOn('pressrev') && !devOff('press.html') && SY_TEAM.ok('press.html')){ const RR=cmRule('pressrev'), V=(typeof dashData!=='undefined' && dashData && dashData.pressrev)||null;
    if(V && V.n>0){ const made=SY.atYmd(V.at)||today;
      out.push({kind:'공통', owner:'', cm:'pressrev', cmKeys:[V.at||made], made, name:`${RR.title||'기자 구분 검토'} ${V.n}명`, q:[RR.title, '기자 구분 검토 홍보 기자'].join(' '), href:'press.html?review=1', tasks:[{title:RR.text||'검토 결과를 보고 바꾸기 · 그대로 정하기', due:made}]}); } }
  // 통화멘트 점검 (2026-12-03 · 운영팀 「시즌에 따라 바뀌어야 하는 멘트 · 유효기간이 되면 공통 업무에」): 유효기간(until)이 오늘이거나 지난 멘트 하나 = 공통 업무 하나 · 생성일 = 유효기간 · 누르면 그 멘트(ment.html?open=)
  //  따로 저장하지 않고 멘트 설정 줄(mentdb)을 읽어 보임 · 열쇠 「멘트 id|유효기간」 → 유효기간을 새로 넣거나 비우면(js/ment.js) · 멘트를 삭제하면 빠짐 · 체크 · 담당(cmAuto)은 다른 공통 업무와 같음
  if(cmOn('ment')){ const RM=cmRule('ment'), M=histOf('mentdb');
    ((M && Array.isArray(M.items)) ? M.items : []).forEach(m=>{ const u=String((m && m.until)||''); if(!m || !m.id || !/^\d{4}-\d{2}-\d{2}$/.test(u) || u>today) return;
      const t=String(m.title||'').replace(/^\s*\[?\s*사유원\s*\]\s*/,'').trim()||'멘트';
      out.push({kind:'공통', owner:'', cm:'ment', cmKeys:[m.id+'|'+u], made:u, name:`${RM.title||'통화멘트 점검'} · ${t}`, q:[RM.title, t, '통화멘트 점검 고객 응대 멘트 전화응대 멘트'].join(' '), href:'ment.html?open='+encodeURIComponent(m.id),
        tasks:[{title:RM.text||'', due:u}]}); }); }
  // 카페(식음) 메뉴 점검은 2026-12-12 에 없앰 (운영팀 「매달마다 올려달라는 알림은 필요 없어」)
  // 예약 현황 공유 · 네이버 → 사유원 전산 이관 (2026-12-04 · 운영팀 「8시30분까지 한 사람이 없으면 공통업무에 · 마감은 그날 오전 9시」): 오늘 공통 업무에 띄울 시각(rules 의 from · 처음 08:30)이 지났는데
  //  그 화면의 하루 작업 기록(dailystatus · dailynaver)에 아무도 없으면 하나 · 생성일 = 오늘 · 할 일 = 「오늘 08:30」(공통 업무 시각 · 2026-12-04 마감을 없앰) · 누르면 그 화면 · 하면(엑셀을 넣으면) 빠짐 · 담당이 없을 때만(2026-12-10 · 아래) (js/dailyguard.js · js/commonmgr.js CM_DAILY)
  if(window.syDaily && syDaily.state && lastItems) Object.entries(syDaily.JOBS).forEach(([task, J])=>{ if(!cmOn(J.cm)) return; const S=syDaily.state(lastItems, task); if(!S.show || S.day!==today) return;
    //  2026-12-10 운영팀 「담당자가 지정이 되면 개인 업무로」: 담당(멤버인 사람)이 있으면 공통 업무에 띄우지 않음 — 그날 담당의 개인 업무 「운영」 한 줄로만(js/dailyguard.js taskPlan · 시각이 지나면 누구의 브라우저든 만듦)
    { const mem=(typeof dashData!=='undefined' && dashData && dashData.names)||[], own=SY.names(S.rule.owner); if((mem.length ? own.filter(n=>mem.includes(n)) : own).length) return; }
    out.push({kind:'공통', owner:'', cm:J.cm, cmKeys:[today], made:today, name:S.rule.title, q:[S.rule.title, J.label, '아침 공통 업무'].join(' '), href:J.href, daily:SY.names(S.rule.owner),
      tasks:[{title:`오늘 ${S.rule.from}`, due:today}]}); });
  return [...out, ...cmRecs(today)]; }
function stockDue(today){   // 정기 재고조사 날(오늘이거나 지남)이면 그 날짜 · 아니면 '' — 공통 업무에 (2026-11-24)
  const it=(lastItems||[]).find(x=>x.id==='stockcfg' && !x.deleted); if(!it) return '';
  let d=null; try{ d=(JSON.parse(it.history||'{}')||{}).d; }catch(_){} const nx=d && d.next; return nx && nx<=today ? nx : '';
}
// ▣ js/portal/03-calendar.js — 캘린더(단체 방문 현황 + 함께 쓰는 일정표) · 일정 추가 · 고치기 팝업 · 일정 시간 줄
// ===== 캘린더 (2026-11-24 · 대시보드 4열 1행): 단체 방문 현황 + 함께 쓰는 일정표 =====
//  달력 칸마다 구분별 수(색 동그라미) · 아래 색 안내 · 날짜를 누르면 그날 단체 방문 · 일정 · 「＋ 일정 추가」 버튼(팝업: 구분 · 제목 · 기간 · 하루 종일 또는 시간) · × 로 빼기
//  일정 저장: 공유 기록(calls) 한 줄 id calendardb · 통화 구분 「일정표」 · 수정 기록 칸 {rows:[{id, cat(행사·교육·휴관·기타 · 없으면 기타), d, d2(기간이면 끝나는 날), tm(비면 하루 종일), title, by, at}]} (추가 · 빼기는 최신을 받아 그 위에)
//  대시보드는 자주 다시 그려지므로 고른 달 · 날짜 · 적던 글자는 변수에 두고 다시 그린 뒤 되돌림 (calRestore)
const CAL_ID='calendardb', CAL_TYPE='일정표';
// 공휴일 = 빨간 글씨 (일요일처럼 · 2026-11-24) — 목록은 js/common/23-holidays.js SY_HOLI 한 곳(2026-12-24 리팩토링 · 해마다 그 한 곳만 더함)
//  2026-12-03 운영팀 「공휴일이면 날짜 옆에 어떤 공휴일인지」: 날짜 → 이름 (오른쪽 그날 목록 머리 「12/25(금) 성탄절」 · 날짜 칸 말풍선) — 토 · 일이 아닌 날만
const CAL_HOLI_NM = SY_HOLI.wdNames;
const CAL_HOLI = SY_HOLI.wd;
// 24절기 (2026-12-03 운영팀 「24절기도 · 성탄절 쓰는 그 위치에」) — 한국 시각 기준 날짜 · 공휴일 이름 뒤에 보조 글자색 · 해마다 더함
const CAL_TERM = {'2026-01-05':'소한','2026-01-20':'대한','2026-02-04':'입춘','2026-02-19':'우수','2026-03-05':'경칩','2026-03-20':'춘분','2026-04-05':'청명','2026-04-20':'곡우','2026-05-05':'입하','2026-05-21':'소만','2026-06-06':'망종','2026-06-21':'하지',
  '2026-07-07':'소서','2026-07-23':'대서','2026-08-07':'입추','2026-08-23':'처서','2026-09-08':'백로','2026-09-23':'추분','2026-10-08':'한로','2026-10-23':'상강','2026-11-07':'입동','2026-11-22':'소설','2026-12-07':'대설','2026-12-22':'동지',
  '2027-01-05':'소한','2027-01-20':'대한','2027-02-04':'입춘','2027-02-19':'우수','2027-03-06':'경칩','2027-03-21':'춘분','2027-04-05':'청명','2027-04-20':'곡우','2027-05-06':'입하','2027-05-21':'소만','2027-06-06':'망종','2027-06-21':'하지',
  '2027-07-07':'소서','2027-07-23':'대서','2027-08-08':'입추','2027-08-23':'처서','2027-09-08':'백로','2027-09-23':'추분','2027-10-08':'한로','2027-10-24':'상강','2027-11-08':'입동','2027-11-22':'소설','2027-12-07':'대설','2027-12-22':'동지'};
const calDayNames = ds => (CAL_HOLI_NM[ds] ? ` <span class="cal-hn">${esc(CAL_HOLI_NM[ds])}</span>` : '') + (CAL_TERM[ds] ? ` <span class="cal-tn">${esc(CAL_TERM[ds])}</span>` : '');   // 그날 목록 머리 날짜 옆
let calMonth=opsToday().slice(0,7), calDay=opsToday(), calDraft={title:'', tm:'', end:''}, calFocus='';
const calRows = items => { const it=(items||[]).find(x=>x.id===CAL_ID && !x.deleted); let h={}; try{ h=JSON.parse((it||{}).history||'{}')||{}; }catch(_){} return Array.isArray(h.rows) ? h.rows : []; };
const calVisits = () => (lastItems||[]).filter(r=>!r.deleted && GROUP_TYPES.includes(r.callType||'단체예약') && !['예약상담','상담'].includes(r.callType) && /^\d{4}-\d{2}-\d{2}/.test(r.date||''))
  .map(r=>({d:String(r.date).slice(0,10), org:r.org||r.contact||'(업체 미정)', n:r.people||'', st:r.callType||'', tm:r.tin||'', id:r.id, own:(r.owner||'').trim(), items:grpItems(r)}));
// 단체 예약에 든 품목 (관람만 빼고 모두 · 2026-11-24 · 캘린더 그날 목록에 글자로): 사담 · 몽몽마방 · 관람+식사 · 프로그램 · 굿즈 + 담당(있으면)
//  저장 모양은 js/group/02-state-form.js packExtra — 칸(sadam1 · yoga …) + 비고(memo)의 「관람 품목 · 추가 프로그램 · 굿즈 · 마방 시간 · 프로그램 담당 · 프로그램 시간대」
const GRP_PROG = [['yoga','요가','명'],['gaga','음료쿠폰(가가빈빈)','개'],['chabang','차방 대관','시간'],['dangdu','당두봉갈 대관','시간'],['donghaeng','동행 도슨트','시간']];
function grpItems(r){
  const parts=String(r.memo||'').split(/\s+\/\s+/), part=l=>{ const p=parts.find(x=>x.startsWith(l+' ')); return p ? p.slice(l.length+1).trim() : ''; };
  const kv=l=>{ const o={}; part(l).split(/\s*,\s*/).forEach(t=>{ const m=t.match(/^(.+?):(.+)$/); if(m) o[m[1].trim()]=m[2].trim(); }); return o; };
  const staff=kv('프로그램 담당'), time=kv('프로그램 시간대'), out=[], has=v=>{ const s=String(v||'').trim(); return !!s && s!=='0'; };
  const add=(name, q, unit)=>{ const v=String(q||'').trim(); out.push({t:`${name}${v?` ${v}${/^\d+$/.test(v)?unit:''}`:''}${time[name]?` · ${time[name]}`:''}`, s:staff[name]||''}); };
  [['sadam1','사담 1부'],['sadam2','사담 2부'],['sadamD','사담 디너']].forEach(([k,l])=>{ if(has(r[k])) add(l, r[k], '명'); });
  if(has(r.mabangL)) out.push({t:`몽몽마방 ${String(r.mabangL).trim()}명${part('마방 시간')?` · ${part('마방 시간')}`:''}${r.mabangMenu?` · ${r.mabangMenu}`:''}`, s:''});
  part('관람 품목').split(/\s+·\s+/).forEach(v=>{ const m=v.trim().match(/^(.*?)\(관람,\s*(.+)\)\s*x\s*(\d+)$/); if(m) out.push({t:`관람+식사 · ${m[2].trim()} ${m[3]}명`, s:''}); });
  GRP_PROG.forEach(([k,l,u])=>{ if(has(r[k])) add(l, r[k], u); });
  part('추가 프로그램').split(/\s*,\s*/).forEach(t=>{ const m=t.trim().match(/^(.+?)\s+(\S+)$/); if(m) add(m[1], m[2], /세미나/.test(m[1])?'회':/대관|도슨트/.test(m[1])?'시간':'명'); });
  if(part('굿즈')) out.push({t:`굿즈 · ${part('굿즈')}`, s:staff['굿즈 품목']||''});
  return out;
}
// 구분 (2026-11-24): 단체예약(단체 방문 · 자동) · 행사 · 교육 · 휴관 · 기타 — 구분마다 색 · 달력 아래 색 안내(범례). 예전 일정(구분 없음)은 「기타」
//  기업 프로모션(시작 · 만료)은 캘린더에서 뺌 (2026-11-24 같은 날)
const CAL_CATS = [['행사','var(--purple-42)','var(--purple-92)'], ['교육','var(--blue-38)','var(--steel-soft)'], ['휴관','var(--alert)','var(--red-93)'], ['기타','var(--yellow-48)','var(--gray-92)']];
const CAL_GRP = ['단체예약','var(--pine)','var(--gray-97a)'];
const calCat = x => CAL_CATS.find(k=>k[0]===x.cat) || CAL_CATS[3];
const calTag = c => `<span class="cal-tag" style="background:${c[1]}">${esc(c[0])}</span>`;
function calHTML(today){
  const [y,m]=calMonth.split('-').map(Number), first=new Date(y, m-1, 1), start=first.getDay(), days=new Date(y, m, 0).getDate();
  // 기간 일정: d2(끝나는 날)가 있으면 d ~ d2 의 모든 날에 보임 (예: 겨울 휴관) · 칸 바탕색은 바꾸지 않고 선만 (2026-12-01)
  const V=calVisits(), E=calRows(lastItems), on=(x,ds)=>x.d2 && x.d2>x.d ? (x.d<=ds && ds<=x.d2) : x.d===ds, cnt=(L,d)=>L.filter(x=>x.d===d).length;
  const badge = (c, n) => n ? `<b class="ck" style="background:${c[1]}" title="${esc(c[0])} ${n}">${n}</b>` : '';
  // 기간 일정은 배지 대신 칸을 가로지르는 선 (2026-12-01) — 시작일 ~ 끝나는 날 이어짐 · 주가 바뀌면 다음 줄에서 이어짐 · 겹치면 줄(lane)을 나눔(위로 쌓음 · 3줄까지)
  const isPer=x=>x.d2 && x.d2>x.d, mFirst=`${calMonth}-01`, mLast=`${calMonth}-${String(days).padStart(2,'0')}`, lane={}, laneEnd=[];
  E.filter(x=>isPer(x) && x.d<=mLast && x.d2>=mFirst).sort((a,b)=>String(a.d).localeCompare(String(b.d)) || String(b.d2).localeCompare(String(a.d2)))
    .forEach(x=>{ let k=laneEnd.findIndex(e=>e<x.d); if(k<0){ k=laneEnd.length; laneEnd.push(''); } laneEnd[k]=x.d2; lane[x.id]=k; });
  const bars = (ds, dow) => E.filter(x=>isPer(x) && on(x,ds) && lane[x.id]<3).map(x=>`<span class="cbar${ds===x.d?' s':''}${ds===x.d2?' e':''}${dow===0?' w0':dow===6?' w6':''}" style="--ln:${lane[x.id]};background:${calCat(x)[1]}" title="${esc(x.title)}"></span>`).join('');
  let cells=''; for(let i=0;i<start;i++) cells+='<span class="cd e"></span>';
  for(let d=1; d<=days; d++){ const ds=`${calMonth}-${String(d).padStart(2,'0')}`, dow=(start+d-1)%7, eD=E.filter(x=>on(x,ds));
    cells+=`<button type="button" class="cd${ds===today?' today':''}${ds===calDay?' on':''}${dow===0 || CAL_HOLI.has(ds)?' sun':dow===6?' sat':''}" data-cday="${ds}"${CAL_HOLI.has(ds)||CAL_TERM[ds]?` title="${esc([CAL_HOLI_NM[ds], CAL_TERM[ds]].filter(Boolean).join(' · '))}"`:''}><i>${d}</i>`
      + badge(CAL_GRP, cnt(V,ds)) + CAL_CATS.map(c=>badge(c, eD.filter(x=>!isPer(x) && calCat(x)===c).length)).join('') + bars(ds, dow) + `</button>`; }
  const dv=V.filter(x=>x.d===calDay).sort((a,b)=>String(a.tm).localeCompare(String(b.tm))), de=E.filter(x=>on(x,calDay)).sort((a,b)=>(a.tm?1:0)-(b.tm?1:0) || String(a.tm||'').localeCompare(String(b.tm||'')) || String(a.d).localeCompare(String(b.d)));   // 하루 종일(기간 포함) 먼저 · 그다음 시각 순 (2026-12-02)
  const per = x => x.d2 && x.d2>x.d ? `<b class="per">${esc(opsDateLabel(x.d))} ~ ${esc(opsDateLabel(x.d2))}</b> ` : '';
  const legend = `<div class="cal-lg">${[CAL_GRP, ...CAL_CATS].map(c=>`<span><i style="background:${c[1]}"></i>${esc(c[0])}</span>`).join('')}</div>`;
  return `<div class="dcol-h"><b>캘린더</b><button type="button" class="cal-plus" id="calAddBtn" title="일정 추가" aria-label="일정 추가">+</button><button type="button" class="cal-plus cal-pop" id="calPopBtn" title="캘린더를 새 창으로 띄우기" aria-label="캘린더를 새 창으로"><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M9 2.5h4.5V7M13.5 2.5 7.5 8.5M12 9.5v3.5a.5.5 0 0 1-.5.5h-8.5a.5.5 0 0 1-.5-.5V4.5a.5.5 0 0 1 .5-.5H7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button><span class="cal-nav"><button type="button" data-cmon="-1" title="이전 달">‹</button><span>${y}년 ${m}월</span><button type="button" data-cmon="1" title="다음 달">›</button></span></div>`
    + `<div class="cal-body"><div class="cal-l"><div class="cal-g"><span class="cw">일</span><span class="cw">월</span><span class="cw">화</span><span class="cw">수</span><span class="cw">목</span><span class="cw">금</span><span class="cw">토</span>${cells}</div>`
    + legend + `</div>`
    + `<div class="cal-day cal-r"><b class="cal-dh">${esc(opsDateLabel(calDay))}${calDayNames(calDay)}</b>`
    + (dv.length||de.length ? `<ul>${dv.map(x=>`<li class="cv-i"><span class="cv-l">${calTag(CAL_GRP)} <a class="cv-org" href="group.html?open=${encodeURIComponent(x.id)}" title="이 단체예약 열기">${esc(x.org)}</a>${x.n?` ${esc(x.n)}명`:''}${x.tm?` · ${esc(x.tm)}`:''}${x.st==='가예약'?' <small>(가예약)</small>':''}</span>${x.items.length?`<div class="cv-items">${x.items.map(i=>`<span>${esc(i.t)}${i.s?`<em>담당 ${esc(i.s)}</em>`:''}</span>`).join('')}</div>`:''}</li>`).join('')}`
        + `${de.map(x=>{ const c=calCat(x); return `<li class="ce-i" style="background:${c[2]}" data-cedit="${esc(x.id)}" title="누르면 고치기 · 삭제"><span>${calTag(c)} ${per(x)}${x.tm?`<b class="ctm">${esc(x.tm)}</b> · `:''}<b class="ce-t" style="color:${c[1]}">${esc(x.title)}</b></span></li>`; }).join('')}</ul>` : '<p class="hint">이날 단체 방문 · 일정이 없습니다.</p>')
    + calWorkHTML(calDay, today, (getUser()||{}).name||'')   // 그날 근무자 한 줄 (2026-12-01 · 근무일정표) — 2026-12-02 운영팀 「캘린더에서 2열로 · 박스 가장 아래」: 오른쪽 그날 목록 칸의 맨 아래 (css/portal.css .cal-r > .cal-wk)
    + `</div></div>`;
}
function calRestore(){}   // 예전 칸 안 입력(제목 · 시간 · 끝나는 날)은 없앰 (2026-11-24) — 「+」 팝업으로
// ===== 일정 추가 · 고치기 팝업 (2026-11-24) =====
//  「캘린더」 옆 + = 추가 · 아래 일정 상자를 누르면 같은 팝업으로 고치기 + 「삭제」
//  하루 일정 = 날짜 하나 + 시간(선택 · 비우면 하루 종일) / 기간 일정 = 시작하는 날 ~ 끝나는 날 (시간 없음)
//  2026-12-03 운영팀 「캘린더에서 날짜를 누르고 + 를 누르면 그 날로 입력 · 시간은 따로 받는 단추(캘린더만의 예외) · 기본은 시간 없음」:
//   새 일정의 날짜 = 캘린더에서 고른 날(calDay) · 날짜 칸은 달력만 · 옆 「시간 입력」 → 누르면 창 안에 「시간」 줄(드롭다운 · 모달 아님 · 같은 날 운영팀 「모달 말고 드롭다운」) — 시작에서 「하루 종일」을 고르면 줄이 접히고 다시 「시간 입력」
function calDateBox(pick, errId){   // 단체 방문일과 같은 날짜 칸 (칸 안에 「날짜 (요일)」 · 누르면 달력 · 한 번 더 누르거나 숫자를 치면 직접 입력)
  const txt=pick.parentElement.querySelector('.dtxt');
  const paint=()=>{ if(txt.dataset.editing) return; const t=pick.dataset.timeok!=null && pick.value ? (pick.dataset.tval||'') : ''; txt.value=SY.dateDisp(pick.value)+(t ? '  '+t : ''); txt.classList.toggle('wide', !!t); };   // 하루 일정이면 칸 안에 시간도 (2026-12-02)
  const openPick=()=>{ try{ pick.showPicker(); }catch(_){ pick.focus(); } };
  const startEdit=blank=>{ txt.dataset.editing='1'; txt.readOnly=false; txt.value=blank?'':pick.value; txt.focus(); if(!blank) txt.select(); };
  txt.addEventListener('mousedown', e=>{ if(txt.dataset.editing) return; if(Date.now()-(+txt.dataset.pickAt||0)<20000){ e.preventDefault(); txt.dataset.pickAt=''; startEdit(false); return; } txt.dataset.pickAt=String(Date.now()); setTimeout(openPick,0); });
  txt.addEventListener('keydown', e=>{ if(!txt.dataset.editing && /^\d$/.test(e.key)) startEdit(true); else if(!txt.dataset.editing && (e.key==='Enter'||e.key===' ')){ e.preventDefault(); openPick(); } else if(txt.dataset.editing && e.key==='Enter'){ e.preventDefault(); txt.blur(); } });
  txt.addEventListener('blur', ()=>{ if(!txt.dataset.editing) return; const raw=txt.value.trim(), d=raw==='' ? '' : SY.parseDateText(raw); delete txt.dataset.editing; txt.readOnly=true;
    if(!d){ $('#'+(errId||'calErr')).textContent='날짜를 알아볼 수 없습니다. 2026-12-05 · 12/5 처럼 적어 주세요.'; paint(); return; } pick.value=d; pick.dispatchEvent(new Event('change', {bubbles:true})); });
  pick.addEventListener('input', paint); pick.addEventListener('change', paint); paint();
}
let calAddCat='행사', calEditId='';
const calPlus1 = d => { const x=new Date(d+'T00:00'); x.setDate(x.getDate()+1); return opsYmd(x); };
function calOpenAdd(row){
  let M=$('#calModal'); if(!M){ M=document.createElement('div'); M.id='calModal'; M.className='cm-modal'; document.body.appendChild(M); }
  calEditId=row ? row.id : ''; calAddCat=row ? calCat(row)[0] : '행사';   // 새 일정은 늘 「행사」부터
  const d=row ? row.d : (calDay||''), isPer=!!(row && row.d2 && row.d2>row.d), d2=isPer ? row.d2 : (d ? calPlus1(d) : ''), tm0=row && !isPer ? (row.tm||'') : '';   // 새 일정 = 고른 날 (2026-12-03 · 12-02 의 「날짜 비워 둠」은 시간 단추를 따로 두어 바꿈)
  const dbox=(id,v,x)=>`<span class="dbox"><input class="dtxt" readonly placeholder="누르면 달력" title="누르면 달력 · 한 번 더 누르면 직접 입력" inputmode="numeric"><input type="date" class="dpick" id="${id}" value="${v}"${x||''}></span>`;
  // 하루 일정만: 「시간 입력」 단추 → 누르면 그 자리에 시간 줄(드롭다운) · 시간이 있던 일정은 처음부터 줄이 펼쳐짐 (2026-12-03 운영팀 「모달 말고 드롭다운으로」)
  //  단추 모양 = 첫 화면 공통 단추 .btn-sm primary (크기 css/menu.css · 색 css/portal.css — 「추가」 · 「저장」과 같음 · 맨 .btn 은 이 화면에 색이 없어 회색 기본 단추로 보였음)
  const tmBtn=`<button type="button" class="btn-sm primary" id="calTmBtn" data-tval="${esc(tm0)}"${isPer||tm0?' hidden':''}>시간 입력</button>`;
  const tmRow=`<div class="cal-f" id="calTmRow"${isPer||!tm0?' hidden':''} data-auto="${/~/.test(tm0)?'':'1'}"><span class="cal-fl">시간</span><span class="cal-tm">${calTmSels(tm0)}</span></div>`;
  M.innerHTML = `<div class="cm-panel cal-panel" role="dialog" aria-label="${row?'일정 고치기':'일정 추가'}"><h2>${row?'일정 고치기':'일정 추가'}</h2><button type="button" class="win-x" data-cclose title="닫기 (Esc)" aria-label="닫기">×</button>`
    + `<div class="cal-f"><span class="cal-fl">구분</span><span class="cal-cats">${CAL_CATS.map(c=>`<button type="button" data-ccat="${c[0]}" style="--c:${c[1]}"${c[0]===calAddCat?' class="on"':''}>${c[0]}</button>`).join('')}</span></div>`
    + `<div class="cal-f"><span class="cal-fl">제목</span><input id="calNTitle" placeholder="예: 정기 점검 · 직원 교육 · 겨울 휴관" data-ime="ko" maxlength="60" autocomplete="off" value="${esc(row?row.title:'')}"></div>`
    + `<div class="cal-f"><span class="cal-fl">일정</span><span class="cal-kind"><button type="button" data-ckind="day"${isPer?'':' class="on"'}>하루 일정</button><button type="button" data-ckind="per"${isPer?' class="on"':''}>기간 일정</button></span></div>`
    + `<div class="cal-f"><span class="cal-fl" id="calDLabel">${isPer?'기간':'날짜'}</span><span class="cal-per">${dbox('calNFrom', d)}${tmBtn}<span class="cal-to"${isPer?'':' hidden'}>~</span><span class="cal-to"${isPer?'':' hidden'}>${dbox('calNTo', d2)}</span></span></div>` + tmRow
    + `<p class="err" id="calErr"></p><div class="cm-btns${row?"":" win-top"}">${row?'<button type="button" class="btn-sm" id="calNDel">삭제</button>':''}<span class="hint"></span><button type="button" class="btn-sm primary" id="calNSave">${row?'저장':'추가'}</button></div></div>`;
  M.hidden=false; M.querySelectorAll('.dpick').forEach(p=>calDateBox(p)); calSnap=row ? calState() : ''; setTimeout(()=>{ const t=$('#calNTitle'); t.focus(); const n=t.value.length; try{ t.setSelectionRange(n,n); }catch(_){} }, 0);
}
// 고치기 창: 처음과 달라졌으면 「저장」에 노란 점 (CLAUDE.md 헌법 여섯 · css/menu.css .dirty)
let calSnap='';
const calState = () => JSON.stringify([calAddCat, ($('#calNTitle')||{}).value, calIsPer(), ($('#calNFrom')||{}).value, calIsPer() ? ($('#calNTo')||{}).value : '', calIsPer() ? '' : (($('#calTmBtn')||{dataset:{}}).dataset.tval||'')]);
const calDirty = () => { const b=$('#calNSave'); if(b && calSnap) b.classList.toggle('dirty', calState()!==calSnap); };
document.addEventListener('input', e=>{ if(e.target.closest && e.target.closest('#calModal')) calDirty(); });
// ===== 일정 시간 줄 (2026-12-03 · 창 안 드롭다운) — 「시작 [시][분] ~ 끝 [시][분]」 24시간제 · 값은 「시간 입력」 단추의 data-tval ('10:00' · '10:00~11:00')
//  시작 「하루 종일」 = 시간 없음(줄이 접히고 다시 「시간 입력」) · 시작을 고르면 끝 = 1시간 뒤(끝을 손으로 고르면 그다음부터 그대로) · 예전 값(10:05 등)의 분은 그대로 보임
const calP2 = n => String(n).padStart(2,'0');
function calTmSels(v){ const m=String(v||'').match(/^\s*(\d{1,2}):(\d{2})\s*(?:~\s*(\d{1,2}):(\d{2}))?\s*$/), a=m ? [+m[1], +m[2]] : null, b=m && m[3]!=null ? [+m[3], +m[4]] : null;
  const hs=(k, cur, none, lab)=>`<select class="sy-sel" data-ctm="h${k}" aria-label="${lab} 시"><option value="">${none}</option>${Array.from({length:24},(_,i)=>`<option value="${i}"${cur && cur[0]===i?' selected':''}>${calP2(i)}시</option>`).join('')}</select>`;
  const ms=(k, cur, lab)=>{ const L=[0,10,20,30,40,50]; if(cur && !L.includes(cur[1])){ L.push(cur[1]); L.sort((x,y)=>x-y); }
    return `<select class="sy-sel" data-ctm="m${k}" aria-label="${lab} 분"${cur?'':' disabled'}>${L.map(x=>`<option value="${x}"${cur && cur[1]===x?' selected':''}>${calP2(x)}분</option>`).join('')}</select>`; };
  return hs(1, a, '하루 종일', '시작') + ms(1, a, '시작') + '<i>~</i>' + hs(2, b, '없음', '끝') + ms(2, b, '끝'); }
const calTmOne = k => { const h=$(`#calTmRow [data-ctm="h${k}"]`).value; return h==='' ? '' : `${calP2(+h)}:${calP2(+$(`#calTmRow [data-ctm="m${k}"]`).value)}`; };
document.addEventListener('change', e=>{ const t=e.target; if(!(t.closest && t.closest('#calTmRow'))) return; const R=$('#calTmRow'), q=k=>R.querySelector(`[data-ctm="${k}"]`), btn=$('#calTmBtn');
  if(/2$/.test(t.dataset.ctm)) R.dataset.auto=''; else {
    const a=calTmOne(1);
    if(!a){ q('h2').value=''; R.hidden=true; btn.hidden=false; }   // 하루 종일 = 시간 없음 → 줄을 접음
    else { const b=calTmOne(2); if(R.dataset.auto || !b || b<=a){ const H=+a.slice(0,2)+1, Mi=+a.slice(3), m2=q('m2'); R.dataset.auto='1';
      if(H>23) q('h2').value=''; else { if(![...m2.options].some(o=>+o.value===Mi)) m2.add(new Option(calP2(Mi)+'분', String(Mi))); q('h2').value=String(H); m2.value=String(Mi); } } } }
  q('m1').disabled = q('h1').value===''; q('h2').disabled = q('h1').value===''; q('m2').disabled = q('h2').value==='' || q('h1').value==='';
  const a=calTmOne(1), b=a ? calTmOne(2) : ''; btn.dataset.tval = a ? a+(b && b>a ? '~'+b : '') : '';
  calDirty(); });
function calCloseAdd(){ const M=$('#calModal'); if(M){ M.hidden=true; M.innerHTML=''; } calEditId=''; }
const calIsPer = () => !!document.querySelector('#calModal [data-ckind="per"].on');
document.addEventListener('change', e=>{
  if(e.target.id==='calNFrom' && e.target.value && calIsPer()){ const t=$('#calNTo'); if(t && (!t.value || t.value<=e.target.value)){ t.value=calPlus1(e.target.value); t.dispatchEvent(new Event('change')); } }   // 기간 일정: 시작하는 날을 끝나는 날 뒤로 옮기면 끝나는 날 = 다음 날
  if(e.target.closest && e.target.closest('#calModal')) calDirty();
});
document.addEventListener('keydown', e=>{ const M=$('#calModal'); if(!M || M.hidden) return;
  if(e.key==='Escape' && !document.querySelector('.tp-pop:not([hidden]),.calmodal')) calCloseAdd();
  if(e.key==='Enter' && e.target.id==='calNTitle'){ e.preventDefault(); $('#calNSave').click(); } });
document.addEventListener('click', async e=>{
  if(e.target.closest('#calAddBtn')){ calOpenAdd(null); return; }
  if(e.target.closest('#calTmBtn')){ const R=$('#calTmRow'); e.target.closest('#calTmBtn').hidden=true; R.hidden=false; R.querySelector('[data-ctm="h1"]').focus(); return; }   // 「시간 입력」 → 시간 줄 펼침
  const ed=e.target.closest('[data-cedit]'); if(ed){ const r=calRows(lastItems).find(x=>x.id===ed.dataset.cedit); if(r) calOpenAdd(r); return; }
  const M=$('#calModal'); if(!M || M.hidden) return;
  if(e.target===M || e.target.closest('[data-cclose]')){ calCloseAdd(); return; }
  const c=e.target.closest('[data-ccat]'); if(c){ calAddCat=c.dataset.ccat; M.querySelectorAll('[data-ccat]').forEach(b=>b.classList.toggle('on', b===c)); calDirty(); return; }
  const k=e.target.closest('[data-ckind]'); if(k){ const per=k.dataset.ckind==='per', f=$('#calNFrom'); M.querySelectorAll('[data-ckind]').forEach(b=>b.classList.toggle('on', b===k));
    M.querySelectorAll('.cal-to').forEach(x=>x.hidden=!per); $('#calDLabel').textContent=per?'기간':'날짜'; { const tv=!!$('#calTmBtn').dataset.tval, R=$('#calTmRow'); R.hidden=per || !tv && R.hidden; $('#calTmBtn').hidden=per || !R.hidden; }   // 기간 일정 = 시간 없음
    if(per && f.value){ const t=$('#calNTo'); if(!t.value || t.value<=f.value){ t.value=calPlus1(f.value); t.dispatchEvent(new Event('change')); } } calDirty(); return; }
  if(e.target.id==='calNDel'){ const id=calEditId, r=calRows(lastItems).find(x=>x.id===id); if(!id || !(await SY.yes(`「${r?r.title:'이 일정'}」을(를) 삭제할까요?`, '삭제'))) return;
    e.target.disabled=true; calSave(rows=>rows.filter(x=>x.id!==id), '삭제').then(()=>calCloseAdd()).catch(er=>{ e.target.disabled=false; $('#calErr').textContent='삭제하지 못했습니다: '+(er.code||er.message); }); return; }
  if(e.target.id==='calNSave'){
    const err=$('#calErr'), title=$('#calNTitle').value.trim(), per=calIsPer(), d=$('#calNFrom').value, d2=per ? $('#calNTo').value : '', tm=per ? '' : ($('#calTmBtn').dataset.tval||'').trim();
    err.textContent='';
    if(!title){ err.textContent='제목을 적어 주세요.'; $('#calNTitle').focus(); return; }
    if(!d){ err.textContent=per?'시작하는 날을 넣어 주세요.':'날짜를 넣어 주세요.'; return; }
    if(per && !d2){ err.textContent='끝나는 날을 넣어 주세요.'; return; }
    if(per && d2<=d){ err.textContent='끝나는 날이 시작하는 날보다 뒤여야 합니다 (같은 날이면 「하루 일정」).'; return; }
    const me=(getUser()||{}).name||'', now=new Date().toISOString(), id=calEditId;
    const base={cat:calAddCat, d, tm, title};
    e.target.disabled=true;
    const fn = id ? rows=>rows.map(x=>{ if(x.id!==id) return x; const y={...x, ...base, editBy:me, editAt:now}; if(per) y.d2=d2; else delete y.d2; return y; })
                  : rows=>[...rows, {id:'e'+Date.now().toString(36), ...base, ...(per ? {d2} : {}), by:me, at:now}];
    calSave(fn, `${id?'고침':'추가'} ${title}`).then(()=>{ calDay=d; calMonth=d.slice(0,7); calCloseAdd(); renderDash(); })
      .catch(er=>{ e.target.disabled=false; err.textContent=(id?'저장하지':'추가하지')+' 못했습니다: '+(er.code||er.message); });
  }
});
async function calSave(fn, what){   // 최신 일정표를 받아 fn(rows) 로 바꾸고 저장
  const j=await SY.list(); lastItems=SY.live.apply(j.items||[]);
  const it=(lastItems||[]).find(x=>x.id===CAL_ID), rows=fn(calRows(lastItems).slice()), now=new Date().toISOString(), me=(getUser()||{}).name||'';
  const item={...(it||{}), id:CAL_ID, callType:CAL_TYPE, saved:(it&&it.saved)||now, takenBy:me, owner:'', summary:`일정표 ${rows.length}건 · ${what}`.slice(0,120), history:JSON.stringify({rows, at:now, by:me})};
  delete item.date; delete item.org;
  await SY.call({action:'put', item}); SY.live.post({t:'put', item});
  const i=lastItems.findIndex(x=>x.id===CAL_ID); if(i>=0) lastItems[i]=item; else lastItems.push(item);
  renderDash();
}
document.addEventListener('click', e=>{
  const d=e.target.closest('[data-cday]'); if(d){ calDay=d.dataset.cday; renderDash(); return; }
  const mo=e.target.closest('[data-cmon]'); if(mo){ const [y,m]=calMonth.split('-').map(Number), x=new Date(y, m-1+(+mo.dataset.cmon), 1); calMonth=`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}`; renderDash(); return; }
});
document.addEventListener('sy-teamdata', ()=>renderDash());   // 팀 자료를 받으면 개인 업무 「내 팀」을 다시 (2026-12-05)
document.addEventListener('change', e=>{ if(e.target.id==='dashMem'){ dashMem=e.target.value; try{ localStorage.setItem('sy_dash_mem', dashMem==='*' ? '' : dashMem); }catch(_){} renderDash(); } });
// ▣ js/portal/04-notice-workers.js — 공지사항(게시 기간 · 보관함) · 캘린더 고른 날의 근무자
// ===== 공지사항 (2026-11-24 · 대시보드 1열 2행 · 캘린더 아래) =====
//  저장: 공유 기록(calls) 한 줄 id noticedb · 통화 구분 「공지사항」 · 수정 기록 칸 {rows:[{id, title, body, by, at, editBy, editAt, from·to(게시 기간 · 없으면 기한 없음)}]} (최신을 받아 그 위에)
//  「게시물 등록」 → 팝업(제목 · 내용) · 목록은 최근 것부터 · 누르면 내용 보기 팝업(고치기 · 삭제 · 닫기)
const NT_ID='noticedb', NT_TYPE='공지사항';
const ntRows = items => { const it=(items||[]).find(x=>x.id===NT_ID && !x.deleted); let h={}; try{ h=JSON.parse((it||{}).history||'{}')||{}; }catch(_){} return Array.isArray(h.rows) ? h.rows : []; };
const ntDay = iso => { const s=String(iso||''); return s ? opsDateLabel(opsYmd(new Date(s))) : ''; };
const ntIsNew = r => Date.now()-new Date(r.at||0).getTime() < 3*864e5;   // 3일 안에 올린 글 = 새 글
// 게시 기간 (2026-11-24): from · to 가 있으면 그 기간에만 목록에 뜸 (from 이 오늘보다 뒤 = 예약 공지) · 없으면 기한 없음
//  2026-12-14 운영팀 「메뉴가 바뀌어도 공지에 안 올라가기로 했는데 아직 올라가 있다」: 예전 식음(카페) 메뉴 화면이 저절로 올린 글(cafeYm 이 있는 줄 — 「○월 식음 · 카페 메뉴」 · 2026-12-12 부터는 새로 안 생김)은 게시 기간이 남아 있어도 '지남' 으로 봄 → 공지 칸에 안 보임 · 줄은 그대로(아카이브에 「지남」으로) · 사람이 쓴 글에는 cafeYm 이 없음
const ntState = (r, today) => r.cafeYm ? 'past' : !r.to ? (r.from && r.from>today ? 'sched' : 'on') : r.from && r.from>today ? 'sched' : r.to<today ? 'past' : 'on';
const ntPer = r => r.to ? `${opsDateLabel(r.from||'')} ~ ${opsDateLabel(r.to)}` : '기한 없음';
// 2026-11-30 (운영팀 요청): 칸에는 지금 게시 중인 것만 · 목록 아래 「예약 · 지난 공지 보기」 접기 버튼을 없애고 「게시물 등록」 옆 「아카이브」 → 창에서 등록된 게시물 전부(게시 중 · 지남 · 예약)
const ntSorted = () => ntRows(lastItems).slice().sort((a,b)=>String(b.at).localeCompare(String(a.at)));
const NT_ST = {on:'게시 중', past:'지남', sched:'예약'};
function noticeHTML(){
  const today=opsToday(), A=ntSorted(), L=A.filter(r=>ntState(r,today)==='on');
  const li = r => `<li><button type="button" class="nt-i" data-nt="${esc(r.id)}"><span class="nt-t">${esc(r.title)}</span><small>${esc(r.by||'')} · ${esc(ntDay(r.at))}${r.to?` · 게시 ${esc(ntPer(r))}`:''}</small></button></li>`;
  return `<div class="dcol-h"><b>공지사항</b><button type="button" class="cm-btn" id="ntAddBtn" title="공지사항 게시물 등록">게시물 등록</button><button type="button" class="cm-btn white" id="ntArcBtn" title="지금까지 등록된 게시물 모두 보기">아카이브</button></div>`
    + (L.length ? `<ul class="dlist nt-list">${L.map(li).join('')}</ul>`
      : `<p class="hint dempty">${A.length ? '지금 게시 중인 공지사항이 없습니다.' : '공지사항이 없습니다. 「게시물 등록」으로 올리세요.'}</p>`);
}
// 아카이브 창: 등록된 게시물 전부 · 최근 것이 위 · 제목으로 찾기 · 줄을 누르면 내용 보기 창(고치기 · 삭제는 거기서)
let ntArcQ='';
function ntArcList(){
  const today=opsToday(), q=ntArcQ.trim().toLowerCase(), A=ntSorted().filter(r=>!q || String(r.title||'').toLowerCase().includes(q));
  return A.length ? A.map(r=>{ const s=ntState(r,today);
      return `<li><button type="button" class="nt-i" data-nt="${esc(r.id)}"><span class="nt-t"><span class="nt-st ${s}">${NT_ST[s]}</span> ${esc(r.title)}</span><small>${esc(r.by||'')} · 등록 ${esc(ntDay(r.at))} · 게시 ${esc(ntPer(r))}</small></button></li>`; }).join('')
    : `<li class="hint nt-none">${q ? '찾는 게시물이 없습니다.' : '등록된 게시물이 없습니다.'}</li>`;
}
function ntArcOpen(){ let M=$('#ntArc'); if(!M){ M=document.createElement('div'); M.id='ntArc'; M.className='cm-modal'; document.body.appendChild(M); } ntArcQ='';
  M.innerHTML = `<div class="cm-panel nt-panel nt-arc" role="dialog" aria-modal="true" aria-label="공지사항 아카이브"><h2>아카이브</h2><button type="button" class="win-x" data-ntarcx title="닫기 (Esc)" aria-label="닫기">×</button>`
    + `<input type="search" id="ntArcQ" class="nt-arcq" placeholder="제목 찾기" autocomplete="off" data-ime="ko"><ul class="nt-list nt-arclist" id="ntArcList">${ntArcList()}</ul></div>`;
  M.hidden=false; setTimeout(()=>{ const i=$('#ntArcQ'); if(i) i.focus(); }, 0); }
function ntArcClose(){ const M=$('#ntArc'); if(M){ M.hidden=true; M.innerHTML=''; } }
function ntArcPaint(){ const U=$('#ntArcList'); if(U){ const y=U.scrollTop; U.innerHTML=ntArcList(); U.scrollTop=y; } }   // 등록 · 고침 · 삭제 · 다른 화면의 저장 뒤 (찾기 칸 · 스크롤 자리는 그대로)
document.addEventListener('input', e=>{ if(e.target.id==='ntArcQ'){ ntArcQ=e.target.value; ntArcPaint(); } });
document.addEventListener('click', e=>{ const M=$('#ntArc'); if(e.target.closest('#ntArcBtn')){ ntArcOpen(); return; } if(M && !M.hidden && (e.target===M || e.target.closest('[data-ntarcx]'))) ntArcClose(); });
async function ntSave(fn, what){   // 최신 공지사항을 받아 fn(rows) 로 바꾸고 저장
  const j=await SY.list(); lastItems=SY.live.apply(j.items||[]);
  const it=(lastItems||[]).find(x=>x.id===NT_ID), rows=fn(ntRows(lastItems).slice()), now=new Date().toISOString(), me=(getUser()||{}).name||'';
  const item={...(it||{}), id:NT_ID, callType:NT_TYPE, saved:(it&&it.saved)||now, takenBy:me, owner:'', summary:`공지사항 ${rows.length}건 · ${what}`.slice(0,120), history:JSON.stringify({rows, at:now, by:me})};
  delete item.date; delete item.org;
  await SY.call({action:'put', item}); SY.live.post({t:'put', item});
  const i=lastItems.findIndex(x=>x.id===NT_ID); if(i>=0) lastItems[i]=item; else lastItems.push(item);
  renderDash();
}
let ntEditId='';
function ntModal(){ let M=$('#ntModal'); if(!M){ M=document.createElement('div'); M.id='ntModal'; M.className='cm-modal'; } document.body.appendChild(M); return M; }   // 늘 맨 뒤에 붙임 → 아카이브 창 위에 뜸
function ntClose(){ const M=$('#ntModal'); if(M){ M.hidden=true; M.innerHTML=''; } ntEditId=''; }
function ntOpenForm(row){
  const M=ntModal(); ntEditId=row ? row.id : '';
  M.innerHTML = `<div class="cm-panel nt-panel" role="dialog" aria-label="${row?'게시물 고치기':'게시물 등록'}"><h2>${row?'게시물 고치기':'게시물 등록'}</h2><button type="button" class="win-x" data-ntclose title="닫기 (Esc)" aria-label="닫기">×</button>`
    + `<input id="ntTitle" class="nt-in" placeholder="제목" data-ime="ko" maxlength="80" autocomplete="off" value="${esc(row?row.title:'')}">`
    + `<textarea id="ntBody" class="nt-ta" placeholder="내용" data-ime="ko">${esc(row?row.body||'':'')}</textarea>`
    + ntPerHTML(row)
    + `<p class="err" id="ntErr"></p><div class="cm-btns win-top"><span class="hint"></span><button type="button" class="btn-sm primary" id="ntSaveBtn">${row?'저장':'등록'}</button></div></div>`;
  M.hidden=false; M.querySelectorAll('.dpick').forEach(p=>calDateBox(p, 'ntErr')); setTimeout(()=>$('#ntTitle').focus(), 0);
}
// 게시 기간 칸: 「기한 없음」 / 「기한 있음」(시작하는 날 기본 오늘 ~ 끝나는 날 기본 일주일 뒤 · 시작을 뒤로 하면 예약 공지)
function ntPerHTML(row){
  const today=opsToday(), has=!!(row && row.to), x=new Date(today+'T00:00'); x.setDate(x.getDate()+7);
  const from=has ? (row.from||today) : today, to=has ? row.to : opsYmd(x);
  const dbox=(id,v)=>`<span class="dbox"><input class="dtxt" readonly placeholder="누르면 달력" title="누르면 달력 · 한 번 더 누르면 직접 입력" inputmode="numeric"><input type="date" class="dpick" id="${id}" value="${v}"></span>`;
  return `<div class="cal-f nt-perrow"><span class="cal-fl">게시</span><span class="cal-kind"><button type="button" data-ntper="0"${has?'':' class="on"'}>기한 없음</button><button type="button" data-ntper="1"${has?' class="on"':''}>기한 있음</button></span></div>`
    + `<div class="cal-f nt-perdates"${has?'':' hidden'}><span class="cal-fl">기간</span><span class="cal-per">${dbox('ntFrom', from)}<span>~</span>${dbox('ntTo', to)}</span></div>`
}
function ntOpenView(r){
  const M=ntModal(); ntEditId=r.id;
  M.innerHTML = `<div class="cm-panel nt-panel" role="dialog" aria-label="공지사항"><h2>${esc(r.title)}</h2><button type="button" class="win-x" data-ntclose title="닫기 (Esc)" aria-label="닫기">×</button>`
    + `<p class="nt-meta">${esc(r.by||'')} · ${esc(ntDay(r.at))}${r.editAt?` · 고침 ${esc(r.editBy||'')} ${esc(ntDay(r.editAt))}`:''} · 게시 ${esc(ntPer(r))}${ntState(r,opsToday())==='sched'?' (예약)':ntState(r,opsToday())==='past'?' (지남)':''}</p>`
    + `<div class="nt-body">${esc(r.body||'').replace(/\n/g,'<br>')||'<span class="hint">(내용 없음)</span>'}</div>`
    + `<p class="err" id="ntErr"></p><div class="cm-btns"><button type="button" class="btn-sm" id="ntDelBtn">삭제</button><span class="hint"></span>${ntGo(r)}<button type="button" class="btn-sm primary" id="ntEditBtn">고치기</button></div></div>`;
  M.hidden=false;
}
// 그 곳으로 가는 ↗ (2026-12-11): 다른 화면이 저절로 올린 글(카페 메뉴가 바뀜 — js/cafe.js)은 link {href, label} 를 가짐 → 그 화면으로 · 우리 화면 주소(파일 이름.html?…)만 받음 · 사람이 쓴 글에는 없음
//  link.go 가 있는 글(「○월 카페 메뉴」)은 첫 화면 공지 목록에서 누르면 창 없이 바로 그 화면으로 — 내용 보기 · 고치기 · 삭제는 「아카이브」에서 (2026-12-11 운영팀 「공지를 누르면 카페 메뉴로 이동」)
const ntHref = r => { const L=r && r.link, h=L && String(L.href||''); return h && /^[a-z]+\.html(\?[\w=&%.-]*)?$/.test(h) && !devOff(h) ? h : ''; };
const ntGo = r => { const h=ntHref(r); return h ? SY.openIcon('', {href:h, label:String(r.link.label||'열기')}) : ''; };
document.addEventListener('keydown', e=>{ if(e.key!=='Escape') return; const M=$('#ntModal'), A=$('#ntArc'); if(M && !M.hidden) ntClose(); else if(A && !A.hidden) ntArcClose(); });   // 위에 뜬 창부터
document.addEventListener('click', async e=>{
  if(e.target.closest('#ntAddBtn')){ ntOpenForm(null); return; }
  const pk=e.target.closest('[data-ntper]'); if(pk){ const has=pk.dataset.ntper==='1', M=$('#ntModal'); M.querySelectorAll('[data-ntper]').forEach(b=>b.classList.toggle('on', b===pk)); M.querySelector('.nt-perdates').hidden=!has; return; }
  const v=e.target.closest('[data-nt]'); if(v){ const r=ntRows(lastItems).find(x=>x.id===v.dataset.nt); if(r){ const h=!v.closest('#ntArc') && r.link && r.link.go && ntHref(r); if(h){ location.href=h; return; } ntOpenView(r); } return; }
  const M=$('#ntModal'); if(!M || M.hidden) return;
  if(e.target===M || e.target.closest('[data-ntclose]')){ ntClose(); return; }
  if(e.target.id==='ntEditBtn'){ const r=ntRows(lastItems).find(x=>x.id===ntEditId); if(r) ntOpenForm(r); return; }
  if(e.target.id==='ntDelBtn'){ const id=ntEditId, r=ntRows(lastItems).find(x=>x.id===id); if(!id || !(await SY.yes(`「${r?r.title:'이 게시물'}」을(를) 삭제할까요?`, '삭제'))) return;
    e.target.disabled=true; ntSave(rows=>rows.filter(x=>x.id!==id), '삭제').then(ntClose).catch(er=>{ e.target.disabled=false; $('#ntErr').textContent='삭제하지 못했습니다: '+(er.code||er.message); }); return; }
  if(e.target.id==='ntSaveBtn'){
    const err=$('#ntErr'), title=$('#ntTitle').value.trim(), body=$('#ntBody').value.replace(/\s+$/,''), me=(getUser()||{}).name||'', now=new Date().toISOString(), id=ntEditId;
    err.textContent=''; if(!title){ err.textContent='제목을 적어 주세요.'; $('#ntTitle').focus(); return; }
    const has=!!M.querySelector('[data-ntper="1"].on'), from=has ? $('#ntFrom').value : '', to=has ? $('#ntTo').value : '';
    if(has && (!from || !to)){ err.textContent='게시 기간의 시작하는 날과 끝나는 날을 넣어 주세요.'; return; }
    if(has && to<from){ err.textContent='끝나는 날이 시작하는 날보다 앞입니다.'; return; }
    e.target.disabled=true;
    const per = x => { const y={...x}; if(has){ y.from=from; y.to=to; } else { delete y.from; delete y.to; } return y; };
    const fn = id ? rows=>rows.map(x=>x.id===id ? per({...x, title, body, editBy:me, editAt:now}) : x) : rows=>[...rows, per({id:'n'+Date.now().toString(36), title, body, by:me, at:now})];
    ntSave(fn, `${id?'고침':'등록'} ${title}`).then(ntClose).catch(er=>{ e.target.disabled=false; err.textContent=(id?'저장하지':'등록하지')+' 못했습니다: '+(er.code||er.message); });
  }
});
// ===== 캘린더 고른 날의 근무자 (2026-12-01 운영팀 「근무 캘린더니까 우리 캘린더 아래에도 작게 · 회색 박스로 근무자 · 그러면 공지사항은 원래 자리에」) =====
//  캘린더 오른쪽(휴대폰은 아래) 그날 일정 목록 밑의 회색 상자: 근무일정표(work.html · 달 줄 workYYYYMM · 구분 이름은 workcfg)의 그날 구분별 근무자 · 내 이름 강조 · 근무표가 없는 달이면 안 보임
//  오늘이면 이름을 누르면 그 사람의 근태 창(js/att.js — 출근 · 퇴근 시각 · 누구의 것이든 고침 · 말풍선에 출근 → 퇴근)
//  예전(같은 날 오전)에는 공지사항 자리에 「오늘 · 내일 근무자」 · 「오늘 근태」 칸을 두었다가 이것으로 옮김 · 배포 사이트에서는 근무일정표를 가리는 동안 안 보임
//  2026-12-12 운영팀 「팀을 선택하면 그 팀이 보여질 수 있도록 · 캘린더 위 행사를 보는 것도 매우 중요하니 최대 3줄 · 구분별로 누가 어디에 있는지 — 해설(김수정) 사무실(김선영, 문현빈, 사공유빈)」:
//   팀 고르기(그 달 근무표가 있는 팀 · 처음 = 내 팀의 근무표, 없으면 첫 근무표 · 다시 열면 처음으로) · 고른 팀의 그날 근무자를 구분마다 「구분(이름, 이름)」 · 나도 넣음(굵게) · 하루 휴가인 사람은 빼고 뒤에 「휴가」
//   글은 세 줄까지만 보이고 넘치면 … — 마우스를 올리면 말풍선에 전부 · 2026-12-02 의 「이름만 · 나를 제외 · 한 줄」을 바꿈
let calWkTeam=null;   // null = 아직 고르지 않음 · 팀 id · '' = 팀 없음(예전 근무표)
function calWorkHTML(d, today, me){ if(devOff('work.html')) return ''; const cfg=histOf('workcfg'), TH=histOf(OPS_TEAM_ID), R=opsWorkRows(lastItems, String(d).slice(0,7));   // 그 달 근무표 줄 모두 (팀마다 · 2026-12-03)
  const LV=(typeof opsLeaves==='function' ? opsLeaves(lastItems) : []).filter(x=>x.d1<=d && d<=x.d2);   // 그날 휴가 신청 (2026-12-02 밤 운영팀 「연차 · 반차 신청한 게 · 캘린더에도」 · js/opslib.js)
  if(!R.length && !LV.length) return '';
  const mine=SY_TEAM.of(TH, me||''), row = R.find(r=>r.team===calWkTeam) || R.find(r=>mine.includes(r.team)) || R[0] || null, tid=row ? row.team : '';
  const off=new Set(LV.filter(x=>!OPS_LV_HALF.includes(x.kind)).map(x=>x.name));
  const inTeam = n => !row || R.length<2 || (tid ? SY_TEAM.of(TH, n).includes(tid) : !SY_TEAM.of(TH, n).some(t=>R.some(r=>r.team===t)));   // 휴가도 고른 팀 사람만 (근무표가 하나뿐이면 모두)
  const lv=LV.filter(x=>inTeam(x.name));
  const show = s => opsWorkShow(cfg, s), nm = s => `<span class="cwk-n${me && s===me ? ' me' : ''}">${esc(show(s))}</span>`;
  const G=(row ? opsWorkDay(row.W, cfg, d) : []).map(x=>({pos:String((x.pos && x.pos.name)||''), list:[...new Set(x.list.map(p=>p.s))].filter(s=>!off.has(s))})).filter(x=>x.list.length);
  const tip=[...G.map(x=>`${x.pos}(${x.list.map(show).join(', ')})`), ...(lv.length ? ['휴가 '+lv.map(x=>`${show(x.name)} ${x.kind}`).join(', ')] : [])].join('\n');
  const sel = R.length>1 ? `<select class="sy-sel in-head cwk-t" id="calWkTeam" aria-label="근무를 볼 팀">${R.map(r=>`<option value="${esc(r.team)}"${r.team===tid ? ' selected' : ''}>${esc(r.team ? (opsTeamName(TH, r.team)||'팀') : '팀 없음')}</option>`).join('')}</select>` : '';
  return `<div class="cal-wk"><a class="cwk-l" href="work.html?ym=${esc(String(d).slice(0,7))}" title="근무일정표 열기">근무</a>${sel}`
    + `<span class="cwk-w"${tip ? ` title="${esc(tip)}"` : ''}>${G.length ? G.map(x=>`<span class="cwk-g"><b>${esc(x.pos)}</b>(${x.list.map(nm).join(', ')})</span>`).join(' ') : '<span class="cwk-e">-</span>'}`
    + (lv.length ? ` <span class="cwk-lv">휴가 ${lv.map(x=>`${nm(x.name)}<small>${esc(x.kind)}</small>`).join(', ')}</span>` : '') + `</span></div>`; }
document.addEventListener('change', e=>{ const s=e.target.closest && e.target.closest('#calWkTeam'); if(!s) return; calWkTeam=s.value; renderDash(); });
document.addEventListener('sy-att', ()=>dashSoon(300));
function renderDash(){ if(!dashData) return; paintRange();
  // 2026-11-24 배치: 4열 · 2행 — ① 1행 캘린더(단체 방문 + 일정표) · 2행 공지사항 ② 개인고객 전화 ③ 단체고객 전화 (두 행 통째로) ④ 1행 개인 업무(멤버 고르기 · 기본 전체) · 2행 공통 업무(담당 없는 과업)
  const today=opsToday(), tm=new Date(today+'T00:00'); tm.setDate(tm.getDate()+1); const tomorrow=opsYmd(tm), me=(getUser()||{}).name||'';
  // 검색 칸(#dashQ)은 2026-12-17 운영팀 「검색창 삭제」로 없앰 — 모든 줄을 그대로 보임
  const all = dashRoute(dashData.recs, dashData.names), gx = r => !!(r.ex && r.kind==='단체'), mine = all.filter(r=>(r.owner || gx(r)) && !(r.src==='quote' && !cmOn('quote'))), noown = all.filter(r=>!r.owner && !gx(r) && r.src!=='quote' && cmOn('noowner'));   // gx = 영업 담당이 멤버관리에서 없어진 단체 예약 → 공통 업무가 아니라 「단체 고객 응대」 칸에 「담당 없음」으로 (2026-12-11 저녁 운영팀 · 그 예약을 열면 담당을 물음 js/group/15-lock-popups.js ownAsk)
  // 공통 업무 (2026-11-28 운영팀 요청 「생성된 날부터 없앨 때까지 계속 · 앞에 체크 칸 · 마감 대신 생성일」): 알림 줄(견적 요청 · 재고조사 · 프로모션 · 여행사 집계 · 분실물 신고 · 예약 현황 직접 추가 · 직접 만든 공통 업무)은
  //  위 마감 기간 버튼과 상관없이 늘 보임 · 생성일이 최근인 것이 위(2026-12-04 바꿈 · 예전엔 오래된 것이 위) · 체크 → 확인 창 → 없앰 표시(공통 업무 설정 줄 done[알림 id][열쇠] = {at, by, what, made} · js/commonmgr.js cmxAsk) · 「관리」 창에서 되살림.
  //  「담당 없는 예약 과업」(noown)만 예전처럼 마감일 · 마감 기간 버튼을 따름 (예약에 딸린 진짜 과업이라 체크로 없애지 않음 — 그 예약에서 끝내거나 담당을 정하면 빠짐)
  const RS = cmRule('stock'), st = cmOn('stock') && !devOff('stock.html') ? stockDue(today) : '';
  const alertsAll = [...all.filter(r=>!r.owner && r.src==='quote' && cmOn('quote')).map(r=>r.cm ? r : {...r, cm:'quote', cmKeys:[r.name], made:(r.tasks[0]||{}).due||today}),
      ...(st ? [{cm:'stock', cmKeys:[st], made:st, name:RS.title||'정기 재고조사', q:(RS.title||'')+' 정기 재고조사', href:'stock.html', tasks:[{title:RS.text||'붕정 · 차방을 세어 재고관리에 기록'}]}] : []),
      ...commonExtra(today)];
  const alerts = alertsAll.filter(r=>!r.own && !r.ended && !(r.cmKeys||[]).every(k=>cmGone(r.cm, k))).sort((a,b)=>String(b.made).localeCompare(String(a.made)) || String(b.at||'').localeCompare(String(a.at||'')) || a.name.localeCompare(b.name, 'ko'));
  //  2026-12-04 운영팀 「공통업무에서는 등록된 순으로 내림차순 · 그래야 오늘 접수된 것을 확인」: 생성일(made)이 최근인 것이 맨 위 (예전엔 오래된 것이 위) · 같은 날이면 접수 시각(at — 견적 요청 · 분실물 · 사고 · 취소 요청 · 직접 추가 · 사번 입력) 최근 순 · 시각이 없는 줄은 그날 맨 아래
  //  담당 없는 예약 과업(noown · 생성일이 없고 마감일을 따름)은 이 목록 아래 (아래 commonBox)
  // 담당자 고르기 (2026-11-30 운영팀 요청 「공통 업무에 담당자 배정 → 개인 업무로」): 멤버를 고르면 마감을 정하는 창 → 그 사람의 개인 업무 줄을 만들고 공통 업무에는 배정 표시 (js/commonmgr.js cmwAsk).
  //  고객 견적 요청은 두지 않음 (견적서 담당 지정이 따로 있고 · 요청이 처리됐는지를 나의 할일 쪽에서 알 수 없음) · 담당 없는 예약 과업(noown)은 그 예약에서 담당을 정함
  const memNames = (dashData.names||[]).slice().sort((a,b)=>a.localeCompare(b,'ko'));
  // 알림마다 담당이 정해져 있으면(「관리」 · 기업 프로모션은 그 줄의 담당자) 그 사람의 개인 업무로 저절로 배정 (2026-11-30 · js/commonmgr.js cmAuto) — 목록을 받은 뒤에만 · 배정되기 전 잠깐은 여기 보임
  if(lastItems && memNames.length && typeof cmAuto==='function') cmAuto(alerts, memNames);
  if(lastItems && memNames.length && typeof pnCarry==='function') pnCarry(alertsAll.filter(r=>r.mv));   // 새 사유원 기사: 지난번 과업을 받은 사람에게 이어서 (2026-12-19 · js/commonmgr.js)
  // 개인고객 전화 · 개인 업무 줄의 담당자 바꾸기 (2026-11-30 · 팀장이 다른 사람에게 넘김 · js/commonmgr.js dwAsk) — 단체고객은 없음
  //  2026-11-30 더함: 개인고객 과업에 과업 담당(who)이 있어 따로 나온 줄(recOwn false)도 고름 → 그 줄의 과업들(data-tids)의 담당만 바꿈 (통화 담당은 그대로)
  //  2026-11-30 여러 명: 체크 목록(js/common.js SY.whoBtn · 한 명 이상) — 개인 업무 = 그 업무의 담당들(d.owners) · 개인고객 = 그 줄 사람 → 고른 사람들 (js/commonmgr.js dwSave)
  const dWho = r => { const sel = r.ex ? [] : (r.owners||[r.owner]), cur = r.ex || sel, tids = r.kind==='개인' ? (r.tasks||[]).map(t=>t.id) : null;
    return SY.whoBtn({sel, names:memNames, need:1, def:'담당 없음', cls:'cmx-who dwho'+(me && sel.includes(me) ? ' me' : ''), title: r.ex ? '담당자 정하기 (전 담당 '+r.ex.join(', ')+')' : '담당자 변경 · '+SY.names(sel).join(', '),
      attrs:`data-dreown="${esc(r.kind)}" data-rid="${esc(r.rid)}" data-name="${esc(r.name)}" data-cur="${esc(JSON.stringify(SY.names(cur)))}"${r.recOwn===false ? '' : ' data-recown="1"'}${tids ? ` data-tids="${esc(JSON.stringify(tids))}"` : ''} aria-label="${esc(r.name)} 담당자"`}); };
  // 바꿀 수 없는 줄의 담당 (2026-11-30 · 운영팀 「변경이 되는 거랑 비슷한 느낌으로 통일성 있게」): 고르기 칸과 같은 자리 · 같은 모양(화살표만 없음)
  const dWhoRO = (name, title) => `<span class="cmx-who dwho dwho-ro${me && name===me ? ' me' : ''}" title="${esc(title)}">${esc(name||'담당 없음')}</span>`;
  const cmWho = (r, t) => r.cm==='quote' ? dWhoRO((lastReq.owners||[]).join(', '), '견적서 담당 (견적서 화면에서 정함)') : r.daily ? dWhoRO(r.daily.join(', '), '담당 (그 화면 「알림 관리」에서 정함)') : !memNames.length ? '' : SY.whoBtn({sel:[], names:memNames, def:'담당 없음', cls:'cmx-who', title:'담당자 배정 (여러 명 가능)',
      attrs:`data-cmwho="${esc(r.cm)}" data-keys="${esc(JSON.stringify(r.cmKeys))}" data-name="${esc(r.name)}" data-made="${esc(r.made)}" data-text="${esc(t||'')}" data-href="${esc(r.href||'')}" aria-label="${esc(r.name)} 담당자"`});   // 2026-11-30 여러 명
  //  고객 요청 사안(who = reqWho)은 두 줄: [이름표] 제목 · 이름 / 생성일 — 가운데 할 일 줄은 없음 (2026-12-23 운영팀 「중간 행은 고객 요청 사안에서 아예 지우기 · 모든 고객 요청 사안에 다 적용」 · 할 일 글은 배정할 때 data-text 로 그대로)
  const cmLi = (r, who) => { if(typeof who!=='function') who=cmWho; const A=r.href ? `a href="${esc(r.href)}"` : 'div class="dnolink"', t=(r.tasks[0]||{}).title, end=r.end ? `만료일 ${SY.dateDisp(r.end)}` : '';
    return `<li class="drec cmx"><label class="cmx-ck" title="체크하면 없앨지 묻습니다"><input type="checkbox" data-cmx="${esc(r.cm)}"${who===reqWho ? ' data-req="1"' : ''} data-keys="${esc(JSON.stringify(r.cmKeys))}" data-name="${esc(r.name)}" data-made="${esc(r.made)}" aria-label="${esc(r.name)} 없애기"></label>`
      + `<${A}><span class="dr-h">${pwSrcTag(r.cm)}<b>${esc(pwName(r.cm, r.name))}</b></span>${t && who!==reqWho ? `<span class="dr-t">${esc(t)}</span>` : ''}<span class="dr-t cmx-made">생성일 ${esc(SY.dateDisp(r.made))}${end ? ` · ${esc(end)}` : ''}${r.more ? (M => M.txt ? ` · <span title="${esc(M.tip)}">${esc(M.txt)}</span>` : '')(opsMiss(r.cmKeys)) : ''}</span></${r.href?'a':'div'}>${who(r, t||end)}</li>`; };   // 배정하면 만료일이 그 개인 업무의 메모로
  //  고객 요청 사안의 담당 (2026-12-18): 모든 줄에서 고름 · 지금 담당 = 배정한 개인 업무의 담당(없으면 견적서 담당) · 바꾸면 그 개인 업무의 담당을 바꿈 · 모두 빼면 배정을 되돌림 (js/portal/06-team-work.js data-reqwho)
  //  담당이 다른 기록에 있는 종류(SY_REQ.via — 단체예약 신청 = 그 예약의 영업 담당 한 명)는 그 값을 읽고 그 고르기 방식(한 명 · 볼 수 있는 팀)으로 · 그 밖은 모두 여러 명 (2026-12-18 저녁 · 줄 종류마다 따로 두지 않음)
  const reqWho = (r, t) => { const V=SY_REQ.via(r.cm), cur = SY_REQ.owners(lastItems, r.cm, r.cmKeys, r.qown ? (lastReq.owners||[]).join(', ') : r.rowOwn||'');   // 담당 = 그 요청의 개인 업무 → 없으면 요청 쪽 값(견적서 담당 · 취소 요청 화면의 담당자) · js/common/15-req-owner.js
    const lab = (V && V.what) || '담당자';
    return !memNames.length ? dWhoRO(cur.join(', '), lab) : SY.whoBtn({def:'담당 없음', ...((V && V.opts)||{}), sel:cur, names:memNames, cls:'cmx-who dwho'+(me && cur.includes(me) ? ' me' : ''), title: cur.length ? lab+' 변경 · '+cur.join(', ') : V ? lab+' 정하기' : '담당자 배정 (여러 명 가능)',
      attrs:`data-reqwho="${esc(r.cm)}" data-keys="${esc(JSON.stringify(r.cmKeys))}" data-name="${esc(r.name)}" data-made="${esc(r.made)}" data-text="${esc(t||'')}" data-href="${esc(r.href||'')}" data-task="${esc(r.asg ? r.asg.it.id : '')}" data-cur="${esc(JSON.stringify(cur))}" aria-label="${esc(r.name)} 담당자"`}); };
  const dl = d => d<today ? `<span class="late">지남 ${esc(opsDateLabel(d))}</span>` : d===today ? '오늘' : d===tomorrow ? '내일' : esc(opsDateLabel(d));
  const first = r => r.due.reduce((m,t)=>{ const k=(t.due||'9999')+' '+(t.time||'99:99'); return k<m?k:m; }, '9999');   // 같은 날이면 알림 시각 순 (2026-12-01)
  // 마감 기간 (2026-11-24 · 위 왼쪽 버튼 · 「내일 마감도 보기」 대신): 오늘 · 내일 · 이번주 · 이번달 = 그날까지(지난 것 포함) · 기간설정 = 고른 시작일 ~ 끝날
  const [rFrom, rTo] = dashRangeDates(today), rLabel = DASH_RANGES.find(x=>x[0]===dashRange.k)?.[1] || '오늘까지';
  const list = src => ({ L:src.map(r=>({...r, due:r.tasks.filter(t=>(!rFrom || t.due>=rFrom) && t.due<=rTo)})).filter(r=>r.due.length).sort((a,b)=>first(a).localeCompare(first(b)) || a.name.localeCompare(b.name)) });
  // 구분 이름표 (2026-12-04 운영팀 「공통업무와 개인 업무의 경우 구분도 앞에」 · 모양 = 알림 모아보기 · SY_AUTO.tag): 개인 업무 = 그 업무의 나의 할일 구분(없으면 비움) · 담당 없는 예약 과업 = 단체예약 · 개인예약 · 공통 업무 알림 = 그 알림의 구분
  const catTag = r => r.kind==='단체' ? SY_AUTO.tag('단체예약') : r.kind==='개인' ? SY_AUTO.tag('개인예약') : r.list==='운영' ? pwSrcTag('', '개인 업무') : SY_AUTO.listTag(r.list);   // 운영 구분 개인 업무(전 담당이 없어져 공통 업무로 온 것)는 「개인 업무」 (2026-12-23)
  const items = (L, showOwner, who, cat) => L.map(r=>{ const late=r.due.some(t=>t.due<today), sw=(who || (r.ex && r.kind!=='단체')) && r.rid && !r.cm && memNames.length, ro=!sw && showOwner;   // 전 담당이 없어져 공통 업무로 온 개인고객 과업 · 개인 업무(r.ex)는 여기서 새 담당을 고름 (2026-12-11 · 단체는 그 예약에서)   // sw = 담당자 고르기 (위 dWho) · ro = 바꿀 수 없는 줄의 같은 모양 담당 (dWhoRO)
    const D=r.due.slice().sort((a,b)=>a.due.localeCompare(b.due)), A=r.href ? `a href="${r.href}"` : 'div class="dnolink"';
    return `<li class="drec${late?' late':''}${r.cm?' cm':''}${sw||ro?' dw':''}"><${A}><span class="dr-h">${cat ? catTag(r) : ''}${(r.tags||[]).map(s=>`<span class="dr-tag">${esc(s)}</span>`).join('')}<b>${esc(r.name)}</b></span>`   // 내 이름 칸만 초록 (2026-11-25) · 개인고객 구분 · 채널 이름표 (2026-11-30)
      + D.map(t=>`<span class="dr-t">${dl(t.due)} · ${esc(t.title)}</span>`).join('') + (r.ex ? `<span class="dr-t dr-ex">전 담당 ${esc(r.ex.join(', '))}</span>` : '') + `</${r.href?'a':'div'}>`
      + (sw ? dWho(r) : ro ? dWhoRO((r.owners||[]).length>1 ? `${r.owners[0]} 외 ${r.owners.length-1}` : r.owner, r.kind==='단체' ? (r.ex ? '담당 없음 · 전 담당 '+r.ex.join(', ')+' (예약을 열면 담당을 정합니다)' : '영업 담당 (단체 예약은 그 예약에서)') : '담당') : '')
      + (r.cm ? `<button type="button" class="cm-done" data-cmdone="${esc(r.cm)}" data-day="${esc(r.cmKey||D[0].due)}" title="${r.cmKey ? '확인했으면 누릅니다 (공통 업무에서 빠짐)' : esc(opsDateLabel(D[0].due))+' 것을 끝냄'}">${esc(r.cmBtn||'완료')}</button>` : '') + `</li>`; }).join('');
  const box = (kind, title, src, extraHead, opt={}) => { const {L}=list(src), pre=opt.pre||'', n=L.length+(opt.preN||0);
    return `<div class="dcol${opt.cls?' '+opt.cls:''}"><div class="dcol-h"><b>${title}</b><span class="dn">${n}</span>${extraHead||''}</div>`
      + (n ? `<ul class="dlist">${pre}${items(L, opt.owner!==false, opt.who, opt.cat)}</ul>` : `<p class="hint dempty">${esc(rLabel)} 기준 할 것이 없습니다.</p>`) + `</div>`; };
  // ③ 고객 요청 사안 (2026-12-18 운영팀 「개인업무가 있는 칸은 고객 요청 사안 보드로 · 공통업무의 과업 형태랑 동일하게」): 고객이 넣은 요청(PW_REQ_CM — 고객 견적서 · 거래명세서 요청 · 분실물 신고)은
  //  공통 업무에서 빼 이 칸에 · 모양 · 체크 · 담당 배정은 공통 업무 줄(cmLi) 그대로 · 견적서 담당이 정해져 담당의 개인 업무로 간 견적 요청도 처리 전이면 여기 그대로(담당 = 견적서 담당 · 바꿀 수 없음)
  //  예전 「개인 업무」 칸(멤버 고르기로 나열)은 「공통 업무」 제목 옆 「개인업무」 단추(팀장 · 관리자만 · js/portal/06-team-work.js)로 옮김
  //  2026-12-18 운영팀 「모든 사안에 담당 지정 · 담당이 있어도 고객 요청 사안에 계속」: 담당을 정해(그 사람의 개인 업무로 가도) 이 칸에 남음 — 담당 칸 = 그 개인 업무의 담당(pwReqTask)
  //   빠지는 때: 이 칸의 체크로 완료 · 맡은 사람이 그 할일을 체크해 끝냄 — 원래 일이 끝나도(견적 처리) 체크할 때까지 남음(ended · REQ_KEEP_FROM · 2026-12-18) — 분실물 반환 · 예약 취소 요청 처리 완료(2026-12-19)는 바로 빠짐
  // 분실물 신고는 찾는 중이면 늘 이 칸에 (2026-12-22 운영팀 「찾는 중이면 무조건 고객 요청 사안에」) — 예전 체크 표시 · 맡은 사람의 할일 끝냄으로는 빠지지 않고, 분실물 상태(미반환 종료 · 반환 완료)로만 빠짐
  // 예약 취소 요청도 처리 전이면 늘 이 칸에 (2026-12-29 운영팀 「분실물처럼 처리 완료 전까지 남게」 · PW_REQ_KEEP) — 예전 체크 표시가 남아 있어도 다시 보임 · 체크 = 처리 완료로 바꾸는 창
  const cmKill = r => !PW_REQ_KEEP.includes(r.cm) && (r.cmKeys||[]).every(k=>{ const v=(cmData().done[r.cm]||{})[k]; return v && !v.to; });   // 체크로 없앤 것(배정 표시 to 가 없는 것)
  const reqs = [...alertsAll.filter(r=>PW_REQ_CM.includes(r.cm) && !cmKill(r)),
      ...all.filter(r=>r.src==='quote' && r.owner && cmOn('quote')).map(r=>({...r, cm:'quote', qown:1})).filter(r=>!cmKill(r))]
    .map(r=>{ const t=pwReqTask(r.cm, r.cmKeys); return !PW_REQ_KEEP.includes(r.cm) && pwReqDone(t) ? null : {...r, asg:t}; }).filter(Boolean)
    .sort((a,b)=>String(b.made).localeCompare(String(a.made)) || String(b.at||'').localeCompare(String(a.at||'')) || a.name.localeCompare(b.name, 'ko'));
  const commonAlerts = alerts.filter(r=>!PW_REQ_CM.includes(r.cm));
  //  메일 포워딩 (2026-12-23 · js/portal/07-mailfwd.js): 나에게 온 것 가운데 내가 아직 처리하지 않은 것만 · 다른 고객 요청 사안과 한 목록(생성일 최근 순)
  const reqAll = [...reqs.map(r=>({made:r.made, at:r.at, name:r.name, h:cmLi(r, reqWho)})), ...(typeof mfReqRows==='function' ? mfReqRows(me, memNames) : [])]
    .sort((a,b)=>String(b.made).localeCompare(String(a.made)) || String(b.at||'').localeCompare(String(a.at||'')) || String(a.name).localeCompare(String(b.name), 'ko'));
  pwAll = all; pwRepaint();
  // ④ 2행 공통 업무: 담당이 없는 과업 (고객 견적 요청 · 담당 없는 예약 과업 등) + 정기 재고조사 날
  // 2026-11-25 · 1열 2행 「오늘 마감」: 내 것(단체 · 개인 · 개인 업무) 중 오늘 마감 + 지난 마감 — 위 마감 기간 버튼과 상관없이 늘 오늘 · 초록 「나의 할일」 = 팝업 열기
  //  2026-11-25 고침: 제목 「오늘 마감 · 내 이름」 · 줄마다 구분 표시 · 과업마다 체크 칸(바로 완료) · 이름 · 과업을 누르면 그 예약을 팝업으로 열어 바로 고침 · 단체 · 개인고객은 「바로가기」(그 화면으로) · 「오늘」 글자는 안 씀 (지난 것만 「지남 날짜」)
  //  2026-11-27: 직접 넣은 업무(개인 업무)는 업무마다 한 줄 · 한 번만 셈 — 반복 업무를 하루 안 했으면 「지난 날 · 오늘」 두 줄로 나와 과업 하나가 2개로 세어졌음.
  //   나의 할일 「오늘 마감」과 같게: 오늘 할 날이 있으면 오늘, 없으면 안 한 지난 날 중 가장 이른 날 (나머지 지난 날 수는 글자로 · 체크하면 그 줄의 날이 완료되고 다음 것이 나옴)
  const one = r => { if(r.kind!=='기타' || r.due.length<2) return r; const t=r.due.find(x=>x.due===today) || r.due[0]; return {...r, due:[{...t, more:r.due.length-1, miss:r.due.map(x=>x.due)}]}; };
  //  2026-11-27 다시 고침: 이 칸의 줄 · 숫자 = 나의 할일 「오늘 마감」 목록 그대로 — 과업 계산 창(#dashEngine)의 myDueList (js/group/14-task-sim.js)를 읽어 예약 · 통화별로 묶기만 함.
//   예전엔 여기서 따로 골라(dashRecs), 나의 할일에는 없는 과업(영업 담당이 아닌 예약에 내 이름으로 남은 준비 과업 등)이 하나 더 세어지기도 했음. 계산 창이 준비되기 전 몇 초만 아래 예전 방식
  const dueFromMy = () => { const E=engine(); if(!E || !me) return null;
    try{ if((E.savedOwner()||'')!==me) return null; const by=new Map();
      E.myDueList().forEach(T=>{ const r=T._r||{}, P=T.kind==='p';
        if(T.kind==='a'){ by.set('a|'+T.tid, {kind:'근태', rid:'att', name:T.title, q:T.title+' 근태', href:'', due:[{id:T.tid, day:T.day, due:T.day, time:T.time||''}]}); return; }   // 근태 출근 · 퇴근 찍기 (2026-12-01 · js/opslib.js opsAttTasks)
        if(T.kind==='e'){ by.set('e|'+T.rid, {kind:'기타', rid:T.rid, name:T.title||'(업무)', q:T.title||'', href:'#mypop', list:SY_AUTO.ofTask(T.d), cmid:(T.d && T.d.cm && T.d.cm.id)||'', acc:(T.d && T.d.acc)||'', go:(opsTaskLink(T.d)||{}).href||'', gsrc:(opsTaskLink(T.d)||{}).src||'', due:[{day:T.day, due:T.day, time:T.time||'', more:(T.before||[]).length, miss:[T.day, ...(T.before||[])]}]}); return; }
        const k=T.kind+'|'+T.rid;
        if(!by.has(k)) by.set(k, {kind:P?'개인':'단체', rid:T.rid, name:P ? (r.contact||r.phone||'(이름 없음)') : (r.org||r.contact||r.phone||'(업체 미정)'), q:(P ? [r.contact,r.phone] : [r.org,r.contact,r.phone]).join(' '), href:(P?'personal.html':'group.html')+'?open='+encodeURIComponent(T.rid), due:[]});
        by.get(k).due.push({id:T.tid, title:T.title, due:T.due, time:T.time||''}); });
      return [...by.values()];
    }catch(_){ return null; } };
  const todayBox = () => { const L=(dueFromMy() || all.filter(r=>me && (r.owners||[r.owner]).includes(me)).map(r=>one({...r, due:r.tasks.filter(t=>t.due<=today).sort((a,b)=>a.due.localeCompare(b.due))})).filter(r=>r.due.length)).sort((a,b)=>first(a).localeCompare(first(b)) || a.name.localeCompare(b.name));
    const n=L.reduce((s,r)=>s+r.due.length, 0);
    const ck = (r, t) => `<label class="dtd-ck" title="체크하면 완료"><input type="checkbox" data-dck="${esc([r.kind, r.rid||'', t.id||'', t.day||''].join('|'))}"></label>`;
    const open = r => r.kind==='기타' ? 'data-mypop' : `data-recpop="${esc(r.href.replace('?open=', '?embed=1&open='))}"`;
    const tm = t => t.time ? `<b class="dtd-tm" title="알림 시각">${esc(t.time)}</b>` : '';   // 알림 시각 (2026-12-01)
    const late = t => (t.due<today ? `<small class="late">지남 ${esc(opsDateLabel(t.due))}</small>` : '') + (t.more ? (M => M.txt ? `<small class="late" title="${esc(M.tip)}">${esc(M.txt)}</small>` : '')(opsMiss(t.miss, today)) : '');   // 「안 한 지난 날 n일 더」 → 「어제 안 함」 · 「밀린 날 n일」 (2026-12-26 · js/opslib.js opsMiss)
    const li = r => { const k=DTD_KIND[r.kind]||[r.kind,''];
      if(r.kind==='근태') return `<li class="dtd">${r.due.map(t=>`<div class="dtd-t">${ck(r,t)}${SY_AUTO.tag('근태')}<button type="button" class="dtd-x" data-attgo="1" title="근태 창 (출근 · 퇴근 시각 고치기)">${esc(r.name)}</button></div>`).join('')}</li>`;   // 체크 = 지금 시각으로 찍기 (dashCheck)
      if(r.kind==='기타') return `<li class="dtd">${r.due.map(t=>`<div class="dtd-t">${ck(r,t)}${SY_AUTO.listTag(r.list)}${r.acc || r.gsrc || !r.list ? `<span class="dk ${k[1]}">${r.acc ? '사고' : r.gsrc || k[0]}</span>` : ''}${tm(t)}${r.go ? `<a class="dtd-x" href="${esc(r.go)}" title="그 화면으로 (등록된 곳)">${esc(r.gsrc ? pwName(r.cmid, r.name) : r.name)}</a>` : `<button type="button" class="dtd-x" ${open(r)} title="나의 할일에서 고치기">${esc(r.name)}</button>`}${late(t)}</div>`).join('')}</li>`;   // 그 화면 이름표(gsrc)가 있으면 제목 앞 같은 종류 이름은 뺌(pwName · 2026-12-23) · go = 그 과업이 등록된 화면 (2026-11-30 · js/opslib.js opsTaskLink — 사고 · 공통 업무 배정 · 예약 취소 요청 …) · 이름을 누르면 그 화면으로, 구분 이름표는 그 화면 이름 · 돋보기 바로가기는 없앰 (같은 날 운영팀)
      return `<li class="dtd"><div class="dtd-h">${SY_AUTO.tag(r.kind==='개인' ? '개인예약' : '단체예약')}<button type="button" class="dtd-x dtd-name" ${open(r)} title="눌러서 바로 고치기 (팝업)">${esc(r.name)}</button></div>`   // 돋보기 바로가기는 없앰 (2026-11-30 운영팀 — 이름을 누르면 그 예약 · 통화가 열림)
        + r.due.map(t=>`<div class="dtd-t">${ck(r,t)}${tm(t)}<button type="button" class="dtd-x" ${open(r)} title="눌러서 바로 고치기 (팝업)">${esc(t.title)}</button>${late(t)}</div>`).join('') + `</li>`; };
    //  관리자 계정(admin)은 칸만 두고 비움 (2026-12-16 운영팀 「칸은 만들어 두고 admin 계정이라서 비워져 있습니다 · 레이아웃은 동일하게」) — 팀 자료가 늦게 와도 맞게 둘 다 그리고 css/portal.css 의 html.sy-nomy 로 바꿔 보임
    return `<div class="dcol dtoday"><div class="dcol-h"><b>오늘까지<span class="dtd-me">${me?` · ${esc(me)}`:''}</span></b><span class="dn">${n}</span></div>`
      + (L.length ? `<ul class="dlist dtd-list">${L.map(li).join('')}</ul>` : `<p class="hint dempty">마감인 내 과업이 없습니다.</p>`)
      + `<p class="hint dempty dtd-adm">관리자 계정이라 비어 있습니다.</p></div>`; };
  const commonBox = () => { const {L}=list(noown), n=L.length+commonAlerts.length;
    return `<div class="dcol dcommon"><div class="dcol-h"><b>공통 업무</b><span class="dn">${n}</span>${pwBtn()}${cmMgrBtn}</div>`
      + (n ? `<ul class="dlist">${commonAlerts.map(cmLi).join('')}${items(L, true, false, true)}</ul>` : `<p class="hint dempty">공통 업무가 없습니다.</p>`) + `</div>`; };
  $('#dashBody').innerHTML = `<div class="dcols d2">`
    // 2026-11-25 배치: 1행 = 캘린더(1 · 2열) · 개인고객 전화(3열) · 개인 업무(4열) / 2행 = 오늘 마감(1열) · 공지사항(2열) · 단체고객 전화(3열) · 공통 업무(4열)
    + `<div class="dcol dcal-col">${calHTML(today)}</div>`
    + todayBox()
    + `<div class="dcol dnotice">${noticeHTML()}</div>`   // 2026-12-01 저녁: 공지사항은 원래 자리 그대로 (근무자는 캘린더 아래 회색 상자 — calWorkHTML)
    + box('개인','개인 고객 응대', mine.filter(r=>r.kind==='개인'), '', {cls:'dpc', who:1})
    + box('단체','단체 고객 응대', mine.filter(r=>r.kind==='단체'), '', {cls:'dgc'})
    + commonBox()   // 2026-11-30: 4열은 공통 업무가 위 · 개인 업무가 아래 (운영팀 요청 · 자리는 css/portal.css)
    + `<div class="dcol dmine dreq"><div class="dcol-h"><b>고객 요청 사안</b><span class="dn">${reqAll.length}</span>${reqMgrBtn}</div>`
    + (reqAll.length ? `<ul class="dlist">${reqAll.map(x=>x.h).join('')}</ul>` : `<p class="hint dempty">고객 요청 사안이 없습니다.</p>`) + `</div>`
    + `</div>`;
  calRestore(); ntArcPaint();
}
// ▣ js/portal/05-today-due.js — 오늘 마감(체크 = 완료 처리 · 누르면 그 예약을 팝업으로) · 첫 화면 끝 처리
// ===== 오늘 마감 (2026-11-25): 체크 = 나의 할일과 같은 완료 처리 · 누르면 그 예약을 팝업으로 =====
const DTD_KIND = {단체:['단체고객','dk-g'], 개인:['개인고객','dk-p'], 기타:['개인 업무','dk-e']};
//  체크: 첫 화면의 과업 계산 창(#dashEngine = 나의 할일 화면)에 같은 체크 칸을 만들어 넘김 → 나의 할일에서 체크한 것과 똑같이 저장 (단체 · 개인고객 과업 · 개인 업무)
//  전산 내역을 붙여넣어야 끝나는 과업(SELF_DONE)은 나의 할일처럼 체크 대신 그 예약을 엶
function dashCheck(inp){
  const [kind, rid, tid, day]=inp.dataset.dck.split('|'), E=engine();
  if(kind==='근태'){ inp.disabled=true; opsAttPunch((getUser()||{}).name||'', tid, '첫 화면').then(()=>{ inp.closest('.dtd-t')?.classList.add('done'); dashSoon(800); }).catch(er=>{ inp.disabled=false; inp.checked=false; alert('찍지 못했습니다: '+(er.code||er.message)); }); return; }   // 근태 출근 · 퇴근 찍기 (2026-12-01)
  if(!E){ inp.checked=false; alert('과업 계산 창을 준비하는 중입니다. 잠시 뒤 다시 체크해 주세요.'); return; }
  try{
    const it=(lastItems||[]).find(x=>x.id===rid);   // 계산 창의 기록을 첫 화면의 최신 것으로 맞춘 뒤
    if(it) E.eval('(it=>{ const i=cache.findIndex(x=>x.id===it.id); if(i>=0) cache[i]=it; else cache.push(it); })')(JSON.parse(JSON.stringify(it)));
    if(kind==='단체' && E.eval('SELF_DONE').has(tid)){ inp.checked=false; recPopOpen('group.html?embed=1&open='+encodeURIComponent(rid)); return; }
    const x=E.document.createElement('input'); x.type='checkbox'; x.checked=true; x.hidden=true;
    if(kind==='기타') x.dataset.etcdone=`${rid}|${day||opsToday()}`; else x.dataset.myck=`${kind==='개인'?'p':'g'}|${rid}|${tid}`;
    E.document.body.appendChild(x); x.dispatchEvent(new E.Event('change', {bubbles:true})); setTimeout(()=>x.remove(), 10000);
  }catch(err){ inp.checked=false; alert('완료로 표시하지 못했습니다: '+(err.message||err)); return; }
  inp.disabled=true; inp.closest('.dtd-t')?.classList.add('done');   // 바로 흐리게 → 저장되면 다시 받아 목록에서 빠짐
  dashSoon(1500);
}
document.addEventListener('change', e=>{ if(e.target.matches?.('[data-dck]') && e.target.checked) dashCheck(e.target); });
// 예약 팝업: 단체 · 개인고객 화면을 머리줄 없이(embed=1) 띄워 그 자리에서 고침 · 닫으면 대시보드를 다시 받음
// 창 크기를 안의 내용에 딱 맞춤 (2026-11-27 · 개인고객 통화만): 예전에는 늘 화면 가득(1680px · 높이 전체)이라 내용 옆 · 아래에 빈 자리가 남았음
//  너비 = 개인고객 화면 main 의 최대 너비 · 높이 = main 의 실제 높이 (최소 480px — 안에서 뜨는 작은 창이 잘리지 않게 · 최대는 예전 크기). 내용이 늘면(과업 추가 등) 따라 늘어남
//  단체 예약 창은 내용이 길어 예전처럼 화면 가득 · 휴대폰(700px 아래)도 예전처럼 화면 전체
let recPopRO=null;
function recPopFit(){ const P=$('#recPop'), F=$('#recPopFrame'); if(!P || P.hidden) return; const B=P.querySelector('.box');
  const reset=()=>{ B.style.width=''; B.style.height=''; };
  if(!/^personal\.html/.test(F.getAttribute('src')||'') || matchMedia('(max-width:700px)').matches){ reset(); return; }
  try{ const d=F.contentDocument, w=d && d.defaultView, m=d && d.querySelector('main'); if(!m){ reset(); return; }
    const mw=parseFloat(w.getComputedStyle(m).maxWidth); B.style.width = mw>0 ? `min(${Math.ceil(mw)}px, 100%)` : '';
    const h=Math.max(480, Math.ceil(m.getBoundingClientRect().bottom + w.scrollY)); B.style.height=`min(${h}px, calc(100vh - 48px))`;
    if(!recPopRO || recPopRO.__m!==m){ if(recPopRO) recPopRO.disconnect(); recPopRO=new w.ResizeObserver(()=>recPopFit()); recPopRO.__m=m; recPopRO.observe(m); }
  }catch(_){ reset(); } }
function recPopOpen(url){ const P=$('#recPop'), F=$('#recPopFrame'); if(!P) { location.href=url.replace('embed=1&',''); return; } const B=P.querySelector('.box'); B.style.width=''; B.style.height=''; if(!F.__fit){ F.__fit=1; F.addEventListener('load', recPopFit); window.addEventListener('resize', recPopFit); } F.src=url; P.hidden=false; }
function recPopClose(){ const P=$('#recPop'); if(!P || P.hidden) return; P.hidden=true; if(recPopRO){ try{ recPopRO.disconnect(); }catch(_){} recPopRO=null; } $('#recPopFrame').src='about:blank'; dashSoon(200); }
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && $('#recPop') && !$('#recPop').hidden){ e.preventDefault(); recPopClose(); } });
document.addEventListener('click', e=>{
  if(e.target.closest('#calPopBtn')){ const w=window.open('./?cal=1', 'sy_cal', 'width=1000,height=460,resizable=yes,scrollbars=yes'); if(w) w.focus(); else location.href='./?cal=1'; return; }   // 캘린더 새 창 (2026-11-25 · 같은 창이 있으면 그 창을 앞으로)
  const rp=e.target.closest('[data-recpop]'); if(rp){ e.preventDefault(); recPopOpen(rp.dataset.recpop); return; }
  if(e.target.id==='recPop' || e.target.closest('#recPopX')){ recPopClose(); return; }
  const w=e.target.closest('[data-dwho]'); if(w){ dashWho = dashWho===w.dataset.dwho ? '' : w.dataset.dwho; renderDash(); }
});
// 나의 할일은 팝업으로만 (2026-11-24): 대시보드의 「기타 개인 할일」 줄(href="#mypop")을 누르면 팝업 · 예전 주소(group.html?my=1 · mypage.html · ops.html?p=task)로 들어오면 여기(./#mypop)로 넘어와 팝업을 엶
const openMyHash = () => { if(location.hash!=='#mypop') return; history.replaceState(null,'',location.pathname+location.search); if(getUser() && window.openMyPop) window.openMyPop(); };
document.addEventListener('click', e=>{ const a=e.target.closest?.('a[href="#mypop"]'); if(!a) return; e.preventDefault(); if(window.openMyPop) window.openMyPop(); });
window.addEventListener('hashchange', openMyHash); setTimeout(openMyHash, 0);
window.addEventListener('hashchange', ()=>{ if(location.hash==='#members' && view!=='members'){ view='members'; paint(); window.scrollTo(0, 0); } });   // 첫 화면 공통 업무 「사번 입력」(index.html#members)을 누르면 멤버관리로 (2026-12-01)
// 과업 계산 창이 「오늘 마감 목록이 바뀌었다」고 알리면 그 칸을 바로 다시 그림 (2026-11-27 · js/group/14-task-sim.js paintMyCount)
window.addEventListener('message', e=>{ const d=e.data, f=$('#dashEngine'); if(!d || d.type!=='sy-my' || d.ev!=='due' || !f || e.source!==f.contentWindow) return;
  if(dashData && !$('#menuView').hidden && !document.activeElement?.closest?.('#dashBody input:not([type=checkbox]), #dashBody textarea, #dashBody select')) renderDash(); });
let dashAgain=false;
SY.live.onRev(()=>{ if(dashLoading){ dashAgain=true; return; } dashSoon(0); });   // 다른 컴퓨터에서 바뀜 → 대시보드를 바로 다시 받음 (2026-11-23)
// 바로 알리기 (2026-11-23 · js/common.js SY.live): 단체 · 개인고객 화면 · 나의 할일 팝업에서 과업을 끝내면(기록을 저장하면) 그 순간 대시보드에서도 빠짐 — 20초마다 다시 받기를 기다리지 않음
SY.live.on(m=>{ try{
  if(!getUser()) return; if(!lastItems){ dashSoon(200); return; }
  const id = m.t==='del' ? m.id : m.item.id, i=lastItems.findIndex(x=>x.id===id);
  if(m.t==='del'){ if(i>=0) lastItems.splice(i,1); } else if(i>=0) lastItems[i]={...lastItems[i], ...m.item}; else lastItems.push(m.item);
  dashData={...(dashData||{names:[]}), recs:dashRecs(lastItems), at:Date.now()};
  try{ localStorage.setItem(DASH_LS, JSON.stringify(dashData)); }catch(_){}
  if(!$('#menuView').hidden) renderDash();
}catch(e){ console.warn('live', e); } });
$('#dashReload').onclick = () => loadDash();
// (대시보드 팀 비밀번호 칸은 없앰 · 2026-11-21 — 로그인으로 확인)
// 대시보드 새로 받기 (2026-11-18 · 거의 실시간): 20초마다 · 이 창으로 돌아오면 · 다른 탭(단체 · 개인고객 · 나의 할일)에서 저장하면 바로
const dashSoon = (ms=0) => { clearTimeout(dashSoon.t); dashSoon.t=setTimeout(()=>{ if(getUser() && !$('#menuView').hidden && document.visibilityState==='visible') loadDash(); }, ms); };
setInterval(()=>dashSoon(), 20e3);
window.addEventListener('focus', ()=>dashSoon());
document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible') dashSoon(); });
window.addEventListener('storage', e=>{ if(/^(sayuwon_intake_pending|sayuwon_personal_pending|sayuwon_intake_cache|sayuwon_personal_cache)$/.test(e.key||'')) dashSoon(2500); });   // 다른 탭의 저장 대기 · 받은 기록이 바뀜 → 저장이 끝날 즈음 다시
// 사번 미입력 멤버 (2026-11-24 · 단체 화면 담당 고르기의 「＋ 새 멤버」로 이름만 만든 사람 · 임시 사번 NEW-…): 사번을 넣으면 같은 이름 · 연락처로 새 사번 멤버를 만들고 임시 사번은 뺌
document.addEventListener('keydown', e=>{ if(e.key==='Enter' && e.target.matches && e.target.matches('input[data-memp]')){ e.preventDefault(); e.target.blur(); } });
document.addEventListener('change', async e=>{ const p=e.target.closest && e.target.closest('input[data-memp]'); if(!p) return;
  const old=p.dataset.memp, emp=p.value.trim(), m=members.find(x=>x.emp===old); if(!m || !emp) return;
  if(!/^[0-9A-Za-z-]{2,20}$/.test(emp)){ $('#memberErr').textContent='사번은 숫자 · 영문 2~20자로 넣어 주세요.'; return; }
  if(members.some(x=>x.emp.toUpperCase()===emp.toUpperCase())){ $('#memberErr').textContent=`${emp} 는 이미 있는 사번입니다.`; return; }
  p.disabled=true; const u=getUser()||{};
  const j=await memberCall({action:'memberAdd', list:[{name:m.name, emp, phone:m.phone||''}], by:u.name||''});
  if(!j || !j.added){ p.disabled=false; if(!$('#memberErr').textContent) $('#memberErr').textContent='사번을 넣지 못했습니다.'; return; }
  await memberCall({action:'memberDel', emp:old, by:u.name||''}); });
// 캘린더 새 창(?cal=1 · 2026-11-25): 창 높이를 캘린더 상자에 맞춤 (달마다 줄 수가 달라 상자가 바뀌면 다시 맞춤 · 새 창으로 연 창에서만 됨)
if(document.documentElement.classList.contains('cal-only')){
  const calFit=()=>{ const c=document.querySelector('.dcal-col'); if(!c || c.offsetParent===null || !window.innerHeight) return;
    const need=Math.ceil(c.getBoundingClientRect().bottom + 22), diff=need-window.innerHeight;   // 22 = 아래 여백 10 + 테스트 사이트 빨간 테두리 · 여유
    if(Math.abs(diff)<3) return; try{ window.resizeBy(0, diff); }catch(_){} };
  new MutationObserver(()=>requestAnimationFrame(calFit)).observe(document.body, {childList:true, subtree:true});
  window.addEventListener('load', ()=>{ setTimeout(calFit, 300); setTimeout(calFit, 1200); });
}
// ▣ js/portal/06-team-work.js — 첫 화면 「공통 업무」 옆 「개인업무」 단추: 팀장 · 관리자가 팀원마다 지금 들고 있는 할일을 한눈에 보는 창 · 고객 요청 사안 칸에 넣을 알림 (2026-12-18)
// 2026-12-18 운영팀 「개인업무는 공통 업무 옆 개인업무 버튼으로 · 각 개인이 어떤 할일을 하고 있는지 정리된 대시보드 · 드롭다운으로 골라 나열하지 않고 · 그 팀의 팀장만」
//  볼 수 있는 사람: 팀장(멤버관리 「직책」 팀장 — SY_TEAM.isLead)은 자기 팀(여럿이면 팀마다 나눠) · 관리자(SY_TEAM.admin)는 모든 팀 + 팀 없음 — 그 밖의 사람에게는 단추가 없음 (화면에서 가림 · 서버는 로그인만 확인)
//  내용: 대시보드 계산 결과(renderDash 의 all = dashRoute — 나의 할일과 같은 과업 · 단체 · 개인고객 · 개인 업무) 를 사람마다 묶음 · 마감 기간 단추와 상관없이 안 끝난 것 모두
//  줄을 누르면 그 과업이 등록된 곳(그 예약 · 통화 · 화면 — 헌법 여덟) · 등록된 곳이 없는 개인 업무(혼자 적은 것)는 누르지 못함
//  PW_REQ_CM · pwAll 은 js/portal/02-dash-tasks.js 맨 위에 (화면을 열자마자 사본으로 renderDash 가 돌 수 있어서)
function pwTeamH(){ if(typeof teamH!=='undefined' && teamH) return teamH; const it=(lastItems||[]).find(x=>x.id===OPS_TEAM_ID && !x.deleted); try{ return JSON.parse((it && it.history)||'null'); }catch(_){ return null; } }
//  [{id, name}] — 볼 수 있는 팀 · 관리자는 모든 팀(+ 팀 없음 id '')
function pwTeams(){ return SY_MGR.teams(pwTeamH()); }   // 규칙은 공통 한 곳 (js/common SY_MGR · 그 사람의 나의 할일 group.html?my=1&as= 도 같은 규칙 · 2026-12-19)
function pwBtn(){ if(!SY_MGR.on()) return '';   /* 2026-12-19 운영팀 「팀장과 관리자의 화면에서만」 */ return `<button type="button" class="cm-btn pw-btn" id="pwBtn" title="팀원마다 지금 들고 있는 할일">개인업무</button>`; }   // 2026-12-18 운영팀 「팀장이 아닌 사람이 누르면 팀장만 누를 수 있다고」: 단추는 모두에게 · 누르면 pwOpen 이 막고 알림
function pwPeople(){ const h=pwTeamH(), names=SY.noAdm((typeof dashData!=='undefined' && dashData && dashData.names)||[]).sort((a,b)=>a.localeCompare(b,'ko')), today=opsToday();
  const tm=new Date(today+'T00:00'); tm.setDate(tm.getDate()+1); const tomorrow=opsYmd(tm);
  //  반복 업무는 업무마다 한 줄 (2026-12-19 · 오른쪽 그 사람 과업과 같은 수): 오늘 할 날 → 안 한 지난 날 중 가장 이른 날 → 다음 날 (js/group/14-task-sim.js myAsPaint)
  const oneDay = L => { const g=L.filter(x=>x.t.day), byR=new Map(); g.forEach(x=>{ const k=x.r.rid||x.r.name; (byR.get(k)||byR.set(k, []).get(k)).push(x); });
    const keep=new Set([...byR.values()].map(a=>a.find(x=>x.due===today) || a.filter(x=>x.due<today).sort((p,q)=>p.due.localeCompare(q.due))[0] || a.sort((p,q)=>p.due.localeCompare(q.due))[0]));
    return L.filter(x=>!x.t.day || keep.has(x)); };
  const tasksOf = n => oneDay(pwAll.filter(r=>SY.names(r.owners||[r.owner]).includes(n)).flatMap(r=>(r.tasks||[]).map(t=>({r, t, due:t.due||''}))))
    .sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999') || String(a.r.name).localeCompare(String(b.r.name),'ko'));
  return pwTeams().map(T=>({T, people:names.filter(n=>{ const ids=SY_TEAM.of(h, n); return T.id ? ids.includes(T.id) : !ids.length; }).map(n=>{ const L=tasksOf(n);
    return {name:n, L, late:L.filter(x=>x.due && x.due<today).length, today:L.filter(x=>x.due===today).length, soon:L.filter(x=>x.due>today).length}; })})).filter(g=>g.T.id || g.people.length)
    .map(g=>({...g, today, tomorrow})); }
//  창 = 설정 창 공통 모듈(SY.settings · 헌법 열둘)의 사이드바 모양 (2026-12-18 운영팀 「더 리스트 방식으로 · 우리 설정처럼 · 한 사람을 누르면 그 사람에 대한 페이지 가득」):
//   왼쪽 맨 위 = 팀 고르기(드롭다운 · 팀이 둘 이상일 때 · 운영팀 같은 날) · 그 아래 = 「전체」 + 그 팀 사람 이름 + 지남(빨강) · 오늘(노랑) · 할일 수 (2026-12-19)
//   오른쪽 = 「전체」 표(사람 × 지남 · 오늘 · 구분 · 합계) · 사람을 고르면 그 사람의 나의 할일 그대로(2026-12-19 · 예전 한 줄 목록 · 지남 · 오늘 · 앞으로 단추 · 구분 고르기는 없앰 — 같은 과업 카드로 조정)
//   고른 팀 · 사람은 다시 열어도 그대로(이 화면을 연 동안)
//  「전체」 칸(구분) 순서 (2026-12-19 운영팀 「개인업무에서 보여지는 순서를 드래그로 · 기본 순서는 개인예약 · 단체예약 · 운영 그다음은 과업이 많은 순서 · 다만 개인이 움직이면 그대로」)
//   기본 = PW_CAT_FIRST 순 → 업무가 많은 순 → 이름 순 · 내가 끈 순서는 사람마다 공유 기록 한 줄(메뉴 별표 · 내 순서와 같은 방식 · js/menu.js FAV_ID):
//   id = pword + (이름|사번)의 짧은 해시 · 통화 구분 「개인업무순서」 · 수정 기록 칸 {ord:[구분 …], at} — 끈 순서에 없는 새 구분은 기본 규칙으로 그 뒤에 · 이 브라우저에도 기억(sy_pw_ord)
const PW_CAT_FIRST = ['개인예약', '단체예약', '운영'];
function pwOrdId(){ const u=SY.user()||{}; if(!u.name) return ''; const s=String(u.name)+'|'+String(u.emp||''); let a=0x811c9dc5, b=0x01000193;
  for(let i=0;i<s.length;i++){ const c=s.charCodeAt(i); a=Math.imul(a^c, 0x01000193)>>>0; b=Math.imul(b^c, 0x5bd1e995)>>>0; } return 'pword'+a.toString(36)+b.toString(36); }
function pwOrd(){ const id=pwOrdId(), norm = h => ({ord:Array.isArray(h && h.ord) ? h.ord.filter(x=>typeof x==='string') : [], at:String((h && h.at)||'')});
  const loc=norm((SY.readJSON('sy_pw_ord', {})||{})[id]), row=id && (typeof lastItems!=='undefined' ? lastItems||[] : []).find(x=>x && x.id===id && !x.deleted);
  let srv=null; try{ srv=row ? norm(JSON.parse(row.history||'{}')) : null; }catch(_){}
  return srv && srv.at>loc.at ? srv : loc; }
function pwOrdSave(ord){ const id=pwOrdId(); if(!id) return; const h={ord, at:new Date().toISOString()};
  try{ const all=SY.readJSON('sy_pw_ord', {})||{}; all[id]=h; SY.writeJSON('sy_pw_ord', all); }catch(_){}
  const u=SY.user()||{}, item={id, callType:'개인업무순서', saved:h.at, takenBy:u.name||'', owner:'', summary:'개인업무 칸 순서', history:JSON.stringify(h)};
  if(typeof lastItems!=='undefined' && lastItems) lastItems=[...lastItems.filter(x=>x.id!==id), item];
  SY.call({action:'put', item}).then(()=>{ try{ SY.live.post({t:'put', item}); }catch(_){} }).catch(er=>{ if(typeof cmToast==='function') cmToast('칸 순서를 저장하지 못했습니다: '+(er.code||er.message)); }); }
const pwCatCmp = ord => (a,b)=>{ const i=c=>{ const k=ord.indexOf(c); return k<0 ? 1e6 : k; }, f=c=>{ const k=PW_CAT_FIRST.indexOf(c); return k<0 ? 1e6 : k; };
  return i(a.c)-i(b.c) || f(a.c)-f(b.c) || b.L.length-a.L.length || a.c.localeCompare(b.c,'ko'); };
let pwOn = '', pwTeam = null;
function pwSections(){ const esc=SY.esc, G=pwPeople();
  if(pwTeam===null || !G.some(g=>g.T.id===pwTeam)){ const me=(getUser()||{}).name||'', h=pwTeamH(), M=h ? SY_TEAM.of(h, me) : []; pwTeam=((G.find(g=>M.includes(g.T.id))||G[0]||{}).T||{}).id||''; }
  const g=G.find(x=>x.T.id===pwTeam);
  const cat = r => r.kind==='단체' ? '단체예약' : r.kind==='개인' ? '개인예약' : r.list ? (SY_AUTO.catOfList(r.list) || r.list) : '개인 업무';
  const ctag = c => SY_AUTO.CATS.includes(c) ? SY_AUTO.tag(c) : c==='개인 업무' ? `<span class="pw-k">개인 업무</span>` : SY_AUTO.listTag(c);
  const bucket = x => x.due && x.due<g.today ? 'late' : x.due===g.today ? 'today' : 'soon';
  //  「전체」 = 구분 칸 보드 (2026-12-19 운영팀 「인원당 갯수 말고 구분별로 어떠한 업무가 누구에게 배정되었는지」 · 네 가지 모양 가운데 이것으로 · 예전 사람 × 개수 표를 바꿈)
  //   칸 = 구분(운영 · 개인예약 · AI · 단체예약 · 행정 … 지금 쓰는 그대로) · 빈 구분은 없음 · 칸 순서는 위 pwCatCmp(끌어서 바꿈) · 한 화면에 네 칸 · 더 많으면 옆으로 넘김(칸마다 위아래 스크롤)
  //   카드 = 업무 하나(같은 기록 · 같은 과업 · 같은 마감을 여러 사람이 들고 있으면 카드 하나에 담당 칩 여럿) · 지남 → 오늘 → 마감 순 · 카드 · 칩을 누르면 그 사람의 할일
  const board = () => { const rows=new Map();
    g.people.forEach(p=>p.L.forEach(x=>{ const k=[x.r.kind, x.r.rid||x.r.name, x.t.id||x.t.title||'', x.due].join('\u0001');
      const o=rows.get(k) || rows.set(k, {x, c:cat(x.r), who:[]}).get(k); if(!o.who.includes(p.name)) o.who.push(p.name); }));
    const R=[...rows.values()], dk = d => d||'9999', C=new Map();
    R.forEach(o=>{ (C.get(o.c)||C.set(o.c, []).get(o.c)).push(o); });
    const G2=[...C.entries()].map(([c, L])=>{ L.sort((a,b)=>dk(a.x.due).localeCompare(dk(b.x.due)) || String(a.x.r.name).localeCompare(String(b.x.r.name),'ko'));
      return {c, L, late:L.filter(o=>bucket(o.x)==='late').length, today:L.filter(o=>bucket(o.x)==='today').length, first:dk(L[0].x.due)}; })
      .sort(pwCatCmp(pwOrd().ord));   // 칸 순서 = 내가 끌어 둔 순서 → 기본(개인예약 · 단체예약 · 운영 → 업무가 많은 순) (2026-12-19)
    if(!G2.length) return `<p class="hint dempty">맡은 할일이 없습니다.</p>`;
    const dueCell = x => { const b=bucket(x); if(!x.due) return '<span class="pw-z">마감 없음</span>';
      const lab=typeof opsDateLabel==='function' ? opsDateLabel(x.due) : x.due;
      return b==='today' ? `<span class="pw-tdy">오늘</span>` : b==='late' ? `<span class="late">${esc(lab)}</span>` : esc(lab); };
    const chip = (n) => `<button type="button" class="pw-chip" data-pwgo="${esc(g.T.id+'|'+n)}" title="${esc(n)} 님의 할일 보기">${esc(n)}</button>`;
    const subOf = x => { const t0=String(x.t.title||'').trim(); return x.r.kind==='기타' && t0===opsRepeatLabel({}) ? '' : (t0 && t0!==x.r.name ? t0 : ''); };
    const what = x => `<b>${esc(x.r.name||'')}</b>${subOf(x) ? `<span class="pw-sub">${esc(subOf(x))}</span>` : ''}`;
    const nbs = pwNbs;
    return `<div class="pw-kan">` + G2.map(G=>`<section class="pw-kcol" data-pwcat="${esc(G.c)}"><h3 class="pw-cath">${SY.dragHandle('끌어서 칸 순서 바꾸기')}${ctag(G.c)}${nbs(G.late, G.today, G.L.length)}</h3><div class="pw-kcards">`
        + G.L.map(o=>`<div class="pw-kcard pw-${bucket(o.x)}" data-pwgo="${esc(g.T.id+'|'+o.who[0])}"><div class="pw-kdue">${dueCell(o.x)}</div><div class="pw-what">${what(o.x)}</div><div class="pw-kwho">${o.who.map(chip).join('')}</div></div>`).join('')
        + `</div></section>`).join('') + `</div>`; };
  const out=[], meta={};
  if(g){ if(!g.people.length) out.push({key:'t|'+g.T.id, label:'(멤버 없음)', html:`<p class="hint dempty">이 팀에 멤버가 없습니다.</p>`});
    else { const k=g.T.id+'|*'; out.push({key:k, label:'전체', html:board()}); meta[k]={n:g.people.reduce((s,p)=>s+p.L.length, 0), late:g.people.reduce((s,p)=>s+p.late, 0), today:g.people.reduce((s,p)=>s+p.today, 0)}; }
    //  사람 = 그 사람의 나의 할일(같은 과업 카드 · 같은 저장 — group.html?my=1&as=이름 · 아래 pwFrameShow) · 2026-12-19 운영팀 「관리자가 각 개인으로 로그인하지 않아도 그 사람의 과업을 모두 조정」
    g.people.forEach(p=>{ const key=g.T.id+'|'+p.name; meta[key]={n:p.L.length, late:p.late, today:p.today}; out.push({key, label:p.name, html:''}); }); }
  const sel = G.length>1 ? `<select class="sy-sel pw-tsel" id="pwTeamSel" aria-label="팀">${G.map(x=>`<option value="${esc(x.T.id)}"${x.T.id===pwTeam ? ' selected' : ''}>${esc(x.T.name)}</option>`).join('')}</select>` : (g ? `<div class="pw-tone">${esc(g.T.name)}</div>` : '');
  return {out, meta, sel}; }
//  숫자 이름표 = [지남 n 빨강][오늘 n 노랑][총 n] — 사람 목록 · 「전체」 칸 머리 같은 모양 (2026-12-22 운영팀 「숫자의 의미를 모르겠어 · 총 4 이렇게」 · 총 = 지남 · 오늘 마감을 포함한 안 끝난 할일 모두)
//   뜻은 창 제목 줄의 범례(PW_LEG)로 · 지남 · 오늘이 0 이면 그 이름표는 없음
function pwNbs(late, today, n){ return `<span class="pw-nbs">${late ? `<span class="pw-nb late" title="마감 지남 ${late}">${late}</span>` : ''}${today ? `<span class="pw-nb today" title="오늘 마감 ${today}">${today}</span>` : ''}<span class="pw-nb" title="전체 할일 ${n}">총 ${n}</span></span>`; }
const PW_LEG = `<div class="pw-leg" aria-label="숫자 뜻"><span class="pw-nb late">마감 지남</span><span class="pw-nb today">오늘 마감</span><span class="pw-nb">총 = 전체 할일</span></div>`;
//  다시 그려도 스크롤 자리 그대로 (2026-12-22 운영팀 「개인업무에서 스크롤을 하면 처음으로 돌아가곤 해」):
//   과업 계산(renderDash)이 돌 때마다 창을 다시 그림(pwRepaint) — 그때 왼쪽 목록 · 「전체」 칸들 · 칸 안 카드 목록을 새로 써서 스크롤이 맨 위로 갔음 → 그리기 전 자리를 재어 두고 그린 뒤 되돌림
function pwScrollKeep(){ const W=document.querySelector('#pwWin .sy-setwin'); if(!W) return ()=>{};
  const q=s=>W.querySelector(s), pos=el=>el ? [el.scrollTop, el.scrollLeft] : null, cols={};
  const at={nav:pos(q('.sy-setnav')), body:pos(q('.sy-setbody')), grid:pos(q('.sy-setgrid')), kan:pos(q('.pw-kan'))};
  W.querySelectorAll('.pw-kcol').forEach(c=>{ cols[c.dataset.pwcat]=pos(c.querySelector('.pw-kcards')); });
  const put=(el, p)=>{ if(el && p){ el.scrollTop=p[0]; el.scrollLeft=p[1]; } };
  return () => { put(q('.sy-setnav'), at.nav); put(q('.sy-setbody'), at.body); put(q('.sy-setgrid'), at.grid); put(q('.pw-kan'), at.kan);
    W.querySelectorAll('.pw-kcol').forEach(c=>put(c.querySelector('.pw-kcards'), cols[c.dataset.pwcat])); }; }
function pwPaint(keep){ const back = keep ? pwScrollKeep() : null, {out, meta, sel}=pwSections();
  const S=SY.settings({id:'pwWin', title:'개인업무', top:PW_LEG, sections: out.length ? out : [{key:'none', label:'개인업무', html:`<p class="hint dempty">볼 수 있는 팀이 없습니다.</p>`}], active: pwOn && out.some(x=>x.key===pwOn) ? pwOn : undefined, onShow:k=>{ pwOn=k; const R=document.getElementById('pwWin'); if(R && R._setApi) pwFrameShow(R._setApi, k); }});
  S.root.classList.add('pw-set');
  { const K=S.win.querySelector('.pw-kan'); if(K) SY.sortable(K, {item:'.pw-kcol', handle:'.pw-cath', onEnd:cols=>pwOrdSave(cols.map(c=>c.dataset.pwcat))}); }   // 「전체」 칸 순서 끌기 (헌법 스물셋 · 제목 줄이 손잡이)
  const nav=S.win.querySelector('.sy-setnav'); let top=nav.querySelector('.pw-navtop'); if(!top){ top=document.createElement('div'); top.className='pw-navtop'; } top.innerHTML=sel; nav.prepend(top);
  //  메뉴바 개수 (2026-12-19 운영팀 「지남과 오늘을 나누어서 · 지남은 빨간 배경 · 오늘 마감은 노란 배경」): [지남 n 빨강][오늘 n 노랑][할일 n] — 0 인 지남 · 오늘은 보이지 않음
  S.win.querySelectorAll('.sy-setnav > [data-setgo]').forEach(b=>{ const m=meta[b.dataset.setgo]; if(!m) return;
    b.insertAdjacentHTML('beforeend', pwNbs(m.late, m.today, m.n)); });
  pwOn = S.win.dataset.setOn || pwOn; pwFrameShow(S, pwOn, keep); if(back) back(); return S; }
//  사람을 고르면 오른쪽 = 그 사람의 나의 할일(iframe 하나를 창에 두고 사람만 바꿈 · 창 내용을 다시 그려도 iframe 은 그대로라 적던 것이 날아가지 않음)
//   그 안에서 체크 · 세부 과업 · 마감 · 반복 · 메모 · 이름 · 삭제(직접 넣은 업무만) · 담당 바꾸기 — 저장은 나의 할일과 같은 길 · 누가 고쳤는지는 고친 사람 이름으로(actName)
let pwFrame=null;
function pwFrameShow(S, key, keep){ const W=S.win, grid=W.querySelector('.sy-setgrid'); if(!grid) return;
  const k=String(key||''), i=k.indexOf('|'), name = i>=0 ? k.slice(i+1) : '', person = !!name && name!=='*' && !/^t\|/.test(k) && k!=='none';
  if(!keep){ const nav=W.querySelector('.sy-setnav'), on=nav && nav.querySelector('[data-setgo].on'); if(on && nav.scrollWidth>nav.clientWidth) nav.scrollLeft=Math.max(0, on.offsetLeft-(nav.clientWidth-on.offsetWidth)/2); }   // 휴대폰: 이름표 줄에서 고른 사람이 보이게 (2026-12-19)
  W.classList.toggle('pw-person', person); if(!person) return;
  if(!pwFrame || !grid.contains(pwFrame)){ pwFrame=document.createElement('div'); pwFrame.className='pw-fwrap'; pwFrame.innerHTML='<iframe title="그 사람의 할일" data-notip></iframe>'; grid.appendChild(pwFrame); }
  const fr=pwFrame.querySelector('iframe'); if(fr.dataset.as!==name){ fr.dataset.as=name; fr.title=name+' 님의 할일'; fr.src='group.html?my=1&embed=1&as='+encodeURIComponent(name)+'&t='+Date.now(); } }
//  그 안에서 과업 줄을 누르면 그 화면으로 (나의 할일 창과 같은 모양의 주소만 · js/menu.js) · 닫기 요청은 무시(창은 바깥 ×)
window.addEventListener('message', e=>{ const fr=pwFrame && pwFrame.querySelector('iframe'); if(!fr || e.source!==fr.contentWindow || !e.data || e.data.type!=='sy-my') return;
  if(e.data.ev==='go' && /^(?:[a-z][a-z0-9-]*\.html|document\/)(?:[?#].*)?$/.test(e.data.url||'')){ const R=document.getElementById('pwWin'); if(R) R.hidden=true; location.href=e.data.url; } });
function pwOpen(){ if(!pwTeams().length) return; pwPaint().open(); }   // 2026-12-19 단추가 팀장 · 관리자에게만 보이므로 「팀장만」 알림은 없앰
function pwRepaint(){ if(document.documentElement.classList.contains('sy-sorting')) return; const R=document.getElementById('pwWin'); if(R && !R.hidden){ if(!pwTeams().length){ R.hidden=true; return; } pwPaint(1); } }
document.addEventListener('click', e=>{ if(e.target.closest && e.target.closest('#pwBtn')) pwOpen(); });
//  ☰ 메뉴 「개인 업무 보기」 · 다른 화면에서 index.html#pw 로 오면 창을 엶 (2026-12-19) — 팀 · 멤버 자료가 올 때까지 잠깐 기다림
window.syPwOpen = () => pwOpen();
document.addEventListener('sy-teams', ()=>{ if(typeof renderDash==='function') renderDash(); });   // 팀장 · 관리자인지 알게 되면 「개인업무」 단추를 다시 (2026-12-19)
(function pwHash(){ if(location.hash!=='#pw') return; let n=0; const t=setInterval(()=>{ n++; if(pwTeams().length && typeof dashData!=='undefined' && dashData){ clearInterval(t); history.replaceState(null,'',location.pathname+location.search); pwOpen(); } else if(n>40){ clearInterval(t); history.replaceState(null,'',location.pathname+location.search); } }, 250); })();
window.addEventListener('hashchange', ()=>{ if(location.hash==='#pw'){ history.replaceState(null,'',location.pathname+location.search); pwOpen(); } });
document.addEventListener('change', e=>{ if(e.target.id==='pwTeamSel'){ pwTeam=e.target.value; pwOn=''; pwPaint(); } });
document.addEventListener('click', e=>{ const t=e.target.closest && e.target.closest('#pwWin [data-pwgo]'); if(!t) return; pwOn=t.dataset.pwgo; pwPaint(); });   // 「전체」 표의 이름 · 숫자 → 그 사람의 나의 할일
// 고객 요청 사안의 담당 고르기 (2026-12-18 · js/portal/04-notice-workers.js reqWho · 모든 종류): 담당이 다른 기록에 있는 종류(SY_REQ.via)는 그 기록을 고침 · 그 밖은 담당이 아직 없으면 공통 업무 배정과 같은 창(마감 · js/commonmgr.js cmwAsk) → 그 사람의 개인 업무
//  이미 맡은 사람이 있으면 그 개인 업무의 담당만 바꿈(마감 · 메모 그대로 · 기록에 남김) · 모두 빼면 배정을 되돌림(cmUnassign — 개인 업무는 삭제 표시) · 줄은 어느 경우에도 고객 요청 사안에 남음
document.addEventListener('sy-who', async e=>{ const ds=(e.detail||{}).ds||{}; if(ds.reqwho==null) return;
  const to=SY.names(e.detail.list), keys=(()=>{ try{ return JSON.parse(ds.keys||'[]'); }catch(_){ return []; } })(), cur=(()=>{ try{ return JSON.parse(ds.cur||'[]'); }catch(_){ return []; } })();
  if(to.join(',')===cur.join(',')) return;
  const V=SY_REQ.via(ds.reqwho);   // 담당이 다른 기록에 있는 종류(단체예약 신청 = 그 예약의 영업 담당) — 그 기록을 바로 고침 · 배정 창 · 개인 업무 없음 (js/common/15-req-owner.js)
  if(V){ try{ const it=await V.set(lastItems, keys, to); if(it && it.id) lastItems=[...lastItems.filter(x=>x.id!==it.id), it]; cmToast(`${V.what||'담당'}을 ${to.join(', ')} 님으로 정했습니다.`); dashSoon(200); }
    catch(er){ cmToast(`${V.what||'담당'}을 정하지 못했습니다: `+(er.code||er.message)); renderDash(); } return; }
  const T=ds.task && (lastItems||[]).find(x=>x.id===ds.task && !x.deleted);
  if(!T){ if(to.length) cmwAsk({...ds, cmwho:ds.reqwho}, to); return; }
  const me=(SY.user()||{}).name||'', at=new Date().toISOString();
  try{
    if(!to.length){ await cmUnassign({id:ds.reqwho, keys, what:ds.name||'', task:T.id, to:cur.join(', ')}); cmToast('담당을 뺐습니다.'); return; }
    const j=opsParse(T)||{kind:'task', log:[]}, d=SY.setOwners({...(j.d||{})}, to);
    const item={...T, owner:d.owner, history:JSON.stringify({...j, kind:'task', d, log:[...(j.log||[]), {at, by:me, what:`담당 바꿈 ${cur.join(', ')} → ${to.join(', ')} (고객 요청 사안)`}].slice(-60)})};
    await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item});
    lastItems=[...lastItems.filter(x=>x.id!==T.id), item];
    await cmPut(CM_ID, CM_TYPE, h=>{ const o=(h.done||{})[ds.reqwho]; if(!o || !keys.some(k=>o[k] && o[k].to)) return null; h.done={...h.done}; h.done[ds.reqwho]={...o}; keys.forEach(k=>{ if(o[k] && o[k].to) h.done[ds.reqwho][k]={...o[k], to:to.join(', ')}; }); return h; }, `담당 바꿈 ${ds.name||''} → ${to.join(', ')}`.slice(0,80)).catch(()=>{});
    if(ds.reqwho==='cancel') await cmCxOwner(keys, to.join(', ')).catch(()=>{});   // 취소 요청 화면의 담당자도 (2026-12-18)
    cmToast(`${to.join(', ')} 님으로 바꿨습니다.`); dashSoon(200);
  }catch(er){ cmToast('담당을 바꾸지 못했습니다: '+(er.code||er.message)); renderDash(); } });
// 고객 요청 사안 「단체예약 신청」 줄을 처음 누르면 영업 담당 묻기 (2026-12-19 운영팀 「처음 누른 사람이 있으면 영업 담당자를 누구로 할까요를 선택하는 창 · 누른 사람 이름을 우선 · 드롭다운으로 변경」)
//  그 예약에 영업 담당이 없을 때만 · 처음 값 = 누른 사람(관리자 계정이면 빈 값) · 후보 = 단체고객 응대를 볼 수 있는 팀(SY.teamPick · 관리자 계정 빠짐) · 「확인」 = 그 예약의 영업 담당으로 저장(SY_REQ.via('gapply').set) → 그 예약을 엶
//  담당이 정해지면 그 줄은 고객 요청 사안에서 빠짐(js/portal/02-dash-tasks.js gapply) · × · Esc · 바깥 = 닫기(열지 않음) · Ctrl · Shift 로 누르면(새 창) 묻지 않음
let gaPick=null;
function gaClose(){ const M=document.getElementById('gaModal'); if(M){ M.hidden=true; M.innerHTML=''; } gaPick=null; }
function gaAsk(keys, href, name){ const me=(SY.user()||{}).name||'', def=SY.noAdm([me]).length ? me : '', N=(typeof dashData!=='undefined' && dashData && dashData.names)||[], T=SY.teamPick(N, def, 'group.html');
  gaPick={keys, href};
  let M=document.getElementById('gaModal'); if(!M){ M=document.createElement('div'); M.id='gaModal'; M.className='cm-modal'; document.body.appendChild(M); }
  M.innerHTML = `<div class="cm-panel cmx-panel ga-panel" role="dialog" aria-modal="true" aria-labelledby="gaT" tabindex="-1"><h2 id="gaT">영업 담당자를 누구로 할까요?</h2><button type="button" class="win-x" data-gano title="닫기 (Esc)" aria-label="닫기">×</button>`
    + `<p class="cmx-what"><b>${SY.esc(name||'')}</b></p>`
    + `<div class="cal-f"><span class="cal-fl">영업 담당</span><select class="sy-sel" id="gaSel" aria-label="영업 담당"><option value="">담당 고르기</option>${T.names.map(n=>`<option value="${SY.esc(n)}"${n===def ? ' selected' : ''}>${SY.esc(n)}</option>`).join('')}${T.more}</select></div>`
    + `<p class="err" id="gaErr"></p><div class="cm-btns win-top"><button type="button" class="btn primary" id="gaOk">확인</button></div></div>`;
  M.hidden=false; M.querySelector('#gaSel').focus(); }
document.addEventListener('click', e=>{ if(e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const a=e.target.closest && e.target.closest('.dreq li.cmx > a[href]'); if(!a) return;
  const ck=a.parentElement.querySelector('input[data-cmx="gapply"]'); if(!ck) return;
  let keys=[]; try{ keys=JSON.parse(ck.dataset.keys||'[]'); }catch(_){}
  if(SY_REQ.owners(lastItems, 'gapply', keys).length) return;   // 이미 담당이 있으면 바로 엶
  e.preventDefault(); gaAsk(keys, a.getAttribute('href'), ck.dataset.name||''); });
document.addEventListener('keydown', e=>{ const M=document.getElementById('gaModal'); if(e.key==='Escape' && M && !M.hidden){ e.preventDefault(); gaClose(); } });
document.addEventListener('click', async e=>{ const M=document.getElementById('gaModal'); if(!M || M.hidden || !M.contains(e.target)) return;
  if(e.target===M || e.target.closest('[data-gano]')){ gaClose(); return; }
  const ok=e.target.closest('#gaOk'); if(!ok || !gaPick) return; const P=gaPick, sel=M.querySelector('#gaSel'), err=M.querySelector('#gaErr'), to=sel.value && sel.value!=='__allteam' ? sel.value : '';
  err.textContent=''; if(!to){ err.textContent='영업 담당을 골라 주세요.'; sel.focus(); return; }
  ok.disabled=true;
  try{ const it=await SY_REQ.via('gapply').set(lastItems, P.keys, [to]); if(it && it.id) lastItems=[...lastItems.filter(x=>x.id!==it.id), it];
    gaClose(); location.href=P.href; }
  catch(er){ ok.disabled=false; err.textContent=er.code==='bad_key' ? SY.authFail() : '정하지 못했습니다: '+(er.code||er.message); } });
// ▣ js/portal/07-mailfwd.js — 첫 화면 「고객 요청 사안」의 메일 포워딩 줄 (2026-12-23 · 메일 포워딩 화면 mailfwd.html · 자료는 js/mailfwdlib.js SY_MF)
//  처리 전인 메일 포워딩 한 줄씩 · 모두에게 보임(고객 요청 사안은 보이는 사람의 제한이 없는 대시보드 · 2026-12-23 운영팀) · 생성일 = 보낸 날 · 오른쪽 = 담당 = 포워딩 대상(누구나 여기서 바꿈 — 메일 포워딩 화면의 대상도 같이 바뀜 · 2026-12-23 운영팀 「고객 요청 사안에서도 · 메일 포워딩에서도 담당 변경」 · 내가 대상이면 초록 · 2026-12-23 운영팀 「포워딩 받는 사람이 담당자로」)
//  앞 체크는 누구나 (2026-12-23 운영팀 「모두가 체크를 할 수 있도록 · 막아둘 필요는 없어」 · 예전에는 포워딩 대상만)
//  이름을 누르면 메일 포워딩 화면의 그 메일(본문 · 누가 처리했나 · mailfwd.html?open=) · 앞 체크 → 「처리 완료할까요?」 → 메일 전체가 처리 완료(d.done[내 이름]) → 모든 대상자의 이 칸에서 빠지고 보낸 사람 화면에 「처리 완료」
//  켜기 · 끄기 · 이름은 고객 요청 사안 › 관리 (commondb rules 의 mailfwd · js/common/06-auto.js SY_AUTO 의 mailfwd 줄)
function mfReqRows(me, mem){
  if(typeof SY_MF==='undefined' || !me || !lastItems || !cmOn('mailfwd')) return [];
  mfSyncSoon(); const R=cmRule('mailfwd'), title=R.title||'메일 포워딩';
  return SY_MF.pending(lastItems, me).map(x=>{ const d=x.d, made=SY.atYmd(d.at||x.r.saved||'')||opsToday(), name=`${title} · ${d.title||'(제목 없음)'}`, T=SY_MF.to(d), mine=T.includes(me);
    const h = `<li class="drec cmx mfx"><label class="cmx-ck" title="체크하면 처리 완료"><input type="checkbox" data-mfck="${esc(x.r.id)}" data-name="${esc(name)}" data-made="${esc(made)}" aria-label="${esc(name)} 처리 완료"></label>`
      + `<a href="mailfwd.html?open=${encodeURIComponent(x.r.id)}" title="${esc(name)} (메일 열기)"><span class="dr-h">${pwSrcTag('mailfwd')}<b>${esc(pwName('mailfwd', name))}</b></span>`
      + `<span class="dr-t cmx-made">생성일 ${esc(SY.dateDisp(made))}</span></a>`
      + ((mem||[]).length ? SY.whoBtn({sel:T, names:[...new Set([...mem, ...T])].sort((a,b)=>a.localeCompare(b,'ko')), def:'담당 없음', need:1, cls:'cmx-who dwho'+(mine ? ' me' : ''), title:'담당 (포워딩 대상) 변경 · '+(T.join(', ')||'없음'), attrs:`data-mfreqwho="${esc(x.r.id)}" aria-label="${esc(name)} 담당"`})
        : `<span class="cmx-who dwho dwho-ro${mine ? ' me' : ''}" title="담당 (포워딩 대상) · ${esc(T.join(', ')||'없음')}">${esc(T.length>1 ? `${T[0]} 외 ${T.length-1}` : (T[0]||'담당 없음'))}</span>`) + `</li>`;
    return {made, at:String(d.at||''), name, h}; }); }
//  나의 할일 › 운영 과업 줄 맞추기 (js/mailfwdlib.js sync · 2026-12-23 운영팀 「담당이 올라가면 나의 할일 › 운영에」) — 고객 요청 사안을 그릴 때마다 잠깐 뒤 · 맞으면 아무것도 안 함
let mfSyncT=0;
function mfSyncSoon(){ clearTimeout(mfSyncT); mfSyncT=setTimeout(async()=>{ const me=(getUser()||{}).name||''; if(!me || !lastItems) return;
  const L=await SY_MF.sync(lastItems, me).catch(()=>[]); if(!L.length) return;
  lastItems=[...lastItems.filter(x=>!L.some(s=>s.id===x.id)), ...L]; renderDash(); }, 400); }
function mfckClose(){ const M=document.getElementById('mfckModal'); if(M){ M.hidden=true; M.innerHTML=''; } document.querySelectorAll('[data-mfck]:checked').forEach(x=>{ x.checked=false; }); }
document.addEventListener('change', e=>{ const t=e.target; if(!t.matches || !t.matches('[data-mfck]') || !t.checked) return;
  let M=document.getElementById('mfckModal'); if(!M){ M=document.createElement('div'); M.id='mfckModal'; M.className='cm-modal'; document.body.appendChild(M); }
  M.dataset.id=t.dataset.mfck;
  M.innerHTML = `<div class="cm-panel cmx-panel" role="dialog" aria-modal="true" aria-labelledby="mfckT" tabindex="-1"><h2 id="mfckT">처리 완료할까요?</h2><button type="button" class="win-x" data-mfckno title="닫기 (Esc)" aria-label="닫기">×</button>`
    + `<p class="cmx-what"><b>${esc(t.dataset.name||'')}</b><span>생성일 ${esc(SY.dateDisp(t.dataset.made||''))}</span></p>`
    + `<p class="err" id="mfckErr"></p><div class="cm-btns win-top"><button type="button" class="btn-sm" id="mfckOk">처리 완료</button></div></div>`;
  M.hidden=false; M.querySelector('.cmx-panel').focus(); });
document.addEventListener('keydown', e=>{ const M=document.getElementById('mfckModal'); if(e.key==='Escape' && M && !M.hidden){ e.preventDefault(); mfckClose(); } });
document.addEventListener('click', async e=>{ const M=document.getElementById('mfckModal'); if(!M || M.hidden || !M.contains(e.target)) return;
  if(e.target===M || e.target.closest('[data-mfckno]')){ mfckClose(); return; }
  const ok=e.target.closest('#mfckOk'); if(!ok) return; const me=(getUser()||{}).name||'', r=(lastItems||[]).find(x=>x.id===M.dataset.id);
  if(!r || !me){ M.querySelector('#mfckErr').textContent='메일을 찾지 못했습니다. 화면을 새로 고쳐 주세요.'; return; }
  ok.disabled=true; ok.textContent='처리하는 중…';
  try{ const s=await SY_MF.setDone(r, me, true); lastItems=[...lastItems.filter(x=>x.id!==s.id), s]; mfckClose(); renderDash(); }
  catch(err){ ok.disabled=false; ok.textContent='처리 완료'; M.querySelector('#mfckErr').textContent = err.code==='bad_key' ? SY.authFail() : '처리하지 못했습니다: '+(err.message||''); } });
// 고객 요청 사안에서 담당(포워딩 대상) 바꾸기 — 메일 포워딩 줄의 d.to 를 바꿈 (그사이 바뀌었으면 최신 줄 위에 다시 · SY_MF.change) · 한 명 이상 (2026-12-23)
document.addEventListener('sy-who', async e=>{ const D=e.detail||{}; if(!D.ds || !D.ds.mfreqwho) return; const me=(getUser()||{}).name||'', to=SY.names(D.list), r=(lastItems||[]).find(x=>x.id===D.ds.mfreqwho);
  if(!r || !to.length){ renderDash(); return; }
  try{ const s=await SY_MF.change(r, j=>{ if(SY.names(j.d.to).join(',')===to.join(',')) return null; j.d.to=to; j.log=[...(j.log||[]), {at:new Date().toISOString(), by:me, what:'포워딩 대상 '+to.join(', ')}].slice(-60); return j; });
    if(s && s.id) lastItems=[...lastItems.filter(x=>x.id!==s.id), s]; if(typeof cmToast==='function') cmToast(`담당을 ${to.join(', ')} 님으로 정했습니다.`); }
  catch(err){ if(typeof cmToast==='function') cmToast(err.code==='bad_key' ? SY.authFail() : '담당을 바꾸지 못했습니다: '+(err.message||'')); }
  renderDash(); });
