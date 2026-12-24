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
$('#me').innerHTML = user.name ? `👤 <b>${esc(user.name)}</b>` : '';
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
// 관여한 사람 (2026-11-30 · SY.involved): 이름마다 한 칸 · 담당은 초록 · 마우스를 올리면 한 일(담당 · 받음 · 과업 추가 · 과업 완료 · 고침)
//  옛 기록에 관리자 계정 이름으로 남은 것은 그때 그 계정을 쓴 사람으로 보임(SY.realName · 2026-12-16) — 말풍선 끝에 「관리자 계정으로」
const invHtml = r => SY.involved(r).map(o=>`<span class="pv-n${o.roles.includes('담당')?' own':''}" title="${esc(o.roles.join(' · ')+(o.adm?' (관리자 계정으로)':''))}">${esc(o.name)}</span>`).join('');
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
