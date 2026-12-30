// ===== 예약 취소 요청 (cancel.html · 2026-11-19) =====
// 직원이 취소 담당자에게 예약 취소 처리를 부탁하는 요청서 (예전 엑셀 「사유원 예약 취소 요청」을 옮김)
//  ① 취소 요청하기: 방문일 · 예약 사이트 · 예약자 이름 · 연락처 · 예약 번호 · 취소 내용(전체 환불 / 부분 취소 + 취소할 인원 / 기타 취소 — 따로 걸린 규칙 없음 · 2026-12-05) · 취소 사유(하나만 · 기타면 자세히) · 증빙 서류(+ PDF · JPG · PNG 올리기) · 환불 계좌(가상계좌 결제 시: 은행 · 계좌번호 · 본인 / 타인 계좌 + 이름) · 요청자 = 로그인 이름
//     빠진 정보가 있어도 보낼 수 있음 (확인 팝업) → 요청 목록에서 「정보 채우기」 · 「증빙 올리기」로 나중에 채움 (2026-11-23)
//  ② 요청 목록 · 처리: 처리 전 / 처리 완료 / 전체 · 「정보 덜 된 것만」 · 찾기 · 「처리 완료」(처리 메모 · 처리한 사람 · 시각) · 「되돌리기」
//  저장: 공유 기록(calls) 통화 구분 「취소요청」, 4만 자씩 나눠 id cxreq0 · cxreq1 … ({part, of, at, rows:[요청…]}). 저장 직전 최신 목록을 다시 받아 그 위에 반영
//  삭제 (2026-12-26 운영팀): 줄을 지우지 않고 del:{at, by, why, done0(삭제 전 처리 상태)} 을 적음 — 다른 화면 · 서버(첫 화면 공통 업무 · 나의 할일 · 자동 배정)는 done 만 보므로 done:{at, by, del:1} 도 함께 적어 「끝난 요청」으로 보이게 함 · 「삭제됨」 목록에서 되살리면 done0 으로 돌아감
//  요청 한 줄: {id, at, by, date, site, name, phone, no, kind, amt(취소 내용 글), ppl(예약 인원), cnt(취소할 인원), erp(전산 예약 상품 · 인원 · 금액), why, whyTxt, doc, files:[{name,url,at,by}], acc(글), accBank, accNo, accOwn(본인|타인), accName, done, edited}
(function(){
  const $ = s => document.querySelector(s), esc = SY.esc;
  const user = SY.user() || {}; $('#me').innerHTML = user.name ? `<b>${esc(user.name)}</b>` : '';
  if(user.name) SY_AUTO.headBtn(['cxtask'], '예약 취소 요청');   // 머리줄 「알림 관리」 — 담당 과업 켜기 · 끄기 (2026-12-04 · js/common.js SY_AUTO)
  const toast = (m, ms=2600) => SY.toast(m, ms), st = SY.saveSt, digits = SY.digits;   // 알림 · 저장 상태 · 숫자만 = 공통 (js/common.js)
  const TYPE='취소요청', PART=i=>'cxreq'+i, MAXC=40000;
  const newId = () => SY.newId('x');
  const atLab = iso => { const x=new Date(iso||''); return isNaN(x) ? '' : `${x.getMonth()+1}/${x.getDate()}(${SY.DOW[x.getDay()]}) ${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`; };
  const dLab = d => /^\d{4}-\d{2}-\d{2}$/.test(d||'') ? SY.dateDisp(d) : (d||'');
  let reqs=[], loaded=false, busy=false, tab='req', flt='open';
  const live = r => !r.del;   // 삭제하지 않은 요청

  // ---------- 받기 · 저장 (나눠 저장) ----------
  function fromItems(items){
    const ps=(items||[]).filter(x=>x.callType===TYPE && /^cxreq\d+$/.test(x.id||'')).map(x=>{ let j=null; try{ j=JSON.parse(x.history||'null'); }catch(_){} return j && Array.isArray(j.rows) ? {...j, id:x.id} : null; }).filter(Boolean);
    if(!ps.length) return {rows:[], parts:[]};
    const at=ps.map(p=>String(p.at||'')).sort().pop();
    return { rows: ps.filter(p=>String(p.at||'')===at).sort((a,b)=>a.part-b.part).flatMap(p=>p.rows), parts: ps.map(p=>p.id) };
  }
  let lastItems=[];   // 받은 공유 기록 전체 (담당자 과업 = 개인 업무 줄을 찾을 때)
  const fetchAll = async () => { lastItems=(await SY.list()).items||[]; return fromItems(lastItems); };   // 같이 쓰는 사본 + 바뀐 것만 (2026-11-21)

  // ---------- 담당자 → 그 사람의 나의 할일 (2026-11-30 · 운영팀 요청) ----------
  //  담당자를 골라 보내면 그 사람의 개인 업무 줄 하나(통화 구분 「개인업무」 · id cxt+요청 id · 마감 = 배정한 날)를 만듦 — 첫 화면 공통 업무에서 배정한 업무와 같은 모양
  //   d.cm = {id:'cancel', keys:[요청 id], href:'cancel.html?open=요청 id'} → 요청이 「처리 완료」가 되면 나의 할일 · 첫 화면에서 저절로 빠짐 (js/opslib.js opsCmEnded)
  //  담당자가 없거나 멤버에서 빠진 사람이면 첫 화면 공통 업무에 뜸 (js/portal.js commonExtra 의 cancel · 이 화면은 아무것도 만들지 않음)
  const TASK_TYPE='개인업무';
  let members=[];   // 멤버관리에 등록된 사람 (뺀 사람 제외)
  SY.call({action:'members'}).then(j=>{ members=(j.members||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean); paintFormOwner(); refillOwner(); render(); }).catch(()=>{});
  const cxTasks = id => (lastItems||[]).filter(x=>!x.deleted && x.callType===TASK_TYPE).map(x=>{ let j=null; try{ j=JSON.parse(x.history||'null'); }catch(_){} const d=j && j.d;
    return d && d.cm && d.cm.id==='cancel' && (d.cm.keys||[]).includes(id) ? {it:x, j, owner:SY.names(Array.isArray(d.owners) && d.owners.length ? d.owners : (d.owner||x.owner||'')).join(', ')} : null; }).filter(Boolean);
  const ownerOf = r => { const t=cxTasks(r.id)[0]; return t ? t.owner : SY.names(r.owner).join(', '); };   // 첫 화면에서 배정한 것도 담당으로 봄 · 여러 명은 「A, B」 (2026-12-05)
  const cxTitle = r => `예약 취소 요청 · ${r.name||r.no||r.phone||'(이름 없음)'}${/^\d{4}-\d{2}-\d{2}$/.test(r.date||'') ? ` (${+r.date.slice(5,7)}/${+r.date.slice(8,10)} 방문)` : ''}`;
  const ymdNow = () => { const x=new Date(); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`; };
  async function syncTask(r, want){ want=SY.names(want).join(', '); if(want && !SY_AUTO.isOn('cxtask', lastItems)) want='';   // want = 담당자들 (여러 명 · 2026-12-05 · 과업은 하나 · 누구든 체크하면 끝)   // 담당 과업을 꺼 두면(이 화면 「알림 관리」 · SY_AUTO) 과업을 만들지 않음 (2026-12-04)
    const T=cxTasks(r.id), tid='cxt'+r.id, me=user.name||'', at=new Date().toISOString(), title=cxTitle(r);
    for(const t of T) if(t.it.id!==tid || !want){ await SY.call({action:'del', id:t.it.id}); if(SY.live) SY.live.post({t:'del', id:t.it.id}); lastItems=lastItems.filter(x=>x.id!==t.it.id); }   // 다른 담당 업무(첫 화면에서 배정한 것 등)는 삭제 표시 — 한 요청에 하나만
    if(!want) return;
    const old=T.find(t=>t.it.id===tid), od=old ? old.j.d : null;
    const odw=od ? SY.ownersOf(od).join(', ') : '';
    if(od && odw===want && od.title===title) return;
    const same=od && odw===want, due=same ? (od.due||ymdNow()) : ymdNow();
    const d=SY.setOwners({...(od||{}), title, repeat:'none', due, memo:(od&&od.memo)||'', subs:[], list:SY_AUTO.listOf('cxtask'), done: same ? (od.done||{}) : {}, cm:{id:'cancel', keys:[r.id], made:String(r.at||at).slice(0,10), href:'cancel.html?open='+encodeURIComponent(r.id), by:me, at}}, want);
    const log=[...((old && old.j.log)||[]), {at, by:me, what: !od ? `예약 취소 요청 담당 ${want}` : same ? '요청 내용 바뀜' : `담당 바꿈 ${odw} → ${want}`}].slice(-60);
    const item={id:tid, callType:TASK_TYPE, saved:(old && old.it.saved)||at, takenBy:me, owner:d.owner, summary:`${title} · 반복 없음`.slice(0,120), history:JSON.stringify({kind:'task', d, log})};
    await SY.call({action:'put', item}); if(SY.live) SY.live.post({t:'put', item});
    lastItems=[...lastItems.filter(x=>x.id!==tid), item];
  }
  // 요청서의 기본 담당자 (2026-11-30 운영팀 「많은 사람들이 담당자로 지정하는 사람을 자동으로 우선 채워주면」 · 예전 머리줄 「담당자」 고정 설정은 없앰):
  //  최근 보낸 요청 50건의 담당(첫 화면에서 배정한 사람 포함 · 멤버인 사람만) 가운데 가장 많이 지정된 사람 — 같으면 더 최근에 지정된 사람 · 아무도 없으면 비움(공통 업무)
  function topOwner(){ const cnt=new Map(), last=new Map();
    reqs.filter(live).sort((a,b)=>String(b.at||"").localeCompare(String(a.at||""))).slice(0,50).forEach((r,i)=>{ wantOf(ownerOf(r)).forEach(o=>{ cnt.set(o,(cnt.get(o)||0)+1); if(!last.has(o)) last.set(o,i); }); });
    return [...cnt.keys()].sort((a,b)=>cnt.get(b)-cnt.get(a) || last.get(a)-last.get(b))[0] || ""; }
  // 담당자 고르기의 항목 (요청서 · 목록 「담당」 열이 같이 씀): 없음(공통 업무) + 멤버 + 지금 값이 멤버가 아니면 「(멤버 아님)」
  //  2026-12-05 여러 명 체크(SY.whoBtn · 운영팀 「모든 담당 선택지는 1명 이상」) · 없음 = 공통 업무 · 기본 후보 = 내 팀 + 「다른 팀 보기」 · 저장 = 「A, B」 글
  const ownerBtn = (cur, attrs, cls) => SY.whoBtn({sel:SY.names(cur), names:[...members].sort((a,b)=>a.localeCompare(b,"ko")), def:'없음 (공통 업무)', attrs, cls:'sy-sel'+(cls?' '+cls:''), title:'담당자'});
  function paintFormOwner(v){ const s=$("#fOwner"), b=$("#fOwnerBox"); if(!s || !b) return; const cur=v!==undefined ? SY.names(v).join(', ') : s.value; s.value=cur; b.innerHTML=ownerBtn(cur, 'data-cxfown="1"'); }
  document.addEventListener('sy-who', e=>{ if(e.detail.ds.cxfown==null) return; paintFormOwner(e.detail.list); dirty(); });
  // 새 요청서이고 아직 아무것도 안 고쳤으면 기본 담당자를 다시 채움 (목록 · 멤버를 받은 뒤)
  const refillOwner = () => { if(!editId && snap0 && snapForm()===snap0){ paintFormOwner(topOwner()); snap0=snapForm(); dirty(); } };
  const ownerOk = n => !!n && (!members.length || members.includes(n));
  const wantOf = v => SY.names(v).filter(ownerOk);   // 담당자들 가운데 멤버인 사람만 (과업을 받을 사람)
  async function saveAll(list){
    const at=new Date().toISOString(), by=user.name||'', packs=[]; let cur=[], size=0;
    list.forEach(r=>{ const n=JSON.stringify(r).length+1; if(size+n>MAXC && cur.length){ packs.push(cur); cur=[]; size=0; } cur.push(r); size+=n; });
    if(cur.length || !packs.length) packs.push(cur);
    const old=(await fetchAll()).parts;
    for(let i=0;i<packs.length;i++) await SY.call({action:'put', item:{id:PART(i), callType:TYPE, saved:at, takenBy:by, owner:by, summary:`예약 취소 요청 ${i+1}/${packs.length} · ${list.length}건 · 처리 전 ${list.filter(r=>!r.done).length}건`, history:JSON.stringify({part:i, of:packs.length, at, rows:packs[i]})}});
    for(const id of old) if(+id.slice(5)>=packs.length) await SY.call({action:'del', id});
    reqs=list;
  }
  async function change(fn, okMsg){
    if(busy) return false; if(!SY.getKey()){ $('#keyBox').hidden=false; toast(SY.authFail()); return false; }
    busy=true; st('저장 중…', 'wait');
    try{ await saveAll(fn((await fetchAll()).rows)); render(); st(`저장됨 ${new Date().toTimeString().slice(0,5)}`, 'ok'); if(okMsg) toast(okMsg); return true; }
    catch(e){ st('저장 못 함 — 다시 해 주세요', 'bad'); toast(e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+(e.code||e.message)); return false; }
    finally{ busy=false; }
  }
  async function load(){
    if(!SY.getKey()){ $('#keyBox').hidden=false; return; }
    try{ reqs=(await fetchAll()).rows; loaded=true; $('#keyBox').hidden=true;
      refillOwner();   // 새 요청서의 담당자 = 가장 많이 지정된 사람 (목록을 받은 뒤에 앎)
      render(); openFromUrl(); }
    catch(e){ if(e.code==='bad_key'){ $('#keyBox').hidden=false; toast(SY.authFail()); } else st('불러오지 못함 — 잠시 뒤 다시 열어 주세요', 'bad'); loadFailed=true; render(); }
  }

  // ---------- 빠진 정보 (2026-11-23): 요청 목록에 「⚠ 빠진 정보」로 표시 · 「정보 덜 된 것만」으로 모아 보기 ----------
  //  환불 계좌는 가상계좌 결제일 때만 필요해서(결제 방법은 이 화면이 모름) 빠진 정보로 세지 않음
  //  2026-11-30: 결제수단(pay)이 있는 요청(이날부터 · 예전 요청은 그 칸이 없음) — 결제수단이 비었으면 빠짐 · 신용카드가 아니면 환불 계좌(은행 · 계좌번호 · 예금주)를 꼭 넣어야 함
  function missOf(r){
    const needAcc = r.pay!=null && !!r.pay && r.pay!=='신용카드';
    return [ r.pay!=null && !r.pay && '결제수단',
      needAcc && !r.accBank && '환불 계좌 은행', needAcc && !r.accNo && '환불 계좌번호', needAcc && !r.accName && (r.accOwn==='타인' || !r.name) && '예금주 이름',
      ...missOld(r).filter(m=>!(needAcc && /^(환불 계좌|예금주)/.test(m))) ].filter(Boolean);
  }
  function missOld(r){
    return [ !r.date && '방문일', !r.name && '예약자 이름', !r.phone && '연락처', !r.no && '예약 번호', !r.why && !r.whyTxt && '취소 사유',
      r.why==='기타' && !r.whyTxt && '사유 내용',
      r.kind==='부분 취소' && !r.cnt && !r.amt && '취소할 인원',
      (r.accBank || r.accNo) && !r.accBank && '환불 계좌 은행', (r.accBank || r.accNo) && !r.accNo && '환불 계좌번호', (r.accBank || r.accNo) && !r.accName && (r.accOwn==='타인' || !r.name) && '예금주 이름',   // 본인 계좌는 이름이 비어 있으면 예약자 이름으로 봄
      (r.doc==='받음' || r.doc==='받을 예정') && !(r.files||[]).length && '증빙 서류 파일' ].filter(Boolean);
  }
  const partTxt = (cnt, ppl) => cnt ? `${cnt}명 취소${ppl ? ` (${ppl}명 → ${ppl-cnt}명)` : ''}` : '';

  // ---------- 증빙 서류 올리기: 서버 「upload」 (단체 사업자등록증과 같은 곳 · 볼 때는 링크) ----------
  async function upFiles(fileList, info){
    if(!SY.getKey()){ $('#keyBox').hidden=false; toast(SY.authFail()); return []; }
    const out=[];
    for(const file of [...fileList]){
      // PDF · JPG(JPEG) · PNG — 컴퓨터에 따라 종류가 비어 있거나 image/jpg 로 오면 확장자로 정함
      const ext=(file.name.match(/\.([a-z0-9]+)$/i)||[])[1]?.toLowerCase()||'', mime={pdf:'application/pdf', jpg:'image/jpeg', jpeg:'image/jpeg', jfif:'image/jpeg', png:'image/png'}[ext] || (file.type==='image/jpg' ? 'image/jpeg' : file.type);
      if(!/^(application\/pdf|image\/jpeg|image\/png)$/.test(mime)){ toast(`「${file.name}」 — PDF · JPG · PNG 파일만 올릴 수 있습니다.`, 3400); continue; }
      if(file.size > 10*1024*1024){ toast(`「${file.name}」 — 10MB 이하 파일만 올릴 수 있습니다.`); continue; }
      try{
        const data = await new Promise((ok,no)=>{ const fr=new FileReader(); fr.onload=()=>ok(String(fr.result).split(',')[1]); fr.onerror=()=>no(fr.error); fr.readAsDataURL(file); });
        const j = await SY.call({action:'upload', name:file.name, mime, data, org:info.name||'예약자', date:info.date||'', kind:'취소 증빙'});
        out.push({name:j.file.name, url:j.file.url, at:j.file.at, by:user.name||''});
      }catch(e){ toast(`「${file.name}」을(를) 올리지 못했습니다: ${e.message||e.code}`, 4000); }
    }
    return out;
  }
  // 파일 주소 끝에 화면에 보이는 이름을 붙임 (2026-11-23): 브라우저가 탭 제목 · 저장할 때 파일 이름을 주소 끝(원래는 fxxxx 코드)에서 가져가기 때문.
  //  서버가 /file/<id>/<이름> 을 받을 때(api 8 이상)만 붙임 — 서버를 다시 배포하기 전에는 예전 주소 그대로
  let fileApi=0;
  fetch(SY.API_URL||SY_BACKEND.API_URL).then(r=>r.json()).then(j=>{ fileApi=+j.api||0; if(fileApi>=8){ render(); syncDoc(); } }).catch(()=>{});
  const fileHref = f => fileApi>=8 && /\/file\/[A-Za-z0-9_-]+$/.test(f.url||'') && f.name ? `${f.url}/${encodeURIComponent(f.name)}` : (f.url||'');
  const CLIP='<svg class="cx-clip" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.6-8.6a3.7 3.7 0 0 1 5.2 5.2l-8.6 8.6a1.8 1.8 0 0 1-2.6-2.6l7.9-7.9"/></svg>';   // 파일 이름 앞 클립 = 선 그림 (이모지 📎 대신 · 헌법 열 · 2026-12-26)
  const fileLinks = (files, rmAttr) => (files||[]).map((f,i)=>`<span class="cx-file"><a href="${esc(fileHref(f))}" target="_blank" rel="noopener" title="${esc(f.name||"증빙 서류")} — 새 창에서 보기">${CLIP}${esc(f.name||'증빙 서류')}</a>${rmAttr?`<button type="button" ${rmAttr}="${i}" title="이 파일 빼기">×</button>`:''}</span>`).join('');

  // ---------- 탭 없음 (2026-11-23): 1열 취소 요청하기 · 2열 요청 목록이 늘 함께 보임 ----------
  const toForm = () => { const s=$('#pReq .cx-scroll'); if(s) s.scrollTop=0;   // 방문일부터의 스크롤 상자를 맨 위로 (2026-12-05)
    const y=$('#pReq').getBoundingClientRect().top; if(y<0 || y>innerHeight*0.5) $('#pReq').scrollIntoView({behavior:'smooth', block:'start'}); };

  // ---------- 요청서 접기 (2026-12-26 운영팀 · PC 에서 표가 옆으로 넘쳐서): 「접기」 → 요청 목록이 화면을 다 씀 · 「요청서 펴기」 · 접어 둔 것은 이 브라우저가 기억 · 접은 채 줄을 누르면 잠깐 펴졌다가 끝나면 다시 접힘 · 폭 1000 아래(위아래 한 열)에서는 접지 않음 ----------
  const FOLD_KEY=(location.pathname.indexOf('/sayuwon-sales/test/')===0?'test:':'')+'sy_cx_fold';
  let autoOpen=false;
  const folded = () => $('.cx-cols').classList.contains('fold');
  function setFold(on){ $('.cx-cols').classList.toggle('fold', !!on); $('#unfoldBtn').hidden=!on; if(SY.fit) SY.fit(); }
  $('#foldBtn').onclick=()=>{ autoOpen=false; setFold(true); SY.writeJSON(FOLD_KEY, 1); };
  $('#unfoldBtn').onclick=()=>{ autoOpen=false; setFold(false); SY.writeJSON(FOLD_KEY, 0); };
  setFold(!!SY.readJSON(FOLD_KEY, 0));

  // ---------- ① 요청하기 ----------
  let editId=null, formFiles=[], origUrls=new Set(), formErp='', upBusy=false, editOwner0='', editPay0=null;
  const segVal = id => ($(`#${id} button.on`)||{}).dataset?.v || '';
  // 저장하지 않은 수정 = 「보내기 · 저장」 단추에 노란 점 (2026-11-30 · CLAUDE.md 0절 헌법 여섯 · css/menu.css .btn.dirty)
  const snapForm = () => JSON.stringify([...['fDate','fName','fPhone','fNo','fWhy','fWhyTxt','fBank','fAccNo','fAccName','fCnt','fPpl','fOwner'].map(id=>($('#'+id)||{}).value||''), ...['fSite','fKind','fDoc','fAccOwn','fPay'].map(id=>segVal(id)), formFiles.map(x=>x.url).join('|')]);
  let snap0='';
  function dirty(){ const b=$('#fSend'); if(b) b.classList.toggle('dirty', !!snap0 && snapForm()!==snap0); }
  $('#pReq').addEventListener('input', ()=>dirty()); $('#pReq').addEventListener('change', ()=>dirty());
  const setSeg = (id, v) => document.querySelectorAll(`#${id} button`).forEach(b=>b.classList.toggle('on', b.dataset.v===v));
  document.addEventListener('click', e=>{ const b=e.target.closest && e.target.closest('.seg button'); if(!b) return;
    const box=b.parentElement; box.querySelectorAll('button').forEach(x=>x.classList.toggle('on', x===b)); if(box.id==='flt'){ flt=b.dataset.v; render(); }
    if(box.id==='fKind'){ syncKind(); if(segVal('fKind')==='부분 취소') setTimeout(()=>$('#fCnt').focus(),0); }
    if(box.id==='fAccOwn'){ const other=segVal('fAccOwn')==='타인';   // 본인 → 예약자 이름을 넣음 · 타인 → (넣어 준 이름이면) 비우고 적게 함
      if(other){ if(accAuto) $('#fAccName').value=''; accAuto=false; setTimeout(()=>$('#fAccName').focus(),0); } else { accAuto=true; ownName(); } }
    if(box.id==='fDoc') syncDoc();
    if(box.id==='fPay'){ formPayTxt=''; syncPay(); }
    if(box.closest('#pReq')) dirty(); });
  // 취소 사유 및 내용 (2026-12-05 운영팀 · 예전 단추 줄 + 「사유 자세히」 + 「메모」): 사유 = 고르기 칸(why) · 내용 = 직접 입력(whyTxt · 어느 사유든 · 「기타」면 꼭)
  //  사유에 따라 증빙 서류 (2026-11-30 운영팀): 고객 직접 취소 불가 · 날씨 → 필요 없음 / 질병 · 사고 · 기타 → 받을 예정 · 이미 「받음」이면 그대로 · 올린 파일이 있으면 「필요 없음」으로 바꾸지 않음
  $('#fWhy').addEventListener('change', ()=>{ const w=$('#fWhy').value, need=['질병 · 사고','기타'].includes(w), doc=segVal('fDoc');
    if(need && doc!=='받음') setSeg('fDoc','받을 예정'); else if(!need && !formFiles.length) setSeg('fDoc','');
    syncDoc(); if(w==='기타') setTimeout(()=>$('#fWhyTxt').focus(),0); });
  // 환불 계좌: 은행 · 계좌번호 · 예금주(본인 / 타인) + 예금주 이름 → acc 글로도 저장 (목록 · 엑셀과 같은 모양)
  //  예금주 이름 칸은 늘 보임 (2026-11-23): 본인 계좌면 예약자 이름을 넣어 줌(고칠 수 있음 · 고치기 전까지는 예약자 이름을 따라감), 타인 계좌면 비우고 적게 함
  let accAuto=true;   // 예금주 이름이 예약자 이름을 따라가는 중인지
  const ownName = () => { if(segVal('fAccOwn')==='본인' && accAuto) $('#fAccName').value=$('#fName').value.trim(); };
  const syncAcc = () => { ownName(); };
  $('#fName').addEventListener('input', ownName);
  $('#fAccName').addEventListener('input', ()=>{ accAuto=false; });
  // 계좌번호 자리 나눔 (2026-12-29 운영팀 「계좌번호를 붙여넣으면 바로 계좌번호 포멧에 맞게」): 은행마다 숫자 개수 → 나눔 · 은행을 모르거나 개수가 다르면 억지로 나누지 않고 숫자 사이 빈칸 · 점 등만 「-」 하나로
  //  숫자 · 빈칸 · 점 · 하이픈 말고 다른 글자(예전 한 줄 계좌 글 등)가 있으면 손대지 않음 · 저장 값 = 맞춘 모양(새로 넣거나 고친 것만 · 예전 저장 값은 목록에 보일 때만 맞춤)
  const ACC_FMT = {'KB국민은행':{14:[6,2,6], 12:[3,2,4,3]}, '신한은행':{12:[3,3,6], 11:[3,2,6]}, '우리은행':{13:[4,3,6]}, '하나은행':{14:[3,6,5]}, 'NH농협은행':{13:[3,4,4,2], 14:[6,2,6]}, '지역농협 · 축협':{13:[3,4,4,2], 14:[6,2,6]},
    'IBK기업은행':{14:[3,6,2,3]}, 'SC제일은행':{11:[3,2,6]}, '우체국':{14:[6,2,6]}, '새마을금고':{13:[4,4,4,1]}, '카카오뱅크':{13:[4,2,7]}, '케이뱅크':{12:[3,3,6]}, '토스뱅크':{12:[4,4,4]}};
  const fmtAcc = (bank, v) => { const t=String(v||'').trim(); if(!t || !/^[\d\s.\-·_/]+$/.test(t)) return String(v||'');
    const d=t.replace(/\D/g,''), P=(ACC_FMT[bank]||{})[d.length]; if(!P) return t.split(/[^\d]+/).filter(Boolean).join('-');
    let i=0; return P.map(n=>d.slice(i, i+=n)).join('-'); };
  const accFix = () => { const el=$('#fAccNo'), v=fmtAcc($('#fBank').value, el.value); if(v!==el.value){ el.value=v; } };
  $('#fAccNo').addEventListener('input', e=>{ if(/^insertFrom(Paste|Drop)/.test(e.inputType||'')) accFix(); });   // 붙여 넣으면 바로
  $('#fAccNo').addEventListener('change', accFix); $('#fBank').addEventListener('change', accFix);   // 다 치고 나가거나 은행을 바꾸면
  function accOf(name){ const bank=$('#fBank').value, no=fmtAcc(bank, $('#fAccNo').value.trim()), own=segVal('fAccOwn')||'본인', nm=$('#fAccName').value.trim();
    if(!bank && !no) return {accBank:'', accNo:'', accOwn:'', accName:'', acc:''};
    return {accBank:bank, accNo:no, accOwn:own, accName:nm, acc:[bank, no].filter(Boolean).join(' ') + ` · 예금주 ${own==='타인' ? `타인 계좌 (${nm||'이름 없음'})` : `본인${nm?` (${nm})`:''}`}`}; }
  // 연락처 칸 = data-tel (js/common.js 공통 처리 · 2026-11-30 · 예전 이 화면만의 처리는 없앰)
  // 결제수단 (2026-11-30): 신용카드면 환불 계좌 칸을 숨김(받지 않음) · 가상계좌 · 기타면 보이고 꼭 넣음 · 안 골랐으면 보이되 꼭은 아님
  function syncPay(){ const p=segVal('fPay'); $('#fAccBox').hidden = p==='신용카드'; $('#fAccBox').querySelector('.cx-req').hidden = !p; }

  // 날짜 칸: 단체 방문일과 같은 방식 (칸 안에 「날짜 (요일)」 · 누르면 달력 · 한 번 더 누르거나 숫자를 치면 직접 입력)
  const makeDateBox = pick => SY.dateBox(pick, {bad:toast});   // 공통 (js/common.js SY.dateBox)
  makeDateBox($('#fDate'));
  const setDate = v => { $('#fDate').value=v||''; $('#fDate').dispatchEvent(new Event('input')); };

  // 부분 취소: 취소할 인원 · 예약 인원(전산 예약에서) — 예약 인원보다 많으면 에러
  function cntCheck(){
    const part=segVal('fKind')==='부분 취소', cnt=+$('#fCnt').value||0, ppl=+$('#fPpl').value||0, msg=$('#fCntMsg');
    let err='', note='';
    if(part && $('#fCnt').value!==''){
      if(cnt<1 || cnt!==Math.floor(cnt)) err='취소할 인원은 1명 이상 정수로 적어 주세요.';
      else if(ppl && cnt>ppl) err=`예약 인원(${ppl}명)보다 많이 취소할 수 없습니다. 취소할 인원을 확인해 주세요.`;
      else if(ppl && cnt===ppl) note='예약 인원 모두 취소입니다 — 전체 환불이 맞는지 확인해 주세요.';
      else if(ppl) note=`${ppl}명 → ${ppl-cnt}명`;
    }
    msg.textContent = err ? '⚠ '+err : note; msg.className='cx-cnt-msg'+(err?' bad':''); msg.hidden=!part || (!err && !note);
    $('#fCnt').classList.toggle('bad', !!err);
    return err;
  }
  function syncKind(){ const k=segVal('fKind'), part=k==='부분 취소'; $('#fCntBox').hidden=!part; $('#fPplBox').hidden=!(part || k==='전체 환불'); cntCheck(); }   // 예약 인원 칸은 전체 환불에도 (목록 「전체 환불(2명)」 · 2026-12-28)
  ['fCnt','fPpl'].forEach(id=>$('#'+id).addEventListener('input', cntCheck));
  function syncDoc(){ $('#fFilesRow').hidden = !segVal('fDoc') && !formFiles.length; $('#fFiles').innerHTML=fileLinks(formFiles, 'data-frm');
    if(upBusy) $('#fFiles').insertAdjacentHTML('beforeend', '<span class="cx-busy">올리는 중…</span>');
    $('#fPick').classList.toggle('busy', upBusy); $('#fUp').disabled=upBusy; }
  // 증빙 서류 칸 바탕을 누르면 파일 고르기 (2026-12-18 운영팀 「버튼을 없애고 배경을 누르면」) — 파일 링크 · 빼기 × 는 그대로 · 키보드는 Enter · 빈칸
  $('#fPick').addEventListener('click', e=>{ if(upBusy || e.target.closest('a,button,input')) return; $('#fUp').click(); });
  $('#fPick').addEventListener('keydown', e=>{ if((e.key==='Enter' || e.key===' ') && e.target===e.currentTarget){ e.preventDefault(); if(!upBusy) $('#fUp').click(); } });
  $('#fUp').addEventListener('change', e=>{ const fl=[...e.target.files]; e.target.value=''; formUp(fl); });
  async function formUp(fl){ if(!fl.length || upBusy) return;
    upBusy=true; syncDoc(); const got=await upFiles(fl, {name:$('#fName').value.trim(), date:$('#fDate').value}); upBusy=false;
    if(got.length){ formFiles.push(...got); if(!segVal('fDoc') || segVal('fDoc')==='받을 예정') setSeg('fDoc','받음'); toast(`${got.length}개 올렸습니다. ${editId?'「고친 내용 저장」':'「취소 요청 보내기」'}를 누르면 요청에 함께 저장됩니다.`, 3400); }
    syncDoc(); }
  // 끌어다 놓기 (2026-12-18 운영팀): 「증빙 서류 파일」 줄 · 요청 목록의 「증빙 올리기」 칸에 파일을 놓으면 단추로 고른 것과 같이 올림 (파일만 · 글자는 무시)
  //  놓을 곳은 .cx-dz.over 로 강조 · 그 밖의 곳에 파일을 놓아도 브라우저가 파일을 열지 않게 막음
  const hasFiles = e => [...(e.dataTransfer?.types||[])].includes('Files');
  const dzOf = e => { const t=e.target.closest ? e.target : e.target.parentElement; if(!t) return null;
    const td=t.closest('#list td.c-doc'); return t.closest('#fFilesRow:not([hidden])') || (td && td.querySelector('[data-cxup]') ? td : null); };
  let dzOn=null; const dzSet = el => { if(dzOn===el) return; dzOn?.classList.remove('over'); dzOn=el; el?.classList.add('over'); };
  document.addEventListener('dragover', e=>{ if(!hasFiles(e)) return; e.preventDefault(); const dz=dzOf(e); e.dataTransfer.dropEffect = dz && !(dz.id==='fFilesRow' ? upBusy : cardUp) ? 'copy' : 'none'; dzSet(dz||null); });
  document.addEventListener('dragleave', e=>{ if(!e.relatedTarget || !document.documentElement.contains(e.relatedTarget)) dzSet(null); });
  document.addEventListener('drop', e=>{ if(!hasFiles(e)) return; e.preventDefault(); const dz=dzOf(e); dzSet(null); const fl=[...e.dataTransfer.files]; if(!dz || !fl.length) return;
    if(dz.id==='fFilesRow') formUp(fl); else if(!cardUp) listUp(dz.querySelector('[data-cxup]').dataset.cxup, fl); });
  $('#fFiles').addEventListener('click', e=>{ const b=e.target.closest('[data-frm]'); if(!b) return; formFiles.splice(+b.dataset.frm, 1); syncDoc(); });

  // ---------- 전산 예약 붙여넣기 (2026-11-21): 방문일 · 예약자 이름 · 연락처 · 예약 사이트(홈페이지) · 예약 인원 · 상품 · 금액 저절로 ----------
  //  전산 예약 내역: 「방문일자(순번) 2026.11.21 (1)」 「상품정보 …」 「방문자정보 이름(010-…)」 「예약인원 5명(어른 : 5명)」 「금액 327,750」 — 상품이 여러 개면 블록이 여러 개
  //  2026-11-30: 전산 예약 화면을 통째로 붙여 넣어도 읽음 — 맨 위 「예약 정보」의 예약번호(괄호 숫자까지) · 「결제 / 취소 이력」의 결제수단도.
  //   탭 대신 띄어쓰기 · 값이 다음 줄에 있는 항목(「결제금액」 ⏎ 「214,500」) · 할인 줄이 없거나 여럿 · 결제가 여러 번 · 결제 정보가 없는 예약도 견딤
  //   카드번호(「신용카드 : …」 줄) · 주문 / 결제번호 · 등록 / 수정 줄은 읽지 않음 (저장하지 않는 결제 내부 정보)
  const ERP_KEYS = [['예약번호','no'],['방문일자(순번)','visit'],['방문일자','visit'],['상품정보','product'],['방문자정보','visitor'],['예약인원','people'],['결제금액','paid'],['금액','amount'],['총액','total'],['결제수단','pay'],['결제상태','payst']];
  const ERP_SKIP = /^(주문\/?결제번호|신용카드|등록|수정|과세|면세|합계|상품금액|할인금액|테이블정보|예약자|예약상태|결제\(요청\)일|결제\/취소이력|결제정보|상품정보$|예약정보|예약완료)/;
  function parseErpCx(text){
    const blocks=[], head={}, pays=[]; let cur=null, wait='';
    const put = (k, v) => {
      if(k==='visit'){ cur={}; blocks.push(cur); const d=v.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/); if(d) cur.date=`${d[1]}-${d[2].padStart(2,'0')}-${d[3].padStart(2,'0')}`; return; }
      if(k==='no'){ if(!head.no) head.no=v.replace(/\s+/g,''); return; }
      if(k==='pay'){ pays.push({pay:v}); return; }
      if(k==='payst'){ if(pays.length && !pays[pays.length-1].st) pays[pays.length-1].st=v; return; }
      if(k==='total' || k==='paid'){ if(!head[k]) head[k]=+v.replace(/\D/g,'')||0; return; }
      if(!cur){ if(k==='product' && !head.product) head.product=v; if(k==='people' && !head.people) head.people=v; return; }   // 맨 위 「예약 정보」의 상품 · 인원 (방문일자 블록이 없을 때 씀)
      if(k==='product') cur.product=v;
      else if(k==='visitor'){ const p=v.match(/0\d{1,2}[-\s.]?\d{3,4}[-\s.]?\d{4}/); cur.phone=p ? p[0].replace(/[\s.]/g,'-') : ''; cur.name=(p ? v.replace(p[0],'') : v).replace(/[()（）]/g,' ').replace(/\s+/g,' ').trim(); }
      else if(k==='people'){ cur.people=+((v.match(/(\d+)\s*명/)||[])[1]||0); cur.peopleTxt=v; }
      else if(k==='amount') cur.amount=+v.replace(/\D/g,'')||0;
    };
    String(text||'').split(/\r?\n/).forEach(line=>{ const t=line.replace(/[\t ]+/g,' ').trim(); if(!t) return;
      const flat=t.replace(/\s/g,'');
      const hit=ERP_KEYS.find(([n])=>flat.startsWith(n));
      if(hit && !(hit[0]==='금액' && /^금액[^\d\s,]/.test(flat))){   // 「금액」이 「금액표시」 같은 다른 말의 앞이 아닐 때
        let rest=t, n=hit[0].length; for(let i=0;i<rest.length && n>0;i++){ if(!/\s/.test(rest[i])) n--; if(n===0){ rest=rest.slice(i+1); break; } }   // 항목 이름(띄어쓰기 섞여도)을 떼고 남은 값
        const v=rest.replace(/^\s*[:：]?\s*/,'').trim();
        if(v) { put(hit[1], v); wait=''; } else wait=hit[1];
        return; }
      if(/^[*＊※]/.test(t) || ERP_SKIP.test(flat)){ wait=''; return; }
      if(wait){ put(wait, t); wait=''; }
    });
    const bl=blocks.filter(b=>b.date || b.product || b.name);
    return (bl.length || head.no || pays.length) ? {blocks:bl, no:head.no||'', pays, total:head.total||head.paid||0, product:head.product||'', people:head.people||''} : null;
  }
  // 결제수단 가르기 (2026-11-30 운영팀): 「PG-웹사이트 - 신용카드」 · 「PG-결제링크 - 신용카드」(고객이 결제링크로 직접 카드 결제 · 2026-12-14 더함)만 신용카드 · 「가상계좌」면 가상계좌 · 그 밖(PG-수기결제 - 신용카드 · 무통장 · 계좌이체 · 현장 결제 · 포인트 … · 결제수단 줄이 없음)은 모두 기타.
  //  결제가 여러 번이면 「완료」인 결제(없으면 첫 결제)로 · 그중 하나라도 신용카드가 아니면 그것으로 (환불 계좌가 필요한 쪽)
  const payKind = s => { const t=String(s||'').replace(/\s/g,''); return /웹사이트|결제링크/.test(t) && /신용카드/.test(t) ? '신용카드' : /가상계좌/.test(t) ? '가상계좌' : '기타'; };
  function payOf(pays){ const L=pays.filter(p=>!/취소/.test(p.st||'')); const use=(L.length ? L : pays).filter(p=>p.pay);
    if(!use.length) return {pay:'기타', payTxt:''};
    const pick=use.find(p=>payKind(p.pay)!=='신용카드') || use[0];
    return {pay:payKind(pick.pay), payTxt:[...new Set(use.map(p=>p.pay))].join(' · ')}; }
  let formPayTxt='';
  function fillFromErp(){
    const raw=$('#fErp').value, R=parseErpCx(raw), er=$('#fErpErr');
    er.hidden=true;
    if(!R){ if(raw.trim()){ er.textContent='예약 정보를 찾지 못했습니다. 전산의 예약 화면을 복사해 붙여 넣어 주세요.'; er.hidden=false; } return; }
    const bl=R.blocks, first=bl.find(b=>b.name)||bl[0]||{}, got=[], kept=[];
    // 이미 다른 값이 적혀 있는 칸은 덮지 않음 (개인고객 응대 붙여넣기와 같은 방식) — 다른 예약을 붙이려면 「비우기」 뒤에
    const fill = (id, v, label, cur=$('#'+id).value.trim()) => { if(!v) return; if(!cur || cur===v){ if(id==='fDate') setDate(v); else $('#'+id).value=v; got.push(label); } else kept.push(label); };
    fill('fNo', R.no, '예약 번호');
    fill('fDate', first.date, '방문일');
    fill('fName', first.name, '예약자 이름');
    fill('fPhone', first.phone ? SY.fmtPhone(first.phone.replace(/\D/g,'')) || first.phone : '', '연락처', SY.telBlank($('#fPhone').value) ? '' : $('#fPhone').value.trim());
    setSeg('fSite','홈페이지');   // 전산 예약 = 홈페이지
    const won=n=>Number(n||0).toLocaleString('ko-KR'), tot=bl.reduce((s,b)=>s+(b.amount||0),0);
    // 예약 인원: 상품이 여러 개면 가장 많은 인원 (같은 사람이 상품 여러 개를 산 경우가 많음)
    const ppl=Math.max(0, ...bl.map(b=>b.people||0), +((String(R.people).match(/(\d+)\s*명/)||[])[1]||0)); fill('fPpl', ppl ? String(ppl) : '', '예약 인원');
    const items=bl.map(b=>`${b.product||''}${b.people?` ${b.people}명`:''}${b.amount?` ${won(b.amount)}원`:''}`.trim()).filter(Boolean);
    if(!items.length && R.product) items.push(`${R.product}${ppl?` ${ppl}명`:''}${R.total?` ${won(R.total)}원`:''}`);
    formErp = items.length ? items.join(' + ') + (bl.length>1 && tot ? ` · 합계 ${won(tot)}원` : '') : formErp;
    const P=payOf(R.pays); if(P.pay){ if(!segVal('fPay') || segVal('fPay')===P.pay){ setSeg('fPay', P.pay); formPayTxt=P.payTxt; got.push(`결제수단(${P.pay})`); } else kept.push('결제수단'); syncPay(); }
    if(!got.length && !kept.length){ er.textContent='예약 정보를 찾지 못했습니다. 전산의 예약 화면을 복사해 붙여 넣어 주세요.'; er.hidden=false; return; }
    cntCheck(); ownName(); dirty();
  }
  $('#fErp').addEventListener('input', fillFromErp);

  function resetForm(){ ['fErp','fName','fPhone','fNo','fWhyTxt','fBank','fAccNo','fAccName','fCnt','fPpl'].forEach(id=>$('#'+id).value=''); setDate(''); $('#fErpErr').hidden=true; $('#fWhy').value='고객 직접 취소 불가';
    [['fSite','홈페이지'],['fKind','전체 환불'],['fDoc',''],['fAccOwn','본인'],['fPay',null]].forEach(([id,v])=>setSeg(id,v));
    editId=null; formFiles=[]; origUrls=new Set(); formErp=''; formPayTxt=''; accAuto=true; editOwner0=''; editPay0=null; paintFormOwner(topOwner());
    $('#fEditBar').hidden=true; $('#fEditCancel').hidden=true; $('#fDel').hidden=true; $('#fReset').hidden=false;
    $('#fSend').textContent='취소 요청 보내기';
    if(autoOpen){ autoOpen=false; setFold(true); }   // 접어 둔 채 줄을 눌러 잠깐 펴진 요청서는 끝나면 다시 접음
    if(hitId){ hitId=''; render(); }
    const sc=$('#pReq .cx-scroll'); if(sc) sc.scrollTop=0;   // 보낸 뒤 · 비운 뒤 요청서는 방문일부터 다시 (2026-12-26)
    syncKind(); syncDoc(); syncAcc(); syncPay(); snap0=snapForm(); dirty(); }
  $('#fReset').onclick=resetForm;
  $('#fEditCancel').onclick=()=>{ resetForm(); };

  // 요청 목록의 줄을 누르면(2026-11-30 · 예전 「정보 채우기 / 고치기」 단추): 그 요청을 요청서에 불러와 고침
  function openEdit(r){
    resetForm(); editId=r.id; if(folded()){ setFold(false); autoOpen=true; }
    setDate(r.date); setSeg('fSite', r.site||'홈페이지'); $('#fName').value=r.name||''; $('#fPhone').value=r.phone||''; $('#fNo').value=r.no||'';
    setSeg('fKind', ['부분 취소','기타 취소'].includes(r.kind) ? r.kind : '전체 환불');   // 「기타 취소」(2026-12-05) = 따로 걸린 규칙 없음(인원 칸 없음 · 꼭 넣는 칸 없음)
    $('#fCnt').value=r.cnt||''; $('#fPpl').value=r.ppl||'';   // 2026-12-26 QA: 이 줄이 위 설명 글 안에 들어가 있어 고칠 때 인원 두 칸이 비고, 저장하면 지워지던 것
    // 취소 사유: 하나만. 예전 요청(여러 개 · 지금 없는 사유 · 엑셀 글)은 고를 수 있는 것 하나만 고르고, 나머지는 「기타 + 내용」으로 · 내용(whyTxt)은 어느 사유든 그대로 (2026-12-05)
    const whys=String(r.why||'').split(/,\s*/).filter(Boolean), opts=[...$('#fWhy').options].map(o=>o.value).filter(Boolean);
    const pick=whys.length===1 && opts.includes(whys[0]) ? whys[0] : (whys.length || r.whyTxt) ? '기타' : '';
    $('#fWhy').value=pick; $('#fWhyTxt').value = pick && pick===whys[0] && whys.length===1 ? (r.whyTxt||'') : [...whys.filter(w=>w!=='기타'), r.whyTxt].filter(Boolean).join(' · ');
    setSeg('fDoc', r.doc||''); formFiles=[...(r.files||[])]; origUrls=new Set(formFiles.map(f=>f.url)); formErp=r.erp||'';
    if(r.accBank!=null || r.accNo!=null){ $('#fBank').value=r.accBank||''; $('#fAccNo').value=r.accNo||''; setSeg('fAccOwn', r.accOwn||'본인'); $('#fAccName').value=r.accName||''; accAuto = (r.accOwn||'본인')==='본인' && (!r.accName || r.accName===r.name); }
    else if(r.acc) $('#fAccNo').value=r.acc;   // 예전 요청: 한 줄로 적힌 계좌는 계좌번호 칸에 (은행 · 예금주는 다시 골라 주세요)
    setSeg('fPay', r.pay||null); formPayTxt=r.payTxt||''; editPay0=r.pay==null ? null : r.pay; editOwner0=ownerOf(r); paintFormOwner(editOwner0);
    // 2026-11-30 운영팀: 위의 「✎ … 고치는 중 · 전산 예약 …」 안내 줄은 띄우지 않음 — 고치는 줄은 목록에서 색으로 (hitId)
    hitId=r.id; render();
    $('#fEditCancel').hidden=false; $('#fDel').hidden=false; $('#fReset').hidden=true; $('#fSend').textContent='고친 내용 저장';
    syncKind(); syncDoc(); syncAcc(); syncPay(); snap0=snapForm(); dirty(); toForm(); $('#fName').focus({preventScroll:true});
  }

  $('#fSend').onclick=async()=>{
    if(busy || upBusy){ if(upBusy) toast('파일을 올리는 중입니다. 잠시 뒤 다시 눌러 주세요.'); return; }
    const kind=segVal('fKind'), part=kind==='부분 취소', cnt=part ? (+$('#fCnt').value||0) : 0, ppl=+$('#fPpl').value||0;
    const err=cntCheck(); if(err){ toast(err, 3600); $('#fCnt').focus(); return; }
    const f={ date:$('#fDate').value, site:segVal('fSite'), name:$('#fName').value.trim(), phone:$('#fPhone').value.trim(), no:$('#fNo').value.trim(),
      kind, cnt: cnt||'', ppl: ppl||'', erp:formErp, why:$('#fWhy').value, doc:segVal('fDoc'), whyTxt:$('#fWhyTxt').value.trim() };
    Object.assign(f, accOf(f.name));
    // 결제수단 (2026-11-30): 신용카드면 환불 계좌를 저장하지 않음 · 예전 요청(결제수단 칸이 없던 것)을 고치며 안 골랐으면 칸을 만들지 않음
    const pay=segVal('fPay'); f.pay = pay || (editId && editPay0===null ? undefined : ''); f.payTxt = pay ? (formPayTxt||'') : undefined;
    if(pay==='신용카드') Object.assign(f, {accBank:'', accNo:'', accOwn:'', accName:'', acc:''});
    const owner=SY.names($('#fOwner').value).join(', '), want=wantOf(owner).join(', '), owner0=editOwner0; f.owner=owner;   // 담당 = 요청 목록의 담당자 설정 (고칠 때는 그 요청의 담당 그대로)
    if(!f.name && !f.phone && !f.no){ toast('예약자 이름 · 연락처 · 예약 번호 중 하나는 적어 주세요.', 3200); $('#fName').focus(); return; }
    const id=editId, files=[...formFiles], orig=origUrls;
    const build = old => { const amt = part && cnt ? partTxt(cnt, ppl) : part ? (old?.amt||'') : (old && old.erp==null ? (old.amt||'') : '');   // 예전 줄(전산 예약 칸이 없던 때)의 「자세히」는 남김
      return {...f, amt}; };
    const toWho = () => want ? `→ ${want} 님의 나의 할일` : '→ 첫 화면 공통 업무';
    const afterSave = async rid => { const row=reqs.find(x=>x.id===rid); if(!row) return;
      try{ if(!id || owner!==owner0) await syncTask(row, want); else if(want && cxTasks(rid).some(t=>t.it.id==='cxt'+rid)) await syncTask(row, want); }
      catch(e){ toast('요청은 저장했지만 담당자에게 보내지 못했습니다: '+(e.code||e.message), 4200); }
      render(); };
    const go = async () => {
      if(id){
        const ok=await change(list=>list.map(x=>{ if(x.id!==id) return x;
          const added=(x.files||[]).filter(g=>!orig.has(g.url) && !files.some(h=>h.url===g.url));   // 고치는 동안 목록에서 다른 사람이 올린 파일은 지키기
          return {...x, ...build(x), files:[...files, ...added], edited:{at:new Date().toISOString(), by:user.name||''}}; }), `「${f.name||f.no||f.phone}」 요청을 고쳤습니다.`);
        if(ok){ await afterSave(id); resetForm(); }
      } else {
        const r={ id:newId(), at:new Date().toISOString(), by:user.name||'', ...build(null), files, done:null };
        if(await change(list=>[r, ...list], `「${r.name||r.no||r.phone}」 취소 요청을 보냈습니다 ${toWho()}`)){ await afterSave(r.id); resetForm(); }
      }
    };
    const miss=missOf({...f, amt:build(null).amt, files});
    if(!miss.length){ go(); return; }
    ask(`<p>아직 <b>빠진 정보</b>가 있습니다: <b class="bad">${esc(miss.join(' · '))}</b></p><p>이대로 ${id?'저장할까요':'보낼까요'}?</p>`, id ? '이대로 저장' : '이대로 보내기', go);
  };

  // ---------- ② 목록 · 처리 ----------
  let loadFailed=false;
  function render(){
    const nDel=reqs.filter(r=>r.del).length; $('#delN').textContent = nDel ? nDel : '';
    const nOpen=reqs.filter(r=>!r.done).length, nMiss=reqs.filter(r=>!r.done && missOf(r).length).length;
    $('#openN').textContent = nOpen ? nOpen : ''; $('#missN').textContent = nMiss ? nMiss : '';
    // 받는 동안은 스켈레톤 (2026-11-27 · 예전에는 로그인했는데도 「로그인하면 …」이 잠깐 보였음) · 로그인 안 함 · 못 받음 = 예전 글 그대로
    if(!loaded){ $('#list').innerHTML = SY.getKey() && !loadFailed ? SY.skel('list', 5, {label:'요청 목록을 불러오는 중'}) : '<p class="hint">로그인하면 요청 목록이 보입니다.</p>'; return; }
    const onlyMiss=$('#fltMiss').checked;
    const q=$('#q').value.trim().replace(/\s/g,'').toLowerCase(), qd=digits(q);
    const list=reqs.filter(r=>(flt==='del' ? !!r.del : live(r) && (flt==='all' || (flt==='open' ? !r.done : !!r.done)) && (!onlyMiss || (!r.done && missOf(r).length)))
        && (!q || [r.name,r.no,r.by,r.why,r.whyTxt,r.amt,r.erp,...memosOf(r).map(m=>m.text)].join('').replace(/\s/g,'').toLowerCase().includes(q) || (qd.length>=3 && digits(r.phone+r.no).includes(qd))))
      .sort((a,b)=> flt==='del' ? String(b.del.at||'').localeCompare(String(a.del.at||'')) : flt==='open' ? String(a.at||'').localeCompare(String(b.at||'')) : String(b.done?.at||b.at||'').localeCompare(String(a.done?.at||a.at||'')));   // 처리 전 = 오래된 요청부터
    $('#list').innerHTML = list.length ? table(list.map(card).join('')) : `<p class="hint">${flt==='del'?'삭제된 요청이 없습니다.':onlyMiss?'정보가 덜 된 요청이 없습니다.':flt==='open'?'처리할 취소 요청이 없습니다.':'요청이 없습니다.'}</p>`;
  }
  let cardUp=null;   // 증빙을 올리는 중인 요청 id
  // 요청 목록 = 표 하나 (2026-11-23): 요청 한 건 = 한 줄 (계속 쌓이므로 아래로 늘어남). 빠진 칸은 빨간 「빠짐」
  const MISS_ROW={'결제수단':'acc','방문일':'date','예약자 이름':'name','연락처':'phone','예약 번호':'no','취소 사유':'why','사유 내용':'why','취소할 인원':'kind','증빙 서류 파일':'doc','환불 계좌 은행':'acc','환불 계좌번호':'acc','예금주 이름':'acc'};
  // 2026-11-23: 「전산 예약」 열은 뺌 (내용은 「정보 채우기」로 열면 위 안내 줄에 보이고, 찾기에도 걸림)
  // 결제수단 칸 2행: 「은행 계좌번호 예금주 이름」 한 줄(은행 이름 끝 「은행」 · 괄호는 줄여 보임 · 길면 말줄임 · 전체는 마우스를 올리면) · 타인 계좌면 이름 옆 「타인」 이름표 · 예전 한 줄 계좌 글(acc 만)은 그대로
  const accLine = r => { const has=r.accBank || r.accNo, txt = has ? [String(r.accBank||'').replace(/\s*\(.*\)$/,'').replace(/은행$/,''), fmtAcc(r.accBank, r.accNo)].filter(Boolean).join(' ') : String(r.acc||''), nm = has ? (r.accName||'') : '', other = has && r.accOwn==='타인';
    return `<span class="cx-accl" title="${esc(r.acc||txt)}">${esc(txt)}${nm ? ` ${esc(nm)}` : ''}${other ? '<span class="tag">타인</span>' : ''}</span>`; };
  const COLS=['상태','예약자 · 연락처','방문일','예약 번호','취소 내용','취소 사유 및 내용','증빙 서류','결제수단','요청','담당'];   // 2026-11-30: 「처리」 열 없앰 (상태 칸에서 처리) · 「환불 계좌」 → 「결제수단」
  // 열 너비 고정 (2026-12-30 운영팀 「열 너비가 변경되지 않도록 고정 · 넘어가면 안에서 줄 바꿈」): 열마다 정한 너비(css/cancel.css .cx-tb col.k-…) · 「취소 사유 및 내용」만 남은 폭
  const COLK=['st','nm','date','no','kind','why','doc','acc','req','own'];
  const table = rows => `<div class="cx-tbw"><table class="cx-tb"><colgroup>${COLK.map(k=>`<col class="k-${k}">`).join('')}</colgroup><thead><tr>${COLS.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
  // 「담당」 열 (2026-11-30 운영팀 「담당자를 열별로」): 줄마다 담당자 고르기 — 고르면 바로 저장 · 그 사람의 나의 할일로 (없음 · 멤버 아님 = 첫 화면 공통 업무)
  //  담당 = 이 화면에서 정한 사람 또는 첫 화면에서 배정한 사람 · 처리 완료면 이름만
  const ownCell = r => { const o=ownerOf(r);
    if(r.done) return `<td class="c-own">${o ? esc(o) : '<span class="cx-none">—</span>'}</td>`;
    return `<td class="c-own">${ownerBtn(o, `data-own="${esc(r.id)}"`, 'cx-ownsel')}</td>`; };
  // 상태 칸 (2026-11-30 운영팀 「처리 열 삭제 · 상태에서 처리 전을 눌러 처리 완료로」): 「처리 전」 단추 → 처리 완료 창 · 「✓ 처리 완료」 단추 → 처리 전으로 되돌리기
  //  아래에 처리한 사람 · 시각 · (담당자 대신 처리면) 사유
  //  2026-11-30: 「처리 전」은 체크 칸 모양(빈 네모) — 마우스를 올리면 초록으로 채워지고 「처리 완료」(2026-12-30 「처리 완료로」 → 「처리 완료」 · 두 글자를 겹쳐 두어 단추 폭이 그대로) · 「처리 완료」는 초록 네모에 ✓
  // 메모 여러 개 (2026-11-30 · r.memos = [{at, by, text}]) — 예전 한 줄 메모(r.memo · done.memo)는 첫 메모로 보임
  const memosOf = r => Array.isArray(r.memos) ? r.memos : [r.memo, r.done && r.done.memo].filter(Boolean).slice(0,1).map(text=>({text, at:'', by:''}));
  const stCell = r => { const id=esc(r.id), P=r.done && r.done.proxy;
    if(r.del) return `<td class="c-st"><span class="cx-st">삭제됨</span><small class="cx-dn">${esc(r.del.by||'')}${r.del.at?` · ${esc(atLab(r.del.at))}`:''}</small>${r.del.why?`<small class="cx-dn">${esc(r.del.why)}</small>`:''}<button type="button" class="btn sm" data-restore="${id}">되살리기</button></td>`;
    return `<td class="c-st">` + (r.done
      ? `<button type="button" class="cx-st cx-tg ok" data-undo="${id}" title="누르면 처리 전으로 되돌리기"><span class="cx-box" aria-hidden="true">✓</span>처리 완료</button><small class="cx-dn">${esc(r.done.by||'')}${r.done.at?` · ${esc(atLab(r.done.at))}`:''}</small>${P?`<small class="cx-dn">${esc(P.for||'담당자')} 대신 · ${esc(P.why||'')}</small>`:''}`
      : `<button type="button" class="cx-st cx-tg" data-done="${id}" title="누르면 처리 완료"><span class="cx-box" aria-hidden="true"></span><span class="cx-tgt"><span class="t1">처리 전</span><span class="t2">처리 완료</span></span></button>`)
      + `</td>`; };
  function card(r){
    const miss=r.done ? [] : missOf(r), mk=new Set(miss.map(m=>MISS_ROW[m]).filter(k=>k!=='doc'));   // 증빙 서류는 「빠짐」으로 칠하지 않음 (받을 예정이면 올리기 단추만 · 2026-11-30)
    const cut = r.kind==='부분 취소' && r.cnt ? partTxt(r.cnt, r.ppl) : (r.amt||'');
    // 「취소 사유 및 내용」 칸 (2026-12-05 운영팀 「메모가 중요 · 표에 띄우기」): 사유(굵게) + 내용 + 메모들 — 메모는 내용만(쓴 사람 · 시각은 보이지 않음 · 자료 m.by · m.at 는 그대로 · 2026-12-05 운영팀 「그냥 메모 내용만」)
    const why=[r.why && `<b>${esc(r.why)}</b>`, r.whyTxt && `<span class="cx-wt">${esc(r.whyTxt)}</span>`, ...memosOf(r).filter(m=>m && m.text).map(m=>`<span class="cx-wm">${esc(m.text)}</span>`)].filter(Boolean).join('');
    const td=(k, html, cls='') => `<td class="${cls}${mk.has(k)?' m':''}">${html || (mk.has(k) ? '<span class="cx-gap">빠짐</span>' : '<span class="cx-none">—</span>')}</td>`;
    const up=`<label class="btn sm ${r.doc==='받을 예정' && !(r.files||[]).length ? 'primary' : 'line-g'} cx-upb${cardUp===r.id?' busy':''}">${cardUp===r.id?'올리는 중…':(r.files||[]).length?'더 올리기':'증빙 올리기'}<input type="file" data-cxup="${esc(r.id)}" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" multiple hidden${cardUp?' disabled':''}></label>`;
    return `<tr class="${r.done?'done':''}${miss.length?' miss':''}${r.id===hitId?' hit':''}" ${r.del?'data-del':'data-id'}="${esc(r.id)}">`
      + stCell(r)   // 2026-11-30: 「⚠ 빠진 n」 · 「정보 채우기 / 고치기」 단추 없앰 — 줄을 누르면 요청서에 불러와 고침 · 처리는 상태 단추로
      + `<td class="c-nm${mk.has('name')||mk.has('phone')?' m':''}"><b>${r.name?esc(r.name):'<span class="cx-gap">이름 빠짐</span>'}</b><br>${r.phone?esc(r.phone):'<span class="cx-gap">연락처 빠짐</span>'}</td>`
      + td('date', /^\d{4}-\d{2}-\d{2}$/.test(r.date||'') ? `${+r.date.slice(5,7)}/${+r.date.slice(8,10)} (${SY.DOW[new Date(r.date+'T00:00').getDay()]})${r.date.slice(0,4)!==String(new Date().getFullYear())?`<br><small>${r.date.slice(0,4)}년</small>`:''}` : esc(r.date||''), 'c-nw')
      // 예약 번호 칸 = 예약 사이트 이름표 + 번호 (2026-11-30 운영팀 · 예전에는 예약자 칸에 이름표)
      + td('no', (r.site ? `<span class="tag">${esc(r.site)}</span>` : '') + (r.no ? `<button type="button" class="cx-no" data-copy="${esc(r.no)}" title="예약 번호 복사">${esc(r.no)}</button>` : mk.has('no') ? '<span class="cx-gap">빠짐</span>' : ''), 'c-no')
      + td('kind', `<b>${esc(r.kind||'')}${r.kind==='전체 환불' && +r.ppl ? `(${+r.ppl}명)` : ''}</b>${cut?`<br><small>${esc(cut)}</small>`:''}`, 'c-nw')
      + td('why', why, 'c-why')
      // 증빙 서류 칸 (2026-11-30 운영팀): 파일이 있으면 파일만 · 받을 예정이면 이름표 + 「증빙 올리기」 · 필요 없음이면 글자만(다른 칸과 같은 글자 · 올리기 단추 없음)
      + td('doc', (r.files||[]).length ? `<div class="cx-files">${fileLinks(r.files)}</div>`
          : r.doc && r.doc!=='받음' ? `<div class="cx-files"><i class="doc">${esc(r.doc)}</i>${r.del?'':up}</div>`
          : r.doc==='받음' ? (r.del ? '받음' : `<div class="cx-files">${up}</div>`) : '필요 없음', 'c-doc')
      + td('acc', (r.pay || r.acc) ? `${r.pay?`<span class="cx-pay" title="${esc(r.payTxt||'')}">${esc(r.pay)}</span>`:''}${r.pay!=='신용카드' && r.acc ? accLine(r) : ''}` : '', 'c-acc')   // 결제수단 1행 · 환불 계좌 2행 (2026-12-29 운영팀 「은행 계좌번호 계좌명 이렇게 2행에 · 지금은 너무 길어서」 — 예전엔 괄호 안에 길게)
      // 「요청」 칸 (2026-12-05 운영팀 「고친 사람 이름이랑 MM/DD(요일) HH:MM 이렇게만」): 고쳤으면 고친 사람 · 고친 시각, 아니면 요청한 사람 · 요청 시각 — 이름 한 줄 + 시각 한 줄
      + td('req', (w=>`${esc(w.by||'')}${w.at?`<br><small>${esc(atLab(w.at))}</small>`:''}`)(r.edited && (r.edited.by || r.edited.at) ? {by:r.edited.by||r.by, at:r.edited.at||r.at} : r), 'c-req')
      + ownCell(r) + `</tr>`;
  }
  $('#q').addEventListener('input', render);
  $('#fltMiss').addEventListener('change', render);
  let askFn=null;
  const ask = (html, yes, fn) => { $('#askMsg').innerHTML=html; $('#askYes').textContent=yes; askFn=fn; $('#askModal').hidden=false; setTimeout(()=>$('#askNo').focus(),0); };
  $('#askNo').onclick=()=>{ $('#askModal').hidden=true; askFn=null; };
  $('#askYes').onclick=()=>{ $('#askModal').hidden=true; const f=askFn; askFn=null; if(f) f(); };
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#askModal').hidden){ $('#askModal').hidden=true; askFn=null; } });
  document.addEventListener('click', async e=>{
    const cp=e.target.closest && e.target.closest('[data-copy]'); if(cp){ try{ await navigator.clipboard.writeText(cp.dataset.copy); toast('예약 번호를 복사했습니다.'); }catch(_){} return; }
    const ed=e.target.closest && e.target.closest('[data-edit]'); if(ed){ const r=reqs.find(x=>x.id===ed.dataset.edit); if(r) openEdit(r); return; }
    // 줄을 누르면 고치기 (단추 · 고르기 · 입력 칸 · 파일 링크 · 올리기를 누른 것은 빼고)
    const tr=e.target.closest && e.target.closest('#list tr[data-id]');
    if(tr && !e.target.closest('button, a, input, select, label, textarea')){ const r=reqs.find(x=>x.id===tr.dataset.id); if(r){ openEdit(r); return; } }
    const rs=e.target.closest && e.target.closest('[data-restore]'); if(rs){ const r=reqs.find(x=>x.id===rs.dataset.restore); if(!r || !r.del) return;
      ask(`<p><b>${esc(r.name||r.no||r.phone||'')}</b> 취소 요청을 되살릴까요?</p>`, '되살리기', async()=>{
        const ok=await change(list=>list.map(x=>{ if(x.id!==r.id || !x.del) return x; const {del, ...rest}=x; return {...rest, done:del.done0||null}; }), '요청을 되살렸습니다.');
        const row=reqs.find(x=>x.id===r.id); if(ok && row && !row.done){ try{ await syncTask(row, wantOf(row.owner)); }catch(er){ toast('되살렸지만 담당자에게 보내지 못했습니다: '+(er.code||er.message), 4200); } render(); } }); return; }
    const d=e.target.closest && e.target.closest('[data-done]'); if(d){ const r=reqs.find(x=>x.id===d.dataset.done); if(r) openDone(r); return; }
    const u=e.target.closest && e.target.closest('[data-undo]'); if(u){ const r=reqs.find(x=>x.id===u.dataset.undo); if(!r) return;
      ask(`<p><b>${esc(r.name||r.no||r.phone||'')}</b> 취소 요청을 다시 <b>처리 전</b>으로 돌릴까요?</p>`, '되돌리기', ()=>change(list=>list.map(x=>x.id===r.id ? {...x, done:null} : x), '처리 전으로 돌렸습니다.')); }
  });
  // ---------- 처리 완료 창 (2026-11-30 · 메모 창은 2026-12-05 없앰 — 이미 적힌 메모 r.memos 는 「취소 사유 및 내용」 칸에 그대로 보임) ----------
  let popFor=null;
  const popClose = () => { $('#doneModal').hidden=true; $('#delModal').hidden=true; popFor=null; delFor=null; };
  document.querySelectorAll('#doneModal, #delModal').forEach(M=>M.addEventListener('click', e=>{ if(e.target===M || e.target.closest('[data-popx]')) popClose(); }));
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && (!$('#doneModal').hidden || !$('#delModal').hidden)){ e.preventDefault(); popClose(); } });
  // ---------- 삭제 (2026-12-26 운영팀 · 잘못 보낸 요청): 고치는 중인 요청서의 「삭제」 → 사유를 적고 삭제 — 줄은 그대로 두고 삭제 표시만(「삭제됨」 목록 · 되살리기) · 담당 과업은 함께 내림 ----------
  let delFor=null;
  $('#fDel').onclick=()=>{ const r=reqs.find(x=>x.id===editId); if(!r) return; delFor=r;
    $('#delMsg').innerHTML=`<b>${esc(r.name||r.no||r.phone||'')}</b> 취소 요청을 삭제할까요?`; $('#delWhy').value=''; $('#delErr').hidden=true;
    $('#delModal').hidden=false; setTimeout(()=>$('#delWhy').focus(),0); };
  $('#delOk').onclick=async()=>{ const r=delFor; if(!r) return; const why=$('#delWhy').value.trim();
    if(!why){ $('#delErr').textContent='삭제 사유를 적어 주세요.'; $('#delErr').hidden=false; $('#delWhy').focus(); return; }
    popClose(); const at=new Date().toISOString(), by=user.name||'';
    const ok=await change(list=>list.map(x=>x.id===r.id && !x.del ? {...x, del:{at, by, why, done0:x.done||null}, done:{at, by, del:1}} : x), `「${r.name||r.no||r.phone||''}」 요청을 삭제했습니다.`);
    if(!ok) return; const row=reqs.find(x=>x.id===r.id);
    if(row){ try{ await syncTask(row, ''); }catch(er){ toast('삭제했지만 담당 과업을 내리지 못했습니다: '+(er.code||er.message), 4200); } }
    resetForm(); render(); };
  // 처리 완료: 담당자가 아닌 사람이 처리하면 「담당자 대신 처리」가 체크돼 있고 사유를 꼭 적음 (체크를 풀 수도 있음)
  const syncProxy = () => { $('#proxyWhyBox').hidden=!$('#proxyCk').checked; $('#doneErr').hidden=true; };
  $('#proxyCk').addEventListener('change', ()=>{ syncProxy(); if($('#proxyCk').checked) setTimeout(()=>$('#proxyWhy').focus(),0); });
  function openDone(r){ popFor=r; const own=ownerOf(r), me=user.name||'', miss=missOf(r);
    $('#doneMsg').innerHTML=`<b>${esc(r.name||r.no||'')}</b> 취소 요청을 처리 완료로 표시할까요?${miss.length?`<br><span class="bad">빠진 정보: ${esc(miss.join(' · '))}</span>`:''}`;
    $('#proxyLab').textContent = own ? `담당자(${own}) 대신 처리` : '담당자 대신 처리';
    $('#proxyCk').checked = !!own && !SY.names(own).includes(me); $('#proxyWhy').value=''; syncProxy();
    $('#doneModal').hidden=false; setTimeout(()=>($('#proxyCk').checked ? $('#proxyWhy') : $('#doneModal .cx-pop')).focus(),0); }
  $('#doneOk').onclick=async()=>{ const r=popFor; if(!r) return; const px=$('#proxyCk').checked, why=$('#proxyWhy').value.trim();
    if(px && !why){ $('#doneErr').textContent='대신 처리한 사유를 적어 주세요.'; $('#doneErr').hidden=false; $('#proxyWhy').focus(); return; }
    const own=ownerOf(r); popClose();
    await change(list=>list.map(x=>x.id===r.id ? {...x, done:{at:new Date().toISOString(), by:user.name||'', ...(px ? {proxy:{for:own, why}} : {})}} : x), `「${r.name||r.no||''}」 처리 완료로 표시했습니다.`); };
  // 요청 목록에서 증빙 올리기 → 바로 그 요청에 저장 (증빙 서류가 「필요 없음 · 받을 예정」이었으면 「받음」으로)
  // 「담당」 열에서 고름 → 요청의 owner 저장 + 담당 업무 옮김 (syncTask)
  document.addEventListener('sy-who', async e=>{ const id=e.detail.ds.own; if(id==null || !reqs.some(x=>x.id===id)) return; const v=SY.names(e.detail.list).join(', ');
    if(v===ownerOf(reqs.find(x=>x.id===id))) return;
    const ok=await change(list=>list.map(x=>x.id===id ? {...x, owner:v} : x), v ? '' : '담당자를 비웠습니다 → 첫 화면 공통 업무');   // 담당을 정했을 때는 알림 글 없음 — 바뀐 이름은 「담당」 칸에 보임 (2026-12-27 운영팀 · 비웠을 때는 어디로 갔는지 알려 주는 글이라 둠)
    const row=reqs.find(x=>x.id===id); if(ok && row){ try{ await syncTask(row, wantOf(v)); }catch(er){ toast('담당자에게 보내지 못했습니다: '+(er.code||er.message), 4200); } }
    render(); });
  $('#list').addEventListener('change', e=>{ const id=e.target.dataset && e.target.dataset.cxup; if(!id) return;
    const fl=[...e.target.files]; e.target.value=''; listUp(id, fl); });
  async function listUp(id, fl){ const r=reqs.find(x=>x.id===id); if(!r || !fl.length || cardUp) return;
    cardUp=id; render(); const got=await upFiles(fl, r); cardUp=null;
    if(!got.length){ render(); return; }
    if(!await change(list=>list.map(x=>x.id===id ? {...x, files:[...(x.files||[]), ...got], doc:'받음'} : x), `「${r.name||r.no}」 요청에 증빙 서류 ${got.length}개를 올렸습니다.`)) render(); }

  // 첫 화면 · 나의 할일에서 누르면 cancel.html?open=요청 id → 그 요청을 요청서에 불러옴 (2026-11-30)
  let openedUrl=false, hitId='';
  function openFromUrl(){ if(openedUrl) return; openedUrl=true; const id=new URLSearchParams(location.search).get('open'); if(!id) return; const r=reqs.find(x=>x.id===id);
    if(!r){ toast('그 취소 요청을 찾지 못했습니다.'); return; } if(r.del){ flt='del'; setSeg('flt','del'); render(); toast('삭제된 요청입니다.'); return; } if(r.done){ flt='all'; setSeg('flt','all'); render(); } openEdit(r);
    hitId=id; render(); setTimeout(()=>{ const tr=document.querySelector(`tr[data-id="${CSS.escape(id)}"]`); if(tr) tr.scrollIntoView({block:'nearest'}); }, 50); }
  syncKind(); syncDoc(); syncAcc(); syncPay(); resetForm(); render(); load();
  setInterval(()=>{ if(!document.hidden && loaded && !busy && !cardUp) fetchAll().then(r=>{ const ae=document.activeElement; if(ae && (ae.classList.contains('cx-ownsel') || document.querySelector('.whopop:not([hidden])'))) return; reqs=r.rows; render(); }).catch(()=>{}); }, 30000);   // 30초마다 새 요청 · 처리 받아 옴
})();
