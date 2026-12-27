// ▣ js/naver/02-step1-text.js — 1단계 네이버 텍스트 정리: 붙여 넣은 글 읽기(표 · 자유 글 · 예약 관리 화면 복사 — parseNaver) · 인원 정렬 · 고칠 수 있는 표 · 결과 그리기(render1)
/* ---------- 1단계: 네이버 텍스트 파싱 ---------- */
const NAME_LABEL = /(?:예약자명?|예매자|이름|성함|성명)\s*[:：]?\s*([가-힣]{2,5}|[A-Za-z][A-Za-z ]{1,20})/;
const VISITOR_LABEL = /(?:방문자|실\s*방문자|이용자|실\s*이용자)\s*(?:명|이름|정보|성함)?\s*[:：]?\s*([가-힣]{2,5})/;
const ADULT_RE = /(성인|대인|어른|일반)\s*(?:\([^)]*\))?[^\d\n]{0,6}(\d{1,3})/g;
const STUDENT_RE = /(학생|청소년|어린이|소인|아동|초등|중학생|고등학생|대학생|중고생)\s*(?:\([^)]*\))?[^\d\n]{0,6}(\d{1,3})/g;

function sumMatches(re, text){ let s = 0, m; re.lastIndex = 0; while ((m = re.exec(text))) s += Number(m[2]); return s; }

// 탭으로 구분된 표(머리글 포함)를 붙여넣은 경우
function parseTable(text){
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  const hi = lines.findIndex(l => l.includes('\t') && /(예약자|예매자|이름|성명)/.test(l) && /(전화|연락처|휴대폰)/.test(l));
  if (hi < 0) return null;
  const h = lines[hi].split('\t').map(s => s.trim());
  const find = re => h.findIndex(x => re.test(x));
  const ci = { name: find(/예약자|예매자|이름|성명/), phone: find(/전화|연락처|휴대폰/), adult: find(/성인|대인|어른|일반/), student: find(/학생|청소년|어린이|소인|아동/), visitor: find(/방문자|이용자/), vphone: find(/방문자.*(전화|연락처)|이용자.*(전화|연락처)/) };
  return lines.slice(hi + 1).map(l => {
    const c = l.split('\t');
    const r = { name: (c[ci.name] || '').trim(), phone: fmtPhone(c[ci.phone]), adult: ci.adult >= 0 ? num(c[ci.adult]) : 0, student: ci.student >= 0 ? num(c[ci.student]) : 0, note: '' };
    if (ci.visitor >= 0 && c[ci.visitor]?.trim() && c[ci.visitor].trim() !== r.name) {
      const vp = ci.vphone >= 0 && ci.vphone !== ci.visitor ? fmtPhone(c[ci.vphone]) : '';
      r.note = vp ? `${c[ci.visitor].trim()}(${vp})` : c[ci.visitor].trim();
    }
    return r;
  }).filter(r => r.name || r.phone);
}

// 자유 형식 텍스트: 예약 1건 단위로 나눈 뒤 각 블록에서 추출
function splitBlocks(text){
  let blocks = text.split(/\n(?=\s*(?:예약번호|No\.?\s*\d|\d{9,}))/);
  if (blocks.length <= 1) blocks = text.split(/\n\s*\n+/);
  // 블록 하나에 전화번호가 3개 이상이면 줄 단위 레코드로 간주
  if (blocks.length <= 1) {
    const phones = text.match(PHONE_RE) || [];
    if (phones.length > 2) blocks = text.split(/\r?\n/);
  }
  return blocks.map(b => b.trim()).filter(b => /01[016789][\s.\-]?\d{3,4}[\s.\-]?\d{4}/.test(b));
}

function parseBlock(b){
  PHONE_RE.lastIndex = 0;
  const phones = [...b.matchAll(PHONE_RE)].map(m => fmtPhone(m[0]));
  const uniq = [...new Set(phones)];
  let name = (b.match(NAME_LABEL) || [])[1] || '';
  if (!name) {
    // 라벨이 없으면 첫 전화번호 앞의 한글 이름(2~4자)
    const before = b.slice(0, b.search(/01[016789]/));
    const cand = before.match(/[가-힣]{2,4}/g) || [];
    name = cand.filter(w => !/(예약|확정|대기|취소|오전|오후|관람|성인|학생|입장|이용|방문|결제|완료|네이버|사유원)/.test(w)).pop() || '';
  }
  const adult = sumMatches(ADULT_RE, b);
  const student = sumMatches(STUDENT_RE, b);
  let note = '';
  const visitor = (b.match(VISITOR_LABEL) || [])[1];
  if (visitor && visitor !== name) note = uniq[1] ? `${visitor}(${uniq[1]})` : visitor;
  else if (uniq.length > 1) note = `(${uniq[1]})`;
  return { name: name.trim(), phone: uniq[0] || '', adult, student, note };
}

// 네이버 예약 관리 화면 복사본: "확정 / 이름 / 신규예매|취소 N / 예매자<TAB>이름 / 전화번호<TAB>... / 수량 / 평일(성인) 2 / 결제상태..."
const STATUS_LINE = /^(확정|완료|대기|미확정|취소|이용완료|노쇼|예약확정|예약대기)\s*$/;
function parseNaverList(text){
  const lines = text.split(/\r?\n/).map(l => l.trim());
  const starts = [];
  lines.forEach((l, i) => { if (STATUS_LINE.test(l) && lines.slice(i + 1, i + 5).some(x => /^예매자\s/.test(x))) starts.push(i); });
  if (!starts.length) return null;
  return starts.map((s, n) => {
    const block = lines.slice(s, starts[n + 1] ?? lines.length);
    const kv = {};
    let inQty = false, adult = 0, student = 0;
    const unknownQty = [];
    for (const l of block) {
      if (/^수량\s*$/.test(l)) { inQty = true; continue; }
      const m = l.match(/^([^\t]+?)\t+(.*)$/);
      if (m) { inQty = false; kv[m[1].trim()] = m[2].trim(); continue; }
      if (inQty) {
        const q = l.match(/^(.*?)\s*(\d+)\s*$/);
        if (!q) continue;
        // 권종은 성인·학생 두 가지뿐: "(성인)"은 성인수, "(학생)"은 학생수. "전체 4" 같은 합계 줄 등 나머지는 세지 않음
        if (/성인/.test(q[1])) adult += Number(q[2]);
        else if (/학생/.test(q[1])) student += Number(q[2]);
        else if (!/^(전체|합계|총)/.test(q[1].trim())) unknownQty.push(l.trim());
      }
    }
    // 대리예약이면 예매자 뒤에 "대리예약"이 붙어 나옴
    const name = (kv['예매자'] || block[1] || '').replace(/\s*대리\s*예약\s*$/, '').trim();
    let note = '';
    // 대리예약: 방문자/이용자 항목이 있으면 비고에 이름(전화번호)
    const vKey = Object.keys(kv).find(k => /방문자|이용자/.test(k) && !/(전화|연락처|휴대폰)/.test(k));
    const vpKey = Object.keys(kv).find(k => /방문자|이용자/.test(k) && /(전화|연락처|휴대폰)/.test(k));
    if (vKey || vpKey) {
      const raw = vKey ? kv[vKey] : '';
      const vPhoneIn = raw.match(/01[016789][\s.\-]?\d{3,4}[\s.\-]?\d{4}/);
      const vName = raw.replace(vPhoneIn?.[0] || '', '').replace(/[()]/g, '').trim();
      const vPhone = vpKey ? fmtPhone(kv[vpKey]) : vPhoneIn ? fmtPhone(vPhoneIn[0]) : '';
      if (vName && vName !== name) note = vPhone ? `${vName}(${vPhone})` : vName;
    }
    return { slot: classify(kv['상품']), name, phone: fmtPhone(kv['전화번호']), adult, student, note, unknownQty, bookingNo: kv['예매번호'] || '', useDate: (d => d ? ymd(d) : '')(parseDate(kv['이용일'] || '')) };
  });
}

function parseNaver(text){
  if (!text.trim()) return [];
  return parseNaverList(text) || parseTable(text) || splitBlocks(text).map(parseBlock);
}

const COLS1 = [['slot','분류'],['name','예매자'],['phone','전화번호'],['adult','성인수'],['student','학생수'],['note','실방문자']];

/* 정렬: 열 제목을 누를 때마다 오름차순 → 내림차순 → 입력 순서 — 공통 모듈 SY_SORT(js/common/12-col-sort.js · 모양 .sy-sortbtn) · 지금 정렬 = null 또는 {k, d:1|-1} (2026-12-27 운영팀 「공통 모양으로」 · 예전 ↕ ▲ ▼ 작은 단추) */
const sortVal = (r, k) => k === 'total' ? r.adult + r.student : k === 'name' ? String(r.name || '') : r[k];
const SORT_KEYS = ['name', 'adult', 'student'];
const SORT_NUM = { adult:'num', student:'num', total:'num' };   // 숫자 열 = 처음 누르면 큰 것부터 (공통 SY_SORT · 2026-12-27) // 정렬 버튼을 붙이는 열: 예매자·성인수·학생수
function sortRows(list, s, get = x => x){
  if (!s?.k) return list;
  const m = s.d < 0 ? -1 : 1;
  const cmp = (x, y) => typeof x === 'string' ? x.localeCompare(y, 'ko') : x - y; // 이름은 가나다순, 인원은 숫자순
  return list.slice().sort((a, b) => cmp(sortVal(get(a), s.k), sortVal(get(b), s.k)) * m); // 같은 값은 입력 순서 유지
}
const sortHead = (k, label) => `<button type="button" class="sy-sortbtn" data-sy-sort="${k}">${label}</button>`;   // 화살표 그림 · 말풍선은 SY_SORT 가 그림

function renderEditable(el, rows, onChange){
  el._rows = rows; // [저장하기]가 칸 위치 → 예약을 찾을 때 사용
  if (!rows.length) { el.innerHTML = `<div class="empty">${state.filter1 ? '이 관람권 예약이 없습니다.' : '예약을 찾지 못했습니다.'}</div>`; return; }
  el.innerHTML = `<div class="tbl-wrap"><table><thead><tr><th>#</th>${COLS1.map(([k, l]) => `<th class="${k==='adult'||k==='student'?'num':''}">${SORT_KEYS.includes(k) ? sortHead(k, l) : l}</th>`).join('')}</tr></thead><tbody>${
    rows.map((r,i)=>`<tr><td>${i+1}</td>${COLS1.map(([k])=>`<td contenteditable data-i="${i}" data-k="${k}" class="${k==='adult'||k==='student'?'num':''}">${esc(r[k])}</td>`).join('')}</tr>`).join('')
  }</tbody></table></div>`;
  el.querySelectorAll('td[contenteditable]').forEach(td => td.onblur = () => {
    const r = rows[td.dataset.i], k = td.dataset.k;
    r[k] = (k === 'adult' || k === 'student') ? num(td.textContent) : td.textContent.trim();
    onChange();
  });
  SY_SORT.bind(el, () => state.sort1, s => { state.sort1 = s; onChange(); }, SORT_NUM); SY_SORT.paint(el, state.sort1);   // 한 번만 걸리고(상자에) · 다시 그릴 때마다 화살표만 다시
}

function render1(){
  const sep = $('sep1').value === '\\t' ? '\t' : ',';
  const head = $('hdr1').checked ? [COLS1.map(c => c[1])] : [];
  // 분류 네모칸을 누르면 그 분류만 보기 (다시 누르거나 '전체'를 누르면 해제)
  const shown = sortRows(state.filter1 ? state.rows.filter(r => (r.slot || '(분류 없음)') === state.filter1) : state.rows, state.sort1);
  $('out1').value = toLines(head.concat(shown.map(r => COLS1.map(([k]) => r[k]))), sep);
  // 네모칸 순서는 항상 09~18 → 13~18 → 전체. 작업 날짜 요금의 두 관람권은 0건이어도 표시
  const dayName = state.dayType === 'weekend' ? '주말/공휴일' : '평일';
  const groups = new Map([`네이버 ${dayName} 관람(09:00~18:00)`, `네이버 ${dayName} 관람(13:00~18:00)`].map(k => [k, { n: 0, a: 0, s: 0 }]));
  const total = { n: 0, a: 0, s: 0 };
  for (const r of state.rows) {
    const k = r.slot || '(분류 없음)';
    if (!groups.has(k)) groups.set(k, { n: 0, a: 0, s: 0 });
    for (const g of [groups.get(k), total]) { g.n++; g.a += r.adult; g.s += r.student; }
  }
  const ordered = [...groups.entries()].sort(([a], [b]) => (slotPart(a) === 'am' ? 0 : 1) - (slotPart(b) === 'am' ? 0 : 1));
  $('stat1').innerHTML = [...ordered, ['전체', total]].map(([k, g]) => {
    const on = k === '전체' ? !state.filter1 : state.filter1 === k;
    return `<button type="button" class="stat" data-slot="${esc(k)}" style="cursor:pointer;text-align:left;font:inherit;color:inherit;border:2px solid ${on ? 'var(--pine)' : 'transparent'}"><b>${g.n}건 · ${g.a + g.s}명</b><span>${esc(k)} · 성인 ${g.a} / 학생 ${g.s}</span></button>`;
  }).join('');
  $('stat1').querySelectorAll('[data-slot]').forEach(b => b.onclick = () => {
    const k = b.dataset.slot;
    state.filter1 = (k === '전체' || state.filter1 === k) ? null : k;
    render1();
  });
  // 오늘 날짜와 맞지 않는 예약 경고
  const today = ymd(workDate), dayWord = state.dayType === 'weekend' ? '주말' : '평일';
  const otherDate = state.rows.filter(r => r.useDate && r.useDate !== today);
  const otherDay = state.rows.filter(r => slotDay(r.slot) && slotDay(r.slot) !== state.dayType);
  const warns = [];
  if (otherDate.length) warns.push(`이용일이 작업 날짜(${today})와 다른 예약 ${otherDate.length}건: ${[...new Set(otherDate.map(r => r.useDate))].join(', ')}`);
  if (otherDay.length) warns.push(`작업 날짜는 ${dayWord} 요금인데 다른 상품인 예약 ${otherDay.length}건: ${otherDay.map(r => r.name).join(', ')}`);
  const oddQty = state.rows.filter(r => r.unknownQty?.length);
  if (oddQty.length) warns.push(`성인·학생이 아닌 수량 줄이 있어 세지 않은 예약 ${oddQty.length}건: ${oddQty.map(r => `${r.name}(${r.unknownQty.join(', ')})`).join(', ')}`);
  $('warn1').innerHTML = warns.map(w => `<p class="hint" style="margin:10px 0 0"><span class="tag warn">확인 필요</span> ${esc(w)}</p>`).join('');
  renderEditable($('tbl1'), shown, render1);
  if (body2.length || state.manual) computeFinal(); // 1단계를 고치면 2단계 최종 인원도 다시 계산
}
// 붙여넣으면 바로 정리 (결과가 안 나오면 [정리하기]를 직접 누름)
$('inAll').addEventListener('paste', () => setTimeout(() => $('inAll').value.trim() && $('btnParse').click(), 0));
$('btnParse').onclick = () => {
  state.rows = parseNaver($('inAll').value);
  if (state.rows.length && window.syDaily) syDaily.mark('naver', '텍스트 정리');   // 하루 한 번 작업 기록 (2026-11-24 · js/dailyguard.js)
  state.source = 'text';   // 이제부터 명단은 텍스트 (엑셀은 환불 반영 · 점검에만)
  state.filter1 = null;
  state.finalEdits = {}; // 명단이 바뀌면 2단계에서 고친 내용은 초기화
  $('res1').style.display = '';
  render1();
};
$('sep1').onchange = $('hdr1').onchange = () => $('res1').style.display !== 'none' && render1();

