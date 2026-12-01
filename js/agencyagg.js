// ===== 협업 여행사 집계 공통 (2026-11-30 · agency.html 협업 여행사 할인 현황 + status.html 예약 현황 공유가 같이 씀) =====
// 여행사 표의 처음 내용 · 구분 읽기 · 엑셀의 글자에서 여행사 찾기 · 비중 계산 · 「당일 누적」 저장과 기간 합
//  당일 누적: 예약 현황 공유에 방문자내역 엑셀을 넣을 때마다 그 날짜의 여행사별 건수 · 인원 · 매출을 agencydb 의 daily['YYYY-MM-DD'] 에 적는다
//   (같은 날짜를 다시 넣으면 바꿔 적음 · on = 넣은 날 — 방문일보다 앞이면 「전날 받은 것」) · 고객별 줄은 저장하지 않고 여행사별로 합친 숫자만
//   {on, at, by, items:[{id, name, rows, n, amt}], all:{rows, n, amt}}
//  기간이 끝나 방문 엑셀로 집계(records)하면 그 기간의 당일 누적과 견줘 빠진 것이 없는지 본다 (js/agency.js)
window.AG = (function(){
  const ID='agencydb', TYPE='협업여행사', CATS=['신규선정', '선정유지'];
  const N='2026\n신규 선정', K='2026\n선정 유지', D='관람 15% 할인, 사담 10% 할인, 티하우스 15% 할인';
  const R = (id, cat, name, area, rate, note) => ({id, cat, name, area, rate, note, alias:''});
  const SEED = [
    R('a01',N,'알레','경기도 성남','관람 10% 할인, 사담 10% 할인','1년간 한시적 운영'), R('a02',N,'모키드여행사','대구 달서구',D,'-'), R('a03',N,'낯선트래킹','경남 김해','관람 10% 할인, 사담 10% 할인','1년간 한시적 운영'),
    R('a04',N,'아트프렌즈','서울 서초구',D,'-'), R('a05',N,'이철구여행사','서울 서초구',D,'-'), R('a06',N,'로망스투어','서울 구로구',D,'-'), R('a07',N,'공감컨설팅','대구 달서구',D,'-'), R('a08',N,'여필남','부산 기장',D,'-'),
    R('a09',K,'해밀/감동여행사','서울 종로/중구',D,'-'), R('a10',K,'아너드','서울 성동구',D,'-'), R('a11',K,'여행그룹 명인','서울 강남구',D,'-'), R('a12',K,'리산애감성여행','성남 분당구',D,'-'),
    R('a13',K,'명인방투어','서울 강남구',D,'-'), R('a14',K,'연두의 여행이야기','울산 남구',D,'-'),
  ];
  // 구분 읽기: 예전에 적어 둔 글자(「2026 신규 선정」 등)도 낱말로 읽음 — 저장된 값은 화면에서 다시 고를 때까지 그대로
  const catOf = v => { const s=String(v||'').replace(/\s/g,''); return /신규/.test(s) ? CATS[0] : /유지/.test(s) ? CATS[1] : ''; };
  const ns = s => String(s||'').replace(/[\s()·.,\-_/]/g,'').toLowerCase();
  const line1 = s => String(s||'').split('\n')[0];
  // 해마다 명단 (2026-12-01 운영팀 「매년 리스트가 변경 · 선정 유지된 곳 · 신규 선정된 곳」): 여행사 줄 하나 = 한 회사 · yrs = {연도: 구분} 이 그 해 명단에 든 것
  //  yrs 가 없는 예전 줄은 2026 명단(구분 = cat). 이름 · 소재지 · 할인율 · 비고 · 찾는 이름은 해마다 같이 씀. 집계(엑셀 · 당일 누적)는 방문일의 해 명단으로 찾는다
  //  그 해 명단이 아직 없으면(다음 해 명단을 만들기 전) 그 앞의 가장 늦은 해 명단으로
  const BASE_YEAR=2026;
  const yearsOf = r => (r && r.yrs && typeof r.yrs==='object') ? r.yrs : {[BASE_YEAR]: r ? (catOf(r.cat) || String(r.cat||'')) : ''};
  const listYears = data => [...new Set(((data && data.rows)||[]).filter(r=>String(r.name||'').trim()).flatMap(r=>Object.keys(yearsOf(r)).map(Number)))].sort((a,b)=>a-b);
  const yearFor = (data, y) => { const Y=listYears(data); if(!Y.length) return y; const le=Y.filter(v=>v<=y); return le.length ? le[le.length-1] : Y[0]; };
  const listOf = (data, y) => { const k=String(yearFor(data, +y)); return ((data && data.rows)||[]).filter(r=>String(r.name||'').trim() && yearsOf(r)[k]!=null).map(r=>({...r, cat:yearsOf(r)[k]})); };
  // 여행사마다 찾을 이름: 여행사(「/」로 나뉜 것 각각) + 찾는 이름(쉼표) + 줄임말(2026-11-30 · 「가나다투어」 → 「가나다」처럼 앞뒤의 여행사 · 투어 · 여행 · 여행그룹 등을 뗀 것 — 세 글자부터만 · 두 글자는 사람 이름에도 들어가 잘못 맞음)
  const SUF=/(여행사|여행그룹|여행이야기|투어|여행|트래킹|tour|travel)$/, PRE=/^(여행그룹|여행사|투어)/;
  const shortsOf = s => { const out=[]; let a=s; for(let i=0;i<2;i++){ const b=a.replace(SUF,'').replace(PRE,''); if(b===a) break; a=b; if(a.length>=3) out.push(a); } return out; };
  const aliasesOf = r => { const base=[...String(r.name||'').split('/'), ...String(r.alias||'').split(/[,，\n]/)].map(ns).filter(s=>s.length>=2);
    return [...new Set([...base, ...base.flatMap(shortsOf)])]; };
  // 글자 → 그 여행사 줄 (없으면 null). 모든 여행사의 이름 가운데 가장 긴 것부터 맞춤 (이름이 겹치는 여행사가 있어 — 2026-11-30 전에는 표 순서대로 맞춤)
  //  같은 글자가 두 여행사의 이름이면(줄임말이 겹침) 그 글자로는 맞추지 않음
  const matcher = rows => { const own=new Map();
    (rows||[]).filter(r=>String(r.name||'').trim()).forEach(r=>aliasesOf(r).forEach(a=>{ const o=own.get(a); own.set(a, o && o!==r ? null : r); }));
    const L=[...own].filter(([,r])=>r).sort((x,y)=>y[0].length-x[0].length);
    return text => { const t=ns(text); if(!t) return null; const h=L.find(([a])=>t.includes(a)); return h ? h[1] : null; }; };
  // 여행사 예약으로 보이는 줄 (2026-11-30): 할인 종류 · 성명 · 비고에 여행사 · 투어 · 가이드(무료) · 단체 10% / 15% 할인 — 여행사를 못 찾은 줄 가운데 이것을 먼저 보임 (집계에는 넣지 않음)
  const agencyLike = text => /여행사|투어|여행|트레킹|트래킹|관광|가이드\(?무료|tour/i.test(String(text||'')) || /단체[^\n]{0,12}1[05]\s*%|1[05]\s*%[^\n]{0,6}단체/.test(String(text||''));
  // 이름이 절반만 맞는 줄 (2026-12-01 운영팀 「이렇게 이름이 절반만 있어도 후보군으로」 — 낯선트레킹 ↔ 낯선트래킹 · 리산애여행사 ↔ 리산애감성여행 · 연두여행사 ↔ 연두의 여행이야기):
  //  여행사 이름에서 앞뒤의 여행사 · 투어 · 트래킹 등을 뗀 몸통의 앞 절반(두 글자부터)이 든 줄 → 그 여행사 (몸통이 겹치는 여행사가 둘이면 맞추지 않음)
  //  사람 이름에 섞이지 않게 그 글자가 든 낱말(띄어쓰기 · 괄호로 나눔)이 다섯 글자부터이거나 여행 낱말이 있을 때만. 확인 창(js/agency.js)에서 미리 골라 둠 — 사람이 바꿀 수 있음
  const STRIP=/(여행사|여행그룹|여행이야기|투어|여행|트래킹|트레킹|관광|tour|travel)/g;
  const near = rows => { const own=new Map();
    (rows||[]).filter(r=>String(r.name||'').trim()).forEach(r=>String(r.name||'').split('/').map(s=>ns(s).replace(STRIP,'')).filter(s=>s.length>=2).forEach(core=>{ const k=core.slice(0, Math.max(2, Math.ceil(core.length/2))), o=own.get(k); own.set(k, o && o!==r ? null : r); }));
    const L=[...own].filter(([,r])=>r).sort((x,y)=>y[0].length-x[0].length);
    return text => { const toks=String(text||'').split(/[\s()（）\[\]·,/]+/).map(ns).filter(Boolean);
      for(const [k, r] of L) if(toks.some(t=>t.includes(k) && (t.length>=5 || agencyLike(t)))) return r; return null; }; };
  // 건수 (2026-12-01 운영팀 「같은 날 여러 줄이면 한 건 · 다만 1호차 2호차는 실제 2개가 온 거니까 다른 건」 · 기준은 2026 방문 내역에서 잡음):
  //  같은 여행사 · 같은 방문일의 줄 가운데 ADDON_MAX 명 이하인 줄(현장에서 따로 낸 사람 · 추가 인원 · 가이드 0원 · 상품만 산 줄)은 따로 세지 않고 큰 줄에 붙임 —
  //  여섯 명부터인 줄은 저마다 한 건(1호차 · 2호차 · 목동 · 영등포처럼 차가 따로 옴). 작은 줄만 있으면 한 건. 인원 · 매출은 모두 더함
  //  2026 내역: 현장 줄은 0~3명 아니면 20명부터 · 같은 날 둘째 줄도 0~3명 아니면 8명부터라 그 사이(5명)로 가름
  const ADDON_MAX=5;
  const caseAdd = (st, n) => { const c0=st.k ? Math.max(1, st.big) : 0; st.k++; if((+n||0)>ADDON_MAX) st.big++; return Math.max(1, st.big)-c0; };   // st = 그 여행사 · 그날의 {k: 줄 수, big: 큰 줄 수} → 이 줄로 늘어난 건수 (0 또는 1)
  // 비중: 합계가 꼭 100.0 이 되게 (0.1% 단위 · 큰 나머지부터 0.1 씩)
  function shares(vals){ const tot=vals.reduce((a,b)=>a+b,0); if(!tot) return vals.map(()=>0);
    const raw=vals.map(v=>v/tot*1000), fl=raw.map(Math.floor); let left=1000-fl.reduce((a,b)=>a+b,0);
    raw.map((v,i)=>[v-fl[i], i]).sort((a,b)=>b[0]-a[0]).forEach(([,i])=>{ if(left>0){ fl[i]++; left--; } });
    return fl.map(v=>v/10); }
  const sum3 = L => ({rows:L.reduce((s,g)=>s+(g.rows||0),0), n:L.reduce((s,g)=>s+(g.n||0),0), amt:L.reduce((s,g)=>s+(g.amt||0),0)});
  // 한 예약의 인원: 상품마다 한 줄씩이면 가장 큰 줄(같은 사람이 여러 상품) 또는 모두 더함(sum)
  const pplOf = (lines, sum) => { const L=(lines||[]).map(v=>+v||0); return sum ? L.reduce((a,b)=>a+b,0) : Math.max(0, ...L); };
  const fromItems = items => { const it=(items||[]).find(x=>x.id===ID && !x.deleted); let h=null; try{ h=JSON.parse((it && it.history)||'null'); }catch(_){}
    return it && h && Array.isArray(h.rows) ? {data:h, item:it} : {data:{rows:SEED.map(r=>({...r})), log:[]}, item:null}; };
  // 하루치 예약 [{text(성명 · 비고), lines:[상품마다 인원], amt}] → 여행사별 합 (실적 있는 여행사만)
  function dayAgg(data, bookings, date){ const K=new Map(), find=matcher(date ? listOf(data, +String(date).slice(0,4)) : data.rows), by=new Map(), all={rows:0, n:0, amt:0}, sum=true;   // 인원은 상품 줄을 모두 더함 (2026-11-30 운영팀이 정함 · 전에는 data.ppl 로 「가장 큰 줄만」도 됐음)
    (bookings||[]).forEach(b=>{ if(!ns(b.text)) return; const n=pplOf(b.lines, sum), amt=+b.amt||0; all.rows++; all.n+=n; all.amt+=amt;
      const r=find(b.text); if(!r) return; const g=by.get(r.id) || {id:r.id, name:line1(r.name), rows:0, n:0, amt:0}; g.rows+=caseAdd(K.get(r.id) || K.set(r.id, {k:0, big:0}).get(r.id), n); g.n+=n; g.amt+=amt; by.set(r.id, g); });
    return {items:[...by.values()], all}; }
  // 그 날짜의 당일 누적을 적는다 (내용이 같으면 올리지 않음). 여행사 표가 아직 저장된 적이 없으면 처음 내용과 함께 저장
  let q=Promise.resolve();   // 오늘 · 내일 파일을 함께 넣어도 차례로 (동시에 받아 고치면 한쪽이 덮어씀)
  const saveDay = (date, bookings) => (q = q.then(()=>saveDayNow(date, bookings), ()=>saveDayNow(date, bookings)));
  async function saveDayNow(date, bookings){ const user=SY.user()||{}, j=await SY.list(), cur=fromItems(j.items), d=dayAgg(cur.data, bookings, date), today=SY.ymd(new Date());
    const next=JSON.parse(JSON.stringify(cur.data)), was=(next.daily||{})[date], same=o=>JSON.stringify({i:o.items, a:o.all});
    if(was && same(was)===same(d) && !(was.on<date && today>=date)) return false;
    const now=new Date().toISOString(); next.daily={...(next.daily||{}), [date]:{on:today, at:now, by:user.name||'', items:d.items, all:d.all}};
    if(!was) next.log=[...(next.log||[]), {at:now, by:user.name||'', what:`당일 누적 ${date}`}].slice(-200);
    const item={...(cur.item||{}), id:ID, callType:TYPE, saved:(cur.item && cur.item.saved)||now, takenBy:user.name||'', owner:'', summary:`${TYPE} ${next.rows.length}개 · 당일 누적 ${date}`.slice(0,120), history:JSON.stringify(next)};
    delete item.date; delete item.org;
    await SY.call({action:'put', item}); try{ SY.live.post({t:'put', item}); }catch(_){}
    return true; }
  // 기간의 당일 누적 합 → {items(여행사 모두 · 구분 · 비중), tot, all, months:[{ym, rows, n, amt, c:[신규선정, 선정유지]}], dates:[쌓인 날], pre(전날 받은 날 수)}
  function sumDaily(data, from, to){ const D=data.daily||{}, dates=Object.keys(D).filter(d=>d>=from && d<=to).sort(), all={rows:0, n:0, amt:0}, mon=new Map(); let pre=0;
    const by=new Map(listOf(data, +String(from).slice(0,4)).map(r=>[r.id, {id:r.id, name:line1(r.name), cat:catOf(r.cat), rows:0, n:0, amt:0}]));
    dates.forEach(d=>{ const e=D[d]; if(e.on && e.on<d) pre++; all.rows+=(e.all||{}).rows||0; all.n+=(e.all||{}).n||0; all.amt+=(e.all||{}).amt||0;
      const ym=d.slice(0,7), m=mon.get(ym) || {ym, rows:0, n:0, amt:0, c:CATS.map(()=>({n:0, amt:0}))}; mon.set(ym, m);
      (e.items||[]).forEach(x=>{ let g=by.get(x.id); if(!g){ g={id:x.id, name:x.name, cat:'', rows:0, n:0, amt:0}; by.set(x.id, g); }   // 표에서 지운 여행사도 쌓인 것은 그대로
        g.rows+=x.rows; g.n+=x.n; g.amt+=x.amt; { const ge=((g.m ||= {})[ym] ||= {n:0, amt:0}); ge.n+=x.n; ge.amt+=x.amt; } m.rows+=x.rows; m.n+=x.n; m.amt+=x.amt; const ci=CATS.indexOf(g.cat); if(ci>=0){ m.c[ci].n+=x.n; m.c[ci].amt+=x.amt; } }); });
    const items=[...by.values()], pn=shares(items.map(g=>g.n)), pa=shares(items.map(g=>g.amt));
    items.forEach((g,i)=>{ g.pn=pn[i]; g.pa=pa[i]; }); items.sort((a,b)=>(b.rows>0)-(a.rows>0) || b.n-a.n || b.amt-a.amt);
    return {items, tot:sum3(items), all, months:[...mon.values()].sort((a,b)=>a.ym.localeCompare(b.ym)), dates, pre}; }
  return {ID, TYPE, CATS, SEED, BASE_YEAR, ADDON_MAX, caseAdd, yearsOf, listYears, yearFor, listOf, catOf, ns, line1, aliasesOf, matcher, near, agencyLike, shares, sum3, pplOf, fromItems, dayAgg, saveDay, sumDaily};
})();
