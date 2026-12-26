// ▣ js/agency/02-agwin.js — 여행사 추가 · 수정 창(줄을 누르면 열림 · 저장 · 삭제) · 다음 해 명단 만들기
  // ---------- 여행사 추가 · 수정 창 (2026-11-30): 표에서 바로 고치지 않고 줄을 누르면 이 창 · 삭제도 여기서 (줄 끝 × 없음) ----------
  const WM=$('#agWin'), WF=$('#agForm'), WS=$('#agSave'); let editId='', base='', rawCat='';   // editId 가 비면 추가 · base = 열었을 때의 값 · rawCat = 저장돼 있던 구분 글자
  const wVals = () => { const o={}; WF.querySelectorAll('[data-f]').forEach(el=>{ o[el.dataset.f]=el.value.trim(); }); return o; };
  const wErr = m => { const p=$('#agWinErr'); p.textContent=m||''; p.hidden=!m; };
  const wDirty = () => WS.classList.toggle('dirty', JSON.stringify(wVals())!==base);
  const grow = el => { if(el.tagName==='TEXTAREA'){ el.style.height=''; if(el.value.includes('\n') || el.scrollHeight>el.offsetHeight+2) el.style.height=(el.scrollHeight+2)+'px'; } };
  // 고친 채 닫으면 묻는다 (2026-12-27 QA · 「저장」 노란 점이 있을 때만 · 저장 · 빼기 뒤에는 묻지 않음 force)
  const closeWin = async force => { if(!force && !WM.hidden && WS.classList.contains('dirty') && !(await SY.yes('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기'))) return; WM.hidden=true; editId=''; };
  function openWin(r){ editId = r ? r.id : ''; rawCat = r ? String(r.cat||'') : '';
    $('#agWinTitle').textContent = r ? '여행사 수정' : '여행사 추가';
    const cur = r ? catOf(r.cat) : CATS[0], old = !cur && rawCat.trim().replace(/\s+/g,' ');   // 예전에 다른 글로 적힌 구분은 그 글 그대로 한 줄 더
    WF.querySelector('[data-f="cat"]').innerHTML = (cur ? '' : `<option value="">${esc(old||'')}</option>`) + CATS.map(c=>`<option>${c}</option>`).join('');
    WF.querySelectorAll('[data-f]').forEach(el=>{ el.value = el.dataset.f==='cat' ? cur : r ? (r[el.dataset.f]||'') : ''; el.style.height=''; });
    $('#agEditBtns').hidden=!r; wErr(''); WS.disabled=false; WM.hidden=false; WF.querySelectorAll('textarea').forEach(grow); base=JSON.stringify(wVals()); wDirty();
    if(!r) WF.querySelector('[data-f="name"]').focus(); else WM.querySelector('.pm-win').focus(); }
  $('#addBtn').onclick = () => openWin(null);
  $('#tbl').addEventListener('click', e=>{ if(GUEST) return; const tr=e.target.closest('tr[data-sid]'); if(!tr || selIn(tr) || e.target.closest('.c-owner')) return;   // 담당자 칸은 고르기만   // 글자를 긁는 중이면 열지 않음
    const r=AG.listOf(T.data(), Y).find(x=>x.id===tr.dataset.sid); if(r) openWin(r); });   // 그 해의 구분으로
  WF.addEventListener('input', e=>{ grow(e.target); wDirty(); wErr(''); }); WF.addEventListener('change', wDirty);
  WM.querySelector('.win-x').onclick = () => closeWin();
  async function winSave(){ const v=wVals(), id=editId; if(!v.name){ wErr('여행사 이름을 적어 주세요.'); WF.querySelector('[data-f="name"]').focus(); return; }
    if(id && JSON.stringify(v)===base){ closeWin(true); return; }
    if(id && (v.cat===catOf(rawCat) || !v.cat)) v.cat=rawCat;   // 구분을 바꾸지 않았으면 저장돼 있던 글자 그대로 (예전 「2026 신규 선정」을 말없이 바꾸지 않음)
    let nid='s'+Date.now().toString(36); WS.disabled=true; const ey=EY();
    // 구분은 그 해 명단에만 (yrs[해]) · cat 은 가장 늦은 해의 구분(예전 화면이 읽음) · 추가할 때 다른 해 명단에 같은 이름이 있으면 그 줄을 이 해 명단에 넣음(찾는 이름 · 할인율 등을 이어 씀)
    const setYr = (x, c) => { x.yrs={...AG.yearsOf(x), [ey]:c}; const ks=Object.keys(x.yrs).sort(); x.cat=x.yrs[ks[ks.length-1]]; };
    const ok=await T.change(d=>{ const {cat, ...rest}=v;
      if(!id){ const same=d.rows.find(x=>String(x.name||'').trim() && ns(line1(x.name))===ns(line1(v.name)) && AG.yearsOf(x)[ey]==null);
        if(same){ nid=same.id; Object.assign(same, rest); setYr(same, cat); } else { const x={id:nid, ...rest, yrs:{}}; setYr(x, cat); d.rows.push(x); } return d; }
      const x=d.rows.find(y=>y.id===id); if(!x){ toast('그사이 다른 분이 이 줄을 지웠습니다.'); return null; } Object.assign(x, rest); setYr(x, cat); return d; }, `${id?'고침':'추가'}: ${v.name} (${ey})`);
    WS.disabled=false; if(!ok) return;
    closeWin(true); if(!id){ $('#q').value=''; T.render(); const tr=document.querySelector(`#tbl tr[data-sid="${nid}"]`); if(tr) tr.scrollIntoView({block:'center'}); }
    toast(id ? '저장했습니다.' : '추가했습니다.'); }
  WS.onclick = winSave;
  WM.addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing && e.target.matches('input[type=text]')){ e.preventDefault(); winSave(); } });
  $('#agDel').onclick = () => { const id=editId, r=T.data().rows.find(x=>x.id===id); if(!r) return; const name=line1(r.name)||'이 줄';
    const ey=EY();   // 그 해 명단에서만 뺌 · 다른 해 명단 · 집계는 그대로 · 어느 해 명단에도 없게 되면 줄을 없애지 않고 「삭제된 여행사 · 집계」(d.trash)로 옮김 (2026-12-27 QA · 철칙 2)
    ask(`「<b>${esc(name)}</b>」을(를) ${ey}년 명단에서 뺄까요?`, async()=>{ if(await T.change(d=>{ const x=d.rows.find(y=>y.id===id); if(!x) return d; const ys={...AG.yearsOf(x)}; delete ys[ey];
      if(!Object.keys(ys).length){ d.trash=[{t:'row', x:JSON.parse(JSON.stringify(x)), deleted:new Date().toISOString(), deletedBy:user.name||''}, ...(d.trash||[])]; d.rows=d.rows.filter(y=>y.id!==id); }
      else { x.yrs=ys; const ks=Object.keys(ys).sort(); x.cat=ys[ks[ks.length-1]]; } return d; }, `${ey} 명단에서 뺌: ${name}`)) closeWin(true); }, '빼기'); };
  // 다음 해 명단 만들기: 가장 늦은 해 명단을 그대로 다음 해로 (모두 「선정유지」) → 빠지는 곳은 「명단에서 빼기」 · 새 곳은 「＋ 추가」(신규선정)
  $('#nextYear').onclick = () => { const ly=lastYear(), ny=ly+1, n=AG.listOf(T.data(), ly).length;
    ask(`${ly}년 명단 ${n}곳을 <b>${ny}년 명단</b>으로 옮길까요? 모두 「${CATS[1]}」로 들어갑니다.`, async()=>{
      if(await T.change(d=>{ d.rows.forEach(x=>{ const ys=AG.yearsOf(x); if(String(x.name||'').trim() && ys[ly]!=null && ys[ny]==null) x.yrs={...ys, [ny]:CATS[1]}; }); return d; }, `${ny} 명단 만들기`)){ Y=ny; T.render(); paintRecords(T.data(), true); toast(`${ny}년 명단을 만들었습니다.`); } }, '만들기'); };
  $('#year').addEventListener('change', e=>{ Y=+e.target.value; view='all'; T.render(); paintRecords(T.data(), true); });
  function paintYear(data){ const L=AG.listYears(data), ly=L.length ? L[L.length-1] : AG.BASE_YEAR, ys=new Set([...L, +opsToday().slice(0,4), Y]);
    (data.records||[]).forEach(r=>{ if(r.from) ys.add(+String(r.from).slice(0,4)); }); Object.keys(data.daily||{}).forEach(d=>ys.add(+d.slice(0,4)));
    $('#year').innerHTML=[...ys].filter(Boolean).sort((a,b)=>b-a).map(y=>`<option value="${y}"${y===Y?' selected':''}>${y}년</option>`).join('');
    const nb=$('#nextYear'); nb.hidden=GUEST || Y<ly || ly>+opsToday().slice(0,4); nb.textContent=`${ly+1}년 명단 만들기`; }   // 가장 늦은 해를 볼 때 · 올해 다음 해까지만 미리 만들 수 있음

