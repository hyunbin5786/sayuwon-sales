// ▣ js/accident/06-tasks.js — 담당자 한 번에 넘기기(?handover=1) · 저절로 생기는 추후과업 · 추후과업 관리 창
// ---------- 담당자 한 번에 넘기기 (2026-11-28 · 주소 끝에 ?handover=1 을 붙여 열었을 때만 목록 위에 보임) ----------
//  예전 현황판에서 옮긴 기록은 옮긴 사람이 담당자로 들어가 있다 — 그 사람이 로그인해서 「내가 담당인 것」을 한 번에 다른 멤버에게 넘긴다(남은 추후과업도 같이).
//  직원 이름을 코드에 넣지 않으려고 화면에서 고르게 했다(공개 저장소 · CLAUDE.md 철칙 11). 평소에는 보이지 않는다 — 담당자는 사고를 열어 제목 줄에서 바꾼다
const ACC_HAND = /[?&]handover=1\b/.test(location.search);
let accHandWho='';
function accHandHTML(){ if(!ACC_HAND) return ''; const me=accMe(), n=rows.filter(accMine).length, names=[...new Set([...(window.opsMembers||[])].filter(x=>x && x!==me))];
  return `<div class="acc-bulk"><b>내가 담당인 사고 ${n}건</b><select class="sy-sel" id="accHandWho" title="새 담당자">${names.map(x=>`<option${x===accHandWho?' selected':''}>${esc(x)}</option>`).join('')}</select><button type="button" class="btn sm primary" id="accHandGo"${n && names.length ? '' : ' disabled'}>담당자 넘기기</button></div>`; }
document.addEventListener('change', e=>{ if(e.target.id==='accHandWho') accHandWho=e.target.value; });
document.addEventListener('click', async e=>{ if(e.target.id!=='accHandGo') return; e.stopPropagation();
  const who=accHandWho || document.getElementById('accHandWho')?.value || '', L=rows.filter(accMine); if(!who || !L.length) return;
  if(!(await SY.yes(`내가 담당인 사고 ${L.length}건의 담당자를 「${who}」(으)로 바꿀까요?\n바꾼 뒤에는 「${who}」님만 고칠 수 있습니다.`, '넘기기'))) return;
  let n=0;
  for(const x of L){ const po=accOwners(x.d, x.r), id=x.r.id; if(accSame(po, [who])) continue;
    const ok=await putRow({...x, d:SY.setOwners({...x.d}, [who])}, `담당자 ${po.join(', ')} → ${who}`); if(ok===false) break; n++;
    try{ await accTasksMove(id, po, [who]);
      if(accStatus(x.d)!=='처리 완료') await accOwnerTask({r:x.r, d:SY.setOwners({...x.d}, [who])}, [who]); }catch(err){ accFail(err); } }
  render(); toast(`${n}건의 담당자를 「${who}」(으)로 바꿨습니다.`);
  if(accEd()){ const x=rows.find(y=>y.r.id===editRow.r.id); if(x) openEdit(x); } });

// ---------- 저절로 생기는 추후과업 (2026-11-28 · 단체 화면의 「추후과업 메시지 관리」처럼 고칠 수 있음) ----------
//  규칙 = {id, title 과업 이름, when 언제, due 마감(며칠 뒤 · 0 = 그날), subs 세부 과업 글 목록, off 끔}. 원래 있는 둘(ACC_BASE)은 고친 칸만, 새로 더한 것은 통째로 공유 기록 한 줄에 저장:
//   id 'acctaskcfg' · 통화 구분 '사고과업설정' · 수정 기록 칸 = {b:{owner:{title,due,subs,off}, memo:{…}}, c:[{id,title,when,due,subs,off}], at, by}  (모든 직원이 같은 설정 · 저장한 뒤 생기는 과업부터 적용)
//  과업은 맡은 사람의 「나의 할일 › 기타 개인 업무」에 뜬다(d.acc = 사고 id · d.accTag = 규칙 id). 같은 사고에 같은 규칙의 안 끝낸 과업이 그 사람에게 있으면 또 만들지 않는다
//  📋 지금 규칙: ① 담당자로 지정되었을 때(바뀌었거나 남을 담당자로 정해 접수) → 새 담당자 ② 담당자가 아닌 사람이 메모를 남겼을 때 → 담당자. 처음 접수할 때는 만들지 않음(새로 더하면 그때부터)
const ACC_CFG_ID='acctaskcfg', ACC_CFG_TYPE='사고과업설정';
const ACC_WHENS = [['new','사고를 새로 접수했을 때'], ['owner','담당자로 지정되었을 때'], ['memo','담당자가 아닌 사람이 메모를 남겼을 때'],
  ['st1','단계가 「보험 접수」가 되었을 때'], ['st2','단계가 「손해사정사 현장 방문」이 되었을 때'], ['st3','단계가 「손해사정중」이 되었을 때'], ['st4','단계가 「처리 완료」가 되었을 때']];
const ACC_WHO = {owner:'새 담당자', memo:'담당자'};   // 그 밖은 담당자
const ACC_BASE = [{id:'owner', title:'담당자로 지정됨 · 내용 확인', when:'owner', due:0, subs:[]}, {id:'memo', title:'새 메모 확인', when:'memo', due:0, subs:[]}];
const ACC_DUES = [[0,'그날'],[1,'1일 뒤'],[2,'2일 뒤'],[3,'3일 뒤'],[7,'7일 뒤'],[14,'14일 뒤'],[30,'30일 뒤']];
const accCfgRec = () => (window.opsItems||[]).find(r=>r.id===ACC_CFG_ID) || null;
function accCfgGet(){ const r=accCfgRec(); let j={}; try{ j=JSON.parse((r && r.history)||'{}')||{}; }catch(_){} return {b:j.b||{}, c:Array.isArray(j.c) ? j.c : []}; }
const accRuleClean = r => ({id:r.id, title:String(r.title||'').trim(), when:r.when, due:+r.due||0, subs:(r.subs||[]).map(s=>String(s||'').trim()).filter(Boolean), off:!!r.off, base:!!r.base});
function accRules(){ const c=accCfgGet();
  return [...ACC_BASE.map(b=>accRuleClean({...b, ...(c.b[b.id]||{}), id:b.id, when:b.when, base:true})), ...c.c.map(accRuleClean)].map(r=>r.base && !r.title ? {...r, title:ACC_BASE.find(b=>b.id===r.id).title} : r); }
const accDueDay = n => { const d=new Date(opsToday()+'T00:00'); d.setDate(d.getDate()+(+n||0)); return opsYmd(d); };
async function accFire(when, x, who){ const W=SY.names(who); if(!W.length || !x || !x.r) return 0; let n=0;   // who = 맡을 사람들 (과업 하나 · 2026-12-05 여러 명)
  for(const r of accRules().filter(r=>r.when===when && !r.off && r.title)){
    if(accTasks(x.r.id).some(t=>t.d.accTag===r.id && accSame(accTkOwners(t.d), W) && !accTaskDone(t.d))) continue;
    try{ await accTaskNew(x, r.title, who, r.id, {due:accDueDay(r.due), subs:r.subs.map((t,i)=>({id:'s'+Date.now().toString(36)+i, title:t}))}); n++; }catch(e){ accFail(e); } }
  return n; }
const accOwnerTask = (x, who) => accFire('owner', x, who);

// ---------- 추후과업 관리 창 (헤더의 단추): 왼쪽 = 과업 목록 · 오른쪽 = 고른 과업의 칸 · 「저장」 ----------
let accTc={list:[], sel:'', dirty:false};
const accTcCur = () => accTc.list.find(r=>r.id===accTc.sel) || null;
function accTcOpen(on){ const m=document.getElementById('accTcfgModal'); if(!m) return; if(!on){ m.hidden=true; return; }
  accTc={list:accRules().map(r=>({...r, subs:r.subs.slice()})), sel:'', dirty:false}; const wi=k=>ACC_WHENS.findIndex(w=>w[0]===k), first=[...accTc.list].sort((a,b)=>wi(a.when)-wi(b.when))[0]; accTc.sel=first ? first.id : ''; m.hidden=false; accTcPaint(); m.querySelector('.sy-setwin').focus(); }
const accWhenLabel = k => (ACC_WHENS.find(w=>w[0]===k)||['',''])[1];
function accTcPaint(){ const r=accTcCur();
  const pane = !r ? `<p class="empty">과업이 없습니다.</p>`
    : `<div class="ef"><label for="atcTitle">과업 이름</label><input id="atcTitle" data-ime="ko" autocomplete="off" value="${esc(r.title)}"></div>`
    + `<div class="atc-two"><div class="ef"><label for="atcWhen">언제</label>${r.base ? `<input id="atcWhen" value="${esc(accWhenLabel(r.when))}" disabled>` : `<select class="sy-sel" id="atcWhen">${ACC_WHENS.map(w=>`<option value="${w[0]}"${w[0]===r.when?' selected':''}>${esc(w[1])}</option>`).join('')}</select>`}</div>`
    + `<div class="ef"><label for="atcWho">누구에게</label><input id="atcWho" value="${esc(ACC_WHO[r.when]||'담당자')}" disabled></div></div>`
    + `<div class="atc-two"><div class="ef"><label for="atcDue">마감</label><select class="sy-sel" id="atcDue">${[...ACC_DUES, ...(ACC_DUES.some(d=>d[0]===r.due) ? [] : [[r.due, r.due+'일 뒤']])].map(d=>`<option value="${d[0]}"${d[0]===r.due?' selected':''}>${d[1]}</option>`).join('')}</select></div>`
    + `<div class="ef atc-offbox"><label class="acc-same"><input type="checkbox" id="atcOff"${r.off?' checked':''}> 끄기</label></div></div>`
    + `<div class="ef"><label for="atcSubIn">세부 과업</label><ul class="esubs">${r.subs.map((s,i)=>`<li><span>${esc(s)}</span><button type="button" class="x" data-atcsubx="${i}" title="빼기">×</button></li>`).join('')}</ul><div class="esub-add"><input id="atcSubIn" data-ime="ko" placeholder="세부 과업 (적고 Enter)" autocomplete="off"><button type="button" class="btn sm" id="atcSubAdd">추가</button></div></div>`
    + `<div class="row-btns">${r.base ? `<button type="button" class="btn" id="atcReset">처음으로</button>` : `<button type="button" class="btn" id="atcDel">이 과업 빼기</button>`}</div>`;
  // 2026-12-03 공통 설정 창(헌법 열둘): 사이드바 = 과업 목록(고른 과업만 오른쪽에 칸) · 「＋ 과업 추가」 · 「저장」 = × 왼쪽
  const m=document.getElementById('accTcfgModal'), wi=k=>ACC_WHENS.findIndex(w=>w[0]===k);
  document.getElementById('accTcfgBody').innerHTML = accTc.list.length ? [...accTc.list].sort((a,b)=>wi(a.when)-wi(b.when)).map(x=>`<section class="sy-setsec" data-nohead data-sec="${esc(x.id)}" data-label="${esc((x.title||'(이름 없음)')+(x.off?' · 꺼짐':''))}" data-group="${esc(accWhenLabel(x.when))}">${x.id===accTc.sel ? `<div class="atc-pane">${pane}</div>` : ''}</section>`).join('')
    : `<section class="sy-setsec" data-sec="none" data-label="과업 없음">${pane}</section>`;
  m.querySelector('.sy-setwin').dataset.setOn = accTc.sel || 'none';
  SY.setWin(m, {alerts:'acctask', onShow:k=>{ if(k===accTc.sel || !accTc.list.some(x=>x.id===k)) return; accTc.sel=k; accTcPaint(); }});
  document.getElementById('atcSave').classList.toggle('dirty', accTc.dirty); }
// 고친 채 닫으면 묻기 (2026-12-27 QA · × · Esc) — 「닫기」를 누르면 고친 것을 버리고 닫음
async function accTcClose(){ const m=document.getElementById('accTcfgModal'); if(!m || m.hidden || accTc.closing) return;
  if(accTc.dirty){ accTc.closing=1; const ok=await SY.yes('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기'); accTc.closing=0; if(!ok) return; }
  accTcOpen(false); }
const accTcTouch = () => { accTc.dirty=true; document.getElementById('atcSave').classList.add('dirty'); };
async function accTcSave(){ if(accTc.list.some(r=>!String(r.title||'').trim())){ toast('과업 이름을 넣어 주세요.'); return; }
  const b={}, c=[];
  accTc.list.map(accRuleClean).forEach(r=>{
    if(r.base){ const o=ACC_BASE.find(x=>x.id===r.id), d={}; if(r.title!==o.title) d.title=r.title; if(r.due!==o.due) d.due=r.due; if(r.subs.length) d.subs=r.subs; if(r.off) d.off=true; if(Object.keys(d).length) b[r.id]=d; }
    else c.push({id:r.id, title:r.title, when:r.when, due:r.due, subs:r.subs, off:r.off}); });
  const old=accCfgRec(), now=new Date().toISOString(), me=accMe();
  const item={...(old||{}), id:ACC_CFG_ID, callType:ACC_CFG_TYPE, saved:(old && old.saved)||now, takenBy:(old && old.takenBy)||me, owner:'',
    summary:`사고현황 추후과업 설정 · 고친 과업 ${Object.keys(b).length}개 · 새 과업 ${c.length}개`.slice(0,120), history:JSON.stringify({b, c, at:now, by:me})};
  try{ await SY.call({action:'put', item}); const L=(window.opsItems ||= []), i=L.findIndex(x=>x.id===ACC_CFG_ID); if(i>=0) L[i]=item; else L.push(item);
    accTc.dirty=false; accTcPaint(); toast('저장했습니다.'); }catch(e){ accFail(e); } }
document.addEventListener('click', e=>{ const t=e.target; if(!t.closest) return;
  if(t.id==='accTcfgBtn'){ accTcOpen(true); return; }
  if(t.id==='accTcfgX'){ accTcClose(); return; }
  if(!t.closest('#accTcfgModal')) return;
  const s=t.closest('[data-atcsel]'); if(s){ accTc.sel=s.dataset.atcsel; accTcPaint(); return; }
  if(t.id==='atcAdd'){ const id='c'+Date.now().toString(36); accTc.list.push({id, title:'', when:'st1', due:0, subs:[], off:false, base:false}); accTc.sel=id; accTcTouch(); accTcPaint(); document.getElementById('atcTitle')?.focus(); return; }
  if(t.id==='atcSave'){ accTcSave(); return; }
  const r=accTcCur(); if(!r) return;
  if(t.id==='atcDel'){ accTc.list=accTc.list.filter(x=>x.id!==r.id); accTc.sel=accTc.list[0] ? accTc.list[0].id : ''; accTcTouch(); accTcPaint(); return; }
  if(t.id==='atcReset'){ const o=ACC_BASE.find(x=>x.id===r.id); Object.assign(r, {title:o.title, due:o.due, subs:[], off:false}); accTcTouch(); accTcPaint(); return; }
  if(t.id==='atcSubAdd'){ const v=(document.getElementById('atcSubIn').value||'').trim(); if(v){ r.subs.push(v); accTcTouch(); accTcPaint(); document.getElementById('atcSubIn')?.focus(); } return; }
  if(t.dataset.atcsubx!=null){ r.subs.splice(+t.dataset.atcsubx, 1); accTcTouch(); accTcPaint(); } });
document.addEventListener('input', e=>{ const r=accTcCur(); if(!r || e.target.id!=='atcTitle') return; r.title=e.target.value; accTcTouch();
  const lab=(r.title||'(이름 없음)')+(r.off?' · 꺼짐':''), M=document.getElementById('accTcfgModal'), b=M.querySelector(`.sy-setnav [data-setgo="${CSS.escape(r.id)}"]`), h=M.querySelector(`.sy-setsec[data-sec="${CSS.escape(r.id)}"] > .sy-setsec-h`);
  if(b) b.textContent=lab; if(h) h.textContent=lab; });
document.addEventListener('change', e=>{ const r=accTcCur(), t=e.target; if(!r) return;
  if(t.id==='atcWhen'){ r.when=t.value; accTcTouch(); accTcPaint(); } else if(t.id==='atcDue'){ r.due=+t.value||0; accTcTouch(); } else if(t.id==='atcOff'){ r.off=t.checked; accTcTouch(); accTcPaint(); } });
document.addEventListener('keydown', e=>{ const m=document.getElementById('accTcfgModal'); if(!m || m.hidden) return;
  if(e.key==='Escape'){ if(!document.getElementById('askModal').hidden) return; e.stopPropagation(); accTcClose(); } else if(e.key==='Enter' && !e.isComposing && e.target.id==='atcSubIn'){ e.preventDefault(); document.getElementById('atcSubAdd').click(); } }, true);
