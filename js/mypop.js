// ===== 나의 할일 팝업 (「나의 할일」 버튼이 있는 화면 공통: 첫 화면 · 개인고객 · 다음날 준비 · 운영보조 4개) — 이 파일을 안 읽는 화면은 js/menu.js 가 같은 팝업을 띄움 =====

(function(){
  const pop=document.getElementById('myPop'), fr=document.getElementById('myPopFrame');
  // 나의 할일 팝업. <body data-my-tab="personal"> 이면 그 탭부터
  const tab=document.body.dataset.myTab||'';
  window.openMyPop = () => { fr.src='group.html?my=1&embed=1&t='+Date.now(); pop.hidden=false; };   // 어디서든 메인부터 (2026-11-19 · data-my-tab 은 안 씀)
  const close = () => { pop.hidden=true; fr.src='about:blank'; };
  window.addEventListener('message', e=>{ if(!e.data || e.data.type!=='sy-my' || e.source!==fr.contentWindow) return;
    if(e.data.ev==='close') close();
    if(e.data.ev==='go' && e.data.url==='index.html#att' && window.syAtt){ close(); window.syAtt.open(); return; }   // 근태 (2026-12-01): 이 화면에서 근태 창
    if(e.data.ev==='go' && (/^(?:[a-z][a-z0-9-]*\.html|document\/)(?:[?#].*)?$/.test(e.data.url||''))){ close(); location.href=e.data.url; } });   // 과업 줄 → 그 화면으로 (기타 개인 업무 포함 · 2026-11-30 다른 화면에서 생긴 과업도 — js/opslib.js OPS_LINK_OK 와 같은 모양만)
  pop.addEventListener('click', e=>{ if(e.target===pop) close(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !pop.hidden){ e.preventDefault(); close(); } });
  document.addEventListener('click', e=>{ const b=e.target.closest('[data-mypop]'); if(b){ e.preventDefault(); window.openMyPop(); } });
})();
