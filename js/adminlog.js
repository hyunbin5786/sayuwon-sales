// ===== 관리자 접속 기록 (adminlog.html · 2026-12-08 운영팀 「관리자로 로그인한 이유를 적게 · 이것을 볼 수 있는 메뉴도」) =====
// 보기만: 관리자 계정으로 로그인한 사람이 접속 확인 창(js/common.js SY_ADMLOG)에 적은 것 — 접속 일시 · 관리자 계정 · 실제 이름 · 연락처 · 이유 · 최근 것부터 · 찾기
// 자료 = calls 설정 줄 admlogYYYYMM 들(SY_ADMLOG.rows) · 고치거나 지우는 곳은 없음 · 관리자 계정이 무엇을 고쳤는지는 그 화면의 수정 기록에서 이 기록의 시각으로 찾음
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc, P = n => String(n).padStart(2, '0');
  const user = SY.user() || {}; $('#me').innerHTML = user.name ? `👤 <b>${esc(user.name)}</b>` : '';
  let L = null;   // [{at, acct, name, phone, why}] 최근 것부터 · null = 아직 못 받음
  const when = iso => { const d=new Date(iso); return isNaN(d) ? '' : `${d.getFullYear()}-${P(d.getMonth()+1)}-${P(d.getDate())} (${'일월화수목금토'[d.getDay()]}) ${P(d.getHours())}:${P(d.getMinutes())}`; };
  function paint(){ const b=$('#alBody');
    if(!L){ b.innerHTML = SY.skel('table', 5, {cols:5, label:'관리자 접속 기록을 불러오는 중'}); return; }
    const q=$('#alQ').value.trim().toLowerCase().replace(/\s/g,''), qd=q.replace(/\D/g,'');
    const R=L.filter(e=>!q || [e.name, e.acct, e.why, when(e.at)].some(v=>String(v||'').toLowerCase().replace(/\s/g,'').includes(q)) || (qd.length>=3 && String(e.phone||'').replace(/\D/g,'').includes(qd)));
    $('#alSum').textContent = L.length ? (R.length===L.length ? `${L.length}건` : `${R.length} / ${L.length}건`) : '';
    b.innerHTML = R.map(e=>`<tr><td class="c-at" data-l="접속 일시">${esc(when(e.at))}</td><td data-l="관리자 계정">${esc(e.acct||'')}</td><td data-l="이름"><b>${esc(e.name||'')}</b></td><td class="c-ph" data-l="연락처">${esc(e.phone||'')}</td><td class="c-why" data-l="이유">${esc(e.why||'')}</td></tr>`).join('')
      || `<tr><td colspan="5" class="empty">${L.length ? '맞는 기록이 없습니다.' : '관리자 접속 기록이 없습니다.'}</td></tr>`; }
  const take = items => { if(!Array.isArray(items)) return; L=SY_ADMLOG.rows(items); paint(); };
  async function load(){ const e=$('#alErr');
    try{ const j=await SY.list(); take((SY.live && SY.live.apply) ? SY.live.apply(j.items||[]) : (j.items||[])); e.hidden=true; }
    catch(ex){ e.textContent = ex && ex.code==='bad_key' ? SY.authFail() : '기록을 받지 못했습니다. 인터넷 연결을 확인하고 다시 열어 주세요.'; e.hidden=false; if(!L){ L=[]; paint(); $('#alSum').textContent=''; } } }
  $('#alQ').addEventListener('input', paint);
  try{ SY.live.on(m=>{ if(m && m.t==='put' && SY_ADMLOG.isRow(m.item)) load(); }); }catch(_){}
  paint(); SY.listCached().then(items=>{ if(!L) take(items); }).catch(()=>{}); load();
})();
