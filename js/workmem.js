// 근무 기본 (2026-12-09 · 멤버관리 · 근무일정표가 같이 쓰는 창) — 멤버마다 기본 구분 · 근무유형 · 근무 요일 / 팀마다 기본 구분 / 근무유형 목록 — window.SY_WM
//  운영팀 「각 팀별 기본이랑 하나의 팀 안에서도 기본 구분이 달라질 수 있어서 · 사람 근무유형 · 넣는 거는 멤버관리에서도 하고 근무 화면에서도 멤버관리 팝업을 땡겨서」
//  저장 = 설정 줄 workmem (calls · 서버 코드 그대로 · 모양과 읽는 함수는 js/opslib.js 「근무 기본」) · 구분 목록은 근무일정표 설정(workcfg · opsWorkPos)
//  2026-12-09 운영팀 「설정이랑 근무유형을 하나로 합치자」: 근무일정표는 설정 창 안에 이 세 항목을 끼워 씀 — SY_WM.mount(창, {onDirty, onErr}) → 창 안의 [data-wmsec=mem|team|type] 를 채움 · isDirty() · commit()(저장 · 창은 그대로) · unmount() / 멤버관리는 예전처럼 open()
//  2026-12-12 운영팀 「팀 기본 구분에 근무유형이랑 근무요일도 · 근무유형은 이름 넣는 것을 없애줘」: 팀 기본 = 표(팀 · 기본 구분 · 근무유형 · 근무 요일 — teamType · teamDays · 읽는 순서 js/opslib.js opsWmType · opsWmDays) · 근무유형 = 시간만(저장된 이름은 그대로 두고 쓰지 않음 · 같은 시간은 새로 더하지 못함)
//  SY_WM.open() = 모두 (사이드바: 팀 기본 구분 · 멤버 · 근무유형 · 2026-12-19 순서 바꿈) / SY_WM.open({only:이름}) = 그 사람 한 줄만 (근무일정표에 처음 들어온 사람에게) · 저장하면 document 에 'sy-wm'
(function(){
  if(typeof SY==='undefined' || window.SY_WM) return;
  const esc=SY.esc, DOWS=[1,2,3,4,5,6,0], DN=SY.DOW;
  const me=()=>String((SY.user()||{}).name||'').trim();
  const hOf=(items, id)=>{ const it=items.find(x=>x.id===id && !x.deleted); try{ return JSON.parse((it && it.history)||'null'); }catch(_){ return null; } };
  let host=null, hostCb=null, hostErr=null, api=null, D=null, base='', names=[], teamH=null, POS=[], only='', tf='', tfSet=false, items=[];
  const posName=id=>(POS.find(p=>p.id===id)||{}).name||'';
  const tdOf=n=>opsWmTeamDays({teamDays:D.teamDays, teamOff:D.teamOff}, teamH, n);
  const clean=()=>{ const by={}; Object.keys(D.by).sort().forEach(n=>{ const o=D.by[n], x={}; if(o.off) x.off=1; if(o.pos) x.pos=o.pos; if(o.type) x.type=o.type; if(Array.isArray(o.days)) x.days=o.days.slice().sort(); if(o.hol) x.hol=1;   /* 사람이 정한 요일은 팀 기본 · 모든 요일과 같아도 자기 값으로 남김 (2026-12-12 운영팀 「계약서대로 적는 것 · 팀 기본을 바꿔도 이 사람 것은 안 바뀌게」) */ if(Object.keys(x).length) by[n]=x; });
    const tp={}; Object.keys(D.teamPos).sort().forEach(k=>{ if(D.teamPos[k]) tp[k]=D.teamPos[k]; });
    const to={}; Object.keys(D.teamOff).sort().forEach(k=>{ if(D.teamOff[k]) to[k]=1; });   // 근무표에 넣지 않는 팀 (2026-12-10 · js/opslib.js opsWmOff)
    const tt={}; Object.keys(D.teamType).sort().forEach(k=>{ if(D.teamType[k]) tt[k]=D.teamType[k]; });
    const td={}; Object.keys(D.teamDays).sort().forEach(k=>{ const L=D.teamDays[k]; if(Array.isArray(L) && L.length<7) td[k]=L.slice().sort(); });   // 팀 기본 근무유형 · 근무 요일 (2026-12-12 · 모든 요일이면 적지 않음)
    return {types:D.types.map(t=>({id:t.id, name:String(t.name||'').trim(), in:t.in, out:t.out})), teamPos:tp, teamOff:to, teamType:tt, teamDays:td, by}; };
  const tMoved=()=>!!(D && (Object.keys(D.tRen||{}).length || D.tOrd));   // 이미 있는 팀의 이름 · 순서를 바꿈 (2026-12-17 · 「설정」 단추를 없애며 옮겨 옴)
  const snap=()=>JSON.stringify(clean())+((D.tAdd||[]).length || (D.tDel||[]).length || tMoved() ? '\u0001'+JSON.stringify([D.tAdd, D.tDel, D.tRen, D.tOrd]) : '');   // 팀 더하기 · 지우기 (2026-12-16) — 저장 전까지 들고 있음 · base 는 늘 뒤 꼬리 없이(저장 뒤 비움)
  const R=()=>host || (api && api.body);
  const dirty=()=>{ if(host){ if(hostCb) hostCb(snap()!==base); return; } const b=api && api.win.querySelector('[data-wmsave]'); if(b) b.classList.toggle('dirty', snap()!==base); };
  const err=m=>{ if(host){ if(hostErr) hostErr(m||''); return; } const p=api && api.win.querySelector('[data-wmerr]'); if(p){ p.textContent=m||''; p.hidden=!m; } };
  const rowOf=n=>D.by[n]||(D.by[n]={});
  const opt=(v, cur, lab)=>`<option value="${esc(v)}"${v===cur ? ' selected' : ''}>${esc(lab)}</option>`;
  //  한 사람의 세 칸 (기본 구분 · 근무유형 · 근무 요일) — 이 창의 표와 멤버관리 표(js/portal — SY_WM.cells)가 같이 씀 (2026-12-12 운영팀 「멤버관리에서 근무 기본을 수정」)
  //   o = 그 사람 값 {pos, type, days} · WH = {teamPos, teamOff, teamType, teamDays} · types = 근무유형 목록 · tH = 팀 자료 · P = 구분 목록
  const cells=(n, o, WH, types, tH, P)=>{ o=o||{}; const pn=id=>(P.find(p=>p.id===id)||{}).name||'', moff=!!o.off, toff=opsWmOff({teamOff:WH.teamOff}, tH, n), off=moff || (toff && !o.pos), pv=moff && !toff ? '__off' : moff ? '' : o.pos||'', tid=opsWmTeamPos(WH, tH, n), tp=pn(tid), pin=!!tp && o.pos===tid, amb=opsWmTeamPosAll(WH, tH, n).map(pn).filter(Boolean), days=Array.isArray(o.days) ? o.days : (opsWmTeamDays(WH, tH, n)||DOWS);
    const TW={...WH, types}, tl=id=>{ const t=types.find(x=>x.id===id); return t ? opsWmTypeLab(t) : ''; }, ttid=opsWmTeamType(TW, tH, n), ttl=tl(ttid), tpin=!!ttl && o.type===ttid, tamb=opsWmTeamTypeAll(TW, tH, n).map(tl).filter(Boolean);   // 근무유형 · 근무 요일도 기본 구분처럼 팀 기본을 따름 (2026-12-12): 값 '' = 팀 기본(그 시간으로 보임) · 요일은 자기 값이 없으면 팀 기본 요일이 체크돼 보임
    return ``
        + `<td><select class="sy-sel" data-wmpos="${esc(n)}" aria-label="${esc(n)} 기본 구분">${toff ? opt('', pv, '근무표에 넣지 않음') + P.map(p=>opt(p.id, pv, p.name)).join('') : (pin ? '' : opt('', pv, tp ? tp : amb.length>1 ? `정해 주세요 (${amb.join(' · ')})` : '없음')) + opt('__off', pv, '근무표에 넣지 않음') + P.filter(p=>!tp || pin || p.id!==tid).map(p=>opt(p.id, pv, p.name)).join('')}</select></td>`   // 2026-12-10 운영팀 「팀 기본 (사무실) 말고 그냥 사무실」: 팀 기본을 따르는 선택지(값 '')는 구분 이름만 · 같은 이름이 두 번 나오지 않게 그 구분의 직접 고르기는 목록에서 뺌(값 · 저장은 그대로) · 이미 그 구분으로 직접 정해 둔 사람(pin)은 그 값 그대로 한 번만
        + `<td><select class="sy-sel" data-wmtype="${esc(n)}" aria-label="${esc(n)} 근무유형"${off ? ' disabled' : ''}>${tpin ? '' : opt('', o.type||'', ttl ? ttl : tamb.length>1 ? `정해 주세요 (${tamb.join(' · ')})` : '고르기')}${types.filter(t=>!ttl || tpin || t.id!==ttid).map(t=>opt(t.id, o.type||'', opsWmTypeLab(t))).join('')}</select></td>`
        + `<td><span class="wm-dows">${DOWS.map(w=>`<label class="wm-dw"><input type="checkbox" data-wmday="${esc(n)}|${w}"${days.includes(w) ? ' checked' : ''}${off ? ' disabled' : ''}><span>${DN[w]}</span></label>`).join('')}</span></td>`
        + `<td><select class="sy-sel wm-hol" data-wmhol="${esc(n)}" aria-label="${esc(n)} 공휴일"${off ? ' disabled' : ''}>${opt('', o.hol ? '1' : '', '휴무')}${opt('1', o.hol ? '1' : '', '근무')}</select></td>`; };   // 공휴일 (2026-12-17 · 처음 값 휴무 · opsWmHolWork)
  const memRows=()=>{ const L=only ? [only] : names.filter(n=>!tf || (tf==='__none' ? !SY_TEAM.of(teamH, n).length : SY_TEAM.of(teamH, n).includes(tf)));
    return L.length ? L.map(n=>`<tr><td class="wm-n">${esc(n)}</td>${cells(n, D.by[n], D, D.types, teamH, POS)}</tr>`).join('')
      : '<tr><td colspan="5" class="empty">맞는 멤버가 없습니다.</td></tr>'; };
  const memHTML=()=>{ const T=opsTeams(teamH);
    const tb=`<button type="button" class="btn" data-wmtidy${tidyCnt(items) ? '' : ' hidden'}>예전 시각 정리</button>`;   // 앞날 칸에 남은 예전 출퇴근 시각 (2026-12-19)
    return (only ? '' : `<div class="wm-bar">${T.length ? `<select class="sy-sel" data-wmtf aria-label="팀">${opt('', tf, '전체')}${T.map(t=>opt(t.id, tf, t.name)).join('')}${opt('__none', tf, '팀 없음')}</select>` : ''}${tb}</div>`)
      + `<div class="wm-tw"><table class="wm-t"><thead><tr><th>이름</th><th>기본 구분</th><th>근무유형</th><th>근무 요일</th><th>공휴일</th></tr></thead><tbody data-wmbody>${memRows()}</tbody></table></div>`; };
  //  팀 기본 (2026-12-12): 팀마다 기본 구분 · 근무유형 · 근무 요일 — 멤버 표와 같은 모양의 표 · 근무유형 「없음」 · 모든 요일 = 고르지 않음(예전과 같음)
  //  팀 더하기 · 지우기 (2026-12-16 운영팀 「팀 기본 구분 : 팀을 추가하고 삭제할 수 있는 버튼」): 팀 목록(teamdb teams)을 이 표에서 — 「＋ 팀 추가」 = 이름 칸이 있는 새 줄(맨 아래) · 줄 끝 쓰레기통 = 그 팀에 멤버가 있으면 막음 · 없으면 확인 뒤 지움
  //   「저장」 때 teamdb 를 먼저 (최신 줄을 받아 더한 팀 · 지운 팀만 바꿈 · 멤버를 다시 셈) 그다음 근무 기본 · 지운 팀의 지난 근무표 · 기록은 그대로(근무표는 「지운 팀」 · 기록은 적힌 글 그대로)
  const TNAME_MAX=20, tName=v=>String(v||'').trim().replace(/\s+/g, ' ');
  //  이름 · 순서 (2026-12-17 운영팀 「설정이라는 버튼은 없애줘」 — 「설정」 창에만 있던 팀 이름 바꾸기 · 순서를 이 표로): 모든 팀의 이름이 칸 · 줄 맨 앞 손잡이로 끌어 순서(SY.sortable) · 「저장」 때 teamdb 에 함께
  const teamList=()=>{ const L=[...opsTeams(teamH).filter(t=>!D.tDel.includes(t.id)).map(t=>(D.tRen[t.id]!=null ? {...t, name:D.tRen[t.id]} : t)), ...D.tAdd.map(t=>({...t, isNew:1}))];
    if(!D.tOrd) return L; const ix=id=>{ const i=D.tOrd.indexOf(id); return i<0 ? 1e9 : i; }; return L.map((t,i)=>[t,i]).sort((a,b)=>(ix(a[0].id)-ix(b[0].id)) || (a[1]-b[1])).map(x=>x[0]); };
  const tCount=(h, id)=>names.filter(n=>opsTeamsOf(h, n).includes(id)).length;
  const tNewId=()=>{ const has=new Set([...opsTeams(teamH), ...D.tAdd].map(t=>t.id)); for(;;){ const id='t'+Math.random().toString(36).slice(2,8).replace(/[^a-z0-9]/g,'0').padEnd(6,'0'); if(!has.has(id)) return id; } };
  const tErr=m=>{ const p=R() && R().querySelector('[data-wmteamerr]'); if(p){ p.textContent=m||''; p.hidden=!m; } };
  const tBad=()=>{ const T=teamList(); for(const t of T){ if(!t.isNew && D.tRen[t.id]==null) continue; const nm=tName(t.name); if(!nm) return t.isNew ? '새 팀의 이름을 넣어 주세요.' : '팀 이름을 넣어 주세요.'; if(T.some(x=>x.id!==t.id && tName(x.name)===nm)) return `「${nm}」 팀이 이미 있습니다.`; } return ''; };
  const TRASH='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';
  const teamHTML=()=>{ const T=teamList();
    return (T.length ? `<div class="wm-tw"><table class="wm-t wm-tt"><thead><tr><th>팀</th><th>기본 구분</th><th>근무유형</th><th>근무 요일</th><th></th></tr></thead><tbody>${T.map(t=>{ const off=!!D.teamOff[t.id], pv=off ? '__off' : D.teamPos[t.id]||'', tv=D.teamType[t.id]||'', dy=Array.isArray(D.teamDays[t.id]) ? D.teamDays[t.id] : DOWS;
      return `<tr data-wmtid="${esc(t.id)}"><td class="wm-n"><span class="wm-tnw">${SY.dragHandle()}<input type="text" class="wm-tname" data-wmtname="${esc(t.id)}" value="${esc(t.name)}" maxlength="${TNAME_MAX}" placeholder="팀 이름" aria-label="${t.isNew ? '새 팀 이름' : esc(t.name)+' 팀 이름'}"></span></td>`
        + `<td><select class="sy-sel" data-wmteam="${esc(t.id)}" aria-label="${esc(t.name)} 기본 구분">${opt('', pv, '없음')}${opt('__off', pv, '근무표에 넣지 않음')}${POS.map(p=>opt(p.id, pv, p.name)).join('')}</select></td>`
        + `<td><select class="sy-sel" data-wmtty="${esc(t.id)}" aria-label="${esc(t.name)} 기본 근무유형"${off ? ' disabled' : ''}>${opt('', tv, '없음')}${D.types.map(x=>opt(x.id, tv, opsWmTypeLab(x))).join('')}</select></td>`
        + `<td class="wm-dcell"><span class="wm-dows">${DOWS.map(w=>`<label class="wm-dw"><input type="checkbox" data-wmtday="${esc(t.id)}|${w}"${dy.includes(w) ? ' checked' : ''}${off ? ' disabled' : ''}><span>${DN[w]}</span></label>`).join('')}</span></td>`
        + `<td class="wm-tx"><button type="button" class="ic-btn" data-wmtdel="${esc(t.id)}" title="팀 지우기" aria-label="${esc(t.name||'새 팀')} 지우기">${TRASH}</button></td></tr>`; }).join('')}</tbody></table></div>` : '<p class="empty">팀이 없습니다.</p>')
      + `<div class="sy-setrow"><button type="button" class="btn" data-wmteamadd>＋ 팀 추가</button></div><p class="err wm-tyerr" data-wmteamerr hidden></p>`; };
  //  근무유형 = 시간만 (2026-12-12 운영팀 「이름 넣는 것을 없애줘 · 그냥 시간으로」): 이름 칸 없음 · 저장된 이름(name)은 그대로 둠 · 같은 시간이 이미 있으면 새로 더하거나 그 시간으로 바꾸지 못함(예전부터 같은 시간인 둘은 그대로)
  const tKey=t=>t.in+'|'+t.out;
  const dupNew=()=>{ let B=[]; try{ B=(JSON.parse(base).types||[]); }catch(_){} const was={}; B.forEach(t=>{ was[t.id]=tKey(t); });
    return D.types.find((t,i)=>was[t.id]!==tKey(t) && D.types.some((x,k)=>k!==i && tKey(x)===tKey(t))); };   // 새로 넣었거나 시간을 바꾼 것 가운데 다른 유형과 시간이 같은 것
  const dupMsg=t=>`같은 시간의 근무유형이 이미 있습니다 (${opsWmTypeLab(t)}).`;
  const freeTime=()=>{ const has=new Set(D.types.map(tKey)), pad=n=>String(n).padStart(2,'0'); for(const m of [540, 570, 600, 450, 420, 630, 660, 390, 360]){ const t={in:`${pad(Math.floor(m/60))}:${pad(m%60)}`, out:`${pad(Math.floor((m+540)/60))}:${pad(m%60)}`}; if(!has.has(tKey(t))) return t; } return null; };
  const typeHTML=()=>`<div class="wm-list">${D.types.map((t,i)=>`<div class="wm-row wm-ty">${SY.timeSel(t.in, {attrs:`data-wmti="${i}"`, def:t.in, label:'출근'})}<span class="wm-dash">–</span>${SY.timeSel(t.out, {attrs:`data-wmto="${i}"`, def:t.out, label:'퇴근'})}<button type="button" class="win-x in-row" data-wmtx="${i}" title="빼기" aria-label="근무유형 빼기">×</button></div>`).join('')}</div>`
    + `<div class="sy-setrow"><button type="button" class="btn" data-wmtadd>＋ 근무유형</button></div><p class="err wm-tyerr" data-wmtyerr hidden></p>`;
  const tyErr=m=>{ const p=R() && R().querySelector('[data-wmtyerr]'); if(p){ p.textContent=m||''; p.hidden=!m; } };
  const box=(k, html)=>`<div data-wmsec="${k}">${html}</div>`;
  const paint=k=>{ const s=R() && R().querySelector(`[data-wmsec="${k}"]`); if(s) s.innerHTML = k==='mem' ? memHTML() : k==='team' ? teamHTML() : typeHTML(); };
  const newTypeId=()=>{ for(const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){ if(!D.types.some(t=>t.id===c)) return c; } return 'T'+Math.random().toString(36).slice(2,6); };
  async function pull(quiet){ const [j, m]=await Promise.all([SY.list(), SY.call({action:'members'}).catch(()=>null)]); items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]);
    names=[...new Set(((m && m.members)||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko'));
    //  누구나 엶 (2026-12-12 운영팀 「누구나 다 할 수 있도록」 — 2026-12-09 의 「근태 관리자만」을 바꿈)
    teamH=hOf(items, OPS_TEAM_ID); POS=opsWorkPos(hOf(items, 'workcfg')||{}); const h=hOf(items, OPS_WM_ID)||{};
    D={types:opsWmTypes(h).map(t=>({id:t.id, name:t.name||'', in:t.in, out:t.out})), teamPos:{...(h.teamPos||{})}, teamOff:{...(h.teamOff||{})}, teamType:{...(h.teamType||{})}, teamDays:{}, by:{}, tAdd:[], tDel:[], tRen:{}, tOrd:null};
    Object.entries(h.teamDays||{}).forEach(([k, L])=>{ if(Array.isArray(L)) D.teamDays[k]=L.filter(w=>w>=0 && w<=6); });
    Object.entries(h.by||{}).forEach(([n, x])=>{ D.by[n]={...(x||{}), ...(Array.isArray(x && x.days) ? {days:x.days.slice()} : {})}; });
    base=snap(); if(!only && !tfSet){ tf=''; tfSet=true; }   // 처음 = 전체 (멤버관리와 같게 · 2026-12-12)
    return true; }
  async function open(o){ o=o||{}; only=String(o.only||''); host=null; if(!(await pull())) return;
    //  순서 = 팀 기본 구분 → 멤버 → 근무유형 · 열면 맨 위 항목 (2026-12-19 운영팀 「근무 기본에서 팀 기본 구분이랑 멤버 메뉴 순서 바꾸기」)
    const secs=[{key:'mem', label:only ? '근무유형' : '멤버', html:box('mem', memHTML())}]; if(!only){ secs.unshift({key:'team', label:'팀 기본 구분', html:box('team', teamHTML())}); secs.push({key:'type', label:'근무유형', html:box('type', typeHTML())}); }
    api=SY.settings({id:'wmWin', title:only ? '내 근무유형' : '근무 기본', top:'<p class="err" data-wmerr hidden></p><button type="button" class="btn primary" data-wmsave>저장</button>', sections:secs,
      onClose:()=>{ if(D && snap()!==base && !confirm('저장하지 않은 수정이 있습니다. 닫을까요?')) return false; D=null; }});
    dirty(); err(''); api.open(secs[0].key); sortBind(); }
  //  설정 창 안에 끼우기 (근무일정표)
  async function mount(root, o){ o=o||{}; only=''; host=null; D=null; if(!(await pull(true))) return false; host=root; hostCb=o.onDirty||null; hostErr=o.onErr||null; root.setAttribute('data-wmhost', '1'); ['mem', 'team', 'type'].forEach(paint); sortBind(); return true; }
  const unmount=()=>{ if(host){ host.removeAttribute('data-wmhost'); host=null; hostCb=hostErr=null; D=null; } };
  const setPos=L=>{ if(!host || !D || !Array.isArray(L)) return; POS=L; paint('mem'); paint('team'); };   // 설정 창에서 구분을 고치는 중이면 그 목록으로
  const isDirty=()=>!!(host && D && snap()!==base);
  const IN='#wmWin,[data-wmhost]';
  document.addEventListener('change', e=>{ const t=e.target; if(!D || !t.closest || !t.closest(IN)) return; const d=t.dataset;
    if(d.wmtf!=null){ tf=t.value; const b=R().querySelector('[data-wmbody]'); if(b) b.innerHTML=memRows(); return; }
    if(d.wmpos!=null){ const o=rowOf(d.wmpos); if(t.value==='__off') o.off=1; else { delete o.off; o.pos=t.value || opsWmTeamPos(D, teamH, d.wmpos); } const b=R().querySelector('[data-wmbody]'); if(b) b.innerHTML=memRows(); }   // 「근무표에 넣지 않음」 = 그 사람만 근무표에서 뺌(off · 기본 구분 값은 그대로 둠 · 2026-12-12)   // 팀 기본과 같은 것을 골라도 그 값을 자기 값으로 (2026-12-12 · 팀 기본을 나중에 바꿔도 이 사람 것은 그대로)
    else if(d.wmtype!=null){ rowOf(d.wmtype).type=t.value || opsWmTeamType(D, teamH, d.wmtype); }
    else if(d.wmhol!=null){ const o=rowOf(d.wmhol); if(t.value) o.hol=1; else delete o.hol; }
    else if(d.wmday!=null){ const [n, w]=d.wmday.split('|'), o=rowOf(n), S=new Set(Array.isArray(o.days) ? o.days : (tdOf(n)||DOWS)); if(t.checked) S.add(+w); else S.delete(+w); o.days=[...S]; }
    else if(d.wmteam!=null){ if(t.value==='__off'){ D.teamOff[d.wmteam]=1; D.teamPos[d.wmteam]=''; } else { delete D.teamOff[d.wmteam]; D.teamPos[d.wmteam]=t.value; } paint('team'); const b=R().querySelector('[data-wmbody]'); if(b) b.innerHTML=memRows(); }
    else if(d.wmtty!=null){ D.teamType[d.wmtty]=t.value; const b=R().querySelector('[data-wmbody]'); if(b) b.innerHTML=memRows(); }
    else if(d.wmtday!=null){ const [id, w]=d.wmtday.split('|'), S=new Set(Array.isArray(D.teamDays[id]) ? D.teamDays[id] : DOWS); if(t.checked) S.add(+w); else S.delete(+w); D.teamDays[id]=[...S]; const b=R().querySelector('[data-wmbody]'); if(b) b.innerHTML=memRows(); }
    else { const ti=t.closest('[data-wmti]'), to=t.closest('[data-wmto]'); if(ti) D.types[+ti.dataset.wmti].in=SY.timeRead(ti); else if(to) D.types[+to.dataset.wmto].out=SY.timeRead(to); else return; D.types=opsWmTSort(D.types); const dp=dupNew(); tyErr(dp ? dupMsg(dp) : ''); paint('type'); paint('mem'); paint('team'); }   // 시각을 바꾸면 바로 시작 · 끝 시각 순서로 다시 놓음 (2026-12-17)
    dirty(); });
  document.addEventListener('click', e=>{ const t=e.target; if(!D || !t.closest || !t.closest(IN)) return;
    if(t.closest('[data-wmtadd]')){ const f=freeTime(); if(!f){ tyErr('근무유형이 너무 많습니다. 쓰지 않는 것을 먼저 빼 주세요.'); return; } D.types.push({id:newTypeId(), name:'', in:f.in, out:f.out}); D.types=opsWmTSort(D.types); paint('type'); paint('mem'); paint('team'); dirty(); return; }
    const x=t.closest('[data-wmtx]'); if(x){ if(D.types.length<2){ err('근무유형을 하나 이상 두어 주세요.'); return; } const [g]=D.types.splice(+x.dataset.wmtx, 1); Object.values(D.by).forEach(o=>{ if(o.type===g.id) o.type=''; }); Object.keys(D.teamType).forEach(k=>{ if(D.teamType[k]===g.id) D.teamType[k]=''; }); err(''); paint('type'); paint('mem'); paint('team'); dirty(); return; }
    if(t.closest('[data-wmteamadd]')){ const id=tNewId(); D.tAdd.push({id, name:''}); tErr(''); paint('team'); dirty(); const i=R().querySelector(`[data-wmtname="${id}"]`); if(i) i.focus(); return; }
    const td=t.closest('[data-wmtdel]'); if(td){ const id=td.dataset.wmtdel, k=D.tAdd.findIndex(x=>x.id===id);
      if(k>=0){ D.tAdd.splice(k, 1); delete D.teamPos[id]; delete D.teamOff[id]; delete D.teamType[id]; delete D.teamDays[id]; tErr(''); paint('team'); dirty(); return; }   // 아직 저장하지 않은 새 팀 = 그냥 뺌
      const n=tCount(teamH, id), nm=opsTeamName(teamH, id); if(n){ tErr(`${n}명이 이 팀에 있습니다 — 먼저 옮겨 주세요.`); return; }
      if(!confirm(`「${nm}」 팀을 지울까요?`)) return; D.tDel.push(id); tErr(''); paint('team'); dirty(); return; }
    if(t.closest('[data-wmsave]')) save(t.closest('[data-wmsave]')); });
  document.addEventListener('input', e=>{ const t=e.target; if(!D || !t.closest || !t.closest(IN) || t.dataset.wmtname==null) return; const id=t.dataset.wmtname, x=D.tAdd.find(z=>z.id===id);
    if(x) x.name=t.value; else { const o=opsTeams(teamH).find(z=>z.id===id); if(!o) return; if(tName(t.value)===tName(o.name)) delete D.tRen[id]; else D.tRen[id]=t.value; }   // 이미 있는 팀 = 처음 이름과 같아지면 바꾸지 않은 것
    tErr(''); dirty(); });
  //  팀 순서 끌기 — 놓으면 그 순서를 들고 있다가 「저장」 때 (헌법 스물셋 · 공통 모듈)
  const sortBind=()=>{ const el=R() && R().querySelector('[data-wmsec="team"]'); if(el) SY.sortable(el, {item:'tr[data-wmtid]', onEnd:rows=>{ if(!D) return; D.tOrd=rows.map(r=>r.dataset.wmtid); tErr(''); dirty(); }}); };
  //  팀 목록 저장 (teamdb) — 최신 줄에 더한 팀 · 지운 팀만 · 그사이 지울 팀에 멤버가 들어왔거나 같은 이름이 생겼으면 저장하지 않음
  async function teamCommit(){ const who=SY.user()||{}, j=await SY.list(), L=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]), it=L.find(x=>x.id===OPS_TEAM_ID && !x.deleted), now=new Date().toISOString();
    let h=null; try{ h=JSON.parse((it && it.history)||'null'); }catch(_){} h=h||{}; h.teams=Array.isArray(h.teams) ? h.teams : []; h.of=h.of||{};
    const del=D.tDel.filter(id=>h.teams.some(t=>t && t.id===id)), add=D.tAdd.map(t=>({id:t.id, name:tName(t.name)})), ren=Object.entries(D.tRen).map(([id, n])=>[id, tName(n)]).filter(([id])=>h.teams.some(t=>t && t.id===id && !del.includes(id)));
    for(const id of del){ const n=tCount(h, id); if(n) throw new Error(`「${opsTeamName(h, id)}」 팀에 ${n}명이 있습니다 — 먼저 옮겨 주세요.`); }
    const keep=h.teams.filter(t=>!(t && del.includes(t.id))).map(t=>{ const r=t && ren.find(x=>x[0]===t.id); return r && r[1]!==tName(t.name) ? {...t, name:r[1]} : t; }), rn=ren.filter(([id, n])=>{ const o=h.teams.find(t=>t && t.id===id); return o && tName(o.name)!==n; });
    for(const t of [...keep.filter(x=>rn.some(r=>r[0]===x.id)), ...add]){ if(opsTeams({teams:[...keep, ...add]}).some(x=>x.id!==t.id && tName(x.name)===tName(t.name))) throw new Error(`「${tName(t.name)}」 팀이 이미 있습니다.`); }
    let T=[...keep, ...add]; const ord=D.tOrd; if(ord){ const ix=t=>{ const i=ord.indexOf(t && t.id); return i<0 ? 1e9 : i; }; T=T.map((t,i)=>[t,i]).sort((a,b)=>(ix(a[0])-ix(b[0])) || (a[1]-b[1])).map(x=>x[0]); }
    const moved=JSON.stringify([...keep, ...add].map(t=>t && t.id))!==JSON.stringify(T.map(t=>t && t.id));
    const what=[...add.map(t=>`더함 ${t.name}`), ...del.map(id=>`뺌 ${opsTeamName(h, id)}`), ...rn.map(([id, n])=>`이름 ${opsTeamName(h, id)} → ${n}`), ...(moved ? ['순서'] : [])].join(' · ') || '그대로';
    h.teams=T; h.log=[...(h.log||[]), {at:now, by:who.name||'', what:'팀 목록 · '+what}].slice(-200);
    const item={...(it||{}), id:OPS_TEAM_ID, callType:(it && it.callType)||'팀설정', saved:(it && it.saved)||now, takenBy:(it && it.takenBy)||who.name||'', owner:'', summary:('팀 · 팀 목록 · '+what).slice(0,120), history:JSON.stringify(h)};
    delete item.date; delete item.org;
    await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item}); if(window.SY_TEAM && SY_TEAM.take) SY_TEAM.take([item]); teamH=h; }
  //  commit = 저장만 (바뀐 것이 없으면 false · 못 하면 글이 든 Error) — 창을 닫고 'sy-wm' 을 알리는 것은 부르는 쪽
  async function commit(){ if(snap()===base) return false;
    { const tb=tBad(); if(tb){ tErr(tb); throw new Error(tb); } }
    if(D.tAdd.length || D.tDel.length || tMoved()){ try{ await teamCommit(); }catch(x){ const m=x && x.code==='bad_key' ? SY.authFail() : x && x.message && !x.code ? x.message : '팀을 저장하지 못했습니다: '+((x && (x.code||x.message))||''); tErr(m); throw new Error(m); }
      D.tAdd=[]; D.tDel=[]; D.tRen={}; D.tOrd=null; paint('team'); paint('mem'); if(snap()===base) return true; }
    const C=clean(), bad=C.types.find(t=>!t.in || !t.out || t.out<=t.in); if(bad) throw new Error('근무유형의 퇴근은 출근보다 늦어야 합니다.'); const dp=dupNew(); if(dp){ tyErr(dupMsg(dp)); throw new Error(dupMsg(dp)); }
    const B=JSON.parse(base), who=SY.user()||{}, ch=[...new Set([...Object.keys(B.by), ...Object.keys(C.by)])].filter(n=>JSON.stringify(B.by[n]||null)!==JSON.stringify(C.by[n]||null));
    try{ const j=await SY.list(), L=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]), it=L.find(x=>x.id===OPS_WM_ID && !x.deleted), h=hOf(L, OPS_WM_ID)||{}, now=new Date().toISOString();
      //  그사이 다른 사람이 고친 것을 덮지 않게: 사람 줄은 내가 바꾼 사람만 · 팀 기본 · 근무유형 목록은 바꿨을 때만
      h.by={...(h.by||{})}; ch.forEach(n=>{ if(C.by[n]) h.by[n]=C.by[n]; else delete h.by[n]; });
      if(JSON.stringify(B.teamPos)!==JSON.stringify(C.teamPos)) h.teamPos=C.teamPos;
      if(JSON.stringify(B.teamOff||{})!==JSON.stringify(C.teamOff)) h.teamOff=C.teamOff;
      if(JSON.stringify(B.teamType||{})!==JSON.stringify(C.teamType)) h.teamType=C.teamType;
      if(JSON.stringify(B.teamDays||{})!==JSON.stringify(C.teamDays)) h.teamDays=C.teamDays;
      if(JSON.stringify(B.types)!==JSON.stringify(C.types)) h.types=C.types;
      h.log=[...(h.log||[]), {at:now, by:who.name||'', what:`근무 기본 저장${ch.length ? ` · 멤버 ${ch.length}명` : ''}`}].slice(-200);
      const item={...(it||{}), id:OPS_WM_ID, callType:(it && it.callType)||OPS_WM_CT, saved:(it && it.saved)||now, takenBy:(it && it.takenBy)||who.name||'', owner:'', summary:'근무 기본 (구분 · 근무유형)', history:JSON.stringify(h)};
      delete item.date; delete item.org;
      await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item});
      base=snap(); tidyAfter(L, withWm(L, item)); return true; }
    catch(x){ throw new Error(x && x.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((x && (x.code||x.message))||'')); } }
  async function save(b){ if(snap()===base){ D=null; api.close(); return; } b.disabled=true; err('');
    try{ await commit(); D=null; api.close(); document.dispatchEvent(new CustomEvent('sy-wm')); }
    catch(x){ err(x.message); }
    finally{ b.disabled=false; } }
  //  한 사람의 근무 기본만 바로 저장 (멤버관리 표 — 고르면 바로 저장 · 2026-12-12): fn(그 사람 값) 으로 고침 · 최신 줄을 받아 그 사람만 바꿔 저장 · 끝나면 'sy-wm' · 돌려줌 = 저장한 근무 기본
  async function setOne(name, fn){ const who=SY.user()||{};
    try{ const j=await SY.list(), L=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]), it=L.find(x=>x.id===OPS_WM_ID && !x.deleted), h=hOf(L, OPS_WM_ID)||{}, now=new Date().toISOString();
      const o={...((h.by||{})[name]||{})}; fn(o); const x={}; if(o.off) x.off=1; if(o.pos) x.pos=o.pos; if(o.type) x.type=o.type; if(Array.isArray(o.days)) x.days=o.days.slice().sort(); if(o.hol) x.hol=1;
      h.by={...(h.by||{})}; if(Object.keys(x).length) h.by[name]=x; else delete h.by[name];
      h.log=[...(h.log||[]), {at:now, by:who.name||'', what:`근무 기본 저장 · 멤버 1명`}].slice(-200);
      const item={...(it||{}), id:OPS_WM_ID, callType:(it && it.callType)||OPS_WM_CT, saved:(it && it.saved)||now, takenBy:(it && it.takenBy)||who.name||'', owner:'', summary:'근무 기본 (구분 · 근무유형)', history:JSON.stringify(h)};
      delete item.date; delete item.org;
      await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item});
      document.dispatchEvent(new CustomEvent('sy-wm')); tidyAfter(L, withWm(L, item)); return h; }
    catch(x){ throw new Error(x && x.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((x && (x.code||x.message))||'')); } }
  //  예전 출퇴근 시각 정리 (2026-12-19 운영팀 「방법 2」 — 근무유형을 바꿨는데 근무표 칸마다 예전 시각이 적혀 남아 그 시각으로 계산되던 일)
  //   근무표 칸(work… 달 줄 cells[날짜][구분] = [{s, in, out, m}])의 그 사람 시각은 근무유형보다 먼저 쓰임(js/work 02-summary effOf · 이름 밑줄) — 오늘부터 앞날 칸만 봄(지난 날 · 근태는 그대로)
  //   정리 = 칸의 in · out · 시각 메모(m 이 「9」 · 「8:30」 처럼 시각인 것)만 지움 — 사람 배치 · 다른 메모 · 휴가는 그대로 · 달 줄마다 저장 한 번 · 그 달 수정 기록에 한 줄
  //   미리 체크 = 지금 근무유형과 같은 시각(밑줄만 남은 것) · 근무유형 목록에 있는 시각(예전 근무유형이 남긴 것으로 봄) · 근무유형을 바꿔 저장했으면 바뀌기 전 근무유형의 시각 — 그 밖(그날만 따로 넣은 10:00 등)은 체크 없이 보여 사람이 고름
  const okT=t=>/^\d{2}:\d{2}$/.test(String(t||'')) ? t : '';
  const mkIn=x=>{ const g=String((x && x.m)||'').trim().match(/^(\d{1,2})(?:\s*[:시]\s*(\d{2}))?/); return g && +g[1]<24 ? `${String(+g[1]).padStart(2,'0')}:${g[2]||'00'}` : ''; };
  const today=()=>SY.ymd(new Date());
  const wkRe=/^work(\d{4})(\d{2})(t[a-z0-9]+)?$/;
  //  앞날 칸 가운데 시각이 적힌 것 → [{id, d, n, in, out}]
  const tScan=(L, from)=>{ const out=[]; (L||[]).forEach(it=>{ const g=it && !it.deleted && wkRe.exec(String(it.id||'')); if(!g || `${g[1]}-${g[2]}`<from.slice(0,7)) return; let W=null; try{ W=JSON.parse(it.history||'null'); }catch(_){} if(!W) return;
    Object.entries(W.cells||{}).forEach(([d, C])=>{ if(d<from) return; const seen=new Set(); Object.values(C||{}).forEach(X=>(X||[]).forEach(x=>{ if(!x || !x.s || seen.has(x.s)) return; const i=okT(x.in)||mkIn(x), o=okT(x.out); if(!i && !o) return; seen.add(x.s); out.push({id:it.id, d, n:x.s, in:i, out:o}); })); }); });
    return out; };
  const tFit=(e, t)=>!!t && (!e.in || e.in===t.in) && (!e.out || e.out===t.out);   // 칸 시각이 그 시각(근무유형 등)과 맞나 — 적힌 쪽만 견줌
  const hm=t=>t ? `${+t.slice(0,2)}:${t.slice(3)}` : '';
  const pairTxt=g=>[g.in ? `${hm(g.in)} 출근` : '', g.out ? `${hm(g.out)} 퇴근` : ''].filter(Boolean).join(' · ');
  const md=d=>`${+d.slice(5,7)}/${+d.slice(8)}`;
  //  사람 · 시각마다 묶음 → [{n, in, out, E:[칸], on(미리 체크)}] · pre(e, n) = 미리 체크할지
  const tGroups=(E, pre)=>{ const M=new Map(); E.forEach(e=>{ const k=e.n+'|'+e.in+'|'+e.out; if(!M.has(k)) M.set(k, {n:e.n, in:e.in, out:e.out, E:[], on:pre(e)}); M.get(k).E.push(e); });
    return [...M.values()].sort((a, b)=>a.n.localeCompare(b.n, 'ko') || (b.on-a.on) || (a.in+a.out).localeCompare(b.in+b.out)); };
  const preOf=L=>{ const tys=opsWmTypes(hOf(L, OPS_WM_ID)||{}); return e=>{ const D0=opsAttDef(L, e.n); return tFit(e, D0) || tys.some(t=>tFit(e, t)); }; };
  let tWin=null, tG=[], tDone=null;
  const twErr=m=>{ const p=tWin && tWin.win.querySelector('[data-wte]'); if(p){ p.textContent=m||''; p.hidden=!m; } };
  function tidyOpen(G, msg, done){ tG=G; tDone=done||null;
    const days=G.reduce((s, g)=>s+g.E.length, 0), html=`${msg ? `<p class="wm-tmsg">${esc(msg)}</p>` : ''}<div class="wm-tlist">${G.map((g, i)=>{ const ds=g.E.map(e=>e.d).sort();
      return `<label class="wm-trow"><input type="checkbox" data-wtg="${i}"${g.on ? ' checked' : ''}><span class="wm-tn">${esc(g.n)}</span><span class="wm-tt">${esc(pairTxt(g))}</span><span class="wm-td">${g.E.length}일 · ${esc(md(ds[0]))}${ds.length>1 ? ` ~ ${esc(md(ds[ds.length-1]))}` : ''}</span></label>`; }).join('')}</div>`;
    tWin=SY.settings({id:'wmTidy', title:'예전 출퇴근 시각 정리', top:'<p class="err" data-wte hidden></p><button type="button" class="btn primary" data-wtok>지우기</button>', sections:[{key:'t', label:`앞날 ${days}일`, html}], onClose:()=>{ tG=[]; }});
    tWin.root.classList.add('wm-tidy'); twErr(''); tWin.open('t'); }
  //  고른 묶음의 칸 시각을 지움 — 달 줄마다 최신을 받아 그 칸이 아직 같은 시각일 때만
  async function tidyRun(G){ const who=SY.user()||{}, byId=new Map(); G.forEach(g=>g.E.forEach(e=>{ if(!byId.has(e.id)) byId.set(e.id, []); byId.get(e.id).push(e); }));
    const j=await SY.list(), L=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]), now=new Date().toISOString(); let n=0;
    for(const [id, E] of byId){ const it=L.find(x=>x.id===id && !x.deleted); let h=null; try{ h=JSON.parse((it && it.history)||'null'); }catch(_){} if(!h || !h.cells) continue;
      const done=[]; E.forEach(e=>{ Object.values(h.cells[e.d]||{}).forEach(X=>(X||[]).forEach(x=>{ if(!x || x.s!==e.n || (okT(x.in)||mkIn(x))!==e.in || okT(x.out)!==e.out) return; delete x.in; delete x.out; if(mkIn(x)) delete x.m; done.push(e); })); });
      if(!done.length) continue; n+=new Set(done.map(e=>e.n+'|'+e.d)).size;
      const P=[...new Set(done.map(e=>e.n))], T=[...new Set(done.map(e=>pairTxt(e)))], ds=new Set(done.map(e=>e.d)).size, what=`예전 출퇴근 시각 정리 · ${P[0]}${P.length>1 ? ` 외 ${P.length-1}명` : ''} · ${ds}일 · ${T.join(', ')} → 근무유형`;
      h.log=[...(h.log||[]), {at:now, by:who.name||'', what, ...(h.fixed ? {reason:'근무유형이 바뀜'} : {})}].slice(-300);
      const item={...it, history:JSON.stringify(h), summary:`근무일정표 ${id.slice(4,8)}-${id.slice(8,10)} · ${what}`.slice(0,120)}; delete item.date; delete item.org;
      await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item}); }
    return n; }
  document.addEventListener('click', async e=>{ const t=e.target; if(!t.closest) return;
    if(t.closest('[data-wmtidy]')){ const b=t.closest('[data-wmtidy]'); b.disabled=true; try{ const j=await SY.list(), L=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]), G=tGroups(tScan(L, today()), preOf(L)); if(!G.length){ b.hidden=true; return; } tidyOpen(G, '', ()=>tidyMark(true)); }catch(x){ err('불러오지 못했습니다. 다시 눌러 주세요.'); } finally{ b.disabled=false; } return; }
    const ok=t.closest('[data-wtok]'); if(!ok || !tWin) return; const G=[...tWin.win.querySelectorAll('[data-wtg]')].filter(c=>c.checked).map(c=>tG[+c.dataset.wtg]).filter(Boolean);
    if(!G.length){ twErr('지울 시각을 골라 주세요.'); return; } ok.disabled=true; twErr('');
    try{ const n=await tidyRun(G); tG=[]; tWin.close(); SY.toast(n ? `${n}칸의 예전 시각을 지웠습니다` : '그사이 바뀌어 지울 칸이 없습니다'); const f=tDone; tDone=null; if(f) f(); document.dispatchEvent(new CustomEvent('sy-wm')); }
    catch(x){ twErr(x && x.code==='bad_key' ? SY.authFail() : '지우지 못했습니다: '+((x && (x.code||x.message))||'')); }
    finally{ ok.disabled=false; } });
  //  근무 기본 창의 「예전 시각 정리」 단추 — 미리 체크될 칸이 있을 때만 보임
  const tidyCnt=L=>{ const pre=preOf(L); return tScan(L, today()).filter(pre).length; };
  const tidyMark=async fresh=>{ let L=items; if(fresh){ try{ const j=await SY.list(); L=items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]); }catch(_){ return; } } const b=R() && R().querySelector('[data-wmtidy]'); if(b) b.hidden=!tidyCnt(L); };
  //  근무유형을 바꿔 저장한 뒤 (근무 기본 창 · 근무일정표 설정 · 멤버관리 표): 시각이 바뀐 사람의 앞날 칸에 예전 시각이 남았으면 묻기
  //   L0 = 저장 전 자료 · L1 = 저장 뒤 자료(근무 기본 줄만 바뀐 것)
  function tidyAfter(L0, L1){ try{ const E=tScan(L1, today()); if(!E.length) return; const ch=new Map();
      [...new Set(E.map(e=>e.n))].forEach(n=>{ const a=opsAttDef(L0, n), b=opsAttDef(L1, n); if(a.in!==b.in || a.out!==b.out) ch.set(n, {a, b}); });
      if(!ch.size) return; const pre=preOf(L1), G=tGroups(E.filter(e=>ch.has(e.n)), e=>tFit(e, ch.get(e.n).a) || pre(e)), on=G.filter(g=>g.on); if(!on.length) return;
      const P=[...new Set(on.map(g=>g.n))], days=new Set(on.flatMap(g=>g.E.map(e=>e.n+'|'+e.d))).size;
      tidyOpen(G, `${P[0]}${P.length>1 ? ` 외 ${P.length-1}명` : ''}의 앞으로 ${days}일 칸에 예전 출퇴근 시각이 남아 있습니다. 지우고 바뀐 근무유형으로 맞출까요?`); }catch(_){} }
  const withWm=(L, item)=>[...L.filter(x=>x.id!==OPS_WM_ID), item];
  window.SY_WM={open, mount, unmount, isDirty, commit, setPos, cells, setOne};
})();
