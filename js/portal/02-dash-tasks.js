// ▣ js/portal/02-dash-tasks.js — 대시보드: 모든 사용자의 나의 할일(받기 · 마감 기간 단추 · 검색) · 과업 계산(나의 할일과 똑같이) · 그리기(renderDash)
// ===================== 대시보드: 모든 사용자의 나의 할일 (단체 · 개인고객 추후 과업 + 기타 개인 업무) =====================
// 단체: 영업 담당(owner)별, 방문 뒤 30일이 지난 예약은 빼고 (나의 할일과 같은 기준). 예약상담은 사전답사 · 담당자 확정 · 대구대교구 · 직접 추가한 과업만
// 개인고객: 받은(저장한) 사람별 안 끝난 과업 · 기타 개인 업무: 오늘 할 것 + 지난 것(반복은 최근 7일)
const GROUP_TYPES = ['단체예약','예약상담','가예약','예약확정','예약접수','상담','공식예약'];   // 예약취소는 대시보드에서 뺌 (2026-11-18 4단계)
// 다음주 예약 점검 (2026-11-20): 방문일 전주 목요일 (지났으면 방문 전날, 그것도 지났으면 오늘) · 예전 주간 점검 기록(id wk+이름+목요일)에서 체크한 예약은 끝난 것
const wkHash = s => { let h=5381; for(const c of String(s)) h=((h*33) ^ c.codePointAt(0))>>>0; return h.toString(36); };
const wkPrevThu = d => { const t=new Date(d+'T00:00'); t.setDate(t.getDate()-((t.getDay()+6)%7)-4); return opsYmd(t); };
const wkLimit = d => { const thu=wkPrevThu(d), today=opsToday(); if(thu>=today) return thu; const p=new Date(d+'T00:00'); p.setDate(p.getDate()-1); const pd=opsYmd(p); return pd>=today ? pd : today; };
const booked = r => ['가예약','예약확정','예약접수','공식예약'].includes(r.callType) || (/^adm/.test(r.id||'') && (r.callType||'단체예약')==='단체예약');
const histTasks = r => { try{ const j=JSON.parse(r.history||'{}'); return Array.isArray(j.tasks) ? j.tasks : []; }catch(_){ return []; } };
// 단체 과업이 예약 내용으로 이미 끝났는지 (단체 화면 추후 과업과 같은 기준, 2026-11-18): 저장 전이라 「오늘 마감」으로 남던 것
//  전산 예약 = 전산 등록 · 결제링크 전송 · 입금 확인 = 비고 칸에 그 일시 · 하위 과업이 모두 체크 · 예전 기준(담당자 이름 등)으로 생긴 전산 예약 수정
const memoVal = (r, label) => { const parts=String(r.memo||'').split(' / ').map(s=>s.trim()), p=parts.find(s=>s.startsWith(label+' ')); return p ? p.slice(label.length+1).trim() : ''; };   // 비고 칸 「항목 값 / 항목 값」에서 그 항목의 값
const memoHas = (r, label) => !!memoVal(r, label);
// 미정 항목 (단체 화면과 같은 기준): 비고 칸 '미정 체크' 에서 정해진 것은 뺌 — 결제 · 차량을 정했으면 빠짐
function tbdLeft(r){ const s=memoVal(r,'미정 체크').split(/\s*,\s*/).filter(Boolean);
  return s.filter(x=> !(x==='결제 방법' && r.pay && r.pay!=='미정') && !(x==='차량 대수' && r.vehicle && r.vehicle!=='미정') && !(x==='몽몽마방 결제' && memoVal(r,'마방 결제') && memoVal(r,'마방 결제')!=='미정')); }
function doneByRec(t, r){
  if(t.id==='erp' || t.id==='gerp') return /^adm/.test(r.id) || memoHas(r,'전산 등록');
  if(t.id==='linksend') return memoHas(r,'결제링크 전송');
  if(t.id==='paycheck') return memoHas(r,'입금 확인');
  if(t.id==='tbdcall') return !tbdLeft(r).length;   // 미정 항목이 다 정해지면
  if(t.id==='onsitecall') return r.pay!=='현장 결제';   // 현장 결제가 아니면 필요 없음
  if(t.id==='erpfix') return !(t.v===4 && (t.changes||[]).length) && !(t.changes||[]).some(c=>/전산 비고/.test(c)) && !t.memo && !(t.xsubs||[]).length;
  const st=[...Object.values(t.subs||{}).map(Boolean), ...(t.xsubs||[]).map(x=>!!x.done)];
  return st.length>0 && st.every(Boolean);
}
const dueOf = (t, r) => t.due || (t.at ? opsYmd(t.at) : r.saved ? opsYmd(r.saved) : opsToday());
// 첫 화면 = 대시보드만 (2026-11-18): ① 개인고객 전화 ② 단체고객 전화 ③ 기타 개인 할일 ④ 개인 할일 보기(1행 1명 · 숫자)
//  ①② 줄 = 예약 · 통화 하나: 단체명 / 접수자 이름 (없으면 전화번호) → 아래 회색으로 오늘까지(기한 지난 것 포함) 할 과업. 「내일 마감도 보기」면 내일 것도
//  ③ 줄 = 업무 하나 · ④ 이름을 누르면 ①②③을 그 사람 것만 · 위 검색: 전화번호 · 단체명 · 이름
//  처음 그림 = 서버에서 받은 뒤 한 번 (2026-12-28 운영팀 「새로고침하면 옛 화면이 1초 떴다가 바뀐다 · 처음부터 바뀐 모습으로」): 예전에는 이 브라우저의 사본(sy_dash_cache)으로 먼저 그렸는데
//  사본에는 이미 끝난 공통 업무가 남고 · 기록(lastItems)이 없어 캘린더 표시 · 근무 · 공지 · 고객 요청 사안이 빈 채로 그려져 1초 뒤 통째로 바뀌었음 → 받기 전에는 칸 자리 스켈레톤(dashSkel)만 · 사본은 읽지 않음(쓰기는 그대로 — 해가 없음)
const DASH_LS = 'sy_dash_cache';
let dashData = null;
// 공통 업무 · 고객 요청 사안 줄 앞 이름표 = 그 줄이 들어온 곳 (2026-12-23 운영팀 「운영이라는 태그는 없애고 이 요청사안이 들어온 것을 거기에 · 모든 것이 운영태그이다 보니 이상」)
//  모양 · 색은 예전 「운영」 이름표 그대로(sy-acat · data-acat 운영) · 글자만 들어온 곳 · 말풍선 = SY_AUTO 의 where · 목록에 없는 알림 id 는 SY_AUTO 의 where · 사람이 직접 만든 공통 업무는 「직접 등록」 · 그래도 모르면 「기타」
const PW_SRC = {quote:'견적 요청', gapply:'단체 신청', lost:'분실물', mailfwd:'메일 포워딩', cancel:'예약 취소', acc:'사고', stock:'재고조사', promo:'프로모션', agency:'여행사', agyear:'여행사', newmem:'멤버',
  pressnew:'기사', pressrev:'기자 구분', ment:'응대 멘트', bookadd:'예약 현황', dstatus:'예약 현황', dnaver:'네이버 이관', dprep:'다음날 준비', ddup:'예약 현황', noowner:'예약 과업'};
function pwSrcTag(cm, lab){ const x=cm && SY_AUTO.get(cm), t=lab || PW_SRC[cm] || (x ? (String(x.where||'').split(/\s*[·›]\s*/)[0] || '기타') : cm ? '직접 등록' : '기타');
  return `<span class="sy-acat" data-acat="${lab ? '운영' : '들어온곳'}" title="${esc('들어온 곳: '+(lab || (x && x.where) || (cm ? '첫 화면 공통 업무 (직접 등록)' : t)))}">${esc(t)}</span>`; }
// 줄 제목에서 이름표와 같은 종류 이름 빼기 (2026-12-23 운영팀 「동일 정보가 2번 · 예약 취소 요청 · 메일 포워딩 · 분실물 신고는 이미 뱃지에 · 공통 업무도 동일」)
//  보이는 글만 — 저장된 이름 · 배정한 개인 업무 제목(data-name)은 그대로 · 「알림 이름 · 내용」 에서 알림 이름(cmRule title)이 이름표와 같은 뜻인 종류만 · 뒤에 내용이 없으면 그대로
//  빼지 않는 것: 이름표가 다른 뜻인 줄(사번 입력 · 여행사 집계 · 점검 · 프로모션 · 기사 · 직접 등록)
const PW_SAME = ['quote','gapply','lost','mailfwd','cancel','acc','ment','bookadd'];
function pwName(cm, name){ const n=String(name||''), T=PW_SAME.includes(cm) && typeof cmRule==='function' && String(cmRule(cm).title||'').trim();
  if(!T || !n.startsWith(T+' · ')) return n; return n.slice(T.length+3).trim() || n; }
// 들어온 곳 이름표(공통 업무 · 고객 요청 사안) = 초록(.sy-acat 기본 · 단체예약과 같은 값) · lab 을 준 「개인 업무」 는 운영 그대로 (2026-12-23)
const PW_REQ_CM = ['quote','lost','cancel','gapply','mailfwd'];
const PW_REQ_KEEP = ['lost','cancel'];   // 그 기록의 상태로만 빠지는 줄 (분실물 = 찾는 중 · 2026-12-22 / 예약 취소 요청 = 처리 전 · 2026-12-29 운영팀 「분실물처럼 처리 완료 전까지 남게」) — 고객 요청 사안의 체크 표시 · 맡은 사람의 할일 끝냄으로는 빠지지 않음 · 체크 = 그 기록의 상태를 바꾸는 창(js/commonmgr.js cmxAsk)   // mailfwd = 메일 포워딩 (2026-12-23 · 대상자 본인에게만 · js/portal/07-mailfwd.js — 켜기 · 끄기 · 이름은 고객 요청 사안 › 관리)
//   // 고객 요청 사안 칸으로 옮기는 공통 업무 알림 (고객 견적서 · 거래명세서 요청 · 분실물 신고 · 예약 취소 요청(담당이 없는 것 — 담당을 정하면 그 사람의 할일로 · 2026-12-18)) — 고객용 단체예약 신청이 생기면 여기에 그 알림 id 를 더함
let pwAll = [];
//  고객 요청 사안을 맡은 사람의 할일 (2026-12-18 운영팀 「모든 사안에 담당 지정 · 담당이 있어도 고객 요청 사안에 계속」): 그 요청(알림 id · 열쇠)을 가리키는 개인 업무 줄(d.cm) — 첫 화면 배정 · 취소 요청 화면 담당 · 담당 자동 배정 모두
const pwReqTask = (cm, keys) => SY_REQ.task(lastItems, cm, keys);   // 담당의 진짜 자리는 js/common/15-req-owner.js 한 곳
const pwReqDone = t => !!(t && t.d && (t.d.done||{})[t.d.due||t.d.start||'']);   // renderDash 가 넣음 — 「개인업무」 창(js/portal/06-team-work.js)이 읽음
let dashTomorrow = new Set(), dashWho = '', dashLoading = false, dashMem = (()=>{ try{ return localStorage.getItem('sy_dash_mem')||''; }catch(_){ return ''; } })();   // dashMem: 개인 업무에서 고른 멤버 (2026-11-24 · '' = 전체)
// ===== 대시보드 마감 기간 버튼 (2026-11-24): 위 왼쪽 — 오늘 마감 · 내일 마감 · 이번주 마감 · 이번달 마감 · 기간설정(시작일 ~ 끝날) · 오른쪽 = 검색 =====
//  오늘 · 내일 · 이번주(이번 일요일까지) · 이번달(말일까지) = 그날까지 마감인 것 (지난 것 포함) · 기간설정 = 고른 시작일 ~ 끝날 마감인 것만
//  고른 것은 이 브라우저에 기억 (sy_dash_range)
const DASH_RANGES = [['today','오늘까지'],['tomorrow','내일까지'],['week','이번주까지'],['month','이번달까지'],['custom','기간설정']];
let dashRange = (()=>{ try{ const v=JSON.parse(localStorage.getItem('sy_dash_range')||'null'); return v && v.k ? v : {k:'today'}; }catch(_){ return {k:'today'}; } })();
function dashRangeDates(today){   // [시작('' = 처음부터), 끝]
  const d=new Date(today+'T00:00'), add=n=>{ const x=new Date(d); x.setDate(x.getDate()+n); return opsYmd(x); };
  if(dashRange.k==='tomorrow') return ['', add(1)];
  if(dashRange.k==='week') return ['', add((7-d.getDay())%7)];   // 이번 일요일까지 (일요일이면 오늘)
  if(dashRange.k==='month') return ['', opsYmd(new Date(d.getFullYear(), d.getMonth()+1, 0))];
  if(dashRange.k==='custom'){ const f=dashRange.from||today, t=dashRange.to||f; return f<=t ? [f, t] : [t, f]; }
  return ['', today];
}
function paintRange(){ const box=$('#dashRange'); if(!box) return; const today=opsToday();
  const sig=JSON.stringify(dashRange); if(box.dataset.sig===sig) return; box.dataset.sig=sig;   // 날짜 칸을 고르는 중에 다시 그리지 않게
  box.innerHTML = DASH_RANGES.map(([k,l])=>`<button type="button" class="dr-btn${dashRange.k===k?' on':''}" data-drange="${k}">${l}</button>`).join('')
    + (dashRange.k==='custom' ? `<span class="dr-cus"><input type="date" id="drFrom" value="${esc(dashRange.from||today)}"><span>~</span><input type="date" id="drTo" value="${esc(dashRange.to||dashRange.from||today)}"></span>` : ''); }
function setRange(r){ dashRange=r; try{ localStorage.setItem('sy_dash_range', JSON.stringify(r)); }catch(_){} paintRange(); renderDash(); }
document.addEventListener('click', e=>{ const b=e.target.closest('[data-drange]'); if(!b) return; const k=b.dataset.drange, t=opsToday();
  setRange(k==='custom' ? {k, from:dashRange.from||t, to:dashRange.to||t} : {k}); });
document.addEventListener('change', e=>{ if(e.target.id==='drFrom' || e.target.id==='drTo'){ const f=$('#drFrom').value, t=$('#drTo').value; if(f && t) setRange({k:'custom', from:f, to:t}); } });
// ===== 과업 계산 = 나의 할일과 똑같이 (2026-11-21) =====
// 단체 예약의 과업은 단체 화면 규칙(group.js)으로 계산해야 저장 안 된 과업(아무도 그 예약을 아직 안 열었을 때)까지 나옴 →
// 첫 화면에 보이지 않는 창(#dashEngine = group.html?my=1&embed=1)을 띄워 그 tasksOf 로 계산. 준비 전에는 저장된 과업으로 (예전처럼)
let lastItems=null, engineWait=null, lastReq=(()=>{ try{ return JSON.parse(localStorage.getItem('sy_dash_req')||'null')||{items:[], owners:[]}; }catch(_){ return {items:[], owners:[]}; } })();   // 고객 견적 요청(접수 상태) · 견적서 담당자 이름들
function engine(){ try{ const w=$('#dashEngine').contentWindow; return w && typeof w.tasksOf==='function' && w.__tasksReady && w.eval('typeof quoteCat!=="undefined" && !!quoteCat') ? w : null; }catch(_){ return null; } }
function startEngine(){ const f=$('#dashEngine'); if(!f || f.src || !getUser()) return; f.src='group.html?my=1&embed=1&engine=1&t='+Date.now();
  clearInterval(engineWait); let n=0; engineWait=setInterval(()=>{ n++; if(engine()){ clearInterval(engineWait); if(lastItems){ dashData={...(dashData||{}), recs:dashRecs(lastItems)}; renderDash(); } } else if(n>60) clearInterval(engineWait); }, 500); }
function dashRecs(items){
  const recs=[], E=engine();
  items.forEach(r=>{
    const ct=r.callType||'단체예약';
    if(GROUP_TYPES.includes(ct) || ct==='예약취소'){   // 예약취소는 취소 리마인드 과업만 (아래)
      if(r.date && (new Date(opsToday()) - new Date(r.date))/864e5 > 30 && ct!=='예약취소') return;
      if(ct==='예약취소'){   // 예약취소는 과업 없음 — 취소 리마인드(2026-12-11 · 일정 변경으로 취소하며 고른 날이 되면 · js/group/14-task-sim.js remindOf)만
        if(E && /취소 리마인드 \d{4}-/.test(String(r.memo||''))){ try{ const own=SY.taskOwn(r), by={}; (E.tasksOf(r)||[]).filter(t=>t.id==='remind' && !t.done && !t.removed).forEach(t=>{ const w=SY.whoList(t); (w.length ? w : [own]).forEach(o=>{ (by[o] ||= []).push({id:t.id, title:t.title, due:t.due||dueOf(t,r), who:w}); }); });
          Object.entries(by).forEach(([o, L])=>recs.push({kind:'단체', rid:r.id, owner:o, name:r.org||r.contact||r.phone||'(업체 미정)', q:[r.org,r.contact,r.phone].join(' '), tasks:L, href:'group.html?open='+encodeURIComponent(r.id)})); }catch(_){} }
        return; }
      const consult = ct==='예약상담' || ct==='상담';
      if(E){   // 나의 할일과 같은 규칙 (안 끝난 과업 모두 · 마감 = 나의 할일과 같음)
        let ts=[]; try{ ts=(E.tasksOf(r)||[]).filter(t=>!t.done && !t.removed).map(t=>({id:t.id, title:t.title, due:t.due||dueOf(t,r), who:SY.whoList(t)})); }catch(_){ ts=null; }
        // 담당자 준비 과업(who)은 그 담당자의 줄로 따로 (2026-11-24 · 영업 담당 줄에는 안 나옴)
        if(ts){ const own=SY.taskOwn(r), by={}; ts.forEach(t=>{ (t.who.length ? t.who : [own]).forEach(w=>{ (by[w] ||= []).push(t); }); });
          Object.entries(by).forEach(([o, L])=>recs.push({kind:'단체', rid:r.id, owner:o, name:r.org||r.contact||r.phone||'(업체 미정)', q:[r.org,r.contact,r.phone].join(' '), tasks:L, href:'group.html?open='+encodeURIComponent(r.id)})); return; } }
      const d00=String(r.date||'').slice(0,10), wkSoon = histTasks(r).some(t=>t.id==='wkcheck' && !t.removed) || (booked(r) && d00>=opsToday());   // 다음주 예약 점검이 따로 나올 예약인지
      const ts=histTasks(r).filter(t=>!t.done && !t.removed && !doneByRec(t, r) && (!consult || ['tour','clergy'].includes(t.id) || t.custom) && !((t.id==='tbdcall' || t.id==='onsitecall') && wkSoon))   // 예전 「미정 항목 확인 연락」 · 「현장 결제 인원 확인 연락」은 다음주 예약 점검에 합침 (2026-11-23)
        .map(t=>({id:t.id, title: t.id==='tbdcall' ? '다음주 예약 점검' : t.title, due:dueOf(t,r), who:SY.whoList(t)}));
      // 다음주 예약 점검 (2026-11-20 · group.js wkcheck 와 같은 기준): 가예약 · 예약확정이고 방문일이 오늘 이후면 예약마다 방문일 전주 목요일 마감 (아직 저장된 과업이 없어도)
      const d0=String(r.date||'').slice(0,10), o0=(r.owner||r.takenBy||'').trim();
      if(booked(r) && d0>=opsToday() && !histTasks(r).some(t=>t.id==='wkcheck')){ const thu=wkPrevThu(d0), w=items.find(x=>x.id==='wk'+wkHash(o0)+thu.replace(/-/g,'')); let dn={}; try{ dn=(JSON.parse((w||{}).history||'{}')||{}).done||{}; }catch(_){}
        if(!dn[r.id]) ts.push({id:'wkcheck', title:'다음주 예약 점검', due:wkLimit(d0), who:[]}); }   // who:[] = 영업 담당 줄로 (2026-12-19 · 없으면 아래 t.who.length 에서 멈춰 대시보드 받기가 통째로 실패 → 멤버 이름이 안 와 고객 요청 사안 담당이 고를 수 없는 모양으로 남았음)
      { const own=SY.taskOwn(r), by={}; ts.forEach(t=>{ (t.who.length ? t.who : [own]).forEach(w=>{ (by[w] ||= []).push(t); }); }); Object.entries(by).forEach(([o, L])=>recs.push({kind:'단체', rid:r.id, owner:o, name:r.org||r.contact||r.phone||'(업체 미정)', q:[r.org,r.contact,r.phone].join(' '), tasks:L, href:'group.html?open='+encodeURIComponent(r.id)})); }   // 담당자 준비 과업은 그 담당자 줄로 (2026-11-24)
    } else if(ct==='개인고객'){
      const ts=histTasks(r).filter(t=>!t.done).map(t=>({id:t.id, title:t.title, due:dueOf(t,r), who:SY.whoList(t)}));
      const own=SY.taskOwn(r);   // 줄 아래 「관여」(담당 말고 관여한 사람)는 없앰 (2026-12-28 운영팀 「관여는 필요 없어」)
      // 과업 담당(who · 2026-11-30)이 정해진 과업은 그 사람의 줄로 따로 (단체와 같음) · 통화 담당 줄에만 담당자 바꾸기(recOwn)
      //  2026-11-30 운영팀 「같은 과업이 2명에게 할당되었으니까 하나로」: 사람마다가 아니라 담당 묶음(t.whos 전체)마다 한 줄 · owners = 그 묶음 → 담당 칸은 「첫 사람 외 n」(SY.whoBtn)
      const by={}; ts.forEach(t=>{ const W=t.who.length ? t.who : [own]; (by[JSON.stringify(W)] ||= {W, L:[]}).L.push(t); });
      let hx={}; try{ hx=JSON.parse(r.history||'{}')||{}; }catch(_){}
      const tags=[hx.cat, hx.channel].map(s=>String(s||'').trim()).filter(Boolean);   // 2026-11-30 운영팀 요청: 개인고객 응대 화면의 구분 · 채널을 줄에도 (이름표)
      Object.values(by).forEach(({W, L})=>recs.push({kind:'개인', rid:r.id, owner:W[0]||'', owners:W, recOwn:W.length===1 && W[0]===own, tags, name:r.contact||r.phone||'(이름 없음)', q:[r.contact,r.phone].join(' '), tasks:L, href:'personal.html?open='+encodeURIComponent(r.id)}));
    } else if(ct===OPS_TYPES.task){
      const j=opsParse(r); if(!j) return; if(j.d && j.d.cm && opsCmEnded(j.d, items)) return; if(opsTaskOff(j.d)) return;   // 없앤 「근태」 자동 과업 (2026-12-11)
        // 공통 업무에서 배정받은 업무: 원래 일이 끝났으면 뺌 (2026-11-30)
      const d=j.d||{}, today=opsToday(), tm=new Date(today+'T00:00'); tm.setDate(tm.getDate()+1); const t2=opsYmd(tm);
      const days=opsPending(d, today); if(opsOccurs(d, t2) && !(d.done||{})[t2]) days.push(t2);
      for(let i=2;i<400;i++){ const x=new Date(today+'T00:00'); x.setDate(x.getDate()+i); const day=opsYmd(x); if(opsOccurs(d, day) && !(d.done||{})[day]){ days.push(day); break; } }   // 그 뒤 다음 할 날도 (개인 할일 보기의 이번주 · 전체 숫자용)
      const subs=d.subs||[], subTxt = day => subs.length ? `세부 과업 ${subs.filter(s=>SY_TASK.subsOf(d, day)[s.id]).length}/${subs.length}` : opsRepeatLabel(d);
      if(days.length) recs.push({kind:'기타', rid:r.id, owner:SY.ownersOf(d, r)[0]||'', owners:SY.ownersOf(d, r), name:d.title||'(업무)', q:d.title||'', tasks:days.map(day=>({day, title:subTxt(day), due:day})), list:SY_AUTO.ofTask(d), cmid:(d.cm && d.cm.id)||'', href:(opsTaskLink(d)||{}).href||'#mypop', acc:d.acc||'', go:(opsTaskLink(d)||{}).href||'', gsrc:(opsTaskLink(d)||{}).src||'', shared:!!(d.cm || d.acc || opsTaskLink(d) || (String(r.takenBy||'').trim() && !SY.ownersOf(d, r).includes(String(r.takenBy).trim()))), dupCx:!!(d.cm && d.cm.id==='cancel')});   // shared = 혼자 적은 개인 업무가 아닌 것(자동 알림 · 공통 업무 배정 · 사고 · 다른 화면과 이어진 것 · 남이 맡긴 것) → 담당이 없어지면 공통 업무로 (2026-12-11 · 아래 dashRoute)   // acc = 사고현황 접수에서 만든 과업의 사고 id (바로가기 · 2026-11-28)
    }
  });
  // 고객 견적 요청 (2026-11-23 · 2026-11-24 바꿈): 아직 「접수」인 요청 = 담당 없는 공통 업무 (대시보드 4열 2행) · 마감 = 접수한 날
  //  2026-12-10 운영팀 「견적서 담당이 정해지면 개인업무 · 담당이 없으면 공통업무」: 견적서 · 거래명세서 담당(멤버관리 · lastReq.owners)이 있으면 그 사람들의 개인 업무 줄로(공통 업무에서 빠짐 · 체크 없이 견적서 화면에서 끝내면 모두에게서 빠짐 · 구분 「운영」) — 없으면 예전처럼 공통 업무
  const qOwn=SY.names(lastReq.owners||[]);
  (lastReq.items||[]).forEach(r=>{ const qk=String(r.at||[r.org,r.name,r.date].join('|')), qa=pwReqTask('quote', [qk]);   // 이 요청에 담당을 따로 정했으면(고객 요청 사안의 담당 · 2026-12-18) 견적서 담당 대신 그 사람(배정한 개인 업무)
    [(qa || r.ended ? '' : qOwn[0])||''].forEach(o=>recs.push({kind:'기타', owner:o, src:'quote', ...(r.ended ? {ended:1} : {}), ...(o ? {owners:qOwn, list:SY_AUTO.listOf('quote')} : {cm:'quote'}), cmKeys:[String(r.at||[r.org,r.name,r.date].join('|'))], made:String(r.at||'').slice(0,10)||opsToday(), at:String(r.at||''), name:`${(typeof cmRule==='function' && cmRule('quote').title)||'견적 요청'} · ${r.org||''} ${r.name?r.name+'님':''}`.trim(), q:[r.org,r.name,r.phone].join(' '),
    tasks:[{title:((typeof cmRule==='function' && cmRule('quote').text)||'견적서 · 거래명세서 발급')+(r.date?` (방문 ${opsDateLabel(r.date)})`:''), due:String(r.at||'').slice(0,10)||opsToday()}], href:QUOTE})); });   // 이름 · 할 일은 공통 업무 관리(js/commonmgr.js)에서 고침
  return recs;
}
// ===== 담당이 멤버관리에서 없어진 과업 → 공통 업무 (2026-12-11 운영팀 「담당자가 멤버관리에서 없어진 경우는 다 공통업무로 · 모두 들어가는 로직」) =====
//  과업이 누구 줄에 갈지를 정하는 한 곳 — 단체 추후 과업(영업 담당 · 과업 담당) · 개인고객 과업 · 개인 업무 줄(자동 알림 · 공통 업무 배정 · 사고 · 남이 맡긴 것) · 취소 리마인드 모두 dashRecs 가 만든 줄을 여기서 한 번 거름
//  담당(들)이 지금 멤버에 한 명도 없으면(js/common.js SY.gone) owner 를 비워 「담당 없는 예약 과업」과 같은 길(공통 업무 · noown)로 보내고 ex = 전 담당 이름(줄에 「전 담당 ○○」)
//  저장된 담당은 고치지 않음(보일 때 판단) → 이미 있던 과업도 바로 적용 · 그 사람이 멤버로 돌아오면 다시 그 사람 줄로
//  보내지 않는 것: 혼자 적은 개인 업무(shared 아님 — 남에게 보일 일이 아님 · 예전처럼 개인 업무 칸에) · 고객 견적 요청 · 공통 업무 알림 줄 · 예약 취소 요청 담당 업무(dupCx — 취소 요청 자체가 공통 업무에 다시 뜸 · commonExtra)
function dashRoute(recs, names){ if(!(names||[]).length) return recs||[];
  return (recs||[]).map(r=>{ if(!r || r.cm || r.src==='quote' || !r.owner) return r; const ex=SY.gone(r.owners||[r.owner], names); if(!ex) return r;
    if(r.kind==='기타' && r.dupCx) return null; if(r.kind==='기타' && !r.shared) return r;
    let tasks=r.tasks; if(r.kind==='단체'){ tasks=(r.tasks||[]).filter(t=>!(t.who||[]).length || SY.gone(t.who, names)); if(!tasks.length) return null; }   // 과업 담당이 여럿인데 남은 멤버가 있으면 그 사람 줄에 이미 있음
    return {...r, tasks, owner:'', owners:[], ex, q:[r.q, ...ex].join(' ')}; }).filter(Boolean); }
// 받는 동안의 대시보드 자리 (2026-11-27 · js/common.js SY.skel): 진짜와 같은 칸 배치(캘린더 · 오늘 마감 · 공지 · 전화 · 업무)에 회색 줄
const dashSkel = () => `<div class="dcols d2" aria-busy="true">${[['dcal-col','cal',4],['dpc','list',4],['dgc','list',4],['dtoday','list',3],['dnotice','list',3],['dcommon','list',3],['dmine','list',3]].map(([c,k,n],i)=>`<div class="dcol ${c}">${SY.skel(k, n, {label: i ? ' ' : '할일을 불러오는 중'})}</div>`).join('')}</div>`;
let pnAsked=false;   // 새 사유원 기사: 오늘 찾기를 이 화면에서 이미 시켰는지
async function loadDash(){
  if(!getUser()) return;
  if(!getKey()){ $('#dashKey').hidden=false; $('#dashBody').innerHTML=''; return; }
  $('#dashKey').hidden=true;
  if(dashData) renderDash(); else { paintRange(); if(!$('#dashBody').firstElementChild) $('#dashBody').innerHTML=dashSkel(); }   // 처음 받기 전: 기간 단추는 바로 · 대시보드 칸 자리에 스켈레톤 (2026-11-27 · 2026-12-28 사본으로 먼저 그리지 않음 · 못 받았다는 글이 떠 있으면 그대로 둠)
  if(dashLoading) return; dashLoading=true;
  try{
    const [j, m, qr, pn, prv] = await Promise.all([SY.list(), SY.callRaw({action:'members'}).catch(()=>null), SY.callRaw({action:'quoteReqList'}).catch(()=>null), SY.callRaw({action:'pressNews', peek:1}).catch(()=>null), SY.callRaw({action:'pressReview', peek:1}).catch(()=>null)]);   // 목록 · 멤버 · 고객 견적 요청을 함께 받음
    if(m && m.ok && qr && qr.ok){ const up=s=>String(s||'').trim().toUpperCase(), es=((m.roles||{}).quote||[]).map(up);
      lastReq={items:(qr.items||[]).filter(r=>(r.status||'접수')==='접수' || String(r.at||'')>=REQ_KEEP_FROM).map(r=>({org:r.org, name:r.name, phone:r.phone, date:r.date, at:r.at, ...((r.status||'접수')==='접수' ? {} : {ended:1})})), owners:(m.members||[]).filter(x=>es.includes(up(x.emp))).map(x=>String(x.name||'').trim()).filter(Boolean)};
      try{ localStorage.setItem('sy_dash_req', JSON.stringify(lastReq)); }catch(_){} }
    if(j.ok && m && m.ok){ try{ const ti=SY.live.apply(j.items||[]).find(x=>x.id===OPS_TEAM_ID && !x.deleted), th=JSON.parse((ti && ti.history)||'null'); if(th && th.until) memberSweep(m.members||[], th).then(n=>{ if(n) dashSoon(500); }); }catch(_){} }   // 유효기간이 지난 멤버는 저절로 뺌 (2026-12-12 · js/portal/01 memberSweep)
    if(!j.ok){ if(j.error==='bad_key'){ $('#dashKey').hidden=false; $('#dashBody').innerHTML='<p class="err">'+SY.authFail()+'</p>'; return; } throw new Error(j.error); }
    const names = m && m.ok ? (m.members||[]).map(x=>String(x.name||'').trim()).filter(Boolean) : ((dashData && dashData.names)||[]);
    lastItems=SY.live.apply(j.items||[]); startEngine();   // 방금 다른 화면이 고친 기록이 옛 목록으로 되돌아가지 않게
    const newmem = m && m.ok ? (m.members||[]).filter(x=>/^NEW-/i.test(String(x.emp||''))).map(x=>({name:String(x.name||'').trim(), emp:String(x.emp), added:String(x.added||'')})) : ((dashData && dashData.newmem)||[]);   // 사번 입력 공통 업무 (2026-12-01)
    const pressnew = pn && pn.ok ? {n:+pn.n||0, last:String(pn.last||'')} : ((dashData && dashData.pressnew)||null);   // 새 사유원 기사 공통 업무 (2026-12-07 · 예전 서버면 없음)
    if(pn && pn.ok && pn.stale && !pnAsked){ pnAsked=true; SY.callRaw({action:'pressNewsScan'}).then(r=>{ if(r && r.ok && r.added) dashSoon(0); }).catch(()=>{}); }   // 오늘 아직 안 찾았으면 기다리지 않고 찾게 함 (화면을 연 동안 한 번)
    const pressrev = prv && prv.ok ? {n:+prv.n||0, at:String((prv.run && prv.run.at)||'')} : ((dashData && dashData.pressrev)||null);   // 기자 구분 검토 공통 업무 (2026-12-30 · 예전 서버면 없음)
    dashData = {recs:dashRecs(lastItems), names, newmem, pressnew, pressrev, at:Date.now()};
    try{ localStorage.setItem(DASH_LS, JSON.stringify(dashData)); }catch(_){}
    renderDash();
  }catch(e){ if(!dashData) $('#dashBody').innerHTML='<p class="err">불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</p>'; }
  finally{ dashLoading=false; if(dashAgain){ dashAgain=false; dashSoon(0); } }
}
// 정기 재고조사 알림 (2026-11-24 · 재고관리 js/stockx.js): 설정 줄(stockcfg)의 다음 조사일이 오늘이거나 지났으면 모두에게 대시보드 맨 위에
// 공통 업무에 더할 것 (2026-11-24): 기업 프로모션 만료 2달 · 1달 전 알림 (promodb · 「확인」 전까지) · 협업 여행사 집계기록 넣기 (agencydb · 끝난 기간의 기록이 없으면)
const histOf = id => { const it=(lastItems||[]).find(x=>x.id===id && !x.deleted); try{ return JSON.parse((it && it.history)||'null'); }catch(_){ return null; } };
//  2026-11-24: 무엇을 알릴지(켜기 · 이름 · 할 일 · 만료 몇 달 전 · 새 공통 업무)는 「공통 업무」 옆 「관리」 — js/commonmgr.js (cmOn · cmRule · cmRecs)
const devOff = p => typeof SY_DEV!=='undefined' && SY_DEV.off(p);   // 배포 사이트에서 개발 중인 화면(재고관리 · 기업 프로모션 · 협업 여행사)의 알림은 숨김 (2026-11-24 · js/common.js SY_DEV)
var CX_TASK_FROM = '2026-11-30';   // 이 날(보낸 시각 기준)부터 보낸 예약 취소 요청만 공통 업무에 올림 (아래 commonExtra · js/cancel.js CX_FROM 과 같음)
// 고객 요청 사안은 체크로 완료할 때까지 남음 (2026-12-18 운영팀 「담당자가 있어도 체크표시를 해서 완료를 하지 않는 한 계속 · 고객 요청 사안의 모든 항목」):
//  원래 일이 끝나도(견적 처리 — 분실물은 반환되면 · 예약 취소 요청은 처리 완료면 빠짐(2026-12-19)) 빠지지 않고 ended 표시로 남음 — 이 날부터 들어온 요청만(그 전에 이미 끝난 요청이 한꺼번에 올라오지 않게)
var REQ_KEEP_FROM = '2026-12-18';
var LOST_TASK_FROM = '2026-11-27';   // 이 날(저장 시각 기준)부터 접수된 분실물 신고만 공통 업무에 올림 (아래 commonExtra)
function commonExtra(today){ const out=[];
  // 2026-11-30 고침: 「만료 n달 전」 알림은 그 날짜(a.due)가 된 날부터만 — 11-28 에 마감 기간 거르기를 없앤 뒤로 아직 때가 안 된 알림(생성일이 앞날)까지 미리 떠 있었음
  if(cmOn('promo') && !devOff('promo.html')){ const R=cmRule('promo');
    opsPromoAlerts(histOf('promodb'), today, cmMonths()).filter(a=>a.due<=today).forEach(a=>out.push({kind:'공통', owner:'', cm:'promo', cmKeys:[a.id+'|'+a.kind], made:a.due, name:`${R.title||'기업 프로모션'} ${a.label} · ${a.name}`, q:a.name, href:'promo.html',
      end:a.end, to:a.owner||'', tasks:[{title:'', due:a.due}]})); }   // 2026-11-30 (운영팀 요청): 할 일 풀이 글(「연장 여부 확인 …」)을 없애고 만료일은 생성일과 한 줄에 · 같은 날짜 모양으로 (아래 cmLi)
  const ag=cmOn('agency') && !devOff('agency.html') && opsAggDue(histOf('agencydb'), today), RA=cmRule('agency');
  if(ag) out.push({kind:'공통', owner:'', cm:'agency', cmKeys:[ag.label], made:ag.due, name:`${RA.title||'협업 여행사 집계기록 넣기'} · ${ag.label}`, q:'협업 여행사 집계 '+(RA.title||''), href:'agency.html',
    tasks:[{title:`${opsDateLabel(ag.from)} ~ ${opsDateLabel(ag.to)} · ${RA.text||'방문기록 엑셀을 넣어 여행사별 집계'}`, due:ag.due}]});
  // 협업 여행사 점검 (2026-11-30 · 운영팀 요청 — 협업은 1년 단위 · 처음에는 매년 12월 1일에 하나 · 2026-12-01 여행사마다 · 담당자 있으면 그 사람의 개인 업무(js/commonmgr.js cmAuto · r.to) · 없으면 공통 업무 · 공통 업무에서 배정하면 그 사람이 그 여행사의 담당자(cmAgOwner) · 누르면 agency.html?open=)
  //  2026-12-01 오후 운영팀 요청(「기업 프로모션 할인처럼 2달이랑 1달 전 알림 · 담당자가 있으면 개인과업 · 없으면 공통업무 · 알림 주기를 고칠 수 있게」):
  //  12/1 하나 대신 그 해 명단의 여행사마다 협업 끝(그 해 12월 31일)의 n 달 전(공통 업무 설정 rules 의 agyear.months · 기본 「2, 1」 · 협업 여행사 화면 머리줄 「알림」에서 고침)
  //  열쇠 「연도|여행사 id|m달」 · 여행사마다 날이 된 것 가운데 가장 늦은 것 하나만(1달 전이 되면 2달 전 것은 안 나옴) · 다음 해 1월 말까지 · 담당 · 배정은 아래 그대로
  if(cmOn('agyear') && !devOff('agency.html') && window.AG){ const RY=cmRule('agyear'), A=histOf('agencydb'), ty=+today.slice(0,4), M=opsAgMonths(RY.months);
    if(A) [ty-1, ty].filter(y=>y>=2026 && today<=`${y+1}-01-31` && !cmGone('agyear', String(y))).forEach(y=>{ const end=`${y}-12-31`;
      const hit=M.map(n=>({n, due:opsAddMonths(end, -n)})).filter(a=>a.due<=today).sort((a,b)=>b.due.localeCompare(a.due))[0]; if(!hit) return;
      AG.listOf(A, y).forEach(r=>{ const nm=String(r.name||'').split('\n')[0].trim(); if(!nm) return;
        out.push({kind:'공통', owner:'', cm:'agyear', cmKeys:[`${y}|${r.id}|m${hit.n}`], made:hit.due, name:`${RY.title||'협업 여행사 점검'} 만료 ${hit.n}달 전 · ${nm}`, q:'협업 여행사 점검 '+nm+' '+(RY.title||''), href:`agency.html?open=${encodeURIComponent(r.id)}`,
          end, to:String(r.owner||'').trim(), tasks:[{title:RY.text||'', due:hit.due}]}); }); }); }
  // 사고 접수 (2026-12-01 · 운영팀 「사고현황도 모바일에서 로그인 없이」): 로그인 없이 접수돼(d.guest · 서버 accAdd) 담당자가 없는 사고 하나 = 공통 업무 하나 · 생성일 = 접수일 · 누르면 그 사고가 열림 (accident.html?open=)
  //  따로 저장하지 않고 사고 기록(통화 구분 「사고」)을 읽어 보임. 빠지는 때: 사고현황 접수에서 그 사고를 열어 저장(연 사람 · 고른 사람이 담당자) · 처리 완료 · 삭제 · 체크. 고객 이름 · 연락처는 넣지 않음 (장소 · 구분만)
  if(cmOn('acc')){ const RA2=cmRule('acc');
    (lastItems||[]).forEach(r=>{ if(r.deleted || r.callType!==OPS_TYPES.accident || String(r.owner||'').trim()) return;
      const j=opsParse(r), d=j && j.d; if(!d || !d.guest || String(d.owner||'').trim() || /완료|종결/.test(d.status||'')) return;
      const made=/^\d{4}-\d{2}-\d{2}$/.test(d.date||'') ? d.date : opsYmd(r.saved||today);
      out.push({kind:'공통', owner:'', cm:'acc', cmKeys:[r.id], made, at:String(r.saved||''), name:`${RA2.title||'사고 접수'} · ${d.place||'(장소 없음)'}`, q:[RA2.title, d.place, d.type, '사고 접수'].join(' '), href:'accident.html?open='+encodeURIComponent(r.id),
        tasks:[{title:`${d.type ? d.type+' · ' : ''}${RA2.text||'담당자를 정해 사고 처리'}`, due:made}]}); }); }
  // 고객 단체예약 신청 (2026-12-18 · apply.html · 서버 grpApplyAdd): 신청서(통화 구분 「단체신청」) 하나 = 고객 요청 사안 한 줄 · 생성일 = 신청한 날 · 누르면 서버가 같이 만든 단체 예약(예약상담 · history.gid)이 열림
  //  따로 저장하지 않고 신청서 · 그 예약을 읽어 보임. 빠지는 때: 그 예약 삭제 · 체크. 고객 연락처는 넣지 않음 (단체명 · 방문일 · 인원만)
  //  2026-12-18 저녁: 영업 담당이 정해져도 빠지지 않음(다른 고객 요청 사안과 같게 · 체크할 때까지) — 담당은 이 줄에서 고름 = 그 예약의 영업 담당(js/common/15-req-owner.js SY_REQ.via)
  //  → 2026-12-19 바꿈: 영업 담당이 정해지면 빠짐(그 뒤로는 「단체 고객 응대」 칸) · 담당이 없는 줄을 누르면 먼저 「영업 담당자를 누구로 할까요?」 창(js/portal/06-team-work.js gaAsk)
  //  2026-12-19 운영팀 「이게 왜 2개나 뜨는지」: 같은 예약에 신청서가 여럿(다시 냄 · 신청한 내용 수정하기)이어도 예약마다 한 줄 — 처음 낸 신청서의 날 · 마지막 신청서의 내용 · 열쇠(cmKeys) = 처음 신청서 id 하나(고쳐 내도 열쇠가 그대로 · 바뀐 점은 단체 화면 과업 「예약 신청서 변경 내용 검토하기」)
  if(cmOn('gapply')){ const RG=cmRule('gapply'), byG=new Map();
    (lastItems||[]).forEach(r=>{ if(r.deleted || r.callType!=='단체신청') return; const j=opsParse(r), gid=j && j.gid; if(!gid) return; (byG.get(gid) || byG.set(gid, []).get(gid)).push(r); });
    byG.forEach((rs, gid)=>{ rs.sort((a,b)=>String(a.saved||'').localeCompare(String(b.saved||'')));
      const r=rs[rs.length-1], r0=rs[0], j=opsParse(r), d=(j && j.d)||{};
      const g=(lastItems||[]).find(x=>x.id===gid); if(!g || g.deleted || SY.taskOwn(g)) return;   // 2026-12-19 운영팀 「담당자가 지정되면 고객 요청 사안에서는 빠지고 단체 고객 응대에서 관리」 — 영업 담당이 정해진 예약은 줄을 내지 않음 (12-18 저녁 「체크할 때까지 남음」을 바꿈)
      const made=opsYmd(r0.saved||today), when=[d.date ? opsDateLabel(d.date) : '방문일 미정', d.people ? d.people+'명' : '인원 미정'].join(' · ');
      out.push({kind:'공통', owner:'', cm:'gapply', cmKeys:[r0.id], made, at:String(r0.saved||''), name:`${RG.title||'단체예약 신청'} · ${d.org||g.org||'(단체명 없음)'}`, q:[RG.title, d.org, '단체예약 신청'].join(' '), href:'group.html?open='+encodeURIComponent(gid),
        tasks:[{title:`${when}${RG.text ? ' · '+RG.text : ''}`, due:made}]}); }); }
  // 분실물 신고 (2026-11-27): 새로 접수돼 아직 「찾는 중」인 신고 하나 = 공통 업무 하나 · 마감 = 접수일 · 누르면 그 신고가 열림 (lost.html?open=) · 분실물 찾기에서 「처리완료」로 바꾸면(또는 삭제하면) 빠짐.
  //  따로 저장하지 않고 분실물 기록(통화 구분 「분실물」)을 읽어 보임 → 같은 신고가 두 번 생기지 않고, 로그인 없이 접수한 신고도 그대로 나옴. 고객 이름 · 전화번호는 넣지 않음.
  //  LOST_TASK_FROM 보다 먼저 접수된 예전 신고는 올리지 않음 (이 기능을 넣은 날부터). 켜기 · 이름 · 할 일은 공통 업무 「관리」(js/commonmgr.js CM_SYS 의 lost)
  if(cmOn('lost')){ const RL=cmRule('lost');
    (lastItems||[]).forEach(r=>{ if(r.deleted || r.callType!==OPS_TYPES.lost) return;   // 2026-12-22 운영팀 「찾는 중이면 무조건」 — 이 기능 전(LOST_TASK_FROM) 접수한 신고도 찾는 중이면 올림
      const j=opsParse(r), d=j && j.d, end=false; if(!opsLostSearching(d, today)) return;   // 찾는 중만 — 접수일 + 1주일이 지나면(미반환 종료 · js/opslib.js opsLostSearching · 2026-12-22) · 반환 완료면 빠짐 — 분실물은 반환 · 폐기 · 처리완료면 고객 요청 사안에서도 빠짐(2026-12-18 운영팀 「분실물은 반환이 되어도 사라지게」 · 견적 · 취소 요청만 체크할 때까지 남음) (js/lost.js lostStatus 와 같은 기준)
      const due=/^\d{4}-\d{2}-\d{2}$/.test(d.date||'') ? d.date : opsYmd(r.saved||today);
      out.push({kind:'공통', owner:'', cm:'lost', cmKeys:[r.id], ...(end ? {ended:1} : {}), made:due, at:String(r.saved||''), name:`${RL.title||'분실물 신고'} · ${d.item||'(물품 없음)'}`, q:[RL.title, d.item, d.feature, d.place, '분실물 신고'].join(' '), href:'lost.html?open='+encodeURIComponent(r.id),
        tasks:[{title:`${d.place ? d.place+' · ' : ''}${RL.text||'찾아보고 신고자에게 안내'}`, due}]}); }); }
  // 예약 현황 직접 추가 (2026-11-28 · 운영팀 요청 「분실물 신고 접수처럼」): 예약 현황 공유에 직접 넣은 예약 한 건 = 공통 업무 하나 · 마감 = 넣은 날 · 누르면 그 목록이 열림 (group.html?book=)
  //  따로 저장하지 않고 직접 추가 줄(설정 줄 bookdb · mabangdb 의 rows)을 읽어 보임 — 넣은 일시(at)가 있는 줄만 (이 기능을 넣은 뒤에 추가한 것 · js/group/06-booking-status.js bookAddSave)
  //  빠지는 때: 「확인」을 누름(공통 업무 설정 줄 done.bookadd[넣은 일시] — 아래 cmKey) · 그 예약을 목록에서 뺌 · 예약 날짜가 지남. 켜기 · 이름 · 할 일은 공통 업무 「관리」(js/commonmgr.js CM_SYS 의 bookadd)
  if(cmOn('bookadd')){ const RB=cmRule('bookadd'), dn=(cmData().done||{}).bookadd||{}, CAT={mb:'몽몽마방', rent:'대관', docent:'도슨트', prog:'프로그램', coupon:'음료쿠폰'};
    const rowsOf = id => { const h=histOf(id); return h && Array.isArray(h.rows) ? h.rows : []; };
    [...rowsOf('mabangdb').map(x=>({at:x.at, c:'mb', d:x.d, tm:x.t, org:x.n, by:x.by})), ...rowsOf('bookdb').map(x=>({at:x.at, c:x.cat, d:x.d, tm:x.tm, org:x.org, by:x.by}))]
      .forEach(x=>{ if(!x.at || dn[x.at] || !CAT[x.c] || !x.d) return;   // 2026-11-28: 예약 날짜가 지나도 빠지지 않음 (없앨 때까지 계속)
        out.push({kind:'공통', owner:'', name:`${RB.title||'예약 현황 직접 추가'} · ${CAT[x.c]} · ${x.org||'(이름 없음)'}`, q:[RB.title, CAT[x.c], x.org, x.by, '예약 현황 직접 추가'].join(' '), href:'group.html?book='+x.c, cm:'bookadd', cmKeys:[x.at], made:opsYmd(x.at), at:String(x.at||''),
          tasks:[{title:`${opsDateLabel(x.d)}${x.tm?' '+x.tm:''} 예약${x.by?` · ${x.by} 추가`:''} · ${RB.text||'내용을 확인'}`, due:opsYmd(x.at)}]}); }); }
  // 예약 취소 요청 (2026-11-30 · 운영팀 요청 「담당자가 저장이 안 되거나 해지된 상태면 공통 업무에」): 처리 전인 요청 한 건 = 공통 업무 하나 · 생성일 = 보낸 날 · 누르면 그 요청이 열림 (cancel.html?open=)
  //  담당자가 정해진 요청은 그 사람의 개인 업무(통화 구분 「개인업무」 · d.cm.id 'cancel' · js/cancel.js syncTask)로 가므로 여기 안 나옴 — 담당 업무가 없거나 · 그 담당이 멤버에서 빠진 사람이면 여기에.
  //  빠지는 때: 취소 요청을 처리 완료(또는 삭제)했을 때만 (2026-12-29 · 체크 · 담당의 할일 끝냄으로는 빠지지 않음 — PW_REQ_KEEP · 체크 = 처리 완료로 바꾸는 창). CX_TASK_FROM 보다 먼저 보낸 예전 요청은 올리지 않음. 켜기 · 이름 · 할 일은 공통 업무 「관리」(js/commonmgr.js CM_SYS 의 cancel)
  if(cmOn('cancel') && typeof opsCxRows==='function'){ const RC=cmRule('cancel'), names=new Set(((typeof dashData!=='undefined' && dashData && dashData.names)||[]).map(s=>String(s).trim())), act = n => !!n && (!names.size || names.has(n));
    const owned=new Set(); (lastItems||[]).forEach(x=>{ if(x.deleted || x.callType!==OPS_TYPES.task) return; const j=opsParse(x), d=j && j.d; if(d && d.cm && d.cm.id==='cancel' && act(String(d.owner||x.owner||'').trim())) (d.cm.keys||[]).forEach(k=>owned.add(k)); });
    opsCxRows(lastItems).forEach(r=>{ if(!r || !r.id || String(r.at||'')<CX_TASK_FROM || r.done) return;   // 처리 완료한 요청은 고객 요청 사안에서도 빠짐(2026-12-19 운영팀 「예약 취소 요청은 처리 완료로 변경이 되면 자동으로 없어지도록」 · 자료는 그대로 — 예약 취소 요청 화면 「처리 완료」 목록 · 거기서 처리 전으로 되돌리면 다시 나옴)   // 담당이 정해진 요청도 올림(own · 고객 요청 사안에 담당과 함께 · 2026-12-18) — 공통 업무에는 안 나옴
      const made=opsYmd(r.at||today), who=String(r.owner||'').trim(), gone=SY.names(who).filter(n=>!act(n)), hasOwn=SY.names(who).some(act);   // 2026-12-23 「멤버 아님」은 멤버관리에 없는 이름만 (예전엔 담당 이름이 있으면 늘 붙음 — 담당이 있어도 이 칸에 남게 된 2026-12-18 뒤로 틀려 보였음)
      out.push({kind:'공통', owner:'', cm:'cancel', cmKeys:[r.id], ...(owned.has(r.id) ? {own:1} : {}), rowOwn:who, made, at:String(r.at||''), name:`${RC.title||'예약 취소 요청'} · ${r.name||r.no||'(이름 없음)'}`, q:[RC.title, r.name, r.no, r.phone, who, '예약 취소 요청'].join(' '), href:'cancel.html?open='+encodeURIComponent(r.id),
        tasks:[{title:[r.date ? opsDateLabel(r.date)+' 방문' : '', gone.length ? gone.join(', ')+' (멤버 아님)' : '', hasOwn ? '취소 처리' : (RC.text||'담당자를 정해 취소 처리')].filter(Boolean).join(' · '), due:made}]}); }); }
  // 다음 달 근무표 만들기 (2026-12-01 · 운영팀 요청 「매월 마지막 주 월요일」): 이번 달 마지막 월요일부터 · 다음 달 근무표(workYYYYMM)를 「확정」하면 빠짐 · 담당(rules 의 work.owner · 근무일정표 머리줄 「알림」)이 있으면 그 사람의 개인 업무(cmAuto) · 누르면 그 달 근무표(work.html?open=)
  //  팀마다 하나 (2026-12-04 운영팀 「담당자는 팀마다 달라야」): 이번 달 · 다음 달에 팀 근무표(work…t…)가 있는 팀마다 열쇠 「YYYY-MM|팀 id」 · 담당 = rules work.ownerBy[팀](없으면 예전 owner · js/work.js 알림 창) · 그 팀 다음 달 근무표를 확정하면 빠짐(opsCmEnded)
  //   팀 근무표가 하나도 없으면(예전) 전처럼 하나(열쇠 「YYYY-MM」 · 모두 확정되면 빠짐)
  //  (2026-12-11 없앰 — 운영팀 「근태 구분이 필요 없어졌어 · 해당 내용 삭제」: 이 공통 업무를 더는 만들지 않음 · 근무표 확정은 근무일정표에서 그대로)
  // 사번 입력 (2026-12-01 · 운영팀 요청 「운영 시스템에 없는 사람은 이름만 넣어 두고 사번을 넣으라는 공통 업무」): 임시 사번(NEW-…)인 멤버 한 사람 = 공통 업무 하나 · 멤버관리에서 사번을 넣으면 그 멤버가 바뀌어 빠짐 · 누르면 멤버관리(index.html#members)
  if(cmOn('newmem')){ const RN=cmRule('newmem');
    ((typeof dashData!=='undefined' && dashData && dashData.newmem)||[]).forEach(m=>{ const made=/^\d{4}-\d{2}-\d{2}/.test(m.added||'') ? String(m.added).slice(0,10) : today;
      out.push({kind:'공통', owner:'', cm:'newmem', cmKeys:[m.emp], made, at:String(m.added||''), name:`${RN.title||'사번 입력'} · ${m.name}`, q:[RN.title, m.name, '사번 입력 멤버'].join(' '), href:'index.html#members', tasks:[{title:RN.text||'멤버관리에서 사번을 넣기', due:made}]}); }); }
  // 새 사유원 기사 (2026-12-07 · 운영팀 「하루 1회 인터넷에 사유원을 검색해서 … 사람이 추가 / 삭제 결정」): 서버가 찾아 둔 후보 가운데 아직 정하지 않은 것이 있으면 공통 업무 하나 · 생성일 = 마지막으로 찾은 날 · 누르면 기자 리스트의 「새 사유원 기사」 창(press.html?news=1) · 모두 추가 · 아님으로 정하면 빠짐 · 기자 리스트를 볼 수 있는 팀에게만
  if(cmOn('pressnew') && !devOff('press.html') && SY_TEAM.ok('press.html')){ const RP=cmRule('pressnew'), P=(typeof dashData!=='undefined' && dashData && dashData.pressnew)||null;
    //  2026-12-19: 생성일 = 마지막으로 찾은 날(예전엔 날짜 검사 글이 틀려 늘 오늘이었음) · 열쇠는 그대로 오늘(체크 · 배정은 그날만 — 정하지 않은 기사가 남으면 다음 날 또)
    //   운영팀 「새 기사가 나오면 그 사람의 이전 과업에서 마감일을 기억하고 · 새 기사를 그 사람의 과업으로 · 기존 과업은 삭제 · 메모는 유지 · 담당자로 기억하지는 마」:
    //   가장 최근의 새 사유원 기사 과업(공통 업무 배정 · 저절로 배정)을 받은 사람이 지금 멤버이면 공통 업무에 띄우지 않음(own) —
    //    그 과업이 이번 기사(가장 늦게 찾은 날)보다 앞의 것이면 mv = 그 과업 → js/commonmgr.js pnCarry 가 그 사람에게 새 과업을 만들고 예전 것을 삭제
    //    이번 기사까지 받은 과업이면 아무것도 안 함 · 그 과업을 끝냈고 새 기사도 없으면 예전처럼 공통 업무(남은 기사 다시 알림)
    //   과업 받은 사람이 없거나 멤버에서 빠졌으면 예전처럼 공통 업무
    if(P && P.n>0){ const made=/^\d{4}-\d{2}-\d{2}$/.test(P.last) && P.last<=today ? P.last : today, mem=(typeof dashData!=='undefined' && dashData && dashData.names)||[];
      const last=(lastItems||[]).filter(x=>!x.deleted && x.callType===OPS_TYPES.task).map(x=>{ const j=opsParse(x), d=j && j.d; return d && d.cm && d.cm.id==='pressnew' ? {x, d} : null; }).filter(Boolean)
        .sort((p, q)=>String(p.x.saved||'').localeCompare(String(q.x.saved||''))).pop();
      const who=last ? SY.ownersOf(last.d, last.x).filter(n=>mem.includes(n)) : [], fin=!!(last && (last.d.done||{})[last.d.due||last.d.start||'']);
      const was=last ? String(last.d.cm.made || (last.d.cm.keys||[])[0] || '').slice(0,10) : '', fresh=!!last && was<made;
      const pn = who.length && (fresh || !fin) ? {own:1, ...(fresh ? {mv:{id:last.x.id, who, fin}} : {})} : {};
      out.push({kind:'공통', owner:'', cm:'pressnew', cmKeys:[today], ...pn, made, name:`${RP.title||'새 사유원 기사'} ${P.n}건`, q:[RP.title, '새 사유원 기사 판단전 홍보'].join(' '), href:'pressart.html?st=new', tasks:[{title:RP.text||'기사를 보고 등록 · 삭제 정하기', due:made}]}); } }
  // 기자 구분 검토 (2026-12-30 · 운영팀 「6개월에 한 번 · 공통 알림에 평가한 거 봐 달라 · 사유원 기사 과업이 배정됐더라도 무시하고 새롭게」): 전체 검토 결과에 정하지 않은 기자가 남아 있으면 공통 업무 하나 · 생성일 = 검토한 날 · 열쇠 = 검토한 때(새 검토면 다시 뜸) · 누르면 press.html?review=1 · 기자 리스트를 볼 수 있는 팀에게만
  if(cmOn('pressrev') && !devOff('press.html') && SY_TEAM.ok('press.html')){ const RR=cmRule('pressrev'), V=(typeof dashData!=='undefined' && dashData && dashData.pressrev)||null;
    if(V && V.n>0){ const made=SY.atYmd(V.at)||today;
      out.push({kind:'공통', owner:'', cm:'pressrev', cmKeys:[V.at||made], made, name:`${RR.title||'기자 구분 검토'} ${V.n}명`, q:[RR.title, '기자 구분 검토 홍보 기자'].join(' '), href:'press.html?review=1', tasks:[{title:RR.text||'검토 결과를 보고 바꾸기 · 그대로 정하기', due:made}]}); } }
  // 통화멘트 점검 (2026-12-03 · 운영팀 「시즌에 따라 바뀌어야 하는 멘트 · 유효기간이 되면 공통 업무에」): 유효기간(until)이 오늘이거나 지난 멘트 하나 = 공통 업무 하나 · 생성일 = 유효기간 · 누르면 그 멘트(ment.html?open=)
  //  따로 저장하지 않고 멘트 설정 줄(mentdb)을 읽어 보임 · 열쇠 「멘트 id|유효기간」 → 유효기간을 새로 넣거나 비우면(js/ment.js) · 멘트를 삭제하면 빠짐 · 체크 · 담당(cmAuto)은 다른 공통 업무와 같음
  if(cmOn('ment')){ const RM=cmRule('ment'), M=histOf('mentdb');
    ((M && Array.isArray(M.items)) ? M.items : []).forEach(m=>{ const u=String((m && m.until)||''); if(!m || !m.id || !/^\d{4}-\d{2}-\d{2}$/.test(u) || u>today) return;
      const t=String(m.title||'').replace(/^\s*\[?\s*사유원\s*\]\s*/,'').trim()||'멘트';
      out.push({kind:'공통', owner:'', cm:'ment', cmKeys:[m.id+'|'+u], made:u, name:`${RM.title||'통화멘트 점검'} · ${t}`, q:[RM.title, t, '통화멘트 점검 고객 응대 멘트 전화응대 멘트'].join(' '), href:'ment.html?open='+encodeURIComponent(m.id),
        tasks:[{title:RM.text||'', due:u}]}); }); }
  // 카페(식음) 메뉴 점검은 2026-12-12 에 없앰 (운영팀 「매달마다 올려달라는 알림은 필요 없어」)
  // 예약 현황 공유 · 네이버 → 사유원 전산 이관 (2026-12-04 · 운영팀 「8시30분까지 한 사람이 없으면 공통업무에 · 마감은 그날 오전 9시」): 오늘 공통 업무에 띄울 시각(rules 의 from · 처음 08:30)이 지났는데
  //  그 화면의 하루 작업 기록(dailystatus · dailynaver)에 아무도 없으면 하나 · 생성일 = 오늘 · 할 일 = 「오늘 08:30」(공통 업무 시각 · 2026-12-04 마감을 없앰) · 누르면 그 화면 · 하면(엑셀을 넣으면) 빠짐 · 담당이 없을 때만(2026-12-10 · 아래) (js/dailyguard.js · js/commonmgr.js CM_DAILY)
  if(window.syDaily && syDaily.state && lastItems) Object.entries(syDaily.JOBS).forEach(([task, J])=>{ if(!cmOn(J.cm)) return; const S=syDaily.state(lastItems, task); if(!S.show || S.day!==today) return;
    //  2026-12-10 운영팀 「담당자가 지정이 되면 개인 업무로」: 담당(멤버인 사람)이 있으면 공통 업무에 띄우지 않음 — 그날 담당의 개인 업무 「운영」 한 줄로만(js/dailyguard.js taskPlan · 시각이 지나면 누구의 브라우저든 만듦)
    { const mem=(typeof dashData!=='undefined' && dashData && dashData.names)||[], own=SY.names(S.rule.owner); if((mem.length ? own.filter(n=>mem.includes(n)) : own).length) return; }
    out.push({kind:'공통', owner:'', cm:J.cm, cmKeys:[today], made:today, name:S.rule.title, q:[S.rule.title, J.label, '아침 공통 업무'].join(' '), href:J.href, daily:SY.names(S.rule.owner),
      tasks:[{title:`오늘 ${S.rule.from}`, due:today}]}); });
  return [...out, ...cmRecs(today)]; }
function stockDue(today){   // 정기 재고조사 날(오늘이거나 지남)이면 그 날짜 · 아니면 '' — 공통 업무에 (2026-11-24)
  const it=(lastItems||[]).find(x=>x.id==='stockcfg' && !x.deleted); if(!it) return '';
  let d=null; try{ d=(JSON.parse(it.history||'{}')||{}).d; }catch(_){} const nx=d && d.next; return nx && nx<=today ? nx : '';
}
