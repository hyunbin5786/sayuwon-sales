// ▣ js/group/22-tour-erp.js — 「사전답사 전산에 등록하기」 과업: 체크하면 전산 내역 붙여넣기 창 · 사전답사 신청 내용과 나란히 견줌 · 「확인」 = 과업 완료 + 붙인 글을 과업에 저장
// 2026-12-22 운영팀 「사전답사 전산에 등록하는 거는 누르면 전산 내역 붙여넣기로 해서 한번 확인할 수 있도록」
//  단체 「전산 예약」(js/group/11-erp-paste.js askErpForTask)과 같은 흐름 — 다만 예약 칸은 고치지 않음(사전답사는 예약 내역 · 금액과 상관없음)
//  견주는 것: 방문일 · 입장 시각 · 인원 · 단체명 · 연락처 (전산 글에서 읽은 것만 · 못 읽은 것은 「읽지 못함」)
//  다른 점이 있어도 「확인」으로 끝낼 수 있음(막지 않음 · 다른 줄만 눈에 띄게) · 읽은 값이 하나도 없어도 붙인 글을 눈으로 보고 끝냄
//  저장: 과업 t.erpText(붙인 글) · t.erpAt · t.erpBy · t.erpDiff(다른 항목 이름) — calls 의 data(history 의 tasks) 안 · 수정 기록 「[과업] … 전산 내역 붙여넣음」(snap 의 terp:)
//  다시 열린 과업(고객이 사전답사를 고쳐 다시 냄 · tourReopen)도 체크하면 다시 붙여 넣음 — 지난 글은 새 글로 바뀜
//  다른 항목이 있으면 단체 「전산 내역 대조」처럼 갈래 셋 (2026-12-22 운영팀 「전산이 맞음 → 예약 고치기 · 예약이 맞음 → 전산 고치기도 · 사전답사에 대한 세부 과업으로」):
//   그대로 확인 = 완료 · 전산이 맞음 → 예약 고치기 = 예약의 사전답사 칸(일자 · 입장시각 · 인원 · 연락처)을 전산대로 + 완료 (단체명은 예약 전체 이름이라 그대로)
//   예약이 맞음 → 전산 고치기 = 과업은 열린 채 세부 과업 「전산 고치기 · 항목: 예약 … / 전산 …」(id e:…) → 그 세부 과업을 체크하면 과업 완료(09-tasks.js 세부 과업 모두 체크 = 완료 · 붙여 넣은 뒤에만 · tourPasted)
const tourYmd = s => { const m=String(s||'').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/); return m ? `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}` : String(s||'').trim(); };
const tourHm = s => { const m=String(s||'').match(/(\d{1,2})\s*[:시]\s*(\d{2})?/); return m && +m[1]<24 ? `${m[1].padStart(2,'0')}:${m[2]||'00'}` : String(s||'').trim(); };
const tourNum = s => (String(s||'').match(/\d+/)||[''])[0];
const tourKey = s => String(s||'').replace(/[\s()（）·.,\-_/]/g,'').toLowerCase();
// 전산 글에서 사전답사를 견줄 값만 읽음 (전산 예약 글을 읽는 parseErp · parseErpLoose 를 그대로 씀)
function tourErpRead(text){
  const o={}; let list=[]; try{ list=parseErp(text); }catch(_){}
  const L=(typeof parseErpLoose==='function' ? parseErpLoose(text) : {})||{}, x=list[0]||{};
  if(x.date || L.date) o.date=x.date || L.date;
  if(x.people || L.people) o.people=String(x.people || L.people);
  const v=x.visitor ? x.visitor.match(/^(.*?)\s*\(([^)]*)\)\s*$/) : null;
  o.org = (v ? v[1] : x.visitor || L.org || '').trim();
  const ph = v && /\d{2,}/.test(v[2]) ? v[2] : L.c0_phone || ''; if(ph) o.phone=fmtPhone(ph);
  // 입장 시각: 「입장 · 시각 · 시간」 줄 먼저, 없으면 상품 · 방문일 줄 (등록 · 결제 일시는 빼고)
  const lines=String(text||'').split(/\r?\n/).filter(l=>!/등록|결제|취소|수정|일시/.test(l));
  for(const re of [/입장|시각|시간/, /상품|방문일자/]){ const l=lines.find(l=>re.test(l) && /\d{1,2}:\d{2}/.test(l)); if(l){ o.time=tourHm(l.match(/\d{1,2}:\d{2}/)[0]); break; } }
  return o;
}
// 사전답사 신청(예약의 사전답사 칸) ↔ 전산 글 → 줄마다 {label, mine, erp, st:'same'|'diff'|'noerp'|'nomine'}
function tourErpRows(text){
  const T=tourWithDefaults(rec, rec.tour), E=tourErpRead(text);
  const phoneOf = s => SY.digits ? SY.digits(s) : String(s||'').replace(/\D/g,'');
  const R=[
    ['date', '방문일', T.date && tourYmd(T.date), E.date, (a,b)=>a===b, v=>dateLabel(v)],
    ['time', '입장 시각', T.time && tourHm(T.time), E.time, (a,b)=>a===b],
    ['people', '인원', tourNum(T.people), tourNum(E.people), (a,b)=>a===b, v=>v+'명'],
    ['org', '단체명', String(rec.org||'').trim(), E.org, (a,b)=>{ const x=tourKey(a), y=tourKey(b); return !!x && !!y && (x.includes(y) || y.includes(x)); }],
    ['phone', '연락처', T.phone, E.phone, (a,b)=>phoneOf(a)===phoneOf(b)] ];
  return R.map(([k, label, a, b, same, show])=>{ const f=v=>v ? (show ? show(v) : v) : '';
    return {k, label, mine:f(a), erp:f(b), raw:b||'', st: !b ? 'noerp' : !a ? 'nomine' : same(a,b) ? 'same' : 'diff'}; });
}
const TOUR_ST = {same:'같음', diff:'다름', noerp:'읽지 못함', nomine:'신청에 없음'};
let tourErpTask='';
function paintTourErp(){
  const text=$('#tourErpIn').value, box=$('#tourErpCmp'); if(!box) return;
  $('#tourErpOk').disabled = !text.trim();
  const rows=text.trim() ? tourErpRows(text) : [], read=rows.some(r=>r.st!=='noerp'), nd=rows.filter(r=>r.st==='diff').length;
  const fix=rows.some(r=>r.st==='diff' && r.k!=='org');   // 예약 칸을 전산대로 바꿀 것이 있을 때만 「전산이 맞음」
  $('#tourErpKeep').hidden=!nd; $('#tourErpFill').hidden=!fix; $('#tourErpOk').textContent = nd ? '그대로 확인' : '확인';
  $('#tourErpOk').classList.toggle('primary', !fix); $('#tourErpBtns').classList.toggle('win-top', !nd);   // 단추가 하나면 × 옆 · 여럿이면 아래 줄 (8절)
  if(!text.trim()){ box.innerHTML=''; $('#tourErpMsg').textContent=''; return; }
  box.innerHTML=`<table class="ptable tour-cmp"><thead><tr><th>항목</th><th>사전답사 신청</th><th>전산 내역</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr class="tc-${r.st}"><td>${esc(r.label)}</td><td>${esc(r.mine||'-')}</td><td>${esc(r.erp||'-')}</td><td><span class="tc-st">${TOUR_ST[r.st]}</span></td></tr>`).join('')}</tbody></table>`;
  $('#tourErpMsg').textContent = !read ? '전산 글에서 읽은 값이 없습니다.' : nd ? `다른 항목 ${nd}개` : '';
}
function askTourErp(id){
  tourErpTask=id||'tour';
  $('#tourErpIn').value=''; paintTourErp();
  $('#tourErpModal').hidden=false; setTimeout(()=>$('#tourErpIn').focus(),0);
}
const closeTourErp = () => { $('#tourErpModal').hidden=true; tourErpTask=''; };
$('#tourErpIn').addEventListener('input', paintTourErp);
$('#tourErpX').onclick=closeTourErp;
$('#tourErpModal').addEventListener('mousedown', e=>{ if(e.target.id==='tourErpModal') closeTourErp(); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#tourErpModal').hidden){ e.preventDefault(); closeTourErp(); } });
// how = 'ok'(그대로 확인 · 완료) · 'fill'(예약의 사전답사 칸을 전산대로 + 완료) · 'keep'(예약 그대로 · 세부 과업 「전산 고치기」 · 과업은 열린 채)
const tourPasted = t => !!(t && t.erpAt && t.erpAt >= String(t.visitAt||''));   // 이번에 열린 뒤 전산 내역을 붙여 넣었나 (고객이 다시 내서 열리면 다시 붙여 넣어야)
function takeTourErp(how){
  const text=$('#tourErpIn').value.trim(), t=tasks.find(x=>x.id===tourErpTask && !x.removed); if(!text || !t){ closeTourErp(); return; }
  const rows=tourErpRows(text), D=rows.filter(r=>r.st==='diff'), diff=D.map(r=>r.label), now=new Date().toISOString(), who=actName()||'';
  t.erpText=text.slice(0, 20000); t.erpAt=now; t.erpBy=who; t.erpDiff=diff;
  t.xsubs=(t.xsubs||[]).filter(x=>!/^e:/.test(String(x.id)) || x.done);   // 지난번 「전산 고치기」 세부 과업 중 안 끝낸 것은 새 대조로 바꿈
  if(how==='fill'){ const o=tourParse(rec.tour);
    D.forEach(r=>{ if(r.k==='date') o.date=tourYmd(r.raw); else if(r.k==='time') o.time=tourHm(r.raw); else if(r.k==='people') o.people=tourNum(r.raw)+'명'; else if(r.k==='phone') o.phone=r.raw; });
    setTour(tourJoin(o)); }
  if(how==='keep' && D.length){
    D.forEach(r=>t.xsubs.push({id:'e:'+r.k+':'+Date.now().toString(36), title:`전산 고치기 · ${r.label}: 예약 ${r.mine} / 전산 ${r.erp}`, done:false}));
    t.done=false; t.doneAt=''; delete t.manualDone; }
  else { t.done=true; t.doneAt=now; t.manualDone=1; t.doneBy=who;
    if(t.subs) Object.keys(t.subs).forEach(k=>{ t.subs[k]=true; }); (t.xsubs||[]).forEach(x=>{ x.done=true; }); }   // 맨 위 체크와 같게 세부 과제도
  closeTourErp(); startTimer(); renderTasks(); renderSide(); autoSave();
  toast(how==='keep' && D.length ? `세부 과업 「전산 고치기」 ${D.length}개를 넣었습니다 — 전산을 고친 뒤 체크하면 끝납니다.`
    : how==='fill' ? `예약의 사전답사 정보를 전산대로 고치고 끝냈습니다.` : diff.length ? `사전답사 전산 등록을 끝냈습니다 (다른 항목: ${diff.join(' · ')}).` : '사전답사 전산 등록을 끝냈습니다.', 3600);
}
$('#tourErpOk').onclick=()=>takeTourErp('ok');
$('#tourErpFill').onclick=()=>takeTourErp('fill');
$('#tourErpKeep').onclick=()=>takeTourErp('keep');
