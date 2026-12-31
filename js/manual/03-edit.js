// ▣ js/manual/03-edit.js — 자세히 보기(오른쪽 옆) · 고치기 창 · 보이는 대로 고치는 편집기
  // ---------- 자세히 보기 (오른쪽 옆) ----------
  let peekId='';
  function peek(id){ const r=rows.find(x=>x.id===id); if(!r){ closePeek(); return; } peekId=id; peekHome=false; const d=r.data||{}, P=$('#peek');
    const kv=(l,v)=>v!=null&&v!==''?`<tr><th>${l}</th><td>${inline(String(v))}</td></tr>`:'';
    let body='';
    if(r.kind==='prod') body=`<table class="kv">${kv('구분',r.cat)}${kv('운영일',d.days)}${kv('이용 시간',d.time)}${kv('평일',won(d.pWeek))}${kv('주말·공휴일',won(d.pEnd))}${kv('정원',d.cap)}${kv('예약 마감',d.deadline)}${kv('응대 주의사항',d.caution)}${d.link?`<tr><th>상세 링크</th><td><a href="${esc(d.link)}" target="_blank" rel="noopener">${esc(d.link)}</a></td></tr>`:''}</table>${d.body?`<div class="md">${md(d.body)}</div>`:''}`;
    else if(r.kind==='proc') body=`<table class="kv">${[['when','언제 쓰나'],['screen','사용 화면'],['owner','담당 · 보고']].map(([k,l])=>`<tr><th>${l}</th><td data-k="${k}">${inline(String(d[k]||''))}</td></tr>`).join('')}</table><div class="md">${md(d.body)}</div>`;   // 빈 칸도 보임 (그 자리에서 적을 수 있게)
    else if(r.kind==='faq') body=`<div class="md">${md(d.a)}${md(d.body)}</div>`;
    else body=`<div class="md">${md(d.body)}</div>`;
    const H=(d.hist||[]).slice().reverse();
    P.innerHTML=`<div class="ph"><h2 class="mn-t" data-ed="${esc(r.id)}">${esc(r.title||CH_NAME[r.cat]||'')}</h2><button type="button" class="win-x in-row" data-close title="닫기 (Esc)" aria-label="닫기">×</button></div><div class="mn-props">${r.kind==='faq'&&d.boss?'<span class="tag boss">상급자 확인 필요</span>':''}</div><div class="mn-edz" data-ed="${esc(r.id)}">${body}</div>${r.kind==='faq'?faqMentHTML(d):''}`
      + `<div class="acts"><button type="button" class="btn sm" data-del="${esc(r.id)}">지우기</button></div>`
      + '';
    P.hidden=false; P.scrollTop=0; markIn(P, $('#q').value.trim() ? lastTerms : []); peekMark();
  }
  // 넓은 화면은 셋째 열에 늘 보임 · 고른 것이 없으면 빈 글 (css/manual.css 「세 열」) · 고른 줄은 본문에서 옅게 칠함
  const wide = () => matchMedia('(min-width:1200px)').matches;
  const peekMark = () => document.querySelectorAll('#main .sel').forEach(el=>el.classList.remove('sel')) || (peekId && document.querySelectorAll(`#main [data-peek="${CSS.escape(peekId)}"],#main [data-fq="${CSS.escape(peekId)}"]`).forEach(el=>(el.closest('.fq')||el).classList.add('sel')));
  // 다른 화면으로 가는 링크는 셋째 열에 (2026-12-29 운영팀 「링크를 누르면 그 페이지로 가지 말고 3열에 · 그게 3열의 역할」) — 보기만 만든 화면(PAGE_VIEW)만 · 그 밖은 예전처럼 그 화면으로
  const pageLink = a => { if(!a || a.closest('#peek .ph') || a.target==='_blank') return null; let u; try{ u=new URL(a.getAttribute('href')||'', location.href); }catch(_){ return null; }
    return u.origin===location.origin && /\.html$/.test(u.pathname) && !/manual\.html$/.test(u.pathname) ? u : null; };
  // 셋째 열 = 그 화면의 자료를 보기만 (2026-12-29 운영팀 「3열에 띄울 때에는 편집은 못 하고 오직 보기만 · 표만 · 제목은 한 가지만」) — 그 화면을 통째로 띄우지 않고 같은 자료로 표를 그림 · 고치려면 ↗ (새 탭으로 그 화면)
  const vCell = v => `<td>${String(v==null?'':v).trim() ? esc(String(v).trim()).replace(/\n/g,'<br>') : '—'}</td>`;
  const vKv = rows => `<table class="kv">${rows.filter(([,v])=>String(v==null?'':v).trim()).map(([l,v])=>`<tr><th>${esc(l)}</th><td>${esc(String(v).trim())}</td></tr>`).join('')}</table>`;
  const vHist = (items, id) => { const it=(items||[]).find(x=>x && x.id===id && !x.deleted); try{ return JSON.parse((it && it.history)||'null')||null; }catch(_){ return null; } };
  // 전화응대 멘트 (2026-12-29 운영팀 「매뉴얼에 이것도 연동 · 고객과 전화 후 멘트를 문자로 · 3열에 모바일에서 보듯이」) — mentdb 의 멘트를 휴대폰 화면처럼 카드로 · 「복사」 = 멘트 화면과 같은 글([사유원] 제목 + 글) · 유효기간 지난 것은 뺌 · 즐겨찾기가 위
  const MV_PFX='[사유원]', mvTtl = m => String((m&&m.title)||'').replace(/^\s*\[?\s*사유원\s*\]\s*/,'').trim();
  let MV_ITEMS=[]; const MV_IMG={};
  function mvImgs(P){ P.querySelectorAll('img[data-mvimg]').forEach(im=>{ const id=im.dataset.mvimg;
    (MV_IMG[id] ||= SY.call({action:'mentImgGet', id}).then(j=>`data:${j.file.mime};base64,${j.file.data}`).catch(e=>{ delete MV_IMG[id]; throw e; }))
      .then(u=>{ im.src=u; }).catch(()=>{ im.alt='불러오지 못함'; }); }); }
  // 멘트 자료는 늘 전화응대 멘트 기록(mentdb)에서 그때그때 읽음 — FAQ 에는 멘트 id 만 (2026-12-30 운영팀 「FAQ 에 심지 말고 전화응대멘트에서 변경이 될 때 여기서 불러올 수 있도록」)
  const mvLive = m => !!m && !(/^\d{4}-\d{2}-\d{2}$/.test(String(m.until||'')) && m.until<=opsToday());   // 유효기간 지난 것은 없는 멘트로 봄 (3열 목록과 같게)
  const mvOrder = L => L.filter(mvLive).map((m, i)=>({m, i})).sort((a, b)=>(!!b.m.fav-!!a.m.fav) || (!!b.m.lock-!!a.m.lock) || a.i-b.i).map(o=>o.m);   // 즐겨찾기 → 신청서 링크 멘트 → 나머지 (멘트 화면과 같음)
  //  2026-12-31 운영팀 「전화응대멘트 업데이트되었는데 옆에 업데이트 안되었지」: 멘트 화면 맨 위의 단체 · 대관 신청서 링크 멘트(js/common/26-apply-ment.js · 글은 추후과업 관리)도 같이
  const mvAll = items => { const L=items===undefined ? LIVE_ITEMS : items, h=vHist(L, 'mentdb'); return [...SY_APPLYMENT.items(L||[]), ...((h && h.items)||[]).filter(m=>m && m.id)]; };
  const mvFind = id => mvAll().find(m=>m.id===id && mvLive(m)) || MV_ITEMS.find(m=>m.id===id) || null;
  // 복사 = 멘트 화면과 같은 글([사유원] 제목 + 글) · {이름} 칸이 있으면 멘트 화면과 같은 창으로 그 칸만 물음 (js/ment.js fillAsk 와 같은 규칙 · 형식 m.holes)
  const MV_HOLE=/\{([^{}\n]{1,30})\}/g, MV_HT={text:1,time:1,date:1,num:1,won:1,tel:1};
  const mvHoles = m => [...new Set([...`${mvTtl(m)}\n${(m&&m.body)||''}`.matchAll(MV_HOLE)].map(x=>x[1].trim()).filter(Boolean))];
  const mvHt = (m, k) => { const t=((m&&m.holes)||{})[k]; return MV_HT[t] ? t : 'text'; };
  const mvFillIn = (s, v) => String(s||'').replace(MV_HOLE, (all, k)=>Object.prototype.hasOwnProperty.call(v, k.trim()) ? v[k.trim()] : all);
  const mvCopied = m => toast((m.imgs||[]).length ? `「${mvTtl(m)}」 글을 복사했습니다. 그림은 전화응대 멘트 화면에서 보내세요.` : `「${mvTtl(m)}」 멘트를 제목과 함께 복사했습니다.`, 3200);
  let mvLinking=false;
  async function mvCopy(id){ let m=mvFind(id); if(!m){ toast('멘트를 찾을 수 없습니다.'); return; }
    if(m.lock){ if(mvLinking) return; mvLinking=true; let link=''; try{ link=await SY_APPLYMENT.copyLink(m.lock); }finally{ mvLinking=false; }   // 신청서 링크 멘트 = 멘트 화면과 같게 누를 때마다 새 링크
      if(!link){ toast(user && user.name ? '링크를 만들지 못했습니다. 잠시 뒤 다시 눌러 주세요.' : '대관 신청서 링크는 로그인한 뒤 복사할 수 있습니다.', 3200); return; }
      m={...m, body:SY_APPLYMENT.fill(m.body, link)}; }
    if(mvHoles(m).length){ mvFillAsk(m); return; }
    await SY.copy(`${MV_PFX} ${mvTtl(m)}\n${m.body||''}`); mvCopied(m); }
  let mvFillM=null;
  const mvFillBox = () => { let b=document.getElementById('mvFill'); if(!b){ b=document.createElement('div'); b.className='mn-modal'; b.id='mvFill'; b.hidden=true; document.body.appendChild(b); } return b; };
  const mvFields = () => [...mvFillBox().querySelectorAll('[data-hole]')];
  const mvFocusEl = x => x.type==='date' ? (x.parentElement.querySelector('.dtxt')||x) : x.dataset.ht==='time' ? (x.querySelector('select')||x) : x;
  function mvField(k, t){ const a=`data-hole="${esc(k)}" data-ht="${t}" autocomplete="off"`, L=esc(k);
    if(t==='date') return `<label>${L}<input type="date" ${a}></label>`;
    if(t==='time') return `<label>${L}${SY.timeSel('', {attrs:`data-hole="${esc(k)}" data-ht="time"`, label:esc(k)})}</label>`;
    if(t==='num' || t==='won') return `<label>${L}<input type="text" inputmode="numeric" ${a}></label>`;
    if(t==='tel') return `<label>${L}<input type="tel" data-tel placeholder="010-0000-0000" ${a}></label>`;
    return `<label>${L}<input type="text" data-ime="ko" ${a}></label>`; }
  function mvFillAsk(m){ mvFillM=m; const B=mvFillBox();
    B.innerHTML=`<div class="mf mn-fill" role="dialog" aria-modal="true"><h2>${esc(mvTtl(m)||'멘트')}</h2><button type="button" class="win-x" data-mvfx title="닫기 (Esc)" aria-label="닫기">×</button>`
      + `<div class="g">${mvHoles(m).map(k=>mvField(k, mvHt(m, k))).join('')}</div><p class="err" id="mvFillErr"></p><div class="btns win-top"><button type="button" class="btn primary" data-mvfok>복사</button></div></div>`;
    SY.enhanceDates(B, {bad:t=>{ $('#mvFillErr').textContent=t; }, ph:'누르면 달력'});
    B.hidden=false; const f=mvFields()[0]; if(f) mvFocusEl(f).focus(); }
  const mvFillClose = () => { const B=mvFillBox(); B.hidden=true; B.innerHTML=''; mvFillM=null; };
  const mvDateOut = v => { const d=new Date(v+'T00:00:00'); return isNaN(d) ? '' : `${d.getMonth()+1}월 ${d.getDate()}일(${SY.DOW[d.getDay()]})`; };
  function mvHoleVal(x){ const t=x.dataset.ht; if(t==='time') return SY.timeRead(x); const s=x.value.trim();
    if(t==='date') return !s ? '' : mvDateOut(s)||null;
    if(t==='num' || t==='won'){ const d=SY.digits(s); return !d ? '' : t==='won' ? SY.won(d) : String(+d); }
    if(t==='tel') return SY.telBlank(s) ? '' : s;
    return s; }
  async function mvFillOk(){ const m=mvFillM; if(!m) return; const v={}, miss=[], bad=[];
    mvFields().forEach(x=>{ const r=mvHoleVal(x), k=x.dataset.hole; if(r==='') miss.push(k); else if(r===null) bad.push(k); else v[k]=r; });
    if(miss.length || bad.length){ $('#mvFillErr').textContent=[miss.length?`채우지 않은 칸: ${miss.join(' · ')}`:'', bad.length?`알아볼 수 없는 값: ${bad.join(' · ')}`:''].filter(Boolean).join(' / ');
      const x=mvFields().find(y=>y.dataset.hole===(miss[0]||bad[0])); if(x) mvFocusEl(x).focus(); return; }
    await SY.copy(`${MV_PFX} ${mvFillIn(mvTtl(m), v)}\n${mvFillIn(m.body, v)}`); mvFillClose(); mvCopied(m); }
  // 3열 전화응대 멘트 = 그리는 길 하나 (2026-12-30 운영팀 「처음에는 검색이 뜨는데 링크를 누르면 멘트찾기가 안 나와 · 모든 전화응대 멘트에서 다 검색창이 뜨게」)
  //  기본(아무것도 안 띄웠을 때 · 닫으면 다시) = mvHome() · 글 속 「전화응대 멘트」 링크(ment.html · ment.html?open=멘트id) = mvHome({open:1, href, hi})
  //  둘 다 같은 머리(제목 · ↗ · 링크로 연 것만 × · 「멘트 찾기」) · 같은 목록(mvHomeList — 거르기 · 빈 글 · 복사 · 새 자료가 오면 다시) · hi = 그 멘트를 맨 위에 옅게 칠함(찾는 중에는 거른 순서 그대로)
  //  좁은 화면: 기본은 판을 띄우지 않음(#peek hidden 그대로) · 링크로 열면 오른쪽 판
  let peekHome=false, mvHi='';
  function mvHome(o){ o=o||{}; const P=$('#peek'), keep=peekHome && !!o.open===!P.hidden ? ((document.getElementById('mvQ')||{}).value||'') : ''; peekHome=true; mvHi=o.hi||'';
    P.innerHTML=`<div class="ph mn-mhead"><h2>전화응대 멘트</h2>${SY.openIcon('target="_blank" rel="noopener"', {href:o.href||'ment.html', label:'새 탭으로 열기'})}${o.open ? '<button type="button" class="win-x in-row" data-close title="닫기 (Esc)" aria-label="닫기">×</button>' : ''}<input type="search" class="mn-mq" id="mvQ" placeholder="멘트 찾기" aria-label="멘트 찾기" autocomplete="off" data-ime="ko"></div><div class="mn-view" id="mvList"></div>`;
    if(keep) $('#mvQ').value=keep;
    if(o.open){ peekId=''; P.hidden=false; P.scrollTop=0; peekMark(); }
    mvHomeList(); }
  function mvHomeList(){ if(!peekHome) return; const box=document.getElementById('mvList'); if(!box) return; liveLoad();
    if(!LIVE_ITEMS){ box.innerHTML='<div class="mn-phone">'+SY.skel('cards', 3, {label:'멘트를 불러오는 중'})+'</div>'; return; }   // 받는 동안 = 멘트 카드 자리 (2026-12-30 · 예전 빙글 표시)
    const q=(document.getElementById('mvQ')||{}).value||'', T=q.toLowerCase().split(/\s+/).filter(Boolean);
    let L=MV_ITEMS=mvOrder(mvAll());
    if(mvHi && !T.length){ const h=L.find(m=>m.id===mvHi); if(h) L=[h, ...L.filter(m=>m!==h)]; }
    L=L.filter(m=>{ const s=(mvTtl(m)+'\n'+(m.body||'')).toLowerCase().replace(/\s+/g,''); return T.every(t=>s.includes(t)); });
    //  카드 = 멘트 화면 휴대폰 모양 그대로(공통 SY_MENTCARD · 2026-12-31 운영팀 「전화응대멘트는 모바일이랑 동일하게」) — 제목 · 복사만 · 글은 찾기로 거름
    box.innerHTML = L.length ? '<div class="mn-phone sy-mcards">'+L.map(m=>SY_MENTCARD.html(m, {copy:`data-mvcopy="${esc(m.id)}"`, cls:mvHi && m.id===mvHi ? 'hi' : ''})).join('')+'</div>' : `<p class="mn-peek-none">${T.length ? '찾는 멘트가 없습니다.' : '멘트가 없습니다.'}</p>`; }
  // FAQ 에 이어 둔 멘트 (data.ments = [멘트 id]) — 카드에는 지금 있는 멘트만 · 고칠 때는 없는 멘트도 보여 뺄 수 있게
  const faqMents = d => (Array.isArray(d && d.ments) ? d.ments : []).filter(x=>typeof x==='string' && x);
  const faqMentHTML = d => { const L=faqMents(d).map(mvFind).filter(Boolean); if(!L.length) return '';
    return `<div class="mn-fment">${L.map(m=>`<div class="mn-fm"><span class="nm">${esc(mvTtl(m)||'멘트')}</span><button type="button" class="btn sm" data-mvcopy="${esc(m.id)}" title="제목과 글을 복사">복사</button></div>`).join('')}</div>`; };
  const mentPickHTML = ids => { ids=[...new Set(ids)]; const all=mvOrder(mvAll()), rest=all.filter(m=>!ids.includes(m.id));
    return `<div class="mn-mlink" data-mlink="${esc(JSON.stringify(ids))}">${ids.map(id=>{ const m=mvFind(id); return `<span class="mn-mchip${m?'':' gone'}">${esc(m ? mvTtl(m)||'멘트' : '없는 멘트')}<button type="button" data-mlx="${esc(id)}" title="연결 빼기" aria-label="연결 빼기">×</button></span>`; }).join('')}`
      + `<select class="sy-sel in-head" data-mladd aria-label="전화응대 멘트 연결"><option value="">＋ 전화응대 멘트</option>${rest.map(m=>`<option value="${esc(m.id)}">${esc(mvTtl(m)||'멘트')}</option>`).join('')}</select></div>`; };
  const mentPickVal = box => { try{ const v=JSON.parse((box && box.dataset.mlink)||'[]'); return Array.isArray(v) ? v : []; }catch(_){ return []; } };
  function mentPickSet(box, ids){ const t=document.createElement('template'); t.innerHTML=mentPickHTML(ids); const n=t.content.firstElementChild; if(box.dataset.f) n.dataset.f=box.dataset.f; box.replaceWith(n); return n; }
  const PAGE_VIEW = {
    'ment.html': { name:'전화응대 멘트', ment:1 },   // 그리기는 mvHome (찾기 칸 · 목록 하나로)
    'promo.html': { name:'기업 프로모션 할인', html(items){ const h=vHist(items, 'promodb'), today=opsToday();
      const L=((h && h.rows)||[]).filter(r=>!r.ended && String(r.name||'').trim() && (t=>!t || t>=today)(opsPeriod(r.period).to)).sort((a, b)=>String(a.name).localeCompare(String(b.name), 'ko'));
      if(!L.length) return '<p class="mn-peek-none">진행 중인 업체가 없습니다.</p>';
      const pct=r => [['관람',r.view],['식사 등',r.food],['몽몽차방',r.cha],['몽몽마방',r.ma],['가가빈빈',r.gaga],['업체',r.corp]].filter(x=>String(x[1]||'').trim()).map(x=>x[0]+' '+String(x[1]).trim()).join(' · ');
      return L.map(r=>`<div class="mn-vcard"><h3>${esc(r.name)}</h3>${vKv([['대상',[r.target, r.ppl].filter(v=>String(v||'').trim()).join(' · ')],['할인',pct(r)],['할인 코드',r.code],['증빙',r.proof],['기간',r.period]])}</div>`).join(''); } },
    'agency.html': { name:'협업 여행사 할인 현황', html(items){ if(typeof AG==='undefined') return ''; const h=vHist(items, 'agencydb')||{rows:AG.SEED||[]};
      const Y=+opsToday().slice(0,4), L=AG.listOf(h, Y).sort((a, b)=>String(a.name).localeCompare(String(b.name), 'ko'));
      if(!L.length) return '<p class="mn-peek-none">명단이 없습니다.</p>';
      return `<p class="hint">${AG.yearFor(h, Y)}년</p><div class="tw"><table class="mn-vtbl"><tr><th>여행사</th><th>할인율</th><th>비고</th></tr>${L.map(r=>`<tr>${vCell(AG.line1(r.name))}${vCell(r.rate)}${vCell(r.note==='-' ? '' : r.note)}</tr>`).join('')}</table></div>`; } },
    'group.html': { name:'단체 · 특별 할인', html(items){ const on=Object.fromEntries(SY_SPD.ON), L=SY_SPD.list(items).filter(s=>s && s.k && !s.off && (s.name||s.short));
      if(!L.length) return '<p class="mn-peek-none">특별 할인이 없습니다.</p>';
      return `<div class="tw"><table class="mn-vtbl"><tr><th>할인</th><th>할인율</th><th>적용</th><th>증빙</th></tr>${L.map(s=>{ const r=Math.min(1, Math.max(0, +s.rate||0)); return `<tr>${vCell(s.name||s.short)}${vCell(r>=1 ? '무료' : Math.round(r*100)+'%')}${vCell(on[s.on||'all']||'')}${vCell(s.proof)}</tr>`; }).join('')}</table></div>`; } },
    'fnb.html': { name:'', after:mvImgs, html(items, u){ const k=u.searchParams.get('shop')||u.searchParams.get('cafe')||'gaga', h=vHist(items, 'cafe'+k);
      if(!h || h.gone) return '<p class="mn-peek-none">영업 정보가 없습니다.</p>';
      const D=['월','화','수','목','금','토','일'], days=Array.isArray(h.days) ? D.filter(w=>h.days.includes(w)) : [], oc=[SY.timeOk(h.open), SY.timeOk(h.close)];
      const ph=(Array.isArray(h.photos) ? h.photos : []).filter(p=>p && p.id && !p.off);
      const text=h.text!=null ? String(h.text) : (Array.isArray(h.cats) ? h.cats.map(c=>[c.name, ...(c.items||[]).map(x=>[x.name, x.price].filter(Boolean).join(' '))].filter(Boolean).join('\n')).join('\n\n') : '');
      return vKv([['운영일', days.length===7 ? '매일' : days.join(' · ')],['영업시간', oc[0]||oc[1] ? (oc[0]||'')+' ~ '+(oc[1]||'') : ''],['메모', h.memo!=null ? h.memo : (h.note||'')]])
        + (ph.length ? `<h3 class="mn-vsub">메뉴</h3><div class="mn-fphs">${ph.map((p, i)=>`<img data-mvimg="${esc(p.id)}" alt="메뉴판 사진 ${i+1}" title="크게 보기">`).join('')}</div>`   // 메뉴판 사진이 있으면 사진만 (2026-12-29 운영팀 「메뉴는 사진으로 · 글씨일 필요 없어 · 글씨라면 글씨를 넣지만」 — 식음업장 메뉴 화면과 같은 규칙 · 사진 = mentImgGet)
          : text.trim() ? `<h3 class="mn-vsub">메뉴</h3><div class="mn-vtext">${esc(text.trim())}</div>` : ''); } },
  };
  const pageView = u => PAGE_VIEW[u.pathname.replace(/^.*\//,'')] || null;
  async function peekPage(u, name){ const V=pageView(u); if(!V) return false; if(V.ment){ mvHome({open:1, href:u.pathname.replace(/^.*\//,'')+u.search+u.hash, hi:u.searchParams.get('open')||''}); return true; } const P=$('#peek'); peekId=''; peekHome=false; const href=u.pathname.replace(/^.*\//,'')+u.search+u.hash, tt=V.name||name;
    const head=`<div class="ph"><h2>${esc(tt)}</h2>${SY.openIcon('target="_blank" rel="noopener"', {href, label:'새 탭으로 열기'})}<button type="button" class="win-x in-row" data-close title="닫기 (Esc)" aria-label="닫기">×</button></div>`;
    P.innerHTML=head+'<p><span class="sy-spin" role="status" aria-label="불러오는 중"></span></p>'; P.hidden=false; P.scrollTop=0; peekMark();
    let items=LIVE_ITEMS; if(!items){ try{ items=(await SY.list()).items||[]; }catch(_){ items=[]; } }
    if(P.querySelector('.ph h2') && P.querySelector('.ph h2').textContent===tt && !peekId){ let body=''; try{ body=V.html(items, u); }catch(_){ body='<p class="mn-peek-none">불러오지 못했습니다.</p>'; } P.innerHTML=head+`<div class="mn-view">${body}</div>`; if(V.after) try{ V.after(P); }catch(_){} }
    return true; }
  const closePeek = () => { const P=$('#peek'); P.hidden=true; peekId=''; mvHome(); peekMark(); };   // 닫으면 3열 기본(전화응대 멘트)으로 · 좁은 화면은 숨긴 채

  // ---------- 고치기 창 ----------
  let form=null;   // {id|null, kind, cat}
  const F = {   // 칸 [키, 이름, 모양, 넓게]
    // 기간 칸(운영 · 판매 기간 · 적용 기간 · 보일 기간)은 없앰 — 2026-12-29 운영팀 「시즌에 대한 내용은 빼기」 · 고쳐 저장해도 예전 start · end 값은 그대로 남음(saveForm)
    prod:[['title','상품명','t',1],['cat','구분','cat'],['days','운영일','ta'],['time','이용 시간','ta'],['pWeek','평일 가격 (원)','n'],['pEnd','주말·공휴일 가격 (원)','n'],['cap','정원','t'],['deadline','예약 마감','t'],['caution','응대 주의사항','ta',1],['link','상세 링크','t',1],['body','자세한 내용 (도착 안내 · 비건 응대 등)','big',1]],
    faq:[['title','질문','t',1],['cat','카테고리','fcat'],['boss','상급자 확인 필요','ck'],['a','답변','big',1],['ments','전화응대 멘트','ments',1]],   // 전화응대 멘트 = 멘트 id 만 저장 (2026-12-30)   // FAQ = 질문 · 답변만 (2026-12-29 운영팀 「사람이 입력한 답만 · 더 간결하게」 · 예전 「덧붙임」은 고칠 때 답변 아래로 합침)
    proc:[['title','절차명','t',1],['when','언제 쓰나','t',1],['screen','사용 화면','t'],['owner','담당 · 보고','t'],['body','순서','big',1]],
    sec:[['cat','장','ch'],['title','작은 제목 (없어도 됨)','t'],['body','내용','big',1]],
  };
  const KIND_NAME={prod:'상품',faq:'FAQ',proc:'내부 절차',sec:'글'};
  const fHost = () => $('#modal');   // 고치기 창은 새로 더하기 · 안내문 정리 때만 (있는 것은 그 자리에서 고침 — 아래 「노션처럼」)
  function openForm(kind, id, cat, preset){
    const r=id ? rows.find(x=>x.id===id) : null; if(id && !r) return;
    const v=r ? {title:r.title, cat:r.cat, start:r.start, end:r.end, ...r.data} : {cat:cat||'', ...(preset||{})};
    if(kind==='faq' && String(v.body||'').trim()){ v.a=[v.a, v.body].filter(x=>String(x||'').trim()).join('\n\n'); delete v.body; }
    form={id:id||null, kind, preset:preset||null};
    const fcats=[...new Set([...FAQ_CATS, ...byKind('faq').map(x=>x.cat).filter(Boolean)])].sort(fcatSort), pcats=[...new Set([...PROD_CATS, ...byKind('prod').map(x=>x.cat).filter(Boolean)])];
    const fld=([k,l,t,w])=>{ const val=v[k]==null?'':v[k];
      if(t==='per') return `<label class="full">${l}<span style="display:flex;gap:8px;align-items:center">${dateBox('start', v.start)} ~ ${dateBox('end', v.end)}</span></label>`;
      if(t==='ments') return `<div class="full mn-mlwrap"><span class="rte-l">${l}</span>${mentPickHTML(faqMents(v)).replace('class="mn-mlink"', 'class="mn-mlink" data-f="ments"')}</div>`;
      if(t==='ck') return `<label class="ck"><input type="checkbox" data-f="${k}"${val?' checked':''}> ${l}</label>`;
      if(t==='ch') return `<label>${l}<select class="sy-sel" data-f="cat">${CH.filter(([ck])=>ck!=='intro' && (ck!=='prod' || ck===(val||cat))).map(([ck,cn])=>`<option value="${ck}"${ck===(val||cat)?' selected':''}>${esc(chLabel(ck))}</option>`).join('')}</select></label>`;
      if(t==='cat'||t==='fcat'){ const opts=[...new Set([...(t==='cat'?pcats:fcats), ...(val?[val]:[])])];   // 고르기 칸 (2026-12-29 운영팀 「카테고리 선택이 안 되네」 — 예전 글자 칸 + 목록은 이미 든 값만 보여 다른 것을 못 골랐음)
        return `<label>${l}<select class="sy-sel" data-f="cat"><option value=""${val?'':' selected'}>(카테고리 없음)</option>${opts.map(o=>`<option value="${esc(o)}"${o===val?' selected':''}>${esc(o)}</option>`).join('')}</select></label>`; }
      if(t==='big' || (t==='ta' && k==='body')) return `<div class="full rte-wrap"><span class="rte-l">${l}</span>${rteHTML(k, val, t==='big')}</div>`;   // 긴 글 = 보이는 대로 고치는 편집기 (저장은 마크다운 · 2026-11-24)
      if(t==='ta') return `<label class="${w?'full':''}">${l}<textarea data-f="${k}" data-ime="ko">${esc(val)}</textarea></label>`;
      return `<label class="${w?'full':''}">${l}<input data-f="${k}" value="${esc(val)}" ${t==='n'?'inputmode="numeric" data-ime="num"':'data-ime="ko"'}></label>`; };
    $('#modal').innerHTML=`<div class="mf" role="dialog" aria-modal="true"><h2>${KIND_NAME[kind]} ${id?'고치기':'더하기'}</h2><button type="button" class="win-x" data-fclose title="닫기 (Esc)" aria-label="닫기">×</button><div class="g">${F[kind].map(fld).join('')}</div>`
      + `<p class="err" id="fErr"></p><div class="btns${id && !preset ? '' : ' win-top'}">${id && !preset ? `<button type="button" class="btn" data-del="${esc(id)}">삭제</button>` : ''}<button type="button" class="btn primary" id="fSave">저장</button></div></div>`;   // 고칠 때는 「삭제」 도 (2026-12-28 QA · 글 · FAQ 는 지울 길이 없었음 · 단추가 둘이라 아래 줄)
    $('#modal').hidden=false; $('#modal').querySelectorAll('.dpick').forEach(makeDateBox);
    const first=$('#modal [data-f="title"]')||$('#modal .rte-ed')||$('#modal textarea'); if(first) first.focus();
    try{ document.execCommand('defaultParagraphSeparator', false, 'p'); }catch(_){}
    form.snap=JSON.stringify(formRow()); markDirty();
  }
  // 저장 안 한 수정 (2026-12-28 QA · 헌법 여섯 노란 점 · 고친 채 닫으면 묻기): 연 때 값과 지금 값을 견줌
  const formDirty = () => !!(form && !$('#modal').hidden && fHost().querySelector('.mf') && form.snap!=null && JSON.stringify(formRow())!==form.snap);
  function markDirty(){ const b=$('#fSave'); if(b) b.classList.toggle('dirty', formDirty()); }
  let closing=false;
  function endForm(){ form=null; $('#modal').hidden=true; }
  async function closeForm(){ if(closing) return false; if($('#modal').hidden) return true;
    if(formDirty()){ closing=true; let ok=false; try{ ok=await SY.yes('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기'); } finally { closing=false; } if(!ok) return false; }
    endForm(); return true; }
  ['input','change'].forEach(ev=>document.addEventListener(ev, e=>{ if(e.target.closest && e.target.closest('.mf')) markDirty(); }, true));
  const dateBox = (k, v) => `<span class="dbox"><input class="dtxt" readonly placeholder="누르면 달력" title="누르면 달력 · 한 번 더 누르면 직접 입력 · 지우려면 직접 입력에서 비우기" inputmode="numeric"><input type="date" class="dpick" data-f="${k}" value="${esc(v||'')}" tabindex="-1" aria-hidden="true"></span>`;
  function makeDateBox(pick){ SY.dateBox(pick, {bad:toast, clearKey:true}); }   // 공통 날짜 칸 (js/common.js SY.dateBox · 위 dateBox 가 그려 둔 .dtxt 를 씀 · Backspace 로 비움)
  function formRow(){
    const M=fHost(), g=k=>{ const el=M.querySelector(`[data-f="${k}"]`); return !el ? undefined : el.dataset.mlink!=null ? mentPickVal(el) : el.classList.contains('rte-ed') ? h2m(el) : el.type==='checkbox' ? el.checked : String(el.value).replace(/\r/g,'').trim(); };
    const kind=form.kind, data={};
    F[kind].forEach(([k,,t])=>{ if(['title','cat','period'].includes(k)) return; let v=g(k); if(t==='n'){ v=String(v||'').replace(/[^\d]/g,''); v=v===''?null:+v; } data[k]=v; });
    return {kind, title:g('title')||'', cat:g('cat')||'', data};   // start · end 는 넣지 않음 — 고칠 때는 예전 값 그대로 · 새것은 빈 값
  }
  async function saveForm(){
    const err=$('#fErr'), n=formRow(); err.textContent='';
    if(n.kind!=='sec' && !n.title){ err.textContent=`${n.kind==='faq'?'질문':'이름'}을 적어 주세요.`; return; }
    if(n.kind==='sec' && !n.data.body){ err.textContent='내용을 적어 주세요.'; return; }
    if(busy) return; busy=true; $('#fSave').disabled=true;
    try{
      if(form.preset && form.preset._prop){   // 안내문을 사람이 정리 → 반영 제안으로
        const p=form.preset._prop; const prop=rows.find(x=>x.id===p);
        const ch={op:'add', kind:n.kind, row:{title:n.title, cat:n.cat, start:'', end:'', data:n.data}};
        if(prop){ await save([{...prop, data:{...prop.data, changes:[...(prop.data.changes||[]), ch]}}], '제안에 더함'); }
        $('#modal').hidden=true; form=null; paint(); toast('반영 제안에 넣었습니다 · 「반영」을 누르면 매뉴얼에 들어갑니다.'); return;
      }
      const old=form.id ? rows.find(x=>x.id===form.id) : null;
      const sameKind = rows.filter(x=>x.kind===n.kind && (n.kind!=='sec' || x.cat===n.cat));
      let r = old ? withHist(old, {...old, ...n, data:{...n.data}}) : {id:newId(n.kind[0]), ord:(Math.max(0, ...sameKind.map(x=>x.ord||0))+1), start:'', end:'', ...n};
      if(await save([r], `${KIND_NAME[n.kind]} ${old?'고침':'더함'}: ${(n.title||CH_NAME[n.cat]||'').slice(0,30)}`)){ endForm(); paint(); if(peekId===r.id) peek(r.id); }
    } finally { busy=false; const b=$('#fSave'); if(b) b.disabled=false; }
  }

  // ---------- 보이는 대로 고치는 편집기 (2026-11-24) ----------
  // 화면에서는 워드처럼 고치고(굵게 · 제목 · 목록 · 색 상자 · 표 · 링크), 저장할 때 마크다운 글로 바꿔 넣음 (md() 와 h2m() 이 서로 맞음)
  const RTE_BTNS = [['h2','큰 제목'],['h3','작은 제목'],['p','본문'],['|'],['b','<b>굵게</b>'],['ul','• 목록'],['ol','1. 번호'],['|'],['box','색 상자 ▾'],['tbl','표'],['|'],['link','링크'],['hr','가로줄'],['chk','[확인 필요]'],['|'],['undo','↶'],['redo','↷']];
  const BOX_COLORS = [['green','초록'],['red','빨강'],['orange','주황'],['gray','회색'],['','상자 없애기']];   // 파랑은 고르는 목록에서 뺌 (2026-12-28 QA · 헌법 서른넷 · 이미 있는 파랑 상자는 그대로 저장 · 회색 계열로 보임)
  const TBL_BTNS = [['row','줄 +'],['col','칸 +'],['delrow','줄 −'],['delcol','칸 −']];   // 표의 줄 · 칸 단추는 도구 줄이 아니라 그 표 곁에 (헌법 서른셋 · 2026-12-28 QA)
  function rteHTML(k, val, big){
    return `<div class="rte"><div class="rte-bar" role="toolbar">${RTE_BTNS.map(([c,l])=>c==='|'?'<span class="rte-sep"></span>':`<button type="button" data-rte="${c}" title="${l.replace(/<[^>]+>/g,'')}">${l}</button>`).join('')}`
      + `<span class="rte-pop" hidden>${BOX_COLORS.map(([c,l])=>`<button type="button" data-rbox="${c}" class="call-${c||'none'}">${l}</button>`).join('')}</span>`
      + `<span class="rte-lpop" hidden><input class="rte-url" placeholder="https://… 링크 주소" inputmode="url"><button type="button" class="btn sm primary" data-rlink="ok">넣기</button></span></div>`
      + `<div class="rte-tbar" hidden role="toolbar" aria-label="표 고치기">${TBL_BTNS.map(([c,l])=>`<button type="button" data-rte="${c}" title="표 ${l}">${l}</button>`).join('')}</div>`
      + `<div class="rte-ed md${big?' big':''}" contenteditable="true" data-f="${k}" data-ime="ko" spellcheck="false">${md(val, 1)||'<p><br></p>'}</div></div>`;
  }
  const rteEd = el => el && el.closest && el.closest('.rte') ? el.closest('.rte').querySelector('.rte-ed') : null;
  const selNode = () => { const s=getSelection(); if(!s.rangeCount) return null; let n=s.anchorNode; return n && n.nodeType===3 ? n.parentElement : n; };
  const blockOf = (n, ed) => { while(n && n!==ed && n.parentElement!==ed) n=n.parentElement; return n && n!==ed ? n : null; };
  function rteCmd(c, ed){
    ed.focus(); const n=selNode(); if(!n || !ed.contains(n)) { const r=document.createRange(); r.selectNodeContents(ed); r.collapse(false); const s=getSelection(); s.removeAllRanges(); s.addRange(r); }
    const cell=(selNode()||ed).closest('td,th'), tr=cell && cell.closest('tr'), tbl=cell && cell.closest('table');
    // 저장(마크다운)이 담을 수 없는 모양은 만들지 않음 (2026-12-30 운영팀 「다시 입력하는 기능 모두를 검수」 — 예전엔 화면에는 보이다가 저장 · 다시 열면 빠짐)
    //  표 칸 안의 목록 · 제목 = 막음 · 목록 줄 → 제목 · 본문 = 목록을 풀고 바꿈 · 제목 줄 → 목록 = 본문으로 바꾼 뒤 목록 · 제목 안 표 · 가로줄 = 제목 뒤에
    if(cell && ed.contains(cell) && ['ul','ol','h2','h3','box'].includes(c)){ toast('표 칸 안에서는 쓸 수 없습니다. 표 밖을 누른 뒤 눌러 주세요.'); return; }
    const li0=(selNode()||ed).closest('li'), hd0=(selNode()||ed).closest('h1,h2,h3,h4,h5,h6');
    if(li0 && ed.contains(li0) && ['h2','h3','p'].includes(c)){ const mk=rteMark(ed); document.execCommand(li0.parentElement && li0.parentElement.tagName==='OL' ? 'insertOrderedList' : 'insertUnorderedList'); document.execCommand('formatBlock', false, c); rteFix(ed); rteBack(ed, mk); return; }
    if(hd0 && ed.contains(hd0) && (c==='ul' || c==='ol')){ const mk=rteMark(ed); document.execCommand('formatBlock', false, 'p'); document.execCommand(c==='ul' ? 'insertUnorderedList' : 'insertOrderedList'); rteFix(ed); rteBack(ed, mk); return; }
    if(hd0 && ed.contains(hd0) && (c==='tbl' || c==='hr')){ const t=document.createElement('template'); t.innerHTML = c==='tbl' ? '<table><tr><th>칸</th><th>칸</th></tr><tr><td><br></td><td><br></td></tr></table><p><br></p>' : '<hr><p><br></p>';
      const nodes=[...t.content.childNodes]; hd0.after(...nodes); const r=document.createRange(); const tgt=c==='tbl' ? nodes[0].querySelector('th') : nodes[1]; r.selectNodeContents(tgt); if(c!=='tbl') r.collapse(true); const S=getSelection(); S.removeAllRanges(); S.addRange(r); return; }
    const mark=['h2','h3','p','ul','ol'].includes(c) ? rteMark(ed) : null;
    rteCmd0(c, ed, cell, tr, tbl); rteFix(ed); if(mark) rteBack(ed, mark);
  }
  // 글쇠 자리를 「편집 칸 처음부터 몇째 글자」로 기억했다 되돌림 — 목록 · 제목으로 바꿔도 글자는 그대로라 같은 자리 (2026-12-30 · 브라우저가 「• 목록」 뒤 글쇠를 줄 맨 앞으로 옮겨 다음 글이 앞에 붙던 것)
  function rteMark(ed){ const S=getSelection(); if(!S.rangeCount) return null; const R=S.getRangeAt(0); if(!ed.contains(R.startContainer)) return null;
    const at = (n, o) => { const r=document.createRange(); r.selectNodeContents(ed); r.setEnd(n, o); return {k:r.toString().length, head:n.nodeType===3 && o===0}; };
    return {s:at(R.startContainer, R.startOffset), e:at(R.endContainer, R.endOffset), c:R.collapsed}; }
  function rteBack(ed, m){ const T=[], tw=document.createTreeWalker(ed, 4); let x; while((x=tw.nextNode())) T.push(x);
    const find = p => { let acc=0; for(let i=0;i<T.length;i++){ const L=T[i].nodeValue.length; if(p.k<acc+L || (p.k===acc+L && !(p.head && T[i+1]))) return [T[i], p.k-acc]; acc+=L; } return T.length ? [T[T.length-1], T[T.length-1].nodeValue.length] : [ed, 0]; };
    try{ const r=document.createRange(), a=find(m.s); r.setStart(a[0], a[1]); if(m.c) r.collapse(true); else { const b=find(m.e); r.setEnd(b[0], b[1]); } const S=getSelection(); S.removeAllRanges(); S.addRange(r); }catch(_){} }
  // 글자 덩어리(문단 · 제목) 안에 목록 · 표 · 상자가 들어간 모양(브라우저가 만듦)을 풀어 나란히 놓음 — 보이는 것 = 저장되는 것
  function rteFix(ed){
    ed.querySelectorAll('p,h1,h2,h3,h4,h5,h6').forEach(el=>{ if(!ed.contains(el) || ![...el.children].some(x=>/^(P|DIV|H[1-6]|UL|OL|TABLE|HR|BLOCKQUOTE)$/.test(x.tagName))) return;
      const S=getSelection(), R=S.rangeCount ? S.getRangeAt(0) : null, out=[]; let run=null;
      const pin = (n, o) => n!==el ? [n, o] : o < el.childNodes.length ? ['before', el.childNodes[o]] : ['after', el.lastChild];   // 풀리는 덩어리 자체에 걸린 글쇠 자리는 그 안의 낱 덩어리 기준으로 (예전엔 목록 앞으로 튐)
      const keep = R ? [pin(R.startContainer, R.startOffset), pin(R.endContainer, R.endOffset)] : null;
      [...el.childNodes].forEach(ch=>{ if(ch.nodeType===1 && /^(P|DIV|H[1-6]|UL|OL|TABLE|HR|BLOCKQUOTE)$/.test(ch.tagName)){ run=null; out.push(ch); }
        else { if(ch.nodeType===3 && !ch.nodeValue.trim() && !run) return; if(!run){ run=document.createElement(/^H/.test(el.tagName) ? el.tagName : 'p'); out.push(run); } run.appendChild(ch); } });
      el.replaceWith(...out);
      if(keep){ try{ const r=document.createRange(), put=(k, start)=>{ const [a, b]=k; if(a==='before') start ? r.setStartBefore(b) : r.setEndBefore(b); else if(a==='after') start ? r.setStartAfter(b) : r.setEndAfter(b); else start ? r.setStart(a, b) : r.setEnd(a, b); };
        put(keep[0], 1); put(keep[1], 0); S.removeAllRanges(); S.addRange(r); }catch(_){} } });
  }
  function rteCmd0(c, ed, cell, tr, tbl){
    // 목록 · 표 칸 안에서 표 · 가로줄을 넣으면 그 목록(표) 바로 뒤에 (목록 줄 안에 들어가면 저장할 때 글자로 뭉개짐 · 2026-12-30)
    if((c==='tbl' || c==='hr') && (selNode()||ed).closest('li,td,th') && ed.contains((selNode()||ed).closest('li,td,th'))){ const top=rteTop(selNode(), ed); if(top){
      const t=document.createElement('template'); t.innerHTML = c==='tbl' ? '<table><tr><th>칸</th><th>칸</th></tr><tr><td><br></td><td><br></td></tr></table><p><br></p>' : '<hr><p><br></p>';
      const nodes=[...t.content.childNodes]; top.after(...nodes); const r=document.createRange(); const tgt=c==='tbl' ? nodes[0].querySelector('th') : nodes[1]; r.selectNodeContents(tgt); if(c!=='tbl') r.collapse(true); const S=getSelection(); S.removeAllRanges(); S.addRange(r); return; } }
    if(c==='h2'||c==='h3'||c==='p') document.execCommand('formatBlock', false, c);
    else if(c==='b') document.execCommand('bold');
    else if(c==='ul') document.execCommand('insertUnorderedList');
    else if(c==='ol') document.execCommand('insertOrderedList');
    else if(c==='hr') document.execCommand('insertHorizontalRule');
    else if(c==='undo'||c==='redo') document.execCommand(c);
    else if(c==='chk') document.execCommand('insertText', false, '[확인 필요] ');
    else if(c==='link'){ const s=getSelection(); ed._rng = s.rangeCount ? s.getRangeAt(0).cloneRange() : null; const lp=ed.closest('.rte').querySelector('.rte-lpop'); lp.hidden=false; const i=lp.querySelector('input'); i.value=''; i.focus(); }
    else if(c==='tbl') document.execCommand('insertHTML', false, '<table><tr><th>칸</th><th>칸</th></tr><tr><td><br></td><td><br></td></tr></table><p><br></p>');
    else if(c==='row'){ if(!tr) return toast('표 안을 누른 뒤 눌러 주세요.'); const nr=tr.cloneNode(true); nr.querySelectorAll('th,td').forEach(x=>{ const d=document.createElement('td'); d.innerHTML='<br>'; x.replaceWith(d); }); tr.after(nr); }
    else if(c==='col'){ if(!tbl) return toast('표 안을 누른 뒤 눌러 주세요.'); const i=[...tr.children].indexOf(cell); tbl.querySelectorAll('tr').forEach(r=>{ const ref=r.children[i], d=document.createElement(ref && ref.tagName==='TH'?'th':'td'); d.innerHTML='<br>'; ref ? ref.after(d) : r.appendChild(d); }); }
    else if(c==='delrow'){ if(!tr) return toast('표 안을 누른 뒤 눌러 주세요.'); if(tbl.querySelectorAll('tr').length<=1) tbl.remove(); else tr.remove(); }
    else if(c==='delcol'){ if(!tbl) return toast('표 안을 누른 뒤 눌러 주세요.'); const i=[...tr.children].indexOf(cell); tbl.querySelectorAll('tr').forEach(r=>{ if(r.children[i]) r.children[i].remove(); }); if(!tbl.querySelector('td,th')) tbl.remove(); }
  }
  function rteBox(color, ed){   // 고른 줄(문단 · 목록 · 표)을 색 상자로 감싸기 · 이미 상자 안이면 색 바꾸기 / 없애기
    ed.focus(); const n=selNode(); if(!n || !ed.contains(n)) return;
    const box=n.closest('.call');
    if(box && ed.contains(box)){ if(color) box.className='call '+color; else box.replaceWith(...box.childNodes); return; }
    if(!color) return; const b=blockOf(n, ed); if(!b) return; const w=document.createElement('div'); w.className='call '+color; b.before(w); w.appendChild(b);
  }
  document.addEventListener('mousedown', e=>{ if(e.target.closest && e.target.closest('.rte-bar button, .rte-tbar button') && !e.target.closest('.rte-lpop')) e.preventDefault(); });   // 누를 때 고르던 글자를 잃지 않게
  // 표 곁 단추: 글쇠가 표 안에 있으면 그 표 오른쪽 위에 뜸 (편집 칸 밖으로 나가지 않게 맞춤)
  function tblBarPlace(){ document.querySelectorAll('.rte-tbar').forEach(bar=>{ const rte=bar.closest('.rte'), ed=rte.querySelector('.rte-ed'), n=selNode(), tbl=n && ed.contains(n) && document.activeElement===ed ? n.closest('table') : null;
      if(!tbl || !ed.contains(tbl)){ bar.hidden=true; return; }
      bar.hidden=false; const R=rte.getBoundingClientRect(), E=ed.getBoundingClientRect(), T=tbl.getBoundingClientRect(), bh=bar.offsetHeight, bw=bar.offsetWidth;
      const top=Math.min(Math.max(T.top-bh-2, E.top+2), E.bottom-bh-2), left=Math.min(Math.max(T.right-bw, E.left+2), E.right-bw-4);
      bar.style.top=(top-R.top)+'px'; bar.style.left=(left-R.left)+'px'; }); }
  document.addEventListener('selectionchange', tblBarPlace);
  document.addEventListener('scroll', e=>{ if(e.target.classList && e.target.classList.contains('rte-ed')) tblBarPlace(); }, true);
  document.addEventListener('focusout', ()=>setTimeout(tblBarPlace, 0));
  document.addEventListener('click', e=>{ const b=e.target.closest && e.target.closest('.rte-tbar button'); if(!b) return; e.stopPropagation(); const ed=rteEd(b); rteCmd(b.dataset.rte, ed); tblBarPlace(); markDirty(); }, true);
  document.addEventListener('click', e=>{ const b=e.target.closest && e.target.closest('.rte-bar button'); if(!b) { if(!(e.target.closest && e.target.closest('.rte-lpop'))) document.querySelectorAll('.rte-pop,.rte-lpop').forEach(p=>p.hidden=true); return; }
    const ed=rteEd(b), pop=b.closest('.rte-bar').querySelector('.rte-pop'), lp=b.closest('.rte-bar').querySelector('.rte-lpop');
    if(b.dataset.rlink){ const u=lp.querySelector('input').value.trim(); if(!/^https?:\/\/\S+$/.test(u)){ toast('https:// 로 시작하는 주소를 적어 주세요.'); return; }
      lp.hidden=true; ed.focus(); if(ed._rng){ const s=getSelection(); s.removeAllRanges(); s.addRange(ed._rng); }
      const s=getSelection(); if(!s.rangeCount || s.isCollapsed) document.execCommand('insertHTML', false, `<a href="${esc(u)}">${esc(u)}</a>&nbsp;`); else document.execCommand('createLink', false, u); return; }
    lp.hidden = b.dataset.rte==='link' ? lp.hidden : true;
    if(b.dataset.rte==='box'){ pop.hidden=!pop.hidden; return; }
    if(b.dataset.rbox!=null){ pop.hidden=true; rteBox(b.dataset.rbox, ed); markDirty(); return; }
    pop.hidden=true; rteCmd(b.dataset.rte, ed); markDirty(); }, true);
  document.addEventListener('keydown', e=>{ if(e.key==='Enter' && e.target.classList && e.target.classList.contains('rte-url')){ e.preventDefault(); e.target.nextElementSibling.click(); } });
  document.addEventListener('paste', e=>{ const ed=e.target.closest && e.target.closest('.rte-ed'); if(!ed) return; e.preventDefault();   // 붙여 넣기는 글자만 (다른 곳 모양이 섞이지 않게) · 줄은 그대로 · 앞뒤 빈칸은 뺌 (헌법 열넷 SY.trimEdge)
    const t=SY.pasteText(e.clipboardData||window.clipboardData); if(t) document.execCommand('insertText', false, t); });
  document.addEventListener('keydown', e=>{ const ed=e.target.closest && e.target.closest('.rte-ed'); if(!ed) return;
    if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='b'){ e.preventDefault(); document.execCommand('bold'); } });
  // 글쇠로 고칠 때 막히던 것 (2026-12-30 운영팀 「지우는게 잘 안되는 듯 · 목록에서 tab 을 눌러서 안으로 들어가지도 않네 · 여러가지 입력 및 삭제 수정을 해 보고 오류를 다 고쳐」)
  //  ① 표 · 색 상자 · 가로줄 · 다른 화면 자료 덩어리 바로 뒤(앞)에서 Backspace(Delete) = 그 덩어리를 통째로 고름 → 한 번 더 누르면 지워짐 (브라우저는 표 앞에서 멈춰 아무것도 안 지움)
  //  ② 목록에서 Tab = 한 칸 안으로 · Shift+Tab = 밖으로 (md() 의 들여쓰기 = 줄 앞 빈칸 2개 = 16px · h2m 이 margin-left 로 읽음) · 표 안 Tab = 다음 칸 · 그 밖에서도 Tab 이 편집 칸을 빠져나가지 않음
  const RTE_ATOM = el => !!el && el.nodeType===1 && (/^(TABLE|HR)$/.test(el.tagName) || el.classList.contains('call') || el.classList.contains('mn-tok'));
  const rteTop = (n, ed) => { while(n && n.parentNode!==ed) n=n.parentNode; return n; };   // 편집 칸 바로 아래 덩어리
  const rteSib = (n, dir) => { let x=n && (dir<0 ? n.previousSibling : n.nextSibling); while(x && x.nodeType===3 && !x.nodeValue.trim()) x=dir<0 ? x.previousSibling : x.nextSibling; return x; };
  const rteEdgeText = (blk, R, dir) => { const r=document.createRange(); r.selectNodeContents(blk); if(dir<0) r.setEnd(R.startContainer, R.startOffset); else r.setStart(R.endContainer, R.endOffset); const f=r.cloneContents(); return !f.textContent.replace(/[\s\u200b]/g,'') && !f.querySelector('img,table,hr'); };
  let rtePicked=null;   // Backspace · Delete 로 통째로 고른 덩어리 (한 번 더 누르면 그것만 지움 · 다음 줄이 상자 안으로 빨려 들지 않게)
  const rtePick = (S, at) => { rteUnpick(); const r=document.createRange(); r.selectNode(at); S.removeAllRanges(); S.addRange(r); rtePicked=at; at.classList.add('mn-picked'); };
  const rteUnpick = () => { if(rtePicked) rtePicked.classList.remove('mn-picked'); rtePicked=null; };
  document.addEventListener('selectionchange', ()=>{ if(!rtePicked) return; const S=getSelection(); if(!S.rangeCount || !S.getRangeAt(0).intersectsNode(rtePicked) || S.isCollapsed) rteUnpick(); });
  const rteChanged = ed => { if(LE && LE.root.contains(ed)) liveTick(); else markDirty(); };
  document.addEventListener('keydown', e=>{ const ed=e.target.closest && e.target.closest('.rte-ed'); if(!ed || e.isComposing) return; const S=getSelection(); if(!S.rangeCount) return; const R=S.getRangeAt(0); if(!ed.contains(R.startContainer)) return;
    if((e.key==='Backspace' || e.key==='Delete') && rtePicked && ed.contains(rtePicked) && !R.collapsed){ e.preventDefault(); const at=rtePicked; rteUnpick();
      const nx=rteSib(at, 1), pv=rteSib(at, -1), r=document.createRange();
      if(nx && !RTE_ATOM(nx)){ r.selectNodeContents(nx); r.collapse(true); } else if(pv && !RTE_ATOM(pv)){ r.selectNodeContents(pv); r.collapse(false); } else { const p=document.createElement('p'); p.innerHTML='<br>'; at.after(p); r.setStart(p,0); r.collapse(true); }
      at.remove(); S.removeAllRanges(); S.addRange(r); rteChanged(ed); return; }
    if(e.key!=='Shift') rteUnpick();
    if((e.key==='Backspace' || e.key==='Delete') && R.collapsed && !e.ctrlKey && !e.altKey && !e.metaKey){ const dir=e.key==='Backspace' ? -1 : 1;
      let n=R.startContainer.nodeType===3 ? R.startContainer : (R.startContainer.childNodes[R.startOffset - (dir<0 ? 1 : 0)] || R.startContainer);
      if(R.startContainer===ed){ const at=rteSib({previousSibling:ed.childNodes[R.startOffset-1]||null, nextSibling:ed.childNodes[R.startOffset]||null}, dir); if(RTE_ATOM(at)){ e.preventDefault(); rtePick(S, at); } return; }
      const cell=(n.nodeType===3 ? n.parentNode : n).closest && (n.nodeType===3 ? n.parentNode : n).closest('td,th'); if(cell && ed.contains(cell)) return;   // 표 칸 안은 그대로
      let blk=rteTop(n, ed); if(!blk) return;
      // 색 상자 안 맨 앞(끝)이면 그 상자 앞(뒤)를 봄
      const inBox=(n.nodeType===3 ? n.parentNode : n).closest && (n.nodeType===3 ? n.parentNode : n).closest('.call'); let edge=blk;
      if(inBox && ed.contains(inBox) && inBox===blk){ const ib=[...inBox.childNodes].filter(x=>x.nodeType!==3 || x.nodeValue.trim()), first=dir<0 ? ib[0] : ib[ib.length-1]; let inner=n; while(inner && inner.parentNode!==inBox) inner=inner.parentNode;
        if(inner!==first || !rteEdgeText(inner, R, dir)) return; if(dir<0 && !inBox.textContent.replace(/[\s\u200b]/g,'')){ e.preventDefault(); const p=document.createElement('p'); p.innerHTML='<br>'; inBox.replaceWith(p); const r=document.createRange(); r.setStart(p,0); r.collapse(true); S.removeAllRanges(); S.addRange(r); rteChanged(ed); return; } edge=inBox; }
      else if(!rteEdgeText(blk, R, dir)) return;
      const at=rteSib(edge, dir); if(!RTE_ATOM(at)) return;
      e.preventDefault();
      if(!edge.textContent.replace(/[\s\u200b]/g,'') && !edge.querySelector('img,table,hr') && !RTE_ATOM(edge)){ edge.remove(); rtePick(S, at); rteChanged(ed); return; }   // 빈 줄이면 그 줄은 지우고 덩어리를 고름
      rtePick(S, at); return; }
    if(e.key==='Tab' && !e.ctrlKey && !e.altKey && !e.metaKey){ e.preventDefault(); const base=R.startContainer.nodeType===3 ? R.startContainer.parentNode : R.startContainer;
      const cell=base.closest && base.closest('td,th');
      if(cell && ed.contains(cell)){ const all=[...cell.closest('table').querySelectorAll('td,th')], i=all.indexOf(cell), nx=all[i+(e.shiftKey?-1:1)]; if(nx){ const r=document.createRange(); r.selectNodeContents(nx); S.removeAllRanges(); S.addRange(r); } return; }
      const lis=[...ed.querySelectorAll('li')].filter(li=>R.intersectsNode(li) && !li.querySelector('li')); const own=base.closest && base.closest('li'); if(own && ed.contains(own) && !lis.includes(own)) lis.push(own);
      if(!lis.length) return;
      lis.forEach(li=>{ const ml=parseInt(li.style.marginLeft)||0, v=Math.max(0, Math.min(64, ml+(e.shiftKey?-16:16))); li.style.marginLeft = v ? v+'px' : ''; if(!li.getAttribute('style')) li.removeAttribute('style'); });
      rteChanged(ed); } });
  // 화면 글(HTML) → 마크다운 (md() 가 다시 같은 모양으로 그림)
  function h2m(root, nested){   // nested: 색 상자 안 (상자 안 상자는 풀어서 한 겹으로)
    const clean = s => s.replace(/ /g,' ');
    const inl = n => [...n.childNodes].map(c=>{ if(c.nodeType===3) return clean(c.nodeValue).replace(/[ \t\r\n]+/g,' ');
      if(c.nodeType!==1) return ''; const t=c.tagName;
      if(t==='BR') return '\n';
      if(t==='B'||t==='STRONG'||(t==='SPAN' && /bold|[6-9]00/.test(c.style.fontWeight||''))){ const s=inl(c); return s.split('\n').map(x=>{ const m=x.match(/^(\s*)([\s\S]*?)(\s*)$/); return m[2] ? `${m[1]}**${m[2]}**${m[3]}` : x; }).join('\n'); }   // 여러 줄을 한꺼번에 굵게 해도 줄마다 ** (2026-12-30 · 예전엔 ** 가 글자로 보임)
      if(t==='A'){ const h=c.getAttribute('href')||'', s=inl(c).trim(); return !h ? s : s===h || !s ? h : `[${s}](${h})`; }
      if(t==='CODE') return '`'+c.textContent+'`';
      if(t==='LI') return inl(c)+'\n';   // 혹시 글 줄 안에 목록이 끼어도 줄은 나뉘게
      if(/^(UL|OL|TABLE|P|DIV|H[1-6]|HR)$/.test(t)) return ' '+inl(c)+' ';
      return inl(c); }).join('');
    const out=[];
    const para = s => { s=s.replace(/[ \t]+\n/g,'\n').replace(/\n[ \t]+/g,'\n').replace(/^\n+|\n+$/g,'').trim(); if(s) out.push(s); };
    const list = (el, depth, lines) => { let i=0; [...el.children].forEach(li=>{ if(li.tagName!=='LI') return; i++;
        const ml=parseInt(li.style.marginLeft)||0, d=depth+Math.round(ml/16), sub=[...li.children].filter(x=>/^(UL|OL)$/.test(x.tagName));
        const own=li.cloneNode(true); own.querySelectorAll('ul,ol').forEach(x=>x.remove());
        const tx=inl(own).replace(/\s*\n\s*/g,' ').trim(); if(!tx && !sub.length){ i--; return; }   // 빈 줄(Enter 만 누른 목록 줄)은 저장하지 않음 — 예전엔 「3.」 이 글자로 남음 (2026-12-30)
        lines.push(`${'  '.repeat(d)}${el.tagName==='OL'?i+'.':'-'} ${tx}`);
        sub.forEach(s=>list(s, d+1, lines)); }); return lines; };
    const walk = (node, into) => { let buf='';
      const flush = () => { if(buf.trim()) into(buf); buf=''; };
      [...node.childNodes].forEach(c=>{
        if(c.nodeType===3 || (c.nodeType===1 && !/^(P|DIV|H[1-6]|UL|OL|TABLE|HR|BLOCKQUOTE)$/.test(c.tagName))){ buf += c.nodeType===3 ? clean(c.nodeValue) : (c.tagName==='BR' ? '\n' : inl({childNodes:[c]})); return; }
        flush(); const t=c.tagName;
        if(t==='DIV' && c.dataset && c.dataset.tok){ out.push('{{'+c.dataset.tok+'}}'); return; }   // 다른 화면 자료 덩어리 → 글 그대로
        if(/^(P|H[1-6])$/.test(t) && [...c.children].some(x=>/^(P|DIV|H[1-6]|UL|OL|TABLE|HR|BLOCKQUOTE)$/.test(x.tagName))){ walk(c, para); return; }   // 문단 안에 목록 · 표가 든 것(색 상자 안에서 「1. 번호」 를 누르면 브라우저가 <p><ol> 로 만듦)도 줄마다 (2026-12-30 · 예전엔 한 문단으로 뭉개져 번호가 사라짐)
        if(/^H[1-6]$/.test(t)){ const lv=Math.max(1, Math.min(3, (+t[1])-1)); const s=inl(c).replace(/\s+/g,' ').trim(); if(s) out.push('#'.repeat(lv)+' '+s); }
        else if(t==='HR') out.push('---');
        else if(t==='UL'||t==='OL') out.push(list(c, 0, []).join('\n'));
        else if(t==='TABLE'){ const R=[...c.querySelectorAll('tr')].map(tr=>[...tr.children].map(td=>inl(td).replace(/\|/g,'/').trim().replace(/\s*\n\s*/g,'<br>')));   // 빈 칸은 빈 글자로 (<br> 남기지 않음)
          if(R.length && R.some(r=>r.some(v=>v.trim()))){ const head=c.querySelector('tr') && c.querySelector('tr').querySelector('th'), w=Math.max(...R.map(r=>r.length));
            const line=r=>'| '+[...r, ...Array(w-r.length).fill('')].join(' | ')+' |';
            out.push([line(R[0]), ...(head?['| '+Array(w).fill('---').join(' | ')+' |']:[]), ...R.slice(1).map(line)].join('\n')); } }
        else if((t==='DIV' && c.classList.contains('call') || t==='BLOCKQUOTE') && nested) walk(c, para);
        else if(t==='DIV' && c.classList.contains('call') || t==='BLOCKQUOTE'){ const color=(['green','red','orange','blue','gray'].find(x=>c.classList.contains(x)))||'gray', inner=h2m(c, true); if(inner.trim()) out.push(`::: ${color}\n${inner}\n:::`); }
        else if(t==='DIV' && [...c.children].some(x=>/^(P|DIV|H[1-6]|UL|OL|TABLE|HR)$/.test(x.tagName))) walk(c, para);
        else para(inl(c)); });
      flush(); };
    walk(root, para);
    return out.join('\n\n').replace(/\n{3,}/g,'\n\n').trim();
  }

  // ---------- 노션처럼 그 자리에서 고치기 (2026-12-29 운영팀 「노션처럼 보기도 편하지만 고치기도 편한 느낌으로」) ----------
  // 글 · FAQ · 절차를 누르면 보이던 모양 그대로 글쇠가 들어가 바로 고침 · 그 덩어리 위에만 작은 글 모양 줄 · 고치면 잠깐 뒤 저절로 저장(맨 처음 저장 때만 고친 이력 한 줄)
  //  · 다른 곳을 누르거나 Esc 면 끝 · 제목 · 질문 · 카테고리 · 상급자 확인 · 절차 칸도 그 자리에서 · 새로 더하기는 예전 창
  let LE=null;
  const canEdit = () => !matchMedia('(max-width:820px)').matches && mayEdit();   // 휴대폰 · 좁은 화면은 읽기만 (2026-12-29 운영팀 「모바일에서는 읽는 것만 · 편집은 컴퓨터로」)   // {id, kind, zone, root, body, title, q, cat, boss, kv, last, histDone, t}
  const LIVE_BTNS = RTE_BTNS.filter(([c])=>!['chk','undo','redo'].includes(c)).filter((b,i,a)=>!(b[0]==='|' && (i===a.length-1 || a[i+1][0]==='|')));
  const liveBar = () => `<div class="rte-bar mn-fbar" role="toolbar" aria-label="글 모양">${LIVE_BTNS.map(([c,l])=>c==='|'?'<span class="rte-sep"></span>':`<button type="button" data-rte="${c}" title="${l.replace(/<[^>]+>/g,'')}">${l}</button>`).join('')}`
    + `<span class="rte-pop" hidden>${BOX_COLORS.map(([c,l])=>`<button type="button" data-rbox="${c}" class="call-${c||'none'}">${l}</button>`).join('')}</span>`
    + `<span class="rte-lpop" hidden><input class="rte-url" placeholder="https://… 링크 주소" inputmode="url"><button type="button" class="btn sm primary" data-rlink="ok">넣기</button></span></div>`
    + `<div class="rte-tbar" hidden role="toolbar" aria-label="표 고치기">${TBL_BTNS.map(([c,l])=>`<button type="button" data-rte="${c}" title="표 ${l}">${l}</button>`).join('')}</div>`;
  const faqProps = (r, d) => { const fc=[...new Set([...FAQ_CATS, ...byKind('faq').map(x=>x.cat).filter(Boolean), ...(r.cat?[r.cat]:[])])].sort(fcatSort);
    return `<select class="sy-sel in-head mn-lcat" aria-label="카테고리"><option value=""${r.cat?'':' selected'}>(카테고리 없음)</option>${fc.map(c=>`<option${c===r.cat?' selected':''}>${esc(c)}</option>`).join('')}</select><label class="mn-lboss"><input type="checkbox"${d.boss?' checked':''}> 상급자 확인 필요</label>${mentPickHTML(faqMents(d))}`; };   // 전화응대 멘트 연결도 그 자리에서 (2026-12-30)
  function liveStart(host, x, y){
    const r=rows.find(q=>q.id===host.dataset.ed); if(!r || LE) return;
    const d=r.data||{}, zone=host.closest('#peek') ? '#peek' : '#main';
    const E={id:r.id, kind:r.kind, zone, histDone:false};
    const pre=zone==='#peek' ? $('#peek').querySelector('.mn-edz .md') : host.querySelector('.md'), top0=pre ? pre.getBoundingClientRect().top : 0;   // 고칠 칸(카테고리 · 질문 줄)이 위에 생겨 글이 밀린 만큼 누른 자리를 맞춤 (2026-12-30 3열 FAQ 에서 글쇠가 글 끝으로 가던 것)
    const bodyVal = r.kind==='faq' ? [d.a, d.body].filter(v=>String(v||'').trim()).join('\n\n') : (d.body||'');   // 예전 FAQ 의 덧붙임은 답에 합침
    if(zone==='#peek'){ E.root=$('#peek'); E.body=E.root.querySelector('.mn-edz .md'); E.title=E.root.querySelector('.ph .mn-t');
      if(r.kind==='faq'){ const p=E.root.querySelector('.mn-props'); p.innerHTML=faqProps(r, d); }
      if(r.kind==='proc') E.kv=[...E.root.querySelectorAll('.kv td[data-k]')]; }
    else if(r.kind==='sec'){ E.root=host; E.body=host.querySelector('.md'); E.title=host.querySelector('h3 .mn-t'); }
    else { E.root=host; E.body=host.querySelector('.md'); host.insertAdjacentHTML('afterbegin', `<div class="mn-props"><div class="mn-q" contenteditable="plaintext-only" data-ime="ko">${esc(r.title)}</div>${faqProps(r, d)}</div>`); E.q=host.querySelector('.mn-q'); }   // 좁은 화면 FAQ: 질문 · 카테고리를 답 위에
    if(!E.body) return;
    const cs=E.root.querySelector('.mn-lcat'), cb=E.root.querySelector('.mn-lboss input'); E.cat=cs; E.boss=cb;
    E.root.classList.add('rte','mn-ledit');
    E.body.innerHTML = md(bodyVal) || '<p><br></p>';   // 읽을 때와 똑같이 (2026-12-29 운영팀 「편집을 해도 밖에 보이는 것들이 그대로 · 링크로 작동하는 곳은 편집 불가」) — 다른 화면 자료 덩어리는 고칠 수 없게
    E.body.classList.add('rte-ed'); E.body.contentEditable='true'; E.body.spellcheck=false; E.body.dataset.ime='ko';
    E.body.querySelectorAll('.mn-tok').forEach(t=>{ t.contentEditable='false'; });
    if(E.body.lastElementChild && E.body.lastElementChild.classList.contains('mn-tok')) E.body.insertAdjacentHTML('beforeend','<p><br></p>');   // 맨 끝이 자료 덩어리면 그 뒤에 적을 자리
    [E.title, ...(E.kv||[])].forEach(el=>{ if(el){ el.contentEditable='plaintext-only'; el.dataset.ime='ko'; } });
    E.last=JSON.stringify(liveCollect(E)); LE=E;
    try{ document.execCommand('defaultParagraphSeparator', false, 'p'); }catch(_){}
    // 누른 자리에 글쇠 (없으면 글 끝)
    if(pre && y!=null && y>=top0) y+=E.body.getBoundingClientRect().top-top0;
    let ok=false; const R=document.caretRangeFromPoint && document.caretRangeFromPoint(x, y);
    if(R){ const n=R.startContainer.nodeType===3 ? R.startContainer.parentElement : R.startContainer; const ed=n && n.closest && n.closest('[contenteditable="true"],[contenteditable="plaintext-only"]');
      if(ed && E.root.contains(ed)){ ed.focus(); const S=getSelection(); S.removeAllRanges(); S.addRange(R); ok=true; } }
    if(!ok){ E.body.focus(); const R2=document.createRange(); R2.selectNodeContents(E.body); R2.collapse(false); const S=getSelection(); S.removeAllRanges(); S.addRange(R2); }
    E.root.insertAdjacentHTML(E.root.closest('#peek') ? 'beforeend' : 'afterbegin', liveBar());
    { const fb=E.root.querySelector(':scope > .mn-fbar'); if(fb && !E.root.closest('#peek') && getComputedStyle(fb).position==='sticky') fb.style.marginTop=-(fb.offsetHeight+2)+'px'; }   // 2열: 글 모양 줄은 덩어리 바로 위 · 덩어리 윗부분을 스크롤해 올려도 본문 칸 맨 위에 붙어 늘 보임 (2026-12-30 「수정이 잘 안되네」 — 예전 absolute 는 긴 글에서 줄이 화면 밖으로 사라져 단추를 못 누름) · 자리를 차지하지 않게 제 높이만큼 위로   // 3열은 아래에 (위에 넣으면 글이 밀려 위에 여백이 생김 · 2026-12-29)   // 글쇠를 놓은 뒤에 (줄이 먼저 들어가면 글이 밀려 엉뚱한 줄에 글쇠가 감)
  }
  function liveCollect(E){
    const tx = el => el ? el.textContent.replace(/\s+/g,' ').trim() : undefined;
    const ml=E.root.querySelector('.mn-props .mn-mlink'), o={body:h2m(E.body), title:tx(E.q||E.title), cat:E.cat ? E.cat.value : undefined, boss:E.boss ? E.boss.checked : undefined, ments:ml ? mentPickVal(ml) : undefined};
    if(E.kv) E.kv.forEach(td=>{ o[td.dataset.k]=td.textContent.replace(/\s+/g,' ').trim(); });
    return o;
  }
  function liveRow(E){   // 고친 것이 없으면 null · 맨 처음 저장만 고친 이력 한 줄
    const n=liveCollect(E), key=JSON.stringify(n); if(key===E.last) return null; E.last=key;
    const cur=rows.find(x=>x.id===E.id); if(!cur) return null;
    const {hist, catAI, ...od}=cur.data||{}; const nd={...od};
    if(E.kind==='faq'){ nd.a=n.body; delete nd.body; if(n.boss!==undefined) nd.boss=n.boss; if(n.ments!==undefined) nd.ments=n.ments; } else nd.body=n.body;
    if(E.kv) E.kv.forEach(td=>{ nd[td.dataset.k]=n[td.dataset.k]; });
    const next={...cur, title:(n.title===undefined ? cur.title : (n.title || (cur.kind==='sec' ? '' : cur.title))), cat:(n.cat===undefined ? cur.cat : n.cat), data:nd};
    if(!E.histDone){ E.histDone=true; return withHist(cur, next); }
    return {...next, data:{...nd, hist}};
  }
  function liveFlush(E){ const row=liveRow(E); if(!row) return;
    if(E.fresh && !E.saved && !String(row.data.body||'').trim()) return;   // 새로 만든 빈 글을 비운 채 나가면 저장하지 않음
    E.saved=true; const i=rows.findIndex(x=>x.id===row.id); if(i>=0) rows[i]={...row, updated:new Date().toISOString(), by:user.name||''};
    save([row], `${KIND_NAME[row.kind]||''} 고침: ${(row.title||CH_NAME[row.cat]||'').slice(0,30)}`); }
  function liveTick(){ if(!LE) return; const E=LE; clearTimeout(E.t); E.t=setTimeout(()=>{ if(LE===E) liveFlush(E); }, 1200); }
  function liveEnd(){ if(!LE) return false; const E=LE; LE=null; clearTimeout(E.t); liveFlush(E);
    if(E.fresh && !E.saved){ const i=rows.findIndex(x=>x.id===E.id); if(i>=0) rows.splice(i,1); } E.root.classList.remove('rte','mn-ledit'); getSelection().removeAllRanges(); paint(); if(peekId) peek(peekId); return true; }
  document.addEventListener('input', e=>{ if(LE && LE.root.contains(e.target) && !e.target.closest('.rte-lpop')) liveTick(); });
  document.addEventListener('change', e=>{ if(LE && LE.root.contains(e.target)) liveTick(); });
  document.addEventListener('click', e=>{ if(LE && e.target.closest && e.target.closest('.mn-fbar button,.rte-tbar button') && LE.root.contains(e.target)) liveTick(); });   // 글 모양 단추도 저장 대상
  document.addEventListener('keydown', e=>{ if(!LE) return; const t=e.target;
    if(e.key==='Enter' && t.getAttribute && t.getAttribute('contenteditable')==='plaintext-only'){ e.preventDefault(); if(!t.closest('.kv')){ LE.body.focus(); } } });   // 제목 · 질문 · 절차 칸은 한 줄
  window.addEventListener('beforeunload', ()=>{ if(LE) liveFlush(LE); });
