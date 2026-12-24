//  안내서 「방문 정보 표」 이름 — 칸 이름 · 품목 이름 · 장소 이름 (고객 안내서 js/gdoc.js · 안내서 관리 js/group/23-doc-cfg.js 가 같이 씀 · 2026-12-24 운영팀 「예약 신청서 관리에 있는 명칭으로 · 명칭들이 어떻게 나갈지 새 설정」)
//   품목 이름 = 안내서 관리 › 방문 정보 표에서 고친 이름 → 예약 신청서 관리의 이름(「관람 + 」 뗌) → 예약 칸 이름 · 장소 = 고친 이름 → 처음 값(PL_DEF) → 그대로
//   설정 자료(서버 gdoccfg 의 info.names) = {row:{칸:이름}, off:{칸:1}, gate:입장문 글, it:{품목 열쇠:이름}, pl:{장소:이름}}
window.SY_GINFO = (()=>{
  const ROWS = [['org','단체명'],['date','방문 일시'],['people','확정 인원'],['gate','입장문'],['meal','식사 예약'],['prog','프로그램 신청'],['owner','사유원 담당자']];
  const ROWDEF = Object.fromEntries(ROWS), GATE = '방문 전날 전화로 안내';
  const PLACES = ['앵당삼거리','치허문','곡신문','사담','당두봉갈','차방'], PL_DEF = {'앵당삼거리':'소백세심대 앞 화장실'};
  //  예약 칸 → 신청서 줄 찾기 (식사는 품목 이름 · 그 밖은 신청서 열쇠)
  const ITEMS = [['sadam1','사담 런치 1부','meal',s=>/런치\s*1부/.test(s) && !/윈터/.test(s)],['sadam2','사담 런치 2부','meal',s=>/런치\s*2부/.test(s) && !/윈터/.test(s)],['sadamD','사담 디너','meal',s=>/사담\s*디너/.test(s) && !/윈터/.test(s)],
    ['mabang','몽몽마방','mb'],['gaga','음료쿠폰(가가빈빈)','coupon',s=>/가가빈빈/.test(s)]];
  const ns = s => String(s||'').replace(/\s+/g,''), strip = s => String(s||'').replace(/^관람\s*\+\s*/,'').trim();
  //  예약 신청서 관리의 이름 → {it:{열쇠:이름}, menu:{메뉴:이름}, base:{열쇠:처음 이름}, byName:{처음 이름:열쇠}}
  function apNames(cat){
    const out={it:{}, menu:{}, base:{}, byName:{}}; ITEMS.forEach(([k,n])=>{ out.base[k]=n; out.byName[ns(n)]=k; });
    [['donghaeng','동행 도슨트'],['chabang','차방 대관'],['dangdu','당두봉갈 대관'],['yoga','요가']].forEach(([k,n])=>{ out.base[k]=n; out.byName[ns(n)]=k; });
    if(!cat || !cat.base || typeof SY_APPLY==='undefined') return out;
    let L; try{ L=SY_APPLY.lines(cat, SY_APPLY.build(cat), {}); }catch(_){ return out; }
    ITEMS.forEach(([k,,g,hit])=>{ const arr=g==='mb' ? [] : (L[g]||[]); const r = g==='mb' ? (L.meal||[]).find(x=>x.type==='mb') : arr.find(x=>hit(String(x.src||'')+' '+(x.oname||x.name)));
      if(r){ out.it[k]=strip(r.name); if(r.menus) r.menus.forEach(m=>{ out.menu[ns(m.name)]=m.label||m.name; }); } });
    (L.prog||[]).forEach(r=>{ const k=String(r.key||'').replace(/^pg\|/,''); if(!k || k==='rent') return; const o=r.oname||r.name;
      if(!out.base[k]){ out.base[k]=o; out.byName[ns(o)]=k; } out.it[k]=strip(r.name); });
    return out;
  }
  //  이름 묻기 (cat = 품목 자료 · 없으면 신청서 이름 없이 · cfg = 설정의 names)
  function namer(cat, cfg){
    const A=apNames(cat), c=cfg||{}, N=c.it||{}, P={...PL_DEF, ...(c.pl||{})}, R=c.row||{}, F=c.off||{};
    const keyOf = (k, name) => k || A.byName[ns(name)] || '';
    return { item:(k, name)=>{ const kk=keyOf(k, name); return (kk && (N[kk] || A.it[kk])) || name || ''; },
      menu:m=>A.menu[ns(m)] || m, place:p=>P[p] || P[String(p||'').trim()] || p,
      row:k=>R[k] || ROWDEF[k], off:k=>!!F[k], gate:()=>c.gate || GATE };
  }
  //  설정 창의 품목 줄 [{k, base(예약 칸 이름), ap(신청서 이름)}]
  function itemRows(cat){ const A=apNames(cat); return Object.keys(A.base).map(k=>({k, base:A.base[k], ap:A.it[k]||''})); }
  return Object.freeze({ ROWS, ROWDEF, GATE, PLACES, PL_DEF, namer, itemRows, apNames });
})();
