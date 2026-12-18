// 고객 단체예약 신청 목록 (applies.html · 2026-12-18 초안 · 로그인한 직원만): 고객이 apply.html 로 넣은 신청(calls 의 callType 「단체신청」)을 보기만
// ===== 고객 단체예약 신청 목록 =====
//  읽기 = SY.list() 의 줄 가운데 callType 「단체신청」 · 내용은 history JSON {kind:'groupApply', d:{…}, items:[{src, name, menu, qty, stu, time, price, sprice, amt}] (가격 · 금액 = 고객 화면이 품목 관리 가격으로 셈한 예상 값), status, log}
//  줄을 누르면 신청 내용(예약 정보 · 품목 · 기타 요청) 창 · 단체예약으로 옮기기 · 처리 표시 · 알림은 다음 단계
(function(){
  const $ = id => document.getElementById(id), esc = SY.esc;
  const user = SY.user() || {}; $('me').innerHTML = user.name ? `👤 <b>${esc(user.name)}</b>` : '';
  const TYPE = '단체신청';
  let rows = [];
  const hOf = r => { try{ return JSON.parse(r.history||'{}') || {}; }catch(_){ return {}; } };
  const when = s => { const d=new Date(s); return isNaN(d) ? '' : `${SY.ymd(d).slice(5).replace('-','/')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };
  const won = n => n ? Number(n).toLocaleString('ko-KR')+'원' : '';
  const dateTxt = (r, d) => d.dateTbd ? '미정' : SY.dateDisp(r.date);
  const pplTxt = (r, d) => d.peopleTbd ? '미정' : `${r.people}명`;
  const totOf = h => (h.items||[]).reduce((s,it)=>s+(+it.amt||0), 0);
  function paint(){
    $('sum').textContent = rows.length ? `${rows.length}건` : '';
    $('body').innerHTML = rows.length ? rows.map(r=>{ const h=hOf(r), d=h.d||{}, n=(h.items||[]).length, tot=totOf(h);
      return `<tr data-id="${esc(r.id)}" tabindex="0"><td>${esc(when(r.saved))}</td><td>${esc(dateTxt(r,d))}</td><td><b>${esc(r.org)}</b></td><td>${esc(r.contact)}</td><td>${esc(r.phone)}</td><td class="num">${esc(pplTxt(r,d))}${+d.stu ? ` (학생 ${esc(d.stu)})` : ''}${d.pchg ? ' · 변경 가능' : ''}</td><td>${esc(d.tinTbd ? '미정' : r.tin)}</td><td>${esc(r.vehicle)}</td><td>${esc(r.pay)}</td><td class="num">${n ? n+'개' : ''}${tot ? ' · '+won(tot) : ''}</td></tr>`; }).join('')
      : '<tr><td colspan="10" class="apl-none">신청이 없습니다</td></tr>';
  }
  function openDet(id){ const r=rows.find(x=>x.id===id); if(!r) return; const h=hOf(r), d=h.d||{}, tot=totOf(h);
    const kv=(k,v)=>v ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '';
    $('detTitle').textContent = `${r.org} · ${dateTxt(r,d)}`;
    $('detBox').innerHTML = `<dl class="apl-dl">${kv('단체명', r.org)}${kv('담당자', r.contact)}${kv('연락처', r.phone)}${kv('이메일', r.email)}${kv('방문일', dateTxt(r,d))}${kv('관람 인원', pplTxt(r,d)+(+d.stu ? ` (성인 ${r.people-d.stu} · 학생 ${d.stu})` : '')+(d.pchg ? ' · 인원이 바뀔 수 있음' : ''))}${kv('입장 시각', d.tinTbd ? '미정' : r.tin)}${kv('차량', r.vehicle)}${kv('결제', r.pay)}${kv('신청', when(r.saved))}</dl>`
      + `<h3 class="apl-h3">원하는 품목</h3>` + ((h.items||[]).length ? `<div class="tw"><table class="apl-items"><thead><tr><th>품목</th><th>인원 · 수량</th><th>학생</th><th>가격</th><th>희망 시각</th><th>예상 금액</th></tr></thead><tbody>${h.items.map(it=>`<tr><td>${esc((it.name||it.src)+(it.menu ? ' · '+it.menu : ''))}<br><small class="apl-src">${esc(it.src)}</small></td><td class="num">${esc(it.qty)}</td><td class="num">${esc(it.stu||'')}</td><td class="num">${esc(won(it.price))}${+it.sprice ? `<br><small>학생 ${esc(won(it.sprice))}</small>` : ''}</td><td>${esc(it.time)}</td><td class="num">${esc(won(it.amt))}</td></tr>`).join('')}</tbody>${tot ? `<tfoot><tr><th colspan="5">예상 금액 (품목 관리 가격 · 할인 전)</th><td class="num"><b>${esc(won(tot))}</b></td></tr></tfoot>` : ''}</table></div>` : '<p class="apl-none">고른 품목이 없습니다</p>')
      + (r.memo ? `<h3 class="apl-h3">기타 문의</h3><p class="apl-memo">${esc(r.memo)}</p>` : '');
    $('detModal').hidden=false; $('detModal').querySelector('[role=dialog]').focus(); }
  const closeDet = () => { $('detModal').hidden=true; };
  $('detModal').querySelector('.win-x').onclick = closeDet;
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('detModal').hidden) closeDet(); });
  $('body').addEventListener('click', e=>{ const tr=e.target.closest('tr[data-id]'); if(tr) openDet(tr.dataset.id); });
  $('body').addEventListener('keydown', e=>{ const tr=e.target.closest('tr[data-id]'); if(tr && e.key==='Enter') openDet(tr.dataset.id); });
  const take = items => { rows=(items||[]).filter(r=>r && r.callType===TYPE && !r.deleted).sort((a,b)=>String(b.saved).localeCompare(String(a.saved))); paint(); };
  $('body').innerHTML = SY.skel ? SY.skel('table', 4, {cols:10}) : '';
  SY.listCached().then(c=>{ if(c && !rows.length) take(c); }).catch(()=>{});
  SY.list().then(j=>take(j && j.items)).catch(()=>{ if(!rows.length) $('body').innerHTML='<tr><td colspan="10" class="apl-none">목록을 불러오지 못했습니다</td></tr>'; });
  if(SY.live && SY.live.onRev) SY.live.onRev(()=>SY.list().then(j=>take(j && j.items)).catch(()=>{}));
})();
