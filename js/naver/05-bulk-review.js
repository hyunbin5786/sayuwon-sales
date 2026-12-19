// ▣ js/naver/05-bulk-review.js — 3단계 일괄등록(분류 · 인원이 같은 예약끼리 한 칸 · 복사 횟수) · 4단계 최종검토(누락 확인 체크)
/* ---------- 3단계: 일괄등록 (분류·인원이 같은 예약끼리 한 칸) ---------- */
// 칸마다 복사 버튼을 누른 횟수 (분류|성인|학생 기준이라 탭을 다시 열어도 유지)
const copyCount = key => {
  const c = (state.copies || {})[key] || 0;
  return `<span class="copycnt" style="font-size:var(--fs-14);font-weight:${c ? 700 : 400};color:${c ? 'var(--pine)' : 'var(--muted)'}">${c ? `복사 ${c}회` : '아직 복사 안 함'}</span>`;
};
function renderBulk(){
  // 2단계 최종 인원을 그대로 사용
  const src = state.final.filter(r => r.status !== 'full' && r.adult + r.student > 0);
  if (!src.length) {
    $('stat4').innerHTML = '';
    $('groups4').innerHTML = '<div class="card"><div class="empty">최종 인원이 없습니다. 1 · 2단계에서 최종 인원을 먼저 만들어 주세요.</div></div>';
    return;
  }
  // 대리예약(실방문자가 있는 예약)은 따로 입력하므로 일괄등록 칸에서 뺌
  // 대리예약도 일괄등록 칸에 예매자 이름·번호로 함께 넣고, 아래 표에서 따로 확인해 나중에 고침
  const proxies = src.filter(r => String(r.note || '').trim());
  const groups = new Map();
  for (const r of src) {
    const key = `${r.slot}|${r.adult}|${r.student}`;
    if (!groups.has(key)) groups.set(key, { key, slot: r.slot, adult: r.adult, student: r.student, rows: [] });
    groups.get(key).rows.push([r.name, fmtPhone(r.phone)]);
  }
  const list = [...groups.values()].sort((a, b) => String(a.slot).localeCompare(String(b.slot), 'ko') || a.adult - b.adult || a.student - b.student);
  $('stat4').innerHTML = '';

  // 1열 오전권(09:00 시작), 2열 오후권(13:00 시작)
  let n = 0;
  // 칸 제목은 핵심인 인원·건수를 크게. 분류명은 같은 열에 평일·주말이 섞였을 때만 작게 표시
  const box = (g, showSlot) => { const i = n++; return `
    <div class="card">
      <div style="font-size:var(--fs-17);font-weight:700;margin:0 0 8px">${[g.adult ? `성인 ${g.adult}` : '', g.student ? `학생 ${g.student}` : ''].filter(Boolean).join(' · ')} <span style="color:var(--pine)">· ${g.rows.length}건</span></div>
      ${showSlot ? `<p class="hint" style="margin:-4px 0 8px">${esc(g.slot)}</p>` : ''}
      <textarea class="out" id="bulk${i}" readonly style="min-height:${Math.min(60 + g.rows.length * 20, 240)}px">${esc(toLines(g.rows, ','))}</textarea>
      <div class="row" style="margin-bottom:0;align-items:center"><button class="btn" data-copy="bulk${i}" data-ckey="${esc(g.key)}">복사</button>${copyCount(g.key)}</div>
    </div>`; };
  // 열 제목 옆 인원: 그 관람권의 전체 방문 인원 (대리예약 포함)
  const count = part => {
    const rs = src.filter(r => slotPart(r.slot) === part), a = rs.reduce((s, r) => s + r.adult, 0), st = rs.reduce((s, r) => s + r.student, 0);
    return `<span class="hint" style="font-weight:400">(성인 ${a}명, 학생 ${st}명, 총 ${a + st}명)</span>`;
  };
  const col = (title, part) => {
    const gs = list.filter(g => slotPart(g.slot) === part);
    const mixed = new Set(gs.map(g => g.slot)).size > 1;
    return `<div><h3 style="margin:0 0 10px">${title} ${count(part)}</h3>${gs.length ? gs.map(g => box(g, mixed)).join('') : '<div class="card"><div class="empty">없음</div></div>'}</div>`;
  };
  $('groups4').innerHTML = `<div class="grid2">${col('오전권', 'am')}${col('오후권', 'pm')}</div>` +
    (proxies.length ? `<div class="card">
      <h2>대리예약 · 별도입력</h2>
      <div class="tbl-wrap"><table><thead><tr><th>#</th>${COLS1.map(([k, l]) => `<th class="${k==='adult'||k==='student'?'num':''}">${l}</th>`).join('')}</tr></thead><tbody>${
        proxies.map((r, i) => `<tr><td>${i + 1}</td>${COLS1.map(([k]) => `<td class="${k==='adult'||k==='student'?'num':''}">${esc(r[k])}</td>`).join('')}</tr>`).join('')
      }</tbody></table></div></div>` : '');
}
/* ---------- 4단계: 최종검토 (일괄등록 누락 확인용 체크) ---------- */
// 체크 상태는 예매번호(없으면 이름+전화번호)로 기억해서 2단계를 다시 계산해도 유지
const reviewKey = r => r.bookingNo || `${r.name}|${digits(r.phone)}`;
function renderReview(){
  const src = state.final.filter(r => r.status !== 'full' && r.adult + r.student > 0);
  if (!src.length) {
    $('stat5').innerHTML = '';
    $('tbl5').innerHTML = '<div class="empty">최종 인원이 없습니다. 1 · 2단계에서 최종 인원을 먼저 만들어 주세요.</div>';
    $('checkAll5').disabled = true;
    return;
  }
  state.checks ||= {};
  const done = src.filter(r => state.checks[reviewKey(r)]);
  const people = rows => rows.reduce((s, r) => s + r.adult + r.student, 0);
  // 오전권 / 오후권 / 전체 버튼: 누르면 그 관람권만 보면서 따로 체크 (각 버튼에 등록 진행 상황 표시)
  const isDone = r => !!state.checks[reviewKey(r)];
  // 건수가 아니라 인원(명) 기준으로 표시 (1단계 네모칸처럼 성인/학생도 함께)
  const partBtn = (key, label) => {
    const rs = key ? src.filter(r => slotPart(r.slot) === key) : src;
    const total = people(rs), done = people(rs.filter(isDone)), left = total - done;
    const a = rs.reduce((s, r) => s + r.adult, 0), st = rs.reduce((s, r) => s + r.student, 0);
    const on = (state.filter5 || null) === key;
    return `<button type="button" class="stat" data-part5="${key || ''}" style="cursor:pointer;text-align:left;font:inherit;color:inherit;min-width:170px;border:2px solid ${on ? 'var(--pine)' : 'transparent'}">
      <b>${label} · ${total}명</b><span>성인 ${a} / 학생 ${st}<br>등록 ${done}명 · 미등록 <b style="display:inline;font-size:inherit;color:${left ? 'var(--red)' : 'var(--pine)'}">${left}</b>명</span></button>`;
  };
  const view = state.filter5 ? src.filter(r => slotPart(r.slot) === state.filter5) : src;
  $('stat5').innerHTML = partBtn('am', '오전권') + partBtn('pm', '오후권') + partBtn(null, '전체');
  $('stat5').querySelectorAll('[data-part5]').forEach(b => b.onclick = () => { state.filter5 = b.dataset.part5 || null; renderReview(); });
  // 기본은 성인수 오름차순. 예매자·성인수·학생수 버튼으로 바꿀 수 있음
  if (state.sort5 === undefined) state.sort5 = { k: 'adult', dir: 'asc' };
  const rows = sortRows($('onlyTodo5').checked ? view.filter(r => !isDone(r)) : view, state.sort5);
  $('tbl5').innerHTML = rows.length ? `<div class="tbl-wrap"><table><thead><tr><th>#</th>${COLS1.map(([k, l]) => `<th class="${k==='adult'||k==='student'?'num':''}">${l}${SORT_KEYS.includes(k) ? sortBtn(state.sort5, k) : ''}</th>`).join('')}<th style="text-align:center">등록</th></tr></thead><tbody>${
    rows.map((r, i) => { const on = !!state.checks[reviewKey(r)]; return `<tr style="${on ? 'opacity:.55' : ''}"><td>${i + 1}</td>${COLS1.map(([k]) => `<td class="${k==='adult'||k==='student'?'num':''}">${esc(r[k])}</td>`).join('')}
      <td style="text-align:center"><input type="checkbox" data-key="${esc(reviewKey(r))}" ${on ? 'checked' : ''} style="width:18px;height:18px;cursor:pointer"></td></tr>`; }).join('')
  }</tbody></table></div>` : '<div class="empty">미등록 예약이 없습니다. 모두 등록되었습니다.</div>';
  $('tbl5').querySelectorAll('input[data-key]').forEach(c => c.onchange = () => { state.checks[c.dataset.key] = c.checked; renderReview(); });
  $('tbl5').querySelectorAll('[data-sort]').forEach(b => b.onclick = () => { state.sort5 = nextSort(state.sort5, b.dataset.sort); renderReview(); });
  // 전체 등록: 지금 보고 있는 관람권(오전권/오후권/전체)의 예약을 한 번에 체크. 모두 체크돼 있으면 전체 해제
  const partName = state.filter5 === 'am' ? '오전권 ' : state.filter5 === 'pm' ? '오후권 ' : '';
  const allDone = view.length > 0 && view.every(isDone);
  $('checkAll5').textContent = allDone ? `${partName}전체 해제` : `${partName}전체 등록`;
  $('checkAll5').className = allDone ? 'btn' : 'btn primary';
  $('checkAll5').disabled = !view.length;
  $('checkAll5').onclick = () => { for (const r of view) state.checks[reviewKey(r)] = !allDone; renderReview(); };
}
$('onlyTodo5').onchange = renderReview;

document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => b.dataset.go === '4' ? goStep3() : (go(b.dataset.go), window.scrollTo(0, 0)));

