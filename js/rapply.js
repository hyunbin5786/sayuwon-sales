// 고객 대관 신청서 화면 (rapply.html · 2026-12-26 · 대관고객 응대 문서 허브 ① · 첫 화면 「대관예약 신청서 링크」 · 로그인 없이): 대관고객 응대 예약 내용과 같은 칸 → 서버 gdocApply(gdRentApply · 빈 링크 gdRentFirst)
// ===== 대관 신청서 =====
//  주소 = 짧은 링크 /r/열쇠(서버가 SY_GD 로 열쇠를 넣어 줌) · rapply.html?t=열쇠 — 예약에 묶인 열쇠는 그 대관 예약의 안내서 · 서약서 · 사전답사와 같은 것
//   예약 없이 만든 열쇠(대관고객 응대 첫 화면 「대관예약 신청서 링크」 · 서버 gdocBlank rent:1)는 처음 내면 새 대관 예약(예약상담)이 생기고 그 뒤로는 그 예약의 신청서
//  칸 (2026-12-26 운영팀 「신청서는 예약 내용에 있는 내용을 기반으로」): 업체명* · 담당자 성함* · 연락처* · 이메일 · 대관일(미정) · 예정 인원(미정) · 입장 · 퇴장 시각 · 차량(미정) · 결제 방법(미정) · 대관 프로그램* · 기타 문의
//   차량 · 결제 선택지 = 단체 「예약 신청서 관리」 의 선택지(SY_FORMF.opts · 숨긴 것은 빼고 · 이름은 바꾼 이름) — 품목 자료를 못 받으면 처음 선택지
//  열 때 gdocGet(d:'apply') → pre(지금 예약에 든 값으로 미리 채움) · progs · cur · last(앞서 낸 신청서 — 다시 채움)
//  낸 뒤 = 단체예약 신청서와 같은 완료 카드 (이 탭에 30분 기억) · 「신청한 내용 수정하기」 = 고른 그대로 돌아가 다시 냄 · 같은 것을 다시 내면 서버가 남기지 않음(same)
(function(){
  const $ = id => document.getElementById(id), esc = SY.esc;
  const TOK = String((window.SY_GD && window.SY_GD.t) || new URLSearchParams(location.search).get('t')||'').toLowerCase();
  const ORG_TEL = '054-383-1278';   // 사유원 대표전화 (rapply.html 안내와 같은 번호)
  const MSG = { bad_link:`링크가 올바르지 않습니다. 받으신 링크를 다시 열거나 사유원 대표전화(${ORG_TEL})로 연락해 주세요.`, busy:'요청이 많아 잠시 받을 수 없습니다. 잠시 후 다시 눌러 주세요.',
    need_org:'업체명을 적어 주세요.', need_name:'담당자 성함을 적어 주세요.', need_phone:'연락처를 적어 주세요.',
    need_progs:'대관 프로그램을 하나 이상 골라 주세요.', need_etc:'「기타」를 고르셨으면 기타 내용을 적어 주세요.',
    timeout:'응답이 늦어지고 있습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.', net:'보내지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.' };
  const telA = s => esc(s).replace(ORG_TEL, `<a href="tel:${ORG_TEL}">${ORG_TEL}</a>`);
  const dayK = s => { const d=new Date(s+'T00:00:00'); return isNaN(d) ? s : `${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일 (${'일월화수목금토'[d.getDay()]})`; };
  let PROGS = [], sentBefore = false, sending = false, tried = false;
  const bad = m => { $('raWrap').hidden=true; const D=$('raDone'); D.hidden=false; D.classList.add('ap-done-bad'); D.querySelector('h2').textContent='링크를 열 수 없습니다';
    $('raDoneText').innerHTML=telA(m); $('raDoneSum').hidden=true; $('raAgain').hidden=true; };
  //  칸 준비
  const TS = (v, l) => SY.timeSel(v||'', {label:l, none:'미정'});
  $('raTin').innerHTML = TS('', '입장 시각'); $('raTout').innerHTML = TS('', '퇴장 시각');
  SY.enhanceDates(document);
  { const m=new Date(); m.setFullYear(m.getFullYear()+2); $('raDate').min=SY.ymd(new Date()); $('raDate').max=SY.ymd(m); }
  if(window.SY_CLOSED) SY_CLOSED.load().catch(()=>{});
  //  선택지: [{k, label}] → 값 = k(서버가 아는 이름) · 보이는 글 = label
  const optList = (kind, op) => { try{ return SY_FORMF.opts(kind, op && op[kind]).filter(o=>o.show).map(o=>({k:o.k, label:o.label})); }catch(_){ return (SY_FORMF.ODEF[kind]||[]).filter(d=>!d.h).map(d=>({k:d.k, label:d.k})); } };
  function opts(sel, list){ sel.innerHTML = '<option value="">선택</option>' + list.map(o=>`<option value="${esc(o.k)}">${esc(o.label)}</option>`).join(''); }
  opts($('raVtype'), optList('veh', null)); opts($('raPay'), optList('pay', null));
  const tbd = k => $('tbd_'+k).checked;
  function paintVeh(){ const t=$('raVtype').value; $('raVOne').hidden = t==='혼합'; $('raVMix').hidden = t!=='혼합'; }
  function paintTbd(){ const T={date:['raDate'], people:['raPeople'], veh:['raVtype','raVn','raVbus','raVcar'], pay:['raPay']};
    Object.entries(T).forEach(([k, ids])=>{ const on=tbd(k); ids.forEach(id=>{ const el=$(id); el.disabled=on; if(on) el.value=''; });
      if(k==='date'){ const tx=$('raDate').parentNode.querySelector('.dtxt'); if(tx){ tx.disabled=on; if(on) tx.value=''; } } }); paintVeh(); }
  function paintProgs(sel){ $('raProgs').innerHTML = PROGS.map(p=>`<label class="ra-ck"><input type="checkbox" value="${esc(p)}"${sel.includes(p) ? ' checked' : ''}><span>${esc(p)}</span></label>`).join(''); etcSync(); }
  const picked = () => [...$('raProgs').querySelectorAll('input:checked')].map(c=>c.value);
  const etcSync = () => { $('raEtcWrap').hidden = !picked().includes('기타'); };
  const num = id => String($(id).value||'').replace(/\D/g,'');
  const selLab = id => { const o=$(id).selectedOptions[0]; return o && o.value ? o.textContent : ''; };
  const collect = () => ({ v:2, org:$('raOrg').value.trim(), name:$('raName').value.trim(), phone:SY.telBlank($('raPhone').value) ? '' : $('raPhone').value.trim(), email:$('raEmail').value.trim(),
    date:tbd('date') ? '' : $('raDate').value, dateTbd:tbd('date'), people:tbd('people') ? '' : num('raPeople'), peopleTbd:tbd('people'),
    tin:SY.timeRead($('raTin'))||'', tout:SY.timeRead($('raTout'))||'',
    vtype:tbd('veh') ? '' : $('raVtype').value, vn:num('raVn'), vbus:num('raVbus'), vcar:num('raVcar'), vtbd:tbd('veh'),
    pay:tbd('pay') ? '' : $('raPay').value, payL:tbd('pay') ? '' : selLab('raPay'), ptbd:tbd('pay'),
    progs:picked(), etc:$('raEtc').value.trim(), memo:$('raMemo').value.trim(), hp:$('raHp').value });
  function check(it){ if(!it.org) return 'need_org'; if(!it.name) return 'need_name'; if(String(it.phone).replace(/\D/g,'').length<8) return 'need_phone';
    if(!it.progs.length) return 'need_progs'; if(it.progs.includes('기타') && !it.etc) return 'need_etc'; return ''; }
  const FLD = { need_org:'raOrg', need_name:'raName', need_phone:'raPhone' };
  function mark(code){ Object.values(FLD).forEach(id=>$(id).closest('.ap-f').classList.remove('bad')); if(FLD[code]) $(FLD[code]).closest('.ap-f').classList.add('bad');
    $('raProgCard').classList.toggle('bad', code==='need_progs'); $('raEtcWrap').classList.toggle('bad', code==='need_etc'); }
  const live = () => { if(tried){ const c=check(collect()); mark(c); $('raErr').textContent = c ? MSG[c] : ''; } };
  $('raForm').addEventListener('change', e=>{ if(e.target.id && e.target.id.startsWith('tbd_')) paintTbd(); if(e.target.id==='raVtype') paintVeh(); etcSync(); live(); });
  $('raForm').addEventListener('input', live);
  //  앞서 낸 것(last · v2) 또는 예약에 든 것(pre)으로 칸 채우기
  function fill(d){ const set=(id, v)=>{ if(v) $(id).value=v; };
    set('raOrg', d.org); set('raName', d.name); if(d.phone) $('raPhone').value=SY.fmtPhone(d.phone); set('raEmail', d.email);
    $('tbd_date').checked=!!d.dateTbd && !d.date; if(d.date && d.date>=SY.ymd(new Date())){ $('raDate').value=d.date; $('raDate').dispatchEvent(new Event('change')); }
    $('tbd_people').checked=!!d.peopleTbd && !d.people; set('raPeople', d.people);
    if(d.tin) $('raTin').innerHTML = TS(d.tin, '입장 시각'); if(d.tout) $('raTout').innerHTML = TS(d.tout, '퇴장 시각');
    const veh=String(d.vehicle||''), has = (sel, v) => [...$(sel).options].some(o=>o.value===v);
    $('tbd_veh').checked = veh==='미정' || !!d.vtbd;
    if(d.vtype && has('raVtype', d.vtype)){ $('raVtype').value=d.vtype; set('raVn', d.vn); set('raVbus', d.vbus); set('raVcar', d.vcar); }
    else if(veh && veh!=='미정'){ const bus=(veh.match(/버스\s*(\d+)/)||[])[1], car=(veh.match(/승용\s*(\d+)/)||[])[1];
      if((/혼합/.test(veh) || (bus && car)) && has('raVtype','혼합')){ $('raVtype').value='혼합'; set('raVbus', bus); set('raVcar', car); }
      else { const t=['버스','승용'].find(x=>veh.includes(x)); if(t && has('raVtype', t)){ $('raVtype').value=t; set('raVn', (veh.match(/\d+/)||[])[0]); } } }
    const pay=String(d.pay||''); $('tbd_pay').checked = pay==='미정' || !!d.ptbd; if(pay && pay!=='미정' && has('raPay', pay)) $('raPay').value=pay;
    set('raMemo', d.memo); paintTbd(); }
  async function load(){
    if(!/^([a-f0-9]{24}|[a-z0-9]{8})$/.test(TOK)){ bad(MSG.bad_link); return; }
    try{ const [j, cat]=await Promise.all([SY.callRaw({action:'gdocGet', t:TOK, d:'apply'}), SY.quote ? SY.quote.get().catch(()=>null) : null]);
      if(!j || !j.ok || !j.rent){ bad(j && j.ok && !j.rent ? MSG.bad_link : (j && j.error==='bad_link' ? MSG.bad_link : MSG.net)); return; }
      let op=null; try{ op = cat && cat.data && window.SY_APPLY ? SY_APPLY.cfgOf(cat.data).opt : null; }catch(_){ op=null; }
      if(op){ opts($('raVtype'), optList('veh', op)); opts($('raPay'), optList('pay', op)); }
      PROGS = Array.isArray(j.progs) ? j.progs.map(String) : [];
      const last = j.last && Array.isArray(j.last.progs) ? j.last : null; if(last) sentBefore=true;
      paintProgs(last ? last.progs : (Array.isArray(j.cur) ? j.cur : [])); if(last && last.etc) $('raEtc').value=last.etc;
      fill(last && last.v===2 ? last : (j.pre||{})); etcSync(); sendLab(); }
    catch(_){ bad(MSG.net); } }
  const sendLab = () => { $('raSend').textContent = sentBefore ? '수정한 신청서 보내기' : '신청서 보내기'; };
  const late = (p, ms) => Promise.race([p, new Promise((_, no)=>setTimeout(()=>no(Object.assign(new Error('timeout'), {code:'timeout'})), ms))]);
  const DONE_KEY = 'ra_done:' + TOK, DONE_MS = 30*60*1000;
  const ss = (k, v) => { try{ if(v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); }catch(_){} };
  function vehText(it){ if(it.vtbd) return '미정'; if(it.vtype==='혼합'){ const p=[it.vbus && `버스 ${it.vbus}대`, it.vcar && `승용 ${it.vcar}대`].filter(Boolean); return p.length ? `혼합 (${p.join(' + ')})` : '혼합'; } return it.vtype ? (it.vn ? `${it.vtype} ${it.vn}대` : it.vtype) : ''; }
  function showDone(it){ $('raWrap').hidden=true; const D=$('raDone'); D.hidden=false;
    D.querySelector('h2').textContent = it.edit ? '수정한 신청서가 잘 접수되었습니다' : '대관 신청서가 잘 접수되었습니다';
    const rows=[['업체명', it.org], ['담당자', [it.name, it.phone].filter(Boolean).join(' · ')], ['대관일', it.dateTbd ? '미정' : it.date ? dayK(it.date) : ''], ['예정 인원', it.peopleTbd ? '미정' : it.people ? it.people+'명' : ''],
      ['대관 프로그램', (it.progs||[]).join(', ')], ['기타 내용', (it.progs||[]).includes('기타') ? it.etc : ''], ['차량', vehText(it)], ['결제 방법', it.ptbd ? '미정' : (it.payL || it.pay)]].filter(([,v])=>v);
    $('raDoneSum').innerHTML = rows.map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join(''); $('raDoneSum').hidden = !rows.length;
    window.scrollTo(0,0); D.focus({preventScroll:true}); }
  $('raForm').addEventListener('submit', async e=>{ e.preventDefault(); if(sending) return;
    const it=collect(), c=check(it); tried=true; mark(c); $('raErr').textContent = c ? MSG[c] : ''; if(c){ const f=FLD[c]; if(f) $(f).focus(); return; }
    sending=true; const b=$('raSend'); b.disabled=true; b.textContent='보내는 중…';
    try{ const item={...it, etc:it.progs.includes('기타') ? it.etc : ''};
      const r=await late(SY.callRaw({action:'gdocApply', t:TOK, item}), 30000);
      if(!r || !r.ok) throw Object.assign(new Error(r && r.error), {code:r && r.error});
      const keep={...item, edit:sentBefore}; delete keep.hp; sentBefore=true; tried=false;
      ss(DONE_KEY, JSON.stringify({at:Date.now(), it:keep})); showDone(keep); }
    catch(x){ if(x && x.code==='bad_link'){ bad(MSG.bad_link); return; } $('raErr').textContent = MSG[x && x.code] || MSG.net; }
    finally{ sending=false; b.disabled=false; sendLab(); } });
  $('raAgain').addEventListener('click', ()=>{ ss(DONE_KEY, ''); sentBefore=true; sendLab(); if(!PROGS.length) load();
    $('raDone').hidden=true; $('raWrap').hidden=false; window.scrollTo(0,0); });
  { let x=null; try{ x=JSON.parse(sessionStorage.getItem(DONE_KEY)||'null'); }catch(_){}
    if(x && x.it && Date.now()-(+x.at||0) < DONE_MS){ sentBefore=true; load().then(()=>showDone(x.it)); return; } else ss(DONE_KEY, ''); }
  load();
})();
