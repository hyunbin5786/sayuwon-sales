// ===== 나의 할일 과업 한 줄 (2026-11-21): 시스템 과업(단체 · 개인고객 추후 과업)이든 직접 넣은 업무든 모두 같은 모양 =====
//  [☐ 이름] / [출처 · 구분] [마감] [반복] [＋ 메모] [＋ 세부] [삭제] / 메모 / 세부 과업
//  고치는 팝업 없이 줄 안의 버튼으로 바로: 이름 · 메모를 누르면 그 자리에서 글 칸 → Enter · 칸을 벗어나면 저장, 마감 = 날짜 칸(누르면 달력), 반복 · 구분 = 고르기
//  kind: g = 단체 예약 과업 · p = 개인고객 통화 과업 · e = 직접 넣은 업무(기타 개인 업무)
//  group.js 의 전역(cache · tasksOf · parseHist · store · etcPut · etcMine …)을 씀 → group.js 다음에 불러옴

// 마감 없음 (2026-11-24): 날짜 칸에서 달력의 「삭제」를 누르면 마감을 없앰 — 단체 · 개인고객 과업은 마감 = TK_NODUE(9999-12-31)로 저장(맨 아래로 · 지남 · 오늘 마감에 안 듦 · 화면엔 「마감 없음」) · 직접 넣은 업무는 「마감 없음」(repeat later)
var TK_NODUE='9999-12-31';
const tkDueShow = d => d===TK_NODUE ? '' : (d||'');
// ---------- 줄 자료 ----------
function tkFromG(r, t){
  const ds=DOC_SUBS[t.id], subs=[...(ds ? ds.map(([k,l])=>({id:'d:'+k, title:l, done:!!(t.subs||{})[k], fixed:true})) : []), ...(t.xsubs||[]).map(x=>({id:x.id, title:x.title, done:!!x.done}))];
  const chg = t.id==='pplchk' ? pplChanges(t) : t.id==='erpfix' ? (t.changes||[]) : [];   // 무엇이 바뀌었는지 (예약 내역&전산 내역 확인 · 전산 예약 수정, 2026-11-21)
  return { kind:'g', rid:r.id, tid:t.id, day:'', at:t.at||r.saved||'', title:t.title, due:tkDueShow(t.due), time:SY.timeOk(t.time), done:!!t.done, memo:t.memo||'', subs, chg,
    src:`단체 · ${r.org||r.contact||'(업체 미정)'}${r.date?' · 방문 '+dateLabel(r.date):''}`, srcAttr:`data-myopen="${esc(r.id)}"`, canDel: !!t.custom, who: SY.whoList(t).length ? SY.whoList(t) : SY.names([SY.taskOwn(r)]) };
}
function tkFromP(r, t){
  return { kind:'p', rid:r.id, tid:t.id, day:'', at:t.at||r.saved||'', title:t.title, due:tkDueShow(t.due), time:SY.timeOk(t.time), done:!!t.done, memo:t.memo||'', subs:(t.xsubs||[]).map(x=>({id:x.id, title:x.title, done:!!x.done})),
    src:`개인 · ${r.contact||'(이름 없음)'}${r.date?' · '+dateLabel(String(r.date).slice(0,10)):''}`, srcAttr:`data-popen="${esc(r.id)}"`, canDel:false, who: pTaskWho(r, t) };
}
function tkFromE(o, day, extra){
  const d=o.d, rep=d.repeat||'none', sd=SY_TASK.subsOf(d, day);   // 반복 없음 · 마감 없음은 마감일이 바뀌어도 같은 체크 (2026-12-19)
  const acc = d.acc ? accTkSrc(d) : null;   // 사고현황 접수에서 만든 과업 (2026-11-28): 단체 과업 줄처럼 — 이름은 과업 글만 · 「사고 · 장소 · 사고일」 단추(누르면 그 사고) · 구분 · 반복 칸 없이 마감만
  //  2026-11-30: 다른 화면에서 생긴 과업도 모두 같게 (js/opslib.js opsTaskLink — 공통 업무 배정 · 담당 자동 배정 · 예약 취소 요청 · d.link) — 「분실물」 · 「기업 프로모션」 … 단추(누르면 그 화면)
  const lk = !acc && typeof opsTaskLink==='function' ? opsTaskLink(d) : null;
  return { kind:'e', rid:o.r.id, tid:'', day:day||'', at:o.r.saved||'', title: acc ? acc.title : d.title, ...(acc ? {src:acc.src, srcAttr:`data-accopen="${esc(d.acc)}"`, link:1} : lk ? {src:lk.src, srcAttr:`data-goopen="${esc(lk.href)}"`, link:1} : {}), due: rep==='later' ? '' : (day||''), time:SY.timeOk(d.time), done:false, memo: acc && /^사고현황 접수 › /.test(d.memo||'') ? '' : (d.memo||''), d, rep,
    subs:(d.subs||[]).map(s=>({id:s.id, title:s.title||s.t||'', done:!!sd[s.id]})), canDel:true, who: SY.ownersOf(d, o.r), ...(extra||{}) };
}
// 마감 순 (마감 없음은 맨 뒤)
//  같은 날이면 시각을 넣은 과업이 먼저 · 이른 시각부터 (2026-12-01)
const tkTimeKey = T => T.time || '99:99';
//  2026-12-04 운영팀 「시간이 있는 것들을 상단에 알림 시각 기준으로 오름차순 · 그 다음 시간이 없는 것은 등록순 · 최근 등록일수록 상단 · 둘 사이에 선」:
//  ① 시각이 있는 과업 = 그 날 · 시각이 이른 것부터 ② 시각이 없는 과업 = 등록한 때가 늦은 것부터(tkAt) — 두 묶음 사이 가로선(tkListHTML · 목록에 _split 표시)
//  등록한 때 = 단체 · 개인고객 과업의 t.at(없으면 그 기록의 saved) · 직접 넣은 업무의 기록 saved(처음 넣은 때 · 고쳐도 그대로) · 근태는 오늘
const tkAt = T => { const r=T._r||{}, t=T._t||{}; return String(T.at || t.at || r.saved || ''); };
//  2026-12-12 운영팀 「나의 할일은 모든 각 구분에서 다 마감일 순으로 · 같은 마감일인 경우 늦게 등록된 순으로」: 위 2026-12-04 규칙(시각 있는 것 위 · 사이 가로선)을 바꿈
//  → 어느 목록이나 ① 마감일이 이른 것부터(지난 것이 맨 위 · 마감 없음은 맨 아래) ② 마감일이 같으면 등록한 때가 늦은 것부터(tkAt) — 시각이 있든 없든 같음 · 가로선 없음
//  이 한 함수(tkOrder · tkSort)를 오늘까지 · 개인예약 · 단체예약 · 내가 만든 구분 · 구분 없음 · 마감 없음 · 과업 알림 · 첫 화면이 모두 씀
const tkDueKey = T => T.due || '9999-99-99';
const tkOrder = (a,b) => tkDueKey(a).localeCompare(tkDueKey(b)) || tkAt(b).localeCompare(tkAt(a)) || String(b.rid+b.tid).localeCompare(String(a.rid+a.tid));
//  2026-12-05 운영팀 「나의 할일에서 과업들 순서를 드래그로」 (헌법 스물셋 · SY.sortable): 시각이 없는 과업은 손잡이를 끌어 순서를 바꿈 — 시각이 있는 과업은 그대로 위에서 시각 순
//  저장 = 내 개인업무목록 줄(etcCatRec)의 torder (과업 열쇠 「kind|기록id|과업id」의 차례 · 사람마다 · js/group/16-etc-tasks.js etcSaveTorder) — 과업 · 예약 자료는 건드리지 않음
//  그릴 때(tkManual): 기본 차례(최근 등록이 위)로 놓은 뒤, 순서가 저장된 과업끼리만 저장된 차례로 그 자리들에 다시 놓음 → 새로 생긴 과업은 기본 자리(위) 그대로 · 한 번 끌면 그 목록의 과업은 모두 저장된 차례
//  같은 과업이 여러 목록(오늘까지 · 구분)에 나와도 차례는 하나 · 못 끄는 것: 시각 있는 과업 · 완료한 과업 · 그때그때 만드는 근태 과업(kind a)
const tkOKey = T => [T.kind, T.rid, T.tid].join('|');
//  2026-12-12: 끌어서 바꾼 차례는 「마감일이 같은 과업끼리」만 — 마감일 순이 늘 먼저(다른 날짜 사이로 끌어 놓으면 마감일 자리로 돌아감)
//   저장 칸을 torder → tord2 로 바꿈: 예전에 끌어 둔 차례(torder · 그대로 남겨 둠 · 읽지 않음) 때문에 같은 마감일의 「늦게 등록된 순」이 처음부터 어긋나지 않게
const tkOrdSaved = () => { try{ const o=JSON.parse((etcCatRec()||{}).history||'{}').tord2; return Array.isArray(o) ? o : []; }catch(_){ return []; } };
const tkMovable = T => !T.time && !T.done && T.kind!=='a';
function tkManual(list){ list._drag=true; const G=tkOrdSaved(); if(!G.length) return list;
  const rk=new Map(G.map((k,i)=>[k,i])), by=new Map(); list.forEach((T,i)=>{ if(tkMovable(T) && rk.has(tkOKey(T))){ const k=tkDueKey(T); if(!by.has(k)) by.set(k, {slots:[], got:[]}); by.get(k).slots.push(i); by.get(k).got.push(T); } });
  by.forEach(({slots, got})=>{ if(got.length>1){ got.sort((a,b)=>rk.get(tkOKey(a))-rk.get(tkOKey(b))); slots.forEach((i,n)=>{ list[i]=got[n]; }); } });
  return list; }
const tkSort = list => tkManual(list.slice().sort(tkOrder));

// ---------- 줄 그리기 ----------
function tkDueTxt(due){ const today=ymd(new Date()), n=daysFrom(today, due); return n<0 ? `<b class="late">${-n}일 지남</b>` : n===0 ? '<b class="late">오늘</b>' : `${n}일 남음`; }
//  반복 표시 (2026-12-19 운영팀 「반복이 정해진 과업은 반복이 정해져 있다는 것도 표시」): 매일 · 매주 · 매달 과업의 이름 옆 선 그림 반복 아이콘 + 「매주」 (말풍선 = 요일 · 날짜까지)
const TK_REP_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>';
const tkRepTag = T => { const r=T.kind==='e' && T.d ? T.d.repeat : ''; if(!/^(daily|weekly|monthly)$/.test(r||'')) return ''; const full=opsRepeatLabel(T.d), short=r==='daily' ? '매일' : r==='weekly' ? '매주' : '매달';
  return `<span class="tk-repic" title="반복 · ${esc(full)}" aria-label="반복 ${esc(full)}">${TK_REP_SVG}${short}</span>`; };
//  담당 바꾸기 (2026-12-19 · 그 사람의 나의 할일 group.html?my=1&as= 에서만 · 관리자 · 그 팀 팀장): 공통 SY.whoBtn · 먼저 보이는 후보 = 그 사람의 팀 멤버(「다른 팀 보기」로 모두)
const tkWhoOn = () => typeof MY_AS!=='undefined' && !!MY_AS && typeof myAsOn==='function' && myAsOn();
const tkWhoPool = () => { const h=myTeamH(); if(!h) return null; const M=SY_TEAM.of(h, MY_AS); if(!M.length) return null; return (MEMBER_NAMES||[]).filter(n=>n===MY_AS || SY_TEAM.of(h, n).some(id=>M.includes(id))); };
const tkWhoBtn = (T, key) => { if(!tkWhoOn() || T.done || !['e','g','p'].includes(T.kind)) return ''; const pool=tkWhoPool();
  return SY.whoBtn({sel:T.who||[], names:MEMBER_NAMES||[], def:'담당 없음', ...(pool ? {pool, mine:0} : {}), attrs:`data-tkwho="${key}" aria-label="담당 바꾸기" title="담당 바꾸기"`, cls:'tk-ctl tk-who'}); };
function tkHTML(T, mv){   // mv (2026-12-05): 1 = 끌 수 있는 줄(손잡이) · 2 = 끄는 목록 안의 못 끄는 줄(손잡이 자리만 비움 — 체크 칸이 같은 줄에 서게) · 없음 = 손잡이 없음
  const today=ymd(new Date()), key=esc([T.kind, T.rid, T.tid, T.day].join('|'));
  const grip = mv===1 ? SY.dragHandle() : mv===2 ? '<span class="sy-drag off" aria-hidden="true"></span>' : '';
  //  근태 「출근 찍기」 · 「퇴근 찍기」 (2026-12-01 · js/opslib.js opsAttTasks): 체크 = 지금 시각으로 찍기 (js/group/16-etc-tasks.js attDone) · 이름 · 마감은 못 고침
  if(T.kind==='a') return `<li class="tk today${grip?' tk-g':''}" data-tk="${key}"><div class="tk-main">${grip}<label class="my-ck" title="체크하면 지금 시각으로 찍음"><input type="checkbox" data-attck="${esc(T.tid)}"></label><span class="tk-title">${esc(T.title)}</span></div>`
    + `<div class="tk-meta"><button type="button" class="tk-ctl tk-src" ${T.srcAttr} title="근태 창 (출근 · 퇴근 시각)">근태</button><span class="tk-when">${esc(opsDateLabel(T.day))} <small>${tkDueTxt(T.due)}</small>${T.time ? ` <b class="tk-time" title="알림 시각">${esc(T.time)}</b>` : ''}</span></div></li>`;
  const cls = T.done ? ' done' : T.due && T.due<today ? ' late' : T.due===today ? ' today' : '';
  const ck = T.done
    ? `<label class="my-ck" title="체크를 풀면 다시 열림"><input type="checkbox" checked ${T.kind==='e' ? `data-etcundo="${esc(T.rid)}|${esc(T.day)}"` : `data-myunck="${T.kind}|${esc(T.rid)}|${esc(T.tid)}"`}></label>`
    : T.kind==='e' ? `<label class="my-ck" title="체크하면 그날 완료"><input type="checkbox" data-etcdone="${esc(T.rid)}|${esc(T.day||today)}"></label>`
    : myCk({r:{id:T.rid}, personal:T.kind==='p'}, {id:T.tid});
  const title = `<button type="button" class="tk-ctl tk-title" data-tkt title="눌러서 이름 고치기">${T.done?`<s>${esc(T.title)}</s>`:esc(T.title)}</button>`;
  if(T.done) return `<li class="tk${cls}" data-tk="${key}"><div class="tk-main">${ck}${title}</div>${T.src?`<div class="tk-meta"><button type="button" class="tk-ctl tk-src" ${T.srcAttr} title="그 예약 · 통화 열기">${esc(T.src)}</button></div>`:''}</li>`;
  const meta=[];
  if(T.kind==='e' && T.link) meta.push(`<button type="button" class="tk-ctl tk-src" ${T.srcAttr} title="${T.d.acc ? '그 사고 열기' : '그 화면으로'}">${esc(T.src)}</button>`);
  else if(T.kind==='e'){
    meta.push(`<select class="tk-ctl tk-cat" data-tkcat title="구분 바꾸기"><option value="">${ETC_NOCAT}</option>${catOrder().filter(c=>c!==CAT_N).map(c=>`<option value="${esc(c)}"${c===etcCatOf(T.d)?' selected':''}>${esc(catLabel(c))}</option>`).join('')}</select>`);
    meta.push(`<select class="tk-ctl tk-rep" data-tkrep title="반복 바꾸기">${REP_OPTS.map(([k,l])=>`<option value="${k}"${T.rep===k?' selected':''}>${l}</option>`).join('')}</select>`);
    if(T.rep==='weekly') meta.push(`<span class="tk-ctl tk-dows">${[1,2,3,4,5,6,0].map(i=>`<button type="button" class="${(T.d.dows||[]).includes(i)?'on':''}" data-tkdow="${i}">${DOW[i]}</button>`).join('')}</span>`);
    if(T.rep==='monthly') meta.push(`<select class="tk-ctl tk-dom" data-tkdom title="매달 날짜">${Array.from({length:31},(_,i)=>i+1).map(n=>`<option value="${n}"${String(T.d.dom||1)===String(n)?' selected':''}>${n===31?'말일':n+'일'}</option>`).join('')}</select>`);
  } else meta.push(`<button type="button" class="tk-ctl tk-src" ${T.srcAttr} title="그 예약 · 통화 열기">${esc(T.src)}</button>`);
  // 마감: 반복 없음 · 시스템 과업 = 날짜 칸(누르면 달력), 마감 없음 = 빈 날짜 칸, 반복 = 이번 날짜(글자)
  //  알림 시각 (2026-12-01 · 2026-12-02 날짜 칸에 합침): 날짜를 고르면 시각도 고를 수 있음(「시각 없음」 = 날짜만) · 시각이 있으면 날짜 옆 「14:30」(바꾸기 · 빼기) · 반복 업무는 「12/1(화) 오늘」 글자를 누르면 그 날마다의 시각
  //  그 시각 몇 분 전에 과업 알림 (나의 할일 설정 · js/group/15-lock-popups.js checkTimed)
  if(T.kind!=='e' || T.rep==='none' || T.rep==='later') meta.push(`<span class="tk-ctl tk-due" title="눌러서 마감 바꾸기">${dboxHTML(SY.timeAttrs(T.time, `data-tkdue data-nodue data-tktime="${key}"`), T.due)}${T.due ? SY.timeBtn(T.time, `data-tktime="${key}"`) : ''}${T.due?`<small>${tkDueTxt(T.due)}</small>`:'<small>마감 없음</small>'}</span>`);
  //  2026-12-02 운영팀 「매주 특정 요일에 반복되는 과업은 「12/2(수) 오늘」 단추를 없애 줘」: 매주 반복은 날짜 글자 없이 · 시각을 넣어 둔 것만 「14:30」(누르면 바꾸기 · 빼기)
  else if(T.day && T.rep==='weekly'){ if(T.time) meta.push(SY.timeBtn(T.time, `data-tktime="${key}"`).replace('class="timepick', 'class="tk-ctl timepick')); }
  else if(T.day) meta.push(SY.timeBtn(T.time, `data-tktime="${key}"`, `${esc(opsDateLabel(T.day))} <small>${tkDueTxt(T.day)}</small>`).replace('class="timepick', 'class="tk-ctl tk-when timepick'));
  if(T.before && T.before.length) meta.push(`<button type="button" class="tk-ctl tk-add etc-past" data-etcpast="${esc(T.rid)}" title="${esc(T.before.map(opsDateLabel).join(', '))}">지난 ${T.before.length}일 모두 완료</button>`);
  const wb=tkWhoBtn(T, key); if(wb) meta.push(wb);
  const n=T.subs.filter(s=>s.done).length;
  if(T.kind==='e' && T.link && tkWhoOn()) T={...T, canDel:false};   // 그 사람의 나의 할일: 다른 화면에서 저절로 생긴 업무(사고 · 공통 업무 배정 · 취소 요청 …)는 삭제 단추 없이 담당만 바꿈 (2026-12-19)
  // 2026-11-21: 삭제 = 카드 오른쪽 위 × · 세부 과업 · 메모는 단체예약 추후 과업처럼 칸을 미리 둠 · 바뀐 내용은 나의 할일에 안 씀 (단체예약 추후 과업 아래에만)
  return `<li class="tk${cls}${T.canDel?' has-x':''}${mv===1?' tk-g tk-mv':mv===2?' tk-g':''}" data-tk="${key}">${T.canDel?`<button type="button" class="tk-ctl tk-x ic-btn" data-tkdel title="이 과업 삭제" aria-label="과업 삭제"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 12.5h9l1-12.5"/><path d="M10 11v5.5M14 11v5.5"/></svg></button>`:''}<div class="tk-main">${grip}${ck}${title}${tkRepTag(T)}${T.subs.length?`<small class="tk-cnt">세부 ${n}/${T.subs.length}</small>`:''}</div>`
    + `<div class="tk-meta">${meta.join('')}</div>`
    + `<div class="tk-subs">${T.subs.map(s=>`<span class="tk-sub${s.done?' on':''}"><label><input type="checkbox" ${T.kind==='e' ? `data-etcsub="${esc(T.rid)}|${esc(T.day)}|${esc(s.id)}"` : `data-tksub="${esc(s.id)}"`}${s.done?' checked':''}> ${esc(s.title)}</label>${s.fixed?'':`<button type="button" class="tk-ctl tk-subx" ${T.kind==='e' ? `data-etcsubx="${esc(T.rid)}|${esc(s.id)}"` : `data-tksubx="${esc(s.id)}"`} title="세부 과업 빼기">×</button>`}</span>`).join('')}`
    + `<input class="tk-ctl tk-subin" data-tksubin data-ime="ko" placeholder="+ 세부 과업 추가 (적고 Enter)" autocomplete="off"></div>`
    + `<textarea class="tk-ctl tk-memoin" data-tkmemoin data-fold="3" data-ime="ko" rows="1" placeholder="메모">${esc(T.memo)}</textarea>`   // 긴 메모(메일 전문 등)는 3줄 · 「자세히」 (2026-12-03 · js/keepsize.js)
    + `</li>`;
}
//  (시각 있는 묶음과 없는 묶음 사이 가로선은 2026-12-12 없앰 — 마감일 순 한 가지로)
const tkListHTML = (list, empty) => { if(!list.length) return empty ? `<p class="hint">${empty}</p>` : '';
  const mv = !!list._drag && list.filter(tkMovable).length>1;   // 끌 수 있는 과업이 둘 이상일 때만 손잡이 (tkSort · tkManual 을 거친 목록)
  return `<ul class="pc-list tk-list">${list.map(T=>tkHTML(T, mv ? (tkMovable(T) ? 1 : 2) : 0)).join('')}</ul>`; };
//  할일 묶음 (2026-12-29 운영팀 「마감 없음도 잘 구분이 안 돼 · 오늘 할일 · 마감 있는 할일 · 마감 없는 할일로 구분 · 이미 완료된 할일만 접히게」):
//   나의 할일의 구분 칸(메인 2 · 3열 · 구분 탭)이 모두 이 함수 하나로 — ① 오늘 할 일(마감이 오늘이거나 지난 것) ② 마감 있는 할일(내일 이후 · 마감 가까운 순) ③ 마감 없는 할일 · 빈 묶음은 안 보임
//   ④ 완료한 할일 = 처음엔 접힘(눌러 펼침 · 펼친 상태는 etcOpenDone) · 끌어서 순서 바꾸기는 묶음 안에서 (묶음마다 tkSort → 목록 하나)
const tkGrpOf = T => !T.due ? 'none' : T.due<=ymd(new Date()) ? 'today' : 'next';
const TK_GRPS = [['today','오늘 할 일'], ['next','마감 있는 할일'], ['none','마감 없는 할일']];
function tkGroupsHTML(list, empty, done){
  const parts = TK_GRPS.map(([k,l])=>{ const a=tkSort(list.filter(T=>tkGrpOf(T)===k)); return a.length ? `<section class="tk-grp ${k}"><h4 class="tk-grp-h"><span class="tk-grp-tag">${l}</span><b class="tk-grp-n">${a.length}</b></h4>${tkListHTML(a)}</section>` : ''; }).join('');
  const D = done || [];
  return (parts || (empty ? `<p class="hint">${empty}</p>` : ''))
    + (D.length ? `<details class="tk-grp done"${typeof etcOpenDone!=='undefined' && etcOpenDone ? ' open' : ''} data-etcfold="done"><summary class="tk-grp-h"><span class="tk-grp-tag">완료한 할일</span><b class="tk-grp-n">${D.length}</b></summary><ul class="pc-list tk-list">${D.map(T=>tkHTML(T)).join('')}</ul></details>` : ''); }
//  끌어서 놓으면 바로 저장 (공통 모듈 SY.sortable · 나의 할일 상자 #myBody 에 한 번 — 안을 다시 그려도 그대로 돎)
if(typeof SY!=='undefined' && SY.sortable) SY.sortable(document.getElementById('myBody'), {item:'li.tk-mv', onEnd: async rows=>{
  try{ await etcSaveTorder(rows.map(li=>li.dataset.tk.split('|').slice(0,3).join('|'))); }catch(err){ toast('저장하지 못했습니다: '+(err.code||err.message)); }
  renderMy(); if(typeof paintMyCount==='function') paintMyCount(); }});

// ---------- 고치기 (줄 안에서 바로 저장) ----------
const tkKeyOf = el => { const li=el.closest?.('[data-tk]'); if(!li) return null; const [kind,rid,tid,day]=li.dataset.tk.split('|'); return {kind, rid, tid, day, li}; };
async function tkMut(K, fnTask, fnEtc, what){
  const now=new Date().toISOString();
  try{
    if(K.kind==='e'){ const o=etcMine().find(x=>x.r.id===K.rid); if(!o) return; const d=JSON.parse(JSON.stringify(o.d)); if(fnEtc(d)===false) return; await etcPut(o.r, d, what+' (나의 할일)'); return true; }   // etcPut 이 다시 그림
    const r=cache.find(x=>x.id===K.rid); if(!r) return;
    if(K.kind==='g'){
      if(editingId===K.rid){ let t=tasks.find(x=>x.id===K.tid); if(!t){ const b=tasksOf(r).find(x=>x.id===K.tid); if(!b) return; t={...b}; tasks.push(t); } if(fnTask(t, now)===false) return; renderTasks(); await save({auto:true}); }
      else { const ph=parseHist(r); let t=ph.tasks.find(x=>x.id===K.tid); if(!t){ const b=tasksOf(r).find(x=>x.id===K.tid); if(!b) return; t={...b, memo:b.memo||'', at:now}; ph.tasks.push(t); }
        if(fnTask(t, now)===false) return; ph.h.push({t:now, by:actName()||'', what:`[과업] ${t.title} ${what}`});
        const item={...r, history:JSON.stringify({h:ph.h, tasks:ph.tasks, erp:ph.erp, memos:ph.memos, notes:ph.notes}), saved:now}; await store.put(item); const i=cache.findIndex(x=>x.id===r.id); if(i>=0) cache[i]=item; }
    } else {
      let h={}; try{ h=JSON.parse(r.history||'{}')||{}; }catch(_){} const t=(h.tasks||[]).find(x=>x.id===K.tid); if(!t) return; if(fnTask(t, now)===false) return;
      if(K.logP) h.log=[...(Array.isArray(h.log) ? h.log : []), {at:now, by:actName()||'', what:`[과업] ${t.title} ${what}`}];   // 담당 바꿈은 그 통화의 수정 기록에 (2026-12-19)
      const item={...r, history:JSON.stringify(h)}; await store.put(item); const i=cache.findIndex(x=>x.id===r.id); if(i>=0) cache[i]=item;
    }
    renderMy(); if(typeof paintMyCount==='function') paintMyCount(); return true;
  }catch(err){ toast('저장하지 못했습니다: '+(err.code||err.message)); renderMy(); }
}
// 세부 과업을 모두 체크하면 완료, 하나라도 풀면 (위 체크로 끝낸 것이 아니면) 다시 열림 — 단체 화면과 같은 규칙
function tkSubsDone(t, now){ const ds=DOC_SUBS[t.id], st=[...(ds ? ds.map(([k])=>!!(t.subs||{})[k]) : []), ...(t.xsubs||[]).map(x=>!!x.done)]; if(!st.length) return;
  const all=st.every(Boolean); if(all && !t.done){ t.done=true; t.doneAt=now; } if(!all && t.done && !t.manualDone){ t.done=false; t.doneAt=''; } }

// 이름 · 메모 · 세부 과업 추가: 누르면 그 자리에 글 칸
function tkInline(el, {value='', multi=false, placeholder='', save}){
  const inp=document.createElement(multi?'textarea':'input'); inp.className='tk-in'+(multi?' tk-in-memo':''); inp.value=value; inp.placeholder=placeholder; inp.setAttribute('data-ime','ko'); if(multi) inp.rows=2;
  el.replaceWith(inp); inp.focus(); try{ const n=inp.value.length; inp.setSelectionRange(n,n); }catch(_){}
  let done=false; const finish = async ok => { if(done) return; done=true; const v=inp.value.trim(); if(ok && v!==String(value).trim()) await save(v); else renderMy(); };
  inp.addEventListener('keydown', e=>{ if(e.isComposing) return; if(e.key==='Escape'){ e.preventDefault(); finish(false); } else if(e.key==='Enter' && (!multi || e.ctrlKey || e.metaKey)){ e.preventDefault(); finish(true); } });
  inp.addEventListener('blur', ()=>finish(true));
}
document.addEventListener('click', e=>{
  const t=e.target; if(!t.closest?.('.tk')) return;
  const K=tkKeyOf(t); if(!K) return;
  const tt=t.closest('[data-tkt]'); if(tt){ e.preventDefault(); e.stopPropagation(); const cur=(tt.textContent||'').trim();
    tkInline(tt, {value:cur, placeholder:'과업 이름', save: v=>{ if(!v){ toast('이름을 적어 주세요.'); renderMy(); return; } return tkMut(K, x=>{ x.title=v; x.titleSet=1; }, d=>{ d.title=v; }, `이름 → ${v}`); }}); return; }
  const sx=t.closest('[data-tksubx]'); if(sx){ e.preventDefault(); e.stopPropagation(); const sid=sx.dataset.tksubx;
    tkMut(K, (x, now)=>{ x.xsubs=(x.xsubs||[]).filter(s=>s.id!==sid); tkSubsDone(x, now); }, ()=>false, '세부 과업 빼기'); return; }
  const dw=t.closest('[data-tkdow]'); if(dw){ e.preventDefault(); e.stopPropagation(); const i=+dw.dataset.tkdow;
    tkMut(K, ()=>false, d=>{ const s=d.dows||[]; const n=s.includes(i) ? s.filter(x=>x!==i) : [...s, i]; if(!n.length){ toast('요일을 하나 이상 골라 주세요.'); return false; } d.dows=n; }, '요일 바꿈'); return; }
  const dl=t.closest('[data-tkdel]'); if(dl){ e.preventDefault(); e.stopPropagation();
    if(K.kind==='e'){ const o=etcMine().find(x=>x.r.id===K.rid); if(!o) return;
      askDelete(`「${o.d.title}」 업무를 삭제할까요? (반복 업무면 앞으로의 날짜도 모두 없어집니다)`, async()=>{ await store.del(K.rid); cache=cache.filter(x=>x.id!==K.rid); renderMy(); if(typeof paintMyCount==='function') paintMyCount(); toast(`「${o.d.title}」 삭제했습니다.`); }); return; }
    askDelete('이 과업을 삭제할까요?', ()=>tkMut(K, x=>{ x.removed=true; }, ()=>false, '삭제')); return; }
});
// 알림 시각 (2026-12-01 · SY.timeBtn 'sy-time'): 과업 = t.time · 직접 넣은 업무 = d.time ('14:30' · 빼면 칸을 지움) — 담당이 여러 명이면 모두에게 같은 시각
document.addEventListener('sy-time', e=>{ const k=e.detail.ds.tktime; if(k==null) return; const [kind,rid,tid,day]=k.split('|'), v=e.detail.time;
  const set = x => { if((x.time||'')===v) return false; if(v) x.time=v; else delete x.time; };
  tkMut({kind, rid, tid, day}, x=>set(x), d=>set(d), v ? `알림 시각 ${v}` : '알림 시각 뺌'); });
// 세부 과업 칸: 적고 Enter → 추가 (다시 그린 뒤에도 그 칸에 커서) · 메모 칸: 칸을 벗어나면 저장, 줄이 늘면 칸도 늘어남 (2026-11-21)
document.addEventListener('keydown', e=>{ const t=e.target; if(!t.matches?.('[data-tksubin]') || e.key!=='Enter' || e.isComposing) return; e.preventDefault();
  const v=t.value.trim(), K=tkKeyOf(t); if(!v || !K) return; t.disabled=true; const key=K.li.dataset.tk;
  tkMut(K, (x, now)=>{ x.xsubs=[...(x.xsubs||[]), {id:'x'+Date.now().toString(36), title:v, done:false}]; tkSubsDone(x, now); }, d=>{ d.subs=[...(d.subs||[]), {id:'s'+Date.now().toString(36), title:v}]; }, `세부 과업 추가: ${v}`)
    .then(()=>{ const li=[...document.querySelectorAll('.tk[data-tk]')].find(l=>l.dataset.tk===key); li?.querySelector('[data-tksubin]')?.focus(); }); });
const tkGrow = el => { if(el.hasAttribute('data-fold') && window.syGrow) return;   /* 높이는 js/keepsize.js (접히는 긴 글) */ el.style.height='auto'; el.style.height=Math.max(30, el.scrollHeight+2)+'px'; };
document.addEventListener('input', e=>{ if(e.target.matches?.('[data-tkmemoin]')) tkGrow(e.target); });
document.addEventListener('focusin', e=>{ if(e.target.matches?.('[data-tkmemoin]')) tkGrow(e.target); });
document.addEventListener('change', e=>{
  const t=e.target; if(!t.closest?.('.tk')) return; const K=tkKeyOf(t); if(!K) return;
  if(t.dataset.tkmemoin!=null){ const v=t.value.trim(); tkMut(K, x=>{ if(String(x.memo||'').trim()===v) return false; x.memo=v; }, d=>{ if(String(d.memo||'').trim()===v) return false; d.memo=v; }, v?'메모 고침':'메모 지움'); return; }
  if(t.dataset.tksub!=null){ const sid=t.dataset.tksub, on=t.checked;
    tkMut(K, (x, now)=>{ if(/^d:/.test(sid)){ const k=sid.slice(2); x.subs={...(x.subs||Object.fromEntries((DOC_SUBS[x.id]||[]).map(([a])=>[a,false]))), [k]:on}; } else (x.xsubs||[]).forEach(s=>{ if(s.id===sid) s.done=on; }); tkSubsDone(x, now); }, ()=>false, on?'세부 과업 체크':'세부 과업 해제'); return; }
  if(t.hasAttribute('data-tkdue')){ const v=t.value;
    if(!v){ tkMut(K, (x, now)=>{ if(x.due===TK_NODUE) return false; x.due=TK_NODUE; x.dueSet=1; x.dueSetAt=now; }, d=>{ if(d.repeat==='later') return false; d.repeat='later'; d.due=''; }, '마감 없앰'); return; }   // 달력의 「삭제」 = 마감 없음 (2026-11-24)
    tkMut(K, (x, now)=>{ x.due=v; x.dueSet=1; x.dueSetAt=now; }, d=>{ if(d.repeat==='later' || !d.repeat) d.repeat='none'; d.due=v; }, `마감 → ${v}`); return; }
  if(t.dataset.tkcat!=null){ const v=t.value; tkMut(K, ()=>false, d=>{ if(v) d.list=v; else delete d.list; }, `구분 → ${v?catLabel(v):ETC_NOCAT}`); return; }
  if(t.dataset.tkdom!=null){ const v=t.value; tkMut(K, ()=>false, d=>{ d.dom=String(v); }, `매달 ${v}일`); return; }
  if(t.dataset.tkrep!=null){ const v=t.value;
    tkMut(K, ()=>false, d=>{ d.repeat=v; if(v==='weekly' && !(d.dows||[]).length) d.dows=[new Date().getDay()]; if(v==='monthly' && !d.dom) d.dom=String(new Date().getDate()); if(v!=='none' && v!=='later' && !d.start) d.start=todayYmd(); if(v==='none' && !d.due) d.due=d.start||todayYmd(); }, `반복 → ${(REP_OPTS.find(o=>o[0]===v)||[])[1]||v}`); return; }
});

// 사고 과업의 바로가기 (2026-11-28): 그 사고를 사고현황 접수 화면에서 엶 — 팝업(다른 화면에 떠 있는 나의 할일) 안에서는 바깥 화면이 옮겨 감 (js/menu.js 의 나의 할일 팝업)
//  2026-11-30: 다른 화면에서 생긴 과업의 단추(data-goopen = 그 화면 주소 · js/opslib.js opsTaskLink)도 같은 길로
document.addEventListener('click', e=>{ const b=e.target.closest && e.target.closest('[data-accopen],[data-goopen]'); if(!b || !/(^|\/)group\.html$/.test(location.pathname)) return; e.preventDefault(); e.stopPropagation();
  const url = b.dataset.goopen!=null ? b.dataset.goopen : 'accident.html?open='+encodeURIComponent(b.dataset.accopen); if(typeof OPS_LINK_OK!=='undefined' && !OPS_LINK_OK.test(url)) return;
  if(/[?&]embed=1\b/.test(location.search) && window.parent!==window) window.parent.postMessage({type:'sy-my', ev:'go', url}, '*'); else if(typeof guardLeave==='function') guardLeave(()=>{ location.href=url; }); else location.href=url; }, true);
// 사고 과업의 이름 · 출처 글: 저장된 이름은 「[사고] 장소 · 구분 — 과업」(첫 화면 · 알림에서 어느 사고인지 보이게). 나의 할일에서는 「—」 뒤의 과업 글만 이름으로, 앞부분은 「사고 · 장소 · 사고일」 단추로
function accTkSrc(d){ const m=/^\[사고\]\s*(.*?)\s*—\s*([\s\S]*)$/.exec(String(d.title||'')), place=d.accPlace || (m ? m[1].split(' · ')[0] : '');
  return { title: m ? m[2] : String(d.title||''), src: ['사고', place, d.accDate ? '사고 '+dateLabel(d.accDate) : ''].filter(Boolean).join(' · ') }; }

// 담당 바꾸기 (2026-12-19 · tkWhoBtn): 직접 넣은 업무 = 그 업무의 담당(d.owner · d.owners) · 단체 예약 과업 = 그 과업만(t.who · t.whos — 예약의 영업 담당은 그대로) · 개인고객 과업 = 그 과업만(통화 담당은 그대로)
//  바꾼 것은 그 업무 · 예약 · 통화의 수정 기록에 「담당 바꿈 A → B」 · 바꾸면 이 사람의 목록에서 빠지고 새 담당의 나의 할일로
document.addEventListener('sy-who', e=>{ const ds=(e.detail||{}).ds||{}; if(ds.tkwho==null) return; const [kind, rid, tid, day]=ds.tkwho.split('|'), L=SY.names(e.detail.list);
  const li=document.querySelector(`[data-tk="${CSS.escape(ds.tkwho)}"]`), K={kind, rid, tid, day, li};
  if(!L.length){ toast('담당을 한 명 이상 골라 주세요.'); renderMy(); return; }
  const r=(cache||[]).find(x=>x.id===rid), what = old => `담당 바꿈 ${old.join(', ')||'없음'} → ${L.join(', ')}`;
  if(kind==='e'){ const o=etcMine().find(x=>x.r.id===rid); if(!o) return; const old=SY.ownersOf(o.d, o.r); if(old.join(',')===L.join(',')) return;
    tkMut(K, null, d=>{ SY.setOwners(d, L); }, what(old)).then(ok=>{ if(ok) toast(`${L.join(', ')} 님에게 넘겼습니다.`); }); return; }
  if(!r) return;
  const done = ok => { if(ok) toast(`${L.join(', ')} 님에게 넘겼습니다.`); };
  if(kind==='g'){ const own=ownerOf(r), t0=parseHist(r).tasks.find(x=>x.id===tid) || tasksOf(r).find(x=>x.id===tid) || {}, old=SY.whoList(t0).length ? SY.whoList(t0) : SY.names([own]); if(old.join(',')===L.join(',')) return;
    tkMut(K, t=>{ SY.setWho(t, L.length===1 && L[0]===own ? [] : L); t.whoSet=1; }, null, what(old)).then(done); return; }
  if(kind==='p'){ let t0={}; try{ t0=((JSON.parse(r.history||'{}').tasks)||[]).find(x=>x.id===tid)||{}; }catch(_){} const old=pTaskWho(r, t0); if(old.join(',')===L.join(',')) return;
    tkMut({...K, logP:1}, t=>{ SY.setWho(t, L); }, null, what(old)).then(done); }
});
