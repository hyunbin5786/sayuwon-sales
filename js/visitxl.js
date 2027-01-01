// ===== 전산 방문자내역 엑셀(HTML 표 모양의 .xls) 읽기 — 다음날 준비(prep.html · js/prep.js) · 예약 현황 공유(status.html · js/status.js) 공통 (2026-12-17 리팩토링으로 두 벌을 하나로) =====
// 표를 찾고 · 두 줄 머리(어른 · 학생처럼 합친 칸 → 「윗칸·아랫칸」)로 열 이름을 만들고 · 예약 줄을 고르고 · 제목의 날짜를 읽는 것까지만 이 파일에 둔다
//  화면마다 찾는 열 · 줄에서 꺼내는 것(인원 · 금액 · 비고 …) · 결과를 쓰는 법은 그 화면에 그대로 (VisitXL.read 의 ix · each 로 꺼냄)
//  - VisitXL.lines(td) — 한 칸에 <br> 로 나뉜 여러 줄(상품마다) → 글자 배열
//  - VisitXL.read(text) → {doc, cols, ix(정규식) → 열 번호, date: 제목 · 표 위 글의 「2026년 3월 5일」 → 'YYYY-MM-DD' (없으면 ''), each(이름 열, (tds, 성명, 줄 번호) => …)}
//    each 는 칸 수가 모자란 줄 · 성명 · 연락처 · 프로그램(상품)이 모두 빈 줄을 건너뜀(성명만 비면 「(성명 없음) 연락처 뒤 네 자리」 · 2026-12-24 / 성명 · 연락처 모두 비면 「(성명 없음) 예약 월-일 시:분」 · 2027-01-03) · 줄 번호는 머리줄 다음부터 센 것(건너뛴 줄도 셈 — 다음날 준비의 줄 id 'x'+번호)
//  협업 여행사 집계(js/agency.js 의 readSheet)는 엑셀 읽기 도구(XLSX)로 어떤 표든 읽고 칸을 사람이 고르는 방식이라 따로 둔다
window.VisitXL = (function(){
  const lines = td => td ? td.innerHTML.split(/<br\s*\/?>/i).map(h=>{ const d=document.createElement('div'); d.innerHTML=h; return d.textContent.replace(/\s+/g,' ').trim(); }).filter((s,i,a)=>s!=='' || i<a.length-1) : [];
  function read(text){
    const doc=new DOMParser().parseFromString(text, 'text/html'), trs=[...doc.querySelectorAll('tr')];
    const hi=trs.findIndex(tr=>/성명/.test(tr.textContent) && /연락처/.test(tr.textContent)); if(hi<0) throw new Error('방문자내역 표(성명 · 연락처 열)를 찾지 못했습니다.');
    const cols=[], sub=[...(trs[hi+1]||{children:[]}).children].map(td=>td.textContent.trim()); let si=0;
    [...trs[hi].children].forEach(td=>{ const n=+td.getAttribute('colspan')||1, h=td.textContent.replace(/\s/g,''); if(n>1) for(let i=0;i<n;i++) cols.push(h+'·'+(sub[si++]||i)); else cols.push(h); });
    const ix = re => cols.findIndex(c=>re.test(c));
    const title=(doc.querySelector('title')||{}).textContent||'', head=trs.slice(0,hi).map(t=>t.textContent).join(' ');
    const dm=(title+' '+head).match(/(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일/);
    const date = dm ? `${dm[1]}-${dm[2].padStart(2,'0')}-${dm[3].padStart(2,'0')}` : '';
    //  성명이 빈 예약 (2026-12-24 · 전산에 성명 없이 연락처만 있는 예약이 줄째 빠져 오전입장이 2명 모자랐음): 연락처가 있으면 「(성명 없음) 뒤 네 자리」 로 셈 · 성명도 연락처도 없는 줄만 건너뜀
    //  성명도 연락처도 빈 예약 (2027-01-03 · 전산에 성명 · 연락처 없이 상품 · 인원만 있는 예약이 줄째 빠져 그날 오전입장이 0명으로 나왔음): 프로그램(상품) 칸이 있으면 「(성명 없음) 예약 월-일 시:분」(예약일시 · 없으면 「(성명 없음) 1」 · 2 … 차례) 로 셈 · 상품도 없는 줄만 건너뜀
    const pc=ix(/^연락처/), gc=ix(/^프로그램/), bc=ix(/^예약일시/), txt=(tds,c)=>String(c>=0 && tds[c] ? tds[c].textContent : '').replace(/\s+/g,' ').trim();
    const noName = (tds,seq) => { const d=txt(tds,pc).replace(/\D/g,''); if(d.length>=4) return `(성명 없음) ${d.slice(-4)}`;
      if(!txt(tds,gc)) return ''; const bm=txt(tds,bc).match(/\d{4}-(\d{2}-\d{2})\s+(\d{1,2}:\d{2})/); return bm ? `(성명 없음) 예약 ${bm[1]} ${bm[2]}` : `(성명 없음) ${seq()}`; };
    const each = (nameCol, fn) => { let nn=0; const seq=()=>++nn; trs.slice(hi+1).forEach((tr,i)=>{ const tds=[...tr.children]; if(tds.length<cols.length-2 || !tds[nameCol]) return; const name=tds[nameCol].textContent.trim() || noName(tds, seq); if(!name) return; fn(tds, name, i); }); };
    return {doc, cols, ix, date, each};
  }
  // ---------- 올데이 패키지 묻기 (2026-12-19 운영팀 「윈터 올데이 패키지 고객은 특이사항에 적혀 있음 · 늘 인식하지 말고 넣을지 팝업으로 물어보는 형태」) ----------
  //  엑셀 비고(특이사항) 칸에 「올데이」 가 적힌 예약 = 묻는 줄 · 「넣기」 = 이 엑셀에서만 그 예약을 올데이 패키지 고객으로 셈 (세던 상품 줄에서는 빠지고 올데이 패키지 줄로 · 인원은 세던 인원 그대로)
  //  잡을 낱말은 여기 한 곳(AD_RE) — 「올데이」 만(띄어쓰기 · 「올데이PKG」 포함). 영어 all day 는 다른 안내 글에 섞여 잘못 잡기 쉬워 뺌
  //  묻지 않는 줄: 품목 목록을 못 읽음 · 세는 상품(관람 · 관람+식사 …)이 없음(0명 · 취소 · 중복 — 0명 묻기 규칙 그대로) · 세는 상품이 이미 올데이 패키지
  //  올데이 패키지 상품 = 품목관리에서 이름에 「올데이」 가 든 세는 품목(평일 · 주말/공휴일이 같은 것 먼저) · 없으면 「(관람, 올데이 패키지)」(관람+식사처럼 셈 · AD_NAME)
  //  화면마다 답을 두는 곳: 다음날 준비 = state.ask[줄 id+'ad'] · 예약 현황 공유 = day.ask[열쇠] (0명 묻기와 같은 곳 · 같은 창 VisitXL.ask)
  const AD_RE=/올\s*데이/, AD_NAME='올데이 패키지', nsp=s=>String(s||'').replace(/\s/g,'');
  const preOf = p => (String(p||'').trim().match(/^(평일|주말\/공휴일|주말|공휴일)/)||[])[1]||'';
  const adVirtual = p => new RegExp('^(평일|주말/공휴일|주말|공휴일)?\\(관람,'+nsp(AD_NAME)+'\\)$').test(nsp(p));   // 품목관리에 올데이 패키지가 없을 때 쓰는 이름
  const adCounted = p => AD_RE.test(p) && (adVirtual(p) || SY_KIND.counts(p));
  const adNote = note => { const s=String(note||''); if(!AD_RE.test(s)) return ''; const seg=(s.split(/\*+|\s\/\s|\n/).map(t=>t.trim()).find(t=>AD_RE.test(t))||'').replace(/\s+/g,' ');
    return seg.length>32 ? seg.slice(0,31)+'…' : seg; };   // 묻는 창에 보일 특이사항 조각
  function adTarget(items){
    const pre=(items||[]).map(i=>preOf(i.p)).find(Boolean)||'', L=SY_KIND.list().filter(x=>AD_RE.test(x.n) && SY_KIND.counts(x.n));
    const hit=L.find(x=>preOf(x.n)===pre) || L.find(x=>!preOf(x.n)) || L[0];
    return hit ? hit.n : `${pre}(관람, ${AD_NAME})`; }
  //  allday(줄) → 묻는 줄이면 {snip, from, to, items, n} · 아니면 null
  //   from = 빠질 상품(세던 것) · to = 올데이 패키지 한 줄 · items = 「넣기」 뒤 그 예약의 상품(세지 않던 상품은 그대로) · n = 인원
  function allday(x){
    if(!x || !SY_KIND.ready()) return null; const snip=adNote(x.note); if(!snip) return null;
    const I=(x.items||[]).filter(i=>i && i.p), from=I.filter(i=>+i.n>0 && SY_KIND.counts(i.p)); if(!from.length || I.some(i=>+i.n>0 && adCounted(i.p))) return null;
    const n=from.reduce((a,i)=>a+(+i.n||0),0), to=[{p:adTarget(I), n}];
    return {snip, from:from.map(i=>({p:i.p, n:+i.n||0})), to, items:[...I.filter(i=>!from.includes(i)).map(i=>({p:i.p, n:+i.n||0})), ...to], n}; }
  const adLine = a => `특이사항: ${a.snip} → ${AD_NAME}로`;   // 묻는 창의 작은 글
  // ---------- 관람 + 패키지가 함께 잡힌 예약 묻기 (2026-12-25 운영팀 「관람+식사 · 관람+프로그램은 이미 관람이 든 품목 · 실수로 관람과 같이 예약돼 관람에 인원이 세진 경우 · 둘 다 인원이 있는 경우는 확인 · 고칠 수 있게 · 제안은 금액으로」) ----------
  //  묻는 예약 = 품목관리 구분 「관람」 상품 줄에 인원이 있고, 같은 예약에 구분 「관람+식사」 · 「관람+프로그램」(패키지) 상품 줄도 있는 것 (패키지 인원이 0 이어도)
  //  실제 예약 금액 = 금액(결제) 열의 합 + 「기타할인」 을 뺀 할인액의 합 — 관람권사용 = 예전에 낸 돈 · 사전예약 · 할인코드 같은 할인 = 값을 깎아 준 것 → 더해 정가로 / 기타할인 = 그만큼은 예약되지 않은 것(겹친 줄을 지운 것 등)
  //   할인 이름 · 할인액은 엑셀에서 같은 줄 순서끼리 짝 (상품 줄과는 맞지 않을 수 있음)
  //  제안 = 패키지 ○명 × 품목관리 패키지 가격 + 관람만 ○명 × 품목관리 관람 가격 = 실제 예약 금액 이 딱 하나로 맞는 인원(학생은 학생 가격)
  //   못 맞추면(패키지 · 관람 줄이 여럿 · 추가결제가 있음 · 금액 정보 없음 · 품목관리에 가격 없음 · 학생 가격 없음 · 맞는 인원이 없거나 여럿) 지어내지 않고 인원 칸으로:
  //   패키지가 0명이면 관람 인원을 패키지로 · 아니면 패키지 그대로 · 관람만 = 관람 − 패키지 (같은 사람은 한 번만)
  //  meal(줄) → 묻는 줄이면 {lines:[{i:상품 줄 번호, p, n:엑셀 인원, pk:패키지인가}], sug:[제안 인원 줄마다], fit:금액으로 맞췄나, why:못 맞춘 까닭, mo:{paid, plus:[[할인 이름, 값]], booked, pr:[줄마다 품목관리 1인 가격]}} · 아니면 null
  //  줄(x)에 x.mx = 엑셀 금액 {amt:결제 합, add:추가결제 합, disc:[[이름, 값]], a:[어른 줄마다], s:[학생 줄마다]} 가 있어야 금액으로 봄 (readMoney 가 만듦 · 예전에 저장된 날짜는 없음 → 인원 칸으로)
  //  답 = 화면이 둠(예약 현황 공유 day.ask[열쇠+'|ml'] · 다음날 준비 state.ask[줄 id+'ml']) = 줄마다 인원 배열 · 답이 없으면 제안대로 셈 · 창 = ask() 의 ml 줄
  const pkgK = k => k==='package' || k==='vprog';
  const shortP = p => { const s=String(p||'').replace(/^\s*네이버\s*/,'').replace(/^(평일|주말\/공휴일|주말|공휴일)\s*/,'').trim(), m=s.match(/^\(관람,\s*(.+)\)$/); return m ? m[1].trim() : s; };
  const numOf = s => { const m=String(s||'').replace(/,/g,'').match(/-?\d+/); return m ? +m[0] : 0; };
  function readMoney(V, tds, cellLines){   // 엑셀 한 줄의 금액 칸 → x.mx (화면의 parse 가 부름)
    const ix=V.ix, C={ amt:ix(/^금액$/), add:ix(/^추가결제/), dn:ix(/^할인$/), dv:ix(/^할인액/), a:ix(/어른/), s:ix(/학생/) }; if(C.amt<0 || C.dv<0) return null;
    const L = c => c>=0 ? cellLines(tds[c]) : [], dn=L(C.dn), dv=L(C.dv).map(numOf);
    return { amt:L(C.amt).reduce((t,v)=>t+numOf(v),0), add:L(C.add).reduce((t,v)=>t+Math.abs(numOf(v)),0), disc:dv.map((v,k)=>[String(dn[k]||'').trim(), v]).filter(d=>d[1]),
      a:L(C.a).map(numOf), s:L(C.s).map(numOf) }; }
  function meal(x){
    if(!x || !SY_KIND.ready()) return null;
    const I=(x.items||[]).map((it,i)=>({i, p:it && it.p, n:+(it && it.n)||0, k:it && it.p ? SY_KIND.of(it.p) : undefined})).filter(o=>o.p);
    const P=I.filter(o=>pkgK(o.k)), V=I.filter(o=>o.k==='view'); if(!P.length || !V.some(o=>o.n>0)) return null;
    const L=[...P, ...V], m=x.mx, sum=A=>A.reduce((t,o)=>t+o.n,0), pn=sum(P), vn=sum(V);
    const pr=L.map(o=>SY_KIND.price(o.p)), mo=m ? (()=>{ const plus=(m.disc||[]).filter(d=>!/기타\s*할인/.test(d[0])); return {paid:+m.amt||0, plus, booked:(+m.amt||0)+plus.reduce((t,d)=>t+d[1],0)}; })() : null;
    let why='', fit=null;
    if(!m) why='엑셀에 금액 정보 없음'; else if(P.length>1 || V.length>1) why='패키지나 관람 상품이 여럿'; else if(m.add) why='추가결제가 있음';
    else if(!pr[0] || !pr[1] || pr[0].a==null || pr[1].a==null) why='품목관리에 가격 없음';
    else {
      const S=L.reduce((t,o)=>t+((m.s||[])[o.i]||0),0), pp=pr[0], vp=pr[1];
      if(S>0 && (pp.s==null || vp.s==null)) why='품목관리에 학생 가격 없음';
      else { const M=Math.min(S>0 ? 30 : 200, Math.max(1, pn+vn)), sm=S>0 ? M : 0, hit=[];
        for(let pa=0; pa<=M; pa++) for(let ps=0; ps<=sm; ps++) for(let va=0; va<=M; va++) for(let vs=0; vs<=sm; vs++){
          if(pa+ps+va+vs && pa*pp.a+ps*(pp.s||0)+va*vp.a+vs*(vp.s||0)===mo.booked){ hit.push([pa+ps, va+vs]); if(hit.length>1) break; } }
        if(hit.length===1) fit=hit[0]; else why = hit.length ? '맞는 인원이 여럿' : '금액이 품목관리 가격과 맞지 않음'; } }
    let sug;
    if(fit) sug=fit;
    else if(!pn){ sug=L.map(()=>0); sug[0]=vn; }
    else { let left=pn; sug=L.map(o=>{ if(P.includes(o)) return o.n; const v=Math.max(0, o.n-left); left=Math.max(0, left-o.n); return v; }); }
    return {lines:L.map(o=>({i:o.i, p:o.p, n:o.n, pk:P.includes(o)})), sug, fit:!!fit, why, mo, pr:pr.map(q=>q && q.a!=null ? q.a : null)};
  }
  //  고른 인원(답 · 없으면 제안)을 그 예약의 상품 줄에 입힘 → 새 items (원래 items 는 그대로)
  const mealItems = (x, ml, ans) => { const c=Array.isArray(ans) && ans.length===ml.lines.length ? ans : ml.sug, I=(x.items||[]).map(it=>({...it}));
    ml.lines.forEach((l,k)=>{ if(I[l.i]) I[l.i].n=Math.max(0, +c[k]||0); }); return I; };
  const won = v => (+v||0).toLocaleString('ko-KR');
  const shortV = p => shortP(p).replace(/\(09:00~18:00\)/,' 오전').replace(/\(13:00~18:00\)/,' 오후');   // 묻는 창의 짧은 상품 이름 (관람 시간대 = 오전 · 오후)
  // ---------- 0명이 될 예약 묻기 (2026-12-17 운영팀 「고치지 말고 물어보는 걸로 · 사용자가 판단」) ----------
  //  인원이 있는데 품목관리 구분이 관람 · 관람+식사 · 관람+프로그램인 상품이 없어 0명으로 셀 예약(예: 법진스님 스페셜 차회)을 줄마다 묻는 창
  //  ask(list) · list = [{name, prod, n, on, ad, ml}] (on = 지난 답 true · false · 없으면 아직 · ad = 올데이 패키지 묻는 줄 — 줄이 모두 ad 면 창 제목이 「올데이 패키지로 넣을까요?」
//   · ml = meal() 결과 — 관람 + 패키지 인원 칸 줄 · 그 줄의 on = 지난 답(인원 배열) · 그 줄의 답 = 「확인」 때 칸의 인원 배열) → Promise: 줄마다 true · false · null(안 고름) · 인원 배열 · × · Esc 면 null
  //  답을 어디에 두는지는 화면이 정함(다음날 준비 = 그날 state.ask · 예약 현황 공유 = 그 날짜 day.ask) · 모양 = 창 .pmodal .panel(css/prep.css) + 세그먼트 .sy-seg(css/menu.css)
  function ask(list){
    return new Promise(done=>{
      const esc=SY.esc, ans=list.map(x=>x.ml ? null : x.on===true ? true : x.on===false ? false : null), seg=list.some(x=>!x.ml);
      const same=(a,ml)=>Array.isArray(a) && a.length===ml.lines.length, md=list.map(x=>!x.ml || !same(x.on, x.ml) ? null : x.on.every((n,k)=>+n===x.ml.lines[k].n) ? 'raw' : 'ok');   // 관람 + 패키지 줄마다 고른 것: ok = 추천대로(셀 인원) · raw = 엑셀대로 · null = 아직 (2026-12-25 운영팀 「넣기 · 빼기처럼 각각 결정」)
      const mix = seg && list.some(x=>x.ml), segT = list.filter(x=>!x.ml).every(x=>x.ad) ? '올데이 패키지로 넣을까요?' : '인원에 넣을까요?';   // 두 가지가 같은 날 함께 = 묶음 둘 · 묶음마다 「모두 …」 (2026-12-25 운영팀)
      const ttl = mix ? '인원 확인' : list.every(x=>x.ad) ? '올데이 패키지로 넣을까요?' : list.every(x=>x.ml) ? '관람 + 패키지 예약 인원 확인' : '이 예약, 인원에 넣을까요?';
      const mlRow = (x,i) => { const ml=x.ml, cur=Array.isArray(x.on) && x.on.length===ml.lines.length ? x.on : ml.sug;   // 1열 = 엑셀 그대로 · 2열 = 셀 인원 (2026-12-25 운영팀 「가독성 좋게 · 정보는 더 적게」)
        return `<li class="vx-ml"><div class="vx-mlh"><b>${esc(x.name)}</b>${x.pre ? `<em>${esc(x.pre)}</em>` : ''}<div class="sy-seg" role="group" aria-label="${esc(x.name)} 인원 정하기"><button type="button" data-i="${i}" data-m="ok" aria-pressed="${md[i]==='ok'}">추천대로</button><button type="button" data-i="${i}" data-m="raw" aria-pressed="${md[i]==='raw'}">엑셀대로</button></div></div>`
          + `<div class="vx-mlg" data-i="${i}"><span class="vx-mlc">엑셀</span><span class="vx-mlc">셀 인원</span>${ml.lines.map((l,k)=>`<span class="vx-mlx">${esc(shortV(l.p))} <b>${l.n}명</b></span><label><input type="number" min="0" step="1" inputmode="numeric" data-k="${k}" value="${Math.max(0, +cur[k]||0)}"${Math.max(0, +cur[k]||0)!==l.n ? ' class="chg"' : ''} data-ex="${l.n}" aria-label="${esc(shortV(l.p))} 인원"><span>명</span></label>`).join('')}</div>`
          + (ml.fit ? '' : `<small class="vx-warn">금액으로 판단 못 함 · ${esc(ml.why)}</small>`) + `</li>`; };
      const segRow = (x,i) => `<li><div class="vx-who"><b>${esc(x.name)}</b><em>${+x.n||0}명</em><small>${esc(x.prod)}</small></div><div class="sy-seg" role="group" aria-label="${esc(x.name)} 인원에 넣기"><button type="button" data-i="${i}" data-v="1" aria-pressed="${ans[i]===true}">넣기</button><button type="button" data-i="${i}" data-v="0" aria-pressed="${ans[i]===false}">빼기</button></div></li>`;
      const segAll = '<button type="button" class="btn" data-all="1">모두 넣기</button><button type="button" class="btn" data-all="0">모두 빼기</button>', mlAll = '<button type="button" class="btn" data-mall="ok">모두 추천대로</button><button type="button" class="btn" data-mall="raw">모두 엑셀대로</button>';
      const rows = f => list.map((x,i)=>f(x) ? (x.ml ? mlRow(x,i) : segRow(x,i)) : '').join('');
      const body = mix ? `<li class="vx-gh"><b>${segT}</b><span class="vx-gb">${segAll.replace(/class="btn"/g,'class="btn sm"')}</span></li>${rows(x=>!x.ml)}<li class="vx-gh"><b>관람 + 패키지 예약</b><span class="vx-gb">${mlAll.replace(/class="btn"/g,'class="btn sm"')}</span></li>${rows(x=>x.ml)}` : rows(()=>true);
      const w=document.createElement('div'); w.className='pmodal vx-ask'+(mix ? ' vx-mix' : ' vx-many');   // 「확인」 왼쪽에 늘 「모두 넣기 · 모두 빼기」 (2026-12-19 운영팀 · 같은 날 「묻는 줄이 하나여도」) — 넣기 · 빼기 줄이 있을 때만 (2026-12-25)
      w.innerHTML=`<section class="panel" role="dialog" aria-modal="true" aria-labelledby="vxAskT" tabindex="-1"><h2 class="sy-ttl" id="vxAskT"><span>${ttl}</span><button type="button" class="sy-help" aria-label="인원 확인 설명">?</button></h2><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>`
        + `<ul class="vx-list">${body}</ul>`
        + `<div class="dm-btns win-top">${mix ? '' : seg ? segAll : mlAll}<button type="button" class="btn primary vx-ok">확인</button></div></section>`;
      document.body.appendChild(w);
      const box=w.querySelector('.panel');
      SY.help(w.querySelector('.sy-help'), ()=>(list.some(x=>!x.ad && !x.ml) ? '<p>품목관리에서 구분이 관람 · 관람+식사 · 관람+프로그램인 상품이 없어 <b>0명</b>으로 셀 예약입니다.</p><ul><li>넣기 = 예약 인원을 그대로 셈</li><li>늘 세려면 품목관리에서 그 상품의 구분을 관람 · 관람+식사 · 관람+프로그램 가운데 하나로</li></ul>' : '')
        + (list.some(x=>x.ad) ? `<p>특이사항에 「올데이」 가 적힌 예약입니다.</p><ul><li>넣기 = ${AD_NAME} 고객으로 셈 (원래 상품 줄에서는 빠짐)</li><li>빼기 = 상품 그대로 셈</li></ul>` : '')
        + (list.some(x=>x.ml) ? '<p>관람과 관람+식사(관람+프로그램)가 함께 잡히고 관람에 인원이 있는 예약입니다.</p><ul><li>실제 예약 금액 = 결제 금액 + 관람권사용 등 할인액 (기타할인은 빼고)</li><li>그 금액이 품목관리 가격으로 딱 맞는 인원을 「셀 인원」 에 먼저 넣어 둠 · 못 맞추면 엑셀 인원으로 (「금액으로 판단 못 함」)</li><li>추천대로 = 셀 인원 칸대로 셈(넣어 둔 인원 · 고친 인원) · 엑셀대로 = 엑셀 인원대로 셈</li><li>고르기 전에도 셀 인원 칸대로 셈</li></ul>' : '')
        + '<p>고른 것은 이 날짜의 이 엑셀에만 (품목관리는 그대로)</p>');
      const end = v => { document.removeEventListener('keydown', key, true); w.remove(); done(v); };
      const key = e => { if(e.key==='Escape'){ e.stopPropagation(); end(null); } };
      const mlAns = () => list.map((x,i)=>x.ml ? !md[i] ? null : [...w.querySelectorAll(`.vx-mlg[data-i="${i}"] input`)].map(n=>Math.max(0, Math.floor(+n.value||0))) : ans[i]);
      const chg = n => n.classList.toggle('chg', Math.max(0, Math.floor(+n.value||0))!==+n.dataset.ex);   // 엑셀과 다른 인원 = 굵게
      const ins = i => [...w.querySelectorAll(`.vx-mlg[data-i="${i}"] input`)];
      const keep = list.map(x=>x.ml ? (same(x.on, x.ml) && !x.on.every((n,k)=>+n===x.ml.lines[k].n) ? x.on : x.ml.sug).map(n=>Math.max(0, +n||0)) : null);   // 「추천대로」 로 돌아갈 인원 = 넣어 둔 제안 · 사람이 고친 인원 (엑셀대로 → 추천대로 로 다시 눌러도 돌아오게 · 2026-12-25)
      const mPick = (i,m) => { md[i]=m; w.querySelectorAll(`[data-m][data-i="${i}"]`).forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.m===m)));
        ins(i).forEach(n=>{ n.value = m==='raw' ? list[i].ml.lines[+n.dataset.k].n : keep[i][+n.dataset.k]; chg(n); }); };
      w.addEventListener('input', e=>{ if(!e.target.matches('.vx-mlg input')) return; const i=+e.target.closest('.vx-mlg').dataset.i; chg(e.target); keep[i]=ins(i).map(n=>Math.max(0, Math.floor(+n.value||0))); md[i]='ok'; w.querySelectorAll(`[data-m][data-i="${i}"]`).forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.m==='ok'))); });   // 칸을 고치면 「추천대로」(고친 인원을 기억)
      document.addEventListener('keydown', key, true);
      w.addEventListener('click', e=>{ const all=e.target.closest('[data-all]');
        if(all){ const v=all.dataset.all; w.querySelectorAll(`.vx-list [data-v]`).forEach(x=>{ x.setAttribute('aria-pressed', String(x.dataset.v===v)); ans[+x.dataset.i]=v==='1'; }); return; }
        const mall=e.target.closest('[data-mall]'); if(mall){ list.forEach((x,i)=>{ if(x.ml) mPick(i, mall.dataset.mall); }); return; }
        const mb=e.target.closest('[data-m]'); if(mb){ mPick(+mb.dataset.i, mb.dataset.m); return; }
        const b=e.target.closest('[data-v]');
        if(b){ const i=+b.dataset.i; ans[i]=b.dataset.v==='1'; b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed', String(x===b))); return; }
        if(e.target.closest('.win-x')) end(null);
        else if(e.target.closest('.vx-ok')) end(mlAns()); });
      setTimeout(()=>box.focus(), 0);
    });
  }
  return {lines, read, ask, allday, adLine, adVirtual, AD_NAME, meal, mealItems, readMoney};
})();
