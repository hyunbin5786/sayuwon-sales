// ▣ js/common/16-apply-items.js — 고객 단체예약 신청(apply.html)의 「원하는 품목」 목록 한 곳(SY_APPLY): 품목 관리 → 고객에게 보일 줄 · 단체 화면 「신청서 관리」(보일지)가 같이 씀 (2026-12-18)
// ===== 고객 신청 품목 목록 (2026-12-18 운영팀 「원하는 품목에 들어가는 상품이 무엇인지 · 가격을 다 관리 · 품목관리에 있는 모든 것을 고객에게 보일 필요는 없다」) =====
//  build(품목 자료) = 품목 관리 → 품목 목록 (단체 화면 catalogBuild 와 같은 규칙) · lines(품목 자료, items, {we, menu}) = 고객에게 보일 줄 묶음 {view, meal, prog, goods}
//  묶음 = view 관람 · meal 관람+식사 · vprog 관람+프로그램 · prog 프로그램 · coupon 음료쿠폰 · goods 굿즈
//  ※ 묶음은 품목 관리 「구분」(kind · SY_KIND)으로 나눔 — 품목 관리에 구분이 새로 생기면 여기 lines() 에 묶음을 더해야 고객 신청서 · 예약 신청서 관리에 나옴 (2026-12-21 vprog)
//  할인(2026-12-18 운영팀 「사전예약 · 단체예약 · 특별 할인 반영」): 줄의 disc = 품목 관리 「할인 대상」(단체 화면 quoteBlocks 와 같음) · dpart / sdpart = 할인을 받는 몫(관람 + 몽몽마방을 관람권 + 메뉴로 셈할 때 = 관람권 가격만)
//  줄: {key, name, type(vw 관람 · pk 관람+식사 · mb 관람+몽몽마방 · pe 프로그램(개별) · pt 프로그램(시간) · gd 굿즈), unit, time, price, sprice, src, menus?}
//  신청서 관리 설정 = 품목 자료의 apply 칸 {hide:{열쇠:1}, nm:{열쇠:고객에게 보일 이름}, order:{view|meal|vprog|mbm|prog:[열쇠…]}, p:{열쇠:{a 평일 성인, s 평일 학생, wa 주말 성인, ws 주말 학생}}} — 몽몽마방 메뉴의 열쇠는 'mb:'+메뉴 이름(빈칸 뺌)
//   저장 = SY.quote.post({ops:[{op:'apply', apply}]}) (서버 applyOp · 로그인한 사람만) · 가격은 늘 품목 관리 가격(p 는 예전 자료로 남아 있어도 쓰지 않음 · 2026-12-18) · raw:true 로 부르면 설정을 쓰지 않은 목록(관리 화면용)
const SY_APPLY = (function(){
  const ns = s => String(s||'').replace(/\s/g,'');
  function build(d){
    const B=(d&&d.base)||{}, has=(a,s)=>(a||[]).some(x=>ns(x)===ns(s));
    //  구분을 고르지 않은 품목의 구분 = 품목 관리(document/js/document.js classify · SY_KIND)와 같은 순서 — 관람+식사 → 관람 → 몽몽마방 · 단체(시간) · 단체(개별) · 굿즈(품목 자료 base 의 목록) → 식사 (2026-12-21 · 예전엔 관람을 맨 뒤에 봄 · 지금 품목으로는 결과 같음)
    const kindOf = src => /\(관람,/.test(src) ? 'package' : (/관람/.test(src) && !/관람권|관람식사권/.test(src)) ? 'view' : has(B.mabang, src) ? 'mabang' : has(B.gtime,src) ? 'gtime' : has(B.geach,src) ? 'geach' : has(B.goods,src) ? 'goods' : 'food';
    const out=[], seen={};
    (B.raw||[]).forEach(line=>{ const c=String(line).split('|'), src0=c[0], price=c[1]; if(seen[ns(src0)]) return; seen[ns(src0)]=1; const e=((d&&d.edits)||{})[src0]||{};
      const src=String(e.src||'').trim()||src0; out.push({ src, orig:src0, name:e.name, day:e.day, kind:e.kind||kindOf(src0), hidden:!!e.hidden || c[3]==='old', disc:e.disc!=null ? !!e.disc : c[2]==='1', price:e.price!=null ? Number(e.price) : (price ? Number(price) : null), sprice:e.sprice!=null ? Number(e.sprice) : null, nostu:!!e.nostu }); });
    ((d&&d.added)||[]).forEach(a=>{ const src=a.src||a.name; out.push({ src, name:a.name, day:a.day, kind:a.kind||kindOf(src), hidden:!!a.hidden, disc:!!a.disc, price:a.price!=null ? Number(a.price) : null, sprice:a.sprice!=null ? Number(a.sprice) : null, nostu:!!a.nostu }); });
    const by={}; out.forEach(it=>{ by[ns(it.src)] ||= it; });
    out.forEach(it=>{ const s=String(it.src||''); if(s.indexOf('(학생)')<0) return; it.merged=true;   // 「(학생)」 품목 → 그 성인 품목의 학생 가격
      const base=[s.replace('(학생)',''), s.replace(/\s*관람\(학생\)/,'(관람)')].map(b=>by[ns(b)]).find(b=>b && b!==it); if(!base || base.nostu) return;
      if(base.sprice==null && it.price!=null) base.sprice=it.price; });
    return out.filter(it=>!it.hidden);
  }
  const stuP = it => !!it && !it.merged && it.sprice!=null && it.price!=null && it.sprice!==it.price ? it.sprice : null;   // 학생 가격이 성인과 다른 품목 (단체 화면 stuItemOf)
  const MB_DEF = {'사유의 밥상(단체)':'사유의 밥상','몽몽마방 런치':'비빔밥+녹두전+매실차','몽몽마방 단품':'더덕비빔밥'};   // 단체 화면 MB_DEF 이름
  const viewLabel = src => { const m=String(src).match(/\((\d\d):00~(\d\d):00\)/); return '관람' + (m ? ` (${+m[1]}~${+m[2]}시)` : ''); };
  const cfgOf = d => { const a=(d&&d.apply)||{}; return { hide:a.hide||{}, p:a.p||{}, order:a.order||{}, nm:a.nm||{}, tm:a.tm||{}, fld:a.fld||{}, opt:a.opt||{}, at:a.at||'' }; };   // opt = 드롭다운 선택지(결제 방법 · 차량 · SY_FORMF.opts · 2026-12-24) · fld = 받을 항목 · at = 저장 일시(충돌 알림) (2026-12-23 · js/common/20-form-fields.js SY_FORMF)
  //  고를 수 있는 시각 (2026-12-21 운영팀 「몽몽마방 10시반 ~ 7시 · 프로그램 9시 ~ 6시 · 해오름 산책 5시 ~ 9시 · 신청서 관리에서 각각」)
  //   시각을 받는 줄(time)마다 {a 시작, b 끝}('HH:MM' · 빈 값 = 그쪽 끝 없음) · 신청서 관리 apply.tm 에는 처음 값(TM_DEF)과 다를 때만 저장 · 고객 신청서 시각 고르기(SY.timeSel min · max)
  const TM_DEF = k => k==='mb' ? {a:'10:30', b:'19:00'} : k==='pg|haeorum' ? {a:'05:00', b:'09:00'} : /^pg\|/.test(String(k)) ? {a:'09:00', b:'18:00'} : {a:'', b:''};
  const tmOf = (cfg, k) => { const t=((cfg&&cfg.tm)||{})[k]; return t && typeof t==='object' ? {a:SY.timeOk(t.a)||'', b:SY.timeOk(t.b)||''} : TM_DEF(k); };
  //  고객에게 보일 이름 (신청서 관리 · 2026-12-18) — name 은 고객용 · oname 은 원래 이름(직원에게 보냄) · cname 은 바꾼 이름이 있을 때만
  //  기본 고객 이름 = 관람은 「관람」(9~18시 · 13~18시 모두 · 2026-12-18 운영팀) · 그 밖은 원래 이름
  //  처음엔 숨김 = 직원 · 가이드 할인 (신청서 관리에서 체크하면 hide 0 으로 보임 · 2026-12-18 운영팀 「예약 내역 특별 할인을 다 넣고 체크로」)
  //  「기타」 묶음(et|…)도 처음엔 숨김 — 어느 묶음에도 들지 않는 품목(구분 식사 · 새로 생긴 구분 · 묶음 이름 모양이 아닌 것)을 신청서 관리에 보이되 고객에게는 체크해야 보임 (2026-12-24)
  const DEF_OFF = new Set(['sp:dStaff','sp:dGuide']);
  const defOff = k => DEF_OFF.has(k) || /^et\|/.test(String(k));
  const hidden = (cfg, k) => { const h=((cfg&&cfg.hide)||{})[k]; return h===1 || h===true || (defOff(k) && h!==0); };
  const defName = r => r && r.type==='vw' && /^관람( \(\d+~\d+시\))?$/.test(String(r.name||'')) ? '관람' : String((r&&r.name)||'');   // 관람 (9~18시) · (13~18시) = 「관람」 · 품목 관리에서 더한 다른 이름의 관람은 그 이름 (2026-12-24)
  const named = (cfg, r) => { const v=String(((cfg&&cfg.nm)||{})[r.key]||'').trim() || defName(r); if(v && v!==r.name){ r.oname=r.oname||r.name; r.name=v; r.cname=v; } return r; };
  //  고객 이름이 같고 가격(성인 · 학생)도 같은 줄은 하나로 — 앞(순서가 먼저인) 줄을 씀 (2026-12-18 운영팀)
  const uniq = (arr, nameOf) => { const seen=new Set(); return arr.filter(r=>{ const k=[nameOf(r), r.price, r.sprice].join('|'); if(seen.has(k)) return false; seen.add(k); return true; }); };
  //  끌어서 정한 순서 (신청서 관리 · 2026-12-18) — 목록에 없는 열쇠(새 품목)는 지금 순서 그대로 맨 뒤 · 순서가 없는 묶음은 그대로
  const ordered = (arr, keys) => { if(!Array.isArray(keys) || !keys.length) return arr; const at=new Map(keys.map((k,i)=>[k,i])), ix=k=>at.has(k) ? at.get(k) : keys.length;
    return arr.map((r,i)=>({r,i})).sort((a,b)=>ix(a.r.key)-ix(b.r.key) || a.i-b.i).map(x=>x.r); };
  const mbKey = name => 'mb:'+ns(name);
  //  가격은 늘 품목 관리 가격 (2026-12-18 운영팀 「신청서 관리에서는 가격을 못 바꾸게 · 품목관리 가격과 같아야」) — 예전에 저장된 고객 가격(apply.p)은 지우지 않고 쓰지 않음
  const priced = (cfg, key, we, price, sprice) => ({ price, sprice });
  function lines(d, items, o){
    o=o||{}; const we=!!o.we, pre=we ? '주말/공휴일' : '평일', cfg=o.raw ? {hide:{}, p:{}} : cfgOf(d), off=k=>!o.raw && hidden(cfg, k);   // raw(신청서 관리) = 처음엔 숨김인 줄(기타)도 모두
    const find = src => items.find(x=>ns(x.src)===ns(src));
    const dayIt = it => !/네이버/.test(it.src) && String(it.src).startsWith(pre) && it.price!=null && !it.merged;
    const L={view:[], meal:[], vprog:[], prog:[], coupon:[], goods:[], etc:[]}, ord=o.order || cfgOf(d).order, tmc=cfgOf(d);
    //  used = 어느 묶음에 쓰인 품목(빈칸 뺀 이름 · 숨긴 줄도) — 나머지는 「기타」 (2026-12-24 운영팀 「품목 관리가 변동될 때마다 연동 · 꼭 되게」)
    const used = new Set(), use = src => { if(src) used.add(ns(src)); };
    //  그날 고를 수 있는가 = 단체 화면 itemSelectHTML 의 dayOk 와 같음(이름 앞 평일 · 주말/공휴일 → 품목 관리 「요일」 칸 → 이름 속 평일 · 주말 → 요일 무관)
    const red=we, dayOk = it => { const s=String(it.src); if(/^(평일|주말\/공휴일|공휴일)/.test(s)) return s.startsWith(pre);
      if(it.day==='day' || it.day==='end') return (it.day==='end')===red;
      return /주말|공휴일/.test(s) ? red : /평일/.test(s) ? !red : true; };
    const noDay = l => String(l).replace(/^(평일|주말\/공휴일|공휴일)\s*/,'').replace(/\s*\((평일|주말\/공휴일|주말|공휴일)\)/g,'').replace(/\s{2,}/g,' ').trim() || l;
    const sellable = it => it.price!=null && !it.merged && !/네이버/.test(it.src) && dayOk(it);   // 그날 파는 품목 (예전 dayIt = 이름 앞 평일 · 주말만 → 「요일」 칸 · 요일 없는 품목도 · 2026-12-24)
    const tmSet = r => { if(r.time){ const t=tmOf(tmc, r.key); r.tmin=t.a; r.tmax=t.b; } return r; };   // 고를 수 있는 시각 (신청서 관리 · 2026-12-21)
    const push = (arr, r) => { use(r.src); if(off(r.key)) return; tmSet(r); Object.assign(r, priced(cfg, r.key, we, r.price, r.sprice)); arr.push(o.raw ? r : named(cfg, r)); };
    const views=items.filter(it=>it.kind==='view' && sellable(it)), timed=views.filter(it=>/\(\d\d:00~/.test(it.src)), vb0=timed[0] || views[0];   // vb0 = 그날 관람권 (관람료만 받는 할인의 몫 vpart)
    //  이름 앞에 평일 · 주말이 없는 관람(품목 관리에서 새로 더한 것 · 「요일」 칸으로 나눔)은 품목 이름 그대로 (2026-12-24 · 예전 관람 줄의 열쇠 · 이름은 그대로)
    const vName = it => /^(평일|주말\/공휴일|공휴일)/.test(String(it.src)) ? viewLabel(it.src) : noDay(String(it.name||'').trim() || it.src);
    (timed.length ? timed : views).forEach(it=>push(L.view, { key:'vw|'+ns(vName(it)), name:vName(it), type:'vw', unit:'명', time:false, disc:!!it.disc, price:it.price, sprice:stuP(it), src:it.src }));
    //  몽몽마방 메뉴 = 기본 몽몽마방 메뉴(base.mabang) + 「(관람, 몽몽마방 ○○)」 묶음이 있는 메뉴 (2026-12-18 운영팀 「사유의 밥상은 넣고 한식 스페셜은 빼고」)
    const mbName = it => String(it.name||'').trim() || (((d&&d.base)||{}).mbName||{})[it.orig||it.src] || MB_DEF[it.orig||it.src] || it.src;
    const mbBase = new Set((((d&&d.base)||{}).mabang||[]).map(ns));
    const mbPkg = n => items.find(it=>it.kind==='package' && dayIt(it) && ns(it.src).includes(ns('(관람,몽몽마방'+n+')')));
    const anyPkg = n => items.some(it=>it.kind==='package' && ns(it.src).includes(ns('(관람,몽몽마방'+n+')')));
    const menus = items.filter(it=>it.price!=null && !it.merged && ((it.orig && mbBase.has(ns(it.orig))) || (it.kind==='mabang' && anyPkg(mbName(it)))))
      .map(it=>({ src:it.src, name:mbName(it), price:it.price })).sort((a,b)=>b.price-a.price);
    //  관람 + 식사: 이름이 「…(관람, ○○)」 모양이 아니어도(품목 관리에서 새로 더한 것) 품목 이름으로 · 요일은 dayOk (2026-12-24)
    items.filter(it=>it.kind==='package' && sellable(it) && !/몽몽마방/.test(it.src)).forEach(it=>{ const m=String(it.src).match(/\(관람,\s*(.+)\)$/); const name = m ? '관람 + '+m[1].trim() : noDay(String(it.name||'').trim() || it.src);
      push(L.meal, { key:'pk|'+ns(name), name, type:'pk', unit:'명', time:false, disc:!!it.disc, price:it.price, sprice:stuP(it), src:it.src, sadam:/사담/.test(name), vpart:vb0 ? vb0.price : null, svpart:vb0 ? stuP(vb0) : null }); });
    //  관람 + 프로그램 = 품목 관리 구분 「관람+프로그램」(vprog · 2026-12-21 운영팀 「품목관리와 연동 · 관람+프로그램 신설」) — 관람 + 식사와 같은 방식(type pk · 관람 몫 vpart)
    //   그날 고를 수 있는가 = 단체 화면 itemSelectHTML 의 dayOk 와 같음(이름 앞 평일 · 주말/공휴일 → 품목 관리 「요일」 칸 → 이름 속 평일 · 주말 → 요일 무관)
    //   해오름 산책(평일 · 주말): 품목관리에서 관람+프로그램이면 이 묶음에 「새벽 해오름 산책」 줄(열쇠 pg|haeorum 그대로 — 숨기기 · 이름 · 단체 예약 해오름 칸으로 가는 길 그대로)
    //    · 프로그램 묶음에서는 빠짐 · 관람과 함께 못 고름(pkg) (2026-12-21 운영팀 「해오름 산책도 관람+프로그램」) · 품목관리 구분이 다른 것이면 예전처럼 프로그램 묶음
    //   이름에 시각(10:00~11:00)이 있는 품목은 같은 이름 · 같은 가격이어도 줄이 따로 보이게 시각을 붙임(동행 산책 · 2026-12-21)
    const hae=new Set([SY_GOPT.PROGS.find(p=>p.key==='haeorum'), {src:SY_GOPT.HAEORUM_WE}].filter(Boolean).map(p=>ns(p.src)));
    let haeIn = false; const HAE = SY_GOPT.PROGS.find(p=>p.key==='haeorum');
    items.filter(it=>it.kind==='vprog' && !it.merged && it.price!=null && !/네이버/.test(it.src) && dayOk(it)).forEach(it=>{
      if(hae.has(ns(it.src))){ use(it.src); if(HAE && !haeIn){ haeIn=true; push(L.vprog, { key:'pg|haeorum', name:HAE.label, type:'pe', pkg:true, unit:'명', time:true, price:it.price, sprice:stuP(it), src:it.src }); } return; }
      const m=String(it.src).match(/\(관람,\s*(.+)\)$/), tm=(String(it.src).match(/\d\d:\d\d\s*~\s*\d\d:\d\d/)||[''])[0].replace(/\s/g,'');
      let name = m ? '관람 + '+noDay(m[1].trim()) : noDay(String(it.name||'').trim() || it.src); if(tm && !ns(name).includes(tm)) name += ' '+tm;
      push(L.vprog, { key:'vp|'+ns(name), name, type:'pk', unit:'명', time:false, disc:!!it.disc, price:it.price, sprice:stuP(it), src:it.src, sadam:false, vpart:vb0 ? vb0.price : null, svpart:vb0 ? stuP(vb0) : null }); });
    menus.forEach(m=>{ use(m.src); const p=mbPkg(m.name); if(p) use(p.src); });
    if(menus.length && !off('mb')){ const vb=timed[0] || views[0];
      const ms=menus.map(m=>{ const p=mbPkg(m.name); return { key:mbKey(m.name), name:m.name, src:p ? p.src : m.src, price:p ? p.price : (vb ? vb.price + m.price : m.price), sprice:p ? stuP(p) : (vb && stuP(vb)!=null ? stuP(vb) + m.price : null),
          disc:p ? !!p.disc : !!(vb && vb.disc), dpart:p || !vb ? null : vb.price, sdpart:p || !vb ? null : stuP(vb), vpart:p && vb ? vb.price : null, svpart:p && vb ? stuP(vb) : null }; })
        .filter(m=>!off(m.key)).map(m=>Object.assign(m, priced(cfg, m.key, we, m.price, m.sprice)));
      ms.splice(0, ms.length, ...ordered(ms, ord.mbm)); ms.forEach(m=>{ const v=String((cfg.nm||{})[m.key]||'').trim(); if(v) m.label=v; }); if(!o.raw) ms.splice(0, ms.length, ...uniq(ms, m=>m.label||m.name));   // 메뉴는 고르는 값(name)은 그대로 · 보이는 글만 label
      if(ms.length){ const r=tmSet({ key:'mb', name:'관람 + 몽몽마방', type:'mb', unit:'명', time:true, menus:ms }), cur=ms.find(m=>m.name===o.menu) || null;
        Object.assign(r, cur ? { price:cur.price, sprice:cur.sprice, src:cur.src, disc:cur.disc, dpart:cur.dpart, sdpart:cur.sdpart, vpart:cur.vpart, svpart:cur.svpart } : { price:null, sprice:null, src:'' }); L.meal.push(o.raw ? r : named(cfg, r)); } }
    //  차방 대관 · 당두봉갈 대관 = 「장소 대관」 한 줄 (2026-12-18 운영팀 「장소는 우리가 정함」 · 열쇠 pg|rent · 서버가 예약 메모에 「대관 신청 들어옴」)
    const RENT = Object.freeze({grp:'프로그램(시간)', key:'rent', label:'장소 대관', src:'대관'});
    const progs = [];
    [...SY_GOPT.PROGS.filter(p=>p.key!=='gaga' && p.key!=='seminar2'), ...SY_GOPT.extraProgs((d&&d.base) ? {...d.base, edits:d.edits, added:d.added} : d)].forEach(p=>{
      if(p.key==='chabang' || p.key==='dangdu'){ if(!progs.includes(RENT)) progs.push(RENT); return; } progs.push(p); });
    progs.forEach(p=>{ if(p.key==='haeorum' && haeIn) return;   // 해오름이 관람 + 프로그램 묶음에 있으면 여기서는 뺌
      const t=p.grp==='프로그램(시간)', src=p.key==='haeorum' && we ? SY_GOPT.HAEORUM_WE : p.src, it=find(src);
      push(L.prog, { key:'pg|'+p.key, name:p.label, type:t ? 'pt' : 'pe', unit:t ? (/^seminar/.test(p.key) ? '회' : '시간') : '명', time:true, price:it ? it.price : null, sprice:t ? null : stuP(it), src }); });
    //  음료쿠폰은 굿즈와 따로 묶음 (2026-12-18 운영팀 · 품목 관리 구분 coupon 이거나 이름에 「음료쿠폰」)
    //   단위: 음료쿠폰 = 「장」 · 굿즈 = 「개」 (2026-12-21 운영팀 · 글자만 — 보내는 수량은 그대로)
    items.filter(it=>(it.kind==='goods' || it.kind==='coupon') && !it.merged).forEach(it=>{ const cp=it.kind==='coupon' || /음료쿠폰/.test(it.src); push(cp ? L.coupon : L.goods, { key:'gd|'+ns(it.src), name:String(it.name||'').trim()||it.src, type:'gd', unit:cp ? '장' : '개', time:false, price:it.price, sprice:null, src:it.src }); });
    //  굿즈 · 음료쿠폰은 보이는 이름 가나다순 (2026-12-18 운영팀 · 신청서 관리 · 고객 신청서 같음)
    //  기타 = 위 어느 묶음에도 쓰이지 않은 그날 품목 (처음엔 숨김 · 신청서 관리에서 체크하면 보임 · 단체 예약에는 굿즈처럼 「이름 x수량」 · 2026-12-24)
    //   관람 · 관람+식사 · 관람+프로그램 · 식사 구분은 단위 「명」 · 그 밖 「개」 · 학생 따로 · 시각 · 할인은 없음
    progs.forEach(p=>{ use(p.src); if(p.key==='haeorum') use(SY_GOPT.HAEORUM_WE); });
    items.filter(it=>sellable(it) && !used.has(ns(it.src)) && !(it.orig && used.has(ns(it.orig)))).forEach(it=>{ const nm=String(it.name||'').trim() || it.src;
      if(L.etc.some(r=>r.src===it.src)) return; push(L.etc, { key:'et|'+ns(it.src), name:nm, type:'gd', unit:['view','package','vprog','food','mabang'].includes(it.kind) ? '명' : '개', time:false, price:it.price, sprice:null, src:it.src }); });
    [L.goods, L.coupon, L.etc].forEach(a=>a.sort((x,y)=>String(x.name).localeCompare(String(y.name),'ko')));
    ['view','meal','vprog','prog'].forEach(g=>{ L[g]=ordered(L[g], ord[g]); });   // 관람 · 관람+식사 · 관람+프로그램 · 프로그램 = 신청서 관리에서 끌어 정한 순서
    if(!o.raw) Object.keys(L).forEach(g=>{ L[g]=uniq(L[g], r=>r.name); });
    return L;
  }
  return Object.freeze({ build, lines, cfgOf, mbKey, viewLabel, ns, ordered, defName, hidden, DEF_OFF, defOff, TM_DEF, tmOf });
})();
