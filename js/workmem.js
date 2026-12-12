// 근무 기본 (2026-12-09 · 멤버관리 · 근무일정표가 같이 쓰는 창) — 멤버마다 기본 구분 · 근무유형 · 근무 요일 / 팀마다 기본 구분 / 근무유형 목록 — window.SY_WM
//  운영팀 「각 팀별 기본이랑 하나의 팀 안에서도 기본 구분이 달라질 수 있어서 · 사람 근무유형 · 넣는 거는 멤버관리에서도 하고 근무 화면에서도 멤버관리 팝업을 땡겨서」
//  저장 = 설정 줄 workmem (calls · 서버 코드 그대로 · 모양과 읽는 함수는 js/opslib.js 「근무 기본」) · 구분 목록은 근무일정표 설정(workcfg · opsWorkPos)
//  2026-12-09 운영팀 「설정이랑 근무유형을 하나로 합치자」: 근무일정표는 설정 창 안에 이 세 항목을 끼워 씀 — SY_WM.mount(창, {onDirty, onErr}) → 창 안의 [data-wmsec=mem|team|type] 를 채움 · isDirty() · commit()(저장 · 창은 그대로) · unmount() / 멤버관리는 예전처럼 open()
//  SY_WM.open() = 모두 (사이드바: 멤버 · 팀 기본 구분 · 근무유형) / SY_WM.open({only:이름}) = 그 사람 한 줄만 (근무일정표에 처음 들어온 사람에게) · 저장하면 document 에 'sy-wm'
(function(){
  if(typeof SY==='undefined' || window.SY_WM) return;
  const esc=SY.esc, DOWS=[1,2,3,4,5,6,0], DN=SY.DOW;
  const me=()=>String((SY.user()||{}).name||'').trim();
  const hOf=(items, id)=>{ const it=items.find(x=>x.id===id && !x.deleted); try{ return JSON.parse((it && it.history)||'null'); }catch(_){ return null; } };
  let host=null, hostCb=null, hostErr=null, api=null, D=null, base='', names=[], teamH=null, POS=[], only='', tf='', tfSet=false, items=[];
  const posName=id=>(POS.find(p=>p.id===id)||{}).name||'';
  const clean=()=>{ const by={}; Object.keys(D.by).sort().forEach(n=>{ const o=D.by[n], x={}; if(o.pos) x.pos=o.pos; if(o.type) x.type=o.type; if(Array.isArray(o.days) && o.days.length<7) x.days=o.days.slice().sort(); if(Object.keys(x).length) by[n]=x; });
    const tp={}; Object.keys(D.teamPos).sort().forEach(k=>{ if(D.teamPos[k]) tp[k]=D.teamPos[k]; });
    const to={}; Object.keys(D.teamOff).sort().forEach(k=>{ if(D.teamOff[k]) to[k]=1; });   // 근무표에 넣지 않는 팀 (2026-12-10 · js/opslib.js opsWmOff)
    return {types:D.types.map(t=>({id:t.id, name:String(t.name||'').trim(), in:t.in, out:t.out})), teamPos:tp, teamOff:to, by}; };
  const snap=()=>JSON.stringify(clean());
  const R=()=>host || (api && api.body);
  const dirty=()=>{ if(host){ if(hostCb) hostCb(snap()!==base); return; } const b=api && api.win.querySelector('[data-wmsave]'); if(b) b.classList.toggle('dirty', snap()!==base); };
  const err=m=>{ if(host){ if(hostErr) hostErr(m||''); return; } const p=api && api.win.querySelector('[data-wmerr]'); if(p){ p.textContent=m||''; p.hidden=!m; } };
  const rowOf=n=>D.by[n]||(D.by[n]={});
  const opt=(v, cur, lab)=>`<option value="${esc(v)}"${v===cur ? ' selected' : ''}>${esc(lab)}</option>`;
  //  한 사람의 세 칸 (기본 구분 · 근무유형 · 근무 요일) — 이 창의 표와 멤버관리 표(js/portal — SY_WM.cells)가 같이 씀 (2026-12-12 운영팀 「멤버관리에서 근무 기본을 수정」)
  //   o = 그 사람 값 {pos, type, days} · WH = {teamPos, teamOff} · types = 근무유형 목록 · tH = 팀 자료 · P = 구분 목록
  const cells=(n, o, WH, types, tH, P)=>{ o=o||{}; const pn=id=>(P.find(p=>p.id===id)||{}).name||'', off=opsWmOff(WH, tH, n), tid=opsWmTeamPos(WH, tH, n), tp=pn(tid), pin=!!tp && o.pos===tid, amb=opsWmTeamPosAll(WH, tH, n).map(pn).filter(Boolean), days=Array.isArray(o.days) ? o.days : DOWS;
    return ``
        + `<td><select class="sy-sel" data-wmpos="${esc(n)}" aria-label="${esc(n)} 기본 구분"${off ? ' disabled' : ''}>${off ? opt('', '', '근무표에 넣지 않음') : (pin ? '' : opt('', o.pos||'', tp ? tp : amb.length>1 ? `정해 주세요 (${amb.join(' · ')})` : '없음')) + P.filter(p=>!tp || pin || p.id!==tid).map(p=>opt(p.id, o.pos||'', p.name)).join('')}</select></td>`   // 2026-12-10 운영팀 「팀 기본 (사무실) 말고 그냥 사무실」: 팀 기본을 따르는 선택지(값 '')는 구분 이름만 · 같은 이름이 두 번 나오지 않게 그 구분의 직접 고르기는 목록에서 뺌(값 · 저장은 그대로) · 이미 그 구분으로 직접 정해 둔 사람(pin)은 그 값 그대로 한 번만
        + `<td><select class="sy-sel" data-wmtype="${esc(n)}" aria-label="${esc(n)} 근무유형">${opt('', o.type||'', '고르기')}${types.map(t=>opt(t.id, o.type||'', opsWmTypeLab(t))).join('')}</select></td>`
        + `<td><span class="wm-dows">${DOWS.map(w=>`<label class="wm-dw"><input type="checkbox" data-wmday="${esc(n)}|${w}"${days.includes(w) ? ' checked' : ''}><span>${DN[w]}</span></label>`).join('')}</span></td>`; };
  const memRows=()=>{ const L=only ? [only] : names.filter(n=>!tf || (tf==='__none' ? !SY_TEAM.of(teamH, n).length : SY_TEAM.of(teamH, n).includes(tf)));
    return L.length ? L.map(n=>`<tr><td class="wm-n">${esc(n)}</td>${cells(n, D.by[n], {teamPos:D.teamPos, teamOff:D.teamOff}, D.types, teamH, POS)}</tr>`).join('')
      : '<tr><td colspan="4" class="empty">맞는 멤버가 없습니다.</td></tr>'; };
  const memHTML=()=>{ const T=opsTeams(teamH);
    return (only || !T.length ? '' : `<div class="wm-bar"><select class="sy-sel" data-wmtf aria-label="팀">${opt('', tf, '전체')}${T.map(t=>opt(t.id, tf, t.name)).join('')}${opt('__none', tf, '팀 없음')}</select></div>`)
      + `<div class="wm-tw"><table class="wm-t"><thead><tr><th>이름</th><th>기본 구분</th><th>근무유형</th><th>근무 요일</th></tr></thead><tbody data-wmbody>${memRows()}</tbody></table></div>`; };
  const teamHTML=()=>{ const T=opsTeams(teamH);
    return T.length ? `<div class="wm-list">${T.map(t=>`<label class="wm-row"><span>${esc(t.name)}</span><select class="sy-sel" data-wmteam="${esc(t.id)}" aria-label="${esc(t.name)} 기본 구분">${opt('', D.teamOff[t.id] ? '__off' : D.teamPos[t.id]||'', '없음')}${opt('__off', D.teamOff[t.id] ? '__off' : '', '근무표에 넣지 않음')}${POS.map(p=>opt(p.id, D.teamOff[t.id] ? '__off' : D.teamPos[t.id]||'', p.name)).join('')}</select></label>`).join('')}</div>` : '<p class="empty">팀이 없습니다.</p>'; };
  const typeHTML=()=>`<div class="wm-list">${D.types.map((t,i)=>`<div class="wm-row wm-ty"><input data-wmtn="${i}" value="${esc(t.name||'')}" maxlength="12" placeholder="이름" data-ime="ko" aria-label="근무유형 이름" autocomplete="off">${SY.timeSel(t.in, {attrs:`data-wmti="${i}"`, def:t.in, label:'출근'})}<span class="wm-dash">–</span>${SY.timeSel(t.out, {attrs:`data-wmto="${i}"`, def:t.out, label:'퇴근'})}<button type="button" class="win-x in-row" data-wmtx="${i}" title="빼기" aria-label="근무유형 빼기">×</button></div>`).join('')}</div>`
    + `<div class="sy-setrow"><button type="button" class="btn" data-wmtadd>＋ 근무유형</button></div>`;
  const box=(k, html)=>`<div data-wmsec="${k}">${html}</div>`;
  const paint=k=>{ const s=R() && R().querySelector(`[data-wmsec="${k}"]`); if(s) s.innerHTML = k==='mem' ? memHTML() : k==='team' ? teamHTML() : typeHTML(); };
  const newTypeId=()=>{ for(const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){ if(!D.types.some(t=>t.id===c)) return c; } return 'T'+Math.random().toString(36).slice(2,6); };
  async function pull(quiet){ const [j, m]=await Promise.all([SY.list(), SY.call({action:'members'}).catch(()=>null)]); items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]);
    names=[...new Set(((m && m.members)||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko'));
    //  누구나 엶 (2026-12-12 운영팀 「누구나 다 할 수 있도록」 — 2026-12-09 의 「근태 관리자만」을 바꿈)
    teamH=hOf(items, OPS_TEAM_ID); POS=opsWorkPos(hOf(items, 'workcfg')||{}); const h=hOf(items, OPS_WM_ID)||{};
    D={types:opsWmTypes(h).map(t=>({id:t.id, name:t.name||'', in:t.in, out:t.out})), teamPos:{...(h.teamPos||{})}, teamOff:{...(h.teamOff||{})}, by:{}};
    Object.entries(h.by||{}).forEach(([n, x])=>{ D.by[n]={...(x||{}), ...(Array.isArray(x && x.days) ? {days:x.days.slice()} : {})}; });
    base=snap(); if(!only && !tfSet){ tf=''; tfSet=true; }   // 처음 = 전체 (멤버관리와 같게 · 2026-12-12)
    return true; }
  async function open(o){ o=o||{}; only=String(o.only||''); host=null; if(!(await pull())) return;
    const secs=[{key:'mem', label:only ? '근무유형' : '멤버', html:box('mem', memHTML())}]; if(!only) secs.push({key:'team', label:'팀 기본 구분', html:box('team', teamHTML())}, {key:'type', label:'근무유형', html:box('type', typeHTML())});
    api=SY.settings({id:'wmWin', title:only ? '내 근무유형' : '근무 기본', top:'<p class="err" data-wmerr hidden></p><button type="button" class="btn primary" data-wmsave>저장</button>', sections:secs,
      onClose:()=>{ if(D && snap()!==base && !confirm('저장하지 않은 수정이 있습니다. 닫을까요?')) return false; D=null; }});
    dirty(); err(''); api.open('mem'); }
  //  설정 창 안에 끼우기 (근무일정표)
  async function mount(root, o){ o=o||{}; only=''; host=null; D=null; if(!(await pull(true))) return false; host=root; hostCb=o.onDirty||null; hostErr=o.onErr||null; root.setAttribute('data-wmhost', '1'); ['mem', 'team', 'type'].forEach(paint); return true; }
  const unmount=()=>{ if(host){ host.removeAttribute('data-wmhost'); host=null; hostCb=hostErr=null; D=null; } };
  const setPos=L=>{ if(!host || !D || !Array.isArray(L)) return; POS=L; paint('mem'); paint('team'); };   // 설정 창에서 구분을 고치는 중이면 그 목록으로
  const isDirty=()=>!!(host && D && snap()!==base);
  const IN='#wmWin,[data-wmhost]';
  document.addEventListener('change', e=>{ const t=e.target; if(!D || !t.closest || !t.closest(IN)) return; const d=t.dataset;
    if(d.wmtf!=null){ tf=t.value; const b=R().querySelector('[data-wmbody]'); if(b) b.innerHTML=memRows(); return; }
    if(d.wmpos!=null){ rowOf(d.wmpos).pos=t.value; }
    else if(d.wmtype!=null){ rowOf(d.wmtype).type=t.value; }
    else if(d.wmday!=null){ const [n, w]=d.wmday.split('|'), o=rowOf(n), S=new Set(Array.isArray(o.days) ? o.days : DOWS); if(t.checked) S.add(+w); else S.delete(+w); o.days=[...S]; }
    else if(d.wmteam!=null){ if(t.value==='__off'){ D.teamOff[d.wmteam]=1; D.teamPos[d.wmteam]=''; } else { delete D.teamOff[d.wmteam]; D.teamPos[d.wmteam]=t.value; } const b=R().querySelector('[data-wmbody]'); if(b) b.innerHTML=memRows(); }
    else { const ti=t.closest('[data-wmti]'), to=t.closest('[data-wmto]'); if(ti) D.types[+ti.dataset.wmti].in=SY.timeRead(ti); else if(to) D.types[+to.dataset.wmto].out=SY.timeRead(to); else return; }
    dirty(); });
  document.addEventListener('input', e=>{ const d=e.target.dataset; if(!D || !d || d.wmtn==null || !e.target.closest(IN)) return; D.types[+d.wmtn].name=e.target.value; dirty(); });
  document.addEventListener('click', e=>{ const t=e.target; if(!D || !t.closest || !t.closest(IN)) return;
    if(t.closest('[data-wmtadd]')){ D.types.push({id:newTypeId(), name:'', in:'09:00', out:'18:00'}); paint('type'); dirty(); return; }
    const x=t.closest('[data-wmtx]'); if(x){ if(D.types.length<2){ err('근무유형을 하나 이상 두어 주세요.'); return; } const [g]=D.types.splice(+x.dataset.wmtx, 1); Object.values(D.by).forEach(o=>{ if(o.type===g.id) o.type=''; }); err(''); paint('type'); paint('mem'); dirty(); return; }
    if(t.closest('[data-wmsave]')) save(t.closest('[data-wmsave]')); });
  //  commit = 저장만 (바뀐 것이 없으면 false · 못 하면 글이 든 Error) — 창을 닫고 'sy-wm' 을 알리는 것은 부르는 쪽
  async function commit(){ if(snap()===base) return false;
    const C=clean(), bad=C.types.find(t=>!t.in || !t.out || t.out<=t.in); if(bad) throw new Error('근무유형의 퇴근은 출근보다 늦어야 합니다.');
    const B=JSON.parse(base), who=SY.user()||{}, ch=[...new Set([...Object.keys(B.by), ...Object.keys(C.by)])].filter(n=>JSON.stringify(B.by[n]||null)!==JSON.stringify(C.by[n]||null));
    try{ const j=await SY.list(), L=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]), it=L.find(x=>x.id===OPS_WM_ID && !x.deleted), h=hOf(L, OPS_WM_ID)||{}, now=new Date().toISOString();
      //  그사이 다른 사람이 고친 것을 덮지 않게: 사람 줄은 내가 바꾼 사람만 · 팀 기본 · 근무유형 목록은 바꿨을 때만
      h.by={...(h.by||{})}; ch.forEach(n=>{ if(C.by[n]) h.by[n]=C.by[n]; else delete h.by[n]; });
      if(JSON.stringify(B.teamPos)!==JSON.stringify(C.teamPos)) h.teamPos=C.teamPos;
      if(JSON.stringify(B.teamOff||{})!==JSON.stringify(C.teamOff)) h.teamOff=C.teamOff;
      if(JSON.stringify(B.types)!==JSON.stringify(C.types)) h.types=C.types;
      h.log=[...(h.log||[]), {at:now, by:who.name||'', what:`근무 기본 저장${ch.length ? ` · 멤버 ${ch.length}명` : ''}`}].slice(-200);
      const item={...(it||{}), id:OPS_WM_ID, callType:(it && it.callType)||OPS_WM_CT, saved:(it && it.saved)||now, takenBy:(it && it.takenBy)||who.name||'', owner:'', summary:'근무 기본 (구분 · 근무유형)', history:JSON.stringify(h)};
      delete item.date; delete item.org;
      await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item});
      base=snap(); return true; }
    catch(x){ throw new Error(x && x.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((x && (x.code||x.message))||'')); } }
  async function save(b){ if(snap()===base){ D=null; api.close(); return; } b.disabled=true; err('');
    try{ await commit(); D=null; api.close(); document.dispatchEvent(new CustomEvent('sy-wm')); }
    catch(x){ err(x.message); }
    finally{ b.disabled=false; } }
  //  한 사람의 근무 기본만 바로 저장 (멤버관리 표 — 고르면 바로 저장 · 2026-12-12): fn(그 사람 값) 으로 고침 · 최신 줄을 받아 그 사람만 바꿔 저장 · 끝나면 'sy-wm' · 돌려줌 = 저장한 근무 기본
  async function setOne(name, fn){ const who=SY.user()||{};
    try{ const j=await SY.list(), L=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]), it=L.find(x=>x.id===OPS_WM_ID && !x.deleted), h=hOf(L, OPS_WM_ID)||{}, now=new Date().toISOString();
      const o={...((h.by||{})[name]||{})}; fn(o); const x={}; if(o.pos) x.pos=o.pos; if(o.type) x.type=o.type; if(Array.isArray(o.days) && o.days.length<7) x.days=o.days.slice().sort();
      h.by={...(h.by||{})}; if(Object.keys(x).length) h.by[name]=x; else delete h.by[name];
      h.log=[...(h.log||[]), {at:now, by:who.name||'', what:`근무 기본 저장 · 멤버 1명`}].slice(-200);
      const item={...(it||{}), id:OPS_WM_ID, callType:(it && it.callType)||OPS_WM_CT, saved:(it && it.saved)||now, takenBy:(it && it.takenBy)||who.name||'', owner:'', summary:'근무 기본 (구분 · 근무유형)', history:JSON.stringify(h)};
      delete item.date; delete item.org;
      await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item});
      document.dispatchEvent(new CustomEvent('sy-wm')); return h; }
    catch(x){ throw new Error(x && x.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((x && (x.code||x.message))||'')); } }
  window.SY_WM={open, mount, unmount, isDirty, commit, setPos, cells, setOne};
})();
