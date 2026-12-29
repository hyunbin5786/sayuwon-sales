// ▣ js/work/04-drag-move.js — 끌어 놓기(PC) · 끌어 놓기 확인 창 · 이름표 창(그날 출근 · 퇴근 시각) · 날 이름 · 휴일 · 변경 사유
  // ---------- 끌어 놓기 (PC) ----------
  let drag=null;
  //  달이 걸친 주 (2026-12-19 운영팀 「1월 근무표가 생성이 되면 작동이 되게」): 다른 달 날의 칸 · 이름표를 누르거나 끌기 시작하면 그 달 근무표로 넘어감(고른 날 = 그날 · 보이는 주는 그대로) — 그다음 옮기기 · 이름표 창 · 사유 · 수정 기록은 모두 그 달 표에
  //   그 달 근무표가 없으면 넘어가지 않음(칸이 흐린 읽기 전용 · js/work/03 edOth) · 다른 달 날로 끌어 옮기기는 막음(mvCheck)
  let ymSw=false;
  const ymTo = d => { const m=String(d||'').slice(0,7); if(!m || m===ym || !hist(opsWorkId(m, team))) return; ym=m; selDay=d; W=wOf(); medit=false; urlSet(); ymSw=true; };
  const ymSel = '.wk-g .wk-cell[data-day], .wk-g .wk-chip[data-day]';
  document.addEventListener('pointerdown', e=>{ const c=e.target.closest && e.target.closest(ymSel); if(c) ymTo(c.dataset.day); }, true);
  document.addEventListener('keydown', e=>{ if(e.key!=='Enter' && e.key!==' ') return; const c=e.target.closest && e.target.closest(ymSel); if(c) ymTo(c.dataset.day); }, true);
  const ymDraw = () => { if(!ymSw) return; ymSw=false; render(); };   // 넘어간 달로 다시 그림 — 누르기 · 끌기가 끝난 뒤(끄는 동안 그리면 끌기가 끊김)
  document.addEventListener('click', e=>{ if(e.target.closest && e.target.closest(ymSel)) ymDraw(); }, true);
  document.addEventListener('dragend', ()=>setTimeout(ymDraw, 0));
  //  여러 명 한꺼번에 (2026-12-19 운영팀 「ctrl을 누르면 여러명을 선택해서 한꺼번에 옮길 수 있게 · 모두 같은 사유도 적용」): Ctrl(맥 ⌘)+누르기 = 이름표 고르기(다시 누르면 풂) · 고른 이름표 하나를 끌면 고른 사람 모두가 놓은 칸으로
  //   확인 창 · 사유는 한 번(모두 같은 사유) · 수정 기록은 사람마다 한 줄 · 맞바꾸기는 한 사람만 · Ctrl 없이 누르거나 Esc 면 고른 것 풂 · 다른 달 이름표를 고르면 앞서 고른 것은 풂
  const pkPaint = () => document.querySelectorAll('.wk-g .wk-chip[data-day]').forEach(c=>c.classList.toggle('pick', picks.has(pkKey(c.dataset.day, c.dataset.pos, c.dataset.s))));
  const pkClear = () => { if(!picks.size) return; picks.clear(); pkPaint(); };
  document.addEventListener('click', e=>{ const c=e.target.closest && e.target.closest('.wk-g .wk-chip[data-day]');
    //  2026-12-19 같은 날 운영팀 「클릭을 하면 선택이 되게 · 더블 클릭을 하면 그 사람의 근무 유형을 바꿀 수 있게」: Ctrl 없이 눌러도 고르기 · 이름표 창은 두 번 누르기(아래 dblclick)
    if(c){ e.preventDefault(); e.stopImmediatePropagation(); if(!W) return; const d=c.dataset.day, k=pkKey(d, c.dataset.pos, c.dataset.s);
      if([...picks.values()].some(p=>p.day.slice(0,7)!==d.slice(0,7))) picks.clear();
      if(picks.has(k)) picks.delete(k); else picks.set(k, {day:d, pos:c.dataset.pos, s:c.dataset.s}); ymDraw(); pkPaint(); return; }
    if(picks.size && !(e.target.closest && e.target.closest('#mvModal'))) pkClear(); }, true);
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && picks.size && $('#mvModal').hidden) pkClear(); });
  //  두 번 누르기 = 그 사람 그날 이름표 창(출근 · 퇴근 시각 · 휴가 · 휴무) — 예전 한 번 누르기 자리 · 두 번 누르는 동안 고르기는 두 번 바뀌어 제자리
  document.addEventListener('dblclick', e=>{ const c=e.target.closest && e.target.closest('.wk-g .wk-chip[data-day]'); if(!c || !W || !c.matches('[data-tm]')) return; e.preventDefault();
    const k=pkKey(c.dataset.day, c.dataset.pos, c.dataset.s); if(picks.has(k)){ picks.delete(k); pkPaint(); } chipOpen(c); });
  const manyWhat = (L, to, copy) => `${L.map(f=>show(f.s)).join(', ')} (${L.length}명) ${copy ? '그대로 + ' : '→ '}${spot(to.day, to.pos)}${copy ? '에도' : ''}`;
  document.addEventListener('dragstart', e=>{ const c=e.target.closest && e.target.closest('.wk-g .wk-chip'); if(!c) return;
    drag={day:c.dataset.day, pos:c.dataset.pos, s:c.dataset.s}; if(picks.size>1 && picks.has(pkKey(drag.day, drag.pos, drag.s))){ drag.many=[...picks.values()]; document.querySelectorAll('.wk-g .wk-chip.pick').forEach(x=>x.classList.add('drag')); } try{ e.dataTransfer.setData('text/plain', c.dataset.s); e.dataTransfer.effectAllowed='copyMove'; }catch(_){} c.classList.add('drag'); });
  document.addEventListener('dragend', e=>{ document.querySelectorAll('.wk-chip.drag,.wk-cell.over').forEach(x=>x.classList.remove('drag','over')); drag=null; });
  document.addEventListener('dragover', e=>{ const t=e.target.closest && e.target.closest('.wk-g .wk-cell'); if(!t || !drag) return; e.preventDefault();
    try{ e.dataTransfer.dropEffect = (e.altKey||e.ctrlKey) && drag.pos ? 'copy' : 'move'; }catch(_){}
    document.querySelectorAll('.wk-cell.over').forEach(x=>{ if(x!==t) x.classList.remove('over'); }); t.classList.add('over'); });
  document.addEventListener('dragleave', e=>{ const t=e.target.closest && e.target.closest('.wk-cell'); if(t && !t.contains(e.relatedTarget)) t.classList.remove('over'); });
  document.addEventListener('drop', e=>{ const t=e.target.closest && e.target.closest('.wk-g .wk-cell'); if(!t || !drag) return; e.preventDefault();
    const from={...drag}, to={day:t.dataset.day, pos:t.dataset.pos}, copy=(e.altKey||e.ctrlKey) && !!from.pos; drag=null; t.classList.remove('over');
    if(from.many){ moveAsk(from, to, false, from.many); return; }
    moveAsk(from, to, copy); });   // 끌어 놓으면 확인 창 (2026-12-01)
  //  옮기기 · 넣기 · 빼기 하나로: from.pos 가 '' = 휴무에서 꺼냄 · to.pos 가 '' = 휴무로(뺌)
  //  한 사람을 from → to 로 (h = 달 줄 · from.pos '' = 휴무에서 꺼냄 · to.pos '' = 휴무로(뺌) · copy = 원래 자리에 남김) — 바뀌었으면 true
  function mvApply(h, from, to, s, copy){ const C=h.cells=h.cells||{}; let ch={s}, did=false;
    if(from.pos){ const L=(C[from.day]||{})[from.pos]||[], i=L.findIndex(x=>x && x.s===s); if(i<0) return false; ch={...L[i]}; if(!copy){ L.splice(i,1); did=true; } }
    if(to.pos){ C[to.day]=C[to.day]||{}; const L=C[to.day][to.pos]=C[to.day][to.pos]||[]; if(!L.some(x=>x && x.s===s)){ L.push(ch); did=true; } }
    if(to.pos && !(h.staff||[]).includes(s)) h.staff=[...(h.staff||[]), s];
    return did; }
  const spot = (d, p, base) => `${base && d===base ? '' : md(d)+' '}${p ? posName(p) : '휴무'}`;
  const mvWhat = (from, to, copy) => copy ? `${show(from.s)} · ${md(from.day)} ${posName(from.pos)} 그대로 + ${spot(to.day, to.pos, from.day)}에도` : `${show(from.s)} · ${md(from.day)} ${from.pos ? posName(from.pos) : '휴무'} → ${spot(to.day, to.pos, from.day)}`;
  //  옮겨도 되는지 (안 되면 이유)
  function mvCheck(from, to, copy){ if(from.day===to.day && from.pos===to.pos) return '-'; if(!from.pos && !to.pos) return '-';
    if(from.day.slice(0,7)!==to.day.slice(0,7)) return '다른 달 근무표로는 옮길 수 없습니다. 그 달 안에서 옮겨 주세요.';
    if(to.pos && (cellsOf(to.day)[to.pos]||[]).some(x=>x && x.s===from.s) && !(from.pos && from.day===to.day && !copy)) return `${show(from.s)} 님은 이미 그 자리에 있습니다.`; return ''; }
  //  이름표 창 「빼기」 · 휴대폰 「고치기」의 × · ＋ — 바로 (확정 뒤면 사유)
  //  휴가가 있는 날의 근무는 옮기지 않음 (2026-12-03 운영팀 「휴가를 넣은 경우에는 다른 곳으로 근무 일정이 변경되지 않게 · 모달로 알려주고」) — 끈 날 · 놓는 날 어느 쪽이든 그 사람의 휴가(반차 포함)가 있으면 막고 창으로 알림
  //   끌어 놓기 · 이름표 창 「빼기」 · 휴대폰 「고치기」의 × · ＋ 모두 · 맞바꿀 사람 목록에서도 그날 휴가인 사람은 뺌
  const lvOn = (s, days) => { for(const d of days){ const x=opsLeaveOn(LVA, s, d); if(x) return {d, x}; } return null; };
  function lvStop(s, days){ const b=lvOn(s, [...new Set(days)]); if(!b) return false;
    $('#noMvMsg').textContent=`${show(s)} 님은 ${md(b.d)} 「${b.x.kind}」 휴가가 있어 근무를 옮길 수 없습니다. 휴가를 없앤 뒤에 옮겨 주세요.`; openM('#noMvModal'); return true; }
  function moveChip(from, to, copy){ const bad=mvCheck(from, to, copy); if(bad){ if(bad!=='-') toast(bad); return; } if(lvStop(from.s, [from.day, to.day])) return;
    edit(h=>mvApply(h, from, to, from.s, copy), mvWhat(from, to, copy), {mv:mvRec(from, to, from.s, copy)}); }
  const mvRec = (from, to, s, copy, b) => ({s, fd:from.day, fp:from.pos||'', td:to.day, tp:to.pos||'', ...(copy ? {c:1} : {}), ...(b ? {b} : {})});

  // ---------- 끌어 놓기 확인 창 (2026-12-01 운영팀 「드래그앤드롭을 하면 팝업 · 맞다고 누르면 사유 · 트레이드와 그냥 배정 옮기기를 나눠서 · 트레이드는 그 사람도 옮김」) ----------
  //  「옮기기」 = 끈 사람만 · 「맞바꾸기」 = 놓은 칸의 사람(휴무 줄에 놓으면 그날 쉬는 사람) 가운데 고른 사람이 끈 사람의 원래 자리로
  //  사유: 확정 뒤에만 꼭(이 창에서 고름 · 확정 전에는 사유 칸이 없음) · Alt(Ctrl) 복사는 맞바꾸기 없음
  let mv=null;
  const mvCands = (from, to) => (to.pos ? (cellsOf(to.day)[to.pos]||[]).filter(x=>x && x.s).map(x=>x.s) : offOf(to.day)).filter(s=>s!==from.s && !lvOn(s, [from.day, to.day]));
  function moveAsk(from, to, copy, many){
    if(many){ if(many.some(f=>f.day.slice(0,7)!==to.day.slice(0,7))){ toast('다른 달 근무표로는 옮길 수 없습니다. 그 달 안에서 옮겨 주세요.'); return; }
      const seen=new Set(); many=many.filter(f=>{ const k=f.day+'|'+f.s; if(seen.has(k) || mvCheck(f, to, false)) return false; seen.add(k); return true; });
      if(!many.length){ toast('고른 사람은 모두 이미 그 자리에 있습니다.'); return; }
      for(const f of many) if(lvStop(f.s, [f.day, to.day])) return;
      if(many.length===1){ from=many[0]; many=null; } }
    if(!many){ const bad=mvCheck(from, to, copy); if(bad){ if(bad!=='-') toast(bad); return; } if(lvStop(from.s, [from.day, to.day])) return; }
    const cands = many ? [] : mvCands(from, to), canAdd = many ? !!to.pos && many.every(f=>f.pos) : !!(from.pos && to.pos); mv={from:many ? many[0] : from, to, copy, cands, canAdd, many};
    //  2026-12-03 운영팀 「그냥 옮기기는 없애줘 · 무조건 다 사유를 골라야 해서」 · 「항상 2개가 다 뜨게」: 이름을 「옮기기」로 · 「맞바꾸기」도 늘 보임 (맞바꿀 사람이 없는 칸이면 흐리게 · 못 고름)
    //  2026-12-04 운영팀 「드롭다운할 때 한 사람이 같은 날 2개의 구분에 있게」: 구분 → 구분으로 끌면 「여기에도 넣기」 = 원래 구분에 남기고 놓은 구분에도 (예전 Alt · Ctrl 끌기 복사와 같음 · 그렇게 끌면 처음부터 골라 둠) · 근무 규칙은 그대로(요일마다 구분 하나)
    $('#mvKind').innerHTML = `<label class="wk-ck"><input type="radio" name="mvk" value="move"${copy ? '' : ' checked'}><span>옮기기</span></label>`
      + `<label class="wk-ck${cands.length ? '' : ' off'}"${cands.length ? '' : ` title="${many ? '여러 명은 맞바꿀 수 없습니다' : '그 칸에 맞바꿀 사람이 없습니다'}"`}><input type="radio" name="mvk" value="trade" id="mvTrade"${cands.length ? '' : ' disabled'}><span>맞바꾸기</span></label>`
      + (canAdd ? `<label class="wk-ck"><input type="radio" name="mvk" value="add" id="mvAdd"${copy ? ' checked' : ''}><span>여기에도 넣기</span></label>` : '');
    $('#mvWho').innerHTML = cands.map(s=>`<option value="${esc(s)}">${esc(show(s))}</option>`).join(''); $('#mvWhoL').hidden=true;
    $('#mvWhyBox').hidden=!mvNeed();   // 사유는 확정 뒤에만 (2026-12-05 운영팀 「확정 전에 고칠 때에는 사유 입력을 없애줘 · 처음 근무표 짤 때에는 사유를 넣을 필요가 없으니까」 · 2026-12-01 「드롭다운으로 사유 · 입력창으로 상세 사유 · 드롭다운은 필수」는 확정 뒤 그대로)
    $('#mvWhy').innerHTML=`<option value="">고르기</option>`+reasons().map(r=>`<option>${esc(r)}</option>`).join(''); $('#mvEtc').value='';
    mvTrade(); showErr('#mvErr', ''); openM('#mvModal'); }
  //  맞바꿀 사람이 정해지면 그 사람이 어디로 가는지 글로
  const mvIsTrade = () => !!($('#mvTrade') && $('#mvTrade').checked);
  const mvNeed = () => !!mv && needWhy(mv.many ? mv.many.map(f=>f.s) : [mv.from.s, mvIsTrade() ? $('#mvWho').value : '']);   // 사유가 필요한가(고치는 사람의 팀이 확정 · 2026-12-19)
  const mvIsAdd = () => !!($('#mvAdd') && $('#mvAdd').checked);
  function mvTrade(){ if(!mv) return; const tr=mvIsTrade(), add=mvIsAdd(), b=$('#mvWho').value;
    $('#mvWhat').textContent = mv.many ? manyWhat(mv.many, mv.to, add) : mvWhat(mv.from, mv.to, add);
    $('#mvWhoL').hidden=!tr; $('#mvWhyBox').hidden=!mvNeed(); $('#mvOk').textContent = tr ? '맞바꾸기' : add ? '넣기' : '옮기기';
    $('#mvTr').textContent = tr && b ? `${show(b)} · ${spot(mv.to.day, mv.to.pos)} → ${spot(mv.from.day, mv.from.pos, mv.to.day)}` : ''; }
  //  옮기기 · 맞바꾸기 · 여기에도 넣기를 바꿔도 창 윗변 그대로 (헌법 스물여덟 6 · 2026-12-27 전체 QA)
  { const R = k => document.querySelector(`#mvModal input[name="mvk"][value="${k}"]`);
    SY_TABWIN.bind($('#mvModal > section'), {keys:()=>[...document.querySelectorAll('#mvModal input[name="mvk"]:not(:disabled)')].map(r=>r.value), cur:()=>{ const r=document.querySelector('#mvModal input[name="mvk"]:checked'); return r ? r.value : ''; }, show:k=>{ const r=R(k); if(r) r.checked=true; mvTrade(); }}); }
  $('#mvModal').addEventListener('change', e=>{ if(e.target.name==='mvk' || e.target.id==='mvWho') mvTrade();
    if(e.target.id==='mvWhy'){ showErr('#mvErr', ''); if(isEtc(e.target.value)) $('#mvEtc').focus(); } });
  $('#mvOk').onclick = () => { const M0=mv; if(!M0) return; const tr=mvIsTrade(), b=$('#mvWho').value, M={...M0, copy:M0.canAdd && mvIsAdd()};
    if(tr && !b){ showErr('#mvErr', '맞바꿀 사람을 골라 주세요.'); return; }
    let reason='';
    if(mvNeed()){ const r=$('#mvWhy').value, t=$('#mvEtc').value.trim();
      if(!r){ showErr('#mvErr', '사유를 골라 주세요.'); return; }
      if(isEtc(r) && !t){ showErr('#mvErr', '사유를 적어 주세요.'); $('#mvEtc').focus(); return; }
      reason = t ? `${r.replace(/\s*\(.*\)\s*$/,'')}: ${t}` : r; }   // 「사유: 상세」
    mv=null; closeM('#mvModal');
    if(M0.many){ const L=M0.many, to=M0.to, cp=M.copy; picks.clear();   // 여러 명 = 같은 사유로 한꺼번에 · 기록은 사람마다
      mchange(h=>{ let did=false; L.forEach(f=>{ if(mvApply(h, f, to, f.s, cp)) did=true; }); return did; }, manyWhat(L, to, cp), reason, {mv:mvRec(L[0], to, L[0].s, cp), many:L.map(f=>({what:mvWhat(f, to, cp), mv:mvRec(f, to, f.s, cp)}))}); return; }
    const back={day:M.to.day, pos:M.to.pos}, home={day:M.from.day, pos:M.from.pos};
    const what = tr ? `맞바꿈 · ${show(M.from.s)} ${md(M.from.day)} ${M.from.pos ? posName(M.from.pos) : '휴무'} ↔ ${show(b)} ${spot(M.to.day, M.to.pos, M.from.day)}` : mvWhat(M.from, M.to, M.copy);
    mchange(h=>{ const a=mvApply(h, M.from, M.to, M.from.s, M.copy); const c=tr ? mvApply(h, {...back, s:b}, home, b, false) : false; return a || c; }, what, reason, {mv:mvRec(M.from, M.to, M.from.s, M.copy, tr ? b : '')}); };
  $('#mvEtc').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#mvOk').click(); } });
  // ---------- 이름표 창 = 그날 출근 · 퇴근 시각 ----------
  //  2026-12-04 운영팀 「출근시간이 매일 달라지는 사람 · 그 사람을 누르면 출근시간을 따로 입력 · 정말 매일 다를 수도」: 근무 자리의 이름표를 누르면(PC 표 · 휴대폰 고른 날 목록) 그날 출근 · 퇴근
  //   저장 = 그날 그 사람의 이름표(cells 의 {s, in, out}) — 같은 날 구분 둘이면 둘 다 · 「기본」(비움) = 근태 설정 · 기본 시각 · 예전 표시 숫자 (9) 는 시각을 넣거나 비우면 지움(글자 표시는 그대로)
  //   확정 뒤면 다른 고치기처럼 사유를 고름(edit) · 예전 「표시 · 빼기」 창(2026-12-02 밤 없앰)의 자리를 씀
  //  2026-12-12 운영팀 「휴가 신청은 없애고 캘린더에서 변경」: 같은 창에 「휴가」 칸(없음 · 연차 · 반차 …) · 날짜 · 끝 날짜 · 메모 — 휴무 줄 이름표를 눌러도 이 창(시각 칸 없이 휴가만) · 저장 = lvPut(js/work/03)
  //   하루 휴가인 날 · 그날 근무가 아닌 사람은 시각 칸이 없음 · 휴가를 넣고 바꾸는 데는 사유를 묻지 않음(예전 휴가 신청과 같음) · 시각은 확정 뒤면 사유
  //  2026-12-12 운영팀 「1열에 휴무라는 구분은 없애고 · 휴가 드롭다운에서 휴무를 누르게」: 휴가 칸 맨 위에 「휴무」(OFFK) — 휴가(leaves)가 아니라 그날 근무 칸에서 빼는 것(예전 휴무 줄로 끌기와 같음 · 수정 기록 「… → 휴무」)
  //   쉬는 사람의 창은 「휴무」가 골라져 있고 「없음」으로 바꿔 저장하면 자기 구분(그 달 규칙의 그 요일 → 규칙의 기본 구분 → 근무 기본)으로 다시 넣음 · 휴무는 그날 하루만(날짜 · 메모 칸 없음) · 확정 뒤면 사유
  const OFFK='휴무';
  const lvReal = () => { const k=$('#lvKind').value; return k && k!==OFFK ? k : ''; };
  const chipHome = (n, d) => { const P=mpos(), ok=id=>P.some(p=>p.id===id), r=((W && W.rules)||{})[n], by=r ? byOf(r, ok) : {}, v=opsWmPos(WM(), teamH, n); return by[dowOf(d)] || (r && ok(r.pos) ? r.pos : '') || (ok(v) ? v : '') || chipOft(n, ok); };
  //  기본 구분이 없으면 그 달 근무표에서 그 사람이 가장 많이 들어간 구분 (2026-12-17 운영팀 「반차는 근무에 있어야」 — 기본 구분을 안 정한 사람도 근무 줄로)
  const chipOft = (n, ok) => { const c={}; Object.values((W && W.cells)||{}).forEach(D=>Object.entries(D||{}).forEach(([p, L])=>{ if(ok(p) && (L||[]).some(x=>x && x.s===n)) c[p]=(c[p]||0)+1; })); return Object.keys(c).sort((a, b)=>c[b]-c[a])[0]||''; };
  //  2열의 회색(휴무) 이름 누르기 = 바로 근무로 (2026-12-12 운영팀 「2열에서는 휴무인 사람을 누르면 근무로 바꿀 수 있도록」): 확인 창 → 자기 구분(chipHome)으로 넣음 · 휴가(연차 · 출장 …)인 사람은 예전처럼 이름표 창
  async function offToWork(c){ const d=c.dataset.day, n=c.dataset.s, home=chipHome(n, d);
    if(!home){ toast('기본 구분이 없어 근무로 넣을 수 없습니다. 멤버관리에서 기본 구분을 정해 주세요.'); return; }
    if(!(await ask(`${show(n)} 님을 ${md(d)} ${posName(home)} 근무로 바꿀까요?`, '근무로 바꾸기'))) return;
    edit(h=>mvApply(h, {day:d, pos:''}, {day:d, pos:home}, n, false), mvWhat({day:d, pos:'', s:n}, {day:d, pos:home}, false), {mv:mvRec({day:d, pos:''}, {day:d, pos:home}, n)}); }
  let chipCur=null, chipBase='', chipLv=null, chipHasT=false, chipWasOff=false;
  const chipSel = k => $(`#chipTimes [data-chipt="${k}"]`);
  let chipDef={in:'', out:''};   // 그 사람의 기본(근태 설정 → 기본) — 드롭다운에 처음부터 골라져 있고, 그대로면 「기본」(비움)으로 봄 (2026-12-05)
  const chipRd = k => { if(!chipHasT && !chipWasOff) return '';   /* 쉬던 사람을 「근무」로 바꿀 때 넣은 시각도 읽음 (2026-12-12) */ const v=SY.timeRead(chipSel(k)); return v===chipDef[k] ? '' : v; };
  const lvHalf = () => OPS_LV_HALF.includes($('#lvKind').value);
  //  근무 상태 (2026-12-12 운영팀 「근무 · 출장 · 휴가를 다 근무 상태로 보고 가장 위에서 선택 · 상태에 따라 아래 칸이 다르게」): 근무 = 출근 · 퇴근 / 출장 = 날짜 + 시작 시각 · 끝 날짜 + 끝 시각 · 메모(끝나면 바로 자기 구분 근무 — opsTripSpan) / 반차 · 반반차 = 출근 · 퇴근 · 날짜 · 메모 / 하루 휴가 = 날짜 · 끝 날짜 · 메모 / 휴무 = 칸 없음
    //  반차를 고르면 출근 · 퇴근 칸의 기본 시각도 반차 시각으로 (opslib OPS_HALF_T · 고친 시각은 그대로)
  let chipF0={in:'', out:''};
  const chipDefPaint = () => { const H=OPS_HALF_T[$('#lvKind').value]||{}, F={in:H.in||chipF0.in, out:H.out||chipF0.out}; if(F.in===chipDef.in && F.out===chipDef.out) return;
    const v={in:SY.timeRead(chipSel('in')), out:SY.timeRead(chipSel('out'))}; const I = v.in===chipDef.in ? '' : v.in, O = v.out===chipDef.out ? '' : v.out; chipDef=F;
    $('#chipTimes').innerHTML = `<div class="wk-tmr"><span>출근</span>${SY.timeSel(I, {attrs:'data-chipt="in"', def:F.in, label:'출근'})}</div><div class="wk-tmr"><span>퇴근</span>${SY.timeSel(O, {attrs:'data-chipt="out"', def:F.out, label:'퇴근'})}</div>`; };
  const lvSync = () => { chipDefPaint(); const raw=$('#lvKind').value, k=lvReal(), trip=k==='출장'; $('#chipTimes').hidden=!(raw==='' || lvHalf()); $('#lvRows').hidden=!k; $('#lvDs').hidden=!k; $('#lvD2L').hidden=!k || lvHalf(); $('#lvT1').hidden=$('#lvT2').hidden=!trip; $('#chipModal .panel').classList.toggle('trip', trip); $('#lvMemoL').hidden=!k; };
  const chipSnap = () => { const k=lvReal(); return JSON.stringify([chipRd('in'), chipRd('out'), $('#lvKind').value, k ? $('#lvD1').value : '', k && !lvHalf() ? $('#lvD2').value : '', k ? $('#lvMemo').value.trim() : '', k==='출장' ? SY.timeRead($('[data-tript="a"]')) : '', k==='출장' ? SY.timeRead($('[data-tript="b"]')) : '']); };
  const chipDirty = () => $('#chipSave').classList.toggle('dirty', chipSnap()!==chipBase);
  const chipErr = m => { showErr('#chipErr', m); if(!m) chipBad([]); };
  //  막힌 칸 표시 = 근무 상태 · 다른 시각 칸 빨간 테두리 (css/work.css .wk-tmr.bad) — 칸을 바꾸면 지움
  const chipBad = ks => { $('#lvKind').closest('.wk-tmr').classList.toggle('bad', ks.length>0); ['in', 'out'].forEach(k=>{ const e=chipSel(k); e && e.closest('.wk-tmr').classList.toggle('bad', ks.includes(k)); }); };
  let lvPrev='';
  function chipOpen(c){ const d=c.dataset.day, n=c.dataset.s, L=(W && W.cells && W.cells[d])||{}, X=Object.values(L).flat().filter(y=>y && y.s===n); if(!d || !n) return;
    if(!canMan(n)){ toast('본인과 같은 팀의 근태 관리자만 고칠 수 있습니다.'); return; }   // 근무 · 휴가 · 출장 신청과 수정 = 근태 관리자 · 관리자 계정 · 본인만 (2026-12-17 운영팀) — 1열 이름표를 끌어 옮기기는 그대로
    const lv=opsLeaveOn(opsLeaves(items), n, d); chipLv=lv; chipHasT = X.length>0 && !lvFullOf(lv, n, d);
    chipCur={day:d, pos:c.dataset.pos, s:n}; chipWasOff=!X.length;
    const B=attDef(), P=prefOf(n), T=opsWmTime(WM(), n, teamH), F={in:T.in||P.in||B.in, out:T.out||P.out||B.out}, I=   /* 기본으로 골라져 있는 시각 = 근무유형(자기 것 → 팀 기본) → 근태 설정 → 기본 — effOf 와 같은 순서 (2026-12-12) */ X.map(x=>okT(x.in)||mkIn(x)).find(Boolean)||'', O=X.map(x=>okT(x.out)).find(Boolean)||'';
    $('#chipTitle').textContent=`${show(n)} · ${md(d)}`;
    chipDef=F; chipF0={in:T.in||P.in||B.in, out:T.out||P.out||B.out};
    $('#chipTimes').innerHTML = `<div class="wk-tmr"><span>출근</span>${SY.timeSel(I, {attrs:'data-chipt="in"', def:F.in, label:'출근'})}</div>`
      + `<div class="wk-tmr"><span>퇴근</span>${SY.timeSel(O, {attrs:'data-chipt="out"', def:F.out, label:'퇴근'})}</div>`;
    $('#lvT1').innerHTML=SY.timeSel(lv && lv.t1, {attrs:'data-tript="a"', def:F.in, label:'출장 시작 시각'}); $('#lvT2').innerHTML=SY.timeSel(lv && lv.t2, {attrs:'data-tript="b"', def:F.out, label:'출장 끝 시각'});
    $('#lvKind').innerHTML=`<option value="">근무</option>`+[...new Set(['출장', OFFK, ...OPS_LV_KINDS, ...(lv ? [lv.kind] : [])])].map(k=>`<option${(lv ? k===lv.kind : chipWasOff && k===OFFK) ? ' selected' : ''}>${esc(k)}</option>`).join('');   // 「출장」을 맨 위로 (2026-12-12 운영팀)
    $('#lvD1').value=lv ? lv.d1 : d; $('#lvD2').value=lv ? lv.d2 : d; lvPrev=$('#lvD1').value; $('#lvMemo').value=lv ? (lv.memo||'') : ''; ['#lvD1', '#lvD2'].forEach(s=>$(s).dispatchEvent(new Event('change')));
    lvSync(); chipErr(''); chipBase=chipSnap(); chipDirty(); openM('#chipModal'); }
  //  시작 날짜를 바꾸면 끝 날짜가 비었거나 · 앞 시작 날짜와 같았거나 · 시작보다 앞이면 끝 날짜도 그날로
  $('#lvD1').addEventListener('change', ()=>{ const a=$('#lvD1').value, e=$('#lvD2'); if(a && a!==lvPrev && (!e.value || e.value===lvPrev || e.value<a)){ e.value=a; e.dispatchEvent(new Event('change')); } lvPrev=a; });
  $('#chipModal').addEventListener('change', ()=>{ lvSync(); chipDirty(); chipErr(''); });
  $('#chipModal').addEventListener('input', chipDirty);
  //  근무 상태(근무 · 출장 · 휴무 · 연차 …)를 바꿔도 창 윗변 그대로 — 가장 긴 상태 기준 (헌법 스물여덟 6 · 공통 SY_TABWIN · 2026-12-27 전체 QA)
  SY_TABWIN.bind($('#chipModal > section'), {keys:()=>[...$('#lvKind').options].map(o=>o.value), cur:()=>$('#lvKind').value, show:k=>{ $('#lvKind').value=k; lvSync(); }});
  $('#chipSave').onclick = async () => { const c=chipCur; if(!c) return; if(chipSnap()===chipBase && !(chipWasOff && lvHalf())){ closeM('#chipModal'); return; }   // 쉬는 날에 반차가 있던 예전 자료는 그대로 저장해도 근무 줄로
    const [i, o, kraw, d1, d2v, memo, t1, t2]=JSON.parse(chipSnap()), B0=JSON.parse(chipBase), kind = kraw===OFFK ? '' : kraw, k0 = B0[2]===OFFK ? '' : B0[2], E=chipLv;
    const goOff = kraw===OFFK && !chipWasOff, goOn = (kraw==='' || OPS_LV_HALF.includes(kraw)) && chipWasOff,   /* 반차 · 반반차 = 근무 줄 (2026-12-17 운영팀 「반차와 반반차는 근무에 있어야 · 휴무에서 바뀌면 근무로 다시 옮겨져야」) */ home = goOn ? chipHome(c.s, c.day) : '';
    const tCh=chipHasT && !goOff && (i!==B0[0] || o!==B0[1]), lCh=JSON.stringify([kind, d1, d2v, memo, t1, t2])!==JSON.stringify([k0, ...B0.slice(3)]);
    if(goOn && (i || o)){ const B=attDef(), P=prefOf(c.s), T=opsWmTime(WM(), c.s, teamH); if(tMin(o||T.out||P.out||B.out)<=tMin(i||T.in||P.in||B.in)){ chipErr('퇴근은 출근보다 늦어야 합니다.'); return; } }
    if(goOn && !home){ chipErr('기본 구분이 없어 근무로 넣을 수 없습니다. 멤버관리에서 기본 구분을 정해 주세요.'); return; }
    if(tCh){ const B=attDef(), P=prefOf(c.s), T=opsWmTime(WM(), c.s, teamH), I=i||T.in||P.in||B.in, O=o||T.out||P.out||B.out; if(tMin(O)<=tMin(I)){ chipErr('퇴근은 출근보다 늦어야 합니다.'); return; } }
    //  내 이름표의 퇴근을 계약 시각보다 늦게 고치면 「추가 근무 신청인가요?」 → 맞으면 저장하지 않고 머리줄 「출근」 에서 신청하라고 안내 (2026-12-17 운영팀)
    { const C=(OPS_HALF_T[kraw]||{}).out || chipF0.out; if(c.s===me && (kraw==='' || OPS_LV_HALF.includes(kraw)) && o && o!==B0[1] && C && tMin(o)>tMin(C)
        && await ask(`퇴근 ${o} 은 계약 퇴근 ${C} 보다 늦습니다. 추가 근무 신청인가요?`, '맞아요', '아니요')){
        closeM('#chipModal'); await ask('추가 근무는 머리줄 「출근」 단추를 눌러 「추가 근무 신청」 으로 신청해 주세요.', '확인', false); return; } }
    //  근무 상태 「근무」 인데 출근 · 퇴근이 설정(근무유형 → 근태 설정 → 기본)과 다르면 저장 막음 — 반차 등 상태를 바꿔야 함 (2026-12-29 운영팀 「이유없이 빠르게 퇴근하는 것은 없어」)
    //   i · o = 설정과 다를 때만 값이 있음(chipRd) · 예전에 저장된 다른 시각은 고치지 않고 그대로 저장하면(바뀐 것 없음) 위에서 그냥 닫힘
    if(kraw==='' && (tCh || goOn) && (i || o)){ chipBad([...(i ? ['in'] : []), ...(o ? ['out'] : [])]); chipErr(`근무 상태가 「근무」 이면 출근 ${chipF0.in} · 퇴근 ${chipF0.out} 과 같아야 합니다. 반차 등으로 상태를 바꿔 주세요.`); return; }
    const d2=d2v||d1;
    if(lCh){ if(E && !lvCan(E)){ chipErr('이 휴가는 본인 · 넣은 사람 · 근태 관리자만 바꿀 수 있습니다.'); return; }
      if(kind){ if(!d1){ chipErr('날짜를 넣어 주세요.'); return; } if(d2<d1){ chipErr('끝 날짜가 시작 날짜보다 앞입니다.'); return; } if(kind==='출장' && d1===d2 && tMin(t2)<=tMin(t1)){ chipErr('출장 끝 시각은 시작 시각보다 늦어야 합니다.'); return; }
        const same=opsLeaves(items).find(x=>x.name===c.s && x.d1<=d2 && d1<=x.d2 && (!E || x.id!==E.id));
        if(same && !(await ask(`${show(c.s)} 님은 ${md2(same)} 에 이미 「${same.kind}」 휴가가 있습니다. 그래도 저장할까요?`, '저장'))) return; } }
    const b=$('#chipSave'); b.disabled=true; chipErr('');
    try{ if(lCh) await lvPut(c.s, E, kind, d1, d2, memo, t1, t2); }catch(e){ chipErr(errMsg(e)); return; } finally{ b.disabled=false; }
    closeM('#chipModal');
    if(goOff){ edit(h=>{ const C=(h.cells||{})[c.day]||{}; let did=false; Object.keys(C).forEach(p=>{ const L=C[p]||[], n0=L.length; C[p]=L.filter(x=>!(x && x.s===c.s)); if(C[p].length!==n0) did=true; }); return did; },
        `${show(c.s)} · ${md(c.day)} ${posName(c.pos) || '근무'} → 휴무`, {mv:mvRec({day:c.day, pos:c.pos}, {day:c.day, pos:''}, c.s)}); return; }
    if(goOn){ edit(h=>{ const r=mvApply(h, {day:c.day, pos:''}, {day:c.day, pos:home}, c.s, false); if(r===false) return false; if(i || o) Object.values((h.cells||{})[c.day]||{}).flat().filter(y=>y && y.s===c.s).forEach(x=>{ if(i) x.in=i; if(o) x.out=o; }); return r; }, mvWhat({day:c.day, pos:'', s:c.s}, {day:c.day, pos:home}, false), {mv:mvRec({day:c.day, pos:''}, {day:c.day, pos:home}, c.s)}); return; }
    if(!tCh){ render(); toast('저장했습니다'); return; }
    edit(h=>{ const X=Object.values((h.cells||{})[c.day]||{}).flat().filter(y=>y && y.s===c.s); if(!X.length) return false;
        X.forEach(x=>{ if(i) x.in=i; else delete x.in; if(o) x.out=o; else delete x.out; if(mkIn(x)) delete x.m; }); },
      `${show(c.s)} · ${md(c.day)} 출퇴근 ${i||'기본'} ~ ${o||'기본'}`, {who:[c.s]}); };

  // ---------- 날 이름 · 휴일 ----------
  let dayCur='', dayBase='';
  const daySnap = () => JSON.stringify([$('#dayLab').value.trim(), $('#dayHol').checked]);
  const dayDirty = () => $('#daySave').classList.toggle('dirty', daySnap()!==dayBase);
  function dayOpen(d){ dayCur=d; const D=(W.days||{})[d]||{}; $('#dayTitle').textContent=`${+d.slice(5,7)}월 ${+d.slice(8)}일 (${DN[dowOf(d)]})`; $('#dayLab').value=D.label||''; $('#dayHol').checked=!!D.hol; dayBase=daySnap(); dayDirty(); openM('#dayModal'); setTimeout(()=>$('#dayLab').focus(), 0); }
  $('#dayLab').addEventListener('input', dayDirty); $('#dayHol').addEventListener('change', dayDirty);
  $('#dayLab').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#daySave').click(); } });
  $('#daySave').onclick = () => { const d=dayCur, lab=$('#dayLab').value.trim(), hol=$('#dayHol').checked; if(daySnap()===dayBase){ closeM('#dayModal'); return; } closeM('#dayModal');
    edit(h=>{ h.days=h.days||{}; if(lab || hol) h.days[d]={...(lab?{label:lab}:{}), ...(hol?{hol:1}:{})}; else delete h.days[d]; }, `${md(d)} 날 이름 ${lab||'없음'}${hol?' · 휴일':''}`); };

  // ---------- 변경 사유 ----------
  let whyDone=null;
  function askWhy(what){ return new Promise(ok=>{ whyDone=ok; $('#whyWhat').textContent=what;
    $('#whySel').innerHTML=`<option value="">고르기</option>`+reasons().map(r=>`<option>${esc(r)}</option>`).join(''); $('#whyEtc').value=''; showErr('#whyErr', '');
    document.body.appendChild($('#whyModal'));   // 다른 창(수정 기록 등) 위에서 열려도 맨 앞에 (2026-12-05 「사유 고치기」가 수정 기록 창 뒤에 떠 안 보이던 일 — 같은 층이면 뒤에 있는 창이 덮음)
    openM('#whyModal'); setTimeout(()=>$('#whySel').focus(), 0); }); }
  const isEtc = r => /^기타/.test(r);
  $('#whySel').addEventListener('change', ()=>{ showErr('#whyErr', ''); if(isEtc($('#whySel').value)) $('#whyEtc').focus(); });
  $('#whyOk').onclick = () => { const r=$('#whySel').value, t=$('#whyEtc').value.trim();
    if(!r){ showErr('#whyErr', '사유를 골라 주세요.'); return; }
    if(isEtc(r) && !t){ showErr('#whyErr', '사유를 적어 주세요.'); $('#whyEtc').focus(); return; }
    const f=whyDone; whyDone=null; closeM('#whyModal', true); f && f(t ? `${r.replace(/\s*\(.*\)\s*$/,'')}: ${t}` : r); };
  $('#whyEtc').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#whyOk').click(); } });

