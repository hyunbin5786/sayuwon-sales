// ▣ js/rentcs.js — 대관고객 응대 화면 (rentcs.html · 2026-12-26 · docs/화면/대관고객-응대.md): 촬영 · 행사 대관 예약 — 1열 기본 · 담당자 · 방문 / 2열 문서 허브 · 예약 메모 · 수정 기록 / 3열 추후 과업
//  대관 예약 한 줄 = calls 통화 구분 「대관응대」(서버 RENT_TYPE) — 단체 화면의 isGroupRec · 서버 GROUP_TYPES 에 없어서 단체예약 목록 · 예약 현황 · 인원 집계 · 단체 자동 알림에 들어가지 않음
//   위 칸(KEYS): org 업체명 · date 대관일 · people 인원 · contact · phone · email 첫 담당자 · tin · tout 입장 · 퇴장 · vehicle 차량 · pay 결제 · owner 영업 담당 · summary 요청 사항
//     memo = 「사전 답사 …」 한 칸(서버 gdocVisit 가 고객 사전답사 신청을 여기에 채움 · ' / ' 로 나뉜 다른 칸은 그대로) · note = 예약 메모 글(서버 noteAdd · 고객 문서가 줄을 더함)
//   history = {kind:'rent', d:{stage 단계, progs 대관 프로그램, progEtc 기타 내용, contacts 둘째부터의 담당자}, h:[수정 기록 {t, by, what}], notes:[예약 메모 {id, t, by, text}]}
//  문서 허브 = 단체와 같은 문서 줄(「단체문서」 · gdocLink 열쇠) · 고객 화면: 대관 신청서 rapply.html(/r/열쇠 · 프로그램 고르기만) · 안내서 · 서약서 gdoc.html · 사전답사 visit.html — 서버가 대관 예약이면 대관 글(kv gdoccfg 의 rguide · rpledge · rvisit) · 단계 · 과업은 바꾸지 않음
//  추후 과업 = 손으로 더하는 「개인업무」 줄(구분 운영 · d.rent = 이 예약 · d.link = rentcs.html?open=id — 나의 할일 · 첫 화면에서 이 예약으로 · 헌법 여덟) · 자동으로 만드는 과업은 없음
//  저장 = put base(연 때의 updated) → 그사이 다른 저장이 있으면 칸마다 합쳐 다시(내가 고친 칸은 내 것 · 나머지는 그쪽) · 삭제 = 사유 + del(지운 표시 · 「삭제된 대관」에서 되살림)
(function(){
  const $ = id => document.getElementById(id), esc = SY.esc;
  const user = SY.user() || {}, me = user.name || '';
  $('me').innerHTML = me ? `👤 <b>${esc(me)}</b>` : '';
  if(!me) $('keyBox').hidden = false;
  const toast = (m, ms=2600) => SY.toast(m, ms);
  const TYPE = '대관응대', STAGES = ['예약상담','가예약','예약확정','예약취소'];
  //  대관 프로그램 (서버 cloudflare/worker.js RENT_PROGS 와 같게 — 고객 대관 신청서가 고르는 것)
  const PROGS = ['드라마 촬영','영화 촬영','화보 촬영','광고 촬영','기업 행사','이벤트(웨딩,돌잔치 등)','기타'];
  const LAB = { org:'업체명', date:'대관일', people:'예정 인원', progs:'대관 프로그램', progEtc:'기타 내용', contacts:'담당자', tin:'입장 시각', tout:'퇴장 시각', vehicle:'차량', pay:'결제', owner:'영업 담당', tour:'사전 답사', summary:'요청 사항', stage:'단계' };
  const js = s => { if(s && typeof s==='object') return s; try{ return JSON.parse(s||'null'); }catch(_){ return null; } };
  const today = () => SY.ymd(new Date());
  const atLab = iso => { const x=new Date(iso||''); return isNaN(x) ? '' : `${SY.atYmd(iso)} ${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`; };
  let items = [], members = [], loaded = false;
  let cur = null, BASE = null, stage = '예약상담', owner = me, tkWho = me ? [me] : [];   // cur = 열린 예약 줄(새 예약은 null) · BASE = 연 때(또는 저장 뒤)의 칸 값
  let ctsN = 1;

  // ---------- 한 줄 읽기 ----------
  const hOf = r => { const h=js(r && r.history); return h && !Array.isArray(h) ? h : {}; };
  const dOf = r => { const d=hOf(r).d; return d && typeof d==='object' ? d : {}; };
  const isRent = r => r && !r.deleted && r.callType===TYPE;
  const memoParts = r => String((r && r.memo) || '').split(/\s+\/\s+/).filter(Boolean);
  const tourOf = r => { const p=memoParts(r).find(x=>x.startsWith('사전 답사 ')); return p ? p.slice(6).trim() : ''; };
  const ctsOf = r => { const d=dOf(r), a=[{name:String(r.contact||''), phone:String(r.phone||''), email:String(r.email||'')}];
    (Array.isArray(d.contacts) ? d.contacts : []).forEach(c=>{ if(c && typeof c==='object') a.push({name:String(c.name||''), phone:String(c.phone||''), email:String(c.email||'')}); });
    return a; };
  const stageOf = r => { const s=String(dOf(r).stage||''); return STAGES.includes(s) ? s : '예약상담'; };
  const progsOf = r => { const p=dOf(r).progs; return Array.isArray(p) ? p.map(String) : []; };
  //  칸 값 모음 (견주기 · 합치기 · 수정 기록) — 줄 → 값
  function snapOf(r){ if(!r) return { org:'', date:'', people:'', progs:[], progEtc:'', contacts:[{name:'', phone:'', email:''}], tin:'', tout:'', vehicle:'', pay:'', owner:me, tour:'', summary:'', stage:'예약상담' };
    const d=dOf(r); return { org:String(r.org||''), date:String(r.date||''), people:String(r.people||''), progs:progsOf(r), progEtc:String(d.progEtc||''), contacts:ctsOf(r),
      tin:SY.timeOk(r.tin)||'', tout:SY.timeOk(r.tout)||'', vehicle:String(r.vehicle||''), pay:String(r.pay||''), owner:String(r.owner||''), tour:tourOf(r), summary:String(r.summary||''), stage:stageOf(r) }; }
  //  화면 → 값
  function formSnap(){
    const cts=[...$('cts').querySelectorAll('.rc-ct')].map(row=>{ const v=s=>row.querySelector(s).value.trim(); const ph=v('[data-c="phone"]'); return {name:v('[data-c="name"]'), phone:SY.telBlank(ph) ? '' : ph, email:v('[data-c="email"]')}; });
    while(cts.length>1 && !cts[cts.length-1].name && !cts[cts.length-1].phone && !cts[cts.length-1].email) cts.pop();
    return { org:$('f_org').value.trim(), date:$('f_date').value, people:String($('f_people').value||'').replace(/[^\d]/g,''), progs:PROGS.filter(p=>$('progs').querySelector(`input[value="${CSS.escape(p)}"]`).checked),
      progEtc:$('f_progEtc').value.trim(), contacts:cts.length ? cts : [{name:'', phone:'', email:''}], tin:SY.timeRead($('f_tin').querySelector('.sy-timesel')), tout:SY.timeRead($('f_tout').querySelector('.sy-timesel')),
      vehicle:$('f_vehicle').value.trim(), pay:$('f_pay').value.trim(), owner, tour:$('f_tour').value.trim(), summary:$('f_summary').value.trim(), stage }; }
  //  값 → 저장할 줄 (r = 바탕 줄 · 메모 · 수정 기록은 그 줄의 것)
  function itemOf(S, r, what){
    const now=new Date().toISOString(), h=hOf(r), d={...dOf(r)}, c0=S.contacts[0]||{};
    d.stage=S.stage; d.progs=S.progs.slice(); if(S.progEtc) d.progEtc=S.progEtc; else delete d.progEtc;
    const more=S.contacts.slice(1); if(more.length) d.contacts=more; else delete d.contacts;
    const parts=memoParts(r).filter(p=>!p.startsWith('사전 답사 ')); if(S.tour) parts.push('사전 답사 '+S.tour.replace(/\s*\n\s*/g, ' '));
    const log=(Array.isArray(h.h) ? h.h : []).concat(what ? [{t:now, by:me, what}] : []).slice(-200);
    return { id:r ? r.id : SY.newId('', 5), callType:TYPE, saved:(r && r.saved) || now, takenBy:(r && r.takenBy) || me, org:S.org, date:S.date, people:S.people,
      contact:c0.name||'', phone:c0.phone||'', email:c0.email||'', tin:S.tin, tout:S.tout, vehicle:S.vehicle, pay:S.pay, owner:S.owner, summary:S.summary,
      memo:parts.join(' / '), note:String((r && r.note) || ''), history:JSON.stringify({...h, kind:'rent', d, h:log, notes:Array.isArray(h.notes) ? h.notes : []}) }; }
  const same = (a, b) => JSON.stringify(a)===JSON.stringify(b);
  const changed = (A, B) => Object.keys(LAB).filter(k=>!same(A[k], B[k]));

  // ---------- 받기 ----------
  async function load(){
    try{ const j=await SY.list(); items=SY.live.apply(j.items||[]); loaded=true; $('keyBox').hidden=true; }
    catch(e){ if(!loaded) toast(e.code==='bad_key' ? SY.authFail() : '불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.'); return; }
    refresh(); openFromUrl(); }
  SY.listCached().then(c=>{ if(c && !loaded){ items=c; refresh(); openFromUrl(); } }).catch(()=>{});
  SY.call({action:'members'}).then(j=>{ members=(j.members||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean); paintOwner(); paintTkWho(); }).catch(()=>{});
  SY.live.on(m=>{ const id = m.t==='del' ? m.id : (m.item||{}).id; if(!id) return; const i=items.findIndex(x=>x.id===id);
    if(m.t==='del'){ if(i>=0) items.splice(i,1); } else if(i>=0) items[i]={...items[i], ...m.item}; else items.push(m.item);
    refresh(); });
  SY.live.onRev(()=>load());
  setInterval(()=>{ if(document.visibilityState==='visible') load(); }, 30e3);
  window.addEventListener('focus', ()=>load());
  let opened = false;
  function openFromUrl(){ if(opened) return; const id=new URLSearchParams(location.search).get('open'); if(!id){ opened=true; return; }
    const r=items.find(x=>x.id===id); if(!r){ if(loaded){ opened=true; toast('그 대관 예약을 찾을 수 없습니다'); } return; }
    opened=true; if(isRent(r)) openRec(r); }
  //  다시 받으면: 열린 예약이 바뀌었는데 내가 고친 것이 없으면 새 값으로 · 고친 것이 있으면 저장할 때 합침
  function refresh(){
    if(cur){ const r=items.find(x=>x.id===cur.id);
      if(!r || r.deleted){ if(r && r.deleted){ toast('다른 사람이 이 대관 예약을 삭제했습니다'); newRec(); } }
      else if(String(r.updated||'')!==String(cur.updated||'') && !same(formSnap(), BASE)){ /* 고치는 중 — cur(바탕)는 그대로 두고 저장할 때 칸마다 합침 · 메모 · 기록 · 문서는 새 줄(live)로 */ }
      else if(String(r.updated||'')!==String(cur.updated||'')){ cur=r; fillForm(r); } }
    paintSide(); if(!$('listModal').hidden) paintList(); if(!$('docModal').hidden && docK) paintDoc(); }
  const live = () => cur ? (items.find(x=>x.id===cur.id && !x.deleted) || cur) : null;

  // ---------- 1열: 예약 내용 ----------
  $('progs').innerHTML = PROGS.map(p=>`<label class="rc-chip"><input type="checkbox" value="${esc(p)}"><span>${esc(p)}</span></label>`).join('');
  SY.dateBox($('f_date')); SY.dateBox($('tkDue'));
  function ctRow(c, i){ return `<div class="rc-ct" data-i="${i}"><input data-c="name" maxlength="30" placeholder="이름" aria-label="담당자 이름" value="${esc(c.name)}" data-ime="ko"><input data-c="phone" type="tel" data-tel maxlength="14" placeholder="연락처" aria-label="담당자 연락처" value="${esc(c.phone)}"><input data-c="email" type="email" maxlength="100" placeholder="이메일" aria-label="담당자 이메일" value="${esc(c.email)}">${i ? `<button type="button" class="ic-btn rc-ctx" data-ctx title="이 담당자 빼기" aria-label="이 담당자 빼기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>` : '<span class="rc-ctsp"></span>'}</div>`; }
  function paintCts(list){ $('cts').innerHTML = list.map(ctRow).join(''); ctsN=list.length; }
  function paintStage(){ $('stageSeg').querySelectorAll('[data-st]').forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.st===stage))); }
  function paintOwner(){ $('ownerBox').innerHTML = SY.whoBtn({names:members.length ? members : [owner].filter(Boolean), sel:owner ? [owner] : [], one:1, cls:'sy-sel rc-who', attrs:'data-who="owner"', def:'담당 없음', what:'', title:'영업 담당'}); }
  function paintEtc(){ $('etcWrap').hidden = !$('progs').querySelector('input[value="기타"]').checked; }
  function fillForm(r){ const S=snapOf(r);
    $('f_org').value=S.org; $('f_date').value=S.date; $('f_date').dispatchEvent(new Event('change')); $('f_people').value=S.people;
    $('progs').querySelectorAll('input').forEach(c=>{ c.checked=S.progs.includes(c.value); }); $('f_progEtc').value=S.progEtc; paintEtc();
    paintCts(S.contacts);
    $('f_tin').innerHTML=SY.timeSel(S.tin, {label:'입장 시각', none:'미정'}); $('f_tout').innerHTML=SY.timeSel(S.tout, {label:'퇴장 시각', none:'미정'});
    $('f_vehicle').value=S.vehicle; $('f_pay').value=S.pay; $('f_tour').value=S.tour; $('f_summary').value=S.summary;
    owner=S.owner; paintOwner(); stage=S.stage; paintStage();
    BASE=S; dirty(); }
  function openRec(r){ cur=r; fillForm(r); $('formTitle').textContent = r.org || '대관 예약'; $('delBtn').hidden=false;
    history.replaceState(null, '', location.pathname+'?open='+encodeURIComponent(r.id)); paintSide(); }
  function newRec(first){ cur=null; fillForm(null); $('formTitle').textContent='새 대관 예약'; $('delBtn').hidden=true; if(!first){ history.replaceState(null, '', location.pathname); $('f_org').focus(); } paintSide(); }
  const dirty = () => { const ch=!same(formSnap(), BASE); $('saveBtn').classList.toggle('dirty', ch); return ch; };
  $('form').addEventListener('input', ()=>dirty());
  $('form').addEventListener('change', e=>{ if(e.target.closest('#progs')) paintEtc(); dirty(); });
  $('form').addEventListener('submit', e=>e.preventDefault());
  $('stageSeg').addEventListener('click', e=>{ const b=e.target.closest('[data-st]'); if(!b) return; stage=b.dataset.st; paintStage(); dirty(); });
  $('ctAdd').addEventListener('click', ()=>{ $('cts').insertAdjacentHTML('beforeend', ctRow({name:'', phone:'', email:''}, ctsN++)); $('cts').lastElementChild.querySelector('input').focus(); dirty(); });
  $('cts').addEventListener('click', e=>{ const x=e.target.closest('[data-ctx]'); if(!x) return; x.closest('.rc-ct').remove(); dirty(); });
  document.addEventListener('sy-who', e=>{ const ds=(e.detail||{}).ds||{};
    if(ds.who==='owner'){ owner=(e.detail.list||[])[0]||''; paintOwner(); dirty(); }
    if(ds.who==='task'){ tkWho=SY.names(e.detail.list||[]); paintTkWho(); } });

  // ---------- 저장 ----------
  let saving=false;
  async function save(){
    if(saving) return; const S=formSnap();
    if(!S.org){ toast('업체명을 넣어 주세요'); $('f_org').focus(); return; }
    if(cur && same(S, BASE)) return;
    saving=true; $('saveBtn').disabled=true;
    try{ let base=cur, mine=S, what = cur ? changed(S, BASE).map(k=>k==='stage' ? `단계 ${BASE.stage} → ${S.stage}` : LAB[k]).join(' · ') : '새 대관 예약';
      if(cur && what && !what.startsWith('단계')) what = '고침: ' + what;
      for(let n=0; n<4; n++){
        const it=itemOf(mine, base, what), res=await SY.call({action:'put', item:it, base:base ? String(base.updated||'') : ''});
        if(res && res.conflict==='deleted'){ toast('다른 사람이 이 대관 예약을 삭제했습니다. 「삭제된 대관」에서 되살릴 수 있습니다'); return; }
        if(res && res.conflict && res.item){ const theirs=res.item, T=snapOf(theirs), B=BASE||snapOf(null);   // 그사이 다른 저장 — 내가 고친 칸만 내 것
          const M={}; Object.keys(LAB).forEach(k=>{ M[k] = !same(mine[k], B[k]) ? mine[k] : T[k]; }); mine=M; base=theirs; continue; }
        const saved={...it, updated:(res && res.updated) || it.updated || ''}; if(SY.live) SY.live.post({t:'put', item:saved});
        const i=items.findIndex(x=>x.id===saved.id); if(i>=0) items[i]=saved; else items.push(saved);
        openRec(saved); toast(n ? '다른 사람이 그사이 고친 칸과 합쳐 저장했습니다' : '저장했습니다'); return; }
      toast('저장하지 못했습니다. 잠시 뒤 다시 눌러 주세요'); }
    catch(e){ toast(e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+(e.code||e.message)); }
    finally{ saving=false; $('saveBtn').disabled=false; } }
  $('saveBtn').addEventListener('click', save);
  document.addEventListener('keydown', e=>{ if((e.ctrlKey||e.metaKey) && e.key==='s' && $('listModal').hidden){ e.preventDefault(); save(); } });
  //  새 대관 — 적던 것이 있으면 묻고
  const leave = go => { if(dirty()) SY.ask('저장하지 않은 내용이 있습니다. 버리고 넘어갈까요?', go, '버리기'); else go(); };
  $('newBtn').addEventListener('click', ()=>leave(()=>newRec()));
  window.addEventListener('beforeunload', e=>{ if(BASE && dirty()){ e.preventDefault(); e.returnValue=''; } });

  // ---------- 삭제 (사유 · 지운 표시) ----------
  $('delBtn').addEventListener('click', ()=>{ if(!cur) return; $('delWhy').value=''; $('delErr').textContent=''; $('delModal').hidden=false; $('delWhy').focus(); });
  $('delOk').addEventListener('click', async ()=>{ const why=$('delWhy').value.trim(); if(!why){ $('delErr').textContent='삭제 사유를 넣어 주세요'; $('delWhy').focus(); return; }
    const r=live(); if(!r) return; const b=$('delOk'); b.disabled=true;
    try{ const it=itemOf(snapOf(r), r, '삭제 · 사유: '+why); const res=await SY.call({action:'put', item:it, base:String(r.updated||'')});
      if(res && res.conflict){ toast('그사이 다른 사람이 고쳤습니다. 다시 확인한 뒤 삭제해 주세요'); return; }
      await SY.call({action:'del', id:r.id}); if(SY.live) SY.live.post({t:'del', id:r.id});
      items=items.filter(x=>x.id!==r.id); $('delModal').hidden=true; newRec(); toast('삭제했습니다 · 「대관 예약 목록」 › 「삭제된 대관」에서 되살릴 수 있습니다'); }
    catch(e){ toast(e.code==='bad_key' ? SY.authFail() : '삭제하지 못했습니다'); }
    finally{ b.disabled=false; } });

  // ---------- 2열 · 3열 ----------
  function paintSide(){ paintHub(); paintNotes(); paintHist(); paintTasks(); }
  //  문서 상태 (문서 줄 「단체문서」 — 서버가 고객이 낸 것을 적음)
  function docState(id){ if(!id) return null; const L=items.filter(r=>!r.deleted && r.callType==='단체문서').map(r=>({r, h:hOf(r)})).filter(x=>x.h.kind==='groupDocs' && x.h.gid===id)
      .sort((a,b)=>String(a.r.saved||'').localeCompare(String(b.r.saved||'')));
    if(!L.length) return TOKS[id] ? {tok:TOKS[id]} : null;
    const lastOf = k => L.map(x=>x.h[k]).filter(v=>v && v.at).sort((a,b)=>String(a.last||a.at).localeCompare(String(b.last||b.at))).pop() || null;
    return { tok:String(L[0].r.id).slice(2), apply:lastOf('apply'), guide:lastOf('guide'), pledge:lastOf('pledge'), visit:lastOf('visit') }; }
  const TOKS = {};
  const DOC = { apply:['대관 신청서','미제출','제출됨'], guide:['대관 안내서','미열람','열람 완료'], pledge:['대관 서약서','미서명','서명 완료'], visit:['사전답사','미신청','신청됨'] };
  const docAt = (st, k) => { const v=st && st[k]; return v ? String(k==='visit' ? (v.last||v.at) : v.at) : ''; };
  function paintHub(){ const st=cur ? docState(cur.id) : null;
    $('hub').querySelectorAll('[data-doc]').forEach(b=>{ const k=b.dataset.doc, at=docAt(st, k); b.classList.toggle('on', !!at);
      b.querySelector('[data-dst]').textContent = at ? `${DOC[k][2]} · ${atLab(at).slice(5)}` : DOC[k][1]; }); }
  //  예약 메모 (서버 noteAdd · 고객 문서가 더한 줄도)
  function paintNotes(){ const h=cur ? hOf(live()) : {}, L=(Array.isArray(h.notes) ? h.notes : []).slice().reverse();
    $('notes').innerHTML = !cur ? '<li class="rc-empty">저장한 뒤 메모를 남길 수 있습니다</li>' : L.length ? L.map(n=>`<li><div class="rc-nmeta">${esc(atLab(n.t))}${n.by ? ' · '+esc(n.by) : ''}</div><div class="rc-ntext">${esc(n.text||'')}</div></li>`).join('') : '<li class="rc-empty">메모가 없습니다</li>';
    $('memoIn').disabled = $('memoBtn').disabled = !cur; }
  $('memoBtn').addEventListener('click', async ()=>{ const t=$('memoIn').value.trim(); if(!cur || !t) return; const b=$('memoBtn'); b.disabled=true;
    try{ const r=await SY.call({action:'noteAdd', id:cur.id, text:t}); if(r && r.skipped==='same'){ toast('같은 메모가 이미 있습니다'); return; }
      $('memoIn').value=''; await load(); toast('메모를 남겼습니다'); }
    catch(e){ toast(e.code==='bad_key' ? SY.authFail() : '남기지 못했습니다'); }
    finally{ b.disabled=!cur; } });
  function paintHist(){ const H=cur ? hOf(live()).h : null, L=Array.isArray(H) ? H.slice().reverse() : [];
    $('hist').innerHTML = L.length ? L.map(x=>`<li><span class="rc-hmeta">${esc(atLab(x.t))} · ${esc(x.by||'')}</span> ${esc(x.what||'')}</li>`).join('') : '<li class="rc-empty">기록이 없습니다</li>'; }

  // ---------- 문서 창 ----------
  let docK='';
  async function tok(){ if(!cur) return ''; const st=docState(cur.id); if(st && st.tok) return st.tok;
    const j=await SY.call({action:'gdocLink', gid:cur.id}); if(j && j.t){ TOKS[cur.id]=j.t; load(); } return (j && j.t) || ''; }
  var GO='', GOV=0, APIV=0;
  if(!SY_MOCK_ON){ const o=`https://${SY_HOST.name==='sayuwon-api-test' ? 'go-test' : 'go'}.${SY_HOST.sub}.workers.dev`;
    fetch(o+'/').then(r=>r.json()).then(j=>{ if(j && j.ok && j.app==='sayuwon-go'){ GO=o; GOV=+j.v||1; } }).catch(()=>{});
    fetch(new URL(SY.API_URL).origin+'/').then(r=>r.json()).then(j=>{ APIV=(j && +j.api) || 0; }).catch(()=>{}); }
  const site = (k, t, staff) => new URL(k==='apply' ? `rapply.html?t=${t}` : k==='visit' ? `visit.html?t=${t}` : `gdoc.html?d=${k}&t=${t}${staff ? '&v=1' : ''}`, location.href).href;
  //  고객 링크 = 짧은 링크(/r · /g · /p · /v + 열쇠) — 링크 서버 v 6 · 큰 서버 api 105 부터 /r · 아니면 사이트 주소
  const url = (k, t) => { if(SY_MOCK_ON) return site(k, t);
    const api=new URL(SY.API_URL).origin, key={apply:'r', guide:'g', pledge:'p', visit:'v'}[k];
    const base = k==='apply' ? (GO && GOV>=6 ? GO : APIV>=105 ? api : '') : k==='visit' ? (GO && GOV>=4 ? GO : APIV>=79 ? api : '') : (GO || api);
    return base ? `${base}/${key}/${t}` : site(k, t); };
  function openDoc(k){ docK=k; $('docModal').hidden=false; paintDoc(); $('docModal').querySelector('[role=dialog]').focus(); }
  function paintDoc(){ const k=docK, st=cur ? docState(cur.id) : null, at=docAt(st, k), v=st && st[k];
    $('docTitle').textContent=DOC[k][0]; $('docSt').textContent = at ? `${DOC[k][2]} · ${atLab(at)}` : DOC[k][1]; $('docSt').classList.toggle('on', !!at);
    $('docTools').innerHTML = cur ? `<button type="button" class="btn primary" id="docCopy">고객 링크 복사</button>${k==='guide' || k==='pledge' ? SY.openIcon('id="docGo"', {label:`${DOC[k][0]} 보기 (고객 화면 · 새 창)`}) : ''}` : '';
    const row = (l, x) => x ? `<dt>${esc(l)}</dt><dd>${esc(x)}</dd>` : '';
    let body='';
    if(!cur) body='<p class="rc-empty">대관 예약을 저장한 뒤 고객 링크를 보낼 수 있습니다</p>';
    else if(k==='apply') body = v && v.d ? `<dl class="rc-dl">${row('낸 때', atLab(v.at))}${row('낸 횟수', v.n>1 ? v.n+'번' : '')}${row('대관 프로그램', (v.d.progs||[]).join(', '))}${row('기타 내용', v.d.etc)}</dl>` : '<p class="rc-empty">아직 낸 신청서가 없습니다</p>';
    else if(k==='guide') body = v ? `<dl class="rc-dl">${row('열람 완료', atLab(v.at))}</dl>` : '<p class="rc-empty">아직 고객이 안내서를 다 읽지 않았습니다</p>';
    else if(k==='pledge') body = v ? `<dl class="rc-dl">${row('서명한 때', atLab(v.at))}${row('서명자', v.name)}${row('서약일', v.date)}</dl><div class="rc-sig" id="docSig"></div>` : '<p class="rc-empty">아직 서명하지 않았습니다</p>';
    else if(k==='visit'){ const d=v && v.d; body = d ? `<dl class="rc-dl">${row('신청한 때', atLab(v.last||v.at))}${row('답사 희망일', d.date ? SY.dateDisp(d.date) : d.dateTbd ? '미정' : '')}${row('입장 시각', d.time || (d.timeTbd ? '미정' : ''))}${row('답사 인원', d.people ? d.people+'명' : d.peopleTbd ? '미정' : '')}${row('신청자', d.name)}${row('연락처', d.phone)}${row('요청 사항', d.memo)}${row('바뀐 점', (v.chg||[]).join('\n'))}</dl>` : '<p class="rc-empty">아직 사전답사 신청이 없습니다</p>'; }
    $('docBody').innerHTML=body;
    if(k==='pledge' && v && st.tok) SY.call({action:'gdocGet', t:st.tok, d:'pledge'}).then(j=>{ const b=$('docSig'); if(b && j && /^data:image\//.test(String(j.sig||''))) b.innerHTML=`<img src="${esc(j.sig)}" alt="서명">`; }).catch(()=>{}); }
  $('hub').addEventListener('click', e=>{ const b=e.target.closest('[data-doc]'); if(b) openDoc(b.dataset.doc); });
  $('docModal').addEventListener('click', async e=>{
    if(e.target.closest('#docCopy')){ const b=e.target.closest('#docCopy'); b.disabled=true;
      try{ const t=await tok(); if(!t) throw new Error('no_tok'); const ok=await SY.copy(url(docK, t)); toast(ok ? `${DOC[docK][0]} 고객 링크를 복사했습니다` : '복사하지 못했습니다'); }
      catch(x){ toast(x.code==='bad_key' ? SY.authFail() : '링크를 만들지 못했습니다'); } finally{ b.disabled=false; } return; }
    if(e.target.closest('#docGo')){ const w=window.open('about:blank', '_blank'); try{ const t=await tok(); const u=site(docK, t, true); if(w) w.location.href=u; else window.open(u, '_blank'); }catch(_){ if(w) w.close(); toast('열지 못했습니다'); } } });

  // ---------- 추후 과업 (손으로만 · 「개인업무」 줄 · 이 예약으로 이어짐) ----------
  const taskD = r => { const h=hOf(r); return h.kind==='task' && h.d ? h.d : null; };
  const tasksOf = id => items.filter(r=>!r.deleted && r.callType==='개인업무' && (taskD(r)||{}).rent===id).map(r=>({r, d:taskD(r)}))
    .sort((a,b)=>(+!!a.d.done - +!!b.d.done) || String(a.d.due||'9').localeCompare(String(b.d.due||'9')) || String(a.r.saved||'').localeCompare(String(b.r.saved||'')));
  const isDone = d => !!(d.done && d.done[d.due||''] );
  function paintTkWho(){ $('tkWho').innerHTML = SY.whoBtn({names:members.length ? members : tkWho, sel:tkWho, cls:'sy-sel', attrs:'data-who="task"', def:'담당 없음', title:'과업 담당'}); }
  function paintTasks(){ $('taskAdd').querySelectorAll('input,button').forEach(x=>{ x.disabled=!cur; });
    if(!cur){ $('tasks').innerHTML='<li class="rc-empty">저장한 뒤 과업을 더할 수 있습니다</li>'; return; }
    const L=tasksOf(cur.id).sort((a,b)=>(+isDone(a.d) - +isDone(b.d)) || String(a.d.due||'9').localeCompare(String(b.d.due||'9')));
    $('tasks').innerHTML = L.length ? L.map(({r, d})=>{ const ok=isDone(d), late=!ok && d.due && d.due<today(), who=SY.ownersOf ? SY.ownersOf(d, r) : SY.names(d.owners||d.owner);
      return `<li class="rc-task${ok ? ' done' : ''}"><label class="rc-tkck"><input type="checkbox" data-tdone="${esc(r.id)}"${ok ? ' checked' : ''} aria-label="${esc(d.title)} 완료"><span class="rc-tkt">${esc(d.title)}</span></label>
        <span class="rc-tkm${late ? ' late' : ''}">${d.due ? esc(SY.dateDisp(d.due)) : ''}${who.length ? ' · '+esc(who.join(', ')) : ''}${ok && d.done[d.due||''].by ? ' · 완료 '+esc(d.done[d.due||''].by) : ''}</span>
        <button type="button" class="ic-btn rc-tkdel" data-tdel="${esc(r.id)}" title="과업 삭제" aria-label="과업 삭제"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button></li>`; }).join('') : '<li class="rc-empty">과업이 없습니다</li>'; }
  $('taskAdd').addEventListener('submit', async e=>{ e.preventDefault(); if(!cur) return;
    const title=$('tkTitle').value.trim(); if(!title){ $('tkTitle').focus(); return; }
    const who=tkWho.length ? tkWho : [me], due=$('tkDue').value || today(), now=new Date().toISOString(), org=cur.org||'대관';
    const d={title, repeat:'none', due, memo:'', subs:[], list:'운영', rent:cur.id, link:{href:'rentcs.html?open='+encodeURIComponent(cur.id), src:'대관 · '+org}}; SY.setOwners(d, who);
    const it={id:SY.newId('', 5), callType:'개인업무', saved:now, takenBy:me, owner:d.owner, summary:`${title} · ${org}`.slice(0,120), history:JSON.stringify({kind:'task', d, log:[{at:now, by:me, what:'추가 (대관고객 응대 · '+org+')'}]})};
    const b=$('tkAddBtn'); b.disabled=true;
    try{ const res=await SY.call({action:'put', item:it}); const s={...it, updated:(res && res.updated)||''}; if(SY.live) SY.live.post({t:'put', item:s}); items.push(s);
      $('tkTitle').value=''; $('tkDue').value=''; $('tkDue').dispatchEvent(new Event('change')); paintTasks(); toast(`「${title}」 과업을 더했습니다`); }
    catch(x){ toast(x.code==='bad_key' ? SY.authFail() : '더하지 못했습니다'); }
    finally{ b.disabled=false; } });
  async function taskPut(r, d, what){ const now=new Date().toISOString(), h=hOf(r), log=(Array.isArray(h.log) ? h.log : []).concat([{at:now, by:me, what}]).slice(-60);
    const it={...r, history:JSON.stringify({...h, kind:'task', d, log})}; delete it.updated;
    const res=await SY.call({action:'put', item:it, base:String(r.updated||'')}); if(res && res.conflict){ await load(); throw Object.assign(new Error('conflict'), {code:'conflict'}); }
    const s={...it, updated:(res && res.updated)||''}; if(SY.live) SY.live.post({t:'put', item:s}); const i=items.findIndex(x=>x.id===s.id); if(i>=0) items[i]=s; paintTasks(); }
  $('tasks').addEventListener('change', async e=>{ const c=e.target.closest('[data-tdone]'); if(!c) return; const r=items.find(x=>x.id===c.dataset.tdone), d0=r && taskD(r); if(!d0) return;
    const d={...d0, done:{...(d0.done||{})}}, k=d.due||''; if(c.checked) d.done[k]={at:new Date().toISOString(), by:me}; else delete d.done[k];
    c.disabled=true; try{ await taskPut(r, d, c.checked ? '완료' : '완료 취소'); }catch(x){ c.checked=!c.checked; toast(x.code==='conflict' ? '그사이 다른 사람이 고쳤습니다. 다시 눌러 주세요' : '저장하지 못했습니다'); } finally{ c.disabled=false; } });
  $('tasks').addEventListener('click', e=>{ const b=e.target.closest('[data-tdel]'); if(!b) return; const r=items.find(x=>x.id===b.dataset.tdel), d=r && taskD(r); if(!d) return;
    SY.ask(`「${esc(d.title)}」 과업을 삭제할까요?`, async ()=>{ try{ await SY.call({action:'del', id:r.id}); if(SY.live) SY.live.post({t:'del', id:r.id}); items=items.filter(x=>x.id!==r.id); paintTasks(); toast('과업을 삭제했습니다'); }catch(x){ toast('삭제하지 못했습니다'); } }, '삭제'); });

  // ---------- 대관 예약 목록 · 삭제된 대관 ----------
  const progLab = r => { const p=progsOf(r), e=dOf(r).progEtc; return p.map(x=>x==='기타' && e ? `기타(${e})` : x).join(', '); };
  function paintList(){ const q=SY.norm ? SY.norm($('q').value) : $('q').value.trim().toLowerCase();
    const L=items.filter(isRent).filter(r=>{ if(!q) return true; const s=[r.org, r.contact, r.owner, progLab(r), r.phone, ...ctsOf(r).map(c=>c.name)].join(' '); return SY.fuzzy ? SY.fuzzy(s, $('q').value)>0 : s.toLowerCase().includes(q); })
      .sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')) || String(b.saved||'').localeCompare(String(a.saved||'')));
    $('listSum').textContent = `${L.length}건`;
    $('listBody').innerHTML = L.length ? L.map(r=>`<tr class="rc-row${cur && cur.id===r.id ? ' on' : ''}" data-open="${esc(r.id)}" tabindex="0"><td class="rc-nw">${r.date ? esc(SY.dateDisp(r.date)) : '미정'}</td><td><b>${esc(r.org||'(업체명 없음)')}</b></td><td>${esc(progLab(r))}</td><td class="rc-nw">${r.people ? esc(r.people)+'명' : ''}</td><td class="rc-nw"><span class="rc-stg" data-stg="${esc(stageOf(r))}">${esc(stageOf(r))}</span></td><td class="rc-nw">${esc(r.owner||'')}</td></tr>`).join('')
      : '<tr><td colspan="6" class="rc-empty">대관 예약이 없습니다</td></tr>'; }
  $('listBtn').addEventListener('click', ()=>{ $('listModal').hidden=false; paintList(); $('q').focus(); });
  $('q').addEventListener('input', paintList);
  const pick = e => { const tr=e.target.closest('[data-open]'); if(!tr) return; const r=items.find(x=>x.id===tr.dataset.open); if(!r) return;
    leave(()=>{ $('listModal').hidden=true; openRec(r); }); };
  $('listBody').addEventListener('click', pick);
  $('listBody').addEventListener('keydown', e=>{ if(e.key==='Enter') pick(e); });
  let trash=null;
  function paintTrash(){ $('trBody').innerHTML = trash===null ? '<tr><td colspan="5" class="rc-empty">불러오는 중</td></tr>'
    : trash.length ? trash.map(r=>{ const L=hOf(r).h||[], w=[...L].reverse().find(x=>String(x.what||'').startsWith('삭제 · 사유: '));
        return `<tr><td class="rc-nw">${esc(atLab(r.deleted))}</td><td class="rc-nw">${r.date ? esc(SY.dateDisp(r.date)) : ''}</td><td><b>${esc(r.org||'')}</b></td><td>${esc(w ? w.what.slice(8) : '')}</td><td class="rc-nw"><button type="button" class="btn sm" data-restore="${esc(r.id)}">되살리기</button></td></tr>`; }).join('')
    : '<tr><td colspan="5" class="rc-empty">삭제된 대관 예약이 없습니다</td></tr>'; }
  $('trashBtn').addEventListener('click', async ()=>{ trash=null; paintTrash(); $('trashModal').hidden=false;
    try{ const j=await SY.call({action:'deleted'}); trash=(j.items||[]).filter(r=>r.callType===TYPE); }catch(e){ trash=[]; toast('불러오지 못했습니다'); }
    paintTrash(); });
  $('trBody').addEventListener('click', async e=>{ const b=e.target.closest('[data-restore]'); if(!b) return; const r=(trash||[]).find(x=>x.id===b.dataset.restore); if(!r) return; b.disabled=true;
    try{ const it=itemOf(snapOf(r), r, '되살림'); const res=await SY.call({action:'put', item:it}); const s={...it, updated:(res && res.updated)||''}; if(SY.live) SY.live.post({t:'put', item:s});
      trash=trash.filter(x=>x.id!==r.id); items=[...items.filter(x=>x.id!==r.id), s]; paintTrash(); paintList(); toast('되살렸습니다'); }
    catch(x){ b.disabled=false; toast('되살리지 못했습니다'); } });

  // ---------- 관리 (대관 안내서 · 서약서 · 사전답사 신청서 — 단체 것과 따로 · js/gdoccfg.js) ----------
  $('cfgBtn').addEventListener('click', ()=>{ $('cfgModal').hidden=false; });
  $('cfgModal').addEventListener('click', e=>{ const b=e.target.closest('[data-cfg]'); if(!b) return; $('cfgModal').hidden=true;
    if(window.GD_CFG) GD_CFG.open(b.dataset.cfg, {pre:'r', tok: async ()=>cur ? tok() : ''}); });

  // ---------- 창 닫기 (× · 바깥 누름 없음 · Esc 는 공통) ----------
  document.addEventListener('click', e=>{ const x=e.target.closest('.pmodal [data-x]'); if(x) x.closest('.pmodal').hidden=true; });

  newRec(true); paintTkWho(); load();
})();
