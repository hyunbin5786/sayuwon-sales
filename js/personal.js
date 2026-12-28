// !! 자동으로 합친 파일 — 직접 고치지 마세요. 소스는 js/personal/*.js, 고친 뒤 tools/build.ps1 실행 (어느 조각에 무엇이 있는지: docs/코드-지도.md 3절) !!
// ▣ js/personal/01-store.js — 개인고객 응대(personal.html)의 바탕: 공유 기록(받기 · 저장 대기열 · 로그인) · 날짜 칸 · 통화 기록(지금 통화 cur · 칸 읽기 · 저장 toItem)
// ===== 개인고객 응대 (personal.html) =====
// 공통 도구(SY: 공유 주소 · 날짜 · 전화 · esc · 저장소)는 js/common.js, 전체 구조는 docs 14절
// 통화 기록(구분 · 보고전달자 · 예약 여부) · 추후 과업 · 통화 기록 전체 · 삭제된 통화 · 마감 알림 · 보고 글자 복사

const $ = s => document.querySelector(s);
const esc = SY.esc;   // 공통 도구 (js/common.js)
const readJSON = SY.readJSON;
const writeJSON = SY.writeJSON;
const DOW = SY.DOW;
const dLabel = d => { const t=new Date(String(d).slice(0,10)+'T00:00'); return isNaN(t)?'':`${t.getMonth()+1}/${t.getDate()}(${DOW[t.getDay()]})`; };
const dtLabel = s => { const t=new Date(s); return isNaN(t)?'':`${t.getMonth()+1}/${t.getDate()}(${DOW[t.getDay()]}) ${String(t.getHours()).padStart(2,'0')}:${String(t.getMinutes()).padStart(2,'0')}`; };
const ymd = SY.ymd;
function toast(m){ SY.toast(m, 2600); }   // 공통 (js/common.js)
const user = SY.user() || readJSON('sy_user', {}) || {};   // 관리자 계정으로 들어와 본인을 확인한 사람 = 그 사람 (2026-12-16 · 예전엔 관리자 계정 이름이 받은 사람 · 담당 · 과업 담당으로 들어갔음 — SY.user)
$('#me').innerHTML = user.name ? `<b>${esc(user.name)}</b>` : '';
// 머리줄 「알림」 = 「＋ 새 응대」 바로 오른쪽 (2026-12-05 운영팀) — 개인고객 과업 · 멘트 과업 켜기 · 끄기 + 멘트마다 넣을 과업 (아래 「고객 응대 멘트」 mentAlOpen)

// ===================== 공유 기록 (단체 화면과 같은 서버 · 로그인 = 이름 + 사번) =====================
const PEND_LS='sayuwon_personal_pending', CACHE_LS='sayuwon_personal_cache';
const CALL_TYPE='개인고객';
const getKey=SY.getKey;   // 팀 비밀번호 대신 로그인 (2026-11-21, js/common.js)
let pending = readJSON(PEND_LS, []), items = readJSON(CACHE_LS, []), flushing=false, retryT=null;
function paintSync(state){
  const c=$('#syncChip'), n=pending.length;
  const txt = state==='error' ? `연결 끊김 · ${n}건 대기 · 다시 시도 중` : n ? `올리는 중 ${n}건` : '';
  c.textContent=txt; c.hidden=!txt;
  $('#keyModal').hidden = state!=='needkey';   // 로그인 확인 안내 (팀 비밀번호 칸 없음, 2026-11-21)
}
// 처음 받는 중 (2026-11-27): 이 브라우저에 통화 사본이 없고 아직 서버 답이 없을 때만 true → 「통화 기록 전체」가 「없습니다」 대신 스켈레톤 (js/common.js SY.skel). 받았거나 못 받으면 false
let pPulled=false, pFailed=false;
const pWaiting = () => !pPulled && !pFailed && !items.length && !!getKey();
const pWaitEnd = ok => { const was=pWaiting(); if(ok) pPulled=true; else pFailed=true; if(was && !$('#allModal').hidden) renderAll(); };
function handleErr(e){ pWaitEnd(false); if(e.code==='bad_key'){ $('#keyMsg').textContent=SY.authFail(); paintSync('needkey'); } else { paintSync('error'); clearTimeout(retryT); retryT=setTimeout(flush, 15000); } }
async function flush(){
  if(flushing) return; if(!getKey()){ paintSync('needkey'); return; }
  flushing=true;
  try{
    while(pending.length){ await SY.call(pending[0]); pending.shift(); writeJSON(PEND_LS,pending); paintSync(); }
    await pull(true);
  }catch(e){ handleErr(e); } finally{ flushing=false; }
}
async function pull(inFlush){
  if(!getKey()){ paintSync('needkey'); return; }
  if(flushing && !inFlush) return;
  try{
    const j=await SY.list();   // 같이 쓰는 사본 + 바뀐 것만 (2026-11-21)
    j.items=SY.live.apply(j.items||[]);   // 방금 다른 화면이 고친 기록이 옛 목록으로 되돌아가지 않게
    { const was=pWaiting(); items=(j.items||[]).filter(r=>r.callType===CALL_TYPE); writeJSON(CACHE_LS, items.slice(-500)); pPulled=true; if(was && !$('#allModal').hidden) setTimeout(renderAll, 0); }   // 스켈레톤을 보이던 중이면 받은 것으로 다시 그림 (2026-11-27)
    try{ SY_ADMLOG.feed(j.items); }catch(_){}   // 관리자 접속 기록 → 옛 기록의 관리자 계정 이름을 그때 쓴 사람으로 (SY.realName · 2026-12-16)
    mentRows(j.items);   // 고객 응대 멘트 · 멘트 과업 설정 (2026-12-05 · 아래 「고객 응대 멘트」)
    { const pc=(j.items||[]).find(r=>r.id==='pcats'); if(pc && !pending.some(p=>p.action==='put' && p.item.id==='pcats')){ pcatRec=pc; writeJSON(PCATS_LS, pc); }
      const pn=(j.items||[]).find(r=>r.id===PCHANS_ID); if(pn && !pending.some(p=>p.action==='put' && p.item.id===PCHANS_ID)){ pchanRec=pn; writeJSON(PCHANS_LS, pn); }
      if(!cur && !isDirty() && !pchans().includes(form.channel)){ form.channel=chanDefault(); saved=JSON.stringify(form); }   // 새 응대 칸의 기본 채널이 그사이 지워졌으면 목록 맨 앞으로
      paintChips(); if(!memberNames.length) loadMembers(); }   // 모두가 추가한 구분 · 멤버 이름
    groupMine=(j.items||[]).filter(r=>r.callType!==CALL_TYPE && ['단체예약','예약상담','가예약','예약확정','예약접수','상담','공식예약'].includes(r.callType||'단체예약') && (r.owner||r.takenBy)===(user.name||''));   // 마감 알림용: 내가 영업 담당인 단체 예약
    etcRowsP=(j.items||[]).filter(r=>r.callType==='개인업무');
    setTimeout(checkDue, 300); setTimeout(paintMyCount, 0); setTimeout(startMyEngine, 1200);   // 과업 계산 창은 화면을 다 그린 뒤에 (한 번만)
    { const f=cur && items.find(x=>x.id===cur.id); if(f && f!==cur && f.history!==cur.history && !isDirty()){ cur=f; form=fromItem(f); saved=JSON.stringify(form); paintForm(true); } else if(f && pTaskSync()) paintTasks(); }   // 사본으로 열어 둔 통화가 그사이 바뀌었으면(첫 화면에서 담당 변경 등 · 2026-11-30) 고치던 것이 없을 때 새 내용으로 — 예전 사본으로 저장해 덮어쓰지 않게
    $('#keyMsg').textContent=''; paintSync(); renderLists(); tryOpen(); if(startOn()) paintStart();
    if(j.admin){ writeJSON('sayuwon_intake_admin', j.admin); }   // 사담 · 마방 현황 (단체 화면이 씀)
  }catch(e){ if(inFlush) throw e; handleErr(e); }
}
function put(item){
  item._localAt = new Date().toISOString();   // 나의 할일(단체 화면)이 시트보다 이 브라우저의 새 내용을 먼저 보이게
  pending = pending.filter(p=>!(p.action==='put' && p.item.id===item.id)); pending.push({action:'put', item}); writeJSON(PEND_LS,pending);
  const i=items.findIndex(x=>x.id===item.id); if(i>=0) items[i]=item; else items.push(item);
  writeJSON(CACHE_LS, items.slice(-500));
  SY.live.post({t:'put', item});   // 다른 화면(나의 할일 팝업 · 첫 화면 · 단체 화면)에 바로 (js/common.js SY.live, 2026-11-23)
  renderLists(); paintSync(); flush(); paintMyCount();
}
SY.live.onRev(()=>{ pull(); });   // 다른 컴퓨터에서 바뀜 → 바로 다시 받음 (2026-11-23)
// 다른 화면(나의 할일 팝업 등)이 개인고객 통화를 고치면(과업 체크) 그 순간 받아 다시 그림 (2026-11-23)
SY.live.on(m=>{ try{
  if(m.t==='del'){ const n=items.length; items=items.filter(x=>x.id!==m.id); if(items.length!==n){ writeJSON(CACHE_LS, items.slice(-500)); renderLists(); paintMyCount(); } return; }
  const it=m.item; if(!it || it.callType!==CALL_TYPE || pending.some(p=>p.action==='put' && p.item.id===it.id)) return;
  const i=items.findIndex(x=>x.id===it.id); if(i>=0) items[i]=it; else items.push(it);
  writeJSON(CACHE_LS, items.slice(-500));
  if(cur && cur.id===it.id && !isDirty()){ cur=it; form=fromItem(it); saved=JSON.stringify(form); paintForm(true); } else if(cur && cur.id===it.id && pTaskSync()) paintTasks();   // 그 통화를 열어 두었고 고치던 것이 없으면 새 내용으로
  renderLists(); paintMyCount();
}catch(e){ console.warn('live', e); } });
// (팀 비밀번호 입력 칸은 없앰 · 2026-11-21 — 서버는 로그인으로 확인)

// ===================== 날짜 칸 (단체 화면 방문일과 같은 방식) =====================
// 칸 안에 "2026-12-05 (토)". 누르면 바로 달력, 달력을 연 뒤 한 번 더 누르거나 숫자를 치면 글자로 직접 입력 (2026-12-05 · 12/5 · 1205)
// 원래 <input type="date"> 는 숨긴 달력으로 그대로 두어 값 · 이벤트(input · change)는 예전 그대로
const dateDisp = SY.dateDisp;   // 공통 (js/common.js)
function parseDateText(s){ return SY.parseDateText(s); }   // 공통 (js/common.js)
function makeDateBox(pick){ SY.dateBox(pick, {bad:toast}); }   // 공통 날짜 칸 (js/common.js SY.dateBox)
const enhanceDates = root => SY.enhanceDates(root, {bad:toast});
const syncDates = () => SY.syncDates();   // 코드로 값을 바꾼 뒤 칸 글자 맞춤
// ===================== 통화 기록 =====================
// 시트 칸: 고객 이름 → 고객 담당자, 연락처, 방문 희망일 / 예약일 → 방문일, 인원 → 관람, 문의 내용 → 통화 메모, 추후 과업 → 수정 기록 칸 JSON {h:[], tasks:[…]} (단체 화면과 같은 방식)
let reportShown='';   // 이 통화에서 보고 글자 팝업을 띄운 보고전달자 (저장할 때 보고전달자가 새로 정해졌으면 팝업)
let autoT=null, lastAuto=null; const AUTO_SAVE_MS = 30000;   // 자동 저장 (아래 scheduleAuto)
let cur=null, startedAt=null;   // cur: 지금 열어 둔 기록 (새 통화면 null)
// 채널 (2026-11-23): 문의가 들어온 곳. 새 기록은 검정폰이 기본 · 하나만 고름. 기록의 history.channel + 비고 칸 「채널 …」 (예전 기록은 비어 있음 = 고른 것 없음)
// 2026-12-01: 구분처럼 ＋ 추가 · × 삭제 · 끌어서 순서 → 공유 기록 한 줄(id pchans, 통화 구분 '개인채널')에 {chans:[전체], at, by}. 새 기록의 기본 = 목록 맨 앞 (처음엔 검정폰). 지운 채널로 저장된 통화는 그대로 보임
const CHANNELS = ['검정폰','보라폰','카카오톡','메일','기타'], PCHANS_ID='pchans', PCHANS_TYPE='개인채널', PCHANS_LS='sayuwon_pchans';
let pchanRec = readJSON(PCHANS_LS, null);
const pchanList = r => { let j=null; try{ j=JSON.parse((r&&r.history)||'{}')||{}; }catch(_){} return j && Array.isArray(j.chans) ? [...new Set(j.chans)] : [...CHANNELS]; };
function pchans(){ const p=pending.filter(x=>x.action==='put' && x.item.id===PCHANS_ID).pop(); return pchanList(p ? p.item : pchanRec); }
function chanDefault(){ return pchans()[0]||''; }
const CAT_DEFAULT='문의';   // 새 기록은 이 구분이 골라져 있음 (2026-11-24 · 예전엔 비어 있다가 저장할 때 문의로)
function blankForm(){ return {cat:CAT_DEFAULT, channel:chanDefault(), reportTo:'', reserved:'', name:'', phone:'', email:'', date:'', people:'', product:'', note:'', mail:'', owner:String(user.name||'').trim(), tasks:[]}; }   // owner = 응대 담당 (2026-12-24 · 새 응대는 등록한 사람)   // product = 상품 정보 (2026-11-27 · 기록의 history.product + 비고 칸 「상품 …」 · 예전 기록은 비어 있음)
let form=blankForm(), saved=JSON.stringify(form);
const todayYmd = () => ymd(new Date());
const tasksOfItem = r => { try{ const h=JSON.parse(r.history||'{}'); return Array.isArray(h.tasks) ? h.tasks : []; }catch(_){ return []; } };
const FIELDS=[['fName','name'],['fPhone','phone'],['fEmail','email'],['fDate','date'],['fPeople','people'],['fProduct','product'],['fNote','note'],['fMail','mail']];   // mail = 메일 전문 (2026-12-03 · 채널 메일 · 기록의 history.mail · 예전 기록은 비어 있음)
// 고객 응대 목록의 「응대 담당」 칸: 담당 한 사람(초록) — 예전 「관여한 사람」(SY.involved · 2026-11-30)은 없앰 (2026-12-28 운영팀 「관여는 필요 없어」 · 저장된 history.eds 는 그대로)
//  옛 기록에 관리자 계정 이름으로 남은 것은 그때 그 계정을 쓴 사람으로 보임(SY.realName · 2026-12-16) — 말풍선 끝에 「관리자 계정으로」
const ownHtml = r => { const n=SY.realName(String(r.owner||r.takenBy||'').trim(), r); return n ? `<span class="pv-n own">${esc(n)}</span>` : ''; };
function paintForm(force){
  FIELDS.forEach(([id,k])=>{ const el=$('#'+id); if((force || document.activeElement!==el) && el.value!==(form[k]||'')) el.value=form[k]||''; });   // ||'' = 예전 사본에 없던 칸(이메일 · 2026-11-30)
  paintTasks(); paintChips(); paintOwn(); paintMail(); mentPaint();   // 고객 응대 멘트 체크 (2026-12-05)
  $('#startedAt').textContent = startedAt ? `통화 시작 ${dtLabel(startedAt.toISOString())}` : '';
  $('#state').textContent = isDirty() ? '저장하지 않은 내용이 있습니다 (30초 뒤 자동 저장)' : (cur ? (lastAuto ? `자동 저장 ${new Date(lastAuto).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})}` : '저장됨') : '');
  paintDirtyDots();   // 저장 안 한 변경: 저장 버튼 · 그 과업의 「저장」에 노란 점 (단체 화면과 같음)
  syncDates();   // 날짜 칸 글자 (요일)
}
// 채널 메일 (2026-12-03 · 운영팀 「메일 포워딩은 메일 전문을 붙여 넣게」): 문의 내용은 한 줄 · 아래 메일 전문 칸
//  2026-12-05 운영팀 「메일을 선택할 때 메일제목, 메일 전문을 띄우고 · 메일을 선택하지 않으면 문의내용만」 — 메일(채널 메일 · 구분 메일포워딩)이면 칸 제목 「메일 제목」 + 메일 전문 칸 · 아니면 「문의 내용」 하나만 (적어 둔 전문은 지우지 않고 숨기기만)
const isMailCh = c => String(c||'').includes('메일');
const isMailForm = () => isMailCh(form.channel) || String(form.cat||'').replace(/\s/g,'')==='메일포워딩';
function paintMail(){ const on=isMailForm(), F=$('#callForm'); $('#mailF').hidden=!on; $('#noteH').textContent = on ? '메일 제목' : '문의 내용';
  if(F.classList.contains('mail')!==on){ F.classList.toggle('mail', on); const n=$('#fNote'); delete n.dataset.minh; n.style.height=''; if(window.syGrow) syGrow(n); } }   // 문의 내용 칸의 가장 작은 높이(js/keepsize.js 자동 높이)를 새 크기로
// 이 통화의 추후 과업: 안 끝난 것(마감일 순) → 끝난 것
const isDirty = () => JSON.stringify(form)!==saved;
const fmtPhone = SY.fmtPhone;   // 공통 (js/common.js)
FIELDS.forEach(([id,k])=>{ $('#'+id).addEventListener('input', e=>{ let v=e.target.value; if(k==='people'){ v=v.replace(/[^\d+]/g,''); e.target.value=v; } if(k==='phone') v=phoneTyping(e); form[k]=v; touchSoon(); }); });
// 연락처를 치는 동안: 자릿수에 맞춰 - (어떤 번호든) · 자동 010- 뒤에 02 · 031 … 이면 010 뗌 (js/common.js, 단체 화면과 같음)
function phoneTyping(e){ const el=e.target; if(el.selectionStart!==el.value.length) return el.value; const f=SY.phoneTyping(el, e.inputType); el.value=f; return f; }
// 연락처: 빈 칸을 누르면 010- 부터 (커서는 끝), 아무것도 안 치고 나가면 다시 비움 (단체 화면과 같음)
$('#fPhone').addEventListener('focus', e=>{ const el=e.target; if(!el.value){ el.value='010-'; el.dataset.autop='1'; setTimeout(()=>{ try{ el.setSelectionRange(4,4); }catch(_){} },0); } });
$('#fPhone').addEventListener('blur', e=>{ delete e.target.dataset.autop; if(/^010-?$/.test(e.target.value)){ e.target.value=''; if(form.phone){ form.phone=''; touch(); } return; } const v=fmtPhone(e.target.value); if(v!==form.phone){ form.phone=v; e.target.value=v; touch(); } });
function touch(){ if(!startedAt && !cur) startedAt=new Date(); clearTimeout(touchT); touchT=0; paintForm(); if(typeof scheduleAuto==='function') scheduleAuto(); }
// 글자를 칠 때(문의 내용 · 이름 · 과업 메모 등): 값은 바로 넣고, 화면 다시 그리기는 멈추고 0.35초 뒤 한 번 (빠르게 · 칸을 나가면 바로, 2026-11-18)
let touchT=0;
function touchSoon(){ if(!startedAt && !cur) startedAt=new Date(); $('#state').textContent='저장하지 않은 내용이 있습니다 (30초 뒤 자동 저장)'; clearTimeout(touchT); touchT=setTimeout(()=>{ touchT=0; touch(); }, 350); }
document.addEventListener('focusout', e=>{ if(touchT && e.target.closest?.('#callForm, #taskList')) setTimeout(()=>{ if(touchT) touch(); }, 0); });
// 과업 추가 · 체크 · 마감일 · 빼기
// ▣ js/personal/02-tasks.js — 추후 과업(추가 · 체크 · 마감일 · 담당 · 순서 · 그리기) · 저장된 통화를 칸으로 되돌리기(fromItem)
// ===================== 추후 과업 (단체 화면과 같은 모양 · 동작) =====================
// 순서: 마감일이 빠른 순, 같으면 최근에 추가한 것이 위. 직접 옮긴 과업(ordSet)은 그 순서 그대로, 끝난 과업은 맨 아래 한 줄로(자세히 ▾)
// 세부 과제가 있으면 모두 체크될 때 완료. 이미 저장한 통화면 체크 · 순서 · 마감일 · 세부 과제 · 메모(칸을 벗어날 때)는 바로 저장
let openDone = new Set();   // 펼쳐 본 끝난 과업
function sortedTasks(){
  const byNew=(a,b)=>String(a.due||'').localeCompare(String(b.due||'')) || String(b.at||'').localeCompare(String(a.at||''));
  const open=form.tasks.filter(t=>!t.done), done=form.tasks.filter(t=>t.done).sort(byNew);
  const list=open.filter(t=>t.ordSet).sort((a,b)=>a.ord-b.ord);
  open.filter(t=>!t.ordSet).sort(byNew).forEach(t=>{ let i=list.findIndex(x=>x.ordSet && String(x.due||'')>=String(t.due||'')); if(i<0) i=list.length; list.splice(i,0,t); });
  return [...list, ...done];
}
function subsHTML(t){
  const rows=(t.xsubs||[]).map(x=>`<div class="tsub-row"><label class="tsub${x.done?' on':''}"><input type="checkbox" data-xsub="${esc(t.id)}|${esc(x.id)}"${x.done?' checked':''}> ${esc(x.title)}</label><button type="button" class="tsub-del" data-xdel="${esc(t.id)}|${esc(x.id)}" title="세부 과제 빼기">×</button></div>`);
  return `<div class="tsubs">${rows.join('')}<div class="tsub-add"><input data-xadd="${esc(t.id)}" lang="ko" data-ime="ko" placeholder="+ 세부 과제 추가 (적고 Enter)" autocomplete="off"><button type="button" class="btn" data-xaddbtn="${esc(t.id)}">추가</button></div></div>`;
}
// 과업 담당 고르기 (2026-11-30 · 운영팀 요청): 맨 위 「○○ (기본)」 = 정하지 않음 → 지금처럼 통화 담당(owner · 새 통화면 나)이 함 · 다른 멤버를 고르면 t.who → 그 사람의 나의 할일 · 첫 화면에 (js/group/14-task-sim.js pTaskWho)
//  2026-11-30 여러 명: 체크 목록(js/common.js SY.whoBtn) · t.who(첫 사람) + t.whos(모두) · 고른 사람 모두의 나의 할일에 · 누구든 체크하면 끝남
// 응대 담당 (2026-12-24 운영팀 「개인 고객 응대 기록에서도 응대 담당 · 기본은 등록한 사람 · 다른 사람으로 바꿀 수 있게 · 응대 담당이 추후과업의 기본 담당」):
//  form.owner = 응대 담당 한 명(단체 영업 담당처럼 한 명 · SY.whoBtn one:1) · 기록의 owner 칸에 저장 · 예전 기록은 owner(없으면 받은 사람 takenBy) 그대로 보임
//  과업 담당을 따로 정하지 않은 과업은 응대 담당이 함(pTaskWho · pMine · 첫 화면 — 모두 SY.taskOwn(r) = owner) — 담당을 바꾸면 담당 없는 열린 과업도 새 담당에게(자료는 고치지 않고 읽을 때)
//  예전: 저장한 사람이 owner 가 되어(과업 담당이 아니면) 맡기고 나서 원래 받은 사람에게 과업이 다시 갔음 — 이제 저장해도 응대 담당은 그대로 · 바꿀 때만 바뀜(toItem)
const tOwn = () => String(form.owner || (cur && (cur.owner||cur.takenBy)) || user.name || '').trim();
function paintOwn(){ const box=$('#ownSlot'); if(!box) return; const own=tOwn();
  box.innerHTML = SY.whoBtn({sel:own?[own]:[], names:[...new Set([...memberNames, own].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko')), one:1, need:1, attrs:'data-pown="1" aria-label="응대 담당"', cls:'sy-sel', title:'응대 담당: '+(own||'없음')}); }
document.addEventListener('sy-who', e=>{ if(e.detail.ds.pown==null) return; const to=String(e.detail.list[0]||'').trim(); if(!to || to===tOwn()) return;
  form.owner=to;   // 과업마다 정해 둔 담당은 그대로
  if(cur){ taskSave(); paintForm(); } else touch(); toast(`응대 담당: ${to}`); });
function tWhoSel(t){ const own=tOwn(); let L=SY.whoList(t); if(L.length===1 && L[0]===own) L=[];
  return SY.whoBtn({sel:L, names:[...memberNames].sort((a,b)=>a.localeCompare(b,'ko')), def:(own && !SY.noAdm([own]).length ? '' : own)||'통화 담당', attrs:`data-twho="${esc(t.id)}" aria-label="과업 담당"`, cls:'twho'+(L.length?' set':'')+(L.includes(user.name) && user.name!==own?' me':'')}); }
document.addEventListener('sy-who', e=>{ const id=e.detail.ds.twho; if(id==null) return; const t=taskOf(id); if(!t) return; const own=tOwn(), L=e.detail.list;
  SY.setWho(t, L.length===1 && L[0]===own ? [] : L); t.whoSet=1; taskChanged(); });
// 과업 알림 시각 (2026-12-01 · SY.timeBtn): t.time = '14:30' · 빼면 지움 — 담당 모두에게 그 시각 몇 분 전에 과업 알림 (js/group/15-lock-popups.js checkTimed)
document.addEventListener('sy-time', e=>{ const id=e.detail.ds.ptime; if(id==null) return; const t=taskOf(id); if(!t) return;
  if(e.detail.time) t.time=e.detail.time; else delete t.time; taskChanged(); });
// 과업 제목에 마우스를 올리면 과업 이름 전체(잘린 제목)를 공통 말풍선으로 (2026-12-22 · 같은 날 이름만으로 줄임 · 단체 화면 js/group/09-tasks.js gTaskTip 과 같게)
const pTaskTip = t => String(t.title||'').trim();   // 2026-12-22 운영팀 「말풍선에는 과업 이름만」 — 세부 과제 · 메모는 넣지 않음
function paintTasks(){
  const box=$('#taskList'), ae=document.activeElement;
  if(box.contains(ae) && (ae.tagName==='TEXTAREA' || (ae.tagName==='INPUT' && ae.type!=='checkbox' && !ae.readOnly && !ae.classList.contains('dpick')))) return;   // 메모 · 세부 과제를 쓰는 중이면 다시 그리지 않음
  const today=todayYmd();
  box.innerHTML = sortedTasks().map(t=>{ const due=t.due||today, late=!t.done && due<today, subsDone=(t.xsubs||[]).every(x=>x.done), fold=t.done && subsDone && !openDone.has(t.id);   // 세부 과제가 다 체크돼야 접힘 (2026-11-18)
    return `<li class="task${t.done?' done':late?' late':''}${fold?' collapsed':''}" data-id="${esc(t.id)}">`
      + `<div class="task-h">${t.done?'':`${SY.dragHandle()}`}<span class="task-c"><input type="checkbox" data-tk="${esc(t.id)}"${t.done?' checked':''} title="체크하면 완료"><input class="ttl" data-tttl="${esc(t.id)}" value="${esc(t.title)}" data-ime="ko" spellcheck="false" autocomplete="off" title="${esc(pTaskTip(t))}"></span>`
      + `${t.done && subsDone?`<button type="button" class="texp" data-texp="${esc(t.id)}">${fold?'자세히 ▾':'접기 ▴'}</button>`:''}`
      + '<span class="tctl">' + tWhoSel(t)
      + `<label class="tdue" title="마감일 · 바꿀 수 있음">${late?'기한 지남 ':'마감 '}<input type="date" ${t.done ? `data-tdue="${esc(t.id)}"` : SY.timeAttrs(t.time, `data-tdue="${esc(t.id)}" data-ptime="${esc(t.id)}"`)} value="${esc(due)}"></label>`
      + (t.done ? '' : SY.timeBtn(t.time, `data-ptime="${esc(t.id)}"`))   // 알림 시각 (2026-12-01 · 그 시각 몇 분 전에 과업 알림)
      + `<button type="button" class="tsave" data-tsave="${esc(t.id)}" title="이 과업의 고친 내용(체크 · 제목 · 마감일 · 메모 · 세부 과제)을 지금 저장">저장</button>`
      + `<button type="button" class="del" data-tdel="${esc(t.id)}" title="이 과업 삭제 (확인 뒤)" aria-label="과업 삭제">×</button></span></div>`
      + subsHTML(t) + `<textarea data-tm="${esc(t.id)}" data-fold="3" lang="ko" data-ime="ko" placeholder="메모">${esc(t.memo||'')}</textarea></li>`; }).join('');
  enhanceDates(box);   // 마감일 = 방문일 방식 날짜 칸
}
// 다른 사람 · 다른 PC 가 체크한 과업을 열어 둔 통화에도 받음 (2026-12-01 · 담당이 여러 명이면 한 사람이 체크하면 모두에게서 끝)
//  예전: 고치던 중이면 새로 받지 않아, 그 뒤 저장하면 예전 상태로 덮어 과업이 모두에게 다시 나타났음 (js/group/09-tasks.js taskSync 와 같은 규칙)
//  견줄 기준 = 이 화면이 마지막으로 열거나 저장한 기록(cur)의 과업 · 서버 쪽만 바뀐 완료 · 되돌리기 · 세부 과제 체크만 받음 (여기서도 바꾼 것은 여기 것을 둠)
let pTkBase=null;   // {cur, tasks}: 같은 cur 에서 앞서 받은 과업 (받은 뒤 서버에서 또 바뀌어도 맞게)
const pTkCopy = x => JSON.parse(JSON.stringify(x==null ? null : x));
const pDoneSig = t => JSON.stringify([!!t.done, !!t.removed]);
const pSubSig = t => JSON.stringify((t.xsubs||[]).map(x=>[x.id, x.title, !!x.done]));
function pTaskSync(){
  if(!cur || pending.some(p=>p.action==='put' && p.item && p.item.id===cur.id)) return 0;   // 내 저장이 아직 안 갔으면 받은 목록이 더 옛것
  const latest=items.find(x=>x.id===cur.id); if(!latest || latest===cur || latest.history===cur.history) return 0;
  const srv=tasksOfItem(latest), base=pTkBase && pTkBase.cur===cur ? pTkBase.tasks : tasksOfItem(cur), sv=(()=>{ try{ return JSON.parse(saved); }catch(_){ return null; } })(), got=[];
  const take = (l, s, done) => { if(done) ['done','doneAt','doneBy','manualDone','removed'].forEach(k=>{ if(s[k]===undefined) delete l[k]; else l[k]=pTkCopy(s[k]); }); else { if(s.xsubs) l.xsubs=pTkCopy(s.xsubs); else delete l.xsubs; } };
  srv.forEach(s=>{ if(!s || !s.id) return; const b=base.find(x=>x.id===s.id), l=form.tasks.find(x=>x.id===s.id), v=sv && (sv.tasks||[]).find(x=>x.id===s.id);
    if(!b){ if(!l){ form.tasks.push(pTkCopy(s)); if(sv && !v) (sv.tasks=sv.tasks||[]).push(pTkCopy(s)); got.push(s.id); } return; }   // 다른 곳에서 더한 과업
    if(!l) return;   // 여기서 지운 과업
    if(pDoneSig(s)!==pDoneSig(b) && pDoneSig(l)===pDoneSig(b)){ take(l, s, true); if(v) take(v, s, true); got.push(s.id); }
    if(pSubSig(s)!==pSubSig(b) && pSubSig(l)===pSubSig(b)){ take(l, s, false); if(v) take(v, s, false); got.push(s.id); } });
  pTkBase={cur, tasks:pTkCopy(srv)};
  if(got.length && sv) saved=JSON.stringify(sv);   // 받아 온 것은 「고친 것」이 아님
  return got.length;
}
// 이미 저장한 통화면 과업을 바꾸자마자 저장 (단체 화면과 같음)
function taskSave(){ if(!cur) return; pTaskSync(); const item=toItem(); put(item); cur=item; saved=JSON.stringify(form); }
const taskOf = id => form.tasks.find(x=>x.id===id);
function taskChanged(save=true){ touch(); paintTasks(); if(save) taskSave(); paintForm(); }
$('#taskAdd').addEventListener('submit', e=>{ e.preventDefault(); const v=$('#taskAddIn').value.trim(); if(!v) return;
  form.tasks.push({id:'t'+Date.now().toString(36), title:v, done:false, memo:'', at:new Date().toISOString(), due:todayYmd(), by:user.name||''});   // 마감은 오늘 (바꿀 수 있음)
  $('#taskAddIn').value=''; taskChanged(); $('#taskAddIn').focus(); });
function addXsub(tid){ const inp=document.querySelector(`#taskList [data-xadd="${CSS.escape(tid)}"]`), v=inp?inp.value.trim():'', t=taskOf(tid); if(!v || !t) return;
  (t.xsubs ||= []).push({id:'x'+Date.now().toString(36), title:v, done:false}); if(t.done){ t.done=false; t.doneAt=''; }
  inp.blur(); taskChanged(); document.querySelector(`#taskList [data-xadd="${CSS.escape(tid)}"]`)?.focus(); }
$('#taskList').addEventListener('change', e=>{ const d=e.target.dataset;
  if(d.tttl){ const t=taskOf(d.tttl); if(!t) return; const v=e.target.value.trim(); if(!v){ e.target.value=t.title; return; } if(v!==t.title){ t.title=v; t.titleSet=1; taskChanged(); } return; }   // 과업 제목 고치기 (제목을 눌러서)
  if(d.xsub){ const [tid,xid]=d.xsub.split('|'), t=taskOf(tid), x=t&&(t.xsubs||[]).find(s=>s.id===xid); if(!x) return; x.done=e.target.checked;
    const all=(t.xsubs||[]).every(s=>s.done); if(all && !t.done){ t.done=true; t.doneAt=new Date().toISOString(); t.doneBy=user.name||''; } if(!all && t.done && !t.manualDone){ t.done=false; t.doneAt=''; } taskChanged(); return; }   // 세부 과제가 모두 끝나면 완료 (위 체크로 끝낸 과업은 그대로)
  if(d.tdue){ const t=taskOf(d.tdue); if(t && e.target.value){ t.due=e.target.value; t.dueSet=1; taskChanged(); } return; }
  if(d.tk){ const t=taskOf(d.tk); if(!t) return; t.done=e.target.checked; t.doneAt=t.done?new Date().toISOString():''; t.doneBy=t.done?(user.name||''):''; if(t.done) t.manualDone=1; else { delete t.manualDone; if((t.due||'')<todayYmd()){ t.due=todayYmd(); t.dueSetAt=new Date().toISOString(); }   /* 다시 열면 오늘 마감 (2026-11-19) */ (t.xsubs||[]).forEach(x=>x.done=false); } taskChanged(); }   // 위 체크 = 완료 (세부 과제는 그대로, 다 체크될 때까지 접히지 않음)
});
$('#taskList').addEventListener('click', e=>{ const b=e.target.closest('button'); if(!b) return; const d=b.dataset;
  if(d.tsave){ document.activeElement?.blur(); setTimeout(()=>{ if(cur){ taskSave(); paintForm(); toast('저장했습니다.'); } else save(); },0); return; }   // 과업마다 「저장」 (새 통화면 통화 전체 저장)
  if(d.texp){ openDone.has(d.texp) ? openDone.delete(d.texp) : openDone.add(d.texp); paintTasks(); return; }
  if(d.tdel){ const t=taskOf(d.tdel), id=d.tdel; if(t) askDelete(`「${t.title}」 과업을 정말로 삭제할 건가요?`, ()=>{ form.tasks=form.tasks.filter(x=>x.id!==id); taskChanged(); toast('과업을 삭제했습니다.'); }); return; }   // 확인 팝업 뒤 삭제
  if(d.xdel){ const [tid,xid]=d.xdel.split('|'), t=taskOf(tid); if(t){ t.xsubs=(t.xsubs||[]).filter(s=>s.id!==xid); taskChanged(); } return; }
  if(d.xaddbtn){ addXsub(d.xaddbtn); return; }
  if(d.tmv){ const [id,dir]=d.tmv.split('|'), open=sortedTasks().filter(t=>!t.done), i=open.findIndex(t=>t.id===id), j=i+(+dir);   // ▲▼: 안 끝난 과업끼리
    if(i<0 || j<0 || j>=open.length) return; [open[i],open[j]]=[open[j],open[i]]; open.forEach((t,k)=>{ t.ord=k*10; t.ordSet=1; }); taskChanged(); }
});
$('#taskList').addEventListener('keydown', e=>{ if(e.target.dataset.tttl!==undefined){ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); e.target.blur(); } else if(e.key==='Escape'){ const t=(typeof taskOf==='function'?taskOf:(id=>tasks.find(x=>x.id===id)))(e.target.dataset.tttl); if(t) e.target.value=t.title; e.target.blur(); } } });   // 과업 제목: Enter = 확정, Esc = 되돌리기
$('#taskList').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing && e.target.dataset.xadd!==undefined){ e.preventDefault(); addXsub(e.target.dataset.xadd); } });   // 세부 과제: 적고 Enter
$('#taskList').addEventListener('input', e=>{ const id=e.target.dataset.tm; if(!id) return; const t=taskOf(id); if(t){ t.memo=e.target.value; delete t.memoAuto; delete t.memoMail; touchSoon(); } });   // 메모를 직접 고치면 문의 내용을 더 따라가지 않음
$('#taskList').addEventListener('focusout', e=>{ if(e.target.dataset.tm!==undefined) setTimeout(()=>{ taskSave(); paintForm(); },0); });   // 메모는 칸을 벗어나면 저장
// 끌어서 순서 바꾸기 (손잡이를 잡고 · 안 끝난 과업끼리) — 2026-12-05 공통 모듈 SY.sortable 로(헌법 스물셋)
SY.sortable($('#taskList'), {item:'li.task:not(.done)', onEnd: rows=>{ const ids=rows.map(li=>li.dataset.id), open=sortedTasks().filter(t=>!t.done), at=t=>{ const i=ids.indexOf(t.id); return i<0 ? ids.length : i; };
  open.map((t,k)=>[t,k]).sort((a,b)=>at(a[0])-at(b[0]) || a[1]-b[1]).forEach(([t],k)=>{ t.ord=k*10; t.ordSet=1; }); taskChanged(); }});
// history.eds = 이 통화를 저장한 사람들 (2026-11-30 · 관여한 사람 SY.involved — 저장하면 담당이 저장한 사람으로 바뀌므로 앞 담당도 여기 남김)
function toItem(f=form, base=cur){
  const id = base ? base.id : (Date.now().toString(36)+Math.random().toString(36).slice(2,6));
  const open = f.tasks.filter(t=>!t.done).length, first = String(f.note||'').split(/\n/)[0].slice(0,60);
  let h={}; try{ h=JSON.parse((base&&base.history)||'{}')||{}; }catch(_){}
  const was = base ? SY.realName(String(base.owner||base.takenBy||'').trim(), base) : ''   /* 옛 기록의 관리자 계정 이름은 그때 쓴 사람 (SY.realName) */, own = String(f.owner||'').trim() || was || String(user.name||'').trim();
  if(base ? own!==was : own!==String(user.name||'').trim()){ const now=new Date().toISOString(), me=user.name||'';   // 응대 담당을 바꿈 → 수정 기록 + ownerSet(예전 화면이 저장해도 담당이 그대로 · js/commonmgr.js dwSave 와 같은 표시)
    if(base) h={...h, h:[...(Array.isArray(h.h)?h.h:[]), {t:now, by:me, what:`[응대 담당 변경] ${was||'없음'} → ${own}`}]}; h={...h, ownerSet:{to:own, at:now, by:me}}; }
  return { ...(base||{}), id, saved: base ? base.saved : new Date().toISOString(), callStart: base ? base.callStart : (startedAt||new Date()).toISOString(),
    takenBy: base ? (base.takenBy || user.name || '') : (user.name || ''), owner: own, callType: CALL_TYPE,   // 응대 담당 (2026-12-24): 저장한 사람으로 바뀌지 않음 · 칸에서 바꿀 때만   // 과업 담당으로만 맡은 사람(2026-11-30)이 저장해도 통화 담당은 그대로 · h.ownerSet = 첫 화면에서 담당자를 바꾼 통화 (2026-11-30 · js/commonmgr.js dwSave) — 그 뒤로는 저장해도 담당이 그대로
    summary: [first, open ? `추후 과업 ${open}건` : ''].filter(Boolean).join(' · '), date: f.date, people: f.people,
    contact: f.name, phone: f.phone, email: String(f.email||'').trim(), note: f.note, memo: [f.cat&&`구분 ${f.cat}`, f.channel&&`채널 ${f.channel}`, f.product&&`상품 ${f.product}`, f.reportTo&&`보고전달자 ${f.reportTo}`, f.reserved&&`예약 여부 ${f.reserved}`].filter(Boolean).join(' / '),   // 시트 비고 칸에도 보이게
    history: JSON.stringify({...h, h:h.h||[], eds:[...new Set([...(Array.isArray(h.eds)?h.eds:[]), base&&base.owner, user.name].map(s=>String(s||'').trim()).filter(Boolean))], tasks:f.tasks, cat:f.cat||'', channel:f.channel||'', product:f.product||'', mail:String(f.mail||'').trim(), reportTo:f.reportTo||'', reserved:f.reserved||''}) };
}
function fromItem(r){ let h={}; try{ h=JSON.parse(r.history||'{}')||{}; }catch(_){} return { cat:h.cat||'', channel:h.channel||'', reportTo:h.reportTo||'', reserved:h.reserved||'', owner:SY.realName(String(r.owner||r.takenBy||'').trim(), r), name:r.contact||'', phone:r.phone||'', email:r.email||'', date:String(r.date||'').slice(0,10), people:r.people||'', product:h.product||'', mail:h.mail||'', note:r.note||'', tasks:tasksOfItem(r).map(t=>({...t})) }; }
// ▣ js/personal/03-kind-copy-paste.js — 구분 · 예약 여부 칩 · 카카오톡 보고용 글자 복사 · 전산 예약 정보 붙여넣기(parseAdminText) · 통화 열기(openItem)
// ===================== 구분 · 예약 여부 (하나 고르기, 다시 누르면 해제) =====================
// 구분: 처음엔 기본(예약취소 · 결제링크 · 기타문의). ＋로 추가 · 칩의 ×로 삭제(기본도 삭제 가능) → 공유 기록 한 줄(id pcats, 통화 구분 '개인구분')에 전체 목록으로 저장 → 모든 사람 화면에 같게
//  (예전 저장 모양 {cats:[추가한 것]} 은 기본 + 추가로 읽음, 새 모양은 {cats:[전체], full:true})
// (CAT_DEFAULT 는 위 blankForm 앞에) 구분을 눌러 해제한 채 저장해도 이 구분으로
const PCATS_ID='pcats', PCATS_TYPE='개인구분', PCAT_DEF=['예약취소','결제링크','기타문의'], RES_OPTS=['예약함','예약 안 함'], PCATS_LS='sayuwon_pcats';
let pcatRec = readJSON(PCATS_LS, null);
const pcatList = r => { let j={}; try{ j=JSON.parse((r&&r.history)||'{}')||{}; }catch(_){} const l=Array.isArray(j.cats) ? j.cats : []; return j.full ? [...new Set(l)] : [...new Set([...PCAT_DEF, ...l])]; };
function pcats(){ const p=pending.filter(x=>x.action==='put' && x.item.id===PCATS_ID).pop(); return pcatList(p ? p.item : pcatRec); }
// 고른 구분 · 채널을 지우면 목록에서 바로 앞의 것을 고름 (맨 앞이었으면 그다음 · 2026-12-01 운영팀 요청)
const nearOf = (list, c) => { const i=list.indexOf(c); return list[i-1] ?? list[i+1] ?? ''; };
function savePcats(list, what){
  const now=new Date().toISOString();
  const item={...(pcatRec||{}), id:PCATS_ID, callType:PCATS_TYPE, saved:now, takenBy:user.name||'', summary:`개인고객 구분 ${list.join(', ')} (${what})`, history:JSON.stringify({cats:list, full:true, at:now, by:user.name||''})};
  pending=pending.filter((p,i)=>(flushing && !i) || !(p.action==='put' && p.item.id===PCATS_ID));   // 보내는 중인 맨 앞 것은 남김 (빼면 보낸 뒤 shift 가 새 것을 지움 · 2026-12-01)
  pending.push({action:'put', item}); writeJSON(PEND_LS,pending);
  pcatRec=item; writeJSON(PCATS_LS, item); flush();
}
function paintChips(){
  const list=pcats(), cats=[...list]; if(form.cat && !cats.includes(form.cat)) cats.push(form.cat);   // 삭제된 구분이어도 이 통화에 고른 것은 보이게
  // 구분 칩은 끌어서 순서를 바꿈 (모든 사람 목록 순서, 2026-11-18)
  $('#catChips').innerHTML = cats.map(c=>`<button type="button"${list.includes(c)?' data-mv':''} data-cat="${esc(c)}" class="${form.cat===c?'on':''}${list.includes(c)?'':' gone'}" aria-pressed="${form.cat===c}" title="누르면 고르기 · 끌어서 순서 바꾸기">${esc(c)}${list.includes(c)?`<span class="x" data-catdel="${esc(c)}" title="'${esc(c)}' 구분 삭제 (모든 사람에게서)">×</span>`:''}</button>`).join('') + `<button type="button" class="add" data-catadd title="구분 추가 (모든 사람에게 보임)">＋</button>`;
  // 보고전달자 칸은 없앰 (2026-11-18). 예전 통화에 적힌 보고전달자는 기록에만 남음
  { const ch=$('#chChips'); if(ch){ const cl=pchans(), chs=[...cl]; if(form.channel && !chs.includes(form.channel)) chs.push(form.channel);   // 채널 (지운 채널이어도 이 통화에 고른 것은 보이게)
    ch.innerHTML = chs.map(c=>`<button type="button"${cl.includes(c)?' data-mv':''} data-ch="${esc(c)}" class="${form.channel===c?'on':''}${cl.includes(c)?'':' gone'}" aria-pressed="${form.channel===c}" title="누르면 고르기 · 끌어서 순서 바꾸기">${esc(c)}${cl.includes(c)?`<span class="x" data-chdel="${esc(c)}" title="'${esc(c)}' 채널 삭제 (모든 사람에게서)">×</span>`:''}</button>`).join('') + `<button type="button" class="add" data-chadd title="채널 추가 (모든 사람에게 보임)">＋</button>`; } }
}
function savePchans(list, what){
  const now=new Date().toISOString();
  const item={...(pchanRec||{}), id:PCHANS_ID, callType:PCHANS_TYPE, saved:now, takenBy:user.name||'', summary:`개인고객 채널 ${list.join(', ')} (${what})`, history:JSON.stringify({chans:list, at:now, by:user.name||''})};
  pending=pending.filter((p,i)=>(flushing && !i) || !(p.action==='put' && p.item.id===PCHANS_ID)); pending.push({action:'put', item}); writeJSON(PEND_LS,pending);
  pchanRec=item; writeJSON(PCHANS_LS, item); flush();
}
//  채널 · 구분 「＋」 이름 받기 = 화면의 확인 창(#askModal) 안 칸 하나 (2026-12-26 QA · 브라우저 기본 prompt 대신 — 공통 확인 창 SY.ask · Enter = 「추가」 · 취소 · Esc = 빈 값)
const askChipName = what => new Promise(r=>{ SY.ask(`<input id="chipNewIn" class="chip-new-in" maxlength="20" autocomplete="off" aria-label="${what} 이름" placeholder="${what} 이름">`, ()=>r(($('#chipNewIn')||{}).value||''), '추가', {title:`${what} 추가`, no:()=>r('')});
  setTimeout(()=>{ const i=$('#chipNewIn'); if(!i) return; i.focus(); i.addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#askYes').click(); } }); }, 0); });
$('#chChips').addEventListener('click', async e=>{
  const x=e.target.closest('[data-chdel]');
  if(x){ e.stopPropagation(); const c=x.dataset.chdel; if(!(await SY.yes(`'${c}' 채널을 삭제할까요?\n모든 사람의 채널 목록에서 빠집니다. (이미 저장된 통화의 채널은 그대로 남습니다)`, '삭제'))) return;
    const was=pchans(); savePchans(was.filter(v=>v!==c), `'${c}' 삭제`); if(form.channel===c){ form.channel=nearOf(was, c); touch(); } else paintChips(); toast(`채널 '${c}'을(를) 삭제했습니다.`); return; }
  const a=e.target.closest('button[data-chadd]');
  if(a){ const v=(await askChipName('채널')).trim().replace(/\s+/g,' ').slice(0,20); if(!v) return;
    if(!pchans().includes(v)){ savePchans([...pchans(), v], `'${v}' 추가`); toast(`채널 '${v}'을(를) 추가했습니다. 모든 사람에게 보입니다.`); } form.channel=v; touch(); return; }
  const b=e.target.closest('button[data-ch]'); if(!b || form.channel===b.dataset.ch) return; form.channel=b.dataset.ch;
  if(form.channel==='메일'){ const mf=pcats().find(c=>c.replace(/\s/g,'')==='메일포워딩'); if(mf) form.cat=mf; }   // 채널 「메일」 → 구분 「메일포워딩」 (2026-12-01 · 구분 목록에 있을 때만 · 그 뒤 구분을 바꾸면 그대로 둠)
  touch(); });   // 채널은 늘 하나 (다시 눌러도 해제 안 됨)
$('#catChips').addEventListener('click', async e=>{
  const x=e.target.closest('[data-catdel]');
  if(x){ e.stopPropagation(); const c=x.dataset.catdel; if(!(await SY.yes(`'${c}' 구분을 삭제할까요?\n모든 사람의 구분 목록에서 빠집니다. (이미 저장된 통화의 구분은 그대로 남습니다)`, '삭제'))) return;
    const was=pcats(); savePcats(was.filter(v=>v!==c), `'${c}' 삭제`); if(form.cat===c){ form.cat=nearOf(was, c); touch(); } else paintChips(); toast(`구분 '${c}'을(를) 삭제했습니다.`); return; }
  const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.catadd!==undefined){ const v=(await askChipName('구분')).trim().replace(/\s+/g,' ').slice(0,20); if(!v) return;
    if(!pcats().includes(v)){ savePcats([...pcats(), v], `'${v}' 추가`); toast(`구분 '${v}'을(를) 추가했습니다. 모든 사람에게 보입니다.`); } form.cat=v; touch(); return; }
  form.cat = form.cat===b.dataset.cat ? '' : b.dataset.cat; touch(); });
// 구분 · 채널 순서 바꾸기: 칩을 끌어 원하는 자리에 놓음 (모든 사람 목록 순서로 저장) — 2026-12-05 공통 모듈 SY.sortable 로(헌법 스물셋 · 칩 자신을 잡음 = 조금 움직여야 끌기 · 그냥 누르면 고르기)
const chipSort = (box, key, all, save, word) => SY.sortable(box, {item:`button[${key}][data-mv]`, handle:`button[${key}][data-mv]`, onEnd:(rows, row)=>{ const now=rows.map(b=>b.getAttribute(key));
  save(now.concat(all().filter(c=>!now.includes(c))), `순서 바꿈 ('${row.getAttribute(key)}')`); paintChips(); toast(`${word} 순서를 바꿨습니다. 모든 사람에게 같은 순서로 보입니다.`); }});
chipSort($('#catChips'), 'data-cat', pcats, savePcats, '구분'); chipSort($('#chChips'), 'data-ch', pchans, savePchans, '채널');
// 멤버 이름 (멤버관리 · 공유 시트 members 탭): 이 브라우저에 기억해 두고 열 때마다 새로
const MEMBERS_LS='sayuwon_member_names';
let memberNames = readJSON(MEMBERS_LS, []);
async function loadMembers(){ if(!getKey()) return; try{ const j=await SY.call({action:'members'}); memberNames=(j.members||[]).map(m=>String(m.name||'').trim()).filter(Boolean); writeJSON(MEMBERS_LS, memberNames); paintChips(); paintOwn(); }catch(_){} }
setTimeout(loadMembers, 500); setInterval(loadMembers, 2*60e3); window.addEventListener('focus', loadMembers);   // 새 멤버는 2분마다 · 이 창으로 돌아올 때 다시 받아 자동으로 추가
// 예약 여부 칸은 없앰 (2026-11-18 · 안 씀). 예전 통화에 적힌 값은 기록에만 남음
// ===================== 카카오톡 보고용 글자 복사 =====================
// [구분] / 고객 이름 / 연락처 / 일시 / 인원 / 문의내용 (비어 있는 줄은 뺌)
function reportText(){ const f=form, who=(cur && SY.realName(cur.takenBy, cur)) || user.name || '';   // 옛 기록의 관리자 계정 이름은 그때 쓴 사람 (SY.realName · 2026-12-16)
  // 비어 있는 항목은 줄째 빼고 (첫 줄은 늘)
  const phone = /^010-?$/.test(String(f.phone||'').trim()) ? '' : f.phone;
  // 메일 (2026-12-04 운영팀 「이메일은 문의 내용이 아니라 메일 제목으로 · 메일 포워딩은 채널 : 메일을 넣을 필요 없어」)
  const fwd = String(f.cat||'').replace(/\s/g,'')==='메일포워딩', mail = fwd || isMailCh(f.channel);
  return [`[${f.cat||CAT_DEFAULT}]`,   // 첫 줄은 [구분]만 (받은 사람 이름 · 보고전달자는 넣지 않음, 2026-11-18)
    f.channel && !(fwd && isMailCh(f.channel)) && `채널 : ${f.channel}`,   // 채널 (2026-11-24) · 구분 메일포워딩 + 채널 메일이면 뺌
    f.name && `고객 이름 : ${f.name}`, phone && `연락처 : ${phone}`, String(f.email||'').trim() && `이메일 : ${String(f.email).trim()}`, f.date && `일시 : ${dLabel(f.date)}`,
    f.people && `인원 : ${f.people}${/^\d+$/.test(f.people)?'명':''}`, String(f.product||'').trim() && `상품 : ${f.product}`, String(f.note||'').trim() && `${mail?'메일 제목':'문의내용'} : ${SY.trimEdge(f.note)}`].filter(Boolean).join('\n'); }   // 문의 내용 끝의 줄바꿈이 보고 글 끝에 붙지 않게 (2026-12-05)
const copyText = SY.copy;   // 공통 (js/common.js)
// 보고 글자 복사 → 미리보기 팝업 (글자를 고칠 수 있음) → 「복사하기」로 복사. 고친 글자는 이 팝업에서만 (통화 기록은 그대로)
const closeCopy = () => { $('#copyModal').hidden=true; };
$('#copyBtn').onclick=()=>{ $('#copyOut').value=reportText(); $('#copyModal').hidden=false; setTimeout(()=>{ const t=$('#copyOut'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); },0); };
//  복사는 맨 앞 · 맨 끝 줄바꿈 · 빈칸을 빼고 — 붙여 넣으면 글이 끝나는 곳에서 바로 끝나게 (2026-12-05 운영팀 「붙여넣을 때 항상 밑에 enter 가 한번 더」 · 가운데 줄은 그대로)
$('#copyDo').onclick=async()=>{ const ok=await copyText(SY.trimEdge($('#copyOut').value)); toast(ok ? '보고 글자를 복사했습니다. 카카오톡에 붙여 넣으세요.' : '복사하지 못했습니다.'); if(ok) closeCopy(); };
$('#copyClose').onclick=closeCopy;
$('#copyModal').addEventListener('click', e=>{ if(e.target.id==='copyModal') closeCopy(); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#copyModal').hidden){ e.preventDefault(); closeCopy(); } });
// ===================== 전산 예약 정보 붙여넣기 (PC 에서만 · 2026-11-27) =====================
// 사유원 전산(관리자 사이트)의 예약 정보 글(항목 이름 ⇥ 값)을 붙여 넣으면 통화 기록의 칸을 채움. 새 칸 · 새 DB 항목 없음 (화면의 칸 값만 바꿈 → 저장은 평소대로)
//  방문자정보 이름(전화) → 고객 이름 · 연락처 / 방문일자 → 일시 / 예약인원 → 인원 / 상품정보 → 상품 정보 (이 다섯은 비어 있는 칸만) · 나머지 항목(테이블 · 금액 · 할인 · 등록)은 어디에도 넣지 않음 — 문의 내용은 건드리지 않음
const PASTE_KEYS = {'방문일자':'visit', '상품정보':'product', '방문자정보':'visitor', '예약인원':'people', '테이블정보':'table', '상품금액':'price', '할인금액':'disc', '금액':'total'};
const PASTE_RE = /^(방문일자|상품정보|방문자정보|예약인원|테이블정보|상품금액|할인금액|금액)\s*(?:\(\s*순번\s*\))?\s*[:：]?\s*(.*)$/;
function parseAdminText(text){
  const lines = String(text||'').replace(/\r/g,'').split('\n').map(s=>s.replace(/[\t ]+/g,' ').trim());
  const o = {discs:[]}; let found=0, wait='';   // wait: 값이 다음 줄에 있는 항목 (이름만 있는 줄)
  lines.forEach(ln=>{
    if(!ln) return;
    if(/^[*＊※]/.test(ln)){ o.discs.push('* '+ln.replace(/^[*＊※]\s*/,'')); found++; wait=''; return; }
    let m = ln.match(/^등록(?:일시|일)?\s*[:：]\s*(.+)$/); if(m){ o.reg=m[1].trim(); found++; wait=''; return; }
    m = ln.match(PASTE_RE);
    if(m){ const k=PASTE_KEYS[m[1]]; found++; if(m[2]){ o[k]=m[2].trim(); wait=''; } else wait=k; return; }
    if(wait && !/^상품\s*정보$/.test(ln)){ o[wait]=ln; wait=''; }
  });
  if(!found || !(o.discs.length || o.reg || Object.keys(PASTE_KEYS).some(n=>o[PASTE_KEYS[n]]))) return null;   // 항목 이름만 있고 값이 하나도 없으면 못 찾은 것으로
  const r ={name:'', phone:'', date:'', people:'', product:String(o.product||'').trim(), order:'', raw:o};
  if(o.visitor){ const p=o.visitor.match(/0\d{1,2}[-\s.]?\d{3,4}[-\s.]?\d{4}/);
    r.phone = p ? fmtPhone(p[0].replace(/\D/g,'')) : '';
    r.name = (p ? o.visitor.replace(p[0],'') : o.visitor).replace(/[()（）]/g,' ').replace(/\s+/g,' ').trim(); }
  if(o.visit){ const d=o.visit.match(/(\d{4})\s*[.\-\/년]\s*(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})/);
    if(d){ const t=new Date(+d[1], +d[2]-1, +d[3]); if(t.getMonth()===+d[2]-1) r.date=ymd(t); }
    const n=o.visit.match(/\(\s*(\d+)\s*\)\s*$/); if(n) r.order=n[1]; }
  if(o.people){ const n=o.people.match(/\d+/); if(n) r.people=n[0]; }
  return (r.name || r.phone || r.date || r.people || r.product) ? r : null;   // 채울 것(이름 · 연락처 · 일시 · 인원 · 상품 정보)이 하나도 없으면 못 찾은 것으로
}
const closePaste = () => { $('#pasteModal').hidden=true; };
// 첫 화면 「예약 내역 붙여넣기」(#startPaste · 2026-12-14): 같은 창 · 같은 읽기 — 「새 통화로 시작」 을 누르면 새 통화를 시작하면서 칸을 채움(못 읽으면 시작하지 않음 · 휴대폰에서도 보임)
let pasteStart=false;
const openPaste = st => { pasteStart=!!st; $('#pasteDo').textContent = st ? '새 통화로 시작' : '채우기'; $('#pasteIn').value=''; $('#pasteMsg').textContent=''; $('#pasteModal').hidden=false; setTimeout(()=>$('#pasteIn').focus(),0); };
$('#startPaste').onclick=()=>openPaste(true);
$('#pasteBtn').onclick=()=>openPaste(false);
$('#pasteDo').onclick=async ()=>{
  const r=parseAdminText($('#pasteIn').value);
  if(!r){ $('#pasteMsg').textContent = $('#pasteIn').value.trim() ? '예약 정보를 찾지 못했습니다. 전산의 예약 정보(방문일자 · 방문자정보 · 예약인원 …)를 복사해 붙여 넣어 주세요.' : '전산에서 복사한 예약 정보를 붙여 넣어 주세요.'; return; }
  if(pasteStart){ closePaste(); endStart(); $('#startQ').value=''; if(!(await newCall())) return; }   // 첫 화면에서: 「전화번호 없이 새 통화」 와 같은 시작 뒤 아래에서 채움
  const kept=[];   // 이미 다른 값이 적혀 있어 그대로 둔 칸
  [['name','고객님 성함'],['phone','연락처'],['date','일시'],['people','인원'],['product','상품 정보']].forEach(([k,label])=>{
    if(!r[k]) return; const now=String(form[k]||'').trim();
    if(!now || (k==='phone' && /^010-?$/.test(now))) form[k]=r[k]; else if(now!==r[k]) kept.push(label); });
  closePaste(); touch(); paintForm(true);   // 문의 내용은 건드리지 않음 (2026-11-27 운영팀: 상품 · 금액 · 할인 · 등록을 문의 내용에 넣던 것 없앰)
  if(pasteStart){ pasteStart=false; setTimeout(()=>{ const el=$('#fNote'); if(el) el.focus(); }, 0); }
  toast(kept.length ? `이미 적혀 있던 ${kept.join(' · ')} 칸은 그대로 두었습니다 (빈 칸만 채움).` : '칸을 채웠습니다. 확인한 뒤 저장해 주세요.');
};
$('#pasteClose').onclick=closePaste;
$('#pasteModal').addEventListener('click', e=>{ if(e.target.id==='pasteModal') closePaste(); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#pasteModal').hidden){ e.preventDefault(); closePaste(); } });
const hasContent = () => !!(form.note.trim() || String(form.mail||'').trim() || String(form.product||'').trim() || String(form.email||'').trim() || form.name.trim() || form.phone.trim() || form.tasks.length);
function save(auto){
  clearTimeout(autoT);
  if(!hasContent()){ if(!auto) toast('문의 내용이나 고객 정보를 넣어 주세요.'); return; }
  if(!auto && $('#taskAddIn').value.trim()) $('#taskAdd').requestSubmit();   // 과업 칸에 적어 두고 추가를 안 누른 것도
  // 개인고객 문의는 처리가 필요한 것만 남기므로, 처음 저장할 때 추후 과업 하나(마감 오늘, 처리되면 체크). 지우면 다시 저장해도 다시 생기지 않음
  // 과업 이름 = 문의 내용 그대로 (2026-11-18 · 예전: 「문의 처리 현황 점검」 + 메모에 문의 내용). 과업 이름을 직접 고치기 전까지는 문의 내용을 고치면 같이 바뀜
  const inqTitle = () => form.note.trim().replace(/\s*\n+\s*/g,' / ') || '문의 처리 현황 점검';
  //  고객 응대 멘트를 체크한 통화는 이 과업을 만들지 않음 (2026-12-05 운영팀 「멘트에서 체크를 하면 문의처리 현황 점검이나 문의 내용을 추후과업으로 올리는 것을 빼기」 · 체크할 때 이미 있던 것도 뺌 — mentList change)
  if(!cur && SY_AUTO.isOn('pcask', items) && !form.tasks.some(t=>t.id==='inqcheck' || t.ment)) form.tasks.push({id:'inqcheck', title:inqTitle(), done:false, memo:'', titleAuto:1, at:new Date().toISOString(), due:todayYmd(), by:user.name||'', auto:1});
  { const ic=form.tasks.find(t=>t.id==='inqcheck');
    if(ic && ic.memoAuto){ if(ic.memo.trim()===form.note.trim() && !ic.titleSet){ ic.memo=''; ic.titleAuto=1; } delete ic.memoAuto; }   // 예전 모양(메모 = 문의 내용) → 이름 = 문의 내용
    if(ic && ic.titleAuto && !ic.titleSet) ic.title=inqTitle();
    // 메일 전문 → 이 과업의 메모 (2026-12-03 · 과업 이름 = 문의 내용 그대로) · 메모를 직접 고치면(여기 · 나의 할일) 더 따라가지 않음
    const mail=String(form.mail||'').trim(); let pm=''; try{ pm=String(JSON.parse(saved).mail||'').trim(); }catch(_){}
    if(ic && ((ic.memoMail && String(ic.memo||'').trim()===pm) || (!String(ic.memo||'').trim() && mail))){ ic.memo=mail; if(mail) ic.memoMail=1; else delete ic.memoMail; } }
  if(!form.cat){ form.cat=CAT_DEFAULT; if(!pcats().includes(CAT_DEFAULT)) savePcats([CAT_DEFAULT, ...pcats()], `'${CAT_DEFAULT}' 추가 (구분 없이 저장)`); paintChips(); }   // 구분을 안 고르고 저장하면 '문의' (2026-11-18)
  pTaskSync();   // 그사이 다른 사람이 체크한 과업을 먼저 받음 — 예전 상태로 덮지 않게 (2026-12-01)
  const item=toItem(); put(item); cur=item; saved=JSON.stringify(form); startedAt=null;
  lastAuto = auto ? Date.now() : null; paintForm(); if(!auto) toast('저장했습니다.');
  // 보고전달자 칸을 없애서 저장할 때 보고 글자 팝업은 자동으로 띄우지 않음 (위 「보고 글자 복사」 버튼으로, 2026-11-18)
}
// 자동 저장 (단체 화면처럼): 마지막으로 고친 뒤 30초가 지나면 · 다른 창으로 가면 바로. 저장 버튼 · Ctrl+S 도 그대로


function scheduleAuto(){ clearTimeout(autoT); if(isDirty() && hasContent()) autoT=setTimeout(()=>{ if(isDirty()) save(true); }, AUTO_SAVE_MS); }
document.addEventListener('visibilitychange', ()=>{ if(document.hidden && isDirty() && hasContent()) save(true); });
$('#callForm').addEventListener('submit', e=>{ e.preventDefault(); save(); });
document.addEventListener('keydown', e=>{ if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='s'){ e.preventDefault(); save(); } });
// 새 통화: 고치던 내용이 있으면 바로 저장하고 새 통화 (내용이 없어 저장할 수 없을 때만 묻기, 2026-11-17) · 묻는 창 = 공통 확인 창 SY.yes (2026-12-26 QA · 브라우저 기본 confirm 대신) → 묻는 때만 약속(Promise)을 돌려주므로 부르는 곳은 await
function newCall(force){ if(!force && isDirty()){ if(hasContent()) save(true); else return SY.yes('저장하지 않은 내용이 있습니다. 버리고 새 응대를 시작할까요?', '새 응대').then(ok=>ok ? newCall(true) : false); } clearTimeout(autoT); lastAuto=null; reportShown=''; cur=null; form=blankForm(); saved=JSON.stringify(form); startedAt=null; paintForm(true); $('#fName').focus(); return true; }
$('#newBtn').onclick=async ()=>{ const d=isDirty() && hasContent(); if(await newCall()){ if(d) toast('고치던 내용을 저장했습니다.'); showStart(); } };   // 새 응대 = 전화번호 첫 화면부터 (2026-12-04)
document.addEventListener('keydown', e=>{ if(e.altKey && !e.ctrlKey && (e.key==='n'||e.key==='N'||e.code==='KeyN')){ e.preventDefault(); $('#newBtn').click(); } });   // Alt+N = 새 통화 (단체 화면과 같음)
window.addEventListener('beforeunload', e=>{ if(isDirty()){ e.preventDefault(); e.returnValue=''; } });
async function openItem(id){ const r=shown().find(x=>x.id===id); if(!r) return; if(cur && cur.id===id){ endStart(); return; } if(isDirty() && !(await SY.yes('저장하지 않은 내용이 있습니다. 버리고 이 기록을 열까요?', '버리기'))) return; endStart(); clearTimeout(autoT); lastAuto=null; cur=r; form=fromItem(r); reportShown=form.reportTo||''; saved=JSON.stringify(form); startedAt=null; paintForm(true); window.scrollTo({top:0, behavior:'smooth'}); }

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
  $('#startNewT').textContent = typed ? `「${fmtPhone(v)||v}」 새 통화로 시작` : '전화번호 없이 새 통화';
}
async function startNew(){
  const v=$('#startQ').value, ph=SY.telBlank(v) ? '' : (fmtPhone(v)||String(v).trim()), prev=startHits().find(r=>r.contact);
  endStart(); $('#startQ').value='';
  if(!(await newCall())) return;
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
// 「메일 포워딩」 단추는 2026-12-23 없앰 (운영팀 「개인 고객 응대에 메일 포워딩은 삭제 · 다 메일 포워딩에서만 진행」 → 메일 포워딩 화면 mailfwd.html · 예전 기록도 거기서)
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
// ▣ js/personal/06-ment.js — 고객 응대 멘트(찾기 · 체크 → 추후 과업) · 머리줄 「알림」 → 알림 관리 창
// ===== 고객 응대 멘트 (2026-12-05 · 운영팀 「추후과업 아래에 고객 응대 멘트 · 어떤 멘트를 체크하면 바로 추후과업에 반영 · 검색하고 체크 · 1개 이상 · 과업마다 넣을 추후과업은 알림에」) =====
//  목록 = 고객 응대 멘트 화면과 같은 자료(기록 줄 mentdb · 같이 받는 목록에서 읽음 · 멘트 화면에서 고치면 여기에도) · 찾기 칸 + 체크 칸
//  체크 → 이 고객(통화)의 추후 과업 하나 {ment:멘트 id, auto:1, list:'@personal'} · 체크를 풀면 그 멘트의 안 끝난 과업을 뺌 · 체크 상태 = 그 멘트 과업이 이 통화에 있나
//  멘트마다 넣을 과업 = 머리줄 「알림」 창 「멘트 과업」(이름 · 마감 · 담당 — 비우면 「멘트 이름 메시지 전송」 · 그날 · 통화 담당) → 공통 업무 설정 줄 commondb 의 mentTask {멘트 id: {title, due, who}}
//   due = '0' 그날 · '1' · '2' · '3' · '7' 며칠 뒤 · 'v' 방문 일시 · 'v-1' 그 하루 전 (방문 일시가 비면 그날) · 자동 알림 SY_AUTO 'mentask' (꺼 두면 체크해도 과업이 안 생김)
//  통화 안의 과업이라 나의 할일 · 첫 화면에서 누르면 이 고객(personal.html?open=통화 id)으로 감 (헌법 여덟 · 개인고객 과업과 같은 길)
var mentItems = SY.readJSON('sy_ment_cache', null) || [], mentCm = null;   // 멘트 목록(멘트 화면이 이 브라우저에 둔 사본부터) · 공통 업무 설정 줄
function mentRows(all){ const m=(all||[]).find(r=>r && r.id==='mentdb' && !r.deleted); if(m){ try{ const h=JSON.parse(m.history||'{}'); if(Array.isArray(h.items)) mentItems=h.items; }catch(_){} }
  const c=(all||[]).find(r=>r && r.id==='commondb' && !r.deleted); if(c){ mentCm=c; SY_AUTO.isOn('mentask', all); } mentPaint(); }   // isOn(…, all) = 켜기 · 끄기도 새로 읽음
const mentTtl = m => String((m && m.title)||'').replace(/^\s*\[?\s*사유원\s*\]\s*/,'').trim() || '멘트';
const mentDefT = m => mentTtl(m)+' 메시지 전송';   // 과업 이름 기본 = 「멘트 제목 메시지 전송」 (2026-12-05 운영팀 · 예: 사전예약 안내 메시지 전송) — 알림 창에 이름을 적으면 그 이름
const mentCfg = () => { try{ return (JSON.parse((mentCm && mentCm.history)||'{}').mentTask) || {}; }catch(_){ return {}; } };
const mentSubs = a => (Array.isArray(a) ? a : []).map(s=>String(s||'').trim()).filter(Boolean).slice(0, 20);   // 세부 과업 이름들
const MT_DUE = [['0','그날'],['1','다음날'],['2','2일 뒤'],['3','3일 뒤'],['7','7일 뒤'],['v','방문 일시'],['v-1','방문 일시 하루 전']];
const mentAdd = (d, n) => { const x=new Date(d+'T00:00:00'); x.setDate(x.getDate()+n); return ymd(x); };
function mentDue(s){ s=String(s||'0'); const v=/^\d{4}-\d{2}-\d{2}$/.test(String(form.date||'')) ? form.date : '';
  if(s==='v') return v || todayYmd(); if(s==='v-1') return v ? mentAdd(v, -1) : todayYmd();
  return mentAdd(todayYmd(), Math.max(0, parseInt(s, 10)||0)); }
function mentPaint(){ const box=$('#mentList'); if(!box || !mentItems) return;   // 이 파일을 다 읽기 전(첫 그리기)에는 건너뜀 — 아래 맨 끝에서 다시
  const q=SY.key($('#mentQ').value), cfg=mentCfg(), on=new Set((form.tasks||[]).filter(t=>t.ment).map(t=>t.ment));
  const L=mentItems.map((m,i)=>({m,i})).sort((a,b)=>(!!b.m.fav-!!a.m.fav) || a.i-b.i).map(o=>o.m).filter(m=>!q || SY.key(mentTtl(m)+(m.body||'')).includes(q)).filter(m=>on.has(m.id) || !(cfg[m.id]||{}).off);   // 즐겨찾기가 위 (멘트 화면과 같은 순서) · 「추후 과업 만들기」를 끈 멘트는 빠짐(이미 체크된 것만 남김 · 2026-12-05)
  box.innerHTML = L.length ? L.map(m=>`<li${on.has(m.id)?' class="on"':''}><label title="${esc(String(m.body||'').slice(0,300))}"><input type="checkbox" data-mck="${esc(m.id)}"${on.has(m.id)?' checked':''}><span>${esc(mentTtl(m))}</span></label></li>`).join('')
    : `<li class="empty">${q?'찾은 멘트가 없습니다.':'멘트가 없습니다.'}</li>`; }
$('#mentQ').addEventListener('input', mentPaint);
//  멘트 화면에서 더하기 · 지우기 · 순서 · ★ 를 바꾸면: 같은 브라우저의 다른 창이면 바로(멘트 화면이 이 브라우저 사본 sy_ment_cache 를 고침 → storage 이벤트), 다른 컴퓨터면 바뀜 알림(onRev → pull → mentRows) · 창으로 돌아올 때 · 30초마다 (2026-12-05 운영팀 「삭제 · 추가 · 순서도 연동되는지」)
window.addEventListener('storage', e=>{ if(!/(^|:)sy_ment_cache$/.test(String(e.key||''))) return;   // 열쇠 앞에 mock: · test: 가 붙음(js/common.js 칸막이) — 읽기는 SY.readJSON 이 제 것으로
  const v=SY.readJSON('sy_ment_cache', null); if(Array.isArray(v)){ mentItems=v; mentPaint(); if(mentAlW && !mentAlW.root.hidden) mentAlRows(); } });
$('#mentList').addEventListener('change', e=>{ const c=e.target.closest('[data-mck]'); if(!c) return; const id=c.dataset.mck, m=mentItems.find(x=>x.id===id); if(!m) return;
  if(c.checked){
    if(!SY_AUTO.isOn('mentask')){ c.checked=false; toast('고객 응대 멘트 과업 알림이 꺼져 있습니다 (머리줄 「알림」).'); return; }
    const C=mentCfg()[id]||{}; if(C.off){ c.checked=false; toast('추후 과업이 없는 멘트입니다 (머리줄 「알림」 › 「멘트 과업」).'); return; }
    const title=String(C.title||'').trim()||mentDefT(m), due=mentDue(C.due);
    const t={id:SY.newId('m'), title, done:false, memo:'', at:new Date().toISOString(), due, by:user.name||'', auto:1, ment:id, list:SY_AUTO.listOf('mentask')};
    const who=SY.names((C.who||[]).join(', ')); if(who.length) SY.setWho(t, who);
    const subs=mentSubs(C.subs); if(subs.length) t.xsubs=subs.map((s,i)=>({id:'x'+Date.now().toString(36)+i, title:s, done:false}));   // 세부 과업 (2026-12-05) — 과업의 세부 과제 칸 그대로
    form.tasks=form.tasks.filter(x=>!(x.id==='inqcheck' && !x.done && !x.titleSet));   // 저절로 생긴 문의 과업(문의 내용 · 문의 처리 현황 점검)은 뺌 — 끝냈거나 이름을 직접 고친 것은 그대로 (2026-12-05)
    form.tasks.push(t); taskChanged(); toast(`과업 「${title}」 넣었습니다 (마감 ${dLabel(due)}).`);
  } else {
    if(!(form.tasks||[]).some(t=>t.ment===id && !t.done)){ c.checked=true; toast('이미 끝낸 과업이라 그대로 둡니다.'); return; }
    form.tasks=form.tasks.filter(t=>!(t.ment===id && !t.done)); taskChanged(); toast(`「${mentTtl(m)}」 과업을 뺐습니다.`); }
});
// ---- 머리줄 「알림」(「고객 응대 목록」 오른쪽 · 2026-12-17 헌법 서른 — 예전 「＋ 새 응대」 오른쪽) → 알림 관리 창: 켜기 · 끄기 + 멘트 과업 ----
const mentBell = SY.bellBtn({cls:'sy-albtn', title:'개인고객 응대 알림 · 멘트 과업', onClick:()=>mentAlOpen()});
if(user.name) $('#allCallsBtn').after(mentBell);
//  멘트마다 「추후 과업 만들기」 체크를 끄면 off:1 = 추후 과업 없음 → 개인고객 응대의 체크 목록에서 빠짐 (2026-12-05 운영팀 「모든 통화응대가 다 추후과업이 필요한 게 아니야」)
//  「멘트 과업」 = 왼쪽 멘트 찾기 · 목록(넣을 과업 · 마감 · 세부 n 요약) / 오른쪽 고른 멘트의 과업 이름 · 마감 · 담당 · 세부 과업(여럿 · 2026-12-05 운영팀 「멘트 과업에서 세부과업도」)
var mentAlW=null, mentAlBase='', mentAlFrom={}, mentAlDraft={}, mentAlSel='';
const mentNorm = o => { const r={}; Object.keys(o||{}).sort().forEach(k=>{ const c=o[k]||{}, title=String(c.title||'').trim(), due=MT_DUE.some(x=>x[0]===c.due) ? c.due : '0', who=SY.names((c.who||[]).join(', ')), subs=mentSubs(c.subs), off=c.off ? 1 : 0;
  if(off) r[k]={off}; else if(title || due!=='0' || who.length || subs.length) r[k]={title, due, who, subs}; }); return r; };   // off = 추후 과업 없음 (2026-12-05 · 다른 칸은 남기지 않음)
const mentAlSnap = () => JSON.stringify([mentNorm(mentAlDraft), SY_AUTO.switchSnap(mentAlW.root)]);
const mentAlDirty = () => mentAlW.root.querySelector('[data-mtsave]').classList.toggle('dirty', mentAlSnap()!==mentAlBase);
const mentAlD = id => (mentAlDraft[id] ||= {});
const mentAlSum = m => { const C=mentAlDraft[m.id]||{}; if(C.off) return '추후 과업 없음'; const n=mentSubs(C.subs).length, d=(MT_DUE.find(x=>x[0]===(C.due||'0'))||MT_DUE[0])[1];
  return `${String(C.title||'').trim()||mentDefT(m)} ·${d}${n?` · 세부 ${n}`:''}`; };
function mentAlList(){ const W=mentAlW.root, q=SY.key(W.querySelector('[data-mtq]').value);
  const L=mentItems.map((m,i)=>({m,i})).sort((a,b)=>(!!b.m.fav-!!a.m.fav) || a.i-b.i).map(o=>o.m).filter(m=>!q || SY.key(mentTtl(m)+(m.body||'')).includes(q));
  W.querySelector('[data-mtlist]').innerHTML = L.length ? L.map(m=>`<li><button type="button" class="mt-it${m.id===mentAlSel?' on':''}${(mentAlDraft[m.id]||{}).off?' off':''}" data-mtpick="${esc(m.id)}"><b>${esc(mentTtl(m))}</b><small>${esc(mentAlSum(m))}</small></button></li>`).join('')
    : `<li class="empty">${q?'찾은 멘트가 없습니다.':'멘트가 없습니다.'}</li>`; }
function mentAlEd(){ const W=mentAlW.root, box=W.querySelector('[data-mted]'), m=mentItems.find(x=>x.id===mentAlSel);
  if(!m){ box.innerHTML='<p class="empty">멘트를 고르세요.</p>'; return; }
  const C=mentAlDraft[m.id]||{}, d=C.due||'0', id=esc(m.id), names=[...memberNames].sort((a,b)=>a.localeCompare(b,'ko')), subs=Array.isArray(C.subs)?C.subs:[];
  box.innerHTML = `<h3 class="mt-ed-h">${esc(mentTtl(m))}</h3>`
    + `<label class="mt-on"><input type="checkbox" data-mton="${id}"${C.off?'':' checked'}><span>추후 과업 만들기</span></label><div class="mt-flds"${C.off?' hidden':''}>`
    + `<label class="mt-f"><span>과업 이름</span><input data-mtt="${id}" data-ime="ko" maxlength="60" autocomplete="off" placeholder="${esc(mentDefT(m))}" value="${esc(C.title||'')}"></label>`
    + `<div class="mt-f2"><label class="mt-f"><span>마감</span><select class="sy-sel" data-mtd="${id}">${MT_DUE.map(([v,l])=>`<option value="${v}"${d===v?' selected':''}>${l}</option>`).join('')}</select></label>`
    + `<div class="mt-f"><span>담당</span>${SY.whoBtn({sel:SY.names((C.who||[]).join(', ')), names, def:'통화 담당', attrs:`data-mtw="${id}" aria-label="과업 담당"`, cls:'sy-sel'})}</div></div>`
    + `<div class="mt-f"><span>세부 과업</span><ul class="mt-subs">${subs.map((s,i)=>`<li><input data-mts="${i}" data-ime="ko" maxlength="60" autocomplete="off" value="${esc(s)}" aria-label="세부 과업 ${i+1}"><button type="button" class="tsub-del" data-mtsdel="${i}" title="세부 과업 빼기" aria-label="세부 과업 빼기">×</button></li>`).join('')}</ul>`
    + `<div class="mt-sadd"><input data-mtsadd data-ime="ko" maxlength="60" autocomplete="off" placeholder="+ 세부 과업 추가 (적고 Enter)"><button type="button" class="btn" data-mtsaddbtn>추가</button></div></div></div>`; }
function mentAlRows(){ if(!mentItems.some(m=>m.id===mentAlSel)) mentAlSel=(mentItems.find(m=>mentAlDraft[m.id])||mentItems[0]||{}).id||''; mentAlList(); mentAlEd(); }
function mentAlSubAdd(){ const R=mentAlW.root, i=R.querySelector('[data-mtsadd]'), v=SY.trimEdge ? SY.trimEdge(i.value) : i.value.trim(); if(!v || !mentAlSel){ i.focus(); return; }
  const C=mentAlD(mentAlSel); C.subs=[...(Array.isArray(C.subs)?C.subs:[]), v]; mentAlEd(); mentAlList(); mentAlDirty(); R.querySelector('[data-mtsadd]').focus(); }
async function mentAlOpen(){ mentBell.disabled=true; let all=null; try{ const j=await SY.list(); all=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]); mentRows(all); }catch(_){} mentBell.disabled=false;
  if(!mentAlW){ mentAlW=SY.settings({id:'syMentAl', title:'알림 관리 · 개인고객 응대', alerts:['pcask','mentask'], top:'<button type="button" class="btn primary" data-mtsave>저장</button>',
      sections:[{key:'set', label:'알림 켜기 · 끄기', html:'<div data-mtsw></div>'}, {key:'ment', label:'멘트 과업', html:'<div class="mt-two"><div class="mt-side"><input class="mt-cfg-q" type="search" data-mtq lang="ko" data-ime="ko" placeholder="멘트 찾기" autocomplete="off"><ul class="mt-list" data-mtlist></ul></div><div class="mt-ed" data-mted></div></div>'}]});
    const R=mentAlW.root;
    R.addEventListener('input', e=>{ const t=e.target, ds=t.dataset; if(t.matches('[data-mtq]')){ mentAlList(); return; }
      if(ds.mtt!=null) mentAlD(ds.mtt).title=t.value;
      else if(ds.mts!=null){ const C=mentAlD(mentAlSel); C.subs=[...(Array.isArray(C.subs)?C.subs:[])]; C.subs[+ds.mts]=t.value; }
      else return; mentAlList(); mentAlDirty(); });
    R.addEventListener('change', e=>{ const t=e.target; if(t.dataset.mtd!=null){ mentAlD(t.dataset.mtd).due=t.value; mentAlList(); }
      if(t.dataset.mton!=null){ const C=mentAlD(t.dataset.mton); if(t.checked) delete C.off; else C.off=1; mentAlEd(); mentAlList(); mentAlDirty(); return; } if(t.dataset.mtd!=null || t.matches('[data-asw]')) mentAlDirty(); });
    R.addEventListener('click', e=>{ const p=e.target.closest('[data-mtpick]'); if(p){ mentAlSel=p.dataset.mtpick; mentAlList(); mentAlEd(); return; }
      const x=e.target.closest('[data-mtsdel]'); if(x){ const C=mentAlD(mentAlSel); C.subs=(Array.isArray(C.subs)?C.subs:[]).filter((_,i)=>i!==+x.dataset.mtsdel); mentAlEd(); mentAlList(); mentAlDirty(); return; }
      if(e.target.closest('[data-mtsaddbtn]')) mentAlSubAdd(); });
    R.addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing && e.target.matches('[data-mtsadd]')){ e.preventDefault(); mentAlSubAdd(); } });
    document.addEventListener('sy-who', e=>{ const id=e.detail.ds.mtw; if(id==null || !mentAlW || mentAlW.root.hidden) return; mentAlD(id).who=e.detail.list.slice(); mentAlEd(); mentAlDirty(); });
    R.querySelector('[data-mtsave]').onclick=mentAlSave; }
  mentAlFrom=mentNorm(mentCfg()); mentAlDraft=JSON.parse(JSON.stringify(mentAlFrom));
  mentAlW.root.querySelector('[data-mtsw]').innerHTML=SY_AUTO.switchHTML(['pcask','mentask'], all);
  mentAlW.root.querySelector('[data-mtq]').value=''; mentAlRows(); mentAlBase=mentAlSnap(); mentAlDirty(); mentAlW.open(mentAlW.win.dataset.setOn||'set'); }
async function mentAlSave(){ const S=mentAlW.root.querySelector('[data-mtsave]'); if(mentAlSnap()===mentAlBase){ toast('바뀐 것이 없습니다.'); return; } S.disabled=true;
  try{ await SY_AUTO.switchSave(mentAlW.root, '개인고객 응대');
    const want=mentNorm(mentAlDraft), ids=[...new Set([...Object.keys(want), ...Object.keys(mentAlFrom)])].filter(k=>JSON.stringify(want[k])!==JSON.stringify(mentAlFrom[k]));
    if(ids.length){   // 고친 멘트만 지금 기록에 덮음 (그사이 다른 사람이 고친 다른 멘트는 그대로)
      const j=await SY.list(), all=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]), it=all.find(x=>x.id==='commondb' && !x.deleted)||null;
      let h={}; try{ h=JSON.parse((it && it.history)||'{}')||{}; }catch(_){}
      const mt={...(h.mentTask||{})}; ids.forEach(k=>{ if(want[k]) mt[k]=want[k]; else delete mt[k]; });
      const now=new Date().toISOString(), me=user.name||'', what=`고객 응대 멘트 과업 ${ids.length}개 고침 (개인고객 응대)`;
      const item={...(it||{}), id:'commondb', callType:(it && it.callType)||'공통업무설정', saved:(it && it.saved)||now, takenBy:(it && it.takenBy)||me, owner:'', summary:`공통 업무 알림 · ${what}`.slice(0,120),
        history:JSON.stringify({...h, mentTask:mt, log:[...(Array.isArray(h.log) ? h.log : []), {at:now, by:me, what}].slice(-200)})};
      delete item.date; delete item.org;
      await SY.call({action:'put', item}); try{ SY.live.post({t:'put', item}); }catch(_){} mentCm=item; }
    mentAlFrom=mentNorm(mentCfg()); mentAlDraft=JSON.parse(JSON.stringify(mentAlFrom)); mentAlRows(); mentAlBase=mentAlSnap(); mentAlDirty(); mentPaint();   // 저장해도 창은 그대로 (2026-12-05 운영팀) · 새 기준으로 노란 점 지움
    toast('저장했습니다.'); }
  catch(e){ toast(e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||'')); }
  finally{ S.disabled=false; } }
mentPaint();   // 첫 그리기 (위의 paintForm 은 이 부분을 읽기 전에 돌아서)
