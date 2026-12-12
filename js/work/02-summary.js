// ▣ js/work/02-summary.js — 사람마다 그날 출퇴근 시각 · 근태 관리자 고르기 · 근무 집계(개발 중 표시만) · 캘린더 내려받기(단추는 없앰)
  // ---------- 근무 집계 (「수정 기록」 옆 「근무 집계」 창) ----------
  //  2026-12-03 운영팀: 「달력처럼 · 색깔로 각 경우를 구분해 한눈에」 · 「근무표에 있는데 출근 · 퇴근을 안 찍은 지난 날은 기본 설정(8시 · 18시)으로 채워 근무로 침」
  //   · 「휴가는 근무일 유지 · 출근으로 침 · 대체 휴무만 근무일에서 뺌 · ? 로 세는 법을 남겨 둠」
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
  //  근무 집계 = 창 (2026-12-02 운영팀 「근무 집계는 매일 보여줄 필요가 없고 수정 기록 옆 버튼 → 팝업」)
  //  근태 관리자 (2026-12-03 운영팀 「근태 관리자를 처음에 지정할 수 있게 · 근무 집계는 그 담당자만」 → 「설정이 아니라 설정 버튼 밖에」): 머리줄 「근태 관리자」 단추 → 창 · 정하지 않았으면 누구나 · 정한 뒤에는 근태 관리자만 바꿈(그 밖의 사람에게는 단추가 안 보임)
  //   근무 집계 = 근태 관리자만 · 아직 정하지 않았으면 「근무 집계」를 누를 때 이 창부터
  //   고르기 = 머리줄 「근무 집계」 왼쪽 드롭다운 하나 (2026-12-03 운영팀 「근태 관리자 버튼을 없애고 그냥 근무 집계 좌측에 드롭다운만 · 지난번과 같은 형식으로」 · SY.whoBtn · 고르면 바로 저장)
  //  2026-12-12 운영팀 「근무집계는 조금 더 생각하고 만들어야 하니 지금 만들어진 것은 다 없애고 개발중 표시만」: 달력 · 표 · 엑셀 · 고침 사유 · 세는 법 ? 를 없애고 창에는 「개발 중」만 — 누구나 열림
  const admPaint = () => { const box=$('#admPick'); if(!box) return; const A=attAdm();
    box.innerHTML = SY.whoBtn({sel:A, names:memNames, only:memNames.filter(n=>SY_TEAM.isLead(teamH, n)), outLab:'팀장 아님', def:'선택', need:1, attrs:'data-admfirst="1" aria-label="근태 관리자"'+(isAdm() ? '' : ' disabled'), cls:'sy-sel wk-admpick', title:A.length ? A.map(show).join(', ') : '근태 관리자 선택'});
    const b=box.firstElementChild; if(b && A.length) b.textContent=`${show(A[0])}${A.length>1 ? ` 외 ${A.length-1}` : ''}`; };
  document.addEventListener('sy-who', async e=>{ if(e.detail.ds.admfirst==null) return; const L=e.detail.list.slice(); if(!L.length) return;
    const t=team||'', tn=t ? teamLab(t)+' ' : '';   // 보고 있는 팀의 근태 관리자 (팀 없음 = 예전 attAdmins)
    try{ const next=await putRow(CFG, CFGT, h=>{ h=h||{}; const A=SY.names(t ? ((h.attAdminsBy||{})[t]||'') : (h.attAdmins||'')); if(A.length && !A.includes(me) && !SY_TEAM.admin()) return null;   // 그사이 다른 사람이 정해 나는 관리자가 아니면 그대로
        const up = t ? {attAdminsBy:{...(h.attAdminsBy||{}), [t]:L.join(', ')}} : {attAdmins:L.join(', ')};
        return {...h, ...up, log:[...(h.log||[]), {at:new Date().toISOString(), by:me, what:`${tn}근태 관리자 ${L.join(', ')}`}].slice(-200)}; }, '근무일정표 설정 · 근태 관리자');
      cfg=next || hist(CFG) || cfg; render();
      if(!next){ toast('근태 관리자만 바꿀 수 있습니다'); return; }
      toast('저장했습니다'); }
    catch(err){ toast(errMsg(err)); render(); } });
  $('#sumBtn').onclick = () => openM('#sumModal');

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
  //  「내려받기」 단추는 2026-12-12 없앰(운영팀 「내려받기는 우선 없애주고」) — 단추를 다시 넣으면 그대로 돎
  if($('#gridXl')) $('#gridXl').onclick = async () => { if(!W) return; const b=$('#gridXl'), v=ym; b.disabled=true;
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

