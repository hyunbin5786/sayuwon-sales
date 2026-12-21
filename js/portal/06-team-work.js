// ▣ js/portal/06-team-work.js — 첫 화면 「공통 업무」 옆 「개인업무」 단추: 팀장 · 관리자가 팀원마다 지금 들고 있는 할일을 한눈에 보는 창 · 고객 요청 사안 칸에 넣을 알림 (2026-12-18)
// 2026-12-18 운영팀 「개인업무는 공통 업무 옆 개인업무 버튼으로 · 각 개인이 어떤 할일을 하고 있는지 정리된 대시보드 · 드롭다운으로 골라 나열하지 않고 · 그 팀의 팀장만」
//  볼 수 있는 사람: 팀장(멤버관리 「직책」 팀장 — SY_TEAM.isLead)은 자기 팀(여럿이면 팀마다 나눠) · 관리자(SY_TEAM.admin)는 모든 팀 + 팀 없음 — 그 밖의 사람에게는 단추가 없음 (화면에서 가림 · 서버는 로그인만 확인)
//  내용: 대시보드 계산 결과(renderDash 의 all = dashRoute — 나의 할일과 같은 과업 · 단체 · 개인고객 · 개인 업무) 를 사람마다 묶음 · 마감 기간 단추와 상관없이 안 끝난 것 모두
//  줄을 누르면 그 과업이 등록된 곳(그 예약 · 통화 · 화면 — 헌법 여덟) · 등록된 곳이 없는 개인 업무(혼자 적은 것)는 누르지 못함
//  PW_REQ_CM · pwAll 은 js/portal/02-dash-tasks.js 맨 위에 (화면을 열자마자 사본으로 renderDash 가 돌 수 있어서)
function pwTeamH(){ if(typeof teamH!=='undefined' && teamH) return teamH; const it=(lastItems||[]).find(x=>x.id===OPS_TEAM_ID && !x.deleted); try{ return JSON.parse((it && it.history)||'null'); }catch(_){ return null; } }
//  [{id, name}] — 볼 수 있는 팀 · 관리자는 모든 팀(+ 팀 없음 id '')
function pwTeams(){ return SY_MGR.teams(pwTeamH()); }   // 규칙은 공통 한 곳 (js/common SY_MGR · 그 사람의 나의 할일 group.html?my=1&as= 도 같은 규칙 · 2026-12-19)
function pwBtn(){ if(!SY_MGR.on()) return '';   /* 2026-12-19 운영팀 「팀장과 관리자의 화면에서만」 */ return `<button type="button" class="cm-btn pw-btn" id="pwBtn" title="팀원마다 지금 들고 있는 할일">개인업무</button>`; }   // 2026-12-18 운영팀 「팀장이 아닌 사람이 누르면 팀장만 누를 수 있다고」: 단추는 모두에게 · 누르면 pwOpen 이 막고 알림
function pwPeople(){ const h=pwTeamH(), names=SY.noAdm((typeof dashData!=='undefined' && dashData && dashData.names)||[]).sort((a,b)=>a.localeCompare(b,'ko')), today=opsToday();
  const tm=new Date(today+'T00:00'); tm.setDate(tm.getDate()+1); const tomorrow=opsYmd(tm);
  //  반복 업무는 업무마다 한 줄 (2026-12-19 · 오른쪽 그 사람 과업과 같은 수): 오늘 할 날 → 안 한 지난 날 중 가장 이른 날 → 다음 날 (js/group/14-task-sim.js myAsPaint)
  const oneDay = L => { const g=L.filter(x=>x.t.day), byR=new Map(); g.forEach(x=>{ const k=x.r.rid||x.r.name; (byR.get(k)||byR.set(k, []).get(k)).push(x); });
    const keep=new Set([...byR.values()].map(a=>a.find(x=>x.due===today) || a.filter(x=>x.due<today).sort((p,q)=>p.due.localeCompare(q.due))[0] || a.sort((p,q)=>p.due.localeCompare(q.due))[0]));
    return L.filter(x=>!x.t.day || keep.has(x)); };
  const tasksOf = n => oneDay(pwAll.filter(r=>SY.names(r.owners||[r.owner]).includes(n)).flatMap(r=>(r.tasks||[]).map(t=>({r, t, due:t.due||''}))))
    .sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999') || String(a.r.name).localeCompare(String(b.r.name),'ko'));
  return pwTeams().map(T=>({T, people:names.filter(n=>{ const ids=SY_TEAM.of(h, n); return T.id ? ids.includes(T.id) : !ids.length; }).map(n=>{ const L=tasksOf(n);
    return {name:n, L, late:L.filter(x=>x.due && x.due<today).length, today:L.filter(x=>x.due===today).length, soon:L.filter(x=>x.due>today).length}; })})).filter(g=>g.T.id || g.people.length)
    .map(g=>({...g, today, tomorrow})); }
//  창 = 설정 창 공통 모듈(SY.settings · 헌법 열둘)의 사이드바 모양 (2026-12-18 운영팀 「더 리스트 방식으로 · 우리 설정처럼 · 한 사람을 누르면 그 사람에 대한 페이지 가득」):
//   왼쪽 맨 위 = 팀 고르기(드롭다운 · 팀이 둘 이상일 때 · 운영팀 같은 날) · 그 아래 = 「전체」 + 그 팀 사람 이름 + 지남(빨강) · 오늘(노랑) · 할일 수 (2026-12-19)
//   오른쪽 = 「전체」 표(사람 × 지남 · 오늘 · 구분 · 합계) · 사람을 고르면 그 사람의 나의 할일 그대로(2026-12-19 · 예전 한 줄 목록 · 지남 · 오늘 · 앞으로 단추 · 구분 고르기는 없앰 — 같은 과업 카드로 조정)
//   고른 팀 · 사람은 다시 열어도 그대로(이 화면을 연 동안)
//  「전체」 칸(구분) 순서 (2026-12-19 운영팀 「개인업무에서 보여지는 순서를 드래그로 · 기본 순서는 개인예약 · 단체예약 · 운영 그다음은 과업이 많은 순서 · 다만 개인이 움직이면 그대로」)
//   기본 = PW_CAT_FIRST 순 → 업무가 많은 순 → 이름 순 · 내가 끈 순서는 사람마다 공유 기록 한 줄(메뉴 별표 · 내 순서와 같은 방식 · js/menu.js FAV_ID):
//   id = pword + (이름|사번)의 짧은 해시 · 통화 구분 「개인업무순서」 · 수정 기록 칸 {ord:[구분 …], at} — 끈 순서에 없는 새 구분은 기본 규칙으로 그 뒤에 · 이 브라우저에도 기억(sy_pw_ord)
const PW_CAT_FIRST = ['개인예약', '단체예약', '운영'];
function pwOrdId(){ const u=SY.user()||{}; if(!u.name) return ''; const s=String(u.name)+'|'+String(u.emp||''); let a=0x811c9dc5, b=0x01000193;
  for(let i=0;i<s.length;i++){ const c=s.charCodeAt(i); a=Math.imul(a^c, 0x01000193)>>>0; b=Math.imul(b^c, 0x5bd1e995)>>>0; } return 'pword'+a.toString(36)+b.toString(36); }
function pwOrd(){ const id=pwOrdId(), norm = h => ({ord:Array.isArray(h && h.ord) ? h.ord.filter(x=>typeof x==='string') : [], at:String((h && h.at)||'')});
  const loc=norm((SY.readJSON('sy_pw_ord', {})||{})[id]), row=id && (typeof lastItems!=='undefined' ? lastItems||[] : []).find(x=>x && x.id===id && !x.deleted);
  let srv=null; try{ srv=row ? norm(JSON.parse(row.history||'{}')) : null; }catch(_){}
  return srv && srv.at>loc.at ? srv : loc; }
function pwOrdSave(ord){ const id=pwOrdId(); if(!id) return; const h={ord, at:new Date().toISOString()};
  try{ const all=SY.readJSON('sy_pw_ord', {})||{}; all[id]=h; SY.writeJSON('sy_pw_ord', all); }catch(_){}
  const u=SY.user()||{}, item={id, callType:'개인업무순서', saved:h.at, takenBy:u.name||'', owner:'', summary:'개인업무 칸 순서', history:JSON.stringify(h)};
  if(typeof lastItems!=='undefined' && lastItems) lastItems=[...lastItems.filter(x=>x.id!==id), item];
  SY.call({action:'put', item}).then(()=>{ try{ SY.live.post({t:'put', item}); }catch(_){} }).catch(er=>{ if(typeof cmToast==='function') cmToast('칸 순서를 저장하지 못했습니다: '+(er.code||er.message)); }); }
const pwCatCmp = ord => (a,b)=>{ const i=c=>{ const k=ord.indexOf(c); return k<0 ? 1e6 : k; }, f=c=>{ const k=PW_CAT_FIRST.indexOf(c); return k<0 ? 1e6 : k; };
  return i(a.c)-i(b.c) || f(a.c)-f(b.c) || b.L.length-a.L.length || a.c.localeCompare(b.c,'ko'); };
let pwOn = '', pwTeam = null;
function pwSections(){ const esc=SY.esc, G=pwPeople();
  if(pwTeam===null || !G.some(g=>g.T.id===pwTeam)){ const me=(getUser()||{}).name||'', h=pwTeamH(), M=h ? SY_TEAM.of(h, me) : []; pwTeam=((G.find(g=>M.includes(g.T.id))||G[0]||{}).T||{}).id||''; }
  const g=G.find(x=>x.T.id===pwTeam);
  const cat = r => r.kind==='단체' ? '단체예약' : r.kind==='개인' ? '개인예약' : r.list ? (SY_AUTO.catOfList(r.list) || r.list) : '개인 업무';
  const ctag = c => SY_AUTO.CATS.includes(c) ? SY_AUTO.tag(c) : c==='개인 업무' ? `<span class="pw-k">개인 업무</span>` : SY_AUTO.listTag(c);
  const bucket = x => x.due && x.due<g.today ? 'late' : x.due===g.today ? 'today' : 'soon';
  //  「전체」 = 구분 칸 보드 (2026-12-19 운영팀 「인원당 갯수 말고 구분별로 어떠한 업무가 누구에게 배정되었는지」 · 네 가지 모양 가운데 이것으로 · 예전 사람 × 개수 표를 바꿈)
  //   칸 = 구분(운영 · 개인예약 · AI · 단체예약 · 행정 … 지금 쓰는 그대로) · 빈 구분은 없음 · 칸 순서는 위 pwCatCmp(끌어서 바꿈) · 한 화면에 네 칸 · 더 많으면 옆으로 넘김(칸마다 위아래 스크롤)
  //   카드 = 업무 하나(같은 기록 · 같은 과업 · 같은 마감을 여러 사람이 들고 있으면 카드 하나에 담당 칩 여럿) · 지남 → 오늘 → 마감 순 · 카드 · 칩을 누르면 그 사람의 할일
  const board = () => { const rows=new Map();
    g.people.forEach(p=>p.L.forEach(x=>{ const k=[x.r.kind, x.r.rid||x.r.name, x.t.id||x.t.title||'', x.due].join('\u0001');
      const o=rows.get(k) || rows.set(k, {x, c:cat(x.r), who:[]}).get(k); if(!o.who.includes(p.name)) o.who.push(p.name); }));
    const R=[...rows.values()], dk = d => d||'9999', C=new Map();
    R.forEach(o=>{ (C.get(o.c)||C.set(o.c, []).get(o.c)).push(o); });
    const G2=[...C.entries()].map(([c, L])=>{ L.sort((a,b)=>dk(a.x.due).localeCompare(dk(b.x.due)) || String(a.x.r.name).localeCompare(String(b.x.r.name),'ko'));
      return {c, L, late:L.filter(o=>bucket(o.x)==='late').length, today:L.filter(o=>bucket(o.x)==='today').length, first:dk(L[0].x.due)}; })
      .sort(pwCatCmp(pwOrd().ord));   // 칸 순서 = 내가 끌어 둔 순서 → 기본(개인예약 · 단체예약 · 운영 → 업무가 많은 순) (2026-12-19)
    if(!G2.length) return `<p class="hint dempty">맡은 할일이 없습니다.</p>`;
    const dueCell = x => { const b=bucket(x); if(!x.due) return '<span class="pw-z">마감 없음</span>';
      const lab=typeof opsDateLabel==='function' ? opsDateLabel(x.due) : x.due;
      return b==='today' ? `<span class="pw-tdy">오늘</span>` : b==='late' ? `<span class="late">${esc(lab)}</span>` : esc(lab); };
    const chip = (n) => `<button type="button" class="pw-chip" data-pwgo="${esc(g.T.id+'|'+n)}" title="${esc(n)} 님의 할일 보기">${esc(n)}</button>`;
    const subOf = x => { const t0=String(x.t.title||'').trim(); return x.r.kind==='기타' && t0===opsRepeatLabel({}) ? '' : (t0 && t0!==x.r.name ? t0 : ''); };
    const what = x => `<b>${esc(x.r.name||'')}</b>${subOf(x) ? `<span class="pw-sub">${esc(subOf(x))}</span>` : ''}`;
    const nbs = pwNbs;
    return `<div class="pw-kan">` + G2.map(G=>`<section class="pw-kcol" data-pwcat="${esc(G.c)}"><h3 class="pw-cath">${SY.dragHandle('끌어서 칸 순서 바꾸기')}${ctag(G.c)}${nbs(G.late, G.today, G.L.length)}</h3><div class="pw-kcards">`
        + G.L.map(o=>`<div class="pw-kcard pw-${bucket(o.x)}" data-pwgo="${esc(g.T.id+'|'+o.who[0])}"><div class="pw-kdue">${dueCell(o.x)}</div><div class="pw-what">${what(o.x)}</div><div class="pw-kwho">${o.who.map(chip).join('')}</div></div>`).join('')
        + `</div></section>`).join('') + `</div>`; };
  const out=[], meta={};
  if(g){ if(!g.people.length) out.push({key:'t|'+g.T.id, label:'(멤버 없음)', html:`<p class="hint dempty">이 팀에 멤버가 없습니다.</p>`});
    else { const k=g.T.id+'|*'; out.push({key:k, label:'전체', html:board()}); meta[k]={n:g.people.reduce((s,p)=>s+p.L.length, 0), late:g.people.reduce((s,p)=>s+p.late, 0), today:g.people.reduce((s,p)=>s+p.today, 0)}; }
    //  사람 = 그 사람의 나의 할일(같은 과업 카드 · 같은 저장 — group.html?my=1&as=이름 · 아래 pwFrameShow) · 2026-12-19 운영팀 「관리자가 각 개인으로 로그인하지 않아도 그 사람의 과업을 모두 조정」
    g.people.forEach(p=>{ const key=g.T.id+'|'+p.name; meta[key]={n:p.L.length, late:p.late, today:p.today}; out.push({key, label:p.name, html:''}); }); }
  const sel = G.length>1 ? `<select class="sy-sel pw-tsel" id="pwTeamSel" aria-label="팀">${G.map(x=>`<option value="${esc(x.T.id)}"${x.T.id===pwTeam ? ' selected' : ''}>${esc(x.T.name)}</option>`).join('')}</select>` : (g ? `<div class="pw-tone">${esc(g.T.name)}</div>` : '');
  return {out, meta, sel}; }
//  숫자 이름표 = [지남 n 빨강][오늘 n 노랑][총 n] — 사람 목록 · 「전체」 칸 머리 같은 모양 (2026-12-22 운영팀 「숫자의 의미를 모르겠어 · 총 4 이렇게」 · 총 = 지남 · 오늘 마감을 포함한 안 끝난 할일 모두)
//   뜻은 창 제목 줄의 범례(PW_LEG)로 · 지남 · 오늘이 0 이면 그 이름표는 없음
function pwNbs(late, today, n){ return `<span class="pw-nbs">${late ? `<span class="pw-nb late" title="마감 지남 ${late}">${late}</span>` : ''}${today ? `<span class="pw-nb today" title="오늘 마감 ${today}">${today}</span>` : ''}<span class="pw-nb" title="전체 할일 ${n}">총 ${n}</span></span>`; }
const PW_LEG = `<div class="pw-leg" aria-label="숫자 뜻"><span class="pw-nb late">마감 지남</span><span class="pw-nb today">오늘 마감</span><span class="pw-nb">총 = 전체 할일</span></div>`;
//  다시 그려도 스크롤 자리 그대로 (2026-12-22 운영팀 「개인업무에서 스크롤을 하면 처음으로 돌아가곤 해」):
//   과업 계산(renderDash)이 돌 때마다 창을 다시 그림(pwRepaint) — 그때 왼쪽 목록 · 「전체」 칸들 · 칸 안 카드 목록을 새로 써서 스크롤이 맨 위로 갔음 → 그리기 전 자리를 재어 두고 그린 뒤 되돌림
function pwScrollKeep(){ const W=document.querySelector('#pwWin .sy-setwin'); if(!W) return ()=>{};
  const q=s=>W.querySelector(s), pos=el=>el ? [el.scrollTop, el.scrollLeft] : null, cols={};
  const at={nav:pos(q('.sy-setnav')), body:pos(q('.sy-setbody')), grid:pos(q('.sy-setgrid')), kan:pos(q('.pw-kan'))};
  W.querySelectorAll('.pw-kcol').forEach(c=>{ cols[c.dataset.pwcat]=pos(c.querySelector('.pw-kcards')); });
  const put=(el, p)=>{ if(el && p){ el.scrollTop=p[0]; el.scrollLeft=p[1]; } };
  return () => { put(q('.sy-setnav'), at.nav); put(q('.sy-setbody'), at.body); put(q('.sy-setgrid'), at.grid); put(q('.pw-kan'), at.kan);
    W.querySelectorAll('.pw-kcol').forEach(c=>put(c.querySelector('.pw-kcards'), cols[c.dataset.pwcat])); }; }
function pwPaint(keep){ const back = keep ? pwScrollKeep() : null, {out, meta, sel}=pwSections();
  const S=SY.settings({id:'pwWin', title:'개인업무', top:PW_LEG, sections: out.length ? out : [{key:'none', label:'개인업무', html:`<p class="hint dempty">볼 수 있는 팀이 없습니다.</p>`}], active: pwOn && out.some(x=>x.key===pwOn) ? pwOn : undefined, onShow:k=>{ pwOn=k; const R=document.getElementById('pwWin'); if(R && R._setApi) pwFrameShow(R._setApi, k); }});
  S.root.classList.add('pw-set');
  { const K=S.win.querySelector('.pw-kan'); if(K) SY.sortable(K, {item:'.pw-kcol', handle:'.pw-cath', onEnd:cols=>pwOrdSave(cols.map(c=>c.dataset.pwcat))}); }   // 「전체」 칸 순서 끌기 (헌법 스물셋 · 제목 줄이 손잡이)
  const nav=S.win.querySelector('.sy-setnav'); let top=nav.querySelector('.pw-navtop'); if(!top){ top=document.createElement('div'); top.className='pw-navtop'; } top.innerHTML=sel; nav.prepend(top);
  //  메뉴바 개수 (2026-12-19 운영팀 「지남과 오늘을 나누어서 · 지남은 빨간 배경 · 오늘 마감은 노란 배경」): [지남 n 빨강][오늘 n 노랑][할일 n] — 0 인 지남 · 오늘은 보이지 않음
  S.win.querySelectorAll('.sy-setnav > [data-setgo]').forEach(b=>{ const m=meta[b.dataset.setgo]; if(!m) return;
    b.insertAdjacentHTML('beforeend', pwNbs(m.late, m.today, m.n)); });
  pwOn = S.win.dataset.setOn || pwOn; pwFrameShow(S, pwOn, keep); if(back) back(); return S; }
//  사람을 고르면 오른쪽 = 그 사람의 나의 할일(iframe 하나를 창에 두고 사람만 바꿈 · 창 내용을 다시 그려도 iframe 은 그대로라 적던 것이 날아가지 않음)
//   그 안에서 체크 · 세부 과업 · 마감 · 반복 · 메모 · 이름 · 삭제(직접 넣은 업무만) · 담당 바꾸기 — 저장은 나의 할일과 같은 길 · 누가 고쳤는지는 고친 사람 이름으로(actName)
let pwFrame=null;
function pwFrameShow(S, key, keep){ const W=S.win, grid=W.querySelector('.sy-setgrid'); if(!grid) return;
  const k=String(key||''), i=k.indexOf('|'), name = i>=0 ? k.slice(i+1) : '', person = !!name && name!=='*' && !/^t\|/.test(k) && k!=='none';
  if(!keep){ const nav=W.querySelector('.sy-setnav'), on=nav && nav.querySelector('[data-setgo].on'); if(on && nav.scrollWidth>nav.clientWidth) nav.scrollLeft=Math.max(0, on.offsetLeft-(nav.clientWidth-on.offsetWidth)/2); }   // 휴대폰: 이름표 줄에서 고른 사람이 보이게 (2026-12-19)
  W.classList.toggle('pw-person', person); if(!person) return;
  if(!pwFrame || !grid.contains(pwFrame)){ pwFrame=document.createElement('div'); pwFrame.className='pw-fwrap'; pwFrame.innerHTML='<iframe title="그 사람의 할일" data-notip></iframe>'; grid.appendChild(pwFrame); }
  const fr=pwFrame.querySelector('iframe'); if(fr.dataset.as!==name){ fr.dataset.as=name; fr.title=name+' 님의 할일'; fr.src='group.html?my=1&embed=1&as='+encodeURIComponent(name)+'&t='+Date.now(); } }
//  그 안에서 과업 줄을 누르면 그 화면으로 (나의 할일 창과 같은 모양의 주소만 · js/menu.js) · 닫기 요청은 무시(창은 바깥 ×)
window.addEventListener('message', e=>{ const fr=pwFrame && pwFrame.querySelector('iframe'); if(!fr || e.source!==fr.contentWindow || !e.data || e.data.type!=='sy-my') return;
  if(e.data.ev==='go' && /^(?:[a-z][a-z0-9-]*\.html|document\/)(?:[?#].*)?$/.test(e.data.url||'')){ const R=document.getElementById('pwWin'); if(R) R.hidden=true; location.href=e.data.url; } });
function pwOpen(){ if(!pwTeams().length) return; pwPaint().open(); }   // 2026-12-19 단추가 팀장 · 관리자에게만 보이므로 「팀장만」 알림은 없앰
function pwRepaint(){ if(document.documentElement.classList.contains('sy-sorting')) return; const R=document.getElementById('pwWin'); if(R && !R.hidden){ if(!pwTeams().length){ R.hidden=true; return; } pwPaint(1); } }
document.addEventListener('click', e=>{ if(e.target.closest && e.target.closest('#pwBtn')) pwOpen(); });
//  ☰ 메뉴 「개인 업무 보기」 · 다른 화면에서 index.html#pw 로 오면 창을 엶 (2026-12-19) — 팀 · 멤버 자료가 올 때까지 잠깐 기다림
window.syPwOpen = () => pwOpen();
document.addEventListener('sy-teams', ()=>{ if(typeof renderDash==='function') renderDash(); });   // 팀장 · 관리자인지 알게 되면 「개인업무」 단추를 다시 (2026-12-19)
(function pwHash(){ if(location.hash!=='#pw') return; let n=0; const t=setInterval(()=>{ n++; if(pwTeams().length && typeof dashData!=='undefined' && dashData){ clearInterval(t); history.replaceState(null,'',location.pathname+location.search); pwOpen(); } else if(n>40){ clearInterval(t); history.replaceState(null,'',location.pathname+location.search); } }, 250); })();
window.addEventListener('hashchange', ()=>{ if(location.hash==='#pw'){ history.replaceState(null,'',location.pathname+location.search); pwOpen(); } });
document.addEventListener('change', e=>{ if(e.target.id==='pwTeamSel'){ pwTeam=e.target.value; pwOn=''; pwPaint(); } });
document.addEventListener('click', e=>{ const t=e.target.closest && e.target.closest('#pwWin [data-pwgo]'); if(!t) return; pwOn=t.dataset.pwgo; pwPaint(); });   // 「전체」 표의 이름 · 숫자 → 그 사람의 나의 할일
// 고객 요청 사안의 담당 고르기 (2026-12-18 · js/portal/04-notice-workers.js reqWho · 모든 종류): 담당이 다른 기록에 있는 종류(SY_REQ.via)는 그 기록을 고침 · 그 밖은 담당이 아직 없으면 공통 업무 배정과 같은 창(마감 · js/commonmgr.js cmwAsk) → 그 사람의 개인 업무
//  이미 맡은 사람이 있으면 그 개인 업무의 담당만 바꿈(마감 · 메모 그대로 · 기록에 남김) · 모두 빼면 배정을 되돌림(cmUnassign — 개인 업무는 삭제 표시) · 줄은 어느 경우에도 고객 요청 사안에 남음
document.addEventListener('sy-who', async e=>{ const ds=(e.detail||{}).ds||{}; if(ds.reqwho==null) return;
  const to=SY.names(e.detail.list), keys=(()=>{ try{ return JSON.parse(ds.keys||'[]'); }catch(_){ return []; } })(), cur=(()=>{ try{ return JSON.parse(ds.cur||'[]'); }catch(_){ return []; } })();
  if(to.join(',')===cur.join(',')) return;
  const V=SY_REQ.via(ds.reqwho);   // 담당이 다른 기록에 있는 종류(단체예약 신청 = 그 예약의 영업 담당) — 그 기록을 바로 고침 · 배정 창 · 개인 업무 없음 (js/common/15-req-owner.js)
  if(V){ try{ const it=await V.set(lastItems, keys, to); if(it && it.id) lastItems=[...lastItems.filter(x=>x.id!==it.id), it]; cmToast(`${V.what||'담당'}을 ${to.join(', ')} 님으로 정했습니다.`); dashSoon(200); }
    catch(er){ cmToast(`${V.what||'담당'}을 정하지 못했습니다: `+(er.code||er.message)); renderDash(); } return; }
  const T=ds.task && (lastItems||[]).find(x=>x.id===ds.task && !x.deleted);
  if(!T){ if(to.length) cmwAsk({...ds, cmwho:ds.reqwho}, to); return; }
  const me=(SY.user()||{}).name||'', at=new Date().toISOString();
  try{
    if(!to.length){ await cmUnassign({id:ds.reqwho, keys, what:ds.name||'', task:T.id, to:cur.join(', ')}); cmToast('담당을 뺐습니다.'); return; }
    const j=opsParse(T)||{kind:'task', log:[]}, d=SY.setOwners({...(j.d||{})}, to);
    const item={...T, owner:d.owner, history:JSON.stringify({...j, kind:'task', d, log:[...(j.log||[]), {at, by:me, what:`담당 바꿈 ${cur.join(', ')} → ${to.join(', ')} (고객 요청 사안)`}].slice(-60)})};
    await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item});
    lastItems=[...lastItems.filter(x=>x.id!==T.id), item];
    await cmPut(CM_ID, CM_TYPE, h=>{ const o=(h.done||{})[ds.reqwho]; if(!o || !keys.some(k=>o[k] && o[k].to)) return null; h.done={...h.done}; h.done[ds.reqwho]={...o}; keys.forEach(k=>{ if(o[k] && o[k].to) h.done[ds.reqwho][k]={...o[k], to:to.join(', ')}; }); return h; }, `담당 바꿈 ${ds.name||''} → ${to.join(', ')}`.slice(0,80)).catch(()=>{});
    if(ds.reqwho==='cancel') await cmCxOwner(keys, to.join(', ')).catch(()=>{});   // 취소 요청 화면의 담당자도 (2026-12-18)
    cmToast(`${to.join(', ')} 님으로 바꿨습니다.`); dashSoon(200);
  }catch(er){ cmToast('담당을 바꾸지 못했습니다: '+(er.code||er.message)); renderDash(); } });
// 고객 요청 사안 「단체예약 신청」 줄을 처음 누르면 영업 담당 묻기 (2026-12-19 운영팀 「처음 누른 사람이 있으면 영업 담당자를 누구로 할까요를 선택하는 창 · 누른 사람 이름을 우선 · 드롭다운으로 변경」)
//  그 예약에 영업 담당이 없을 때만 · 처음 값 = 누른 사람(관리자 계정이면 빈 값) · 후보 = 단체고객 응대를 볼 수 있는 팀(SY.teamPick · 관리자 계정 빠짐) · 「확인」 = 그 예약의 영업 담당으로 저장(SY_REQ.via('gapply').set) → 그 예약을 엶
//  담당이 정해지면 그 줄은 고객 요청 사안에서 빠짐(js/portal/02-dash-tasks.js gapply) · × · Esc · 바깥 = 닫기(열지 않음) · Ctrl · Shift 로 누르면(새 창) 묻지 않음
let gaPick=null;
function gaClose(){ const M=document.getElementById('gaModal'); if(M){ M.hidden=true; M.innerHTML=''; } gaPick=null; }
function gaAsk(keys, href, name){ const me=(SY.user()||{}).name||'', def=SY.noAdm([me]).length ? me : '', N=(typeof dashData!=='undefined' && dashData && dashData.names)||[], T=SY.teamPick(N, def, 'group.html');
  gaPick={keys, href};
  let M=document.getElementById('gaModal'); if(!M){ M=document.createElement('div'); M.id='gaModal'; M.className='cm-modal'; document.body.appendChild(M); }
  M.innerHTML = `<div class="cm-panel cmx-panel ga-panel" role="dialog" aria-modal="true" aria-labelledby="gaT" tabindex="-1"><h2 id="gaT">영업 담당자를 누구로 할까요?</h2><button type="button" class="win-x" data-gano title="닫기 (Esc)" aria-label="닫기">×</button>`
    + `<p class="cmx-what"><b>${SY.esc(name||'')}</b></p>`
    + `<div class="cal-f"><span class="cal-fl">영업 담당</span><select class="sy-sel" id="gaSel" aria-label="영업 담당"><option value="">담당 고르기</option>${T.names.map(n=>`<option value="${SY.esc(n)}"${n===def ? ' selected' : ''}>${SY.esc(n)}</option>`).join('')}${T.more}</select></div>`
    + `<p class="err" id="gaErr"></p><div class="cm-btns win-top"><button type="button" class="btn primary" id="gaOk">확인</button></div></div>`;
  M.hidden=false; M.querySelector('#gaSel').focus(); }
document.addEventListener('click', e=>{ if(e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const a=e.target.closest && e.target.closest('.dreq li.cmx > a[href]'); if(!a) return;
  const ck=a.parentElement.querySelector('input[data-cmx="gapply"]'); if(!ck) return;
  let keys=[]; try{ keys=JSON.parse(ck.dataset.keys||'[]'); }catch(_){}
  if(SY_REQ.owners(lastItems, 'gapply', keys).length) return;   // 이미 담당이 있으면 바로 엶
  e.preventDefault(); gaAsk(keys, a.getAttribute('href'), ck.dataset.name||''); });
document.addEventListener('keydown', e=>{ const M=document.getElementById('gaModal'); if(e.key==='Escape' && M && !M.hidden){ e.preventDefault(); gaClose(); } });
document.addEventListener('click', async e=>{ const M=document.getElementById('gaModal'); if(!M || M.hidden || !M.contains(e.target)) return;
  if(e.target===M || e.target.closest('[data-gano]')){ gaClose(); return; }
  const ok=e.target.closest('#gaOk'); if(!ok || !gaPick) return; const P=gaPick, sel=M.querySelector('#gaSel'), err=M.querySelector('#gaErr'), to=sel.value && sel.value!=='__allteam' ? sel.value : '';
  err.textContent=''; if(!to){ err.textContent='영업 담당을 골라 주세요.'; sel.focus(); return; }
  ok.disabled=true;
  try{ const it=await SY_REQ.via('gapply').set(lastItems, P.keys, [to]); if(it && it.id) lastItems=[...lastItems.filter(x=>x.id!==it.id), it];
    gaClose(); location.href=P.href; }
  catch(er){ ok.disabled=false; err.textContent=er.code==='bad_key' ? SY.authFail() : '정하지 못했습니다: '+(er.code||er.message); } });
