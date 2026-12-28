// ===== 고객 응대 보조 · 예약 현황 공유 (status.html, 2026-11-18) =====
// 방문자내역 엑셀(전산 → 방문자내역, 하루 한 파일 · 여러 날 함께) → 날짜마다 표:
//   구분(오전입장 · 오후입장 · 사담 런치 1부 · 2부 · 디너 · 몽몽마방 사유의 밥상 · 그 밖의 상품) · 인원 · 세부(홈페이지 · 네이버) · 단체 예약 포함
//  - 홈페이지 인원 = 엑셀의 상품 줄 인원(어른 + 학생) 합. 사유의 밥상(단체)는 뺌 (관람 인원은 그대로)
//  - 네이버 인원: 네이버 예약자관리 엑셀(.xlsx · 비밀번호)을 함께 넣으면 날짜마다 오전 · 오후 입장의 「네이버」 칸에 (js/naverxl.js · 네이버 이관 2단계와 같은 환불 계산), 직접 고쳐도 됨
//  - 단체 예약 포함 = 할인이 「단체관람」이거나 그날 단체예약(공유 기록)과 연락처 · 이름이 맞는 예약 → 「단체명(담당자) n명」을 그 구분 칸에
//  - 모든 칸은 화면에서 바로 고칠 수 있고(이 브라우저에 기억), 「사진으로 저장」은 아래 미리보기를 그대로 PNG 로
(function(){
  const $=s=>document.querySelector(s), esc=SY.esc, DOW=SY.DOW;
  const user=SY.user()||{}; $('#me').innerHTML = user.name ? `<b>${esc(user.name)}</b>` : '';
  const toast = m => SY.toast(m, 2600);   // 공통 (js/common.js)
  const LS='sy_status_v1', FOOT_DEF='집계 기준 | 홈페이지 예약 + 네이버 확정 인원 · 사유의 밥상(단체) 제외 · 단체 예약 인원은 해당 상품 인원에 포함';
  const TITLE='사유원 예약 현황';   // 제목은 고정 (2026-11-19 · 제목 칸 없앰)
  let st = SY.readJSON(LS, null) || { title:TITLE, foot:FOOT_DEF, days:[] };
  // ---------- 팀 공유 (2026-11-21): 이 화면 내용 전체 = 공유 기록 한 줄(id statusdb · 통화 구분 「예약현황공유」) ----------
  //  고치면 1.5초 뒤 올리고, 열 때 · 30초마다 · 이 창으로 돌아올 때 다른 사람이 고친 것을 받음 (마지막에 저장한 것이 이김)
  //  날이 바뀌면 지난 날짜는 지움(keepTwo) → 지운 것도 올림. 하루 동안은 그대로 유지 · 공유
  const SHARE_ID='statusdb', SHARE_TYPE='예약현황공유', me=(SY.user()||{}).name||'';
  let pushT=null, pushing=false;
  async function pushShare(){ pushT=null; if(!SY.getKey()) return; pushing=true;
    try{ const now=st.at||new Date().toISOString(), item={id:SHARE_ID, callType:SHARE_TYPE, saved:now, takenBy:me, owner:me, summary:`예약 현황 공유 ${st.days.map(d=>d.date).join(' · ')}`, history:JSON.stringify({st, at:now, by:me})};
      await SY.call({action:'put', item}); paintShare(`공유됨 · ${hm(now)} ${me}`); }
    catch(e){ paintShare('공유 못 함 · 잠시 뒤 다시', true); }
    finally{ pushing=false; } }
  const save = () => { st.at=new Date().toISOString(); st.by=me; SY.writeJSON(LS, st); clearTimeout(pushT); paintShare('공유 중…'); pushT=setTimeout(pushShare, 1500); };
  async function pullShare(){ if(!SY.getKey() || pushing || pushT || document.documentElement.classList.contains('sy-sorting')) return;   // 줄을 끄는 중에도 받지 않음 (2026-12-19)   // 올리는 중 · 올릴 것이 남아 있으면 받지 않음
    try{ const j=await SY.list(); const r=(j.items||[]).find(x=>x.id===SHARE_ID); if(!r) return; let h=null; try{ h=JSON.parse(r.history||'null'); }catch(_){}
      if(!h || !h.st) return; const el=document.activeElement, typing=el && el.closest && el.closest('#stEdit') && /INPUT|TEXTAREA/.test(el.tagName);
      if(String(h.at||'') > String(st.at||'') && !typing){ st=h.st; SY.writeJSON(LS, st); render(); paintShare(`${hm(h.at)} ${h.by||''} 님이 고친 내용을 받았습니다`); } }
    catch(_){} }
  const hm = iso => { const x=new Date(iso||''); return isNaN(x) ? '' : `${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`; };   // 이 컴퓨터 시각
  function paintShare(t, bad){ const el=document.getElementById('shareSt'); if(el){ el.textContent=t; el.className='share-st'+(bad?' bad':''); } }
  const digits = SY.digits, norm = SY.key;   // 공통 (js/common.js)
  const dLab = d => { const t=new Date(d+'T00:00'); return isNaN(t) ? d : `${t.getMonth()+1}/${t.getDate()}(${DOW[t.getDay()]})`; };
  const dLong = d => { const t=new Date(d+'T00:00'); return isNaN(t) ? d : `${t.getFullYear()}. ${t.getMonth()+1}. ${t.getDate()}.(${DOW[t.getDay()]})`; };

  // ---------- 단체예약 (공유 기록) : 이름 가져오기 ----------
  const GROUP_TYPES=['단체예약','예약상담','가예약','예약확정','예약접수','상담','공식예약'];
  let groups = (SY.readJSON('sayuwon_intake_cache', [])||[]).filter(r=>GROUP_TYPES.includes(r.callType||'단체예약'));
  async function loadGroups(){
    if(!SY.getKey()){ ($('#keyBox')||{}).hidden=false; return; }
    try{ let j; try{ j=await SY.list(); }catch(e){ j={ok:false, error:e.code||e.message}; }
      if(!j.ok){ if(j.error==='bad_key') ($('#keyBox')||{}).hidden=false; return; }
      groups=(j.items||[]).filter(r=>GROUP_TYPES.includes(r.callType||'단체예약')); ($('#keyBox')||{}).hidden=true; }catch(_){}
  }
  // (팀 비밀번호 입력 칸은 없앰 · 2026-11-21 — 서버는 로그인으로 확인)

  // ---------- 엑셀 읽기 (전산 방문자내역: HTML 표 모양의 .xls) ----------
  const cellLines = td => VisitXL.lines(td);   // 전산 방문자내역 읽기 공통 = js/visitxl.js (2026-12-17 리팩토링 · 다음날 준비와 같이 씀)
  function parse(text){
    const V=VisitXL.read(text), ix=V.ix;
    const C={ name:ix(/^성명/), phone:ix(/^연락처/), prog:ix(/^프로그램/), adult:ix(/어른/), student:ix(/학생/), disc:ix(/^할인$/), amt:ix(/^금액/), note:ix(/^비고/) };   // 금액 · 비고 = 협업 여행사 당일 누적에만 씀 (2026-11-30 · js/agencyagg.js)
    const won = td => td ? td.innerHTML.replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/,/g,'').match(/-?\d+(\.\d+)?/g) : null;
    const rows=[];
    V.each(C.name, (tds, name)=>{
      const prods=cellLines(tds[C.prog]).filter(Boolean), ad=cellLines(tds[C.adult]).map(v=>+v||0), stu=cellLines(tds[C.student]).map(v=>+v||0);
      rows.push({ name, phone:tds[C.phone]?.textContent.trim()||'', items:prods.map((p,k)=>({p, n:(ad[k]||0)+(stu[k]||0)})), disc: C.disc>=0 ? cellLines(tds[C.disc]).join(' ') : '',
        mx: VisitXL.readMoney(V, tds, cellLines),   // 금액 칸 → 관람 + 패키지 예약의 인원 제안 (2026-12-25 · VisitXL.meal)
        amt: C.amt>=0 ? (won(tds[C.amt])||[]).reduce((a,b)=>a+(+b||0),0) : 0, note: C.note>=0 && tds[C.note] ? tds[C.note].textContent.replace(/\s+/g,' ').trim() : '' }); });
    const date = V.date;
    if(!date) throw new Error('엑셀에서 날짜를 찾지 못했습니다.');
    return {date, rows};
  }
  // ---------- 품목관리 구분 (2026-12-16 운영팀 「관람 · 관람+식사 구분만」): 관람(view) · 관람+식사(package) 인 상품만 셈 (굿즈 · 식사 · 음료쿠폰 등은 뺌) ----------
  //  품목관리에 없는 이름은 세지 않고 그 날짜에 「품목관리에 없는 상품」 으로 보임 · 읽는 법은 공통 SY_KIND (js/common/13-cat-kind.js · 다음날 준비 prep.html 도 같이 씀)
  //  엑셀을 넣을 때마다 새로 읽음 → 품목관리를 고치면 다음에 넣을 때 반영
  const kindOf = p => VisitXL.adVirtual(p) ? 'package' : SY_KIND.ready() ? SY_KIND.of(p) : 'view';   // adVirtual = 품목관리에 없을 때의 올데이 패키지 이름(관람+식사처럼 · 2026-12-19)   // 품목 목록을 못 읽었으면(드묾) 예전처럼 모두 셈
  const counted = k => k==='view' || k==='package' || k==='vprog';   // vprog = 관람+프로그램 (2026-12-18)   // 「프로그램(입장 포함)」 은 2026-12-25 없앰
  window.syStatusCat = p => catOf(p);   window.syStatusNoDay = c => noDay(c);   // 전 화면 자동 점검: 구분 이름에서 (평일) · (주말) 빼기 (2026-12-26)
  window.syStatusKind = async p => { await SY_KIND.load(); return kindOf(p); };   // 전 화면 자동 점검(tools/smoke-list.json)이 구분을 확인하는 곳
  // 상품 → 구분
  const ORDER=['오전입장','오후입장','사담 런치 1부','사담 런치 2부','사담 디너','몽몽마방 사유의 밥상'];
  // 방문자내역의 상품 이름이 「네이버 …」로 시작하면 네이버 예약 (2026-11-26 · 예: 「네이버 평일 관람(09:00~18:00)」) → 구분은 같은 줄, 인원은 「네이버」 칸
  const NV_RE=/^\s*네이버\s*/;
  // 구분 이름에서 「(평일)」 · 「(주말)」 · 「(주말/공휴일)」 · 「(공휴일)」 은 뺌 (2026-12-26 운영팀 「자동으로 안 나오게」 · 단체 품목 고르기 noDay 와 같은 방식) — 빼고 같은 이름이 된 상품은 한 줄로 합쳐 셈 · 이미 넣어 둔 날의 표는 보일 때만 뺌(저장 자료는 그대로)
  const noDay = c => String(c??'').replace(/\s*\((평일|주말\/공휴일|주말|공휴일)\)/g,'').replace(/\s{2,}/g,' ').trim() || String(c??'');
  function catOf(p){
    const s=noDay(String(p).replace(NV_RE,'').replace(/^(평일|주말\/공휴일|주말|공휴일)\s*/,'').trim());
    if(/사유의\s*밥상\(단체\)/.test(s)) return null;   // 단체 식사는 뺌 (관람은 따로 셈)
    const pk=s.match(/^\(관람,\s*(.+)\)$/); if(pk) return pk[1].replace(/\s+/g,' ').replace(/런치\s*(\d)부/,'런치 $1부').trim();
    if(/관람\(09:00~18:00\)/.test(s) || /^관람$/.test(s)) return '오전입장';
    if(/관람\(13:00~18:00\)/.test(s)) return '오후입장';
    return s;
  }
  // ---------- 0명이 될 예약은 묻기 (2026-12-17 운영팀 「고치지 말고 물어보는 걸로 · 사용자가 판단」 · 예: 법진스님 스페셜 차회) ----------
  //  인원이 있는데 세는 상품(관람 · 관람+식사 · 관람+프로그램)이 하나도 없는 예약 = 묻는 줄. 같은 사람(성명 · 연락처)의 세는 줄이 따로 있으면(중복) 묻지 않음 · 품목 목록을 못 읽었으면 묻지 않음
  //  답 = 그 날짜 day.ask[줄 열쇠] = true(넣기) · false(안 넣기) — 그 날짜의 그 엑셀에만(품목관리는 그대로) · 같은 날짜 엑셀을 다시 넣으면 같은 줄(열쇠 = 성명 · 연락처 · 상품)의 답 유지
  //  넣기 = 그 예약의 상품마다 구분 줄(상품 이름 그대로)에 인원 · 단체면 「단체 예약 포함」 에도. 나중에 바꾸면 그 줄 인원만 더하고 뺌(직접 고친 다른 칸은 그대로)
  //  올데이 패키지 묻기 (2026-12-19 · 같은 창): 엑셀 비고에 「올데이」 가 적힌 예약(VisitXL.allday) = 묻는 줄 {k: 열쇠+'|ad', items: 세던 상품, to: 올데이 패키지 한 줄, ad:{snip, n}}
  //   넣기 = 세던 상품의 구분 줄에서 빼고 올데이 패키지 줄(상품 이름 그대로 · catOf)에 같은 인원 · 단체면 「단체 예약 포함」 도 옮김
  //  관람 + 패키지 묻기 (2026-12-25 · 같은 창): VisitXL.meal = 묻는 줄 {k: 열쇠+'|ml', ml} · 답 = 줄마다 인원 배열 · 답이 없으면 제안대로 셈 · 답을 바꾸면 그 예약의 그 상품 줄만 앞 인원을 빼고 새 인원을 더함
  //  day.askRows = 묻는 줄 [{k, name, items, grp}] (나중에 바꾸려고 둠) · 창 = VisitXL.ask (js/visitxl.js) · 고르기 = 날짜 머리줄 「인원 확인」
  const askKey = x => [norm(x.name), digits(x.phone), x.items.map(i=>i.p).join('+')].join('|');
  function askAdd(day, a, sign){   // 넣기(+1) · 빼기(-1): 그 예약 인원을 표 줄에
    a.items.forEach(it=>{ if(!it.n) return; const c=catOf(it.p); if(!c) return; let r=day.rows.find(x=>x.cat===c) || day.rows.find(x=>noDay(x.cat)===c);   // 예전에 넣어 둔 날의 「…(주말)」 줄도 같은 줄로
      if(!r){ if(sign<0) return; r={cat:c, home:0, naver:0, groups:''}; day.rows.push(r); }
      const f=NV_RE.test(it.p)?'naver':'home'; r[f]=Math.max(0, (+r[f]||0)+sign*it.n);
      if(a.grp){ const line=`${a.name} ${it.n}명`, L=String(r.groups||'').split('\n').filter(Boolean); if(sign>0) L.push(line); else { const i=L.indexOf(line); if(i>=0) L.splice(i,1); } r.groups=L.join('\n'); }
      if(sign<0 && !(+r.home) && !(+r.naver) && !ORDER.slice(0,2).includes(r.cat) && !String(r.groups||'').trim()) day.rows.splice(day.rows.indexOf(r),1); });
  }
  const askedDays=new Set(); let asking=false;
  async function openAsk(days, all){   // days = 물을 날짜들 · all = 답한 줄까지 모두 (날짜 머리줄 「인원 확인」)
    if(asking) return; const L=[]; days.forEach(d=>(d.askRows||[]).forEach(a=>{ const on=(d.ask||{})[a.k]; if(all || on==null) L.push({d, a, on}); }));
    if(!L.length) return; asking=true; days.forEach(d=>askedDays.add(d.date));
    const many=new Set(L.map(x=>x.d.date)).size>1;
    const ans=await VisitXL.ask(L.map(x=>x.a.ml ? {name:x.a.name, ml:x.a.ml, on:x.on, pre:many?dLab(x.d.date):''} : x.a.ad ? {name:x.a.name, n:x.a.ad.n, prod:(many?dLab(x.d.date)+' · ':'')+VisitXL.adLine(x.a.ad), on:x.on, ad:1}
      : {name:x.a.name, n:Math.max(0, ...x.a.items.map(i=>+i.n||0)), prod:(many?dLab(x.d.date)+' · ':'')+x.a.items.map(i=>`${i.p} ${+i.n||0}명`).join(' · '), on:x.on})).finally(()=>{ asking=false; });
    if(!ans) return; let ch=0;
    L.forEach((x,i)=>{ const v=ans[i]; if(v==null || !st.days.includes(x.d)) return;
      if(x.a.ml){ const ml=x.a.ml, old=(x.d.ask||{})[x.a.k], o=Array.isArray(old) && old.length===ml.lines.length ? old : ml.sug; (x.d.ask ||= {})[x.a.k]=v; ch++;   // 관람 + 패키지 (2026-12-25)
        if(v.some((n,k)=>n!==o[k])){ const at=c=>({name:x.a.name, grp:x.a.grp, items:ml.lines.map((l,k)=>({p:l.p, n:+c[k]||0}))}); askAdd(x.d, at(o), -1); askAdd(x.d, at(v), 1); } return; }
      const was=(x.d.ask||{})[x.a.k]===true; (x.d.ask ||= {})[x.a.k]=v; ch++; if(v===was) return;
      if(x.a.ad){ const sg=v?1:-1; askAdd(x.d, x.a, -sg); askAdd(x.d, {...x.a, items:x.a.to}, sg); }   // 올데이 패키지: 세던 줄 ↔ 올데이 패키지 줄 (2026-12-19)
      else askAdd(x.d, x.a, v?1:-1); });
    if(ch){ new Set(L.map(x=>x.d)).forEach(d=>{ d.rows=sortRows(d.rows); }); save(); render(); }
  }
  const askSoon = () => { const P=st.days.filter(d=>!askedDays.has(d.date) && (d.askRows||[]).some(a=>(d.ask||{})[a.k]==null)); if(P.length && !asking) setTimeout(()=>openAsk(P, false), 0); };
  // ---------- 1열 구분 순서 (2026-12-19 운영팀 「1열에 있는 각 구분들 순서를 바꿀 수 있도록」 · 끌어서 · 공통 SY.sortable) ----------
  //  st.order = 구분 이름 순서 — 모든 날짜 · 모든 사람 같게(이 화면 공유 기록 statusdb 에 함께 올라감 · 서버는 그대로) · 없으면(한 번도 끌지 않음) 예전 순서 그대로
  //  순서에 없는 구분(새 상품 · ＋ 줄 추가 · 인원 확인으로 넣은 줄)은 맨 뒤(서로는 예전 순서) · 보이는 순서만 바꿈 — 인원 · 합계 · 직접 고친 값은 그대로
  //  새 구분은 늘 맨 끝 (2026-12-29 운영팀 「팝업을 통해서 넣어지는 거는 무조건 말미에」 · 올데이 패키지가 사담과 몽몽마방 사이에 끼었던 일 — 끌어 둔 순서가 없을 때 정해진 6개 밖의 구분을 가나다로 섞어 세웠음)
  //   순서 = ① 끌어 둔 순서(st.order · 없으면 ORDER) ② 품목관리 기본 품목의 구분(서로는 예전처럼 · 끌어 둔 순서가 없으면 가나다) ③ 품목관리에서 새로 추가한 품목의 구분(추가한 순서) ④ 그 밖(품목관리에 없는 올데이 패키지 · 인원 확인 · ＋ 줄 추가 · 네이버 사진 — 지금 줄 순서)
  //   보이는 순서만 바꿈 — 인원 · 합계 · 직접 고친 값 · 저장 자료 모양은 그대로
  const ordRank = c => { const i=(st.order||[]).indexOf(String(c||'').trim()); return i<0 ? Infinity : i; };
  function catTier(){   // 구분 이름 → [층, 층 안 순서] · 품목관리를 못 읽었으면 모두 ④
    const T=Object.create(null); if(!SY_KIND.ready()) return T;
    SY_KIND.list().forEach((x,i)=>{ const c=String(catOf(x.n)||'').trim(); if(c && !(c in T)) T[c]=x.a ? [3, i] : [2, 0]; });
    return T; }
  function rankRows(rows){
    const T=catTier(), O=st.order||ORDER, cat=r=>String(r.cat||'').trim();
    const key=(r,i)=>{ const c=cat(r), o=O.indexOf(c); return o>=0 ? [1, o] : c in T ? T[c] : [4, i]; };
    return rows.map((r,i)=>({r, i, k:key(r,i)})).sort((a,b)=>(a.k[0]-b.k[0]) || (a.k[1]-b.k[1]) || (!st.order && a.k[0]===2 ? cat(a.r).localeCompare(cat(b.r),'ko') : 0) || a.i-b.i).map(x=>x.r); }
  const sortRows = rows => rankRows(rows);
  window.syStatusSort = (order, cats) => { const o=st.order; st.order=order; try{ return sortRows(cats.map(cat=>({cat}))).map(r=>r.cat); } finally{ st.order=o; } };   // 전 화면 자동 점검(tools/smoke-list.json)이 순서 셈을 확인하는 곳
  function nextOrder(order, D){ const full=[...new Set([...(order||ORDER), ...D])]; let k=0; return full.map(c=>D.includes(c) ? D[k++] : c); }   // 이 날짜에 있는 구분들의 자리만 새 순서로 · 다른 구분은 제자리
  window.syStatusNextOrder = nextOrder;   // 전 화면 자동 점검이 끌기 뒤 순서를 확인하는 곳 (2026-12-29)
  function moveOrder(d, trs){   // 끌어 놓은 날짜의 새 줄 순서 → 모든 날짜의 순서
    const now=trs.map(tr=>d.rows[+tr.dataset.ri]).filter(Boolean); if(now.length!==d.rows.length) return;
    const cat=r=>String(r.cat||'').trim(), D=[...new Set(now.map(cat).filter(Boolean))];
    st.order=nextOrder(st.order, D);   // 끈 날짜의 구분만 순서에 더함 — 다른 날짜에만 있는 새 구분은 순서에 넣지 않아 늘 맨 끝 (2026-12-29 · 예전에는 다른 날짜의 새 구분이 그 날짜 줄 자리 그대로 순서 가운데에 들어갔음 — 올데이 패키지가 사담과 몽몽마방 사이에 낀 까닭)
    d.rows=now; st.days.forEach(x=>{ if(x!==d) x.rows=sortRows(x.rows); });
    save(); render();
  }
  function buildDay(v, ask){
    // 2026-11-19: 단체예약 등 다른 기록과 연결하지 않고 엑셀 표 그대로 — 단체 = 할인 「단체관람」이거나 10명 이상, 이름 = 엑셀 성명 그대로
    const map={}, miss=[], askRows=[], ans={};
    const row = c => map[c] ||= {cat:c, home:0, naver:0, groups:[]};
    const cnt = x => x.items.some(it=>it.n && counted(kindOf(it.p))), nm=s=>String(s||'').replace(/\s/g,''), ph=s=>digits(s);
    const cRows = v.rows.filter(cnt);
    v.rows.forEach(x=>{
      const ppl = x.items.reduce((a,it)=>a+(+it.n||0),0);
      const isGroup = /단체관람/.test(x.disc) || ppl>=10;
      const gName = String(x.name||'').trim();
      let yes=false, items=x.items;   // 묻는 줄 (2026-12-17)
      const ad=VisitXL.allday(x); if(ad){ const k=askKey(x)+'|ad'; if(!askRows.some(a=>a.k===k)){ askRows.push({k, name:gName, items:ad.from, to:ad.to, grp:isGroup, ad:{snip:ad.snip, n:ad.n}}); if(ask && ask[k]!=null) ans[k]=ask[k]; }
        if(ans[k]===true) items=ad.items; }   // 올데이 패키지로 넣기 (2026-12-19)
      const ml = items===x.items ? VisitXL.meal(x) : null;   // 관람 + 패키지 (2026-12-25)
      if(ml){ const k=askKey(x)+'|ml'; if(!askRows.some(a=>a.k===k)){ askRows.push({k, name:gName, grp:isGroup, ml}); if(ask && ask[k]!=null) ans[k]=ask[k]; } items=VisitXL.mealItems(x, ml, ans[k]); }
      if(SY_KIND.ready() && ppl>0 && !cnt(x) && !cRows.some(y=>(nm(x.name) && nm(y.name)===nm(x.name)) || (ph(x.phone).length>=8 && ph(y.phone)===ph(x.phone)))){
        const k=askKey(x); if(!askRows.some(a=>a.k===k)){ askRows.push({k, name:gName, items:x.items.map(i=>({p:i.p, n:+i.n||0})), grp:isGroup}); if(ask && ask[k]!=null) ans[k]=ask[k]; }
        yes = ans[k]===true; }
      items.forEach(it=>{ if(!it.n) return; const k=kindOf(it.p); if(k===undefined && !miss.includes(it.p)) miss.push(it.p); if(!yes && (k===undefined || !counted(k))) return;   // 관람 · 관람+식사 · 관람+프로그램만 (2026-12-16) · 「넣기」 로 답한 예약은 모두 (2026-12-17)
        const c=catOf(it.p); if(!c) return; const r=row(c); r[NV_RE.test(it.p)?'naver':'home']+=it.n; if(isGroup) r.groups.push(`${gName} ${it.n}명`); });   // 「네이버 …」 상품은 네이버 칸 (2026-11-26)
    });
    ORDER.forEach(c=>{ if(c==='오전입장' || c==='오후입장') row(c); });   // 입장은 0명이어도 줄
    const rows=sortRows(Object.values(map)
      .filter(r=>r.home>0 || r.naver>0 || ORDER.slice(0,2).includes(r.cat)).map(r=>({cat:r.cat, home:r.home, naver:r.naver, groups:r.groups.join('\n')})));   // 사람이 정한 순서 (2026-12-19)
    // nvx = 방문자내역에서 센 네이버 인원 (날짜 아래 요약 글에 씀). 예전에 넣어 둔 네이버 엑셀 · 직접 입력 값을 입힐지는 readFiles 가 정함 (나중에 넣은 것이 이김)
    const nvAll=rows.reduce((a,r)=>a+r.naver,0), nvOf=c=>(rows.find(r=>r.cat===c)||{}).naver||0;
    return {date:v.date, rows, nvx: nvAll ? {am:nvOf('오전입장'), pm:nvOf('오후입장'), all:nvAll} : null, miss, ...(askRows.length ? {askRows, ask:ans} : {})};
  }
  // ---------- 네이버 예약자관리 엑셀 (2026-11-19): 날짜마다 오전 · 오후 인원 → 그 날짜의 오전입장 · 오후입장 줄 「네이버」 칸 ----------
  st.naver ||= {};   // { 'YYYY-MM-DD': {am, pm, n, full, partial, check:[]} } · 방문자내역을 나중에 넣어도 들어감
  // 이 화면은 무조건 오늘 + 내일 2일만 (2026-11-21): 날짜 표 · 네이버 인원 모두 — 다른 날짜는 넣어도 빼고, 날이 바뀌면 지난 날짜는 저절로 빠짐
  const twoDays = () => { const a=new Date(), b=new Date(); b.setDate(b.getDate()+1); return [SY.ymd(a), SY.ymd(b)]; };
  const inTwo = d => twoDays().includes(d);
  function keepTwo(){ const n0=st.days.length+Object.keys(st.naver).length; st.days=st.days.filter(d=>inTwo(d.date)); Object.keys(st.naver).forEach(d=>{ if(!inTwo(d)) delete st.naver[d]; }); if(st.days.length+Object.keys(st.naver).length!==n0) SY.writeJSON(LS, st); }   // 지난 날짜 지우기는 「고친 것」이 아님 (공유 시각을 바꾸지 않아 다른 사람의 오늘 내용을 그대로 받음, 2026-11-21)
  keepTwo();
  function applyNaver(day){
    const nv=st.naver[day.date]; if(!nv) return day;
    [['오전입장','am'],['오후입장','pm']].forEach(([c,k])=>{ let r=day.rows.find(x=>x.cat===c); if(!r){ r={cat:c, home:0, naver:0, groups:''}; day.rows.splice(k==='am'?0:1, 0, r); } r.naver=nv[k]; });
    Object.entries(nv.extra||{}).forEach(([c,n])=>{ let r=day.rows.find(x=>x.cat===c); if(!r){ r={cat:c, home:0, naver:0, groups:''}; day.rows.push(r); } r.naver=n; });   // 사진에서 그 밖의 구분으로 고른 줄
    return day;
  }
  // ---------- 네이버 예약 달력 사진 (2026-11-19 · 엑셀이 안 될 때): 파란 「확정」 숫자 → 확인 표 → 넣기 ----------
  const IMG_MAP_LS='sy_status_nvimg_map2';   // 줄마다 고른 구분 (다음에도 같게) · 기본: 1번째 줄 전체(확인용) · 2번째 오전 · 3번째 오후 (2026-11-19)
  const IMG_DEF=['전체','오전입장','오후입장'];
  let imgRes=null;   // {urls:[사진], dates:[날짜], grid:[[줄][날짜]], cats:[줄마다 구분]} — 사진을 더 넣으면 날짜가 옆에 붙음
  const imgCats = () => [...new Set(['오전입장','오후입장', ...ORDER.slice(2), ...st.days.flatMap(d=>d.rows.map(r=>r.cat)).filter(Boolean)])];
  // 사진의 「19」 → 날짜: 넣어 둔 방문자내역 날짜 중 그날이 있으면 그 날짜, 없으면 오늘에서 가까운 그날
  const guessDate = dd => { if(!dd) return ''; const hit=st.days.find(d=>+d.date.slice(8)===dd); if(hit) return hit.date;
    const t=new Date(); t.setHours(0,0,0,0); let c=new Date(t.getFullYear(), t.getMonth(), dd); if(c < new Date(t.getTime()-10*864e5)) c=new Date(t.getFullYear(), t.getMonth()+1, dd); return SY.ymd(c); };
  function paintImgBox(){
    const box=$('#nvImgBox'); if(!imgRes){ box.hidden=true; box.innerHTML=''; return; }
    const cats=imgCats(), R=imgRes;
    const sel = ri => { const v=R.cats[ri]; return `<select class="sy-sel" data-imgcat="${ri}"><option value="">(빼기)</option><option value="전체"${v==='전체'?' selected':''}>전체 (확인용)</option>${cats.map(c=>`<option${c===v?' selected':''}>${esc(c)}</option>`).join('')}</select>`; };
    // 확인: 전체 = 오전 + 오후 인지 (전체 줄에 숫자가 있을 때만)
    const ti=R.cats.indexOf('전체'), warn=R.dates.map((d,ci)=>{ if(ti<0) return ''; const tot=R.grid[ti][ci]||0; if(!tot) return ''; const s=R.grid.reduce((a,row,ri)=>a+(/입장$/.test(R.cats[ri]||'') ? (row[ci]||0) : 0),0); return s!==tot ? `전체 ${tot} ≠ 오전 + 오후 ${s}` : ''; });
    box.hidden=false;
    box.innerHTML = `<div class="ni-grid"><div class="ni-pic">${R.urls.map(u=>`<img src="${u}" alt="넣은 사진">`).join('')}</div><div class="ni-tbl"><div class="ni-head"><b>사진에서 읽은 네이버 확정 인원</b><button type="button" class="win-x in-row" id="niClose" title="닫기" aria-label="닫기">×</button></div>`
      + `<table class="ed-t"><thead><tr><th>줄 (위에서부터)</th>${R.dates.map((d,ci)=>`<th><input type="date" data-imgdate="${ci}" value="${esc(d)}"></th>`).join('')}</tr></thead><tbody>`
      + R.grid.map((row,ri)=>`<tr><td>${ri+1}번째 줄 ${sel(ri)}</td>${row.map((n,ci)=>`<td><input class="n" inputmode="numeric" data-imgn="${ri}|${ci}" value="${n}"></td>`).join('')}</tr>`).join('')
      + (warn.some(Boolean) ? `<tr><td class="ni-warn">확인</td>${warn.map(w=>`<td class="ni-warn">${w?'⚠ '+esc(w):''}</td>`).join('')}</tr>` : '')
      + `</tbody></table><div class="ni-btns"><button type="button" class="btn primary" id="niApply">넣기</button></div></div></div>`;
  }
  async function readImg(blob){
    $('#fileErr').textContent=''; const box=$('#nvImgBox'); const keep=box.innerHTML; box.hidden=false;
    const msg=document.createElement('p'); msg.className='hint'; msg.textContent='사진을 읽는 중…'; if(imgRes) box.prepend(msg); else { box.innerHTML=''; box.appendChild(msg); }
    try{ const r=await NaverImg.read(blob, s=>{ msg.textContent=s; });
      const m=SY.readJSON(IMG_MAP_LS, null);
      if(!imgRes) imgRes={ urls:[], dates:[], grid:[], cats:[] };
      const R=imgRes; R.urls.push(r.url);
      r.grid.forEach((_,ri)=>{ if(!R.grid[ri]){ R.grid[ri]=R.dates.map(()=>0); R.cats[ri] = m && m[ri]!=null ? m[ri] : (IMG_DEF[ri]||''); } });
      r.days.forEach((dd,ci)=>{ const date=guessDate(dd); let k = date ? R.dates.indexOf(date) : -1;   // 같은 날짜면 덮어씀, 아니면 옆에 붙임
        if(k<0){ k=R.dates.length; R.dates.push(date); R.grid.forEach(row=>row.push(0)); }
        R.grid.forEach((row,ri)=>{ row[k] = (r.grid[ri]||[])[ci] || 0; }); });
      paintImgBox(); toast('사진을 읽었습니다. 날짜 · 숫자를 확인하고 [넣기]를 누르세요.'); }
    catch(e){ msg.remove(); if(!imgRes){ box.hidden=true; box.innerHTML=''; } else if(!box.innerHTML) box.innerHTML=keep; $('#fileErr').textContent = e.message||'사진을 읽지 못했습니다.'; }
  }
  // 네이버 사진 올리기는 없앰 (2026-11-19) — 네이버 엑셀이 안 되면 직접 입력 팝업
  if($('#nvImgFile')) $('#nvImgFile').addEventListener('change', e=>{ const fs=[...e.target.files]; e.target.value=''; (async()=>{ for(const f of fs) await readImg(f); })(); });   // 여러 장 한 번에 (토 · 일)
  if($('#nvImgFile')) document.addEventListener('paste', e=>{ const it=[...(e.clipboardData||{}).items||[]].find(i=>/^image\//.test(i.type)); if(!it) return; e.preventDefault(); readImg(it.getAsFile()); });   // 캡처 → Ctrl+V
  document.addEventListener('change', e=>{ const t=e.target; if(!imgRes) return;
    if(t.dataset.imgcat!=null){ imgRes.cats[+t.dataset.imgcat]=t.value; SY.writeJSON(IMG_MAP_LS, imgRes.cats); }
    if(t.dataset.imgdate!=null) imgRes.dates[+t.dataset.imgdate]=t.value;
    if(t.dataset.imgn!=null){ const [ri,ci]=t.dataset.imgn.split('|').map(Number); t.value=t.value.replace(/\D/g,''); imgRes.grid[ri][ci]=+t.value||0; } });
  document.addEventListener('click', e=>{
    if(e.target.id==='niClose'){ imgRes=null; paintImgBox(); return; }
    if(e.target.id!=='niApply' || !imgRes) return;
    const R=imgRes, put=[], wait=[];
    R.dates.forEach((date,ci)=>{ if(!date || !inTwo(date)) return; const v={am:0, pm:0, extra:{}, src:'img'};
      R.grid.forEach((row,ri)=>{ const c=R.cats[ri], n=row[ci]||0; if(!c || c==='전체') return;   /* 전체는 확인용 (넣지 않음) */ if(c==='오전입장') v.am+=n; else if(c==='오후입장') v.pm+=n; else v.extra[c]=(v.extra[c]||0)+n; });
      st.naver[date]=v; const d=st.days.find(x=>x.date===date); if(d){ applyNaver(d); put.push(dLab(date)); } else wait.push(dLab(date)); });
    save(); imgRes=null; paintImgBox(); render();
    toast([put.length?`네이버 인원을 넣었습니다 (${put.join(' · ')})`:'', wait.length?`${wait.join(' · ')}: 그 날짜 방문자내역을 넣으면 들어갑니다`:''].filter(Boolean).join(' · ') || '넣을 날짜가 없습니다.');
  });
  // ---------- 네이버 엑셀을 못 읽으면 (2026-11-19): 팝업에서 날짜마다 오전 · 오후 네이버 인원을 직접 ----------
  let manRows=[];   // [{date, am, pm}]
  function openNaverManual(why){
    // 네이버 입력은 늘 오늘 + 내일 2일 (2026-11-21 · 예전엔 넣어 둔 방문자내역 날짜가 모두 쌓여 나옴)
    const t0=new Date(), t1=new Date(); t1.setDate(t1.getDate()+1);
    manRows=[SY.ymd(t0), SY.ymd(t1)].map(date=>{ const v=st.naver[date]||{}; return {date, am:v.am??'', pm:v.pm??''}; });
    $('#nvManTitle').textContent = why ? '네이버 엑셀 오류 · 직접 입력' : '네이버 인원을 직접 넣어 주세요';
    $('#nvManMsg').textContent = `${why ? (why==='네이버 엑셀 오류' || !/[가-힣]/.test(why) ? '네이버 엑셀 오류입니다. ' : `네이버 엑셀 오류입니다 (${why}). `) : ''}네이버 예약 화면을 보고 날짜마다 오전 · 오후 확정 인원을 넣으면 그 날짜의 「네이버」 칸에 들어갑니다.`;
    paintMan(); $('#nvManModal').hidden=false; setTimeout(()=>$('#nvManBody input[data-man$="|am"]')?.focus(), 0); }
  function paintMan(){ $('#nvManBody').innerHTML = manRows.map((r,i)=>`<tr><td><input type="date" data-man="${i}|date" value="${esc(r.date)}"></td><td><input class="n" inputmode="numeric" data-man="${i}|am" value="${esc(String(r.am))}" placeholder="0"></td><td><input class="n" inputmode="numeric" data-man="${i}|pm" value="${esc(String(r.pm))}" placeholder="0"></td><td>${manRows.length>1?`<button type="button" class="btn sm" data-mandel="${i}" title="이 날짜 빼기">×</button>`:''}</td></tr>`).join(''); SY.enhanceDates($('#nvManBody')); }   // 날짜 칸은 방문일 방식 (2026-12-26 QA)
  document.addEventListener('input', e=>{ const m=e.target.dataset && e.target.dataset.man; if(!m) return; const [i,f]=m.split('|'); if(f!=='date') e.target.value=e.target.value.replace(/\D/g,''); manRows[+i][f]=e.target.value; });
  document.addEventListener('click', e=>{ const d=e.target.closest && e.target.closest('[data-mandel]'); if(d){ manRows.splice(+d.dataset.mandel,1); paintMan(); } });
  $('#nvManAdd').onclick=()=>{ const last=manRows[manRows.length-1]; let nd=SY.ymd(new Date()); if(last && last.date){ const x=new Date(last.date+'T00:00'); x.setDate(x.getDate()+1); nd=SY.ymd(x); } manRows.push({date:nd, am:'', pm:''}); paintMan(); };
  $('#nvManNo').onclick=()=>{ $('#nvManModal').hidden=true; };
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#nvManModal').hidden) $('#nvManModal').hidden=true; });
  $('#nvManOk').onclick=()=>{ const put=[], wait=[];
    manRows.filter(r=>/^\d{4}-\d{2}-\d{2}$/.test(r.date) && inTwo(r.date) && (r.am!=='' || r.pm!=='')).forEach(r=>{ st.naver[r.date]={am:+r.am||0, pm:+r.pm||0, extra:{}, src:'manual'}; const d=st.days.find(x=>x.date===r.date); if(d){ applyNaver(d); put.push(dLab(r.date)); } else wait.push(dLab(r.date)); });
    if(!put.length && !wait.length){ toast('넣을 인원을 적어 주세요.'); return; }
    $('#nvManModal').hidden=true; save(); render();
    toast([put.length?`네이버 인원을 넣었습니다 (${put.join(' · ')})`:'', wait.length?`${wait.join(' · ')}: 그 날짜 방문자내역을 넣으면 들어갑니다`:''].filter(Boolean).join(' · ')); };
  const PW_LS='sayuwon.xlsxPassword';   // 네이버 이관 화면과 같은 곳에 기억
  try{ $('#nvPw').value=localStorage.getItem(PW_LS)||''; }catch(_){}
  let pendingNaver=[];   // 비밀번호가 없어서 못 읽은 파일 → 비밀번호를 넣으면 다시
  const isNaverFile = h => (h[0]===0x50 && h[1]===0x4b) || (h[0]===0xd0 && h[1]===0xcf);   // .xlsx (비밀번호 걸린 것 포함)
  async function readFiles(files){
    if(window.syDaily && files && files.length) syDaily.mark('status', '엑셀 넣음');   // 하루 한 번 작업 기록 (2026-11-24 · js/dailyguard.js)
    $('#fileErr').textContent=''; const got=[], errs=[], nvGot=[], skip=[], newDays=[]; let nvFail='';   // nvFail: 네이버 엑셀을 못 읽은 이유 → 직접 입력 팝업
    await SY_KIND.load();   // 품목관리 구분을 넣을 때마다 새로 (2026-12-16)
    for(const f of files){
      try{ const buf=await f.arrayBuffer(), h=new Uint8Array(buf.slice(0,4));
        if(isNaverFile(h)){
          if(!window.NaverXL || !window.XLSX) throw new Error('엑셀 도구를 불러오는 중입니다. 잠시 뒤 다시 넣어 주세요.');
          const pw=$('#nvPw').value;
          try{ const days=await NaverXL.read(f, pw); $('.in-opts').classList.remove('need');
            if(pw) try{ $('#nvKeep').checked ? localStorage.setItem(PW_LS, pw) : localStorage.removeItem(PW_LS); }catch(_){}
            Object.entries(days).forEach(([date,v])=>{ if(!inTwo(date)) return; st.naver[date]=v; nvGot.push(date); const d=st.days.find(x=>x.date===date); if(d) applyNaver(d); });   // 오늘 · 내일 것만
            pendingNaver=pendingNaver.filter(x=>x!==f);
          }catch(e){ if(e.code!=='need_pw' && /비밀번호/.test(e.message)){ if(!pendingNaver.includes(f)) pendingNaver.push(f); nvFail='네이버 엑셀 오류'; continue; }   // 비밀번호가 맞지 않음 → 오류 글 대신 직접 입력 팝업 (2026-11-19 · 맞는 비밀번호를 넣으면 다시 읽음)
            if(e.code==='need_pw'){ if(!pendingNaver.includes(f)) pendingNaver.push(f); $('.in-opts').classList.add('need'); $('#nvPw').focus(); throw e; }
            pendingNaver=pendingNaver.filter(x=>x!==f); nvFail=e.message||'알 수 없는 오류'; continue; }   // 비밀번호 말고 다른 오류 → 끝나고 직접 입력 팝업 (2026-11-19)
          continue;
        }
        const v=parse(new TextDecoder('utf-8').decode(buf));
        // 협업 여행사 당일 누적 (2026-11-30): 오늘 · 내일 방문자내역을 넣을 때마다 그 날짜의 여행사별 건수 · 인원 · 매출을 agencydb 에 적어 둠 (여행사별 합만 · 못 적어도 이 화면은 그대로)
        if(inTwo(v.date) && window.AG) AG.saveDay(v.date, v.rows.map(x=>({text:`${x.name} ${x.note||''}`, lines:x.items.map(it=>it.n), amt:x.amt}))).catch(()=>{});
        if(!inTwo(v.date)){ skip.push(dLab(v.date)); continue; }   // 오늘 · 내일이 아닌 방문자내역은 넣지 않음 (2026-11-21)
        const old=st.days.find(d=>d.date===v.date)||{}, day=buildDay(v, old.ask); ['homeTot','naverTot'].forEach(f=>{ if(old[f]!=null) day[f]=old[f]; });   // 직접 고친 머리줄 숫자는 엑셀을 다시 넣어도 유지 (2026-12-18)
        askedDays.delete(day.date);   // 같은 날짜를 다시 넣으면 그 날짜의 답 유지 · 답 없는 줄은 다시 물음 (2026-12-17)
        st.days=st.days.filter(d=>d.date!==day.date); st.days.push(day); newDays.push(day); got.push(dLab(day.date)); }
      catch(e){ errs.push(`${f.name}: ${e.message||'읽지 못했습니다.'}`); }
    }
    // 네이버 칸은 나중에 넣은 것이 이김 (2026-11-26): 방문자내역에 「네이버 …」 상품이 있으면 예전에 넣어 둔 네이버 엑셀 · 직접 입력 값은 버리고 방문자내역 값.
    //  이번에 네이버 엑셀을 함께 넣었으면 엑셀 값 (전체 명단이라서). 방문자내역에 네이버 상품이 없으면 예전처럼 기억해 둔 값을 입힘
    newDays.forEach(day=>{ if(day.nvx && !nvGot.includes(day.date)) delete st.naver[day.date]; applyNaver(day); });
    if(skip.length) errs.push(`${skip.join(' · ')} 방문자내역은 넣지 않았습니다 (이 화면은 오늘 · 내일만)`);
    $('#fileErr').textContent=errs.join(' · ');
    st.days.sort((a,b)=>a.date.localeCompare(b.date)); save(); render();
    const nvShown=nvGot.filter(d=>st.days.some(x=>x.date===d)).sort(), nvWait=nvGot.filter(d=>!st.days.some(x=>x.date===d)).sort();
    const msg=[ got.length ? `${got.join(' · ')} 예약 현황을 만들었습니다` : '',
      nvShown.length ? `네이버 인원을 넣었습니다 (${nvShown.map(dLab).join(' · ')})` : '',
      nvWait.length ? `네이버 ${nvWait.map(dLab).join(' · ')}: 그 날짜 방문자내역을 넣으면 들어갑니다` : '' ].filter(Boolean);
    if(msg.length) toast(msg.join(' · '));
    if(nvFail) openNaverManual(nvFail);
  }
  $('#nvPw').addEventListener('keydown', e=>{ if(e.key==='Enter' && pendingNaver.length){ e.preventDefault(); readFiles(pendingNaver.slice()); } });
  $('#nvPw').addEventListener('change', ()=>{ if(pendingNaver.length && $('#nvPw').value) readFiles(pendingNaver.slice()); });
  $('#file').addEventListener('change', e=>{ if(e.target.files.length) readFiles([...e.target.files]); e.target.value=''; });
  const drop=$('#drop');
  ['dragenter','dragover'].forEach(ev=>drop.addEventListener(ev, e=>{ e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave','drop'].forEach(ev=>drop.addEventListener(ev, e=>{ e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e=>{ if(e.dataTransfer.files.length) readFiles([...e.dataTransfer.files]); });

  // ---------- 화면: 고치는 칸(왼쪽) + 사진과 똑같은 미리보기(오른쪽) ----------
  const PAL=[['var(--green-35)','var(--gray-94)','var(--gray-97a)'],['var(--blue-33)','var(--blue-94)','var(--gray-96)'],['var(--orange-36a)','var(--yellow-95)','var(--yellow-97)'],['var(--purple-31)','var(--purple-92)','var(--gray-96b)']];   // 날짜마다 색 (글자 · 머리 · 인원 칸)
  const sum = (d,k) => d.rows.reduce((a,r)=>a+(+r[k]||0),0);
  // 합계 직접 고치기 (2026-12-18 운영팀 「아래 인원에는 넣지만 총 인원에서는 빼는 경우가 있어」): d.total = 사람이 고친 합계(없으면 아래 인원을 더한 값) · 칸을 비우면 다시 자동
  //  → 같은 날 바꿈 (운영팀 「홈페이지랑 네이버 각각의 숫자를 바꾸고 그 둘을 합쳐 합계가 자동으로 · 합계 칸은 건드릴 수 없게」): 날짜 머리줄 「홈페이지」 · 「네이버」 숫자 칸(d.homeTot · d.naverTot · 비우면 아래 인원의 합) · 합계 = 그 둘을 더한 값(고칠 수 없음 · 잠깐 있던 d.total 은 쓰지 않음)
  const HD={home:['homeTot','홈페이지'], naver:['naverTot','네이버']};
  const hMan = (d,k) => d[HD[k][0]]!=null && d[HD[k][0]]!=='';
  const hAuto = (d,k) => sum(d,k);
  const hVal = (d,k) => hMan(d,k) ? +d[HD[k][0]]||0 : hAuto(d,k);
  const totOf = d => hVal(d,'home')+hVal(d,'naver');
  window.syStatusTot = totOf;   // 전 화면 자동 점검(tools/smoke-list.json)이 합계 셈을 확인하는 곳
  const hTip = (d,k) => hMan(d,k) ? `직접 고친 ${HD[k][1]} · 비우면 자동(${hAuto(d,k)}명)` : `${HD[k][1]} · 직접 고칠 수 있음`;
  //  → 같은 날 자리를 옮김 (운영팀 「합계는 표 아래 · 홈페이지 열 아래 홈페이지 합계 · 네이버 열 아래 네이버 합계 · 인원 총 인원은 자동 · 네이버는 노랑 홈페이지는 흰색 (위 표와 같게)」): 표 맨 아래 「합계」 줄
  const hInput = (d,di,k) => `<input class="n ed-tot${k==='naver'?' nv':''}" inputmode="numeric" data-hd="${di}|${k}" value="${hVal(d,k)}" title="${hTip(d,k)}">`;
  const hPaint = (box,d) => { box.querySelectorAll('[data-hd]').forEach(i=>{ const k=i.dataset.hd.split('|')[1]; i.title=hTip(d,k); if(!hMan(d,k) && document.activeElement!==i) i.value=hAuto(d,k); }); const sm=box.querySelector('.ed-sum'); if(sm) sm.textContent=`${totOf(d)}명`; };   // 직접 고친 칸은 그대로 · 합계는 늘 다시
  function shotHTML(){
    const days=st.days, range = days.length ? (days.length===1 ? dLong(days[0].date) : `${dLong(days[0].date)} – ${dLong(days[days.length-1].date).replace(/^\d{4}\.\s*/,'')}`) : '';
    return `<div class="sh-wrap"><div class="sh-title">${esc(st.title)}</div><div class="sh-range">${esc(range)}</div>`
      + days.map((d,i)=>{ const [c,h,n]=PAL[i%PAL.length];
        return `<div class="sh-card"><div class="sh-head"><b style="color:${c}">${esc(dLab(d.date))} 예약 현황</b><div class="sh-total" style="background:${h}"><span><b style="color:${c}">합계</b></span><em style="color:${c}">${totOf(d)}명</em></div></div>`
          + `<table><thead><tr style="background:${h}"><th>구분</th><th>인원</th><th>세부</th><th>단체 예약 포함</th></tr></thead><tbody>`
          + d.rows.map(r=>{ const tot=(+r.home||0)+(+r.naver||0), g=String(r.groups||'').trim();
            return `<tr><td class="c1">${esc(noDay(r.cat))}</td><td class="c2" style="background:${n};color:${c}">${tot}명</td><td class="c3">${+r.naver ? `홈페이지 예약 ${+r.home||0}명<br>네이버 예약 ${+r.naver}명` : '—'}</td><td class="c4">${g ? esc(g).replace(/\n/g,'<br>') : '—'}</td></tr>`; }).join('')
          + `</tbody></table></div>`; }).join('')
      + `</div>`;   // 아래 집계 기준 글은 없앰 (2026-12-18 운영팀 「집계 기준을 밝힐 필요는 없어」 · st.foot 은 예전 화면을 위해 자료에만 남김)
  }
  // 날짜 아래 네이버 엑셀 요약 (몇 건 · 전액환불 · 일부 환불 · 확인할 것)
  const naverSum = date => { const v=st.naver[date], x=(st.days.find(d=>d.date===date)||{}).nvx;
    if(!v && x) return `<p class="nv-sum">네이버 (방문자내역 엑셀의 「네이버 …」 상품): 오전 <b>${x.am}</b>명 · 오후 <b>${x.pm}</b>명${x.all>x.am+x.pm?` · 그 밖 <b>${x.all-x.am-x.pm}</b>명`:''}</p>`;
    if(!v) return `<p class="nv-sum">네이버: 예약자관리 엑셀을 아직 넣지 않음 (넣거나 「네이버」 칸에 직접)</p>`;
    if(v.src==='manual') return `<p class="nv-sum">네이버 직접 입력: 오전 <b>${v.am}</b>명 · 오후 <b>${v.pm}</b>명</p>`;
    if(v.src==='img') return `<p class="nv-sum">네이버 사진: 오전 <b>${v.am}</b>명 · 오후 <b>${v.pm}</b>명${Object.entries(v.extra||{}).map(([c,n])=>` · ${esc(c)} <b>${n}</b>명`).join('')} (사진의 확정 인원)</p>`;
    // 네이버 엑셀 요약 글(예약 n건 → 오전 · 오후 · 전액환불)은 없앰 (2026-12-19 운영팀 「멘트 빼기」) · 확인할 것(⚠)만 남김 · 읽고 세는 것은 그대로
    return (v.check||[]).length ? `<p class="nv-sum">` + v.check.map(c=>`<span class="warn">⚠ ${esc(c)}</span>`).join('') + `</p>` : ''; };
  function editHTML(){
    return st.days.map((d,di)=>{
      return `<div class="ed-day" data-di="${di}"><div class="ed-h"><b>${esc(dLab(d.date))}</b>${(()=>{ const A=d.askRows||[], p=A.filter(a=>(d.ask||{})[a.k]==null).length;   // 인원 확인 (2026-12-17 · 누르면 묻는 창 · 답을 바꿀 때)
          // 다 답했으면 글 없이 아이콘 단추만 (2026-12-19 운영팀 「인원 확인 n건 · 넣기 n 멘트 빼기」 · 답 안 한 것이 있으면 ⚠ 표시 그대로)
          return !A.length ? '' : p ? `<button type="button" class="tag vx-tag warn" data-askday="${di}" title="0명으로 셀 예약 · 특이사항의 올데이 패키지 · 관람 + 패키지 예약 — 눌러서 인원 확인">⚠ 인원 확인 ${p}건</button>`
            : `<button type="button" class="ic-btn vx-ic" data-askday="${di}" title="인원 확인" aria-label="인원 확인"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="m15.5 11 2 2 4-4"/></svg></button>`; })()}<span class="sp"></span><button type="button" class="btn sm" data-addrow="${di}">＋ 줄 추가</button><button type="button" class="btn sm" data-delday="${di}">이 날짜 빼기</button></div>`
        + naverSum(d.date)
        + ((d.miss||[]).length ? `<p class="nv-sum"><span class="warn">⚠ 품목관리에 없는 상품 ${d.miss.length}개: ${d.miss.map(esc).join(' · ')}</span></p>` : '')
        + `<table class="ed-t"><thead><tr><th>구분</th><th>홈페이지</th><th>네이버</th><th>인원</th><th>단체 예약 포함 (한 줄에 하나)</th><th></th></tr></thead><tbody>`
        + d.rows.map((r,ri)=>`<tr data-ri="${ri}"><td><div class="ed-c1">${SY.dragHandle()}<input data-f="${di}|${ri}|cat" data-ime="ko" value="${esc(noDay(r.cat))}"></div></td><td><input class="n" inputmode="numeric" data-f="${di}|${ri}|home" value="${+r.home||0}"></td><td><input class="n nv" inputmode="numeric" data-f="${di}|${ri}|naver" value="${+r.naver||0}"></td><td class="tot">${(+r.home||0)+(+r.naver||0)}명</td><td><textarea data-f="${di}|${ri}|groups" data-ime="ko" rows="1">${esc(r.groups||'')}</textarea></td><td><button type="button" class="ed-x" data-delrow="${di}|${ri}" title="이 줄 빼기">×</button></td></tr>`).join('')
        + `</tbody><tfoot><tr class="ed-sumrow"><td>합계</td><td>${hInput(d,di,'home')}</td><td>${hInput(d,di,'naver')}</td><td class="tot ed-sum">${totOf(d)}명</td><td></td><td></td></tr></tfoot></table></div>`; }).join('');
  }
  function paintShot(){ $('#stPrev').innerHTML=shotHTML(); requestAnimationFrame(fitPrev); }
  // 미리보기는 스크롤 없이 한눈에 (2026-11-19): 오른쪽 칸 너비 · 화면 높이(고정 헤더 · 버튼 줄 빼고)에 맞춰 통째로 줄임
  function fitPrev(){
    const box=document.querySelector('.pv-box'), v=$('#stPrev'), side=$('#stRight'); if(!box || !v || side.hidden) return;
    v.style.transform=''; v.style.width=''; box.style.height=''; box.style.width='';
    const inner=v.firstElementChild, w=(inner&&inner.offsetWidth)||v.scrollWidth, h=v.scrollHeight; if(!w || !h) return;   // 사진(.sh-wrap 800px) 크기 그대로
    const sticky=getComputedStyle(side).position==='sticky', top = sticky ? (parseFloat(getComputedStyle(side).top)||0) + (box.getBoundingClientRect().top - side.getBoundingClientRect().top) : 0;
    const availH = sticky ? Math.max(240, window.innerHeight - top - 16) : Infinity, s=Math.min(1, box.clientWidth/w, availH/h);
    if(s<1){ v.style.width=w+'px'; v.style.transform=`scale(${s})`; }
    box.style.height=Math.ceil(h*s)+'px'; box.style.width=Math.ceil(w*s)+'px';   // 미리보기 칸 = 저장되는 사진과 같은 비율 · 가운데 (2026-11-20)
  }
  window.addEventListener('resize', ()=>fitPrev());
  function render(){
    keepTwo();   // 화면을 켜 둔 채 날이 바뀌어도 오늘 · 내일만
    st.days.forEach(d=>{ d.rows=sortRows(d.rows); });   // 이미 넣어 둔 날도 같은 순서로 (2026-12-29 · 새 구분은 맨 끝 · 보이는 순서만)
    const has=st.days.length>0; $('#stClear').hidden=!has; $('#stRight').hidden=!has; st.title=TITLE;
    $('#stEdit').innerHTML = has ? `<div class="st-ed">${editHTML()}</div>` : '';
    if(has) paintShot();
    document.querySelectorAll('.ed-t textarea').forEach(t=>{ t.style.height='auto'; t.style.height=t.scrollHeight+'px'; });
    askSoon();   // 답 없는 0명 예약이 있으면 묻기 (2026-12-17 · 이 화면을 연 동안 날짜마다 한 번 · 엑셀을 넣으면 다시)
  }
  // 고치기 (칠 때마다 미리보기 · 합계만 다시)
  document.addEventListener('input', e=>{ const t=e.target;
    if(t.dataset.hd){ const [di,k]=t.dataset.hd.split('|'), d=st.days[+di]; if(!d) return; t.value=t.value.replace(/\D/g,'');
      if(t.value==='') delete d[HD[k][0]]; else d[HD[k][0]]=+t.value;   // 비우면 자동
      hPaint(t.closest('.ed-day'), d); save(); paintShot(); return; }
    const f=t.dataset.f; if(!f) return; const [di,ri,k]=f.split('|'), r=st.days[+di].rows[+ri];
    r[k] = k==='home'||k==='naver' ? (t.value=t.value.replace(/\D/g,''), +t.value||0) : t.value;
    if(t.tagName==='TEXTAREA'){ t.style.height='auto'; t.style.height=t.scrollHeight+'px'; }
    const tr=t.closest('tr'); if(tr) tr.querySelector('.tot').textContent=`${(+r.home||0)+(+r.naver||0)}명`;
    hPaint(t.closest('.ed-day'), st.days[+di]);
    save(); paintShot(); });
  document.addEventListener('focusin', e=>{ const t=e.target; if(t.dataset && t.dataset.hd) setTimeout(()=>{ if(document.activeElement===t) t.select(); }, 0); });   // 합계 칸을 누르면 숫자 전체가 골라짐 → 바로 새 숫자를 침 (2026-12-18 운영팀 「42를 37로 바꾸는데 437에서 4를 지우는 방식이라 불편」 · 비운 칸에 흐린 자동 숫자(placeholder)도 없앰 — 안 지워진 것처럼 보여서)
  document.addEventListener('focusout', e=>{ const t=e.target; if(t.dataset && t.dataset.hd && t.value===''){ const [di,k]=t.dataset.hd.split('|'), d=st.days[+di]; if(d) t.value=hAuto(d,k); } });   // 비운 채 나가면 자동 값을 보임
  document.addEventListener('click', async e=>{
    const q=e.target.closest('[data-askday]'); if(q){ const d=st.days[+q.dataset.askday]; if(d) openAsk([d], true); return; }
    const a=e.target.closest('[data-addrow]'); if(a){ st.days[+a.dataset.addrow].rows.push({cat:'', home:0, naver:0, groups:''}); save(); render(); return; }
    const x=e.target.closest('[data-delrow]'); if(x){ const [di,ri]=x.dataset.delrow.split('|').map(Number); st.days[di].rows.splice(ri,1); save(); render(); return; }
    const dd=e.target.closest('[data-delday]'); if(dd){ const d=st.days[+dd.dataset.delday]; if(!(await SY.yes(`${dLab(d.date)} 예약 현황을 뺄까요?`, '빼기'))) return; st.days.splice(+dd.dataset.delday,1); save(); render(); return; }
  });
  $('#stClear').onclick=async ()=>{ if(!(await SY.yes('만든 예약 현황과 고친 내용을 모두 지울까요?', '지우기'))) return; st={ title:st.title||'사유원 예약 현황', foot:FOOT_DEF, days:[], naver:{}, ...(st.order ? {order:st.order} : {}) }; save(); render(); };   // 구분 순서는 남김 (2026-12-19)
  // 사진으로 저장: 미리보기와 같은 표를 화면 밖에 원래 크기로 그려 PNG 로
  $('#stPng').onclick=async()=>{
    if(!st.days.length) return; if(!window.html2canvas){ toast('잠시 뒤 다시 눌러 주세요.'); return; }
    const box=$('#stShot'); box.innerHTML=shotHTML();
    try{ const cv=await html2canvas(box.firstChild, {scale:2, backgroundColor:'#f3f6f9'}); const blob=await new Promise(ok=>cv.toBlob(ok,'image/png')), a=document.createElement('a');
      const nm=st.days.length>1 ? `${st.days[0].date}~${st.days[st.days.length-1].date.slice(5)}` : st.days[0].date;
      a.href=URL.createObjectURL(blob); a.download=`사유원_예약현황_${nm}.png`; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href), 2000); toast('사진으로 저장했습니다.'); }
    catch(_){ toast('사진을 만들지 못했습니다.'); }
  };
  SY.sortable($('#stEdit'), {item:'.ed-t tbody tr', onEnd:trs=>{ const box=trs[0] && trs[0].closest('.ed-day'), d=box && st.days[+box.dataset.di]; if(d) moveOrder(d, trs); }});   // 1열 구분 끌어서 순서 바꾸기 (2026-12-19)
  SY_KIND.load().then(()=>{ if(!document.documentElement.classList.contains('sy-sorting')) render(); });   // 품목관리를 읽으면 새 구분을 맨 끝으로 (2026-12-29)
  render();   // 단체예약 목록은 안 받음 (2026-11-19 · 엑셀 표 그대로)
  pullShare(); setInterval(()=>{ if(!document.hidden) pullShare(); }, 30000); window.addEventListener("focus", pullShare);   // 팀 공유: 열 때 · 30초마다 · 돌아올 때 받음 (2026-11-21)
})();
