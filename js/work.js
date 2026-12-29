// !! 자동으로 합친 파일 — 직접 고치지 마세요. 소스는 js/work/*.js, 고친 뒤 tools/build.ps1 실행 (어느 조각에 무엇이 있는지: docs/코드-지도.md 3절) !!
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

// ▣ js/work/05-rules.js — 근무 규칙 창(달 시작 · 다시 채우기 · 사람마다 구분 · 휴무 요일 · 근무표 만들기)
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
  const memRule = (n, ok) => { const p=opsWmPos(WM(), teamH, n), dy=opsWmDays(WM(), teamH, n); return p && ok(p) ? {pos:p, off:dy ? CDOWS.filter(w=>!dy.includes(w)) : []} : null; };   // 근무 요일 = 자기 것 → 팀 기본 → 모든 요일 (2026-12-12)
  //  근무 규칙 = 근무유형 (2026-12-09 운영팀 「근무규칙이랑 근무유형이 하나로 합쳐지게 · 근무유형대로 근무규칙이 정해지는 걸로」): 「근무 규칙」 단추 · 창을 쓰지 않고, 근무 기본(js/workmem.js)의 멤버마다 기본 구분 · 근무 요일이 곧 규칙
  //   근무자 = 기본 구분이 있는 멤버(자기 것 · 없으면 팀의 것) · 근무 요일 = 그 구분 · 나머지 = 휴무 — 「근무표 만들기」는 이대로 바로 만들고, 근무유형을 저장하면 보고 있는 달도 이대로 다시 채울지 물음
  //   근무유형 창 = 근태 관리자(와 관리자 계정)만 · 근태 관리자는 멤버관리 「직책」이 팀장인 사람 가운데서 고름
  const wmOk = () => !!me && (attAdm().includes(me) || SY_TEAM.admin());
  const wmSee = () => !!me;   // 근무 기본(멤버 근무유형 · 팀 기본 구분 · 근무유형)을 보고 고치는 것은 누구나 (2026-12-12 운영팀 「누구나 다 할 수 있도록」 · 멤버관리 표와 같은 자료) — 저장 뒤 그 달 근무표를 다시 채울지 묻는 것(wmApply)은 예전대로 근태 관리자만
  function wmRules(P){ const ok=id=>P.some(p=>p.id===id), out=new Set(cfg.out||[]), rules={}, staff=[], need=[];   // need = 여러 팀의 기본 구분이 서로 달라 직접 정해야 하는 사람 (2026-12-10 · 정하기 전에는 근무자로 넣지 않음)
    memNames.filter(n=>!out.has(n) && !opsWmOff(WM(), teamH, n)).forEach(n=>{ const m=memRule(n, ok); if(!m){ if(opsWmTeamPosAll(WM(), teamH, n).filter(ok).length>1) need.push(n); return; }   /* 근무표에 넣지 않는 팀에만 든 사람은 뺌 (2026-12-10) */ const by=Object.fromEntries(DOWS.map(w=>[w, m.off.includes(w) ? '' : m.pos]));
      rules[n]={by, pos:m.pos, off:DOWS.filter(w=>!by[w]).sort()}; staff.push(n); });
    return {rules, staff, need}; }
  async function makeNow(){ if(W) return; await memP; await load({mem:1}); if(W) return; rteam='';   // 만들기 직전에 멤버 · 근무 기본을 새로 받음 — 방금 멤버관리에서 고친 것으로 만들게 (2026-12-15)
    const prev=opsWorkNorm(hist(opsWorkId(opsYmAdd(ym,-1))), cfg); rpos = prev && prev.posv===2 && Array.isArray(prev.pos) && prev.pos.length ? clone(prev.pos) : clone(posList());
    const {rules, staff, need}=wmRules(rpos);
    if(!staff.length){ toast(need.length ? `멤버 근무유형에서 기본 구분을 정해 주세요: ${need.map(show).join(', ')}` :wmOk() ? '근무유형에서 멤버의 기본 구분을 먼저 넣어 주세요' : '근태 관리자가 근무유형을 먼저 넣어야 합니다'); if(wmOk()) cfgOpen('wmmem'); return; }
    try{ const now=new Date().toISOString(), days={};
      monthDays(ym).forEach(d=>{ const h=HOL[d.slice(5)]||closedDay(d)||(isHolDay(d) ? '공휴일' : ''); if(h) days[d]={label:h, hol:1}; });
      const next=await putRow(opsWorkId(ym), MT, h=>{ if(h) return null; return {ym, staff, rules, ruleOut:[], pos:clone(rpos), posv:2, cells:fillCells(rules, staff), days, made:{at:now, by:me}, fixed:null, log:[{at:now, by:me, what:'근무표 만들기 (근무유형대로 채움)'}]}; }, `근무일정표 ${ym} · 만들기`);
      if(!next){ toast('그사이 다른 사람이 이 달 근무표를 만들었습니다.'); load(); return; }
      team=''; urlSet(); W=opsWorkNorm(next, cfg); render(); toast(`${ymLab(ym)} 근무표를 만들었습니다.${need.length ? ` 기본 구분을 정하지 않아 빠진 사람: ${need.map(show).join(', ')}` : ''}`); }
    catch(e){ toast(errMsg(e)); } }
  //  사람마다 바뀐 근무 기본 묻기 (2026-12-15 운영팀 「설정이 바뀌었더라도 초기화를 누르지 않으면 반영이 안 돼 · 어떤 팀의 누구가 이렇게 변경되었으니 반영할지 말지 물어보는 팝업」)
  //   보고 있는 달 근무표의 그 사람 규칙(W.rules — 요일별 구분)과 지금 근무 기본(멤버관리 · 설정 › 멤버 근무유형)의 규칙이 다르면 그 사람을 창에 보임 — 팀 · 이름 · 예전 → 새 것 · 고른 사람만 반영
  //   묻는 사람 = 근태 관리자 · 관리자 계정 · 팀장(askOk) · 팀장은 자기 팀 사람만 · 지난 달은 묻지 않음 · 반영은 이 달이면 오늘부터(지난 날 칸은 그대로) · 다음 달 이후면 그 달 전부 · 확정한 달이면 변경 사유(edit)
  //   「반영 안 함」 · 체크를 뺀 사람 = 이 브라우저에 그 값으로 기억(wk.wmSkip.YYYY-MM) — 그 사람 값이 또 바뀌면 다시 물음 · × = 이 창에서는 다시 묻지 않음(새로 열면 다시)
  //   근무유형(시각) · 「근무표에 넣지 않음」 은 묻지 않음 — 근무표에 적지 않고 지금 값을 바로 읽음(effOf · memOff)
  const ruleTxt = (r, P) => { const ok=id=>P.some(p=>p.id===id), by=byOf(r||{}, ok), L=DOWS.filter(w=>by[w]); if(!L.length) return '근무 없음';
    const ps=[...new Set(L.map(w=>by[w]))], nm=id=>(P.find(p=>p.id===id)||{}).name||'';
    return ps.length===1 ? `${nm(ps[0])} · ${L.map(w=>DN[w]).join('')}` : L.map(w=>`${DN[w]} ${nm(by[w])}`).join(' · '); };
  const skipKey = () => 'wk.wmSkip.'+ym, skipOf = () => SY.readJSON(skipKey(), {})||{};
  const wmSeen = new Set();   // 이 창에서 × 로 닫은 것 (이름|값)
  function wmDiff(){ if(!W || !askOk() || ym<today.slice(0,7)) return []; const P=mpos(), ok=id=>P.some(p=>p.id===id), {rules, staff}=wmRules(P), M=opsTeamsOf(teamH, me), lead=!wmOk() && M.length>0,   /* 팀장은 자기 팀 사람만 — 팀이 없으면 모두(헌법 스물넷과 같게) */ S=skipOf(), out=[];
    const sig = r => JSON.stringify(DOWS.map(w=>byOf(r||{}, ok)[w]||''));
    staff.forEach(n=>{ if(lead && !opsTeamsOf(teamH, n).some(t=>M.includes(t))) return;
      const o=((W.rules||{})[n]), had=(W.staff||[]).includes(n) && !!o, b=sig(rules[n]);
      if(had && sig(o)===b) return; if(S[n]===b || wmSeen.has(n+'|'+b)) return;
      out.push({n, b, from:had ? ruleTxt(o, P) : '', to:ruleTxt(rules[n], P), team:opsTeamsOf(teamH, n).map(t=>opsTeamName(teamH, t)).filter(Boolean).join(', ')}); });
    return out.sort((x, y)=>x.team.localeCompare(y.team, 'ko') || show(x.n).localeCompare(show(y.n), 'ko')); }
  let wmAskL=[], wmAskT=0;
  function wmAskSoon(ms){ clearTimeout(wmAskT); wmAskT=setTimeout(()=>{ if(!$('#wmAskModal').hidden) return; if(syncBusy()){ wmAskSoon(1500); return; } memP.then(wmAskOpen); }, ms==null ? 600 : ms); }
  function wmAskOpen(){ if(!$('#wmAskModal').hidden || syncBusy()) return; const L=wmDiff(); if(!L.length) return; wmAskL=L;
    $('#wmAskList').innerHTML = L.map((x, i)=>`<label class="wk-rst wk-wma"><input type="checkbox" data-wma="${i}" checked><span class="wk-wmw"><b>${esc(show(x.n))}</b>${x.team ? `<small>${esc(x.team)}</small>` : ''}<span class="wk-wmch">${x.from ? `${esc(x.from)} → ` : '새로 · '}${esc(x.to)}</span></span></label>`).join('');
    showErr('#wmAskErr', ''); openM('#wmAskModal'); }
  const wmAskPick = () => [...document.querySelectorAll('#wmAskList [data-wma]')].map(c=>({x:wmAskL[+c.dataset.wma], on:c.checked})).filter(o=>o.x);
  const wmSkipSave = L => { if(!L.length) return; const S=skipOf(); L.forEach(x=>{ S[x.n]=x.b; }); SY.writeJSON(skipKey(), S); };
  $('#wmAskModal .win-x').addEventListener('click', ()=>{ wmAskL.forEach(x=>wmSeen.add(x.n+'|'+x.b)); });
  $('#wmAskNo').onclick = () => { wmSkipSave(wmAskL); closeM('#wmAskModal'); };
  $('#wmAskOk').onclick = async () => { const A=wmAskPick(), L=A.filter(o=>o.on).map(o=>o.x); if(!L.length){ showErr('#wmAskErr', '반영할 사람을 골라 주세요'); return; }
    if(!W) return; rpos=mpos(); const {rules}=wmRules(rpos), names=L.map(x=>x.n), from = ym===today.slice(0,7) ? today : `${ym}-01`;
    if(names.some(n=>!rules[n])){ closeM('#wmAskModal'); toast('그사이 근무 기본이 또 바뀌었습니다. 잠시 뒤 다시 물어봅니다.'); return; }
    closeM('#wmAskModal'); wmSkipSave(A.filter(o=>!o.on).map(o=>o.x));
    await edit(h=>{ const S=new Set(names); h.rules=h.rules||{}; h.staff=h.staff||[]; h.cells=h.cells||{};
      names.forEach(n=>{ const o=h.rules[n]||{}; h.rules[n]={...rules[n], ...(o.d1 ? {d1:o.d1} : {}), ...(o.d2 ? {d2:o.d2} : {})}; if(!h.staff.includes(n)) h.staff.push(n); });
      h.ruleOut=(h.ruleOut||[]).filter(n=>!S.has(n));
      Object.keys(h.cells).forEach(d=>{ if(d<from) return; const C=h.cells[d]||{}; Object.keys(C).forEach(p=>{ C[p]=(C[p]||[]).filter(x=>!(x && S.has(x.s))); if(!C[p].length) delete C[p]; }); if(!Object.keys(C).length) delete h.cells[d]; });
      const F=fillCells(h.rules, names); Object.keys(F).forEach(d=>{ if(d<from) return; const C=h.cells[d]=h.cells[d]||{}; Object.keys(F[d]).forEach(p=>{ C[p]=[...(C[p]||[]), ...F[d][p]]; }); }); },
      `근무 기본 반영 · ${names.map(show).join(', ')}${from>`${ym}-01` ? ` (${+from.slice(8)}일부터)` : ''}`); };
  //  「팀별 초기화」 (2026-12-19 머리 줄에서 없앴다가 2026-12-21 운영팀 「설정 창에 다시 넣어」 로 설정 창 항목으로 되살림 · 동작 · 권한 · 확인 글은 예전 그대로) — 바뀐 근무 기본은 askOk 의 「근무 기본이 바뀐 사람」 창도 그대로
  //  초기화 (2026-12-12 운영팀 「초기화 버튼 · 어떤 팀까지 초기화할지 선택 · 선택한 영역에 대해서만」): 고른 팀의 근무자만 이 달 칸을 근무유형(기본 구분 · 근무 요일)대로 다시 채움
  //   다른 팀 사람의 칸 · 날 이름 · 구분은 그대로 · 그 사람의 근무 기간(d1 · d2)은 지킴 · 손으로 옮긴 칸 · 그날만 넣은 시각 · 이름표 메모는 근무유형대로 돌아감 · 여러 팀에 든 사람은 그 팀 가운데 하나라도 고르면 들어감
  //   확정 뒤에는 변경 사유를 물음(edit) · 수정 기록에 「초기화 · 팀 이름」
  //  확정 현황 + 확정 취소 + 초기화를 설정 창 한 항목으로 (2026-12-22 운영팀 「확정 현황에서 바로 확정 취소 버튼 · 거기에 초기화 버튼도 · 하나로 합치자 · 자신의 팀만 선택 · 관리자는 모든 것」 — 따로 있던 「팀별 초기화」 항목을 없앰)
  //   현황은 누구나 봄 · 단추는 팀 줄마다(같은 날 「각 행별로 · 내가 소속한 팀에게만 그 버튼이 보이고 다른 팀의 것은 안 보이게」) — rsTeams 의 팀 줄에만 「확정 취소」(확정된 팀) · 「초기화」(근무자가 있는 팀)
  //  누가 어느 팀을 (2026-12-17 운영팀 「팀별 초기화는 근태 관리자만 자신이 속한 팀에 대해서 · 여기에 기록된 팀은 멤버 관리에 있는 것을 근거로」 · 2026-12-22 「자신의 팀만」 으로 남의 팀은 뺌):
  //   관리자(멤버관리 직책) = 모든 팀 + 팀 없음 · 근태 관리자(모두의 attAdmins 나 그 팀의 attAdminsBy) = 멤버관리에서 자기가 든 팀만 · 그 밖 = 보기만
  const rsTeams = () => { if(!me) return []; if(SY_TEAM.admin()) return [...TEAMS().map(t=>t.id), rsNone];
    const mine=opsTeamsOf(teamH, me); return TEAMS().map(t=>t.id).filter(id=>mine.includes(id) && (attAdm().includes(me) || admOf(id).includes(me))); };
  const rsNone='-';   // 팀이 없는 근무자 묶음 (팀이 하나도 없으면 「전체」)
  function fixDraw(){ if(!W) return; rpos=mpos(); const {staff}=wmRules(rpos), AT=allTeams(), can=new Set(rsTeams());
    const cnt=id=>staff.filter(n=>id===rsNone ? !opsTeamsOf(teamH, n).length : opsTeamsOf(teamH, n).includes(id)).length;
    const at=f=>`${esc(SY.dateDisp(SY.atYmd(f.at)))}${f.by ? ` · ${esc(f.by)}` : ''}`;
    const R=AT.map(id=>({id, name:teamLab(id), f:fixT(id), st:1})); if(!AT.length) R.push({id:rsNone, name:'전체', f:W.fixed, st:1}); else if(can.has(rsNone) && cnt(rsNone)) R.push({id:rsNone, name:'팀 없음', f:null, st:0});
    const bt=r=>!can.has(r.id) ? '' : `${r.f ? `<button type="button" class="btn sm" data-unfix="${esc(r.id)}">확정 취소</button>` : ''}${cnt(r.id) ? `<button type="button" class="btn sm" data-reset="${esc(r.id)}">초기화</button>` : ''}`;
    $('#fixStat').innerHTML = `<li class="wk-fixh"><span>${esc(ymLab(ym))}</span><span>${AT.length ? `${R.filter(r=>r.f).length} / ${AT.length}팀 확정` : ''}</span></li>`
      + R.map(r=>`<li><span>${esc(r.name)} <small>${cnt(r.id)}명</small></span>${r.st ? `<span class="wk-tag${r.f ? ' ok' : ''}">${r.f ? '확정' : '작성 중'}</span>` : '<span></span>'}<small class="wk-fixd">${r.f ? at(r.f) : ''}</small><span class="wk-fixb">${bt(r)}</span></li>`).join('');
    showErr('#resetErr', ''); }
  const fsNames = ids => ids.map(id=>id!==rsNone ? teamLab(id) : allTeams().length ? '팀 없음' : '전체').join(', ');
  $('#fixStat').addEventListener('click', e=>{ const b=e.target.closest('[data-unfix],[data-reset]'); if(!b || !W) return; const id=b.dataset.unfix||b.dataset.reset; if(!rsTeams().includes(id)) return; if(b.dataset.unfix) unfix([id]); else resetT([id]); });
  //  확정 취소 = 고른 팀의 확정 표시만 지움(근무 칸은 그대로) · 예전 표 전체 확정(fixed)이면 나머지 팀은 확정인 채로 fixedT 로 옮김 · 수정 기록에 「확정 취소 · 팀 이름」
  async function unfix(ids){ const one=!allTeams().length, T=ids.filter(id=>one ? !!W.fixed : id!==rsNone && !!fixT(id)); if(!T.length){ fixDraw(); return; }
    const names=fsNames(T); if(!(await ask(`${ymLab(ym)} 근무표에서 ${names} 확정을 취소할까요?`, '확정 취소', '닫기'))) return;
    await mchange(h=>{ if(one){ if(!h.fixed) return false; h.fixed=null; return; }
      const F={...(h.fixedT||{})}; if(h.fixed){ allTeams().forEach(t=>{ if(!F[t]) F[t]=h.fixed; }); h.fixed=null; }
      const L=T.filter(t=>F[t]); if(!L.length) return false; L.forEach(t=>{ delete F[t]; }); h.fixedT=F; }, `확정 취소 · ${names}`); fixDraw(); }
  async function resetT(ids){ rpos=mpos(); const {rules, staff}=wmRules(rpos), hit=n=>{ const L=opsTeamsOf(teamH, n); return L.length ? L.some(t=>ids.includes(t)) : ids.includes(rsNone); }, L=staff.filter(hit);
    if(!L.length){ showErr('#resetErr', '이 팀에 근무자가 없습니다'); return; }
    const names=fsNames(ids);
    if(!(await ask(`${ymLab(ym)} 근무표에서 ${names} ${L.length}명의 칸을 근무유형대로 다시 채울까요?\n손으로 고친 칸도 근무유형대로 바뀝니다.`, '초기화'))) return;
    await edit(h=>{ const S=new Set(L); h.rules=h.rules||{}; h.staff=h.staff||[]; h.cells=h.cells||{};
      L.forEach(n=>{ const o=h.rules[n]||{}; h.rules[n]={...rules[n], ...(o.d1 ? {d1:o.d1} : {}), ...(o.d2 ? {d2:o.d2} : {})}; if(!h.staff.includes(n)) h.staff.push(n); });
      h.ruleOut=(h.ruleOut||[]).filter(n=>!S.has(n));
      Object.keys(h.cells).forEach(d=>{ const C=h.cells[d]||{}; Object.keys(C).forEach(p=>{ C[p]=(C[p]||[]).filter(x=>!(x && S.has(x.s))); if(!C[p].length) delete C[p]; }); if(!Object.keys(C).length) delete h.cells[d]; });
      const F=fillCells(h.rules, L); Object.keys(F).forEach(d=>{ const C=h.cells[d]=h.cells[d]||{}; Object.keys(F[d]).forEach(p=>{ C[p]=[...(C[p]||[]), ...F[d][p]]; }); }); }, `초기화 · ${names} (근무유형대로 다시 채움)`); fixDraw(); }
  const askOk = () => wmOk() || (!!me && SY_TEAM.isLead(teamH, me));   // 바뀐 근무 기본 반영을 묻는 사람(wmDiff) — 예전 그대로: 근태 관리자 · 관리자 계정 · 팀장(팀장은 자기 팀 사람만)
  async function ruleOpen(t){ if(!W) await memP;
    if(!W){ rteam = t!=null ? t : (team||''); const F=freeTeams(); if(!rteam && F.length){ const mineL=opsTeamsOf(teamH, me); rteam = (F.find(x=>mineL.includes(x.id))||F[0]).id; } }   // 팀이 있으면 팀 없음 근무표는 새로 만들지 않음
    const tm=W ? (team||'') : rteam, pv=opsYmAdd(ym,-1), P0=hist(opsWorkId(pv, tm)), P1=!P0 && tm ? hist(opsWorkId(pv)) : null;
    const prev=opsWorkNorm(P0||P1, cfg), out=new Set(cfg.out||[]);
    //  팀 근무표는 멤버관리의 팀에 맞춤 (2026-12-04 운영팀 「팀 변경 · 근무규칙을 누르면 이 사람들이 추가되게」): 그 팀에 새로 든 사람은 뒤에 더하고 · 팀에서 빠진 사람은 뺌 — 「저장」해야 그 달에 들어감 (멤버 목록 · 팀을 못 받았으면 그대로)
    const sync = !!(tm && teamH && memNames.length), inT = n => !sync || inTeam(n, tm);
    const wStaff = W ? (W.staff||[]) : [];
    const staff = W ? (sync ? [...wStaff.filter(inT), ...roster(tm).filter(n=>!wStaff.includes(n))] : wStaff) : P0 && (P0.staff||[]).length ? [...P0.staff.filter(n=>memNames.includes(n) && !out.has(n) && inT(n)), ...roster(tm).filter(n=>!P0.staff.includes(n))] : roster(tm);
    const TR=$('#ruleTeamRow'), TL=TEAMS().filter(x=>x.id===rteam || !rowsOf(ym).some(r=>r.team===x.id)); TR.hidden = true;
    if(!W && TL.length) $('#ruleTeam').innerHTML = (rteam && !TL.some(x=>x.id===rteam) ? `<option value="${esc(rteam)}" selected>${esc(teamLab(rteam))}</option>` : '') + TL.map(x=>`<option value="${esc(x.id)}"${x.id===rteam?' selected':''}>${esc(x.name)}</option>`).join('');
    rpos = W ? mpos() : prev && prev.posv===2 && Array.isArray(prev.pos) && prev.pos.length ? clone(prev.pos) : clone(posList());   // 새 구분 목록(posv 2)으로 만든 지난달만 그 달 구분을 받아옴 · 아니면 설정의 구분
    const ok = id => rpos.some(p=>p.id===id);
    const rowOf = n => { const base=(cfg.staff||[]).find(s=>s.name===n)||{}; let r=(W && (W.rules||{})[n]) || (prev && (prev.rules||{})[n]) || {pos:base.pos||''};
      if(!W && !DOWS.some(w=>byOf(r, ok)[w])){ const m=memRule(n, ok); if(m) r=m; }   // 받아올 규칙이 없으면(또는 그 구분이 이제 없으면) 근무 기본 — 그 사람(없으면 그 팀)의 기본 구분 · 근무 요일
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
  //  근무자 더하기: 멤버관리에 있는 사람만 (2026-12-18 운영팀 「멤버관리에 있는 사람만 넣어지도록」 — 예전에는 멤버가 아니면 멤버관리에 이름만 만들었음(임시 사번 NEW-…))
  //   멤버 목록을 아직 못 받았으면 한 번 더 받아 보고 · 그래도 없으면 넣지 않음
  async function addName(inp, has, errId){ const name=inp.value.trim().replace(/\s+/g,' '); if(!name) return null;
    if(has(name)){ showErr(errId, '이미 있는 근무자입니다.'); return null; }
    if(!memNames.includes(name)) await memPull(true);
    if(!memNames.length){ showErr(errId, '멤버 목록을 받지 못했습니다. 다시 눌러 주세요.'); return null; }
    if(!memNames.includes(name)){ showErr(errId, '멤버관리에 없는 사람입니다. 멤버관리에서 먼저 넣어 주세요.'); return null; }
    inp.value=''; showErr(errId, ''); return name; }
  $('#ruleAddBtn').onclick = async () => { const b=$('#ruleAddBtn'); b.disabled=true;
    try{ const nm=$('#ruleAdd').value.trim().replace(/\s+/g,' '), oi=rout.findIndex(r=>r.name===nm);
      if(nm && oi>=0){ rrows.push(rout.splice(oi, 1)[0]); rsort(rrows); $('#ruleAdd').value=''; showErr('#ruleErr', ''); ruleDraw(); return; }   // 뺀 사람 이름을 다시 넣으면 되살리기
      const n=await addName($('#ruleAdd'), x=>rrows.some(r=>r.name===x), '#ruleErr'); if(n){ const base=(cfg.staff||[]).find(s=>s.name===n)||{}; const okP=id=>rpos.some(p=>p.id===id); rrows.push({name:n, by:byOf(memRule(n, okP)||{pos:base.pos||''}, okP)}); rsort(rrows); ruleDraw(); } }
    finally{ b.disabled=false; } };
  $('#ruleAdd').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#ruleAddBtn').click(); } });
  const rulesObj = () => Object.fromEntries(rrows.map(r=>[r.name, {by:{...r.by}, pos:mainPos(r.by), off:DOWS.filter(w=>!r.by[w]).sort(), ...(r.d1 ? {d1:r.d1} : {}), ...(r.d2 ? {d2:r.d2} : {})}]));
  //  공휴일 (2026-12-17 운영팀 「공휴일에 휴무를 하는 계약 · 근무를 하는 계약」): 공통 달력의 공휴일(syIsHoliday) · 양력 고정 공휴일(HOL) · 이 근무표에서 「공휴일」로 표시한 날 — 멤버의 「공휴일」 칸이 휴무(처음 값)면 그날은 넣지 않음
  const isHolDay = d => !!((window.syIsHoliday && syIsHoliday(d)) || HOL[d.slice(5)] || (((W && W.days)||{})[d]||{}).hol);
  const holOff = (n, d) => isHolDay(d) && !opsWmHolWork(WM(), n);
  function fillCells(rules, staff){ const C={};
    monthDays(ym).forEach(d=>{ if(closedDay(d)) return; const w=dowOf(d); staff.forEach(n=>{ if(!spanIn(rules[n], d) || untilOut(n, d) || holOff(n, d)) return; const p=byOf(rules[n]||{}, id=>rpos.some(q=>q.id===id))[w]; if(!p) return;   // 요일별 구분 (예전 규칙 pos · off 도 byOf 가 읽음) · 근무 기간 밖의 날은 넣지 않음
      C[d]=C[d]||{}; (C[d][p]=C[d][p]||[]).push({s:n}); }); });
    return C; }
  //  「규칙만 저장」 때 근무 기간이 바뀐 사람 · 새로 더한 사람의 칸만 고침 (2026-12-04): 기간에서 빠진 날 = 그 사람을 그날 칸에서 뺌 · 새로 든 날 = 규칙(요일별 구분)대로 넣음 · 나머지 날(그 앞의 칸)은 그대로
  const spanOld = h => Object.fromEntries((h.staff||[]).map(n=>{ const r=(h.rules||{})[n]||{}; return [n, {d1:r.d1||'', d2:r.d2||''}]; }));
  const spanSame = (o, r) => !!o && (o.d1||'')===((r && r.d1)||'') && (o.d2||'')===((r && r.d2)||'');
  function spanApply(h, rules, staff, old){ const C=h.cells=h.cells||{}, P=(h.pos && h.pos.length) ? h.pos : rpos, ok=id=>P.some(q=>q.id===id); let did=false;
    staff.forEach(n=>{ const o=old[n], r=rules[n]||{}; if(spanSame(o, r)) return; const by=byOf(r, ok);
      monthDays(ym).forEach(d=>{ const was=!!o && spanIn(o, d), now=spanIn(r, d); if(was===now) return; const D=C[d]=C[d]||{};
        if(was){ Object.keys(D).forEach(k=>{ const L=D[k]||[], M=L.filter(x=>!(x && x.s===n)); if(M.length!==L.length){ D[k]=M; did=true; } }); return; }
        const p=by[dowOf(d)]; if(!p || closedDay(d) || holOff(n, d) || Object.values(D).some(L=>(L||[]).some(x=>x && x.s===n))) return; (D[p]=D[p]||[]).push({s:n}); did=true; }); });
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
      monthDays(ym).forEach(d=>{ const h=HOL[d.slice(5)]||closedDay(d)||(isHolDay(d) ? '공휴일' : ''); if(h) days[d]={label:h, hol:1}; });
      const tn=rteam ? teamLab(rteam) : '', tw=rteam ? {team:rteam, teamName:tn} : {};   // 팀 근무표 = 줄 id 뒤에 팀 id · 팀 이름도 적어 둠(팀을 지워도 이름이 보이게)
      const next=await putRow(opsWorkId(ym, rteam), MT, h=>{ if(h) return null; return {ym, ...tw, staff, rules, ruleOut:rout.map(r=>r.name), pos:clone(rpos), posv:2, cells:fillCells(rules, staff), days, made:{at:now, by:me}, fixed:null, log:[{at:now, by:me, what:`근무표 만들기${tn ? ' · '+tn : ''} (근무 규칙대로 채움)`}]}; }, `근무일정표 ${ym}${tn ? ' '+tn : ''} · 만들기`);
      if(!next){ showErr('#ruleErr', `그사이 다른 사람이 이 달 ${tn ? tn+' ' : ''}근무표를 만들었습니다.`); load(); return; }
      team=rteam; urlSet(); W=opsWorkNorm(next, cfg); closeM('#ruleModal'); render(); toast(`${ymLab(ym)} ${tn ? tn+' ' : ''}근무표를 만들었습니다.`); cfgStaffSync().catch(()=>{}); }
    catch(e){ showErr('#ruleErr', errMsg(e)); }
    finally{ b.disabled=false; } };
  document.addEventListener('click', async e=>{ if(!e.target.closest('#ruleKeep')) return; const rules=rulesObj(), staff=rrows.map(r=>r.name), chg=spanWhat();
    if(chg.length && !(W && W.fixed) && !(await ask(`${chg.join('\n')}\n기간이 바뀐 날의 칸만 고치고 나머지 칸은 그대로 둡니다.`, '저장'))) return;
    closeM('#ruleModal');
    await edit(h=>{ const old=spanOld(h); h.rules=rules; h.staff=staff; h.ruleOut=rout.map(r=>r.name); spanApply(h, rules, staff, old); }, `근무 규칙 · 근무자 저장${chg.length ? ' · '+chg.join(' · ') : ''}`); cfgStaffSync().catch(()=>{}); });

// ▣ js/work/06-pos-fix-log.js — 구분(그 달의 줄) · 확정 · 근태 고침 사유 모아 보기 · 수정 기록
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
    if(!allTeams().length){   // 팀이 하나도 없으면 예전처럼 표 전체
      if(!(await ask(`${ymLab(ym)}${tLab()} 근무표를 확정합니다. 확정한 뒤의 변경은 사유를 골라야 합니다.`, '확정'))) return;
      mchange(h=>{ if(h.fixed) return false; h.fixed={at:new Date().toISOString(), by:me}; }, '확정'); return; }
    //  2026-12-19 같은 날 운영팀 「확정을 누르면 확정할 팀을 선택 · 기본은 내가 속한 팀 · 거기서 더 선택」: 팀 고르기 창(#fixModal) — 확정 안 된 팀마다 체크 · 내 팀은 처음부터 체크 · 이미 확정된 팀은 체크된 채 흐림
    const mine=myFixTeams();
    $('#fixList').innerHTML = allTeams().map(t=>{ const f=fixT(t); return `<label class="wk-ck${f ? ' off' : ''}"${f ? ` title="${esc(`이미 확정 · ${SY.dateDisp(SY.atYmd(f.at))} · ${f.by||''}`)}"` : ''}><input type="checkbox" data-fixt="${esc(t)}"${f || mine.includes(t) ? ' checked' : ''}${f ? ' disabled' : ''}><span>${esc(teamLab(t))}${f ? ' (확정)' : ''}</span></label>`; }).join('');
    showErr('#fixErr', ''); openM('#fixModal'); };
  $('#fixOk').onclick = () => { const T=[...document.querySelectorAll('#fixList [data-fixt]:checked:not(:disabled)')].map(x=>x.dataset.fixt); if(!T.length){ showErr('#fixErr', '확정할 팀을 골라 주세요.'); return; }
    closeM('#fixModal'); const nm=T.map(teamLab).join(' · ');
    mchange(h=>{ if(h.fixed) return false; const at=new Date().toISOString(), F={...(h.fixedT||{})}, L=T.filter(t=>!F[t]); if(!L.length) return false; L.forEach(t=>{ F[t]={at, by:me}; }); h.fixedT=F; }, `확정 · ${nm}`); };

  // ---------- 근태 고침 사유 모아 보기 (2026-12-02 운영팀 「수정을 하면 사유를 입력하잖아 · 관리자가 모아서 다 볼 수 있도록」) ----------
  //  근태 줄 att{YYYYMM}… 의 수정 기록(log) 가운데 고친 것 — js/att.js 가 log 에 fix:{d, name, was:{in,out}, now:{in,out}, why, kind} 로 남김 · 그 전 것은 글(what)만
  //  보는 사람 = 설정 「근태 관리자」(cfg.attAdmins · 「A, B」) · 정하지 않았으면 모두
  //   팀마다 따로 (2026-12-03 운영팀 「팀별 근태관리자는 달라 · 팀을 선택할 때 근태관리자도 같이」): cfg.attAdminsBy {팀 id:「A, B」} · 팀 없음(예전 근무표 · 팀이 없는 사람) = 예전 그대로 cfg.attAdmins
  const admOf = t => SY.names(t ? ((cfg.attAdminsBy||{})[t]||'') : (cfg.attAdmins||''));
  const attAdm = () => admOf(team||'');
  const isAdm = () => { const A=attAdm(); return !A.length || A.includes(me) || SY_TEAM.admin(); };   // 관리자(멤버관리 직책 · 2026-12-08)는 어느 팀 근무표에서나 근태 관리자처럼
  //  근태 고침 사유 모아 보기 창(근무 집계 창의 「고침 사유」)은 2026-12-12 근무 집계와 함께 없앰 — 근태 줄의 기록(log 의 fix)은 그대로 남아 있음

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
  const logAdm = () => !!me && (attAdm().includes(me) || SY_TEAM.admin());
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
  //  볼 사람(모두 · 이름)을 바꿔도 창 윗변 그대로 — 가장 긴 목록 기준 (헌법 스물여덟 6 · 2026-12-27 전체 QA)
  SY_TABWIN.bind($('#logModal > section'), {keys:()=>[...$('#logWhoSel').options].map(o=>o.value), cur:()=>logWho, show:k=>{ logWho=k; logDraw(); }});
  const logRow = b => (W.log||[]).find(x=>x.at===b.dataset.at && (x.by||'')===b.dataset.by);
  //  사유 고치기 — 원래 줄의 사유를 바꾸고(예전 사유는 whyEd 에) · 새 줄 「사유 고침 · …」
  $('#logTbl').addEventListener('click', async e=>{ const b=e.target.closest('[data-why]'); if(!b || !W) return;
    const g=logRow(b); if(!g || !canWhy(g)) return;
    const r=await askWhy(`${g.what} · 지금 사유: ${g.reason}`); if(!r || r===g.reason) return;
    mchange(h=>{ const G=(h.log||[]).find(x=>x.at===g.at && (x.by||'')===(g.by||'')); if(!G) return false; G.whyEd={at:new Date().toISOString(), by:me, was:G.reason||''}; G.reason=r; }, `사유 고침 · ${g.what} (${g.reason} → ${r})`); });

// ▣ js/work/07-settings-start.js — 설정 창(근무자 · 근무 자리 · 변경 사유) · 알림 · 창 열고 닫기 · 누르기 · 시작 — 여기서 묶음이 닫힘 })()
  // ---------- 설정 (근무자 · 근무 자리 · 변경 사유) ----------
  let cd=null, cfgBase='';
  const cfgSnap = () => JSON.stringify(cd);
  const wmDirty = () => !!(window.SY_WM && SY_WM.isDirty && SY_WM.isDirty());
  const cfgDirty = () => $('#cfgSave').classList.toggle('dirty', cfgSnap()!==cfgBase || wmDirty());
  //  설정 + 근무유형 한 창 (2026-12-09 운영팀 「설정이랑 근무유형을 하나로 합치자 · 근무일정표가 안 만들어져도 근무유형이 보여지도록」): 근무 기본(js/workmem.js)의 세 항목을 이 창 맨 앞에 끼움 — 근태 관리자(와 관리자 계정)에게만 보임 · 「저장」 하나로 둘 다 저장
  async function cfgOpen(sec){ await memP; await load({mem:1});   /* 창을 열기 직전에 새로 받음 — 다른 사람이 방금 더한 구분 · 사유를 옛 목록으로 덮어쓰지 않게 (2026-12-15) */ const def = n => (cfg.staff||[]).find(s=>s.name===n)||{};
    //  구분 = 지금 보고 있는 달의 구분 (2026-12-02 운영팀 「설정에서 구분을 변경했을 때 캘린더에 바로바로」) · 근무자의 구분은 이름이 같은 그 달 구분으로 맞춤
    const P=clone(W ? mpos() : posList()), toM = id => { if(!id || P.some(p=>p.id===id)) return id||''; const nm=(posList().find(p=>p.id===id)||{}).name; return (P.find(p=>p.name===nm)||{}).id || id; };
    const DF=attDef();
    cd={attIn:DF.in, attOut:DF.out, staff:roster().map(n=>({name:n, show:def(n).show||'', pos:toM(def(n).pos), t:String(def(n).t||'')})), out:(cfg.out||[]).filter(n=>memNames.includes(n)), pos:P, reasons:reasons().slice()};
    $('#defIn').value=DF.in; $('#defOut').value=DF.out;
    const M=$('#cfgModal'); let wm=false; if(window.SY_WM && SY_WM.mount && wmSee()){ try{ wm=await SY_WM.mount(M, {onDirty:()=>cfgDirty(), onErr:m=>showErr('#cfgErr', m)}); }catch(_){ wm=false; } }
    ['wmteam', 'wmmem'].forEach(k=>{ const s=M.querySelector('[data-sec="'+k+'"]'); if(!s) return; if(wm) delete s.dataset.hide; else s.dataset.hide='1'; });
    { const s=M.querySelector('[data-sec="fixst"]'); if(W){ delete s.dataset.hide; fixDraw(); } else s.dataset.hide='1'; }   // 「확정 · 초기화」 = 이 달 팀마다 확정 현황 + 확정 취소 · 초기화 (js/work/05-rules.js fixDraw · 2026-12-22)
    cfgBase=cfgSnap(); cfgDraw(); showErr('#cfgErr', ''); SY.setWin(M); SY.setShow(M, wm && sec ? sec : 'pos'); openM('#cfgModal'); }   // 2026-12-12 운영팀 「구분을 따로 하나로 빼기 · 근무유형은 멤버관리에서만 · 근무자탭은 없애기」: 항목 = 구분 · 팀 기본 구분 · 멤버 근무유형 · 변경 사유 — 근무유형을 만들고 고치는 칸(wmtype)과 「근무자」 항목을 뺌(근무자 자료 cfg.staff · cfg.out 은 그대로 두고 저장 때 그대로 다시 적음 · 읽는 곳도 그대로)   // 2026-12-09 운영팀: 「기본 근무 시각」 항목 없앰(근무유형마다 시각이 달라서 · 저장된 값 attIn · attOut 은 그대로 — 근무유형이 없는 사람의 기본) · 「구분」은 「팀 기본 구분」 항목 안으로 · 순서 = 구분 · 팀 기본 구분 → 멤버 근무유형   // 사이드바 설정 창 (헌법 열둘)
  const upBtn = (k, i) => i ? `<button type="button" class="wk-x" data-up="${k}" data-i="${i}" title="위로" aria-label="위로">↑</button>` : `<span class="wk-x"></span>`;
  const wmPos = () => { if(window.SY_WM && SY_WM.setPos && cd) SY_WM.setPos(cd.pos.map(p=>({id:p.id, name:String(p.name||'').trim()})).filter(p=>p.name)); };   // 고치는 중인 구분을 팀 기본 구분 · 멤버 근무유형의 고르기에 바로
  function cfgDraw(){ const P=cd.pos; wmPos();
    //  구분 지우기 = 팀 목록(근무 기본 창)과 같은 쓰레기통 아이콘 (2026-12-27 운영팀 · 전체 QA 질문)
    $('#cfgPos').innerHTML = P.map((p,i)=>`<li data-i="${i}">${SY.dragHandle()}<input data-cp="${i}" value="${esc(p.name)}" data-ime="ko" maxlength="16"><button type="button" class="ic-btn" data-del="pos" data-i="${i}" title="구분 지우기" aria-label="${esc(p.name)} 지우기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg></button></li>`).join('');
    $('#cfgWhy').innerHTML = cd.reasons.map((r,i)=>`<li data-i="${i}">${SY.dragHandle()}<input data-cw="${i}" value="${esc(r)}" data-ime="ko" maxlength="30"><button type="button" class="wk-x" data-del="reasons" data-i="${i}" title="빼기" aria-label="${esc(r)} 빼기">×</button></li>`).join('');
    cfgDirty(); }
  $('#cfgModal').addEventListener('input', e=>{ const t=e.target, d=t.dataset; if(!cd) return;
    if(t.id==='defIn') cd.attIn=t.value; else if(t.id==='defOut') cd.attOut=t.value; else if(d.cp!=null) cd.pos[+d.cp].name=t.value; else if(d.cw!=null) cd.reasons[+d.cw]=t.value; else return; cfgDirty(); });
  $('#cfgModal').addEventListener('change', e=>{ const t=e.target, d=t.dataset; if(cd && d.cp!=null) wmPos(); });
  $('#cfgModal').addEventListener('click', e=>{ const u=e.target.closest('[data-up]'), x=e.target.closest('[data-del]'); if(!cd) return;
    if(u){ const L=cd[u.dataset.up], i=+u.dataset.i; [L[i-1], L[i]]=[L[i], L[i-1]]; cfgDraw(); }
    if(x){ cd[x.dataset.del].splice(+x.dataset.i, 1); cfgDraw(); } });
  //  순서 바꾸기 = 끌어서 (2026-12-12 운영팀 「버튼이 아니라 · 우리가 쓰던 ui 로」 · 헌법 스물셋 SY.sortable) — 구분 · 변경 사유 둘 다 · 「저장」을 눌러야 저장(노란 점)
  [['#cfgPos', 'pos'], ['#cfgWhy', 'reasons']].forEach(([q, k])=>SY.sortable($(q), {item:'li', onEnd:rows=>{ if(!cd) return; const L=cd[k]; cd[k]=rows.map(r=>L[+r.dataset.i]).filter(x=>x!==undefined); cfgDraw(); }}));
  $('#posAddBtn').onclick = () => { const v=$('#posAdd').value.trim(); if(!v) return; if(cd.pos.some(p=>p.name.trim()===v)){ showErr('#cfgErr', '이미 있는 구분입니다.'); return; } showErr('#cfgErr', ''); cd.pos.push({id:'p'+opsId().slice(-6), name:v}); $('#posAdd').value=''; cfgDraw(); };
  $('#posAdd').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#posAddBtn').click(); } });
  $('#whyAddBtn').onclick = () => { const v=$('#whyAdd').value.trim(); if(!v) return; if(!cd.reasons.includes(v)) cd.reasons.push(v); $('#whyAdd').value=''; cfgDraw(); };
  $('#whyAdd').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#whyAddBtn').click(); } });
  const wmDone = () => { if(window.SY_WM && SY_WM.unmount) SY_WM.unmount(); document.dispatchEvent(new CustomEvent('sy-wm')); };   // 근무유형도 저장했으면 창을 닫은 뒤 그 달 근무표에 물음 (sy-wm → wmApply)
  $('#cfgSave').onclick = async () => { const wmD=wmDirty();
    if(cfgSnap()===cfgBase){ if(wmD){ const b0=$('#cfgSave'); b0.disabled=true; try{ await SY_WM.commit(); }catch(e){ showErr('#cfgErr', e.message); return; } finally{ b0.disabled=false; } closeM('#cfgModal', true); toast('저장했습니다.'); wmDone(); return; } closeM('#cfgModal'); return; }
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
    try{ if(wmD) await SY_WM.commit();
      const next=await putRow(CFG, CFGT, h=>{ h=h||{}; return {...h, staff, out, ...(W && W.posv!==2 ? {} : {pos, posv:2, ...(h.posv===2 ? {} : {pos0:Array.isArray(h.pos) ? h.pos : []})}), reasons:why, why5:1, attIn:ai, attOut:ao, log:[...(h.log||[]), {at:new Date().toISOString(), by:me, what:`설정 저장 (근무자 ${staff.length} · 자리 ${pos.length} · 사유 ${why.length}${defCh ? ` · 기본 출근 ${ai} · 퇴근 ${ao}` : ''})`}].slice(-200)}; }, '근무일정표 설정');
      cfg=next||cfg; closeM('#cfgModal', true); render(); toast('저장했습니다.');
      if(defCh && window.syAtt && window.syAtt.pull) window.syAtt.pull().catch(()=>{});
      if(posCh){ const what=[...M0.filter(p=>!pos.some(q=>q.id===p.id)).map(p=>`삭제 ${p.name}`), ...pos.filter(p=>!M0.some(q=>q.id===p.id)).map(p=>`추가 ${p.name}`), ...pos.filter(p=>M0.some(q=>q.id===p.id && q.name!==p.name)).map(p=>`${M0.find(q=>q.id===p.id).name} → ${p.name}`)];
        await edit(h=>{ h.pos=clone(pos); }, `구분 (설정) · ${what.join(' · ') || '순서'}`); }
      if(wmD) wmDone(); }
    catch(e){ showErr('#cfgErr', errMsg(e)); }
    finally{ b.disabled=false; } };

  // (2026-12-11 「알림」 창을 없앰 — 운영팀 「근태 구분이 필요 없어졌어 · 해당 내용 삭제」: 하나 남았던 「다음 달 근무표 만들기」 알림 · 담당 설정 · 머리줄 종 단추 · 상태 줄의 「담당」 글자 · 저장돼 있던 설정(commondb rules 'work')은 그대로 두고 읽지 않음)

  // ---------- 창 열고 닫기 · 확인 ----------
  function openM(id){ const M=$(id); M.hidden=false; const p=M.querySelector('.panel'); if(p) p.focus(); }
  function closeM(id, force){ const M=$(id); if(M.hidden) return; if(id==='#whyModal' && !force && whyDone){ const f=whyDone; whyDone=null; f(null); } M.hidden=true; }
  let askDone=null;
  //  no: 「취소」 자리 글자 · false 면 「확인」 하나만 (2026-12-17 추가 근무 안내)
  function ask(msg, yes, no){ return new Promise(ok=>{ askDone=ok; $('#askMsg').textContent=msg; $('#askYes').textContent=yes||'확인'; $('#askNo').hidden = no===false; $('#askNo').textContent = typeof no==='string' ? no : '취소'; openM('#askModal'); $('#askYes').focus(); }); }
  const askEnd = v => { const f=askDone; askDone=null; $('#askModal').hidden=true; f && f(v); };
  //  2026-12-03 운영팀 「근무 규칙을 바꿔도 캘린더에 적용이 안 돼」: js/common.js 의 SY.ask 가 페이지를 다 읽은 뒤(DOMContentLoaded) 같은 단추의 onclick 을 덮어써서
  //   이 화면의 확인 창(다시 채우기 · 확정 · 휴가 취소 · 구분 삭제 …)이 「예」를 눌러도 닫히기만 했음 → onclick 대신 addEventListener (SY.ask 쪽은 할 일이 없을 때 창만 닫으므로 같이 돌아도 됨)
  $('#askYes').addEventListener('click', () => askEnd(true)); $('#askNo').addEventListener('click', () => askEnd(false));
  //  × · Esc 로 닫을 때 그 창의 「저장」 에 노란 점(고친 것이 있음)이 있으면 먼저 묻는다 (2026-12-27 전체 QA · 운영팀 「고치는 창을 고친 채 닫으면 묻기」) — 저장 뒤 코드가 닫는 closeM 은 그대로
  async function tryClose(id){ const M=$(id); if(!M || M.hidden) return; if(M.querySelector('.btn.dirty') && !(await ask('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기'))) return; closeM(id); }
  document.querySelectorAll('.pmodal .win-x').forEach(x=>{ x.onclick = () => tryClose('#'+x.closest('.pmodal').id); });
  document.addEventListener('keydown', e=>{ if(e.key!=='Escape') return; if(document.querySelector('.whopop:not([hidden])')) return;
    if(!$('#askModal').hidden){ askEnd(false); return; }
    const open=[...document.querySelectorAll('.pmodal')].filter(m=>!m.hidden && m.id!=='askModal').pop(); if(open){ e.preventDefault(); tryClose('#'+open.id); } });

  // ---------- 누르기 ----------
  //  그날(YYYY-MM-DD)로 · 그 달(YYYY-MM)로 — 달이 바뀌면 그 달 근무표를 다시 읽음
  function goDay(d){ const m=d.slice(0,7), ch=m!==ym; ym=m; selDay = d.length>7 ? d : ''; if(ch){ if(loaded) team=pickTeam(); W=wOf(); medit=false; } urlSet(); render(); if(ch) load(); }
  document.addEventListener('click', e=>{ const t=e.target;
    if(t.closest('#makeBtn')){ makeNow(); return; }
    if(t.closest('#cfgBtn')){ cfgOpen(); return; }
    if(t.closest('#wmBtn')){ if(window.SY_WM && wmSee()) SY_WM.open().catch(er=>toast(errMsg(er))); return; }   // 근무 기본 창 (멤버관리와 같은 창 · js/workmem.js)
    //  주 단추 (2026-12-12): PC = 고른 날을 7일 앞 · 뒤로(그 주에 오늘이 있으면 오늘) — 달이 바뀌면 그 달 근무표로 · 휴대폰 = 예전대로 달 · 「이번 주」 = 오늘
    if(t.closest('#prevM') || t.closest('#nextM')){ const k=t.closest('#prevM') ? -1 : 1;
      if(MOB.matches){ goDay(''+opsYmAdd(ym, k)); return; }
      const L=weekOf(addD(selDay, 7*k)); let g=L.includes(today) ? today : L[0];
      //  달이 걸친 주(11/29 ~ 12/5)에서 첫날의 달 근무표가 없고 다른 달 근무표가 있으면 그 달로 — 있는 근무표 칸이 「근무표 만들기」 에 가려지지 않게 (2026-12-26 전체 QA)
      if(g===L[0]){ const m0=L[0].slice(0,7), m1=L[6].slice(0,7); if(m0!==m1 && !hist(opsWorkId(m0, team)) && hist(opsWorkId(m1, team))) g=L.find(d=>d.slice(0,7)===m1); }
      goDay(g); return; }
    if(t.closest('#thisW')){ goDay(today); return; }
    const pe=t.closest('[data-posedit]'); if(pe){ pgOpen(+pe.dataset.posedit); return; }
    const de=t.closest('[data-dayedit]'); if(de){ dayOpen(de.dataset.dayedit); return; }
    { const ck=t.closest('.wk-chip[data-tm], .wk-rosn[data-tm]'); if(ck && !t.closest('[data-mdel]')){ if(W){ if(ck.matches('.wk-rosn[data-off]')) offToWork(ck); else chipOpen(ck); } return; } }   // 근무 자리 이름표 누르기 = 그날 출퇴근 시각 창 (2026-12-04 · 끌어 옮기기는 그대로)
    if(t.closest('.wk-g .wk-chip')) return;   // 다른 달에 걸친 날의 이름표(보기만)
    const sd=t.closest('[data-sel]'); if(sd){ if(sd.dataset.sel.slice(0,7)!==ym){ goDay(sd.dataset.sel); return; } selDay=sd.dataset.sel; render();
      if(!MOB.matches && !matchMedia('(min-width:1280px)').matches){ const A=$('#attPanel'); if(A.getBoundingClientRect().top>innerHeight*0.6) A.scrollIntoView({behavior:'smooth', block:'start'}); return; }   // 두 열이 안 되는 폭: 아래 2열로
      const D=$('.wk-mday'); if(D && D.getBoundingClientRect().top>innerHeight*0.6) D.scrollIntoView({behavior:'smooth', block:'start'}); return; }
    if(t.closest('#meditBtn')){ medit=!medit; render(); return; }
    const ao=t.closest('[data-atopen]'); if(ao && window.syAtt){ window.syAtt.open(ao.dataset.atopen, selDay); return; }
    const md0=t.closest('[data-mdel]'); if(md0){ moveChip({day:selDay, pos:md0.dataset.mdel, s:md0.dataset.s}, {day:selDay, pos:''}, false); return; } });
  document.addEventListener('change', e=>{ const s=e.target.closest && e.target.closest('[data-madd]'); if(!s || !s.value) return; const n=s.value; s.value='';
    moveChip({day:selDay, pos:'', s:n}, {day:selDay, pos:s.dataset.madd}, false); });
  document.addEventListener('keydown', e=>{ const ck=e.target.closest && e.target.closest('.wk-chip[data-tm], .wk-rosn[data-tm]'); if(ck && W && (e.key==='Enter' || e.key===' ')){ e.preventDefault(); if(ck.matches('.wk-rosn[data-off]')) offToWork(ck); else chipOpen(ck); } });   // 키보드로 이름표 → 그날 시각
  MOB.addEventListener ? MOB.addEventListener('change', render) : MOB.addListener(render);

  // ---------- 시작 ----------
  const paintMemList = () => { $('#memList').innerHTML=memNames.map(n=>`<option value="${esc(n)}">`).join(''); };
  //  멤버 목록 (2026-12-15 운영팀 「멤버관리에서 바뀐 것이 근무일정표에 반영이 안 돼」 — 예전에는 화면을 열 때 한 번만 받았음): 저절로 다시 받을 때마다 같이 받음 · 15초 안에 받았으면 그대로(force 면 꼭) · 바뀌었으면 이름 목록 · 근태 관리자 칸을 다시
  let memAt=0, memBusy=null;
  const memPull = force => { if(memBusy) return memBusy; if(!force && memAt && Date.now()-memAt<15000) return Promise.resolve();
    memBusy=SY.call({action:'members'}).then(j=>{ memAt=Date.now(); const L=[...new Set((j.members||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko'));
      if(L.join('\n')!==memNames.join('\n')){ memNames=L; paintMemList(); admPaint(); } }).catch(()=>{}).finally(()=>{ memBusy=null; }); return memBusy; };
  const memP = memPull(true);
  render(); load();
  //  머리줄(초록 띠) 높이 → --wk-hd: 캘린더 요일 줄 · 2열 상자가 그 바로 아래에 따라붙음 (2026-12-02 · 글자 크기 · 폭이 바뀌어도)
  //  + 캘린더 제목 줄(달 이동 · 단추) 높이 → --wk-th: 요일 줄이 그 아래에 (PC 만 · 휴대폰은 제목 줄이 붙지 않음)
  const hdEl=document.querySelector('body > header'), thEl=$('.wk-panel h2.wk-title'), hdSet=()=>{ const S=document.documentElement.style; S.setProperty('--wk-hd', (hdEl ? hdEl.offsetHeight : 0)+'px'); S.setProperty('--wk-th', (thEl && !MOB.matches ? thEl.offsetHeight : 0)+'px'); };
  hdSet(); if(window.ResizeObserver){ const ro=new ResizeObserver(hdSet); if(hdEl) ro.observe(hdEl); if(thEl) ro.observe(thEl); } addEventListener('resize', hdSet);
  document.addEventListener('sy-att', ()=>load());   // 근태 창에서 찍거나 고치면 2열도 바로
  //  내 팀 · 관리자 직책을 새로 알게 되면(첫 화면을 거치지 않고 열었거나 멤버관리에서 바뀜) 단추(내 팀만)를 다시 맞춤 (2026-12-17)
  document.addEventListener('sy-teams', ()=>{ if(loaded && !syncBusy()) render(); });
  //  다른 창 · 다른 PC 에서 바뀐 것을 저절로 받기 (2026-12-15 운영팀 「나의 할일이 실시간으로 연동되듯 여기에서도」 — 첫 화면 대시보드(js/portal/05-today-due.js)와 같은 길 · 같은 간격)
  //   같은 브라우저의 다른 창이 저장하면 그 순간(SY.live.on · 멤버를 더하고 뺀 것은 SY.live.onMem) · 다른 PC 가 저장하면 약 1초 안(SY.live.onRev) · 20초마다 · 이 창으로 돌아올 때
  //   예전: 60초마다 한 번 + 멤버 목록은 화면을 열 때 한 번뿐 → 멤버관리에서 고친 직후 「근무표 만들기」 · 「초기화」 가 옛 값으로 돌았음
  //   창이 열려 있거나 · 끄는 중이거나 · 칸을 고르는 중이면 미뤘다가(1.5초마다 다시 봄 · 서버에는 묻지 않음) 끝나면 반영 — 손으로 채운 칸은 건드리지 않음(받아서 다시 그리기만 · 근무표에 쓰는 일은 없음)
  const syncBusy = () => { const a=document.activeElement;
    return !!drag || document.documentElement.classList.contains('sy-sorting') || !!document.querySelector('.pmodal:not([hidden]), .sy-set:not([hidden]), .whopop:not([hidden])')
      || !!(a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && a.type!=='checkbox' && a.getClientRects().length); };
  let syncT=0, syncO={};
  function syncSoon(ms, o){ o=o||{}; syncO={force:syncO.force || o.force || o.auto===false, mem:syncO.mem || o.mem}; clearTimeout(syncT);
    syncT=setTimeout(()=>{ if(document.visibilityState!=='visible' || !loaded) return;   // 안 보이는 창은 돌아올 때(visibilitychange) 한 번에
      if(syncBusy()){ syncSoon(1500); return; }
      const q=syncO; syncO={}; load({auto:!q.force, mem:q.mem}); }, ms||0); }
  const syncRel = m => { const id=String(m.t==='del' ? m.id : (m.item||{}).id||''); return m.t==='del' || /^(work|att)/.test(id) || id===OPS_TEAM_ID || id==='calendardb' || (m.item||{}).callType==='휴가'; };   // 근무표가 읽는 줄
  try{ SY.live.on(m=>syncSoon(150, {force:syncRel(m)})); SY.live.onRev(()=>syncSoon(0)); if(SY.live.onMem) SY.live.onMem(()=>syncSoon(150, {mem:1})); }catch(_){}
  setInterval(()=>syncSoon(0), 20000);
  window.addEventListener('focus', ()=>syncSoon(0));
  document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible') syncSoon(0); });
})();
