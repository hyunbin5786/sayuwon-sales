// ▣ js/work/03-leave.js — 휴가 신청 · 취소 · 옮김 사유로 휴가 넣기(관리자)
  // ---------- 휴가 (2026-12-02 밤 운영팀 「개인이 미리 연차나 반차 신청한 게 뜨게 · 모두에게 공유 · 캘린더에도」) ----------
  //  휴가 하나 = calls 한 줄 lv{…} (통화 구분 「휴가」 · js/opslib.js opsLeaves) · 없애기 = cancel 에 적음(줄은 남음)
  //  2026-12-12 운영팀 「○월 휴가 · 휴가 신청은 없애고 캘린더에서 변경」: 2열의 휴가 목록 · 「＋ 휴가 신청」 창 · 「사유로 휴가 넣기」를 없앰 — 캘린더에서 이름을 누르면 뜨는 창(js/work/04 chipOpen)의 「휴가」 칸으로 넣고 · 바꾸고 · 없앰
  //   저장 모양은 그대로(첫 화면 캘린더 · 근태 · 집계가 같은 줄을 읽음) · 이미 있는 휴가를 바꾸거나 없애는 것은 예전대로 본인 · 넣은 사람 · 그 사람 팀의 근태 관리자 · 관리자만(lvCan)
  const LVT='휴가', md2 = x => x.d2 && x.d2!==x.d1 ? `${md(x.d1)} ~ ${md(x.d2)}` : md(x.d1);
  const lvCan = x => { const T=opsTeamsOf(teamH, x.name), A=[...new Set(T.flatMap(admOf).concat(T.length ? [] : admOf('')))]; return x.name===me || x.by===me || (A.length && A.includes(me)) || SY_TEAM.admin(); };
  //   지우기: 아직 끝내지 않은 예전 휴가 과업(승인신청서 · 출장 신청서 … — 2026-12-10 부터 새로 만들지 않음)은 지움(지워진 기록에 남음) · 끝낸 것은 그대로
  async function lvDropTasks(x){
    for(const tid of [...new Set([x.task, ...(x.tasks||[])].filter(Boolean))]){ const t=items.find(y=>y.id===tid && !y.deleted); let tj=null; try{ tj=JSON.parse((t && t.history)||'null'); }catch(_){}
      if(t && !(tj && tj.d && tj.d.done && Object.keys(tj.d.done).length)){ await SY.call({action:'del', id:t.id}).catch(()=>{}); if(SY.live && SY.live.post) SY.live.post({t:'del', id:t.id}); items=items.filter(y=>y.id!==t.id); } } }
  //  넣기(E 없음) · 바꾸기(E 있고 kind 있음) · 없애기(E 있고 kind 없음) — 못 하면 던짐
  //  본인이 자기 휴가를 새로 넣거나 종류 · 날짜를 바꾸면 「근태 관리자에게 보고」 창 (2026-12-17 운영팀 · js/att.js syAtt.lvNotice)
  async function lvPut(name, E, kind, d1, d2, memo, t1, t2){ await lvPut0(name, E, kind, d1, d2, memo, t1, t2); if(name===me && kind && (!E || kind!==E.kind || d1!==E.d1 || d2!==E.d2) && window.syAtt && syAtt.lvNotice) syAtt.lvNotice(kind, d1, d2); }
  async function lvPut0(name, E, kind, d1, d2, memo, t1, t2){ const at=new Date().toISOString(), TT=kind==='출장' && t1 && t2 ? {t1, t2} : {}, tl=TT.t1 ? ` ${t1} ~ ${t2}` : '';   // t1 · t2 = 출장 시간 (시작 날의 시작 · 끝 날의 끝)
    if(!E){ if(!kind) return;
      await putRow('lv'+opsId(), LVT, ()=>({name, kind, d1, d2, ...TT, memo, at, by:me, cancel:null, task:'', tasks:[], log:[{at, by:me, what:`신청 ${kind} ${md2({d1, d2})}${tl}${memo ? ` · ${memo}` : ''} (근무 캘린더에서)`}]}), `휴가 ${name} ${kind} ${d1}`); return; }
    if(!kind){ const ok=await putRow(E.id, LVT, h=>{ if(!h || h.cancel) return null; return {...h, cancel:{at, by:me}, log:[...(h.log||[]), {at, by:me, what:'취소'}]}; }, `휴가 ${E.name} ${E.kind} ${E.d1} (취소)`);
      if(ok) await lvDropTasks(E); return; }
    const re = kind!==E.kind || d1!==E.d1 || d2!==E.d2;
    const ch=[kind!==E.kind ? `${E.kind} → ${kind}` : '', d1!==E.d1 || d2!==E.d2 ? `${md2(E)} → ${md2({d1, d2})}` : '', (TT.t1||'')!==String(E.t1||'') || (TT.t2||'')!==String(E.t2||'') ? `시간${tl || ' 없음'}` : '', memo!==String(E.memo||'') ? `메모 ${memo || '없음'}` : ''].filter(Boolean).join(' · ');
    const ok=await putRow(E.id, LVT, h=>{ if(!h || h.cancel) return null; const g={...h, kind, d1, d2, memo, ...(re ? {task:'', tasks:[]} : {})}; delete g.t1; delete g.t2; return {...g, ...TT, log:[...(h.log||[]), {at, by:me, what:`수정 ${ch}`}]}; }, `휴가 ${name} ${kind} ${d1}`);
    if(!ok) throw {message:'이미 없앤 휴가입니다'};
    if(re) await lvDropTasks(E); }

  //  캘린더의 이름표: 이름만 (끌어 옮기는 단추) + 휴가 종류 — 근태(근무 시간 · 근무 중 · 미퇴근)는 붙이지 않음 (2026-12-02 운영팀)
  let gL=[];
  //  2026-12-02 밤 운영팀 「가운데에 미출근은 빼줘」: 캘린더 이름표에는 미출근을 붙이지 않음 (출퇴근 상자 · 집계에는 그대로) · 휴가 신청이 있으면 그 종류(연차 · 오전 반차 …)를 먼저
  const chipAtt = (d, pid, nm) => { const lv=opsLeaveOn(gL, nm, d), lt=lv ? [lv.kind==='출장' ? ' lv trip' : OPS_LV_HALF.includes(lv.kind) ? ' part' : ' lv',   /* 반차 · 반반차 = 일부만 근무하는 날 → 보통 근무 이름표(흰 바탕) + 밑줄만 (2026-12-17 운영팀 「파란색 말고」 → 같은 날 「배경색은 흰색 · 밑줄만」) */ `<i class="wk-ct lv">${esc(lv.kind)}</i>`, ` · ${lv.kind}${lv.memo ? ` (${lv.memo})` : ''}`] : null;
    return lt || ['', '']; };   // 2026-12-02 운영팀 「캘린더에 실제 근무시간을 적어줄 필요는 없어 · 사람 이름만 드래그할 수 있는 버튼」: 근무 시간 · 근무 중 · 미퇴근을 붙이지 않음 (출퇴근 상자 · 집계에는 그대로)
  //  2026-12-02 밤 운영팀 「사람 이름을 누르면 팝업이 뜨는데 그 기능은 의미없는 것 같아」: 이름표를 눌러 여는 「표시 · 빼기」 창을 없앰 (옮기기 · 휴무로 빼기는 끌어 놓기로)
  //  2026-12-04 운영팀 「출근일시가 8시 출근 6시 퇴근이 아닌 경우 그 사람은 표시 · 그 사람을 누르면 출근시간을 따로」: 근무 자리 이름표 = 기본과 다른 출퇴근 시각을 이름 뒤에(tmTag) · 누르면 그날 시각 창(chipOpen)
  //  2026-12-12 운영팀 「캘린더에서 8시 30분 출근 18시 30분 퇴근이라는 글씨는 빼기 · 다르게 출근하는 것을 입력했으면 그 사람 이름 아래에 밑줄 · 올리면 뜨도록 · 툴팁으로 이름과 근무시간」:
  //   PC 캘린더 이름표 = 이름만(휴가 종류는 그대로) · 그날만 따로 넣은 시각이 있으면 밑줄(tmd) · 올리면 공통 말풍선에 「이름 · 출근 ~ 퇴근」(tipOf) · 휴무 줄 이름표도 누르면 같은 창(휴가 넣기 · 바꾸기)
  //   휴대폰 고른 날 목록은 말풍선이 없어 기본과 다른 시각 글자(tmTag)를 그대로 둠
  let gOV={};
  const picks=new Map(), pkKey=(d, p, s)=>`${d}|${p}|${s}`;   // Ctrl 로 고른 이름표 (js/work/04 · 2026-12-19)
  const lvTxt = lv => `${lv.kind}${lv.kind==='출장' && (lv.t1 || lv.t2) ? ` ${md(lv.d1)} ${lv.t1||''} ~ ${lv.d2!==lv.d1 ? md(lv.d2)+' ' : ''}${lv.t2||''}` : ''}${lv.memo ? ` (${lv.memo})` : ''}`;   // 출장은 시간까지
  const tipOf = (n, d, E, lv) => `${show(n)} · ${E.in} ~ ${E.out}${E.day ? ' (이날만)' : ''}${lv ? ` · ${lvTxt(lv)}` : ''}`;
  const offTip = (n, lv) => `${show(n)} · ${lv ? lvTxt(lv) : '휴무'}`;
  const tmTag = (d, nm) => { const E=effOf(nm, d, gOV); return E.diff ? `<i class="wk-ct tm${E.day ? ' day' : ''}">${esc(tmTxt(E))}</i>` : ''; };
  const chip = (d, pid, x) => { const nm=x.s, mine=me && nm===me, lv=opsLeaveOn(gL, nm, d), [ac, at]=chipAtt(d, pid, nm), E=pid ? effOf(nm, d, gOV) : null;
    return `<span class="wk-chip${mine?' me':''}${pid?'':' off'}${ac}${E && E.day ? ' tmd' : ''}${picks.has(pkKey(d, pid, nm)) ? ' pick' : ''}" draggable="true" data-day="${d}" data-pos="${esc(pid)}" data-s="${esc(nm)}"${canMan(nm) ? ' data-tm="1" tabindex="0" role="button"' : ''} title="${esc(E ? tipOf(nm, d, E, lv) : offTip(nm, lv))}">${esc(show(nm))}${x.m && !mkIn(x)?`<small>(${esc(x.m)})</small>`:''}${at}</span>`; };
  //  PC: 고른 날이 든 한 주 — 맨 위 줄(요일 · 날짜)은 붙어 있고 그 아래 구분 줄 · 휴무 줄 (같은 이름의 구분이 이어지면 이름 칸을 합침)
  const offOpen=true;   // 1열 휴무 줄 = 늘 펼침 (2026-12-17 운영팀 「휴무가 접어져 있는데 항상 펴져 있도록」 · 예전 접기 단추 #offTg 없앰)
  function gridHTML(){ gL=opsLeaves(items); gOV=ovMonth(ym); const P=mpos(), wk=weekOf(selDay), OW={}, OVo={}, inM = d => d.slice(0,7)===ym;
    const wOth = d => { const m=d.slice(0,7); if(!(m in OW)){ OW[m]=opsWorkNorm(hist(opsWorkId(m, team)), cfg)||null; OVo[m]=ovMonth(m); } return OW[m]; };
    //  달이 걸친 주 (2026-12-19 운영팀 「1/1 · 1/2 는 1월 근무표를 짰는데 안 움직여져 · 1월 근무표가 생성이 되면 작동이 되게」): 그 달 근무표가 있으면 그날 칸도 이 달 칸과 똑같이 그림(끌기 · 누르기 — 고치기는 그 달 표로 · js/work/04 ymTo) · 없으면 예전처럼 흐린 읽기 전용
    const edOth = d => !inM(d) && !!wOth(d);
    const inYm = (d, f) => { const m=d.slice(0,7), sv=[ym, W, gOV]; wOth(d); ym=m; W=OW[m]; gOV=OVo[m]; try{ return f(); } finally{ [ym, W, gOV]=sv; } };
    const othEdCell = (d, p) => inYm(d, ()=>{ const P2=mpos(), q=P2.find(x=>x.id===p.id) || P2.find(x=>x.name===p.name); if(!q) return `<td class="wk-oth ${dcls(d)}"></td>`;
      return `<td class="wk-cell ${dcls(d)}" data-day="${d}" data-pos="${esc(q.id)}">${(cellsOf(d)[q.id]||[]).filter(x=>x && x.s).map(x=>chip(d, q.id, x)).join('')}</td>`; });
    const othEdOff = d => inYm(d, ()=>`<td class="wk-cell off ${dcls(d)}" data-day="${d}" data-pos="">${offOf(d).map(n=>chip(d, '', {s:n})).join('')}</td>`);
    const dInfo = d => { if(inM(d)) return dayInfo(d); const W2=wOth(d), D=((W2 && W2.days)||{})[d]; if(D && (D.label || D.hol)) return D; const c=closedDay(d); return c ? {label:c, hol:1} : (D||{}); };
    const dcls = d => { const w=dowOf(d), D=dInfo(d); return [w===6?'sat':'', (w===0||D.hol)?'sun':'', d===today?'today':'', d===selDay?'sel':'', inM(d) || edOth(d) ? '' : 'oth'].filter(Boolean).join(' '); };
    const full = (n, d) => lvFullOf(opsLeaveOn(gL, n, d), n, d);
    const roChip = (d, n, off) => { const lv=opsLeaveOn(gL, n, d), E=effOf(n, d, OVo[d.slice(0,7)]);
      return `<span class="wk-chip ro${me && n===me ? ' me' : ''}${off ? ' off' : ''}${lvCls(lv)}${!off && E.day ? ' tmd' : ''}" title="${esc(off ? offTip(n, lv) : tipOf(n, d, E, lv))}">${esc(show(n))}${lv ? `<i class="wk-ct lv">${esc(lv.kind)}</i>` : ''}</span>`; };
    const othCell = (d, p) => { const W2=wOth(d); if(!W2) return ''; const C=(W2.cells && W2.cells[d])||{}, q=(W2.pos||[]).find(x=>x.id===p.id) || (W2.pos||[]).find(x=>x.name===p.name);
      return q ? [...new Set((C[q.id]||[]).filter(x=>x && x.s && !full(x.s, d) && myT(x.s) && !untilOut(x.s, d)).map(x=>x.s))].map(n=>roChip(d, n)).join('') : ''; };
    const othOff = d => { const W2=wOth(d); if(!W2) return ''; const C=(W2.cells && W2.cells[d])||{}, on=new Set(Object.values(C).flat().filter(x=>x && x.s && !full(x.s, d)).map(x=>x.s));
      return (W2.staff||[]).filter(n=>!on.has(n) && spanIn((W2.rules||{})[n], d) && myT(n) && !untilOut(n, d)).map(n=>roChip(d, n, 1)).join(''); };
    const V=posVis(), span=[]; V.forEach((x,i)=>{ span[i] = i && V[i-1].p.name===x.p.name ? 0 : V.slice(i).findIndex((q,k)=>k && q.p.name!==x.p.name); if(span[i]<0) span[i]=V.length-i; });   // 사람이 없는 구분 줄은 빼고 (posVis · 2026-12-15)
    const dnum = d => inM(d) ? `${+d.slice(8)}` : `${+d.slice(5,7)}/${+d.slice(8)}`;
    return `<div class="wk-gw wk-wk"><table class="wk-g"><colgroup><col class="wk-c0">${'<col>'.repeat(7)}</colgroup><thead><tr><th>구분</th>${wk.map(d=>`<th class="${dcls(d)}"><button type="button" class="wk-dl" data-sel="${d}" title="이날 근무자"><i>${DN[dowOf(d)]}</i>${dnum(d)}${dInfo(d).label ? `<span>${esc(dInfo(d).label)}</span>` : ''}</button></th>`).join('')}</tr></thead><tbody>`
      + V.map(({p, i:pi}, i)=>`<tr class="wk-pr">${span[i] ? `<th rowspan="${span[i]}"><button type="button" class="wk-pl" data-posedit="${pi}" title="구분 고치기 · 삭제">${esc(p.name)}</button></th>` : ''}${wk.map(d=>inM(d) ? `<td class="wk-cell ${dcls(d)}" data-day="${d}" data-pos="${esc(p.id)}">${(cellsOf(d)[p.id]||[]).filter(x=>x && x.s).map(x=>chip(d, p.id, x)).join('')}</td>` : edOth(d) ? othEdCell(d, p) : `<td class="wk-oth ${dcls(d)}">${othCell(d, p)}</td>`).join('')}</tr>`).join('')
      + `<tr class="wk-or${offOpen ? '' : ' shut'}"><th>휴무</th>${wk.map(d=>{ if(edOth(d)) return othEdOff(d); if(!inM(d)) return `<td class="wk-oth off ${dcls(d)}">${offOpen ? othOff(d) : ''}</td>`; const L=offOf(d);
          return `<td class="wk-cell off ${dcls(d)}" data-day="${d}" data-pos="">${offOpen ? L.map(n=>chip(d, '', {s:n})).join('') : (L.length ? `<span class="wk-offn">${L.length}명</span>` : '')}</td>`; }).join('')}</tr></tbody>`
      + `</table></div>`; }   // 휴무 줄 = 맨 아래 · 평소에는 접힘(날마다 쉬는 사람 수만) · 「휴무」를 누르면 펼쳐 이름표(끌어 넣기 · 누르기) — 2026-12-12 운영팀 「미화 아래에 휴무 · 평소에는 접혀 있고 필요시 열도록」(같은 날 낮에 없앴던 줄을 접히는 줄로 되살림) · 접힌 칸에도 끌어 놓을 수 있음 · 표 아래 「＋ 구분」 없음
  //  한 달 표 (주마다 날짜 줄 + 구분 줄 + 휴무 줄) — 화면에는 안 쓰고 「내려받기」의 이미지를 만들 때만 (2026-12-12 · 화면은 한 주지만 공유하는 그림은 한 달 그대로)
  function monthHTML(){ gL=opsLeaves(items); gOV=ovMonth(ym); const P=mpos(), days=monthDays(ym), first=new Date(days[0]+'T00:00'), start=new Date(first); start.setDate(start.getDate()-first.getDay());
    const weeks=[]; for(let d=new Date(start); ; ){ const wk=[]; for(let i=0;i<7;i++){ const s=opsYmd(d); wk.push(s.slice(0,7)===ym ? s : ''); d.setDate(d.getDate()+1); } weeks.push(wk); if(opsYmd(d)>days[days.length-1]) break; }
    const dcls = d => { if(!d) return 'out'; const w=dowOf(d), D=dayInfo(d); return [w===6?'sat':'', (w===0||D.hol)?'sun':'', d===today?'today':'', d===selDay?'sel':''].filter(Boolean).join(' '); };
    const V=posVis(), span=[]; V.forEach((x,i)=>{ span[i] = i && V[i-1].p.name===x.p.name ? 0 : V.slice(i).findIndex((q,k)=>k && q.p.name!==x.p.name); if(span[i]<0) span[i]=V.length-i; });   // 사람이 없는 구분 줄은 빼고 (posVis · 2026-12-15)
    return `<div class="wk-gw"><table class="wk-g"><colgroup><col class="wk-c0">${'<col>'.repeat(7)}</colgroup><thead><tr><th>구분</th>${CDOWS.map(w=>`<th class="${w===6?'sat':w===0?'sun':''}">${DN[w]}</th>`).join('')}</tr></thead>`
      + weeks.map(wk=>`<tbody><tr class="wk-dr"><th>구분</th>${wk.map(d=>`<td class="${dcls(d)}">${d ? `<button type="button" class="wk-dl" data-sel="${d}" title="이날 근무자">${+d.slice(8)}${dayInfo(d).label ? `<span>${esc(dayInfo(d).label)}</span>` : ''}</button>` : ''}</td>`).join('')}</tr>`
        + V.map(({p, i:pi}, i)=>`<tr class="wk-pr">${span[i] ? `<th rowspan="${span[i]}"><button type="button" class="wk-pl" data-posedit="${pi}" title="구분 고치기 · 삭제">${esc(p.name)}</button></th>` : ''}${wk.map(d=>d ? `<td class="wk-cell ${dcls(d)}" data-day="${d}" data-pos="${esc(p.id)}">${(cellsOf(d)[p.id]||[]).filter(x=>x && x.s).map(x=>chip(d, p.id, x)).join('')}</td>` : `<td class="out"></td>`).join('')}</tr>`).join('')
        + `<tr class="wk-or"><th>휴무</th>${wk.map(d=>d ? `<td class="wk-cell off ${dcls(d)}" data-day="${d}" data-pos="">${offOf(d).map(n=>chip(d, '', {s:n})).join('')}</td>` : `<td class="out"></td>`).join('')}</tr></tbody>`).join('')
      + `</table></div>`; }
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
    const row = p => { const L=(C[p.id]||[]).filter(x=>x && x.s), can=staffOn(selDay).filter(n=>!L.some(x=>x.s===n));
      return `<li><span class="wk-mp">${esc(p.name)}</span><span class="wk-mn">${L.map(x=>`<span class="wk-chip${me && x.s===me?' me':''}${lvCls(opsLeaveOn(gL, x.s, selDay))}" data-day="${selDay}" data-pos="${esc(p.id)}" data-s="${esc(x.s)}"${canMan(x.s) ? ' data-tm="1" tabindex="0" role="button"' : ''}>${esc(show(x.s))}${x.m && !mkIn(x)?`<small>(${esc(x.m)})</small>`:''}${tmTag(selDay, x.s)}${lvTag(selDay, x.s)}${medit?`<button type="button" class="wk-cx" data-mdel="${esc(p.id)}" data-s="${esc(x.s)}" aria-label="${esc(show(x.s))} 빼기">×</button>`:''}</span>`).join('')}`
        + (medit && can.length ? `<select class="wk-madd" data-madd="${esc(p.id)}" aria-label="${esc(p.name)}에 넣기"><option value="">＋</option>${can.map(n=>`<option value="${esc(n)}">${esc(show(n))}</option>`).join('')}</select>` : (!L.length ? '<span class="wk-none">-</span>' : '')) + `</span></li>`; };
    const off=offOf(selDay);
    return `<div class="wk-m">`
      + (inStaff ? `<p class="wk-mine">${esc(show(me))} · 근무 ${my}일 · 휴무 ${days.length-my}일</p>` : '')
      + `<div class="wk-mcal">${CDOWS.map(w=>`<span class="wk-mh${w===6?' sat':w===0?' sun':''}">${DN[w]}</span>`).join('')}${'<span></span>'.repeat(pad)}${days.map(cell).join('')}</div>`
      + `<div class="wk-mday"><div class="wk-mdh"><b>${+selDay.slice(5,7)}월 ${+selDay.slice(8)}일 (${DN[dowOf(selDay)]})</b>${D.label?`<span class="wk-lab">${esc(D.label)}</span>`:''}`
      + `${medit ? `<button type="button" class="btn sm" data-dayedit="${selDay}">날 이름</button>` : ''}<button type="button" class="btn sm${medit?' primary':''}" id="meditBtn">${medit?'다 고침':'고치기'}</button></div>`
      + `<ul class="wk-ml">${posVis().map(x=>row(x.p)).join('')}<li class="off"><span class="wk-mp">휴무</span><span class="wk-mn">${off.length ? off.map(n=>`<span class="wk-chip off${me && n===me?' me':''}${lvCls(opsLeaveOn(gL, n, selDay))}" data-day="${selDay}" data-pos="" data-s="${esc(n)}"${canMan(n) ? ' data-tm="1" tabindex="0" role="button"' : ''}>${esc(show(n))}${lvTag(selDay, n)}</span>`).join('') : '<span class="wk-none">-</span>'}</span></li></ul></div></div>`; }
  const lvCls = lv => !lv ? '' : lv.kind==='출장' ? ' lv trip' : OPS_LV_HALF.includes(lv.kind) ? ' part' : ' lv';   // 반차 = 흰 바탕 + 밑줄 · 출장 = 초록 (1열 chipAtt 와 같게 · 2026-12-17)
  const lvTag = (d, n) => { const lv=opsLeaveOn(gL, n, d); return lv ? `<i class="wk-ct lv">${esc(lv.kind)}</i>` : ''; };   // 휴대폰 고른 날 목록의 휴가 (2026-12-02 밤)
  const P0 = () => mpos();

