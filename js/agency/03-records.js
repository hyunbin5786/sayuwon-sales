// ▣ js/agency/03-records.js — 집계 기록 · 그림(기간별 기둥 · 구분 비중 · 여행사 비중 · 달별) · 기간 단위(분기 · 반기)
  // ---------- 집계 기록 ----------
  const pct = (a, b) => b ? (a/b*100).toFixed(1)+'%' : '-';
  const per = (a, b, unit) => b ? (unit==='원' ? won(a/b) : (a/b).toFixed(1))+unit : '-';
  const man = v => v>=1e8 ? (v/1e8).toFixed(1)+'억' : v>=1e4 ? won(v/1e4)+'만' : won(v);   // 그림의 금액 글자 (135만)
  const md = d => opsDateLabel(d);
  const ymLb = ym => `${String(ym).slice(0,4)}.${String(ym).slice(5,7)}.`;   // 달 이름 'YYYY-MM' → 2026.01. (2026-12-01 운영팀 · 보이는 글자만)
  const selIn = el => { const s=getSelection(); return !!(s && !s.isCollapsed && String(s).trim() && el.contains(s.anchorNode)); };   // 그 줄의 글자를 긁는 중일 때만 누르기를 막음 (다른 곳에 긁어 둔 글자가 있어도 눌러지게)
  // 예전 기록(2026-11-30 앞)에는 여행사의 구분이 없다 → 지금 표에서 같은 이름을 찾아 읽음
  const catFor = x => x.cat || catOf((AG.listOf(T.data(), Y).find(r=>line1(r.name)===x.name)||{}).cat);

  // ----- 그림 (2026-11-30): 기간별 기둥만 (구분 비중 띠 · 여행사 비중 막대 · 달별 기둥은 운영팀 요청으로 뺌). 색 = 재는 값(인원 파랑 · 매출 주황) — css/stable.css .ag-m* · .ag-k*
  const LG_CAT = `<p class="ag-lg">${CATS.map((c,i)=>`<span><i class="ag-k${i}"></i>${c}</span>`).join('')}</p>`;
  // 기둥: L = [{lb, v, c:[구분마다 값]|없음, dim}] · k = 0 인원 / 1 매출
  function colsHtml(title, L, k, fmt){ const mx=Math.max(...L.map(x=>x.v), 1), unit=k?'원':'명', txt=v=>fmt ? fmt(v) : k ? man(v) : won(v);   // fmt = 기둥 위 글자를 따로 (비중 %) · x.tip = 올렸을 때 글
    const MO=/^(\d{4}\.)(\d{2}\.)$/, two=L.some(x=>MO.test(x.lb) || x.sub), lbH=(l,i)=>{ if(L[i].sub) return `${esc(l)}<br><i class="y first">${esc(L[i].sub)}</i>`; const m=String(l).match(MO); if(!m) return esc(l); const p=i ? String(L[i-1].lb).slice(0,5) : ''; return `<i class="y${p===m[1]?'':' first'}">${m[1]}</i><br>${m[2]}`; };   // 달 이름(2026.01.)은 기둥 아래에 두 줄로 (열한 달이 한 줄에 안 들어감 · 휴대폰은 해가 바뀌는 곳에만 해 — css/stable.css .ag-cols.two)
    return `<div class="ag-ch"><h4>${title}</h4><div class="ag-cols${two?' two':''}">${L.map((x,xi)=>{ const h=x.v ? Math.max(3, Math.round(x.v/mx*92)) : 0, rest=x.c ? Math.max(0, x.v-x.c.reduce((a,b)=>a+b,0)) : 0;
      const segs = x.c ? x.c.map((v,i)=>v>0 ? `<i class="ag-k${i}" style="flex:${v}"></i>` : '').join('') + (rest>0 ? `<i class="ag-kx" style="flex:${rest}"></i>` : '') : `<i class="ag-m${k}" style="flex:1"></i>`;
      return `<div class="ag-colw${x.dim?' dim':''}" title="${x.tip ? esc(x.tip) : ''}${x.tip ? '' : esc(x.lb)+' · '+won(x.v)+unit}${x.c && !x.tip ? ' ('+x.c.map((v,i)=>`${CATS[i]} ${won(v)}${unit}`).join(' · ')+')' : ''}"><em>${txt(x.v)}</em><div class="ag-stack" style="height:${h}px">${segs}</div><span>${lbH(x.lb, xi)}</span></div>`; }).join('')}</div>${L.some(x=>x.c) ? LG_CAT : ''}</div>`; }

  // 집계 한 번 (엑셀 기록 · 당일 누적 · 미리 보기가 같이 씀): 가장 자세한 표(여행사별) + 전체 방문 가운데 · 달별 표 (구분별 표 · 카드 안의 그림은 2026-11-30 운영팀 요청으로 뺌)
  // 여행사별 달별 비중 (2026-11-30): 자세한 표의 여행사 줄을 누르면 그 줄 아래에 기둥 그림 둘 — 그 달 협업 여행사 합 가운데 이 여행사의 인원 비중 · 매출 비중
  //  자료 = items[].m {달:{n, amt}} ÷ months[] (달별 합). 예전 기록(m 없음)의 줄은 눌러지지 않는다. 그림은 누를 때 끼워 넣음 (MCH 에 미리 만들어 둠)
  const MCH=new Map(); let mSeq=0;
  function mchAttr(x, r){ const M=r.months||[]; if(MCH.size>3000) MCH.clear();
    if(!x.m || !M.length){ const id=String(++mSeq); MCH.set(id, '<p class="ag-none">이 집계에는 달별 값이 없습니다.</p>'); return ` class="ag-go" data-mch="${id}"`; }   // 예전 기록 · 방문일을 못 읽은 엑셀 — 눌러도 반응이 없지 않게
    // 기둥 아래 달 글자는 「2월」 (2026-12-10 운영팀 「어차피 2026년인지 아니까」) · 두 해에 걸치면 첫 달과 해가 바뀌는 달 아래에만 「25년」 · 말풍선은 2026.02. 그대로
    const yrs=new Set(M.map(m=>String(m.ym).slice(0,4))).size>1;
    const L=k=>M.map((m,i)=>{ const e=x.m[m.ym]||{n:0, amt:0}, a=k?e.amt:e.n, b=k?m.amt:m.n, lb=ymLb(m.ym), y=String(m.ym).slice(0,4); return {lb:`${+String(m.ym).slice(5,7)}월`, sub:yrs && (!i || String(M[i-1].ym).slice(0,4)!==y) ? `${y.slice(2)}년` : '', v:b ? a/b*100 : 0, tip:`${lb} · ${won(a)}${k?'원':'명'} / 협업 여행사 ${won(b)}${k?'원':'명'}`}; }), f=v=>v.toFixed(1)+'%';
    if(MCH.size>3000) MCH.clear(); const id=String(++mSeq);
    MCH.set(id, `<div class="ag-viz">${colsHtml(`${esc(x.name)} · 달별 인원 비중`, L(0), 0, f)}${colsHtml(`${esc(x.name)} · 달별 매출 비중`, L(1), 1, f)}</div>`);
    return ` class="ag-go" data-mch="${id}"`; }
  document.addEventListener('click', e=>{ const tr=e.target.closest('tr[data-mch]'); if(!tr || selIn(tr)) return;
    const nx=tr.nextElementSibling; if(nx && nx.classList.contains('ag-mrow')){ nx.remove(); tr.classList.remove('open'); return; }
    const h=MCH.get(tr.dataset.mch); if(!h) return; tr.insertAdjacentHTML('afterend', `<tr class="ag-mrow"><td colspan="8">${h}</td></tr>`); tr.classList.add('open'); });
  // 정렬 (2026-12-01 운영팀 「전체의 경우 순위를 매기지 말고 각 구분별로 정렬이 될 수 있도록 이름 옆에 화살표 버튼 · 기본은 인원비중 · 전체 행 우측에 정렬기준」):
  //  srt = 1 이면(「전체」 카드) 순위 열을 빼고 열 제목을 누르면 그 열로 — 공통 열 제목 정렬 SY_SORT (2026-12-27 QA · 예전 화면 전용 ↕ 단추 ag-sort 를 바꿈)
  //  SORT = null(기본 = 인원 많은 순) 또는 {k, d:1 오름 / -1 내림} · 한 번 = 오름 · 또 = 내림 · 또 = 기본 · 실적 없는 여행사는 늘 아래
  const SCOLS = [['cat','구분'],['name','여행사'],['rows','건수'],['n','인원 (비중)'],['amt','매출 (비중)'],['pn1','건당 인원'],['pa1','1인당 매출']];
  const SVAL = {cat:x=>CATS.indexOf(x.cat)<0 ? 9 : CATS.indexOf(x.cat), name:x=>x.name, rows:x=>x.rows, n:x=>x.n, amt:x=>x.amt, pn1:x=>x.rows ? x.n/x.rows : 0, pa1:x=>x.n ? x.amt/x.n : 0};
  const STYPE = {cat:'num', rows:'num', n:'num', amt:'num', pn1:'num', pa1:'num'};
  let SORT=null;
  const sortLabel = () => { if(!SORT) return '인원 (비중) 높은 순'; const c=SCOLS.find(c=>c[0]===SORT.k); return `${c[1]} ${SORT.k==='cat' || SORT.k==='name' ? (SORT.d<0 ? '역순' : '순') : (SORT.d<0 ? '높은 순' : '낮은 순')}`; };
  // 월별 보기에서는 「전체 방문 가운데」 · 「달별」 표를 그리지 않음 (2026-12-01 운영팀 「월별 구분을 선택한 경우 전체 방문 가운데랑 달별 표를 삭제 · 다른 구분들에서는 표시」) — paintRecords 가 그리는 동안만 켬 (엑셀 미리 보기는 늘 보임)
  let HIDE_SUBS=false;
  function statHtml(r, extra, srt){
    let items=r.items.map(x=>({...x, cat:catFor(x)})); const act=items.filter(x=>x.rows), t=r.tot;
    if(srt){ const c=SORT ? SY_SORT.cmp(SORT, (x,k)=>SVAL[k](x), STYPE) : null; items=items.slice().sort((a,b)=>(b.rows>0)-(a.rows>0) || (c ? c(a,b) : 0) || b.n-a.n || b.amt-a.amt); }
    const th = ([k,l], cls) => srt ? `<th${cls?` class="${cls}"`:''}><button type="button" class="sy-sortbtn" data-sy-sort="${k}">${l}</button></th>` : `<th${cls?` class="${cls}"`:''}>${l}</th>`;
    const h=`<div class="tw"><table class="ag-st"><thead><tr>${srt ? '' : '<th>순위</th>'}${SCOLS.map((c,i)=>th(c, i>1 ? 'num' : '')).join('')}</tr></thead><tbody>`
      + (act.length ? '' : '<tr><td colspan="8" class="ag-none">찾은 여행사가 없습니다.</td></tr>')
      + items.map((x,i)=>`<tr${x.rows ? mchAttr(x, r) : ' class="dim"'}>${srt ? '' : `<td>${x.rows?i+1:''}</td>`}<td>${catTag(x.cat)}</td><td><b>${esc(x.name)}</b></td><td class="num">${won(x.rows)}</td><td class="num">${won(x.n)}명 (${x.pn.toFixed(1)}%)</td><td class="num">${won(x.amt)}원 (${x.pa.toFixed(1)}%)</td><td class="num">${per(x.n, x.rows, '명')}</td><td class="num">${per(x.amt, x.n, '원')}</td></tr>`).join('')
      + `</tbody>${act.length?`<tfoot><tr>${srt ? '' : '<td></td>'}<td></td><td>합계</td><td class="num">${won(t.rows)}</td><td class="num">${won(t.n)}명${t.n?' (100.0%)':''}</td><td class="num">${won(t.amt)}원${t.amt?' (100.0%)':''}</td><td class="num">${per(t.n, t.rows, '명')}</td><td class="num">${per(t.amt, t.n, '원')}</td></tr></tfoot>`:''}</table></div>`;
    const subs=[];
    if(!HIDE_SUBS && r.all && r.all.rows) subs.push(`<div class="ag-sub"><h4>전체 방문 가운데</h4><table class="ag-st"><thead><tr><th></th><th class="num">건수</th><th class="num">인원</th><th class="num">매출</th></tr></thead><tbody>`
      + `<tr><td>전체</td><td class="num">${won(r.all.rows)}</td><td class="num">${won(r.all.n)}명</td><td class="num">${won(r.all.amt)}원</td></tr><tr><td>협업 여행사</td><td class="num">${won(t.rows)}</td><td class="num">${won(t.n)}명</td><td class="num">${won(t.amt)}원</td></tr>`
      + `</tbody><tfoot><tr><td>비중</td><td class="num">${pct(t.rows, r.all.rows)}</td><td class="num">${pct(t.n, r.all.n)}</td><td class="num">${pct(t.amt, r.all.amt)}</td></tr></tfoot></table></div>`);
    if(!HIDE_SUBS && r.months && r.months.length) subs.push(`<div class="ag-sub"><h4>달별</h4><table class="ag-st"><thead><tr><th>달</th><th class="num">건수</th><th class="num">인원</th><th class="num">매출</th></tr></thead><tbody>`
      + r.months.map(m=>`<tr><td>${esc(ymLb(m.ym))}</td><td class="num">${won(m.rows)}</td><td class="num">${won(m.n)}명</td><td class="num">${won(m.amt)}원</td></tr>`).join('') + `</tbody></table></div>`);
    return h + (extra||'') + (subs.length ? `<div class="ag-subs">${subs.join('')}</div>` : '');
  }
  // 엑셀 집계 ↔ 그 기간의 당일 누적 (빠진 것이 없는지)
  const dif = (a, b, unit) => a===b ? '같음' : `${a>b?'+':'−'}${won(Math.abs(a-b))}${unit}`;
  function cmpHtml(r, S){ const names=[...new Set([...r.items.filter(x=>x.rows).map(x=>x.name), ...S.items.filter(x=>x.rows).map(x=>x.name)])], Z={n:0, amt:0};
    const row=(nm, a, b, cls)=>`<tr${cls||''}><td>${nm}</td><td class="num">${won(a.n)}명</td><td class="num">${won(b.n)}명</td><td class="num${a.n!==b.n?' ag-diff':''}">${dif(b.n, a.n, '명')}</td><td class="num">${won(a.amt)}원</td><td class="num">${won(b.amt)}원</td><td class="num${a.amt!==b.amt?' ag-diff':''}">${dif(b.amt, a.amt, '원')}</td></tr>`;
    return `<div class="ag-cmp"><h4>당일 누적과 견줌 <small>쌓인 날 ${S.dates.length}일</small></h4><div class="tw"><table class="ag-st"><thead><tr><th>여행사</th><th class="num">누적 인원</th><th class="num">엑셀 인원</th><th class="num">차이</th><th class="num">누적 매출</th><th class="num">엑셀 매출</th><th class="num">차이</th></tr></thead><tbody>`
      + names.map(nm=>row(`<b>${esc(nm)}</b>`, S.items.find(x=>x.name===nm)||Z, r.items.find(x=>x.name===nm)||Z)).join('') + `</tbody><tfoot>${row('합계', S.tot, r.tot)}</tfoot></table></div></div>`; }
  // ----- 기간 단위는 보이는 방식일 뿐 (2026-11-30): 엑셀 기록을 달마다 풀어 지금 집계 주기(분기 · 반기)로 다시 묶는다 -----
  //  달로 풀 수 있는 기록 = 여행사마다 달별 {rows, n, amt} 의 합이 그 여행사 합과 같고 달별 전체 방문(allm)이 있는 것 (2026-11-30 이 고침 뒤에 넣은 엑셀)
  //  같은 달이 여러 기록에 있으면 나중에 넣은 기록(at)의 그 달만 씀 · 그 앞의 기록(달로 못 풂)은 그 기록의 달이 모두 지금 주기의 한 기간 안에 들면 그 기간에 통째로,
  //  아니면(반기 기록을 분기로 볼 때 · 방문일이 기간 밖) 저장된 이름 그대로 따로 단추 — 전체 · 기간별 합에는 넣지 않음 · 나중 기록이 그 달을 모두 덮으면 보이지 않음 (지우지는 않음)
  const ymsOf = (from, to) => { const out=[], e=String(to).slice(0,7); let [y,m]=String(from).slice(0,7).split('-').map(Number); for(let k=0;k<240;k++){ const s=`${y}-${String(m).padStart(2,'0')}`; if(s>e) break; out.push(s); if(++m>12){ m=1; y++; } } return out; };
  const splitOK = r => Array.isArray(r.allm) && (r.items||[]).every(x=>{ const M=Object.values(x.m||{}), s=k=>M.reduce((a,e)=>a+(+e[k]||0),0); return M.every(e=>e && e.rows!=null) && s('rows')===(x.rows||0) && s('n')===(x.n||0) && s('amt')===(x.amt||0); });
  const recYms = r => r.months && r.months.length ? r.months.map(m=>m.ym) : ymsOf(r.from, r.to);
  const recBad = r => { const a=r.from.slice(0,7), b=r.to.slice(0,7); return (r.months||[]).some(m=>m.ym<a || m.ym>b) || !!(r.d0 && (r.d0<r.from || r.d1>r.to)); };   // 기간 하나에 다른 기간의 줄까지 들어간 예전 기록
  function sliceOf(r, ym){ const a=(r.allm||[]).find(m=>m.ym===ym);
    return {items:(r.items||[]).map(x=>{ const e=(x.m||{})[ym]; return {name:x.name, cat:x.cat, rows:e?e.rows:0, n:e?e.n:0, amt:e?e.amt:0, ...(e ? {m:{[ym]:{n:e.n, amt:e.amt}}} : {})}; }),
      all:a ? {rows:a.rows, n:a.n, amt:a.amt} : {rows:0, n:0, amt:0}, months:(r.months||[]).filter(m=>m.ym===ym)}; }
  // 보기 단위 (2026-12-01 운영팀 「월별이라는 구분도 추가 · 기본 보기는 월별 — 자료가 가장 자세하니까」): 1 월별 · 3 분기 · 6 반기 — 보는 사람마다 이 브라우저에 기억
  //  저장된 집계 주기(data.cycle · 공통 업무 「집계기록 넣기」 와 엑셀을 넣을 때의 기간)와는 따로 — 그것은 공통 업무 관리에서 정함
  const UK='sy_agency_unit'; let unit=1; try{ const v=+localStorage.getItem(UK); if([1,3,6].includes(v)) unit=v; }catch(_){}
  const perOf = (ymd, c) => { if(+c!==1) return opsAggPeriod(ymd, c); const y=+ymd.slice(0,4), m=+ymd.slice(5,7); return {label:ymLb(ymd), from:`${ymd.slice(0,7)}-01`, to:opsYmd(new Date(y, m, 0))}; };
  function poolOf(data, cyc){ const recs=(data.records||[]).slice().sort((a,b)=>String(b.at).localeCompare(String(a.at))), claim=new Set(), VP=new Map(), own=[];
    const vp = ym => { const p=perOf(ym+'-01', cyc); if(!VP.has(p.label)) VP.set(p.label, {p, srcs:[], recs:new Map(), yms:[]}); return VP.get(p.label); };
    recs.forEach(r=>{
      if(splitOK(r)){ [...new Set([...(r.allm||[]).map(m=>m.ym), ...(r.items||[]).flatMap(x=>Object.keys(x.m||{}))])].sort().forEach(ym=>{ if(claim.has(ym)) return; claim.add(ym); const g=vp(ym); g.srcs.push({...sliceOf(r, ym), ym, d0:r.d0, d1:r.d1}); g.recs.set(r.id, r); g.yms.push(ym); }); return; }
      if(recBad(r)){ own.push(r); return; }   // 방문일이 기간 밖인 예전 기록은 늘 따로 (⚠ · 그 카드에서 지울 수 있게)
      const yms=recYms(r), free=yms.filter(y=>!claim.has(y)); if(!free.length) return;
      const lb=new Set([...yms, ...(r.d0 ? [r.d0.slice(0,7), r.d1.slice(0,7)] : [])].map(y=>perOf(y+'-01', cyc).label));
      if(free.length===yms.length && lb.size===1){ yms.forEach(y=>claim.add(y)); const g=vp(yms[0]); g.srcs.push(r); g.recs.set(r.id, r); g.yms.push(...yms); }
      else own.push(r); });
    return {VP, own}; }

  function paintRecords(data, top){   // top = 보기(해 · 단위 · 기간)를 바꿔 맨 위로 — 그 밖(저장 · 다른 분의 저장 · 정렬)은 스크롤 자리 그대로 (헌법 서른하나)
    paintYear(data); if(!TW.hidden) trashPaint();   // 삭제된 목록 창이 열려 있으면 그것도 새로
    const cyc=unit, today=opsToday(); $('#unit').value=String(cyc); HIDE_SUBS = cyc===1;
    const due=opsAggDue(data, today), RG=[];   // RG = 보이는 집계에 든 방문일 [처음, 끝] (2026-12-01 · 제목 옆 「방문일 … ~ …」)
    const rg = (a, b, from, to) => { a=a && a>from ? a : from; b=b && b<to ? b : to; if(a && b && a<=b) RG.push([a, b]); };
    const {VP, own}=poolOf(data, cyc);
    // 다 끝난 기간만 집계에 보임 (2026-12-01 · 운영팀 「완료가 되면 집계」): 기간의 끝날이 오늘보다 앞 · 진행 중인 기간(그 달 · 오늘 포함)은 자료는 그대로 두고 화면에만 안 보임
    const done = to => String(to||'') < today;
    //  월별은 지난달까지 · 분기 · 반기는 끝난 분기 · 반기까지 (2026-12-01 · 「전체」의 표도 그래프와 같은 기간만 — 같은 날 넣었던 「분기여도 달별 표는 지난달까지」는 월별 보기가 생겨 뺌)
    const inY = from => String(from||'').slice(0,4)===String(Y);   // 고른 해의 기간만 (2026-12-01)
    [...VP.keys()].forEach(k=>{ const p=VP.get(k).p; if(!done(p.to) || !inY(p.from)) VP.delete(k); });
    for(let i=own.length-1;i>=0;i--) if(!done(own[i].to) || !inY(own[i].from)) own.splice(i, 1);
    // 당일 누적이 있는 기간 가운데 아직 엑셀 집계가 없는 기간 = 「당일 누적」 카드
    const PM=new Map(); Object.keys(data.daily||{}).forEach(d=>{ const p=perOf(d, cyc); if(done(p.to) && inY(p.from)) PM.set(p.label, p); });
    const lives=[...PM.values()].filter(p=>!VP.has(p.label)).map(p=>({...p, S:AG.sumDaily(data, p.from, p.to)}));
    const liveCard=p=>{ const S=p.S, ds=S.dates, gap=[]; for(let d=new Date(ds[0]+'T00:00'), end=today<p.to?today:p.to; opsYmd(d)<=end; d.setDate(d.getDate()+1)){ const y=opsYmd(d); if(!ds.includes(y)) gap.push(y); }
      return `<div class="ag-rec"><h3>${esc(p.label)} <span class="tag ag-live">당일 누적</span><small>쌓인 날 ${ds.length}일 · ${esc(md(ds[0]))} ~ ${esc(md(ds[ds.length-1]))}${S.pre?` · 전날 받은 날 ${S.pre}일`:''}</small></h3>`
        + (gap.length ? `<details class="ag-miss"><summary>기록 없는 날 ${gap.length}일</summary><p>${gap.map(d=>esc(md(d))).join(' · ')}</p></details>` : '') + statHtml(S) + `</div>`; };
    // 엑셀 기록을 지금 주기로 묶은 것 (기간마다 하나)
    const views=[...VP.values()].map(g=>{ const R=mergeAll(g.srcs), ys=g.yms.slice().sort(), rs=[...g.recs.values()], whole=rs.every(r=>recYms(r).every(y=>ys.includes(y)));
      const from=ys[0]+'-01', to=opsYmd(new Date(+ys[ys.length-1].slice(0,4), +ys[ys.length-1].slice(5), 0)), S=AG.sumDaily(data, from, to);
      const r0=rs.map(r=>r.d0).filter(Boolean).sort(), r1=rs.map(r=>r.d1).filter(Boolean).sort(); rg(r0[0], r1[r1.length-1], from, to);
      const d0s=whole ? rs.filter(r=>r.d0).map(r=>r.d0).sort() : [], d1s=whole ? rs.filter(r=>r.d1).map(r=>r.d1).sort() : [], miss=whole ? rs.reduce((a,r)=>a+(r.miss||0),0) : 0;
      const srcTxt=rs.map(r=>`${esc(r.file||'')} · ${esc(r.by||'')} ${esc(new Date(r.at).toLocaleDateString('ko-KR'))}`).join(' / ');
      const dels=rs.map(r=>`<button type="button" class="btn sm" data-recdel="${esc(r.id)}">${rs.length===1 && r.label===g.p.label ? '이 집계 삭제' : `「${esc(r.label)}」 삭제`}</button>`).join('');
      const html=`<div class="ag-rec"><h3>${esc(g.p.label)} <small>${d0s.length ? `방문일 ${esc(d0s[0])} ~ ${esc(d1s[d1s.length-1])}` : `${esc(md(g.p.from))} ~ ${esc(md(g.p.to))}`} · ${srcTxt}${miss?` · 여행사를 못 찾은 줄 ${won(miss)}`:''}</small><span class="sp"></span>${dels}</h3>${statHtml(R, S.dates.length ? cmpHtml(R, S) : '')}</div>`;
      return {label:g.p.label, to:g.p.to, R, html}; });
    // 기간별 · 전체 = 지금 주기의 기간들 (엑셀 + 쌓는 중인 기간) · 따로 단추인 예전 기록은 넣지 않음
    lives.forEach(p=>rg(p.S.dates[0], p.S.dates[p.S.dates.length-1], p.from, p.to)); own.forEach(r=>rg(r.d0, r.d1, r.from, r.to));
    const rA=RG.map(x=>x[0]).sort()[0], rB=RG.map(x=>x[1]).sort().pop();
    $('#aggDue').innerHTML = (rA ? `방문일 ${esc(rA)} ~ ${esc(rB)}` : '') + (rA && due ? ' · ' : '') + (due ? `<b class="ag-due">「${esc(due.label)}」 넣을 때</b>` : '');
    const PC=[...views.map(v=>({label:v.label, to:v.to, tot:v.R.tot, live:false, src:v.R, html:v.html})), ...lives.map(p=>({label:p.label, to:p.to, tot:p.S.tot, live:true, src:p.S, html:liveCard(p)}))].sort((a,b)=>b.to.localeCompare(a.to));
    const diff = (a, b) => b ? `${a>=b?'+':'−'}${Math.abs((a-b)/b*100).toFixed(1)}%` : '-', asc=PC.slice().reverse();
    // 그림 아래 글자: 달(2026.01.)은 「1월」 (2026-12-27 QA · 달별 비중 그림과 같게 — 2026-12-10 운영팀 「어차피 2026년인지 아니까」 · 고른 해의 기간만 보이므로 해는 적지 않음) · 분기 · 반기는 이름 그대로 · 말풍선은 이름 그대로
    const shortLb = l => { const m=String(l).match(/^\d{4}\.(\d{2})\.$/); return m ? `${+m[1]}월` : l; };
    const trend = PC.length ?`<div class="ag-rec"><h3>기간별</h3><div class="ag-viz${asc.length>6 ? ' one' : ''}">${colsHtml('기간별 인원', asc.map(p=>({lb:shortLb(p.label), v:p.tot.n, dim:p.live, tip:`${p.label} · ${won(p.tot.n)}명`})), 0)}${colsHtml('기간별 매출', asc.map(p=>({lb:shortLb(p.label), v:p.tot.amt, dim:p.live, tip:`${p.label} · ${won(p.tot.amt)}원`})), 1)}</div>`
      + `<div class="tw"><table class="ag-st"><thead><tr><th>기간</th><th class="num">건수</th><th class="num">인원 (앞 기간보다)</th><th class="num">매출 (앞 기간보다)</th></tr></thead><tbody>`
      + PC.map((r,i)=>{ const p=PC[i+1]; return `<tr><td><b>${esc(r.label)}</b></td><td class="num">${won(r.tot.rows)}</td><td class="num">${won(r.tot.n)}명${p?` (${diff(r.tot.n, p.tot.n)})`:''}</td><td class="num">${won(r.tot.amt)}원${p?` (${diff(r.tot.amt, p.tot.amt)})`:''}</td></tr>`; }).join('') + `</tbody></table></div></div>` : '';
    // 따로 단추인 예전 기록: 저장된 그대로
    own.sort((a,b)=>String(b.to).localeCompare(String(a.to)) || String(b.at).localeCompare(String(a.at)));
    const ownCard=r=>{ const S=AG.sumDaily(data, r.from, r.to);
      return `<div class="ag-rec"><h3>${esc(r.label)} ${recBad(r) ? '<span class="tag warn">방문일이 이 기간 밖</span>' : ''}<small>${r.d0 ? `방문일 ${esc(r.d0)} ~ ${esc(r.d1)}` : `${esc(md(r.from))} ~ ${esc(md(r.to))}`} · ${esc(r.file||'')} · ${esc(r.by||'')} ${esc(new Date(r.at).toLocaleDateString('ko-KR'))}${r.miss?` · 여행사를 못 찾은 줄 ${won(r.miss)}`:''}</small><span class="sp"></span><button type="button" class="btn sm" data-recdel="${esc(r.id)}">이 집계 삭제</button></h3>${statHtml(r, S.dates.length ? cmpHtml(r, S) : '')}</div>`; };
    // 위의 단추 줄: 「전체」 = 기간별 + 모든 기간을 더한 표 / 기간 하나 = 그 기간의 카드만
    const card=new Map(), tabsL=[['all','전체']];
    PC.forEach(p=>{ card.set(p.label, p.html); tabsL.push([p.label, p.label]); });
    own.forEach(r=>{ const k='r:'+r.id, l=card.has(r.label) || own.filter(x=>x.label===r.label).length>1 ? `${r.label} (${new Date(r.at).toLocaleDateString('ko-KR')})` : r.label; card.set(k, ownCard(r)); tabsL.push([k, l+(recBad(r)?' ⚠':'')]); });
    if(view!=='all' && !card.has(view)) view='all';
    const ps=$('#aggPer'); ps.disabled=card.size===0; ps.innerHTML=tabsL.map(([v,l])=>`<option value="${esc(v)}"${v===view?' selected':''}>${esc(l)}</option>`).join('');   // 기간 고르기 칸 (2026-12-01 · 단추 줄 대신)
    // 「전체」 = 위 그래프의 기간들을 더한 표 (기간이 하나여도 그래프 + 표 · 2026-12-01)
    const total = PC.length ? `<div class="ag-rec"><h3>전체 <small>${PC.length>1 ? `${esc(asc[0].label)} ~ ${esc(asc[asc.length-1].label)} · 기간 ${PC.length}개` : esc(PC[0].label)}</small><span class="sp"></span><small class="ag-sortlb">정렬: ${esc(sortLabel())}</small></h3>${statHtml(mergeAll(PC.map(p=>p.src)), '', 1)}</div>` : '';
    if(top) $('#records').scrollTop=0;
    $('#records').innerHTML = !card.size ? '<p class="ag-none">아직 집계 기록이 없습니다.</p>' : view==='all' ? (PC.length ? trend + total : card.get(tabsL[1][0])) : card.get(view);
    SY_SORT.paint($('#records'), SORT); HIDE_SUBS=false;
  }
  let view='all';   // 집계 기록에서 보고 있는 것: 'all' 또는 기간 이름
  $('#aggPer').addEventListener('change', e=>{ view=e.target.value; paintRecords(T.data(), true); });
  SY_SORT.bind($('#records'), ()=>SORT, s=>{ SORT=s; paintRecords(T.data()); }, STYPE);   // 「전체」 표의 열 제목 (화살표 그림 · aria-sort 는 공통 모듈 · 스크롤 자리는 그대로)
  // 여러 기간(엑셀 기록 · 당일 누적 합)을 하나로 더함 — 여행사는 이름으로 맞춤 · 비중은 다시 계산
  function mergeAll(srcs){ const by=new Map(), all={rows:0, n:0, amt:0}, mon=new Map(), hasAll=srcs.length>0 && srcs.every(s=>s.all);   // 전체 방문이 없는 예전 기록이 하나라도 섞이면 「전체 방문 가운데」는 안 보임 (모자란 합으로 비중을 내지 않게)
    srcs.forEach(s=>{ if(s.all){ all.rows+=s.all.rows||0; all.n+=s.all.n||0; all.amt+=s.all.amt||0; }
      (s.months||[]).forEach(m=>{ const o=mon.get(m.ym) || {ym:m.ym, rows:0, n:0, amt:0}; o.rows+=m.rows; o.n+=m.n; o.amt+=m.amt; mon.set(m.ym, o); });
      s.items.forEach(x=>{ let g=by.get(x.name); if(!g){ g={name:x.name, cat:catFor(x), rows:0, n:0, amt:0}; by.set(x.name, g); } g.rows+=x.rows; g.n+=x.n; g.amt+=x.amt;
        Object.entries(x.m||{}).forEach(([ym,e])=>{ const ge=((g.m ||= {})[ym] ||= {n:0, amt:0}); ge.n+=e.n; ge.amt+=e.amt; }); }); });
    const items=[...by.values()], pn=shares(items.map(g=>g.n)), pa=shares(items.map(g=>g.amt));
    items.forEach((g,i)=>{ g.pn=pn[i]; g.pa=pa[i]; }); items.sort((a,b)=>(b.rows>0)-(a.rows>0) || b.n-a.n || b.amt-a.amt);
    return {items, tot:sum3(items), all:hasAll ? all : null, months:[...mon.values()].sort((a,b)=>a.ym.localeCompare(b.ym))}; }
  $('#unit').addEventListener('change', e=>{ unit=+e.target.value; try{ localStorage.setItem(UK, String(unit)); }catch(_){} view='all'; paintRecords(T.data(), true); });
  document.addEventListener('click', e=>{ const b=e.target.closest('[data-recdel]'); if(!b) return; const r=(T.data().records||[]).find(x=>x.id===b.dataset.recdel); if(!r) return;
    ask(`「<b>${esc(r.label)}</b>」 집계 기록을 삭제할까요?`, ()=>T.change(d=>{ const x=(d.records||[]).find(y=>y.id===r.id); if(!x) return d; d.trash=[trashOf('rec', x), ...(d.trash||[])]; d.records=d.records.filter(y=>y.id!==r.id); return d; }, `집계 삭제: ${r.label}`)); });
  // ---------- 삭제된 여행사 · 집계 (2026-12-27 QA · 철칙 2 지우지 않는다 · 멘트 · 대관 규정과 같은 방식): 같은 기록 줄(agencydb)의 trash:[{t:'row'|'rec', x:{…}, deleted, deletedBy}] ----------
  //  여행사 = 어느 해 명단에도 없게 된 줄(「명단에서 빼기」) · 집계 = 「이 집계 삭제」 · 같은 기간을 새 엑셀로 바꿀 때의 예전 집계 → 창에서 되살리기
  const trashOf = (t, x) => ({t, x:JSON.parse(JSON.stringify(x)), deleted:new Date().toISOString(), deletedBy:user.name||''});
  const TW=$('#trashWin');
  function trashPaint(){ const L=(T.data().trash||[]).filter(e=>e && e.x).slice().sort((a,b)=>String(b.deleted||'').localeCompare(String(a.deleted||'')));
    const nm = e => e.t==='rec' ? `${esc(e.x.label||'')}<small>${esc(e.x.file||'')}</small>` : `<b>${esc(line1(e.x.name)||'')}</b><small>${esc(Object.keys(AG.yearsOf(e.x)).sort().map(y=>y+'년').join(' · '))}</small>`;
    $('#trashTbl').innerHTML = `<thead><tr><th>구분</th><th>이름</th><th>삭제한 때</th><th>삭제한 사람</th><th></th></tr></thead><tbody>`
      + (L.length ? L.map(e=>`<tr><td>${e.t==='rec' ? '집계' : '여행사'}</td><td class="ag-trnm">${nm(e)}</td><td>${esc(SY.atStamp(e.deleted))}</td><td>${esc(e.deletedBy||'')}</td><td><button type="button" class="btn sm" data-trback="${esc(e.deleted)}|${esc(e.x.id)}">되살리기</button></td></tr>`).join('')
        : '<tr><td colspan="5" class="ag-none">삭제된 것이 없습니다.</td></tr>') + `</tbody>`; }
  $('#trashBtn').hidden=GUEST;
  $('#trashBtn').onclick = () => { trashPaint(); TW.hidden=false; TW.querySelector('.panel').focus(); };
  TW.querySelector('.win-x').onclick = () => { TW.hidden=true; };
  $('#trashTbl').addEventListener('click', async e=>{ const b=e.target.closest('[data-trback]'); if(!b) return; const k=b.dataset.trback, at=k.slice(0, k.indexOf('|')), id=k.slice(k.indexOf('|')+1);
    const m=(T.data().trash||[]).find(x=>x.deleted===at && x.x && x.x.id===id); if(!m) return;
    if(m.t==='rec' && (T.data().records||[]).some(r=>r.label===m.x.label) && !(await SY.yes(`「${m.x.label}」 집계가 이미 있습니다. 되살린 것으로 바꿀까요? 지금 집계는 삭제된 목록으로 갑니다.`, '바꾸기'))) return;
    b.disabled=true;
    const ok=await T.change(d=>{ const i=(d.trash||[]).findIndex(x=>x.deleted===at && x.x && x.x.id===id); if(i<0){ toast('그사이 다른 분이 이미 되살렸습니다.'); return null; } const e=d.trash[i]; d.trash=d.trash.filter((_,j)=>j!==i);
      if(e.t==='rec'){ const old=(d.records||[]).filter(r=>r.label===e.x.label); d.trash=[...old.map(r=>trashOf('rec', r)), ...d.trash]; d.records=[...(d.records||[]).filter(r=>r.label!==e.x.label), e.x]; }
      else { if(d.rows.some(r=>r.id===e.x.id)){ toast('이미 명단에 있습니다.'); return null; } d.rows.push(e.x); }
      return d; }, `되살림: ${m.t==='rec' ? '집계 '+m.x.label : line1(m.x.name)}`);
    b.disabled=false; if(ok){ trashPaint(); toast('되살렸습니다.'); } });

