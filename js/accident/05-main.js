// ▣ js/accident/05-main.js — 첫 화면(사고 한 건 접수 · 고치기) · 사고 대상자 · 예약 내역 넣기(전산 글 accErpApply) · 담당자 · 단계 접기 · 찾기 · 노란 점 · 단계 자동 넘김 · 줄 누르면 열림
// ---------- 첫 화면 = 사고 한 건을 접수 · 고치는 곳 · 목록은 헤더의 「사고 목록」 (2026-11-28 · 단체 화면처럼) ----------
//  공통 엔진(opsboard.js)은 저장 · 삭제 · Esc 때 #editModal 을 숨긴다 — 이 화면에서는 늘 떠 있어야 하므로 숨겨지면 바로 다시 보인다:
//   저장한 뒤 = 저장한 그 사고를 다시 엶(accGo) · 삭제한 뒤 = 빈 새 접수(afterDel) · 그 밖(Esc 등) = 적던 것 그대로 다시 보임
let accGo='';
const accListEl = () => document.getElementById('accListModal');
function accListOpen(on){ accListEl().hidden=!on; if(on){ if(typeof pull==='function') pull(); setTimeout(()=>$('#q')?.focus(), 0); } }
new MutationObserver(()=>{ const m=document.getElementById('editModal'); if(!m.hidden){ accStartShow(false); accDoneShow(false); return; } if(accStartOn || accDoneOn) return;
  if(ACC_GUEST){ if(accGDone){ accGDone=false; accDoneShow(true); return; } m.hidden=false; return; }   // 로그인 없이: 접수가 끝났으면 「접수되었습니다」 · 그 밖(Esc 등)은 적던 것 그대로
  if(accGo){ const id=accGo; accGo=''; const x=rows.find(y=>y.r.id===id) || (putRow.last && putRow.last.r.id===id ? putRow.last : null); if(x){ openEdit(x); return; } }
  m.hidden=false; }).observe(document.getElementById('editModal'), {attributes:true, attributeFilter:['hidden']});
document.addEventListener('DOMContentLoaded', ()=>{ $('#bTitle').textContent='사고 목록';
  if(!ACC_GUEST) SY_TABWIN.bind(document.getElementById('board'), {full:true});   // 단계 거르기 · 찾기 · 연도로 줄 수가 바뀌어도 창 윗변 그대로 (2026-12-27 QA · 헌법 스물여덟 6 · 단체예약 목록과 같음)
  const open0=openEdit; openEdit=function(row){ OPS_PAGE.fields = ACC_GUEST || (ACC_MQ.matches && !row) ? ACC_QFIELDS : ACC_FIELDS;   // 휴대폰에서 새로 접수 · 로그인 없이 = 짧은 칸 (위 「휴대폰 · 로그인 없이 접수」)
    const r=open0.apply(this, arguments); accBase=JSON.parse(JSON.stringify(form)); accDirtyPaint(); return r; };   // 사고를 열 때마다 「처음 값」을 잡아 둠 (저장 안 한 수정 표시 · 아래)
  if(ACC_GUEST){ accStartShow(false); openEdit(null); return; }   // 로그인 없이: 바로 접수 칸
  if(new URLSearchParams(location.search).get('open')) { accStartShow(false); setTimeout(()=>{ if(document.getElementById('editModal').hidden) openEdit(null); }, 4000); }   // ?open=기록 은 공통 엔진이 목록을 받은 뒤에 엶 · 못 찾으면 빈 접수
  else { accStartShow(true); setTimeout(()=>$('#accStartQ')?.focus(), 0); } });
document.addEventListener('click', e=>{ const t=e.target; if(!t.closest) return;
  if(t.id==='accListBtn'){ accListOpen(true); return; }
  if(t.id==='accNewBtn' || t.id==='accStartNew'){ openEdit(null); return; }
  const so=t.closest('[data-accopen]'); if(so){ const x=rows.find(y=>y.r.id===so.dataset.accopen); if(x) openEdit(x); return; }
  if(t.id==='accListX' || t.id==='addBtn' || t.closest('#accListModal [data-edit]')){ accListOpen(false); return; }
 });
document.addEventListener('mousedown', e=>{ if(e.target.id==='accListModal') accListOpen(false); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !accListEl().hidden && $('#askModal').hidden) accListOpen(false); }, true);
// ---------- 사고 대상자 = 대표 예약자 (체크) (2026-11-28 · 같은 날 방향을 바꿈: 대표 예약자를 먼저 적고 「같음」을 누르면 사고 대상자가 채워짐) ----------
//  체크(d.bookerSame)해 두면 사고 대상자 이름 · 연락처 칸은 잠기고 대표 예약자 칸을 따라간다. 체크를 풀면 값은 남고 다시 고칠 수 있다.
function accSameCopy(){ if(!form.bookerSame) return; form.person=form.booker||''; form.phone=form.bookerPhone||'';
  const a=document.getElementById('e_person'), b=document.getElementById('e_phone'); if(a) a.value=form.person; if(b) b.value=form.phone; }
function accSameLock(){ if(!form.bookerSame) return; ['e_person','e_phone'].forEach(id=>{ const el=document.getElementById(id); if(el) el.disabled=true; }); }
document.addEventListener('change', e=>{ const t=e.target; if(t.id==='accSame'){ form.bookerSame=t.checked; accSameCopy(); paintForm(); return; }
  if(t.dataset && (t.dataset.k==='booker' || t.dataset.k==='bookerPhone')) accSameCopy(); });
document.addEventListener('input', e=>{ const k=e.target.dataset && e.target.dataset.k; if(k==='booker' || k==='bookerPhone') accSameCopy(); });
document.addEventListener('focusout', e=>{ if(e.target.dataset && e.target.dataset.k==='bookerPhone') setTimeout(accSameCopy, 0); });

// ---------- 예약 내역 넣기 (2026-11-28 · 사고 개요의 단추 → 창에 전산의 상품 정보를 붙여 넣음 → 넣을 수 있는 칸을 채움) ----------
//  채우는 것: 방문일자 → 사고 일자 · 방문자정보 이름(연락처) → 대표 예약자 이름 · 연락처(「같음」이면 사고 대상자도) · 붙여 넣은 글 전체 → 「예약 내역」 칸(erp). 「저장」을 눌러야 저장된다
function accErpOpen(on){ const m=document.getElementById('accErpModal'); if(!m) return; m.hidden=!on; if(on){ const t=document.getElementById('accErpIn'); t.value=''; setTimeout(()=>t.focus(), 0); } }
function accErpApply(){ const text=(document.getElementById('accErpIn').value||'').trim(); if(!text) return; const got=[];
  form.erp=text;
  const dm=/방문\s*일자[^\d\n]*(\d{4})\s*[.\-\/]\s*(\d{1,2})\s*[.\-\/]\s*(\d{1,2})/.exec(text);
  if(dm){ form.date=`${dm[1]}-${String(dm[2]).padStart(2,'0')}-${String(dm[3]).padStart(2,'0')}`; got.push('사고 일자'); }
  const vm=/방문자\s*정보\s*([^\s(（]+)\s*[(（]\s*([\d\- ]{8,})\s*[)）]/.exec(text);
  if(vm){ form.booker=vm[1]; form.bookerPhone=(SY.fmtPhone && SY.fmtPhone(vm[2])) || vm[2].trim(); if(form.bookerSame){ form.person=form.booker; form.phone=form.bookerPhone; } got.push('대표 예약자'); }
  accErpOpen(false); paintForm(); toast(got.length ? `${got.join(' · ')}를 채웠습니다.` : '예약 내역을 넣었습니다.'); }   // 채우는 것은 「사고 일자」 · 「대표 예약자」 둘뿐이라 늘 「를」 (2026-12-27 QA · 예전 「을(를)」)
document.addEventListener('click', e=>{ const t=e.target; if(!t.closest) return;
  if(t.id==='accErpBtn'){ accErpOpen(true); return; }
  if(t.id==='accErpX'){ accErpOpen(false); return; }
  if(t.id==='accErpGo'){ accErpApply(); return; } });
document.addEventListener('mousedown', e=>{ if(e.target.id==='accErpModal') accErpOpen(false); });
document.addEventListener('keydown', e=>{ const m=document.getElementById('accErpModal'); if(e.key==='Escape' && m && !m.hidden){ e.stopPropagation(); accErpOpen(false); } }, true);

// ---------- 제목 줄의 담당자 (2026-11-28 · 사고 개요에서 꺼내 제목 줄 오른쪽 「삭제」 · 「저장」 옆으로) ----------
//  고르면 form.owner · form.owners 만 바뀌고 「저장」을 눌러야 저장된다 (남은 추후과업을 새 담당자에게 넘기는 것은 OPS_PAGE.afterSave). 담당자가 아닌 사람에게는 잠겨 보인다.
//  2026-12-05 여러 명 (운영팀 「모든 담당 선택지는 1명 이상 체크」): 체크 목록 SY.whoBtn · 한 명 이상 · 기본 후보 = 내 팀 + 「다른 팀 보기」
function accOwnerPaint(ro){ const s=document.getElementById('accOwnerBox'); if(!s) return; const v=accOwners(form, accEd() ? editRow.r : null), L=v.length ? v : [accMe()].filter(Boolean);   // 담당자 없이 들어온 사고(로그인 없이 접수 · 2026-12-01)는 연 사람 — 저장하면 그 사람이 담당
  if(!accOwners(form).length && L.length) SY.setOwners(form, L);
  s.innerHTML=SY.whoBtn({sel:L, names:[...new Set([...(window.opsMembers||[]), accMe(), ...L].filter(Boolean))], need:1, def:'담당자', attrs:'data-accown="1" id="accOwnerSel"'+(ro ? ' disabled' : ''), cls:'sy-sel', title:'담당자 '+L.join(', ')}); }
document.addEventListener('sy-who', e=>{ const ds=e.detail.ds;
  if(ds.accown!=null){ SY.setOwners(form, e.detail.list); accOwnerPaint(typeof roBy!=='undefined' ? roBy : ''); accDirtyPaint(); return; }
  if(ds.acctkwho!=null){ accDraft.who=SY.names(e.detail.list); accSide(); } });

// ---------- 단계별 묶음 접기 (2026-11-28 · 가운데 열의 ② ~ ⑤ = 진행 단계 · 묶음 제목 칸의 sec) ----------
//  지금 단계까지의 묶음은 펼쳐져 있고 그 뒤 단계의 묶음은 접혀 있다(제목만). 제목을 누르면 펼치고 접는다 — 사고마다 누른 대로 기억(다른 사고를 열면 처음으로)
let accSecId='', accSecSet={};
function accSecPaint(){ const rid=accEd() ? editRow.r.id : 'new'; if(accSecId!==rid){ accSecId=rid; accSecSet={}; }
  const cur=ACC_ST.indexOf(accStatus(form));
  document.querySelectorAll('#eFields .ef-sec[data-sec]').forEach(s=>{ const n=+s.dataset.sec, open=(n in accSecSet) ? accSecSet[n] : n<=cur;
    s.classList.toggle('shut', !open); s.classList.toggle('st-cur', n===cur); s.classList.toggle('st-done', n<cur);
    const h=s.querySelector('.ef-head'); if(h){ h.tabIndex=0; h.setAttribute('role','button'); h.setAttribute('aria-expanded', open ? 'true' : 'false'); } }); }
function accSecToggle(h){ const s=h.closest('.ef-sec[data-sec]'); if(!s) return; accSecSet[+s.dataset.sec]=s.classList.contains('shut'); accSecPaint(); }
document.addEventListener('click', e=>{ const h=e.target.closest && e.target.closest('#eFields .ef-sec[data-sec] > .ef-head'); if(h) accSecToggle(h); });
document.addEventListener('keydown', e=>{ if((e.key==='Enter' || e.key===' ') && e.target.matches && e.target.matches('#eFields .ef-sec[data-sec] > .ef-head')){ e.preventDefault(); accSecToggle(e.target); } });

// ---------- 첫 화면의 찾기 (2026-11-28 · 단체 화면의 「어느 단체인가요?」처럼) ----------
//  처음 들어오면 접수 화면 대신 찾기 상자만 보인다. 사고를 열거나(찾은 줄 · 사고 목록) 새 접수를 시작하면 걷힌다 (#editModal 이 보이면 걷음 · 위 「첫 화면」의 MutationObserver)
var accStartOn=false, accDoneOn=false;
// 로그인 없이 접수가 끝나면 (2026-12-01): 「접수되었습니다」 + 「새 사고 접수」 (#accDone)
function accDoneShow(on){ accDoneOn=!!on; const b=document.getElementById('accDone'); if(b) b.hidden=!on; }
document.addEventListener('click', e=>{ if(e.target.id==='accDoneNew'){ accDoneShow(false); openEdit(null); } });
function accStartShow(on){ accStartOn=!!on; const b=document.getElementById('accStart'); if(b) b.hidden=!on; if(on) accStartPaint(); }
function accStartPaint(){ const ul=document.getElementById('accStartList'), q=(document.getElementById('accStartQ')?.value||'').trim().toLowerCase(); if(!ul) return;
  if(!q){ ul.innerHTML=''; return; }
  const L=(typeof rows!=='undefined' ? rows : []).filter(x=>{ const d=x.d; return [d.date, d.place, d.type, d.group, d.person, d.booker, d.what, ...accOwners(d, x.r)].join(' ').toLowerCase().includes(q); })
    .sort(accByWhen).slice(0, 30);
  ul.innerHTML = L.length ? L.map(x=>{ const d=x.d; return `<li><button type="button" class="acc-start-it" data-accopen="${esc(x.r.id)}"><span class="num">${esc(accWhen(d))}</span><b>${esc(d.place||'')}</b><small>${esc([d.type, d.person, accWhat(d).split('\n')[0]].filter(Boolean).join(' · '))}</small>${accTag(accStatus(d))}</button></li>`; }).join('')
    : `<li class="acc-start-none">찾는 사고가 없습니다.</li>`; }
document.addEventListener('input', e=>{ if(e.target.id==='accStartQ') accStartPaint(); });
document.addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing && e.target.id==='accStartQ'){ const one=document.querySelectorAll('#accStartList [data-accopen]'); if(one.length===1) one[0].click(); } });

// ---------- 저장하지 않은 수정 표시: 「저장」 단추의 노란 점 (2026-11-28 · 단체 화면처럼 · 모양은 css/menu.css .btn.dirty · CLAUDE.md 헌법 여섯) ----------
//  사고를 열 때의 값(accBase)과 지금 칸 값(form)이 다르면 #eSave 에 class dirty. 메모(notes)는 누르는 대로 바로 저장되는 것이라 견주지 않는다
var accBase={};
function accIsDirty(){ const ks=new Set([...Object.keys(accBase), ...Object.keys(form||{})]); ks.delete('notes');
  for(const k of ks){ const a=accBase[k], b=form[k]; if(JSON.stringify(a==null||a===false ? '' : a)!==JSON.stringify(b==null||b===false ? '' : b)) return true; } return false; }
function accDirtyPaint(){ const b=document.getElementById('eSave'); if(b) b.classList.toggle('dirty', !b.hidden && accIsDirty()); }
// 고친 채 다른 사고로 넘어가면 묻기 (2026-12-27 QA · 운영팀 「고치는 창을 고친 채 닫으면 묻는다」 — 이 화면은 접수 칸이 늘 떠 있어서 「닫기」 = 다른 사고를 열거나 새 접수를 시작하는 것)
//  막는 것: 머리줄 「＋ 새 접수」 · 목록의 줄 · 「＋ 사고 접수」 · 첫 화면 찾기의 줄 · 접수 끝 「새 사고 접수」. 「닫을까요」에 「닫기」를 누르면 고친 것을 버리고 누른 일을 그대로 함
const ACC_LEAVE = '#accNewBtn, #accStartNew, #addBtn, #accListModal [data-edit], [data-accopen]';
document.addEventListener('click', async e=>{ const t=e.target.closest && e.target.closest(ACC_LEAVE); if(!t || t._accGo) return;
  const m=document.getElementById('editModal'), sv=document.getElementById('eSave'); if(!m || m.hidden || !sv || sv.hidden || !accIsDirty()) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if(!(await SY.yes('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기'))) return;
  accBase=JSON.parse(JSON.stringify(form)); accDirtyPaint(); t._accGo=1; try{ t.click(); } finally { t._accGo=0; } }, true);
window.addEventListener('beforeunload', e=>{ const m=document.getElementById('editModal'), sv=document.getElementById('eSave'); if(m && !m.hidden && sv && !sv.hidden && accIsDirty()){ e.preventDefault(); e.returnValue=''; } });   // 창을 닫거나 다른 화면으로 갈 때는 브라우저가 묻는 「사이트에서 나가시겠습니까?」
['input','change','click','focusout'].forEach(ev=>document.addEventListener(ev, e=>{ if(e.target.closest && e.target.closest('#editModal')) setTimeout(accDirtyPaint, 0); }));

// ---------- 칸을 적으면 단계가 저절로 넘어감 (2026-11-28) ----------
//  가운데 열 ② ~ ⑤ 묶음의 칸에 값을 넣고 칸을 떠나면, 그 묶음의 단계가 지금 단계보다 뒤일 때 그 단계로 넘어간다(그 단계의 날짜가 비어 있으면 오늘).
//  화면에서만 바뀌고 「저장」을 눌러야 저장된다(노란 점). 되돌리기 = 진행 단계의 「이전 단계로」 또는 앞 마디 누르기. 칸을 다시 그리지 않는다(적던 자리 · 초점이 그대로)
var accSecOf=null;
function accAuto(k){ if(!k || (typeof roBy!=='undefined' && roBy)) return;
  if(!accSecOf){ accSecOf={}; let s=0; ACC_FIELDS.forEach(f=>{ if(f.type==='head') s=f.sec||0; else if(f.k) accSecOf[f.k]=s; }); }
  const n=accSecOf[k], v=form[k]; if(!n || v==null || String(v).trim()==='') return;
  if(n<=ACC_ST.indexOf(accStatus(form))) return;
  form.status=ACC_ST[n]; accStageDate(form);
  ['rcptDate','visitDate','adjDate','procDate'].forEach(d=>{ const t=document.querySelector(`#eFields .dtxt[data-dt="${d}"]`), p=document.querySelector(`#eFields .dpick[data-dp="${d}"]`);
    if(t && document.activeElement!==t) t.value=dateDisp(form[d]||''); if(p) p.value=form[d]||''; });
  accSide(); accSecPaint(); accDirtyPaint(); toast(`단계가 「${ACC_ST[n]}」(으)로 넘어갔습니다.`); }
document.addEventListener('change', e=>{ const t=e.target; if(!t.closest || !t.closest('#eFields')) return; const k=t.dataset.k || t.dataset.dp; if(k) setTimeout(()=>accAuto(k), 0); });
document.addEventListener('focusout', e=>{ const t=e.target; if(t.closest && t.closest('#eFields') && t.dataset.dt) setTimeout(()=>accAuto(t.dataset.dt), 0); });

// ---------- 목록의 줄을 누르면 열림 (2026-11-28 · 「열기」 · 「보기」 단추를 없앰 — 줄 · 카드에 data-edit · 공통 엔진이 엶) · 키보드: 줄에서 Enter ----------
document.addEventListener('keydown', e=>{ if(e.key==='Enter' && e.target.matches && e.target.matches('#list [data-edit]')){ e.preventDefault(); e.target.click(); } });

