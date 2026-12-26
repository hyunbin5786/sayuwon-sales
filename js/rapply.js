// 고객 대관 신청서 화면 (rapply.html · 2026-12-26 · 대관고객 응대 문서 허브 ① · 로그인 없이 예약 전용 링크): 대관 프로그램 고르기(기타면 내용) → 서버 gdocApply(대관 예약 = gdRentApply)
// ===== 대관 신청서 =====
//  주소 = 짧은 링크 /r/열쇠(서버가 SY_GD 로 열쇠를 넣어 줌) · rapply.html?t=열쇠 — 열쇠는 그 대관 예약의 안내서 · 서약서 · 사전답사와 같은 것
//  열 때 gdocGet(d:'apply') → 업체명 · 대관일(보이기만) · 고를 프로그램 목록(progs · 서버 RENT_PROGS) · 앞서 낸 신청서(last — 다시 채움) · 직원이 이미 고른 것(cur — 처음 낼 때 미리 체크)
//  낸 뒤 = 단체예약 신청서와 같은 완료 카드 (이 탭에 30분 기억) · 「신청한 내용 수정하기」 = 고른 그대로 돌아가 다시 냄 · 같은 것을 다시 내면 서버가 남기지 않음(same)
(function(){
  const $ = id => document.getElementById(id), esc = SY.esc;
  const TOK = String((window.SY_GD && window.SY_GD.t) || new URLSearchParams(location.search).get('t')||'').toLowerCase();
  const ORG_TEL = '054-383-1278';   // 사유원 대표전화 (rapply.html 안내와 같은 번호)
  const MSG = { bad_link:`링크가 올바르지 않습니다. 받으신 링크를 다시 열거나 사유원 대표전화(${ORG_TEL})로 연락해 주세요.`, busy:'요청이 많아 잠시 받을 수 없습니다. 잠시 후 다시 눌러 주세요.',
    need_progs:'대관 프로그램을 하나 이상 골라 주세요.', need_etc:'「기타」를 고르셨으면 기타 내용을 적어 주세요.',
    timeout:'응답이 늦어지고 있습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.', net:'보내지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.' };
  const telA = s => esc(s).replace(ORG_TEL, `<a href="tel:${ORG_TEL}">${ORG_TEL}</a>`);
  const dayK = s => { const d=new Date(s+'T00:00:00'); return isNaN(d) ? s : `${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일 (${'일월화수목금토'[d.getDay()]})`; };
  let PROGS = [], sentBefore = false, sending = false, tried = false;
  const bad = m => { $('raWrap').hidden=true; const D=$('raDone'); D.hidden=false; D.classList.add('ap-done-bad'); D.querySelector('h2').textContent='링크를 열 수 없습니다';
    $('raDoneText').innerHTML=telA(m); $('raDoneSum').hidden=true; $('raAgain').hidden=true; };
  function paintProgs(sel){ $('raProgs').innerHTML = PROGS.map(p=>`<label class="ra-ck"><input type="checkbox" value="${esc(p)}"${sel.includes(p) ? ' checked' : ''}><span>${esc(p)}</span></label>`).join(''); etcSync(); }
  const picked = () => [...$('raProgs').querySelectorAll('input:checked')].map(c=>c.value);
  const etcSync = () => { $('raEtcWrap').hidden = !picked().includes('기타'); };
  const collect = () => ({ progs:picked(), etc:$('raEtc').value.trim(), hp:$('raHp').value });
  function check(it){ if(!it.progs.length) return 'need_progs'; if(it.progs.includes('기타') && !it.etc) return 'need_etc'; return ''; }
  function mark(code){ $('raProgCard').classList.toggle('bad', code==='need_progs'); $('raEtcWrap').classList.toggle('bad', code==='need_etc'); }
  $('raForm').addEventListener('change', ()=>{ etcSync(); if(tried){ const c=check(collect()); mark(c); $('raErr').textContent = c ? MSG[c] : ''; } });
  $('raForm').addEventListener('input', ()=>{ if(tried){ const c=check(collect()); mark(c); $('raErr').textContent = c ? MSG[c] : ''; } });
  async function load(){
    if(!/^([a-f0-9]{24}|[a-z0-9]{8})$/.test(TOK)){ bad(MSG.bad_link); return; }
    try{ const j=await SY.callRaw({action:'gdocGet', t:TOK, d:'apply'});
      if(!j || !j.ok || !j.rent){ bad(j && j.ok && !j.rent ? MSG.bad_link : (j && j.error==='bad_link' ? MSG.bad_link : MSG.net)); return; }
      const I=j.info||{}; $('raOrg').textContent=I.org||'-'; $('raDate').textContent = I.date ? dayK(I.date) : '미정';
      PROGS = Array.isArray(j.progs) ? j.progs.map(String) : [];
      const last = j.last && Array.isArray(j.last.progs) ? j.last : null; if(last) sentBefore=true;
      paintProgs(last ? last.progs : (Array.isArray(j.cur) ? j.cur : [])); if(last && last.etc) $('raEtc').value=last.etc; etcSync(); sendLab(); }
    catch(_){ bad(MSG.net); } }
  const sendLab = () => { $('raSend').textContent = sentBefore ? '수정한 신청서 보내기' : '신청서 보내기'; };
  const late = (p, ms) => Promise.race([p, new Promise((_, no)=>setTimeout(()=>no(Object.assign(new Error('timeout'), {code:'timeout'})), ms))]);
  const DONE_KEY = 'ra_done:' + TOK, DONE_MS = 30*60*1000;
  const ss = (k, v) => { try{ if(v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); }catch(_){} };
  function showDone(it){ $('raWrap').hidden=true; const D=$('raDone'); D.hidden=false;
    D.querySelector('h2').textContent = it.edit ? '수정한 신청서가 잘 접수되었습니다' : '대관 신청서가 잘 접수되었습니다';
    const rows=[['업체명', $('raOrg').textContent==='-' ? '' : $('raOrg').textContent], ['대관 프로그램', it.progs.join(', ')], ['기타 내용', it.progs.includes('기타') ? it.etc : '']].filter(([,v])=>v);
    $('raDoneSum').innerHTML = rows.map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join(''); $('raDoneSum').hidden = !rows.length;
    window.scrollTo(0,0); D.focus({preventScroll:true}); }
  $('raForm').addEventListener('submit', async e=>{ e.preventDefault(); if(sending) return;
    const it=collect(), c=check(it); tried=true; mark(c); $('raErr').textContent = c ? MSG[c] : ''; if(c) return;
    sending=true; const b=$('raSend'); b.disabled=true; b.textContent='보내는 중…';
    try{ const r=await late(SY.callRaw({action:'gdocApply', t:TOK, item:{progs:it.progs, etc:it.progs.includes('기타') ? it.etc : '', hp:it.hp}}), 30000);
      if(!r || !r.ok) throw Object.assign(new Error(r && r.error), {code:r && r.error});
      const keep={progs:it.progs, etc:it.etc, edit:sentBefore}; sentBefore=true; tried=false;
      ss(DONE_KEY, JSON.stringify({at:Date.now(), it:keep})); showDone(keep); }
    catch(x){ if(x && x.code==='bad_link'){ bad(MSG.bad_link); return; } $('raErr').textContent = MSG[x && x.code] || MSG.net; }
    finally{ sending=false; b.disabled=false; sendLab(); } });
  $('raAgain').addEventListener('click', ()=>{ ss(DONE_KEY, ''); sentBefore=true; sendLab(); if(!PROGS.length) load();
    $('raDone').hidden=true; $('raWrap').hidden=false; window.scrollTo(0,0); });
  { let x=null; try{ x=JSON.parse(sessionStorage.getItem(DONE_KEY)||'null'); }catch(_){}
    if(x && x.it && Date.now()-(+x.at||0) < DONE_MS){ sentBefore=true; load().then(()=>showDone(x.it)); return; } else ss(DONE_KEY, ''); }
  load();
})();
