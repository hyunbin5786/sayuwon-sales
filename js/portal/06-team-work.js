// ▣ js/portal/06-team-work.js — 첫 화면 「공통 업무」 옆 「개인업무」 단추: 팀장 · 관리자가 팀원마다 지금 들고 있는 할일을 한눈에 보는 창 · 고객 요청 사안 칸에 넣을 알림 (2026-12-18)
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
let pwOn = '', pwTeam = null, pwF = '', pwC = '';
function pwSections(){ const esc=SY.esc, G=pwPeople();
  if(pwTeam===null || !G.some(g=>g.T.id===pwTeam)){ const me=(getUser()||{}).name||'', h=pwTeamH(), M=h ? SY_TEAM.of(h, me) : []; pwTeam=((G.find(g=>M.includes(g.T.id))||G[0]||{}).T||{}).id||''; }
  const g=G.find(x=>x.T.id===pwTeam);
  const dl = d => !d ? '' : d<g.today ? `<span class="late">지남 ${esc(opsDateLabel(d))}</span>` : d===g.today ? '오늘' : d===g.tomorrow ? '내일' : esc(opsDateLabel(d));
  const tag = r => r.kind==='단체' ? SY_AUTO.tag('단체예약') : r.kind==='개인' ? SY_AUTO.tag('개인예약') : (SY_AUTO.listTag(r.list) || `<span class="pw-k">${r.gsrc ? esc(r.gsrc) : r.acc ? '사고' : '개인 업무'}</span>`);
  //  2026-12-18 운영팀 「과업 내용은 최대한 한 줄로 · 체크 박스로 그 과업을 없앨 수 있게 · 지남 · 오늘 · 앞으로 · 전체를 필터링 단추로」:
  //   과업 하나 = 한 줄 [체크][구분][이름][할 일][마감] · 같은 예약 · 통화 · 업무의 줄은 구분 · 이름 칸을 하나로 합침(첫 화면 「단체 고객 응대」처럼 한 묶음)
  //   체크 = 그 과업을 완료로(단체 · 개인고객 = 오늘까지 칸의 체크와 같은 처리 dashCheck · 개인 업무 = 그날 완료 pwEtcDone) · 위 네 칸 = 필터(pwF)
  //   (같은 날 더) 「전체 칸은 필요 없고 · 구분별로 과업이 몇 개인지 · 구분별로 드롭다운으로 골라 보게 · 개인업무에 「전체」를 만들어 구분별로 누가 얼마나 맡고 있는지 한 번에」:
  //    위 칸 = 지남 · 오늘 · 앞으로(누르면 그것만 · 다시 누르면 풂 · pwF) · 그 옆 구분 드롭다운(pwC · 「모든 구분」 + 구분마다 수) · 구분 이름표마다 수
  //    사이드바 맨 위 「전체」 = 팀 표(사람 × 구분 · 지남 · 합계) — 숫자를 누르면 그 사람 · 그 구분으로
  const cat = r => r.kind==='단체' ? '단체예약' : r.kind==='개인' ? '개인예약' : r.list ? (SY_AUTO.catOfList(r.list) || r.list) : '개인 업무';
  const ctag = c => SY_AUTO.CATS.includes(c) ? SY_AUTO.tag(c) : c==='개인 업무' ? `<span class="pw-k">개인 업무</span>` : SY_AUTO.listTag(c);
  const bucket = x => x.due && x.due<g.today ? 'late' : x.due===g.today ? 'today' : 'soon';
  const block = L => { const r=L[0].r, href=r.href && r.href!=='#mypop' ? r.href : '', go = (cls, html, st) => href ? `<a class="${cls}"${st||''} href="${esc(href)}">${html}</a>` : `<span class="${cls}"${st||''}>${html}</span>`;
    const etcRep = x => r.kind==='기타' && !/^세부 과업/.test(x.t.title||'');
    return `<li class="pw-rec" style="--n:${L.length}"><span class="pw-tg">${ctag(cat(r))}</span>${go('pw-nm', `<b>${esc(r.name)}</b>`)}`
      + L.map((x, i)=>{ const st=` style="--r:${i+1}"`;
        return `<label class="pw-ck"${st} title="체크하면 완료"><input type="checkbox" data-pwck="${esc([r.kind, r.rid||'', x.t.id||'', x.t.day||x.due||''].join('|'))}" aria-label="${esc(r.name)} ${esc(x.t.title||'')} 완료"></label>`
          + go('pw-tt', esc(etcRep(x) ? '' : (x.t.title||'')), st) + `<span class="pw-d"${st}>${dl(x.due)}</span>`; }).join('') + `</li>`; };
  const FL = [['late','지남'],['today','오늘'],['soon','앞으로']];
  const catsOf = L => { const m=new Map(); L.forEach(x=>{ const c=cat(x.r); m.set(c, (m.get(c)||0)+1); }); return [...m.entries()].sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0],'ko')); };
  const page = p => { const C=catsOf(p.L), inC = pwC && C.some(c=>c[0]===pwC) ? pwC : '', LC = inC ? p.L.filter(x=>cat(x.r)===inC) : p.L;
    const n={late:0, today:0, soon:0}; LC.forEach(x=>n[bucket(x)]++); const L = pwF ? LC.filter(x=>bucket(x)===pwF) : LC;
    const by=new Map(); L.forEach(x=>{ const k=x.r.kind+'|'+(x.r.rid||x.r.name)+'|'+(x.r.href||''); if(!by.has(k)) by.set(k, []); by.get(k).push(x); });
    return `<div class="pw-st" role="group" aria-label="마감으로 고르기">${FL.map(([k, t])=>`<button type="button" class="pw-s${k==='late' && n.late ? ' late' : ''}" data-pwf="${k}" aria-pressed="${pwF===k}">${t} <b>${n[k]}</b></button>`).join('')}</div>`
      + `<div class="pw-cbar"><select class="sy-sel pw-csel" data-pwcsel aria-label="구분"><option value="">모든 구분 ${p.L.length}</option>${C.map(([c, k])=>`<option value="${esc(c)}"${c===inC ? ' selected' : ''}>${esc(c)} ${k}</option>`).join('')}</select>`
      + `<span class="pw-cats">${C.map(([c, k])=>`<button type="button" class="pw-cat${c===inC ? ' on' : ''}" data-pwcat="${esc(c)}" title="${esc(c)}만 보기">${ctag(c)}<b>${k}</b></button>`).join('')}</span></div>`
      + (L.length ? `<ul class="pw-list">${[...by.values()].map(block).join('')}</ul>` : `<p class="hint dempty">${p.L.length ? '고른 할일이 없습니다.' : '할일이 없습니다.'}</p>`); };
  const total = () => { const all=g.people.flatMap(p=>p.L), C=catsOf(all).map(c=>c[0]);
    const cell = (p, c, n) => n ? `<button type="button" class="pw-go" data-pwgo="${esc(g.T.id+'|'+p.name)}" data-pwcat="${esc(c)}">${n}</button>` : '<span class="pw-z">0</span>';
    return `<div class="tw pw-tw"><table class="pw-tbl"><thead><tr><th>이름</th><th>지남</th>${C.map(c=>`<th>${ctag(c)}</th>`).join('')}<th>합계</th></tr></thead><tbody>`
      + g.people.map(p=>`<tr><th><button type="button" class="pw-go pw-gon" data-pwgo="${esc(g.T.id+'|'+p.name)}" data-pwcat="">${esc(p.name)}</button></th><td${p.late ? ' class="late"' : ''}>${p.late || '<span class="pw-z">0</span>'}</td>${C.map(c=>`<td>${cell(p, c, p.L.filter(x=>cat(x.r)===c).length)}</td>`).join('')}<td><b>${p.L.length}</b></td></tr>`).join('')
      + `</tbody><tfoot><tr><th>합계</th><td${all.some(x=>bucket(x)==='late') ? ' class="late"' : ''}>${all.filter(x=>bucket(x)==='late').length}</td>${C.map(c=>`<td>${all.filter(x=>cat(x.r)===c).length}</td>`).join('')}<td><b>${all.length}</b></td></tr></tfoot></table></div>`; };
  const out=[], meta={};
  if(g){ if(!g.people.length) out.push({key:'t|'+g.T.id, label:'(멤버 없음)', html:`<p class="hint dempty">이 팀에 멤버가 없습니다.</p>`});
    else { const k=g.T.id+'|*'; out.push({key:k, label:'전체', html:total()}); meta[k]={n:g.people.reduce((s,p)=>s+p.L.length, 0), late:g.people.reduce((s,p)=>s+p.late, 0)}; }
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
document.addEventListener('change', e=>{ if(e.target.id==='pwTeamSel'){ pwTeam=e.target.value; pwOn=''; pwC=''; pwF=''; pwPaint(); } });
document.addEventListener('click', e=>{ const t=e.target.closest && e.target.closest('#pwWin [data-pwf], #pwWin [data-pwcat], #pwWin [data-pwgo]'); if(!t) return;
  if(t.dataset.pwf){ pwF = pwF===t.dataset.pwf ? '' : t.dataset.pwf; pwPaint(); return; }   // 다시 누르면 풂
  if(t.dataset.pwgo){ pwOn=t.dataset.pwgo; pwC=t.dataset.pwcat||''; pwF=''; pwPaint(); return; }   // 「전체」 표의 이름 · 숫자 → 그 사람(· 그 구분)
  pwC = pwC===t.dataset.pwcat ? '' : t.dataset.pwcat; pwPaint(); });
document.addEventListener('change', e=>{ if(e.target.matches && e.target.matches('#pwWin [data-pwcsel]')){ pwC=e.target.value; pwPaint(); } });
//  체크 = 완료 (2026-12-18): 단체 · 개인고객은 첫 화면 「오늘까지」 체크와 같은 길(dashCheck — 전산 내역을 넣어야 끝나는 과업은 그 예약을 엶) · 개인 업무는 그 업무의 그날을 완료(누가 · 언제를 업무 기록에)
async function pwEtcDone(rid, day){ const r=(lastItems||[]).find(x=>x.id===rid && !x.deleted), j=r && opsParse(r); if(!j || !j.d) throw new Error('업무를 찾지 못했습니다');
  const me=(SY.user()||{}).name||'', now=new Date().toISOString(), d={...j.d, done:{...(j.d.done||{}), [day]:{at:now, by:me}}};
  if(d.repeat==='later'){ d.repeat='none'; d.due=day; }
  const item={...r, history:JSON.stringify({...j, kind:'task', d, log:[...(j.log||[]), {at:now, by:me, what:`${day} 완료 (개인업무 · ${me})`}].slice(-60)})};
  await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item}); }
document.addEventListener('change', async e=>{ const c=e.target.closest && e.target.closest('#pwWin [data-pwck]'); if(!c || !c.checked) return;
  const [kind, rid, tid, day]=c.dataset.pwck.split('|'), row=c.closest('.pw-rec');
  if(kind==='기타'){ c.disabled=true; try{ await pwEtcDone(rid, day||opsToday()); cmToast('완료로 표시했습니다.'); dashSoon(300); }catch(er){ c.disabled=false; c.checked=false; cmToast('완료로 표시하지 못했습니다: '+(er.code||er.message)); } return; }
  c.dataset.dck=[kind, rid, tid, day].join('|'); dashCheck(c); if(c.disabled) cmToast('완료로 표시했습니다.'); });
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
