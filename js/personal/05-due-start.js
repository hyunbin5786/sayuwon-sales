// ▣ js/personal/05-due-start.js — 마감이 된 추후 과업 알림 창 · ?open= 으로 통화 열기 · 첫 화면(전화번호로 먼저 찾기) · 삭제 확인 · 단체고객 응대로 변경 · 저장 안 한 변경 표시(노란 점)
// ===================== 마감이 된 추후 과업 알림: 오전 8시 · 11시 · 오후 1시 · 5시 =====================
// 그 시각이 지나고 처음 화면을 볼 때 (시각마다 한 번, 단체 화면과 같은 기록이라 두 화면에서 두 번 뜨지 않음). 내 개인고객 과업 + 내가 영업 담당인 단체 과업
const TASK_SLOT_LS='sayuwon_task_slot', QUIET_MS=30*60e3;   // 알림 시각 = 나의 할일 설정(SY_ALERT · js/common.js · 2026-11-25) · 알림은 따로 뜨는 창(group.html?alert=1) · 끝내 안 열리면 이 화면 팝업
let groupMine=[], etcRowsP=[];   // etcRowsP = 직접 넣은 업무(통화 구분 「개인업무」) 줄 — 알림을 띄울지 셀 때만 씀 (2026-11-26)
// 나의 할일 버튼 옆 빨간 표시: 마감이 오늘이거나 지난 내 과업 수 (개인 + 내가 영업 담당인 단체, 단체 화면과 같은 모양)
// 2026-11-27 다시 고침 — 이 숫자 = 나의 할일 「오늘 마감」 줄 수 그대로: 보이지 않는 과업 계산 창(group.html?my=1&embed=1&engine=1 · 첫 화면의 #dashEngine 과 같은 것)을 띄워
//  나의 할일의 목록(js/group/14-task-sim.js myDueList)을 읽어 그 길이를 씀. 단체 과업은 단체 화면의 규칙으로 계산해야 맞아서(저장 안 된 과업 · 예약 내용으로 이미 끝난 과업 · 단계별로 안 보이는 과업) 이 화면에서 따로 셀 수 없음.
//  예전엔 여기서 저장된 과업을 그대로 세어, 삭제한 과업 · 다른 담당자의 준비 과업 · 상담 단계라 나의 할일에 안 보이는 과업까지 세었음 (「오늘 마감」은 2개인데 헤더는 3).
//  계산 창이 준비되기 전 몇 초(또는 끝내 안 뜰 때)만 아래 myDueRough — 저장된 과업으로 어림 (삭제한 것 · 남이 맡은 것은 뺌)
let myEng=null;
function myEngine(){ try{ const w=myEng && myEng.contentWindow; return w && typeof w.myDueList==='function' && w.__tasksReady && w.eval('typeof quoteCat!=="undefined" && !!quoteCat') && (w.savedOwner()||'')===(user.name||'') ? w : null; }catch(_){ return null; } }
function startMyEngine(){ if(myEng || (/[?&]embed=1/.test(location.search) && window.parent!==window) || !user.name) return;   // 첫 화면이 창으로 띄운 개인고객 화면(embed)에서는 안 띄움 (헤더가 없음)
  myEng=document.createElement('iframe'); myEng.hidden=true; myEng.style.display='none'; myEng.title='과업 계산'; myEng.setAttribute('aria-hidden','true'); myEng.tabIndex=-1;
  myEng.src='group.html?my=1&embed=1&engine=1&t='+Date.now(); document.body.appendChild(myEng);
  let n=0; const t=setInterval(()=>{ n++; if(myEngine()){ clearInterval(t); paintMyCount(); } else if(n>80) clearInterval(t); }, 500); }
window.addEventListener('message', e=>{ if(myEng && e.source===myEng.contentWindow && e.data && e.data.type==='sy-my' && e.data.ev==='due') paintMyCount(); });   // 목록이 바뀌면 계산 창이 알림
const pMine = (r, t, me) => { if(!me) return false; const L=SY.whoList(t); return L.length ? L.includes(me) : SY.taskOwn(r)===me; };   // 관리자 계정은 과업 담당이 아님 (2026-12-16 · SY.taskOwn)   // 개인고객 과업이 나의 것인지: 과업 담당(who · 2026-11-30)이 있으면 그 사람, 없으면 통화 담당
const myGroupTask = (t, me) => !t.done && !t.removed && (!SY.whoList(t).length || SY.whoList(t).includes(me));
function myDueRough(){ const today=todayYmd(), me=user.name||''; let n=0;
  shown().forEach(r=>tasksOfItem(r).forEach(t=>{ if(pMine(r, t, me) && !t.done && (t.due||today)<=today) n++; }));
  groupMine.forEach(r=>tasksOfItem(r).forEach(t=>{ if(myGroupTask(t, me) && t.due && t.due<=today) n++; }));
  etcRowsP.forEach(r=>{ let d=null; try{ const j=JSON.parse(r.history||'{}'); d=j && j.kind ? (j.d||{}) : null; }catch(_){} if(d && SY.ownersOf(d, r).includes(me) && SY_TASK.pending(d).length) n++; });   // 직접 넣은 업무는 업무마다 한 번
  return n; }
function paintMyCount(){ let n; try{ const E=myEngine(); n = E ? E.myDueList().length : myDueRough(); }catch(_){ n=myDueRough(); }
  const b=$('#myCount'); b.hidden=!n; b.textContent = n ? `과업 ${n}` : ''; }
// 2026-11-26: 알림 = 캘린더처럼 따로 뜨는 창(group.html?alert=1 · SY_ALERT.show — 브라우저가 막으면 화면을 처음 누를 때 엶) · 나의 할일에 있는 것 모두
//  (개인고객 · 단체 과업 + 직접 넣은 업무 + 내가 맡은 고객 견적 요청) · 「완료」 버튼은 없앰. 아래 이 화면 팝업은 그 창이 끝내 안 열릴 때만
//  2026-11-27: 과업 계산 창이 준비돼 있으면 단체 화면의 알림 목록(alertList = 나의 할일 「오늘 마감」에서 넣은 지 30분 안 된 것만 뺀 것)을 그대로 씀 — 헤더 숫자와 같은 기준
const engAlert = () => { try{ const E=myEngine(); return E ? E.alertList().filter(T=>T.kind!=='q') : null; }catch(_){ return null; } };   // 견적 요청은 아래 dueExtra 가 따로 셈
function dueNow(){
  const A=engAlert(); if(A) return A.filter(T=>T.kind!=='e').map(T=>({r:T._r, t:{...T._t, title:T.title, due:T.due}, personal:T.kind==='p'}));
  const nowD=new Date(), today=todayYmd(), me=user.name||'', fresh = t => +nowD - (+new Date(t.dueSetAt||t.at||0)||0) < QUIET_MS, due=[];
  shown().forEach(r=>tasksOfItem(r).forEach(t=>{ const d=t.due||today; if(pMine(r, t, me) && !t.done && d<=today && !fresh(t)) due.push({r, t:{...t, due:d}, personal:true}); }));
  groupMine.forEach(r=>tasksOfItem(r).forEach(t=>{ const d=t.due||String(r.saved||'').slice(0,10)||today; if(myGroupTask(t, me) && d<=today && !fresh(t)) due.push({r, t:{...t, due:d}}); }));
  return due.sort((a,b)=>a.t.due.localeCompare(b.t.due));
}
// 직접 넣은 업무 가운데 오늘 할 것 · 안 한 지난 것의 수 + 내가 맡은 고객 견적 요청 수 (규칙은 js/common.js SY_TASK · SY_ALERT.quoteReqs — 나의 할일과 같음)
function dueExtra(){ const me=user.name||'', now=Date.now(), old = s => now - (+new Date(s||0)||0) >= QUIET_MS, A=engAlert(); let n=0;
  if(A) n=A.filter(T=>T.kind==='e').length;
  else etcRowsP.forEach(r=>{ let d=null; try{ const j=JSON.parse(r.history||'{}'); d=j && j.kind ? (j.d||{}) : null; }catch(_){} if(d && SY.ownersOf(d, r).includes(me) && old(r.saved) && SY_TASK.pending(d).length) n++; });
  return n + SY_ALERT.quoteReqs(me).filter(q=>old(q.at)).length; }
function checkDue(){
  const k=SY_ALERT.keyNow(); if(!k || SY_ALERT.seen(k)) return;
  if(document.querySelector('.modal:not([hidden])')) return;
  if(!dueNow().length && !dueExtra()) return;
  SY_ALERT.show(paintDue, dueNow().length + dueExtra());
}
function paintDue(){ const due=dueNow(), extra=dueExtra(), today=todayYmd(); if(!due.length && !extra) return;
  $('#dueList').innerHTML = due.map(({r,t,personal})=>{ const late=t.due<today;
    return `<li class="${late?'late':'today'}"><span class="who"><span class="tag">${personal?'개인':'단체'}</span> <b>${esc(personal ? (r.contact||'(이름 없음)') : (r.org||r.contact||'(업체 미정)'))}</b>${personal&&r.phone?` · ${esc(r.phone)}`:''}${!personal&&r.date?` · 방문 ${esc(dLabel(r.date))}`:''}<br><b class="t">${esc(t.title)}</b> <small class="hint" style="display:inline">마감 ${esc(dLabel(t.due))} ${late?'(지남)':'(오늘)'}</small></span>`
      + SY.openIcon(personal ? `data-dopen="${esc(r.id)}"` : `data-gopen="${esc(r.id)}"`) + `</li>`; }).join('')
    + (extra ? `<li class="today"><span class="who"><span class="tag">업무</span> <b>직접 넣은 업무 · 견적 요청 ${extra}개</b></span></li>` : '');
  $('#dueTitle').innerHTML = `과업 알림 <small><b class="cnt-late">지남 ${due.filter(o=>o.t.due<today).length}</b> · <b class="cnt-today">오늘 ${due.filter(o=>o.t.due>=today).length}</b></small>`;
  $('#dueModal').hidden=false;
}
$('#dueClose').onclick=()=>{ $('#dueModal').hidden=true; };
$('#dueList').addEventListener('click', e=>{ const d=e.target.dataset;
  if(d.dopen){ $('#dueModal').hidden=true; openItem(d.dopen); return; }
  if(d.gopen){ $('#dueModal').hidden=true; location.href='group.html?open='+encodeURIComponent(d.gopen); return; }
});
document.addEventListener('keydown', e=>{ if(e.key==='Escape'){ if(!$('#pdelModal').hidden){ closePdel(); } else if(!$('#allModal').hidden){ $('#allModal').hidden=true; } else if(!$('#dueModal').hidden){ $('#dueModal').hidden=true; } } });
setInterval(checkDue, 60000);   // 1분마다 알림 시각인지 확인
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) checkDue(); });   // 탭으로 돌아오면 바로 (2026-12-02)
// 나의 할일에서 개인고객 과업을 누르면 personal.html?open=통화ID → 그 통화를 엶 (목록을 받은 뒤)
let openId = new URLSearchParams(location.search).get('open');
function tryOpen(){ if(!openId) return; if(shown().some(x=>x.id===openId)){ const id=openId; openId=null; history.replaceState(null,'',location.pathname); openItem(id); } }
enhanceDates();   // 방문 희망일 / 예약일 · 과업 마감일: 누르면 달력 · 칸 안에 (요일)
// ===== 첫 화면: 전화번호로 먼저 찾기 (2026-12-04 · 단체 화면 js/group/15-lock-popups.js showStart 와 같은 흐름) =====
//  들어오면 전화번호 칸 하나만(010- 이 들어 있고 초점) — 번호를 치면 그 번호로 저장된 통화가 아래에(누르면 그 통화) · Enter 에 없는 번호면 새 통화(연락처에 그 번호)
//  건너뛰는 때: ?open= 으로 통화를 열 때 · 첫 화면 창(embed) / 걷히는 때: 통화를 열거나(openItem) 새 통화를 시작하면 · 「＋ 새 응대」(Alt+N)는 다시 이 첫 화면으로
const startOn = () => document.documentElement.classList.contains('p-start');
function showStart(){
  if(openId || document.documentElement.classList.contains('my-embed')) return;
  document.documentElement.classList.add('p-start');
  { const h=document.querySelector('body > header'); if(h) document.documentElement.style.setProperty('--start-top', Math.round(h.getBoundingClientRect().bottom)+'px'); }
  const q=$('#startQ'); q.value='010-'; q.dataset.autop='1'; paintStart();
  setTimeout(()=>{ q.focus(); try{ q.setSelectionRange(4,4); }catch(_){} }, 0);
}
function endStart(){ document.documentElement.classList.remove('p-start'); }
const startDigits = () => String($('#startQ').value||'').replace(/\D/g,'');
const startMin = qd => qd.startsWith('010') ? 7 : 4;   // 010 으로 시작하면 뒤 네 자리까지 쳐야 찾음 (010-1 만으로 수십 건이 뜨지 않게)
function startHits(){ const qd=startDigits(); if(qd.length<startMin(qd)) return [];
  return shown().filter(r=>String(r.phone||'').replace(/\D/g,'').includes(qd)).sort((a,b)=>String(startReg(b)).localeCompare(String(startReg(a)))); }   // 기간 상관없이 모든 통화 · 등록일(통화 시작) 최근 것부터 (2026-12-04)
const startReg = r => r.callStart || r.saved || '';   // 등록일 = 그 통화를 처음 받은 때 (고쳐 저장해도 바뀌지 않음)
function paintStart(){
  const v=String($('#startQ').value||'').trim(), qd=startDigits(), typed=!SY.telBlank(v) && !!qd, L=startHits();
  $('#startList').innerHTML = L.slice(0,30).map(r=>{ const f=fromItem(r), left=f.tasks.filter(t=>!t.done && !t.removed).length, d=new Date(startReg(r));
    return `<li><button type="button" class="start-it" data-sid="${esc(r.id)}"><span class="num">${isNaN(d)?'':esc((d.getFullYear()!==new Date().getFullYear()?d.getFullYear()+'. ':'')+dLabel(ymd(d)))}</span>${f.cat?`<span class="tag">${esc(f.cat)}</span>`:''}<b>${esc(f.name||'(이름 없음)')}</b><small>${[esc(f.phone), esc(String(f.note||'').split(/\n/)[0].slice(0,60)), left?`남은 과업 ${left}`:'', esc(SY.realName(r.takenBy||r.owner, r))].filter(Boolean).join(' · ')}</small></button></li>`; }).join('');
  $('#startHint').textContent = !typed || qd.length<startMin(qd) ? ''
    : pWaiting() ? '저장된 통화를 받는 중입니다…'
    : L.length ? `이 번호로 저장된 통화 ${L.length}건${L.length>30?' (최근 30건만 보임)':''}`
    : `「${fmtPhone(v)||v}」(으)로 저장된 통화가 없습니다.`;
  $('#startNew').textContent = typed ? `「${fmtPhone(v)||v}」 새 통화로 시작` : '전화번호 없이 새 통화';
}
function startNew(){
  const v=$('#startQ').value, ph=SY.telBlank(v) ? '' : (fmtPhone(v)||String(v).trim()), prev=startHits().find(r=>r.contact);
  endStart(); $('#startQ').value='';
  if(!newCall()) return;
  if(ph){ form.phone=ph; if(prev) form.name=prev.contact; paintForm(true); touch(); toast(`새 통화를 시작합니다 · ${ph}`); }
  setTimeout(()=>{ const el=form.name ? $('#fNote') : $('#fName'); if(el) el.focus(); }, 0);
}
document.addEventListener('input', e=>{ if(e.target && e.target.id==='startQ') paintStart(); });   // 공통 전화 칸 처리(js/common.js)가 모양을 맞춘 뒤
$('#startQ').addEventListener('focusout', ()=>setTimeout(()=>{ const q=$('#startQ'); if(startOn() && !q.value){ q.value='010-'; q.dataset.autop='1'; paintStart(); } }, 0));   // 칸을 떠나도 010- 은 그대로 보이게
$('#startQ').addEventListener('keydown', e=>{ if(e.key!=='Enter' || e.isComposing || e.keyCode===229) return; e.preventDefault();
  if(SY.telBlank($('#startQ').value) || !startDigits()) return;
  if(pWaiting()){ toast('저장된 통화를 받는 중입니다 · 잠시 뒤 다시 눌러 주세요.'); return; }
  const L=startHits(); if(!L.length){ startNew(); return; }   // 없는 번호 → 바로 새 통화 (연락처에 그 번호)
  const f=$('#startList .start-it'); if(f) f.focus(); });
$('#startList').addEventListener('click', e=>{ const b=e.target.closest('[data-sid]'); if(b) openItem(b.dataset.sid); });
$('#startNew').onclick=startNew;
// 「메일 포워딩」 (2026-12-08 운영팀 「전화번호 없이 새 통화 옆에 · 누르면 구분은 메일로 자동으로」): 전화번호 없이 새 기록 + 채널 「메일」 · 구분 「메일포워딩」이 골라진 채로
//  칸에 번호를 쳐 두었어도 넣지 않음 · 이름표는 목록에 있는 것만 고름(없으면 그 줄은 기본 그대로 · 목록에 스스로 더하지 않음) · 「메일 제목」 칸에 초점
function startMail(){
  endStart(); $('#startQ').value='';
  if(!newCall()) return;
  const ch=pchans().find(c=>c==='메일') || pchans().find(isMailCh), cs=pcats(), cat=cs.find(c=>c.replace(/\s/g,'')==='메일포워딩') || cs.find(isMailCh);
  if(ch) form.channel=ch; if(cat) form.cat=cat;
  if(ch || cat){ saved=JSON.stringify(form); paintForm(true); }   // 고른 것만으로는 「저장하지 않은 내용」으로 치지 않음 (새 통화의 기본 값과 같게)
  setTimeout(()=>{ const el=$('#fNote'); if(el) el.focus(); }, 0);
}
$('#startMail').onclick=startMail;
paintForm(); renderLists(); paintSync(); showStart(); tryOpen(); flush();   // showStart 먼저 — ?open= 이면 첫 화면을 건너뜀

// ===== 삭제 확인 팝업 (추후 과업 삭제 등): 「정말로 삭제할 건가요?」 → 삭제 · 취소 (Enter = 삭제, Esc = 취소) =====
let askOk=null;
function askDelete(msg, ok, title='삭제 확인', yes='삭제'){ askOk=ok; document.getElementById('askTitle').textContent=title; document.getElementById('askYes').textContent=yes; document.getElementById('askMsg').textContent=msg; document.getElementById('askModal').hidden=false; setTimeout(()=>document.getElementById('askNo').focus(),0); }
// ===== 단체고객 응대로 변경 (2026-11-19): 듣다 보니 단체 문의인 통화 → 같은 기록을 단체 예약(예약상담)으로 바꿔 단체 화면에서 이어서 =====
// 성함 · 연락처 · 방문일 · 인원 · 문의 내용(메모) · 지금까지 기록은 그대로, 개인고객 자동 과업(문의 처리)은 뺌, 영업 담당 = 바꾼 사람
async function toGroup(){
  if(!hasContent()){ toast('문의 내용이나 고객 정보를 넣어 주세요.'); return; }
  if(!getKey()){ toast(SY.authFail()); return; }
  clearTimeout(autoT);
  const it=toItem(), now=new Date().toISOString();
  let h={}; try{ h=JSON.parse(it.history||'{}')||{}; }catch(_){}
  const g={ ...it, callType:'예약상담', owner:user.name||it.takenBy||'', memo:'', pay:'미정', vehicle:'미정',
    summary:`예약상담 · ${String(it.note||'').split(/\n/)[0].slice(0,60)}`.replace(/ · $/,''),
    history: JSON.stringify({ h:[...(h.h||[]), {t:now, by:user.name||'', what:'[변경] 개인고객 응대 → 단체고객 응대 (예약상담)'}], tasks:(h.tasks||[]).filter(t=>t.id!=='inqcheck'), erp:[], memos:[] }) };
  $('#toGroupBtn').disabled=true; toast('단체고객 응대로 바꾸는 중…');
  try{
    pending=pending.filter(p=>!(p.item && p.item.id===g.id)); writeJSON(PEND_LS,pending);
    await SY.call({action:'put', item:g});
    items=items.filter(x=>x.id!==g.id); writeJSON(CACHE_LS, items.slice(-500));
    saved=JSON.stringify(form=blankForm()); cur=null;   // 떠날 때 「저장하지 않은 내용」 경고가 안 뜨게
    location.href='group.html?open='+encodeURIComponent(g.id);
  }catch(e){ $('#toGroupBtn').disabled=false; handleErr(e); toast('바꾸지 못했습니다. 잠시 뒤 다시 눌러 주세요.'); }
}
$('#toGroupBtn').onclick=()=>askDelete('이 통화를 단체고객 응대로 옮깁니다. 단계는 「예약상담」이 되고, 성함 · 연락처 · 방문일 · 인원 · 문의 내용은 그대로 가져갑니다. 개인고객 목록에서는 빠집니다.', toGroup, '단체고객 응대로 변경', '변경');
const closeAsk = () => { document.getElementById('askModal').hidden=true; askOk=null; };
document.getElementById('askNo').onclick = closeAsk;
document.getElementById('askYes').onclick = () => { const f=askOk; closeAsk(); if(f) f(); };
document.getElementById('askModal').addEventListener('mousedown', e=>{ if(e.target.id==='askModal') closeAsk(); });
document.addEventListener('keydown', e=>{ if(document.getElementById('askModal').hidden) return; if(e.key==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); closeAsk(); } }, true);

// ===== 저장 안 한 변경 표시 (노란 점): 저장 버튼 · 과업마다 「저장」 =====
function paintDirtyDots(){
  const d=isDirty(); $('#saveBtn').classList.toggle('dirty', d);
  let sv={}; try{ sv=JSON.parse(saved)||{}; }catch(_){}
  const old=new Map((sv.tasks||[]).map(t=>[t.id, JSON.stringify(t)]));
  document.querySelectorAll('#taskList [data-tsave]').forEach(b=>{ const t=(form.tasks||[]).find(x=>x.id===b.dataset.tsave); b.classList.toggle('dirty', !!t && (!cur || old.get(t.id)!==JSON.stringify(t))); });
}
document.addEventListener('input', e=>{ if(e.target.closest && (e.target.closest('#taskList') || e.target.closest('#callForm'))) setTimeout(paintDirtyDots, 60); });
setInterval(()=>{ if(!document.hidden) flush(); }, 30000); window.addEventListener('focus', ()=>flush());   // 30초마다 · 이 창으로 돌아오면 최신 기록 (다른 사람 · 다른 창에서 끝낸 과업이 바로 보이게, 2026-11-18)
