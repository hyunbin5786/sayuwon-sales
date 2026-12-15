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
  if(u){
    $('#whoName').textContent = `👤 ${u.name}`; $('#whoName').title = `사번 ${u.emp}`;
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
$('#logoutBtn').onclick=()=>{
  if(!confirm('로그아웃할까요? 다음 사람이 이름과 전화번호로 다시 로그인합니다.')) return;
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
function paintMembers(){
  const u=getUser()||{};
  const q=(($('#mQ')||{}).value||'').trim().toLowerCase(), qd=q.replace(/\D/g,''); mFilterPaint(!!q);
  const L=members.filter(m=>{ const t=opsTeamsOf(teamH, m.name); if(!q && (mTF==='__none' ? t.length : (mTF && !t.includes(mTF)))) return false;   // 팀 여럿이면 그 팀들 어디서나 보임 (2026-12-04)
      return !q || String(m.name||'').toLowerCase().includes(q) || String(m.emp||'').toLowerCase().includes(q) || (qd.length>=3 && String(m.phone||'').replace(/\D/g,'').includes(qd)); })
    .sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''), 'ko'));
  $('#memberHint').textContent = members.length ? (L.length===members.length ? `${members.length}명` : `${L.length} / ${members.length}명`) : '';
  if(members.length && !L.length){ $('#memberList').innerHTML='<tr><td colspan="10" class="hint">맞는 멤버가 없습니다.</td></tr>'; return; }
  $('#memberList').innerHTML = L.map(m=>`<tr class="${m.emp===u.emp?'me':''}"><td>${esc(m.name)}</td><td>${/^NEW-/.test(m.emp) ? `<input class="mphone memp miss" data-memp="${esc(m.emp)}" placeholder="사번 입력" maxlength="20" title="담당 고르기에서 이름만 만든 멤버 · 사번을 넣고 Enter (같은 이름 · 연락처로 사번만 바뀜)">` : esc(m.emp)}</td><td>${teamSel(m.name)}</td><td>${roleSel(m.name)}</td><td><input class="mphone${SY.telBlank(m.phone) || !String(m.phone||'').trim() ? ' miss' : ''}" type="tel" data-tel data-mphone="${esc(m.emp)}" value="${esc(m.phone||'')}" inputmode="tel" placeholder="010-0000-0000" maxlength="20" title="고치고 Enter 또는 다른 곳을 누르면 저장"></td>${wmCells(m.name)}${untilCell(m.name)}<td class="r"><button type="button" class="btn-sm del" data-mdel="${esc(m.emp)}" data-mname="${esc(m.name)}">빼기</button></td></tr>`).join('')
    || '<tr><td colspan="10" class="hint">아직 멤버가 없습니다. 위에서 추가하면 그때부터 로그인할 때 이름 · 전화번호(또는 사번)를 확인합니다.</td></tr>';
  SY.enhanceDates($('#memberList'));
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
//  설정 창 — 팀 목록
let tmD=null;   // {teams:[{id, name, lead}], was} · lead = 팀장 이름 (2026-12-03 운영팀 「팀마다 팀장 지정 · 권한은 나중에」 — 지정만)
const tmSnap = () => JSON.stringify((tmD && tmD.teams || []).map(t=>[t.id, t.name.trim(), t.lead||'']));
const tmNewId = () => 't'+Math.random().toString(36).slice(2,8).replace(/[^a-z0-9]/g,'0').padEnd(6,'0');
function tmPaint(){ if(!tmD) return; const cnt = id => members.filter(m=>opsTeamsOf(teamH, m.name).includes(id)).length;
  const S=SY.settings({id:'teamSet', sections:[{key:'team', label:'팀', html:
    `<div class="tm-list">${tmD.teams.map((t,i)=>`<div class="tm-row"><input class="tm-name" data-tmi="${i}" value="${esc(t.name)}" maxlength="20" placeholder="팀 이름" aria-label="팀 이름">${tmLeadSel(t, i)}<span class="tm-cnt">${cnt(t.id)}명</span>`
      + `<button type="button" class="btn-sm" data-tmup="${i}" title="위로"${i?'':' disabled'}>위로</button><button type="button" class="tm-x" data-tmx="${i}" title="이 팀 빼기" aria-label="${esc(t.name||'팀')} 빼기">×</button></div>`).join('') || '<p class="hint">팀이 없습니다.</p>'}</div>`
    + `<div class="sy-setrow"><button type="button" class="btn-sm primary" id="tmAdd">＋ 팀 추가</button></div><p class="err" id="tmErr"></p>`}]});
  tmDirty(); return S; }
const tmDirty = () => { const b=$('#tmSave'); if(b && tmD) b.classList.toggle('dirty', tmSnap()!==tmD.was); };
//  팀장 고르기 = 그 팀 멤버 (가나다) · 예전에 정한 사람이 그 팀에서 빠졌어도 그 이름 한 줄
const tmLeadSel = (t, i) => { const N=members.filter(m=>opsTeamsOf(teamH, m.name).includes(t.id)).map(m=>String(m.name||'')).sort((a,b)=>a.localeCompare(b,'ko')); if(t.lead && !N.includes(t.lead)) N.unshift(t.lead);
  return `<select class="sy-sel tm-lead" data-tml="${i}" aria-label="${esc(t.name||'팀')} 팀장"><option value="">팀장 없음</option>${N.map(n=>`<option value="${esc(n)}"${n===t.lead?' selected':''}>${esc(n)}</option>`).join('')}</select>`; };
document.addEventListener('change', e=>{ const i=e.target.dataset && e.target.dataset.tml; if(i==null || !tmD) return; tmD.teams[+i].lead=e.target.value; tmDirty(); });
function tmOpen(){ tmD={teams:opsTeams(teamH).map(t=>({id:t.id, name:t.name, lead:t.lead||''}))}; tmD.was=tmSnap();
  SY.settings({id:'teamSet', title:'멤버 설정', top:'<button type="button" class="btn-sm primary" id="tmSave">저장</button>', active:'team',
    onClose:()=>{ if(tmD && tmSnap()!==tmD.was && !confirm('저장하지 않은 수정이 있습니다. 닫을까요?')) return false; tmD=null; }});
  tmPaint().open('team'); }
$('#teamBtn').addEventListener('click', async ()=>{ if(!teamH) await teamLoad(); tmOpen(); });
//  근무 기본 (2026-12-09 운영팀 「사람 근무유형 · 팀별 기본 구분 — 멤버관리에서도 넣고 근무 화면에서도」): 멤버마다 기본 구분 · 근무유형 · 근무 요일 창 — 근무일정표와 같은 창 (js/workmem.js SY_WM)
// ===================== 유효기간 (2026-12-12 운영팀 「단기직원들과 같은 경우 유효기간도 · 있음과 없음 · 있으면 언제까지 · 각 개인마다」 · 「기한이 지나면 저절로 멤버에서 빠짐」 · 누구나 고침) =====================
//  저장 = 팀 설정 줄 teamdb 의 until {이름:'YYYY-MM-DD'} (그 날까지 멤버 · 서버 코드 · 멤버 표는 그대로) — 표의 「유효기간」 칸: 없음 / 있음 + 날짜(방문일 방식 날짜 칸) · 고르면 바로 저장
//  그 날이 지나면(다음 날부터) 저절로 빼기 = memberSweep: 첫 화면을 열 때(대시보드가 자료를 받을 때) · 멤버관리를 열 때 「빼기」와 같은 서버 동작(memberDel · 지운 표시)으로 뺌 · 뺀 사람의 until 은 지움
//   그 사람이 담당인 것이 남아 있으면 서버가 빼기를 거절함 → 멤버에 남고 칸에 「기한 지남」 — 사람이 「빼기」로 담당을 넘기고 뺌 · 거절된 사람은 이 탭에서 그날 다시 시도하지 않음
const untilOf = (h, name) => { const v=String(((h && h.until)||{})[name]||''); return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ''; };
const untilOpen = new Set();   // 「있음」을 골랐지만 아직 날짜를 안 넣은 사람 (이 화면에서만)
const untilCell = name => { const v=untilOf(teamH, name), on=!!v || untilOpen.has(name), past=!!v && v<opsToday();
  return `<td class="muntil"><span class="muntil-w"><select class="sy-sel" data-muntil="${esc(name)}" aria-label="${esc(name)} 유효기간"><option value="">없음</option><option value="1"${on ? ' selected' : ''}>있음</option></select>${on ? `<input type="date" data-muntild="${esc(name)}" value="${esc(v)}" aria-label="${esc(name)} 유효기간 날짜">` : ''}${past ? '<span class="muntil-x">기한 지남</span>' : ''}</span></td>`; };
$('#memberList').addEventListener('change', async e=>{ const t=e.target, d=t.dataset||{};
  if(d.muntil!=null){ const name=d.muntil;
    if(t.value){ untilOpen.add(name); paintMembers(); const b=$('#memberList').querySelector(`[data-muntild="${CSS.escape(name)}"]`), x=b && (b.closest('.muntil-w').querySelector('input:not([type=date]),button')||b); if(x) x.focus(); return; }
    untilOpen.delete(name); if(!untilOf(teamH, name)){ paintMembers(); return; }
    try{ await teamPut(h=>{ if(h.until) delete h.until[name]; }, `${name} 유효기간 없음`); teamMsg(''); }catch(err){ teamMsg(err && err.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다. 다시 골라 주세요.'); }
    paintMembers(); return; }
  if(d.muntild!=null){ const name=d.muntild, v=String(t.value||''); if(!/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
    if(v<opsToday()){ teamMsg('유효기간은 오늘이나 그 뒤 날짜로 넣어 주세요.'); paintMembers(); return; }
    if(v===untilOf(teamH, name)) return;
    try{ await teamPut(h=>{ h.until={...(h.until||{}), [name]:v}; }, `${name} 유효기간 ${v}`); untilOpen.delete(name); teamMsg(''); }catch(err){ teamMsg(err && err.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다. 다시 넣어 주세요.'); }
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
const wmCells = name => window.SY_WM && SY_WM.cells && wmH ? SY_WM.cells(name, (wmH.by||{})[name], wmH, opsWmTypes(wmH), teamH, opsWorkPos(wcfgH||{})).replace(/<td>/g, '<td class="mwm">') : '<td class="mwm"></td><td class="mwm"></td><td class="mwm"></td>';
$('#memberList').addEventListener('change', async e=>{ const t=e.target, d=t.dataset||{}; if(d.wmpos==null && d.wmtype==null && d.wmday==null) return; if(!window.SY_WM) return;
  const name = d.wmday!=null ? d.wmday.split('|')[0] : (d.wmpos!=null ? d.wmpos : d.wmtype), v=t.value, on=t.checked, w = d.wmday!=null ? +d.wmday.split('|')[1] : 0;
  t.disabled=true;
  try{ wmH=await SY_WM.setOne(name, o=>{ if(d.wmpos!=null){ if(v==='__off') o.off=1; else { delete o.off; o.pos=v || opsWmTeamPos(wmH, teamH, name); } } else if(d.wmtype!=null) o.type=v || opsWmTeamType(wmH, teamH, name); else {   /* 팀 기본과 같은 것을 골라도 자기 값으로 남김 (2026-12-12) */ const S=new Set(Array.isArray(o.days) ? o.days : (opsWmTeamDays(wmH, teamH, name)||[0,1,2,3,4,5,6])); if(on) S.add(w); else S.delete(w); o.days=[...S]; } }); teamMsg(''); }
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
document.addEventListener('input', e=>{ const i=e.target.dataset && e.target.dataset.tmi; if(i==null || !tmD) return; tmD.teams[+i].name=e.target.value; tmDirty(); });
document.addEventListener('click', e=>{ if(!tmD || !e.target.closest('#teamSet')) return;
  const up=e.target.closest('[data-tmup]'), x=e.target.closest('[data-tmx]');
  if(e.target.closest('#tmAdd')){ tmD.teams.push({id:tmNewId(), name:''}); tmPaint(); const L=document.querySelectorAll('#teamSet .tm-name'); if(L.length) L[L.length-1].focus(); return; }
  if(up){ const i=+up.dataset.tmup; if(i>0){ const T=tmD.teams; [T[i-1], T[i]]=[T[i], T[i-1]]; tmPaint(); } return; }
  if(x){ tmD.teams.splice(+x.dataset.tmx, 1); tmPaint(); return; }
  if(e.target.closest('#tmSave')) tmSave(); });
$('#mTeamF').addEventListener('change', e=>{ mTF=e.target.value; $('#mQ').value=''; paintMembers(); });
$('#mQ').addEventListener('input', ()=>paintMembers());
async function tmSave(){ if(!tmD) return; const err=$('#tmErr'), T=tmD.teams.map(t=>({id:t.id, name:t.name.trim().replace(/\s+/g,' '), ...(t.lead ? {lead:t.lead} : {})})).filter(t=>t.name);
  const dup=T.find((t,i)=>T.findIndex(z=>z.name===t.name)!==i); if(dup){ err.textContent=`「${dup.name}」 팀이 둘 있습니다.`; return; }
  const gone=opsTeams(teamH).filter(t=>!T.some(z=>z.id===t.id)), n=members.filter(m=>{ const M=opsTeamsOf(teamH, m.name); return M.length && M.every(id=>gone.some(t=>t.id===id)); }).length;   // 남는 팀이 없는 사람만 「팀 없음」
  if(n && !confirm(`${gone.map(t=>`「${t.name}」`).join(' · ')} 팀을 빼면 그 팀 멤버 ${n}명은 「팀 없음」이 됩니다. 저장할까요?`)) return;
  const b=$('#tmSave'); b.disabled=true; err.textContent='';
  try{ const was=opsTeams(teamH), what=[...T.filter(t=>!was.some(z=>z.id===t.id)).map(t=>`더함 ${t.name}`), ...gone.map(t=>`뺌 ${t.name}`), ...T.filter(t=>{ const o=was.find(z=>z.id===t.id); return o && o.name!==t.name; }).map(t=>`이름 ${opsTeamName(teamH, t.id)} → ${t.name}`), ...T.filter(t=>{ const o=was.find(z=>z.id===t.id); return o && (o.lead||'')!==(t.lead||''); }).map(t=>`팀장 ${t.name} ${t.lead||'없음'}`)].join(' · ') || '순서';
    await teamPut(h=>{ h.teams=T; }, '팀 목록 · '+what); tmD.teams=T; tmD.was=tmSnap(); tmPaint(); paintMembers(); const ok=$('#tmErr'); ok.textContent='저장했습니다.'; ok.style.color='var(--pine)'; }
  catch(e){ err.textContent = e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||''); }
  finally{ b.disabled=false; } }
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
  $('#mAddDays').innerHTML=[1,2,3,4,5,6,0].map(w=>`<label class="wm-dw"><input type="checkbox" data-madday="${w}" checked><span>${SY.DOW[w]}</span></label>`).join(''); mAddDaysSet=false;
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
      try{ wmH=await SY_WM.setOne(name, o=>{ o.pos=pv; o.type=yv; o.days=dv; }); }catch(_){ teamMsg(`${name} 님은 추가했지만 근무 기본을 저장하지 못했습니다. 표에서 골라 주세요.`); } }
    mAddClose(); paintMembers();
  } finally { btn.disabled=false; } });
// 멤버 연락처 고치기 (2026-11-24): 표의 칸을 고치고 Enter 또는 다른 곳을 누르면 저장 (분실물 습득 접수 때 습득자 연락처로 자동)
document.addEventListener('keydown', e=>{ if(e.key==='Enter' && e.target.matches && e.target.matches('input[data-mphone]')){ e.preventDefault(); e.target.blur(); } });
//  빈 사번 · 연락처 칸 = 빨간 바탕(.miss · 단체 예약의 빈 칸과 같은 모양 · css/portal.css) — 치는 대로 바로 없어짐 · 010- 만 든 값은 빈 것 (2026-12-04 운영팀 「밑에 글씨로 쓰지 말고 입력칸을 단체예약처럼 빨간색 배경으로」)
document.addEventListener('input', e=>{ const p=e.target; if(!p.matches || !p.matches('#memberList input[data-mphone], #memberList input[data-memp]')) return;
  const v=String(p.value||'').trim(); p.classList.toggle('miss', !v || (p.dataset.mphone!=null && SY.telBlank(v))); });
document.addEventListener('change', async e=>{ const p=e.target.closest && e.target.closest('input[data-mphone]'); if(!p) return;
  const emp=p.dataset.mphone, phone=SY.telBlank(p.value) ? '' : SY.fmtPhone(p.value.trim()), cur=(members.find(m=>m.emp===emp)||{}).phone||'';
  if(phone===cur){ p.value=phone; return; }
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
function mhClose(force){ if(!mhD) return; if(mhD.busy) return; if(!force && Object.keys(mhD.sel).some(mhDone) && !confirm('고른 것을 버리고 닫을까요?\n아무것도 바뀌지 않습니다.')) return; mhD=null; $('#mHandModal').hidden=true; }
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
    if(!confirm(`담당 ${picked.length}건을 넘기고 ${D.name}(${D.emp}) 님을 멤버에서 뺄까요?${D.emp===u.emp?'\n본인입니다. 빼면 다음 로그인부터 들어올 수 없습니다.':''}`)) return; }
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
  if(!confirm(`${name}(${emp}) 님을 멤버에서 뺄까요?${self?'\n본인입니다. 빼면 다음 로그인부터 들어올 수 없습니다.':''}`)) return;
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


