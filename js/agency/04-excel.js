// ▣ js/agency/04-excel.js — 방문 엑셀 → 집계(readSheet · 칸 고르기 · 이름 찾기) · 여행사로 보이는 줄 확인 창
  // ---------- 방문 엑셀 → 집계 ----------
  let X=null;   // {file, head:[칸 이름], rows:[[…]], textCols:Set, pplCols:Set, amtCols:Set, dateCol, label}
  const NUMS = v => (String(v??'').match(/-?\d[\d,]*(\.\d+)?/g)||[]).map(s=>+s.replace(/,/g,''));
  const cellLines = v => String(v??'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  const DATE_RE = /(20\d{2})[.\-\/년]\s*(\d{1,2})[.\-\/월]\s*(\d{1,2})/;
  // 칸의 글자 → 'YYYY-MM-DD' (못 읽으면 ''). 2026-03-05 · 2026.3.5(목) · 2026년 3월 5일 · 20260305 · 26.03.05 · 엑셀 날짜 번호 · 연도 없는 3/5 · 3월 5일(p = 고른 기간으로 연도를 정함)
  function ymdOf(v, p){ const s=String(v??'').trim(); if(!s) return ''; const P=(y,m,d)=>(m>=1 && m<=12 && d>=1 && d<=31) ? `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}` : '';
    let m=s.match(DATE_RE); if(m) return P(+m[1], +m[2], +m[3]);
    m=s.match(/(?:^|\D)(20\d{2})(\d{2})(\d{2})(?!\d)/); if(m) return P(+m[1], +m[2], +m[3]);
    m=s.match(/(?:^|\D)(\d{2})\s*[.\-\/]\s*(\d{1,2})\s*[.\-\/]\s*(\d{1,2})(?!\d)/); if(m) return P(2000+ +m[1], +m[2], +m[3]);
    if(/^\d{5}(\.\d+)?$/.test(s) && +s>40000 && +s<60000){ const d=new Date(Date.UTC(1899,11,30)+Math.floor(+s)*864e5); return P(d.getUTCFullYear(), d.getUTCMonth()+1, d.getUTCDate()); }
    m=s.match(/(?:^|\D)(\d{1,2})\s*(?:[.\-\/]|월)\s*(\d{1,2})\s*일?(?!\d)/); if(m && p){ const a=P(+p.from.slice(0,4), +m[1], +m[2]), b=P(+p.to.slice(0,4), +m[1], +m[2]); return a>=p.from && a<=p.to ? a : b>=p.from && b<=p.to ? b : a; }
    return ''; }
  function readSheet(wb){
    const ws=wb.Sheets[wb.SheetNames[0]];
    Object.keys(ws).forEach(k=>{ const c=ws[k]; if(c && c.t==='d' && c.v instanceof Date && !isNaN(c.v)){ const d=new Date(c.v.getTime()+36e5); c.w=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; } });   // 날짜 칸은 2026-03-05 모양으로 (엑셀이 보여 주는 모양 3/5/26 은 못 읽음)
    const A=XLSX.utils.sheet_to_json(ws, {header:1, defval:'', raw:false, dateNF:'yyyy-mm-dd'});
    const KW=/(성명|이름|예약자|단체|업체|여행사|고객|인원|어른|학생|금액|결제|매출|비고|메모|할인|상품|프로그램|연락처)/;
    let hi=-1, best=0; A.slice(0, 20).forEach((r,i)=>{ const n=r.filter(c=>KW.test(String(c))).length; if(n>best){ best=n; hi=i; } });
    if(hi<0 || best<2) throw new Error('머리줄(성명 · 인원 · 금액 등)을 찾지 못했습니다.');
    // 합친 칸(어른 · 학생처럼 두 줄 머리) — 아랫줄이 글자뿐이면 「윗칸·아랫칸」 이름
    let top=A[hi].map(c=>String(c).replace(/\s+/g,'')), sub=A[hi+1]||[], subHead=sub.filter(c=>String(c).trim() && !/^\d/.test(String(c).trim())).length>=2 && sub.filter(c=>/^\d/.test(String(c).trim())).length===0;
    for(let i=1;i<top.length;i++) if(!top[i] && subHead && String(sub[i]||'').trim()) top[i]=top[i-1];
    const head=top.map((h,i)=>subHead && String(sub[i]||'').trim() && String(sub[i]).trim()!==h ? `${h}·${String(sub[i]).replace(/\s+/g,'')}` : h);
    const rows=A.slice(hi+(subHead?2:1)).filter(r=>r.some(c=>String(c).trim()));
    // 날짜 (기간 고르기 도움): 칸 중 날짜 모양
    const dates=[]; rows.forEach(r=>r.forEach(c=>{ const m=String(c).match(DATE_RE); if(m) dates.push(`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`); }));
    return {head, rows, dates:dates.sort()};
  }
  function autoCols(head){ const t=new Set(), p=new Set(), a=new Set();
    head.forEach((h,i)=>{ if(/(성명|이름|예약자|단체|업체|여행사|고객명|비고|메모|할인)/.test(h) && !/(금액|인원|액$|율$)/.test(h)) t.add(i); });   // 「할인액」 · 「할인율」 같은 숫자 칸은 빼고
    const ad=head.findIndex(h=>/어른/.test(h)), st=head.findIndex(h=>/학생/.test(h));
    if(ad>=0){ p.add(ad); if(st>=0) p.add(st); } else { const n=head.findIndex(h=>/(인원|명수|수량)/.test(h)); if(n>=0) p.add(n); }
    const am=[/실결제/, /결제금액/, /결제(?!수단|방법)/, /매출/, /총액|합계금액/, /금액/].map(re=>head.findIndex(h=>re.test(h))).find(i=>i>=0); if(am!=null && am>=0) a.add(am);
    const d=[/^방문일/, /방문/, /이용일|입장일/, /일자|날짜/].map(re=>head.findIndex(h=>re.test(h) && !/예약일/.test(h))).find(i=>i>=0);
    return {t, p, a, d: d==null ? -1 : d}; }
  // 한 줄의 인원 · 매출. 한 칸에 여러 줄(상품마다)이면 인원도 금액도 모두 더함 (2026-11-30 운영팀이 정함 — 다음날 준비 화면과 같은 셈법 · 전에는 「가장 큰 줄만」을 고를 수 있었음)
  function rowNums(row){ const P=[...X.pplCols].map(i=>cellLines(row[i]).map(s=>NUMS(s)[0]||0)), L=Math.max(0, ...P.map(a=>a.length)); let n=0;
    n=P.reduce((s,a)=>s+a.reduce((x,y)=>x+y,0),0);
    return {n, amt:[...X.amtCols].reduce((s,i)=>s+NUMS(row[i]).reduce((a,b)=>a+b,0),0)}; }
  function compute(rows, PD){ if(!rows){ PD=X.label==='*' ? null : periodFor(X.label); rows=X.rows; if(PD && X.dateCol>=0) rows=rows.filter(row=>{ const d=ymdOf(row[X.dateCol], PD); return !d || (d>=PD.from && d<=PD.to); }); }   // 기간 하나를 고르면 그 기간의 줄만 (날짜를 못 읽은 줄은 넣음) · 「방문일로 나눠」면 모두
    const out0=X.rows.length-rows.length, by=new Map(), all={rows:0, n:0, amt:0}, mon=new Map(), missList=[], likeList=[];
    // 줄마다 방문일의 해 명단으로 찾음 (2026-12-01 · 해마다 명단) — 해마다 명단 · 찾기를 한 번만 만듦 · 그 명단의 여행사는 실적이 없어도 0 으로 표에
    const FY=new Map(), fy=y=>{ if(!FY.has(y)){ const L=AG.listOf(T.data(), y); FY.set(y, {L, find:AG.matcher(L), near:AG.near(L)}); L.forEach(r=>{ if(!by.has(r.id)) by.set(r.id, {name:line1(r.name), cat:catOf(r.cat), rows:0, n:0, amt:0}); }); } return FY.get(y); };
    const y0 = PD ? +PD.from.slice(0,4) : Y;
    const CK=new Map();   // 여행사 · 방문일마다 {k: 줄 수, big: 큰 줄 수}
    const allMon=new Map();   // 달별 전체 방문 (2026-11-30 · 기간 단위를 바꿔도 「전체 방문 가운데」를 다시 나누려고)
    rows.forEach(row=>{ const raw=[...X.textCols].map(i=>String(row[i]??'').trim()).filter(Boolean).join(' · '); if(!ns(raw)) return;
      const v=rowNums(row); all.rows++; all.n+=v.n; all.amt+=v.amt;
      const dd=X.dateCol>=0 ? ymdOf(row[X.dateCol], PD) : ''; if(dd){ const ym=dd.slice(0,7), a=allMon.get(ym) || {ym, rows:0, n:0, amt:0}; a.rows++; a.n+=v.n; a.amt+=v.amt; allMon.set(ym, a); }
      const F=fy(dd ? +dd.slice(0,4) : y0), rowsT=F.L;
      let hit=F.find(raw); const sg=!hit ? F.near(raw) : null, like=!hit && (!!sg || AG.agencyLike(raw)), pk=like ? X.pick.get(row) : undefined;   // 여행사로 보이는 줄 · 이름이 절반만 맞는 줄(sg)은 확인 창에서 사람이 고른 대로 (pick: 여행사 id · '' = 여행사 아님)
      if(like){ likeList.push({row, d:dd, t:raw.replace(/\s+/g,' '), sg:sg ? sg.id : '', ...v}); if(pk!==undefined) hit = pk ? rowsT.find(r=>r.id===pk) || [...FY.values()].flatMap(f=>f.L).find(r=>r.id===pk) || null : null; }
      if(!hit){ missList.push({t:raw.replace(/\s+/g,' '), ag:like && pk===undefined, ...v}); return; }
      // 건수: 같은 여행사 · 같은 방문일의 작은 줄(AG.ADDON_MAX 명 이하)은 큰 줄에 붙여 한 건 · 큰 줄은 저마다 한 건 (2026-12-01 · 방문일을 못 읽은 줄은 줄마다 한 건)
      const g=by.get(hit.id), kk=dd ? hit.id+'|'+dd : '', inc=kk ? AG.caseAdd(CK.get(kk) || CK.set(kk, {k:0, big:0}).get(kk), v.n) : 1; g.rows+=inc; g.n+=v.n; g.amt+=v.amt;
      if(dd){ const ym=dd.slice(0,7), o=mon.get(ym) || {ym, rows:0, n:0, amt:0, c:CATS.map(()=>({n:0, amt:0}))}; o.rows+=inc; o.n+=v.n; o.amt+=v.amt; const ci=CATS.indexOf(g.cat); if(ci>=0){ o.c[ci].n+=v.n; o.c[ci].amt+=v.amt; } const ge=((g.m ||= {})[ym] ||= {rows:0, n:0, amt:0}); ge.rows+=inc; ge.n+=v.n; ge.amt+=v.amt; mon.set(ym, o); } });
    if(!FY.size) fy(y0);
    const items=[...by.values()], pn=shares(items.map(g=>g.n)), pa=shares(items.map(g=>g.amt));
    items.forEach((g,i)=>{ g.pn=pn[i]; g.pa=pa[i]; }); items.sort((a,b)=>(b.rows>0)-(a.rows>0) || b.n-a.n || b.amt-a.amt);
    X.years=[...FY.keys()];
    const ds=X.dateCol>=0 ? rows.map(r=>ymdOf(r[X.dateCol], PD)).filter(Boolean).sort() : X.dates;
    return {items, out:out0, miss:missList.length, missList, like:likeList, tot:sum3(items), all, d0:ds[0], d1:ds[ds.length-1], months:[...mon.values()].sort((a,b)=>a.ym.localeCompare(b.ym)), allm:[...allMon.values()].sort((a,b)=>a.ym.localeCompare(b.ym))}; }
  // 엑셀의 줄을 방문일로 집계 기간(반기 · 분기)마다 나눔 → [{p:{label, from, to}, rows}] (날짜를 못 읽은 줄은 어디에도 안 들어감)
  function partsOf(){ if(X.dateCol<0) return []; const c=T.data().cycle||6, M=new Map();
    X.rows.forEach(row=>{ const d=ymdOf(row[X.dateCol], null); if(!d) return; const p=opsAggPeriod(d, c); let g=M.get(p.label); if(!g){ g={p, rows:[]}; M.set(p.label, g); } g.rows.push(row); });
    return [...M.values()].sort((a,b)=>a.p.from.localeCompare(b.p.from)); }
  const periodFor = label => [...periodOpts(), ...((X && X.parts)||[]).map(g=>g.p)].find(x=>x.label===label);
  function periodOpts(){ const c=T.data().cycle||6, out=[]; let d=opsToday(); for(let i=0;i<8;i++){ const p=opsAggPeriod(d, c); out.push(p); d=opsYmd(new Date(new Date(p.from+'T00:00').getTime()-864e5)); } return out; }
  function paintAgg(){ const parts=X.parts=partsOf();
    if(X.label==='*' && parts.length<2) X.label = parts.length ? parts[0].p.label : X.fallback;   // 한 기간뿐이면 그 기간 · 날짜를 못 읽으면 넣을 때가 된 기간
    const res=compute(), P=periodOpts(); parts.forEach(g=>{ if(!P.some(p=>p.label===g.p.label)) P.push(g.p); });
    const chips=(set, key)=>`<div class="chips">${X.head.map((h,i)=>h?`<label><input type="checkbox" data-col="${key}|${i}"${set.has(i)?' checked':''}>${esc(h)}</label>`:'').join('')}</div>`;
    const ml=res.missList.slice().sort((a,b)=>b.ag-a.ag || b.n-a.n || b.amt-a.amt).slice(0, 60), mag=res.missList.filter(x=>x.ag).length;   // 여행사로 보이는 줄(AG.agencyLike)을 먼저
    $('#aggBody').innerHTML = `<p class="hint">${esc(X.file)} · ${won(X.rows.length)}줄${res.d0?` · 날짜 ${esc(res.d0)} ~ ${esc(res.d1)}`:''}${res.out?` · 기간 밖 ${won(res.out)}줄 뺌`:''}</p>`
      + `<div class="ag-map"><b>기간</b><select class="sy-sel" id="aggPeriod">${parts.length>1 ? `<option value="*"${X.label==='*'?' selected':''}>방문일로 나눠 넣기 (${parts.map(g=>esc(g.p.label)).join(' · ')})</option>` : ''}${P.map(p=>`<option value="${esc(p.label)}"${p.label===X.label?' selected':''}>${esc(p.label)} (${p.from} ~ ${p.to})</option>`).join('')}</select>`
      + `<b>여행사를 찾을 칸</b>${chips(X.textCols,'t')}<b>인원 칸</b>${chips(X.pplCols,'p')}`
      + `<b>매출 칸</b>${chips(X.amtCols,'a')}<b>방문일 칸</b><select class="sy-sel" id="aggDate"><option value="-1">없음</option>${X.head.map((h,i)=>h?`<option value="${i}"${i===X.dateCol?' selected':''}>${esc(h)}</option>`:'').join('')}</select></div>`
      + (res.like.length ? `<p class="ag-likebar"><button type="button" class="btn sm" id="likeOpen">여행사 확인 ${won(res.like.filter(x=>!X.pick.has(x.row)).length)} / ${won(res.like.length)}</button></p>` : '')
      + statHtml(res)
      + (res.miss ? `<details class="ag-miss"><summary>여행사를 못 찾은 줄 ${won(res.miss)}개${mag?` · 여행사로 보이는 줄 ${won(mag)}개`:''}</summary><div class="tw"><table class="ag-st"><thead><tr><th>엑셀에 적힌 이름</th><th class="num">인원</th><th class="num">매출</th></tr></thead><tbody>${ml.map(x=>`<tr><td>${x.ag?'<span class="tag ag-like">여행사?</span> ':''}${esc(x.t.slice(0,70))}</td><td class="num">${won(x.n)}명</td><td class="num">${won(x.amt)}원</td></tr>`).join('')}</tbody></table></div></details>` : '');
    X.res=res; }
  async function readFile(f){ if(!f) return;
    try{ let wb; if(/\.(html?|xls)$/i.test(f.name)){ const txt=await f.text(); wb = /<table/i.test(txt) ? XLSX.read(txt, {type:'string', raw:true}) : XLSX.read(await f.arrayBuffer(), {type:'array', cellDates:true}); } else wb=XLSX.read(await f.arrayBuffer(), {type:'array', cellDates:true});   // 전산의 HTML 표는 글자 그대로(날짜 · 금액을 바꿔 읽지 않게)
      const s=readSheet(wb), c=autoCols(s.head), due=opsAggDue(T.data(), opsToday());
      X={pick:new Map(), file:f.name, head:s.head, rows:s.rows, dates:s.dates, textCols:c.t, pplCols:c.p, amtCols:c.a, dateCol:c.d, label:'*', fallback: due ? due.label : opsAggPeriod(s.dates[0]||opsToday(), T.data().cycle||6).label};   // 처음에는 방문일로 나눠 넣기 (paintAgg 가 한 기간뿐이면 그 기간으로)
      paintAgg(); { let k=0; X.res.like.forEach(x=>{ if(x.sg && !X.pick.has(x.row)){ X.pick.set(x.row, x.sg); k++; } }); if(k) paintAgg(); }   // 이름이 절반만 맞는 줄은 그 여행사를 미리 골라 둠 (확인 창에서 바꿀 수 있음)
      $('#aggErr').textContent=''; $('#aggModal').hidden=false; if(X.res.like.length) openLike(); }
    catch(err){ toast('엑셀을 읽지 못했습니다: '+(err.message||err), 4500); } }
  $('#aggFile').addEventListener('change', e=>{ const f=e.target.files[0]; e.target.value=''; readFile(f); });
  { const drop=$('.ag-sec');   // 집계 기록 열 어디에나 끌어다 놓기
    ['dragenter','dragover'].forEach(ev=>drop.addEventListener(ev, e=>{ e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave','drop'].forEach(ev=>drop.addEventListener(ev, e=>{ e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', e=>{ readFile(e.dataTransfer.files[0]); }); }
  $('#aggBody').addEventListener('change', e=>{ const c=e.target.closest('[data-col]'); if(c){ const [k,i]=c.dataset.col.split('|'), set=k==='t'?X.textCols:k==='p'?X.pplCols:X.amtCols; c.checked ? set.add(+i) : set.delete(+i); paintAgg(); return; }
    if(e.target.id==='aggPeriod'){ X.label=e.target.value; paintAgg(); return; }   // 연도 없는 날짜는 고른 기간으로 연도를 정하므로 다시 셈
    if(e.target.id==='aggDate'){ X.dateCol=+e.target.value; paintAgg(); } });
  // ---------- 여행사로 보이는 줄 확인 창 (2026-11-30): 이름으로 못 찾았지만 여행사 예약으로 보이는 줄(AG.agencyLike)을 엑셀을 넣을 때 띄움 — 줄마다 여행사를 고르거나 「여행사 아님」 ----------
  //  고른 것은 이 엑셀의 집계에만 쓰임 (X.pick · 저장하는 것은 여행사별로 합친 숫자뿐 · 표의 「찾는 이름」은 바꾸지 않음)
  const LW=$('#likeWin');
  //  같은 이름끼리 한 묶음 (2026-11-30 운영팀 요청 — 줄마다 따로면 목록이 너무 길어서): 이름 칸(성명 · 예약자 등)의 글자 — 「사람(기관)」이면 괄호 안 — 이 같으면 한 묶음.
  //  묶음 줄 = 이름 · 건수 · 인원 합 · 매출 합 · 여행사 고르기(묶음 전체에) / 누르면 그 아래에 줄마다 방문일 · 적힌 글 · 인원 · 매출 (전산에서 찾아 확인하려고)
  let LG=[];   // [{name, rows:[likeList 항목]}] — 창을 열 때 만듦
  const dl = d => d ? `${d} (${SY.DOW[new Date(d+'T00:00').getDay()]})` : '-';
  function likeGroups(L){ const nc=[...X.textCols].find(i=>/(성명|이름|예약자|단체|업체|여행사|고객)/.test(X.head[i] || '')) ?? [...X.textCols][0], M=new Map();
    L.forEach(x=>{ const s=String(nc!=null ? x.row[nc] ?? '' : '').trim(), m=s.match(/[(（]([^)）]+)[)）]/), out=m ? s.replace(m[0], ' ').replace(/\s+/g, ' ').trim() : '', base=(m ? (out && (x.sg || AG.agencyLike(out)) ? out : m[1]) : s).trim() || x.t, k=ns(base) || ns(x.t);   // 「여행사(사람)」이면 괄호 밖 (2026-12-01 · 전에는 늘 괄호 안이라 「낯선트레킹(사람)」이 사람 이름으로 묶임)
      let g=M.get(k); if(!g){ g={name:base, rows:[]}; M.set(k, g); } g.rows.push(x); });
    return [...M.values()].map(g=>({...g, rows:g.rows.slice().sort((a,b)=>String(a.d).localeCompare(String(b.d)))})).sort((a,b)=>(!!b.rows[0].sg)-(!!a.rows[0].sg) || b.rows.length-a.rows.length || a.name.localeCompare(b.name)); }   // 이름이 절반만 맞는 묶음을 위로
  function openLike(){ if(!X || !X.res) return; const seen=new Set(), ag=(X.years && X.years.length ? X.years : [Y]).flatMap(y=>AG.listOf(T.data(), y)).filter(r=>!seen.has(r.id) && seen.add(r.id)).sort((a,b)=>catRank(a)-catRank(b));   // 엑셀의 방문일 해 명단의 여행사
    const opts=v=>`<option value=""${v===undefined?' selected':''}>고르기</option><option value="-"${v===''?' selected':''}>여행사 아님</option>` + ag.map(r=>`<option value="${esc(r.id)}"${v===r.id?' selected':''}>${esc(line1(r.name))}</option>`).join('');
    LG=likeGroups(X.res.like);
    $('#likeTbl').innerHTML = `<thead><tr><th>엑셀에 적힌 이름</th><th class="num">인원</th><th class="num">매출</th><th>여행사</th></tr></thead><tbody>`
      + LG.map((g,gi)=>{ const s=sum3(g.rows), v=X.pick.get(g.rows[0].row);
        return `<tr class="ag-lkg" data-g="${gi}"><td><span class="ag-tw">▸</span> <b>${esc(g.name.slice(0,60))}</b> <span class="ag-lkn">${won(g.rows.length)}건</span></td><td class="num">${won(s.n)}명</td><td class="num">${won(s.amt)}원</td><td><select class="sy-sel" data-lg="${gi}">${opts(v)}</select></td></tr>`
          + g.rows.map(x=>`<tr class="ag-lkd" data-gd="${gi}" hidden><td>${esc(dl(x.d))}<span class="ag-lkt">${esc(x.t.slice(0,80))}</span></td><td class="num">${won(x.n)}명</td><td class="num">${won(x.amt)}원</td><td></td></tr>`).join(''); }).join('') + `</tbody>`;
    LW.hidden=false; LW.querySelector('.panel').focus(); }
  $('#aggBody').addEventListener('click', e=>{ if(e.target.closest('#likeOpen')) openLike(); });
  $('#likeTbl').addEventListener('click', e=>{ const tr=e.target.closest('tr.ag-lkg'); if(!tr || e.target.closest('select')) return;   // 묶음 줄을 누르면 펼침 · 접음
    const open=!tr.classList.contains('open'); tr.classList.toggle('open', open); $('#likeTbl').querySelectorAll(`tr[data-gd="${tr.dataset.g}"]`).forEach(r=>{ r.hidden=!open; }); });
  LW.querySelector('.win-x').onclick=()=>{ LW.hidden=true; };
  LW.addEventListener('keydown', e=>{ if(e.key==='Escape'){ e.stopPropagation(); LW.hidden=true; } });
  $('#likeOk').onclick=()=>{ if(!X || !X.res) return;
    LW.querySelectorAll('select[data-lg]').forEach(s=>{ const g=LG[+s.dataset.lg]; if(!g) return; g.rows.forEach(x=>{ if(!s.value) X.pick.delete(x.row); else X.pick.set(x.row, s.value==='-' ? '' : s.value); }); });
    LW.hidden=true; paintAgg(); };
  $('#aggNo').onclick=()=>{ $('#aggModal').hidden=true; LW.hidden=true; X=null; };
  $('#aggOk').onclick=async()=>{ if(!X || !X.res) return; if(!X.res.tot.rows){ $('#aggErr').textContent='찾은 여행사가 없어 저장할 것이 없습니다.'; return; }
    // 저장할 것: 「방문일로 나눠 넣기」면 기간마다 하나씩(여행사 실적이 있는 기간만) · 아니면 고른 기간 하나
    const jobs = X.label==='*' ? X.parts.map(g=>({p:g.p, R:compute(g.rows, g.p)})).filter(j=>j.R.tot.rows) : [{p:periodFor(X.label) || opsAggPeriod(opsToday(), T.data().cycle||6), R:X.res}];
    const labels=jobs.map(j=>j.p.label), have=labels.filter(l=>(T.data().records||[]).some(r=>r.label===l)), ppl='sum', file=X.file;
    const go=async()=>{ const at=new Date().toISOString(), recs=jobs.map((j,i)=>({id:'g'+Date.now().toString(36)+i, label:j.p.label, from:j.p.from, to:j.p.to, file, at, by:user.name||'', tot:j.R.tot, items:j.R.items, miss:j.R.miss, all:j.R.all, months:j.R.months, allm:j.R.allm, d0:j.R.d0||'', d1:j.R.d1||'', ppl}));   // d0 ~ d1 = 그 기록에 들어간 줄의 방문일 범위
      if(await T.change(d=>{ const old=(d.records||[]).filter(r=>labels.includes(r.label)); if(old.length) d.trash=[...old.map(r=>trashOf('rec', r)), ...(d.trash||[])];   // 바뀌는 예전 집계는 「삭제된 여행사 · 집계」로 (2026-12-27 QA)
        d.records=[...(d.records||[]).filter(r=>!labels.includes(r.label)), ...recs]; d.ppl=ppl; return d; }, `집계 ${labels.join(' · ')}`.slice(0,80))){ $('#aggModal').hidden=true; X=null; view = labels.length>1 ? 'all' : labels[0]; paintRecords(T.data(), true); toast(`「${labels.join(' · ')}」 집계를 저장했습니다.`, 3600); } };
    if(have.length) ask(`「<b>${esc(have.join(' · '))}</b>」 집계 기록이 이미 있습니다. 이 엑셀 집계로 바꿀까요?`, go, '바꾸기'); else go(); };

