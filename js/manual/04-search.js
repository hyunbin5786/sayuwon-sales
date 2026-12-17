// ▣ js/manual/04-search.js — 찾기(조사 떼기 · 비슷한 말 SYN · 점수)
  // ---------- 찾기 ----------
  // 비슷한 말: 한 묶음 안의 말은 서로 같게 봄 (자주 묻는 것 위주 · 늘려 가면 됨)
  const SYN = [
    ['유모차','휠체어','보행기','웨건'],['반려동물','반려견','강아지','애견','고양이','펫','애완'],['주차','주차장','차량','자가용','승용차','차타고','차로'],
    ['환불','취소','반환','돈돌려'],['할인','감면','우대','싸게','프로모션'],['아이','아동','어린이','유아','미취학','아기','애기','초등','자녀','키즈','8세'],
    ['우천','비오','비가','비와','우의','강우','우산','장마','날씨'],['식사','밥상','런치','디너','점심','저녁','레스토랑','식당','코스','다이닝','사담','마방'],
    ['카페','커피','음료','티하우스','가가빈빈','몽몽차방','요요빈빈','다과'],['대중교통','버스','급행','택시','지하철','팔거','교통','정류장'],['셔틀','픽업'],
    ['숙박','숙소','호텔','스테이','인터불고','잠잘','묵을'],['흡연','담배','금연'],['촬영','사진','카메라','스냅','드론','삼각대','웨딩'],
    ['경로','어르신','노인','장애인','장애'],['학생','청소년','학생증','중학생','고등학생'],['단체','20인','20명','단체예약','인솔'],
    ['외부음식','도시락','김밥','반입','음식','주류','콜키지','텀블러','생수'],['결제','카드','현금','상품권','관람권','계좌','바코드'],
    ['휴무','쉬는','휴장','휴일','명절','설날','추석','쉬나','영업일','운영일','월요일'],['입장','입장시간','입장마감','도착','들어가'],
    ['퇴장','재입장','나가','나갔다'],['예약','예매'],['변경','바꾸','옮기','일정변경','날짜변경','예약변경'],['겨울','윈터','시즌','크리스마스','송년','동지'],
    ['가격','요금','금액','얼마','비용','관람료','입장료','티켓'],['시간','몇시','운영시간','언제','오픈','마감'],['지각','늦','늦어','지연'],
    ['비건','채식','알레르기','알러지','고기'],['도슨트','해설','가이드','투어'],['대관','행사','세미나','촬영대관'],['군위','주민'],['국가유공자','보훈'],['간송'],
  ];
  const STOP = new Set('알려주세 알려주 주세 궁금 궁금해 어떻게 어떡해 되나요 되요 돼요 되는지 가능 가능한가요 가능해요 가능한지 있나요 있어요 있는지 알려줘 알려주세요 문의 하나요 해요 하는지 뭐 뭐야 무엇 무엇인가요 인가요 건가요 할 수 있는 좀 혹시 그리고 그럼 네 저 제가 우리 고객 손님 하면 하려면 싶어요 싶은데 데 때 경우 요 거 것 이 그 안내 말씀 대해 대한 관련 해야 하나 되나 맞나요 인지 어디 어디서'.split(' '));
  const JOSA = ['에서는','으로는','이라도','에서도','까지는','부터는','이에요','인가요','인데요','이랑은','에서','으로','에게','까지','부터','처럼','이랑','하고','이나','라도','은','는','이','가','을','를','에','도','만','의','로','와','과','랑','요','나'];
  const norm = s => String(s||'').toLowerCase().replace(/\s+/g,'');
  function variants(tok){ const out=new Set([tok]); JOSA.forEach(j=>{ if(tok.endsWith(j) && tok.length-j.length>=2) out.add(tok.slice(0,-j.length)); });
    ['하나요','되나요','인가요','할까요','될까요','해요','돼요','되요','가능','하면','했는데','인데','나요','어요','아요'].forEach(e=>{ if(tok.endsWith(e) && tok.length-e.length>=2) out.add(tok.slice(0,-e.length)); });
    return [...out]; }
  function terms(q){   // [[같게 볼 말들], …]
    const toks=String(q).toLowerCase().replace(/[?!.,~'"“”‘’()·/]/g,' ').split(/\s+/).filter(Boolean);
    const groups=[];
    toks.forEach(t=>{ const vs=variants(t).filter(v=>v.length>=2 || SYN.some(g=>g.includes(v))); if(!vs.length || vs.some(v=>STOP.has(v))) return;   // 조사를 뗀 모양이라도 흔한 말(되나요 · 알려주세요 …)이면 뺌
      const set=new Set(vs.filter(v=>!STOP.has(v)));
      const base=[...set]; SYN.forEach(g=>{ if(g.some(w=>base.some(v=>v===w || (w.length>=2 && v.includes(w))))) g.forEach(w=>set.add(w)); });   // 내 말이 비슷한 말을 품고 있을 때만 (단체예약 ⊃ 예약 처럼 거꾸로는 넓어져서 안 함)
      if(set.size) groups.push({main:vs.find(v=>!STOP.has(v))||vs[0], words:[...set]}); });
    // 띄어 쓴 말 사이에 걸친 비슷한 말도 (예: 「비 오면」 → 비오 → 우천 묶음)
    const cq=norm(q); SYN.forEach(g=>{ if(g.some(w=>w.length>=2 && cq.includes(w)) && !groups.some(x=>x.words.some(w=>g.includes(w)))) groups.push({main:g.find(w=>cq.includes(w)), words:[...g]}); });
    if(!groups.length && toks.length) groups.push({main:norm(q), words:[norm(q)]});
    groups.forEach(g=>{ g.soft = SOFT.includes(g.main); });   // 흔한 말(예약 · 시간 · 가격)은 맞으면 조금 더하고, 없어도 덜 깎음
    return groups; }
  const SOFT = ['예약','시간','가격','번호','방법','얼마','몇시','언제','금액','요금'];
  let DOCS=[], lastTerms=[];
  function buildIndex(){
    DOCS=[];
    rows.forEach(r=>{ const d=r.data||{}, past=phase(r)==='past';
      if(r.kind==='prod') DOCS.push({r, kind:'prod', title:r.title, cat:r.cat, key:[d.caution, d.days, d.time, d.cap, d.deadline, won(d.pWeek), won(d.pEnd)].join(' '), body:d.body||'', past, price:true});
      else if(r.kind==='faq') DOCS.push({r, kind:'faq', title:r.title, cat:r.cat, key:d.a||'', body:d.body||'', past});
      else if(r.kind==='proc') DOCS.push({r, kind:'proc', title:r.title, cat:'', key:[d.when,d.screen,d.owner].join(' '), body:d.body||'', past});
      else if(r.kind==='sec' && r.cat!=='intro'){   // 글은 작은 제목(##)마다 · 너무 길면 문단 묶음으로 나눔
        const parts=[]; let cur={h:r.title||'', lines:[]};
        String(d.body||'').split('\n').forEach(l=>{ const h=l.match(/^#{1,4}\s+(.*)$/); if(h){ if(cur.lines.join('').trim()) parts.push(cur); cur={h:h[1], lines:[]}; } else cur.lines.push(l); });
        if(cur.lines.join('').trim()) parts.push(cur);
        parts.forEach((p,i)=>{ const txt=p.lines.join('\n'); const chunks=txt.length>900 ? txt.split(/\n\s*\n/).reduce((a,b)=>{ if(!a.length || a[a.length-1].length+b.length>700) a.push(b); else a[a.length-1]+='\n\n'+b; return a; },[]) : [txt];
          chunks.forEach((c,j)=>DOCS.push({r, kind:'sec', title:[CH_NAME[r.cat]||'', r.title, p.h!==r.title?p.h:''].filter(Boolean).join(' › '), cat:'', key:'', body:c, past, part:i+'.'+j})); });
      } });
    DOCS.forEach(x=>{ x.nT=norm(x.title); x.nC=norm(x.cat); x.nK=norm(x.key); x.nB=norm(x.body); });
  }
  function score(doc, groups, intent){
    let s=0, hit=0;
    groups.forEach(g=>{ let best=0; g.words.forEach(w0=>{ const w=norm(w0), main=w0===g.main; if(w.length<2 && !main) return; const f=main?1:0.7;
        if(doc.nT.includes(w)) best=Math.max(best, 6*f); else if(doc.nC.includes(w)) best=Math.max(best, 3*f); else if(doc.nK.includes(w)) best=Math.max(best, 2.4*f); else if(doc.nB.includes(w)) best=Math.max(best, 1.3*f); });
      if(best){ const m=norm(g.main), n=[doc.nT,doc.nC,doc.nK,doc.nB].filter(x=>x.includes(m)).length; if(n && best<6) best+=0.8*n; }   // 손님이 쓴 그 말이 그대로 있으면 조금 더 (비슷한 말로만 맞은 것보다 위로)
      if(!best && g.main.length>=3){ const w=norm(g.main); for(let i=0;i<w.length-1;i++){ const bg=w.slice(i,i+2); if(doc.nT.includes(bg)) best=Math.max(best,0.9); else if((doc.nK+doc.nB).includes(bg)) best=Math.max(best,0.35); } }
      if(best){ s+=g.soft ? best*0.5 : best; hit+=g.soft?0.5:1; g.hit=1; } else g.hit=0; });
    if(!hit) return 0;
    const den=groups.reduce((a,g)=>a+(g.soft?(g.hit?0.5:0):1),0)||1, cov=hit/den; s*=cov*cov;
    if(intent.price && doc.price) s*=1.3;
    if(doc.kind==='faq') s*=1.12;
    if(doc.past) s*=0.45;
    if(phase(doc.r)==='soon') s*=0.9;
    return s; }
  function searchHTML(q){
    const groups=terms(q); lastTerms=[...new Set(groups.flatMap(g=>g.words))].filter(w=>w.length>=2 || SYN.some(s=>s.includes(w)));
    const intent={price:/얼마|가격|요금|금액|비용|원\b|관람료/.test(q)};
    const R=DOCS.map(d=>({d, s:score(d, groups, intent)})).filter(x=>x.s>0.6).sort((a,b)=>b.s-a.s);
    const seen=new Set(), L=R.filter(x=>{ const k=x.d.r.id+(x.d.kind==='sec'?':'+x.d.part:''); if(seen.has(k)) return false; seen.add(k); return true; }).slice(0,25);
    if(!L.length) return `<div class="sr-none"><b>「${esc(q)}」에 맞는 내용을 찾지 못했습니다.</b><p class="hint">다른 말로 바꿔 보세요 (예: 「유모차」 → 「휠체어 유모차 반입」). 매뉴얼에 없는 내용이면 <b>답하지 말고</b> "확인 후 연락드리겠습니다" → 상급자 확인 → 콜백.</p></div>`;
    const top=L[0], rest=L.slice(1);
    const label = d => `${d.kind==='prod'?'상품':d.kind==='faq'?'FAQ':d.kind==='proc'?'내부 절차':'매뉴얼'}${d.cat?' · '+esc(d.cat):''}${d.past?' <span class="tag past">지난 것</span>':''}${d.kind==='faq'&&d.r.data.boss?' <span class="tag boss">상급자 확인 필요</span>':''}${/\[확인 필요\]/.test(d.key+d.body+d.title)?' <span class="chk">[확인 필요] 있음</span>':''}`;
    const full = d => d.kind==='prod' ? prodCard(d.r).replace('class="pc','class="pc sr-pc') + (d.r.data.body?`<details style="margin-top:6px"><summary class="hint">자세한 내용</summary><div class="md">${md(d.r.data.body)}</div></details>`:'')
      : d.kind==='faq' ? `<h3>Q. ${esc(d.title)}</h3><div class="md">${md(d.r.data.a)}${md(d.r.data.body)}</div>`
      : d.kind==='proc' ? `<h3>${esc(d.title)}</h3><div class="md">${md(d.r.data.body)}</div>`
      : `<h3>${esc(d.title)}</h3><div class="md">${md(d.body)}</div>`;
    const snip = d => { const t=(d.kind==='faq' ? d.r.data.a : d.kind==='prod' ? [d.key, d.body].join('\n') : d.body)||''; return esc(String(t).replace(/^:::.*$/gm,'').replace(/^\s*\|?\s*:?-{2,}.*$/gm,'').replace(/[#*|>]+/g,' ').replace(/\n{2,}/g,'\n').trim().slice(0,220)); };
    return `<p class="sr-hint">「${esc(q)}」 · ${L.length}개 찾음</p>`
      + `<div class="sr-top"><div class="lbl">가장 맞는 내용 · ${label(top.d)}<span style="flex:1"></span><button type="button" class="ed" style="opacity:1" data-goto="${esc(top.d.r.id)}">매뉴얼에서 보기</button></div>${full(top.d)}</div>`
      + (rest.length?`<div class="sr-list">${rest.map(x=>`<div class="sr" data-goto="${esc(x.d.r.id)}" tabindex="0"><div class="lbl">${label(x.d)}</div><b>${esc(x.d.title)}</b><div class="snip">${snip(x.d)}</div></div>`).join('')}</div>`:'');
  }
  function markIn(root, words){   // 찾은 말을 노란 칠로 (글자 칸만 · 링크 · 버튼 안은 그대로)
    if(!root || !words || !words.length) return;
    const W=[...new Set(words)].filter(w=>w.length>=1).sort((a,b)=>b.length-a.length).map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
    if(!W.length) return; const re=new RegExp('('+W.join('|')+')','gi');
    const walk=n=>{ if(n.nodeType===3){ if(!re.test(n.nodeValue)) return; re.lastIndex=0; const span=document.createElement('span'); span.innerHTML=esc(n.nodeValue).replace(re,'<mark>$1</mark>'); n.replaceWith(...span.childNodes); return; }
      if(n.nodeType===1 && !/^(MARK|BUTTON|INPUT|TEXTAREA|SCRIPT|STYLE|SELECT|A)$/.test(n.tagName)) [...n.childNodes].forEach(walk); };
    walk(root); }
  function goto(id){ const r=rows.find(x=>x.id===id); if(!r) return; $('#q').value='';
    if(r.kind==='prod' || r.kind==='proc'){ view=partOf(r.kind); if(phase(r)==='past') showPast=true; paint(); peek(id); return; }
    view = partOf(r.kind==='faq' ? 'faq' : r.cat) || 'home'; if(phase(r)==='past') showPast=true; if(r.kind==='faq') faqCat='';
    paint(); const el=document.getElementById('r-'+id); if(el){ if(el.tagName==='DETAILS') el.open=true; el.scrollIntoView({block:'center'}); el.style.outline='3px solid var(--yellow-82)'; setTimeout(()=>el.style.outline='',2200); } }

