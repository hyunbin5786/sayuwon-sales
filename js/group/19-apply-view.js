// ▣ js/group/19-apply-view.js — 고객 신청서 보기: 고객이 apply.html 로 보낸 단체예약 신청서를 그 예약에서 그대로 (2026-12-18 · 2026-12-19 부터 문서 허브 ① 창 안에 · 21-doc-hub.js)
// ===== 고객 신청서 (2026-12-18 운영팀 「단체예약에는 처음 고객님이 입력한 단체예약 신청서도 볼 수 있게 · 텍스트 복사 버튼 옆에」) =====
//  고객이 신청하면 서버(grpApplyAdd)가 두 줄을 만듦: 신청서(callType 「단체신청」 · history {kind:'groupApply', d, items, gid}) + 단체 예약(예약상담 · id = gid)
//  → 지금 연 예약의 id 가 어느 신청서의 gid 이면 그 신청서를 보기만 (예전 「텍스트 복사」 옆 「고객 신청서」 단추는 2026-12-19 문서 허브 「단체예약 신청서」로 옮김 · 여러 번 내면 마지막 것)
//  renderHist(08-history-save.js) 가 예약을 열 때 · 새 통화 때마다 gaPaint 를 부름 — 이 파일보다 먼저 불릴 수 있어 함수 안에서만 이름을 찾음
function gaFind(id){
  if(!id || typeof cache==='undefined') return null;
  let out=null;
  for(const r of (cache||[])){
    if(!r || r.deleted || r.callType!=='단체신청') continue;
    let h=null; try{ h=JSON.parse(r.history||'{}'); }catch(_){}
    if(h && h.kind==='groupApply' && h.gid===id && (!out || String(r.saved||'')>String(out.r.saved||''))) out={r, h};
  }
  return out;
}
function gaPaint(){ if(typeof gdPaint==='function') gdPaint(); }   // 문서 허브 상태 (21-doc-hub.js)
//  신청서 보기 HTML (문서 허브 「단체예약 신청서」 창 · 21-doc-hub.js gdOpen)
function gaHTML(f){
  const {r, h}=f, d=h.d||{}, items=h.items||[], e=SY.esc;
  const won = n => +n ? Number(n).toLocaleString('ko-KR')+'원' : '';
  const when = s => { const x=new Date(s); return isNaN(x) ? '' : `${SY.dateDisp(SY.ymd(x))} ${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`; };
  //  미정 + 고객이 먼저 적은 값 = 「14:00 · 미정」 (2026-12-19 · 서버 api 77 부터 값도 함께 옴 · 예전 신청서는 「미정」 만)
  const tb = (on, v) => on ? (v ? `${v} · 미정` : '미정') : v;
  const ppl0 = +r.people ? `${r.people}명${+d.stu ? ` (성인 ${(+r.people||0)-(+d.stu||0)} · 학생 ${d.stu})` : ''}` : '';
  const ppl = tb(d.peopleTbd, ppl0);
  const kv = (k, v) => v ? `<dt>${k}</dt><dd>${e(v)}</dd>` : '';
  const tot = items.reduce((s,it)=>s+(+it.amt||0), 0);
  return `<dl class="ga-dl">${kv('신청', when(r.saved))}${kv('단체명', r.org)}${kv('담당자', r.contact)}${kv('연락처', r.phone)}${kv('이메일', r.email)}`
    + `${kv('방문일', tb(d.dateTbd, r.date ? SY.dateDisp(r.date) : ''))}${kv('입장 시각', tb(d.tinTbd, r.tin))}${kv('관람 인원', ppl+(d.pchg ? ' · 인원이 바뀔 수 있음' : ''))}${kv('할인 대상', Object.entries(d.sp||{}).map(([k,n])=>`${(typeof SPECIAL!=='undefined' && (SPECIAL.find(s=>s.k===k)||{}).short)||k} ${n}명${(d.spStu||{})[k] ? ` (성인 ${n-d.spStu[k]} · 학생 ${d.spStu[k]})` : ''}`).join(' · '))}${kv('제휴 기업', d.promo ? `${d.promo.name} · 코드 ${d.promo.code} · ${d.promo.n}명${d.promo.s ? ` (성인 ${d.promo.n-d.promo.s} · 학생 ${d.promo.s})` : ''}` : '')}`
    + `${kv('차량', d.vtype==='혼합' && d.vn && !/\(/.test(r.vehicle||'') ? `혼합 ${d.vn}대` : d.vGuess ? `${d.vGuess} · 미정` : r.vehicle)}${kv('결제 방법', [d.pGuess ? `${d.pGuess} · 미정` : r.pay, d.onsite && '현장 재결제 있음', d.taxDate && '세금계산서 발행일 '+SY.dateDisp(d.taxDate), d.tbdDate && '답변일 '+SY.dateDisp(d.tbdDate)].filter(Boolean).join(' · '))}</dl>`
    + `<h3 class="ga-h3">원하는 품목</h3>`
    + (items.length ? `<div class="ga-tw"><table class="ga-items"><thead><tr><th>품목</th><th class="num">인원 · 수량</th><th class="num">학생</th><th class="num">가격</th><th>희망 시각</th><th class="num">예상 금액</th></tr></thead><tbody>`
      + items.map(it=>`<tr><td>${e((it.name||it.src)+(it.menu ? ' · '+it.menu : ''))}<br><small class="ga-src">${e(it.src)}</small></td><td class="num">${e(it.qty||'')}</td><td class="num">${e(it.stu||'')}</td>`
        + `<td class="num">${e(won(it.price))}${+it.sprice ? `<br><small>학생 ${e(won(it.sprice))}</small>` : ''}</td><td>${e(it.time || (it.ttbd ? '미정' : ''))}</td><td class="num">${e(won(it.amt))}${it.dc ? `<br><small>${e(it.dc)}</small>` : ''}</td></tr>`).join('')
      + `</tbody>${tot ? `<tfoot><tr><th colspan="5">${items.some(it=>it.dc) ? '예상 금액 (할인 포함)' : '예상 금액 (품목 관리 가격)'}</th><td class="num"><b>${e(won(tot))}</b></td></tr></tfoot>` : ''}</table></div>`
      : '<p class="ga-none">고른 품목이 없습니다</p>')
    + `<h3 class="ga-h3">기타 문의</h3>` + (r.memo ? `<p class="ga-memo">${e(r.memo)}</p>` : '<p class="ga-none">없음</p>');
}
