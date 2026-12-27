// ▣ js/manual/06-events.js — 이벤트(누르기 · 입력) · 처음 불러오기 · SY_MANUAL
  // ---------- 삭제된 항목 창 (2026-12-28 QA) ----------
  function trashHTML(){ const L=trashList().slice().sort((a,b)=>String(b.deleted||'').localeCompare(String(a.deleted||'')));
    return `<div class="mf mt-trash" role="dialog" aria-modal="true" tabindex="-1"><h2>삭제된 항목</h2><button type="button" class="win-x" data-fclose title="닫기 (Esc)" aria-label="닫기">×</button>`
      + `<div class="tw"><table class="tr-tbl"><thead><tr><th>구분</th><th>이름 · 질문</th><th>삭제</th><th></th></tr></thead><tbody>`
      + (L.length ? L.map(t=>`<tr><td>${esc(KIND_NAME[t.kind]||t.kind)}</td><td>${esc(t.title||CH_NAME[t.cat]||'')}</td><td class="hint">${esc(SY.atStamp(t.deleted))}${t.deletedBy?' · '+esc(t.deletedBy):''}</td><td><button type="button" class="btn sm" data-restore="${esc(t.id)}">되살리기</button></td></tr>`).join('')
        : '<tr><td colspan="4" class="hint">삭제된 항목이 없습니다.</td></tr>') + `</tbody></table></div></div>`; }
  function openTrash(){ form=null; $('#modal').innerHTML=trashHTML(); $('#modal').hidden=false; const w=$('#modal .mf'); if(w) w.focus(); }

  // ---------- 이벤트 ----------
  document.addEventListener('click', async e=>{
    const t=e.target.closest('#ccOut,[data-go],[data-pcat],[data-fcat],[data-peek],[data-close],[data-edit],[data-add],[data-del],[data-fclose],#fSave,[data-goto],[data-file],#ntSave,[data-nself],[data-nselff],[data-nhold],[data-papply],[data-phold],[data-padd],[data-hview],[data-hback],[data-trash],[data-restore]'); if(!t) return;
    if(t.dataset.go!=null){ view=t.dataset.go; $('#q').value=''; history.replaceState(null,'',view==='home'?location.pathname+location.search:'#'+view); closePeek(); paint(); window.scrollTo(0,0); if(t.dataset.jump) jump(t.dataset.jump); return; }
    if(t.dataset.pcat!=null){ prodCat=t.dataset.pcat; paint(); return; }
    if(t.dataset.fcat!=null){ faqCat=t.dataset.fcat; paint(); return; }
    if(t.dataset.goto){ goto(t.dataset.goto); return; }
    if(t.dataset.peek){ peek(t.dataset.peek); return; }
    if(t.dataset.close!=null){ closePeek(); return; }
    if(t.dataset.edit){ const r=rows.find(x=>x.id===t.dataset.edit); if(r) openForm(r.kind, r.id); return; }
    if(t.dataset.add){ openForm(t.dataset.add, null, t.dataset.cat||''); return; }
    if(t.dataset.fclose!=null){ closeForm(); return; }
    if(t.dataset.trash){ openTrash(); return; }
    if(t.dataset.restore){ t.disabled=true; if(await restore(t.dataset.restore)){ paint(); $('#modal').innerHTML=trashHTML(); toast('되살렸습니다.'); } else t.disabled=false; return; }
    if(t.id==='fSave'){ saveForm(); return; }
    if(t.id==='ntSave'){ uploadNotice(); return; }
    if(t.id==='ccOut'){ ccOut(); return; }
    if(t.dataset.file){ openFile(t.dataset.file, t.dataset.fname); return; }
    if(t.dataset.del){ const r=rows.find(x=>x.id===t.dataset.del); if(!r) return;
      if(!(await SY.yes(`「${(r.title||CH_NAME[r.cat]||'이 항목').slice(0,40)}」을(를) 지울까요?`, '삭제'))) return;
      if(await remove([r.id], (r.title||'').slice(0,30))){ if(t.closest('#modal')){ $('#modal').hidden=true; form=null; } closePeek(); paint(); } return; }
    if(t.dataset.nself || t.dataset.nselff){ const pid=await propForNotice(t.dataset.nself||t.dataset.nselff); if(pid) openForm(t.dataset.nself?'prod':'faq', null, '', {_prop:pid}); return; }
    if(t.dataset.padd){ openForm('prod', null, '', {_prop:t.dataset.padd}); return; }
    if(t.dataset.nhold){ const n=rows.find(x=>x.id===t.dataset.nhold); if(n && await save([{...n, data:{...n.data, status:(n.data.status==='보류'?'정리 대기':'보류')}}], '안내문 보류')) paint(); return; }
    if(t.dataset.phold){ const p=rows.find(x=>x.id===t.dataset.phold); if(p && await save([{...p, data:{...p.data, status:'보류', doneAt:new Date().toISOString(), doneBy:user.name||''}}], '제안 보류')) paint(); return; }
    if(t.dataset.papply){ applyProp(t.dataset.papply); return; }
    if(t.dataset.hview || t.dataset.hback){ const r=rows.find(x=>x.id===(t.dataset.hview||t.dataset.hback)), h=r && (r.data.hist||[])[+t.dataset.hi]; if(!h) return;
      if(t.dataset.hview){ const P=$('#peek'); P.innerHTML=`<div class="ph"><h2>${esc(h.title||'')} <small class="hint">${esc(new Date(h.at).toLocaleString('ko-KR'))} 고치기 전</small></h2><button type="button" class="win-x in-row" data-close title="닫기" aria-label="닫기">×</button></div><table class="kv">${Object.entries(flat({title:h.title,cat:h.cat,start:h.start,end:h.end,data:h.data})).filter(([k,v])=>v!==''&&v!=null&&FIELD_L[k]).map(([k,v])=>`<tr><th>${FIELD_L[k]}</th><td>${esc(fmtV(k,v))}</td></tr>`).join('')}</table><div class="acts"><button type="button" class="btn primary sm" data-peek="${esc(r.id)}">지금 내용으로 돌아가기</button></div>`; return; }
      if(!(await SY.yes('이 예전 내용으로 되돌릴까요? (지금 내용은 고친 이력에 남습니다)', '되돌리기'))) return;
      const next=withHist(r, {...r, title:h.title, cat:h.cat, start:h.start||'', end:h.end||'', data:{...h.data}}); if(await save([next], '되돌림')){ paint(); peek(r.id); } return; }
  });
  document.addEventListener('change', e=>{
    if(e.target.id==='pastT'){ showPast=e.target.checked; paint(); return; }
    if(e.target.id==='impFile' && e.target.files[0]){ importFile(e.target.files[0]); e.target.value=''; }
  });
  document.addEventListener('keydown', e=>{
    if(e.key==='Escape'){ const ask=document.getElementById('askModal'); if(ask && !ask.hidden) return; if(!$('#modal').hidden){ closeForm(); return; } if(!$('#peek').hidden){ closePeek(); return; } if($('#q').value){ $('#q').value=''; paint(); } }
    if(e.key==='/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){ e.preventDefault(); $('#q').focus(); }
    if(e.key==='Enter' && e.target.matches && e.target.matches('[data-peek],[data-goto],[data-trash]')) e.target.click();
  });
  let qT; $('#q').addEventListener('input', ()=>{ clearTimeout(qT); qT=setTimeout(()=>{ closePeek(); paint(); window.scrollTo(0,0); }, 180); });
  window.addEventListener('hashchange', ()=>{ const h=toView(location.hash.slice(1)); if(h!==view){ view=h; paint(); } });
  // 머리 · 찾기 칸 고정 (2026-11-24): 높이를 재서 차례 · 고정 위치에 씀 (--mn-hh 머리 · --mn-th 찾기 칸)
  const fixTop = () => { const h=document.querySelector('body > header'), t=$('.mn-top'); const R=document.documentElement.style; R.setProperty('--mn-hh', (h?h.offsetHeight:0)+'px'); R.setProperty('--mn-th', (t?t.offsetHeight:0)+'px'); };
  fixTop(); window.addEventListener('resize', fixTop); setTimeout(fixTop, 500);
  if(window.ResizeObserver){ const ro=new ResizeObserver(fixTop); [document.querySelector('body > header'), $('.mn-top')].forEach(el=>el && ro.observe(el)); }   // 머리줄 높이가 나중에 바뀌어도(휴대폰에서 단추가 늦게 들어와 줄었다 늘었다) 찾기 칸이 본문을 덮지 않게 (2026-12-28 QA)
  load();
  SY.live.onRev(()=>{ if($('#modal').hidden && !busy) load(true); });
  window.SY_MANUAL = { terms, md, h2m, rows:()=>rows, search:q=>{ const g=terms(q); return DOCS.map(d=>({t:d.title, k:d.kind, s:score(d,g,{price:/얼마|가격|요금/.test(q)})})).filter(x=>x.s>0.6).sort((a,b)=>b.s-a.s).slice(0,8); } };   // 시험용
})();
