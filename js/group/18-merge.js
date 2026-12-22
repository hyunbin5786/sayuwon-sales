// ▣ js/group/18-merge.js — 저장할 때 겹침 확인(「고치는 중」 잠금 대신 · 2026-12-10): 남이 먼저 저장한 내용과 칸마다 합치기 · 같은 칸이 겹치면 고르는 창 · 고치는 사이 지워진 예약 알림
// 운영팀 「동시에 수정을 못 하게 하는 기능을 없애도 되지 않나 · 목적은 단체 예약 기록이 온전히 남는 것」 → 여는 것으로는 막지 않고, 저장할 때 같은 칸이 겹쳤는지만 봄
//  ① 이 화면이 바탕으로 삼은 서버 기록 = openedRec(그 수정 일시 openedUpd) · 예약을 열 때 · 저장이 서버에 올라갔을 때 · 남의 저장을 받아 합쳤을 때 바뀜
//  ② 저장(save)은 base=openedUpd 를 함께 보냄(store.putNow) → 서버가 그 뒤로 다른 저장이 없었을 때만 받음 · 있었으면 지금 기록을 돌려줌 → 합쳐서 다시 보냄(saveConflict)
//  ③ 합치기(mergePlan · mergeIn) = 칸마다 셋을 견줌: 바탕(openedRec) · 그쪽(지금 서버 기록) · 내 화면. 칸의 단위는 수정 기록과 같은 snap() 의 칸(예약 칸 하나 · 과업은 과업마다 완료 / 메모 / 마감 / 담당 … 따로)
//     그쪽만 바뀐 칸 → 그쪽 값을 받아 넣음 · 나만 바꾼 칸 → 내 값 그대로 · 둘 다 바꿨고 값이 다름 → 겹침(confHold)
//     예약 메모 기록(noteMerge) · 담당 아닌 사람의 메모 알림(mergeMemos) · 수정 기록 줄(histUnion)은 줄마다 합쳐지므로 겹침으로 치지 않음 · 미정 체크(tbd)는 이름마다 합침
//  ④ 겹침이 있으면: 「저장」 = 고르는 창(confAsk · 칸마다 그쪽 값 / 내 값 · 다 골라야 저장 · 닫으면 저장 안 함 · 내 글은 화면에 그대로) → 고른 것은 수정 기록에 「[겹침] …」 한 줄(버린 값도)
//     자동 저장 = 겹친 칸만 그쪽 값 그대로 두고 나머지를 저장(save 의 swap) · 화면이 보일 때 같은 창을 띄움(confLater)
//  ⑤ 고치는 사이 그 예약이 지워졌으면 저장하지 않고 알림(goneTell · 화면의 글은 그대로) — 예전에는 저장하면 지운 예약이 되살아났음
//  ⑥ 연결이 끊겨 대기열로 간 저장이 나중에 겹치면(mergeQueued): 그 예약이 화면에 있으면 바탕을 저장 전으로 돌려 다시 합치고, 없으면 내 수정을 따로 두었다가(HELD_LS) 그 예약을 열 때 최신 내용 위에 다시 얹음(heldOverlay)
const HELD_LS='sayuwon_intake_held';
const TK_PROPS = { task:['done','doneAt','doneBy','manualDone','autoDone','removed','amt','amtL','amtChg'], tmemo:['memo'], tfile:['files'], tdue:['due','dueSet','dueSetAt'], tttl:['title','titleSet'], twho:['who','whos','whoSet'], ttime:['time'], tnote:['noteEdit'], tsub:['subs','xsubs'], terp:['erpText','erpAt','erpBy','erpDiff'] };
const TK_ASPECT = { task:'완료', tmemo:'메모', tfile:'파일', tdue:'마감', tttl:'제목', twho:'담당', ttime:'알림 시각', tnote:'문구', tsub:'세부 과제', tadd:'과업', terp:'전산 내역' };
const TK_RE = /^(task|tmemo|tadd|tfile|tsub|tnote|tdue|tttl|twho|ttime|terp):(.+)$/;
// 저장된 기록 → 화면에 불러왔을 때의 값 (openRecord 가 하는 일 가운데 값만 · 화면은 건드리지 않음)
function recLoad(r){ r=r||{}; const R={}; KEYS.forEach(k=>{ R[k]=r[k]||''; }); LEGACY_KEYS.forEach(k=>{ if(r[k]) R[k]=r[k]; }); if(r.mabangD) R.mabangD=r.mabangD;
  if(!R.owner) R.owner=savedOwner(); R.tbd=''; Object.assign(R, unpackExtra(r)); if(!R.pay) R.pay='미정'; if(!R.gate) R.gate='미정';
  if(R.seminar2){ R.seminar=String((numOf(R.seminar)||1)+(numOf(R.seminar2)||1)); R.seminar2=''; }
  { const gl=goodsParse(R.goods), mv=gl.filter(g=>goodsKeyOf(g.src)); if(mv.length){ mv.forEach(g=>{ const c=goodsKeyOf(g.src); R[c]=String((numOf(R[c])||0)+(g.qty||0)); }); R.goods=goodsJoin(gl.filter(g=>!goodsKeyOf(g.src))); } }
  syncPayTbd(R); if(/^adm/.test(String(r.id||'')) && !R.erp) R.erp='관리자 예약';
  R.stage = STAGES.includes(normStage(r.callType)) && normStage(r.callType)!==stageAuto(R) ? normStage(r.callType) : '';
  Object.assign(R, splitContacts(r));
  const ph=parseHist(r); return {rec:R, tasks:tkCopy(ph.tasks||[]), erp:tkCopy(ph.erp||[]), nC:Math.max(1, nContactsOf(R)), h:ph.h||[]}; }
const histKey = x => x && x.s ? 's:'+x.s : `${x.t}|${x.by}|${x.what}`;
function histUnion(theirs, mine){   // 그쪽 수정 기록 + 내 화면에만 있는 줄 (이 세션의 줄은 내 것 · 시각 순서 자리에)
  const out=(theirs||[]).slice(), idx=new Map(out.map((x,i)=>[histKey(x), i]));
  (mine||[]).forEach(x=>{ if(!x) return; const k=histKey(x), i=idx.get(k);
    if(i!=null){ if(x.s && x.s===SID) out[i]=x; return; }
    let p=out.length; while(p>1 && String(out[p-1].t)>String(x.t)) p--; out.splice(p,0,x); idx.clear(); out.forEach((y,j)=>idx.set(histKey(y), j)); });
  return out.slice(-200); }
const mergeWho = (T, O) => { const had=new Set((O.h||[]).map(histKey)), nw=(T.h||[]).filter(x=>!had.has(histKey(x))), by=(nw.length ? nw[nw.length-1].by : '')||''; return by; };
const whoLab = by => !by ? '다른 곳' : by===(savedOwner()||'') ? '다른 창' : by+'님';
const tbdNames = v => String(v||'').split(/\s*,\s*/).filter(Boolean);
function mergePlan(theirs){
  const O=recLoad(openedRec||{}), T=recLoad(theirs), nC=Math.max(O.nC, T.nC, nContacts);
  const so=snapOf(O.rec, O.tasks, O.erp, '', nC), st=snapOf(T.rec, T.tasks, T.erp, '', nC), sm=snapOf(rec, tasks, erpList, '', nC), sb=baseSnap||{};
  const take=[], conf=[], diff=[];
  new Set([...Object.keys(so), ...Object.keys(st)]).forEach(k=>{ if(k==='note') return; const o=so[k]||'', t=st[k]||''; if(o===t) return; diff.push(k);
    if(k==='tbd' || k==='stage') return; const m=sm[k]||'', b=sb[k]||''; if(m===t) return; if(b===m) take.push(k); else conf.push(k); });
  let stage=false; if(O.rec.stage!==T.rec.stage){ if(rec.stage===O.rec.stage || rec.stage===T.rec.stage || effStage(rec)===effStage(T.rec)) stage=true; else conf.push('stage'); }
  const cov=new Set([...Object.keys(so), ...Object.keys(st), ...Object.keys(sm), 'tbd', 'stage']);
  const raw=[...new Set([...Object.keys(O.rec), ...Object.keys(T.rec)])].filter(k=>!cov.has(k) && String(O.rec[k]??'')!==String(T.rec[k]??''));   // 수정 기록에 안 잡히는 칸(영업 담당 등): 그쪽 것을 받음
  const added=T.tasks.filter(s=>s && s.id && !O.tasks.some(x=>x.id===s.id) && !tasks.some(x=>x.id===s.id));
  return {O, T, so, st, sm, take, conf, diff, stage, raw, added, by:mergeWho(T, O)}; }
function mergeApply(k, S){   // 칸 하나를 S(recLoad 로 푼 기록)의 값으로
  if(k==='stage'){ rec.stage=S.rec.stage||''; return; }
  if(k==='erpList'){ erpList=tkCopy(S.erp); return; }
  if(k==='taskOrder'){ S.tasks.forEach(s=>{ const l=tasks.find(x=>x.id===s.id); if(!l) return; ['ord','ordSet'].forEach(p=>{ if(s[p]===undefined) delete l[p]; else l[p]=s[p]; }); });
    const at=id=>{ const i=S.tasks.findIndex(x=>x.id===id); return i<0 ? 1e6 : i; }; tasks=tasks.map((t,i)=>({t,i})).sort((a,b)=>at(a.t.id)-at(b.t.id) || a.i-b.i).map(x=>x.t); return; }
  const tm=k.match(TK_RE);
  if(tm){ const s=S.tasks.find(x=>x.id===tm[2]), i=tasks.findIndex(x=>x.id===tm[2]);
    if(!s){ if(i>=0 && tm[1]==='tadd') tasks.splice(i,1); return; }
    if(i<0){ tasks.push(tkCopy(s)); return; }
    if(tm[1]==='tadd'){ tasks[i].title=s.title; if(s.custom) tasks[i].custom=s.custom; return; }
    (TK_PROPS[tm[1]]||[]).forEach(p=>{ if(s[p]===undefined) delete tasks[i][p]; else tasks[i][p]=tkCopy(s[p]); }); return; }
  if(k==='etcDiscTx' || k==='etcDiscTf'){ ['etcDisc','etcDiscTo','etcDiscTx','etcDiscTf'].forEach(x=>{ rec[x]=S.rec[x]||''; }); return; }
  rec[k]=S.rec[k]==null ? '' : S.rec[k]; if(rec[k]) touched.add(k);
}
const mergeLab = k => { if(k==='taskOrder') return '과업 순서'; const tm=k.match(TK_RE); if(tm){ const t=tasks.find(x=>x.id===tm[2])||{}; return `[과업] ${t.title||tm[2]} · ${TK_ASPECT[tm[1]]}`; } return k==='views' ? '관람 품목' : (LABEL[k]||k); };
function mergeRepaint(){   // 받아 넣은 뒤 화면을 다시 그림 — 치던 칸의 초점은 그대로
  const a=document.activeElement, id=a && a.id, sel=id && a.selectionStart!=null ? [a.selectionStart, a.selectionEnd] : null;
  try{ nContacts=Math.max(nContacts, nContactsOf(rec)); renderContacts(); renderForm(); if(typeof renderItems==='function') renderItems(true); renderTasks(); renderSide(); renderHist(); paintDirty(); }catch(e){ console.warn('mergeRepaint', e); }
  if(id){ const b=document.getElementById(id); if(b && b!==document.activeElement){ try{ b.focus(); if(sel) b.setSelectionRange(sel[0], sel[1]); }catch(_){} } } }
// 그쪽(theirs = 지금 서버 기록)을 내 화면에 합침 → 받아 넣은 칸 이름들 · 겹친 칸은 confHold 에
function mergeIn(theirs, P){
  P=P||mergePlan(theirs); const {O, T}=P, got=[];
  const mine = id => Object.keys(P.sm).some(k=>{ const m=k.match(TK_RE); return m && m[2]===id && (P.sm[k]||'')!==((baseSnap||{})[k]||''); });
  const whole=new Set();
  P.take.forEach(k=>{ const tm=k.match(TK_RE);
    if(tm && !mine(tm[2])){ if(whole.has(tm[2])) return; whole.add(tm[2]); const s=T.tasks.find(x=>x.id===tm[2]), i=tasks.findIndex(x=>x.id===tm[2]);
      if(s && i>=0) tasks[i]=tkCopy(s); else if(s) tasks.push(tkCopy(s)); else if(i>=0) tasks.splice(i,1); got.push(mergeLab(k).replace(/ · [^·]+$/, '')); return; }
    mergeApply(k, T); got.push(mergeLab(k)); });
  P.raw.forEach(k=>{ rec[k]=T.rec[k]==null ? '' : T.rec[k]; if(rec[k]) touched.add(k); });
  P.added.forEach(s=>{ if(!tasks.some(x=>x.id===s.id)) tasks.push(tkCopy(s)); });
  if(P.stage){ rec.stage=T.rec.stage||''; }
  if(P.diff.includes('tbd') || tbdNames(O.rec.tbd).join()!==tbdNames(T.rec.tbd).join()){   // 미정 체크: 이름마다 (그쪽이 더한 것은 더하고 뺀 것은 뺌 · 내가 바꾼 것은 그대로)
    const o=new Set(tbdNames(O.rec.tbd)), t=new Set(tbdNames(T.rec.tbd)), m=new Set(tbdNames(rec.tbd)); t.forEach(x=>{ if(!o.has(x)) m.add(x); }); o.forEach(x=>{ if(!t.has(x)) m.delete(x); });
    rec.tbd=TBD_KEYS.map(([,l])=>l).filter(l=>m.has(l)).join(', '); }
  if(P.take.length || P.raw.length) syncPayTbd(rec);
  if(baseSnap) P.diff.forEach(k=>{ baseSnap[k]=P.st[k]||''; });   // 그쪽이 바꾼 칸의 바탕 = 그쪽 값 (받아 넣은 것은 「내가 고친 것」이 아님 · 겹친 칸은 「그쪽 값 → 내 값」으로 기록됨)
  P.conf.forEach(k=>confHold.set(k, {T, their:k==='stage' ? effStage(T.rec) : (P.st[k]||''), by:P.by}));
  hist=histUnion(T.h, hist); tasksBase=tkCopy(T.tasks); memos=mergeMemos(memos, parseHist(theirs).memos);
  openedRec=theirs; openedUpd=String(theirs.updated||''); openedRaw=rawPick(theirs); openedObj=liveVals(theirs);
  try{ noteSync(); }catch(_){}
  if(got.length || P.raw.length || P.added.length || P.stage) mergeRepaint(); else { try{ renderHist(); }catch(_){} }
  return [...new Set(got)]; }
const confMine = k => k==='stage' ? effStage(rec) : (snap()[k]||'');
function confPrune(){ confHold.forEach((h,k)=>{ if(confMine(k)===h.their) confHold.delete(k); }); }   // 내가 그쪽 값과 같게 되돌렸으면 겹침 아님
// 저장 직전 (save 가 부름): 그만둘 때 false · 자동 저장이 건너뛸 칸들(없으면 [])
async function mergeGate(auto){
  if(goneRec && goneRec===editingId){ if(!auto) goneTell(); return false; }
  const cr=cache.find(x=>x.id===editingId);
  if(cr && !cr._pending && openedRec && String(cr.updated||'')>openedUpd){ try{ mergeIn(cr); }catch(e){ console.warn('mergeIn', e); } }
  confPrune(); if(!confHold.size) return [];
  if(auto){ confLater(); const a=refSnap(), b=snap(), left=[...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k=>(a[k]||'')!==(b[k]||'') && !confHold.has(k));
    const sig=JSON.stringify(b)+'|'+[...confHold.keys()].join(); if(!left.length || sig===confSig) return false;   // 겹친 칸 말고 저장할 것이 없으면(또는 이미 그렇게 저장했으면) 자동 저장은 쉼
    confSig=sig; return [...confHold.keys()]; }
  const pick=await confAsk(); if(!pick) return false;
  confResolve(pick); return []; }
function confResolve(pick){
  const me=savedOwner()||rec.owner||'', parts=[], cut=v=>{ v=String(v||'').replace(/\s+/g,' '); return v ? (v.length>80 ? v.slice(0,80)+'…' : v) : '(빈칸)'; };
  confHold.forEach((h,k)=>{ const mineV=confMine(k), lab=mergeLab(k), who=whoLab(h.by);
    if(pick[k]==='t'){ mergeApply(k, h.T); if(baseSnap) baseSnap[k]=confMine(k); parts.push(`${lab}: ${who} 값 「${cut(h.their)}」 남김 · 내 값 「${cut(mineV)}」 버림`); }
    else parts.push(`${lab}: 내 값 「${cut(mineV)}」 남김 · ${who} 값 「${cut(h.their)}」 버림`); });
  confHold.clear(); confSig=''; syncPayTbd(rec);
  if(parts.length) hist.push({t:new Date().toISOString(), by:me, what:'[겹침] '+parts.join(' / ')});
  mergeRepaint(); }
// 서버가 「그사이 다른 저장이 있었다」고 답함 (save 가 부름): 받은 최신 기록과 합쳐 다시 저장 · 지워졌으면 알림
let confTry=0;
async function saveConflict(res, opt){
  if(res.conflict==='deleted'){ goneRec=editingId; goneBy=mergeWho({h:parseHist(res.item||{}).h}, {h:parseHist(openedRec||{}).h}); if(!(opt && opt.auto) || !document.hidden) goneTell(); else goneLater=true; return; }
  if(++confTry>3){ confTry=0; toast('다른 곳에서 계속 저장하고 있어 저장하지 못했습니다. 잠시 뒤 다시 저장해 주세요.'); return; }
  return save(opt); }
// 내 저장이 서버에 올라감 (save · 대기열): 바탕을 그 기록으로
function mergeSaved(it, base){ if(editingId!==it.id) return; if(base===null || base===undefined || openedUpd===String(base||'')){ openedRec=it; openedUpd=String(it.updated||''); confTry=0; } }
// 대기열로 갔던 예약 전체 저장이 나중에 겹침 (store 의 putConflict 가 부름)
function mergeQueued(p, j){
  const id=p.item.id;
  if(j.conflict==='deleted'){ if(editingId===id){ goneRec=id; goneBy=mergeWho({h:parseHist(j.item||{}).h}, {h:[]}); goneTell(); } else toast('연결이 끊긴 사이 저장한 예약을 다른 곳에서 삭제해 저장하지 못했습니다.', 6000); return; }
  if(editingId===id){ if(p.o) baseSnap={...p.o, note:(baseSnap||{}).note||''}; paintDirty(); setTimeout(()=>save({auto:true}), 0); return; }   // 바탕을 저장 전으로 돌려 다시 합침
  const L=readJSON(HELD_LS, []).filter(x=>x && x.item && x.item.id!==id); L.push({item:p.item, o:p.o||null, at:new Date().toISOString()}); writeJSON(HELD_LS, L.slice(-20));
  toast(`연결이 끊긴 사이 저장한 「${p.item.org||'예약'}」을 다른 곳에서 먼저 고쳤습니다. 그 예약을 열면 내 수정을 최신 내용 위에 다시 얹습니다.`, 8000); }
function heldOverlay(id){   // openRecord 가 부름
  const L=readJSON(HELD_LS, []), h=L.find(x=>x && x.item && x.item.id===id); if(!h) return; writeJSON(HELD_LS, L.filter(x=>x!==h));
  const M=recLoad(h.item), T=recLoad(openedRec||{}), nC=Math.max(M.nC, T.nC, nContacts), sm=snapOf(M.rec, M.tasks, M.erp, '', nC), st=snapOf(T.rec, T.tasks, T.erp, '', nC), so=h.o||{}; let n=0;
  new Set([...Object.keys(sm), ...Object.keys(so)]).forEach(k=>{ if(k==='note' || k==='tbd' || k==='stage') return; const m=sm[k]||'', o=so[k]||'', t=st[k]||''; if(m===o || m===t) return;
    mergeApply(k, M); n++; if(t!==o) confHold.set(k, {T, their:t, by:''}); });
  { const mine=notesOf(h.item), ids=new Set(notes.map(x=>x.id)); mine.forEach(x=>{ if(!ids.has(x.id)){ notes.push(x); noteOwn.add(x.id); n++; } }); notes=noteSort(notes); renderNotes(true); }
  if(n){ mergeRepaint(); toast('연결이 끊긴 사이 저장했던 내 수정을 최신 내용 위에 다시 얹었습니다. 확인한 뒤 저장해 주세요.', 7000); } }
// ---- 같은 칸이 겹쳤을 때 고르는 창 ----
let confDone=null, confWait=false;
function confBox(){ let m=document.getElementById('confModal'); if(m) return m;
  m=document.createElement('div'); m.id='confModal'; m.className='modal'; m.hidden=true;
  m.innerHTML='<section class="panel conf-box" role="dialog" aria-modal="true" aria-labelledby="confT" tabindex="-1"><h2 id="confT"></h2><button type="button" class="win-x" id="confX" title="닫기" aria-label="닫기">×</button><ul class="conf-list" id="confList"></ul><div class="row-btns win-top"><button type="button" class="btn primary" id="confOk" disabled>저장</button></div></section>';
  document.body.appendChild(m);
  const close=v=>{ m.hidden=true; const f=confDone; confDone=null; if(f) f(v); };
  m.querySelector('#confX').onclick=()=>close(null);
  m.addEventListener('change', ()=>{ const rows=[...m.querySelectorAll('.conf-row')]; m.querySelector('#confOk').disabled=!rows.every(li=>li.querySelector('input:checked')); });
  m.querySelector('#confOk').onclick=()=>{ const pick={}; m.querySelectorAll('.conf-row').forEach(li=>{ const c=li.querySelector('input:checked'); if(c) pick[li.dataset.k]=c.value; }); close(pick); };
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !m.hidden){ e.preventDefault(); e.stopImmediatePropagation(); close(null); } }, true);
  return m; }
function confAsk(){
  if(confDone) return Promise.resolve(null);
  const m=confBox(), ks=[...confHold.keys()], whos=[...new Set(ks.map(k=>whoLab(confHold.get(k).by)))], show=v=>{ v=String(v||''); return v ? esc(v) : '<span class="conf-empty">(빈칸)</span>'; };
  const named=whos.filter(w=>/님$/.test(w));
  m.querySelector('#confT').textContent = named.length ? `${named.join(' · ')}이 같은 칸을 먼저 고쳤습니다` : `${whos[0]||'다른 곳'}에서 같은 칸을 먼저 고쳤습니다`;
  m.querySelector('#confList').innerHTML=ks.map((k,i)=>{ const h=confHold.get(k);
    return `<li class="conf-row" data-k="${esc(k)}"><b class="conf-lab">${esc(mergeLab(k))}</b><div class="conf-opts"><label class="conf-opt"><input type="radio" name="conf${i}" value="t"><span class="conf-who">${esc(whoLab(h.by))} 값</span><span class="conf-val">${show(h.their)}</span></label><label class="conf-opt"><input type="radio" name="conf${i}" value="m"><span class="conf-who">내 값</span><span class="conf-val">${show(confMine(k))}</span></label></div></li>`; }).join('');
  m.querySelector('#confOk').disabled=true; m.hidden=false; setTimeout(()=>m.querySelector('.conf-box').focus(), 0);
  return new Promise(ok=>{ confDone=ok; }); }
// 자동 저장이 겹침을 만났을 때: 화면이 보이면 바로, 아니면 돌아왔을 때 창을 띄움 → 고르면 저장
function confLater(){ if(confDone || confWait) return; if(document.hidden){ confWait=true; return; }
  confWait=true; setTimeout(async ()=>{ confWait=false; confPrune(); if(!confHold.size || confDone) return; const pick=await confAsk(); if(!pick) return; confResolve(pick); save(true); }, 0); }
document.addEventListener('visibilitychange', ()=>{ if(document.hidden) return; if(goneLater){ goneLater=false; goneTell(); } if(confWait){ confWait=false; if(confHold.size) confLater(); } });
// ---- 고치는 사이 그 예약이 지워짐 ----
let goneBy='', goneLater=false;
function goneTell(){ let m=document.getElementById('gonePop');
  if(!m){ m=document.createElement('div'); m.id='gonePop'; m.className='modal'; m.hidden=true;
    m.innerHTML='<section class="panel ask-box" role="dialog" aria-modal="true" aria-labelledby="goneT"><h2 id="goneT"></h2><p class="ask-msg">저장되지 않습니다. 화면의 내용은 그대로 두었습니다.</p><div class="ask-btns"><button type="button" class="btn primary" id="goneOk">확인</button></div></section>';
    document.body.appendChild(m); m.querySelector('#goneOk').onclick=()=>{ m.hidden=true; }; }
  m.querySelector('#goneT').textContent=`${whoLab(goneBy)}${goneBy && goneBy!==(savedOwner()||'') ? '이' : '에서'} 이 예약을 삭제했습니다`;
  m.hidden=false; setTimeout(()=>m.querySelector('#goneOk').focus(), 0); }
function mergeReset(r){ openedRec=r||null; openedUpd=String((r&&r.updated)||''); confHold.clear(); confSig=''; goneRec=''; goneBy=''; goneLater=false; confTry=0; }
