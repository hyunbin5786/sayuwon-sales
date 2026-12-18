// 고객 단체예약 사전 신청 화면 (apply.html · 2026-12-18 초안 · 로그인 없이): 예약 정보(단체 화면의 빨간 칸 + 이메일) + 원하는 품목을 체크하고 인원 · 시간 · 수량 → 예상 금액 → 서버 grpApplyAdd
// ===== 고객 단체예약 신청 =====
//  빨간 칸 = 단체 화면(js/group/02-state-form.js REQUIRED)과 같은 것: 단체명 · 방문일 · 관람 인원 · 입장 시각 · 차량 · 결제 · 담당자 성함 · 연락처 · 이메일 (입장문은 받지 않음)
//   방문일 · 입장 시각 · 관람 인원은 단체 화면처럼 「미정」 체크 (체크하면 그 칸은 비워도 됨 · 단체 화면 TBD_KEYS 와 같은 이름)
//  단체예약과 늘 같은 목록 (2026-12-18 운영팀 「단체예약에 종속된 기능이니 항상 연동」):
//   결제 방법 · 차종 · 프로그램 칸 = js/common/14-grp-opts.js SY_GOPT · 품목 관리에서 새로 생긴 프로그램 = SY_GOPT.extraProgs
//   관람 · 관람 + 식사 · 몽몽마방 메뉴 · 굿즈 · 가격 · 학생 가격 = 품목 관리(DB 품목 자료) — 나누는 법은 단체 화면 catalogBuild · itemSelectHTML · mbMenus 와 같음
//  관람 + 몽몽마방 = 한 줄 + 메뉴 고르기(품목 관리의 몽몽마방 메뉴) · 가격 = 「(관람, 몽몽마방 메뉴)」 품목이 있으면 그 가격, 없으면 그날 관람 + 메뉴 가격
//  가격 = 품목 관리의 가격(성인 · 학생) · 금액 = 인원 × 가격 (할인 없이 · 방문일이 없으면 평일 가격) · 서버에는 예상 금액으로 함께 보냄(직원 참고용)
//  PC(폭 900 부터) = 품목 표 + 오른쪽 선택 요약 · 휴대폰 = 카드 목록 + 아래 고정 줄(예상 금액 · 신청 보내기)
//  서버는 id 만 돌려줌(다른 예약 · 고객 자료를 읽지 않음) · 서버가 품목 이름 · 길이 · 개수를 다시 확인함
(function(){
  const $ = id => document.getElementById(id), esc = SY.esc;
  const ns = s => String(s||'').replace(/\s/g,'');
  const num = v => Math.max(0, parseInt(String(v||'').replace(/\D/g,''))||0);
  const won = n => Number(n||0).toLocaleString('ko-KR') + '원';
  const tot = n => '총 ' + won(n);   // 금액은 「총 3,745,000원」 · 가격은 「1인 50,000원」 (2026-12-18 운영팀)
  const fareTxt = () => (offDay(dateV()) ? '주말 · 공휴일 요금' : '평일 요금') + ' 적용' + (dateV() ? '' : tbd('date') ? ' (방문일 미정)' : '');
  const offDay = ymd => { if(!ymd) return false; const w=new Date(ymd+'T00:00:00').getDay(); return w===0 || w===6 || (typeof syIsHoliday==='function' && syIsHoliday(ymd)); };
  const tbd = k => $('tbd_'+k).checked;
  const dateV = () => tbd('date') ? '' : $('aDate').value;
  const dayPre = () => offDay(dateV()) ? '주말/공휴일' : '평일';
  const PC = matchMedia('(min-width:900px)');

  // ---------- 품목 관리 → 고를 품목 (단체 화면 catalogBuild 와 같은 규칙) ----------
  let CAT = null, ITEMS = [];
  function build(d){
    const B=d.base||{}, has=(a,s)=>(a||[]).some(x=>ns(x)===ns(s));
    const kindOf = src => /\(관람,/.test(src) ? 'package' : has(B.mabang, src) ? 'mabang' : has(B.gtime,src) ? 'gtime' : has(B.geach,src) ? 'geach' : has(B.goods,src) ? 'goods' : (/관람/.test(src) && !/관람권|관람식사권/.test(src)) ? 'view' : 'food';
    const out=[], seen={};
    (B.raw||[]).forEach(line=>{ const c=String(line).split('|'), src0=c[0], price=c[1]; if(seen[ns(src0)]) return; seen[ns(src0)]=1; const e=(d.edits||{})[src0]||{};
      const src=String(e.src||'').trim()||src0; out.push({ src, orig:src0, name:e.name, kind:e.kind||kindOf(src0), hidden:!!e.hidden || c[3]==='old', price:e.price!=null ? Number(e.price) : (price ? Number(price) : null), sprice:e.sprice!=null ? Number(e.sprice) : null, nostu:!!e.nostu }); });
    (d.added||[]).forEach(a=>{ const src=a.src||a.name; out.push({ src, name:a.name, kind:a.kind||kindOf(src), hidden:!!a.hidden, price:a.price!=null ? Number(a.price) : null, sprice:a.sprice!=null ? Number(a.sprice) : null, nostu:!!a.nostu }); });
    const by={}; out.forEach(it=>{ by[ns(it.src)] ||= it; });
    out.forEach(it=>{ const s=String(it.src||''); if(s.indexOf('(학생)')<0) return; it.merged=true;   // 「(학생)」 품목 → 그 성인 품목의 학생 가격 (예전 품목이어도 가격은 씀)
      const base=[s.replace('(학생)',''), s.replace(/\s*관람\(학생\)/,'(관람)')].map(b=>by[ns(b)]).find(b=>b && b!==it); if(!base || base.nostu) return;
      if(base.sprice==null && it.price!=null) base.sprice=it.price; });
    return out.filter(it=>!it.hidden);
  }
  const stuP = it => !!it && !it.merged && it.sprice!=null && it.price!=null && it.sprice!==it.price ? it.sprice : null;   // 학생 가격이 성인과 다른 품목 (단체 화면 stuItemOf)
  const find = src => ITEMS.find(x=>ns(x.src)===ns(src));
  const MB_DEF = {'사유의 밥상(단체)':'사유의 밥상','몽몽마방 런치':'비빔밥+녹두전+매실차','몽몽마방 단품':'더덕비빔밥'};   // 단체 화면 MB_DEF 이름
  const mbMenus = () => ITEMS.filter(it=>it.kind==='mabang' && it.price!=null).map(it=>({ src:it.src, name:String(it.name||'').trim() || ((CAT.base||{}).mbName||{})[it.orig||it.src] || MB_DEF[it.orig||it.src] || it.src, price:it.price })).sort((a,b)=>b.price-a.price);
  const viewLabel = src => { const m=String(src).match(/\((\d\d):00~(\d\d):00\)/); return '관람' + (m ? ` (${+m[1]}~${+m[2]}시)` : ''); };

  // 묶음마다 보일 줄: {key, name, type, unit, time, price, sprice, src, menus?}
  //  type: vw 관람 · pk 관람+식사 · mb 관람+몽몽마방 · pe 프로그램(개별) · pt 프로그램(시간) · gd 굿즈
  function lines(){
    const pre=dayPre(), dayIt = it => !/네이버/.test(it.src) && String(it.src).startsWith(pre) && it.price!=null && !it.merged;
    const L={view:[], meal:[], prog:[], goods:[]};
    const views=ITEMS.filter(it=>it.kind==='view' && dayIt(it)), timed=views.filter(it=>/\(\d\d:00~/.test(it.src));
    (timed.length ? timed : views).forEach(it=>L.view.push({ key:'vw|'+ns(viewLabel(it.src)), name:viewLabel(it.src), type:'vw', unit:'명', time:false, price:it.price, sprice:stuP(it), src:it.src }));
    const menus=mbMenus(), mbPkg=m=>ITEMS.find(it=>it.kind==='package' && dayIt(it) && ns(it.src).includes(ns('(관람,몽몽마방'+m.name+')')));
    ITEMS.filter(it=>it.kind==='package' && dayIt(it) && !/몽몽마방/.test(it.src)).forEach(it=>{ const m=String(it.src).match(/\(관람,\s*(.+)\)$/); if(!m) return; const name='관람 + '+m[1].trim();
      L.meal.push({ key:'pk|'+ns(name), name, type:'pk', unit:'명', time:false, price:it.price, sprice:stuP(it), src:it.src }); });
    if(menus.length){ const vb=timed[0] || views[0];
      const r={ key:'mb', name:'관람 + 몽몽마방', type:'mb', unit:'명', time:true, menus:menus.map(m=>{ const p=mbPkg(m);
        return { name:m.name, src:p ? p.src : m.src, price:p ? p.price : (vb ? vb.price + m.price : m.price), sprice:p ? stuP(p) : (vb && stuP(vb)!=null ? stuP(vb) + m.price : null) }; }) };
      const cur=r.menus.find(m=>m.name===(picks.get('mb')||{}).menu) || null;
      Object.assign(r, cur ? { price:cur.price, sprice:cur.sprice, src:cur.src } : { price:null, sprice:null, src:'' });
      L.meal.push(r); }
    [...SY_GOPT.PROGS.filter(p=>p.key!=='gaga' && p.key!=='seminar2'), ...SY_GOPT.extraProgs(CAT)].forEach(p=>{
      const t=p.grp==='프로그램(시간)', src=p.key==='haeorum' && offDay(dateV()) ? SY_GOPT.HAEORUM_WE : p.src, it=find(src);
      L.prog.push({ key:'pg|'+p.key, name:p.label, type:t ? 'pt' : 'pe', unit:t ? (/^seminar/.test(p.key) ? '회' : '시간') : '명', time:true, price:it ? it.price : null, sprice:t ? null : stuP(it), src }); });
    ITEMS.filter(it=>(it.kind==='goods' || it.kind==='coupon') && !it.merged).forEach(it=>L.goods.push({ key:'gd|'+ns(it.src), name:String(it.name||'').trim()||it.src, type:'gd', unit:'개', time:false, price:it.price, sprice:null, src:it.src }));
    return L;
  }
  const allLines = () => { const L=lines(); return [...L.view, ...L.meal, ...L.prog, ...L.goods]; };

  // ---------- 고른 품목: key → {on, adult, stu, qty, time, menu} ----------
  const picks = new Map(); let goodsOpen = false;
  const topStu = () => tbd('people') ? 0 : num($('aStu').value), topAdult = () => tbd('people') ? 0 : num($('aAdult').value);
  const split = r => r.sprice!=null && topStu()>0;   // 위에 학생을 적었고 학생 가격이 다른 품목만 성인 · 학생 따로
  const qtyOf = (r, p) => split(r) ? num(p.adult)+num(p.stu) : num(p.qty);
  const amtOf = (r, p) => r.price==null ? null : split(r) ? num(p.adult)*r.price + num(p.stu)*r.sprice : num(p.qty)*r.price;
  const per = r => r.type==='pt' ? `1${r.unit}` : r.type==='gd' ? '1개' : '1인';   // 가격 앞 「1인 · 1시간 · 1회 · 1개」
  const priceTxt = r => r.type==='mb' && r.price==null ? (r.menus.length ? `1인 ${won(Math.min(...r.menus.map(m=>m.price)))}~` : '') : r.price==null ? '' : r.sprice!=null && topStu()>0 ? `성인 1인 ${won(r.price)}\n학생 1인 ${won(r.sprice)}` : `${per(r)} ${won(r.price)}`;
  const box = (cls, v, lab, unit, hideLab) => `<span class="ap-unit"><i${hideLab?' class="ap-sr"':''}>${lab}</i><input type="number" class="${cls}" min="0" max="9999" step="1" inputmode="numeric" value="${esc(v||'')}" aria-label="${lab}"><span>${unit}</span></span>`;
  const qtyHTML = (r, p, pc) => split(r) ? box('ap-a', p.adult, '성인', '명') + box('ap-s', p.stu, '학생', '명')
    : box('ap-n', p.qty, r.type==='pt' ? (r.unit==='회' ? '횟수' : '이용 시간') : r.type==='gd' ? '수량' : '인원', r.unit, pc);
  const menuHTML = (r, p) => r.type!=='mb' ? '' : `<select class="sy-sel ap-menu" aria-label="몽몽마방 메뉴"><option value="">메뉴 고르기</option>${r.menus.map(m=>`<option${m.name===p.menu?' selected':''}>${esc(m.name)}</option>`).join('')}</select>`;
  const timeHTML = (r, p, pc) => r.time ? `<span class="ap-unit ap-tm"><i${pc?' class="ap-sr"':''}>희망 시각</i>${SY.timeSel(p.time||'', {none:'미정', label:r.name+' 희망 시각'})}</span>` : '';

  // 휴대폰: 카드 한 줄 (체크 · 이름 · 가격 → 체크하면 아래에 메뉴 · 인원 · 시각 · 금액)
  function cardHTML(r){ const p=picks.get(r.key)||{}, on=!!p.on, a=on ? amtOf(r,p) : null;
    return `<div class="ap-it${on?' on':''}" data-key="${esc(r.key)}"><label class="ap-it-top"><input type="checkbox" class="ap-c"${on?' checked':''}> <span class="ap-it-n">${esc(r.name)}</span><span class="ap-it-p">${esc(priceTxt(r)).replace(/\n/g,'<br>')}</span></label>`
      + (on ? `<div class="ap-it-more">${menuHTML(r,p)}${qtyHTML(r,p)}${timeHTML(r,p)}${a ? `<b class="ap-amt">${tot(a)}</b>` : ''}</div>` : '') + '</div>'; }
  // PC: 표 한 줄 (체크 · 품목 · 가격 · 인원 · 희망 시각 · 금액)
  function rowHTML(r){ const p=picks.get(r.key)||{}, on=!!p.on, a=on ? amtOf(r,p) : null;
    return `<tr class="ap-it${on?' on':''}" data-key="${esc(r.key)}"><td class="ap-tc"><input type="checkbox" class="ap-c" aria-label="${esc(r.name)}"${on?' checked':''}></td>`
      + `<td class="ap-tn"><span class="ap-it-n">${esc(r.name)}</span>${on ? menuHTML(r,p) : ''}</td><td class="ap-tp">${esc(priceTxt(r)).replace(/\n/g,'<br>')}</td>`
      + `<td class="ap-tq">${on ? qtyHTML(r,p,true) : ''}</td><td class="ap-tt">${on ? timeHTML(r,p,true) : ''}</td><td class="ap-ta">${a ? tot(a) : ''}</td></tr>`; }
  function paint(){
    if(!CAT) return;
    const L=lines(), pc=PC.matches, nOn=a=>a.filter(r=>(picks.get(r.key)||{}).on).length;
    const grp=(title, rows)=>!rows.length ? '' : pc
      ? `<tbody class="ap-grp"><tr class="ap-gh"><th colspan="6">${title}</th></tr>${rows.map(rowHTML).join('')}</tbody>`
      : `<div class="ap-grp"><h3>${title}</h3>${rows.map(cardHTML).join('')}</div>`;
    const gOn=nOn(L.goods), gHead=`<button type="button" class="ap-gtog" aria-expanded="${goodsOpen}"><span>굿즈 · 음료쿠폰</span>${gOn ? `<b class="ap-cnt">${gOn}</b>` : ''}<i class="ap-chev${goodsOpen?' up':''}" aria-hidden="true"></i></button>`;
    const goods = !L.goods.length ? '' : pc
      ? `<tbody class="ap-grp"><tr class="ap-gh"><th colspan="6">${gHead}</th></tr>${goodsOpen ? L.goods.map(rowHTML).join('') : ''}</tbody>`
      : `<div class="ap-grp">${gHead}${goodsOpen ? L.goods.map(cardHTML).join('') : ''}</div>`;
    const body = grp('관람', L.view) + grp('관람 + 식사', L.meal) + grp('프로그램', L.prog) + goods;
    $('apCats').innerHTML = pc ? `<table class="ap-tbl"><thead><tr><th></th><th>품목</th><th>가격</th><th>인원 · 수량</th><th>희망 시각</th><th>금액</th></tr></thead>${body}</table>` : body;
    paintSum();
  }
  function paintSum(){
    if(!CAT) return;
    let sum=0; const li=[];
    allLines().forEach(r=>{ const p=picks.get(r.key)||{}; if(!p.on) return; const a=amtOf(r,p), q=qtyOf(r,p); if(a) sum+=a;
      li.push(`<li><span>${esc(r.name)}${r.type==='mb' && p.menu ? ` <small>${esc(p.menu)}</small>` : ''}</span><em>${q ? `${q}${r.unit}` : ''}</em><b>${a ? tot(a) : ''}</b></li>`); });
    $('apSum').innerHTML = li.join('') || '<li class="ap-none">아직 고른 품목이 없습니다</li>';
    $('apTotal').textContent = tot(sum);
    $('apTotLab').innerHTML = `예상 금액<small>${esc(fareTxt())}</small>`;
    $('apFare').textContent = fareTxt();
  }
  const findLine = key => allLines().find(r=>r.key===key);
  function readRow(el){ const key=el.dataset.key, p=picks.get(key)||{}, v=c=>{ const x=el.querySelector(c); return x ? x.value : undefined; }, t=el.querySelector('.sy-timesel');
    ['ap-a:adult','ap-s:stu','ap-n:qty'].forEach(s=>{ const [c,k]=s.split(':'), x=v('.'+c); if(x!==undefined) p[k]=String(x).replace(/\D/g,'').slice(0,4); });
    if(t) p.time=SY.timeRead(t); picks.set(key, p);
    const r=findLine(key), a=r ? amtOf(r,p) : null, cell=el.querySelector('.ap-ta') || el.querySelector('.ap-amt');   // 금액만 고쳐 씀 (입력 중 칸을 다시 그리지 않음)
    if(cell) cell.textContent = a ? tot(a) : ''; else if(a){ const m=el.querySelector('.ap-it-more'); if(m) m.insertAdjacentHTML('beforeend', `<b class="ap-amt">${tot(a)}</b>`); }
    paintSum(); }
  const cats=$('apCats');
  cats.addEventListener('click', e=>{ if(e.target.closest('.ap-gtog')){ goodsOpen=!goodsOpen; paint(); } });
  cats.addEventListener('change', e=>{ const el=e.target.closest('.ap-it'); if(!el) return; const key=el.dataset.key;
    if(e.target.classList.contains('ap-c')){ const p=picks.get(key)||{}; p.on=e.target.checked; el.classList.remove('bad');
      if(p.on){ const r=findLine(key);   // 처음 체크하면 맨 위 인원을 넣어 둠 (고칠 수 있음)
        if(r && /^(vw|pk|mb)$/.test(r.type) && !p.adult && !p.stu && !p.qty){ p.adult=topAdult()||''; p.stu=topStu()||''; p.qty=(topAdult()+topStu())||''; }
        if(r && r.type==='gd' && !p.qty) p.qty='1'; }
      picks.set(key, p); paint(); const n=cats.querySelector(`.ap-it[data-key="${CSS.escape(key)}"] :is(.ap-menu, input[type=number])`); if(n && p.on) n.focus(); return; }
    if(e.target.classList.contains('ap-menu')){ const p=picks.get(key)||{}; p.menu=e.target.value; picks.set(key, p); el.classList.remove('bad'); paint(); return; }
    readRow(el); });
  cats.addEventListener('input', e=>{ const el=e.target.closest('.ap-it'); if(el){ el.classList.remove('bad'); readRow(el); } });
  PC.addEventListener('change', paint);

  // ---------- 예약 정보 칸 ----------
  $('aTin').innerHTML = SY.timeSel('', {label:'입장 시각'});
  //  차량 · 결제 방법: 드롭다운 없이 단추 하나 고르기(공통 세그먼트 sy-seg) · 「미정」은 칸 이름 줄의 미정 체크 (목록은 SY_GOPT — 미정은 단추에서 뺌)
  const segPaint = (box, list) => { box.innerHTML = list.filter(t=>t!=='미정').map(t=>`<button type="button" aria-pressed="false" data-v="${esc(t)}">${esc(t)}</button>`).join(''); };
  const segVal = box => (box.querySelector('[aria-pressed="true"]')||{}).dataset?.v || '';
  segPaint($('aVtype'), SY_GOPT.VTYPES); segPaint($('aPay'), SY_GOPT.PAYS);
  ['aVtype','aPay'].forEach(id=>$(id).addEventListener('click', e=>{ const b=e.target.closest('button'); if(!b) return;
    $(id).querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed', x===b ? 'true' : 'false')); $(id).closest('.ap-f').classList.remove('bad'); $(id).dispatchEvent(new Event('change', {bubbles:true})); }));
  const vehV = () => tbd('veh') ? '미정' : segVal($('aVtype')), payV = () => tbd('pay') ? '미정' : segVal($('aPay'));
  SY.enhanceDates(document);
  $('aDate').addEventListener('change', paint);
  const totPaint = () => { const a=topAdult(), s=topStu(); $('aTot').textContent = s ? `총 ${a+s}명` : ''; };
  ['aAdult','aStu'].forEach(id=>$(id).addEventListener('input', ()=>{ totPaint(); if(id==='aStu') paint(); }));
  // 미정 체크: 그 칸은 흐리게 · 비워도 됨 (단체 화면 「미정」)
  document.querySelectorAll('[data-tbdf]').forEach(f=>{ const k=f.dataset.tbdf, ck=$('tbd_'+k);
    ck.addEventListener('change', ()=>{ f.classList.toggle('tbd', ck.checked); f.classList.remove('bad'); f.querySelectorAll('.ap-in :is(input, select, button)').forEach(x=>{ x.disabled=ck.checked; }); if(k==='veh') vehPaint(); if(k==='pay') payPaint();
      if(k==='people'){ totPaint(); } paint(); }); });
  function vehPaint(){ const v=vehV(); $('aVn').disabled = !v || v==='미정'; if($('aVn').disabled) $('aVn').value=''; }
  function payPaint(focus){ const etc=payV()==='기타'; $('aPayEtc').hidden=!etc; if(etc && focus) $('aPayEtc').focus(); }
  $('aVtype').addEventListener('change', vehPaint); vehPaint();
  $('aPay').addEventListener('change', ()=>payPaint(true));
  ['input','change'].forEach(ev=>$('apForm').addEventListener(ev, e=>{ const f=e.target.closest('.ap-f'); if(f) f.classList.remove('bad'); if(e.target.id==='aAgree') e.target.closest('.ap-agree').classList.remove('bad'); }));

  (async()=>{ try{ const j=await SY.quote.get().catch(()=>null), d=(j && j.data)||{};
      if(!d.base || !Array.isArray(d.base.raw) || !d.base.raw.length) throw new Error('no_catalog');
      CAT=d; ITEMS=build(d); paint(); }
    catch(_){ cats.innerHTML='<p class="ap-empty">품목을 불러오지 못했습니다. 잠시 후 다시 열어 주세요.</p>'; } })();

  // ---------- 보내기 ----------
  const MSG = { need_name:'단체명과 담당자 성함을 넣어 주세요.', bad_phone:'연락처를 확인해 주세요.', need_email:'이메일 주소를 넣어 주세요.', bad_email:'이메일 주소를 확인해 주세요.', bad_date:'방문일을 확인해 주세요. (오늘 이후 · 모르면 미정)',
    need_people:'관람 인원을 넣어 주세요. (모르면 미정)', need_tin:'입장 시각을 골라 주세요. (모르면 미정)', need_vehicle:'차량 종류와 대수를 넣어 주세요.', need_pay:'결제 방법을 골라 주세요.',
    need_agree:'개인정보 수집 · 이용에 동의해 주세요.', need_qty:'체크한 품목의 인원 · 시간 · 수량을 넣어 주세요.', need_menu:'몽몽마방 메뉴를 골라 주세요.', bad_item:'품목 목록이 바뀌었습니다. 화면을 새로 열어 다시 골라 주세요.', too_many_items:'품목이 너무 많습니다.',
    busy:'신청이 많아 잠시 받을 수 없습니다. 잠시 후 다시 보내 주세요.' };
  function itemsOut(){ const out=[], bad=[];
    allLines().forEach(r=>{ const p=picks.get(r.key)||{}; if(!p.on) return;
      if(r.type==='mb' && !p.menu){ bad.push([r.key,'need_menu']); return; }
      const q=qtyOf(r,p), st=split(r) ? num(p.stu) : 0;
      if(!q && !tbd('people')){ bad.push([r.key,'need_qty']); return; }
      out.push({ src:r.src, name:r.name, kind:r.type, pk:/^pg\|/.test(r.key) ? r.key.slice(3) : '', menu:r.type==='mb' ? p.menu : '', qty:String(q||''), stu:String(st||''), time:p.time||'', price:r.price!=null ? String(r.price) : '', sprice:r.sprice!=null && st ? String(r.sprice) : '', amt:String(amtOf(r,p)||'') }); });
    return {out, bad}; }
  function collect(){
    const a=topAdult(), s=topStu();
    return { org:$('aOrg').value.trim(), name:$('aName').value.trim(), phone:SY.telBlank($('aPhone').value) ? '' : $('aPhone').value.trim(), email:$('aEmail').value.trim(),
      date:dateV(), dateTbd:tbd('date'), people:tbd('people') ? '' : String(a+s||''), stu:String(s||''), peopleTbd:tbd('people'), pchg:$('aPchg').checked,
      tin:tbd('tin') ? '' : SY.timeRead($('aTin').querySelector('.sy-timesel')), tinTbd:tbd('tin'),
      vtype:vehV(), vn:String($('aVn').value||'').replace(/\D/g,''), pay:payV(), payEtc:payV()==='기타' ? $('aPayEtc').value.trim() : '',
      memo:$('aMemo').value.trim(), agree:$('aAgree').checked, hp:$('aHp').value, items:itemsOut().out }; }
  function check(it){
    const bad=[], add=(id, code)=>bad.push([$(id).closest('.ap-f') || $(id).closest('.ap-agree'), code]);
    if(!it.org) add('aOrg','need_name'); if(!it.name) add('aName','need_name');
    if(it.phone.replace(/\D/g,'').length<9) add('aPhone','bad_phone');
    if(!it.email) add('aEmail','need_email'); else if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(it.email)) add('aEmail','bad_email');
    if(!it.dateTbd && (!it.date || it.date<SY.ymd(new Date()))) add('aDate','bad_date');
    if(!it.tinTbd && !it.tin) add('aTin','need_tin');
    if(!it.peopleTbd && !(+it.people>0)) add('aAdult','need_people');
    if(!it.vtype || (it.vtype!=='미정' && !(+it.vn>0))) add('aVtype','need_vehicle');
    if(!it.pay) add('aPay','need_pay');
    itemsOut().bad.forEach(([k, code])=>{ const el=cats.querySelector(`.ap-it[data-key="${CSS.escape(k)}"]`); if(el) bad.push([el, code]); });
    if(!it.agree) add('aAgree','need_agree');
    return bad;
  }
  const send=$('apSend'), err=$('apErr');
  $('apForm').addEventListener('submit', async e=>{ e.preventDefault(); err.textContent='';
    document.querySelectorAll('.bad').forEach(f=>f.classList.remove('bad'));
    const it=collect(), bad=check(it);
    if(bad.length){ bad.forEach(([el])=>el && el.classList.add('bad'));
      err.textContent = bad.length>1 ? `빨간 표시 ${bad.length}곳을 확인해 주세요. ${MSG[bad[0][1]]}` : MSG[bad[0][1]];
      bad[0][0].scrollIntoView({block:'center', behavior:'smooth'}); return; }
    send.disabled=true; send.textContent='보내는 중…';
    try{
      const r=await SY.callRaw({ action:'grpApplyAdd', item: it });
      if(!r || !r.ok) throw Object.assign(new Error(r && r.error), { code: r && r.error });
      $('apWrap').hidden=true; $('apDone').hidden=false;
      $('apDoneText').textContent = `${it.org} ${it.name}님, ${it.date ? SY.dateDisp(it.date) : '방문일 미정'} ${it.people ? it.people+'명' : '인원 미정'} 단체예약 신청을 받았습니다. 확인 후 ${it.phone} 로 연락드리겠습니다.`;
      window.scrollTo(0,0);
    }catch(x){ err.textContent = MSG[x && x.code] || '보내지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.'; }
    finally{ send.disabled=false; send.textContent='신청 보내기'; }
  });
  $('apAgain').addEventListener('click', ()=>{ location.reload(); });
})();
