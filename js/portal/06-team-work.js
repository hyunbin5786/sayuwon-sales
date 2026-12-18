// ▣ js/portal/06-team-work.js — 첫 화면 「공통 업무」 옆 「개인업무」 단추: 팀장 · 관리자가 팀원마다 지금 들고 있는 할일을 한눈에 보는 창 · 고객 요청사안 칸에 넣을 알림 (2026-12-18)
// 2026-12-18 운영팀 「개인업무는 공통 업무 옆 개인업무 버튼으로 · 각 개인이 어떤 할일을 하고 있는지 정리된 대시보드 · 드롭다운으로 골라 나열하지 않고 · 그 팀의 팀장만」
//  볼 수 있는 사람: 팀장(멤버관리 「직책」 팀장 — SY_TEAM.isLead)은 자기 팀(여럿이면 팀마다 나눠) · 관리자(SY_TEAM.admin)는 모든 팀 + 팀 없음 — 그 밖의 사람에게는 단추가 없음 (화면에서 가림 · 서버는 로그인만 확인)
//  내용: 대시보드 계산 결과(renderDash 의 all = dashRoute — 나의 할일과 같은 과업 · 단체 · 개인고객 · 개인 업무) 를 사람마다 묶음 · 마감 기간 단추와 상관없이 안 끝난 것 모두
//  줄을 누르면 그 과업이 등록된 곳(그 예약 · 통화 · 화면 — 헌법 여덟) · 등록된 곳이 없는 개인 업무(혼자 적은 것)는 누르지 못함
//  PW_REQ_CM · pwAll 은 js/portal/02-dash-tasks.js 맨 위에 (화면을 열자마자 사본으로 renderDash 가 돌 수 있어서)
function pwTeamH(){ if(typeof teamH!=='undefined' && teamH) return teamH; const it=(lastItems||[]).find(x=>x.id===OPS_TEAM_ID && !x.deleted); try{ return JSON.parse((it && it.history)||'null'); }catch(_){ return null; } }
//  [{id, name}] — 볼 수 있는 팀 · 관리자는 모든 팀(+ 팀 없음 id '')
function pwTeams(){ const me=(getUser()||{}).name||'', h=pwTeamH(); if(!me || !h) return [];
  const T=SY_TEAM.list(h);
  if(SY_TEAM.admin()) return [...T.map(t=>({id:t.id, name:t.name})), {id:'', name:'팀 없음'}];
  if(!SY_TEAM.isLead(h, me)) return [];
  const M=SY_TEAM.of(h, me); return T.filter(t=>M.includes(t.id) || t.lead===me).map(t=>({id:t.id, name:t.name})); }
function pwBtn(){ return `<button type="button" class="cm-btn pw-btn" id="pwBtn" title="팀원마다 지금 들고 있는 할일 (팀장만)">개인업무</button>`; }   // 2026-12-18 운영팀 「팀장이 아닌 사람이 누르면 팀장만 누를 수 있다고」: 단추는 모두에게 · 누르면 pwOpen 이 막고 알림
function pwPeople(){ const h=pwTeamH(), names=SY.noAdm((typeof dashData!=='undefined' && dashData && dashData.names)||[]).sort((a,b)=>a.localeCompare(b,'ko')), today=opsToday();
  const tm=new Date(today+'T00:00'); tm.setDate(tm.getDate()+1); const tomorrow=opsYmd(tm);
  const tasksOf = n => pwAll.filter(r=>SY.names(r.owners||[r.owner]).includes(n)).flatMap(r=>(r.tasks||[]).map(t=>({r, t, due:t.due||''})))
    .sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999') || String(a.r.name).localeCompare(String(b.r.name),'ko'));
  return pwTeams().map(T=>({T, people:names.filter(n=>{ const ids=SY_TEAM.of(h, n); return T.id ? ids.includes(T.id) : !ids.length; }).map(n=>{ const L=tasksOf(n);
    return {name:n, L, late:L.filter(x=>x.due && x.due<today).length, today:L.filter(x=>x.due===today).length, soon:L.filter(x=>x.due>today).length}; })})).filter(g=>g.T.id || g.people.length)
    .map(g=>({...g, today, tomorrow})); }
//  창 = 설정 창 공통 모듈(SY.settings · 헌법 열둘)의 사이드바 모양 (2026-12-18 운영팀 「더 리스트 방식으로 · 우리 설정처럼 · 한 사람을 누르면 그 사람에 대한 페이지 가득」):
//   왼쪽 맨 위 = 팀 고르기(드롭다운 · 팀이 둘 이상일 때 · 운영팀 같은 날) · 그 아래 = 그 팀 사람 이름 + 할일 수(지난 것이 있으면 빨강) · 오른쪽 = 고른 사람의 지남 · 오늘 · 앞으로 수와 할일
//   할일은 예약 · 통화 · 업무 하나마다 한 묶음(첫 화면 「단체 고객 응대」 칸처럼 이름 아래 「마감 · 할 일」 줄 · 운영팀 같은 날) · 묶음은 가장 이른 마감 순
//   고른 팀 · 사람은 다시 열어도 그대로(이 화면을 연 동안)
let pwOn = '', pwTeam = null;
function pwSections(){ const esc=SY.esc, G=pwPeople();
  if(pwTeam===null || !G.some(g=>g.T.id===pwTeam)){ const me=(getUser()||{}).name||'', h=pwTeamH(), M=h ? SY_TEAM.of(h, me) : []; pwTeam=((G.find(g=>M.includes(g.T.id))||G[0]||{}).T||{}).id||''; }
  const g=G.find(x=>x.T.id===pwTeam);
  const dl = d => !d ? '' : d<g.today ? `<span class="late">지남 ${esc(opsDateLabel(d))}</span>` : d===g.today ? '오늘' : d===g.tomorrow ? '내일' : esc(opsDateLabel(d));
  const tag = r => r.kind==='단체' ? SY_AUTO.tag('단체예약') : r.kind==='개인' ? SY_AUTO.tag('개인예약') : (SY_AUTO.listTag(r.list) || `<span class="pw-k">${r.gsrc ? esc(r.gsrc) : r.acc ? '사고' : '개인 업무'}</span>`);
  const block = L => { const r=L[0].r, href=r.href && r.href!=='#mypop' ? r.href : '', A=href ? `a class="pw-r" href="${esc(href)}"` : 'div class="pw-r dnolink"';
    return `<li><${A}><span class="pw-rh">${tag(r)}<b>${esc(r.name)}</b></span>${L.map(x=>`<span class="pw-t">${dl(x.due)}${x.t.title && !(r.kind==='기타' && !/^세부 과업/.test(x.t.title)) ? ` · ${esc(x.t.title)}` : ''}</span>`).join('')}</${href?'a':'div'}></li>`; };
  const page = p => { const by=new Map(); p.L.forEach(x=>{ const k=x.r.kind+'|'+(x.r.rid||x.r.name)+'|'+(x.r.href||''); if(!by.has(k)) by.set(k, []); by.get(k).push(x); });
    return `<div class="pw-st"><span class="pw-s${p.late ? ' late' : ''}">지남 <b>${p.late}</b></span><span class="pw-s">오늘 <b>${p.today}</b></span><span class="pw-s">앞으로 <b>${p.soon}</b></span><span class="pw-s">전체 <b>${p.L.length}</b></span></div>`
      + (p.L.length ? `<ul class="pw-list">${[...by.values()].map(block).join('')}</ul>` : `<p class="hint dempty">할일이 없습니다.</p>`); };
  const out=[], meta={};
  if(g){ if(!g.people.length) out.push({key:'t|'+g.T.id, label:'(멤버 없음)', html:`<p class="hint dempty">이 팀에 멤버가 없습니다.</p>`});
    g.people.forEach(p=>{ const key=g.T.id+'|'+p.name; meta[key]={n:p.L.length, late:p.late}; out.push({key, label:p.name, html:page(p)}); }); }
  const sel = G.length>1 ? `<select class="sy-sel pw-tsel" id="pwTeamSel" aria-label="팀">${G.map(x=>`<option value="${esc(x.T.id)}"${x.T.id===pwTeam ? ' selected' : ''}>${esc(x.T.name)}</option>`).join('')}</select>` : (g ? `<div class="pw-tone">${esc(g.T.name)}</div>` : '');
  return {out, meta, sel}; }
function pwPaint(){ const {out, meta, sel}=pwSections();
  const S=SY.settings({id:'pwWin', title:'개인업무', sections: out.length ? out : [{key:'none', label:'개인업무', html:`<p class="hint dempty">볼 수 있는 팀이 없습니다.</p>`}], active: pwOn && out.some(x=>x.key===pwOn) ? pwOn : undefined, onShow:k=>{ pwOn=k; }});
  S.root.classList.add('pw-set');
  const nav=S.win.querySelector('.sy-setnav'); let top=nav.querySelector('.pw-navtop'); if(!top){ top=document.createElement('div'); top.className='pw-navtop'; } top.innerHTML=sel; nav.prepend(top);
  S.win.querySelectorAll('.sy-setnav > [data-setgo]').forEach(b=>{ const m=meta[b.dataset.setgo]; if(m) b.insertAdjacentHTML('beforeend', `<span class="pw-nb${m.late ? ' late' : ''}" title="${m.late ? `지남 ${m.late} · ` : ''}할일 ${m.n}">${m.n}</span>`); });
  pwOn = S.win.dataset.setOn || pwOn; return S; }
function pwOpen(){ if(!pwTeams().length){ cmToast('개인업무는 팀장만 볼 수 있습니다.'); return; } pwPaint().open(); }
function pwRepaint(){ const R=document.getElementById('pwWin'); if(R && !R.hidden){ if(!pwTeams().length){ R.hidden=true; return; } pwPaint(); } }
document.addEventListener('click', e=>{ if(e.target.closest && e.target.closest('#pwBtn')) pwOpen(); });
document.addEventListener('change', e=>{ if(e.target.id==='pwTeamSel'){ pwTeam=e.target.value; pwOn=''; pwPaint(); } });
