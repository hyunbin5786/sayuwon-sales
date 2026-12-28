// ▣ js/rentrule.js — 대관 규정 및 상품 공통 (2026-12-28): 기록 줄(rentdb) 읽기 · 처음 내용 · 칸 글 모양 · 자세히 보기 — 대관 규정 및 상품(js/rent.js · 오른쪽 열) · 대관고객 응대(js/rentcs.js · 「대관 규정 및 상품」 보기 창)가 같이 씀
//  저장 모양은 그대로: 공유 기록(calls) id rentdb · 통화 구분 「대관규정」 · 수정 기록 칸 {rows:[{id, item, basis, price, extra, place, note}], trash, log, …} — 저장은 js/rent.js 만
//  아직 아무도 고치지 않았으면 DEFAULT(2026-11-24 노션 표 + 웨딩 · 돌잔치 · 룩북 · CF 금액 안내)를 보여 줌 · 모양은 css/rentrule.css
window.SY_RENT = (function(){
  const esc = s => SY.esc(s);
  const ID='rentdb', TYPE='대관규정';
  const COLS = [['item','항목',1],['basis','산출 기준'],['price','기준 금액'],['extra','추가 대관 · 추가 항목'],['place','장소'],['note','기타 조건']];   // [저장 이름, 화면 이름, 꼭 넣기]
  const PLACE_ALL='소요헌/경전/별유동천/현암/사담 수변 무대/유원 사야정/명정/심포니6/매원평전';
  const NOTE_FILM='• 요일 구분 없이 동일한 기준 적용\n• 일반 관람객과 병행하여 운영\n• 대관 가능시간 : 07:00-11:00 or 16:00-20:00\n• 계약 시 저작권 및 촬영 결과물의 활용, 노출 범위를 사유원과 사전 협의 후 명시';
  const DEFAULT = [
    {id:'r1', item:'룩북, 드라마, 영화, 뮤직비디오', basis:'4시간', price:'32,000,000원\n(10% 조정 28,800,000원 · 20% 조정 25,600,000원)', extra:'추가 1시간당 8,000,000원', place:PLACE_ALL, note:NOTE_FILM},
    {id:'r2', item:'CF, 광고', basis:'4시간', price:'48,000,000원\n(10% 조정 43,200,000원 · 20% 조정 38,400,000원)', extra:'추가 1시간당 12,000,000원', place:PLACE_ALL, note:NOTE_FILM},
    {id:'r3', item:'공연', basis:'', price:'', extra:'', place:'소요헌/경전/현암/사담 수변 무대/유원 사야정/명정/심포니6/매원평전', note:''},
    {id:'r4', item:'요가', basis:'1인', price:'30,000원', extra:'', place:'소요헌/경전/심포니6/매원평전', note:''},
    {id:'r5', item:'웨딩', basis:'60인 (주류는 10인)\n준비 대관 및 본 대관 포함', price:'총 40,200,000원\n12,000,000원 (1인 식대 / 200,000원)\n4,200,000원 (1인 입장권 / 70,000원)\n700,000원 (1인 주류 / 70,000원)\n24,000,000원 (대관료 · 준비 대관 및 본 대관)', extra:'', place:'경전/별유동천/매원평전',
      note:'• 관람료 별도\n• 최소 15명 / 최대 30명\n• 위 항목 외 웨딩 진행에 필요한 모든 제반 사항은 주최 측에서 직접 준비하고 비용을 부담\n• 대관료는 준비 대관 및 본 대관을 포함'},
    {id:'r6', item:'(야외식음) 돌잔치', basis:'10명 (음료는 2인)\n공간 대여는 4시간', price:'총 16,800,000원부터\n700,000원 (1인 관람료 / 70,000원)\n2,000,000원 (1인 식사 / 200,000원)\n140,000원 (1인 음료 / 70,000원)\n12,000,000원 (대관료 · 4시간)', extra:'플라워-돌상 (조화 / 900,000원부터)\n플라워-돌상 (생화 / 1,500,000원부터)\n포토-모네프랑 (1,200,000원부터)', place:'경전/매원평전',
      note:'• 플라워(돌상) 및 포토 비용은 선택 사항이며, 표기 금액은 시작가입니다. 세부 구성에 따라 최종 금액이 달라질 수 있습니다.\n• 총금액(16,800,000원부터) = 기본 비용 2,700,000원 + 대관료 12,000,000원 + 생화 돌상 · 포토 2,100,000원'},
    {id:'r7', item:'(실내) 자체 세미나', basis:'1시간', price:'500,000원', extra:'', place:'몽몽차방, 당두봉갈', note:''},
    {id:'r8', item:'(실내) PPT 세미나', basis:'30분', price:'500,000원', extra:'', place:'몽몽차방, 당두봉갈', note:''},
    {id:'r9', item:'(단체행사)', basis:'', price:'', extra:'', place:'(100명 내외) 사담 수변 무대/심포니6/매원평전\n(50명 내외) 소요헌 사담 수변 무대/명정\n(30명 내외) 유원 사야정\n(10인 이하) 소요헌, 현암, 유원 사야정', note:''},
  ];
  // 받은 기록들에서 대관 규정 줄 → {rows, log, trash, rest(모르는 칸까지 그대로), item}
  function fromItems(items){ const it=(items||[]).find(x=>x.id===ID && !x.deleted); let h=null; try{ h=JSON.parse((it && it.history)||'null'); }catch(_){}
    return it && h && Array.isArray(h.rows) ? {rows:h.rows, log:Array.isArray(h.log)?h.log:[], trash:Array.isArray(h.trash)?h.trash:[], rest:h, item:it} : {rows:DEFAULT.map(r=>({...r})), log:[], trash:[], rest:{}, item:null}; }
  const lines = v => String(v||'').split('\n').map(s=>s.trim()).filter(Boolean);
  const first = v => lines(v)[0] || '';
  const places = v => String(v||'').split(/[\/,\n]+/).map(s=>s.replace(/^\([^)]*\)\s*/,'').trim()).filter(Boolean);
  const placeShort = v => { const p=places(v); return p.length>2 ? `${p.slice(0,2).join(' · ')} 외 ${p.length-2}곳` : p.join(' · '); };
  // 칸 글 모양: 글(• 줄은 점) · 금액(첫 줄 크게 + 내역) · 장소(이름표)
  const block = v => lines(v).length ? `<div class="pk-txt">${lines(v).map(s=>`<p class="${/^[•·\-※]/.test(s)?'bul':''}">${esc(s.replace(/^[•·\-]\s*/,''))}</p>`).join('')}</div>` : '';
  const price = v => { const L=lines(v); if(!L.length) return ''; return `<div class="pk-price"><b>${esc(L[0])}</b>${L.length>1?`<ul>${L.slice(1).map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:''}</div>`; };
  const chips = v => { const L=lines(v); if(!L.length) return ''; return L.map(s=>{ const m=s.match(/^(\([^)]*\))\s*(.*)$/); return `<div class="pk-pl">${m?`<small>${esc(m[1])}</small>`:''}${places(m?m[2]:s).map(p=>`<span class="pk-chip">${esc(p)}</span>`).join('')}</div>`; }).join(''); };
  // 항목 하나의 모든 칸 (대관 규정 및 상품 오른쪽 열 · 예전 옆 보기와 같은 모양) — top = 맨 위 단추 줄 HTML
  function detailHTML(r, top){ if(!r) return '';
    const sec = (l, html) => html ? `<section class="pk-sec"><h3>${l}</h3>${html}</section>` : '';
    return (top ? `<div class="pk-top">${top}</div>` : '')
      + `<h2 class="pk-title">${esc(first(r.item))}</h2>${lines(r.item).length>1?`<p class="hint">${esc(lines(r.item).slice(1).join(' · '))}</p>`:''}`
      + `<dl class="pk-props"><dt>산출 기준</dt><dd>${lines(r.basis).map(esc).join('<br>')||'<span class="hint">—</span>'}</dd><dt>기준 금액</dt><dd>${esc(first(r.price))||'<span class="hint">—</span>'}</dd><dt>장소</dt><dd>${places(r.place).length ? `${places(r.place).length}곳` : '<span class="hint">—</span>'}</dd></dl>`
      + sec('기준 금액 · 내역', price(r.price)) + sec('추가 대관 · 추가 항목', block(r.extra)) + sec('장소', chips(r.place)) + sec('기타 조건', block(r.note)); }
  // 찾기: 모든 칸에서 (띄어쓰기 · 대소문자 무시)
  const hit = (r, q) => { q=String(q||'').trim().toLowerCase().replace(/\s/g,''); return !q || COLS.map(([k])=>r[k]||'').join(' ').toLowerCase().replace(/\s/g,'').includes(q); };
  return Object.freeze({ID, TYPE, COLS, DEFAULT, fromItems, lines, first, places, placeShort, block, price, chips, detailHTML, hit});
})();
