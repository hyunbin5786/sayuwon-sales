// ▣ js/common/19-closed-days.js — 휴관일 SY_CLOSED: 첫 화면 캘린더 구분 「휴관」 · 하루 종일(시각 없음)인 일정의 날짜 (2026-12-22 운영팀 「휴장일 막아 줘」)
//  고객 신청서(apply · visit) = 서버 closedDays(로그인 없이 날짜만 · api 94) 를 SY_CLOSED.load() 로 받음 · 못 받으면 비어 있음(막지 않음)
//  직원 화면 = 이미 받은 기록(calls 의 calendardb)에서 SY_CLOSED.daysOf(items) · 규칙은 서버 cloudflare/worker.js closedDays 와 같게(기간이면 d ~ d2 · 지운 일정은 rows 에서 빠짐)
//  달력(js/common/08-ui-pickers.js 날짜 창)은 날짜 칸에 data-closedoff 가 있으면 휴관일 · min/max 밖 날을 흐리게 막음
(function(){
  const ok = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v||''));
  const fromRows = rows => { const out=new Set();
    (Array.isArray(rows) ? rows : []).forEach(r=>{ if(!r || typeof r!=='object' || String(r.cat||'')!=='휴관' || String(r.tm||'').trim() || !ok(r.d)) return;
      const end = ok(r.d2) && r.d2>r.d ? r.d2 : r.d, x=new Date(r.d+'T00:00:00Z');
      for(let i=0;i<800;i++){ const v=x.toISOString().slice(0,10); if(v>end) break; out.add(v); x.setUTCDate(x.getUTCDate()+1); } });
    return out; };
  const rowsOf = items => { const it=(items||[]).find(x=>x && x.id==='calendardb' && !x.deleted); let h={}; try{ h=JSON.parse((it||{}).history||'{}')||{}; }catch(_){ h={}; } return h.rows; };
  let days = new Set();
  const S = {
    has: v => days.has(String(v||'')),                 // 받아 둔 휴관일인가 (load 뒤)
    set: list => { days = new Set((list||[]).filter(ok)); document.dispatchEvent(new CustomEvent('sy-closed')); },
    load: () => SY.callRaw({action:'closedDays'}).then(j=>{ if(j && j.ok && Array.isArray(j.days)) S.set(j.days); return S; }).catch(()=>S),
    daysOf: items => fromRows(rowsOf(items)),          // 직원 화면: 받은 기록에서 바로 (Set)
    fromRows
  };
  window.SY_CLOSED = Object.freeze(S);
})();
