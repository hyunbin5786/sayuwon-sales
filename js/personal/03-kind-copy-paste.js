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

