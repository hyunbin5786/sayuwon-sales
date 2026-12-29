// ▣ js/manual/02-render.js — 글 그리기(작은 마크다운 md) · 화면 그리기(장 · 자주 묻는 질문 · 내부 절차)
  // 기간(start · end)은 화면에서 쓰지 않음 — 2026-12-29 운영팀 「시즌에 대한 내용은 빼기」 · 「상품은 빼기」 (저장된 값은 그대로)
  const byKind = k => rows.filter(r=>r.kind===k).sort((a,b)=>(a.ord||0)-(b.ord||0) || String(a.title).localeCompare(String(b.title),'ko'));

  // ---------- 글 그리기 (작은 마크다운) ----------
  function inline(s){
    return esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\[([^\]]+)\]\(((?:[a-z][a-z0-9-]*\.html|document\/)(?:[?#][^)\s]*)?)\)/g,'<a href="$2">$1</a>')   // 운영 시스템 화면 링크 [예약 취소 요청](cancel.html) — 같은 사이트(테스트 · 배포 그대로)의 그 화면으로 (2026-12-29 「자주 쓰는 링크」 재편)
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g,'$1<a href="$2" target="_blank" rel="noopener">$2</a>')
      .replace(/\[확인 필요\]/g,'<span class="chk">[확인 필요]</span>')
      .replace(/`([^`]+)`/g,'<code>$1</code>');
  }
  function md(src, raw){   // raw: 고치는 칸에 넣을 때 — {{식음업장}} 을 표로 바꾸지 않고 글 그대로
    const L=String(src||'').replace(/\r/g,'').split('\n'); let out='', i=0;
    const list = (re, tag) => { let h=`<${tag}>`; while(i<L.length && re.test(L[i])){ const ind=L[i].match(/^\s*/)[0].length, txt=L[i].replace(re,''); h+=`<li${ind>=2?' style="margin-left:'+Math.min(ind,8)*8+'px"':''}>${inline(txt)}</li>`; i++; } return h+`</${tag}>`; };
    while(i<L.length){ const l=L[i];
      if(/^\s*$/.test(l)){ i++; continue; }
      if(/^:::\s*(\w+)?/.test(l)){ const c=(l.match(/^:::\s*(\w+)/)||[])[1]||'gray'; const buf=[]; i++; while(i<L.length && !/^:::\s*$/.test(L[i])){ buf.push(L[i]); i++; } i++; out+=`<div class="call ${esc(c)}">${md(buf.join('\n'), raw)}</div>`; continue; }
      const lv=!raw && l.match(/^\s*\{\{\s*([가-힣]+)\s*\}\}\s*$/); if(lv && LIVE[lv[1]]){ out+=liveHTML(lv[1]); i++; continue; }
      const h=l.match(/^(#{1,4})\s+(.*)$/); if(h){ const n=Math.min(4, h[1].length+1); out+=`<h${n}>${inline(h[2])}</h${n}>`; i++; continue; }
      if(/^---+\s*$/.test(l)){ out+='<hr>'; i++; continue; }
      if(/^\s*\|/.test(l)){ const tr=[]; while(i<L.length && /^\s*\|/.test(L[i])){ tr.push(L[i]); i++; }
        const cells=r=>r.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim()); const body=tr.filter(r=>!/^\s*\|?\s*:?-{2,}/.test(r));
        out+='<table>'+body.map((r,k)=>`<tr>${cells(r).map(c=>k===0&&tr.length>1&&/^\s*\|?\s*:?-{2,}/.test(tr[1]||'')?`<th>${inline(c).replace(/&lt;br\s*\/?&gt;/g,'<br>')}</th>`:`<td>${inline(c).replace(/&lt;br\s*\/?&gt;/g,'<br>')}</td>`).join('')}</tr>`).join('')+'</table>'; continue; }
      if(/^\s*[-*]\s+/.test(l)){ out+=list(/^\s*[-*]\s+/, 'ul'); continue; }
      if(/^\s*\d+[.)]\s+/.test(l)){ out+=list(/^\s*\d+[.)]\s+/, 'ol'); continue; }
      if(/^>\s?/.test(l)){ const buf=[]; while(i<L.length && /^>\s?/.test(L[i])){ buf.push(L[i].replace(/^>\s?/,'')); i++; } out+=`<div class="call gray">${md(buf.join('\n'), raw)}</div>`; continue; }
      const buf=[]; while(i<L.length && !/^\s*$/.test(L[i]) && !/^(#{1,4}\s|\s*[-*]\s+|\s*\d+[.)]\s+|\s*\||:::|>|---+\s*$)/.test(L[i])){ buf.push(inline(L[i])); i++; }
      out+=`<p>${buf.join('<br>')}</p>`;
    }
    return out;
  }
  // ---------- 다른 화면의 자료를 글에 그대로 (읽기만) — 글에 {{이름}} 한 줄 ----------
  //  {{식음업장}} = 식음업장 메뉴(fnb.html)의 운영일 · 영업시간 (2026-12-29 운영팀 「휴무 · 운영일은 식음업장 메뉴의 정보를 받아오는 걸로」)
  //  {{특별할인}} = 단체 화면 「특별 할인 설정」(공유 기록 spdisc · 처음 목록 SY_SPD) · {{기업프로모션}} = 기업 프로모션 할인(promo.html · promodb · 진행 중인 것만)
  //  {{협업여행사}} = 협업 여행사 할인 현황(agency.html · agencydb · 올해 명단 AG.listOf) (2026-12-29 운영팀 「할인 정책 및 증빙서류는 여기에 적혀있는 것들에 따라서 · 다 연동되도록」)
  let LIVE_ITEMS=null, liveAsk=false;
  function liveLoad(){ if(liveAsk) return; liveAsk=true; const set=items=>{ if(!Array.isArray(items)) return; LIVE_ITEMS=items; if(loaded) paint(); };
    SY.listCached().then(set).catch(()=>{}); SY.list().then(j=>set(j && j.items)).catch(()=>{ if(!LIVE_ITEMS){ LIVE_ITEMS=[]; if(loaded) paint(); } }); }
  const histOf = id => { const it=(LIVE_ITEMS||[]).find(x=>x && x.id===id && !x.deleted); try{ return JSON.parse((it && it.history)||'null')||null; }catch(_){ return null; } };
  const liveTable = (cap, href, head, body, cls) => `<div class="tw"><table class="mn-live ${cls||''}"><caption><a href="${href}">${esc(cap)}</a></caption><tr>${head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr>${body.join('')}</table></div>`;
  const cell = v => `<td>${String(v==null?'':v).trim() ? esc(String(v).trim()).replace(/\n/g,'<br>') : '—'}</td>`;
  const FNB_BASE={gaga:'가가빈빈', mong:'몽몽차방', hyun:'현암'}, DOW7=['월','화','수','목','금','토','일'];
  const fnbDays = d => { if(!d.length) return '—'; if(d.length===7) return '매일'; const ix=d.map(w=>DOW7.indexOf(w)), run=ix.every((v, i)=>!i || v===ix[i-1]+1);
    return (run && d.length>2 ? d[0]+' ~ '+d[d.length-1] : d.join(' · '))+' ('+DOW7.filter(w=>!d.includes(w)).join(' · ')+' 휴무)'; };
  const LIVE = {
    식음업장(){ const L=[], bk=Object.keys(FNB_BASE);
      LIVE_ITEMS.forEach(it=>{ if(!it || it.deleted || it.callType!=='카페메뉴' || !/^cafe./.test(String(it.id))) return; let h=null; try{ h=JSON.parse(it.history||'null'); }catch(_){}
        if(!h || typeof h!=='object' || h.gone) return; const k=String(it.id).slice(4), nm=String(h.name||FNB_BASE[k]||'').trim(); if(!nm) return;
        L.push({k, nm, o:bk.includes(k) ? bk.indexOf(k) : 9, at:String(it.saved||''), days:Array.isArray(h.days) ? DOW7.filter(w=>h.days.includes(w)) : [], open:SY.timeOk(h.open)||'', close:SY.timeOk(h.close)||''}); });
      L.sort((a, b)=>a.o-b.o || a.at.localeCompare(b.at));
      if(!L.length) return '<p>식음업장 메뉴에 영업 정보가 없습니다.</p>';
      return '<table class="mn-fnb"><tr><th>식음업장</th><th>운영일</th><th>영업시간</th></tr>'+L.map(f=>`<tr><td><a href="fnb.html?shop=${encodeURIComponent(f.k)}">${esc(f.nm)}</a></td><td>${esc(fnbDays(f.days))}</td><td>${f.open||f.close ? esc((f.open||'')+' ~ '+(f.close||'')) : '—'}</td></tr>`).join('')+'</table>'; },
    특별할인(){ const on=Object.fromEntries(SY_SPD.ON), L=SY_SPD.list(LIVE_ITEMS).filter(s=>s && s.k && !s.off && (s.name||s.short));
      return liveTable('단체 · 특별 할인', 'group.html', ['할인','할인율','적용','증빙'], L.map(s=>{ const r=Math.min(1, Math.max(0, +s.rate||0));
        return `<tr>${cell(s.name||s.short)}${cell(r>=1 ? '무료' : Math.round(r*100)+'%')}${cell(on[s.on||'all']||'')}${cell(s.proof)}</tr>`; }), 'lv-sp'); },
    기업프로모션(){ const h=histOf('promodb'), today=opsToday();
      const live=r => !r.ended && String(r.name||'').trim() && (t=>!t || t>=today)(opsPeriod(r.period).to);
      const L=((h && h.rows)||[]).filter(live).sort((a, b)=>String(a.name).localeCompare(String(b.name), 'ko'));
      if(!L.length) return '<p><a href="promo.html">기업 프로모션 할인</a>: 진행 중인 업체가 없습니다.</p>';
      const pct=r => [['관람',r.view],['식사 등',r.food],['몽몽차방',r.cha],['몽몽마방',r.ma],['가가빈빈',r.gaga],['업체',r.corp]].filter(x=>String(x[1]||'').trim()).map(x=>x[0]+' '+String(x[1]).trim()).join(' · ');
      return liveTable('기업 프로모션 할인 (진행 중)', 'promo.html', ['업체','대상 · 허용 인원','할인','할인 코드','증빙','기간'], L.map(r=>`<tr>${cell(r.name)}${cell([r.target, r.ppl].filter(v=>String(v||'').trim()).join(' · '))}${cell(pct(r))}${cell(r.code)}${cell(r.proof)}${cell(r.period)}</tr>`), 'lv-pm'); },
    협업여행사(){ const h=histOf('agencydb')||{rows:typeof AG!=='undefined' ? AG.SEED : []}; if(typeof AG==='undefined') return '';
      const Y=+opsToday().slice(0,4), L=AG.listOf(h, Y).sort((a, b)=>String(a.name).localeCompare(String(b.name), 'ko'));
      if(!L.length) return '<p><a href="agency.html">협업 여행사 할인 현황</a>: 명단이 없습니다.</p>';
      return liveTable(`협업 여행사 (${AG.yearFor(h, Y)}년)`, 'agency.html', ['여행사','할인율','비고'], L.map(r=>`<tr>${cell(AG.line1(r.name))}${cell(r.rate)}${cell(r.note==='-' ? '' : r.note)}</tr>`)); },
  };
  function liveHTML(k){ liveLoad(); if(!LIVE_ITEMS) return '<p><span class="sy-spin" role="status" aria-label="불러오는 중"></span></p>'; try{ return LIVE[k](); }catch(_){ return ''; } }
  const won = n => n==null || n==='' ? '' : Number(n).toLocaleString('ko-KR')+'원';
  const catCls = c => 'c-'+String(c||'').replace(/[\s+·]/g,'');

  // ---------- 화면 ----------
  function nav(){
    const nP=byKind('prop').filter(p=>(p.data.status||'검토 대기')==='검토 대기').length, nN=byKind('notice').filter(n=>(n.data.status||'정리 대기')==='정리 대기').length;
    const cnt = k => k==='faq' ? byKind('faq').length : k==='proc' ? byKind('proc').length : 0;
    $('#nav').innerHTML = `<div class="mn-nav-h">차례</div><a data-go="home" class="${view==='home'?'on':''}">전체 보기</a>`
      + PARTS.map(([pk,pn,subs])=>`<a data-go="${pk}" class="pt${view===pk?' on':''}">${esc(pn)}${subs.length===1&&cnt(subs[0])?`<span class="n">${cnt(subs[0])}</span>`:''}</a>`   // 장이 하나뿐인 묶음(2. 응대 FAQ)은 아래 줄 없이
        + (subs.length>1 ? subs.map(k=>`<a data-go="${pk}" data-jump="${k}" class="sub">${esc(CH_NAME[k])}${cnt(k)?`<span class="n">${cnt(k)}</span>`:''}</a>`).join('') : '')).join('')
      + `<hr><a data-go="notice" class="${view==='notice'?'on':''}">안내문 · 반영${nP+nN?`<span class="n hot">${nP+nN}</span>`:''}</a>`
      + `<a data-trash="1" role="button" tabindex="0">삭제된 항목${trashList().length?`<span class="n">${trashList().length}</span>`:''}</a>`;
  }
  const secBlocks = k => byKind('sec').filter(r=>r.cat===k);
  const blockHTML = r => `<div class="mn-blk" id="r-${esc(r.id)}">${r.title?`<h3>${esc(r.title)} <span class="mn-meta">${r.by?esc(r.by)+' · ':''}${r.updated?esc(SY.atYmd(r.updated)):''}</span><button type="button" class="ed" data-edit="${esc(r.id)}">고치기</button></h3>`:`<button type="button" class="ed ed-tr" data-edit="${esc(r.id)}">고치기</button>`}<div class="md">${md(r.data.body)}</div></div>`;
  // 더하기 단추: FAQ · 절차 장은 그것 하나 · 그 밖의 장은 「＋ 글 더하기」 (2026-12-29 운영팀 「더 간결하게」 — FAQ 장의 「＋ 글 더하기」 뺌 · 이미 있는 글은 「고치기」 그대로)
  const addBtn = k => k==='faq' ? `<button type="button" class="btn primary sm" data-add="faq">＋ FAQ 더하기</button>` : k==='proc' ? `<button type="button" class="btn primary sm" data-add="proc">＋ 절차 더하기</button>` : `<button type="button" class="btn primary sm" data-add="sec" data-cat="${k}">＋ 글 더하기</button>`;
  function chapter(k, solo){   // solo: 묶음에 장이 하나뿐 → 장 이름 · 더하기 단추는 묶음 제목 줄에 (카드 안에 빈 줄을 두지 않음)
    const secs=secBlocks(k);
    let h=`<section class="mn-sec" id="ch-${k}">${solo ? '' : `<h2>${esc(CH_NAME[k])}<span class="sp"></span>${addBtn(k)}</h2>`}${secs.map(blockHTML).join('')}`;
    if(k==='faq') h+=faqHTML(); if(k==='proc') h+=procHTML();
    if(!secs.length && !['faq','proc'].includes(k)) h+='<p class="hint">아직 글이 없습니다. 「＋ 글 더하기」로 적어 주세요.</p>';
    return h+'</section>';
  }
  // 상품 카드 · 상품 목록(prodCard · prodHTML)은 없앰 — 2026-12-29 운영팀 「상품은 빼기」
  function faqItem(r, open){ const d=r.data||{};
    return `<details class="fq" id="r-${esc(r.id)}"${open?' open':''}><summary><span class="q">${esc(r.title)}</span>${d.boss?'<span class="tag boss">상급자 확인 필요</span>':''}${r.cat && !faqCat?`<span class="tag">${esc(r.cat)}</span>`:''}</summary>`
      + `<div class="a md">${md(d.a)}${d.body?md(d.body):''}<div style="text-align:right;margin-top:4px">${d.catAI?'<span class="tag ai" title="노션에서 카테고리가 비어 있어 AI가 붙인 것 — 맞지 않으면 「고치기」">카테고리 AI 추천</span> ':''}<button type="button" class="ed" style="opacity:1" data-edit="${esc(r.id)}">고치기</button></div></div></details>`; }
  function faqHTML(){
    const all=byKind('faq'), cats=[...new Set(all.map(r=>r.cat||'(카테고리 없음)'))].sort(fcatSort);
    const L=all.filter(r=>!faqCat || (r.cat||'(카테고리 없음)')===faqCat);
    return `<div class="fq-cats"><button type="button" class="chip${!faqCat?' on':''}" data-fcat="">전체<small>${all.length}</small></button>${cats.map(c=>`<button type="button" class="chip${faqCat===c?' on':''}" data-fcat="${esc(c)}">${esc(c)}<small>${all.filter(r=>(r.cat||'(카테고리 없음)')===c).length}</small></button>`).join('')}</div>`
      + (L.length ? `<div class="fq-list">${L.map(r=>faqItem(r,false)).join('')}</div>` : '<p class="hint">FAQ가 없습니다.</p>');
  }
  function procHTML(){ const L=byKind('proc');
    return L.length ? L.map(r=>`<div class="pr" data-peek="${esc(r.id)}" tabindex="0"><b>${esc(r.title)}</b><div class="w">${r.data.when?'언제: '+inline(r.data.when):''}${r.data.screen?' · 화면: '+inline(r.data.screen):''}${r.data.owner?' · 담당: '+inline(r.data.owner):''}</div></div>`).join('') : '<p class="hint">절차가 없습니다.</p>'; }

  function paint(){
    nav();
    if(!loaded) return;
    const q=$('#q').value.trim(); document.body.classList.toggle('mn-searching', !!q);
    if(q){ $('#main').innerHTML=searchHTML(q); markIn($('#main'), lastTerms); return; }
    if(view==='notice'){ $('#main').innerHTML=noticeHTML(); return; }
    // 넓은 화면은 본문을 두 열로 (2026-12-29 운영팀 「2열이 가로로 너무 넓어 · 2열과 3열로 나누어서」): 전체 보기 = 응대 기본 | FAQ · 내부 업무 절차 · 한 묶음만 볼 때 = 앞의 장들 | 마지막 장(한눈에 보기 · 자주 쓰는 링크) · FAQ 만 볼 때 = 질문을 두 열로 — 좁으면 한 줄로 (css/manual.css .mn-cols)
    const cols = (a, b) => `<div class="mn-cols"><div class="mn-col">${a}</div><div class="mn-col">${b}</div></div>`;
    const part = ([pk,pn,subs], split) => `<div class="mn-part" id="pt-${pk}"><h1 class="mn-ph"><span>${esc(pn)}</span>${subs.length===1 ? addBtn(subs[0]) : ''}</h1>`
      + (split && subs.length>1 ? cols(subs.slice(0, -1).map(k=>chapter(k, false)).join(''), chapter(subs[subs.length-1], false)) : subs.map(k=>chapter(k, subs.length===1)).join('')) + '</div>';
    const empty = !rows.filter(r=>['sec','prod','faq','proc'].includes(r.kind)).length;   // 비어 있어도 장 · 「＋ 더하기」 단추는 보이게 (2026-12-28 QA · 예전엔 불러오기 상자만 보여 직접 적을 수 없었음)
    const P=PARTS.find(p=>p[0]===view) || PARTS[0]; $('#main').classList.toggle('mn-fq2', view!=='home' && P[2].length===1 && P[2][0]==='faq');
    $('#main').innerHTML = (empty ? emptyHTML() : '') + (view==='home' ? cols(part(PARTS[0]), PARTS.slice(1).map(p=>part(p)).join('')) : part(P, true));
  }
  function jump(k){ const el=document.getElementById('ch-'+k); if(el) el.scrollIntoView({block:'start'}); }
  const emptyHTML = () => `<div class="mn-empty"><p><b>아직 매뉴얼 내용이 없습니다.</b></p><p class="hint">노션에서 옮긴 파일(<code>manual-import.json</code>)을 불러오면 글 · FAQ · 내부 절차가 한 번에 들어갑니다.</p>`
    + `<p><label class="btn primary">매뉴얼 파일 불러오기<input type="file" id="impFile" accept=".json" hidden></label></p></div>`;

