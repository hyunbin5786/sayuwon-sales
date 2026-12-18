// ▣ js/accident/02-side.js — 추후과업(개인업무 줄 · d.acc) · 창의 오른쪽 「진행」 · 보고 글(보험사 전달용 사고 경위 보고)
// ---------- 추후과업 (개인업무 줄 · d.acc = 사고 id) ----------
const accTasks = id => (window.opsItems||[]).filter(r=>r.callType===OPS_TYPES.task).map(r=>({r, j:opsParse(r)})).filter(o=>o.j && o.j.d && o.j.d.acc===id).map(o=>({r:o.r, j:o.j, d:o.j.d}))
  .sort((a,b)=>String(a.r.saved||'').localeCompare(String(b.r.saved||'')));
const accTaskDay = d => d.due || d.start || '';
const accTaskDone = d => !!(d.done||{})[accTaskDay(d)];
const accTaskName = d => String(d.title||'').replace(/^\[사고\][^—]*—\s*/, '');
async function accTaskPut(r, j, d, what){ const now=new Date().toISOString();
  const item={...r, owner:d.owner||r.owner||'', summary:`${d.title} · 반복 없음`.slice(0,120), history:JSON.stringify({...j, kind:'task', d, log:[...(j.log||[]), {at:now, by:accMe(), what}].slice(-60)})};
  await SY.call({action:'put', item});
  const L=(window.opsItems ||= []), i=L.findIndex(x=>x.id===item.id); if(i>=0) L[i]=item; else L.push(item);
  return item; }
function accTaskNew(x, title, who, tag, opt){ const d=x.d, now=new Date().toISOString(), W=SY.names(who);   // who = 맡을 사람(여러 명 · 과업은 하나 · 누구든 체크하면 끝)
  return accTaskPut({id:opsId(), callType:OPS_TYPES.task, saved:now, takenBy:accMe(), owner:W[0]||''}, {kind:'task', log:[]},
    SY.setOwners({title:`[사고] ${d.place||'장소 없음'} · ${d.type||''} — ${title}`, repeat:'none', due:(opt && opt.due) || opsToday(), memo:'', subs:(opt && opt.subs) || [], list:SY_AUTO.listOf('acctask'), acc:x.r.id, accTag:tag||'', accPlace:d.place||'', accDate:d.date||''}, W), '사고현황 접수에서 만듦'); }
//  남은 과업의 맡은 사람을 바꿈 (담당자를 바꿨을 때 · 예전 담당자들과 같은 사람들이 맡은 것만)
async function accTasksMove(id, from, to){ for(const t of accTasks(id).filter(t=>!accTaskDone(t.d) && (!SY.names(from).length || accSame(accTkOwners(t.d), from)))){
  const W=SY.names(to); await accTaskPut({...t.r, owner:W[0]||''}, t.j, SY.setOwners({...t.d}, W), `담당자 ${SY.names(from).join(', ')} → ${W.join(', ')}`); } }
async function accTaskCheck(t, on){ const d={...t.d, done:{...(t.d.done||{})}}, day=accTaskDay(d) || opsToday(); if(!d.due && !d.start) d.due=day;
  if(on) d.done[day]={at:new Date().toISOString(), by:accMe()}; else delete d.done[day];
  await accTaskPut(t.r, t.j, d, on?'완료':'완료 취소'); }
// 사고가 끝나면(처리 완료 · 삭제) 남은 과업도 끝낸 것으로
async function accTasksClose(id){ for(const t of accTasks(id).filter(t=>!accTaskDone(t.d))){ try{ await accTaskCheck(t, true); }catch(_){} } }
const accFail = e => toast('저장하지 못했습니다: '+((e && (e.code||e.message))||e));

// ---------- 창의 오른쪽 「진행」 (2026-11-28 다시 짬 · 단체예약 창처럼: 왼쪽 = 사고 내용(칸) · 오른쪽 = 진행 단계 · 추후과업 · 처리 이력 · 메모) ----------
//  오른쪽의 것은 누르는 대로 바로 저장된다 (서버의 지금 내용을 다시 받아 그것만 고침 · accPatch). 왼쪽 칸은 「저장」을 눌러야 저장된다.
const ACC_SHORT = ['사고 발생','보험 접수','현장 방문','손해사정중','처리 완료'];
const accDraft = {tk:'', who:'', note:'', ph:[], edit:'', edTx:'', up:0};   // 적던 것 (다시 그려도 남게) · ph = 메모에 붙일 사진 · edit = 고치는 메모 id
const accStageDates = d => [d.date, d.rcptDate, d.visitDate, d.adjDate, d.procDate];
function accStepsHTML(d, can){ const cur=ACC_ST.indexOf(accStatus(d)), dt=accStageDates(d);
  return `<ol class="acc-steps">${ACC_ST.map((s,i)=>{ const skip=i>0 && i<cur && !dt[i];   // 날짜 없이 지나간 단계 (보험 없이 끝낸 사고)
    return `<li class="${i<cur ? (skip?'skip':'done') : i===cur ? 'cur' : ''}"><button type="button" data-accstep="${i}"${can?'':' disabled'} title="${esc(s)}"><i>${(i<cur && !skip) || (i===cur && cur===4) ? '✓' : i+1}</i><b>${ACC_SHORT[i]}</b><small>${i<=cur && dt[i] ? esc(opsDateLabel(dt[i])) : ''}</small></button></li>`; }).join('')}</ol>` + (can && cur>0 ? `<div class="acc-step-back"><button type="button" class="btn sm" data-accstep="${cur-1}">이전 단계로</button></div>` : ''); }
function accTasksHTML(mine){ if(!accEd()) return `<p class="acc-none">저장한 뒤에 넣을 수 있습니다</p>`; const id=editRow.r.id, me=accMe(), L=accTasks(id), own=accOwners(form, editRow.r);
  const who=SY.names(accDraft.who).length ? SY.names(accDraft.who) : own;   // 맡을 사람 (여러 명 · 처음 = 담당자들)
  return (L.length ? `<ul class="acc-tasks">${L.map(t=>{ const dn=accTaskDone(t.d), W=accTkOwners(t.d), can=mine || W.includes(me);
        return `<li class="${dn?'done':''}"><label><input type="checkbox" data-acctk="${esc(t.r.id)}"${dn?' checked':''}${can?'':' disabled'}><span>${esc(accTaskName(t.d))}</span></label><small>${esc(W.join(', '))} · ${dn?'완료':'마감 '+esc(opsDateLabel(accTaskDay(t.d)))}</small></li>`; }).join('')}</ul>` : `<p class="acc-none">없음</p>`)
    + (mine ? `<div class="acc-add"><input id="accTkIn" data-ime="ko" placeholder="할 일 (적고 Enter)" autocomplete="off" value="${esc(accDraft.tk)}">${SY.whoBtn({sel:who, names:[...new Set([...own, me, ...(window.opsMembers||[])].filter(Boolean))], need:1, def:'맡을 사람', attrs:'data-acctkwho="1" id="accTkWho"', cls:'sy-sel', title:'맡을 사람'})}<button type="button" class="btn primary" id="accTkAdd">추가</button></div>` : ''); }
const accNoteWhen = t => { const x=new Date(t); return isNaN(x) ? '' : `${opsDateLabel(opsYmd(x))} ${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`; };
const accPhs = (L, del) => (L||[]).length ? `<div class="an-phs">${L.map((p,i)=>`<span class="an-ph"><img alt="${esc(p.name||'사진')}" data-phimg="${esc(p.id)}" data-accview="1">${del?`<button type="button" class="ph-x" data-accphdel="${i}" title="이 사진 빼기" aria-label="사진 빼기">×</button>`:''}</span>`).join('')}</div>` : '';
function accNotesHTML(){ if(!accEd()) return `<p class="acc-none">저장한 뒤에 남길 수 있습니다</p>`; const me=accMe(), L=(Array.isArray(form.notes) ? form.notes : []).slice().reverse();   // 새 것이 위
  return `<div class="acc-note-in"><textarea id="accNoteIn" data-ime="ko" rows="2" placeholder="메모 (적고 Enter)">${esc(accDraft.note)}</textarea>${accPhs(accDraft.ph, true)}`
      + `<div class="an-btns"><label class="btn">${accDraft.up ? '올리는 중…' : '사진 붙이기'}<input type="file" accept="image/*" multiple id="accNotePh" hidden></label><span class="sp"></span><button type="button" class="btn primary" id="accNoteAdd">메모 남기기</button></div></div>`
    + (L.length ? `<ol class="acc-notes">${L.map(n=>{ const ed=accDraft.edit===n.id;
        return `<li class="acc-note${n.del?' del':''}"><div class="an-h"><b>${esc(n.by||'')}</b><span>${esc(accNoteWhen(n.t))}${n.ed && !n.del ? ' · 고침' : ''}</span>${n.del ? '<span>지움</span>' : n.by===me && !ed ? `<span class="an-acts"><button type="button" class="an-x" data-accnedit="${esc(n.id)}">고치기</button><button type="button" class="an-x" data-accndel="${esc(n.id)}">지우기</button></span>` : ''}</div>`
          + (ed ? `<textarea id="accNoteEd" data-ime="ko" rows="3">${esc(accDraft.edTx)}</textarea><div class="an-btns"><span class="sp"></span><button type="button" class="btn" id="accNoteEdNo">그만</button><button type="button" class="btn primary" id="accNoteEdOk">고침 저장</button></div>`
               : `<div class="an-t">${esc(n.text||'')}</div>${n.del ? '' : accPhs(n.photos)}`) + `</li>`; }).join('')}</ol>` : ''); }
let accTab='side', accTabId='';
function accSidePaint(row, ro){ const side=document.getElementById('accSide'), box=document.querySelector('#editModal .edit-box'), tabs=document.getElementById('accTabs'); if(!side) return;
  box.classList.toggle('acc-quick', OPS_PAGE.fields===ACC_QFIELDS);
  if(OPS_PAGE.fields===ACC_QFIELDS){ box.classList.remove('acc-wide'); side.hidden=true; if(tabs) tabs.hidden=true; $('#eForm').dataset.tab='info'; accTabId=''; return; }   // 짧은 칸(휴대폰 새 접수)에는 진행 묶음 없이 (2026-12-01)
  box.classList.add('acc-wide'); side.hidden=false; if(tabs) tabs.hidden=false;   // 새로 접수할 때부터 진행 단계 · 뒤처리 묶음이 다 보임 (2026-11-28 · 새 접수의 단계는 「저장」할 때 같이 저장 · 추후과업 · 메모는 저장한 뒤)
  const rid=row ? row.r.id : 'new'; if(accTabId!==rid){ accTabId=rid; accTab=row ? 'side' : 'info'; accDraft.tk=accDraft.note=accDraft.edit=accDraft.edTx=accDraft.who=''; accDraft.ph=[]; }
  $('#eForm').dataset.tab=accTab; if(tabs) tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on', b.dataset.acctab===accTab));
  const mine=!ro;
  side.innerHTML=`<section class="acc-box"><h3>진행 단계</h3>${accStepsHTML(form, mine)}</section>`
    + `<section class="acc-box"><h3>추후과업</h3>${accTasksHTML(mine)}</section>`
    + `<section class="acc-box"><h3>처리 이력 · 메모</h3>${accNotesHTML()}</section>`
    ;
  side.querySelectorAll('img[data-phimg]').forEach(im=>{ phLoad(im.dataset.phimg).then(u=>{ im.src=u; }).catch(()=>{ im.alt='사진을 불러오지 못함'; im.classList.add('bad'); }); }); }
const accSide = () => accSidePaint(editRow, roBy);
// 바로 저장: 서버의 지금 내용을 다시 받아 그 위에 mut 만 (창에서 고치던 다른 칸은 「저장」을 눌러야 저장됨)
let accBusy=false;
async function accPatch(mut, what){ if(!accEd() || accBusy) return false; accBusy=true;
  try{ const id=editRow.r.id; await pull();
    const x=rows.find(y=>y.r.id===id); if(!x){ toast('이 사고 기록을 찾지 못했습니다 (지워졌을 수 있습니다).'); return false; }
    const d2=mut({...x.d}); const ok=await putRow({...x, d:d2}, what); if(ok===false) return false;
    editRow=putRow.last; return d2;
  } finally { accBusy=false; } }
async function accNotePatch(fn, what){ const d2=await accPatch(d=>({...d, notes:fn(Array.isArray(d.notes) ? d.notes.slice() : [])}), what); if(!d2) return false; form.notes=d2.notes; return true; }
async function accNoteAdd(){ const text=accDraft.note.trim(), ph=accDraft.ph.slice(); if((!text && !ph.length) || accDraft.up) return; const me=accMe(), n={id:'n'+Date.now().toString(36), t:new Date().toISOString(), by:me, text}; if(ph.length) n.photos=ph;
  if(!await accNotePatch(L=>[...L, n].slice(-300), '메모 남김')) return;
  accDraft.note=''; accDraft.ph=[]; accSide(); toast('메모를 남겼습니다.');
  const o=accOwners(editRow.d, editRow.r);   // 담당자가 아닌 사람이 남겼으면 담당자들의 나의 할일에 「메모 확인」 (아직 안 끝낸 것이 있으면 또 만들지 않음)
  if(o.length && !o.includes(me)){ const k=await accFire('memo', editRow, o); if(k) accSide(); } }
// 메모에 붙일 사진: 분실물 사진과 같은 저장 (줄여서 올림 · opsboard.js phShrink · 5장까지)
async function accNotePhAdd(files){ const left=5-accDraft.ph.length; if(left<=0){ toast('사진은 메모 하나에 5장까지입니다.'); return; } accDraft.up++; accSide(); let fail='';
  for(const f of files.slice(0, left)){ try{ const s=await phShrink(f), j=await SY.call({action:'mentImgPut', name:'사고현황 메모 사진'+(s.mime==='image/png'?'.png':'.jpg'), mime:s.mime, data:s.data}); phCache[j.file.id]=s.url; accDraft.ph.push({id:j.file.id, name:j.file.name}); }catch(e){ fail=String(e.code||e.message||e); } }
  accDraft.up--; accSide(); if(fail) toast('사진을 올리지 못했습니다: '+fail); }
async function accStep(i){ const to=ACC_ST[i], from=accStatus(form); if(to===from) return;
  if(!accEd()){ form.status=to; accStageDate(form); paintForm(); return; }   // 새 접수: 화면에서만 바꿔 두고 「저장」할 때 같이 저장
  if(!accCan(editRow)) return;
  const d2=await accPatch(d=>{ d.status=to; accStageDate(d); return d; }, `단계 ${from} → ${to}`); if(!d2) return;
  form.status=to; ['rcptDate','visitDate','adjDate','procDate'].forEach(k=>{ if(!form[k] && d2[k]) form[k]=d2[k]; }); ['status','rcptDate','visitDate','adjDate','procDate'].forEach(k=>{ accBase[k]=form[k]; });   // 단계는 바로 저장됐으므로 「저장 안 한 수정」으로 치지 않음
  paintForm(); toast(`단계를 「${to}」(으)로 바꿨습니다.`); const x=editRow, o=accOwners(x.d, x.r);   // 단계가 바뀌면 그 단계의 과업(추후과업 관리에서 더한 것) · 처리 완료면 남은 과업을 먼저 끝냄
  if(to==='처리 완료') await accTasksClose(x.r.id); if(i>0) await accFire('st'+i, x, o); accSide(); }

// ---------- 보고 글 (보험사 전달용 「사고 경위 보고」 · 적어 둔 칸으로 만들어 복사) ----------
function accReport(d){ const L=['사고 경위 보고',''], line=(k,v)=>L.push(k+' : '+(v||'')), para=(t,v)=>{ if(v) L.push('', t, '', v); };
  let when=''; if(d.date){ const [y,m,dd]=d.date.split('-').map(Number); when=`${y}년 ${m}월 ${dd}일`; if(d.time){ const [h,mi]=d.time.split(':').map(Number); when+=` ${h<12?'오전':'오후'} ${(h%12)||12}시${mi?' '+mi+'분':''}경`; } }
  line('사고 일시', when); line('사고 장소', [d.place, d.addr].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(' / ')); line('방문 단체', [d.group, d.visitType].filter(Boolean).join(' · '));
  line('사고 대상자 성명', [d.person, d.personNote ? '('+d.personNote+')' : ''].filter(Boolean).join(' ')); line('사고 대상자 연락처', d.phone);
  line('대표 예약자', [d.booker, d.bookerPhone].filter(Boolean).join(' '));
  if(d.injury) line('부상 부위', d.injury); if(d.accNo) line('사고번호', d.accNo); if(d.policyNo) line('증권번호', d.policyNo);
  para('사고 내용', [d.what, d.action, d.after].filter(Boolean).join('\n\n'));
  para('추가 내용', [d.claim, +d.claimAmt ? '고객 측 청구 금액: '+accWon(d.claimAmt)+'원' : ''].filter(Boolean).join('\n\n'));
  if(d.cctv && d.cctv!=='미확인') para('CCTV', '사고 장소 CCTV '+d.cctv+(d.cctvKept && d.cctvKept!=='미확인' ? ' / 영상 '+d.cctvKept : ''));
  return L.join('\n'); }

