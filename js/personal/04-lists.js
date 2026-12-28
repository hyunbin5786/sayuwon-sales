// ▣ js/personal/04-lists.js — 목록: 추후 과업(모든 개인고객 통화) · 최근 통화 · 통화 기록 전체 창(검색 · 삭제된 통화)
// ===================== 목록: 추후 과업(모든 개인고객 통화) · 최근 통화 =====================
const shown = () => { const m=new Map(items.map(x=>[x.id,x])); pending.forEach(p=>{ if(p.action==='put') m.set(p.item.id,p.item); else m.delete(p.id); }); return [...m.values()]; };
function rowHTML(r){
  const f=fromItem(r), open=f.tasks.filter(t=>!t.done).length;
  return `<li data-id="${esc(r.id)}"><div><b>${esc(f.name||'(이름 없음)')}</b> <span class="meta">${esc(f.phone)}${f.date?` · ${esc(dLabel(f.date))}`:''}${f.people?` · ${esc(f.people)}명`:''}</span></div>`
    + `<div class="r">${esc(dtLabel(r.saved))}<br>${esc(SY.realName(r.takenBy, r))}</div>`
    + `<div class="txt">${open?`<span class="tag cb">추후 과업 ${open}</span>`:''}${esc(f.note.split(/\n/)[0]||'')}</div></li>`;
}
function renderLists(){ if(!$('#cbList')) return;   // 오른쪽 목록은 없앰 (2026-11-14) · 문의 매뉴얼로
  const all=shown().sort((a,b)=>String(b.saved).localeCompare(String(a.saved))), today=todayYmd();
  // 추후 과업: 안 끝난 과업을 마감일 순으로 (지난 것 빨강 · 오늘 노랑), 체크하면 그 통화 기록에 완료로 저장
  const open=[]; all.forEach(r=>tasksOfItem(r).forEach(t=>{ if(!t.done) open.push({r, t}); }));
  open.sort((a,b)=>String(a.t.due).localeCompare(String(b.t.due)));
  $('#cbCount').textContent = open.length ? `${open.length}건` : '';
  $('#cbList').innerHTML = open.map(({r,t})=>{ const late=t.due && t.due<today, td=t.due===today, f=fromItem(r);
    return `<li data-id="${esc(r.id)}"><div><b>${esc(t.title)}</b> <span class="meta">${esc(f.name||'(이름 없음)')}${f.phone?` · ${esc(f.phone)}`:''}</span></div>`
      + `<div class="r"><span class="tag ${late?'late':td?'cb':''}">${late?'기한 지남 ':td?'오늘 ':''}${esc(dLabel(t.due))}</span></div>`
      + `<div class="txt" style="text-align:right"><button type="button" class="btn sm" data-tfin="${esc(r.id)}|${esc(t.id)}">완료</button></div></li>`; }).join('')
    || '<li class="empty" style="cursor:default">안 끝난 추후 과업이 없습니다.</li>';
  const q=$('#search').value.trim().replace(/\s/g,'').toLowerCase(), qd=q.replace(/\D/g,'');
  const hit = r => !q || [r.contact, r.note, r.summary, r.takenBy, r.history].join(' ').replace(/\s/g,'').toLowerCase().includes(q) || (qd.length>=3 && String(r.phone||'').replace(/\D/g,'').includes(qd));
  const list=all.filter(hit);
  $('#listCount').textContent = `${all.length}건${q?` · 찾은 ${list.length}건`:''}`;
  $('#recentList').innerHTML = list.slice(0,60).map(rowHTML).join('') || `<li class="empty" style="cursor:default">${q?'찾은 통화가 없습니다.':'아직 저장한 개인고객 통화가 없습니다.'}</li>`;
}
document.addEventListener('click', e=>{
  const d=e.target.closest('[data-tfin]'); if(d){ e.stopPropagation(); const [rid,tid]=d.dataset.tfin.split('|'), r=shown().find(x=>x.id===rid); if(!r) return;
    const f=fromItem(r), t=f.tasks.find(x=>x.id===tid); if(!t) return; t.done=true; t.doneAt=new Date().toISOString(); t.doneBy=user.name||'';
    const item=toItem(f, r); put(item);
    if(cur && cur.id===rid){ const keepDirty=isDirty(); cur=item; const ft=form.tasks.find(x=>x.id===tid); if(ft){ ft.done=true; ft.doneAt=t.doneAt; ft.doneBy=t.doneBy; } if(!keepDirty) saved=JSON.stringify(form); paintForm(); }
    toast('과업을 완료로 표시했습니다.'); return; }
  const li=e.target.closest('.list li[data-id]'); if(li) openItem(li.dataset.id);
});


// 문의 매뉴얼 (노션): 헤더 링크로 새 창에 엶
// (헤더의 「전화문의 응대 매뉴얼」 노션 링크 버튼은 2026-11-24에 없앰)
// ===================== 통화 기록 전체 (모든 직원이 받은 개인고객 통화) =====================
// 삭제된 통화 (Apps Script 'deleted', 보기 전용): 같은 창에서 「삭제된 통화」 ↔ 「← 통화 기록 전체」
const ALL_HEAD = '<tr><th class="cust">고객</th><th>문의 내용</th><th>저장</th><th class="owner">응대 담당</th><th>인원</th><th>일시</th><th>남은 과업</th><th></th></tr>';
const TRASH_HEAD = '<tr><th>삭제 일시</th><th>삭제한 사람</th><th>사유</th><th>고객</th><th>연락처</th><th>일시</th><th>문의 내용</th><th class="owner">받은 사람</th></tr>';
let allTrash=false, trashItems=null, trashErr='', allPast=false;   // 통화 기록 전체: 두 열(왼쪽 내가 받은 통화 · 오른쪽 다른 사람이 받은 통화, 2026-11-27) · 기본 = 오늘 통화 · 「지난 통화 보기」
function renderTrash(q, qd){
  if(trashItems==null){ $('#allCount').textContent=''; $('#allBody').innerHTML = trashErr ? `<tr><td colspan="8" class="empty">${esc(trashErr)}</td></tr>` : SY.skel('table', 6, {cols:8, label:'삭제된 통화를 불러오는 중'}); return; }   // 받는 동안 스켈레톤 (2026-11-27)
  const info = r => { let h={}; try{ h=JSON.parse(r.history||'{}')||{}; }catch(_){} const e=[...(Array.isArray(h.h)?h.h:[])].reverse().find(x=>/^\[삭제\]/.test(x.what||'')); return { by:e?e.by:'', t:e?(e.t||''):'', why:e?String(e.what).replace(/^\[삭제\]\s*/,''):'(사유 기록 없음)' }; };
  const all=trashItems.filter(r=>r.callType===CALL_TYPE).map(r=>({r, ...info(r)})).sort((a,b)=>String(b.r.deleted).localeCompare(String(a.r.deleted)));
  const list=all.filter(o=>!q || [o.r.contact, o.r.note, o.r.takenBy, o.why, o.by].join(' ').replace(/\s/g,'').toLowerCase().includes(q) || (qd.length>=3 && String(o.r.phone||'').replace(/\D/g,'').includes(qd)));
  $('#allCount').textContent = `${all.length}건${q?` · 찾은 ${list.length}건`:''}`;
  $('#allBody').innerHTML = list.map(o=>{ const d=String(o.r.date||'').slice(0,10);
    return `<tr class="trash"><td>${esc(dtLabel(o.r.deleted))}</td><td>${esc(SY.realName(o.by, o.t||o.r.deleted))}</td><td class="note">${esc(o.why)}</td><td><b>${esc(o.r.contact||'(이름 없음)')}</b></td><td>${esc(o.r.phone||'')}</td><td>${d?esc(dLabel(d)):''}</td><td class="note">${esc(String(o.r.note||'').split(/\n/)[0].slice(0,80))}</td><td class="owner">${esc(SY.realName(o.r.takenBy||o.r.owner, o.r))}</td></tr>`; }).join('')
    || `<tr><td colspan="8" class="empty">${q?'찾은 통화가 없습니다.':'삭제된 개인고객 통화가 없습니다.'}</td></tr>`;
}
async function setAllTrash(on){
  allTrash=on; $('#allName').textContent = on ? '삭제된 개인고객 통화' : '고객 응대 목록'; $('#allTrash').textContent = on ? '← 고객 응대 목록' : '삭제된 통화';
  $('#allHead').innerHTML = on ? TRASH_HEAD : ALL_HEAD; $('#allSearch').value=''; $('#allPast').hidden=on; $('#allTrash').style.marginLeft = on ? 'auto' : ''; $('#allCols').hidden=on; $('#allTw').hidden=!on; renderAll();
  if(on){ trashItems=null; trashErr=''; renderAll();
    try{ const j=await SY.call({action:'deleted'}); trashItems=j.items||[]; }
    catch(e){ trashErr = '불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.'; }
    if(allTrash) renderAll(); }
}
$('#allTrash').onclick=()=>setAllTrash(!allTrash);
function renderAll(){
  const q=$('#allSearch').value.trim().replace(/\s/g,'').toLowerCase(), qd=q.replace(/\D/g,'');
  if(allTrash) return renderTrash(q, qd);
  // 두 열 (2026-11-27): 왼쪽 = 내가 받은 통화 · 오른쪽 = 다른 사람이 받은 통화. 기본 = 지난주부터 통화(2026-12-04) · 「지난 통화 보기」 = 그 전 · 검색하면 모든 날짜에서 (두 열 모두에 걸림)
  // 「내가 받은」 = 받은 사람 칸에 보이는 이름(takenBy, 없으면 owner)이 로그인한 이름과 같은 것 — owner 는 마지막에 저장한 사람으로 바뀌므로 takenBy 가 먼저
  const me=String(user.name||'').trim(), today=ymd(new Date()), mineOf = r => !!me && SY.realName(String(r.takenBy||r.owner||'').trim(), r)===me,   /* 옛 기록의 관리자 계정 이름은 그때 쓴 사람 (2026-12-16) */ dayOf = r => { const x=new Date(r.callStart||r.saved||''); return isNaN(x) ? '' : ymd(x); };
  const all=shown().sort((a,b)=>String(b.saved).localeCompare(String(a.saved)));
  const hit = r => !q || [r.contact, r.note, r.takenBy, r.history].join(' ').replace(/\s/g,'').toLowerCase().includes(q) || (qd.length>=3 && String(r.phone||'').replace(/\D/g,'').includes(qd));
  // 기본 = 지난주 월요일부터 오늘까지 · 「지난 통화 보기」 = 그 전 통화 (2026-12-04 · 예전 기본은 오늘만 · 지난 통화는 모든 날짜)
  const since = (d => { d.setDate(d.getDate()-(d.getDay()+6)%7-7); return ymd(d); })(new Date());   // 지난주 월요일
  const list = q ? all.filter(hit) : all.filter(r => allPast ? dayOf(r)<since : dayOf(r)>=since), mine=list.filter(mineOf), others=list.filter(r=>!mineOf(r));
  $('#allPast').textContent = allPast ? '최근 통화 보기' : '지난 통화 보기'; $('#allPast').setAttribute('aria-pressed', allPast); $('#allPast').classList.toggle('on', allPast);
  $('#allCount').textContent = q ? `전체 ${all.length}건 · 찾은 ${list.length}건` : `${list.length}건 (전체 ${all.length}건)`;
  const row = r => { const left=tasksOfItem(r).filter(t=>!t.done).length, d=String(r.date||'').slice(0,10);
    const nm=String(r.contact||'').trim(), ph=String(r.phone||'').trim();
    const cust = `${(c=>c?`<span class="tag">${esc(c)}</span>`:'')(fromItem(r).cat)}<b${nm?'':' class="ph-only"'}>${esc(nm||ph||'(이름 없음)')}</b>${nm&&ph?`<span class="ph">${esc(ph)}</span>`:''}`;   // 고객 = 이름 + 연락처 (이름이 없으면 연락처만 · 2026-12-04)
    // 열 순서 (2026-12-04 운영팀): 고객(이름 + 연락처) · 문의 내용 · 저장 · 응대 담당(2026-12-28 「관여한 사람」에서) · 인원 · 일시 · 남은 과업 · 삭제 — 따로 있던 연락처 열은 고객 열 안으로
    return `<tr data-id="${esc(r.id)}"><td class="cust">${cust}</td><td class="note">${esc(String(r.note||'').split(/\n/)[0].slice(0,80))}</td><td>${esc(dtLabel(r.saved))}</td><td class="owner">${ownHtml(r)}</td><td>${esc(r.people||'')}</td><td>${d?esc(dLabel(d)):''}</td><td>${left?`<span class="tag cb">${left}개</span>`:''}</td><td class="acts"><button type="button" class="btn pdel" data-pdel="${esc(r.id)}" title="이 개인 고객 응대 기록 삭제 (사유 필수)">삭제</button></td></tr>`; };   // 관여한 사람은 고객 바로 옆 (2026-11-30 · 좁은 두 열에서도 보이게)
  const none = who => `<tr><td colspan="8" class="empty">${q?'찾은 통화가 없습니다.':allPast?`그 전에 ${who} 통화가 없습니다.`:`지난주부터 ${who} 통화가 없습니다. 「지난 통화 보기」로 더 볼 수 있습니다.`}</td></tr>`;
  $('#allMineN').textContent=mine.length; $('#allOtherN').textContent=others.length;
  $('#allMine').innerHTML = mine.map(row).join('') || none('내가 받은');
  $('#allOther').innerHTML = others.map(row).join('') || none('다른 사람이 받은');
  if(!all.length && !q && pWaiting()){ $('#allMine').innerHTML=SY.skel('table', 5, {cols:8, label:'개인 고객 응대 기록을 불러오는 중'}); $('#allOther').innerHTML=SY.skel('table', 5, {cols:8, label:' '}); }   // 사본이 없고 처음 받는 중 (2026-11-27)
}
// 통화 기록 삭제: 사유를 꼭 적어야 함. 사유는 그 기록의 수정 기록에 남긴 뒤 삭제 (시트에서는 줄을 지우지 않고 '삭제' 칸에 일시)
let pdelId=null;
function openPdel(id){ const r=shown().find(x=>x.id===id); if(!r) return; pdelId=id;
  $('#pdelWho').textContent=[r.contact||'(이름 없음)', r.phone, r.saved&&dtLabel(r.saved)].filter(Boolean).join(' · ');
  $('#pdelReason').innerHTML = '<option value="">사유를 고르세요</option>' + PDEL_REASONS.map(x=>`<option>${esc(x)}</option>`).join('');
  $('#pdelWhy').value=''; $('#pdelModal').hidden=false; setTimeout(()=>$('#pdelReason').focus(),0); }
const PDEL_REASONS = ['같은 통화를 두 번 저장 (중복)','잘못 입력 · 테스트','다른 고객 기록에 잘못 저장','단체 예약으로 옮김 (단체고객 화면에 입력)','고객이 기록 삭제를 요청','담당자 변경','기타 (직접 입력)'];   // 단체 화면 삭제처럼 골라서
const closePdel = () => { $('#pdelModal').hidden=true; pdelId=null; };
$('#pdelCancel').onclick=closePdel;
$('#pdelModal').addEventListener('mousedown', e=>{ if(e.target.id==='pdelModal') closePdel(); });
$('#pdelWhy').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#pdelOk').click(); } });
$('#pdelOk').onclick=()=>{
  const reason=$('#pdelReason').value, note=$('#pdelWhy').value.trim();
  if(!reason){ toast('삭제 사유를 골라 주세요.'); $('#pdelReason').focus(); return; }
  if(/^기타/.test(reason) && !note){ toast('기타 사유를 적어 주세요.'); $('#pdelWhy').focus(); return; }
  const why = /^기타/.test(reason) ? note : reason + (note ? ` · ${note}` : '');
  const r=shown().find(x=>x.id===pdelId); if(!r){ closePdel(); return; }
  let h={}; try{ h=JSON.parse(r.history||'{}')||{}; }catch(_){} const now=new Date().toISOString();
  h.h=[...(Array.isArray(h.h)?h.h:[]), {t:now, by:user.name||'', what:`[삭제] ${why}`}];
  put({...r, history:JSON.stringify(h), saved:now});   // 사유를 먼저 남기고
  pending.push({action:'del', id:r.id}); writeJSON(PEND_LS,pending); items=items.filter(x=>x.id!==r.id);   // 그다음 삭제
  writeJSON(CACHE_LS, items.slice(-500)); SY.live.post({t:'del', id:r.id}); paintMyCount();   // 2026-12-05: 이 브라우저 사본에서도 빼고 다른 창(첫 화면 · 나의 할일 · 과업 계산 창)에 바로 알림 — 예전엔 사본 · 「방금 저장」 알림에 남아 나의 할일에 과업이 계속 떴음
  if(cur && cur.id===r.id){ cur=null; form=blankForm(); saved=JSON.stringify(form); paintForm(true); }
  closePdel(); renderLists(); if(!$('#allModal').hidden) renderAll(); flush(); toast(`삭제했습니다 · ${why}`);
};
const openAll = () => { $('#allModal').hidden=false; $('#allSearch').value=''; if(allTrash) setAllTrash(false); renderAll(); $('#allSearch').focus(); flush(); };
$('#allCallsBtn').onclick=openAll;
$('#allClose').onclick=()=>{ $('#allModal').hidden=true; };
SY_TABWIN.bind($('#allModal > section'), {full:true});   // 「지난 통화 보기」 · 「삭제된 통화」 · 찾기로 줄 수가 바뀌어도 창 윗변 그대로 (2026-12-26 QA · 헌법 스물여덟 6 · 단체예약 목록과 같게)
$('#allModal').addEventListener('mousedown', e=>{ if(e.target.id==='allModal') $('#allModal').hidden=true; });
$('#allSearch').addEventListener('input', renderAll);
$('#allPast').onclick=()=>{ allPast=!allPast; renderAll(); };
$('#allCols').addEventListener('click', e=>{ const del=e.target.closest('[data-pdel]'); if(del){ openPdel(del.dataset.pdel); return; } const tr=e.target.closest('tr[data-id]'); if(!tr) return; $('#allModal').hidden=true; openItem(tr.dataset.id); });

// 관리자 접속 기록을 새로 받으면(SY_ADMLOG.feed) 옛 기록의 관리자 계정 이름이 그때 쓴 사람으로 바뀌어 보이게 다시 그림 (2026-12-16)
document.addEventListener('sy-admlog', ()=>{ try{ renderLists(); if(!$('#allModal').hidden) renderAll(); if(typeof paintTasks==='function') paintTasks(); }catch(_){} });
