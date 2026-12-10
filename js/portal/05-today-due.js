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
if($('#dashQ')) $('#dashQ').addEventListener('input', ()=>renderDash());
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
