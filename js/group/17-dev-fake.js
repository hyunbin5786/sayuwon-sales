// ▣ js/group/17-dev-fake.js — 배포 DB 에 샌 시험용 가짜 예약(mock···· · fake··· · tst···) 청소 (2026-12-21 「가짜 예약 채우기 · 비우기」 단추는 없앰)
// 진짜 DB 청소 (2026-11-25 사고): 테스트 사이트의 시험용 모드에서 만든 가상 예약(mock0001 ~ · fake001 ~)이 같은 브라우저 저장소를 타고 진짜 DB 에 올라감
//  → 진짜 서버로 도는 단체 화면을 누가 열든, 목록에 그런 id 가 있으면 지움 (그 id 는 시험용 DB 만 만듦 · 진짜 예약 id 는 시각으로 만든 다른 모양) · 저장 대기열에 남은 것도 버림
(function(){
  if(typeof SY_DB_NAME==='undefined' || SY_DB_NAME!=='배포 DB') return;   // 청소는 배포 DB 에서만 (테스트 DB · 시험용 DB 의 가짜 예약은 그대로)
  const FAKE=/^(mock\d{4}|fake\d{3}|tst\d{3})$/;
  // 2026-11-25 고침: 한 번만 돌던 것을 계속 (예전 코드로 열려 있던 창이 다시 올려도 또 지움) · 지운 것은 화면 목록에서 바로 뺌 · 열어 둔 게 가상 예약이면 새 화면으로
  const sent={};   // id → 지우라고 보낸 시각 (같은 것을 2분 안에 또 보내지 않음)
  let busy=false;
  const sweep=async ()=>{ if(busy || !window.__tasksReady || !Array.isArray(cache)) return; busy=true;
    try{ const before=pending.length; pending=pending.filter(p=>!(p.action==='put' && p.item && FAKE.test(String(p.item.id)))); if(pending.length!==before) writeJSON(PEND_LS, pending);
      const L=cache.filter(r=>FAKE.test(String(r.id)));
      for(const r of L){ if(Date.now()-(sent[r.id]||0) < 120e3) continue; sent[r.id]=Date.now(); await store.del(r.id); console.info('[청소] 시험용 가상 예약을 진짜 DB 에서 지움:', r.id, r.org||r.contact||''); }
      if(L.length){ cache=cache.filter(r=>!FAKE.test(String(r.id))); if(typeof renderList==='function') try{ renderList(); }catch(_){} }
      if(typeof editingId!=='undefined' && FAKE.test(String(editingId||''))){ location.replace('group.html'); }
    }catch(e){ console.warn('[청소] 실패', e); } finally{ busy=false; } };
  setInterval(sweep, 5000);
})();
