// ▣ js/work/02-summary.js — 근무 집계 창(달력 · 색 · 엑셀 내려받기)
  // ---------- 근무 집계 (「수정 기록」 옆 「근무 집계」 창) ----------
  //  2026-12-03 운영팀: 「달력처럼 · 색깔로 각 경우를 구분해 한눈에」 · 「근무표에 있는데 출근 · 퇴근을 안 찍은 지난 날은 기본 설정(8시 · 18시)으로 채워 근무로 침」
  //   · 「휴가는 근무일 유지 · 출근으로 침 · 대체 휴무만 근무일에서 뺌 · ? 로 세는 법을 남겨 둠」
  const hm = m => `${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`;   // 근무 시간 = 시:분
  const durMin = r => r && r.in && r.out && tMin(r.out)>tMin(r.in) ? tMin(r.out)-tMin(r.in) : 0;
  //  기본 출근 · 퇴근 = 「기본 설정」(cfg.attIn · cfg.attOut) · js/att.js · js/opslib.js opsAttDef 도 같은 값을 읽음
  const attDef = () => { const ok=t=>/^\d{2}:\d{2}$/.test(String(t||'')) ? t : ''; return {in:ok(cfg.attIn)||'08:00', out:ok(cfg.attOut)||'18:00'}; };
  //  사람마다 · 날마다 출근 · 퇴근 시각 (2026-12-04 운영팀 「출근시간이 매일 달라지는 사람 · 기본 8시 · 6시가 아니면 근무 일정표에 표시 · 누르면 그날 시각을 따로」)
  //   그날 이름표의 in · out(이 화면 「이름표」 창 · 예전 표시 숫자 (9) = 출근 9:00) → 근태 설정(줄 attp{이름 해시} · js/att.js 톱니) → 기본(attDef) — js/att.js DEF · js/opslib.js opsAttDef 와 같은 셈
  //   effOf(이름, 날짜, OV) → {in, out, day(그날 따로 넣음), own(근태 설정이 있음), diff(기본과 다름)} · OV = ovMonth(그 달) — 그 달 근무표(팀 모두)를 한 번만 훑어 둠
  const okT = t => /^\d{2}:\d{2}$/.test(String(t||'')) ? t : '';
  const mkIn = x => { const g=String((x && x.m)||'').trim().match(/^(\d{1,2})(?:\s*[:시]\s*(\d{2}))?/); return g && +g[1]<24 ? `${String(+g[1]).padStart(2,'0')}:${g[2]||'00'}` : ''; };
  const prefOf = n => { const h=hist('attp'+opsAttHash(n))||{}; return {in:okT(h.in), out:okT(h.out)}; };
  const ovMonth = v => { const M={}; rowsOf(v).forEach(r=>Object.entries(r.W.cells||{}).forEach(([d, C])=>Object.values(C||{}).forEach(L=>(L||[]).forEach(x=>{ if(!x || !x.s) return;
    const o=M[x.s+'|'+d]||(M[x.s+'|'+d]={in:'', out:''}); o.in=o.in||okT(x.in)||mkIn(x); o.out=o.out||okT(x.out); })))); return M; };
  const effOf = (n, d, OV) => { const B=attDef(), P=prefOf(n), T=opsWmTime(WM(), n, teamH), O=(OV||ovMonth(d.slice(0,7)))[n+'|'+d]||{}, i=O.in||T.in||P.in||B.in, o=O.out||T.out||P.out||B.out;   // T = 근무유형 (2026-12-09 · 자기 것 → 팀 기본 2026-12-12)
    return {in:i, out:o, day:!!(O.in||O.out), own:!!(T.in||P.in||P.out), diff:i!==B.in || o!==B.out}; };
  //  기본과 다른 것만 글로 (2026-12-05 운영팀 「개인 출근시간이 바뀌면 9시 출근 · 퇴근시간이 바뀌면 17시 퇴근」): 「9시 출근」 · 「17시 퇴근」 · 둘 다 「9시 출근 · 17시 퇴근」 · 분이 있으면 「9시 30분 출근」
  const hmTxt = t => { const h=+t.slice(0,2), m=+t.slice(3); return m ? `${h}시 ${m}분` : `${h}시`; };
  const tmTxt = (E, B=attDef()) => [E.in!==B.in ? `${hmTxt(E.in)} 출근` : '', E.out!==B.out ? `${hmTxt(E.out)} 퇴근` : ''].filter(Boolean).join(' · ');
  const SUBLV = '대체 휴무';
  //  근무표 그대로의 그날 자리 (cellsOf 는 하루 휴가인 사람을 빼므로 여기서는 W.cells 를 바로 읽음)
  //   한 사람이 같은 날 구분 둘이면 이름을 「봉정 · 치허문」으로 (그날 근무는 한 번 · 2026-12-04)
  const posRaw = (d, n) => { const C=(W && W.cells && W.cells[d])||{}, P=mpos().filter(q=>(C[q.id]||[]).some(x=>x && x.s===n)), p=P[0]; return p ? {pos:P.map(q=>q.name).join(' · '), x:(C[p.id]||[]).find(x=>x && x.s===n)} : null; };
  //  하루의 상태 k (색): ok 정상 · late 늦음 · dflt 기본값으로 채움 · on 근무 중 · plan 예정 · lv 휴가 · half 반차 · sub 대체 휴무 · extra 근무표 밖 출근
  const ST = {ok:'정상', late:'늦음', dflt:'기본값', on:'근무 중', plan:'예정', lv:'휴가', half:'반차', sub:'대체 휴무', extra:'근무표 밖 출근'};
  function dayOf(n, d, A, LV, OV){ const S=W ? posRaw(d, n) : null, r=(A[n]||{})[d]||{}, lv=opsLeaveOn(LV, n, d), half=!!lv && OPS_LV_HALF.includes(lv.kind), sub=!!lv && lv.kind===SUBLV;
    const DF=effOf(n, d, OV), past=d<today, td=d===today, st=S ? DF.in : '';   // 정해진 출근 · 기본값으로 채울 시각 = 그 사람 그날 시각 (2026-12-04)
    let e={in:r.in||'', out:r.out||''}, fill='', k='';
    if(sub) k='sub';
    else if(lv && !half) k = S || r.in || r.out ? 'lv' : '';
    else if(!S) k = r.in || r.out ? 'extra' : '';
    else { if(past && !half){ if(!e.in && !e.out){ e={in:DF.in, out:DF.out}; fill='both'; } else if(!e.out){ e.out=DF.out; fill='out'; } else if(!e.in){ e.in=DF.in; fill='in'; } }
      k = half ? 'half' : fill ? 'dflt' : e.in && e.out ? (st && tMin(e.in)>tMin(st) ? 'late' : 'ok') : td && e.in ? 'on' : 'plan'; }
    const late = !fill && st && r.in && tMin(r.in)>tMin(st) ? tMin(r.in)-tMin(st) : 0;
    const sched = !!S && !sub, came = d<=today && (k==='extra' || (sched && ['ok','late','dflt','on','lv','half'].includes(k)));
    return {d, pos:S ? S.pos : '', st, r, e, fill, k, late, lv, sched, came, min: ['ok','late','dflt','extra','half'].includes(k) ? durMin(e) : 0}; }
  //  그 달 사람마다 하루하루 — 집계 · 달력 · 엑셀이 같이 씀 (근무표 · 근태 기록 · 휴가를 그때그때 합침 → 근무표를 바꾸면 바로 반영)
  function monthRows(v){ const A=attMonth(v), LV=opsLeaves(items), OV=ovMonth(v), days=monthDays(v), staff=(W && W.staff)||[], names=[...staff, ...Object.keys(A).filter(n=>!staff.includes(n) && inTeam(n, team)).sort((a,b)=>a.localeCompare(b,'ko'))];
    return names.map(n=>({n, days:days.map(d=>dayOf(n, d, A, LV, OV))})).filter(p=>p.days.some(x=>x.k)); }
  const lvDays = x => x.lv && x.k!=='sub' && (x.sched || x.k==='lv') ? (OPS_LV_HALF.includes(x.lv.kind) ? (x.lv.kind==='반반차' ? .25 : .5) : 1) : 0;
  function sumOf(p){ const L=p.days;
    return {sched:L.filter(x=>x.sched).length, came:L.filter(x=>x.came).length, min:L.reduce((s,x)=>s+x.min, 0), late:L.filter(x=>x.late).length,
      dflt:L.filter(x=>x.k==='dflt').length, lv:L.reduce((s,x)=>s+lvDays(x), 0), sub:L.filter(x=>x.k==='sub').length}; }
  const sumHelp = () => { const DF=attDef(); return `<p><b>출근</b> = 출근한 날 / 근무일</p><ul>`
    + `<li>근무일 = 이 달 근무표에 근무로 잡힌 날 · 대체 휴무인 날은 뺌</li>`
    + `<li>출근한 날 = 오늘까지 출근이나 퇴근을 찍은 날 + 찍지 않아 기본 시각으로 채운 날 + 근무일에 쓴 휴가(연차 · 반차 · 경조 휴가 · 병가 · 출장 · 기타)</li>`
    + `<li>기본값 = 근무일인데 출근이나 퇴근을 찍지 않은 지난 날 — 그 사람 그날의 출퇴근 시각으로 채워 근무 시간에 넣음</li>`
    + `<li>늦음 = 그 사람 그날의 출근 시각보다 늦게 출근한 날</li>`
    + `<li>그 사람 그날의 출퇴근 시각 = 근무표에서 그날 이름표를 눌러 넣은 시각 → 없으면 그 사람의 근태 설정 → 없으면 기본(출근 ${esc(DF.in)} · 퇴근 ${esc(DF.out)})</li>`
    + (() => { const L=((W && W.staff)||[]).map(n=>({n, P:prefOf(n)})).filter(o=>tmTxt({in:o.P.in||DF.in, out:o.P.out||DF.out}, DF)); return L.length ? `<li>근태 설정에 시각을 정한 사람: ${L.map(o=>`${esc(show(o.n))} ${esc(tmTxt({in:o.P.in||DF.in, out:o.P.out||DF.out}))}`).join(' · ')}</li>` : ''; })()
    + `<li>연차 같은 유급 휴가를 쓴 날은 출근한 것으로 봄(연차 출근율을 셀 때 유급 휴가 쓴 날은 출근으로 보는 고용노동부 해석) · 대체 휴무는 그날이 휴일로 바뀐 것이라 근무일이 아님 · 경조 휴가 · 병가는 회사 규정에 따름 — 노무 담당 확인 필요</li></ul>`; };
  SY.help($('#sumHelpBtn'), sumHelp);   // ? 에 올리면 · 누르면 공통 말풍선 (헌법 열하나)
  //  달력: 일요일부터 · 날마다 그날 사람 이름표(상태 색) · 이름표에 올리면 출근 → 퇴근 · 상태
  function sumCal(v, P){ const days=monthDays(v), pad=dowOf(days[0]);
    const tip = (n, x) => `${show(n)} · ${ST[x.k]}${x.lv ? ` (${x.lv.kind})` : ''}${x.e.in || x.e.out ? ` · ${x.e.in||'-'} → ${x.e.out||'-'}` : ''}${x.fill ? ' · 기본 시각으로 채움' : ''}${x.late ? ` · ${x.late}분 늦음` : ''}${x.pos ? ` · ${x.pos}` : ''}`;
    const cell = d => { const L=P.map(p=>({n:p.n, x:p.days.find(y=>y.d===d)})).filter(o=>o.x && o.x.k), w=dowOf(d), D=dayInfo(d);
      return `<div class="wk-scd${w===6 ? ' sat' : ''}${w===0 || D.hol ? ' sun' : ''}${d===today ? ' today' : ''}"><b>${+d.slice(8)}<small>(${DN[w]})</small></b>`
        + L.map(o=>`<span class="wk-sk ${o.x.k}${o.n===me ? ' me' : ''}" title="${esc(tip(o.n, o.x))}">${esc(show(o.n))}</span>`).join('') + `</div>`; };
    return `<div class="wk-slg">${Object.keys(ST).map(k=>`<span class="wk-sk ${k}">${ST[k]}</span>`).join('')}</div>`
      + `<div class="wk-scal">${CDOWS.map(w=>`<span class="wk-sch${w===6 ? ' sat' : w===0 ? ' sun' : ''}">${DN[w]}</span>`).join('')}${'<span class="wk-sce"></span>'.repeat(pad)}${days.map(cell).join('')}</div>`; }
  function sumPaint(){ const v=ym; $('#sumTitleT').textContent=`${+v.slice(5)}월 근무 집계`;
    if(!loaded){ $('#sumBody').innerHTML=SY.skel('list', 4, {label:'집계를 불러오는 중'}); return; }
    const P=monthRows(v); $('#sumXl').hidden=!P.length; $('#fixListBtn').hidden=!isAdm();
    if(!P.length){ $('#sumBody').innerHTML='<p class="wk-none wk-sume">이 달 근무 기록이 없습니다.</p>'; return; }
    const S=P.map(p=>({n:p.n, ...sumOf(p)})), T=S.reduce((a,s)=>{ ['sched','came','min','late','dflt','lv','sub'].forEach(k=>{ a[k]=(a[k]||0)+s[k]; }); return a; }, {});
    const num = (v, c) => v ? `<b${c ? ` class="${c}"` : ''}>${v}</b>` : '<span class="wk-none">-</span>';
    const row = (s, tot) => `<tr class="${tot ? 'tot' : ''}${!tot && s.n===me ? ' me' : ''}"><td class="wk-sn">${tot ? '합계' : esc(show(s.n))}</td><td>${s.came}<small>/${s.sched}</small></td><td>${s.min ? hm(s.min) : '-'}</td><td>${num(s.late, 'late')}</td><td>${num(s.dflt, 'dflt')}</td><td>${num(s.lv)}</td><td>${num(s.sub)}</td></tr>`;
    $('#sumBody').innerHTML = sumCal(v, P) + `<div class="wk-tw"><table class="wk-sum"><colgroup><col><col class="c1"><col class="c2"><col class="c3"><col class="c3"><col class="c3"><col class="c3"></colgroup>`
      + `<thead><tr><th>근무자</th><th title="출근한 날 / 근무일">출근</th><th title="출근부터 퇴근까지 · 시:분">근무 시간</th><th>늦음</th><th>기본값</th><th>휴가</th><th>대체 휴무</th></tr></thead>`
      + `<tbody>${S.map(s=>row(s)).join('')}</tbody><tfoot>${row(T, 1)}</tfoot></table></div>`; }
  //  엑셀 = 「근무표」(보고 양식) · 「집계」 · 「일별 기록」 세 장 — 화면처럼 색 (2026-12-03 운영팀 「근무 집계 엑셀에도 색」 · ExcelJS · 색은 css/tokens.css 이름을 그때 읽음 = 캘린더 내려받기의 tok · argb)
  const SK = {ok:['--pine-soft','--pine'], late:['--amber-soft','--amber'], dflt:['--fill','--yellow-34'], on:['--white','--pine'], plan:['--white','--muted'], lv:['--steel-soft','--steel'], half:['--blue-94','--blue-38'], sub:['--purple-92','--purple-33'], extra:['--teal-93','--teal-40'], off:['--card-2','--muted'], none:['--white','--muted']};
  async function sumXl(){ const b=$('#sumXl'); b.disabled=true;
    try{ await loadJs(()=>window.ExcelJS, 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js');
      const v=ym, P=monthRows(v), S=P.map(p=>({n:p.n, ...sumOf(p)})), wb=new ExcelJS.Workbook();
      const fill = n => ({type:'pattern', pattern:'solid', fgColor:{argb:argb(n)}}), thin={style:'thin', color:{argb:argb('--gray-80')}};
      const box = (c, bg, fc, bold) => { c.fill=fill(bg); c.border={top:thin, left:thin, bottom:thin, right:thin}; c.alignment={horizontal:'center', vertical:'middle'}; c.font={name:'맑은 고딕', size:10, bold:!!bold, color:{argb:argb(fc||'--ink')}}; };
      const head = r => r.eachCell(c=>box(c, '--gray-80', '--ink', true));
      //  첫 장 「근무표」 = 운영팀 보고 양식 (2026-12-03 「엑셀은 이렇게 정리되도록 · 이게 보고 양식」): 줄 = 날짜(요일 · 일) · 열 = 사람 · 칸 = 출근~퇴근 / 휴 / 휴가 이름(대체 휴무 = 대휴) / - (근무자가 아님) · 칸 색 = 근무 집계 달력의 상태 색
      const staff=(W && W.staff)||[], lvName = k => k==='대체 휴무' ? '대휴' : String(k||'').replace(/\s+/g, '');
      const rcell = (p, x) => { if(!x) return ['-', 'none'];
        if(['ok','late','dflt','extra'].includes(x.k)) return [`${x.e.in}~${x.e.out}`, x.k];
        if(x.k==='on') return [`${x.e.in}~`, 'on'];
        if(x.k==='half') return [x.e.in && x.e.out ? `${x.e.in}~${x.e.out}` : lvName(x.lv.kind), 'half'];
        if(x.k==='lv' || x.k==='sub') return [lvName(x.lv.kind), x.k];
        if(x.k==='plan') return ['', 'plan'];
        return staff.includes(p.n) && spanOn(p.n, x.d) ? ['휴', 'off'] : ['-', 'none']; };
      const w0=wb.addWorksheet('근무표', {views:[{state:'frozen', xSplit:2, ySplit:1}]}); w0.columns=[{width:6}, {width:5}, ...P.map(()=>({width:13}))];
      head(w0.addRow([`${v.slice(2,4)}년`, `${+v.slice(5)}월`, ...P.map(p=>show(p.n))]));
      monthDays(v).forEach(d=>{ const w=dowOf(d), D=dayInfo(d), C=P.map(p=>rcell(p, p.days.find(y=>y.d===d)));
        const r=w0.addRow([DN[w], +d.slice(8), ...C.map(c=>c[0])]), dbg = d===today ? '--pine' : (w===0 || D.hol) ? '--red-84' : w===6 ? '--blue-88' : '--gray-90';
        [1,2].forEach(i=>box(r.getCell(i), dbg, d===today ? '--white' : '--ink', true));
        C.forEach((c, i)=>{ const k=SK[c[1]]; box(r.getCell(i+3), k[0], k[1], c[1]==='lv' || c[1]==='sub'); }); });
      w0.addRow([]); const lg=w0.addRow(['', '', ...['ok','late','dflt','on','lv','half','sub','extra'].map(k=>ST[k])]);
      ['ok','late','dflt','on','lv','half','sub','extra'].forEach((k, i)=>box(lg.getCell(i+3), SK[k][0], SK[k][1], k==='lv' || k==='sub'));
      //  「집계」
      const w1=wb.addWorksheet('집계', {views:[{state:'frozen', ySplit:1}]}); w1.columns=[12,10,8,16,14,8,8,9,9].map(width=>({width}));
      head(w1.addRow(['근무자', '출근한 날', '근무일', '근무 시간(시:분)', '근무 시간(분)', '늦음', '기본값', '휴가(일)', '대체 휴무']));
      const T={}; S.forEach(s=>{ ['came','sched','min','late','dflt','lv','sub'].forEach(k=>{ T[k]=(T[k]||0)+s[k]; });
        const r=w1.addRow([show(s.n), s.came, s.sched, hm(s.min), s.min, s.late, s.dflt, s.lv, s.sub]); r.eachCell({includeEmpty:true}, (c, i)=>box(c, i===1 ? '--gray-96' : '--white', '--ink', i===1));
        if(s.late) box(r.getCell(6), SK.late[0], SK.late[1], true); if(s.dflt) box(r.getCell(7), SK.dflt[0], SK.dflt[1], true); if(s.sub) box(r.getCell(9), SK.sub[0], SK.sub[1], true); });
      if(S.length){ const r=w1.addRow(['합계', T.came, T.sched, hm(T.min), T.min, T.late, T.dflt, T.lv, T.sub]); r.eachCell({includeEmpty:true}, c=>box(c, '--gray-90', '--ink', true)); }
      //  「일별 기록」
      const w2=wb.addWorksheet('일별 기록', {views:[{state:'frozen', ySplit:1}]}); w2.columns=[12,6,12,12,8,8,16,9,12,10,10,10,10,24].map(width=>({width}));
      head(w2.addRow(['날짜', '요일', '근무자', '구분', '출근', '퇴근', '근무 시간(시:분)', '늦음(분)', '상태', '휴가', '찍은 출근', '찍은 퇴근', '처음 접속', '고침 사유']));
      monthDays(v).forEach(d=>P.forEach(p=>{ const x=p.days.find(y=>y.d===d); if(!x || !x.k || (x.k==='plan' && d>today)) return;   // 앞날의 근무 예정은 빼고 오늘까지
        const w=dowOf(d), r=w2.addRow([d, DN[w], show(p.n), x.pos || '근무표에 없음', x.e.in||'', x.e.out||'', x.min ? hm(x.min) : '', x.late||'', ST[x.k], x.lv ? x.lv.kind : '', x.r.in||'', x.r.out||'', x.r.login||'', (x.r.fix && !x.r.fix.del && x.r.fix.why)||'']);
        r.eachCell({includeEmpty:true}, (c, i)=>box(c, i<=2 ? (w===0 ? '--red-84' : w===6 ? '--blue-88' : '--white') : '--white'));
        const k=SK[x.k]; box(r.getCell(9), k[0], k[1], true); r.getCell(14).alignment={horizontal:'left', vertical:'middle'}; }));
      saveBlob(new Blob([await wb.xlsx.writeBuffer()], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}), `근태_${v}.xlsx`); }
    catch(e){ toast('엑셀을 만들지 못했습니다'); } finally{ b.disabled=false; } }
  $('#sumXl').onclick = sumXl;
  //  근무 집계 = 창 (2026-12-02 운영팀 「근무 집계는 매일 보여줄 필요가 없고 수정 기록 옆 버튼 → 팝업」)
  //  근태 관리자 (2026-12-03 운영팀 「근태 관리자를 처음에 지정할 수 있게 · 근무 집계는 그 담당자만」 → 「설정이 아니라 설정 버튼 밖에」): 머리줄 「근태 관리자」 단추 → 창 · 정하지 않았으면 누구나 · 정한 뒤에는 근태 관리자만 바꿈(그 밖의 사람에게는 단추가 안 보임)
  //   근무 집계 = 근태 관리자만 · 아직 정하지 않았으면 「근무 집계」를 누를 때 이 창부터
  //   고르기 = 머리줄 「근무 집계」 왼쪽 드롭다운 하나 (2026-12-03 운영팀 「근태 관리자 버튼을 없애고 그냥 근무 집계 좌측에 드롭다운만 · 지난번과 같은 형식으로」 · SY.whoBtn · 고르면 바로 저장)
  let admThenSum=false;
  const admPaint = () => { const box=$('#admPick'); if(!box) return; const A=attAdm();
    box.innerHTML = SY.whoBtn({sel:A, names:memNames, only:memNames.filter(n=>SY_TEAM.isLead(teamH, n)), outLab:'팀장 아님', def:'선택', need:1, attrs:'data-admfirst="1" aria-label="근태 관리자"'+(isAdm() ? '' : ' disabled'), cls:'sy-sel wk-admpick', title:A.length ? A.map(show).join(', ') : '근태 관리자 선택'});
    const b=box.firstElementChild; if(b && A.length) b.textContent=`${show(A[0])}${A.length>1 ? ` 외 ${A.length-1}` : ''}`; };
  document.addEventListener('sy-who', async e=>{ if(e.detail.ds.admfirst==null) return; const L=e.detail.list.slice(); if(!L.length) return;
    const t=team||'', tn=t ? teamLab(t)+' ' : '';   // 보고 있는 팀의 근태 관리자 (팀 없음 = 예전 attAdmins)
    try{ const next=await putRow(CFG, CFGT, h=>{ h=h||{}; const A=SY.names(t ? ((h.attAdminsBy||{})[t]||'') : (h.attAdmins||'')); if(A.length && !A.includes(me) && !SY_TEAM.admin()) return null;   // 그사이 다른 사람이 정해 나는 관리자가 아니면 그대로
        const up = t ? {attAdminsBy:{...(h.attAdminsBy||{}), [t]:L.join(', ')}} : {attAdmins:L.join(', ')};
        return {...h, ...up, log:[...(h.log||[]), {at:new Date().toISOString(), by:me, what:`${tn}근태 관리자 ${L.join(', ')}`}].slice(-200)}; }, '근무일정표 설정 · 근태 관리자');
      cfg=next || hist(CFG) || cfg; render();
      if(!next){ toast('근태 관리자만 바꿀 수 있습니다'); admThenSum=false; return; }
      toast('저장했습니다'); if(admThenSum && isAdm()){ admThenSum=false; sumPaint(); openM('#sumModal'); } }
    catch(err){ toast(errMsg(err)); render(); } });
  $('#sumBtn').onclick = async () => { if(!attAdm().length){ await memP; admPaint(); admThenSum=true; toast('근태 관리자를 먼저 골라 주세요'); const b=$('#admPick .whopick'); if(b && b.offsetParent) b.click(); return; }
    if(!isAdm()){ openM('#denyModal'); return; } sumPaint(); openM('#sumModal'); };

  //  기본 근무 시각 (cfg.attIn · cfg.attOut · 2026-12-03 「8시 출근 6시 퇴근」) = 「설정」 창 맨 위 (2026-12-03 운영팀 「설정이랑 기본 설정 버튼 통합 · 설정의 가장 상단에」 · 예전 「기본 설정」 단추 · 창은 뺌)
  const normHM = v => { const m=String(v||'').trim().match(/^(\d{1,2})\s*[:시.]?\s*(\d{2})?\s*분?$/); if(!m) return null; const h=+m[1], mi=+(m[2]||0); return h<24 && mi<60 ? `${String(h).padStart(2,'0')}:${String(mi).padStart(2,'0')}` : null; };

  //  (2열 맨 위의 내 출근 · 퇴근 찍기 시계 상자는 2026-12-09 운영팀 「퇴근찍기 없애기」로 없앰)
  //  캘린더 내려받기 = 엑셀(화면처럼 색 · 테두리) + 이미지(화면의 표 그대로) 두 파일 (2026-12-02 「캘린더 화면을 엑셀로」 → 2026-12-03 「화면에 보이는 것처럼 칼라 · 내려받기 버튼으로 엑셀과 이미지를 동시에」)
  //  색은 css/tokens.css 의 이름을 그때 읽어 씀 (엑셀 · 그림은 CSS 이름을 못 읽음) · 엑셀 = ExcelJS(다음날 준비 화면과 같은 것) · 그림 = html2canvas
  const loadJs = (ok, src) => ok() ? Promise.resolve() : new Promise((res, no)=>{ const s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=()=>no(new Error('도구를 불러오지 못했습니다')); document.head.appendChild(s); });
  const tok = n => { let v=getComputedStyle(document.documentElement).getPropertyValue(n).trim(); const m=v.match(/^rgba?\(\s*(\d+)\D+(\d+)\D+(\d+)/); if(m) v='#'+[m[1],m[2],m[3]].map(x=>(+x).toString(16).padStart(2,'0')).join('');
    if(/^#[0-9a-f]{3}$/i.test(v)) v='#'+v.slice(1).split('').map(c=>c+c).join(''); return /^#[0-9a-f]{6}$/i.test(v) ? v : '#ffffff'; };
  const argb = n => 'FF'+tok(n).slice(1).toUpperCase();
  const saveBlob = (blob, name) => { const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 3000); };
  async function gridBook(v){ const P=mpos(), L=opsLeaves(items), days=monthDays(v), first=new Date(days[0]+'T00:00'), start=new Date(first); start.setDate(start.getDate()-first.getDay());
    const weeks=[]; for(let d=new Date(start); ; ){ const wk=[]; for(let i=0;i<7;i++){ const s=opsYmd(d); wk.push(s.slice(0,7)===v ? s : ''); d.setDate(d.getDate()+1); } weeks.push(wk); if(opsYmd(d)>days[days.length-1]) break; }
    const wb=new ExcelJS.Workbook(), ws=wb.addWorksheet('근무일정표', {views:[{state:'frozen', ySplit:2, xSplit:1}]});
    ws.columns=[{width:12}, ...CDOWS.map(()=>({width:18}))]; ws.pageSetup={orientation:'landscape', fitToPage:true, fitToWidth:1, fitToHeight:0, paperSize:9};
    const fill = n => ({type:'pattern', pattern:'solid', fgColor:{argb:argb(n)}}), thin={style:'thin', color:{argb:argb('--gray-80')}};   // 공유용이라 오늘 · 고른 날 표시는 넣지 않음 (2026-12-03 운영팀)
    const box = (c, bg, font) => { c.fill=fill(bg); c.border={top:thin, left:thin, bottom:thin, right:thin}; c.alignment={horizontal:'center', vertical:'middle', wrapText:true}; c.font={name:'맑은 고딕', size:10, color:{argb:argb('--ink')}, ...(font||{})}; };
    const xOV=ovMonth(v), names = (d, list, work) => { const rt=[]; list.forEach((x, i)=>{ const lv=opsLeaveOn(L, x.s, d), E=work ? effOf(x.s, d, xOV) : null; if(i) rt.push({text:'\n'});   // work = 근무 자리 — 기본과 다른 출퇴근 시각을 이름 뒤에 (2026-12-04)
      rt.push({text:`${show(x.s)}${x.m && !mkIn(x) ? `(${x.m})` : ""}${E && E.diff ? ` ${tmTxt(E)}` : ""}${lv ? ` ${lv.kind}` : ""}`, font:{name:'맑은 고딕', size:10, bold:!!lv, color:{argb:argb(lv ? '--gray-30' : '--ink')}}}); }); return rt.length ? {richText:rt} : ''; };
    const t=ws.addRow([`${ymLab(v)}${tLab()} 근무일정표`]); ws.mergeCells(t.number, 1, t.number, 8); t.height=26; t.getCell(1).font={name:'맑은 고딕', size:14, bold:true, color:{argb:argb('--pine')}}; t.getCell(1).alignment={vertical:'middle'};
    const h=ws.addRow(['구분', ...CDOWS.map(w=>DN[w])]); h.eachCell((c, i)=>{ const w=CDOWS[i-2]; box(c, w===6 ? '--blue-85' : w===0 ? '--red-84' : '--gray-80', {bold:true}); });
    weeks.forEach(wk=>{ const dr=ws.addRow(['', ...wk.map(d=>{ if(!d) return ''; const D=dayInfo(d); return `${+d.slice(8)}${D.label ? ` ${D.label}` : ''}`; })]); dr.height=20;
      dr.eachCell({includeEmpty:true}, (c, i)=>{ if(i===1){ box(c, '--gray-90', {bold:true}); return; } const d=wk[i-2], w=dowOf(d||days[0]), D=dayInfo(d);
        box(c, !d ? '--gray-94' : (w===0 || D.hol) ? '--red-84' : w===6 ? '--blue-88' : '--gray-90', {bold:true}); });
      P.forEach(p=>{ const r=ws.addRow([p.name, ...wk.map(d=>d ? names(d, (cellsOf(d)[p.id]||[]).filter(x=>x && x.s), 1) : '')]);
        r.eachCell({includeEmpty:true}, (c, i)=>{ if(i===1){ box(c, '--gray-96', {bold:true}); return; } const d=wk[i-2]; box(c, !d ? '--gray-97' : '--white'); }); });
      const o=ws.addRow(['휴무', ...wk.map(d=>d ? names(d, offOf(d).map(n=>({s:n}))) : '')]);
      o.eachCell({includeEmpty:true}, (c, i)=>{ if(i===1){ box(c, '--gray-94', {bold:true, color:{argb:argb('--muted')}}); return; } const d=wk[i-2]; box(c, !d ? '--gray-97' : '--card-2'); }); });
    return wb; }
  $('#gridXl').onclick = async () => { if(!W) return; const b=$('#gridXl'), v=ym; b.disabled=true;
    try{ await Promise.all([loadJs(()=>window.ExcelJS, 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js'), loadJs(()=>window.html2canvas, 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js')]);
      const wb=await gridBook(v); saveBlob(new Blob([await wb.xlsx.writeBuffer()], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}), `근무일정표_${v}${tLab().replace(/ /g,'_')}.xlsx`);
      //  그림 = 한 달 표 (화면은 한 주만 보이므로 그림을 만들 때만 화면 밖에 한 달 표를 그렸다 지움 · 2026-12-12)
      const cur=document.querySelector('#body .wk-gw'), box=document.createElement('div'); box.className='wk-shotbox'; box.style.width=Math.max(1100, cur ? cur.offsetWidth : 0)+'px'; box.innerHTML=monthHTML(); document.body.appendChild(box);
      try{ const el=box.querySelector('.wk-gw');
        const cv=await html2canvas(el, {scale:2, backgroundColor:tok('--white'), windowWidth:Math.max(document.documentElement.clientWidth, el.scrollWidth),
          onclone:doc=>{ const g=doc.querySelector('.wk-shotbox .wk-gw'); if(!g) return; g.style.overflow='visible'; g.style.maxHeight='none'; g.querySelectorAll('.wk-g thead th').forEach(th=>{ th.style.position='static'; }); g.querySelectorAll('.wk-g .wk-chip').forEach(c=>{ c.style.display='inline-block'; c.style.whiteSpace='nowrap'; });
            g.querySelectorAll('.wk-g .today, .wk-g .sel').forEach(x=>x.classList.remove('today', 'sel'));   // 오늘 · 고른 날 표시 없이 (2026-12-03 운영팀 「오늘 날짜가 선택되지는 않아도 돼 · 사람들에게 공유하려고 이미지 보내는 것」)   // 그림 도구가 inline-flex 이름표 안의 작은 글자를 빠뜨림
            const cap=doc.createElement('div'); cap.className='wk-shotcap'; cap.textContent=`${ymLab(v)}${tLab()} 근무일정표`; g.prepend(cap); } });
        saveBlob(await new Promise(ok=>cv.toBlob(ok, 'image/png')), `근무일정표_${v}${tLab().replace(/ /g,'_')}.png`); }
      finally{ box.remove(); }
      toast('엑셀과 이미지를 내려받았습니다'); }
    catch(e){ toast('내려받지 못했습니다'); } finally{ b.disabled=false; } };

