// ▣ js/naver/01-base.js — 네이버 이관(naver.html)의 바탕: 작은 도구($ · esc · toast · 전화 · 금액) · 처음으로(리셋) · 확인 상자 · 단계 넘기기 · 작업 날짜(평일 / 주말) · 「네이버 예약 없음」 · 상품 → 분류(오전권 · 오후권)
// ===== 네이버 예약 → 사유원 전산 이관 (naver.html · 2026-11-19) — 원래 따로 있던 사이트를 옮겨 온 것이라 작은 도구($ · esc · toast)를 이 파일 안에 따로 둠. 엑셀 비밀번호 풀기 · 취소 조합 · 공휴일 · 기본 가격은 js/naverxl.js(예약 현황 공유와 같이 씀 · naver.html 이 이 파일보다 먼저 읽음) =====
/* ---------- 공통 ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const PHONE_RE = /(01[016789])[\s.\-]?(\d{3,4})[\s.\-]?(\d{4})/g;
const digits = s => String(s ?? '').replace(/\D/g, '');
const fmtPhone = s => { const d = digits(s); return d.length === 11 ? `${d.slice(0,3)}-${d.slice(3,7)}-${d.slice(7)}` : d.length === 10 ? `${d.slice(0,3)}-${d.slice(3,6)}-${d.slice(6)}` : String(s ?? '').trim(); };
const won = n => Number(n || 0).toLocaleString('ko-KR');
const num = v => { const n = Number(String(v ?? '').replace(/[^\d.\-]/g, '')); return isNaN(n) ? 0 : n; };
function toast(msg){ const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 1600); }
function csvCell(v, sep){ v = String(v ?? ''); return sep === ',' && /[",\n]/.test(v) ? `"${v.replace(/"/g,'""')}"` : v; }
function toLines(rows, sep){ return rows.map(r => r.map(c => csvCell(c, sep)).join(sep)).join('\n'); }

document.querySelectorAll('#nav button[data-s]').forEach(b => b.onclick = () => b.dataset.s === '4' ? goStep3() : go(b.dataset.s));
// 리셋: 붙여넣은 텍스트·엑셀·결과를 모두 지우고 처음 화면으로 (가격·엑셀 비밀번호는 유지)
$('btnReset').onclick = () => {
  askConfirm('지금까지 입력한 내용을 모두 지우고 처음부터 시작할까요?\n\n붙여넣은 텍스트, 엑셀, 정리 결과, 직접 고친 내용이 모두 사라집니다.\n(저장한 관람권 가격과 기억한 엑셀 비밀번호는 그대로 유지됩니다)', '모두 지우기')
    .then(ok => ok && resetAll());
};
// 확인 상자: 브라우저 기본 confirm()은 환경에 따라 막혀 바로 '취소'가 되므로 페이지 안에 직접 그림
function askConfirm(message, okLabel = '확인'){
  return new Promise(resolve => {
    const wrap = document.createElement('div');
    wrap.className = 'modal';
    wrap.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true">
      <p style="white-space:pre-line;margin:0 0 16px">${esc(message)}</p>
      <div class="row" style="justify-content:flex-end;margin:0">
        <button class="btn" data-a="no">취소</button><button class="btn primary" data-a="yes">${esc(okLabel)}</button>
      </div></div>`;
    const done = v => { wrap.remove(); document.removeEventListener('keydown', onKey); resolve(v); };
    const onKey = e => { if (e.key === 'Escape') done(false); }; // Enter는 포커스된 버튼이 처리
    wrap.onclick = e => { if (e.target === wrap) done(false); const a = e.target.dataset?.a; if (a) done(a === 'yes'); };
    document.addEventListener('keydown', onKey);
    document.body.appendChild(wrap);
    wrap.querySelector('[data-a="yes"]').focus();
  });
}
// 새로고침에 기대지 않고 화면과 데이터를 직접 비움 (브라우저가 입력값을 되살리는 경우가 있어서)
function resetAll(){
  Object.assign(state, { rows: [], source: null, excelInfo: null, refunds: [], final: [], finalEdits: {}, unmatched: [], manual: false, filter1: null, filter3: null, sort1: null, sort3: null, checks: {}, copies: {}, excel: new Map(), filter5: null, sort5: { k: 'adult', dir: 'asc' } });
  $('onlyTodo5').checked = false; $('stat5').innerHTML = ''; $('tbl5').innerHTML = '';
  sheetRows = null; header2 = []; body2 = []; colMap = {};
  document.querySelectorAll('main textarea').forEach(t => t.value = '');   // 이 화면의 칸만 (머리줄 창의 메모 칸은 건드리지 않음)
  $('file2').value = '';
  $('drop2Label').textContent = '엑셀 파일을 끌어다 놓거나 클릭해서 선택';
  document.querySelectorAll('#s2 details').forEach(d => d.open = false);
  $('colmap2').innerHTML = ''; $('colmap2').style.display = 'none'; $('btnColmap').style.display = 'none';
  for (const id of ['stat1', 'warn1', 'tbl1', 'stat3', 'tbl3', 'unmatched3', 'stat4', 'groups4']) $(id).innerHTML = '';
  $('res1').style.display = 'none'; $('res3').style.display = 'none';
  $('sep1').value = ','; $('hdr1').checked = false;
  renderPrices();                 // 저장하지 않은 가격 입력은 저장된 값으로 되돌림
  $('prices2').style.display = 'none'; $('cap2').style.display = 'none'; renderCap();
  try { $('pw2').value = localStorage.getItem(PW_KEY) || ''; } catch { $('pw2').value = ''; }
  setWorkDate(new Date());        // 작업 날짜·요금 기준은 오늘로
  $('src2').innerHTML = ''; go(1); window.scrollTo(0, 0);
  toast('모두 지웠습니다');
}
function go(n){
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.s === String(n)));
  document.querySelectorAll('main section').forEach(s => s.classList.toggle('on', s.id === 's' + n));
  if (String(n) === '4') renderBulk(); // 일괄등록 탭을 열 때마다 최신 명단으로 다시 만듦
  if (String(n) === '5') renderReview();
}
document.addEventListener('click', e => {
  const id = e.target.dataset?.copy; if (!id) return;
  SY.copy($(id).value).then(ok => {   // 공통 복사(클립보드가 막힌 곳은 예전 방식으로 한 번 더) · 못 했으면 알림 — 예전에는 막히면 아무 반응이 없었음 (2026-12-26 QA)
    if (!ok) { toast('복사하지 못했습니다 · 아래 글을 직접 골라 복사해 주세요'); return; }
    toast('복사했습니다');
    const key = e.target.dataset.ckey;
    if (key == null) return;
    state.copies = state.copies || {};
    state.copies[key] = (state.copies[key] || 0) + 1;
    e.target.nextElementSibling.outerHTML = copyCount(key);
  });
});

/* 상태 */
const state = { rows: [], refunds: [], final: [], finalEdits: {} };

/* ---------- 오늘 날짜 기준 평일/주말 (모든 단계 공통) ---------- */
// 공휴일·대체공휴일 목록은 js/naverxl.js 하나에 (예약 현황 공유와 같이 씀 · 해마다 그 파일에 추가)
const HOLIDAYS = NaverXL.HOLIDAYS;
const WEEKDAYS = ['일','월','화','수','목','금','토'];
const ymd = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function autoDayType(d){
  const h = HOLIDAYS[ymd(d)];
  if (h) return { day: 'weekend', why: `공휴일(${h})` };
  const w = d.getDay();
  return (w === 0 || w === 6) ? { day: 'weekend', why: `${WEEKDAYS[w]}요일` } : { day: 'weekday', why: `${WEEKDAYS[w]}요일` };
}
// 작업 날짜: 기본은 오늘, 화면에서 바꿀 수 있음 (저장하지 않음)
const REAL_TODAY = ymd(new Date());
let workDate = new Date(), workAuto = autoDayType(workDate);
state.dayType = workAuto.day;
function renderToday(){
  const isToday = ymd(workDate) === REAL_TODAY;
  $('workDate').value = ymd(workDate); $('workDate').__paintBox?.();   // 날짜 칸 「방문일 방식」 — 칸 안에 날짜 (요일) (SY.dateBox · 2026-12-26 QA)
  $('todayBack').style.display = isToday ? 'none' : '';
  const wk = state.dayType === 'weekend';
  $('todayTag').textContent = wk ? '주말/공휴일 요금 적용' : '평일 요금 적용';
  $('todayTag').className = 'tag ' + (wk ? 'warn' : 'ok');
  $('todayDay').value = state.dayType;
  paintNone();
}
// 「네이버 예약 없음」 (2026-12-10): 오늘 네이버 예약이 없으면 누름 → 오늘 이관 일이 끝난 것으로(하루 작업 기록 · 누가 · 언제) · 담당의 나의 할일도 완료 · 「되돌리기」 (js/dailyguard.js none) — 작업 날짜가 오늘일 때만 보임
async function paintNone(uses){
  const box = $('noneBox'); if (!box || !window.syDaily || !syDaily.none) return;
  const isToday = ymd(workDate) === REAL_TODAY; box.style.display = isToday ? 'inline-flex' : 'none'; if (!isToday) return;
  try { if (!uses) uses = (await syDaily.read('naver')).uses; } catch { return; }
  const n = syDaily.noneOf(uses);
  $('noneTag').style.display = $('btnNoneUndo').style.display = n ? '' : 'none'; $('btnNone').style.display = n ? 'none' : '';
  if (n) $('noneTag').textContent = `${syDaily.NONE} · ${n.name} · ${syDaily.hm(n.at)}`;
}
async function setNone(on, btn){
  btn.disabled = true;
  try { await paintNone(await syDaily.none('naver', on)); toast(on ? '오늘 네이버 예약 없음으로 기록했습니다' : '되돌렸습니다'); }
  catch (e) { toast('저장하지 못했습니다: ' + (e.code || e.message || e)); }
  finally { btn.disabled = false; }
}
if ($('btnNone')) { $('btnNone').onclick = () => setNone(true, $('btnNone')); $('btnNoneUndo').onclick = () => setNone(false, $('btnNoneUndo')); }
function refreshAll(){
  renderToday();
  state.rows.length && render1();
  body2.length && computeFinal();
}
function setWorkDate(d){
  workDate = d; workAuto = autoDayType(d);
  state.dayType = workAuto.day; // 날짜를 바꾸면 요금 기준도 그 날짜로 다시 판단
  refreshAll();
}
$('workDate').onchange = () => { const d = parseDate($('workDate').value); d ? setWorkDate(d) : renderToday(); };
SY.dateBox($('workDate'), { bad: toast });
$('todayBack').onclick = () => setWorkDate(new Date());
$('todayDay').onchange = () => { state.dayType = $('todayDay').value; refreshAll(); };
renderToday();

// 상품명 → 분류. 앞의 "[9월, 10월]" 같은 기간 표시와 공백은 무시하고 비교
const PRODUCT_MAP = {
  '관람(평일)09:00-18:00':        '네이버 평일 관람(09:00~18:00)',
  '관람(평일)13:00-18:00':        '네이버 평일 관람(13:00~18:00)',
  '관람(주말/공휴일)09:00-18:00': '네이버 주말/공휴일 관람(09:00~18:00)',
  '관람(주말/공휴일)13:00-18:00': '네이버 주말/공휴일 관람(13:00~18:00)',
};
function classify(product){
  const key = String(product || '').replace(/^\s*\[[^\]]*\]/, '').replace(/\s+/g, '');
  if (PRODUCT_MAP[key]) return PRODUCT_MAP[key];
  // 표에 없는 상품은 이름으로 추정
  const p = String(product || '');
  const day = /주말|휴일|공휴|토|일\)/.test(p) && !/평일/.test(p) ? '주말/공휴일' : /평일/.test(p) ? '평일' : '';
  const t = p.match(/(\d{1,2}):(\d{2})\s*[-~]\s*(\d{1,2}):(\d{2})/);
  if (!t) return p.trim();
  const hm = (h, m) => `${String(Number(h)).padStart(2, '0')}:${m}`;
  return `네이버 ${day ? day + ' ' : ''}관람(${hm(t[1], t[2])}~${hm(t[3], t[4])})`;
}
// 분류명에서 오전/오후 · 평일/주말 판단 (시작 시각 12시 전이면 오전)
const slotPart = slot => { const m = String(slot).match(/\((\d{1,2}):\d{2}/); return m ? (Number(m[1]) < 12 ? 'am' : 'pm') : /오후/.test(slot) ? 'pm' : 'am'; };
// 짧은 이름: 오전권 / 오후권 (같은 시간대에 평일·주말 분류가 함께 있으면 "오전권(주말/공휴일)"처럼 구분)
const slotShort = (slot, all = []) => {
  if (!slot) return '(분류 없음)';
  const part = slotPart(slot), name = part === 'am' ? '오전권' : '오후권';
  const twins = all.filter(s => s && slotPart(s) === part);
  return twins.length > 1 ? `${name}(${/주말|공휴/.test(slot) ? '주말/공휴일' : '평일'})` : name;
};
const slotDay = slot => /주말|공휴/.test(slot) ? 'weekend' : /평일/.test(slot) ? 'weekday' : null;

