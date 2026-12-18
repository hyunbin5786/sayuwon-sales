// ▣ js/agency/01-base.js — 협업 여행사 할인 현황(agency.html)의 바탕: 맨 위 설명(저장 모양) · 구분 · 표 칸(COLS) · 연도 · 주소로 열기
// ===== 예약보조 › 고객 응대 보조 › 협업 여행사 할인 현황 (agency.html · 2026-11-24) =====
// ① 표 = 구분 · 여행사 · 소재지 · 할인율 · 비고 · 찾는 이름(다른 이름 · 쉼표) — 칸을 눌러 바로 고치기 · ＋ 추가 · × 삭제 (js/stable.js)
// ② 집계기록 = 기간(분기 · 반기)마다 방문기록 엑셀을 넣으면 줄마다 여행사 이름을 찾아 여행사별 예약 건수 · 방문 명수 · 인원 비중 · 매출액 · 매출 비중
//    비중 = 여행사끼리 나눈 몫 (합계가 꼭 100.0% · 남는 자리는 큰 나머지부터) — 어느 여행사가 모객을 더 잘하는지 비교
//    엑셀 칸은 자동으로 고르고(여행사를 찾을 칸: 성명 · 예약자 · 단체 · 업체 · 비고 등 / 인원: 어른 + 학생 또는 인원 / 매출: 결제금액 · 금액 등) 미리 보기에서 바꿀 수 있음
//    한 칸에 여러 줄(상품마다)이 있으면: 인원은 가장 큰 줄(같은 사람이 여러 상품) · 금액은 모두 더함
//    끝난 기간의 기록이 없으면 첫 화면 공통 업무에 「협업 여행사 집계기록 넣기」 (opslib.js opsAggDue)
// 저장: 공유 기록 한 줄 id agencydb · 통화 구분 「협업여행사」 {rows, cycle, ppl, records:[{id, label, from, to, file, at, by, tot:{rows, n, amt}, items:[{name, cat, rows, n, amt, pn, pa}], miss, all:{rows, n, amt}, months:[{ym, rows, n, amt}], ppl}], log}
// 2026-11-30: 구분 = 「신규선정」 · 「선정유지」 고르기(예전 글자는 catOf 로 읽음 · 구분별 묶음) · 두 열(왼쪽 표 · 오른쪽 집계 기록 · css/stable.css .ag-main) ·
//    통계 더함 — 건당 인원 · 1인당 매출 · 실적 없는 여행사(items 에 0 인 줄) · 구분별 · 엑셀 전체 가운데 비중(all) · 달별(months · 방문일 칸) · 기간별(기록이 둘부터) · 못 찾은 줄 목록(미리 보기에서만 · 저장 안 함)
//    2026-11-30 저녁: 기간 단위(분기 · 반기)는 보이는 방식일 뿐 — 기록에 items[].m[달].rows 와 달별 전체 방문 allm 을 더 저장해 달로 풀고 지금 주기로 다시 묶음 (poolOf)
//    엑셀 파일과 고객별 줄은 저장하지 않는다 — 여행사별로 합친 숫자만. 여러 줄인 인원을 세는 법(가장 큰 줄만 / 모두 더함)은 ppl 에 기억
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc;
  const GUEST = !SY.user();   // 로그인 없이 = 보기만 (2026-12-01 · 명단은 js/stable.js 가 서버 shareGet 으로 받음 — 집계(인원 · 매출) · 담당자 · 수정 창 · 명단 만들기 · 만료 알림 · ＋ 추가 없음 · 숨김은 css/stable.css html.guest)
  const user = SY.user() || {}; $('#me').innerHTML = user.name ? `👤 <b>${esc(user.name)}</b>` : '';
  const toast = (m, ms=2800) => SY.toast(m, ms), ask = SY.ask, won = SY.won;   // 알림 · 확인 창 #askModal · 금액 글자 = 공통 (js/common.js)
  const {CATS, SEED, catOf, ns, line1, shares, sum3} = AG;   // 처음 내용 · 구분 읽기 · 여행사 찾기 · 비중은 js/agencyagg.js (예약 현황 공유의 당일 누적과 같이 씀)
  const catRank = r => { const i=CATS.indexOf(catOf(r.cat)); return i<0 ? CATS.length : i; };
  const catTag = c => c ? `<span class="tag ag-c${CATS.indexOf(c)}">${esc(c)}</span>` : '';
  const COLS = [{k:'cat',l:'구분',cls:'nw',pick:CATS,norm:catOf},{k:'name',l:'여행사',cls:'nm'},{k:'area',l:'소재지',cls:'nw'},{k:'rate',l:'할인율',cls:'wide'},{k:'note',l:'비고'}];   // 찾는 이름은 표에서 뺌 (2026-12-01 운영팀 · 수정 창에는 그대로) · 그 자리에 담당자 (extraCell)
  // 고른 해 (2026-12-01 운영팀 「협업 여행사는 매년 리스트가 변경 · 선정 유지 · 신규 선정」): 화면 위 연도 하나로 왼쪽 명단 · 오른쪽 집계가 모두 그 해 것
  //  명단 = js/agencyagg.js 의 yrs (AG.listOf) · EY = 고치는 명단의 해 (그 해 명단이 아직 없으면 그 앞의 가장 늦은 해)
  let Y=+opsToday().slice(0,4);
  const EY = () => String(AG.yearFor(T.data(), Y)), lastYear = () => { const L=AG.listYears(T.data()); return L.length ? L[L.length-1] : AG.BASE_YEAR; };
  const T = syTable({ id:AG.ID, type:AG.TYPE, cols:COLS, seed:SEED, nameKey:'name', toast, ask, readonly:true, view:rows=>AG.listOf({rows}, Y),
    sort:(a,b)=>catRank(a)-catRank(b), group:r=>catOf(r.cat) || String(r.cat||'').trim().replace(/\s+/g,' ') || '구분 없음',
    ...(GUEST ? {} : {extraHead:'<th class="c-owner">담당자</th>', extraCell:r=>`<td class="c-owner">${SY.whoBtn({sel:SY.names(r.owner), names:members, def:'없음', team:1, attrs:`data-agown="${esc(r.id)}"`})}</td>`}),
    el:{table:'#tbl', q:'#q', st:'#st', sum:'#sum', log:'#log'}, onData:d=>{ paintRecords(d); if(!GUEST) openFromUrl(); } });
  // 담당자 (2026-12-01 운영팀 「찾는 이름 열 대신 담당자 드롭다운 · 담당자가 없으면 공통과업 · 공통과업에서 담당자가 지정되면 이 사이트에도 반영」):
  //  줄의 owner = 멤버 이름(여러 명이면 「A, B」 · 해마다 같이 씀) — 표에서 바로 고름 · 매년 12/1 「협업 여행사 점검」이 여행사마다 생겨 담당자가 있으면 그 사람의 개인 업무,
  //  없으면 공통 업무 → 공통 업무에서 배정하면 그 사람이 여기 담당자로 적힘 (js/portal.js commonExtra · js/commonmgr.js cmAgOwner)
  let members=[]; if(!GUEST) SY.call({action:'members'}).then(j=>{ members=(j.members||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean).sort((a,b)=>a.localeCompare(b,'ko')); T.render(); }).catch(()=>{});
  document.addEventListener('sy-who', e=>{ const id=e.detail.ds.agown; if(id==null) return; const to=SY.names(e.detail.list).join(', '), r=T.data().rows.find(x=>x.id===id); if(!r || String(r.owner||'').trim()===to) return;
    T.change(d=>{ const x=d.rows.find(y=>y.id===id); if(!x){ toast('그사이 다른 분이 이 줄을 지웠습니다.'); return null; } x.owner=to; return d; }, `담당자: ${line1(r.name)} → ${to||'없음'}`); });
  // 첫 화면 과업에서 오면(agency.html?open=여행사 id) 그 여행사를 연다 — 처음 한 번만
  let opened=false; function openFromUrl(){ if(opened) return; opened=true; const id=new URLSearchParams(location.search).get('open'); if(!id) return;
    const r=AG.listOf(T.data(), Y).find(x=>x.id===id) || (()=>{ const x=T.data().rows.find(y=>y.id===id); if(!x) return null; const ys=Object.keys(AG.yearsOf(x)).map(Number).sort((a,b)=>b-a); if(ys.length){ Y=ys[0]; T.render(); paintRecords(T.data()); } return AG.listOf(T.data(), Y).find(y=>y.id===id); })();
    if(r){ openWin(r); const tr=document.querySelector(`#tbl tr[data-sid="${CSS.escape(id)}"]`); if(tr) tr.scrollIntoView({block:'center'}); } }

