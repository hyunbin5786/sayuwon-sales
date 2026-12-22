// ▣ js/common/07-alert.js — 과업 알림 시각 · 알림 창 SY_ALERT (시각 목록 · 알림 창 열기 · 한 시각에 한 번)
const SY_ALERT = (function(){
  const SLOT_LS='sayuwon_task_slot';
  const keyNow = () => { const d=new Date(), s=slot(d); return s==null ? '' : `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}|${s}`; };
  const seen = key => { try{ return (localStorage.getItem(SLOT_LS)||'').split(',').includes(key); }catch(_){ return false; } };
  //  2026-12-02: 여러 과업을 묶은 시각 알림(「날짜|t:…;날짜|t:…」)을 보면 그 과업 하나하나도 본 것으로 — 묶음이 합쳐진 뒤 남은 과업만으로 또 울리지 않게
  const mark = key => { if(key.includes(';')) key.split(';').forEach(mark1); mark1(key); };
  const mark1 = key => { try{ const day=key.split('|')[0]; localStorage.setItem(SLOT_LS, [...(localStorage.getItem(SLOT_LS)||'').split(',').filter(s=>s.startsWith(day) && s!==key), key].join(',')); }catch(_){} };
  let armed=false;
  // ── 팝업 창 허용 (2026-12-02 다시 · 운영팀 「윈도우 알림은 별로 — 없애 줘 · 팝업이 잘 뜨면 좋겠어 · 허용했는지 체크 · 안 됐으면 크롬 · 엣지 안내」)
  //  윈도우 알림(Notification)은 없앰. 알림은 팝업 창(group.html?alert=1)만 — 팝업을 허용한 브라우저는 다른 탭을 보고 있어도 그 시각에 창이 뜸
  //  브라우저는 팝업 허용 여부(사이트 설정 · 회사 그룹 정책 PopupsAllowedForUrls 무엇이든)를 미리 알려 주지 않음 → 사람이 누르지 않은 때 창을 실제로 열어 봐서 앎
  //  (누른 지 5초 안에는 막힌 브라우저도 열어 주므로 그때는 재지 않음 · userActivation) → 이 브라우저(sy_popup_ok = 'yes' · 'no' | 시각)에 적음. 알림 시각에 창을 열어 본 결과도 같이
  //  막혀 있으면 화면 아래 안내 줄 · 「허용 방법」 = 크롬 · 엣지 안내 창(guide) — 아래 「팝업이 막혀 있으면」
  const topWin = () => { try{ if(window.top!==window && window.top.document) return window.top; }catch(_){} return window; };
  const POP_LS='sy_popup_ok';
  const userActive = () => { try{ const a=topWin().navigator.userActivation || navigator.userActivation; return !!(a && a.isActive); }catch(_){ return false; } };
  const popState = () => { try{ return (localStorage.getItem(POP_LS)||'').split('|')[0]; }catch(_){ return ''; } };   // 'yes' · 'no' · '' (아직 모름)
  const setPop = ok => { try{ localStorage.setItem(POP_LS, (ok?'yes':'no')+'|'+Date.now()); }catch(_){} try{ topWin().dispatchEvent(new Event('sy-popup')); }catch(_){} };
  // 지금 열어 봄 (누른 바로 뒤면 null — 재지 않음) · 열리면 바로 닫음
  const popCheck = () => { if(userActive()) return null; let w=null; try{ w=topWin().open('about:blank', 'sy_poptest', 'width=160,height=80,left=0,top=0'); }catch(_){} if(w){ try{ w.close(); }catch(_){} } setPop(!!w); return !!w; };
  // 누른 뒤 5초가 지나기를 기다렸다가 열어 봄 (설정의 「확인」 · 안내 창의 「다시 확인」) → cb(true · false)
  const popCheckSoon = cb => { let n=0; const t=setInterval(()=>{ n++; if(!userActive() || n>40){ clearInterval(t); const r=popCheck(); if(cb) cb(!!r); } }, 500); };
  // ── 크롬 · 엣지 허용 방법 창 (모달 · 오른쪽 위 × · 위 탭 크롬 / 엣지 — 지금 브라우저가 먼저) · 모양은 css/menu.css .sy-pg
  const guide = () => { try{ const T=topWin(), D=T.document; if(!D.body) return; D.getElementById('syPopGuide')?.remove();
    const esc=s=>String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    const site=location.origin, edge0=/Edg\//.test(navigator.userAgent);
    const cp = v => `<code>${esc(v)}</code><button type="button" class="btn primary sm" data-pgcopy="${esc(v)}">복사</button>`;
    const steps = edge => { const cfg=(edge?'edge':'chrome')+'://settings/content/popups';
      return `<ol class="pg-steps">`
        + `<li><span>주소 칸 오른쪽 끝의 「팝업 차단됨」 그림을 누름 → 「항상 허용」 → 「완료」</span></li>`
        + `<li><span>그림이 없으면: 새 탭 주소 칸에 붙여 넣고 Enter</span><span class="pg-cp">${cp(cfg)}</span></li>`
        + `<li><span>${edge ? '「허용」' : '「팝업 전송 및 리디렉션 사용이 허용됨」'} 옆 「추가」</span></li>`
        + `<li><span>사이트 칸에 붙여 넣고 「추가」</span><span class="pg-cp">${cp(site)}</span></li>`
        + `<li><span>이 화면으로 돌아와 「다시 확인」</span></li></ol>`; };
    const wrap=D.createElement('div'); wrap.id='syPopGuide'; wrap.className='sy-pgwrap';
    wrap.innerHTML = `<div class="sy-pg" data-tabwin role="dialog" aria-modal="true" aria-label="팝업 창 허용 방법" tabindex="-1">`
      + `<h2 class="pg-title">팝업 창 허용 방법</h2><button type="button" class="win-x" title="닫기" aria-label="닫기" data-pgx>×</button>`
      + `<div class="pg-tabs" role="tablist"><button type="button" role="tab" data-pgtab="c">크롬</button><button type="button" role="tab" data-pgtab="e">엣지</button></div>`
      + `<div class="pg-body" data-tabpane data-pgbody="c">${steps(false)}</div><div class="pg-body" data-tabpane data-pgbody="e">${steps(true)}</div>`
      + `<div class="pg-foot"><span class="pg-say" data-pgsay></span><button type="button" class="btn primary" data-pgcheck>다시 확인</button></div></div>`;
    const tab = k => { wrap.querySelectorAll('[data-pgtab]').forEach(b=>{ const on=b.dataset.pgtab===k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on?'true':'false'); });
      wrap.querySelectorAll('[data-pgbody]').forEach(x=>{ x.hidden = x.dataset.pgbody!==k; }); };
    const close = () => { wrap.remove(); D.removeEventListener('keydown', key, true); };
    const key = e => { if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); close(); } };
    const say = wrap.querySelector('[data-pgsay]');
    const paintSay = () => { const s=popState(); say.textContent = s==='yes' ? '허용됨' : s==='no' ? '막혀 있음' : ''; say.className='pg-say'+(s==='yes'?' on':s==='no'?' off':''); };
    wrap.addEventListener('click', e=>{ const t=e.target;
      if(t===wrap || t.closest('[data-pgx]')){ close(); return; }
      const tb=t.closest('[data-pgtab]'); if(tb){ tab(tb.dataset.pgtab); return; }
      const c=t.closest('[data-pgcopy]'); if(c){ const v=c.dataset.pgcopy, done=()=>{ c.textContent='복사됨'; T.setTimeout(()=>{ c.textContent='복사'; }, 1500); };
        try{ T.navigator.clipboard.writeText(v).then(done, ()=>T.prompt('아래 글자를 복사하세요', v)); }catch(_){ T.prompt('아래 글자를 복사하세요', v); } return; }
      const ck=t.closest('[data-pgcheck]'); if(ck){ ck.disabled=true; say.className='pg-say'; say.textContent='확인 중…';
        popCheckSoon(ok=>{ ck.disabled=false; paintSay(); if(ok) T.setTimeout(close, 1200); }); } });
    D.addEventListener('keydown', key, true);
    tab(edge0 ? 'e' : 'c'); paintSay(); D.body.appendChild(wrap); wrap.querySelector('.sy-pg').focus();
  }catch(_){} };
  // 지금 시각의 알림을 띄움 (이미 본 시각이면 아무것도 안 함). fallback = 새 창이 끝내 안 열릴 때 그 화면 안에서 보일 함수(없어도 됨) · count = 알릴 것의 수
  //  ① 창을 열어 봄(팝업을 허용한 브라우저는 여기서 끝 — 다른 탭을 보고 있어도 창이 뜸) ② 막히면 화면을 처음 누를 때 창을 엶 (막혔다고 적어 두어 화면 아래 안내 줄이 뜸)
  //  2026-12-01: key = 과업 시각 알림(timedDue) — 그 과업 · 그 날 · 그 시각마다 한 번 (key = 「날짜|t:…」)
  //  2026-12-02: 누르기를 기다리는 동안 다음 알림 시각 · 다른 시각 과업이 오면 기다리던 것에 합침 (예전엔 앞 알림을 누를 때까지 뒤 알림을 아예 안 셈) — 누르면 모두 본 것으로
  const onlyOf = q => { const m=/[?&]only=([^&]*)/.exec(q||''); return m ? decodeURIComponent(m[1]).split(',').filter(Boolean) : null; };
  let pend=null;   // 누르기를 기다리는 알림 {keys, only(null = 전체), fallback}
  //  2026-12-03 휴대폰(폭 700 아래 · 손가락으로 쓰는 기기)에서는 저절로 띄우지 않음 — 운영팀 「다른 탭으로 열리니까 불편해」 (휴대폰 브라우저는 알림 창을 새 탭으로 엶)
  //  창 · 화면 안 팝업 · 「처음 누를 때 열기」 모두 안 함 · 본 것으로도 적지 않음(PC 는 그대로) · 나의 할일은 사람이 직접 열면 그대로 · 판단은 화면 아래 팝업 안내 줄과 같은 기준(맨 바깥 창의 폭)
  //  2026-12-04 바뀜 — 운영팀 「다른 탭으로 넘어가지 말고 그냥 그 화면에서 모달 · 여백을 둬서 모달인 것처럼」: 휴대폰은 새 창을 열어 보지 않고 지금 화면(맨 바깥) 위의 창으로 바로 띄움
  //  = 나의 할일 창(.mypop · js/menu.js openMyPop · 휴대폰 모양 css/mypop.css)에 알림 창(group.html?alert=1)을 넣어 보임 · 나의 할일 · 근태 창이 떠 있으면 닫을 때까지 기다림(1분마다 다시 봄)
  //  창 틀이 없는 화면이면 그 화면 안 팝업(fallback) · 그것도 없으면 다음에 (본 것으로 적지 않음)
  //  2026-12-04 휴대폰이 처음 열 때 화면 폭을 넓게 잡는 일이 있어(헌법 다섯 4) 기기 화면 폭(screen.width)도 같이 봄 — 둘 중 좁은 쪽이 700 아래면 휴대폰 · 화면 아래 팝업 안내 줄도 이 판단을 씀(SY_ALERT.mobile)
  const mobile = () => { try{ const T=topWin(); return navigator.maxTouchPoints>0 && Math.min(T.innerWidth, (T.screen && T.screen.width) || T.innerWidth)<700; }catch(_){ return false; } };
  let domWait=false;
  const inPage = (fallback, q) => { try{ const T=topWin(), D=T.document;
    if((typeof T.myPopOpen==='function' && T.myPopOpen()) || D.querySelector('.att-modal:not([hidden]),#syPopGuide')) return false;
    if(typeof T.openMyPop!=='function' && typeof T.syMyPop==='function') T.syMyPop();
    if(typeof T.openMyPop==='function'){ T.openMyPop('group.html?alert=1'+(q||'')); return true; }
    if(fallback){ fallback(); return true; } }catch(_){} return false; };
  const show = (fallback, count, key, text, q) => {   // q = 알림 창 주소에 덧붙임 (2026-12-02 · 시각 알림은 '&only=그 과업들' — 그 과업만 보임)
    if(typeof SY_TEAM!=='undefined' && SY_TEAM.noMy()) return;   // 관리자 계정에서는 과업 알림 창을 띄우지 않음 — 나의 할일이 없음 (2026-12-16)
    if(mobile()){ const k=key||keyNow(); if(!k || seen(k)) return;
      try{ const D=topWin().document; if(D.readyState==='loading'){ if(!domWait){ domWait=true; D.addEventListener('DOMContentLoaded', ()=>{ domWait=false; show(fallback, count, key, text, q); }, {once:true}); } return; } }catch(_){}   // 창 틀(js/menu.js)은 화면 맨 끝에 읽힘 — 다 읽은 뒤에
      if(inPage(fallback, q)) mark(k); return; }
    const k=key||keyNow(); if(!k || seen(k) || (pend && pend.keys.includes(k))) return;
    const quiet=!userActive();   // 사람이 누르지 않은 때 연 결과만 「팝업 허용 여부」로 적음
    if(openWin(null, pend ? '' : q)){ if(quiet) setPop(true); mark(k); if(pend){ pend.keys.forEach(mark); disarm(); } return; }
    if(quiet) setPop(false);
    const only=onlyOf(q);
    if(pend){ pend.keys.push(k); pend.only = pend.only && only ? [...new Set([...pend.only, ...only])] : null;   // 전체 알림이 하나라도 섞이면 전체
      if(!only || pend.only) pend.fallback=fallback; }
    else { pend={keys:[k], only, fallback}; armed=true; docs().forEach(d=>d.addEventListener('click', go, true)); } };
  const docs = () => { const a=[document]; try{ if(window.top!==window && window.top.document) a.push(window.top.document); }catch(_){} return a; };   // 첫 화면의 보이지 않는 과업 계산 창: 바깥 화면을 누를 때
  const disarm = () => { docs().forEach(d=>{ try{ d.removeEventListener('click', go, true); }catch(_){} }); pend=null; armed=false; };
  const go = e => { const p=pend; if(!p) return;
    if(e && e.target && e.target.closest && e.target.closest('#syPopGuide,.sy-popbar')) return;   // 허용 안내를 누를 때는 알림 창을 열지 않음
    disarm();
    try{ const ks=p.keys.filter(x=>!seen(x)); if(!ks.length) return;   // 그사이 다른 탭이 띄웠으면 또 띄우지 않음
      const q=p.only ? '&only='+encodeURIComponent(p.only.join(',')) : '', v=e && e.view, ok = openWin(v, q) || (v!==window && openWin(null, q)) || (v!==topWin() && openWin(topWin(), q));
      ks.forEach(mark); if(!ok && p.fallback) p.fallback(); }catch(_){} };
  const LS='sy_alert_times', DEF=[480,660,780,1020];
  const clean = a => [...new Set((a||[]).map(Number).filter(n=>Number.isFinite(n) && n>=0 && n<1440))].sort((x,y)=>x-y);
  const times = () => { try{ const a=JSON.parse(localStorage.getItem(LS)||'null'); if(Array.isArray(a)) return clean(a); }catch(_){} return DEF.slice(); };
  const set = a => { const L=clean(a); try{ localStorage.setItem(LS, JSON.stringify(L)); }catch(_){} return L; };
  const hm = n => `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
  const say = n => { const h=Math.floor(n/60), m=n%60, ap=h<12?'오전':'오후', hh=h%12||12; return `${ap} ${hh}시${m?` ${m}분`:''}`; };
  const label = (L=times()) => L.length ? L.map(say).join(' · ') : '알림 끔';
  // 지금 시각이 지난 마지막 알림 시각의 이름 (예전 기록과 같게 정시는 「8」, 그 밖은 분 「510」) · 없으면 null
  const slot = d => { const m=d.getHours()*60+d.getMinutes(), t=times().filter(x=>m>=x).pop(); return t==null ? null : String(t%60 ? t : t/60); };
  // 과업 시각 알림 (2026-12-01 · 나의 할일 설정 「시각 알림」): 시각을 넣은 과업을 그 시각 몇 분 전에 알림 — 사람마다 하나 (0 = 정각) · 이 컴퓨터(sy_alert_lead) + 공유 기록(내 개인업무목록 줄의 alertLead)
  const LEAD_LS='sy_alert_lead', LEAD_DEF=10, LEADS=[0,5,10,15,30,60];
  const lead = () => { try{ const v=localStorage.getItem(LEAD_LS); if(v!=null && LEADS.includes(+v)) return +v; }catch(_){} return LEAD_DEF; };
  const setLead = v => { v=LEADS.includes(+v) ? +v : LEAD_DEF; try{ localStorage.setItem(LEAD_LS, String(v)); }catch(_){} return v; };
  const leadSay = v => v ? (v>=60 ? `${v/60}시간 전` : `${v}분 전`) : '정각';
  // 그 과업의 알림을 띄울 때가 됐나: day = 그 과업의 날(오늘이어야) · time = 'HH:MM' · 이미 지난 시각도 (안 끝냈으면) 한 번
  const timedDue = (day, time, now=new Date()) => { const t=/^(\d\d):(\d\d)$/.exec(time||''); if(!t) return false; const today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
    return day===today && now.getHours()*60+now.getMinutes() >= (+t[1])*60+(+t[2])-lead(); };
  // 시각이 지난 뒤 다시 알림 (2026-12-04 · 운영팀 「알림 시각이 지난 후에는 10분 단위로 · 개인이 설정 · 나의 할일 설정에」): 안 끝낸 과업은 그 시각부터 정한 간격마다 다시 (0 = 다시 안 함)
  //  사람마다 하나 · 이 컴퓨터(sy_alert_again) + 공유 기록(내 개인업무목록 줄의 alertAgain) · timedRep = 그 시각에서 간격이 몇 번 지났나(0 = 아직) — 알림 기록 이름 「…@시각#번」(js/group/15-lock-popups.js timedKey)
  const AGAIN_LS='sy_alert_again', AGAIN_DEF=10, AGAINS=[0,5,10,15,20,30,60];
  const again = () => { try{ const v=localStorage.getItem(AGAIN_LS); if(v!=null && AGAINS.includes(+v)) return +v; }catch(_){} return AGAIN_DEF; };
  const setAgain = v => { v=AGAINS.includes(+v) ? +v : AGAIN_DEF; try{ localStorage.setItem(AGAIN_LS, String(v)); }catch(_){} return v; };
  const againSay = v => v ? (v>=60 ? `${v/60}시간마다` : `${v}분마다`) : '다시 안 함';
  const timedRep = (time, now=new Date()) => { const t=/^(\d\d):(\d\d)$/.exec(time||''), a=again(); if(!t || !a) return 0; const d=now.getHours()*60+now.getMinutes()-((+t[1])*60+(+t[2])); return d>0 ? Math.floor(d/a) : 0; };
  const openWin = (from, q) => { let w=null; try{ w=(from||window).open(new URL('group.html?alert=1'+(q||''), location.href).href, 'sy_alert', 'width=760,height=560,resizable=yes,scrollbars=yes'); }catch(_){} if(w){ try{ w.focus(); }catch(_){} } return !!w; };
  // 내가 맡은 고객 견적 요청 (나의 할일 메인의 「고객 견적 요청」과 같은 기준 · 단체 화면이 받아 이 브라우저에 적어 둔 것 sy_my_quotereq)
  const quoteReqs = me => { try{ const q=JSON.parse(localStorage.getItem('sy_my_quotereq')||'null')||{}; return me && (!(q.owners||[]).length || q.owners.includes(me)) ? (q.items||[]) : []; }catch(_){ return []; } };
  return Object.freeze({ DEF, times, set, hm, say, label, slot, openWin, show, keyNow, seen, mark, quoteReqs, guide, mobile, popState, popCheck, popCheckSoon, LEADS, lead, setLead, leadSay, timedDue, AGAINS, again, setAgain, againSay, timedRep });
})();
