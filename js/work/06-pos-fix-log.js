// ▣ js/work/06-pos-fix-log.js — 구분(그 달의 줄) · 확정 · 근태 고침 사유 모아 보기 · 수정 기록
  // ---------- 구분 (그 달의 줄 · 2026-12-01 운영팀 「구분은 바뀔 수가 있으니 수정 · 삭제가 가능하도록」) ----------
  //  PC 표의 구분 이름을 누르면 창: 이름 · 위로 · 삭제 / 표 아래 「＋ 구분」. 그 달의 구분(W.pos)만 바뀌고 다음 달은 이것을 그대로 받아감 · 구분은 이름마다 한 줄(2026-12-01 「봉정 1과 2는 나누어지지 않아」 · 같은 이름은 못 만듦)
  //  삭제해도 칸의 이름 자료(cells)는 지우지 않음(안 보일 뿐 · 수정 기록에 남음) · 확정 뒤면 사유
  let pg=null, pgBase='';
  const newPosId = () => 'p'+opsId().slice(-7);
  const posBase = h => clone(h.pos && h.pos.length ? h.pos : posList());
  const grpOf = i => { const P=mpos(); return {i, ids:[P[i].id], name:P[i].name}; };
  const namesIn = ids => Object.values((W && W.cells)||{}).reduce((s, C)=>s+ids.reduce((t, id)=>t+((C||{})[id]||[]).filter(x=>x && x.s).length, 0), 0);
  const pgSnap = () => JSON.stringify([$('#pgName').value.trim()]);
  const pgDirty = () => $('#pgSave').classList.toggle('dirty', pgSnap()!==pgBase);
  function pgOpen(i){ pg = i==null ? null : grpOf(i); $('#pgTitle').textContent = pg ? '구분 고치기' : '구분 추가';
    $('#pgName').value = pg ? pg.name : ''; $('#pgUp').hidden = !pg || pg.i===0; $('#pgDel').hidden = !pg;
    pgBase=pgSnap(); pgDirty(); showErr('#pgErr', ''); openM('#posModal'); setTimeout(()=>$('#pgName').focus(), 0); }
  $('#pgName').addEventListener('input', pgDirty);
  $('#pgName').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#pgSave').click(); } });
  $('#pgSave').onclick = async () => { const name=$('#pgName').value.trim().replace(/\s+/g,' '), G=pg;
    if(!name){ showErr('#pgErr', '이름을 적어 주세요.'); return; }
    if(G && pgSnap()===pgBase){ closeM('#posModal'); return; }
    if(mpos().some(p=>p.name===name && !(G && G.ids.includes(p.id)))){ showErr('#pgErr', '이미 있는 구분입니다.'); return; }
    closeM('#posModal');
    if(!G) return edit(h=>{ h.pos=posBase(h); h.pos.push({id:newPosId(), name}); }, `구분 추가 · ${name}`);
    edit(h=>{ const P=posBase(h), p=P.find(q=>q.id===G.ids[0]); if(!p) return false; p.name=name; h.pos=P; }, `구분 고침 · ${G.name} → ${name}`); };
  $('#pgUp').onclick = () => { const G=pg; if(!G) return; closeM('#posModal');
    edit(h=>{ const P=posBase(h), at=P.findIndex(p=>p.id===G.ids[0]); if(at<=0) return false; let s=at-1; while(s>0 && P[s-1].name===P[at-1].name) s--;
      const grp=P.splice(at, G.ids.length); P.splice(s, 0, ...grp); h.pos=P; }, `구분 위로 · ${G.name}`); };
  $('#pgDel').onclick = async () => { const G=pg; if(!G) return; const c=namesIn(G.ids);
    if(!(await ask(`「${G.name}」 구분${G.ids.length>1 ? `(${G.ids.length}줄)` : ''}을 이 달 표에서 지웁니다.${c ? ` 든 이름 ${c}개도 표에서 빠집니다.` : ''}`, '삭제'))) return;
    closeM('#posModal'); edit(h=>{ const P=posBase(h); if(P.length<=G.ids.length) return false; h.pos=P.filter(p=>!G.ids.includes(p.id)); }, `구분 삭제 · ${G.name}`); };


  // ---------- 확정 ----------
  $('#fixBtn').onclick = async () => { if(!W || W.fixed) return;
    if(!allTeams().length){   // 팀이 하나도 없으면 예전처럼 표 전체
      if(!(await ask(`${ymLab(ym)}${tLab()} 근무표를 확정합니다. 확정한 뒤의 변경은 사유를 골라야 합니다.`, '확정'))) return;
      mchange(h=>{ if(h.fixed) return false; h.fixed={at:new Date().toISOString(), by:me}; }, '확정'); return; }
    //  2026-12-19 같은 날 운영팀 「확정을 누르면 확정할 팀을 선택 · 기본은 내가 속한 팀 · 거기서 더 선택」: 팀 고르기 창(#fixModal) — 확정 안 된 팀마다 체크 · 내 팀은 처음부터 체크 · 이미 확정된 팀은 체크된 채 흐림
    const mine=myFixTeams();
    $('#fixList').innerHTML = allTeams().map(t=>{ const f=fixT(t); return `<label class="wk-ck${f ? ' off' : ''}"${f ? ` title="${esc(`이미 확정 · ${SY.dateDisp(SY.atYmd(f.at))} · ${f.by||''}`)}"` : ''}><input type="checkbox" data-fixt="${esc(t)}"${f || mine.includes(t) ? ' checked' : ''}${f ? ' disabled' : ''}><span>${esc(teamLab(t))}${f ? ' (확정)' : ''}</span></label>`; }).join('');
    showErr('#fixErr', ''); openM('#fixModal'); };
  $('#fixOk').onclick = () => { const T=[...document.querySelectorAll('#fixList [data-fixt]:checked:not(:disabled)')].map(x=>x.dataset.fixt); if(!T.length){ showErr('#fixErr', '확정할 팀을 골라 주세요.'); return; }
    closeM('#fixModal'); const nm=T.map(teamLab).join(' · ');
    mchange(h=>{ if(h.fixed) return false; const at=new Date().toISOString(), F={...(h.fixedT||{})}, L=T.filter(t=>!F[t]); if(!L.length) return false; L.forEach(t=>{ F[t]={at, by:me}; }); h.fixedT=F; }, `확정 · ${nm}`); };

  // ---------- 근태 고침 사유 모아 보기 (2026-12-02 운영팀 「수정을 하면 사유를 입력하잖아 · 관리자가 모아서 다 볼 수 있도록」) ----------
  //  근태 줄 att{YYYYMM}… 의 수정 기록(log) 가운데 고친 것 — js/att.js 가 log 에 fix:{d, name, was:{in,out}, now:{in,out}, why, kind} 로 남김 · 그 전 것은 글(what)만
  //  보는 사람 = 설정 「근태 관리자」(cfg.attAdmins · 「A, B」) · 정하지 않았으면 모두
  //   팀마다 따로 (2026-12-03 운영팀 「팀별 근태관리자는 달라 · 팀을 선택할 때 근태관리자도 같이」): cfg.attAdminsBy {팀 id:「A, B」} · 팀 없음(예전 근무표 · 팀이 없는 사람) = 예전 그대로 cfg.attAdmins
  const admOf = t => SY.names(t ? ((cfg.attAdminsBy||{})[t]||'') : (cfg.attAdmins||''));
  const attAdm = () => admOf(team||'');
  const isAdm = () => { const A=attAdm(); return !A.length || A.includes(me) || SY_TEAM.admin(); };   // 관리자(멤버관리 직책 · 2026-12-08)는 어느 팀 근무표에서나 근태 관리자처럼
  //  근태 고침 사유 모아 보기 창(근무 집계 창의 「고침 사유」)은 2026-12-12 근무 집계와 함께 없앰 — 근태 줄의 기록(log 의 fix)은 그대로 남아 있음

  // ---------- 수정 기록 ----------
  //  「되돌리기」는 2026-12-05 없앰(운영팀 「되돌리기 버튼은 없애줘」) — 예전에 되돌린 줄(undone)은 「되돌림」 표시만 남음
  //  mvOf = 옮김 줄에서 누가 · 어디서 · 어디로 (사람 고르기 · 옮김 사유로 휴가 넣기가 읽음) · 예전 기록(mv 없음)은 글(what)에서 읽음
  const MDR='(\\d+)\\/(\\d+)\\([^)]\\)';
  const logT = g => { const t=new Date(g.at); return isNaN(t) ? String(g.at||'') : `${opsYmd(t).slice(5).replace('-','/')} ${String(t.getHours()).padStart(2,'0')}:${String(t.getMinutes()).padStart(2,'0')}`; };
  function mvOf(g){ if(g.mv) return g.mv; const w=String(g.what||''); let m;
    const nm = v => { const A=[...new Set([...(W.staff||[]), ...Object.values(W.cells||{}).flatMap(o=>Object.values(o||{}).flat().map(x=>x && x.s))].filter(Boolean))];
        return A.find(n=>n===v) || A.find(n=>show(n)===v) || ''; },
      dy = (mo, d, base) => mo ? `${ym.slice(0,4)}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}` : base,
      ps = v => v==='휴무' ? '' : (mpos().some(p=>p.name===v) ? '@'+v : null);   // '@이름' = 그 이름의 구분
    const mk = (s, fd, fp, td, tp, c, b) => { s=nm(s); if(!s || fp===null || tp===null || (b!==undefined && !(b=nm(b)))) return null; if(fd.slice(0,7)!==ym || td.slice(0,7)!==ym) return null; return {s, fd, fp, td, tp, ...(c ? {c:1} : {}), ...(b ? {b} : {})}; };
    if((m=w.match(new RegExp(`^맞바꿈 · (.+?) ${MDR} (.+?) ↔ (.+?) (?:${MDR} )?(.+)$`)))){ const fd=dy(m[2], m[3]); return mk(m[1], fd, ps(m[4]), dy(m[6], m[7], fd), ps(m[8]), 0, m[5]); }
    if((m=w.match(new RegExp(`^(.+?) · ${MDR} (.+?) 그대로 \\+ (?:${MDR} )?(.+)에도$`)))){ const fd=dy(m[2], m[3]); return mk(m[1], fd, ps(m[4]), dy(m[5], m[6], fd), ps(m[7]), 1); }
    if((m=w.match(new RegExp(`^(.+?) · ${MDR} (.+?) → (?:${MDR} )?(.+)$`)))){ const fd=dy(m[2], m[3]); return mk(m[1], fd, ps(m[4]), dy(m[5], m[6], fd), ps(m[7])); }
    return null; }
  //  「사유 고치기」 = 사유가 있는 줄(확정 뒤의 고침)만 · 내가 남긴 줄은 나 · 관리자(그 팀의 근태 관리자로 정해진 사람)는 남의 줄도 (2026-12-04 운영팀 「관리자는 그냥 다 수정 · 다른 사람의 사유도」)
  //   2026-12-05 확정 전에는 사유를 묻지 않게 되어 「확정 전 내 줄만」이던 것을 「사유가 있는 내 줄」로
  const logAdm = () => !!me && (attAdm().includes(me) || SY_TEAM.admin());
  const canWhy = g => !!(W && g.reason && ((me && g.by===me) || logAdm()));
  //  사람 고르기 (2026-12-04 운영팀 「각 사람을 볼 수 있도록 드롭다운」) — 그 사람이 고친 줄 + 그 사람이 옮겨진 줄(맞바꿈 포함) · 「모두」
  let logWho='';
  $('#logTitle').insertAdjacentHTML('beforeend', `<select class="sy-sel in-head wk-lvwho" id="logWhoSel" aria-label="수정 기록 볼 사람"></select>`);
  $('#logWhoSel').addEventListener('change', e=>{ logWho=e.target.value; logDraw(); });
  const logHas = (g, n) => { if(g.by===n) return true; const v=mvOf(g); if(v) return v.s===n || v.b===n; return String(g.what||'').startsWith(show(n)+' ·'); };
  function logDraw(){ const L0=((W && W.log)||[]).slice().reverse();
    const NM=[...new Set([...L0.map(g=>g.by), ...L0.flatMap(g=>{ const v=mvOf(g); return v ? [v.s, v.b] : []; })].filter(Boolean))].sort((a,b)=>show(a).localeCompare(show(b),'ko'));
    if(logWho && !NM.includes(logWho)) logWho='';
    $('#logWhoSel').innerHTML=`<option value="">모두</option>`+NM.map(n=>`<option value="${esc(n)}"${n===logWho ? ' selected' : ''}>${esc(show(n))}</option>`).join('');
    const L=logWho ? L0.filter(g=>logHas(g, logWho)) : L0;
    $('#logTbl').innerHTML = `<thead><tr><th>일시</th><th>누가</th><th>무엇</th><th>사유</th><th></th></tr></thead><tbody>`
      + (L.length ? L.map(g=>{ const k=`data-at="${esc(g.at)}" data-by="${esc(g.by||'')}"`; return `<tr${g.undone ? ' class="wk-undone"' : ''}><td class="wk-nw">${esc(logT(g))}</td><td class="wk-nw">${esc(g.by||'')}</td><td>${esc(g.what||'')}${g.undone ? `<small>되돌림 · ${esc(logT(g.undone))}${g.undone.by && g.undone.by!==g.by ? ` · ${esc(g.undone.by)}` : ''}</small>` : ''}</td>`
          + `<td>${esc(g.reason||'')}${g.whyEd ? `<small>고침 · ${esc(logT(g.whyEd))} · ${esc(g.whyEd.by||'')}</small>` : ''}</td>`
          + `<td class="wk-nw wk-logb">${canWhy(g) ? `<button type="button" class="btn sm" data-why ${k}>사유 고치기</button>` : ''}</td></tr>`; }).join('')
        : `<tr><td colspan="5" class="empty">수정 기록이 없습니다.</td></tr>`) + `</tbody>`; }
  $('#logBtn').onclick = () => { logDraw(); openM('#logModal'); };
  //  볼 사람(모두 · 이름)을 바꿔도 창 윗변 그대로 — 가장 긴 목록 기준 (헌법 스물여덟 6 · 2026-12-27 전체 QA)
  SY_TABWIN.bind($('#logModal > section'), {keys:()=>[...$('#logWhoSel').options].map(o=>o.value), cur:()=>logWho, show:k=>{ logWho=k; logDraw(); }});
  const logRow = b => (W.log||[]).find(x=>x.at===b.dataset.at && (x.by||'')===b.dataset.by);
  //  사유 고치기 — 원래 줄의 사유를 바꾸고(예전 사유는 whyEd 에) · 새 줄 「사유 고침 · …」
  $('#logTbl').addEventListener('click', async e=>{ const b=e.target.closest('[data-why]'); if(!b || !W) return;
    const g=logRow(b); if(!g || !canWhy(g)) return;
    const r=await askWhy(`${g.what} · 지금 사유: ${g.reason}`); if(!r || r===g.reason) return;
    mchange(h=>{ const G=(h.log||[]).find(x=>x.at===g.at && (x.by||'')===(g.by||'')); if(!G) return false; G.whyEd={at:new Date().toISOString(), by:me, was:G.reason||''}; G.reason=r; }, `사유 고침 · ${g.what} (${g.reason} → ${r})`); });

