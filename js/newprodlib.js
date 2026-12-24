// ===== 신규상품 등록 양식 (newprod.html) — 계산만 모은 파일 NP: 금액 · 할인 · 자동 문구 · 회차 · 날짜 판정 · 미리보기 값 · 교차검증 (화면 그리기는 js/newprod.js · 2026-12-24) =====
//  여기 함수는 화면(document)을 건드리지 않는다 — 자료 p(상품 하나)를 받아 값만 돌려줌. 규칙은 docs/화면/신규상품-등록-양식.md
const NP = (function(){
  const DAYS = ['월','화','수','목','금','토','일'];
  const FEE = {a:50000, s:45000, wa:69000, ws:62000};   // 관람료(면세) 기본값: 평일 성인 · 평일 학생 · 주말 성인 · 주말 학생
  const DISC = ['사전예약 5% 할인(관람, 식사 모두)', '할인적용 없음'];
  const blank = () => ({full:'', en:'', enT:false, enFor:'', comp:'', desc:'', reserve:true, days:'', min:'', max:'', team:'Y', disc:DISC[0],
    noSplit:false, fee:{...FEE}, feeOff:false, feeD:{t:'', v:''}, comps:[], bulk:{t:'', v:''}, price:'', priceT:false,
    opFrom:'', opTo:'', wd:[false,false,false,false,false,false,false], useFrom:'09:00', useTo:'18:00', last:'', meal:false, sess:[{from:'', to:''}],
    opDay:'', opDayT:false, place:'', mtitle:'식사 시간 및 장소', mbody:'', mbodyT:false, sched:[],
    postFromD:'', postFromT:'', postToD:'', postToT:'', chef:'N', notice:'', poster:null, chk:{}, ov:{}});
  // 저장된 것 + 빠진 칸은 기본값 (나중에 칸이 늘어도 예전 상품이 그대로 열림)
  const fill = p => { const b=blank(), o={...b, ...(p && typeof p==='object' ? p : {})};
    ['comps','sched','sess','wd'].forEach(k=>{ if(!Array.isArray(o[k])) o[k]=b[k]; }); if(!o.sess.length) o.sess=[{from:'', to:''}];
    ['fee','feeD','bulk','chk','ov'].forEach(k=>{ if(!o[k] || typeof o[k]!=='object') o[k]=b[k]; });
    return JSON.parse(JSON.stringify(o)); };

  // ---------- 숫자 · 시간 ----------
  const num = x => typeof x==='number' ? Math.max(0, Math.round(x)) : (Number(String(x==null ? '' : x).replace(/[^0-9]/g, '')) || 0);
  const pct = x => Math.min(10000, Math.max(0, Math.round((parseFloat(String(x==null ? '' : x).replace(/[^0-9.]/g, '')) || 0)*100)));   // 12.5 % → 1250 (소수 둘째 자리까지 · 정수로 셈)
  const com = n => Math.round(n).toLocaleString('ko-KR');
  const fmtT = x => { const d=String(x==null ? '' : x).replace(/\D/g, '').slice(0, 4); return d.length>2 ? d.slice(0,2)+':'+d.slice(2) : d; };   // 0930 → 09:30
  const okT = x => !x || (/^\d{2}:\d{2}$/.test(x) && +x.slice(0,2)<=24 && +x.slice(3)<=59 && x<='24:00');

  // ---------- 금액 ----------
  const cut = (amt, d) => { if(!amt || !d || !d.t) return amt;
    return d.t==='%' ? Math.round(amt*(10000-pct(d.v))/10000) : Math.max(0, amt-num(d.v)); };
  // 가격 구분 하나(k = a · s · wa · ws): 구성요소별 할인 → 일괄 할인(면세 · 과세 비율대로) → 1원 반올림 · 면세 + 과세 = 총 합계
  const calcOne = (p, k) => { const base = p.feeOff ? 0 : num(p.fee[k]); let taxBase=0, tax=0, fee=cut(base, p.feeD);
    p.comps.forEach(c=>{ const a=num((c.amt||{})[k]); taxBase+=a; tax+=cut(a, {t:c.t, v:c.v}); });
    const list=base+taxBase, sub=fee+tax; let tot=sub;
    if(sub && p.bulk.t){ tot=cut(sub, p.bulk); fee=Math.round(fee*tot/sub); tax=tot-fee; }
    return {list, disc:list-tot, fee, tax, tot}; };
  const calc = p => { const a=calcOne(p,'a'), wa=calcOne(p,'wa'); return {a, wa, s:p.noSplit ? a : calcOne(p,'s'), ws:p.noSplit ? wa : calcOne(p,'ws')}; };
  const groups = p => p.noSplit ? [['a','평일'],['wa','주말/공휴일']] : [['a','평일 성인'],['s','평일 학생'],['wa','주말·공휴일 성인'],['ws','주말·공휴일 학생']];
  const priceAuto = p => { const G=calc(p), L=[G.a.list ? `평일: ${com(G.a.tot)}원` : '', G.wa.list ? `주말: ${com(G.wa.tot)}원` : ''].filter(Boolean);
    return L.length ? L.join(' ')+(p.feeOff ? '' : ' (관람료 포함금액)') : ''; };   // 관람료 줄을 지운 상품에는 「관람료 포함금액」을 붙이지 않음
  const price = p => p.priceT ? p.price : priceAuto(p);

  // ---------- 회차 · 자동 문구 ----------
  const span = (x, sep) => x.from || x.to ? `${x.from||''}${sep||' ~ '}${x.to||''}`.trim() : '';
  const sessList = p => { const multi=p.sess.length>1; return p.sess.map((x,i)=>({n:i+1, tag:multi ? `${i+1}부 ` : '', from:x.from||'', to:x.to||''})).filter(x=>x.from || x.to); };
  const sessText = p => sessList(p).map(x=>x.tag+span(x)).join('\n');
  const mbody = p => p.mbodyT ? p.mbody : sessText(p);
  const wdRuns = wd => { const R=[]; wd.forEach((on,i)=>{ if(!on) return; const l=R[R.length-1]; if(l && l[1]===i-1) l[1]=i; else R.push([i,i]); });
    return R.map(([s,e])=> e-s>=2 ? DAYS[s]+'~'+DAYS[e] : e>s ? DAYS[s]+'·'+DAYS[e] : DAYS[s]).join(', '); };
  const opDayAuto = p => { const m=String(p.opTo||'').match(/^\d{4}-(\d{2})-(\d{2})$/), until=m ? `(${+m[1]}월 ${+m[2]}일까지)` : '';
    if(p.wd.every(Boolean)) return '매일'+until;
    return p.wd.some(Boolean) ? `매주 ${wdRuns(p.wd)}요일${until}` : span({from:p.opFrom, to:p.opTo}); };
  const opDay = p => p.opDayT ? p.opDay : opDayAuto(p);
  const everyDay = p => !p.wd.some(Boolean) || p.wd.every(Boolean);
  const wdText = (p, sep) => everyDay(p) ? '매일' : DAYS.filter((_,i)=>p.wd[i]).join(sep||'·');
  const post = p => ({from:[p.postFromD, p.postFromT].filter(Boolean).join(' '), to:[p.postToD, p.postToT].filter(Boolean).join(' ')});
  const schedText = p => p.sched.filter(x=>x.from || x.to || x.text).map(x=>[span(x,'~'), x.text||''].filter(Boolean).join(' ')).join('\n');

  // ---------- 날짜 ----------
  //  공휴일 이름표: 첫 화면 캘린더(js/portal/03-calendar.js CAL_HOLI_NM) · 공통 달력(js/common/08-ui-pickers.js CP_HOLI)은 주말과 겹친 날을 빼 두어(2027-02-07 설날 등) 이 화면은 주말 것까지 따로 가짐.
  //  해마다 세 곳에 같이 더한다 — 빠지면 tools/smoke-list.json 의 「공휴일 목록이 공통 달력과 맞음」 점검이 알려 줌. 관공서 공휴일 · 대체공휴일 기준
  const HOL = {'2026-01-01':'신정','2026-02-16':'설날 연휴','2026-02-17':'설날','2026-02-18':'설날 연휴','2026-03-01':'삼일절','2026-03-02':'대체공휴일(삼일절)','2026-05-01':'노동절','2026-05-05':'어린이날',
    '2026-05-24':'부처님오신날','2026-05-25':'대체공휴일(부처님오신날)','2026-06-03':'전국동시지방선거','2026-06-06':'현충일','2026-07-17':'제헌절','2026-08-15':'광복절','2026-08-17':'대체공휴일(광복절)',
    '2026-09-24':'추석 연휴','2026-09-25':'추석','2026-09-26':'추석 연휴','2026-10-03':'개천절','2026-10-05':'대체공휴일(개천절)','2026-10-09':'한글날','2026-12-25':'성탄절',
    '2027-01-01':'신정','2027-02-06':'설날 연휴','2027-02-07':'설날','2027-02-08':'설날 연휴','2027-02-09':'대체공휴일(설날)','2027-03-01':'삼일절','2027-05-01':'노동절','2027-05-03':'대체공휴일(노동절)',
    '2027-05-05':'어린이날','2027-05-13':'부처님오신날','2027-06-06':'현충일','2027-07-17':'제헌절','2027-07-19':'대체공휴일(제헌절)','2027-08-15':'광복절','2027-08-16':'대체공휴일(광복절)',
    '2027-09-14':'추석 연휴','2027-09-15':'추석','2027-09-16':'추석 연휴','2027-10-03':'개천절','2027-10-04':'대체공휴일(개천절)','2027-10-09':'한글날','2027-10-11':'대체공휴일(한글날)',
    '2027-12-25':'성탄절','2027-12-27':'대체공휴일(성탄절)'};
  const HOL_YEARS = new Set(Object.keys(HOL).map(d=>d.slice(0,4)));
  const holName = d => HOL[d] || (typeof syIsHoliday==='function' && syIsHoliday(d) ? '공휴일' : '');
  const TYPE = {wd:'평일 상품', we:'주말/공휴일 상품', off:'운영일 아님', closed:'휴관'}, ORDER = ['wd','we','off','closed'];
  const pad = n => String(n).padStart(2,'0');
  const okD = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d||''));
  const dow = d => new Date(d+'T00:00:00Z').getUTCDay();   // 0 = 일
  const next = d => { const x=new Date(d+'T00:00:00Z'); x.setUTCDate(x.getUTCDate()+1); return x.toISOString().slice(0,10); };
  const dispD = d => okD(d) ? `${d.replace(/-/g,'.')}(${'일월화수목금토'[dow(d)]})` : '';
  const ranged = p => okD(p.opFrom) && okD(p.opTo) && p.opFrom<=p.opTo;
  const isClosed = (d, closed) => HOL[d]==='설날' || HOL[d]==='추석' || !!(closed && closed.has(d));
  // 저절로 정해지는 것 (기간 안의 날만): 휴관(설날 · 추석 당일 · 첫 화면 캘린더 「휴관」) → 운영 요일 아님 → 토 · 일 · 공휴일 → 평일
  const autoType = (p, d, closed) => { if(isClosed(d, closed)) return 'closed'; const w=dow(d);
    if(!everyDay(p) && !p.wd[(w+6)%7]) return 'off'; return w===0 || w===6 || holName(d) ? 'we' : 'wd'; };
  const typeOf = (p, d, closed) => { if(!ranged(p) || d<p.opFrom || d>p.opTo) return ''; return TYPE[p.ov[d]] ? p.ov[d] : autoType(p, d, closed); };
  const edited = (p, d, closed) => !!TYPE[p.ov[d]] && p.ov[d]!==autoType(p, d, closed);
  // 날짜를 누르면: 다음 것으로 · 저절로 정해지는 것과 같아지면 「수정」을 지움 → 새 ov
  const cycle = (p, d, closed) => { const t=typeOf(p, d, closed); if(!t) return p.ov; const n=ORDER[(ORDER.indexOf(t)+1)%4], o={...p.ov}; if(n===autoType(p, d, closed)) delete o[d]; else o[d]=n; return o; };
  const MONTHS_MAX = 36;
  const months = p => { if(!ranged(p)) return []; const L=[]; let [y,m]=p.opFrom.split('-').map(Number); const end=p.opTo.slice(0,7);
    while(L.length<MONTHS_MAX && `${y}-${pad(m)}`<=end){ L.push(`${y}-${pad(m)}`); if(++m>12){ m=1; y++; } } return L; };
  const monthLab = ym => `${+ym.slice(0,4)}.${+ym.slice(5)}`;
  const monthCut = p => { if(!ranged(p)) return false; const L=months(p); return L.length===MONTHS_MAX && L[L.length-1]<p.opTo.slice(0,7); };
  const holMissing = p => { if(!ranged(p)) return []; const L=[]; for(let y=+p.opFrom.slice(0,4); y<=+p.opTo.slice(0,4) && L.length<50; y++) if(!HOL_YEARS.has(String(y))) L.push(y); return L; };   // 공휴일 자료가 없는 해
  const monthDays = ym => { const [y,m]=ym.split('-').map(Number), n=new Date(Date.UTC(y, m, 0)).getUTCDate(); return Array.from({length:n}, (_,i)=>`${ym}-${pad(i+1)}`); };
  const monthSum = (p, ym, closed) => { const S={wd:[], we:[], off:[], closed:[]}; monthDays(ym).forEach(d=>{ const t=typeOf(p, d, closed); if(t) S[t].push(+d.slice(8)); }); return S; };
  const hits = (p, closed) => { const C=[], H=[]; if(!ranged(p)) return {closed:C, hol:H}; const last=months(p).slice(-1)[0];
    for(let d=p.opFrom; d<=p.opTo && d.slice(0,7)<=last; d=next(d)){ if(!everyDay(p) && !p.wd[(dow(d)+6)%7]) continue; const t=typeOf(p, d, closed), h=holName(d);
      if(t==='closed') C.push(dispD(d)+(h ? ' '+h : '')); else if(t==='we' && h) H.push(dispD(d)+' '+h); } return {closed:C, hol:H}; };

  // ---------- 미리보기 값 (기존 화면 칸 이름 → 값) ----------
  const won = x => com(x)+'원';
  const useTime = p => ({from:p.useFrom, to:p.useTo});
  const LAB = {max:'1회 구매 최대인원', days:'예약가능기간(몇일전까지)', full:'상품명(Full)', short:'상품명(Short)', team:'관람/식사 인원편성', fullEn:'상품명(Full) - 영문', shortEn:'상품명(Short) - 영문', disc:'홈페이지예약할인',
    aTot:'성인 금액(면세+과세)', aFee:'성인(면세금액)', aTax:'성인(과세금액)', sTot:'학생 금액(면세+과세)', sFee:'학생(면세금액)', sTax:'학생(과세금액)', use:'이용 시간', last:'마지막입장시간', sess:'식사/이벤트 시간',
    chef:'1일전 쉐프에게 메시지 발송여부', place:'메시지(식사)-식사장소', notice:'메시지-공지사항'};
  // 상품 정보 화면: we = 주말/공휴일 · si = 몇째 회차(0부터)
  const prodVals = (p, we, si) => { const G=calc(p), A=we ? G.wa : G.a, S=we ? G.ws : G.s, x=p.sess[si]||{from:'', to:''}, m=(g, k)=>g.list ? com(g[k]) : '';
    return {max:p.max, days:p.days, full:p.full, short:p.full, team:p.team, fullEn:p.en, shortEn:p.en, disc:p.disc, aTot:m(A,'tot'), aFee:m(A,'fee'), aTax:m(A,'tax'), sTot:m(S,'tot'), sFee:m(S,'fee'), sTax:m(S,'tax'),
      use:span(useTime(p)), useFrom:p.useFrom, useTo:p.useTo, last:p.last, sess:span(x), sessFrom:x.from||'', sessTo:x.to||'', chef:p.chef, place:p.meal ? p.place : '', notice:p.notice, meal:p.meal ? '적용' : '미적용'}; };
  const prodName = (p, we, si) => `${we ? '주말/공휴일' : '평일'}${p.sess.length>1 ? ` · ${si+1}부` : ''} 상품`;
  const products = p => [false, true].flatMap(we=>p.sess.map((_, si)=>({we, si, name:prodName(p, we, si)})));
  const DLAB = {post:'게시일시(From~To)', name:'전시목록-이름', price:'전시목록-금액', desc:'전시목록-간략내용', opDay:'운영일', price2:'전시내용-가격(단일가격-직접입력)', mtitle:'전시내용-식사시간/장소 타이틀', mbody:'전시내용-식사시간/장소 내용', min:'최소예약인원', comp:'상품구성'};
  const showVals = p => { const t=post(p); return {post:span(t), postFrom:t.from, postTo:t.to, name:p.full, price:price(p), desc:p.desc, opDay:opDay(p), price2:price(p), mtitle:p.mtitle, mbody:mbody(p), min:p.min, comp:p.comp, reserve:p.reserve ? '사용' : '미사용'}; };
  // 비어 있는 필수 칸
  const missing = p => [[p.full,'상품명(국문)'],[p.en,'상품명(영문)'],[p.max,'1회 구매 최대인원'],...(p.feeOff ? [] : [[groups(p).every(([k])=>num(p.fee[k])>0),'관람료']]),[price(p),'화면 표시 가격'],[p.mtitle,'식사/프로그램 시간 및 장소 타이틀'],[mbody(p),'식사/프로그램 시간 및 장소 내용']]
    .filter(([v])=>v===true ? false : !String(v||'').trim()).map(([,n])=>n);

  // ---------- 포스터 검수 ----------
  //  체크 = 그때 본 값(글자)을 저장 → 나중에 양식 값이 바뀌면 그 항목의 체크는 저절로 풀림
  const posterItems = (p, closed) => { const G=calc(p), H=hits(p, closed), line=(a,s)=>p.noSplit ? won(a.tot) : `성인 ${won(a.tot)} / 학생 ${won(s.tot)}`;
    const L=[
      {k:'name', t:'상품명', v:p.full},
      {k:'period', t:'운영기간', v:p.opFrom || p.opTo ? `${dispD(p.opFrom)} ~ ${dispD(p.opTo)}`.trim() : '', n:H.closed.length ? `기간 중 휴관: ${H.closed.join(', ')} — 포스터에 휴관 표기가 있는지 확인해 주세요.` : ''},
      {k:'days', t:'운영요일', v:everyDay(p) ? '매일' : '매주 '+wdText(p, ', ')},
      {k:'time', t:'운영시간', v:[span(useTime(p)) ? '입/퇴장 '+span(useTime(p)) : '', sessText(p)].filter(Boolean).join('\n'), n:p.sess.length>1 ? '포스터의 ‘1회·2회’와 양식의 ‘1부·2부’는 같은 회차입니다.' : ''},
      {k:'detail', t:'상세내용', v:[G.a.list ? '평일 '+line(G.a, G.s) : '', G.wa.list ? '주말·공휴일 '+line(G.wa, G.ws) : '', p.meal && p.place ? '장소: '+p.place : '', p.mbodyT ? p.mbody : '', p.desc].filter(Boolean).join('\n'), n:H.hol.length ? `공휴일 요금 적용일: ${H.hol.join(', ')}` : ''}];
    if(schedText(p)) L.push({k:'sched', t:'일정표', v:schedText(p)});
    return L.map(x=>({...x, sig:x.v+'|'+(x.n||''), on:p.chk[x.k]===x.v+'|'+(x.n||'')})); };

  // ---------- 최종 교차검증 ----------
  const same = x => String(x==null ? '' : x).replace(/(\d)T(\d)/g, '$1$2').replace(/[\s,~～∼〜\-–—−원]/g, '').toLowerCase();   // 띄어쓰기 · 쉼표 · 「원」 · 물결표 · 붙임표는 같은 값
  const lab = t => String(t).replace(/\(팀제한[^)]*\)/, '').replace(/자동계산/g, '').replace(/\*/g, '').replace(/\s+/g, '').toLowerCase();
  const OTHER = ['상품구분','부가세(복함과세임)','부가세(복합과세임)','상품코드','우선순위','식사여부','비고','표시색상','방문자정보 필수 수집','메시지 - 발송 시 카테고리','메시지(식사)-식사장소(영문)','메시지(식사)-식사장소에 따른 이용 안내','메시지-공지사항(영문)',
    '진열타입','사용여부','표시순서','전시분류','전시목록-전시일정','전시내용-가격(관람,식사)','전시내용-식사이미지','예약기능 사용 여부','예약기능 사용 대체 멘트','판매경로','판매(외부)URL'];
  const LMAP = new Map([...Object.values(LAB), ...Object.values(DLAB), ...OTHER].map(l=>[lab(l), l]));
  const NOISE = new Set(['식사메뉴버튼표시', '※입력시그뒤문단은연하게표시됨', '※입력시그뒤문단은연하게표시됩니다.']);   // 칸 아래에 늘 붙어 있는 화면 글 (값이 아님)
  // 붙여 넣은 글 → 화면마다 {type:'prod'|'show', f:{칸 이름:값}} — 「상품구분」 = 상품 하나 · 「진열타입」 = 전시 화면 하나
  const split = text => { const B=[]; let cur=null, f=null;
    String(text||'').split(/[\r\n\t]+/).map(x=>x.trim()).filter(Boolean).forEach(line=>{ const k=lab(line);
      if(k==='상품구분' || k==='진열타입'){ cur={type:k==='상품구분' ? 'prod' : 'show', f:{}}; B.push(cur); f=LMAP.get(k); cur.f[f]=''; return; }
      if(!cur) return;
      if(LMAP.has(k)){ f=LMAP.get(k); if(cur.f[f]===undefined) cur.f[f]=''; return; }
      if(NOISE.has(k)) return;
      if(f) cur.f[f] = cur.f[f] ? cur.f[f]+'\n'+line : line; });
    return B; };
  const compare = (L, vals, f) => Object.entries(L).map(([k, name])=>{ const e=String(vals[k]||''), a=f[name];
    return {name, exp:e, act:a===undefined ? '' : a, st:a===undefined ? 'none' : same(e)===same(a) ? 'ok' : !same(a) ? 'miss' : 'bad'}; });
  const verify = (p, text) => { const B=split(text), P=products(p).map(x=>({...x, vals:prodVals(p, x.we, x.si)})), used={}, sum={ok:0, bad:0, miss:0, none:0}, warn=[]; let n1=0, n2=0, any=false;
    const out=B.map(b=>{ let rows, title;
      any = any || Object.entries(b.f).some(([k,v])=>v && k!=='상품구분' && k!=='진열타입');
      if(b.type==='prod'){ n1++; let best=null;   // 가장 잘 맞는 상품 · 점수가 같으면 아직 짝이 없는 상품으로 (평일 · 주말 값이 똑같은 상품이 겹친 것으로 잡히지 않게)
        P.forEach((x,i)=>{ const r=compare(LAB, x.vals, b.f), s=r.filter(y=>y.st==='ok').length; if(!best || s>best.s || (s===best.s && used[best.i] && !used[i])) best={s, r, i}; });
        rows=best.r; used[best.i]=(used[best.i]||0)+1; title=`상품 정보 ${n1} → ${P[best.i].name}`; }
      else { n2++; rows=compare(DLAB, showVals(p), b.f); title='전시 기본 사항'+(n2>1 ? ` ${n2}` : ''); }
      rows.forEach(r=>{ sum[r.st]++; }); return {title, rows, bad:rows.filter(r=>r.st!=='ok').length}; });
    if(!B.length) warn.push('‘상품구분’이나 ‘진열타입’으로 시작하는 화면을 찾지 못했습니다. 등록 화면 전체를 복사해 붙여 넣어 주세요.');
    else { if(!any) warn.push('항목 이름만 있고 값이 없습니다. 입력칸 안의 값은 화면을 드래그해 복사하면 따라오지 않습니다.');
      if(n1<P.length) warn.push(`상품 정보 화면이 모자랍니다: ${n1}개를 붙여 넣었고 ${P.length}개(${P.map(x=>x.name).join(', ')})가 필요합니다.`);
      else if(n1>P.length) warn.push(`상품 정보 화면이 더 많습니다: ${n1}개를 붙여 넣었고 양식 기준은 ${P.length}개입니다.`);
      const dup=Object.keys(used).filter(i=>used[i]>1).map(i=>P[i].name); if(dup.length) warn.push(`두 화면 이상이 같은 상품(${dup.join(', ')})으로 잡혔습니다. 금액이나 식사/이벤트 시간이 잘못 들어간 상품이 없는지 확인해 주세요.`);
      if(!n2) warn.push('전시 기본 사항 화면(진열타입으로 시작)이 없습니다.'); }
    return {blocks:out, sum, warn}; };

  // ---------- 같은 상품을 동시에 고쳤을 때: 내가 연 뒤의 바탕(base) · 내 것 · 서버의 최신(theirs)을 칸마다 합침 → {p, clash:[겹친 칸]} ----------
  const flat = v => Array.isArray(v) ? v.map(flat) : v && typeof v==="object" ? Object.keys(v).sort().map(k=>[k, flat(v[k])]) : v;   // 칸 순서가 달라도 같은 값
  const eq = (a, b) => JSON.stringify(flat(a))===JSON.stringify(flat(b));
  const FN = {full:'상품명(국문)', en:'상품명(영문)', comp:'상품구성', desc:'상품 설명', reserve:'예약기능 사용 여부', days:'예약가능기간', min:'최소 예약인원', max:'1회 구매 최대인원', team:'관람/식사 인원편성', disc:'홈페이지 예약할인', noSplit:'성인/학생 구분 없음',
    fee:'관람료', feeOff:'관람료 줄', feeD:'관람료 할인', comps:'과세 구성요소', bulk:'일괄 할인', price:'화면 표시 가격', opFrom:'운영 기간', opTo:'운영 기간', wd:'운영 요일', useFrom:'입/퇴장 시간', useTo:'입/퇴장 시간', last:'마지막 입장시간', meal:'식사여부',
    sess:'식사(프로그램) 시간', opDay:'운영일', place:'식사장소', mtitle:'시간 및 장소 타이틀', mbody:'시간 및 장소 내용', sched:'전체 일정표', postFromD:'게시일시', postFromT:'게시일시', postToD:'게시일시', postToT:'게시일시', chef:'쉐프 메시지', notice:'공지사항', poster:'포스터', chk:'포스터 검수', ov:'캘린더 바꾼 날'};
  const PAIR = {enT:'en', enFor:'en', priceT:'price', opDayT:'opDay', mbodyT:'mbody'};   // 「직접수정함」 표시는 그 글과 한 묶음
  const fname = k => FN[PAIR[k]||k] || k;
  const changed = (a, b) => [...new Set(Object.keys(blank()).filter(k=>!eq(a[k], b[k])).map(fname))];
  const merge = (base, mine, theirs) => { const p=fill(theirs), clash=new Set();
    const units={}; Object.keys(blank()).forEach(k=>{ (units[PAIR[k]||k] ||= []).push(k); });
    Object.values(units).forEach(ks=>{ const my=ks.some(k=>!eq(base[k], mine[k])), th=ks.some(k=>!eq(base[k], theirs[k])); if(!my) return;
      if(th && ks.length===1 && ['fee','chk','ov'].includes(ks[0])){ const k=ks[0], o={...theirs[k]};   // 칸 여럿이 든 묶음은 그 안에서 다시 칸마다
        new Set([...Object.keys(base[k]), ...Object.keys(mine[k])]).forEach(x=>{ if(eq(base[k][x], mine[k][x])) return; if(!eq(base[k][x], theirs[k][x]) && !eq(mine[k][x], theirs[k][x])) clash.add(fname(k)); if(mine[k][x]===undefined) delete o[x]; else o[x]=mine[k][x]; });
        p[k]=o; return; }
      if(th && ks.some(k=>!eq(mine[k], theirs[k]))) clash.add(fname(ks[0]));
      ks.forEach(k=>{ p[k]=JSON.parse(JSON.stringify(mine[k])); }); });
    const pid = x => (x.poster||{}).id||'', src = pid(mine)!==pid(base) ? mine : pid(theirs)!==pid(base) ? theirs : null;   // 포스터가 바뀌었으면 검수 체크는 그 포스터를 올린 쪽 것만
    if(src){ p.chk=JSON.parse(JSON.stringify(src.chk)); clash.delete(FN.chk); }
    return {p, clash:[...clash]}; };
  // 복사: 양식만 (포스터 · 검수 체크 · 캘린더에서 바꾼 날은 새 상품에서 새로)
  const clone = p => ({...fill(p), full:p.full ? p.full+' (복사)' : '', poster:null, chk:{}, ov:{}});

  return Object.freeze({DAYS, FEE, DISC, blank, fill, num, pct, com, fmtT, okT, calc, groups, priceAuto, price, sessList, sessText, mbody, wdRuns, opDayAuto, opDay, wdText, post, schedText, span,
    HOL, holName, TYPE, okD, dow, dispD, ranged, autoType, typeOf, edited, cycle, months, monthLab, monthCut, holMissing, monthDays, monthSum, hits,
    prodVals, prodName, products, showVals, missing, posterItems, verify, eq, changed, merge, clone});
})();
