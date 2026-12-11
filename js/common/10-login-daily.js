// ▣ js/common/10-login-daily.js — 하루에 한 번 로그인(SY_LOGIN · 날짜가 바뀌면 다시 로그인) · 로그인 확인 묻기(SY_LOGIN.ask)
// ===== 하루에 한 번 로그인 (2026-12-11 운영팀 「자동 로그아웃 기능은 빼줘 · 대신 하루에 한번 로그인 · 그 사람이 처음 접속할 때에는 꼭 로그인을 하도록」) =====
//  로그인한 날(sy_user 의 at · 이 컴퓨터 날짜)이 오늘이 아니면 로그인이 끝난 것으로 봄 → 그날 처음 접속할 때 다시 로그인 (같은 날에는 몇 시간을 비워도 그대로 — 「1시간 쓰지 않으면 로그아웃」은 같은 날 만들었다가 뺌)
//   · 화면을 새로 열 때 · 어제부터 열어 둔 화면(날짜가 바뀐 뒤 30초 안 · 누르거나 치는 순간) 모두: 로그인 값을 지우고 첫 화면(로그인 창)으로 감
//     (하던 화면 위에 「다시 로그인」 창을 덮던 것은 같은 날 없앰 — 운영팀 「팝업에 로그인을 띄우지 말고 로그인 화면으로 전환」)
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

  // ---------- 로그인 확인 묻기: 첫 화면 로그인이 씀 ----------
  //  짧은 사번 (2026-12-08): 번호 칸은 누르면 010- 이 저절로 붙어 짧은 사번을 치면 「010-○○○○」 이 된다 — 숫자가 9자리가 안 되면 전화번호일 수 없으므로 앞의 010 을 뗀 값을 사번으로 먼저 물어보고, 아니면 넣은 값 그대로 한 번 더
  //  → {j 서버 응답(못 받았으면 null), emp 기억할 사번}
  async function ask(name, id){ const dg=SY.digits(id), alt = /^[0-9-]+$/.test(id) && /^010/.test(dg) && dg.length>=5 && dg.length<9 ? dg.slice(3) : '';
    const q=v=>SY.callRaw({action:'login', name, id:v, emp:v}); let j=null, emp0='';
    try{ if(alt){ j=await q(alt); if(j && j.ok && (j.member || j.dup)) emp0=alt; else j=null; } if(!j) j=await q(id); }catch(_){ j=null; }
    return {j, emp: j && j.ok && j.member && j.emp ? String(j.emp) : (emp0||id)}; }

  // ---------- 날짜가 바뀌면 로그인 화면으로 ----------
  //  2026-12-11 운영팀 「화면 내 모달에 로그인 화면을 띄우지 말고 그냥 로그인 화면으로 변경되게」: 같은 날 먼저 만든 하던 화면 위 「다시 로그인」 창(덮개 · 서버 요청 붙잡기)을 없앰
  //   → 열어 둔 화면도 날짜가 바뀌면 로그인 값을 지우고 첫 화면(로그인 창)으로 감 · 「저장 안 한 수정이 있습니다」 확인 창은 띄우지 않음(적던 글은 사라짐)
  //  hold · ghost 는 예전에 부르던 곳(SY_BACKEND.main · SY.user · 다른 화면 안의 화면)이 그대로 돌게 남긴 빈 껍데기
  const hold = (body, go) => go(body);
  let leaving=false;
  window.addEventListener('beforeunload', e=>{ if(leaving) e.stopImmediatePropagation(); }, true);
  function expire(){ if(leaving || !TOP) return; leaving=true;
    OUT.forEach(LS.del); try{ sessionStorage.setItem('sy_login_msg', String(Date.now())); }catch(_){}
    location.href=home(); }

  // ---------- 날짜 확인 ----------
  function tick(){ if(leaving || !TOP) return; if(old(real())) expire(); }
  const U0=real(); let me=U0;
  if(U0 && TOP){
    if(old(U0)){   // 오늘 처음 접속 = 다시 로그인 · 첫 화면이 20초 안에 열리면 로그인 창에 한 줄(sy_login_msg · js/portal/01 paint)
      OUT.forEach(LS.del); try{ sessionStorage.setItem('sy_login_msg', String(Date.now())); }catch(_){}
      try{ window.stop(); }catch(_){} location.reload();
    } else {
      setInterval(tick, STEP); ['visibilitychange','focus','pageshow'].forEach(t=>window.addEventListener(t, ()=>tick()));
      ['pointerdown','keydown'].forEach(t=>window.addEventListener(t, ()=>tick(), {capture:true, passive:true}));
      window.addEventListener('storage', e=>{ if(e.key && !/sy_user$/.test(e.key)) return;
        const u=real(); if(!u && old(me)) expire(); else if(u) me=u; });   // 다른 탭이 먼저 로그인 화면으로 감(날짜가 바뀌어서) → 이 탭도 바로 · 손으로 로그아웃한 것이면 예전 그대로
    }
  }
  return (syIdleRef = Object.freeze({ask, hold, ghost:()=>null}));
})();
