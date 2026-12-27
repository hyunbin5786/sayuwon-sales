// ▣ js/common/12-col-sort.js — 표의 열 제목 정렬 공통 모듈 (2026-12-15 · 처음 들어간 곳: 품목관리 표 document/js/document.js)
//  열 제목을 누르면 그 열로 정렬: 한 번 = 오름차순 · 또 한 번 = 내림차순 · 또 한 번 = 그 화면의 기본 순서로. 보기만 바꿈(저장 자료는 그대로).
//  숫자 열('num' · 인원 · 금액 등)만은 한 번 = 큰 것부터(내림) · 또 한 번 = 작은 것부터 · 또 한 번 = 기본 (2026-12-27 운영팀 · 모든 화면 같게) — bind 의 넷째 값으로 종류를 알려 준다.
//  (SY 묶음은 잠겨 있어 따로 된 이름 SY_SORT 로 둠 · 모양은 css/menu.css 「열 제목 정렬」 .sy-sortbtn)
//  만드는 법: 열 제목에 <th><button type="button" class="sy-sortbtn" data-sy-sort="열쇠">열 이름</button></th> (정렬할 뜻이 없는 열에는 두지 않음)
//    let S=null;                                             // 지금 정렬 = null(기본) 또는 {k:'열쇠', d:1 오름 | -1 내림}
//    SY_SORT.bind(thead, ()=>S, s=>{ S=s; 다시 그리기(); }, {가격:'num'});   // 누르기 · 화살표 그림 · aria-sort 를 맡음 · 넷째 값 = cmp 와 같은 종류 묶음(숫자 열이 큰 것부터 시작)
//    목록.sort((a,b)=> (S ? SY_SORT.cmp(S, (줄,열쇠)=>값, {가격:'num', 날짜:'date'})(a,b) : 0) || 기본순서(a,b));
//  값의 종류: 'num' = 숫자(글자면 쉼표 · 「원」을 빼고 읽음) · 'date' = 날짜(숫자만 견줌) · 적지 않으면 글자(한글 가나다). 빈 값은 방향과 상관없이 늘 맨 아래.
const SY_SORT = (function(){
  const IC = { 0:'<path d="M8 9l4-4 4 4"/><path d="M8 15l4 4 4-4"/>', 1:'<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>', '-1':'<path d="M12 5v14"/><path d="M6 13l6 6 6-6"/>' };
  const TIP = { 0:'정렬', 1:'오름차순으로 정렬 중', '-1':'내림차순으로 정렬 중' };
  const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[d] + '</svg>';
  const first = t => t==='num' ? -1 : 1;   // 숫자 열은 큰 것부터 (2026-12-27)
  const next = (st, k, t) => { const f = first(t); return st && st.k===k ? (st.d===f ? {k, d:-f} : null) : {k, d:f}; };
  const dirOf = (st, k) => st && st.k===k ? (st.d<0 ? -1 : 1) : 0;
  function paint(root, st){
    if(!root) return;
    root.querySelectorAll('[data-sy-sort]').forEach(b=>{
      const d = dirOf(st, b.dataset.sySort); let ic = b.querySelector('.sy-sortic');
      if(!ic){ ic = document.createElement('span'); ic.className='sy-sortic'; b.appendChild(ic); }
      if(ic.dataset.d !== String(d)){ ic.dataset.d = d; ic.innerHTML = svg(d); }
      b.classList.toggle('on', !!d);
      const th = b.closest('th'); if(th){ if(d) th.setAttribute('aria-sort', d>0 ? 'ascending' : 'descending'); else th.removeAttribute('aria-sort'); }
      if(!(th && (th.hasAttribute('title') || th.hasAttribute('data-sy-title'))) || b.dataset.syTip){ b.dataset.syTip = 1; b.title = TIP[d]; }   // 열 제목에 말풍선이 따로 있으면 그것을 그대로
    });
  }
  function bind(root, get, set, types){
    if(!root || root._sySortBound) return; root._sySortBound = 1;
    root.addEventListener('click', e=>{ const b = e.target.closest('[data-sy-sort]'); if(!b || !root.contains(b)) return; const k = b.dataset.sySort; const s = next(get(), k, (types||{})[k]); set(s); paint(root, s); });
    paint(root, get());
  }
  const blank = v => v==null || v==='' || (typeof v==='number' && isNaN(v));
  const numOf = v => typeof v==='number' ? v : (s=>s==='' || s==='-' ? NaN : Number(s))(String(v).replace(/[^0-9.\-]/g, ''));
  function cmp(st, val, types){
    const t = (types||{})[st.k], d = st.d<0 ? -1 : 1;
    const conv = t==='num' ? v => blank(v) ? null : numOf(v) : t==='date' ? v => blank(v) ? null : String(v).replace(/\D/g, '') : v => blank(v) ? null : String(v).trim();
    return (a, b) => { const x = conv(val(a, st.k)), y = conv(val(b, st.k)), bx = blank(x), by = blank(y);
      if(bx || by) return (bx?1:0) - (by?1:0);
      return d * (t==='num' ? x-y : t==='date' ? (x<y ? -1 : x>y ? 1 : 0) : x.localeCompare(y, 'ko')); };
  }
  return { next, paint, bind, cmp, dir:dirOf };
})();
