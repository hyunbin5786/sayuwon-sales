// ▣ js/group/19-apply-view.js — 「고객 신청서」 단추 · 창: 고객이 apply.html 로 보낸 단체예약 신청서를 그 예약에서 그대로 보기 (2026-12-18)
// ===== 고객 신청서 (2026-12-18 운영팀 「단체예약에는 처음 고객님이 입력한 단체예약 신청서도 볼 수 있게 · 텍스트 복사 버튼 옆에」) =====
//  고객이 신청하면 서버(grpApplyAdd)가 두 줄을 만듦: 신청서(callType 「단체신청」 · history {kind:'groupApply', d, items, gid}) + 단체 예약(예약상담 · id = gid)
//  → 지금 연 예약의 id 가 어느 신청서의 gid 이면 「텍스트 복사」 옆에 「고객 신청서」 단추가 보이고, 누르면 신청서를 보기만 하는 창
//  renderHist(08-history-save.js) 가 예약을 열 때 · 새 통화 때마다 gaPaint 를 부름 — 이 파일보다 먼저 불릴 수 있어 함수 안에서만 이름을 찾음
function gaFind(id){
  if(!id || typeof cache==='undefined') return null;
  for(const r of (cache||[])){
    if(!r || r.deleted || r.callType!=='단체신청') continue;
    let h=null; try{ h=JSON.parse(r.history||'{}'); }catch(_){}
    if(h && h.kind==='groupApply' && h.gid===id) return {r, h};
  }
  return null;
}
function gaPaint(){
  const b=document.getElementById('gaBtn'); if(!b) return;
  b.hidden = !gaFind(typeof editingId==='undefined' ? '' : editingId);
}
function gaOpen(){
  const f=gaFind(editingId); if(!f) return;
  const {r, h}=f, d=h.d||{}, items=h.items||[], e=SY.esc;
  const won = n => +n ? Number(n).toLocaleString('ko-KR')+'원' : '';
  const when = s => { const x=new Date(s); return isNaN(x) ? '' : `${SY.dateDisp(SY.ymd(x))} ${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`; };
  const ppl = d.peopleTbd ? '미정' : `${r.people}명${+d.stu ? ` (성인 ${(+r.people||0)-(+d.stu||0)} · 학생 ${d.stu})` : ''}`;
  const kv = (k, v) => v ? `<dt>${k}</dt><dd>${e(v)}</dd>` : '';
  const tot = items.reduce((s,it)=>s+(+it.amt||0), 0);
  document.getElementById('gaBox').innerHTML =
    `<dl class="ga-dl">${kv('신청', when(r.saved))}${kv('단체명', r.org)}${kv('담당자', r.contact)}${kv('연락처', r.phone)}${kv('이메일', r.email)}`
    + `${kv('방문일', d.dateTbd ? '미정' : SY.dateDisp(r.date))}${kv('입장 시각', d.tinTbd ? '미정' : r.tin)}${kv('관람 인원', ppl+(d.pchg ? ' · 인원이 바뀔 수 있음' : ''))}${kv('할인 대상', Object.entries(d.sp||{}).map(([k,n])=>`${(typeof SPECIAL!=='undefined' && (SPECIAL.find(s=>s.k===k)||{}).short)||k} ${n}명${(d.spStu||{})[k] ? ` (성인 ${n-d.spStu[k]} · 학생 ${d.spStu[k]})` : ''}`).join(' · '))}${kv('제휴 기업', d.promo ? `${d.promo.name} · 코드 ${d.promo.code} · ${d.promo.n}명${d.promo.s ? ` (성인 ${d.promo.n-d.promo.s} · 학생 ${d.promo.s})` : ''}` : '')}`
    + `${kv('차량', d.vtype==='혼합' && d.vn && !/\(/.test(r.vehicle||'') ? `혼합 ${d.vn}대` : r.vehicle)}${kv('결제 방법', [r.pay, d.onsite && '현장 재결제 있음', d.taxDate && '세금계산서 발행일 '+SY.dateDisp(d.taxDate), d.tbdDate && '답변일 '+SY.dateDisp(d.tbdDate)].filter(Boolean).join(' · '))}</dl>`
    + `<h3 class="ga-h3">원하는 품목</h3>`
    + (items.length ? `<div class="ga-tw"><table class="ga-items"><thead><tr><th>품목</th><th class="num">인원 · 수량</th><th class="num">학생</th><th class="num">가격</th><th>희망 시각</th><th class="num">예상 금액</th></tr></thead><tbody>`
      + items.map(it=>`<tr><td>${e((it.name||it.src)+(it.menu ? ' · '+it.menu : ''))}<br><small class="ga-src">${e(it.src)}</small></td><td class="num">${e(it.qty||'')}</td><td class="num">${e(it.stu||'')}</td>`
        + `<td class="num">${e(won(it.price))}${+it.sprice ? `<br><small>학생 ${e(won(it.sprice))}</small>` : ''}</td><td>${e(it.time || (it.ttbd ? '미정' : ''))}</td><td class="num">${e(won(it.amt))}${it.dc ? `<br><small>${e(it.dc)}</small>` : ''}</td></tr>`).join('')
      + `</tbody>${tot ? `<tfoot><tr><th colspan="5">${items.some(it=>it.dc) ? '예상 금액 (할인 포함)' : '예상 금액 (품목 관리 가격)'}</th><td class="num"><b>${e(won(tot))}</b></td></tr></tfoot>` : ''}</table></div>`
      : '<p class="ga-none">고른 품목이 없습니다</p>')
    + `<h3 class="ga-h3">기타 문의</h3>` + (r.memo ? `<p class="ga-memo">${e(r.memo)}</p>` : '<p class="ga-none">없음</p>');
  const m=document.getElementById('gaModal'); m.hidden=false; m.querySelector('[role=dialog]').focus();
}
{ const close = () => { document.getElementById('gaModal').hidden=true; };
  document.getElementById('gaBtn').onclick = gaOpen;
  document.getElementById('gaClose').onclick = close;
  document.addEventListener('keydown', ev=>{ if(ev.key==='Escape' && !document.getElementById('gaModal').hidden) close(); });
  gaPaint(); }
