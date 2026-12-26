// 고객 사전 답사 신청 화면 (visit.html · 2026-12-19 · 문서 허브 ④ · 로그인 없이 예약 전용 링크): 답사 희망일 · 입장 시각 · 인원 · 신청자 · 연락처 · 요청 사항 → 서버 gdocVisit
// ===== 사전 답사 신청 =====
//  주소 = 짧은 링크 /v/열쇠(서버가 SY_GD 로 열쇠를 넣어 줌) · visit.html?t=열쇠 — 열쇠는 신청서 · 안내서 · 서약서와 같은 그 예약의 것
//  열 때 gdocGet(d:'visit') → 단체명 · 방문일(보이기만) · 그 예약 고객의 이름 · 연락처(빈 칸 미리 채움) · 앞서 낸 사전답사 신청(다시 채움)
//  낸 뒤 = 단체예약 신청서와 같은 완료 카드 (이 탭에 30분 기억 · 새로고침해도 다시 내지 않게) · 「신청한 내용 수정하기」 = 적은 그대로 돌아가 다시 냄
//  서버 규칙(cloudflare/worker.js gdocVisit): 답사 희망일 = 오늘부터 방문일 전날까지 · 입장 시각 09:00 ~ 15:00(2026-12-21 · 앞서 낸 범위 밖 시각은 그대로 받음) · 인원 1 ~ 99 · 예약의 사전답사 칸이 비었을 때 채움(이미 있으면 예약 메모에 · 고객이 앞서 낸 그대로면 새 내용으로 바꿈)
//  다시 열면 「…에 보내 주신 사전 답사 신청이 있습니다」 를 창(#vsPop · 단체예약 신청서 #apPop 모양)으로 한 번 띄움 (2026-12-21 · 예전엔 화면 위 회색 상자)
(function(){
  const $ = id => document.getElementById(id), esc = SY.esc;
  const TOK = String((window.SY_GD && window.SY_GD.t) || new URLSearchParams(location.search).get('t')||'').toLowerCase();
  const ORG_TEL = '054-383-1278';   // 사유원 대표전화 (visit.html 안내와 같은 번호)
  const MSG = { bad_link:`링크가 올바르지 않습니다. 받으신 링크를 다시 열거나 사유원 대표전화(${ORG_TEL})로 연락해 주세요.`, busy:'요청이 많아 잠시 받을 수 없습니다. 잠시 후 다시 눌러 주세요.',
    need_date:'답사 희망일을 골라 주세요.', closed_day:'휴관일입니다. 다른 날을 골라 주세요.', past_date:'지난 날짜입니다. 오늘 이후로 골라 주세요.', far_date:'답사 희망일을 확인해 주세요. (1년 안의 날짜)',
    bad_people:'답사 인원은 1명 이상 정수로 넣어 주세요. (마이너스 · 소수는 넣을 수 없습니다)', big_people:'답사 인원은 99명까지입니다. 더 많으면 대표전화로 문의해 주세요.',
    need_phone:'연락처를 넣어 주세요.', timeout:'응답이 늦어지고 있습니다. 인터넷 연결을 확인하고 다시 눌러 주세요. (다시 눌러도 두 번 접수되지 않습니다)',
    bad_date:'답사 희망일을 확인해 주세요. (오늘 이후)', after_visit:'사전 답사는 방문일 이전에만 가능합니다. 답사 희망일을 확인해 주세요.', bad_time:'입장 시각은 오전 9시부터 오후 3시 사이로 골라 주세요.',
    need_people:'답사 인원을 넣어 주세요. (1 ~ 99명 · 정수만)', need_name:'신청자 성함을 넣어 주세요.', bad_phone:'연락처는 010 으로 시작하는 휴대폰 번호만 넣어 주세요. (예: 010-1234-5678)', need_agree:'개인정보 수집 · 이용에 동의해 주세요.', need_time:'입장 시각을 골라 주세요.', need_memo:'요청 사항을 적어 주세요.',
    net:'보내지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요. (다시 눌러도 두 번 접수되지 않습니다)' };
  let RENT = false;   // 대관 예약에서 연 사전답사 (gdocGet 의 rent)
  let VISIT = '', sentBefore = false, LAST_T = '', LAST_PH = '';   // VISIT = 예약 방문일 (답사는 그 전날까지) · LAST_T = 앞서 낸 입장 시각 (범위 밖이어도 그대로 받음)
  const T_MIN = '09:00', T_MAX = '15:00', tsel = t => SY.timeSel(t, {none:(FLD.tin.req || FLD.tin.tbd) ? '선택' : '미정', label:FLD.tin.label, min:T_MIN, max:T_MAX});
  // ---------- 받을 항목 (단체 화면 「사전답사 신청서 관리」 · 2026-12-23 · js/common/20-form-fields.js SY_FORMF): 칸마다 보이기 · 필수 · 미정 버튼 · 칸 이름 · 안내 글 「?」 · 설정이 없으면 지금 화면 그대로 ----------
  let FLD = SY_FORMF.eff('visit', null);
  // ---------- 안내 글 (2026-12-24 운영팀 · 단체 화면 「사전답사 신청서 관리」 › 안내 글 · SY_FORMF.VTXT) — 위 노란 안내 · 답사 인원을 2명 이상으로 바꾸면 관람료 안내 창(이 화면에서 한 번만 · 보내기는 막지 않음) ----------
  let VT = SY_FORMF.vtxt(null), feeShown = false;
  const vtPaint = () => { $('vsNotice').textContent = VT.notice; $('vsNotice').hidden = $('vsNoticeBr').hidden = !VT.notice; };
  vtPaint();
  const need = k => FLD[k].show && FLD[k].req, shown = k => FLD[k].show, tbd = k => { const c=$('tbd_'+k); return !!(c && FLD[k].tbd && c.checked); };
  const FID = { date:'vDate', tin:'vTin', people:'vPeople', name:'vName', phone:'vPhone', memo:'vMemo' };
  const fOf = k => $(FID[k]).closest('.ap-f');
  function fldPaint(){
    Object.keys(FLD).forEach(k=>{ const F=FLD[k], f=fOf(k); if(!f) return; f.classList.toggle('ap-fhide', !F.show);
      const lab=f.querySelector('.ap-lab > label:not(.ap-tbd)');
      if(lab){ [...lab.childNodes].filter(n=>n.nodeType===3).forEach(n=>n.remove()); lab.insertBefore(document.createTextNode(F.label+(F.req ? ' ' : '')), lab.firstChild);
        const star=lab.querySelector('.ap-req'); if(F.req && !star) lab.insertAdjacentHTML('beforeend', '<b class="ap-req">*</b>'); else if(!F.req && star) star.remove();
        let hb=f.querySelector('.sy-help[data-fh]');
        if(!hb && F.help){ lab.insertAdjacentHTML('afterend', `<button type="button" class="sy-help" data-fh="${k}" aria-label="${esc(F.label)} 안내">?</button>`); hb=f.querySelector('.sy-help[data-fh]'); SY.help(hb, ()=>esc(FLD[k].help).replace(/\n/g, '<br>')); }
        if(hb) hb.hidden = !F.help; }
      const c=$('tbd_'+k); if(c){ c.closest('.ap-tbd').hidden = !F.tbd; if(!F.tbd && c.checked){ c.checked=false; tbdSync(k); } } });
    { const t=SY.timeRead($('vTin').querySelector('.sy-timesel')); $('vTin').innerHTML = tsel(t); tbdSync('tin'); } }
  //  미정을 체크하면 그 칸은 비우고 잠금 (단체예약 신청서와 같게)
  function tbdSync(k){ const on=tbd(k), f=fOf(k); if(!f) return; f.classList.toggle('tbd', on); f.classList.remove('bad');
    f.querySelectorAll('.ap-in :is(input, select, button)').forEach(x=>{ x.disabled=on; }); }
  ['date','tin','people'].forEach(k=>{ const c=$('tbd_'+k); if(c) c.addEventListener('change', ()=>tbdSync(k)); });   // 입장 시각 09:00 ~ 15:00 (2026-12-21 운영팀 · 서버 gdocVisit 와 같게)
  const dayK = ymd => { const x=new Date(ymd+'T00:00:00'); return isNaN(x) ? '' : `${x.getFullYear()}년 ${x.getMonth()+1}월 ${x.getDate()}일 (${'일월화수목금토'[x.getDay()]})`; };
  const atK = s => { const x=new Date(s); return isNaN(x) ? '' : `${SY.dateDisp(SY.ymd(x))} ${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`; };
  $('vTin').innerHTML = tsel('');
  SY.enhanceDates(document);
  //  휴관일 (2026-12-22 운영팀 「휴장일 막아 줘」): 첫 화면 캘린더의 「휴관」(하루 종일) 날은 달력에서 흐리게 막고 손으로 적으면 칸 옆 빨간 글 · 못 받으면 막지 않음 · 앞서 낸 그대로의 날짜는 받음(서버 gdocVisit 와 같게)
  let LAST_D = '';
  SY_CLOSED.load().then(()=>{ if(tried) liveMark(); });
  const sendLab = () => { $('vsSend').textContent = sentBefore ? '수정한 내용 보내기' : '답사 신청 보내기'; };
  const setVal = (id, v, force) => { const el=$(id); if(!el || v==null || v==='') return; if(!force && String(el.value||'').trim()) return; el.value=String(v); el.dispatchEvent(new Event('input', {bubbles:true})); el.dispatchEvent(new Event('change', {bubbles:true})); };
  function fillLast(L){ if(!L) return;
    if(L.date){ LAST_D = String(L.date); $('vDate').dataset.closedok = LAST_D; }
    if(L.date && L.date>=SY.ymd(new Date())) setVal('vDate', L.date, true);
    setVal('vPeople', L.people, true); setVal('vName', L.name, true); setVal('vPhone', L.phone, true); setVal('vMemo', L.memo, true);
    if(L.phone) LAST_PH = String(L.phone);
    if(L.time){ LAST_T = L.time; $('vTin').innerHTML = tsel(L.time); }
    [['date','dateTbd'],['tin','timeTbd'],['people','peopleTbd']].forEach(([k,f])=>{ const c=$('tbd_'+k); if(c && FLD[k].tbd){ c.checked=!!L[f]; tbdSync(k); } }); }
  //  창 하나로 알림(「확인」 하나) · 확인 창(단추 여럿 — 단체예약 신청서 pop 과 같게 · 2026-12-22)
  const POPB = $('vsPopOk').parentNode;
  function pop(msg, title, btns){ const M=$('vsPop'); $('vsPopT').textContent=title || '사전 답사 신청'; $('vsPopMsg').textContent=msg;
    const B = btns || [{label:'확인', primary:1}];
    POPB.innerHTML = B.map((b,i)=>`<button type="button" class="btn${b.primary ? ' primary' : ''}" data-i="${i}"${!btns ? ' id="vsPopOk"' : ''}>${esc(b.label)}</button>`).join('');
    POPB.onclick = e=>{ const b=e.target.closest('button'); if(!b) return; M.hidden=true; const f=B[+b.dataset.i].fn; if(f) f(); };
    M.hidden=false; M.querySelector('.ap-pop').focus({preventScroll:true}); }
  { const M=$('vsPop'), close=()=>{ M.hidden=true; };
    document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !M.hidden){ e.preventDefault(); close(); } }); }

  // ---------- 문의: 대표전화 또는 영업 담당자 (2026-12-19 운영팀 「대표전화 혹은 영업담당자에게 연락을 달라고」 · 서버 gdocGet 의 own = 영업 담당 이름 · 멤버관리 연락처 「A, B」) ----------
  const telA = p => `<a href="tel:${SY.esc(String(p).replace(/[^\d+]/g,''))}">${SY.esc(p)}</a>`;
  function askOwn(o){ const ph=String(o.phone||'').split(/\s*,\s*/).filter(Boolean); if(!o.name || !ph.length) return;
    const h=`궁금하신 점은 사유원 대표전화(${telA(ORG_TEL)}) 또는 영업 담당자 ${SY.esc(o.name)}(${ph.map(telA).join(', ')})에게 연락 주세요.`;
    document.querySelectorAll('.vs-ask').forEach(e=>{ e.innerHTML=h; }); }
  // ---------- 열기 ----------
  const bad = m => { $('vsWrap').hidden=true; const D=$('vsDone'); D.hidden=false; D.classList.add('ap-done-bad'); D.querySelector('h2').textContent='링크를 열 수 없습니다';
    $('vsDoneText').innerHTML=SY.esc(m).replace(ORG_TEL, telA(ORG_TEL)); $('vsDoneSum').hidden=true; $('vsAgain').hidden=true; };
  let sentShown = false;   // 「보내 주신 신청이 있습니다」 창은 열 때 한 번만
  function load(){
    if(!/^([a-f0-9]{24}|[a-z0-9]{8})$/.test(TOK)){ bad(MSG.bad_link); return; }
    SY.callRaw({action:'gdocGet', t:TOK, d:'visit'}).then(j=>{
      if(!j || !j.ok){ if(j && j.error==='bad_link') bad(MSG.bad_link); return; }
      const I=j.info||{}, P=j.pre||{}, st=j.state||{};
      if(j.fld){ FLD=SY_FORMF.eff('visit', j.fld); fldPaint(); }
      if(j.vtxt){ VT=SY_FORMF.vtxt(j.vtxt); vtPaint(); }
      if(j.rent){ RENT=true; const dt=document.querySelectorAll('#vsInfo dt'); if(dt[0]) dt[0].textContent='업체명'; if(dt[1]) dt[1].textContent='대관일'; }   // 대관 예약의 사전답사 (api 105)
      $('vsOrg').textContent = I.org || '-'; VISIT = I.date || ''; $('vsVisit').textContent = VISIT ? dayK(VISIT) : '미정';
      if(VISIT){ const p=$('vDate'), y=new Date(VISIT+'T00:00:00'); y.setDate(y.getDate()-1); p.max=SY.ymd(y); }
      else { const far=new Date(); far.setFullYear(far.getFullYear()+1); $('vDate').max=SY.ymd(far); }   // 방문일 미정이면 1년 안 (check 와 같게 · 달력도 그 밖은 흐리게 · 2026-12-22)
      $('vDate').min = SY.ymd(new Date());
      setVal('vName', P.name); setVal('vPhone', P.phone);
      if(j.own) askOwn(j.own);
      if(st.visit && st.visit.at && !sentShown){ sentShown=true; sentBefore=true; sendLab(); fillLast(j.last);
        if($('vsDone').hidden) pop(`${atK(st.visit.last || st.visit.at)}에 보내 주신 사전 답사 신청이 있습니다. 바뀐 곳을 고쳐 다시 보내 주세요.`); }
    }).catch(()=>{});
  }

  //  답사 인원을 2명 이상으로 바꾸면 관람료 안내 창 — 사람이 바꾼 것만(앞서 낸 신청으로 채울 때는 안 뜸) · 한 번 본 뒤에는 다시 띄우지 않음
  $('vPeople').addEventListener('change', e=>{ if(!e.isTrusted || feeShown || !VT.pop) return; const n=$('vPeople').value.trim();
    if(/^\d+$/.test(n) && +n>=2){ feeShown=true; pop(VT.pop, '관람료 안내'); } });
  //  인원 칸은 정수만 — 소수점 · 마이너스 · 지수(e) 글자는 처음부터 안 들어감 (2026-12-22)
  document.addEventListener('keydown', e=>{ const x=e.target; if(x && x.id==='vPeople' && !e.ctrlKey && !e.metaKey && ['.', ',', '-', '+', 'e', 'E'].includes(e.key)) e.preventDefault(); }, true);
  // ---------- 보내기 ----------
  //  신청 한 번의 번호 — 연결이 끊겨 다시 눌러도 서버가 한 번만 받음 (단체예약 신청서 sid 와 같게 · 2026-12-22)
  const newSid = () => { const a='abcdefghijklmnopqrstuvwxyz0123456789', r=new Uint8Array(9); try{ crypto.getRandomValues(r); }catch(_){ r.forEach((_,i)=>{ r[i]=Math.random()*256; }); } return 'v'+[...r].map(x=>a[x%36]).join(''); };
  let SID = newSid(), tried = false, sending = false;
  function collect(){ const td=tbd('date'), tt=tbd('tin'), tp=tbd('people');
    return { sid:SID, date:td ? '' : $('vDate').value, time:(tt || !shown('tin')) ? '' : SY.timeRead($('vTin').querySelector('.sy-timesel')), people:tp ? '' : ($('vPeople').validity && $('vPeople').validity.badInput) ? '?' : $('vPeople').value.trim(),
    ...(td ? {dateTbd:true} : {}), ...(tt ? {timeTbd:true} : {}), ...(tp ? {peopleTbd:true} : {}),
    name:$('vName').value.trim(), phone:SY.telBlank($('vPhone').value) ? '' : $('vPhone').value.trim(), memo:shown('memo') ? $('vMemo').value.trim() : '', agree:$('vAgree').checked, hp:$('vHp').value }; }
  //  막을 곳 [칸, 코드, 글] — 화면 위에서 아래 순서 (2026-12-22 운영팀 「사전답사도 막아 줘」 · 단체예약 신청서와 같은 기준 — 확실히 틀린 것만 막고 애매한 것은 확인 창 warns)
  function check(it){ const bad=[], add=(id, code)=>bad.push([$(id).closest('.ap-f') || $(id).closest('.ap-agree'), code]), today=SY.ymd(new Date());
    { const far=new Date(); far.setFullYear(far.getFullYear()+1); const max=SY.ymd(far);
      if(!it.date){ if(!it.dateTbd && need('date')) add('vDate','need_date'); } else if(!/^\d{4}-\d{2}-\d{2}$/.test(it.date)) add('vDate','bad_date'); else if(it.date<today) add('vDate','past_date');
      else if(VISIT && it.date>=VISIT) add('vDate','after_visit'); else if(!VISIT && it.date>max) add('vDate','far_date');
      else if(SY_CLOSED.has(it.date) && it.date!==LAST_D) add('vDate','closed_day'); }
    if(it.time && it.time!==LAST_T && (it.time<T_MIN || it.time>T_MAX)) add('vTin','bad_time');
    if(!it.time && !it.timeTbd && need('tin')) add('vTin','need_time');
    if(!it.people){ if(!it.peopleTbd && need('people')) add('vPeople','need_people'); }
    else if(!/^\d+$/.test(it.people) || +it.people<1) add('vPeople','bad_people');   // 정수만 · 0 · 음수 · 소수 막음 (예전엔 「1.5」 → 1)
    else if(+it.people>99) add('vPeople','big_people');
    if(!it.name) add('vName','need_name');
    { const d=it.phone.replace(/\D/g,''); if(!d) add('vPhone','need_phone'); else if(!/^010\d{7,8}$/.test(d) && !(LAST_PH && it.phone===LAST_PH)) add('vPhone','bad_phone'); }   // 010 으로 시작하는 휴대폰 번호만 (2026-12-22 운영팀 「사전답사의 연락처는 010- 으로 시작하는 번호만」) · 앞서 낸 그대로의 번호는 받음
    if(!it.memo && need('memo')) add('vMemo','need_memo');
    if(!it.agree) add('vAgree','need_agree');
    return bad; }
  //  애매한 것은 막지 않고 확인 창 (「고치기」 / 「이대로 보내기」)
  function warns(it){ const W=[], today=SY.ymd(new Date());
    if(it.date===today) W.push('답사 희망일이 오늘입니다. 오늘 답사하시는 것이 맞나요?');
    if(+it.people>10) W.push(`답사 인원이 ${it.people}명입니다. 사전 답사는 무료 1명을 뺀 인원의 관람료를 현장에서 결제하셔야 합니다. 인원이 맞나요?`);
    if(/^\d+$/.test(it.name.replace(/[\s-]/g,''))) W.push('신청자 성함 칸에 숫자만 적혀 있습니다. 성함이 맞나요?');
    return W; }
  //  칸 옆 빨간 글 (단체예약 신청서 markErrs 와 같은 모양 .ap-ferr) · 한 번 막힌 뒤에는 고칠 때마다 다시 맞춤
  function markErrs(bad){ const F=$('vsForm'); F.querySelectorAll('.ap-ferr').forEach(x=>x.remove()); F.querySelectorAll('.bad').forEach(x=>x.classList.remove('bad'));
    bad.forEach(([el, code])=>{ if(!el) return; el.classList.add('bad'); const t=MSG[code]; if(!t) return; const m=document.createElement('span'); m.className='ap-ferr'; m.textContent=t; el.appendChild(m); }); }
  let liveT=0; const liveMark=()=>{ clearTimeout(liveT); liveT=setTimeout(()=>{ if(!tried || $('vsWrap').hidden) return; const b=check(collect()); markErrs(b); if(!b.length) err.textContent=''; }, 200); };
  ['input','change'].forEach(ev=>$('vsForm').addEventListener(ev, ()=>{ if(tried) liveMark(); }));
  const late = (p, ms) => Promise.race([p, new Promise((_, no)=>setTimeout(()=>no(Object.assign(new Error('timeout'), {code:'timeout'})), ms))]);
  const DONE_KEY = 'vs_done:' + TOK, DONE_MS = 30*60*1000;
  const ss = (k, v) => { try{ if(v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); }catch(_){} };
  const doneSum = it => [[RENT ? '업체명' : '단체명', $('vsOrg').textContent==='-' ? '' : $('vsOrg').textContent], ['답사 희망일', it.date ? dayK(it.date) : it.dateTbd ? '미정' : ''], ['입장 시각', it.time || (it.timeTbd ? '미정' : '')], ['답사 인원', +it.people ? it.people+'명' : it.peopleTbd ? '미정' : ''], ['신청자', it.name], ['연락처', it.phone]]
    .filter(([,v])=>v).map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
  function showDone(it){ $('vsWrap').hidden=true; const D=$('vsDone'); D.hidden=false;
    D.querySelector('h2').textContent = it.edit ? '수정한 내용이 잘 접수되었습니다' : '사전 답사 신청이 잘 접수되었습니다';
    $('vsDoneText').textContent = it.edit ? '담당자가 바뀐 내용을 확인한 뒤 연락드리겠습니다.' : '담당자가 내용을 확인한 뒤 연락드리겠습니다.';
    $('vsDoneSum').innerHTML = doneSum(it); $('vsDoneSum').hidden = !$('vsDoneSum').innerHTML;
    window.scrollTo(0,0); D.focus({preventScroll:true}); }
  const err=$('vsErr'), send=$('vsSend');
  $('vsForm').addEventListener('submit', e=>{ e.preventDefault(); if(sending) return; err.textContent='';
    const it=collect(), b=check(it);
    if(b.length){ tried=true; markErrs(b);
      err.textContent = b.length>1 ? `빨간 표시 ${b.length}곳을 확인해 주세요. ${MSG[b[0][1]]}` : MSG[b[0][1]];
      b[0][0].scrollIntoView({block:'center', behavior:'smooth'}); return; }
    markErrs([]);
    const W=warns(it);
    if(W.length) return pop(W.map(w=>'• '+w).join('\n'), '확인해 주세요', [{label:'고치기'}, {label:'이대로 보내기', primary:1, fn:()=>sendIt(it)}]);
    sendIt(it); });
  async function sendIt(it){ if(sending) return; sending=true;   // 보내는 중에는 다시 눌러도 안 감 · 30초 안에 답이 없으면 「다시 눌러 주세요」(같은 sid 라 두 번 받지 않음)
    send.disabled=true; send.textContent='보내는 중…';
    try{ const r=await late(SY.callRaw({action:'gdocVisit', t:TOK, item:it}), 30000);
      if(!r || !r.ok) throw Object.assign(new Error(r && r.error), {code:r && r.error});
      SID=newSid(); tried=false;
      const keep={...it, edit:sentBefore, agree:undefined, hp:undefined, sid:undefined}; sentBefore=true;
      ss(DONE_KEY, JSON.stringify({at:Date.now(), it:keep})); showDone(keep); }
    catch(x){ if(x && x.code==='bad_link'){ bad(MSG.bad_link); return; } err.textContent = MSG[x && x.code] || MSG.net; }
    finally{ sending=false; send.disabled=false; sendLab(); } }
  $('vsAgain').addEventListener('click', ()=>{ ss(DONE_KEY, ''); sentBefore=true; sendLab();
    if(!$('vDate').value) load();
    $('vsDone').hidden=true; $('vsWrap').hidden=false; window.scrollTo(0,0); });
  { let x=null; try{ x=JSON.parse(sessionStorage.getItem(DONE_KEY)||'null'); }catch(_){}
    if(x && x.it && Date.now()-(+x.at||0) < DONE_MS){ sentBefore=true; fillLast(x.it); showDone(x.it); } else ss(DONE_KEY, ''); }
  sendLab(); load();
})();
