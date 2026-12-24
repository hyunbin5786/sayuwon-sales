// ▣ js/common/18-tab-win.js — 탭이 있는 팝업은 가장 긴 탭 기준으로 윗변 고정 (2026-12-22 운영팀 「탭을 누를 때마다 높이가 달라져 가운데로 자꾸 맞춰지는 것은 별로 · 가장 긴 것에서 위로 고정」 · 헌법 스물여덟의 예외)
//  하는 일: 창을 열 때 모든 탭의 높이를 재어 가장 긴 높이를 구하고 · 창 윗변을 「가장 긴 탭이 화면 가운데일 때」 자리에 고정 → 탭을 바꿔도 윗변은 그대로 · 짧은 탭은 아래쪽만 줄어듦
//   가장 긴 탭이 화면보다 길면 윗변은 가림의 위 여백 자리(지금 규칙처럼 위부터 보이고 스크롤)
//   화면 크기가 바뀌면 다시 잼 · 열린 뒤 내용이 더 길어지면(불러오기 · 그림) 그 높이를 새 기준으로 · 닫으면 잊음(다음에 열 때 다시 잼)
//  만드는 법 (화면마다 자리를 적지 않음 · 모양은 css/menu.css 「탭이 있는 팝업」):
//   ① 탭 내용이 창 안에 모두 있고 hidden 으로 바꾸는 창 = 창 상자에 data-tabwin · 탭 내용마다 data-tabpane — 할 일 끝
//   ② 탭을 누를 때 내용을 새로 그리는 창 = SY_TABWIN.bind(창 상자, {keys:()=>['a','b'], cur:()=>지금 탭, show:k=>그 탭을 그림})
//      (열 때 탭마다 show 를 불러 잰 뒤 cur 로 되돌림 · 같은 순간 안이라 화면에는 보이지 않음) · 손으로 다시 재기 SY_TABWIN.update(창 상자)
//   ③ 거르기 · 찾기로 줄 수가 끝없이 바뀌는 목록 창 = bind(창 상자, {full:true}) (keys 와 함께 써도 됨) — 가장 긴 높이 = 창의 max-height(화면 CSS 가 정한 한계) · 짧은 목록도 윗변은 그 자리 (2026-12-24 단체예약 목록 · 예약 목록)
var SY_TABWIN = (function(){
  const D=document, CFG=new WeakMap(), ST=new WeakMap();
  const shown = b => !!(b.isConnected && b.getClientRects().length && b.offsetHeight);
  function measure(b){ let max=b.offsetHeight; const c=CFG.get(b);
    if(c && c.keys){ let cur; try{ cur=c.cur(); (c.keys()||[]).forEach(k=>{ c.show(k); max=Math.max(max, b.offsetHeight); }); }catch(_){} try{ c.show(cur); }catch(_){} }
    if(c && c.full){ const m=parseFloat(getComputedStyle(b).maxHeight); if(m>0 && isFinite(m)) max=Math.max(max, m); }   // ③ 창 높이의 한계까지 자랄 수 있는 목록 창
    const P=[...b.querySelectorAll('[data-tabpane]')];
    if(P.length>1){ const was=P.map(p=>p.hidden); P.forEach((_, i)=>{ P.forEach((q, j)=>{ q.hidden = j!==i; }); max=Math.max(max, b.offsetHeight); }); P.forEach((p, i)=>{ p.hidden=was[i]; }); }
    return max; }
  function place(b){ const s=ST.get(b), o=b.parentElement; if(!s || !o) return;
    const cs=getComputedStyle(o), pt=parseFloat(cs.paddingTop)||0, pb=parseFloat(cs.paddingBottom)||0, room=o.clientHeight-pt-pb;
    b.style.setProperty('--sy-tabtop', Math.max(0, Math.floor((room - s.max)/2))+'px'); b.classList.add('sy-tabtop'); }
  function open(b){ b.classList.remove('sy-tabtop'); ST.set(b, {max:measure(b)}); place(b); }
  function shut(b){ ST.delete(b); b.classList.remove('sy-tabtop'); b.style.removeProperty('--sy-tabtop'); }
  //  열림 · 닫힘 살피기: 가림의 hidden 이 바뀌거나 body 에 창이 붙으면 (그리기 전 · 같은 순간) · 크기가 바뀌면(ResizeObserver)
  const RO = typeof ResizeObserver==='function' ? new ResizeObserver(es=>es.forEach(e=>{ const b=e.target;
    if(!shown(b)){ if(ST.has(b)) shut(b); return; }
    if(!ST.has(b)){ requestAnimationFrame(()=>{ if(shown(b) && !ST.has(b)) open(b); }); return; }   // 다른 길로 열린 창 — 다음 순간에
    const s=ST.get(b), h=b.offsetHeight; if(h>s.max+1){ s.max=h; place(b); } })) : null;
  function scan(){ D.querySelectorAll('[data-tabwin]').forEach(b=>{ if(RO && !b._syTw){ b._syTw=1; RO.observe(b); }
    if(shown(b)){ if(!ST.has(b)) open(b); } else if(ST.has(b)) shut(b); }); }
  let q=0; const kick=()=>{ if(q) return; q=1; queueMicrotask(()=>{ q=0; scan(); }); };
  const MO=new MutationObserver(kick);
  const start=()=>{ MO.observe(D.documentElement, {attributes:true, attributeFilter:['hidden'], subtree:true}); if(D.body) MO.observe(D.body, {childList:true}); scan(); };
  if(D.readyState==='loading') D.addEventListener('DOMContentLoaded', start); else start();
  let rt=0; addEventListener('resize', ()=>{ clearTimeout(rt); rt=setTimeout(()=>{ D.querySelectorAll('[data-tabwin]').forEach(b=>{ if(ST.has(b) && shown(b)) open(b); }); }, 80); });
  return Object.freeze({
    bind(b, c){ if(!b) return; CFG.set(b, c||{}); b.setAttribute('data-tabwin', ''); kick(); },
    update(b){ if(b && ST.has(b) && shown(b)) open(b); }
  });
})();
