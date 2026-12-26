// ▣ js/naver/03-step2-excel.js — 2단계 환불 확인: 엑셀 넣기(암호 풀기 — js/naverxl.js) · 열 찾기(detectCols) · 날짜 · 관람권 가격 · 취소 조합 · 엑셀 줄 → 명단 · 1단계 명단을 엑셀로 점검
/* ---------- 2단계: 환불 확인 ---------- */
let sheetRows = null; // 2차원 배열
const drop2 = $('drop2');
drop2.onclick = () => $('file2').click();
drop2.ondragover = e => { e.preventDefault(); drop2.classList.add('over'); };
drop2.ondragleave = () => drop2.classList.remove('over');
drop2.ondrop = e => { e.preventDefault(); drop2.classList.remove('over'); if (e.dataTransfer.files[0]) readSheet(e.dataTransfer.files[0]); };
$('file2').onchange = e => e.target.files[0] && readSheet(e.target.files[0]);

/* 암호 걸린 엑셀(Office Agile 암호화: AES + SHA-512) 풀기 — 브라우저 Web Crypto 사용 */
const PW_KEY = 'sayuwon.xlsxPassword';
try { $('pw2').value = localStorage.getItem(PW_KEY) || ''; } catch {}
// 암호 풀기는 js/naverxl.js 하나에 (예약 현황 공유와 같은 코드 · 2026-12-05 리팩토링) — 틀린 비밀번호 글은 이 화면 것 그대로
const decryptXlsx = (bytes, password) => NaverXL.decrypt(bytes, password, '비밀번호가 맞지 않습니다');
const isEncrypted = NaverXL.isEncrypted;

async function readSheet(file){
  const label = $('drop2Label');
  try {
    let bytes = new Uint8Array(await file.arrayBuffer());
    if (isEncrypted(bytes)) {
      const pw = $('pw2').value;
      if (!pw) { toast('엑셀 비밀번호를 입력해 주세요'); $('pw2').focus(); label.textContent = '비밀번호를 입력한 뒤 파일을 다시 넣어 주세요'; return; }
      label.textContent = '암호를 푸는 중…';
      bytes = await decryptXlsx(bytes, pw);
      try { $('pwKeep2').checked ? localStorage.setItem(PW_KEY, pw) : localStorage.removeItem(PW_KEY); } catch {}
    }
    const wb = XLSX.read(bytes, { type: 'array', cellDates: true });
    const ws = wb.Sheets[wb.SheetNames[0]];
    sheetRows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false, dateNF: 'yyyy-mm-dd' });
    label.textContent = `${file.name} · ${sheetRows.length}행 불러옴 (다른 파일은 다시 끌어다 놓기)`;
    if (window.syDaily) syDaily.mark('naver', '엑셀 넣음');   // 하루 한 번 작업 기록 (2026-11-24)
    $('in2').value = '';
    if (runCheck() === false) label.textContent = `${file.name} · 네이버 예약자관리 엑셀이 아닙니다 (「환불금액」 열이 없음) — 다른 파일을 넣어 주세요`;
  } catch (e) {
    // 엑셀 오류(비밀번호가 맞지 않음 등): 1단계 텍스트 명단이 있으면 그대로 최종 인원(환불은 표에서 직접) · 없으면 1단계로 (2026-11-24)
    if (state.source === 'text' && state.rows.length) {
      label.textContent = `엑셀 오류: ${e.message} — 1단계 텍스트 명단을 그대로 씁니다 (환불은 표에서 직접 고침)`;
      state.manual = !body2.length; computeFinal(); renderSrc2();
      toast(`엑셀 오류 (${e.message}) · 텍스트 명단 그대로 최종 인원을 만들었습니다`);
      return;
    }
    label.textContent = `엑셀 오류: ${e.message} — 1단계(텍스트)로 넘어갔습니다`;
    go(1); window.scrollTo(0, 0); setTimeout(() => $('inAll') && $('inAll').focus(), 0);
    toast(`엑셀 오류 (${e.message}) · 네이버 예약 텍스트를 붙여넣어 명단을 만들어 주세요`);
  }
}

const COL_RULES = {
  booking: [/예약\s*번호|예매\s*번호|주문\s*번호/, '예약번호'],
  name:   [/예약자|예매자|이름|성명/, '예약자'],
  phone:  [/전화|연락처|휴대폰/, '전화번호'],
  paid:   [/실\s*결제|결제\s*금액|결제액/, '실결제금액'],
  refund: [/환불\s*금액|환불액|환불/, '환불금액'],
  date:   [/이용\s*일|방문\s*일|관람\s*일|이용\s*일시|예약\s*일시|날짜/, '이용일'],
  ticket: [/상품|관람권|옵션|권종/, '상품명'],
};
// 네이버 예약자관리 엑셀의 실제 열 이름 (정확히 같은 이름을 먼저 찾고, 없으면 COL_RULES로 추정)
const NAVER_COLS = { booking: '예약번호', name: '예매자', phone: '전화번호', paid: '실결제금액', refund: '환불금액', date: '이용일', ticket: '상품' };
function detectCols(header){
  const map = {};
  for (const [k, [re]] of Object.entries(COL_RULES)) {
    const exact = header.findIndex(h => String(h).trim() === NAVER_COLS[k]);
    if (exact >= 0) { map[k] = exact; continue; }
    let idx = header.findIndex(h => re.test(String(h)));
    if (k === 'paid' && idx >= 0 && /환불/.test(header[idx])) idx = header.findIndex(h => re.test(String(h)) && !/환불/.test(h));
    map[k] = idx;
  }
  return map;
}
// 관람권 가격 칸도 평소에는 숨기고 [관람권 가격 수정하기]를 누를 때만 펼침 (접으면 저장 안 한 입력은 되돌림)
$('btnPrices').onclick = () => {
  const box = $('prices2'), open = box.style.display === 'none';
  box.style.display = open ? '' : 'none';
  if (!open) renderPrices();
};
// 열 선택 칸은 평소에 숨겨 두고 [엑셀 열 인식 수정하기]를 누를 때만 펼침
$('btnColmap').onclick = () => { const box = $('colmap2'); box.style.display = box.style.display === 'none' ? '' : 'none'; };
function renderColMap(header, map){
  const box = $('colmap2'); $('btnColmap').style.display = '';
  box.innerHTML = Object.entries(COL_RULES).map(([k,[,label]]) =>
    `<label class="chk">${label}<select class="sy-sel" data-col="${k}"><option value="-1">(없음)</option>${header.map((h,i)=>`<option value="${i}" ${map[k]===i?'selected':''}>${esc(h)}</option>`).join('')}</select></label>`).join('');
  box.querySelectorAll('select').forEach(s => s.onchange = () => { colMap[s.dataset.col] = Number(s.value); compute2(); });
}

function parseDate(v){
  // "2026. 10. 21.", "2026-10-21", "26. 10. 21.(수)" 모두 지원
  const m = String(v).match(/(\d{4}|\d{2})[.\-\/년]\s*(\d{1,2})[.\-\/월]\s*(\d{1,2})/);
  if (m) return new Date(Number(m[1].length === 2 ? '20' + m[1] : m[1]), Number(m[2]) - 1, Number(m[3]));
  const m2 = String(v).match(/(\d{1,2})[.\/월]\s*(\d{1,2})/);
  if (m2) return new Date(new Date().getFullYear(), Number(m2[1]) - 1, Number(m2[2]));
  return null;
}
/* 관람권 가격: [저장]을 눌러 확인하면 이 브라우저의 기본값이 됨 */
const DEFAULT_PRICES = NaverXL.DEFAULT_PRICES;   // 기본 가격 · 저장 이름은 js/naverxl.js 하나에 (예약 현황 공유가 같은 값을 읽음)
const PRICE_KEY = NaverXL.PRICE_KEY;
const DAY_LABEL = { weekday: '평일', weekend: '주말' };
let prices = loadPrices();
function loadPrices(){
  try { const p = JSON.parse(localStorage.getItem(PRICE_KEY)); if (p?.weekday?.adult && p?.weekend?.adult) return p; } catch {}
  return structuredClone(DEFAULT_PRICES);
}
const priceInputs = [...document.querySelectorAll('[data-price]')];
const priceLabel = key => { const [d, k] = key.split('.'); return `${DAY_LABEL[d]} ${k === 'adult' ? '성인' : '학생'}`; };
function renderPrices(){
  priceInputs.forEach(i => { const [d, k] = i.dataset.price.split('.'); i.value = prices[d][k]; i.style.borderColor = ''; });
  $('priceSave').disabled = true; $('priceSave').classList.remove('dirty');
}
// 입력만 바꾼 상태에서는 계산에 쓰지 않고, 바뀐 칸만 표시
priceInputs.forEach(i => i.oninput = () => {
  const [d, k] = i.dataset.price.split('.');
  i.style.borderColor = num(i.value) !== prices[d][k] ? 'var(--orange-51)' : '';
  $('priceSave').disabled = !priceInputs.some(x => x.style.borderColor);
  $('priceSave').classList.toggle('dirty', !$('priceSave').disabled);   // 저장 안 한 수정 = 노란 점 (헌법 여섯)
});
function applyPrices(next){
  prices = next;
  try { localStorage.setItem(PRICE_KEY, JSON.stringify(prices)); } catch {}
  renderPrices();
  body2.length && computeFinal();
  toast('관람권 가격을 저장했습니다');
}
$('priceSave').onclick = () => {
  const next = structuredClone(prices);
  const changes = [];
  for (const i of priceInputs) {
    const [d, k] = i.dataset.price.split('.'), v = num(i.value);
    if (!v) { toast(`${priceLabel(i.dataset.price)} 가격을 입력해 주세요`); return; }
    if (v !== prices[d][k]) { changes.push(`${priceLabel(i.dataset.price)}: ${won(prices[d][k])}원 → ${won(v)}원`); next[d][k] = v; }
  }
  if (!changes.length) return;
  askConfirm(`정말 변경하시겠습니까?\n\n${changes.join('\n')}\n\n저장하면 앞으로 이 가격이 기본값이 됩니다.`, '변경')
    .then(ok => ok ? applyPrices(next) : renderPrices());
};
$('priceReset').onclick = () => {
  const d = DEFAULT_PRICES;
  askConfirm(`정말 변경하시겠습니까?\n\n처음 가격으로 되돌립니다.\n평일 성인 ${won(d.weekday.adult)}원 · 평일 학생 ${won(d.weekday.student)}원\n주말 성인 ${won(d.weekend.adult)}원 · 주말 학생 ${won(d.weekend.student)}원`, '되돌리기')
    .then(ok => ok && applyPrices(structuredClone(DEFAULT_PRICES)));
};
renderPrices();

// 환불금액 = 성인취소×성인가 + 학생취소×학생가 가 되는 조합 (예약 인원 안에서) — js/naverxl.js 하나에 (예약 현황 공유와 같이 씀)
function solveCancel(refund, p, maxA = Infinity, maxS = Infinity){ return NaverXL.solveCancel(refund, p, maxA, maxS); }

// 부분취소 1건의 평일/주말과 취소 조합을 정함. row는 맞춰진 1단계 예약(없으면 undefined)
function resolveRefund(f, row){
  if (f.kind !== 'partial') return;
  f.day = state.dayType;
  f.sols = row ? solveCancel(f.refund, prices[f.day], row.origAdult, row.origStudent) : solveCancel(f.refund, prices[f.day]);
  if (!(f.solIdx < f.sols.length)) f.solIdx = 0;
  f.flag = !f.sols.length ? '금액에 맞는 인원 조합 없음' : f.sols.length > 1 ? `가능한 조합 ${f.sols.length}개 · 선택 필요` : '';
}
// 부분취소로 바뀐 인원을 "성인 6→5" 형태로 (바뀐 쪽만)
const changeText = (a, st, s) => [s.a ? `성인 ${a}→${a - s.a}` : '', s.s ? `학생 ${st}→${st - s.s}` : ''].filter(Boolean).join(' · ');
const solText = s => [s.a ? `성인 ${s.a}` : '', s.s ? `학생 ${s.s}` : ''].filter(Boolean).join(' · ') || '0명';

let colMap = {}, header2 = [], body2 = [];
function runCheck(){
  let rows = sheetRows;
  if ($('in2').value.trim()) rows = $('in2').value.split(/\r?\n/).filter(l => l.trim()).map(l => l.split('\t'));
  if (!rows || !rows.length) { toast('엑셀 파일이나 붙여넣은 표가 없습니다'); return; }
  const hi = rows.findIndex(r => r.some(c => /환불/.test(c)));
  if (hi < 0) { toast('"환불금액" 머리글을 찾지 못했습니다'); return false; }
  header2 = rows[hi].map(h => String(h).trim());
  body2 = rows.slice(hi + 1).filter(r => r.some(c => String(c).trim()));
  colMap = detectCols(header2);
  renderColMap(header2, colMap);
  compute2();
}
$('btnCheck').onclick = runCheck;

function compute2(){
  // ① 환불금액이 있는 예약만 후보로 추림
  const candidates = body2.filter(r => num(r[colMap.refund]) > 0);
  // ② 후보 각각을 전액환불 / 부분취소로 판단
  state.finalEdits = {};
  state.manual = false;
  state.refunds = candidates.map(r => {
    const paid = num(r[colMap.paid]), refund = num(r[colMap.refund]);
    return { bookingNo: colMap.booking >= 0 ? digits(r[colMap.booking]) : '', name: String(r[colMap.name] ?? '').trim(), phone: fmtPhone(r[colMap.phone]), date: colMap.date >= 0 ? r[colMap.date] : '',
      paid, refund, kind: paid === refund ? 'full' : 'partial', solIdx: 0 };
  });
  // ③ 1단계 정보 점검용: 엑셀의 모든 예약을 예매번호로 기억 (예매자·전화번호·성인/학생 수량·결제금액)
  const qtyCols = header2.map((h, i) => ({ h, i })).filter(({ h }) => /\((성인|학생)\)\s*$/.test(h)); // "가격분류1-평일(성인)" 등, "… 결제금액" 열은 제외
  const vNameCol = header2.findIndex(h => h === '방문자'), vPhoneCol = header2.findIndex(h => /^방문자\s*(전화|연락처|휴대폰)/.test(h));
  state.excel = new Map();
  for (const r of body2) {
    const bn = colMap.booking >= 0 ? digits(r[colMap.booking]) : '';
    if (!bn) continue;
    let adult = null, student = null;
    if (qtyCols.length) { adult = 0; student = 0; for (const { h, i } of qtyCols) /성인/.test(h) ? adult += num(r[i]) : student += num(r[i]); }
    state.excel.set(bn, { name: String(r[colMap.name] ?? '').replace(/\s*대리\s*예약\s*$/, '').trim(), phone: digits(r[colMap.phone]), adult, student, paid: num(r[colMap.paid]),
      slot: colMap.ticket >= 0 && r[colMap.ticket] ? classify(r[colMap.ticket]) : '',
      hasVisitorCol: vNameCol >= 0,
      vName: vNameCol >= 0 ? String(r[vNameCol] ?? '').trim() : '',
      vPhoneRaw: vPhoneCol >= 0 ? String(r[vPhoneCol] ?? '').trim() : '' });
  }
  // ④ 명단: 텍스트로 만들지 않았으면 엑셀에서 바로 (2026-11-19 · 엑셀이 먼저, 안 되면 텍스트)
  if (state.source !== 'text') {
    const built = excelRows(qtyCols, vNameCol, vPhoneCol);
    state.rows = built.rows; state.source = 'excel'; state.excelInfo = built;
  }
  computeFinal();
  renderSrc2();
}
// 엑셀 한 줄 = 예약 하나. 전액환불(취소)은 빼고, 인원은 가격분류 (성인) · (학생) 수량 (없으면 결제금액으로, 조합이 하나일 때만)
// 엑셀로 안 되는 경우(전화번호 앞자리가 가려짐 · 인원을 알 수 없음)는 problems 로 → 텍스트로 하라고 안내
function excelRows(qtyCols, vNameCol, vPhoneCol){
  const rows = [], problems = [], statusCol = header2.findIndex(h => /상태/.test(h));
  let cancelled = 0;
  for (const r of body2) {
    const paid = num(r[colMap.paid]), refund = num(r[colMap.refund]);
    if (refund > 0 && refund >= paid) { cancelled++; continue; }
    if (statusCol >= 0 && /취소/.test(r[statusCol]) && !refund) { cancelled++; continue; }
    const name = String(r[colMap.name] ?? '').replace(/\s*대리\s*예약\s*$/, '').trim(), ph = digits(r[colMap.phone]);
    if (!name && !ph) continue;
    const slot = colMap.ticket >= 0 && r[colMap.ticket] ? classify(r[colMap.ticket]) : '';
    let adult = null, student = null;
    if (qtyCols.length) { adult = 0; student = 0; for (const { h, i } of qtyCols) /성인/.test(h) ? adult += num(r[i]) : student += num(r[i]); }
    else if (paid) { const sols = solveCancel(paid, prices[slotDay(slot) || state.dayType]); if (sols.length === 1) ({ a: adult, s: student } = sols[0]); }
    if (adult == null) problems.push(`${name}: 인원을 알 수 없음`);
    if (ph.length < 10) problems.push(`${name}: 전화번호가 가려져 있음(…${ph.slice(-4)})`);
    const vName = vNameCol >= 0 ? String(r[vNameCol] ?? '').trim() : '', vRaw = vPhoneCol >= 0 ? String(r[vPhoneCol] ?? '').trim() : '';
    const note = vName && vName !== name ? (digits(vRaw).length >= 10 ? `${vName}(${fmtPhone(vRaw)})` : vRaw ? `${vName}(${vRaw})` : vName) : '';
    const d = colMap.date >= 0 ? parseDate(r[colMap.date]) : null;
    rows.push({ slot, name, phone: ph.length >= 10 ? fmtPhone(ph) : String(r[colMap.phone] ?? '').trim(), adult: adult ?? 0, student: student ?? 0, note,
      unknownQty: [], bookingNo: colMap.booking >= 0 ? digits(r[colMap.booking]) : '', useDate: d ? ymd(d) : '' });
  }
  const other = rows.filter(r => r.useDate && r.useDate !== ymd(workDate));
  if (other.length) problems.push(`이용일이 작업 날짜(${ymd(workDate)})와 다른 예약 ${other.length}건: ${[...new Set(other.map(r => r.useDate))].join(', ')}`);
  return { rows, problems, cancelled };
}
// 1단계 위: 명단을 어디서 만들었는지 + 엑셀로 안 되는 것
function renderSrc2(){
  const box = $('src2'); if (!box) return;
  if (state.source === 'text') {
    box.innerHTML = `<p class="hint" style="margin:10px 0 0"><span class="tag yellow">텍스트 명단</span> 1단계에서 정리한 명단 ${state.rows.length}건을 씁니다${body2.length ? ' · 엑셀은 환불 반영과 점검에만' : ''}. <button type="button" class="btn" id="backToExcel">엑셀로 명단 다시 만들기</button></p>`;
  } else if (state.source === 'excel') {
    const x = state.excelInfo || { rows: [], problems: [], cancelled: 0 };
    box.innerHTML = `<p class="hint" style="margin:10px 0 0"><span class="tag ok">엑셀 명단</span> 네이버 엑셀에서 예약 ${x.rows.length}건${x.cancelled ? ` (전액환불 · 취소 ${x.cancelled}건 뺌)` : ''}으로 명단을 만들었습니다.</p>`
      + (x.problems.length ? `<div class="hint" style="margin:8px 0 0;color:var(--red)"><span class="tag bad">엑셀로 안 되는 것 ${x.problems.length}</span> ${x.problems.map(esc).join(' · ')}<br>표에서 직접 고치거나, 1단계에서 텍스트로 명단을 만드세요 <button type="button" class="btn" id="goText2">← 1단계(텍스트)로</button></div>` : '');
  } else box.innerHTML = '';
  const b = $('backToExcel'); if (b) b.onclick = () => { state.source = null; state.manual = false; if (body2.length) compute2(); else renderSrc2(); toast('엑셀로 명단을 다시 만들었습니다'); };
  const g = $('goText2'); if (g) g.onclick = () => $('btnManual').click();
}

// 1단계 정보를 엑셀(예매번호가 같은 줄) 기준으로 점검하고, 틀린 것은 엑셀 값으로 고침. 고친 내용을 돌려줌
function checkAgainstExcel(out, ex){
  const fixes = [];
  // 상품 분류
  if (ex.slot && ex.slot !== out.slot) { fixes.push(`분류 ${out.slot}→${ex.slot}`); out.slot = ex.slot; }
  if (ex.name && ex.name !== out.name) { fixes.push(`예매자 ${out.name}→${ex.name}`); out.name = ex.name; }
  if (ex.phone) {
    const mine = digits(out.phone);
    if (ex.phone.length >= 10) { if (ex.phone !== mine) { fixes.push(`전화번호 ${out.phone}→${fmtPhone(ex.phone)}`); out.phone = fmtPhone(ex.phone); } }
    else if (!mine.endsWith(ex.phone.slice(-4))) fixes.push(`전화번호 뒷자리가 엑셀(…${ex.phone.slice(-4)})과 다름`); // 엑셀은 앞자리가 가려져 있어 고칠 수 없음
  }
  // 인원: 엑셀 수량 열 기준, 수량 열이 없으면 결제금액으로 계산 (조합이 하나일 때만)
  const p = prices[slotDay(out.slot) || state.dayType];
  let a = ex.adult, s = ex.student;
  if (a == null && ex.paid) { const sols = solveCancel(ex.paid, p); if (sols.length === 1) ({ a, s } = sols[0]); }
  if (a != null && (a !== out.adult || s !== out.student)) {
    if (a !== out.adult) fixes.push(`성인 ${out.adult}→${a}`);
    if (s !== out.student) fixes.push(`학생 ${out.student}→${s}`);
    if (a + s !== out.adult + out.student) fixes.push(`합계 ${out.adult + out.student}→${a + s}`);
    out.adult = out.origAdult = a; out.student = out.origStudent = s;
  }
  // 실방문자(대리예약): 성함과 전화번호 끝 4자리. 엑셀 전화번호는 앞자리가 가려져 있어 끝 4자리로 비교
  if (ex.hasVisitorCol) {
    const m = String(out.note || '').match(/^([^()]*)\(([^)]*)\)/);
    const myName = (m ? m[1] : String(out.note || '')).trim(), myLast4 = digits(m ? m[2] : '').slice(-4);
    const exProxy = ex.vName && ex.vName !== ex.name; // 방문자가 예매자 본인이면 대리예약 아님
    const exLast4 = digits(ex.vPhoneRaw).slice(-4);
    const exNote = exProxy ? (exLast4 && digits(ex.vPhoneRaw).length >= 10 ? `${ex.vName}(${fmtPhone(ex.vPhoneRaw)})` : `${ex.vName}(${ex.vPhoneRaw || ''})`) : '';
    if (!exProxy && myName) { fixes.push(`실방문자 ${out.note}→없음`); out.note = ''; }
    else if (exProxy && !myName) { fixes.push(`실방문자 없음→${ex.vName}`); out.note = exNote; }
    else if (exProxy) {
      if (myName !== ex.vName) { fixes.push(`실방문자 ${myName}→${ex.vName}`); out.note = `${ex.vName}(${m ? m[2] : ex.vPhoneRaw})`; }
      if (exLast4 && myLast4 !== exLast4) fixes.push(`실방문자 전화번호 끝자리가 엑셀(…${exLast4})과 다름`);
    }
  }
  // 금액 점검: 인원 × 관람권 가격이 엑셀 결제금액과 다르면 알려 줌 (고치지는 않음)
  if (a != null && ex.paid && a * p.adult + s * p.student !== ex.paid) fixes.push(`금액 확인 필요 (엑셀 ${won(ex.paid)}원 / 인원×가격 ${won(a * p.adult + s * p.student)}원)`);
  return fixes;
}

// 1단계(텍스트 정리)로 돌아가기
$('btnManual').onclick = () => { go(1); window.scrollTo(0, 0); $('inAll').focus(); toast('네이버 예약 텍스트를 붙여넣어 명단을 만들어 주세요'); };
// 텍스트 명단 → 최종 인원: 엑셀이 있으면 엑셀의 환불을 반영, 없으면 명단 그대로(직접 고침)
$('text2final').onclick = () => {
  if (!state.rows.length) { toast('먼저 텍스트를 붙여넣어 정리해 주세요'); return; }
  state.source = 'text'; state.finalEdits = {};
  state.manual = !body2.length;
  computeFinal(); renderSrc2();
  go(2); window.scrollTo(0, 0);   // 2단계 엑셀로 확인 (2026-11-24 · 4단계 흐름)
  toast(body2.length ? '엑셀의 환불을 반영했습니다 · 최종 인원을 확인해 주세요' : '네이버 엑셀을 넣어 환불을 확인해 주세요 (엑셀이 없으면 표를 직접 고침)');
};

