// ▣ js/work/01-base-load-draw.js — 근무일정표(work.html)의 바탕 — 파일 전체가 한 묶음 (function(){ … })() 이고 여기서 열림: 머리말(저장 모양) · 상태 · 도구 · 받기 · 저장 · 그리기(달력 표 · 휴대폰 · 불러오는 동안) · 2열 출퇴근 기록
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
  const DOWS=[1,2,3,4,5,6,0], DN=SY.DOW, CDOWS=[0,1,2,3,4,5,6];   // CDOWS = 캘린더 요일 순서 — 일요일부터 (2026-12-02 운영팀 「캘린더를 일월화수목금토 이 순서로」) · 근무 규칙 표는 DOWS(월 ~ 일) 그대로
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
  const teamLab = t => t ? (opsTeamName(teamH, t) || ((((rowsOf(ym).find(r=>r.team===t))||{}).W)||{}).teamName || '지운 팀') : '전체';
  //  2026-12-09 운영팀 「전체 팀에서 다 공유」: 근무표는 팀 없는 줄(workYYYYMM) 하나를 모든 팀이 같이 봄(근무자 = 멤버 모두) — 이미 만든 팀별 근무표는 그 달에 한해 드롭다운으로 계속 열리고 · 팀 근무표를 새로 만드는 길은 없앰
  const WM = () => hist(OPS_WM_ID)||{};   // 근무 기본 (팀 · 멤버의 기본 구분 · 근무유형 · 근무 요일 — js/opslib.js · js/workmem.js)
  //  근무표를 쓰는 팀 = 어느 달이든 근무표를 만든 적이 있는 팀 (2026-12-03 운영팀 「모든 팀에 대해서 다 근무 일정표를 넣지는 않을거야」 — 드롭다운에는 이 팀들만 · 새 팀은 「＋ 팀 근무표 만들기」)
  const usedTeams = () => { const S=new Set(); items.forEach(it=>{ const m=!it.deleted && String(it.id||'').match(/^work\d{6}(t[a-z0-9]+)$/); if(m) S.add(m[1]); }); return S; };
  //  이 달 드롭다운의 팀 = 근무표를 쓰는 팀(팀 목록 순서) + 이 달 근무표가 남은 지운 팀 + 팀 없음(이 달에 그 줄이 있거나 팀을 하나도 정하지 않았으면)
  const teamIds = () => { const R=rowsOf(ym), T=TEAMS().map(t=>t.id).filter(id=>R.some(r=>r.team===id)); R.forEach(r=>{ if(r.team && !T.includes(r.team)) T.push(r.team); }); T.unshift(''); return T; };   // 전체 + 이 달에 예전 팀별 근무표가 남은 팀
  //  이 달에 아직 근무표가 없는 팀 (만들기 창의 팀 고르기)
  const freeTeams = () => [];   // 팀 근무표를 새로 만들지 않음 (2026-12-09)
  function pickTeam(){ return '';   // 2026-12-09 운영팀 「팀이 아니라 전체가 하나로 나오니 팀에 대한 드롭다운을 없애고」: 늘 전체 근무표 (예전 팀별 줄은 지우지 않고 남음)
    const T=teamIds(), R=rowsOf(ym); if(team!=null && T.includes(team)) return team; if(R.some(r=>!r.team)) return '';   // 전체 근무표가 있으면 그것
    const mineL=opsTeamsOf(teamH, me), mine=mineL[0]||'', withMe=R.filter(r=>(r.W.staff||[]).includes(me)); if(withMe.length) return (withMe.find(r=>mineL.includes(r.team))||withMe[0]).team;
    { const m2=mineL.find(x=>T.includes(x)); if(m2) return m2; } const has=T.find(t=>R.some(r=>r.team===t)); if(has!=null) return has;
    return T.length ? T[0] : (mine || (TEAMS()[0]||{}).id || ''); }
  const teamPaint = () => { const s=$('#teamSel'), T=teamIds(); if(team!=null && !T.includes(team)) T.push(team);
    s.innerHTML=T.map(t=>`<option value="${esc(t)}"${t===team?' selected':''}>${esc(teamLab(t))}</option>`).join('') + (loaded && freeTeams().length ? '<option value="__new">＋ 팀 근무표 만들기</option>' : '');
    s.hidden = true; };   // 팀 드롭다운 없앰 (2026-12-09)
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
  //  한 주 보기 (2026-12-12 운영팀 「1열에는 한 주만 · 버튼으로 그 다음주로」): PC 캘린더 = 고른 날(selDay)이 든 주(일 ~ 토) 하나 · 주 단추(‹ ›)는 고른 날을 7일씩 옮김 — 달이 바뀌면 그 달 근무표로
  //   다른 달에 걸친 날은 그 달 근무표를 읽어 보이기만(끌기 · 고치기 없음 · 날짜를 누르면 그 달로) · 휴대폰은 예전대로 한 달 달력(단추 = 달)
  const addD = (d, n) => { const x=new Date(d+'T00:00'); x.setDate(x.getDate()+n); return opsYmd(x); };
  const weekOf = d => { const s=addD(d, -dowOf(d)); return CDOWS.map((_, i)=>addD(s, i)); };
  const wkLab = () => { const L=weekOf(selDay), a=L[0], b=L[6]; return `${a.slice(0,4)===today.slice(0,4) ? '' : `${+a.slice(0,4)}년 `}${+a.slice(5,7)}월 ${+a.slice(8)}일 ~ ${a.slice(0,7)===b.slice(0,7) ? '' : `${+b.slice(5,7)}월 `}${+b.slice(8)}일`; };
  const toast = m => SY.toast(m, 2400);   // 공통 알림 (js/common.js · 칸 #toast 의 class on · 2.4초)
  const setSt = m => { $('#st').textContent=m||''; };
  const errMsg = e => e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||'');
  const showErr = (id, m) => { const p=$(id); p.textContent=m||''; p.hidden=!m; };
  const clone = o => JSON.parse(JSON.stringify(o));
  //  하루 휴가(연차 등 · 반차 · 반반차가 아닌 것)인 사람은 그날 자리에서 빼고 휴무 줄에 보임 — 근무표 자료는 그대로 · 취소하면 제자리 (2026-12-02 운영팀 「연차가 되면 휴무로 자동으로 · 실제 그날 근무는 아니니까」)
  //  집계의 근무일(분모) · 출퇴근 상자의 근무 예정도 이것을 따름. LVA = 휴가 목록(render 마다 새로)
  let LVA=[];
  //  tripPart = 그날 출장이 근무 시간(effOf)을 다 덮지 않음 → 하루 휴가로 치지 않고 근무 칸에 남김 (2026-12-12 출장 시간)
  const tripPart = (x, n, d) => { if(!x || x.kind!=='출장') return false; const S=opsTripSpan(x, d), E=effOf(n, d); return tMin(S.a)>tMin(E.in) || tMin(S.b)<tMin(E.out); };
  const lvFullOf = (x, n, d) => !!x && !OPS_LV_HALF.includes(x.kind) && !tripPart(x, n, d);
  const fullLv = (n, d) => lvFullOf(opsLeaveOn(LVA, n, d), n, d);
  //  「내 팀만」 (2026-12-12 운영팀 「팀장님이 자신의 팀원들이 누가 어떻게 오는지 볼 수 있게 · 체크박스」): 켜면 화면(표 · 휴무 줄 · 2열 근무자 · 휴대폰)에 나와 내 팀(여럿이면 모두) 사람만 보임
  //   보이는 것만 거름 — 근무표 자료 · 저장은 그대로 · 이 브라우저에 기억(wk.mineOnly) · 내가 아무 팀에도 없으면 칸을 숨기고 모두 보임
  let mineOnly = SY.readJSON('wk.mineOnly', 0)===1;
  //  팀마다 확정 (2026-12-19 운영팀 「확정 버튼은 내 팀에 대해서만 · 한 팀은 확정인데 다른 팀은 안 확정인 경우에 대응 · 어느 팀이 확정을 눌렀는지 표시」)
  //   저장 = 근무표 줄의 fixedT {팀 id:{at, by}} · 예전 fixed(표 전체 확정)는 모든 팀 확정으로 봄 · 사람은 자기 팀 중 하나라도 확정이면 「확정」(팀이 없는 사람 = 모든 팀이 확정일 때)
  //   확정 뒤에만 묻는 사유도 고치는 사람의 팀으로 가림(구분 · 날 이름 · 근무 규칙처럼 사람이 정해지지 않은 고침은 어느 팀이라도 확정이면 사유)
  const fixT = t => (W && W.fixed) || ((W && W.fixedT)||{})[t] || null;
  const allTeams = () => TEAMS().map(t=>t.id);
  const fixOfName = n => { const T=opsTeamsOf(teamH, n); if(T.length) return T.some(t=>!!fixT(t)); const A=allTeams(); return !!(W && W.fixed) || (A.length>0 && A.every(t=>!!fixT(t))); };
  const anyFix = () => !!(W && (W.fixed || Object.keys(W.fixedT||{}).length));
  const needWhy = names => { const L=(names||[]).filter(Boolean); return L.length ? L.some(fixOfName) : anyFix(); };
  const myFixTeams = () => { const M=opsTeamsOf(teamH, me).filter(t=>allTeams().includes(t)); return M.length ? M : allTeams(); };   // 내 팀(팀이 없는 사람 · 관리자 = 모든 팀)
  const mineOn = () => mineOnly && !!me && opsTeamsOf(teamH, me).length>0;
  //  멤버 「근무표에 넣지 않음」(근무 기본 by[이름].off · 2026-12-12 운영팀 「이렇게 체크된 사람은 바로 빠지게」): 이미 만든 달에서도 칸 · 휴무 줄 · 2열에 보이지 않음 — 보이는 것만 거름(저장된 이름표는 그대로 · 풀면 다시 보임)
  //   팀 기본이 「넣지 않음」이고 자기 구분이 없는 멤버도 같음(멤버 칸에 「근무표에 넣지 않음」으로 보이는 사람) · 구분을 지정받으면 다시 보임 — js/opslib.js opsWmOff
  const memOff = n => opsWmOff(WM(), teamH, n);
  const anyOff = () => ((W && W.staff)||[]).some(memOff);
  //  이름표를 눌러 근무 · 휴가 · 출장을 넣고 고치는 사람 (2026-12-17 운영팀 「근태 관리자가 아닌 사람은 본인만 · 근태 관리자는 자신이 속한 팀만 · 1열 주간 캘린더도 동일」): 본인 · 관리자(직책) · 이 근무표의 근태 관리자 중 그 사람과 같은 팀에 든 사람
  const sameTm = n => { const M=opsTeamsOf(teamH, me); return opsTeamsOf(teamH, n).some(t=>M.includes(t)); };
  //  근태 관리자와 그 사람이 둘 다 팀이 없으면 같은 팀으로 봄 — 팀이 없는 근태 관리자도 팀이 없는 사람의 이름표를 고칠 수 있게 (2026-12-27 운영팀 · 전체 QA 질문)
  const noTm2 = n => !opsTeamsOf(teamH, me).length && !opsTeamsOf(teamH, n).length;
  const canMan = n => !!me && (n===me || SY_TEAM.admin() || (wmOk() && (sameTm(n) || noTm2(n))));
  //  멤버관리에 있는 사람만 (2026-12-18 운영팀 「멤버관리에 있는 사람만 넣어지도록」 · 12-17 의 「지난 날은 남김」을 바꿈): 멤버 목록(memNames · 지워진 줄 빼고 · 앞뒤 빈칸 없앤 이름)에 없는 사람은
  //   근무일정표(1열 · 2열 · 휴대폰 · 이웃 달 칸) · 월별 근태 관리(화면 · 엑셀) 어디에서도, 지난 날 · 지난 달도 보이지 않음 — 판단은 이 한 줄(gone)
  //   저장된 근무표 · 근태 줄은 고치지 않음(보이는 것만 거름 · 저장은 늘 저장된 줄을 사람마다 고침 → 숨긴 사람 자료는 그대로 · 멤버를 다시 넣으면 다시 보임) · 멤버 목록을 아직 못 받았거나 못 받으면(빈 목록) 거르지 않음
  const gone = n => memNames.length>0 && !!n && !memNames.includes(String(n).trim());
  const myT = n => { if(gone(n) || memOff(n)) return false; if(!mineOn()) return true; if(n===me) return true; const M=opsTeamsOf(teamH, me); return opsTeamsOf(teamH, n).some(t=>M.includes(t)); };
  //  멤버관리와 맞추기 (2026-12-17 운영팀 「멤버관리에서 없앤 사람들이 아직 근무 일정표에 남아있어」): 근무표는 그 달 근무자 · 칸의 이름표를 그 달 줄(W.staff · W.cells)에 따로 적어 두므로
    //  멤버관리에서 빼도 그 줄은 그대로였음 → 그리기 때 멤버 목록(memNames · 화면을 열 때 · 다시 받을 때 새로 받음)에 없는 사람은 보이지 않음(2026-12-18 부터 지난 날도 — 위 gone)
    //   저장된 근무표는 고치지 않음(보이는 것만 거름 · 멤버를 다시 넣으면 다시 보임) · 멤버 목록을 못 받았으면(빈 목록) 거르지 않음
    //   멤버관리에서 새로 넣은 사람(근무 기본에 구분이 있고 · 「근무표에 넣지 않음」 · 설정에서 뺀 사람 · 이 달에 × 로 뺀 사람이 아님)은 오늘 · 앞날의 휴무 줄 · 고르기 목록에 보임 → 끌어서 넣으면 그 달 근무자가 됨
  const fut = d => !!d && d>=today;
  //  멤버관리 유효기간 (2026-12-19 운영팀 「유효기간이 2026-12-31 이면 근무일정표에 1월부터는 안 나와야지」): 팀 설정 teamdb 의 until {이름:'YYYY-MM-DD'} — 그 날 뒤의 날은 근무 칸 · 휴무 줄 · 이웃 달 칸 어디에도 그리지 않음(근무표 자료는 그대로)
  const untilOut = (n, d) => { const v=String(((teamH && teamH.until)||{})[String(n||'').trim()]||''); return /^\d{4}-\d{2}-\d{2}$/.test(v) && !!d && d>v; };
  const anyUntil = () => !!(teamH && teamH.until && Object.keys(teamH.until).length);
  const goneAny = () => ((W && W.staff)||[]).some(gone) || Object.values((W && W.cells)||{}).some(C=>Object.values(C||{}).some(L=>(L||[]).some(x=>x && x.s && gone(x.s))));
  const newcomers = () => { if(!W || !memNames.length) return []; const S=new Set(W.staff||[]), out=new Set([...(cfg.out||[]), ...(W.ruleOut||[])]);
    return memNames.filter(n=>!S.has(n) && !out.has(n) && !SY_TEAM.isAcct(teamH, n) && !memOff(n) && !!opsWmPos(WM(), teamH, n)); };
  const staffOn = d => { const L=((W && W.staff)||[]); return fut(d) ? [...L.filter(n=>!gone(n)), ...newcomers()] : L.filter(n=>!gone(n)); };
  const cellsOf = d => { const C=(W && W.cells && W.cells[d]) || {}, g=goneAny(); if(!LVA.length && !mineOn() && !anyOff() && !g && !anyUntil()) return C;
    const o={}; for(const k in C) o[k]=(C[k]||[]).filter(x=>!(x && x.s && (fullLv(x.s, d) || !myT(x.s) || untilOut(x.s, d)))); return o; };
  //  근무 기간 (2026-12-04 운영팀 「몇일 이후로는 그 사람을 빼거나 몇일 이후로는 추가」): 그 달 규칙 rules[이름].d1 · d2 = 근무표에 드는 첫날 · 끝날 (비면 처음 · 끝까지) — 기간 밖의 날은 휴무 줄에도 안 보임
  const spanIn = (r, d) => !r || ((!r.d1 || d>=r.d1) && (!r.d2 || d<=r.d2));
  const spanOn = (n, d) => spanIn(((W && W.rules)||{})[n], d) && !untilOut(n, d);
  const offOf = d => {   // 캘린더 휴관일도 근무자 모두를 휴무 줄에 보임 — 휴관 중 출근하는 사람을 휴무에서 근무 칸으로 옮길 수 있게 (2026-12-05 운영팀)
    const C=cellsOf(d), on=new Set(Object.values(C).flat().map(x=>x && x.s)); return staffOn(d).filter(n=>!on.has(n) && spanOn(n, d) && myT(n)); };
  //  사람이 없는 구분 줄은 그리지 않음 (2026-12-15 운영팀 「특정한 구분에 사람이 없으면 그 행을 근무일정표에 없애줘 · 그 구분에 속해 있지만 근무일정표에는 필요 없는 사람일 수 있으니까」)
  //   줄을 보이는 때 = ① 그 달 그 구분 칸에 이름표가 하나라도 있음(휴가로 휴무 줄에 간 사람 포함 · 「넣지 않음」 · 내 팀만으로 안 보이는 사람은 뺌) ② 보이는 근무자 중 그 구분이 자기 구분인 사람이 있음(그 달 규칙의 요일 구분 · 기본 구분 → 근무 기본(자기 것 → 팀 기본))
  //   구분 목록 자체(설정 창 · 멤버관리 · 순서)는 그대로 — 그리기만 뺌 · 모든 줄이 비면 모두 보임(표가 통째로 비지 않게) · 돌려주는 것 = [{p, i}] (i = 그 달 구분 목록 mpos() 의 자리 — 구분 고치기 data-posedit 가 씀)
  function posVis(){ const P=mpos(), ok=id=>P.some(p=>p.id===id), use=new Set(), cs=(W && W.cells)||{};
    for(const d in cs){ if(d.slice(0,7)!==ym) continue; const C=cs[d]||{}; for(const k in C) if((C[k]||[]).some(x=>x && x.s && myT(x.s))) use.add(k); }
    const byName = id => { if(!id || ok(id)) return id||''; const nm=(posList().find(p=>p.id===id)||{}).name; return (P.find(p=>p.name===nm)||{}).id || ''; };
    const nowM = ym>=today.slice(0,7);   // 이번 달 · 앞 달은 멤버관리에서 뺀 사람을 빼고 새 사람을 더해 봄 (2026-12-17)
    (nowM ? staffOn(today>`${ym}-01` ? today : `${ym}-01`) : staffOn(`${ym}-01`)).filter(myT).forEach(n=>{ const r=((W && W.rules)||{})[n];
      if(r){ Object.values(byOf(r, ok)).forEach(v=>v && use.add(v)); if(ok(r.pos)) use.add(r.pos); }
      const v=byName(opsWmPos(WM(), teamH, n)); if(v) use.add(v); });
    const V=P.map((p, i)=>({p, i})).filter(x=>use.has(x.p.id)); return V.length ? V : P.map((p, i)=>({p, i})); }

  // ---------- 받기 · 저장 ----------
  //  o.auto = 저절로 다시 받기(20초마다 · 다른 창 · 다른 PC 에서 바뀜 — 07 조각 syncSoon): 받은 것이 지금과 같으면 다시 그리지 않고 · 받는 사이 창을 열었거나 끌기 시작했으면 버리고 조금 뒤 다시
    //  o.mem = 멤버 목록도 꼭 새로 (그 밖에는 15초 안에 받았으면 그대로 · memPull)
    let listSig='';
    const sigOf = L => L.length+'|'+L.map(x=>x.id+'~'+(x.updated||'')+(x.deleted ? 'x' : '')).join(',')+'|'+memNames.join(',');
    async function load(o){ o=o||{};
    try{ const [j]=await Promise.all([SY.list(), memPull(!!o.mem)]), L=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]), sig=sigOf(L);
      if(o.auto && loaded){ if(syncBusy()){ syncSoon(1500, o); return; } if(sig===listSig) return; }
      items=L; listSig=sig; }
    catch(e){ if(o.auto) return; if(!loaded){ $('#body').innerHTML=`<p class="err">${e.code==='bad_key' ? esc(SY.authFail()) : '불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.'}</p>`; } return; }
    //  ?open=lv… = 그 휴가 (나의 할일 「승인신청서(근태)」에서 · 그 달 · 그날을 고르고 목록에서 표시)
    const lvQ = qlv && opsLeaves(items).find(x=>x.id===qlv); if(lvQ){ ym=lvQ.d1.slice(0,7); selDay=lvQ.d1; }
    loaded=true; cfg=hist(CFG)||{}; teamH=hist(OPS_TEAM_ID); team=pickTeam(); W=wOf(); render();
    wmAskSoon();
    qlv='';   // 휴가 목록은 2026-12-12 없앰 — 그 휴가의 달 · 날을 고른 채로 열기만
    if(askOpen){ askOpen=false; }
    }
  //  근무유형을 아직 안 넣은 사람이 이 화면에 처음 들어오면 「내 근무유형」 창 (2026-12-09 운영팀 「사람마다 처음 입력할 때 넣을 거야」) — 한 번 띄운 뒤에는 이 브라우저 탭에서 다시 안 띄움 · 관리자 계정(여럿이 같이 씀)은 안 띄움
  let wmAsked=false;
  function wmFirst(){ if(wmAsked || !me || !window.SY_WM || SY_TEAM.isAcct(teamH||{}, SY.acct()||me) || opsWmType(WM(), teamH, me)) return; wmAsked=true;   // 팀 기본 근무유형이 있으면 묻지 않음 (2026-12-12)
    try{ if(sessionStorage.getItem('sy_wm_ask')===me) return; sessionStorage.setItem('sy_wm_ask', me); }catch(_){}
    if([...document.querySelectorAll('.pmodal')].some(m=>!m.hidden)) return; memP.then(()=>{ if(memNames.includes(me)) SY_WM.open({only:me}).catch(()=>{}); }); }
  document.addEventListener('sy-wm', ()=>{ load({mem:1}); });   // 근무 기본을 저장하면 다시 받음 → 바뀐 사람이 있으면 사람마다 반영할지 묻는 창 (wmAskSoon · 2026-12-15 — 예전 「이 달 전체를 다시 채울까요?」 를 바꿈)   // 근무유형을 저장하면 보고 있는 달 근무표도 근무유형대로 (묻고 나서)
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
        const at=new Date().toISOString(), lx={...(x||{})}; delete lx.many; delete lx.who;   // x.many = 여러 명 한꺼번에(사람마다 한 줄 · 같은 사유 · 2026-12-19)
        h.log=[...(h.log||[]), ...(x && x.many ? x.many.map(m=>({at, by:me, what:m.what, ...(reason ? {reason} : {}), mv:m.mv})) : [{at, by:me, what, ...(reason ? {reason} : {}), ...lx}])].slice(-300); return h; }, `근무일정표 ${ym} · ${what}`);
      if(next){ W=opsWorkNorm(next, cfg); setSt('저장됨'); setTimeout(()=>setSt(''), 1500);
        //  근무를 옮기거나 넣고 뺀 사람이 근태 관리자가 아니면 「근태 관리자에게 보고」 창 (2026-12-17 운영팀 「1열에서 드래그해서 고칠 때에도 근태 관리자가 아닌 다른 사람이 하면」 · 끌어 옮기기 · 2열 근무로 바꾸기 · 이름표 창 휴무 · js/att.js syAtt.report)
        if(x && x.mv && !wmOk() && window.syAtt && syAtt.report) syAtt.report(what); } else setSt('');
      render(); if(!$('#logModal').hidden) logDraw(); }
    catch(e){ setSt(''); toast(errMsg(e)); load(); } }
  //  확정 뒤에는 사유를 고른 뒤에만
  async function edit(fn, what, x){ const nm = x ? (x.many ? x.many.map(m=>m.mv && m.mv.s) : x.mv ? [x.mv.s, x.mv.b] : x.who) : null; if(needWhy(nm)){ const r=await askWhy(what); if(!r) return; return mchange(fn, what, r, x); } return mchange(fn, what, '', x); }

  // ---------- 그리기 ----------
  $('#mineOnly').addEventListener('change', e=>{ mineOnly=e.target.checked; SY.writeJSON('wk.mineOnly', mineOnly ? 1 : 0); render(); });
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
  function skGrid(){ const nP=Math.max(1, posList().length), wk=weekOf(selDay || today);
    return skBox('근무표를 불러오는 중', `<div class="wk-gw"><table class="wk-g"><colgroup><col class="wk-c0">${'<col>'.repeat(7)}</colgroup><thead><tr><th>구분</th>${wk.map((d, w)=>`<th class="${w===6?'sat':w===0?'sun':''}"><span class="wk-dl"><i>${DN[w]}</i>${+d.slice(8)}</span></th>`).join('')}</tr></thead><tbody>`
      + Array.from({length:nP}, (_, r)=>`<tr class="wk-pr"><th>${skB(60)}</th>${wk.map((d, c)=>`<td class="wk-cell">${skOn(r, c) ? `<span class="wk-sk-chip">${skB(100)}</span>` : ''}</td>`).join('')}</tr>`).join('')
      + `</tbody>`
      + `</table></div>`); }
  function skMob(){ const days=monthDays(ym), pad=dowOf(days[0]);
    return skBox('근무표를 불러오는 중', `<div class="wk-m"><div class="wk-mcal">${CDOWS.map(w=>`<span class="wk-mh${w===6?' sat':w===0?' sun':''}">${DN[w]}</span>`).join('')}${'<span></span>'.repeat(pad)}`
      + days.map(d=>{ const w=dowOf(d); return `<span class="wk-cd${w===6?' sat':w===0?' sun':''}"><b>${+d.slice(8)}</b>${skB(70, 'sm')}</span>`; }).join('') + `</div>`
      + `<div class="wk-mday"><div class="wk-mdh">${skB(40, 'lg')}</div><ul class="wk-ml">${Array.from({length:Math.max(1, posList().length)+1}, (_, i)=>`<li><span class="wk-mp">${skB(70)}</span><span class="wk-mn">${i%2 ? '' : `<span class="wk-sk-chip">${skB(100)}</span>`}</span></li>`).join('')}</ul></div></div>`); }
  const attF=new Set(['on', 'trip', 'off']);   // 2열 맨 위 필터 (2026-12-15 운영팀 「근무 시간 외 탭을 없애」 — 세 가지) — 고른 상태들(여러 개 · 처음은 모두)
  document.addEventListener('click', e=>{ const b=e.target.closest && e.target.closest('#attBody [data-scf]'); if(!b) return; const k=b.dataset.scf; attF.has(k) ? attF.delete(k) : attF.add(k); attPaint(); const n=$(`#attBody [data-scf="${b.dataset.scf}"]`); n && n.focus(); });
  const skAtt = () => skBox('근무자를 불러오는 중', `<div class="wk-scs">${[44, 44, 44].map(w=>`<span class="wk-sc wk-sk-sc">${skB(w)}</span>`).join('')}</div>`
    + `<dl class="wk-ros">${[70, 46, 58].map(w=>`<div class="wk-rosg"><dt>${skB(60)}</dt><dd><span class="wk-sk-chip">${skB(100)}</span><span class="wk-sk-chip">${skB(100)}</span></dd></div>`).join('')}</dl>`);
  function render(){
    if(!selDay || selDay.slice(0,7)!==ym) selDay = today.slice(0,7)===ym ? today : `${ym}-01`;
    { const m=MOB.matches; $('#ymLabel').textContent = m ? ymLab(ym) : wkLab(); $('#prevM').title = m ? '지난달' : '지난주'; $('#nextM').title = m ? '다음 달' : '다음 주'; $('#prevM').setAttribute('aria-label', $('#prevM').title); $('#nextM').setAttribute('aria-label', $('#nextM').title);
      $('#thisW').textContent = m ? '이번 달' : '이번 주'; } teamPaint();
    const st=$('#state');
    const fx = f => `${esc(SY.dateDisp(SY.atYmd(f.at)))} · ${esc(f.by||'')}`, AT=allTeams();
    st.innerHTML = !W ? '' : (W.fixed || !AT.length) ? (W.fixed ? `<span class="wk-tag ok">확정</span><small>${fx(W.fixed)}</small>` : `<span class="wk-tag">작성 중</span>`)
      : AT.length===1 ? AT.map(t=>{ const f=fixT(t); return `<span class="wk-tag${f ? ' ok' : ''}" title="${esc(f ? `${teamLab(t)} 확정 · ${SY.dateDisp(SY.atYmd(f.at))} · ${f.by||''}` : `${teamLab(t)} 작성 중`)}">${esc(teamLab(t))} ${f ? '확정' : '작성 중'}</span>${f ? `<small>${fx(f)}</small>` : ''}`; }).join('')
      : (()=>{ const F=AT.map(fixT), k=F.filter(Boolean).length, n=AT.length, last=F.filter(Boolean).sort((a, b)=>String(b.at||'').localeCompare(String(a.at||'')))[0];   // 팀이 여럿이면 이름표 하나 · 팀마다는 말풍선에 (2026-12-21 운영팀 「작성중인 팀들을 나열하지 말고 간결하게」 · 2026-12-19 팀마다 이름표를 바꿈)
          const tip=AT.map((t, i)=>{ const f=F[i]; return f ? `${teamLab(t)} 확정 · ${SY.dateDisp(SY.atYmd(f.at))} · ${f.by||''}` : `${teamLab(t)} 작성 중`; }).join('\n');
          return `<span class="wk-tag${k===n ? ' ok' : ''}" title="${esc(tip)}">${k===n ? '확정' : k ? `확정 ${k} / ${n}팀` : `작성 중 ${n}팀`}</span>${k===n ? `<small>${fx(last)}</small>` : ''}`; })();
    $('#fixBtn').hidden = !W || !!W.fixed || (allTeams().length ? allTeams().every(t=>!!fixT(t)) : false); $('#ruleBtn').hidden = true; $('#wmBtn').hidden = true; $('#logBtn').hidden = !W || !anyFix(); $('#mineBox').hidden = !(me && opsTeamsOf(teamH, me).length); $('#mineOnly').checked = mineOnly; admPaint();
    LVA=opsLeaves(items); attPaint(); myReqPaint();
    if(!loaded){ $('#body').innerHTML=MOB.matches ? skMob() : skGrid(); return; }
    if(!W){ $('#body').innerHTML=`<div class="wk-empty"><button type="button" class="btn primary" id="makeBtn">근무표 만들기</button></div>`; return; }
    $('#body').innerHTML = MOB.matches ? mobHTML() : gridHTML(); $('#body').classList.toggle('wk-noscroll', !MOB.matches && !offOpen); }   // 휴무 줄이 접혀 있으면 1열은 스크롤하지 않음 (2026-12-12 운영팀)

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
  //  2026-12-09 운영팀 「알림과 관련된 것은 모두 삭제 · 그 날 출근자 명단만 · 이 사이트에서 출근찍기를 하지 않아도 출근을 할 수 있으니 휴무자만 표시 · 아닌 사람은 표시 안되게」:
  //   예전 출퇴근 표(출근 · 퇴근 시각 · 늦음 · 미퇴근 · 미출근)를 없애고 구분마다 그날 근무자 이름만 · 맨 아래 「휴무」 묶음에만 표시(휴가면 휴가 종류)
  function attPaint(){ const d=selDay; if(!d) return; const D=dayInfo(d);
    $('#attTitle').innerHTML = `${+d.slice(5,7)}월 ${+d.slice(8)}일 (${DN[dowOf(d)]}) 근무자${d===today ? ' <span class="wk-tag ok">오늘</span>' : ''}${D.label ? ` <span class="wk-lab">${esc(D.label)}</span>` : ''}`;
    if(!loaded){ $('#attBody').innerHTML=skAtt(); return; }
    if(!W){ $('#attBody').innerHTML='<p class="wk-rosnone">근무표가 없습니다.</p>'; return; }
    //  2026-12-12 운영팀 「출근을 하면 진하게 · 아직 출근을 안 했으면 연한 색 · 퇴근을 하면 다시 연한 색」: 그 사람 그날의 출근 · 퇴근 시각(effOf)과 지금 시각을 견줌 — 오늘만 진한 색이 생김(지난 날 = 퇴근함 · 앞날 = 출근 전 → 연한 색)
    //   이름에 올리면 이름과 근무 시간(공통 말풍선 · title) · 그날만 따로 넣은 시각이면 이름에 밑줄
    //  2026-12-12 운영팀 「휴무가 된 사람은 2열에서 그 사람의 기본 구분에서 휴무색 · 색은 세 가지 — 진한 초록 근무 중 · 연한 초록 · 회색 휴무」: 따로 있던 「휴무」 묶음을 없애고 쉬는 사람을 자기 구분 줄에 회색으로
    //   자기 구분 = 그 달 규칙의 그 요일 구분 → 규칙의 기본 구분 → 근무 기본(자기 것 → 팀 기본) · 어느 것도 없으면 맨 아래 「휴무」 줄 · 회색 이름을 누르면 이름표 창(휴가 칸 「휴무」 → 「없음」 = 다시 근무)
    const C=cellsOf(d), LV=opsLeaves(items), on=new Set(), OV=ovMonth(d.slice(0,7)), now=nowT(), P=mpos(), okP=id=>P.some(p=>p.id===id);
    //  2열 이름은 모두 누를 수 있음 (2026-12-12 운영팀 「근무 중 · 근무 시간 외인 사람도 휴무로 변경할 수 있게 · 나머지도 다 클릭」): 근무인 이름 = 이름표 창(휴가 칸 「휴무」 · 그날 시각) · 휴무 이름 = 바로 「근무로 바꾸기」 · 휴가 · 출장 = 이름표 창
    //  출장 (2026-12-12 운영팀 「출장이라는 항목을 새롭게 · 초록 계열 · 출장이라는 글씨는 이름 옆에 안 적어도」): 휴가 칸에서 「출장」을 넣은 사람은 회색 휴무가 아니라 청록색(.trip)으로 · 이름 옆 글자 없음(올리면 말풍선에 출장) · 맨 위 숫자 「출장 n」 따로(휴무 수에서 뺌)
    const TRIPK='출장';
    const tripNow=n=>{ const lv=opsLeaveOn(LV, n, d); if(!lv || lv.kind!==TRIPK || d!==today) return false; const S=opsTripSpan(lv, d); return tMin(now)>=tMin(S.a) && tMin(now)<tMin(S.b); };   // 근무 칸에 남은 출장(시간 있는 출장): 지금이 출장 시간 안이면 청록 · 끝나면 바로 근무 중
    const stOf=n=>{ if(tripNow(n)) return 'trip'; const E=effOf(n, d, OV); return d!==today ? (d<today ? 'aft' : 'bef') : tMin(now)<tMin(E.in) ? 'bef' : tMin(now)>=tMin(E.out) ? 'aft' : 'on'; };
    //  2026-12-15 운영팀 「근무 시간 외라는 탭을 없애 · 출장 색을 그 연한 녹색으로」: 출근 전 · 퇴근 뒤(bef · aft)도 근무 중과 같은 진한 초록 · 같은 「근무 중」 묶음 — 연한 녹색은 이제 출장
    const canEd=canMan;   // 2열 이름을 눌러 근무 · 휴가 · 출장을 넣고 고치는 것 = 근태 관리자 · 관리자 계정 · 본인만 (2026-12-17 운영팀) — 다른 사람은 이름만 보임
    const nm=(n, pid)=>{ const E=effOf(n, d, OV); return `<span class="wk-rosn ${stOf(n)==='trip' ? 'trip' : 'on'}${n===me ? ' me' : ''}${E.day ? ' tmd' : ''}"${canEd(n) ? ' data-tm="1" tabindex="0" role="button"' : ''} data-day="${d}" data-pos="${esc(pid)}" data-s="${esc(n)}" title="${esc(tipOf(n, d, E, opsLeaveOn(LV, n, d)))}">${esc(show(n))}</span>`; };
    const G=P.map(p=>({p, L:[...new Set((C[p.id]||[]).filter(x=>x && x.s).map(x=>x.s))], O:[]})); G.forEach(g=>g.L.forEach(n=>on.add(n)));
    const offs=staffOn(d).filter(n=>!on.has(n) && spanOn(n, d) && myT(n)), rest=[];
    const homeOf=n=>{ const r=((W && W.rules)||{})[n], by=r ? byOf(r, okP) : {}, v=opsWmPos(WM(), teamH, n); return by[dowOf(d)] || (r && okP(r.pos) ? r.pos : '') || (okP(v) ? v : ''); };
    offs.forEach(n=>{ const g=G.find(x=>x.p.id===homeOf(n)); (g ? g.O : rest).push(n); });
    const offN=n=>{ const lv=opsLeaveOn(LV, n, d); const trip=!!lv && lv.kind===TRIPK; return `<span class="wk-rosn ${trip ? 'trip' : 'off'}${n===me ? ' me' : ''}"${canEd(n) ? ` data-tm="1"${lv ? '' : ' data-off="1"'} tabindex="0" role="button"` : ''} data-day="${d}" data-pos="" data-s="${esc(n)}" title="${esc(lv ? offTip(n, lv) : `${show(n)} · 휴무${canEd(n) ? ' — 누르면 근무로' : ''}`)}">${esc(show(n))}${lv && !trip ? `<span class="wk-at lv">${esc(lv.kind)}</span>` : ''}</span>`; };
    const nTripOff=offs.filter(n=>{ const lv=opsLeaveOn(LV, n, d); return !!lv && lv.kind===TRIPK; }).length, nTripOn=[...on].filter(n=>stOf(n)==='trip').length, nTrip=nTripOff+nTripOn;
    const nOn=on.size-nTripOn, GS=G.filter(g=>g.L.length || g.O.length);
    //  순서 · 필터 (2026-12-12 운영팀 「근무 중 · 근무 시간 외 · 출장 · 휴무 순 · 같은 것 안에서는 ㄱㄴㄷ」 「맨 위 네 가지를 필터처럼」): 구분 줄마다 상태 순 → 이름 순 · 맨 위 네 단추를 누를 때마다 그 상태를 보이기 · 숨기기(여러 개 고름 · 처음은 모두 고른 상태 · 그날을 바꿔도 그대로 · 새로 열면 모두)
    const kOf=(n, w)=>{ if(w){ const t=stOf(n); return t==='trip' ? 'trip' : 'on'; } const lv=opsLeaveOn(LV, n, d); return lv && lv.kind===TRIPK ? 'trip' : 'off'; };
    const KO={on:0, trip:1, off:2}, F=attF.size<3;
    const rowOf=(L, O, pid)=>[...L.map(n=>({n, k:kOf(n, 1), h:()=>nm(n, pid)})), ...O.map(n=>({n, k:kOf(n, 0), h:()=>offN(n)}))].filter(x=>attF.has(x.k)).sort((x, y)=>KO[x.k]-KO[y.k] || show(x.n).localeCompare(show(y.n), 'ko')).map(x=>x.h()).join('');
    const sc=(k, lab, c)=>`<button type="button" class="wk-sc ${k}${attF.has(k) ? ' sel' : ''}" data-scf="${k}" aria-pressed="${attF.has(k)}">${lab} <b>${c}</b></button>`;
    const rows=GS.map(g=>({g, h:rowOf(g.L, g.O, g.p.id)})).filter(x=>x.h), restH=rowOf([], rest, '');
    $('#attBody').innerHTML = `<div class="wk-scs">${sc('on', '근무 중', nOn)}${sc('trip', '출장', nTrip)}${sc('off', '휴무', offs.length-nTripOff)}</div>`
      + (rows.length || restH ? `<dl class="wk-ros">${rows.map(x=>`<div class="wk-rosg"><dt>${esc(x.g.p.name)}<small>${x.g.L.length}</small></dt><dd>${x.h}</dd></div>`).join('')}`
        + (restH ? `<div class="wk-rosg off"><dt>휴무<small>${rest.length}</small></dt><dd>${restH}</dd></div>` : '') + `</dl>` : `<p class="wk-rosnone">${F ? '해당하는 사람이 없습니다.' : '이날 근무자가 없습니다.'}</p>`); }
