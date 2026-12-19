// ▣ document/js/reqitems.js — 견적서 · 거래명세서 요청서(request.html) 「체험비로 바꿔 발급」 품목 목록 한 곳(SY_REQX): 고객 요청서 · 견적서 화면 「요청서 관리」가 같이 씀 (2026-12-19)
//  목록 = 품목 관리의 품목 가운데 구분이 단체(시간) · 단체(개별) · 프로그램(입장 포함 → 단체(개별)처럼) · 굿즈 · 음료쿠폰(→ 굿즈처럼) — 기본 품목(base.raw) + 품목 관리에서 바꾼 것(edits) + 추가한 것(added)
//   빠지는 것: 품목 관리에서 숨긴(삭제한) 품목 · 예전 품목(base.raw 의 넷째 칸 old — 품목 관리 목록에도 안 보임)
//  요청서 관리 설정 = 그 품목의 품목 관리 자료에 칸 둘 (서버 동작은 품목 관리와 같은 op set · setAdded — 서버 코드는 그대로):
//   rqoff = true 면 요청서에 안 보임 · rqnm = 고객에게 보일 이름(비우면 품목 관리 이름) — 직원에게 가는 요청 글에는 늘 품목 관리 이름
var SY_REQX = (function(){
  var KIND = { gtime: "단체 프로그램 (시간 단위)", geach: "단체 프로그램 (1인 단위)", goods: "굿즈" };
  var ns = function(s){ return String(s || "").replace(/\s/g, ""); };
  var kindOf = function(k){ return k === "coupon" ? "goods" : k === "program" ? "geach" : k; };
  //  build(품목 자료 data) → [{id:'c:기본 상품명' | 'u:uid', kind, name(품목 관리 이름), cname(고객에게 보일 이름), price, off}]
  function build(d){
    d = d || {}; var B = d.base; if(!B || !Array.isArray(B.raw) || !B.raw.length) return null;
    var sets = { gtime: (B.gtime || []).map(ns), geach: (B.geach || []).map(ns), goods: (B.goods || []).map(ns) };
    var edits = d.edits || {}, out = [], seen = {};
    B.raw.forEach(function(line){
      var c = String(line).split("|"), src = c[0]; if(seen[ns(src)]) return; seen[ns(src)] = 1;
      var e = edits[src] || {}; if(e.hidden || c[3] === "old") return;
      var kind = kindOf(e.kind) || Object.keys(sets).filter(function(k){ return sets[k].indexOf(ns(src)) >= 0; })[0] || ""; if(!KIND[kind]) return;
      out.push(row("c:" + src, kind, String(e.name || src).replace(/\(수정\)$/, "").trim(), e.price != null ? Number(e.price) : (c[1] ? Number(c[1]) : null), e));
    });
    (d.added || []).forEach(function(a){ var k = kindOf(a.kind); if(a.hidden || !KIND[k]) return;
      out.push(row("u:" + a.uid, k, String(a.name || a.src || "").trim(), a.price != null ? Number(a.price) : null, a)); });
    return out.filter(function(x){ return x.name; });
  }
  function row(id, kind, name, price, e){
    var nm = String(e.rqnm || "").trim();
    return { id: id, kind: kind, name: name, cname: nm || name, nm: nm, price: price, off: !!e.rqoff };
  }
  return Object.freeze({ KIND: KIND, build: build });
})();
