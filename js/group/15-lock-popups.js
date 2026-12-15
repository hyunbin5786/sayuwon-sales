// ▣ js/group/15-lock-popups.js — 남이 담당인 예약(잠금 · 예약 메모만 고침) · 두 PC 동시 수정 막기(고치는 중) · 마감 알림 · 미정 기한 알림 · 보던 화면 기억
// ===================== 남이 담당인 예약: 잠금 + 담당자에게 메모 =====================
// 영업 담당이 다른 사람인 예약을 열면 아무것도 고칠 수 없음(저장 · 과업 · 수정 · 삭제 모두). 바꿀 내용은 위쪽 메모로 → 담당자 화면에 '메모를 확인하세요' 팝업
const mergeMemos = (a, b) => { const m=new Map(); [...(b||[]), ...(a||[])].forEach(x=>{ if(!x||!x.id) return; const o=m.get(x.id); m.set(x.id, o ? {...x, ...o, seen: !!(o.seen||x.seen), seenAt:o.seenAt||x.seenAt||''} : x); }); return [...m.values()].sort((x,y)=>String(x.t).localeCompare(String(y.t))); };
//  관리자(멤버관리 직책 「관리자」 · SY_TEAM.admin · 2026-12-08)는 남이 담당인 예약도 담당처럼 고침 — 영업 담당은 그대로 두고 수정 기록에는 관리자 이름 · 「고치는 중」(editLockBy)은 관리자도 지킴
//   남이 담당이라 막히는가는 이 함수 하나로: otherOwner(r) = 막히면 그 담당 이름 · 아니면 ''
function otherOwner(r){ const o=ownerOf(r||{}), me=savedOwner(); return o && me && o!==me && !SY_TEAM.admin() ? o : ''; }
document.addEventListener('sy-teams', ()=>{ if(!editingId) return; const r=(cache||[]).find(x=>x.id===editingId); if(!r) return; const o=otherOwner(r); if(o===lockOwner) return;   // 내가 관리자인지 늦게 알게 됐을 때(처음 로그인한 브라우저) 열어 둔 예약의 잠금을 맞춤
  lockOwner=o; paintLock(); if(typeof renderTasks==='function') renderTasks(); });
function notMineMsg(r){ const o=otherOwner(r); if(o){ toast(`${o}님 담당 예약이라 고치거나 지울 수 없습니다. 예약을 열어 메모로 남겨 주세요.`); return true; } return false; }
const memoLi = (m, own) => `<li class="${own && !m.seen ? 'new' : ''}"><small>${esc(fmt(m.t))} · <b>${esc(m.by||'')}</b>${own ? (m.seen ? ' · 확인함' : ' · <b style="color:var(--red)">새 메모</b>') : ''}</small><br>${esc(String(m.text||'').replace(/^(?:통화|예약) 메모를 남겼습니다 —\n/,'')).replace(/\n/g,'<br>')}</li>`;   // 「예약 메모를 남겼습니다 —」 멘트는 뺌 (2026-11-27 운영팀 · 새로 남기는 메모에는 안 붙이고, 앞서 저장된 것은 보일 때만 뗌)
// ===================== 영업 담당이 멤버관리에서 없어진 예약: 여는 사람에게 담당을 물음 (2026-12-11 저녁 운영팀) =====================
//  「담당 없음이 되면 처음으로 거기에 접속한 사람에게 지금 담당이 없는데 너로 해도 되는지 · 자신으로 하기 vs 남 지정하기」
//  goneOwner(r) = 영업 담당이 지금 멤버 목록에 없으면 그 이름 (멤버 목록을 못 받았으면 '') · 정하기 전까지는 예전처럼 「남이 담당인 예약」으로 잠겨 있음(× 로 닫으면 그대로 · 다음에 여는 사람에게 다시 물음)
//  정하면 owner 만 바꿔 저장(store.patch · 수정 기록 「[담당 지정] …」) → 다시 열어 잠금이 풀림 · 나의 할일만 · 과업 알림 창 · 예약 현황 공유에서는 묻지 않음
function goneOwner(r){ const o=ownerOf(r||{}); return o && MEMBER_NAMES.length && SY.gone([o], MEMBER_NAMES) ? o : ''; }
let ownAskId='';
// 전 영업 담당의 연락처: 지금 멤버면 멤버 목록에서 · 빠진 멤버면 서버 memberWas (예전 서버면 빈 값 → 이름만)
async function exOwnerPhone(name){ if(!name) return ''; if(MEMBER_PHONE[name]) return MEMBER_PHONE[name];
  try{ const j=await SY.callRaw({action:'memberWas', name}); return j && j.ok ? String(j.phone||'') : ''; }catch(_){ return ''; } }
// 영업 담당이 바뀔 때 그 예약의 열린 과업 메모에 「전 영업 담당 이름 (연락처)」를 남김 — 리마인드 과업(remind)이 있으면 거기에 · 날짜만 있고 과업이 아직 없으면 만들어서 (ownAskSet · 목록 상태 수정 fixOk 가 store.patch 의 build 안에서 부름)
function exOwnerNote(ph, r, was, phone, now){ if(!was) return; const ex=`전 영업 담당 ${was}${phone ? ' ('+phone+')' : ''}`, rd=remindDate(r); let t=(ph.tasks||[]).find(x=>x.id==='remind');
  if(!t && rd){ t={id:'remind', title:AUTO_TASKS.remind, done:false, at:now, due:rd, memo:'', memoAuto:1}; (ph.tasks=ph.tasks||[]).push(t); }
  if(!t || t.removed) return; const old=String(t.memo||'').split(' · ').filter(p=>p && !p.startsWith(`전 영업 담당 ${was}`));   // 이름만 적혀 있던 것은 연락처가 붙은 것으로 바꿈
  t.memo=[...old, ex].join(' · '); t.memoAuto=1; }
async function ownAsk(id){ if(MY_ONLY || ALERT_WIN || BOOK_ONLY || !savedOwner()) return; await loadMemberNames();
  const r=(cache||[]).find(x=>x.id===id), was=goneOwner(r); if(!r || editingId!==id || !was) return; const me=savedOwner();
  let m=document.getElementById('ownAsk');
  if(!m){ m=document.createElement('div'); m.id='ownAsk'; m.className='modal'; m.hidden=true;   // 고르기 칸이 처음부터 보임 (2026-12-11 밤 운영팀 「둘이 하는 내용이 같으니 고르기 칸이 있는 창만」)
    m.innerHTML='<section class="panel ask-box" role="dialog" aria-modal="true" aria-labelledby="ownAskT" tabindex="-1"><h2 id="ownAskT">담당이 없는 예약입니다</h2><button type="button" class="win-x" id="ownAskX" title="닫기" aria-label="닫기">×</button><p class="ask-msg" id="ownAskMsg"></p><div class="own-ask-pick"><select class="sy-sel" id="ownAskSel" aria-label="영업 담당"></select></div><div class="ask-btns"><button type="button" class="btn" id="ownAskOther">이 사람으로 지정</button><button type="button" class="btn primary" id="ownAskMe">내가 담당</button></div></section>';
    document.body.appendChild(m); m.querySelector('#ownAskX').onclick=()=>{ m.hidden=true; };
    document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !m.hidden){ e.preventDefault(); m.hidden=true; } });
    m.querySelector('#ownAskMe').onclick=()=>ownAskSet(savedOwner());
    m.querySelector('#ownAskOther').onclick=()=>{ const sel=m.querySelector('#ownAskSel'); if(!sel.value){ toast('영업 담당을 골라 주세요.'); sel.focus(); return; } ownAskSet(sel.value); }; }
  ownAskId=id; m.querySelector('#ownAskMsg').innerHTML=`전 담당 <b>${esc(was)}</b>님은 멤버관리에 없습니다. 이 예약의 영업 담당을 <b>${esc(me)}</b>님으로 할까요?`;
  { const T=SY.teamPick(MEMBER_NAMES.filter(n=>n!==me), '', 'group.html');   // 단체고객 응대 메뉴를 볼 수 있는 팀의 멤버만 (2026-12-15)
  m.querySelector('#ownAskSel').innerHTML='<option value="">담당 고르기</option>'+T.names.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('')+T.more; }
  m.hidden=false; m.querySelector('.ask-box').focus(); }
async function ownAskSet(who){ const id=ownAskId, m=document.getElementById('ownAsk'), r=(cache||[]).find(x=>x.id===id); if(!r || !who) return; const was=ownerOf(r), now=new Date().toISOString();
  m.querySelectorAll('button').forEach(b=>b.disabled=true);
  try{ const phone=await exOwnerPhone(was);
    const build = r => { const ph=parseHist(r); ph.h.push({t:now, by:savedOwner()||'', what:`[담당 지정] 영업 담당 ${was}(멤버관리에 없음) → ${who}`}); exOwnerNote(ph, r, was, phone, now);
      return {...r, owner:who, history:JSON.stringify({h:ph.h, tasks:ph.tasks, erp:ph.erp, memos:ph.memos, notes:ph.notes}), saved:now}; };
    const item=await store.patch(id, build); m.hidden=true; if(editingId===id) openRecord((cache||[]).find(x=>x.id===id)||item); toast('영업 담당을 정했습니다.'); }
  catch(e){ toast('저장하지 못했습니다: '+(e && (e.code||e.message)||'')); }
  finally{ m.querySelectorAll('button').forEach(b=>b.disabled=false); } }
// ===================== 관리자 계정은 담당이 되지 않음: 관리자가 만든(담당이 빈) 예약을 떠날 때 영업 담당을 물음 (2026-12-15 운영팀) =====================
//  「admin 이 생성한 예약을 끌 때 단체예약 담당자를 지정해 주세요 라는 팝업」 — guardLeave(새 통화 · 다른 예약 · 다른 화면)가 먼저 부름
//  고르고 「지정」 = rec.owner 를 그 사람으로 저장한 뒤 이어서 떠남 · × / Esc = 지정하지 않고 그대로 떠남(다음에 떠날 때 다시 물음)
var ownPickSkip=false, ownPickMine=false;   // 이 예약에서 한 번 물었으면(지정 · ×) 떠나는 동안 다시 묻지 않음 — 새 예약을 열면(resetState) 다시 · ownPickMine = 이번에 열어 둔 동안 이 사람이 저장한 예약(관리자가 만들거나 고친 것만 묻고 · 보기만 한 담당 없는 예약은 묻지 않음)
const needOwnerPick = () => !ownPickSkip && !MY_ONLY && !ALERT_WIN && !BOOK_ONLY && !lockOwner && !editLockBy && SY_TEAM.admin() && !String(rec.owner||'').trim() && canSave() && (ownPickMine || isDirty());
//  first = 관리자가 새 예약을 시작할 때 맨 먼저 (2026-12-15 운영팀 「admin 이 예약을 넣게 되면 가장 먼저 팝업에 영업 담당자를 선택해 주세요」) — 고르면 영업 담당만 넣고(저장은 예약 칸이 찬 뒤 평소처럼) · × 면 빈 채로(떠날 때 다시 물음)
//  후보 = 단체고객 응대 메뉴를 볼 수 있는 팀의 멤버(SY.teamPick 의 'group.html' · 메뉴설정에 팀이 안 정해졌으면 내 팀 + 다른 팀 보기) · 관리자는 후보에 없음
function askOwnerPick(next, opt){
  const first=!!(opt && opt.first);
  let m=document.getElementById('ownPick');
  if(!m){ m=document.createElement('div'); m.id='ownPick'; m.className='modal'; m.hidden=true;
    m.innerHTML='<section class="panel ask-box" role="dialog" aria-modal="true" aria-labelledby="ownPickT" tabindex="-1"><h2 id="ownPickT"></h2><button type="button" class="win-x" id="ownPickX" title="닫기" aria-label="닫기">×</button><div class="own-ask-pick"><select class="sy-sel" id="ownPickSel" aria-label="영업 담당"></select></div><div class="ask-btns win-top"><button type="button" class="btn primary" id="ownPickOk"></button></div></section>';
    document.body.appendChild(m);
    const go = () => { m.hidden=true; if(!m._first) ownPickSkip=true; const f=m._next; m._next=null; f && f(); };
    m.querySelector('#ownPickX').onclick=go;
    document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !m.hidden){ e.preventDefault(); go(); } });
    m.querySelector('#ownPickOk').onclick=async()=>{ const sel=m.querySelector('#ownPickSel'); if(!sel.value){ toast('영업 담당을 골라 주세요.'); sel.focus(); return; }
      rec.owner=sel.value; touched.add('owner'); staffDefaults();
      if(m._first){ renderForm(); renderSide(); paintDirty(); go(); return; }
      m.querySelector('#ownPickOk').disabled=true;
      try{ await save(true); } finally{ m.querySelector('#ownPickOk').disabled=false; }
      if(String(rec.owner||'').trim()) go(); }; }
  m._next=next; m._first=first;
  m.querySelector('#ownPickT').textContent = first ? '영업 담당자를 선택해 주세요' : '단체예약 담당자를 지정해 주세요';
  m.querySelector('#ownPickOk').textContent = first ? '선택' : '지정';
  const paint = () => { const T=SY.teamPick(MEMBER_NAMES, '', 'group.html'); m.querySelector('#ownPickSel').innerHTML='<option value="">담당 고르기</option>'+T.names.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('')+T.more; };
  paint(); m.hidden=false; m.querySelector('.ask-box').focus(); loadMemberNames().then(()=>{ if(!m.hidden && !m.querySelector('#ownPickSel').value) paint(); });
}
//  관리자가 새 예약을 시작하면(첫 화면 「새 통화로 시작」 · 전산내역 입력) 맨 먼저 영업 담당을 물음
function adminFirstPick(){ return new Promise(res=>{ if(MY_ONLY || ALERT_WIN || BOOK_ONLY || editingId || !SY_TEAM.admin() || String(rec.owner||'').trim()) return res(); askOwnerPick(res, {first:true}); }); }   // 창을 닫으면(선택 · ×) 끝남
document.addEventListener('sy-teams', ()=>{ if(editingId || !SY_TEAM.admin()) return; const me=savedOwner(); let ch=false;   // 관리자인지 늦게 알게 됐을 때: 새 예약에 들어간 내 이름(영업 담당 · 굿즈 담당)을 뺌
  if(me && rec.owner===me){ rec.owner=''; ch=true; } if(me && rec.stf_goods===me){ rec.stf_goods=''; ch=true; } if(ch){ renderForm(); renderSide(); } });
// ===================== 같은 예약을 두 PC(창)에서 동시에 고치지 않기 =====================
// 예약을 열면 서버에 '고치는 중'(lock)을 잡고 1분마다 연장. 이미 다른 창이 잡고 있으면 읽기 전용(editLockBy)으로 열고 30초마다 다시 확인
// → 풀리면 최신 기록을 받아 다시 열어 고칠 수 있게. 다른 예약을 열거나 새 통화 · 화면을 닫으면 풀어 줌. 서버가 예전 버전이면 아무것도 막지 않음
// ★ 2026-12-10 (서버 api 34): 이 화면끼리는 더 막지 않음 — 여는 것은 자유 · 겹침은 저장할 때 가림(js/group/18-merge.js).
//   「고치는 중」 표시는 계속 잡아 둠(EDIT_LOCK_SID = n2 로 시작 → 서버가 새 화면끼리는 막지 않고 넘겨줌): 직원 브라우저에 아직 남은 예전 화면이 이 표시를 보고 읽기 전용이 되어 통째로 덮어쓰지 않게.
//   읽기 전용(editLockBy · 이름표 · 안내 창 · 30초마다 다시 확인)은 ① 예전 화면이 먼저 잡고 있는 예약을 열었을 때 ② 서버가 아직 예전(api 33 아래)일 때만 남음 — 예전 화면이 모두 사라지면 이 묶음(acquireEdit 의 locked 갈래 · editLockBy · #lockTag · lockPopup 의 고치는 중 글)을 치워도 됨
var editLockBy='', editHeld='', editRetryT=null, editFree='';   // editFree = 막히지 않고 연 예약 (그 뒤에 예전 화면이 표시를 가져가도 고치던 것을 막지 않음)
const EDIT_SID = (()=>{ try{ let s=sessionStorage.getItem('sy_edit_sid'); if(!s){ s=Date.now().toString(36)+Math.random().toString(36).slice(2,8); sessionStorage.setItem('sy_edit_sid', s); } return s; }catch(_){ return Math.random().toString(36).slice(2); } })();   // 창마다 (새로고침해도 그대로)
const EDIT_LOCK_SID = 'n2'+EDIT_SID;   // 예약의 「고치는 중」 표시용 (메모 한 건 잠금은 EDIT_SID 그대로)
async function acquireEdit(id){
  if(!id || !getKey()) return;
  if(editLockBy && (noteEditId || lockSaving)){ clearTimeout(editRetryT); editRetryT=setTimeout(()=>acquireEdit(id), 5000); return; }   // 메모 하나를 고치는 중 · 메모 저장 중이면 그것이 끝난 뒤에 (다시 불러오며 고치던 글이 사라지지 않게 · 2026-12-09)
  try{
    const j=await SY.call({action:'lock', id, sid:EDIT_LOCK_SID, by:savedOwner()||''});
    if(editingId!==id) return;   // 그사이 다른 예약을 열었으면 무시
    if(j.locked && editFree===id) return;   // 고치던 중에 예전 화면이 표시를 가져감: 막지 않음 (내 저장은 겹침 확인을 거침 · 1분 뒤 다시 잡아 봄)
    if(!j.locked) editFree=id;
    if(j.locked){ const was=editLockBy; editLockBy=j.by||'다른 직원'; editHeld=''; if(!was){ paintLock(); lockPopup(true); }   /* 안내는 그 예약을 열 때 한 번만 가운데 창으로 (2026-12-10 · 30초마다 다시 확인할 때는 안 띄움) */ clearTimeout(editRetryT); editRetryT=setTimeout(()=>acquireEdit(id), 30000); return; }
    editHeld=id; clearTimeout(editRetryT);
    if(editLockBy){   // 풀림: 그사이 남긴 메모를 먼저 저장하고(아직 안 올린 것) 최신 내용으로 다시 엶 — 적는 자리의 글은 그대로 (2026-12-09)
      try{ clearTimeout(memoLockT); await saveLockedParts(); }catch(_){}
      if(editingId!==id) return;
      editLockBy=''; await pull(); const r=cache.find(x=>x.id===id);
      if(r){ editHeld=''; const typed=$('#memoBox').value, foc=document.activeElement===$('#memoBox'), dId=noteDraftId, dT=noteDraftT, nf=noteFiles.slice(); openRecord(r);
        if(typed.trim()){ notes=notes.filter(n=>n.id!==dId); noteDraftId=dId; noteDraftT=dT; if(dId) noteOwn.add(dId); noteFiles=nf; $('#memoBox').value=typed; renderNotes(true); if(foc) $('#memoBox').focus(); }
        toast('이제 이 예약을 고칠 수 있습니다. 최신 내용으로 다시 불러왔습니다.'); } else paintLock(); }
  }catch(e){ /* 예전 서버 (bad_action) · 연결 문제: 막지 않음 */ }
}
// ===================== 같은 메모 한 건을 두 사람이 동시에 고치지 않기 (2026-12-09) =====================
// 운영팀 「예약 메모는 다르게 — 한 사람이 작성한 메모에 대해서만 2명이 고치는 것 안 됨」: 예약의 「고치는 중」(editLockBy)은 예약 메모를 막지 않고, 메모는 한 건씩 따로 막음
//  「고치기」 · 「지우기」 · 「되살리기」를 누르면 그 메모에 「고치는 중」을 잡음 (서버 동작 lock 그대로 · locks 표 · id 만 「nl + 예약 id + 메모 id」) → 남이 잡고 있으면 알리고 열지 않음
//  잡은 뒤 최신 기록을 받아 그 메모의 지금 글로 열고, 고친 것을 서버에 올린 뒤에 풀어 줌(noteSaveFree) — 풀리자마자 다음 사람이 옛 글을 고치지 않게
//  새 메모를 남기는 것은 막을 것이 없음 (기록마다 id 가 달라 저장할 때 서로 합쳐짐 · noteMerge)
var noteHeld='';
const noteLockId = nid => { const s=('nl'+editingId+nid).toLowerCase(); return /^[a-z0-9]{4,40}$/.test(s) ? s : 'nl'+noteHash(String(editingId))+noteHash(String(nid)); };
async function noteLockTake(nid){   // 잡았으면 '' · 남이 고치는 중이면 그 사람 이름
  if(!editingId || !getKey()) return '';
  const lid=noteLockId(nid); if(noteHeld && noteHeld!==lid) noteLockFree();
  try{ const j=await SY.call({action:'lock', id:lid, sid:EDIT_SID, by:savedOwner()||''}); if(j.locked) return j.by||'다른 직원'; noteHeld=lid;
    try{ await pull(true); }catch(_){} noteSync(); return ''; }
  catch(e){ return ''; }   // 예전 서버 · 연결 문제: 막지 않음
}
function noteLockFree(beacon){ const id=noteHeld; noteHeld=''; if(!id || !getKey()) return; const body={action:'lock', release:true, id, sid:EDIT_SID}; if(beacon) SY.beacon(body); else SY.call(body).catch(()=>{}); }
async function noteSaveFree(){   // 고친 메모를 바로 저장하고(자동 저장을 기다리지 않음) 서버에 올라간 뒤 풀어 줌
  const id=editingId, lid=noteHeld; if(!lid) return;
  try{ clearTimeout(memoLockT); for(let i=0; i<100 && (saving || lockSaving); i++) await new Promise(ok=>setTimeout(ok, 50));
    if(lockOwner || editLockBy) await saveLockedParts(); else if(id && canSave()) await save({auto:true});
    for(let i=0; i<100 && pending.some(p=>p.action==='put' && p.item.id===id); i++) await new Promise(ok=>setTimeout(ok, 100)); }catch(_){}
  if(noteHeld===lid && !noteEditId) noteLockFree();
}
const noteBusyMsg = by => toast(`${by}님이 이 메모를 고치는 중입니다. 잠시 뒤에 다시 해 주세요.`, 3200);
setInterval(()=>{ if(noteHeld && noteEditId) SY.call({action:'lock', id:noteHeld, sid:EDIT_SID, by:savedOwner()||''}).catch(()=>{}); }, 60000);   // 오래 고치는 중이면 연장
window.addEventListener('pagehide', ()=>noteLockFree(true));
function releaseEdit(beacon){
  clearTimeout(editRetryT); const id=editHeld; editHeld=''; editLockBy=''; editFree='';
  if(!id || !getKey()) return;
  const body={action:'lock', release:true, id, sid:EDIT_LOCK_SID};
  if(beacon){ SY.beacon(body); return; }
  setTimeout(()=>{ if(editingId===id){ if(!editLockBy){ editHeld=id; editFree=id; } return; }   // 같은 예약을 바로 다시 열었으면 풀지 않음
    SY.call(body).catch(()=>{}); }, 0);
}
setInterval(()=>{ if(editHeld && editHeld===editingId) acquireEdit(editHeld); }, 60000);   // 고치는 중 표시 연장
window.addEventListener('pagehide', ()=>releaseEdit(true));
function paintLock(){
  document.body.classList.toggle('locked', !!(lockOwner || editLockBy));
  { const lp=document.getElementById('lockPop'); if(lp && !lockOwner && !editLockBy) lp.hidden=true; }   // 풀렸으면 안내 창도 닫음 (2026-12-10)
  { const h=$('#memoLockHint'), mb=$('#memoBox');   // 영업 담당이 아니면 예약 메모 위에 흐린 안내 · 빈 칸 안내 글 (2026-11-24)
    if(h){ h.hidden=!lockOwner; h.textContent = lockOwner ? `수정 사안이 있다면 예약 메모에 남겨 두세요. 저장하면 ${lockOwner}님께 「예약 메모 확인」 과업이 갑니다.` : ''; }
    if(mb) mb.placeholder = lockOwner ? '수정 사안이 있다면 예약 메모에 남겨 두세요.' : '메모 입력 (Enter 저장 · Shift+Enter 줄바꿈)';
    if(typeof renderNotes==='function') renderNotes(); }   // 고치기 · 지우기 버튼은 담당 · 「고치는 중」에 따라 달라짐
  const box=$('#ownerMemo'); if(!box) return;
  const me=savedOwner(), list=[...memos].reverse();
  { //  다른 PC(창)에서 이 예약을 고치는 중: 읽기 전용, 풀리면 최신 내용으로 다시 불러옴
    //  2026-12-10 운영팀 「1열에 뜨는데 그렇게 하지 말고 화면에 모달로」: 줄글 안내는 가운데 창(lockPopup(true) · 열 때 한 번)으로 옮기고, 작은 이름표만 (누르면 그 창을 다시 봄)
    //  같은 날 「예약 내용이랑 같은 행에 · 이를 위해 하나의 행을 할당하는게 싫어」: 이름표는 「예약 내용」 제목 바로 옆 (제목 줄 안) · 글자는 「○○님이 고치는 중」만
    const fh=document.querySelector('.form-col .form-head'), h2=fh && fh.querySelector('h2'); let tg=document.getElementById('lockTag');
    if(fh && h2){
      if(editLockBy){
        if(!tg){ tg=document.createElement('button'); tg.type='button'; tg.id='lockTag'; tg.className='lock-ok'; tg.innerHTML='<span class="lock-tag"></span>'; h2.after(tg); }
        tg.firstChild.textContent=`🔒 ${editLockBy}님이 고치는 중`; tg.title=`${editLockBy}님이 고치는 중 · 누르면 자세히`; tg.hidden=false;
      } else if(tg) tg.hidden=true;
      fh.classList.toggle('has-lock', !!editLockBy);
    }
  }
  if(editLockBy){ box.className='owner-memo lock-ok'; box.hidden=true; box.innerHTML=''; return; }
  if(lockOwner){   // 남이 담당인 예약 (2026-11-24): 위쪽 안내 · 「메모 남기기」 상자는 없앰 — 전할 말은 예약 메모에 적으면 영업 담당에게 「메모를 확인하세요」 알림 (고치려 하면 팝업으로 안내)
    box.hidden=true; box.innerHTML='';
  } else { box.hidden=true; box.innerHTML=''; }   // 내 예약: 위쪽 「다른 사람이 남긴 메모」 상자는 없앰 (2026-11-24) — 메모는 추후 과업 「예약 메모 확인」 안에 모두 나옴
}
async function saveMemos(id, fn){   // 공유 기록의 최신 예약에 메모를 바꿔 저장 (다른 칸은 건드리지 않음 · 그사이 다른 저장이 있었으면 그 위에 다시 — store.patch)
  let ms=null;
  const item=await store.patch(id, r=>{ const ph=parseHist(r); ph.memos=fn(ph.memos||[]); ms=ph.memos; return {...r, history:JSON.stringify({h:ph.h, tasks:ph.tasks, erp:ph.erp, memos:ph.memos, notes:ph.notes})}; });
  if(!item) return null;
  if(editingId===id) memos=ms;
  return item;
}
document.addEventListener('click', async e=>{
  if(e.target.id==='omSend'){ const ta=$('#omText'), text=ta.value.trim(); if(!text){ toast('메모를 적어 주세요.'); ta.focus(); return; }
    e.target.disabled=true;
    await saveMemos(editingId, ms=>[...ms, {id:'m'+Date.now().toString(36), t:new Date().toISOString(), by:savedOwner()||'', text, seen:false}]);
    paintLock(); toast(`메모를 남겼습니다. ${lockOwner}님께 알림이 갑니다.`); return; }
  if(e.target.id==='omSeen'){ const me=savedOwner(), now=new Date().toISOString(); await saveMemos(editingId, ms=>ms.map(m=>m.by!==me && !m.seen ? {...m, seen:true, seenAt:now} : m)); paintLock(); paintMemoCount(); }
});
// 잠긴 예약 (2026-11-24 바꿈): 예약 내용 · 예약 현황 · 수정 기록 · 추후 과업은 모두 읽을 수 있음 (흐리게 하지 않음 · 펼치기 · 스크롤 · 복사 됨)
//  고치는 칸 · 버튼(입력 · 고르기 · 체크 · 버튼)을 누르면 막고 「영업 담당자가 아니어서 편집할 수 없습니다」 팝업
//  남이 담당인 예약(lockOwner)에서도 고칠 수 있는 것: ① 예약 메모 (고치면 영업 담당에게 「메모를 확인하세요」 알림) ② 내가 담당자인 추후 과업(단체 준비 등 t.who === 나)
//  다른 PC(창)에서 고치는 중(editLockBy)이면 과업도 막음 (같은 예약을 두 곳에서 고치지 않게) · 예약 메모는 막지 않음 (2026-12-09 — 메모는 한 건씩 따로 · 위 noteLockTake)
const LOCK_EDIT_SEL = 'input, select, textarea, button, label, [contenteditable="true"], [data-idel], [data-tmv], .sy-drag';
const myLockTask = el => { const li=el.closest && el.closest('#taskList .task'); if(!li) return false; const t=tasks.find(x=>x.id===li.dataset.id); return !!(t && SY.whoList(t).includes(savedOwner())); };
const lockAllowed = el => !!el.closest('.lock-ok, [data-mbdb], [data-book], #copyTextBtn, #copyReadBtn, #noteRegenBtn, #noteModal, summary, [data-texp], [data-tcopy], #lockPop, #memoSave')
  || el.closest('#memoBox, #noteList, .memo-att') || (!editLockBy && myLockTask(el));   // #noteList = 예약 메모 기록 (내가 적은 기록에만 고치기 · 지우기 버튼이 있음 · 2026-11-27)
const lockBlocked = t => !!(lockOwner || editLockBy) && t && t.closest && !!t.closest('.layout') && !!t.closest(LOCK_EDIT_SEL) && !lockAllowed(t);
let lockNudgeT=0;
document.addEventListener('click', e=>{ if(e.target.closest && e.target.closest('#lockTag')) lockPopup(true); });
function lockPopup(first){ if(!first && Date.now()-lockNudgeT<800) return; lockNudgeT=Date.now();   // first = 다른 곳에서 고치는 중인 예약을 열었을 때의 안내 (제목이 다름 · 2026-12-10)
  let m=document.getElementById('lockPop');
  if(!m){ m=document.createElement('div'); m.id='lockPop'; m.className='modal'; m.hidden=true;
    m.innerHTML='<section class="panel ask-box" role="dialog" aria-modal="true" aria-labelledby="lockPopT"><h2 id="lockPopT">🔒 편집할 수 없습니다</h2><p class="ask-msg" id="lockPopMsg"></p><div class="ask-btns"><button type="button" class="btn primary" id="lockPopOk">확인</button></div></section>';
    document.body.appendChild(m); m.addEventListener('mousedown', e=>{ if(e.target===m) m.hidden=true; }); m.querySelector('#lockPopOk').onclick=()=>{ m.hidden=true; }; }
  m.querySelector('#lockPopT').textContent = first && editLockBy ? `🔒 ${editLockBy}님이 다른 PC(창)에서 이 예약을 고치는 중입니다` : '🔒 편집할 수 없습니다';
  m.querySelector('#lockPopMsg').innerHTML = first && editLockBy
    ? '같은 예약을 두 곳에서 고치지 않도록 지금은 볼 수만 있습니다. <b>예약 메모</b>는 남기거나 고칠 수 있습니다. 그쪽에서 다른 예약을 열거나 화면을 닫으면 30초 안에 자동으로 최신 내용을 불러와 고칠 수 있게 됩니다.'
    : editLockBy
    ? `<b>${esc(editLockBy)}</b>님이 다른 PC(창)에서 이 예약을 고치는 중이라 지금은 볼 수만 있습니다. <b>예약 메모</b>는 남기거나 고칠 수 있습니다. 그쪽에서 닫으면 30초 안에 고칠 수 있게 됩니다.`
    : `<b>영업 담당자가 아니어서 편집할 수 없습니다.</b><br>이 예약은 <b>${esc(lockOwner)}</b>님 담당입니다. 예약 내용 · 예약 현황 · 수정 기록은 볼 수 있습니다.<br><b>예약 메모</b>는 고칠 수 있고(고치면 ${esc(lockOwner)}님께 「예약 메모 확인」 추후 과업), <b>내가 담당자인 추후 과업</b>은 체크할 수 있습니다.`;
  m.hidden=false; setTimeout(()=>m.querySelector('#lockPopOk').focus(), 0); }
document.addEventListener('pointerdown', e=>{ if(e.target.closest && e.target.closest('.sy-drag') && lockBlocked(e.target)) e.stopImmediatePropagation(); }, true);   // 잠긴 예약에서는 과업 줄을 끌지 못함 (2026-12-05 · 끌기가 공통 모듈 SY.sortable = pointer 로 바뀜 — 뒤따르는 mousedown 이 아래에서 막히며 팝업)
['mousedown','click','dblclick','beforeinput','paste','drop','dragstart','change','input','focusin'].forEach(ev=>document.addEventListener(ev, e=>{
  if(!lockBlocked(e.target)) return; e.preventDefault(); e.stopImmediatePropagation();
  if(ev==='mousedown' || ev==='focusin'){ if(ev==='focusin' && e.target.blur) e.target.blur(); lockPopup(); }
}, true));
document.addEventListener('keydown', e=>{ if(!lockBlocked(e.target)) return; if(['Tab','Escape','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key) || ((e.ctrlKey||e.metaKey) && /^[ca]$/i.test(e.key))) return; e.preventDefault(); e.stopImmediatePropagation(); lockPopup(); }, true);
// 남이 담당인 예약에서 고친 것 저장 (2026-11-24): 예약 전체가 아니라 예약 메모 · 내가 담당자인 과업만 최신 기록 위에 덮어씀 (save 가 lockOwner 일 때 부름)
let lockSaving=false;
async function saveLockedParts(){
  if(!(lockOwner || editLockBy) || lockSaving || !editingId) return;   // 2026-12-09: 다른 PC 에서 고치는 중(editLockBy)에도 예약 메모는 이 길로 저장 (과업은 그대로 막음 — mine 없음 · 내가 영업 담당이면 알림 과업 없음)
  const me=savedOwner(), id=editingId, r0=cache.find(x=>x.id===id); if(!r0 || !me) return;
  if(taskSync()) renderTasks();   // 다른 사람이 체크한 과업을 먼저 받음 (2026-12-01)
  const typed0=$('#memoBox').value, live=noteLive(), draft=noteDraft(), mine=editLockBy ? [] : tasks.filter(t=>SY.whoList(t).includes(me)), ph0=parseHist(r0);
  const noteChanged = noteJoin(noteMerge(notesOf(r0), live)).trim()!==noteJoin(notesOf(r0)).trim(), taskChanged = mine.some(t=>JSON.stringify(ph0.tasks.find(x=>x.id===t.id)||null)!==JSON.stringify(t));
  if(!noteChanged && !taskChanged) return true;
  lockSaving=true;
  try{ await pull(true); if(editingId===id) taskSync(); const r=cache.find(x=>x.id===id); if(!r) return; const ph=parseHist(r), now=new Date().toISOString();
    const before=notesOf(r), nl=noteMerge(before, live), note=noteJoin(nl);   // 예약 메모 기록: 방금 받은 최신 기록 위에 내 것만 더함 (2026-11-27)
    mine.forEach(t=>{ const i=ph.tasks.findIndex(x=>x.id===t.id); if(i>=0) ph.tasks[i]={...t}; else ph.tasks.push({...t}); });
    if(noteChanged && lockOwner){   // 영업 담당에게 알림: 손댄 기록마다 알림 한 줄 (2026-12-10 · 아래)
      //  2026-12-04 운영팀 「고쳤으면 고친 것만 넣어주면 돼 · 지금은 전체 메모가 다 공유가 되네」: 메모 전체가 아니라 이번에 손댄 기록만 — 새로 적음 = 그 글 · 고침 = 「[고침] 고친 뒤 글」 · 지움 = 「[지움] 지운 글」 · 되살림 = 「[되살림] 글」
      //  기록마다(parts · 기록 id) 한 줄이라, 적는 중 자동 저장이 여러 번 돌아도 같은 기록의 줄은 새 글로 바뀌기만 함
      const bm=new Map(before.map(n=>[n.id,n])), parts={};
      nl.filter(n=>noteOwn.has(n.id)).forEach(n=>{ const b=bm.get(n.id), tx=String(n.text||'').trim();
        if(n.del){ if(b && !b.del) parts[n.id]=`[지움] ${String(b.text||'').trim()}`; }
        else if(!b || n.id===noteDraftId) parts[n.id]=tx;   // 적는 자리의 글(아직 「저장」 전 · 자동 저장으로 이미 올라갔어도 새로 적는 글)
        else if(b.del) parts[n.id]=`[되살림] ${tx}`;
        else if(String(b.text||'').trim()!==tx) parts[n.id]=`[고침] ${tx}`; });
      //  2026-12-10 운영팀 「새 메모면 새 메모만 · 수정하였으면 수정된 것만 — 과거에 수정한 것까지 내용이 들어가서 혼란」: 알림 한 줄에 모아 담지 않고 손댄 기록마다 알림 한 줄(nid = 기록 id · 줄마다 그 기록을 손댄 때)
      //   같은 기록을 또 손대면(적는 중 자동 저장 포함) 아직 안 읽은 그 줄만 새 글로 · 다른 기록의 안 읽은 줄 · 예전 방식 줄(parts)은 그대로 둠 · 담당이 확인한 뒤에는 새 줄
      const ms=(ph.memos||[]).slice(), mineNew = m => m && m.by===me && !m.seen && m.kind==='note';
      const put = (nid, text) => { const k=ms.findIndex(m=>mineNew(m) && m.nid===nid); if(k>=0) ms[k]={...ms[k], t:now, text}; else ms.push({id:'m'+Date.now().toString(36)+ms.length.toString(36), t:now, by:me, kind:'note', nid, text, seen:false}); };
      const ks=Object.keys(parts).filter(k=>String(parts[k]||'').trim());
      if(ks.length) ks.forEach(k=>put(k, String(parts[k]).slice(-800)));
      else if(!ms.some(mineNew)) put('', draft ? draft.text.slice(-400) : '예약 메모 기록을 고쳤습니다');
      ph.memos=ms; }
    ph.h.push({t:now, by:me, what: [noteChanged ? (draft ? '[예약 메모] 기록 더함' : '[예약 메모] 기록 고침') + (lockOwner ? ' (담당 아님)' : '') + live.filter(n=>n.del && noteOwn.has(n.id) && n.del.t>(r0.updated||r0.saved||'')).map(n=>` · 지운 기록: ${String(n.text||'').slice(0,80)}`).join('') : '', ...mine.filter(t=>JSON.stringify(ph0.tasks.find(x=>x.id===t.id)||null)!==JSON.stringify(t)).map(t=>`[과업] ${t.title} ${t.done?'완료':'고침'}`)].filter(Boolean).join(' · ')});
    if(noteChanged) ph.notes=nl;
    const item={...r, ...(noteChanged ? {note} : {}), history:JSON.stringify({h:ph.h, tasks:ph.tasks, erp:ph.erp, memos:ph.memos, notes:ph.notes})};
    await store.put(item, {base:String(r.updated||''), redo:()=>{ setTimeout(()=>{ if(editingId===id) saveLockedParts(); }, 300); return null; }}); const ci=cache.findIndex(x=>x.id===id); if(ci>=0) cache[ci]=item;   // 그사이 다른 저장이 있었으면 덮지 않고, 받은 최신 기록 위에 이 함수를 다시 (2026-12-10)
    if(noteChanged && editingId===id){ const did=noteDraftId; notes=nl.filter(n=>n.id!==did || !String($('#memoBox').value||'').trim()); if(!noteEditId) renderNotes(); }   // 적는 자리의 글은 그대로 (「저장」을 눌러야 기록으로 쌓임 — saveLockedCommit)
    memos=ph.memos; paintLock(); status(`저장됨 ${new Date().toTimeString().slice(0,5)} · ${noteChanged?'예약 메모':'과업'}`);
    if(noteChanged){ const ms=$('#memoSt'); if(ms){ ms.textContent=`저장됨 ${new Date().toTimeString().slice(0,5)}`; ms.className='memo-st ok'; } }
    try{ baseSnap=snap(); paintDirty(); }catch(_){}   // 저장한 뒤에는 「저장 안 함」으로 보지 않게 (창을 닫을 때 경고 없음)
    return $('#memoBox').value===typed0;   // 저장하는 사이 더 적었으면 아직 기록으로 쌓지 않음
  }catch(err){ toast('저장하지 못했습니다: '+(err.code||err.message)); }
  finally{ lockSaving=false; } }
// 남이 담당인 예약에서 「저장」 · Ctrl+S (2026-11-27): 저장한 뒤 적는 자리의 글을 기록으로 쌓음 (자동 저장은 saveLockedParts 만 — 적는 자리 그대로)
async function saveLockedCommit(){
  for(let i=0; lockSaving && i<200; i++) await new Promise(ok=>setTimeout(ok, 50));
  const ok = await saveLockedParts(); if(ok===true) noteCommit(); try{ baseSnap=snap(); paintDirty(); }catch(_){}
  return ok; }
// 내 예약에 새 메모가 있으면: '메모를 확인하세요' 팝업 (확인할 때까지, 이 화면에서는 새 메모가 생길 때마다)
let memoShown=new Set();
function myNewMemos(){ const me=savedOwner(); if(!me) return []; const out=[]; (cache||[]).filter(r=>isGroupRec(r) && ownerOf(r)===me).forEach(r=>parseHist(r).memos.forEach(m=>{ if(!m.seen && m.by!==me) out.push({r, m}); })); return out.sort((a,b)=>String(b.m.t).localeCompare(String(a.m.t))); }
function paintMemoCount(){ if(typeof paintMyCount==='function') paintMyCount(); }
function checkMemoPopup(){
  return;   // 「메모를 확인하세요」 팝업은 안 띄움 (2026-11-24) — 메모는 추후 과업 「예약 메모 확인」 안에서 봄
  if(BOOK_ONLY) return;   // 예약 현황 공유 페이지에서는 안 함
  if(MY_EMBED) return;
  const list=myNewMemos(); if(!list.length || list.every(o=>memoShown.has(o.m.id))) return;
  if([...document.querySelectorAll('.modal')].some(m=>!m.hidden)) return;   // 다른 팝업이 닫힌 뒤에 (1분마다 다시 봄)
  list.forEach(o=>memoShown.add(o.m.id));
  $('#memoList').innerHTML = list.map(({r,m})=>`<li><span class="who"><b>${esc(r.org||r.contact||'(업체 미정)')}</b> · 방문 ${esc(dateLabel(r.date)||'미정')}<br><small class="hint" style="margin:0">${esc(fmt(m.t))} · <b>${esc(m.by||'')}</b>님 메모</small><br>${esc(m.text).replace(/\n/g,'<br>')}</span><button class="btn primary" data-mseen="${esc(r.id)}|${esc(m.id)}">확인</button>${SY.openIcon(`data-mopen="${esc(r.id)}|${esc(m.id)}"`)}</li>`).join('');
  $('#memoTitle').innerHTML = `메모를 확인하세요 <small>내 예약에 다른 사람이 남긴 메모 ${list.length}개</small>`;
  $('#memoModal').hidden=false;
}
$('#memoLater').onclick=()=>{ $('#memoModal').hidden=true; };
$('#memoList').addEventListener('click', async e=>{ const d=e.target.dataset, v=d.mseen||d.mopen; if(!v) return; const [rid,mid]=v.split('|'), now=new Date().toISOString();
  e.target.disabled=true; await saveMemos(rid, ms=>ms.map(m=>m.id===mid ? {...m, seen:true, seenAt:now} : m));
  e.target.closest('li').remove(); if(!$('#memoList').children.length) $('#memoModal').hidden=true;
  if(editingId===rid) paintLock(); paintMemoCount();
  if(d.mopen){ $('#memoModal').hidden=true; const r=cache.find(x=>x.id===rid); if(r) openRecordG(r); } else toast('메모를 확인했습니다.'); });
setInterval(()=>{ if(window.__tasksReady) checkMemoPopup(); }, 60000);

// ===================== 마감이 된 추후 과업 팝업 =====================
// 마감이 오늘이거나 지난, 해결 안 된 과업(영업 담당이 있으면 내 예약만)을 해결될 때까지 계속 띄움: 열 때 · 9시 · '나중에'를 누르면 2시간 뒤 다시
const TASK_SNOOZE_LS='sayuwon_task_snooze', SNOOZE_MS=2*3600e3, TASK_SLOT_LS='sayuwon_task_slot', QUIET_MS=30*60e3;
// 알림 시각 (2026-11-25): 예전엔 늘 8 · 11 · 13 · 17시 → 나의 할일 설정에서 사람마다 (SY_ALERT · js/common.js) · 알림은 캘린더처럼 따로 뜨는 창(group.html?alert=1)으로
const ALERT_WIN = /[?&]alert=1/.test(location.search);   // 과업 알림 창 (따로 뜨는 창)
if(ALERT_WIN) document.documentElement.classList.add('alert-only');
// 공유 기록(내 개인업무목록 줄)에 저장된 알림 시각을 이 컴퓨터에 맞춤 — 개인고객 화면 · 다른 컴퓨터도 같게
function alertSync(){ try{ const r=typeof etcCatRec==='function' && etcCatRec(); if(!r) return; const h=JSON.parse(r.history||'{}')||{}, a=h.alertTimes; if(Array.isArray(a) && JSON.stringify(a)!==JSON.stringify(SY_ALERT.times())) SY_ALERT.set(a);
  if(h.alertLead!=null && +h.alertLead!==SY_ALERT.lead()) SY_ALERT.setLead(h.alertLead);   // alertLead = 시각 알림을 몇 분 전에 (2026-12-01)
  if(h.alertAgain!=null && +h.alertAgain!==SY_ALERT.again()) SY_ALERT.setAgain(h.alertAgain); }catch(_){} }   // alertAgain = 시각이 지난 뒤 몇 분마다 다시 (2026-12-04)
const SELF_DONE = new Set(['erp','erpcheck','erpfix','progstaff','mbmenu']);   // erp · erpfix: 전산 내역을 붙여넣어야 완료 · 칸을 채우면 저절로 완료되는 과업은 '열기'만 (2026-11-23에 비웠다가 같은 날 되돌림)   // erp · erpfix: 전산 내역을 붙여넣어야 완료   // 칸을 채우면 저절로 완료되는 과업은 '열기'만
// 알림에 나올 것 = 나의 할일에 있는 것 모두 (2026-11-26 · 예전엔 단체 + 개인고객 과업만):
//  ① 단체 과업 ② 개인고객 과업 ③ 직접 넣은 업무(구분 · 반복 무엇이든 · 오늘 할 것과 안 한 지난 것) — 나의 할일 「오늘 마감」과 같은 목록(myDueList · js/group/14-task-sim.js)
//  ④ 내가 맡은 고객 견적 요청 (나의 할일 메인의 「고객 견적 요청」 · myQuoteReqs)
//  단, 넣은 지(마감을 바꾼 지) 30분이 안 된 것은 알리지 않음
function alertList(){
  const now=Date.now(), old = s => now - (+new Date(s||0)||0) >= QUIET_MS;
  //  2026-12-01: 알림 시각을 넣은 과업은 그 알림 때가 되면 30분이 안 됐어도 (checkTimed)
  const list = myDueList().filter(T => timedNow(T) || (T.kind==='e' ? old(T._r.saved) : now - Math.max(+new Date(T._t.dueSetAt||0)||0, +new Date(T._t.at||T._r.saved||0)||0) >= QUIET_MS));
  myQuoteReqs().filter(q=>old(q.at)).forEach(q=>{ const a=new Date(q.at||''); list.push({kind:'q', q, due: isNaN(a) ? String(q.at||'').slice(0,10) : ymd(a), title:'견적서 · 거래명세서 발급'}); });
  return list.filter(T=>!ALERT_ONLY || ALERT_ONLY.has(timedId(T))).sort((a,b)=>(a.due||'').localeCompare(b.due||'') || (a.time||'99:99').localeCompare(b.time||'99:99'));   // ALERT_ONLY = 시각 알림이 연 창은 그 과업만 (2026-12-02)
}
// ── 과업 시각 알림 (2026-12-01 · 나의 할일 · 단체 · 개인고객 과업의 「시각」): 오늘 할 과업의 그 시각 몇 분 전(나의 할일 설정 「시각 알림」 · SY_ALERT.lead)에 과업 알림
//  알림 시각(하루 몇 번)과 따로 · 과업마다 그 날 한 번(이 브라우저의 sayuwon_task_slot 에 「날짜|t:과업」) · 아직 안 본 것이 여럿이면 한 번에 · 알림 창 · 윈도우 알림은 하루 몇 번 알림과 같은 길(SY_ALERT.show)
//  담당이 여러 명이면 모두의 나의 할일에 있으므로 모두에게 · 한 사람이 체크하면 모두에게서 빠짐 · 반복 업무는 그 날의 시각
//  화면(첫 화면 · 단체 · 개인고객)이 하나는 열려 있어야 함 — 닫아 둔 브라우저에는 못 보냄
const timedDay = T => T.kind==='e' ? T.day : T.due;
const timedNow = T => !!T.time && SY_ALERT.timedDue(timedDay(T), T.time);
//  2026-12-04: 시각이 지나도 안 끝냈으면 나의 할일 설정 「시각이 지난 뒤」 간격마다 다시 — 간격이 n 번 지났으면 이름 끝에 「#n」(새 이름 = 아직 안 본 알림 · SY_ALERT.timedRep)
const timedKey = T => { const n=SY_ALERT.timedRep(T.time); return `${timedDay(T)}|t:${[T.kind, T.rid, T.tid||''].join(':')}@${T.time}${n ? '#'+n : ''}`; };
const timedId = T => [T.kind, T.rid, T.tid||''].join(':');
// 그 과업의 시각이 지났나 (오늘 · 안 끝낸 것) — 알림 창에서 빨강 (2026-12-02)
const timedPassed = T => { if(!T || !T.time || timedDay(T)!==ymd(new Date())) return false; const d=new Date(); return d.getHours()*60+d.getMinutes() >= (+T.time.slice(0,2))*60+(+T.time.slice(3)); };
// 시각 알림이 연 알림 창(group.html?alert=1&only=종류:id:과업,…)은 그 과업만 보임 (2026-12-02 · 운영팀 「내가 정한 시각에는 그 과업에 대한 알림 한 번 · 정기 알림 때는 전체」)
const ALERT_ONLY = (()=>{ const v=new URLSearchParams(location.search).get('only'); return v ? new Set(v.split(',')) : null; })();
//  정기 알림(나의 할일 설정의 하루 몇 번)과 같은 분이면 따로 띄우지 않고 그 정기 알림(전체)에 맡김 — 그 정기 알림을 아직 안 봤을 때만 (이 다음에 checkTbdPopup 이 띄움)
function checkTimed(){
  const ENG=/[?&]engine=/.test(location.search);
  if(ALERT_WIN || BOOK_ONLY || (MY_EMBED && !ENG)) return;
  if(!ENG && [...document.querySelectorAll('.modal')].some(m=>!m.hidden)) return;   // 다른 팝업이 떠 있으면 나중에 (1분마다 다시 봄)
  const today=ymd(new Date()), slots=SY_ALERT.times(), lead=SY_ALERT.lead();
  const bySlot = T => { if(SY_ALERT.timedRep(T.time)) return false;   // 다시 알림(시각이 지난 뒤)은 정기 알림에 맡기지 않음
    const a=Math.max(0, (+T.time.slice(0,2))*60+(+T.time.slice(3))-lead); return slots.includes(a) && !SY_ALERT.seen(`${today}|${a%60 ? a : a/60}`); };
  let un=myDueList().filter(timedNow).sort((a,b)=>a.time.localeCompare(b.time)).filter(T=>!SY_ALERT.seen(timedKey(T)));
  un.filter(bySlot).forEach(T=>SY_ALERT.mark(timedKey(T))); un=un.filter(T=>!bySlot(T)); if(!un.length) return;
  const k=un.map(timedKey).join(';').replace(/,/g,' '), markAll=()=>un.forEach(T=>SY_ALERT.mark(timedKey(T)));
  if(SY_ALERT.seen(k)){ markAll(); return; }   // 화면을 눌러 연 알림(SY_ALERT.show 의 go)은 묶음 이름만 적으므로 여기서 과업마다
  const T=un[0], text=`${T.time} ${T.title}${un.length>1 ? ` 외 ${un.length-1}건` : ''} · 눌러서 보기`, ids=new Set(un.map(timedId));
  SY_ALERT.show(ENG ? null : ()=>{ const d=alertList().filter(x=>ids.has(timedId(x))); if(d.length) paintAlert(d); }, un.length, k, text, '&only='+encodeURIComponent([...ids].join(',')));
  if(SY_ALERT.seen(k)) markAll();
}
// 알림 한 줄: [☐] [이름표] 누구 것 / 할 일 · 마감 / 「열기」
//  2026-11-26: 초록 「완료」 버튼은 없애고, 나의 할일 「오늘 마감」처럼 맨 앞 체크 칸으로 완료 (체크하면 바로 저장 · 그 줄이 사라짐)
//  예약을 열어 처리해야 끝나는 과업(전산 예약 · 전산 내역 대조 등 SELF_DONE)은 회색 체크 칸 — 누르면 그 예약을 엶 · 견적 요청은 체크 칸 없음(견적서 화면에서 끝냄)
function alertRowHTML(T, today){
  //  2026-12-02: 알림 시각을 넣은 과업이 그 시각을 지났으면(안 끝냈으면) 빨강 「(13:00 지남)」 · 아직이면 노랑 「(오늘 13:00)」 — 운영팀 「정기 알림 때 오늘 마감이니 노랑 · 내가 정한 시간이 지났으면 빨강」
  const n = T.due ? daysFrom(today, T.due) : 0, tp=timedPassed(T), late=n<0 || tp, when = n<0 ? `(${-n}일 지남)` : tp ? `(${esc(T.time)} 지남)` : '(오늘)';
  const ck = T.kind==='q' ? '<span class="my-ck no"></span>'
    : T.kind==='g' && SELF_DONE.has(T.tid) ? `<label class="my-ck self" title="예약을 열어 처리하면 완료됩니다 (체크하면 그 예약을 엶)"><input type="checkbox" data-ackopen="${esc(T.rid)}"></label>`
    : `<label class="my-ck" title="체크하면 완료"><input type="checkbox" data-ack="${esc([T.kind, T.rid, T.tid||'', T.day||''].join('|'))}"></label>`;
  const row = (tag, who, sub, open) => `<li class="${late?'late':'today'}">${ck}<span class="who"><span class="tag">${tag}</span> ${who}<br>`
    + `${T.time?`<b class="tk-time">${esc(T.time)}</b> `:''}<b class="${late?'late':''}">${esc(T.title||'')}</b> <small class="hint" style="margin:0">${sub}</small></span>${SY.openIcon(open)}</li>`;
  if(T.kind==='q'){ const q=T.q; return row('견적', `<b>${esc(q.org||'(업체 미정)')}</b>${q.name?` · ${esc(q.name)}님`:''}${q.date?` · 방문 ${esc(dateLabel(String(q.date).slice(0,10)))}`:''}${q.pax?` · ${esc(q.pax)}명`:''}`, `접수 ${esc(fmt(q.at))} ${when}`, 'data-aopen="quote"'); }
  if(T.kind==='a') return row('근태', '<b>오늘</b>', `마감 ${esc(mdLabel(T.due))} ${when}`, 'data-attgo="1"');   // 근태 출근 · 퇴근 찍기 (2026-12-01 · 「열기」 = 근태 창 js/att.js)
  if(T.kind==='e') return row('업무', `<b>${esc(catLabel(etcCatOf(T.d))||ETC_NOCAT)}</b>${T.rep && T.rep!=='none' ? ` · ${esc(opsRepeatLabel(T.d))}` : ''}`, `마감 ${esc(mdLabel(T.due))} ${when}${T.before&&T.before.length?` · 안 한 지난 날 ${T.before.length}일 더`:''}`, T.link ? `data-aopen="go" data-gourl="${esc(T.d.acc ? 'accident.html?open='+encodeURIComponent(T.d.acc) : ((opsTaskLink(T.d)||{}).href||''))}"` : 'data-aopen="my"');   // 다른 곳과 이어진 업무의 「열기」 = 그 곳 (2026-12-01 · 헌법 여덟)
  const r=T._r, t=T._t;
  if(T.kind==='p') return row('개인', `<b>${esc(r.contact||'(이름 없음)')}</b>${r.phone?` · ${esc(r.phone)}`:''}`, `마감 ${esc(mdLabel(t.due))} ${when}`, `data-popen2="${esc(r.id)}"`);
  return row('단체', `<b>${esc(r.org||r.contact||'(업체 미정)')}</b> · 방문 ${esc(dateLabel(r.date)||'미정')}${r.owner?` · ${esc(r.owner)}`:''}`, `마감 ${esc(mdLabel(t.due))} ${when}${t.id==='wkcheck'||t.id==='onsitecall'?` · ${esc(firstContact(r)||'담당자 연락처 없음')}`:''}`, `data-tbdopen="${esc(r.id)}"`);
}
function paintAlert(due){ const today=ymd(new Date());
  $('#tbdList').innerHTML = due.map(T=>alertRowHTML(T, today)).join('');
  // 제목의 「지남 · 오늘」은 과업만 셈 = 나의 할일 「오늘 마감」과 같은 줄 (2026-11-27 · 예전엔 고객 견적 요청 줄도 섞어 세어 「오늘 마감」 개수보다 많았음 → 견적 요청은 따로 적음 · 헤더의 「과업 n · 견적 요청 n」과 같은 모양)
  const tk=due.filter(T=>T.kind!=='q'), nQ=due.length-tk.length;
  $('#tbdTitle').innerHTML = `과업 알림 <small><b class="cnt-late">지남 ${tk.filter(T=>T.due<today || timedPassed(T)).length}</b> · <b class="cnt-today">오늘 ${tk.filter(T=>T.due>=today && !timedPassed(T)).length}</b>${nQ?` · 견적 요청 ${nQ}`:''}</small>`;
  $('#tbdLater').title=`닫기 (다음 알림 시각 ${SY_ALERT.label()}에 다시)`;
  $('#tbdModal').hidden=false; }
function checkTbdPopup(force){
  alertSync(); if(ALERT_WIN) force=true;
  const ENG=/[?&]engine=/.test(location.search);   // 첫 화면의 과업 계산 창: 새 창으로만 알림 (2026-11-25 · 첫 화면만 켜 둬도 알림)
  if(BOOK_ONLY || (MY_EMBED && !ENG)) return;   // 예약 현황 공유 페이지 · 나의 할일 팝업 안에서는 안 함
  if(!ALERT_WIN && !force) checkTimed();   // 과업 시각 알림 (2026-12-01) — 하루 몇 번 알림보다 먼저 봄
  // 알림 시각(나의 할일 설정 · 기본 오전 8시 · 11시 · 오후 1시 · 5시)이 지나고 처음 화면을 볼 때, 시각마다 한 번
  // 개인고객 화면과 같은 기록(SY_ALERT · sayuwon_task_slot)을 써서, 한 시각에 여러 화면 · 여러 탭에서 또 뜨지 않음
  // 2026-11-26: 따로 뜨는 창으로 (SY_ALERT.show · js/common.js — 브라우저가 막으면 화면을 처음 누를 때 엶 · 끝내 안 열리면 이 화면 팝업)
  if(ALERT_WIN){ const due=alertList();
    if(!due.length){ $('#tbdList').innerHTML = gWaiting() ? `<li class="hint">${SY.skel('list', 3, {label:'과업을 불러오는 중'})}</li>` : '<li class="hint">지금 알릴 과업이 없습니다.</li>';   /* 사본이 없고 처음 받는 중이면 스켈레톤 (2026-11-27) */ $('#tbdTitle').textContent='과업 알림'; $('#tbdModal').hidden=false; return; }
    paintAlert(due); return; }
  const k=SY_ALERT.keyNow(); if(!force && (!k || SY_ALERT.seen(k))) return;
  if(!force && !ENG && [...document.querySelectorAll('.modal')].some(m=>!m.hidden)) return;   // 다른 팝업이 떠 있으면 나중에 (1분마다 다시 봄)
  const due=alertList(); if(!due.length) return;
  if(force){ paintAlert(due); return; }
  SY_ALERT.show(ENG ? null : ()=>{ const d=alertList(); if(d.length) paintAlert(d); }, due.length);   // 과업 계산 창은 보이지 않으므로 이 화면 팝업은 없음
}
// 닫는 단추 (2026-11-27): 따로 뜨는 알림 창에는 없음 — 브라우저 창의 닫기(또는 Esc)로 닫음. 이 화면 안 팝업(창이 끝내 안 열릴 때)에만 오른쪽 위 ×
//  「이 시각의 알림을 봤다」는 기록은 알림을 띄울 때 이미 적으므로(SY_ALERT.mark · js/common.js) 닫을 때 따로 할 일은 없음 — 어떻게 닫아도 다음 알림 시각까지 다시 뜨지 않음
//  휴대폰 (2026-11-27 오후): 휴대폰 브라우저는 알림 창을 작은 창이 아니라 「새 탭」으로 열어 창 자체의 닫는 단추가 없다 → 휴대폰(폭 700px 아래 · 손가락으로 쓰는 기기)에서만 오른쪽 위 × 를 보임. PC 의 작은 알림 창은 그대로(× 없음)
//  × = ① 이 시각의 알림을 본 것으로 적고(주소로 직접 연 알림도 닫으면 다음 알림 시각까지 다시 안 뜸) ② 탭을 닫음(알림이 연 탭이면 닫히고 보던 탭이 다시 보임) ③ 안 닫히면 뒤로 가기 ④ 돌아갈 곳이 없으면 첫 화면
//  2026-12-04 휴대폰은 알림을 새 탭이 아니라 그 화면 위 창(나의 할일 창 · js/menu.js openMyPop)에 넣어 띄움(SY_ALERT.show) → 그 안이면(ALERT_IN) × · Esc = 바깥 화면이 창을 닫음 · 「열기」 = 바깥 화면이 그 곳으로
const ALERT_IN = ALERT_WIN && window.parent!==window;
const alertUp = (ev, url) => { try{ window.parent.postMessage(url ? {type:'sy-my', ev, url} : {type:'sy-my', ev}, location.origin); }catch(_){} };
function alertWinClose(){
  try{ const k=SY_ALERT.keyNow(); if(k) SY_ALERT.mark(k); }catch(_){}
  if(ALERT_IN){ alertUp('close'); return; }
  try{ window.close(); }catch(_){}
  setTimeout(()=>{ if(window.closed) return;   // 닫혔으면 여기까지 오지 않거나 closed
    const home=()=>{ location.replace('index.html'); };
    if(history.length>1){ const t=setTimeout(home, 700); addEventListener('pagehide', ()=>clearTimeout(t), {once:true}); history.back(); } else home(); }, 200);
}
$('#tbdLater').onclick=()=>{ if(ALERT_WIN){ alertWinClose(); return; } $('#tbdModal').hidden=true; };
if(ALERT_WIN){ document.title='과업 알림 · 사유원';
  { const mq=matchMedia('(max-width:700px),(pointer:coarse)'), px=()=>{ $('#tbdLater').hidden=!ALERT_IN && !mq.matches; }; px(); try{ mq.addEventListener('change', px); }catch(_){} }
  document.addEventListener('keydown', e=>{ if(e.key==='Escape'){ if(ALERT_IN) alertUp('close'); else window.close(); } });
  if(ALERT_IN) document.addEventListener('click', e=>{ if(e.target.closest && e.target.closest('[data-attgo]')){ e.preventDefault(); e.stopImmediatePropagation(); alertUp('go', 'index.html#att'); } }, true);   // 근태 「열기」 = 바깥 화면의 근태 창
  setInterval(()=>{ if(window.__tasksReady) checkTbdPopup(true); }, 60000);   // 열어 둔 알림 창은 1분마다 새로 (다른 화면에서 끝낸 것은 사라짐)
  let aT=0; SY.live.on(()=>{ clearTimeout(aT); aT=setTimeout(()=>{ if(window.__tasksReady && !document.querySelector('#tbdList input:disabled')) checkTbdPopup(true); }, 150); }); }   // 2026-11-27: 다른 화면에서 과업을 끝내거나 다시 열면 1분을 기다리지 않고 바로 (알림 창의 줄 수가 나의 할일과 어긋나 보이지 않게 · 이 창에서 체크해 저장 중이면 그 저장이 끝난 뒤 다시 그림)
// 과업 하나 완료 (열어 둔 예약이면 화면의 과업, 아니면 저장된 기록을 고쳐 저장)
async function doneTask(id, tid){
  const r=cache.find(x=>x.id===id); if(!r) return;
  const now=new Date().toISOString(), base=tasksOf(r).find(t=>t.id===tid); if(!base) return;
  const mark = t => { t.done=true; t.doneAt=now; t.manualDone=1; t.doneBy=savedOwner()||'';   // 사람이 체크한 것 = 끝 (코드가 다시 따져서 되돌리지 않음, 2026-11-23)
  };
  if(editingId===id){ let t=tasks.find(x=>x.id===tid); if(!t){ t={...base}; tasks.push(t); } mark(t); if(tid==='memocheck'){ const me=savedOwner()||''; memos=memos.map(m=>!m.seen && m.by!==me ? {...m, seen:true, seenAt:now} : m); paintLock(); } if(t.subs) Object.keys(t.subs).forEach(k=>t.subs[k]=true); (t.xsubs||[]).forEach(x=>x.done=true); renderTasks(); await save({auto:true}); return; }
  await store.patch(id, r=>{   // 최신 기록의 그 과업만 (그사이 다른 저장이 있었으면 그 위에 다시 · 2026-12-10)
    const ph=parseHist(r); let t=ph.tasks.find(x=>x.id===tid); if(!t){ t={...base, memo:'', at:now}; ph.tasks.push(t); }
    if(tid==='memocheck'){ const me=savedOwner()||''; ph.memos=(ph.memos||[]).map(m=>!m.seen && m.by!==me ? {...m, seen:true, seenAt:now} : m); }   // 나의 할일에서 예약 메모 확인을 체크 = 안 읽은 메모를 읽음으로 (2026-11-24)
    mark(t); if(DOC_SUBS[t.id]) t.subs=Object.fromEntries(DOC_SUBS[t.id].map(([k])=>[k,true])); (t.xsubs||[]).forEach(x=>x.done=true); ph.h.push({t:now, by:savedOwner()||'', what:`[과업] ${t.title} 완료`});
    return {...r, history:JSON.stringify({h:ph.h, tasks:ph.tasks, erp:ph.erp, memos:ph.memos, notes:ph.notes}), saved:now}; });   // 공유 기록에서 다시 받기 전에도 바로 반영 (store.patch 가 cache 에)
}
// 개인고객 과업 하나 완료 (그 통화 기록에 완료로 저장) — 나의 할일의 체크 칸과 알림의 체크 칸이 같이 씀
async function donePersonalTask(id, tid){
  const r=cache.find(x=>x.id===id); if(!r) return; let h={}; try{ h=JSON.parse(r.history||'{}')||{}; }catch(_){}
  const t=(h.tasks||[]).find(x=>x.id===tid); if(t){ t.done=true; t.doneAt=new Date().toISOString(); t.doneBy=savedOwner()||''; (t.xsubs||[]).forEach(x=>x.done=true); }
  const item={...r, history:JSON.stringify(h)}; await store.put(item); const ci=cache.findIndex(x=>x.id===id); if(ci>=0) cache[ci]=item;
}
// 알림의 체크 칸 (2026-11-26): 체크 = 완료로 저장하고 목록을 다시 그림 (남은 것이 없으면 「지금 알릴 과업이 없습니다」 · 이 화면 팝업이면 닫힘)
const alertRepaint = () => { const d=alertList(); if(d.length){ paintAlert(d); return; }
  if(ALERT_WIN){ $('#tbdList').innerHTML='<li class="hint">지금 알릴 과업이 없습니다.</li>'; $('#tbdTitle').textContent='과업 알림'; } else $('#tbdModal').hidden=true; };
$('#tbdList').addEventListener('change', async e=>{ const d=e.target.dataset||{};
  if(d.ackopen){ e.target.checked=false; toast('이 과업은 예약을 열어 처리하면 완료됩니다 (전산 내역 붙여넣기 · 칸 채우기).', 3200); e.target.closest('li')?.querySelector('[data-tbdopen]')?.click(); return; }
  if(!d.ack || !e.target.checked) return; const [kind, rid, tid, day]=d.ack.split('|'); e.target.disabled=true;
  try{
    if(kind==='g') await doneTask(rid, tid);
    else if(kind==='p') await donePersonalTask(rid, tid);
    else if(kind==='a') await attDone(tid, '과업 알림');   // 근태 출근 · 퇴근 찍기 (2026-12-01)
    else { const o=etcMine().find(x=>x.r.id===rid); if(!o) return; const dd=day||opsToday();
      await etcPut(o.r, {...o.d, done:{...(o.d.done||{}), [dd]:{at:new Date().toISOString(), by:savedOwner()||''}}}, `${dd} 완료 (과업 알림)`); }
    toast('과업을 완료로 표시했습니다.'); paintMyCount(); if(!$('#myModal').hidden) renderMy(); alertRepaint();
  }catch(err){ e.target.disabled=false; e.target.checked=false; toast('완료로 표시하지 못했습니다: '+(err.code||err.message)); } });
$('#tbdList').addEventListener('click', e=>{
  // 「열기」만 있음 (2026-11-26: 「완료」 버튼은 없앰). 단체 = 그 예약 · 개인 = 개인고객 화면의 그 통화 · 업무 = 나의 할일 · 견적 = 견적서 화면
  const d=e.target.dataset, kind = d.tbdopen ? 'g' : d.popen2 ? 'p' : d.aopen; if(!kind) return;
  const url = kind==='go' && OPS_LINK_OK.test(d.gourl||'') ? d.gourl : kind==='g' ? 'group.html?open='+encodeURIComponent(d.tbdopen) : kind==='p' ? 'personal.html?open='+encodeURIComponent(d.popen2) : kind==='quote' ? 'document/index.html' : './#mypop';   // go = 이어진 곳 (2026-12-01)
  if(ALERT_IN){ if(kind==='my') location.href='group.html?my=1&embed=1&t='+Date.now(); else alertUp('go', url); return; }   // 휴대폰 화면 위 창 안 (2026-12-04): 업무 = 같은 창에서 나의 할일 · 나머지 = 바깥 화면이 그 곳으로
  if(ALERT_WIN){ window.open(url, '_blank'); return; }   // 알림 창: 새 탭에서 엶 (알림 창은 그대로)
  $('#tbdModal').hidden=true;
  if(kind==='g'){ const r=cache.find(x=>x.id===d.tbdopen); if(r) openRecordG(r); return; }
  if(kind==='my'){ openMy(); return; }
  guardLeave(()=>{ location.href=url; });
});
setInterval(()=>{ if(window.__tasksReady && !ALERT_WIN) checkTbdPopup(); }, 60000);   // 1분마다 확인 (나중에 = 2시간 뒤 다시) — 가려진 탭에서는 브라우저가 늦출 수 있으나 지금 시각으로 따지므로 늦게 깨어도 지난 알림을 바로 울림
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden && window.__tasksReady && !ALERT_WIN) checkTbdPopup(); });   // 탭으로 돌아오면 1분을 기다리지 않고 바로 (2026-12-02)

// ===================== 미정 항목 입력 기한: 방문일 전주 목요일까지 =====================
// 그보다 늦게 잡으면 사유를 받는다 (비고 칸 '입력 기한 늦춘 사유', 수정 기록에도 남음)
const tbdMax = r => r.date ? tbdLimit(r.date) : '';
const tbdIsLate = r => !!(r.tbd && r.tbdDate && tbdMax(r) && r.tbdDate > tbdMax(r));
let lateThen=null;   // 사유를 받은 뒤 이어서 할 일 (저장)
function openLate(then){
  lateThen=then||null;
  $('#lateMsg').textContent = `미정 항목 답변일은 ${tbdLimitName(rec.date)}(${mdLabel(tbdMax(rec))})까지입니다. ${mdLabel(rec.tbdDate)}로 늦추는 사유를 적어 주세요.`;
  $('#lateReason').value = rec.tbdLate||''; $('#lateModal').hidden=false; setTimeout(()=>$('#lateReason').focus(),0);
}
function closeLate(){ $('#lateModal').hidden=true; lateThen=null; }
$('#lateX').onclick=closeLate;   // 닫기 × (2026-12-03) = Esc 와 같음
$('#lateOk').onclick=()=>{ const v=$('#lateReason').value.trim().replace(/\s*\/\s*/g,', '); if(!v){ $('#lateReason').focus(); toast('사유를 적어 주세요.'); return; }
  rec.tbdLate=v; touched.add('tbdLate'); const then=lateThen; closeLate(); renderSide(); if(then) then(); };
$('#lateFix').onclick=()=>{ rec.tbdDate=tbdMax(rec); rec.tbdLate=''; tbdAuto=true; $('#f_tbdDate').value=rec.tbdDate; const then=lateThen; closeLate(); paintFields(); renderSide(); if(then) then(); };
$('#lateReason').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#lateOk').click(); } });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#lateModal').hidden){ e.preventDefault(); closeLate(); } });
// 기한 칸을 바꿔서 늦어지면 바로 사유 팝업. 기한 안으로 돌아오면 사유는 지움
$('#f_tbdDate').addEventListener('change', ()=>{ if(tbdIsLate(rec)){ if(!rec.tbdLate) openLate(); } else if(rec.tbdLate){ rec.tbdLate=''; renderSide(); } });

// ===================== 새로고침해도 마지막으로 보던 화면 =====================
// 열어 둔 예약 · 저장 안 한 입력 · 펼친 묶음 · 열어 둔 목록/나의 할일 · 스크롤을 이 브라우저에 기억했다가 다시 열 때 그대로
const VIEW_LS='sayuwon_view';
let viewT=null, restoring=false;
function saveView(){
  if(BOOK_ONLY) return;   // 예약 현황 공유 페이지에서는 안 함
  if(!window.__autoReady || restoring || MY_ONLY) return;   // 나의 할일 단독 화면(메뉴 8)은 기억하지 않음 → 단체 화면을 열 때 나의 할일가 먼저 뜨지 않게
  try{
    const dirty=isDirty();
    const v={ id:editingId||'', dirty, opt:[...optOpen], y:Math.round(window.scrollY),
      modal: !$('#listModal').hidden ? 'list' : '', at:Date.now() };   // 나의 할일 팝업은 기억하지 않음 (단체 화면은 늘 입력 화면부터)
    if(dirty){ v.rec=rec; v.memo=$('#memoBox').value; v.notes=notes; v.nd=[noteDraftId, noteDraftT]; v.nf=noteFiles; v.nown=[...noteOwn]; v.tasks=tasks; v.nc=nContacts; v.tbdAuto=tbdAuto; }   // 저장 안 한 입력은 통째로
    localStorage.setItem(VIEW_LS, JSON.stringify(v));
  }catch(_){}
}
const saveViewSoon = () => { clearTimeout(viewT); viewT=setTimeout(saveView, 300); };
window.addEventListener('scroll', saveViewSoon, {passive:true});
window.addEventListener('pagehide', saveView);
document.addEventListener('visibilitychange', ()=>{ if(document.hidden) saveView(); });
['listModal','myModal'].forEach(id=>new MutationObserver(saveViewSoon).observe($('#'+id), {attributes:true, attributeFilter:['hidden']}));
async function restoreView(){
  if(BOOK_ONLY || MY_ONLY) return;   // 예약 현황 공유 페이지 · 나의 할일(단독 · 팝업)에서는 안 함 — 팝업 안에서 지난번 단체 화면(열어 둔 예약 · 단체예약 목록)이 되살아나지 않게 (2026-11-18)
  let v=null; try{ v=JSON.parse(localStorage.getItem(VIEW_LS)||'null'); }catch(_){}
  if(!v){ showStart(); return; }
  // 메뉴 · 링크로 들어오면 늘 새 통화 (2026-11-21) — 지난 화면(열어 둔 예약 · 목록)은 새로고침 · 뒤로 가기일 때만. 저장 안 한 입력이 있으면 그것만은 되살림
  //  2026-11-26: 그때 첫 화면은 「단체명으로 먼저 찾기」(showStart) — 되살릴 예약 · 입력 · 목록이 없을 때도
  const navType = (performance.getEntriesByType && (performance.getEntriesByType('navigation')[0]||{}).type) || 'navigate';
  if(navType==='navigate' && !v.dirty){ showStart(); return; }
  if(!v.id && !v.dirty && v.modal!=='list') showStart();
  restoring=true;
  try{
    await store.list();
    const r = v.id ? cache.find(x=>x.id===v.id) : null;
    if(r) openRecord(r);
    if(v.dirty && v.rec && (r || !v.id)){   // 저장 안 한 입력 되살리기 (저장된 예약이면 그 위에)
      Object.assign(rec, v.rec); Object.keys(v.rec).forEach(k=>{ if(v.rec[k]) touched.add(k); });
      if(Array.isArray(v.nd)){ if(Array.isArray(v.notes)){ notes=v.notes; noteOwn=new Set(v.nown||[]); } noteDraftId=v.nd[0]||''; noteDraftT=v.nd[1]||''; noteFiles=Array.isArray(v.nf) ? v.nf : []; notes=notes.filter(n=>n.id!==noteDraftId); $('#memoBox').value = v.memo||''; renderNotes(true); }   // 예약 메모: 적던 글 · 손댄 기록 (2026-11-27)
      else if(!r) $('#memoBox').value = v.memo||'';   // 예전 모양으로 기억해 둔 것: 저장된 예약이면 메모 전체가 들어 있어 넣지 않음(기록이 겹쳐 쌓이지 않게)
      if(Array.isArray(v.tasks)) tasks=v.tasks; tbdAuto=!!v.tbdAuto;
      nContacts=Math.max(1, v.nc||nContactsOf(rec)); renderContacts(); renderForm(); renderTasks();
      if(isDirty()) toast('저장하지 않았던 입력을 되살렸습니다.');
    }
    optOpen=new Set(v.opt||[]); paintOpt();
    if(v.modal==='list') openList();
    setTimeout(()=>window.scrollTo(0, v.y||0), 450);   // 예약을 열 때 맨 위로 가는 스크롤이 끝난 뒤
  }catch(_){}
  finally{ setTimeout(()=>{ restoring=false; saveView(); }, 600); }
}
emptySnap=snap(); window.__autoReady=true; paintDirty();   // 자동 저장 시작 (빈 화면 기준)
restoreView();   // 새로고침 전에 보던 화면
window.__tasksReady=true; renderTasks(); checkPayPopup(); takeDocs(); setTimeout(checkTbdPopup, 0) /* 알림 목록이 뒤 조각(16 · 직접 넣은 업무 · 견적 요청)의 것을 써서 파일을 다 읽은 뒤에 (2026-11-26) */; checkMemoPopup();   // 추후 과업 · 결제 확인 알림 · 미정 항목 알림
// 불러오는 중 화면 걷기 (2026-11-21): 예약 정보(사본 또는 서버)가 준비되고, 열 예약(?open= · 새로고침 전 화면)을 다 연 뒤에. 서버 오류 · 로그인 필요 · 20초가 지나면 그냥 걷음
(function gLoadingWatch(){ const H=document.documentElement; if(!H.classList.contains('g-loading')) return; const t0=Date.now();
  const top=()=>{ const h=document.querySelector('body > header'); if(h) H.style.setProperty('--gl-top', Math.round(h.getBoundingClientRect().bottom)+'px'); }; top();
  let hasCache=false; cacheReady.then(()=>{ hasCache=(serverItems||[]).length>0; });
  const tick=()=>{ top();
    const failed = ['error','needkey'].includes(syncState);
    const data = pulledOnce || hasCache || failed;
    const waitOpen = !failed && ((openGId && !(pulledOnce && !(cache||[]).some(x=>x.id===openGId))) || restoring);   // 서버에서 받은 뒤에도 그 예약이 없으면 기다리지 않음
    if((data && !waitOpen) || Date.now()-t0>20000){ H.classList.remove('g-loading'); if(openGId && pulledOnce) toast('열려던 예약을 찾지 못했습니다. 단체예약 목록에서 찾아 주세요.'); return; }
    if(Date.now()-t0>4000) $('#gLoadingMsg').textContent='공유 기록에서 예약 정보를 받는 중…';
    setTimeout(tick, 120); };
  tick(); })();
window.addEventListener('focus', ()=>{ if(priceLoaded && Date.now()-priceLoaded>10*60000) loadQuotePrices(); });
$('#memoBox').focus();

// ===== 첫 화면: 단체명으로 먼저 찾기 (2026-11-26) =====
// 메뉴 · 링크로 단체 화면에 들어오면 입력 칸 하나만 보임 — 단체명을 치면 이미 있는 예약이 아래에 나오고(누르면 그 예약으로), 없으면 새 통화에 업체명이 들어감
//  - 건너뛰는 때: 새로고침 전에 보던 예약 · 저장 안 한 입력 · 목록을 되살릴 때(restoreView) · ?open= 으로 예약을 열 때 · 예약 현황 공유 · 나의 할일 · 알림 창
//  - 걷히는 때: 예약을 열거나 새 통화를 시작하면(newCall 이 endStart 를 부름) · 단체상담 입력을 적용하면
function showStart(force){   // force = 휴대폰 「다른 단체 찾기」: 주소로 연 예약(?open=) 뒤에도 첫 화면으로
  if(!force && (BOOK_ONLY || MY_ONLY || ALERT_WIN || openGId || /[?&]engine=/.test(location.search))) return;
  document.documentElement.classList.add('g-start'); paintStart();
  { const h=document.querySelector('body > header'); if(h) document.documentElement.style.setProperty('--start-top', Math.round(h.getBoundingClientRect().bottom)+'px'); }   // 머리줄 아래 남은 높이의 가운데에 (css #startBox) setTimeout(()=>{ const q=$('#startQ'); if(q) q.focus(); }, 0);
}
function endStart(){ document.documentElement.classList.remove('g-start'); }
// 찾기: 업체명 · 담당자 이름(띄어쓰기 무시) · 전화번호(숫자 4자리부터 · - 있든 없든 · 뒷자리만도).  2026-12-11 칸 안내 글 「단체명 혹은 전화번호」 · 전화번호만 넣고 새 통화를 시작하면 업체명이 아니라 첫 담당자 연락처로(PC) 앞으로 있을 예약(가까운 날부터) → 지난 예약(최근 것부터)
function startHits(q){
  const qs=String(q||'').replace(/\s/g,'').toLowerCase(), qd=String(q||'').replace(/\D/g,''), t=todayYmd(); if(!qs) return [];
  const L=(cache||[]).filter(r=>isGroupRec(r) && ([r.org, r.contact].join(' ').replace(/\s/g,'').toLowerCase().includes(qs) || (qd.length>=4 && String(r.phone||'').replace(/\D/g,'').includes(qd))));
  return [...L.filter(r=>!r.date || r.date>=t).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')), ...L.filter(r=>r.date && r.date<t).sort((a,b)=>b.date.localeCompare(a.date))];
}
function paintStart(){
  const q=String($('#startQ').value||'').trim(), L=startHits(q), t=todayYmd();
  $('#startList').innerHTML = L.slice(0,30).map(r=>{ const s=stageOfRec(r);
    return `<li><button type="button" class="start-it" data-sid="${esc(r.id)}"><span class="num">${esc(dateLabel(r.date)||'방문일 미정')}</span><span class="tag st-${esc(s)}">${esc(s)}</span><b>${esc(r.org||r.contact||'(업체 미정)')}</b><small>${[r.people?`${esc(r.people)}명`:'', esc(firstContact(r)), ownerOf(r)?`담당 ${esc(ownerOf(r))}`:'', r.date && r.date<t?'지난 예약':''].filter(Boolean).join(' · ')}</small></button></li>`; }).join('');
  $('#startNew').hidden = isMobG() && !q;   // 휴대폰: 단체명을 적어야 새 통화 (업체 · 방문일 칸이 없어 이름 없이는 저장할 수 없으므로 · 2026-11-27)
  $('#startHint').textContent = !q ? ''
    : L.length ? `이미 있는 예약 ${L.length}건${L.length>30?' (가까운 30건만 보임)':''}`
    : `「${q}」(으)로 저장된 예약이 없습니다.`;
  $('#startNew').textContent = q ? `「${q}」 새 통화로 시작` : '단체명 없이 새 통화';
}
const startIsTel = q => /^[\d\s()+.-]+$/.test(q) && q.replace(/\D/g,'').length>=8;   // 전화번호로 보이는 글 (숫자 · - 만 · 8자리부터)
function startOpen(id){ const r=(cache||[]).find(x=>x.id===id); if(r) openRecord(r); }   // openRecord → newCall → endStart
function startNew(org){
  endStart(); $('#startQ').value='';
  if(org && startIsTel(org) && !isMobG()){ const p=SY.fmtPhone(org); rec.c0_phone=p; touched.add('c0_phone'); startTimer(); renderForm(); toast(`새 통화를 시작합니다 · 연락처 「${p}」`); }   // 전화번호 → 연락처 칸 (휴대폰은 업체명이 있어야 저장돼 예전처럼)
  else if(org){ rec.org=org; touched.add('org'); startTimer(); renderForm(); toast(`새 통화를 시작합니다 · 업체명 「${org}」`); }
  setTimeout(()=>{ const m=$('#memoBox'); if(m) m.focus(); }, 0);
  adminFirstPick();   // 관리자: 맨 먼저 영업 담당 (2026-12-15)
}
$('#startQ').addEventListener('input', paintStart);
$('#startQ').addEventListener('keydown', e=>{ if(e.key!=='Enter' || e.isComposing || e.keyCode===229) return; e.preventDefault();
  const q=$('#startQ').value.trim(), L=startHits(q); if(!q) return;
  if(!L.length){ startNew(q); return; }   // 없는 단체 → 새 통화에 업체명
  if(L.length===1){ startOpen(L[0].id); return; }   // 한 건뿐이면 바로 그 예약으로
  const f=$('#startList .start-it'); if(f) f.focus(); toast(`이미 있는 예약이 ${L.length}건입니다 · 골라 주세요 (새로 받는 예약이면 아래 버튼)`); });
$('#startList').addEventListener('click', e=>{ const b=e.target.closest('[data-sid]'); if(b) startOpen(b.dataset.sid); });
$('#startNew').onclick=()=>startNew($('#startQ').value.trim());
// ===== 휴대폰(너비 700px 아래 · 2026-11-27): 예약 메모 · 추후 과업만 보임 (예약 내용 · 가격표 · 수정 기록 · 머리줄의 편집 버튼은 css/group.css 맨 끝에서 숨김) =====
//  새 통화: 첫 화면에서 단체명을 적고 시작 (이름 없이는 안 됨) → 예약 메모 「저장」 때 예약상담으로 처음 저장 · 나머지 칸은 PC 에서
//  맨 위 제목 줄(#mobHead)은 어느 예약인지 읽기만 · 「다른 단체 찾기」 = 첫 화면(단체명으로 찾기)으로. 맨 아래 안내 글(#mobNote)은 group.html
//  과업 체크는 휴대폰에서 바로 저장 (PC 는 그대로: 과업의 「저장」 · 맨 위 저장 · 30초 자동 저장 — 휴대폰에는 맨 위 저장 버튼이 안 보여서)
function isMobG(){ return window.matchMedia('(max-width:700px)').matches; }
function paintMobHead(){
  try{ const el=$('#mobHead'); if(!el) return; const s=effStage(rec);
    el.innerHTML = `<div class="mh-row"><span class="tag st-${esc(s)}">${esc(s)}</span><span class="mh-sub">${[esc(dateLabel(rec.date)||'방문일 미정'), rec.people?`${esc(rec.people)}명`:''].filter(Boolean).join(' · ')}</span><button type="button" class="btn primary" id="mobFind">다른 단체 찾기</button></div><b class="mh-org">${esc(rec.org||'(업체 미정)')}</b>`;
  }catch(_){ /* 화면을 처음 그리는 중 (아직 준비 안 된 값) — 다음에 다시 그림 */ } }
$('#mobHead').addEventListener('click', e=>{ if(!e.target.closest('#mobFind')) return; guardLeave(()=>{ newCall(false); showStart(true); window.scrollTo(0,0); }); });
$('#taskList').addEventListener('change', e=>{ if(!isMobG() || e.target.type!=='checkbox') return;
  setTimeout(()=>{ if((editingId || canSave()) && !editLockBy && isDirty()) save(true); }, 300); });
window.matchMedia('(max-width:700px)').addEventListener?.('change', ()=>{ if(document.documentElement.classList.contains('g-start')) paintStart(); });   // 폭이 바뀌면 첫 화면 안내 글도 맞게
document.addEventListener('click', e=>{ if(e.target.id==='consultApplyBtn') setTimeout(()=>{ if($('#consultModal').hidden) endStart(); }, 0); });   // 단체상담 입력을 적용했으면 입력 화면으로


// ===== 예약 내용 「비고 멘트 재출력」: 지금 예약 내용으로 전산 비고 문구를 다시 만들어 팝업으로 (복사 · 직접 고친 과업 문구 바꾸기) =====
(function(){
  const erpTasks = () => tasks.filter(t=>(t.id==='erp'||t.id==='erpfix') && t.noteEdit);
  $('#noteRegenBtn').onclick = () => {
    if(!rec || (!rec.org && !rec.date)){ toast('업체나 방문일을 먼저 입력하세요.'); return; }
    $('#noteOut').value = erpNote(rec);
    const ed = (lockOwner || editLockBy) ? [] : erpTasks(); $('#noteApply').hidden = !ed.length;   // 남이 담당인 예약 · 다른 PC 에서 고치는 중: 보기 · 복사만 (과업 문구 바꾸기는 없음 · 2026-12-03)
    $('#noteHint').textContent = ed.length ? '추후 과업 「전산 예약」의 비고 문구는 직접 고친 것이라 예약 내용이 바뀌어도 그대로입니다. 이 멘트로 바꾸려면 「과업 문구도 이걸로 바꾸기」.' : '';
    $('#noteModal').hidden = false; $('#noteOut').focus(); $('#noteOut').setSelectionRange(0,0); $('#noteOut').scrollTop=0;
  };
  $('#noteCopy').onclick = () => copy($('#noteOut').value, '비고 멘트를 복사했습니다. 전산 비고에 붙여넣으세요.');
  $('#noteApply').onclick = () => { erpTasks().forEach(t=>t.noteEdit=''); renderTasks(); renderSide(); autoSave(); $('#noteApply').hidden=true; $('#noteHint').textContent='추후 과업 「전산 예약」 비고 문구도 이 멘트로 바꿨습니다.'; };
  const close = () => { $('#noteModal').hidden = true; };
  $('#noteClose').onclick = close;
  $('#noteModal').addEventListener('mousedown', e=>{ if(e.target.id==='noteModal') close(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#noteModal').hidden){ e.preventDefault(); close(); } });
})();

// ===== 사전답사 (예약 내용의 「사전답사」 버튼 · 견적서 앞) =====
// 팝업: 성명 · 연락처(기본 = 담당자 첫 줄) · 일자 · 인원 · 시간 → rec.tour. 정보가 있으면 추후 과업 「사전답사 전산 예약」(메모 = 답사 정보, 비고 문구 = <단체명> 사전답사/n명 현장 결제 필요)
function syncTourTask(){   // 답사 정보가 바뀌면 과업 메모도 (메모를 직접 고치지 않았으면)
  const t=tasks.find(x=>x.id==='tour'); if(!t || t.done) return;
  if(!t.memo || t.memo===t.memoTour){ t.memo=tourMemo(rec); t.memoTour=t.memo; }
}
function paintTourCk(){ const c=$('#ckTour'); if(c) c.checked=!!String(rec.tour||'').trim(); const b=$('#tourBtn'); if(b) b.classList.toggle('on', !!String(rec.tour||'').trim()); }
async function openTour(){
  await freshRec();   // 최신 내용(단체명 · 담당자 · 연락처)으로 (2026-11-19)
  const o=tourWithDefaults(rec, rec.tour);
  $('#tourName').value=o.name||''; $('#tourPhone').value=o.phone||''; $('#tourPeople').value=String(o.people||'').replace(/\D/g,''); $('#tourTime').value=o.time||'';
  const dv = /^\d{4}-\d{2}-\d{2}$/.test(o.date||'') ? o.date : '';
  $('#tourDateBox').innerHTML = dboxHTML('id="tourDate"', dv) + (o.date && !dv ? `<small class="hint" style="margin:0"> (적혀 있던 일자: ${esc(o.date)})</small>` : '');
  $('#tourModal').dataset.extra = JSON.stringify(o.extra||[]); $('#tourModal').dataset.rawDate = dv ? '' : (o.date||'');
  $('#tourClear').hidden = !String(rec.tour||'').trim();
  $('#tourModal').hidden=false; setTimeout(()=>$('#tourName').focus(),0);
}
const closeTour = () => { $('#tourModal').hidden=true; paintTourCk(); };
function setTour(v){ rec.tour=v; touched.add('tour'); syncTourTask(); startTimer(); renderSide(); renderTasks(); paintTourCk(); }
$('#tourBtn').onclick = openTour;
$('#ckTour').addEventListener('change', e=>{ if(e.target.checked){ e.target.checked=false; openTour(); return; }
  if(!confirm('사전답사 정보를 지울까요? (손대지 않은 과업 「사전답사 전산 예약」도 빠집니다)')){ e.target.checked=true; return; } setTour(''); toast('사전답사 정보를 지웠습니다.'); });
$('#tourSave').onclick = () => {
  let extra=[]; try{ extra=JSON.parse($('#tourModal').dataset.extra||'[]'); }catch(_){}
  const ppl=$('#tourPeople').value.replace(/\D/g,''), t=fmtTime($('#tourTime').value)||$('#tourTime').value.trim();
  const o={ name:$('#tourName').value.trim(), phone:fmtPhone($('#tourPhone').value.trim())||$('#tourPhone').value.trim(), date:$('#tourDate').value||$('#tourModal').dataset.rawDate||'', people: ppl ? ppl+'명' : '', time:t, extra };
  if(!o.date && !o.people && !o.time && !extra.length){ toast('일자 · 인원 · 시간 중 하나는 넣어 주세요.'); return; }
  setTour(tourJoin(o)); closeTour(); toast('사전답사 정보를 넣었습니다. 추후 과업 「사전답사 전산 예약」을 확인하세요.');
};
$('#tourClear').onclick = () => { if(!confirm('사전답사 정보를 지울까요?')) return; setTour(''); closeTour(); };
$('#tourClose').onclick = closeTour;
$('#tourModal').addEventListener('mousedown', e=>{ if(e.target.id==='tourModal') closeTour(); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#tourModal').hidden){ e.preventDefault(); closeTour(); } });
$('#tourTime').addEventListener('blur', e=>{ const t=fmtTime(e.target.value); if(t) e.target.value=t; });   // 1000 → 10:00
$('#tourPhone').addEventListener('blur', e=>{ const p=fmtPhone(e.target.value); if(p) e.target.value=p; });

// ===== 삭제 확인 팝업 (추후 과업 삭제 등): 「정말로 삭제할 건가요?」 → 삭제 · 취소 (Enter = 삭제, Esc = 취소) =====
let askOk=null;
function askDelete(msg, ok){ askOk=ok; document.getElementById('askMsg').textContent=msg; document.getElementById('askModal').hidden=false; setTimeout(()=>document.getElementById('askNo').focus(),0); }
const closeAsk = () => { document.getElementById('askModal').hidden=true; askOk=null; };
// 2026-12-04: onclick 이 아니라 addEventListener — js/common.js 의 SY.ask 가 화면을 연 뒤(DOMContentLoaded) #askYes · #askNo 의 onclick 을 덮어써서 「삭제」를 눌러도 창만 닫히고 지워지지 않았음(예약 메모 지우기 · 과업 삭제 등 · 근무일정표 12-03 과 같은 까닭)
document.getElementById('askNo').addEventListener('click', closeAsk);
document.getElementById('askYes').addEventListener('click', () => { const f=askOk; closeAsk(); if(f) f(); });
document.getElementById('askModal').addEventListener('mousedown', e=>{ if(e.target.id==='askModal') closeAsk(); });
document.addEventListener('keydown', e=>{ if(document.getElementById('askModal').hidden) return; if(e.key==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); closeAsk(); } }, true);
// 과업의 하위 과업(견적서 생성 · 전송 · NAS 등) · 직접 추가한 세부 과제가 모두 체크됐는지 (없으면 true)
function taskSubsDone(t){ const ds=DOC_SUBS[t.id]; return (!ds || !t.subs || ds.every(([k])=>t.subs[k])) && (t.xsubs||[]).every(x=>x.done); }

// 예약 메모 저장 (2026-11-24): 「저장」 버튼 · 영업 담당이 아니면 쓰고 1.5초 뒤 · 칸을 나가면 바로 저장 (예전엔 30초 자동 저장만이라 그 전에 나가면 안 남았음)
let memoLockT=0;
$('#memoBox').addEventListener('input', ()=>{ if(!(lockOwner || editLockBy)) return; clearTimeout(memoLockT); const ms=$('#memoSt'); if(ms){ ms.textContent='저장 안 함'; ms.className='memo-st'; } memoLockT=setTimeout(()=>saveLockedParts(), 1500); });
$('#memoBox').addEventListener('blur', ()=>{ if(!(lockOwner || editLockBy)) return; clearTimeout(memoLockT); saveLockedParts(); });
// 예약 메모 기록 고치기 · 지우기 · 되살리기 (2026-11-27): 줄을 없애지 않고 표시만 남김 (ed = 고침 · del = 지움) · 영업 담당은 모두, 담당이 아니면 내가 적은 기록만 (noteCan)
function noteTouched(){ renderNotes();
  if(lockOwner || editLockBy){ clearTimeout(memoLockT); const ms=$('#memoSt'); if(ms){ ms.textContent='저장 안 함'; ms.className='memo-st'; } memoLockT=setTimeout(()=>saveLockedParts(), 1500); }
  else { renderTasks(); if(window.__autoReady){ scheduleAuto(); saveViewSoon(); } } }
//  2026-12-09: 고치기 · 지우기 · 되살리기는 그 메모의 「고치는 중」을 잡은 뒤에 (noteLockTake — 남이 고치는 중이면 알리고 그만) · 끝나면 바로 저장하고 풀어 줌(noteSaveFree)
let noteBusy=false;
$('#noteList').addEventListener('click', async e=>{
  const b=e.target.closest('button'); if(!b) return; const id=b.dataset.nedit||b.dataset.ndel||b.dataset.nback||b.dataset.nshow||b.dataset.nok||b.dataset.ncancel; let n=notes.find(x=>x.id===id); if(!n) return;
  const me=savedOwner()||'', set=o=>{ notes=notes.map(x=>x.id===id ? o : x); noteOwn.add(id); }, rid=editingId;
  const take=async()=>{ if(noteBusy) return false; noteBusy=true; let by=''; try{ by=await noteLockTake(id); }finally{ noteBusy=false; } if(by){ noteBusyMsg(by); return false; } if(editingId!==rid){ noteLockFree(); return false; } n=notes.find(x=>x.id===id); if(!n || !noteCan(n)){ noteLockFree(); return false; } return true; };
  if(b.dataset.nshow){ noteShown.has(id) ? noteShown.delete(id) : noteShown.add(id); renderNotes(); return; }
  if(b.dataset.ncancel){ noteEditId=''; noteLockFree(); renderNotes(); return; }
  if(!noteCan(n)) return;
  if(b.dataset.nedit){ if(!(await take())) return; if(n.del){ noteLockFree(); renderNotes(); toast('그사이 지워진 메모입니다.'); return; }
    noteEditId=id; renderNotes(); const ta=$('#noteList .note-edit'); if(ta){ ta.style.height=Math.min(200, ta.scrollHeight+4)+'px'; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); ta.closest('li').scrollIntoView({block:'nearest'}); } return; }
  if(b.dataset.nok){ const ta=b.closest('li').querySelector('.note-edit'), v=String(ta.value||'').trim(), now=new Date().toISOString();
    if(!v){ toast('빈 글로는 고칠 수 없습니다. 없애려면 「지우기」를 눌러 주세요.'); return; }
    noteEditId=''; if(v!==String(n.text||'').trim()){ set({...n, text:v, ed:{t:now, by:me}, eds:[...(n.eds||[]), {t:now, by:me, from:String(n.text||'')}].slice(-20)}); noteTouched(); noteSaveFree(); } else { noteLockFree(); renderNotes(); } return; }   // eds = 고치기 전 글(수정 기록 창에서 봄)
  if(b.dataset.ndel){ askDelete('이 예약 메모를 지울까요? 예약 메모 칸에서는 사라지고, 「수정 기록」 버튼에서 내용을 다시 보거나 되살릴 수 있습니다.', async ()=>{ if(!(await take())) return; if(n.del){ noteLockFree(); renderNotes(); return; } set({...n, del:{t:new Date().toISOString(), by:me}}); noteTouched(); noteSaveFree(); }); return; }
  if(b.dataset.nback){ if(!(await take())) return; const o={...n}; delete o.del; set(o); noteTouched(); noteSaveFree(); }
});
$('#noteList').addEventListener('keydown', e=>{ if(!e.target.closest('.note-edit')) return; if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); noteEditId=''; noteLockFree(); renderNotes(); } else if(e.key==='Enter' && (e.ctrlKey||e.metaKey)){ e.preventDefault(); const ok=e.target.closest('li').querySelector('[data-nok]'); if(ok) ok.click(); } });
// 예약 메모 수정 기록 창 (같은 날 다섯 번째 · 운영팀: 예약 메모 칸에는 지금 유효한 메모만 · 고친 것 · 지운 것은 「수정 기록」 버튼에서)
//  지운 메모(del) = 내용 · 누가 언제 지웠는지 · 되살리기 / 고친 메모(eds · 예전 것은 ed 만) = 고치기 전 글과 고친 뒤 글. 최근 것부터.
function noteHistRender(){
  const m=document.getElementById('noteHistModal'); if(!m) return; const ev=[], who=n=>`${n.t?esc(dtLabel(n.t)):'예전 메모'}${n.by?` · ${esc(n.by)}`:''}`;
  notes.forEach(n=>{ const E=n.eds||[];
    E.forEach((e,i)=>ev.push({t:e.t, html:`<div class="nh-h"><b>고침</b><span>${esc(dtLabel(e.t))}${e.by?` · ${esc(e.by)}`:''}</span><span>(적은 것 ${who(n)})</span></div><div class="nh-tx old"><small>고치기 전</small>${esc(e.from)}</div><div class="nh-tx"><small>고친 뒤</small>${esc(i<E.length-1 ? E[i+1].from : n.text)}</div>`}));
    if(n.ed && !E.length) ev.push({t:n.ed.t, html:`<div class="nh-h"><b>고침</b><span>${esc(dtLabel(n.ed.t))}${n.ed.by?` · ${esc(n.ed.by)}`:''}</span><span>(적은 것 ${who(n)})</span></div><div class="nh-tx"><small>고친 뒤 (고치기 전 글은 남아 있지 않습니다)</small>${esc(n.text)}</div>`});
    if(n.del) ev.push({t:n.del.t||'~', html:`<div class="nh-h"><b>지움</b><span>${n.del.t?esc(dtLabel(n.del.t)):''}${n.del.by?` · ${esc(n.del.by)}`:''}</span><span>(적은 것 ${who(n)})</span>${noteCan(n)?`<button type="button" class="btn" data-nhback="${esc(n.id)}">되살리기</button>`:''}</div><div class="nh-tx">${esc(n.text)}</div>`}); });
  ev.sort((a,b)=>String(b.t).localeCompare(String(a.t)));
  m.querySelector('#noteHistBody').innerHTML = ev.length ? `<ul class="nh-list">${ev.map(e=>`<li>${e.html}</li>`).join('')}</ul>` : '<p class="nh-none">고치거나 지운 예약 메모가 없습니다.</p>'; }
function noteHistOpen(){
  let m=document.getElementById('noteHistModal');
  if(!m){ m=document.createElement('div'); m.id='noteHistModal'; m.className='modal'; m.hidden=true;
    m.innerHTML='<section class="panel note-hist" role="dialog" aria-modal="true" aria-labelledby="noteHistT" tabindex="-1"><h2 id="noteHistT">예약 메모 수정 기록</h2><button type="button" class="win-x" id="noteHistX" title="닫기 (Esc)" aria-label="닫기">×</button><div id="noteHistBody" style="display:flex;flex-direction:column;min-height:0"></div></section>';
    document.body.appendChild(m);
    m.addEventListener('mousedown', e=>{ if(e.target===m) m.hidden=true; }); m.querySelector('#noteHistX').onclick=()=>{ m.hidden=true; };
    m.addEventListener('click', async e=>{ const b=e.target.closest('[data-nhback]'); if(!b) return; const id=b.dataset.nhback; let n=notes.find(x=>x.id===id); if(!n || !noteCan(n)) return;
      { const by=await noteLockTake(id); if(by){ noteBusyMsg(by); return; } n=notes.find(x=>x.id===id); if(!n || !noteCan(n) || !n.del){ noteLockFree(); noteHistRender(); return; } }   // 그 메모의 「고치는 중」을 잡은 뒤에 (2026-12-09)
      const o={...n, eds:[...(n.eds||[])]}; delete o.del; notes=notes.map(x=>x.id===id ? o : x); noteOwn.add(id); noteTouched(); noteSaveFree(); renderNotes(true); noteHistRender(); toast('메모를 되살렸습니다.'); });
    document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !m.hidden){ e.preventDefault(); e.stopPropagation(); m.hidden=true; } }, true); }
  noteHistRender(); m.hidden=false; setTimeout(()=>m.querySelector('.note-hist').focus(), 0); }
$('#memoHistBtn').addEventListener('click', noteHistOpen);
// 적는 자리의 Enter (같은 날 네 번째 · 채팅 입력창처럼): Enter = 저장(기록으로 쌓기) · Shift+Enter = 줄바꿈 · Ctrl+Enter 도 저장 · 한글을 조합하는 중의 Enter 는 그대로 둠
$('#memoBox').addEventListener('keydown', e=>{ if(e.key!=='Enter' || e.shiftKey || e.altKey || e.isComposing || e.keyCode===229) return; e.preventDefault(); if(String($('#memoBox').value||'').trim()) $('#memoSave').click(); });
// 아직 저장한 적 없는 새 통화(PC): 예약을 저장할 수 없으니 적은 글을 화면의 기록으로만 쌓아 둠 — 맨 위 「저장」 · 자동 저장 때 함께 저장됨
function noteStackLocal(){ const d=noteDraft(); if(!d) return false; notes=noteSort([...notes.filter(n=>n.id!==d.id), d]); $('#memoBox').value=''; noteDraftId=''; noteDraftT=''; noteFiles=[]; renderNotes(true); renderTasks(); if(window.__autoReady){ scheduleAuto(); saveViewSoon(); } return true; }
$('#memoSave').addEventListener('click', async ()=>{
  if(!editingId && !(isMobG() && canSave() && !lockOwner)){ if(noteStackLocal()){ const ms=$('#memoSt'); if(ms){ ms.textContent='저장 안 함'; ms.className='memo-st'; } if(!canSave()) toast('메모를 쌓아 두었습니다. 업체나 방문일을 넣고 맨 위 「저장」을 누르면 함께 저장됩니다.'); } $('#memoBox').focus(); return; }   // 휴대폰의 새 통화(단체명만 있음)는 여기서 처음 저장 (휴대폰에는 맨 위 저장 버튼이 없어서 · 2026-11-27)
  clearTimeout(memoLockT); const ms=$('#memoSt');
  if(lockOwner || editLockBy){ await saveLockedCommit(); if(ms && ms.textContent==='저장 안 함'){ ms.textContent='바뀐 것 없음'; } return; }
  await save(); if(ms){ ms.textContent=`저장됨 ${new Date().toTimeString().slice(0,5)}`; ms.className='memo-st ok'; } });

// ===================== 메모 첨부 (2026-12-03 · 운영팀 「참고자료는 메모에 넣을 수 있도록 · 자료도 첨부하고 그에 대한 설명도」) =====================
// 적는 줄 왼쪽 📎 → 파일을 고르면 바로 서버에 올림(서버 동작 upload · 사업자등록증과 같은 길) → 적는 자리에 「📎 파일이름」 줄 · 그 위에 설명을 적고 「저장」
// 기록의 files 로 남고 화면에서는 누르면 열리는 링크 (08-history-save.js noteFilesIn · noteFilesHTML). 영업 담당이 아니어도 메모처럼 붙일 수 있음
var memoUpBusy=false;
const MEMO_MIME=/^(image\/(jpeg|png|gif|webp|heic|heif)|application\/pdf|application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet|application\/vnd\.ms-powerpoint|application\/vnd\.openxmlformats-officedocument\.presentationml\.presentation)$/;   // 파워포인트(ppt · pptx)도 (2026-12-10 · 서버 api 33 의 UPLOAD_TYPES 와 같게)
async function memoAttach(file){
  if(memoUpBusy) return;
  if(!getKey()){ toast('공유 기록에 연결된 뒤에 올릴 수 있습니다.'); return; }
  const ext=(file.name.match(/\.[A-Za-z0-9]{1,5}$/)||[''])[0].toLowerCase();
  const mime=file.type || ({'.pdf':'application/pdf', '.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.ppt':'application/vnd.ms-powerpoint', '.pptx':'application/vnd.openxmlformats-officedocument.presentationml.presentation', '.heic':'image/heic'})[ext] || '';   // 오피스가 없는 PC 는 file.type 이 비어 옴 → 이름 끝으로
  if(!MEMO_MIME.test(mime)){ toast('사진 · PDF · 엑셀(xlsx) · 파워포인트(ppt · pptx)만 붙일 수 있습니다.'); return; }
  if(file.size > 10*1024*1024){ toast('10MB 이하 파일만 붙일 수 있습니다.'); return; }
  const lab=$('#memoAtt'); memoUpBusy=true; lab.classList.add('busy'); lab.title='올리는 중…';
  try{
    const data = await new Promise((ok,no)=>{ const fr=new FileReader(); fr.onload=()=>ok(String(fr.result).split(',')[1]); fr.onerror=()=>no(fr.error); fr.readAsDataURL(file); });
    const j = await SY.call({action:'upload', name:file.name, mime, data, org:rec.org||'', date:rec.date||'', kind:file.name.replace(/\.[A-Za-z0-9]{1,5}$/,'')||'메모 첨부'});
    const name=String(file.name).replace(/[\r\n]+/g,' ').trim();
    noteFiles.push({id:j.file.id, name, url:j.file.url, mime, size:file.size});
    const mb=$('#memoBox'), was=String(mb.value||''), line=NOTE_CLIP+name;
    mb.value = was.trim() ? was.replace(/\s+$/,'')+'\n'+line : '\n'+line;   // 비어 있으면 첫 줄을 비워 두고 커서를 거기에 = 바로 설명을 적게
    mb.focus(); const at = was.trim() ? mb.value.length : 0; mb.setSelectionRange(at, at);
    mb.dispatchEvent(new Event('input', {bubbles:true})); noteGrow();
  }catch(e){ toast('올리지 못했습니다: '+e.message); }
  memoUpBusy=false; lab.classList.remove('busy'); lab.title='파일 첨부 (사진 · PDF · 엑셀 · 파워포인트 · 10MB)';
}
$('#memoFile').addEventListener('change', e=>{ const f=e.target.files[0]; e.target.value=''; if(f) memoAttach(f); });
// 넓은 PC(3열)에서 1열 · 3열 윗부분 고정 (2026-12-03 · css/group.css 「1열 · 3열 윗부분 고정」): 머리줄 높이를 재어 --g-head-h 로 (글자 크기 · 줄바꿈으로 바뀜) · 예약을 열면 두 열의 스크롤을 맨 위로
(function(){ const hd=document.querySelector('body > header'); if(!hd) return;
  const set=()=>document.documentElement.style.setProperty('--g-head-h', Math.round(hd.getBoundingClientRect().height)+'px');
  set(); try{ new ResizeObserver(set).observe(hd); }catch(_){ addEventListener('resize', set); } })();
function pinScrollTop(){ ['#form','#taskList'].forEach(s=>{ const el=$(s); if(el) el.scrollTop=0; }); }
