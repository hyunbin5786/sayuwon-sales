// ▣ js/mailfwd.js — 메일 포워딩 화면 (mailfwd.html · 2026-12-23): 메일 제목 · 본문 · 포워딩 대상(직원 한 명 이상)을 적어 보냄 → 대상자의 첫 화면 「고객 요청 사안」 · 대상자 가운데 한 사람이 체크하면 메일 전체가 처리 완료
//  목록 = 모든 메일 포워딩(나눔 없이 한 목록 · 찾기) · 줄을 누르면 보기 창(본문 · 누가 처리 완료했나) · ?open=id 로 열면 그 메일
//  고치기 · 삭제는 보낸 사람만 — 보낸 사람이 메일을 열면 「고치기」 단추 없이 바로 고치는 창 하나(2026-12-23) (보낸 사람 = 보낸 그 사람 · 관리자 계정으로 들어왔으면 확인한 본인 — 예전 관리자 계정 이름은 SY_MF.byName 으로 그때 그 사람) (삭제 = 지운 표시 · 「삭제된 메일」에서 되살림) · 처리 완료 · 되돌림은 대상자 누구나
//  자료 읽기 · 쓰기는 js/mailfwdlib.js SY_MF (첫 화면과 같이 씀)
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc;
  const user = SY.user() || {}, me = user.name || '';
  $('#me').innerHTML = me ? `👤 <b>${esc(me)}</b>` : '';
  if(!me) $('#keyBox').hidden = false;
  const toast = (m, ms=2600) => SY.toast(m, ms);
  let items = [], members = [], loaded = false, viewId = '';   // viewId = 열린 메일 (보기 창 · 바로 고치는 창)
  const atLab = iso => { const x=new Date(iso||''); return isNaN(x) ? '' : `${SY.atYmd(iso)} ${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`; };
  const dayLab = iso => { const d=SY.atYmd(iso||''); return /^\d{4}-\d{2}-\d{2}$/.test(d) ? SY.dateDisp(d) : ''; };

  // ---------- 받기 ----------
  async function load(){
    try{ const j=await SY.list(); items=SY.live.apply(j.items||[]); loaded=true; $('#keyBox').hidden=true; }
    catch(e){ if(!loaded) $('#body').innerHTML=`<tr><td colspan="5" class="mf-empty err">${esc(e.code==='bad_key' ? SY.authFail() : '불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.')}</td></tr>`; return; }
    render(); openFromUrl(); if(!$('#viewModal').hidden && viewId) paintView(); if(!$('#editModal').hidden && edit) liveEdit();
    if(!migrated){ migrated=true; const m=await SY_MF.migrate(items, me).catch(()=>null);   // 예전 개인고객 응대 메일 포워딩 기록을 옮김 (js/mailfwdlib.js migrate)
      if(m && (m.made.length || m.gone.length)){ items=[...items.filter(x=>!m.gone.includes(x.id) && !m.made.some(y=>y.id===x.id)), ...m.made]; render(); } }
    mfSync(); }
  let migrated=false;
  //  나의 할일 › 운영의 과업 줄을 메일에 맞춤 (js/mailfwdlib.js sync · 2026-12-23) — 받은 뒤 · 보내기 · 대상 바꿈 · 처리 완료 되돌림 뒤
  async function mfSync(){ if(!me) return; const L=await SY_MF.sync(items, me).catch(()=>[]); if(!L.length) return;
    L.forEach(s=>{ const i=items.findIndex(x=>x.id===s.id); if(i>=0) items[i]=s; else items.push(s); }); render(); if(!$('#viewModal').hidden && viewId) paintView(); }
  SY.listCached().then(c=>{ if(c && !loaded){ items=c; render(); } }).catch(()=>{});
  SY.call({action:'members'}).then(j=>{ members=(j.members||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean); if(!$('#editModal').hidden) paintWho(); }).catch(()=>{});
  SY.live.on(m=>{ const id = m.t==='del' ? m.id : (m.item||{}).id; if(!id) return; const i=items.findIndex(x=>x.id===id);
    if(m.t==='del'){ if(i>=0) items.splice(i,1); } else if(i>=0) items[i]={...items[i], ...m.item}; else items.push(m.item);
    render(); if(!$('#viewModal').hidden && viewId===id) paintView(); if(!$('#editModal').hidden && edit && edit.id===id) liveEdit(); });
  SY.live.onRev(()=>load());
  document.addEventListener('sy-admlog', ()=>{ render(); if(!$('#viewModal').hidden && viewId) paintView(); if(!$('#editModal').hidden && edit) paintEdMeta(); if(!$('#trashModal').hidden && trash) paintTrash(); });   // 관리자 접속 기록을 받으면 예전 관리자 계정 이름을 그때 그 사람으로 다시 그림 (SY_MF.byName)
  setInterval(()=>{ if(document.visibilityState==='visible') load(); }, 30e3);
  window.addEventListener('focus', ()=>load());

  // ---------- 목록 ----------
  //  대상 이름표: 처리한 사람만 「처리 완료」 · 한 사람만 처리하면 메일 전체가 끝남 (2026-12-23) · 대상이 아닌 사람이 처리했으면 그 사람 이름표를 뒤에 더함 (같은 날 · 누구나 처리)
  const whoChips = d => [...new Set([...SY_MF.to(d), ...SY_MF.doneBy(d)])].map(n=>{ const ok=SY_MF.isDone(d, n), t=ok ? `${n} · 처리 완료 ${atLab(d.done[n].at)}` : n;
    return `<span class="mf-chip${ok ? ' ok' : ''}${n===me ? ' me' : ''}" title="${esc(t)}">${esc(n)}${ok ? '<small>처리 완료</small>' : ''}</span>`; }).join('');
  const stateOf = d => !SY_MF.to(d).length ? '<span class="mf-st">대상 없음</span>' : SY_MF.done(d) ? '<span class="mf-st ok">처리 완료</span>' : '<span class="mf-st">처리 전</span>';
  function render(){
    const q=$('#q').value.trim(), qn=SY.norm(q), all=SY_MF.rows(items);
    const L=all
      .filter(x=>!q || SY.fuzzy([x.d.title, SY_MF.byName(x.d, x.r), ...SY_MF.to(x.d)].join(' '), q) || SY.norm(x.d.body).includes(qn));   // 본문은 그대로 든 것만 (길어서)
    $('#sum').textContent = `${L.length}건`;
    $('#body').innerHTML = L.map(x=>`<tr class="mf-row${SY_MF.done(x.d) ? ' done' : ''}" data-open="${esc(x.r.id)}" tabindex="0">`
      + `<td class="mf-at">${esc(dayLab(x.d.at||x.r.saved))}</td><td class="mf-ttl"><b>${esc(x.d.title||'(제목 없음)')}</b></td><td class="mf-by">${esc(SY_MF.byName(x.d, x.r))}</td>`
      + `<td class="mf-to"><span class="mf-chips">${whoChips(x.d)}</span></td><td class="mf-stc">${stateOf(x.d)}</td></tr>`).join('')
      || `<tr><td colspan="5" class="mf-empty">${!loaded ? '' : q ? '찾은 메일이 없습니다.' : '메일 포워딩이 없습니다.'}</td></tr>`;
    if(!loaded && !L.length) $('#body').innerHTML = SY.skel('table', 5, {cols:5});
  }
  $('#q').addEventListener('input', render);
  $('#body').addEventListener('click', e=>{ const tr=e.target.closest('tr[data-open]'); if(tr) openView(tr.dataset.open); });
  $('#body').addEventListener('keydown', e=>{ const tr=e.target.closest('tr[data-open]'); if(tr && (e.key==='Enter' || e.key===' ')){ e.preventDefault(); openView(tr.dataset.open); } });

  // ---------- 창 열고 닫기 ----------
  const unOpen = () => { viewId=''; const u=new URL(location.href); if(u.searchParams.has('open')){ u.searchParams.delete('open'); history.replaceState(null, '', u.pathname+u.search+u.hash); } };
  const shut = m => { m.hidden=true; if(m.id==='viewModal') unOpen(); };
  document.addEventListener('click', e=>{ const x=e.target.closest('[data-x]'); if(x){ const m=x.closest('.pmodal'); if(m===$('#editModal')) closeEdit(); else if(m) shut(m); } });
  ['viewModal', 'trashModal'].forEach(id=>$('#'+id).addEventListener('mousedown', e=>{ if(e.target.id===id) shut(e.target); }));
  document.addEventListener('keydown', e=>{ if(e.key!=='Escape' || !$('#askModal').hidden) return;
    if(!$('#editModal').hidden){ e.preventDefault(); closeEdit(); return; }
    const m=['viewModal', 'trashModal'].map(id=>$('#'+id)).find(x=>!x.hidden); if(m){ e.preventDefault(); shut(m); } });

  // ---------- 쓰기 · 고치기 ----------
  //  창 하나 (2026-12-23 운영팀 「고치기를 누르면 화면 뒤에 뜨고 너비도 달라 · 고치기 버튼을 없애고 바로 다 수정」): 보낸 사람(SY_MF.isMine)이 메일을 열면 이 창에서 제목 · 본문 · 포워딩 대상을 바로 고침
  //   윗줄 = 보낸 사람 · 보낸 시각 · 상태 · 단추 = 삭제 · (대상이면) 처리 완료 / 되돌리기 · 저장(고치면 노란 점) · 그 밖의 사람은 아래 보기 창(읽기만 · 처리 완료)
  let edit=null, fTo=[], snap='';   // edit = 고치는 메일의 줄(없으면 새 메일) · snap = 처음 값 (「저장」 노란 점)
  const cur = () => JSON.stringify([$('#fTitle').value, $('#fBody').value, fTo]);
  const dirty = () => { $('#fSend').classList.toggle('dirty', !!edit && cur()!==snap); };
  function paintWho(){ $('#fWho').innerHTML = SY.whoBtn({sel:fTo, names:[...new Set([...members, ...fTo])].sort((a, b)=>a.localeCompare(b, 'ko')), def:'포워딩 대상', need:1, cls:'sy-sel in-head mf-whobtn', title:'포워딩 대상 (여러 명 가능)', attrs:'data-mfwho="1" aria-label="포워딩 대상"'}); }
  document.addEventListener('sy-who', e=>{ const d=e.detail||{}; if(!d.ds || !d.ds.mfwho) return; fTo=SY.names(d.list); paintWho(); dirty(); $('#fErr').textContent=''; });
  function fill(j){ $('#fTitle').value = j ? j.d.title||'' : ''; $('#fBody').value = j ? j.d.body||'' : ''; fTo = j ? SY_MF.to(j.d) : []; paintWho(); snap=cur(); dirty(); }
  function paintEdMeta(){ const r=edit && rowOf(edit.id), j=r && SY_MF.of(r); if(!j){ $('#fMeta').hidden=true; $('#fExtra').innerHTML=''; return; }
    const d=j.d, done=SY_MF.done(d), mine=!!me;   // 처리 완료 · 되돌리기는 누구나 (2026-12-23 운영팀 「막아둘 필요는 없어」)
    $('#fMeta').hidden=false;
    $('#fMeta').innerHTML = `<span>보낸 사람 <b>${esc(SY_MF.byName(d, r))}</b></span><span class="dot">·</span><span>${esc(atLab(d.at||r.saved))}</span><span class="dot">·</span>${stateOf(d)}`
      + SY_MF.doneBy(d).map(n=>`<span class="dot">·</span><span>${esc(n)} ${esc(atLab(d.done[n].at))}</span>`).join('');
    $('#fExtra').innerHTML = `<button type="button" class="btn" data-vdel>삭제</button>` + (mine ? (done ? `<button type="button" class="btn" data-vundo>처리 완료 되돌리기</button>` : `<button type="button" class="btn" data-vdone>처리 완료</button>`) : ''); }
  function openEdit(r){ const j=r ? SY_MF.of(r) : null; edit=j ? r : null; viewId = edit ? r.id : '';
    $('#editModal .mf-edit').classList.toggle('ed', !!edit);
    $('#editTitle').textContent = edit ? '메일 포워딩' : '새 메일 포워딩'; $('#fSend').textContent = edit ? '저장' : '보내기';
    fill(j); $('#fErr').textContent=''; $('#fSend').disabled=false; paintEdMeta();
    $('#editModal').hidden=false; setTimeout(()=>(edit ? $('#editModal .mf-edit') : $('#fTitle')).focus(), 0); }
  //  다른 사람이 그사이 바꾼 것: 내가 고치던 것이 없으면 칸도 새 값으로 · 고치던 중이면 칸은 그대로(저장할 때 최신 줄 위에 — SY_MF.change)
  function liveEdit(){ const r=rowOf(edit.id); if(!r){ $('#editModal').hidden=true; edit=null; unOpen(); toast('그사이 이 메일이 삭제되었습니다'); return; }
    const clean = cur()===snap; edit=r; if(clean) fill(SY_MF.of(r)); paintEdMeta(); }
  function closeEdit(){ const go=()=>{ $('#editModal').hidden=true; if(edit) unOpen(); edit=null; };
    if(cur()!==(edit ? snap : JSON.stringify(['', '', []]))) SY.ask('적던 내용을 버리고 닫을까요?', go, '버리기'); else go(); }
  ['#fTitle', '#fBody'].forEach(s=>$(s).addEventListener('input', ()=>{ dirty(); $('#fErr').textContent=''; }));
  $('#newBtn').onclick = () => openEdit(null);
  if(!new URLSearchParams(location.search).get('open')) openEdit(null);   // 메뉴로 들어오면 바로 새 메일 포워딩 창 (2026-12-23 운영팀)
  // 멤버관리에 없는 사람 (헌법 아홉): 이름만으로 멤버를 만들고(임시 사번 NEW-…) 대상으로 고름 — 첫 화면 공통 업무 「사번 입력」이 생김
  $('#fSend').onclick = async () => { const b=$('#fSend'), d={title:$('#fTitle').value, body:$('#fBody').value, to:fTo};
    const er=SY_MF.check(d); if(er){ $('#fErr').textContent=er; return; }
    if(!me){ $('#fErr').textContent=SY.authFail ? SY.authFail() : '로그인해 주세요.'; return; }
    b.disabled=true; const lab=b.textContent; b.textContent = edit ? '저장하는 중…' : '보내는 중…';
    try{ let saved;
      if(edit){ saved=await SY_MF.change(edit, j=>{ const at=new Date().toISOString(), T=SY.names(d.to), was=SY_MF.to(j.d), ch=[];
          if(String(j.d.title)!==String(d.title).trim()) ch.push('제목'); if(String(j.d.body)!==String(d.body)) ch.push('본문'); if(JSON.stringify(was)!==JSON.stringify(T)) ch.push(`대상 ${was.join(', ')} → ${T.join(', ')}`);
          if(!ch.length) return null;
          const done={}; T.forEach(n=>{ if((j.d.done||{})[n]) done[n]=j.d.done[n]; });   // 빠진 대상의 처리 표시는 지움 · 남은 사람 것은 그대로
          j.d={...j.d, title:String(d.title).trim(), body:String(d.body), to:T, done}; j.log=[...(j.log||[]), {at, by:me, what:'고침 · '+ch.join(' · ')}].slice(-60); return j; }); }
      else saved=await SY_MF.add(d, me);
      const i=items.findIndex(x=>x.id===saved.id); if(i>=0) items[i]=saved; else items.push(saved);
      if(edit){ edit=saved; fill(SY_MF.of(saved)); paintEdMeta(); render(); toast('저장했습니다'); }   // 고친 메일은 창을 그대로 두고 저장한 값으로 (목록도 바로)
      else { $('#editModal').hidden=true; render(); toast('보냈습니다'); } mfSync(); }
    catch(e){ $('#fErr').textContent = e.code==='bad_key' ? SY.authFail() : (e.message||'저장하지 못했습니다'); }
    finally{ b.disabled=false; b.textContent=lab; } };

  // ---------- 보기 ----------
  const rowOf = id => items.find(x=>x.id===id && !x.deleted);
  function openView(id){ const r=rowOf(id), j=r && SY_MF.of(r); if(j && SY_MF.isMine(j.d, r, me)){ openEdit(r); return; }   // 보낸 사람 = 바로 고치는 창
    viewId=id; $('#vErr').textContent=''; paintView(); $('#viewModal').hidden=false; setTimeout(()=>$('#viewModal .mf-view').focus(), 0); }
  function paintView(){ const r=rowOf(viewId), j=r && SY_MF.of(r);
    if(!j){ $('#vTitle').textContent='메일 포워딩'; $('#vMeta').textContent=''; $('#vBody').innerHTML='<p class="mf-empty">이 메일을 찾지 못했습니다 (삭제되었을 수 있습니다).</p>'; $('#vBtns').innerHTML=''; return; }
    const d=j.d, mine=!!me, done=SY_MF.done(d);   // 처리 완료 · 되돌리기는 누구나 (2026-12-23)
    $('#vTitle').textContent = d.title || '(제목 없음)';
    $('#vMeta').innerHTML = `<span>보낸 사람 <b>${esc(SY_MF.byName(d, r))}</b></span><span class="dot">·</span><span>포워딩 대상</span>`   // 한 줄: 보낸 사람 · 포워딩 대상 (이름표) · 보낸 시각 (2026-12-23 운영팀)
      + (!done && me ? SY.whoBtn({sel:SY_MF.to(d), names:[...new Set([...members, ...SY_MF.to(d)])].sort((a, b)=>a.localeCompare(b, 'ko')), def:'포워딩 대상', need:1, cls:'sy-sel in-head', title:'포워딩 대상 (담당) 변경', attrs:'data-mfvwho="1" aria-label="포워딩 대상 변경"'})   // 처리 전이면 누구나 담당(포워딩 대상)을 바꿈 — 첫 화면 고객 요청 사안의 담당과 같은 값 (2026-12-23 운영팀)
        : SY_MF.to(d).length ? `<span class="mf-chips">${whoChips(d)}</span>` : '<span>없음</span>') + `<span class="dot">·</span><span>${esc(atLab(d.at||r.saved))}</span>`;
    $('#vBody').textContent = d.body || '';
    $('#vBtns').innerHTML = (mine ? (done ? `<button type="button" class="btn" data-vundo>처리 완료 되돌리기</button>` : `<button type="button" class="btn primary" data-vdone>처리 완료</button>`) : ''); }
  document.addEventListener('sy-who', async e=>{ const D=e.detail||{}; if(!D.ds || !D.ds.mfvwho) return; const r=rowOf(viewId), to=SY.names(D.list); if(!r || !to.length){ paintView(); return; }
    try{ const s=await SY_MF.change(r, j=>{ if(SY.names(j.d.to).join(',')===to.join(',')) return null; j.d.to=to; j.log=[...(j.log||[]), {at:new Date().toISOString(), by:me, what:'포워딩 대상 '+to.join(', ')}].slice(-60); return j; });
      const i=items.findIndex(x=>x.id===s.id); if(i>=0) items[i]=s; render(); mfSync(); }
    catch(err){ $('#vErr').textContent = err.code==='bad_key' ? SY.authFail() : (err.message||'바꾸지 못했습니다'); }
    paintView(); });
  //  보기 창 · 바로 고치는 창의 단추 (삭제 · 처리 완료 · 되돌리기)
  const btnAct = async e=>{ const r=rowOf(viewId); if(!r) return; const b=e.target.closest('button'); if(!b) return; const inEd=!$('#editModal').hidden && !!edit, errEl=inEd ? $('#fErr') : $('#vErr');
    if(b.matches('[data-vdel]')){ SY.ask(`「${esc((SY_MF.of(r)||{d:{}}).d.title||'')}」 메일 포워딩을 삭제할까요?`, async ()=>{
        try{ await SY_MF.change(r, j=>{ j.log=[...(j.log||[]), {at:new Date().toISOString(), by:me, what:'삭제'}].slice(-60); return j; }).catch(()=>{});
          await SY.call({action:'del', id:r.id}); if(SY.live) SY.live.post({t:'del', id:r.id}); items=items.filter(x=>x.id!==r.id); if(inEd){ $('#editModal').hidden=true; edit=null; unOpen(); } else shut($('#viewModal')); render(); toast('삭제했습니다 · 「삭제된 메일」에서 되살릴 수 있습니다'); }
        catch(err){ errEl.textContent = err.code==='bad_key' ? SY.authFail() : '삭제하지 못했습니다: '+(err.message||''); } }); return; }
    const on = b.matches('[data-vdone]') ? true : b.matches('[data-vundo]') ? false : null; if(on===null) return;
    b.disabled=true;
    try{ const s=await SY_MF.setDone(r, me, on); const i=items.findIndex(x=>x.id===s.id); if(i>=0) items[i]=s; render(); if(inEd){ edit=s; paintEdMeta(); } else paintView(); toast(on ? '처리 완료로 표시했습니다' : '처리 완료를 되돌렸습니다');
      if(!on){ const t=await SY_MF.reopenTask(items, s.id, me).catch(()=>null); if(t){ const k=items.findIndex(x=>x.id===t.id); if(k>=0) items[k]=t; } mfSync(); } }
    catch(err){ b.disabled=false; errEl.textContent = err.code==='bad_key' ? SY.authFail() : (err.message||'저장하지 못했습니다'); } };
  $('#vBtns').addEventListener('click', btnAct); $('#fExtra').addEventListener('click', btnAct);
  let opened='';
  function openFromUrl(){ const id=new URLSearchParams(location.search).get('open')||''; if(!id || opened===id) return; opened=id; openView(id); }

  // ---------- 삭제된 메일 ----------
  let trash=null;
  function paintTrash(){ const L=(trash||[]).filter(r=>r.callType===SY_MF.TYPE && SY_MF.of(r)).sort((a,b)=>String(b.deleted||'').localeCompare(String(a.deleted||'')));
    $('#tBody').innerHTML = trash===null ? SY.skel('table', 3, {cols:5}) : L.map(r=>{ const d=SY_MF.of(r).d;
      return `<tr><td class="mf-at">${esc(atLab(r.deleted))}</td><td class="mf-ttl"><b>${esc(d.title||'(제목 없음)')}</b></td><td class="mf-by">${esc(SY_MF.byName(d, r))}</td><td>${esc(SY_MF.to(d).join(', '))}</td><td class="mf-tbtn">${SY_MF.isMine(d, r, me) ? `<button type="button" class="btn sm" data-restore="${esc(r.id)}">되살리기</button>` : ''}</td></tr>`; }).join('')
      || `<tr><td colspan="5" class="mf-empty">삭제된 메일 포워딩이 없습니다.</td></tr>`; }
  $('#trashBtn').onclick = async () => { trash=null; paintTrash(); $('#trashModal').hidden=false;
    try{ const j=await SY.call({action:'deleted'}); trash=j.items||[]; } catch(e){ trash=[]; $('#tBody').innerHTML='<tr><td colspan="5" class="mf-empty err">불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</td></tr>'; return; }
    paintTrash(); };
  $('#tBody').addEventListener('click', async e=>{ const b=e.target.closest('[data-restore]'); if(!b) return; const r=(trash||[]).find(x=>x.id===b.dataset.restore); if(!r) return;
    b.disabled=true;
    try{ const j=SY_MF.of(r); j.log=[...(j.log||[]), {at:new Date().toISOString(), by:me, what:'되살림'}].slice(-60); const it=SY_MF.item(r.id, j);
      const res=await SY.call({action:'put', item:it}); const s={...it, updated:(res && res.updated)||''}; if(SY.live) SY.live.post({t:'put', item:s});
      trash=trash.filter(x=>x.id!==r.id); items=[...items.filter(x=>x.id!==r.id), s]; paintTrash(); render(); toast('되살렸습니다'); }
    catch(err){ b.disabled=false; toast(err.code==='bad_key' ? SY.authFail() : '되살리지 못했습니다'); } });

  render(); if(me) load();
})();
