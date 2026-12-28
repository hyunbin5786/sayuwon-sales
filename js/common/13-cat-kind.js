// ▣ js/common/13-cat-kind.js — 품목관리 구분 읽기(SY_KIND): 엑셀의 상품 이름 → 품목관리 품목의 구분 (관람 · 관람+식사만 세는 화면이 같이 씀 · 2026-12-16)
// ===== 품목관리 구분 (2026-12-16 운영팀 「관람, 관람+식사 구분에 해당하는 것만 카운팅」 · 예약 현황 공유 status.html · 다음날 준비 prep.html) =====
//  품목 목록 = 단체 화면(js/group/10-price.js)과 같은 자료: DB 품목 자료의 base(2026-12-15 부터 DB 에만) + 품목관리에서 고친 것(edits · added)
//  구분을 정하는 법 = 품목관리(document/js/document.js 의 classify)와 같음 — 고친 구분이 먼저 · 없으면 이름으로. 숨긴 품목도 품목관리에 있는 것으로(구분 그대로)
//  이름은 빈칸을 빼고 견줌(단체 화면 normSrc 와 같음). 쓰는 법: await SY_KIND.load() → SY_KIND.of(상품 이름) = 'view' · 'package' · 'goods' … · 품목관리에 없으면 undefined
//   SY_KIND.list() = 품목관리 품목 [{n:이름, k:구분, a:1(새로 추가한 품목만)}] (2026-12-19 · a 는 2026-12-29) · SY_KIND.counts(이름) = 관람 · 관람+식사 · 관람+프로그램이면 true · SY_KIND.ready() = 목록을 읽었는지(못 읽었으면 화면이 예전 규칙으로)
//   SY_KIND.price(이름) = 품목관리 가격 {a: 성인, s: 학생(없으면 null)} · 없으면 null (2026-12-25 · 관람 + 패키지 함께인 예약의 금액 셈 VisitXL.meal) — 고친 가격(edits.price · sprice) 먼저 · 「(학생)」 품목은 그 성인 품목의 학생 가격
//  load() 는 부를 때마다 새로 읽음 → 품목관리를 고치면 다음에 엑셀을 넣을 때 반영. 서버를 못 읽으면 단체 화면이 받아 둔 것(sayuwon_quote_cat)의 고친 것
const SY_KIND = (function(){
  const KINDS={view:1, package:1, food:1, gtime:1, geach:1, goods:1, mabang:1, coupon:1, vprog:1}, COUNT={view:1, package:1, vprog:1};   // 「프로그램(입장 포함)」(program) 은 2026-12-25 없앰 — 예전에 고른 품목은 단체(개별)(geach · 세지 않음)   // vprog = 「관람+프로그램」(2026-12-18 · 관람+식사처럼 셈)   // program = 「프로그램(입장 포함)」(2026-12-17 운영팀 · 법진스님 스페셜 차회처럼 입장이 들어 있는 프로그램 · 이름으로 저절로 정해지지 않고 품목관리에서 고름)
  const ns = s => String(s||'').replace(/\s/g,'');
  let map=null, names=[], busy=null, prices={};   // names = 품목관리 품목 [{n:원래 이름, k:구분}] (2026-12-19 · 올데이 패키지 상품 찾기 VisitXL.adTarget)
  function build(raw, L, edits, added){
    const has=(a,s)=>(a||[]).some(x=>ns(x)===ns(s));
    const cls = src => /\(관람,/.test(src) ? 'package' : (/관람/.test(src) && !/관람권|관람식사권/.test(src)) ? 'view' : has(L.mabang,src) ? 'mabang' : has(L.gtime,src) ? 'gtime' : has(L.geach,src) ? 'geach' : has(L.goods,src) ? 'goods' : 'food';
    const out={}, put=(n,k,ad)=>{ if(n && !(ns(n) in out)){ out[ns(n)]=k; names.push(ad ? {n, k, a:1} : {n, k}); } };   // a:1 = 품목관리에서 「＋ 품목 추가」 로 새로 넣은 품목(added · 넣은 순서 그대로 base 뒤 · 2026-12-29 예약 현황 공유 새 구분은 맨 끝)
    const num=v=>v==null || v==='' || !Number.isFinite(+v) ? null : +v, pr={}, putP=(n,a,st)=>{ if(n && !(ns(n) in pr) && (a!=null || st!=null)) pr[ns(n)]={a, s:st}; };   // build 는 read 에서만 부름 — 부를 때 names 를 비움
    raw.forEach(line=>{ const src=String(line).split('|')[0].trim(); if(!src) return; const e=(edits||{})[src]||{}, src2=String(e.src||'').trim()||src, ek=e.kind==='program' ? 'geach' : e.kind, k=KINDS[ek] ? ek : cls(src2);
      put(src2, k); put(src, k); const pa=num(e.price)??num(String(line).split('|')[1]), ps=num(e.sprice); putP(src2, pa, ps); putP(src, pa, ps); });
    (added||[]).forEach(a=>{ const n=String(a.src||a.name||'').trim(); const ak=a.kind==='program' ? 'geach' : a.kind; put(n, KINDS[ak] ? ak : cls(n), 1); putP(n, num(a.price), num(a.sprice)); });
    Object.keys(pr).forEach(k=>{ if(k.indexOf('(학생)')<0) return; const b=pr[k.replace('(학생)','')]; if(b && b.s==null) b.s=pr[k].a; });   // 「…관람(학생)(…)」 = 그 성인 품목의 학생 가격
    prices=pr;
    return out;
  }
  async function read(){
    try{ const shared=await SY.quote.get().catch(()=>null);
      const B=shared && shared.data && shared.data.base; if(!B || !Array.isArray(B.raw) || !B.raw.length) return map;   // 기본 품목은 DB 에만 (2026-12-15) · 못 받으면 예전 map 그대로(처음이면 ready() 가 false → 화면이 예전 규칙으로)
      const raw=B.raw, L=B;
      const old=SY.readJSON('sayuwon_quote_cat', null)||{}, d=(shared && shared.data) || {edits:old.edits, added:old.added};
      names=[]; map=build(raw, L, d.edits||{}, d.added||[]);
    }catch(_){}
    return map;
  }
  const load = () => busy || (busy = read().finally(()=>{ busy=null; }));   // 같은 때 여러 번 불러도 한 번만 읽음
  const of = p => map ? map[ns(p)] : undefined;
  const counts = p => !!COUNT[of(p)];
  const ready = () => !!map;
  const price = p => prices[ns(p)] || null;
  const list = () => names.slice();   // 품목관리 품목 [{n, k}] (2026-12-19)
  return Object.freeze({ load, of, counts, ready, list, price });
})();
