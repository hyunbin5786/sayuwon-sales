// ▣ js/common/25-special-disc.js — 단체 특별 할인의 처음 목록 · 적용 범위 이름 · 지금 목록 읽기 (SY_SPD · 단체 화면과 고객 응대 매뉴얼이 같이 씀 · 2026-12-29)
//  처음 목록(BASE)은 예전 js/group/10-price.js 의 SPECIAL 그대로 — 단체 화면이 이 목록을 복사해 씀 · 직원이 「특별 할인 설정」에서 고친 목록은 공유 기록 id spdisc(통화 구분 「특별할인설정」)의 수정 기록 칸 {list:[{k,name,short,rate,proof,on,off,olds}]}
//  ※ 같은 처음 목록이 서버(cloudflare/worker.js)와 고객 신청서(js/apply.js SCOPE · SP_NOTE)에도 따로 있다 — 할인을 더하거나 바꾸면 거기도 본다
window.SY_SPD = (function(){
  const BASE = [
    {k:'dKansong', name:'간송미술관 제휴', short:'간송', rate:.15, proof:'간송미술관 방문 티켓 (방문일 기준 6개월 이내 것)', on:'view'},
    {k:'dMerit',   name:'국가유공자',       short:'국가유공자', rate:.30, proof:'국가유공자 증서', on:'sadam'},
    {k:'dGunwi',   name:'군위 주민',        short:'군위 주민', rate:.50, proof:'주민등록증 또는 등본 (거주지 확인)', on:'view'},
    {k:'dClergy',  name:'대구대교구 신부·수녀·신학생', short:'대구대교구', rate:1, proof:'소속 증명서 또는 신분증', on:'view'},
    {k:'dStaff',   name:'직원',             short:'직원', rate:.30, proof:'사원증 (직원 확인)', on:'all'},   // 2026-11-17 직원 할인 30%
    {k:'dGuide',   name:'가이드(무료)',     short:'가이드(무료)', rate:1, proof:'', on:'view'},   // 2026-11-20 여행사 가이드 무료 (전산: * 가이드(무료) 성인 1명 100%) · 증빙 없음
  ];
  const ON = [['view','관람료만'],['sadam','관람료 + 사담'],['all','모든 품목']];
  // 기록들(items)에서 지금 목록 — 단체 화면 spdList 와 같은 셈(공유 목록 + 그 목록에 없는 처음 것) · off 도 함께 돌려줌(가리는 것은 부르는 쪽)
  function list(items){ const r=(items||[]).find(x=>x && x.id==='spdisc' && !x.deleted); let j={}; try{ j=JSON.parse((r && r.history)||'{}')||{}; }catch(_){ j={}; }
    return Array.isArray(j.list) && j.list.length ? j.list.concat(BASE.filter(b=>!j.list.some(x=>x && x.k===b.k))) : BASE.map(s=>({...s})); }
  return Object.freeze({BASE:Object.freeze(BASE.map(s=>Object.freeze({...s}))), ON:Object.freeze(ON.map(x=>Object.freeze([...x]))), list});
})();
