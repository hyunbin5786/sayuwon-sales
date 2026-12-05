// 담당 한눈에 보기 · 바꾸기 — 첫 화면 머리줄 「담당」(글자 크기 오른쪽 · 알림 왼쪽) → 팀마다 자동 알림 · 단체 추후 과업의 담당 (2026-12-05 운영팀 「담당자에 대해서 통합적으로 조망하고 변경 · 팀별로 · ui 는 설정이랑 똑같이」)
//  창 = 공통 설정 창 SY.settings (헌법 열둘): 사이드바 = 팀(멤버관리 teamdb) + 「팀 없는 멤버」 · 오른쪽 = 그 팀 멤버가 담당인 것 · 「저장」 노란 점(헌법 여섯) · 휴대폰에서는 단추를 숨김(알림 설정과 같이 PC 만)
//  저장 자료는 각 화면이 쓰는 곳 그대로 (새 칸 없음 · 철칙 6):
//   공통 업무 알림 = commondb rules[].owner 「A, B」 (각 화면 머리줄 「담당」 · 알림 관리 · 공통 업무 「관리」가 같이 씀)
//   다음 달 근무표 = commondb rules 'work' 의 ownerBy[팀 id] (근무일정표 알림 창과 같음 · 그 팀 값이 없으면 예전 owner)
//   단체 추후 과업 = taskcfg b[과업 id].who · c[].who (추후과업 메시지 관리와 같음 · 비면 영업 담당)
//  팀마다 따로: 한 팀 칸에서 고르면 그 담당 글에서 그 팀 멤버만 바뀌고 다른 팀 사람은 그대로 — 과업은 모든 팀 담당을 합친 사람들에게 하나(누구든 하면 끝)
//  저장할 때 최신을 다시 받아 고친 칸만 덮음(그 사이 다른 사람이 고친 다른 칸은 그대로)
const SY_OWN = (function(){
  const CM='commondb', CMT='공통업무설정', TC='taskcfg', TCT='추후과업설정';
  const NO_OWNER=['quote','noowner','cancel'];   // 담당이 따로 있는 알림(견적서 담당 · 그 예약 · 취소 요청 화면) — js/commonmgr.js CM_NO_OWNER
  const esc=s=>SY.esc(s), names=v=>SY.names(v);
  let items=[], members=[], TH=null, ops=[], api=null, me='';
  const hist = id => { const it=items.find(x=>x && x.id===id && !x.deleted); try{ return JSON.parse((it && it.history)||'{}')||{}; }catch(_){ return {}; } };
  const teams = () => SY_TEAM.list(TH);
  const membersOf = t => members.filter(n=> t==='none' ? !SY_TEAM.of(TH, n).length : SY_TEAM.of(TH, n).includes(t));
  //  줄 = {k:'cm:id' | 'tc:b:id' | 'tc:c:id', name, tag(SY_AUTO id), go(설정 열기 주소), get(팀) → 그 팀 칸의 이름들}
  function rows(){ const H=hist(CM), R=Array.isArray(H.rules) ? H.rules : [], rule=id=>R.find(r=>r && r.id===id)||{};
    const cut = (L, t) => { const M=membersOf(t); return names(L).filter(n=>M.includes(n)); };
    const al = SY_AUTO.cmSys().filter(x=>!NO_OWNER.includes(x.id)).map(x=>{ const A=SY_AUTO.get(x.id)||{}, r=rule(x.id);
      return {k:'cm:'+x.id, name:r.title || x.title || A.name || x.id, tag:x.id, go:A.go && A.go.href, off:r.on===false,
        get: t => x.id==='work' && t!=='none' && r.ownerBy && Object.prototype.hasOwnProperty.call(r.ownerBy, t) ? names(r.ownerBy[t]) : cut(r.owner, t)}; });
    const my = R.filter(r=>r && !r.sys && !r.removed && r.title).map(r=>({k:'cm:'+r.id, name:r.title, tag:'cmcustom', go:'index.html', off:r.on===false, get:t=>cut(r.owner, t)}));
    const T=hist(TC), B=T.b && typeof T.b==='object' ? T.b : {}, C=Array.isArray(T.c) ? T.c : [];
    const gb = SY_AUTO.LIST.filter(x=>/^g:/.test(x.id) && x.id!=='g:prep').map(x=>{ const id=x.id.slice(2), o=B[id]||{};
      return {k:'tc:b:'+id, name:String(o.title||'').trim() || x.name, tag:x.id, go:x.go && x.go.href, off:!!o.off, get:t=>cut(o.who, t)}; });
    const gc = C.filter(c=>c && c.id).map(c=>({k:'tc:c:'+c.id, name:String(c.title||'').trim() || '(이름 없는 과업)', tag:'단체예약', go:'group.html#sy-open=tcfgBtn', off:!!c.off, get:t=>cut(c.who, t)}));
    return [{h:'자동 알림 · 공통 업무', L:[...al, ...my]}, {h:'단체 추후 과업', L:[...gb, ...gc]}]; }
  //  고친 것 = 줄마다 · 팀마다 마지막에 고른 이름들
  const opOf = (k, t) => ops.find(o=>o.k===k && o.t===t);
  const cur = (x, t) => { const o=opOf(x.k, t); return o ? o.L : x.get(t); };
  function secHTML(t){ const M=membersOf(t);
    return rows().map(g=>`<h4 class="ow-h">${esc(g.h)}</h4><table class="ow-tbl"><tbody>${g.L.map(x=>{ const L=cur(x, t), ch=!!opOf(x.k, t);
      return `<tr class="${x.off?'off':''}${ch?' ch':''}"><td class="ow-tag">${SY_AUTO.tag(x.tag)}</td><td class="ow-name">${esc(x.name)}${x.off?'<small> · 꺼짐</small>':''}</td>`
        + `<td class="ow-who">${SY.whoBtn({sel:L, names:members, only:M, outLab:'이 팀 밖', def:'없음', mine:0, attrs:`data-owk="${esc(x.k)}" data-owt="${esc(t)}"`, cls:'sy-sel', title:`${x.name} 담당`})}</td>`
        + `<td class="ow-go">${x.go ? SY.openIcon('', {href:x.go, label:'설정 열기', sm:1}) : ''}</td></tr>`; }).join('')}</tbody></table>`).join(''); }
  const secs = () => [...teams().map(t=>({key:t.id, label:t.name, group:'팀'})), ...(members.some(n=>!SY_TEAM.of(TH, n).length) ? [{key:'none', label:'팀 없는 멤버', group:'팀'}] : [])];
  const dirty = () => { const b=document.getElementById('owSave'); if(b) b.classList.toggle('dirty', ops.length>0); };
  function paint(t){ const s=api && api.sec(t); if(s){ const h=s.querySelector('.sy-setsec-h'); s.innerHTML=''; if(h) s.appendChild(h); s.insertAdjacentHTML('beforeend', secHTML(t)); } }
  async function load(){ const [j, m]=await Promise.all([SY.list(), SY.callRaw({action:'members'}).catch(()=>null)]);
    items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]);
    members=(m && m.ok ? (m.members||[]).map(x=>String(x.name||'').trim()) : []).filter(Boolean).sort((a,b)=>a.localeCompare(b,'ko'));
    TH=hist(SY_TEAM.ID); try{ SY_TEAM.take(items); }catch(_){} }
  //  한 담당 글에서 그 팀 멤버만 바꿈 — 다른 팀 사람은 그대로 · 순서는 원래 사람 먼저
  const merge = (old, t, L) => { const M=membersOf(t), keep=names(old).filter(n=>!M.includes(n) && !L.includes(n)); return [...keep, ...L].join(', '); };
  async function put(id, type, fn, what){ const it=items.find(x=>x.id===id && !x.deleted); let h={}; try{ h=JSON.parse((it && it.history)||'{}')||{}; }catch(_){}
    const now=new Date().toISOString(), next=fn(h);
    const item={...(it||{}), id, callType:(it && it.callType)||type, saved:(it && it.saved)||now, takenBy:(it && it.takenBy)||me, owner:'', summary:((it && it.summary)||what).slice(0,120), history:JSON.stringify(next)};
    await SY.call({action:'put', item}); try{ SY.live.post({t:'put', item}); }catch(_){} }
  async function save(){ const b=document.getElementById('owSave'), er=document.getElementById('owErr'); if(!ops.length){ api.close(); return; } b.disabled=true; er.textContent='';
    try{ await load(); const now=new Date().toISOString(), tn=t=> t==='none' ? '팀 없음' : ((teams().find(x=>x.id===t)||{}).name||t), R=rows().flatMap(g=>g.L), nm=k=>(R.find(x=>x.k===k)||{}).name||k;
      const cmO=ops.filter(o=>/^cm:/.test(o.k)), tcO=ops.filter(o=>/^tc:/.test(o.k)), what=L=>L.map(o=>`${tn(o.t)} ${nm(o.k)} → ${o.L.join(', ')||'없음'}`).join(' · ');
      if(cmO.length) await put(CM, CMT, h=>{ const rules=(Array.isArray(h.rules) ? h.rules : []).map(r=>({...r}));
        cmO.forEach(o=>{ const id=o.k.slice(3); let r=rules.find(x=>x.id===id); if(!r){ r={id, sys:1}; rules.push(r); }
          if(id==='work' && o.t!=='none') r.ownerBy={...(r.ownerBy||{}), [o.t]:o.L.join(', ')}; else r.owner=merge(r.owner, o.t, o.L); });
        return {...h, rules, log:[...(h.log||[]), {at:now, by:me, what:'담당 (첫 화면 「담당」) · '+what(cmO)}].slice(-200)}; }, '공통 업무 알림 · 담당');
      if(tcO.length) await put(TC, TCT, h=>{ const B={...(h.b||{})}, C=(Array.isArray(h.c) ? h.c : []).map(c=>({...c}));
        tcO.forEach(o=>{ const [, w, id]=o.k.split(':'); if(w==='b'){ const x={...(B[id]||{})}, v=merge(x.who, o.t, o.L); if(v) x.who=v; else delete x.who; B[id]=x; }
          else { const c=C.find(y=>y.id===id); if(c) c.who=merge(c.who, o.t, o.L); } });
        return {...h, b:B, c:C, log:[...(Array.isArray(h.log) ? h.log : []), {at:now, by:me, what:'담당 (첫 화면 「담당」) · '+what(tcO)}].slice(-200)}; }, '추후과업 설정');
      ops=[]; dirty(); api.close(); SY.toast && SY.toast('저장했습니다.'); }
    catch(e){ er.textContent='저장하지 못했습니다: '+(e.code||e.message||e); }
    finally{ b.disabled=false; } }
  const CLOSE = () => { if(ops.length && !confirm('저장하지 않은 담당이 있습니다. 닫을까요?')) return false; ops=[]; dirty(); };
  async function open(){ me=(SY.user()||{}).name||''; ops=[];
    api=SY.settings({id:'syOwnWin', title:'담당', top:'<span class="err" id="owErr"></span><button type="button" class="btn primary" id="owSave">저장</button>', sections:[{key:'load', label:'불러오는 중', html:SY.skel ? SY.skel('list', 6) : ''}],
      onClose:CLOSE});
    document.getElementById('owSave').onclick=save; api.open(); dirty();
    try{ await load(); }catch(e){ api.sec('load').innerHTML=`<p class="err">불러오지 못했습니다: ${esc(e.code||e.message||e)}</p>`; return; }
    const S=secs(); if(!S.length){ api.sec('load').innerHTML='<p class="empty">팀이 없습니다. 멤버관리에서 팀을 만들어 주세요.</p>'; return; }
    const mine=SY_TEAM.of(TH, me)[0];
    SY.settings({id:'syOwnWin', onClose:CLOSE, sections:S.map(s=>({...s, html:''})), active: S.some(s=>s.key===mine) ? mine : S[0].key});
    S.forEach(s=>paint(s.key)); }
  //  담당 고르기 → 그 팀 칸만 고친 것으로 (처음 값과 같으면 고친 것에서 뺌)
  document.addEventListener('sy-who', e=>{ const d=e.detail.ds; if(d.owk==null || d.owt==null) return; const x=rows().flatMap(g=>g.L).find(r=>r.k===d.owk); if(!x) return;
    const L=names(e.detail.list), base=x.get(d.owt); ops=ops.filter(o=>!(o.k===d.owk && o.t===d.owt));
    if(L.slice().sort().join(',')!==base.slice().sort().join(',')) ops.push({k:d.owk, t:d.owt, L});
    paint(d.owt); dirty(); });
  //  머리줄 단추 (사람 둘 선 그림 + 「담당」 · 모양은 알림 단추와 같은 .sy-bell 자리 규칙 · css/menu.css 「담당 한눈에」)
  const btn = () => { const b=document.createElement('button'); b.type='button'; b.className='sy-ownbtn'; b.title='팀마다 담당을 한 번에 보고 바꾸기'; b.setAttribute('aria-label','담당 한눈에 보기');
    b.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" pointer-events="none"><circle cx="9" cy="8" r="3.2"/><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 4.9a3.2 3.2 0 0 1 0 6.2"/><path d="M18 13.8c1.8.7 3 2.6 3 5.2"/></svg><span>담당</span>';
    b.addEventListener('click', open); return b; };
  return Object.freeze({open, btn});
})();
