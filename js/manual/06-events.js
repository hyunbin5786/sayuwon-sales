// ▣ js/manual/06-events.js — 이벤트(누르기 · 입력) · 처음 불러오기 · SY_MANUAL
  // ---------- 삭제된 항목 창 (2026-12-28 QA) ----------
  function trashHTML(){ const L=trashList().slice().sort((a,b)=>String(b.deleted||'').localeCompare(String(a.deleted||'')));
    return `<div class="mf mt-trash" role="dialog" aria-modal="true" tabindex="-1"><h2>삭제된 항목</h2><button type="button" class="win-x" data-fclose title="닫기 (Esc)" aria-label="닫기">×</button>`
      + `<div class="tw"><table class="tr-tbl"><thead><tr><th>구분</th><th>이름 · 질문</th><th>삭제</th><th></th></tr></thead><tbody>`
      + (L.length ? L.map(t=>`<tr><td>${esc(KIND_NAME[t.kind]||t.kind)}</td><td>${esc(t.title||CH_NAME[t.cat]||'')}</td><td class="hint">${esc(SY.atStamp(t.deleted))}${t.deletedBy?' · '+esc(t.deletedBy):''}</td><td><button type="button" class="btn sm" data-restore="${esc(t.id)}">되살리기</button></td></tr>`).join('')
        : '<tr><td colspan="4" class="hint">삭제된 항목이 없습니다.</td></tr>') + `</tbody></table></div></div>`; }
  function openTrash(){ form=null; $('#modal').innerHTML=trashHTML(); $('#modal').hidden=false; const w=$('#modal .mf'); if(w) w.focus(); }

  document.addEventListener('sy-who', async e=>{ if(e.detail.ds.mnown==null || !mayEdit()) return; if(LE) liveEnd(); if(await ownersSave(e.detail.list)) paint(); });
  document.addEventListener('click', e=>{ const b=e.target.closest('[data-mvcopy]'); if(b){ e.preventDefault(); e.stopPropagation(); mvCopy(b.dataset.mvcopy); } }, true);   // 전화응대 멘트 「복사」 (3열 · FAQ 에 이어 둔 멘트)
  // 멘트 칸 채우기 창 (멘트 화면과 같은 규칙)
  document.addEventListener('click', e=>{ const B=document.getElementById('mvFill'); if(!B || B.hidden) return;
    if(e.target===B || e.target.closest('[data-mvfx]')){ e.stopPropagation(); mvFillClose(); return; }
    if(e.target.closest('[data-mvfok]')){ e.stopPropagation(); mvFillOk(); } }, true);
  document.addEventListener('keydown', e=>{ const B=document.getElementById('mvFill'); if(!B || B.hidden || !B.contains(e.target) && e.key!=='Escape') return;
    if(e.key==='Escape' && !(e.target.dataset && e.target.dataset.editing)){ e.preventDefault(); e.stopPropagation(); mvFillClose(); return; }
    if(e.key==='Enter' && !e.isComposing && e.target.closest('[data-hole]') && !e.target.matches('.dtxt')){ e.preventDefault(); e.stopPropagation(); const L=mvFields(), x=e.target.closest('[data-hole]'), i=L.indexOf(x); if(i>=0 && i<L.length-1) mvFocusEl(L[i+1]).focus(); else mvFillOk(); } }, true);
  // FAQ 의 전화응대 멘트 연결 (더하기 창 · 그 자리 고치기 · data.ments) — 고르면 더하고 × 면 뺌
  const mlChanged = box => { markDirty(); if(LE && LE.root.contains(box)) liveTick(); };
  document.addEventListener('click', e=>{ const x=e.target.closest('[data-mlx]'); if(!x) return; e.preventDefault(); e.stopPropagation(); const box=x.closest('.mn-mlink'); if(!box) return;
    mlChanged(mentPickSet(box, mentPickVal(box).filter(id=>id!==x.dataset.mlx))); }, true);
  document.addEventListener('change', e=>{ const s=e.target.closest && e.target.closest('[data-mladd]'); if(!s || !s.value) return; e.stopPropagation(); const box=s.closest('.mn-mlink'); if(!box) return;
    mlChanged(mentPickSet(box, [...mentPickVal(box), s.value])); }, true);
  document.addEventListener('input', e=>{ if(e.target.id==='mvQ') mvHomeList(); });   // 3열 멘트 찾기
  // 3열 식음업장 메뉴판 사진을 누르면 크게 (2026-12-29 · 머리줄 매뉴얼 창의 사진 크게 보기와 같은 모양 css/menu.css .man-zoom) · 누르거나 Esc 면 닫힘
  document.addEventListener('click', e=>{ const im=e.target.closest('#peek .mn-fphs img[src]'); if(!im) return; const z=document.createElement('div'); z.className='man-zoom'; z.innerHTML='<img alt=""><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>'; z.firstChild.src=im.src; z.firstChild.alt=im.alt; z.onclick=()=>z.remove(); document.body.appendChild(z); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape'){ const z=document.querySelector('.man-zoom'); if(z){ z.remove(); e.stopPropagation(); } } }, true);
  // ---------- 이벤트 ----------
  document.addEventListener('click', async e=>{
    const edZone = e.target.closest('#peek') ? '#peek' : '#main';   // 닫으며 다시 그려도 같은 덩어리를 다시 찾게
    // 노션처럼 고치는 중: 그 덩어리 밖을 누르면 끝(저장) 하고 누른 것을 이어서 · 닫기 · 지우기는 끝낸 뒤
    if(LE && (!LE.root.contains(e.target) || e.target.closest('[data-close],[data-del],[data-hview],[data-hback]')) && !e.target.closest('#askModal,.sy-ask,.toast')) liveEnd();
    const lk=!e.ctrlKey && !e.metaKey && !e.shiftKey && e.target.closest('#main a[href],#peek a[href]'), lu=lk && (!LE || lk.closest('.mn-tok')) ? pageLink(lk) : null, lv=lu && pageView(lu);   // 고치는 중에도 다른 화면 자료 덩어리의 링크는 그대로 작동
    if(lv){ e.preventDefault(); peekPage(lu, (lk.textContent.trim() || lk.getAttribute('aria-label') || lk.title || '').replace(/ 열기$/,'')); return; }   // 다른 화면 링크 → 셋째 열에
    const nsec=e.target.closest('[data-newsec]');
    if(nsec && canEdit() && !LE){ const k=nsec.dataset.newsec, sameKind=rows.filter(x=>x.kind==='sec' && x.cat===k);   // 빈 장: 빈 글 하나를 만들어 그 자리에서 적음 (적지 않고 나가면 빈 글은 저장하지 않음)
      const r={id:newId('s'), kind:'sec', cat:k, title:'', start:'', end:'', ord:(Math.max(0, ...sameKind.map(x=>x.ord||0))+1), data:{body:''}};
      rows.push(r); nsec.outerHTML=blockHTML(r); const host=document.querySelector(`#main [data-ed="${CSS.escape(r.id)}"]`); if(host){ liveStart(host, e.clientX, e.clientY); LE.fresh=true; } return; }
    const edz=e.target.closest('[data-ed]');
    if(edz && !LE && canEdit() && !e.target.closest('a,button,input,select,textarea,summary,label,.mf,.mn-props')){   // 글 · FAQ 답 · 자세히 보기를 누르면 그 자리에서
      const host=edz.isConnected ? edz : document.querySelector(`${edZone} [data-ed="${CSS.escape(edz.dataset.ed)}"]`);
      if(host && String(getSelection())===''){ const dt=host.closest('details'); if(dt) dt.open=true; liveStart(host, e.clientX, e.clientY); return; } }
    if(LE) return;   // 고치는 덩어리 안의 누르기는 글쇠 · 글 모양 줄이 맡음
    const fq=e.target.closest('summary[data-fq]'); if(fq && wide()){ e.preventDefault(); peek(fq.dataset.fq); return; }   // 넓은 화면: FAQ 답은 셋째 열에 (펼치지 않음)
    const t=e.target.closest('#ccOut,[data-go],[data-fcat],[data-peek],[data-close],[data-edit],[data-add],[data-del],[data-fclose],#fSave,[data-goto],[data-file],#ntSave,[data-nselff],[data-nhold],[data-papply],[data-phold],[data-hview],[data-hback],[data-trash],[data-restore]'); if(!t) return;
    if(t.dataset.go!=null){ const re=view==='notice' || !!$('#q').value.trim() || !document.getElementById('pt-'+PARTS[0][0]); view=t.dataset.go==='home' ? PARTS[0][0] : t.dataset.go; $('#q').value=''; history.replaceState(null,'','#'+view); closePeek(); if(re || view==='notice') paint();
      if(view==='notice'){ mainTop(); return; } if(t.dataset.jump) jump(t.dataset.jump); else if(view===PARTS[0][0]) mainTop(); else document.getElementById('pt-'+view)?.scrollIntoView({block:'start'}); spyPin=$('#nav').querySelector(t.dataset.jump ? `a[data-jump="${CSS.escape(t.dataset.jump)}"]` : `a.pt[data-go="${view}"]`); requestAnimationFrame(spy); return; }   // 묶음 · 장을 누르면 다시 그리지 않고 그 자리로 스크롤 (2026-12-29)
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
      if(await remove([r.id], (r.title||'').slice(0,30))){ if(t.closest('.mf')){ $('#modal').hidden=true; form=null; } closePeek(); paint(); } return; }
    if(t.dataset.nselff){ const pid=await propForNotice(t.dataset.nselff); if(pid) openForm('faq', null, '', {_prop:pid}); return; }   // 「직접 정리 (상품으로)」 · 「＋ 이 제안에 상품 더하기」 는 없앰 (2026-12-29)
    if(t.dataset.nhold){ const n=rows.find(x=>x.id===t.dataset.nhold); if(n && await save([{...n, data:{...n.data, status:(n.data.status==='보류'?'정리 대기':'보류')}}], '안내문 보류')) paint(); return; }
    if(t.dataset.phold){ const p=rows.find(x=>x.id===t.dataset.phold); if(p && await save([{...p, data:{...p.data, status:'보류', doneAt:new Date().toISOString(), doneBy:user.name||''}}], '제안 보류')) paint(); return; }
    if(t.dataset.papply){ applyProp(t.dataset.papply); return; }
    if(t.dataset.hview || t.dataset.hback){ const r=rows.find(x=>x.id===(t.dataset.hview||t.dataset.hback)), h=r && (r.data.hist||[])[+t.dataset.hi]; if(!h) return;
      if(t.dataset.hview){ const P=$('#peek'); P.innerHTML=`<div class="ph"><h2>${esc(h.title||'')} <small class="hint">${esc(new Date(h.at).toLocaleString('ko-KR'))} 고치기 전</small></h2><button type="button" class="win-x in-row" data-close title="닫기" aria-label="닫기">×</button></div><table class="kv">${Object.entries(flat({title:h.title,cat:h.cat,data:h.data})).filter(([k,v])=>v!==''&&v!=null&&FIELD_L[k]).map(([k,v])=>`<tr><th>${FIELD_L[k]}</th><td>${esc(fmtV(k,v))}</td></tr>`).join('')}</table><div class="acts"><button type="button" class="btn primary sm" data-peek="${esc(r.id)}">지금 내용으로 돌아가기</button></div>`; return; }
      if(!(await SY.yes('이 예전 내용으로 되돌릴까요? (지금 내용은 고친 이력에 남습니다)', '되돌리기'))) return;
      const next=withHist(r, {...r, title:h.title, cat:h.cat, start:h.start||'', end:h.end||'', data:{...h.data}}); if(await save([next], '되돌림')){ paint(); peek(r.id); } return; }
  });
  document.addEventListener('change', e=>{
    if(e.target.id==='impFile' && e.target.files[0]){ importFile(e.target.files[0]); e.target.value=''; }
  });
  document.addEventListener('keydown', e=>{
    if(e.key==='Escape'){ const ask=document.getElementById('askModal'); if(ask && !ask.hidden) return; if(LE){ liveEnd(); return; } if(!$('#modal').hidden){ closeForm(); return; } if(!$('#peek').hidden){ closePeek(); return; } if($('#q').value){ $('#q').value=''; paint(); } }
    if(e.key==='/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){ e.preventDefault(); $('#q').focus(); }
    if(e.key==='Enter' && e.target.matches && e.target.matches('[data-peek],[data-goto],[data-trash]')) e.target.click();
  });
  let qT; $('#q').addEventListener('input', ()=>{ liveEnd(); clearTimeout(qT); qT=setTimeout(()=>{ closePeek(); paint(); mainTop(); }, 180); });
  window.addEventListener('hashchange', ()=>{ const h=toView(location.hash.slice(1)); if(h!==view){ view=h; paint(); } });
  // 머리 · 찾기 칸 고정 (2026-11-24): 높이를 재서 차례 · 고정 위치에 씀 (--mn-hh 머리 · --mn-th 찾기 칸)
  const fixTop = () => { const h=document.querySelector('body > header'), t=$('.mn-top'); const R=document.documentElement.style; R.setProperty('--mn-hh', (h?h.offsetHeight:0)+'px'); R.setProperty('--mn-th', (t?t.offsetHeight:0)+'px'); };
  fixTop(); window.addEventListener('resize', fixTop); setTimeout(fixTop, 500);
  if(window.ResizeObserver){ const ro=new ResizeObserver(fixTop); [document.querySelector('body > header'), $('.mn-top')].forEach(el=>el && ro.observe(el)); }   // 머리줄 높이가 나중에 바뀌어도(휴대폰에서 단추가 늦게 들어와 줄었다 늘었다) 찾기 칸이 본문을 덮지 않게 (2026-12-28 QA)
  closePeek();
  load();
  SY.live.onRev(()=>{ if($('#modal').hidden && !form && !LE && !busy) load(true); if(!LE){ liveAsk=false; liveLoad(); } });   // 다른 화면 자료(전화응대 멘트 등)도 새로 받음
  // 같은 브라우저의 다른 탭에서 전화응대 멘트를 고치면 바로 (2026-12-30 운영팀 「전화응대멘트에서 수정이 되면 여기에 잘 반영되는지」 · js/ment.js push 가 SY.live.post) — 다른 컴퓨터는 위 onRev
  //  신청서 링크 멘트(추후과업 관리 taskcfg · renttaskcfg)를 고쳐도 바로 (2026-12-31)
  SY.live.on(m=>{ if(!m || m.t!=='put' || !m.item || !(m.item.id==='mentdb' || SY_APPLYMENT.isRow(m.item)) || !Array.isArray(LIVE_ITEMS)) return; LIVE_ITEMS=[...LIVE_ITEMS.filter(x=>x && x.id!==m.item.id), m.item]; if(loaded && !LE) paint(); mvHomeList(); if(peekId && !LE && !$('#peek').hidden) peek(peekId); });
  window.SY_MANUAL = { terms, md, h2m, rows:()=>rows, skel:skelMain, search:q=>{ const g=terms(q); return DOCS.map(d=>({t:d.title, k:d.kind, s:score(d,g,{price:/얼마|가격|요금/.test(q)})})).filter(x=>x.s>0.6).sort((a,b)=>b.s-a.s).slice(0,8); } };   // 시험용
})();
