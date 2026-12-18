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
  const PC = matchMedia('(min-width:900px)');

  // ---------- 품목 관리 → 고를 품목: js/common/16-apply-items.js SY_APPLY 한 곳 (단체 화면 「신청서 관리」에서 보일 품목 · 고객 가격을 정함 · 2026-12-18) ----------
  let CAT = null, ITEMS = [];
  const build = d => SY_APPLY.build(d);
  // 묶음마다 보일 줄: {key, name, type, unit, time, price, sprice, src, menus?} — type: vw 관람 · pk 관람+식사 · mb 관람+몽몽마방 · pe 프로그램(개별) · pt 프로그램(시간) · gd 굿즈
  const lines = () => SY_APPLY.lines(CAT, ITEMS, { we:offDay(dateV()), menu:(picks.get('mb')||{}).menu });
  const allLines = () => { const L=lines(); return [...L.view, ...L.meal, ...L.prog, ...L.coupon, ...L.goods]; };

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
  const timeHTML = (r, p, pc) => !r.time ? '' : r.type==='mb'   // 몽몽마방 = 「식사 시작시간」 이름 + ? (2026-12-18 운영팀)
    ? `<span class="ap-unit ap-tm ap-tml"><span class="ap-tl">식사 시작시간<button type="button" class="sy-help ap-mbhelp" aria-label="식사 시간 안내">?</button></span>${SY.timeSel(p.time||'', {none:'미정', label:'식사 시작시간'})}</span>`
    : `<span class="ap-unit ap-tm ap-tml"><span class="ap-tl">시작시간</span>${SY.timeSel(p.time||'', {none:'미정', label:r.name+' 시작시간'})}</span>`;   // 시각은 모두 시작시간 (2026-12-18 운영팀)
  const MB_HELP = () => '식사는 기본 1시간 정도 걸립니다.';
  const MEAL_HELP = () => '관람 + 식사에는 관람료가 포함되어 있습니다. 관람과 함께 고를 수 없습니다.';

  // 휴대폰: 카드 한 줄 (체크 · 이름 · 가격 → 체크하면 아래에 메뉴 · 인원 · 시각 · 금액)
  function cardHTML(r){ const p=picks.get(r.key)||{}, on=!!p.on, a=on ? amtOf(r,p) : null;
    return `<div class="ap-it${on?' on':''}" data-key="${esc(r.key)}"><label class="ap-it-top"><input type="checkbox" class="ap-c"${on?' checked':''}> <span class="ap-it-n">${esc(r.name)}</span><span class="ap-it-p">${esc(priceTxt(r)).replace(/\n/g,'<br>')}</span></label>`
      + (on ? `<div class="ap-it-more">${menuHTML(r,p)}${qtyHTML(r,p)}${timeHTML(r,p)}${a ? `<b class="ap-amt">${tot(a)}</b>` : ''}</div>` : '') + '</div>'; }
  // PC: 표 한 줄 (체크 · 품목 · 가격 · 인원 · 시작시간 · 금액)
  function rowHTML(r){ const p=picks.get(r.key)||{}, on=!!p.on, a=on ? amtOf(r,p) : null;
    return `<tr class="ap-it${on?' on':''}" data-key="${esc(r.key)}"><td class="ap-tc"><input type="checkbox" class="ap-c" aria-label="${esc(r.name)}"${on?' checked':''}></td>`
      + `<td class="ap-tn"><span class="ap-it-n">${esc(r.name)}</span>${on ? menuHTML(r,p) : ''}</td><td class="ap-tp">${esc(priceTxt(r)).replace(/\n/g,'<br>')}</td>`
      + `<td class="ap-tq">${on ? qtyHTML(r,p,true) : ''}</td><td class="ap-tt">${on ? timeHTML(r,p,true) : ''}</td><td class="ap-ta">${a ? tot(a) : ''}</td></tr>`; }
  function paint(){
    if(!CAT) return;
    const L=lines(), pc=PC.matches, nOn=a=>a.filter(r=>(picks.get(r.key)||{}).on).length;
    const grp=(title, rows, extra)=>!rows.length ? '' : pc
      ? `<tbody class="ap-grp"><tr class="ap-gh"><th colspan="6"><span class="ap-gt">${title}${extra||''}</span></th></tr>${rows.map(rowHTML).join('')}</tbody>`
      : `<div class="ap-grp"><h3 class="ap-gt">${title}${extra||''}</h3>${rows.map(cardHTML).join('')}</div>`;
    //  관람 + 식사 「?」 · 음료쿠폰 옆 음료 종류 (2026-12-18 운영팀) · 굿즈는 접혀 있고 음료쿠폰은 늘 펼침
    const mealHelp = '<button type="button" class="sy-help ap-mealhelp" aria-label="관람 + 식사 안내">?</button>';
    const cpNote = '<small class="ap-gnote">음료 모과차 · 아메리카노 / HOT · ICE</small>';
    const gOn=nOn(L.goods), gHead=`<button type="button" class="ap-gtog" aria-expanded="${goodsOpen}"><span>굿즈</span>${gOn ? `<b class="ap-cnt">${gOn}</b>` : ''}<i class="ap-chev${goodsOpen?' up':''}" aria-hidden="true"></i></button>`;
    const goods = !L.goods.length ? '' : pc
      ? `<tbody class="ap-grp"><tr class="ap-gh"><th colspan="6">${gHead}</th></tr>${goodsOpen ? L.goods.map(rowHTML).join('') : ''}</tbody>`
      : `<div class="ap-grp">${gHead}${goodsOpen ? L.goods.map(cardHTML).join('') : ''}</div>`;
    const body = grp('관람', L.view) + grp('관람 + 식사', L.meal, mealHelp) + grp('프로그램', L.prog) + grp('음료쿠폰', L.coupon, cpNote) + goods;
    const html = pc ? `<table class="ap-tbl"><thead><tr><th></th><th>품목</th><th>가격</th><th>인원 · 수량</th><th>시작시간</th><th>금액</th></tr></thead>${body}</table>` : body;
    $('apCats').innerHTML = html; $('apCats').querySelectorAll('.ap-mbhelp').forEach(b=>SY.help(b, MB_HELP)); $('apCats').querySelectorAll('.ap-mealhelp').forEach(b=>SY.help(b, MEAL_HELP));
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
      picks.set(key, p); paint(); const n=cats.querySelector(`.ap-it[data-key="${CSS.escape(key)}"] :is(.ap-menu, input[type=number])`); if(n && p.on) n.focus();
      if(p.on) afterCheck(findLine(key)); return; }
    if(e.target.classList.contains('ap-menu')){ const p=picks.get(key)||{}; p.menu=e.target.value; picks.set(key, p); el.classList.remove('bad'); paint(); return; }
    readRow(el); });
  cats.addEventListener('input', e=>{ const el=e.target.closest('.ap-it'); if(el){ el.classList.remove('bad'); readRow(el); } });
  PC.addEventListener('change', paint);

  // ---------- 고를 때 팝업 (2026-12-18 운영팀) ----------
  //  ① 관람(vw)과 관람 + 식사(pk · mb)는 함께 고를 수 없음 — 관람 + 식사에 관람료가 들어 있음 → 둘 다 고르면 어느 쪽을 남길지 단추 둘
  //  ② 사담 · 몽몽마방 식사를 고르면 「예약 상황에 따라 예약되지 않을 수 있음」 안내
  function pop(title, msg, btns){ const M=$('apPop'); $('apPopT').textContent=title; $('apPopMsg').textContent=msg;
    $('apPopBtns').innerHTML = btns.map((b,i)=>`<button type="button" class="btn${b.primary ? ' primary' : ''}" data-i="${i}">${esc(b.label)}</button>`).join('');
    $('apPopBtns').onclick = e=>{ const b=e.target.closest('button'); if(!b) return; M.hidden=true; const f=btns[+b.dataset.i].fn; if(f) f(); };
    M.hidden=false; M.querySelector('.ap-pop').focus(); }
  const isMeal = r => !!r && (r.type==='pk' || r.type==='mb'), isView = r => !!r && r.type==='vw';
  const needNotice = r => !!r && (r.type==='mb' || (r.type==='pk' && /사담/.test(r.name)));
  const notice = r => { if(needNotice(r)) pop('예약 안내', '현재 예약 상황에 따라 희망하신 상품은 예약이 되지 않을 수 있습니다.', [{label:'확인', primary:1}]); };
  const offWhere = test => { allLines().forEach(x=>{ if(test(x)){ const q=picks.get(x.key); if(q && q.on){ q.on=false; picks.set(x.key, q); } } }); paint(); };
  function afterCheck(r){ if(!r) return;
    const other = isView(r) ? isMeal : isMeal(r) ? isView : null;
    if(other && allLines().some(x=>other(x) && (picks.get(x.key)||{}).on)){
      pop('관람과 관람 + 식사는 함께 고를 수 없습니다', '관람 + 식사에는 관람료가 포함되어 있습니다. 어느 쪽을 남길까요?', [
        {label:'관람만 남기기', fn:()=>{ offWhere(isMeal); }},
        {label:'관람 + 식사만 남기기', primary:1, fn:()=>{ offWhere(isView); if(isMeal(r)) notice(r); }} ]);
      return; }
    notice(r); }

  // ---------- 예약 정보 칸 ----------
  //  입장 시각은 09:00 ~ 15:00 (입장 마감 오후 3시 · 2026-12-18 운영팀) — 15시는 00분만
  $('aTin').innerHTML = SY.timeSel('', {label:'입장 시각'});
  $('aTin').querySelectorAll('[data-cph] option').forEach(o=>{ if(o.value!=='' && (+o.value<9 || +o.value>15)) o.remove(); });
  const tinLimit = () => { const h=$('aTin').querySelector('[data-cph]'), m=$('aTin').querySelector('[data-cpm]'); if(!h || !m) return; const last=h.value==='15';
    [...m.options].forEach(o=>{ o.disabled = last && o.value!=='0'; o.hidden = last && o.value!=='0'; }); if(last) m.value='0'; };
  $('aTin').addEventListener('change', ()=>setTimeout(tinLimit));
  SY.help($('hTin'), ()=>'입장 마감은 오후 3시입니다. 오후 3시 전까지 입장해 주세요.');
  SY.help($('hEmail'), ()=>'사유원 안내서와 견적서 등 방문에 필요한 서류를 보내 드리기 위해 미리 여쭙습니다.');
  //  차량 · 결제 방법: 드롭다운(sy-sel · 2026-12-18 운영팀 「세그먼트가 아니라 드롭다운」) · 「미정」은 칸 이름 줄의 미정 체크 (목록은 SY_GOPT — 미정은 드롭다운에서 뺌)
  const selPaint = (sel, list) => { sel.innerHTML = '<option value="">선택</option>' + list.filter(t=>t!=='미정').map(t=>`<option>${esc(t)}</option>`).join(''); };
  selPaint($('aVtype'), SY_GOPT.VTYPES); selPaint($('aPay'), SY_GOPT.PAYS);
  const vehV = () => tbd('veh') ? '미정' : $('aVtype').value, payV = () => tbd('pay') ? '미정' : $('aPay').value;
  SY.enhanceDates(document);
  $('aDate').addEventListener('change', paint);
  const totPaint = () => { const a=topAdult(), s=topStu(); $('aTot').textContent = s ? `총 ${a+s}명` : ''; };
  ['aAdult','aStu'].forEach(id=>$(id).addEventListener('input', ()=>{ totPaint(); if(id==='aStu') paint(); }));
  // 미정 체크: 그 칸은 흐리게 · 비워도 됨 (단체 화면 「미정」)
  document.querySelectorAll('[data-tbdf]').forEach(f=>{ const k=f.dataset.tbdf, ck=$('tbd_'+k);
    ck.addEventListener('change', ()=>{ f.classList.toggle('tbd', ck.checked); f.classList.remove('bad'); f.querySelectorAll('.ap-in :is(input, select, button)').forEach(x=>{ x.disabled=ck.checked; }); if(k==='veh') vehPaint(); if(k==='pay') payPaint();
      if(k==='people'){ totPaint(); } paint(); }); });
  //  혼합 = 버스 · 승용 대수 따로 (2026-12-18 운영팀 · 단체 화면 「혼합 (버스 1대 + 승용 2대)」)
  function vehPaint(){ const v=vehV(), mix=v==='혼합'; $('vOne').hidden=mix; $('vMix').hidden=!mix; $('aVn').disabled = !v || v==='미정'; if($('aVn').disabled) $('aVn').value=''; if(!mix){ $('aVbus').value=''; $('aVcar').value=''; } }
  //  결제 방법마다 단체 화면에 있는 칸 (필수 아님 · 2026-12-18 운영팀): 결제링크 = 현장 재결제 · 세금계산서 = 발행일 · 미정 = 답변일 · 기타 = 결제 방법 글 · 수기카드 = 카드 정보는 받지 않음
  function payPaint(focus){ const v=payV(), etc=v==='기타'; $('aPayEtc').hidden=!etc; if(etc && focus) $('aPayEtc').focus();
    $('pxLink').hidden = v!=='결제링크'; $('pxTax').hidden = v!=='세금계산서'; $('pxTbd').hidden = v!=='미정'; }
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
      vtype:vehV(), vn:vehV()==='혼합' ? String(num($('aVbus').value)+num($('aVcar').value)||'') : String($('aVn').value||'').replace(/\D/g,''), vbus:vehV()==='혼합' ? String(num($('aVbus').value)||'') : '', vcar:vehV()==='혼합' ? String(num($('aVcar').value)||'') : '',
      pay:payV(), payEtc:payV()==='기타' ? $('aPayEtc').value.trim() : '', onsite:payV()==='결제링크' && $('aOnsite').checked, taxDate:payV()==='세금계산서' ? $('aTaxDate').value : '', tbdDate:payV()==='미정' ? $('aTbdDate').value : '',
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
