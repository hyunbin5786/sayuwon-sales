// ▣ js/personal/02-tasks.js — 추후 과업(추가 · 체크 · 마감일 · 담당 · 순서 · 그리기) · 저장된 통화를 칸으로 되돌리기(fromItem)
// ===================== 추후 과업 (단체 화면과 같은 모양 · 동작) =====================
// 순서: 마감일이 빠른 순, 같으면 최근에 추가한 것이 위. 직접 옮긴 과업(ordSet)은 그 순서 그대로, 끝난 과업은 맨 아래 한 줄로(자세히 ▾)
// 세부 과제가 있으면 모두 체크될 때 완료. 이미 저장한 통화면 체크 · 순서 · 마감일 · 세부 과제 · 메모(칸을 벗어날 때)는 바로 저장
let openDone = new Set();   // 펼쳐 본 끝난 과업
function sortedTasks(){
  const byNew=(a,b)=>String(a.due||'').localeCompare(String(b.due||'')) || String(b.at||'').localeCompare(String(a.at||''));
  const open=form.tasks.filter(t=>!t.done), done=form.tasks.filter(t=>t.done).sort(byNew);
  const list=open.filter(t=>t.ordSet).sort((a,b)=>a.ord-b.ord);
  open.filter(t=>!t.ordSet).sort(byNew).forEach(t=>{ let i=list.findIndex(x=>x.ordSet && String(x.due||'')>=String(t.due||'')); if(i<0) i=list.length; list.splice(i,0,t); });
  return [...list, ...done];
}
function subsHTML(t){
  const rows=(t.xsubs||[]).map(x=>`<div class="tsub-row"><label class="tsub${x.done?' on':''}"><input type="checkbox" data-xsub="${esc(t.id)}|${esc(x.id)}"${x.done?' checked':''}> ${esc(x.title)}</label><button type="button" class="tsub-del" data-xdel="${esc(t.id)}|${esc(x.id)}" title="세부 과제 빼기">×</button></div>`);
  return `<div class="tsubs">${rows.join('')}<div class="tsub-add"><input data-xadd="${esc(t.id)}" lang="ko" data-ime="ko" placeholder="+ 세부 과제 추가 (적고 Enter)" autocomplete="off"><button type="button" class="btn" data-xaddbtn="${esc(t.id)}">추가</button></div></div>`;
}
// 과업 담당 고르기 (2026-11-30 · 운영팀 요청): 맨 위 「○○ (기본)」 = 정하지 않음 → 지금처럼 통화 담당(owner · 새 통화면 나)이 함 · 다른 멤버를 고르면 t.who → 그 사람의 나의 할일 · 첫 화면에 (js/group/14-task-sim.js pTaskWho)
//  2026-11-30 여러 명: 체크 목록(js/common.js SY.whoBtn) · t.who(첫 사람) + t.whos(모두) · 고른 사람 모두의 나의 할일에 · 누구든 체크하면 끝남
// 응대 담당 (2026-12-24 운영팀 「개인 고객 응대 기록에서도 응대 담당 · 기본은 등록한 사람 · 다른 사람으로 바꿀 수 있게 · 응대 담당이 추후과업의 기본 담당」):
//  form.owner = 응대 담당 한 명(단체 영업 담당처럼 한 명 · SY.whoBtn one:1) · 기록의 owner 칸에 저장 · 예전 기록은 owner(없으면 받은 사람 takenBy) 그대로 보임
//  과업 담당을 따로 정하지 않은 과업은 응대 담당이 함(pTaskWho · pMine · 첫 화면 — 모두 SY.taskOwn(r) = owner) — 담당을 바꾸면 담당 없는 열린 과업도 새 담당에게(자료는 고치지 않고 읽을 때)
//  예전: 저장한 사람이 owner 가 되어(과업 담당이 아니면) 맡기고 나서 원래 받은 사람에게 과업이 다시 갔음 — 이제 저장해도 응대 담당은 그대로 · 바꿀 때만 바뀜(toItem)
const tOwn = () => String(form.owner || (cur && (cur.owner||cur.takenBy)) || user.name || '').trim();
function paintOwn(){ const box=$('#ownSlot'); if(!box) return; const own=tOwn();
  box.innerHTML = SY.whoBtn({sel:own?[own]:[], names:[...new Set([...memberNames, own].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko')), one:1, need:1, attrs:'data-pown="1" aria-label="응대 담당"', cls:'sy-sel', title:'응대 담당: '+(own||'없음')}); }
document.addEventListener('sy-who', e=>{ if(e.detail.ds.pown==null) return; const to=String(e.detail.list[0]||'').trim(); if(!to || to===tOwn()) return;
  form.owner=to;   // 과업마다 정해 둔 담당은 그대로
  if(cur){ taskSave(); paintForm(); } else touch(); toast(`응대 담당: ${to}`); });
function tWhoSel(t){ const own=tOwn(); let L=SY.whoList(t); if(L.length===1 && L[0]===own) L=[];
  return SY.whoBtn({sel:L, names:[...memberNames].sort((a,b)=>a.localeCompare(b,'ko')), def:(own && !SY.noAdm([own]).length ? '' : own)||'통화 담당', attrs:`data-twho="${esc(t.id)}" aria-label="과업 담당"`, cls:'twho'+(L.length?' set':'')+(L.includes(user.name) && user.name!==own?' me':'')}); }
document.addEventListener('sy-who', e=>{ const id=e.detail.ds.twho; if(id==null) return; const t=taskOf(id); if(!t) return; const own=tOwn(), L=e.detail.list;
  SY.setWho(t, L.length===1 && L[0]===own ? [] : L); t.whoSet=1; taskChanged(); });
// 과업 알림 시각 (2026-12-01 · SY.timeBtn): t.time = '14:30' · 빼면 지움 — 담당 모두에게 그 시각 몇 분 전에 과업 알림 (js/group/15-lock-popups.js checkTimed)
document.addEventListener('sy-time', e=>{ const id=e.detail.ds.ptime; if(id==null) return; const t=taskOf(id); if(!t) return;
  if(e.detail.time) t.time=e.detail.time; else delete t.time; taskChanged(); });
// 과업 제목에 마우스를 올리면 과업 이름 전체(잘린 제목)를 공통 말풍선으로 (2026-12-22 · 같은 날 이름만으로 줄임 · 단체 화면 js/group/09-tasks.js gTaskTip 과 같게)
const pTaskTip = t => String(t.title||'').trim();   // 2026-12-22 운영팀 「말풍선에는 과업 이름만」 — 세부 과제 · 메모는 넣지 않음
function paintTasks(){
  const box=$('#taskList'), ae=document.activeElement;
  if(box.contains(ae) && (ae.tagName==='TEXTAREA' || (ae.tagName==='INPUT' && ae.type!=='checkbox' && !ae.readOnly && !ae.classList.contains('dpick')))) return;   // 메모 · 세부 과제를 쓰는 중이면 다시 그리지 않음
  const today=todayYmd();
  box.innerHTML = sortedTasks().map(t=>{ const due=t.due||today, late=!t.done && due<today, subsDone=(t.xsubs||[]).every(x=>x.done), fold=t.done && subsDone && !openDone.has(t.id);   // 세부 과제가 다 체크돼야 접힘 (2026-11-18)
    return `<li class="task${t.done?' done':late?' late':''}${fold?' collapsed':''}" data-id="${esc(t.id)}">`
      + `<div class="task-h">${t.done?'':`${SY.dragHandle()}`}<span class="task-c"><input type="checkbox" data-tk="${esc(t.id)}"${t.done?' checked':''} title="체크하면 완료"><input class="ttl" data-tttl="${esc(t.id)}" value="${esc(t.title)}" data-ime="ko" spellcheck="false" autocomplete="off" title="${esc(pTaskTip(t))}"></span>`
      + `${t.done && subsDone?`<button type="button" class="texp" data-texp="${esc(t.id)}">${fold?'자세히 ▾':'접기 ▴'}</button>`:''}`
      + '<span class="tctl">' + tWhoSel(t)
      + `<label class="tdue" title="마감일 · 바꿀 수 있음">${late?'기한 지남 ':'마감 '}<input type="date" ${t.done ? `data-tdue="${esc(t.id)}"` : SY.timeAttrs(t.time, `data-tdue="${esc(t.id)}" data-ptime="${esc(t.id)}"`)} value="${esc(due)}"></label>`
      + (t.done ? '' : SY.timeBtn(t.time, `data-ptime="${esc(t.id)}"`))   // 알림 시각 (2026-12-01 · 그 시각 몇 분 전에 과업 알림)
      + `<button type="button" class="tsave" data-tsave="${esc(t.id)}" title="이 과업의 고친 내용(체크 · 제목 · 마감일 · 메모 · 세부 과제)을 지금 저장">저장</button>`
      + `<button type="button" class="del" data-tdel="${esc(t.id)}" title="이 과업 삭제 (확인 뒤)" aria-label="과업 삭제">×</button></span></div>`
      + subsHTML(t) + `<textarea data-tm="${esc(t.id)}" data-fold="3" lang="ko" data-ime="ko" placeholder="메모">${esc(t.memo||'')}</textarea></li>`; }).join('');
  enhanceDates(box);   // 마감일 = 방문일 방식 날짜 칸
}
// 다른 사람 · 다른 PC 가 체크한 과업을 열어 둔 통화에도 받음 (2026-12-01 · 담당이 여러 명이면 한 사람이 체크하면 모두에게서 끝)
//  예전: 고치던 중이면 새로 받지 않아, 그 뒤 저장하면 예전 상태로 덮어 과업이 모두에게 다시 나타났음 (js/group/09-tasks.js taskSync 와 같은 규칙)
//  견줄 기준 = 이 화면이 마지막으로 열거나 저장한 기록(cur)의 과업 · 서버 쪽만 바뀐 완료 · 되돌리기 · 세부 과제 체크만 받음 (여기서도 바꾼 것은 여기 것을 둠)
let pTkBase=null;   // {cur, tasks}: 같은 cur 에서 앞서 받은 과업 (받은 뒤 서버에서 또 바뀌어도 맞게)
const pTkCopy = x => JSON.parse(JSON.stringify(x==null ? null : x));
const pDoneSig = t => JSON.stringify([!!t.done, !!t.removed]);
const pSubSig = t => JSON.stringify((t.xsubs||[]).map(x=>[x.id, x.title, !!x.done]));
function pTaskSync(){
  if(!cur || pending.some(p=>p.action==='put' && p.item && p.item.id===cur.id)) return 0;   // 내 저장이 아직 안 갔으면 받은 목록이 더 옛것
  const latest=items.find(x=>x.id===cur.id); if(!latest || latest===cur || latest.history===cur.history) return 0;
  const srv=tasksOfItem(latest), base=pTkBase && pTkBase.cur===cur ? pTkBase.tasks : tasksOfItem(cur), sv=(()=>{ try{ return JSON.parse(saved); }catch(_){ return null; } })(), got=[];
  const take = (l, s, done) => { if(done) ['done','doneAt','doneBy','manualDone','removed'].forEach(k=>{ if(s[k]===undefined) delete l[k]; else l[k]=pTkCopy(s[k]); }); else { if(s.xsubs) l.xsubs=pTkCopy(s.xsubs); else delete l.xsubs; } };
  srv.forEach(s=>{ if(!s || !s.id) return; const b=base.find(x=>x.id===s.id), l=form.tasks.find(x=>x.id===s.id), v=sv && (sv.tasks||[]).find(x=>x.id===s.id);
    if(!b){ if(!l){ form.tasks.push(pTkCopy(s)); if(sv && !v) (sv.tasks=sv.tasks||[]).push(pTkCopy(s)); got.push(s.id); } return; }   // 다른 곳에서 더한 과업
    if(!l) return;   // 여기서 지운 과업
    if(pDoneSig(s)!==pDoneSig(b) && pDoneSig(l)===pDoneSig(b)){ take(l, s, true); if(v) take(v, s, true); got.push(s.id); }
    if(pSubSig(s)!==pSubSig(b) && pSubSig(l)===pSubSig(b)){ take(l, s, false); if(v) take(v, s, false); got.push(s.id); } });
  pTkBase={cur, tasks:pTkCopy(srv)};
  if(got.length && sv) saved=JSON.stringify(sv);   // 받아 온 것은 「고친 것」이 아님
  return got.length;
}
// 이미 저장한 통화면 과업을 바꾸자마자 저장 (단체 화면과 같음)
function taskSave(){ if(!cur) return; pTaskSync(); const item=toItem(); put(item); cur=item; saved=JSON.stringify(form); }
const taskOf = id => form.tasks.find(x=>x.id===id);
function taskChanged(save=true){ touch(); paintTasks(); if(save) taskSave(); paintForm(); }
$('#taskAdd').addEventListener('submit', e=>{ e.preventDefault(); const v=$('#taskAddIn').value.trim(); if(!v) return;
  form.tasks.push({id:'t'+Date.now().toString(36), title:v, done:false, memo:'', at:new Date().toISOString(), due:todayYmd(), by:user.name||''});   // 마감은 오늘 (바꿀 수 있음)
  $('#taskAddIn').value=''; taskChanged(); $('#taskAddIn').focus(); });
function addXsub(tid){ const inp=document.querySelector(`#taskList [data-xadd="${CSS.escape(tid)}"]`), v=inp?inp.value.trim():'', t=taskOf(tid); if(!v || !t) return;
  (t.xsubs ||= []).push({id:'x'+Date.now().toString(36), title:v, done:false}); if(t.done){ t.done=false; t.doneAt=''; }
  inp.blur(); taskChanged(); document.querySelector(`#taskList [data-xadd="${CSS.escape(tid)}"]`)?.focus(); }
$('#taskList').addEventListener('change', e=>{ const d=e.target.dataset;
  if(d.tttl){ const t=taskOf(d.tttl); if(!t) return; const v=e.target.value.trim(); if(!v){ e.target.value=t.title; return; } if(v!==t.title){ t.title=v; t.titleSet=1; taskChanged(); } return; }   // 과업 제목 고치기 (제목을 눌러서)
  if(d.xsub){ const [tid,xid]=d.xsub.split('|'), t=taskOf(tid), x=t&&(t.xsubs||[]).find(s=>s.id===xid); if(!x) return; x.done=e.target.checked;
    const all=(t.xsubs||[]).every(s=>s.done); if(all && !t.done){ t.done=true; t.doneAt=new Date().toISOString(); t.doneBy=user.name||''; } if(!all && t.done && !t.manualDone){ t.done=false; t.doneAt=''; } taskChanged(); return; }   // 세부 과제가 모두 끝나면 완료 (위 체크로 끝낸 과업은 그대로)
  if(d.tdue){ const t=taskOf(d.tdue); if(t && e.target.value){ t.due=e.target.value; t.dueSet=1; taskChanged(); } return; }
  if(d.tk){ const t=taskOf(d.tk); if(!t) return; t.done=e.target.checked; t.doneAt=t.done?new Date().toISOString():''; t.doneBy=t.done?(user.name||''):''; if(t.done) t.manualDone=1; else { delete t.manualDone; if((t.due||'')<todayYmd()){ t.due=todayYmd(); t.dueSetAt=new Date().toISOString(); }   /* 다시 열면 오늘 마감 (2026-11-19) */ (t.xsubs||[]).forEach(x=>x.done=false); } taskChanged(); }   // 위 체크 = 완료 (세부 과제는 그대로, 다 체크될 때까지 접히지 않음)
});
$('#taskList').addEventListener('click', e=>{ const b=e.target.closest('button'); if(!b) return; const d=b.dataset;
  if(d.tsave){ document.activeElement?.blur(); setTimeout(()=>{ if(cur){ taskSave(); paintForm(); toast('저장했습니다.'); } else save(); },0); return; }   // 과업마다 「저장」 (새 통화면 통화 전체 저장)
  if(d.texp){ openDone.has(d.texp) ? openDone.delete(d.texp) : openDone.add(d.texp); paintTasks(); return; }
  if(d.tdel){ const t=taskOf(d.tdel), id=d.tdel; if(t) askDelete(`「${t.title}」 과업을 정말로 삭제할 건가요?`, ()=>{ form.tasks=form.tasks.filter(x=>x.id!==id); taskChanged(); toast('과업을 삭제했습니다.'); }); return; }   // 확인 팝업 뒤 삭제
  if(d.xdel){ const [tid,xid]=d.xdel.split('|'), t=taskOf(tid); if(t){ t.xsubs=(t.xsubs||[]).filter(s=>s.id!==xid); taskChanged(); } return; }
  if(d.xaddbtn){ addXsub(d.xaddbtn); return; }
  if(d.tmv){ const [id,dir]=d.tmv.split('|'), open=sortedTasks().filter(t=>!t.done), i=open.findIndex(t=>t.id===id), j=i+(+dir);   // ▲▼: 안 끝난 과업끼리
    if(i<0 || j<0 || j>=open.length) return; [open[i],open[j]]=[open[j],open[i]]; open.forEach((t,k)=>{ t.ord=k*10; t.ordSet=1; }); taskChanged(); }
});
$('#taskList').addEventListener('keydown', e=>{ if(e.target.dataset.tttl!==undefined){ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); e.target.blur(); } else if(e.key==='Escape'){ const t=(typeof taskOf==='function'?taskOf:(id=>tasks.find(x=>x.id===id)))(e.target.dataset.tttl); if(t) e.target.value=t.title; e.target.blur(); } } });   // 과업 제목: Enter = 확정, Esc = 되돌리기
$('#taskList').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing && e.target.dataset.xadd!==undefined){ e.preventDefault(); addXsub(e.target.dataset.xadd); } });   // 세부 과제: 적고 Enter
$('#taskList').addEventListener('input', e=>{ const id=e.target.dataset.tm; if(!id) return; const t=taskOf(id); if(t){ t.memo=e.target.value; delete t.memoAuto; delete t.memoMail; touchSoon(); } });   // 메모를 직접 고치면 문의 내용을 더 따라가지 않음
$('#taskList').addEventListener('focusout', e=>{ if(e.target.dataset.tm!==undefined) setTimeout(()=>{ taskSave(); paintForm(); },0); });   // 메모는 칸을 벗어나면 저장
// 끌어서 순서 바꾸기 (손잡이를 잡고 · 안 끝난 과업끼리) — 2026-12-05 공통 모듈 SY.sortable 로(헌법 스물셋)
SY.sortable($('#taskList'), {item:'li.task:not(.done)', onEnd: rows=>{ const ids=rows.map(li=>li.dataset.id), open=sortedTasks().filter(t=>!t.done), at=t=>{ const i=ids.indexOf(t.id); return i<0 ? ids.length : i; };
  open.map((t,k)=>[t,k]).sort((a,b)=>at(a[0])-at(b[0]) || a[1]-b[1]).forEach(([t],k)=>{ t.ord=k*10; t.ordSet=1; }); taskChanged(); }});
// history.eds = 이 통화를 저장한 사람들 (2026-11-30 · 관여한 사람 SY.involved — 저장하면 담당이 저장한 사람으로 바뀌므로 앞 담당도 여기 남김)
function toItem(f=form, base=cur){
  const id = base ? base.id : (Date.now().toString(36)+Math.random().toString(36).slice(2,6));
  const open = f.tasks.filter(t=>!t.done).length, first = String(f.note||'').split(/\n/)[0].slice(0,60);
  let h={}; try{ h=JSON.parse((base&&base.history)||'{}')||{}; }catch(_){}
  const was = base ? SY.realName(String(base.owner||base.takenBy||'').trim(), base) : ''   /* 옛 기록의 관리자 계정 이름은 그때 쓴 사람 (SY.realName) */, own = String(f.owner||'').trim() || was || String(user.name||'').trim();
  if(base ? own!==was : own!==String(user.name||'').trim()){ const now=new Date().toISOString(), me=user.name||'';   // 응대 담당을 바꿈 → 수정 기록 + ownerSet(예전 화면이 저장해도 담당이 그대로 · js/commonmgr.js dwSave 와 같은 표시)
    if(base) h={...h, h:[...(Array.isArray(h.h)?h.h:[]), {t:now, by:me, what:`[응대 담당 변경] ${was||'없음'} → ${own}`}]}; h={...h, ownerSet:{to:own, at:now, by:me}}; }
  return { ...(base||{}), id, saved: base ? base.saved : new Date().toISOString(), callStart: base ? base.callStart : (startedAt||new Date()).toISOString(),
    takenBy: base ? (base.takenBy || user.name || '') : (user.name || ''), owner: own, callType: CALL_TYPE,   // 응대 담당 (2026-12-24): 저장한 사람으로 바뀌지 않음 · 칸에서 바꿀 때만   // 과업 담당으로만 맡은 사람(2026-11-30)이 저장해도 통화 담당은 그대로 · h.ownerSet = 첫 화면에서 담당자를 바꾼 통화 (2026-11-30 · js/commonmgr.js dwSave) — 그 뒤로는 저장해도 담당이 그대로
    summary: [first, open ? `추후 과업 ${open}건` : ''].filter(Boolean).join(' · '), date: f.date, people: f.people,
    contact: f.name, phone: f.phone, email: String(f.email||'').trim(), note: f.note, memo: [f.cat&&`구분 ${f.cat}`, f.channel&&`채널 ${f.channel}`, f.product&&`상품 ${f.product}`, f.reportTo&&`보고전달자 ${f.reportTo}`, f.reserved&&`예약 여부 ${f.reserved}`].filter(Boolean).join(' / '),   // 시트 비고 칸에도 보이게
    history: JSON.stringify({...h, h:h.h||[], eds:[...new Set([...(Array.isArray(h.eds)?h.eds:[]), base&&base.owner, user.name].map(s=>String(s||'').trim()).filter(Boolean))], tasks:f.tasks, cat:f.cat||'', channel:f.channel||'', product:f.product||'', mail:String(f.mail||'').trim(), reportTo:f.reportTo||'', reserved:f.reserved||''}) };
}
function fromItem(r){ let h={}; try{ h=JSON.parse(r.history||'{}')||{}; }catch(_){} return { cat:h.cat||'', channel:h.channel||'', reportTo:h.reportTo||'', reserved:h.reserved||'', owner:SY.realName(String(r.owner||r.takenBy||'').trim(), r), name:r.contact||'', phone:r.phone||'', email:r.email||'', date:String(r.date||'').slice(0,10), people:r.people||'', product:h.product||'', mail:h.mail||'', note:r.note||'', tasks:tasksOfItem(r).map(t=>({...t})) }; }
