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
    bad_date:'답사 희망일을 확인해 주세요. (오늘 이후)', after_visit:'사전 답사는 방문일 이전에만 가능합니다. 답사 희망일을 확인해 주세요.', bad_time:'입장 시각은 오전 9시부터 오후 3시 사이로 골라 주세요.',
    need_people:'답사 인원을 넣어 주세요. (1 ~ 99명 · 정수만)', need_name:'신청자 성함을 넣어 주세요.', bad_phone:'연락처를 확인해 주세요.', need_agree:'개인정보 수집 · 이용에 동의해 주세요.',
    net:'보내지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.' };
  let VISIT = '', sentBefore = false, LAST_T = '';   // VISIT = 예약 방문일 (답사는 그 전날까지) · LAST_T = 앞서 낸 입장 시각 (범위 밖이어도 그대로 받음)
  const T_MIN = '09:00', T_MAX = '15:00', tsel = t => SY.timeSel(t, {none:'미정', label:'입장 시각', min:T_MIN, max:T_MAX});   // 입장 시각 09:00 ~ 15:00 (2026-12-21 운영팀 · 서버 gdocVisit 와 같게)
  const dayK = ymd => { const x=new Date(ymd+'T00:00:00'); return isNaN(x) ? '' : `${x.getFullYear()}년 ${x.getMonth()+1}월 ${x.getDate()}일 (${'일월화수목금토'[x.getDay()]})`; };
  const atK = s => { const x=new Date(s); return isNaN(x) ? '' : `${SY.dateDisp(SY.ymd(x))} ${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`; };
  $('vTin').innerHTML = tsel('');
  SY.enhanceDates(document);
  const sendLab = () => { $('vsSend').textContent = sentBefore ? '수정한 내용 보내기' : '답사 신청 보내기'; };
  const setVal = (id, v, force) => { const el=$(id); if(!el || v==null || v==='') return; if(!force && String(el.value||'').trim()) return; el.value=String(v); el.dispatchEvent(new Event('input', {bubbles:true})); el.dispatchEvent(new Event('change', {bubbles:true})); };
  function fillLast(L){ if(!L) return;
    if(L.date && L.date>=SY.ymd(new Date())) setVal('vDate', L.date, true);
    setVal('vPeople', L.people, true); setVal('vName', L.name, true); setVal('vPhone', L.phone, true); setVal('vMemo', L.memo, true);
    if(L.time){ LAST_T = L.time; $('vTin').innerHTML = tsel(L.time); } }
  function pop(msg){ const M=$('vsPop'); $('vsPopMsg').textContent=msg; M.hidden=false; M.querySelector('.ap-pop').focus({preventScroll:true}); }
  { const M=$('vsPop'), close=()=>{ M.hidden=true; };
    $('vsPopOk').addEventListener('click', close);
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
      $('vsOrg').textContent = I.org || '-'; VISIT = I.date || ''; $('vsVisit').textContent = VISIT ? dayK(VISIT) : '미정';
      if(VISIT){ const p=$('vDate'), y=new Date(VISIT+'T00:00:00'); y.setDate(y.getDate()-1); p.max=SY.ymd(y); }
      $('vDate').min = SY.ymd(new Date());
      setVal('vName', P.name); setVal('vPhone', P.phone);
      if(j.own) askOwn(j.own);
      if(st.visit && st.visit.at && !sentShown){ sentShown=true; sentBefore=true; sendLab(); fillLast(j.last);
        if($('vsDone').hidden) pop(`${atK(st.visit.last || st.visit.at)}에 보내 주신 사전 답사 신청이 있습니다. 바뀐 곳을 고쳐 다시 보내 주세요.`); }
    }).catch(()=>{});
  }

  //  인원 칸은 정수만 — 소수점 · 마이너스 · 지수(e) 글자는 처음부터 안 들어감 (2026-12-22)
  document.addEventListener('keydown', e=>{ const x=e.target; if(x && x.id==='vPeople' && !e.ctrlKey && !e.metaKey && ['.', ',', '-', '+', 'e', 'E'].includes(e.key)) e.preventDefault(); }, true);
  // ---------- 보내기 ----------
  function collect(){ return { date:$('vDate').value, time:SY.timeRead($('vTin').querySelector('.sy-timesel')), people:($('vPeople').validity && $('vPeople').validity.badInput) ? '?' : $('vPeople').value.trim(),
    name:$('vName').value.trim(), phone:SY.telBlank($('vPhone').value) ? '' : $('vPhone').value.trim(), memo:$('vMemo').value.trim(), agree:$('vAgree').checked, hp:$('vHp').value }; }
  function check(it){ const bad=[], add=(id, code)=>bad.push([$(id).closest('.ap-f') || $(id).closest('.ap-agree'), code]);
    if(!it.date || it.date<SY.ymd(new Date())) add('vDate','bad_date'); else if(VISIT && it.date>=VISIT) add('vDate','after_visit');
    if(it.time && it.time!==LAST_T && (it.time<T_MIN || it.time>T_MAX)) add('vTin','bad_time');
    if(!/^\d{1,2}$/.test(it.people) || !(+it.people>=1 && +it.people<=99)) add('vPeople','need_people');   // 정수만 (예전엔 「1.5」 → 1 로 바뀜 · 2026-12-22)
    if(!it.name) add('vName','need_name');
    if(it.phone.replace(/\D/g,'').length<9) add('vPhone','bad_phone');
    if(!it.agree) add('vAgree','need_agree');
    return bad; }
  const DONE_KEY = 'vs_done:' + TOK, DONE_MS = 30*60*1000;
  const ss = (k, v) => { try{ if(v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); }catch(_){} };
  const doneSum = it => [['단체명', $('vsOrg').textContent==='-' ? '' : $('vsOrg').textContent], ['답사 희망일', it.date ? dayK(it.date) : ''], ['입장 시각', it.time], ['답사 인원', +it.people ? it.people+'명' : ''], ['신청자', it.name], ['연락처', it.phone]]
    .filter(([,v])=>v).map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
  function showDone(it){ $('vsWrap').hidden=true; const D=$('vsDone'); D.hidden=false;
    D.querySelector('h2').textContent = it.edit ? '수정한 내용이 잘 접수되었습니다' : '사전 답사 신청이 잘 접수되었습니다';
    $('vsDoneText').textContent = it.edit ? '담당자가 바뀐 내용을 확인한 뒤 연락드리겠습니다.' : '담당자가 내용을 확인한 뒤 연락드리겠습니다.';
    $('vsDoneSum').innerHTML = doneSum(it); $('vsDoneSum').hidden = !$('vsDoneSum').innerHTML;
    window.scrollTo(0,0); D.focus({preventScroll:true}); }
  const err=$('vsErr'), send=$('vsSend');
  $('vsForm').addEventListener('submit', async e=>{ e.preventDefault(); err.textContent='';
    document.querySelectorAll('.bad').forEach(f=>f.classList.remove('bad'));
    const it=collect(), b=check(it);
    if(b.length){ b.forEach(([el])=>el && el.classList.add('bad'));
      err.textContent = b.length>1 ? `빨간 표시 ${b.length}곳을 확인해 주세요. ${MSG[b[0][1]]}` : MSG[b[0][1]];
      b[0][0].scrollIntoView({block:'center', behavior:'smooth'}); return; }
    send.disabled=true; send.textContent='보내는 중…';
    try{ const r=await SY.callRaw({action:'gdocVisit', t:TOK, item:it});
      if(!r || !r.ok) throw Object.assign(new Error(r && r.error), {code:r && r.error});
      const keep={...it, edit:sentBefore, agree:undefined, hp:undefined}; sentBefore=true;
      ss(DONE_KEY, JSON.stringify({at:Date.now(), it:keep})); showDone(keep); }
    catch(x){ if(x && x.code==='bad_link'){ bad(MSG.bad_link); return; } err.textContent = MSG[x && x.code] || MSG.net; }
    finally{ send.disabled=false; sendLab(); } });
  $('vsAgain').addEventListener('click', ()=>{ ss(DONE_KEY, ''); sentBefore=true; sendLab();
    if(!$('vDate').value) load();
    $('vsDone').hidden=true; $('vsWrap').hidden=false; window.scrollTo(0,0); });
  { let x=null; try{ x=JSON.parse(sessionStorage.getItem(DONE_KEY)||'null'); }catch(_){}
    if(x && x.it && Date.now()-(+x.at||0) < DONE_MS){ sentBefore=true; fillLast(x.it); showDone(x.it); } else ss(DONE_KEY, ''); }
  sendLab(); load();
})();
