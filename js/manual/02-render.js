// ▣ js/manual/02-render.js — 기간 · 글 그리기(작은 마크다운 md) · 화면 그리기(장 · 상품 · 자주 묻는 질문)
  // ---------- 기간 ----------
  const phase = r => { const t=today(); return r.end && r.end<t ? 'past' : r.start && r.start>t ? 'soon' : 'live'; };
  const md2 = d => d ? `${+d.slice(5,7)}/${+d.slice(8)}` : '';
  const perTag = r => { const p=phase(r); if(!r.start && !r.end) return '';
    return p==='past' ? `<span class="tag past">지난 · ${md2(r.end)} 끝</span>` : p==='soon' ? `<span class="tag soon">예정 · ${md2(r.start)}부터</span>` : `<span class="tag per">${r.start?md2(r.start):''}~${r.end?md2(r.end):''}</span>`; };
  const visible = r => showPast || phase(r)!=='past';
  const byKind = k => rows.filter(r=>r.kind===k).sort((a,b)=>(a.ord||0)-(b.ord||0) || String(a.title).localeCompare(String(b.title),'ko'));

  // ---------- 글 그리기 (작은 마크다운) ----------
  function inline(s){
    return esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g,'$1<a href="$2" target="_blank" rel="noopener">$2</a>')
      .replace(/\[확인 필요\]/g,'<span class="chk">[확인 필요]</span>')
      .replace(/`([^`]+)`/g,'<code>$1</code>');
  }
  function md(src){
    const L=String(src||'').replace(/\r/g,'').split('\n'); let out='', i=0;
    const list = (re, tag) => { let h=`<${tag}>`; while(i<L.length && re.test(L[i])){ const ind=L[i].match(/^\s*/)[0].length, txt=L[i].replace(re,''); h+=`<li${ind>=2?' style="margin-left:'+Math.min(ind,8)*8+'px"':''}>${inline(txt)}</li>`; i++; } return h+`</${tag}>`; };
    while(i<L.length){ const l=L[i];
      if(/^\s*$/.test(l)){ i++; continue; }
      if(/^:::\s*(\w+)?/.test(l)){ const c=(l.match(/^:::\s*(\w+)/)||[])[1]||'gray'; const buf=[]; i++; while(i<L.length && !/^:::\s*$/.test(L[i])){ buf.push(L[i]); i++; } i++; out+=`<div class="call ${esc(c)}">${md(buf.join('\n'))}</div>`; continue; }
      const h=l.match(/^(#{1,4})\s+(.*)$/); if(h){ const n=Math.min(4, h[1].length+1); out+=`<h${n}>${inline(h[2])}</h${n}>`; i++; continue; }
      if(/^---+\s*$/.test(l)){ out+='<hr>'; i++; continue; }
      if(/^\s*\|/.test(l)){ const tr=[]; while(i<L.length && /^\s*\|/.test(L[i])){ tr.push(L[i]); i++; }
        const cells=r=>r.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim()); const body=tr.filter(r=>!/^\s*\|?\s*:?-{2,}/.test(r));
        out+='<table>'+body.map((r,k)=>`<tr>${cells(r).map(c=>k===0&&tr.length>1&&/^\s*\|?\s*:?-{2,}/.test(tr[1]||'')?`<th>${inline(c).replace(/&lt;br\s*\/?&gt;/g,'<br>')}</th>`:`<td>${inline(c).replace(/&lt;br\s*\/?&gt;/g,'<br>')}</td>`).join('')}</tr>`).join('')+'</table>'; continue; }
      if(/^\s*[-*]\s+/.test(l)){ out+=list(/^\s*[-*]\s+/, 'ul'); continue; }
      if(/^\s*\d+[.)]\s+/.test(l)){ out+=list(/^\s*\d+[.)]\s+/, 'ol'); continue; }
      if(/^>\s?/.test(l)){ const buf=[]; while(i<L.length && /^>\s?/.test(L[i])){ buf.push(L[i].replace(/^>\s?/,'')); i++; } out+=`<div class="call gray">${md(buf.join('\n'))}</div>`; continue; }
      const buf=[]; while(i<L.length && !/^\s*$/.test(L[i]) && !/^(#{1,4}\s|\s*[-*]\s+|\s*\d+[.)]\s+|\s*\||:::|>|---+\s*$)/.test(L[i])){ buf.push(inline(L[i])); i++; }
      out+=`<p>${buf.join('<br>')}</p>`;
    }
    return out;
  }
  const won = n => n==null || n==='' ? '' : Number(n).toLocaleString('ko-KR')+'원';
  const catCls = c => 'c-'+String(c||'').replace(/[\s+·]/g,'');

  // ---------- 화면 ----------
  function nav(){
    const nP=byKind('prop').filter(p=>(p.data.status||'검토 대기')==='검토 대기').length, nN=byKind('notice').filter(n=>(n.data.status||'정리 대기')==='정리 대기').length;
    const cnt = k => k==='prod' ? byKind('prod').filter(visible).length : k==='faq' ? byKind('faq').filter(visible).length : k==='proc' ? byKind('proc').filter(visible).length : 0;
    $('#nav').innerHTML = `<div class="mn-nav-h">차례</div><a data-go="home" class="${view==='home'?'on':''}">전체 보기</a>`
      + PARTS.map(([pk,pn,subs])=>`<a data-go="${pk}" class="pt${view===pk?' on':''}">${esc(pn)}${subs.length===1&&cnt(subs[0])?`<span class="n">${cnt(subs[0])}</span>`:''}</a>`   // 장이 하나뿐인 묶음(2. 상품)은 아래 줄 없이
        + (subs.length>1 ? subs.map(k=>`<a data-go="${pk}" data-jump="${k}" class="sub">${esc(CH_NAME[k])}${cnt(k)?`<span class="n">${cnt(k)}</span>`:''}</a>`).join('') : '')).join('')
      + `<hr><a data-go="notice" class="${view==='notice'?'on':''}">안내문 · 반영${nP+nN?`<span class="n hot">${nP+nN}</span>`:''}</a>`
      + `<a data-trash="1" role="button" tabindex="0">삭제된 항목${trashList().length?`<span class="n">${trashList().length}</span>`:''}</a>`
      + `<label class="past-t" title="운영 기간이 끝난 상품 · 글도 보기 (예전 것 다시 보기)"><input type="checkbox" id="pastT"${showPast?' checked':''}> 지난 것도 보기</label>`;
  }
  const secBlocks = k => byKind('sec').filter(r=>r.cat===k && visible(r));
  const blockHTML = r => `<div class="mn-blk${phase(r)==='past'?' past':''}" id="r-${esc(r.id)}">${r.title?`<h3>${esc(r.title)} ${perTag(r)}<span class="mn-meta">${r.by?esc(r.by)+' · ':''}${r.updated?esc(SY.atYmd(r.updated)):''}</span><button type="button" class="ed" data-edit="${esc(r.id)}">고치기</button></h3>`:`<div style="text-align:right"><button type="button" class="ed" data-edit="${esc(r.id)}">고치기</button></div>`}<div class="md">${md(r.data.body)}</div></div>`;
  function chapter(k, solo){   // solo: 묶음에 장이 하나뿐 → 장 이름은 묶음 제목과 같아서 안 씀
    const name=solo ? '' : CH_NAME[k], secs=secBlocks(k);
    let h=`<section class="mn-sec" id="ch-${k}"><h2>${esc(name)}<span class="sp"></span><button type="button" class="btn primary sm" data-add="sec" data-cat="${k}">＋ 글 더하기</button>`
      + (k==='prod'?`<button type="button" class="btn sm" data-add="prod">＋ 상품 더하기</button>`:k==='faq'?`<button type="button" class="btn sm" data-add="faq">＋ FAQ 더하기</button>`:k==='proc'?`<button type="button" class="btn sm" data-add="proc">＋ 절차 더하기</button>`:'')
      + `</h2>${secs.map(blockHTML).join('')}`;
    if(k==='prod') h+=prodHTML(); if(k==='faq') h+=faqHTML(); if(k==='proc') h+=procHTML();
    if(!secs.length && !['prod','faq','proc'].includes(k)) h+='<p class="hint">아직 글이 없습니다. 「＋ 글 더하기」로 적어 주세요.</p>';
    return h+'</section>';
  }
  function prodCard(r){ const d=r.data||{};
    return `<div class="pc${phase(r)==='past'?' past':''}" data-peek="${esc(r.id)}" tabindex="0"><div class="h"><b>${esc(r.title)}</b>${r.cat?`<span class="tag ${catCls(r.cat)}">${esc(r.cat)}</span>`:''}</div>`
      + (perTag(r)?`<div>${perTag(r)}</div>`:'')
      + ((d.pWeek!=null&&d.pWeek!=='')||(d.pEnd!=null&&d.pEnd!=='') ? `<div class="price">${d.pWeek!=null&&d.pWeek!==''?`<span>평일</span><b>${won(d.pWeek)}</b>`:''}${d.pEnd!=null&&d.pEnd!==''?` <span>주말·공휴일</span><b>${won(d.pEnd)}</b>`:''}</div>` : '')
      + `<dl>${d.days?`<dt>운영일</dt><dd>${inline(d.days)}</dd>`:''}${d.time?`<dt>시간</dt><dd>${inline(d.time)}</dd>`:''}${d.cap?`<dt>정원</dt><dd>${inline(d.cap)}</dd>`:''}${d.deadline?`<dt>예약 마감</dt><dd>${inline(d.deadline)}</dd>`:''}</dl>`
      + (d.caution?`<div class="cau">${inline(d.caution)}</div>`:'') + `</div>`; }
  function prodHTML(){
    const all=byKind('prod').filter(visible), cats=[...new Set([...PROD_CATS, ...all.map(r=>r.cat).filter(Boolean)])].filter(c=>all.some(r=>r.cat===c)), none=all.filter(r=>!r.cat).length;
    const L=all.filter(r=>!prodCat || (prodCat==='-' ? !r.cat : r.cat===prodCat)).sort((a,b)=>({live:0,soon:1,past:2}[phase(a)]-{live:0,soon:1,past:2}[phase(b)]) || (PROD_CATS.indexOf(a.cat)+1||9)-(PROD_CATS.indexOf(b.cat)+1||9) || String(a.title).localeCompare(String(b.title),'ko'));
    return `<div class="mn-bar"><button type="button" class="chip${!prodCat?' on':''}" data-pcat="">전체<small>${all.length}</small></button>${cats.map(c=>`<button type="button" class="chip${prodCat===c?' on':''}" data-pcat="${esc(c)}">${esc(c)}<small>${all.filter(r=>r.cat===c).length}</small></button>`).join('')}${none?`<button type="button" class="chip${prodCat==='-'?' on':''}" data-pcat="-">구분 없음<small>${none}</small></button>`:''}</div>`
      + (L.length ? `<div class="pgrid">${L.map(prodCard).join('')}</div>` : '<p class="hint">상품이 없습니다.</p>');
  }
  function faqItem(r, open){ const d=r.data||{};
    return `<details class="fq${phase(r)==='past'?' past':''}" id="r-${esc(r.id)}"${open?' open':''}><summary><span class="q">${esc(r.title)}</span>${d.boss?'<span class="tag boss">상급자 확인 필요</span>':''}${perTag(r)}${r.cat?`<span class="tag">${esc(r.cat)}</span>`:''}</summary>`
      + `<div class="a md">${md(d.a)}${d.body?md(d.body):''}<div style="text-align:right;margin-top:4px">${d.catAI?'<span class="tag ai" title="노션에서 카테고리가 비어 있어 AI가 붙인 것 — 맞지 않으면 「고치기」">카테고리 AI 추천</span> ':''}<button type="button" class="ed" style="opacity:1" data-edit="${esc(r.id)}">고치기</button></div></div></details>`; }
  function faqHTML(){
    const all=byKind('faq').filter(visible), cats=[...new Set(all.map(r=>r.cat||'(카테고리 없음)'))].sort(fcatSort);
    const L=all.filter(r=>!faqCat || (r.cat||'(카테고리 없음)')===faqCat);
    return `<div class="fq-cats"><button type="button" class="chip${!faqCat?' on':''}" data-fcat="">전체<small>${all.length}</small></button>${cats.map(c=>`<button type="button" class="chip${faqCat===c?' on':''}" data-fcat="${esc(c)}">${esc(c)}<small>${all.filter(r=>(r.cat||'(카테고리 없음)')===c).length}</small></button>`).join('')}</div>`
      + (L.length ? L.map(r=>faqItem(r,false)).join('') : '<p class="hint">FAQ가 없습니다.</p>');
  }
  function procHTML(){ const L=byKind('proc').filter(visible);
    return L.length ? L.map(r=>`<div class="pr" data-peek="${esc(r.id)}" tabindex="0"><b>${esc(r.title)}</b> ${perTag(r)}<div class="w">${r.data.when?'언제: '+inline(r.data.when):''}${r.data.screen?' · 화면: '+inline(r.data.screen):''}${r.data.owner?' · 담당: '+inline(r.data.owner):''}</div></div>`).join('') : '<p class="hint">절차가 없습니다.</p>'; }

  function paint(){
    nav();
    if(!loaded) return;
    const q=$('#q').value.trim(); document.body.classList.toggle('mn-searching', !!q);
    if(q){ $('#main').innerHTML=searchHTML(q); markIn($('#main'), lastTerms); return; }
    if(view==='notice'){ $('#main').innerHTML=noticeHTML(); return; }
    const part = ([pk,pn,subs]) => `<div class="mn-part" id="pt-${pk}"><h1 class="mn-ph">${esc(pn)}</h1>${subs.map(k=>chapter(k, subs.length===1)).join('')}</div>`;
    const empty = !rows.filter(r=>['sec','prod','faq','proc'].includes(r.kind)).length;   // 비어 있어도 장 · 「＋ 더하기」 단추는 보이게 (2026-12-28 QA · 예전엔 불러오기 상자만 보여 직접 적을 수 없었음)
    $('#main').innerHTML = (empty ? emptyHTML() : '') + (view==='home' ? PARTS.map(part).join('') : part(PARTS.find(p=>p[0]===view) || PARTS[0]));
  }
  function jump(k){ const el=document.getElementById('ch-'+k); if(el) el.scrollIntoView({block:'start'}); }
  const emptyHTML = () => `<div class="mn-empty"><p><b>아직 매뉴얼 내용이 없습니다.</b></p><p class="hint">노션에서 옮긴 파일(<code>manual-import.json</code>)을 불러오면 1~10장 · 상품 · FAQ · 내부 절차가 한 번에 들어갑니다.</p>`
    + `<p><label class="btn primary">매뉴얼 파일 불러오기<input type="file" id="impFile" accept=".json" hidden></label></p></div>`;

