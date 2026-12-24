// ▣ js/common/24-esc-top.js — Esc 는 맨 앞 창 하나만 닫는다 (2026-12-24 리팩토링 · 점검 보고서 5 · 운영팀 「6번까지 다」)
//  하는 일: 창(가림 — SY_POPSTACK.POP 목록)이 떠 있을 때 Esc 를 누르면, 맨 앞 창(z-index 가 가장 큰 것 · 같으면 HTML 에서 뒤의 것 · 창 안에 또 뜬 창이 있으면 그 안쪽)의
//   오른쪽 위 × (.win-x) 를 대신 누름 → 그 창의 닫기(「저장하지 않은 내용」 확인 포함)가 × 를 누를 때와 똑같이 돌고,
//   같은 Esc 가 뒤의 창 · 화면의 다른 Esc 코드에는 가지 않음 (예전: 화면마다 Esc 를 따로 받아 창 두 개가 한꺼번에 닫히거나, 뒤의 창이 먼저 닫히던 곳이 있었음)
//  그대로 두는 때 — 화면 · 다른 공통 모듈의 Esc 코드가 예전처럼 받음:
//   맨 앞 창에 보이는 × 가 없음 · 맨 앞이 확인 창(#askModal — 확인 창은 자기 Esc 가 「취소」) · 창 위의 펼침(달력 · 담당 고르기 · ☰ 메뉴 · 글자 크기 · 매뉴얼 · 안내 창 · 끌어 옮기는 중)이 떠 있음
//   · 한글 조합 중 · 그 자리에서 고치는 중(편집 글상자 · data-editing) · 창(또는 그 바깥)에 data-noesc
//  만드는 법: 할 일 없음 — 새 창은 오른쪽 위 × (.win-x · 8절) 만 있으면 Esc 로 닫힘 · 화면에 창 닫는 Esc 코드를 새로 만들지 않는다
//   (이미 있는 화면의 Esc 코드는 위 「그대로 두는 때」를 위해 남겨 둠)
var SY_ESCTOP = (function(){
  const D=document, POP=SY_POPSTACK.POP;
  const ABOVE='.calmodal,.whopop,.smenu,.fz-pop,.man-wrap,.man-zoom,.sy-pgwrap,.sy-dragging';
  const vis = el => !!(el && el.isConnected && !el.closest('[hidden]') && (el.checkVisibility ? el.checkVisibility() : el.getClientRects().length));
  const zOf = el => { const z=parseInt(getComputedStyle(el).zIndex, 10); return isNaN(z) ? 0 : z; };
  function top(){
    let best=null, bz=-Infinity;
    D.querySelectorAll(POP).forEach(el=>{ if(el.parentElement && el.parentElement.closest(POP)) return; if(!vis(el)) return; const z=zOf(el); if(z>=bz){ best=el; bz=z; } });
    for(let i=0; best && i<5; i++){ const inner=[...best.querySelectorAll(POP)].filter(vis).pop(); if(!inner) break; best=inner; }   // 창 안에 또 뜬 창
    return best;
  }
  const xOf = w => [...w.querySelectorAll('.win-x')].find(b=>vis(b) && !b.disabled && b.closest(POP)===w) || null;
  window.addEventListener('keydown', e=>{
    if(e.key!=='Escape' || e.isComposing || e.defaultPrevented) return;
    const t=e.target; if(t && t.nodeType===1 && (t.isContentEditable || (t.dataset && t.dataset.editing))) return;
    if([...D.querySelectorAll(ABOVE)].some(vis)) return;
    const w=top(); if(!w || w.id==='askModal' || w.closest('[data-noesc]')) return;
    const x=xOf(w); if(!x) return;
    e.preventDefault(); e.stopImmediatePropagation(); x.click();
  }, true);
  return Object.freeze({ top });
})();
