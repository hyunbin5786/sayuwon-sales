// ▣ js/common/04-sy-date-store-live.js — SY 묶음 끝: 날짜 칸 「방문일 방식」(dateBox) · 공유 기록 목록(store) · 바로 알리기(live) — 여기서 SY 묶음이 닫힘 }); · 시험용 모드 켜기(js/devcf.js 읽기) · 개발 중 기능 가리기(SY_DEV · DEV_PAGES)
  // ===== 날짜 칸 「방문일 방식」 (2026-12-03 · 개인고객 · 취소 요청 · 무료입장명부 · 고객 응대 매뉴얼 · document/js/datebox.js 에 따로 있던 것을 하나로 · CLAUDE.md 8절) =====
  //  dateBox(<input type="date">, o): 칸 안에 「2026-12-05 (토)」 · 누르면 달력 · 한 번 더 누르거나 숫자를 치면 직접 입력 (12/5 · 1205). 원래 칸은 숨긴 달력으로 남아 값 · 이벤트(input · change)는 그대로
  //   o.bad(글): 알아볼 수 없는 날짜일 때 (기본 alert) · o.clearKey: 직접 입력 아닐 때 Backspace · Delete 로 비움 · o.ph: 빈 칸 글자
  //   칸 옆에 이미 .dtxt 가 있으면(HTML 로 그려 둔 것) 그것을 씀
  dateBox: (pick, o) => { o=o||{}; if(!pick || pick.dataset.dbox) return; pick.dataset.dbox='1';
    let txt = pick.parentElement && pick.parentElement.classList.contains('dbox') ? pick.parentElement.querySelector('.dtxt') : null;
    if(!txt){ const box=document.createElement('span'); box.className='dbox'; pick.parentNode.insertBefore(box, pick);
      txt=document.createElement('input'); txt.className='dtxt'; txt.readOnly=true; txt.placeholder=o.ph||pick.dataset.ph||'누르면 달력'; txt.title='누르면 달력 · 한 번 더 누르면 직접 입력'; txt.setAttribute('inputmode','numeric');
      box.appendChild(txt); box.appendChild(pick); pick.classList.add('dpick'); pick.tabIndex=-1; }
    const bad = o.bad || (m=>alert(m));
    const paint=()=>{ if(!txt.dataset.editing) txt.value=SY.dateDisp(pick.value); };
    const set=v=>{ pick.value=v; pick.dispatchEvent(new Event('input',{bubbles:true})); pick.dispatchEvent(new Event('change',{bubbles:true})); paint(); };
    const openPick=()=>{ try{ pick.showPicker(); }catch(_){ pick.focus(); } };
    const startEdit=blank=>{ txt.dataset.editing='1'; txt.readOnly=false; txt.value = blank ? '' : pick.value; txt.focus(); if(!blank) txt.select(); };
    txt.addEventListener('mousedown', e=>{ if(txt.dataset.editing) return;
      if(Date.now()-(+txt.dataset.pickAt||0) < 20000){ e.preventDefault(); txt.dataset.pickAt=''; startEdit(false); return; }   // 두 번째 누름 = 직접 입력
      txt.dataset.pickAt=String(Date.now()); setTimeout(openPick,0); });
    txt.addEventListener('keydown', e=>{ if(!txt.dataset.editing && /^\d$/.test(e.key)) startEdit(true); else if(!txt.dataset.editing && (e.key==='Enter' || e.key===' ')){ e.preventDefault(); openPick(); } else if(txt.dataset.editing && e.key==='Enter'){ e.preventDefault(); txt.blur(); }
      else if(o.clearKey && !txt.dataset.editing && (e.key==='Backspace' || e.key==='Delete') && pick.value) set(''); });
    txt.addEventListener('blur', ()=>{ if(!txt.dataset.editing) return; const d=SY.parseDateText(txt.value);
      delete txt.dataset.editing; txt.readOnly=true;
      if(d===null){ bad('날짜를 알아볼 수 없습니다. 예) 2026-12-05, 12/5'); paint(); return; }
      if(d!==pick.value) set(d); else paint(); });
    pick.addEventListener('input', paint); pick.addEventListener('change', paint);
    pick.__paintBox = paint; paint(); },
  enhanceDates: (root, o) => (root||document).querySelectorAll('input[type=date]:not([data-dbox])').forEach(p=>SY.dateBox(p, o)),
  syncDates: root => (root||document).querySelectorAll('input[type=date][data-dbox]').forEach(p=>p.__paintBox && p.__paintBox()),   // 코드로 값을 바꾼 뒤 칸 글자 맞춤
  // 큰 사본 저장소 (2026-11-21): 브라우저 저장소(localStorage)는 사이트마다 약 5MB 라 단체 기록 사본이 커지면 조용히 못 씀 →
  // IndexedDB(수백 MB) 에 키 하나 = 값 하나. 막혀 있으면 null · 조용히 넘어감
  idb: (()=>{ let p=null; const open = () => p || (p = new Promise((ok, no)=>{ try{ const r=indexedDB.open('sayuwon', 1); r.onupgradeneeded=()=>r.result.createObjectStore('kv'); r.onsuccess=()=>ok(r.result); r.onerror=()=>no(r.error); }catch(e){ no(e); } }));
    const run = (mode, fn) => open().then(db=>new Promise((ok, no)=>{ const tx=db.transaction('kv', mode), q=fn(tx.objectStore('kv')); tx.oncomplete=()=>ok(q && q.result); tx.onerror=()=>no(tx.error); tx.onabort=()=>no(tx.error); }));
    return { get: k => run('readonly', s=>s.get(k)).catch(()=>null), set: (k, v) => run('readwrite', s=>s.put(v, k)).catch(()=>null), del: k => run('readwrite', s=>s.delete(k)).catch(()=>null) }; })(),
  // ===== 공유 기록 목록 (2026-11-21): 모든 화면이 같이 쓰는 사본 + 바뀐 것만 받기 =====
  //  예전: 화면마다 열 때 · 20~30초마다 시트 전체(최대 2,000줄 · 수정 기록 포함)를 통째로 받음 → 몇 초씩
  //  지금: 전체 사본은 IndexedDB 한 곳(모든 화면 · 창이 같이 씀). 서버가 api 5 이상이면 마지막으로 받은 뒤 바뀐 줄만 받아 합침
  //        (90초 겹쳐 받음 · 30분마다 한 번은 전체로 다시 맞춤)
  //  SY.list() → {ok, items, admin, ...} (예전 callApi({action:'list'}) 와 같은 모양) · SY.listCached() → 사본 items (없으면 null)
  listCached: async () => { const st=await SY.idb.get('sy_list_v1'); return st && Array.isArray(st.items) ? st.items : null; },
  //  테스트 사이트 · 이 컴퓨터(localhost)는 화면을 열고 처음 받을 때 늘 전체로 (2026-11-26): 테스트 DB 는 「새 개발 시작」 때 배포 DB 로 통째로 바뀌는데, 복사된 줄의 수정 시각은 예전 그대로라 「바뀐 줄만」으로는 안 받아져 옛 사본이 30분까지 남았음. 배포 사이트는 그대로(바뀐 줄만)
  list: (()=>{ let inflight=null, firstFull=SY_TEST_SITE || SY_MOCK_ON;
    const go = async (full) => {
      const st=await SY.idb.get('sy_list_v1'), now0=Date.now();
      if(firstFull){ full=true; firstFull=false; }
      const delta = !full && st && Array.isArray(st.items) && st.since && now0-(st.fullAt||0) < 30*60000;
      const body={action:'list'}; if(delta) body.since=new Date(Date.parse(st.since)-90000).toISOString();
      const j=await SY.call(body);
      let items;
      if(j.delta && delta){ const m=new Map(st.items.map(x=>[x.id,x])); (j.items||[]).forEach(x=>{ if(x.deleted) m.delete(x.id); else m.set(x.id, x); }); items=[...m.values()]; }
      else items=(j.items||[]).filter(x=>!x.deleted);
      try{ SY.pcFix(items); }catch(_){}   // 통화 구분 없이 저장된 개인고객 응대 → 모든 화면에서 개인고객으로 (2026-11-30 · 위 pcLost)
      SY.idb.set('sy_list_v1', {items, since:j.now||new Date(now0).toISOString(), fullAt: j.delta ? st.fullAt : now0, api:+j.api||0});
      return {...j, items, delta:!!j.delta};
    };
    // fresh: 방금 저장한 뒤 다시 받을 때 (이미 가고 있는 요청을 같이 쓰지 않음)
    return (opt={}) => { if(inflight && !opt.full && !opt.fresh) return inflight; const p=go(!!opt.full).finally(()=>{ if(inflight===p) inflight=null; }); inflight=p; return p; }; })(),
  // ===== 바로 알리기 (2026-11-23): 기록을 저장 · 삭제하는 순간, 같은 브라우저에 열려 있는 모든 화면(다른 탭 · 나의 할일 팝업 · 첫 화면 대시보드)에 그 기록을 그대로 보냄 =====
  //  예전: 저장한 화면만 바로 바뀌고, 다른 화면은 20~30초마다 서버에서 다시 받을 때에야 바뀜 → 끝낸 과업이 한동안 남아 있다가 갑자기 사라짐
  //  SY.live.post({t:'put', item} 또는 {t:'del', id})  저장 · 삭제를 알림 (서버 저장과 별개 — 서버에는 지금까지처럼 따로 올라감) + 같이 쓰는 사본(IndexedDB)에도 바로 넣어 새로 여는 화면도 처음부터 최신
  //  SY.live.on(fn)                                   알림을 받으면 fn(m)
  //  SY.live.apply(items)                             서버에서 받은 목록에, 방금 알림 받은(보낸) 기록을 덮어 돌려줌 — 서버에 아직 안 올라갔거나 먼저 떠난 요청이 옛 목록을 들고 와도 되돌아가지 않게.
  //                                                   서버 쪽 그 줄의 수정 일시(updated)가 바뀌면(= 서버가 더 새것을 줌) 그때부터는 서버 것 · 길어도 5분
  //  SY.live.onRev(fn)   다른 컴퓨터에서 바뀜 (2026-11-23): 서버의 「바뀜 기다리기」(동작 wait · cloudflare/worker.js)가 답하면 fn() — 화면은 여기서 목록을 다시 받음 (약 1초 안)
  //    브라우저 하나에서 창(탭 · 팝업) 하나만 서버에 묻고(Web Locks 'sy-watch'), 나머지 창에는 이 통로로 알림 → 창이 많아도 요청은 하나. 그 창을 닫으면 다른 창이 이어받음
  //    서버가 예전 것이면(wait 를 모름) 조용히 그만둠 → 예전처럼 20~30초마다 받기만
  //  SY.live.mem() · SY.live.onMem(fn)  멤버 목록(members 표 — 기록 줄이 아님)을 더하고 뺐음을 같은 브라우저의 다른 창에 알림 (2026-12-15 · 근무일정표 · 멤버관리가 멤버를 바로 다시 받음 · 다른 PC 는 20초마다 받기로)
  live: (()=>{ let ch=null; const subs=[], over=new Map(), revSubs=[], memSubs=[]; let watching=false;
    const fireRev = () => revSubs.forEach(f=>{ try{ f(); }catch(_){} });
    const sleep = ms => new Promise(r=>setTimeout(r, ms));
    //  2026-12-31 (D1 하루 읽기 한도): 이 브라우저의 창이 모두 안 보인 지 2분이 넘으면(최소화 · 다른 창에 가려짐 · 화면 잠금) 서버에 묻지 않고 쉼 — 다시 보이면 5초 안에 이어서 묻고, 그 사이 바뀐 것이 있으면 바로 알림(rev 는 그대로 들고 있음)
    //   창마다 보이는 동안 localStorage 'sy_vis_at' 에 지금 시각을 적음(15초마다 · 보이게 될 때)
    const VIS='sy_vis_at', visMark = () => { if(document.visibilityState==='visible'){ try{ localStorage.setItem(VIS, String(Date.now())); }catch(_){} } };
    visMark(); document.addEventListener('visibilitychange', visMark); setInterval(visMark, 15000);
    const anyVisible = () => { if(document.visibilityState==='visible') return true; let t=0; try{ t=+localStorage.getItem(VIS)||0; }catch(_){ return true; } return Date.now()-t < 120000; };
    const watchLoop = async () => { let rev='', fail=0;
      for(;;){
        if(!SY.user()){ await sleep(5000); continue; }
        if(!anyVisible()){ await sleep(5000); continue; }
        const t0=Date.now();
        try{ const j=await SY.callRaw({action:'wait', rev});
          if(j && j.error==='bad_action') return;   // 예전 서버
          if(!j || !j.ok){ await sleep(30000); continue; }
          fail=0;
          if(rev && j.rev!==rev){ fireRev(); try{ ch && ch.postMessage({t:'rev'}); }catch(_){} }
          rev=j.rev||'';
        }catch(_){ await sleep(Math.min(60000, 3000*(++fail))); continue; }
        if(Date.now()-t0 < 400) await sleep(400);   // 너무 빨리 도는 것 막기
      } };
    const startWatch = () => { if(watching) return; watching=true;
      if(navigator.locks && navigator.locks.request) navigator.locks.request('sy-watch', watchLoop).catch(()=>{}); else watchLoop(); };
    const idOf = m => m.t==='del' ? m.id : (m.item || {}).id;
    const pendDel = () => { const s=new Set(); ['sayuwon_personal_pending', 'sayuwon_intake_pending'].forEach(k=>{ try{ (JSON.parse(localStorage.getItem(k)||'[]')||[]).forEach(p=>{ if(p && (p.action==='del' || p.action==='delete') && p.id) s.add(p.id); }); }catch(_){} }); return s; };   // 저장 대기 중인 삭제 (apply)
    const take = m => { const id=idOf(m); if(!id) return false; over.set(id, {m, at:Date.now()}); return true; };
    try{ ch=new BroadcastChannel('sy-live'); ch.onmessage = e => { const m=e.data; if(m && m.t==='rev'){ fireRev(); return; } if(m && m.t==='mem'){ memSubs.forEach(f=>{ try{ f(); }catch(_){} }); return; } if(!m || !take(m)) return; subs.forEach(f=>{ try{ f(m); }catch(_){} }); }; }catch(_){ ch=null; }
    const patch = async m => { try{ const st=await SY.idb.get('sy_list_v1'); if(!st || !Array.isArray(st.items)) return; const id=idOf(m), i=st.items.findIndex(x=>x.id===id);
      if(m.t==='del'){ if(i<0) return; st.items.splice(i,1); } else { const it={...m.item}; delete it._pending; if(i>=0) st.items[i]={...st.items[i], ...it}; else st.items.push(it); }
      await SY.idb.set('sy_list_v1', st); }catch(_){} };
    return {
      post: m => { if(!take(m)) return; try{ ch && ch.postMessage(JSON.parse(JSON.stringify(m))); }catch(_){} patch(m); },
      on: f => { subs.push(f); },
      onRev: f => { revSubs.push(f); startWatch(); },
      mem: () => { try{ ch && ch.postMessage({t:'mem'}); }catch(_){} },
      onMem: f => { memSubs.push(f); },
      //  2026-12-05: 이 브라우저에서 지우고 아직 서버로 못 보낸 기록(단체 · 개인고객 화면의 저장 대기 'del')도 뺌 — 지운 화면을 바로 떠나면 삭제가 다음에 그 화면을 열 때까지 대기열에만 있어, 첫 화면 · 나의 할일에 과업이 남았음
      apply: items => { const gone=pendDel(); if(!over.size && !gone.size) return items; const now=Date.now(), map=new Map((items||[]).map(x=>[x.id, x]));
        over.forEach((o, id)=>{ const s=map.get(id), stamp = s ? String(s.updated||'') : null;
          if(o.base===undefined) o.base=stamp;
          if(now-o.at > 300000 || stamp!==o.base){ over.delete(id); return; }   // 5분이 지났거나 서버가 그 뒤에 바뀐 줄을 줌 → 서버 것
          if(s && s._pending) return;   // 이 화면이 아직 올리는 중인 것이 더 새것
          if(o.m.t==='del') map.delete(id); else map.set(id, s ? {...s, ...o.m.item, updated:s.updated} : o.m.item); });
        gone.forEach(id=>map.delete(id));
        return [...map.values()]; },
    }; })(),
});
// ===== 시험용 모드 (이 컴퓨터 localhost 에서만 · 2026-11-25: 테스트 사이트에서도 켜게 했다가 가짜 예약이 진짜 DB 로 새어 같은 날 되돌림) — 주소 끝에 ?mock=1 을 한 번 붙이면 그 브라우저에 기억 (끄기 ?mock=0) =====
//   js/devcf.js 가 서버 코드 cloudflare/worker.js 를 브라우저 안 SQLite 로 돌림 → 진짜 DB 에는 아무것도 가지 않음 (저장소 칸막이는 맨 위 SY_MOCK_ON)
(function(){ if(!SY_MOCK_ON) return;
  try{ const me=document.currentScript && document.currentScript.src; if(!me) return;
    document.write('<script src="'+me.replace(/common\.js.*$/, 'devcf.js')+'"><\/script>');
  }catch(_){} })();

// ===== 개발 중 기능 가리기 (2026-11-24) =====
// 배포 사이트(main = hyunbin5786.github.io/sayuwon-sales/)에서는 아래 화면을 열면 「아직 개발 중입니다」 · 테스트 사이트(…/sayuwon-sales/test/ · 다른 주소) · 이 컴퓨터(localhost)에서는 그대로
// 기능을 배포할 때 = 아래 DEV_PAGES 에서 그 줄을 지우면 끝 (메뉴의 「개발 중」 표시 · 첫 화면 공통 업무 알림도 같이 풀림)
// 이 컴퓨터에서 배포 사이트처럼 보기: 주소 끝에 ?asprod=1
const SY_DEV = (function(){
  const DEV_PAGES = {
    'stock.html':'재고관리',   // 2026-12-29 고객 응대 매뉴얼(manual.html)은 뺌 = 배포 사이트에서도 보임 (운영팀 「매뉴얼은 test 에서만 보이는데 메인에서도 보이게」) · 2026-12-19 밤 고객 단체예약 신청(apply.html) · 안내서 · 서약서(gdoc.html)는 뺌 = 배포 사이트에서 고객이 열 수 있음 (운영팀 「고객에게 링크를 보내려면 풀어줘」)   // 2026-12-11 카페 메뉴(cafe.html)는 뺌 = 배포 사이트에서도 보임 · 2026-12-09 홍보 보조(press.html · pressart.html)는 뺌 = 배포 사이트에서도 보임
  };
  const host=location.hostname, path=location.pathname;
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(host) || /\.localhost$/.test(host);
  const isTest = /^\/sayuwon-sales\/test(\/|$)/.test(path) || /[?&]test=1\b/.test(location.search);
  const isProd = /[?&]asprod=1\b/.test(location.search) || (host==='hyunbin5786.github.io' && /^\/sayuwon-sales(\/|$)/.test(path) && !isTest) || /^(sayuwon-api|go)\./.test(host);   // 배포 서버의 짧은 링크(/a · /g · /p)도 배포 사이트처럼
  const page = path.split('/').pop() || 'index.html';
  const devPage = p => Object.prototype.hasOwnProperty.call(DEV_PAGES, String(p||'').replace(/^.*\//,'').replace(/[?#].*$/,''));
  const off = p => isProd && devPage(p);
  const tag = p => !isProd && devPage(p);   // 메뉴 이름표 「test에만 보임」: 테스트 사이트 · 이 컴퓨터에서만 (배포 사이트엔 이름표 없음 · 2026-11-25)
  function block(){
    const name=DEV_PAGES[page]||'이 기능';
    const d=document.createElement('div'); d.id='syDevBlock';
    d.setAttribute('style','position:fixed;inset:0;z-index:99999;background:var(--bg);display:flex;align-items:center;justify-content:center;padding:20px;font-family:"Noto Sans KR",system-ui,sans-serif');
    d.innerHTML='<div style="background:var(--white);border:1px solid var(--line);border-radius:var(--r-16);padding:32px 28px;max-width:440px;width:100%;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.08)">'
      +'<div style="font-size:42px;line-height:1">🛠️</div><h1 style="font:600 var(--fs-22) \'Noto Serif KR\',serif;color:var(--pine);margin:14px 0 8px">아직 개발 중입니다</h1>'
      +'<p style="margin:0 0 20px;color:var(--gray-30);line-height:1.7;font-size:var(--fs-14-5)">「'+SY.esc(name)+'」은(는) 지금 만들고 확인하는 중인 기능입니다.<br>준비가 끝나면 이 메뉴에서 바로 쓸 수 있습니다.</p>'
      +'<a href="./" style="display:inline-block;background:var(--pine);color:var(--white);text-decoration:none;border-radius:var(--r-9);padding:10px 22px;font-weight:700;font-size:var(--fs-14)">첫 화면으로</a></div>';
    document.body.appendChild(d); document.documentElement.style.overflow='hidden';
  }
  if(off(page)){ if(document.body) block(); else document.addEventListener('DOMContentLoaded', block); }
  if(isTest && (!isLocal || /[?&]test=1\b/.test(location.search))){   // 테스트 사이트 표시 (배포 사이트와 헷갈리지 않게 · 2026-11-24: 화면 가장자리 빨간 테두리 + 왼쪽 아래 이름표 + 탭 제목 앞 [테스트])
    const t=()=>{ if(document.getElementById('syTestFrame')) return;
      const f=document.createElement('div'); f.id='syTestFrame'; f.setAttribute('aria-hidden','true');
      f.setAttribute('style','position:fixed;inset:0;z-index:99998;border:5px solid var(--red-47);pointer-events:none;box-sizing:border-box');
      const top=document.createElement('div'); top.textContent='테스트 사이트 · 배포 사이트 아님';
      top.setAttribute('style','position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:99999;background:var(--red-47);color:var(--white);font:700 var(--fs-12-5) "Noto Sans KR",sans-serif;padding:3px 14px 5px;border-radius:0 0 10px 10px;pointer-events:none;letter-spacing:.02em;white-space:nowrap');
      const b=document.createElement('div'); b.textContent='테스트 사이트 · '+(SY_DB_NAME==='배포 DB' ? 'DB = 배포 (아직 분리 전)' : SY_DB_NAME);   // 어느 DB 를 쓰는지 (2026-11-25)
      b.setAttribute('style','position:fixed;left:12px;bottom:12px;z-index:99999;background:var(--red-47);color:var(--white);font:700 var(--fs-12) "Noto Sans KR",sans-serif;padding:4px 10px;border-radius:var(--r-pill);pointer-events:none');
      document.body.append(f, b); document.title='[테스트] '+document.title; };   // 위 가운데 이름표(top)는 머리 줄 버튼을 가려서 안 붙임
    if(document.body) t(); else document.addEventListener('DOMContentLoaded', t);
  }
  return Object.freeze({isProd, isTest, isLocal, off, tag, DEV_PAGES});
})();

