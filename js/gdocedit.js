// 안내서 · 서약서 편집기 (gdoc.html?d=guide|pledge&edit=1 · 단체 화면 문서 허브 톱니 › 「안내서 관리」 · 「서약서 관리」 창 안 · 2026-12-23 운영팀 「편집기처럼 · pdf 로 출력되었을 때 문서에 딱 떨어지게」 → 같은 날 「워드처럼 일반 사용자들도 편하게 · 편집기를 통째로 새로」)
// ===== 문서 편집기 (워드처럼) =====
//  종이(A4 · 위아래 14mm · 좌우 12mm = css/gdoc.css @page) 위에 고객 화면과 같은 모양으로 그리고, 본문 전체가 한 장의 글 상자 — 워드처럼 이어서 쓰고 · 여러 줄을 골라 지우고 · Enter · ⌫ 로 나누고 합침
//  위 서식 줄: 되돌리기 · 다시 / 글 모양(본문 · 굵은 본문 · 항목 제목 · 소제목 · 강조 상자 · 작은 글) / 목록 · 번호 목록 · 내어쓰기 · 들여쓰기 / 표 · 그림 · 바로가기 · 사전답사 링크 · 방문 정보 표 · 쪽 나누기 / 값 넣기
//  「항목 제목」 줄이 곧 항목(01 · 02 …) — 번호는 순서대로 저절로 · 그림 · 바로가기 · 방문 정보 표 · 쪽 나누기는 한 덩어리(누르면 고르고 · ⌫ · × 로 뺌)
//  쪽: 인쇄 규칙(html.gd-pr)을 늘 켜 두고, 덩어리(문단 · 목록 한 줄 · 상자 · 표 · 그림 …)가 쪽 끝을 넘으면 다음 쪽으로 밀어 보임(인쇄 · PDF 와 같은 자리) · 「쪽 나누기」 뒤는 새 쪽
//  저장 모양은 예전과 같음(GDOC_TEXT · 서버 gdDocClean 의 sections · blocks) — 창(js/gdoccfg.js)과는 window.GDE: init(글, {onChange, ask}) · get() = 저장할 글 · 서버는 부르지 않음
//  글 안의 {단체명} {결제기한} {답사기한} {대표번호} {전화시간} 은 그때 값 칩(주황)으로 보임 · 「값 넣기」 로 넣음
(function(){
  const Q = new URLSearchParams(location.search);
  if(Q.get('edit')!=='1' || !window.GD_R) return;
  const R = GD_R, D = R.D, esc = SY.esc, DEF = GDOC_TEXT[R.K||D];   // 대관(&r=1)은 rguide · rpledge (2026-12-26)
  const MM = 96/25.4, PAGE_H = 269*MM, MARGIN = 14*MM, GAP = 28, SHEET = PAGE_H + 2*MARGIN, STRIDE = SHEET + GAP;
  const VARS = ['단체명', '결제기한', '답사기한', '대표번호', '전화시간'];
  const STYLES = [['p','본문'], ['b','굵은 본문'], ['h2','항목 제목'], ['h','소제목'], ['box','강조 상자'], ['note','작은 글 (※)']];
  const OBJ = ['img','link','visit','info','pb'];
  const NAME = {table:'표', img:'그림', link:'링크·QR 상자', visit:'사전답사 링크·QR 상자', info:R.rent ? '대관 정보 표' : '방문 정보 표', pb:'쪽 나누기'};   // 대관(&r=1)은 대관에 맞는 낱말 (2026-12-27 · 값 이름 「단체명」 → 「업체명」 도 — 저장 글의 {단체명} 은 그대로)
  const VLAB = v => R.rent && v==='단체명' ? '업체명' : v;
  const CE = 'contenteditable="true" spellcheck="false"';
  const I = {
    undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    ul:'<path d="M9 6h12M9 12h12M9 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="3"/>', ol:'<path d="M10 6h11M10 12h11M10 18h11"/><path d="M4 4v4M3 8h2M3 13.5a1.2 1.2 0 0 1 2.2.6L3 17h2.4"/>',
    out:'<path d="M21 6H11M21 12H11M21 18H11"/><path d="m7 8-4 4 4 4"/>', in:'<path d="M21 6H11M21 12H11M21 18H11"/><path d="m3 8 4 4-4 4"/>',
    table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/>', img:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/>',
    link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', visit:'<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    info:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>', pb:'<path d="M4 4v5h16V4M4 20v-5h16v5"/><path d="M2 12h3M8 12h3M13 12h3M19 12h3"/>',
    x:'<path d="M6 6l12 12M18 6 6 18"/>' };
  const ic = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
  //  알림 글 — 편집기(gdoc.html)에는 알림 칸(#toast)이 없음 → 바깥 단체 화면의 알림 글(창 위에 보임 · css/group.css .toast) · 따로 열었으면 이 쪽 아래에 잠깐 (2026-12-24)
  const say = m => { try{ if(window.parent && window.parent!==window && window.parent.SY && window.parent.document.getElementById('toast')){ window.parent.SY.toast(m, 3200); return; } }catch(_){}
    let t=document.getElementById('toast'); if(!t){ t=document.createElement('div'); t.id='toast'; t.className='gde-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } SY.toast(m, 3200, t); };
  let onChange = null, askFn = null, objSel = null, SEL = null;   // askFn = 바깥 창이 넘겨준 확인 창(SY.ask) · objSel = 고른 덩어리(그림 · 바로가기 …) · SEL = 마지막 글쇠 자리

  // ---------- 글 ↔ 칸 ----------
  const chip = k => `<span class="gde-var" contenteditable="false" data-v="${k}" title="{${VLAB(k)}} · 그때 값">${esc(R.fill('{'+k+'}'))}</span>`;
  const rich = s => esc(String(s==null ? '' : s)).replace(/\{(단체명|결제기한|답사기한|대표번호|전화시간)\}/g, (_, k)=>chip(k)).replace(/\n/g, '<br>');
  const liHTML = s => { const t=String(s||''), m=t.match(/^([^:：{}]{1,24})([:：]\s+)([\s\S]+)$/); return m ? `<b>${rich(m[1])}</b>${esc(m[2])}${rich(m[3])}` : rich(t); };   // 「이름: 설명」 은 이름이 굵게 (고객 화면 li 와 같게)
  //  칸의 글 (칩 = {이름} · 줄바꿈 · 하위 목록 · 빼기 단추는 빼고)
  function plain(el){ let out='';
    const walk = n => { for(const c of n.childNodes){
      if(c.nodeType===3){ out += c.data; continue; }
      if(c.nodeType!==1) continue;
      if(c.classList.contains('gde-var')){ out += '{'+c.dataset.v+'}'; continue; }
      if(c.classList.contains('gde-x') || c.classList.contains('gde-pbl')) continue;
      const t=c.tagName; if(t==='BR'){ out += '\n'; continue; } if(t==='UL' || t==='OL') continue;
      const blk = /^(DIV|P|LI|H\d)$/.test(t); if(blk && out && !out.endsWith('\n')) out += '\n'; walk(c); if(blk && !out.endsWith('\n')) out += '\n'; } };
    if(el) walk(el);
    return out.replace(/[\u00a0\u3000]/g, ' ').replace(/[\u200b\ufeff]/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n+$/, '').replace(/^\n+/, ''); }
  const kindOf = b => ['info','visit','pb','img','link','table','ul','ol','h','b','box','note','p'].find(k => b[k]!=null && b[k]!==false) || 'p';
  const listHTML = (arr, tag) => `<${tag}>${(arr||[]).map((x, i)=>Array.isArray(x) ? '' : `<li>${liHTML(x) || '<br>'}${Array.isArray(arr[i+1]) && arr[i+1].length ? `<ul>${arr[i+1].map(y=>`<li>${liHTML(y) || '<br>'}</li>`).join('')}</ul>` : ''}</li>`).join('') || '<li><br></li>'}</${tag}>`;
  //  한 덩어리(그림 · 바로가기 · 사전답사 링크 · 방문 정보 표 · 쪽 나누기) — 글 상자 안의 고칠 수 없는 섬 · 이름(바로가기 · 사전답사 링크)만 그 자리에서 고침
  //  링크 · QR 상자의 QR 칸 — 올린 QR 그림이 있으면 그것 · 없으면 적은 주소로 저절로(js/qr.js) · 주소도 없으면 빈 칸 · 누르면 QR 그림 올리기 · × = 올린 그림 빼기(다시 저절로)
  function qrHTML(j){ let q='';
    const up = upQr(j);
    if(up) q=`<img src="${esc(GD_SRC(j.qr))}" alt="" draggable="false">`;
    else if(j.link){ try{ q = typeof SY_QR!=='undefined' ? SY_QR.svg(j.link, {label:'QR 코드', cls:'gd-qr'}) : ''; }catch(_){ q=''; } }
    return `<span class="gde-qrbox${q ? '' : ' gde-qr0'}" title="QR 그림 올리기" role="button" tabindex="-1">${q || 'QR'}${up ? `<button type="button" class="gde-qrx" title="올린 QR 빼기" aria-label="올린 QR 빼기">${ic('x')}</button>` : ''}</span>`; }
  const upQr = j => !!(j.qr && /\/file\/f/.test(j.qr));   // 올린 QR 그림 (저장소의 예전 QR 그림은 쓰지 않고 주소로 만듦)
  const normUrl = v => { v=String(v||'').replace(/\s+/g, '').trim(); if(!v) return ''; if(!/^[a-z]+:\/\//i.test(v)) v='https://'+v; return v.replace(/^http:\/\//i, 'https://'); };   // 주소만 적어도 https:// (서버는 https 주소만 받음)
  const okUrl = v => /^https:\/\/[^\s"'<>]{3,300}$/.test(v);
  function objHTML(k, j){ let inner='';
    if(k==='img'){ const w=+j.w>=20 && +j.w<100 ? +j.w : 0;   // 그림: 누르면 고름 · 모서리 두 점을 끌어 크기(가운데 맞춤이라 양쪽으로) · 두 번 누르면 다른 그림으로 (2026-12-24 「모서리를 움직여서」)
      inner = j.img ? `<figure class="gd-fig"><span class="gde-imw${w ? ' gde-w' : ''}"${w ? ` style="width:${w}%"` : ''}><img src="${esc(GD_SRC(j.img))}" alt="${esc(j.alt||'')}" draggable="false"><button type="button" class="btn sm gde-swap" title="다른 그림으로 바꾸기">그림 바꾸기</button><span class="gde-rs" data-rs="l" aria-hidden="true"></span><span class="gde-rs" data-rs="r" aria-hidden="true"></span></span></figure>`
        : '<figure class="gd-fig gde-empty gde-pick" title="그림 올리기">그림 올리기</figure>'; }
    else if(k==='link') inner = `<div class="gd-link"><div><b ${CE} data-f="label">${rich(j.label||'')}</b><a ${CE} data-f="url">${esc(j.link||'')}</a></div>${qrHTML(j)}</div>`;   // 링크 · QR 상자: 제목 · 주소를 그 자리에서 적고 · QR 칸을 누르면 그림 올리기 (2026-12-24 「주소도 제목처럼 문서에 바로」)
    else if(k==='visit') inner = R.block({visit:1, label:j.label||''}).replace(/<b>([\s\S]*?)<\/b>/, (_, x)=>`<b ${CE} data-f="label">${x}</b>`).replace(/<a href="[^"]*"[^>]*>/, '<a>');
    else if(k==='info') inner = R.block({info:1});
    else if(k==='pb') inner = '<div class="gd-pb"></div><span class="gde-pbl">쪽 나누기</span>';
    const jj = {...j}; delete jj.label;
    return `<div class="gde-obj" contenteditable="false" data-k="${k}" data-j="${esc(JSON.stringify(jj))}">${inner}<button type="button" class="gde-x" title="${NAME[k]} 빼기" aria-label="${NAME[k]} 빼기">${ic('x')}</button></div>`; }
  function unitHTML(b){ const k=kindOf(b);
    if(k==='p') return `<p>${rich(b.p) || '<br>'}</p>`;
    if(k==='b') return `<p class="gde-bold">${rich(b.b) || '<br>'}</p>`;
    if(k==='h') return `<h3>${rich(b.h) || '<br>'}</h3>`;
    if(k==='box') return `<div class="gd-box">${rich(b.box) || '<br>'}</div>`;
    if(k==='note') return `<p class="gd-note">${rich(b.note) || '<br>'}</p>`;
    if(k==='ul' || k==='ol') return listHTML(b[k], k);
    if(k==='table'){ const T = b.table && b.table.length ? b.table : [['', ''], ['', '']];
      return `<div class="gd-tw"><table class="gd-tbl"><thead><tr>${T[0].map(c=>`<th>${rich(c) || '<br>'}</th>`).join('')}</tr></thead><tbody>${T.slice(1).map(r=>`<tr>${r.map(c=>`<td>${rich(c) || '<br>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
    const j={};
    if(k==='img'){ j.img=b.img||''; j.alt=b.alt||''; if(b.w) j.w=+b.w; }
    else if(k==='link'){ j.link=b.link||''; j.label=b.label||''; if(b.qr) j.qr=b.qr; if(b.test) j.test=b.test; }
    else if(k==='visit') j.label=b.label||'';
    return objHTML(k, j); }
  //  맨 앞 칸이 제목 · 번호 없이 저장된 것(머리 글)이면 「항목 제목」 없이 (2026-12-24 · 고객 화면도 제목 없이)
  const secHTML = (s, i) => `<section class="gd-sec">${!i && !s.title && !s.no && (s.blocks||[]).length ? '' : `<h2>${rich(s.title) || '<br>'}</h2>`}${(s.blocks||[]).map(unitHTML).join('')}</section>`;
  //  본문의 덩어리 하나 → 글 한 덩어리 (비면 null)
  function blockOf(u){
    if(u.classList.contains('gde-obj')){ const k=u.dataset.k; let j={}; try{ j=JSON.parse(u.dataset.j||'{}'); }catch(_){}
      if(k==='img') return j.img ? {img:j.img, alt:j.alt||'', ...(+j.w>=20 && +j.w<100 ? {w:+j.w} : {})} : null;
      if(k==='link'){ const lk=normUrl(plain(u.querySelector('[data-f="url"]'))); if(!okUrl(lk)) return null; const o={link:lk, label:plain(u.querySelector('[data-f="label"]'))}; if(j.qr) o.qr=j.qr; if(j.test && lk===j.link) o.test=j.test; return o; }
      if(k==='visit') return {visit:1, label:plain(u.querySelector('[data-f="label"]')) || '사전 답사 신청하기'};
      if(k==='info') return {info:1};
      if(k==='pb') return {pb:1};
      return null; }
    const t=u.tagName;
    if(t==='UL' || t==='OL'){ const out=[];
      u.querySelectorAll(':scope > li').forEach(li=>{ const x=plain(li).trim(); const sub=[...li.querySelectorAll(':scope > ul > li, :scope > ol > li')].map(y=>plain(y).trim()).filter(Boolean);
        if(x) out.push(x); else if(sub.length && !out.length) out.push('');
        if(sub.length) out.push(sub); });
      return out.filter(x=>Array.isArray(x) || x).length ? {[t.toLowerCase()]:out} : null; }
    if(u.classList.contains('gd-tw')){ const rows=[...u.querySelectorAll('tr')].map(tr=>[...tr.children].map(c=>plain(c).trim())); return rows.some(r=>r.some(Boolean)) ? {table:rows} : null; }
    const k = t==='H3' ? 'h' : u.classList.contains('gd-box') ? 'box' : u.classList.contains('gd-note') ? 'note' : u.classList.contains('gde-bold') ? 'b' : 'p';
    const x=plain(u); return x.trim() ? {[k]:x} : null; }
  function get(){ const P=paper(), q=s=>P.querySelector(s); let n=0;
    const doc = { title:plain(q('.gde-h1')), en:plain(q('[data-f="en"]')), lead:plain(q('[data-f="lead"]')),
      sections:[...body().children].filter(s=>s.tagName==='SECTION').map(s=>{ const h=s.firstElementChild && s.firstElementChild.tagName==='H2' ? s.firstElementChild : null;
        return { h, title:h ? plain(h).trim() : '', blocks:[...s.children].filter(c=>c!==h).map(blockOf).filter(Boolean) }; })
        .filter(s=>s.h || s.blocks.length).map(s=>({ no:s.h ? String(++n).padStart(2, '0') : '', title:s.title, blocks:s.blocks })) };
    if('oath' in DEF){ doc.oath=plain(q('[data-f="oath"]')); doc.to=plain(q('[data-f="to"]')); }
    return doc; }

  // ---------- 그리기 ----------
  const paper = () => document.getElementById('gdeDoc');
  const body = () => document.getElementById('gdeBody');
  const tb = (cmd, icon, label, title) => `<button type="button" class="btn sm gde-tb" data-cmd="${cmd}" title="${esc(title||label)}" aria-label="${esc(title||label)}">${ic(icon)}${label ? `<span>${label}</span>` : ''}</button>`;
  function bar(){
    return `<div class="gde-grp">${tb('undo','undo','','되돌리기 (Ctrl+Z)')}${tb('redo','redo','','다시 하기 (Ctrl+Y)')}</div>
      <div class="gde-grp"><select class="sy-sel" id="gdeStyle" aria-label="글 모양" title="글 모양">${STYLES.map(([k, n])=>`<option value="${k}">${n}</option>`).join('')}<option value="li" hidden>목록</option></select></div>
      <div class="gde-grp">${tb('ul','ul','','글머리 기호 목록')}${tb('ol','ol','','번호 목록')}${tb('out','out','','내어쓰기 (Shift+Tab)')}${tb('in','in','','들여쓰기 (Tab)')}</div>
      <div class="gde-grp">${tb('table','table','표')}${tb('img','img','그림')}${tb('link','link','링크·QR 상자', '링크 · QR 상자 넣기 (제목 · 주소 · QR)')}${tb('info','info',NAME.info)}${tb('pb','pb','쪽 나누기')}</div>
      <div class="gde-grp"><select class="sy-sel" id="gdeVar" aria-label="값 넣기" title="그때 값 넣기 (${VLAB('단체명')} · 결제기한 …)"><option value="">{ } 값 넣기</option>${VARS.map(v=>`<option value="${v}">${VLAB(v)}</option>`).join('')}</select></div>
      <span class="gde-sp"></span><b class="gde-pages" id="gdePages"></b>`; }
  function paint(doc){
    R.setTX({...DEF, ...doc});
    const lead = D==='pledge' ? `<div class="gd-box gd-lead" ${CE} data-f="lead">${rich(doc.lead)}</div>` : `<p class="gd-lead" ${CE} data-f="lead">${rich(doc.lead)}</p>`;
    let end = '';
    if(D==='pledge'){ const w=document.createElement('div'); w.innerHTML=R.signTable();
      const o=w.querySelector('.gd-oath'), t=w.querySelector('.gd-to');
      if(o){ o.setAttribute('contenteditable', 'true'); o.setAttribute('spellcheck', 'false'); o.dataset.f='oath'; o.innerHTML=rich(doc.oath); }
      if(t){ t.setAttribute('contenteditable', 'true'); t.setAttribute('spellcheck', 'false'); t.dataset.f='to'; t.innerHTML=rich(doc.to); }
      end = w.innerHTML; }
    const secs = (doc.sections||[]).map(secHTML).join('') || '<section class="gd-sec"><h2><br></h2><p><br></p></section>';
    document.getElementById('gdMain').innerHTML = `<div class="gde-bar" id="gdeBar">${bar()}</div>
      <div class="gde-desk"><aside class="gde-toc" id="gdeToc" aria-label="목차"></aside><article class="gd-doc" id="gdeDoc">
        <div class="gde-gaps" id="gdeGaps" aria-hidden="true"></div>
        <header class="gd-dh"><div class="gd-han">${esc(GDOC_ORG.han)}</div><h1 class="gde-h1" ${CE} data-f="title">${esc(doc.title)}</h1><div class="gd-en" ${CE} data-f="en">${esc(doc.en)}</div></header>
        ${lead}<div class="gde-body" id="gdeBody" ${CE}>${secs}</div>${end}
        <footer class="gd-ft"><b>${esc(GDOC_ORG.name)} ${esc(GDOC_ORG.han)}</b><span>${esc(GDOC_ORG.addr)} · ${esc(GDOC_ORG.tel)} · ${esc(GDOC_ORG.mail)}</span></footer>
      </article></div>`;
    UNDO.length=0; REDO.length=0; objSel=null; SEL=null; tail(); wireImgs(); syncBar(); relayout(); toc(); }
  const wireImgs = () => paper().querySelectorAll('img').forEach(im=>{ if(!im.complete) im.addEventListener('load', ()=>relayout(), {once:true}); });

  // ---------- 쪽 나누기 (인쇄와 같은 규칙) ----------
  const ATOMS = '.gd-dh, .gd-lead, .gd-sec > h2, .gd-sec > p, .gd-sec > h3, .gd-sec > .gd-box, .gd-sec > .gd-tw, .gd-sec > .gde-obj > :first-child, .gd-sec > :is(ul,ol) > li, .gd-oath, .gd-signt, .gd-to, .gd-ft';
  let lt = 0;
  function relayout(){ clearTimeout(lt); lt = setTimeout(doLayout, 0); }
  function doLayout(){
    const P = paper(); if(!P) return;
    P.querySelectorAll('[data-gde-push]').forEach(x=>{ x.style.marginTop=''; if(!x.getAttribute('style')) x.removeAttribute('style'); delete x.dataset.gdePush; });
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

  // ---------- 목차 (2026-12-24 운영팀 「지금 세팅에서 조금 변동하는 게 아니라 아예 새롭게 문서의 일부분도 쓸 수 있게」) ----------
  //  종이 왼쪽 = 항목(「항목 제목」 이 있는 칸) 목록 · 끌어서 순서 바꾸기(SY.sortable · 헌법 스물셋) · × = 그 항목을 통째로 빼기 · 「＋ 항목 더하기」 = 맨 끝에 빈 항목
  //   맨 앞 제목 없는 부분(머리 글)은 늘 맨 앞이라 끌지 않음 · 항목 안의 글 · 표 · 그림 · 링크 · QR 상자는 종이에서 그대로 고침
  const secs = () => [...body().children].filter(x=>x.tagName==='SECTION' && x.firstElementChild && x.firstElementChild.tagName==='H2');
  let tt = 0; const tocSoon = () => { clearTimeout(tt); tt = setTimeout(toc, 150); };
  function toc(){ const T=document.getElementById('gdeToc'); if(!T || !body() || document.documentElement.classList.contains('sy-sorting')) return;
    const L=secs(), html = L.map((x, i)=>`<li class="gde-ti" data-i="${i}">${SY.dragHandle ? SY.dragHandle('끌어서 순서 바꾸기') : ''}<button type="button" class="gde-tgo" data-tgo="${i}"><b>${String(i+1).padStart(2, '0')}</b>${esc(plain(x.firstElementChild).trim() || '(제목 없음)')}</button><button type="button" class="gde-tx" data-tx="${i}" title="이 항목 빼기" aria-label="이 항목 빼기">${ic('x')}</button></li>`).join('');
    const key = html; if(T.dataset.k===key) return; T.dataset.k=key;
    T.innerHTML = `<b class="gde-tt">목차</b><ol class="gde-tl" id="gdeTl">${html}</ol><button type="button" class="btn sm gde-tadd" data-tadd="1">＋ 항목 더하기</button>`;
    if(SY.sortable) SY.sortable(document.getElementById('gdeTl'), {item:'.gde-ti', handle:'.sy-drag', onEnd:rows=>{ const L=secs(); if(rows.length!==L.length) return;
      snapPush(); const B=body(), order=rows.map(r=>L[+r.dataset.i]).filter(Boolean); let after=L[0].previousElementSibling;   // 머리 글(제목 없는 첫 칸) 뒤부터 고른 순서대로
      order.forEach(x=>{ if(after) after.after(x); else B.insertBefore(x, B.firstChild); after=x; }); T.dataset.k=''; tail(); changed(true); toc(); }}); }
  document.addEventListener('click', ev=>{ const t=ev.target; if(!t.closest || !t.closest('#gdeToc')) return;
    const go=t.closest('[data-tgo]'), x=t.closest('[data-tx]'), add=t.closest('[data-tadd]');
    if(go){ const s=secs()[+go.dataset.tgo]; if(s){ s.scrollIntoView({block:'start', behavior:'smooth'}); caretIn(s.firstElementChild, false); } return; }
    if(x){ const s=secs()[+x.dataset.tx]; if(!s) return; const nm=plain(s.firstElementChild).trim() || '제목 없는 항목';
      askOut(`「${esc(nm)}」 항목을 통째로 뺄까요? (되돌리기로 되살릴 수 있습니다)`, ()=>{ snapPush(); s.remove(); if(!body().firstElementChild) body().innerHTML='<section class="gd-sec"><p><br></p></section>'; tail(); changed(true); toc(); }, '빼기'); return; }
    if(add){ snapPush(); const n=document.createElement('section'); n.className='gd-sec'; n.innerHTML='<h2><br></h2><p><br></p>'; body().appendChild(n); n.scrollIntoView({block:'center'}); caretIn(n.firstElementChild, true); changed(true); toc(); } });
  //  바꿀 수 없는 부분 (서약서 서명 칸 · 서약일 · 맨 위 사유원 이름 · 맨 아래 사유원 주소 줄) = 마우스 금지 모양 · 누르면 토스트 (받을 항목의 바꿀 수 없는 칸과 같게 · 2026-12-24)
  const LOCK_MSG = [['.gd-signt', '변경할 수 없는 부분입니다. 서약일 · ' + (R.rent ? '업체명' : '단체명') + ' · 서명 칸은 고객이 서명할 때 쓰는 칸이라 지우거나 고칠 수 없습니다.'], ['.gd-han, .gd-ft', '변경할 수 없는 부분입니다. 사유원 이름 · 주소 줄은 모든 문서에 같이 들어갑니다.']];
  document.addEventListener('click', ev=>{ const t=ev.target; if(!t.closest || !paper() || !paper().contains(t)) return;
    for(const [q, m] of LOCK_MSG) if(t.closest(q)){ ev.preventDefault(); say(m); return; } }, true);
  //  방문 정보 표 = 예약 내용으로 저절로 채워지는 표 → 고칠 수 없음 · 누르면 확인 창 (2026-12-24 운영팀 「방문 정보 표는 수정이 불가능하게 · 수정하려고 하면 팝업」)
  const INFO_MSG = R.rent ? '대관 정보 표는 고칠 수 없습니다.<br>예약 내용에 따라 저절로 채워집니다.' : '방문 정보 표는 고칠 수 없습니다.<br>예약 내용에 따라 저절로 채워집니다. 칸 · 품목 · 장소 이름은 왼쪽 「방문 정보 표」 에서 바꿉니다.';   // 대관은 왼쪽 설정 항목이 없음
  ['click','dblclick'].forEach(type=>document.addEventListener(type, ev=>{ const t=ev.target; if(!t.closest || !t.closest('.gde-obj[data-k="info"] .gd-info')) return;
    ev.preventDefault(); ev.stopPropagation(); if(type==='click') askOut(INFO_MSG, ()=>{}, '확인', {title:'고칠 수 없는 표', one:true}); }, true));
  window.addEventListener('gd-info', ()=>{ document.querySelectorAll('.gde-obj[data-k="info"]').forEach(o=>{ const x=document.createElement('div'); x.innerHTML=R.block({info:1}); const old=o.querySelector('.gd-info'); if(old && x.firstElementChild) old.replaceWith(x.firstElementChild); }); });

  // ---------- 되돌리기 · 다시 (Ctrl+Z · Ctrl+Y) — 글을 고치기 전 모습을 쌓아 둠 (글자를 이어 치는 동안은 한 번만) ----------
  const UNDO = [], REDO = []; let burst = 0;
  function pathOf(n){ const P=paper(), p=[]; while(n && n!==P){ const par=n.parentNode; if(!par) return null; p.unshift([...par.childNodes].indexOf(n)); n=par; } return n===P ? p : null; }
  function nodeAt(p){ let n=paper(); for(const i of p){ n = n && n.childNodes[i]; } return n; }
  function snap(){ const P=paper(), s=getSelection(); let sel=null; if(s.rangeCount){ const r=s.getRangeAt(0), a=pathOf(r.startContainer); if(a) sel=[a, r.startOffset]; } return {h:P.innerHTML, sel}; }
  function snapPush(){ if(!paper()) return; UNDO.push(snap()); if(UNDO.length>100) UNDO.shift(); REDO.length=0; syncUndo(); }
  function back(x){ const P=paper(); P.innerHTML=x.h; objSel=null; P.querySelectorAll('.gde-on').forEach(e=>e.classList.remove('gde-on'));
    if(x.sel){ const n=nodeAt(x.sel[0]); if(n){ try{ const r=document.createRange(); r.setStart(n, Math.min(x.sel[1], n.nodeType===3 ? n.length : n.childNodes.length)); r.collapse(true); const s=getSelection(); s.removeAllRanges(); s.addRange(r); }catch(_){} } }
    wireImgs(); syncBar(); changed(true); }
  function undo(){ if(!UNDO.length) return; REDO.push(snap()); back(UNDO.pop()); syncUndo(); }
  function redo(){ if(!REDO.length) return; UNDO.push(snap()); back(REDO.pop()); syncUndo(); }
  function syncUndo(){ const u=document.querySelector('[data-cmd="undo"]'), r=document.querySelector('[data-cmd="redo"]'); if(u) u.disabled=!UNDO.length; if(r) r.disabled=!REDO.length; }

  // ---------- 고친 것 알림 · 모양 바로잡기 ----------
  let ct = 0;
  function changed(now){ if(now) relayout(); else { clearTimeout(ct); ct = setTimeout(relayout, 200); } syncUndo(); tocSoon(); if(onChange) onChange(); }
  const keepSel = f => { const s=getSelection(), k = s.rangeCount ? [s.anchorNode, s.anchorOffset, s.focusNode, s.focusOffset] : null; const r=f(); if(r && k && k[0] && k[0].isConnected && k[2] && k[2].isConnected){ try{ s.setBaseAndExtent(k[0], Math.min(k[1], len(k[0])), k[2], Math.min(k[3], len(k[2]))); }catch(_){} } return r; };
  const len = n => n.nodeType===3 ? n.length : n.childNodes.length;
  const unwrap = e => { while(e.firstChild) e.parentNode.insertBefore(e.firstChild, e); e.remove(); };
  //  본문 = 항목(section) 들 · 항목 = 「항목 제목」(h2) + 글 덩어리 — 브라우저가 Enter · ⌫ · 붙여넣기로 만든 다른 모양(맨 div · span 서식 · 항목 밖 글)을 이 모양으로 되돌림
  const OK_EL = e => /^(P|H2|H3|UL|OL)$/.test(e.tagName) || e.matches('div.gd-box, div.gd-tw, div.gde-obj');
  function tidy(){ const B=body(); if(!B) return false; let moved=false;
    B.querySelectorAll('[style]').forEach(e=>{ if(!e.closest('.gde-obj') && !e.dataset.gdePush) e.removeAttribute('style'); });
    B.querySelectorAll('span:not(.gde-var), font, i, u, em, strong, b, a').forEach(e=>{ if(!e.isConnected || e.closest('.gde-obj') || e.closest('.gde-var')) return; if(e.tagName==='B' && e.closest('li')) return; unwrap(e); moved=true; });
    if(regroup()) moved=true;
    return moved; }
  function bad(){ const B=body(); if(!B.firstElementChild) return true;
    for(const s of B.childNodes){ if(s.nodeType!==1 || s.tagName!=='SECTION' || !s.firstElementChild) return true;
      if(s!==B.firstElementChild && s.firstElementChild.tagName!=='H2') return true;
      let i=0; for(const c of s.childNodes){ if(c.nodeType===3){ if(c.data.trim()) return true; continue; } if(c.nodeType!==1 || !OK_EL(c) || (c.tagName==='H2' && i>0)) return true; i++; } }
    return false; }
  function regroup(){ const B=body(); if(!B || !bad()) return false;
    const items=[]; let pend=null;
    const flush = () => { if(pend){ items.push(pend); pend=null; } };
    const addInline = n => { (pend = pend || document.createElement('p')).appendChild(n); };
    const take = n => {
      if(n.nodeType===3){ if(n.data.trim() || pend) addInline(n); return; }
      if(n.nodeType!==1) return;
      const t=n.tagName;
      if(t==='SECTION'){ flush(); [...n.childNodes].forEach(take); flush(); return; }
      if(t==='BR'){ if(pend) pend.appendChild(n); return; }
      if(OK_EL(n)){ flush(); items.push(n); return; }
      if(/^H[14-6]$/.test(t)){ flush(); const e=document.createElement(t==='H1' ? 'h2' : 'h3'); [...n.childNodes].forEach(c=>e.appendChild(c)); items.push(e); return; }
      if(/^(DIV|BLOCKQUOTE|ARTICLE|HEADER|FOOTER|FIGURE)$/.test(t)){
        if([...n.children].some(c=>/^(P|H\d|UL|OL|DIV|SECTION|TABLE)$/.test(c.tagName))){ flush(); [...n.childNodes].forEach(take); flush(); return; }
        flush(); const e=document.createElement('p'); [...n.childNodes].forEach(c=>e.appendChild(c)); items.push(e); return; }
      if(t==='TABLE'){ flush(); const w=document.createElement('div'); w.className='gd-tw'; n.classList.add('gd-tbl'); w.appendChild(n); items.push(w); return; }
      addInline(n); };
    [...B.childNodes].forEach(take); flush();
    B.innerHTML='';
    let sec=null;
    items.forEach(it=>{ if(it.tagName==='H2' || !sec){ sec=document.createElement('section'); sec.className='gd-sec'; B.appendChild(sec); } sec.appendChild(it); });
    if(!B.firstElementChild) B.innerHTML='<section class="gd-sec"><p><br></p></section>';
    B.querySelectorAll('ul, ol').forEach(l=>{ if(!l.querySelector('li')) l.remove(); });
    B.querySelectorAll('p, h2, h3, li, div.gd-box, td, th').forEach(e=>{ if(!e.firstChild) e.appendChild(document.createElement('br')); });
    [...B.children].forEach(s=>{ if(!s.firstElementChild) s.remove(); });
    tail();
    return true; }
  //  맨 끝이 덩어리 · 표면 그 뒤에 빈 줄 하나 (글쇠를 둘 자리)
  function tail(){ const B=body(); if(!B) return; const s=B.lastElementChild, l=s && s.lastElementChild;
    if(l && (l.classList.contains('gde-obj') || l.classList.contains('gd-tw'))){ const p=document.createElement('p'); p.innerHTML='<br>'; s.appendChild(p); } }

  // ---------- 글쇠 자리 · 서식 줄 상태 ----------
  const elOf = n => n && (n.nodeType===1 ? n : n.parentElement);
  const inBody = n => { const B=body(); return !!(B && n && B.contains(n)); };
  //  글 단위 = 항목 바로 아래 덩어리 또는 목록 한 줄(li)
  function unitAt(n){ let el=elOf(n); if(!el || !inBody(el) || el===body()) return null;
    const li=el.closest('li'); if(li && inBody(li)) return li;
    while(el && el.parentElement && el.parentElement.tagName!=='SECTION') el=el.parentElement;
    return el && el.parentElement && el.parentElement.tagName==='SECTION' && inBody(el) ? el : null; }
  const TEXT_UNITS = 'section > p, section > h2, section > h3, section > div.gd-box, li';
  function selectedUnits(){ if(!SEL) return []; const L=[...body().querySelectorAll(TEXT_UNITS)];
    let a=L.indexOf(unitAt(SEL.startContainer)), b=L.indexOf(unitAt(SEL.endContainer)); if(a<0 && b<0) return []; if(a<0) a=b; if(b<0) b=a;
    return L.slice(Math.min(a, b), Math.max(a, b)+1); }
  const styleOf = u => !u ? 'p' : u.tagName==='LI' ? 'li' : u.tagName==='H2' ? 'h2' : u.tagName==='H3' ? 'h' : u.classList.contains('gd-box') ? 'box' : u.classList.contains('gd-note') ? 'note' : u.classList.contains('gde-bold') ? 'b' : 'p';
  const cellAt = n => { const el=elOf(n); return el && inBody(el) ? el.closest('td, th') : null; };
  document.addEventListener('selectionchange', ()=>{ const s=getSelection(); if(!s.rangeCount) return; const r=s.getRangeAt(0), el=elOf(r.startContainer), P=paper();
    if(el && P && P.contains(el) && el.closest('[contenteditable="true"]')){ SEL=r.cloneRange(); syncBar(); } });
  function restore(){ if(!SEL || !SEL.startContainer.isConnected) return false; const B=body(), h=elOf(SEL.startContainer).closest('[contenteditable="true"]'); if(h) h.focus({preventScroll:true}); const s=getSelection(); s.removeAllRanges(); s.addRange(SEL); return true; }
  function syncBar(){ const S=document.getElementById('gdeStyle'); if(!S) return;
    const n = SEL && SEL.startContainer, inB = inBody(n) && !(elOf(n) && elOf(n).closest('.gde-obj')), cell = cellAt(n), u = inB ? unitAt(n) : null;
    S.disabled = !inB || !!cell; S.value = styleOf(u);
    document.querySelectorAll('[data-cmd="ul"], [data-cmd="ol"], [data-cmd="out"], [data-cmd="in"]').forEach(b=>{ b.disabled = !inB || !!cell; });
    document.querySelectorAll('[data-cmd="ul"]').forEach(b=>b.setAttribute('aria-pressed', String(!!(u && u.tagName==='LI' && u.parentElement.tagName==='UL'))));
    document.querySelectorAll('[data-cmd="ol"]').forEach(b=>b.setAttribute('aria-pressed', String(!!(u && u.tagName==='LI' && u.parentElement.tagName==='OL'))));
    paper() && paper().querySelectorAll('.gd-tw.gde-on').forEach(t=>{ if(!cell || !t.contains(cell)) t.classList.remove('gde-on'); });
    if(cell) cell.closest('.gd-tw').classList.add('gde-on');
    ctx(cell ? cell.closest('.gd-tw') : null); }

  // ---------- 고른 덩어리 · 표의 칸 (그림 파일 · 크기 · 바로가기 주소 · 표 줄 · 칸) ----------
  //  표를 고르면 표 오른쪽 위에 줄 · 칸 단추(종이 위에 떠 있음 · 글 흐름을 밀지 않음 — 위 서식 줄이 두 줄이 되며 문서가 밀리던 것 · 2026-12-24 「입력하면 자꾸 다른 곳으로 스크롤」)
  function ctx(table){ let B=document.getElementById('gdeTbar'); const D=document.querySelector('.gde-desk'); if(!D) return;
    if(!table){ if(B) B.hidden=true; return; }
    if(!B){ B=document.createElement('div'); B.id='gdeTbar'; B.className='gde-tbar'; B.innerHTML=`<button type="button" class="btn sm gde-tb" data-tb="r+">＋ 줄</button><button type="button" class="btn sm gde-tb" data-tb="r-">− 줄</button><button type="button" class="btn sm gde-tb" data-tb="c+">＋ 칸</button><button type="button" class="btn sm gde-tb" data-tb="c-">− 칸</button><button type="button" class="btn sm gde-tb" data-tb="del">표 빼기</button>`; D.appendChild(B); }
    B.hidden=false; const r=table.getBoundingClientRect(), d=D.getBoundingClientRect(); B.style.top=(r.top-d.top-B.offsetHeight-4)+'px'; B.style.left=Math.max(0, r.right-d.left-B.offsetWidth)+'px'; }
  function selObj(o){ if(objSel && objSel!==o) objSel.classList.remove('gde-on'); objSel=o||null; if(objSel) objSel.classList.add('gde-on'); ctx(null); }
  function removeObj(o){ if(!o || !o.isConnected) return; snapPush(); const nx=o.nextElementSibling; o.remove(); selObj(null); keepSel(tidy); tail();
    if(nx && !nx.classList.contains('gde-obj')) caretIn(nx, true); changed(true); }
  document.addEventListener('change', ev=>{ const t=ev.target;
    if(t.id==='gdeStyle'){ const v=t.value; restore(); setStyle(v); return; }
    if(t.id==='gdeVar' && t.value){ const v=t.value; t.value=''; putVar(v); } });

  // ---------- 글 모양 · 목록 ----------
  const mkStyle = k => { const e=document.createElement(k==='h2' ? 'h2' : k==='h' ? 'h3' : k==='box' ? 'div' : 'p'); if(k==='box') e.className='gd-box'; if(k==='note') e.className='gd-note'; if(k==='b') e.className='gde-bold'; return e; };
  const splitAfter = (L, li) => { const after=[...L.children].slice([...L.children].indexOf(li)+1); if(!after.length) return null; const n=document.createElement(L.tagName.toLowerCase()); after.forEach(x=>n.appendChild(x)); return n; };
  //  목록 한 줄 → 목록 밖 덩어리 e (목록은 그 자리에서 둘로 나뉨 · 그 줄의 하위 목록은 e 뒤 새 목록으로)
  function liOut(li, e){ const L=li.parentElement, top=L.parentElement && L.parentElement.tagName==='LI' ? L.parentElement : null;
    if(top){ const TL=top.parentElement, rest=splitAfter(TL, top); li.remove(); if(!L.children.length) L.remove(); TL.after(e); if(rest) e.after(rest); return; }
    const subs=[...li.querySelectorAll(':scope > ul, :scope > ol')], rest=splitAfter(L, li); li.remove();
    if(!L.children.length) L.replaceWith(e); else L.after(e);
    let last=e; subs.forEach(s=>{ const nl=document.createElement(L.tagName.toLowerCase()); [...s.children].forEach(x=>nl.appendChild(x)); last.after(nl); last=nl; });
    if(rest) last.after(rest); }
  function setStyle(k){ if(k==='li') return; const U=selectedUnits(); if(!U.length) return; snapPush();
    const made=[];
    keepSel(()=>{ U.forEach(u=>{ if(!u.isConnected) return; const e=mkStyle(k);
      [...u.childNodes].forEach(c=>{ if(c.nodeType===1 && /^(UL|OL)$/.test(c.tagName)) return; if(c.nodeType===1 && c.tagName==='B' && u.tagName==='LI') return e.appendChild(c); e.appendChild(c); });
      if(!e.firstChild) e.appendChild(document.createElement('br'));
      if(u.tagName==='LI') liOut(u, e); else u.replaceWith(e); made.push(e); });
      if(k==='box') for(let i=made.length-1; i>0; i--){ const a=made[i-1], b=made[i]; if(a.nextElementSibling===b){ a.appendChild(document.createElement('br')); while(b.firstChild) a.appendChild(b.firstChild); b.remove(); } }   // 이어진 줄은 상자 하나로
      tidy(); return true; });
    changed(true); syncBar(); }
  //  글 줄 → 목록 (이어진 줄은 한 목록 · 앞뒤 같은 목록과 붙음) · 모두 그 목록이면 → 본문
  function toggleList(tag){ const U=selectedUnits(); if(!U.length) return; const T=tag.toUpperCase();
    if(U.every(u=>u.tagName==='LI' && u.parentElement.tagName===T)){ setStyle('p'); return; }
    snapPush();
    keepSel(()=>{
      U.filter(u=>u.tagName==='LI').forEach(u=>{ let L=u.parentElement; while(L.parentElement && L.parentElement.tagName==='LI') L=L.parentElement.parentElement;
        if(L.isConnected && L.tagName!==T){ const n=document.createElement(tag); while(L.firstChild) n.appendChild(L.firstChild); L.replaceWith(n); } });
      U.filter(u=>u.tagName!=='LI' && u.isConnected).forEach(u=>{
        const lines=[[]]; [...u.childNodes].forEach(c=>{ if(c.nodeType===1 && c.tagName==='BR') lines.push([]); else lines[lines.length-1].push(c); });
        const lis=lines.filter(g=>g.some(c=>c.nodeType===1 || c.data.trim())).map(g=>{ const li=document.createElement('li'); g.forEach(c=>li.appendChild(c)); return li; });
        if(!lis.length){ const li=document.createElement('li'); li.appendChild(document.createElement('br')); lis.push(li); }
        const prev=u.previousElementSibling; let L;
        if(prev && prev.tagName===T) L=prev; else { L=document.createElement(tag); u.before(L); }
        lis.forEach(li=>L.appendChild(li)); u.remove();
        const nx=L.nextElementSibling; if(nx && nx.tagName===T){ while(nx.firstChild) L.appendChild(nx.firstChild); nx.remove(); } });
      tidy(); return true; });
    changed(true); syncBar(); }
  //  목록 Tab = 한 단계 안으로 · Shift+Tab = 밖으로 (두 단계까지)
  function indent(out){ const s=getSelection(); const li = s.anchorNode && elOf(s.anchorNode).closest('li'); if(!li || !inBody(li)) return;
    const pli = li.parentElement.closest('li');
    snapPush();
    keepSel(()=>{
      if(!out && !pli){ const prev=li.previousElementSibling; if(!prev || li.querySelector('ul,ol')) return false; let sub=prev.querySelector(':scope > ul, :scope > ol'); if(!sub){ sub=document.createElement('ul'); prev.appendChild(sub); } sub.appendChild(li); return true; }
      if(out && pli){ const after=[...li.parentElement.children].slice([...li.parentElement.children].indexOf(li)+1); pli.after(li); if(after.length){ const u=document.createElement('ul'); after.forEach(x=>u.appendChild(x)); li.appendChild(u); } const pu=pli.querySelector(':scope > ul, :scope > ol'); if(pu && !pu.children.length) pu.remove(); return true; }
      if(out && !pli){ const e=mkStyle('p'); [...li.childNodes].forEach(c=>{ if(!(c.nodeType===1 && /^(UL|OL)$/.test(c.tagName))) e.appendChild(c); }); if(!e.firstChild) e.appendChild(document.createElement('br')); liOut(li, e); return true; }
      return false; });
    changed(true); syncBar(); }

  // ---------- 넣기 (표 · 그림 · 바로가기 · 사전답사 링크 · 방문 정보 표 · 쪽 나누기) — 글쇠가 있는 줄 뒤에 (빈 줄이면 그 자리에) ----------
  const NEW = { table:{table:[['', ''], ['', '']]}, img:{img:''}, link:{link:'', label:''}, visit:{visit:1, label:'사전 답사 신청하기'}, info:{info:1}, pb:{pb:1} };
  function insertObj(k, data){
    let u = restore() ? unitAt(SEL.startContainer) : null;
    if(u && u.tagName==='LI'){ while(u.parentElement.tagName!=='SECTION') u=u.parentElement; }
    if(!u && objSel && objSel.isConnected) u=objSel;
    if(!u){ const s=body().lastElementChild; u=s && s.lastElementChild; }
    snapPush();
    const x=document.createElement('div'); x.innerHTML=unitHTML({...JSON.parse(JSON.stringify(NEW[k])), ...(data||{})}); const nw=x.firstElementChild;
    if(u && u.tagName==='P' && !plain(u).trim() && !u.querySelector('.gde-var')) u.replaceWith(nw); else if(u) u.after(nw); else body().firstElementChild.appendChild(nw);
    tail(); wireImgs();
    if(k==='table') caretIn(nw.querySelector('th'), false); else selObj(nw);
    if(k==='link') setTimeout(()=>{ const lab=nw.querySelector('[data-f="label"]'); if(lab) caretIn(lab, true); }, 0);   // 링크 · QR 상자: 제목부터 바로 적음 (주소는 그 아래 줄)
    nw.scrollIntoView({block:'nearest'}); changed(true); }
  function caretIn(el, atStart){ if(!el) return; const h=el.closest('[contenteditable="true"]'); if(h) h.focus({preventScroll:true});
    const r=document.createRange(); r.selectNodeContents(el); r.collapse(!!atStart); const s=getSelection(); s.removeAllRanges(); s.addRange(r); }
  //  값 칩 넣기 — 고르기 칸을 누르기 전의 글쇠 자리(SEL)에
  function putVar(v){ const el = SEL && elOf(SEL.startContainer), host = el && el.closest('[contenteditable="true"]');
    if(!host || !host.isConnected || !paper().contains(host) || el.closest('.gde-obj') && !el.closest('[data-f="label"]')){ say('넣을 자리를 먼저 눌러 주세요'); return; }
    snapPush(); restore(); const s=getSelection();
    //  insertHTML 은 브라우저가 칩의 모양(class)을 떼어 내 주황 표시가 안 보였음(2026-12-23) → 칩 요소를 그 자리에 직접 넣고 커서를 칩 뒤로
    const r=s.getRangeAt(0); r.deleteContents(); const x=document.createElement('span'); x.innerHTML=chip(v); const c=x.firstElementChild, sp=document.createTextNode('\u200b');
    r.insertNode(sp); r.insertNode(c); const a=document.createRange(); a.setStartAfter(sp); a.collapse(true); s.removeAllRanges(); s.addRange(a); changed(true); }
  //  확인 창 — 바깥 단체 화면의 확인 창(init 의 ask) · 없으면(편집기 gdoc.html 을 따로 열었을 때) 공통 확인 창(SY.ask 가 만듦 · 2026-12-24 브라우저 확인 대신)
  const askOut = (msg, yes, lab, o) => { if(askFn){ askFn(msg, yes, lab, o); return; } SY.ask(msg, yes, lab, o); };

  // ---------- 누르기 ----------
  document.addEventListener('mousedown', ev=>{ if(ev.target.closest && ev.target.closest('.gde-tb')) ev.preventDefault(); });   // 서식 단추를 눌러도 글쇠 자리가 그대로
  document.addEventListener('click', ev=>{ const t=ev.target; if(!t.closest) return;
    const cmd = t.closest('[data-cmd]');
    if(cmd && !cmd.disabled){ const c=cmd.dataset.cmd;
      if(c==='undo') return undo(); if(c==='redo') return redo();
      if(c==='ul' || c==='ol'){ restore(); return toggleList(c); }
      if(c==='in' || c==='out'){ restore(); return indent(c==='out'); }
      if(c==='img'){ const keep=SEL; pickUp(url=>{ SEL=keep; insertObj('img', {img:url}); }); return; }   // 그림: 누르면 바로 파일 고르기 → 올린 뒤 그 자리에
      if(NAME[c]) return insertObj(c);
      return; }
    const x = t.closest('.gde-x'); if(x){ const o=x.closest('.gde-obj'); if(o) removeObj(o); return; }
    const tbb = t.closest('[data-tb]');
    if(tbb){ const cell=SEL && cellAt(SEL.startContainer), W=cell && cell.closest('.gd-tw'); if(!W) return; const T=W.querySelector('table'), op=tbb.dataset.tb, ncol=T.rows[0].cells.length, ri=cell.parentElement.rowIndex, ci=cell.cellIndex;
      if(op==='del'){ askOut('이 표를 뺄까요?', ()=>{ snapPush(); const nx=W.nextElementSibling; W.remove(); keepSel(tidy); tail(); if(nx) caretIn(nx, true); changed(true); syncBar(); }, '빼기'); return; }
      snapPush();
      if(op==='r+'){ const tr=T.insertRow(Math.max(ri+1, 1)); if(tr.parentElement.tagName==='THEAD') { T.tBodies[0].insertBefore(tr, T.tBodies[0].firstChild); } for(let c=0; c<ncol; c++) tr.insertCell(-1).innerHTML='<br>'; }
      if(op==='r-' && T.tBodies[0].rows.length>1){ const tr = ri>0 ? T.rows[ri] : T.tBodies[0].rows[T.tBodies[0].rows.length-1]; tr.remove(); }
      if(op==='c+'){ [...T.rows].forEach((tr, i)=>{ const c=document.createElement(i===0 ? 'th' : 'td'); c.innerHTML='<br>'; const ref=tr.cells[ci+1]; tr.insertBefore(c, ref || null); }); }
      if(op==='c-' && ncol>1) [...T.rows].forEach(tr=>{ const c=tr.cells[ci] || tr.lastElementChild; c.remove(); });
      if(!cell.isConnected){ caretIn(T.querySelector('th'), false); }
      changed(true); return; }
    const o = t.closest('.gde-obj');
    if(o && paper() && paper().contains(o)){ selObj(o); return; }
    if(t.closest('#gdeDoc') && objSel) selObj(null); });

  // ---------- 그림 · QR 올리기 · 그림 크기 · 링크 주소 (모두 종이 위에서 · 2026-12-24 운영팀 「모든 편집이 도구바가 아니라 편집 창에서 · 그게 기본 규칙」) ----------
  //  올리기 = 서버 upload(로그인한 사람 · 우리 서버 /file/<id> · 10MB 까지) · 큰 사진은 긴 변 1800px 로 줄여 올림 · 주소는 그 덩어리의 j.img · j.qr (서버 gdDocClean api 100 이 받음)
  const readB64 = b => new Promise((ok, no)=>{ const fr=new FileReader(); fr.onload=()=>ok(String(fr.result).split(',')[1]); fr.onerror=()=>no(fr.error); fr.readAsDataURL(b); });
  function shrink(f){ return new Promise(ok=>{ if(!/^image\/(jpeg|png|webp)$/.test(f.type)){ ok(f); return; } const u=URL.createObjectURL(f), im=new Image();
    im.onload=()=>{ URL.revokeObjectURL(u); const M=1800, k=Math.min(1, M/Math.max(im.naturalWidth, im.naturalHeight)); if(k>=1 && f.size<2e6){ ok(f); return; }
      const c=document.createElement('canvas'); c.width=Math.round(im.naturalWidth*k); c.height=Math.round(im.naturalHeight*k); const g=c.getContext('2d'); if(f.type==='image/jpeg'){ g.fillStyle='#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(im, 0, 0, c.width, c.height);
      const t = f.type==='image/png' ? 'image/png' : 'image/jpeg'; c.toBlob(b=>ok(b ? Object.assign(b, {name:f.name}) : f), t, .86); };
    im.onerror=()=>{ URL.revokeObjectURL(u); ok(f); }; im.src=u; }); }
  let upBusy = false;
  function pickUp(done){ if(upBusy){ say('그림을 올리는 중입니다'); return; }
    const inp=document.createElement('input'); inp.type='file'; inp.accept='image/png,image/jpeg,image/gif,image/webp';
    inp.addEventListener('change', async ()=>{ const f=inp.files && inp.files[0]; if(!f) return;
      if(!/^image\//.test(f.type)){ say('그림 파일(사진 · png · jpg)만 올릴 수 있습니다'); return; }
      upBusy=true; say('그림을 올리는 중…');
      try{ const b=await shrink(f); const r=await SY.call({action:'upload', name:f.name, mime:b.type||f.type, data:await readB64(b), org:'', date:'', kind:'문서 그림'});
        const url = r && r.ok && r.file && r.file.url; if(!url) throw new Error((r && r.error) || '');
        done(url); say('그림을 넣었습니다'); }
      catch(x){ say(/bad_key/.test(String(x && x.message)) ? '로그인이 풀렸습니다. 다시 로그인해 주세요' : '그림을 올리지 못했습니다'); }
      finally{ upBusy=false; } });
    inp.click(); }
  const jOf = o => { try{ return JSON.parse(o.dataset.j||'{}'); }catch(_){ return {}; } };
  function redraw(o, j){ const lab=o.querySelector('[data-f="label"]'), url=o.querySelector('[data-f="url"]'); if(lab) j.label=plain(lab); if(url) j.link=normUrl(plain(url));
    const x=document.createElement('div'); x.innerHTML=objHTML(o.dataset.k, j); const nw=x.firstElementChild; o.replaceWith(nw); wireImgs(); selObj(nw); changed(true); return nw; }
  document.addEventListener('click', ev=>{ const t=ev.target; if(!t.closest || !paper() || !paper().contains(t)) return;
    const o=t.closest('.gde-obj'); if(!o) return;
    if(t.closest('.gde-qrx')){ ev.stopPropagation(); snapPush(); const j=jOf(o); delete j.qr; redraw(o, j); return; }
    if(t.closest('.gde-qrbox')){ pickUp(url=>{ if(!o.isConnected) return; snapPush(); const j=jOf(o); j.qr=url; redraw(o, j); }); return; }
    if(t.closest('.gde-swap')){ ev.stopPropagation(); pickUp(url=>{ if(!o.isConnected) return; snapPush(); const j=jOf(o); j.img=url; redraw(o, j); }); return; }   // 그림 바꾸기 (그림 위 단추 · 2026-12-24)
    if(t.closest('.gde-pick')){ pickUp(url=>{ if(!o.isConnected) return; snapPush(); const j=jOf(o); j.img=url; redraw(o, j); }); return; } }, true);
  document.addEventListener('dblclick', ev=>{ const im=ev.target.closest && ev.target.closest('.gde-obj[data-k="img"] .gde-imw img'); if(!im) return; const o=im.closest('.gde-obj');   // 그림을 두 번 누르면 다른 그림으로 바꾸기
    pickUp(url=>{ if(!o.isConnected) return; snapPush(); const j=jOf(o); j.img=url; redraw(o, j); }); });
  //  주소 칸에서 나가면 https:// 를 붙이고 QR 을 새 주소로 (주소가 바뀌면 예전에 고른 저장소 QR 그림 · 테스트 주소는 뺌 · 올린 QR 은 그대로)
  document.addEventListener('focusout', ev=>{ const u=ev.target.closest && ev.target.closest('.gde-obj [data-f="url"]'); if(!u) return; const o=u.closest('.gde-obj'), j=jOf(o), v=normUrl(plain(u));
    if(v && !okUrl(v)) say('링크 주소를 확인해 주세요 (예: https://go.sayuwon.com/…)');
    if(v===String(j.link||'') && plain(u)===v) return;
    if(v!==String(j.link||'')){ if(upQr(j)) say('주소가 바뀌어 QR 을 새 주소로 만들었습니다'); delete j.qr; delete j.test; }   // 주소가 바뀌면 QR 도 새 주소로 (올린 QR 도 뺌)
    //  2026-12-26: 덩어리를 통째로 새로 그리지 않고 그 자리에서만 고침 — 전에는 주소를 적은 바로 뒤 QR 칸 · × 를 누르면, 누르는 순간 덩어리가 새것으로 바뀌어 첫 누름이 먹지 않고(올린 QR 도 버려짐) 두 번 눌러야 했음
    j.link=v; const jj={...j}; delete jj.label; o.dataset.j=JSON.stringify(jj); if(plain(u)!==v) u.textContent=v;
    qrSet(o, j); changed(true); });
  //  QR 칸은 칸 자체를 바꾸지 않고 안의 그림만 바꿈 (누르는 도중에 칸이 새것으로 바뀌면 그 누름이 사라짐 · css/gdoc.css 에서 칸 안 그림은 누름을 받지 않음)
  function qrSet(o, j){ const box=o && o.querySelector('.gde-qrbox'); if(!box) return; const x=document.createElement('div'); x.innerHTML=qrHTML(j); const nb=x.firstElementChild; if(!nb) return;
    if(box.innerHTML!==nb.innerHTML) box.innerHTML=nb.innerHTML; box.className=nb.className; }
  //  주소를 적는 동안에도 QR 이 바로 따라 바뀜 (그 칸만 다시 그림 · 글쇠 자리는 그대로)
  let qt=0; document.addEventListener('input', ev=>{ const u=ev.target.closest && ev.target.closest('.gde-obj [data-f="url"]'); if(!u) return; clearTimeout(qt);
    qt=setTimeout(()=>{ const o=u.closest('.gde-obj'); if(!o) return; const v=normUrl(plain(u)); qrSet(o, okUrl(v) ? {link:v} : {}); }, 250); }, true);
  //  그림 크기: 고른 그림의 아래 양쪽 모서리 점을 끌면 너비(종이 폭의 20 ~ 100 %) — 놓으면 저장 모양의 w
  document.addEventListener('pointerdown', ev=>{ const h=ev.target.closest && ev.target.closest('.gde-rs'); if(!h) return; ev.preventDefault(); ev.stopPropagation();
    const o=h.closest('.gde-obj'), w=h.closest('.gde-imw'), F=w.parentElement.getBoundingClientRect().width, W0=w.getBoundingClientRect().width, x0=ev.clientX, side = h.dataset.rs==='l' ? -1 : 1;
    snapPush(); selObj(o); try{ h.setPointerCapture(ev.pointerId); }catch(_){} let pct=Math.round(W0/F*100);
    const mv=e=>{ pct=Math.max(20, Math.min(100, Math.round((W0 + side*2*(e.clientX-x0))/F*100))); w.classList.add('gde-w'); w.style.width=pct+'%'; };
    const up=()=>{ document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
      const j=jOf(o); if(pct>=100) delete j.w; else j.w=pct; o.dataset.j=JSON.stringify(j); if(pct>=100){ w.classList.remove('gde-w'); w.style.width=''; } changed(true); };
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up); });
  window.addEventListener('scroll', ()=>{ const B=document.getElementById('gdeTbar'); if(B && !B.hidden){ const c=SEL && cellAt(SEL.startContainer); ctx(c ? c.closest('.gd-tw') : null); } }, {passive:true});

  // ---------- 글쇠 ----------
  const atEnd = (u, r) => { const t=document.createRange(); t.setStart(r.endContainer, r.endOffset); t.setEnd(u, u.childNodes.length); return !t.toString().replace(/[\u200b\s]/g, '').length && !t.cloneContents().querySelector('.gde-var'); };
  document.addEventListener('keydown', ev=>{
    const P=paper(); if(!P) return;
    const mod = ev.ctrlKey || ev.metaKey, k = (ev.key||'').toLowerCase();
    if(mod && !ev.altKey){
      if(k==='z' && !ev.shiftKey){ ev.preventDefault(); undo(); return; }
      if(k==='y' || (k==='z' && ev.shiftKey)){ ev.preventDefault(); redo(); return; }
      if(['b','i','u'].includes(k) && P.contains(ev.target)){ ev.preventDefault(); return; } }   // 글자 서식은 저장 모양에 없음 — 「굵은 본문」 · 「소제목」 으로
    if(objSel && objSel.isConnected && (ev.key==='Backspace' || ev.key==='Delete') && !(ev.target.closest && ev.target.closest('[data-f="label"], [data-f="url"]'))){ ev.preventDefault(); removeObj(objSel); return; }
    if(objSel && !['Shift','Control','Alt','Meta'].includes(ev.key) && !(ev.target.closest && ev.target.closest('.gde-obj'))) selObj(null);
    const host = ev.target.closest && ev.target.closest('[contenteditable="true"]'); if(!host || !P.contains(host)) return;
    const f = host.dataset.f;
    if(ev.key==='Enter' && !ev.isComposing){
      if(f==='title' || f==='en' || f==='label' || f==='url'){ ev.preventDefault(); return; }   // 한 줄
      if(f==='lead' || f==='oath' || f==='to'){ ev.preventDefault(); document.execCommand('insertLineBreak'); return; }
      const s=getSelection(); if(!s.rangeCount) return; const n=s.anchorNode;
      if(cellAt(n) || ev.shiftKey){ ev.preventDefault(); document.execCommand('insertLineBreak'); return; }   // 표 칸 · Shift+Enter = 줄바꿈
      const u=unitAt(n);
      if(u && u.matches('div.gd-box, p.gd-note')){ ev.preventDefault();   // 상자 · 작은 글: 가운데 = 줄바꿈 · 끝 = 그 밖에 새 본문 줄
        if(!atEnd(u, s.getRangeAt(0))){ document.execCommand('insertLineBreak'); return; }
        snapPush(); const p=document.createElement('p'); p.innerHTML='<br>'; u.after(p); caretIn(p, true); changed(true); return; }
      return; }   // 그 밖 = 브라우저 그대로 (문단 나눔 · 목록 새 줄 · 빈 목록 줄에서 목록 끝)
    if(ev.key==='Tab'){ ev.preventDefault(); if(host===body() && getSelection().anchorNode && elOf(getSelection().anchorNode).closest('li')) indent(ev.shiftKey); return; } });
  //  글자를 치기 전 모습을 되돌리기에 (이어 치는 동안은 한 번)
  document.addEventListener('beforeinput', ev=>{ const P=paper(); if(!P || !P.contains(ev.target)) return;
    if(ev.inputType==='historyUndo'){ ev.preventDefault(); undo(); return; } if(ev.inputType==='historyRedo'){ ev.preventDefault(); redo(); return; }
    if(/^format/.test(ev.inputType)){ ev.preventDefault(); return; }
    if(!burst || /^(insertParagraph|delete(Content|Word|Soft|Hard|ByCut))/.test(ev.inputType)) snapPush();
    clearTimeout(burst); burst=setTimeout(()=>{ burst=0; }, 800); });
  document.addEventListener('input', ev=>{ const P=paper(); if(!P || !P.contains(ev.target)) return; if(inBody(ev.target) || ev.target===body()) keepSel(tidy); changed(false); });

  // ---------- 붙여넣기 — 워드 · 다른 문서 · 이 편집기에서 복사한 글의 문단 · 제목 · 목록 · 표는 그 모양으로 (글자 서식 · 색 · 그림 파일은 버림) ----------
  function trimEdges(e){ const f=e.firstChild, l=e.lastChild; if(f && f.nodeType===3) f.data=f.data.replace(/^\s+/, ''); if(l && l.nodeType===3) l.data=l.data.replace(/\s+$/, ''); }
  function inl(src, dst){ for(const c of src.childNodes){
    if(c.nodeType===3){ dst.appendChild(document.createTextNode(c.data.replace(/\s+/g, ' '))); continue; }
    if(c.nodeType!==1) continue;
    if(c.tagName==='BR'){ dst.appendChild(document.createElement('br')); continue; }
    if(c.classList.contains('gde-var') && VARS.includes(c.dataset.v)){ const x=document.createElement('span'); x.innerHTML=chip(c.dataset.v); dst.appendChild(x.firstChild); continue; }
    if(/^(STYLE|SCRIPT|META|LINK|TITLE|IMG|SVG|BUTTON)$/.test(c.tagName) || c.classList.contains('gde-x')) continue;
    inl(c, dst); } }
  function listFrom(L){ const n=document.createElement(L.tagName==='OL' ? 'ol' : 'ul');
    [...L.children].filter(x=>x.tagName==='LI').forEach(li=>{ const e=document.createElement('li'), tmp=li.cloneNode(true); tmp.querySelectorAll('ul, ol').forEach(x=>x.remove()); inl(tmp, e); trimEdges(e); if(!e.firstChild) e.appendChild(document.createElement('br'));
      const sub=li.querySelector(':scope > ul, :scope > ol'); if(sub) e.appendChild(listFrom(sub)); n.appendChild(e); });
    return n; }
  function tableFrom(T){ const rows=[...T.rows].map(r=>[...r.cells].map(c=>c.textContent.replace(/\s+/g, ' ').trim())), w=Math.max(1, ...rows.map(r=>r.length));
    const x=document.createElement('div'); x.innerHTML=unitHTML({table: rows.length ? rows.map(r=>r.concat(Array(w-r.length).fill(''))) : [['', '']]}); return x.firstElementChild; }
  function fromHTML(html){ const doc=new DOMParser().parseFromString(html, 'text/html'), out=[]; let pend=null;
    const flush = () => { if(pend){ trimEdges(pend); out.push(pend); pend=null; } };
    const blk = (tag, cls, src) => { const e=document.createElement(tag); if(cls) e.className=cls; inl(src, e); trimEdges(e); return e; };
    const walk = n => { for(const c of n.childNodes){
      if(c.nodeType===3){ if(c.data.trim()){ pend = pend || document.createElement('p'); pend.appendChild(document.createTextNode(c.data.replace(/\s+/g, ' '))); } continue; }
      if(c.nodeType!==1) continue; const t=c.tagName;
      if(/^(STYLE|SCRIPT|META|LINK|TITLE|HEAD|BUTTON)$/.test(t)) continue;
      if(c.classList.contains('gde-obj')){ flush(); const k=c.dataset.k; let j={}; try{ j=JSON.parse(c.dataset.j||'{}'); }catch(_){}
        if(!OBJ.includes(k)) continue; const lab=c.querySelector('[data-f="label"]');
        const b = k==='img' ? {img:/^img\/gdoc\/[\w.-]+$/.test(j.img||'') ? j.img : '', alt:j.alt||'', w:j.w} : k==='link' ? {link:/^https:\/\//.test(j.link||'') ? j.link : '', label:lab ? lab.textContent.trim() : '', qr:j.qr, test:j.test} : k==='visit' ? {visit:1, label:lab ? lab.textContent.trim() : ''} : {[k]:1};
        if(b.qr && !/^img\/gdoc\/[\w.-]+$/.test(b.qr)) delete b.qr; if(!b.qr) delete b.qr; if(!b.test) delete b.test; if(!b.w) delete b.w;
        const x=document.createElement('div'); x.innerHTML=unitHTML(b); out.push(x.firstElementChild); continue; }
      if(t==='H1' || t==='H2'){ flush(); out.push(blk('h2', '', c)); continue; }
      if(/^H[3-6]$/.test(t)){ flush(); out.push(blk('h3', '', c)); continue; }
      if(t==='UL' || t==='OL'){ flush(); out.push(listFrom(c)); continue; }
      if(t==='TABLE'){ flush(); out.push(tableFrom(c)); continue; }
      if(/^(P|DIV|SECTION|ARTICLE|BLOCKQUOTE|HEADER|FOOTER|FIGURE|LI|MAIN|BODY)$/.test(t)){
        if([...c.children].some(x=>/^(P|DIV|H\d|UL|OL|TABLE|SECTION|ARTICLE)$/.test(x.tagName))){ flush(); walk(c); flush(); continue; }
        flush(); const cls = c.classList.contains('gd-box') ? 'gd-box' : c.classList.contains('gd-note') ? 'gd-note' : c.classList.contains('gde-bold') ? 'gde-bold' : '';
        out.push(blk(cls==='gd-box' ? 'div' : 'p', cls, c)); continue; }
      pend = pend || document.createElement('p'); inl({childNodes:[c]}, pend); } };
    walk(doc.body); flush();
    return out.filter(e=>e.classList.contains('gde-obj') || /^(UL|OL)$/.test(e.tagName) || e.classList.contains('gd-tw') || e.textContent.trim() || e.querySelector('.gde-var')); }
  document.addEventListener('paste', ev=>{ const host = ev.target.closest && ev.target.closest('[contenteditable="true"]'); if(!host || !paper().contains(host)) return;
    ev.preventDefault(); snapPush();
    let t = SY.pasteText ? SY.pasteText(ev.clipboardData) : (ev.clipboardData.getData('text/plain')||'');
    const s=getSelection(); if(!s.rangeCount) return; const r=s.getRangeAt(0), n=r.startContainer;
    const one = host!==body(), cell=cellAt(n), li=elOf(n) && elOf(n).closest('li');
    if(one || cell){ if(one && !['oath','lead','to'].includes(host.dataset.f)) t=t.replace(/\s*\n\s*/g, ' '); document.execCommand('insertText', false, t); return; }
    const html = ev.clipboardData.getData('text/html'), U = html ? fromHTML(html) : null;
    if(li || !U || !U.length || (U.length===1 && U[0].tagName==='P' && !U[0].className)){ document.execCommand('insertText', false, li ? t.replace(/\s*\n\s*/g, ' ') : t); return; }
    //  덩어리 붙여넣기: 글쇠 자리에서 그 줄을 둘로 나누고 그 사이에
    let u=unitAt(n); if(!u){ document.execCommand('insertText', false, t); return; }
    r.deleteContents();
    const tailR=document.createRange(); tailR.setStart(r.startContainer, r.startOffset); tailR.setEnd(u, u.childNodes.length);
    const rest=u.cloneNode(false); rest.appendChild(tailR.extractContents());
    let last=u; U.forEach(x=>{ last.after(x); last=x; });
    if(plain(rest).trim() || rest.querySelector('.gde-var')) last.after(rest);
    if(!plain(u).trim() && !u.querySelector('.gde-var')) u.remove();
    tidy(); tail(); wireImgs();
    const end = last.isConnected ? (last.matches('ul,ol') ? last.querySelector('li:last-child') : last.classList.contains('gde-obj') ? null : last) : null; if(end) caretIn(end, false);
    changed(true); syncBar(); });
  document.addEventListener('drop', ev=>{ if(ev.target.closest && ev.target.closest('#gdeDoc')) ev.preventDefault(); });   // 끌어 놓기 막음 (서식이 섞임 · 옮기기는 잘라내기 · 붙여넣기로)

  window.GDE = {
    init(doc, o){ onChange = o && o.onChange || null; askFn = o && o.ask || null; UNDO.length=0; REDO.length=0; paint(JSON.parse(JSON.stringify(doc || DEF))); syncUndo(); },   // 2026-12-27: 처음 열면 되돌리기 · 다시 하기 단추가 꺼져 있게 (전에는 되돌릴 것이 없는데도 켜진 모양)
    get(){ return get(); },
    emptyLinks(){ return [...body().querySelectorAll('.gde-obj[data-k="link"]')].filter(o=>{ const u=o.querySelector('[data-f="url"]'); const v=normUrl(plain(u)); return !okUrl(v) || !/^https:\/\/[^\/\s]+\.[^\/\s.]{2,}/.test(v); }).length; },   // 점 없는 글(「abc」)은 주소로 치지 않음   // 2026-12-27: 지금 적힌 주소로 봄 — 전에는 처음 넣을 때 값(j.link)만 봐서, 새 상자에 주소를 적어도 「주소를 넣어 주세요」 로 저장이 막혔음   // 주소 없는 링크 · QR 상자 수 (저장 전에 막음)
    relayout };
  try{ document.execCommand('defaultParagraphSeparator', false, 'p'); }catch(_){}
  document.documentElement.classList.add('gde');
  document.getElementById('gdMain').innerHTML = '';
  if(window.parent && window.parent!==window) try{ window.parent.dispatchEvent(new CustomEvent('gde-ready', {detail:D})); }catch(_){}
})();
