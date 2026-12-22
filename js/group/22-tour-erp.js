// ▣ js/group/22-tour-erp.js — 「사전답사 전산에 등록하기」 과업: 체크하면 전산 내역 붙여넣기 창 · 사전답사 신청 내용과 나란히 견줌 · 「확인」 = 과업 완료 + 붙인 글을 과업에 저장
// 2026-12-22 운영팀 「사전답사 전산에 등록하는 거는 누르면 전산 내역 붙여넣기로 해서 한번 확인할 수 있도록」
//  단체 「전산 예약」(js/group/11-erp-paste.js askErpForTask)과 같은 흐름 — 다만 예약 칸은 고치지 않음(사전답사는 예약 내역 · 금액과 상관없음)
//  견주는 것: 방문일 · 입장 시각 · 인원 · 단체명 · 연락처 (전산 글에서 읽은 것만 · 못 읽은 것은 「읽지 못함」)
//  다른 점이 있어도 「확인」으로 끝낼 수 있음(막지 않음 · 다른 줄만 눈에 띄게) · 읽은 값이 하나도 없어도 붙인 글을 눈으로 보고 끝냄
//  저장: 과업 t.erpText(붙인 글) · t.erpAt · t.erpBy · t.erpDiff(다른 항목 이름) — calls 의 data(history 의 tasks) 안 · 수정 기록 「[과업] … 전산 내역 붙여넣음」(snap 의 terp:)
//  다시 열린 과업(고객이 사전답사를 고쳐 다시 냄 · tourReopen)도 체크하면 다시 붙여 넣음 — 지난 글은 새 글로 바뀜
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
    ['방문일', T.date && tourYmd(T.date), E.date, (a,b)=>a===b, v=>dateLabel(v)],
    ['입장 시각', T.time && tourHm(T.time), E.time, (a,b)=>a===b],
    ['인원', tourNum(T.people), tourNum(E.people), (a,b)=>a===b, v=>v+'명'],
    ['단체명', String(rec.org||'').trim(), E.org, (a,b)=>{ const x=tourKey(a), y=tourKey(b); return !!x && !!y && (x.includes(y) || y.includes(x)); }],
    ['연락처', T.phone, E.phone, (a,b)=>phoneOf(a)===phoneOf(b)] ];
  return R.map(([label, a, b, same, show])=>{ const f=v=>v ? (show ? show(v) : v) : '';
    return {label, mine:f(a), erp:f(b), st: !b ? 'noerp' : !a ? 'nomine' : same(a,b) ? 'same' : 'diff'}; });
}
const TOUR_ST = {same:'같음', diff:'다름', noerp:'읽지 못함', nomine:'신청에 없음'};
let tourErpTask='';
function paintTourErp(){
  const text=$('#tourErpIn').value, box=$('#tourErpCmp'); if(!box) return;
  $('#tourErpOk').disabled = !text.trim();
  if(!text.trim()){ box.innerHTML=''; $('#tourErpMsg').textContent=''; return; }
  const rows=tourErpRows(text), read=rows.some(r=>r.st!=='noerp'), nd=rows.filter(r=>r.st==='diff').length;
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
$('#tourErpOk').onclick=()=>{
  const text=$('#tourErpIn').value.trim(), t=tasks.find(x=>x.id===tourErpTask && !x.removed); if(!text || !t){ closeTourErp(); return; }
  const diff=tourErpRows(text).filter(r=>r.st==='diff').map(r=>r.label), now=new Date().toISOString();
  t.erpText=text.slice(0, 20000); t.erpAt=now; t.erpBy=actName()||''; t.erpDiff=diff;
  t.done=true; t.doneAt=now; t.manualDone=1; t.doneBy=actName()||'';
  if(t.subs) Object.keys(t.subs).forEach(k=>{ t.subs[k]=true; }); (t.xsubs||[]).forEach(x=>{ x.done=true; });   // 맨 위 체크와 같게 세부 과제도
  closeTourErp(); startTimer(); renderTasks(); renderSide(); autoSave();
  toast(diff.length ? `사전답사 전산 등록을 끝냈습니다 (다른 항목: ${diff.join(' · ')}).` : '사전답사 전산 등록을 끝냈습니다.', 3200);
};
