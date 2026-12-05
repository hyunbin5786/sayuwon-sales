// 근무일정표 (2026-12-01 · work.html · 운영 참고 자료) — 한 달 근무표: 달마다 근무 규칙(구분 · 휴무 요일)을 묻고 그대로 채운 뒤 이름표를 끌어 고침 · 확정 뒤 변경은 사유 · 수정 기록 · 머리줄 「알림」
//  저장 (공유 기록 calls · 서버 코드는 그대로): 설정 줄 workcfg · 달마다 한 줄 workYYYYMM — 모양은 js/opslib.js 「근무일정표」 머리말
//  · 달을 처음 열면(또는 「근무 규칙」) 사람마다 구분 · 휴무 요일을 묻는 창 → 그 규칙으로 그 달 칸을 채움 (규칙은 그 달 줄에만 · 다음 달 창은 지난달 규칙을 처음 값으로)
//  · PC: 엑셀 근무표와 같은 달력 표 — 이름표를 끌어 다른 날 · 다른 자리로 옮김 · 맨 아래 「휴무」 줄로 끌면 뺌 · 휴무 줄에서 끌어 오면 넣음 · Alt(또는 Ctrl)를 누른 채 끌면 복사 · 근무 자리 이름표를 누르면 그날 출퇴근 시각 (2026-12-04 · 사람마다 근태 설정 · js/att.js)
//  · 휴대폰(폭 700 아래): 한 달 달력(날마다 내 자리 · 휴무) + 고른 날의 자리별 근무자 · 「고치기」로 넣고 빼기
//  · 「확정」 뒤의 모든 변경은 사유를 골라야 함(사유 목록은 「설정」) · 모든 변경은 수정 기록(log)에 · 지우지 않음
//  · 근무자에 멤버가 아닌 이름을 넣으면 멤버관리에 이름만 만듦(임시 사번 NEW-… · 단체 화면과 같음) → 첫 화면 공통 업무 「사번 입력」
//  · 2열 (2026-12-02): 고른 날의 출퇴근(근태 줄 att… 를 읽음 · 늦음 · 미퇴근 · 미출근) — attPaint · PC 날짜 숫자 = 그날 고르기
//  · 알림: 공통 업무 설정 줄 commondb 의 rules id 'work' {on, owner} (js/commonmgr.js CM_SYS · js/portal.js commonExtra) — 매월 마지막 주 월요일 · 다음 달 근무표를 확정하면 빠짐
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc;
  const me = String((SY.user()||{}).name||'').trim();
  const CFG='workcfg', CFGT='근무일정설정', MT='근무일정', CMID='commondb', CMTYPE='공통업무설정';
  const DOWS=[1,2,3,4,5,6,0], DN='일월화수목금토', CDOWS=[0,1,2,3,4,5,6];   // CDOWS = 캘린더 요일 순서 — 일요일부터 (2026-12-02 운영팀 「캘린더를 일월화수목금토 이 순서로」) · 근무 규칙 표는 DOWS(월 ~ 일) 그대로
  const HOL={'01-01':'신정','03-01':'삼일절','05-05':'어린이날','06-06':'현충일','08-15':'광복절','10-03':'개천절','10-09':'한글날','12-25':'성탄절'};
  const MOB=matchMedia('(max-width:700px)');
  const today=opsToday();
  const qs=new URLSearchParams(location.search), qym=String(qs.get('open')||qs.get('ym')||'');
  //  ?open=YYYY-MM-DD = 그 달 · 그날을 고른 채로 (2026-12-04 · 나의 할일 「근무표 변경」 — js/att.js 쉬는 날 출근 확인)
  const qday = /^\d{4}-\d{2}-\d{2}$/.test(qym) ? qym : '';
  let ym = /^\d{4}-\d{2}$/.test(qym) ? qym : qday ? qday.slice(0,7) : today.slice(0,7), qlv = /^lv[a-z0-9]+$/.test(qym) ? qym : '';
  let items=[], cfg={}, W=null, memNames=[], selDay=qday, medit=false, loaded=false, askOpen=!!/^\d{4}-\d{2}$/.test(qym);
  //  팀 (2026-12-03 운영팀 「팀별로 근무 일정표 · 만들 때 팀을 고름」): 팀 목록 · 멤버의 팀 = 설정 줄 teamdb (멤버관리 · js/opslib.js 「팀」) · 근무표 = 팀마다 달 줄 opsWorkId(ym, 팀 id)
  //   team '' = 팀 없음(예전 줄 workYYYYMM · 팀을 정하기 전에 만든 근무표 — 그대로 열림) · 처음 보일 팀 = pickTeam (이 달에 내가 든 근무표 → 내 팀 → 근무표가 있는 팀 → 첫 팀)
  let team = /^t[a-z0-9]+$/.test(String(qs.get('team')||'')) ? String(qs.get('team')) : null, teamH=null;

  // ---------- 도구 ----------
  const hist = id => { const it=items.find(x=>x.id===id && !x.deleted); try{ return JSON.parse((it && it.history)||'null'); }catch(_){ return null; } };
  const posList = () => opsWorkPos(cfg);
  const mpos = () => (W && Array.isArray(W.pos) && W.pos.length) ? W.pos : posList();   // 그 달의 구분 (달마다 따로 · 2026-12-01 · 예전 달은 설정의 구분)
  const posName = id => (mpos().find(p=>p.id===id) || posList().find(p=>p.id===id) || {}).name || '';
  //  2026-12-05 운영팀 「변경 사유에 단기인력 출근 조정」: 설정에 저장한 목록(cfg.reasons)에도 「기타」 앞에 한 번 더함 · 설정을 한 번 저장하면(why5) 그 뒤로는 저장한 목록 그대로(빼면 빠짐)
  const WHY5='단기인력 출근 조정';
  const reasons = () => { if(!(Array.isArray(cfg.reasons) && cfg.reasons.length)) return OPS_WORK_REASONS; const L=cfg.reasons.slice(); if(cfg.why5 || L.includes(WHY5)) return L;
    const i=L.findIndex(r=>/^기타/.test(r)); L.splice(i<0 ? L.length : i, 0, WHY5); return L; };
  const show = n => opsWorkShow(cfg, n);
  //  근무자 명단 = 멤버 모두에서 「뺀 사람」(설정 cfg.out)을 뺀 것 (2026-12-01 운영팀 「멤버인 사람을 우선 다 등록해 두고 필요 없는 사람을 빼는 방식」) · 새 멤버는 저절로 들어옴 · 순서는 설정에서 정한 것(cfg.staff) 먼저, 나머지는 가나다
  //   팀 근무표면 그 팀 멤버만 (멤버관리의 팀 · 2026-12-03)
  const TEAMS = () => opsTeams(teamH);
  const inTeam = (n, t) => !t || opsTeamsOf(teamH, n).includes(t);   // 팀 여럿이면 어느 팀 근무표에도 (2026-12-04)   // t 가 비면(팀 없음) 모두
  const rowsOf = v => opsWorkRows(items, v);
  const teamLab = t => t ? (opsTeamName(teamH, t) || ((((rowsOf(ym).find(r=>r.team===t))||{}).W)||{}).teamName || '지운 팀') : '팀 없음';
  //  근무표를 쓰는 팀 = 어느 달이든 근무표를 만든 적이 있는 팀 (2026-12-03 운영팀 「모든 팀에 대해서 다 근무 일정표를 넣지는 않을거야」 — 드롭다운에는 이 팀들만 · 새 팀은 「＋ 팀 근무표 만들기」)
  const usedTeams = () => { const S=new Set(); items.forEach(it=>{ const m=!it.deleted && String(it.id||'').match(/^work\d{6}(t[a-z0-9]+)$/); if(m) S.add(m[1]); }); return S; };
  //  이 달 드롭다운의 팀 = 근무표를 쓰는 팀(팀 목록 순서) + 이 달 근무표가 남은 지운 팀 + 팀 없음(이 달에 그 줄이 있거나 팀을 하나도 정하지 않았으면)
  const teamIds = () => { const R=rowsOf(ym), U=usedTeams(), T=TEAMS().map(t=>t.id).filter(id=>U.has(id)); R.forEach(r=>{ if(r.team && !T.includes(r.team)) T.push(r.team); }); if(R.some(r=>!r.team) || !TEAMS().length) T.unshift(''); return T; };
  //  이 달에 아직 근무표가 없는 팀 (만들기 창의 팀 고르기)
  const freeTeams = () => { const R=rowsOf(ym); return TEAMS().filter(x=>!R.some(r=>r.team===x.id)); };
  function pickTeam(){ const T=teamIds(), R=rowsOf(ym); if(team!=null && T.includes(team)) return team;
    const mineL=opsTeamsOf(teamH, me), mine=mineL[0]||'', withMe=R.filter(r=>(r.W.staff||[]).includes(me)); if(withMe.length) return (withMe.find(r=>mineL.includes(r.team))||withMe[0]).team;
    { const m2=mineL.find(x=>T.includes(x)); if(m2) return m2; } const has=T.find(t=>R.some(r=>r.team===t)); if(has!=null) return has;
    return T.length ? T[0] : (mine || (TEAMS()[0]||{}).id || ''); }
  const teamPaint = () => { const s=$('#teamSel'), T=teamIds(); if(team!=null && !T.includes(team)) T.push(team);
    s.innerHTML=T.map(t=>`<option value="${esc(t)}"${t===team?' selected':''}>${esc(teamLab(t))}</option>`).join('') + (loaded && freeTeams().length ? '<option value="__new">＋ 팀 근무표 만들기</option>' : '');
    s.hidden = !TEAMS().length && T.length<2; };
  const urlSet = () => history.replaceState(null, '', location.pathname+'?ym='+ym+(team ? '&team='+team : ''));
  const wOf = () => opsWorkNorm(hist(opsWorkId(ym, team)), cfg);
  const tLab = () => team ? ' '+teamLab(team) : '';   // 제목 · 파일 이름에 붙는 팀 이름
  const roster = t => { const out=new Set(cfg.out||[]), L=memNames.filter(n=>!out.has(n) && inTeam(n, t)), order=(cfg.staff||[]).map(s=>s.name).filter(n=>L.includes(n));
    return [...order, ...L.filter(n=>!order.includes(n))]; };
  const md = d => `${+d.slice(5,7)}/${+d.slice(8)}(${DN[new Date(d+'T00:00').getDay()]})`;
  const ymLab = v => `${+v.slice(0,4)}년 ${+v.slice(5)}월`;
  const monthDays = v => { const [y,m]=v.split('-').map(Number), n=new Date(y, m, 0).getDate(); return Array.from({length:n}, (_,i)=>`${v}-${String(i+1).padStart(2,'0')}`); };
  //  첫 화면 캘린더의 「휴관」 일정(calendardb · 구분 휴관 · 기간이면 d ~ d2 · 2026-12-05 운영팀 「캘린더랑 연동」): 그날은 근무 규칙대로 채우지 않음 · 날 이름 = 일정 제목(빨간 날)
  //  근무표에 적은 날 이름(W.days · 「날 이름」 창)이 있으면 그것이 먼저 · 캘린더에서 휴관을 바꾸면 날 표시는 바로 따라가고 근무 칸은 「규칙대로 다시 채우기」 때 맞춰짐
  const closedDay = d => { const h=hist('calendardb')||{}, x=(Array.isArray(h.rows) ? h.rows : []).find(r=>r && r.cat==='휴관' && r.d && (r.d2 && r.d2>r.d ? (r.d<=d && d<=r.d2) : r.d===d)); return x ? (String(x.title||'').trim() || '휴관') : ''; };
  const dayInfo = d => { const D=((W && W.days)||{})[d]; if(D && (D.label || D.hol)) return D; const c=d ? closedDay(d) : ''; return c ? {label:c, hol:1} : (D||{}); };
  const dowOf = d => new Date(d+'T00:00').getDay();
  const toast = m => { const t=$('#toast'); t.textContent=m; t.classList.add('on'); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove('on'), 2400); };
  const setSt = m => { $('#st').textContent=m||''; };
  const errMsg = e => e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||'');
  const showErr = (id, m) => { const p=$(id); p.textContent=m||''; p.hidden=!m; };
  const clone = o => JSON.parse(JSON.stringify(o));
  //  하루 휴가(연차 등 · 반차 · 반반차가 아닌 것)인 사람은 그날 자리에서 빼고 휴무 줄에 보임 — 근무표 자료는 그대로 · 취소하면 제자리 (2026-12-02 운영팀 「연차가 되면 휴무로 자동으로 · 실제 그날 근무는 아니니까」)
  //  집계의 근무일(분모) · 출퇴근 상자의 근무 예정도 이것을 따름. LVA = 휴가 목록(render 마다 새로)
  let LVA=[];
  const fullLv = (n, d) => { const x=opsLeaveOn(LVA, n, d); return !!x && !OPS_LV_HALF.includes(x.kind); };
  const cellsOf = d => { const C=(W && W.cells && W.cells[d]) || {}; if(!LVA.length) return C;
    const o={}; for(const k in C) o[k]=(C[k]||[]).filter(x=>!(x && x.s && fullLv(x.s, d))); return o; };
  //  근무 기간 (2026-12-04 운영팀 「몇일 이후로는 그 사람을 빼거나 몇일 이후로는 추가」): 그 달 규칙 rules[이름].d1 · d2 = 근무표에 드는 첫날 · 끝날 (비면 처음 · 끝까지) — 기간 밖의 날은 휴무 줄에도 안 보임
  const spanIn = (r, d) => !r || ((!r.d1 || d>=r.d1) && (!r.d2 || d<=r.d2));
  const spanOn = (n, d) => spanIn(((W && W.rules)||{})[n], d);
  const offOf = d => {   // 캘린더 휴관일도 근무자 모두를 휴무 줄에 보임 — 휴관 중 출근하는 사람을 휴무에서 근무 칸으로 옮길 수 있게 (2026-12-05 운영팀)
    const C=cellsOf(d), on=new Set(Object.values(C).flat().map(x=>x && x.s)); return ((W && W.staff)||[]).filter(n=>!on.has(n) && spanOn(n, d)); };

  // ---------- 받기 · 저장 ----------
  async function load(){
    try{ const j=await SY.list(); items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]); }
    catch(e){ if(!loaded){ $('#body').innerHTML=`<p class="err">${e.code==='bad_key' ? esc(SY.authFail()) : '불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.'}</p>`; } return; }
    //  ?open=lv… = 그 휴가 (나의 할일 「승인신청서(근태)」에서 · 그 달 · 그날을 고르고 목록에서 표시)
    const lvQ = qlv && opsLeaves(items).find(x=>x.id===qlv); if(lvQ){ ym=lvQ.d1.slice(0,7); selDay=lvQ.d1; }
    loaded=true; cfg=hist(CFG)||{}; teamH=hist(OPS_TEAM_ID); team=pickTeam(); W=wOf(); render(); alBtnText();
    if(qlv){ const li=document.querySelector(`#lvBody [data-lv="${qlv}"]`); qlv=''; if(li){ li.classList.add('hit'); li.scrollIntoView({block:'center'}); } }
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
  //  x = 수정 기록 줄에 더 남길 것 (옮김이면 mv:{s, fd, fp, td, tp, c, b} — 수정 기록 사람 고르기 · 옮김 사유로 휴가 넣기가 읽음 · 2026-12-04)
  async function mchange(fn, what, reason, x){ setSt('저장 중…');
    try{ const next=await putRow(opsWorkId(ym, team), MT, h0=>{ if(!h0) return null; const h=opsWorkNorm(h0, cfg); if(fn(h)===false) return null;
        h.log=[...(h.log||[]), {at:new Date().toISOString(), by:me, what, ...(reason ? {reason} : {}), ...(x||{})}].slice(-300); return h; }, `근무일정표 ${ym} · ${what}`);
      if(next){ W=opsWorkNorm(next, cfg); setSt('저장됨'); setTimeout(()=>setSt(''), 1500); } else setSt('');
      render(); if(!$('#logModal').hidden) logDraw(); }
    catch(e){ setSt(''); toast(errMsg(e)); load(); } }
  //  확정 뒤에는 사유를 고른 뒤에만
  async function edit(fn, what, x){ if(W && W.fixed){ const r=await askWhy(what); if(!r) return; return mchange(fn, what, r, x); } return mchange(fn, what, '', x); }

  // ---------- 그리기 ----------
  //  팀 바꿔 보기 · 만들 때 팀 고르기 (2026-12-03)
  $('#teamSel').addEventListener('change', e=>{ let v=e.target.value;
    if(v==='__new'){ const F=freeTeams(), mineL=opsTeamsOf(teamH, me); if(!F.length){ teamPaint(); return; } v=(F.find(x=>mineL.includes(x.id))||F[0]).id; team=v; W=wOf(); medit=false; urlSet(); render(); ruleOpen(v); return; }   // 「＋ 팀 근무표 만들기」 = 이 달에 근무표가 없는 팀(내 팀 먼저)으로 옮겨 만들기 창
    team=v; W=wOf(); medit=false; urlSet(); render(); });
  $('#ruleTeam').addEventListener('change', e=>{ if(!W) ruleOpen(e.target.value); });
  // ---------- 불러오는 동안 (2026-12-05 운영팀 「로딩할 때 스켈레톤이 현재 화면이랑 안 맞음」) ----------
  //  예전 = 줄 목록 모양(SY.skel 'list') → 실제 화면 그대로: PC 달력 표(wk-g · 요일 · 날짜 숫자는 진짜) · 휴대폰 달력(wk-mcal) + 고른 날 목록 · 2열 내 출퇴근 시계(wk-punch) · 출퇴근 표(wk-att) · 휴가 줄
  //   글자 · 이름표 자리만 회색 막대(공통 스켈레톤 .sy-skel-b) · 감싸는 .sy-skel 이 0.18초 뒤에 나타남 · 인쇄 안 됨 (js/common.js SY.skel 과 같은 모양)
  const skB = (w, cls) => `<span class="sy-skel-b${cls ? ' '+cls : ''}" style="width:${w}%"></span>`;
  const skBox = (label, html, cls) => `<div class="sy-skel wk-skl${cls ? ' '+cls : ''}" role="status" aria-busy="true"><span class="sy-skel-sr">${esc(label)}</span>${html}</div>`;
  const skOn = (r, c) => (r*5 + c*3) % 7 < 3;   // 이름표가 있는 칸 (고르게 흩어 보이게)
  function skGrid(){ const days=monthDays(ym), pad=dowOf(days[0]), nP=Math.max(1, posList().length), weeks=[];
    for(let i=0; i<Math.min(2, Math.ceil((pad+days.length)/7)); i++) weeks.push(CDOWS.map(w=>days[i*7+w-pad]||''));
    return skBox('근무표를 불러오는 중', `<div class="wk-gw"><table class="wk-g"><colgroup><col class="wk-c0">${'<col>'.repeat(7)}</colgroup><thead><tr><th>구분</th>${CDOWS.map(w=>`<th class="${w===6?'sat':w===0?'sun':''}">${DN[w]}</th>`).join('')}</tr></thead>`
      + weeks.map((wk, k)=>`<tbody><tr class="wk-dr"><th>구분</th>${wk.map((d, w)=>`<td class="${d ? (w===6?'sat':w===0?'sun':'') : 'out'}">${d ? `<span class="wk-dl">${+d.slice(8)}</span>` : ''}</td>`).join('')}</tr>`
        + Array.from({length:nP}, (_, r)=>`<tr class="wk-pr"><th>${skB(60)}</th>${wk.map((d, c)=>d ? `<td class="wk-cell">${skOn(r+k, c) ? `<span class="wk-sk-chip">${skB(100)}</span>` : ''}</td>` : `<td class="out"></td>`).join('')}</tr>`).join('')
        + `<tr class="wk-or"><th>휴무</th>${wk.map((d, c)=>d ? `<td class="wk-cell off">${c%3===k%3 ? `<span class="wk-sk-chip">${skB(100)}</span>` : ''}</td>` : `<td class="out"></td>`).join('')}</tr></tbody>`).join('')
      + `</table></div>`); }
  function skMob(){ const days=monthDays(ym), pad=dowOf(days[0]);
    return skBox('근무표를 불러오는 중', `<div class="wk-m"><div class="wk-mcal">${CDOWS.map(w=>`<span class="wk-mh${w===6?' sat':w===0?' sun':''}">${DN[w]}</span>`).join('')}${'<span></span>'.repeat(pad)}`
      + days.map(d=>{ const w=dowOf(d); return `<span class="wk-cd${w===6?' sat':w===0?' sun':''}"><b>${+d.slice(8)}</b>${skB(70, 'sm')}</span>`; }).join('') + `</div>`
      + `<div class="wk-mday"><div class="wk-mdh">${skB(40, 'lg')}</div><ul class="wk-ml">${Array.from({length:Math.max(1, posList().length)+1}, (_, i)=>`<li><span class="wk-mp">${skB(70)}</span><span class="wk-mn">${i%2 ? '' : `<span class="wk-sk-chip">${skB(100)}</span>`}</span></li>`).join('')}</ul></div></div>`); }
  const skMine = () => skBox('내 출퇴근을 불러오는 중', `<div class="wk-clk-top">${skB(36)}</div><div class="wk-clk-now wk-sk-now">${skB(46, 'lg')}</div>`
    + `<div class="wk-clk-ios"><div class="wk-clk-io"><span>출근</span><b>--:--</b></div><div class="wk-clk-io"><span>퇴근</span><b>--:--</b></div></div><div class="wk-clk-go">${skB(100, 'lg')}</div>`);
  const skAtt = () => skBox('출퇴근 기록을 불러오는 중', `<div class="wk-scs">${[44, 44, 44].map(w=>`<span class="wk-sc wk-sk-sc">${skB(w)}</span>`).join('')}</div>`
    + `<table class="wk-att"><colgroup><col><col class="wk-c-in"><col class="wk-c-out"><col class="wk-c-dur"></colgroup><thead><tr><th>근무자</th><th>출근</th><th>퇴근</th><th>근무</th></tr></thead><tbody>`
    + [64, 52, 70, 48].map((w, i)=>`<tr><td class="wk-atn">${skB(w)}</td><td>${skB(70)}</td><td>${i%2 ? skB(70) : ''}</td><td class="wk-atd">${i%2 ? skB(80) : ''}</td></tr>`).join('') + `</tbody></table>`);
  function render(){
    $('#ymLabel').textContent=ymLab(ym); teamPaint();
    const st=$('#state'), R=cmRuleOf(), own=SY.names(ownOf(R, team||''));
    st.innerHTML = (W ? (W.fixed ? `<span class="wk-tag ok">확정</span><small>${esc(SY.dateDisp(String(W.fixed.at||'').slice(0,10)))} · ${esc(W.fixed.by||'')}</small>` : `<span class="wk-tag">작성 중</span>`) : '')
      + (own.length ? `<small>담당 ${esc(own.join(', '))}</small>` : '');
    $('#fixBtn').hidden = !W || !!W.fixed; $('#ruleBtn').hidden = !W; $('#logBtn').hidden = !W; $('#gridXl').hidden = !W; $('#sumBtn').classList.toggle('wk-deny', !isAdm()); admPaint();
    if(!selDay || selDay.slice(0,7)!==ym) selDay = today.slice(0,7)===ym ? today : `${ym}-01`;
    LVA=opsLeaves(items); attPaint(); minePaint(); lvPaint(); sumPaint();
    if(!loaded){ $('#body').innerHTML=MOB.matches ? skMob() : skGrid(); return; }
    if(!W){ $('#body').innerHTML=`<div class="wk-empty"><button type="button" class="btn primary" id="makeBtn">근무표 만들기</button></div>`; return; }
    $('#body').innerHTML = MOB.matches ? mobHTML() : gridHTML(); }

  // ---------- 2열: 고른 날의 출퇴근 기록 + 이달 근무 (2026-12-02 운영팀 「캘린더 1열 · 2열에 매일 출근기록 · 퇴근찍기 가시화 · 각 사람 근무 모습」) ----------
  //  근태 기록 = js/att.js · js/opslib.js opsAttPunch 가 저장하는 calls 줄 att{YYYYMM}{이름 해시} {name, days:{날짜:{in, out}}} — 그 달 줄을 모두 훑어 이름별로
  //  정해진 출근 시각 = 그 사람 그날의 출근 시각(effOf · 그날 이름표 시각 → 근태 설정 → 기본 · 2026-12-04) — 출근이 그보다 늦으면 「늦음」
  //  미퇴근 = 지난 날인데 출근만 있고 퇴근이 없음 · 오늘은 「근무 중」 · 근무인데 기록이 없으면 지난 날 「미출근」
  const attMonth = v => { const pre='att'+v.replace('-',''), M={};
    items.forEach(it=>{ if(it.deleted || !String(it.id||'').startsWith(pre)) return; let h=null; try{ h=JSON.parse(it.history||'null'); }catch(_){}
      if(h && h.name && h.days) M[h.name]={...(M[h.name]||{}), ...h.days}; }); return M; };
  const tMin = t => +String(t).slice(0,2)*60 + +String(t).slice(3,5);
  const durTxt = (a, b) => { const m=tMin(b)-tMin(a); if(!(m>0)) return ''; const h=Math.floor(m/60), r=m%60; return h ? `${h}시간${r ? ` ${r}분` : ''}` : `${r}분`; };
  const nowT = () => { const o={}; new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Seoul', hour:'2-digit', minute:'2-digit', hour12:false}).formatToParts(new Date()).forEach(p=>{ o[p.type]=p.value; }); return `${String(+o.hour%24).padStart(2,'0')}:${o.minute}`; };
  //  그날 근무자 (구분 순서) · 휴무
  const schedOf = d => { const C=cellsOf(d), seen=new Set(), L=[];
    mpos().forEach(p=>(C[p.id]||[]).forEach(x=>{ if(x && x.s && !seen.has(x.s)){ seen.add(x.s); L.push({n:x.s, pos:p.name, x}); } })); return L; };
  function attRow(o, d, r, lv){ const past=d<today, td=d===today, fut=d>today, ti=r.in||'', to=r.out||'';
    const late = o.st && ti && tMin(ti)>tMin(o.st) ? tMin(ti)-tMin(o.st) : 0;
    const fx = r.fix ? ` class="wk-fx" title="${esc(`고침 · ${r.fix.by||''} · 전 ${r.fix.was||''}${r.fix.why && !r.fix.del ? ` · 사유 ${r.fix.why}` : ''}`)}"` : '';   // 근태 창에서 고친 시각 = 점선 밑줄 · 올리면 사유 (2026-12-02)
    let inC = !ti && lv ? `<span class="wk-at lv" title="${esc(lv.memo||'')}">${esc(lv.kind)}</span>` : ti ? `<b${fx}>${esc(ti)}</b>${late ? `<span class="wk-at late">+${late}분</span>` : ''}` : (fut || !o.st ? '<span class="wk-none">-</span>' : `<span class="wk-at ${past ? 'bad' : 'wait'}">${td && tMin(nowT())<tMin(o.st) ? '출근 전' : '미출근'}</span>`);
    let outC = to ? `<b${fx}>${esc(to)}</b>` : (ti && past ? `<span class="wk-at bad">미퇴근</span>` : ti && td ? `<span class="wk-at on">근무 중</span>` : '<span class="wk-none">-</span>');
    const can = !!window.syAtt && !fut;
    return `<tr class="${can ? 'wk-atgo' : ''}${o.me ? ' me' : ''}"${can ? ` data-atopen="${esc(o.n)}" title="${esc(o.n)} 근태 고치기"` : ''}><td class="wk-atn"><b>${esc(show(o.n))}</b>${o.st ? (o.E && o.E.diff ? `<small class="wk-tm">${esc(tmTxt(o.E))}</small>` : '') : `<small>${esc(o.pos)}</small>`}</td><td>${inC}</td><td>${outC}</td><td class="wk-atd">${ti && to ? esc(durTxt(ti, to)) : ''}</td></tr>`; }
  //  그날 휴무인 사람도 표 안에 한 줄 (2026-12-04 운영팀 「휴무하는 사람은 출근 · 퇴근 · 근무 열에 휴무」) — 휴가(opsLeaveOn)면 「휴무」 대신 휴가 종류(연차 · 대체 휴무 …) · 누르면 근태 고치기(지난 날 · 오늘)
  function offRow(n, d, lv){ const can=!!window.syAtt && d<=today, t=lv ? `<span class="wk-at lv" title="${esc(lv.memo||'')}">${esc(lv.kind)}</span>` : '<span class="wk-at off">휴무</span>';
    return `<tr class="wk-atoff${can ? ' wk-atgo' : ''}${n===me ? ' me' : ''}"${can ? ` data-atopen="${esc(n)}" title="${esc(n)} 근태 고치기"` : ''}><td class="wk-atn"><b>${esc(show(n))}</b></td><td>${t}</td><td>${t}</td><td class="wk-atd">${t}</td></tr>`; }
  function attPaint(){ const d=selDay; if(!d) return; const D=dayInfo(d);
    $('#attTitle').innerHTML = `${+d.slice(5,7)}월 ${+d.slice(8)}일 (${DN[dowOf(d)]}) 출퇴근${d===today ? ' <span class="wk-tag ok">오늘</span>' : ''}${D.label ? ` <span class="wk-lab">${esc(D.label)}</span>` : ''}`;
    if(!loaded){ $('#attBody').innerHTML=skAtt(); return; }
    const A=attMonth(d.slice(0,7)), LV=opsLeaves(items), lvOf=n=>opsLeaveOn(LV, n, d), rec=n=>((A[n]||{})[d])||{}, S=W ? schedOf(d) : [], on=new Set(S.map(o=>o.n)), staff=(W && W.staff)||[];
    const OV=ovMonth(d.slice(0,7)), rows=S.map(o=>{ const E=effOf(o.n, d, OV); return {...o, st:E.in, E, me:o.n===me}; });   // 정해진 출근 = 그 사람 그날 시각 (2026-12-04 · effOf)
    const extra=Object.keys(A).filter(n=>!on.has(n) && (rec(n).in || rec(n).out) && (staff.includes(n) || inTeam(n, team))).sort((a,b)=>{ const i=staff.indexOf(a), j=staff.indexOf(b); return (i<0?999:i)-(j<0?999:j) || a.localeCompare(b,'ko'); })
      .map(n=>({n, pos: staff.includes(n) && spanOn(n, d) ? '휴무' : '근무표에 없음', st:'', me:n===me}));
    const offs=staff.filter(n=>!on.has(n) && !extra.some(o=>o.n===n) && spanOn(n, d));
    const past=d<today, fut=d>today, cnt=f=>rows.filter(f).length;
    const nIn=cnt(o=>rec(o.n).in), nOut=cnt(o=>rec(o.n).out), nLate=cnt(o=>rec(o.n).in && tMin(rec(o.n).in)>tMin(o.st)), nNoOut=past ? cnt(o=>rec(o.n).in && !rec(o.n).out) : 0, nNoIn=fut ? 0 : cnt(o=>!lvOf(o.n) && !rec(o.n).in && !rec(o.n).out && (past || tMin(nowT())>=tMin(o.st)));
    const chips = !W ? '' : fut ?`<span class="wk-sc">근무 <b>${rows.length}</b></span>`
      : `<span class="wk-sc">근무 <b>${rows.length}</b></span><span class="wk-sc">출근 <b>${nIn}</b></span><span class="wk-sc">퇴근 <b>${nOut}</b></span>`
        + (nLate ? `<span class="wk-sc late">늦음 <b>${nLate}</b></span>` : '') + (nNoOut ? `<span class="wk-sc bad">미퇴근 <b>${nNoOut}</b></span>` : '') + (nNoIn ? `<span class="wk-sc ${past ? 'bad' : 'wait'}">미출근 <b>${nNoIn}</b></span>` : '');
    const head = `<colgroup><col><col class="wk-c-in"><col class="wk-c-out"><col class="wk-c-dur"></colgroup><thead><tr><th>근무자</th><th>출근</th><th>퇴근</th><th>근무</th></tr></thead>`;
    const body = rows.length || extra.length || offs.length ? rows.concat(extra).map(o=>attRow(o, d, rec(o.n), lvOf(o.n))).join('') + offs.map(n=>offRow(n, d, lvOf(n))).join('') : `<tr><td colspan="4" class="empty">${W ? '이날 근무자가 없습니다.' : '근무표가 없습니다.'}</td></tr>`;
    $('#attBody').innerHTML = `<div class="wk-scs">${chips}</div><table class="wk-att">${head}<tbody>${body}</tbody></table>`; }   // 휴무는 표 안 줄(offRow) · 예전 표 아래 「휴무」 이름표 줄(.wk-offs)은 뺌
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
  const effOf = (n, d, OV) => { const B=attDef(), P=prefOf(n), O=(OV||ovMonth(d.slice(0,7)))[n+'|'+d]||{}, i=O.in||P.in||B.in, o=O.out||P.out||B.out;
    return {in:i, out:o, day:!!(O.in||O.out), own:!!(P.in||P.out), diff:i!==B.in || o!==B.out}; };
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
    box.innerHTML = SY.whoBtn({sel:A, names:memNames, only:memNames.filter(n=>inTeam(n, team||'')), outLab:'이 팀 밖', def:'선택', need:1, attrs:'data-admfirst="1" aria-label="근태 관리자"'+(isAdm() ? '' : ' disabled'), cls:'sy-sel wk-admpick', title:A.length ? A.map(show).join(', ') : '근태 관리자 선택'});
    const b=box.firstElementChild; if(b && A.length) b.textContent=`${show(A[0])}${A.length>1 ? ` 외 ${A.length-1}` : ''}`; };
  document.addEventListener('sy-who', async e=>{ if(e.detail.ds.admfirst==null) return; const L=e.detail.list.slice(); if(!L.length) return;
    const t=team||'', tn=t ? teamLab(t)+' ' : '';   // 보고 있는 팀의 근태 관리자 (팀 없음 = 예전 attAdmins)
    try{ const next=await putRow(CFG, CFGT, h=>{ h=h||{}; const A=SY.names(t ? ((h.attAdminsBy||{})[t]||'') : (h.attAdmins||'')); if(A.length && !A.includes(me)) return null;   // 그사이 다른 사람이 정해 나는 관리자가 아니면 그대로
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

  // ---------- 2열 맨 위: 내 출근 · 퇴근 찍기 (2026-12-03 운영팀 「근무일정표 2열에 출근찍기랑 퇴근찍기 지금 팝업으로 뜨게 하는 것을 올려줘」) — js/att.js window.syAtt.punch ----------
  function minePaint(){ const box=$('#attMine'); if(me && !loaded){ box.innerHTML=skMine(); box.hidden=false; return; }   // 불러오는 동안도 시계 상자 자리를 그대로 (2026-12-05 · 근태 창 js/att.js 는 그 뒤에 읽혀서 아직 없을 수 있음)
    if(!me || !window.syAtt){ box.hidden=true; return; }   // 불러오는 동안도 시계 상자 자리를 그대로 (2026-12-05)
    const r=(attMonth(today.slice(0,7))[me]||{})[today]||{};
    box.hidden=false;
    //  2026-12-03 운영팀 「2열의 오늘 출근 찍기 · 퇴근 찍기가 두 줄로 되어 별로 · 시계처럼 조금 더 이쁘게 · 어차피 나의 출퇴근을 보는 거니까」: 날짜 · 고치기 / 지금 시각(크게 · 초마다) / 출근 · 퇴근 두 칸 / 찍기 단추(가로로 꽉)
    const slot = (k, lab, v) => `<div class="wk-clk-io${v ? ' done' : ''}"><span>${lab}</span><b>${esc(v||'--:--')}</b></div>`;
    const go = [!r.in && !r.out ? `<button type="button" class="btn primary" data-punch="in">출근 찍기</button>` : '', !r.out ? `<button type="button" class="btn${r.in ? ' primary' : ''}" data-punch="out">퇴근 찍기</button>` : ''].filter(Boolean);
    box.innerHTML = `<div class="wk-clk-top"><span class="wk-clk-date">${+today.slice(5,7)}월 ${+today.slice(8)}일 (${DN[dowOf(today)]})</span><button type="button" class="btn sm" data-punch="fix">고치기</button></div>`
      + `<div class="wk-clk-now" id="clkNow">${clkNow()}</div>`
      + `<div class="wk-clk-ios">${slot('in', '출근', r.in)}${slot('out', '퇴근', r.out)}</div>`
      + (go.length ? `<div class="wk-clk-go">${go.join('')}</div>` : ''); }
  const clkNow = () => { const t=new Date(), p=n=>String(n).padStart(2,'0'); return `${p(t.getHours())}:${p(t.getMinutes())}<small>:${p(t.getSeconds())}</small>`; };
  setInterval(()=>{ const c=document.getElementById('clkNow'); if(c && c.offsetParent) c.innerHTML=clkNow(); }, 1000);
  $('#attMine').addEventListener('click', async e => { const b=e.target.closest('[data-punch]'); if(!b || !window.syAtt) return; const k=b.dataset.punch;
    if(k==='fix'){ window.syAtt.open(me, today); return; }
    b.disabled=true; try{ await window.syAtt.punch(k); } catch(er){ toast(errMsg(er)); } finally{ b.disabled=false; } });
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
      const el=document.querySelector('.wk-gw'); if(el){
        const cv=await html2canvas(el, {scale:2, backgroundColor:tok('--white'), windowWidth:Math.max(document.documentElement.clientWidth, el.scrollWidth),
          onclone:doc=>{ const g=doc.querySelector('.wk-gw'); if(!g) return; g.style.overflow='visible'; g.style.maxHeight='none'; doc.querySelectorAll('.wk-g thead th').forEach(th=>{ th.style.position='static'; }); doc.querySelectorAll('.wk-g .wk-chip').forEach(c=>{ c.style.display='inline-block'; c.style.whiteSpace='nowrap'; });
            doc.querySelectorAll('.wk-g .today, .wk-g .sel').forEach(x=>x.classList.remove('today', 'sel'));   // 오늘 · 고른 날 표시 없이 (2026-12-03 운영팀 「오늘 날짜가 선택되지는 않아도 돼 · 사람들에게 공유하려고 이미지 보내는 것」)   // 그림 도구가 inline-flex 이름표 안의 작은 글자를 빠뜨림
            const cap=doc.createElement('div'); cap.className='wk-shotcap'; cap.textContent=`${ymLab(v)}${tLab()} 근무일정표`; g.prepend(cap); } });
        saveBlob(await new Promise(ok=>cv.toBlob(ok, 'image/png')), `근무일정표_${v}${tLab().replace(/ /g,'_')}.png`); }
      toast('엑셀과 이미지를 내려받았습니다'); }
    catch(e){ toast('내려받지 못했습니다'); } finally{ b.disabled=false; } };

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
    $('#lvBody').innerHTML = L.length ? `<ul class="wk-lvl">${L.map(x=>{ const A=[...new Set(opsTeamsOf(teamH, x.name).flatMap(admOf).concat(opsTeamsOf(teamH, x.name).length ? [] : admOf('')))], can = x.name===me || x.by===me || (A.length && A.includes(me));   // 취소 = 본인 · 신청한 사람 · 그 사람 팀의 근태 관리자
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
  //   만들기: 알림 「휴가 · 근태 과업」(cfg.lvTasks · 정하지 않았으면 LVT_DEF)에 그 종류가 있으면 휴가를 쓰는 사람에게 · 구분 「근태」 · 누르면 이 휴가 (2026-12-02 「승인신청서(근태) · 그날 마감」 → 2026-12-03 「연차 · 대체휴무 → 승인신청서 · 출장 → 출장 신청서(넣은 날) · 출장 품의서(끝난 날) · 구분은 근태 · 알림에서 관리」 · 헌법 여덟)
  //   마감: reg 신청한 날(수정이면 고친 날) · d1p 시작 전날 · d1 시작 날 · d2p 끝난 전날 · d2 끝난 날 (전날 둘은 2026-12-04 운영팀 「마감 전날」)
  const lvtDue = (x, d1, d2) => { const prev = d => { const t=new Date(d+'T00:00'); t.setDate(t.getDate()-1); return opsYmd(t); }; return x.due==='d1' ? d1 : x.due==='d2' ? d2 : x.due==='d1p' ? prev(d1) : x.due==='d2p' ? prev(d2) : today; };
  const lvtPlan = kind => { const TL=lvtOf().filter(x=>x.kind===kind && String(x.t||'').trim() && !lvtGoOff(x)); return {TL, tids:TL.map(()=>'lvt'+opsId())}; };
  async function lvMakeTasks(P, id, name, kind, d1, d2, at, why){ let bad=0;
    for(let i=0; i<P.TL.length; i++){ const x=P.TL[i];
      try{ const d=SY.setOwners({title:`${String(x.t).trim()} · ${kind} ${md2({d1, d2})}`, repeat:'none', due:lvtDue(x, d1, d2), memo:'', subs:[], list:ATT_CAT, link: LVT_GO[lvtGo(x)] ? {href:LVT_GO[lvtGo(x)].href({id, name, d2}), src:LVT_GO[lvtGo(x)].src} : {href:`work.html?open=${id}`, src:'근무일정표'}, lv:id}, [name]);
        const item={id:P.tids[i], callType:OPS_TYPES.task, saved:at, takenBy:me, owner:name, summary:d.title.slice(0,120), history:JSON.stringify({kind:'task', d, log:[{at, by:me, what:why}]})};
        await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item}); items.push(item); }
      catch(_){ bad++; } }
    return bad; }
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
      + weeks.map(wk=>`<tbody><tr class="wk-dr"><th>구분</th>${wk.map(d=>`<td class="${dcls(d)}">${d ? `<button type="button" class="wk-dl" data-sel="${d}" title="이날 출퇴근">${+d.slice(8)}${dayInfo(d).label ? `<span>${esc(dayInfo(d).label)}</span>` : ''}</button>` : ''}</td>`).join('')}</tr>`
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
  const mvWhat = (from, to, copy) => copy ? `${show(from.s)} · ${md(from.day)} ${posName(from.pos)} 그대로 + ${spot(to.day, to.pos, from.day)}에도` : `${show(from.s)} · ${md(from.day)} ${from.pos ? posName(from.pos) : '휴무'} → ${spot(to.day, to.pos, from.day)}`;
  //  옮겨도 되는지 (안 되면 이유)
  function mvCheck(from, to, copy){ if(from.day===to.day && from.pos===to.pos) return '-'; if(!from.pos && !to.pos) return '-';
    if(to.pos && (cellsOf(to.day)[to.pos]||[]).some(x=>x && x.s===from.s) && !(from.pos && from.day===to.day && !copy)) return `${show(from.s)} 님은 이미 그 자리에 있습니다.`; return ''; }
  //  이름표 창 「빼기」 · 휴대폰 「고치기」의 × · ＋ — 바로 (확정 뒤면 사유)
  //  휴가가 있는 날의 근무는 옮기지 않음 (2026-12-03 운영팀 「휴가를 넣은 경우에는 다른 곳으로 근무 일정이 변경되지 않게 · 모달로 알려주고」) — 끈 날 · 놓는 날 어느 쪽이든 그 사람의 휴가(반차 포함)가 있으면 막고 창으로 알림
  //   끌어 놓기 · 이름표 창 「빼기」 · 휴대폰 「고치기」의 × · ＋ 모두 · 맞바꿀 사람 목록에서도 그날 휴가인 사람은 뺌
  const lvOn = (s, days) => { for(const d of days){ const x=opsLeaveOn(LVA, s, d); if(x) return {d, x}; } return null; };
  function lvStop(s, days){ const b=lvOn(s, [...new Set(days)]); if(!b) return false;
    $('#noMvMsg').textContent=`${show(s)} 님은 ${md(b.d)} 「${b.x.kind}」 휴가가 있어 근무를 옮길 수 없습니다. 휴가를 취소한 뒤에 옮겨 주세요.`; openM('#noMvModal'); return true; }
  function moveChip(from, to, copy){ const bad=mvCheck(from, to, copy); if(bad){ if(bad!=='-') toast(bad); return; } if(lvStop(from.s, [from.day, to.day])) return;
    edit(h=>mvApply(h, from, to, from.s, copy), mvWhat(from, to, copy), {mv:mvRec(from, to, from.s, copy)}); }
  const mvRec = (from, to, s, copy, b) => ({s, fd:from.day, fp:from.pos||'', td:to.day, tp:to.pos||'', ...(copy ? {c:1} : {}), ...(b ? {b} : {})});

  // ---------- 끌어 놓기 확인 창 (2026-12-01 운영팀 「드래그앤드롭을 하면 팝업 · 맞다고 누르면 사유 · 트레이드와 그냥 배정 옮기기를 나눠서 · 트레이드는 그 사람도 옮김」) ----------
  //  「옮기기」 = 끈 사람만 · 「맞바꾸기」 = 놓은 칸의 사람(휴무 줄에 놓으면 그날 쉬는 사람) 가운데 고른 사람이 끈 사람의 원래 자리로
  //  사유: 확정 뒤에만 꼭(이 창에서 고름 · 확정 전에는 사유 칸이 없음) · Alt(Ctrl) 복사는 맞바꾸기 없음
  let mv=null;
  const mvCands = (from, to) => (to.pos ? (cellsOf(to.day)[to.pos]||[]).filter(x=>x && x.s).map(x=>x.s) : offOf(to.day)).filter(s=>s!==from.s && !lvOn(s, [from.day, to.day]));
  function moveAsk(from, to, copy){ const bad=mvCheck(from, to, copy); if(bad){ if(bad!=='-') toast(bad); return; } if(lvStop(from.s, [from.day, to.day])) return;
    const cands = mvCands(from, to), canAdd = !!(from.pos && to.pos); mv={from, to, copy, cands, canAdd};
    //  2026-12-03 운영팀 「그냥 옮기기는 없애줘 · 무조건 다 사유를 골라야 해서」 · 「항상 2개가 다 뜨게」: 이름을 「옮기기」로 · 「맞바꾸기」도 늘 보임 (맞바꿀 사람이 없는 칸이면 흐리게 · 못 고름)
    //  2026-12-04 운영팀 「드롭다운할 때 한 사람이 같은 날 2개의 구분에 있게」: 구분 → 구분으로 끌면 「여기에도 넣기」 = 원래 구분에 남기고 놓은 구분에도 (예전 Alt · Ctrl 끌기 복사와 같음 · 그렇게 끌면 처음부터 골라 둠) · 근무 규칙은 그대로(요일마다 구분 하나)
    $('#mvKind').innerHTML = `<label class="wk-ck"><input type="radio" name="mvk" value="move"${copy ? '' : ' checked'}><span>옮기기</span></label>`
      + `<label class="wk-ck${cands.length ? '' : ' off'}"${cands.length ? '' : ' title="그 칸에 맞바꿀 사람이 없습니다"'}><input type="radio" name="mvk" value="trade" id="mvTrade"${cands.length ? '' : ' disabled'}><span>맞바꾸기</span></label>`
      + (canAdd ? `<label class="wk-ck"><input type="radio" name="mvk" value="add" id="mvAdd"${copy ? ' checked' : ''}><span>여기에도 넣기</span></label>` : '');
    $('#mvWho').innerHTML = cands.map(s=>`<option value="${esc(s)}">${esc(show(s))}</option>`).join(''); $('#mvWhoL').hidden=true;
    $('#mvWhyBox').hidden=!(W && W.fixed);   // 사유는 확정 뒤에만 (2026-12-05 운영팀 「확정 전에 고칠 때에는 사유 입력을 없애줘 · 처음 근무표 짤 때에는 사유를 넣을 필요가 없으니까」 · 2026-12-01 「드롭다운으로 사유 · 입력창으로 상세 사유 · 드롭다운은 필수」는 확정 뒤 그대로)
    $('#mvWhy').innerHTML=`<option value="">고르기</option>`+reasons().map(r=>`<option>${esc(r)}</option>`).join(''); $('#mvEtc').value='';
    mvTrade(); showErr('#mvErr', ''); openM('#mvModal'); }
  //  맞바꿀 사람이 정해지면 그 사람이 어디로 가는지 글로
  const mvIsTrade = () => !!($('#mvTrade') && $('#mvTrade').checked);
  const mvIsAdd = () => !!($('#mvAdd') && $('#mvAdd').checked);
  function mvTrade(){ if(!mv) return; const tr=mvIsTrade(), add=mvIsAdd(), b=$('#mvWho').value;
    $('#mvWhat').textContent=mvWhat(mv.from, mv.to, add);
    $('#mvWhoL').hidden=!tr; $('#mvOk').textContent = tr ? '맞바꾸기' : add ? '넣기' : '옮기기';
    $('#mvTr').textContent = tr && b ? `${show(b)} · ${spot(mv.to.day, mv.to.pos)} → ${spot(mv.from.day, mv.from.pos, mv.to.day)}` : ''; }
  $('#mvModal').addEventListener('change', e=>{ if(e.target.name==='mvk' || e.target.id==='mvWho') mvTrade();
    if(e.target.id==='mvWhy'){ showErr('#mvErr', ''); if(isEtc(e.target.value)) $('#mvEtc').focus(); } });
  $('#mvOk').onclick = () => { const M0=mv; if(!M0) return; const tr=mvIsTrade(), b=$('#mvWho').value, M={...M0, copy:M0.canAdd && mvIsAdd()};
    if(tr && !b){ showErr('#mvErr', '맞바꿀 사람을 골라 주세요.'); return; }
    let reason='';
    if(W && W.fixed){ const r=$('#mvWhy').value, t=$('#mvEtc').value.trim();
      if(!r){ showErr('#mvErr', '사유를 골라 주세요.'); return; }
      if(isEtc(r) && !t){ showErr('#mvErr', '사유를 적어 주세요.'); $('#mvEtc').focus(); return; }
      reason = t ? `${r.replace(/\s*\(.*\)\s*$/,'')}: ${t}` : r; }   // 「사유: 상세」
    mv=null; closeM('#mvModal');
    const back={day:M.to.day, pos:M.to.pos}, home={day:M.from.day, pos:M.from.pos};
    const what = tr ? `맞바꿈 · ${show(M.from.s)} ${md(M.from.day)} ${M.from.pos ? posName(M.from.pos) : '휴무'} ↔ ${show(b)} ${spot(M.to.day, M.to.pos, M.from.day)}` : mvWhat(M.from, M.to, M.copy);
    mchange(h=>{ const a=mvApply(h, M.from, M.to, M.from.s, M.copy); const c=tr ? mvApply(h, {...back, s:b}, home, b, false) : false; return a || c; }, what, reason, {mv:mvRec(M.from, M.to, M.from.s, M.copy, tr ? b : '')}); };
  $('#mvEtc').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#mvOk').click(); } });
  // ---------- 이름표 창 = 그날 출근 · 퇴근 시각 ----------
  //  2026-12-04 운영팀 「출근시간이 매일 달라지는 사람 · 그 사람을 누르면 출근시간을 따로 입력 · 정말 매일 다를 수도」: 근무 자리의 이름표를 누르면(PC 표 · 휴대폰 고른 날 목록) 그날 출근 · 퇴근
  //   저장 = 그날 그 사람의 이름표(cells 의 {s, in, out}) — 같은 날 구분 둘이면 둘 다 · 「기본」(비움) = 근태 설정 · 기본 시각 · 예전 표시 숫자 (9) 는 시각을 넣거나 비우면 지움(글자 표시는 그대로)
  //   확정 뒤면 다른 고치기처럼 사유를 고름(edit) · 예전 「표시 · 빼기」 창(2026-12-02 밤 없앰)의 자리를 씀
  let chipCur=null, chipBase='';
  const chipSel = k => $(`#chipTimes [data-chipt="${k}"]`);
  let chipDef={in:'', out:''};   // 그 사람의 기본(근태 설정 → 기본) — 드롭다운에 처음부터 골라져 있고, 그대로면 「기본」(비움)으로 봄 (2026-12-05)
  const chipRd = k => { const v=SY.timeRead(chipSel(k)); return v===chipDef[k] ? '' : v; };
  const chipSnap = () => JSON.stringify([chipRd('in'), chipRd('out')]);
  const chipDirty = () => $('#chipSave').classList.toggle('dirty', chipSnap()!==chipBase);
  const chipErr = m => showErr('#chipErr', m);
  function chipOpen(c){ const d=c.dataset.day, n=c.dataset.s, L=(W && W.cells && W.cells[d])||{}, X=Object.values(L).flat().filter(y=>y && y.s===n); if(!X.length) return;
    chipCur={day:d, pos:c.dataset.pos, s:n};
    const B=attDef(), P=prefOf(n), F={in:P.in||B.in, out:P.out||B.out}, I=X.map(x=>okT(x.in)||mkIn(x)).find(Boolean)||'', O=X.map(x=>okT(x.out)).find(Boolean)||'';
    $('#chipTitle').textContent=`${show(n)} · ${md(d)} 출퇴근`;
    chipDef=F;
    $('#chipTimes').innerHTML=`<div class="wk-tmr"><span>출근</span>${SY.timeSel(I, {attrs:'data-chipt="in"', def:F.in, label:'출근'})}</div>`
      + `<div class="wk-tmr"><span>퇴근</span>${SY.timeSel(O, {attrs:'data-chipt="out"', def:F.out, label:'퇴근'})}</div>`;
    chipErr(''); chipBase=chipSnap(); chipDirty(); openM('#chipModal'); }
  $('#chipTimes').addEventListener('change', chipDirty);
  $('#chipSave').onclick = () => { const c=chipCur; if(!c) return; if(chipSnap()===chipBase){ closeM('#chipModal'); return; }
    const [i, o]=JSON.parse(chipSnap()), B=attDef(), P=prefOf(c.s), I=i||P.in||B.in, O=o||P.out||B.out;
    if(tMin(O)<=tMin(I)){ chipErr('퇴근은 출근보다 늦어야 합니다.'); return; }
    closeM('#chipModal');
    edit(h=>{ const X=Object.values((h.cells||{})[c.day]||{}).flat().filter(y=>y && y.s===c.s); if(!X.length) return false;
        X.forEach(x=>{ if(i) x.in=i; else delete x.in; if(o) x.out=o; else delete x.out; if(mkIn(x)) delete x.m; }); },
      `${show(c.s)} · ${md(c.day)} 출퇴근 ${i||'기본'} ~ ${o||'기본'}`); };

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

  // ---------- 근무 규칙 (달 시작 · 다시 채우기 · 2026-12-01 「휴무 규칙」에서 이름을 바꿈 · 사람마다 구분 · 휴무 요일 — 출근 시각은 묻지 않음(기본 8시)) ----------
  let rrows=[], rpos=[], rout=[];
  const rsort = L => L.sort((a,b)=>show(a.name).localeCompare(show(b.name), 'ko') || a.name.localeCompare(b.name, 'ko'));
  const rsnap = (A, O) => JSON.stringify([A, O.map(r=>r.name)]);
  //  근무 규칙 = 사람마다 요일별 구분 (2026-12-01 밤 운영팀 「근무장소도 여러 개고 요일별로 다르다」 — 예: 화요일만 치허문 · 월요일만 곡신문): rules[이름] = {by:{요일(0=일 … 6=토): 구분 id 또는 ''(휴무)}, pos(가장 많은 구분), off(휴무 요일)}
  //   예전 규칙 {pos, off}(구분 하나 + 쉬는 요일)도 그대로 읽힘 (byOf) · pos · off 는 예전 화면 · 설정이 읽도록 함께 적어 둠
  const byOf = (r, ok) => { if(r && r.by && typeof r.by==='object') return Object.fromEntries(DOWS.map(w=>{ const v=r.by[w]; return [w, v && ok(v) ? v : '']; }));
    const p = r && r.pos && ok(r.pos) ? r.pos : '', off=(r && r.off)||[]; return Object.fromEntries(DOWS.map(w=>[w, off.includes(w) ? '' : p])); };
  const ruleAll = by => { const s=[...new Set(DOWS.map(w=>by[w]||'').filter(Boolean))]; return s.length===1 ? s[0] : s.length ? '__' : ''; };   // 「모든 요일」 칸의 값 (휴무는 빼고 봄)
  const mainPos = by =>{ const c={}; Object.values(by||{}).forEach(v=>{ if(v) c[v]=(c[v]||0)+1; }); return (Object.entries(c).sort((a,b)=>b[1]-a[1])[0]||[''])[0]; };
  //  새 달은 지난달 것을 그대로 받아옴 (2026-12-01 운영팀 「우선 전달에 있는 것을 그대로」): 지난달의 근무자 · 근무 규칙 · 구분 → 지난달에 없던 새 멤버(뺀 사람 말고)는 뒤에 · 지난달이 없으면 설정
  //  팀 (2026-12-03): 만들 때 창 위 「팀」에서 고름(rteam · 그 달에 아직 근무표가 없는 팀만) · 근무자 = 그 팀의 지난달 근무자 + 그 팀 멤버(멤버관리의 팀) — 그 팀의 지난달이 없으면 그 팀 멤버 모두 (구분 · 규칙은 팀 없음의 지난달을 빌려 옴)
  let rteam='';
  async function ruleOpen(t){ if(!W) await memP;
    if(!W){ rteam = t!=null ? t : (team||''); const F=freeTeams(); if(!rteam && F.length){ const mineL=opsTeamsOf(teamH, me); rteam = (F.find(x=>mineL.includes(x.id))||F[0]).id; } }   // 팀이 있으면 팀 없음 근무표는 새로 만들지 않음
    const tm=W ? (team||'') : rteam, pv=opsYmAdd(ym,-1), P0=hist(opsWorkId(pv, tm)), P1=!P0 && tm ? hist(opsWorkId(pv)) : null;
    const prev=opsWorkNorm(P0||P1, cfg), out=new Set(cfg.out||[]);
    //  팀 근무표는 멤버관리의 팀에 맞춤 (2026-12-04 운영팀 「팀 변경 · 근무규칙을 누르면 이 사람들이 추가되게」): 그 팀에 새로 든 사람은 뒤에 더하고 · 팀에서 빠진 사람은 뺌 — 「저장」해야 그 달에 들어감 (멤버 목록 · 팀을 못 받았으면 그대로)
    const sync = !!(tm && teamH && memNames.length), inT = n => !sync || inTeam(n, tm);
    const wStaff = W ? (W.staff||[]) : [];
    const staff = W ? (sync ? [...wStaff.filter(inT), ...roster(tm).filter(n=>!wStaff.includes(n))] : wStaff) : P0 && (P0.staff||[]).length ? [...P0.staff.filter(n=>memNames.includes(n) && !out.has(n) && inT(n)), ...roster(tm).filter(n=>!P0.staff.includes(n))] : roster(tm);
    const TR=$('#ruleTeamRow'), TL=TEAMS().filter(x=>x.id===rteam || !rowsOf(ym).some(r=>r.team===x.id)); TR.hidden = !!W || !TL.length;
    if(!W && TL.length) $('#ruleTeam').innerHTML = (rteam && !TL.some(x=>x.id===rteam) ? `<option value="${esc(rteam)}" selected>${esc(teamLab(rteam))}</option>` : '') + TL.map(x=>`<option value="${esc(x.id)}"${x.id===rteam?' selected':''}>${esc(x.name)}</option>`).join('');
    rpos = W ? mpos() : prev && Array.isArray(prev.pos) && prev.pos.length ? clone(prev.pos) : clone(posList());
    const ok = id => rpos.some(p=>p.id===id);
    const rowOf = n => { const base=(cfg.staff||[]).find(s=>s.name===n)||{}, r=(W && (W.rules||{})[n]) || (prev && (prev.rules||{})[n]) || {pos:base.pos||''};
      const S=(W && (W.rules||{})[n])||{};   // 근무 기간은 그 달 것만 (지난달 기간은 받아오지 않음)
      return {name:n, by:byOf(r, ok), d1:S.d1||'', d2:S.d2||''}; };
    //  × 로 뺀 사람 (2026-12-05 운영팀 「x 로 지우면 완전히 사라지는 게 아니라 선택 안 되게 · 다시 되살릴 수 있게 · 근무 규칙에 오면 다시 뜨지 않게」): 그 달 근무표의 ruleOut(이름 목록)에 남김 — 새 달은 지난달 것을 받아옴 · 팀 멤버여도 근무자로 다시 넣지 않음 · 표 아래 흐린 줄 + 「되살리기」
    const outN = new Set((W ? W.ruleOut : prev && prev.ruleOut)||[]), live = n => !memNames.length || memNames.includes(n) || wStaff.includes(n);
    rrows = rsort(staff.filter(n=>!outN.has(n)).map(rowOf));   // 이름 ㄱㄴㄷ 순 (2026-12-05 운영팀)
    rout = rsort([...outN].filter(live).map(rowOf));
    rBase = W ? rsnap(rsort(wStaff.filter(n=>!outN.has(n)).map(rowOf)), rout) : '';   // 저장된 그 달 규칙 — 다르면 「저장」에 노란 점 (헌법 여섯)
    if(W){ const add=rrows.filter(r=>!wStaff.includes(r.name)).length, del=wStaff.filter(n=>!rrows.some(r=>r.name===n) && !outN.has(n)).length;
      if(add || del) toast(`멤버관리 팀에 맞춰 ${[add ? add+'명 더함' : '', del ? del+'명 뺌' : ''].filter(Boolean).join(' · ')}`); }
    $('#ruleTitle').textContent=`${ymLab(ym)}${tm || TEAMS().length ? ' '+teamLab(tm) : ''} 근무 규칙`;
    $('#ruleSave').textContent = W ? '규칙대로 다시 채우기' : '만들기';
    const keep=$('#ruleKeep'); if(keep) keep.remove();
    if(W) $('#ruleSave').insertAdjacentHTML('beforebegin', `<button type="button" class="btn" id="ruleKeep">규칙만 저장</button>`);
    ruleDraw(); showErr('#ruleErr', ''); $('#ruleAdd').value=''; openM('#ruleModal'); }
  let rBase='';
  const ruleDirty = () => { const on = !!W && !!rBase && rsnap(rrows, rout)!==rBase; ['#ruleKeep', '#ruleSave'].forEach(s=>{ const b=$(s); if(b) b.classList.toggle('dirty', on); }); };
  function ruleDraw(){ ruleDirty(); const P=rpos, opt = (v, first) => `${first}${P.map(p=>`<option value="${esc(p.id)}"${p.id===v?' selected':''}>${esc(p.name)}</option>`).join('')}`;
    $('#ruleTbl').innerHTML = `<thead><tr><th>근무자</th><th>모든 요일</th>${DOWS.map(w=>`<th class="wk-rdh${w===6?' sat':w===0?' sun':''}">${DN[w]}</th>`).join('')}<th>기간</th><th></th></tr></thead><tbody>`
      + (rrows.length ? rrows.map((r,i)=>`<tr><td class="wk-rn">${esc(show(r.name))}${show(r.name)!==r.name?`<small>${esc(r.name)}</small>`:''}</td>`
        + (()=>{ const same=ruleAll(r.by);   // 휴무를 빼고 일하는 요일이 모두 한 구분이면 그 구분 · 모두 휴무면 휴무 · 여러 구분에서 일하면 「—」 (2026-12-01 밤)
          return `<td><select class="wk-rall" data-rall="${i}" title="모든 요일을 이 구분으로">${opt(same, `<option value="__"${same==='__'?' selected':''}>—</option><option value=""${same===''?' selected':''}>휴무</option>`)}</select></td>`; })()
        + DOWS.map(w=>`<td><select class="wk-rb${r.by[w] ? '' : ' off'}" data-rb="${i}|${w}" aria-label="${esc(show(r.name))} ${DN[w]}요일">${opt(r.by[w], `<option value=""${r.by[w] ? '' : ' selected'}>휴무</option>`)}</select></td>`).join('')
        + `<td><button type="button" class="btn sm wk-rspan${r.d1 || r.d2 ? ' on' : ''}" data-rspan="${i}" title="근무 기간 (그날부터 · 그날까지)" aria-label="${esc(show(r.name))} 근무 기간">${esc(spanTxt(r))}</button></td>`
        + `<td><button type="button" class="wk-x" data-rx="${i}" title="이 달에서 빼기" aria-label="${esc(r.name)} 빼기">×</button></td></tr>`).join('')
        : `<tr><td colspan="11" class="empty">근무자가 없습니다.</td></tr>`)
      + rout.map((r,i)=>`<tr class="wk-rout"><td class="wk-rn">${esc(show(r.name))}${show(r.name)!==r.name?`<small>${esc(r.name)}</small>`:''}</td><td colspan="9" class="wk-routt">뺌</td><td><button type="button" class="wk-x wk-back" data-rback="${i}" title="되살리기" aria-label="${esc(show(r.name))} 되살리기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 3v6h6"/></svg></button></td></tr>`).join('') + `</tbody>`; }
  const mdS = d => `${+d.slice(5,7)}/${+d.slice(8)}`;
  const spanTxt = r => { const a=(r && r.d1)||'', b=(r && r.d2)||''; return a && b ? (a===b ? mdS(a) : `${mdS(a)}~${mdS(b)}`) : a ? `${mdS(a)}부터` : b ? `${mdS(b)}까지` : '전체'; };
  //  근무 기간 창 (2026-12-04): 그 사람이 이 달 근무표에 드는 첫날 · 끝날 — 비우면 처음 · 끝까지 · 「확인」은 표에만 넣고 저장은 「만들기」 · 「규칙만 저장」 · 「다시 채우기」
  let spI=-1;
  function spanOpen(i){ const r=rrows[i]; if(!r) return; spI=i; const days=monthDays(ym);
    $('#spTitle').textContent=`근무 기간 · ${show(r.name)}`;
    ['#spD1', '#spD2'].forEach((s, k)=>{ const p=$(s); p.min=days[0]; p.max=days[days.length-1]; p.value=(k ? r.d2 : r.d1)||''; SY.dateBox(p, {clearKey:true, ph:k ? '끝까지' : '처음부터', bad:m=>showErr('#spErr', m)}); if(p.__paintBox) p.__paintBox(); });
    showErr('#spErr', ''); openM('#spanModal'); }
  $('#spClr').onclick = () => { ['#spD1', '#spD2'].forEach(s=>{ const p=$(s); p.value=''; if(p.__paintBox) p.__paintBox(); }); };
  $('#spOk').onclick = () => { const r=rrows[spI]; if(!r) return; const a=$('#spD1').value, b=$('#spD2').value, days=monthDays(ym), first=days[0], last=days[days.length-1];
    if([a, b].some(v=>v && (v<first || v>last))){ showErr('#spErr', `${ymLab(ym)} 안의 날짜를 골라 주세요.`); return; }
    if(a && b && a>b){ showErr('#spErr', '끝날이 첫날보다 앞입니다.'); return; }
    r.d1 = a===first ? '' : a; r.d2 = b===last ? '' : b; closeM('#spanModal'); ruleDraw(); };
  $('#ruleTbl').addEventListener('change', e=>{ const t=e.target, d=t.dataset;
    if(d.rb!=null){ const [i, w]=d.rb.split('|').map(Number); rrows[i].by[w]=t.value; t.classList.toggle('off', !t.value);
      const all=t.closest('tr').querySelector('[data-rall]'); if(all) all.value=ruleAll(rrows[i].by); ruleDirty(); }   // 「모든 요일」 칸도 맞춤
    //  「모든 요일」에서 구분을 고르면 일하는 요일만 그 구분으로(휴무 요일은 그대로 · 모두 휴무였으면 모든 요일) · 「휴무」를 고르면 모든 요일 휴무
    if(d.rall!=null && t.value!=='__'){ const r=rrows[+d.rall], work=DOWS.filter(w=>r.by[w]); (t.value && work.length ? work : DOWS).forEach(w=>{ r.by[w]=t.value; }); ruleDraw(); } });
  $('#ruleTbl').addEventListener('click', e=>{ const s=e.target.closest('[data-rspan]'); if(s){ spanOpen(+s.dataset.rspan); return; }
    const k=e.target.closest('[data-rback]'); if(k){ const [r]=rout.splice(+k.dataset.rback, 1); if(r){ rrows.push(r); rsort(rrows); } ruleDraw(); return; }
    const b=e.target.closest('[data-rx]'); if(!b) return; const [r]=rrows.splice(+b.dataset.rx, 1); if(r){ rout.push(r); rsort(rout); } ruleDraw(); });   // × = 뺀 사람 줄로(지우지 않음)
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
    try{ const nm=$('#ruleAdd').value.trim().replace(/\s+/g,' '), oi=rout.findIndex(r=>r.name===nm);
      if(nm && oi>=0){ rrows.push(rout.splice(oi, 1)[0]); rsort(rrows); $('#ruleAdd').value=''; showErr('#ruleErr', ''); ruleDraw(); return; }   // 뺀 사람 이름을 다시 넣으면 되살리기
      const n=await addName($('#ruleAdd'), x=>rrows.some(r=>r.name===x), '#ruleErr'); if(n){ const base=(cfg.staff||[]).find(s=>s.name===n)||{}; rrows.push({name:n, by:byOf({pos:base.pos||''}, id=>rpos.some(p=>p.id===id))}); rsort(rrows); ruleDraw(); } }
    finally{ b.disabled=false; } };
  $('#ruleAdd').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#ruleAddBtn').click(); } });
  const rulesObj = () => Object.fromEntries(rrows.map(r=>[r.name, {by:{...r.by}, pos:mainPos(r.by), off:DOWS.filter(w=>!r.by[w]).sort(), ...(r.d1 ? {d1:r.d1} : {}), ...(r.d2 ? {d2:r.d2} : {})}]));
  function fillCells(rules, staff){ const C={};
    monthDays(ym).forEach(d=>{ if(closedDay(d)) return; const w=dowOf(d); staff.forEach(n=>{ if(!spanIn(rules[n], d)) return; const p=byOf(rules[n]||{}, id=>rpos.some(q=>q.id===id))[w]; if(!p) return;   // 요일별 구분 (예전 규칙 pos · off 도 byOf 가 읽음) · 근무 기간 밖의 날은 넣지 않음
      C[d]=C[d]||{}; (C[d][p]=C[d][p]||[]).push({s:n}); }); });
    return C; }
  //  「규칙만 저장」 때 근무 기간이 바뀐 사람 · 새로 더한 사람의 칸만 고침 (2026-12-04): 기간에서 빠진 날 = 그 사람을 그날 칸에서 뺌 · 새로 든 날 = 규칙(요일별 구분)대로 넣음 · 나머지 날(그 앞의 칸)은 그대로
  const spanOld = h => Object.fromEntries((h.staff||[]).map(n=>{ const r=(h.rules||{})[n]||{}; return [n, {d1:r.d1||'', d2:r.d2||''}]; }));
  const spanSame = (o, r) => !!o && (o.d1||'')===((r && r.d1)||'') && (o.d2||'')===((r && r.d2)||'');
  function spanApply(h, rules, staff, old){ const C=h.cells=h.cells||{}, P=(h.pos && h.pos.length) ? h.pos : rpos, ok=id=>P.some(q=>q.id===id); let did=false;
    staff.forEach(n=>{ const o=old[n], r=rules[n]||{}; if(spanSame(o, r)) return; const by=byOf(r, ok);
      monthDays(ym).forEach(d=>{ const was=!!o && spanIn(o, d), now=spanIn(r, d); if(was===now) return; const D=C[d]=C[d]||{};
        if(was){ Object.keys(D).forEach(k=>{ const L=D[k]||[], M=L.filter(x=>!(x && x.s===n)); if(M.length!==L.length){ D[k]=M; did=true; } }); return; }
        const p=by[dowOf(d)]; if(!p || closedDay(d) || Object.values(D).some(L=>(L||[]).some(x=>x && x.s===n))) return; (D[p]=D[p]||[]).push({s:n}); did=true; }); });
    return did; }
  //  수정 기록 · 사유 창에 보일 글: 기간이 바뀐 사람 · 새로 더한 사람
  const spanWhat = () => { const old=W ? spanOld(W) : {}; return rrows.filter(r=>!spanSame(old[r.name], r)).map(r=>old[r.name] ? `${show(r.name)} 근무 기간 ${spanTxt(old[r.name])} → ${spanTxt(r)}` : `${show(r.name)} 더함 (${spanTxt(r)})`).concat(W ? rout.filter(r=>(W.staff||[]).includes(r.name)).map(r=>`${show(r.name)} 뺌`) : []); };
  //  규칙에 적은 구분과 새 근무자는 설정(workcfg)의 근무자에도 (지난달이 없을 때의 처음 값)
  async function cfgStaffSync(){ const L=rrows.map(r=>({name:r.name, pos:mainPos(r.by)}));
    await putRow(CFG, CFGT, h=>{ h=h||{}; const S=Array.isArray(h.staff) ? h.staff.map(s=>({...s})) : []; let n=0;
      L.forEach(r=>{ const s=S.find(x=>x.name===r.name); if(s){ if(s.pos!==r.pos){ s.pos=r.pos; n++; } } else { S.push({name:r.name, show:'', pos:r.pos}); n++; } });
      if(!n) return null; h.staff=S; h.log=[...(h.log||[]), {at:new Date().toISOString(), by:me, what:`근무자 구분 (${ymLab(ym)} 근무 규칙)`}].slice(-200); return h; }, '근무일정표 설정 · 근무자');
    cfg=hist(CFG)||cfg; }
  $('#ruleSave').onclick = async () => { if(!rrows.length){ showErr('#ruleErr', '근무자를 더해 주세요.'); return; }
    const rules=rulesObj(), staff=rrows.map(r=>r.name), b=$('#ruleSave');
    if(W){ if(!(await ask(`${ymLab(ym)} 칸을 모두 비우고 근무 규칙대로 다시 채웁니다.`, '다시 채우기'))) return;
      closeM('#ruleModal'); await edit(h=>{ h.rules=rules; h.staff=staff; h.ruleOut=rout.map(r=>r.name); if(!(h.pos||[]).length) h.pos=clone(rpos); h.cells=fillCells(rules, staff); }, '근무 규칙대로 다시 채움'); cfgStaffSync().catch(()=>{}); return; }
    b.disabled=true; showErr('#ruleErr', '');
    try{ const now=new Date().toISOString(), [y,m]=ym.split('-'), days={};
      monthDays(ym).forEach(d=>{ const h=HOL[d.slice(5)]||closedDay(d); if(h) days[d]={label:h, hol:1}; });
      const tn=rteam ? teamLab(rteam) : '', tw=rteam ? {team:rteam, teamName:tn} : {};   // 팀 근무표 = 줄 id 뒤에 팀 id · 팀 이름도 적어 둠(팀을 지워도 이름이 보이게)
      const next=await putRow(opsWorkId(ym, rteam), MT, h=>{ if(h) return null; return {ym, ...tw, staff, rules, ruleOut:rout.map(r=>r.name), pos:clone(rpos), cells:fillCells(rules, staff), days, made:{at:now, by:me}, fixed:null, log:[{at:now, by:me, what:`근무표 만들기${tn ? ' · '+tn : ''} (근무 규칙대로 채움)`}]}; }, `근무일정표 ${ym}${tn ? ' '+tn : ''} · 만들기`);
      if(!next){ showErr('#ruleErr', `그사이 다른 사람이 이 달 ${tn ? tn+' ' : ''}근무표를 만들었습니다.`); load(); return; }
      team=rteam; urlSet(); W=opsWorkNorm(next, cfg); closeM('#ruleModal'); render(); toast(`${ymLab(ym)} ${tn ? tn+' ' : ''}근무표를 만들었습니다.`); cfgStaffSync().catch(()=>{}); }
    catch(e){ showErr('#ruleErr', errMsg(e)); }
    finally{ b.disabled=false; } };
  document.addEventListener('click', async e=>{ if(!e.target.closest('#ruleKeep')) return; const rules=rulesObj(), staff=rrows.map(r=>r.name), chg=spanWhat();
    if(chg.length && !(W && W.fixed) && !(await ask(`${chg.join('\n')}\n기간이 바뀐 날의 칸만 고치고 나머지 칸은 그대로 둡니다.`, '저장'))) return;
    closeM('#ruleModal');
    await edit(h=>{ const old=spanOld(h); h.rules=rules; h.staff=staff; h.ruleOut=rout.map(r=>r.name); spanApply(h, rules, staff, old); }, `근무 규칙 · 근무자 저장${chg.length ? ' · '+chg.join(' · ') : ''}`); cfgStaffSync().catch(()=>{}); });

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


  // ---------- 확정 ----------
  $('#fixBtn').onclick = async () => { if(!W || W.fixed) return;
    if(!(await ask(`${ymLab(ym)}${tLab()} 근무표를 확정합니다. 확정한 뒤의 변경은 사유를 골라야 합니다.`, '확정'))) return;
    mchange(h=>{ if(h.fixed) return false; h.fixed={at:new Date().toISOString(), by:me}; }, '확정'); };

  // ---------- 근태 고침 사유 모아 보기 (2026-12-02 운영팀 「수정을 하면 사유를 입력하잖아 · 관리자가 모아서 다 볼 수 있도록」) ----------
  //  근태 줄 att{YYYYMM}… 의 수정 기록(log) 가운데 고친 것 — js/att.js 가 log 에 fix:{d, name, was:{in,out}, now:{in,out}, why, kind} 로 남김 · 그 전 것은 글(what)만
  //  보는 사람 = 설정 「근태 관리자」(cfg.attAdmins · 「A, B」) · 정하지 않았으면 모두
  //   팀마다 따로 (2026-12-03 운영팀 「팀별 근태관리자는 달라 · 팀을 선택할 때 근태관리자도 같이」): cfg.attAdminsBy {팀 id:「A, B」} · 팀 없음(예전 근무표 · 팀이 없는 사람) = 예전 그대로 cfg.attAdmins
  const admOf = t => SY.names(t ? ((cfg.attAdminsBy||{})[t]||'') : (cfg.attAdmins||''));
  const attAdm = () => admOf(team||'');
  const isAdm = () => { const A=attAdm(); return !A.length || A.includes(me); };
  const stamp = at => { const t=new Date(at); return isNaN(t) ? String(at||'') : `${opsYmd(t).slice(5).replace('-','/')} ${String(t.getHours()).padStart(2,'0')}:${String(t.getMinutes()).padStart(2,'0')}`; };
  //  2026-12-03 운영팀 「고침 사유를 수정 및 삭제를 할 수도 있으니」 → 근태 관리자가 사유 고치기 · 지우기 — 지우기는 줄을 남기고 「지움」 표시(fix.del) · 근태 줄의 log 에 한 줄 더 남김
  function fixRows(v){ const pre='att'+v.replace('-',''), out=[];
    items.forEach(it=>{ if(it.deleted || !String(it.id||'').startsWith(pre)) return; let h=null; try{ h=JSON.parse(it.history||'null'); }catch(_){} if(!h) return;
      (h.log||[]).forEach(g=>{ if(g.fix){ out.push({at:g.at, by:g.by, ...g.fix, name:g.fix.name||h.name, rid:it.id}); return; }
        const m=String(g.what||'').match(/^(\d{1,2})\/(\d{1,2})\S*\s+고침\s*(.*)$/); if(!m) return;   // 예전 것 (2026-12-02 낮까지): 글만
        const why=(m[3].match(/·\s*사유\s+(.+)$/)||[])[1]||''; out.push({at:g.at, by:g.by, d:`${v.slice(0,4)}-${String(m[1]).padStart(2,'0')}-${String(m[2]).padStart(2,'0')}`, name:h.name, txt:m[3].replace(/\s*·\s*사유\s+.+$/, ''), why, kind:why}); }); });
    return out.sort((a,b)=>String(b.at).localeCompare(String(a.at))); }
  const fixWhat = f => { if(f.txt) return f.txt; const w=f.was||{}, n=f.now||{}, L=[];
    if((w.in||'')!==(n.in||'')) L.push(`출근 ${w.in||'-'} → ${n.in||'없음'}`);
    if((w.out||'')!==(n.out||'')) L.push(w.out && !n.out ? `퇴근 ${w.out} → 초기화` : `퇴근 ${w.out||'-'} → ${n.out||'없음'}`);
    return L.join(' · ') || '-'; };
  let fixAll=[], fixEd=-1;
  const fixReasons = () => { const W0=(window.syAtt && window.syAtt.WHY)||{}; return [...new Set(Object.values(W0).flat())]; };
  function fixDraw(){ const who=$('#fixWho').value, kd=$('#fixKind').value, L=fixAll.map((f,i)=>({...f, i})).filter(f=>(!who || f.name===who) && (!kd || f.kind===kd));
    const why = f => f.i===fixEd ? `<span class="wk-fxed"><input type="text" id="fixWhyIn" list="fixWhyL" value="${esc(f.why||'')}" aria-label="사유"><datalist id="fixWhyL">${fixReasons().map(r=>`<option value="${esc(r)}">`).join('')}</datalist><button type="button" class="btn sm primary" data-fxsave="${f.i}">저장</button></span>`
      : `${esc(f.why||'')}${f.del ? ` <span class="wk-at bad" title="${esc(`${f.del.by||''} · ${stamp(f.del.at)}`)}">지움</span>` : ''}${f.ed ? `<small class="wk-none" title="${esc(`${f.ed.by||''} · ${stamp(f.ed.at)} · 전 ${f.ed.was||'-'}`)}"> (고침)</small>` : ''}`;
    const btns = f => !f.rid || f.del || f.i===fixEd ? '' : `<button type="button" class="btn sm" data-fxed="${f.i}">고치기</button><button type="button" class="btn sm" data-fxdel="${f.i}">지우기</button>`;
    $('#fixTbl').innerHTML = `<thead><tr><th>날짜</th><th>근무자</th><th>고친 것</th><th>사유</th><th>고친 사람</th><th>고친 때</th><th></th></tr></thead><tbody>`
      + (L.length ? L.map(f=>`<tr${f.del ? ' class="wk-fxdel"' : ''}><td class="wk-nw">${esc(md(f.d))}</td><td class="wk-nw">${esc(show(f.name))}</td><td>${esc(fixWhat(f))}</td><td>${why(f)}</td><td class="wk-nw">${esc(f.by||'')}</td><td class="wk-nw">${esc(stamp(f.at))}</td><td class="wk-nw wk-fxb">${btns(f)}</td></tr>`).join('')
        : `<tr><td colspan="7" class="empty">고친 기록이 없습니다.</td></tr>`) + `</tbody>`;
    if(fixEd>=0){ const i=$('#fixWhyIn'); if(i){ i.focus(); i.select(); } } }
  //  근태 줄 rid 의 log 에서 그 고침(at + by)을 찾아 바꿈 · 그날 기록(days[d].fix)의 사유도 같으면 같이
  async function fixPut(f, fn, what){ try{ const next=await putRow(f.rid, '근태', h=>{ if(!h) return null; const g=(h.log||[]).find(x=>x.fix && x.at===f.at && x.by===f.by); if(!g) return null;
        const r=(h.days||{})[f.d]; fn(g.fix, r && r.fix && r.fix.why===g.fix.why ? r.fix : null);
        h.log=[...(h.log||[]), {at:new Date().toISOString(), by:me, what:`고침 사유 ${what} (${md(f.d)})`}].slice(-200); return h; }, `근태 ${f.name} · 고침 사유 ${what}`);
      if(!next){ toast('그사이 바뀌었습니다. 다시 열어 주세요.'); }
      else toast('저장했습니다');
      fixAll=fixRows(ym); fixEd=-1; fixDraw(); render(); }
    catch(e){ toast(errMsg(e)); } }
  $('#fixTbl').addEventListener('click', async e=>{ const b=e.target.closest('button'); if(!b || !isAdm()) return; const ds=b.dataset;
    if(ds.fxed){ fixEd=+ds.fxed; fixDraw(); return; }
    if(ds.fxsave){ const f=fixAll[+ds.fxsave], v=($('#fixWhyIn').value||'').trim(); if(!v){ $('#fixWhyIn').focus(); return; } if(v===(f.why||'')){ fixEd=-1; fixDraw(); return; }
      b.disabled=true; await fixPut(f, (x, r)=>{ x.ed={at:new Date().toISOString(), by:me, was:x.why||''}; x.why=v; x.kind=(fixReasons().includes(v) ? v : '기타'); if(r) r.why=v; }, `「${f.why||'-'}」 → 「${v}」`); return; }
    if(ds.fxdel){ const f=fixAll[+ds.fxdel]; if(!(await ask(`${md(f.d)} ${show(f.name)} 고침 사유 「${f.why||'-'}」를 지울까요?`, '지우기'))) return;
      await fixPut(f, (x, r)=>{ x.del={at:new Date().toISOString(), by:me}; if(r) r.del=x.del; }, `지움 「${f.why||'-'}」`); } });
  $('#fixTbl').addEventListener('keydown', e=>{ if(e.target.id!=='fixWhyIn') return;
    if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); const s=$('#fixTbl [data-fxsave]'); s && s.click(); }
    else if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); fixEd=-1; fixDraw(); } });
  $('#fixListBtn').onclick = () => { if(!isAdm()) return; fixAll=fixRows(ym); fixEd=-1; $('#fixTitle').textContent=`${+ym.slice(5)}월 근태 고침 사유`;
    const names=[...new Set(fixAll.map(f=>f.name))], kinds=[...new Set(fixAll.map(f=>f.kind).filter(Boolean))];
    $('#fixWho').innerHTML=`<option value="">근무자 모두</option>${names.map(n=>`<option value="${esc(n)}">${esc(show(n))}</option>`).join('')}`;
    $('#fixKind').innerHTML=`<option value="">사유 모두</option>${kinds.map(k=>`<option value="${esc(k)}">${esc(k)}</option>`).join('')}`;
    fixDraw(); openM('#fixModal'); };
  $('#fixWho').onchange = fixDraw; $('#fixKind').onchange = fixDraw;

  // ---------- 수정 기록 ----------
  //  「되돌리기」는 2026-12-05 없앰(운영팀 「되돌리기 버튼은 없애줘」) — 예전에 되돌린 줄(undone)은 「되돌림」 표시만 남음
  //  mvOf = 옮김 줄에서 누가 · 어디서 · 어디로 (사람 고르기 · 옮김 사유로 휴가 넣기가 읽음) · 예전 기록(mv 없음)은 글(what)에서 읽음
  const MDR='(\\d+)\\/(\\d+)\\([^)]\\)';
  const logT = g => { const t=new Date(g.at); return isNaN(t) ? String(g.at||'') : `${opsYmd(t).slice(5).replace('-','/')} ${String(t.getHours()).padStart(2,'0')}:${String(t.getMinutes()).padStart(2,'0')}`; };
  function mvOf(g){ if(g.mv) return g.mv; const w=String(g.what||''); let m;
    const nm = v => { const A=[...new Set([...(W.staff||[]), ...Object.values(W.cells||{}).flatMap(o=>Object.values(o||{}).flat().map(x=>x && x.s))].filter(Boolean))];
        return A.find(n=>n===v) || A.find(n=>show(n)===v) || ''; },
      dy = (mo, d, base) => mo ? `${ym.slice(0,4)}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}` : base,
      ps = v => v==='휴무' ? '' : (mpos().some(p=>p.name===v) ? '@'+v : null);   // '@이름' = 그 이름의 구분
    const mk = (s, fd, fp, td, tp, c, b) => { s=nm(s); if(!s || fp===null || tp===null || (b!==undefined && !(b=nm(b)))) return null; if(fd.slice(0,7)!==ym || td.slice(0,7)!==ym) return null; return {s, fd, fp, td, tp, ...(c ? {c:1} : {}), ...(b ? {b} : {})}; };
    if((m=w.match(new RegExp(`^맞바꿈 · (.+?) ${MDR} (.+?) ↔ (.+?) (?:${MDR} )?(.+)$`)))){ const fd=dy(m[2], m[3]); return mk(m[1], fd, ps(m[4]), dy(m[6], m[7], fd), ps(m[8]), 0, m[5]); }
    if((m=w.match(new RegExp(`^(.+?) · ${MDR} (.+?) 그대로 \\+ (?:${MDR} )?(.+)에도$`)))){ const fd=dy(m[2], m[3]); return mk(m[1], fd, ps(m[4]), dy(m[5], m[6], fd), ps(m[7]), 1); }
    if((m=w.match(new RegExp(`^(.+?) · ${MDR} (.+?) → (?:${MDR} )?(.+)$`)))){ const fd=dy(m[2], m[3]); return mk(m[1], fd, ps(m[4]), dy(m[5], m[6], fd), ps(m[7])); }
    return null; }
  //  「사유 고치기」 = 사유가 있는 줄(확정 뒤의 고침)만 · 내가 남긴 줄은 나 · 관리자(그 팀의 근태 관리자로 정해진 사람)는 남의 줄도 (2026-12-04 운영팀 「관리자는 그냥 다 수정 · 다른 사람의 사유도」)
  //   2026-12-05 확정 전에는 사유를 묻지 않게 되어 「확정 전 내 줄만」이던 것을 「사유가 있는 내 줄」로
  const logAdm = () => !!me && attAdm().includes(me);
  const canWhy = g => !!(W && g.reason && ((me && g.by===me) || logAdm()));
  //  사람 고르기 (2026-12-04 운영팀 「각 사람을 볼 수 있도록 드롭다운」) — 그 사람이 고친 줄 + 그 사람이 옮겨진 줄(맞바꿈 포함) · 「모두」
  let logWho='';
  $('#logTitle').insertAdjacentHTML('beforeend', `<select class="sy-sel in-head wk-lvwho" id="logWhoSel" aria-label="수정 기록 볼 사람"></select>`);
  $('#logWhoSel').addEventListener('change', e=>{ logWho=e.target.value; logDraw(); });
  const logHas = (g, n) => { if(g.by===n) return true; const v=mvOf(g); if(v) return v.s===n || v.b===n; return String(g.what||'').startsWith(show(n)+' ·'); };
  function logDraw(){ const L0=((W && W.log)||[]).slice().reverse();
    const NM=[...new Set([...L0.map(g=>g.by), ...L0.flatMap(g=>{ const v=mvOf(g); return v ? [v.s, v.b] : []; })].filter(Boolean))].sort((a,b)=>show(a).localeCompare(show(b),'ko'));
    if(logWho && !NM.includes(logWho)) logWho='';
    $('#logWhoSel').innerHTML=`<option value="">모두</option>`+NM.map(n=>`<option value="${esc(n)}"${n===logWho ? ' selected' : ''}>${esc(show(n))}</option>`).join('');
    const L=logWho ? L0.filter(g=>logHas(g, logWho)) : L0;
    $('#logTbl').innerHTML = `<thead><tr><th>일시</th><th>누가</th><th>무엇</th><th>사유</th><th></th></tr></thead><tbody>`
      + (L.length ? L.map(g=>{ const k=`data-at="${esc(g.at)}" data-by="${esc(g.by||'')}"`; return `<tr${g.undone ? ' class="wk-undone"' : ''}><td class="wk-nw">${esc(logT(g))}</td><td class="wk-nw">${esc(g.by||'')}</td><td>${esc(g.what||'')}${g.undone ? `<small>되돌림 · ${esc(logT(g.undone))}${g.undone.by && g.undone.by!==g.by ? ` · ${esc(g.undone.by)}` : ''}</small>` : ''}</td>`
          + `<td>${esc(g.reason||'')}${g.whyEd ? `<small>고침 · ${esc(logT(g.whyEd))} · ${esc(g.whyEd.by||'')}</small>` : ''}</td>`
          + `<td class="wk-nw wk-logb">${canWhy(g) ? `<button type="button" class="btn sm" data-why ${k}>사유 고치기</button>` : ''}</td></tr>`; }).join('')
        : `<tr><td colspan="5" class="empty">수정 기록이 없습니다.</td></tr>`) + `</tbody>`; }
  $('#logBtn').onclick = () => { logDraw(); openM('#logModal'); };
  const logRow = b => (W.log||[]).find(x=>x.at===b.dataset.at && (x.by||'')===b.dataset.by);
  //  사유 고치기 — 원래 줄의 사유를 바꾸고(예전 사유는 whyEd 에) · 새 줄 「사유 고침 · …」
  $('#logTbl').addEventListener('click', async e=>{ const b=e.target.closest('[data-why]'); if(!b || !W) return;
    const g=logRow(b); if(!g || !canWhy(g)) return;
    const r=await askWhy(`${g.what} · 지금 사유: ${g.reason}`); if(!r || r===g.reason) return;
    mchange(h=>{ const G=(h.log||[]).find(x=>x.at===g.at && (x.by||'')===(g.by||'')); if(!G) return false; G.whyEd={at:new Date().toISOString(), by:me, was:G.reason||''}; G.reason=r; }, `사유 고침 · ${g.what} (${g.reason} → ${r})`); });

  // ---------- 설정 (근무자 · 근무 자리 · 변경 사유) ----------
  let cd=null, cfgBase='';
  const cfgSnap = () => JSON.stringify(cd);
  const cfgDirty = () => $('#cfgSave').classList.toggle('dirty', cfgSnap()!==cfgBase);
  async function cfgOpen(){ await memP; const def = n => (cfg.staff||[]).find(s=>s.name===n)||{};
    //  구분 = 지금 보고 있는 달의 구분 (2026-12-02 운영팀 「설정에서 구분을 변경했을 때 캘린더에 바로바로」) · 근무자의 구분은 이름이 같은 그 달 구분으로 맞춤
    const P=clone(W ? mpos() : posList()), toM = id => { if(!id || P.some(p=>p.id===id)) return id||''; const nm=(posList().find(p=>p.id===id)||{}).name; return (P.find(p=>p.name===nm)||{}).id || id; };
    const DF=attDef();
    cd={attIn:DF.in, attOut:DF.out, staff:roster().map(n=>({name:n, show:def(n).show||'', pos:toM(def(n).pos), t:String(def(n).t||'')})), out:(cfg.out||[]).filter(n=>memNames.includes(n)), pos:P, reasons:reasons().slice()};
    $('#defIn').value=DF.in; $('#defOut').value=DF.out;
    cfgBase=cfgSnap(); cfgDraw(); showErr('#cfgErr', ''); SY.setWin($('#cfgModal')); SY.setShow($('#cfgModal'), 'time'); openM('#cfgModal'); }   // 사이드바 설정 창 (헌법 열둘)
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
    cfgDirty(); }
  $('#cfgModal').addEventListener('input', e=>{ const t=e.target, d=t.dataset; if(!cd) return;
    if(t.id==='defIn') cd.attIn=t.value; else if(t.id==='defOut') cd.attOut=t.value; else if(d.cs) cd.staff[+d.i][d.cs]=t.value; else if(d.cp!=null) cd.pos[+d.cp].name=t.value; else if(d.cw!=null) cd.reasons[+d.cw]=t.value; else return; cfgDirty(); });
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
    const ai=normHM(cd.attIn), ao=normHM(cd.attOut);
    if(!ai || !ao){ showErr('#cfgErr', '시각은 08:00 처럼 적어 주세요.'); $(ai ? '#defOut' : '#defIn').focus(); return; }
    if(tMin(ao)<=tMin(ai)){ showErr('#cfgErr', '퇴근 시각이 출근 시각보다 앞입니다.'); $('#defOut').focus(); return; }
    const D0=attDef(), defCh = ai!==D0.in || ao!==D0.out;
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
    try{ const next=await putRow(CFG, CFGT, h=>{ h=h||{}; return {...h, staff, out, pos, reasons:why, why5:1, attIn:ai, attOut:ao, log:[...(h.log||[]), {at:new Date().toISOString(), by:me, what:`설정 저장 (근무자 ${staff.length} · 자리 ${pos.length} · 사유 ${why.length}${defCh ? ` · 기본 출근 ${ai} · 퇴근 ${ao}` : ''})`}].slice(-200)}; }, '근무일정표 설정');
      cfg=next||cfg; closeM('#cfgModal', true); render(); toast('저장했습니다.');
      if(defCh && window.syAtt && window.syAtt.pull) window.syAtt.pull().catch(()=>{});
      if(posCh){ const what=[...M0.filter(p=>!pos.some(q=>q.id===p.id)).map(p=>`삭제 ${p.name}`), ...pos.filter(p=>!M0.some(q=>q.id===p.id)).map(p=>`추가 ${p.name}`), ...pos.filter(p=>M0.some(q=>q.id===p.id && q.name!==p.name)).map(p=>`${M0.find(q=>q.id===p.id).name} → ${p.name}`)];
        edit(h=>{ h.pos=clone(pos); }, `구분 (설정) · ${what.join(' · ') || '순서'}`); } }
    catch(e){ showErr('#cfgErr', errMsg(e)); }
    finally{ b.disabled=false; } };

  // ---------- 알림 (공통 업무 설정 줄 commondb · rules id 'work' {on, owner} — js/promo.js 「만료 알림」과 같은 방식) ----------
  //  + 휴가 · 근태 과업 (2026-12-03 운영팀 「알림에 더 추가 · 연차 · 대체휴무를 누르면 승인신청서(근태) · 출장을 누르면 출장 신청서 작성(넣은 날 마감) · 출장 품의서 작성(끝난 날 마감) · 구분은 근태 · 퇴근 찍기도 근태 구분 · 이 모든 내용은 꼭 알림에서 관리」)
  //   설정 줄 workcfg 의 lvTasks [{kind, t, due:'reg' 신청한 날 | 'd1p' 시작 전날 | 'd1' 시작 날 | 'd2p' 끝난 전날 | 'd2' 끝난 날}] (전날 둘은 2026-12-04 운영팀 「마감에 마감 전날」) (정하지 않았으면 LVT_DEF) · attOutTask (퇴근 찍기 과업 · false 면 끔 — js/opslib.js opsAttTasks 가 읽음)
  const ATT_CAT=SY_AUTO.listOf('lvt');   // 나의 할일 구분 (d.list) — 퇴근 찍기도 이 구분 탭에 (js/group/16-etc-tasks.js etcCatAllHTML)
  const LVT_DEF=[{kind:'연차', t:'승인신청서(근태)', due:'reg'}, {kind:'대체 휴무', t:'승인신청서(근태)', due:'reg'}, {kind:'출장', t:'출장 신청서 작성', due:'reg'}, {kind:'출장', t:'출장 품의서 작성', due:'d2'}, {kind:'출장', t:'유류비 지불증', due:'d2', go:'fuel'}];
  //  과업이 이어지는 곳 (go · 없으면 그 휴가 = work.html?open=) — 유류비 지불증 = 운영보조 「유류비 지불증」 화면 (2026-12-03 운영팀 「출장인 경우 유류비 지불증도 출장 마지막 날에 · 국내 출장에서는 당연히 필요」 · 휴가 신청에 국내 · 해외 구분이 없어 출장 모두) · 그 화면이 배포 사이트에서 가려져 있으면 과업을 만들지 않음
  //   유류비 = 그 사람 · 출장 끝난 날로 채운 새 운행 줄 (같은 trip 으로 저장한 줄이 있으면 그 줄을 엶 · 유류비 화면 세션이 정한 주소 2026-12-03)
  const LVT_GO={fuel:{page:'fuel.html', href:c=>`fuel.html?open=new&who=${encodeURIComponent(c.name)}&date=${c.d2}&trip=${encodeURIComponent(c.id)}`, src:'유류비'}};
  const lvtGo = x => x && (LVT_GO[x.go] ? x.go : /유류비/.test(String(x.t||'')) ? 'fuel' : '');   //  표에서 손으로 넣은 「유류비 …」 줄도 그 화면으로
  const lvtGoOff = x => { const g=LVT_GO[lvtGo(x)]; return !!g && typeof SY_DEV!=='undefined' && SY_DEV.off(g.page); };
  const LVT_DUE={reg:'신청한 날', d1p:'시작 전날', d1:'시작 날', d2p:'끝난 전날', d2:'끝난 날'};
  //  이미 표를 저장해 둔 곳에는 나중에 더한 처음 값(유류비 지불증)이 없으므로 한 번 더해 보임 — 알림에서 저장하면 lvtFuel 이 남아 뺀 것도 그대로 (2026-12-03)
  const lvtOf = () => !Array.isArray(cfg.lvTasks) ? LVT_DEF : cfg.lvtFuel || cfg.lvTasks.some(x=>lvtGo(x)==='fuel') ? cfg.lvTasks : [...cfg.lvTasks, ...LVT_DEF.filter(x=>x.go==='fuel')];
  let alOwn='', alBase='', lvtD=[], attOn=true;
  const cmHistOf = () => hist(CMID)||{};
  const cmRuleOf = () => ((cmHistOf().rules||[]).find(r=>r.id==='work')) || {};
  //  담당은 근무표 팀마다 따로 (2026-12-04 운영팀 「담당자는 팀마다 달라야 · 그 팀 소속이어야」): rules 'work' 의 ownerBy {팀 id: 이름} · 그 팀 값이 없으면 예전 하나뿐인 owner(팀 없음 근무표도 owner)
  //   후보 = 보고 있는 근무표 팀의 멤버만 · 한 명 · 다음 달 근무표 만들기 공통 업무도 팀마다 하나(js/portal.js · 열쇠 「YYYY-MM|팀 id」)
  function ownOf(R, t){ return t && R.ownerBy && Object.prototype.hasOwnProperty.call(R.ownerBy, t) ? String(R.ownerBy[t]||'') : String(R.owner||''); }
  const lvtClean = () => lvtD.map(x=>({kind:x.kind, t:String(x.t||'').trim(), due:x.due, ...(x.go ? {go:x.go} : {})})).filter(x=>x.t);
  const alSnap = () => JSON.stringify([$('#alOn').checked, SY.names(alOwn).join(','), lvtClean(), attOn, SY_AUTO.switchSnap($('#attSwBox'))]);   // 끝 = 「근태 알림」 켜기 · 끄기 (근무표 변경 · 퇴근 안 찍은 날 · 쉬는 날 출근 확인 — SY_AUTO · 2026-12-04)
  const alDirty = () => $('#alSave').classList.toggle('dirty', alSnap()!==alBase);
  const alPaintOwn = () => { $('#alOwnBox').innerHTML=SY.whoBtn({sel:SY.names(alOwn), names:memNames, only:memNames.filter(n=>inTeam(n, team||'')), outLab:'이 팀 밖', def:'없음 (공통 업무)', one:1, attrs:'data-alown="1"', cls:'wk-who sy-sel'}); };
  const lvtDraw = () => { $('#lvtTbl').innerHTML = `<colgroup><col class="k"><col><col class="d"><col class="x"></colgroup><thead><tr><th>휴가 종류</th><th>과업</th><th>마감</th><th></th></tr></thead><tbody>`
    + `<tr><td>근무일</td><td>퇴근 찍기</td><td>그날</td><td><label class="wk-lvton" title="퇴근 찍기 과업 켜기"><input type="checkbox" id="lvtAtt"${attOn ? ' checked' : ''}></label></td></tr>`
    + lvtD.map((x, i)=>`<tr><td>${esc(x.kind)}</td><td><input data-lvtt="${i}" value="${esc(x.t)}" maxlength="40" data-ime="ko" aria-label="과업 이름"></td><td><select data-lvtd="${i}" aria-label="마감">${Object.entries(LVT_DUE).map(([k, l])=>`<option value="${k}"${k===x.due ? ' selected' : ''}>${l}</option>`).join('')}</select></td><td><button type="button" class="wk-x" data-lvtx="${i}" title="빼기" aria-label="빼기">×</button></td></tr>`).join('')
    + `</tbody>`; };
  function alBtnText(){ const R=cmRuleOf(); SY.bell($('#alBtn'), {off:R.on===false, title:R.on===false ? '다음 달 근무표 만들기 알림 (꺼짐)' : `다음 달 근무표 만들기 알림 · 매월 마지막 주 월요일${SY.names(ownOf(R, team||'')).length ? ' · 담당 '+SY.names(ownOf(R, team||'')).join(', ') : ''}`}); }   // 종 아이콘 「알림」 (공통 단추 · 헌법 스물둘)
  function alList(){   // 알림 날짜 표 — 「다음 달 근무표 만들기」 항목 안 (2026-12-04 운영팀 「알림 일정은 없애고 하나로」 · 저장하는 값은 그대로 commondb rules 'work')
    const on=$('#alOn').checked, done=(cmHistOf().done||{}).work||{}, base=today.slice(0,7);
    const L=on ? [0,1,2].map(k=>{ const m=opsYmAdd(base, k), due=opsWorkLastMon(m), nx=opsYmAdd(m, 1), d=done[nx]; return {due, nx, st: opsWorkAllFixed(items, nx) ? '확정됨' : d ? (d.to ? '배정' : '끝냄') : due<=today ? '나감' : '예정', to: d && d.to ? d.to : (SY.names(alOwn).join(', ') || '공통 업무')}; }) : [];
    $('#alList').innerHTML = `<thead><tr><th>알림 날짜</th><th>근무표</th><th>받는 곳</th></tr></thead><tbody>`
      + (L.length ? L.map(a=>`<tr><td>${esc(SY.dateDisp(a.due))}</td><td>${esc(ymLab(a.nx))}</td><td>${esc(a.to)}<small>${a.st}</small></td></tr>`).join('') : `<tr><td colspan="3" class="empty">알림이 꺼져 있습니다.</td></tr>`) + `</tbody>`; }
  $('#alBtn').onclick = async () => { const b=$('#alBtn'); b.disabled=true; try{ const j=await SY.list(); items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]); cfg=hist(CFG)||cfg; }catch(_){} b.disabled=false;
    const R=cmRuleOf(); $('#alOn').checked=R.on!==false; alOwn=ownOf(R, team||''); alPaintOwn();
    lvtD=lvtOf().map(x=>({...x})); attOn=cfg.attOutTask!==false; $('#lvtKind').innerHTML=OPS_LV_KINDS.map(k=>`<option>${esc(k)}</option>`).join(''); $('#lvtTitle').value=''; $('#lvtDue').value='reg'; lvtDraw();
    $('#attSwBox').innerHTML=SY_AUTO.switchHTML(['attsch','attmiss','attoff'], items);
    showErr('#alErr', ''); alBase=alSnap(); alDirty(); alList(); SY.setWin($('#alModal'), {alerts:['work','lvt','attsch','attmiss','attoff']}); SY.setShow($('#alModal'), 'set'); openM('#alModal'); };   // 사이드바 설정 창 (헌법 열둘)
  $('#alOn').addEventListener('change', ()=>{ alDirty(); alList(); });
  $('#attSwBox').addEventListener('change', ()=>alDirty());
  $('#lvtTbl').addEventListener('input', e=>{ const d=e.target.dataset; if(d.lvtt!=null){ lvtD[+d.lvtt].t=e.target.value; alDirty(); } });
  $('#lvtTbl').addEventListener('change', e=>{ const t=e.target, d=t.dataset; if(d.lvtd!=null) lvtD[+d.lvtd].due=t.value; else if(t.id==='lvtAtt') attOn=t.checked; else return; alDirty(); });
  $('#lvtTbl').addEventListener('click', e=>{ const b=e.target.closest('[data-lvtx]'); if(!b) return; lvtD.splice(+b.dataset.lvtx, 1); lvtDraw(); alDirty(); });
  const lvtAddNow = () => { const t=$('#lvtTitle').value.trim(); if(!t){ showErr('#alErr', '과업 이름을 적어 주세요.'); $('#lvtTitle').focus(); return; }
    lvtD.push({kind:$('#lvtKind').value, t, due:$('#lvtDue').value}); $('#lvtTitle').value=''; showErr('#alErr', ''); lvtDraw(); alDirty(); };
  $('#lvtAdd').onclick = lvtAddNow;
  $('#lvtTitle').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); lvtAddNow(); } });
  document.addEventListener('sy-who', e=>{ if(e.detail.ds.alown==null || $('#alModal').hidden) return; alOwn=e.detail.list.join(', '); alPaintOwn(); alDirty(); alList(); });
  $('#alSave').onclick = async () => { if(alSnap()===alBase){ closeM('#alModal'); return; } const B=JSON.parse(alBase), on=$('#alOn').checked, owner=SY.names(alOwn).join(', '), L=lvtClean(), b=$('#alSave'); b.disabled=true;
    try{ if(on!==B[0] || SY.names(alOwn).join(',')!==B[1]){ const what=`다음 달 근무표 만들기 알림 ${on?'켜짐':'꺼짐'} · ${team ? teamLab(team)+' ' : ''}담당 ${owner||'없음'} (근무일정표 화면)`; const tt=team||'';
        await putRow(CMID, CMTYPE, h=>{ h=h||{}; const rules=(Array.isArray(h.rules)?h.rules:[]).map(r=>({...r})), i=rules.findIndex(r=>r.id==='work'), nr={...(i>=0 ? rules[i] : {id:'work', sys:1}), on}; if(tt) nr.ownerBy={...(nr.ownerBy||{}), [tt]:owner}; else nr.owner=owner;
          if(i>=0) rules[i]=nr; else rules.push(nr); return {...h, rules, log:[...(h.log||[]), {at:new Date().toISOString(), by:me, what}].slice(-200)}; }, `공통 업무 알림 · 다음 달 근무표 만들기 알림 ${on?'켜짐':'꺼짐'}`); }
      if(JSON.stringify([L, attOn])!==JSON.stringify([B[2], B[3]])){ const what=`휴가 · 근태 과업: ${L.map(x=>`${x.kind} ${x.t}(${LVT_DUE[x.due]})`).join(' · ') || '없음'} · 퇴근 찍기 ${attOn ? '켜짐' : '꺼짐'}`;
        const next=await putRow(CFG, CFGT, h=>{ h=h||{}; return {...h, lvTasks:L, lvtFuel:true, attOutTask:attOn, log:[...(h.log||[]), {at:new Date().toISOString(), by:me, what}].slice(-200)}; }, '근무일정표 설정 · 휴가 · 근태 과업'); if(next) cfg=next; }
      if(SY_AUTO.switchSnap($('#attSwBox'))!==B[4]) await SY_AUTO.switchSave($('#attSwBox'), '근무일정표 화면');
      closeM('#alModal', true); alBtnText(); render(); toast('저장했습니다.'); }
    catch(e){ showErr('#alErr', errMsg(e)); }
    finally{ b.disabled=false; } };

  // ---------- 창 열고 닫기 · 확인 ----------
  function openM(id){ const M=$(id); M.hidden=false; const p=M.querySelector('.panel'); if(p) p.focus(); }
  function closeM(id, force){ const M=$(id); if(M.hidden) return; if(id==='#whyModal' && !force && whyDone){ const f=whyDone; whyDone=null; f(null); } M.hidden=true; }
  let askDone=null;
  function ask(msg, yes){ return new Promise(ok=>{ askDone=ok; $('#askMsg').textContent=msg; $('#askYes').textContent=yes||'확인'; openM('#askModal'); $('#askYes').focus(); }); }
  const askEnd = v => { const f=askDone; askDone=null; $('#askModal').hidden=true; f && f(v); };
  //  2026-12-03 운영팀 「근무 규칙을 바꿔도 캘린더에 적용이 안 돼」: js/common.js 의 SY.ask 가 페이지를 다 읽은 뒤(DOMContentLoaded) 같은 단추의 onclick 을 덮어써서
  //   이 화면의 확인 창(다시 채우기 · 확정 · 휴가 취소 · 구분 삭제 …)이 「예」를 눌러도 닫히기만 했음 → onclick 대신 addEventListener (SY.ask 쪽은 할 일이 없을 때 창만 닫으므로 같이 돌아도 됨)
  $('#askYes').addEventListener('click', () => askEnd(true)); $('#askNo').addEventListener('click', () => askEnd(false));
  document.querySelectorAll('.pmodal .win-x').forEach(x=>{ x.onclick = () => closeM('#'+x.closest('.pmodal').id); });
  document.addEventListener('keydown', e=>{ if(e.key!=='Escape') return; if(document.querySelector('.whopop:not([hidden])')) return;
    if(!$('#askModal').hidden){ askEnd(false); return; }
    const open=[...document.querySelectorAll('.pmodal')].filter(m=>!m.hidden && m.id!=='askModal').pop(); if(open){ e.preventDefault(); closeM('#'+open.id); } });

  // ---------- 누르기 ----------
  document.addEventListener('click', e=>{ const t=e.target;
    if(t.closest('#makeBtn') || t.closest('#ruleBtn')){ ruleOpen(); return; }
    if(t.closest('#cfgBtn')){ cfgOpen(); return; }
    if(t.closest('#prevM') || t.closest('#nextM')){ ym=opsYmAdd(ym, t.closest('#prevM') ? -1 : 1); if(loaded) team=pickTeam(); W=wOf(); medit=false; selDay=''; urlSet(); render(); load(); return; }
    const pe=t.closest('[data-posedit]'); if(pe){ pgOpen(+pe.dataset.posedit); return; }
    if(t.closest('#posAddG')){ pgOpen(null); return; }
    const de=t.closest('[data-dayedit]'); if(de){ dayOpen(de.dataset.dayedit); return; }
    { const ck=t.closest('.wk-chip[data-tm]'); if(ck && !t.closest('[data-mdel]')){ if(W) chipOpen(ck); return; } }   // 근무 자리 이름표 누르기 = 그날 출퇴근 시각 창 (2026-12-04 · 끌어 옮기기는 그대로)
    if(t.closest('.wk-g .wk-chip')) return;   // 휴무 줄 이름표 = 아무것도 안 함 (2026-12-02 밤 · 끌어 놓기만)
    const sd=t.closest('[data-sel]'); if(sd){ selDay=sd.dataset.sel; render();
      if(!MOB.matches && !matchMedia('(min-width:1280px)').matches){ const A=$('#attPanel'); if(A.getBoundingClientRect().top>innerHeight*0.6) A.scrollIntoView({behavior:'smooth', block:'start'}); return; }   // 두 열이 안 되는 폭: 아래 2열로
      const D=$('.wk-mday'); if(D && D.getBoundingClientRect().top>innerHeight*0.6) D.scrollIntoView({behavior:'smooth', block:'start'}); return; }
    if(t.closest('#meditBtn')){ medit=!medit; render(); return; }
    const ao=t.closest('[data-atopen]'); if(ao && window.syAtt){ window.syAtt.open(ao.dataset.atopen, selDay); return; }
    const md0=t.closest('[data-mdel]'); if(md0){ moveChip({day:selDay, pos:md0.dataset.mdel, s:md0.dataset.s}, {day:selDay, pos:''}, false); return; } });
  document.addEventListener('change', e=>{ const s=e.target.closest && e.target.closest('[data-madd]'); if(!s || !s.value) return; const n=s.value; s.value='';
    moveChip({day:selDay, pos:'', s:n}, {day:selDay, pos:s.dataset.madd}, false); });
  document.addEventListener('keydown', e=>{ const ck=e.target.closest && e.target.closest('.wk-chip[data-tm]'); if(ck && W && (e.key==='Enter' || e.key===' ')){ e.preventDefault(); chipOpen(ck); } });   // 키보드로 이름표 → 그날 시각
  MOB.addEventListener ? MOB.addEventListener('change', render) : MOB.addListener(render);

  // ---------- 시작 ----------
  const paintMemList = () => { $('#memList').innerHTML=memNames.map(n=>`<option value="${esc(n)}">`).join(''); };
  const memP = SY.call({action:'members'}).then(j=>{ memNames=[...new Set((j.members||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko')); paintMemList(); }).catch(()=>{});
  memP.then(()=>admPaint());   // 근태 관리자 드롭다운에 멤버 목록
  render(); load();
  //  머리줄(초록 띠) 높이 → --wk-hd: 캘린더 요일 줄 · 2열 상자가 그 바로 아래에 따라붙음 (2026-12-02 · 글자 크기 · 폭이 바뀌어도)
  //  + 캘린더 제목 줄(달 이동 · 단추) 높이 → --wk-th: 요일 줄이 그 아래에 (PC 만 · 휴대폰은 제목 줄이 붙지 않음)
  const hdEl=document.querySelector('body > header'), thEl=$('.wk-panel h2.wk-title'), hdSet=()=>{ const S=document.documentElement.style; S.setProperty('--wk-hd', (hdEl ? hdEl.offsetHeight : 0)+'px'); S.setProperty('--wk-th', (thEl && !MOB.matches ? thEl.offsetHeight : 0)+'px'); };
  hdSet(); if(window.ResizeObserver){ const ro=new ResizeObserver(hdSet); if(hdEl) ro.observe(hdEl); if(thEl) ro.observe(thEl); } addEventListener('resize', hdSet);
  document.addEventListener('sy-att', ()=>load());   // 근태 창에서 찍거나 고치면 2열도 바로
  document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible' && ![...document.querySelectorAll('.pmodal')].some(m=>!m.hidden)) load(); });
  setInterval(()=>{ if(document.visibilityState==='visible' && !drag && ![...document.querySelectorAll('.pmodal')].some(m=>!m.hidden)) load(); }, 60000);
})();
