// ▣ js/att/03-state-late.js — 근무 상태(출장 · 외근 · 반차 · 휴가) · 늦은 접속 출근 확인
  // ---------- 근무 상태 (2026-12-17 운영팀 「헤더의 출근 버튼을 눌러서 출장이랑 오전반차 이런 거 다 신청」 → 같은 날 「당일 것만 · 휴무 변경할 수 있는 것 · 근무표 이름 누르면 뜨는 창처럼」) ----------
  //  내 근태 창 · 고른 날 하루만 · 근무표 이름표 창(js/work/04 chipOpen)과 같은 「근무 상태」: 근무 · 출장 · 휴무 · 연차 · 반차 …
  //   저장 = 휴가 줄 lv{…}(통화 구분 「휴가」 · 그날 걸친 휴가가 있으면 그 줄을 고침 · 여러 날이면 그 휴가 전체) / 휴무 ↔ 근무 = 그 달 근무표 줄(work{YYYYMM}{팀})의 그날 칸에서 나를 빼거나 내 기본 구분으로 넣음 + 수정 기록
  //   (기본 구분 = 근무표 규칙의 그 요일 → 규칙의 기본 구분 → 근무 기본 · 근무일정표 chipHome 과 같은 순서) · 확정된 근무표면 사유 「근태 창에서 본인이 바꿈」
  //   근무 시각(출근 · 퇴근)을 그날만 바꾸는 것은 근무일정표에서 · 관리자 계정은 없음
  const OFFK='휴무', LV_KINDS=['출장', ...((typeof OPS_LV_KINDS!=='undefined' ? OPS_LV_KINDS : ['연차', '오전 반차', '오후 반차', '반반차', '대체 휴무', '병가', '경조 휴가', '기타']).filter(k=>k!=='출장'))];
  const lvRange=x=>x.d2 && x.d2!==x.d1 ? `${dlab(x.d1)} ~ ${dlab(x.d2)}` : dlab(x.d1);
  const myLv=d=>{ for(const it of items){ if(!it || it.deleted || it.callType!=='휴가') continue; let h=null; try{ h=JSON.parse(it.history||'null'); }catch(_){}
      if(!h || h.cancel || h.name!==ME || !h.d1) continue; const d2=h.d2 && h.d2>=h.d1 ? h.d2 : h.d1; if(h.d1<=d && d<=d2) return {...h, id:it.id, d2}; } return null; };
  const wRows=d=>{ const pre='work'+d.slice(0,7).replace('-',''), R=[];
    items.forEach(it=>{ const id=String((it && it.id)||''); if(!it || it.deleted || !id.startsWith(pre)) return; const t=id.slice(pre.length); if(t && !/^t[a-z0-9]+$/.test(t)) return; let W=null; try{ W=JSON.parse(it.history||'null'); }catch(_){} if(W) R.push({it, W}); }); return R; };
  const posIn=(W, d)=>Object.entries(((W.cells||{})[d])||{}).filter(([, L])=>(L||[]).some(x=>x && x.s===ME)).map(([p])=>p);
  const schedOf=d=>wRows(d).filter(r=>posIn(r.W, d).length);
  const posNm=id=>{ const h=hist('workcfg'), P=typeof opsWorkPos==='function' ? opsWorkPos(h||{}) : []; return ((P||[]).find(p=>p.id===id)||{}).name||'근무'; };
  let st0='', lvCur=null;
  function lvPaint(mine){ const box=q('#attLv'); box.hidden = !mine || isAdm(); if(box.hidden) return; const d=cur.d, D=DEF(cur.name, d);
    lvCur=myLv(d); st0 = lvCur ? lvCur.kind : schedOf(d).length ? '' : OFFK;
    q('#attLvK').innerHTML=`<option value="">근무</option>${[...new Set(['출장', OFFK, ...LV_KINDS, ...(lvCur ? [lvCur.kind] : [])])].map(k=>`<option${k===st0 ? ' selected' : ''}>${esc(k)}</option>`).join('')}`;
    q('#attLvT1').innerHTML=SY.timeSel((lvCur && lvCur.t1)||'', {attrs:'data-attlvt="a"', label:'출장 시작 시각', def:D.in}); q('#attLvT2').innerHTML=SY.timeSel((lvCur && lvCur.t2)||'', {attrs:'data-attlvt="b"', label:'출장 끝 시각', def:D.out});
    q('#attLvMemo').value=(lvCur && lvCur.memo)||''; q('#attLvErr').textContent=''; lvSyncF(); }
  const lvSnap=()=>{ const k=q('#attLvK').value, lv=k && k!==OFFK; return JSON.stringify([k, lv ? q('#attLvMemo').value.trim() : '', k==='출장' ? SY.timeRead(q('[data-attlvt="a"]')) : '', k==='출장' ? SY.timeRead(q('[data-attlvt="b"]')) : '']); };
  let lvBase='';
  const lvSyncF=()=>{ const k=q('#attLvK').value, lv=!!k && k!==OFFK; q('#attLvTR').hidden = k!=='출장'; q('#attLvMR').hidden=!lv;
    const rng=lvCur && lvCur.d1!==lvCur.d2 && k===lvCur.kind; q('#attLvRng').hidden=!rng; q('#attLvRng').textContent = rng ? `${lvRange(lvCur)} 전체` : '';
    if(!lvBase || q('#attLvK').dataset.d!==cur.d){ q('#attLvK').dataset.d=cur.d; lvBase=lvSnap(); } q('#attLvGoR').hidden = lvSnap()===lvBase; };
  q('#attLv').addEventListener('change', lvSyncF); q('#attLvMemo').addEventListener('input', lvSyncF);
  const putItem=async item=>{ await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item}); const i=items.findIndex(x=>x.id===item.id); if(i>=0) items[i]=item; else items.push(item); };
  //  근무표 그날 칸에서 나를 빼기(off) · 넣기(on) — 줄마다 수정 기록 · 확정 뒤면 사유
  async function schedSet(d, on){ const at=new Date().toISOString(), dow=new Date(d+'T00:00').getDay();
    if(!on){ for(const {it, W} of schedOf(d)){ const P=posIn(W, d); P.forEach(p=>{ W.cells[d][p]=(W.cells[d][p]||[]).filter(x=>!(x && x.s===ME)); });
        W.log=[...(W.log||[]), {at, by:ME, what:`${ME} · ${dlab(d)} ${posNm(P[0])} → 휴무 (근태 창에서)`, ...((W.fixed || Object.keys(W.fixedT||{}).length) ? {reason:'근태 창에서 본인이 바꿈'} : {}), mv:{s:ME, fd:d, fp:P[0], td:d, tp:''}}].slice(-300);
        await putItem({...it, history:JSON.stringify(W)}); } return ''; }
    const R=wRows(d).filter(r=>(r.W.staff||[]).includes(ME)); if(!R.length) return '이달 근무표에 들어 있지 않아 근무로 넣을 수 없습니다. 근무일정표에서 넣어 주세요.';
    const {it, W}=R[0], r=(W.rules||{})[ME]||{}, wm=hist('workmem'), home=(r.by && r.by[dow]) || r.pos || (wm && wm.by && wm.by[ME] && wm.by[ME].pos) || '';
    if(!home) return '기본 구분이 없어 근무로 넣을 수 없습니다. 멤버관리에서 기본 구분을 정해 주세요.';
    W.cells=W.cells||{}; W.cells[d]=W.cells[d]||{}; const L=W.cells[d][home]=W.cells[d][home]||[]; if(!L.some(x=>x && x.s===ME)) L.push({s:ME});
    W.log=[...(W.log||[]), {at, by:ME, what:`${ME} · ${dlab(d)} 휴무 → ${posNm(home)} (근태 창에서)`, ...((W.fixed || Object.keys(W.fixedT||{}).length) ? {reason:'근태 창에서 본인이 바꿈'} : {}), mv:{s:ME, fd:d, fp:'', td:d, tp:home}}].slice(-300);
    await putItem({...it, history:JSON.stringify(W)}); return ''; }
  q('#attLvGo').onclick=async()=>{ const b=q('#attLvGo'), d=cur.d, [k, memo, t1, t2]=JSON.parse(lvSnap()), e=m=>{ q('#attLvErr').textContent=m||''; };
    if(k==='출장' && t1 && t2 && (!lvCur || lvCur.d1===lvCur.d2) && tm(t2)<=tm(t1)){ e('출장 끝 시각은 시작 시각보다 늦어야 합니다.'); return; }
    b.disabled=true; e('');
    try{ await pull(); const E=myLv(d), at=new Date().toISOString(), TT=k==='출장' && t1 && t2 ? {t1, t2} : {}, lv=!!k && k!==OFFK;
      if(E){ const it=items.find(x=>x.id===E.id && !x.deleted); let h0=null; try{ h0=JSON.parse((it && it.history)||'null'); }catch(_){}
        if(h0 && !h0.cancel){ if(lv){ const g={...h0, kind:k, memo}; delete g.t1; delete g.t2;
            await putItem({...it, summary:`휴가 ${ME} ${k} ${h0.d1}`.slice(0,120), history:JSON.stringify({...g, ...TT, log:[...(h0.log||[]), {at, by:ME, what:`수정 ${h0.kind} → ${k}${TT.t1 ? ` ${t1} ~ ${t2}` : ''}${memo ? ` · ${memo}` : ''} (근태 창에서)`}]})}); }
          else await putItem({...it, history:JSON.stringify({...h0, cancel:{at, by:ME}, log:[...(h0.log||[]), {at, by:ME, what:'취소 (근태 창에서)'}]})}); } }
      else if(lv){ const id='lv'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
        await putItem({id, callType:'휴가', saved:at, takenBy:ME, owner:'', summary:`휴가 ${ME} ${k} ${d}`.slice(0,120), history:JSON.stringify({name:ME, kind:k, d1:d, d2:d, ...TT, memo, at, by:ME, cancel:null, task:'', tasks:[], log:[{at, by:ME, what:`신청 ${k} ${dlab(d)}${TT.t1 ? ` ${t1} ~ ${t2}` : ''}${memo ? ` · ${memo}` : ''} (근태 창에서)`}]})}); }
      const sch=schedOf(d).length; let m='';
      if(k===OFFK && sch) m=await schedSet(d, false); else if(k==='' && !sch) m=await schedSet(d, true);
      lvBase=''; paint(); fill(); document.dispatchEvent(new CustomEvent('sy-att', {detail:{name:ME, d}}));
      if(m) q('#attLvErr').textContent=m; else { toast(`${dlab(d)} ${k||'근무'}(으)로 바꿨습니다`); if(lv && (!E || E.kind!==k)) lvNotice(k, E && E.kind===k ? E.d1 : (E ? E.d1 : d), E ? E.d2 : d); } }
    catch(x){ e(x && x.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((x && (x.code||x.message))||'')); }
    finally{ b.disabled=false; } };
  const tpLoad=()=>{ if(!window.syTimePick && !document.querySelector('script[src*="js/timepick.js"]')){ const s=document.createElement('script'); s.src=((/\/document\//.test(location.pathname)) ? '../' : '')+'js/timepick.js?v='+(((document.querySelector('script[src*="js/menu.js"]')||{}).src||'').match(/[?&]v=([\w-]+)/)||[])[1]; document.body.appendChild(s); } };
  async function open(name, d){ cur={name:String(name||ME), d:d||seoul().d}; M.hidden=false; fill(); q('.att-win').focus(); tpLoad();
    try{ await pull(); if(!M.hidden){ const keep=snap()!==base || !q('#attOtForm').hidden || !q('#attLvGoR').hidden; if(!keep) fill(); } }catch(_){} }
  const close=()=>{ M.hidden=true; };
  q('.win-x').onclick=close;
  M.addEventListener('mousedown', e=>{ if(e.target===M) close(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !M.hidden && !document.querySelector('.tp-pop:not([hidden])')){ e.preventDefault(); close(); } });
  //  퇴근만 넣어도 출근은 08:00 (2026-12-02 운영팀 「퇴근 시간만 입력해도 우선 출근 시간은 자동을 8시로」)
  const autoIn=()=>{ const i=q('#attIn'); if(q('#attOut').value.trim() && !i.value.trim()) i.value=DEF(cur.name, cur.d).in; };
  q('#attOut').addEventListener('change', autoIn); q('#attOut').addEventListener('blur', ()=>{ autoIn(); dirty(); });
  M.addEventListener('input', dirty); M.addEventListener('change', dirty);
  M.addEventListener('click', e=>{ const mv=e.target.closest('[data-attmv]'); if(!mv) return; cur.d=addDay(cur.d, +mv.dataset.attmv); fill(); });
  const err=m=>{ q('#attErr').textContent=m||''; };
  const fail=e=>err(e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||''));
  //  출근 찍기 = 기본 출근 시각(실제 시각은 login) · 이미 있으면 창 · 기본 출근 + 30분 뒤면 묻는 창(askIn)
  async function punchIn(){ const n=seoul(); try{ await pull(); }catch(_){}
    const r=recOf(ME, n.d); if(r.in || r.out){ open(ME, n.d); return null; }
    const IN=inAt(n.t); if(!IN){ askIn(n); return null; }
    const x=await save(ME, n.d, y=>{ if(y.in || y.out) return false; y.in=IN; y.login=n.t; delete y.none; }, `출근 ${IN} (찍은 때 ${n.t})`);
    if(x){ toast(`출근 ${IN} 으로 찍었습니다`); offCheck(); } return x; }

  // ---------- 늦은 접속 출근 확인 (2026-12-04 만들고 2026-12-09 없앴던 「늦은 출근 묻기」를 2026-12-17 되살림 · 운영팀 「출근시간 +2시간 이후에 접속하면 팝업으로 계약서대로 출근한게 맞는지 아니면 어떠한 사유로 늦게 온건지 남기게」) ----------
  //  「08:00 계약대로 출근」 = 내 출근 시각으로 저장(conf — 물어서 답한 것) / 「늦게 출근」 = 시각(처음은 지금) + 사유(꼭) → 「저장」 — 사유는 그날 기록 late{why, at} · 수정 기록 log 의 fix(kind 「늦은 출근」)
  //  × 로 닫으면 그날은 다시 안 물음(출근이 안 찍힌 채 · 근무 집계에 「기록 없음」 · 「출근 찍기」 로 다시) · hw = 쉬는 날 「출근함」 에서 이어진 것(휴일 근무)
  const MI=document.createElement('div'); MI.className='att-modal'; MI.hidden=true;
  MI.innerHTML=`<section class="att-win" style="--win-top-w:70px" role="dialog" aria-modal="true" aria-labelledby="attInT" tabindex="-1"><h2 id="attInT">출근 확인</h2><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>
    <p class="att-msq" id="attInQ"></p>
    <div class="att-go col"><button type="button" class="btn primary" id="attInDef"></button><button type="button" class="btn" id="attInLate">늦게 출근</button></div>
    <div class="att-row" id="attLtRow" hidden><span>출근</span><input id="attLt" data-tp="1" inputmode="numeric" placeholder="--:--" autocomplete="off" aria-label="출근 시각"></div>
    <div class="att-row" id="attLwRow" hidden><span>사유 *</span><input id="attLw" maxlength="60" data-ime="ko" autocomplete="off" aria-label="늦은 출근 사유"></div>
    <p class="att-err" id="attInErr"></p>
    <div class="att-btns win-top" id="attLsBox" hidden><button type="button" class="btn primary" id="attLs">저장</button></div></section>`;
  document.body.appendChild(MI);
  const qi=s=>MI.querySelector(s); let ask={d:'', login:'', auto:false, t0:'', hw:false};
  const inErr=m=>{ qi('#attInErr').textContent=m||''; };
  const inDirty=()=>{ qi('#attLs').classList.toggle('dirty', !qi('#attLsBox').hidden && (!!qi('#attLw').value.trim() || qi('#attLt').value.trim()!==ask.t0)); };
  function askIn(n, auto, hw){ const D=DEF(ME, n.d).in; ask={d:n.d, login:n.t, auto:!!auto, t0:n.t, hw:!!hw};
    qi('#attInQ').textContent=`지금 ${n.t} 입니다. 오늘 출근 시각을 알려 주세요.`;
    qi('#attInDef').textContent=`${D} 계약대로 출근`;
    qi('#attLt').value=n.t; qi('#attLw').value=''; ['#attLtRow', '#attLwRow', '#attLsBox'].forEach(s=>{ qi(s).hidden=true; }); qi('#attInLate').hidden=false; inErr(''); inDirty();
    MI.hidden=false; qi('.att-win').focus(); tpLoad(); }
  const inClose=()=>{ MI.hidden=true; };
  qi('.win-x').onclick=inClose;
  MI.addEventListener('mousedown', e=>{ if(e.target===MI) inClose(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !MI.hidden && !document.querySelector('.tp-pop:not([hidden])')){ e.preventDefault(); inClose(); } });
  MI.addEventListener('input', inDirty); MI.addEventListener('change', inDirty);
  async function inSave(t, why, b){ b.disabled=true; inErr(''); const A={...ask};
    try{ const x=await save(ME, A.d, y=>{ if(y.in || y.out) return false; y.in=t; y.login=A.login; delete y.none; if(A.auto) y.auto=1; if(A.hw){ y.hw=1; y.offOk=1; }
          if(why) y.late={why, at:new Date().toISOString()}; else y.conf=1; },
        `${why ? `출근 ${t} · 늦은 출근 · 사유 ${why}` : `출근 ${t} · 계약대로 출근이라고 답함`} (${A.auto ? '처음 접속' : '찍은 때'} ${A.login})${A.hw ? ' · 휴일 근무' : ''}`,
        why ? {fix:{d:A.d, name:ME, was:{in:'', out:''}, now:{in:t, out:''}, why, kind:'늦은 출근'}} : null);
      inClose(); if(x){ toast(`출근 ${t} 으로 적었습니다`); if(!M.hidden) fill(); } else open(ME, A.d); }
    catch(e){ inErr(e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||'')); }
    finally{ b.disabled=false; } }
  qi('#attInDef').onclick=()=>inSave(DEF(ME, ask.d).in, '', qi('#attInDef'));
  qi('#attInLate').onclick=()=>{ qi('#attInLate').hidden=true; ['#attLtRow', '#attLwRow', '#attLsBox'].forEach(s=>{ qi(s).hidden=false; }); inErr(''); inDirty(); qi('#attLw').focus(); };
  qi('#attLs').onclick=()=>{ const D=DEF(ME, ask.d).in, t=normT(qi('#attLt').value), why=qi('#attLw').value.trim();
    if(!t){ inErr('시각은 10:10 처럼 적어 주세요.'); qi('#attLt').focus(); return; }
    if(tm(t)<=tm(D)){ inErr(`${D} 보다 늦은 시각을 적어 주세요.`); qi('#attLt').focus(); return; }
    if(!why){ inErr('늦은 출근은 사유를 꼭 적어 주세요.'); qi('#attLw').focus(); return; }
    inSave(t, why, qi('#attLs')); };
  qi('#attLw').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); qi('#attLs').click(); } });

