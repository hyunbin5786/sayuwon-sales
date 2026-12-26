// ▣ js/naver/04-final.js — 최종 인원: 1단계 명단 + 환불 결과 합치기(computeFinal) · 최종 표 그리기 · 내려받기 글
/* ---------- 최종 인원 (1단계 명단 + 환불 결과) ---------- */
function computeFinal(){
  const src = state.rows;
  const refunds = state.manual ? [] : state.refunds; // 오류 모드면 환불 반영 없이 1단계 표 그대로
  const matched = new Map(); // 환불 index → 맞춰진 최종 행
  // 1단계에서 확인된 예약만 검증: 전액환불(이미 취소된 예약)은 보지 않고 부분취소만 반영
  const usable = (f, i) => !matched.has(i) && f.kind === 'partial';
  const hasBookingCol = refunds.some(f => f.bookingNo);
  state.final = src.map(r => {
    const out = { ...r, origAdult: r.adult, origStudent: r.student, status: 'ok', memo: '' };
    const pd = digits(r.phone), bn = digits(r.bookingNo);
    // 엑셀 기준 점검 (부분취소 계산 전에 원래 인원부터 바로잡음)
    const ex = !state.manual && bn && state.excel?.get(bn);
    if (ex) { const fixes = checkAgainstExcel(out, ex); if (fixes.length) out.inputErr = fixes; }
    let ri;
    if (bn && hasBookingCol) {
      // 예매번호가 양쪽에 있으면 예매번호로만 맞춤 (이름이 같은 다른 예약과 섞이지 않도록)
      ri = refunds.findIndex((f, i) => usable(f, i) && f.bookingNo === bn);
    } else {
      ri = refunds.findIndex((f, i) => usable(f, i) && pd && digits(f.phone) === pd);
      if (ri < 0) ri = refunds.findIndex((f, i) => usable(f, i) && f.name && f.name === r.name);
    }
    if (ri >= 0) matched.set(ri, out);
    return out;
  });
  refunds.forEach((f, i) => resolveRefund(f, matched.get(i)));
  for (const [i, out] of matched) {
    const f = refunds[i];
    if (f.kind === 'full') { out.status = 'full'; out.adult = 0; out.student = 0; out.memo = '전액환불'; continue; }
    if (!f.sols.length) { out.status = 'warn'; out.memo = '환불금액에 맞는 인원 조합 없음'; continue; }
    const s = f.sols[f.solIdx];
    out.adult -= s.a; out.student -= s.s;
    out.status = f.sols.length > 1 ? 'warn' : 'partial';
    out.memo = changeText(out.origAdult, out.origStudent, s);
    if (f.sols.length > 1) out.refIdx = i; // 가능한 조합이 여러 개면 표에서 고르게 함
  }
  // 최종 인원 표에서 직접 고친 값은 다시 계산해도 유지
  state.final.forEach((out, i) => { if (state.finalEdits[i]) { Object.assign(out, state.finalEdits[i]); out.edited = true; } });
  state.unmatched = refunds.filter((_, i) => !matched.has(i));
  renderFinal();
}

const COLS3 = [['slot','분류'],['name','예매자'],['phone','전화번호'],['adult','성인'],['student','학생']];
function renderFinal(){
  const refunds = state.refunds, unmatched = state.manual ? [] : (state.unmatched || []);
  if (!state.rows.length) {
    $('res3').style.display = '';
    $('stat3').innerHTML = ''; $('tbl3').innerHTML = '<div class="empty">명단이 비어 있습니다. 1단계에서 텍스트로 명단을 만들거나 네이버 예약자관리 엑셀을 넣어 주세요.</div>';
    $('unmatched3').innerHTML = ''; $('out3').value = '';
    return;
  }
  $('res3').style.display = '';
  const live = state.final.filter(r => r.status !== 'full');
  const sum = (rows, k) => rows.reduce((s,r)=>s+r[k],0);
  // 1단계와 같이 09~18 → 13~18 순서, 작업 날짜 요금의 두 관람권은 0명이어도 표시
  const dayName = state.dayType === 'weekend' ? '주말/공휴일' : '평일';
  const slots = [...new Set([`네이버 ${dayName} 관람(09:00~18:00)`, `네이버 ${dayName} 관람(13:00~18:00)`, ...live.map(r => r.slot)])]
    .sort((a, b) => (slotPart(a) === 'am' ? 0 : 1) - (slotPart(b) === 'am' ? 0 : 1));
  const bySlot = s => live.filter(r => r.slot === s);
  // 관람권별 방문 인원(합계 + 성인·학생)과 전체 총 방문 인원. 관람권 칸을 누르면 그 관람권만 보기 (총 방문 인원 = 전체)
  if (state.filter3 && !slots.includes(state.filter3)) state.filter3 = null;
  const box = (key, label, value) => {
    const on = key === null ? !state.filter3 : state.filter3 === key;
    return `<button type="button" class="stat" data-slot3="${esc(key ?? '')}" style="cursor:pointer;text-align:left;font:inherit;color:inherit;border:2px solid ${on ? 'var(--pine)' : 'transparent'}"><b>${value}</b><span>${label}</span></button>`;
  };
  $('stat3').innerHTML = [
    ...slots.map(s => { const n = sum(bySlot(s),'adult') + sum(bySlot(s),'student'), cap = capacity[slotPart(s)];
      return box(s, `${slotShort(s, slots)} · 성인 ${sum(bySlot(s),'adult')} / 학생 ${sum(bySlot(s),'student')}`, n > cap ? `<span style="color:var(--red)">${n}명 · 최대 ${cap}명 초과</span>` : `${n}명`); }),
    box(null, `총 방문 인원 · 성인 ${sum(live,'adult')} / 학생 ${sum(live,'student')}`, sum(live,'adult') + sum(live,'student') + '명'),
    `<div class="stat"><b>${state.final.filter(r=>r.status==='partial'||r.status==='warn').length}건</b><span>부분취소 반영</span></div>`,
    `<div class="stat"><b style="color:var(--red)">${state.final.filter(r=>r.inputErr).length}건</b><span>입력오류 (엑셀 기준 점검)</span></div>`,
  ].join('');
  $('stat3').querySelectorAll('[data-slot3]').forEach(b => b.onclick = () => {
    const k = b.dataset.slot3 || null;
    state.filter3 = (k === null || state.filter3 === k) ? null : k;
    renderFinal();
  });
  // 표에 보일 행: 전액환불 제외 → 관람권 필터 → 인원 정렬 (i는 state.final의 원래 위치)
  // 기본 순서(정렬 버튼을 안 눌렀을 때): 부분취소 → 확인 필요 → 미환불, 같은 상태끼리는 입력 순서
  // 입력오류가 있는 줄을 가장 위에, 그다음 부분취소 → 확인 필요 → 미환불
  const statusRank = { partial: 0, warn: 1, ok: 2 };
  const rank = r => (r.inputErr ? 0 : 1) * 10 + (statusRank[r.status] ?? 3);
  const base = state.final.map((r, i) => ({ r, i })).filter(({ r }) => r.status !== 'full' && (!state.filter3 || r.slot === state.filter3))
    .sort((a, b) => rank(a.r) - rank(b.r));
  const view = sortRows(base, state.sort3, x => x.r);
  const tag = { ok:['미환불','ok'], full:['제외','bad'], partial:['부분취소','yellow'], warn:['확인 필요','bad'] };
  const cell = (r, i, k) => `<td contenteditable data-i="${i}" data-k="${k}" class="${k==='adult'||k==='student'?'num':''}">${esc(r[k])}</td>`;
  $('tbl3').innerHTML = (state.manual
      ? `<p class="hint" style="margin:10px 0 0"><span class="tag bad">텍스트 명단 그대로</span> 엑셀 없이 텍스트로 정리한 명단을 그대로 불러왔습니다. 환불·취소 인원을 표에서 직접 고쳐 주세요. 엑셀을 넣으면 환불이 자동으로 반영됩니다.</p>`
      : ``) + `
    <div class="tbl-wrap"><table><thead><tr>${COLS3.map(([k, l]) => `<th class="${k==='adult'||k==='student'?'num':''}">${l}${SORT_KEYS.includes(k) ? sortBtn(state.sort3, k) : ''}</th>`).join('')}<th class="num">합계${sortBtn(state.sort3, 'total')}</th><th>실방문자</th><th>상태</th></tr></thead><tbody>${
    view.length ? view.map(({ r, i }) => `<tr>${COLS3.map(([k]) => cell(r, i, k)).join('')}
      <td class="num">${r.adult + r.student}</td>${cell(r, i, 'note')}
      <td class="st3">${r.inputErr ? `<span class="tag bad">입력오류</span> <span class="hint" style="color:var(--red)">엑셀 기준 수정: ${esc(r.inputErr.join(', '))}</span><br>` : ''}<span class="tag ${tag[r.status][1]}">${tag[r.status][0]}</span> ${r.refIdx !== undefined && !r.edited
        ? `<select class="sy-sel" data-sol="${r.refIdx}">${refunds[r.refIdx].sols.map((s,j) => `<option value="${j}" ${refunds[r.refIdx].solIdx===j?'selected':''}>${changeText(r.origAdult, r.origStudent, s)}</option>`).join('')}</select>`
        : `<span class="hint">${esc([r.memo, r.edited ? '직접 수정함' : ''].filter(Boolean).join(' · '))}</span>`}</td></tr>`).join('')
      : `<tr><td colspan="8" class="empty">이 관람권 예약이 없습니다.</td></tr>`
  }</tbody></table></div>`;
  $('tbl3').querySelectorAll('[data-sort]').forEach(b => b.onclick = () => { state.sort3 = nextSort(state.sort3, b.dataset.sort); renderFinal(); });
  $('tbl3').querySelectorAll('select[data-sol]').forEach(s => s.onchange = () => {
    refunds[s.dataset.sol].solIdx = Number(s.value);
    computeFinal();
  });
  $('tbl3').querySelectorAll('td[contenteditable]').forEach(td => td.onblur = () => {
    const i = Number(td.dataset.i), k = td.dataset.k, r = state.final[i];
    const v = (k === 'adult' || k === 'student') ? num(td.textContent) : td.textContent.trim();
    if (v === r[k]) return;
    r[k] = v; r.edited = true;
    (state.finalEdits[i] ||= {})[k] = v;
    renderFinal();
  });
  // 1단계 명단에 없는 예약의 환불은 관심 대상이 아니므로 따로 표시하지 않음
  $('unmatched3').innerHTML = '';
  $('out3').value = toLines([['분류','예매자','전화번호','성인수','학생수','실방문자']].concat(view.map(({ r }) => [r.slot, r.name, r.phone, r.adult, r.student, r.note])), ',');
}

