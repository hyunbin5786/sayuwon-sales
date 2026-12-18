// ▣ js/accident/01-base.js — 사고현황 접수(accident.html)의 바탕: 맨 위 설명 · 진행 단계 · 담당 · 고칠 수 있는 사람 · 추후과업 「언제」 · 작은 도구
// ===== 사고현황 접수 (accident.html) — 이 페이지의 칸 · 목록 · 담당자 잠금 · 추후과업 · 메모. 저장 · 접수 창은 js/opsboard.js (운영보조 공통 엔진) =====
// 2026-11-28 다시 만듦: 예전 사고 현황판(인수인계 자료)의 항목을 이 시스템의 화면 모양으로 옮김 — 자세한 규칙은 docs/화면/46-사고현황-접수.md
//  · 칸: {k 저장 이름, l 화면 이름, type, req 꼭 넣기, def 처음 값, show 보일 조건, w:2 두 칸 너비, ph 안내 글씨, list 고를 값(직접 적어도 됨)} · type:'head' = 묶음 제목 · html = 직접 그리는 칸
//  · 예전 기록(날짜 · 시각 · 유형 · 장소 · 관련자 · 연락처 · 내용 · 조치 · 상태 · 담당 · 메모)의 저장 이름은 그대로 — 화면 이름만 바뀜. 예전 상태 「처리 중」 · 「접수」→ 사고 발생 · 「완료」→ 처리 완료 로 읽음 (accStatus)
//  · 단계: 사고 발생 → 보험 접수 → 손해사정사 현장 방문 → 손해사정중 → 처리 완료 (보험까지 가지 않는 사고는 사고 발생에서 바로 처리 완료 · 1단계 이름은 2026-12-10 「접수」에서 바꿈)
//  · 담당자(d.owner · 없으면 접수한 사람)만 고침 · 단계 바꿈 · 삭제. 다른 사람은 보기 + 「처리 이력 · 메모」 남기기만 (단체예약의 영업 담당자와 같은 방식 · 화면에서만 막음 — 서버는 로그인만 확인)
//  · 추후과업 = 「개인업무」 줄 (d.acc = 이 사고의 id) → 그 사람의 「나의 할일」(기타 개인 업무)에 뜸. 새 사고 = 담당자에게 한 건 · 다른 사람이 메모를 남기면 담당자에게 「메모 확인」 한 건
//  · 고객 이름 · 연락처는 공유 기록의 요약(summary) · 추후과업 제목에 넣지 않음 (장소 · 구분만)
const ACC_ST = ['사고 발생','보험 접수','손해사정사 현장 방문','손해사정중','처리 완료'];
const ACC_OPEN = ACC_ST.slice(0, 4);
const accStatus = d => { const s=d.status||''; return ACC_ST.includes(s) ? s : /완료|종결/.test(s) ? '처리 완료' : ACC_ST[0]; };   // 2026-12-10 1단계 이름 「접수」→「사고 발생」 — 예전에 「접수」로 저장된 기록 · 로그인 없이 들어온 기록(서버 accAdd 는 그대로 「접수」)은 여기서 1단계로 읽음 (저장된 값은 그 사고를 저장할 때 새 이름으로)
const accMe = () => (typeof user!=='undefined' && user.name) || '';
const accOwner = (d, r) => String((d && d.owner) || (r && (r.owner || r.takenBy)) || '').trim();   // 첫 담당자 (예전 한 사람 값 · 줄의 owner)
//  담당자 여러 명 (2026-12-05 운영팀 「모든 담당 선택지는 1명 이상」): d.owner = 첫 사람 + d.owners = 모두 (SY.setOwners · 예전 한 사람 기록은 그대로 읽힘) · 담당자 누구나 고침
const accOwners = (d, r) => d && Array.isArray(d.owners) && d.owners.length ? SY.names(d.owners) : SY.names(accOwner(d, r));
const accSame = (a, b) => SY.names(a).slice().sort().join(',')===SY.names(b).slice().sort().join(',');
const accTkOwners = d => SY.ownersOf(d);   // 과업의 맡은 사람들 (d.owner + d.owners)
const accMine = x => { const L=accOwners(x.d, x.r); return !L.length || L.includes(accMe()); };
const accCan = x => accMine(x) || SY_TEAM.admin();   // 고칠 수 있나 = 담당자 · 관리자(멤버관리 직책 · 2026-12-08) — 「내 사고」 세기 · 넘기기는 accMine 그대로
const accEd = () => typeof editRow!=='undefined' && !!editRow;   // 고치는 중 (새로 접수하는 중이 아님 · opsboard.js editRow)
const accTel = l => ({type:'tel', ph:'010-0000-0000', fmt:'phone', bad:(v, touched)=>!v || !touched || /^(\d{2,4}-\d{3,4}-\d{4}|1\d{3}-\d{4})$/.test(v) ? '' : l+'를 010-0000-0000 처럼 넣어 주세요 (지금: '+v+')'});
// 단계를 바꾸면 그 단계의 날짜가 비어 있을 때 오늘로
function accStageDate(d){ const s=accStatus(d), t=opsToday();
  if(s==='보험 접수' && !d.rcptDate) d.rcptDate=t;
  if(s==='손해사정사 현장 방문' && !d.visitDate) d.visitDate=t;
  if(s==='손해사정중' && !d.adjDate) d.adjDate=t;
  if(s==='처리 완료' && !d.procDate) d.procDate=t; }
const accWhen = d => `${opsDateLabel(d.date)}${d.time?' '+d.time:''}`;
// 예전 현황판에서 옮길 때 사고 내용이 없던 기록에 넣어 둔 글(「(예전 사고 현황판에서 옮긴 기록 · …)」)은 빈 것으로 본다 (2026-11-28 운영팀 · 열면 칸이 비어 보이고 저장하면 자료에서도 빠짐)
const accWhat = d => { const s=String((d && d.what)||''); return /^\s*[(（]?\s*예전 사고 현황판에서 옮긴 기록[^)）\n]*[)）]?\s*$/.test(s) ? '' : s; };
// 목록 순서 = 사고 일시가 늦은 것부터 (2026-11-28 운영팀). 날짜 · 시각을 숫자로 바꿔 견준다 — 예전 기록의 「2025.3.4」 · 「9:30」 · 「오후 2시」 같은 모양도 제 자리에 오게 (글자로 견주면 9:30 이 14:00 보다 뒤로 간다). 날짜가 없으면 맨 아래
const accKey = d => { const m=/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(String(d.date||'')), ts=String(d.time||''), t=/(\d{1,2})\s*[:시]\s*(\d{1,2})?/.exec(ts);
  let h=t ? +t[1] : 0; if(t && /오후|PM|pm/.test(ts) && h<12) h+=12;
  return (m ? (+m[1])*10000 + (+m[2])*100 + (+m[3]) : 0)*10000 + (t ? h*60 + (+t[2]||0) : 0); };
const accByWhen = (a, b) => accKey(b.d)-accKey(a.d) || String(b.r.saved||'').localeCompare(String(a.r.saved||''));
const accWon = n => (Math.round(+n||0)).toLocaleString('ko-KR');

