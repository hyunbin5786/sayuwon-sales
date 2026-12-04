// ===== 하루 한 번만 하는 작업 (2026-11-24): 예약 현황 공유(status.html) · 네이버 예약 → 전산 이관(naver.html) =====
// 같은 날 두 사람이 따로 하면 안 되는 작업. 누가 일을 시작하면(엑셀을 넣거나 텍스트를 정리하면) 「오늘 · 이름 · 시각」을 공유 기록에 남기고,
// 같은 날 다른 사람이 그 화면을 열면 경고 팝업 → 「메뉴로」 또는 「무시하고 시작하기」(오류가 있어 다시 해야 할 때)
// 저장: 공유 기록(calls) 작업마다 한 줄 — id dailystatus · dailynaver, 통화 구분 「하루작업」, 수정 기록 칸 = {date(오늘 · 한국 날짜), uses:[{name, emp, at, what}]}
//   날이 바뀌면 그 줄을 새로 씀 (줄이 늘지 않음 · 서버 고칠 것 없음)
// 쓰는 법: syDaily.guard('naver', '네이버 예약 → 사유원 전산 이관') — 화면을 열 때 / syDaily.mark('naver', '엑셀 넣음') — 일을 시작할 때 (한 화면에서 처음 한 번만 올림)
window.syDaily = (function(){
  const TYPE='하루작업', idOf = t => 'daily' + t;
  const today = () => { const d=new Date(Date.now()+9*3600e3); return d.toISOString().slice(0,10); };   // 한국 날짜
  const norm = v => String(v||'').replace(/\s+/g,'').toUpperCase();
  const me = () => SY.user() || {};
  const esc = SY.esc;
  async function read(task){   // 오늘 쓴 사람들 [{name, emp, at, what}]
    const j=await SY.list(), it=(j.items||[]).find(x=>x.id===idOf(task) && !x.deleted);
    let h=null; try{ h=JSON.parse((it && it.history)||'null'); }catch(_){}
    return { item:it||null, uses: h && h.date===today() && Array.isArray(h.uses) ? h.uses : [] };
  }
  const marked = {};
  async function mark(task, what){
    if(marked[task] || !SY.user()) return; marked[task]=true;
    try{ const {item, uses}=await read(task), u=me(), now=new Date().toISOString();
      const list=[...uses, {name:u.name||'', emp:u.emp||'', at:now, what:String(what||'').slice(0,40)}].slice(-30);
      await SY.call({action:'put', item:{...(item||{}), id:idOf(task), callType:TYPE, saved:(item && item.saved)||now, takenBy:u.name||'', owner:u.name||'',
        summary:`하루 한 번 작업 · ${task} · ${today()} · ${list.length}번`, history:JSON.stringify({date:today(), uses:list})}});
      setTimeout(()=>syncTasks(null), 300);   // 담당의 나의 할일 「운영」도 완료로 (2026-12-04)
    }catch(e){ marked[task]=false; console.warn('하루 작업 기록을 남기지 못함', e); }
  }
  const hm = iso => { const d=new Date(iso); return `${d.getHours()<12?'오전':'오후'} ${((d.getHours()+11)%12)+1}:${String(d.getMinutes()).padStart(2,'0')}`; };
  function popup(label, others){
    const byName={}; others.forEach(x=>{ (byName[x.name||'(이름 없음)'] ||= []).push(x); });
    const lines=Object.entries(byName).map(([n, xs])=>`<li><b>${esc(n)}</b> 님 · ${xs.map(x=>esc(hm(x.at))+(x.what?` (${esc(x.what)})`:'')).join(' · ')}</li>`).join('');
    const o=document.createElement('div'); o.className='dg-wrap';
    o.innerHTML=`<style>.dg-wrap{position:fixed;inset:0;z-index:200;background:var(--overlay-55);display:flex;align-items:center;justify-content:center;padding:16px}
      .dg-box{background:var(--white);border-radius:var(--r-14);max-width:460px;width:100%;padding:22px 22px 18px;box-shadow:0 10px 40px var(--black-a25);font-size:var(--fs-15);line-height:1.6;color:var(--ink)}
      .dg-box h2{margin:0 0 10px;font-size:var(--fs-19);color:var(--alert)}.dg-box ul{margin:8px 0 12px;padding-left:20px}.dg-box p{margin:0 0 8px}
      .dg-btns{display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap}
      .dg-btns .btn{background:var(--white);border:1px solid var(--line);color:var(--ink);font-family:var(--sans);cursor:pointer}.dg-btns .btn.primary{background:var(--pine);border-color:var(--pine);color:var(--white);font-weight:700}</style>
      <div class="dg-box" role="dialog" aria-modal="true"><h2>⚠ 오늘 이미 다른 분이 한 작업입니다</h2>
      <p><b>${esc(label)}</b>은(는) 하루에 한 번만 해야 합니다 (두 번 하면 중복으로 들어감).</p>
      <p>오늘 한 사람</p><ul>${lines}</ul>
      <p>먼저 그분께 확인해 주세요. 오류가 있어 다시 해야 한다면 「무시하고 시작하기」를 누르세요.</p>
      <div class="dg-btns"><button type="button" class="btn primary" data-dg="menu">메뉴로</button><button type="button" class="btn" data-dg="go">무시하고 시작하기</button></div></div>`;
    o.addEventListener('click', e=>{ const b=e.target.closest('[data-dg]'); if(!b) return; if(b.dataset.dg==='menu'){ location.href='./'; return; } o.remove(); });
    document.body.appendChild(o); setTimeout(()=>o.querySelector('[data-dg="menu"]').focus(), 0);
  }
  async function guard(task, label){
    if(!SY.user()) return;
    try{ const {uses}=await read(task), my=norm(me().emp), others=uses.filter(x=>norm(x.emp)!==my);
      if(others.length) popup(label, others);
    }catch(e){ console.warn('하루 작업 확인을 못 함', e); }
  }
  // ===== 아침 공통 업무 · 마감 팝업 (2026-12-04 운영팀 「8시30분까지 한 사람이 없으면 공통업무에 · 마감은 오전 9시 · 각 창에 담당자 · 그 때까지 안 하면 바로 팝업 · 각 페이지 알림 설정에」) =====
  //  「했다」 = 그날 위 하루 작업 기록(dailystatus · dailynaver)에 한 사람이 있음 (엑셀을 넣거나 텍스트를 정리한 때 · mark)
  //  설정 = 공통 업무 설정 줄 commondb 의 rules id 'dstatus' · 'dnaver' {on, owner(쉼표 글 · 여러 명), from(공통 업무에 띄울 시각), due(마감 시각), pop(마감 팝업)} — js/commonmgr.js CM_SYS 와 같은 줄
  //   ① 첫 화면 공통 업무: 켜져 있고 오늘 from 이 지났는데 아무도 안 했으면 (js/portal.js commonExtra · state) · 하면 빠짐 · 누르면 그 화면
  //   ② 팝업: 오늘 due 가 지났는데 아무도 안 했으면 — 담당이 있으면 담당에게만 · 없으면 그때 화면을 연 모두에게 · 이 브라우저에서 하루 한 번 (아래 tick · js/menu.js 가 모든 화면에 이 파일을 읽힘)
  //   ③ 고치는 곳: 그 화면 머리줄 「알림 관리」(alerts) · 첫 화면 공통 업무 「관리」의 켜기 · 이름 · 담당
  const JOBS = { status:{cm:'dstatus', label:'예약 현황 공유', href:'status.html'}, naver:{cm:'dnaver', label:'네이버 → 사유원 전산 이관', href:'naver.html'} };
  const DEF = {from:'08:30', due:'09:00'}, CMID='commondb', CMTYPE='공통업무설정';
  const histOf = (items, id) => { const it=(items||[]).find(x=>x.id===id && !x.deleted); try{ return JSON.parse((it && it.history)||'null'); }catch(_){ return null; } };
  const ymdLocal = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const hmLocal = d => `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  function rule(items, task){ const J=JOBS[task], h=histOf(items, CMID)||{}, r=(Array.isArray(h.rules)?h.rules:[]).find(x=>x && x.id===J.cm)||{};
    return {on:r.on!==false && !r.removed, owner:SY.names(r.owner).join(', '), from:SY.timeOk(r.from)||DEF.from, due:SY.timeOk(r.due)||DEF.due, pop:r.pop!==false, title:String(r.title||'').trim()||J.label}; }
  function doneOn(items, task, day){ const h=histOf(items, idOf(task)); return !!(h && h.date===day && Array.isArray(h.uses) && h.uses.length); }
  //  state(목록, 'status', 지금) → {show(공통 업무에), late(마감 지남), done, rule}
  function state(items, task, at){ const d=at||new Date(), day=ymdLocal(d), hm=hmLocal(d), R=rule(items, task), done=doneOn(items, task, day);
    return {day, done, rule:R, show:R.on && !done && hm>=R.from, late:R.on && !done && hm>=R.due}; }

  // ---------- 마감 팝업 ----------
  const SEEN='sy_dpop', seenGet = () => SY.readJSON(SEEN, {}), seenHas = k => !!seenGet()[k];
  const seenPut = k => { const o=seenGet(), day=k.split('|')[0]; Object.keys(o).forEach(x=>{ if(x.split('|')[0]!==day) delete o[x]; }); o[k]=1; SY.writeJSON(SEEN, o); };
  const goHref = h => (/\/document\//.test(location.pathname) ? '../' : '') + h;
  //  2026-12-04 바뀜 — 운영팀 「화면 안에 띄우지 말고 따로 분리된 창으로 · 오늘 마감 팝업처럼 PC 에만 · 모바일에서 띄울 필요 없어」
  //  = PC 는 따로 뜨는 창(창 이름 sy_dpop · 과업 알림 창 SY_ALERT.openWin 과 같은 방식) · 브라우저가 막으면 그 화면을 처음 누를 때 엶 · 휴대폰(손가락 기기 · 맨 바깥 창 폭 700 아래)은 띄우지 않음
  const mobile = () => { try{ return navigator.maxTouchPoints>0 && window.top.innerWidth<700; }catch(_){ return false; } };
  const cssHref = n => { const l=document.querySelector(`link[href*="css/${n}.css"]`); return l ? l.href : ''; };
  function popWin(list){
    let w=null; try{ w=window.open('', 'sy_dpop', 'width=480,height='+(150+list.length*70)+',resizable=yes,scrollbars=yes'); }catch(_){} if(!w) return false;
    const D=w.document, css=['tokens','menu'].map(cssHref).filter(Boolean).map(h=>`<link rel="stylesheet" href="${esc(h)}">`).join('');
    D.open(); D.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>마감 시각이 지났습니다 · 사유원</title>${css}
      <style>body{margin:0;padding:18px;background:var(--card);color:var(--ink);font-family:var(--sans)}.dgp-h{display:flex;align-items:center;gap:10px;margin:0 0 12px}
      .dgp-h h1{flex:1;margin:0;font:600 var(--fs-17) var(--serif);color:var(--alert)}
      ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}li{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--line);border-radius:var(--r-8);background:var(--card-2)}
      li span{flex:1;min-width:0;font-size:var(--fs-14)}li small{display:block;color:var(--muted);font-size:var(--fs-12)}</style></head><body>
      <div class="dgp-h"><h1>마감 시각이 지났습니다</h1><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button></div>
      <ul>${list.map(x=>`<li><span><b>${esc(x.rule.title)}</b><small>오늘 ${esc(x.rule.due)} 마감 · 아직 아무도 하지 않음</small></span><button type="button" class="btn primary" data-dgpgo="${esc(JOBS[x.task].href)}">열기</button></li>`).join('')}</ul></body></html>`);
    D.close();
    D.addEventListener('click', e=>{ const g=e.target.closest('[data-dgpgo]'); if(g){ const h=g.dataset.dgpgo; try{ if(!location.pathname.endsWith('/'+h)) location.href=goHref(h); window.focus(); }catch(_){} w.close(); return; } if(e.target.closest('.win-x')) w.close(); });
    D.addEventListener('keydown', e=>{ if(e.key==='Escape') w.close(); });
    try{ w.focus(); }catch(_){} return true;
  }
  let waitList=null;   // 브라우저가 창을 막았을 때 — 그 화면을 처음 누를 때 엶
  const onClick = () => { const L=waitList; waitList=null; document.removeEventListener('click', onClick, true); if(!L) return; const left=L.filter(x=>!seenHas(`${x.day}|${x.task}`)); if(left.length && popWin(left)) left.forEach(x=>seenPut(`${x.day}|${x.task}`)); };
  function popShow(L){
    if(popWin(L)){ L.forEach(x=>seenPut(`${x.day}|${x.task}`)); return; }
    if(!waitList) document.addEventListener('click', onClick, true);
    waitList=[...(waitList||[]).filter(a=>!L.some(b=>b.task===a.task)), ...L];
  }
  let ticking=false;
  async function tick(){
    const u=SY.user(); if(ticking || !u || !u.name || document.hidden) return; ticking=true;
    try{ const now=new Date(), want = items => Object.keys(JOBS).map(task=>({task, ...state(items, task, now)})).filter(x=>x.late && x.rule.pop && !seenHas(`${x.day}|${x.task}`) && (!SY.names(x.rule.owner).length || SY.names(x.rule.owner).includes(u.name)));
      let items=await SY.listCached(); await syncTasks(items); if(mobile()) return; if(items && !want(items).length) return;   // 이 브라우저의 사본으로 먼저 보고 · 띄울 것이 있어 보일 때만 서버에서 다시 받아 확인
      const j=await SY.list(); items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]);
      const L=want(items); if(!L.length) return; popShow(L); }
    catch(_){ }
    finally{ ticking=false; }
  }
  const quiet = window.top!==window || /[?&](alert=1|engine=|my=1)/.test(location.search);   // 나의 할일 팝업 안 · 알림 창 · 과업 계산 창에서는 띄우지 않음
  if(!quiet && !window.__syDailyTick){ window.__syDailyTick=1; setTimeout(tick, 4000); setInterval(tick, 60e3); document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) setTimeout(tick, 800); }); }

  // ---------- 그 화면 머리줄 「알림 관리」 (설정 창 모듈 · 헌법 열둘) ----------
  async function putRule(task, fn){
    const J=JOBS[task], j=await SY.list(), items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]), it=items.find(x=>x.id===CMID && !x.deleted);
    const h=histOf(items, CMID)||{}, rules=(Array.isArray(h.rules)?h.rules:[]).map(r=>({...r})), i=rules.findIndex(r=>r && r.id===J.cm), nr=fn({...(i>=0 ? rules[i] : {id:J.cm, sys:1})});
    if(i>=0) rules[i]=nr; else rules.push(nr);
    const me=(SY.user()||{}).name||'', now=new Date().toISOString(), what=`${J.label} 알림 ${nr.on!==false?'켜짐':'꺼짐'} · ${nr.from||DEF.from} 공통 업무 · ${nr.due||DEF.due} 마감 · 팝업 ${nr.pop!==false?'켬':'끔'} · 담당 ${nr.owner||'없음'} (${J.label} 화면)`;
    const next={...h, rules, log:[...(Array.isArray(h.log)?h.log:[]), {at:now, by:me, what}].slice(-200)};
    const item={...(it||{}), id:CMID, callType:(it && it.callType)||CMTYPE, saved:(it && it.saved)||now, takenBy:(it && it.takenBy)||me, owner:'', summary:`공통 업무 알림 · ${what}`.slice(0,120), history:JSON.stringify(next)};
    await SY.call({action:'put', item}); try{ SY.live.post({t:'put', item}); }catch(_){}
  }

  // ---------- 담당의 나의 할일 「운영」 (2026-12-04 운영팀 「담당자가 정해지면 담당자의 개인 할일에 운영이라는 구분으로 · 나의 할일에서도 초록 단추로 들어가게」) ----------
  //  그날 한 줄: id 'dly'+일+YYYYMMDD · 통화 구분 「개인업무」 · d = {title, repeat:'none', due:오늘, owner(s), list:'운영', link:{href, src}} → 나의 할일 「운영」 구분 · 그 화면 이름 초록 단추(헌법 여덟 · js/mytask.js)
  //  켜져 있고 담당이 있으면 만듦(담당 본인 브라우저 · 머리줄에서 담당을 고른 때) · 담당 · 마감이 바뀌면 고침 · 그날 누가 하면(mark) 완료 · 꺼지거나 담당을 빼면(아직 안 끝났을 때) 지움 표시
  //  만든 줄을 담당이 나의 할일에서 지우면 그 브라우저는 그날 다시 만들지 않음(localStorage sy_dtask)
  const CAT=SY_AUTO.listOf('dstatus'), SRC={status:'예약 현황 공유', naver:'네이버 이관'}, MADE='sy_dtask';
  const taskId = (task, day) => `dly${task}${day.replace(/-/g,'')}`;
  const madeHas = k => !!SY.readJSON(MADE, {})[k];
  const madePut = k => { const o=SY.readJSON(MADE, {}), day=k.split('|')[0]; Object.keys(o).forEach(x=>{ if(x.split('|')[0]!==day) delete o[x]; }); o[k]=1; SY.writeJSON(MADE, o); };
  //  할 일 하나를 정함 → null(그대로) · {del:id} · {item}
  function taskPlan(items, task, day, force){
    const J=JOBS[task], R=rule(items, task), own=SY.names(R.owner), id=taskId(task, day), it=(items||[]).find(x=>x.id===id && !x.deleted);
    const h=histOf(items, id)||{}, d=h.d||{}, dn=(d.done||{})[day];
    if(!R.on || !own.length) return it && !dn ? {del:id} : null;
    const me=(SY.user()||{}).name||'';
    if(!it && (doneOn(items, task, day) || (!force && (!own.includes(me) || madeHas(`${day}|${task}`))))) return null;
    const nd={...d, title:`${R.title} · ${R.due} 마감`, repeat:'none', due:day, list:CAT, link:{href:J.href, src:SRC[task]}, memo:d.memo||'', subs:Array.isArray(d.subs)?d.subs:[]};
    if(d.autoTime==null || (d.time||"")===d.autoTime){ nd.time=R.from; nd.autoTime=R.from; }   // 시각 = 알림 관리의 「공통 업무」 시각(처음 08:30 · 2026-12-04 운영팀 「나의 할일에 들어갈 때 8시 30분이라고 시간이 입력되게」) · 담당이 나의 할일에서 시각을 바꾸거나 뺐으면 그대로 둠(autoTime 과 다를 때)
    SY.setOwners(nd, own);
    if(!dn && doneOn(items, task, day)){ const u=(histOf(items, idOf(task)).uses||[])[0]||{}; nd.done={...(d.done||{}), [day]:{at:u.at||new Date().toISOString(), by:u.name||''}}; }
    if(it && JSON.stringify(nd)===JSON.stringify(d)) return null;
    const now=new Date().toISOString(), what = !it ? `${J.label} 담당 업무 만듦 · 담당 ${own.join(', ')}` : nd.done && !dn ? `${J.label} 오늘 한 사람이 있어 완료` : `${J.label} 담당 · 마감 맞춤 · 담당 ${own.join(', ')}`;
    return {item:{...(it||{}), id, callType:'개인업무', saved:(it && it.saved)||now, takenBy:(it && it.takenBy)||me, owner:nd.owner, summary:`${nd.title} · 반복 없음`.slice(0,120),
      history:JSON.stringify({...h, kind:'task', d:nd, log:[...(Array.isArray(h.log)?h.log:[]), {at:now, by:me, what}].slice(-60)})}};
  }
  const plans = (items, day, force) => Object.keys(JOBS).map(task=>({task, p:taskPlan(items, task, day, force===task)})).filter(x=>x.p);
  let syncing=false;
  async function syncTasks(items, force){   // items = 이 브라우저의 사본(있으면) — 할 것이 있어 보일 때만 서버에서 다시 받아 확인하고 씀
    if(syncing || !SY.user()) return; const day=ymdLocal(new Date());
    if(items && !plans(items, day, force).length) return; syncing=true;
    try{ const j=await SY.list(), fresh=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]);
      for(const {task, p} of plans(fresh, day, force)){
        if(p.del){ await SY.call({action:'del', id:p.del}); try{ SY.live.post({t:'del', id:p.del}); }catch(_){} continue; }
        await SY.call({action:'put', item:p.item}); try{ SY.live.post({t:'put', item:p.item}); }catch(_){} madePut(`${day}|${task}`);
      } }
    catch(e){ console.warn('담당 업무를 맞추지 못함', e); }
    finally{ syncing=false; }
  }
  function alerts(task){
    const J=JOBS[task], hd=document.querySelector('header'); if(!J || !hd || !SY.user()) return;
    const b=document.createElement('button'); b.type='button'; b.className='sy-albtn'; b.textContent='알림 관리'; b.title=`${J.label} 알림 · 공통 업무 · 마감 팝업 · 담당`;
    const meEl=hd.querySelector('.me, .sys-me'); if(meEl) meEl.after(b); else hd.appendChild(b);
    let D=null, base='', names=[], W=null, own=[];
    // 머리줄 「담당 · 이름 ▾」 — 바로 보이고 바로 고침 (2026-12-04 운영팀 「설정에 넣어두면 모를 듯 · 헤더에서 바로」) · 고르면 곧바로 저장 + 담당의 나의 할일 「운영」을 맞춤
    const ownLab = () => '담당 · '+(own.length ? own[0]+(own.length>1 ? ` 외 ${own.length-1}` : '') : '없음');
    const paintOwn = () => { const old=hd.querySelector('[data-dghown]'), t=document.createElement('template');
      t.innerHTML=SY.whoBtn({sel:own, names, def:'없음', attrs:`data-dghown="${task}"`, cls:'sy-albtn dg-own', title:own.length ? `${J.label} 담당: ${own.join(', ')}` : `${J.label} 담당 고르기`});
      const x=t.content.firstElementChild; x.textContent=ownLab(); if(old) old.replaceWith(x); else b.before(x); };
    paintOwn();
    (async()=>{ try{ const [items, m]=await Promise.all([SY.listCached().then(c=>c || SY.list().then(j=>j.items||[])), SY.callRaw({action:'members'}).catch(()=>null)]);
      names=m && m.ok ? (m.members||[]).map(x=>String(x.name||'').trim()).filter(Boolean).sort((a,c)=>a.localeCompare(c,'ko')) : [];
      own=SY.names(rule(items, task).owner); paintOwn(); }catch(_){ } })();
    document.addEventListener('sy-who', async e=>{ if(e.detail.ds.dghown!==task) return; const prev=own, next=SY.names(e.detail.list);
      if(next.join(',')===prev.join(',')) return; own=next; paintOwn();
      try{ await putRule(task, r=>({...r, owner:next.join(', ')})); SY.toast(next.length ? `담당: ${next.join(', ')}` : '담당을 뺐습니다.'); await syncTasks(null, task); }
      catch(x){ own=prev; paintOwn(); SY.toast('담당을 저장하지 못했습니다: '+(x.code||x.message||x)); } });
    const snap = () => JSON.stringify(D);
    const dirty = () => { const s=document.getElementById('dgSave'); if(s) s.classList.toggle('dirty', snap()!==base); };
    const paint = () => { const S=W.sec('set'); if(!S) return;
      S.querySelector('[data-dg="body"]').innerHTML =
        `<label class="dga-row"><input type="checkbox" data-dgf="on"${D.on?' checked':''}> <span>알림 켜기</span></label>`
        + `<div class="dga-row"><span class="dga-k">공통 업무</span>${SY.timeBtn(D.from, 'data-dgt="from" data-ttitle="공통 업무에 띄울 시각" title="공통 업무에 띄울 시각" aria-label="공통 업무에 띄울 시각 '+D.from+'"')}<span class="dga-v">부터</span></div>`
        + `<div class="dga-row"><span class="dga-k">마감</span>${SY.timeBtn(D.due, 'data-dgt="due" data-ttitle="마감 시각" title="마감 시각" aria-label="마감 시각 '+D.due+'"')}</div>`
        + `<label class="dga-row"><input type="checkbox" data-dgf="pop"${D.pop?' checked':''}> <span>마감까지 안 하면 팝업</span></label>`
        + `<p class="dga-err" data-dg="err" hidden></p>`;
      dirty(); };
    const help = () => { const R=D||{from:DEF.from, due:DEF.due};
      return `<p><b>${esc(J.label)}</b>은(는) 매일 아침 한 사람이 합니다.</p><ul><li><b>${esc(R.from)}</b>이 되도록 아무도 안 했으면 첫 화면 「공통 업무」에 뜹니다 (마감 그날 ${esc(R.due)}).</li>`
        + `<li>누가 이 화면에서 엑셀을 넣거나 정리하면 「했다」로 보고 공통 업무에서 빠집니다.</li><li><b>${esc(R.due)}</b>까지 아무도 안 했으면 따로 뜨는 알림 창이 뜹니다(컴퓨터에서만) — 담당이 있으면 담당에게, 없으면 그때 화면을 연 모두에게 (하루 한 번).</li>`
        + `<li>담당은 머리줄 「담당」에서 고릅니다. 담당이 있으면 그날 담당의 나의 할일 「${CAT}」 구분에 들어가고, 누가 하면 완료됩니다.</li></ul>`; };
    W = SY.settings({id:'dgAlWin', alerts:'d'+task, title:`알림 관리 · ${J.label}`, top:'<button type="button" class="btn primary" id="dgSave">저장</button>',
      sections:[{key:'set', label:'아침 알림', html:`<style>#dgAlWin .sy-setwin{--set-w:520px;--set-h:auto}.dga-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-height:var(--field-h);margin:0 0 10px;font-size:var(--fs-13)}
        .dga-k{min-width:64px;color:var(--muted)}.dga-v{color:var(--muted)}.dga-row .timepick{min-height:var(--field-h)}.dga-err{color:var(--alert);font-size:var(--fs-13);margin:6px 0 0}</style><div data-dg="body"></div>`}]});
    { const t=W.win.querySelector('.sy-setttl'); t.classList.add('sy-ttl'); t.innerHTML=`<span>${esc(`알림 관리 · ${J.label}`)}</span><button type="button" class="sy-help" aria-label="아침 알림 설명">?</button><span class="sy-acats">${SY_AUTO.tag('d'+task)}</span>`; SY.help(t.querySelector('.sy-help'), help); }
    W.body.addEventListener('change', e=>{ const f=e.target.dataset.dgf; if(!f || !D) return; D[f]=e.target.checked; dirty(); });
    document.addEventListener('sy-time', e=>{ const k=e.detail.ds && e.detail.ds.dgt; if(!k || !D) return; D[k]=SY.timeOk(e.detail.time)||DEF[k]; if(D.from>D.due) D.from=D.due; paint(); });
    W.root.addEventListener('click', async e=>{ if(!e.target.closest('#dgSave') || !D) return; const s=e.target.closest('#dgSave'), er=W.body.querySelector('[data-dg="err"]');
      if(snap()===base){ W.close(); return; } s.disabled=true;
      try{ const v={...D}; await putRule(task, r=>({...r, on:v.on, from:v.from, due:v.due, pop:v.pop})); await syncTasks(null); base=snap(); dirty(); W.close(); SY.toast('저장했습니다.'); }
      catch(x){ if(er){ er.hidden=false; er.textContent='저장하지 못했습니다: '+(x.code||x.message||x); } }
      finally{ s.disabled=false; } });
    b.addEventListener('click', async ()=>{ b.disabled=true;
      try{ const [j, m]=await Promise.all([SY.list(), SY.callRaw({action:'members'}).catch(()=>null)]), items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]), R=rule(items, task);
        names=m && m.ok ? (m.members||[]).map(x=>String(x.name||'').trim()).filter(Boolean).sort((a,c)=>a.localeCompare(c,'ko')) : [];
        D={on:R.on, from:R.from, due:R.due, pop:R.pop}; own=SY.names(R.owner); paintOwn(); base=snap(); paint(); W.open('set'); }
      catch(x){ SY.toast('불러오지 못했습니다. 잠시 뒤 다시 눌러 주세요.'); }
      finally{ b.disabled=false; } });
  }
  return { guard, mark, read, JOBS, DEF, rule, state, doneOn, alerts, tick };
})();
