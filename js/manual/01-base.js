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

