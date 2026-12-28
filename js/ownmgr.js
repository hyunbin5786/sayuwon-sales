// 담당 한눈에 보기 · 바꾸기 — 첫 화면 머리줄 「담당」(글자 크기 오른쪽 · 알림 왼쪽) → 자동 알림 · 공통 업무마다 담당 (2026-12-05 운영팀 「담당자에 대해서 통합적으로 조망하고 변경」)
//  2026-12-16 운영팀 「팀으로 나누지 말고 자동알림 공통 업무에 있는 것에서 어떤 팀의 누구가 담당하고 있는지를 보여주면 · 팀으로 필터링된 설정이 필요가 없다」:
//   팀 사이드바 · 팀마다 자르기 · 「팀 없는 멤버」 · 단체 추후 과업 묶음을 없앰 → 자동 알림 · 공통 업무 줄 하나의 목록 · 줄마다 담당 전체(이름만) · 고르기는 공통 SY.whoBtn(내 팀 먼저 · 「다른 팀 보기」 · 헌법 스물넷)
//  창 = 공통 설정 창 SY.settings (헌법 열둘 · 항목 하나) · 「저장」 노란 점(헌법 여섯) · 휴대폰에서는 단추를 숨김(알림 설정과 같이 PC 만)
//  저장 자료는 각 화면이 쓰는 곳 그대로 (새 칸 없음 · 철칙 6): commondb rules[].owner 「A, B」 (각 화면 머리줄 「담당」 · 알림 관리 · 공통 업무 「관리」가 같이 씀)
//   단체 추후 과업 담당은 추후과업 메시지 관리(js/taskcfg.js)에서 · 다음 달 근무표(work · ownerBy[팀])는 2026-12-11 알림이 없어져 줄이 없음
//  저장할 때 최신을 다시 받아 고친 줄의 owner 만 덮음(그 사이 다른 사람이 고친 다른 줄 · 다른 칸은 그대로)
const SY_OWN = (function(){
  const CM='commondb', CMT='공통업무설정';
  const NO_OWNER=['quote','noowner','cancel','gapply'];   // 담당이 따로 있는 알림(견적서 담당 · 그 예약 · 취소 요청 화면) — js/commonmgr.js CM_NO_OWNER
  const esc=s=>SY.esc(s), names=v=>SY.names(v);
  let items=[], members=[], ops={}, api=null, me='';
  const hist = id => { const it=items.find(x=>x && x.id===id && !x.deleted); try{ return JSON.parse((it && it.history)||'{}')||{}; }catch(_){ return {}; } };
  //  줄 = {k:'cm:id', id, name, tag(SY_AUTO id), go(설정 열기 주소), off, who:[담당 이름들]}
  function rows(){ const H=hist(CM), R=Array.isArray(H.rules) ? H.rules : [], rule=id=>R.find(r=>r && r.id===id)||{};
    const al = SY_AUTO.cmSys().filter(x=>!NO_OWNER.includes(x.id)).map(x=>{ const A=SY_AUTO.get(x.id)||{}, r=rule(x.id);
      const rt = r.title && String(r.title).replace(/^📋\s*/u,'').trim()===x.title ? x.title : r.title;   // 기본 알림의 옛 이름(이모지가 붙은 것)은 지금 이름으로 (2026-12-28 · js/commonmgr.js cmOldTitle 과 같게)
      return {k:'cm:'+x.id, id:x.id, name:rt || x.title || A.name || x.id, tag:x.id, go:A.go && A.go.href, off:r.on===false, who:names(r.owner)}; });
    const my = R.filter(r=>r && !r.sys && !r.removed && r.title).map(r=>({k:'cm:'+r.id, id:r.id, name:r.title, tag:'cmcustom', go:'index.html', off:r.on===false, who:names(r.owner)}));
    return [...al, ...my]; }
  const cur = x => Object.prototype.hasOwnProperty.call(ops, x.k) ? ops[x.k] : x.who;
  function listHTML(){ const L=rows(); if(!L.length) return '<p class="empty">자동 알림 · 공통 업무가 없습니다.</p>';
    return `<table class="ow-tbl"><tbody>${L.map(x=>{ const W=cur(x), ch=Object.prototype.hasOwnProperty.call(ops, x.k);
      return `<tr class="${x.off?'off':''}${ch?' ch':''}"><td class="ow-tag">${SY_AUTO.tag(x.tag)}</td><td class="ow-name">${esc(x.name)}${x.off?'<small> · 꺼짐</small>':''}</td>`
        + `<td class="ow-who">${SY.whoBtn({sel:W, names:members, def:'없음', attrs:`data-owk="${esc(x.k)}"`, cls:'sy-sel', title:`${x.name} 담당`})}</td>`
        + `<td class="ow-names">${W.length ? esc(W.join(', ')) : '<span class="ow-none">없음</span>'}</td>`
        + `<td class="ow-go">${x.go ? SY.openIcon('', {href:x.go, label:'설정 열기', sm:1}) : ''}</td></tr>`; }).join('')}</tbody></table>`; }
  const dirty = () => { const b=document.getElementById('owSave'); if(b) b.classList.toggle('dirty', Object.keys(ops).length>0); };
  function paint(){ const s=api && api.sec('all'); if(!s) return; const h=s.querySelector('.sy-setsec-h'), y=s.closest('.sy-setbody'), top=y ? y.scrollTop : 0;
    s.innerHTML=''; if(h) s.appendChild(h); s.insertAdjacentHTML('beforeend', listHTML()); if(y) y.scrollTop=top; }
  async function load(){ const [j, m]=await Promise.all([SY.list(), SY.callRaw({action:'members'}).catch(()=>null)]);
    items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]);
    members=(m && m.ok ? (m.members||[]).map(x=>String(x.name||'').trim()) : []).filter(Boolean).sort((a,b)=>a.localeCompare(b,'ko'));
    try{ SY_TEAM.take(items); }catch(_){} }
  async function put(id, type, fn, what){ const it=items.find(x=>x.id===id && !x.deleted); let h={}; try{ h=JSON.parse((it && it.history)||'{}')||{}; }catch(_){}
    const now=new Date().toISOString(), next=fn(h);
    const item={...(it||{}), id, callType:(it && it.callType)||type, saved:(it && it.saved)||now, takenBy:(it && it.takenBy)||me, owner:'', summary:((it && it.summary)||what).slice(0,120), history:JSON.stringify(next)};
    await SY.call({action:'put', item}); try{ SY.live.post({t:'put', item}); }catch(_){} }
  async function save(){ const b=document.getElementById('owSave'), er=document.getElementById('owErr'), K=Object.keys(ops); if(!K.length){ api.close(); return; } b.disabled=true; er.textContent='';
    try{ await load(); const now=new Date().toISOString(), R=rows(), nm=k=>(R.find(x=>x.k===k)||{}).name||k;
      const what=K.map(k=>`${nm(k)} → ${ops[k].join(', ')||'없음'}`).join(' · ');
      await put(CM, CMT, h=>{ const rules=(Array.isArray(h.rules) ? h.rules : []).map(r=>({...r}));
        K.forEach(k=>{ const id=k.slice(3); let r=rules.find(x=>x.id===id); if(!r){ r={id, sys:1}; rules.push(r); } r.owner=ops[k].join(', '); });
        return {...h, rules, log:[...(h.log||[]), {at:now, by:me, what:'담당 (첫 화면 「담당」) · '+what}].slice(-200)}; }, '공통 업무 알림 · 담당');
      ops={}; dirty(); api.close(); SY.toast && SY.toast('저장했습니다.'); }
    catch(e){ er.textContent='저장하지 못했습니다: '+(e.code||e.message||e); }
    finally{ b.disabled=false; } }
  const CLOSE = () => { if(Object.keys(ops).length){ SY.yes('저장하지 않은 담당이 있습니다. 닫을까요?', '닫기').then(ok=>{ if(ok){ ops={}; dirty(); api.close(); } }); return false; } ops={}; dirty(); };   // 묻는 동안은 닫지 않고 · 「닫기」 면 비우고 다시 닫음 (2026-12-24 confirm → 공통 확인 창)
  async function open(){ me=(SY.user()||{}).name||''; ops={};
    api=SY.settings({id:'syOwnWin', title:'담당', top:'<span class="err" id="owErr"></span><button type="button" class="btn primary" id="owSave">저장</button>', sections:[{key:'all', label:'자동 알림 · 공통 업무', html:SY.skel ? SY.skel('list', 6) : ''}],
      onClose:CLOSE});
    document.getElementById('owSave').onclick=save; api.open(); dirty();
    try{ await load(); }catch(e){ const s=api.sec('all'); s.querySelectorAll(':scope > :not(.sy-setsec-h)').forEach(n=>n.remove()); s.insertAdjacentHTML('beforeend', `<p class="err">불러오지 못했습니다: ${esc(e.code||e.message||e)}</p>`); return; }
    paint(); }
  //  담당 고르기 → 그 줄을 고친 것으로 (처음 값과 같으면 고친 것에서 뺌)
  document.addEventListener('sy-who', e=>{ const d=e.detail.ds; if(d.owk==null) return; const x=rows().find(r=>r.k===d.owk); if(!x) return;
    const L=names(e.detail.list); delete ops[d.owk];
    if(L.slice().sort().join(',')!==x.who.slice().sort().join(',')) ops[d.owk]=L;
    paint(); dirty(); });
  //  머리줄 단추 (사람 둘 선 그림 + 「담당」 · 모양은 알림 단추와 같은 .sy-bell 자리 규칙 · css/menu.css 「담당 한눈에」)
  const btn = () => { const b=document.createElement('button'); b.type='button'; b.className='sy-ownbtn'; b.title='자동 알림 · 공통 업무 담당을 한 번에 보고 바꾸기'; b.setAttribute('aria-label','담당 한눈에 보기');
    b.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" pointer-events="none"><circle cx="9" cy="8" r="3.2"/><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 4.9a3.2 3.2 0 0 1 0 6.2"/><path d="M18 13.8c1.8.7 3 2.6 3 5.2"/></svg><span>담당</span>';
    b.addEventListener('click', open); return b; };
  return Object.freeze({open, btn});
})();
