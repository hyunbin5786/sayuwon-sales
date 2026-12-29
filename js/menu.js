// ===== 전체 메뉴 (모든 화면 공통, 2026-11-18) =====
// 헤더 맨 앞 ☰ 버튼 → 왼쪽에서 메뉴가 화면 위로 뜸 (뒤는 회색으로 가림 · 화면을 밀지 않음). 바깥 · × · Esc 로 닫기
// 묶음(예약보조 · 운영보조 · 홍보 보조 · 매뉴얼 · 기타 설정)은 눌러서 펼치고 접으며, 펼친 상태는 이 브라우저에 기억 (sy_menu_acc2 · 2026-11-24: 처음에는 모두 접힘 — 예전 기억은 쓰지 않음 · 2026-11-28: 휴대폰 폭에서는 늘 모두 펼친 채로 · 기억은 PC 만)
// ===== 글자 크기 (2026-11-26): 헤더 오른쪽의 「가가」 버튼 → 슬라이더 (85% ~ 140%). 고른 크기는 이 브라우저에 기억 (sy_fz) =====
//  화면 전체를 확대(zoom)하지 않고 글자만 키움: 확대하면 달력 · 시간 고르는 창의 자리와 화면 높이(vh) 계산이 어긋남.
//  방법: CSS 파일의 글자 크기(…px)를 「…px × --sy-fz」 로 바꿔 두고, html 의 --sy-fz 값만 바꿈. 「보통」만 쓰는 브라우저에서는 아무것도 바꾸지 않음.
//  견적서 종이 · 사진으로 저장하는 표 · 인쇄는 늘 원래 크기 (css/menu.css 에서 --sy-fz:1 로 되돌림). 팝업(iframe) 안에서도 같은 크기로 보이게 이 부분은 팝업 안에서도 돈다.
window.syFont = (function(){
  const KEY='sy_fz', MIN=.85, MAX=1.4, root=document.documentElement;
  const get = () => { try{ const v=+localStorage.getItem(KEY); return v>=MIN && v<=MAX ? Math.round(v*100)/100 : 1; }catch(_){ return 1; } };
  const PX=/^([\d.]+)px$/, FS=/^var\(--fs-[\w-]+\)$/, FSIN=/var\(--fs-[\w-]+\)/;   // 글자 크기는 공통 값 이름(css/tokens.css 의 --fs-13 등)으로도 적힘 (2026-11-30)
  const fixRules = rules => { for(const r of rules){
    const s=r.style;
    if(s && typeof s.getPropertyValue==='function'){ const v=s.getPropertyValue('font-size').trim(), m=PX.exec(v);
      if(m) s.setProperty('font-size', `calc(${m[1]}px * var(--sy-fz,1))`, s.getPropertyPriority('font-size'));
      else if(FS.test(v)) s.setProperty('font-size', `calc(${v} * var(--sy-fz,1))`, s.getPropertyPriority('font-size'));
      else if(!v){ const f=s.getPropertyValue('font');   // font 한 줄에 var(…) 가 섞여 있으면 font-size 가 따로 읽히지 않음 → 그 줄의 글자 크기(공통 값 이름 · 없으면 첫 px 값)를 바꿈
        if(/var\(/.test(f) && !/--sy-fz/.test(f)){ const g = FSIN.test(f) ? f.replace(FSIN, x=>`calc(${x} * var(--sy-fz,1))`) : /[\d.]+px/.test(f) ? f.replace(/([\d.]+)px/, 'calc($1px * var(--sy-fz,1))') : null;
          if(g) s.setProperty('font', g, s.getPropertyPriority('font')); } } }
    let sub=null; try{ sub=r.cssRules; }catch(_){}
    if(sub && sub.length) fixRules(sub); } };
  let on=false, timer=0;
  const fixAll = () => { for(const sh of document.styleSheets){ let rules=null; try{ rules=sh.cssRules; }catch(_){}   // 다른 곳의 CSS(글꼴)는 읽을 수 없음 → 건너뜀
    if(rules) try{ fixRules(rules); }catch(_){} } };
  const later = () => { clearTimeout(timer); timer=setTimeout(fixAll, 30); };
  const start = () => { if(on) return; on=true; fixAll(); window.addEventListener('load', fixAll);
    // 나중에 더해지는 CSS (나의 할일 팝업 · 시간 고르는 창 등)도 같이
    try{ new MutationObserver(ms=>{ for(const m of ms) for(const n of m.addedNodes){ if(n.nodeName==='STYLE') later(); else if(n.nodeName==='LINK'){ n.addEventListener('load', later); later(); } } }).observe(root, {childList:true, subtree:true}); }catch(_){} };
  const apply = () => { const v=get(); if(v!==1) start(); if(v===1) root.style.removeProperty('--sy-fz'); else root.style.setProperty('--sy-fz', v); window.dispatchEvent(new Event('resize')); return v; };   // resize: 크기에 맞춰 다시 재는 화면(예약 현황 미리보기 등)이 다시 재게
  const set = v => { try{ if(v===1) localStorage.removeItem(KEY); else localStorage.setItem(KEY, v); }catch(_){}
    document.querySelectorAll('iframe').forEach(f=>{ try{ f.contentWindow.syFont.apply(); }catch(_){} });   // 열려 있는 팝업(나의 할일 · 품목관리 등) 안도 바로
    return apply(); };
  window.addEventListener('storage', e=>{ if(e.key===null || /sy_fz$/.test(e.key)) apply(); });   // 다른 창에서 바꾸면 여기도
  if(get()!==1) apply();
  return {MIN, MAX, get, set, apply};
})();
// ===== 나의 할일 팝업 — 모든 화면이 이것 하나를 씀 (2026-12-03 리팩토링: 예전 js/mypop.js 와 아래 메뉴 안의 같은 코드를 합침) =====
//  팝업 틀(<div class="mypop" id="myPop">)이 HTML 에 있는 화면(첫 화면 · 개인고객 · 다음날 준비 · 운영보조 4개)은 그 틀과 [data-mypop] 버튼을 바로 이음.
//  틀이 없는 화면은 아래 메뉴가 머리줄에 「나의 할일」 버튼을 붙일 때 window.syMyPop() 으로 틀을 만듦. 팝업 안(iframe)의 화면에서도 돎(예전 js/mypop.js 처럼).
window.syMyPop = (function(){
  const base = /\/document\//.test(location.pathname) ? '../' : '';
  const VER = (((document.currentScript||{}).src||'').match(/[?&]v=([\w-]+)/)||[])[1] || '';
  let done = false;
  const setup = () => {
    if(done || typeof window.openMyPop==='function') return; done = true;
    let pop = document.getElementById('myPop');
    if(!pop){
      if(!document.querySelector('link[href*="mypop.css"]')){ const l=document.createElement('link'); l.rel='stylesheet'; l.href=base+'css/mypop.css?v='+VER; document.head.appendChild(l); }
      pop=document.createElement('div'); pop.className='mypop'; pop.hidden=true; pop.innerHTML='<div class="box"><iframe title="나의 할일"></iframe></div>'; document.body.appendChild(pop); }
    const fr=pop.querySelector('iframe'), close=()=>{ pop.hidden=true; fr.src='about:blank'; };
    window.openMyPop = path => { if(typeof SY_TEAM!=='undefined' && SY_TEAM.noMy()) return;   // 관리자 계정에서는 나의 할일 · 과업 알림 창을 열지 않음 (2026-12-16 · SY_TEAM.noMy)
      fr.src=base+(typeof path==='string' && path ? path : 'group.html?my=1&embed=1')+'&t='+Date.now(); fr.title = /[?&]alert=1/.test(path||'') ? '과업 알림' : '나의 할일'; pop.hidden=false; };   // 어디서든 메인부터 (2026-11-19) · path = 휴대폰 과업 알림(group.html?alert=1 · 2026-12-04 SY_ALERT.show)
    window.myPopOpen = () => !pop.hidden;
    window.addEventListener('message', e=>{ if(!e.data || e.data.type!=='sy-my' || e.source!==fr.contentWindow) return; if(e.data.ev==='close') close();
      if(e.data.ev==='go' && e.data.url==='index.html#att' && window.syAtt){ close(); window.syAtt.open(); return; }   // 근태 (2026-12-01): 이 화면에서 근태 창
      if(e.data.ev==='go' && (/^(?:[a-z][a-z0-9-]*\.html|document\/)(?:[?#].*)?$/.test(e.data.url||''))){ close(); location.href=base+e.data.url; } });   // 과업 줄 → 그 화면으로 (2026-11-30 다른 화면에서 생긴 과업도 — js/opslib.js OPS_LINK_OK 와 같은 모양만)
    pop.addEventListener('click', e=>{ if(e.target===pop) close(); });
    document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !pop.hidden){ e.preventDefault(); close(); } });
  };
  if(document.getElementById('myPop')){ setup(); document.addEventListener('click', e=>{ const b=e.target.closest('[data-mypop]'); if(b){ e.preventDefault(); window.openMyPop(); } }); }
  return setup;
})();
(function(){
  if(window.parent!==window){ document.documentElement.classList.add('sy-framed'); return; }   // 팝업 안(나의 할일 · 품목관리 등)에서는 안 띄움 · sy-framed = 공통 단추가 안 붙으니 머리줄 글자를 가리지 않음(css/menu.css 「머리줄 자리 먼저」)
  const hd=document.querySelector('header'); if(!hd) return;
  const VER = (((document.currentScript||{}).src||'').match(/[?&]v=([\w-]+)/)||[])[1] || '';   // 이 파일을 읽은 ?v= 값 — 아래에서 CSS 를 더할 때 같은 값을 씀 (tools/bump.ps1 은 HTML 만 바꾸므로)
  const base = /\/document\//.test(location.pathname) ? '../' : '';
  const logged = (()=>{ try{ const u=JSON.parse(localStorage.getItem('sy_user')||'null'); return !!(u && u.name && u.emp); }catch(_){ return false; } })();
  const esc = s => String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const I = (href, b, s, go) => ({href:base+href, key:href, b, s, go});   // key = 메뉴 설정에서 이 항목을 가리키는 열쇠 (주소 그대로)
  const G = [
    {k:'book', t:'예약보조', login:1, items:[ {sub:'고객 응대 접수'}, I('personal.html','개인고객 응대'), I('group.html','단체고객 응대'), I('mailfwd.html','메일 포워딩'), I('rentcs.html','대관고객 응대'),
      {sub:'고객 응대 보조'}, I('status.html','예약 현황 공유'), I('naver.html','네이버 예약 → 사유원 전산 이관'), {...I('ment.html','고객 응대 멘트'), guest:1}, I('document/','견적서 / 거래명세서 발급'), I('prep.html','다음날 고객 응대 준비'), I('clergy.html','대구대교구 무료입장 명부'), I('cancel.html','예약 취소 요청'), I('rent.html','대관 규정 및 상품'), {...I('agency.html','협업 여행사 할인 현황'), guest:1}, {...I('promo.html','기업 프로모션 할인'), guest:1} ]},   // guest: 로그인하지 않아도 보이는 항목 (2026-11-18) · sep: 가로줄 = 아침 · 일과 중 · 하루 마무리에 하는 일 구분 (2026-11-19)
    {k:'ops', t:'운영보조', items:[ {sub:'예약현황 공유'}, {key:'book', b:'예약현황 공유 (몽몽마방 · 대관 · 도슨트 · 프로그램 · 음료쿠폰)', chips:[['mb','몽몽마방'],['rent','대관'],['docent','도슨트'],['prog','프로그램'],['coupon','음료쿠폰']]},
      {sub:'운영 참고 자료'}, {...I('work.html','근무일정표'), login:1}, I('lost.html','분실물 찾기'),I('accident.html','사고현황 접수'), {...I('stock.html','재고관리'), login:1}, {...{...I('fnb.html','식음업장 메뉴'), login:1}, login:1}, {...I('newprod.html','신규상품 등록 양식'), login:1} ]},   // 카페 메뉴 (2026-12-11 · 지금은 테스트에만 — DEV_PAGES)   // 근무일정표 맨 위 (2026-12-01 운영팀 요청)   // 유류비 지불증(fuel.html)은 2026-12-05 화면을 없앰 — 저장된 메뉴 설정(menudb)에 그 열쇠가 남아 있어도 목록에 없는 열쇠라 쓰이지 않음   // 스마트스토어 발송 보고는 메뉴에서 뺌 (2026-11-24 · 스마트스토어 판매는 재고관리에서 기록)
    {k:'pr', t:'홍보 보조', login:1, items:[ I('press.html','홍보 기자 리스트'), I('pressart.html','사유원 기사') ]},   // 2026-11-24 · 기능은 나중에 (지금은 준비 중 페이지)
    {k:'manual', t:'매뉴얼', login:1, items:[ I('manual.html','고객 응대 매뉴얼') ]},   // 2026-11-24 홍보 보조 아래 · 보기 · 찾기 · 안내문 올리기 · 반영은 한 화면(manual.html)에서
    {k:'set', t:'기타 설정', login:1, items:[ I('./#catalog','품목관리','', 'catalog'), I('./#members','멤버관리','', 'members'), I('memberview.html','멤버 조회'), I('adminlog.html','관리자 접속 기록'), {key:'menucfg', b:'메뉴설정', cfgBtn:1} ]},   // 멤버 조회 = 보기만 (기본 = 모바일만 · DEF) · 2026-12-04 이름 + 전화번호로 로그인하게 되어 로그인한 사람만(guest 뺌 · 메뉴 설정에서 「로그인 없이」를 켜 두었으면 눌렀을 때 첫 화면 로그인으로) · 2026-12-04 운영 참고 자료에서 기타 설정으로 옮김(운영팀 「기타설정으로 따로 · 로그인 전 메뉴들에서도」) · guest = 로그인 전 ☰ 메뉴 · 첫 화면 로그인 전 바로가기에도 「기타 설정」 묶음으로
  ];
  // 개발 중 기능 (2026-11-25): 배포 사이트에서는 메뉴에서 아예 뺌 (테스트 사이트에만 있음 · js/common.js SY_DEV.DEV_PAGES) · 다 빠진 묶음(홍보 보조 · 매뉴얼 등)도 안 보임
  if(typeof SY_DEV!=='undefined' && SY_DEV.isProd){ G.forEach(g=>{ g.items=g.items.filter(i=>!(i.href && SY_DEV.off(i.href))); }); for(let i=G.length-1;i>=0;i--) if(!G[i].items.some(x=>x.href || x.chips)) G.splice(i,1); }
  let st={}; try{ st=JSON.parse(localStorage.getItem('sy_menu_acc2')||'{}')||{}; }catch(_){}
  // 지금 화면 표시: 파일 이름이 같고, 메뉴 주소의 ?값(tab · p 등)이 지금 주소에도 있으면 (단체고객 응대는 나의 할일 · 예약 현황이 아닐 때만)
  const herePath = /\/document\//.test(location.pathname) ? 'document/' : (location.pathname.replace(/.*\//,'') || 'index.html'), hereQ = new URLSearchParams(location.search);
  const isHere = href => { const [p,q]=href.replace(/^(\.\.\/)?/,'').split('?'); if((p||'index.html')!==herePath) return false;
    if(!q) return p!=='group.html' || (!hereQ.get('my') && !hereQ.get('book'));
    return [...new URLSearchParams(q)].every(([k,v])=>hereQ.get(k)===v); };
  const isHomePg = herePath==='index.html';   // 첫 화면: 메뉴를 고르러 오는 곳 → 로그인했으면 메뉴를 펼친 채로 (묶음도 모두 펼침)
  // ===== 메뉴 설정 (2026-11-26): 메뉴 항목마다 PC · 모바일(700px 아래)에 보일지 — 「기타 설정 › 메뉴 설정」에서 체크로 정함. 모두가 같이 쓰는 설정 =====
  //  저장: 공유 기록(calls) 한 줄 id menudb · 통화 구분 「메뉴설정」 · 수정 기록 칸 {cfg:{항목 열쇠:{pc, m, g}}}. 읽기: 서버 동작 menuGet (로그인 없이 · api 12 부터 — 예전 서버면 기본값)
  //  항목 열쇠 = 그 항목의 주소(personal.html · document/ · ./#catalog …) · 예약현황 공유 묶음 = book · 나의 할일 = my · 메뉴 설정 = menucfg
  //  기본값(설정에 없는 항목 · 새로 생긴 항목): PC · 모바일 모두 보임 / 나의 할일 = 모바일만 (PC 는 헤더에 버튼이 있음) / 메뉴 설정 = PC · 모바일 모두 늘 보임(2026-12-05 「내 메뉴」를 합치며 · 휴대폰에서는 「내 메뉴」만). 메뉴 설정은 PC 에서 늘 보임 (못 끄게 — 끄면 다시 켤 길이 없음)
  //  받아 온 설정은 이 브라우저에 기억(sy_menu_cfg)해 두고 화면을 열 때 바로 씀 → 뒤에서 새로 받아 달라졌으면 메뉴를 다시 그림. 로그인해야 보이는 항목은 설정과 상관없이 로그인해야 보임
  //  로그인 없이 (2026-11-27): 설정 값의 셋째 g = 로그인하지 않은 사람에게도 보일지. 기본값 = 위 G 의 login · guest 표시 그대로 (고객 응대 멘트 · 예약현황 공유 · 분실물 찾기 = 보임 · 나머지 = 안 보임 · 저장된 설정에 g 가 없으면 이 기본값).
  //   G 의 login · guest 표시는 「그 화면이 로그인 없이 실제로 열리는가」를 뜻함 (GK) — 「로그인 없이」의 기본값으로만 씀.
  //   2026-12-01 운영팀 요청: 모든 메뉴의 「로그인 없이」 칸을 풀었음 — 체크한 것은 로그인 안 한 사람에게도 보임. 로그인해야 열리는 화면은 눌러도 첫 화면(로그인)으로 감 (화면 머리의 로그인 확인 · 서버 로그인 규칙은 그대로)
  //   2026-12-01 저녁: 기업 프로모션 할인 · 협업 여행사 할인 현황도 로그인 없이 열림 (보기만 · 서버 shareGet · js/stable.js) → G 에 guest 표시
  //   로그인 안 한 사람이 「나의 할일」 · 「메뉴 설정」을 누르면 첫 화면(로그인)으로 보냄
  //   화면을 새로 로그인 없이 열게 하려면: 그 화면 HTML 머리의 로그인 확인과 서버 동작부터 따로 정한 뒤 G 에 guest 표시. 로그인 안 한 사람에게는 g 와 PC · 모바일 체크를 둘 다 만족해야 보임
  //   첫 화면의 로그인 전 바로가기(index.html .gshare 의 data-gmenu="열쇠")도 g 를 따름 (guestSync · PC · 모바일 체크와는 상관없이)
  const MQ = matchMedia('(max-width:700px)');
  const GK = {}; G.forEach(g=>g.items.forEach(it=>{ if(it.key && !it.login && (!g.login || it.guest)) GK[it.key]=1; }));   // 로그인 없이 열리는 화면의 열쇠 (예전 vis 의 판단 그대로: 로그인 묶음에서는 guest 항목만 · 다른 묶음에서는 login 이 아닌 항목만)
  const DEF = k => ({...(k==='my' || k==='memberview.html' ? {pc:false, m:true} : {pc:true, m:true}), g:!!GK[k]});
  let cfg={}; try{ cfg=JSON.parse(localStorage.getItem('sy_menu_cfg')||'{}')||{}; }catch(_){}
  const cfgOf = (k, f) => { const c=cfg[k]; return c && typeof c[f]==='boolean' ? c[f] : DEF(k)[f]; };
  const shown = k => k==='menucfg' ? true : cfgOf(k, MQ.matches ? 'm' : 'pc');
  const isItem = it => !!(it.href || it.chips || it.cfgBtn);
  const guestOk = k => cfgOf(k, 'g');   // 로그인하지 않은 사람에게 보일지: 「로그인 없이」가 체크돼 있을 때 (기본값 DEF = 로그인 없이 열리는 화면만 체크)
  //  팀 권한 (2026-12-04 운영팀 「메뉴별로 팀별 권한 · 그 팀에 속한 사람만 이 보드를 볼 수 있도록 · 메뉴 설정에서」): 설정 값 t = [팀 id] · 로그인한 사람은 그 팀일 때만 보임 — 판단은 js/common.js SY_TEAM.ok 한 곳(주소로 연 화면 막기도 같은 것)
  const teamOk = k => !logged || typeof SY_TEAM==='undefined' || SY_TEAM.ok(k);
  const vis = it => isItem(it) && shown(it.key) && (logged || guestOk(it.key)) && teamOk(it.key);
  //  첫 화면의 로그인 전 바로가기 (2026-12-01 · 운영팀 「로그인 없이를 체크했는데 로그인 없는 메뉴에 안 들어감」): 예전에는 index.html 에 넷(멘트 · 예약현황 · 분실물 · 사고)만 적혀 있어 켜고 끄기만 됐음
  //   → 이제 위 G 에서 「로그인 없이」가 체크된 항목을 묶음 · 소제목 · 순서 그대로 그려 넣음 (모양은 css/portal.css .gs-* 그대로 · 다 빠지면 상자도 숨김)
  const gsItem = it => it.chips ? `<div class="acc-chips">${it.chips.map(([k,l])=>`<a class="acc-chip" data-go="book" href="${base}group.html?book=${k}">${esc(l)}</a>`).join('')}</div>`
    : `<a class="gs-i" href="${esc(it.href)}"><b>${esc(it.b)}</b></a>`;
  const guestSync = () => { const box=document.querySelector('.gshare'); if(!box) return;
    const html = G.map(g=>{ let sub=''; const B=[];
      g.items.forEach(it=>{ if(it.sub){ sub=it.sub; return; } if(!(it.href || it.chips) || !guestOk(it.key)) return;
        B.push(`<div class="gs-b" data-gmenu="${esc(it.key)}">${sub ? `<div class="gs-sub">${esc(sub)}</div>` : ''}${gsItem(it)}</div>`); sub=''; });   // 소제목은 그 아래 첫 항목 위에 한 번
      return B.length ? `<details class="gs-g" open><summary class="gs-t">${esc(g.t)}</summary>${B.join('')}</details>` : ''; }).join('');
    if(box.innerHTML!==html) box.innerHTML=html; box.hidden=!html; };
  const itemHTML = it => it.chips ? `<div class="sm-chips">${it.chips.map(([k,l])=>`<a class="sm-chip" href="${base}group.html?book=${k}">${esc(l)}</a>`).join('')}</div>`
    : it.cfgBtn ? `<a class="sm-i" href="#" data-smcfg><b>${esc(it.b)}</b></a>`
    : `<a class="sm-i${isHere(it.href)?' on':''}" href="${esc(it.href)}"${it.go?` data-go="${it.go}"`:''}><b>${esc(it.b)}${isFav(it) ? `<span class="sm-fav" title="별표한 메뉴">${STAR_SVG}</span>` : ''}${typeof SY_DEV!=="undefined" && SY_DEV.tag && SY_DEV.tag(it.href)?`<small class="sm-dev">test에만 보임</small>`:""}</b></a>`;   /* 개발 중 기능: 배포 사이트엔 이름표 없음 · 테스트 사이트에만 「test에만 보임」 (2026-11-25 · js/common.js SY_DEV.tag) */
  // ===== 메뉴 별표 · 내 순서 (2026-12-05 운영팀 「개인마다 메뉴에 별표를 넣어서 자주 사용하는 메뉴를 표시 · 메뉴 순서도 드래그로 변경」 · 헌법 스물셋) =====
  //  (2026-12-01 에 한 번 만들었다가 같은 날 없앤 「메뉴 즐겨찾기」를 다시 — 그때 저장된 사람별 줄을 그대로 이어 씀 → 그때 단 별표가 다시 보임)
  //  로그인한 사람만: 항목마다 [끄는 손잡이][별표][메뉴 이름]. 별표 = 표시만(누르면 켜고 끔 · 순서는 바꾸지 않음). 순서 = 손잡이를 끌어 같은 구분(소제목 · 없으면 묶음) 안에서 바꿈 — 놓으면 바로 저장
  //  모두 그 사람 것만: 공유 기록(calls) 한 줄 · id = mfav + (이름|사번)의 짧은 해시(사번이 id 에 드러나지 않게) · 통화 구분 「메뉴즐겨찾기」 · 수정 기록 칸 {fav:[항목 열쇠], ord:{구분 열쇠:[항목 열쇠]}, at} · 서버 코드는 그대로(put · list)
  //  읽기: 이 브라우저의 기억(sy_menu_fav · 사람별)으로 바로 그리고 → 같이 쓰는 사본(SY.listCached) · 메뉴를 열 때 SY.list · 다른 창의 저장(SY.live)에서 더 새것(at)이면 바꿔 그림 → 다른 PC · 휴대폰에서도 같음
  //  가림 규칙(메뉴 설정의 PC · 모바일 · 팀 권한 · 개발 중 화면)이 먼저 — 안 보이는 메뉴는 순서에 들어 있어도 안 보임. 내 순서에 없는 항목(새 메뉴)은 G 에서 바로 앞 항목 뒤에 · 내 순서가 없으면 G 순서 그대로
  const me0 = (()=>{ try{ return JSON.parse(localStorage.getItem('sy_user')||'null')||{}; }catch(_){ return {}; } })();
  const FAV_ID = (()=>{ if(!logged) return ''; const s=String(me0.name)+'|'+String(me0.emp); let a=0x811c9dc5, b=0x01000193;
    for(let i=0;i<s.length;i++){ const c=s.charCodeAt(i); a=Math.imul(a^c, 0x01000193)>>>0; b=Math.imul(b^c, 0x5bd1e995)>>>0; }
    return 'mfav'+a.toString(36)+b.toString(36); })();
  const favLS = () => { try{ return JSON.parse(localStorage.getItem('sy_menu_fav')||'{}')||{}; }catch(_){ return {}; } };
  const favNorm = h => ({fav: Array.isArray(h && h.fav) ? h.fav.filter(k=>typeof k==='string') : [], ord: h && h.ord && typeof h.ord==='object' && !Array.isArray(h.ord) ? h.ord : {}, at: String((h && h.at) || '')});
  let fav = favNorm(favLS()[FAV_ID]);
  const isFav = it => !!(logged && it.href && fav.fav.includes(it.key));
  const favKeep = () => { try{ const all=favLS(); all[FAV_ID]=fav; localStorage.setItem('sy_menu_fav', JSON.stringify(all)); }catch(_){} };
  const favTake = row => { if(!row || row.id!==FAV_ID || row.deleted) return false; let h=null; try{ h=JSON.parse(row.history||'{}'); }catch(_){}   // 서버(또는 다른 창)의 것이 더 새것이면 받음
    if(!h || String(h.at||'')<=String(fav.at||'')) return false; fav=favNorm(h); favKeep(); return true; };
  const STAR_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true" pointer-events="none"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9Z"/></svg>';
  const sortSeg = (sk, list) => { const S=(Array.isArray(fav.ord[sk]) ? fav.ord[sk] : []).filter(k=>list.some(it=>it.key===k)); if(!S.length) return list;   // 내 순서 + 새 항목은 G 의 앞 항목 뒤에
    const out=S.slice(); list.forEach((it, n)=>{ if(out.includes(it.key)) return; const prev=n ? out.indexOf(list[n-1].key) : -1; out.splice(prev+1, 0, it.key); });
    return out.map(k=>list.find(it=>it.key===k)); };
  //  2026-12-05 오후 운영팀 「기타 설정의 메뉴에서 변경 · 계속 앞에 있으니 별로」: ☰ 메뉴에는 손잡이 · 별표 단추를 두지 않고 내 순서대로 이름만 + 별표한 메뉴는 이름 뒤 작은 노란 ★(누르지 않는 표시)
  //   별표 켜고 끄기 · 순서 끌기는 「기타 설정 › 메뉴 설정」 창의 「내 메뉴」 항목(아래 mySecs · mcOpen)에서만
  const segsOf = g => { const segs=[]; let cur={sub:'', its:[]};   // 소제목(없으면 묶음 맨 위)마다 한 구분(열쇠 = 묶음|소제목) — 끌기는 그 구분 안에서만 · 보이는 항목이 있는 구분만
    g.items.forEach(it=>{ if(it.sub){ if(cur.its.length) segs.push(cur); cur={sub:it.sub, its:[]}; } else if(vis(it)) cur.its.push(it); }); if(cur.its.length) segs.push(cur);
    return segs.map(s=>({...s, sk:g.k+'|'+s.sub, its:sortSeg(g.k+'|'+s.sub, s.its)})); };
  const groupHTML = g => { const segs=segsOf(g);
    return segs.length ? `<details class="sm-g" data-acc="${g.k}"${(MQ.matches || (g.k in st ? st[g.k] : false))?' open':''}><summary>${esc(g.t)}</summary>${segs.map(s=>(s.sub ? `<div class="sm-sub">${esc(s.sub)}</div>` : '') + s.its.map(itemHTML).join('')).join('')}</details>` : ''; };
  // 맨 위 「나의 할일」(로그인한 사람만 · 설정에 따라) = 헤더의 「나의 할일」 버튼과 같은 것을 엶 (같은 자료라 체크는 PC 와 그대로 이어짐 · 휴대폰 헤더에서는 그 버튼을 숨기므로 여기에 둠)
  //  맨 아래: 로그아웃(PC · 휴대폰 모두 · 헤더의 로그아웃 버튼은 css 로 숨김 · 2026-11-26) / 로그인 안 했으면 「로그인」(누르면 첫 화면 = 로그인 화면 · 첫 화면에서는 넣지 않음)
  const navHTML = () => (logged && typeof SY_MGR!=='undefined' && SY_MGR.on() ? `<div class="sm-m sm-pw"><button type="button" class="sm-my sm-pwb" data-smpw>개인 업무 보기</button></div>` : '')   /* 맨 위 「개인 업무 보기」(팀장 · 관리자만 · 2026-12-19 · 첫 화면 「개인업무」 창) */
    + ``   /* 맨 위 「메뉴」 글자 · × 버튼은 없앰 (2026-11-26 · 헤더의 메뉴 버튼에 이미 「메뉴」라 적혀 있고 그 버튼을 다시 누르면 접힘 · 바깥을 누르거나 Esc 로도 닫힘) */
    + ((logged || guestOk('my')) && shown('my') ? `<div class="sm-m"><button type="button" class="sm-my" data-smmy>나의 할일</button></div>` : '')
    + G.map(groupHTML).join('')
    + (logged ? `<button type="button" class="sm-out" data-smout>로그아웃</button>` : `<p class="sm-note">로그인하면 모든 메뉴가 보입니다.</p>` + (isHomePg ? '' : `<a class="sm-in" href="${base}index.html">로그인</a>`));
  const wrap=document.createElement('div'); wrap.className='smenu'; wrap.id='smenu'; wrap.hidden=true;
  wrap.innerHTML = `<div class="sm-bg" data-smclose></div><nav class="sm-panel" aria-label="전체 메뉴"></nav>`;
  // 묶음 펼침 (2026-11-28): 휴대폰(700px 아래) = 열 때마다 모두 펼친 채로 (제목을 눌러 접을 수는 있지만 기억하지 않음 → 다시 그리면 · 화면을 옮기면 도로 펼쳐짐) / PC = 기억(sy_menu_acc2)대로 · 기억이 없으면 접힌 채.
  //  휴대폰 폭에서 펼치고 접은 것은 PC 의 기억에 적지 않음 (창을 좁혔다 넓혀도 PC 쪽이 바뀌지 않게 · 그릴 때의 폭 m 으로 가림)
  const draw = () => { const nav=wrap.querySelector('.sm-panel'), y=nav.scrollTop, m=MQ.matches; nav.innerHTML=navHTML(); nav.scrollTop=y; guestSync();
    nav.querySelectorAll('details[data-acc]').forEach(d=>d.addEventListener('toggle', ()=>{ if(m) return; st[d.dataset.acc]=d.open; try{ localStorage.setItem('sy_menu_acc2', JSON.stringify(st)); }catch(_){} })); };
  draw();
  try{ MQ.addEventListener('change', draw); }catch(_){}   // 창 너비가 PC ↔ 모바일로 바뀌면 다시
  const cfgParse = j => { try{ const c=(JSON.parse(((j && j.menu) || {}).history || '{}') || {}).cfg; return c && typeof c==='object' ? c : {}; }catch(_){ return {}; } };
  const cfgPull = () => (typeof SY==='undefined' ? Promise.resolve(null) : SY.callRaw({action:'menuGet'})).then(j=>{ if(!j || !j.ok) return false;
      const c=cfgParse(j), s=JSON.stringify(c); if(s!==JSON.stringify(cfg)){ cfg=c; try{ localStorage.setItem('sy_menu_cfg', s); }catch(_){} draw(); document.dispatchEvent(new Event('sy-menucfg')); } return true; }).catch(()=>false);   // sy-menucfg = 주소로 연 화면의 팀 권한 막기를 다시 봄 (SY_TEAM.check)
  document.addEventListener('sy-teams', draw);   // 내 팀을 새로 알게 되면 메뉴를 다시 그림 (팀 권한 · 2026-12-04)
  cfgPull();
  // 메뉴 별표 · 내 순서 받기 · 저장 (위 「메뉴 별표 · 내 순서」)
  //  서버 줄이 이 브라우저의 것보다 옛것이면(저장이 서버에 닿기 전에 화면을 옮긴 경우 등) 이 브라우저의 것을 다시 올림
  let favTimer=0;
  const favSave = () => { clearTimeout(favTimer); favTimer=setTimeout(()=>{   // 잇달아 바꾸면 마지막 것만 올림
    const item={id:FAV_ID, callType:'메뉴즐겨찾기', saved:fav.at, takenBy:me0.name||'', owner:'', summary:'메뉴 별표 · 내 순서', history:JSON.stringify(fav)};
    SY.call({action:'put', item}).then(()=>{ try{ SY.live.post({t:'put', item}); }catch(_){} }).catch(()=>{}); }, 300); };
  const favFrom = items => { const r=(items||[]).find(x=>x && x.id===FAV_ID); if(favTake(r)){ draw(); myPaint(); return; }
    if(!r || !fav.at) return; let h=null; try{ h=JSON.parse(r.history||'{}'); }catch(_){}
    if(h && String(h.at||'')<String(fav.at)) favSave(); };
  const favPull = full => { if(!logged || typeof SY==='undefined') return; (full ? SY.list() : SY.listCached()).then(j=>favFrom(full ? (j && j.items) : j)).catch(()=>{}); };
  const favSet = (f, ord) => { fav={fav:f, ord:ord, at:new Date().toISOString()}; favKeep(); favSave(); };
  if(logged && typeof SY!=='undefined'){ favPull(false); try{ SY.live.on(m=>{ if(m && m.t==='put' && m.item) favFrom([m.item]); }); }catch(_){}
  }
  // 「메뉴 설정」 창의 「내 메뉴」 항목들 (2026-12-05 · 처음에는 따로 된 「내 메뉴 설정」 창이었다가 같은 날 운영팀 「메뉴설정이랑 내 메뉴설정을 같은 탭으로 · 뭐가 다른지 잘 모를 것 같아」로 아래 메뉴 설정 창 하나에 합침)
  //  사이드바 묶음 「내 메뉴」 = 메뉴 묶음마다 한 항목(열쇠 my:묶음) · 줄 [끄는 손잡이][별표][이름] · 누르는 대로 · 놓는 대로 바로 저장(「저장」 단추와 상관없음 · 헌법 스물셋) → ☰ 메뉴도 바로 다시 그림
  //  보이는 항목만(메뉴 설정 · 팀 권한으로 가린 것은 없음) · 휴대폰에서는 이 「내 메뉴」만(아래 「모두에게 보일 메뉴」 표는 PC 만)
  const myRow = (it, many) => `<div class="smy-r" data-smkey="${esc(it.key)}">${SY.dragHandle().replace('class="sy-drag"', `class="sy-drag${many ? '' : ' off'}"`)}`
    + (it.href ? `<button type="button" class="ic-btn sm sm-star${isFav(it)?' on':''}" data-smfav="${esc(it.key)}" aria-pressed="${isFav(it)}" title="${isFav(it)?'별표 빼기':'자주 쓰는 메뉴로 별표'}" aria-label="${esc(it.b)} 별표">${STAR_SVG}</button>` : '<span class="smy-nostar"></span>')
    + `<span class="smy-nm">${esc(it.chips ? it.b.replace(/\s*\(.*$/,'') : it.b)}</span></div>`;
  const MY_GRP='내 메뉴', ALL_GRP='모두에게 보일 메뉴';
  const myBox = g => segsOf(g).map(s=>(s.sub ? `<div class="smy-sub">${esc(s.sub)}</div>` : '') + `<div class="smy-seg" data-seg="${esc(s.sk)}">${s.its.map(it=>myRow(it, s.its.length>1)).join('')}</div>`).join('');
  const mySecs = () => G.filter(g=>segsOf(g).length).map(g=>({key:'my:'+g.k, label:g.t, group:MY_GRP, html:`<div class="smy-box" data-mybox="${esc(g.k)}">${myBox(g)}</div>`}));
  const myPaint = () => { if(!mc || mc.hidden) return; mc.querySelectorAll('[data-mybox]').forEach(b=>{ const g=G.find(x=>x.k===b.dataset.mybox); if(g) b.innerHTML=myBox(g); }); };   // 다른 창 · PC 에서 바뀐 것을 받았을 때 (관리 표의 고치던 칸은 그대로)
  // 메뉴 설정 창: 묶음마다 항목 · PC ☐ · 모바일 ☐ · 로그인 없이 ☐ (체크 = 보임). 「저장」을 눌러야 모두에게 적용. 「로그인 없이」 칸은 모두 고칠 수 있음 (2026-12-01 · 예전에는 로그인해야 열리는 화면의 칸을 잠갔음)
  //  2026-12-03 공통 설정 창(SY.settings · 헌법 열둘): 사이드바 = 메뉴 묶음(맨 위 · 예약보조 · 운영보조 …) · 오른쪽 = 그 묶음의 항목 표 · 「저장」 = × 왼쪽 · 「취소」 없앰(× · Esc)
  let mc=null, mcApi=null;
  const mcRows = () => [{t:'맨 위', items:[{key:'my', b:'나의 할일'}]}].concat(G.map(g=>({t:g.t, items:g.items.filter(isItem).map(it=>({key:it.key, b:it.b}))})).filter(g=>g.items.length));
  const mcTable = rows => `<table class="smc-t"><thead><tr><th>메뉴</th><th>PC</th><th>모바일</th><th>로그인 없이</th><th class="smc-team"><span class="sy-ttl"><span>볼 수 있는 팀</span><button type="button" class="sy-help" aria-label="볼 수 있는 팀 설명">?</button></span></th></tr></thead><tbody>${rows}</tbody></table>`;
  //  볼 수 있는 팀 (2026-12-04 · 팀 권한): 줄마다 팀 체크 단추(SY.whoBtn · what 팀 · 기본 「모두」) — 고른 팀 id 는 단추의 data-ids · 처음 값 data-was · 팀 목록 = 공유 기록 teamdb (SY_TEAM.list)
  //   늘 보이는 항목(SY_TEAM.EXEMPT — 첫 화면 · 멤버관리 · 품목관리 · 메뉴 설정 · 나의 할일)은 단추 없이 「모두」
  let mcTeams=[];
  const mcTeamIds = k => { const c=cfg[k], V=new Set(mcTeams.map(t=>t.id)); return (c && Array.isArray(c.t) ? c.t : []).filter(id=>V.has(id)); };
  const mcTeamBtn = (k, label, ids, was) => SY.whoBtn({sel:ids.map(id=>(mcTeams.find(t=>t.id===id)||{}).name).filter(Boolean), names:mcTeams.map(t=>t.name), def:'모두', what:'팀', cls:'sy-sel smc-tb',
    attrs:`data-smteam="${esc(k)}" data-ids="${esc(ids.join(','))}" data-was="${esc(was==null ? ids.join(',') : was)}" aria-label="${esc(label)} 볼 수 있는 팀"`});
  const mcTeamTd = it => `<td class="smc-team">${typeof SY_TEAM!=='undefined' && SY_TEAM.EXEMPT[it.key] ? '<span class="smc-all">모두</span>' : mcTeams.length ? mcTeamBtn(it.key, it.b, mcTeamIds(it.key)) : '<span class="smc-all">모두</span>'}</td>`;
  const mcHelp = () => `<p>팀을 고르면 그 팀 멤버(로그인한 사람)에게만 메뉴에 보이고, 주소로 열어도 막힙니다.</p><ul><li>아무 팀도 고르지 않으면 모두에게 보입니다.</li><li>한 사람이 여러 팀이면 그 팀 가운데 하나만 맞아도 보입니다.</li><li>로그인하지 않은 사람에게는 「로그인 없이」 칸대로 보입니다.</li><li>첫 화면 · 멤버관리 · 품목관리 · 메뉴설정 · 나의 할일은 늘 모두에게 보입니다.</li><li>화면만 가립니다 — 다른 화면에서 쓰는 자료는 그대로입니다.</li></ul>`;
  document.addEventListener('sy-who', e=>{ const d=e.detail||{}, k=d.ds && d.ds.smteam; if(k==null || !mc || !d.el) return;
    const ids=(d.list||[]).map(n=>(mcTeams.find(t=>t.name===n)||{}).id).filter(Boolean), td=d.el.closest('td'); if(!td) return;
    td.innerHTML=mcTeamBtn(k, (d.el.getAttribute('aria-label')||'').replace(/ 볼 수 있는 팀$/,''), ids, d.ds.was||''); mcDirty(); });
  async function mcOpen(){
    const first=!mcApi;
    // 받는 동안: 창을 먼저 띄우고 표 자리에 스켈레톤 (2026-11-27 · 예전에는 받을 때까지 아무것도 안 떴음) — 그사이 닫았으면 다시 띄우지 않음
    //  2026-12-05: 「내 메뉴」(사람마다 별표 · 순서 · 바로 저장 · PC · 휴대폰) + 「모두에게 보일 메뉴」(아래 표 · 「저장」 · PC 만) 한 창 — 「저장」 단추는 「모두에게 보일 메뉴」 항목을 볼 때만 보임(onShow)
    const admin=!MQ.matches, saveVis = k => { const sv=mc && mc.querySelector('[data-smcsave]'), er=mc && mc.querySelector('#smcErr'), on=!/^my:/.test(k||''); if(sv) sv.hidden=!on; if(er) er.hidden=!on; const tp=mc && mc.querySelector('.sy-settop'); if(tp) tp.style.display = admin ? '' : 'none'; };   // 휴대폰(관리 표 없음)은 맨 아래 단추 줄도 숨김
    mcApi = SY.settings({id:'smcSet', title:'메뉴설정', top:'<span class="smc-err" id="smcErr"></span><button type="button" class="smc-b" data-smcsave disabled>저장</button>',
      sections: mySecs().concat(admin ? [{key:'load', label:'불러오는 중', group:ALL_GRP, html:mcTable(SY.skel('table', 8, {cols:4, label:'메뉴설정을 불러오는 중'}))}] : []), onShow:saveVis, onClose:mcClose});
    mc=mcApi.root; saveVis(mc.querySelector('.sy-setwin').dataset.setOn);
    if(first){ mc.classList.add('smc-wrap');
      mc.addEventListener('click', e=>{ if(e.target.closest('[data-smcsave]')) mcSave();
        const s=e.target.closest('[data-smfav]'); if(!s) return; e.preventDefault();   // 내 메뉴 별표: 켜고 끔 (바로 저장)
        const k=s.dataset.smfav, on=!fav.fav.includes(k); favSet(on ? [...fav.fav, k] : fav.fav.filter(x=>x!==k), fav.ord); draw();
        s.classList.toggle('on', on); s.setAttribute('aria-pressed', on); s.title = on ? '별표 빼기' : '자주 쓰는 메뉴로 별표'; });
      mc.addEventListener('change', e=>{ if(e.target.matches('[data-smck]')) mcDirty(); });
      SY.sortable(mc, {item:'.smy-r', onEnd:(rows, row)=>{ const seg=row.closest('[data-seg]'); if(!seg) return;   // 내 메뉴 순서: 놓으면 바로 저장 · 안 보이는 항목의 자리는 뒤에 그대로 남김
        const sk=seg.dataset.seg, now=rows.map(x=>x.dataset.smkey), old=Array.isArray(fav.ord[sk]) ? fav.ord[sk] : [];
        favSet(fav.fav, {...fav.ord, [sk]: now.concat(old.filter(k=>!now.includes(k)))}); draw(); }}); }
    mcApi.open(); favPull(true);
    if(!admin) return;
    const fresh=await cfgPull();   // 다른 사람이 방금 바꾼 것 위에 덮어쓰지 않게 최신부터
    try{ const j=await SY.list(), it=(j.items||[]).find(x=>x && x.id===SY_TEAM.ID && !x.deleted); mcTeams=SY_TEAM.list(JSON.parse((it && it.history)||'null')).map(t=>({id:t.id, name:t.name})); }catch(_){}   // 팀 목록 (팀 권한 칸)
    if(mc.hidden) return;
    SY.settings({id:'smcSet', sections: mySecs().concat(mcRows().map((g,i)=>({key:'g'+i, label:g.t, group:ALL_GRP, html: mcTable(g.items.map(it=>`<tr><td>${esc(it.b)}</td>`
          + ['pc','m'].map(f=>{ const lock=it.key==='menucfg'; return `<td><input type="checkbox" data-smck="${esc(it.key)}|${f}" aria-label="${esc(it.b)} ${f==='pc'?'PC':'모바일'}"${lock || cfgOf(it.key, f) ? ' checked' : ''}${lock ? ' disabled title="메뉴설정은 늘 보입니다"' : ''}></td>`; }).join('')
          + `<td><input type="checkbox" data-smck="${esc(it.key)}|g" aria-label="${esc(it.b)} 로그인 없이"${cfgOf(it.key, 'g') ? ' checked' : ''}></td>${mcTeamTd(it)}</tr>`).join(''))}))), onShow:saveVis, onClose:mcClose});
    mc.querySelectorAll('.smc-team .sy-help').forEach(b=>SY.help(b, mcHelp));  saveVis(mc.querySelector('.sy-setwin').dataset.setOn);
    mc.querySelector('#smcErr').textContent = fresh ? '' : '서버(Cloudflare)가 아직 예전 코드라 설정을 불러오지 못했습니다 — 저장해도 로그인하지 않은 화면에는 적용되지 않을 수 있습니다.';
    const sv=mc.querySelector('[data-smcsave]'); sv.disabled=false; sv.classList.remove('dirty');
    mc.querySelectorAll('[data-smck]').forEach(c=>{ c.dataset.was=c.checked?'1':''; }); }
  // 고친 채 닫으면 묻기 (2026-12-28 공통 QA · 운영팀 「고치는 창을 고친 채 닫으면 묻는다」) — 「모두에게 보일 메뉴」 표를 고치고 저장하지 않았을 때(「저장」 노란 점)만 · 내 메뉴(별표 · 순서)는 바로 저장이라 묻지 않음
  let mcAsking=false;
  function mcClose(){ const sv=mc && mc.querySelector('[data-smcsave]'); if(!sv || !sv.classList.contains('dirty')) return;
    if(!mcAsking){ mcAsking=true; SY.yes('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기').then(ok=>{ mcAsking=false; if(ok){ sv.classList.remove('dirty'); mcApi.close(); } }); }
    return false; }
  const mcDirty = () => { const sv=mc && mc.querySelector('[data-smcsave]'); if(sv) sv.classList.toggle('dirty', [...mc.querySelectorAll('[data-smck]')].some(c=>c.checked!==!!c.dataset.was) || [...mc.querySelectorAll('[data-smteam]')].some(b=>b.dataset.ids!==b.dataset.was)); };   // 저장하지 않은 수정 = 「저장」에 노란 점 (헌법 여섯)
  async function mcSave(){
    const next={...cfg}; mc.querySelectorAll('[data-smck]').forEach(c=>{ const [k,f]=c.dataset.smck.split('|'); (next[k] = {...(next[k]||{})})[f]=c.checked; });   // 이 화면에 없는 항목(다른 사이트에만 있는 것)의 설정은 그대로 둠
    mc.querySelectorAll('[data-smteam]').forEach(b=>{ const k=b.dataset.smteam, ids=(b.dataset.ids||'').split(',').filter(Boolean), o={...(next[k]||{})}; if(ids.length) o.t=ids; else delete o.t; next[k]=o; });   // 볼 수 있는 팀 (빈 = 모두)
    const errEl=mc.querySelector('#smcErr'), sv=mc.querySelector('[data-smcsave]'); errEl.textContent=''; sv.disabled=true;
    try{ const now=new Date().toISOString(), me=((typeof SY!=='undefined' && SY.user && SY.user()) || {}).name || '';
      await SY.call({action:'put', item:{id:'menudb', callType:'메뉴설정', saved:now, takenBy:me, owner:'', summary:'메뉴설정 (PC · 모바일 · 로그인 없이 보일 메뉴)', history:JSON.stringify({cfg:next, at:now, by:me})}});
      cfg=next; try{ localStorage.setItem('sy_menu_cfg', JSON.stringify(cfg)); }catch(_){} draw(); document.dispatchEvent(new Event('sy-menucfg')); mc.hidden=true; }
    catch(e){ errEl.textContent='저장하지 못했습니다: '+(e.code==='bad_key' ? '로그인을 다시 해 주세요' : (e.code || e.message || e)); }
    sv.disabled=false; }
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && mc && !mc.hidden && !mcAsking){ e.preventDefault(); e.stopImmediatePropagation(); mcApi.close(); } }, true);   // 묻는 창이 떠 있으면 그 창의 Esc(「취소」)로
  document.body.appendChild(wrap);
  const btn=document.createElement('button'); btn.type='button'; btn.className='smenu-btn'; btn.title='메뉴 열기 / 닫기'; btn.setAttribute('aria-label','메뉴'); btn.innerHTML='☰ <span>메뉴</span>';
  hd.insertBefore(btn, hd.firstChild);
  // 글자 크기 버튼 (2026-11-26): 헤더 오른쪽 끝 (첫 화면은 매뉴얼 버튼 바로 앞). 누르면 작은 창에 슬라이더 (85% ~ 140% · 5% 씩) — 움직이는 대로 바로 바뀜. 바깥 · Esc 로 닫기
  const fw=document.createElement('span'); fw.className='fz-wrap';
  { const pct = v => Math.round(v*100)+'%';
    fw.innerHTML = `<button type="button" class="smenu-btn fz-btn" title="글자 크기 바꾸기" aria-label="글자 크기" aria-haspopup="true"><b class="fz-ic"><small>가</small>가</b></button>`
      + `<div class="fz-pop" role="group" aria-label="글자 크기" hidden><div class="fz-t"><b>글자 크기</b><output class="fz-v"></output></div>`
      + `<div class="fz-row"><i class="fz-s" aria-hidden="true">가</i><input type="range" class="fz-range" min="${syFont.MIN}" max="${syFont.MAX}" step="0.05" aria-label="글자 크기"><i class="fz-l" aria-hidden="true">가</i></div>`
      + `<button type="button" class="fz-reset">보통으로</button></div>`;
    hd.appendChild(fw);
    const fb=fw.querySelector('.fz-btn'), fp=fw.querySelector('.fz-pop'), rg=fw.querySelector('.fz-range'), out=fw.querySelector('.fz-v'), rs=fw.querySelector('.fz-reset');
    const draw = () => { const cur=syFont.get(); rg.value=cur; out.textContent=pct(cur); rs.disabled = cur===1; };
    // 창 자리: 버튼 왼쪽에 맞추되 화면 오른쪽 밖으로 나가면 그만큼 왼쪽으로 (줄이 바뀌어 버튼이 왼쪽에 있어도 화면 안에)
    const place = () => { fp.style.left='0px'; const r=fp.getBoundingClientRect(), over=r.right-(document.documentElement.clientWidth-8); if(over>0) fp.style.left=-Math.min(over, Math.max(0, r.left-8))+'px'; };
    const fopen = v => { fp.hidden=!v; fb.classList.toggle('on', v); if(v){ draw(); place(); } };
    fb.addEventListener('click', ()=>fopen(fp.hidden));
    rg.addEventListener('input', ()=>{ syFont.set(+rg.value); out.textContent=pct(syFont.get()); rs.disabled = syFont.get()===1; });
    rs.addEventListener('click', ()=>{ syFont.set(1); draw(); });
    document.addEventListener('click', e=>{ if(!fp.hidden && !fw.contains(e.target)) fopen(false); });
    document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !fp.hidden){ fopen(false); fb.focus(); } }); }
  // ===== 매뉴얼 (2026-11-21): 헤더 맨 오른쪽 위 책 버튼 → 이 페이지의 매뉴얼(manual/페이지.html)을 큰 창으로 =====
  //  형식(노션 「네이버→사유원 예약 이관」 따라): [1단계] 제목 · 화면 사진(번호 표시) · 짧은 설명 · 접는 칸(이럴 때는 …). 아직 없는 페이지는 「준비 중」
  //  2026-12-17 운영팀 「매뉴얼은 모든 메뉴의 헤더에」: 어느 화면에서 열어도 첫 화면과 같은 매뉴얼(탭 셋 · manual/index.html) — 화면마다 따로 있던 매뉴얼 파일(manual/페이지.html)은 없음
  const MAN_KEY = 'index';
  const MAN_NAME = '사유원 운영 시스템';
  const mbk=document.createElement('button'); mbk.type='button'; mbk.className='smenu-btn man-btn'; mbk.title=`${MAN_NAME} 매뉴얼 (사용 방법)`; mbk.setAttribute('aria-label','매뉴얼');
  mbk.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M12 6.5C10.2 5 7.6 4.3 4 4.5v13c3.6-.2 6.2.5 8 2 1.8-1.5 4.4-2.2 8-2v-13c-3.6-.2-6.2.5-8 2Zm0 0v13"/></svg><span>매뉴얼</span>';
  // 위치 (2026-11-21 변경): 헤더 맨 오른쪽. 오른쪽에 다른 것(이름 · 나의 할일 · 로그아웃 등)이 있으면 그 뒤, 없으면 오른쪽 끝으로 밀어 붙임
  // 2026-11-24: 매뉴얼 버튼은 첫 화면에만 → 2026-12-17 운영팀 「모든 메뉴의 헤더에」: 머리줄이 있는 모든 화면에 (첫 화면과 같은 자리 · 같은 모양 · 휴대폰은 css/menu.css 대로 숨김)
  //  빼는 곳: 로그인 없이 보는 공유 화면(group.html?book=) · 팝업 안(위 window.parent 검사)
  //  2026-12-29 운영팀 「매뉴얼 버튼도 헤더에 넣어야지」: 고객 응대 매뉴얼 화면(manual.html)에도 — 예외 없음 (헌법 서른 · 다른 화면과 같은 매뉴얼 맨 위)
  const manOn = !(herePath==='group.html' && hereQ.get('book'));
  if(manOn) hd.appendChild(mbk);
  // 자동 알림 모아보기 단추는 2026-12-17 머리줄에서 뺌 (운영팀 「헤더에 있을 내용이 아닌 것 같아 · 매뉴얼에 새 탭으로」) → 첫 화면 「매뉴얼」 › 「자동 알림」 탭 (아래 MAN_TABS · js/common.js SY_AUTO.manual)
  //  담당 한눈에 보기 (2026-12-05 운영팀 「알림 좌측 · 글자크기 우측에 담당자를 통합적으로」 · js/ownmgr.js SY_OWN · 휴대폰은 숨김): 「매뉴얼」 바로 왼쪽
  //  2026-12-17 헌법 서른: 묶음 ② (담당 · 알림) 이라 「가가」 왼쪽으로 — 예전에는 가가와 매뉴얼 사이
  const ownB = (isHomePg && manOn && SY.user && SY.user() && typeof SY_OWN!=="undefined") ? SY_OWN.btn() : null;
  if(ownB) fw.before(ownB);   // 담당 단추는 지금처럼 첫 화면에만 (2026-12-17 매뉴얼만 모든 화면으로)
  // 2026-11-26: 글자 크기 버튼(fw)이 모든 화면의 오른쪽 끝에 생김 → 밀어 붙이는 것은 fw, 매뉴얼 버튼은 그 바로 뒤
  if(manOn) mbk.style.marginLeft='0';
  //  2026-12-17 헌법 서른 3: 「가가」 앞은 묶음 간격(--hd-grp-gap · css/menu.css) · 첫 화면은 「담당」이 오른쪽 묶음의 맨 앞이라 그것을 밀어 붙임
  const manPlace = () => { fw.style.marginLeft='var(--hd-grp-gap)'; const lead=(ownB && ownB.isConnected && ownB.offsetParent) ? ownB : fw; if(lead!==fw) lead.style.marginLeft='';
    const hr=hd.getBoundingClientRect(), pr=parseFloat(getComputedStyle(hd).paddingRight)||0, last=(manOn && mbk.offsetParent) ? mbk : fw;
    if(hr.right-pr-last.getBoundingClientRect().right > 4) lead.style.marginLeft='auto'; };
  requestAnimationFrame(manPlace); window.addEventListener('load', manPlace);
  try{ new ResizeObserver(()=>requestAnimationFrame(manPlace)).observe(hd); new MutationObserver(ms=>{ if(ms.some(m=>m.target!==mbk && !mbk.contains(m.target) && m.target!==fw && !fw.contains(m.target) && !(ownB && (m.target===ownB || ownB.contains(m.target))))) requestAnimationFrame(manPlace); }).observe(hd, {subtree:true, attributes:true, attributeFilter:['hidden','style','class'], childList:true}); }catch(_){}
  //  머리줄 높이 → --sy-hd-h (2026-12-03): 휴대폰에서 나의 할일을 머리줄 바로 아래부터 채워 ☰ 메뉴가 늘 보이게 (css/mypop.css · css/group.css #myModal)
  const hdH = () => document.documentElement.style.setProperty('--sy-hd-h', Math.round(hd.getBoundingClientRect().height)+'px');
  hdH(); try{ new ResizeObserver(hdH).observe(hd); }catch(_){}
  const MAN_TABS = MAN_KEY==='index';   // 매뉴얼 두 종류 (2026-12-03): 첫 화면 매뉴얼만 탭 — 사용법 · UI 용어
  // 닫기 (2026-12-03 운영팀 「닫기 버튼 필요 없어 · 매뉴얼이 아닌 쪽을 누르면 사라지게」): × 없음 — 창 바깥(어두운 곳) · 머리줄 「매뉴얼」 단추 · Esc
  const man=document.createElement('div'); man.className='man-wrap'; man.hidden=true;
  man.innerHTML=`<div class="man-bg" data-manclose></div><section class="man-panel" role="dialog" aria-modal="true" aria-label="매뉴얼"><div class="man-top"><b>📖 ${esc(MAN_NAME)} 매뉴얼</b></div>${MAN_TABS ? `<div class="man-tabs" role="tablist" aria-label="매뉴얼 종류"><button type="button" role="tab" class="on" aria-selected="true" data-mantab="${MAN_KEY}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10.2 5 7.6 4.3 4 4.5v13c3.6-.2 6.2.5 8 2 1.8-1.5 4.4-2.2 8-2v-13c-3.6-.2-6.2.5-8 2Zm0 0v13"/></svg>사용법</button>${typeof SY_AUTO!=='undefined' ? `<button type="button" role="tab" aria-selected="false" data-mantab="auto"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z"/><path d="M10.3 20a1.9 1.9 0 0 0 3.4 0"/></svg>자동 알림</button>` : ''}<button type="button" role="tab" aria-selected="false" data-mantab="ui"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>UI 용어</button></div>` : ''}<div class="man-body" id="manBody" data-manpage="${MAN_KEY}">${SY.skel('text', 9, {label:'매뉴얼을 불러오는 중'})}</div>${MAN_TABS ? `<div class="man-body" id="manBodyUi" data-manpage="ui" hidden>${SY.skel('cards', 6, {label:'UI 용어를 불러오는 중', h:'180px'})}</div><div class="man-body" id="manBodyAuto" data-manpage="auto" hidden>${SY.skel('list', 8, {label:'자동 알림을 불러오는 중'})}</div>` : ''}</section>`;   // 받는 동안 글 자리 스켈레톤 (2026-11-27 · js/common.js SY.skel) · 첫 화면은 탭 셋: 「사용법」(manual/index.html) · 「자동 알림」(2026-12-17 · SY_AUTO.manual) · 「UI 용어」(맨 끝)(manual/ui.html — 화면 부품 이름 그림 사전, 2026-12-03)
  document.body.appendChild(man);
  const manLoaded={};
  async function manLoad(body){ const key=body.dataset.manpage; 
    if(key==='auto'){ try{ await SY_AUTO.manual(body); }catch(_){ body.innerHTML='<p class="man-wait">자동 알림을 불러오지 못했습니다.</p>'; } return; }   // 자동 알림 탭 (2026-12-17): 열 때마다 지금 설정을 새로 읽음 — 직접 만든 알림이 바로 보이게
    if(manLoaded[key]) return; manLoaded[key]=true;
    try{ const r=await fetch(`${base}manual/${key}.html?t=${Date.now()}`); if(!r.ok) throw 0; const h=await r.text();
      body.innerHTML = h.replace(/(src|href)="img\//g, `$1="${base}manual/img/`); }
    catch(_){ manLoaded[key]=false; body.innerHTML=`<p class="man-wait">이 페이지의 매뉴얼은 준비 중입니다.</p>`; } }
  const manTab = key => { man.querySelectorAll('[data-mantab]').forEach(b=>{ const on=b.dataset.mantab===key; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    let cur=null; man.querySelectorAll('.man-body').forEach(b=>{ b.hidden = b.dataset.manpage!==key; if(!b.hidden) cur=b; }); if(cur) manLoad(cur); };
  function openMan(){ man.hidden=false; document.documentElement.classList.add('man-open'); const cur=man.querySelector('.man-body:not([hidden])'); if(cur) manLoad(cur); }
  const closeMan = () => { man.hidden=true; document.documentElement.classList.remove('man-open'); };
  mbk.addEventListener('click', ()=>man.hidden ? openMan() : closeMan());
  man.addEventListener('click', e=>{ if(e.target.closest('[data-manclose]')) closeMan();
    const tb=e.target.closest('[data-mantab]'); if(tb){ manTab(tb.dataset.mantab); return; }   // 탭 · 글 안의 「UI 용어」 단추
    const jp=e.target.closest('[data-manjump]'); if(jp){ const t=man.querySelector('#'+CSS.escape(jp.dataset.manjump)); if(t){ t.scrollIntoView({behavior:'smooth', block:'start'}); t.classList.add('flash'); setTimeout(()=>t.classList.remove('flash'), 1200); } return; }   // UI 용어 「한눈에」 이름표 → 그 그림으로 (주소 #… 는 쓰지 않음 — 첫 화면 #att 등과 겹침)
const im=e.target.closest('.man-body img'); if(im){ const z=document.createElement('div'); z.className='man-zoom'; z.innerHTML='<img alt=""><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>'; z.firstChild.src=im.src; z.onclick=()=>z.remove(); document.body.appendChild(z); } });
  document.addEventListener('keydown', e=>{ if(e.key!=='Escape') return; const z=document.querySelector('.man-zoom'); if(z){ z.remove(); return; } if(!man.hidden) closeMan(); });
  // 메뉴는 어느 화면이든 헤더 아래에 떠서 뒤를 옅게 어둡게 하고, 어두운 곳 · ☰ · Esc 로 닫힘 (2026-11-28 · 첫 화면에서만 왼쪽에 붙여 두던 모양은 없앰 — 품목관리 · 멤버관리에서 바깥을 눌러도 안 닫히고 화면 왼쪽을 가렸음)
  const setTop = () => document.documentElement.style.setProperty('--sm-top', Math.max(0, Math.round(hd.getBoundingClientRect().bottom))+'px');
  const open = v => { if(v){ setTop(); favPull(true); } wrap.hidden=!v; document.documentElement.classList.toggle('smenu-open', v); btn.classList.toggle('on', v); };
  window.addEventListener('resize', ()=>{ if(!wrap.hidden) setTop(); });
  document.addEventListener('sy-setopen', ()=>open(false));   // 설정 창(SY.settings)이 열리면 메뉴를 접음 — 창이 메뉴에 가리지 않게 (2026-12-03)
  hd.addEventListener('click', e=>{ if(!wrap.hidden && e.target.closest('button')!==btn) open(false); });   // 헤더의 다른 곳도 메뉴 바깥
  window.syMenu = open;
  // 로그인한 사람 이름: 「나의 할일」 바로 왼쪽 (2026-12-03 운영팀 「누구로 로그인되어 있는지 확인」) — 화면 JS 가 채우는 이름 칸(.me · .sys-me · #whoName)이 비어 있으면(근무일정표 등) 여기서 채움 · 사번은 보이지 않음
  //  앞의 사람 그림은 이모지 👤(Windows 에서 보라색)가 아니라 흰 선 그림 (헌법 열 · 운영팀 「보라색 아이콘 말고 흰색」) — 이름 칸에 이름만 있으면 여기서 그림을 붙임 (예전 화면이 「👤 이름」을 넣어도 이모지는 지움 · 2026-12-28)
  if(logged){
    const ME_SVG='<svg class="me-ic" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>';
    let meName=''; try{ meName=((typeof SY!=='undefined' && SY.user && SY.user()) || JSON.parse(localStorage.getItem('sy_user')||'null')||{}).name||''; }catch(_){}   // 관리자 계정으로 들어와 본인을 확인한 사람은 그 이름 (2026-12-15)
    const meFix = el => { const w=document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;   // 이모지가 없어도 이름이 있으면 선 그림 (2026-12-28 운영팀 「👤 이모지는 빼고 선 그림은 그대로」 · 예전 화면이 넣는 👤 는 지움)
      while((n=w.nextNode())) if(n.nodeValue.includes('👤')) n.nodeValue=n.nodeValue.replace(/👤\s*/g,'');
      if(!el.querySelector('.me-ic') && el.textContent.trim()) el.insertAdjacentHTML('afterbegin', ME_SVG); };
    let meEl=hd.querySelector('#whoName') || hd.querySelector('.me, .sys-me');
    if(!meEl && meName){ meEl=document.createElement('span'); meEl.className='me'; const my=hd.querySelector('[data-mypop], #myOpenBtn'); if(my) my.before(meEl); else hd.appendChild(meEl); }
    const acctN=(typeof SY!=='undefined' && SY.acct) ? SY.acct() : '';   // 화면 머리에서 저장소의 로그인 이름(관리자 계정)을 바로 넣은 화면도 본인 확인한 사람 이름으로 (2026-12-15)
    //  머리줄 이름 = 로그인한 계정 (2026-12-16 운영팀 「admin 으로 로그인했으면 헤더에는 admin · 다른 곳(담당 · 과업 · 수정 기록 등)에 이름이 들어가면 확인한 그 사람」)
    //   관리자 계정으로 들어와 본인을 확인한 사람: 화면 JS 가 머리줄에 그 사람 이름(SY.user().name)을 넣어도 여기서 관리자 계정 이름(SY.acct())으로 바꿈 — 글자만 바꾸므로 칸 안의 다른 것(단체 화면 #f_owner 등)은 그대로 · 화면이 다시 넣어도 다시 바꿈
    const hdName = acctN || meName, swapAcct = el => { if(!acctN || !meName || acctN===meName) return; const w=document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
      while((n=w.nextNode())) if(n.nodeValue.includes(meName) && !n.nodeValue.includes(acctN)) n.nodeValue=n.nodeValue.split(meName).join(acctN); };
    if(meEl){ if(hdName && !meEl.textContent.trim()) meEl.innerHTML=`<b>${esc(hdName)}</b>`;
      const fixAll = () => { swapAcct(meEl); meFix(meEl); }; fixAll(); try{ new MutationObserver(fixAll).observe(meEl, {childList:true, subtree:true, characterData:true}); }catch(_){} }
  }
  // 나의 할일: 모든 화면 헤더에 (없는 화면 · 네이버 이관 · 견적서 등은 여기서 버튼과 팝업을 만듦, 2026-11-18). 메뉴에서는 뺌
  if(logged && !hd.querySelector('[data-mypop], #myOpenBtn')){
    const mb=document.createElement('button'); mb.type='button'; mb.className='smenu-my'; mb.textContent='나의 할일'; mb.title='단체 예약 · 개인고객 통화 · 기타 개인 업무의 할일을 한눈에 (팝업)';
    const meEl=hd.querySelector('.me, .sys-me'); if(meEl) meEl.after(mb); else hd.appendChild(mb);   // 이름 바로 뒤 (헤더 왼쪽: ☰ 메뉴 · 시스템 이름 › 화면 · 이름 · 나의 할일)
    window.syMyPop();   // 팝업 틀을 만들어 붙임 (위 「나의 할일 팝업」 하나)
    mb.addEventListener('click', ()=>window.openMyPop());
  }
  // 「나의 할일」 자리 고정 (2026-12-04 운영팀 「나의 할일은 이름 글씨 옆에 · 모든 헤더에서 공통의 위치에 고정」 · 헌법 열일곱): 늘 이름 바로 뒤
  //  화면 JS 가 머리줄에 단추를 더 넣어도(알림 관리 · 담당 · 퇴근 찍기 …) 이름과 나의 할일 사이에 끼지 않게 — 머리줄이 바뀔 때마다 나의 할일을 이름 뒤로 옮김(바로 뒤면 그대로)
  if(logged){
    const pinMy = () => { const me=hd.querySelector('#whoName') || hd.querySelector('.me, .sys-me'), my=hd.querySelector('[data-mypop], #myOpenBtn, .smenu-my');
      if(me && my && me.parentNode===my.parentNode && me.nextElementSibling!==my) me.after(my);
      //  머리줄 「출근」(js/att.js .att-hd)은 늘 나의 할일 바로 뒤 (2026-12-17 운영팀 「출근 버튼은 나의 할일 옆에 고정 · 몇 번째 적용이 안 됨」 — 근무일정표처럼 출근이 나의 할일보다 먼저 그려지거나 다른 묶음에 들어가 오른쪽 끝에 붙던 것)
      const at=hd.querySelector('.att-hd'); if(my && at && my.nextElementSibling!==at) my.after(at); };
    pinMy(); try{ new MutationObserver(pinMy).observe(hd, {childList:true, subtree:true}); }catch(_){}
  }
  // 「나의 할일」 옆 과업 수 (2026-12-04 운영팀 「근무일정표에서 오늘 마감 과업이 있는데 안 세진다 · 숫자 붙여 줘」): 모든 화면 머리줄에 단체 · 개인고객 화면과 같은 「과업 n」
  //  숫자 = 나의 할일 「오늘까지 n개」 그대로 — 보이지 않는 과업 계산 창(group.html?my=1&embed=1&engine=1 · js/group/14-task-sim.js paintMyCount)이 목록이 바뀔 때마다 보내는 n
  //  첫 화면은 이미 있는 계산 창(#dashEngine)의 알림을 받고, 그 밖의 화면은 여기서 계산 창을 하나 띄움 · 단체 · 개인고객 화면은 자기 숫자(#myCount)가 있어 그대로 · 모양 = css/menu.css 「나의 할일 과업 수」 .sy-mycnt
  if(logged && window.top===window && !/[?&](embed|engine|alert|book)=/.test(location.search)){
    const myB = () => hd.querySelector('[data-mypop], #myOpenBtn, .smenu-my');
    const b0=myB();
    if(b0 && !b0.querySelector('#myCount')){
      let n=-1;
      const paint = () => { const b=myB(); if(!b || n<0) return; let c=b.querySelector('.sy-mycnt');
        if(!c){ c=document.createElement('span'); c.className='sy-mycnt'; b.appendChild(c); }
        c.hidden=!n; c.textContent = n ? `과업 ${n}` : ''; b.setAttribute('aria-label', n ? `나의 할일 · 오늘까지 과업 ${n}개` : '나의 할일'); };
      window.addEventListener('message', e=>{ const d=e.data; if(e.origin!==location.origin || !d || d.type!=='sy-my' || d.ev!=='due' || !(+d.n>=0)) return;
        if(![...document.querySelectorAll('iframe')].some(f=>f.contentWindow===e.source && /[?&]engine=1/.test(f.getAttribute('src')||''))) return;   // 계산 창이 보낸 것만
        n=+d.n; paint(); });
      if(!document.getElementById('dashEngine')){   // 첫 화면이 아닌 화면: 계산 창 하나 (화면이 다 그려진 뒤 · 개인고객 화면 startMyEngine 과 같은 방식)
        const go = () => { if(document.querySelector('iframe[src*="engine=1"]') || (typeof SY_TEAM!=='undefined' && SY_TEAM.noMy())) return;   /* 관리자 계정은 과업 수를 세지 않음 (나의 할일 없음 · 2026-12-16) */ const f=document.createElement('iframe'); f.hidden=true; f.style.display='none'; f.title='과업 계산'; f.setAttribute('aria-hidden','true'); f.tabIndex=-1;
          f.src=base+'group.html?my=1&embed=1&engine=1&t='+Date.now(); document.body.appendChild(f); };
        if(document.readyState==='complete') setTimeout(go, 1500); else window.addEventListener('load', ()=>setTimeout(go, 1500)); }
    }
  }
  btn.addEventListener('click', ()=>open(wrap.hidden));
  if(logged && typeof SY!=='undefined' && !(typeof SY_DEV!=='undefined' && SY_DEV.off('work.html')) && !document.querySelector('script[src*="js/att.js"]')){   // 배포 사이트에서는 근무일정표(DEV_PAGES)를 풀 때 같이 보임
    const s=document.createElement('script'); s.src=base+'js/att.js?v='+VER; document.body.appendChild(s); }   // 근태 — 자동 출근 · 머리줄 「퇴근 찍기」 (2026-12-01 · js/att.js)
  if(logged && typeof SY!=='undefined' && !window.syDaily && !document.querySelector('script[src*="js/dailyguard.js"]')){
    const s=document.createElement('script'); s.src=base+'js/dailyguard.js?v='+VER; document.body.appendChild(s); }   // 예약 현황 공유 · 네이버 이관 마감 팝업 — 어느 화면을 열어 두어도 (2026-12-04 · js/dailyguard.js tick)
  if(isHomePg && logged && !location.hash && !matchMedia('(max-width:700px)').matches) open(true);   // 휴대폰에서는 펼쳐 두지 않음 — 첫 화면에 캘린더만 (2026-11-26)
  wrap.addEventListener('click', async e=>{ if(!logged && e.target.closest('[data-smmy],[data-smcfg]')){ e.preventDefault(); location.href=base+'index.html'; return; }   // 로그인 안 한 사람 → 첫 화면(로그인)
    if(e.target.closest('[data-smpw]')){ open(false); if(typeof window.syPwOpen==='function') window.syPwOpen(); else location.href=base+'index.html#pw'; return; }   // 개인 업무 보기 (2026-12-19)
    if(e.target.closest('[data-smmy]')){ open(false); const b=hd.querySelector('[data-mypop], #myOpenBtn, .smenu-my'); if(b) b.click(); else if(typeof window.openMyPop==='function') window.openMyPop(); return; }
    if(e.target.closest('[data-smout]')){   // 로그아웃 (첫 화면 js/portal.js 의 로그아웃과 같은 일 · 첫 화면이면 그 버튼을 그대로 누름)
      const lb=document.getElementById('logoutBtn'); if(lb){ lb.click(); return; }
      if(!(typeof SY!=='undefined' && SY.yes ? await SY.yes('로그아웃할까요? 다음 사람이 이름과 전화번호로 다시 로그인합니다.', '로그아웃') : confirm('로그아웃할까요? 다음 사람이 이름과 전화번호로 다시 로그인합니다.'))) return;
      ['sy_user','sayuwon_owner','sy_sender','sy_dash_cache','sy_mv_cache'].forEach(k=>{ try{ localStorage.removeItem(k); }catch(_){} }); location.href=base+'index.html'; return; }
    if(e.target.closest('[data-smcfg]')){ e.preventDefault(); open(false); mcOpen(); return; }   // 기타 설정 › 메뉴 설정
    if(e.target.closest('[data-smclose]')) open(false); else if(e.target.closest('a')) setTimeout(()=>open(false), 0); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !wrap.hidden){ e.preventDefault(); e.stopImmediatePropagation(); open(false); } }, true);
})();
