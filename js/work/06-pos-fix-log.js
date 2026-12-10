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
    if(!(await ask(`${ymLab(ym)}${tLab()} 근무표를 확정합니다. 확정한 뒤의 변경은 사유를 골라야 합니다.`, '확정'))) return;
    mchange(h=>{ if(h.fixed) return false; h.fixed={at:new Date().toISOString(), by:me}; }, '확정'); };

  // ---------- 근태 고침 사유 모아 보기 (2026-12-02 운영팀 「수정을 하면 사유를 입력하잖아 · 관리자가 모아서 다 볼 수 있도록」) ----------
  //  근태 줄 att{YYYYMM}… 의 수정 기록(log) 가운데 고친 것 — js/att.js 가 log 에 fix:{d, name, was:{in,out}, now:{in,out}, why, kind} 로 남김 · 그 전 것은 글(what)만
  //  보는 사람 = 설정 「근태 관리자」(cfg.attAdmins · 「A, B」) · 정하지 않았으면 모두
  //   팀마다 따로 (2026-12-03 운영팀 「팀별 근태관리자는 달라 · 팀을 선택할 때 근태관리자도 같이」): cfg.attAdminsBy {팀 id:「A, B」} · 팀 없음(예전 근무표 · 팀이 없는 사람) = 예전 그대로 cfg.attAdmins
  const admOf = t => SY.names(t ? ((cfg.attAdminsBy||{})[t]||'') : (cfg.attAdmins||''));
  const attAdm = () => admOf(team||'');
  const isAdm = () => { const A=attAdm(); return !A.length || A.includes(me) || SY_TEAM.admin(); };   // 관리자(멤버관리 직책 · 2026-12-08)는 어느 팀 근무표에서나 근태 관리자처럼
  const stamp = at => { const t=new Date(at); return isNaN(t) ? String(at||'') : `${opsYmd(t).slice(5).replace('-','/')} ${String(t.getHours()).padStart(2,'0')}:${String(t.getMinutes()).padStart(2,'0')}`; };
  //  2026-12-03 운영팀 「고침 사유를 수정 및 삭제를 할 수도 있으니」 → 근태 관리자가 사유 고치기 · 지우기 — 지우기는 줄을 남기고 「지움」 표시(fix.del) · 근태 줄의 log 에 한 줄 더 남김
  function fixRows(v){ const pre='att'+v.replace('-',''), out=[];
    items.forEach(it=>{ if(it.deleted || !String(it.id||'').startsWith(pre)) return; let h=null; try{ h=JSON.parse(it.history||'null'); }catch(_){} if(!h) return;
      (h.log||[]).forEach(g=>{ if(g.fix){ out.push({at:g.at, by:g.by, ...g.fix, name:g.fix.name||h.name, rid:it.id}); return; }
        const m=String(g.what||'').match(/^(\d{1,2})\/(\d{1,2})\S*\s+고침\s*(.*)$/); if(!m) return;   // 예전 것 (2026-12-02 낮까지): 글만
        const why=(m[3].match(/·\s*사유\s+(.+)$/)||[])[1]||''; out.push({at:g.at, by:g.by, d:`${v.slice(0,4)}-${String(m[1]).padStart(2,'0')}-${String(m[2]).padStart(2,'0')}`, name:h.name, txt:m[3].replace(/\s*·\s*사유\s+.+$/, ''), why, kind:why}); }); });
    return out.sort((a,b)=>String(b.at).localeCompare(String(a.at))); }
  const fixWhat = f => { if(f.txt) return f.txt; const w=f.was||{}, n=f.now||{}, L=[];
    if((w.in||'')!==(n.in||'')) L.push(`출근 ${w.in||'-'} → ${n.in||'없음'}`);
    if((w.out||'')!==(n.out||'')) L.push(w.out && !n.out ? `퇴근 ${w.out} → 초기화` : `퇴근 ${w.out||'-'} → ${n.out||'없음'}`);
    return L.join(' · ') || '-'; };
  let fixAll=[], fixEd=-1;
  const fixReasons = () => { const W0=(window.syAtt && window.syAtt.WHY)||{}; return [...new Set(Object.values(W0).flat())]; };
  function fixDraw(){ const who=$('#fixWho').value, kd=$('#fixKind').value, L=fixAll.map((f,i)=>({...f, i})).filter(f=>(!who || f.name===who) && (!kd || f.kind===kd));
    const why = f => f.i===fixEd ? `<span class="wk-fxed"><input type="text" id="fixWhyIn" list="fixWhyL" value="${esc(f.why||'')}" aria-label="사유"><datalist id="fixWhyL">${fixReasons().map(r=>`<option value="${esc(r)}">`).join('')}</datalist><button type="button" class="btn sm primary" data-fxsave="${f.i}">저장</button></span>`
      : `${esc(f.why||'')}${f.del ? ` <span class="wk-at bad" title="${esc(`${f.del.by||''} · ${stamp(f.del.at)}`)}">지움</span>` : ''}${f.ed ? `<small class="wk-none" title="${esc(`${f.ed.by||''} · ${stamp(f.ed.at)} · 전 ${f.ed.was||'-'}`)}"> (고침)</small>` : ''}`;
    const btns = f => !f.rid || f.del || f.i===fixEd ? '' : `<button type="button" class="btn sm" data-fxed="${f.i}">고치기</button><button type="button" class="btn sm" data-fxdel="${f.i}">지우기</button>`;
    $('#fixTbl').innerHTML = `<thead><tr><th>날짜</th><th>근무자</th><th>고친 것</th><th>사유</th><th>고친 사람</th><th>고친 때</th><th></th></tr></thead><tbody>`
      + (L.length ? L.map(f=>`<tr${f.del ? ' class="wk-fxdel"' : ''}><td class="wk-nw">${esc(md(f.d))}</td><td class="wk-nw">${esc(show(f.name))}</td><td>${esc(fixWhat(f))}</td><td>${why(f)}</td><td class="wk-nw">${esc(f.by||'')}</td><td class="wk-nw">${esc(stamp(f.at))}</td><td class="wk-nw wk-fxb">${btns(f)}</td></tr>`).join('')
        : `<tr><td colspan="7" class="empty">고친 기록이 없습니다.</td></tr>`) + `</tbody>`;
    if(fixEd>=0){ const i=$('#fixWhyIn'); if(i){ i.focus(); i.select(); } } }
  //  근태 줄 rid 의 log 에서 그 고침(at + by)을 찾아 바꿈 · 그날 기록(days[d].fix)의 사유도 같으면 같이
  async function fixPut(f, fn, what){ try{ const next=await putRow(f.rid, '근태', h=>{ if(!h) return null; const g=(h.log||[]).find(x=>x.fix && x.at===f.at && x.by===f.by); if(!g) return null;
        const r=(h.days||{})[f.d]; fn(g.fix, r && r.fix && r.fix.why===g.fix.why ? r.fix : null);
        h.log=[...(h.log||[]), {at:new Date().toISOString(), by:me, what:`고침 사유 ${what} (${md(f.d)})`}].slice(-200); return h; }, `근태 ${f.name} · 고침 사유 ${what}`);
      if(!next){ toast('그사이 바뀌었습니다. 다시 열어 주세요.'); }
      else toast('저장했습니다');
      fixAll=fixRows(ym); fixEd=-1; fixDraw(); render(); }
    catch(e){ toast(errMsg(e)); } }
  $('#fixTbl').addEventListener('click', async e=>{ const b=e.target.closest('button'); if(!b || !isAdm()) return; const ds=b.dataset;
    if(ds.fxed){ fixEd=+ds.fxed; fixDraw(); return; }
    if(ds.fxsave){ const f=fixAll[+ds.fxsave], v=($('#fixWhyIn').value||'').trim(); if(!v){ $('#fixWhyIn').focus(); return; } if(v===(f.why||'')){ fixEd=-1; fixDraw(); return; }
      b.disabled=true; await fixPut(f, (x, r)=>{ x.ed={at:new Date().toISOString(), by:me, was:x.why||''}; x.why=v; x.kind=(fixReasons().includes(v) ? v : '기타'); if(r) r.why=v; }, `「${f.why||'-'}」 → 「${v}」`); return; }
    if(ds.fxdel){ const f=fixAll[+ds.fxdel]; if(!(await ask(`${md(f.d)} ${show(f.name)} 고침 사유 「${f.why||'-'}」를 지울까요?`, '지우기'))) return;
      await fixPut(f, (x, r)=>{ x.del={at:new Date().toISOString(), by:me}; if(r) r.del=x.del; }, `지움 「${f.why||'-'}」`); } });
  $('#fixTbl').addEventListener('keydown', e=>{ if(e.target.id!=='fixWhyIn') return;
    if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); const s=$('#fixTbl [data-fxsave]'); s && s.click(); }
    else if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); fixEd=-1; fixDraw(); } });
  $('#fixListBtn').onclick = () => { if(!isAdm()) return; fixAll=fixRows(ym); fixEd=-1; $('#fixTitle').textContent=`${+ym.slice(5)}월 근태 고침 사유`;
    const names=[...new Set(fixAll.map(f=>f.name))], kinds=[...new Set(fixAll.map(f=>f.kind).filter(Boolean))];
    $('#fixWho').innerHTML=`<option value="">근무자 모두</option>${names.map(n=>`<option value="${esc(n)}">${esc(show(n))}</option>`).join('')}`;
    $('#fixKind').innerHTML=`<option value="">사유 모두</option>${kinds.map(k=>`<option value="${esc(k)}">${esc(k)}</option>`).join('')}`;
    fixDraw(); openM('#fixModal'); };
  $('#fixWho').onchange = fixDraw; $('#fixKind').onchange = fixDraw;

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
  const logRow = b => (W.log||[]).find(x=>x.at===b.dataset.at && (x.by||'')===b.dataset.by);
  //  사유 고치기 — 원래 줄의 사유를 바꾸고(예전 사유는 whyEd 에) · 새 줄 「사유 고침 · …」
  $('#logTbl').addEventListener('click', async e=>{ const b=e.target.closest('[data-why]'); if(!b || !W) return;
    const g=logRow(b); if(!g || !canWhy(g)) return;
    const r=await askWhy(`${g.what} · 지금 사유: ${g.reason}`); if(!r || r===g.reason) return;
    mchange(h=>{ const G=(h.log||[]).find(x=>x.at===g.at && (x.by||'')===(g.by||'')); if(!G) return false; G.whyEd={at:new Date().toISOString(), by:me, was:G.reason||''}; G.reason=r; }, `사유 고침 · ${g.what} (${g.reason} → ${r})`); });

