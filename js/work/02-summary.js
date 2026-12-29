// ▣ js/work/02-summary.js — 사람마다 그날 출퇴근 시각 · 근태 관리자 고르기 · 근무 집계(월 표 · 사람마다 표 · 근태 관리자가 상태 정하기 · 추가 근무 신청 승인 · 2026-12-17) · 캘린더 내려받기(단추는 없앰)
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
  const effOf = (n, d, OV) => { const B=attDef(), P=prefOf(n), T=opsWmTime(WM(), n, teamH), O=(OV||ovMonth(d.slice(0,7)))[n+'|'+d]||{}, lv=opsLeaveOn(LVA, n, d), H=(lv && OPS_HALF_T[lv.kind])||{}, i=O.in||H.in||T.in||P.in||B.in, o=O.out||H.out||T.out||P.out||B.out;   /* H = 반차 날 기본 시각 (2026-12-17 · opslib OPS_HALF_T) */   // T = 근무유형 (2026-12-09 · 자기 것 → 팀 기본 2026-12-12)
    return {in:i, out:o, day:!!(O.in||O.out), own:!!(T.in||P.in||P.out), diff:i!==B.in || o!==B.out}; };
  //  기본과 다른 것만 글로 (2026-12-05 운영팀 「개인 출근시간이 바뀌면 9시 출근 · 퇴근시간이 바뀌면 17시 퇴근」): 「9시 출근」 · 「17시 퇴근」 · 둘 다 「9시 출근 · 17시 퇴근」 · 분이 있으면 「9시 30분 출근」
  const hmTxt = t => { const h=+t.slice(0,2), m=+t.slice(3); return m ? `${h}시 ${m}분` : `${h}시`; };
  const tmTxt = (E, B=attDef()) => [E.in!==B.in ? `${hmTxt(E.in)} 출근` : '', E.out!==B.out ? `${hmTxt(E.out)} 퇴근` : ''].filter(Boolean).join(' · ');
  //  근무 집계 = 창 (2026-12-02 운영팀 「근무 집계는 매일 보여줄 필요가 없고 수정 기록 옆 버튼 → 팝업」)
  //  근태 관리자 (2026-12-03 운영팀 「근태 관리자를 처음에 지정할 수 있게 · 근무 집계는 그 담당자만」 → 「설정이 아니라 설정 버튼 밖에」): 머리줄 「근태 관리자」 단추 → 창 · 정하지 않았으면 누구나 · 정한 뒤에는 근태 관리자만 바꿈(그 밖의 사람에게는 단추가 안 보임)
  //   근무 집계 = 근태 관리자만 · 아직 정하지 않았으면 「근무 집계」를 누를 때 이 창부터
  //   고르기 = 머리줄 「근무 집계」 왼쪽 드롭다운 하나 (2026-12-03 운영팀 「근태 관리자 버튼을 없애고 그냥 근무 집계 좌측에 드롭다운만 · 지난번과 같은 형식으로」 · SY.whoBtn · 고르면 바로 저장)
  //  2026-12-12 운영팀 「근무집계는 조금 더 생각하고 만들어야 하니 지금 만들어진 것은 다 없애고 개발중 표시만」: 달력 · 표 · 엑셀 · 고침 사유 · 세는 법 ? 를 없애고 창에는 「개발 중」만 — 누구나 열림 → 2026-12-17 다시 만듦(아래 「근무 집계」)
  const admPaint = () => { const box=$('#admPick'); if(!box) return; const A=attAdm();
    box.innerHTML = SY.whoBtn({sel:A, names:memNames, only:memNames.filter(n=>!team || opsTeamsOf(teamH, n).includes(team)), outLab:'이 팀 밖',   /* 근태 관리자 = 그 팀 멤버 누구나 · 여러 명 (2026-12-17 운영팀 「팀장이 아니라 팀원도 · 한 팀에 복수명」 · 예전 팀장만) */ def:'선택', need:1, attrs:'data-admfirst="1" aria-label="근태 관리자"'+(isAdm() ? '' : ' disabled'), cls:'sy-sel wk-admpick', title:A.length ? A.map(show).join(', ') : '근태 관리자 선택'});
    const b=box.firstElementChild; if(b && A.length) b.textContent=`${show(A[0])}${A.length>1 ? ` 외 ${A.length-1}` : ''}`;
    $('#sumBtn').hidden = !sumSee(); $('#sumBtn').textContent = sumOk() ? '월별 근태 관리' : '추가 근무 신청';   /* 2026-12-17 운영팀 「근무 집계 → 월별 근태 관리」 */   // 근무 집계 = 근태 관리자 · 관리자 · 팀장(추가 근무 신청만) (2026-12-17)
    if(wmOk() && !bellOn){ bellOn=!!SY_AUTO.headBtn(['attlate', 'attoff'], '근무일정표'); }   // 출근 확인 팝업 켜기 · 끄기 = 근태 관리자 · 관리자에게만 머리줄 종 「알림」 (헌법 열여섯 4-1)
    sumPaint(); };
  let bellOn=false;
  document.addEventListener('sy-who', async e=>{ if(e.detail.ds.admfirst==null) return; const L=e.detail.list.slice(); if(!L.length) return;
    const t=team||'', tn=t ? teamLab(t)+' ' : '';   // 보고 있는 팀의 근태 관리자 (팀 없음 = 예전 attAdmins)
    try{ const next=await putRow(CFG, CFGT, h=>{ h=h||{}; const A=SY.names(t ? ((h.attAdminsBy||{})[t]||'') : (h.attAdmins||'')); if(A.length && !A.includes(me) && !SY_TEAM.admin()) return null;   // 그사이 다른 사람이 정해 나는 관리자가 아니면 그대로
        const up = t ? {attAdminsBy:{...(h.attAdminsBy||{}), [t]:L.join(', ')}} : {attAdmins:L.join(', ')};
        return {...h, ...up, log:[...(h.log||[]), {at:new Date().toISOString(), by:me, what:`${tn}근태 관리자 ${L.join(', ')}`}].slice(-200)}; }, '근무일정표 설정 · 근태 관리자');
      cfg=next || hist(CFG) || cfg; render();
      if(!next){ toast('근태 관리자만 바꿀 수 있습니다'); return; }
      toast('저장했습니다'); }
    catch(err){ toast(errMsg(err)); render(); } });
  // ---------- 근무 집계 (2026-12-17 다시 만듦 · 머리줄 「근무 집계」 → 큰 창) ----------
  //  운영팀 「근무집계는 이렇게(엑셀 「○○팀 근무 현황」 처럼) · 우선 화면에서 · 나중에 엑셀로는 그 형식으로 · 근태관리자만 들어갈 수 있게 · 출근으로 안 찍힌 사람은 다르게 찍을 수 있게 · 근태 관리자는 출근했는지가 중요 · 퇴근은 계약서상 시간 · 늦게 퇴근하면 팀장에게 신청 · 월말에 팀장이 한번에 승인」
  //  보는 사람: 「월 집계」 = 근태 관리자(설정 attAdmins · wmOk) · 관리자(직책) / 「추가 근무 신청」 = 그 사람들 + 팀장 — 누구든 내가 속한 팀 것만 / 그 밖의 사람은 「근무 집계」 단추가 없음
  //  자료(새 표 없음 · 서버 그대로): 그 달 근무표(work{YYYYMM} cells) · 근태 기록(att{YYYYMM}{이름 해시} days) · 휴가 줄 을 그때그때 합침
  //   근태 관리자가 정한 상태 = days[날짜].adm {st, in, out, why, by, at} (「기록대로」 로 돌리면 지움 · 수정 기록 log 에 fix kind 「근태 관리자」)
  //   추가 근무 신청 = days[날짜].ot {out, why, at, by, st:'신청'|'승인'|'반려', ok:{by, at}} — 근태 창(js/att.js)에서 신청 · 여기서 승인되면 그날 퇴근 = 신청한 시각
  //  엑셀(나중): sumData(v) 를 그대로 시트로 — 첫 장 = 월 표(칸 = 「출근~퇴근」 · 휴 · 연차 …) · 사람마다 한 장 = sumPerson(v, 이름) 의 줄(날짜 · 요일 · 구분 · 출근 · 퇴근 · 상태 · 휴가 구분 · 사유 · 메모)
  const SUM_ST = ['정상', '지각', '결근', '연차', '오전 반차', '오후 반차', '대체휴무', '경조휴가', '휴무', '휴일근무', '기타'];   // 근태 관리자가 고르는 상태 (Claude 가 정한 첫 목록 · 엑셀의 상태 · 휴가 구분에서)
  const SUM_TM = ['정상', '지각', '오전 반차', '오후 반차', '휴일근무', '기타'];
  const SUM_PAST = ['지각', '결근', '휴일근무', '기타'];   // 지난날 · 오늘만 고르는 상태 (앞날에는 없음)   // 출근 · 퇴근 시각을 함께 넣는 상태
  const SUM_K = {ok:'정상', late:'지각', miss:'기록 없음', abs:'결근', hw:'휴일근무', half:'반차', lv:'휴가', off:'휴무', plan:'예정', etc:'기타'};
  const LV_SHORT = {'대체휴무':'대체', '대체 휴무':'대체', '경조휴가':'경조', '경조 휴가':'경조', '오전 반차':'오전', '오후 반차':'오후', '반반차':'반반'};
  let sumYm='', sumTab='grid', sumWho='', sumOtAll=false, sumTeam=''; const sumSel=new Set();
  //  근태 관리자가 고르는 사유 (2026-12-17 운영팀 「사유를 드롭다운으로 몇 개 선택 · 일일이 입력하면 귀찮음」 · Claude 가 정한 첫 목록 — 바꾸라고 하면 여기를 고침) · 마지막 = 직접 입력
  const ADM_WHY = ['출근 찍기 누락', '퇴근 찍기 누락', '외근 · 출장', '교육 · 회의', '병원 · 개인 사정', '휴가 신청 누락', '근무표 변경', '시스템 오류'], ADM_ETC='기타 (직접 입력)';
  const sumOk = () => wmOk();
  const leadTeams = () => me && SY_TEAM.isLead(teamH, me) ? opsTeamsOf(teamH, me) : [];
  const sameLead = n => leadTeams().some(t=>opsTeamsOf(teamH, n).includes(t));
  const myTeams = () => me ? opsTeamsOf(teamH, me) : [];
  const otSee = n => myTeams().some(t=>opsTeamsOf(teamH, n).includes(t)) || (SY_TEAM.admin() && !myTeams().length);   // 추가 근무 신청은 내가 속한 팀 것만 (2026-12-17 운영팀 「다른 팀의 것은 못 보고」) · 팀이 없는 관리자 계정만 모두
  const otCan = n => otSee(n) && (SY_TEAM.admin() || sameLead(n) || (wmOk() && (n===me || sameTm(n))));   // 승인 · 반려 = 그 사람 팀의 팀장 · 관리자 · 같은 팀 근태 관리자(본인 신청도 · 2026-12-17 운영팀 「근태 관리자 본인에 대한 승인과 반려는 가능」) · 다른 팀이면 보기만
  const sumSee = () => !!me && (sumOk() || leadTeams().length>0);
  const sumW = v => v===ym ? W : opsWorkNorm(hist(opsWorkId(v, '')), cfg);
  const holOf = (Wv, d) => { const D=((Wv && Wv.days)||{})[d]||{}; if(D.hol) return D.label||'공휴일'; const c=closedDay(d); if(c) return c;
    return HOL[d.slice(5)] || ((typeof syIsHoliday==='function' && syIsHoliday(d)) ? '공휴일' : ''); };
  const kOfSt = st => ({'정상':'ok', '지각':'late', '결근':'abs', '휴일근무':'hw', '휴무':'off', '오전 반차':'half', '오후 반차':'half', '기타':'etc'})[st] || 'lv';
  function sumCtx(v){ return {v, Wv:sumW(v), A:attMonth(v), LV:opsLeaves(items), OV:ovMonth(v), now:nowT()}; }
  //  한 사람의 하루 → {d, sched(근무표에 근무), hol(공휴일 이름), st(상태 글), k(색), in, out, lv(휴가 구분), why(사유), memo[], adm, ot}
  function sumDay(n, d, X){ const r=(X.A[n]||{})[d]||{}, E=effOf(n, d, X.OV), C=((X.Wv && X.Wv.cells)||{})[d]||{}, sched=Object.values(C).some(L=>(L||[]).some(x=>x && x.s===n)),
      lv=opsLeaveOn(X.LV, n, d), half=!!lv && OPS_LV_HALF.includes(lv.kind), trip=!!lv && lv.kind==='출장', ot=r.ot||null, otOk=!!ot && ot.st==='승인';
    const o={d, sched, hol:holOf(X.Wv, d), lv:lv && !trip ? lv.kind : '', in:'', out:'', why:'', memo:[], adm:(d<=today && r.adm)||null, ot, r, E};
    const outOf = x => otOk ? ot.out : (x || E.out);   // 퇴근 = 계약 퇴근 · 추가 근무가 승인되면 그 시각 · 예전에 찍힌 퇴근이 있으면 그것
    //  앞날의 근태 관리자 고침(예전 자료)은 읽지 않음 — 앞날은 근무표 · 휴가가 기준 (2026-12-17 운영팀 「근무집계 · 1열 · 2열 · 나의 기록 모두 연동」)
    if(r.adm && d<=today){ const a=r.adm; o.st=a.st; o.k=kOfSt(a.st); o.why=a.why||''; if(SUM_TM.includes(a.st)){ o.in=a.in||(a.st==='기타' ? '' : r.in||E.in); o.out=a.out||(a.st==='기타' ? '' : outOf(r.out)); } }
    else if(lv && !half && !trip){ o.st=lv.kind; o.k='lv'; }
    else if(sched || trip){ if(r.in){ const late=!!r.late || tMin(r.in)>tMin(E.in); o.st=late ? '지각' : '정상'; o.k=late ? 'late' : 'ok'; o.in=r.in; o.out=outOf(r.out); o.why=(r.late && r.late.why)||''; }
      else if(trip){ o.st='정상'; o.k='ok'; o.in=E.in; o.out=outOf(''); o.memo.push('출장'); }
      else if(r.none){ o.st='결근'; o.k='abs'; }   // 「출근 안 함」 = 결근 (2026-12-17 운영팀 「미출근과 결근은 같은 말」)
      else if(d<today || (d===today && tMin(X.now)>=tMin(E.in)+120)){ o.st='기록 없음'; o.k='miss'; }   // 오늘은 출근 + 2시간이 지나도 없을 때부터
      else { o.st='예정'; o.k='plan'; o.in=E.in; o.out=E.out; } }
    else if(r.in){ o.st='휴일근무'; o.k='hw'; o.in=r.in; o.out=outOf(r.out); }
    else { o.st='휴무'; o.k='off'; }
    if(half && o.k!=='lv' && o.k!=='off') o.k = o.k==='ok' ? 'half' : o.k;
    if(r.login && r.login!==o.in) o.memo.push(`처음 접속 ${r.login}`);
    if(r.conf) o.memo.push('계약대로 출근이라고 답함');
    if(r.hw && o.k==='hw') o.memo.push('쉬는 날 출근이라고 답함');
    if(ot) o.memo.push(`추가 근무 ~${ot.out} ${ot.st}${ot.ok ? ` (${show(ot.ok.by)})` : ''}${ot.why ? ` · ${ot.why}` : ''}`);
    if(r.adm) o.memo.push(`근태 관리자 ${show(r.adm.by)} 고침${r.adm.was ? ` (전 ${r.adm.was})` : ''}`);
    if(!o.why && r.fix && r.fix.why) o.why=r.fix.why;
    return o; }
  //  그 사람 한 달 합계
  function sumTot(L){ const c=k=>L.filter(x=>x.k===k).length, lvd=L.reduce((s, x)=>s+(x.k==='lv' ? 1 : x.lv && OPS_LV_HALF.includes(x.lv) ? (x.lv==='반반차' ? .25 : .5) : 0), 0);
    return {sched:L.filter(x=>x.sched).length, came:L.filter(x=>['ok','late','half','hw','etc'].includes(x.k) && x.in).length, late:c('late'), miss:c('miss')+c('abs'), abs:c('abs'),   /* 「기록 없음」 칸 = 기록 없음 + 결근 (예전 「출근 안 함」 을 여기서 셌던 것과 같게) */ hw:c('hw'), lv:lvd,
      ot:L.filter(x=>x.ot && x.ot.st==='승인').length, otq:L.filter(x=>x.ot && x.ot.st==='신청').length}; }
  //  그 달 표 자료 — 사람은 그 달 근무표의 근무자(멤버관리에 없는 사람(gone · 2026-12-18 · 지난 달도) · 「근무표에 넣지 않음」 · 「내 팀만」 은 화면과 같게 뺌) · 팀 순서대로 묶음(여러 팀이면 첫 팀) · 팀 없는 사람은 맨 뒤
  //  팀 하나씩 (2026-12-17 운영팀 「근무집계에서는 자신이 속한 팀만 보고 수정 · 팀 단위로」): 고를 수 있는 팀 = 내가 속한 팀(관리자 직책은 모든 팀) 가운데 그 달 근무자가 있는 팀 · 여러 팀에 든 사람은 그 팀마다 보임
  const sumTeamsOf = staff => { const T=TEAMS(), mine=myTeams(), all=SY_TEAM.admin(), has=id=>staff.some(n=>id ? opsTeamsOf(teamH, n).includes(id) : !opsTeamsOf(teamH, n).length);
    return [...T.filter(t=>(all || mine.includes(t.id)) && has(t.id)), ...(all && has('') ? [{id:'', name:'팀 없음'}] : [])]; };
  function sumData(v){ const X=sumCtx(v), days=monthDays(v), staff=((X.Wv && X.Wv.staff)||[]).filter(n=>!gone(n) && !memOff(n)), TT=sumTeamsOf(staff);
    if(!TT.some(t=>t.id===sumTeam)) sumTeam=(TT.find(t=>t.id===team) || TT[0] || {id:''}).id;
    const t=TT.find(x=>x.id===sumTeam), rows=!t ? [] : staff.filter(n=>t.id ? opsTeamsOf(teamH, n).includes(t.id) : !opsTeamsOf(teamH, n).length).map(n=>{ const cells=days.map(d=>sumDay(n, d, X)); return {n, cells, tot:sumTot(cells)}; });
    return {v, days, X, teams:TT, groups:t && rows.length ? [{id:t.id, name:t.name, rows}] : []}; }
  const sumPerson = (v, n) => { const X=sumCtx(v); return monthDays(v).map(d=>sumDay(n, d, X)); };
  const dowCls = (Wv, d) => { const w=dowOf(d); return holOf(Wv, d) || w===0 ? 'sun' : w===6 ? 'sat' : ''; };
  const cellTxt = x => { if(x.in || x.out) return `<span>${esc(x.in||'-')}</span><span>${esc(x.out||'-')}</span>`;
    if(x.k==='off') return '휴'; if(x.k==='miss') return '없음'; if(x.k==='lv') return esc(LV_SHORT[x.st]||x.st); return esc(x.st); };
  const cellTip = (n, x) => [`${show(n)} · ${md(x.d)}`, x.hol ? `공휴일(${x.hol})` : x.sched ? '근무일' : '휴무일', x.st + (x.in || x.out ? ` ${x.in||'-'} ~ ${x.out||'-'}` : ''), x.lv && x.lv!==x.st ? `휴가 ${x.lv}` : '', x.why ? `사유 ${x.why}` : '', ...x.memo].filter(Boolean).join('\n');
  const totCells = t => `<td class="tt">${t.came}<small>/${t.sched}</small></td><td class="tt${t.late ? ' late' : ''}">${t.late||'-'}</td><td class="tt${t.miss ? ' miss' : ''}">${t.miss||'-'}</td><td class="tt">${t.lv||'-'}</td><td class="tt">${t.hw||'-'}</td><td class="tt">${t.ot||(t.otq ? '' : '-')}${t.otq ? `<small class="q" title="신청 중">${t.ot ? ' · ' : ''}신청 ${t.otq}</small>` : ''}</td>`;
  const TOT_H = '<th class="tt" title="출근한 날 / 근무표의 근무일">출근</th><th class="tt">지각</th><th class="tt" title="근무일인데 출근하지 않은 날 (기록 없음 + 결근)">기록 없음</th><th class="tt">휴가</th><th class="tt">휴일근무</th><th class="tt" title="승인된 추가 근무 (+ 신청 중)">추가 근무</th>';
  const legend = () => `<div class="wk-aslg">${['ok','late','miss','abs','hw','half','lv','off'].map(k=>`<span class="k-${k}">${SUM_K[k]}</span>`).join('')}<span class="adm">근태 관리자 고침</span><span class="otq">추가 근무 신청 중</span></div>`;
  function sumGridHTML(v){ const S=sumData(v), Wv=S.X.Wv;
    if(!Wv) return `<p class="wk-none">${esc(ymLab(v))} 근무표가 없습니다.</p>`;
    if(!S.groups.length) return '<p class="wk-none">근무자가 없습니다.</p>';
    const head = `<tr><th class="nm">이름</th>${S.days.map(d=>{ const h=holOf(Wv, d); return `<th class="dd ${dowCls(Wv, d)}${d===today ? ' today' : ''}"${h ? ` title="${esc(h)}"` : ''}>${+d.slice(8)}<small>${DN[dowOf(d)]}</small></th>`; }).join('')}${TOT_H}</tr>`;
    const row = r => { const edit=sumOk() && canMan(r.n); return `<tr><th class="nm"><button type="button" class="wk-asn${r.n===me ? ' me' : ''}" data-asp="${esc(r.n)}">${esc(show(r.n))}</button></th>${r.cells.map(x=>`<td class="c k-${x.k}${x.adm ? ' adm' : ''}${x.ot && x.ot.st==='신청' ? ' otq' : ''}${x.ot && x.ot.st==='승인' ? ' otok' : ''}${edit ? ' ed' : ''}"${edit ? ` data-asd="${x.d}" data-asn="${esc(r.n)}" tabindex="0"` : ''} title="${esc(cellTip(r.n, x))}">${cellTxt(x)}</td>`).join('')}${totCells(r.tot)}</tr>`; };
    return legend() + `<div class="wk-astw"><table class="wk-ast"><thead>${head}</thead><tbody>${S.groups.map(g=>`<tr class="grp"><th class="nm">${esc(g.name)}<small>${g.rows.length}</small></th><td colspan="${S.days.length+6}"></td></tr>${g.rows.map(row).join('')}`).join('')}</tbody></table></div>`; }
  //  한 사람 (엑셀의 사람마다 시트 「[YYMM] ○○팀 근태 현황」 과 같은 열)
  function sumPersonHTML(v, n){ const L=sumPerson(v, n), Wv=sumW(v), t=sumTot(L), edit=sumOk() && canMan(n), tn=opsTeamsOf(teamH, n).map(id=>opsTeamName(teamH, id)).filter(Boolean).join(' · ');
    const gb = x => x.hol ? `공휴일(${esc(x.hol)})` : x.sched ? '근무일' : '휴무일';
    return `<div class="wk-asph"><button type="button" class="btn sm" data-asback>‹ 전체</button><b>${esc(show(n))}</b>${tn ? `<span class="wk-asteam">${esc(tn)}</span>` : ''}<span class="wk-assum">출근 ${t.came}/${t.sched} · 지각 ${t.late} · 기록 없음 ${t.miss} · 휴가 ${t.lv} · 휴일근무 ${t.hw} · 추가 근무 ${t.ot}${t.otq ? ` (+신청 ${t.otq})` : ''}</span></div>`
      + `<div class="wk-astw"><table class="wk-asp"><thead><tr><th>날짜</th><th>요일</th><th>구분</th><th>출근</th><th>퇴근</th><th>상태</th><th>휴가 구분</th><th>사유</th><th>메모</th></tr></thead><tbody>`
      + L.map(x=>`<tr class="${dowCls(Wv, x.d)}${x.d===today ? ' today' : ''}${edit ? ' ed' : ''}"${edit ? ` data-asd="${x.d}" data-asn="${esc(n)}" tabindex="0"` : ''}><td>${+x.d.slice(5,7)}/${+x.d.slice(8)}</td><td>${DN[dowOf(x.d)]}</td><td>${gb(x)}</td><td>${esc(x.in)}</td><td class="${x.ot && x.ot.st==='승인' ? 'otok' : ''}">${esc(x.out)}</td>`
        + `<td><span class="wk-asst k-${x.k}${x.adm ? ' adm' : ''}">${esc(x.st)}</span></td><td>${esc(x.lv)}</td><td>${esc(x.why)}</td><td class="mm">${esc(x.memo.join(' · '))}</td></tr>`).join('')
      + `</tbody></table></div>`; }
  //  추가 근무 신청 — 그 달 · 내가 속한 팀 것만 · 「신청 중」 / 「모두」 · 골라서 한꺼번에 승인 · 반려
  function otList(v){ const A=attMonth(v), L=[];
    Object.keys(A).forEach(n=>{ if(!otSee(n) || gone(n)) return;   /* 멤버관리에 없는 사람은 빼고 (2026-12-18) */ Object.entries(A[n]||{}).forEach(([d, r])=>{ if(r && r.ot && d.slice(0,7)===v) L.push({n, d, ot:r.ot, E:effOf(n, d)}); }); });
    return L.sort((a, b)=>a.d.localeCompare(b.d) || show(a.n).localeCompare(show(b.n), 'ko')); }
  const otKey = x => x.n+'|'+x.d;
  function sumOtHTML(v){ const all=otList(v), L=all.filter(x=>sumOtAll || x.ot.st==='신청'), canAny=L.some(x=>x.ot.st==='신청' && otCan(x.n));
    [...sumSel].forEach(k=>{ if(!L.some(x=>otKey(x)===k && x.ot.st==='신청' && otCan(x.n))) sumSel.delete(k); });
    const tl = n => opsTeamsOf(teamH, n).map(id=>opsTeamName(teamH, id)).filter(Boolean)[0] || '';
    const bar = `<div class="wk-asotbar"><select class="sy-sel" id="asOtF" aria-label="보기"><option value=""${sumOtAll ? '' : ' selected'}>신청 중 ${all.filter(x=>x.ot.st==='신청').length}</option><option value="all"${sumOtAll ? ' selected' : ''}>모두 ${all.length}</option></select>`
      + `<span class="sp"></span><button type="button" class="btn" id="asOtNo"${canAny ? '' : ' disabled'}>반려</button><button type="button" class="btn primary" id="asOtOk"${canAny ? '' : ' disabled'}>승인</button></div>`;
    if(!L.length) return bar + `<p class="wk-none">${sumOtAll ? '이 달 추가 근무 신청이 없습니다.' : '신청 중인 추가 근무가 없습니다.'}</p>`;
    const sel = L.filter(x=>x.ot.st==='신청' && otCan(x.n)), allOn = sel.length && sel.every(x=>sumSel.has(otKey(x)));
    return bar + `<div class="wk-astw"><table class="wk-asot"><thead><tr><th class="ck"><input type="checkbox" id="asOtAll" aria-label="모두 고르기"${allOn ? ' checked' : ''}${sel.length ? '' : ' disabled'}></th><th>이름</th><th>팀</th><th>날짜</th><th>계약 퇴근</th><th>신청 퇴근</th><th>추가 시간</th><th>사유</th><th>상태</th></tr></thead><tbody>`
      + L.map(x=>{ const k=otKey(x), can=x.ot.st==='신청' && otCan(x.n); return `<tr${can ? ` data-otk="${esc(k)}"` : ''}><td class="ck"><input type="checkbox" data-otck="${esc(k)}"${sumSel.has(k) ? ' checked' : ''}${can ? '' : ' disabled'} aria-label="고르기"></td><td>${esc(show(x.n))}</td><td>${esc(tl(x.n))}</td><td>${esc(md(x.d))}</td><td>${esc(x.E.out)}</td><td><b>${esc(x.ot.out)}</b></td><td>${esc(durTxt(x.E.out, x.ot.out))}</td><td>${esc(x.ot.why||'')}</td>`
        + `<td><span class="wk-asst ${x.ot.st==='승인' ? 'k-ok' : x.ot.st==='반려' ? 'k-off' : 'k-late'}" title="${esc(x.ot.ok ? `${show(x.ot.ok.by)} · ${SY.atYmd(x.ot.ok.at)}` : `신청 ${SY.atYmd(x.ot.at)}`)}">${esc(x.ot.st==='신청' ? '신청 중' : x.ot.st)}${x.ot.ok ? ` · ${esc(show(x.ot.ok.by))}` : ''}</span></td></tr>`; }).join('')
      + `</tbody></table></div>`; }
  const sumHelp = () => `<p><b>칸</b> = 그날 출근 ~ 퇴근 (위 · 아래)</p><ul><li>출근 = 근태 기록(그날 처음 접속 · 출근 찍기). 들어온 시각이 내 출근 시각 + 2시간 안이면 근무유형의 출근 시각입니다.</li>`
    + `<li>퇴근 = 계약 퇴근 시각(근무유형). 추가 근무가 승인되면 그 시각입니다.</li><li>근무표에 근무인데 출근 기록이 없으면 「없음」(빨강) — 눌러서 상태를 정합니다.</li><li>근무표에 쉬는 날인데 출근이 있으면 「휴일근무」 입니다.</li>`
    + `<li>휴가는 근무일정표의 휴가(연차 · 반차 · 경조 …)를 그대로 읽습니다.</li></ul><p><b>추가 근무 신청</b> — 직원이 머리줄 「출근」 › 근태 창에서 신청하면 여기에 쌓입니다. 내가 속한 팀의 신청만 보이고, 그 팀의 팀장 · 근태 관리자가 골라서 승인 · 반려합니다(근태 관리자 본인 신청도).</p>`;
  SY.help($('#sumHelpBtn'), sumHelp);
  function sumPaint(){ const v=sumYm||ym, M=$('#sumModal'); if(M.hidden) return;
    $('#sumYm').textContent=ymLab(v);
    const tabs=$('#sumTabs'); tabs.hidden=!sumOk(); if(!sumOk()) sumTab='ot';
    { const ts=$('#sumTeamSel'), X=sumW(v), TT=sumTeamsOf(((X && X.staff)||[]).filter(n=>!gone(n) && !memOff(n))); if(!TT.some(t=>t.id===sumTeam)) sumTeam=(TT.find(t=>t.id===team) || TT[0] || {id:''}).id;
      ts.innerHTML=TT.map(t=>`<option value="${esc(t.id)}"${t.id===sumTeam ? ' selected' : ''}>${esc(t.name)}</option>`).join(''); ts.hidden = sumTab!=='grid' || !TT.length; }
    tabs.querySelectorAll('[data-astab]').forEach(b=>{ const on=b.dataset.astab===sumTab; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    { const q=otList(v).filter(x=>x.ot.st==='신청').length; $('#sumOtN').textContent = q ? q : ''; }
    $('#sumTitle').textContent = sumOk() ? '월별 근태 관리' : '추가 근무 신청';
    $('#sumFillBtn').hidden = $('#sumXlsBtn').hidden = !(sumOk() && sumTab==='grid');
    const B=$('#sumBody'), sx=B.querySelector('.wk-astw'), keep=sx ? [sx.scrollLeft, sx.scrollTop] : null;
    if(!loaded){ B.innerHTML=SY.skel('list', 4, {label:'집계를 불러오는 중'}); return; }
    B.innerHTML = sumTab==='ot' ? sumOtHTML(v) : sumWho ? sumPersonHTML(v, sumWho) : sumGridHTML(v);
    const nx=B.querySelector('.wk-astw'); if(nx && keep){ nx.scrollLeft=keep[0]; nx.scrollTop=keep[1]; } }
  function sumOpen(){ if(!sumSee()){ toast('근태 관리자 · 팀장만 볼 수 있습니다'); return; } sumYm=ym; sumWho=''; sumSel.clear(); sumTab=sumOk() ? 'grid' : 'ot'; openM('#sumModal'); sumPaint(); }
  $('#sumBtn').onclick = sumOpen;
  SY_TABWIN.bind($('#sumModal > section'), {keys:()=>sumOk() ? ['grid','ot'] : ['ot'], cur:()=>sumTab, show:k=>{ sumTab=k; sumPaint(); }});   // 탭(근무 집계 · 추가 근무 신청)을 바꿔도 창 윗변 그대로 (2026-12-22 · 공통 SY_TABWIN)
  //  「기록 없음 → 정상 근무로 채우기」 (2026-12-17 운영팀 「기록 없음을 모두 정상 근무로 채우기 버튼 · 한꺼번에」): 지금 보는 달 · 팀(한 사람 보기면 그 사람)에서 근무일인데 출근 기록이 없는 날(오늘까지)을
  //   근태 관리자 고침(adm) 「정상」 + 그날 출근 · 퇴근 시각(근무유형 · 반차 기본)으로 한꺼번에 — 사람마다 근태 줄 하나씩 저장 · 「출근 안 함」을 누른 날은 넣지 않음(본인이 안 왔다고 한 날) · 내가 고칠 수 있는 사람만(canMan)
  const FILL_WHY = '기록 없음 일괄 채우기';
  function fillList(v){ const S=sumData(v), out=[];
    S.groups.forEach(g=>g.rows.forEach(r=>{ if(sumWho && r.n!==sumWho) return; if(!canMan(r.n)) return; const D=r.cells.filter(x=>x.k==='miss' && x.d<=today && !(x.r && x.r.none)); if(D.length) out.push({n:r.n, D}); }));
    return out; }
  //  확인 창 = 바뀔 칸을 모두 한 줄씩(이름 · 날짜 · 지금 · 바뀔 내용) — 한꺼번에 바꾸는 것은 중대한 일이라 다시 한번 검토 (2026-12-17 운영팀)
  let fillDone=null;
  //   사람마다 묶음(가나다 · 날짜 순) · 사람 줄의 체크(처음엔 모두 체크)를 풀면 그 사람은 채우지 않음 (2026-12-17 운영팀 「사람별로 묶어서 · 정렬 · 기본은 모두 체크 · 사람별로 체크를 풀어서 안 되게도」)
  let fillL=[], fillV='';
  const fillPick = () => fillL.filter((P, i)=>{ const c=$(`#fillBody [data-fp="${i}"]`); return c && c.checked; });
  const fillSumTxt = () => { const S=fillPick(), n=S.reduce((s, P)=>s+P.D.length, 0); $('#fillSum').textContent=`${ymLab(fillV)} · ${S.length}명 · ${n}칸을 아래와 같이 바꿉니다.`; $('#fillYes').disabled=!n;
    fillL.forEach((P, i)=>$('#fillBody').querySelectorAll(`[data-fr="${i}"]`).forEach(tr=>tr.classList.toggle('off', !$(`#fillBody [data-fp="${i}"]`).checked))); };
  function fillAsk(v, L){ return new Promise(ok=>{ fillDone=ok; fillV=v;
    fillL=L.map(P=>({...P, D:[...P.D].sort((a, b)=>a.d<b.d ? -1 : 1)})).sort((a, b)=>String(show(a.n)).localeCompare(String(show(b.n)), 'ko'));
    $('#fillBody').innerHTML=fillL.map((P, i)=>`<tr class="pp"><td colspan="3"><label class="wk-ck"><input type="checkbox" data-fp="${i}" checked><span>${esc(show(P.n))}</span><small>${P.D.length}칸</small></label></td></tr>`
      + P.D.map(x=>`<tr data-fr="${i}"><td>${esc(md(x.d))}</td><td class="was">기록 없음</td><td class="now">정상 ${esc(x.E.in)} ~ ${esc(x.E.out)}</td></tr>`).join('')).join('');
    fillSumTxt(); openM('#fillModal'); $('#fillYes').focus(); }); }
  $('#fillBody').addEventListener('change', fillSumTxt);
  const fillEnd = y => { const f=fillDone; fillDone=null; closeM('#fillModal'); f && f(y ? fillPick() : null); };
  $('#fillYes').onclick = () => fillEnd(true); $('#fillNo').onclick = () => fillEnd(false);
  $('#fillModal').addEventListener('keydown', e=>{ if(e.key==='Escape'){ e.stopPropagation(); fillEnd(false); } });
  $('#sumFillBtn').onclick = async () => { const v=sumYm||ym, L=fillList(v), cnt=L.reduce((s, x)=>s+x.D.length, 0);
    if(!cnt){ toast('채울 기록 없음 칸이 없습니다'); return; }
    const Lp=await fillAsk(v, L); if(!Lp || !Lp.length) return; L.length=0; L.push(...Lp);
    const b=$('#sumFillBtn'); b.disabled=true; let ok=0;
    try{ for(const P of L){ const at=new Date().toISOString();
        await putRow(opsAttId(P.n, P.D[0].d), '근태', h=>{ h=h||{name:P.n, ym:v, days:{}, log:[]}; h.days=h.days||{};
          P.D.forEach(x=>{ const r={...(h.days[x.d]||{})}; if(r.in || r.none || r.adm) return; r.adm={st:'정상', in:x.E.in, out:x.E.out, why:FILL_WHY, by:me, at, was:'기록 없음'}; h.days[x.d]=r; });
          h.log=[...(h.log||[]), {at, by:me, what:`근태 관리자 ${P.D.length}일 기록 없음 → 정상 (${P.D.map(x=>md(x.d)).join(', ')}) · 사유 ${FILL_WHY}`}].slice(-300); return h; }, `근태 ${P.n} ${v}`);
        ok+=P.D.length; document.dispatchEvent(new CustomEvent('sy-att', {detail:{name:P.n, d:P.D[0].d}})); }
      toast(`${ok}칸을 정상 근무로 채웠습니다`); }
    catch(e){ toast(errMsg(e)); }
    finally{ b.disabled=false; sumPaint(); } };
  //  엑셀 내려받기 (2026-12-17 운영팀 「근무 집계에 있는 내용은 엑셀로 · 형식은 첨부」): 운영팀이 쓰던 엑셀과 같은 모양 —
  //   ① 「종합 요약」 시트 = 날짜(요일 · 일) × 사람 · 칸은 「출근~퇴근」 · 휴 · 연차 · 출장 … · 기록 없음은 - ② 사람마다 시트 = 날짜 · 요일 · 구분 · 출근 · 퇴근 · 상태 · 휴가 구분 · 사유 · 메모
  //   지금 보는 달 · 팀 그대로(화면에 보이는 것과 같은 셈 sumDay) · 엑셀 쓰기는 다른 화면과 같은 SheetJS 를 누를 때 받아 옴
  //  엑셀 내려받기 — 서식은 팀장님이 쓰시던 근무 기록 엑셀 그대로 (2026-12-17 운영팀 「색깔이나 서식을 차용 · 관리자가 익숙한 형태」)
  //   종합 요약: 맑은 고딕 11 · 1행 제목(굵게 12) + 끝 열 「YYMMDD 기준」 · 2행 머리(연 · 월 회색 · 굵게 · 굵은 위아래 선) · 3행 비움 · 요일 · 날짜 열 고정
  //            공휴일 줄의 요일 · 날짜 칸 붉은 바탕 · 바깥 선 굵게 · 맨 아래 「서명」 줄 · A3 가로
  //   사람마다: 1행 제목(굵게 14 · 가운데 · A~H 합침) · 2행 이름(노란 바탕 굵게) + 기준 · 4행 머리(옅은 보라 · 굵게) · 휴가 · 지각 · 결근 · 기록 없음 · 근태 관리자 고침 줄은 노란 바탕
  async function xlsLoad(){ if(window.ExcelJS) return; await new Promise((ok, no)=>{ const s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js'; s.onload=ok; s.onerror=()=>no(new Error('엑셀 도구를 불러오지 못했습니다')); document.head.appendChild(s); }); }
  const xlsCell = x => x.in || x.out ? `${x.in||''}~${x.out||''}` : x.k==='off' ? '휴' : ['miss','plan'].includes(x.k) || !x.st ? '-' : x.st;
  const xlsSt = x => x.k==='plan' ? '' : x.st==='정상' && x.ot && x.ot.st==='승인' ? '초과근무' : x.k==='off' ? '휴무' : x.st;
  const XL={grey:'FFD9D9D9', hol:'FFD99694', head:'FFE4DFEC', yel:'FFFFFF00', white:'FFFFFFFF'};
  //  칸 하나 채우기 — o: b 굵게 · sz 글자 · h 가로 맞춤 · wrap · fill 바탕 · bd {t,l,b,r} 선(thin · medium)
  function xlsPut(c, v, o={}){ if(v!==undefined) c.value=v; c.font={name:'맑은 고딕', size:o.sz||11, bold:!!o.b}; c.alignment={horizontal:o.h||'center', vertical:'middle', wrapText:!!o.wrap};
    if(o.fill) c.fill={type:'pattern', pattern:'solid', fgColor:{argb:o.fill}};
    if(o.bd){ const B={}; [['t', 'top'], ['l', 'left'], ['b', 'bottom'], ['r', 'right']].forEach(([k, n])=>{ if(o.bd[k]) B[n]={style:o.bd[k]}; }); c.border=B; } }
  const xlsMark = x => ['lv','half','late','abs','miss','etc'].includes(x.k) || !!x.lv || !!x.adm;
  async function xlsSave(wb, name){ const buf=await wb.xlsx.writeBuffer(), u=URL.createObjectURL(new Blob([buf], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})), a=document.createElement('a');
    a.href=u; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u), 4000); }
  $('#sumXlsBtn').onclick = async () => { const v=sumYm||ym, S=sumData(v), g=S.groups[0];
    if(!g || !g.rows.length){ toast('내려받을 근무자가 없습니다'); return; }
    const b=$('#sumXlsBtn'); b.disabled=true;
    try{ await xlsLoad(); const wb=new window.ExcelJS.Workbook(), yy=v.slice(2,4), mm=+v.slice(5,7), m2=String(mm).padStart(2,'0'), tn=/팀$/.test(g.name) ? g.name : g.name+'팀', base=today.slice(2).replace(/-/g,'')+' 기준', rows=sumWho ? g.rows.filter(r=>r.n===sumWho) : g.rows;
      const L=rows.length+2, T='thin', M='medium';
      const ws=wb.addWorksheet('종합 요약', {views:[{state:'frozen', xSplit:2, ySplit:3}], pageSetup:{paperSize:8, orientation:'landscape'}});
      ws.columns=[{width:7.25}, {width:7.875}, ...rows.map(()=>({width:14.375}))];
      xlsPut(ws.getCell(1, 1), `${yy}년 ${mm}월 ${tn} 근무 현황`, {b:1, sz:12, h:'left'}); xlsPut(ws.getCell(1, L), base); ws.getRow(1).height=17.25;
      xlsPut(ws.getCell(2, 1), `${yy}년`, {b:1, fill:XL.grey, bd:{t:M, l:M, b:M, r:T}}); xlsPut(ws.getCell(2, 2), `${mm}월`, {b:1, fill:XL.grey, bd:{t:M, l:T, b:M, r:T}});
      rows.forEach((r, j)=>xlsPut(ws.getCell(2, j+3), show(r.n), {b:1, bd:{t:M, l:T, b:M, r:j+3===L ? M : T}})); ws.getRow(2).height=18;
      S.days.forEach((d, i)=>{ const R=i+4, hol=rows.some(r=>r.cells[i] && r.cells[i].hol), f=hol ? XL.hol : XL.white;
        xlsPut(ws.getCell(R, 1), DN[dowOf(d)], {fill:f, bd:{t:T, l:M, b:T, r:T}}); xlsPut(ws.getCell(R, 2), +d.slice(8), {fill:f, bd:{t:T, l:T, b:T, r:T}});
        rows.forEach((r, j)=>xlsPut(ws.getCell(R, j+3), xlsCell(r.cells[i]), {bd:{t:T, l:T, b:T, r:j+3===L ? M : T}})); });
      const SR=S.days.length+4; ws.mergeCells(SR, 1, SR, 2); xlsPut(ws.getCell(SR, 1), '서명', {b:1, bd:{t:M, l:M, b:M, r:T}});
      for(let c=3; c<=L; c++) xlsPut(ws.getCell(SR, c), '', {bd:{t:M, l:T, b:M, r:c===L ? M : T}}); ws.getRow(SR).height=31.5;
      const used=new Set(['종합 요약']);
      rows.forEach(r=>{ let nm=String(show(r.n)).replace(/[\\/?*[\]:]/g, '').slice(0, 31) || '이름'; for(let k=2; used.has(nm); k++) nm=`${nm.slice(0, 28)} ${k}`; used.add(nm);
        const s=wb.addWorksheet(nm, {views:[{state:'frozen', ySplit:4}]});
        s.columns=[{width:12}, {width:6}, {width:16}, {width:8}, {width:8}, {width:16}, {width:12}, {width:34}];
        s.mergeCells(1, 1, 1, 8); xlsPut(s.getCell(1, 1), `[${yy}${m2}] ${tn} 근태 현황`, {b:1, sz:14}); s.getRow(1).height=20.25;
        xlsPut(s.getCell(2, 1), show(r.n), {b:1, fill:XL.yel}); xlsPut(s.getCell(2, 8), base); s.getRow(2).height=20.25;
        ['날짜', '요일', '구분', '출근', '퇴근', '상태', '휴가 구분', '사유 · 메모'].forEach((t, j)=>xlsPut(s.getCell(4, j+1), t, {b:1, fill:XL.head, bd:{t:T, l:T, b:T, r:T}}));
        r.cells.forEach((x, i)=>{ const V=[x.d, DN[dowOf(x.d)], x.hol ? `공휴일 (${x.hol})` : x.sched ? '근무일' : '휴무일', x.in||'', x.out||'', xlsSt(x), x.lv && x.lv!==x.st ? x.lv : x.k==='lv' ? x.st : '', [x.why, ...(x.memo||[])].filter(Boolean).join(' · ')], f=xlsMark(x) ? XL.yel : null;
          V.forEach((val, j)=>xlsPut(s.getCell(i+5, j+1), val, {fill:f, wrap:j===7, bd:{t:T, l:T, b:T, r:T}})); }); });
      await xlsSave(wb, `[${yy}${m2}] ${tn} 근무 집계${sumWho ? ' · '+show(sumWho) : ''}.xlsx`); }
    catch(e){ toast(errMsg(e)); }
    finally{ b.disabled=false; } };
  $('#sumModal').addEventListener('click', e=>{ const t=e.target;
    const tb=t.closest('[data-astab]'); if(tb){ sumTab=tb.dataset.astab; sumPaint(); return; }
    const mv=t.closest('[data-asmv]'); if(mv){ sumYm=opsYmAdd(sumYm||ym, +mv.dataset.asmv); sumSel.clear(); sumPaint(); return; }
    if(t.closest('[data-asback]')){ sumWho=''; sumPaint(); return; }
    const p=t.closest('[data-asp]'); if(p){ sumWho=p.dataset.asp; sumPaint(); return; }
    const c=t.closest('[data-asd]'); if(c && sumOk() && canMan(c.dataset.asn)){ edOpen(c.dataset.asn, c.dataset.asd); return; }
    if(t.closest('#asOtOk')){ otDecide('승인'); return; } if(t.closest('#asOtNo')){ otDecide('반려'); return; }
    const tr=t.closest('tr[data-otk]'); if(tr && !t.closest('input')){ const k=tr.dataset.otk; if(sumSel.has(k)) sumSel.delete(k); else sumSel.add(k); sumPaint(); } });
  $('#sumModal').addEventListener('keydown', e=>{ const c=e.target.closest && e.target.closest('[data-asd]'); if(c && (e.key==='Enter' || e.key===' ')){ e.preventDefault(); c.click(); } });
  $('#sumModal').addEventListener('change', e=>{ const t=e.target;
    if(t.id==='sumTeamSel'){ sumTeam=t.value; sumWho=''; sumPaint(); return; }
    if(t.id==='asOtF'){ sumOtAll=t.value==='all'; sumPaint(); return; }
    if(t.id==='asOtAll'){ otList(sumYm||ym).filter(x=>(sumOtAll || x.ot.st==='신청') && x.ot.st==='신청' && otCan(x.n)).forEach(x=>{ if(t.checked) sumSel.add(otKey(x)); else sumSel.delete(otKey(x)); }); sumPaint(); return; }
    if(t.dataset.otck){ if(t.checked) sumSel.add(t.dataset.otck); else sumSel.delete(t.dataset.otck); sumPaint(); } });
  //  승인 · 반려 — 사람마다 근태 줄 하나씩 · 그사이 신청이 취소 · 처리됐으면 건너뜀 · 과업 · 알림은 만들지 않음
  async function otDecide(st){ const v=sumYm||ym, L=otList(v).filter(x=>sumSel.has(otKey(x)) && x.ot.st==='신청' && otCan(x.n));
    if(!L.length){ toast('승인 · 반려할 신청을 골라 주세요'); return; }
    if(!(await ask(`추가 근무 신청 ${L.length}건을 ${st}할까요?`, st))) return;
    const by={}; L.forEach(x=>{ (by[x.n]=by[x.n]||[]).push(x.d); }); let ok=0;
    $('#asOtOk').disabled=true; $('#asOtNo').disabled=true; setSt('저장 중…');
    try{ for(const n of Object.keys(by)){ const at=new Date().toISOString();
        const nx=await putRow(opsAttId(n, by[n][0]), '근태', h=>{ if(!h || !h.days) return null; let c=0; const done=[];
          by[n].forEach(d=>{ const r=h.days[d]; if(!r || !r.ot || r.ot.st!=='신청') return; r.ot={...r.ot, st, ok:{by:me, at}}; c++; done.push(`${md(d)} ${r.ot.out}`); });
          if(!c) return null; ok+=c; h.log=[...(h.log||[]), {at, by:me, what:`추가 근무 ${st} · ${done.join(', ')}`}].slice(-300); return h; }, `근태 ${n} ${v}`);
        if(nx) document.dispatchEvent(new CustomEvent('sy-att', {detail:{name:n}})); }
      sumSel.clear(); setSt(''); toast(ok ? `${ok}건 ${st}했습니다` : '그사이 바뀌어 처리할 신청이 없습니다'); }
    catch(e){ setSt(''); toast(errMsg(e)); }
    sumPaint(); }
  // ---------- 근태 관리자가 그날 상태를 정함 (「출근으로 안 찍힌 사람은 그렇게 다르게 찍을 수 있게」) ----------
  let edCur=null, edBase='';
  const edWhy = () => { const v=$('#asEdWhyS').value; return v===ADM_ETC ? $('#asEdWhy').value.trim() : v; };
  const edSnap = () => JSON.stringify([$('#asEdSt').value, SY.timeRead($('#asEdIn')), SY.timeRead($('#asEdOut')), edWhy()]);
  const edDirty = () => { const st=$('#asEdSt').value; $('#asEdTm').hidden = !SUM_TM.includes(st); $('#asEdEtcR').hidden = $('#asEdWhyS').value!==ADM_ETC; $('#asEdSave').classList.toggle('dirty', edSnap()!==edBase); };
  function edOpen(n, d){ const v=d.slice(0,7), x=sumDay(n, d, sumCtx(v)), a=x.adm||{}, E=x.E;
    edCur={n, d, x}; $('#asEdTitle').textContent=`${show(n)} · ${md(d)}`;
    //  상태의 첫 줄 = 근태 관리자가 고치지 않았을 때 기록대로의 모습 (2026-12-17 운영팀 「기록대로라고 하지 말고 실제 기록에 어떻게 되어 있는지」)
    const X0=sumCtx(v), r0={...(((X0.A[n]||{})[d])||{})}; delete r0.adm; X0.A={...X0.A, [n]:{...(X0.A[n]||{}), [d]:r0}};
    const raw=sumDay(n, d, X0), rawTxt=`${raw.k==='plan' ? '근무 예정' : raw.k==='miss' ? '기록 없음' : raw.st}${raw.in || raw.out ? ` ${raw.in||'-'} ~ ${raw.out||'-'}` : ''}`;
    const fut=d>today;   // 앞날 = 근무표 · 휴가를 바꿈(근태 기록은 없음) — 지각 · 결근 · 휴일근무 · 기타는 고를 수 없음
    $('#asEdSt').innerHTML=`<option value="">${esc(rawTxt)} (${fut ? '지금' : '기록'})</option>${SUM_ST.filter(s=>!fut || !SUM_PAST.includes(s)).map(s=>`<option value="${esc(s)}"${s===a.st ? ' selected' : ''}>${esc(fut && s==='정상' ? '근무' : s)}</option>`).join('')}`;
    $('#asEdIn').innerHTML=SY.timeSel(a.in||x.in||E.in, {label:'출근', def:E.in});
    $('#asEdOut').innerHTML=SY.timeSel(a.out||x.out||E.out, {label:'퇴근', def:E.out});
    { const w=a.why||'', inL=ADM_WHY.includes(w), sv=!w ? '' : inL ? w : ADM_ETC;
      $('#asEdWhyS').innerHTML=`<option value="">고르세요</option>${[...ADM_WHY, ADM_ETC].map(x=>`<option${x===sv ? ' selected' : ''}>${esc(x)}</option>`).join('')}`; $('#asEdWhy').value = inL ? '' : w; }
    showErr('#asEdErr', ''); $('#asEdModal').querySelectorAll('.wk-asf.bad').forEach(e=>e.classList.remove('bad')); edBase=edSnap(); edDirty(); openM('#asEdModal'); }
  $('#asEdModal').addEventListener('change', ()=>{ edDirty(); $('#asEdModal').querySelectorAll('.wk-asf.bad').forEach(e=>e.classList.remove('bad')); showErr('#asEdErr', ''); }); $('#asEdModal').addEventListener('input', edDirty);
  //  상태(정상 · 지각 · 연차 …) · 사유 「기타」 를 바꿔도 창 윗변 그대로 — 출근 · 퇴근 줄과 직접 적는 사유 줄이 모두 보일 때 기준 (헌법 스물여덟 6 · 2026-12-27 전체 QA)
  SY_TABWIN.bind($('#asEdModal > section'), {keys:()=>[...$('#asEdSt').options].flatMap(o=>[o.value+'|', o.value+'|e']), cur:()=>$('#asEdSt').value+'|'+($('#asEdEtcR').hidden ? '' : 'e'),
    show:k=>{ const [st, e]=k.split('|'); $('#asEdSt').value=st; $('#asEdTm').hidden=!SUM_TM.includes(st); $('#asEdEtcR').hidden=!e; }});
  $('#asEdWhy').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#asEdSave').click(); } });
  //  근무 집계에서 고친 상태 → 근무표(1열 · 2열) · 휴가 · 나의 근무 기록에도 (2026-12-17 운영팀 「근무집계에서 미래에 이 사람이 일하는 걸로 집계를 해도 1열에 반영이 안돼 · 근무집계 · 1열 · 2열 · 나의 기록 모두 연동」)
  //   근무 집계 · 1열 · 2열 · 나의 근무 기록은 모두 같은 자료를 읽음 — 근무표(그 달 팀 근무표의 칸 cells) · 휴가(lv… 줄) · 근태 기록(att… 의 출근 · 근태 관리자 고침 adm)
  //   그래서 여기서 근무표 · 휴가를 바꾸면 네 곳이 함께 바뀜: 근무 · 지각 · 결근 · 기타 · 반차 = 그날 근무표에 넣음(자기 구분 chipHome) · 휴무 = 그날 근무표에서 뺌 · 휴가(연차 · 대체 휴무 · 경조 휴가 · 반차) = 그날 하루 휴가 줄
  //   근무 · 휴무 · 휴일근무로 바꾸면 그날 하루짜리 휴가는 없앰(여러 날 휴가 · 출장은 그대로 — 휴가 창에서) · 앞날의 시각 = 그날 이름표 시각 · 지금 보고 있는 달 · 팀 근무표만(다른 달은 근태 기록만)
  const SUM_LVK = {'대체휴무':'대체 휴무', '경조휴가':'경조 휴가'};
  const defOf = n => { const B=attDef(), P=prefOf(n), T=opsWmTime(WM(), n, teamH); return {in:T.in||P.in||B.in, out:T.out||P.out||B.out}; };   // 그 사람의 설정 시각 (2026-12-29)
  const SUM_ON = ['정상', '지각', '결근', '기타', '오전 반차', '오후 반차'];
  async function sumSync(n, d, st, i, o, why){ if(!st || !W || d.slice(0,7)!==ym) return '';
    const k=SUM_LVK[st]||st, isLv=OPS_LV_KINDS.includes(k) && !['출장', '기타'].includes(k);
    const cur=opsLeaveOn(opsLeaves(items), n, d), one=cur && cur.kind!=='출장' && cur.d1===d && (cur.d2||cur.d1)===d ? cur : null;
    if(isLv){ if(!cur || one){ if(!one || one.kind!==k) await lvPut(n, one, k, d, d, one ? (one.memo||'') : `근무 집계 · ${why}`); } }
    else if(one) await lvPut(n, one, '');
    const on=Object.values((W.cells||{})[d]||{}).flat().some(x=>x && x.s===n), fut=d>today;
    const want = SUM_ON.includes(st) ? true : st==='휴무' ? false : null;   // 하루 휴가 · 휴일근무 = 근무표 그대로
    //  칸에는 근무유형 · 근태 설정 · 기본과 다른 시각만 적음 — 같으면 칸의 시각을 지움 (2026-12-19 · 근무유형을 바꾼 뒤 예전 시각이 칸에 남아 계속 쓰이던 일)
    const tm = h => { if(!fut || !(i || o)) return; const B=attDef(), P=prefOf(n), T=opsWmTime(WM(), n, teamH), F={in:T.in||P.in||B.in, out:T.out||P.out||B.out};
      Object.values((h.cells||{})[d]||{}).flat().filter(y=>y && y.s===n).forEach(x=>{ if(i){ if(i!==F.in) x.in=i; else delete x.in; if(mkIn(x)) delete x.m; } if(o){ if(o!==F.out) x.out=o; else delete x.out; } }); };
    if(want===true && !on){ const home=chipHome(n, d); if(!home) return '저장했습니다 · 기본 구분이 없어 1열 근무표에는 넣지 못했습니다(멤버관리 › 근무 기본)';
      await mchange(h=>{ const r=mvApply(h, {day:d, pos:''}, {day:d, pos:home}, n, false); if(r===false) return false; tm(h); return r; }, `${mvWhat({day:d, pos:'', s:n}, {day:d, pos:home}, false)} (근무 집계)`, why, {mv:mvRec({day:d, pos:''}, {day:d, pos:home}, n)}); }
    else if(want===false && on){ const pos=Object.entries((W.cells||{})[d]||{}).find(([, L])=>(L||[]).some(x=>x && x.s===n))[0];
      await mchange(h=>{ const C=(h.cells||{})[d]||{}; let did=false; Object.keys(C).forEach(p=>{ const L=C[p]||[], n0=L.length; C[p]=L.filter(x=>!(x && x.s===n)); if(C[p].length!==n0) did=true; }); return did; }, `${show(n)} · ${md(d)} ${posName(pos)} → 휴무 (근무 집계)`, why, {mv:mvRec({day:d, pos}, {day:d, pos:''}, n)}); }
    else if(want===true && on && fut && (i || o)) await mchange(h=>{ tm(h); }, `${show(n)} · ${md(d)} 출퇴근 ${i||'기본'} ~ ${o||'기본'} (근무 집계)`, why);
    return ''; }
  $('#asEdSave').onclick = async () => { const C=edCur; if(!C) return; if(edSnap()===edBase){ closeM('#asEdModal'); return; }
    const st=$('#asEdSt').value, tmOn=SUM_TM.includes(st), i=tmOn ? SY.timeRead($('#asEdIn')) : '', o=tmOn ? SY.timeRead($('#asEdOut')) : '', why=edWhy();
    if(st && !why){ const etc=$('#asEdWhyS').value===ADM_ETC; showErr('#asEdErr', etc ? '사유를 적어 주세요.' : '사유를 골라 주세요.'); (etc ? $('#asEdWhy') : $('#asEdWhyS')).focus(); return; }
    if(tmOn && st!=='기타' && (!i || !o)){ showErr('#asEdErr', '출근 · 퇴근 시각을 골라 주세요.'); return; }
    if(i && o && tMin(o)<=tMin(i)){ showErr('#asEdErr', '퇴근은 출근보다 늦어야 합니다.'); return; }
    //  앞날을 「근무」 로 두면서 출근 · 퇴근을 설정(근무유형 → 근태 설정 → 기본)과 다르게 하면 막음 — 반차 등으로 상태를 바꿔야 함 (2026-12-29 운영팀 · 이름표 창 chipSave 와 같은 규칙)
    //   지난날 · 오늘의 「정상」 은 실제 출퇴근 기록이라 막지 않음
    if(C.d>today && st==='정상'){ const F=defOf(C.n), bi=i && i!==F.in, bo=o && o!==F.out;
      if(bi || bo){ $('#asEdSt').closest('.wk-asf').classList.add('bad'); $('#asEdIn').closest('.wk-asf').classList.toggle('bad', !!bi); $('#asEdOut').closest('.wk-asf').classList.toggle('bad', !!bo);
        showErr('#asEdErr', `근무 상태가 「근무」 이면 출근 ${F.in} · 퇴근 ${F.out} 과 같아야 합니다. 반차 등으로 상태를 바꿔 주세요.`); return; } }
    const b=$('#asEdSave'), was=`${C.x.st}${C.x.in || C.x.out ? ` ${C.x.in||'-'}~${C.x.out||'-'}` : ''}`, fut=C.d>today; b.disabled=true; showErr('#asEdErr', '');
    try{ const at=new Date().toISOString();
      if(!fut || C.x.r.adm) await putRow(opsAttId(C.n, C.d), '근태', h=>{ h=h||{name:C.n, ym:C.d.slice(0,7), days:{}, log:[]}; h.days=h.days||{}; const r={...(h.days[C.d]||{})};
        if(st && !fut) r.adm={st, ...(i ? {in:i} : {}), ...(o ? {out:o} : {}), why, by:me, at, was}; else delete r.adm;   // 앞날은 근태 기록에 적지 않음(예전 것은 지움) — 아래 sumSync 가 근무표 · 휴가를 바꿈
        if(Object.keys(r).length) h.days[C.d]=r; else delete h.days[C.d];
        h.log=[...(h.log||[]), {at, by:me, what:`${md(C.d)} 근태 관리자 ${st ? `${st}${i || o ? ` ${i||'-'}~${o||'-'}` : ''}` : '기록대로 되돌림'} (전 ${was})${why ? ` · 사유 ${why}` : ''}`,
          fix:{d:C.d, name:C.n, was:{in:C.x.in||'', out:C.x.out||''}, now:{in:i, out:o}, why: why || '기록대로', kind:'근태 관리자'}}].slice(-300); return h; }, `근태 ${C.n} ${C.d.slice(0,7)}`);
      const note=await sumSync(C.n, C.d, st, i, o, why);
      closeM('#asEdModal'); document.dispatchEvent(new CustomEvent('sy-att', {detail:{name:C.n, d:C.d}})); toast(note || '저장했습니다'); render(); sumPaint(); }
    catch(e){ showErr('#asEdErr', errMsg(e)); }
    finally{ b.disabled=false; } };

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

  // ---------- 나의 근무 기록 (2026-12-17 운영팀 「2열 아래에 나의 출장 · 연차 · 추가근무 신청기록을 종합적으로」 → 같은 날 「나의 근무 기록으로 · 나의 출근 기록도」) ----------
  //  출근 = 보고 있는 달의 오늘까지 내 하루(근무 집계와 같은 sumDay · 쉬는 날은 기록이 있을 때만) · 줄을 누르면 달력이 그날로
  //  2열(#attScroll) 맨 아래 #myReq · 휴대폰은 2열이 없어 이 칸만 달력 아래에 보임(css/work.css)
  //  출장 · 연차(휴가) = 휴가 줄(opsLeaves · 이름 = 나 · 없앤 것 빼고) / 추가 근무 = 모든 달의 내 근태 기록 days[날짜].ot — 새로 저장하는 것 없음 · 최근 것이 위
  //  줄을 누르면(출장 · 연차) 달력이 그날로 감
  let myTab='att';
  const MY_TABS=[['att','출근'], ['trip','출장'], ['lv','연차 · 휴가'], ['ot','추가 근무']];
  function myReqData(){ if(!me) return {att:[], trip:[], lv:[], ot:[]};
    const L=opsLeaves(items).filter(x=>x.name===me).sort((a,b)=>b.d1.localeCompare(a.d1)), ot=[];
    items.forEach(it=>{ if(it.deleted || !/^att\d{6}/.test(String(it.id||''))) return; let h=null; try{ h=JSON.parse(it.history||'null'); }catch(_){}
      if(!h || h.name!==me || !h.days) return; Object.entries(h.days).forEach(([d, r])=>{ if(r && r.ot) ot.push({d, ot:r.ot, E:effOf(me, d)}); }); });
    ot.sort((a,b)=>b.d.localeCompare(a.d));
    const att=sumPerson(ym, me).filter(x=>x.d<=today && x.k!=='plan' && (x.k!=='off' || x.in)).reverse();
    return {att, trip:L.filter(x=>x.kind==='출장'), lv:L.filter(x=>x.kind!=='출장'), ot}; }
  const myWhen = x => { const a=x.d1, b=x.d2||x.d1; return b<today ? ['지남', 'past'] : a>today ? ['예정', 'plan'] : ['오늘', 'now']; };
  //  2026-12-17 운영팀 「당일 근무자와 다른 툴바로」 → 「캘린더를 나의 근무 기록에 바로 · 구분된 리스트를 팝업으로」: 2열 아래 상자 #myPanel = 한 달 캘린더 · 「목록 보기」 = 탭 목록 창 #myListModal
  function myReqPaint(){ const box=$('#myReq'), pn=$('#myPanel'); if(!box) return; if(pn) pn.hidden=!me; if(!me) return; myCalPaint();
    const D=myReqData(), tabs=MY_TABS.map(([k, t])=>`<button type="button" data-mytab="${k}" class="${myTab===k ? 'on' : ''}">${t}${D[k].length && k!=='att' ? `<b>${D[k].length}</b>` : ''}</button>`).join('');
    const none = t => `<p class="wk-none">${t} 신청 기록이 없습니다.</p>`;
    let body='';
    if(myTab==='att') body = D.att.length ? `<ul class="wk-mylist">${D.att.map(x=>`<li data-mygo="${esc(x.d)}" tabindex="0"><span class="d">${esc(md(x.d))}</span><span class="m">${x.in || x.out ? `<b>${esc(x.in||'-')} ~ ${esc(x.out||'-')}</b>` : ''}${x.lv && x.k!=='lv' ? `<small>${esc(x.lv)}</small>` : ''}${x.why ? `<em>${esc(x.why)}</em>` : ''}</span><span class="wk-myst ${['ok','hw','half'].includes(x.k) ? 'ok' : x.k==='late' ? 'q' : x.k==='lv' || x.k==='off' ? 'past' : 'no'}">${esc(x.k==='miss' ? (x.r.none ? '결근' : '기록 없음') : x.st)}</span></li>`).join('')}</ul>` : `<p class="wk-none">${esc(ymLab(ym))} 출근 기록이 없습니다.</p>`;
    else if(myTab==='ot') body = D.ot.length ? `<ul class="wk-mylist">${D.ot.map(x=>{ const st=x.ot.st; return `<li><span class="d">${esc(md(x.d))}</span><span class="m"><b>~ ${esc(x.ot.out)}</b> <small>${esc(durTxt(x.E.out, x.ot.out))}</small>${x.ot.why ? `<em>${esc(x.ot.why)}</em>` : ''}</span><span class="wk-myst ${st==='승인' ? 'ok' : st==='반려' ? 'no' : 'q'}"${x.ot.ok ? ` title="${esc(show(x.ot.ok.by)+' · '+SY.atYmd(x.ot.ok.at))}"` : ''}>${esc(st==='신청' ? '신청 중' : st)}</span></li>`; }).join('')}</ul>` : none('추가 근무');
    else { const L=D[myTab]; body = L.length ? `<ul class="wk-mylist">${L.map(x=>{ const [wt, wc]=myWhen(x), tt=x.kind==='출장' && (x.t1||x.t2) ? ` ${x.t1||''} ~ ${x.t2||''}` : '';
        return `<li data-mygo="${esc(x.d1)}" tabindex="0"><span class="d">${esc(md2(x))}</span><span class="m">${myTab==='lv' ? `<b>${esc(x.kind)}</b>` : ''}${tt ? `<small>${esc(tt.trim())}</small>` : ''}${x.memo ? `<em>${esc(x.memo)}</em>` : ''}</span><span class="wk-myst ${wc}">${wt}</span></li>`; }).join('')}</ul>` : none(myTab==='trip' ? '출장' : '연차 · 휴가'); }
    box.innerHTML = `<div class="wk-astabs wk-mytabs">${tabs}</div>${body}`; }
  //  캘린더 보기 (2026-12-17 운영팀 「나의 근무 기록에도 캘린더 · 캘린더 보기를 누르면 따로 팝업」): 한 달 달력 · 날마다 출근 ~ 퇴근 · 상태(지각 · 휴일근무 · 기록 없음) · 휴가 종류 · 출장 · 추가 근무
  //   셈은 근무 집계와 같은 sumDay · 날짜를 누르면 창을 닫고 근무표가 그날로 · 새로 저장하는 것 없음
  let myCalYm='', myCalAt='';   // 캘린더 달 = 근무표의 달을 따라감 · 상자 안 ‹ › 로 따로 옮길 수 있음
  function myCalPaint(){ if(!me) return; if(myCalAt!==ym){ myCalAt=ym; myCalYm=ym; } const v=myCalYm||ym, X=sumCtx(v), days=monthDays(v), pad=dowOf(days[0]);
    $('#myCalYm').textContent=ymLab(v);
    //  2026-12-17 운영팀 「캘린더는 색깔로만 · 정상출근 · 출장 · 휴가 · 누르면 그날 몇 시 출근 · 퇴근인지 · 잘못되어 있으면 신청 — 출근 버튼을 눌렀을 때 나오는 화면이 팝업으로」 · 「세로폭 짧게 · 스크롤 없게」
    //   칸 = 날짜 숫자 + 바탕색 하나(색 = 아래 이름표) · 추가 근무가 있으면 오른쪽 위 작은 점 · 자세한 것은 말풍선 · 누르면 그날 근태 창(js/att.js syAtt.open — 출근 · 퇴근 고치기 · 추가 근무 신청 · 근무 상태)
    const kOf = (x, trip) => trip ? 'trip' : x.k==='lv' ? 'lv' : x.lv && OPS_LV_HALF.includes(x.lv) ? 'half' : x.k==='miss' || x.k==='abs' ? 'miss' : x.k==='late' ? 'late' : ['ok','hw','etc','half'].includes(x.k) ? 'ok' : x.k==='plan' ? 'plan' : '';
    const cell = d => { const x=sumDay(me, d, X), lvx=opsLeaveOn(X.LV, me, d), trip=!!lvx && lvx.kind==='출장', w=dowOf(d), hol=x.hol, k=kOf(x, trip);
      const tip=`${md(d)} · ${x.k==='lv' ? x.st : x.in || x.out ? `${x.in||'-'} ~ ${x.out||'-'}${x.k==='plan' ? ' (예정)' : ` · ${x.st}`}` : x.k==='miss' ? (x.r.none ? '결근' : '기록 없음') : hol || '휴무'}${trip ? ' · 출장' : ''}${x.lv && x.k!=='lv' ? ` · ${x.lv}` : ''}${x.ot ? ` · 추가 근무 ~${x.ot.out} ${x.ot.st}` : ''}`;
      return `<button type="button" class="wk-mycd${k ? ' c-'+k : ''}${x.ot ? ' ot' : ''}${d===today ? ' now' : ''}${w===0 || hol ? ' sun' : w===6 ? ' sat' : ''}" data-mycgo="${d}" title="${esc(tip)}" aria-label="${esc(tip)}">${+d.slice(8)}</button>`; };
    const LG=[['ok','정상 출근'],['late','지각'],['trip','출장'],['lv','휴가'],['miss','기록 없음'],['plan','근무 예정']];
    $('#myCalBody').innerHTML = `<div class="wk-mycal">${[...DN].map((n, i)=>`<div class="h${i===0 ? ' sun' : i===6 ? ' sat' : ''}">${n}</div>`).join('')}${'<div></div>'.repeat(pad)}${days.map(cell).join('')}</div>`
      + `<div class="wk-mylg">${LG.map(([k, t])=>`<span><i class="c-${k}"></i>${t}</span>`).join('')}<span><i class="dot"></i>추가 근무</span></div>`; }
  $('#myListBtn').onclick = () => { openM('#myListModal'); };
  SY_TABWIN.bind($('#myListModal > section'), {keys:()=>MY_TABS.map(t=>t[0]), cur:()=>myTab, show:k=>{ myTab=k; myReqPaint(); }});   // 탭(출근 · 출장 · 연차 · 추가 근무)을 바꿔도 창 윗변 그대로 (2026-12-22)
  $('#myPanel').addEventListener('click', e=>{ const mv=e.target.closest('[data-mycmv]'); if(mv){ myCalYm=opsYmAdd(myCalYm||ym, +mv.dataset.mycmv); myCalPaint(); return; }
    const g=e.target.closest('[data-mycgo]'); if(g){ if(window.syAtt && syAtt.open) syAtt.open(me, g.dataset.mycgo); else goDay(g.dataset.mycgo); } });
  document.addEventListener('click', e=>{ const t=e.target.closest('[data-mytab]'); if(t){ myTab=t.dataset.mytab; myReqPaint(); return; }
    const g=e.target.closest('#myReq [data-mygo]'); if(g){ closeM('#myListModal'); goDay(g.dataset.mygo); } });
  document.addEventListener('keydown', e=>{ const g=e.target.closest && e.target.closest('#myReq [data-mygo]'); if(g && e.key==='Enter'){ e.preventDefault(); g.click(); } });
