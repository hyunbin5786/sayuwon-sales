// ===== 분실물 찾기 · 더한 동작 (lost.html · 2026-12-27 QA) — 저장 안 한 수정 표시 · 닫을 때 묻기 · 삭제된 분실물 되살리기 · 주소의 ?open 정리 =====
// 공통 엔진 js/opsboard.js(사고 · 재고 · 스마트스토어가 같이 씀)는 그대로 두고, 그 엔진의 이름(openEdit · delRow · form · editRow · rows · pull · putRow · user · P)을 이 화면에서만 감싸 씀 — 이 파일은 opsboard.js · lostm.js 다음에 읽음
(function(){
  const $=s=>document.querySelector(s), M=$('#editModal'), SAVE=$('#eSave');

  // ---------- 1. 저장하지 않은 수정: 「저장」 노란 점 (헌법 여섯) · 고친 채 닫으면 묻기 ----------
  //  창을 열 때의 칸 값(base)과 지금 칸 값(form)을 견줌 — 빈 값 · 없는 값은 같은 것으로 봄 · 사진은 목록 그대로 견줌
  let base='';
  const norm = o => JSON.stringify(Object.keys(o||{}).sort().filter(k=>{ const v=o[k]; return !(v==null || v==='' || v===false || (Array.isArray(v) && !v.length)); }).map(k=>[k, o[k]]));
  const dirty = () => !M.hidden && !SAVE.hidden && norm(form)!==base;
  const paint = () => SAVE.classList.toggle('dirty', dirty());
  const open0=openEdit; openEdit=function(){ const r=open0.apply(this, arguments); base=norm(form); paint(); return r; };
  const paint0=paintForm; paintForm=function(){ const r=paint0.apply(this, arguments); setTimeout(paint, 0); return r; };   // 사진을 올리거나 뺀 뒤 · 구분을 바꾼 뒤
  ['input','change','click','focusout'].forEach(ev=>M.addEventListener(ev, ()=>setTimeout(paint, 0)));
  new MutationObserver(()=>{ if(M.hidden) SAVE.classList.remove('dirty'); }).observe(M, {attributes:true, attributeFilter:['hidden']});
  async function tryClose(){ if(!$('#askModal').hidden) return;   // 확인 창이 이미 떠 있음 (확인 창은 엔진 · 공통 SY.yes 가 같이 쓰는 #askModal — Esc 로 닫혀도 남는 표시가 없게 창으로만 봄)
    if(!dirty()){ M.hidden=true; return; }
    if(await SY.yes('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기')) M.hidden=true; }
  $('#eCancel').onclick=tryClose;   // × · Esc (Esc 는 공통 js/common/24-esc-top.js 가 × 를 대신 누름)
  window.addEventListener('mousedown', e=>{ if(e.target!==M || !dirty()) return; e.stopPropagation(); tryClose(); }, true);   // 창 바깥(어두운 곳)을 눌러도 — 엔진의 「바깥 누르면 닫기」보다 먼저 받음

  // ---------- 2. 주소의 ?open=기록 은 한 번만 (엔진이 읽어 둔 뒤 주소에서 뺌 — 새로 고쳐도 그 창이 또 열리지 않게) ----------
  try{ const u=new URL(location.href); if(u.searchParams.has('open')){ u.searchParams.delete('open'); history.replaceState(history.state, '', u.pathname+u.search+u.hash); } }catch(_){}

  // ---------- 3. 삭제된 분실물 · 되살리기 (2026-12-27 · 운영팀 「삭제해도 되살릴 수 없는 곳은 삭제된 목록 + 되살리기」) ----------
  //  지울 때: 그 기록의 수정 기록에 「[삭제]」(지운 사람)를 먼저 남기고 엔진의 삭제(서버 del = deleted 칸에 일시) — 줄은 지우지 않음(철칙 2)
  //  되살리기: 서버 put 이 지운 표시를 걷음(단체 화면의 되살리기와 같음) · 수정 기록에 「[되살림]」 · 로그인한 사람만(지우기와 같게)
  const del0=delRow; delRow=async function(row){
    try{ if(row && row.r && row.r.id){ const log=[...(row.log||[]), {at:new Date().toISOString(), by:user.name||'', what:'[삭제]'}].slice(-60);
      await SY.call({action:'put', item:{...row.r, history:JSON.stringify({kind:P, d:row.d, log})}}); } }catch(_){}   // 못 남겨도 삭제는 그대로
    return del0.apply(this, arguments); };
  const TM=$('#trashModal'); if(!TM || GUEST){ const b=$('#trashBtn'); if(b) b.hidden=true; return; }
  let items=null, err='', busy=false;
  const histOf = r => { try{ return JSON.parse(r.history||'{}')||{}; }catch(_){ return {}; } };
  const stamp = at => SY.atStamp ? SY.atStamp(at) : String(at||'').slice(0,16).replace('T',' ');
  function draw(){
    if(items==null){ $('#trashBody').innerHTML = err ? `<tr><td colspan="7" class="empty">${SY.esc(err)}</td></tr>` : SY.skel('table', 4, {cols:7, label:'삭제된 분실물을 불러오는 중'}); $('#trashSum').textContent=''; return; }
    const list=items.map(r=>{ const h=histOf(r), d=h.d||{}, e=[...(h.log||[])].reverse().find(x=>x.what==='[삭제]'); return {r, d, by:e?e.by:''}; })
      .sort((a,b)=>String(b.r.deleted).localeCompare(String(a.r.deleted)));
    $('#trashSum').textContent = `${list.length}건`;
    $('#trashBody').innerHTML = list.map(o=>`<tr><td>${SY.esc(stamp(o.r.deleted))}</td><td>${SY.esc(o.by)}</td><td>${SY.esc(lostKind(o.d)==='습득' ? '습득' : '신고')}</td><td>${SY.esc(opsDateLabel(o.d.date))}</td><td><b>${SY.esc(o.d.item||'(물품 없음)')}</b></td><td>${SY.esc(lostStatus(o.d))}</td><td><button type="button" class="btn sm" data-tback="${SY.esc(o.r.id)}">되살리기</button></td></tr>`).join('')
      || `<tr><td colspan="7" class="empty">삭제된 분실물이 없습니다.</td></tr>`;
  }
  async function openTrash(){ TM.hidden=false; items=null; err=''; draw();
    try{ const j=await SY.call({action:'deleted'}); items=(j.items||[]).filter(r=>r.callType===OPS_TYPES[P]); }
    catch(e){ err='불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.'; }
    draw(); }
  async function back(id){ const r=(items||[]).find(x=>x.id===id); if(!r || busy) return;
    const d=histOf(r).d||{};
    if(!(await SY.yes(`「${d.item||'(물품 없음)'}」 ${lostKind(d)==='습득' ? '습득' : '신고'} 기록을 되살릴까요?`, '되살리기'))) return;
    busy=true;
    try{ const h=histOf(r), log=[...(h.log||[]), {at:new Date().toISOString(), by:user.name||'', what:'[되살림]'}].slice(-60);
      await SY.call({action:'put', item:{...r, deleted:'', history:JSON.stringify({...h, log})}});   // base 없이 = 서버가 지운 표시를 걷고 저장 (worker.js put)
      items=items.filter(x=>x.id!==id); draw(); SY.toast('되살렸습니다.', 2600); pull(); }
    catch(e){ SY.toast('되살리지 못했습니다. 잠시 뒤 다시 눌러 주세요.', 2600); }
    busy=false; }
  $('#trashBtn').onclick=openTrash;
  $('#trashX').onclick=()=>{ TM.hidden=true; };
  $('#trashBody').addEventListener('click', e=>{ const b=e.target.closest('[data-tback]'); if(b) back(b.dataset.tback); });
  TM.addEventListener('mousedown', e=>{ if(e.target===TM) TM.hidden=true; });
})();
