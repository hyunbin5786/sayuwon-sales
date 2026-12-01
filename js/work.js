// 근무일정표 (2026-12-01 · work.html · 운영 참고 자료) — 한 달 근무표: 달마다 휴무 규칙을 묻고 기본 자리로 채운 뒤 이름표를 끌어 고침 · 확정 뒤 변경은 사유 · 수정 기록 · 머리줄 「알림」
//  저장 (공유 기록 calls · 서버 코드는 그대로): 설정 줄 workcfg · 달마다 한 줄 workYYYYMM — 모양은 js/opslib.js 「근무일정표」 머리말
//  · 달을 처음 열면(또는 「휴무 규칙」) 사람마다 기본 자리 · 출근 시각 · 휴무 요일을 묻는 창 → 그 규칙으로 그 달 칸을 채움 (규칙은 그 달 줄에만 · 다음 달 창은 지난달 규칙을 처음 값으로)
//  · PC: 엑셀 근무표와 같은 달력 표 — 이름표를 끌어 다른 날 · 다른 자리로 옮김 · 맨 아래 「휴무」 줄로 끌면 뺌 · 휴무 줄에서 끌어 오면 넣음 · Alt(또는 Ctrl)를 누른 채 끌면 복사 · 이름표를 누르면 출근 시각 · 표시 · 빼기
//  · 휴대폰(폭 700 아래): 한 달 달력(날마다 내 자리 · 휴무) + 고른 날의 자리별 근무자 · 「고치기」로 넣고 빼기
//  · 「확정」 뒤의 모든 변경은 사유를 골라야 함(사유 목록은 「설정」) · 모든 변경은 수정 기록(log)에 · 지우지 않음
//  · 근무자에 멤버가 아닌 이름을 넣으면 멤버관리에 이름만 만듦(임시 사번 NEW-… · 단체 화면과 같음) → 첫 화면 공통 업무 「사번 입력」
//  · 알림: 공통 업무 설정 줄 commondb 의 rules id 'work' {on, owner} (js/commonmgr.js CM_SYS · js/portal.js commonExtra) — 매월 마지막 주 월요일 · 다음 달 근무표를 확정하면 빠짐
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc;
  const me = String((SY.user()||{}).name||'').trim();
  const CFG='workcfg', CFGT='근무일정설정', MT='근무일정', CMID='commondb', CMTYPE='공통업무설정';
  const DOWS=[1,2,3,4,5,6,0], DN='일월화수목금토';
  const HOL={'01-01':'신정','03-01':'삼일절','05-05':'어린이날','06-06':'현충일','08-15':'광복절','10-03':'개천절','10-09':'한글날','12-25':'성탄절'};
  const TIMES=['','5','6','7','8','9','10','11','12','13','14'];
  const MOB=matchMedia('(max-width:700px)');
  const today=opsToday();
  const qs=new URLSearchParams(location.search), qym=String(qs.get('open')||qs.get('ym')||'');
  let ym = /^\d{4}-\d{2}$/.test(qym) ? qym : today.slice(0,7);
  let items=[], cfg={}, W=null, memNames=[], selDay='', medit=false, loaded=false, askOpen=!!/^\d{4}-\d{2}$/.test(qym);

  // ---------- 도구 ----------
  const hist = id => { const it=items.find(x=>x.id===id && !x.deleted); try{ return JSON.parse((it && it.history)||'null'); }catch(_){ return null; } };
  const posList = () => opsWorkPos(cfg);
  const posName = id => (posList().find(p=>p.id===id)||{}).name || '';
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
    loaded=true; cfg=hist(CFG)||{}; W=hist(opsWorkId(ym)); render(); alBtnText();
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
    try{ const next=await putRow(opsWorkId(ym), MT, h=>{ if(!h) return null; if(fn(h)===false) return null;
        h.log=[...(h.log||[]), {at:new Date().toISOString(), by:me, what, ...(reason ? {reason} : {})}].slice(-300); return h; }, `근무일정표 ${ym} · ${what}`);
      if(next){ W=next; setSt('저장됨'); setTimeout(()=>setSt(''), 1500); } else setSt('');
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
    if(!loaded){ $('#body').innerHTML=SY.skel('list', 6, {label:'근무표를 불러오는 중'}); return; }
    if(!W){ $('#body').innerHTML=`<div class="wk-empty"><p class="hint">${esc(ymLab(ym))} 근무표가 없습니다.</p><button type="button" class="btn primary" id="makeBtn">근무표 만들기</button></div>`; return; }
    $('#body').innerHTML = MOB.matches ? mobHTML() : gridHTML(); }
  const chip = (d, pid, x) => { const nm=x.s, mine=me && nm===me;
    return `<span class="wk-chip${mine?' me':''}${pid?'':' off'}" draggable="true" data-day="${d}" data-pos="${esc(pid)}" data-s="${esc(nm)}" title="${esc(nm)}${pid?' · 누르면 출근 시각 · 표시 · 빼기':''}">${esc(show(nm))}${x.t?`<small>(${esc(x.t)})</small>`:''}${x.m?`<small>(${esc(x.m)})</small>`:''}</span>`; };
  //  PC: 주마다 날짜 줄 + 자리 줄 + 휴무 줄 (같은 이름의 자리가 이어지면 이름 칸을 합침 — 봉정 두 줄)
  function gridHTML(){ const P=posList(), days=monthDays(ym), first=new Date(days[0]+'T00:00'), start=new Date(first); start.setDate(start.getDate()-((first.getDay()+6)%7));
    const weeks=[]; for(let d=new Date(start); ; ){ const wk=[]; for(let i=0;i<7;i++){ const s=opsYmd(d); wk.push(s.slice(0,7)===ym ? s : ''); d.setDate(d.getDate()+1); } weeks.push(wk); if(opsYmd(d)>days[days.length-1]) break; }
    const dcls = d => { if(!d) return 'out'; const w=dowOf(d), D=(W.days||{})[d]||{}; return [w===6?'sat':'', (w===0||D.hol)?'sun':'', d===today?'today':''].filter(Boolean).join(' '); };
    const span=[]; P.forEach((p,i)=>{ span[i] = i && P[i-1].name===p.name ? 0 : P.slice(i).findIndex((q,k)=>k && q.name!==p.name); if(span[i]<0) span[i]=P.length-i; });
    return `<div class="wk-gw"><table class="wk-g"><colgroup><col class="wk-c0">${'<col>'.repeat(7)}</colgroup><thead><tr><th>구분</th>${DOWS.map(w=>`<th class="${w===6?'sat':w===0?'sun':''}">${DN[w]}</th>`).join('')}</tr></thead>`
      + weeks.map(wk=>`<tbody><tr class="wk-dr"><th>구분</th>${wk.map(d=>`<td class="${dcls(d)}">${d ? `<button type="button" class="wk-dl" data-dayedit="${d}" title="날 이름 · 휴일">${+d.slice(8)}${((W.days||{})[d]||{}).label ? `<span>${esc(W.days[d].label)}</span>` : ''}</button>` : ''}</td>`).join('')}</tr>`
        + P.map((p,i)=>`<tr class="wk-pr">${span[i] ? `<th rowspan="${span[i]}">${esc(p.name)}</th>` : ''}${wk.map(d=>d ? `<td class="wk-cell ${dcls(d)}" data-day="${d}" data-pos="${esc(p.id)}">${(cellsOf(d)[p.id]||[]).filter(x=>x && x.s).map(x=>chip(d, p.id, x)).join('')}</td>` : `<td class="out"></td>`).join('')}</tr>`).join('')
        + `<tr class="wk-or"><th>휴무</th>${wk.map(d=>d ? `<td class="wk-cell off ${dcls(d)}" data-day="${d}" data-pos="">${offOf(d).map(n=>chip(d, '', {s:n})).join('')}</td>` : `<td class="out"></td>`).join('')}</tr></tbody>`).join('')
      + `</table></div>`; }
  //  휴대폰: 달력(내 자리 · 휴무) + 고른 날의 자리별 근무자
  function mobHTML(){ const days=monthDays(ym), pad=(dowOf(days[0])+6)%7, inStaff=me && (W.staff||[]).includes(me);
    if(!selDay || selDay.slice(0,7)!==ym) selDay = today.slice(0,7)===ym ? today : days[0];
    const short = n => String(n||'').split(/[\s/]/)[0].slice(0,3);
    const cell = d => { const w=dowOf(d), D=(W.days||{})[d]||{}, C=cellsOf(d);
      const mine=P0().filter(p=>(C[p.id]||[]).some(x=>x && x.s===me)), cnt=new Set(Object.values(C).flat().filter(x=>x && x.s).map(x=>x.s)).size;
      const sub = inStaff ? (mine.length ? `<em>${esc(short(mine[0].name))}</em>` : `<em class="off">휴</em>`) : `<em class="n">${cnt}명</em>`;
      return `<button type="button" class="wk-cd${w===6?' sat':''}${w===0||D.hol?' sun':''}${d===today?' today':''}${d===selDay?' on':''}${inStaff && mine.length?' work':''}" data-sel="${d}"><b>${+d.slice(8)}</b>${sub}${D.label?`<i>${esc(D.label)}</i>`:''}</button>`; };
    const my = inStaff ? days.filter(d=>Object.values(cellsOf(d)).some(L=>(L||[]).some(x=>x && x.s===me))).length : 0;
    const D=(W.days||{})[selDay]||{}, C=cellsOf(selDay);
    const row = p => { const L=(C[p.id]||[]).filter(x=>x && x.s), can=(W.staff||[]).filter(n=>!L.some(x=>x.s===n));
      return `<li><span class="wk-mp">${esc(p.name)}</span><span class="wk-mn">${L.map(x=>`<span class="wk-chip${me && x.s===me?' me':''}">${esc(show(x.s))}${x.t?`<small>(${esc(x.t)})</small>`:''}${x.m?`<small>(${esc(x.m)})</small>`:''}${medit?`<button type="button" class="wk-cx" data-mdel="${esc(p.id)}" data-s="${esc(x.s)}" aria-label="${esc(show(x.s))} 빼기">×</button>`:''}</span>`).join('')}`
        + (medit && can.length ? `<select class="wk-madd" data-madd="${esc(p.id)}" aria-label="${esc(p.name)}에 넣기"><option value="">＋</option>${can.map(n=>`<option value="${esc(n)}">${esc(show(n))}</option>`).join('')}</select>` : (!L.length ? '<span class="wk-none">-</span>' : '')) + `</span></li>`; };
    const off=offOf(selDay);
    return `<div class="wk-m">`
      + (inStaff ? `<p class="wk-mine">${esc(show(me))} · 근무 ${my}일 · 휴무 ${days.length-my}일</p>` : '')
      + `<div class="wk-mcal">${DOWS.map(w=>`<span class="wk-mh${w===6?' sat':w===0?' sun':''}">${DN[w]}</span>`).join('')}${'<span></span>'.repeat(pad)}${days.map(cell).join('')}</div>`
      + `<div class="wk-mday"><div class="wk-mdh"><b>${+selDay.slice(5,7)}월 ${+selDay.slice(8)}일 (${DN[dowOf(selDay)]})</b>${D.label?`<span class="wk-lab">${esc(D.label)}</span>`:''}`
      + `${medit ? `<button type="button" class="btn sm" data-dayedit="${selDay}">날 이름</button>` : ''}<button type="button" class="btn sm${medit?' primary':''}" id="meditBtn">${medit?'다 고침':'고치기'}</button></div>`
      + `<ul class="wk-ml">${P0().map(row).join('')}<li class="off"><span class="wk-mp">휴무</span><span class="wk-mn">${off.length ? off.map(n=>`<span class="wk-chip off${me && n===me?' me':''}">${esc(show(n))}</span>`).join('') : '<span class="wk-none">-</span>'}</span></li></ul></div></div>`; }
  const P0 = () => posList();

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
    moveChip(from, to, copy); });
  //  옮기기 · 넣기 · 빼기 하나로: from.pos 가 '' = 휴무에서 꺼냄 · to.pos 가 '' = 휴무로(뺌)
  function moveChip(from, to, copy){
    if(from.day===to.day && from.pos===to.pos) return;
    if(!from.pos && !to.pos) return;
    if(to.pos && (cellsOf(to.day)[to.pos]||[]).some(x=>x && x.s===from.s) && !(from.pos && from.day===to.day && !copy)) { toast(`${show(from.s)} 님은 이미 그 자리에 있습니다.`); return; }
    const what = `${show(from.s)} · ${md(from.day)} ${from.pos ? posName(from.pos) : '휴무'} → ${from.day===to.day ? '' : md(to.day)+' '}${to.pos ? posName(to.pos) : '휴무'}${copy ? ' (복사)' : ''}`;
    edit(h=>{ const C=h.cells=h.cells||{}; let ch={s:from.s}, did=false;
      if(from.pos){ const L=(C[from.day]||{})[from.pos]||[], i=L.findIndex(x=>x && x.s===from.s); if(i<0) return false; ch={...L[i]}; if(!copy){ L.splice(i,1); did=true; } }
      else { const r=(h.rules||{})[from.s]||{}; if(r.t) ch.t=r.t; }
      if(to.pos){ C[to.day]=C[to.day]||{}; const L=C[to.day][to.pos]=C[to.day][to.pos]||[]; if(!L.some(x=>x && x.s===from.s)){ L.push(ch); did=true; } }
      if(to.pos && !(h.staff||[]).includes(from.s)) h.staff=[...(h.staff||[]), from.s];
      return did; }, what); }

  // ---------- 이름표 창 (출근 시각 · 표시 · 빼기) ----------
  let chipCur=null, chipBase='';
  const chipSnap = () => JSON.stringify([$('#chipT').value, $('#chipM').value.trim()]);
  const chipDirty = () => $('#chipSave').classList.toggle('dirty', chipSnap()!==chipBase);
  function chipOpen(c){ const L=cellsOf(c.dataset.day)[c.dataset.pos]||[], x=L.find(y=>y && y.s===c.dataset.s); if(!x) return;
    chipCur={day:c.dataset.day, pos:c.dataset.pos, s:c.dataset.s};
    $('#chipTitle').textContent=`${show(x.s)} · ${md(chipCur.day)} ${posName(chipCur.pos)}`;
    $('#chipT').innerHTML=TIMES.map(t=>`<option value="${t}"${String(x.t||'')===t?' selected':''}>${t ? t+'시' : '없음'}</option>`).join('') + (x.t && !TIMES.includes(String(x.t)) ? `<option selected>${esc(x.t)}</option>` : '');
    $('#chipM').value=x.m||''; chipBase=chipSnap(); chipDirty(); openM('#chipModal'); }
  $('#chipT').addEventListener('change', chipDirty); $('#chipM').addEventListener('input', chipDirty);
  $('#chipSave').onclick = () => { const c=chipCur; if(!c) return; if(chipSnap()===chipBase){ closeM('#chipModal'); return; } const t=$('#chipT').value, m=$('#chipM').value.trim(); closeM('#chipModal');
    edit(h=>{ const x=(((h.cells||{})[c.day]||{})[c.pos]||[]).find(y=>y && y.s===c.s); if(!x) return false; if(t) x.t=t; else delete x.t; if(m) x.m=m; else delete x.m; },
      `${show(c.s)} · ${md(c.day)} ${posName(c.pos)} · 출근 ${t ? t+'시' : '없음'}${m ? ' · '+m : ''}`); };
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
    $('#whySel').innerHTML=`<option value="">고르기</option>`+reasons().map(r=>`<option>${esc(r)}</option>`).join(''); $('#whyEtc').value=''; $('#whyEtcL').hidden=true; showErr('#whyErr', '');
    openM('#whyModal'); setTimeout(()=>$('#whySel').focus(), 0); }); }
  const isEtc = r => /^기타/.test(r);
  $('#whySel').addEventListener('change', ()=>{ $('#whyEtcL').hidden=!isEtc($('#whySel').value); showErr('#whyErr', ''); if(!$('#whyEtcL').hidden) $('#whyEtc').focus(); });
  $('#whyOk').onclick = () => { const r=$('#whySel').value, t=$('#whyEtc').value.trim();
    if(!r){ showErr('#whyErr', '사유를 골라 주세요.'); return; }
    if(isEtc(r) && !t){ showErr('#whyErr', '사유를 적어 주세요.'); $('#whyEtc').focus(); return; }
    const f=whyDone; whyDone=null; closeM('#whyModal', true); f && f(isEtc(r) ? `${r.replace(/\s*\(.*\)\s*$/,'')}: ${t}` : r); };
  $('#whyEtc').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#whyOk').click(); } });

  // ---------- 휴무 규칙 (달 시작 · 다시 채우기) ----------
  let rrows=[];
  async function ruleOpen(){ if(!W) await memP; const prev=hist(opsWorkId(opsYmAdd(ym,-1))), staff=W ? (W.staff||[]) : roster();
    rrows = staff.map(n=>{ const base=(cfg.staff||[]).find(s=>s.name===n)||{}, r=(W && (W.rules||{})[n]) || (prev && (prev.rules||{})[n]) || {};
      return {name:n, pos:r.pos!=null ? r.pos : (base.pos||''), t:r.t!=null ? String(r.t) : String(base.t||''), off:[...(r.off||[])]}; });
    $('#ruleTitle').textContent=`${ymLab(ym)} 휴무 규칙`;
    $('#ruleSave').textContent = W ? '규칙대로 다시 채우기' : '만들기';
    const keep=$('#ruleKeep'); if(keep) keep.remove();
    if(W) $('#ruleSave').insertAdjacentHTML('beforebegin', `<button type="button" class="btn" id="ruleKeep">규칙만 저장</button>`);
    ruleDraw(); showErr('#ruleErr', ''); $('#ruleAdd').value=''; openM('#ruleModal'); }
  function ruleDraw(){ const P=posList();
    $('#ruleTbl').innerHTML = `<thead><tr><th>근무자</th><th>기본 자리</th><th>출근</th><th>휴무 요일</th><th></th></tr></thead><tbody>`
      + (rrows.length ? rrows.map((r,i)=>`<tr><td class="wk-rn">${esc(show(r.name))}${show(r.name)!==r.name?`<small>${esc(r.name)}</small>`:''}</td>`
        + `<td><select data-rp="${i}"><option value="">없음</option>${P.map(p=>`<option value="${esc(p.id)}"${p.id===r.pos?' selected':''}>${esc(p.name)}${P.filter(q=>q.name===p.name).length>1 ? ' '+(P.filter(q=>q.name===p.name).indexOf(p)+1) : ''}</option>`).join('')}</select></td>`
        + `<td><select data-rt="${i}">${TIMES.map(t=>`<option value="${t}"${String(r.t)===t?' selected':''}>${t ? t+'시' : '-'}</option>`).join('')}</select></td>`
        + `<td><span class="wk-dows">${DOWS.map(w=>`<label class="${w===6?'sat':w===0?'sun':''}"><input type="checkbox" data-ro="${i}" value="${w}"${r.off.includes(w)?' checked':''}><span>${DN[w]}</span></label>`).join('')}</span></td>`
        + `<td><button type="button" class="wk-x" data-rx="${i}" title="이 달에서 빼기" aria-label="${esc(r.name)} 빼기">×</button></td></tr>`).join('')
        : `<tr><td colspan="5" class="empty">근무자가 없습니다.</td></tr>`) + `</tbody>`; }
  $('#ruleTbl').addEventListener('change', e=>{ const t=e.target, d=t.dataset;
    if(d.rp!=null) rrows[+d.rp].pos=t.value; if(d.rt!=null) rrows[+d.rt].t=t.value;
    if(d.ro!=null){ const r=rrows[+d.ro], w=+t.value; r.off = t.checked ? [...new Set([...r.off, w])] : r.off.filter(x=>x!==w); } });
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
    try{ const n=await addName($('#ruleAdd'), x=>rrows.some(r=>r.name===x), '#ruleErr'); if(n){ const base=(cfg.staff||[]).find(s=>s.name===n)||{}; rrows.push({name:n, pos:base.pos||'', t:String(base.t||''), off:[]}); ruleDraw(); } }
    finally{ b.disabled=false; } };
  $('#ruleAdd').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#ruleAddBtn').click(); } });
  const rulesObj = () => Object.fromEntries(rrows.map(r=>[r.name, {pos:r.pos, t:r.t, off:r.off.slice().sort()}]));
  function fillCells(rules, staff){ const C={};
    monthDays(ym).forEach(d=>{ const w=dowOf(d); staff.forEach(n=>{ const r=rules[n]||{}; if(!r.pos || (r.off||[]).includes(w) || !posList().some(p=>p.id===r.pos)) return;
      C[d]=C[d]||{}; (C[d][r.pos]=C[d][r.pos]||[]).push({s:n, ...(r.t ? {t:r.t} : {})}); }); });
    return C; }
  //  규칙에 적은 기본 자리 · 출근 시각과 새 근무자는 설정(workcfg)의 근무자에도 (다음 달 창의 처음 값)
  async function cfgStaffSync(){ const L=rrows.map(r=>({name:r.name, pos:r.pos, t:r.t}));
    await putRow(CFG, CFGT, h=>{ h=h||{}; const S=Array.isArray(h.staff) ? h.staff.map(s=>({...s})) : []; let n=0;
      L.forEach(r=>{ const s=S.find(x=>x.name===r.name); if(s){ if(s.pos!==r.pos || String(s.t||'')!==r.t){ s.pos=r.pos; s.t=r.t; n++; } } else { S.push({name:r.name, show:'', pos:r.pos, t:r.t}); n++; } });
      if(!n) return null; h.staff=S; h.log=[...(h.log||[]), {at:new Date().toISOString(), by:me, what:`근무자 기본 자리 · 출근 시각 (${ymLab(ym)} 휴무 규칙)`}].slice(-200); return h; }, '근무일정표 설정 · 근무자');
    cfg=hist(CFG)||cfg; }
  $('#ruleSave').onclick = async () => { if(!rrows.length){ showErr('#ruleErr', '근무자를 더해 주세요.'); return; }
    const rules=rulesObj(), staff=rrows.map(r=>r.name), b=$('#ruleSave');
    if(W){ if(!(await ask(`${ymLab(ym)} 칸을 모두 비우고 휴무 규칙대로 다시 채웁니다.`, '다시 채우기'))) return;
      closeM('#ruleModal'); await edit(h=>{ h.rules=rules; h.staff=staff; h.cells=fillCells(rules, staff); }, '휴무 규칙대로 다시 채움'); cfgStaffSync().catch(()=>{}); return; }
    b.disabled=true; showErr('#ruleErr', '');
    try{ const now=new Date().toISOString(), [y,m]=ym.split('-'), days={};
      monthDays(ym).forEach(d=>{ const h=HOL[d.slice(5)]; if(h) days[d]={label:h, hol:1}; });
      const next=await putRow(opsWorkId(ym), MT, h=>{ if(h) return null; return {ym, staff, rules, cells:fillCells(rules, staff), days, made:{at:now, by:me}, fixed:null, log:[{at:now, by:me, what:'근무표 만들기 (휴무 규칙대로 채움)'}]}; }, `근무일정표 ${ym} · 만들기`);
      if(!next){ showErr('#ruleErr', '그사이 다른 사람이 이 달 근무표를 만들었습니다.'); load(); return; }
      W=next; closeM('#ruleModal'); render(); toast(`${ymLab(ym)} 근무표를 만들었습니다.`); cfgStaffSync().catch(()=>{}); }
    catch(e){ showErr('#ruleErr', errMsg(e)); }
    finally{ b.disabled=false; } };
  document.addEventListener('click', async e=>{ if(!e.target.closest('#ruleKeep')) return; const rules=rulesObj(), staff=rrows.map(r=>r.name); closeM('#ruleModal');
    await edit(h=>{ h.rules=rules; h.staff=staff; }, '휴무 규칙 · 근무자 저장'); cfgStaffSync().catch(()=>{}); });

  // ---------- 확정 ----------
  $('#fixBtn').onclick = async () => { if(!W || W.fixed) return;
    if(!(await ask(`${ymLab(ym)} 근무표를 확정합니다. 확정한 뒤의 변경은 사유를 골라야 합니다.`, '확정'))) return;
    mchange(h=>{ if(h.fixed) return false; h.fixed={at:new Date().toISOString(), by:me}; }, '확정'); };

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
    cd={staff:roster().map(n=>({name:n, show:def(n).show||'', pos:def(n).pos||'', t:String(def(n).t||'')})), out:(cfg.out||[]).filter(n=>memNames.includes(n)), pos:clone(posList()), reasons:reasons().slice()};
    cfgBase=cfgSnap(); cfgDraw(); showErr('#cfgErr', ''); openM('#cfgModal'); }
  const upBtn = (k, i) => i ? `<button type="button" class="wk-x" data-up="${k}" data-i="${i}" title="위로" aria-label="위로">↑</button>` : `<span class="wk-x"></span>`;
  function cfgDraw(){ const P=cd.pos;
    $('#cfgStaff').innerHTML = `<thead><tr><th>근무자</th><th>표시 이름</th><th>기본 자리</th><th>출근</th><th></th></tr></thead><tbody>`
      + (cd.staff.length ? cd.staff.map((s,i)=>`<tr><td class="wk-rn">${esc(s.name)}</td><td><input data-cs="show" data-i="${i}" value="${esc(s.show)}" placeholder="${esc(s.name)}" data-ime="ko" maxlength="12"></td>`
        + `<td><select data-cs="pos" data-i="${i}"><option value="">없음</option>${P.map(p=>`<option value="${esc(p.id)}"${p.id===s.pos?' selected':''}>${esc(p.name)}${P.filter(q=>q.name===p.name).length>1 ? ' '+(P.filter(q=>q.name===p.name).indexOf(p)+1) : ''}</option>`).join('')}</select></td>`
        + `<td><select data-cs="t" data-i="${i}">${TIMES.map(t=>`<option value="${t}"${s.t===t?' selected':''}>${t ? t+'시' : '-'}</option>`).join('')}</select></td>`
        + `<td class="wk-btns">${upBtn('staff', i)}<button type="button" class="wk-x" data-del="staff" data-i="${i}" title="빼기" aria-label="${esc(s.name)} 빼기">×</button></td></tr>`).join('')
        : `<tr><td colspan="5" class="empty">근무자가 없습니다.</td></tr>`) + `</tbody>`;
    $('#cfgOut').innerHTML = cd.out.length ? `<span class="wk-outl">뺀 사람</span>${cd.out.map((n,i)=>`<button type="button" class="wk-chip off" data-back="${i}" title="다시 근무자로">${esc(n)} ＋</button>`).join('')}` : '';
    $('#cfgPos').innerHTML = P.map((p,i)=>`<li><input data-cp="${i}" value="${esc(p.name)}" data-ime="ko" maxlength="16">${upBtn('pos', i)}<button type="button" class="wk-x" data-del="pos" data-i="${i}" title="빼기" aria-label="${esc(p.name)} 빼기">×</button></li>`).join('');
    $('#cfgWhy').innerHTML = cd.reasons.map((r,i)=>`<li><input data-cw="${i}" value="${esc(r)}" data-ime="ko" maxlength="30">${upBtn('reasons', i)}<button type="button" class="wk-x" data-del="reasons" data-i="${i}" title="빼기" aria-label="${esc(r)} 빼기">×</button></li>`).join('');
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
  $('#posAddBtn').onclick = () => { const v=$('#posAdd').value.trim(); if(!v) return; cd.pos.push({id:'p'+opsId().slice(-6), name:v}); $('#posAdd').value=''; cfgDraw(); };
  $('#posAdd').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#posAddBtn').click(); } });
  $('#whyAddBtn').onclick = () => { const v=$('#whyAdd').value.trim(); if(!v) return; if(!cd.reasons.includes(v)) cd.reasons.push(v); $('#whyAdd').value=''; cfgDraw(); };
  $('#whyAdd').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#whyAddBtn').click(); } });
  $('#cfgSave').onclick = async () => { if(cfgSnap()===cfgBase){ closeM('#cfgModal'); return; }
    const pos=cd.pos.map(p=>({id:p.id, name:p.name.trim()})).filter(p=>p.name), why=[...new Set(cd.reasons.map(r=>r.trim()).filter(Boolean))];
    if(!pos.length){ showErr('#cfgErr', '근무 자리를 하나 이상 두어 주세요.'); return; }
    if(!why.length){ showErr('#cfgErr', '변경 사유를 하나 이상 두어 주세요.'); return; }
    const out=[...new Set(cd.out)], staff=[...cd.staff.map(s=>({name:s.name, show:s.show.trim(), pos:pos.some(p=>p.id===s.pos) ? s.pos : '', t:s.t})), ...(cfg.staff||[]).filter(s=>out.includes(s.name))];   // 뺀 사람의 기본 자리 · 시각은 남겨 둠 (되살릴 때)
    const b=$('#cfgSave'); b.disabled=true;
    try{ const next=await putRow(CFG, CFGT, h=>{ h=h||{}; return {...h, staff, out, pos, reasons:why, log:[...(h.log||[]), {at:new Date().toISOString(), by:me, what:`설정 저장 (근무자 ${staff.length} · 자리 ${pos.length} · 사유 ${why.length})`}].slice(-200)}; }, '근무일정표 설정');
      cfg=next||cfg; closeM('#cfgModal', true); render(); toast('저장했습니다.'); }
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
    if(t.closest('#prevM') || t.closest('#nextM')){ ym=opsYmAdd(ym, t.closest('#prevM') ? -1 : 1); W=hist(opsWorkId(ym)); medit=false; selDay=''; history.replaceState(null, '', location.pathname+'?ym='+ym); render(); load(); return; }
    const de=t.closest('[data-dayedit]'); if(de){ dayOpen(de.dataset.dayedit); return; }
    const c=t.closest('.wk-g .wk-chip'); if(c && c.dataset.pos){ chipOpen(c); return; }
    const sd=t.closest('[data-sel]'); if(sd){ selDay=sd.dataset.sel; render(); const D=$('.wk-mday'); if(D && D.getBoundingClientRect().top>innerHeight*0.6) D.scrollIntoView({behavior:'smooth', block:'start'}); return; }
    if(t.closest('#meditBtn')){ medit=!medit; render(); return; }
    const md0=t.closest('[data-mdel]'); if(md0){ moveChip({day:selDay, pos:md0.dataset.mdel, s:md0.dataset.s}, {day:selDay, pos:''}, false); return; } });
  document.addEventListener('change', e=>{ const s=e.target.closest && e.target.closest('[data-madd]'); if(!s || !s.value) return; const n=s.value; s.value='';
    moveChip({day:selDay, pos:'', s:n}, {day:selDay, pos:s.dataset.madd}, false); });
  MOB.addEventListener ? MOB.addEventListener('change', render) : MOB.addListener(render);

  // ---------- 시작 ----------
  const paintMemList = () => { $('#memList').innerHTML=memNames.map(n=>`<option value="${esc(n)}">`).join(''); };
  const memP = SY.call({action:'members'}).then(j=>{ memNames=[...new Set((j.members||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko')); paintMemList(); }).catch(()=>{});
  render(); load();
  document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible' && ![...document.querySelectorAll('.pmodal')].some(m=>!m.hidden)) load(); });
  setInterval(()=>{ if(document.visibilityState==='visible' && !drag && ![...document.querySelectorAll('.pmodal')].some(m=>!m.hidden)) load(); }, 60000);
})();
