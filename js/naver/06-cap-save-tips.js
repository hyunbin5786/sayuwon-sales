// ▣ js/naver/06-cap-save-tips.js — 관람권별 최대 인원(오전권 · 오후권) · 3단계로 갈 때 초과 점검 · 저장하기(칸 확정) · 단추 설명 말풍선
/* ---------- 관람권별 최대 인원 (기본 오전권·오후권 각 50명, 바꾸면 이 컴퓨터의 기본값이 됨) ---------- */
const CAP_KEY = 'sayuwon.capacity', DEFAULT_CAP = { am: 50, pm: 50 };
let capacity = (() => { try { const c = JSON.parse(localStorage.getItem(CAP_KEY)); if (c?.am > 0 && c?.pm > 0) return c; } catch {} return { ...DEFAULT_CAP }; })();
function saveCapacity(next){
  capacity = next;
  try { localStorage.setItem(CAP_KEY, JSON.stringify(capacity)); } catch {}
  renderCap();
  if (state.final.length) renderFinal();
}
function renderCap(){ document.querySelectorAll('[data-cap]').forEach(i => i.value = capacity[i.dataset.cap]); $('capSave').classList.remove('dirty'); }
document.querySelectorAll('[data-cap]').forEach(i => i.oninput = () => $('capSave').classList.toggle('dirty', [...document.querySelectorAll('[data-cap]')].some(x => num(x.value) !== capacity[x.dataset.cap])));   // 저장 안 한 수정 = 노란 점 (헌법 여섯)
renderCap();
$('btnCap').onclick = () => { const box = $('cap2'), open = box.style.display === 'none'; box.style.display = open ? '' : 'none'; if (!open) renderCap(); };
$('capSave').onclick = () => {
  const next = { am: num(document.querySelector('[data-cap="am"]').value), pm: num(document.querySelector('[data-cap="pm"]').value) };
  if (!(next.am > 0 && next.pm > 0)) { toast('최대 인원을 1명 이상으로 입력해 주세요'); return; }
  if (next.am === capacity.am && next.pm === capacity.pm) return;
  askConfirm(`정말 변경하시겠습니까?\n\n오전권 ${capacity.am}명 → ${next.am}명\n오후권 ${capacity.pm}명 → ${next.pm}명\n\n저장하면 앞으로 이 인원이 기본값이 됩니다.`, '변경')
    .then(ok => { if (ok) { saveCapacity(next); toast('최대 인원을 저장했습니다'); } else renderCap(); });
};
// 2단계 최종 인원의 오전권·오후권 합계 (전액환불 제외)
function partTotals(){
  const t = { am: 0, pm: 0 };
  for (const r of state.final) if (r.status !== 'full') t[slotPart(r.slot)] += r.adult + r.student;
  return t;
}
const PART_NAME = { am: '오전권', pm: '오후권' };

// 3단계로 갈 때 최대 인원 초과 점검
function goStep3(){
  const t = partTotals(), over = ['am', 'pm'].filter(p => state.final.length && t[p] > capacity[p]);
  if (!over.length) { go(4); window.scrollTo(0, 0); return; }
  const wrap = document.createElement('div');
  wrap.className = 'modal';
  wrap.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true">
    <p style="margin:0 0 6px;font-weight:700;color:var(--red)">최대 인원을 넘었습니다</p>
    <p style="margin:0 0 14px">${over.map(p => `${PART_NAME[p]} 최종 인원 <b>${t[p]}명</b> (최대 ${capacity[p]}명)`).join('<br>')}<br><br>인원 입력이 잘못된 것인지 확인해 주세요.</p>
    <div data-step="cap" style="display:none;margin:0 0 14px">
      ${['am', 'pm'].map(p => `<label class="chk" style="margin-right:12px">${PART_NAME[p]} <input type="number" min="1" data-newcap="${p}" value="${Math.max(capacity[p], t[p])}" style="width:80px">명</label>`).join('')}
    </div>
    <div class="row" style="justify-content:flex-end;margin:0">
      <button class="btn" data-a="check">오류 점검</button><button class="btn primary" data-a="cap">최대 인원 수정</button>
    </div></div>`;
  const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  wrap.onclick = e => {
    if (e.target === wrap) return close();
    const a = e.target.dataset?.a;
    if (a === 'check') {
      // 2단계 표에서 직접 고치도록: 넘은 관람권만 보이게 하고 표로 이동
      close(); go(2);
      const slot = state.final.find(r => r.status !== 'full' && slotPart(r.slot) === over[0])?.slot;
      if (slot) { state.filter3 = slot; renderFinal(); }
      $('res3').scrollIntoView({ behavior: 'smooth' });
      toast(`${PART_NAME[over[0]]} 인원을 표에서 확인하고 고친 뒤 [저장하기]를 눌러 주세요`);
    } else if (a === 'cap') {
      const step = wrap.querySelector('[data-step="cap"]');
      if (step.style.display === 'none') { // 처음 누르면 입력칸을 보여 주고, 다시 누르면 저장 후 3단계로
        step.style.display = ''; e.target.textContent = '저장하고 3단계로'; step.querySelector('input').focus(); return;
      }
      const next = { am: num(wrap.querySelector('[data-newcap="am"]').value), pm: num(wrap.querySelector('[data-newcap="pm"]').value) };
      if (!(next.am > 0 && next.pm > 0)) { toast('최대 인원을 1명 이상으로 입력해 주세요'); return; }
      close(); saveCapacity(next); toast('최대 인원을 저장했습니다');
      go(4); window.scrollTo(0, 0);
    }
  };
  document.addEventListener('keydown', onKey);
  document.body.appendChild(wrap);
}

/* 저장하기: 고치던 칸을 확정하고(blur) 다시 계산해 다음 단계로 넘김. 칸을 고치면 바로 반영되는 기존 동작은 그대로 */
// 포커스가 빠지지 않아 반영이 안 된 칸이 있을 수 있으므로, 표의 모든 칸 글자를 직접 읽어서 반영
const cellValue = td => (td.dataset.k === 'adult' || td.dataset.k === 'student') ? num(td.textContent) : td.textContent.trim();
$('save1').onclick = () => {
  const rows = $('tbl1')._rows || [];
  $('tbl1').querySelectorAll('td[contenteditable]').forEach(td => { const r = rows[td.dataset.i]; if (r) r[td.dataset.k] = cellValue(td); });
  render1();
  toast(body2.length || state.manual ? '저장했습니다 · 2단계에 반영됨' : '저장했습니다');
};
$('save3').onclick = () => {
  $('tbl3').querySelectorAll('td[contenteditable]').forEach(td => {
    const i = Number(td.dataset.i), k = td.dataset.k, r = state.final[i], v = cellValue(td);
    if (r && v !== r[k]) { r[k] = v; r.edited = true; (state.finalEdits[i] ||= {})[k] = v; }
  });
  renderFinal();
  toast('저장했습니다 · 3·4단계에 반영됨');
};

/* ---------- 버튼 설명 말풍선 (마우스를 올리면 바로 표시) ---------- */
const TIPS = {
  btnReset: '입력한 텍스트·엑셀·결과를 모두 지우고 처음부터 시작',
  todayBack: '작업 날짜를 오늘로 되돌리기',
  btnParse: '붙여넣은 텍스트를 다시 정리 (붙여넣으면 자동으로 정리됨)',
  btnCheck: '엑셀을 다시 읽어 최종 인원 계산',
  btnManual: '1단계로 돌아가 네이버 예약 텍스트로 명단 만들기',
  btnColmap: '엑셀에서 어떤 열을 쓸지 직접 고르기',
  btnPrices: '관람권 가격 칸 열기/닫기',
  save1: '표에서 고친 내용을 저장 (최종 인원에 반영)',
  save3: '표에서 고친 내용을 저장하고 3·4단계에 반영',
  priceSave: '바꾼 가격을 저장 (앞으로 기본값이 됨)',
  priceReset: '처음 가격(50,000 / 45,000 / 69,000 / 62,000)으로 되돌리기',
  btnCap: '오전권·오후권 최대 인원 칸 열기/닫기',
  capSave: '바꾼 최대 인원을 저장 (앞으로 기본값이 됨)',
};
function tipFor(el){
  if (el.closest('#s5')) return ''; // 4단계는 말풍선 없이 버튼 모양(마우스 올림 효과)만
  if (el.id && TIPS[el.id]) return TIPS[el.id];
  const d = el.dataset;
  if (d.s) return { 1: '1단계 · 네이버 예약 텍스트로 명단 만들기', 2: '2단계 · 네이버 엑셀로 확인 → 최종 인원', 4: '3단계 · 일괄등록 명단', 5: '4단계 · 등록 누락 확인' }[d.s];
  if (d.go) return '다음 단계로 이동';
  if (d.copy) return '아래 내용을 클립보드에 복사';
  if (d.sort) return d.sort === 'name' ? '누를 때마다 ▲ 가나다순 → ▼ 가나다 역순 → ↕ 원래 순서' : '누를 때마다 ▲ 적은 인원부터 → ▼ 많은 인원부터 → ↕ 원래 순서';
  if (d.slot !== undefined || d.slot3 !== undefined) return (d.slot === '전체' || d.slot3 === '') ? '전체 예약 보기' : '이 관람권 예약만 보기 (다시 누르면 전체)';
  if (d.sol) return '환불금액에 맞는 인원 조합 중 실제 취소된 것을 고르기';
  if (el.id === 'drop2') return '클릭하거나 끌어다 놓아 엑셀 파일 넣기';
  if (el.matches('td[contenteditable]')) return '클릭해서 직접 고치기';
  return '';
}
const tipEl = Object.assign(document.createElement('div'), { id: 'tip' });
document.body.appendChild(tipEl);
const TIP_TARGETS = 'button, .drop, select[data-sol], input[data-key], td[contenteditable]';
document.addEventListener('mouseover', e => {
  const el = e.target.closest?.(TIP_TARGETS);
  const text = el && tipFor(el);
  if (!text) { tipEl.classList.remove('on'); return; }
  tipEl.textContent = text;
  const r = el.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  let top = r.bottom + 6; if (top + h > innerHeight - 4) top = r.top - h - 6; // 아래 공간이 없으면 위에
  tipEl.style.top = top + 'px';
  tipEl.style.left = Math.max(4, Math.min(innerWidth - w - 4, r.left + r.width / 2 - w / 2)) + 'px';
  tipEl.classList.add('on');
});
document.addEventListener('mouseout', e => { if (!e.relatedTarget?.closest?.(TIP_TARGETS)) tipEl.classList.remove('on'); });
document.addEventListener('scroll', () => tipEl.classList.remove('on'), true);
