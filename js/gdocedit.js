// 안내서 · 서약서 편집기 (gdoc.html?d=guide|pledge&edit=1 · 단체 화면 문서 허브 톱니 › 「안내서 관리」 · 「서약서 관리」 창 안 · 2026-12-23 운영팀 「편집기처럼 · pdf 로 출력되었을 때 문서에 딱 떨어지게」)
// ===== 문서 편집기 =====
//  종이(A4 · 위아래 14mm · 좌우 12mm = css/gdoc.css @page) 위에 고객 화면과 같은 모양으로 그리고, 그 자리에서 바로 고친다 — 인쇄 규칙(html.gd-pr)을 늘 켜 두어 쪽 나눔 = 인쇄 · PDF 결과
//  쪽: 덩어리(문단 · 목록 한 줄 · 상자 · 표 · 그림 …)가 쪽 끝을 넘으면 다음 쪽으로 밀어 보이고(인쇄도 같음 — 덩어리는 쪽에서 갈라지지 않음) · 제목은 다음 덩어리와 같은 쪽 · 「쪽 나눔」 덩어리 뒤는 새 쪽
//  창(단체 화면 js/group/23-doc-cfg.js)과는 window.GDE 로: init(글, {onChange}) · get() = 저장할 글 · 서버는 부르지 않음 (저장은 창이)
//  글 안의 {단체명} {결제기한} {답사기한} {대표번호} {전화시간} 은 그때 값 칩으로 보임 (지울 수 있음 · 「값 넣기」 로 넣음)
(function(){
  const Q = new URLSearchParams(location.search);
  if(Q.get('edit')!=='1' || !window.GD_R) return;
  const R = GD_R, D = R.D, esc = SY.esc, DEF = GDOC_TEXT[D];
  const MM = 96/25.4, PAGE_H = 269*MM, MARGIN = 14*MM, GAP = 28, SHEET = PAGE_H + 2*MARGIN, STRIDE = SHEET + GAP;
  const VARS = ['단체명', '결제기한', '답사기한', '대표번호', '전화시간'];
  const TEXT_K = [['p','문단'], ['b','굵은 문단'], ['h','소제목'], ['ul','목록'], ['ol','번호 목록'], ['box','강조 상자'], ['note','작은 글']];
  const OTHER_K = [['table','표'], ['img','그림'], ['link','바로가기'], ['visit','사전답사 신청 링크'], ['info','방문 정보 표'], ['pb','쪽 나눔']];
  const NAME = Object.fromEntries([...TEXT_K, ...OTHER_K]);
  const CE = 'contenteditable="true" spellcheck="false"';
  const DEL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>';
  let onChange = null, cur = null;   // cur = 지금 고르고 있는 덩어리(.gde-b)

  // ---------- 글 ↔ 칸 ----------
  const chip = k => `<span class="gde-var" contenteditable="false" data-v="${k}" title="{${k}} · 그때 값">${esc(R.fill('{'+k+'}'))}</span>`;
  const rich = s => esc(String(s==null ? '' : s)).replace(/\{(단체명|결제기한|답사기한|대표번호|전화시간)\}/g, (_, k)=>chip(k)).replace(/\n/g, '<br>');
  const liHTML = s => { const t=String(s||''), m=t.match(/^([^:：{}]{1,24})([:：]\s+)([\s\S]+)$/); return m ? `<b>${rich(m[1])}</b>${esc(m[2])}${rich(m[3])}` : rich(t); };   // 「이름: 설명」 은 이름이 굵게 (고객 화면 li 와 같게)
  //  칸의 글 (칩 = {이름} · 줄바꿈 · 하위 목록은 빼고)
  function plain(el){ let out='';
    const walk = n => { for(const c of n.childNodes){
      if(c.nodeType===3){ out += c.data; continue; }
      if(c.nodeType!==1) continue;
      if(c.classList.contains('gde-var')){ out += '{'+c.dataset.v+'}'; continue; }
      if(c.classList.contains('gde-fix')) continue;
      const t=c.tagName; if(t==='BR'){ out += '\n'; continue; } if(t==='UL' || t==='OL') continue;
      const blk = /^(DIV|P|LI|H\d)$/.test(t); if(blk && out && !out.endsWith('\n')) out += '\n'; walk(c); if(blk && !out.endsWith('\n')) out += '\n'; } };
    if(el) walk(el);
    return out.replace(/[\u00a0\u3000]/g, ' ').replace(/[\u200b\ufeff]/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n+$/, '').replace(/^\n+/, ''); }
  const kindOf = b => ['info','visit','pb','img','link','table','ul','ol','h','b','box','note','p'].find(k => b[k]!=null && b[k]!==false) || 'p';
  const listHTML = (arr, tag) => `<${tag}>${(arr||[]).map((x, i)=>Array.isArray(x) ? '' : `<li>${liHTML(x)}${Array.isArray(arr[i+1]) && arr[i+1].length ? `<ul>${arr[i+1].map(y=>`<li>${liHTML(y)}</li>`).join('')}</ul>` : ''}</li>`).join('') || '<li><br></li>'}</${tag}>`;
  const tools = (cls, what) => `<span class="gde-tools ${cls}" contenteditable="false">${SY.dragHandle('끌어서 순서 바꾸기')}<button type="button" class="ic-btn gde-del" title="${what} 빼기" aria-label="${what} 빼기">${DEL}</button></span>`;
  function blockHTML(b){
    const k = kindOf(b), j = {};
    let inner = '';
    if(k==='p') inner = `<p ${CE}>${rich(b.p)}</p>`;
    else if(k==='b') inner = `<p class="gde-bold" ${CE}>${rich(b.b)}</p>`;
    else if(k==='h') inner = `<h3 ${CE}>${rich(b.h)}</h3>`;
    else if(k==='box') inner = `<div class="gd-box" ${CE}>${rich(b.box)}</div>`;
    else if(k==='note') inner = `<p class="gd-note"><span class="gde-fix" contenteditable="false">※ </span><span class="gde-tx" ${CE}>${rich(b.note)}</span></p>`;
    else if(k==='ul' || k==='ol') inner = listHTML(b[k], k).replace(/^<(ul|ol)>/, `<$1 ${CE}>`);
    else if(k==='table'){ const T = b.table && b.table.length ? b.table : [['', ''], ['', '']];
      inner = `<div class="gd-tw"><table class="gd-tbl"><thead><tr>${T[0].map(c=>`<th ${CE}>${rich(c)}</th>`).join('')}</tr></thead><tbody>${T.slice(1).map(r=>`<tr>${r.map(c=>`<td ${CE}>${rich(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
    else if(k==='img'){ j.img=b.img||''; j.alt=b.alt||''; inner = b.img ? R.block({img:b.img, alt:b.alt}) : '<figure class="gd-fig gde-empty">그림</figure>'; }
    else if(k==='link'){ j.link=b.link||''; if(b.qr) j.qr=b.qr; if(b.test) j.test=b.test;
      inner = `<div class="gd-link"><div><b ${CE} data-f="label">${rich(b.label||'')}</b><a>${esc(b.link||'https://')}</a></div>${b.qr ? `<img src="${esc(b.qr)}" alt="">` : ''}</div>`; }
    else if(k==='visit') inner = R.block({visit:1, label:b.label||''}).replace(/<b>([\s\S]*?)<\/b>/, (_, x)=>`<b ${CE} data-f="label">${x}</b>`).replace(/<a href="[^"]*"[^>]*>/, '<a>');
    else if(k==='info') inner = R.block({info:1});
    else if(k==='pb') inner = '<div class="gd-pb"></div><span class="gde-pbl" contenteditable="false">쪽 나눔</span>';
    return `<div class="gde-b" data-k="${k}" data-j="${esc(JSON.stringify(j))}">${tools('gde-btools', NAME[k])}${inner}</div>`; }
  const secHTML = s => `<section class="gd-sec" data-s>${tools('gde-stools', '항목')}<h2><span class="gd-no" ${CE} data-f="no">${esc(s.no||'')}</span><span class="gde-st" ${CE} data-f="title">${esc(s.title||'')}</span></h2>${(s.blocks||[]).map(blockHTML).join('')}</section>`;
  //  칸 → 글 한 덩어리 (비면 null)
  function blockOf(w){
    const k = w.dataset.k, j = JSON.parse(w.dataset.j || '{}'), ed = w.querySelector('[contenteditable="true"]');
    if(['p','b','h','box','note'].includes(k)){ const t=plain(ed); return t.trim() ? {[k]:t} : null; }
    if(k==='ul' || k==='ol'){ const out=[];
      ed.querySelectorAll(':scope > li').forEach(li=>{ const t=plain(li).trim(); const sub=[...li.querySelectorAll(':scope > ul > li, :scope > ol > li')].map(x=>plain(x).trim()).filter(Boolean);
        if(t) out.push(t); else if(sub.length && !out.length) out.push('');
        if(sub.length) out.push(sub); });
      return out.filter(x=>Array.isArray(x) || x).length ? {[k]:out} : null; }
    if(k==='table'){ const rows=[...w.querySelectorAll('tr')].map(tr=>[...tr.children].map(c=>plain(c).trim())); return rows.some(r=>r.some(Boolean)) ? {table:rows} : null; }
    if(k==='img') return j.img ? {img:j.img, alt:j.alt||''} : null;
    if(k==='link'){ if(!j.link) return null; const o={link:j.link, label:plain(w.querySelector('[data-f="label"]'))}; if(j.qr) o.qr=j.qr; if(j.test) o.test=j.test; return o; }
    if(k==='visit') return {visit:1, label:plain(w.querySelector('[data-f="label"]')) || '사전 답사 신청하기'};
    if(k==='info') return {info:1};
    if(k==='pb') return {pb:1};
    return null; }
  function get(){ const P=paper(), q=s=>P.querySelector(s);
    const doc = { title:plain(q('[data-f="title"].gde-h1')), en:plain(q('[data-f="en"]')), lead:plain(q('[data-f="lead"]')),
      sections:[...P.querySelectorAll('[data-s]')].map(s=>({ no:plain(s.querySelector('[data-f="no"]')).trim(), title:plain(s.querySelector('[data-f="title"]')).trim(), blocks:[...s.querySelectorAll(':scope > .gde-b')].map(blockOf).filter(Boolean) })) };
    if('oath' in DEF){ doc.oath=plain(q('[data-f="oath"]')); doc.to=plain(q('[data-f="to"]')); }
    return doc; }

  // ---------- 그리기 ----------
  const paper = () => document.getElementById('gdeDoc');
  function paint(doc){
    R.setTX({...DEF, ...doc});
    const lead = D==='pledge' ? `<div class="gd-box gd-lead" ${CE} data-f="lead">${rich(doc.lead)}</div>` : `<p class="gd-lead" ${CE} data-f="lead">${rich(doc.lead)}</p>`;
    let end = '';
    if(D==='pledge'){ const w=document.createElement('div'); w.innerHTML=R.signTable();
      const o=w.querySelector('.gd-oath'), t=w.querySelector('.gd-to');
      if(o){ o.setAttribute('contenteditable', 'true'); o.setAttribute('spellcheck', 'false'); o.dataset.f='oath'; o.innerHTML=rich(doc.oath); }
      if(t){ t.setAttribute('contenteditable', 'true'); t.setAttribute('spellcheck', 'false'); t.dataset.f='to'; t.innerHTML=rich(doc.to); }
      end = w.innerHTML; }
    document.getElementById('gdMain').innerHTML = `<div class="gde-bar" id="gdeBar">
        <select class="sy-sel" id="gdeKind" aria-label="덩어리 종류" title="고른 덩어리의 종류">${TEXT_K.map(([k, n])=>`<option value="${k}">${n}</option>`).join('')}${OTHER_K.map(([k, n])=>`<option value="${k}" disabled hidden>${n}</option>`).join('')}</select>
        <select class="sy-sel" id="gdeIns" aria-label="넣기"><option value="">＋ 넣기</option>${[...TEXT_K, ...OTHER_K].map(([k, n])=>`<option value="${k}">${n}</option>`).join('')}</select>
        <select class="sy-sel" id="gdeVar" aria-label="값 넣기"><option value="">{ } 값 넣기</option>${VARS.map(v=>`<option value="${v}">${v}</option>`).join('')}</select>
        <button type="button" class="btn sm" id="gdeSec">＋ 항목</button>
        <span class="gde-ctx" id="gdeCtx"></span><span class="gde-sp"></span><b class="gde-pages" id="gdePages"></b></div>
      <div class="gde-desk"><article class="gd-doc" id="gdeDoc">
        <div class="gde-gaps" id="gdeGaps" aria-hidden="true"></div>
        <header class="gd-dh"><div class="gd-han">${esc(GDOC_ORG.han)}</div><h1 class="gde-h1" ${CE} data-f="title">${esc(doc.title)}</h1><div class="gd-en" ${CE} data-f="en">${esc(doc.en)}</div></header>
        ${lead}<div class="gde-secs" id="gdeSecs">${(doc.sections||[]).map(secHTML).join('')}</div>${end}
        <footer class="gd-ft"><b>${esc(GDOC_ORG.name)} ${esc(GDOC_ORG.han)}</b><span>${esc(GDOC_ORG.addr)} · ${esc(GDOC_ORG.tel)} · ${esc(GDOC_ORG.mail)}</span></footer>
      </article></div>`;
    wire(); cur=null; ctx(); relayout(); }
  function wire(){
    const S = document.getElementById('gdeSecs');
    SY.sortable(S, {item:'[data-s]', handle:'.gde-stools .sy-drag', onEnd:()=>changed(true)});
    S.querySelectorAll('[data-s]').forEach(wireSec);
    paper().querySelectorAll('img').forEach(im=>{ if(!im.complete) im.addEventListener('load', ()=>relayout(), {once:true}); }); }
  const wireSec = s => SY.sortable(s, {item:'.gde-b', handle:'.gde-btools .sy-drag', onEnd:()=>changed(true)});

  // ---------- 쪽 나누기 (인쇄와 같은 규칙) ----------
  const ATOMS = '.gd-dh, .gd-lead, .gd-sec > h2, .gde-b > p, .gde-b > h3, .gde-b > .gd-box, .gde-b > .gd-tw, .gde-b > .gd-info, .gde-b > figure, .gde-b > .gd-link, .gde-b > :is(ul,ol) > li, .gde-b > .gd-pb, .gd-oath, .gd-signt, .gd-to, .gd-ft';
  let lt = 0;
  function relayout(){ clearTimeout(lt); lt = setTimeout(doLayout, 0); }
  function doLayout(){
    const P = paper(); if(!P) return;
    P.querySelectorAll('[data-gde-push]').forEach(x=>{ x.style.marginTop=''; delete x.dataset.gdePush; });
    const A = [...P.querySelectorAll(ATOMS)], top0 = () => P.getBoundingClientRect().top;
    const top = a => a.getBoundingClientRect().top - top0();
    const keep = i => { const a=A[i], b=A[i+1]; if(!b || a.classList.contains('gd-pb')) return false; return getComputedStyle(a).breakAfter==='avoid' || getComputedStyle(b).breakBefore==='avoid'; };
    const push = (a, y) => { for(let k=0; k<4; k++){ const d = y - top(a); if(Math.abs(d) < .5) break; const m=parseFloat(getComputedStyle(a).marginTop)||0; a.style.marginTop=(m+d)+'px'; a.dataset.gdePush='1'; } };
    let n = 0, i = 0;
    while(i < A.length){
      const a=A[i], t=top(a), b=t+a.getBoundingClientRect().height, pTop=MARGIN+n*STRIDE;
      if(b > pTop+PAGE_H+.5 && t > pTop+1){ let j=i; while(j>0 && keep(j-1) && top(A[j-1]) > pTop+1) j--; n++; push(A[j], MARGIN+n*STRIDE); i=j+1; continue; }
      if(a.classList.contains('gd-pb') && i+1 < A.length){ n++; push(A[i+1], MARGIN+n*STRIDE); i+=2; continue; }
      i++; }
    const pages = n+1; P.style.minHeight = (pages*STRIDE - GAP)+'px';
    document.getElementById('gdeGaps').innerHTML = Array.from({length:pages}, (_, k)=>`<div class="gde-gap" style="top:${(k+1)*STRIDE - GAP}px;height:${GAP}px"><span>${k+1} / ${pages}</span></div>`).join('');
    document.getElementById('gdePages').textContent = `${pages}쪽`; }
  window.addEventListener('resize', relayout);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);

  // ---------- 고르기 · 고친 것 알림 ----------
  let ct = 0;
  function changed(now){ if(now) relayout(); else { clearTimeout(ct); ct = setTimeout(relayout, 200); } if(onChange) onChange(); }
  document.addEventListener('input', ()=>changed(false));
  document.addEventListener('focusin', ev=>{ const w = ev.target.closest && ev.target.closest('.gde-b'); if(w!==cur){ if(cur) tidy(cur); cur=w; ctx(); } });
  //  덩어리를 떠나면 다시 그림 (굵은 이름 · 값 칩 모양을 되찾음 · 빈 덩어리는 뺌)
  function tidy(w){ if(!w.isConnected || w.dataset.k==='table' || !['p','b','h','box','note','ul','ol'].includes(w.dataset.k)) return;
    const b = blockOf(w); if(!b){ w.remove(); changed(true); return; }
    const x = document.createElement('div'); x.innerHTML = blockHTML(b); const nw = x.firstElementChild;
    if(nw.innerHTML !== w.innerHTML) w.replaceWith(nw); }
  //  고른 덩어리 종류 · 그 덩어리의 칸 (그림 파일 · 바로가기 주소 · 표 줄 · 칸)
  const imgs = () => [...new Set([...Object.values(GDOC_TEXT).flatMap(d=>d.sections.flatMap(s=>s.blocks.flatMap(b=>[b.img, b.qr]))), ...[...paper().querySelectorAll('.gde-b')].flatMap(w=>{ const j=JSON.parse(w.dataset.j||'{}'); return [j.img, j.qr]; })].filter(Boolean))];
  const optImgs = (v, none) => (none ? `<option value="">${none}</option>` : '') + imgs().map(p=>`<option value="${esc(p)}"${p===v ? ' selected' : ''}>${esc(p.replace(/^img\/gdoc\//, ''))}</option>`).join('');
  function ctx(){
    const K = document.getElementById('gdeKind'), C = document.getElementById('gdeCtx'); if(!K) return;
    const k = cur ? cur.dataset.k : '';
    K.disabled = !cur || !NAME[k] || !TEXT_K.some(x=>x[0]===k); K.value = k && NAME[k] ? k : 'p';
    [...K.options].forEach(o=>{ o.hidden = !TEXT_K.some(x=>x[0]===o.value) && o.value!==k; });
    const j = cur ? JSON.parse(cur.dataset.j||'{}') : {};
    C.innerHTML = k==='img' ? `<select class="sy-sel" data-cj="img" aria-label="그림 파일">${optImgs(j.img, '그림 고르기')}</select><input type="text" class="gde-in" data-cj="alt" value="${esc(j.alt||'')}" placeholder="그림 설명" maxlength="120">`
      : k==='link' ? `<input type="url" class="gde-in gde-url" data-cj="link" value="${esc(j.link||'')}" placeholder="https://" maxlength="300" aria-label="바로가기 주소"><select class="sy-sel" data-cj="qr" aria-label="QR 그림">${optImgs(j.qr, 'QR 없음')}</select>`
      : k==='table' ? `<button type="button" class="btn sm" data-tb="r+">＋ 줄</button><button type="button" class="btn sm" data-tb="r-">− 줄</button><button type="button" class="btn sm" data-tb="c+">＋ 칸</button><button type="button" class="btn sm" data-tb="c-">− 칸</button>`
      : ''; }
  //  그림 · 바로가기 칸을 고치면 그 덩어리를 다시 그림
  document.addEventListener('change', ev=>{ const t=ev.target;
    if(t.dataset && t.dataset.cj && cur){ const j=JSON.parse(cur.dataset.j||'{}'), b=blockOf(cur) || {[cur.dataset.k]:''};
      j[t.dataset.cj] = t.value.trim();
      const nb = cur.dataset.k==='img' ? {img:j.img, alt:j.alt} : {link:j.link, label:(b.label||''), ...(j.qr ? {qr:j.qr} : {}), ...(j.test ? {test:j.test} : {})};
      if(cur.dataset.k==='link' && j.link && !/^https:\/\/\S{3,}$/.test(j.link)){ SY.toast('바로가기는 https:// 로 시작하는 주소만 넣을 수 있습니다'); }
      const x=document.createElement('div'); x.innerHTML=blockHTML(nb); const nw=x.firstElementChild; nw.dataset.j=JSON.stringify(j); cur.replaceWith(nw); cur=nw; ctx(); changed(true); return; }
    if(t.id==='gdeKind' && cur) toKind(cur, t.value);
    if(t.id==='gdeIns' && t.value){ insert(t.value); t.value=''; }
    if(t.id==='gdeVar' && t.value){ const v=t.value; t.value=''; putVar(v); } });

  // ---------- 종류 바꾸기 · 넣기 · 빼기 ----------
  const textOf = w => { const b=blockOf(w); if(!b) return ''; const k=kindOf(b); return k==='ul' || k==='ol' ? b[k].flatMap(x=>Array.isArray(x) ? x : [x]).join('\n') : String(b[k]||''); };
  const fresh = (k, t) => k==='ul' || k==='ol' ? {[k]: String(t||'').split('\n').map(x=>x.trim()).filter(Boolean)} : {[k]: String(t||'')};
  function toKind(w, k){ if(!TEXT_K.some(x=>x[0]===k) || !TEXT_K.some(x=>x[0]===w.dataset.k) || w.dataset.k===k) return;
    const x=document.createElement('div'); x.innerHTML=blockHTML(fresh(k, textOf(w))); const nw=x.firstElementChild; w.replaceWith(nw); cur=nw; focusEnd(nw); ctx(); changed(true); }
  const NEW = { p:{p:''}, b:{b:''}, h:{h:''}, ul:{ul:['']}, ol:{ol:['']}, box:{box:''}, note:{note:''}, table:{table:[['', ''], ['', '']]}, img:{img:''}, link:{link:'', label:''}, visit:{visit:1, label:'사전 답사 신청하기'}, info:{info:1}, pb:{pb:1} };
  function insert(k){
    let at = cur, sec = cur ? cur.closest('[data-s]') : document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-s]');
    if(!sec) sec = [...paper().querySelectorAll('[data-s]')].pop();
    if(!sec){ SY.toast('먼저 「＋ 항목」 으로 본문 항목을 만들어 주세요'); return; }
    const x=document.createElement('div'); x.innerHTML=blockHTML(JSON.parse(JSON.stringify(NEW[k]))); const nw=x.firstElementChild;
    if(at && at.parentNode===sec) at.after(nw); else sec.appendChild(nw);
    cur=nw; focusEnd(nw); ctx(); changed(true); }
  function addSec(){
    const S=document.getElementById('gdeSecs'), n=S.querySelectorAll('[data-s]').length+1, sec=cur ? cur.closest('[data-s]') : null;
    const x=document.createElement('div'); x.innerHTML=secHTML({no:String(n).padStart(2, '0'), title:'', blocks:[{p:''}]}); const ns=x.firstElementChild;
    if(sec) sec.after(ns); else S.appendChild(ns);
    wireSec(ns); const t=ns.querySelector('[data-f="title"]'); t.focus(); changed(true); }
  function focusEnd(w){ const e = w.querySelector('[contenteditable="true"]'); if(!e) return; e.focus();
    const r=document.createRange(); r.selectNodeContents(e.matches('ul,ol') ? (e.querySelector('li:last-child') || e) : e); r.collapse(false); const s=getSelection(); s.removeAllRanges(); s.addRange(r); }
  //  값 칩 넣기 — 고르기 칸을 누르기 전의 글쇠 자리(SEL)에
  let SEL = null;
  const saveSel = () => { const s=getSelection(); if(!s.rangeCount) return; const r=s.getRangeAt(0), n=r.startContainer, el=n.nodeType===1 ? n : n.parentElement;
    const P=paper(); if(el && P && el.closest('[contenteditable="true"]') && P.contains(el)) SEL=r.cloneRange(); };
  document.addEventListener('selectionchange', ()=>{ saveSel(); if(!SEL) return; const n=SEL.startContainer, el=n.nodeType===1 ? n : n.parentElement, w=el && el.closest('.gde-b');   // 글쇠가 든 덩어리 = 고른 덩어리
    if(w && w!==cur){ if(cur) tidy(cur); cur=w; ctx(); } });
  function putVar(v){ const n = SEL && SEL.startContainer, el = n && (n.nodeType===1 ? n : n.parentElement), host = el && el.closest('[contenteditable="true"]');
    if(!host || !host.isConnected || !paper().contains(host)){ SY.toast('넣을 자리를 먼저 눌러 주세요'); return; }
    host.focus(); const s=getSelection(); s.removeAllRanges(); s.addRange(SEL);
    document.execCommand('insertHTML', false, chip(v)); changed(true); }
  document.addEventListener('click', ev=>{ const t=ev.target; if(!t.closest) return;
    if(t.closest('#gdeSec')){ addSec(); return; }
    const del = t.closest('.gde-del');
    if(del){ const w = del.closest('.gde-b');
      if(w){ const prev = w.previousElementSibling && w.previousElementSibling.classList.contains('gde-b') ? w.previousElementSibling : null; w.remove(); if(cur===w) cur=null; if(prev) focusEnd(prev); ctx(); changed(true); return; }
      const s = del.closest('[data-s]'); if(s){ const nm = plain(s.querySelector('[data-f="title"]')).trim() || '이 항목';
        SY.ask(`「${esc(nm)}」 항목을 뺄까요?`, ()=>{ s.remove(); cur=null; ctx(); changed(true); }, '빼기'); }
      return; }
    const tb = t.closest('[data-tb]');
    if(tb && cur && cur.dataset.k==='table'){ const T=cur.querySelector('table'), op=tb.dataset.tb, ncol=T.rows[0].cells.length;
      if(op==='r+'){ const tr=T.tBodies[0].insertRow(-1); for(let c=0; c<ncol; c++){ const td=tr.insertCell(-1); td.setAttribute('contenteditable', 'true'); td.setAttribute('spellcheck', 'false'); } }
      if(op==='r-' && T.tBodies[0].rows.length>1) T.tBodies[0].deleteRow(-1);
      if(op==='c+'){ [...T.rows].forEach((tr, i)=>{ const c=document.createElement(i===0 ? 'th' : 'td'); c.setAttribute('contenteditable', 'true'); c.setAttribute('spellcheck', 'false'); tr.appendChild(c); }); }
      if(op==='c-' && ncol>1) [...T.rows].forEach(tr=>tr.lastElementChild.remove());
      changed(true); return; }
    //  덩어리 밖 · 그림 · 표 · 방문 정보를 누르면 그 덩어리를 고름
    const w = t.closest('.gde-b'); if(w && w!==cur){ if(cur) tidy(cur); cur=w; ctx(); } });

  // ---------- 글쇠 ----------
  document.addEventListener('keydown', ev=>{
    const host = ev.target.closest && ev.target.closest('[contenteditable="true"]'); if(!host || !paper().contains(host)) return;
    const w = host.closest('.gde-b'), k = w ? w.dataset.k : '';
    if(ev.key==='Enter' && !ev.isComposing){
      if(host.dataset.f && !['oath','lead'].includes(host.dataset.f) || ['th','td'].includes(host.tagName.toLowerCase()) || host.dataset.f==='label'){ ev.preventDefault(); return; }   // 제목 · 번호 · 표 칸 = 한 줄
      if(host.dataset.f==='oath' || host.dataset.f==='lead' || k==='box' || k==='note' || ev.shiftKey){ ev.preventDefault(); document.execCommand('insertLineBreak'); return; }
      if(k==='ul' || k==='ol'){ const s=getSelection(), li = s.anchorNode && (s.anchorNode.nodeType===1 ? s.anchorNode : s.anchorNode.parentElement).closest('li');
        if(li && !plain(li).trim() && !li.querySelector('ul,ol')){ ev.preventDefault(); if(li.parentElement.closest('li')) indent(true); else { li.remove(); newPAfter(w); } }
        return; }   // 목록 안 Enter = 새 줄(브라우저) · 빈 하위 줄에서 Enter = 한 단계 위로 · 빈 줄에서 Enter = 목록 끝내고 문단
      if(k==='p' || k==='b' || k==='h'){ ev.preventDefault(); splitTo(host, w); return; } }
    if(ev.key==='Tab' && (k==='ul' || k==='ol')){ ev.preventDefault(); indent(ev.shiftKey); return; }
    if(ev.key==='Backspace' && w && ['p','b','h','box','note'].includes(k) && !plain(host).length){ ev.preventDefault(); const prev=w.previousElementSibling; w.remove(); cur=null; if(prev && prev.classList.contains('gde-b')) focusEnd(prev); ctx(); changed(true); } });
  //  문단 Enter = 글쇠 뒤 글을 새 문단으로
  function splitTo(host, w){ const s=getSelection(); if(!s.rangeCount) return; const r=s.getRangeAt(0); r.deleteContents();
    const tail=document.createRange(); tail.setStart(r.endContainer, r.endOffset); tail.setEnd(host, host.childNodes.length);
    const box=document.createElement('div'); box.appendChild(tail.extractContents()); const rest=plain(box);
    newPAfter(w, rest, true); }
  function newPAfter(w, text, atStart){ const x=document.createElement('div'); x.innerHTML=blockHTML({p:text||''}); const nw=x.firstElementChild; w.after(nw); if(cur && cur!==nw) tidy(cur); cur=nw;
    const e=nw.querySelector('[contenteditable="true"]'); e.focus(); const r=document.createRange(); r.selectNodeContents(e); r.collapse(!!atStart); const s=getSelection(); s.removeAllRanges(); s.addRange(r); ctx(); changed(true); }
  //  목록 Tab = 하위 목록으로 · Shift+Tab = 위로 (두 단계까지)
  function indent(out){ const s=getSelection(); const li = s.anchorNode && (s.anchorNode.nodeType===1 ? s.anchorNode : s.anchorNode.parentElement).closest('li'); if(!li) return;
    const pli = li.parentElement.closest('li');
    if(!out && !pli){ const prev=li.previousElementSibling; if(!prev || li.querySelector('ul,ol')) return; let sub=prev.querySelector(':scope > ul'); if(!sub){ sub=document.createElement('ul'); prev.appendChild(sub); } sub.appendChild(li); }
    else if(out && pli){ const after=[...li.parentElement.children].slice([...li.parentElement.children].indexOf(li)+1); pli.after(li); if(after.length){ const u=document.createElement('ul'); after.forEach(x=>u.appendChild(x)); li.appendChild(u); } const pu=pli.querySelector(':scope > ul'); if(pu && !pu.children.length) pu.remove(); }
    else return;
    const r=document.createRange(); r.selectNodeContents(li.firstChild && li.firstChild.nodeType===3 ? li.firstChild : li); r.collapse(false); s.removeAllRanges(); s.addRange(r); changed(true); }
  //  붙여넣기 = 글만 (서식은 버림)
  document.addEventListener('paste', ev=>{ const host = ev.target.closest && ev.target.closest('[contenteditable="true"]'); if(!host || !paper().contains(host)) return;
    ev.preventDefault(); let t = SY.pasteText ? SY.pasteText(ev.clipboardData) : (ev.clipboardData.getData('text/plain')||'');
    const one = host.dataset.f && !['oath','lead'].includes(host.dataset.f) || /^(TH|TD)$/.test(host.tagName); if(one) t=t.replace(/\s*\n\s*/g, ' ');
    document.execCommand('insertText', false, t); });
  document.addEventListener('drop', ev=>{ if(ev.target.closest && ev.target.closest('#gdeDoc') && !(ev.target.closest('.sy-drag'))) ev.preventDefault(); });   // 글 끌어 놓기 막음 (서식이 섞임)

  window.GDE = {
    init(doc, o){ onChange = o && o.onChange || null; paint(JSON.parse(JSON.stringify(doc || DEF))); },
    get(){ if(cur) tidy(cur); return get(); },
    relayout };
  document.documentElement.classList.add('gde');
  document.getElementById('gdMain').innerHTML = '';
  if(window.parent && window.parent!==window) try{ window.parent.dispatchEvent(new CustomEvent('gde-ready', {detail:D})); }catch(_){}
})();
