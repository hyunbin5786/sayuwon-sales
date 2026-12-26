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
  // ---------- 받을 항목 (단체 「예약 신청서 관리」 › 받을 항목 · 2026-12-23 · js/common/20-form-fields.js SY_FORMF): 칸마다 보이기 · 필수 · 미정 버튼 · 칸 이름 · 안내 글 「?」 ----------
  //  품목 자료(catalog apply.fld)를 받은 뒤 칸을 바꿈 · 설정이 없으면 지금 화면 그대로 · 서버(gaParse)도 같은 설정으로 받음
  let FLD = SY_FORMF.eff('apply', null);
  const need = k => FLD[k].show && FLD[k].req, shown = k => FLD[k].show;
  const FEL = { org:()=>$('aOrg').closest('.ap-f'), name:()=>$('aName').closest('.ap-f'), phone:()=>$('aPhone').closest('.ap-f'), email:()=>$('aEmail').closest('.ap-f'),
    date:()=>document.querySelector('[data-tbdf="date"]'), tin:()=>document.querySelector('[data-tbdf="tin"]'), people:()=>$('fPeople'), veh:()=>document.querySelector('[data-tbdf="veh"]'),
    pay:()=>document.querySelector('[data-tbdf="pay"]'), items:()=>$('apCats').closest('.ap-card'), memo:()=>$('aMemo').closest('.ap-f') };
  const HELP_ID = { email:'hEmail', date:'hDate', tin:'hTin' };
  const helpHTML = k => esc(FLD[k].help).replace(/\n/g, '<br>');
  //  칸 이름 · * 표시 (원하는 품목은 처음처럼 * 없음)
  function fldLab(k){ const F=FLD[k], f=FEL[k](); if(!f) return;
    const lab = k==='items' ? f.querySelector(':scope > h2') : f.querySelector('.ap-lab > label:not(.ap-tbd)'); if(!lab) return;
    [...lab.childNodes].filter(n=>n.nodeType===3).forEach(n=>n.remove()); lab.insertBefore(document.createTextNode(F.label+(F.req && k!=='items' ? ' ' : '')), lab.firstChild);
    const star=lab.querySelector('.ap-req'); if(F.req && k!=='items' && !star) lab.insertAdjacentHTML('beforeend', '<b class="ap-req">*</b>'); else if((!F.req || k==='items') && star) star.remove();
    //  안내 글 「?」 — 원래 있던 것(이메일 · 방문일 · 입장 시각)은 그 단추 · 없던 칸은 새로 (글이 비면 숨김)
    let hb = HELP_ID[k] ? $(HELP_ID[k]) : f.querySelector(`.sy-help[data-fh="${k}"]`);
    if(!hb && F.help){ lab.insertAdjacentHTML(k==='items' ? 'beforeend' : 'afterend', `<button type="button" class="sy-help" data-fh="${k}" aria-label="${esc(F.label)} 안내">?</button>`); hb=f.querySelector(`.sy-help[data-fh="${k}"]`); SY.help(hb, ()=>helpHTML(k)); }
    if(hb) hb.hidden = !F.help; }
  function fldPaint(){
    Object.keys(FLD).forEach(k=>{ const F=FLD[k], f=FEL[k](); if(!f) return;
      f.classList.toggle('ap-fhide', !F.show); fldLab(k);
      const c=$('tbd_'+k); if(c){ c.closest('.ap-tbd').hidden = !F.tbd; if(!F.tbd && c.checked){ c.checked=false; c.dispatchEvent(new Event('change', {bubbles:true})); } } });
    if(typeof liveMark==='function' && tried) liveMark(); }
  //  막는 글 — 칸 이름을 바꿨거나 미정 버튼을 바꾸면 그 이름으로 (처음 그대로면 예전 글)
  const nmsg = (k, code, text) => { const F=FLD[k]; if(F.label===F.d.l && F.tbd===!!F.d.t) return text || MSG[code];
    return `「${F.label}」 칸을 ${['date','tin','veh','pay','items'].includes(k) ? '골라' : '채워'} 주세요.${F.tbd ? ' (모르면 미정)' : ''}`; };
  const dateV = () => tbd('date') ? '' : $('aDate').value;
  const PC = matchMedia('(min-width:900px)');   // 두 칸(왼쪽 입력 · 오른쪽 선택 요약)
  const TBL = matchMedia('(min-width:1200px)');   // 품목 표는 표 여섯 칸이 다 들어가는 폭부터 — 그보다 좁은 PC 는 카드(표가 오른쪽 요약 밑으로 넘치던 것 · 2026-12-21)

  // ---------- 품목 관리 → 고를 품목: js/common/16-apply-items.js SY_APPLY 한 곳 (단체 화면 「신청서 관리」에서 보일 품목 · 고객 가격을 정함 · 2026-12-18) ----------
  let CAT = null, ITEMS = [];
  const build = d => SY_APPLY.build(d);
  // 묶음마다 보일 줄: {key, name, type, unit, time, price, sprice, src, menus?} — type: vw 관람 · pk 관람+식사 · mb 관람+몽몽마방 · pe 프로그램(개별) · pt 프로그램(시간) · gd 굿즈
  //  관람은 한 줄 「관람」 (2026-12-18 운영팀 「관람은 하나로 통일 · 2개 나눌 필요 없어」) — 그날 첫 관람권(9~18시)을 쓰고 직원에게는 원래 이름(oname)으로 보냄 · 신청서 관리에서 고객 이름을 정했으면 그 이름(cname)
  const lines = () => { const L=SY_APPLY.lines(CAT, ITEMS, { we:offDay(dateV()), menu:(picks.get('mb')||{}).menu });
    return L; };   // 관람 두 줄은 고객 이름 「관람」 · 가격이 같으면 SY_APPLY.lines 가 하나로 합침 (2026-12-18)
  const allLines = () => { const L=lines(); return [...L.view, ...L.meal, ...L.vprog, ...L.prog, ...L.coupon, ...L.goods, ...(L.etc||[])]; };   // etc = 기타 (신청서 관리에서 체크한 것만 · 2026-12-24)

  // ---------- 고른 품목: key → {on, adult, stu, qty, time, menu} ----------
  const picks = new Map(); let goodsOpen = false, tried = false;   // tried = 한 번 보내기를 눌러 막힌 뒤 → 고칠 때마다 빨간 표시를 다시 맞춤 (liveMark · 2026-12-22)
  const topStu = () => tbd('people') ? 0 : num($('aStu').value), topAdult = () => tbd('people') ? 0 : num($('aAdult').value);
  const split = r => r.sprice!=null && topStu()>0;   // 위에 학생을 적었고 학생 가격이 다른 품목만 성인 · 학생 따로
  const qtyOf = (r, p) => split(r) ? num(p.adult)+num(p.stu) : num(p.qty);
  const amtOf = (r, p) => r.price==null ? null : split(r) ? num(p.adult)*r.price + num(p.stu)*r.sprice : num(p.qty)*r.price;
  // ---------- 할인 (2026-12-18 운영팀 — 단체 화면 js/group/12-quote-stage-list.js quoteBlocks · 10-price.js groupRate 와 같은 규칙에 할인마다 받는 몫을 더함) ----------
  //  사전예약 5% · 그 줄 인원 20명부터 단체예약 10% = 품목 관리 「할인 대상」 품목(관람 · 관람 + 사담 …)에만
  //  인원 옆 할인 단추 = 간송 · 국가유공자 · 군위 주민 · 대구대교구(단체 화면 「특별 할인 설정」 · 서버 grpApplyDisc) + 제휴 기업(기업 프로모션 할인에서 진행 중인 업체 · 코드는 서버가 확인)
  //  할인마다 받는 몫(SCOPE): v = 관람료만 · vs = 관람료와 사담 식사 — 사람마다 단체 할인과 견줘 큰 쪽 하나만 · 할인 대상 줄에 위에서부터 (성인 먼저)
  //  단체 예약으로 넘길 때: 할인 인원은 모두 그 줄의 「항목 특별 할인」 인원(sp · 학생은 「s.열쇠:인원」 · 제휴 기업은 「pm.업체id.관람%.식사%」) → 단체 화면 특별 할인 창에 그대로 (2026-12-21 운영팀 · 예전엔 관람료만 · 학생 · 제휴 몫을 기타 할인 금액 pxf · pxt 로)
  const SCOPE = { dKansong:'v', dGunwi:'v', dClergy:'v', dMerit:'vs' };
  const SP_NOTE = { dKansong:'간송미술관을 먼저 관람하신 뒤 사유원에 오시는 분은 관람료를 할인해 드립니다.', dMerit:'국가유공자께는 관람료와 사담 식사를 할인해 드립니다.',
    dGunwi:'군위군에 사시는 분께는 관람료를 할인해 드립니다.', dClergy:'천주교 대구대교구 신부 · 수녀 · 신학생께는 관람료를 받지 않습니다.' };
  let SPL = [], PARTNERS = [], SPN = {}, SPS = {}, PROMO = null, D = new Map();   // SPN = 할인 인원(모두) · SPS = 그 가운데 학생
  const spCnt = () => Object.fromEntries(Object.entries(SPN).filter(([k,n])=>n>0 && SPL.some(s=>s.k===k)));
  const pct = r => r>=1 ? '무료' : Math.round(r*100)+'%';
  const partnerOf = () => PROMO ? PARTNERS.find(p=>p.id===PROMO.id) || null : null;
  //  할인 인원은 성인 · 학생 따로 (2026-12-18 운영팀 「학생을 입력한 경우는 성인 학생 나누어서」) — SPS[열쇠] · PROMO.s = 그 가운데 학생 · 위에 학생이 없으면 모두 성인
  //   성인 · 학생 값이 다른 줄(split)은 성인 할인은 성인 자리 · 학생 할인은 학생 자리에서만 · 값이 같은 줄은 한데 모아 앞에서부터
  //   학생 자리의 할인은 학생 인원으로 넘김 — 단체 화면이 「성인 · 학생」 자리에 나눠 셈 (10-price.js blockAmount · 2026-12-21)
  function calcDisc(){ D = new Map(); const tS = topStu()>0, cnt = spCnt(), leftA = {}, leftS = {}, pt = partnerOf();
    Object.entries(cnt).forEach(([k,n])=>{ const s=tS ? Math.min(SPS[k]||0, n) : 0; leftA[k]=n-s; leftS[k]=s; });
    let pA = pt ? PROMO.n - (tS ? Math.min(PROMO.s||0, PROMO.n) : 0) : 0, pS = pt ? PROMO.n - pA : 0;
    allLines().forEach(r=>{ const p=picks.get(r.key)||{}; if(!p.on || !r.disc || r.price==null) return;
      const sp=split(r), na = sp ? num(p.adult) : num(p.qty), q = na + (sp ? num(p.stu) : 0); if(!q) return;
      const g = q>=20 ? 10 : 5, gName = q>=20 ? '단체예약' : '사전예약';
      const ba = r.dpart!=null ? Math.min(r.dpart, r.price) : r.price, bs = sp ? (r.sdpart!=null ? Math.min(r.sdpart, r.sprice) : r.sprice) : 0;
      const base = i => i<na ? ba : bs, vp = i => Math.min(base(i), r.vpart!=null ? (i<na ? r.vpart : (r.svpart!=null ? r.svpart : r.vpart)) : base(i));
      const whole = k => (SCOPE[k]||'vs')==='vs' && (r.type!=='pk' || r.sadam);
      let nA=0, nS=0, d=0, gN=0, xf=0, xt=0; const notes=[], al={}, als={}, why=new Set(), parts={}, pa=(n, v)=>{ parts[n]=(parts[n]||0)+v; }, used=new Set();   // parts = 할인 종류마다 금액 (오른쪽 「선택한 품목」 할인 줄)
      //  자리 잡기: 성인 할인 a명 · 학생 할인 s명 → 자리 번호들 (값이 같은 줄은 학생도 앞에서부터)
      const take = (LA, LS, k) => { const out=[]; if(sp){ const a=Math.min(LA[k]||0, na-nA), s=Math.min(LS[k]||0, (q-na)-nS); LA[k]-=a; LS[k]-=s; for(let i=0;i<a;i++) out.push(nA++); for(let i=0;i<s;i++) out.push(na+nS++); }
        else { const a=Math.min(LA[k]||0, q-nA); LA[k]-=a; const s=Math.min(LS[k]||0, q-nA-a); LS[k]-=s; for(let i=0;i<a+s;i++) out.push(nA++); } out.forEach(i=>used.add(i)); return out; };
      SPL.forEach(s=>{ const P=take(leftA, leftS, s.k); if(!P.length) return; let won=0;
        P.forEach(pos=>{ const gA=base(pos)*g/100, stu = sp && pos>=na;
          al[s.k]=(al[s.k]||0)+1; if(stu) als[s.k]=(als[s.k]||0)+1;   // 할인 인원은 모두 「항목 특별 할인」 인원으로 (학생 · 관람료만 받는 할인도 · 2026-12-21 운영팀 — 예전엔 기타 할인 금액)
          if(whole(s.k)){ const a=Math.max(base(pos)*s.rate, gA); d+=a; if(a>gA){ won++; pa(s.short, a); } else { gN++; pa(gName, gA); } }
          else { const a=vp(pos)*s.rate; if(a>gA){ d+=a; won++; pa(s.short, a); } else { d+=gA; gN++; pa(gName, gA); } } });
        if(won) notes.push(`${s.short} ${won}명 ${whole(s.k) ? pct(s.rate) : '관람료 '+pct(s.rate)}`); });
      if(pt && pA+pS>0){ const PL={promo:pA}, PS={promo:pS}, P=take(PL, PS, 'promo'); pA=PL.promo; pS=PS.promo; let won=0;
        const pk=`pm.${pt.id}.${Math.round(pt.view*100)}.${Math.round(pt.food*100)}`;   // 제휴 기업도 「항목 특별 할인」 인원 (단체 화면 10-price.js PM_RE · 2026-12-21)
        P.forEach(pos=>{ const gA=base(pos)*g/100, av=vp(pos)*pt.view, af=(r.type==='pk' && r.sadam ? base(pos)-vp(pos) : 0)*pt.food, a=av+af;
          al[pk]=(al[pk]||0)+1; if(sp && pos>=na) als[pk]=(als[pk]||0)+1;
          if(a>gA){ d+=a; won++; pa('제휴 기업', a); } else { d+=gA; gN++; pa(gName, gA); } });
        if(won){ notes.push(`제휴 ${won}명`); why.add('제휴 '+pt.name); } }
      { let ga=0, c=0; for(let i=0;i<q;i++) if(!used.has(i)){ ga+=base(i)*g/100; c++; } if(c){ gN+=c; d+=ga; pa(gName, ga); } }
      const full = (gN ? [notes.length ? `${gName} ${gN}명 ${g}%` : `${gName} ${g}%`] : []).concat(notes).join(' · ');   // full = 직원이 보는 신청서 · 화면 금액 아래는 특별 할인만 (사전 · 단체예약은 2열에)
      D.set(r.key, { d:Math.round(d), parts, g, gName, note:notes.join(' · '), full, sp:[...Object.entries(al).map(([k,c])=>k+':'+c), ...Object.entries(als).map(([k,c])=>'s.'+k+':'+c)].join(','), pxf:Math.round(xf), pxt:Math.round(xt), pxr:[...why].join(' · ') }); }); }
  const netOf = (r, p) => { const a=amtOf(r,p); if(a==null) return null; const x=D.get(r.key); return x ? a-x.d : a; };
  //  금액 칸: 할인이 있으면 할인 전 금액 → 할인마다 한 줄(「단체예약 10% -150,000원」 · 특별 할인은 이름) → 할인 뒤 「총 …원」 (2026-12-21 운영팀 「단체예약 10% 할인은 금액에 · 금액 아래 줄에 - 얼마 · 가격에 들어간 할인 멘트는 삭제」)
  //   할인 종류 · 순서는 오른쪽 「선택한 품목」 할인 줄과 같음(사전예약 · 단체예약 → 그 밖) · 셈은 그대로(calcDisc)
  const dOrd = n => n==='사전예약' ? 0 : n==='단체예약' ? 1 : 2;
  const amtHTML = (r, p) => { const a=amtOf(r,p); if(!a) return ''; const x=D.get(r.key); if(!x || !x.d) return tot(a);
    const dl = Object.keys(x.parts||{}).sort((m,n)=>dOrd(m)-dOrd(n)).map(n=>[n, Math.round(x.parts[n])]).filter(([,v])=>v>0)
      .map(([n,v])=>`<small class="ap-dc">${esc(n===x.gName ? `${n} ${x.g}%` : n)} -${won(v)}</small>`).join('');
    return `<small class="ap-dc ap-pre">${won(a)}</small>${dl}<span class="ap-net">${tot(a-x.d)}</span>`; };
  //  2열(가격)에는 가격만 — 사전예약 · 단체예약 할인은 금액 칸(amtHTML)에 (2026-12-21 운영팀 · 예전 2열 할인 이름 gdTxt 는 없앰)
  const per = r => r.type==='pt' || r.type==='gd' ? `1${r.unit}` : '1인';   // 가격 앞 「1인 · 1시간 · 1회 · 1개」 · 음료쿠폰은 「1장」 (2026-12-21 · 단위는 SY_APPLY 줄의 unit)
  const priceTxt = r => r.type==='mb' && r.price==null ? (r.menus.length ? `1인 ${won(Math.min(...r.menus.map(m=>m.price)))}~` : '') : r.price==null ? '' : r.sprice!=null && topStu()>0 ? `성인 1인 ${won(r.price)}\n학생 1인 ${won(r.sprice)}` : `${per(r)} ${won(r.price)}`;
  const box = (cls, v, lab, unit, hideLab) => `<span class="ap-unit"><i${hideLab?' class="ap-sr"':''}>${lab}</i><input type="number" class="${cls}" min="0" max="9999" step="1" inputmode="numeric" value="${esc(v||'')}" aria-label="${lab}"><span>${unit}</span></span>`;
  const dv = (p, k) => p.rv && p.rv[k]!=null && p.rv[k]!=='?' ? p.rv[k] : p[k];   // 칸에 보일 값 = 고객이 넣은 글자 그대로 (readRow · 2026-12-22)
  const nbOf = (p, k) => !!p.rv && p.rv[k]!=null && String(p.rv[k]).trim()!=='' && !/^\d+$/.test(String(p.rv[k]).trim());   // 숫자가 아닌 것을 넣었나
  const qtyHTML = (r, p, pc) => split(r) ? box('ap-a', dv(p,'adult'), '성인', '명') + box('ap-s', dv(p,'stu'), '학생', '명')
    : box('ap-n', dv(p,'qty'),r.type==='pt' ? (r.unit==='회' ? '횟수' : '이용 시간') : r.type==='gd' ? '수량' : '인원', r.unit, pc);
  const menuHTML = (r, p) => r.type!=='mb' ? '' : `<select class="sy-sel ap-menu" aria-label="몽몽마방 메뉴"><option value="">메뉴 고르기</option>${r.menus.map(m=>`<option value="${esc(m.name)}"${m.name===p.menu?' selected':''}>${esc(m.label||m.name)}</option>`).join('')}</select>`;
  const timeHTML = (r, p, pc) => !r.time ? '' : r.type==='mb'   // 몽몽마방 = 「식사 시작시간」 이름 + ? (2026-12-18 운영팀)
    ? `<span class="ap-unit ap-tm ap-tml"><span class="ap-tl">식사 시작시간<button type="button" class="sy-help ap-mbhelp" aria-label="식사 시간 안내">?</button></span>${SY.timeSel(p.time||'', {none:'미정', label:'식사 시작시간', min:r.tmin, max:r.tmax})}</span>`
    : `<span class="ap-unit ap-tm ap-tml"><span class="ap-tl">시작시간</span>${SY.timeSel(p.time||'', {none:'미정', label:r.name+' 시작시간', min:r.tmin, max:r.tmax})}</span>`;   // 시각은 모두 시작시간 (2026-12-18 운영팀) · 고를 수 있는 시각 = 신청서 관리 (r.tmin · r.tmax · SY_APPLY.tmOf · 2026-12-21)
  const MB_HELP = () => '식사는 기본 1시간 정도 걸립니다.';
  const MEAL_HELP = () => '관람 + 식사에는 관람료가 포함되어 있습니다. 관람과 함께 고를 수 없습니다.';

  //  체크해도 · 안 해도 모양이 같게 (2026-12-21 운영팀 「무엇이 선택되던 안 선택되던 기존에 있던 거는 다 똑같이」): 모든 줄이 메뉴 · 인원 · 시작시간 · 금액 칸을 늘 가짐
  //   안 고른 줄은 그 칸을 비우고 잠금(흐리게 · CSS .ap-it:not(.on)) · 할인이 붙을 수 있는 줄(dz)은 금액 칸 세 줄(할인 전 · 할인 · 총) 높이를 미리 잡아 둠
  const dz = r => !!(r.disc || (r.menus||[]).some(m=>m.disc));
  const offQ = p => p.on ? p : {};   // 안 고른 줄은 칸을 비워 보임 (고른 적 있는 값은 picks 에 그대로 · 다시 체크하면 돌아옴)
  // 휴대폰: 카드 한 장 (체크 · 이름 · 가격 / 왼쪽 메뉴 · 인원 · 시작시간 · 오른쪽 금액)
  function cardHTML(r){ const p=picks.get(r.key)||{}, on=!!p.on, a=on ? amtOf(r,p) : null, q=offQ(p);   // 금액은 할인 뒤 (amtHTML)
    return `<div class="ap-it${on?' on':''}${dz(r)?' ap-dz':''}" data-key="${esc(r.key)}"><label class="ap-it-top"><input type="checkbox" class="ap-c"${on?' checked':''}> <span class="ap-it-n">${esc(r.name)}</span><span class="ap-it-p">${esc(priceTxt(r)).replace(/\n/g,'<br>')}</span></label>`
      + `<div class="ap-it-more"><div class="ap-it-ctl">${menuHTML(r,p)}${qtyHTML(r,q)}${timeHTML(r,q)}</div><b class="ap-amt">${a ? amtHTML(r,p) : ''}</b></div></div>`; }
  // PC: 표 한 줄 (체크 · 품목 · 가격 · 인원 · 시작시간 · 금액)
  function rowHTML(r){ const p=picks.get(r.key)||{}, on=!!p.on, a=on ? amtOf(r,p) : null, q=offQ(p);
    return `<tr class="ap-it${on?' on':''}${dz(r)?' ap-dz':''}" data-key="${esc(r.key)}"><td class="ap-tc"><input type="checkbox" class="ap-c" aria-label="${esc(r.name)}"${on?' checked':''}></td>`
      + `<td class="ap-tn"><span class="ap-it-n">${esc(r.name)}</span>${menuHTML(r,p)}</td><td class="ap-tp">${esc(priceTxt(r)).replace(/\n/g,'<br>')}</td>`
      + `<td class="ap-tq">${qtyHTML(r,q,true)}</td><td class="ap-tt">${timeHTML(r,q,true)}</td><td class="ap-ta">${a ? amtHTML(r,p) : ''}</td></tr>`; }
  const lockOff = () => cats.querySelectorAll('.ap-it:not(.on) :is(.ap-it-more, .ap-tn, .ap-tq, .ap-tt) :is(input, select, button.sy-help)').forEach(x=>{ if(!x.classList.contains('sy-help')) x.disabled=true; });
  function paint(){
    if(!CAT) return;
    calcDisc();
    const L=lines(), pc=TBL.matches, nOn=a=>a.filter(r=>(picks.get(r.key)||{}).on).length;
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
    const body = grp('관람', L.view) + grp('관람 + 식사', L.meal, mealHelp) + grp('관람 + 프로그램', L.vprog) + grp('프로그램', L.prog) + grp('음료쿠폰', L.coupon, cpNote) + goods + grp('기타', L.etc||[]);
    const html = pc ? `<table class="ap-tbl"><thead><tr><th></th><th>품목</th><th>가격</th><th>인원 · 수량</th><th>시작시간</th><th>금액</th></tr></thead>${body}</table>` : body;
    $('apCats').innerHTML = html; lockOff(); $('apCats').querySelectorAll('.ap-mbhelp').forEach(b=>SY.help(b, MB_HELP)); $('apCats').querySelectorAll('.ap-mealhelp').forEach(b=>SY.help(b, MEAL_HELP));
    paintSum(); if(tried) liveMark();
  }
  function paintSum(){
    if(!CAT) return;
    let sum=0, dsum=0; const li=[];
    allLines().forEach(r=>{ const p=picks.get(r.key)||{}; if(!p.on) return; const a=netOf(r,p), q=qtyOf(r,p), x=D.get(r.key); if(a) sum+=a; if(x) dsum+=x.d;
      li.push(`<li><span>${esc(r.name)}${r.type==='mb' && p.menu ? ` <small>${esc(((r.menus||[]).find(m=>m.name===p.menu)||{}).label||p.menu)}</small>` : ''}</span><em>${q ? `${q}${r.unit}` : ''}</em><b>${a ? tot(a) : ''}</b></li>`); });
    //  할인은 종류마다 한 줄: 사전예약 할인 · 단체예약 할인 · 그 밖(간송 · 군위 주민 … · 제휴 기업) (2026-12-18 운영팀)
    const P={}; allLines().forEach(r=>{ const p=picks.get(r.key)||{}, x=D.get(r.key); if(p.on && x && x.parts) Object.entries(x.parts).forEach(([n,v])=>{ P[n]=(P[n]||0)+v; }); });
    const pOrd=n=>n==='사전예약' ? 0 : n==='단체예약' ? 1 : 2;
    Object.keys(P).sort((a,b)=>pOrd(a)-pOrd(b)).forEach(n=>{ const v=Math.round(P[n]); if(v) li.push(`<li class="ap-dline"><span>${esc(n)} 할인</span><em></em><b>-${won(v)}</b></li>`); });
    $('apSum').innerHTML = li.join('') || '<li class="ap-none">아직 고른 품목이 없습니다</li>';
    $('apSide').classList.toggle('has-d', li.some(x=>x.startsWith('<li class="ap-dline"')));   // 휴대폰 아래 고정 줄: 할인 줄만 예상 금액 위에 (2026-12-22 운영팀 「모바일은 사전 예약 할인이 안 떠」)
    $('apTotal').textContent = tot(sum);
    $('apTotLab').textContent = fareTxt();
    $('apTFare').textContent = `(${fareTxt().replace(' (방문일 미정)', ' · 방문일 미정')})`;   // 휴대폰 아래 줄: 「예상 금액(평일 요금 적용)」 한 줄 (2026-12-22 운영팀)
    $('apFare').textContent = fareTxt();
    fitTot();
  }
  //  「평일 요금 적용 (방문일 미정)」 · 「총 3,780,000원」 은 늘 한 줄 — 넘치면 글씨를 한 단계씩 줄임 (2026-12-21 운영팀 · 크기 단계는 css/apply.css .ap-trow[data-fit])
  function fitTot(){ const R=$('apTRow'); if(!R) return; let lv=PC.matches ? 0 : 1; R.dataset.fit=lv;
    while(lv<5 && R.scrollWidth > R.clientWidth+1){ R.dataset.fit=++lv; } }
  addEventListener('resize', fitTot);
  //  휴대폰 아래 고정 줄의 실제 높이만큼 신청서 아래를 비워 둠(--ap-bar) — 할인 줄 · 오류 글로 줄이 높아져도 「개인정보 동의」 칸이 가려지지 않게 (2026-12-22)
  if(window.ResizeObserver) new ResizeObserver(()=>{ const h=PC.matches ? 0 : Math.ceil($('apSide').getBoundingClientRect().height); document.documentElement.style.setProperty('--ap-bar', h+'px'); }).observe($('apSide')); if(document.fonts && document.fonts.ready) document.fonts.ready.then(fitTot);
  const findLine = key => allLines().find(r=>r.key===key);
  //  숫자 칸에 숫자가 아닌 것(마이너스 · 소수 · 1e3 · 「-」 만)이 들어 있나 — 꺼진 칸은 보지 않음
  const rawBad = x => !!x && !x.disabled && ((x.validity && x.validity.badInput) || (String(x.value).trim()!=='' && !/^\d+$/.test(String(x.value).trim())));
  //  숫자 칸은 숫자만 남겨 셈하되(예전 그대로) 고객이 넣은 글자 그대로는 p.rv 에 — 다시 그려도 넣은 그대로 보이고 마이너스 · 소수 · 너무 긴 수는 보내기 전에 막음 (2026-12-22 · 예전엔 「1.5」 가 「15」 로 · 「12345」 가 「1234」 로 조용히 바뀜)
  function readRow(el){ const key=el.dataset.key, p=picks.get(key)||{}, t=el.querySelector('.sy-timesel'); p.rv={...(p.rv||{})};
    ['ap-a:adult','ap-s:stu','ap-n:qty'].forEach(s=>{ const [c,k]=s.split(':'), x=el.querySelector('.'+c); if(!x) return; p[k]=String(x.value).replace(/\D/g,'').slice(0,6); p.rv[k]=x.validity && x.validity.badInput ? '?' : String(x.value); });
    if(t) p.time=SY.timeRead(t); picks.set(key, p);
    amtCells(); paintSum(); }
  //  금액 칸만 고쳐 씀 (입력 중 칸을 다시 그리지 않음 · 한 줄 인원이 바뀌면 다른 줄의 특별 할인 몫도 바뀔 수 있어 모두)
  function amtCells(){ calcDisc();
    cats.querySelectorAll('.ap-it.on').forEach(el=>{ const r=findLine(el.dataset.key); if(!r) return; const p=picks.get(r.key)||{}, h=amtHTML(r,p), cell=el.querySelector('.ap-ta') || el.querySelector('.ap-amt');
      if(cell) cell.innerHTML = h; }); }
  const cats=$('apCats');
  cats.addEventListener('click', e=>{ if(e.target.closest('.ap-gtog')){ goodsOpen=!goodsOpen; paint(); } });
  cats.addEventListener('change', e=>{ const el=e.target.closest('.ap-it'); if(!el) return; const key=el.dataset.key;
    if(e.target.classList.contains('ap-c')){ const p=picks.get(key)||{}; p.on=e.target.checked; el.classList.remove('bad');
      if(p.on){ const r=findLine(key);   // 처음 체크하면 맨 위 인원을 넣어 둠 (고칠 수 있음)
        if(r && /^(vw|pk|mb)$/.test(r.type) && !p.adult && !p.stu && !p.qty){ p.adult=topAdult()||''; p.stu=topStu()||''; p.qty=(topAdult()+topStu())||''; p.rv={}; }
        if(r && r.type==='gd' && !p.qty){ p.qty='1'; p.rv={}; } }
      picks.set(key, p); paint(); const n=cats.querySelector(`.ap-it[data-key="${CSS.escape(key)}"] :is(.ap-menu, input[type=number])`); if(n && p.on) n.focus();
      if(p.on) afterCheck(findLine(key)); return; }
    if(e.target.classList.contains('ap-menu')){ const p=picks.get(key)||{}; p.menu=e.target.value; picks.set(key, p); el.classList.remove('bad'); paint(); return; }
    readRow(el); });
  cats.addEventListener('input', e=>{ if(e.target.classList.contains('ap-c')) return;   // 체크 칸을 누를 때 나는 input 은 건너뜀 — 다시 체크할 때 잠겨 비어 있던 칸을 읽어 넣었던 인원이 지워지던 것 (2026-12-22)
    const el=e.target.closest('.ap-it'); if(el){ el.classList.remove('bad'); readRow(el); } });
  PC.addEventListener('change', paint); TBL.addEventListener('change', paint);

  // ---------- 고를 때 팝업 (2026-12-18 운영팀) ----------
  //  ① 관람(vw)과 관람 + 식사(pk · mb)는 함께 고를 수 없음 — 관람 + 식사에 관람료가 들어 있음 → 둘 다 고르면 어느 쪽을 남길지 단추 둘
  //  ② 사담 · 몽몽마방 식사를 고르면 「예약 상황에 따라 예약되지 않을 수 있음」 안내
  function pop(title, msg, btns){ const M=$('apPop'); $('apPopT').textContent=title; $('apPopMsg').textContent=msg;
    $('apPopBtns').innerHTML = btns.map((b,i)=>`<button type="button" class="btn${b.primary ? ' primary' : ''}" data-i="${i}">${esc(b.label)}</button>`).join('');
    $('apPopBtns').onclick = e=>{ const b=e.target.closest('button'); if(!b) return; M.hidden=true; const f=btns[+b.dataset.i].fn; if(f) f(); };
    M.hidden=false; M.querySelector('.ap-pop').focus(); }
  const isMeal = r => !!r && (r.type==='pk' || r.type==='mb' || !!r.pkg), isView = r => !!r && r.type==='vw';
  const needNotice = r => !!r && (r.type==='mb' || (r.type==='pk' && /사담/.test(r.oname||r.name)));
  const notice = r => { if(needNotice(r)) pop('예약 안내', '현재 예약 상황에 따라 희망하신 상품은 예약이 되지 않을 수 있습니다.', [{label:'확인', primary:1}]); };
  const offWhere = test => { allLines().forEach(x=>{ if(test(x)){ const q=picks.get(x.key); if(q && q.on){ q.on=false; picks.set(x.key, q); } } }); paint(); };
  function afterCheck(r){ if(!r) return;
    const other = isView(r) ? isMeal : isMeal(r) ? isView : null;
    if(other && allLines().some(x=>other(x) && (picks.get(x.key)||{}).on)){
      //  관람 + 프로그램(vp| · 2026-12-21)도 관람료가 포함된 묶음 → 글은 고른(켜진) 묶음 이름대로
      const pkL = isMeal(r) ? [r] : allLines().filter(x=>isMeal(x) && (picks.get(x.key)||{}).on), lab = pkL.length && pkL.every(x=>/^vp\|/.test(x.key) || x.pkg) ? '관람 + 프로그램' : pkL.some(x=>/^vp\|/.test(x.key) || x.pkg) ? '관람 + 식사 · 관람 + 프로그램' : '관람 + 식사';
      pop(`관람과 ${lab}은 함께 고를 수 없습니다`, `${lab}에는 관람료가 포함되어 있습니다. 어느 쪽을 남길까요?`, [
        {label:'관람만 남기기', fn:()=>{ offWhere(isMeal); }},
        {label:`${lab}만 남기기`, primary:1, fn:()=>{ offWhere(isView); if(isMeal(r)) notice(r); }} ]);
      return; }
    notice(r); }

  // ---------- 예약 정보 칸 ----------
  //  입장 시각은 09:00 ~ 15:00 (입장 마감 오후 3시 · 2026-12-18 운영팀) — 15시는 00분만
  $('aTin').innerHTML = SY.timeSel('', {label:'입장 시각'});
  $('aTin').querySelectorAll('[data-cph] option').forEach(o=>{ if(o.value!=='' && (+o.value<9 || +o.value>15)) o.remove(); });
  const tinLimit = () => { const h=$('aTin').querySelector('[data-cph]'), m=$('aTin').querySelector('[data-cpm]'); if(!h || !m) return; const last=h.value==='15';
    [...m.options].forEach(o=>{ o.disabled = last && o.value!=='0'; o.hidden = last && o.value!=='0'; }); if(last) m.value='0'; };
  $('aTin').addEventListener('change', ()=>setTimeout(tinLimit));
  SY.help($('hTin'), ()=>helpHTML('tin'));   // 글 = 받을 항목의 안내 글 (처음 글은 js/common/20-form-fields.js)
  SY.help($('hDate'), ()=>helpHTML('date'));
  SY.help($('hEmail'), ()=>helpHTML('email'));
  //  차량 · 결제 방법: 드롭다운(sy-sel · 2026-12-18 운영팀 「세그먼트가 아니라 드롭다운」) · 「미정」은 칸 이름 줄의 미정 체크 (목록은 SY_GOPT — 미정은 드롭다운에서 뺌)
  //  선택지 = 예약 신청서 관리 › 결제 방법 · 차량 선택지 (SY_FORMF.opts · 2026-12-24) — 고르는 값(value)은 선택지 id · 단체 예약에 가는 값은 그 선택지의 k(vtK · payK)
  //   설정을 받기 전에는 처음 선택지(현장 결제는 처음엔 숨김 · 2026-12-18 운영팀) · 받으면 다시 그림(고른 것은 그대로)
  let OPT = {pay:SY_FORMF.opts('pay'), veh:SY_FORMF.opts('veh')};
  const selPaint = (sel, list) => { const cur=sel.value; sel.innerHTML = '<option value="">선택</option>' + list.filter(o=>o.show).map(o=>`<option value="${esc(o.id)}">${esc(o.label)}</option>`).join('');
    if([...sel.options].some(o=>o.value===cur)) sel.value=cur; };
  const optsPaint = () => { selPaint($('aVtype'), OPT.veh); selPaint($('aPay'), OPT.pay); };
  optsPaint();
  const optOf = (kind, id) => OPT[kind].find(o=>o.id===id) || null;
  const vtK = () => { const o=optOf('veh', $('aVtype').value); return o ? o.k : ''; }, payK = () => { const o=optOf('pay', $('aPay').value); return o ? o.k : ''; };
  const vehV = () => tbd('veh') ? '미정' : vtK(), payV = () => tbd('pay') ? '미정' : payK();
  //  고른 선택지의 안내 글 · 링크 (칸 아래)
  const noteHTML = o => !o ? '' : [o.q ? esc(o.q) : '', o.u ? `<a href="${esc(o.u)}" target="_blank" rel="noopener">${esc(o.u)}</a>` : ''].filter(Boolean).join('<br>');
  const notePaint = (el, o) => { const h=noteHTML(o); el.innerHTML=h; el.hidden=!h; };
  //  앞서 낸 신청서의 차종(k) · 직원이 더한 선택지 이름(vOpt) → 고를 선택지 id (보이는 것만 · 없으면 빈 값)
  const vtPick = (k, nm) => { const c = nm ? OPT.veh.find(o=>o.show && o.c && o.k===k && o.label===nm) : null; return c ? c.id : (OPT.veh.find(o=>o.show && !o.c && o.k===k) || {}).id || ''; };
  SY.enhanceDates(document);
  $('aDate').addEventListener('change', paint);
  //  휴관일 (2026-12-22 운영팀 「휴장일 막아 줘」): 첫 화면 캘린더의 「휴관」(하루 종일) 날은 달력에서 흐리게 막고 손으로 적으면 칸 옆 빨간 글 · 서버 closedDays 를 못 받으면 막지 않음
  //   CL_OK = 휴관일이어도 받는 날(그 예약에 이미 있는 방문일 · 앞서 낸 신청서의 방문일 — 서버 gdocApply 와 같게) · 달력은 오늘 ~ 2년 안만 고를 수 있음(check 와 같게)
  const CL_OK = new Set(), isClosed = v => !!v && SY_CLOSED.has(v) && !CL_OK.has(v), clOk = v => { CL_OK.add(v); $('aDate').dataset.closedok=[...CL_OK].join(' '); };
  { const m=new Date(); m.setFullYear(m.getFullYear()+2); $('aDate').min=SY.ymd(new Date()); $('aDate').max=SY.ymd(m); }
  SY_CLOSED.load().then(()=>{ if(tried) liveMark(); });
  const totPaint = () => { const a=topAdult(), s=topStu(); $('aTot').textContent = s ? `총 ${a+s}명` : ''; };
  ['aAdult','aStu'].forEach(id=>$(id).addEventListener('input', ()=>{ totPaint(); if(id==='aStu') paint(); else amtCells(); }));
  // 미정 체크: 그 칸은 흐리게 · 비워도 됨 (단체 화면 「미정」)
  document.querySelectorAll('[data-tbdf]').forEach(f=>{ const k=f.dataset.tbdf, ck=$('tbd_'+k);
    ck.addEventListener('change', ()=>{ f.classList.toggle('tbd', ck.checked); f.classList.remove('bad'); f.querySelectorAll('.ap-in :is(input, select, button)').forEach(x=>{ x.disabled=ck.checked; }); if(k==='veh') vehPaint(); if(k==='pay') payPaint();
      if(k==='people'){ totPaint(); } paint(); }); });
  //  혼합 = 버스 · 승용 대수 따로 (2026-12-18 운영팀 · 단체 화면 「혼합 (버스 1대 + 승용 2대)」)
  //  미정을 체크해도 고른 차종 · 대수는 지우지 않음 — 「미정이지만 고객이 적은 것」 으로 함께 보냄 (2026-12-19 운영팀)
  function vehPaint(){ const v=vtK(), mix=v==='혼합'; notePaint($('vxNote'), tbd('veh') ? null : optOf('veh', $('aVtype').value)); $('vOne').hidden=mix; $('vMix').hidden=!mix; $('aVn').disabled = !v || tbd('veh'); if(!v) $('aVn').value=''; if(v && !mix){ $('aVbus').value=''; $('aVcar').value=''; } }
  //  결제 방법마다 단체 화면에 있는 칸 (필수 아님 · 2026-12-18 운영팀): 결제링크 = 현장 재결제 · 세금계산서 = 발행일 · 미정 = 답변일 · 기타 = 결제 방법 글 · 수기카드 = 카드 정보는 받지 않음
  //   선택지마다: 이름 · 안내 글 · 링크 · 딸린 칸 이름(결제링크 체크 글 · 세금계산서 발행일)은 예약 신청서 관리에서 (2026-12-24) · 직원이 더한 「기타」 선택지는 글 칸 없이 그 이름이 결제 방법(payEtc)
  function payPaint(focus){ const v=payV(), o=tbd('pay') ? null : optOf('pay', $('aPay').value), etc=v==='기타' && !(o && o.c); $('aPayEtc').hidden=!etc; if(etc && focus) $('aPayEtc').focus();
    notePaint($('pxCard'), o); $('pxLink').hidden = v!=='결제링크'; $('pxTax').hidden = v!=='세금계산서'; $('pxTbd').hidden = v!=='미정';
    if(o && o.x){ if(v==='결제링크') $('pxLinkT').textContent=o.x; if(v==='세금계산서') $('pxTaxT').textContent=o.x; } }
  $('aVtype').addEventListener('change', vehPaint); vehPaint();
  $('aPay').addEventListener('change', ()=>payPaint(true));
  //  수기카드: 카드 정보는 받지 않고 담당자가 연락해 여쭤본다는 안내만 (#pxCard · 2026-12-18 운영팀 「정보 받지는 말기」)
  ['input','change'].forEach(ev=>$('apForm').addEventListener(ev, e=>{ const f=e.target.closest('.ap-f'); if(f) f.classList.remove('bad'); if(e.target.id==='aAgree'){ e.target.closest('.ap-agree').classList.remove('bad'); if(e.target.checked && $('apErr').textContent===MSG.need_agree) $('apErr').textContent=''; } }));   // 동의만 빠졌던 때는 체크하면 아래 줄의 안내도 지움 (2026-12-22)

  const catReady = (async()=>{ try{ const j=await SY.quote.get().catch(()=>null), d=(j && j.data)||{};
      if(!d.base || !Array.isArray(d.base.raw) || !d.base.raw.length) throw new Error('no_catalog');
      CAT=d; ITEMS=build(d); FLD=SY_FORMF.eff('apply', SY_APPLY.cfgOf(d).fld); { const op=SY_APPLY.cfgOf(d).opt||{}; OPT={pay:SY_FORMF.opts('pay', op.pay), veh:SY_FORMF.opts('veh', op.veh)}; optsPaint(); vehPaint(); payPaint(); } fldPaint(); paint(); spLoad(); }
    catch(_){ cats.innerHTML='<p class="ap-empty">품목을 불러오지 못했습니다. 잠시 후 다시 열어 주세요.</p>'; } })();

  // ---------- 할인 단추 (인원 옆) · 누르면 그 할인의 설명 · 증빙 · 인원 창 ----------
  const TEL = () => { const a=document.querySelector('.ap-notice a[href^="tel:"]'); return a ? a.textContent.trim() : ''; };
  async function spLoad(){ let j=null; try{ j=await SY.call({action:'grpApplyDisc'}); }catch(_){}
    const hide=SY_APPLY.cfgOf(CAT).hide;
    SPL = ((j && j.ok && Array.isArray(j.list)) ? j.list : []).filter(s=>s && s.k && !SY_APPLY.hidden({hide}, 'sp:'+s.k));   // 신청서 관리 「특별 할인」 체크대로 (직원 · 가이드는 처음엔 숨김 · 2026-12-18)
    PARTNERS = SY_APPLY.hidden({hide}, 'sp:promo') ? [] : ((j && j.ok && Array.isArray(j.partners)) ? j.partners : []).filter(p=>p && p.id && p.name);
    $('fSp').hidden = !SPL.length && !PARTNERS.length; spPaint(); window.__apPlace();
    $('apDTog').onclick = () => spFold($('aSp').hidden);   // 할인 단추는 처음에 접힘 (2026-12-18)
    SY.help($('hSp'), spHelp); $('aSp').addEventListener('click', e=>{ const b=e.target.closest('[data-dk]'); if(b) dOpen(b.dataset.dk); }); }
  //  PC(폭 900 이상)는 할인을 오른쪽 열 「선택한 품목」 위 카드로 · 휴대폰은 관람 인원 아래 그대로 (2026-12-18 운영팀)
  { const home=$('fPeople').querySelector('.ap-in'), card=$('apDCard'), mq=matchMedia('(min-width:900px)');
    const place = () => { const f=$('fSp'); if(mq.matches){ if(f.parentNode!==card) card.appendChild(f); } else if(f.parentNode!==home) home.appendChild(f); card.hidden = !mq.matches || f.hidden; spFold(mq.matches); /* PC 는 늘 펼침 · 휴대폰은 처음에 접힘 */ $('apDTog').classList.toggle('btn', !mq.matches); $('apDTog').classList.toggle('sm', !mq.matches); };   // 카드에서는 「할인 ⌄」가 제목
    mq.addEventListener('change', place); place(); window.__apPlace = place; }
  function spFold(open){ $('aSp').hidden=!open; $('apDTog').setAttribute('aria-expanded', open ? 'true' : 'false'); }
  //  할인 맨 위 안내 두 줄: 중복 할인 불가(2026-12-22 운영팀이 문구를 정함) · 증빙 지참
  function spPaint(){
    const btn = (k, label, n) => `<button type="button" class="btn sm ap-dbtn${n ? ' on' : ''}" data-dk="${esc(k)}" aria-pressed="${n ? 'true' : 'false'}" title="${esc(label)}${n ? ' '+n+'명' : ''}"><span>${esc(label)}</span>${n ? `<b>${n}명</b>` : ''}</button>`;
    $('aSp').innerHTML = '<p class="ap-dnote">중복 할인은 불가합니다. 한 사람에게 가장 높은 할인율이 적용됩니다.</p><p class="ap-dnote">증빙 서류를 꼭 지참해 주세요. 지참하지 않으시면 현장에서 할인 차액을 결제하셔야 합니다.</p>' + SPL.map(s=>btn(s.k, SPN[s.k] ? s.short : `${s.short} ${pct(s.rate)}`, SPN[s.k]||0)).join('') + (PARTNERS.length ? btn('promo', PROMO ? (partnerOf()||{}).name || '제휴 기업' : '제휴 기업', PROMO ? PROMO.n : 0) : ''); }
  function spHelp(){
    const on = [...SPL.filter(s=>SPN[s.k]>0).map(s=>`<li>${esc(s.short)} ${SPN[s.k]}명 — ${esc(s.proof || '증빙 없음')}${s.k==='dClergy' ? ` · 신청 뒤 대표전화(${esc(TEL())})로 꼭 연락 주세요` : ''}</li>`),
      ...(PROMO && partnerOf() ? [`<li>제휴 ${esc(partnerOf().name)} ${PROMO.n}명 — ${esc(partnerOf().proof || '업체에서 안내한 증빙')}</li>`] : [])];
    return '<p>해당하시는 분이 있으면 단추를 눌러 인원을 적어 주세요. 할인은 관람과 사담 식사에만 들어가고, 사전예약 · 단체예약 할인과 겹치지 않고 한 분께 더 큰 할인 하나만 적용됩니다.</p><ul>'
      + SPL.map(s=>`<li>${esc(s.short)} ${pct(s.rate)} · ${(SCOPE[s.k]||'vs')==='v' ? '관람료만' : '관람료 · 사담 식사'}</li>`).join('')
      + (PARTNERS.length ? '<li>제휴 기업 · 기업마다 다름</li>' : '') + '</ul>'
      + (on.length ? '<p><b>방문하실 때 가져오실 증빙</b></p><ul>' + on.join('') + '</ul>' : ''); }
  let dCur = '';
  function dOpen(k){ dCur=k; const M=$('apDisc'), err=$('apDErr'); err.hidden=true;
    //  인원 칸: 위 관람 인원에 학생을 넣었으면 성인 · 학생 두 칸 (2026-12-18) · v = 모두 · vs = 그 가운데 학생
    const nIn = (v, lab, vs) => { const n=num(v), st=Math.min(num(vs), n), box2=(id, x, t)=>`<span class="ap-unit"><i>${t}</i><input type="number" id="${id}" min="0" max="9999" step="1" inputmode="numeric" value="${x||''}" aria-label="${lab} ${t}"><span>명</span></span>`;
      return topStu()>0 ? `<div class="ap-dn">${lab}<span class="ap-dn2">${box2('apDN', n-st, '성인')}${box2('apDS', st, '학생')}</span></div>`
        : `<label class="ap-dn">${lab}<span class="ap-unit"><input type="number" id="apDN" min="0" max="9999" step="1" inputmode="numeric" value="${v||''}"><span>명</span></span></label>`; };
    if(k==='promo'){ const cur=PROMO || {};
      $('apDT').textContent='제휴 기업 할인';
      //  할인 코드 칸은 코드가 등록된 업체를 골랐을 때만 (2026-12-26 운영팀 「기업에 따라 할인코드가 있으면 띄워주고 없으면 안 띄워주고」 · 서버가 code 1 만 알려 줌 · 코드 값은 받지 않음)
      //   업체를 바꾸면 칸이 따라 나타나거나 사라짐(사라지면 적은 값도 비움) · 맞는지는 「적용」 때 서버가 봄(grpApplyPromoCheck) — 틀리면 칸 아래 「할인코드가 맞지 않습니다」
      $('apDBody').innerHTML = `<p>사유원과 제휴한 기업 · 기관의 직원 · 회원께는 기업마다 정해진 할인을 드립니다.</p>
        <label class="ap-dn">업체<select class="sy-sel" id="apDCo"><option value="">선택</option>${PARTNERS.map(p=>`<option value="${esc(p.id)}"${p.id===cur.id ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
        <div class="ap-dinfo" id="apDCoInfo"></div>
        <div class="ap-dcode" id="apDCodeBox" hidden><label class="ap-dn">할인 코드 *<input type="text" id="apDCode" maxlength="40" autocomplete="off" aria-describedby="apDCodeErr" value="${esc(cur.code||'')}"></label><p class="ap-derr ap-dcerr" id="apDCodeErr" role="alert" hidden></p></div>${nIn(cur.n, '인원', cur.s)}`;
      const info = () => { const p=PARTNERS.find(x=>x.id===$('apDCo').value), box=$('apDCodeBox'), need=!!(p && p.code);
        $('apDCoInfo').innerHTML = p ? `<p><b>할인</b> ${[p.view ? '관람료 '+pct(p.view) : '', p.food ? '사담 식사 '+pct(p.food) : ''].filter(Boolean).join(' · ')}${p.ppl ? ' · '+esc(p.ppl) : ''}</p>${p.proof ? `<p><b>증빙</b> ${esc(p.proof).replace(/\n/g,'<br>')}</p>` : ''}` : '';
        if(!need && !box.hidden) $('apDCode').value='';
        box.hidden=!need; codeErr(''); };
      $('apDCo').onchange = info; $('apDCode').oninput = () => codeErr(''); info(); }
    else { const s=SPL.find(x=>x.k===k); if(!s) return;
      $('apDT').textContent = `${s.name} 할인 ${pct(s.rate)}`;
      $('apDBody').innerHTML = `<p>${esc(SP_NOTE[k] || `${s.name}께는 ${(SCOPE[k]||'vs')==='v' ? '관람료' : '관람료와 사담 식사'}를 할인해 드립니다.`)}</p>`
        + (s.proof ? `<p><b>증빙</b> ${esc(s.proof)}</p>` : '')
        + (k==='dClergy' ? `<p class="ap-dwarn">명단에 등록해야 하므로 신청하신 뒤 대표전화 <a href="tel:${esc(TEL().replace(/\D/g,''))}">${esc(TEL())}</a> 로 꼭 연락해 주세요.</p>` : '')
        + nIn(SPN[k], '할인 받으실 인원', SPS[k]); }
    $('apDOff').hidden = k==='promo' ? !PROMO : !SPN[k];
    M.hidden=false; M.querySelector('.ap-dwin').focus(); }
  const codeErr = m => { const e=$('apDCodeErr'), c=$('apDCode'); if(!e) return; e.textContent=m; e.hidden=!m; if(c) c.setAttribute('aria-invalid', m ? 'true' : 'false'); };
  //  할인 코드가 맞는지 서버에 물음 (값은 서버에만 · 같은 곳에서 여러 번 틀리면 잠시 막힘 busy_promo) → true · false · 'gone' · 'busy' · null(연결 안 됨)
  async function promoCheck(id, code){ try{ const j=await SY.call({action:'grpApplyPromoCheck', id, code}); if(j && j.ok) return j.match ? true : j.gone ? 'gone' : false; if(j && /busy_promo/.test(String(j.error||''))) return 'busy'; return null; }catch(e){ return /busy_promo/.test(String(e && e.message || e)) ? 'busy' : null; } }
  const dClose = () => { $('apDisc').hidden=true; const b=document.querySelector(`[data-dk="${dCur}"]`); if(b) b.focus(); };
  const dApply = (k, v, st) => { if(k==='promo') PROMO=v; else { if(v){ SPN[k]=v; if(st) SPS[k]=st; else delete SPS[k]; } else { delete SPN[k]; delete SPS[k]; } } spPaint(); amtCells(); paintSum(); dClose(); };
  $('apDX').onclick = dClose; $('apDisc').addEventListener('keydown', e=>{ if(e.key==='Escape') dClose(); });
  $('apDOff').onclick = () => dApply(dCur, dCur==='promo' ? null : 0);
  $('apDOk').onclick = async () => { const two=!!$('apDS'), a=num(($('apDN')||{}).value), st=two ? num($('apDS').value) : 0, n=a+st, err=$('apDErr'), say=m=>{ err.textContent=m; err.hidden=false; };
    //  0명을 넣으면 그 할인을 뺌 (「할인 빼기」 와 같음 · 2026-12-22 운영팀) — 빈칸은 지금처럼 「인원을 넣어 주세요」
    const zero = !n && [$('apDN'), $('apDS')].some(x=>x && /^\s*0+\s*$/.test(x.value));
    //  인원은 정수만 (2026-12-22 운영팀 「인원은 무조건 정수」) — 예전엔 숫자만 남겨 「1.5」 → 15 · 「-2」 → 2 로 바뀌었음
    if([$('apDN'), $('apDS')].some(rawBad)) return say('인원은 0 이상 정수로 넣어 주세요. (마이너스 · 소수는 넣을 수 없습니다)');
    if(zero) return dApply(dCur, dCur==='promo' ? null : 0);
    if(!n) return say('인원을 넣어 주세요.');
    if(two && a>topAdult()) return say(`성인 할인 인원은 관람 인원(성인 ${topAdult()}명)까지입니다.`);   // 성인 · 학생 각각 그 인원까지 (2026-12-18)
    if(two && st>topStu()) return say(`학생 할인 인원은 관람 인원(학생 ${topStu()}명)까지입니다.`);
    if(dCur==='promo'){ const id=$('apDCo').value, p=PARTNERS.find(x=>x.id===id), need=!!(p && p.code), code=need ? $('apDCode').value.trim() : ''; if(!id) return say('업체를 골라 주세요.');
      if(need){ if(!code){ codeErr('할인 코드를 넣어 주세요.'); $('apDCode').focus(); return; }
        const ok=$('apDOk'); ok.disabled=true; const m=await promoCheck(id, code); ok.disabled=false;
        if(m===false){ codeErr('할인코드가 맞지 않습니다'); $('apDCode').focus(); return; }
        if(m==='busy'){ codeErr('여러 번 틀려 잠시 확인할 수 없습니다. 10분 뒤 다시 넣어 주세요.'); return; }
        if(m==='gone') return say('지금은 이 업체의 할인을 받을 수 없습니다. 대표전화로 문의해 주세요.');
        if(m!==true) return say('할인 코드를 확인하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.'); }
      dApply('promo', {id, code, n, ...(st ? {s:st} : {})}); }
    else dApply(dCur, n, st); };

  // ---------- 보내기 ----------
  const MSG = { need_name:'단체명과 담당자 성함을 넣어 주세요.', bad_phone:'연락처를 확인해 주세요.', need_email:'이메일 주소를 넣어 주세요.', bad_email:'이메일 주소를 확인해 주세요.', bad_date:'방문일을 확인해 주세요. (오늘 이후 · 모르면 미정)',
    need_people:'관람 인원을 넣어 주세요. (모르면 미정)', need_tin:'입장 시각을 골라 주세요. (모르면 미정)', need_vehicle:'차량 종류와 대수를 넣어 주세요.', need_pay:'결제 방법을 골라 주세요.',
    need_agree:'개인정보 수집 · 이용에 동의해 주세요.', need_qty:'체크한 품목의 인원 · 시간 · 수량을 넣어 주세요.', need_menu:'몽몽마방 메뉴를 골라 주세요.', bad_item:'품목 목록이 바뀌었습니다. 화면을 새로 열어 다시 골라 주세요.', too_many_items:'품목이 너무 많습니다.',
    bad_promo:'제휴 기업 할인코드가 맞지 않습니다. 할인 단추 「제휴」에서 다시 넣어 주세요.', busy_promo:'할인 코드를 여러 번 틀려 잠시 받을 수 없습니다. 10분 뒤 다시 보내 주세요.', busy:'신청이 많아 잠시 받을 수 없습니다. 잠시 후 다시 보내 주세요.',
    need_item:'원하는 품목을 하나 이상 골라 주세요.', need_memo:'기타 문의 칸을 채워 주세요.', bad_num:'숫자만 넣어 주세요. (마이너스 · 소수는 넣을 수 없습니다)', zero_qty:'체크한 품목의 인원 · 수량은 1 이상이어야 합니다. 필요 없으면 체크를 풀어 주세요.',
    big_ppl:'관람 인원을 확인해 주세요. 3,000명이 넘으면 대표전화로 문의해 주세요.', big_qty:'인원 · 수량을 확인해 주세요.', bad_ppl:'관람 인원과 품목 인원이 맞지 않습니다.', bad_disc:'할인 인원을 확인해 주세요.',
    bad_tin:'입장 시각은 오전 9시부터 오후 3시까지입니다.', closed_day:'휴관일입니다. 다른 날을 골라 주세요.', need_pay_etc:'결제 방법을 적어 주세요.', bad_tbddate:'답변일은 오늘 이후로 골라 주세요.', bad_veh:'차량 대수를 확인해 주세요.',
    timeout:'응답이 늦어지고 있습니다. 인터넷 연결을 확인하고 다시 눌러 주세요. (다시 눌러도 두 번 접수되지 않습니다)',
    bad_link:`링크가 올바르지 않습니다. 받으신 링크를 다시 열거나 사유원 대표전화(${TEL()})로 연락해 주세요.` };   // 대표전화 = 맨 위 안내의 번호 (2026-12-21)
  // ---------- 예약 전용 링크 (2026-12-19 · 문서 허브 「단체예약 신청서」 · apply.html?t=열쇠) ----------
  //  직원이 단체 화면 문서 허브에서 복사해 보낸 링크 → 새 예약을 만들지 않고 그 예약으로 (서버 gdocApply) · 그 예약의 단체명 · 담당자 · 연락처 · 이메일 · 방문일을 미리 채움
  //  열쇠가 틀리면 신청서 대신 안내만 · 이미 낸 적이 있으면 맨 위에 그 일시 (다시 보낼 수 있음)
  const TOK = String((window.SY_GD && window.SY_GD.t) || new URLSearchParams(location.search).get('t')||'').toLowerCase(), BYTOK = !!TOK;   // 짧은 링크(서버 /a/열쇠)는 서버가 SY_GD 로 넣어 줌
  //  신청한 내용 수정하기 (2026-12-19 운영팀 · 서버 api 78): tok = 고쳐 보낼 열쇠 — 예약 전용 링크는 그 열쇠 · 일반 신청서는 처음 보낸 뒤 서버가 돌려준 열쇠(이 탭에 기억 · TOK_KEY)
  //   sentBefore = 이미 낸 신청서가 있음 → 「수정 내용 보내기」 · 서버가 예약 칸은 그대로 두고 바뀐 점만 예약 메모 + 과업으로 (gdApplyEdit)
  const TOK_KEY = 'ap_tok:a', ssGet = k => { try{ return sessionStorage.getItem(k)||''; }catch(_){ return ''; } }, ssSet = (k, v) => { try{ v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k); }catch(_){} };
  //   2026-12-21: 일반 신청서(/a)는 보낸 뒤 주소를 그 예약 전용 링크로 바꾸므로(아래 myUrl · history.replaceState) 이 탭의 기억(TOK_KEY)은 더 읽지 않음 — 다시 /a 를 열면 「보내 주신 신청서가 있습니다」 창(MINE)
  let tok = TOK, sentBefore = false;
  //  이 고객 전용 링크 주소 — 짧은 링크(/a)면 /a/열쇠 · 사이트 주소(apply.html)면 ?t=열쇠
  const BASE_URL = location.href.split('#')[0];
  const myUrl = t => { const u=new URL(BASE_URL); if(/\/a\/?$/.test(u.pathname)){ u.pathname=u.pathname.replace(/\/?$/, '/'+t); u.search=''; } else { u.searchParams.set('t', t); } u.hash=''; return u.href; };
  //  이 휴대폰 · 컴퓨터에서 보낸 신청서 (localStorage · 최근 5개 · 1년) — /a 를 다시 열면 「고치기」 로 그 전용 링크에 (2026-12-21)
  const MINE_KEY='ap_mine', MINE_MS=365*24*3600*1000;
  const mineGet = () => { try{ const a=JSON.parse(localStorage.getItem(MINE_KEY)||'[]'); return Array.isArray(a) ? a.filter(x=>x && /^[a-z0-9]{8}$|^[a-f0-9]{24}$/.test(String(x.t||'')) && /^https?:/.test(String(x.url||'')) && Date.now()-(+x.at||0) < MINE_MS) : []; }catch(_){ return []; } };
  const mineAdd = x => { try{ localStorage.setItem(MINE_KEY, JSON.stringify([x, ...mineGet().filter(y=>y.t!==x.t)].slice(0, 5))); }catch(_){} };
  const sendLab = () => { $('apSend').textContent = sentBefore ? '수정 내용 보내기' : '신청 보내기'; };
  //  앞서 낸 신청서로 칸을 모두 채움 (서버 gdocGet 의 last = 그 고객이 낸 그대로) — 품목 목록을 받은 뒤에
  function fillFrom(L){ if(!L || !L.d) return; const d=L.d, set=(id, v)=>{ const el=$(id); if(el) el.value = v==null ? '' : String(v); };
    const ck=(k, on)=>{ const c=$('tbd_'+k); if(on && FLD[k] && !FLD[k].tbd) on=false; if(c && c.checked!==!!on){ c.checked=!!on; c.dispatchEvent(new Event('change', {bubbles:true})); } };
    const fire=(id)=>['input','change'].forEach(ev=>$(id).dispatchEvent(new Event(ev, {bubbles:true})));
    set('aOrg', d.org); set('aName', d.name); set('aPhone', d.phone); set('aEmail', d.email); set('aMemo', d.memo);
    if(d.date) clOk(d.date);
    ck('date', d.dateTbd); if(d.date && d.date>=SY.ymd(new Date())){ $('aDate').value=d.date; fire('aDate'); }
    ck('tin', d.tinTbd); if(SY.timeOk && SY.timeOk(d.tin)){ const h=$('aTin').querySelector('[data-cph]'), m=$('aTin').querySelector('[data-cpm]'); h.value=String(+d.tin.slice(0,2)); m.disabled=false; m.value=String(+d.tin.slice(3)); tinLimit(); }
    ck('people', d.peopleTbd); { const pp=+d.people||0, st=Math.min(+d.stu||0, pp); set('aAdult', pp ? pp-st : ''); set('aStu', st||''); totPaint(); }
    let vt=d.vtype, vn=d.vn, vb=d.vbus, vc=d.vcar;
    if(vt==='미정'){ const g=String(d.vGuess||''), w=g.split(' ')[0], n=re=>(g.match(re)||[])[1]||''; vt=w && w!=='미정' ? w : ''; vb=n(/버스 (\d+)대/); vc=n(/승용 (\d+)대/); vn=n(/^\S+ (\d+)대/); }
    set('aVtype', vtPick(vt, d.vOpt)); vehPaint(); vt=vtK(); set('aVn', vt && vt!=='혼합' ? vn : ''); set('aVbus', vt==='혼합' ? vb : ''); set('aVcar', vt==='혼합' ? vc : ''); ck('veh', d.vtype==='미정'); vehPaint();
    let py=d.pay, pe=d.payEtc, pn=d.pOpt; if(py==='미정'){ const g=String(d.pGuess||''), m=g.match(/^(.+?)\((.*)\)$/); py=m ? m[1] : g; pe=m && m[1]==='기타' ? m[2] : ''; pn=m && m[1]!=='기타' ? m[2] : ''; }   // 미정 = 「기타(글)」 · 「결제링크(더한 선택지 이름)」
    { const c = py==='기타' && pe ? OPT.pay.find(o=>o.show && o.c && o.k==='기타' && o.label===pe) : pn ? OPT.pay.find(o=>o.show && o.c && o.k===py && o.label===pn) : null;   // 직원이 더한 선택지로 낸 것은 그 선택지로
      py = c ? c.id : (OPT.pay.find(o=>o.show && !o.c && o.k===py) || {}).id || ''; if(c) pe=''; }
    set('aPay', py); set('aPayEtc', pe); $('aOnsite').checked=!!d.onsite; set('aTaxDate', d.taxDate); fire('aTaxDate'); set('aTbdDate', d.tbdDate); fire('aTbdDate'); ck('pay', d.pay==='미정'); payPaint();
    SPN={...(d.sp||{})}; SPS={...(d.spStu||{})}; PROMO=d.promo && d.promo.id ? {...d.promo} : null;
    picks.clear(); if(picks.has('mb')) picks.delete('mb');
    (L.items||[]).forEach(x=>{ if(x.kind==='mb') picks.set('mb', {menu:x.menu||''});
      const A=allLines(), r=(x.kind==='mb' && A.find(y=>y.type==='mb')) || A.find(y=>y.type===x.kind && y.src===x.src && (!x.pk || y.key==='pg|'+x.pk)) || (x.pk && A.find(y=>y.key==='pg|'+x.pk)) || (x.kind==='vw' && A.find(y=>y.type==='vw')) || A.find(y=>y.type===x.kind && ns(y.oname||y.name)===ns(x.name));
      if(!r) return; const q=num(x.qty), st=Math.min(num(x.stu), q);
      picks.set(r.key, {...(picks.get(r.key)||{}), on:true, qty:q ? String(q) : '', adult:q ? String(q-st) : '', stu:st ? String(st) : '', time:x.time||'', ...(x.kind==='mb' ? {menu:x.menu||''} : {})});
      if(r.type==='gd') goodsOpen=true; });
    $('aAgree').checked=true;   // 처음 낼 때 동의함
    if(typeof spPaint==='function' && SPL.length+PARTNERS.length) spPaint(); paint(); }
  const fillLater = L => catReady.then(()=>fillFrom(L)).catch(()=>{});
  const loadLast = t => SY.callRaw({action:'gdocGet', t, d:'apply'}).then(j=>{ if(j && j.ok && j.last) return fillLater(j.last); }).catch(()=>{});
  //  일반 신청서(/a)를 다시 열었는데 이 기기에서 보낸 신청서가 있으면 → 「고치기」(그 전용 링크) · 「새로 쓰기」(빈 신청서 · 새 예약) — 「다른 신청 보내기」 로 온 때는 묻지 않음
  if(!BYTOK){ const fresh=ssGet('ap_fresh'); ssSet('ap_fresh', ''); const M=mineGet()[0];
    if(M && !fresh){ const x=new Date(+M.at), when=`${SY.dateDisp(SY.ymd(x))} ${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`;
      pop('보내 주신 신청서가 있습니다', `${when}에 ${M.org ? M.org+' 이름으로 ' : ''}보내 주신 신청서가 있습니다. 신청 내용을 고치시려면 「고치기」 를 눌러 주세요.`,
        [{label:'새로 쓰기'}, {label:'고치기', primary:1, fn:()=>{ location.href=M.url; }}]); } }
  if(BYTOK){
    const bad = () => { $('apWrap').hidden=true; $('apDone').hidden=false; $('apDone').classList.add('ap-done-bad'); $('apDone').querySelector('h2').textContent='링크를 열 수 없습니다'; $('apDoneText').innerHTML=esc(MSG.bad_link).replace(esc(TEL()), `<a href="tel:${esc(TEL().replace(/\D/g,''))}">${esc(TEL())}</a>`); $('apDoneSum').hidden=true; $('apAgain').hidden=true; };
    if(!/^([a-f0-9]{24}|[a-z0-9]{8})$/.test(TOK)) bad();
    else SY.callRaw({action:'gdocGet', t:TOK, d:'apply'}).then(j=>{
      if(!j || !j.ok){ if(j && j.error==='bad_link') bad(); return; }
      const P=j.pre||{}, put=(id, v)=>{ const el=$(id); if(el && v && !String(el.value||'').trim()){ el.value=v; el.dispatchEvent(new Event('input', {bubbles:true})); } };
      put('aOrg', P.org); put('aName', P.name); put('aPhone', P.phone); put('aEmail', P.email);
      if(P.date) clOk(P.date);   // 예약에 이미 있는 방문일은 휴관일이어도 그대로 받음 (직원이 정한 날 · 서버 gdocApply 와 같게)
      if(P.date && P.date>=SY.ymd(new Date()) && !$('aDate').value){ $('aDate').value=P.date; $('aDate').dispatchEvent(new Event('input', {bubbles:true})); $('aDate').dispatchEvent(new Event('change', {bubbles:true})); }
      //  이미 낸 신청서가 있으면 그 일시를 창(#apPop · 화면 가운데 · 「확인」)으로 한 번 띄움 (2026-12-22 운영팀 · 예전엔 신청서 제목 아래 초록 상자 · 사전 답사 신청 #vsPop 과 같은 모양 · 방금 보낸 탭의 「접수되었습니다」 화면 위에는 띄우지 않음)
      const st=j.state||{}; if(st.apply && st.apply.at){ const x=new Date(st.apply.at);
        if($('apDone').hidden) pop('단체예약 신청서', `${SY.dateDisp(SY.ymd(x))} ${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}에 보내 주신 신청서가 있습니다. ${j.last ? '바뀐 곳을 고쳐 다시 보내 주세요.' : '바뀐 내용이 있으면 다시 보내 주세요.'}`, [{label:'확인', primary:1}]);
        sentBefore=true; sendLab(); if(j.last) fillLater(j.last); }
    }).catch(()=>{});
  }
  //  ---------- 보내기 전 확인 (2026-12-22 운영팀 「인원이 다르면 오류를 내야지 · 단체예약 신청서 관련 edge 케이스들 다 막아」) ----------
  //   막는 것(빨간 칸 + 그 칸 아래 빨간 글 · 첫 곳으로 화면을 옮김) / 애매한 것은 보내기 전에 「확인해 주세요」 창(고치기 · 이대로 보내기)
  //   서버(cloudflare/worker.js gaParse)는 숫자 모양 · 범위 · 형식만 막고 인원 대조는 기록만 함 — 예전 신청서를 다시 열어 고쳐 보낼 때 못 보내는 일이 없게
  const LIM = { ppl:3000, 명:3000, 시간:24, 회:20, 개:9999, 장:9999 };   // 한 칸에 넣을 수 있는 가장 큰 수 (넘으면 잘못 넣은 것으로 봄)
  const inclView = r => !!r && (r.type==='vw' || r.type==='pk' || r.type==='mb' || !!r.pkg);   // 관람이 들어간 품목: 관람 · 관람 + 식사(사담 · 몽몽마방) · 관람 + 프로그램(동행 산책 · 해오름 산책)
  const onLines = () => allLines().filter(r=>(picks.get(r.key)||{}).on);
  function itemsOut(){ const out=[], bad=[];
    allLines().forEach(r=>{ const p=picks.get(r.key)||{}; if(!p.on) return;
      if(r.type==='mb' && !p.menu){ bad.push([r.key,'need_menu']); return; }
      const q=qtyOf(r,p), st=split(r) ? num(p.stu) : 0, ks=split(r) ? ['adult','stu'] : ['qty'];
      if(ks.some(k=>nbOf(p,k))){ bad.push([r.key,'bad_num', `${r.name}: ${MSG.bad_num}`]); return; }
      const typed = ks.some(k=>String(dv(p,k)==null ? '' : dv(p,k)).trim()!=='');
      if(!q && typed){ bad.push([r.key,'zero_qty']); return; }   // 0 을 넣음 (인원 미정이어도 — 비워 두면 「수량 미정」 · 예전 그대로)
      if(!q && !tbd('people')){ bad.push([r.key,'need_qty']); return; }
      const lim=LIM[r.unit]||9999; if((split(r) ? Math.max(num(p.adult), num(p.stu)) : q) > lim){ bad.push([r.key,'big_qty', `${r.name} ${r.type==='gd' ? '수량' : r.unit==='명' ? '인원' : r.unit==='회' ? '횟수' : '이용 시간'}을 확인해 주세요. (${lim.toLocaleString('ko-KR')}${r.unit}까지)`]); return; }
      out.push({ src:r.src, name:r.oname||r.name, kind:r.type, pk:/^pg\|/.test(r.key) ? r.key.slice(3) : '', menu:r.type==='mb' ? p.menu : '', qty:String(q||''), stu:String(st||''), time:p.time||'', ttbd:!!r.time && !p.time, price:r.price!=null ? String(r.price) : '', sprice:r.sprice!=null && st ? String(r.sprice) : '', dc:(D.get(r.key)||{}).full||'', sp:(D.get(r.key)||{}).sp||'', pxf:String((D.get(r.key)||{}).pxf||''), pxt:String((D.get(r.key)||{}).pxt||''), pxr:(D.get(r.key)||{}).pxr||'', amt:String(netOf(r,p)||'') }); });   // 금액 = 할인 뒤 · dc = 할인 이름
    return {out, bad}; }
  //  관람 인원 ↔ 품목 인원 대조 → {E:[[줄 열쇠 또는 칸, 코드, 글]], W:[글]} (관람 인원 미정이면 대조하지 않음)
  //   ① 관람이 들어간 품목이 하나뿐이면 그 인원이 관람 인원과 똑같아야 함(성인 · 학생을 따로 받는 줄은 성인 · 학생 각각)
  //   ② 여럿이면 합이 관람 인원보다 적으면 막음(관람이 빠진 분이 있음) · 한 줄이 관람 인원보다 많으면 막음 · 합이 더 많으면 확인 창(한 분이 둘을 고르면 관람료가 두 번)
  //   ③ 관람이 없는 프로그램(요가 · 사운드워킹 · 사유의 향 — 「명」 단위)은 관람 인원보다 많으면 막음 · 시간 · 회 · 개 · 장 단위는 대조하지 않음
  //   ④ 성인 · 학생 구분이 없는 줄(학생 가격이 같은 품목 · 프로그램)은 성인 + 학생 합계와 견줌
  function pplCheck(){ const E=[], W=[]; if(tbd('people')) return {E, W};
    const tA=topAdult(), tS=topStu(), T=tA+tS, on=onLines(), V=on.filter(inclView), P=x=>picks.get(x.key)||{}, mN=n=>`${n}명`;
    if(!T) return {E, W};
    const row=(r, t)=>E.push([r.key, 'bad_ppl', t]);
    on.filter(r=>!inclView(r) && r.unit==='명').forEach(r=>{ const n=qtyOf(r,P(r)); if(n>T) row(r, `${r.name} 인원(${mN(n)})이 관람 인원(${mN(T)})보다 많습니다.`); });
    if(!V.length){ if(on.length) W.push('관람이 들어간 품목(관람 · 관람 + 식사 · 관람 + 프로그램)을 고르지 않으셨습니다. 관람 없이 프로그램 · 굿즈만 신청하시는 것이 맞나요?'); return {E, W}; }
    let A=0, S=0, Q=0; const bad=new Set();
    V.forEach(r=>{ const p=P(r), sp=split(r), a=sp ? num(p.adult) : 0, s=sp ? num(p.stu) : 0, q=sp ? a+s : num(p.qty); if(sp){ A+=a; S+=s; } else Q+=q;
      if(V.length>1){ if(q>T){ row(r, `${r.name} 인원(${mN(q)})이 관람 인원(${mN(T)})보다 많습니다.`); bad.add(r.key); }
        else if(sp && a>tA){ row(r, `${r.name} 성인(${mN(a)})이 관람 인원의 성인(${mN(tA)})보다 많습니다.`); bad.add(r.key); }
        else if(sp && s>tS){ row(r, `${r.name} 학생(${mN(s)})이 관람 인원의 학생(${mN(tS)})보다 많습니다.`); bad.add(r.key); } } });
    const sum=A+S+Q, allSp=V.every(split); let top='';
    if(V.length===1){ const r=V[0];
      if(allSp && (A!==tA || S!==tS)){ const d=[A!==tA && ['성인', tA, A], S!==tS && ['학생', tS, S]].filter(Boolean);
        top = d.length===1 ? `관람 인원(${d[0][0]} ${mN(d[0][1])})과 품목의 ${d[0][0]} 인원(${mN(d[0][2])})이 다릅니다.` : `관람 인원(성인 ${mN(tA)} · 학생 ${mN(tS)})과 품목 인원(성인 ${mN(A)} · 학생 ${mN(S)})이 다릅니다.`; }
      else if(!allSp && sum!==T) top = `관람 인원(${mN(T)})과 품목 인원(${mN(sum)})이 다릅니다.`;
      if(top) row(r, top); }
    else if(sum<T) top = `관람이 들어간 품목 인원의 합(${mN(sum)})이 관람 인원(${mN(T)})보다 적습니다. 모든 분이 관람이 들어간 품목을 하나씩 고르셔야 합니다.`;
    else if(allSp && (A<tA || S<tS)) top = A<tA ? `관람이 들어간 품목의 성인 인원(${mN(A)})이 관람 인원의 성인(${mN(tA)})보다 적습니다.` : `관람이 들어간 품목의 학생 인원(${mN(S)})이 관람 인원의 학생(${mN(tS)})보다 적습니다.`;
    else if(sum>T && !bad.size) W.push(`관람이 들어간 품목 인원의 합(${mN(sum)})이 관람 인원(${mN(T)})보다 많습니다. 한 분이 관람이 들어간 품목을 둘 이상 고르시면 관람료가 그만큼 더 들어갑니다.`);
    if(top){ E.unshift(['people', 'bad_ppl', top]); if(V.length>1) V.forEach(r=>{ if(!bad.has(r.key)) row(r, '관람 인원과 맞지 않습니다.'); }); }
    return {E, W}; }
  //  할인 인원 확인 — 관람 인원보다 많음 · 할인 인원의 합이 관람 인원보다 많음(한 분께 할인 하나) · 성인 · 학생 각각 · 할인되는 품목(품목 관리 「할인 대상」)의 인원보다 많음
  function spCheck(){ const cnt=Object.entries(spCnt()), pt=partnerOf(), pN=PROMO && pt ? num(PROMO.n) : 0; if(!cnt.length && !pN) return '';
    const T=tbd('people') ? null : topAdult()+topStu(), two=topStu()>0 && T!=null, tot=cnt.reduce((a,[,n])=>a+n, 0)+pN;
    const stu=cnt.reduce((a,[k,n])=>a+Math.min(SPS[k]||0, n), 0) + (pN ? Math.min(num(PROMO.s), pN) : 0), nm=k=>(SPL.find(s=>s.k===k)||{}).short||'할인';
    if(T!=null){ for(const [k,n] of cnt) if(n>T) return `${nm(k)} 할인 인원(${n}명)이 관람 인원(${T}명)보다 많습니다.`;
      if(pN>T) return `제휴 기업 할인 인원(${pN}명)이 관람 인원(${T}명)보다 많습니다.`;
      if(tot>T) return `할인 인원의 합(${tot}명)이 관람 인원(${T}명)보다 많습니다. 한 분은 할인 하나만 받으실 수 있습니다.`;
      if(two && tot-stu>topAdult()) return `성인 할인 인원의 합(${tot-stu}명)이 관람 인원의 성인(${topAdult()}명)보다 많습니다.`;
      if(two && stu>topStu()) return `학생 할인 인원의 합(${stu}명)이 관람 인원의 학생(${topStu()}명)보다 많습니다.`; }
    const elig=onLines().filter(r=>r.disc && r.price!=null).reduce((a,r)=>a+qtyOf(r, picks.get(r.key)||{}), 0);
    if(!elig) return '할인은 관람 · 관람 + 사담 식사 등 할인되는 품목에만 들어갑니다. 할인 받으실 품목을 골라 주세요.';
    if(tot>elig) return `할인 인원(${tot}명)이 할인되는 품목의 인원(${elig}명)보다 많습니다.`;
    return ''; }
  //  보내기 전 확인창에 띄울 것 (막지 않음 · 「이대로 보내기」 로 보낼 수 있음)
  const TYPO = { 'gmail.con':'gmail.com','gmial.com':'gmail.com','gamil.com':'gmail.com','gmail.co':'gmail.com','gmai.com':'gmail.com','naver.con':'naver.com','naver.co':'naver.com','nave.com':'naver.com','navr.com':'naver.com','daum.ner':'daum.net','daum.con':'daum.net','hanmail.ent':'hanmail.net','hanmail.con':'hanmail.net','hanmail.com':'hanmail.net','nate.con':'nate.com','kakao.con':'kakao.com' };
  function warns(it){ const W=[...pplCheck().W], T=+it.people||0, dom=String(it.email.split('@')[1]||'').toLowerCase();
    if(TYPO[dom]) W.push(`이메일 주소가 「${it.email}」 입니다. 「${TYPO[dom]}」 이 맞지 않으신가요?`);
    if(!it.peopleTbd && T>500) W.push(`관람 인원이 ${T.toLocaleString('ko-KR')}명입니다. 맞게 넣으셨나요?`);
    const vn=+it.vn||0; if(it.vtype && it.vtype!=='미정' && !it.peopleTbd && T && vn>T) W.push(`차량 ${vn}대가 관람 인원(${T}명)보다 많습니다. 맞게 넣으셨나요?`);
    const far=new Date(); far.setFullYear(far.getFullYear()+1); if(it.date && !it.dateTbd && it.date>SY.ymd(far)) W.push(`방문일이 ${SY.dateDisp(it.date)} 입니다. 1년 넘게 남은 날짜가 맞나요?`);
    if(it.tbdDate && it.date && !it.dateTbd && it.tbdDate>it.date) W.push(`결제 방법 답변일(${SY.dateDisp(it.tbdDate)})이 방문일보다 늦습니다.`);
    return W; }
  function collect(){
    //  미정을 체크해도 고객이 먼저 적은 방문일 · 입장 시각 · 인원은 함께 보냄 (2026-12-19 운영팀 「입장시각 14시를 넣고 미정을 눌렀는데 안 넘어왔어」 · 서버 api 77 — 단체 예약 칸에 값 + 미정 체크)
    const a=num($('aAdult').value), s=num($('aStu').value), vt=vtK(), vo=optOf('veh', $('aVtype').value), po=optOf('pay', $('aPay').value);
    const vGuess = !tbd('veh') || !vt ? '' : vt==='혼합' ? ['혼합', num($('aVbus').value) && `버스 ${num($('aVbus').value)}대`, num($('aVcar').value) && `승용 ${num($('aVcar').value)}대`].filter(Boolean).join(' ') : `${vt}${num($('aVn').value) ? ' '+num($('aVn').value)+'대' : ''}`;
    const pEtc = payK()==='기타' ? (po && po.c ? po.label : $('aPayEtc').value.trim()) : '';   // 직원이 더한 「기타」 선택지 = 그 이름
    const pGuess = !tbd('pay') || !payK() ? '' : payK()==='기타' && pEtc ? `기타(${pEtc})` : (po && po.c ? `${payK()}(${po.label})` : payK());
    return { org:$('aOrg').value.trim(), name:$('aName').value.trim(), phone:SY.telBlank($('aPhone').value) ? '' : $('aPhone').value.trim(), email:$('aEmail').value.trim(),
      date:$('aDate').value, dateTbd:tbd('date'), people:String(a+s||''), stu:String(s||''), peopleTbd:tbd('people'), pchg:false,
      tin:SY.timeRead($('aTin').querySelector('.sy-timesel')), tinTbd:tbd('tin'), vGuess, pGuess,
      vtype:vehV(), vn:vehV()==='혼합' ? String(num($('aVbus').value)+num($('aVcar').value)||'') : String($('aVn').value||'').replace(/\D/g,''), vbus:vehV()==='혼합' ? String(num($('aVbus').value)||'') : '', vcar:vehV()==='혼합' ? String(num($('aVcar').value)||'') : '',
      vOpt: vo && vo.c ? vo.label : '', pOpt: po && po.c && po.k!=='기타' && payV()!=='미정' ? po.label : '',
      pay:payV(), payEtc:payV()==='기타' ? pEtc : '', onsite:payV()==='결제링크' && $('aOnsite').checked, taxDate:payV()==='세금계산서' ? $('aTaxDate').value : '', tbdDate:payV()==='미정' ? $('aTbdDate').value : '',
      sp:spCnt(), spStu:(topStu()>0 ? Object.fromEntries(Object.entries(SPS).filter(([k,v])=>v>0 && spCnt()[k])) : {}), promo:PROMO, memo:$('aMemo').value.trim(), agree:$('aAgree').checked, hp:$('aHp').value, sid:SID, items:itemsOut().out }; }
  //  숨긴 칸(받을 항목)은 비워서 보냄 — 앞서 낸 신청서로 채운 값이 남아 있어도
  const collectF = () => { const it=collect();
    if(!shown('email')) it.email='';
    if(!shown('tin')){ it.tin=''; it.tinTbd=false; }
    if(!shown('veh')){ Object.assign(it, {vtype:'', vn:'', vbus:'', vcar:'', vGuess:'', vOpt:''}); }
    if(!shown('pay')){ Object.assign(it, {pay:'', payEtc:'', pGuess:'', onsite:false, taxDate:'', tbdDate:'', pOpt:''}); }
    if(!shown('memo')) it.memo='';
    return it; };   // sid = 이 신청 한 번의 번호 — 연결이 끊겨 다시 눌러도 서버가 같은 신청으로 봄 (2026-12-22 · 서버 grpApplyAdd)
  //  막을 곳 목록 [칸(또는 품목 줄 · 할인 칸), 코드, 칸 아래 글(없으면 MSG)] — 화면 위에서 아래 순서 (첫 곳으로 화면을 옮김)
  function check(it){
    const bad=[], add=(id, code, text)=>bad.push([$(id).closest('.ap-f') || $(id).closest('.ap-agree'), code, text]), today=SY.ymd(new Date());
    if(!it.org) add('aOrg','need_name',nmsg('org','need_name','단체명을 넣어 주세요.')); if(!it.name) add('aName','need_name',nmsg('name','need_name','담당자 성함을 넣어 주세요.'));
    { const d=it.phone.replace(/\D/g,''); if(!d) add('aPhone','bad_phone','연락처를 넣어 주세요.'); else if(d.length<9 || d.length>11 || d[0]!=='0') add('aPhone','bad_phone','연락처를 확인해 주세요. (예: 010-1234-5678)'); }
    if(!it.email){ if(need('email')) add('aEmail','need_email',nmsg('email','need_email')); }
    else if(!/^[^\s@,;<>()]+@[^\s@,;<>()]+\.[^\s@.,;<>()]{2,}$/.test(it.email) || /\.\.|@\.|\.@/.test(it.email)) add('aEmail','bad_email','이메일 주소를 확인해 주세요. (예: name@naver.com)');
    { const far=new Date(); far.setFullYear(far.getFullYear()+2); const max=SY.ymd(far);
      if(!it.dateTbd && !it.date){ if(need('date')) add('aDate','bad_date',nmsg('date','bad_date','방문일을 골라 주세요. (모르면 미정)')); }
      else if(it.date && it.date<today) add('aDate','bad_date','지난 날짜입니다. 오늘 이후로 골라 주세요.');   // 미정이어도 적어 둔 날짜는 오늘 이후 (지난 날짜는 보내지 않게)
      else if(it.date && it.date>max) add('aDate','bad_date','방문일을 확인해 주세요. (2년 안의 날짜)');
      else if(isClosed(it.date)) add('aDate','closed_day'); }
    if(!it.tinTbd && !it.tin){ if(need('tin')) add('aTin','need_tin',nmsg('tin','need_tin')); }
    else if(it.tin && (it.tin<'09:00' || it.tin>'15:00')) add('aTin','bad_tin');
    const itemBad=itemsOut().bad;   // 품목 칸 자체가 잘못됨(비움 · 0 · 숫자 아님 · 메뉴 없음) → 그것부터 고치게 인원 대조 글은 띄우지 않음
    { const pplBad=['aAdult','aStu'].some(id=>rawBad($(id))), T=+it.people||0;
      if(pplBad) add('aAdult','bad_num');
      else if(!it.peopleTbd && !(T>0)){ if(need('people')) add('aAdult','need_people',nmsg('people','need_people')); }
      else if(T>LIM.ppl) add('aAdult','big_ppl');
      else if(!itemBad.length) pplCheck().E.filter(([k])=>k==='people').forEach(([,c,t])=>add('aAdult', c, t)); }
    { const sp=spCheck(); if(sp){ bad.push([$('fSp'), 'bad_disc', sp]); } }
    if(!shown('veh')){ /* 받을 항목에서 숨김 */ }
    else if(['aVn','aVbus','aVcar'].some(id=>!$(id).closest('[hidden]') && rawBad($(id)))) add('aVtype','bad_num');
    else if(!it.vtype){ if(need('veh')) add('aVtype','need_vehicle',nmsg('veh','need_vehicle')); }
    else if(it.vtype!=='미정' && !(+it.vn>0)) add('aVtype','need_vehicle');
    else if(it.vtype!=='미정' && +it.vn>999) add('aVtype','bad_veh');
    if(!it.pay){ if(need('pay')) add('aPay','need_pay',nmsg('pay','need_pay')); }
    else if(it.pay==='기타' && !it.payEtc) add('aPay','need_pay_etc');
    else if(it.pay==='미정' && it.tbdDate && it.tbdDate<today) add('aPay','bad_tbddate');
    if(!onLines().length && need('items')) bad.push([$('apCats').closest('.ap-card'), 'need_item', nmsg('items','need_item')]);
    if(!it.memo && need('memo')) add('aMemo','need_memo',nmsg('memo','need_memo'));
    { const seen=new Set(), rowOf=k=>cats.querySelector(`.ap-it[data-key="${CSS.escape(k)}"]`);
      itemBad.forEach(([k, code, text])=>{ const el=rowOf(k); if(el){ seen.add(k); bad.push([el, code, text]); } });
      if(!itemBad.length && !bad.some(([,c])=>c==='bad_num' || c==='big_ppl')) pplCheck().E.filter(([k])=>k!=='people' && !seen.has(k)).forEach(([k, c, t])=>{ const el=rowOf(k); if(el) bad.push([el, c, t]); }); }
    if(!it.agree) add('aAgree','need_agree');
    return bad;
  }
  //  빨간 표시 + 그 칸 아래 빨간 글 (2026-12-22 운영팀 「오류는 그 칸 옆에 빨간 글자로」) — 표의 품목 줄은 품목 이름 칸 아래 · 관람 인원은 인원 칸 바로 아래 · 할인은 할인 단추 아래
  function markErrs(bad){ const F=$('apForm'); F.querySelectorAll('.ap-ferr').forEach(x=>x.remove()); F.querySelectorAll('.bad').forEach(x=>x.classList.remove('bad'));
    bad.forEach(([el, code, text])=>{ if(!el) return; el.classList.add('bad'); const t=text || MSG[code]; if(!t) return;
      const host = el.matches('tr') ? el.querySelector('.ap-tn') : el, ppl = el.querySelector(':scope > .ap-in > .ap-ppl');
      if([...el.querySelectorAll('.ap-ferr')].some(x=>x.textContent===t)) return;
      const m=document.createElement('span'); m.className='ap-ferr'; m.textContent=t;
      const h2 = el.matches('.ap-card') ? el.querySelector(':scope > h2') : null;
      if(ppl) ppl.insertAdjacentElement('afterend', m); else if(h2) h2.insertAdjacentElement('afterend', m); else host.appendChild(m); });
    if(bad.some(([el])=>el===$('fSp'))) spFold(true); }
  //  한 번 막힌 뒤에는 고칠 때마다 빨간 표시를 다시 맞춤 (고친 곳은 사라지고 남은 곳만 · 화면은 옮기지 않음)
  let liveT=0; function liveMark(){ clearTimeout(liveT); liveT=setTimeout(()=>{ if(!tried || $('apWrap').hidden) return; const b=check(collectF()); markErrs(b); if(!b.length) err.textContent=''; }, 200); }
  ['input','change'].forEach(ev=>$('apForm').addEventListener(ev, ()=>{ if(tried) liveMark(); }));
  //  인원 · 수량 칸은 정수만 — 소수점 · 마이너스 · 지수(e) 글자는 처음부터 안 들어감 (붙여 넣은 것은 check 가 막음 · 2026-12-22)
  document.addEventListener('keydown', e=>{ const x=e.target; if(x && x.matches && x.matches('input[type=number]') && !e.ctrlKey && !e.metaKey && ['.', ',', '-', '+', 'e', 'E'].includes(e.key)) e.preventDefault(); }, true);
  // ---------- 보낸 뒤 화면 (2026-12-19 운영팀 「잘 전송되었다 · 담당자가 확인하고 연락줄 거다 · PC 랑 모바일 둘 다」) ----------
  //  신청서 대신 가운데 카드: 접수됨 · 낸 내용 요약(단체명 · 방문일 · 입장 시각 · 인원 · 연락처) · 대표전화
  //  새로고침 · 뒤로 와도 같은 신청을 다시 내지 않게 이 탭(sessionStorage)에 30분 동안 기억해 두고 같은 화면을 다시 보임
  //  일반 링크 = 「다른 신청 보내기」(빈 신청서 · 새 예약) · 예약 전용 링크 = 「내용 고쳐 다시 보내기」(적은 그대로 신청서로 돌아감 · 다시 내면 그 예약에 · 지금 규칙)
  let DONE_LINK = '';   // 일반 신청서로 처음 낸 뒤 보이는 전용 링크 (고쳐 보낸 뒤에도 그대로 보임)
  const DONE_KEY = 'ap_done:' + (TOK || 'a'), DONE_MS = 30*60*1000;   // 일반 신청서는 보낸 뒤 주소가 바뀌므로 그 열쇠의 이름으로 (새로고침하면 그 전용 링크로 열림)
  const doneSum = it => { const tb=(on, v) => on ? (v ? `${v} · 미정` : '미정') : v;
    const ppl = +it.people ? `${it.people}명${+it.stu ? ` (성인 ${it.people-it.stu} · 학생 ${it.stu})` : ''}` : '';
    return [['단체명', it.org], ['방문일', tb(it.dateTbd, it.date ? SY.dateDisp(it.date) : '')], ['입장 시각', tb(it.tinTbd, it.tin)], ['관람 인원', tb(it.peopleTbd, ppl)], ['연락처', it.phone]]
      .filter(([,v])=>v).map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join(''); };
  function showDone(it){ $('apWrap').hidden=true; $('apDone').hidden=false;
    $('apDone').querySelector('h2').textContent = it.edit ? '수정한 내용이 잘 접수되었습니다' : '신청서가 잘 접수되었습니다';
    $('apDoneText').textContent = it.edit ? '담당자가 바뀐 내용을 확인한 뒤 연락드리겠습니다.' : '담당자가 내용을 확인한 뒤 연락드리겠습니다.';
    $('apDoneSum').innerHTML = doneSum(it); $('apDoneSum').hidden = !$('apDoneSum').innerHTML;
    $('apAgain').hidden = !tok; $('apNew').hidden = BYTOK;   // 신청한 내용 수정하기 (고쳐 보낼 열쇠가 있을 때) · 일반 링크는 「다른 신청 보내기」 도
    //  일반 신청서(/a)로 낸 때: 이 고객 전용 링크 + 복사 (2026-12-21 운영팀 「처음에 보낼 때 무조건 다시 수정을 할 수 있도록」)
    { const L=$('apMyLink'), u=it.link || ''; L.hidden=!u; if(u){ $('apMyUrl').textContent=u; $('apMyUrl').href=u; } }
    window.scrollTo(0,0); $('apDone').focus({preventScroll:true}); }
  { let x=null; try{ x=JSON.parse(sessionStorage.getItem(DONE_KEY)||'null'); }catch(_){}
    if(x && x.it && Date.now()-(+x.at||0) < DONE_MS){ DONE_LINK=x.it.link||''; showDone(x.it); } else { try{ sessionStorage.removeItem(DONE_KEY); }catch(_){} } }
  const send=$('apSend'), err=$('apErr'); sendLab();
  //  두 번 눌러도 · 보내는 중에 연결이 끊겨 다시 눌러도 한 번만 (2026-12-22): 보내는 동안은 다시 보내지 않음(sending) · 같은 신청 번호(SID)를 붙여 서버가 이미 받은 것이면 새 예약을 만들지 않음
  //   30초 넘게 답이 없으면 「응답이 늦어지고 있습니다」 — 다시 눌러도 같은 번호라 두 번 접수되지 않음
  const newSid = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), b=>'abcdefghijklmnopqrstuvwxyz0123456789'[b%36]).join('');
  let SID = newSid(), sending = false;
  const late = (p, ms) => Promise.race([p, new Promise((_, no)=>setTimeout(()=>no(Object.assign(new Error('timeout'), {code:'timeout'})), ms))]);
  $('apForm').addEventListener('submit', async e=>{ e.preventDefault(); if(sending) return; err.textContent='';
    const it=collectF(), bad=check(it);
    if(bad.length){ tried=true; markErrs(bad);
      const first=t=>t[2] || MSG[t[1]];
      err.textContent = bad.length>1 ? `빨간 표시 ${bad.length}곳을 확인해 주세요. ${first(bad[0])}` : first(bad[0]);
      bad[0][0].scrollIntoView({block:'center', behavior:'smooth'}); return; }
    markErrs([]);
    const W=warns(it);
    if(W.length) return pop('확인해 주세요', W.map(w=>'• '+w).join('\n'), [{label:'고치기'}, {label:'이대로 보내기', primary:1, fn:()=>sendIt(it)}]);
    sendIt(it); });
  async function sendIt(it){ if(sending) return; sending=true;
    send.disabled=true; send.textContent='보내는 중…';
    try{
      const r=await late(SY.callRaw(tok ? { action:'gdocApply', t:tok, item: it } : { action:'grpApplyAdd', item: it }), 30000);   // 예약 전용 링크 · 고쳐 보내기면 그 예약으로 (2026-12-19)
      if(!r || !r.ok) throw Object.assign(new Error(r && r.error), { code: r && r.error });
      SID=newSid(); tried=false;
      const wasEdit=sentBefore; let link='';
      if(!tok && r.t && /^[a-z0-9]{8}$/.test(r.t)){ tok=r.t; link=myUrl(tok); try{ history.replaceState(null, '', link); }catch(_){} }   // 일반 신청서: 주소를 이 고객 전용 링크로 (새로고침 · 즐겨찾기 = 고쳐 보낼 수 있는 링크)
      else if(DONE_LINK) link=DONE_LINK;
      sentBefore=true; DONE_LINK=link;
      const keep={ edit:wasEdit, org:it.org, phone:it.phone, date:it.date, dateTbd:it.dateTbd, tin:it.tin, tinTbd:it.tinTbd, people:it.people, stu:it.stu, peopleTbd:it.peopleTbd, link };
      try{ sessionStorage.setItem(tok ? 'ap_done:'+tok : DONE_KEY, JSON.stringify({at:Date.now(), it:keep})); }catch(_){}
      if(tok) mineAdd({ t:tok, url: link || (BYTOK ? BASE_URL : myUrl(tok)), at: Date.now(), org: it.org });
      showDone(keep);
    }catch(x){ err.textContent = MSG[x && x.code] || '보내지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요. (다시 눌러도 두 번 접수되지 않습니다)'; }
    finally{ sending=false; send.disabled=false; sendLab(); } }
  //  신청한 내용 수정하기: 적은 그대로 신청서로 돌아감(새로고침해서 비었으면 서버에서 앞서 낸 신청서로 채움) · 다시 내면 그 예약에 「수정」 으로
  $('apAgain').addEventListener('click', async ()=>{ ssSet(DONE_KEY, ''); if(tok) ssSet('ap_done:'+tok, '');
    if(!$('aOrg').value && tok){ $('apAgain').disabled=true; await loadLast(tok); $('apAgain').disabled=false; }
    sentBefore=true; sendLab(); $('apDone').hidden=true; $('apWrap').hidden=false; window.scrollTo(0,0); });
  //  다른 신청 보내기 (일반 링크만): 빈 신청서 · 새 예약
  $('apNew').addEventListener('click', ()=>{ ssSet(DONE_KEY, ''); ssSet(TOK_KEY, ''); if(tok) ssSet('ap_done:'+tok, ''); ssSet('ap_fresh', '1'); location.href=BASE_URL; });   // 처음 연 /a 로 (주소가 전용 링크로 바뀌었으므로 새로고침이 아니라 처음 주소)
  //  전용 링크 복사
  $('apMyCopy').addEventListener('click', async ()=>{ const b=$('apMyCopy'), ok=await SY.copy($('apMyUrl').href);
    b.textContent = ok ? '복사했습니다' : '복사하지 못했습니다'; setTimeout(()=>{ b.textContent='링크 복사'; }, 1800); });
})();
