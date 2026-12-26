// ▣ js/common/02-sy-who-time-tools.js — SY 묶음 계속: 담당 여러 명(names · whoList · whoBtn · teamPick) · 과업 알림 시각(timeBtn · timeSel) · 작은 도구(toast · saveSt · ask)
  // ---- 담당 여러 명 (2026-11-30 · 운영팀 「추후과업에서 담당자를 1명 이상 · 모든 곳에서 마찬가지」) ----
  //  과업(단체 · 개인고객 추후 과업 t): t.who = 첫 사람(예전 화면이 읽음) · t.whos = 두 사람 이상일 때 모두. 누구든 체크하면 그 과업은 끝남(과업은 하나)
  //  개인 업무(「개인업무」 줄 d): d.owner = 첫 사람 · d.owners = 두 사람 이상일 때 모두. 「A, B」 처럼 쉼표로 적힌 글(설정 · 프로모션 담당자)도 SY.names 로 나눔
  names: v => [...new Set((Array.isArray(v) ? v : String(v||'').split(/\s*[,，]\s*/)).map(s=>String(s||'').trim()).filter(Boolean))],
  //  관리자 계정(admin)은 과업 담당이 될 수 없다 (2026-12-16 운영팀 「admin 은 단체고객과 개인고객 모두에서 추후과업의 담당자가 될 수 없어」): 과업 담당 · 과업을 할 사람을 읽는 곳은 관리자 계정 이름을 빼고 읽음
  //   저장된 이름은 고치지 않음(보일 때 판단) — 과업 담당이 관리자 계정뿐이면 담당이 없는 것으로 읽혀 기본(영업 담당 · 통화 담당)이 하고, 그 담당도 관리자 계정이면 taskOwn 이 비어 「담당 없는 예약 과업」(공통 업무)으로
  whoList: t => !t ? [] : SY.noAdm(Array.isArray(t.whos) && t.whos.length ? t.whos : [t.who]),
  //  예약 · 응대의 과업을 기본으로 할 사람 = 담당(owner · 없으면 받은 사람) · 관리자 계정이면 '' (위 whoList 와 같은 규칙 · 단체 나의 할일 taskForMe · 개인고객 pMine · pTaskWho · 첫 화면 dashRecs)
  taskOwn: r => { const o=String((r && (r.owner||r.takenBy)) || '').trim(); return o && !SY.noAdm([o]).length ? '' : o; },
  setWho: (t, list) => { const L=SY.names(list); if(L.length){ t.who=L[0]; if(L.length>1) t.whos=L; else delete t.whos; } else { delete t.who; delete t.whos; } return t; },
  ownersOf: (d, r) => SY.names(d && Array.isArray(d.owners) && d.owners.length ? d.owners : [(d && d.owner) || (r && r.takenBy)]),
  // 담당이 멤버관리에서 없어졌는지 (2026-12-11 운영팀 「담당자가 멤버관리에서 없어진 경우는 다 공통업무로 · 모두 들어가는 로직」): 담당들(owners) 가운데 지금 멤버(members)가 한 명도 없으면 그 이름들(= 전 담당), 아니면 null
  //  멤버 목록을 아직 모르면(빈 목록) 판단하지 않음(null) · 이름만 멤버(임시 사번)도 멤버 · 여러 명 중 한 명이라도 남아 있으면 그대로(남은 사람이 함)
  //  쓰는 곳: 첫 화면이 과업을 누구 줄에 둘지 정하는 한 곳(js/portal/02-dash-tasks.js dashRoute) — 어느 화면에서 만든 과업이든 여기를 지나감. 저장된 담당 이름은 고치지 않고 보일 때 판단
  gone: (owners, members) => { const M=SY.names(members), O=SY.names(owners); return M.length && O.length && !O.some(n=>M.includes(n)) ? O : null; },
  setOwners: (d, list) => { const L=SY.names(list); d.owner=L[0]||''; if(L.length>1) d.owners=L; else delete d.owners; return d; },
  // 통화 구분 없이 저장된 개인고객 응대 (2026-11-30 · js/personal.js toItem 에서 callType 이 주석 안에 들어가 빠졌던 것 — 16시쯤부터 새로 받은 응대):
  //  구분이 비면 단체 예약으로 읽혀 첫 화면 단체 칸 · 예약 현황에 뜨고 개인고객 목록에서 빠짐 → 개인고객 응대만 쓰는 수정 기록 칸(eds · reportTo · reserved)으로 알아보고
  //  pcFix 가 그 자리에서 「개인고객」으로 바꾼 뒤 서버에도 저장 (수정 기록 h 에 한 줄 · 한 브라우저에서 한 번)
  pcLost: r => { if(!r || r.deleted || r.callType) return false; try{ const h=JSON.parse(r.history||'{}'); return !!h && Array.isArray(h.eds) && 'reportTo' in h && 'reserved' in h; }catch(_){ return false; } },
  pcFix: items => { const L=(items||[]).filter(SY.pcLost); if(!L.length) return; const done=(SY._pcFixed ||= new Set()), now=new Date().toISOString(), me=(SY.user()||{}).name||'';
    L.forEach(r=>{ r.callType='개인고객'; if(done.has(r.id)) return; done.add(r.id); let h={}; try{ h=JSON.parse(r.history||'{}')||{}; }catch(_){}
      h.h=[...(Array.isArray(h.h)?h.h:[]), {t:now, by:me, what:'[통화 구분 복구] 개인고객'}]; r.history=JSON.stringify(h);
      const item={...r}; delete item._localAt; SY.call({action:'put', item}).then(()=>{ try{ SY.live.post({t:'put', item}); }catch(_){} }).catch(()=>done.delete(r.id)); }); },
  // 담당 여러 명 고르기 단추 — 누르면 멤버 체크 목록(아래 「담당 여러 명 고르기」). o = {sel:[고른 이름], names:[멤버], def:'기본 글자'(있으면 맨 위 「○○ (기본)」 = 아무도 안 고름), need:1(한 명 이상 꼭), attrs:'data-…', cls, title, what:'팀'(담당이 아닌 것을 고를 때 — 말풍선 · 빈 글 · 「멤버 아님」 빼기 · 2026-12-04)}
  //  고르고 「확인」(또는 바깥을 누름)하면 document 에 'sy-who' 이벤트: detail = {ds:단추의 data-…(복사), list:[고른 이름]} — 화면이 다시 그려져 단추가 없어져도 받음
  //  한 명만 · 볼 수 있는 팀 안에서 (2026-12-04 운영팀 「담당자는 볼 수 있는 팀 안에 있는 사람 중 1명」): one:1 = 하나만 체크(다른 사람을 고르면 앞 사람이 풀림) · team:'메뉴 열쇠'(1 = 지금 화면) = names 를 그 메뉴의 볼 수 있는 팀 소속만으로(SY_TEAM.pool · 팀이 안 정해졌으면 모두)
  //   이미 고른 사람이 팀 밖이면 지우지 않고 단추를 경고 글자색(.whopick.out) · 목록에 「(볼 수 있는 팀 밖)」 — 다시 고르게 · 팀 자료가 늦게 오면 그린 단추도 다시 맞춤(whoTeam)
  //  관리자 계정은 담당 후보에서 뺀다 (2026-12-11 운영팀 「담당에 admin 은 선택할 수 없게 · 관리자 계정이니 · 다른 곳도 모두」) — noAdm(이름들) = 멤버관리 직책 「관리자」를 뺀 것 · 이미 담당으로 들어 있는 것은 지우지 않음(목록에 체크된 채)
  //  pool:[이름] = 먼저 보일 후보를 화면이 정함(카페 메뉴 = F&B 팀) · 목록 아래 「다른 팀 보기」 = 모두 · 팀 밖 고른 사람은 경고 아님
  noAdm: names => { const N=SY.names(names); return typeof SY_TEAM!=='undefined' ? N.filter(n=>!SY_TEAM.isAcct(null, n)) : N; },
  whoBtn: o => { if(!o.what) o={...o, names:SY.noAdm(o.names)}; const sel=SY.names(o.sel), lab = sel.length ? sel[0]+(sel.length>1 ? ` 외 ${sel.length-1}` : '') : (o.def||'담당 없음');
    const tip = o.title || (sel.length ? (o.what||'담당')+': '+sel.join(', ') : (o.what||'담당')+' 고르기'), tk = o.team===1||o.team===true ? '' : String(o.team||'');
    //  only:[이름] · outLab:'이 팀 밖' = 후보를 화면이 직접 정함(근무일정표 = 보고 있는 근무표의 팀 · 2026-12-04) — 팀 밖 표시는 team 과 같음
    const ol = o.outLab || '볼 수 있는 팀 밖', t = o.only ? (()=>{ const ok=SY.names(o.only), names=SY.names(o.names).filter(n=>ok.includes(n)), outs=sel.filter(n=>!names.includes(n));
        return {names, outs, title: outs.length ? tip+' — '+outs.join(', ')+': '+ol+' · 다시 골라 주세요' : tip}; })()
      : o.pool ? (()=>{ const ok=SY.names(o.pool), names=SY.names(o.names).filter(n=>ok.includes(n)); return {names: names.length ? names : SY.names(o.names), outs:[], title:tip, free:1, pool:1}; })()
      : o.team ? SY.whoTeam({sel, all:SY.names(o.names), key:tk, tip})
      //  기본 = 내 팀 멤버만 (2026-12-05 운영팀 「멤버가 많아져서 담당자를 볼 때 내가 속한 팀에 있는 사람만 · 그게 기본」 · CLAUDE.md 헌법 스물넷) — 팀을 고르는 것(what) · mine:0 은 빼고
      //   이미 고른 팀 밖 사람은 그대로 보이고 체크됨(「(다른 팀)」 · 경고 아님) · 목록 아래 「다른 팀 보기」 = 모두 · 내 팀이 없거나 팀 자료를 아직 모르면 모두
      : (!o.what && o.mine!==0) ? SY.whoTeam({sel, all:SY.names(o.names), tip, mine:1}) : {names:SY.names(o.names), outs:[], title:tip};
    const mn = !o.only && !o.team && !o.pool && !o.what && o.mine!==0;
    return `<button type="button" class="whopick${o.cls?' '+o.cls:''}${sel.length?'':' def'}${t.outs.length && !mn && !t.free?' out':''}"${t.free?' data-wfree="1"':''} ${o.attrs||''} data-wsel="${SY.esc(JSON.stringify(sel))}" data-wnames="${SY.esc(JSON.stringify(t.names))}" data-wdef="${SY.esc(o.def||'')}"${o.what?` data-wwhat="${SY.esc(o.what)}"`:''}${o.need?' data-wneed="1"':''}${o.one?' data-wone="1"':''}${o.only?` data-wout="${SY.esc(ol)}"`:''}${t.pool?` data-wall="${SY.esc(JSON.stringify(SY.names(o.names)))}"`:''}${o.team && !o.only && !o.pool?` data-wout="볼 수 있는 팀 밖" data-wteam="${SY.esc(tk)}" data-wall="${SY.esc(JSON.stringify(SY.names(o.names)))}" data-wtip="${SY.esc(tip)}"`:''}${mn?` data-wmine="1" data-wall="${SY.esc(JSON.stringify(SY.names(o.names)))}" data-wtip="${SY.esc(tip)}"`:''} title="${SY.esc(t.title)}" aria-haspopup="true">${SY.esc(lab)}</button>`; },
  //  팀으로 좁힌 담당 후보 · 팀 밖인 고른 사람 · 말풍선 — x = {sel, all, key, tip} · 단추(.whopick[data-wteam])를 주면 그 단추를 지금 팀 자료로 다시 맞춤
  whoTeam: x => { const el = x && x.nodeType===1 ? x : null; let sel=[], all=[]; if(el){ try{ sel=JSON.parse(el.dataset.wsel||'[]'); all=JSON.parse(el.dataset.wall||'[]'); }catch(_){} }
    const key = el ? el.dataset.wteam||'' : x.key||'', tip = el ? el.dataset.wtip||'' : x.tip||''; if(!el){ sel=x.sel; all=x.all; } all=SY.noAdm(all);
    const T = typeof SY_TEAM!=='undefined' ? SY_TEAM : null, m0 = el ? el.dataset.wmine!=null : !!x.mine;   // 내 팀 멤버만 (기본 · whoBtn) — 팀 밖 고른 사람은 경고 아님
    //  team 인데 그 메뉴의 「볼 수 있는 팀」이 안 정해졌으면(모두) 기본처럼 내 팀만 · 「다른 팀 보기」 (2026-12-05 · free) — 정해져 있으면 지금처럼 그 팀
    const free = !m0 && !!T && !T.need(key || T.pageKey()).length, mn = m0 || free;
    const names = T ? (mn ? T.mine(all) : T.pool(all, key)) : all, outs = sel.filter(n=>!names.includes(n));
    const title = outs.length && !mn ? tip+' — '+outs.join(', ')+': 볼 수 있는 팀 밖 · 다시 골라 주세요' : tip;
    if(el){ el.dataset.wnames=JSON.stringify(names); el.classList.toggle('out', !!outs.length && !mn); if(free) el.dataset.wfree='1'; else delete el.dataset.wfree; el.title=title; }
    return {names, outs, title, free}; },
  //  한 사람만 고르는 맨 고르기 칸(<select>)도 기본은 내 팀 멤버만 (2026-12-05 · 헌법 스물넷 · 단체 영업 담당 · 품목 담당 · 사고 담당자 · 취소 요청 담당자 …)
  //   teamPick(멤버들, 지금 값) → {names: 내 팀 멤버 + 지금 값(팀 밖이어도 그대로), more: 맨 끝에 붙일 「다른 팀 보기…」 항목 HTML(다른 팀 멤버가 있을 때만)}
  //   「다른 팀 보기…」를 고르면 아래 공통 처리가 그 칸에 나머지 멤버를 더하고 앞에 고른 값으로 되돌림 — 화면의 change 처리에는 가지 않음
  //   teamPick(멤버들, 지금 값, '메뉴 열쇠') (2026-12-15 운영팀 「해당 메뉴를 볼 수 있는 사람만 담당자가 되도록」 · 단체예약 목록의 영업 담당) = 그 메뉴의 「볼 수 있는 팀」 소속만(SY_TEAM.pool · SY.whoBtn 의 team 과 같은 기준) · 이때는 「다른 팀 보기…」 없음 · 지금 값은 팀 밖이어도 그대로 · 그 메뉴에 볼 수 있는 팀이 안 정해졌으면(모두) 열쇠 없이 부른 것과 같음
  teamPick: (names, keep, key) => { const K=SY.names(keep), N=SY.names(names).filter(n=>K.includes(n) || SY.noAdm([n]).length), T=typeof SY_TEAM!=='undefined' ? SY_TEAM : null, strict=!!(T && key && T.need(key).length), M=!T ? N : strict ? T.pool(N, key) : T.mine(N), L=N.filter(n=>M.includes(n) || K.includes(n));
    return {names:L, more: !strict && L.length<N.length ? `<option value="__allteam" data-all="${SY.esc(JSON.stringify(N))}">다른 팀 보기…</option>` : ''}; },
  // 과업 알림 시각 (2026-12-01 · 2026-12-02 마감 날짜 칸에 합침 — 따로 있던 「시각」 단추는 없앰 · 아래 「마감 날짜 + 알림 시각 고르기」 — 날짜 칸을 누르면 직접 그린 달력 + 시각)
  //  timeAttrs(시각, 이름) = 마감 날짜 칸(.dpick)에 붙일 것 → 날짜를 고르면 시각 고르기가 뜸 · 그 '이름'(data-…)이 'sy-time' 이벤트의 ds 로 감
  //  timeBtn(시각, 이름) = 시각이 있을 때만 날짜 칸 옆 「14:30」(누르면 바꾸기 · 빼기) · label 을 주면 늘 보임(날짜 칸이 없는 반복 업무의 「12/1(화) 오늘」 글자)
  timeOk: v => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v||'')) ? String(v) : '',
  timeAttrs: (time, attrs) => `data-timeok="1" data-tval="${SY.timeOk(time)}" ${attrs||''}`,
  timeBtn: (time, attrs, label) => { const t=SY.timeOk(time); if(!t && !label) return '';
    return `<button type="button" class="timepick${t?' on':''}${label?' lab':''}" ${attrs||''} data-tval="${t}" title="${t ? '알림 시각 '+t+' · 눌러서 바꾸기 · 빼기' : '알림 시각 넣기'}" aria-haspopup="true">${label ? label+(t?` <b>${t}</b>`:'') : t}</button>`; },
  //  timeSel(시각, {attrs, none, label}) = 창 없이 칸 안에 놓는 시각 고르기 HTML (2026-12-04 · 운영팀 「시간은 다른 데 시간 선택 모듈이랑 동일하게 드롭다운으로」 · 전화응대 멘트 빈칸)
  //   캘린더 일정 시각 칸과 같은 [00시 ▾][00분 ▾] (24시간제 · 분 10분 단위 · 아래 「마감 날짜 + 알림 시각 고르기」의 hSel · mSel 모양) · 감싼 span.sy-timesel 에 attrs · 시를 고르면 분이 켜짐 · 모양 css/menu.css 「시각 고르기」
  //  timeRead(감싼 칸) = '14:30' 또는 '' (시를 안 고름)
  //   def = 기본 시각('08:00') — 주면 「기본 …」 빈 선택지 없이 0~23시 목록에서 그 시각이 처음부터 골라짐(2026-12-05 운영팀 「기본 8시 드롭다운을 따로 만들지 말고」) · 그때 timeRead 는 늘 시각을 돌려주니 기본과 같은지는 부르는 쪽이 견줌
  //   min · max = 고를 수 있는 범위('09:00' · '15:00' · 2026-12-21 사전답사 신청) — 그 밖의 시는 목록에 없고 맨 끝 시는 그 분까지만(아래 「시각 고르기」 change) · 이미 든 범위 밖 시각은 그것만 남겨 보임
  timeSel: (cur, o) => { o=o||{}; const d=SY.timeOk(o.def), c=SY.timeOk(cur)||d, lab=o.label||'시각', p=n=>String(n).padStart(2,'0'), h=c ? +c.slice(0,2) : -1, m=c ? +c.slice(3) : 0, mins=[0,10,20,30,40,50];
    if(c && !mins.includes(m)){ mins.push(m); mins.sort((a,b)=>a-b); }
    const lo=SY.timeOk(o.min), hi=SY.timeOk(o.max), hs=Array.from({length:24},(_,i)=>i).filter(i=>i===h || ((!lo || i>=+lo.slice(0,2)) && (!hi || i<=+hi.slice(0,2))));
    const ms = !c ? mins : mins.filter(x=>x===m || ((!lo || p(h)+':'+p(x)>=lo) && (!hi || p(h)+':'+p(x)<=hi)));
    return `<span class="sy-timesel" ${o.attrs||''}${lo?` data-tmin="${lo}"`:''}${hi?` data-tmax="${hi}"`:''}${c?` data-tkeep="${c}"`:''}><select data-cph aria-label="${lab} 시">${d ? '' : `<option value="">${o.none||'선택'}</option>`}${hs.map(i=>`<option value="${i}"${i===h?' selected':''}>${p(i)}시</option>`).join('')}</select>`
      + `<select data-cpm aria-label="${lab} 분"${c?'':' disabled'}>${ms.map(x=>`<option value="${x}"${x===m?' selected':''}>${p(x)}분</option>`).join('')}</select></span>`; },
  timeRead: box => { const h=box && box.querySelector('[data-cph]'), m=box && box.querySelector('[data-cpm]'); return !h || h.value==='' ? '' : `${String(+h.value).padStart(2,'0')}:${String(+(m&&m.value)||0).padStart(2,'0')}`; },
  telBlank: v => /^010-?$/.test(String(v||'').trim()),   // 저절로 넣은 010- 만 든 값 = 빈 것 (2026-11-28 · 맨 아래 「전화번호 · 연락처 칸 공통」)
  // ===== 화면마다 따로 있던 작은 도구 (2026-12-03 리팩토링 · 운영팀 「모든 것을 최대한 모듈로 불러와서」) =====
  // 아래 알림 · 저장 상태 · 확인 창은 그 화면 HTML 의 칸(#toast · #st · #askModal)을 그대로 씀 — 모양(CSS)은 화면 것 그대로
  //  toast(글, ms, 칸): 화면 아래 잠깐 뜨는 알림. 칸이 처음에 hidden 이면 hidden 으로, 아니면 class="on" 으로 보였다 숨김
  //   칸이 없는 화면(첫 화면 · 견적서 …)에서는 공통 알림 칸 .sy-toast 를 하나 만들어 씀 (2026-12-24 리팩토링 · 모양 css/menu.css 「공통 알림 · 확인 창」) — 칸이 있는 화면은 예전 그대로
  toast: (m, ms, el) => { el = el || document.getElementById('toast'); if(!el && document.body){ el=document.createElement('div'); el.className='sy-toast'; el.id='toast'; document.body.appendChild(el); } if(!el) return;
    if(!el._syMode) el._syMode = el.hasAttribute('hidden') ? 'hidden' : 'on';
    const show = v => { if(el._syMode==='hidden') el.hidden=!v; else el.classList.toggle('on', v); };
    el.textContent = m; show(true); clearTimeout(el._syT); el._syT = setTimeout(()=>show(false), ms||2600); },
  //  saveSt(글, 이름표, 칸, 기본 class): 「저장 중… · 저장됨」 같은 상태 글 (#st · class save-st)
  saveSt: (txt, cls, el, base) => { el = el || document.getElementById('st'); if(!el) return; el.textContent = txt; el.className = (base||'save-st')+' '+(cls||''); },
  //  ask(HTML, 「예」 때 할 일, 「예」 단추 글자): 화면의 확인 창 #askModal(#askMsg · #askYes · #askNo)
  //   2026-12-04: 단추 처리는 SY.ask 를 처음 부를 때만 · onclick 이 아니라 addEventListener — 예전에는 화면을 열 때 #askYes · #askNo 의 onclick 을 덮어써서
  //    자기 확인 창을 쓰는 화면(개인고객 · 운영보조 · 취소 요청 · 기자 · 대관 · 멘트 …)의 「삭제 / 확인」이 창만 닫고 일을 안 했음
  //    · 이 창을 SY.ask 가 띄운 것일 때만(글이 그대로일 때) 할 일을 부름 — 화면이 같은 창을 자기 것으로 띄웠으면 손대지 않음
  ask: (() => { let fn=null, nofn=null, shown=null, wired=false; const g=id=>document.getElementById(id);
    const mine = () => shown!==null && g('askMsg').innerHTML===shown;
    const wire = () => { if(wired) return; wired=true;
      g('askNo').addEventListener('click', () => { if(!mine()) return; g('askModal').hidden=true; const n=nofn; fn=null; nofn=null; shown=null; if(n) n(); });
      g('askYes').addEventListener('click', () => { if(!mine()) return; g('askModal').hidden=true; const f=fn; fn=null; nofn=null; shown=null; if(f) f(); });
      //  공통 확인 창(data-syask — 아래 make 가 만든 것 · 견적서 화면의 확인 창)은 Esc · 뒤를 누름 = 「취소」 · 다른 창의 Esc 보다 먼저
      const w=g('askModal'); if(w.dataset.syask===undefined) return;
      w.addEventListener('mousedown', e=>{ if(e.target===w) g('askNo').click(); });
      document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !w.hidden && mine()){ e.preventDefault(); e.stopImmediatePropagation(); g('askNo').click(); } }, true); };
    //  넷째 값 {title, one} — 알림 창으로 (제목 바꿈 · one 이면 「취소」 없이 「확인」 하나 · 2026-12-24 안내서 방문 정보 표)
    //  확인 창이 없는 화면에서는 공통 확인 창(.sy-set.sy-ask · 모양 css/menu.css)을 하나 만들어 씀 · Esc · 뒤를 누름 = 「취소」 (2026-12-24 리팩토링 · 칸이 있는 화면은 예전 그대로)
    const make = () => { if(g('askModal') || !document.body) return; const w=document.createElement('div'); w.className='sy-set sy-ask'; w.id='askModal'; w.dataset.syask=''; w.hidden=true;
      w.innerHTML='<section class="sy-askwin" role="dialog" aria-modal="true" aria-labelledby="askTitle"><h2 id="askTitle">확인</h2><div id="askMsg" class="sy-ask-msg"></div><div class="sy-ask-btns"><button type="button" class="btn" id="askNo">취소</button><button type="button" class="btn primary" id="askYes">삭제</button></div></section>';
      document.body.appendChild(w); };
    let T0=null; return (html, f, yes, o) => { make(); if(!g('askModal')) return; wire(); const t=g('askTitle'); if(t){ if(T0===null) T0=t.textContent; t.textContent=(o && o.title) || (/삭제|지우/.test(yes||'삭제') ? T0 : '확인'); }   /* 화면의 확인 창 제목이 「삭제 확인」 이어도 지우는 물음이 아니면(「닫기」 · 「확인」 …) 제목은 「확인」 (2026-12-26 단체 QA — 「저장하지 않고 닫을까요?」 가 「삭제 확인」 으로 뜨던 것) */
      g('askNo').hidden = !!(o && o.one); g('askMsg').innerHTML=html; shown=g('askMsg').innerHTML; g('askYes').textContent=yes||'삭제'; fn=f; nofn=(o && o.no) || null; g('askModal').hidden=false; }; })(),   // o.no = 「취소」 · Esc 일 때 부름
  //  브라우저 기본 확인 창(confirm) 대신 쓰는 것 — 글(줄바꿈 \n)을 그대로 받아 위 확인 창으로 · 「예」 = true · 「취소」 · Esc · 뒤를 누름 = false (2026-12-24 리팩토링)
  //   쓰는 법: if(!(await SY.yes('지울까요?', '삭제'))) return;  — 둘째 값은 「예」 단추 글(없으면 「확인」)
  yes: (text, lab, o) => new Promise(r => { SY.ask(SY.esc(text).replace(/\n/g, '<br>'), () => r(true), lab || '확인', {...(o || {}), no: () => r(false)}); }),
