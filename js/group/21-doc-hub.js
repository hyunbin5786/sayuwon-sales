// ▣ js/group/21-doc-hub.js — 문서 허브 (2열 · 예약 메모 위): 단체예약 신청서 · 안내서 · 서약서 상태 · 창(고객 링크 복사 · 보기 · 서명) · 과업 규칙이 읽는 문서 상태(gdStateOf) (2026-12-19)
// ===== 문서 허브 (2026-12-19 운영팀 「2열 예약 메모 위에 3개의 버튼 · 제목은 문서 허브」 · docs/화면/단체예약-문서-허브.md) =====
//  문서 상태는 예약마다 따로 된 줄(calls · 통화 구분 「단체문서」 · history {kind:'groupDocs', gid, apply, guide, pledge})에 서버가 적음 — 고객이 예약 전용 링크(열쇠 t)로 열고 냄
//   ① 신청서: apply.html?t=열쇠 → 그 예약에 (서버 gdocApply) · 일반 apply.html 로 처음 낸 신청서도 문서 줄이 같이 생김(grpApplyAdd)
//   ② 안내서: gdoc.html?d=guide&t=열쇠 → 「다 읽었습니다」(gdocRead) · ③ 서약서: gdoc.html?d=pledge&t=열쇠 → 서명(gdocSign)
//  단계 · 과업: 서버가 단계를 올리고(① 가예약 · ③ 예약확정) 수정 기록에 「고객」으로 남김 → 이 화면의 과업 규칙(09-tasks.js syncAutoTasks)이 gdStateOf 로 「전화 상담 진행」 · 「전산예약하기」를 만듦
var GD_DOCS = { apply:['단체예약 신청서','미제출','제출됨'], guide:['단체예약 안내서','미열람','열람 완료'], pledge:['단체예약 서약서','미서명','서명 완료'], visit:['사전답사','미신청','신청됨'] };   // visit = 고객 사전답사 신청서 (2026-12-19 · visit.html · 서버 gdocVisit · 체크 ckTour = 「사전답사 신청서 보내기」 과업 rec.wantVisit)
var gdIdx=null, gdIdxOf=null, gdIdxN=-1, gdKind='', gdSigFor='', GD_TOKS={}, gdTokBusy='';   // GD_TOKS = 방금 만든 열쇠(기록을 다시 받기 전에도 링크를 쓰게)   // var: 이 파일보다 앞 조각(과업 계산 · 예약 열기)이 먼저 부를 수 있어
//  예약 id → 문서 상태 (기록 사본 cache 에서 한 번에 모음 · 사본이 바뀌면 다시)
function gdIndex(){
  const c=(typeof cache!=='undefined' && cache) || [];
  if(gdIdx && gdIdxOf===c && gdIdxN===c.length) return gdIdx;
  const docs=new Map(), apps=new Map(), js=s=>{ try{ return JSON.parse(s||'{}')||{}; }catch(_){ return {}; } };
  for(const r of c){ if(!r || r.deleted) continue;
    if(r.callType==='단체문서'){ const h=js(r.history); if(h.kind!=='groupDocs' || !h.gid) continue; (docs.get(h.gid) || docs.set(h.gid, []).get(h.gid)).push({r, h}); }
    else if(r.callType==='단체신청'){ const h=js(r.history); if(h.kind!=='groupApply' || !h.gid) continue; const o=apps.get(h.gid); if(!o || String(r.saved||'')>String(o.saved||'')) apps.set(h.gid, r); } }
  gdIdx={docs, apps}; gdIdxOf=c; gdIdxN=c.length; return gdIdx;
}
//  그 예약의 문서 상태: {tok(고객 링크 열쇠 · 없으면 ''), apply(문서 허브로 낸 신청서 일시), applyN, applyAny(예전 신청서도 · 화면 표시용), guide, pledge, pledgeName}
//   문서 줄이 둘 이상이면(거의 없음) 먼저 만든 줄의 열쇠 · 상태는 모두 합침
function gdStateOf(id){
  if(!id) return null;
  const I=gdIndex(), L=(I.docs.get(id)||[]).slice().sort((a,b)=>String(a.r.saved||'').localeCompare(String(b.r.saved||'')) || String(a.r.id).localeCompare(String(b.r.id))), ap=I.apps.get(id);
  if(!L.length && !ap) return GD_TOKS[id] ? { tok:GD_TOKS[id], apply:'', applyN:0, applyAny:'', guide:'', pledge:'', pledgeName:'', edit:'', editText:'', visit:'', visitLast:'', visitN:0, visitD:null, visitChg:[] } : null;
  const at = k => L.map(x=>(x.h[k]||{}).at||'').filter(Boolean).sort(), first = k => at(k)[0]||'', last = k => at(k).pop()||'';
  const pl = L.map(x=>x.h.pledge).filter(p=>p && p.at).sort((a,b)=>String(a.at).localeCompare(String(b.at)))[0] || null;
  const ed = L.map(x=>x.h.edit).filter(e=>e && e.at).sort((a,b)=>String(a.at).localeCompare(String(b.at))).pop() || null;
  const vs = L.map(x=>x.h.visit).filter(v=>v && v.at).sort((a,b)=>String(a.last||a.at).localeCompare(String(b.last||b.at))).pop() || null;   // 고객 사전답사 신청 (마지막에 낸 것 · 서버 gdocVisit)   // 고객이 신청서를 고쳐 보낸 마지막 (서버 gdApplyEdit · 2026-12-19 · 과업 gedit)
  return { tok: L.length ? String(L[0].r.id).slice(2) : (GD_TOKS[id]||''), apply:last('apply'), applyN:L.reduce((s,x)=>s+(+((x.h.apply||{}).n)||0), 0), applyAny:last('apply') || (ap ? String(ap.saved||'') : ''),
    guide:first('guide'), pledge:pl ? pl.at : '', pledgeName:pl ? String(pl.name||'') : '', edit:ed ? String(ed.at) : '', editText:ed ? String(ed.text||'') : '',
    visit:vs ? String(vs.at) : '', visitLast:vs ? String(vs.last||vs.at) : '', visitN:vs ? (+vs.n||1) : 0, visitD:vs && vs.d ? vs.d : null, visitChg:vs && Array.isArray(vs.chg) ? vs.chg.map(String) : [], visitHist:gdVisitHist(vs) };   // visitChg = 다시 낸 신청의 바뀐 줄 (서버 gdocVisit · api 83 · 과업 tour 메모 — 09-tasks.js tourReopen)
}
//  사전답사 회차 [{at, d}] (오래된 것부터): 서버 api 86 부터 낼 때마다 visit.hist · 그 전에 낸 것은 마지막 것(d) + 바로 앞 회차를 바뀐 점(chg 「항목: 앞 → 뒤」)으로 되살림 (2026-12-21)
function gdVisitHist(vs){
  if(!vs || !vs.d) return [];
  if(Array.isArray(vs.hist) && vs.hist.length) return vs.hist.filter(x=>x && x.d).map(x=>({at:String(x.at||''), d:x.d}));
  const out=[{at:String(vs.last||vs.at||''), d:vs.d}];
  if((+vs.n||1)>1 && Array.isArray(vs.chg) && vs.chg.length){ const p={...vs.d}, L=Object.fromEntries([['답사 희망일','date'],['입장 시각','time'],['답사 인원','people'],['신청자','name'],['연락처','phone'],['요청 사항','memo']]);
    vs.chg.forEach(l=>{ const m=String(l).match(/^(.+?): (.*) → (.*)$/); if(!m || !L[m[1]]) return; const v=m[2]==='(없음)' ? '' : m[2]; p[L[m[1]]] = L[m[1]]==='people' ? v.replace(/명$/,'') : v; });
    out.unshift({at:'', d:p, n:(+vs.n||1)-1}); }
  return out; }
//  신청서 회차 [{r, h}] (오래된 것부터 · 낼 때마다 서버가 「단체신청」 줄을 하나씩 만듦)
function gdApplyRounds(id){ const out=[]; if(!id || typeof cache==='undefined') return out;
  for(const r of (cache||[])){ if(!r || r.deleted || r.callType!=='단체신청') continue; let h=null; try{ h=JSON.parse(r.history||'{}'); }catch(_){} if(h && h.kind==='groupApply' && h.gid===id) out.push({r, h}); }
  return out.sort((a,b)=>String(a.r.saved||'').localeCompare(String(b.r.saved||''))); }
var gdRnd=-1, gdMeasure=false;   // gdMeasure = 탭 높이 재는 중(서명 그림 부르지 않음 · 2026-12-22) · gdRnd = 문서 창에서 고른 회차 (-1 = 마지막 것 · 탭을 바꾸거나 창을 열면 다시 마지막)
function gdWhen(s){ const x=new Date(s); return isNaN(x) ? '' : `${SY.dateDisp(SY.ymd(x))} ${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`; }
function gdShort(s){ const x=new Date(s); return isNaN(x) ? '' : `${x.getMonth()+1}/${x.getDate()} ${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`; }
function gdAt(st, k){ return !st ? '' : k==='apply' ? st.applyAny : k==='visit' ? st.visitLast : st[k]; }
//  허브 단추 세 개의 상태 (예약을 열 때 · 새 통화 · 기록을 다시 받을 때)
function gdPaint(){
  const hub=document.getElementById('gdHub'); if(!hub) return;
  const id=typeof editingId==='undefined' ? '' : editingId, st=gdStateOf(id);
  //  저장하기 전 새 예약도 문서 허브가 눌림 (2026-12-26 운영팀 「신청서 중 어떠한 것을 보내지 않아도 활성화 · 아직 보낸 것이 없는 화면으로」) — 창은 「미제출 · 미열람 …」 그대로 · 고객 링크 복사 · 고객 화면 ↗ 은 예약을 저장한 뒤(열쇠가 예약마다라서)
  if(id && !(st && st.tok) && !GD_TOKS[id] && gdTokBusy!==id){ gdTokBusy=id; gdTok().then(()=>{ gdTokBusy=''; if(editingId===id){ gdPaint(); if(typeof renderTasks==='function') renderTasks(); } }).catch(()=>{ gdTokBusy=''; }); }   // 저장한 예약을 열면 고객 링크를 처음부터 만들어 둠 (2026-12-19 저녁)
  hub.querySelectorAll('[data-gd]').forEach(b=>{ const k=b.dataset.gd, at=gdAt(st, k), D=GD_DOCS[k];
    b.classList.toggle('on', !!at);
    b.title = `${D[0]} · ${at ? D[2]+' '+gdWhen(at) : D[1]} · 눌러서 ${at ? '낸 내용 보기' : '문서 창 열기'}`;   // 이름 단추 = 그 탭으로 문서 창 (2026-12-22)
    const s=b.querySelector('[data-gdst]'); if(s) s.textContent = at ? `${D[2]} · ${gdShort(at)}` : D[1]; });
  { const v=document.getElementById('gdView'); if(v){ if(!v.firstChild) v.innerHTML=`<button type="button" class="ic-btn ic-go sm" id="gdViewBtn" title="문서 보기" aria-label="문서 보기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" pointer-events="none"><path d="M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2h8.5A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/></svg></button>`; } }   // 제목 줄 폴더 = 문서 창 (2026-12-19 밤 ↗ · 2026-12-21 운영팀 「화살표를 폴더 모양으로」 · 이름 단추는 링크 복사)
  if(!document.getElementById('gdModal').hidden && gdKind) gdFill(gdKind);
}
//  고객 링크 열쇠 (없으면 서버가 만듦 · gdocLink)
async function gdTok(){
  const st=gdStateOf(editingId); if(st && st.tok) return st.tok;
  const gid=editingId, j=await SY.call({action:'gdocLink', gid});
  if(j && j.t) GD_TOKS[gid]=j.t;
  if(typeof pull==='function') pull();
  return j.t;
}
//  고객 링크 = 짧은 링크(서버 주소 /a · /g · /p · /v + 열쇠 · 2026-12-19 저녁) · 직원 보기(↗) · 이 컴퓨터의 시험용 모드는 사이트 주소 그대로
//   사전답사 /v 는 링크 서버 v 3 · 큰 서버 api 79 부터 — 둘 다 아직이면 사이트 주소 visit.html?t= (2026-12-19)
const gdSite = (k, t, staff) => new URL(k==='apply' ? `apply.html?t=${t}` : k==='visit' ? `visit.html?t=${t}` : `gdoc.html?d=${k}&t=${t}${staff ? '&v=1' : ''}`, location.href).href;
const gdUrl = (k, t, staff) => { if(staff || SY_MOCK_ON) return gdSite(k, t, staff);
  const api=new URL(SY.API_URL).origin, base = k==='visit' ? (GD_GO && GD_GOV>=4 ? GD_GO : GD_API_V>=79 ? api : '') : (GD_GO || api);
  return base ? `${base}/${({apply:'a', guide:'g', pledge:'p', visit:'v'})[k]}/${t}` : gdSite(k, t); };
//  링크 전용 작은 서버(cloudflare/go.js · go · go-test)가 있으면 그 주소로 더 짧게 — 없으면(아직 안 만듦 · 못 닿음) 서버 주소 그대로 (2026-12-19 밤)
var GD_GO='', GD_GOV=0, GD_API_A=false, GD_API_V=0;   // GD_GOV = 링크 서버 판(2 부터 열쇠 없는 /a · 3 부터 견적 요청 /q · 4 부터 사전답사 /v) · GD_API_A = 큰 서버가 /a 를 받음(api 76 부터) · GD_API_V = 큰 서버 api 번호(79 부터 /v)
if(!SY_MOCK_ON){ const o=`https://${SY_HOST.name==='sayuwon-api-test' ? 'go-test' : 'go'}.${SY_HOST.sub}.workers.dev`;
  fetch(o+'/').then(r=>r.json()).then(j=>{ if(j && j.ok && j.app==='sayuwon-go'){ GD_GO=o; GD_GOV=+j.v||1; if(typeof gdPaint==='function' && editingId) gdPaint(); } }).catch(()=>{});
  fetch(new URL(SY.API_URL).origin+'/').then(r=>r.json()).then(j=>{ GD_API_A = !!(j && +j.api>=76); GD_API_V = (j && +j.api) || 0; }).catch(()=>{}); }
//  열쇠 없는 일반 신청서 링크 (단체 첫 화면 「단체예약 신청서 링크」 · 2026-12-19 밤 운영팀 「단체예약에서 만드는 것처럼 sayuwon go 링크로」): 링크 서버(v 2) → 큰 서버(api 76) → 사이트 주소
function gdApplyUrl(){ if(SY_MOCK_ON) return new URL('apply.html', location.href).href;
  return GD_GO && GD_GOV>=2 ? GD_GO+'/a' : GD_API_A ? new URL(SY.API_URL).origin+'/a' : new URL('apply.html', location.href).href; }
//  창 내용 (2026-12-21 운영팀 「링크는 보일 필요 없이 복사 아이콘 · 여러 번 냈으면 이전 기록도 · 가독성 · 사전답사 재정돈」)
//   맨 위 한 줄 = 상태(「제출됨 · 날짜」 · 여러 번 냈으면 「제출 내역」 · 「신청 내역」) · 회차 고르기(여러 번 냈을 때 · 기본 마지막) · (안내서 · 서약서) 고객 화면 ↗ · 고객 링크 복사 아이콘 — 네 문서 같은 틀
function gdFill(k){
  const st=gdStateOf(editingId), at=gdAt(st, k), D=GD_DOCS[k], e=SY.esc;
  document.getElementById('gdTitle').textContent=D[0];
  document.querySelectorAll('#gdModal [data-gdk]').forEach(b=>{ b.setAttribute('aria-pressed', String(b.dataset.gdk===k)); });
  const R = k==='apply' ? gdApplyRounds(editingId).map(x=>({at:String(x.r.saved||''), x})) : k==='visit' && st ? st.visitHist.map(x=>({at:x.at, x, n:x.n})) : [];
  const n = k==='apply' ? Math.max(R.length, (st && st.applyN)||0) : k==='visit' && st ? Math.max(R.length, st.visitN||0) : 0;
  if(gdRnd<0 || gdRnd>=R.length) gdRnd=R.length-1;
  //   여러 번 냈으면 「신청 내역」 · 「제출 내역」 (회차 고르기 앞 · 2026-12-24 운영팀 「신청됨 · 2번 냄 이거를 빼고 그냥 신청 내역」) — 한 번이면 그대로 「신청됨 · 날짜」
  const HIST = {apply:'제출 내역', visit:'신청 내역'}[k];
  const s=document.getElementById('gdSt'); s.textContent = !at ? D[1] : n>1 && HIST ? (R.length>1 ? HIST : `${HIST} · ${gdWhen(at)}`) : `${D[2]} · ${gdWhen(at)}`; s.classList.toggle('on', !!at);
  { const w=document.getElementById('gdRound');
    w.innerHTML = R.length>1 ? `<select class="sy-sel" id="gdRoundSel" aria-label="낸 회차">${R.map((o,i)=>{ const no=o.n || (n - (R.length-1-i)); return `<option value="${i}"${i===gdRnd ? ' selected' : ''}>${no}번째${i===R.length-1 ? ' (마지막)' : ''}${o.at ? ' · '+e(gdWhen(o.at)) : ''}</option>`; }).join('')}</select>` : ''; }
  { const c=document.getElementById('gdCfg'), nm=typeof gdCfgName==='function' ? gdCfgName(k) : ''; if(c){ c.hidden=!nm; c.title=nm; c.setAttribute('aria-label', nm); } }   // 톱니 = 그 문서의 설정 창 (js/group/23-doc-cfg.js · 2026-12-23)
  document.getElementById('gdGo').innerHTML = k==='apply' || k==='visit' ? '' : SY.openIcon('id="gdOpen"', {label:`${D[0]} 보기 (고객 화면 · 새 창)`});
  const box=document.getElementById('gdBox'), cur=R[gdRnd];
  if(k==='visit'){ box.innerHTML=gdVisitHTML(cur ? cur.x.d : null); return; }
  if(k==='apply'){ const f=cur ? cur.x : (typeof gaFind==='function' ? gaFind(editingId) : null); box.innerHTML = f && typeof gaHTML==='function' ? gaHTML(f) : '<p class="ga-none">고객이 낸 신청서가 없습니다</p>'; return; }
  if(k==='guide'){ box.innerHTML = st && st.guide ? `<section class="ga-sec"><h3 class="ga-h3">열람</h3><dl class="ga-dl"><dt>열람 완료</dt><dd>${e(gdWhen(st.guide))}</dd></dl></section>` : '<p class="ga-none">고객이 아직 열람하지 않았습니다</p>'; return; }
  if(!st || !st.pledge){ box.innerHTML='<p class="ga-none">고객이 아직 서명하지 않았습니다</p>'; gdSigFor=''; return; }
  const key=editingId+'|'+st.pledge; if(gdSigFor===key && box.querySelector('.gd-sig')) return; gdSigFor=key;
  box.innerHTML=`<section class="ga-sec"><h3 class="ga-h3">서명</h3><dl class="ga-dl"><dt>서명자</dt><dd>${e(st.pledgeName)}</dd><dt>서명 일시</dt><dd>${e(gdWhen(st.pledge))}</dd></dl><div class="gd-sig"><span class="sy-spin" role="status" aria-label="불러오는 중"></span></div></section>`;
  if(gdMeasure){ gdSigFor=''; return; }   // 탭 높이 재는 중(SY_TABWIN) — 서명 그림은 부르지 않음 (그림 칸은 높이가 정해져 있어 재는 값이 같음)
  SY.call({action:'gdocGet', t:st.tok, d:'pledge'}).then(j=>{ if(gdSigFor!==key) return; const b=box.querySelector('.gd-sig'); if(!b) return;
    b.innerHTML = j.sig ? `<img src="${e(j.sig)}" alt="서명">` : '<p class="ga-none">서명 그림을 불러오지 못했습니다</p>'; })
    .catch(()=>{ const b=box.querySelector('.gd-sig'); if(b && gdSigFor===key) b.innerHTML='<p class="ga-none">서명 그림을 불러오지 못했습니다</p>'; gdSigFor=''; });
}
//  예약에 붙여 넣은 전산 사전답사 예약 → {name, phone, date, people, time, memo} (2026-12-24)
//   ① 추후 과업 「사전답사 전산에 등록하기」 에 붙여 넣은 전산 글(js/group/22-tour-erp.js t.erpText · 다시 붙이면 새 글) ② 없으면 전산내역 입력 · 머리줄 「전산예약」 으로 붙인 전산 예약 가운데 상품 이름에 「답사」 가 든 줄(erpList)
function gdTourErp(){ const o={}, T=typeof tasks!=='undefined' ? tasks.find(t=>t && !t.removed && t.erpText && /^tour/.test(String(t.id))) : null;
  const fromList = x => { if(!x) return; if(x.date) o.date=x.date; if(x.people) o.people=String(x.people); const v=x.visitor ? String(x.visitor).match(/^(.*?)\s*\(([^)]*)\)\s*$/) : null;
    const nm=(v ? v[1] : x.visitor || '').trim(); if(nm) o.name=nm; if(v && /\d{2,}/.test(v[2])) o.phone=typeof fmtPhone==='function' ? fmtPhone(v[2]) : v[2];
    const tm=String(x.product||'').match(/\d{1,2}:\d{2}/); if(tm && !o.time) o.time=typeof tourHm==='function' ? tourHm(tm[0]) : tm[0];
    if(Array.isArray(x.notes) && x.notes.length) o.memo=x.notes.join(' · '); };
  if(T){ const E=typeof tourErpRead==='function' ? tourErpRead(T.erpText) : {}; let L=[]; try{ L=parseErp(T.erpText); }catch(_){}
    fromList(L.find(x=>/답사/.test(x.product||'')) || L[0]);
    if(E.org) o.name=E.org; if(E.phone) o.phone=E.phone; if(E.date) o.date=E.date; if(E.people) o.people=E.people; if(E.time) o.time=E.time; return o; }
  fromList((typeof erpList!=='undefined' && Array.isArray(erpList) ? erpList : []).find(x=>x && /답사/.test(String(x.product||''))));
  return o; }
//  문서 창 「사전답사」: 왼쪽 = 고객이 낸 사전답사 신청(고른 회차) · 오른쪽 = 붙여 넣은 전산 사전답사 예약(gdTourErp · 고객 신청과 값이 다른 칸은 노랑 · 회차를 바꿔도 그대로) (「답사 정보 고치기」 단추는 2026-12-22 없앰)
function gdVisitHTML(d){ const e=SY.esc, dg=v=>String(v||'').replace(/\D/g,''), ns=v=>String(v||'').replace(/\s/g,'');
  const lab=[['date','답사 희망일'],['time','입장 시각'],['people','답사 인원'],['name','신청자'],['phone','연락처'],['memo','요청 사항']];
  const fmt=(k,v)=>!v ? '' : k==='date' ? SY.dateDisp(v) : k==='people' ? String(v).replace(/명$/,'')+'명' : v;
  const got = d ? `<dl class="ga-dl">${lab.filter(([k])=>d[k]).map(([k,l])=>`<dt>${l}</dt><dd>${e(fmt(k, d[k]))}</dd>`).join('')}</dl>` : '<p class="ga-none">고객이 낸 사전답사 신청이 없습니다</p>';
  //  오른쪽 = 붙여 넣은 전산 사전답사 예약만 (2026-12-24 운영팀 「예약에 적힌 사전답사 정보는 전산에 적힌 내역 그대로 · 고객이 낸 신청서와는 무관 · 드롭다운으로 수정본을 볼 때 1열만 바뀌고 2열은 그대로」)
  //   예전엔 예약의 사전답사 칸(rec.tour)을 보였는데 그 칸은 고객이 사전답사 신청서를 내면 서버(gdocVisit)가 채워 신청서와 똑같이 보였음 — 이제 rec.tour 는 읽지 않음
  const tp=gdTourErp();
  const same={ name:v=>!!d.name && (ns(v).includes(ns(d.name)) || ns(d.name).includes(ns(v))), phone:v=>dg(v)===dg(d.phone), date:v=>String(v).trim()===String(d.date||''), people:v=>dg(v)===dg(d.people), time:v=>typeof fmtTime==='function' ? fmtTime(v)===fmtTime(d.time||'') : String(v).trim()===String(d.time||''), memo:v=>ns(v)===ns(d.memo) };
  const rows=[['name','성명',tp.name],['phone','연락처',tp.phone],['date','일자',tp.date ? SY.dateDisp(tp.date)||tp.date : ''],['people','인원',tp.people ? String(tp.people).replace(/명$/,'')+'명' : ''],['time','입장 시각',tp.time],['memo','요청 사항',tp.memo]]
    .filter(([,,v])=>v).map(([k,l,v])=>{ const raw=k==='date' ? tp.date : k==='people' ? tp.people : v, diff=d && !same[k](raw); return `<dt>${l}</dt><dd${diff ? ' class="gd-diff" title="고객이 낸 신청과 다름"' : ''}>${e(v)}</dd>`; });
  const cur = rows.length ? `<dl class="ga-dl">${rows.join('')}</dl>` : '<p class="ga-none">없음</p>';
  return `<div class="ga-grid"><section class="ga-sec"><h3 class="ga-h3">고객이 낸 사전답사 신청</h3>${got}</section>`
    + `<section class="ga-sec"><h3 class="ga-h3">예약에 적힌 사전답사 정보</h3>${cur}</section></div>`; }
//  그 문서의 고객 링크 복사 (허브 이름 단추 · 창 「고객 링크 복사」 · 열쇠가 없으면 만든 뒤)
async function gdCopyLink(k, b){ if(!GD_DOCS[k]) return; if(!editingId){ toast(GD_NOSAVE); return; } if(b) b.disabled=true;
  try{ const t=await gdTok(); await SY.copy(gdUrl(k, t)); toast(`${GD_DOCS[k][0]} 링크를 복사했습니다.`); }
  catch(_){ toast('고객 링크를 만들지 못했습니다. 잠시 뒤 다시 눌러 주세요.'); } finally{ if(b) b.disabled=false; } }
function gdOpen(k){ if(!GD_DOCS[k]) return; gdKind=k; gdSigFor=''; gdRnd=-1; gdFill(k); const m=document.getElementById('gdModal'); m.hidden=false; m.querySelector('[role=dialog]').focus(); }
{ const m=document.getElementById('gdModal'), close=()=>{ m.hidden=true; gdKind=''; };
  //  이름 단추 = 그 문서의 탭으로 문서 창 (2026-12-22 운영팀 「체크되어 있는 것을 누르면 문서허브 란이 띄워지게 · 문구는 폴더 안에서 다 복사할 수 있으니까」 · 예전 2026-12-19 밤 = 고객 링크 바로 복사) · 아직 안 낸 문서도 그 탭으로(링크 복사는 창 안 복사 아이콘) · 제목 줄 폴더 단추 = 문서 창(늘 신청서 탭부터)
  document.getElementById('gdHub').addEventListener('click', ev=>{
    const b=ev.target.closest('[data-gd]'); if(b){ gdOpen(b.dataset.gd); return; }
    if(ev.target.closest('#gdViewBtn')) gdOpen('apply'); });   // 늘 신청서 탭부터 (2026-12-21 운영팀)
  //  문서 창 「사전답사」의 「답사 정보 고치기」 는 2026-12-22 없앰 (운영팀 「이제는 우리가 사전답사를 안 입력할거야」) — 사전답사 정보는 고객 신청 · 단체상담 붙여넣기 · 전산 대조(전산이 맞음)로만 들어옴
  m.addEventListener('click', ev=>{ const b=ev.target.closest('[data-gdk]'); if(b && b.dataset.gdk!==gdKind){ gdKind=b.dataset.gdk; gdSigFor=''; gdRnd=-1; gdFill(gdKind); } });
  //  탭을 바꿔도 창 윗변 그대로 (2026-12-22 · 공통 SY_TABWIN · 헌법 스물여덟의 예외): 열 때 네 탭을 모두 그려 가장 긴 높이를 잼 · 재는 동안 고른 회차 · 서명 부르기는 그대로 두고 끝나면 지금 탭으로 되돌림
  SY_TABWIN.bind(m.querySelector('.gd-win'), {keys:()=>Object.keys(GD_DOCS), cur:()=>gdKind,
    show:k=>{ if(!k || !GD_DOCS[k]) return; if(k===gdKind){ gdFill(k); return; } const r=gdRnd, sf=gdSigFor; gdMeasure=true; gdRnd=-1; try{ gdFill(k); } finally{ gdMeasure=false; gdRnd=r; gdSigFor=sf; } }});
  m.addEventListener('change', ev=>{ if(ev.target.id!=='gdRoundSel' || !gdKind) return; gdRnd=+ev.target.value; gdSigFor=''; gdFill(gdKind); });   // 회차 고르기
  //  신청서가 먼저 (2026-12-19 밤 운영팀 「안내서 · 서약서 체크를 먼저 누르면 경고 · 눌러지지 않게 — 신청서를 받는 것이 가장 우선」): 신청서를 냈거나 신청서 체크가 있어야 안내서 · 서약서 체크가 됨 · 풀기는 늘 됨 · 링크 복사는 막지 않음
  //  → 2026-12-23 운영팀 「없어도 체크는 되게 · 다만 사유가 있어야 하고 · 그 사유는 예약 메모에」: 신청서를 안 냈고 신청서 체크도 없으면 사유 창 → 사유를 적고 「확인」 해야 체크(과업이 이어짐) · 빈 사유 · × · Esc 면 체크 안 됨
  //    사유 = 예약 메모 기록 한 줄 「[안내서 · 서약서] 신청서 없이 진행 — 사유」 (기록 머리에 일시 · 적은 사람 · 저장하면 수정 기록 「예약 메모 기록 더함」) · 체크를 풀어도 메모는 그대로 · 사전답사 체크(#ckTour)도 같게
  const gdWhyM=document.getElementById('gdWhyModal'), gdWhyIn=document.getElementById('gdWhyIn'); let gdWhyCk=null;
  const gdWhyClose=()=>{ gdWhyM.hidden=true; gdWhyCk=null; };
  [['ckGDoc','안내서 · 서약서'],['ckTour','사전답사']].forEach(([id, lab])=>{ const c=document.getElementById(id); if(!c) return;
    c.addEventListener('click', ev=>{ if(!c.checked) return;   // click 때 checked 는 바뀐 뒤 값 · 풀기는 늘 됨
      const st=gdStateOf(editingId), a=document.getElementById('ckGApply');
      if((st && st.applyAny) || (a && a.checked)) return;
      ev.preventDefault(); gdWhyCk={c, lab}; gdWhyIn.value=''; document.getElementById('gdWhyWhat').textContent=`${lab} — 단체예약 신청서를 아직 받지 않았습니다`;
      gdWhyM.hidden=false; setTimeout(()=>gdWhyIn.focus(), 0); }); });
  document.getElementById('gdWhyOk').onclick=()=>{ const w=gdWhyCk; if(!w) return gdWhyClose();
    const why=gdWhyIn.value.trim().replace(/\s*\n\s*/g,' '); if(!why){ gdWhyIn.focus(); toast('사유를 적어 주세요.'); return; }
    const n={id:noteNewId(), t:new Date().toISOString(), by:actName()||savedOwner()||'', text:`[${w.lab}] 신청서 없이 진행 — ${why}`};
    notes=noteSort([...notes, n]); noteOwn.add(n.id); renderNotes(true);
    gdWhyClose(); w.c.checked=true; w.c.dispatchEvent(new Event('change', {bubbles:true})); };   // change = 문서 허브 체크와 같은 길(rec.want… · 과업)
  document.getElementById('gdWhyX').onclick=gdWhyClose;
  gdWhyIn.addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); document.getElementById('gdWhyOk').click(); } });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !gdWhyM.hidden){ e.preventDefault(); gdWhyClose(); } });
  document.getElementById('gdClose').onclick=close;
  document.addEventListener('keydown', ev=>{ if(ev.key==='Escape' && !m.hidden) close(); });
  document.getElementById('gdCopy').onclick=()=>{ if(gdKind) gdCopyLink(gdKind, document.getElementById('gdCopy')); };
  m.addEventListener('click', async ev=>{ if(!ev.target.closest('#gdOpen') || !gdKind) return; if(!editingId){ toast(GD_NOSAVE); return; } const k=gdKind, w=window.open('about:blank', '_blank');
    try{ const t=await gdTok(); if(w) w.location.href=gdUrl(k, t, true); else window.open(gdUrl(k, t, true), '_blank'); }
    catch(_){ if(w) w.close(); toast('문서를 열지 못했습니다. 잠시 뒤 다시 눌러 주세요.'); } });
  SY.help(document.getElementById('gdHelp'), ()=>`<p>문서 이름을 누르면 그 문서의 창이 열립니다 — 고객이 낸 신청서 · 서명을 보고(여러 번 냈으면 회차를 골라 그때 낸 내용), 이 예약 전용 고객 링크는 창 안 복사 아이콘으로 복사합니다. 고객은 로그인 없이 열고, 낸 것은 이 예약에 바로 들어옵니다. 폴더 단추도 같은 창입니다(신청서부터).</p>
    <ul><li>체크하면 추후 과업 「${SY.esc(AUTO_TASKS.gasend)}」 · 「${SY.esc(AUTO_TASKS.gdsend)}」 (고객 링크가 든 멘트 복사)</li><li>신청서를 받기 전(신청서 체크도 없을 때) 안내서 · 서약서 · 사전답사를 체크하면 사유를 묻고, 사유는 예약 메모에 남습니다</li><li>사전답사: 이름을 누르면 사전답사 창(링크 복사는 창 안) · 체크하면 추후 과업 「${SY.esc(AUTO_TASKS.gvsend)}」 (링크가 든 멘트 복사) · 고객이 신청서를 내면 사전답사 정보가 들어가고 과업 「${SY.esc(AUTO_TASKS.tour)}」 (사전답사 정보가 이미 있으면 그대로 두고 예약 메모에) · 답사 정보는 폴더 창 「사전답사」에서 고침</li><li>단체예약 신청서를 내면 → 가예약 · 과업 「${SY.esc(AUTO_TASKS.gcall||'전화 상담 진행')}」</li><li>안내서는 「다 읽었습니다」를 누르면 열람 완료만 표시 (단계 · 과업은 그대로)</li>
    <li>서약서에 서명하면 → 예약확정 · 과업 「${SY.esc(AUTO_TASKS.gerp||'전산예약하기')}」 (안내서를 안 읽었어도)</li><li>단계는 올라가기만 합니다 (예약확정 · 예약취소는 그대로)</li></ul>`);
  SY.live.onRev(()=>setTimeout(gdPaint, 1500));   // 고객이 낸 것이 다른 컴퓨터 · 서버에서 들어오면 (기록을 다시 받은 뒤)
  gdPaint(); }
// ===== 문서 허브 체크 → 보내기 과업의 멘트 (2026-12-19 저녁 운영팀 「신청서 앞에 체크 하나 · 안내서랑 서약서를 묶어서 체크 하나 · 멘트 복사」) =====
//  체크 = rec.wantApply · rec.wantGdoc (견적서 · 거래명세서 체크와 같은 방식 · 09-tasks.js syncAutoTasks 「단체예약 신청서 보내기」 gasend · 「단체예약 안내서 · 서약서 보내기」 gdsend)
//  멘트 틀은 추후과업 메시지 관리 「복사 멘트」에서 고칠 수 있음 (js/taskcfg.js TCFG_DEF_NOTE) · 링크 = 이 예약 전용 링크({신청서링크} · {안내서링크} · {서약서링크})
const GASEND_MSG = `[사유원] 단체예약 신청서 송부
안녕하세요, 사유원입니다.

사유원 단체 방문을 계획해 주셔서 진심으로 감사드립니다.
아래 링크에서 단체예약 신청서를 작성해 주시면, 예약 담당자가 내용을 꼼꼼히 확인한 뒤 전화로 연락드리겠습니다.
(링크 : {신청서링크})

작성하시다가 궁금하신 점이 생기시면 언제든 편하게 연락 주세요.
감사합니다.`;
const GDSEND_MSG = `[사유원] 단체예약 안내서 및 서약서 송부
안녕하세요, 사유원입니다.

단체예약을 신청해 주셔서 감사합니다.
단체예약의 최종 등록을 위해 단체예약 안내서와 서약서를 보내드립니다.
(안내서 링크 : {안내서링크})
(서약서 링크 : {서약서링크})

안내서를 통해 사유원 방문에 필요한 내용을 미리 살펴봐 주세요. 서약서에 서명해 주신 것이 확인되면 전산에 예약을 등록하고, 카카오톡으로 예약 티켓도 보내드리겠습니다.

확인하시는 중에 궁금한 점이 생기시면 언제든 연락 주세요.
감사합니다.`;
//  사전답사 신청서 보내기 (2026-12-19 · 운영팀 「사전답사 체크를 누르면 사전답사 보내라는 추후과업」 · 체크 = rec.wantVisit · 고객이 사전답사 신청서를 내면 저절로 완료)
const GVSEND_MSG = `[사유원] 사전 답사 신청서 송부
안녕하세요, 사유원입니다.

단체 방문 전 사전 답사를 원하시면 아래 링크에서 사전 답사 신청서를 작성해 주세요.
(링크 : {사전답사링크})

사전 답사는 방문일 이전에만 가능하며, 사유원 직원의 안내 · 해설 없이 자유롭게 둘러보시는 방식입니다.
궁금하신 점이 생기시면 언제든 편하게 연락 주세요.
감사합니다.`;
//  이 예약의 고객 링크 (열쇠가 아직 없으면 안내 글 — 단체 화면이 열쇠를 만들면 링크로 바뀜)
var GD_NOLINK='(예약을 저장하면 링크가 만들어집니다)', GD_NOSAVE='예약을 저장하면 고객 링크를 쓸 수 있습니다.';
function gdLink(k){ const id=typeof editingId==='undefined' ? '' : editingId; if(!id) return GD_NOLINK;
  const st=gdStateOf(id), t=(st && st.tok) || GD_TOKS[id]; return t ? gdUrl(k, t) : '(링크를 만드는 중입니다)'; }
const gdFillLinks = s => String(s||'').split('{신청서링크}').join(gdLink('apply')).split('{안내서링크}').join(gdLink('guide')).split('{서약서링크}').join(gdLink('pledge')).split('{사전답사링크}').join(gdLink('visit'));
function gdMsg(id){ return gdFillLinks(id==='gasend' ? GASEND_MSG : id==='gvsend' ? GVSEND_MSG : GDSEND_MSG); }
//  열어 둔 예약에 안 끝난 보내기 과업이 있는데 열쇠가 없으면 만들어 두고 다시 그림 (renderTasks 끝에서)
function gdTaskTok(){ const id=typeof editingId==='undefined' ? '' : editingId; if(!id || gdTokBusy===id) return;
  if(!tasks.some(t=>(t.id==='gasend' || t.id==='gdsend' || t.id==='gvsend') && !t.done && !t.removed)) return;
  const st=gdStateOf(id); if((st && st.tok) || GD_TOKS[id]) return;
  gdTokBusy=id; gdTok().then(()=>{ gdTokBusy=''; if(editingId===id) renderTasks(); }).catch(()=>{ gdTokBusy=''; }); }
//  「멘트 복사」를 눌렀는데 열쇠가 아직 없으면: 만든 뒤 다시 누름 (true = 기다리는 중)
function gdTokFirst(again){ const id=typeof editingId==='undefined' ? '' : editingId; if(!id) return false; const st=gdStateOf(id); if((st && st.tok) || GD_TOKS[id]) return false;
  gdTok().then(()=>{ if(editingId===id){ renderTasks(); again(); } }).catch(()=>toast('고객 링크를 만들지 못했습니다. 잠시 뒤 다시 눌러 주세요.')); return true; }
// 문서 허브 과업 규칙 (추후과업 메시지 관리 「전화 상담 진행」 · 「전산예약하기」를 열면 보임 · js/taskcfg.js) — 규칙을 바꾸면 이 글도 같이
const GDOC_RULES = `■ 무엇
  단체예약 화면 2열 「문서 허브」의 세 문서(단체예약 신청서 · 안내서 · 서약서)를 고객이 내면 단계가 올라가고 과업이 생김
  고객은 예약마다 따로 된 링크(문서 허브의 「고객 링크 복사」)로 로그인 없이 열고 냄

■ 단체예약 신청서를 내면 (예약 전용 링크 · 일반 신청서로 처음 낸 것 모두)
  예약상담이면 가예약으로 (이미 가예약 · 예약확정이면 그대로 · 예약취소는 바꾸지 않음)
  과업 「전화 상담 진행」 — 세부 과업: 예약내용 확인 후 전화 · 단체관람 안내서와 서약서 메일로 송부
  마감 = 신청서가 들어온 날 · 담당 = 영업 담당 (메시지 관리에서 정하면 그 사람)
  고객 기타 문의는 예약 메모에 한 줄 · 예약 칸은 비어 있는 것만 채움 (품목은 예약에 품목이 하나도 없을 때만)

■ 고객이 신청서를 고쳐 다시 내면 (보낸 뒤 「신청한 내용 수정하기」 · 예약 전용 링크로 다시 낸 것)
  예약 내역(칸 · 단계)은 바꾸지 않음 — 앞 신청서와 견줘 바뀐 점만 예약 메모에 「[일시 고객 신청서 수정] 예약 내역에는 반영 안 함」 + 바뀐 줄
  과업 「예약 신청서 변경 내용 검토하기」 — 메모 = 그 바뀐 점 · 마감 = 고쳐 낸 날 · 담당 = 영업 담당
  예약 내역을 고친 신청서대로 고치면 저절로 완료 — 바뀐 줄(방문일 · 인원 · 품목 수량 · 학생 · 특별 할인 …)마다 지금 예약이 마지막 신청서와 같을 때 · 견줄 수 없는 것(장소 대관 등)이 바뀌었으면 직접 체크 · 기타 문의는 견주지 않음
  검토를 끝낸 뒤 또 고쳐 내면 과업이 다시 열리고 메모가 새 내용으로 바뀜 (열려 있을 때 또 오면 메모 아래에 더함) · 바뀐 것이 없으면 아무것도 생기지 않음

■ 문서 허브의 체크 (보내기 과업)
  단체예약 신청서 앞 체크 → 과업 「단체예약 신청서 보내기」 · 안내서 · 서약서 앞 체크 → 과업 「단체예약 안내서 · 서약서 보내기」 (예약상담에서도 생김)
  과업에 고객에게 보낼 멘트 · 「멘트 복사」 — 링크는 이 예약 전용 링크 (그 링크로 낸 것은 이 예약에 들어옴) · 멘트 틀은 이 창의 「복사 멘트」에서 고침
  마감 = 체크한 날 · 체크를 풀면 (손대지 않은) 과업은 빠짐
  고객이 신청서를 내면 「신청서 보내기」 · 서약서에 서명하면 「안내서 · 서약서 보내기」는 저절로 완료
  「안내서 · 서약서 보내기」를 끝내면 「전화 상담 진행」의 세부 과업 「단체관람 안내서와 서약서 메일로 송부」도 체크됨

■ 단체관람 안내서
  고객이 끝까지 읽고 「다 읽었습니다」를 누르면 문서 허브에 「열람 완료」와 일시만 보임 — 단계 · 과업은 바뀌지 않음

■ 단체관람 서약서에 서명하면
  예약확정이 아니면 예약확정으로 (예약취소는 바꾸지 않음) — 안내서를 읽었는지와 상관없음 (서명이 먼저 와도 같음)
  과업 「전산예약하기」 — 「전산 예약」과 같은 과업: 체크하면 전산 내역 붙여넣기 창 · 전산 내역을 붙여 넣으면 끝 · 문구 = 전산 비고
  마감 = 서명한 날

■ 서명 전에는 전산 예약을 하지 않음
  문서 허브로 신청서나 서약서가 들어온 예약은, 서약서에 서명하기 전에는 「전산 예약」 · 「전산 내역 대조」 과업이 생기지 않음 (가예약이어도)
  이미 「전산 예약」 과업이 있던 예약(예전 예약 · 전화로 만든 예약)은 그대로 · 이미 전산에 등록한 예약도 그대로

■ 단계는 올라가기만
  예약상담 → 가예약 → 예약확정 · 고객이 낸 것으로 단계가 내려가지 않음 · 직원이 단계를 직접 바꾸는 것은 그대로 됨
  단계가 바뀐 것 · 낸 것은 그 예약의 수정 기록에 「고객」으로 남음`;
// 사전답사 과업 규칙 (추후과업 메시지 관리 「사전답사 전산에 등록하기」를 열면 보임 · js/taskcfg.js · 2026-12-19) — 규칙을 바꾸면 이 글도 같이
const TOUR_RULES = `■ 무엇
  예약에 사전답사 정보가 있으면 생김 — 영업 담당이 사전 답사를 사유원 전산에 등록하는 과업
  예약상담에서도 생김 · 마감 = 그날 · 메모 = 답사 정보(성명 · 연락처 · 일자 · 인원 · 입장시각) · 비고 문구 = 「단체명 사전답사」 (2명 이상이면 「/(인원 − 1)명 현장 결제 필요」 — 1명은 무료)

■ 사전답사 정보가 들어오는 길
  ① (직원이 직접 넣는 「답사 정보 고치기」 는 2026-12-22 없앰 — 직원은 사전답사를 입력하지 않음)
  ② 고객: 문서 허브 「사전답사」 이름을 눌러 복사한 고객 링크 · 단체관람 안내서의 「사전 답사 신청하기」 링크 · QR 코드로 사전답사 신청서를 냄
     → 예약의 사전답사 정보가 비어 있으면 그대로 채움 = 사전답사 체크 · 이 과업이 생김 (수정 기록에 「고객」)
     → 이미 사전답사 정보가 있으면(직원이 넣었거나 고객이 앞서 냄) 그대로 두고 예약 메모에 「[일시 고객 사전답사 신청] 사전답사 칸에는 반영 안 함」 + 낸 내용
     → 고객이 앞서 낸 신청을 고쳐 다시 내면(2026-12-21): 사전답사 칸이 고객이 앞서 낸 그대로면 새 내용으로 바꾸고(직원이 고친 칸은 그대로) 예약 메모에 바뀐 점(「항목: 앞 → 뒤」)
  ③ 단체상담 내역 붙여넣기의 답사 요청 정보
  · 고객 신청서의 입장 시각은 09:00 ~ 15:00 만 고를 수 있음 (앞서 낸 범위 밖 시각은 그대로 받음)

■ 끝내는 법 = 전산 내역을 붙여 넣어 확인 (2026-12-22)
  과업을 체크하면 「사전답사 전산 내역 붙여넣기」 창이 열림 — 전산에 등록한 사전답사 내역을 붙여 넣으면 사전답사 신청과 나란히 보임
  견주는 것: 방문일 · 입장 시각 · 인원 · 단체명 · 연락처 (전산 글에서 읽은 것만 · 다른 줄은 「다름」으로 눈에 띄게)
  다른 항목이 없으면 「확인」 = 완료 · 읽은 값이 없어도 붙인 글을 보고 끝낼 수 있음
  다른 항목이 있으면 갈래 셋 (단체 「전산 내역 대조」처럼):
    그대로 확인 = 완료 (다른 점은 수정 기록에)
    전산이 맞음 → 예약 고치기 = 예약의 사전답사 정보(일자 · 입장시각 · 인원 · 연락처)를 전산대로 고치고 완료 (단체명은 예약 전체 이름이라 그대로)
    예약이 맞음 → 전산 고치기 = 과업은 열린 채 다른 항목마다 세부 과업 「전산 고치기 · 항목: 예약 … / 전산 …」 → 전산을 고친 뒤 세부 과업을 모두 체크하면 완료
  붙인 내역은 과업에 남고 수정 기록에 「[과업] 사전답사 전산에 등록하기 전산 내역 붙여넣음 (다른 항목: …)」 · 예약 칸은 바꾸지 않음
  나의 할일 · 첫 화면 · 알림에서 체크하면 그 예약을 열고 붙여넣기 창 · 이미 끝낸 예전 과업은 그대로

■ 고객이 고쳐 다시 내면 과업이 다시 열림 (2026-12-21)
  이미 끝낸(체크한) 과업은 완료가 풀려 영업 담당 나의 할일에 다시 뜸 (다시 전산 내역을 붙여 넣어 확인해야 끝남) · 아직 끝내지 않았으면 과업은 하나 그대로(겹쳐 생기지 않음)
  어느 쪽이든 메모 = 사전답사 칸 + 「[고객 사전답사 수정 일시]」 바뀐 점 · 마감 = 다시 낸 날 (직접 바꾼 마감은 그대로) · 지운 과업은 되살리지 않음
  앞과 똑같이 다시 내면 아무것도 바뀌지 않음

■ 같은 것을 다시 내도 과업은 하나 · 단계는 바뀌지 않음
  답사 정보가 지워지면 손대지 않은 과업은 빠짐

■ 문서 허브 「사전답사」 앞 체크 = 과업 「사전답사 신청서 보내기」
  고객에게 보낼 멘트(이 예약 전용 사전답사 신청 링크) · 「멘트 복사」 — 멘트 틀은 이 창의 「복사 멘트」에서 고침 · 예약상담에서도 생김
  마감 = 체크한 날 · 체크를 풀면 (손대지 않은) 과업은 빠짐 · 고객이 사전답사 신청서를 내면 저절로 완료`;
// ===== 첫 화면(어느 단체인가요?) 「단체예약 신청서 링크」 (2026-12-19 밤 운영팀 「이 화면에 · 누르면 추후과업에 있는 메모가 링크와 함께 복사」) =====
//  누를 때마다 새 열쇠가 든 링크(/a/열쇠)를 넣은 「단체예약 신청서 보내기」 멘트 (메시지 관리에서 고친 틀 포함) — 2026-12-21 운영팀 「처음부터 열쇠가 들어간 링크가 생성되도록 · 처음에 보낼 때 무조건 다시 수정을 할 수 있도록」
//   서버 gdocBlank(api 84)가 예약 없이 열쇠만 만듦 → 고객이 처음 내면 새 예약(가예약)에 묶이고 같은 링크로 다시 열면 지난 내용 · 고쳐 보냄 · 서버가 아직 api 84 가 아니면 예전처럼 열쇠 없는 /a
{ const b=document.getElementById('startApplyMsg');
  if(b) b.onclick=async ()=>{ if(b.disabled) return; b.disabled=true; let url='';
    try{ const r=await SY.call({action:'gdocBlank'}); if(r && r.ok && /^[a-z0-9]{8}$/.test(String(r.t||''))) url=gdUrl('apply', r.t); }catch(_){}
    b.disabled=false; if(!url) url=gdApplyUrl();
    const txt=String(taskAuto({id:'gasend'})||'').split(GD_NOLINK).join(url).split('(링크를 만드는 중입니다)').join(url);
    if(await SY.copy(txt)) toast('단체예약 신청서 멘트를 링크와 함께 복사했습니다.'); else toast('복사하지 못했습니다. 다시 눌러 주세요.'); }; }
