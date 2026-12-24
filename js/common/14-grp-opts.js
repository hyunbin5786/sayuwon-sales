// ▣ js/common/14-grp-opts.js — 단체예약 고르기 목록 한 곳(SY_GOPT): 결제 방법 · 차종 · 프로그램 칸(묶음 · 이름 · 예약 상품명) · 품목 관리에서 새로 생긴 프로그램 — 단체 화면(js/group)과 고객 단체예약 신청(apply.html)이 같이 씀 (2026-12-18)
// ===== 단체예약 고르기 목록 (2026-12-18 운영팀 「고객 신청은 단체예약에 종속된 기능이니 단체예약과 항상 연동」) =====
//  여기를 고치면 단체 화면과 고객 신청 화면이 함께 바뀜. 서버(cloudflare/worker.js GA_PAYS · GA_VEH)도 고객 신청에서 받는 결제 · 차종을 같은 이름으로 확인 — 결제 · 차종을 더하면 그쪽도
//   고객 신청서에 보이는 결제 · 차량 선택지(이름 · 순서 · 숨김 · 안내 글 · 링크 · 직원이 더한 것)는 예약 신청서 관리에서 — js/common/20-form-fields.js SY_FORMF.ODEF · 서버 GA_OPTK (기본 선택지를 더하면 셋 다 · 2026-12-24)
//  PROGS = 단체 화면 FIELDS 의 프로그램 칸(js/group/01-fields.js 가 이것으로 만듦): {grp 묶음, key 칸 이름, label 화면 이름, col 예전 시트 열, src 품목 관리의 예약 상품명}
//  extraProgs(품목 자료) = 품목 관리에서 구분이 단체(개별) · 단체(시간) · 프로그램(입장 포함)인데 위 칸에 없는 품목 → [{grp, key:'px:이름', label, src}] (단체 화면 addCatalogProgs 가 칸으로 붙임)
const SY_GOPT = (function(){
  const PAYS = Object.freeze(['미정','결제링크','현장 결제','세금계산서','수기카드','기타']);   // 기타 = 단체 화면은 예약 메모에 결제 방법을 남김(고르면 팝업) · 고객 신청은 칸에 적음
  const VTYPES = Object.freeze(['버스','승용','혼합','미정']);
  const P = (grp, key, label, col, src) => Object.freeze({grp, key, label, col, src});
  const PROGS = Object.freeze([
    P('프로그램(개별)','yoga','요가','R','요가프로그램(단체)'),
    P('프로그램(개별)','gaga','음료쿠폰(가가빈빈)','S','음료쿠폰(가가빈빈)'),   // 음료쿠폰: 단체 화면은 품목 고르기에서 굿즈 묶음에 (COUPON_IN_GOODS)
    P('프로그램(개별)','sound','사운드워킹','','사운드워킹'),   // 시트 열 없음 → 비고 칸 '추가 프로그램'에
    P('프로그램(개별)','scent','사유의 향','','사유의 향'),
    P('프로그램(개별)','haeorum','새벽 해오름 산책','','사유원 새벽 해오름 산책(평일)'),   // 금 120,000 · 토/일(공휴일) 139,000(HAEORUM_WE), 관람료 포함(관람권 따로 없음) · 할인 없음
    P('프로그램(시간)','chabang','차방 대관','O','대관'),
    P('프로그램(시간)','dangdu','당두봉갈 대관','Q','대관'),
    P('프로그램(시간)','donghaeng','동행 도슨트','P','해설사도슨트(수정)'),
    P('프로그램(시간)','seminar','세미나 도슨트','','세미나'),
    P('프로그램(시간)','seminar2','세미나 도슨트(2)','','세미나'),   // 두 장소에서 함께 할 때 두 번째 세미나 도슨트 (견적서 · 전산은 세미나 한 품목으로 합침) · 고객 신청에는 보이지 않음
  ]);
  const HAEORUM_WE = '사유원 새벽 해오름 산책(주말)';
  // 칸으로 따로 두지 않는 단체 품목 (이것과 위 src 말고 새로 생긴 것만 프로그램 칸으로 붙임)
  const PROG_KNOWN = Object.freeze(['사유원 새벽 해오름 산책(주말)','대관','세미나','해설사도슨트(수정)','임원도슨트(수정)','사운드워킹','사유의 향','요가프로그램(단체)','음료쿠폰(가가빈빈)','음료쿠폰(몽몽차방)','사유의 밥상(단체)','당두봉갈 대관']);
  const GRP = { geach:'프로그램(개별)', gtime:'프로그램(시간)' };
  const nm = s => String(s||'').replace(/\s/g,'');
  function extraProgs(cat){
    const out=[]; if(!cat || !Array.isArray(cat.raw)) return out;
    const known=new Set([...PROG_KNOWN, ...PROGS.map(p=>p.src)].map(nm)), items=[];
    cat.raw.forEach(line=>{ const src=String(line).split('|')[0], e=(cat.edits||{})[src]||{}; if(e.hidden) return;
      const kind=(e.kind==='program' ? 'geach' : e.kind) || ((cat.gtime||[]).some(x=>nm(x)===nm(src)) ? 'gtime' : (cat.geach||[]).some(x=>nm(x)===nm(src)) ? 'geach' : ''); if(GRP[kind]) items.push([src,kind]); });
    (cat.added||[]).forEach(a=>{ const ak=a.kind==='program' ? 'geach' : a.kind; if(!a.hidden && GRP[ak]) items.push([a.src||a.name, ak]); });   // 프로그램(입장 포함) = 단체 화면에서는 단체(개별)처럼 (2026-12-17)
    const seen=new Set();
    items.forEach(([src,kind])=>{ const label=String(src).replace(/\((수정|변경|단체)\)/g,'').trim() || src, key='px:'+nm(label);
      if(known.has(nm(src)) || seen.has(key)) return; seen.add(key); out.push({grp:GRP[kind], key, label, src}); });
    return out;
  }
  return Object.freeze({ PAYS, VTYPES, PROGS, HAEORUM_WE, PROG_KNOWN, extraProgs });
})();
