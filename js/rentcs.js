// ▣ js/rentcs.js — 대관고객 응대 화면 (rentcs.html · 2026-12-26 · docs/화면/대관고객-응대.md): 촬영 · 행사 대관 예약 — 모양은 단체고객 응대와 같음(css/group.css 의 틀 · 2026-12-26 다시 맞춤): 1열 예약 내용 / 2열 문서 허브 · 예약 메모 / 3열 추후 과업 · 첫 화면 「어느 업체인가요?」 · 휴대폰은 예약 메모 · 추후 과업만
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
  $('meName').textContent = me;
  if(!me) $('keyModal').hidden = false;
  const toast = (m, ms=2600) => SY.toast(m, ms);
  const TYPE = '대관응대', STAGES = ['예약상담','예약확정','예약취소'];   // 2026-12-26 밤 운영팀 「3단계」 — 예전 「가예약」 줄은 예약상담으로 보임(저장하면 그 값으로)
  //  대관 프로그램 (서버 cloudflare/worker.js RENT_PROGS 와 같게 — 고객 대관 신청서가 고르는 것)
  const PROGS = ['드라마 촬영','영화 촬영','화보 촬영','광고 촬영','기업 행사','이벤트(웨딩,돌잔치 등)','기타'];
  const LAB = { cancelWhy:'취소 사유',  org:'업체명', date:'대관일', people:'예정 인원', progs:'대관 프로그램', progEtc:'기타 내용', contacts:'담당자', tin:'입장시각', tout:'퇴장시각', vehicle:'차량', pay:'결제', onsite:'현장 재결제', linkSent:'결제링크 전송', paidAt:'입금 확인', taxDate:'세금계산서 발행일', bizFiles:'사업자등록증', tbd:'미정', tbdDate:'미정 항목 답변일', gi:'안내서 칸', owner:'영업 담당', wantQuote:'견적서 요청', wantStmt:'거래명세서 요청', wantApply:'신청서 보내기', wantGdoc:'안내서 · 서약서 보내기', wantVisit:'사전답사 신청서 보내기', stage:'단계' };
  //  안내서 칸 (2026-12-26 운영팀 「예약 내용에 들어가고 자동으로 안내서로 연계」) — 비워 두면 안내서에는 처음 글(js/gdoc-text.js rguide 의 같은 이름 줄) 그대로 · 서버 gdRentGet info.rg · js/gdoc.js li()
  const GI = [['purpose','대관 목적','사유원 담당자와 협의한 내용'],['meet','집결 장소','사유원 담당자가 별도로 안내합니다'],['place','사용 장소','사유원 담당자와 협의한 장소'],['wait','대기실','사유원 담당자가 별도로 안내합니다']];   // 예정 인원 · 차량 줄은 칸이 없음 — 위 예정 인원 · 차량 값으로 서버가 채움(2026-12-26 밤 · api 107)
  //  차량 · 결제 = 단체고객 응대와 같은 고르기(SY_GOPT · 차량 값 「버스 2대」 · 「혼합 (버스 1대 + 승용 2대)」) · 미정은 칸 이름 줄의 「미정」 체크(값 「미정」)
  const TBDK = ['date','people','vehicle','pay'];   // 미정 = 값과 따로인 표시(d.tbd) — 값을 적어 둔 채 미정을 체크하면 값은 그대로 · 칸은 노란 바탕 (단체고객 응대와 같게 · 2026-12-27) · 차량 · 결제는 값이 비면 「미정」 으로 저장(예전 자료 · 서버와 같게)
  const VTS = SY_GOPT.VTYPES.filter(x=>x!=='미정'), PAYS = SY_GOPT.PAYS.filter(x=>x!=='미정');
  function vehParts(v){ v=String(v||''); if(/^미정/.test(v)) return {t:'미정',n:'',bus:'',car:''};
    const bus=(v.match(/버스\s*(\d+)/)||[,''])[1], car=(v.match(/승용\s*(\d+)/)||[,''])[1]; if(/혼합/.test(v) || (bus && car)) return {t:'혼합',n:'',bus,car};
    const t=VTS.find(x=>v.includes(x)) || ''; return {t, n:(v.match(/\d+/)||[''])[0], bus:'', car:''}; }
  function vehJoin(t, n, bus, car){ if(t==='혼합'){ const p=[bus && `버스 ${bus}대`, car && `승용 ${car}대`].filter(Boolean); return p.length ? `혼합 (${p.join(' + ')})` : '혼합'; } return t ? (n ? `${t} ${n}대` : t) : ''; }
  const js = s => { if(s && typeof s==='object') return s; try{ return JSON.parse(s||'null'); }catch(_){ return null; } };
  const today = () => SY.ymd(new Date());
  const atLab = iso => { const x=new Date(iso||''); return isNaN(x) ? '' : `${SY.atYmd(iso)} ${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`; };
  const isMob = () => window.matchMedia('(max-width:700px)').matches;
  let items = [], members = [], loaded = false;
  let cur = null, BASE = null, stage = '예약상담', owner = me, lockOwner = '';   // lockOwner = 남이 영업 담당인 예약을 열었을 때 그 담당 (잠금)   // cur = 열린 예약 줄(새 예약은 null) · BASE = 연 때(또는 저장 뒤)의 칸 값

  // ---------- 한 줄 읽기 ----------
  const hOf = r => { const h=js(r && r.history); return h && !Array.isArray(h) ? h : {}; };
  const dOf = r => { const d=hOf(r).d; return d && typeof d==='object' ? d : {}; };
  const isRent = r => r && !r.deleted && r.callType===TYPE;
  const memoParts = r => String((r && r.memo) || '').split(/\s+\/\s+/).filter(Boolean);
  const C0 = {name:'', phone:'', email:'', memo:''};
  const ctsOf = r => { const d=dOf(r), a=[{name:String(r.contact||''), phone:String(r.phone||''), email:String(r.email||''), memo:String(d.c0memo||'')}];
    (Array.isArray(d.contacts) ? d.contacts : []).forEach(c=>{ if(c && typeof c==='object') a.push({name:String(c.name||''), phone:String(c.phone||''), email:String(c.email||''), memo:String(c.memo||'')}); });
    return a; };
  const stageOf = r => { const s=String(dOf(r).stage||''); return STAGES.includes(s) ? s : '예약상담'; };
  const progsOf = r => { const p=dOf(r).progs; return Array.isArray(p) ? p.map(String) : []; };
  //  칸 값 모음 (견주기 · 합치기 · 수정 기록) — 줄 → 값
  function snapOf(r){ if(!r) return { org:'', date:'', people:'', progs:[], progEtc:'', contacts:[{...C0}], tin:'', tout:'', vehicle:'', pay:'', onsite:false, linkSent:'', paidAt:'', taxDate:'', bizFiles:[], tbd:[], tbdDate:'', gi:{}, owner:me, wantQuote:false, wantStmt:false, wantApply:false, wantGdoc:false, wantVisit:false, stage:'예약상담', cancelWhy:'', autoX:[] };
    const d=dOf(r); return { org:String(r.org||''), date:String(r.date||''), people:String(r.people||''), progs:progsOf(r), progEtc:String(d.progEtc||''), contacts:ctsOf(r),
      tin:SY.timeOk(r.tin)||'', tout:SY.timeOk(r.tout)||'', vehicle:String(r.vehicle||''), pay:String(r.pay||''), onsite:!!d.onsite, linkSent:String(d.linkSent||''), paidAt:String(d.paidAt||''), taxDate:String(d.taxDate||''), bizFiles:Array.isArray(d.bizFiles) ? d.bizFiles : [], tbdDate:String(d.tbdDate||''), wantApply:!!d.wantApply, wantGdoc:!!d.wantGdoc, wantVisit:!!d.wantVisit, tbd:TBDK.filter(k=>(Array.isArray(d.tbd) && d.tbd.includes(k)) || ((k==='vehicle' || k==='pay') && String(r[k]||'')==='미정')), gi:giOf(d), owner:String(r.owner||''), wantQuote:!!d.wantQuote, wantStmt:!!d.wantStmt, stage:stageOf(r), cancelWhy:stageOf(r)==='예약취소' ? String(d.cancelWhy||'') : '', autoX:Array.isArray(d.autoX) ? d.autoX.map(String) : [] }; }
  function giOf(d){ const g=d && d.gi && typeof d.gi==='object' ? d.gi : {}, o={}; GI.forEach(([k])=>{ const v=String(g[k]||'').trim(); if(v) o[k]=v; }); return o; }
  //  화면 → 값
  function formSnap(){
    const cts=[...$('contacts').querySelectorAll('.crow')].map(row=>{ const v=k=>row.querySelector(`[data-c="${k}"]`).value.trim(); const ph=v('phone'); return {name:v('name'), phone:SY.telBlank(ph) ? '' : ph, email:v('email'), memo:v('memo')}; });
    while(cts.length>1 && !Object.values(cts[cts.length-1]).some(Boolean)) cts.pop();
    const tb=k=>$('form').querySelector(`[data-tbd="${k}"]`).checked, gi={}; GI.forEach(([k])=>{ const v=$('f_gi_'+k).value.trim(); if(v) gi[k]=v; });
    return { org:$('f_org').value.trim(), date:$('f_date').value, people:String($('f_people').value||'').replace(/[^\d]/g,''), progs:PROGS.filter(p=>$('progs').querySelector(`input[value="${CSS.escape(p)}"]`).checked),
      progEtc:$('f_progEtc').value.trim(), contacts:cts.length ? cts : [{...C0}], tin:SY.timeOk($('f_tin').value)||'', tout:SY.timeOk($('f_tout').value)||'',
      vehicle:vehJoin($('f_vtype').value, $('f_vn').value.replace(/\D/g,''), $('f_vbus').value.replace(/\D/g,''), $('f_vcar').value.replace(/\D/g,'')) || (tb('vehicle') ? '미정' : ''),
      pay:$('f_pay').value || (tb('pay') ? '미정' : ''), ...payExtra($('f_pay').value), tbd:TBDK.filter(tb), tbdDate:anyTbd() ? $('f_tbdDate').value : '', gi, owner, wantQuote:$('ckQuote').checked, wantStmt:$('ckStmt').checked,
      wantApply:$('ckRApply').checked, wantGdoc:$('ckRDoc').checked, wantVisit:$('ckRVisit').checked, stage, cancelWhy:stage==='예약취소' ? $('f_cancelWhy').value.trim() : '', autoX:AUTOX.slice() }; }
  //  결제 방식마다 따라오는 칸 (단체고객 응대와 같음 · 그 방식이 아니면 빈 값) — 결제링크: 현장 재결제 · 결제링크 전송 · 입금 확인 / 세금계산서: 발행일 · 사업자등록증
  let PL = {linkSent:'', paidAt:''}, BIZ = [], AUTOX = [];   // AUTOX = 이 예약에서 직접 지운 자동 과업 열쇠(d.autoX) — 다시 만들지 않음 · 그 체크를 다시 켜거나 결제 방식을 바꾸면 풀림
  const payExtra = pay => ({ onsite: pay==='결제링크' && $('f_onsite').checked, linkSent: pay==='결제링크' ? PL.linkSent : '', paidAt: pay==='결제링크' ? PL.paidAt : '',
    taxDate: pay==='세금계산서' ? $('f_taxDate').value : '', bizFiles: pay==='세금계산서' ? BIZ.slice() : [] });
  const anyTbd = () => [...$('form').querySelectorAll('[data-tbd]')].some(c=>c.checked);
  //  값 → 저장할 줄 (r = 바탕 줄 · 메모 · 수정 기록은 그 줄의 것)
  function itemOf(S, r, what){
    const now=new Date().toISOString(), h=hOf(r), d={...dOf(r)}, c0=S.contacts[0]||C0;
    d.stage=S.stage; if(S.cancelWhy) d.cancelWhy=S.cancelWhy; else delete d.cancelWhy; d.progs=S.progs.slice(); if(S.progEtc) d.progEtc=S.progEtc; else delete d.progEtc;
    if(c0.memo) d.c0memo=c0.memo; else delete d.c0memo;
    const more=S.contacts.slice(1); if(more.length) d.contacts=more; else delete d.contacts;
    if(S.tbd.length) d.tbd=S.tbd.slice(); else delete d.tbd; if(Object.keys(S.gi).length) d.gi={...S.gi}; else delete d.gi;
    if(S.wantQuote) d.wantQuote=1; else delete d.wantQuote; if(S.wantStmt) d.wantStmt=1; else delete d.wantStmt;
    ['wantApply','wantGdoc','wantVisit','onsite'].forEach(k=>{ if(S[k]) d[k]=1; else delete d[k]; });
    ['linkSent','paidAt','taxDate','tbdDate'].forEach(k=>{ if(S[k]) d[k]=S[k]; else delete d[k]; });
    if(S.bizFiles.length) d.bizFiles=S.bizFiles.slice(); else delete d.bizFiles;
    if((S.autoX||[]).length) d.autoX=S.autoX.slice(); else delete d.autoX;
    const parts=memoParts(r);   // 사전 답사(고객이 낸 사전답사 신청 · 서버가 적음)는 그대로 — 화면에서는 문서 허브 「사전답사」 창에서 봄
    const log=(Array.isArray(h.h) ? h.h : []).concat(what ? [{t:now, by:me, what}] : []).slice(-200);
    return { id:r ? r.id : SY.newId('', 5), callType:TYPE, saved:(r && r.saved) || now, takenBy:(r && r.takenBy) || me, org:S.org, date:S.date, people:S.people,
      contact:c0.name||'', phone:c0.phone||'', email:c0.email||'', tin:S.tin, tout:S.tout, vehicle:S.vehicle, pay:S.pay, owner:S.owner, summary:String((r && r.summary) || ''),
      memo:parts.join(' / '), note:String((r && r.note) || ''), history:JSON.stringify({...h, kind:'rent', d, h:log, notes:Array.isArray(h.notes) ? h.notes : []}) }; }
  const same = (a, b) => JSON.stringify(a)===JSON.stringify(b);
  const changed = (A, B) => Object.keys(LAB).filter(k=>!same(A[k], B[k]));
  const sameSnap = (A, B) => !!A && !!B && !changed(A, B).length;   // 칸마다 견줌 (칸 순서와 상관없이)

  // ---------- 받기 ----------
  async function load(){
    try{ const j=await SY.list(); items=SY.live.apply(j.items||[]); loaded=true; $('keyModal').hidden=true; }
    catch(e){ if(!loaded){ if(e.code==='bad_key') $('keyModal').hidden=false; else toast('불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.'); } return; }
    refresh(); openFromUrl(); }
  SY.listCached().then(c=>{ if(c && !loaded){ items=c; refresh(); openFromUrl(); } }).catch(()=>{});
  SY.call({action:'members'}).then(j=>{ members=(j.members||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean); paintOwner(); paintTasks(); }).catch(()=>{});
  SY.live.on(m=>{ const id = m.t==='del' ? m.id : (m.item||{}).id; if(!id) return; const i=items.findIndex(x=>x.id===id);
    if(m.t==='del'){ if(i>=0) items.splice(i,1); } else if(i>=0) items[i]={...items[i], ...m.item}; else items.push(m.item);
    refresh(); });
  SY.live.onRev(()=>load());
  setInterval(()=>{ if(document.visibilityState==='visible') load(); }, 30e3);
  window.addEventListener('focus', ()=>load());
  const OPEN_ID = new URLSearchParams(location.search).get('open');
  let opened = false;
  function openFromUrl(){ if(opened) return; if(!OPEN_ID){ opened=true; return; }
    const r=items.find(x=>x.id===OPEN_ID); if(!r){ if(loaded){ opened=true; toast('그 대관 예약을 찾을 수 없습니다'); showStart(); } return; }
    opened=true; if(isRent(r)) openRec(r); else showStart(); }
  //  다시 받으면: 열린 예약이 바뀌었는데 내가 고친 것이 없으면 새 값으로 · 고친 것이 있으면 저장할 때 합침
  function refresh(){
    if(cur){ const r=items.find(x=>x.id===cur.id);
      if(!r || r.deleted){ if(r && r.deleted){ toast('다른 사람이 이 대관 예약을 삭제했습니다'); newRec(); } }
      else if(String(r.updated||'')!==String(cur.updated||'') && !sameSnap(formSnap(), BASE)){ /* 고치는 중 — cur(바탕)는 그대로 두고 저장할 때 칸마다 합침 · 메모 · 기록 · 문서는 새 줄(live)로 */ }
      else if(String(r.updated||'')!==String(cur.updated||'')){ cur=r; fillForm(r); } }
    paintSide(); if(!$('listModal').hidden) paintList(); if(!$('gdModal').hidden && docK) paintDoc(); if(document.documentElement.classList.contains('g-start')) paintStart(); paintRule(); }
  const live = () => cur ? (items.find(x=>x.id===cur.id && !x.deleted) || cur) : null;

  // ---------- 머리줄 높이 (css/group.css 의 1열 · 3열 윗부분 고정 · 첫 화면 가운데) ----------
  { const hd=document.querySelector('body > header'), set=()=>{ const b=hd.getBoundingClientRect(); document.documentElement.style.setProperty('--g-head-h', Math.round(b.height)+'px'); document.documentElement.style.setProperty('--start-top', Math.round(b.bottom)+'px'); };
    set(); if(window.ResizeObserver) new ResizeObserver(set).observe(hd); window.addEventListener('resize', set); }

  // ---------- 첫 화면: 업체명 · 전화번호로 먼저 찾기 (단체고객 응대와 같음) ----------
  function showStart(){ document.documentElement.classList.add('g-start'); paintStart(); setTimeout(()=>$('startQ').focus(), 0); }
  function endStart(){ document.documentElement.classList.remove('g-start'); }
  function startHits(q){ const qs=String(q||'').replace(/\s/g,'').toLowerCase(), qd=String(q||'').replace(/\D/g,''), t=today(); if(!qs) return [];
    const L=items.filter(isRent).filter(r=>[r.org, ...ctsOf(r).map(c=>c.name)].join(' ').replace(/\s/g,'').toLowerCase().includes(qs) || (qd.length>=4 && ctsOf(r).some(c=>String(c.phone).replace(/\D/g,'').includes(qd))));
    return [...L.filter(r=>!r.date || r.date>=t).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')), ...L.filter(r=>r.date && r.date<t).sort((a,b)=>b.date.localeCompare(a.date))]; }
  function paintStart(){ const q=$('startQ').value.trim(), L=startHits(q);
    $('startList').innerHTML = L.slice(0,30).map(r=>{ const s=stageOf(r);
      return `<li><button type="button" class="start-it" data-sid="${esc(r.id)}"><span class="num">${esc(r.date ? SY.dateDisp(r.date) : '대관일 미정')}</span><span class="tag st-${esc(s)}">${esc(s)}</span><b>${esc(r.org||r.contact||'(업체 미정)')}</b><small>${[r.people ? esc(r.people)+'명' : '', esc(r.contact||''), r.owner ? '담당 '+esc(r.owner) : ''].filter(Boolean).join(' · ')}</small></button></li>`; }).join('');
    $('startNew').hidden = isMob() && !q;
    $('startHint').textContent = !q ? '' : L.length ? `이미 있는 대관 예약 ${L.length}건${L.length>30 ? ' (가까운 30건만 보임)' : ''}` : `「${q}」(으)로 저장된 대관 예약이 없습니다.`;
    $('startNewT').textContent = q ? `「${q}」 새 대관으로 시작` : '업체명 없이 새 대관'; }
  const startIsTel = q => /^[\d\s()+.-]+$/.test(q) && q.replace(/\D/g,'').length>=8;
  function startNew(org){ endStart(); $('startQ').value=''; newRec(true);
    if(org && startIsTel(org)){ $('contacts').querySelector('[data-c="phone"]').value=SY.fmtPhone(org); }
    else if(org){ $('f_org').value=org; }
    paintGot(); dirty(); setTimeout(()=>{ (isMob() ? $('memoBox') : $('f_org')).focus(); }, 0); }
  $('startQ').addEventListener('input', paintStart);
  $('startQ').addEventListener('keydown', e=>{ if(e.key!=='Enter' || e.isComposing || e.keyCode===229) return; e.preventDefault();
    const q=$('startQ').value.trim(), L=startHits(q); if(!q) return;
    if(!L.length){ startNew(q); return; }
    if(L.length===1){ openRec(L[0]); return; }
    const f=$('startList').querySelector('.start-it'); if(f) f.focus(); toast(`이미 있는 대관 예약이 ${L.length}건입니다 · 골라 주세요 (새로 받는 예약이면 아래 버튼)`); });
  $('startList').addEventListener('click', e=>{ const b=e.target.closest('[data-sid]'); if(!b) return; const r=items.find(x=>x.id===b.dataset.sid); if(r) openRec(r); });
  $('startNew').addEventListener('click', ()=>startNew($('startQ').value.trim()));
  //  복사 멘트 = 추후과업 관리의 「대관 신청서 보내기」 복사 멘트(B)와 같은 글 (2026-12-31 운영팀 「추후과업 관리랑 연동」) — 예약이 없으니 {신청서링크} 만 채움 · 멘트를 비웠으면 처음 멘트 · 멘트에 링크 자리가 없으면 끝에 링크
  const startMent = link => { const C=tcOf('rasend'), tpl=(C && String(C.memo||'').trim()) ? C.memo : TC_MEMO.rasend;
    return /\{신청서링크\}/.test(tpl) ? tcFill(tpl, snapOf(null), {apply:link}) : `${tcFill(tpl, snapOf(null), {apply:link}).trimEnd()}\n${link}`; };
  //  「대관예약 신청서 링크」 (2026-12-26 운영팀): 누를 때마다 예약에 묶이지 않은 새 열쇠(서버 gdocBlank rent:1 · api 106) → 고객이 처음 내면 새 대관 예약(예약상담)이 생기고 그 링크로 다시 열면 고쳐 냄
  $('startApplyMsg').addEventListener('click', async ()=>{ const b=$('startApplyMsg'); if(b.disabled) return; b.disabled=true;
    try{ const r=await SY.call({action:'gdocBlank', rent:1}); if(!(r && r.ok && r.rent && /^[a-z0-9]{8}$/.test(String(r.t||'')))) throw new Error('old');
      toast(await SY.copy(startMent(url('apply', r.t))) ? '대관 신청서 링크를 복사했습니다' : '복사하지 못했습니다. 다시 눌러 주세요'); }
    catch(e){ toast(e.code==='bad_key' ? SY.authFail() : '링크를 만들지 못했습니다. 잠시 뒤 다시 눌러 주세요'); }
    finally{ b.disabled=false; } });
  window.matchMedia('(max-width:700px)').addEventListener?.('change', ()=>{ if(document.documentElement.classList.contains('g-start')) paintStart(); });

  // ---------- 휴대폰 제목 줄 (읽기만 · 「다른 업체 찾기」) ----------
  function paintMobHead(){ const S=cur ? snapOf(live()) : formSnap();
    $('mobHead').innerHTML = `<div class="mh-row"><span class="tag st-${esc(S.stage)}">${esc(S.stage)}</span><span class="mh-sub">${[esc(S.date ? SY.dateDisp(S.date) : '대관일 미정'), S.people ? esc(S.people)+'명' : ''].filter(Boolean).join(' · ')}</span><button type="button" class="btn primary" id="mobFind">다른 업체 찾기</button></div><b class="mh-org">${esc(S.org||'(업체 미정)')}</b>`; }
  $('mobHead').addEventListener('click', e=>{ if(!e.target.closest('#mobFind')) return; leave(()=>{ newRec(true); history.replaceState(null, '', location.pathname); showStart(); window.scrollTo(0,0); }); });

  // ---------- 결제 방식마다 따라오는 것 (2026-12-26 밤 운영팀 「결제방식을 골랐을 때 나오는 것들은 단체예약과 동일하게」 · 단체 js/group/05-item-rows.js 와 같은 규칙) ----------
  //  결제링크 = 현장 재결제 · 결제링크 전송 · 입금 확인(체크 = 그 일시 · 끄면 지울지 물음 · 입금 확인은 전송 다음에만 · 추후 과업 「결제링크 전송」 · 「입금 확인」 과 서로 맞춤)
  //  세금계산서 = 발행일 * · 사업자등록증 *(올리기 = 서버 upload · d.bizFiles) · 수기카드 = 카드 정보 칸(저장하지 않음 — 단체와 같음 · 화면을 닫으면 사라짐)
  //  고르면 안내 창(PAY_GUIDE · 단체와 같은 글) · 미정이 하나라도 있으면 「미정 항목 답변일」
  const PAY_GUIDE = {
    '세금계산서': ['세금계산서 발행을 위해 사업자등록증을 보내주시겠어요?', '세금계산서 받으실 이메일 주소가 어떻게 되실까요?', '세금계산서 발행일은 언제로 해 드릴까요?'],
    '결제링크':   ['결제링크 보내드리면 언제쯤 결제하실 수 있을까요?', '현장에서 법인카드로 다시 결제하실 계획도 있으실까요?'],
    '현장 결제':  ['현장 결제로 하시면 당일 인원 변경이 어려운 점 양해 부탁드립니다.', '인원은 언제까지 확정해 주실 수 있을까요?'],
    '기타':       ['고객님께 어떻게 결제하실지 여쭤 보세요.', '정한 결제 방법을 「예약 메모」에 꼭 남겨 주세요.'] };
  let pgMemo=false;
  function openPayGuide(pay){ if(!PAY_GUIDE[pay]) return; pgMemo = pay==='기타';
    $('pgTitle').textContent = pay==='기타' ? '[기타 결제] 예약 메모에 결제 방법을 남겨 주세요' : `[${pay} 안내] 고객님께 말씀드리세요`;
    $('pgBody').innerHTML = PAY_GUIDE[pay].map(g=>`<li>${esc(g)}</li>`).join(''); $('pgModal').hidden=false; setTimeout(()=>$('pgOk').focus(), 0); }
  $('pgOk').addEventListener('click', ()=>{ $('pgModal').hidden=true; if(pgMemo){ pgMemo=false; $('memoBox').scrollIntoView({block:'center'}); $('memoBox').focus(); } });
  const plLab = v => { const d=new Date(v); return isNaN(d) ? '' : `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };
  let CARD = {};   // 수기카드 정보 — 저장하지 않음
  const CARD_INST = ['일시불', ...Array.from({length:11}, (_, i)=>`${i+2}개월`)];
  const cardFmt = { no:v=>v.replace(/\D/g,'').slice(0,16).replace(/(\d{4})(?=\d)/g,'$1 '), exp:v=>{ const d=v.replace(/\D/g,'').slice(0,4); return d.length>2 ? d.slice(0,2)+'/'+d.slice(2) : d; },
    id:(v,t)=>{ const d=v.replace(/\D/g,''); if(t!=='biz') return d.slice(0,6); const b=d.slice(0,10); return b.length>5 ? `${b.slice(0,3)}-${b.slice(3,5)}-${b.slice(5)}` : b.length>3 ? `${b.slice(0,3)}-${b.slice(3)}` : b; }, pw:v=>v.replace(/\D/g,'').slice(0,2) };
  const cardOk = { no:c=>/^\d{14,16}$/.test(String(c.no||'').replace(/\D/g,'')), exp:c=>{ const m=String(c.exp||'').match(/^(\d{2})\/(\d{2})$/); return !!m && +m[1]>=1 && +m[1]<=12; },
    id:c=>c.idType==='biz' ? /^\d{10}$/.test(String(c.id||'').replace(/\D/g,'')) : /^\d{6}$/.test(String(c.id||'')), pw:c=>/^\d{2}$/.test(String(c.pw||'')), inst:c=>!!c.inst };
  function cardHTML(){ const c=CARD, biz=c.idType==='biz';
    const F=[['no','카드번호','w2',`<input id="cd_no" data-card="no" inputmode="numeric" autocomplete="off" maxlength="19" placeholder="0000 0000 0000 0000" value="${esc(c.no||'')}">`],
      ['exp','유효기간','',`<input id="cd_exp" data-card="exp" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="MM/YY" value="${esc(c.exp||'')}">`],
      ['id','','w2',`<input id="cd_id" data-card="id" inputmode="numeric" autocomplete="off" maxlength="${biz ? 12 : 6}" placeholder="${biz ? '000-00-00000' : '000000'}" value="${esc(c.id||'')}">`, `<select class="sy-sel in-head" data-card="idType" aria-label="주민번호 앞자리 또는 사업자번호"><option value="birth"${biz ? '' : ' selected'}>주민번호 앞자리</option><option value="biz"${biz ? ' selected' : ''}>사업자번호</option></select>`],
      ['pw','비밀번호','',`<input id="cd_pw" data-card="pw" type="password" inputmode="numeric" autocomplete="new-password" maxlength="2" placeholder="앞 2자리" value="${esc(c.pw||'')}">`],
      ['inst','할부','',`<select class="sy-sel" id="cd_inst" data-card="inst"><option value="">선택</option>${CARD_INST.map(x=>`<option${c.inst===x ? ' selected' : ''}>${x}</option>`).join('')}</select>`]];
    return F.map(([k,l,cls,html,head])=>`<div class="f req cd-f ${cls}${cardOk[k](c) ? '' : ' missing'}" id="cdw_${k}" data-cardf="${k}"><label for="cd_${k}">${head || `<span>${l}</span>`}</label><div class="inbox">${html}</div></div>`).join(''); }
  function paintBiz(){ $('txBiz').innerHTML = BIZ.map(f=>`<a class="tx-file" href="${esc(f.url)}" target="_blank" rel="noopener" title="${esc(f.name)}">${esc(f.name)}</a>`).join('')
    + `<label class="btn${bizBusy ? ' busy' : ''}">${bizBusy ? '올리는 중…' : BIZ.length ? '추가' : '올리기'}<input type="file" id="tx_bizFile" accept="image/*,application/pdf" hidden></label>`;
    $('txw_biz').classList.toggle('missing', !BIZ.length); }
  let bizBusy=false;
  function paintPay(){ const pay = $('f_pay').value;
    ['w_onsite','pl_linkSent','pl_paidAt'].forEach(id=>{ $(id).hidden = pay!=='결제링크'; });
    [['linkSent','보냄'],['paidAt','입금됨']].forEach(([k, txt])=>{ const w=$('pl_'+k); w.querySelector('input').checked=!!PL[k]; w.querySelector('.pl-txt').textContent = PL[k] ? plLab(PL[k]) : txt; });
    $('w_taxDate').hidden = pay!=='세금계산서'; $('w_taxDate').classList.toggle('missing', pay==='세금계산서' && !$('f_taxDate').value);
    $('txw_biz').hidden = pay!=='세금계산서'; if(pay==='세금계산서') paintBiz();
    const cw=[...$('form').querySelectorAll('[data-cardf]')];
    if(pay!=='수기카드'){ cw.forEach(w=>w.remove()); } else if(!cw.length){ $('w_pay').insertAdjacentHTML('afterend', cardHTML()); }
    $('w_tbdDate').hidden = !anyTbd(); }
  $('f_pay').addEventListener('change', ()=>{ paintPay(); openPayGuide($('f_pay').value); });
  $('form').addEventListener('change', async e=>{ const ck=e.target; if(!ck.matches || !ck.matches('input[data-pl]')) return; const k=ck.dataset.pl, L={linkSent:'결제링크 전송', paidAt:'입금 확인'};
    if(!ck.checked){ const alsoPaid = k==='linkSent' && PL.paidAt;
      if(PL[k] && !(await SY.yes(`${L[k]} 기록(${atLab(PL[k])})을 지울까요?${alsoPaid ? '\n입금 확인 기록도 함께 지워집니다.' : ''}`, '지우기'))){ ck.checked=true; return; }
      PL[k]=''; if(alsoPaid) PL.paidAt=''; }
    else { if(k==='paidAt' && !PL.linkSent){ ck.checked=false; toast('결제링크 전송을 먼저 체크해 주세요. (결제링크를 보내기 전에는 입금 확인을 할 수 없습니다)'); return; } PL[k]=new Date().toISOString(); }
    paintPay(); onEdit(); });
  $('form').addEventListener('input', e=>{ const el=e.target, k=el.dataset && el.dataset.card; if(!k || !cardFmt[k]) return;
    const v=cardFmt[k](el.value, CARD.idType); if(el.value!==v) el.value=v; CARD[k]=v; $('cdw_'+k).classList.toggle('missing', !cardOk[k](CARD)); });
  $('form').addEventListener('change', async e=>{ const el=e.target, k=el.dataset && el.dataset.card;
    if(k==='idType' || k==='inst'){ CARD[k]=el.value; if(k==='idType'){ CARD.id=''; $('form').querySelectorAll('[data-cardf]').forEach(w=>w.remove()); paintPay(); $('cd_id').focus(); } else $('cdw_inst').classList.toggle('missing', !cardOk.inst(CARD)); return; }
    if(el.id==='tx_bizFile'){ const f=el.files[0]; el.value=''; if(!f || bizBusy) return;
      if(!/^(image\/|application\/pdf$)/.test(f.type)){ toast('사진이나 PDF만 올릴 수 있습니다.'); return; } if(f.size>10*1024*1024){ toast('10MB 이하 파일만 올릴 수 있습니다.'); return; }
      bizBusy=true; paintBiz();
      try{ const data=await new Promise((ok, no)=>{ const fr=new FileReader(); fr.onload=()=>ok(String(fr.result).split(',')[1]); fr.onerror=()=>no(fr.error); fr.readAsDataURL(f); });
        const j=await SY.call({action:'upload', name:f.name, mime:f.type, data, org:$('f_org').value.trim(), date:$('f_date').value||'', kind:'사업자등록증'});
        BIZ.push({name:j.file.name, url:j.file.url, at:j.file.at}); toast('올렸습니다. 「저장」을 눌러 주세요'); }
      catch(x){ toast('올리지 못했습니다'); }
      bizBusy=false; paintBiz(); onEdit(); } });

  // ---------- 남이 영업 담당인 예약: 볼 수만 · 수정할 것은 예약 메모에 (2026-12-26 운영팀 「단체예약처럼 영업 담당자 제외하고는 손 못 대고 모두 예약 메모에 남기도록」) ----------
  //  단체고객 응대(js/group/15-lock-popups.js)와 같은 방식: 예약 내용 · 문서 허브 보기 · 추후 과업은 읽을 수 있음 · 고치는 칸 · 버튼을 누르면 막고 안내 창
  //  고칠 수 있는 것: 예약 메모(남기기) · 문서 허브(링크 복사 · 보기) · 텍스트 복사 · 내가 담당인 추후 과업 · 관리자는 잠기지 않음
  const LOCK_SEL = 'input, select, textarea, button, label, [contenteditable="true"], .sy-drag, .whopick';
  const myTask = el => { const li=el.closest && el.closest('#taskList .task'); if(!li) return false; const r=items.find(x=>x.id===li.dataset.id), d=r && taskD(r); return !!(d && SY.ownersOf(d, r).includes(me)); };
  const lockAllowed = el => (!!el.closest('#memoBox, #memoSave, #noteList, #gdHub, #gdModal, #rcRule, #ruleModal, #copyTextBtn, #memoHistBtn, #lockPop, .mob-head') && !el.closest('.doc-ck')) || myTask(el);
  const lockBlocked = t => !!lockOwner && t && t.closest && !!t.closest('.layout') && !!t.closest(LOCK_SEL) && !lockAllowed(t);
  function paintLock(){ document.body.classList.toggle('locked', !!lockOwner);
    $('memoBox').placeholder = lockOwner ? '수정 사안이 있다면 예약 메모에 남겨 두세요.' : '메모 입력 (Enter 저장 · Shift+Enter 줄바꿈)'; }
  let lockT=0;
  function lockPopup(){ if(Date.now()-lockT<800) return; lockT=Date.now(); let m=$('lockPop');
    if(!m){ m=document.createElement('div'); m.id='lockPop'; m.className='modal'; m.hidden=true;
      m.innerHTML='<section class="panel ask-box" role="dialog" aria-modal="true" aria-labelledby="lockPopT"><h2 id="lockPopT">🔒 편집할 수 없습니다</h2><p class="ask-msg" id="lockPopMsg"></p><div class="ask-btns"><button type="button" class="btn primary" id="lockPopOk">확인</button></div></section>';
      document.body.appendChild(m); m.querySelector('#lockPopOk').onclick=()=>{ m.hidden=true; }; }
    m.querySelector('#lockPopMsg').innerHTML = `<b>영업 담당자가 아니어서 편집할 수 없습니다.</b><br>이 대관 예약은 <b>${esc(lockOwner)}</b>님 담당입니다. 고칠 내용은 <b>예약 메모</b>에 남겨 주세요. <b>내가 담당인 추후 과업</b>은 체크할 수 있습니다.`;
    m.hidden=false; setTimeout(()=>m.querySelector('#lockPopOk').focus(), 0); }
  document.addEventListener('pointerdown', e=>{ if(e.target.closest && e.target.closest('.sy-drag') && lockBlocked(e.target)) e.stopImmediatePropagation(); }, true);
  ['mousedown','click','dblclick','beforeinput','paste','drop','dragstart','change','input','focusin'].forEach(ev=>document.addEventListener(ev, e=>{
    if(!lockBlocked(e.target)) return; e.preventDefault(); e.stopImmediatePropagation();
    if(ev==='mousedown' || ev==='focusin'){ if(ev==='focusin' && e.target.blur) e.target.blur(); lockPopup(); } }, true));
  document.addEventListener('keydown', e=>{ if(!lockBlocked(e.target)) return; if(['Tab','Escape','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key) || ((e.ctrlKey||e.metaKey) && /^[ca]$/i.test(e.key))) return; e.preventDefault(); e.stopImmediatePropagation(); lockPopup(); }, true);

  // ---------- 1열: 예약 내용 ----------
  $('progs').innerHTML = PROGS.map(p=>`<label class="ckf"><input type="checkbox" value="${esc(p)}"> ${esc(p)}</label>`).join('');
  SY.dateBox($('f_date')); SY.dateBox($('f_taxDate')); SY.dateBox($('f_tbdDate'));
  const CF = [['name','담당자 성함','ko'],['phone','연락처',''],['email','이메일','en'],['memo','메모','ko']];
  function ctRow(c, i){ return `<div class="crow">${CF.map(([k,l,ime])=>`<div class="f${!i && (k==='name' || k==='phone') ? ' req' : ''}"><label for="f_c${i}_${k}"><span>${l}</span></label><div class="inbox"><input id="f_c${i}_${k}" data-c="${k}" value="${esc(c[k]||'')}"${k==='phone' ? ' type="tel" data-tel inputmode="tel" placeholder="010-0000-0000" maxlength="14"' : k==='email' ? ' inputmode="email" lang="en" autocapitalize="off" spellcheck="false" maxlength="100"' : ' maxlength="60"'}${ime ? ` data-ime="${ime}"` : ''}></div></div>`).join('')}<span class="cacts">${i ? `<button type="button" class="up" data-up title="위로 올리기 (맨 위 = 주로 연락하는 대표 담당자)">▲</button><button type="button" class="x" data-ctx title="이 담당자 빼기">×</button>` : ''}</span></div>`; }
  function paintCts(list){ $('contacts').innerHTML = list.map(ctRow).join(''); }
  function paintStage(){ $('stageSeg').querySelectorAll('[data-s]').forEach(b=>b.classList.toggle('on', b.dataset.s===stage)); $('w_cancelWhy').hidden = stage!=='예약취소'; }
  function paintOwner(){ $('ownerBox').innerHTML = '<span class="rc-ownl">영업 담당</span>' + SY.whoBtn({names:members.length ? members : [owner].filter(Boolean), sel:owner ? [owner] : [], one:1, cls:'sy-sel', attrs:'data-who="owner"', def:'담당 없음', title:'영업 담당'}); }
  $('f_vtype').innerHTML = '<option value="">차종</option>' + VTS.map(t=>`<option>${t}</option>`).join('');
  $('f_pay').innerHTML = '<option value="">선택</option>' + PAYS.map(t=>`<option>${t}</option>`).join('');
  function paintVeh(){ const t=$('f_vtype').value; $('f_vn').hidden = t==='혼합'; $('f_vmix').hidden = t!=='혼합'; }
  //  미정 체크: 그 칸을 비우고 막음 (단체고객 응대의 미정과 같은 자리 — 칸 이름 줄 오른쪽)
  const TBD_EL = { date:['f_date'], people:['f_people'], vehicle:['f_vtype','f_vn','f_vbus','f_vcar'], pay:['f_pay'] };
  function paintTbd(){ $('form').querySelectorAll('[data-tbd]').forEach(c=>{ $('w_'+c.dataset.tbd).classList.toggle('tbd', c.checked); }); paintVeh(); if(typeof paintPay==='function') paintPay(); }
  //  미정 항목 답변일의 처음 값 = 대관일 전주 목요일(지났으면 대관일 전날 · 그것도 지났으면 오늘) — 단체(js/group/05-item-rows.js tbdLimit)와 같게 · 비어 있을 때만 채움
  function tbdLimit(d){ if(!/^\d{4}-\d{2}-\d{2}$/.test(d||'')) return ''; const x=new Date(d+'T00:00'), t=today(); x.setDate(x.getDate()-((x.getDay()+6)%7)-4); const thu=SY.ymd(x); if(thu>=t) return thu;
    const p=new Date(d+'T00:00'); p.setDate(p.getDate()-1); const pd=SY.ymd(p); return pd>=t ? pd : t; }
  function tbdAuto(){ if(!anyTbd() || $('f_tbdDate').value) return; const v=tbdLimit($('f_date').value); if(v){ $('f_tbdDate').value=v; $('f_tbdDate').dispatchEvent(new Event('change')); } }
  function paintEtc(){ $('etcWrap').hidden = !$('progs').querySelector('input[value="기타"]').checked; }
  //  칸 색: 채운 칸 = 초록 · 꼭 넣을 칸이 비면 빨강 (단체고객 응대와 같은 표시)
  function paintGot(){ const S=formSnap(), M={ w_date:S.date, w_people:S.people, w_vehicle:S.vehicle && S.vehicle!=='미정', w_pay:S.pay && S.pay!=='미정', txw_biz:BIZ.length, w_onsite:S.onsite, pl_linkSent:S.linkSent, pl_paidAt:S.paidAt };
    $('form').querySelectorAll('.f').forEach(f=>{ let v;
      if(f.id in M) v=M[f.id];
      else { const el=f.querySelector('input:not([type=checkbox]):not(.dtxt),textarea,select'); if(!el) return; v = String(el.value||'').trim() && !SY.telBlank(el.value); }
      const tb=f.classList.contains('tbd'); f.classList.toggle('got', !!v && !tb); f.classList.toggle('missing', !v && !tb && f.classList.contains('req')); });   // 빨강 = 안 넣음 · 노랑 = 미정 · 초록 = 넣음
    $('w_progs').classList.toggle('missing', !S.progs.length); }
  //  꼭 넣을 칸 (2026-12-26 운영팀): 업체명 · 대관 프로그램 · 담당자 성함 · 연락처 — 휴대폰은 예약 내용 칸이 없어 업체명만
  function missingOf(S){ if(isMob()) return S.org ? [] : ['업체명']; const c=S.contacts[0]||C0;
    return [[!S.org,'업체명'], [!S.progs.length,'대관 프로그램'], [S.progs.includes('기타') && !S.progEtc,'기타 내용'], [!c.name,'담당자 성함'], [!c.phone,'연락처'], [S.stage==='예약취소' && !S.cancelWhy,'취소 사유']].filter(x=>x[0]).map(x=>x[1]); }
  function fillForm(r){ const S=snapOf(r); AUTOX=S.autoX.slice();
    $('f_org').value=S.org; $('f_date').value=S.date; $('f_date').dispatchEvent(new Event('change')); $('f_people').value=S.people;
    $('progs').querySelectorAll('input').forEach(c=>{ c.checked=S.progs.includes(c.value); }); $('f_progEtc').value=S.progEtc; paintEtc();
    paintCts(S.contacts);
    $('f_tin').value=S.tin; $('f_tout').value=S.tout;
    { const vp=vehParts(S.vehicle); $('f_vtype').value=vp.t==='미정' ? '' : vp.t; $('f_vn').value=vp.n; $('f_vbus').value=vp.bus; $('f_vcar').value=vp.car; }
    if(S.pay && S.pay!=='미정' && ![...$('f_pay').options].some(o=>o.value===S.pay)) $('f_pay').add(new Option(S.pay, S.pay)); $('f_pay').value = S.pay==='미정' ? '' : S.pay;
    { $('form').querySelectorAll('[data-tbd]').forEach(c=>{ c.checked=S.tbd.includes(c.dataset.tbd); }); paintTbd(); }
    GI.forEach(([k])=>{ const el=$('f_gi_'+k); el.value=S.gi[k]||''; el.placeholder=''; });   // 처음 글을 흐리게 보이지 않음 (2026-12-26 밤 운영팀 「플레이스 홀더가 나오지 않도록」)
    $('ckQuote').checked=S.wantQuote; $('ckStmt').checked=S.wantStmt; $('ckRApply').checked=S.wantApply; $('ckRDoc').checked=S.wantGdoc; $('ckRVisit').checked=S.wantVisit;
    $('f_onsite').checked=S.onsite; PL={linkSent:S.linkSent, paidAt:S.paidAt}; $('f_taxDate').value=S.taxDate; $('f_taxDate').dispatchEvent(new Event('change')); BIZ=S.bizFiles.slice();
    $('f_tbdDate').value=S.tbdDate; $('f_tbdDate').dispatchEvent(new Event('change')); CARD={}; paintPay();
    owner=S.owner; paintOwner(); stage=S.stage; $('f_cancelWhy').value=S.cancelWhy; paintStage(); lockOwner = r && S.owner && me && S.owner!==me && !(window.SY_TEAM && SY_TEAM.admin && SY_TEAM.admin()) ? S.owner : ''; paintLock();
    BASE=S; paintGot(); dirty(); if(qHist) paintDocBtns(); }
  function openRec(r){ endStart(); cur=r; fillForm(r);
    history.replaceState(null, '', location.pathname+'?open='+encodeURIComponent(r.id)); paintSide();
    setTimeout(()=>{ if(cur && cur.id===r.id && typeof syncAuto==='function') syncAuto(r); }, 0); }   // 열 때도 자동 과업을 지금 설정 · 지금 예약 값에 맞춤 (추후과업 관리에서 바뀐 것 · 다른 사람이 고친 것)
  function newRec(quiet){ cur=null; PEND=[]; fillForm(null); if(!quiet) history.replaceState(null, '', location.pathname); paintSide(); }
  const dirty = () => { const ch=!sameSnap(formSnap(), BASE) || (!cur && PEND.length>0); $('saveBtn').classList.toggle('dirty', ch); return ch; };
  const onEdit = () => { paintGot(); dirty(); if(isMob()) paintMobHead(); };
  $('form').addEventListener('input', onEdit);
  $('form').addEventListener('change', e=>{ if(e.target.closest('#progs')) paintEtc(); if(e.target.dataset.tbd){ paintTbd(); tbdAuto(); } if(e.target.id==='f_vtype') paintVeh(); onEdit(); });
  $('f_tbdDate').addEventListener('change', ()=>dirty());   // 답변일은 예약 내용 제목 줄(폼 밖 · 단계 단추 왼쪽)
  $('form').addEventListener('submit', e=>e.preventDefault());
  //  단계 — 예약취소는 사유를 받아야 바뀜 (2026-12-26 밤 운영팀 「예약 취소가 되면 사유가 남을 수 있도록」 · d.cancelWhy · 기본 맨 위 「취소 사유」 칸 · 수정 기록 「단계 … → 예약취소 · 사유: …」)
  $('stageSeg').addEventListener('click', e=>{ const b=e.target.closest('[data-s]'); if(!b || b.dataset.s===stage) return;
    if(b.dataset.s==='예약취소'){ $('cxWhy').value=''; $('cxErr').textContent=''; $('cxModal').hidden=false; setTimeout(()=>$('cxWhy').focus(), 0); return; }
    stage=b.dataset.s; paintStage(); onEdit(); });
  $('cxOk').addEventListener('click', ()=>{ const why=$('cxWhy').value.trim(); if(!why){ $('cxErr').textContent='취소 사유를 넣어 주세요'; $('cxWhy').focus(); return; }
    stage='예약취소'; $('f_cancelWhy').value=why; $('cxModal').hidden=true; paintStage(); onEdit(); });
  //  취소 사유 고르기 (단체와 같게 — 누르면 사유 칸에 이어 붙음 · 「기타」 는 직접 적음)
  const CX_REASONS = ['일정 변경','인원 부족','다른 곳 이용','날씨','업체 사정','기타'];
  $('cancelChips').innerHTML = CX_REASONS.map(c=>`<button type="button" class="chip" data-cr="${esc(c)}">${esc(c)}</button>`).join('');
  $('cancelChips').addEventListener('click', e=>{ const c=e.target.closest('[data-cr]'); if(!c) return; const t=$('cxWhy'); if(c.dataset.cr!=='기타') t.value=(t.value.trim() ? t.value.trim()+' · ' : '')+c.dataset.cr; $('cxErr').textContent=''; t.focus(); });
  $('cxWhy').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('cxOk').click(); } });
  $('addContact').addEventListener('click', ()=>{ const n=$('contacts').querySelectorAll('.crow').length; $('contacts').insertAdjacentHTML('beforeend', ctRow({...C0}, n)); $('contacts').lastElementChild.querySelector('input').focus(); dirty(); });
  $('contacts').addEventListener('click', e=>{
    const x=e.target.closest('[data-ctx]'); if(x){ const S=formSnap(), i=[...$('contacts').children].indexOf(x.closest('.crow')); S.contacts.splice(i,1); paintCts(S.contacts.length ? S.contacts : [{...C0}]); onEdit(); return; }
    const u=e.target.closest('[data-up]'); if(u){ const rows=[...$('contacts').children], i=rows.indexOf(u.closest('.crow')), L=rows.map(row=>Object.fromEntries(CF.map(([k])=>[k, row.querySelector(`[data-c="${k}"]`).value])));
      if(i>0){ [L[i-1], L[i]]=[L[i], L[i-1]]; paintCts(L); onEdit(); } } });
  document.addEventListener('sy-who', e=>{ const ds=(e.detail||{}).ds||{};
    if(ds.who==='owner'){ owner=(e.detail.list||[])[0]||''; paintOwner(); dirty(); }
    if(ds.tfwho && tcDraft){ const c=tcTarget(ds.tfwho); if(c){ c.who=SY.names(e.detail.list||[]).join(', '); tcPaint(); } return; }
    if(ds.twho){ const D=draft(ds.twho); if(!D) return; SY.setOwners(D, SY.names(e.detail.list||[])); markTask(ds.twho); paintTasks(); } });
  //  텍스트 복사 (카카오톡 보고용)
  $('copyTextBtn').addEventListener('click', async ()=>{ const S=formSnap(), p=S.progs.map(x=>x==='기타' && S.progEtc ? `기타(${S.progEtc})` : x).join(', '), tb=(k, v)=>S.tbd.includes(k) && v!=='미정' ? ' (미정)' : '';
    const L=[`[대관] ${S.org||'(업체 미정)'} · ${S.stage}`, `대관일: ${S.date ? SY.dateDisp(S.date)+tb('date') : '미정'}`, S.people ? `예정 인원: ${S.people}명${tb('people')}` : S.tbd.includes('people') ? '예정 인원: 미정' : '', p ? `대관 프로그램: ${p}` : '',
      ...S.contacts.filter(c=>c.name||c.phone||c.email).map(c=>`담당자: ${[c.name, c.phone, c.email].filter(Boolean).join(' · ')}`),
      S.tin || S.tout ? `입퇴장: ${S.tin||'미정'} ~ ${S.tout||'미정'}` : '', S.vehicle ? `차량: ${S.vehicle}${tb('vehicle', S.vehicle)}` : '', S.pay ? `결제: ${S.pay}${tb('pay', S.pay)}` : '', S.owner ? `영업 담당: ${S.owner}` : ''].filter(Boolean);
    toast(await SY.copy(L.join('\n')) ? '예약 내용을 복사했습니다' : '복사하지 못했습니다'); });

  // ---------- 견적서 · 거래명세서 (2026-12-26 운영팀 「대관은 예약 내역이 없어 견적서 사이트에서 처음부터 넣음 · 체크 버튼만」) ----------
  //  모양은 단체고객 응대와 같음: 버튼 앞 체크 = 요청 있음(d.wantQuote · d.wantStmt · 「저장」으로 저장 · 자동 과업 없음) · 버튼 = 견적서 사이트를 새 창으로(빈 양식)
  //  이 대관으로 발급한 것(같은 업체 + 대관일)이 발급 내역에 있으면 버튼에 ✓ · 누르면 발급 내역에서 그 업체 것
  const QUOTE_PAGE = 'document/index.html', DOC_KO = {quote:'견적서', statement:'거래명세서'};
  let qHist = null, qAt = 0;
  async function loadQHist(force){ if(!force && Date.now()-qAt<60000) return; qAt=Date.now();
    try{ const j=await SY.quote.get('history=1&limit=500'); if(j && Array.isArray(j.history)){ qHist=j.history.map(h=>({at:h.at, doc:h.doc, client:h.client, date:String((h.snapshot && h.snapshot.useDate) || h.useDate || '').slice(0,10), rec:(h.snapshot && h.snapshot.intakeRec) || '', canceled:h.canceled})); paintDocBtns(); } }catch(_){} }
  const normOrg = v => String(v||'').replace(/\s/g,'').toLowerCase();
  function issued(doc){ if(!qHist) return []; const S=formSnap(), org=normOrg(S.org);
    return qHist.filter(h=>!h.canceled && h.doc===DOC_KO[doc] && ((cur && h.rec===cur.id) || (org && normOrg(h.client)===org && S.date && h.date===S.date))); }
  function paintDocBtns(){ [['quoteBtn','quote'],['stmtBtn','statement']].forEach(([b, doc])=>{ const el=$(b), n=issued(doc).length;
    el.classList.toggle('issued', !!n); el.title = n ? `${DOC_KO[doc]} 발급함 · 누르면 발급 내역` : `${DOC_KO[doc]} 발급`; }); }
  function docBtn(doc){ const S=formSnap(), ck = doc==='quote' ? $('ckQuote') : $('ckStmt');
    if(!ck.checked && !lockOwner){ ck.checked=true; dirty(); wantNow(doc==='quote' ? 'wantQuote' : 'wantStmt'); }   // 누르면 요청 체크도 켬 (단체와 같음 · 체크는 바로 저장 → 추후 과업)
    if(issued(doc).length){ try{ localStorage.setItem('sy_intake_handoff', JSON.stringify({at:Date.now(), mode:'history', doc, recId:cur ? cur.id : '', org:S.org, date:S.date})); }catch(_){}
      window.open(QUOTE_PAGE+'?from=intake', '_blank'); return; }
    window.open(QUOTE_PAGE, '_blank'); }
  $('quoteBtn').addEventListener('click', ()=>docBtn('quote'));
  $('stmtBtn').addEventListener('click', ()=>docBtn('statement'));
  [['ckQuote','wantQuote'],['ckStmt','wantStmt']].forEach(([id, k])=>$(id).addEventListener('change', ()=>{ dirty(); wantNow(k); }));
  window.addEventListener('focus', ()=>loadQHist());
  setTimeout(()=>loadQHist(true), 1500);

  // ---------- 저장 ----------
  let saving=false;
  async function save(){
    if(cur && BASE && $('f_pay').value!==(BASE.pay==='미정' ? '' : BASE.pay)) AUTOX=AUTOX.filter(k=>!['tax','linksend','paycheck'].includes(k));   // 결제 방식을 바꾸면 직접 지웠던 결제 과업도 다시 생길 수 있게
    if(saving) return false; const S=formSnap();
    if(lockOwner){ lockPopup(); return false; }
    paintGot();   // 꼭 넣을 칸이 비어도 저장은 됨 — 빨간 표시만 (2026-12-27 운영팀 「필수인 칸은 안 채워도 저장이 되게」)
    if(cur && sameSnap(S, BASE)) return true;
    saving=true; $('saveBtn').disabled=true;
    try{ let base=cur, mine=S, what = cur ? changed(S, BASE).filter((k, _, a)=>!(k==='cancelWhy' && a.includes('stage'))).map(k=>k==='stage' ? `단계 ${BASE.stage} → ${S.stage}${S.stage==='예약취소' && S.cancelWhy ? ' · 사유: '+S.cancelWhy : ''}` : LAB[k]).join(' · ') : '새 대관 예약';
      if(cur && what && !what.startsWith('단계')) what = '고침: ' + what;
      for(let n=0; n<4; n++){
        const it=itemOf(mine, base, what), res=await SY.call({action:'put', item:it, base:base ? String(base.updated||'') : ''});
        if(res && res.conflict==='deleted'){ toast('다른 사람이 이 대관 예약을 삭제했습니다. 삭제한 대관 예약에서 되살릴 수 있습니다'); return false; }
        if(res && res.conflict && res.item){ const theirs=res.item, T=snapOf(theirs), B=BASE||snapOf(null);   // 그사이 다른 저장 — 내가 고친 칸만 내 것
          const M={}; Object.keys(LAB).forEach(k=>{ M[k] = !same(mine[k], B[k]) ? mine[k] : T[k]; }); mine=M; base=theirs; continue; }
        const saved={...it, updated:(res && res.updated) || it.updated || ''}; if(SY.live) SY.live.post({t:'put', item:saved});
        const i=items.findIndex(x=>x.id===saved.id); if(i>=0) items[i]=saved; else items.push(saved);
        { const pend=PEND.length>0; openRec(saved); toast(n ? '다른 사람이 그사이 고친 칸과 합쳐 저장했습니다' : '저장했습니다'); (pend ? pendFlush(saved.id) : Promise.resolve()).then(()=>syncAuto(live()||saved)).catch(()=>{}); } return true; }
      toast('저장하지 못했습니다. 잠시 뒤 다시 눌러 주세요'); }
    catch(e){ toast(e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+(e.code||e.message)); }
    finally{ saving=false; $('saveBtn').disabled=false; }
    return false; }
  $('saveBtn').addEventListener('click', save);
  document.addEventListener('keydown', e=>{ if((e.ctrlKey||e.metaKey) && e.key==='s' && $('listModal').hidden){ e.preventDefault(); save(); }
    if(e.altKey && !e.ctrlKey && (e.key==='n' || e.key==='N' || e.code==='KeyN')){ e.preventDefault(); $('newBtn').click(); } });   // Alt+N = 새 대관 (단체고객 응대와 같음)
  //  새 대관 — 적던 것이 있으면 묻고
  const leave = go => { if(dirty()) SY.ask('저장하지 않은 내용이 있습니다. 버리고 넘어갈까요?', go, '버리기'); else go(); };
  $('newBtn').addEventListener('click', ()=>leave(()=>{ $('listModal').hidden=true; newRec(true); history.replaceState(null, '', location.pathname); $('startQ').value=''; showStart(); window.scrollTo(0,0); }));   // 새 대관 = 첫 화면 「어느 업체인가요?」 로 (2026-12-31 운영팀 · 휴대폰 「다른 업체 찾기」 와 같음)
  window.addEventListener('beforeunload', e=>{ if(BASE && dirty()){ e.preventDefault(); e.returnValue=''; } });

  // ---------- 삭제 (사유 · 지운 표시) ----------
  //  삭제 = 대관 예약 목록의 줄마다 「삭제」 (2026-12-27 운영팀 「예약 내용의 삭제 버튼은 없애고 목록에」) — 남이 영업 담당인 예약은 못 지움(관리자는 됨) · 지금 열어 고치는 중이면 먼저 저장
  let delId='';
  const DEL_REASONS = ['고객 취소 (대관 취소)','일정 연기 · 날짜 다시 잡기로','다른 예약과 중복 등록','잘못 입력 · 테스트','다른 곳으로 결정 · 견적 후 진행 안 함','연락 두절','기타 (직접 입력)'];
  const otherOwn = r => { const o=String(r.owner||''); return o && me && o!==me && !(window.SY_TEAM && SY_TEAM.admin && SY_TEAM.admin()) ? o : ''; };
  function delAsk(id){ const r=items.find(x=>x.id===id && !x.deleted); if(!r) return;
    if(otherOwn(r)){ toast(`${otherOwn(r)}님 담당 예약이라 삭제할 수 없습니다.`); return; }
    if(cur && cur.id===id && !sameSnap(formSnap(), BASE)){ toast('이 예약을 지금 고치는 중입니다. 먼저 저장한 뒤 삭제해 주세요.'); return; }
    delId=id; $('delWho').textContent=r.org||'(업체 미정)'; $('delReason').innerHTML='<option value="">사유를 고르세요</option>'+DEL_REASONS.map(x=>`<option>${esc(x)}</option>`).join(''); $('delWhy').value=''; $('delErr').textContent=''; $('delModal').hidden=false; $('delReason').focus(); }
  //  사유 고르기 (2026-12-31 운영팀 「단체예약처럼 드롭다운」 · 단체 js/group/12-quote-stage-list.js DEL_REASONS 에서 대관에 맞지 않는 「인원이 줄어 …」 만 뺌) · 「기타」 = 직접 적음
  //  기록 글은 예전과 같음 — 「삭제 · 사유: 고른 사유 · 자세한 사유」(기타면 적은 글만) · 삭제된 대관 목록이 그대로 읽음
  $('delReason').addEventListener('change', ()=>{ $('delErr').textContent=''; if(/^기타/.test($('delReason').value)) $('delWhy').focus(); });
  $('delOk').addEventListener('click', async ()=>{ const reason=$('delReason').value, note=$('delWhy').value.trim().replace(/\s*\n\s*/g,' ');
    if(!reason){ $('delErr').textContent='삭제 사유를 골라 주세요'; $('delReason').focus(); return; }
    if(/^기타/.test(reason) && !note){ $('delErr').textContent='기타 사유를 적어 주세요'; $('delWhy').focus(); return; }
    const why = /^기타/.test(reason) ? note : reason + (note ? ` · ${note}` : '');
    const r=items.find(x=>x.id===delId && !x.deleted); if(!r) return; const b=$('delOk'), wasCur=!!cur && cur.id===r.id; b.disabled=true;
    try{ const it=itemOf(snapOf(r), r, '삭제 · 사유: '+why); const res=await SY.call({action:'put', item:it, base:String(r.updated||'')});
      if(res && res.conflict){ toast('그사이 다른 사람이 고쳤습니다. 다시 확인한 뒤 삭제해 주세요'); return; }
      await SY.call({action:'del', id:r.id}); if(SY.live) SY.live.post({t:'del', id:r.id});
      //  딸린 추후 과업 가운데 안 끝난 것도 함께 지움(지운 표시) — 안 그러면 없는 예약의 과업이 나의 할일에 남음 · 되살리면 자동 과업은 다시 생김 (2026-12-27)
      for(const t of tasksOf(r.id)){ if(isDone(taskD(t.r))) continue; try{ await SY.call({action:'del', id:t.r.id}); if(SY.live) SY.live.post({t:'del', id:t.r.id}); items=items.filter(x=>x.id!==t.r.id); }catch(_){} }
      items=items.filter(x=>x.id!==r.id); trash=null; $('delModal').hidden=true; if(wasCur){ $('listModal').hidden=true; newRec(); showStart(); } else paintList(); toast('삭제했습니다 · 대관 예약 목록의 휴지통에서 되살릴 수 있습니다'); }
    catch(e){ toast(e.code==='bad_key' ? SY.authFail() : '삭제하지 못했습니다'); }
    finally{ b.disabled=false; } });

  // ---------- 2열 · 3열 ----------
  function paintSide(){ paintHub(); paintNotes(); paintTasks(); if(!$('histModal').hidden) paintHist(); paintMobHead(); if(cur) docAutoDone(); }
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
    $('gdHub').querySelectorAll('[data-gd]').forEach(b=>{ const k=b.dataset.gd, at=docAt(st, k); b.classList.toggle('on', !!at);
      b.title = `${DOC[k][0]} · ${at ? DOC[k][2]+' '+atLab(at) : DOC[k][1]} · 눌러서 문서 창 열기`; }); }
  SY.help($('gdHelp'), ()=>'<p>대관 고객에게 보내는 문서 네 가지입니다. 누르면 문서 창이 열리고, 고객 링크를 복사해 보낼 수 있습니다.</p><ul><li>초록 ✓ = 고객이 신청서를 냄 · 안내서를 다 읽음 · 서약서에 서명함 · 사전답사를 신청함</li><li>고객이 대관 신청서를 내면 고른 대관 프로그램이 예약 내용에 더해지고 예약 메모에 한 줄 남습니다.</li><li>체크하면 추후 과업 「대관 신청서 보내기」 · 「대관 안내서 · 서약서 보내기」 · 「사전답사 신청서 보내기」 (고객 링크가 든 멘트)</li><li>신청서를 받기 전(신청서 체크도 없을 때) 안내서 · 서약서 · 사전답사를 체크하면 사유를 묻고, 사유는 예약 메모에 남습니다.</li><li>문서마다 받을 항목 · 글은 문서 창의 톱니에서 고칩니다(단체 문서와 따로).</li></ul>');
  //  예약 메모 (서버 noteAdd · 고객 문서가 더한 줄도) — 위 = 지난 기록 · 아래 = 적는 자리 (단체고객 응대와 같은 틀)
  //  저장하기 전 새 대관에도 메모를 적을 수 있음 (2026-12-26 밤 운영팀 「예약을 저장하지 않아도 예약 메모를 넣을 수 있도록」 · 단체와 같게): PEND 에 모아 두었다가 예약을 저장하면 그때 서버에(noteAdd) · 「저장」 노란 점
  let PEND = [];
  async function pendFlush(id){ const L=PEND; PEND=[]; let bad=0;
    for(const n of L){ try{ await SY.call({action:'noteAdd', id, text:n.text}); }catch(_){ bad++; } }
    if(L.length){ try{ const f=((await SY.list()).items||[]).find(x=>x.id===id); if(f && SY.live) SY.live.post({t:'put', item:f}); }catch(_){}   // 방금 저장하며 알린 줄(메모 없음)이 새 줄을 덮지 않게 서버 것으로 다시 알림
      await load(); if(bad) toast('메모 일부를 남기지 못했습니다'); } }
  function paintNotes(){ const h=cur ? hOf(live()) : {}, L=(Array.isArray(h.notes) ? h.notes : []).concat(cur ? [] : PEND);
    const box=$('noteList'), atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 30;
    box.innerHTML = L.map(n=>`<li class="note-it"><div class="note-h"><b class="note-when">${esc(atLab(n.t))}${n.by ? ' · '+esc(n.by) : ''}</b></div><div class="note-tx">${esc(n.text||'')}</div></li>`).join('');
    if(atEnd) box.scrollTop = box.scrollHeight; }
  async function memoSave(){ const t=$('memoBox').value.trim(); if(!t) return;
    if(!cur){ PEND.push({t:new Date().toISOString(), by:me, text:t}); $('memoBox').value=''; paintNotes(); $('noteList').scrollTop=$('noteList').scrollHeight; dirty(); return; }
    const b=$('memoSave'); b.disabled=true;
    try{ const r=await SY.call({action:'noteAdd', id:cur.id, text:t}); if(r && r.skipped==='same'){ toast('같은 메모가 이미 있습니다'); return; }
      $('memoBox').value=''; await load(); $('noteList').scrollTop=$('noteList').scrollHeight; toast('메모를 남겼습니다'); }
    catch(e){ toast(e.code==='bad_key' ? SY.authFail() : '남기지 못했습니다'); }
    finally{ b.disabled=false; } }
  $('memoSave').addEventListener('click', memoSave);
  $('memoBox').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.shiftKey && !e.isComposing && e.keyCode!==229){ e.preventDefault(); memoSave(); } });
  //  수정 기록 (창)
  function paintHist(){ const H=cur ? hOf(live()).h : null, L=Array.isArray(H) ? H.slice().reverse() : [];
    $('histBox').innerHTML = L.length ? L.map(x=>`<li><time>${esc(atLab(x.t))}</time><b>${esc(x.by||'')}</b>${esc(x.what||'')}</li>`).join('') : '<li>기록이 없습니다</li>'; }
  $('memoHistBtn').addEventListener('click', ()=>{ paintHist(); $('histModal').hidden=false; });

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
  const KEYS = ['apply','guide','pledge','visit'];
  let tabw = null;
  function openDoc(k){ docK=k; $('gdModal').hidden=false;
    if(!tabw && window.SY_TABWIN) tabw = SY_TABWIN.bind($('gdModal').querySelector('[role=dialog]'), {keys:()=>KEYS, cur:()=>docK, show:x=>{ docK=x; paintDoc(); }});
    paintDoc(); if(window.SY_TABWIN) SY_TABWIN.update($('gdModal').querySelector('[role=dialog]')); $('gdModal').querySelector('[role=dialog]').focus(); }
  function paintDoc(){ const k=docK, st=cur ? docState(cur.id) : null, at=docAt(st, k), v=st && st[k];
    $('gdTitle').textContent=DOC[k][0] + (cur && cur.org ? ' · '+cur.org : '');
    $('gdModal').querySelectorAll('[data-gdk]').forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.gdk===k)));
    $('gdSt').textContent = at ? `${DOC[k][2]} · ${atLab(at)}` : DOC[k][1]; $('gdSt').classList.toggle('on', !!at);
    $('gdGo').innerHTML = (k==='guide' || k==='pledge') ? SY.openIcon('id="gdGoBtn"', {label:`${DOC[k][0]} 보기 (고객 화면 · 새 창)`}) : '';
    { const nm=window.GD_CFG && GD_CFG.name ? GD_CFG.name(k, 'r') : ''; $('gdCfg').hidden=!nm; $('gdCfg').title=nm; $('gdCfg').setAttribute('aria-label', nm); }   // 톱니 = 그 문서의 설정 창 (단체와 같음 · js/gdoccfg.js)
    $('gdCopy').disabled = false;
    const row = (l, x) => x ? `<dt>${esc(l)}</dt><dd>${esc(x)}</dd>` : '';
    let body='';
    if(k==='apply'){ const d=v && v.d; body = d ? `<dl class="rc-dl">${row('낸 때', atLab(v.at))}${row('낸 횟수', v.n>1 ? v.n+'번' : '')}${row('업체명', d.org)}${row('담당자', [d.name, d.phone, d.email].filter(Boolean).join(' · '))}${row('대관일', d.date ? SY.dateDisp(d.date) : d.dateTbd ? '미정' : '')}${row('예정 인원', d.people ? d.people+'명' : d.peopleTbd ? '미정' : '')}${row('입장 · 퇴장', (d.tin || d.tout) ? `${d.tin||'미정'} ~ ${d.tout||'미정'}` : '')}${row('대관 프로그램', (d.progs||[]).join(', '))}${row('기타 내용', d.etc)}${row('결제 방법', d.pay ? d.pay+(d.payL ? ` (${d.payL})` : '') : '')}${row('현장 재결제', d.onsite ? '있음' : '')}${row('세금계산서 발행일', d.taxDate ? SY.dateDisp(d.taxDate) : '')}${row('차량', d.vehicle)}${row('미정 항목 답변일', d.tbdDate ? SY.dateDisp(d.tbdDate) : '')}${row('기타 문의', d.memo)}</dl>` : '<p class="hint">아직 낸 신청서가 없습니다</p>'; }
    else if(k==='guide') body = v ? `<dl class="rc-dl">${row('열람 완료', atLab(v.at))}</dl>` : '<p class="hint">아직 고객이 안내서를 다 읽지 않았습니다</p>';
    else if(k==='pledge') body = v ? `<dl class="rc-dl">${row('서명한 때', atLab(v.at))}${row('서명자', v.name)}${row('서약일', v.date)}</dl><div class="rc-sig" id="docSig"></div>` : '<p class="hint">아직 서명하지 않았습니다</p>';
    else if(k==='visit'){ const d=v && v.d; body = d ? `<dl class="rc-dl">${row('신청한 때', atLab(v.last||v.at))}${row('답사 희망일', d.date ? SY.dateDisp(d.date) : d.dateTbd ? '미정' : '')}${row('입장 시각', d.time || (d.timeTbd ? '미정' : ''))}${row('답사 인원', d.people ? d.people+'명' : d.peopleTbd ? '미정' : '')}${row('신청자', d.name)}${row('연락처', d.phone)}${row('요청 사항', d.memo)}${row('바뀐 점', (v.chg||[]).join('\n'))}</dl>` : '<p class="hint">아직 사전답사 신청이 없습니다</p>'; }
    $('gdBox').innerHTML=body;
    if(k==='pledge' && v && st.tok) SY.call({action:'gdocGet', t:st.tok, d:'pledge'}).then(j=>{ const b=$('docSig'); if(b && j && /^data:image\//.test(String(j.sig||''))) b.innerHTML=`<img src="${esc(j.sig)}" alt="서명">`; }).catch(()=>{}); }
  $('gdHub').addEventListener('click', e=>{ const b=e.target.closest('[data-gd]'); if(b){ openDoc(b.dataset.gd); return; }
    if(e.target.closest('#gdViewBtn')){ const st=cur ? docState(cur.id) : null; openDoc(KEYS.find(k=>docAt(st, k)) || 'apply'); } });
  $('gdModal').addEventListener('click', async e=>{
    const t=e.target.closest('[data-gdk]'); if(t){ docK=t.dataset.gdk; paintDoc(); return; }
    if(e.target.closest('#gdCopy')){ const b=$('gdCopy'); b.disabled=true;   // 저장 전 새 대관이면 지금 적은 것으로 예약을 먼저 저장하고 링크를 만듦 (2026-12-27 운영팀 「링크가 안 복사되니까 복사되게」)
      try{ if(!cur && !(await save())) return; const x=await tok(); if(!x) throw new Error('no_tok'); const ok=await SY.copy(url(docK, x)); toast(ok ? `${DOC[docK][0]} 고객 링크를 복사했습니다` : '복사하지 못했습니다'); }
      catch(x){ toast(x.code==='bad_key' ? SY.authFail() : '링크를 만들지 못했습니다'); } finally{ b.disabled=false; } return; }
    if(e.target.closest('#gdCfg')){ if(window.GD_CFG) GD_CFG.open(docK, {pre:'r', tok: async ()=>cur ? tok() : ''}); return; }
    if(e.target.closest('#gdGoBtn')){ const w=window.open('about:blank', '_blank'); try{ if(!cur && !(await save())) throw new Error('no_save'); const x=await tok(); const u=site(docK, x, true); if(w) w.location.href=u; else window.open(u, '_blank'); }catch(_){ if(w) w.close(); toast('열지 못했습니다'); } } });

  // ---------- 추후 과업 (손으로만 · 「개인업무」 줄 · 이 예약으로 이어짐 · 카드 모양은 단체고객 응대와 같음) ----------
  const taskD = r => { const h=hOf(r); return h.kind==='task' && h.d ? h.d : null; };
  const DR = {};   // 고치는 중인 과업 (저장 전) — id → d
  const draft = id => { if(DR[id]) return DR[id]; const r=items.find(x=>x.id===id), d=r && taskD(r); if(!d) return null; return (DR[id]=JSON.parse(JSON.stringify(d))); };
  const markTask = id => { const b=$('taskList').querySelector(`[data-tsave="${CSS.escape(id)}"]`); if(b) b.classList.add('dirty'); };
  const isDone = d => !!(d.done && d.done[d.due||'']);
  //  방금 저장한 줄을 목록에 넣기 — 이미 있으면 바꿔 끼움 (2026-12-31 운영팀 「신청서를 체크하면 추후과업이 2개 떴다가 1개로」: 저장 응답을 기다리는 사이 다시 받은 목록(load)에 그 과업이 이미 들어와 있으면 push 가 같은 과업을 하나 더 넣어, 다음에 받을 때까지 두 줄로 보였음)
  const keepItem = s => { const i=items.findIndex(x=>x.id===s.id); if(i>=0) items[i]={...items[i], ...s}; else items.push(s); };
  const tasksOf = id => items.filter((r, i, a)=>!r.deleted && r.callType==='개인업무' && (taskD(r)||{}).rent===id && a.findIndex(x=>x.id===r.id)===i).map(r=>({r, d:DR[r.id] || taskD(r)}))
    .sort((a,b)=>(+isDone(a.d) - +isDone(b.d)) || ((a.d.ord ?? 1e9) - (b.d.ord ?? 1e9)) || String(a.r.saved||'').localeCompare(String(b.r.saved||'')));
  const subsOf = d => (Array.isArray(d.subs) ? d.subs : []).map(s=>({id:s.id, title:s.title||s.t||'', done:!!(window.SY_TASK ? SY_TASK.subsOf(d, d.due||'') : ((d.subDone||{})[d.due||'']||{}))[s.id]}));
  const descHTML = d => { const C=d.auto && typeof tcOf==='function' ? tcOf(d.auto) : null, t=C && C.desc && cur ? tcFill(C.desc, snapOf(live()), {}).trim() : ''; return t ? `<div class="tk-chg tchg-line">${esc(t).replace(/\n/g,'<br>')}</div>` : ''; };   // 과업 보조 설명(추후과업 관리 A) — 저장하지 않고 그릴 때마다 설정에서
  //  자동 과업의 메모(복사 멘트)를 복사하는 단추 (2026-12-27 운영팀 「신청서 · 안내서&서약서 · 사전답사 멘트를 복사할 버튼 · 단체예약처럼」) — 메모 칸에 지금 적힌 글 그대로(저장 전 고친 것도) · 글자는 단체와 같게 보내기 과업 = 「멘트 복사」 · 그 밖 = 「문구 복사」
  const COPY_MENT = new Set(['rasend','rdsend','rvsend']);
  function paintTasks(){
    if(document.documentElement.classList.contains('sy-sorting')) return;
    if(!cur){ $('taskList').innerHTML=''; return; }
    const L=tasksOf(cur.id), names=members.length ? members : [me];
    $('taskList').innerHTML = L.map(({r, d})=>{ const id=esc(r.id), ok=isDone(d), late=!ok && d.due && d.due<today(), who=SY.ownersOf ? SY.ownersOf(d, r) : SY.names(d.owners||d.owner);
      return `<li class="task${ok ? ' done' : ''}${late ? ' late' : ''}" data-id="${id}">
      <div class="task-h">${SY.dragHandle('끌어서 순서 바꾸기')}<span class="task-c"><input type="checkbox" data-tk="${id}" title="체크하면 완료"${ok ? ' checked' : ''}><input class="ttl" data-tttl="${id}" value="${esc(d.title)}" data-ime="ko" spellcheck="false" autocomplete="off" title="${esc(d.title)}"></span><span class="tctl">${SY.whoBtn({names, sel:who, cls:'twho', attrs:`data-twho="${id}"`, def:'담당 없음', title:'담당 고르기'})}
        <label class="tdue" title="마감일 · 바꿀 수 있음">마감 <input type="date" data-tdue="${id}" value="${esc(d.due||'')}"></label><button type="button" class="tsave${DR[r.id] ? ' dirty' : ''}" data-tsave="${id}" title="이 과업의 고친 내용(제목 · 마감일 · 담당 · 메모 · 세부 과제)을 지금 저장">저장</button><button type="button" class="del" data-tdel="${id}" title="이 과업 삭제 (확인 뒤)" aria-label="과업 삭제">×</button></span></div>
      ${descHTML(d)}<div class="tsubs">${subsOf(d).map(s=>`<div class="tsub-row"><label class="tsub${s.done ? ' on' : ''}"><input type="checkbox" data-xsub="${id}|${esc(s.id)}"${s.done ? ' checked' : ''}> ${esc(s.title)}</label><button type="button" class="tsub-del" data-xdel="${id}|${esc(s.id)}" title="세부 과제 빼기">×</button></div>`).join('')}<div class="tsub-add"><input data-ime="ko" data-xadd="${id}" placeholder="+ 세부 과제 추가 (적고 Enter)" autocomplete="off"><button type="button" class="btn" data-xaddbtn="${id}">추가</button></div></div>
      <textarea data-tm="${id}" placeholder="메모">${esc(d.memo||'')}</textarea>${d.auto && String(d.memo||'').trim() ? `<div class="tbtn"><button type="button" class="btn" data-tcopy="${id}">${COPY_MENT.has(d.auto) ? '멘트 복사' : '문구 복사'}</button></div>` : ''}${d.auto==='tax' ? taxExtra() : ''}
    </li>`; }).join('');
    SY.enhanceDates($('taskList')); }
  //  세금계산서 과업: 올린 사업자등록증 · 통장사본 내려받기 (단체 세금계산서 과업과 같음 · 통장사본 = 설정 줄 bankcopy · 단체 화면에서 올림)
  const DL_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>';
  function taxExtra(){ const r=cur && live(), biz=r ? (Array.isArray(dOf(r).bizFiles) ? dOf(r).bizFiles : []) : [], bk=items.find(x=>x.id==='bankcopy' && !x.deleted), bf=(bk && hOf(bk).files) || {};
    const a=[...biz.map(f=>`<a class="tx-file" href="${esc(f.url)}" target="_blank" rel="noopener" title="사업자등록증 · ${esc(f.name)}">${esc(f.name)}</a>`),
      ...[['saw','사유원 통장사본'],['shi','신라철강 통장사본']].filter(([k])=>bf[k] && bf[k].url).map(([k, l])=>`<a class="btn sm tx-dl" href="${esc(bf[k].url)}" target="_blank" rel="noopener" title="${l} 내려받기">${DL_SVG}${l}</a>`)];
    return a.length ? `<div class="tx-biz rc-taxx">${a.join('')}</div>` : ''; }
  if(SY.sortable) SY.sortable($('taskList'), {item:'.task', handle:'.sy-drag', onEnd: async rows=>{
    const ids=rows.map(li=>li.dataset.id);
    for(let i=0;i<ids.length;i++){ const r=items.find(x=>x.id===ids[i]), d0=r && taskD(r); if(!d0 || d0.ord===i) continue;
      if(DR[ids[i]]) DR[ids[i]].ord=i;
      try{ await taskPut(r, {...d0, ord:i}, '', true); }catch(_){} }
    paintTasks(); }});
  $('taskAdd').addEventListener('submit', async e=>{ e.preventDefault();
    const title=$('taskAddIn').value.trim(); if(!title){ $('taskAddIn').focus(); return; }
    if(!cur){ if(!(await save())) return; }
    const who=[owner || me], now=new Date().toISOString(), org=cur.org||'대관', ord=tasksOf(cur.id).length;
    const d={title, repeat:'none', due:today(), memo:'', subs:[], list:'운영', rent:cur.id, ord, link:{href:'rentcs.html?open='+encodeURIComponent(cur.id), src:'대관 · '+org}}; SY.setOwners(d, who);
    const it={id:SY.newId('', 5), callType:'개인업무', saved:now, takenBy:me, owner:d.owner, summary:`${title} · ${org}`.slice(0,120), history:JSON.stringify({kind:'task', d, log:[{at:now, by:me, what:'추가 (대관고객 응대 · '+org+')'}]})};
    try{ const res=await SY.call({action:'put', item:it}); const s={...it, updated:(res && res.updated)||''}; if(SY.live) SY.live.post({t:'put', item:s}); keepItem(s);
      $('taskAddIn').value=''; paintTasks(); }
    catch(x){ toast(x.code==='bad_key' ? SY.authFail() : '더하지 못했습니다'); } });
  async function taskPut(r, d, what, quiet, org){ const now=new Date().toISOString(), h=hOf(r), log=(Array.isArray(h.log) ? h.log : []).concat(what ? [{at:now, by:me, what}] : []).slice(-60);
    const it={...r, owner:d.owner||r.owner, summary:`${d.title} · ${org || (cur && cur.org) || '대관'}`.slice(0,120), history:JSON.stringify({...h, kind:'task', d, log})}; delete it.updated;
    const res=await SY.call({action:'put', item:it, base:String(r.updated||'')}); if(res && res.conflict){ await load(); throw Object.assign(new Error('conflict'), {code:'conflict'}); }
    const s={...it, updated:(res && res.updated)||''}; if(SY.live) SY.live.post({t:'put', item:s}); const i=items.findIndex(x=>x.id===s.id); if(i>=0) items[i]=s; if(!quiet) paintTasks(); }
  //  고치기 — 제목 · 마감 · 메모 · 세부 과제는 카드의 「저장」으로 · 완료 체크는 바로 저장
  $('taskList').addEventListener('input', e=>{ const t=e.target;
    if(t.dataset.tttl){ const D=draft(t.dataset.tttl); if(D){ D.title=t.value; markTask(t.dataset.tttl); } }
    if(t.dataset.tm){ const D=draft(t.dataset.tm); if(D){ D.memo=t.value; markTask(t.dataset.tm); } } });
  $('taskList').addEventListener('change', async e=>{ const t=e.target;
    if(t.dataset.tdue){ const D=draft(t.dataset.tdue); if(D){ D.due=t.value||today(); markTask(t.dataset.tdue); } return; }
    if(t.dataset.xsub){ const [id, sid]=t.dataset.xsub.split('|'), D=draft(id); if(!D) return; const day=D.due||'', sd={...(D.subDone||{})}, cur0={...(SY_TASK ? SY_TASK.subsOf(D, day) : (sd[day]||{}))};
      if(t.checked) cur0[sid]=1; else delete cur0[sid]; sd[day]=cur0; D.subDone=sd; markTask(id); t.closest('.tsub').classList.toggle('on', t.checked); return; }
    if(t.dataset.tk){ const id=t.dataset.tk, r=items.find(x=>x.id===id), d0=r && (DR[id] || taskD(r)); if(!d0) return;
      const d={...d0, done:{...(d0.done||{})}}, k=d.due||''; if(t.checked) d.done[k]={at:new Date().toISOString(), by:me}; else delete d.done[k];
      if(d.auto==='paycheck' && t.checked && cur && !PL.linkSent && !BASE.linkSent){ t.checked=false; toast('결제링크 전송을 먼저 체크해 주세요. (결제링크를 보내기 전에는 입금 확인을 할 수 없습니다)'); return; }
      t.disabled=true; try{ await taskPut(r, d, t.checked ? '완료' : '완료 취소'); delete DR[id]; paintTasks(); if(d.auto==='linksend' || d.auto==='paycheck') await payFromTask(d.auto==='linksend' ? 'linkSent' : 'paidAt', t.checked); }catch(x){ t.checked=!t.checked; toast(x.code==='conflict' ? '그사이 다른 사람이 고쳤습니다. 다시 눌러 주세요' : '저장하지 못했습니다'); } finally{ t.disabled=false; } } });
  const subAdd = id => { const inp=$('taskList').querySelector(`[data-xadd="${CSS.escape(id)}"]`), v=inp && inp.value.trim(), D=draft(id); if(!v || !D) return;
    D.subs=[...(Array.isArray(D.subs) ? D.subs : []), {id:SY.newId('s', 3), title:v}]; paintTasks(); markTask(id); const n=$('taskList').querySelector(`[data-xadd="${CSS.escape(id)}"]`); if(n) n.focus(); };
  $('taskList').addEventListener('keydown', e=>{ const t=e.target; if(t.dataset.xadd && e.key==='Enter' && !e.isComposing && e.keyCode!==229){ e.preventDefault(); subAdd(t.dataset.xadd); } });
  $('taskList').addEventListener('click', async e=>{
    { const cb=e.target.closest('[data-tcopy]'); if(cb){ const ta=cb.closest('.task').querySelector('textarea[data-tm]'), v=ta ? ta.value.trim() : ''; if(!v){ toast('복사할 글이 없습니다'); return; } toast(await SY.copy(v) ? `${cb.textContent.replace(' 복사','')}를 복사했습니다` : '복사하지 못했습니다. 다시 눌러 주세요'); return; } }
    const a=e.target.closest('[data-xaddbtn]'); if(a){ subAdd(a.dataset.xaddbtn); return; }
    const x=e.target.closest('[data-xdel]'); if(x){ const [id, sid]=x.dataset.xdel.split('|'), D=draft(id); if(!D) return; D.subs=(D.subs||[]).filter(s=>s.id!==sid); paintTasks(); markTask(id); return; }
    const sv=e.target.closest('[data-tsave]'); if(sv){ const id=sv.dataset.tsave, r=items.find(q=>q.id===id), D=DR[id]; if(!r || !D){ toast('고친 내용이 없습니다'); return; }
      if(!String(D.title||'').trim()){ toast('과업 이름을 넣어 주세요'); return; }
      sv.disabled=true; try{ await taskPut(r, D, '고침'); delete DR[id]; paintTasks(); toast('과업을 저장했습니다'); }catch(q){ toast(q.code==='conflict' ? '그사이 다른 사람이 고쳤습니다. 다시 저장해 주세요' : '저장하지 못했습니다'); } finally{ sv.disabled=false; } return; }
    const b=e.target.closest('[data-tdel]'); if(!b) return; const r=items.find(q=>q.id===b.dataset.tdel), d=r && taskD(r); if(!d) return;
    SY.ask(`「${esc(d.title)}」 과업을 삭제할까요?`, async ()=>{ try{ await SY.call({action:'del', id:r.id}); if(SY.live) SY.live.post({t:'del', id:r.id}); items=items.filter(q=>q.id!==r.id); delete DR[r.id]; paintTasks(); toast('과업을 삭제했습니다'); if(d.auto && d.rent) autoXAdd(d.rent, d.auto); }catch(q){ toast('삭제하지 못했습니다'); } }, '삭제'); });
  //  자동 과업을 직접 지우면 그 예약에 적어 둠(d.autoX) — 다음 저장 때 다시 생기지 않게 (그 체크를 다시 켜거나 결제 방식을 바꾸면 풀림)
  async function autoXAdd(rid, k){ const r=items.find(x=>x.id===rid && !x.deleted); if(!r) return; const S=snapOf(r); if(S.autoX.includes(k)) return; S.autoX=[...S.autoX, k];
    try{ const it=itemOf(S, r, ''), res=await SY.call({action:'put', item:it, base:String(r.updated||'')}); if(res && res.conflict) return;
      const saved={...it, updated:(res && res.updated)||''}; if(SY.live) SY.live.post({t:'put', item:saved}); const i=items.findIndex(x=>x.id===saved.id); if(i>=0) items[i]=saved; if(cur && cur.id===rid){ cur=saved; AUTOX=S.autoX.slice(); if(BASE) BASE.autoX=S.autoX.slice(); dirty(); } }catch(_){} }

  // ---------- 자동 추후 과업 (2026-12-26 밤 운영팀 「결제 · 견적서 · 거래명세서 · 문서 허브 체크로 추후과업이 나오도록 · 단체예약과 동일하게」) ----------
  //  단체(js/group/09-tasks.js syncAutoTasks)와 같은 조건 · 같은 이름 — 대관 과업은 「개인업무」 줄(d.rent = 이 예약 · d.auto = 아래 열쇠)이라 나의 할일에도 그대로 · 「저장」 할 때 맞춤
  //   조건이 생기면 과업을 만들고(담당 = 영업 담당 · 없으면 나 · 마감 = 오늘 · 입금 확인 = 결제링크 보낸 다음날) · 조건이 없어지면 안 끝난 과업은 지움(끝낸 것은 남김)
  //   결제링크 전송 · 입금 확인 = 예약 내용의 체크와 서로 맞춤 · 신청서 · 안내서 · 서약서 · 사전답사 보내기 = 고객이 내면(서명 · 신청) 저절로 끝남 · 문서 보내기 과업의 메모 = 고객 링크가 든 멘트
  const DOC_SUBS = { quote:[['make','견적서 생성'],['send','견적서 전송'],['nas','견적서 NAS에 업로드']], stmt:[['make','거래명세서 생성'],['send','거래명세서 전송'],['nas','거래명세서 NAS에 업로드']] };
  const RENT_AUTO = { rasend:'대관 신청서 보내기', rdsend:'대관 안내서 · 서약서 보내기', rvsend:'사전답사 신청서 보내기', quote:'견적서 발급', stmt:'거래명세서 발급', tax:'세금계산서 발행', linksend:'결제링크 전송', paycheck:'입금 확인' };
  const nextDay = v => { const d=new Date(v||Date.now()); d.setDate(d.getDate()+1); return SY.ymd(d); };
  const ymdDot = v => v ? `${v.replace(/-/g,'.')} (${'일월화수목금토'[new Date(v+'T00:00').getDay()]})` : '';
  //  추후과업 관리 (머리줄 「추후과업 관리」 · 2026-12-27 운영팀 「단체예약과 동일한 형태로 · 관리에서 고친 것이 실제 추후과업에도 반영되게」)
  //   창 = 단체 「추후과업 메시지 관리」(js/taskcfg.js)와 같은 틀 · 같은 이름표(#tcfgModal · tcfg-* — 모양은 css/group.css): 과업 이름 · 알림 켜기 / 세부 과업 / 언제 생길지 · 마감 · 담당 / 문구(A 과업 보조 설명 · B 복사 멘트) / ＋ 새 과업(조건을 골라 더함)
  //   저장 = 공유 기록 한 줄(id renttaskcfg · 통화 구분 「대관과업설정」)의 수정 기록 칸 {b:{과업열쇠:{title, off, who, subs, memo, desc, due}}, c:[{id, title, conds, due, subs, memo, desc, who, off}], at, by} — 원래 과업은 처음 값과 다른 칸만
  //   실제 과업과 맞추기 = 과업마다 「설정에서 온 값」(d.cfg: title · subs · memo · who · due)을 적어 두고, 지금 값이 그것과 같은 칸(사람이 과업에서 직접 고치지 않은 칸)만 새 설정으로 바꿈 · 끝난 과업 · 고치는 중인 과업은 그대로
  //     저장하면 모든 대관 예약의 안 끝난 자동 과업에 바로(cfgSyncAll) · 예약을 열 때 · 저장할 때도(syncAuto) · 과업 보조 설명(A)은 저장하지 않고 그릴 때마다 설정에서 읽음
  //   문구의 바꿔 넣는 말: TC_VARS
  const TC_ID='renttaskcfg', TC_TYPE='대관과업설정';
  const TC_MEMO = {
    rasend:SY_APPLYMENT.DEF.rent,   // 처음 멘트는 공통 js/common/26-apply-ment.js 한 곳 (2026-12-31 · 첫 화면 「대관예약 신청서 링크」 · 고객 응대 멘트 화면도 같은 멘트)
    rdsend:'[사유원] 대관 안내서 및 서약서 송부\n안녕하세요, 사유원입니다.\n\n대관을 신청해 주셔서 감사합니다.\n대관의 최종 등록을 위해 대관 안내서와 서약서를 보내드립니다.\n(안내서 링크 : {안내서링크})\n(서약서 링크 : {서약서링크})',
    rvsend:'[사유원] 사전 답사 신청서 송부\n안녕하세요, 사유원입니다.\n\n대관 전 사전 답사를 원하시면 아래 링크에서 사전 답사 신청서를 작성해 주세요.\n(링크 : {사전답사링크})',
    tax:'[세금계산서] {업체명}\n1. 금액\n- 사유원 :       원\n- 신라 :       원\n2. 사업자 등록증 : 파일 첨부\n3. 이메일 : {이메일}\n4. 발행일 : {발행일}\n5. 실제 대관일 : {대관일}\n감사합니다~' };
  const TC_VARS = [['업체명','대관 예약의 업체명','푸른숲 촬영팀'],['대관일','대관일을 점 날짜로','2027.01.15 (금)'],['입장시간','입장 시각','10:00'],['인원','예정 인원','25명'],['담당자','고객 쪽 담당자(맨 위 한 사람)','김담당'],['담당자연락처','고객 쪽 담당자의 이름(전화번호)','김담당(010-0000-0000)'],['이메일','담당자 이메일 중 맨 위','sample@example.com'],['결제방식','결제 방식','세금계산서'],['발행일','세금계산서 발행일(비면 대관일)을 점 날짜로','2027.01.18 (월)'],['영업담당','영업 담당','김영업'],
    ['신청서링크','이 예약 전용 대관 신청서 링크','https://…/rapply.html?t=…'],['안내서링크','이 예약 전용 대관 안내서 링크','https://…/gdoc.html?d=guide&t=…'],['서약서링크','이 예약 전용 대관 서약서 링크','https://…/gdoc.html?d=pledge&t=…'],['사전답사링크','이 예약 전용 사전 답사 신청서 링크','https://…/visit.html?t=…']];
  const TC_WHEN = { rasend:'문서 허브의 신청서를 체크하면', rdsend:'문서 허브의 안내서 · 서약서를 체크하면', rvsend:'문서 허브의 사전답사를 체크하면', quote:'견적서를 체크하면', stmt:'거래명세서를 체크하면', tax:'결제 방식이 세금계산서이면', linksend:'결제 방식이 결제링크이면', paycheck:'결제 방식이 결제링크이면' };
  const TC_AUTODONE = { rasend:'고객이 대관 신청서를 내면 저절로 체크', rdsend:'고객이 서약서에 서명하면 저절로 체크', rvsend:'고객이 사전답사 신청서를 내면 저절로 체크', linksend:'예약 내용의 「결제링크 전송」 체크와 서로 맞춤', paycheck:'예약 내용의 「입금 확인」 체크와 서로 맞춤' };
  //  조건 (새 과업 · 모두 맞을 때 생김) [열쇠, 이름, 값(S), 고르는 값]
  const TC_CONDS = [ ['wantApply','문서 허브의 신청서를 체크하면', S=>S.wantApply], ['wantGdoc','문서 허브의 안내서 · 서약서를 체크하면', S=>S.wantGdoc], ['wantVisit','문서 허브의 사전답사를 체크하면', S=>S.wantVisit],
    ['wantQuote','견적서를 체크하면', S=>S.wantQuote], ['wantStmt','거래명세서를 체크하면', S=>S.wantStmt], ['pay','결제 방식이', S=>S.pay, ['결제링크','현장 결제','세금계산서','수기카드','기타','미정']],
    ['stage','단계가', S=>S.stage, ['예약상담','예약확정']], ['date','대관일이 있으면', S=>!!S.date], ['tbd','미정 항목이 있으면', S=>S.tbd.length>0], ['prog','대관 프로그램에', S=>S.progs, PROGS] ];
  const TC_DUE = [['made','과업이 생긴 날 ○일 뒤'],['visit','대관일 ○일 전'],['linkNext','결제링크 보낸 다음날'],['tbdDate','미정 항목 답변일']], TC_N_DUE = new Set(['made','visit']);
  const tcDefDue = k => ({base: k==='paycheck' ? 'linkNext' : 'made', n:0});
  const tcDefSubs = k => (DOC_SUBS[k]||[]).map(x=>x[1]);
  const tcRow = () => items.find(x=>x.id===TC_ID && !x.deleted) || null;
  const tcCfg = () => { const h=hOf(tcRow()); return { b:h.b && typeof h.b==='object' ? h.b : {}, c:Array.isArray(h.c) ? h.c.filter(c=>c && c.id) : [] }; };
  const tcDueNorm = (d, def) => d && TC_DUE.some(x=>x[0]===d.base) ? {base:d.base, n:TC_N_DUE.has(d.base) ? Math.max(0, parseInt(d.n)||0) : 0} : def;
  const tcSubsClean = L => (Array.isArray(L) ? L : []).map(s=>String(s||'').trim()).filter(Boolean).slice(0,12);
  const tcNorm = (k, c, builtin) => ({ title:String(c.title||'').trim().slice(0,40), off:!!c.off, who:SY.names(String(c.who||'')).join(', '), subs:Array.isArray(c.subs) ? tcSubsClean(c.subs) : (builtin ? tcDefSubs(k) : []),
    memo:typeof c.memo==='string' ? c.memo : (builtin ? TC_MEMO[k]||'' : ''), desc:String(c.desc||''), due:tcDueNorm(c.due, builtin ? tcDefDue(k) : {base:'made', n:0}),
    conds:(Array.isArray(c.conds) ? c.conds : []).filter(q=>q && TC_CONDS.some(y=>y[0]===q.k)).map(q=>({k:q.k, v:String(q.v||'')})) });
  //  지금 설정 (과업 열쇠 → 이름 · 끔 · 담당 · 세부 과업 · 문구 · 마감) — 없는 열쇠(지워진 새 과업)는 null
  const tcOf = k => { const C=tcCfg(); let n=null; if(RENT_AUTO[k]) n=tcNorm(k, C.b[k]||{}, true); else { const c=C.c.find(x=>x.id===k); if(c) n=tcNorm(k, c, false); }
    return n && {...n, title:n.title || RENT_AUTO[k] || '(이름 없는 과업)', who:SY.names(n.who)}; };
  const condOk = (q, S) => { const x=TC_CONDS.find(y=>y[0]===q.k); if(!x) return false; const v=x[2](S); return Array.isArray(x[3]) ? (Array.isArray(v) ? v.includes(q.v) : v===q.v) : !!v; };
  //  이 예약에 있어야 하는 자동 과업 열쇠 — 예약취소면 없음 · 추후과업 관리에서 끈 과업 · 이 예약에서 직접 지운 과업(d.autoX)은 뺌
  const autoWant = S => S.stage==='예약취소' ? [] : [S.wantApply && 'rasend', S.wantGdoc && 'rdsend', S.wantVisit && 'rvsend', S.wantQuote && 'quote', S.wantStmt && 'stmt', S.pay==='세금계산서' && 'tax', S.pay==='결제링크' && 'linksend', S.pay==='결제링크' && 'paycheck',
    ...tcCfg().c.filter(c=>tcNorm(c.id, c, false).conds.every(q=>condOk(q, S))).map(c=>c.id)].filter(k=>k && tcOf(k) && !tcOf(k).off && !(S.autoX||[]).includes(k));
  const tcFill = (tpl, S, links) => { const c0=(S.contacts||[])[0]||{}, email=((S.contacts||[]).find(c=>c.email)||{}).email;
    const V={ 업체명:S.org||'(업체명)', 대관일:ymdDot(S.date)||'(대관일)', 입장시간:S.tin||'', 인원:S.people ? S.people+'명' : '', 담당자:c0.name||'', 담당자연락처:c0.name ? c0.name+(c0.phone ? `(${c0.phone})` : '') : (c0.phone||''), 이메일:email||'(담당자 이메일)', 결제방식:S.pay||'', 발행일:ymdDot(S.taxDate||S.date)||'(대관일)', 영업담당:S.owner||'',
      신청서링크:links.apply||'(신청서 링크)', 안내서링크:links.guide||'(안내서 링크)', 서약서링크:links.pledge||'(서약서 링크)', 사전답사링크:links.visit||'(사전답사 링크)' };
    return String(tpl||'').replace(/\{([^{}]+)\}/g, (m, k)=>k in V ? V[k] : m); };
  const autoMemo = (id, S, links) => { const C=tcOf(id); return C ? tcFill(C.memo, S, links||{}) : ''; };
  const dueOf = (k, S, made) => { const C=tcOf(k), d=(C && C.due) || {base:'made', n:0}, t=today();
    if(d.base==='visit' && S.date){ const x=new Date(S.date+'T00:00'); x.setDate(x.getDate()-d.n); const v=SY.ymd(x); return v<t ? t : v; }
    if(d.base==='linkNext') return nextDay(S.linkSent || made || Date.now());
    if(d.base==='tbdDate' && S.tbdDate) return S.tbdDate;
    const x=new Date(made || Date.now()); if(d.base==='made') x.setDate(x.getDate()+d.n); return SY.ymd(x); };
  const autoTasks = id => items.filter(r=>!r.deleted && r.callType==='개인업무' && (taskD(r)||{}).rent===id && (taskD(r)||{}).auto);
  const linksOfTok = t => t ? {apply:url('apply', t), guide:url('guide', t), pledge:url('pledge', t), visit:url('visit', t)} : null;
  const needLinks = k => { const C=tcOf(k); return !!C && /링크\}/.test(C.memo); };
  //  과업 하나에 지금 설정을 입힘 → 바뀐 d (바뀐 것이 없으면 null) · links 가 null 이면(링크를 아직 모름) 링크가 든 문구는 건드리지 않음
  function cfgApply(r, S, links){ const d=taskD(r), C=d && tcOf(d.auto); if(!C || isDone(d) || DR[r.id]) return null;
    const whoNow=SY.names(SY.ownersOf ? SY.ownersOf(d, r) : (d.owners||d.owner)), subsNow=(Array.isArray(d.subs) ? d.subs : []).map(s=>String(s.title||s.t||''));
    const p=d.cfg || {title:RENT_AUTO[d.auto]||d.title, subs:tcDefSubs(d.auto), memo:typeof d.memoAuto==='string' ? d.memoAuto : d.memo, who:whoNow, due:d.due||''};   // 예전 과업(d.cfg 없음) = 처음 값에서 온 것으로 봄
    const n={...d}, c2={title:p.title, subs:(p.subs||[]).slice(), memo:p.memo, who:(p.who||[]).slice(), due:p.due}; let ch=false;
    if(d.title===p.title){ c2.title=C.title; if(d.title!==C.title){ n.title=C.title; ch=true; } }
    if(same(subsNow, p.subs||[])){ c2.subs=C.subs.slice(); if(!same(subsNow, C.subs)){ const old=(Array.isArray(d.subs) ? d.subs : []), sid=t=>((DOC_SUBS[d.auto]||[]).find(x=>x[1]===t)||[])[0];
      n.subs=C.subs.map((t, i)=>{ const o=old.find(s=>String(s.title||s.t||'')===t); return o ? o : {id:sid(t) || SY.newId('s', 3), title:t}; }); ch=true; } }
    if(links || !needLinks(d.auto)){ const m=tcFill(C.memo, S, links||{}); if((d.memo||'')===(p.memo||'')){ c2.memo=m; if((d.memo||'')!==m){ n.memo=m; ch=true; } } }
    { const w=C.who.length ? C.who : [S.owner || me].filter(Boolean); if(same(whoNow, p.who||[])){ c2.who=w.slice(); if(!same(whoNow, w)){ SY.setOwners(n, w); ch=true; } } }
    { const du=dueOf(d.auto, S, r.saved); if((d.due||'')===(p.due||'')){ c2.due=du; if((d.due||'')!==du){ const sd={...(d.subDone||{})}; if(sd[d.due||'']){ sd[du]=sd[d.due||'']; delete sd[d.due||'']; n.subDone=sd; } n.due=du; ch=true; } } }
    { const src='대관 · '+(S.org||'대관'); if(d.link && d.link.src!==src){ n.link={...d.link, src}; ch=true; } }   // 업체명이 바뀌면 나의 할일의 그 곳 단추 이름도
    if(!ch && same(d.cfg||null, c2)) return null;
    n.cfg=c2; n.memoAuto=c2.memo; return n; }
  //  한 번에 하나씩 차례로(겹쳐 부르면 뒤의 것이 기다렸다가 그때의 최신 줄로 다시 맞춤 — 건너뛰지 않음)
  let autoQ=Promise.resolve();
  const syncAuto = rec => (autoQ = autoQ.then(()=>syncAuto1(rec)).catch(()=>{}));
  async function syncAuto1(rec, quiet){ if(!rec) return; rec = items.find(x=>x.id===rec.id && !x.deleted) || rec; if(rec.deleted) return;
    { const S=snapOf(rec), want=autoWant(S), have=autoTasks(rec.id), now=new Date().toISOString(), org=rec.org||'대관', who0=[S.owner || me].filter(Boolean);
      let links=null; const st=docState(rec.id);
      if(st && st.tok) links=linksOfTok(st.tok);
      else if(cur && cur.id===rec.id && want.some(needLinks)){ try{ links=linksOfTok(await tok()); }catch(_){} }
      let ord=tasksOf(rec.id).length, n=0;
      for(const k of want){ if(have.some(r=>taskD(r).auto===k)) continue;
        const C=tcOf(k), who=C.who.length ? C.who : who0, sid=t=>((DOC_SUBS[k]||[]).find(x=>x[1]===t)||[])[0], memo=tcFill(C.memo, S, links||{}), due=dueOf(k, S, now);
        const d={title:C.title, repeat:'none', due, memo, memoAuto:memo, subs:C.subs.map((t, i)=>({id:sid(t) || 'c'+i, title:t})), list:'운영', rent:rec.id, auto:k, ord:ord++, cfg:{title:C.title, subs:C.subs.slice(), memo, who:who.slice(), due},
          link:{href:'rentcs.html?open='+encodeURIComponent(rec.id), src:'대관 · '+org}}; SY.setOwners(d, who);
        const it={id:SY.newId('', 5), callType:'개인업무', saved:now, takenBy:me, owner:d.owner, summary:`${d.title} · ${org}`.slice(0,120), history:JSON.stringify({kind:'task', d, log:[{at:now, by:me, what:'자동 과업 (대관고객 응대 · '+org+')'}]})};
        const res=await SY.call({action:'put', item:it}); const s2={...it, updated:(res && res.updated)||''}; if(SY.live) SY.live.post({t:'put', item:s2}); keepItem(s2); n++; }
      for(const r of have){ const d=taskD(r); if(want.includes(d.auto) || isDone(d)) continue;
        try{ await SY.call({action:'del', id:r.id}); if(SY.live) SY.live.post({t:'del', id:r.id}); items=items.filter(q=>q.id!==r.id); delete DR[r.id]; }catch(_){} }
      //  결제링크 전송 · 입금 확인 = 예약의 체크와 맞춤
      for(const [k, f] of [['linksend','linkSent'],['paycheck','paidAt']]){ const r=want.includes(k) && autoTasks(rec.id).find(x=>taskD(x).auto===k); if(!r) continue; const d=taskD(r), on=!!S[f];
        if(on===isDone(d)) continue; const d2={...d, done:{...(d.done||{})}}; if(on) d2.done[d.due||'']={at:S[f], by:me}; else delete d2.done[d.due||''];
        try{ await taskPut(r, d2, on ? '완료 (예약 내용 체크)' : '완료 취소 (예약 내용 체크)', true, org); }catch(_){} }
      //  안 끝난 자동 과업에 지금 설정 · 지금 예약 값(이름 · 세부 과업 · 문구 · 담당 · 마감)을 입힘
      for(const r of autoTasks(rec.id)){ const d2=cfgApply(r, S, links); if(d2){ try{ await taskPut(r, d2, '', true, org); }catch(_){} } }
      if(n && !quiet) toast(`추후 과업 ${n}개를 만들었습니다`);
      paintTasks(); } }
  //  설정을 저장한 뒤: 모든 대관 예약의 자동 과업을 바로 맞춤 (끈 과업 · 지운 새 과업은 빠지고 · 켠 과업 · 새 과업은 생기고 · 안 끝난 과업은 새 이름 · 세부 과업 · 문구 · 담당 · 마감으로)
  //   고객 링크가 아직 없는 다른 예약의 링크 문구는 「(신청서 링크)」 로 들어갔다가 그 예약을 열 때 진짜 링크로 바뀜
  async function cfgSyncAll(){ for(const R of items.filter(x=>x.callType===TYPE && !x.deleted)){ try{ await syncAuto1(R, true); }catch(_){} } paintTasks(); }

  // ---------- 추후과업 관리 창 ----------
  let tcDraft=null, tcSaved='', tcOn='', tcQ='';
  const tcItems = () => tcDraft ? [...Object.keys(RENT_AUTO).map(id=>({T:'b:'+id, id, c:tcDraft.b[id], builtin:true})), ...tcDraft.c.map((c, i)=>({T:'c:'+i, id:c.id, c, builtin:false}))] : [];
  const tcName = it => String(it.c.title||'').trim() || (it.builtin ? RENT_AUTO[it.id] : '(이름 없는 과업)');
  const tcLabel = it => tcName(it)+(it.c.off ? ' · 끔' : '');
  const tcCondTxt = conds => (conds||[]).map(q=>{ const x=TC_CONDS.find(y=>y[0]===q.k); return !x ? '' : Array.isArray(x[3]) ? `${x[1]} ${q.v||'?'}` : x[1]; }).filter(Boolean).join(' · ');
  const tcMatch = it => { const q=tcQ.toLowerCase(); return !q || `${tcName(it)} ${it.builtin ? TC_WHEN[it.id] : tcCondTxt(it.c.conds)} ${it.c.who||'영업 담당'}`.toLowerCase().includes(q); };
  const tcTarget = T => !tcDraft || !T ? null : T.startsWith('b:') ? tcDraft.b[T.slice(2)]||null : tcDraft.c[+T.slice(2)]||null;
  const tcTA = (attr, v, ph, rows) => `<textarea class="tcfg-in" ${attr} data-ime="ko" rows="${rows||5}" placeholder="${esc(ph||'')}">${esc(v||'')}</textarea>`;
  function tcModal(){ let m=$('tcfgModal'); if(m) return m;
    m=document.createElement('div'); m.className='sy-set'; m.id='tcfgModal'; m.hidden=true;
    m.innerHTML=`<section class="sy-setwin tcfg-win" role="dialog" aria-modal="true" aria-labelledby="tcfgTitle" tabindex="-1">
      <h2 class="sy-setttl" id="tcfgTitle">추후과업 관리</h2>
      <div class="sy-settop"><small class="hint" id="tcfgMsg"></small><button type="button" class="btn" data-tcfgadd>＋ 새 과업</button><button type="button" class="btn primary" data-tcfgsave>저장</button></div>
      <button type="button" class="win-x" data-tcfgclose title="닫기 (Esc)" aria-label="닫기">×</button>
      <div class="sy-setbody" id="tcfgBody"></div>
    </section>`;
    document.body.appendChild(m);
    SY.setWin(m, {alerts:'renttask', navTop:'<input id="tcfgQ" class="tcfg-q" type="search" placeholder="과업 찾기 (이름 · 조건 · 담당)" data-ime="ko" autocomplete="off" aria-label="과업 찾기">', onShow:k=>{ if(k===tcOn) return; tcPendSubs(); tcOn=k; tcPaint(); }});
    m.addEventListener('input', e=>{ const t=e.target; if(t.id==='tcfgQ'){ tcQ=t.value.trim(); tcPaintList(); return; } tcSet(t); });
    m.addEventListener('change', e=>{ if(tcSet(e.target, true)) tcPaint(); });
    m.addEventListener('keydown', e=>{ const t=e.target; if(t.dataset && t.dataset.tsubnew && e.key==='Enter' && !e.isComposing && e.keyCode!==229){ e.preventDefault(); tcSubAdd(t); } });
    m.addEventListener('click', async e=>{ const c=s=>e.target.closest(s);
      if(c('[data-tcfgclose]')){ if(tcDraft && JSON.stringify(tcDraft)!==tcSaved && !(await SY.yes('저장하지 않은 내용이 있습니다. 닫을까요?', '닫기'))) return; tcClose(); return; }
      if(c('[data-tcfgsave]')){ tcSave(); return; }
      if(c('[data-tcfgadd]')){ tcPendSubs(); tcDraft.c.push({id:'x'+SY.newId('', 4), title:'', off:false, who:'', subs:[], memo:'', desc:'', due:{base:'made', n:0}, conds:[{k:'stage', v:'예약확정'}]}); tcOn='c:'+(tcDraft.c.length-1); tcPaint(); const i=m.querySelector('.tcfg-title'); if(i) i.focus(); return; }
      let b=c('[data-tsubdel]'); if(b){ const [T, i]=b.dataset.tsubdel.split('|'), x=tcTarget(T); if(x){ x.subs.splice(+i, 1); tcPaint(); } return; }
      b=c('[data-tccadd]'); if(b){ const x=tcTarget(b.dataset.tccadd); if(x){ x.conds.push({k:'date', v:''}); tcPaint(); } return; }
      b=c('[data-tccdel]'); if(b){ const [T, i]=b.dataset.tccdel.split('|'), x=tcTarget(T); if(x){ x.conds.splice(+i, 1); tcPaint(); } return; }
      b=c('[data-tcdel]'); if(b){ const i=+b.dataset.tcdel.slice(2), x=tcDraft.c[i]; if(!x) return; if(!(await SY.yes(`「${x.title||'(이름 없는 과업)'}」 과업을 삭제할까요?`, '삭제'))) return; tcDraft.c.splice(i, 1); tcOn='b:rasend'; tcPaint(); } });
    return m; }
  function tcEdHTML(T, c, builtin, id){ const due=c.due, subs=c.subs||[], conds=c.conds||[];
    const condRow=(q, j)=>{ const x=TC_CONDS.find(y=>y[0]===q.k)||TC_CONDS[0];
      return `<div class="tcfg-cond"><span class="tcfg-and">${j ? '그리고' : '만약'}</span><select class="sy-sel" data-tcc="${T}|${j}|k">${TC_CONDS.map(y=>`<option value="${y[0]}"${y[0]===x[0] ? ' selected' : ''}>${esc(y[1])}</option>`).join('')}</select>`
        + (Array.isArray(x[3]) ? `<select class="sy-sel" data-tcc="${T}|${j}|v">${x[3].map(o=>`<option${o===q.v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>` : '')
        + `<button type="button" class="del" data-tccdel="${T}|${j}" title="이 조건 빼기">×</button></div>`; };
    return `<div class="tcfg-ed">
    <div class="tcfg-card tcfg-top">
      <div class="tcfg-name"><input class="tcfg-in tcfg-title" data-tf="${T}|title" data-ime="ko" maxlength="40" value="${esc(c.title||'')}" placeholder="${esc(builtin ? RENT_AUTO[id] : '과업 이름')}" aria-label="과업 이름">
        <span class="sy-asw"><label class="sy-alon" title="끄면 이 과업이 생기지 않고, 안 끝난 과업은 빠짐"><input type="checkbox" data-tf="${T}|on"${c.off ? '' : ' checked'}><span>알림 켜기</span></label></span></div>
      <div class="tcfg-meta">${builtin && String(c.title||'').trim() && String(c.title).trim()!==RENT_AUTO[id] ? `<span class="hint">처음 이름: ${esc(RENT_AUTO[id])}</span>` : ''}<span class="sp"></span>${builtin ? '' : `<button type="button" class="btn sm" data-tcdel="${T}">이 과업 삭제</button>`}</div>
    </div>
    <div class="tcfg-card"><h4 class="sy-ttl"><span>세부 과업</span><button type="button" class="sy-help" data-tcdone aria-label="이 과업이 언제 체크되는지">?</button></h4>
      <div class="tcfg-subs">${subs.map((s, i)=>`<span class="tcfg-sub"><span class="tcfg-n">${i+1}</span><input class="tcfg-in" data-tsub="${T}|${i}" data-ime="ko" value="${esc(s)}"><span class="tag hand">직접 체크</span><button type="button" class="del" data-tsubdel="${T}|${i}" title="이 세부 과업 빼기">×</button></span>`).join('')}<span class="tcfg-sub"><span class="tcfg-n">＋</span><input class="tcfg-in" data-tsubnew="${T}" data-ime="ko" placeholder="세부 과업 더하기 (적고 Enter)"></span></div>
    </div>
    <div class="tcfg-card"><h4>언제 생기고 · 언제까지 · 누구에게</h4>
      <div class="tcfg-when">
        <div class="tcfg-wl"><div class="tcfg-lab">언제 생길지</div>${builtin ? `<div class="tcfg-fixed">${esc(TC_WHEN[id])}</div>` : `<div class="tcfg-conds">${conds.map(condRow).join('') || '<span class="hint">모든 대관 예약</span>'}</div><button type="button" class="btn sm" data-tccadd="${T}">＋ 조건 더하기</button>`}</div>
        <div class="tcfg-wr"><div class="tcfg-lab">마감</div><div class="tcfg-due"><select class="sy-sel" data-tf="${T}|dueBase">${TC_DUE.map(([k, l])=>`<option value="${k}"${k===due.base ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>${TC_N_DUE.has(due.base) ? `<input data-tf="${T}|dueN" inputmode="numeric" data-ime="num" value="${esc(due.n??0)}" style="width:56px"> 일` : ''}</div></div>
        <div class="tcfg-wh"><div class="tcfg-lab">담당</div>${SY.whoBtn({sel:SY.names(c.who), names:members.length ? members : [me], def:'영업 담당', attrs:`data-tfwho="${T}"`, cls:'tcfg-who sy-sel'})}</div>
      </div>
    </div>
    <div class="tcfg-card"><h4 class="sy-ttl"><span>문구</span><button type="button" class="sy-help" data-tchelp aria-label="과업 보조 설명과 복사 멘트의 차이">?</button></h4>
      <div class="tcfg-vars"><span class="tcfg-vh">바꿔 넣는 말</span><div class="tcfg-chips">${TC_VARS.map(v=>`<span class="tcfg-chip" title="${esc(`{${v[0]}} — ${v[1]}\n예: ${v[2]}`)}">{${esc(v[0])}}</span>`).join('')}</div></div>
      <div class="tcfg-two">
        <label><span class="tcfg-lh"><span class="hb a">A</span> 과업 보조 설명</span>${tcTA(`data-tf="${T}|desc"`, c.desc, '예: {대관일} 대관 · {담당자연락처}', 5)}</label>
        <label><span class="tcfg-lh"><span class="hb b">B</span> 복사 멘트</span>${tcTA(`data-tf="${T}|memo"`, c.memo, '예: [세금계산서] {업체명} …', 5)}</label>
      </div>
    </div>
  </div>`; }
  function tcPaintList(){ const m=$('tcfgModal'); if(!m || !tcDraft) return;
    tcItems().forEach(it=>{ const b=m.querySelector(`.sy-setnav [data-setgo="${CSS.escape(it.T)}"]`), s=m.querySelector(`.sy-setsec[data-sec="${CSS.escape(it.T)}"]`), lab=tcLabel(it), hide=!tcMatch(it) && it.T!==tcOn;
      if(b){ if(b.textContent!==lab) b.textContent=lab; b.hidden=hide; } if(s){ s.dataset.label=lab; if(hide) s.dataset.hide='1'; else delete s.dataset.hide; } });
    m.querySelector('[data-tcfgsave]').classList.toggle('dirty', JSON.stringify(tcDraft)!==tcSaved); }
  function tcPaint(){ if(!tcDraft) return; const m=$('tcfgModal'), body=$('tcfgBody'), L=tcItems(); if(!L.some(it=>it.T===tcOn)) tcOn=L[0].T;
    body.innerHTML = L.map(it=>`<section class="sy-setsec" data-sec="${esc(it.T)}" data-label="${esc(tcLabel(it))}" data-group="나의 할일 과업 ${L.length}" data-nohead${!tcMatch(it) && it.T!==tcOn ? ' data-hide="1"' : ''}>${it.T===tcOn ? tcEdHTML(it.T, it.c, it.builtin, it.id) : ''}</section>`).join('');
    m.querySelector('.sy-setwin').dataset.setOn = tcOn; SY.setWin(m);
    const it=L.find(x=>x.T===tcOn);
    SY.help(body.querySelector('[data-tcdone]'), ()=>`<p><b>과업 체크</b> — ${esc((it.builtin && TC_AUTODONE[it.id]) || '직접 체크')}</p><p><b>세부 과업</b> — 모두 직접 체크</p>`);
    SY.help(body.querySelector('[data-tchelp]'), ()=>'<p><b>A 과업 보조 설명</b> — 과업 이름 바로 아래에 늘 보이는 짧은 글 (읽기만 함)</p><p><b>B 복사 멘트</b> — 과업의 메모 칸에 들어가는 글 (고객 · 담당자에게 보낼 글 · 과업에서 고칠 수 있음)</p>'+(it.builtin && it.id==='rasend' ? '<p>이 복사 멘트는 첫 화면 「대관예약 신청서 링크」 를 누를 때도 같은 글로 복사됩니다 (그때는 {신청서링크} 만 채워짐)</p>' : ''));
    tcPaintList(); }
  //  칸 → 초안 (다시 그려야 하면 true)
  function tcSet(el, done){ if(!tcDraft || !el.dataset) return false;
    if(el.dataset.tf){ const [T, f]=el.dataset.tf.split('|'), c=tcTarget(T); if(!c) return false;
      if(f==='title') c.title=el.value; else if(f==='on'){ c.off=!el.checked; } else if(f==='desc') c.desc=el.value; else if(f==='memo') c.memo=el.value.replace(/\r\n?/g,'\n');
      else if(f==='dueBase'){ c.due={base:el.value, n:TC_N_DUE.has(el.value) ? (c.due.n||0) : 0}; tcPaintList(); return true; }
      else if(f==='dueN') c.due={...c.due, n:Math.max(0, parseInt(el.value)||0)};
      tcPaintList(); return false; }
    if(el.dataset.tsub){ const [T, i]=el.dataset.tsub.split('|'), c=tcTarget(T); if(c){ c.subs[+i]=el.value; tcPaintList(); } return false; }
    if(el.dataset.tcc){ const [T, j, w]=el.dataset.tcc.split('|'), c=tcTarget(T), q=c && c.conds[+j]; if(!q) return false;
      if(w==='k'){ q.k=el.value; const x=TC_CONDS.find(y=>y[0]===q.k); q.v=Array.isArray(x[3]) ? x[3][0] : ''; tcPaintList(); return true; }
      q.v=el.value; tcPaintList(); return false; }
    return false; }
  function tcSubAdd(el){ const v=el.value.trim(), c=tcTarget(el.dataset.tsubnew); if(!v || !c) return; c.subs.push(v); el.value=''; tcPaint(); const n=$('tcfgModal').querySelector('[data-tsubnew]'); if(n) n.focus(); }
  const tcPendSubs = () => { const m=$('tcfgModal'); if(m) m.querySelectorAll('[data-tsubnew]').forEach(el=>{ const v=el.value.trim(), c=tcTarget(el.dataset.tsubnew); if(v && c){ c.subs.push(v); el.value=''; } }); };
  function tcOpen(){ const C=tcCfg();
    tcDraft={ b:Object.fromEntries(Object.keys(RENT_AUTO).map(k=>[k, tcNorm(k, C.b[k]||{}, true)])), c:C.c.map(c=>({id:c.id, ...tcNorm(c.id, c, false)})) };
    Object.keys(RENT_AUTO).forEach(k=>{ if(tcDraft.b[k].title===RENT_AUTO[k]) tcDraft.b[k].title=''; });
    tcSaved=JSON.stringify(tcDraft); tcQ=''; const m=tcModal(); $('tcfgQ').value=''; if(!tcTarget(tcOn)) tcOn='b:rasend';
    const h=hOf(tcRow()); $('tcfgMsg').textContent = h.at ? `마지막 저장 ${atLab(h.at)}${h.by ? ' · '+h.by : ''}` : '';
    tcPaint(); m.hidden=false; m.querySelector('.sy-setwin').focus({preventScroll:true}); document.dispatchEvent(new Event('sy-setopen')); }
  function tcClose(){ const m=$('tcfgModal'); if(m) m.hidden=true; tcDraft=null; }
  //  초안 → 저장할 모양 (원래 과업은 처음 값과 다른 칸만)
  function tcPack(){ const b={};
    Object.keys(RENT_AUTO).forEach(k=>{ const c=tcDraft.b[k], o={}, t=String(c.title||'').trim(), subs=tcSubsClean(c.subs), memo=String(c.memo||'').replace(/\s+$/,'');
      if(t && t!==RENT_AUTO[k]) o.title=t.slice(0,40); if(c.off) o.off=1; if(SY.names(c.who).length) o.who=SY.names(c.who).join(', ');
      if(!same(subs, tcDefSubs(k))) o.subs=subs; if(memo!==(TC_MEMO[k]||'')) o.memo=memo.slice(0,3000); if(String(c.desc||'').trim()) o.desc=String(c.desc).trim().slice(0,500);
      if(!same(tcDueNorm(c.due, tcDefDue(k)), tcDefDue(k))) o.due=tcDueNorm(c.due, tcDefDue(k)); if(Object.keys(o).length) b[k]=o; });
    const c=tcDraft.c.map(x=>({id:x.id, title:String(x.title||'').trim().slice(0,40), conds:x.conds.map(q=>({k:q.k, v:q.v})), due:tcDueNorm(x.due, {base:'made', n:0}), subs:tcSubsClean(x.subs), memo:String(x.memo||'').replace(/\s+$/,'').slice(0,3000), desc:String(x.desc||'').trim().slice(0,500), who:SY.names(x.who).join(', '), ...(x.off ? {off:1} : {})}));
    return {b, c}; }
  async function tcSave(){ if(!tcDraft) return; tcPendSubs(); const m=$('tcfgModal'), btn=m.querySelector('[data-tcfgsave]');
    const bad=tcDraft.c.find(x=>!String(x.title||'').trim()); if(bad){ tcOn='c:'+tcDraft.c.indexOf(bad); tcPaint(); toast('새 과업의 이름을 넣어 주세요'); const i=m.querySelector('.tcfg-title'); if(i) i.focus(); return; }
    if(JSON.stringify(tcDraft)===tcSaved){ tcClose(); return; }
    const P=tcPack(), r=tcRow(), now=new Date().toISOString(); btn.disabled=true;
    try{ const it={id:TC_ID, callType:TC_TYPE, saved:(r && r.saved) || now, takenBy:me, summary:'대관 추후과업 설정', history:JSON.stringify({kind:'renttaskcfg', b:P.b, c:P.c, at:now, by:me})};
      const res=await SY.call({action:'put', item:it, base:r ? String(r.updated||'') : ''});
      if(res && res.conflict){ toast('그사이 다른 사람이 저장했습니다. 창을 닫고 다시 열어 주세요'); await load(); return; }
      const saved={...it, updated:(res && res.updated)||''}; if(SY.live) SY.live.post({t:'put', item:saved}); const i=items.findIndex(x=>x.id===TC_ID); if(i>=0) items[i]=saved; else items.push(saved);
      tcSaved=JSON.stringify(tcDraft); $('tcfgMsg').textContent=`마지막 저장 ${atLab(now)} · ${me}`; tcPaintList();
      await (autoQ = autoQ.then(cfgSyncAll).catch(()=>{}));
      toast('추후과업 설정을 저장했습니다 · 추후 과업에 반영했습니다'); }
    catch(e){ toast(e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다'); }
    finally{ btn.disabled=false; } }
  $('tcfgBtn').addEventListener('click', tcOpen);
  //  고객이 문서를 내면(신청서 제출 · 서약서 서명 · 사전답사 신청) 그 「보내기」 과업을 저절로 끝냄
  let docBusy=false;
  async function docAutoDone(){ if(docBusy || !cur) return; const st=docState(cur.id); if(!st) return;
    const L=autoTasks(cur.id).filter(r=>{ const d=taskD(r), k={rasend:'apply', rdsend:'pledge', rvsend:'visit'}[d.auto]; return k && !isDone(d) && docAt(st, k); }); if(!L.length) return;
    docBusy=true; try{ for(const r of L){ const d=taskD(r), d2={...d, done:{...(d.done||{}), [d.due||'']:{at:new Date().toISOString(), by:'고객 문서'}}}; try{ await taskPut(r, d2, '완료 (고객이 문서를 냄)', true); }catch(_){} } paintTasks(); } finally{ docBusy=false; } }
  //  문서 허브 체크 · 견적서 · 거래명세서 체크 = 누르는 대로 저장하고 추후 과업을 바로 만듦/뺌 (2026-12-27 운영팀 「문서허브에도 체크를 하면 추후과업이 뜨게」 · 단체와 같게)
  //   저장한 예약 = 그 체크만 저장(다른 고친 칸은 그대로 · 「저장」 노란 점도 그대로) · 저장 전 새 대관 = 지금 적은 것까지 예약을 저장
  const WANT_CK = {wantApply:'ckRApply', wantGdoc:'ckRDoc', wantVisit:'ckRVisit', wantQuote:'ckQuote', wantStmt:'ckStmt'};
  const WANT_AUTO = {wantApply:'rasend', wantGdoc:'rdsend', wantVisit:'rvsend', wantQuote:'quote', wantStmt:'stmt'};
  let wantBusy=Promise.resolve();
  const wantNow = k => (wantBusy = wantBusy.then(async ()=>{ const on=$(WANT_CK[k]).checked;
    if(lockOwner) return; if(!cur){ await save(); return; }
    const r=live(); if(!r) return; const S=snapOf(r); if(S[k]===on) return; S[k]=on; if(on){ S.autoX=S.autoX.filter(x=>x!==WANT_AUTO[k]); AUTOX=AUTOX.filter(x=>x!==WANT_AUTO[k]); }
    try{ const it=itemOf(S, r, `${LAB[k]} ${on ? '체크' : '해제'}`), res=await SY.call({action:'put', item:it, base:String(r.updated||'')});
      if(res && res.conflict){ toast('그사이 다른 사람이 고쳤습니다. 다시 열어 주세요'); await load(); return; }
      const saved={...it, updated:(res && res.updated)||''}; if(SY.live) SY.live.post({t:'put', item:saved}); const i=items.findIndex(x=>x.id===saved.id); if(i>=0) items[i]=saved; cur=saved;
      BASE[k]=on; BASE.autoX=S.autoX.slice(); dirty(); await syncAuto(saved); }
    catch(_){ toast('체크를 저장하지 못했습니다'); } }).catch(()=>{}));
  $('gdHub').addEventListener('change', e=>{ const k=e.target.dataset && e.target.dataset.want; if(k){ dirty(); wantNow(k); } });
  //  신청서를 안 냈고 신청서 체크도 없으면 안내서 · 서약서 · 사전답사 체크는 사유를 받아야 (단체 js/group/21-doc-hub.js 와 같음) — 사유 = 예약 메모 한 줄
  let whyCk=null;
  [['ckRDoc','안내서 · 서약서'],['ckRVisit','사전답사']].forEach(([id, lab])=>{ const c=$(id);
    c.addEventListener('click', ev=>{ if(!c.checked) return; const st=cur ? docState(cur.id) : null;
      if((st && st.apply) || $('ckRApply').checked) return;
      ev.preventDefault(); whyCk={c, lab}; $('gdWhyIn').value=''; $('gdWhyWhat').textContent=`${lab} — 대관 신청서를 아직 받지 않았습니다`; $('gdWhyModal').hidden=false; setTimeout(()=>$('gdWhyIn').focus(), 0); }); });
  $('gdWhyOk').addEventListener('click', async ()=>{ const w=whyCk; if(!w){ $('gdWhyModal').hidden=true; return; }
    const why=$('gdWhyIn').value.trim().replace(/\s*\n\s*/g,' '); if(!why){ $('gdWhyIn').focus(); toast('사유를 적어 주세요.'); return; }
    const text=`[${w.lab}] 신청서 없이 진행 — ${why}`; $('gdWhyModal').hidden=true; whyCk=null; w.c.checked=true; dirty();
    if(!cur) PEND.push({t:new Date().toISOString(), by:me, text}); else { try{ await SY.call({action:'noteAdd', id:cur.id, text}); await load(); }catch(_){ toast('사유를 메모에 남기지 못했습니다'); } }
    paintNotes(); wantNow(w.c.dataset.want); });
  $('gdWhyIn').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('gdWhyOk').click(); } });
  //  추후 과업 「결제링크 전송」 · 「입금 확인」 을 체크하면 예약 내용의 그 체크도 (단체와 같음 · 다른 고친 칸은 그대로 두고 그 값만 바로 저장)
  async function payFromTask(f, on){ const r=live(); if(!r) return; const S=snapOf(r), at=on ? new Date().toISOString() : '';
    if(S.pay!=='결제링크') return; S[f]=at; if(f==='linkSent' && !on) S.paidAt='';
    try{ const it=itemOf(S, r, `${LAB[f]} ${on ? '체크' : '해제'} (추후 과업)`), res=await SY.call({action:'put', item:it, base:String(r.updated||'')});
      if(res && res.conflict){ toast('그사이 다른 사람이 고쳤습니다. 다시 열어 주세요'); await load(); return; }
      const saved={...it, updated:(res && res.updated)||''}; if(SY.live) SY.live.post({t:'put', item:saved}); const i=items.findIndex(x=>x.id===saved.id); if(i>=0) items[i]=saved; cur=saved;
      PL[f]=at; BASE[f]=at; if(f==='linkSent' && !on){ PL.paidAt=''; BASE.paidAt=''; } paintPay(); dirty(); syncAuto(saved).catch(()=>{}); }
    catch(_){ toast('예약 내용의 체크를 저장하지 못했습니다'); } }

  // ---------- 대관 예약 목록 · 삭제된 대관 ----------
  const progLab = r => { const p=progsOf(r), e=dOf(r).progEtc; return p.map(x=>x==='기타' && e ? `기타(${e})` : x).join(', '); };
  function paintList(){ const q=$('listSearch').value.trim();
    const L=items.filter(isRent).filter(r=>{ if(!q) return true; const s=[r.org, r.owner, progLab(r), ...ctsOf(r).map(c=>`${c.name} ${c.phone}`)].join(' '); return SY.fuzzy ? SY.fuzzy(s, q)>0 : s.includes(q); })
      .sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')) || String(b.saved||'').localeCompare(String(a.saved||'')));
    $('listSum').textContent = `${L.length}건`;
    $('listBody').innerHTML = L.length ? L.map(r=>{ const s=stageOf(r); return `<tr class="r${cur && cur.id===r.id ? ' cur' : ''}" data-open="${esc(r.id)}" tabindex="0"><td>${r.date ? esc(SY.dateDisp(r.date)) : '미정'}</td><td><span class="tag st-${esc(s)}">${esc(s)}</span></td><td><b>${esc(r.org||'(업체 미정)')}</b></td><td>${esc(r.contact||'')}</td><td>${r.people ? esc(r.people)+'명' : ''}</td><td>${esc(progLab(r))}</td><td class="owner">${esc(r.owner||'')}</td><td>${esc(atLab(r.saved).slice(5))}</td><td><button type="button" class="btn sm" data-del="${esc(r.id)}">삭제</button></td></tr>`; }).join('')
      : '<tr><td colspan="9">대관 예약이 없습니다</td></tr>'; }
  $('listOpenBtn').addEventListener('click', ()=>{ $('listModal').hidden=false; paintList(); $('listSearch').focus(); });
  $('listSearch').addEventListener('input', paintList);
  const pick = e => { const db=e.target.closest('[data-del]'); if(db){ if(e.type==='click') delAsk(db.dataset.del); return; } const tr=e.target.closest('[data-open]'); if(!tr) return; const r=items.find(x=>x.id===tr.dataset.open); if(!r) return;
    leave(()=>{ $('listModal').hidden=true; openRec(r); }); };
  $('listBody').addEventListener('click', pick);
  $('listBody').addEventListener('keydown', e=>{ if(e.key==='Enter') pick(e); });
  let trash=null;
  function paintTrash(){ $('trBody').innerHTML = trash===null ? '<tr><td colspan="5">불러오는 중</td></tr>'
    : trash.length ? trash.map(r=>{ const L=hOf(r).h||[], w=[...L].reverse().find(x=>String(x.what||'').startsWith('삭제 · 사유: '));
        return `<tr><td>${esc(atLab(r.deleted))}</td><td>${r.date ? esc(SY.dateDisp(r.date)) : ''}</td><td><b>${esc(r.org||'')}</b></td><td>${esc(w ? w.what.slice(8) : '')}</td><td><button type="button" class="btn sm" data-restore="${esc(r.id)}">되살리기</button></td></tr>`; }).join('')
    : '<tr><td colspan="5">삭제된 대관 예약이 없습니다</td></tr>'; }
  $('trashBtn').addEventListener('click', async ()=>{ trash=null; paintTrash(); $('trashModal').hidden=false;
    try{ const j=await SY.call({action:'deleted'}); trash=(j.items||[]).filter(r=>r.callType===TYPE); }catch(e){ trash=[]; toast('불러오지 못했습니다'); }
    paintTrash(); });
  $('trBody').addEventListener('click', async e=>{ const b=e.target.closest('[data-restore]'); if(!b) return; const r=(trash||[]).find(x=>x.id===b.dataset.restore); if(!r) return; b.disabled=true;
    try{ const it=itemOf(snapOf(r), r, '되살림'); const res=await SY.call({action:'put', item:it}); const s={...it, updated:(res && res.updated)||''}; if(SY.live) SY.live.post({t:'put', item:s});
      trash=trash.filter(x=>x.id!==r.id); items=[...items.filter(x=>x.id!==r.id), s]; paintTrash(); paintList(); toast('되살렸습니다'); syncAuto(s); }
    catch(x){ b.disabled=false; toast('되살리지 못했습니다'); } });

  // ---------- 관리 (대관 안내서 · 서약서 · 사전답사 신청서 — 단체 것과 따로 · js/gdoccfg.js) ----------

  // ---------- 대관 규정 및 상품 보기 (2026-12-28 운영팀 「단체예약처럼 대관규정을 볼 수 있게」) ----------
  //  2열 「대관 규정 및 상품」 칸 = 항목마다 단추 → 단체 화면 「예약 현황」 창(#bookModal)과 같은 틀의 큰 창: 왼쪽 찾기 · 항목 / 오른쪽 모든 칸의 표
  //  자료 = 대관 규정 및 상품(rent.html)과 같은 기록 줄 rentdb (js/rentrule.js SY_RENT.fromItems — 아무도 고치지 않았으면 같은 처음 내용) · 보기만 · 고치기는 ↗ 로 그 화면을 새 탭에서
  let ruleFocus=null;
  const ruleRows = () => SY_RENT.fromItems(items).rows;
  function paintRule(){ const L=ruleRows(), box=$('rcRuleBtns'); if(!box) return;
    const html=L.length ? L.map(r=>{ const n=SY_RENT.first(r.item)||'항목'; return `<button type="button" class="da-btn" data-rule="${esc(r.id)}" title="${esc(n)}">${esc(n)}</button>`; }).join('') : '<span class="none">항목이 없습니다.</span>';
    if(box.innerHTML!==html) box.innerHTML=html;
    if(!$('ruleModal').hidden) paintRuleWin(); }
  function paintRuleWin(){ const all=ruleRows(), q=$('ruleQ').value, L=all.filter(r=>SY_RENT.hit(r, q));
    $('ruleSum').textContent=`${all.length}개`;
    $('ruleN').textContent=q.trim() ? `찾은 항목 ${L.length}개` : '';
    $('ruleNav').innerHTML=L.map(r=>`<button type="button" class="rc-rnav-b${ruleFocus===r.id?' on':''}" data-rulego="${esc(r.id)}">${esc(SY_RENT.first(r.item)||'항목')}</button>`).join('') || '<span class="none">찾은 항목이 없습니다.</span>';
    const cell = (k, v) => k==='price' ? SY_RENT.price(v) : k==='place' ? SY_RENT.chips(v) : SY_RENT.block(v);
    $('ruleBody').innerHTML=L.map(r=>`<tr data-ruleid="${esc(r.id)}"${ruleFocus===r.id?' class="on"':''}><td class="c-item"><b>${esc(SY_RENT.first(r.item))}</b>${SY_RENT.lines(r.item).slice(1).map(s=>`<small>${esc(s)}</small>`).join('')}</td>`
      + [['basis','산출 기준'],['price','기준 금액'],['extra','추가 대관 · 추가 항목'],['place','장소'],['note','기타 조건']].map(([k,l])=>`<td class="c-${k}" data-l="${l}">${cell(k, r[k])}</td>`).join('')+'</tr>').join('')
      || `<tr><td colspan="6" class="empty">${q.trim()?'찾은 항목이 없습니다.':'항목이 없습니다.'}</td></tr>`; }
  function ruleGo(id){ ruleFocus=id; paintRuleWin(); const tr=$('ruleBody').querySelector(`tr[data-ruleid="${CSS.escape(id)}"]`), tw=$('ruleTw');
    if(!tr) return; if(tw && tw.scrollHeight>tw.clientHeight+2){ const th=tw.querySelector('thead'); tw.scrollTop = tr.offsetTop - (th ? th.offsetHeight : 0); } else tr.scrollIntoView({block:'start'}); }   // PC = 표 상자 안 · 휴대폰 = 창 안
  function openRule(id){ $('ruleQ').value=''; ruleFocus=id||null; $('ruleModal').hidden=false; $('ruleTw').scrollTop=0; paintRuleWin();
    if(id) requestAnimationFrame(()=>ruleGo(id)); $('ruleModal').querySelector('[role=dialog]').focus(); }
  $('ruleBtns').insertAdjacentHTML('afterbegin', SY.openIcon('target="_blank" rel="noopener"', {href:'rent.html', label:'대관 규정 및 상품 화면에서 고치기'}));
  $('rcRuleBtns').addEventListener('click', e=>{ const b=e.target.closest('[data-rule]'); if(b) openRule(b.dataset.rule); });
  $('ruleNav').addEventListener('click', e=>{ const b=e.target.closest('[data-rulego]'); if(b) ruleGo(b.dataset.rulego); });
  $('ruleQ').addEventListener('input', paintRuleWin);
  $('ruleClose').onclick=()=>{ $('ruleModal').hidden=true; };

  // ---------- 창 닫기 (× · Esc 는 공통) ----------
  document.addEventListener('click', e=>{ const x=e.target.closest('.modal [data-x]'); if(x) x.closest('.modal').hidden=true; });

  newRec(true);
  if(!OPEN_ID) showStart();
  load();
})();
