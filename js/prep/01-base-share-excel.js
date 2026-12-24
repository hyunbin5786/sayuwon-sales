// ▣ js/prep/01-base-share-excel.js — 다음날 준비(prep.html)의 바탕: 작은 도구 · 공유 기록(단체예약) 읽기 · ① 전산 방문자내역 엑셀 읽기(parseVisitors · js/visitxl.js)
// ===== 다음날 고객 응대 준비 (prep.html) =====
// 공통 도구(SY: 공유 주소 · 날짜 · 전화 · esc · 저장소)는 js/common.js, 전체 구조는 docs 14절
// 준비할 날짜(기본 내일 · 엑셀 방문일이 다르면 팝업) → ① 방문자내역 엑셀 → ② 티켓 발권 대상(단체예약은 늘 자동 연결) → ④ 입장문 추천 · 표(목록 · 새로 조사 구분) · 엑셀 · 이미지

const $ = s => document.querySelector(s);
const esc = SY.esc;   // 공통 도구 (js/common.js)
let user={}; try{ user=SY.user()||JSON.parse(localStorage.getItem('sy_user')||'{}')||{}; }catch(_){}   // 관리자 계정으로 들어와 본인을 확인한 사람 = 그 사람 (SY.user · 2026-12-15)
$('#me').innerHTML = user.name ? `👤 <b>${esc(user.name)}</b>` : '';
function toast(m, ms=2600){ SY.toast(m, ms); }   // 공통 (js/common.js)
const DOW = SY.DOW;
const dLab = d => { const t=new Date(d+'T00:00'); return isNaN(t)?d:`${t.getMonth()+1}/${t.getDate()}(${DOW[t.getDay()]})`; };
const digits = SY.digits, norm = SY.key;   // 공통 (js/common.js)

// ===================== 공유 기록 (단체예약) =====================
const GROUP_CACHE_LS='sayuwon_intake_cache';
const getKey = SY.getKey;
const GROUP_TYPES=['예약확정','예약접수','공식예약'];   // 연결은 예약확정만 (2026-11-18 · 예약상담 · 가예약 · 예약취소는 가져오지 않음 · 예약접수 · 공식예약 = 예전 이름)
const isConfirmed = r => GROUP_TYPES.includes(r.callType) || (/^adm/.test(r.id||'') && (r.callType||'단체예약')==='단체예약');   // 관리자 사이트에서 온 예약도 확정
const memoVal = (r, label) => { const p=String(r.memo||'').split(' / ').map(s=>s.trim()).find(s=>s.startsWith(label+' ')); return p ? p.slice(label.length+1).trim() : ''; };   // 비고 칸 「입장문 치허문」 등
let groups = (()=>{ try{ return (JSON.parse(localStorage.getItem(GROUP_CACHE_LS)||'[]')||[]).filter(isConfirmed); }catch(_){ return []; } })();
async function loadGroups(){
  if(!getKey()){ $('#keyBox').hidden=false; return; }
  try{ const j=await SY.list(); groups=(j.items||[]).filter(isConfirmed); $('#keyBox').hidden=true; noticeFrom(j.items); agencyFrom(j.items); paintHist(j.items);
    if(state){ build(false); if(hasEdits()) scheduleAuto(); } }   // 저장 안 한 수정이 남아 있으면 버튼 옆에 알림
  catch(e){ if(e.code==='bad_key'){ $('#keyBox').hidden=false; toast(SY.authFail()); } else toast('단체예약을 불러오지 못했습니다. 마지막으로 받은 목록으로 보여 줍니다.'); }
}
// (팀 비밀번호 입력 칸은 없앰 · 2026-11-21 — 서버는 로그인으로 확인)

// ===================== ① 엑셀 (전산 방문자내역: HTML 표 모양의 .xls) =====================
// 열: 구분 · 방문일 · 성명 · 연락처 · 예약일시 · 프로그램유형 · 예약인원(어른 · 학생) · 불래원 · … · 결제수단 · 금액 · 입장정보(입장 · 퇴장) · 비고
// 한 줄 = 한 예약. 상품이 여러 개면 칸 안에서 줄바꿈으로 나뉨 (상품마다 인원)
// 실제로 오는 인원 (2026-12-07 운영팀): 한 예약에 관람과 식사 · 도슨트 같은 상품이 함께 있으면 더하지 않고 입장(관람) 상품의 인원만
//  (예: 평일 관람 45 + 사유의 밥상(단체) 50 + 해설사도슨트 → 45명). 입장 상품 = 이름에 「관람」(「평일(관람, 사담 런치1부)」 같은 관람+식사 묶음 · 학생 · 네이버 포함) 또는 「해오름」(새벽 산책)
//  입장 상품이 없으면(식사 · 프로그램만) 가장 큰 상품 인원 (같은 사람이 여러 상품을 함 · 더하지 않음). 상품 이름으로 가리는 규칙은 여기 한 곳 (ADMIT_RE)
//  관람 없이는 예약할 수 없으므로(2026-12-07 운영팀) 입장 상품이 없는 줄은 같은 단체의 관람 줄이 따로 있는 것 — 성명(빈칸 무시)이나 연락처(숫자)가 같은
//  다른 줄에 입장 상품이 있으면 그 줄은 0명 (관람 줄에서 이미 셈 · 중복 빼기). 같은 줄이 없으면 위 「가장 큰 상품 인원」 (이름에 「관람」이 없는 관람 포함 상품 대비)
// 2026-12-16 운영팀 「품목관리에서 관람, 관람+식사에 해당하는 것만 카운팅」: 품목관리 목록을 읽었으면(SY_KIND · js/common/13-cat-kind.js) 입장 상품 = 품목관리 구분이
//  관람 · 관람+식사인 상품만 · 그런 상품이 없는 줄(굿즈 · 식사 · 프로그램만 · 품목관리에 없는 상품만)은 0명. 품목관리에 없는 상품 이름은 파일 요약 줄에 ⚠ 로.
//  목록을 아직 못 읽었으면(드묾) 아래 예전 이름 규칙(ADMIT_RE · 가장 큰 상품 인원) 그대로. 엑셀을 넣을 때마다 · 화면을 열 때 새로 읽어 다시 셈
const ADMIT_RE = /관람|해오름/;   // 「프로그램(입장 포함)」 구분은 2026-12-25 없앰 (세는 것 = 관람 · 관람+식사 · 관람+프로그램)
const isAdmit = p => SY_KIND.ready() ? SY_KIND.counts(p) || VisitXL.adVirtual(p) : ADMIT_RE.test(p);   // adVirtual = 품목관리에 없을 때의 올데이 패키지 이름 (2026-12-19)
const hasAdmit = items => (items||[]).some(i=>i && i.p && isAdmit(i.p));
const visitPpl = items => { const L=(items||[]).filter(i=>i && i.p); if(!L.length) return null; const a=L.filter(i=>isAdmit(i.p));
  return a.length ? a.reduce((s,i)=>s+(+i.n||0),0) : SY_KIND.ready() ? 0 : Math.max(0, ...L.map(i=>+i.n||0)); };
const missProds = st => SY_KIND.ready() && st ? [...new Set(st.rows.flatMap(x=>(x.items||[]).filter(i=>i.p && +i.n>0 && SY_KIND.of(i.p)===undefined).map(i=>i.p)))] : [];   // 품목관리에 없는 상품 (인원이 있는 것만)
window.syPrepPpl = async items => { await SY_KIND.load(); return visitPpl(items); };   // 전 화면 자동 점검(tools/smoke-list.json)이 인원 셈을 확인하는 곳
// 0명이 될 예약은 묻기 (2026-12-17 운영팀 「고치지 말고 물어보는 걸로 · 사용자가 판단」 · 예: 법진스님 스페셜 차회): 인원이 있는데 세는 상품이 없는 줄(같은 사람의 관람 줄이 따로 있는 중복은 빼고)
//  = 묻는 줄(x.askable). 답은 그날 state.ask[줄 id] = true(넣기) · false(안 넣기) — 그날 그 엑셀에만 (품목관리는 그대로) · 같은 날 엑셀을 다시 넣어도 같은 줄이면 답 유지(줄 id 유지)
//  넣기 = 예약 인원(상품이 여럿이면 가장 큰 상품 인원 · 예전 규칙과 같음) · 목록을 못 읽었으면(SY_KIND.ready() 아님) 묻지 않음 · 창 = VisitXL.ask (js/visitxl.js)
// 올데이 패키지 묻기 (2026-12-19 · 같은 창): 엑셀 비고에 「올데이」 가 적힌 줄(x.ad = VisitXL.allday) · 답 = state.ask[줄 id+'ad'] · 「넣기」 면 x.use = 올데이 패키지로 바꾼 상품
//  (인원 · 티켓 발권 대상의 상품 · 안내 명단 상품이 이것으로) · 상품 원래 값(x.items)은 그대로 저장
//  묻는 때: 엑셀을 넣을 때 늘 · 저장된 날짜를 열 때는 답 없는 줄이 있으면 이 화면을 연 동안 그 날짜에 한 번(× 로 닫으면 파일 요약 줄 「⚠ 인원 확인」 으로)
const rowN = items => (items||[]).reduce((s,i)=>s+(+i.n||0),0);
const askPpl = items => Math.max(0, ...(items||[]).map(i=>+i.n||0));
const itemsOf = x => (x && x.use) || (x && x.items) || [];   // 올데이 패키지로 넣은 줄은 바꾼 상품 (2026-12-19)
const fixPpl = st => { if(!st || !Array.isArray(st.rows)) return st;   // 예전에 모두 더해 저장된 날짜도 열 때 다시 셈
  const nm=s=>String(s||'').replace(/\s/g,''), ph=s=>String(s||'').replace(/\D/g,''), adm=st.rows.filter(x=>hasAdmit(x.items));
  st.rows.forEach(x=>{ const ad=VisitXL.allday(x); x.ad=ad ? {snip:ad.snip, n:ad.n} : null; x.use = ad && (st.ask||{})[x.id+'ad']===true ? ad.items : null;   // 올데이 패키지 (2026-12-19)
    const ml = x.use ? null : VisitXL.meal(x); x.ml=ml; if(ml) x.use=VisitXL.mealItems(x, ml, (st.ask||{})[x.id+'ml']);   // 관람 + 패키지 (2026-12-25 · 답 = state.ask[줄 id+'ml'] 인원 배열 · 없으면 제안)
    const n=visitPpl(itemsOf(x)); if(n==null) return;
    const dup=!hasAdmit(x.items) && adm.some(y=>y!==x && ((nm(x.name) && nm(y.name)===nm(x.name)) || (ph(x.phone).length>=8 && ph(y.phone)===ph(x.phone))));
    x.askable = !dup && SY_KIND.ready() && !hasAdmit(x.items) && rowN(x.items)>0;   // 묻는 줄 (2026-12-17)
    x.ppl = dup ? 0 : x.askable && (st.ask||{})[x.id]===true ? askPpl(x.items) : n; });
  return st; };
const askedDays = new Set();   // 이 화면을 연 동안 이미 물은 날짜 (30초마다 받아 와도 다시 뜨지 않게)
let asking = false;
async function openAsk(all){   // all = 답한 줄까지 모두 (요약 줄 「인원 확인」 을 눌렀을 때)
  if(!state || asking) return; const d=state.date, A=askList(state).filter(o=>all || (state.ask||{})[o.k]==null); if(!A.length) return;
  asking=true; askedDays.add(d);
  const ans=await VisitXL.ask(A.map(({x,k,ad,ml})=>ml ? {name:x.name, ml:x.ml, on:(state.ask||{})[k]} : ad ? {name:x.name, n:x.ad.n, prod:VisitXL.adLine(x.ad), on:(state.ask||{})[k], ad:1}
    : {name:x.name, n:askPpl(x.items), prod:(x.items||[]).filter(i=>i.p).map(i=>`${i.p} ${+i.n||0}명`).join(' · '), on:(state.ask||{})[k]})).finally(()=>{ asking=false; });
  if(!ans || !state || state.date!==d) return;
  state.ask ||= {}; let ch=0; A.forEach((o,i)=>{ if(ans[i]!=null && state.ask[o.k]!==ans[i]){ state.ask[o.k]=ans[i]; ch++; } });
  if(!ch) return; fixPpl(state); build(false); saveState();
}
const askList = st => st.rows.flatMap(x=>[...(x.askable ? [{x, k:x.id}] : []), ...(x.ad ? [{x, k:x.id+'ad', ad:1}] : []), ...(x.ml ? [{x, k:x.id+'ml', ml:1}] : [])]);   // 묻는 줄: 0명 · 올데이 패키지 (2026-12-19) · 관람 + 패키지 (2026-12-25)
const askSoon = () => { if(state && !asking && !askedDays.has(state.date) && askList(state).some(o=>(state.ask||{})[o.k]==null)) setTimeout(()=>openAsk(false), 0); };
document.addEventListener('click', e=>{ if(e.target.closest && e.target.closest('#askBtn')) openAsk(true); });
const cellLines = td => VisitXL.lines(td);   // 전산 방문자내역 읽기 공통 = js/visitxl.js (2026-12-17 리팩토링 · 예약 현황 공유와 같이 씀)
function parseVisitors(text){
  const V=VisitXL.read(text), ix=V.ix;
  const C={ kind:ix(/^구분$/), date:ix(/^방문일/), name:ix(/^성명/), phone:ix(/^연락처/), at:ix(/^예약일시/), prog:ix(/^프로그램/), adult:ix(/어른/), student:ix(/학생/), pay:ix(/^결제수단/), note:ix(/^비고/) };
  const rows=[];
  V.each(C.name, (tds, name, i)=>{
    const prods=cellLines(tds[C.prog]).filter(Boolean), ad=cellLines(tds[C.adult]).map(v=>+v||0), st=cellLines(tds[C.student]).map(v=>+v||0);
    const items=prods.map((p,k)=>({p, n:(ad[k]||0)+(st[k]||0)}));
    rows.push({ id:'x'+i, at:C.at>=0 ? (tds[C.at]?.textContent||'').replace(/\s+/g,' ').trim() : '', kind:tds[C.kind]?.textContent.trim()||'', date:(tds[C.date]?.textContent.match(/(\d{4})\D(\d{1,2})\D(\d{1,2})/)||[]).slice(1).map((v,j)=>j?v.padStart(2,'0'):v).join('-'),
      name, phone:tds[C.phone]?.textContent.trim()||'', items, mx:VisitXL.readMoney(V, tds, cellLines), ppl: visitPpl(items) ?? (ad.reduce((s,v)=>s+v,0)+st.reduce((s,v)=>s+v,0)),
      pay:cellLines(tds[C.pay]).filter(Boolean).join(', '), note:C.note>=0 ? tds[C.note].innerHTML.replace(/<\/p>|<br\s*\/?>/gi,' / ').replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').replace(/(\s*\/\s*)+$/,'').trim() : '' });   // 비고: 문단은 ' / '로
  });
  const date = V.date || (rows.find(r=>r.date)||{}).date || '';
  return fixPpl({ date, rows });
}
// 같은 날 엑셀을 다시 넣을 때 (2026-11-20 · 성명 기준): 예약이 늘거나 취소돼서 새로 받은 엑셀
//  - 성명이 같은 예약 = 이전 줄 그대로 (줄 번호 · 고친 것 · 고른 것 · 연결 · 연락 체크 유지)
//  - 새 엑셀에 없는 성명 = 그 줄을 지움 (취소) · 새 엑셀에만 있는 성명 = 새 줄
//  - 같은 성명이 여러 줄이면 위에서부터 하나씩 짝지음
function mergeVisitors(old, fresh){
  const nm=s=>String(s||'').replace(/\s/g,''), used=new Set(), keep=[], add=[];
  fresh.forEach(n=>{ const o=old.find(x=>!used.has(x) && nm(x.name)===nm(n.name)); if(o){ used.add(o); if(!o.at && n.at) o.at=n.at; if(n.mx && (o.items||[]).map(i=>i.p).join('|')===(n.items||[]).map(i=>i.p).join('|')) o.mx=n.mx; keep.push(o); } else add.push(n); });
  const gone=old.filter(x=>!used.has(x));
  let k=old.reduce((mx,x)=>Math.max(mx, +(String(x.id).match(/^x(\d+)$/)||[])[1]||0), -1)+1;   // 새 줄 번호 = 이어서 (지운 줄 · 이미 있던 줄의 고친 것과 안 섞이게)
  add.forEach(n=>{ n.id='x'+(k++); });
  return { rows:fixPpl({rows:[...old.filter(x=>used.has(x)), ...add]}).rows, added:add.length, kept:keep.length, gone };
}
async function readFile(f){
  $('#fileErr').textContent='';
  try{
    const buf=await f.arrayBuffer(), head=new Uint8Array(buf.slice(0,4));
    if(head[0]===0x50 && head[1]===0x4b) throw new Error('.xlsx 파일입니다. 전산 방문자내역에서 내려받은 .xls 파일을 그대로 넣어 주세요.');
    if(head[0]===0xd0 && head[1]===0xcf) throw new Error('예전 엑셀(.xls 바이너리) 파일입니다. 전산 방문자내역에서 내려받은 파일을 그대로 넣어 주세요.');
    await SY_KIND.load();   // 품목관리 구분을 넣을 때마다 새로 (2026-12-16)
    const text=new TextDecoder('utf-8').decode(buf), v=parseVisitors(text);
    if(!v.rows.length) throw new Error('예약 줄을 찾지 못했습니다.');
    if(v.date && v.date!==prepDate){ showDateModal(`넣은 엑셀의 방문일은 <b>${esc(dLab(v.date))}</b>인데, 준비할 날짜는 <b>${esc(dLab(prepDate))}</b>입니다.<br>${esc(dLab(prepDate))} 방문자내역 엑셀로 바꿔 주세요.`); return; }   // 다음날(준비할 날짜) 파일이 아니면 읽지 않음 (2026-11-18)
    const d=v.date||prepDate;
    if(window.syDaily) syDaily.mark('prep', '엑셀 넣음');   // 매일 과업 「했다」 = 그날 방문자내역 엑셀을 넣음 (2026-12-04 · js/dailyguard.js · 16:00 공통 업무에서 빠짐)
    if(state && state.date===d && Array.isArray(state.rows) && state.rows.length){   // 같은 날 엑셀을 다시 넣으면: 성명이 같으면 유지 · 없어진 성명은 지움 · 새 성명은 추가 (2026-11-20)
      const m=mergeVisitors(state.rows, v.rows); state.rows=m.rows; state.file=f.name; fixPpl(state); askedDays.delete(d);   // 남은 줄은 그날 답(state.ask)으로 다시 셈 · 답 없는 0명 줄은 다시 물음
      m.gone.forEach(x=>{ if(state.ask){ delete state.ask[x.id]; delete state.ask[x.id+'ad']; } delete state.sel[x.id]; delete state.link[x.id]; delete state.edit[x.id]; if(state.saved) delete state.saved[x.id]; });   // 지운 줄의 고른 것 · 연결 · 고친 것도
      build(true); saveState();
      const parts=[m.added?`새 예약 ${m.added}건 추가`:'', m.gone.length?`없어진 예약 ${m.gone.length}건 삭제 (${m.gone.map(x=>x.name).join(', ')})`:'', `그대로 ${m.kept}건`].filter(Boolean);
      toast(m.added || m.gone.length ? parts.join(' · ') : `바뀐 예약이 없습니다 (그대로 ${m.kept}건)`, 4000); return; }
    state={ file:f.name, date:d, rows:v.rows, sel:{}, link:{}, edit:{}, ask:{} }; askedDays.delete(d);
    build(true); saveState(); toast(`${v.rows.length}건을 읽었습니다.`);
  }catch(e){ $('#fileErr').textContent = e.message || '파일을 읽지 못했습니다.'; }
}
$('#file').addEventListener('change', e=>{ const f=e.target.files[0]; if(f) readFile(f); e.target.value=''; });
const drop=$('#drop');
['dragenter','dragover'].forEach(ev=>drop.addEventListener(ev, e=>{ e.preventDefault(); drop.classList.add('over'); }));
['dragleave','drop'].forEach(ev=>drop.addEventListener(ev, e=>{ e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e=>{ const f=e.dataTransfer.files[0]; if(f) readFile(f); });

