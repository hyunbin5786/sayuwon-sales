// ===== 공통 업무 알림 관리 (2026-11-24 · 첫 화면 「공통 업무」 제목 옆 「관리」 버튼) =====
// 공통 업무(담당이 없는 모두의 일)에 무엇을 알릴지 한곳에서: 이미 있던 알림(기본 8개 · 2026-11-27 분실물 신고 · 2026-11-28 예약 현황 직접 추가 · 2026-11-30 협업 여행사 점검 더함)도 이름 · 내용 · 설정을 고치고 끄거나 지울 수 있고, 새 공통 업무를 더함
// 저장: 공유 기록(calls) 한 줄 id commondb · 통화 구분 「공통업무설정」 · 수정 기록 칸 {rules:[…], done:{규칙 id:{날짜:{at, by}}}, log:[{at, by, what}]}
//  rules[].owner = 그 알림의 담당 (2026-11-30 · 있으면 그 사람의 개인 업무로 저절로 — 아래 cmAuto) · noauto = 배정을 되돌려 다시 저절로 하지 않을 것
//  기본 알림(sys)은 바꾼 값만 rules 에 (id 가 같으면 덮어씀) · removed:true = 지움(아래 「지운 기본 알림」에서 되살리기) · on:false = 잠시 끔
//  새 공통 업무 {id, title, text, href, repeat:'none'|'daily'|'weekly'|'monthly'|'months'|'yearly', start, dows, dom, n, stop, on}
//  재고조사 다음 날짜 · 주기는 재고관리 설정 줄(stockcfg), 여행사 집계 주기는 agencydb 에 바로 저장 (그 화면들과 같은 값)
// portal.js 가 씀: cmOn(id) · cmRule(id) · cmRecs(today) · cmMgrBtn · 완료 버튼(data-cmdone)
const CM_ID='commondb', CM_TYPE='공통업무설정';
// 기본 알림 목록은 js/common.js 의 자동 알림 목록 SY_AUTO 한 곳에 (2026-12-04 · 헌법 열여섯 — 이름 · 할 일 · 설명을 거기서 고치면 이 관리 창 · 머리줄 「알림」 모아보기가 함께 바뀜)
const CM_SYS = SY_AUTO.cmSys();
const CM_GONE = ['work'];   // 없앤 기본 알림의 id (2026-12-11 다음 달 근무표 만들기 — 「근태」 구분을 없애며)
const CM_REPEAT = [['none','한 번'],['daily','매일'],['weekly','매주'],['monthly','매달'],['months','몇 달마다'],['yearly','매년']];
const cmHist = () => (typeof histOf==='function' && histOf(CM_ID)) || {};
// 기본 알림의 옛 이름(이모지가 붙은 것 · 예전 저장 때 함께 저장됨)은 지금 기본 이름으로 읽음 — 2026-12-28 운영팀 「📋 정기 재고조사 → 정기 재고조사」 · 저장 자료는 그대로 · 다음 「저장」 때 새 이름으로
const cmOldTitle = (s, v) => (v.title && String(v.title).replace(/^📋\s*/u,'').trim()===s.title && v.title!==s.title) ? (({title, ...rest})=>rest)(v) : v;
function cmData(){ const h=cmHist(), saved=Array.isArray(h.rules)?h.rules:[];
  const rules = [...CM_SYS.map(s=>({...s, on:true, ...cmOldTitle(s, saved.find(x=>x.id===s.id)||{}), sys:1})), ...saved.filter(x=>!CM_SYS.some(s=>s.id===x.id) && !CM_GONE.includes(x.id)).map(x=>({...x, sys:0}))];   // CM_GONE = 없앤 기본 알림 — 저장돼 있던 설정이 「직접 더한 공통 업무」로 보이지 않게
  return {rules, done:h.done||{}}; }
const cmRule = id => cmData().rules.find(r=>r.id===id) || {};
const cmOn = id => { const r=cmRule(id); return r.on!==false && !r.removed; };
const cmGone = (id, key) => !!((cmData().done[id]||{})[key]);   // 없앤(끝낸) 표시가 있는지 (2026-11-28 · 첫 화면 공통 업무의 체크 칸)
const cmMonths = () => String(cmRule('promo').months||'2, 1').split(/[^\d]+/).map(Number).filter(n=>n>0 && n<=24).sort((a,b)=>b-a);
// 새 공통 업무가 그 날짜에 할 날인지 (한 번 · 매일 · 매주 · 매달은 opsOccurs 와 같음 + 몇 달마다 · 매년)
function cmOccurs(r, day){
  if(r.stop && day>r.stop) return false;
  if(r.repeat==='months'){ if(!r.start || day<r.start) return false; for(let k=0;k<600;k++){ const x=opsAddMonths(r.start, k*(Math.max(1,+r.n||1))); if(x===day) return true; if(x>day) return false; } return false; }
  if(r.repeat==='yearly'){ if(!r.start || day<r.start) return false; const [y,m,d]=r.start.split('-').map(Number), last=new Date(+day.slice(0,4), m, 0).getDate(); return day.slice(5)===`${String(m).padStart(2,'0')}-${String(Math.min(d,last)).padStart(2,'0')}`; }
  return opsOccurs({...r, due:r.start}, day);
}
const cmRepeatLabel = r => r.repeat==='months' ? `${Math.max(1,+r.n||1)}달마다 (${opsDateLabel(r.start)}부터)` : r.repeat==='yearly' ? `매년 ${r.start ? +r.start.slice(5,7)+'/'+(+r.start.slice(8)) : ''}` : r.repeat==='none' || !r.repeat ? (r.start ? opsDateLabel(r.start)+' 한 번' : '날짜 없음') : opsRepeatLabel(r);
// 대시보드에 넣을 것: 아직 없애지 않은 날 — 한 번짜리는 그날부터(지나도 계속) · 반복은 할 날이 되면 (최근 60일 안의 안 한 날을 한 줄로 · 생성일 = 가장 오래된 안 한 날 · 체크하면 밀린 날이 함께 없어짐)
//  2026-11-28 바꿈: 예전에는 최근 7일 ~ 45일 뒤의 날을 모두 내고 위 마감 기간 버튼으로 걸렀음 → 이제 마감 없이 「생성된 날부터 없앨 때까지」
function cmRecs(today){ const {rules, done}=cmData(), out=[];
  rules.filter(r=>!r.sys && r.on!==false && !r.removed && r.title).forEach(r=>{ const dn=done[r.id]||{}, days=[];
    if(!r.repeat || r.repeat==='none'){ if(r.start && r.start<=today && !dn[r.start]) days.push(r.start); }
    else for(let i=-60;i<=0;i++){ const x=new Date(today+'T00:00'); x.setDate(x.getDate()+i); const day=opsYmd(x); if(cmOccurs(r, day) && !dn[day]) days.push(day); }
    if(days.length) out.push({kind:'공통', owner:'', name:r.title, q:[r.title, r.text].join(' '), href:r.href||'', cm:r.id, cmKeys:days, made:days[0], more:days.length-1, tasks:[{title:r.text||cmRepeatLabel(r), due:days[0]}]}); });
  return out; }
// 공유 기록 한 줄 고치기 (최신을 받아 그 위에)
async function cmPut(id, type, fn, what){
  const j=await SY.list(); lastItems=SY.live.apply(j.items||[]);
  const it=lastItems.find(x=>x.id===id && !x.deleted); let h={}; try{ h=JSON.parse((it&&it.history)||'{}')||{}; }catch(_){}
  const now=new Date().toISOString(), me=(SY.user()||{}).name||'', next=fn(h); if(!next) return;
  if(id===CM_ID) next.log=[...(h.log||[]), {at:now, by:me, what}].slice(-200);
  const item={...(it||{}), id, callType:(it&&it.callType)||type, saved:(it&&it.saved)||now, takenBy:(it&&it.takenBy)||me, owner:'', summary:(id===CM_ID?`공통 업무 알림 · ${what}`:(it&&it.summary)||what).slice(0,120), history:JSON.stringify(next)};
  delete item.date; delete item.org;
  await SY.call({action:'put', item}); SY.live.post({t:'put', item});
  const i=lastItems.findIndex(x=>x.id===id); if(i>=0) lastItems[i]=item; else lastItems.push(item);
}
const cmRefresh = () => { if(typeof dashData!=='undefined' && dashData){ dashData={...dashData, recs:dashRecs(lastItems)}; renderDash(); } };
// 대시보드의 「완료」 (새 공통 업무만 · 그날 것)
document.addEventListener('click', async e=>{ const b=e.target.closest && e.target.closest('[data-cmdone]'); if(!b) return; e.preventDefault(); e.stopPropagation();
  const id=b.dataset.cmdone, day=b.dataset.day, me=(SY.user()||{}).name||''; b.disabled=true;
  try{ await cmPut(CM_ID, CM_TYPE, h=>{ h.done=h.done||{}; h.done[id]={...(h.done[id]||{}), [day]:{at:new Date().toISOString(), by:me}}; return h; }, `완료 ${cmRule(id).title||id} ${day}`); cmRefresh(); }
  catch(err){ b.disabled=false; alert('저장하지 못했습니다: '+(err.code||err.message)); } });

// ---------- 체크 칸 → 「없앨까요?」 창 (2026-11-28 · 운영팀 요청) ----------
// 첫 화면 공통 업무 줄 앞의 체크 칸(data-cmx · js/portal.js cmLi)을 누르면 창으로 묻고, 「없애기」면 없앰 표시를 남김 — 줄을 지우지 않음: done[알림 id][열쇠] = {at, by, what(이름), made(생성일)}
// 공통 업무는 모두가 같이 보므로 한 사람이 없애면 모두에게서 빠짐. 되살리기 = 「관리」 창 아래 「없앤 공통 업무」 (표시를 빼고 수정 기록 log 에 「되살림」)
let cmxPick=null;
function cmxClose(){ const M=document.getElementById('cmxModal'); if(M){ M.hidden=true; M.innerHTML=''; } cmxPick=null; document.querySelectorAll('[data-cmx]:checked').forEach(x=>{ x.checked=false; }); }
// 분실물 신고의 체크 (2026-12-22 운영팀 「체크를 하면 미반환 종료 혹은 반환 완료 중 하나를 고르도록」): 「완료할까요?」 대신 두 단추 — 고르면 그 분실물 기록의 상태를 바꿔 저장(완료 표시는 남기지 않음 · 찾는 중으로 되돌리면 다시 나옴)
const CMX_LOST = ['미반환 종료', '반환 완료'];
async function cmLostEnd(id, to){
  const j=await SY.list(); lastItems=SY.live.apply(j.items||[]);
  const it=lastItems.find(x=>x.id===id && !x.deleted); if(!it) throw Object.assign(new Error('gone'), {code:'이미 지워진 신고입니다'});
  const h=opsParse(it)||{}, d={...(h.d||{})}; if(opsLostDone(d)) return;   // 그사이 다른 사람이 끝냈으면 그대로
  const now=new Date().toISOString(), me=(SY.user()||{}).name||'';
  d.status=to; if(to==='반환 완료' && !d.returnDate) d.returnDate=opsToday();   // 분실물 찾기의 상태 바꾸기와 같음 (반환일 = 오늘)
  const log=[...(h.log||[]), {at:now, by:me, what:`상태 찾는 중 → ${to} (첫 화면 고객 요청 사안)`}].slice(-60);
  const item={...it, summary:`${d.kind||'분실 신고'} ${d.item||''} · ${to}`.slice(0,120), history:JSON.stringify({...h, d, log})};
  await SY.call({action:'put', item}); SY.live.post({t:'put', item});
  const i=lastItems.findIndex(x=>x.id===id); if(i>=0) lastItems[i]=item; }
// 예약 취소 요청의 체크 (2026-12-29 운영팀 「분실물처럼 처리 완료 전까지 남게」): 「완료할까요?」 표시 대신 그 요청을 「처리 완료」로 바꿈 — 예약 취소 요청 화면의 「처리 완료」와 같은 값(done:{at, by, proxy?})
//  담당자가 아닌 사람이 하면 「담당자 대신 처리」가 체크돼 있고 사유를 꼭 적음 (예약 취소 요청 화면 openDone 과 같음) · 처리 전으로 되돌리면 다시 나옴 · 요청 목록(cxreq0 · 1 … 가장 최근 저장분)에서 그 요청이 든 조각만 다시 저장 (cmCxOwner 와 같은 길)
const cmCxRow = keys => { const K=(keys||[]).map(String); return (typeof opsCxRows==='function' ? opsCxRows(lastItems||[]) : []).find(r=>K.includes(String(r.id))) || null; };
const cmCxOwn = keys => { const r=cmCxRow(keys); return typeof SY_REQ!=='undefined' ? SY_REQ.owners(lastItems||[], 'cancel', keys, (r && r.owner)||'') : SY.names((r && r.owner)||''); };
async function cmCxDone(keys, proxy){ const K=(keys||[]).map(String); if(!K.length) return;
  const j=await SY.list(); lastItems=SY.live.apply(j.items||[]);
  const ps=lastItems.filter(x=>!x.deleted && x.callType==='취소요청' && /^cxreq\d+$/.test(x.id||'')).map(x=>{ let h=null; try{ h=JSON.parse(x.history||'null'); }catch(_){} return h && Array.isArray(h.rows) ? {x, h} : null; }).filter(Boolean);
  if(!ps.length) throw Object.assign(new Error('gone'), {code:'그 취소 요청을 찾지 못했습니다'});
  const at=ps.map(p=>String(p.h.at||'')).sort().pop(), now=new Date().toISOString(), me=(SY.user()||{}).name||''; let hit=0;
  for(const p of ps.filter(p=>String(p.h.at||'')===at)){ let n=0; p.h.rows.forEach(r=>{ if(!K.includes(String(r.id))) return; hit++; if(r.done || r.del) return; r.done={at:now, by:me, ...(proxy ? {proxy} : {})}; n++; }); if(!n) continue;   // 그사이 다른 사람이 끝냈으면 그대로
    const item={...p.x, history:JSON.stringify(p.h)}; await SY.call({action:'put', item}); SY.live.post({t:'put', item}); lastItems=lastItems.map(x=>x.id===item.id ? item : x); }
  if(!hit) throw Object.assign(new Error('gone'), {code:'그 취소 요청을 찾지 못했습니다'}); }
function cmxAsk(inp){ let keys=[]; try{ keys=JSON.parse(inp.dataset.keys||'[]'); }catch(_){}
  cmxPick={id:inp.dataset.cmx, keys, name:inp.dataset.name||'', made:inp.dataset.made||'', req:!!inp.dataset.req};   // req = 첫 화면 「고객 요청 사안」의 체크 = 완료 (2026-12-18 · 맡은 사람의 할일도 함께 끝냄)
  let M=document.getElementById('cmxModal'); if(!M){ M=document.createElement('div'); M.id='cmxModal'; M.className='cm-modal'; document.body.appendChild(M); }
  if(cmxPick.req && cmxPick.id==='lost'){   // 분실물 신고: 어떻게 끝났는지 고름 (단추 둘 = 아래 줄)
    M.innerHTML = `<div class="cm-panel cmx-panel" role="dialog" aria-modal="true" aria-labelledby="cmxT" tabindex="-1"><h2 id="cmxT">분실물 신고를 끝낼까요?</h2><button type="button" class="win-x" data-cmxno title="닫기 (Esc)" aria-label="닫기">×</button>`
      + `<p class="cmx-what"><b>${cmEsc(cmxPick.name)}</b><span>접수일 ${cmEsc(SY.dateDisp(cmxPick.made))}</span></p>`
      + `<p class="err" id="cmxErr"></p><div class="cm-btns">${CMX_LOST.map(s=>`<button type="button" class="btn-sm primary" data-cmxlost="${cmEsc(s)}">${cmEsc(s)}</button>`).join('')}</div></div>`;
    M.hidden=false; M.querySelector('.cmx-panel').focus(); return; }
  if(cmxPick.req && cmxPick.id==='cancel'){   // 예약 취소 요청: 처리 완료로 바꿈 (담당자가 아니면 대신 처리 사유)
    const own=cmCxOwn(cmxPick.keys), me=(SY.user()||{}).name||'', px=!!own.length && !own.includes(me);
    M.innerHTML = `<div class="cm-panel cmx-panel" role="dialog" aria-modal="true" aria-labelledby="cmxT" tabindex="-1"><h2 id="cmxT">처리 완료로 바꿀까요?</h2><button type="button" class="win-x" data-cmxno title="닫기 (Esc)" aria-label="닫기">×</button>`
      + `<p class="cmx-what"><b>${cmEsc(cmxPick.name)}</b><span>생성일 ${cmEsc(SY.dateDisp(cmxPick.made))}</span></p>`
      + `<label class="cmx-px"><input type="checkbox" id="cmxPx"${px ? ' checked' : ''}> ${cmEsc(own.length ? `담당자(${own.join(', ')}) 대신 처리` : '담당자 대신 처리')}</label>`
      + `<label class="cmx-why" id="cmxWhyBox"${px ? '' : ' hidden'}><span>대신 처리한 사유 *</span><textarea id="cmxWhy" rows="3" data-ime="ko"></textarea></label>`
      + `<p class="err" id="cmxErr"></p><div class="cm-btns win-top"><button type="button" class="btn-sm primary" id="cmxCxOk">처리 완료</button></div></div>`;
    cmxPick.own=own; M.hidden=false; M.querySelector('.cmx-panel').focus(); return; }
  M.innerHTML = `<div class="cm-panel cmx-panel" role="dialog" aria-modal="true" aria-labelledby="cmxT" tabindex="-1"><h2 id="cmxT">${cmxPick.req ? '이 요청을 완료할까요?' : '이 공통 업무를 없앨까요?'}</h2><button type="button" class="win-x" data-cmxno title="닫기 (Esc)" aria-label="닫기">×</button>`
    + `<p class="cmx-what"><b>${cmEsc(cmxPick.name)}</b><span>생성일 ${cmEsc(SY.dateDisp(cmxPick.made))}</span></p>`
    + `${cmxPick.req ? '' : '<p class="hint">공통 업무는 모두가 함께 보는 것이라, 없애면 <b>모든 사람의 화면에서 사라집니다.</b></p>'}`
    + `<p class="err" id="cmxErr"></p><div class="cm-btns win-top"><button type="button" class="btn-sm" id="cmxOk">${cmxPick.req ? '완료' : '없애기'}</button></div></div>`;
  M.hidden=false; M.querySelector('.cmx-panel').focus(); }   // × 가 아니라 창 상자에 초점
document.addEventListener('change', e=>{ const t=e.target; if(t.matches && t.matches('[data-cmx]')){ if(t.checked) cmxAsk(t); } });
document.addEventListener('change', e=>{ const t=e.target; if(t && t.id==='cmxPx'){ const b=document.getElementById('cmxWhyBox'); if(b){ b.hidden=!t.checked; if(t.checked) document.getElementById('cmxWhy').focus(); } const er=document.getElementById('cmxErr'); if(er) er.textContent=''; } });
document.addEventListener('keydown', e=>{ const M=document.getElementById('cmxModal'); if(e.key==='Escape' && M && !M.hidden){ e.preventDefault(); cmxClose(); } });
document.addEventListener('click', async e=>{ const M=document.getElementById('cmxModal'); if(!M || M.hidden || !M.contains(e.target)) return;
  if(e.target===M || e.target.closest('[data-cmxno]')){ cmxClose(); return; }
  const lb=e.target.closest('[data-cmxlost]'); if(lb && cmxPick){ const P=cmxPick, to=lb.dataset.cmxlost, bs=[...M.querySelectorAll('[data-cmxlost]')];   // 분실물 신고 → 그 상태로
    bs.forEach(b=>{ b.disabled=true; }); lb.textContent='바꾸는 중…';
    try{ await cmLostEnd(P.keys[0], to); cmxClose(); cmRefresh(); }
    catch(err){ bs.forEach(b=>{ b.disabled=false; b.textContent=b.dataset.cmxlost; }); M.querySelector('#cmxErr').textContent=err.code==='bad_key' ? SY.authFail() : '바꾸지 못했습니다: '+(err.code||err.message); }
    return; }
  const cb=e.target.closest('#cmxCxOk'); if(cb && cmxPick){ const P=cmxPick, px=M.querySelector('#cmxPx').checked, why=M.querySelector('#cmxWhy').value.trim(), er=M.querySelector('#cmxErr');   // 예약 취소 요청 → 처리 완료
    if(px && !why){ er.textContent='대신 처리한 사유를 적어 주세요.'; M.querySelector('#cmxWhy').focus(); return; }
    cb.disabled=true; cb.textContent='바꾸는 중…';
    try{ await cmCxDone(P.keys, px ? {for:(P.own||[]).join(', '), why} : null); cmxClose(); cmToast('처리 완료로 표시했습니다.'); cmRefresh(); }
    catch(err){ cb.disabled=false; cb.textContent='처리 완료'; er.textContent=err.code==='bad_key' ? SY.authFail() : '바꾸지 못했습니다: '+(err.code||err.message); }
    return; }
  const ok=e.target.closest('#cmxOk'); if(!ok || !cmxPick) return; const P=cmxPick, me=(SY.user()||{}).name||'', at=new Date().toISOString(); ok.disabled=true; ok.textContent=cmxPick.req ? '완료하는 중…' : '없애는 중…';
  try{ await cmPut(CM_ID, CM_TYPE, h=>{ h.done={...(h.done||{})}; h.done[P.id]={...(h.done[P.id]||{})}; P.keys.forEach(k=>{ h.done[P.id][k]={at, by:me, what:P.name, made:P.made, ...(P.req ? {req:1} : {})}; }); return h; }, `${P.req ? '완료' : '없앰'} ${P.name}`.slice(0,80));
    if(P.req && typeof SY_REQ!=='undefined' && typeof pwEtcDone==='function'){ const t=SY_REQ.task(lastItems, P.id, P.keys); if(t && !(t.d.done||{})[t.d.due||opsToday()]) await pwEtcDone(t.it.id, t.d.due||opsToday()).catch(()=>{}); }   // 맡은 사람의 할일도 완료로
    cmxClose(); cmRefresh(); }
  catch(err){ ok.disabled=false; ok.textContent=P.req ? '완료' : '없애기'; M.querySelector('#cmxErr').textContent=err.code==='bad_key' ? SY.authFail() : '없애지 못했습니다: '+(err.code||err.message); } });
// 없앤 것 목록 (관리 창 · 최근 것부터 30개): 같은 때 함께 없앤 날(반복 업무의 밀린 날)은 한 줄로 · assigned = 담당자에게 배정한 것만(표시에 to 가 있음 · 2026-11-30)
function cmGoneList(assigned){ const done=cmData().done||{}, by=new Map();
  Object.entries(done).forEach(([id, o])=>Object.entries(o||{}).forEach(([k, v])=>{ if(!v || !v.what || !!v.to!==!!assigned) return; const g=id+'|'+v.at+'|'+(v.task||''); if(!by.has(g)) by.set(g, {id, at:v.at, by:v.by||'', what:v.what, made:v.made||'', to:v.to||'', task:v.task||'', auto:!!v.auto, keys:[]}); by.get(g).keys.push(k); }));
  return [...by.values()].sort((a,b)=>String(b.at).localeCompare(String(a.at))).slice(0,30); }

// ---------- 담당자 배정 → 개인 업무로 (2026-11-30 · 운영팀 요청) ----------
// 첫 화면 공통 업무 줄의 담당자 고르기(data-cmwho · js/portal.js cmWho)에서 멤버를 고르면 마감을 정하는 창 → 「배정」:
//  ① 그 사람의 개인 업무 줄을 새로 만듦 (통화 구분 「개인업무」 · 나의 할일의 업무와 같은 모양 · d.cm = {id, keys, made, href, by, at} 로 원래 공통 업무를 가리킴)
//  ② 공통 업무에는 없앰과 같은 자리에 배정 표시: done[알림 id][열쇠] = {at, by, what, made, to(담당), task(개인 업무 줄 id)} → 모든 사람의 공통 업무에서 빠짐 (줄을 지우지 않음 · 예전 화면도 이 표시로 가림)
// 되돌리기 = 「관리」 창 제목 줄의 「배정한 업무」 단추(목록 창) 또는 배정 직후 알림의 「되돌리기」: 표시를 빼고(공통 업무로 돌아옴) 만들어 둔 개인 업무는 삭제 표시.
// 원래 일이 끝나면(분실물 처리완료 등) 배정된 개인 업무도 함께 안 보임 — js/opslib.js opsCmEnded
let cmwPick=null;
function cmwClose(){ const M=document.getElementById('cmwModal'); if(M){ M.hidden=true; M.innerHTML=''; } cmwPick=null; }
// 2026-11-30 여러 명: 체크 목록(SY.whoBtn)에서 고른 사람들 → 개인 업무 하나 · 담당 d.owners (누구든 끝내면 끝남)
function cmwAsk(ds, list){ let keys=[]; try{ keys=JSON.parse(ds.keys||'[]'); }catch(_){}
  cmwPick={id:ds.cmwho, keys, name:ds.name||'', made:ds.made||'', text:ds.text||'', href:ds.href||'', to:SY.names(list)}; if(!cmwPick.to.length){ cmwPick=null; return; }
  let M=document.getElementById('cmwModal'); if(!M){ M=document.createElement('div'); M.id='cmwModal'; M.className='cm-modal'; document.body.appendChild(M); }
  M.innerHTML = `<div class="cm-panel cmx-panel cmw-panel" role="dialog" aria-modal="true" aria-labelledby="cmwT" tabindex="-1"><h2 id="cmwT">담당자 배정</h2><button type="button" class="win-x" data-cmwno title="닫기 (Esc)" aria-label="닫기">×</button>`
    + `<p class="cmx-what"><b>${cmEsc(cmwPick.name)}</b><span>생성일 ${cmEsc(SY.dateDisp(cmwPick.made))}</span></p>`
    + `<div class="cal-f"><span class="cal-fl">담당</span><b>${cmEsc(cmwPick.to.join(', '))}</b></div>`
    + `<div class="cal-f"><span class="cal-fl">마감</span><span class="cal-per">${cmDate('id="cmwDue"', opsToday())}</span></div>`
    + `<p class="err" id="cmwErr"></p><div class="cm-btns win-top"><button type="button" class="btn-sm primary" id="cmwOk">배정</button></div></div>`;
  M.hidden=false; M.querySelectorAll('.dpick').forEach(p=>cmDateBox(p)); M.querySelector('.cmw-panel').focus(); }
document.addEventListener('sy-who', e=>{ const ds=e.detail.ds; if(ds.cmwho!=null) cmwAsk(ds, e.detail.list); });
document.addEventListener('keydown', e=>{ const M=document.getElementById('cmwModal'); if(e.key==='Escape' && M && !M.hidden && !(e.target.classList && e.target.classList.contains('dtxt') && e.target.dataset.editing)){ e.preventDefault(); cmwClose(); } });
document.addEventListener('click', async e=>{ const M=document.getElementById('cmwModal'); if(!M || M.hidden || !M.contains(e.target)) return;
  if(e.target===M || e.target.closest('[data-cmwno]')){ cmwClose(); return; }
  const ok=e.target.closest('#cmwOk'); if(!ok || !cmwPick) return; const P=cmwPick, me=(SY.user()||{}).name||'', at=new Date().toISOString(), due=M.querySelector('#cmwDue').value, err=M.querySelector('#cmwErr');
  err.textContent=''; if(!/^\d{4}-\d{2}-\d{2}$/.test(due)){ err.textContent='마감 날짜를 넣어 주세요.'; return; }
  ok.disabled=true; ok.textContent='배정하는 중…';
  try{ const task=opsId(), to=P.to.join(', '), d=SY.setOwners({title:P.name, repeat:'none', due, memo:P.text, subs:[], list:SY_AUTO.listOf(SY_AUTO.get(P.id) ? P.id : 'cmtask'), cm:{id:P.id, keys:P.keys, made:P.made, href:P.href, by:me, at}}, P.to);
    const item={id:task, callType:OPS_TYPES.task, saved:at, takenBy:me, owner:P.to[0], summary:`${P.name} · 반복 없음`.slice(0,120), history:JSON.stringify({kind:'task', d, log:[{at, by:me, what:`공통 업무에서 배정 (${me} → ${to})`}]})};
    await SY.call({action:'put', item}); SY.live.post({t:'put', item});
    await cmPut(CM_ID, CM_TYPE, h=>{ h.done={...(h.done||{})}; h.done[P.id]={...(h.done[P.id]||{})}; P.keys.forEach(k=>{ h.done[P.id][k]={at, by:me, what:P.name, made:P.made, to, task}; }); return h; }, `배정 ${P.name} → ${to}`.slice(0,80));
    if(!lastItems.some(x=>x.id===task)) lastItems.push(item);
    cmwClose(); cmRefresh(); if(P.id==='agyear') await cmAgOwner(P.keys, to, '').catch(()=>{}); if(P.id==='cancel') await cmCxOwner(P.keys, to).catch(()=>{});   // 협업 여행사 점검을 배정하면 그 사람이 그 여행사의 담당자 (2026-12-01)
    cmToast(`${to} 님에게 배정했습니다`, ()=>cmUnassign({id:P.id, keys:P.keys, what:P.name, task, to})); }
  catch(er){ ok.disabled=false; ok.textContent='배정'; err.textContent=er.code==='bad_key' ? SY.authFail() : '배정하지 못했습니다: '+(er.code||er.message); } });
// 배정받은 사람이 그 업무를 이미 끝냈는지 (끝낸 것은 되돌리지 않음)
function cmTaskDone(id){ const it=(lastItems||[]).find(x=>x.id===id && !x.deleted), j=it && opsParse(it), d=j && j.d; return !!(d && (d.done||{})[d.due||d.start||'']); }
//  되돌린 것은 noauto[알림 id|열쇠] 에 적어 둠 → 담당(아래 cmAuto)이 정해져 있어도 다시 저절로 배정하지 않고 공통 업무에 남음
// 협업 여행사 점검(열쇠 「연도|여행사 id」)의 담당 → 그 여행사 줄의 담당자 (2026-12-01 · agencydb rows[].owner · agency.html 담당자 칸과 같은 값)
//  from = 지금 값이 이것일 때만 바꿈 (배정: 비어 있을 때 · 되돌리기: 배정한 그 사람일 때만 비움 — 그사이 화면에서 바꾼 담당은 두고)
async function cmAgOwner(keys, to, from){ const ids=(keys||[]).map(k=>String(k).split("|")[1]).filter(Boolean); if(!ids.length) return;
  await cmPut("agencydb", "협업여행사", h=>{ if(!Array.isArray(h.rows)) return null; let n=0; h.rows.forEach(r=>{ if(ids.includes(r.id) && String(r.owner||"").trim()===from){ r.owner=to; n++; } }); if(!n) return null;
    h.log=[...(h.log||[]), {at:new Date().toISOString(), by:(SY.user()||{}).name||"", what:`담당자 ${to||"없음"} (공통 업무 ${to?"배정":"배정 되돌림"})`}].slice(-200); return h; }, "협업 여행사 담당자"); }
// 예약 취소 요청의 담당 → 그 요청 줄의 담당자 칸 (2026-12-18 운영팀 「여기서 담당을 바꾸면 취소요청 칸에서도 바뀌도록」 · cancel.html 담당 열과 같은 값 r.owner 「A, B」)
//  첫 화면(고객 요청 사안 · 공통 업무)에서 배정 · 담당 바꿈 · 배정 되돌림 때 · 요청 목록(cxreq0 · 1 … 가장 최근 저장분)에서 그 요청이 든 조각만 다시 저장
async function cmCxOwner(keys, to){ const K=(keys||[]).map(String); if(!K.length) return;
  const j=await SY.list(); lastItems=SY.live.apply(j.items||[]);
  const ps=lastItems.filter(x=>!x.deleted && x.callType==='취소요청' && /^cxreq\d+$/.test(x.id||'')).map(x=>{ let h=null; try{ h=JSON.parse(x.history||'null'); }catch(_){} return h && Array.isArray(h.rows) ? {x, h} : null; }).filter(Boolean);
  if(!ps.length) return; const at=ps.map(p=>String(p.h.at||'')).sort().pop();
  for(const p of ps.filter(p=>String(p.h.at||'')===at)){ let n=0; p.h.rows.forEach(r=>{ if(K.includes(String(r.id)) && SY.names(r.owner).join(', ')!==to){ r.owner=to; n++; } }); if(!n) continue;
    const item={...p.x, history:JSON.stringify(p.h)}; await SY.call({action:'put', item}); SY.live.post({t:'put', item}); lastItems=lastItems.map(x=>x.id===item.id ? item : x); } }
async function cmUnassign(g){
  if(g.id==="agyear" && g.to && !g.auto) await cmAgOwner(g.keys, "", g.to).catch(()=>{});
  if(g.id==='cancel') await cmCxOwner(g.keys, '').catch(()=>{});   // 취소 요청 화면의 담당자도 비움 (2026-12-18)
  await cmPut(CM_ID, CM_TYPE, h=>{ h.done={...(h.done||{})}; const o={...(h.done[g.id]||{})}; g.keys.forEach(k=>{ delete o[k]; }); h.done[g.id]=o; h.noauto={...(h.noauto||{})}; g.keys.forEach(k=>{ h.noauto[g.id+'|'+k]=new Date().toISOString(); }); return h; }, `배정 되돌림 ${g.what}`.slice(0,80));
  if(g.task && (lastItems||[]).some(x=>x.id===g.task && !x.deleted)){ await SY.call({action:'del', id:g.task}); SY.live.post({t:'del', id:g.task}); lastItems=lastItems.filter(x=>x.id!==g.task); }
  cmRefresh(); }
// 화면 아래 잠깐 뜨는 알림 (되돌리기 단추 하나)
function cmToast(msg, undo){ let T=document.getElementById('cmToast'); if(!T){ T=document.createElement('div'); T.id='cmToast'; T.className='cm-toast'; T.setAttribute('role','status'); document.body.appendChild(T); }
  T.innerHTML=`<span>${cmEsc(msg)}</span>${undo ? '<button type="button" class="btn-sm">되돌리기</button>' : ''}`; T.hidden=false; clearTimeout(cmToast.t); cmToast.t=setTimeout(()=>{ T.hidden=true; }, undo ? 8000 : 3000);
  const b=T.querySelector('button'); if(b) b.onclick=async()=>{ b.disabled=true; clearTimeout(cmToast.t); try{ await undo(); cmToast('되돌렸습니다'); }catch(er){ cmToast('되돌리지 못했습니다: '+(er.code||er.message)); } }; }

// ---------- 알림마다 담당 → 저절로 그 사람의 개인 업무로 (2026-11-30 · 운영팀 요청) ----------
// 「관리」 창에서 알림마다 담당(rules[].owner)을 정해 두면, 그 알림으로 생긴 공통 업무는 공통 업무에 남지 않고 그 사람의 개인 업무가 됨 (위 「배정」과 같은 줄 · d.cm.auto = 1).
//  기업 프로모션은 그 줄의 담당자(promodb rows[].owner · promo.html)가 먼저, 없으면 알림의 담당. 담당이 없거나 멤버에서 빠진 사람이면 지금처럼 공통 업무.
//  고객 견적 요청(견적서 담당 지정이 따로) · 담당 없는 예약 과업(그 예약에서 정함) · 예약 취소 요청(취소 요청 화면의 담당자)은 대상 아님.
//  첫 화면을 연 사람의 화면이 만든다 — 개인 업무 줄 id 는 알림 id · 열쇠로 정해서(cmAutoId) 두 사람이 같이 열어도 한 줄. 「배정 되돌리기」 한 것은 다시 하지 않음 (noauto)
const CM_NO_OWNER = ['quote','noowner','cancel','gapply'];   // gapply = 고객 단체예약 신청 (담당은 그 단체 예약의 영업 담당 · 2026-12-18)
const cmHash = s => { let h=5381; for(const c of String(s)) h=((h*33) ^ c.codePointAt(0))>>>0; return h.toString(36); };
const cmAutoId = r => 'cma'+cmHash(r.cm+'|'+(r.cmKeys||[]).join(','));
//  2026-11-30 여러 명: 담당은 쉼표 글(「A, B」) → 멤버인 사람들만 · 개인 업무 하나에 모두(d.owners)
const CM_DAILY = ['dstatus','dnaver','dprep'];   // 아침 하루 작업 (2026-12-04 · js/dailyguard.js): 담당 = 그날 나의 할일 「운영」에 업무가 들어가는 사람(그 업무는 js/dailyguard.js 가 만듦 — 여기 cmAuto 로는 만들지 않음) · 2026-12-10 부터 담당이 있으면 공통 업무에 안 뜸(js/portal.js commonExtra)
function cmAutoTo(r, names){ if(!r.cm || CM_NO_OWNER.includes(r.cm) || CM_DAILY.includes(r.cm)) return [];
  const na=cmHist().noauto||{}; if((r.cmKeys||[]).some(k=>na[r.cm+'|'+k])) return [];
  //  toOnly = 그 줄이 담당을 정했음(비었어도 알림 담당으로 넘어가지 않음 · 근무표 팀 담당 2026-12-04)
  for(const t of r.toOnly ? [r.to] : [r.to, cmRule(r.cm).owner]){ const L=SY.names(t).filter(n=>names.includes(n)); if(L.length) return L; } return []; }
const cmAutoBusy=new Set();
async function cmAuto(list, names){
  const L=(list||[]).map(r=>({r, to:cmAutoTo(r, names||[]), k:cmAutoId(r)})).filter(x=>x.to.length && !cmAutoBusy.has(x.k)); if(!L.length) return;
  L.forEach(x=>cmAutoBusy.add(x.k));
  try{ const j=await SY.list(); lastItems=SY.live.apply(j.items||[]);
    const h=cmHist(), done=h.done||{}, na=h.noauto||{}, me=(SY.user()||{}).name||'', at=new Date().toISOString(), today=opsToday();
    const go=L.filter(x=>!(x.r.cmKeys||[]).every(k=>(done[x.r.cm]||{})[k]) && !(x.r.cmKeys||[]).some(k=>na[x.r.cm+'|'+k]));
    for(const x of go){ const P=x.r, t=(P.tasks&&P.tasks[0]||{}).title, end=P.end ? `만료일 ${SY.dateDisp(P.end)}` : '';
      const d=SY.setOwners({title:P.name, repeat:'none', due:P.made && P.made<=today ? P.made : today, memo:t||end||'', subs:[], list:SY_AUTO.listOf(SY_AUTO.get(P.cm) ? P.cm : 'cmtask'), cm:{id:P.cm, keys:P.cmKeys, made:P.made, href:P.href||'', by:me, at, auto:1}}, x.to);
      const item={id:x.k, callType:OPS_TYPES.task, saved:at, takenBy:me, owner:x.to[0], summary:`${P.name} · 반복 없음`.slice(0,120), history:JSON.stringify({kind:'task', d, log:[{at, by:me, what:`공통 업무 담당(${x.to.join(', ')})에게 저절로 배정`}]})};
      await SY.call({action:'put', item}); SY.live.post({t:'put', item}); const i=lastItems.findIndex(y=>y.id===x.k); if(i>=0) lastItems[i]=item; else lastItems.push(item); }
    if(go.length) await cmPut(CM_ID, CM_TYPE, h2=>{ h2.done={...(h2.done||{})}; go.forEach(x=>{ const P=x.r; h2.done[P.cm]={...(h2.done[P.cm]||{})}; P.cmKeys.forEach(k=>{ h2.done[P.cm][k]={at, by:me, what:P.name, made:P.made, to:x.to.join(', '), task:x.k, auto:1}; }); }); return h2; }, `담당에게 저절로 배정 ${go.length}건`);
    cmRefresh(); }
  catch(_){ setTimeout(()=>L.forEach(x=>cmAutoBusy.delete(x.k)), 60000); }   // 못 했으면 1분 뒤 다시
}

// ---------- 새 사유원 기사: 지난번 과업을 받은 사람에게 이어서 (2026-12-19 운영팀 「새 기사가 나오면 그 사람의 이전 과업에서 마감일을 기억하고 · 새 기사를 그 사람의 과업으로 · 기존 과업은 삭제 · 메모는 유지 · 담당자로 기억하지는 마」) ----------
//  js/portal/02-dash-tasks.js 가 공통 업무 줄에 mv = {id 예전 과업, who 그 사람들(지금 멤버), fin 끝냈는지} 를 붙이면 여기서:
//   그 사람(들)에게 새 과업(이번 기사 n건 · 생성일 = 가장 늦게 찾은 날) — 예전 과업을 끝내지 않았으면 그 마감 · 메모를 그대로 받고 예전 과업은 삭제(삭제 표시 · 수정 기록에 남음)
//   끝낸 과업은 지우지 않고 두며(완료 기록) 새 과업의 마감 = 찾은 날 · 메모 = 알림의 할 일
//  새 과업 id 는 「pressnew|찾은 날」로 정해서(cmp…) 두 사람이 같이 첫 화면을 열어도 한 줄 · 알림의 담당(「관리」)은 바꾸지 않음
const pnBusy=new Set();
async function pnCarry(rows){
  for(const P of (rows||[]).filter(r=>r && r.cm==='pressnew' && r.mv)){ const nid='cmp'+cmHash('pressnew|'+P.made); if(pnBusy.has(nid)) continue; pnBusy.add(nid);
    try{ const j=await SY.list(); lastItems=SY.live.apply(j.items||[]);
      const old=lastItems.find(x=>x.id===P.mv.id && !x.deleted), o=old && opsParse(old); if(!o || !o.d || old.id===nid) continue;
      if(lastItems.some(x=>x.id===nid && !x.deleted)){ if(!P.mv.fin){ await SY.call({action:'del', id:old.id}); SY.live.post({t:'del', id:old.id}); lastItems=lastItems.filter(x=>x.id!==old.id); } cmRefresh(); continue; }   // 다른 사람의 화면이 먼저 만듦
      const od=o.d, fin=!!(od.done||{})[od.due||od.start||''], me=(SY.user()||{}).name||'', at=new Date().toISOString(), today=opsToday(), RP=cmRule('pressnew'), to=P.mv.who;
      const memo=!fin && String(od.memo||'').trim() ? od.memo : ((P.tasks&&P.tasks[0]||{}).title||RP.text||'');
      const due=!fin && /^\d{4}-\d{2}-\d{2}$/.test(od.due||'') ? od.due : (P.made && P.made<=today ? P.made : today);
      const d=SY.setOwners({title:P.name, repeat:'none', due, memo, subs:[], list:SY_AUTO.listOf('pressnew'), cm:{id:'pressnew', keys:P.cmKeys, made:P.made, href:P.href||'', by:me, at, auto:1, from:old.id}}, to);
      const item={id:nid, callType:OPS_TYPES.task, saved:at, takenBy:me, owner:to[0], summary:`${P.name} · 반복 없음`.slice(0,120), history:JSON.stringify({kind:'task', d, log:[{at, by:me, what:`새 기사 — 지난번 과업을 받은 ${to.join(', ')}에게 이어서${fin ? '' : ' (예전 과업의 마감 · 메모 그대로 · 예전 과업 삭제)'}`}]})};
      await SY.call({action:'put', item}); SY.live.post({t:'put', item}); lastItems=[...lastItems.filter(x=>x.id!==nid), item];
      if(!fin){ await SY.call({action:'del', id:old.id}); SY.live.post({t:'del', id:old.id}); lastItems=lastItems.filter(x=>x.id!==old.id); }
      cmRefresh(); }
    catch(_){ setTimeout(()=>pnBusy.delete(nid), 60000); continue; }   // 못 했으면 1분 뒤 다시
    pnBusy.delete(nid); }
}

// ---------- 첫 화면 개인고객 전화 · 개인 업무의 담당자 바꾸기 (2026-11-30 · 팀장이 다른 사람에게 넘김) ----------
// 줄 오른쪽 담당자 고르기(data-dreown · js/portal.js dWho)에서 다른 멤버를 고르면 확인 창 → 「변경」: 그 기록의 owner 를 바꾸고 수정 기록에 남김 (줄을 지우지 않음)
//  개인고객 통화: owner = 새 담당 · 수정 기록 칸의 ownerSet = {to, at, by} (서버는 정해진 칸만 남기므로 수정 기록 안에 · 이 표시가 있으면 개인고객 화면에서 저장해도 담당이 저장한 사람으로 바뀌지 않음 · js/personal.js toItem) · 수정 기록 h 에 「[담당 변경] A → B」
//  개인 업무: d.owner · owner = 새 담당 · log 에 「담당 변경 (A → B)」. 단체고객은 대상 아님 (한 명의 영업 담당이 계속)
//  2026-11-30 여러 명: 체크 목록(SY.whoBtn · 한 명 이상)에서 고름 → 'sy-who' → 확인 창. 개인 업무 = 담당들(d.owners) 통째로 · 개인고객 = 그 줄의 사람을 고른 사람들로
//   (통화 담당 줄에서 한 명만 고르면 예전처럼 통화 담당이 바뀜 · 그 밖에는 그 줄 과업들의 과업 담당(t.who · t.whos)에서 그 줄 사람을 빼고 고른 사람들을 넣음). 「되돌리기」는 바꾸기 전 값으로
//   2026-11-30: 첫 화면 개인 고객 응대는 담당 묶음마다 한 줄(「A 외 1」) → 그 줄의 사람들(P.from) 모두를 빼고 고른 사람들로
let dwPick=null;
function dwClose(){ const M=document.getElementById('dwModal'); if(M){ M.hidden=true; M.innerHTML=''; } dwPick=null; }
function dwAsk(ds, list){ let tids=null, from=[]; try{ tids=ds.tids ? JSON.parse(ds.tids) : null; from=JSON.parse(ds.cur||'[]'); }catch(_){}
  const to=SY.names(list); if(!to.length || JSON.stringify(to)===JSON.stringify(from)) return;
  dwPick={kind:ds.dreown, rid:ds.rid, name:ds.name||'', from, to, tids, recown:!!ds.recown};
  const sub = dwPick.kind==='개인' ? (dwPick.recown && to.length===1 ? '개인 고객 응대' : `개인 고객 응대 · 과업 ${(tids||[]).length}개`) : '개인 업무';
  let M=document.getElementById('dwModal'); if(!M){ M=document.createElement('div'); M.id='dwModal'; M.className='cm-modal'; document.body.appendChild(M); }
  M.innerHTML = `<div class="cm-panel cmx-panel dw-panel" role="dialog" aria-modal="true" aria-labelledby="dwT" tabindex="-1"><h2 id="dwT">담당자 변경</h2><button type="button" class="win-x" data-dwno title="닫기 (Esc)" aria-label="닫기">×</button>`
    + `<p class="cmx-what"><b>${cmEsc(dwPick.name)}</b><span>${sub}</span></p>`
    + `<div class="cal-f"><span class="cal-fl">담당</span><b>${cmEsc(from.join(', ')||'없음')} → ${cmEsc(to.join(', '))}</b></div>`
    + `<p class="err" id="dwErr"></p><div class="cm-btns win-top"><button type="button" class="btn-sm primary" id="dwOk">변경</button></div></div>`;
  M.hidden=false; M.querySelector('.dw-panel').focus(); }
// 최신 기록을 받아 fn(it) 이 돌려준 줄로 저장
async function dwPut(rid, fn){ const j=await SY.list(); lastItems=SY.live.apply(j.items||[]);
  const it=lastItems.find(x=>x.id===rid && !x.deleted); if(!it) throw new Error('그사이 지워진 기록입니다');
  const item=fn(it); await SY.call({action:'put', item}); SY.live.post({t:'put', item});
  const i=lastItems.findIndex(x=>x.id===item.id); if(i>=0) lastItems[i]=item; else lastItems.push(item); cmRefresh(); }
const dwHist = it => { try{ return JSON.parse(it.history||'{}')||{}; }catch(_){ return {}; } };
async function dwSave(P){ const now=new Date().toISOString(), me=(SY.user()||{}).name||'', to=P.to.join(', '), from=P.from.join(', ')||'없음'; let undo=null;
  if(P.kind==='개인' && !(P.recown && P.to.length===1)){   // 그 줄 과업들의 과업 담당
    await dwPut(P.rid, it=>{ const h=dwHist(it), own=String(it.owner||it.takenBy||'').trim(), prev={}; let n=0;
      h.tasks=(Array.isArray(h.tasks)?h.tasks:[]).map(t=>{ if(!t || !(P.tids||[]).includes(t.id)) return t; n++; const L0=SY.whoList(t); prev[t.id]={L:L0, set:!!t.whoSet};
        const nl=SY.names([...(L0.length?L0:[own]).filter(n=>!P.from.includes(n)), ...P.to]), x={...t, whoSet:1}; return SY.setWho(x, nl.length===1 && nl[0]===own ? [] : nl); });
      if(!n) throw new Error('그사이 바뀐 과업입니다');
      h.h=[...(Array.isArray(h.h)?h.h:[]), {t:now, by:me, what:`[과업 담당 변경] ${from} → ${to} (${n}개)`}];
      undo=()=>dwPut(P.rid, it2=>{ const h2=dwHist(it2); h2.tasks=(h2.tasks||[]).map(t=>{ if(!t || !prev[t.id]) return t; const x=SY.setWho({...t}, prev[t.id].L); if(!prev[t.id].set) delete x.whoSet; return x; });
        h2.h=[...(h2.h||[]), {t:new Date().toISOString(), by:me, what:`[과업 담당 변경] 되돌림`}]; return {...it2, history:JSON.stringify(h2)}; });
      return {...it, history:JSON.stringify(h)}; }); }
  else if(P.kind==='개인'){   // 통화 담당 (한 명)
    await dwPut(P.rid, it=>{ const h=dwHist(it), was=String(it.owner||it.takenBy||'').trim(), wasSet=h.ownerSet;
      h.h=[...(Array.isArray(h.h)?h.h:[]), {t:now, by:me, what:`[담당 변경] ${was||'없음'} → ${to}`}]; h.ownerSet={to:P.to[0], at:now, by:me};
      undo=()=>dwPut(P.rid, it2=>{ const h2=dwHist(it2); if(wasSet) h2.ownerSet=wasSet; else delete h2.ownerSet; h2.h=[...(h2.h||[]), {t:new Date().toISOString(), by:me, what:`[담당 변경] ${to} → ${was||'없음'} (되돌림)`}]; return {...it2, owner:was, history:JSON.stringify(h2)}; });
      return {...it, owner:P.to[0], history:JSON.stringify(h)}; }); }
  else {   // 개인 업무 담당들
    await dwPut(P.rid, it=>{ const o=opsParse(it); if(!o) throw new Error('업무를 읽지 못했습니다'); const d=o.d||{}, was=SY.ownersOf(d, it), d2=SY.setOwners({...d}, P.to);
      undo=()=>dwPut(P.rid, it2=>{ const o2=opsParse(it2)||{}, d3=SY.setOwners({...(o2.d||{})}, was); return {...it2, owner:was[0]||'', history:JSON.stringify({...o2, d:d3, log:[...(o2.log||[]), {at:new Date().toISOString(), by:me, what:`담당 변경 되돌림 (${was.join(', ')})`}].slice(-100)})}; });
      return {...it, owner:P.to[0], history:JSON.stringify({...o, d:d2, log:[...(o.log||[]), {at:now, by:me, what:`담당 변경 (${was.join(', ')||'없음'} → ${to})`}].slice(-100)})}; }); }
  return undo; }
document.addEventListener('sy-who', e=>{ const ds=e.detail.ds; if(ds.dreown!=null) dwAsk(ds, e.detail.list); });
document.addEventListener('keydown', e=>{ const M=document.getElementById('dwModal'); if(e.key==='Escape' && M && !M.hidden){ e.preventDefault(); dwClose(); } });
document.addEventListener('click', async e=>{ const M=document.getElementById('dwModal'); if(!M || M.hidden || !M.contains(e.target)) return;
  if(e.target===M || e.target.closest('[data-dwno]')){ dwClose(); return; }
  const ok=e.target.closest('#dwOk'); if(!ok || !dwPick) return; const P={...dwPick}, err=M.querySelector('#dwErr'); err.textContent=''; ok.disabled=true; ok.textContent='바꾸는 중…';
  try{ const undo=await dwSave(P); dwPick=null; M.hidden=true; M.innerHTML='';
    cmToast(`${P.to.join(', ')} 님으로 바꿨습니다`, undo); }
  catch(er){ ok.disabled=false; ok.textContent='변경'; err.textContent=er.code==='bad_key' ? SY.authFail() : '바꾸지 못했습니다: '+(er.code||er.message); } });

// ---------- 관리 창 ----------
const cmMgrBtn = `<button type="button" class="cm-btn" id="cmMgrBtn" title="공통 업무에 무엇을 알릴지 고치기 · 추가 · 삭제">관리</button>`;
const reqMgrBtn = `<button type="button" class="cm-btn" id="reqMgrBtn" title="고객 요청 사안에 무엇을 알릴지 고치기 · 켜고 끄기">관리</button>`;   // 2026-12-18 운영팀 「공통 업무의 관리처럼 고객 요청 사안에도 관리」 — 같은 창(cmOpen('req'))에서 고객 요청 사안 알림(PW_REQ_CM)만
let cmMode='common';   // 'common' = 공통 업무 알림 관리 · 'req' = 고객 요청 사안 관리 (같은 창 · 같은 저장 줄 commondb · 보이는 알림만 다름)
let cmDraft=null, cmAsking=false;   // 창에서 고치는 중인 것 {rules, stock:{next, cycle}, agency:{cycle}}
function cmOpen(mode){ cmMode = mode==='req' ? 'req' : 'common';
  const st=(histOf('stockcfg')||{}).d||{}, ag=histOf('agencydb')||{};
  cmDraft={rules:cmData().rules.map(r=>({...r})), stock:{next:st.next||'', cycle:String(st.cycle||14)}, agency:{cycle:String(ag.cycle||6)}, del:new Set()};
  cmDraft.was=cmSnap();
  // 2026-12-03 공통 설정 창(SY.settings · 헌법 열둘): 사이드바 = 기본 알림 · 추가한 업무 · 지운 · 배정한 업무 · 「저장」 = × 왼쪽 · 창 상자에 cm-panel 도 붙여 이 화면의 칸 모양(날짜 칸 등)을 그대로 씀
  const S=SY.settings({id:'cmModal', title: cmMode==='req' ? '고객 요청 사안 관리' : '공통 업무 알림 관리', alerts:['운영'], top:'<span class="err" id="cmErr"></span>'+cmTrashBtn()+'<button type="button" class="btn-sm primary" id="cmOk">저장</button>', active:'all', onClose:()=>{ if(cmDraft && cmSnap()!==cmDraft.was){ if(!cmAsking){ cmAsking=true; SY.yes('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기').then(ok=>{ cmAsking=false; if(ok){ cmDraft=null; S.close(); } }); } return false; } cmDraft=null; }});   // 고친 채 닫으면 묻기 (2026-12-28 공통 QA · 운영팀 규칙)
  S.win.classList.add('cm-panel'); cmPaint(); S.open('all');
}
const cmSnap = () => cmDraft ? JSON.stringify([cmDraft.rules, cmDraft.stock, cmDraft.agency, [...cmDraft.del]]) : '';
function cmDirtyMark(){ const ok=document.getElementById('cmOk'); if(ok && cmDraft) ok.classList.toggle('dirty', cmSnap()!==cmDraft.was); }   // 저장하지 않은 수정 = 「저장」에 노란 점 (헌법 여섯)
const cmEsc = s => SY.esc(s==null?'':String(s));
const cmDate = (attrs, v) => `<span class="dbox"><input class="dtxt" readonly value="${cmEsc(SY.dateDisp(v))}" placeholder="누르면 달력" title="누르면 달력 · 한 번 더 누르면 직접 입력" inputmode="numeric"><input type="date" class="dpick" ${attrs} value="${cmEsc(v)}" tabindex="-1" aria-hidden="true"></span>`;
function cmSysSet(r){   // 기본 알림마다 따로 고칠 설정
  if(r.id==='promo') return `<label>만료 <input data-cf="months" data-rid="promo" value="${cmEsc(r.months||'2, 1')}" class="cm-sm"> 달 전 <small>(쉼표로 여러 번)</small></label>`;
  if(r.id==='agyear') return `<label>만료 <input data-cf="months" data-rid="agyear" value="${cmEsc(r.months||'2, 1')}" class="cm-sm"> 달 전</label>`;   // 2026-12-01 · 협업 여행사 화면 머리줄 「알림」에서도 고침
  if(r.id==='stock') return `<label>다음 조사일 ${cmDate('data-sf="next"', cmDraft.stock.next)}</label><label>주기 <input data-sf="cycle" value="${cmEsc(cmDraft.stock.cycle)}" class="cm-xs" inputmode="numeric"> 일마다</label>`;
  if(r.id==='lost') return `<label><input type="checkbox" data-cf="close" data-rid="lost"${r.close!==false?' checked':''}> 자동 종료</label><label>접수일부터 <input data-cf="days" data-rid="lost" value="${cmEsc(opsLostNorm(r).days)}" class="cm-xs" inputmode="numeric"${r.close===false?' disabled':''}> 일 지나면 미반환 종료</label>`;   // 2026-12-22 운영팀 — 분실물 신고 자동 종료 · 기한 (js/opslib.js opsLostCfg)
  if(r.id==='agency') return `<label>집계 주기 <select data-af="cycle"><option value="6"${cmDraft.agency.cycle==='6'?' selected':''}>반기 (1~6월 · 7~12월)</option><option value="3"${cmDraft.agency.cycle==='3'?' selected':''}>분기 (3개월)</option></select></label>`;
  return '';
}
// 알림의 담당 고르기 (2026-11-30 · 위 cmAuto) — 멤버 이름은 첫 화면이 받아 둔 것 · 예전에 정한 사람이 멤버에서 빠졌으면 그 이름도 한 줄
function cmOwnSel(r){ if(r.sys && CM_NO_OWNER.includes(r.id)) return '';
  const N=(((typeof dashData!=='undefined' && dashData && dashData.names)||[]).map(s=>String(s).trim())).sort((a,b)=>a.localeCompare(b,'ko'));   // 2026-11-30 여러 명 (쉼표 글로 저장)
  return `<label>담당 ${SY.whoBtn({sel:SY.names(r.owner), names:N, def:'없음', attrs:`data-cmown="${cmEsc(r.id)}"`, cls:'cm-own'})}</label>`; }
document.addEventListener('sy-who', e=>{ const id=e.detail.ds.cmown; if(id==null || !cmDraft) return; const r=cmFind(id); if(!r) return; r.owner=e.detail.list.join(', '); const S=document.querySelector('#cmModal .sy-setbody'), st=S?S.scrollTop:0; cmPaint(); if(S) S.scrollTop=st; });
function cmCustSet(r){
  const rp=r.repeat||'none';
  return `<label>반복 <select data-cf="repeat" data-rid="${cmEsc(r.id)}">${CM_REPEAT.map(([v,l])=>`<option value="${v}"${v===rp?' selected':''}>${l}</option>`).join('')}</select></label>`
    + `<label>${rp==='none'?'날짜':'시작'} ${cmDate(`data-cf="start" data-rid="${cmEsc(r.id)}"`, r.start||'')}</label>`
    + (rp==='weekly' ? `<span class="cm-dows">${[1,2,3,4,5,6,0].map(i=>`<label><input type="checkbox" data-cdow="${i}" data-rid="${cmEsc(r.id)}"${(r.dows||[]).includes(i)?' checked':''}>${OPS_DOW[i]}</label>`).join('')}</span>` : '')
    + (rp==='monthly' ? `<label><input data-cf="dom" data-rid="${cmEsc(r.id)}" value="${cmEsc(r.dom||1)}" class="cm-xs" inputmode="numeric"> 일 <small>(31 = 말일)</small></label>` : '')
    + (rp==='months' ? `<label><input data-cf="n" data-rid="${cmEsc(r.id)}" value="${cmEsc(r.n||3)}" class="cm-xs" inputmode="numeric"> 달마다</label>` : '')
    + (rp!=='none' ? `<label>끝 ${cmDate(`data-cf="stop" data-rid="${cmEsc(r.id)}"`, r.stop||'')} <small>(비우면 계속)</small></label>` : '');
}
function cmPaint(){
  const m=document.getElementById('cmModal'); if(!m || !cmDraft) return;
  const live=cmDraft.rules.filter(r=>!r.removed);
  const row = r => { const dz=cmDraft.del.has(r.id);
    return `<div class="cm-row${r.on===false?' off':''}${dz?' dz':''}" data-row="${cmEsc(r.id)}">`
      + `<label class="cm-on" title="끄면 공통 업무에 나오지 않음 (설정은 그대로)"><input type="checkbox" data-cf="on" data-rid="${cmEsc(r.id)}"${r.on!==false?' checked':''}><span>${r.on!==false?'켜짐':'꺼짐'}</span></label>`
      + `<div class="cm-main"><div class="cm-l1"><input data-cf="title" data-rid="${cmEsc(r.id)}" value="${cmEsc(r.title)}" placeholder="이름 (예: 소방 점검)" data-ime="ko" class="cm-title">`
      + (r.noText || cmMode==='req' ? '' : `<input data-cf="text" data-rid="${cmEsc(r.id)}" value="${cmEsc(r.text)}" placeholder="할 일 (예: 소화기 압력 확인)" data-ime="ko" class="cm-text">`) + `</div>`
      + `<div class="cm-l2">${r.sys ? `${SY_AUTO.tag(r.id)}<span class="cm-when">${cmEsc(r.when)}</span>${cmSysSet(r)}${cmOwnSel(r)}` : `${SY_AUTO.tag('cmcustom')}${cmCustSet(r)}<label>누르면 갈 화면 <input data-cf="href" data-rid="${cmEsc(r.id)}" value="${cmEsc(r.href)}" placeholder="(없어도 됨) 예: stock.html" class="cm-href"></label>${cmOwnSel(r)}`}</div></div>`
      + (dz ? `<button type="button" class="btn-sm" data-cmundo="${cmEsc(r.id)}">되돌리기</button>` : `<button type="button" class="cm-x" data-cmdel="${cmEsc(r.id)}" title="지우기 (휴지통에서 되살릴 수 있음)">×</button>`)
      + `</div>`; };
  // 2026-12-23 운영팀 「기본이랑 추가 관련된 거는 다 없애기 · 구분이 안되게」: 줄의 「기본」 · 「추가」 이름표와 휴지통의 「구분」 칸을 없앰 — 모든 줄이 같은 모양(켜기 · 이름 · 할 일 · 구분 이름표 · 설정 · 담당 · ×) · 저장 모양(sys)은 그대로
  // 2026-12-18 운영팀 「고객 요청 사안으로 옮겨진 알림은 없애 · 기본 알림과 추가한 업무를 나누지 말고 한꺼번에 · 지운 · 배정한 업무 칸은 지워」:
  //  항목 하나에 기본 알림 · 직접 추가한 업무를 함께(＋ 새 공통 업무는 맨 위 · 새로 더한 것은 맨 아래) · 고객 요청 사안 칸으로 옮긴 알림(js/portal/02-dash-tasks.js PW_REQ_CM — 견적 요청 · 분실물 신고 · 예약 취소 요청)은 이 창에 안 보임(설정 값은 그대로)
  //  지운 기본 알림은 따로 된 칸 없이 목록 맨 아래에 흐리게 · 「되살리기」(지운 것을 되돌릴 길은 남김) · 없앤 · 배정한 공통 업무 목록 창(cmlOpen)은 단추를 없앰 — 배정 되돌리기는 고객 요청 사안 · 공통 업무 줄의 담당 고르기에서
  // 2026-12-23 운영팀 「고객 요청 사안 관리에서 제목 말고 텍스트 박스로 수정할 수 있는 멘트는 삭제」: 고객 요청 사안 관리(cmMode 'req')에는 할 일 칸(text)을 그리지 않음 · 저장된 text 는 그대로(저장 때 draft 값을 그대로 씀)
  const REQ = typeof PW_REQ_CM!=='undefined' ? PW_REQ_CM : [], R = cmMode==='req', shown = r => R ? REQ.includes(r.id) : !REQ.includes(r.id);   // 고객 요청 사안 관리(cmMode 'req')면 그 알림만
  const lg=cmLastLog(), list=live.filter(shown);
  SY.settings({id:'cmModal', sections:[
    {key:'all', label: R ? '고객 요청 사안 알림' : '공통 업무 알림', html:`${R ? '' : '<div class="sy-setrow"><button type="button" class="btn-sm primary" id="cmAdd">＋ 새 공통 업무</button></div>'}<div class="cm-list">${list.map(row).join('') || `<p class="hint">${R ? '고객 요청 사안' : '공통 업무'} 알림이 없습니다.</p>`}</div>`
      + (lg ? `<p class="hint" id="cmLog">${lg}</p>` : '')}]});
  m.querySelectorAll('.dpick').forEach(p=>cmDateBox(p));
  const tb=m.querySelector('#cmTrashBtn'); if(tb){ const n=cmTrashRows().length; tb.title=`휴지통${n?` (${n}개)`:''}`; }
  cmDirtyMark();
}
function cmLastLog(){ const lg=(cmHist().log||[]).slice(-1)[0]; return lg ? `마지막 수정: ${cmEsc(new Date(lg.at).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}))} · ${cmEsc(lg.by)} · ${cmEsc(lg.what)}` : ''; }
// 날짜 칸: 단체 방문일과 같은 방식 (칸 안에 「날짜 (요일)」 · 누르면 달력 · 한 번 더 누르거나 숫자를 치면 직접 입력)
function cmDateBox(pick){ const txt=pick.parentElement.querySelector('.dtxt'); if(!txt || txt.dataset.ready) return; txt.dataset.ready='1';
  const paint=()=>{ if(!txt.dataset.editing) txt.value=SY.dateDisp(pick.value); };
  const openPick=()=>{ try{ pick.showPicker(); }catch(_){ pick.focus(); } };
  const startEdit=blank=>{ txt.dataset.editing='1'; txt.readOnly=false; txt.value=blank?'':pick.value; txt.focus(); if(!blank) txt.select(); };
  txt.addEventListener('mousedown', e=>{ if(txt.dataset.editing) return; if(Date.now()-(+txt.dataset.pickAt||0)<20000){ e.preventDefault(); txt.dataset.pickAt=''; startEdit(false); return; } txt.dataset.pickAt=String(Date.now()); setTimeout(openPick,0); });
  txt.addEventListener('keydown', e=>{ if(!txt.dataset.editing && /^\d$/.test(e.key)) startEdit(true); else if(!txt.dataset.editing && (e.key==='Enter'||e.key===' ')){ e.preventDefault(); openPick(); } else if(txt.dataset.editing && e.key==='Enter'){ e.preventDefault(); txt.blur(); } });
  txt.addEventListener('blur', ()=>{ if(!txt.dataset.editing) return; const d=txt.value.trim()==='' ? '' : SY.parseDateText(txt.value); delete txt.dataset.editing; txt.readOnly=true;
    if(d===null){ alert('날짜를 알아볼 수 없습니다. 2026-12-05 · 12/5 처럼 적어 주세요.'); paint(); return; }
    if(d!==pick.value){ pick.value=d; pick.dispatchEvent(new Event('change',{bubbles:true})); } paint(); });
  pick.addEventListener('input', paint); pick.addEventListener('change', paint); paint(); }
const cmFind = id => cmDraft && cmDraft.rules.find(r=>r.id===id);
function cmField(el){ if(!cmDraft || !el.closest('#cmModal')) return false;
  if(el.dataset.sf){ cmDraft.stock[el.dataset.sf]=el.value; return false; }
  if(el.dataset.af){ cmDraft.agency[el.dataset.af]=el.value; return false; }
  const r=cmFind(el.dataset.rid); if(!r) return false;
  if(el.dataset.cdow!=null){ const i=+el.dataset.cdow, s=new Set(r.dows||[]); el.checked ? s.add(i) : s.delete(i); r.dows=[...s]; return false; }
  const k=el.dataset.cf; if(!k) return false;
  if(k==='on'){ r.on=el.checked; return true; }
  if(el.type==='checkbox'){ r[k]=el.checked; return true; }   // 켜고 끄는 설정 (분실물 신고 자동 종료 close · 2026-12-22)
  if(k==='days'){ r[k]=String(el.value).replace(/\D/g,'').slice(0,3); return false; }   // 숫자만 (읽을 때 1 ~ 365 · 비우면 7)
  r[k]=el.value; return k==='repeat'; }
document.addEventListener('input', e=>{ if(e.target.closest && e.target.closest('#cmModal') && e.target.type!=='checkbox' && e.target.tagName!=='SELECT'){ cmField(e.target); cmDirtyMark(); } });
document.addEventListener('change', e=>{ if(!(e.target.closest && e.target.closest('#cmModal'))) return; if(cmField(e.target)) cmPaint(); else cmDirtyMark(); });
document.addEventListener('click', async e=>{
  if(e.target.closest && e.target.closest('#cmMgrBtn')){ e.preventDefault(); cmOpen(); return; }
  if(e.target.closest && e.target.closest('#reqMgrBtn')){ e.preventDefault(); cmOpen('req'); return; }
  const m=document.getElementById('cmModal'); if(!m || m.hidden || !m.contains(e.target) || !cmDraft) return;
  if(e.target.closest('#cmAdd')){ const id='c'+Date.now().toString(36); cmDraft.rules.push({id, title:'', text:'', href:'', repeat:'none', start:opsToday(), on:true, sys:0}); cmPaint(); SY.setShow(m, 'all'); const t=m.querySelector(`[data-row="${id}"] .cm-title`); if(t){ t.scrollIntoView({block:'center'}); t.focus(); } return; }
  const d=e.target.closest('[data-cmdel]'); if(d){ cmDraft.del.add(d.dataset.cmdel); cmPaint(); return; }
  const u=e.target.closest('[data-cmundo]'); if(u){ cmDraft.del.delete(u.dataset.cmundo); cmPaint(); return; }
  if(e.target.closest('#cmTrashBtn')){ cmtOpen(); return; }
  const lb=e.target.closest('[data-cmlist]'); if(lb){ cmlOpen(lb.dataset.cmlist); return; }
  if(e.target.closest('#cmOk')) cmSave();
});
document.addEventListener('keydown', e=>{ const m=document.getElementById('cmModal'); if(e.key==='Escape' && m && !m.hidden && !cmlIsOpen() && !(e.target.classList && e.target.classList.contains('dtxt') && e.target.dataset.editing) && !cmAsking){ m._setApi ? m._setApi.close() : (m.hidden=true, cmDraft=null); } });   // 창 바깥에 초점이 있을 때의 Esc (창 안의 Esc 는 SY.settings 가 닫음)
// 「없앤 공통 업무」 · 「배정한 공통 업무」 (2026-12-01 · 운영팀 요청): 관리 창 아래 접힘 목록 → 제목 줄의 단추 둘(개수 · 0개면 안 보임) · 누르면 그 목록 창 (관리 창 위에 뜸 · 고치던 것은 그대로)
//  되살리기 · 배정 되돌리기는 누르는 대로 바로 저장 (예전과 같음) → 목록 창과 제목 줄의 개수를 다시 그림
const CML = {back:{t:'없앤 공통 업무', b:'없앤 업무'}, asg:{t:'배정한 공통 업무', b:'배정한 업무'}};
const cmlRows = k => cmGoneList(k==='asg' ? 1 : 0);
function cmListBtns(){ return Object.keys(CML).map(k=>{ const n=cmlRows(k).length; return n ? `<button type="button" class="btn-sm" data-cmlist="${k}">${CML[k].b} ${n}</button>` : ''; }).join(''); }
let cmlKey=null;
const cmlIsOpen = () => { const M=document.getElementById('cmlModal'); return !!(M && !M.hidden); };
function cmlClose(){ const M=document.getElementById('cmlModal'); if(M){ M.hidden=true; M.innerHTML=''; } cmlKey=null; }
function cmlOpen(k){ cmlKey=k; let M=document.getElementById('cmlModal'); if(!M){ M=document.createElement('div'); M.id='cmlModal'; M.className='cm-modal'; document.body.appendChild(M); }
  M.hidden=false; cmlPaint(); const P=M.querySelector('.cml-panel'); if(P) P.focus(); }
function cmlPaint(){ const M=document.getElementById('cmlModal'); if(!M || !cmlKey) return; const k=cmlKey, L=cmlRows(k);
  // 표 (2026-12-01 · 운영팀 「가독성이 떨어져 표 형태로」): 열마다 한 가지 · 휴대폰 폭은 줄마다 상자(열 이름은 칸 앞에 · data-l)
  const A=k==='asg', td=(l,v,c)=>`<td data-l="${l}"${c?` class="${c}"`:''}>${v}</td>`;
  const head = ['업무','생성일', A?'배정한 날':'없앤 날', A?'배정한 사람':'없앤 사람'].concat(A?['담당']:[]).map(h=>`<th>${h}</th>`).join('') + '<th></th>';
  const one = (g,i) => `<tr>${td('업무', `<b>${cmEsc(g.what)}</b>`, 'cml-what')}${td('생성일', cmEsc(SY.dateDisp(g.made)))}${td(A?'배정한 날':'없앤 날', cmEsc(SY.dateDisp(opsYmd(g.at))))}${td(A?'배정한 사람':'없앤 사람', cmEsc(g.by))}`
    + (A ? td('담당', cmEsc(g.to)) : '')
    + `<td class="cml-act">${A ? (cmTaskDone(g.task) ? '<span class="cml-done">끝냄</span>' : `<button type="button" class="btn-sm" data-cmunassign="${i}">되돌리기</button>`) : `<button type="button" class="btn-sm" data-cmrestore="${i}">되살리기</button>`}</td></tr>`;
  M.innerHTML = `<div class="cm-panel cmx-panel cml-panel" role="dialog" aria-modal="true" aria-labelledby="cmlT" tabindex="-1"><h2 id="cmlT">${CML[k].t} ${L.length}개</h2><button type="button" class="win-x" data-cmlno title="닫기 (Esc)" aria-label="닫기">×</button>`
    + `<div class="cml-list">${L.length ? `<table class="cml-tb"><thead><tr>${head}</tr></thead><tbody>${L.map(one).join('')}</tbody></table>` : `<p class="hint">${CML[k].t}가 없습니다.</p>`}</div><p class="err" id="cmlErr"></p></div>`;
  const H=document.querySelector('#cmModal .cm-hb'); if(H){ H.querySelectorAll('[data-cmlist]').forEach(b=>b.remove()); H.insertAdjacentHTML('beforeend', cmListBtns()); } }
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && cmlIsOpen()){ e.preventDefault(); cmlClose(); } });
document.addEventListener('click', async e=>{ const M=document.getElementById('cmlModal'); if(!M || M.hidden || !M.contains(e.target)) return;
  if(e.target===M || e.target.closest('[data-cmlno]')){ cmlClose(); return; }
  const err=M.querySelector('#cmlErr');
  const rs=e.target.closest('[data-cmrestore]'); if(rs){ const g=cmGoneList()[+rs.dataset.cmrestore]; if(!g) return; rs.disabled=true;   // 되살리기: 바로 저장 (관리 창에서 고치던 것은 그대로 둠)
    try{ await cmPut(CM_ID, CM_TYPE, h=>{ h.done={...(h.done||{})}; const o={...(h.done[g.id]||{})}; g.keys.forEach(k=>{ delete o[k]; }); h.done[g.id]=o; return h; }, `되살림 ${g.what}`.slice(0,80)); cmRefresh(); cmlPaint(); }
    catch(er){ rs.disabled=false; err.textContent='되살리지 못했습니다: '+(er.code||er.message); } return; }
  const ua=e.target.closest('[data-cmunassign]'); if(ua){ const g=cmGoneList(1)[+ua.dataset.cmunassign]; if(!g) return; ua.disabled=true;   // 배정 되돌리기: 바로 저장 (공통 업무로 돌아오고 · 만들어 둔 개인 업무는 삭제 표시)
    try{ await cmUnassign(g); cmlPaint(); }
    catch(er){ ua.disabled=false; err.textContent='되돌리지 못했습니다: '+(er.code||er.message); } return; } });
// ---------- 휴지통 (2026-12-22 운영팀 「여기에서 휴지통을 만들어서 삭제된 것도 관리가 되게」) ----------
//  지운 알림(기본 · 직접 더한 것)은 저장 줄(commondb rules)에 removed:true · delAt · delBy 로 남음 → 관리 창 「저장」 왼쪽 휴지통 단추 → 목록 창(지운 날 · 지운 사람) · 「되살리기」는 누르는 대로 바로 저장 (아주 지우기는 없음 · 철칙 2)
//  예전(2026-12-22 전)에 지운 기본 알림은 지운 때 · 사람이 없어 「-」 · 예전에 지운 직접 더한 업무는 남아 있지 않음
const CMT_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 12.5h9l1-12.5"/><path d="M10 11v5.5M14 11v5.5"/></svg>';
const cmTrashBtn = () => `<button type="button" class="ic-btn" id="cmTrashBtn" title="휴지통" aria-label="휴지통">${CMT_SVG}</button>`;
function cmTrashRows(){ const REQ = typeof PW_REQ_CM!=='undefined' ? PW_REQ_CM : [], R = cmMode==='req';
  return cmData().rules.filter(r=>r.removed && (R ? REQ.includes(r.id) : !REQ.includes(r.id))).sort((a,b)=>String(b.delAt||'').localeCompare(String(a.delAt||''))); }
const cmtIsOpen = () => { const M=document.getElementById('cmtModal'); return !!(M && !M.hidden); };
function cmtClose(){ const M=document.getElementById('cmtModal'); if(M){ M.hidden=true; M.innerHTML=''; } }
function cmtOpen(){ let M=document.getElementById('cmtModal'); if(!M){ M=document.createElement('div'); M.id='cmtModal'; M.className='cm-modal'; document.body.appendChild(M); }
  M.hidden=false; cmtPaint(); const P=M.querySelector('.cml-panel'); if(P) P.focus(); }
function cmtPaint(){ const M=document.getElementById('cmtModal'); if(!M || M.hidden) return; const L=cmTrashRows(), td=(l,v,c)=>`<td data-l="${l}"${c?` class="${c}"`:''}>${v}</td>`;
  const when = at => at ? cmEsc(new Date(at).toLocaleString('ko-KR',{year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})) : '-';
  const one = r => `<tr>${td('알림', `<b>${cmEsc(r.title||'(이름 없음)')}</b>`, 'cml-what')}${td('지운 때', when(r.delAt))}${td('지운 사람', cmEsc(r.delBy||'-'))}`
    + `<td class="cml-act"><button type="button" class="btn-sm" data-cmtback="${cmEsc(r.id)}">되살리기</button></td></tr>`;
  M.innerHTML = `<div class="cm-panel cmx-panel cml-panel" role="dialog" aria-modal="true" aria-labelledby="cmtT" tabindex="-1"><h2 id="cmtT">휴지통 ${L.length}개</h2><button type="button" class="win-x" data-cmtno title="닫기 (Esc)" aria-label="닫기">×</button>`
    + `<div class="cml-list">${L.length ? `<table class="cml-tb"><thead><tr><th>알림</th><th>지운 때</th><th>지운 사람</th><th></th></tr></thead><tbody>${L.map(one).join('')}</tbody></table>` : `<p class="hint">지운 알림이 없습니다.</p>`}</div><p class="err" id="cmtErr"></p></div>`; }
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && cmtIsOpen()){ e.preventDefault(); e.stopImmediatePropagation(); cmtClose(); } }, true);
document.addEventListener('click', async e=>{ const M=document.getElementById('cmtModal'); if(!M || M.hidden || !M.contains(e.target)) return;
  if(e.target===M || e.target.closest('[data-cmtno]')){ cmtClose(); return; }
  const b=e.target.closest('[data-cmtback]'); if(!b) return; const id=b.dataset.cmtback, r0=cmRule(id); b.disabled=true;
  try{ await cmPut(CM_ID, CM_TYPE, h=>{ const rules=(Array.isArray(h.rules)?h.rules:[]).map(x=>{ if(!x || x.id!==id) return x; const y={...x, removed:false, on:true}; delete y.delAt; delete y.delBy; return y; }); return {...h, rules}; }, `되살림 ${r0.title||id}`.slice(0,80));
    const r=cmFind(id); if(r){ const was=cmSnap(), clean=was===cmDraft.was; r.removed=false; r.on=true; delete r.delAt; delete r.delBy; if(clean) cmDraft.was=cmSnap(); }
    cmRefresh(); cmPaint(); cmtPaint(); cmToast(`「${r0.title||'알림'}」을 되살렸습니다`); }
  catch(er){ b.disabled=false; const E=M.querySelector('#cmtErr'); if(E) E.textContent=er.code==='bad_key' ? SY.authFail() : '되살리지 못했습니다: '+(er.code||er.message); } });
async function cmSave(){
  const m=document.getElementById('cmModal'), err=m.querySelector('#cmErr'), ok=m.querySelector('#cmOk'); err.textContent='';
  const now=new Date().toISOString(), me=(SY.user()||{}).name||'';   // 2026-12-22 휴지통: 직접 더한 업무도 줄을 없애지 않고 지운 표시(removed) + 지운 때 · 사람 (철칙 2 · 예전에는 직접 더한 업무는 목록에서 아주 빠졌음)
  const was=new Set(cmData().rules.map(r=>r.id));   // 저장하기 전에 더했다 지운 줄은 휴지통에 남기지 않음
  const D=cmDraft, keep=D.rules.filter(r=>!(D.del.has(r.id) && !r.sys && !was.has(r.id))).map(r=>D.del.has(r.id) && !r.removed ? {...r, removed:true, delAt:now, delBy:me} : r);
  for(const r of keep.filter(x=>!x.removed)){
    if(!String(r.title||'').trim()){ err.textContent='이름이 빈 줄이 있습니다.'; return; }
    if(!r.sys){ if(!r.start){ err.textContent=`「${r.title}」의 날짜(시작)를 넣어 주세요.`; return; }
      if(r.repeat==='weekly' && !(r.dows||[]).length){ err.textContent=`「${r.title}」의 요일을 골라 주세요.`; return; } }
  }
  const lr=keep.find(x=>x.id==='lost'); if(lr && lr.close!==false && lr.days!=null && String(lr.days)!=='' && !(+lr.days>=1 && +lr.days<=365)){ err.textContent='분실물 신고 기한은 1 ~ 365 일로 적어 주세요.'; return; }   // 2026-12-22
  if(cmOn('stock') && D.stock.cycle && !(+D.stock.cycle>0)){ err.textContent='재고조사 주기는 1 이상의 숫자로 적어 주세요.'; return; }
  const pick=(r,ks)=>Object.fromEntries(ks.filter(k=>r[k]!==undefined).map(k=>[k, typeof r[k]==='string' ? r[k].trim() : r[k]]));
  const rules=keep.map(r=>r.sys ? {id:r.id, sys:1, ...pick(r,['title','text','months','on','removed','delAt','delBy','owner','from','due','pop','close','days'])} : pick(r,['id','title','text','href','repeat','start','dows','dom','n','stop','on','owner','removed','delAt','delBy']));
  ok.disabled=true; ok.textContent='저장 중…';
  try{
    await cmPut(CM_ID, CM_TYPE, h=>({...h, rules}), `알림 ${keep.filter(r=>!r.removed).length}개${D.del.size?` · 지움 ${D.del.size}개`:''}`);
    const st=(histOf('stockcfg')||{}).d||{};
    if(histOf('stockcfg') && (D.stock.next!==(st.next||'') || +D.stock.cycle!==+(st.cycle||14)))
      await cmPut('stockcfg', OPS_TYPES.stock, h=>{ h.d={...(h.d||{}), next:D.stock.next, cycle:+D.stock.cycle||14, cfg:true}; h.kind=h.kind||'stock'; h.log=[...(h.log||[]), {at:new Date().toISOString(), by:(SY.user()||{}).name||'', what:`공통 업무 관리에서 다음 조사일 ${D.stock.next||'-'} · ${+D.stock.cycle||14}일마다`}].slice(-100); return h; }, '재고조사 설정');
    const ag=histOf('agencydb');
    if(ag && Array.isArray(ag.rows) && +D.agency.cycle!==+(ag.cycle||6))
      await cmPut('agencydb', '협업여행사', h=>{ h.cycle=+D.agency.cycle; h.log=[...(h.log||[]), {at:new Date().toISOString(), by:(SY.user()||{}).name||'', what:`집계 주기 ${+D.agency.cycle===3?'분기':'반기'} (공통 업무 관리)`}].slice(-200); return h; }, '집계 주기');
    m.hidden=true; cmDraft=null; cmRefresh();
  }catch(e){ err.textContent=e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+(e.code||e.message); }
  finally{ ok.disabled=false; ok.textContent='저장'; }
}
