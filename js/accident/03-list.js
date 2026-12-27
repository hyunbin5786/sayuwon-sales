// ▣ js/accident/03-list.js — 창 안의 단추들 · 목록(PC = 표 · 휴대폰 = 카드)
// ---------- 창 안의 단추들 ----------
document.addEventListener('input', e=>{ const t=e.target; if(t.id==='accTkIn') accDraft.tk=t.value; else if(t.id==='accNoteIn') accDraft.note=t.value; else if(t.id==='accNoteEd') accDraft.edTx=t.value; });
document.addEventListener('change', async e=>{ const t=e.target;
  if(t.id==='accShowDone'){ accShowDone=t.checked; if(!accShowDone && filter==='처리 완료') filter='all'; render(); return; }
  if(t.id==='accNotePh'){ const files=[...(t.files||[])]; t.value=''; if(files.length) accNotePhAdd(files); return; }
  if(t.dataset && t.dataset.acctk && accEd()){ const k=accTasks(editRow.r.id).find(x=>x.r.id===t.dataset.acctk); if(!k) return; try{ await accTaskCheck(k, t.checked); }catch(err){ accFail(err); } accSide(); return; }
 });
async function accTkAdd(){ const title=accDraft.tk.trim(); if(!title || !accEd() || !accCan(editRow)) return; const W=SY.names(accDraft.who), who=W.length ? W : accOwners(form, editRow.r).length ? accOwners(form, editRow.r) : [accMe()];
  try{ await accTaskNew({r:editRow.r, d:form}, title, who, ''); accDraft.tk=''; accSide(); toast(`「${who.join(', ')}」님의 나의 할일에 올렸습니다.`); document.getElementById('accTkIn')?.focus(); }catch(err){ accFail(err); } }
document.addEventListener('keydown', e=>{ if(e.key!=='Enter' || e.isComposing) return;
  if(e.target.id==='accTkIn'){ e.preventDefault(); accTkAdd(); }
  else if(e.target.id==='accNoteIn' && !e.shiftKey){ e.preventDefault(); accNoteAdd(); } });
// 메모 칸에 사진을 붙여 넣으면(Ctrl+V) 그 메모에 붙임 — 공통 엔진의 붙여넣기(현장 사진 칸)보다 먼저 받음
document.addEventListener('paste', e=>{ if(!e.target || e.target.id!=='accNoteIn') return; const files=[...(e.clipboardData?.files||[])].filter(x=>/^image\//.test(x.type)); if(!files.length) return;
  e.preventDefault(); e.stopImmediatePropagation(); accNotePhAdd(files); }, true);
document.addEventListener('click', async e=>{ const t=e.target, me=accMe(); if(!t.closest) return;
  const tb=t.closest('[data-acctab]'); if(tb){ accTab=tb.dataset.acctab; accSide(); return; }
  const sp=t.closest('[data-accstep]'); if(sp){ accStep(+sp.dataset.accstep); return; }
  if(t.id==='accTkAdd'){ accTkAdd(); return; }
  if(t.id==='accNoteAdd'){ accNoteAdd(); return; }
  if(t.dataset.accphdel){ accDraft.ph.splice(+t.dataset.accphdel, 1); accSide(); return; }
  if(t.dataset.accview && t.src){ phOpen(t.src); return; }
  if(t.dataset.accnedit){ const n=(form.notes||[]).find(x=>x.id===t.dataset.accnedit); if(n){ accDraft.edit=n.id; accDraft.edTx=n.text||''; accSide(); document.getElementById('accNoteEd')?.focus(); } return; }
  if(t.id==='accNoteEdNo'){ accDraft.edit=''; accSide(); return; }
  if(t.id==='accNoteEdOk'){ const id=accDraft.edit, text=accDraft.edTx.trim(); if(!text) return; if(await accNotePatch(L=>L.map(n=>n.id===id && n.by===me ? {...n, text, ed:{t:new Date().toISOString(), by:me}} : n), '메모 고침')){ accDraft.edit=''; accSide(); } return; }
  if(t.dataset.accndel){ const id=t.dataset.accndel; if(!(await SY.yes('이 메모를 지울까요?', '지우기'))) return; if(await accNotePatch(L=>L.map(n=>n.id===id && n.by===me ? {...n, del:{t:new Date().toISOString(), by:me}} : n), '메모 지움')) accSide(); return; }
  if(t.id==='accCopy'){ const ok=await SY.copy(accReport(form)); toast(ok ? '보고 글을 복사했습니다.' : '복사하지 못했습니다.'); return; } });   // 공통 복사 (막혀 있으면 옛 방식으로 · 2026-12-27 QA)

// ---------- 목록 (opsboard.js 의 render 가 부름) — PC = 표 · 휴대폰(700px 아래) = 카드 ----------
//  위: 「전체」(처리 완료가 아닌 것만 · 「완료된 것도 보기」를 켜면 모두) + 단계가 이어지는 흐름(사고 발생 › 보험 접수 › … › 처리 완료 · 누르면 그 단계만)
let accYear='', accShowDone=false, accSort=null;   // accSort = 열 제목 정렬 (공통 SY_SORT · null = 사고 일시가 늦은 것부터 · 2026-12-27 QA)
const ACC_MQ = matchMedia('(max-width:700px)');
ACC_MQ.addEventListener('change', ()=>{ if(typeof render==='function') render(); });
document.body.classList.add('pg-acc');
const accTag = s => `<span class="acc-tag s${ACC_ST.indexOf(s)}">${esc(s)}</span>`;
function accRender(hit){
  if(filter==='open') filter='all';
  if(!document.getElementById('accYear')){ $('#q').insertAdjacentHTML('beforebegin', '<select id="accYear" class="q-kind sy-sel" title="사고가 난 해"></select>'); $('#accYear').addEventListener('change', e=>{ accYear=e.target.value; render(); }); }
  const years=[...new Set(rows.map(x=>String(x.d.date||'').slice(0,4)).filter(y=>/^\d{4}$/.test(y)))].sort().reverse(); if(accYear && !years.includes(accYear)) accYear='';
  $('#accYear').innerHTML=`<option value="">전체 연도</option>${years.map(y=>`<option${y===accYear?' selected':''}>${y}</option>`).join('')}`;
  const base=rows.filter(x=>!accYear || String(x.d.date||'').startsWith(accYear)), shown=x=>{ const s=accStatus(x.d); return filter==='all' ? (accShowDone || s!=='처리 완료') : s===filter; };
  const chip=(v,l,n)=>`<button type="button" class="chip${filter===v?' on':''}" data-f="${esc(v)}">${esc(l)} <small>${n}</small></button>`;
  $('#filters').innerHTML=chip('all','전체', base.filter(x=>accShowDone || accStatus(x.d)!=='처리 완료').length)
    + `<span class="acc-flow">${ACC_ST.map((s,i)=>chip(s, ACC_SHORT[i], base.filter(x=>accStatus(x.d)===s).length)).join('<i aria-hidden="true">›</i>')}</span>`
    + `<label class="acc-done"><input type="checkbox" id="accShowDone"${accShowDone?' checked':''}> 완료된 것도 보기</label>`;
  $('#bSum').textContent=OPS_PAGE.hint;
  const sv=(x,k)=>k==='when' ? (accKey(x.d)||'') : k==='owner' ? accOwners(x.d, x.r).join(', ') : k==='st' ? ACC_ST.indexOf(accStatus(x.d)) : k==='what' ? accWhat(x.d) : x.d[k];
  const list=base.filter(x=>hit(x.d) && shown(x))
    .sort((a,b)=>(accSort ? SY_SORT.cmp(accSort, sv, {when:'num', st:'num'})(a,b) : 0) || accByWhen(a,b));
  const hand=accHandHTML();
  if(!list.length){ $('#list').innerHTML=hand+`<p class="empty">${rows.length ? '조건에 맞는 사고가 없습니다.' : '아직 접수된 사고가 없습니다.'}</p>`; return; }
  const what=d=>accWhat(d).split('\n')[0].slice(0,40);
  if(ACC_MQ.matches){ $('#list').innerHTML=hand+`<div class="acc-cards">${list.map(x=>{ const d=x.d, s=accStatus(d);
      return `<div class="acc-card${s==='처리 완료'?' closed':''}" data-edit="${esc(x.r.id)}" role="button" tabindex="0"><div class="ac-t">${accTag(s)}<b>${esc(accWhen(d))}</b></div><div class="ac-p">${esc([d.place, d.type].filter(Boolean).join(' · '))}</div>${what(d)?`<div class="ac-w">${esc(what(d))}</div>`:''}<div class="ac-o">담당 ${esc(accOwners(d, x.r).join(', ')||'없음')}${accMine(x)?'':' · 보기 · 메모만'}</div></div>`; }).join('')}</div>`; return; }
  $('#list').innerHTML=hand+`<div class="acc-tw"><table class="tbl acc-tbl"><thead><tr><th><button type="button" class="sy-sortbtn" data-sy-sort="when">사고 일시</button></th><th><button type="button" class="sy-sortbtn" data-sy-sort="place">장소</button></th><th><button type="button" class="sy-sortbtn" data-sy-sort="type">구분</button></th><th><button type="button" class="sy-sortbtn" data-sy-sort="person">사고 대상자</button></th><th><button type="button" class="sy-sortbtn" data-sy-sort="what">사고 내용</button></th><th><button type="button" class="sy-sortbtn" data-sy-sort="owner">담당자</button></th><th><button type="button" class="sy-sortbtn" data-sy-sort="st">단계</button></th></tr></thead><tbody>${list.map(x=>{ const d=x.d, s=accStatus(d), mine=accMine(x);
    return `<tr class="acc-row${s==='처리 완료'?' closed':''}" data-edit="${esc(x.r.id)}" tabindex="0"><td class="nw">${esc(accWhen(d))}</td><td>${esc(d.place||'')}</td><td class="nw">${esc(d.type||'')}</td><td>${esc(d.person||'')}</td><td>${esc(what(d))}</td><td class="nw">${esc(accOwners(d, x.r).join(', ')||'없음')}</td>`
      + `<td class="nw">${accTag(s)}</td>`
      + `</tr>`; }).join('')}</tbody></table></div>`;
  SY_SORT.bind($('#list thead'), ()=>accSort, v=>{ accSort=v; render(); });
}

