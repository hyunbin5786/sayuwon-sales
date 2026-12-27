// ▣ js/accident/07-trash.js — 삭제된 사고 · 되살리기 (사고 목록의 쓰레기통) · 지울 때 수정 기록에 「[삭제]」 · 삭제 확인 창 글자 되돌리기
// 2026-12-27 QA · 운영팀 「삭제해도 되살릴 수 없는 곳은 「삭제된 ○○」 목록 + 되살리기」 — 분실물(js/lostx.js)과 같은 방식 · 서버 · 표는 그대로
//  지울 때: 그 기록의 수정 기록에 「[삭제]」(지운 사람)를 먼저 남기고 공통 엔진의 삭제(서버 del = deleted 칸에 일시 · 줄은 지우지 않음 · 철칙 2)
//  되살리기: 서버 put 이 지운 표시를 걷음 · 수정 기록에 「[되살림]」 · 로그인한 사람만(사고 목록이 로그인한 사람만 보이므로). 지울 때 끝낸 추후과업은 그대로 끝난 채
document.addEventListener('DOMContentLoaded', ()=>{ if(ACC_GUEST) return;
  const $1=id=>document.getElementById(id);
  // 공통 엔진(opsboard.js)의 삭제 확인은 단추 글자를 다시 정하지 않음 — 그 사이 「닫기」 · 「지우기」 물음(SY.yes)이 떴으면 그 글자가 남으므로 늘 「삭제」로
  const ask0=askDelete; askDelete=function(){ const y=$1('askYes'), t=$1('askTitle'); if(y) y.textContent='삭제'; if(t) t.textContent='확인'; return ask0.apply(this, arguments); };
  const del0=delRow; delRow=async function(row){
    try{ if(row && row.r && row.r.id){ const log=[...(row.log||[]), {at:new Date().toISOString(), by:accMe(), what:'[삭제]'}].slice(-60);
      await SY.call({action:'put', item:{...row.r, history:JSON.stringify({kind:P, d:row.d, log})}}); } }catch(_){}   // 못 남겨도 삭제는 그대로
    return del0.apply(this, arguments); };
  const TM=$1('accTrashModal'); if(!TM) return;
  let items=null, err='', busy=false;
  const histOf = r => { try{ return JSON.parse(r.history||'{}')||{}; }catch(_){ return {}; } };
  function draw(){ const body=$1('accTrashBody');
    if(items==null){ body.innerHTML = err ? `<tr><td colspan="7" class="empty">${esc(err)}</td></tr>` : SY.skel('table', 4, {cols:7, label:'삭제된 사고를 불러오는 중'}); $1('accTrashSum').textContent=''; return; }
    const list=items.map(r=>{ const h=histOf(r), d=h.d||{}, e=[...(h.log||[])].reverse().find(x=>x.what==='[삭제]'); return {r, d, by:e?e.by:''}; })
      .sort((a,b)=>String(b.r.deleted).localeCompare(String(a.r.deleted)));
    $1('accTrashSum').textContent=`${list.length}건`;
    body.innerHTML = list.map(o=>`<tr><td class="nw">${esc(SY.atStamp(o.r.deleted))}</td><td class="nw">${esc(o.by)}</td><td class="nw">${esc(accWhen(o.d))}</td><td><b>${esc(o.d.place||'(장소 없음)')}</b></td><td class="nw">${esc(o.d.type||'')}</td><td class="nw">${accTag(accStatus(o.d))}</td><td class="r"><button type="button" class="btn sm" data-acctback="${esc(o.r.id)}">되살리기</button></td></tr>`).join('')
      || `<tr><td colspan="7" class="empty">삭제된 사고가 없습니다.</td></tr>`; }
  async function open(){ TM.hidden=false; items=null; err=''; draw();
    try{ const j=await SY.call({action:'deleted'}); items=(j.items||[]).filter(r=>r.callType===OPS_TYPES.accident); }
    catch(e){ err='불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.'; }
    draw(); }
  async function back(id){ const r=(items||[]).find(x=>x.id===id); if(!r || busy) return; const d=histOf(r).d||{};
    if(!(await SY.yes(`「${accWhen(d)} ${d.place||'(장소 없음)'}」 사고를 되살릴까요?`, '되살리기'))) return;
    busy=true;
    try{ const h=histOf(r), log=[...(h.log||[]), {at:new Date().toISOString(), by:accMe(), what:'[되살림]'}].slice(-60);
      await SY.call({action:'put', item:{...r, deleted:'', history:JSON.stringify({...h, log})}});   // base 없이 = 서버가 지운 표시를 걷고 저장 (worker.js put)
      items=items.filter(x=>x.id!==id); draw(); toast('되살렸습니다.'); pull(); }
    catch(e){ toast('되살리지 못했습니다. 잠시 뒤 다시 눌러 주세요.'); }
    busy=false; }
  $1('accTrashBtn').addEventListener('click', open);
  $1('accTrashX').addEventListener('click', ()=>{ TM.hidden=true; });
  $1('accTrashBody').addEventListener('click', e=>{ const b=e.target.closest('[data-acctback]'); if(b) back(b.dataset.acctback); });
  TM.addEventListener('mousedown', e=>{ if(e.target===TM) TM.hidden=true; });
  // Esc: 맨 앞이 이 창이면 이 창만 닫음 (사고 목록은 그대로 · 사고 목록의 Esc 보다 먼저 받음)
  document.addEventListener('keydown', e=>{ if(e.key!=='Escape' || TM.hidden || !$1('askModal').hidden) return; e.stopImmediatePropagation(); TM.hidden=true; }, true);
});
