// ▣ js/common/10-login-daily.js — 하루에 한 번 로그인(SY_LOGIN · 날짜가 바뀌면 다시 로그인) · 하던 화면 위 「다시 로그인」 창 · 로그인 확인 묻기(SY_LOGIN.ask) · 번호 칸 「보기」 눈 단추
// ===== 하루에 한 번 로그인 (2026-12-11 운영팀 「자동 로그아웃 기능은 빼줘 · 대신 하루에 한번 로그인 · 그 사람이 처음 접속할 때에는 꼭 로그인을 하도록」) =====
//  로그인한 날(sy_user 의 at · 이 컴퓨터 날짜)이 오늘이 아니면 로그인이 끝난 것으로 봄 → 그날 처음 접속할 때 다시 로그인 (같은 날에는 몇 시간을 비워도 그대로 — 「1시간 쓰지 않으면 로그아웃」은 같은 날 만들었다가 뺌)
//   · 화면을 새로 열 때: 로그인 값을 지우고 다시 엶 → 그 화면의 로그인 확인 줄이 첫 화면(로그인 창)으로 보냄
//   · 어제부터 열어 둔 화면: 버리지 않고 그 위에 「다시 로그인」 창을 덮음(뒤는 보이지도 눌리지도 않음 · 날짜가 바뀐 뒤 30초 안 · 누르거나 치는 순간)
//      같은 사람이 다시 로그인 → 하던 화면 · 적던 글 그대로 이어짐 (그동안 붙잡아 둔 서버 요청을 그때 보냄 — SY_BACKEND.main → hold)
//      다른 사람이 로그인 → 앞사람의 화면은 버리고 첫 화면을 새로 엶 · 다른 탭에서 같은 사람이 로그인해도 이 탭이 저절로 풀림
//  로그인하지 않은 화면(예약 현황 공유를 로그인 없이 봄 · 고객 견적 요청 등)은 대상이 아님 · 출근 자동 찍기는 로그인과 따로 돎(js/att.js — 그날 처음 접속)
//  화면 쪽 장치다(서버는 요청마다 이름 + 사번만 확인 — 서버에는 로그인 「기간」이 없음)
const SY_LOGIN = (function(){
  const OUT=['sy_user','sayuwon_owner','sy_sender','sy_dash_cache','sy_mv_cache'], TOP = window.parent===window, STEP=30000;
  const LS = { get:k=>{ try{ return localStorage.getItem(k); }catch(_){ return null; } }, set:(k,v)=>{ try{ localStorage.setItem(k,v); }catch(_){} }, del:k=>{ try{ localStorage.removeItem(k); }catch(_){} } };
  const same = (a, b) => !!a && !!b && String(a.name||'').trim()===String(b.name||'').trim() && String(a.emp||'').trim().toUpperCase()===String(b.emp||'').trim().toUpperCase();
  const home = () => /\/document\//.test(location.pathname) ? '../' : './';
  const real = () => { try{ const u=JSON.parse(LS.get('sy_user')||'null'); return u && u.name && u.emp ? u : null; }catch(_){ return null; } };   // 저장소의 진짜 로그인 값 (SY.user() 는 덮인 동안 앞사람을 돌려주므로)
  const day = t => { const d=new Date(t); return isNaN(d) ? '' : SY.ymd(d); };
  const old = u => !!u && day(u.at)!==day(Date.now());   // 오늘 로그인한 것이 아님 (로그인 시각이 없는 예전 값도)
  let locked=null, leaving=false, waiters=[]; const pending=new Map();

  // ---------- 로그인 확인 묻기: 첫 화면 로그인 · 「다시 로그인」 창이 같이 씀 ----------
  //  짧은 사번 (2026-12-08): 번호 칸은 누르면 010- 이 저절로 붙어 짧은 사번을 치면 「010-○○○○」 이 된다 — 숫자가 9자리가 안 되면 전화번호일 수 없으므로 앞의 010 을 뗀 값을 사번으로 먼저 물어보고, 아니면 넣은 값 그대로 한 번 더
  //  → {j 서버 응답(못 받았으면 null), emp 기억할 사번}
  async function ask(name, id){ const dg=SY.digits(id), alt = /^[0-9-]+$/.test(id) && /^010/.test(dg) && dg.length>=5 && dg.length<9 ? dg.slice(3) : '';
    const q=v=>SY.callRaw({action:'login', name, id:v, emp:v}); let j=null, emp0='';
    try{ if(alt){ j=await q(alt); if(j && j.ok && (j.member || j.dup)) emp0=alt; else j=null; } if(!j) j=await q(id); }catch(_){ j=null; }
    return {j, emp: j && j.ok && j.member && j.emp ? String(j.emp) : (emp0||id)}; }

  // ---------- 서버 요청 붙잡아 두기 ----------
  //  다른 화면 안에 든 화면(과업 계산 창 · 품목관리 등 iframe)은 스스로 로그아웃시키지 않고 바깥 화면의 상태를 따름 (바깥 = window.top.__syIdle)
  const outer = () => { if(TOP) return null; try{ return window.top.__syIdle || null; }catch(_){ return null; } };
  function hold(body, go){ const o=outer(); if(o) return o.hold(body, go); if(!locked || (body && body.action==='login')) return go(body);
    let key=''; try{ key=JSON.stringify({...body, who:null}); }catch(_){}
    if(key && pending.has(key)) return pending.get(key);   // 되풀이해 부르는 같은 요청은 하나로
    const p=new Promise(res=>waiters.push(res)).then(()=>{ pending.delete(key); const u=real(); return go(u && body && body.who ? {...body, who:{name:u.name, emp:u.emp}} : body); });
    if(key) pending.set(key, p); return p; }

  // ---------- 번호 칸 「보기」 눈 단추: <span class="sy-pw"><input type="password" …><button type="button" class="ic-btn sy-pw-eye" data-pw-eye …></button></span> ----------
  const EYE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>';
  const eyeBtn = () => `<button type="button" class="ic-btn sy-pw-eye" data-pw-eye title="번호 보기" aria-label="번호 보기" aria-pressed="false">${EYE}</button>`;
  document.addEventListener('click', e=>{ const b=e.target.closest && e.target.closest('[data-pw-eye]'); if(!b) return; const i=b.parentNode.querySelector('input'); if(!i) return;
    const show=i.type==='password'; i.type = show ? 'text' : 'password'; b.setAttribute('aria-pressed', String(show)); b.title = show ? '번호 가리기' : '번호 보기'; b.setAttribute('aria-label', b.title); b.classList.toggle('on', show); try{ i.focus(); }catch(_){} });
  const fillEyes = () => document.querySelectorAll('[data-pw-eye]:empty').forEach(b=>{ b.innerHTML=EYE; });
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', fillEyes); else fillEyes();

  // ---------- 로그아웃된 화면 위 「다시 로그인」 창 ----------
  const FLD='width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:var(--r-8);padding:0 12px;height:42px;font:400 var(--fs-15) var(--sans);color:var(--ink);background:var(--white)';
  const LAB='display:block;margin:12px 0 4px;font:400 var(--fs-12-5) var(--sans);color:var(--muted);text-align:left';
  function showLock(){ if(!TOP || !document.body || document.getElementById('syIdleLock')) return;
    try{ document.activeElement && document.activeElement.blur(); }catch(_){}
    const d=document.createElement('div'); d.id='syIdleLock';
    d.setAttribute('style','position:fixed;inset:0;z-index:99999;background:var(--bg);display:flex;align-items:center;justify-content:center;padding:16px;font-family:var(--sans);overflow:auto');
    d.innerHTML='<form role="dialog" aria-modal="true" aria-labelledby="syIdleT" style="background:var(--card);border:1px solid var(--line);border-radius:var(--r-12);padding:22px 22px 20px;max-width:380px;width:100%;box-sizing:border-box;box-shadow:var(--shadow-5);margin:auto">'
      +'<h2 id="syIdleT" style="font:600 var(--fs-20) var(--serif);color:var(--ink);margin:0 0 6px;text-align:left">다시 로그인</h2>'
      +`<p style="margin:0 0 6px;font:400 var(--fs-13) var(--sans);color:var(--muted);text-align:left">날짜가 바뀌어 다시 로그인합니다.</p>`
      +`<label for="syIdleName" style="${LAB}">이름</label><input id="syIdleName" name="username" autocomplete="username" lang="ko" maxlength="20" required style="${FLD}">`
      +`<label for="syIdleId" style="${LAB}">전화번호</label><span class="sy-pw" style="position:relative;display:block"><input id="syIdleId" name="password" type="password" autocomplete="current-password" inputmode="tel" data-tel placeholder="010-0000-0000" maxlength="20" required style="${FLD};padding-right:44px">${eyeBtn()}</span>`
      +'<p id="syIdleErr" role="alert" style="margin:8px 0 10px;min-height:1.4em;font:400 var(--fs-12-5) var(--sans);color:var(--red);text-align:left"></p>'
      +'<button type="submit" class="btn lg primary" id="syIdleOk" style="width:100%">로그인</button></form>';
    [...document.body.children].forEach(c=>{ if(!c.inert){ c.inert=true; c.dataset.syIdleInert='1'; } });
    document.body.appendChild(d); document.documentElement.style.overflow='hidden';
    const g=id=>d.querySelector('#'+id), err=g('syIdleErr'), ok=g('syIdleOk');
    d.querySelector('form').addEventListener('submit', async e=>{ e.preventDefault();
      const name=g('syIdleName').value.trim(), id=SY.telBlank(g('syIdleId').value) ? '' : g('syIdleId').value.trim();
      if(!name || !id){ err.textContent='이름과 전화번호를 모두 넣어 주세요.'; return; }
      if(!/^[0-9A-Za-z-]{2,20}$/.test(id)){ err.textContent='전화번호는 숫자로 넣어 주세요.'; return; }
      err.textContent='확인하는 중…'; ok.disabled=true; const r=await ask(name, id), j=r.j; ok.disabled=false;
      if(!j){ err.textContent='확인하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.'; return; }
      if(!j.ok){ err.textContent = j.error==='too_many' ? '틀린 로그인이 여러 번 이어져 잠시 막혔습니다. 15분쯤 뒤에 다시 해 주세요.' : '확인하지 못했습니다: '+(j.error||''); return; }
      if(!j.member){ err.textContent = j.dup ? '같은 이름 · 번호의 멤버가 여럿입니다. 멤버관리에서 확인해 주세요.' : '이름과 전화번호가 맞지 않습니다. 다시 확인해 주세요.'; try{ g('syIdleId').select(); }catch(_){} return; }
      const u={name, emp:r.emp, at:new Date().toISOString(), setup:j.empty ? 'empty' : ''}, back=same(u, locked);
      LS.set('sy_user', JSON.stringify(u)); LS.set('sayuwon_owner', name); LS.set('sy_sender', name);
      err.textContent='';
      if(back) unlock(); else go(); });
    setTimeout(()=>{ try{ g('syIdleName').focus(); }catch(_){} }, 0); }
  //  다른 사람이 로그인: 앞사람의 화면(저장 안 한 글 포함)은 넘겨주지 않고 첫 화면을 새로 엶 — 「저장 안 한 수정이 있습니다」 확인 창도 띄우지 않음
  function go(){ leaving=true; location.href=home(); }
  window.addEventListener('beforeunload', e=>{ if(leaving) e.stopImmediatePropagation(); }, true);
  function unlock(){ locked=null; me=real()||me;
    const d=document.getElementById('syIdleLock'); if(d){ d.remove(); document.documentElement.style.overflow=''; }
    [...document.body.children].forEach(c=>{ if(c.dataset && c.dataset.syIdleInert){ c.inert=false; delete c.dataset.syIdleInert; } });
    const W=waiters; waiters=[]; W.forEach(f=>{ try{ f(); }catch(_){} });
    try{ SY_ADMLOG.check(); }catch(_){} }   // 관리자 계정이면 접속 확인을 다시 받음 (로그인 한 번에 한 번)
  function expire(force){ if(locked || !TOP) return; const u=real() || (force && me); if(!u) return;   // force = 다른 탭이 방금 덮음(저장소의 로그인 값은 이미 없음) → 이 탭에 있던 사람으로 덮음
    locked={...u}; OUT.forEach(LS.del); showLock(); }

  // ---------- 날짜 확인 ----------
  function tick(){ if(locked || !TOP) return; if(old(real())) expire(); }
  const U0=real(); let me=U0;
  if(TOP) window.__syIdle = {hold, ghost:()=>locked};
  if(U0){
    if(TOP && old(U0)){   // 오늘 처음 접속 = 다시 로그인 · 첫 화면이 20초 안에 열리면 로그인 창에 한 줄(sy_login_msg · js/portal/01 paint)
      OUT.forEach(LS.del); try{ sessionStorage.setItem('sy_login_msg', String(Date.now())); }catch(_){}
      try{ window.stop(); }catch(_){} location.reload();
    } else {
      if(TOP){ setInterval(tick, STEP); ['visibilitychange','focus','pageshow'].forEach(t=>window.addEventListener(t, ()=>tick()));
        ['pointerdown','keydown'].forEach(t=>window.addEventListener(t, ()=>tick(), {capture:true, passive:true})); }
      window.addEventListener('storage', e=>{ if(e.key && !/sy_user$/.test(e.key)) return;
        const u=real();
        if(locked){ if(!u) return; if(same(u, locked)) unlock(); else if(TOP) go(); return; }   // 다른 탭에서 다시 로그인함
        if(!u && old(me)) expire(true); else if(u) me=u; });   // 다른 탭이 먼저 덮음(날짜가 바뀌어서) → 이 탭도 바로 · 손으로 로그아웃한 것이면 예전 그대로
    }
  }
  return (syIdleRef = Object.freeze({ask, hold, ghost:()=>{ const o=outer(); return o ? o.ghost() : locked; }, eyeBtn}));
})();
