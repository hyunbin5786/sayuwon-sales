// !! 자동으로 합친 파일 — 직접 고치지 마세요. 소스는 js/manual/*.js, 고친 뒤 tools/build.ps1 실행 (어느 조각에 무엇이 있는지: docs/코드-지도.md 3절) !!
// ▣ js/manual/01-base.js — 고객 응대 매뉴얼(manual.html)의 바탕: 맨 위 설명(저장 모양) · 장(목차 CH · PARTS) · 서버(받기 · 저장 · 지우기 · 고친 이력)
// ===== 고객 응대 매뉴얼 (2026-11-24 · manual.html) =====
// 노션 「고객응대(주로 전화)」를 이 시스템으로 옮김. 내용은 서버 DB manual 표 (cloudflare/worker.js manualList · manualSave · manualDel · manualFilePut · manualFileGet)
// 한 줄(row) = {id, kind, cat, title, start, end, ord, data:{…}}  kind:
//   sec    장 안의 글 한 덩이 — cat = 장 키(CH) · data.body = 글 (아래 md() 모양: ## 제목 · - 목록 · 1. 번호 · **굵게** · | 표 | · ::: 색 상자 ::: · [글](주소))
//   prod   상품 — cat = 구분 · data {days 운영일, time 이용 시간, pWeek 평일, pEnd 주말·공휴일, cap 정원, deadline 예약 마감, caution 응대 주의사항, link 상세 링크, body 자세한 내용}
//   faq    응대 FAQ — title = 질문 · cat = 카테고리 · data {a 답변, boss 상급자 확인 필요} (예전 것에 body 덧붙임 · catAI 가 남아 있을 수 있음 — 2026-12-29 부터 고치면 답변 하나로 합침 · AI 표시 안 함)
//   proc   내부 업무 절차 — data {when 언제 쓰나, screen 사용 화면, owner 담당·보고, body 순서}
//   notice 올린 안내문 — data {files:[{id,name,mime}], memo, status:'정리 대기'|'제안 있음'|'반영됨'|'보류', props:[id]}
//   prop   안내문을 정리한 반영 제안 — data {noticeId, src:'AI'|'사람', status:'검토 대기'|'반영됨'|'보류', note, changes:[{op:'add'|'edit', kind, id(edit), row:{title,cat,start,end,data}}], doneAt, doneBy}
// start/end = 예전 운영 · 판매 기간 칸 — 2026-12-29 운영팀 「시즌에 대한 내용은 빼기」로 화면에서 쓰지 않음(기간 칸 · 「지난 것도 보기」 · 기간이 끝나면 숨기 없앰) · 저장된 값은 그대로 둠
// 상품(prod) — 2026-12-29 운영팀 「상품은 빼기」로 차례 · 찾기 · 더하기에서 뺌 · 자료는 DB 에 그대로
// 고칠 때마다 data.hist 에 바로 앞 내용을 남김 (최근 30개 · 자세히 보기의 「고친 이력」에서 되돌리기)
// 찾기: 서버 · AI 없이 이 화면 안에서 — 낱말 · 문장 모두. 조사 떼기 · 비슷한 말(SYN) · 붙여 쓰기 무시 · 제목에 있으면 더 높게 · 가장 맞는 것 하나를 크게 + 나머지 목록
// 나중 과제 (docs 35절): 멤버 권한 — 모두 고칠 수 있게 두었음. 관리자 검토 후 반영으로 바꿀 자리 = canApprove()
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc, user = SY.user() || {};
  const today = () => opsToday();
  let rows = [], loaded = false, view = location.hash.slice(1) || 'home', faqCat = '', busy = false;
  const toast = (m, ms=2800) => SY.toast(m, ms), st = (t, c) => SY.saveSt(t, c, null, 'mn-st');   // 알림 · 저장 상태 = 공통 (js/common.js)
  const canApprove = () => true;   // TODO(멤버 권한): 관리자만 「반영」 — docs 35절
  if($('#me')) $('#me').textContent = user.name || '';   // 다른 화면 머리줄과 같게 이름만 (2026-12-29)

  // ---------- 장 (목차) ----------
  // 장 = 글이 붙는 자리(sec 의 cat 키 · 저장된 값이라 바꾸지 않음). 화면 차례는 아래 PARTS 4묶음 (2026-11-24 재구성)
  const CH = [
    ['intro','처음 읽기'],['call','전화 받는 순서'],['dont','절대 하지 말 것'],['glance','한눈에 보기'],['prod','상품'],['faq','응대 FAQ'],
    ['rule','공통 규정'],['trans','교통 · 숙박'],['ticket','매표소 응대'],['proc','내부 업무 절차'],['link','자주 쓰는 링크'],
  ];
  const CH_NAME = Object.fromEntries(CH);
  // 차례 (2026-11-24 다시 나눔): 1. 응대 기본(전화 받는 순서 · 절대 하지 말 것 · 한눈에 보기) 2. 상품 3. 응대 FAQ(손님이 묻는 것은 모두 여기 — 예전 공통 규정 · 교통 · 숙박 글은 FAQ로 옮김) 4. 내부 업무 절차(절차 · 자주 쓰는 링크 · 매표소 응대는 절차로)
  //   rule · trans · ticket 장 키는 예전 글 자리라 CH 에만 남김 (지금 글 없음) · 「처음 읽기」(intro)는 보이지 않음 (2026-11-24 지움 · 찾기에도 안 나옴)
  const PARTS = [['p1','1. 응대 기본',['call','dont','glance','link']],['p3','2. 응대 FAQ',['faq']],['p4','3. 내부 업무 절차',['proc']]]   // 자주 쓰는 링크는 응대 기본으로 (2026-12-29);   // 「2. 상품」 은 뺌 (2026-12-29 · 묶음 열쇠 p3 · p4 는 주소 #p3 · #p4 가 그대로 돌게 둠)
  const PART_NAME = Object.fromEntries(PARTS.map(p=>[p[0],p[1]]));
  const partOf = k => (PARTS.find(p=>p[2].includes(k))||[])[0] || '';
  const chLabel = k => partOf(k) ? `${PART_NAME[partOf(k)]} › ${CH_NAME[k]}` : CH_NAME[k]||k;
  const toView = h => !h || h==='home' ? 'home' : h==='notice' || PART_NAME[h] ? h : partOf(h) || 'home';   // 예전 주소(#prod · #intro …)도 그 묶음으로
  view = toView(view);
  let pendingJump = PART_NAME[view] && view!==PARTS[0][0] ? 'pt-'+view : null;   // 주소 #p3 으로 열면 그 묶음으로 내려감 (2026-12-29 「전체 보기」 없앰 · 늘 한 화면에 모두)
  const PROD_CATS = ['관람','관람+식사','체험 프로그램','카페·식당','대관'];
  const FAQ_CATS = ['운영·관람','예약','결제·환불','우천·날씨','할인','입장·반입','관람권','식사·카페','프로그램·도슨트','단체·대관','교통·주차','숙박','기타'];   // FAQ 카테고리 차례 (2026-11-24) · 없는 것은 뒤에 가나다순
  const fcatSort = (a,b) => (FAQ_CATS.indexOf(a)+1||99)-(FAQ_CATS.indexOf(b)+1||99) || a.localeCompare(b,'ko');

  // ---------- 서버 ----------
  async function load(quiet){
    if(!quiet) st('불러오는 중…','');
    if(!loaded){ nav(); $('#main').innerHTML=skelMain(); }   // 받는 동안: 차례는 진짜(장 이름은 코드에 있음) · 본문은 받은 뒤와 같은 묶음 제목 · 장 카드 안에 스켈레톤 (2026-12-30 · 02-render skelMain · js/common.js SY.skel)
    try{ const j=await SY.call({action:'manualList'}); rows=(j.items||[]).map(r=>({...r, data: typeof r.data==='string' ? (()=>{ try{ return JSON.parse(r.data||'{}'); }catch(_){ return {}; } })() : (r.data||{})}));
      trashRow=rows.find(r=>r.id===TRASH_ID)||null; cfgRow=rows.find(r=>r.id===CFG_ID)||null; rows=rows.filter(r=>r.id!==TRASH_ID && r.id!==CFG_ID); loaded=true; st('',''); buildIndex(); paint(); }
    catch(e){ st(e.code==='bad_action' ? '서버(Cloudflare)를 새 코드로 올려야 합니다' : e.code==='bad_key' ? SY.authFail() : '불러오지 못함','bad');
      if(!loaded) $('#main').innerHTML = `<div class="mn-empty"><p><b>매뉴얼을 불러오지 못했습니다.</b></p><p class="hint">${e.code==='bad_action' ? '서버(Cloudflare Worker)에 cloudflare/worker.js 새 코드를 붙여 넣어 주세요 (manual 표).' : esc(e.code||e.message)}</p></div>`; }
  }
  async function save(list, what){   // list: 고친 줄들 (전체 모양) · 40줄씩 나눠 보냄
    st('저장 중…','');
    try{ for(let i=0;i<list.length;i+=40) await SY.call({action:'manualSave', rows:list.slice(i,i+40).map(r=>({...r, data:JSON.stringify(r.data||{})}))});
      list.forEach(r=>{ const i=rows.findIndex(x=>x.id===r.id), nr={...r, updated:new Date().toISOString(), by:user.name||''}; if(i>=0) rows[i]=nr; else rows.push(nr); });
      st(`저장됨 ${new Date().toTimeString().slice(0,5)}${what?' · '+what:''}`,'ok'); buildIndex(); return true; }
    catch(e){ st('저장 못 함','bad'); toast(e.code==='bad_key' ? SY.authFail() : e.code==='bad_action' ? '서버(Cloudflare)를 새 코드로 올려야 저장됩니다.' : '저장하지 못했습니다: '+(e.code||e.message), 4500); return false; }
  }
  // 삭제된 항목 (2026-12-28 QA · 운영팀 「삭제해도 되살릴 수 없는 곳은 삭제된 ○○ 목록 + 되살리기」 · 철칙 2): 지우기 전에 그 줄을 휴지통 줄(id mtrash0 · kind prop · 화면 목록에는 안 나옴)의 data.trash 에 담아 둠
  //  서버의 manualDel 은 지운 표시만 하고 줄은 남김 → 되살리기 = 같은 id 로 다시 저장(manualSave 가 지운 표시를 지움) · 담는 것은 고친 이력 최근 5개까지 · 최근 100개
  const TRASH_ID='mtrash0'; let trashRow=null;
  // 매뉴얼 담당 (2026-12-29 운영팀 「담당자를 지정해서 그 담당자만 수정 · 나머지는 보기만」) — 설정 줄(id mcfg0 · kind prop · 목록에는 안 나옴)의 data.owners 「A, B」
  //  담당이 없으면 모두 고칠 수 있음(처음 정할 수 있게) · 관리자는 늘 고칠 수 있음(담당이 비어 막히지 않게) · 담당을 바꾸는 것도 고칠 수 있는 사람만
  const CFG_ID='mcfg0'; let cfgRow=null;
  const mnOwners = () => SY.names((cfgRow && cfgRow.data && cfgRow.data.owners) || '');
  const mayEdit = () => { const o=mnOwners(), me=String((SY.user()||{}).name||'').trim(); return !o.length || o.includes(me) || !!(SY_TEAM.admin && SY_TEAM.admin()); };
  async function ownersSave(list){ const r={id:CFG_ID, kind:'prop', title:'매뉴얼 설정', cat:'', start:'', end:'', ord:0, data:{...((cfgRow && cfgRow.data)||{}), owners:list.join(', ')}};
    try{ await SY.call({action:'manualSave', rows:[{...r, data:JSON.stringify(r.data)}]}); cfgRow=r; st('저장됨 · 매뉴얼 담당','ok'); return true; }
    catch(e){ toast('담당을 저장하지 못했습니다: '+(e.code||e.message)); return false; } }
  const trashList = () => (trashRow && Array.isArray(trashRow.data.trash)) ? trashRow.data.trash : [];
  async function trashPut(list){
    const keep=list.slice(0,100); while(keep.length>1 && JSON.stringify(keep).length>180000) keep.pop();
    const tr={id:TRASH_ID, kind:'prop', title:'삭제된 항목', cat:'', start:'', end:'', ord:0, data:{trash:keep}};
    await SY.call({action:'manualSave', rows:[{...tr, data:JSON.stringify(tr.data)}]}); trashRow=tr; }
  async function remove(ids, what){
    try{ const gone=rows.filter(r=>ids.includes(r.id)).map(r=>{ const d={...(r.data||{})}; if(Array.isArray(d.hist)) d.hist=d.hist.slice(-5); return {...r, data:d, deleted:new Date().toISOString(), deletedBy:user.name||''}; });
      if(gone.length) await trashPut([...gone, ...trashList().filter(x=>!ids.includes(x.id))]);
      await SY.call({action:'manualDel', ids}); rows=rows.filter(r=>!ids.includes(r.id)); buildIndex(); st('지움 · '+what,'ok'); return true; }
    catch(e){ toast('지우지 못했습니다: '+(e.code||e.message)); return false; }
  }
  async function restore(id){
    const t=trashList().find(x=>x.id===id); if(!t) return false;
    const {deleted, deletedBy, updated, by, ...back}=t;
    try{ await SY.call({action:'manualSave', rows:[{...back, data:JSON.stringify(back.data||{})}]});
      await trashPut(trashList().filter(x=>x.id!==id));
      rows=[...rows.filter(r=>r.id!==id), {...back, updated:new Date().toISOString(), by:user.name||''}]; buildIndex(); st('되살림 · '+(back.title||'').slice(0,30),'ok'); return true; }
    catch(e){ toast('되살리지 못했습니다: '+(e.code||e.message)); return false; }
  }
  const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
  const withHist = (old, next) => { const {hist, ...od}=old.data||{}; const h=[...(hist||[]), {at:new Date().toISOString(), by:user.name||'', title:old.title, cat:old.cat, start:old.start, end:old.end, data:od}].slice(-30); return {...next, data:{...next.data, hist:h}}; };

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
      const lv=!raw && l.match(/^\s*\{\{\s*([가-힣]+)\s*\}\}\s*$/); if(lv && LIVE[lv[1]]){ out+=`<div class="mn-tok" data-tok="${lv[1]}">${liveHTML(lv[1])}</div>`; i++; continue; }   // 덩어리째 (고칠 때도 보이던 그대로 · 고칠 수 없음 · h2m 이 {{이름}} 으로 되돌림)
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
  function liveLoad(){ if(liveAsk) return; liveAsk=true; const set=items=>{ if(!Array.isArray(items)) return; LIVE_ITEMS=items; if(loaded && !LE) paint(); mvHomeList(); if(peekId && !LE && !$('#peek').hidden && faqMents((rows.find(x=>x.id===peekId)||{}).data).length) peek(peekId); };   // 3열 멘트 목록 · 3열 FAQ 의 멘트 줄도 새 자료로
    SY.listCached().then(set).catch(()=>{}); SY.list().then(j=>set(j && j.items)).catch(()=>{ if(!LIVE_ITEMS){ LIVE_ITEMS=[]; if(loaded && !LE) paint(); mvHomeList(); } }); }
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
    // 기업 프로모션 · 협업 여행사는 표로 옮기지 않고 그 화면으로 가는 링크만 (2026-12-29 운영팀 「표로 넣지 말고 그냥 페이지로 들어가도록 링크만」)
    기업프로모션: () => goLink('promo.html', '기업 프로모션 할인'),
    협업여행사: () => goLink('agency.html', '협업 여행사 할인 현황'),
  };
  const LINK_ONLY = ['기업프로모션','협업여행사'];
  const goLink = (href, name) => `<p class="mn-golink"><a href="${href}">${esc(name)}</a>${SY.openIcon('', {href, label:name+' 열기', sm:1})}</p>`;
  function liveHTML(k){ if(LINK_ONLY.includes(k)) return LIVE[k](); liveLoad(); if(!LIVE_ITEMS) return '<p><span class="sy-spin" role="status" aria-label="불러오는 중"></span></p>'; try{ return LIVE[k](); }catch(_){ return ''; } }
  const won = n => n==null || n==='' ? '' : Number(n).toLocaleString('ko-KR')+'원';
  const catCls = c => 'c-'+String(c||'').replace(/[\s+·]/g,'');

  // ---------- 화면 ----------
  function nav(){
    const nP=byKind('prop').filter(p=>(p.data.status||'검토 대기')==='검토 대기').length, nN=byKind('notice').filter(n=>(n.data.status||'정리 대기')==='정리 대기').length;
    const cnt = k => k==='faq' ? byKind('faq').length : k==='proc' ? byKind('proc').length : 0;
    $('#nav').innerHTML = `<div class="mn-nav-h">차례</div>`
      + PARTS.map(([pk,pn,subs])=>`<a data-go="${pk}" class="pt">${esc(pn)}${subs.length===1&&cnt(subs[0])?`<span class="n">${cnt(subs[0])}</span>`:''}</a>`   // 장이 하나뿐인 묶음(2. 응대 FAQ)은 아래 줄 없이
        + (subs.length>1 ? subs.map(k=>`<a data-go="${pk}" data-jump="${k}" class="sub">${esc(CH_NAME[k])}${cnt(k)?`<span class="n">${cnt(k)}</span>`:''}</a>`
          + (t=>t.length>1 ? t.map(r=>`<a data-go="${pk}" data-jump="r-${esc(r.id)}" class="sub2">${esc(r.title)}</a>`).join('') : '')(secBlocks(k).filter(r=>String(r.title||'').trim()))).join('') : '')).join('')   // 한 장에 제목 있는 글이 둘 이상이면 그 제목들도 차례에 (2026-12-29 운영팀 「한눈에 보기 아래 제목들이 1열과 연계」)
      + `<hr><a data-go="notice" class="${view==='notice'?'on':''}">안내문 · 반영${nP+nN?`<span class="n hot">${nP+nN}</span>`:''}</a>`
      + `<a data-trash="1" role="button" tabindex="0">삭제된 항목${trashList().length?`<span class="n">${trashList().length}</span>`:''}</a>`;
  }
  const secBlocks = k => byKind('sec').filter(r=>r.cat===k);
  const blockHTML = r => `<div class="mn-blk" id="r-${esc(r.id)}" data-ed="${esc(r.id)}"><button type="button" class="ic-btn mn-del" data-del="${esc(r.id)}" title="지우기" aria-label="지우기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg></button>${r.title?`<h3><span class="mn-t">${esc(r.title)}</span></h3>`:''}<div class="md">${md(r.data.body)}</div></div>`;   // 누르면 보이던 모양 그대로 고침 (03-edit 「노션처럼」 · 「고치기」 단추 없앰 2026-12-29 · 지우기는 올리면 보이는 쓰레기통)
  // 더하기 단추: FAQ · 절차 장만 (2026-12-29 운영팀 「글 더하기 버튼은 없어도 될 듯」 — 글은 있는 글 안에서 제목 · 문단을 더해 고침 · 빈 장은 빈 글을 눌러 바로 적음)
  const addBtn = k => k==='faq' ? `<button type="button" class="btn primary sm" data-add="faq">＋ FAQ 더하기</button>` : k==='proc' ? `<button type="button" class="btn primary sm" data-add="proc">＋ 절차 더하기</button>` : '';
  function chapter(k, solo){   // solo: 묶음에 장이 하나뿐 → 장 이름 · 더하기 단추는 묶음 제목 줄에 (카드 안에 빈 줄을 두지 않음)
    const secs=secBlocks(k);
    let h=`<section class="mn-sec" id="ch-${k}">${solo ? '' : `<h2>${esc(CH_NAME[k])}<span class="sp"></span>${addBtn(k)}</h2>`}${secs.map(blockHTML).join('')}`;
    if(k==='faq') h+=faqHTML(); if(k==='proc') h+=procHTML();
    if(!secs.length && !['faq','proc'].includes(k)) h+=`<div class="mn-blk mn-newblk" data-newsec="${k}"><p class="hint">아직 글이 없습니다.</p></div>`;   // PC 에서 누르면 빈 글이 생겨 바로 적음
    return h+'</section>';
  }
  // 상품 카드 · 상품 목록(prodCard · prodHTML)은 없앰 — 2026-12-29 운영팀 「상품은 빼기」
  function faqItem(r, open){ const d=r.data||{};
    return `<details class="fq" id="r-${esc(r.id)}"${open?' open':''}><summary data-fq="${esc(r.id)}"><span class="q">${esc(r.title)}</span>${d.boss?'<span class="tag boss">상급자 확인 필요</span>':''}${r.cat && !faqCat?`<span class="tag">${esc(r.cat)}</span>`:''}</summary>`
      + `<div class="a" data-ed="${esc(r.id)}"><div class="md">${md(d.a)}${d.body?md(d.body):''}</div>${faqMentHTML(d)}</div></details>`; }
  function faqHTML(){
    const all=byKind('faq'), cats=[...new Set(all.map(r=>r.cat||'(카테고리 없음)'))].sort(fcatSort);
    const L=all.filter(r=>!faqCat || (r.cat||'(카테고리 없음)')===faqCat);
    return `<div class="fq-cats"><button type="button" class="chip${!faqCat?' on':''}" data-fcat="">전체<small>${all.length}</small></button>${cats.map(c=>`<button type="button" class="chip${faqCat===c?' on':''}" data-fcat="${esc(c)}">${esc(c)}<small>${all.filter(r=>(r.cat||'(카테고리 없음)')===c).length}</small></button>`).join('')}</div>`
      + (L.length ? L.map(r=>faqItem(r,false)).join('') : '<p class="hint">FAQ가 없습니다.</p>');
  }
  function procHTML(){ const L=byKind('proc');
    return L.length ? L.map(r=>`<div class="pr" data-peek="${esc(r.id)}" tabindex="0"><b>${esc(r.title)}</b><div class="w">${r.data.when?'언제: '+inline(r.data.when):''}${r.data.screen?' · 화면: '+inline(r.data.screen):''}${r.data.owner?' · 담당: '+inline(r.data.owner):''}</div></div>`).join('') : '<p class="hint">절차가 없습니다.</p>'; }

  // 머리줄 「담당」 (헌법 서른 ② · SY.whoBtn) — 고칠 수 있는 사람만 바꿈 · 휴대폰은 숨김
  function ownBtn(){ const old=document.querySelector('header [data-mnown],#mnOwn'); if(!old) return; const o=mnOwners(), t=document.createElement('template');
    t.innerHTML=SY.whoBtn({sel:o, names:[...new Set([...mnMembers, ...o])].sort((a, c)=>a.localeCompare(c,'ko')), def:'없음', attrs:'data-mnown="1"'+(mayEdit()?'':' disabled'), cls:'sy-albtn mn-own', title:o.length ? '매뉴얼 담당(이 사람만 고침): '+o.join(', ') : '매뉴얼 담당 고르기 — 정하면 그 사람만 고칠 수 있음', team:1});
    const x=t.content.firstElementChild; x.textContent='담당 · '+(o.length ? o[0]+(o.length>1 ? ` 외 ${o.length-1}` : '') : '없음'); old.replaceWith(x); }   // 머리줄 「담당 · 이름 ▾」 (dailyguard 와 같은 모양)
  let mnMembers=[]; SY.call({action:'members'}).then(j=>{ mnMembers=(j.members||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean); ownBtn(); }).catch(()=>{});
  // 받는 동안 본문 (2026-12-30 운영팀 「스켈레톤 로딩이 현재에 맞게」): 받은 뒤와 같은 자리 — 첫 묶음 제목(1. 응대 기본) · 장마다 같은 카드(.mn-sec)와 장 이름 · 그 안의 글 줄만 회색(SY.skel)
  const SKEL_N = {call:3, dont:2, glance:8, link:3};   // 장마다 회색 줄 수 (흔한 글 길이)
  const skelMain = () => { const [, pn, subs]=PARTS[0];
    return `<div class="mn-part"><h1 class="mn-ph"><span>${esc(pn)}</span></h1>${subs.map((k, i)=>`<section class="mn-sec"><h2>${esc(CH_NAME[k])}</h2>${SY.skel('text', SKEL_N[k]||3, {label:i ? '불러오는 중' : '매뉴얼을 불러오는 중'})}</section>`).join('')}</div>`; };
  function paint(){
    document.documentElement.classList.toggle('mn-ro', !mayEdit()); ownBtn();
    nav();
    if(!loaded) return;
    const q=$('#q').value.trim(); document.body.classList.toggle('mn-searching', !!q);
    if(q){ $('#main').innerHTML=searchHTML(q); markIn($('#main'), lastTerms); return; }
    if(view==='notice'){ $('#main').innerHTML=noticeHTML(); return; }
    // 넓은 화면(1200 부터)은 세 열: 차례 | 본문 | 자세히 보기(#peek — FAQ · 절차를 누르면 그 자리에) (2026-12-29 운영팀 「1열은 지금처럼 좁고 2열이 메인 · 3열에는 2열에서 눌러서 자세히 보기」 · css/manual.css 「세 열」)
    const part = ([pk,pn,subs]) => `<div class="mn-part" id="pt-${pk}"><h1 class="mn-ph"><span>${esc(pn)}</span>${subs.length===1 ? addBtn(subs[0]) : ''}</h1>${subs.map(k=>chapter(k, subs.length===1)).join('')}</div>`;
    const empty = !rows.filter(r=>['sec','prod','faq','proc'].includes(r.kind)).length;   // 비어 있어도 장 · 「＋ 더하기」 단추는 보이게 (2026-12-28 QA · 예전엔 불러오기 상자만 보여 직접 적을 수 없었음)
    $('#main').innerHTML = (empty ? emptyHTML() : '') + PARTS.map(part).join('');   // 늘 모든 묶음을 한 화면에 · 차례는 스크롤한 자리를 따라 표시 (2026-12-29 운영팀 「전체 보기를 없애고 · 스크롤 되는 것을 보고 차례에서 선택된 영역을 다르게」)
    peekMark();
    if(pendingJump){ const el=document.getElementById(pendingJump); pendingJump=null; if(el) el.scrollIntoView({block:'start'}); }
    requestAnimationFrame(spy);
  }
  // 차례 따라가기: 본문을 스크롤하면 지금 읽는 묶음(.on) · 장 · 글 제목(.cur)을 차례에 표시
  function spy(){ const N=$('#nav'); if(!N) return; N.querySelectorAll('a.on,a.cur').forEach(a=>{ if(a.dataset.go!=='notice') a.classList.remove('on','cur'); });
    if(view==='notice' || $('#q').value.trim()) return;
    const M=mainScr(), vb=M ? M.getBoundingClientRect().bottom : innerHeight;   // PC = 본문 칸이 스크롤 상자 (2026-12-29 화면 전체 스크롤 없음) · 휴대폰 = 페이지
    const top=M ? M.getBoundingClientRect().top+80 : (document.querySelector('body > header')?.offsetHeight||0)+($('.mn-top')?.offsetHeight||0)+80, bottom=M ? M.scrollTop+M.clientHeight>=M.scrollHeight-2 : scrollY+innerHeight>=document.documentElement.scrollHeight-2;
    let cur=spyPin && spyPin.isConnected ? spyPin : null;   // 차례를 눌러 옮긴 곳은 사람이 다시 스크롤할 때까지 그대로 (맨 아래라 더 못 내려가도)
    if(!cur) N.querySelectorAll('a[data-go]:not([data-go=notice])').forEach(a=>{ const id=a.dataset.jump ? (/^r-/.test(a.dataset.jump) ? a.dataset.jump : 'ch-'+a.dataset.jump) : 'pt-'+a.dataset.go, el=document.getElementById(id); if(!el) return;
      if(el.getBoundingClientRect().top<=top+(bottom ? (vb-top)/3 : 0)) cur=a; });
    if(!cur) cur=N.querySelector('a.pt'); if(!cur) return;
    N.querySelector(`a.pt[data-go="${cur.dataset.go}"]`)?.classList.add('on'); if(!cur.classList.contains('pt')) cur.classList.add('cur'); }
  let spyPin=null; ['wheel','touchmove','keydown'].forEach(ev=>addEventListener(ev, e=>{ if(spyPin && !(ev==='keydown' && !/^(Arrow|Page|Home|End| )/.test(e.key))) spyPin=null; }, {passive:true}));
  // 본문 스크롤 상자: PC(화면 맞춤 sy-fit 이 켜졌을 때)는 #main · 휴대폰은 없음(페이지) · 맨 위로 = 둘 다
  const mainScr = () => { const m=$('#main'); return m && m.closest('.sy-fit.on') ? m : null; };
  const mainTop = () => { window.scrollTo(0,0); const m=$('#main'); if(m) m.scrollTop=0; };
  let spyT=0; addEventListener('scroll', e=>{ if(e.target!==document && !(e.target && e.target.id==='main')) return; if(!spyT) spyT=setTimeout(()=>{ spyT=0; spy(); }, 60); }, {passive:true, capture:true}); addEventListener('resize', ()=>requestAnimationFrame(spy));
  function jump(k){ const el=document.getElementById(/^r-/.test(k) ? k : 'ch-'+k); if(el) el.scrollIntoView({block:'start'}); }
  const emptyHTML = () => `<div class="mn-empty"><p><b>아직 매뉴얼 내용이 없습니다.</b></p><p class="hint">노션에서 옮긴 파일(<code>manual-import.json</code>)을 불러오면 글 · FAQ · 내부 절차가 한 번에 들어갑니다.</p>`
    + `<p><label class="btn primary">매뉴얼 파일 불러오기<input type="file" id="impFile" accept=".json" hidden></label></p></div>`;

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
  const mvOrder = L => L.filter(mvLive).map((m, i)=>({m, i})).sort((a, b)=>(!!b.m.lock-!!a.m.lock) || (!!b.m.fav-!!a.m.fav) || a.i-b.i).map(o=>o.m);   // 신청서 링크 멘트 → 즐겨찾기 → 나머지 (멘트 화면과 같음)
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
    rows.forEach(r=>{ const d=r.data||{};   // 상품(prod)은 찾기에서 뺌 · 기간이 지난 것도 똑같이 (2026-12-29 운영팀 「상품은 빼기」 · 「시즌에 대한 내용은 빼기」)
      if(r.kind==='faq') DOCS.push({r, kind:'faq', title:r.title, cat:r.cat, key:d.a||'', body:d.body||''});
      else if(r.kind==='proc') DOCS.push({r, kind:'proc', title:r.title, cat:'', key:[d.when,d.screen,d.owner].join(' '), body:d.body||''});
      else if(r.kind==='sec' && r.cat!=='intro' && r.cat!=='prod'){   // 글은 작은 제목(##)마다 · 너무 길면 문단 묶음으로 나눔
        const parts=[]; let cur={h:r.title||'', lines:[]};
        String(d.body||'').split('\n').forEach(l=>{ const h=l.match(/^#{1,4}\s+(.*)$/); if(h){ if(cur.lines.join('').trim()) parts.push(cur); cur={h:h[1], lines:[]}; } else cur.lines.push(l); });
        if(cur.lines.join('').trim()) parts.push(cur);
        parts.forEach((p,i)=>{ const txt=p.lines.join('\n'); const chunks=txt.length>900 ? txt.split(/\n\s*\n/).reduce((a,b)=>{ if(!a.length || a[a.length-1].length+b.length>700) a.push(b); else a[a.length-1]+='\n\n'+b; return a; },[]) : [txt];
          chunks.forEach((c,j)=>DOCS.push({r, kind:'sec', title:[CH_NAME[r.cat]||'', r.title, p.h!==r.title?p.h:''].filter(Boolean).join(' › '), cat:'', key:'', body:c, part:i+'.'+j})); });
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
    if(doc.kind==='faq') s*=1.12;
    return s; }
  function searchHTML(q){
    const groups=terms(q); lastTerms=[...new Set(groups.flatMap(g=>g.words))].filter(w=>w.length>=2 || SYN.some(s=>s.includes(w)));
    const intent={price:/얼마|가격|요금|금액|비용|원\b|관람료/.test(q)};
    const R=DOCS.map(d=>({d, s:score(d, groups, intent)})).filter(x=>x.s>0.6).sort((a,b)=>b.s-a.s);
    const seen=new Set(), L=R.filter(x=>{ const k=x.d.r.id+(x.d.kind==='sec'?':'+x.d.part:''); if(seen.has(k)) return false; seen.add(k); return true; }).slice(0,25);
    if(!L.length) return `<div class="sr-none"><b>「${esc(q)}」에 맞는 내용을 찾지 못했습니다.</b><p class="hint">다른 말로 바꿔 보세요 (예: 「유모차」 → 「휠체어 유모차 반입」). 매뉴얼에 없는 내용이면 <b>답하지 말고</b> "확인 후 연락드리겠습니다" → 상급자 확인 → 콜백.</p></div>`;
    const top=L[0], rest=L.slice(1);
    const label = d => `${d.kind==='faq'?'FAQ':d.kind==='proc'?'내부 절차':'매뉴얼'}${d.cat?' · '+esc(d.cat):''}${d.kind==='faq'&&d.r.data.boss?' <span class="tag boss">상급자 확인 필요</span>':''}${/\[확인 필요\]/.test(d.key+d.body+d.title)?' <span class="chk">[확인 필요] 있음</span>':''}`;
    const full = d => d.kind==='faq' ? `<h3>Q. ${esc(d.title)}</h3><div class="md">${md(d.r.data.a)}${md(d.r.data.body)}</div>`
      : d.kind==='proc' ? `<h3>${esc(d.title)}</h3><div class="md">${md(d.r.data.body)}</div>`
      : `<h3>${esc(d.title)}</h3><div class="md">${md(d.body)}</div>`;
    const snip = d => { const t=(d.kind==='faq' ? d.r.data.a : d.body)||''; return esc(String(t).replace(/^:::.*$/gm,'').replace(/^\s*\|?\s*:?-{2,}.*$/gm,'').replace(/[#*|>]+/g,' ').replace(/\n{2,}/g,'\n').trim().slice(0,220)); };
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
    if(r.kind==='proc'){ view=partOf(r.kind); paint(); peek(id); return; }
    view = partOf(r.kind==='faq' ? 'faq' : r.cat) || 'home'; if(r.kind==='faq') faqCat='';
    paint(); const el=document.getElementById('r-'+id); if(el){ if(el.tagName==='DETAILS') el.open=true; el.scrollIntoView({block:'center'}); el.style.outline='3px solid var(--yellow-82)'; setTimeout(()=>el.style.outline='',2200); } }

// ▣ js/manual/05-notice.js — 안내문 · 반영 제안 · Claude Code 에 맡길 묶음 내려받기 · 불러오기(노션 옮긴 파일 · 정리 결과)
  // ---------- 안내문 · 반영 제안 ----------
  const fileIcon = () => '<svg class="nt-fic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>';   // 파일 그림은 선 그림 하나 (2026-12-28 QA · 이모지 대신 · 헌법 열)
  function noticeHTML(){
    const N=byKind('notice').sort((a,b)=>String(b.updated).localeCompare(String(a.updated))), P=byKind('prop');
    const propOf = n => P.filter(p=>p.data.noticeId===n.id);
    const nst = n => n.data.status||'정리 대기', pst = p => p.data.status||'검토 대기';
    const wait=P.filter(p=>pst(p)==='검토 대기');
    return `<section class="mn-sec"><h2>안내문 · 반영</h2>`
      + `<div class="nt-up"><label>제목<input id="ntTitle" placeholder="예: 26/27 겨울 시즌 상품 안내" data-ime="ko"></label><label>파일 (여러 개 · 10MB까지)<input type="file" id="ntFiles" multiple accept="image/*,.pdf,.docx,.txt"></label>`
      + `<label class="full">메모 · 글로 된 안내 (붙여 넣어도 됨)<textarea id="ntMemo" data-ime="ko" placeholder="예: 12/1부터 판매 · 기존 사담 런치를 대체하는지 확인 중"></textarea></label><div class="row"><span class="hint" id="ntSt"></span><button type="button" class="btn primary" id="ntSave">안내문 올리기</button></div></div>`
      + `<div class="cc-box"><b>AI(Claude Code)로 정리하기</b><ol>`
      + `<li><button type="button" class="btn primary sm" id="ccOut">정리 대기 안내문 내려받기</button></li>`
      + `<li><label class="btn primary sm" style="display:inline-flex">정리 결과 불러오기 (JSON)<input type="file" id="impFile" accept=".json" hidden></label></li></ol>`
      + `</div></section>`
      + `<section class="mn-sec"><h2>반영 제안 <small>검토 대기 ${wait.length}개</small></h2>${P.length ? P.sort((a,b)=>(pst(a)==='검토 대기'?0:1)-(pst(b)==='검토 대기'?0:1) || String(b.updated).localeCompare(String(a.updated))).map(propHTML).join('') : '<p class="hint">아직 없습니다.</p>'}</section>`
      + `<section class="mn-sec"><h2>올린 안내문 <small>${N.length}개</small></h2>${N.length ? N.map(n=>`<div class="nt"><div class="h"><b>${esc(n.title||'(제목 없음)')}</b><span class="st-tag${nst(n)==='반영됨'?' done':nst(n)==='보류'?' hold':''}">${esc(nst(n))}</span><span class="hint">${esc(n.by||'')} · ${esc(SY.atYmd(n.updated))}</span></div>`
          + `<div class="files">${(n.data.files||[]).map(f=>`<button type="button" data-file="${esc(f.id)}" data-fname="${esc(f.name)}">${fileIcon(f.mime)} ${esc(f.name)}</button>`).join('')}</div>${n.data.memo?`<div class="memo">${esc(n.data.memo)}</div>`:''}`
          + `<div class="pp-acts" style="display:flex;gap:6px;justify-content:flex-end;margin-top:6px">${propOf(n).length?`<span class="hint">제안 ${propOf(n).length}개</span>`:''}<button type="button" class="btn primary sm" data-nselff="${esc(n.id)}">직접 정리 (FAQ로)</button><button type="button" class="btn sm" data-nhold="${esc(n.id)}">${nst(n)==='보류'?'보류 풀기':'보류'}</button><button type="button" class="btn sm" data-del="${esc(n.id)}">지우기</button></div></div>`).join('') : '<p class="hint">아직 올린 안내문이 없습니다.</p>'}</section>`;
  }
  const FIELD_L = {title:'이름 · 질문', cat:'구분', days:'운영일', time:'이용 시간', pWeek:'평일', pEnd:'주말·공휴일', cap:'정원', deadline:'예약 마감', caution:'응대 주의사항', link:'상세 링크', body:'자세한 내용', a:'답변', boss:'상급자 확인', when:'언제 쓰나', screen:'사용 화면', owner:'담당 · 보고'};
  const flat = r => r ? {title:r.title, cat:r.cat, start:r.start, end:r.end, ...Object.fromEntries(Object.entries(r.data||{}).filter(([k])=>!['hist','catAI'].includes(k)))} : {};
  function propHTML(p){ const d=p.data, s=d.status||'검토 대기', open=s==='검토 대기';
    const chs=(d.changes||[]).map((c,i)=>{ const cur=c.op==='edit' ? rows.find(x=>x.id===c.id) : null, a=c.before || flat(cur), b={...a, ...Object.fromEntries(Object.entries(flat(c.row)).filter(([,v])=>v!==undefined))};   // 고침 제안에 없는 칸은 그대로
      const keys=Object.keys(FIELD_L).filter(k=>String(a[k]??'')!==String(b[k]??''));
      return `<div class="ch"><div class="t">${open?`<input type="checkbox" data-pch="${esc(p.id)}" data-i="${i}" checked> `:''}${c.op==='edit'?'고침':'새로'} ${KIND_NAME[c.kind]||c.kind} · ${esc(b.title||CH_NAME[b.cat]||'')}${c.op==='edit'&&!cur?' <span class="chk">원래 항목이 없음</span>':''}</div>`
        + `<table>${keys.map(k=>`<tr><th>${FIELD_L[k]}</th>${c.op==='edit'?`<td class="old">${esc(fmtV(k,a[k]))}</td>`:''}<td class="new">${esc(fmtV(k,b[k]))}</td></tr>`).join('') || '<tr><td class="hint">바뀌는 칸 없음</td></tr>'}</table></div>`; }).join('');
    return `<div class="pp${s==='반영됨'?' done':s==='보류'?' hold':''}"><div class="h"><b>${esc(p.title||'반영 제안')}</b><span class="st-tag${s==='반영됨'?' done':s==='보류'?' hold':''}">${esc(s)}</span><span class="hint">${esc(d.src||'')} · ${esc(p.by||'')} · ${esc(SY.atYmd(p.updated))}${d.doneBy?` · ${esc(s)}: ${esc(d.doneBy)}`:''}</span></div>`
      + (d.note?`<div class="md">${md(d.note)}</div>`:'') + chs
      + (open?`<div class="acts"><button type="button" class="btn sm" data-phold="${esc(p.id)}">보류</button><button type="button" class="btn primary" data-papply="${esc(p.id)}">체크한 것 반영</button></div>`:'') + `</div>`; }
  const fmtV = (k,v) => v==null||v==='' ? '(비움)' : (k==='pWeek'||k==='pEnd') ? won(v) : k==='boss' ? (v?'예':'아니오') : String(v);
  async function applyProp(pid){ const p=rows.find(x=>x.id===pid); if(!p || !canApprove()) return;
    const picks=[...document.querySelectorAll(`[data-pch="${CSS.escape(pid)}"]`)].filter(x=>x.checked).map(x=>+x.dataset.i);
    if(!picks.length){ toast('반영할 것을 체크해 주세요.'); return; }
    const out=[];
    picks.forEach(i=>{ const c=p.data.changes[i], R=c.row||{};
      if(c.op==='edit'){ const cur=rows.find(x=>x.id===c.id); if(!cur) return; out.push(withHist(cur, {...cur, title:R.title??cur.title, cat:R.cat??cur.cat, start:R.start??cur.start, end:R.end??cur.end, data:{...cur.data, ...(R.data||{}), src:p.id}})); }
      else { const same=rows.filter(x=>x.kind===c.kind); out.push({id:newId(c.kind[0]), kind:c.kind, title:R.title||'', cat:R.cat||'', start:R.start||'', end:R.end||'', ord:Math.max(0,...same.map(x=>x.ord||0))+1, data:{...(R.data||{}), src:p.id}}); } });
    const n=rows.find(x=>x.id===p.data.noticeId);
    out.push({...p, data:{...p.data, changes:p.data.changes.map((c,i)=>c.op==='edit' && picks.includes(i) ? {...c, before:flat(rows.find(x=>x.id===c.id))} : c), status:'반영됨', applied:picks, doneAt:new Date().toISOString(), doneBy:user.name||''}});
    if(n) out.push({...n, data:{...n.data, status:'반영됨'}});
    if(await save(out, `반영: ${p.title||''}`.slice(0,40))){ paint(); toast(`${picks.length}개를 매뉴얼에 반영했습니다.`); }
  }
  async function uploadNotice(){
    const files=[...($('#ntFiles').files||[])], title=$('#ntTitle').value.trim(), memo=$('#ntMemo').value.trim(), stEl=$('#ntSt');
    if(!files.length && !memo){ toast('파일을 고르거나 메모(글)를 적어 주세요.'); return; }
    if(busy) return; busy=true; $('#ntSave').disabled=true;
    try{ const up=[];
      for(const f of files){ if(f.size>10*1024*1024){ toast(`${f.name}: 10MB가 넘습니다.`); continue; }
        stEl.textContent=`올리는 중… ${f.name}`;
        const mime=f.type || (/\.docx$/i.test(f.name)?'application/vnd.openxmlformats-officedocument.wordprocessingml.document':/\.txt$/i.test(f.name)?'text/plain':'');
        const data=await new Promise((ok,no)=>{ const fr=new FileReader(); fr.onload=()=>ok(String(fr.result).split(',')[1]||''); fr.onerror=no; fr.readAsDataURL(f); });
        const j=await SY.call({action:'manualFilePut', name:f.name, mime, data}); up.push({id:j.file.id, name:j.file.name, mime:j.file.mime}); }
      const nid=newId('n'), pid=newId('p');
      const notice={id:nid, kind:'notice', title:title||(files[0]&&files[0].name)||'안내문', cat:'', start:'', end:'', ord:0, data:{files:up, memo, status:'정리 대기'}};
      if(await save([notice], '안내문 올림')){ $('#ntTitle').value=''; $('#ntMemo').value=''; $('#ntFiles').value=''; stEl.textContent=''; paint(); toast('안내문을 올렸습니다 · 「직접 정리」로 반영 제안을 만들 수 있습니다.'); }
    }catch(e){ stEl.textContent=''; toast('올리지 못했습니다: '+(e.code==='bad_action'?'서버(Cloudflare)를 새 코드로 올려 주세요':(e.code||e.message)), 4500); }
    finally{ busy=false; const b=$('#ntSave'); if(b) b.disabled=false; }
  }
  async function openFile(id, name){
    try{ st('파일 받는 중…',''); const j=await SY.call({action:'manualFileGet', id}); st('','');
      const bin=atob(j.file.data), u8=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u8[i]=bin.charCodeAt(i);
      const url=URL.createObjectURL(new Blob([u8], {type:j.file.mime}));
      if(/^image|pdf|text/.test(j.file.mime)) window.open(url, '_blank'); else { const a=document.createElement('a'); a.href=url; a.download=name||j.file.name; a.click(); }
      setTimeout(()=>URL.revokeObjectURL(url), 60000);
    }catch(e){ st('',''); toast('파일을 열지 못했습니다: '+(e.code||e.message)); }
  }
  async function propForNotice(nid){   // 사람이 정리: 그 안내문의 반영 제안(없으면 새로)을 만들고 그 안에 상품/FAQ 를 적음
    const n=rows.find(x=>x.id===nid); if(!n) return null;
    let p=byKind('prop').find(x=>x.data.noticeId===nid && (x.data.status||'검토 대기')==='검토 대기' && x.data.src==='사람');
    if(!p){ p={id:newId('p'), kind:'prop', title:`${n.title} 정리`, cat:'', start:'', end:'', ord:0, data:{noticeId:nid, src:'사람', status:'검토 대기', changes:[]}};
      if(!(await save([p, {...n, data:{...n.data, status:'제안 있음'}}], '반영 제안 만듦'))) return null; }
    return p.id; }

  // ---------- Claude Code 에 맡길 묶음 내려받기 (2026-11-24 · 추가 요금 없이 AI 정리) ----------
  // 사유원-매뉴얼-정리대기-날짜.zip = 정리요청.json(안내문 목록 · 지금 매뉴얼 · 결과 모양) + files/안내문id/파일들
  //  Claude Code 가 이 zip 을 읽고 「…정리결과….json」(type sayuwon-manual-proposals) 을 만들면 → 「정리 결과 불러오기」 → 반영 제안 → 「반영」
  async function ccOut(){
    const W=byKind('notice').filter(n=>(n.data.status||'정리 대기')==='정리 대기');
    if(!W.length){ toast('「정리 대기」 안내문이 없습니다. 먼저 안내문을 올려 주세요.'); return; }
    if(typeof JSZip==='undefined'){ toast('압축 도구를 불러오지 못했습니다. 새로고침 해 주세요.'); return; }
    const b=$('#ccOut'); b.disabled=true;
    try{ const zip=new JSZip(), notices=[];
      for(const n of W){ const files=[];
        for(const f of (n.data.files||[])){ st(`파일 받는 중… ${f.name}`,''); const j=await SY.call({action:'manualFileGet', id:f.id}); const path=`files/${n.id}/${f.name}`; zip.file(path, j.file.data, {base64:true}); files.push({name:f.name, mime:f.mime, path}); }
        notices.push({noticeId:n.id, title:n.title, memo:n.data.memo||'', by:n.by||'', at:n.updated||'', files}); }
      const manual=rows.filter(r=>['sec','faq','proc'].includes(r.kind) && r.cat!=='prod').map(r=>{ const {hist, ...d}=r.data||{}; return {id:r.id, kind:r.kind, title:r.title, cat:r.cat, start:r.start, end:r.end, data:d}; });
      zip.file('정리요청.json', JSON.stringify({type:'sayuwon-manual-ai-request', made:new Date().toISOString(), by:user.name||'', today:today(),
        howto:'안내문(files/)을 읽고 지금 매뉴얼(manual)과 비교해, 바뀐 내용을 FAQ · 내부 절차 · 글로 정리한 반영 제안을 만든다(상품 prod 은 쓰지 않음 · 기간 start/end 는 비움 · 특정 시즌에만 해당하는 안내는 넣지 않음). 숫자(가격 · 시간 · 날짜)는 안내문 그대로. 이미 있는 항목이 바뀌면 op:edit + id, 새것은 op:add. 애매한 것은 [확인 필요]. 결과는 아래 result 모양의 JSON 파일.',
        result:{type:'sayuwon-manual-proposals', proposals:[{noticeId:'안내문 id', title:'제안 제목', note:'정리하며 알게 된 것 · 확인할 것', src:'AI', changes:[{op:'add|edit', kind:'faq|proc|sec', id:'edit 일 때 manual 의 id', row:{title:'', cat:'', start:'', end:'', data:{}}}]}]},
        kinds:{faq:'title=질문 · cat=카테고리 · data {a 답변, boss 상급자 확인 필요(true/false)} — 답변 하나에 · 덧붙임 · AI 설명 없이', proc:'data {when, screen, owner, body}', sec:'cat=장 키(call dont glance faq proc link) · data {body}'},
        notices, manual}, null, 1));
      const blob=await zip.generateAsync({type:'blob'}), a=document.createElement('a'), d=new Date();
      a.href=URL.createObjectURL(blob); a.download=`사유원-매뉴얼-정리대기-${today().replace(/-/g,'')}-${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}.zip`; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href), 60000);
      st('',''); toast(`안내문 ${W.length}개를 내려받았습니다 · Claude Code 에 "매뉴얼 안내문 정리해줘"라고 말해 주세요.`, 5000);
    }catch(e){ st('',''); toast('내려받지 못했습니다: '+(e.code||e.message), 4500); }
    finally{ b.disabled=false; }
  }

  // ---------- 불러오기 (노션 옮긴 파일 · 정리 결과) ----------
  // 모양: {type:'sayuwon-manual', rows:[{kind, title, cat, start, end, ord, data}]} → 매뉴얼에 바로 (처음 한 번 · 이미 있으면 물어봄)
  //       {type:'sayuwon-manual-proposals', proposals:[{title, note, noticeId?, changes:[{op, kind, id?, match?(이름으로 찾기), row}]}]} → 반영 제안으로 (「반영」을 눌러야 들어감)
  async function importFile(f){
    let j; try{ j=JSON.parse(await f.text()); }catch(_){ toast('JSON 파일을 읽지 못했습니다.'); return; }
    if(j.type==='sayuwon-manual' && Array.isArray(j.rows)){
      const have=rows.filter(r=>['sec','prod','faq','proc'].includes(r.kind)).length;
      if(have && !(await SY.yes(`이미 매뉴얼 내용이 ${have}개 있습니다. 파일의 ${j.rows.length}개를 더할까요? (같은 id 는 덮어씀)`, '더하기'))) return;
      const list=j.rows.map((r,i)=>({id:r.id||newId((r.kind||'s')[0]), kind:r.kind, title:r.title||'', cat:r.cat||'', start:r.start||'', end:r.end||'', ord:r.ord ?? i, data:r.data||{}}));
      if(await save(list, `매뉴얼 ${list.length}개 불러옴`)){ view='home'; paint(); toast(`매뉴얼 ${list.length}개를 넣었습니다.`, 3500); }
      return; }
    if(j.type==='sayuwon-manual-proposals' && Array.isArray(j.proposals)){
      const list=j.proposals.map(p=>({id:newId('p'), kind:'prop', title:p.title||'반영 제안', cat:'', start:'', end:'', ord:0, data:{noticeId:p.noticeId||'', src:p.src||'AI', status:'검토 대기', note:p.note||'',
        changes:(p.changes||[]).map(c=>{ if(c.op==='edit' && !c.id && c.match){ const t=rows.find(x=>x.kind===c.kind && norm(x.title)===norm(c.match)); if(t) return {...c, id:t.id}; return {...c, op:'add'}; } return c; })}}));
      const marks=[...new Set(list.map(p=>p.data.noticeId).filter(Boolean))].map(id=>rows.find(x=>x.id===id && x.kind==='notice')).filter(n=>n && (n.data.status||'정리 대기')==='정리 대기').map(n=>({...n, data:{...n.data, status:'제안 있음'}}));   // 정리된 안내문은 「제안 있음」으로
      if(await save([...list, ...marks], `반영 제안 ${list.length}개`)){ view='notice'; paint(); toast(`반영 제안 ${list.length}개를 넣었습니다 · 확인하고 「반영」을 눌러 주세요.`, 4000); }
      return; }
    toast('사유원 매뉴얼 파일 모양이 아닙니다.');
  }

// ▣ js/manual/06-events.js — 이벤트(누르기 · 입력) · 처음 불러오기 · SY_MANUAL
  // ---------- 삭제된 항목 창 (2026-12-28 QA) ----------
  function trashHTML(){ const L=trashList().slice().sort((a,b)=>String(b.deleted||'').localeCompare(String(a.deleted||'')));
    return `<div class="mf mt-trash" role="dialog" aria-modal="true" tabindex="-1"><h2>삭제된 항목</h2><button type="button" class="win-x" data-fclose title="닫기 (Esc)" aria-label="닫기">×</button>`
      + `<div class="tw"><table class="tr-tbl"><thead><tr><th>구분</th><th>이름 · 질문</th><th>삭제</th><th></th></tr></thead><tbody>`
      + (L.length ? L.map(t=>`<tr><td>${esc(KIND_NAME[t.kind]||t.kind)}</td><td>${esc(t.title||CH_NAME[t.cat]||'')}</td><td class="hint">${esc(SY.atStamp(t.deleted))}${t.deletedBy?' · '+esc(t.deletedBy):''}</td><td><button type="button" class="btn sm" data-restore="${esc(t.id)}">되살리기</button></td></tr>`).join('')
        : '<tr><td colspan="4" class="hint">삭제된 항목이 없습니다.</td></tr>') + `</tbody></table></div></div>`; }
  function openTrash(){ form=null; $('#modal').innerHTML=trashHTML(); $('#modal').hidden=false; const w=$('#modal .mf'); if(w) w.focus(); }

  document.addEventListener('sy-who', async e=>{ if(e.detail.ds.mnown==null || !mayEdit()) return; if(LE) liveEnd(); if(await ownersSave(e.detail.list)) paint(); });
  document.addEventListener('click', e=>{ const b=e.target.closest('[data-mvcopy]'); if(b){ e.preventDefault(); e.stopPropagation(); mvCopy(b.dataset.mvcopy); } }, true);   // 전화응대 멘트 「복사」 (3열 · FAQ 에 이어 둔 멘트)
  // 멘트 칸 채우기 창 (멘트 화면과 같은 규칙)
  document.addEventListener('click', e=>{ const B=document.getElementById('mvFill'); if(!B || B.hidden) return;
    if(e.target===B || e.target.closest('[data-mvfx]')){ e.stopPropagation(); mvFillClose(); return; }
    if(e.target.closest('[data-mvfok]')){ e.stopPropagation(); mvFillOk(); } }, true);
  document.addEventListener('keydown', e=>{ const B=document.getElementById('mvFill'); if(!B || B.hidden || !B.contains(e.target) && e.key!=='Escape') return;
    if(e.key==='Escape' && !(e.target.dataset && e.target.dataset.editing)){ e.preventDefault(); e.stopPropagation(); mvFillClose(); return; }
    if(e.key==='Enter' && !e.isComposing && e.target.closest('[data-hole]') && !e.target.matches('.dtxt')){ e.preventDefault(); e.stopPropagation(); const L=mvFields(), x=e.target.closest('[data-hole]'), i=L.indexOf(x); if(i>=0 && i<L.length-1) mvFocusEl(L[i+1]).focus(); else mvFillOk(); } }, true);
  // FAQ 의 전화응대 멘트 연결 (더하기 창 · 그 자리 고치기 · data.ments) — 고르면 더하고 × 면 뺌
  const mlChanged = box => { markDirty(); if(LE && LE.root.contains(box)) liveTick(); };
  document.addEventListener('click', e=>{ const x=e.target.closest('[data-mlx]'); if(!x) return; e.preventDefault(); e.stopPropagation(); const box=x.closest('.mn-mlink'); if(!box) return;
    mlChanged(mentPickSet(box, mentPickVal(box).filter(id=>id!==x.dataset.mlx))); }, true);
  document.addEventListener('change', e=>{ const s=e.target.closest && e.target.closest('[data-mladd]'); if(!s || !s.value) return; e.stopPropagation(); const box=s.closest('.mn-mlink'); if(!box) return;
    mlChanged(mentPickSet(box, [...mentPickVal(box), s.value])); }, true);
  document.addEventListener('input', e=>{ if(e.target.id==='mvQ') mvHomeList(); });   // 3열 멘트 찾기
  // 3열 식음업장 메뉴판 사진을 누르면 크게 (2026-12-29 · 머리줄 매뉴얼 창의 사진 크게 보기와 같은 모양 css/menu.css .man-zoom) · 누르거나 Esc 면 닫힘
  document.addEventListener('click', e=>{ const im=e.target.closest('#peek .mn-fphs img[src]'); if(!im) return; const z=document.createElement('div'); z.className='man-zoom'; z.innerHTML='<img alt=""><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>'; z.firstChild.src=im.src; z.firstChild.alt=im.alt; z.onclick=()=>z.remove(); document.body.appendChild(z); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape'){ const z=document.querySelector('.man-zoom'); if(z){ z.remove(); e.stopPropagation(); } } }, true);
  // ---------- 이벤트 ----------
  document.addEventListener('click', async e=>{
    const edZone = e.target.closest('#peek') ? '#peek' : '#main';   // 닫으며 다시 그려도 같은 덩어리를 다시 찾게
    // 노션처럼 고치는 중: 그 덩어리 밖을 누르면 끝(저장) 하고 누른 것을 이어서 · 닫기 · 지우기는 끝낸 뒤
    if(LE && (!LE.root.contains(e.target) || e.target.closest('[data-close],[data-del],[data-hview],[data-hback]')) && !e.target.closest('#askModal,.sy-ask,.toast')) liveEnd();
    const lk=!e.ctrlKey && !e.metaKey && !e.shiftKey && e.target.closest('#main a[href],#peek a[href]'), lu=lk && (!LE || lk.closest('.mn-tok')) ? pageLink(lk) : null, lv=lu && pageView(lu);   // 고치는 중에도 다른 화면 자료 덩어리의 링크는 그대로 작동
    if(lv){ e.preventDefault(); peekPage(lu, (lk.textContent.trim() || lk.getAttribute('aria-label') || lk.title || '').replace(/ 열기$/,'')); return; }   // 다른 화면 링크 → 셋째 열에
    const nsec=e.target.closest('[data-newsec]');
    if(nsec && canEdit() && !LE){ const k=nsec.dataset.newsec, sameKind=rows.filter(x=>x.kind==='sec' && x.cat===k);   // 빈 장: 빈 글 하나를 만들어 그 자리에서 적음 (적지 않고 나가면 빈 글은 저장하지 않음)
      const r={id:newId('s'), kind:'sec', cat:k, title:'', start:'', end:'', ord:(Math.max(0, ...sameKind.map(x=>x.ord||0))+1), data:{body:''}};
      rows.push(r); nsec.outerHTML=blockHTML(r); const host=document.querySelector(`#main [data-ed="${CSS.escape(r.id)}"]`); if(host){ liveStart(host, e.clientX, e.clientY); LE.fresh=true; } return; }
    const edz=e.target.closest('[data-ed]');
    if(edz && !LE && canEdit() && !e.target.closest('a,button,input,select,textarea,summary,label,.mf,.mn-props')){   // 글 · FAQ 답 · 자세히 보기를 누르면 그 자리에서
      const host=edz.isConnected ? edz : document.querySelector(`${edZone} [data-ed="${CSS.escape(edz.dataset.ed)}"]`);
      if(host && String(getSelection())===''){ const dt=host.closest('details'); if(dt) dt.open=true; liveStart(host, e.clientX, e.clientY); return; } }
    if(LE) return;   // 고치는 덩어리 안의 누르기는 글쇠 · 글 모양 줄이 맡음
    const fq=e.target.closest('summary[data-fq]'); if(fq && wide()){ e.preventDefault(); peek(fq.dataset.fq); return; }   // 넓은 화면: FAQ 답은 셋째 열에 (펼치지 않음)
    const t=e.target.closest('#ccOut,[data-go],[data-fcat],[data-peek],[data-close],[data-edit],[data-add],[data-del],[data-fclose],#fSave,[data-goto],[data-file],#ntSave,[data-nselff],[data-nhold],[data-papply],[data-phold],[data-hview],[data-hback],[data-trash],[data-restore]'); if(!t) return;
    if(t.dataset.go!=null){ const re=view==='notice' || !!$('#q').value.trim() || !document.getElementById('pt-'+PARTS[0][0]); view=t.dataset.go==='home' ? PARTS[0][0] : t.dataset.go; $('#q').value=''; history.replaceState(null,'','#'+view); closePeek(); if(re || view==='notice') paint();
      if(view==='notice'){ mainTop(); return; } if(t.dataset.jump) jump(t.dataset.jump); else if(view===PARTS[0][0]) mainTop(); else document.getElementById('pt-'+view)?.scrollIntoView({block:'start'}); spyPin=$('#nav').querySelector(t.dataset.jump ? `a[data-jump="${CSS.escape(t.dataset.jump)}"]` : `a.pt[data-go="${view}"]`); requestAnimationFrame(spy); return; }   // 묶음 · 장을 누르면 다시 그리지 않고 그 자리로 스크롤 (2026-12-29)
    if(t.dataset.fcat!=null){ faqCat=t.dataset.fcat; paint(); return; }
    if(t.dataset.goto){ goto(t.dataset.goto); return; }
    if(t.dataset.peek){ peek(t.dataset.peek); return; }
    if(t.dataset.close!=null){ closePeek(); return; }
    if(t.dataset.edit){ const r=rows.find(x=>x.id===t.dataset.edit); if(r) openForm(r.kind, r.id); return; }
    if(t.dataset.add){ openForm(t.dataset.add, null, t.dataset.cat||''); return; }
    if(t.dataset.fclose!=null){ closeForm(); return; }
    if(t.dataset.trash){ openTrash(); return; }
    if(t.dataset.restore){ t.disabled=true; if(await restore(t.dataset.restore)){ paint(); $('#modal').innerHTML=trashHTML(); toast('되살렸습니다.'); } else t.disabled=false; return; }
    if(t.id==='fSave'){ saveForm(); return; }
    if(t.id==='ntSave'){ uploadNotice(); return; }
    if(t.id==='ccOut'){ ccOut(); return; }
    if(t.dataset.file){ openFile(t.dataset.file, t.dataset.fname); return; }
    if(t.dataset.del){ const r=rows.find(x=>x.id===t.dataset.del); if(!r) return;
      if(!(await SY.yes(`「${(r.title||CH_NAME[r.cat]||'이 항목').slice(0,40)}」을(를) 지울까요?`, '삭제'))) return;
      if(await remove([r.id], (r.title||'').slice(0,30))){ if(t.closest('.mf')){ $('#modal').hidden=true; form=null; } closePeek(); paint(); } return; }
    if(t.dataset.nselff){ const pid=await propForNotice(t.dataset.nselff); if(pid) openForm('faq', null, '', {_prop:pid}); return; }   // 「직접 정리 (상품으로)」 · 「＋ 이 제안에 상품 더하기」 는 없앰 (2026-12-29)
    if(t.dataset.nhold){ const n=rows.find(x=>x.id===t.dataset.nhold); if(n && await save([{...n, data:{...n.data, status:(n.data.status==='보류'?'정리 대기':'보류')}}], '안내문 보류')) paint(); return; }
    if(t.dataset.phold){ const p=rows.find(x=>x.id===t.dataset.phold); if(p && await save([{...p, data:{...p.data, status:'보류', doneAt:new Date().toISOString(), doneBy:user.name||''}}], '제안 보류')) paint(); return; }
    if(t.dataset.papply){ applyProp(t.dataset.papply); return; }
    if(t.dataset.hview || t.dataset.hback){ const r=rows.find(x=>x.id===(t.dataset.hview||t.dataset.hback)), h=r && (r.data.hist||[])[+t.dataset.hi]; if(!h) return;
      if(t.dataset.hview){ const P=$('#peek'); P.innerHTML=`<div class="ph"><h2>${esc(h.title||'')} <small class="hint">${esc(new Date(h.at).toLocaleString('ko-KR'))} 고치기 전</small></h2><button type="button" class="win-x in-row" data-close title="닫기" aria-label="닫기">×</button></div><table class="kv">${Object.entries(flat({title:h.title,cat:h.cat,data:h.data})).filter(([k,v])=>v!==''&&v!=null&&FIELD_L[k]).map(([k,v])=>`<tr><th>${FIELD_L[k]}</th><td>${esc(fmtV(k,v))}</td></tr>`).join('')}</table><div class="acts"><button type="button" class="btn primary sm" data-peek="${esc(r.id)}">지금 내용으로 돌아가기</button></div>`; return; }
      if(!(await SY.yes('이 예전 내용으로 되돌릴까요? (지금 내용은 고친 이력에 남습니다)', '되돌리기'))) return;
      const next=withHist(r, {...r, title:h.title, cat:h.cat, start:h.start||'', end:h.end||'', data:{...h.data}}); if(await save([next], '되돌림')){ paint(); peek(r.id); } return; }
  });
  document.addEventListener('change', e=>{
    if(e.target.id==='impFile' && e.target.files[0]){ importFile(e.target.files[0]); e.target.value=''; }
  });
  document.addEventListener('keydown', e=>{
    if(e.key==='Escape'){ const ask=document.getElementById('askModal'); if(ask && !ask.hidden) return; if(LE){ liveEnd(); return; } if(!$('#modal').hidden){ closeForm(); return; } if(!$('#peek').hidden){ closePeek(); return; } if($('#q').value){ $('#q').value=''; paint(); } }
    if(e.key==='/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){ e.preventDefault(); $('#q').focus(); }
    if(e.key==='Enter' && e.target.matches && e.target.matches('[data-peek],[data-goto],[data-trash]')) e.target.click();
  });
  let qT; $('#q').addEventListener('input', ()=>{ liveEnd(); clearTimeout(qT); qT=setTimeout(()=>{ closePeek(); paint(); mainTop(); }, 180); });
  window.addEventListener('hashchange', ()=>{ const h=toView(location.hash.slice(1)); if(h!==view){ view=h; paint(); } });
  // 머리 · 찾기 칸 고정 (2026-11-24): 높이를 재서 차례 · 고정 위치에 씀 (--mn-hh 머리 · --mn-th 찾기 칸)
  const fixTop = () => { const h=document.querySelector('body > header'), t=$('.mn-top'); const R=document.documentElement.style; R.setProperty('--mn-hh', (h?h.offsetHeight:0)+'px'); R.setProperty('--mn-th', (t?t.offsetHeight:0)+'px'); };
  fixTop(); window.addEventListener('resize', fixTop); setTimeout(fixTop, 500);
  if(window.ResizeObserver){ const ro=new ResizeObserver(fixTop); [document.querySelector('body > header'), $('.mn-top')].forEach(el=>el && ro.observe(el)); }   // 머리줄 높이가 나중에 바뀌어도(휴대폰에서 단추가 늦게 들어와 줄었다 늘었다) 찾기 칸이 본문을 덮지 않게 (2026-12-28 QA)
  closePeek();
  load();
  SY.live.onRev(()=>{ if($('#modal').hidden && !form && !LE && !busy) load(true); if(!LE){ liveAsk=false; liveLoad(); } });   // 다른 화면 자료(전화응대 멘트 등)도 새로 받음
  // 같은 브라우저의 다른 탭에서 전화응대 멘트를 고치면 바로 (2026-12-30 운영팀 「전화응대멘트에서 수정이 되면 여기에 잘 반영되는지」 · js/ment.js push 가 SY.live.post) — 다른 컴퓨터는 위 onRev
  //  신청서 링크 멘트(추후과업 관리 taskcfg · renttaskcfg)를 고쳐도 바로 (2026-12-31)
  SY.live.on(m=>{ if(!m || m.t!=='put' || !m.item || !(m.item.id==='mentdb' || SY_APPLYMENT.isRow(m.item)) || !Array.isArray(LIVE_ITEMS)) return; LIVE_ITEMS=[...LIVE_ITEMS.filter(x=>x && x.id!==m.item.id), m.item]; if(loaded && !LE) paint(); mvHomeList(); if(peekId && !LE && !$('#peek').hidden) peek(peekId); });
  window.SY_MANUAL = { terms, md, h2m, rows:()=>rows, skel:skelMain, search:q=>{ const g=terms(q); return DOCS.map(d=>({t:d.title, k:d.kind, s:score(d,g,{price:/얼마|가격|요금/.test(q)})})).filter(x=>x.s>0.6).sort((a,b)=>b.s-a.s).slice(0,8); } };   // 시험용
})();
