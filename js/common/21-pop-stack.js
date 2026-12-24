// ▣ js/common/21-pop-stack.js — 팝업(창)은 나중에 뜬 것이 늘 앞 (2026-12-24 운영팀 「단체예약 목록에서 줄을 누르면 저장 안 한 내용 창이 목록 뒤에 떠서 안 보여 · 나중에 뜰수록 더 앞의 레이어에」 · 헌법 서른둘)
//  하는 일: 창 바깥 가림(아래 POP 목록)이 새로 보이게 되는 순간(그리기 전 · 같은 순간), 지금 열려 있는 다른 가림 가운데 가장 큰 z-index 보다 작거나 같으면
//   그 가림에 z-index = 가장 큰 값 + 1 을 줌 → 나중에 뜬 창이 늘 앞 · 이미 더 큰 값이면 그대로(화면 CSS 의 값이 먼저) · 닫히면 준 값을 거둠(다음에 열 때 다시 셈)
//   같은 순간에 여럿이 함께 뜨면 CSS 값 → HTML 순서대로 쌓음 · 처음 열릴 때 이미 떠 있던 것은 건드리지 않음
//  만드는 법: 할 일 없음 — 가림(.modal · .pmodal …)을 hidden · class · style 어느 것으로 열든 · body 에 새로 붙이든 저절로
//   화면 CSS 에 「이 창은 저 창보다 위」 를 위한 z-index 를 새로 적지 않는다 · 새 가림 이름을 만들면 아래 POP 에 더한다(css/menu.css 「팝업은 화면 가운데」 목록과 같게)
//  대상이 아닌 것: 말풍선(.sy-tip) · 담당 고르기 펼침(.whopop) · 달력 펼침(.calmodal) · 알림 줄(.sy-popbar) · ☰ 메뉴 · 매뉴얼 옆 창 — 이것들은 늘 창보다 위(z-index 가 훨씬 큼)
var SY_POPSTACK = (function(){
  const D=document;
  const POP='.modal,.pmodal,.mn-modal,.cm-modal,.wx-pop,.att-modal,.ap-modal,.gd-modal,.catadd,.dg-wrap,.mypop,.sy-set';
  const OPEN=new Set();     // 지금 보이는 가림
  const MINE=new WeakSet(); // 이 모듈이 z-index 를 준 가림
  const shown = el => !!(el.isConnected && (el.checkVisibility ? el.checkVisibility() : el.getClientRects().length));
  const zOf = el => { const z=parseInt(getComputedStyle(el).zIndex, 10); return isNaN(z) ? 0 : z; };
  const baseZ = el => { if(MINE.has(el)){ el.style.removeProperty('z-index'); MINE.delete(el); } return zOf(el); };
  let ready=false;
  function scan(){
    const all=[...D.querySelectorAll(POP)].filter(el=>!el.parentElement || !el.parentElement.closest(POP));   // 가림 안의 가림(창 안 상자)은 빼고 바깥 것만
    const now=all.filter(shown), fresh=now.filter(el=>!OPEN.has(el));
    [...OPEN].forEach(el=>{ if(!now.includes(el)){ OPEN.delete(el); if(MINE.has(el)){ el.style.removeProperty('z-index'); MINE.delete(el); } } });
    if(!fresh.length) return;
    if(!ready){ fresh.forEach(el=>OPEN.add(el)); return; }
    const order=fresh.map((el, i)=>({el, i, z:baseZ(el)})).sort((a, b)=>a.z-b.z || a.i-b.i);
    order.forEach(({el, z})=>{
      let top=-Infinity; OPEN.forEach(o=>{ top=Math.max(top, zOf(o)); });
      if(top>=z){ el.style.setProperty('z-index', String(top+1)); MINE.add(el); }
      OPEN.add(el);
    });
  }
  let q=0; const kick=()=>{ if(q) return; q=1; queueMicrotask(()=>{ q=0; scan(); }); };
  const MO=new MutationObserver(recs=>{ for(const r of recs){ if(r.type==='childList' ? (r.target===D.body || [...r.addedNodes].some(n=>n.nodeType===1 && n.matches(POP))) : r.target.nodeType===1 && (r.target.matches(POP) || r.attributeName==='hidden')){ kick(); return; } } });
  const start=()=>{ MO.observe(D.documentElement, {attributes:true, attributeFilter:['hidden','class','style','open'], childList:true, subtree:true}); scan(); ready=true; };
  if(D.readyState==='loading') D.addEventListener('DOMContentLoaded', start); else start();
  return Object.freeze({ scan, POP });
})();
