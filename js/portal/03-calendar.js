// ▣ js/portal/03-calendar.js — 캘린더(단체 방문 현황 + 함께 쓰는 일정표) · 일정 추가 · 고치기 팝업 · 일정 시간 줄
// ===== 캘린더 (2026-11-24 · 대시보드 4열 1행): 단체 방문 현황 + 함께 쓰는 일정표 =====
//  달력 칸마다 구분별 수(색 동그라미) · 아래 색 안내 · 날짜를 누르면 그날 단체 방문 · 일정 · 「＋ 일정 추가」 버튼(팝업: 구분 · 제목 · 기간 · 하루 종일 또는 시간) · × 로 빼기
//  일정 저장: 공유 기록(calls) 한 줄 id calendardb · 통화 구분 「일정표」 · 수정 기록 칸 {rows:[{id, cat(행사·교육·휴관·기타 · 없으면 기타), d, d2(기간이면 끝나는 날), tm(비면 하루 종일), title, by, at}]} (추가 · 빼기는 최신을 받아 그 위에)
//  대시보드는 자주 다시 그려지므로 고른 달 · 날짜 · 적던 글자는 변수에 두고 다시 그린 뒤 되돌림 (calRestore)
const CAL_ID='calendardb', CAL_TYPE='일정표';
// 공휴일 = 빨간 글씨 (일요일처럼 · 2026-11-24) — 단체 화면(js/group/12-quote-stage-list.js HOLIDAYS) · 마감 날짜 달력(js/common.js CP_HOLI)과 같은 목록. 해마다 셋 다 더함
//  2026-12-03 운영팀 「공휴일이면 날짜 옆에 어떤 공휴일인지」: 날짜 → 이름 (오른쪽 그날 목록 머리 「12/25(금) 성탄절」 · 날짜 칸 말풍선) — 날짜를 더할 때 이름도 같이
const CAL_HOLI_NM = {'2026-01-01':'신정','2026-02-16':'설날 연휴','2026-02-17':'설날','2026-02-18':'설날 연휴','2026-03-02':'대체공휴일(삼일절)','2026-05-01':'노동절','2026-05-05':'어린이날','2026-05-25':'대체공휴일(부처님오신날)',
  '2026-06-03':'전국동시지방선거','2026-07-17':'제헌절','2026-08-17':'대체공휴일(광복절)','2026-09-24':'추석 연휴','2026-09-25':'추석','2026-10-05':'대체공휴일(개천절)','2026-10-09':'한글날','2026-12-25':'성탄절',
  '2027-01-01':'신정','2027-02-08':'설날 연휴','2027-02-09':'대체공휴일(설날)','2027-03-01':'삼일절','2027-05-03':'대체공휴일(노동절)','2027-05-05':'어린이날','2027-05-13':'부처님오신날','2027-07-19':'대체공휴일(제헌절)',
  '2027-08-16':'대체공휴일(광복절)','2027-09-14':'추석 연휴','2027-09-15':'추석','2027-09-16':'추석 연휴','2027-10-04':'대체공휴일(개천절)','2027-10-11':'대체공휴일(한글날)','2027-12-27':'대체공휴일(성탄절)'};
const CAL_HOLI = new Set(Object.keys(CAL_HOLI_NM));
// 24절기 (2026-12-03 운영팀 「24절기도 · 성탄절 쓰는 그 위치에」) — 한국 시각 기준 날짜 · 공휴일 이름 뒤에 보조 글자색 · 해마다 더함
const CAL_TERM = {'2026-01-05':'소한','2026-01-20':'대한','2026-02-04':'입춘','2026-02-19':'우수','2026-03-05':'경칩','2026-03-20':'춘분','2026-04-05':'청명','2026-04-20':'곡우','2026-05-05':'입하','2026-05-21':'소만','2026-06-06':'망종','2026-06-21':'하지',
  '2026-07-07':'소서','2026-07-23':'대서','2026-08-07':'입추','2026-08-23':'처서','2026-09-08':'백로','2026-09-23':'추분','2026-10-08':'한로','2026-10-23':'상강','2026-11-07':'입동','2026-11-22':'소설','2026-12-07':'대설','2026-12-22':'동지',
  '2027-01-05':'소한','2027-01-20':'대한','2027-02-04':'입춘','2027-02-19':'우수','2027-03-06':'경칩','2027-03-21':'춘분','2027-04-05':'청명','2027-04-20':'곡우','2027-05-06':'입하','2027-05-21':'소만','2027-06-06':'망종','2027-06-21':'하지',
  '2027-07-07':'소서','2027-07-23':'대서','2027-08-08':'입추','2027-08-23':'처서','2027-09-08':'백로','2027-09-23':'추분','2027-10-08':'한로','2027-10-24':'상강','2027-11-08':'입동','2027-11-22':'소설','2027-12-07':'대설','2027-12-22':'동지'};
const calDayNames = ds => (CAL_HOLI_NM[ds] ? ` <span class="cal-hn">${esc(CAL_HOLI_NM[ds])}</span>` : '') + (CAL_TERM[ds] ? ` <span class="cal-tn">${esc(CAL_TERM[ds])}</span>` : '');   // 그날 목록 머리 날짜 옆
let calMonth=opsToday().slice(0,7), calDay=opsToday(), calDraft={title:'', tm:'', end:''}, calFocus='';
const calRows = items => { const it=(items||[]).find(x=>x.id===CAL_ID && !x.deleted); let h={}; try{ h=JSON.parse((it||{}).history||'{}')||{}; }catch(_){} return Array.isArray(h.rows) ? h.rows : []; };
const calVisits = () => (lastItems||[]).filter(r=>!r.deleted && GROUP_TYPES.includes(r.callType||'단체예약') && !['예약상담','상담'].includes(r.callType) && /^\d{4}-\d{2}-\d{2}/.test(r.date||''))
  .map(r=>({d:String(r.date).slice(0,10), org:r.org||r.contact||'(업체 미정)', n:r.people||'', st:r.callType||'', tm:r.tin||'', id:r.id, own:(r.owner||'').trim(), items:grpItems(r)}));
// 단체 예약에 든 품목 (관람만 빼고 모두 · 2026-11-24 · 캘린더 그날 목록에 글자로): 사담 · 몽몽마방 · 관람+식사 · 프로그램 · 굿즈 + 담당(있으면)
//  저장 모양은 js/group/02-state-form.js packExtra — 칸(sadam1 · yoga …) + 비고(memo)의 「관람 품목 · 추가 프로그램 · 굿즈 · 마방 시간 · 프로그램 담당 · 프로그램 시간대」
const GRP_PROG = [['yoga','요가','명'],['gaga','음료쿠폰(가가빈빈)','개'],['chabang','차방 대관','시간'],['dangdu','당두봉갈 대관','시간'],['donghaeng','동행 도슨트','시간']];
function grpItems(r){
  const parts=String(r.memo||'').split(/\s+\/\s+/), part=l=>{ const p=parts.find(x=>x.startsWith(l+' ')); return p ? p.slice(l.length+1).trim() : ''; };
  const kv=l=>{ const o={}; part(l).split(/\s*,\s*/).forEach(t=>{ const m=t.match(/^(.+?):(.+)$/); if(m) o[m[1].trim()]=m[2].trim(); }); return o; };
  const staff=kv('프로그램 담당'), time=kv('프로그램 시간대'), out=[], has=v=>{ const s=String(v||'').trim(); return !!s && s!=='0'; };
  const add=(name, q, unit)=>{ const v=String(q||'').trim(); out.push({t:`${name}${v?` ${v}${/^\d+$/.test(v)?unit:''}`:''}${time[name]?` · ${time[name]}`:''}`, s:staff[name]||''}); };
  [['sadam1','사담 1부'],['sadam2','사담 2부'],['sadamD','사담 디너']].forEach(([k,l])=>{ if(has(r[k])) add(l, r[k], '명'); });
  if(has(r.mabangL)) out.push({t:`몽몽마방 ${String(r.mabangL).trim()}명${part('마방 시간')?` · ${part('마방 시간')}`:''}${r.mabangMenu?` · ${r.mabangMenu}`:''}`, s:''});
  part('관람 품목').split(/\s+·\s+/).forEach(v=>{ const m=v.trim().match(/^(.*?)\(관람,\s*(.+)\)\s*x\s*(\d+)$/); if(m) out.push({t:`관람+식사 · ${m[2].trim()} ${m[3]}명`, s:''}); });
  GRP_PROG.forEach(([k,l,u])=>{ if(has(r[k])) add(l, r[k], u); });
  part('추가 프로그램').split(/\s*,\s*/).forEach(t=>{ const m=t.trim().match(/^(.+?)\s+(\S+)$/); if(m) add(m[1], m[2], /세미나/.test(m[1])?'회':/대관|도슨트/.test(m[1])?'시간':'명'); });
  if(part('굿즈')) out.push({t:`굿즈 · ${part('굿즈')}`, s:staff['굿즈 품목']||''});
  return out;
}
// 구분 (2026-11-24): 단체예약(단체 방문 · 자동) · 행사 · 교육 · 휴관 · 기타 — 구분마다 색 · 달력 아래 색 안내(범례). 예전 일정(구분 없음)은 「기타」
//  기업 프로모션(시작 · 만료)은 캘린더에서 뺌 (2026-11-24 같은 날)
const CAL_CATS = [['행사','var(--purple-42)','var(--purple-92)'], ['교육','var(--blue-38)','var(--steel-soft)'], ['휴관','var(--alert)','var(--red-93)'], ['기타','var(--yellow-48)','var(--gray-92)']];
const CAL_GRP = ['단체예약','var(--pine)','var(--gray-97a)'];
const calCat = x => CAL_CATS.find(k=>k[0]===x.cat) || CAL_CATS[3];
const calTag = c => `<span class="cal-tag" style="background:${c[1]}">${esc(c[0])}</span>`;
function calHTML(today){
  const [y,m]=calMonth.split('-').map(Number), first=new Date(y, m-1, 1), start=first.getDay(), days=new Date(y, m, 0).getDate();
  // 기간 일정: d2(끝나는 날)가 있으면 d ~ d2 의 모든 날에 보임 (예: 겨울 휴관) · 칸 바탕색은 바꾸지 않고 선만 (2026-12-01)
  const V=calVisits(), E=calRows(lastItems), on=(x,ds)=>x.d2 && x.d2>x.d ? (x.d<=ds && ds<=x.d2) : x.d===ds, cnt=(L,d)=>L.filter(x=>x.d===d).length;
  const badge = (c, n) => n ? `<b class="ck" style="background:${c[1]}" title="${esc(c[0])} ${n}">${n}</b>` : '';
  // 기간 일정은 배지 대신 칸을 가로지르는 선 (2026-12-01) — 시작일 ~ 끝나는 날 이어짐 · 주가 바뀌면 다음 줄에서 이어짐 · 겹치면 줄(lane)을 나눔(위로 쌓음 · 3줄까지)
  const isPer=x=>x.d2 && x.d2>x.d, mFirst=`${calMonth}-01`, mLast=`${calMonth}-${String(days).padStart(2,'0')}`, lane={}, laneEnd=[];
  E.filter(x=>isPer(x) && x.d<=mLast && x.d2>=mFirst).sort((a,b)=>String(a.d).localeCompare(String(b.d)) || String(b.d2).localeCompare(String(a.d2)))
    .forEach(x=>{ let k=laneEnd.findIndex(e=>e<x.d); if(k<0){ k=laneEnd.length; laneEnd.push(''); } laneEnd[k]=x.d2; lane[x.id]=k; });
  const bars = (ds, dow) => E.filter(x=>isPer(x) && on(x,ds) && lane[x.id]<3).map(x=>`<span class="cbar${ds===x.d?' s':''}${ds===x.d2?' e':''}${dow===0?' w0':dow===6?' w6':''}" style="--ln:${lane[x.id]};background:${calCat(x)[1]}" title="${esc(x.title)}"></span>`).join('');
  let cells=''; for(let i=0;i<start;i++) cells+='<span class="cd e"></span>';
  for(let d=1; d<=days; d++){ const ds=`${calMonth}-${String(d).padStart(2,'0')}`, dow=(start+d-1)%7, eD=E.filter(x=>on(x,ds));
    cells+=`<button type="button" class="cd${ds===today?' today':''}${ds===calDay?' on':''}${dow===0 || CAL_HOLI.has(ds)?' sun':dow===6?' sat':''}" data-cday="${ds}"${CAL_HOLI.has(ds)||CAL_TERM[ds]?` title="${esc([CAL_HOLI_NM[ds], CAL_TERM[ds]].filter(Boolean).join(' · '))}"`:''}><i>${d}</i>`
      + badge(CAL_GRP, cnt(V,ds)) + CAL_CATS.map(c=>badge(c, eD.filter(x=>!isPer(x) && calCat(x)===c).length)).join('') + bars(ds, dow) + `</button>`; }
  const dv=V.filter(x=>x.d===calDay).sort((a,b)=>String(a.tm).localeCompare(String(b.tm))), de=E.filter(x=>on(x,calDay)).sort((a,b)=>(a.tm?1:0)-(b.tm?1:0) || String(a.tm||'').localeCompare(String(b.tm||'')) || String(a.d).localeCompare(String(b.d)));   // 하루 종일(기간 포함) 먼저 · 그다음 시각 순 (2026-12-02)
  const per = x => x.d2 && x.d2>x.d ? `<b class="per">${esc(opsDateLabel(x.d))} ~ ${esc(opsDateLabel(x.d2))}</b> ` : '';
  const legend = `<div class="cal-lg">${[CAL_GRP, ...CAL_CATS].map(c=>`<span><i style="background:${c[1]}"></i>${esc(c[0])}</span>`).join('')}</div>`;
  return `<div class="dcol-h"><b>캘린더</b><button type="button" class="cal-plus" id="calAddBtn" title="일정 추가" aria-label="일정 추가">+</button><button type="button" class="cal-plus cal-pop" id="calPopBtn" title="캘린더를 새 창으로 띄우기" aria-label="캘린더를 새 창으로"><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M9 2.5h4.5V7M13.5 2.5 7.5 8.5M12 9.5v3.5a.5.5 0 0 1-.5.5h-8.5a.5.5 0 0 1-.5-.5V4.5a.5.5 0 0 1 .5-.5H7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button><span class="cal-nav"><button type="button" data-cmon="-1" title="이전 달">‹</button><span>${y}년 ${m}월</span><button type="button" data-cmon="1" title="다음 달">›</button></span></div>`
    + `<div class="cal-body"><div class="cal-l"><div class="cal-g"><span class="cw">일</span><span class="cw">월</span><span class="cw">화</span><span class="cw">수</span><span class="cw">목</span><span class="cw">금</span><span class="cw">토</span>${cells}</div>`
    + legend + `</div>`
    + `<div class="cal-day cal-r"><b class="cal-dh">${esc(opsDateLabel(calDay))}${calDayNames(calDay)}</b>`
    + (dv.length||de.length ? `<ul>${dv.map(x=>`<li class="cv-i"><span class="cv-l">${calTag(CAL_GRP)} <a class="cv-org" href="group.html?open=${encodeURIComponent(x.id)}" title="이 단체예약 열기">${esc(x.org)}</a>${x.n?` ${esc(x.n)}명`:''}${x.tm?` · ${esc(x.tm)}`:''}${x.st==='가예약'?' <small>(가예약)</small>':''}</span>${x.items.length?`<div class="cv-items">${x.items.map(i=>`<span>${esc(i.t)}${i.s?`<em>담당 ${esc(i.s)}</em>`:''}</span>`).join('')}</div>`:''}</li>`).join('')}`
        + `${de.map(x=>{ const c=calCat(x); return `<li class="ce-i" style="background:${c[2]}" data-cedit="${esc(x.id)}" title="누르면 고치기 · 삭제"><span>${calTag(c)} ${per(x)}${x.tm?`<b class="ctm">${esc(x.tm)}</b> · `:''}<b class="ce-t" style="color:${c[1]}">${esc(x.title)}</b></span></li>`; }).join('')}</ul>` : '<p class="hint">이날 단체 방문 · 일정이 없습니다.</p>')
    + calWorkHTML(calDay, today, (getUser()||{}).name||'')   // 그날 근무자 한 줄 (2026-12-01 · 근무일정표) — 2026-12-02 운영팀 「캘린더에서 2열로 · 박스 가장 아래」: 오른쪽 그날 목록 칸의 맨 아래 (css/portal.css .cal-r > .cal-wk)
    + `</div></div>`;
}
function calRestore(){}   // 예전 칸 안 입력(제목 · 시간 · 끝나는 날)은 없앰 (2026-11-24) — 「+」 팝업으로
// ===== 일정 추가 · 고치기 팝업 (2026-11-24) =====
//  「캘린더」 옆 + = 추가 · 아래 일정 상자를 누르면 같은 팝업으로 고치기 + 「삭제」
//  하루 일정 = 날짜 하나 + 시간(선택 · 비우면 하루 종일) / 기간 일정 = 시작하는 날 ~ 끝나는 날 (시간 없음)
//  2026-12-03 운영팀 「캘린더에서 날짜를 누르고 + 를 누르면 그 날로 입력 · 시간은 따로 받는 단추(캘린더만의 예외) · 기본은 시간 없음」:
//   새 일정의 날짜 = 캘린더에서 고른 날(calDay) · 날짜 칸은 달력만 · 옆 「시간 입력」 → 누르면 창 안에 「시간」 줄(드롭다운 · 모달 아님 · 같은 날 운영팀 「모달 말고 드롭다운」) — 시작에서 「하루 종일」을 고르면 줄이 접히고 다시 「시간 입력」
function calDateBox(pick, errId){   // 단체 방문일과 같은 날짜 칸 (칸 안에 「날짜 (요일)」 · 누르면 달력 · 한 번 더 누르거나 숫자를 치면 직접 입력)
  const txt=pick.parentElement.querySelector('.dtxt');
  const paint=()=>{ if(txt.dataset.editing) return; const t=pick.dataset.timeok!=null && pick.value ? (pick.dataset.tval||'') : ''; txt.value=SY.dateDisp(pick.value)+(t ? '  '+t : ''); txt.classList.toggle('wide', !!t); };   // 하루 일정이면 칸 안에 시간도 (2026-12-02)
  const openPick=()=>{ try{ pick.showPicker(); }catch(_){ pick.focus(); } };
  const startEdit=blank=>{ txt.dataset.editing='1'; txt.readOnly=false; txt.value=blank?'':pick.value; txt.focus(); if(!blank) txt.select(); };
  txt.addEventListener('mousedown', e=>{ if(txt.dataset.editing) return; if(Date.now()-(+txt.dataset.pickAt||0)<20000){ e.preventDefault(); txt.dataset.pickAt=''; startEdit(false); return; } txt.dataset.pickAt=String(Date.now()); setTimeout(openPick,0); });
  txt.addEventListener('keydown', e=>{ if(!txt.dataset.editing && /^\d$/.test(e.key)) startEdit(true); else if(!txt.dataset.editing && (e.key==='Enter'||e.key===' ')){ e.preventDefault(); openPick(); } else if(txt.dataset.editing && e.key==='Enter'){ e.preventDefault(); txt.blur(); } });
  txt.addEventListener('blur', ()=>{ if(!txt.dataset.editing) return; const raw=txt.value.trim(), d=raw==='' ? '' : SY.parseDateText(raw); delete txt.dataset.editing; txt.readOnly=true;
    if(!d){ $('#'+(errId||'calErr')).textContent='날짜를 알아볼 수 없습니다. 2026-12-05 · 12/5 처럼 적어 주세요.'; paint(); return; } pick.value=d; pick.dispatchEvent(new Event('change', {bubbles:true})); });
  pick.addEventListener('input', paint); pick.addEventListener('change', paint); paint();
}
let calAddCat='행사', calEditId='';
const calPlus1 = d => { const x=new Date(d+'T00:00'); x.setDate(x.getDate()+1); return opsYmd(x); };
function calOpenAdd(row){
  let M=$('#calModal'); if(!M){ M=document.createElement('div'); M.id='calModal'; M.className='cm-modal'; document.body.appendChild(M); }
  calEditId=row ? row.id : ''; calAddCat=row ? calCat(row)[0] : '행사';   // 새 일정은 늘 「행사」부터
  const d=row ? row.d : (calDay||''), isPer=!!(row && row.d2 && row.d2>row.d), d2=isPer ? row.d2 : (d ? calPlus1(d) : ''), tm0=row && !isPer ? (row.tm||'') : '';   // 새 일정 = 고른 날 (2026-12-03 · 12-02 의 「날짜 비워 둠」은 시간 단추를 따로 두어 바꿈)
  const dbox=(id,v,x)=>`<span class="dbox"><input class="dtxt" readonly placeholder="누르면 달력" title="누르면 달력 · 한 번 더 누르면 직접 입력" inputmode="numeric"><input type="date" class="dpick" id="${id}" value="${v}"${x||''}></span>`;
  // 하루 일정만: 「시간 입력」 단추 → 누르면 그 자리에 시간 줄(드롭다운) · 시간이 있던 일정은 처음부터 줄이 펼쳐짐 (2026-12-03 운영팀 「모달 말고 드롭다운으로」)
  //  단추 모양 = 첫 화면 공통 단추 .btn-sm primary (크기 css/menu.css · 색 css/portal.css — 「추가」 · 「저장」과 같음 · 맨 .btn 은 이 화면에 색이 없어 회색 기본 단추로 보였음)
  const tmBtn=`<button type="button" class="btn-sm primary" id="calTmBtn" data-tval="${esc(tm0)}"${isPer||tm0?' hidden':''}>시간 입력</button>`;
  const tmRow=`<div class="cal-f" id="calTmRow"${isPer||!tm0?' hidden':''} data-auto="${/~/.test(tm0)?'':'1'}"><span class="cal-fl">시간</span><span class="cal-tm">${calTmSels(tm0)}</span></div>`;
  M.innerHTML = `<div class="cm-panel cal-panel" role="dialog" aria-label="${row?'일정 고치기':'일정 추가'}"><h2>${row?'일정 고치기':'일정 추가'}</h2><button type="button" class="win-x" data-cclose title="닫기 (Esc)" aria-label="닫기">×</button>`
    + `<div class="cal-f"><span class="cal-fl">구분</span><span class="cal-cats">${CAL_CATS.map(c=>`<button type="button" data-ccat="${c[0]}" style="--c:${c[1]}"${c[0]===calAddCat?' class="on"':''}>${c[0]}</button>`).join('')}</span></div>`
    + `<div class="cal-f"><span class="cal-fl">제목</span><input id="calNTitle" placeholder="예: 정기 점검 · 직원 교육 · 겨울 휴관" data-ime="ko" maxlength="60" autocomplete="off" value="${esc(row?row.title:'')}"></div>`
    + `<div class="cal-f"><span class="cal-fl">일정</span><span class="cal-kind"><button type="button" data-ckind="day"${isPer?'':' class="on"'}>하루 일정</button><button type="button" data-ckind="per"${isPer?' class="on"':''}>기간 일정</button></span></div>`
    + `<div class="cal-f"><span class="cal-fl" id="calDLabel">${isPer?'기간':'날짜'}</span><span class="cal-per">${dbox('calNFrom', d)}${tmBtn}<span class="cal-to"${isPer?'':' hidden'}>~</span><span class="cal-to"${isPer?'':' hidden'}>${dbox('calNTo', d2)}</span></span></div>` + tmRow
    + `<p class="err" id="calErr"></p><div class="cm-btns${row?"":" win-top"}">${row?'<button type="button" class="btn-sm" id="calNDel">삭제</button>':''}<span class="hint"></span><button type="button" class="btn-sm primary" id="calNSave">${row?'저장':'추가'}</button></div></div>`;
  M.hidden=false; M.querySelectorAll('.dpick').forEach(p=>calDateBox(p)); calSnap=row ? calState() : ''; setTimeout(()=>{ const t=$('#calNTitle'); t.focus(); const n=t.value.length; try{ t.setSelectionRange(n,n); }catch(_){} }, 0);
}
// 고치기 창: 처음과 달라졌으면 「저장」에 노란 점 (CLAUDE.md 헌법 여섯 · css/menu.css .dirty)
let calSnap='';
const calState = () => JSON.stringify([calAddCat, ($('#calNTitle')||{}).value, calIsPer(), ($('#calNFrom')||{}).value, calIsPer() ? ($('#calNTo')||{}).value : '', calIsPer() ? '' : (($('#calTmBtn')||{dataset:{}}).dataset.tval||'')]);
const calDirty = () => { const b=$('#calNSave'); if(b && calSnap) b.classList.toggle('dirty', calState()!==calSnap); };
document.addEventListener('input', e=>{ if(e.target.closest && e.target.closest('#calModal')) calDirty(); });
// ===== 일정 시간 줄 (2026-12-03 · 창 안 드롭다운) — 「시작 [시][분] ~ 끝 [시][분]」 24시간제 · 값은 「시간 입력」 단추의 data-tval ('10:00' · '10:00~11:00')
//  시작 「하루 종일」 = 시간 없음(줄이 접히고 다시 「시간 입력」) · 시작을 고르면 끝 = 1시간 뒤(끝을 손으로 고르면 그다음부터 그대로) · 예전 값(10:05 등)의 분은 그대로 보임
const calP2 = n => String(n).padStart(2,'0');
function calTmSels(v){ const m=String(v||'').match(/^\s*(\d{1,2}):(\d{2})\s*(?:~\s*(\d{1,2}):(\d{2}))?\s*$/), a=m ? [+m[1], +m[2]] : null, b=m && m[3]!=null ? [+m[3], +m[4]] : null;
  const hs=(k, cur, none, lab)=>`<select class="sy-sel" data-ctm="h${k}" aria-label="${lab} 시"><option value="">${none}</option>${Array.from({length:24},(_,i)=>`<option value="${i}"${cur && cur[0]===i?' selected':''}>${calP2(i)}시</option>`).join('')}</select>`;
  const ms=(k, cur, lab)=>{ const L=[0,10,20,30,40,50]; if(cur && !L.includes(cur[1])){ L.push(cur[1]); L.sort((x,y)=>x-y); }
    return `<select class="sy-sel" data-ctm="m${k}" aria-label="${lab} 분"${cur?'':' disabled'}>${L.map(x=>`<option value="${x}"${cur && cur[1]===x?' selected':''}>${calP2(x)}분</option>`).join('')}</select>`; };
  return hs(1, a, '하루 종일', '시작') + ms(1, a, '시작') + '<i>~</i>' + hs(2, b, '없음', '끝') + ms(2, b, '끝'); }
const calTmOne = k => { const h=$(`#calTmRow [data-ctm="h${k}"]`).value; return h==='' ? '' : `${calP2(+h)}:${calP2(+$(`#calTmRow [data-ctm="m${k}"]`).value)}`; };
document.addEventListener('change', e=>{ const t=e.target; if(!(t.closest && t.closest('#calTmRow'))) return; const R=$('#calTmRow'), q=k=>R.querySelector(`[data-ctm="${k}"]`), btn=$('#calTmBtn');
  if(/2$/.test(t.dataset.ctm)) R.dataset.auto=''; else {
    const a=calTmOne(1);
    if(!a){ q('h2').value=''; R.hidden=true; btn.hidden=false; }   // 하루 종일 = 시간 없음 → 줄을 접음
    else { const b=calTmOne(2); if(R.dataset.auto || !b || b<=a){ const H=+a.slice(0,2)+1, Mi=+a.slice(3), m2=q('m2'); R.dataset.auto='1';
      if(H>23) q('h2').value=''; else { if(![...m2.options].some(o=>+o.value===Mi)) m2.add(new Option(calP2(Mi)+'분', String(Mi))); q('h2').value=String(H); m2.value=String(Mi); } } } }
  q('m1').disabled = q('h1').value===''; q('h2').disabled = q('h1').value===''; q('m2').disabled = q('h2').value==='' || q('h1').value==='';
  const a=calTmOne(1), b=a ? calTmOne(2) : ''; btn.dataset.tval = a ? a+(b && b>a ? '~'+b : '') : '';
  calDirty(); });
function calCloseAdd(){ const M=$('#calModal'); if(M){ M.hidden=true; M.innerHTML=''; } calEditId=''; }
const calIsPer = () => !!document.querySelector('#calModal [data-ckind="per"].on');
document.addEventListener('change', e=>{
  if(e.target.id==='calNFrom' && e.target.value && calIsPer()){ const t=$('#calNTo'); if(t && (!t.value || t.value<=e.target.value)){ t.value=calPlus1(e.target.value); t.dispatchEvent(new Event('change')); } }   // 기간 일정: 시작하는 날을 끝나는 날 뒤로 옮기면 끝나는 날 = 다음 날
  if(e.target.closest && e.target.closest('#calModal')) calDirty();
});
document.addEventListener('keydown', e=>{ const M=$('#calModal'); if(!M || M.hidden) return;
  if(e.key==='Escape' && !document.querySelector('.tp-pop:not([hidden]),.calmodal')) calCloseAdd();
  if(e.key==='Enter' && e.target.id==='calNTitle'){ e.preventDefault(); $('#calNSave').click(); } });
document.addEventListener('click', e=>{
  if(e.target.closest('#calAddBtn')){ calOpenAdd(null); return; }
  if(e.target.closest('#calTmBtn')){ const R=$('#calTmRow'); e.target.closest('#calTmBtn').hidden=true; R.hidden=false; R.querySelector('[data-ctm="h1"]').focus(); return; }   // 「시간 입력」 → 시간 줄 펼침
  const ed=e.target.closest('[data-cedit]'); if(ed){ const r=calRows(lastItems).find(x=>x.id===ed.dataset.cedit); if(r) calOpenAdd(r); return; }
  const M=$('#calModal'); if(!M || M.hidden) return;
  if(e.target===M || e.target.closest('[data-cclose]')){ calCloseAdd(); return; }
  const c=e.target.closest('[data-ccat]'); if(c){ calAddCat=c.dataset.ccat; M.querySelectorAll('[data-ccat]').forEach(b=>b.classList.toggle('on', b===c)); calDirty(); return; }
  const k=e.target.closest('[data-ckind]'); if(k){ const per=k.dataset.ckind==='per', f=$('#calNFrom'); M.querySelectorAll('[data-ckind]').forEach(b=>b.classList.toggle('on', b===k));
    M.querySelectorAll('.cal-to').forEach(x=>x.hidden=!per); $('#calDLabel').textContent=per?'기간':'날짜'; { const tv=!!$('#calTmBtn').dataset.tval, R=$('#calTmRow'); R.hidden=per || !tv && R.hidden; $('#calTmBtn').hidden=per || !R.hidden; }   // 기간 일정 = 시간 없음
    if(per && f.value){ const t=$('#calNTo'); if(!t.value || t.value<=f.value){ t.value=calPlus1(f.value); t.dispatchEvent(new Event('change')); } } calDirty(); return; }
  if(e.target.id==='calNDel'){ const id=calEditId, r=calRows(lastItems).find(x=>x.id===id); if(!id || !confirm(`「${r?r.title:'이 일정'}」을(를) 삭제할까요?`)) return;
    e.target.disabled=true; calSave(rows=>rows.filter(x=>x.id!==id), '삭제').then(()=>calCloseAdd()).catch(er=>{ e.target.disabled=false; $('#calErr').textContent='삭제하지 못했습니다: '+(er.code||er.message); }); return; }
  if(e.target.id==='calNSave'){
    const err=$('#calErr'), title=$('#calNTitle').value.trim(), per=calIsPer(), d=$('#calNFrom').value, d2=per ? $('#calNTo').value : '', tm=per ? '' : ($('#calTmBtn').dataset.tval||'').trim();
    err.textContent='';
    if(!title){ err.textContent='제목을 적어 주세요.'; $('#calNTitle').focus(); return; }
    if(!d){ err.textContent=per?'시작하는 날을 넣어 주세요.':'날짜를 넣어 주세요.'; return; }
    if(per && !d2){ err.textContent='끝나는 날을 넣어 주세요.'; return; }
    if(per && d2<=d){ err.textContent='끝나는 날이 시작하는 날보다 뒤여야 합니다 (같은 날이면 「하루 일정」).'; return; }
    const me=(getUser()||{}).name||'', now=new Date().toISOString(), id=calEditId;
    const base={cat:calAddCat, d, tm, title};
    e.target.disabled=true;
    const fn = id ? rows=>rows.map(x=>{ if(x.id!==id) return x; const y={...x, ...base, editBy:me, editAt:now}; if(per) y.d2=d2; else delete y.d2; return y; })
                  : rows=>[...rows, {id:'e'+Date.now().toString(36), ...base, ...(per ? {d2} : {}), by:me, at:now}];
    calSave(fn, `${id?'고침':'추가'} ${title}`).then(()=>{ calDay=d; calMonth=d.slice(0,7); calCloseAdd(); renderDash(); })
      .catch(er=>{ e.target.disabled=false; err.textContent=(id?'저장하지':'추가하지')+' 못했습니다: '+(er.code||er.message); });
  }
});
async function calSave(fn, what){   // 최신 일정표를 받아 fn(rows) 로 바꾸고 저장
  const j=await SY.list(); lastItems=SY.live.apply(j.items||[]);
  const it=(lastItems||[]).find(x=>x.id===CAL_ID), rows=fn(calRows(lastItems).slice()), now=new Date().toISOString(), me=(getUser()||{}).name||'';
  const item={...(it||{}), id:CAL_ID, callType:CAL_TYPE, saved:(it&&it.saved)||now, takenBy:me, owner:'', summary:`일정표 ${rows.length}건 · ${what}`.slice(0,120), history:JSON.stringify({rows, at:now, by:me})};
  delete item.date; delete item.org;
  await SY.call({action:'put', item}); SY.live.post({t:'put', item});
  const i=lastItems.findIndex(x=>x.id===CAL_ID); if(i>=0) lastItems[i]=item; else lastItems.push(item);
  renderDash();
}
document.addEventListener('click', e=>{
  const d=e.target.closest('[data-cday]'); if(d){ calDay=d.dataset.cday; renderDash(); return; }
  const mo=e.target.closest('[data-cmon]'); if(mo){ const [y,m]=calMonth.split('-').map(Number), x=new Date(y, m-1+(+mo.dataset.cmon), 1); calMonth=`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}`; renderDash(); return; }
});
document.addEventListener('sy-teamdata', ()=>renderDash());   // 팀 자료를 받으면 개인 업무 「내 팀」을 다시 (2026-12-05)
document.addEventListener('change', e=>{ if(e.target.id==='dashMem'){ dashMem=e.target.value; try{ localStorage.setItem('sy_dash_mem', dashMem==='*' ? '' : dashMem); }catch(_){} renderDash(); } });
