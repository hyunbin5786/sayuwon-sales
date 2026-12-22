// ▣ js/work/05-rules.js — 근무 규칙 창(달 시작 · 다시 채우기 · 사람마다 구분 · 휴무 요일 · 근무표 만들기)
  // ---------- 근무 규칙 (달 시작 · 다시 채우기 · 2026-12-01 「휴무 규칙」에서 이름을 바꿈 · 사람마다 구분 · 휴무 요일 — 출근 시각은 묻지 않음(기본 8시)) ----------
  let rrows=[], rpos=[], rout=[];
  const rsort = L => L.sort((a,b)=>show(a.name).localeCompare(show(b.name), 'ko') || a.name.localeCompare(b.name, 'ko'));
  const rsnap = (A, O) => JSON.stringify([A, O.map(r=>r.name)]);
  //  근무 규칙 = 사람마다 요일별 구분 (2026-12-01 밤 운영팀 「근무장소도 여러 개고 요일별로 다르다」 — 예: 화요일만 치허문 · 월요일만 곡신문): rules[이름] = {by:{요일(0=일 … 6=토): 구분 id 또는 ''(휴무)}, pos(가장 많은 구분), off(휴무 요일)}
  //   예전 규칙 {pos, off}(구분 하나 + 쉬는 요일)도 그대로 읽힘 (byOf) · pos · off 는 예전 화면 · 설정이 읽도록 함께 적어 둠
  const byOf = (r, ok) => { if(r && r.by && typeof r.by==='object') return Object.fromEntries(DOWS.map(w=>{ const v=r.by[w]; return [w, v && ok(v) ? v : '']; }));
    const p = r && r.pos && ok(r.pos) ? r.pos : '', off=(r && r.off)||[]; return Object.fromEntries(DOWS.map(w=>[w, off.includes(w) ? '' : p])); };
  const ruleAll = by => { const s=[...new Set(DOWS.map(w=>by[w]||'').filter(Boolean))]; return s.length===1 ? s[0] : s.length ? '__' : ''; };   // 「모든 요일」 칸의 값 (휴무는 빼고 봄)
  const mainPos = by =>{ const c={}; Object.values(by||{}).forEach(v=>{ if(v) c[v]=(c[v]||0)+1; }); return (Object.entries(c).sort((a,b)=>b[1]-a[1])[0]||[''])[0]; };
  //  새 달은 지난달 것을 그대로 받아옴 (2026-12-01 운영팀 「우선 전달에 있는 것을 그대로」): 지난달의 근무자 · 근무 규칙 · 구분 → 지난달에 없던 새 멤버(뺀 사람 말고)는 뒤에 · 지난달이 없으면 설정
  //  팀 (2026-12-03): 만들 때 창 위 「팀」에서 고름(rteam · 그 달에 아직 근무표가 없는 팀만) · 근무자 = 그 팀의 지난달 근무자 + 그 팀 멤버(멤버관리의 팀) — 그 팀의 지난달이 없으면 그 팀 멤버 모두 (구분 · 규칙은 팀 없음의 지난달을 빌려 옴)
  let rteam='';
  const memRule = (n, ok) => { const p=opsWmPos(WM(), teamH, n), dy=opsWmDays(WM(), teamH, n); return p && ok(p) ? {pos:p, off:dy ? CDOWS.filter(w=>!dy.includes(w)) : []} : null; };   // 근무 요일 = 자기 것 → 팀 기본 → 모든 요일 (2026-12-12)
  //  근무 규칙 = 근무유형 (2026-12-09 운영팀 「근무규칙이랑 근무유형이 하나로 합쳐지게 · 근무유형대로 근무규칙이 정해지는 걸로」): 「근무 규칙」 단추 · 창을 쓰지 않고, 근무 기본(js/workmem.js)의 멤버마다 기본 구분 · 근무 요일이 곧 규칙
  //   근무자 = 기본 구분이 있는 멤버(자기 것 · 없으면 팀의 것) · 근무 요일 = 그 구분 · 나머지 = 휴무 — 「근무표 만들기」는 이대로 바로 만들고, 근무유형을 저장하면 보고 있는 달도 이대로 다시 채울지 물음
  //   근무유형 창 = 근태 관리자(와 관리자 계정)만 · 근태 관리자는 멤버관리 「직책」이 팀장인 사람 가운데서 고름
  const wmOk = () => !!me && (attAdm().includes(me) || SY_TEAM.admin());
  const wmSee = () => !!me;   // 근무 기본(멤버 근무유형 · 팀 기본 구분 · 근무유형)을 보고 고치는 것은 누구나 (2026-12-12 운영팀 「누구나 다 할 수 있도록」 · 멤버관리 표와 같은 자료) — 저장 뒤 그 달 근무표를 다시 채울지 묻는 것(wmApply)은 예전대로 근태 관리자만
  function wmRules(P){ const ok=id=>P.some(p=>p.id===id), out=new Set(cfg.out||[]), rules={}, staff=[], need=[];   // need = 여러 팀의 기본 구분이 서로 달라 직접 정해야 하는 사람 (2026-12-10 · 정하기 전에는 근무자로 넣지 않음)
    memNames.filter(n=>!out.has(n) && !opsWmOff(WM(), teamH, n)).forEach(n=>{ const m=memRule(n, ok); if(!m){ if(opsWmTeamPosAll(WM(), teamH, n).filter(ok).length>1) need.push(n); return; }   /* 근무표에 넣지 않는 팀에만 든 사람은 뺌 (2026-12-10) */ const by=Object.fromEntries(DOWS.map(w=>[w, m.off.includes(w) ? '' : m.pos]));
      rules[n]={by, pos:m.pos, off:DOWS.filter(w=>!by[w]).sort()}; staff.push(n); });
    return {rules, staff, need}; }
  async function makeNow(){ if(W) return; await memP; await load({mem:1}); if(W) return; rteam='';   // 만들기 직전에 멤버 · 근무 기본을 새로 받음 — 방금 멤버관리에서 고친 것으로 만들게 (2026-12-15)
    const prev=opsWorkNorm(hist(opsWorkId(opsYmAdd(ym,-1))), cfg); rpos = prev && prev.posv===2 && Array.isArray(prev.pos) && prev.pos.length ? clone(prev.pos) : clone(posList());
    const {rules, staff, need}=wmRules(rpos);
    if(!staff.length){ toast(need.length ? `멤버 근무유형에서 기본 구분을 정해 주세요: ${need.map(show).join(', ')}` :wmOk() ? '근무유형에서 멤버의 기본 구분을 먼저 넣어 주세요' : '근태 관리자가 근무유형을 먼저 넣어야 합니다'); if(wmOk()) cfgOpen('wmmem'); return; }
    try{ const now=new Date().toISOString(), days={};
      monthDays(ym).forEach(d=>{ const h=HOL[d.slice(5)]||closedDay(d)||(isHolDay(d) ? '공휴일' : ''); if(h) days[d]={label:h, hol:1}; });
      const next=await putRow(opsWorkId(ym), MT, h=>{ if(h) return null; return {ym, staff, rules, ruleOut:[], pos:clone(rpos), posv:2, cells:fillCells(rules, staff), days, made:{at:now, by:me}, fixed:null, log:[{at:now, by:me, what:'근무표 만들기 (근무유형대로 채움)'}]}; }, `근무일정표 ${ym} · 만들기`);
      if(!next){ toast('그사이 다른 사람이 이 달 근무표를 만들었습니다.'); load(); return; }
      team=''; urlSet(); W=opsWorkNorm(next, cfg); render(); toast(`${ymLab(ym)} 근무표를 만들었습니다.${need.length ? ` 기본 구분을 정하지 않아 빠진 사람: ${need.map(show).join(', ')}` : ''}`); }
    catch(e){ toast(errMsg(e)); } }
  //  사람마다 바뀐 근무 기본 묻기 (2026-12-15 운영팀 「설정이 바뀌었더라도 초기화를 누르지 않으면 반영이 안 돼 · 어떤 팀의 누구가 이렇게 변경되었으니 반영할지 말지 물어보는 팝업」)
  //   보고 있는 달 근무표의 그 사람 규칙(W.rules — 요일별 구분)과 지금 근무 기본(멤버관리 · 설정 › 멤버 근무유형)의 규칙이 다르면 그 사람을 창에 보임 — 팀 · 이름 · 예전 → 새 것 · 고른 사람만 반영
  //   묻는 사람 = 근태 관리자 · 관리자 계정 · 팀장(askOk) · 팀장은 자기 팀 사람만 · 지난 달은 묻지 않음 · 반영은 이 달이면 오늘부터(지난 날 칸은 그대로) · 다음 달 이후면 그 달 전부 · 확정한 달이면 변경 사유(edit)
  //   「반영 안 함」 · 체크를 뺀 사람 = 이 브라우저에 그 값으로 기억(wk.wmSkip.YYYY-MM) — 그 사람 값이 또 바뀌면 다시 물음 · × = 이 창에서는 다시 묻지 않음(새로 열면 다시)
  //   근무유형(시각) · 「근무표에 넣지 않음」 은 묻지 않음 — 근무표에 적지 않고 지금 값을 바로 읽음(effOf · memOff)
  const ruleTxt = (r, P) => { const ok=id=>P.some(p=>p.id===id), by=byOf(r||{}, ok), L=DOWS.filter(w=>by[w]); if(!L.length) return '근무 없음';
    const ps=[...new Set(L.map(w=>by[w]))], nm=id=>(P.find(p=>p.id===id)||{}).name||'';
    return ps.length===1 ? `${nm(ps[0])} · ${L.map(w=>DN[w]).join('')}` : L.map(w=>`${DN[w]} ${nm(by[w])}`).join(' · '); };
  const skipKey = () => 'wk.wmSkip.'+ym, skipOf = () => SY.readJSON(skipKey(), {})||{};
  const wmSeen = new Set();   // 이 창에서 × 로 닫은 것 (이름|값)
  function wmDiff(){ if(!W || !askOk() || ym<today.slice(0,7)) return []; const P=mpos(), ok=id=>P.some(p=>p.id===id), {rules, staff}=wmRules(P), M=opsTeamsOf(teamH, me), lead=!wmOk() && M.length>0,   /* 팀장은 자기 팀 사람만 — 팀이 없으면 모두(헌법 스물넷과 같게) */ S=skipOf(), out=[];
    const sig = r => JSON.stringify(DOWS.map(w=>byOf(r||{}, ok)[w]||''));
    staff.forEach(n=>{ if(lead && !opsTeamsOf(teamH, n).some(t=>M.includes(t))) return;
      const o=((W.rules||{})[n]), had=(W.staff||[]).includes(n) && !!o, b=sig(rules[n]);
      if(had && sig(o)===b) return; if(S[n]===b || wmSeen.has(n+'|'+b)) return;
      out.push({n, b, from:had ? ruleTxt(o, P) : '', to:ruleTxt(rules[n], P), team:opsTeamsOf(teamH, n).map(t=>opsTeamName(teamH, t)).filter(Boolean).join(', ')}); });
    return out.sort((x, y)=>x.team.localeCompare(y.team, 'ko') || show(x.n).localeCompare(show(y.n), 'ko')); }
  let wmAskL=[], wmAskT=0;
  function wmAskSoon(ms){ clearTimeout(wmAskT); wmAskT=setTimeout(()=>{ if(!$('#wmAskModal').hidden) return; if(syncBusy()){ wmAskSoon(1500); return; } memP.then(wmAskOpen); }, ms==null ? 600 : ms); }
  function wmAskOpen(){ if(!$('#wmAskModal').hidden || syncBusy()) return; const L=wmDiff(); if(!L.length) return; wmAskL=L;
    $('#wmAskList').innerHTML = L.map((x, i)=>`<label class="wk-rst wk-wma"><input type="checkbox" data-wma="${i}" checked><span class="wk-wmw"><b>${esc(show(x.n))}</b>${x.team ? `<small>${esc(x.team)}</small>` : ''}<span class="wk-wmch">${x.from ? `${esc(x.from)} → ` : '새로 · '}${esc(x.to)}</span></span></label>`).join('');
    showErr('#wmAskErr', ''); openM('#wmAskModal'); }
  const wmAskPick = () => [...document.querySelectorAll('#wmAskList [data-wma]')].map(c=>({x:wmAskL[+c.dataset.wma], on:c.checked})).filter(o=>o.x);
  const wmSkipSave = L => { if(!L.length) return; const S=skipOf(); L.forEach(x=>{ S[x.n]=x.b; }); SY.writeJSON(skipKey(), S); };
  $('#wmAskModal .win-x').addEventListener('click', ()=>{ wmAskL.forEach(x=>wmSeen.add(x.n+'|'+x.b)); });
  $('#wmAskNo').onclick = () => { wmSkipSave(wmAskL); closeM('#wmAskModal'); };
  $('#wmAskOk').onclick = async () => { const A=wmAskPick(), L=A.filter(o=>o.on).map(o=>o.x); if(!L.length){ showErr('#wmAskErr', '반영할 사람을 골라 주세요'); return; }
    if(!W) return; rpos=mpos(); const {rules}=wmRules(rpos), names=L.map(x=>x.n), from = ym===today.slice(0,7) ? today : `${ym}-01`;
    if(names.some(n=>!rules[n])){ closeM('#wmAskModal'); toast('그사이 근무 기본이 또 바뀌었습니다. 잠시 뒤 다시 물어봅니다.'); return; }
    closeM('#wmAskModal'); wmSkipSave(A.filter(o=>!o.on).map(o=>o.x));
    await edit(h=>{ const S=new Set(names); h.rules=h.rules||{}; h.staff=h.staff||[]; h.cells=h.cells||{};
      names.forEach(n=>{ const o=h.rules[n]||{}; h.rules[n]={...rules[n], ...(o.d1 ? {d1:o.d1} : {}), ...(o.d2 ? {d2:o.d2} : {})}; if(!h.staff.includes(n)) h.staff.push(n); });
      h.ruleOut=(h.ruleOut||[]).filter(n=>!S.has(n));
      Object.keys(h.cells).forEach(d=>{ if(d<from) return; const C=h.cells[d]||{}; Object.keys(C).forEach(p=>{ C[p]=(C[p]||[]).filter(x=>!(x && S.has(x.s))); if(!C[p].length) delete C[p]; }); if(!Object.keys(C).length) delete h.cells[d]; });
      const F=fillCells(h.rules, names); Object.keys(F).forEach(d=>{ if(d<from) return; const C=h.cells[d]=h.cells[d]||{}; Object.keys(F[d]).forEach(p=>{ C[p]=[...(C[p]||[]), ...F[d][p]]; }); }); },
      `근무 기본 반영 · ${names.map(show).join(', ')}${from>`${ym}-01` ? ` (${+from.slice(8)}일부터)` : ''}`); };
  //  「팀별 초기화」 (2026-12-19 머리 줄에서 없앴다가 2026-12-21 운영팀 「설정 창에 다시 넣어」 로 설정 창 항목으로 되살림 · 동작 · 권한 · 확인 글은 예전 그대로) — 바뀐 근무 기본은 askOk 의 「근무 기본이 바뀐 사람」 창도 그대로
  //  초기화 (2026-12-12 운영팀 「초기화 버튼 · 어떤 팀까지 초기화할지 선택 · 선택한 영역에 대해서만」): 고른 팀의 근무자만 이 달 칸을 근무유형(기본 구분 · 근무 요일)대로 다시 채움
  //   다른 팀 사람의 칸 · 날 이름 · 구분은 그대로 · 그 사람의 근무 기간(d1 · d2)은 지킴 · 손으로 옮긴 칸 · 그날만 넣은 시각 · 이름표 메모는 근무유형대로 돌아감 · 여러 팀에 든 사람은 그 팀 가운데 하나라도 고르면 들어감
  //   확정 뒤에는 변경 사유를 물음(edit) · 수정 기록에 「초기화 · 팀 이름」
  //  확정 현황 + 확정 취소 + 초기화를 설정 창 한 항목으로 (2026-12-22 운영팀 「확정 현황에서 바로 확정 취소 버튼 · 거기에 초기화 버튼도 · 하나로 합치자 · 자신의 팀만 선택 · 관리자는 모든 것」 — 따로 있던 「팀별 초기화」 항목을 없앰)
  //   현황은 누구나 봄 · 단추는 팀 줄마다(같은 날 「각 행별로 · 내가 소속한 팀에게만 그 버튼이 보이고 다른 팀의 것은 안 보이게」) — rsTeams 의 팀 줄에만 「확정 취소」(확정된 팀) · 「초기화」(근무자가 있는 팀)
  //  누가 어느 팀을 (2026-12-17 운영팀 「팀별 초기화는 근태 관리자만 자신이 속한 팀에 대해서 · 여기에 기록된 팀은 멤버 관리에 있는 것을 근거로」 · 2026-12-22 「자신의 팀만」 으로 남의 팀은 뺌):
  //   관리자(멤버관리 직책) = 모든 팀 + 팀 없음 · 근태 관리자(모두의 attAdmins 나 그 팀의 attAdminsBy) = 멤버관리에서 자기가 든 팀만 · 그 밖 = 보기만
  const rsTeams = () => { if(!me) return []; if(SY_TEAM.admin()) return [...TEAMS().map(t=>t.id), rsNone];
    const mine=opsTeamsOf(teamH, me); return TEAMS().map(t=>t.id).filter(id=>mine.includes(id) && (attAdm().includes(me) || admOf(id).includes(me))); };
  const rsNone='-';   // 팀이 없는 근무자 묶음 (팀이 하나도 없으면 「전체」)
  function fixDraw(){ if(!W) return; rpos=mpos(); const {staff}=wmRules(rpos), AT=allTeams(), can=new Set(rsTeams());
    const cnt=id=>staff.filter(n=>id===rsNone ? !opsTeamsOf(teamH, n).length : opsTeamsOf(teamH, n).includes(id)).length;
    const at=f=>`${esc(SY.dateDisp(String(f.at||'').slice(0,10)))}${f.by ? ` · ${esc(f.by)}` : ''}`;
    const R=AT.map(id=>({id, name:teamLab(id), f:fixT(id), st:1})); if(!AT.length) R.push({id:rsNone, name:'전체', f:W.fixed, st:1}); else if(can.has(rsNone) && cnt(rsNone)) R.push({id:rsNone, name:'팀 없음', f:null, st:0});
    const bt=r=>!can.has(r.id) ? '' : `${r.f ? `<button type="button" class="btn sm" data-unfix="${esc(r.id)}">확정 취소</button>` : ''}${cnt(r.id) ? `<button type="button" class="btn sm" data-reset="${esc(r.id)}">초기화</button>` : ''}`;
    $('#fixStat').innerHTML = `<li class="wk-fixh"><span>${esc(ymLab(ym))}</span><span>${AT.length ? `${R.filter(r=>r.f).length} / ${AT.length}팀 확정` : ''}</span></li>`
      + R.map(r=>`<li><span>${esc(r.name)} <small>${cnt(r.id)}명</small></span>${r.st ? `<span class="wk-tag${r.f ? ' ok' : ''}">${r.f ? '확정' : '작성 중'}</span>` : '<span></span>'}<small class="wk-fixd">${r.f ? at(r.f) : ''}</small><span class="wk-fixb">${bt(r)}</span></li>`).join('');
    showErr('#resetErr', ''); }
  const fsNames = ids => ids.map(id=>id!==rsNone ? teamLab(id) : allTeams().length ? '팀 없음' : '전체').join(', ');
  $('#fixStat').addEventListener('click', e=>{ const b=e.target.closest('[data-unfix],[data-reset]'); if(!b || !W) return; const id=b.dataset.unfix||b.dataset.reset; if(!rsTeams().includes(id)) return; if(b.dataset.unfix) unfix([id]); else resetT([id]); });
  //  확정 취소 = 고른 팀의 확정 표시만 지움(근무 칸은 그대로) · 예전 표 전체 확정(fixed)이면 나머지 팀은 확정인 채로 fixedT 로 옮김 · 수정 기록에 「확정 취소 · 팀 이름」
  async function unfix(ids){ const one=!allTeams().length, T=ids.filter(id=>one ? !!W.fixed : id!==rsNone && !!fixT(id)); if(!T.length){ fixDraw(); return; }
    const names=fsNames(T); if(!(await ask(`${ymLab(ym)} 근무표에서 ${names} 확정을 취소할까요?`, '확정 취소', '닫기'))) return;
    await mchange(h=>{ if(one){ if(!h.fixed) return false; h.fixed=null; return; }
      const F={...(h.fixedT||{})}; if(h.fixed){ allTeams().forEach(t=>{ if(!F[t]) F[t]=h.fixed; }); h.fixed=null; }
      const L=T.filter(t=>F[t]); if(!L.length) return false; L.forEach(t=>{ delete F[t]; }); h.fixedT=F; }, `확정 취소 · ${names}`); fixDraw(); }
  async function resetT(ids){ rpos=mpos(); const {rules, staff}=wmRules(rpos), hit=n=>{ const L=opsTeamsOf(teamH, n); return L.length ? L.some(t=>ids.includes(t)) : ids.includes(rsNone); }, L=staff.filter(hit);
    if(!L.length){ showErr('#resetErr', '이 팀에 근무자가 없습니다'); return; }
    const names=fsNames(ids);
    if(!(await ask(`${ymLab(ym)} 근무표에서 ${names} ${L.length}명의 칸을 근무유형대로 다시 채울까요?\n손으로 고친 칸도 근무유형대로 바뀝니다.`, '초기화'))) return;
    await edit(h=>{ const S=new Set(L); h.rules=h.rules||{}; h.staff=h.staff||[]; h.cells=h.cells||{};
      L.forEach(n=>{ const o=h.rules[n]||{}; h.rules[n]={...rules[n], ...(o.d1 ? {d1:o.d1} : {}), ...(o.d2 ? {d2:o.d2} : {})}; if(!h.staff.includes(n)) h.staff.push(n); });
      h.ruleOut=(h.ruleOut||[]).filter(n=>!S.has(n));
      Object.keys(h.cells).forEach(d=>{ const C=h.cells[d]||{}; Object.keys(C).forEach(p=>{ C[p]=(C[p]||[]).filter(x=>!(x && S.has(x.s))); if(!C[p].length) delete C[p]; }); if(!Object.keys(C).length) delete h.cells[d]; });
      const F=fillCells(h.rules, L); Object.keys(F).forEach(d=>{ const C=h.cells[d]=h.cells[d]||{}; Object.keys(F[d]).forEach(p=>{ C[p]=[...(C[p]||[]), ...F[d][p]]; }); }); }, `초기화 · ${names} (근무유형대로 다시 채움)`); fixDraw(); }
  const askOk = () => wmOk() || (!!me && SY_TEAM.isLead(teamH, me));   // 바뀐 근무 기본 반영을 묻는 사람(wmDiff) — 예전 그대로: 근태 관리자 · 관리자 계정 · 팀장(팀장은 자기 팀 사람만)
  async function ruleOpen(t){ if(!W) await memP;
    if(!W){ rteam = t!=null ? t : (team||''); const F=freeTeams(); if(!rteam && F.length){ const mineL=opsTeamsOf(teamH, me); rteam = (F.find(x=>mineL.includes(x.id))||F[0]).id; } }   // 팀이 있으면 팀 없음 근무표는 새로 만들지 않음
    const tm=W ? (team||'') : rteam, pv=opsYmAdd(ym,-1), P0=hist(opsWorkId(pv, tm)), P1=!P0 && tm ? hist(opsWorkId(pv)) : null;
    const prev=opsWorkNorm(P0||P1, cfg), out=new Set(cfg.out||[]);
    //  팀 근무표는 멤버관리의 팀에 맞춤 (2026-12-04 운영팀 「팀 변경 · 근무규칙을 누르면 이 사람들이 추가되게」): 그 팀에 새로 든 사람은 뒤에 더하고 · 팀에서 빠진 사람은 뺌 — 「저장」해야 그 달에 들어감 (멤버 목록 · 팀을 못 받았으면 그대로)
    const sync = !!(tm && teamH && memNames.length), inT = n => !sync || inTeam(n, tm);
    const wStaff = W ? (W.staff||[]) : [];
    const staff = W ? (sync ? [...wStaff.filter(inT), ...roster(tm).filter(n=>!wStaff.includes(n))] : wStaff) : P0 && (P0.staff||[]).length ? [...P0.staff.filter(n=>memNames.includes(n) && !out.has(n) && inT(n)), ...roster(tm).filter(n=>!P0.staff.includes(n))] : roster(tm);
    const TR=$('#ruleTeamRow'), TL=TEAMS().filter(x=>x.id===rteam || !rowsOf(ym).some(r=>r.team===x.id)); TR.hidden = true;
    if(!W && TL.length) $('#ruleTeam').innerHTML = (rteam && !TL.some(x=>x.id===rteam) ? `<option value="${esc(rteam)}" selected>${esc(teamLab(rteam))}</option>` : '') + TL.map(x=>`<option value="${esc(x.id)}"${x.id===rteam?' selected':''}>${esc(x.name)}</option>`).join('');
    rpos = W ? mpos() : prev && prev.posv===2 && Array.isArray(prev.pos) && prev.pos.length ? clone(prev.pos) : clone(posList());   // 새 구분 목록(posv 2)으로 만든 지난달만 그 달 구분을 받아옴 · 아니면 설정의 구분
    const ok = id => rpos.some(p=>p.id===id);
    const rowOf = n => { const base=(cfg.staff||[]).find(s=>s.name===n)||{}; let r=(W && (W.rules||{})[n]) || (prev && (prev.rules||{})[n]) || {pos:base.pos||''};
      if(!W && !DOWS.some(w=>byOf(r, ok)[w])){ const m=memRule(n, ok); if(m) r=m; }   // 받아올 규칙이 없으면(또는 그 구분이 이제 없으면) 근무 기본 — 그 사람(없으면 그 팀)의 기본 구분 · 근무 요일
      const S=(W && (W.rules||{})[n])||{};   // 근무 기간은 그 달 것만 (지난달 기간은 받아오지 않음)
      return {name:n, by:byOf(r, ok), d1:S.d1||'', d2:S.d2||''}; };
    //  × 로 뺀 사람 (2026-12-05 운영팀 「x 로 지우면 완전히 사라지는 게 아니라 선택 안 되게 · 다시 되살릴 수 있게 · 근무 규칙에 오면 다시 뜨지 않게」): 그 달 근무표의 ruleOut(이름 목록)에 남김 — 새 달은 지난달 것을 받아옴 · 팀 멤버여도 근무자로 다시 넣지 않음 · 표 아래 흐린 줄 + 「되살리기」
    const outN = new Set((W ? W.ruleOut : prev && prev.ruleOut)||[]), live = n => !memNames.length || memNames.includes(n) || wStaff.includes(n);
    rrows = rsort(staff.filter(n=>!outN.has(n)).map(rowOf));   // 이름 ㄱㄴㄷ 순 (2026-12-05 운영팀)
    rout = rsort([...outN].filter(live).map(rowOf));
    rBase = W ? rsnap(rsort(wStaff.filter(n=>!outN.has(n)).map(rowOf)), rout) : '';   // 저장된 그 달 규칙 — 다르면 「저장」에 노란 점 (헌법 여섯)
    if(W){ const add=rrows.filter(r=>!wStaff.includes(r.name)).length, del=wStaff.filter(n=>!rrows.some(r=>r.name===n) && !outN.has(n)).length;
      if(add || del) toast(`멤버관리 팀에 맞춰 ${[add ? add+'명 더함' : '', del ? del+'명 뺌' : ''].filter(Boolean).join(' · ')}`); }
    $('#ruleTitle').textContent=`${ymLab(ym)}${tm || TEAMS().length ? ' '+teamLab(tm) : ''} 근무 규칙`;
    $('#ruleSave').textContent = W ? '규칙대로 다시 채우기' : '만들기';
    const keep=$('#ruleKeep'); if(keep) keep.remove();
    if(W) $('#ruleSave').insertAdjacentHTML('beforebegin', `<button type="button" class="btn" id="ruleKeep">규칙만 저장</button>`);
    ruleDraw(); showErr('#ruleErr', ''); $('#ruleAdd').value=''; openM('#ruleModal'); }
  let rBase='';
  const ruleDirty = () => { const on = !!W && !!rBase && rsnap(rrows, rout)!==rBase; ['#ruleKeep', '#ruleSave'].forEach(s=>{ const b=$(s); if(b) b.classList.toggle('dirty', on); }); };
  function ruleDraw(){ ruleDirty(); const P=rpos, opt = (v, first) => `${first}${P.map(p=>`<option value="${esc(p.id)}"${p.id===v?' selected':''}>${esc(p.name)}</option>`).join('')}`;
    $('#ruleTbl').innerHTML = `<thead><tr><th>근무자</th><th>모든 요일</th>${DOWS.map(w=>`<th class="wk-rdh${w===6?' sat':w===0?' sun':''}">${DN[w]}</th>`).join('')}<th>기간</th><th></th></tr></thead><tbody>`
      + (rrows.length ? rrows.map((r,i)=>`<tr><td class="wk-rn">${esc(show(r.name))}${show(r.name)!==r.name?`<small>${esc(r.name)}</small>`:''}</td>`
        + (()=>{ const same=ruleAll(r.by);   // 휴무를 빼고 일하는 요일이 모두 한 구분이면 그 구분 · 모두 휴무면 휴무 · 여러 구분에서 일하면 「—」 (2026-12-01 밤)
          return `<td><select class="wk-rall" data-rall="${i}" title="모든 요일을 이 구분으로">${opt(same, `<option value="__"${same==='__'?' selected':''}>—</option><option value=""${same===''?' selected':''}>휴무</option>`)}</select></td>`; })()
        + DOWS.map(w=>`<td><select class="wk-rb${r.by[w] ? '' : ' off'}" data-rb="${i}|${w}" aria-label="${esc(show(r.name))} ${DN[w]}요일">${opt(r.by[w], `<option value=""${r.by[w] ? '' : ' selected'}>휴무</option>`)}</select></td>`).join('')
        + `<td><button type="button" class="btn sm wk-rspan${r.d1 || r.d2 ? ' on' : ''}" data-rspan="${i}" title="근무 기간 (그날부터 · 그날까지)" aria-label="${esc(show(r.name))} 근무 기간">${esc(spanTxt(r))}</button></td>`
        + `<td><button type="button" class="wk-x" data-rx="${i}" title="이 달에서 빼기" aria-label="${esc(r.name)} 빼기">×</button></td></tr>`).join('')
        : `<tr><td colspan="11" class="empty">근무자가 없습니다.</td></tr>`)
      + rout.map((r,i)=>`<tr class="wk-rout"><td class="wk-rn">${esc(show(r.name))}${show(r.name)!==r.name?`<small>${esc(r.name)}</small>`:''}</td><td colspan="9" class="wk-routt">뺌</td><td><button type="button" class="wk-x wk-back" data-rback="${i}" title="되살리기" aria-label="${esc(show(r.name))} 되살리기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 3v6h6"/></svg></button></td></tr>`).join('') + `</tbody>`; }
  const mdS = d => `${+d.slice(5,7)}/${+d.slice(8)}`;
  const spanTxt = r => { const a=(r && r.d1)||'', b=(r && r.d2)||''; return a && b ? (a===b ? mdS(a) : `${mdS(a)}~${mdS(b)}`) : a ? `${mdS(a)}부터` : b ? `${mdS(b)}까지` : '전체'; };
  //  근무 기간 창 (2026-12-04): 그 사람이 이 달 근무표에 드는 첫날 · 끝날 — 비우면 처음 · 끝까지 · 「확인」은 표에만 넣고 저장은 「만들기」 · 「규칙만 저장」 · 「다시 채우기」
  let spI=-1;
  function spanOpen(i){ const r=rrows[i]; if(!r) return; spI=i; const days=monthDays(ym);
    $('#spTitle').textContent=`근무 기간 · ${show(r.name)}`;
    ['#spD1', '#spD2'].forEach((s, k)=>{ const p=$(s); p.min=days[0]; p.max=days[days.length-1]; p.value=(k ? r.d2 : r.d1)||''; SY.dateBox(p, {clearKey:true, ph:k ? '끝까지' : '처음부터', bad:m=>showErr('#spErr', m)}); if(p.__paintBox) p.__paintBox(); });
    showErr('#spErr', ''); openM('#spanModal'); }
  $('#spClr').onclick = () => { ['#spD1', '#spD2'].forEach(s=>{ const p=$(s); p.value=''; if(p.__paintBox) p.__paintBox(); }); };
  $('#spOk').onclick = () => { const r=rrows[spI]; if(!r) return; const a=$('#spD1').value, b=$('#spD2').value, days=monthDays(ym), first=days[0], last=days[days.length-1];
    if([a, b].some(v=>v && (v<first || v>last))){ showErr('#spErr', `${ymLab(ym)} 안의 날짜를 골라 주세요.`); return; }
    if(a && b && a>b){ showErr('#spErr', '끝날이 첫날보다 앞입니다.'); return; }
    r.d1 = a===first ? '' : a; r.d2 = b===last ? '' : b; closeM('#spanModal'); ruleDraw(); };
  $('#ruleTbl').addEventListener('change', e=>{ const t=e.target, d=t.dataset;
    if(d.rb!=null){ const [i, w]=d.rb.split('|').map(Number); rrows[i].by[w]=t.value; t.classList.toggle('off', !t.value);
      const all=t.closest('tr').querySelector('[data-rall]'); if(all) all.value=ruleAll(rrows[i].by); ruleDirty(); }   // 「모든 요일」 칸도 맞춤
    //  「모든 요일」에서 구분을 고르면 일하는 요일만 그 구분으로(휴무 요일은 그대로 · 모두 휴무였으면 모든 요일) · 「휴무」를 고르면 모든 요일 휴무
    if(d.rall!=null && t.value!=='__'){ const r=rrows[+d.rall], work=DOWS.filter(w=>r.by[w]); (t.value && work.length ? work : DOWS).forEach(w=>{ r.by[w]=t.value; }); ruleDraw(); } });
  $('#ruleTbl').addEventListener('click', e=>{ const s=e.target.closest('[data-rspan]'); if(s){ spanOpen(+s.dataset.rspan); return; }
    const k=e.target.closest('[data-rback]'); if(k){ const [r]=rout.splice(+k.dataset.rback, 1); if(r){ rrows.push(r); rsort(rrows); } ruleDraw(); return; }
    const b=e.target.closest('[data-rx]'); if(!b) return; const [r]=rrows.splice(+b.dataset.rx, 1); if(r){ rout.push(r); rsort(rout); } ruleDraw(); });   // × = 뺀 사람 줄로(지우지 않음)
  //  근무자 더하기: 멤버관리에 있는 사람만 (2026-12-18 운영팀 「멤버관리에 있는 사람만 넣어지도록」 — 예전에는 멤버가 아니면 멤버관리에 이름만 만들었음(임시 사번 NEW-…))
  //   멤버 목록을 아직 못 받았으면 한 번 더 받아 보고 · 그래도 없으면 넣지 않음
  async function addName(inp, has, errId){ const name=inp.value.trim().replace(/\s+/g,' '); if(!name) return null;
    if(has(name)){ showErr(errId, '이미 있는 근무자입니다.'); return null; }
    if(!memNames.includes(name)) await memPull(true);
    if(!memNames.length){ showErr(errId, '멤버 목록을 받지 못했습니다. 다시 눌러 주세요.'); return null; }
    if(!memNames.includes(name)){ showErr(errId, '멤버관리에 없는 사람입니다. 멤버관리에서 먼저 넣어 주세요.'); return null; }
    inp.value=''; showErr(errId, ''); return name; }
  $('#ruleAddBtn').onclick = async () => { const b=$('#ruleAddBtn'); b.disabled=true;
    try{ const nm=$('#ruleAdd').value.trim().replace(/\s+/g,' '), oi=rout.findIndex(r=>r.name===nm);
      if(nm && oi>=0){ rrows.push(rout.splice(oi, 1)[0]); rsort(rrows); $('#ruleAdd').value=''; showErr('#ruleErr', ''); ruleDraw(); return; }   // 뺀 사람 이름을 다시 넣으면 되살리기
      const n=await addName($('#ruleAdd'), x=>rrows.some(r=>r.name===x), '#ruleErr'); if(n){ const base=(cfg.staff||[]).find(s=>s.name===n)||{}; const okP=id=>rpos.some(p=>p.id===id); rrows.push({name:n, by:byOf(memRule(n, okP)||{pos:base.pos||''}, okP)}); rsort(rrows); ruleDraw(); } }
    finally{ b.disabled=false; } };
  $('#ruleAdd').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#ruleAddBtn').click(); } });
  const rulesObj = () => Object.fromEntries(rrows.map(r=>[r.name, {by:{...r.by}, pos:mainPos(r.by), off:DOWS.filter(w=>!r.by[w]).sort(), ...(r.d1 ? {d1:r.d1} : {}), ...(r.d2 ? {d2:r.d2} : {})}]));
  //  공휴일 (2026-12-17 운영팀 「공휴일에 휴무를 하는 계약 · 근무를 하는 계약」): 공통 달력의 공휴일(syIsHoliday) · 양력 고정 공휴일(HOL) · 이 근무표에서 「공휴일」로 표시한 날 — 멤버의 「공휴일」 칸이 휴무(처음 값)면 그날은 넣지 않음
  const isHolDay = d => !!((window.syIsHoliday && syIsHoliday(d)) || HOL[d.slice(5)] || (((W && W.days)||{})[d]||{}).hol);
  const holOff = (n, d) => isHolDay(d) && !opsWmHolWork(WM(), n);
  function fillCells(rules, staff){ const C={};
    monthDays(ym).forEach(d=>{ if(closedDay(d)) return; const w=dowOf(d); staff.forEach(n=>{ if(!spanIn(rules[n], d) || untilOut(n, d) || holOff(n, d)) return; const p=byOf(rules[n]||{}, id=>rpos.some(q=>q.id===id))[w]; if(!p) return;   // 요일별 구분 (예전 규칙 pos · off 도 byOf 가 읽음) · 근무 기간 밖의 날은 넣지 않음
      C[d]=C[d]||{}; (C[d][p]=C[d][p]||[]).push({s:n}); }); });
    return C; }
  //  「규칙만 저장」 때 근무 기간이 바뀐 사람 · 새로 더한 사람의 칸만 고침 (2026-12-04): 기간에서 빠진 날 = 그 사람을 그날 칸에서 뺌 · 새로 든 날 = 규칙(요일별 구분)대로 넣음 · 나머지 날(그 앞의 칸)은 그대로
  const spanOld = h => Object.fromEntries((h.staff||[]).map(n=>{ const r=(h.rules||{})[n]||{}; return [n, {d1:r.d1||'', d2:r.d2||''}]; }));
  const spanSame = (o, r) => !!o && (o.d1||'')===((r && r.d1)||'') && (o.d2||'')===((r && r.d2)||'');
  function spanApply(h, rules, staff, old){ const C=h.cells=h.cells||{}, P=(h.pos && h.pos.length) ? h.pos : rpos, ok=id=>P.some(q=>q.id===id); let did=false;
    staff.forEach(n=>{ const o=old[n], r=rules[n]||{}; if(spanSame(o, r)) return; const by=byOf(r, ok);
      monthDays(ym).forEach(d=>{ const was=!!o && spanIn(o, d), now=spanIn(r, d); if(was===now) return; const D=C[d]=C[d]||{};
        if(was){ Object.keys(D).forEach(k=>{ const L=D[k]||[], M=L.filter(x=>!(x && x.s===n)); if(M.length!==L.length){ D[k]=M; did=true; } }); return; }
        const p=by[dowOf(d)]; if(!p || closedDay(d) || holOff(n, d) || Object.values(D).some(L=>(L||[]).some(x=>x && x.s===n))) return; (D[p]=D[p]||[]).push({s:n}); did=true; }); });
    return did; }
  //  수정 기록 · 사유 창에 보일 글: 기간이 바뀐 사람 · 새로 더한 사람
  const spanWhat = () => { const old=W ? spanOld(W) : {}; return rrows.filter(r=>!spanSame(old[r.name], r)).map(r=>old[r.name] ? `${show(r.name)} 근무 기간 ${spanTxt(old[r.name])} → ${spanTxt(r)}` : `${show(r.name)} 더함 (${spanTxt(r)})`).concat(W ? rout.filter(r=>(W.staff||[]).includes(r.name)).map(r=>`${show(r.name)} 뺌`) : []); };
  //  규칙에 적은 구분과 새 근무자는 설정(workcfg)의 근무자에도 (지난달이 없을 때의 처음 값)
  async function cfgStaffSync(){ const L=rrows.map(r=>({name:r.name, pos:mainPos(r.by)}));
    await putRow(CFG, CFGT, h=>{ h=h||{}; const S=Array.isArray(h.staff) ? h.staff.map(s=>({...s})) : []; let n=0;
      L.forEach(r=>{ const s=S.find(x=>x.name===r.name); if(s){ if(s.pos!==r.pos){ s.pos=r.pos; n++; } } else { S.push({name:r.name, show:'', pos:r.pos}); n++; } });
      if(!n) return null; h.staff=S; h.log=[...(h.log||[]), {at:new Date().toISOString(), by:me, what:`근무자 구분 (${ymLab(ym)} 근무 규칙)`}].slice(-200); return h; }, '근무일정표 설정 · 근무자');
    cfg=hist(CFG)||cfg; }
  $('#ruleSave').onclick = async () => { if(!rrows.length){ showErr('#ruleErr', '근무자를 더해 주세요.'); return; }
    const rules=rulesObj(), staff=rrows.map(r=>r.name), b=$('#ruleSave');
    if(W){ if(!(await ask(`${ymLab(ym)} 칸을 모두 비우고 근무 규칙대로 다시 채웁니다.`, '다시 채우기'))) return;
      closeM('#ruleModal'); await edit(h=>{ h.rules=rules; h.staff=staff; h.ruleOut=rout.map(r=>r.name); if(!(h.pos||[]).length) h.pos=clone(rpos); h.cells=fillCells(rules, staff); }, '근무 규칙대로 다시 채움'); cfgStaffSync().catch(()=>{}); return; }
    b.disabled=true; showErr('#ruleErr', '');
    try{ const now=new Date().toISOString(), [y,m]=ym.split('-'), days={};
      monthDays(ym).forEach(d=>{ const h=HOL[d.slice(5)]||closedDay(d)||(isHolDay(d) ? '공휴일' : ''); if(h) days[d]={label:h, hol:1}; });
      const tn=rteam ? teamLab(rteam) : '', tw=rteam ? {team:rteam, teamName:tn} : {};   // 팀 근무표 = 줄 id 뒤에 팀 id · 팀 이름도 적어 둠(팀을 지워도 이름이 보이게)
      const next=await putRow(opsWorkId(ym, rteam), MT, h=>{ if(h) return null; return {ym, ...tw, staff, rules, ruleOut:rout.map(r=>r.name), pos:clone(rpos), posv:2, cells:fillCells(rules, staff), days, made:{at:now, by:me}, fixed:null, log:[{at:now, by:me, what:`근무표 만들기${tn ? ' · '+tn : ''} (근무 규칙대로 채움)`}]}; }, `근무일정표 ${ym}${tn ? ' '+tn : ''} · 만들기`);
      if(!next){ showErr('#ruleErr', `그사이 다른 사람이 이 달 ${tn ? tn+' ' : ''}근무표를 만들었습니다.`); load(); return; }
      team=rteam; urlSet(); W=opsWorkNorm(next, cfg); closeM('#ruleModal'); render(); toast(`${ymLab(ym)} ${tn ? tn+' ' : ''}근무표를 만들었습니다.`); cfgStaffSync().catch(()=>{}); }
    catch(e){ showErr('#ruleErr', errMsg(e)); }
    finally{ b.disabled=false; } };
  document.addEventListener('click', async e=>{ if(!e.target.closest('#ruleKeep')) return; const rules=rulesObj(), staff=rrows.map(r=>r.name), chg=spanWhat();
    if(chg.length && !(W && W.fixed) && !(await ask(`${chg.join('\n')}\n기간이 바뀐 날의 칸만 고치고 나머지 칸은 그대로 둡니다.`, '저장'))) return;
    closeM('#ruleModal');
    await edit(h=>{ const old=spanOld(h); h.rules=rules; h.staff=staff; h.ruleOut=rout.map(r=>r.name); spanApply(h, rules, staff, old); }, `근무 규칙 · 근무자 저장${chg.length ? ' · '+chg.join(' · ') : ''}`); cfgStaffSync().catch(()=>{}); });

