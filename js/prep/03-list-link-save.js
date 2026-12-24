// ▣ js/prep/03-list-link-save.js — ② · ③ 목록 만들기 + 단체예약 연결 · ④ 표에서 고친 것 → 저장
// ===================== ② · ③ 목록 만들기 + 단체예약 연결 =====================
const dayGroups = () => state ? groups.filter(r=>String(r.date||'').slice(0,10)===state.date) : [];
const recPhones = r => String(r.phone||'').split(/\s*\/\s*/).map(digits).filter(p=>p.length>=9);
const recNames = r => [r.org, ...String(r.contact||'').split(/\s*\/\s*/)].map(norm).filter(Boolean);
function autoLink(x, dg, used){
  const ph=digits(x.phone), nm=norm(x.name.replace(/\(.*?\)/g,'')), pn=norm((x.name.match(/\((.+?)\)/)||[])[1]||'');
  const cands=dg.filter(r=>!used.has(r.id));
  return (ph.length>=9 && cands.find(r=>recPhones(r).includes(ph))) || cands.find(r=>recNames(r).some(n=>n && (n===nm || (pn && (n.includes(pn)||pn.includes(n)))))) || null;
}
const shortProd = p => { const m=p.match(/\(관람,\s*(.+)\)/); if(m) return m[1].replace(/^사담\s*/,'').replace(/^몽몽마방\s*/,'').replace(/\s/g,''); const t=p.match(/관람\((\d\d):00~18:00\)/); return t ? (t[1]==='13'?'오후 관람':'관람') : p; };
const isGroupName = s => /^[^()]+\(\s*(?!개인|대리)[가-힣A-Za-z ]{2,12}\s*\)\s*$/.test(String(s||'').trim());   // 「산청군청(고영현)」 = 단체명(담당자) → 단체 (2026-11-19)
const fmtT = v => { const m=String(v||'').match(/(\d{1,2})\s*:?\s*(\d{2})/); return m ? `${String(+m[1]).padStart(2,'0')}:${m[2]}` : ''; };
const toMin = t => { const m=fmtT(t).match(/(\d\d):(\d\d)/); return m ? +m[1]*60 + +m[2] : null; };
// 차량 (2026-11-19): 버스 · 승용 대수를 따로. 단체예약 값 「버스 2대」 · 「승용 3대」 · 「혼합 (버스 1대 + 승용 2대)」 · 「미정」 ↔ {bus:'2', car:''}
function vehSplit(v){ const s=String(v||''); if(!s || /^미정/.test(s)) return {bus:'', car:''};
  const b=(s.match(/버스\D*?(\d+)/)||[])[1]||'', c=(s.match(/(?:승용|자차|개별|승합)\D*?(\d+)/)||[])[1]||'';
  if(!b && !c && /^\d+$/.test(s.trim())) return {bus:s.trim(), car:''};   // 예전 표의 「2」 = 버스 2대
  return {bus:b, car:c}; }
const vehJoinG = (bus, car) => bus && car ? `혼합 (버스 ${bus}대 + 승용 ${car}대)` : bus ? `버스 ${bus}대` : car ? `승용 ${car}대` : '미정';   // 단체예약에 넣는 모양
const vehLabel = (bus, car) => [bus && `버스${bus}`, car && `승용${car}`].filter(Boolean).join(' · ') || '미정';   // 이미지 · 엑셀
const MEAL_COLS = [['sadam1','런치1부'],['sadam2','런치2부'],['sadamD','디너'],['mabangL','마방 식사']];
const PROG_COLS = [['chabang','몽몽차방 대관'],['dangdu','당두봉갈 대관'],['donghaeng','동행 도슨트'],['yoga','요가'],['gaga','음료쿠폰(가가빈빈)'],['teaMed','티하우스 명상'],['gayageum','가야금'],['cabin','유루 캐빈']];
function recNote(r){
  const memo=String(r.memo||''), parts=[];
  MEAL_COLS.forEach(([k,l])=>{ if(r[k]) parts.push(k==='mabangL' && r.mabangTime ? `${l} ${r.mabangTime}` : l); });   // 식사 (사담 · 마방)
  PROG_COLS.forEach(([k,l])=>{ if(r[k]) parts.push(`${l} ${r[k]}`); });
  const xp=memo.match(/추가 프로그램\s+([^/]+)/); if(xp) parts.push(xp[1].trim());
  if(/현장/.test(r.pay||'')) parts.push('현장결제');
  const note=String(r.note||'').split(/\n/)[0].replace(/^\[(?:\d{4}-\d\d-\d\d \d\d:\d\d[^\]]*|덧붙인 글)\] ?/,'').trim(); if(note) parts.push(note.slice(0,40));   // 통화 메모 첫 기록의 첫 줄 — 기록 앞의 「[날짜 시각 이름]」 은 뗌 (2026-11-27 단체 화면 통화 메모가 쌓이는 기록으로) if(note) parts.push(note.slice(0,40));
  return parts.join(' / ');
}
let rows=[];   // 결과 줄
function build(fresh){
  if(!state) return;
  const min=+$('#minPpl').value||10, dg=dayGroups(), used=new Set();
  // 연결: 직접 고른 것 먼저, 그다음 자동
  Object.values(state.link).forEach(id=>{ if(id && id!=='none') used.add(id); });
  const base = state.rows.map(x=>{ let rec=null; const l=state.link[x.id]; if(l==='none') rec=null; else if(l) rec=dg.find(r=>r.id===l)||null; else { rec=autoLink(x, dg, used); if(rec) used.add(rec.id); } return {x, rec}; });
  base.forEach(o=>{ o.ag=agencyOf(o.x); });   // 여행사 등록 목록을 먼저 (2026-11-19)
  const list = base.filter(o=>o.rec || o.ag || o.x.ppl>=min);
  dg.filter(r=>!used.has(r.id) && !base.some(o=>o.rec===r)).forEach(r=>list.push({x:null, rec:r}));   // 전산 명단에 없는 단체예약도
  if(fresh) list.forEach(o=>{ const k=o.x?o.x.id:'r'+o.rec.id; if(state.sel[k]==null) state.sel[k]=true; });
  rows = list.map(o=>{ const k=o.x?o.x.id:'r'+o.rec.id, r=o.rec, x=o.x, ag=o.ag||null, v=vehSplit(r&&r.vehicle), e=state.edit[k]||{};
    if(e.vehicle!=null && e.bus==null && e.car==null){ const o2=vehSplit(e.vehicle); e.bus=o2.bus; e.car=o2.car; delete e.vehicle; }   // 예전에 한 칸으로 고친 차량
    const xi=itemsOf(x), prods=x ? xi.filter(i=>i.n>0 || xi.length===1).map(i=>shortProd(i.p)) : [];   // 올데이 패키지로 넣은 줄은 바꾼 상품 (2026-12-19)
    const pmT = x && xi.some(i=>/13:00~18:00/.test(i.p)) && !xi.some(i=>/09:00~18:00|\(관람,/.test(i.p)) ? '13:00 이후' : '';
    // 처음 값(엑셀 · 단체예약) — 표에서 고친 값(state.edit)과 비교해 「수정 내용 저장」에 씀 (2026-11-19)
    const na = x ? noteArrive(x.note) : null;   // 엑셀 비고의 도착 시각 · 입장문
    const agV = ag && !r ? {bus:String(ag.bus||'').replace(/\D/g,''), car:String(ag.car||'').replace(/\D/g,'')} : {bus:'', car:''};   // 여행사 등록의 차량 (단체예약 기록이 없을 때 · 2026-11-20)
    const orig = { name: r ? (r.org||r.contact||'(업체 미정)') : x.name, ppl: x ? x.ppl : (parseInt(r.people)||0),   // 개인도 성명 그대로 (「(개인)」 안 붙임, 2026-11-20)
      // 도착시간 · 입장문: 단체예약 기록 → 엑셀 비고의 「11:40 치허문」(2026-11-21) → 여행사 등록 (비워 두면 없음)
      time: fmtT(r&&r.tin) || (na && na.time) || (ag ? fmtT(ag.time) : '') || '', bus: v.bus || (!v.car ? agV.bus : ''), car: v.car || (!v.bus ? agV.car : ''),
      phone: x&&x.phone || String(r&&r.phone||'').split(/\s*\/\s*/)[0] || '',
      note: x && x.note && x.note!=='-' ? x.note : '',
      gate: (()=>{ const rg=r ? (memoVal(r,'입장문')||r.gate||'') : ''; return /^(치허문|곡신문)$/.test(rg) ? rg : (na && na.gate) || (ag && ag.gate) || ''; })() };   // 여행사는 등록한 입장문이 기본   // 비고 = 전산 방문자내역 엑셀의 비고 그대로 (2026-11-19 · 상품 · 단체예약 내용을 만들어 붙이지 않음)
    return { key:k, recId: r ? r.id : '', on: state.sel[k]!==false, group: !!r || !!ag || isGroupName(x&&x.name), inList: !!r, agency: ag ? ag.name : '', agMemo: ag ? (ag.memo||'') : '', orig,
      name: e.name ?? orig.name, xname:x?x.name:'', ppl: e.ppl!=null && e.ppl!=='' ? (parseInt(e.ppl)||0) : orig.ppl,
      time: e.time ?? orig.time, timeHint: pmT, bus: e.bus ?? orig.bus, car: e.car ?? orig.car,
      get vehicle(){ return vehLabel(this.bus, this.car); },
      phone: e.phone ?? orig.phone,
      xnote: orig.note, note: e.note ?? '',   // xnote = 엑셀 비고 원문 · note = 표 · 이미지 비고 (간소화, render 에서 채움)
      onsitePay: /현장/.test((r&&r.pay)||''),   // 현장결제건 (단체예약 결제 방법)
      gate: e.gate ?? orig.gate, /* 입장문: 추천 없음 (2026-11-19) — 단체예약에서 정해 둔 문이 있으면 그 문, 없으면 빈칸 → 관리하는 사람이 고름 */ missing: !x, stage: r ? (r.callType||'') : '', prods: x ? xi.map(i=>`${i.p} ${i.n}명`).join('\n') : '', pay: (x&&x.pay)||'' };
  });
  render();
}
// ===================== ④ 표에서 고친 것 → 저장 (2026-11-19) =====================
// 고친 칸(노란 표시) = 처음 값(엑셀 · 단체예약)과 다르고 아직 저장하지 않은 것. 「수정 내용 저장」 (2026-11-19 다시):
//  ① 단체예약과 연결된 줄은 고친 칸만이 아니라 표에 적힌 내용 그대로(업체명 · 관람 인원 · 입장시각 · 차량 · 연락처 · 입장문) 단체예약에 올림 — 빈칸은 지우지 않음
//  ② 전산에 등록한 예약이 바뀌면 그 단체예약의 추후 과업 「전산 예약 수정」 (나의 할일 기타 업무 「전산내용 재반영」은 없앰)
const FIELD_LABEL = { name:'이름', ppl:'인원', time:'도착시간', gate:'입장문', bus:'버스', car:'승용', phone:'연락처', note:'비고' };
function rowChanges(r){
  const e=state.edit[r.key]||{}, sv=(state.saved||{})[r.key]||{}, out=[];
  ['name','ppl','time','gate','bus','car','phone','note'].forEach(f=>{ if(e[f]==null) return; const to=f==='ppl' ? String(r.ppl) : String(e[f]).trim(), from=String(r.orig[f]??'').trim();
    if(to!==from && sv[f]!==to) out.push({f, from, to}); });  return out;
}
const memoSet = (memo, label, val) => { const p=String(memo||'').split(' / ').map(s=>s.trim()).filter(s=>s && !s.startsWith(label+' ')); if(val) p.push(`${label} ${val}`); return p.join(' / '); };
// 인원을 고치면 단체예약 예약 내역의 시간대 관람권 줄(비고 칸 「관람 품목 … x30」)도 맞춤 — 견적서 · 전산 예약 수정이 바뀐 인원으로 (2026-11-19 · group.js fitViewToPeople 과 같은 기준)
function fitViewMemo(it){
  const n=parseInt(it.people)||0, vs=memoVal(it,'관람 품목'); if(!n || !vs || /haeorum|해오름/.test(String(it.memo||''))) return;
  const list=vs.split(/\s*·\s*/).map(s=>s.match(/^(.+) x(\d+)$/)).filter(Boolean).map(m=>({src:m[1].trim(), qty:+m[2]}));
  const i=list.findIndex(x=>/관람\((09|13):00~18:00\)/.test(x.src)); if(i<0) return;
  const cnt=v=>v?(parseInt(v)||n):0, area=cnt(it.sadam1)+cnt(it.sadam2)+cnt(it.sadamD)+list.reduce((s,x)=>s+x.qty,0), q=list[i].qty+(n-area); if(q<=0 || q===list[i].qty) return;
  list[i].qty=q; it.memo=memoSet(it.memo, '관람 품목', list.filter(x=>x.qty>0).map(x=>`${x.src} x${x.qty}`).join(' · '));
}
const short = s => { s=String(s||''); return s.length>40 ? s.slice(0,40)+'…' : s; };
// 저장은 「수정 내용 저장」 버튼으로만 (2026-11-19 · 자동 저장 없앰). 고친 것이 있으면 버튼에 노란 ● · 버튼 옆에 「저장 안 한 수정 n건」
//  저장 결과는 버튼 옆 글자로 (저장 중 · 저장됨 시각 · 저장 못 함 + 이유). 새 탭은 안 띄움 (「자세히」 버튼으로)
let autoT=null, saving=false, saveAgain=false;
const hasEdits = () => !!state && rows.some(r=>rowChanges(r).length);
const saveSt = (txt, cls) => { const el=$('#saveSt'); if(el){ el.textContent=txt; el.className='save-st '+(cls||''); } };
function scheduleAuto(){ const n=state ? rows.reduce((a,r)=>a+rowChanges(r).length,0) : 0; if(n) saveSt(`저장 안 한 수정 ${n}건 — 「수정 내용 저장」을 눌러 주세요`, 'wait'); else if(/저장 안 한/.test(($('#saveSt')||{}).textContent||'')) saveSt('', ''); }   // 이름은 그대로 (예전 자동 저장 자리) · 지금은 알림만
window.addEventListener('beforeunload', e=>{ if(hasEdits()){ e.preventDefault(); e.returnValue=''; } });
// 단체예약 칸 이름 (단체고객 응대 화면에서 표시할 칸)
const GROUP_KEY = { name:'org', ppl:'people', time:'tin', bus:'vehicle', car:'vehicle', phone:'phone', gate:'gate' };
async function saveEdits(auto){
  if(!state) return;
  if(saving){ saveAgain=true; return; }   // 저장 중이면 끝난 뒤 한 번 더
  clearTimeout(autoT);
  // 2026-11-19 다시: 고친 칸만이 아니라, 표(③ 응대 표)에 적힌 내용 그대로 연결된 단체예약에 올림 (빠지는 것 없게). 다른 칸이면 바꾸고, 같으면 그대로
  const todo=rows.map(r=>({r, ch:rowChanges(r)})), linked=rows.filter(r=>r.on && r.recId);
  if(!linked.length && !todo.some(o=>o.ch.length)){ if(!auto) toast('저장할 내용이 없습니다 (단체예약과 연결된 줄이 없습니다).'); return; }
  if(!getKey()){ $('#keyBox').hidden=false; saveSt('저장 못 함: 로그인 확인 안 됨', 'bad'); toast(SY.authFail()); return; }
  saving=true; saveSt('저장 중…', 'wait'); const btn=$('#saveEdits'); btn.disabled=true; const now=new Date().toISOString(), me=user.name||'', today=SY.ymd(new Date());
  let nGroup=0, nFix=0;
  const G_LABEL = { org:'업체명', people:'관람 인원', tin:'입장시각', vehicle:'차량', phone:'연락처', gate:'입장문', views:'관람 품목' };
  try{
    const latest = linked.length ? ((await SY.list({fresh:true})).items||[]) : [];   // 저장하는 순간의 최신 단체예약 위에
    const failed=[], want={};
    for(const r of linked){
      const rec = latest.find(g=>g.id===r.recId) || groups.find(g=>g.id===r.recId); if(!rec){ failed.push(r.name+' (단체예약을 못 찾음)'); continue; }
      const it={...rec}; delete it._localAt; delete it._pending;
      // 표의 값 → 단체예약 칸 (빈칸이면 그 칸은 그대로 · 지우지 않음)
      if(String(r.name||'').trim()) it.org=String(r.name).trim();
      if(+r.ppl>0 && String(parseInt(rec.people)||0)!==String(+r.ppl)){ it.people=String(+r.ppl); fitViewMemo(it); }
      if(fmtT(r.time)) it.tin=fmtT(r.time);
      if(r.bus || r.car) it.vehicle=vehJoinG(r.bus, r.car);
      if(String(r.phone||'').trim()){ const p=String(rec.phone||'').split(/\s*\/\s*/); p[0]=String(r.phone).trim(); it.phone=p.filter((x,i)=>x || i===0).join(' / '); }
      if(memoVal(rec,'입장문')!==(r.gate||'') && (r.gate || memoVal(rec,'입장문'))) it.memo=memoSet(it.memo, '입장문', r.gate||'');
      // 바뀐 칸 (단체 화면 수정 기록과 같은 모양: 칸마다 [전, 후])
      const chg={}; ['org','people','tin','vehicle','phone'].forEach(k=>{ if(String(rec[k]||'')!==String(it[k]||'')) chg[k]=[String(rec[k]||''), String(it[k]||'')]; });
      { const gO=memoVal(rec,'입장문'), gN=memoVal(it,'입장문'); if(gO!==gN) chg.gate=[gO, gN]; const vO=memoVal(rec,'관람 품목'), vN=memoVal(it,'관람 품목'); if(vO!==vN) chg.views=[vO, vN]; }
      want[r.recId]={org:it.org, people:it.people, tin:it.tin, vehicle:it.vehicle, phone:it.phone, gate:memoVal(it,'입장문')};
      if(!Object.keys(chg).length) continue;   // 이미 같음
      const lines=Object.entries(chg).map(([k,[a,b]])=>k==='views' ? '관람 품목 · 인원이 바뀜' : !a ? `${G_LABEL[k]} ${b} 입력` : !b ? `${G_LABEL[k]} ${a} 지움` : `${G_LABEL[k]} ${a} → ${b}`);
      let h={}; try{ const j=JSON.parse(rec.history||'{}'); h = Array.isArray(j) ? {h:j} : (j||{}); }catch(_){}
      h.h=[...(h.h||[]), {t:now, by:me, what:`[다음날 고객 응대 준비] ${lines.join(', ')}`, ch:chg}];
      // 전산에 등록한 예약이면 그 예약의 추후 과업 「전산 예약 수정」 (단체 화면과 같은 과업 · 열면 단체 화면이 전산에 올린 때와 비교해 다시 맞춤)
      if(chg.people){ const ts=Array.isArray(h.tasks) ? h.tasks : []; let pt=ts.find(t=>t.id==='pplchk');   // 관람 인원이 바뀌면 그 예약의 추후 과업 「예약 내역&전산 내역 확인」 (2026-11-19)
        if(!pt){ pt={id:'pplchk', title:'전날 확인 변경 → 예약내역&전산 확인', custom:true, done:false, at:now, due:today, pplFrom:chg.people[0]}; ts.push(pt); }
        else if(pt.done){ pt.done=false; pt.doneAt=''; pt.at=now; pt.due=today; delete pt.dueSet; pt.pplFrom=chg.people[0]; pt.changes=[]; }
        if(!pt.titleSet) pt.title='전날 확인 변경 → 예약내역&전산 확인';   // 과업 이름 (2026-11-21)
        pt.pplTo=chg.people[1]; pt.changes=[...new Set([...(pt.changes||[]), ...lines.map(l=>`${l} (다음날 고객 응대 준비)`)])]; h.tasks=ts; }   // 무엇이 바뀌었는지 과업 아래에 (2026-11-21)
      if(memoVal(rec,'전산 등록') || /^adm/.test(rec.id||'')){
        const ts=Array.isArray(h.tasks) ? h.tasks : []; let fx=ts.find(t=>t.id==='erpfix');
        if(!fx){ fx={id:'erpfix', title:'전산 예약 수정', done:false, at:now, due:today}; ts.push(fx); }
        else if(fx.done || fx.removed){ fx.done=false; delete fx.removed; delete fx.autoDone; fx.doneAt=''; fx.at=now; fx.due=today; delete fx.dueSet; }
        fx.changes=[...new Set([...(fx.changes||[]).filter(c=>!/^전산 비고/.test(c)), ...lines])]; fx.v=4; h.tasks=ts; nFix++;
      }
      it.history=JSON.stringify(h); it.saved=now;
      await SY.call({action:'put', item:it}); nGroup++;
      const gi=groups.findIndex(g=>g.id===it.id); if(gi>=0) groups[gi]=it; else groups.push(it);
    }
    // 저장 확인: 다시 받아서 표의 값이 정말 들어갔는지
    if(nGroup){ const chk=((await SY.list({fresh:true})).items||[]);
      Object.entries(want).forEach(([id,w])=>{ const g=chk.find(x=>x.id===id); if(!g) return; const bad=['org','people','tin','vehicle','phone'].filter(k=>String(g[k]||'')!==String(w[k]||'')); if(memoVal(g,'입장문')!==(w.gate||'')) bad.push('gate');
        if(bad.length) failed.push(`${(linked.find(r=>r.recId===id)||{}).name||id} (${bad.map(k=>G_LABEL[k]).join(' · ')})`); });
      groups = chk.filter(isConfirmed).length ? chk.filter(isConfirmed) : groups; }
    if(failed.length) throw Object.assign(new Error('단체예약에 반영되지 않음: '+failed.join(', ')), {code:'단체예약에 반영되지 않음: '+failed.join(', ')});
    // 저장한 값 기억 (노란 표시 없앰). 전산 예약 수정은 단체예약의 추후 과업으로 (나의 할일 「전산내용 재반영」 업무는 없앰, 2026-11-19)
    state.saved ||= {}; todo.forEach(({r,ch})=>{ const s=(state.saved[r.key] ||= {}); ch.forEach(c=>{ s[c.f]=c.to; }); });
    saveState(); build(false);
    const msg = nGroup ? `단체예약 ${nGroup}건 반영${nFix?` · 전산 예약 수정 과업 ${nFix}건`:''}` : '단체예약은 이미 표와 같음';
    saveSt(`저장됨 ${new Date().toTimeString().slice(0,5)} · ${msg}`, 'ok');
    toast(`저장했습니다. ${msg}.`);
  }catch(e){ const why = e.code==='bad_key' ? '로그인 확인 안 됨' : (e.code || e.message || '연결 오류');
    saveSt(`저장 못 함: ${why}${nGroup?` (단체예약 ${nGroup}건까지는 반영)`:''} — 다시 눌러 주세요`, 'bad');
    toast(e.code==='bad_key' ? SY.authFail() : `저장하지 못했습니다 (${why})${nGroup?` · 단체예약 ${nGroup}건까지는 반영됨`:''}. 「수정 내용 저장」을 다시 눌러 주세요.`); }
  finally{ btn.disabled=false; saving=false; if(saveAgain){ saveAgain=false; } }
}
// 「수정 내용 저장」 (새 탭은 띄우지 않음, 2026-11-19)
function onSaveClick(){ if(!state || saving) return; saveEdits(false); }
// 「자세히」: 목록에서 가져온 단체(단체예약 연결) → 다음 탭에 그 예약 (단체고객 응대)
document.addEventListener('click', e=>{ const b=e.target.closest?.('[data-open-rec]'); if(!b) return; e.preventDefault(); window.open(`group.html?open=${encodeURIComponent(b.dataset.openRec)}`, '_blank'); });
