// ▣ js/common/13-cat-kind.js — 품목관리 구분 읽기(SY_KIND): 엑셀의 상품 이름 → 품목관리 품목의 구분 (관람 · 관람+식사만 세는 화면이 같이 씀 · 2026-12-16)
// ===== 품목관리 구분 (2026-12-16 운영팀 「관람, 관람+식사 구분에 해당하는 것만 카운팅」 · 예약 현황 공유 status.html · 다음날 준비 prep.html) =====
//  품목 목록 = 단체 화면(js/group/10-price.js)과 같은 자료: DB 품목 자료의 base(없으면 견적서 코드 document/js/document.js 의 CATALOG_RAW) + 품목관리에서 고친 것(edits · added)
//  구분을 정하는 법 = 품목관리(document/js/document.js 의 classify)와 같음 — 고친 구분이 먼저 · 없으면 이름으로. 숨긴 품목도 품목관리에 있는 것으로(구분 그대로)
//  이름은 빈칸을 빼고 견줌(단체 화면 normSrc 와 같음). 쓰는 법: await SY_KIND.load() → SY_KIND.of(상품 이름) = 'view' · 'package' · 'goods' … · 품목관리에 없으면 undefined
//   SY_KIND.counts(이름) = 관람 · 관람+식사이면 true · SY_KIND.ready() = 목록을 읽었는지(못 읽었으면 화면이 예전 규칙으로)
//  load() 는 부를 때마다 새로 읽음 → 품목관리를 고치면 다음에 엑셀을 넣을 때 반영. 서버를 못 읽으면 단체 화면이 받아 둔 것(sayuwon_quote_cat)의 고친 것
const SY_KIND = (function(){
  const QUOTE_DATA = (/\/document\//.test(location.pathname) ? '' : 'document/') + 'js/document.js';
  const KINDS={view:1, package:1, food:1, gtime:1, geach:1, goods:1, mabang:1, coupon:1}, COUNT={view:1, package:1};
  const ns = s => String(s||'').replace(/\s/g,'');
  let map=null, busy=null;
  function build(raw, L, edits, added){
    const has=(a,s)=>(a||[]).some(x=>ns(x)===ns(s));
    const cls = src => /\(관람,/.test(src) ? 'package' : (/관람/.test(src) && !/관람권|관람식사권/.test(src)) ? 'view' : has(L.mabang,src) ? 'mabang' : has(L.gtime,src) ? 'gtime' : has(L.geach,src) ? 'geach' : has(L.goods,src) ? 'goods' : 'food';
    const out={}, put=(n,k)=>{ if(n && !(ns(n) in out)) out[ns(n)]=k; };
    raw.forEach(line=>{ const src=String(line).split('|')[0].trim(); if(!src) return; const e=(edits||{})[src]||{}, src2=String(e.src||'').trim()||src, k=KINDS[e.kind] ? e.kind : cls(src2);
      put(src2, k); put(src, k); });
    (added||[]).forEach(a=>{ const n=String(a.src||a.name||'').trim(); put(n, KINDS[a.kind] ? a.kind : cls(n)); });
    return out;
  }
  async function read(){
    try{ const [html, shared]=await Promise.all([fetch(QUOTE_DATA+'?t='+Date.now()).then(r=>r.ok?r.text():'').catch(()=>''), SY.quote.get().catch(()=>null)]);
      const B=shared && shared.data && shared.data.base; let raw, L;
      if(B && Array.isArray(B.raw) && B.raw.length){ raw=B.raw; L=B; }   // 기본 품목: DB 가 먼저 (2026-12-15)
      else { const m=html.match(/var CATALOG_RAW = \[([\s\S]*?)\];/); if(!m) return map;
        raw=[...m[1].matchAll(/"([^"]+)"/g)].map(x=>x[1]);
        const list = name => { const mm=html.match(new RegExp('\\[([^\\]]*)\\]\\.forEach\\(function\\(n\\)\\{\\s*' + name + '\\[n\\]')); return mm ? [...mm[1].matchAll(/"([^"]+)"/g)].map(x=>x[1]) : []; };
        L={goods:list('GOODS'), gtime:list('GROUP_TIME'), geach:list('GROUP_EACH'), mabang:list('MABANG')}; }
      const old=SY.readJSON('sayuwon_quote_cat', null)||{}, d=(shared && shared.data) || {edits:old.edits, added:old.added};
      map=build(raw, L, d.edits||{}, d.added||[]);
    }catch(_){}
    return map;
  }
  const load = () => busy || (busy = read().finally(()=>{ busy=null; }));   // 같은 때 여러 번 불러도 한 번만 읽음
  const of = p => map ? map[ns(p)] : undefined;
  const counts = p => !!COUNT[of(p)];
  const ready = () => !!map;
  return Object.freeze({ load, of, counts, ready });
})();
