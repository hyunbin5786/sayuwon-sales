// ▣ js/work/03-leave.js — 휴가 신청 · 취소 · 옮김 사유로 휴가 넣기(관리자)
  // ---------- 휴가 신청 (2026-12-02 밤 운영팀 「개인이 미리 연차나 반차 신청한 게 뜨게 · 모두에게 공유 · 캘린더에도」) ----------
  //  신청 하나 = calls 한 줄 lv{…} (통화 구분 「휴가」 · js/opslib.js opsLeaves) · 취소 = cancel 에 적음(줄은 남음) · 취소는 본인 · 신청한 사람 · 근태 관리자
  const LVT='휴가', md2 = x => x.d2 && x.d2!==x.d1 ? `${md(x.d1)} ~ ${md(x.d2)}` : md(x.d1);
  function lvPaint(){ const v=ym; $('#lvTitle').textContent=`${+v.slice(5)}월 휴가`;
    if(!loaded){ $('#lvBody').innerHTML=SY.skel('list', 2, {lines:1, label:'휴가를 불러오는 중'}); return; }
    const L0=opsLeaves(items).filter(x=>x.d1.slice(0,7)<=v && x.d2.slice(0,7)>=v);
    //  사람 고르기 (2026-12-04 운영팀 「각 사람을 볼 수 있도록 드롭다운」) — 그 달 휴가가 있는 사람만 · 「모두」
    const NM=[...new Set(L0.map(x=>x.name))].sort((a,b)=>show(a).localeCompare(show(b),'ko')), ws=$('#lvWhoSel'); if(lvWho && !NM.includes(lvWho)) lvWho='';
    ws.innerHTML=`<option value="">모두</option>`+NM.map(n=>`<option value="${esc(n)}"${n===lvWho ? ' selected' : ''}>${esc(show(n))}</option>`).join(''); ws.hidden=!NM.length;
    const L=lvWho ? L0.filter(x=>x.name===lvWho) : L0;
    lvImpPaint();
    $('#lvBody').innerHTML = L.length ? `<ul class="wk-lvl">${L.map(x=>{ const A=[...new Set(opsTeamsOf(teamH, x.name).flatMap(admOf).concat(opsTeamsOf(teamH, x.name).length ? [] : admOf('')))], can = x.name===me || x.by===me || (A.length && A.includes(me)) || SY_TEAM.admin();   // 취소 = 본인 · 신청한 사람 · 그 사람 팀의 근태 관리자
        return `<li data-lv="${esc(x.id)}" class="${x.name===me ? 'me' : ''}${x.d2<today ? ' past' : ''}"><span class="wk-lvdt">${esc(md2(x))}</span><b>${esc(show(x.name))}</b><span class="wk-at lv">${esc(x.kind)}</span>${x.memo ? `<small>${esc(x.memo)}</small>` : ''}`
          + (can ? `<span class="wk-lvbtn"><button type="button" class="btn sm" data-lved="${esc(x.id)}">수정</button><button type="button" class="btn sm" data-lvcx="${esc(x.id)}">취소</button></span>` : '') + `</li>`; }).join('')}</ul>`
      : '<p class="wk-none wk-sume">신청한 휴가가 없습니다.</p>'; }
  let lvWho='';
  $('#lvTitle').insertAdjacentHTML('afterend', `<select class="sy-sel in-head wk-lvwho" id="lvWhoSel" aria-label="휴가 볼 사람" hidden></select>`);
  $('#lvWhoSel').addEventListener('change', e=>{ lvWho=e.target.value; lvPaint(); });

  // ---------- 옮김 사유로 휴가 넣기 (관리자 · 2026-12-04 운영팀 「확정짓기 전에 사람들 옮기면서 어떤 사람은 연차로 입력 · 그거 12월 휴가에 추가」) ----------
  //  수정 기록에서 사유가 휴가 쪽(연차 · 반차 · 병가 · 대체 휴무 · 경조 휴가 · 출장 · 「휴가」)인 옮김 가운데, 그 옮김으로 근무에서 빠진 사람 · 날 → 지금도 그날 근무가 없고 휴가 신청이 없으면 후보
  //   종류는 사유 글에서 짐작(없으면 연차) · 창에서 고침 · 넣기 = 휴가 신청과 같은 줄(lv…) 하루씩 · 승인신청서 같은 과업은 만들지 않음(이미 지난 옮김이라)
  const LV_GUESS=['오전 반차', '오후 반차', '반반차', '대체 휴무', '경조 휴가', '병가', '출장', '연차'];
  const lvReason = r => { r=String(r||''); return LV_GUESS.some(k=>r.includes(k)) || r.includes('휴가'); };
  function lvImpList(){ if(!W) return []; const LV=opsLeaves(items), out=[], seen=new Set();
    (W.log||[]).forEach(g=>{ if(g.undone || !lvReason(g.reason)) return; const v=mvOf(g); if(!v) return;
      const kind=LV_GUESS.find(k=>String(g.reason).includes(k))||'연차', P=[];
      if(v.fp && !v.c) P.push({s:v.s, d:v.fd}); if(v.b && v.tp) P.push({s:v.b, d:v.td});
      P.forEach(p=>{ const k=p.s+'|'+p.d; if(seen.has(k) || p.d.slice(0,7)!==ym) return; seen.add(k);
        if(Object.values((W.cells||{})[p.d]||{}).flat().some(x=>x && x.s===p.s)) return;   // 지금은 그날 근무가 있음
        if(opsLeaveOn(LV, p.s, p.d)) return;   // 이미 휴가
        out.push({...p, kind, reason:g.reason}); }); });
    return out.sort((a,b)=>a.d.localeCompare(b.d) || show(a.s).localeCompare(show(b.s),'ko')); }
  $('#lvAddBtn').insertAdjacentHTML('beforebegin', `<button type="button" class="btn sm" id="lvImpBtn" hidden>사유로 휴가 넣기</button>`);
  function lvImpPaint(){ const b=$('#lvImpBtn'); if(!b) return; const n=logAdm() ? lvImpList().length : 0; b.hidden=!n; b.textContent=`사유로 휴가 넣기 ${n}`; }
  document.body.insertAdjacentHTML('beforeend', `<div class="pmodal" id="lvImpModal" hidden><section class="panel wk-win wk-logwin" role="dialog" aria-modal="true" aria-labelledby="lvImpTitle" tabindex="-1">`
    + `<h2 id="lvImpTitle">사유로 휴가 넣기</h2><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>`
    + `<div class="wk-tw wk-logtw"><table class="wk-rt wk-lvimp" id="lvImpTbl"></table></div><p class="err" id="lvImpErr" hidden></p>`
    + `<div class="dm-btns win-top"><button type="button" class="btn primary" id="lvImpOk">넣기</button></div></section></div>`);
  $('#lvImpModal .win-x').onclick = () => closeM('#lvImpModal');
  let lvImp=[];
  $('#lvImpBtn').onclick = () => { if(!logAdm()) return; lvImp=lvImpList(); if(!lvImp.length) return;
    $('#lvImpTbl').innerHTML = `<thead><tr><th><input type="checkbox" id="lvImpAll" checked aria-label="모두"></th><th>날짜</th><th>근무자</th><th>종류</th><th>옮길 때 사유</th></tr></thead><tbody>`
      + lvImp.map((x,i)=>`<tr><td><input type="checkbox" data-lvi="${i}" checked aria-label="${esc(show(x.s))} ${esc(md(x.d))}"></td><td class="wk-nw">${esc(md(x.d))}</td><td class="wk-nw">${esc(show(x.s))}</td>`
        + `<td><select class="sy-sel" data-lvk="${i}">${OPS_LV_KINDS.map(k=>`<option${k===x.kind ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select></td><td>${esc(x.reason)}</td></tr>`).join('') + `</tbody>`;
    showErr('#lvImpErr', ''); openM('#lvImpModal'); };
  $('#lvImpTbl').addEventListener('change', e=>{ if(e.target.id==='lvImpAll') $('#lvImpTbl').querySelectorAll('[data-lvi]').forEach(c=>c.checked=e.target.checked); });
  $('#lvImpOk').onclick = async () => { const pick=[...$('#lvImpTbl').querySelectorAll('[data-lvi]:checked')].map(c=>({...lvImp[+c.dataset.lvi], kind:$(`#lvImpTbl [data-lvk="${c.dataset.lvi}"]`).value}));
    if(!pick.length){ showErr('#lvImpErr', '넣을 휴가를 골라 주세요.'); return; }
    const b=$('#lvImpOk'); b.disabled=true; showErr('#lvImpErr', ''); let bad=0;
    for(const x of pick){ try{ const at=new Date().toISOString();
        await putRow('lv'+opsId(), LVT, ()=>({name:x.s, kind:x.kind, d1:x.d, d2:x.d, memo:'', at, by:me, cancel:null, task:'', tasks:[], log:[{at, by:me, what:`신청 ${x.kind} ${md(x.d)} (근무표 옮김 사유 「${x.reason}」에서)`}]}), `휴가 ${x.s} ${x.kind} ${x.d}`); }
      catch(_){ bad++; } }
    b.disabled=false; closeM('#lvImpModal'); render(); toast(bad ? `${pick.length-bad}건 넣음 · ${bad}건 못 넣음` : `휴가 ${pick.length}건을 넣었습니다`); };
  let lvBase='';
  const lvSnap = () => JSON.stringify(['#lvWho', '#lvKind', '#lvD1', '#lvD2', '#lvMemo'].map(s=>$(s).value));
  const lvHalf = () => OPS_LV_HALF.includes($('#lvKind').value);
  const lvSync = () => { $('#lvD2L').hidden=lvHalf(); };
  let lvEd=null;   // 고치는 휴가 (없으면 새 신청)
  $('#lvAddBtn').onclick = async () => { await memP; lvEd=null; $('#lvMTitle').textContent='휴가 신청'; $('#lvSave').textContent='신청'; $('#lvWho').disabled=false; const staff=(W && W.staff)||roster(), names=[...new Set([...(staff.includes(me) ? [] : [me]), ...staff, ...memNames])].filter(Boolean);
    $('#lvWho').innerHTML=names.map(n=>`<option value="${esc(n)}"${n===me ? ' selected' : ''}>${esc(show(n))}</option>`).join('');
    $('#lvKind').innerHTML=OPS_LV_KINDS.map(k=>`<option>${esc(k)}</option>`).join('');
    const d0 = selDay && selDay>=today ? selDay : today;
    $('#lvD1').value=d0; $('#lvD2').value=d0; lvPrev=d0; $('#lvMemo').value='';   // 끝 날짜는 처음에 그날 (2026-12-02 운영팀) [ '#lvD1', '#lvD2' ].forEach(s=>$(s).dispatchEvent(new Event('change')));
    lvSync(); showErr('#lvErr', ''); lvBase=lvSnap(); $('#lvSave').classList.remove('dirty'); openM('#lvModal'); };
  //  시작 날짜를 바꾸면 끝 날짜가 비었거나 · 앞 시작 날짜와 같았거나 · 시작보다 앞이면 끝 날짜도 그날로
  let lvPrev='';
  $('#lvD1').addEventListener('change', ()=>{ const a=$('#lvD1').value, e=$('#lvD2'); if(a && a!==lvPrev && (!e.value || e.value===lvPrev || e.value<a)){ e.value=a; e.dispatchEvent(new Event('change')); } lvPrev=a; });
  $('#lvModal').addEventListener('change', ()=>{ lvSync(); $('#lvSave').classList.toggle('dirty', lvSnap()!==lvBase); });
  $('#lvModal').addEventListener('input', ()=>{ $('#lvSave').classList.toggle('dirty', lvSnap()!==lvBase); });
  //  휴가 과업 — 신청 · 수정 · 취소가 같이 씀
  //   2026-12-10 운영팀 「휴가 근태 과업은 없애줘 · 필요 없어」: 휴가 · 출장을 신청해도 과업(승인신청서 · 출장 신청서 · 품의서)을 만들지 않음 — 알림 창의 「휴가 · 근태 과업」 항목도 없앰
  //    이미 생긴 과업은 그대로(누르면 그 휴가 work.html?open=) · 저장돼 있던 설정(workcfg 의 lvTasks)은 지우지 않고 읽지 않음 · 휴가를 취소하거나 종류 · 날짜를 고치면 그 휴가의 아직 끝내지 않은 예전 과업은 지금처럼 지움(lvDropTasks)
  const lvtPlan = () => ({TL:[], tids:[]});
  async function lvMakeTasks(){ return 0; }
  //   지우기: 아직 끝내지 않은 휴가 과업(승인신청서 · 출장 신청서 …)은 지움(지워진 기록에 남음) · 끝낸 것은 그대로
  async function lvDropTasks(x){
    for(const tid of [...new Set([x.task, ...(x.tasks||[])].filter(Boolean))]){ const t=items.find(y=>y.id===tid && !y.deleted); let tj=null; try{ tj=JSON.parse((t && t.history)||'null'); }catch(_){}
      if(t && !(tj && tj.d && tj.d.done && Object.keys(tj.d.done).length)){ await SY.call({action:'del', id:t.id}).catch(()=>{}); if(SY.live && SY.live.post) SY.live.post({t:'del', id:t.id}); items=items.filter(y=>y.id!==t.id); } } }
  $('#lvSave').onclick = async () => { const E=lvEd, name=E ? E.name : $('#lvWho').value, kind=$('#lvKind').value, d1=$('#lvD1').value, d2v=lvHalf() ? '' : $('#lvD2').value, memo=$('#lvMemo').value.trim();
    if(!name || !kind){ showErr('#lvErr', '근무자와 종류를 골라 주세요.'); return; }
    if(!d1){ showErr('#lvErr', '날짜를 넣어 주세요.'); return; }
    if(d2v && d2v<d1){ showErr('#lvErr', '끝 날짜가 시작 날짜보다 앞입니다.'); return; }
    const d2=d2v||d1;
    if(E && lvSnap()===lvBase){ closeM('#lvModal'); return; }
    const same=opsLeaves(items).find(x=>x.name===name && x.d1<=d2 && d1<=x.d2 && (!E || x.id!==E.id));
    if(same && !(await ask(`${show(name)} 님은 ${md2(same)} 에 이미 「${same.kind}」 신청이 있습니다. 그래도 ${E ? '저장' : '신청'}할까요?`, E ? '저장' : '신청'))) return;
    const b=$('#lvSave'); b.disabled=true; showErr('#lvErr', '');
    try{ const at=new Date().toISOString();
      if(E){ //  수정 (2026-12-04 운영팀 「취소만 있잖아 · 수정도 · 사유가 수정되면 알림 과업으로 뜨게 하고 기존의 것은 지우게」) — 종류 · 날짜가 바뀌면 예전 과업은 지우고 새 종류 · 날짜로 다시 만듦 · 메모만 바뀌면 과업은 그대로
        const re = kind!==E.kind || d1!==E.d1 || d2!==E.d2, P = re ? lvtPlan(kind) : null;
        const ch=[kind!==E.kind ? `${E.kind} → ${kind}` : '', d1!==E.d1 || d2!==E.d2 ? `${md2(E)} → ${md2({d1, d2})}` : '', memo!==String(E.memo||'') ? `메모 ${memo || '없음'}` : ''].filter(Boolean).join(' · ');
        const ok=await putRow(E.id, LVT, h=>{ if(!h || h.cancel) return null; return {...h, kind, d1, d2, memo, ...(re ? {task:P.tids[0]||'', tasks:P.tids} : {}), log:[...(h.log||[]), {at, by:me, what:`수정 ${ch}`}]}; }, `휴가 ${name} ${kind} ${d1}`);
        if(!ok){ showErr('#lvErr', '이미 취소된 신청입니다.'); return; }
        let bad=0; if(re){ await lvDropTasks(E); bad=await lvMakeTasks(P, E.id, name, kind, d1, d2, at, '근무일정표 휴가 수정에서 만듦'); }
        closeM('#lvModal'); render(); toast(bad ? '저장했습니다 · 할일을 만들지 못했습니다' : '저장했습니다'); return; }
      const id='lv'+opsId(), P=lvtPlan(kind);
      await putRow(id, LVT, ()=>({name, kind, d1, d2, memo, at, by:me, cancel:null, task:P.tids[0]||'', tasks:P.tids, log:[{at, by:me, what:`신청 ${kind} ${md2({d1, d2})}${memo ? ` · ${memo}` : ''}`}]}), `휴가 ${name} ${kind} ${d1}`);
      const bad=await lvMakeTasks(P, id, name, kind, d1, d2, at, '근무일정표 휴가 신청에서 만듦');
      closeM('#lvModal'); render(); toast(bad ? '신청했습니다 · 할일을 만들지 못했습니다' : '신청했습니다'); }
    catch(e){ showErr('#lvErr', errMsg(e)); } finally{ b.disabled=false; } };
  //  수정 창 = 신청 창을 그대로 (근무자는 바꾸지 않음 · 사람을 바꾸려면 취소하고 새로 신청)
  document.addEventListener('click', e=>{ const c=e.target.closest && e.target.closest('[data-lved]'); if(!c) return;
    const x=opsLeaves(items).find(y=>y.id===c.dataset.lved); if(!x) return; lvEd=x;
    $('#lvMTitle').textContent='휴가 수정'; $('#lvSave').textContent='저장';
    const w=$('#lvWho'); w.innerHTML=`<option value="${esc(x.name)}">${esc(show(x.name))}</option>`; w.disabled=true;
    $('#lvKind').innerHTML=[...new Set([...OPS_LV_KINDS, x.kind])].map(k=>`<option${k===x.kind ? ' selected' : ''}>${esc(k)}</option>`).join('');
    $('#lvD1').value=x.d1; $('#lvD2').value=x.d2; lvPrev=x.d1; $('#lvMemo').value=x.memo||''; ['#lvD1', '#lvD2'].forEach(s=>$(s).dispatchEvent(new Event('change')));
    lvSync(); showErr('#lvErr', ''); lvBase=lvSnap(); $('#lvSave').classList.remove('dirty'); openM('#lvModal'); });
  document.addEventListener('click', async e=>{ const c=e.target.closest && e.target.closest('[data-lvcx]'); if(!c) return;
    const x=opsLeaves(items).find(y=>y.id===c.dataset.lvcx); if(!x) return;
    if(!(await ask(`${show(x.name)} · ${md2(x)} · ${x.kind} 신청을 취소합니다.`, '취소하기'))) return;
    try{ const at=new Date().toISOString(); await putRow(x.id, LVT, h=>{ if(!h || h.cancel) return null; return {...h, cancel:{at, by:me}, log:[...(h.log||[]), {at, by:me, what:'취소'}]}; }, `휴가 ${x.name} ${x.kind} ${x.d1} (취소)`);
      await lvDropTasks(x);
      render(); toast('취소했습니다'); }
    catch(er){ toast(errMsg(er)); } });

  //  캘린더의 이름표: 이름만 (끌어 옮기는 단추) + 휴가 종류 — 근태(근무 시간 · 근무 중 · 미퇴근)는 붙이지 않음 (2026-12-02 운영팀)
  let gL=[];
  //  2026-12-02 밤 운영팀 「가운데에 미출근은 빼줘」: 캘린더 이름표에는 미출근을 붙이지 않음 (출퇴근 상자 · 집계에는 그대로) · 휴가 신청이 있으면 그 종류(연차 · 오전 반차 …)를 먼저
  const chipAtt = (d, pid, nm) => { const lv=opsLeaveOn(gL, nm, d), lt=lv ? [' lv', `<i class="wk-ct lv">${esc(lv.kind)}</i>`, ` · ${lv.kind}${lv.memo ? ` (${lv.memo})` : ''}`] : null;
    return lt || ['', '']; };   // 2026-12-02 운영팀 「캘린더에 실제 근무시간을 적어줄 필요는 없어 · 사람 이름만 드래그할 수 있는 버튼」: 근무 시간 · 근무 중 · 미퇴근을 붙이지 않음 (출퇴근 상자 · 집계에는 그대로)
  //  2026-12-02 밤 운영팀 「사람 이름을 누르면 팝업이 뜨는데 그 기능은 의미없는 것 같아」: 이름표를 눌러 여는 「표시 · 빼기」 창을 없앰 (옮기기 · 휴무로 빼기는 끌어 놓기로)
  //  2026-12-04 운영팀 「출근일시가 8시 출근 6시 퇴근이 아닌 경우 그 사람은 표시 · 그 사람을 누르면 출근시간을 따로」: 근무 자리 이름표 = 기본과 다른 출퇴근 시각을 이름 뒤에(tmTag) · 누르면 그날 시각 창(chipOpen)
  let gOV={};
  const tmTag = (d, nm) => { const E=effOf(nm, d, gOV); return E.diff ? `<i class="wk-ct tm${E.day ? ' day' : ''}">${esc(tmTxt(E))}</i>` : ''; };
  const chip = (d, pid, x) => { const nm=x.s, mine=me && nm===me, [ac, at, tt]=chipAtt(d, pid, nm), E=pid ? effOf(nm, d, gOV) : null;
    return `<span class="wk-chip${mine?' me':''}${pid?'':' off'}${ac}" draggable="true" data-day="${d}" data-pos="${esc(pid)}" data-s="${esc(nm)}"${pid ? ' data-tm="1" tabindex="0" role="button"' : ''} title="${esc(nm)}${esc(tt||'')}${E ? ` · 출퇴근 ${E.in}~${E.out}${E.day ? ' (그날 정함)' : E.own ? ' (근태 설정)' : ''} · 눌러서 그날 시각 고치기` : ''}">${esc(show(nm))}${x.m && !mkIn(x)?`<small>(${esc(x.m)})</small>`:''}${pid ? tmTag(d, nm) : ''}${at}</span>`; };
  //  PC: 주마다 날짜 줄 + 자리 줄 + 휴무 줄 (같은 이름의 자리가 이어지면 이름 칸을 합침 — 봉정 두 줄)
  function gridHTML(){ gL=opsLeaves(items); gOV=ovMonth(ym); const P=mpos(), days=monthDays(ym), first=new Date(days[0]+'T00:00'), start=new Date(first); start.setDate(start.getDate()-first.getDay());
    const weeks=[]; for(let d=new Date(start); ; ){ const wk=[]; for(let i=0;i<7;i++){ const s=opsYmd(d); wk.push(s.slice(0,7)===ym ? s : ''); d.setDate(d.getDate()+1); } weeks.push(wk); if(opsYmd(d)>days[days.length-1]) break; }
    const dcls = d => { if(!d) return 'out'; const w=dowOf(d), D=dayInfo(d); return [w===6?'sat':'', (w===0||D.hol)?'sun':'', d===today?'today':'', d===selDay?'sel':''].filter(Boolean).join(' '); };
    const span=[]; P.forEach((p,i)=>{ span[i] = i && P[i-1].name===p.name ? 0 : P.slice(i).findIndex((q,k)=>k && q.name!==p.name); if(span[i]<0) span[i]=P.length-i; });
    return `<div class="wk-gw"><table class="wk-g"><colgroup><col class="wk-c0">${'<col>'.repeat(7)}</colgroup><thead><tr><th>구분</th>${CDOWS.map(w=>`<th class="${w===6?'sat':w===0?'sun':''}">${DN[w]}</th>`).join('')}</tr></thead>`
      + weeks.map(wk=>`<tbody><tr class="wk-dr"><th>구분</th>${wk.map(d=>`<td class="${dcls(d)}">${d ? `<button type="button" class="wk-dl" data-sel="${d}" title="이날 근무자">${+d.slice(8)}${dayInfo(d).label ? `<span>${esc(dayInfo(d).label)}</span>` : ''}</button>` : ''}</td>`).join('')}</tr>`
        + P.map((p,i)=>`<tr class="wk-pr">${span[i] ? `<th rowspan="${span[i]}"><button type="button" class="wk-pl" data-posedit="${i}" title="구분 고치기 · 삭제">${esc(p.name)}</button></th>` : ''}${wk.map(d=>d ? `<td class="wk-cell ${dcls(d)}" data-day="${d}" data-pos="${esc(p.id)}">${(cellsOf(d)[p.id]||[]).filter(x=>x && x.s).map(x=>chip(d, p.id, x)).join('')}</td>` : `<td class="out"></td>`).join('')}</tr>`).join('')
        + `<tr class="wk-or"><th>휴무</th>${wk.map(d=>d ? `<td class="wk-cell off ${dcls(d)}" data-day="${d}" data-pos="">${offOf(d).map(n=>chip(d, '', {s:n})).join('')}</td>` : `<td class="out"></td>`).join('')}</tr></tbody>`).join('')
      + `</table></div><div class="wk-gfoot"><button type="button" class="btn sm" id="posAddG">＋ 구분</button></div>`; }
  //  휴대폰: 달력(내 자리 · 휴무) + 고른 날의 자리별 근무자
  function mobHTML(){ gL=opsLeaves(items); gOV=ovMonth(ym); const days=monthDays(ym), pad=dowOf(days[0]), inStaff=me && (W.staff||[]).includes(me);
    if(!selDay || selDay.slice(0,7)!==ym) selDay = today.slice(0,7)===ym ? today : days[0];
    const short = n => String(n||'').split(/[\s/]/)[0].slice(0,3);
    const cell = d => { const w=dowOf(d), D=dayInfo(d), C=cellsOf(d);
      const mine=P0().filter(p=>(C[p.id]||[]).some(x=>x && x.s===me)), cnt=new Set(Object.values(C).flat().filter(x=>x && x.s).map(x=>x.s)).size;
      const sub = inStaff ? (mine.length ? `<em>${esc(short(mine[0].name))}</em>` : `<em class="off">휴</em>`) : `<em class="n">${cnt}명</em>`;
      return `<button type="button" class="wk-cd${w===6?' sat':''}${w===0||D.hol?' sun':''}${d===today?' today':''}${d===selDay?' on':''}${inStaff && mine.length?' work':''}" data-sel="${d}"><b>${+d.slice(8)}</b>${sub}${D.label?`<i>${esc(D.label)}</i>`:''}</button>`; };
    const my = inStaff ? days.filter(d=>Object.values(cellsOf(d)).some(L=>(L||[]).some(x=>x && x.s===me))).length : 0;
    const D=dayInfo(selDay), C=cellsOf(selDay);
    const row = p => { const L=(C[p.id]||[]).filter(x=>x && x.s), can=(W.staff||[]).filter(n=>!L.some(x=>x.s===n));
      return `<li><span class="wk-mp">${esc(p.name)}</span><span class="wk-mn">${L.map(x=>`<span class="wk-chip${me && x.s===me?' me':''}${lvTag(selDay, x.s) ? ' lv' : ''}" data-day="${selDay}" data-pos="${esc(p.id)}" data-s="${esc(x.s)}" data-tm="1" tabindex="0" role="button" title="${esc(show(x.s))} 그날 출퇴근 시각">${esc(show(x.s))}${x.m && !mkIn(x)?`<small>(${esc(x.m)})</small>`:''}${tmTag(selDay, x.s)}${lvTag(selDay, x.s)}${medit?`<button type="button" class="wk-cx" data-mdel="${esc(p.id)}" data-s="${esc(x.s)}" aria-label="${esc(show(x.s))} 빼기">×</button>`:''}</span>`).join('')}`
        + (medit && can.length ? `<select class="wk-madd" data-madd="${esc(p.id)}" aria-label="${esc(p.name)}에 넣기"><option value="">＋</option>${can.map(n=>`<option value="${esc(n)}">${esc(show(n))}</option>`).join('')}</select>` : (!L.length ? '<span class="wk-none">-</span>' : '')) + `</span></li>`; };
    const off=offOf(selDay);
    return `<div class="wk-m">`
      + (inStaff ? `<p class="wk-mine">${esc(show(me))} · 근무 ${my}일 · 휴무 ${days.length-my}일</p>` : '')
      + `<div class="wk-mcal">${CDOWS.map(w=>`<span class="wk-mh${w===6?' sat':w===0?' sun':''}">${DN[w]}</span>`).join('')}${'<span></span>'.repeat(pad)}${days.map(cell).join('')}</div>`
      + `<div class="wk-mday"><div class="wk-mdh"><b>${+selDay.slice(5,7)}월 ${+selDay.slice(8)}일 (${DN[dowOf(selDay)]})</b>${D.label?`<span class="wk-lab">${esc(D.label)}</span>`:''}`
      + `${medit ? `<button type="button" class="btn sm" data-dayedit="${selDay}">날 이름</button>` : ''}<button type="button" class="btn sm${medit?' primary':''}" id="meditBtn">${medit?'다 고침':'고치기'}</button></div>`
      + `<ul class="wk-ml">${P0().map(row).join('')}<li class="off"><span class="wk-mp">휴무</span><span class="wk-mn">${off.length ? off.map(n=>`<span class="wk-chip off${me && n===me?' me':''}${lvTag(selDay, n) ? ' lv' : ''}">${esc(show(n))}${lvTag(selDay, n)}</span>`).join('') : '<span class="wk-none">-</span>'}</span></li></ul></div></div>`; }
  const lvTag = (d, n) => { const lv=opsLeaveOn(gL, n, d); return lv ? `<i class="wk-ct lv">${esc(lv.kind)}</i>` : ''; };   // 휴대폰 고른 날 목록의 휴가 (2026-12-02 밤)
  const P0 = () => mpos();

