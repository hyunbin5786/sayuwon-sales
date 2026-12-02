// 근무일정표 (2026-12-01 · work.html · 운영 참고 자료) — 한 달 근무표: 달마다 근무 규칙(구분 · 휴무 요일)을 묻고 그대로 채운 뒤 이름표를 끌어 고침 · 확정 뒤 변경은 사유 · 수정 기록 · 머리줄 「알림」
//  저장 (공유 기록 calls · 서버 코드는 그대로): 설정 줄 workcfg · 달마다 한 줄 workYYYYMM — 모양은 js/opslib.js 「근무일정표」 머리말
//  · 달을 처음 열면(또는 「근무 규칙」) 사람마다 구분 · 휴무 요일을 묻는 창 → 그 규칙으로 그 달 칸을 채움 (규칙은 그 달 줄에만 · 다음 달 창은 지난달 규칙을 처음 값으로)
//  · PC: 엑셀 근무표와 같은 달력 표 — 이름표를 끌어 다른 날 · 다른 자리로 옮김 · 맨 아래 「휴무」 줄로 끌면 뺌 · 휴무 줄에서 끌어 오면 넣음 · Alt(또는 Ctrl)를 누른 채 끌면 복사 · 이름표를 누르면 표시 · 빼기 (출근 시각은 쓰지 않음)
//  · 휴대폰(폭 700 아래): 한 달 달력(날마다 내 자리 · 휴무) + 고른 날의 자리별 근무자 · 「고치기」로 넣고 빼기
//  · 「확정」 뒤의 모든 변경은 사유를 골라야 함(사유 목록은 「설정」) · 모든 변경은 수정 기록(log)에 · 지우지 않음
//  · 근무자에 멤버가 아닌 이름을 넣으면 멤버관리에 이름만 만듦(임시 사번 NEW-… · 단체 화면과 같음) → 첫 화면 공통 업무 「사번 입력」
//  · 2열 (2026-12-02): 고른 날의 출퇴근(근태 줄 att… 를 읽음 · 늦음 · 미퇴근 · 미출근) — attPaint · PC 날짜 숫자 = 그날 고르기
//  · 알림: 공통 업무 설정 줄 commondb 의 rules id 'work' {on, owner} (js/commonmgr.js CM_SYS · js/portal.js commonExtra) — 매월 마지막 주 월요일 · 다음 달 근무표를 확정하면 빠짐
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc;
  const me = String((SY.user()||{}).name||'').trim();
  const CFG='workcfg', CFGT='근무일정설정', MT='근무일정', CMID='commondb', CMTYPE='공통업무설정';
  const DOWS=[1,2,3,4,5,6,0], DN='일월화수목금토';
  const HOL={'01-01':'신정','03-01':'삼일절','05-05':'어린이날','06-06':'현충일','08-15':'광복절','10-03':'개천절','10-09':'한글날','12-25':'성탄절'};
  const MOB=matchMedia('(max-width:700px)');
  const today=opsToday();
  const qs=new URLSearchParams(location.search), qym=String(qs.get('open')||qs.get('ym')||'');
  let ym = /^\d{4}-\d{2}$/.test(qym) ? qym : today.slice(0,7);
  let items=[], cfg={}, W=null, memNames=[], selDay='', medit=false, loaded=false, askOpen=!!/^\d{4}-\d{2}$/.test(qym);

  // ---------- 도구 ----------
  const hist = id => { const it=items.find(x=>x.id===id && !x.deleted); try{ return JSON.parse((it && it.history)||'null'); }catch(_){ return null; } };
  const posList = () => opsWorkPos(cfg);
  const mpos = () => (W && Array.isArray(W.pos) && W.pos.length) ? W.pos : posList();   // 그 달의 구분 (달마다 따로 · 2026-12-01 · 예전 달은 설정의 구분)
  const posName = id => (mpos().find(p=>p.id===id) || posList().find(p=>p.id===id) || {}).name || '';
  const reasons = () => (Array.isArray(cfg.reasons) && cfg.reasons.length) ? cfg.reasons : OPS_WORK_REASONS;
  const show = n => opsWorkShow(cfg, n);
  //  근무자 명단 = 멤버 모두에서 「뺀 사람」(설정 cfg.out)을 뺀 것 (2026-12-01 운영팀 「멤버인 사람을 우선 다 등록해 두고 필요 없는 사람을 빼는 방식」) · 새 멤버는 저절로 들어옴 · 순서는 설정에서 정한 것(cfg.staff) 먼저, 나머지는 가나다
  const roster = () => { const out=new Set(cfg.out||[]), L=memNames.filter(n=>!out.has(n)), order=(cfg.staff||[]).map(s=>s.name).filter(n=>L.includes(n));
    return [...order, ...L.filter(n=>!order.includes(n))]; };
  const md = d => `${+d.slice(5,7)}/${+d.slice(8)}(${DN[new Date(d+'T00:00').getDay()]})`;
  const ymLab = v => `${+v.slice(0,4)}년 ${+v.slice(5)}월`;
  const monthDays = v => { const [y,m]=v.split('-').map(Number), n=new Date(y, m, 0).getDate(); return Array.from({length:n}, (_,i)=>`${v}-${String(i+1).padStart(2,'0')}`); };
  const dowOf = d => new Date(d+'T00:00').getDay();
  const toast = m => { const t=$('#toast'); t.textContent=m; t.classList.add('on'); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove('on'), 2400); };
  const setSt = m => { $('#st').textContent=m||''; };
  const errMsg = e => e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||'');
  const showErr = (id, m) => { const p=$(id); p.textContent=m||''; p.hidden=!m; };
  const clone = o => JSON.parse(JSON.stringify(o));
  const cellsOf = d => ((W && W.cells && W.cells[d]) || {});
  const offOf = d => { const C=cellsOf(d), on=new Set(Object.values(C).flat().map(x=>x && x.s)); return ((W && W.staff)||[]).filter(n=>!on.has(n)); };

  // ---------- 받기 · 저장 ----------
  async function load(){
    try{ const j=await SY.list(); items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]); }
    catch(e){ if(!loaded){ $('#body').innerHTML=`<p class="err">${e.code==='bad_key' ? esc(SY.authFail()) : '불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.'}</p>`; } return; }
    loaded=true; cfg=hist(CFG)||{}; W=opsWorkNorm(hist(opsWorkId(ym)), cfg); render(); alBtnText();
    if(askOpen){ askOpen=false; if(!W) ruleOpen(); } }
  //  최신 목록을 받아 그 줄의 수정 기록(JSON)을 fn 으로 바꿔 저장 (fn 이 null/false 를 돌려주면 저장하지 않음)
  async function putRow(id, type, fn, sum){
    const j=await SY.list(); items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]);
    const it=items.find(x=>x.id===id && !x.deleted); let h=null; try{ h=JSON.parse((it && it.history)||'null'); }catch(_){}
    const next=fn(h); if(!next) return null; const now=new Date().toISOString();
    const item={...(it||{}), id, callType:(it && it.callType)||type, saved:(it && it.saved)||now, takenBy:(it && it.takenBy)||me, owner:'', summary:String(sum||'').slice(0,120), history:JSON.stringify(next)};
    delete item.date; delete item.org;
    await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item});
    const i=items.findIndex(x=>x.id===id); if(i>=0) items[i]=item; else items.push(item); return next; }
  async function mchange(fn, what, reason){ setSt('저장 중…');
    try{ const next=await putRow(opsWorkId(ym), MT, h0=>{ if(!h0) return null; const h=opsWorkNorm(h0, cfg); if(fn(h)===false) return null;
        h.log=[...(h.log||[]), {at:new Date().toISOString(), by:me, what, ...(reason ? {reason} : {})}].slice(-300); return h; }, `근무일정표 ${ym} · ${what}`);
      if(next){ W=opsWorkNorm(next, cfg); setSt('저장됨'); setTimeout(()=>setSt(''), 1500); } else setSt('');
      render(); }
    catch(e){ setSt(''); toast(errMsg(e)); load(); } }
  //  확정 뒤에는 사유를 고른 뒤에만
  async function edit(fn, what){ if(W && W.fixed){ const r=await askWhy(what); if(!r) return; return mchange(fn, what, r); } return mchange(fn, what); }

  // ---------- 그리기 ----------
  function render(){
    $('#ymLabel').textContent=ymLab(ym);
    const st=$('#state'), R=cmRuleOf(), own=SY.names(R.owner);
    st.innerHTML = (W ? (W.fixed ? `<span class="wk-tag ok">확정</span><small>${esc(SY.dateDisp(String(W.fixed.at||'').slice(0,10)))} · ${esc(W.fixed.by||'')}</small>` : `<span class="wk-tag">작성 중</span>`) : '')
      + (own.length ? `<small>담당 ${esc(own.join(', '))}</small>` : '');
    $('#fixBtn').hidden = !W || !!W.fixed; $('#ruleBtn').hidden = !W; $('#logBtn').hidden = !W;
    if(!selDay || selDay.slice(0,7)!==ym) selDay = today.slice(0,7)===ym ? today : `${ym}-01`;
    attPaint(); lvPaint(); sumPaint();
    if(!loaded){ $('#body').innerHTML=SY.skel('list', 6, {label:'근무표를 불러오는 중'}); return; }
    if(!W){ $('#body').innerHTML=`<div class="wk-empty"><p class="hint">${esc(ymLab(ym))} 근무표가 없습니다.</p><button type="button" class="btn primary" id="makeBtn">근무표 만들기</button></div>`; return; }
    $('#body').innerHTML = MOB.matches ? mobHTML() : gridHTML(); }

  // ---------- 2열: 고른 날의 출퇴근 기록 + 이달 근무 (2026-12-02 운영팀 「캘린더 1열 · 2열에 매일 출근기록 · 퇴근찍기 가시화 · 각 사람 근무 모습」) ----------
  //  근태 기록 = js/att.js · js/opslib.js opsAttPunch 가 저장하는 calls 줄 att{YYYYMM}{이름 해시} {name, days:{날짜:{in, out}}} — 그 달 줄을 모두 훑어 이름별로
  //  정해진 출근 시각 = 그날 이름표의 표시가 숫자면 그 시각((9) → 9:00) · 아니면 8:00 — 출근이 그보다 늦으면 「늦음」
  //  미퇴근 = 지난 날인데 출근만 있고 퇴근이 없음 · 오늘은 「근무 중」 · 근무인데 기록이 없으면 지난 날 「미출근」
  const attMonth = v => { const pre='att'+v.replace('-',''), M={};
    items.forEach(it=>{ if(it.deleted || !String(it.id||'').startsWith(pre)) return; let h=null; try{ h=JSON.parse(it.history||'null'); }catch(_){}
      if(h && h.name && h.days) M[h.name]={...(M[h.name]||{}), ...h.days}; }); return M; };
  const tMin = t => +String(t).slice(0,2)*60 + +String(t).slice(3,5);
  const startOf = x => { const g=String((x && x.m)||'').trim().match(/^(\d{1,2})(?:\s*[:시]\s*(\d{2}))?/);   // 예전 시각 자료(t)는 쓰지 않음 (2026-12-01 「출근 시각을 쓰지 않음」)
    return g && +g[1]<24 ? `${String(+g[1]).padStart(2,'0')}:${g[2]||'00'}` : '08:00'; };
  const durTxt = (a, b) => { const m=tMin(b)-tMin(a); if(!(m>0)) return ''; const h=Math.floor(m/60), r=m%60; return h ? `${h}시간${r ? ` ${r}분` : ''}` : `${r}분`; };
  const nowT = () => { const o={}; new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Seoul', hour:'2-digit', minute:'2-digit', hour12:false}).formatToParts(new Date()).forEach(p=>{ o[p.type]=p.value; }); return `${String(+o.hour%24).padStart(2,'0')}:${o.minute}`; };
  //  그날 근무자 (구분 순서) · 휴무
  const schedOf = d => { const C=cellsOf(d), seen=new Set(), L=[];
    mpos().forEach(p=>(C[p.id]||[]).forEach(x=>{ if(x && x.s && !seen.has(x.s)){ seen.add(x.s); L.push({n:x.s, pos:p.name, x}); } })); return L; };
  function attRow(o, d, r, lv){ const past=d<today, td=d===today, fut=d>today, ti=r.in||'', to=r.out||'';
    const late = o.st && ti && tMin(ti)>tMin(o.st) ? tMin(ti)-tMin(o.st) : 0;
    const fx = r.fix ? ` class="wk-fx" title="${esc(`고침 · ${r.fix.by||''} · 전 ${r.fix.was||''}${r.fix.why ? ` · 사유 ${r.fix.why}` : ''}`)}"` : '';   // 근태 창에서 고친 시각 = 점선 밑줄 · 올리면 사유 (2026-12-02)
    let inC = !ti && lv ? `<span class="wk-at lv" title="${esc(lv.memo||'')}">${esc(lv.kind)}</span>` : ti ? `<b${fx}>${esc(ti)}</b>${late ? `<span class="wk-at late">+${late}분</span>` : ''}` : (fut || !o.st ? '<span class="wk-none">-</span>' : `<span class="wk-at ${past ? 'bad' : 'wait'}">${td && tMin(nowT())<tMin(o.st) ? '출근 전' : '미출근'}</span>`);
    let outC = to ? `<b${fx}>${esc(to)}</b>` : (ti && past ? `<span class="wk-at bad">미퇴근</span>` : ti && td ? `<span class="wk-at on">근무 중</span>` : '<span class="wk-none">-</span>');
    const can = !!window.syAtt && !fut;
    return `<tr class="${can ? 'wk-atgo' : ''}${o.me ? ' me' : ''}"${can ? ` data-atopen="${esc(o.n)}" title="${esc(o.n)} 근태 고치기"` : ''}><td class="wk-atn"><b>${esc(show(o.n))}</b>${o.st ? '' : `<small>${esc(o.pos)}</small>`}</td><td>${inC}</td><td>${outC}</td><td class="wk-atd">${ti && to ? esc(durTxt(ti, to)) : ''}</td></tr>`; }
  function attPaint(){ const d=selDay; if(!d) return; const D=(W && W.days||{})[d]||{};
    $('#attTitle').innerHTML = `${+d.slice(5,7)}월 ${+d.slice(8)}일 (${DN[dowOf(d)]}) 출퇴근${d===today ? ' <span class="wk-tag ok">오늘</span>' : ''}${D.label ? ` <span class="wk-lab">${esc(D.label)}</span>` : ''}`;
    if(!loaded){ $('#attBody').innerHTML=SY.skel('list', 5, {label:'출퇴근 기록을 불러오는 중'}); return; }
    const A=attMonth(d.slice(0,7)), LV=opsLeaves(items), lvOf=n=>opsLeaveOn(LV, n, d), rec=n=>((A[n]||{})[d])||{}, S=W ? schedOf(d) : [], on=new Set(S.map(o=>o.n)), staff=(W && W.staff)||[];
    const rows=S.map(o=>({...o, st:startOf(o.x, o.n), me:o.n===me}));
    const extra=Object.keys(A).filter(n=>!on.has(n) && (rec(n).in || rec(n).out)).sort((a,b)=>{ const i=staff.indexOf(a), j=staff.indexOf(b); return (i<0?999:i)-(j<0?999:j) || a.localeCompare(b,'ko'); })
      .map(n=>({n, pos: staff.includes(n) ? '휴무' : '근무표에 없음', st:'', me:n===me}));
    const offs=staff.filter(n=>!on.has(n) && !extra.some(o=>o.n===n));
    const past=d<today, fut=d>today, cnt=f=>rows.filter(f).length;
    const nIn=cnt(o=>rec(o.n).in), nOut=cnt(o=>rec(o.n).out), nLate=cnt(o=>rec(o.n).in && tMin(rec(o.n).in)>tMin(o.st)), nNoOut=past ? cnt(o=>rec(o.n).in && !rec(o.n).out) : 0, nNoIn=fut ? 0 : cnt(o=>!lvOf(o.n) && !rec(o.n).in && !rec(o.n).out && (past || tMin(nowT())>=tMin(o.st)));
    const chips = !W ? '' : fut ?`<span class="wk-sc">근무 <b>${rows.length}</b></span>`
      : `<span class="wk-sc">근무 <b>${rows.length}</b></span><span class="wk-sc">출근 <b>${nIn}</b></span><span class="wk-sc">퇴근 <b>${nOut}</b></span>`
        + (nLate ? `<span class="wk-sc late">늦음 <b>${nLate}</b></span>` : '') + (nNoOut ? `<span class="wk-sc bad">미퇴근 <b>${nNoOut}</b></span>` : '') + (nNoIn ? `<span class="wk-sc ${past ? 'bad' : 'wait'}">미출근 <b>${nNoIn}</b></span>` : '');
    const head = `<colgroup><col><col class="wk-c-in"><col class="wk-c-out"><col class="wk-c-dur"></colgroup><thead><tr><th>근무자</th><th>출근</th><th>퇴근</th><th>근무</th></tr></thead>`;
    const body = rows.length || extra.length ? rows.concat(extra).map(o=>attRow(o, d, rec(o.n), lvOf(o.n))).join('') : `<tr><td colspan="4" class="empty">${W ? '이날 근무자가 없습니다.' : '근무표가 없습니다.'}</td></tr>`;
    $('#attBody').innerHTML = `<div class="wk-scs">${chips}</div><table class="wk-att">${head}<tbody>${body}</tbody></table>`
      + (offs.length ? `<p class="wk-offs"><span>휴무</span>${offs.map(n=>`<span class="wk-chip off${n===me?' me':''}">${esc(show(n))}${lvOf(n) ? `<i class="wk-ct lv">${esc(lvOf(n).kind)}</i>` : ''}</span>`).join('')}</p>` : ''); }
  // ---------- 3열: 그 달 근무 집계 + 엑셀 내려받기 (2026-12-02 운영팀 「3개 열 · 3열 = 한달 동안 근무한 것에 대한 집계 · 이 기록을 엑셀로」) ----------
  const hm = m => `${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`;   // 근무 시간 = 시:분
  const durMin = r => r && r.in && r.out && tMin(r.out)>tMin(r.in) ? tMin(r.out)-tMin(r.in) : 0;
  //  그 달 사람마다 하루하루 (근무표 · 근태 기록을 합침) — 집계 · 엑셀이 같이 씀
  function monthRows(v){ const A=attMonth(v), LV=opsLeaves(items), days=monthDays(v), staff=(W && W.staff)||[], names=[...staff, ...Object.keys(A).filter(n=>!staff.includes(n)).sort((a,b)=>a.localeCompare(b,'ko'))], now=tMin(nowT());
    return names.map(n=>({n, days:days.map(d=>{ const S=W ? schedOf(d).find(o=>o.n===n) : null, r=(A[n]||{})[d]||{}, lv=opsLeaveOn(LV, n, d), st=S ? startOf(S.x) : '';
      const past=d<today, td=d===today, late=st && r.in && tMin(r.in)>tMin(st) ? tMin(r.in)-tMin(st) : 0;
      const state = r.in && r.out ? '' : r.in ? (past ? '미퇴근' : td ? '근무 중' : '') : r.out ? '' : lv ? lv.kind : S && (past || (td && now>=tMin(st))) ? '미출근' : '';
      return {d, pos:S ? S.pos : '', st, r, min:durMin(r), late, state, lv}; })})).filter(p=>p.days.some(x=>x.pos || x.r.in || x.r.out || x.lv)); }
  function sumOf(p){ const L=p.days, upto=L.filter(x=>x.d<=today);
    return {sched:upto.filter(x=>x.pos).length, came:L.filter(x=>x.r.in || x.r.out).length, min:L.reduce((s,x)=>s+x.min, 0), late:L.filter(x=>x.late).length, noOut:L.filter(x=>x.state==='미퇴근').length, noIn:L.filter(x=>x.state==='미출근').length, lv:L.reduce((s,x)=>s+(x.lv ? (OPS_LV_HALF.includes(x.lv.kind) ? (x.lv.kind==='반반차' ? .25 : .5) : 1) : 0), 0)}; }
  function sumPaint(){ const v=ym; $('#sumTitle').textContent=`${+v.slice(5)}월 근무 집계`;
    if(!loaded){ $('#sumBody').innerHTML=SY.skel('list', 4, {label:'집계를 불러오는 중'}); return; }
    const P=monthRows(v); $('#sumXl').hidden=!P.length; $('#fixListBtn').hidden=!isAdm();
    if(!P.length){ $('#sumBody').innerHTML='<p class="wk-none wk-sume">이 달 근무 기록이 없습니다.</p>'; return; }
    const S=P.map(p=>({n:p.n, ...sumOf(p)})), T=S.reduce((a,s)=>{ ['sched','came','min','late','noOut','noIn'].forEach(k=>{ a[k]=(a[k]||0)+s[k]; }); return a; }, {});
    const num = (v, c) => v ? `<b${c ? ` class="${c}"` : ''}>${v}</b>` : '<span class="wk-none">-</span>';
    const row = (s, tot) => `<tr class="${tot ? 'tot' : ''}${!tot && s.n===me ? ' me' : ''}"><td class="wk-sn">${tot ? '합계' : esc(show(s.n))}</td><td>${s.came}<small>/${s.sched}</small></td><td>${s.min ? hm(s.min) : '-'}</td><td>${num(s.late, 'late')}</td><td>${num(s.noOut, 'bad')}</td><td>${num(s.noIn, 'bad')}</td></tr>`;
    $('#sumBody').innerHTML = `<table class="wk-sum"><colgroup><col><col class="c1"><col class="c2"><col class="c3"><col class="c3"><col class="c3"></colgroup>`
      + `<thead><tr><th>근무자</th><th title="출근한 날 / 오늘까지 근무표의 근무일">출근</th><th title="출근부터 퇴근까지 · 시:분">근무 시간</th><th>늦음</th><th>미퇴근</th><th>미출근</th></tr></thead>`
      + `<tbody>${S.map(s=>row(s)).join('')}</tbody><tfoot>${row(T, 1)}</tfoot></table>`; }
  //  엑셀 = 「집계」 · 「일별 기록」 두 장
  async function sumXl(){ const b=$('#sumXl'); b.disabled=true;
    try{ await loadX(); const v=ym, P=monthRows(v), S=P.map(p=>({n:p.n, ...sumOf(p)}));
      const a1=[['근무자', '출근한 날', '오늘까지 근무일', '근무 시간(시:분)', '근무 시간(분)', '늦음', '미퇴근', '미출근', '휴가(일)'], ...S.map(s=>[show(s.n), s.came, s.sched, hm(s.min), s.min, s.late, s.noOut, s.noIn, s.lv])];
      const a2=[['날짜', '요일', '근무자', '구분', '출근', '퇴근', '근무 시간(시:분)', '늦음(분)', '상태', '처음 접속', '고침 사유']];
      monthDays(v).forEach(d=>P.forEach(p=>{ const x=p.days.find(y=>y.d===d); if(!x || !((x.pos && d<=today) || x.r.in || x.r.out || x.lv)) return;   // 앞날의 근무 예정은 빼고 오늘까지 · 기록이 있는 날
        a2.push([d, DN[dowOf(d)], show(p.n), x.pos || '근무표에 없음', x.r.in||'', x.r.out||'', x.min ? hm(x.min) : '', x.late||'', x.state, x.r.login||'', (x.r.fix && x.r.fix.why)||'']); }));
      const wb=XLSX.utils.book_new(), w1=XLSX.utils.aoa_to_sheet(a1), w2=XLSX.utils.aoa_to_sheet(a2);
      w1['!cols']=[12,10,14,16,14,8,8,8,9].map(wch=>({wch})); w2['!cols']=[12,6,12,12,8,8,16,9,9,10,24].map(wch=>({wch}));
      XLSX.utils.book_append_sheet(wb, w1, '집계'); XLSX.utils.book_append_sheet(wb, w2, '일별 기록');
      XLSX.writeFile(wb, `근태_${v}.xlsx`); }
    catch(e){ toast('엑셀을 만들지 못했습니다'); } finally{ b.disabled=false; } }
  $('#sumXl').onclick = sumXl;

  // ---------- 휴가 신청 (2026-12-02 밤 운영팀 「개인이 미리 연차나 반차 신청한 게 뜨게 · 모두에게 공유 · 캘린더에도」) ----------
  //  신청 하나 = calls 한 줄 lv{…} (통화 구분 「휴가」 · js/opslib.js opsLeaves) · 취소 = cancel 에 적음(줄은 남음) · 취소는 본인 · 신청한 사람 · 근태 관리자
  const LVT='휴가', md2 = x => x.d2 && x.d2!==x.d1 ? `${md(x.d1)} ~ ${md(x.d2)}` : md(x.d1);
  function lvPaint(){ const v=ym; $('#lvTitle').textContent=`${+v.slice(5)}월 휴가`;
    if(!loaded){ $('#lvBody').innerHTML=''; return; }
    const L=opsLeaves(items).filter(x=>x.d1.slice(0,7)<=v && x.d2.slice(0,7)>=v), A=attAdm();
    $('#lvBody').innerHTML = L.length ? `<ul class="wk-lvl">${L.map(x=>{ const can = x.name===me || x.by===me || (A.length && A.includes(me));
        return `<li class="${x.name===me ? 'me' : ''}${x.d2<today ? ' past' : ''}"><span class="wk-lvdt">${esc(md2(x))}</span><b>${esc(show(x.name))}</b><span class="wk-at lv">${esc(x.kind)}</span>${x.memo ? `<small>${esc(x.memo)}</small>` : ''}`
          + (can ? `<button type="button" class="btn sm" data-lvcx="${esc(x.id)}">취소</button>` : '') + `</li>`; }).join('')}</ul>`
      : '<p class="wk-none wk-sume">신청한 휴가가 없습니다.</p>'; }
  let lvBase='';
  const lvSnap = () => JSON.stringify(['#lvWho', '#lvKind', '#lvD1', '#lvD2', '#lvMemo'].map(s=>$(s).value));
  const lvHalf = () => OPS_LV_HALF.includes($('#lvKind').value);
  const lvSync = () => { $('#lvD2L').hidden=lvHalf(); };
  $('#lvAddBtn').onclick = async () => { await memP; const staff=(W && W.staff)||roster(), names=[...new Set([...(staff.includes(me) ? [] : [me]), ...staff, ...memNames])].filter(Boolean);
    $('#lvWho').innerHTML=names.map(n=>`<option value="${esc(n)}"${n===me ? ' selected' : ''}>${esc(show(n))}</option>`).join('');
    $('#lvKind').innerHTML=OPS_LV_KINDS.map(k=>`<option>${esc(k)}</option>`).join('');
    const d0 = selDay && selDay>=today ? selDay : today;
    $('#lvD1').value=d0; $('#lvD2').value=''; $('#lvMemo').value=''; [ '#lvD1', '#lvD2' ].forEach(s=>$(s).dispatchEvent(new Event('change')));
    lvSync(); showErr('#lvErr', ''); lvBase=lvSnap(); $('#lvSave').classList.remove('dirty'); openM('#lvModal'); };
  $('#lvModal').addEventListener('change', ()=>{ lvSync(); $('#lvSave').classList.toggle('dirty', lvSnap()!==lvBase); });
  $('#lvModal').addEventListener('input', ()=>{ $('#lvSave').classList.toggle('dirty', lvSnap()!==lvBase); });
  $('#lvSave').onclick = async () => { const name=$('#lvWho').value, kind=$('#lvKind').value, d1=$('#lvD1').value, d2v=lvHalf() ? '' : $('#lvD2').value, memo=$('#lvMemo').value.trim();
    if(!name || !kind){ showErr('#lvErr', '근무자와 종류를 골라 주세요.'); return; }
    if(!d1){ showErr('#lvErr', '날짜를 넣어 주세요.'); return; }
    if(d2v && d2v<d1){ showErr('#lvErr', '끝 날짜가 시작 날짜보다 앞입니다.'); return; }
    const d2=d2v||d1, same=opsLeaves(items).find(x=>x.name===name && x.d1<=d2 && d1<=x.d2);
    if(same && !(await ask(`${show(name)} 님은 ${md2(same)} 에 이미 「${same.kind}」 신청이 있습니다. 그래도 신청할까요?`, '신청'))) return;
    const b=$('#lvSave'); b.disabled=true; showErr('#lvErr', '');
    try{ const at=new Date().toISOString(), id='lv'+opsId();
      await putRow(id, LVT, ()=>({name, kind, d1, d2, memo, at, by:me, cancel:null, log:[{at, by:me, what:`신청 ${kind} ${md2({d1, d2})}${memo ? ` · ${memo}` : ''}`}]}), `휴가 ${name} ${kind} ${d1}`);
      closeM('#lvModal'); render(); toast('신청했습니다'); }
    catch(e){ showErr('#lvErr', errMsg(e)); } finally{ b.disabled=false; } };
  document.addEventListener('click', async e=>{ const c=e.target.closest && e.target.closest('[data-lvcx]'); if(!c) return;
    const x=opsLeaves(items).find(y=>y.id===c.dataset.lvcx); if(!x) return;
    if(!(await ask(`${show(x.name)} · ${md2(x)} · ${x.kind} 신청을 취소합니다.`, '취소하기'))) return;
    try{ const at=new Date().toISOString(); await putRow(x.id, LVT, h=>{ if(!h || h.cancel) return null; return {...h, cancel:{at, by:me}, log:[...(h.log||[]), {at, by:me, what:'취소'}]}; }, `휴가 ${x.name} ${x.kind} ${x.d1} (취소)`);
      render(); toast('취소했습니다'); }
    catch(er){ toast(errMsg(er)); } });

  //  캘린더의 이름표: 지난날 · 오늘은 그날 근태와 연동 (2026-12-02 운영팀 「2열 캘린더 = 그날 근무자랑 근무한 경우 근무한 시간」) — 근무 시간 · 근무 중 · 미퇴근 · 미출근
  let gA={}, gL=[];
  //  2026-12-02 밤 운영팀 「가운데에 미출근은 빼줘」: 캘린더 이름표에는 미출근을 붙이지 않음 (출퇴근 상자 · 집계에는 그대로) · 휴가 신청이 있으면 그 종류(연차 · 오전 반차 …)를 먼저
  const chipAtt = (d, pid, nm) => { const lv=opsLeaveOn(gL, nm, d), lt=lv ? [' lv', `<i class="wk-ct lv">${esc(lv.kind)}</i>`, ` · ${lv.kind}${lv.memo ? ` (${lv.memo})` : ''}`] : null;
    if(!loaded || d>today) return lt || ['', '']; const r=(gA[nm]||{})[d]||{}, m=durMin(r);
    if(m) return ['', `<i class="wk-ct">${hm(m)}</i>`, ` · 근무 ${durTxt(r.in, r.out)} (${r.in} → ${r.out})`];
    if(r.in) return d<today ? [' nos', '<i class="wk-ct bad">미퇴근</i>', ` · 출근 ${r.in} · 퇴근 없음`] : ['', '<i class="wk-ct on">근무 중</i>', ` · 출근 ${r.in}`];
    if(r.out) return ['', '', ` · 퇴근 ${r.out}`];
    return lt || ['', '']; };
  //  2026-12-02 밤 운영팀 「사람 이름을 누르면 팝업이 뜨는데 그 기능은 의미없는 것 같아」: 이름표를 눌러 여는 「표시 · 빼기」 창을 없앰 (옮기기 · 휴무로 빼기는 끌어 놓기로)
  const chip = (d, pid, x) => { const nm=x.s, mine=me && nm===me, [ac, at, tt]=chipAtt(d, pid, nm);
    return `<span class="wk-chip${mine?' me':''}${pid?'':' off'}${ac}" draggable="true" data-day="${d}" data-pos="${esc(pid)}" data-s="${esc(nm)}" title="${esc(nm)}${esc(tt||'')}">${esc(show(nm))}${x.m?`<small>(${esc(x.m)})</small>`:''}${at}</span>`; };
  //  PC: 주마다 날짜 줄 + 자리 줄 + 휴무 줄 (같은 이름의 자리가 이어지면 이름 칸을 합침 — 봉정 두 줄)
  function gridHTML(){ gA=attMonth(ym); gL=opsLeaves(items); const P=mpos(), days=monthDays(ym), first=new Date(days[0]+'T00:00'), start=new Date(first); start.setDate(start.getDate()-((first.getDay()+6)%7));
    const weeks=[]; for(let d=new Date(start); ; ){ const wk=[]; for(let i=0;i<7;i++){ const s=opsYmd(d); wk.push(s.slice(0,7)===ym ? s : ''); d.setDate(d.getDate()+1); } weeks.push(wk); if(opsYmd(d)>days[days.length-1]) break; }
    const dcls = d => { if(!d) return 'out'; const w=dowOf(d), D=(W.days||{})[d]||{}; return [w===6?'sat':'', (w===0||D.hol)?'sun':'', d===today?'today':'', d===selDay?'sel':''].filter(Boolean).join(' '); };
    const span=[]; P.forEach((p,i)=>{ span[i] = i && P[i-1].name===p.name ? 0 : P.slice(i).findIndex((q,k)=>k && q.name!==p.name); if(span[i]<0) span[i]=P.length-i; });
    return `<div class="wk-gw"><table class="wk-g"><colgroup><col class="wk-c0">${'<col>'.repeat(7)}</colgroup><thead><tr><th>구분</th>${DOWS.map(w=>`<th class="${w===6?'sat':w===0?'sun':''}">${DN[w]}</th>`).join('')}</tr></thead>`
      + weeks.map(wk=>`<tbody><tr class="wk-dr"><th>구분</th>${wk.map(d=>`<td class="${dcls(d)}">${d ? `<button type="button" class="wk-dl" data-sel="${d}" title="이날 출퇴근">${+d.slice(8)}${((W.days||{})[d]||{}).label ? `<span>${esc(W.days[d].label)}</span>` : ''}</button>` : ''}</td>`).join('')}</tr>`
        + P.map((p,i)=>`<tr class="wk-pr">${span[i] ? `<th rowspan="${span[i]}"><button type="button" class="wk-pl" data-posedit="${i}" title="구분 고치기 · 삭제">${esc(p.name)}</button></th>` : ''}${wk.map(d=>d ? `<td class="wk-cell ${dcls(d)}" data-day="${d}" data-pos="${esc(p.id)}">${(cellsOf(d)[p.id]||[]).filter(x=>x && x.s).map(x=>chip(d, p.id, x)).join('')}</td>` : `<td class="out"></td>`).join('')}</tr>`).join('')
        + `<tr class="wk-or"><th>휴무</th>${wk.map(d=>d ? `<td class="wk-cell off ${dcls(d)}" data-day="${d}" data-pos="">${offOf(d).map(n=>chip(d, '', {s:n})).join('')}</td>` : `<td class="out"></td>`).join('')}</tr></tbody>`).join('')
      + `</table></div><div class="wk-gfoot"><button type="button" class="btn sm" id="posAddG">＋ 구분</button></div>`; }
  //  휴대폰: 달력(내 자리 · 휴무) + 고른 날의 자리별 근무자
  function mobHTML(){ gL=opsLeaves(items); const days=monthDays(ym), pad=(dowOf(days[0])+6)%7, inStaff=me && (W.staff||[]).includes(me);
    if(!selDay || selDay.slice(0,7)!==ym) selDay = today.slice(0,7)===ym ? today : days[0];
    const short = n => String(n||'').split(/[\s/]/)[0].slice(0,3);
    const cell = d => { const w=dowOf(d), D=(W.days||{})[d]||{}, C=cellsOf(d);
      const mine=P0().filter(p=>(C[p.id]||[]).some(x=>x && x.s===me)), cnt=new Set(Object.values(C).flat().filter(x=>x && x.s).map(x=>x.s)).size;
      const sub = inStaff ? (mine.length ? `<em>${esc(short(mine[0].name))}</em>` : `<em class="off">휴</em>`) : `<em class="n">${cnt}명</em>`;
      return `<button type="button" class="wk-cd${w===6?' sat':''}${w===0||D.hol?' sun':''}${d===today?' today':''}${d===selDay?' on':''}${inStaff && mine.length?' work':''}" data-sel="${d}"><b>${+d.slice(8)}</b>${sub}${D.label?`<i>${esc(D.label)}</i>`:''}</button>`; };
    const my = inStaff ? days.filter(d=>Object.values(cellsOf(d)).some(L=>(L||[]).some(x=>x && x.s===me))).length : 0;
    const D=(W.days||{})[selDay]||{}, C=cellsOf(selDay);
    const row = p => { const L=(C[p.id]||[]).filter(x=>x && x.s), can=(W.staff||[]).filter(n=>!L.some(x=>x.s===n));
      return `<li><span class="wk-mp">${esc(p.name)}</span><span class="wk-mn">${L.map(x=>`<span class="wk-chip${me && x.s===me?' me':''}">${esc(show(x.s))}${x.m?`<small>(${esc(x.m)})</small>`:''}${lvTag(selDay, x.s)}${medit?`<button type="button" class="wk-cx" data-mdel="${esc(p.id)}" data-s="${esc(x.s)}" aria-label="${esc(show(x.s))} 빼기">×</button>`:''}</span>`).join('')}`
        + (medit && can.length ? `<select class="wk-madd" data-madd="${esc(p.id)}" aria-label="${esc(p.name)}에 넣기"><option value="">＋</option>${can.map(n=>`<option value="${esc(n)}">${esc(show(n))}</option>`).join('')}</select>` : (!L.length ? '<span class="wk-none">-</span>' : '')) + `</span></li>`; };
    const off=offOf(selDay);
    return `<div class="wk-m">`
      + (inStaff ? `<p class="wk-mine">${esc(show(me))} · 근무 ${my}일 · 휴무 ${days.length-my}일</p>` : '')
      + `<div class="wk-mcal">${DOWS.map(w=>`<span class="wk-mh${w===6?' sat':w===0?' sun':''}">${DN[w]}</span>`).join('')}${'<span></span>'.repeat(pad)}${days.map(cell).join('')}</div>`
      + `<div class="wk-mday"><div class="wk-mdh"><b>${+selDay.slice(5,7)}월 ${+selDay.slice(8)}일 (${DN[dowOf(selDay)]})</b>${D.label?`<span class="wk-lab">${esc(D.label)}</span>`:''}`
      + `${medit ? `<button type="button" class="btn sm" data-dayedit="${selDay}">날 이름</button>` : ''}<button type="button" class="btn sm${medit?' primary':''}" id="meditBtn">${medit?'다 고침':'고치기'}</button></div>`
      + `<ul class="wk-ml">${P0().map(row).join('')}<li class="off"><span class="wk-mp">휴무</span><span class="wk-mn">${off.length ? off.map(n=>`<span class="wk-chip off${me && n===me?' me':''}">${esc(show(n))}${lvTag(selDay, n)}</span>`).join('') : '<span class="wk-none">-</span>'}</span></li></ul></div></div>`; }
  const lvTag = (d, n) => { const lv=opsLeaveOn(gL, n, d); return lv ? `<i class="wk-ct lv">${esc(lv.kind)}</i>` : ''; };   // 휴대폰 고른 날 목록의 휴가 (2026-12-02 밤)
  const P0 = () => mpos();

  // ---------- 끌어 놓기 (PC) ----------
  let drag=null;
  document.addEventListener('dragstart', e=>{ const c=e.target.closest && e.target.closest('.wk-g .wk-chip'); if(!c) return;
    drag={day:c.dataset.day, pos:c.dataset.pos, s:c.dataset.s}; try{ e.dataTransfer.setData('text/plain', c.dataset.s); e.dataTransfer.effectAllowed='copyMove'; }catch(_){} c.classList.add('drag'); });
  document.addEventListener('dragend', e=>{ document.querySelectorAll('.wk-chip.drag,.wk-cell.over').forEach(x=>x.classList.remove('drag','over')); drag=null; });
  document.addEventListener('dragover', e=>{ const t=e.target.closest && e.target.closest('.wk-g .wk-cell'); if(!t || !drag) return; e.preventDefault();
    try{ e.dataTransfer.dropEffect = (e.altKey||e.ctrlKey) && drag.pos ? 'copy' : 'move'; }catch(_){}
    document.querySelectorAll('.wk-cell.over').forEach(x=>{ if(x!==t) x.classList.remove('over'); }); t.classList.add('over'); });
  document.addEventListener('dragleave', e=>{ const t=e.target.closest && e.target.closest('.wk-cell'); if(t && !t.contains(e.relatedTarget)) t.classList.remove('over'); });
  document.addEventListener('drop', e=>{ const t=e.target.closest && e.target.closest('.wk-g .wk-cell'); if(!t || !drag) return; e.preventDefault();
    const from={...drag}, to={day:t.dataset.day, pos:t.dataset.pos}, copy=(e.altKey||e.ctrlKey) && !!from.pos; drag=null; t.classList.remove('over');
    moveAsk(from, to, copy); });   // 끌어 놓으면 확인 창 (2026-12-01)
  //  옮기기 · 넣기 · 빼기 하나로: from.pos 가 '' = 휴무에서 꺼냄 · to.pos 가 '' = 휴무로(뺌)
  //  한 사람을 from → to 로 (h = 달 줄 · from.pos '' = 휴무에서 꺼냄 · to.pos '' = 휴무로(뺌) · copy = 원래 자리에 남김) — 바뀌었으면 true
  function mvApply(h, from, to, s, copy){ const C=h.cells=h.cells||{}; let ch={s}, did=false;
    if(from.pos){ const L=(C[from.day]||{})[from.pos]||[], i=L.findIndex(x=>x && x.s===s); if(i<0) return false; ch={...L[i]}; if(!copy){ L.splice(i,1); did=true; } }
    if(to.pos){ C[to.day]=C[to.day]||{}; const L=C[to.day][to.pos]=C[to.day][to.pos]||[]; if(!L.some(x=>x && x.s===s)){ L.push(ch); did=true; } }
    if(to.pos && !(h.staff||[]).includes(s)) h.staff=[...(h.staff||[]), s];
    return did; }
  const spot = (d, p, base) => `${base && d===base ? '' : md(d)+' '}${p ? posName(p) : '휴무'}`;
  const mvWhat = (from, to, copy) => `${show(from.s)} · ${md(from.day)} ${from.pos ? posName(from.pos) : '휴무'} → ${spot(to.day, to.pos, from.day)}${copy ? ' (복사)' : ''}`;
  //  옮겨도 되는지 (안 되면 이유)
  function mvCheck(from, to, copy){ if(from.day===to.day && from.pos===to.pos) return '-'; if(!from.pos && !to.pos) return '-';
    if(to.pos && (cellsOf(to.day)[to.pos]||[]).some(x=>x && x.s===from.s) && !(from.pos && from.day===to.day && !copy)) return `${show(from.s)} 님은 이미 그 자리에 있습니다.`; return ''; }
  //  이름표 창 「빼기」 · 휴대폰 「고치기」의 × · ＋ — 바로 (확정 뒤면 사유)
  function moveChip(from, to, copy){ const bad=mvCheck(from, to, copy); if(bad){ if(bad!=='-') toast(bad); return; }
    edit(h=>mvApply(h, from, to, from.s, copy), mvWhat(from, to, copy)); }

  // ---------- 끌어 놓기 확인 창 (2026-12-01 운영팀 「드래그앤드롭을 하면 팝업 · 맞다고 누르면 사유 · 트레이드와 그냥 배정 옮기기를 나눠서 · 트레이드는 그 사람도 옮김」) ----------
  //  「그냥 옮기기」 = 끈 사람만 · 「맞바꾸기」 = 놓은 칸의 사람(휴무 줄에 놓으면 그날 쉬는 사람) 가운데 고른 사람이 끈 사람의 원래 자리로
  //  사유: 확정 뒤에는 꼭(이 창에서 고름 · 처음 정한 대로 짜는 동안은 묻지 않음) · Alt(Ctrl) 복사는 맞바꾸기 없음
  let mv=null;
  const mvCands = (from, to) => (to.pos ? (cellsOf(to.day)[to.pos]||[]).filter(x=>x && x.s).map(x=>x.s) : offOf(to.day)).filter(s=>s!==from.s);
  function moveAsk(from, to, copy){ const bad=mvCheck(from, to, copy); if(bad){ if(bad!=='-') toast(bad); return; }
    const cands = copy ? [] : mvCands(from, to); mv={from, to, copy, cands};
    $('#mvWhat').textContent=mvWhat(from, to, copy);
    $('#mvKind').innerHTML = `<label class="wk-ck"><input type="radio" name="mvk" value="move" checked><span>그냥 옮기기</span></label>`
      + (cands.length ? `<label class="wk-ck"><input type="radio" name="mvk" value="trade"><span>맞바꾸기</span></label>` : '');
    $('#mvWho').innerHTML = cands.map(s=>`<option value="${esc(s)}">${esc(show(s))}</option>`).join(''); $('#mvWhoL').hidden=true;
    $('#mvWhyBox').hidden=false;   // 사유는 늘 (2026-12-01 저녁 운영팀 「단체예약처럼 드롭다운으로 사유 · 입력창으로 상세 사유 · 드롭다운은 필수」 — 작성 중인 달도)
    $('#mvWhy').innerHTML=`<option value="">고르기</option>`+reasons().map(r=>`<option>${esc(r)}</option>`).join(''); $('#mvEtc').value='';
    mvTrade(); showErr('#mvErr', ''); openM('#mvModal'); }
  //  맞바꿀 사람이 정해지면 그 사람이 어디로 가는지 글로
  function mvTrade(){ if(!mv) return; const tr=($('#mvModal input[name="mvk"]:checked')||{}).value==='trade', b=$('#mvWho').value;
    $('#mvWhoL').hidden=!tr; $('#mvOk').textContent = tr ? '맞바꾸기' : '옮기기';
    $('#mvTr').textContent = tr && b ? `${show(b)} · ${spot(mv.to.day, mv.to.pos)} → ${spot(mv.from.day, mv.from.pos, mv.to.day)}` : ''; }
  $('#mvModal').addEventListener('change', e=>{ if(e.target.name==='mvk' || e.target.id==='mvWho') mvTrade();
    if(e.target.id==='mvWhy'){ showErr('#mvErr', ''); if(isEtc(e.target.value)) $('#mvEtc').focus(); } });
  $('#mvOk').onclick = () => { const M=mv; if(!M) return; const tr=($('#mvModal input[name="mvk"]:checked')||{}).value==='trade', b=$('#mvWho').value;
    if(tr && !b){ showErr('#mvErr', '맞바꿀 사람을 골라 주세요.'); return; }
    let reason='';
    { const r=$('#mvWhy').value, t=$('#mvEtc').value.trim();
      if(!r){ showErr('#mvErr', '사유를 골라 주세요.'); return; }
      if(isEtc(r) && !t){ showErr('#mvErr', '사유를 적어 주세요.'); $('#mvEtc').focus(); return; }
      reason = t ? `${r.replace(/\s*\(.*\)\s*$/,'')}: ${t}` : r; }   // 「사유: 상세」
    mv=null; closeM('#mvModal');
    const back={day:M.to.day, pos:M.to.pos}, home={day:M.from.day, pos:M.from.pos};
    const what = tr ? `맞바꿈 · ${show(M.from.s)} ${md(M.from.day)} ${M.from.pos ? posName(M.from.pos) : '휴무'} ↔ ${show(b)} ${spot(M.to.day, M.to.pos, M.from.day)}` : mvWhat(M.from, M.to, M.copy);
    mchange(h=>{ const a=mvApply(h, M.from, M.to, M.from.s, M.copy); const c=tr ? mvApply(h, {...back, s:b}, home, b, false) : false; return a || c; }, what, reason); };
  $('#mvEtc').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#mvOk').click(); } });
  // ---------- 이름표 창 (표시 · 빼기) ----------
  let chipCur=null, chipBase='';
  const chipSnap = () => JSON.stringify([$('#chipM').value.trim()]);
  const chipDirty = () => $('#chipSave').classList.toggle('dirty', chipSnap()!==chipBase);
  //  이름표 창 = 표시 · 빼기 (2026-12-01 출근 시각 칸을 뺌 — 운영팀 「그것도 빼기」 · 예전에 들어간 시각 자료는 그대로 두고 쓰지 않음)
  function chipOpen(c){ const L=cellsOf(c.dataset.day)[c.dataset.pos]||[], x=L.find(y=>y && y.s===c.dataset.s); if(!x) return;
    chipCur={day:c.dataset.day, pos:c.dataset.pos, s:c.dataset.s};
    $('#chipTitle').textContent=`${show(x.s)} · ${md(chipCur.day)} ${posName(chipCur.pos)}`;
    $('#chipM').value=x.m||''; chipBase=chipSnap(); chipDirty(); openM('#chipModal'); setTimeout(()=>$('#chipM').focus(), 0); }
  $('#chipM').addEventListener('input', chipDirty);
  $('#chipM').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#chipSave').click(); } });
  $('#chipSave').onclick = () => { const c=chipCur; if(!c) return; if(chipSnap()===chipBase){ closeM('#chipModal'); return; } const m=$('#chipM').value.trim(); closeM('#chipModal');
    edit(h=>{ const x=(((h.cells||{})[c.day]||{})[c.pos]||[]).find(y=>y && y.s===c.s); if(!x) return false; if(m) x.m=m; else delete x.m; },
      `${show(c.s)} · ${md(c.day)} ${posName(c.pos)} · 표시 ${m||'없음'}`); };
  $('#chipDel').onclick = () => { const c=chipCur; if(!c) return; closeM('#chipModal'); moveChip(c, {day:c.day, pos:''}, false); };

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
    openM('#whyModal'); setTimeout(()=>$('#whySel').focus(), 0); }); }
  const isEtc = r => /^기타/.test(r);
  $('#whySel').addEventListener('change', ()=>{ showErr('#whyErr', ''); if(isEtc($('#whySel').value)) $('#whyEtc').focus(); });
  $('#whyOk').onclick = () => { const r=$('#whySel').value, t=$('#whyEtc').value.trim();
    if(!r){ showErr('#whyErr', '사유를 골라 주세요.'); return; }
    if(isEtc(r) && !t){ showErr('#whyErr', '사유를 적어 주세요.'); $('#whyEtc').focus(); return; }
    const f=whyDone; whyDone=null; closeM('#whyModal', true); f && f(t ? `${r.replace(/\s*\(.*\)\s*$/,'')}: ${t}` : r); };
  $('#whyEtc').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#whyOk').click(); } });

  // ---------- 근무 규칙 (달 시작 · 다시 채우기 · 2026-12-01 「휴무 규칙」에서 이름을 바꿈 · 사람마다 구분 · 휴무 요일 — 출근 시각은 묻지 않음(기본 8시)) ----------
  let rrows=[], rpos=[];
  //  근무 규칙 = 사람마다 요일별 구분 (2026-12-01 밤 운영팀 「근무장소도 여러 개고 요일별로 다르다」 — 예: 화요일만 치허문 · 월요일만 곡신문): rules[이름] = {by:{요일(0=일 … 6=토): 구분 id 또는 ''(휴무)}, pos(가장 많은 구분), off(휴무 요일)}
  //   예전 규칙 {pos, off}(구분 하나 + 쉬는 요일)도 그대로 읽힘 (byOf) · pos · off 는 예전 화면 · 설정이 읽도록 함께 적어 둠
  const byOf = (r, ok) => { if(r && r.by && typeof r.by==='object') return Object.fromEntries(DOWS.map(w=>{ const v=r.by[w]; return [w, v && ok(v) ? v : '']; }));
    const p = r && r.pos && ok(r.pos) ? r.pos : '', off=(r && r.off)||[]; return Object.fromEntries(DOWS.map(w=>[w, off.includes(w) ? '' : p])); };
  const ruleAll = by => { const s=[...new Set(DOWS.map(w=>by[w]||'').filter(Boolean))]; return s.length===1 ? s[0] : s.length ? '__' : ''; };   // 「모든 요일」 칸의 값 (휴무는 빼고 봄)
  const mainPos = by =>{ const c={}; Object.values(by||{}).forEach(v=>{ if(v) c[v]=(c[v]||0)+1; }); return (Object.entries(c).sort((a,b)=>b[1]-a[1])[0]||[''])[0]; };
  //  새 달은 지난달 것을 그대로 받아옴 (2026-12-01 운영팀 「우선 전달에 있는 것을 그대로」): 지난달의 근무자 · 근무 규칙 · 구분 → 지난달에 없던 새 멤버(뺀 사람 말고)는 뒤에 · 지난달이 없으면 설정
  async function ruleOpen(){ if(!W) await memP; const prev=opsWorkNorm(hist(opsWorkId(opsYmAdd(ym,-1))), cfg), out=new Set(cfg.out||[]);
    const staff = W ? (W.staff||[]) : prev && (prev.staff||[]).length ? [...prev.staff.filter(n=>memNames.includes(n) && !out.has(n)), ...roster().filter(n=>!prev.staff.includes(n))] : roster();
    rpos = W ? mpos() : prev && Array.isArray(prev.pos) && prev.pos.length ? clone(prev.pos) : clone(posList());
    const ok = id => rpos.some(p=>p.id===id);
    rrows = staff.map(n=>{ const base=(cfg.staff||[]).find(s=>s.name===n)||{}, r=(W && (W.rules||{})[n]) || (prev && (prev.rules||{})[n]) || {pos:base.pos||''};
      return {name:n, by:byOf(r, ok)}; });
    $('#ruleTitle').textContent=`${ymLab(ym)} 근무 규칙`;
    $('#ruleSave').textContent = W ? '규칙대로 다시 채우기' : '만들기';
    const keep=$('#ruleKeep'); if(keep) keep.remove();
    if(W) $('#ruleSave').insertAdjacentHTML('beforebegin', `<button type="button" class="btn" id="ruleKeep">규칙만 저장</button>`);
    ruleDraw(); showErr('#ruleErr', ''); $('#ruleAdd').value=''; openM('#ruleModal'); }
  function ruleDraw(){ const P=rpos, opt = (v, first) => `${first}${P.map(p=>`<option value="${esc(p.id)}"${p.id===v?' selected':''}>${esc(p.name)}</option>`).join('')}`;
    $('#ruleTbl').innerHTML = `<thead><tr><th>근무자</th><th>모든 요일</th>${DOWS.map(w=>`<th class="wk-rdh${w===6?' sat':w===0?' sun':''}">${DN[w]}</th>`).join('')}<th></th></tr></thead><tbody>`
      + (rrows.length ? rrows.map((r,i)=>`<tr><td class="wk-rn">${esc(show(r.name))}${show(r.name)!==r.name?`<small>${esc(r.name)}</small>`:''}</td>`
        + (()=>{ const same=ruleAll(r.by);   // 휴무를 빼고 일하는 요일이 모두 한 구분이면 그 구분 · 모두 휴무면 휴무 · 여러 구분에서 일하면 「—」 (2026-12-01 밤)
          return `<td><select class="wk-rall" data-rall="${i}" title="모든 요일을 이 구분으로">${opt(same, `<option value="__"${same==='__'?' selected':''}>—</option><option value=""${same===''?' selected':''}>휴무</option>`)}</select></td>`; })()
        + DOWS.map(w=>`<td><select class="wk-rb${r.by[w] ? '' : ' off'}" data-rb="${i}|${w}" aria-label="${esc(show(r.name))} ${DN[w]}요일">${opt(r.by[w], `<option value=""${r.by[w] ? '' : ' selected'}>휴무</option>`)}</select></td>`).join('')
        + `<td><button type="button" class="wk-x" data-rx="${i}" title="이 달에서 빼기" aria-label="${esc(r.name)} 빼기">×</button></td></tr>`).join('')
        : `<tr><td colspan="10" class="empty">근무자가 없습니다.</td></tr>`) + `</tbody>`; }
  $('#ruleTbl').addEventListener('change', e=>{ const t=e.target, d=t.dataset;
    if(d.rb!=null){ const [i, w]=d.rb.split('|').map(Number); rrows[i].by[w]=t.value; t.classList.toggle('off', !t.value);
      const all=t.closest('tr').querySelector('[data-rall]'); if(all) all.value=ruleAll(rrows[i].by); }   // 「모든 요일」 칸도 맞춤
    //  「모든 요일」에서 구분을 고르면 일하는 요일만 그 구분으로(휴무 요일은 그대로 · 모두 휴무였으면 모든 요일) · 「휴무」를 고르면 모든 요일 휴무
    if(d.rall!=null && t.value!=='__'){ const r=rrows[+d.rall], work=DOWS.filter(w=>r.by[w]); (t.value && work.length ? work : DOWS).forEach(w=>{ r.by[w]=t.value; }); ruleDraw(); } });
  $('#ruleTbl').addEventListener('click', e=>{ const b=e.target.closest('[data-rx]'); if(!b) return; rrows.splice(+b.dataset.rx, 1); ruleDraw(); });
  //  근무자 더하기: 멤버가 아니면 멤버관리에 이름만 만듦 (임시 사번 NEW-… · js/group/05-item-rows.js newMemberAsk 와 같음) → 첫 화면 공통 업무 「사번 입력」
  async function ensureMember(name){ if(memNames.includes(name)) return true;
    const emp='NEW-'+Math.random().toString(36).slice(2,8).toUpperCase(), j=await SY.call({action:'memberAdd', list:[{name, emp}], by:me});
    if(!j || !j.added) return false; memNames=[...new Set([...memNames, name])].sort((a,b)=>a.localeCompare(b,'ko')); paintMemList(); toast(`「${name}」 님을 멤버로 만들었습니다 (사번은 멤버관리에서)`); return true; }
  async function addName(inp, has, errId){ const name=inp.value.trim().replace(/\s+/g,' '); if(!name) return null;
    if(has(name)){ showErr(errId, '이미 있는 근무자입니다.'); return null; }
    try{ if(!(await ensureMember(name))){ showErr(errId, '멤버를 만들지 못했습니다. 다시 눌러 주세요.'); return null; } }
    catch(e){ showErr(errId, errMsg(e)); return null; }
    inp.value=''; showErr(errId, ''); return name; }
  $('#ruleAddBtn').onclick = async () => { const b=$('#ruleAddBtn'); b.disabled=true;
    try{ const n=await addName($('#ruleAdd'), x=>rrows.some(r=>r.name===x), '#ruleErr'); if(n){ const base=(cfg.staff||[]).find(s=>s.name===n)||{}; rrows.push({name:n, by:byOf({pos:base.pos||''}, id=>rpos.some(p=>p.id===id))}); ruleDraw(); } }
    finally{ b.disabled=false; } };
  $('#ruleAdd').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#ruleAddBtn').click(); } });
  const rulesObj = () => Object.fromEntries(rrows.map(r=>[r.name, {by:{...r.by}, pos:mainPos(r.by), off:DOWS.filter(w=>!r.by[w]).sort()}]));
  function fillCells(rules, staff){ const C={};
    monthDays(ym).forEach(d=>{ const w=dowOf(d); staff.forEach(n=>{ const p=byOf(rules[n]||{}, id=>rpos.some(q=>q.id===id))[w]; if(!p) return;   // 요일별 구분 (예전 규칙 pos · off 도 byOf 가 읽음)
      C[d]=C[d]||{}; (C[d][p]=C[d][p]||[]).push({s:n}); }); });
    return C; }
  //  규칙에 적은 구분과 새 근무자는 설정(workcfg)의 근무자에도 (지난달이 없을 때의 처음 값)
  async function cfgStaffSync(){ const L=rrows.map(r=>({name:r.name, pos:mainPos(r.by)}));
    await putRow(CFG, CFGT, h=>{ h=h||{}; const S=Array.isArray(h.staff) ? h.staff.map(s=>({...s})) : []; let n=0;
      L.forEach(r=>{ const s=S.find(x=>x.name===r.name); if(s){ if(s.pos!==r.pos){ s.pos=r.pos; n++; } } else { S.push({name:r.name, show:'', pos:r.pos}); n++; } });
      if(!n) return null; h.staff=S; h.log=[...(h.log||[]), {at:new Date().toISOString(), by:me, what:`근무자 구분 (${ymLab(ym)} 근무 규칙)`}].slice(-200); return h; }, '근무일정표 설정 · 근무자');
    cfg=hist(CFG)||cfg; }
  $('#ruleSave').onclick = async () => { if(!rrows.length){ showErr('#ruleErr', '근무자를 더해 주세요.'); return; }
    const rules=rulesObj(), staff=rrows.map(r=>r.name), b=$('#ruleSave');
    if(W){ if(!(await ask(`${ymLab(ym)} 칸을 모두 비우고 근무 규칙대로 다시 채웁니다.`, '다시 채우기'))) return;
      closeM('#ruleModal'); await edit(h=>{ h.rules=rules; h.staff=staff; if(!(h.pos||[]).length) h.pos=clone(rpos); h.cells=fillCells(rules, staff); }, '근무 규칙대로 다시 채움'); cfgStaffSync().catch(()=>{}); return; }
    b.disabled=true; showErr('#ruleErr', '');
    try{ const now=new Date().toISOString(), [y,m]=ym.split('-'), days={};
      monthDays(ym).forEach(d=>{ const h=HOL[d.slice(5)]; if(h) days[d]={label:h, hol:1}; });
      const next=await putRow(opsWorkId(ym), MT, h=>{ if(h) return null; return {ym, staff, rules, pos:clone(rpos), cells:fillCells(rules, staff), days, made:{at:now, by:me}, fixed:null, log:[{at:now, by:me, what:'근무표 만들기 (근무 규칙대로 채움)'}]}; }, `근무일정표 ${ym} · 만들기`);
      if(!next){ showErr('#ruleErr', '그사이 다른 사람이 이 달 근무표를 만들었습니다.'); load(); return; }
      W=opsWorkNorm(next, cfg); closeM('#ruleModal'); render(); toast(`${ymLab(ym)} 근무표를 만들었습니다.`); cfgStaffSync().catch(()=>{}); }
    catch(e){ showErr('#ruleErr', errMsg(e)); }
    finally{ b.disabled=false; } };
  document.addEventListener('click', async e=>{ if(!e.target.closest('#ruleKeep')) return; const rules=rulesObj(), staff=rrows.map(r=>r.name); closeM('#ruleModal');
    await edit(h=>{ h.rules=rules; h.staff=staff; }, '근무 규칙 · 근무자 저장'); cfgStaffSync().catch(()=>{}); });

  // ---------- 구분 (그 달의 줄 · 2026-12-01 운영팀 「구분은 바뀔 수가 있으니 수정 · 삭제가 가능하도록」) ----------
  //  PC 표의 구분 이름을 누르면 창: 이름 · 위로 · 삭제 / 표 아래 「＋ 구분」. 그 달의 구분(W.pos)만 바뀌고 다음 달은 이것을 그대로 받아감 · 구분은 이름마다 한 줄(2026-12-01 「봉정 1과 2는 나누어지지 않아」 · 같은 이름은 못 만듦)
  //  삭제해도 칸의 이름 자료(cells)는 지우지 않음(안 보일 뿐 · 수정 기록에 남음) · 확정 뒤면 사유
  let pg=null, pgBase='';
  const newPosId = () => 'p'+opsId().slice(-7);
  const posBase = h => clone(h.pos && h.pos.length ? h.pos : posList());
  const grpOf = i => { const P=mpos(); return {i, ids:[P[i].id], name:P[i].name}; };
  const namesIn = ids => Object.values((W && W.cells)||{}).reduce((s, C)=>s+ids.reduce((t, id)=>t+((C||{})[id]||[]).filter(x=>x && x.s).length, 0), 0);
  const pgSnap = () => JSON.stringify([$('#pgName').value.trim()]);
  const pgDirty = () => $('#pgSave').classList.toggle('dirty', pgSnap()!==pgBase);
  function pgOpen(i){ pg = i==null ? null : grpOf(i); $('#pgTitle').textContent = pg ? '구분 고치기' : '구분 추가';
    $('#pgName').value = pg ? pg.name : ''; $('#pgUp').hidden = !pg || pg.i===0; $('#pgDel').hidden = !pg;
    pgBase=pgSnap(); pgDirty(); showErr('#pgErr', ''); openM('#posModal'); setTimeout(()=>$('#pgName').focus(), 0); }
  $('#pgName').addEventListener('input', pgDirty);
  $('#pgName').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#pgSave').click(); } });
  $('#pgSave').onclick = async () => { const name=$('#pgName').value.trim().replace(/\s+/g,' '), G=pg;
    if(!name){ showErr('#pgErr', '이름을 적어 주세요.'); return; }
    if(G && pgSnap()===pgBase){ closeM('#posModal'); return; }
    if(mpos().some(p=>p.name===name && !(G && G.ids.includes(p.id)))){ showErr('#pgErr', '이미 있는 구분입니다.'); return; }
    closeM('#posModal');
    if(!G) return edit(h=>{ h.pos=posBase(h); h.pos.push({id:newPosId(), name}); }, `구분 추가 · ${name}`);
    edit(h=>{ const P=posBase(h), p=P.find(q=>q.id===G.ids[0]); if(!p) return false; p.name=name; h.pos=P; }, `구분 고침 · ${G.name} → ${name}`); };
  $('#pgUp').onclick = () => { const G=pg; if(!G) return; closeM('#posModal');
    edit(h=>{ const P=posBase(h), at=P.findIndex(p=>p.id===G.ids[0]); if(at<=0) return false; let s=at-1; while(s>0 && P[s-1].name===P[at-1].name) s--;
      const grp=P.splice(at, G.ids.length); P.splice(s, 0, ...grp); h.pos=P; }, `구분 위로 · ${G.name}`); };
  $('#pgDel').onclick = async () => { const G=pg; if(!G) return; const c=namesIn(G.ids);
    if(!(await ask(`「${G.name}」 구분${G.ids.length>1 ? `(${G.ids.length}줄)` : ''}을 이 달 표에서 지웁니다.${c ? ` 든 이름 ${c}개도 표에서 빠집니다.` : ''}`, '삭제'))) return;
    closeM('#posModal'); edit(h=>{ const P=posBase(h); if(P.length<=G.ids.length) return false; h.pos=P.filter(p=>!G.ids.includes(p.id)); }, `구분 삭제 · ${G.name}`); };

  // ---------- 엑셀 불러오기 (2026-12-01 운영팀 「엑셀을 그대로 추가하는 기능」 · 지금 쓰는 엑셀 근무표 모양 그대로) ----------
  //  모양: 위쪽 제목 「… 26년 10월 근무표 …」 · 머리줄 구분 | 월 ~ 일 · 주마다 「구분」 줄(날짜 · 「3(개천절)」 = 날 이름 · 「11월 01일」처럼 다른 달은 뺌) 다음에 구분 줄들
  //   A열 = 구분 이름 (합친 칸 · 빈 칸 · 같은 이름이 이어지면 그 구분의 다음 줄 — 봉정 두 줄) · 칸 = 「이름, 이름(8), 이름(출)」 · 「-」 = 없음 · (숫자) = 출근 시각 · 그 밖의 (글자) = 표시
  //  → 미리 보기 창: 엑셀 구분 → 넣을 구분 (같은 이름 · 「산책」이 든 이름은 산책 구분 · 없으면 새 구분) · 엑셀 이름 → 멤버 (같은 이름 · 설정의 표시 이름 · 끝이 같은 멤버 하나(「현빈」 → 「○현빈」 · 표시 이름으로 남김) · 없으면 새 멤버(이름만 · 헌법 아홉))
  //  그 달의 구분 = 엑셀의 순서 · 휴무 규칙은 엑셀에서 짐작(사람마다 가장 많이 들어간 구분 · 출근 시각 · 한 번도 안 들어간 요일) → 다음 달이 그대로 받아감 · 이미 있는 달이면 덮어쓰기를 묻고(확정 뒤면 사유) 수정 기록에
  let xl=null;
  const loadX = () => window.XLSX ? Promise.resolve() : new Promise((ok, no)=>{ const s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload=ok; s.onerror=()=>no(new Error('엑셀 읽기 도구를 불러오지 못했습니다')); document.head.appendChild(s); });
  const normL = s => String(s||'').replace(/\([^)]*\)/g, '').replace(/[\s~]/g, '');
  const cleanL = s => String(s||'').replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  const XDAYS = ['월','화','수','목','금','토','일'];
  //  칸의 이름들: 쉼표 · 줄바꿈 · 「/」(「주연/유빈」 = 두 사람 · 2026-12-01 밤)
  const parseNames = v => String(v||'').split(/[,，、\n/]+/).map(x=>x.trim()).filter(x=>x && !/^[-－–—]+$/.test(x)).map(x=>{
    const ps=[...x.matchAll(/\(([^)]*)\)/g)].map(m=>m[1].trim()).filter(Boolean), s=x.replace(/\([^)]*\)/g, '').trim(), t0=ps.find(p=>/^\d{1,2}(:\d{2})?$/.test(p)), m=ps.filter(p=>p!==t0).join(' ');   // (8) · (9) 같은 출근 시각은 읽지 않음 (2026-12-01 운영팀 「출근시간은 지정할 필요가 없어」)
    return {s, ...(m ? {m} : {})}; }).filter(x=>x.s);
  function parseXl(wb, fname){
    const ws=wb.Sheets[wb.SheetNames[0]], A=XLSX.utils.sheet_to_json(ws, {header:1, raw:false, defval:''}).map(r=>(r||[]).map(v=>String(v==null ? '' : v).trim()));
    const lab=A.map(r=>r[0]||''); (ws['!merges']||[]).forEach(m=>{ if(m.s.c!==0) return; for(let r=m.s.r+1; r<=m.e.r; r++) lab[r]=lab[m.s.r]; });
    let y=0, mo=0; A.slice(0, 6).forEach(r=>r.forEach(c=>{ const m=!y && c.match(/(\d{2,4})\s*년\s*(\d{1,2})\s*월/); if(m){ y=+m[1]; if(y<100) y+=2000; mo=+m[2]; } }));
    const hr=A.findIndex(r=>XDAYS.every(d=>r.includes(d))); if(hr<0) throw new Error('요일 머리줄(월 ~ 일)을 찾지 못했습니다');
    if(!y){ y=+ym.slice(0,4); mo=+ym.slice(5); }
    const cols=XDAYS.map(d=>A[hr].indexOf(d)), tym=`${y}-${String(mo).padStart(2,'0')}`, last=new Date(y, mo, 0).getDate();
    const cells={}, days={}, labels=[], lmap={}, cnt={}, seen=new Set(); let dates=null, maxD=0, pk='', po=0;
    for(let r=hr+1; r<A.length; r++){ const row=A[r], L=lab[r];
      //  날짜 줄 = A열이 「구분」 · 또는 A열이 비고 요일 칸 셋 이상이 날짜(「1」 · 「25 (성탄절)」 · 「1월 1일 (신정)」) — 2026-12-01 밤 공연기획홍보팀 근무표(일요일부터 · 날짜 줄에 「구분」이 없음)
      const isDate = normL(L)==='구분' || (!L && cols.filter(c=>c>=0 && /^\s*(\d{1,2}\s*월\s*\d{1,2}\s*일|\d{1,2}(?!\d))/.test(row[c]||'')).length>=3);
      if(isDate){ pk=''; dates=cols.map(c=>{ const v=row[c]||''; if(!v) return '';
          const mm=v.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/); if(mm && +mm[1]!==mo) return '';
          const m=mm ? [null, mm[2], ''] : v.match(/^(\d{1,2})(?!\d)(.*)$/); if(!m) return '';
          const dn=+m[1]; if(dn<1 || dn>last || (maxD>20 && dn<maxD-15)) return ''; maxD=Math.max(maxD, dn);
          const d=`${tym}-${String(dn).padStart(2,'0')}`, label=String(m[2]||'').replace(/^\s*\((.*)\)\s*$/, '$1').replace(/\)\s*_/g, ') ').replace(/[()]/g, '').replace(/\s+/g, ' ').trim();
          seen.add(d); if(label) days[d]={label, ...(/(절|날|휴일|신정|설날|추석|성탄|연휴)/.test(label) ? {hol:1} : {})}; return d; });
        continue; }
      if(!dates) continue;
      const Lr=L || (pk ? lmap[pk].raw : ''); if(!Lr){ pk=''; continue; }
      const key=normL(Lr), occ=0, k=key+'#0'; pk=k; po=occ;   // 같은 구분이 두 줄이어도(봉정) 한 구분으로 합쳐 읽음 (2026-12-01)
      if(!lmap[k]){ lmap[k]={k, raw:Lr, label:cleanL(Lr)||Lr, occ, n:0}; labels.push(lmap[k]); }
      cols.forEach((c, i)=>{ const d=dates[i]; if(!d || c<0) return; parseNames(row[c]).forEach(x=>{ const C=cells[d]=cells[d]||{}, Lc=C[k]=C[k]||[]; if(Lc.some(z=>z.s===x.s)) return; Lc.push(x); lmap[k].n++; cnt[x.s]=(cnt[x.s]||0)+1; }); }); }
    if(!seen.size) throw new Error('날짜 줄(「구분」 줄의 날짜)을 찾지 못했습니다');
    return {ym:tym, fname, cells, days, labels, dates:seen.size, names:Object.entries(cnt).map(([s, n])=>({s, n}))}; }
  //  넣을 구분 · 멤버의 처음 값
  function xlDefaults(){ const base=mpos(), byNorm=(k, occ)=>base.filter(p=>normL(p.name)===k)[occ];
    xl.labels.forEach(L=>{ const key=normL(L.raw); let p=byNorm(key, L.occ) || byNorm(key, 0);
      if(!p && /산책/.test(key)) p=base.filter(q=>/산책/.test(q.name))[L.occ] || base.find(q=>/산책/.test(q.name));
      L.to = p ? p.id : '__new'; });
    xl.names.forEach(x=>{ const st=(cfg.staff||[]).find(s=>String(s.show||'').trim()===x.s), ends=memNames.filter(n=>n!==x.s && x.s.length>=2 && n.endsWith(x.s));
      x.to = memNames.includes(x.s) ? x.s : st && memNames.includes(st.name) ? st.name : ends.length===1 ? ends[0] : '__new'; x.short = x.to!==x.s && x.to!=='__new'; });
    xl.names.sort((a,b)=>(b.to==='__new')-(a.to==='__new') || a.s.localeCompare(b.s, 'ko')); }
  function xlDraw(){ const base=mpos(), lab=p=>`${esc(p.name)}${base.filter(q=>q.name===p.name).length>1 ? ' '+(base.filter(q=>q.name===p.name).indexOf(p)+1) : ''}`;
    $('#xlTitle').textContent=`엑셀 불러오기 · ${ymLab(xl.ym)}`;
    $('#xlWhat').textContent=`${xl.fname} · 날짜 ${xl.dates}일 · 날 이름 ${Object.keys(xl.days).length}개 · 이름 ${xl.names.reduce((s,x)=>s+x.n, 0)}칸${W ? ' · 이 달 근무표를 덮어씀' : ''}`;
    $('#xlPos').innerHTML=`<thead><tr><th>엑셀 구분</th><th>칸</th><th>넣을 구분</th></tr></thead><tbody>` + xl.labels.map((L,i)=>`<tr><td class="wk-rn">${esc(L.raw)}${L.occ ? ` <small>${L.occ+1}째 줄</small>` : ''}</td><td>${L.n}</td>`
      + `<td><select data-xp="${i}"><option value="__new"${L.to==='__new'?' selected':''}>새 구분 「${esc(L.label)}」</option>${base.map(p=>`<option value="${esc(p.id)}"${p.id===L.to?' selected':''}>${lab(p)}</option>`).join('')}<option value="__skip"${L.to==='__skip'?' selected':''}>넣지 않음</option></select></td></tr>`).join('') + `</tbody>`;
    $('#xlNames').innerHTML=`<thead><tr><th>엑셀 이름</th><th>칸</th><th>멤버</th></tr></thead><tbody>` + xl.names.map((x,i)=>`<tr class="${x.to==='__new'?'wk-new':''}"><td class="wk-rn">${esc(x.s)}</td><td>${x.n}</td>`
      + `<td><select data-xn="${i}"><option value="__new"${x.to==='__new'?' selected':''}>새 멤버 「${esc(x.s)}」 (이름만)</option>${memNames.map(n=>`<option value="${esc(n)}"${n===x.to?' selected':''}>${esc(n)}</option>`).join('')}<option value="__skip"${x.to==='__skip'?' selected':''}>넣지 않음</option></select></td></tr>`).join('') + `</tbody>`; }
  $('#xlModal').addEventListener('change', e=>{ const d=e.target.dataset; if(!xl) return;
    if(d.xp!=null) xl.labels[+d.xp].to=e.target.value;
    if(d.xn!=null){ const x=xl.names[+d.xn]; x.to=e.target.value; x.short=x.to!==x.s && !/^__/.test(x.to); e.target.closest('tr').classList.toggle('wk-new', x.to==='__new'); } });
  $('#xlFile').addEventListener('change', async ()=>{ const f=$('#xlFile').files[0]; if(!f) return; setSt('엑셀을 읽는 중…');
    try{ await loadX(); await memP; const wb=XLSX.read(await f.arrayBuffer(), {type:'array'}); xl=parseXl(wb, f.name); }
    catch(e){ setSt(''); toast('엑셀을 읽지 못했습니다: '+(e.message||e)); return; }
    setSt(''); if(xl.ym!==ym){ ym=xl.ym; W=opsWorkNorm(hist(opsWorkId(ym)), cfg); medit=false; selDay=''; history.replaceState(null, '', location.pathname+'?ym='+ym); render(); }
    xlDefaults(); xlDraw(); showErr('#xlErr', ''); openM('#xlModal'); });
  $('#xlOk').onclick = async () => { const X=xl; if(!X) return; const b=$('#xlOk'); showErr('#xlErr', '');
    if(W && !(await ask(`${ymLab(X.ym)} 근무표를 엑셀 내용으로 바꿉니다. 지금 칸은 모두 엑셀대로 바뀝니다.`, '바꾸기'))) return;
    b.disabled=true;
    try{ for(const x of X.names) if(x.to==='__new'){ if(!(await ensureMember(x.s))) throw new Error(`「${x.s}」 멤버를 만들지 못했습니다`); x.to=x.s; }
      const base=mpos(), pos=[], pid={};
      X.labels.forEach(L=>{ if(L.to==='__skip') return; if(L.to==='__new'){ const p={id:newPosId(), name:L.label}; pos.push(p); pid[L.k]=p.id; return; }
        const p=base.find(q=>q.id===L.to); if(p && !pos.some(q=>q.id===p.id)) pos.push({...p}); pid[L.k]=L.to; });
      const who={}; X.names.forEach(x=>{ if(!/^__/.test(x.to)) who[x.s]=x.to; });
      const cells={}; Object.entries(X.cells).forEach(([d, C])=>Object.entries(C).forEach(([k, L])=>{ const id=pid[k]; if(!id) return; L.forEach(c=>{ const s=who[c.s]; if(!s) return;
        const T=((cells[d]=cells[d]||{})[id]=cells[d][id]||[]); if(!T.some(z=>z.s===s)) T.push({...c, s}); }); }));
      const ord=roster(), staff=[...new Set(Object.values(who))].sort((a,b)=>((ord.indexOf(a)+1)||999)-((ord.indexOf(b)+1)||999) || a.localeCompare(b, 'ko'));
      //  근무 규칙 짐작 (2026-12-01 밤 · 요일별): 요일마다 그 요일 날짜 가운데 절반 이상 일했으면 그 요일에 가장 많이 들어간 구분 · 아니면 휴무
      const nDow={}; monthDays(X.ym).forEach(d=>{ const w=dowOf(d); nDow[w]=(nDow[w]||0)+1; });
      const rules={}; staff.forEach(n=>{ const per={}, cnt={};
        Object.entries(cells).forEach(([d, C])=>{ const w=dowOf(d), here=Object.entries(C).filter(([, L])=>L.some(c=>c.s===n)).map(([id])=>id); if(!here.length) return;
          cnt[w]=(cnt[w]||0)+1; here.forEach(id=>{ (per[w]=per[w]||{})[id]=(per[w][id]||0)+1; }); });
        const by=Object.fromEntries(DOWS.map(w=>[w, (cnt[w]||0)*2>=(nDow[w]||1) ? (Object.entries(per[w]||{}).sort((a,b)=>b[1]-a[1])[0]||[''])[0] : '']));
        rules[n]={by, pos:mainPos(by), off:DOWS.filter(w=>!by[w]).sort()}; });
      const days={}; monthDays(X.ym).forEach(d=>{ const h=HOL[d.slice(5)]; if(h) days[d]={label:h, hol:1}; }); Object.assign(days, X.days);
      const what=`엑셀 불러오기 (${X.fname} · 구분 ${pos.length} · 근무자 ${staff.length})`, now=new Date().toISOString();
      closeM('#xlModal');
      if(W) await edit(h=>{ h.pos=pos; h.staff=staff; h.rules=rules; h.cells=cells; h.days=days; }, what);
      else { const next=await putRow(opsWorkId(X.ym), MT, h=>h ? null : {ym:X.ym, staff, rules, pos, cells, days, made:{at:now, by:me}, fixed:null, log:[{at:now, by:me, what}]}, `근무일정표 ${X.ym} · 엑셀 불러오기`);
        if(!next){ toast('그사이 다른 사람이 이 달 근무표를 만들었습니다. 다시 불러와 주세요.'); load(); return; } W=opsWorkNorm(next, cfg); render(); toast(`${ymLab(X.ym)} 근무표를 엑셀에서 넣었습니다.`); }
      //  끝이 같아 맞춘 멤버(엑셀은 「현빈」 · 멤버는 「○현빈」)는 설정의 표시 이름으로 (표에는 엑셀처럼 짧게) — 이미 적은 표시 이름은 그대로
      const sh=X.names.filter(x=>x.short && who[x.s]).map(x=>({name:who[x.s], show:x.s}));
      if(sh.length) putRow(CFG, CFGT, h=>{ h=h||{}; const S=Array.isArray(h.staff) ? h.staff.map(s=>({...s})) : []; let n=0;
          sh.forEach(x=>{ const s=S.find(z=>z.name===x.name); if(s){ if(!String(s.show||'').trim()){ s.show=x.show; n++; } } else { S.push({name:x.name, show:x.show, pos:'', t:''}); n++; } });
          if(!n) return null; h.staff=S; h.log=[...(h.log||[]), {at:now, by:me, what:`표시 이름 ${n}명 (엑셀 불러오기)`}].slice(-200); return h; }, '근무일정표 설정 · 표시 이름').then(x=>{ if(x){ cfg=x; render(); } }).catch(()=>{}); }
    catch(e){ showErr('#xlErr', e.code ? errMsg(e) : (e.message||String(e))); openM('#xlModal'); }
    finally{ b.disabled=false; } };

  // ---------- 확정 ----------
  $('#fixBtn').onclick = async () => { if(!W || W.fixed) return;
    if(!(await ask(`${ymLab(ym)} 근무표를 확정합니다. 확정한 뒤의 변경은 사유를 골라야 합니다.`, '확정'))) return;
    mchange(h=>{ if(h.fixed) return false; h.fixed={at:new Date().toISOString(), by:me}; }, '확정'); };

  // ---------- 근태 고침 사유 모아 보기 (2026-12-02 운영팀 「수정을 하면 사유를 입력하잖아 · 관리자가 모아서 다 볼 수 있도록」) ----------
  //  근태 줄 att{YYYYMM}… 의 수정 기록(log) 가운데 고친 것 — js/att.js 가 log 에 fix:{d, name, was:{in,out}, now:{in,out}, why, kind} 로 남김 · 그 전 것은 글(what)만
  //  보는 사람 = 설정 「근태 관리자」(cfg.attAdmins · 「A, B」) · 정하지 않았으면 모두
  const attAdm = () => SY.names(cfg.attAdmins||'');
  const isAdm = () => { const A=attAdm(); return !A.length || A.includes(me); };
  const stamp = at => { const t=new Date(at); return isNaN(t) ? String(at||'') : `${opsYmd(t).slice(5).replace('-','/')} ${String(t.getHours()).padStart(2,'0')}:${String(t.getMinutes()).padStart(2,'0')}`; };
  function fixRows(v){ const pre='att'+v.replace('-',''), out=[];
    items.forEach(it=>{ if(it.deleted || !String(it.id||'').startsWith(pre)) return; let h=null; try{ h=JSON.parse(it.history||'null'); }catch(_){} if(!h) return;
      (h.log||[]).forEach(g=>{ if(g.fix){ out.push({at:g.at, by:g.by, ...g.fix, name:g.fix.name||h.name}); return; }
        const m=String(g.what||'').match(/^(\d{1,2})\/(\d{1,2})\S*\s+고침\s*(.*)$/); if(!m) return;   // 예전 것 (2026-12-02 낮까지): 글만
        const why=(m[3].match(/·\s*사유\s+(.+)$/)||[])[1]||''; out.push({at:g.at, by:g.by, d:`${v.slice(0,4)}-${String(m[1]).padStart(2,'0')}-${String(m[2]).padStart(2,'0')}`, name:h.name, txt:m[3].replace(/\s*·\s*사유\s+.+$/, ''), why, kind:why}); }); });
    return out.sort((a,b)=>String(b.at).localeCompare(String(a.at))); }
  const fixWhat = f => { if(f.txt) return f.txt; const w=f.was||{}, n=f.now||{}, L=[];
    if((w.in||'')!==(n.in||'')) L.push(`출근 ${w.in||'-'} → ${n.in||'없음'}`);
    if((w.out||'')!==(n.out||'')) L.push(w.out && !n.out ? `퇴근 ${w.out} → 초기화` : `퇴근 ${w.out||'-'} → ${n.out||'없음'}`);
    return L.join(' · ') || '-'; };
  let fixAll=[];
  function fixDraw(){ const who=$('#fixWho').value, kd=$('#fixKind').value, L=fixAll.filter(f=>(!who || f.name===who) && (!kd || f.kind===kd));
    $('#fixTbl').innerHTML = `<thead><tr><th>날짜</th><th>근무자</th><th>고친 것</th><th>사유</th><th>고친 사람</th><th>고친 때</th></tr></thead><tbody>`
      + (L.length ? L.map(f=>`<tr><td class="wk-nw">${esc(md(f.d))}</td><td class="wk-nw">${esc(show(f.name))}</td><td>${esc(fixWhat(f))}</td><td>${esc(f.why||'')}</td><td class="wk-nw">${esc(f.by||'')}</td><td class="wk-nw">${esc(stamp(f.at))}</td></tr>`).join('')
        : `<tr><td colspan="6" class="empty">고친 기록이 없습니다.</td></tr>`) + `</tbody>`; }
  $('#fixListBtn').onclick = () => { if(!isAdm()) return; fixAll=fixRows(ym); $('#fixTitle').textContent=`${+ym.slice(5)}월 근태 고침 사유`;
    const names=[...new Set(fixAll.map(f=>f.name))], kinds=[...new Set(fixAll.map(f=>f.kind).filter(Boolean))];
    $('#fixWho').innerHTML=`<option value="">근무자 모두</option>${names.map(n=>`<option value="${esc(n)}">${esc(show(n))}</option>`).join('')}`;
    $('#fixKind').innerHTML=`<option value="">사유 모두</option>${kinds.map(k=>`<option value="${esc(k)}">${esc(k)}</option>`).join('')}`;
    fixDraw(); openM('#fixModal'); };
  $('#fixWho').onchange = fixDraw; $('#fixKind').onchange = fixDraw;

  // ---------- 수정 기록 ----------
  $('#logBtn').onclick = () => { const L=((W && W.log)||[]).slice().reverse();
    $('#logTbl').innerHTML = `<thead><tr><th>일시</th><th>누가</th><th>무엇</th><th>사유</th></tr></thead><tbody>`
      + (L.length ? L.map(g=>{ const t=new Date(g.at); return `<tr><td class="wk-nw">${isNaN(t) ? esc(g.at||'') : esc(`${opsYmd(t).slice(5).replace('-','/')} ${String(t.getHours()).padStart(2,'0')}:${String(t.getMinutes()).padStart(2,'0')}`)}</td><td class="wk-nw">${esc(g.by||'')}</td><td>${esc(g.what||'')}</td><td>${esc(g.reason||'')}</td></tr>`; }).join('')
        : `<tr><td colspan="4" class="empty">수정 기록이 없습니다.</td></tr>`) + `</tbody>`;
    openM('#logModal'); };

  // ---------- 설정 (근무자 · 근무 자리 · 변경 사유) ----------
  let cd=null, cfgBase='';
  const cfgSnap = () => JSON.stringify(cd);
  const cfgDirty = () => $('#cfgSave').classList.toggle('dirty', cfgSnap()!==cfgBase);
  async function cfgOpen(){ await memP; const def = n => (cfg.staff||[]).find(s=>s.name===n)||{};
    //  구분 = 지금 보고 있는 달의 구분 (2026-12-02 운영팀 「설정에서 구분을 변경했을 때 캘린더에 바로바로」) · 근무자의 구분은 이름이 같은 그 달 구분으로 맞춤
    const P=clone(W ? mpos() : posList()), toM = id => { if(!id || P.some(p=>p.id===id)) return id||''; const nm=(posList().find(p=>p.id===id)||{}).name; return (P.find(p=>p.name===nm)||{}).id || id; };
    cd={staff:roster().map(n=>({name:n, show:def(n).show||'', pos:toM(def(n).pos), t:String(def(n).t||'')})), out:(cfg.out||[]).filter(n=>memNames.includes(n)), pos:P, reasons:reasons().slice(), adm:attAdm()};
    cfgBase=cfgSnap(); cfgDraw(); showErr('#cfgErr', ''); openM('#cfgModal'); }
  const upBtn = (k, i) => i ? `<button type="button" class="wk-x" data-up="${k}" data-i="${i}" title="위로" aria-label="위로">↑</button>` : `<span class="wk-x"></span>`;
  function cfgDraw(){ const P=cd.pos;
    $('#cfgStaff').innerHTML = `<thead><tr><th>근무자</th><th>표시 이름</th><th>구분</th><th></th></tr></thead><tbody>`
      + (cd.staff.length ? cd.staff.map((s,i)=>`<tr><td class="wk-rn">${esc(s.name)}</td><td><input data-cs="show" data-i="${i}" value="${esc(s.show)}" placeholder="${esc(s.name)}" data-ime="ko" maxlength="12"></td>`
        + `<td><select data-cs="pos" data-i="${i}"><option value="">없음</option>${P.map(p=>`<option value="${esc(p.id)}"${p.id===s.pos?' selected':''}>${esc(p.name)}${P.filter(q=>q.name===p.name).length>1 ? ' '+(P.filter(q=>q.name===p.name).indexOf(p)+1) : ''}</option>`).join('')}</select></td>`
        + `<td class="wk-btns">${upBtn('staff', i)}<button type="button" class="wk-x" data-del="staff" data-i="${i}" title="빼기" aria-label="${esc(s.name)} 빼기">×</button></td></tr>`).join('')
        : `<tr><td colspan="4" class="empty">근무자가 없습니다.</td></tr>`) + `</tbody>`;
    $('#cfgOut').innerHTML = cd.out.length ? `<span class="wk-outl">뺀 사람</span>${cd.out.map((n,i)=>`<button type="button" class="wk-chip off" data-back="${i}" title="다시 근무자로">${esc(n)} ＋</button>`).join('')}` : '';
    $('#cfgPos').innerHTML = P.map((p,i)=>`<li><input data-cp="${i}" value="${esc(p.name)}" data-ime="ko" maxlength="16">${upBtn('pos', i)}<button type="button" class="wk-x" data-del="pos" data-i="${i}" title="빼기" aria-label="${esc(p.name)} 빼기">×</button></li>`).join('');
    $('#cfgWhy').innerHTML = cd.reasons.map((r,i)=>`<li><input data-cw="${i}" value="${esc(r)}" data-ime="ko" maxlength="30">${upBtn('reasons', i)}<button type="button" class="wk-x" data-del="reasons" data-i="${i}" title="빼기" aria-label="${esc(r)} 빼기">×</button></li>`).join('');
    $('#cfgAdm').innerHTML=SY.whoBtn({sel:cd.adm, names:memNames, def:'정하지 않음 (모두)', attrs:'data-attadm="1"', cls:'wk-who'});   // 근태 관리자 = 「고침 사유」를 보는 사람 (2026-12-02)
    cfgDirty(); }
  $('#cfgModal').addEventListener('input', e=>{ const t=e.target, d=t.dataset; if(!cd) return;
    if(d.cs) cd.staff[+d.i][d.cs]=t.value; else if(d.cp!=null) cd.pos[+d.cp].name=t.value; else if(d.cw!=null) cd.reasons[+d.cw]=t.value; else return; cfgDirty(); });
  $('#cfgModal').addEventListener('change', e=>{ const t=e.target, d=t.dataset; if(cd && d.cs){ cd.staff[+d.i][d.cs]=t.value; cfgDirty(); } });
  $('#cfgModal').addEventListener('click', e=>{ const u=e.target.closest('[data-up]'), x=e.target.closest('[data-del]'); if(!cd) return;
    if(u){ const L=cd[u.dataset.up], i=+u.dataset.i; [L[i-1], L[i]]=[L[i], L[i-1]]; cfgDraw(); }
    if(x){ const [g]=cd[x.dataset.del].splice(+x.dataset.i, 1); if(x.dataset.del==='staff' && g && memNames.includes(g.name)) cd.out.push(g.name); cfgDraw(); }   // 멤버를 빼면 「뺀 사람」으로
    const bk=e.target.closest('[data-back]'); if(bk){ const [n]=cd.out.splice(+bk.dataset.back, 1); const s=(cfg.staff||[]).find(x=>x.name===n)||{}; cd.staff.push({name:n, show:s.show||'', pos:s.pos||'', t:String(s.t||'')}); cfgDraw(); } });
  $('#cfgAddBtn').onclick = async () => { const b=$('#cfgAddBtn'); b.disabled=true;
    try{ const n=await addName($('#cfgAdd'), x=>cd.staff.some(s=>s.name===x), '#cfgErr'); if(n){ cd.out=cd.out.filter(x=>x!==n); cd.staff.push({name:n, show:'', pos:'', t:''}); cfgDraw(); } } finally{ b.disabled=false; } };
  $('#cfgAdd').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#cfgAddBtn').click(); } });
  $('#posAddBtn').onclick = () => { const v=$('#posAdd').value.trim(); if(!v) return; if(cd.pos.some(p=>p.name.trim()===v)){ showErr('#cfgErr', '이미 있는 구분입니다.'); return; } showErr('#cfgErr', ''); cd.pos.push({id:'p'+opsId().slice(-6), name:v}); $('#posAdd').value=''; cfgDraw(); };
  $('#posAdd').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#posAddBtn').click(); } });
  $('#whyAddBtn').onclick = () => { const v=$('#whyAdd').value.trim(); if(!v) return; if(!cd.reasons.includes(v)) cd.reasons.push(v); $('#whyAdd').value=''; cfgDraw(); };
  $('#whyAdd').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#whyAddBtn').click(); } });
  $('#cfgSave').onclick = async () => { if(cfgSnap()===cfgBase){ closeM('#cfgModal'); return; }
    const pos=cd.pos.map(p=>({id:p.id, name:p.name.trim()})).filter(p=>p.name), why=[...new Set(cd.reasons.map(r=>r.trim()).filter(Boolean))];
    if(!pos.length){ showErr('#cfgErr', '구분을 하나 이상 두어 주세요.'); return; }
    if(new Set(pos.map(p=>p.name)).size!==pos.length){ showErr('#cfgErr', '같은 이름의 구분이 둘 있습니다.'); return; }
    if(!why.length){ showErr('#cfgErr', '변경 사유를 하나 이상 두어 주세요.'); return; }
    const out=[...new Set(cd.out)], staff=[...cd.staff.map(s=>({name:s.name, show:s.show.trim(), pos:pos.some(p=>p.id===s.pos) ? s.pos : '', t:s.t})), ...(cfg.staff||[]).filter(s=>out.includes(s.name))];   // 뺀 사람의 기본 자리 · 시각은 남겨 둠 (되살릴 때)
    //  그 달 표의 구분도 같게 (이름표 자료 cells 는 지우지 않음 · 구분 창의 삭제와 같음) — 빠지는 구분에 이름이 있으면 먼저 묻고 · 확정한 달이면 사유
    const M0=W ? mpos().map(p=>({id:p.id, name:p.name})) : null, posCh = !!M0 && JSON.stringify(M0)!==JSON.stringify(pos);
    if(posCh){ const gone=M0.filter(p=>!pos.some(q=>q.id===p.id)), c=namesIn(gone.map(p=>p.id));
      if(c && !(await ask(`「${gone.map(p=>p.name).join('」 · 「')}」 구분을 ${ymLab(ym)} 표에서 지웁니다. 든 이름 ${c}개도 표에서 빠집니다.`, '저장'))) return; }
    const b=$('#cfgSave'); b.disabled=true;
    try{ const next=await putRow(CFG, CFGT, h=>{ h=h||{}; return {...h, staff, out, pos, reasons:why, attAdmins:cd.adm.join(', '), log:[...(h.log||[]), {at:new Date().toISOString(), by:me, what:`설정 저장 (근무자 ${staff.length} · 자리 ${pos.length} · 사유 ${why.length})`}].slice(-200)}; }, '근무일정표 설정');
      cfg=next||cfg; closeM('#cfgModal', true); render(); toast('저장했습니다.');
      if(posCh){ const what=[...M0.filter(p=>!pos.some(q=>q.id===p.id)).map(p=>`삭제 ${p.name}`), ...pos.filter(p=>!M0.some(q=>q.id===p.id)).map(p=>`추가 ${p.name}`), ...pos.filter(p=>M0.some(q=>q.id===p.id && q.name!==p.name)).map(p=>`${M0.find(q=>q.id===p.id).name} → ${p.name}`)];
        edit(h=>{ h.pos=clone(pos); }, `구분 (설정) · ${what.join(' · ') || '순서'}`); } }
    catch(e){ showErr('#cfgErr', errMsg(e)); }
    finally{ b.disabled=false; } };

  // ---------- 알림 (공통 업무 설정 줄 commondb · rules id 'work' {on, owner} — js/promo.js 「만료 알림」과 같은 방식) ----------
  let alOwn='', alBase='';
  const cmHistOf = () => hist(CMID)||{};
  const cmRuleOf = () => ((cmHistOf().rules||[]).find(r=>r.id==='work')) || {};
  const alSnap = () => JSON.stringify([$('#alOn').checked, SY.names(alOwn).join(',')]);
  const alDirty = () => $('#alSave').classList.toggle('dirty', alSnap()!==alBase);
  const alPaintOwn = () => { $('#alOwnBox').innerHTML=SY.whoBtn({sel:SY.names(alOwn), names:memNames, def:'없음 (공통 업무)', attrs:'data-alown="1"', cls:'wk-who'}); };
  function alBtnText(){ const R=cmRuleOf(); $('#alBtn').textContent = R.on===false ? '알림 꺼짐' : '알림'; $('#alBtn').title = R.on===false ? '다음 달 근무표 만들기 알림 (꺼짐)' : `다음 달 근무표 만들기 알림 · 매월 마지막 주 월요일${SY.names(R.owner).length ? ' · 담당 '+SY.names(R.owner).join(', ') : ''}`; }
  function alList(){ const on=$('#alOn').checked, done=(cmHistOf().done||{}).work||{}, base=today.slice(0,7);
    const L=on ? [0,1,2].map(k=>{ const m=opsYmAdd(base, k), due=opsWorkLastMon(m), nx=opsYmAdd(m, 1), Wn=hist(opsWorkId(nx)), d=done[nx]; return {due, nx, st: Wn && Wn.fixed ? '확정됨' : d ? (d.to ? '배정' : '끝냄') : due<=today ? '나감' : '예정', to: d && d.to ? d.to : (SY.names(alOwn).join(', ') || '공통 업무')}; }) : [];
    $('#alList').innerHTML = `<thead><tr><th>알림 날짜</th><th>근무표</th><th>받는 곳</th></tr></thead><tbody>`
      + (L.length ? L.map(a=>`<tr><td>${esc(SY.dateDisp(a.due))}</td><td>${esc(ymLab(a.nx))}</td><td>${esc(a.to)}<small>${a.st}</small></td></tr>`).join('') : `<tr><td colspan="3" class="empty">알림이 꺼져 있습니다.</td></tr>`) + `</tbody>`; }
  $('#alBtn').onclick = async () => { const b=$('#alBtn'); b.disabled=true; try{ const j=await SY.list(); items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]); }catch(_){} b.disabled=false;
    const R=cmRuleOf(); $('#alOn').checked=R.on!==false; alOwn=String(R.owner||''); alPaintOwn(); showErr('#alErr', ''); alBase=alSnap(); alDirty(); alList(); openM('#alModal'); };
  $('#alOn').addEventListener('change', ()=>{ alDirty(); alList(); });
  document.addEventListener('sy-who', e=>{ if(e.detail.ds.attadm==null || !cd || $('#cfgModal').hidden) return; cd.adm=e.detail.list.slice(); cfgDraw(); });   // 설정 「근태 관리자」
  document.addEventListener('sy-who', e=>{ if(e.detail.ds.alown==null || $('#alModal').hidden) return; alOwn=e.detail.list.join(', '); alPaintOwn(); alDirty(); alList(); });
  $('#alSave').onclick = async () => { if(alSnap()===alBase){ closeM('#alModal'); return; } const on=$('#alOn').checked, owner=SY.names(alOwn).join(', '), b=$('#alSave'); b.disabled=true;
    try{ const what=`다음 달 근무표 만들기 알림 ${on?'켜짐':'꺼짐'} · 담당 ${owner||'없음'} (근무일정표 화면)`;
      await putRow(CMID, CMTYPE, h=>{ h=h||{}; const rules=(Array.isArray(h.rules)?h.rules:[]).map(r=>({...r})), i=rules.findIndex(r=>r.id==='work'), nr={...(i>=0 ? rules[i] : {id:'work', sys:1}), on, owner};
        if(i>=0) rules[i]=nr; else rules.push(nr); return {...h, rules, log:[...(h.log||[]), {at:new Date().toISOString(), by:me, what}].slice(-200)}; }, `공통 업무 알림 · 다음 달 근무표 만들기 알림 ${on?'켜짐':'꺼짐'}`);
      closeM('#alModal', true); alBtnText(); render(); toast('저장했습니다.'); }
    catch(e){ showErr('#alErr', errMsg(e)); }
    finally{ b.disabled=false; } };

  // ---------- 창 열고 닫기 · 확인 ----------
  function openM(id){ const M=$(id); M.hidden=false; const p=M.querySelector('.panel'); if(p) p.focus(); }
  function closeM(id, force){ const M=$(id); if(M.hidden) return; if(id==='#whyModal' && !force && whyDone){ const f=whyDone; whyDone=null; f(null); } M.hidden=true; }
  let askDone=null;
  function ask(msg, yes){ return new Promise(ok=>{ askDone=ok; $('#askMsg').textContent=msg; $('#askYes').textContent=yes||'확인'; openM('#askModal'); $('#askYes').focus(); }); }
  const askEnd = v => { const f=askDone; askDone=null; $('#askModal').hidden=true; f && f(v); };
  $('#askYes').onclick = () => askEnd(true); $('#askNo').onclick = () => askEnd(false);
  document.querySelectorAll('.pmodal .win-x').forEach(x=>{ x.onclick = () => closeM('#'+x.closest('.pmodal').id); });
  document.addEventListener('keydown', e=>{ if(e.key!=='Escape') return; if(document.querySelector('.whopop:not([hidden])')) return;
    if(!$('#askModal').hidden){ askEnd(false); return; }
    const open=[...document.querySelectorAll('.pmodal')].filter(m=>!m.hidden && m.id!=='askModal').pop(); if(open){ e.preventDefault(); closeM('#'+open.id); } });

  // ---------- 누르기 ----------
  document.addEventListener('click', e=>{ const t=e.target;
    if(t.closest('#makeBtn') || t.closest('#ruleBtn')){ ruleOpen(); return; }
    if(t.closest('#cfgBtn')){ cfgOpen(); return; }
    if(t.closest('#prevM') || t.closest('#nextM')){ ym=opsYmAdd(ym, t.closest('#prevM') ? -1 : 1); W=opsWorkNorm(hist(opsWorkId(ym)), cfg); medit=false; selDay=''; history.replaceState(null, '', location.pathname+'?ym='+ym); render(); load(); return; }
    const pe=t.closest('[data-posedit]'); if(pe){ pgOpen(+pe.dataset.posedit); return; }
    if(t.closest('#posAddG')){ pgOpen(null); return; }
    if(t.closest('#xlBtn')){ $('#xlFile').value=''; $('#xlFile').click(); return; }
    const de=t.closest('[data-dayedit]'); if(de){ dayOpen(de.dataset.dayedit); return; }
    if(t.closest('.wk-g .wk-chip')) return;   // 이름표 누르기 = 아무것도 안 함 (2026-12-02 밤 · 끌어 놓기만)
    const sd=t.closest('[data-sel]'); if(sd){ selDay=sd.dataset.sel; render();
      if(!MOB.matches && !matchMedia('(min-width:1280px)').matches){ const A=$('#attPanel'); if(A.getBoundingClientRect().top>innerHeight*0.6) A.scrollIntoView({behavior:'smooth', block:'start'}); return; }   // 두 열이 안 되는 폭: 아래 2열로
      const D=$('.wk-mday'); if(D && D.getBoundingClientRect().top>innerHeight*0.6) D.scrollIntoView({behavior:'smooth', block:'start'}); return; }
    if(t.closest('#meditBtn')){ medit=!medit; render(); return; }
    const ao=t.closest('[data-atopen]'); if(ao && window.syAtt){ window.syAtt.open(ao.dataset.atopen, selDay); return; }
    const md0=t.closest('[data-mdel]'); if(md0){ moveChip({day:selDay, pos:md0.dataset.mdel, s:md0.dataset.s}, {day:selDay, pos:''}, false); return; } });
  document.addEventListener('change', e=>{ const s=e.target.closest && e.target.closest('[data-madd]'); if(!s || !s.value) return; const n=s.value; s.value='';
    moveChip({day:selDay, pos:'', s:n}, {day:selDay, pos:s.dataset.madd}, false); });
  MOB.addEventListener ? MOB.addEventListener('change', render) : MOB.addListener(render);

  // ---------- 시작 ----------
  const paintMemList = () => { $('#memList').innerHTML=memNames.map(n=>`<option value="${esc(n)}">`).join(''); };
  const memP = SY.call({action:'members'}).then(j=>{ memNames=[...new Set((j.members||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko')); paintMemList(); }).catch(()=>{});
  render(); load();
  //  머리줄(초록 띠) 높이 → --wk-hd: 캘린더 요일 줄 · 2열 상자가 그 바로 아래에 따라붙음 (2026-12-02 · 글자 크기 · 폭이 바뀌어도)
  //  + 캘린더 제목 줄(달 이동 · 단추) 높이 → --wk-th: 요일 줄이 그 아래에 (PC 만 · 휴대폰은 제목 줄이 붙지 않음)
  const hdEl=document.querySelector('body > header'), thEl=$('.wk-panel h2.wk-title'), hdSet=()=>{ const S=document.documentElement.style; S.setProperty('--wk-hd', (hdEl ? hdEl.offsetHeight : 0)+'px'); S.setProperty('--wk-th', (thEl && !MOB.matches ? thEl.offsetHeight : 0)+'px'); };
  hdSet(); if(window.ResizeObserver){ const ro=new ResizeObserver(hdSet); if(hdEl) ro.observe(hdEl); if(thEl) ro.observe(thEl); } addEventListener('resize', hdSet);
  document.addEventListener('sy-att', ()=>load());   // 근태 창에서 찍거나 고치면 2열도 바로
  document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible' && ![...document.querySelectorAll('.pmodal')].some(m=>!m.hidden)) load(); });
  setInterval(()=>{ if(document.visibilityState==='visible' && !drag && ![...document.querySelectorAll('.pmodal')].some(m=>!m.hidden)) load(); }, 60000);
})();
