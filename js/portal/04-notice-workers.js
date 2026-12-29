// ▣ js/portal/04-notice-workers.js — 공지사항(게시 기간 · 보관함) · 캘린더 고른 날의 근무자
// ===== 공지사항 (2026-11-24 · 대시보드 1열 2행 · 캘린더 아래) =====
//  저장: 공유 기록(calls) 한 줄 id noticedb · 통화 구분 「공지사항」 · 수정 기록 칸 {rows:[{id, title, body, by, at, editBy, editAt, from·to(게시 기간 · 없으면 기한 없음)}]} (최신을 받아 그 위에)
//  「게시물 등록」 → 팝업(제목 · 내용) · 목록은 최근 것부터 · 누르면 내용 보기 팝업(고치기 · 삭제 · 닫기)
const NT_ID='noticedb', NT_TYPE='공지사항';
const ntRows = items => { const it=(items||[]).find(x=>x.id===NT_ID && !x.deleted); let h={}; try{ h=JSON.parse((it||{}).history||'{}')||{}; }catch(_){} return Array.isArray(h.rows) ? h.rows : []; };
const ntDay = iso => { const s=String(iso||''); return s ? opsDateLabel(opsYmd(new Date(s))) : ''; };
const ntIsNew = r => Date.now()-new Date(r.at||0).getTime() < 3*864e5;   // 3일 안에 올린 글 = 새 글
// 게시 기간 (2026-11-24): from · to 가 있으면 그 기간에만 목록에 뜸 (from 이 오늘보다 뒤 = 예약 공지) · 없으면 기한 없음
//  2026-12-14 운영팀 「메뉴가 바뀌어도 공지에 안 올라가기로 했는데 아직 올라가 있다」: 예전 식음(카페) 메뉴 화면이 저절로 올린 글(cafeYm 이 있는 줄 — 「○월 식음 · 카페 메뉴」 · 2026-12-12 부터는 새로 안 생김)은 게시 기간이 남아 있어도 '지남' 으로 봄 → 공지 칸에 안 보임 · 줄은 그대로(아카이브에 「지남」으로) · 사람이 쓴 글에는 cafeYm 이 없음
const ntState = (r, today) => r.cafeYm ? 'past' : !r.to ? (r.from && r.from>today ? 'sched' : 'on') : r.from && r.from>today ? 'sched' : r.to<today ? 'past' : 'on';
const ntPer = r => r.to ? `${opsDateLabel(r.from||'')} ~ ${opsDateLabel(r.to)}` : '기한 없음';
// 2026-11-30 (운영팀 요청): 칸에는 지금 게시 중인 것만 · 목록 아래 「예약 · 지난 공지 보기」 접기 버튼을 없애고 「게시물 등록」 옆 「아카이브」 → 창에서 등록된 게시물 전부(게시 중 · 지남 · 예약)
const ntSorted = () => ntRows(lastItems).slice().sort((a,b)=>String(b.at).localeCompare(String(a.at)));
const NT_ST = {on:'게시 중', past:'지남', sched:'예약'};
function noticeHTML(){
  const today=opsToday(), A=ntSorted(), L=A.filter(r=>ntState(r,today)==='on');
  const li = r => `<li><button type="button" class="nt-i" data-nt="${esc(r.id)}"><span class="nt-t">${esc(r.title)}</span><small>${esc(r.by||'')} · ${esc(ntDay(r.at))}${r.to?` · 게시 ${esc(ntPer(r))}`:''}</small></button></li>`;
  return `<div class="dcol-h"><b>공지사항</b><button type="button" class="cm-btn" id="ntAddBtn" title="공지사항 게시물 등록">게시물 등록</button><button type="button" class="cm-btn white" id="ntArcBtn" title="지금까지 등록된 게시물 모두 보기">아카이브</button></div>`
    + (L.length ? `<ul class="dlist nt-list">${L.map(li).join('')}</ul>`
      : `<p class="hint dempty">${A.length ? '지금 게시 중인 공지사항이 없습니다.' : '공지사항이 없습니다. 「게시물 등록」으로 올리세요.'}</p>`);
}
// 아카이브 창: 등록된 게시물 전부 · 최근 것이 위 · 제목으로 찾기 · 줄을 누르면 내용 보기 창(고치기 · 삭제는 거기서)
let ntArcQ='';
function ntArcList(){
  const today=opsToday(), q=ntArcQ.trim().toLowerCase(), A=ntSorted().filter(r=>!q || String(r.title||'').toLowerCase().includes(q));
  return A.length ? A.map(r=>{ const s=ntState(r,today);
      return `<li><button type="button" class="nt-i" data-nt="${esc(r.id)}"><span class="nt-t"><span class="nt-st ${s}">${NT_ST[s]}</span> ${esc(r.title)}</span><small>${esc(r.by||'')} · 등록 ${esc(ntDay(r.at))} · 게시 ${esc(ntPer(r))}</small></button></li>`; }).join('')
    : `<li class="hint nt-none">${q ? '찾는 게시물이 없습니다.' : '등록된 게시물이 없습니다.'}</li>`;
}
function ntArcOpen(){ let M=$('#ntArc'); if(!M){ M=document.createElement('div'); M.id='ntArc'; M.className='cm-modal'; document.body.appendChild(M); } ntArcQ='';
  M.innerHTML = `<div class="cm-panel nt-panel nt-arc" role="dialog" aria-modal="true" aria-label="공지사항 아카이브"><h2>아카이브</h2><button type="button" class="win-x" data-ntarcx title="닫기 (Esc)" aria-label="닫기">×</button>`
    + `<input type="search" id="ntArcQ" class="nt-arcq" placeholder="제목 찾기" autocomplete="off" data-ime="ko"><ul class="nt-list nt-arclist" id="ntArcList">${ntArcList()}</ul></div>`;
  M.hidden=false; setTimeout(()=>{ const i=$('#ntArcQ'); if(i) i.focus(); }, 0); }
function ntArcClose(){ const M=$('#ntArc'); if(M){ M.hidden=true; M.innerHTML=''; } }
function ntArcPaint(){ const U=$('#ntArcList'); if(U){ const y=U.scrollTop; U.innerHTML=ntArcList(); U.scrollTop=y; } }   // 등록 · 고침 · 삭제 · 다른 화면의 저장 뒤 (찾기 칸 · 스크롤 자리는 그대로)
document.addEventListener('input', e=>{ if(e.target.id==='ntArcQ'){ ntArcQ=e.target.value; ntArcPaint(); } });
document.addEventListener('click', e=>{ const M=$('#ntArc'); if(e.target.closest('#ntArcBtn')){ ntArcOpen(); return; } if(M && !M.hidden && (e.target===M || e.target.closest('[data-ntarcx]'))) ntArcClose(); });
async function ntSave(fn, what){   // 최신 공지사항을 받아 fn(rows) 로 바꾸고 저장
  const j=await SY.list(); lastItems=SY.live.apply(j.items||[]);
  const it=(lastItems||[]).find(x=>x.id===NT_ID), rows=fn(ntRows(lastItems).slice()), now=new Date().toISOString(), me=(getUser()||{}).name||'';
  const item={...(it||{}), id:NT_ID, callType:NT_TYPE, saved:(it&&it.saved)||now, takenBy:me, owner:'', summary:`공지사항 ${rows.length}건 · ${what}`.slice(0,120), history:JSON.stringify({rows, at:now, by:me})};
  delete item.date; delete item.org;
  await SY.call({action:'put', item}); SY.live.post({t:'put', item});
  const i=lastItems.findIndex(x=>x.id===NT_ID); if(i>=0) lastItems[i]=item; else lastItems.push(item);
  renderDash();
}
let ntEditId='';
function ntModal(){ let M=$('#ntModal'); if(!M){ M=document.createElement('div'); M.id='ntModal'; M.className='cm-modal'; } document.body.appendChild(M); return M; }   // 늘 맨 뒤에 붙임 → 아카이브 창 위에 뜸
function ntClose(){ const M=$('#ntModal'); if(M){ M.hidden=true; M.innerHTML=''; } ntEditId=''; }
function ntOpenForm(row){
  const M=ntModal(); ntEditId=row ? row.id : '';
  M.innerHTML = `<div class="cm-panel nt-panel" role="dialog" aria-label="${row?'게시물 고치기':'게시물 등록'}"><h2>${row?'게시물 고치기':'게시물 등록'}</h2><button type="button" class="win-x" data-ntclose title="닫기 (Esc)" aria-label="닫기">×</button>`
    + `<input id="ntTitle" class="nt-in" placeholder="제목" data-ime="ko" maxlength="80" autocomplete="off" value="${esc(row?row.title:'')}">`
    + `<textarea id="ntBody" class="nt-ta" placeholder="내용" data-ime="ko">${esc(row?row.body||'':'')}</textarea>`
    + ntPerHTML(row)
    + `<p class="err" id="ntErr"></p><div class="cm-btns win-top"><span class="hint"></span><button type="button" class="btn-sm primary" id="ntSaveBtn">${row?'저장':'등록'}</button></div></div>`;
  M.hidden=false; M.querySelectorAll('.dpick').forEach(p=>calDateBox(p, 'ntErr')); setTimeout(()=>$('#ntTitle').focus(), 0);
}
// 게시 기간 칸: 「기한 없음」 / 「기한 있음」(시작하는 날 기본 오늘 ~ 끝나는 날 기본 일주일 뒤 · 시작을 뒤로 하면 예약 공지)
function ntPerHTML(row){
  const today=opsToday(), has=!!(row && row.to), x=new Date(today+'T00:00'); x.setDate(x.getDate()+7);
  const from=has ? (row.from||today) : today, to=has ? row.to : opsYmd(x);
  const dbox=(id,v)=>`<span class="dbox"><input class="dtxt" readonly placeholder="누르면 달력" title="누르면 달력 · 한 번 더 누르면 직접 입력" inputmode="numeric"><input type="date" class="dpick" id="${id}" value="${v}"></span>`;
  return `<div class="cal-f nt-perrow"><span class="cal-fl">게시</span><span class="cal-kind"><button type="button" data-ntper="0"${has?'':' class="on"'}>기한 없음</button><button type="button" data-ntper="1"${has?' class="on"':''}>기한 있음</button></span></div>`
    + `<div class="cal-f nt-perdates"${has?'':' hidden'}><span class="cal-fl">기간</span><span class="cal-per">${dbox('ntFrom', from)}<span>~</span>${dbox('ntTo', to)}</span></div>`
}
function ntOpenView(r){
  const M=ntModal(); ntEditId=r.id;
  M.innerHTML = `<div class="cm-panel nt-panel" role="dialog" aria-label="공지사항"><h2>${esc(r.title)}</h2><button type="button" class="win-x" data-ntclose title="닫기 (Esc)" aria-label="닫기">×</button>`
    + `<p class="nt-meta">${esc(r.by||'')} · ${esc(ntDay(r.at))}${r.editAt?` · 고침 ${esc(r.editBy||'')} ${esc(ntDay(r.editAt))}`:''} · 게시 ${esc(ntPer(r))}${ntState(r,opsToday())==='sched'?' (예약)':ntState(r,opsToday())==='past'?' (지남)':''}</p>`
    + `<div class="nt-body">${esc(r.body||'').replace(/\n/g,'<br>')||'<span class="hint">(내용 없음)</span>'}</div>`
    + `<p class="err" id="ntErr"></p><div class="cm-btns"><button type="button" class="btn-sm" id="ntDelBtn">삭제</button><span class="hint"></span>${ntGo(r)}<button type="button" class="btn-sm primary" id="ntEditBtn">고치기</button></div></div>`;
  M.hidden=false;
}
// 그 곳으로 가는 ↗ (2026-12-11): 다른 화면이 저절로 올린 글(카페 메뉴가 바뀜 — js/cafe.js)은 link {href, label} 를 가짐 → 그 화면으로 · 우리 화면 주소(파일 이름.html?…)만 받음 · 사람이 쓴 글에는 없음
//  link.go 가 있는 글(「○월 카페 메뉴」)은 첫 화면 공지 목록에서 누르면 창 없이 바로 그 화면으로 — 내용 보기 · 고치기 · 삭제는 「아카이브」에서 (2026-12-11 운영팀 「공지를 누르면 카페 메뉴로 이동」)
const ntHref = r => { const L=r && r.link, h=L && String(L.href||''); return h && /^[a-z]+\.html(\?[\w=&%.-]*)?$/.test(h) && !devOff(h) ? h : ''; };
const ntGo = r => { const h=ntHref(r); return h ? SY.openIcon('', {href:h, label:String(r.link.label||'열기')}) : ''; };
document.addEventListener('keydown', e=>{ if(e.key!=='Escape') return; const M=$('#ntModal'), A=$('#ntArc'); if(M && !M.hidden) ntClose(); else if(A && !A.hidden) ntArcClose(); });   // 위에 뜬 창부터
document.addEventListener('click', async e=>{
  if(e.target.closest('#ntAddBtn')){ ntOpenForm(null); return; }
  const pk=e.target.closest('[data-ntper]'); if(pk){ const has=pk.dataset.ntper==='1', M=$('#ntModal'); M.querySelectorAll('[data-ntper]').forEach(b=>b.classList.toggle('on', b===pk)); M.querySelector('.nt-perdates').hidden=!has; return; }
  const v=e.target.closest('[data-nt]'); if(v){ const r=ntRows(lastItems).find(x=>x.id===v.dataset.nt); if(r){ const h=!v.closest('#ntArc') && r.link && r.link.go && ntHref(r); if(h){ location.href=h; return; } ntOpenView(r); } return; }
  const M=$('#ntModal'); if(!M || M.hidden) return;
  if(e.target===M || e.target.closest('[data-ntclose]')){ ntClose(); return; }
  if(e.target.id==='ntEditBtn'){ const r=ntRows(lastItems).find(x=>x.id===ntEditId); if(r) ntOpenForm(r); return; }
  if(e.target.id==='ntDelBtn'){ const id=ntEditId, r=ntRows(lastItems).find(x=>x.id===id); if(!id || !(await SY.yes(`「${r?r.title:'이 게시물'}」을(를) 삭제할까요?`, '삭제'))) return;
    e.target.disabled=true; ntSave(rows=>rows.filter(x=>x.id!==id), '삭제').then(ntClose).catch(er=>{ e.target.disabled=false; $('#ntErr').textContent='삭제하지 못했습니다: '+(er.code||er.message); }); return; }
  if(e.target.id==='ntSaveBtn'){
    const err=$('#ntErr'), title=$('#ntTitle').value.trim(), body=$('#ntBody').value.replace(/\s+$/,''), me=(getUser()||{}).name||'', now=new Date().toISOString(), id=ntEditId;
    err.textContent=''; if(!title){ err.textContent='제목을 적어 주세요.'; $('#ntTitle').focus(); return; }
    const has=!!M.querySelector('[data-ntper="1"].on'), from=has ? $('#ntFrom').value : '', to=has ? $('#ntTo').value : '';
    if(has && (!from || !to)){ err.textContent='게시 기간의 시작하는 날과 끝나는 날을 넣어 주세요.'; return; }
    if(has && to<from){ err.textContent='끝나는 날이 시작하는 날보다 앞입니다.'; return; }
    e.target.disabled=true;
    const per = x => { const y={...x}; if(has){ y.from=from; y.to=to; } else { delete y.from; delete y.to; } return y; };
    const fn = id ? rows=>rows.map(x=>x.id===id ? per({...x, title, body, editBy:me, editAt:now}) : x) : rows=>[...rows, per({id:'n'+Date.now().toString(36), title, body, by:me, at:now})];
    ntSave(fn, `${id?'고침':'등록'} ${title}`).then(ntClose).catch(er=>{ e.target.disabled=false; err.textContent=(id?'저장하지':'등록하지')+' 못했습니다: '+(er.code||er.message); });
  }
});
// ===== 캘린더 고른 날의 근무자 (2026-12-01 운영팀 「근무 캘린더니까 우리 캘린더 아래에도 작게 · 회색 박스로 근무자 · 그러면 공지사항은 원래 자리에」) =====
//  캘린더 오른쪽(휴대폰은 아래) 그날 일정 목록 밑의 회색 상자: 근무일정표(work.html · 달 줄 workYYYYMM · 구분 이름은 workcfg)의 그날 구분별 근무자 · 내 이름 강조 · 근무표가 없는 달이면 안 보임
//  오늘이면 이름을 누르면 그 사람의 근태 창(js/att.js — 출근 · 퇴근 시각 · 누구의 것이든 고침 · 말풍선에 출근 → 퇴근)
//  예전(같은 날 오전)에는 공지사항 자리에 「오늘 · 내일 근무자」 · 「오늘 근태」 칸을 두었다가 이것으로 옮김 · 배포 사이트에서는 근무일정표를 가리는 동안 안 보임
//  2026-12-12 운영팀 「팀을 선택하면 그 팀이 보여질 수 있도록 · 캘린더 위 행사를 보는 것도 매우 중요하니 최대 3줄 · 구분별로 누가 어디에 있는지 — 해설(김수정) 사무실(김선영, 문현빈, 사공유빈)」:
//   팀 고르기(그 달 근무표가 있는 팀 · 처음 = 내 팀의 근무표, 없으면 첫 근무표 · 다시 열면 처음으로) · 고른 팀의 그날 근무자를 구분마다 「구분(이름, 이름)」 · 나도 넣음(굵게) · 하루 휴가인 사람은 빼고 뒤에 「휴가」
//   글은 세 줄까지만 보이고 넘치면 … — 마우스를 올리면 말풍선에 전부 · 2026-12-02 의 「이름만 · 나를 제외 · 한 줄」을 바꿈
let calWkTeam=null;   // null = 아직 고르지 않음 · 팀 id · '' = 팀 없음(예전 근무표)
function calWorkHTML(d, today, me){ if(devOff('work.html')) return ''; const cfg=histOf('workcfg'), TH=histOf(OPS_TEAM_ID), R=opsWorkRows(lastItems, String(d).slice(0,7));   // 그 달 근무표 줄 모두 (팀마다 · 2026-12-03)
  const LV=(typeof opsLeaves==='function' ? opsLeaves(lastItems) : []).filter(x=>x.d1<=d && d<=x.d2);   // 그날 휴가 신청 (2026-12-02 밤 운영팀 「연차 · 반차 신청한 게 · 캘린더에도」 · js/opslib.js)
  if(!R.length && !LV.length) return '';
  const mine=SY_TEAM.of(TH, me||''), row = R.find(r=>r.team===calWkTeam) || R.find(r=>mine.includes(r.team)) || R[0] || null, tid=row ? row.team : '';
  const off=new Set(LV.filter(x=>!OPS_LV_HALF.includes(x.kind)).map(x=>x.name));
  const inTeam = n => !row || R.length<2 || (tid ? SY_TEAM.of(TH, n).includes(tid) : !SY_TEAM.of(TH, n).some(t=>R.some(r=>r.team===t)));   // 휴가도 고른 팀 사람만 (근무표가 하나뿐이면 모두)
  const lv=LV.filter(x=>inTeam(x.name));
  const show = s => opsWorkShow(cfg, s), nm = s => `<span class="cwk-n${me && s===me ? ' me' : ''}">${esc(show(s))}</span>`;
  const G=(row ? opsWorkDay(row.W, cfg, d) : []).map(x=>({pos:String((x.pos && x.pos.name)||''), list:[...new Set(x.list.map(p=>p.s))].filter(s=>!off.has(s))})).filter(x=>x.list.length);
  const tip=[...G.map(x=>`${x.pos}(${x.list.map(show).join(', ')})`), ...(lv.length ? ['휴가 '+lv.map(x=>`${show(x.name)} ${x.kind}`).join(', ')] : [])].join('\n');
  const sel = R.length>1 ? `<select class="sy-sel in-head cwk-t" id="calWkTeam" aria-label="근무를 볼 팀">${R.map(r=>`<option value="${esc(r.team)}"${r.team===tid ? ' selected' : ''}>${esc(r.team ? (opsTeamName(TH, r.team)||'팀') : '팀 없음')}</option>`).join('')}</select>` : '';
  return `<div class="cal-wk"><a class="cwk-l" href="work.html?ym=${esc(String(d).slice(0,7))}" title="근무일정표 열기">근무</a>${sel}`
    + `<span class="cwk-w"${tip ? ` title="${esc(tip)}"` : ''}>${G.length ? G.map(x=>`<span class="cwk-g"><b>${esc(x.pos)}</b>(${x.list.map(nm).join(', ')})</span>`).join(' ') : '<span class="cwk-e">-</span>'}`
    + (lv.length ? ` <span class="cwk-lv">휴가 ${lv.map(x=>`${nm(x.name)}<small>${esc(x.kind)}</small>`).join(', ')}</span>` : '') + `</span></div>`; }
document.addEventListener('change', e=>{ const s=e.target.closest && e.target.closest('#calWkTeam'); if(!s) return; calWkTeam=s.value; renderDash(); });
document.addEventListener('sy-att', ()=>dashSoon(300));
function renderDash(){ if(!dashData) return; paintRange();
  // 2026-11-24 배치: 4열 · 2행 — ① 1행 캘린더(단체 방문 + 일정표) · 2행 공지사항 ② 개인고객 전화 ③ 단체고객 전화 (두 행 통째로) ④ 1행 개인 업무(멤버 고르기 · 기본 전체) · 2행 공통 업무(담당 없는 과업)
  const today=opsToday(), tm=new Date(today+'T00:00'); tm.setDate(tm.getDate()+1); const tomorrow=opsYmd(tm), me=(getUser()||{}).name||'';
  // 검색 칸(#dashQ)은 2026-12-17 운영팀 「검색창 삭제」로 없앰 — 모든 줄을 그대로 보임
  const all = dashRoute(dashData.recs, dashData.names), gx = r => !!(r.ex && r.kind==='단체'), mine = all.filter(r=>(r.owner || gx(r)) && !(r.src==='quote' && !cmOn('quote'))), noown = all.filter(r=>!r.owner && !gx(r) && r.src!=='quote' && cmOn('noowner'));   // gx = 영업 담당이 멤버관리에서 없어진 단체 예약 → 공통 업무가 아니라 「단체 고객 응대」 칸에 「담당 없음」으로 (2026-12-11 저녁 운영팀 · 그 예약을 열면 담당을 물음 js/group/15-lock-popups.js ownAsk)
  // 공통 업무 (2026-11-28 운영팀 요청 「생성된 날부터 없앨 때까지 계속 · 앞에 체크 칸 · 마감 대신 생성일」): 알림 줄(견적 요청 · 재고조사 · 프로모션 · 여행사 집계 · 분실물 신고 · 예약 현황 직접 추가 · 직접 만든 공통 업무)은
  //  위 마감 기간 버튼과 상관없이 늘 보임 · 생성일이 최근인 것이 위(2026-12-04 바꿈 · 예전엔 오래된 것이 위) · 체크 → 확인 창 → 없앰 표시(공통 업무 설정 줄 done[알림 id][열쇠] = {at, by, what, made} · js/commonmgr.js cmxAsk) · 「관리」 창에서 되살림.
  //  「담당 없는 예약 과업」(noown)만 예전처럼 마감일 · 마감 기간 버튼을 따름 (예약에 딸린 진짜 과업이라 체크로 없애지 않음 — 그 예약에서 끝내거나 담당을 정하면 빠짐)
  const RS = cmRule('stock'), st = cmOn('stock') && !devOff('stock.html') ? stockDue(today) : '';
  const alertsAll = [...all.filter(r=>!r.owner && r.src==='quote' && cmOn('quote')).map(r=>r.cm ? r : {...r, cm:'quote', cmKeys:[r.name], made:(r.tasks[0]||{}).due||today}),
      ...(st ? [{cm:'stock', cmKeys:[st], made:st, name:RS.title||'정기 재고조사', q:(RS.title||'')+' 정기 재고조사', href:'stock.html', tasks:[{title:RS.text||'붕정 · 차방을 세어 재고관리에 기록'}]}] : []),
      ...commonExtra(today)];
  const alerts = alertsAll.filter(r=>!r.own && !r.ended && !(r.cmKeys||[]).every(k=>cmGone(r.cm, k))).sort((a,b)=>String(b.made).localeCompare(String(a.made)) || String(b.at||'').localeCompare(String(a.at||'')) || a.name.localeCompare(b.name, 'ko'));
  //  2026-12-04 운영팀 「공통업무에서는 등록된 순으로 내림차순 · 그래야 오늘 접수된 것을 확인」: 생성일(made)이 최근인 것이 맨 위 (예전엔 오래된 것이 위) · 같은 날이면 접수 시각(at — 견적 요청 · 분실물 · 사고 · 취소 요청 · 직접 추가 · 사번 입력) 최근 순 · 시각이 없는 줄은 그날 맨 아래
  //  담당 없는 예약 과업(noown · 생성일이 없고 마감일을 따름)은 이 목록 아래 (아래 commonBox)
  // 담당자 고르기 (2026-11-30 운영팀 요청 「공통 업무에 담당자 배정 → 개인 업무로」): 멤버를 고르면 마감을 정하는 창 → 그 사람의 개인 업무 줄을 만들고 공통 업무에는 배정 표시 (js/commonmgr.js cmwAsk).
  //  고객 견적 요청은 두지 않음 (견적서 담당 지정이 따로 있고 · 요청이 처리됐는지를 나의 할일 쪽에서 알 수 없음) · 담당 없는 예약 과업(noown)은 그 예약에서 담당을 정함
  const memNames = (dashData.names||[]).slice().sort((a,b)=>a.localeCompare(b,'ko'));
  // 알림마다 담당이 정해져 있으면(「관리」 · 기업 프로모션은 그 줄의 담당자) 그 사람의 개인 업무로 저절로 배정 (2026-11-30 · js/commonmgr.js cmAuto) — 목록을 받은 뒤에만 · 배정되기 전 잠깐은 여기 보임
  if(lastItems && memNames.length && typeof cmAuto==='function') cmAuto(alerts, memNames);
  if(lastItems && memNames.length && typeof pnCarry==='function') pnCarry(alertsAll.filter(r=>r.mv));   // 새 사유원 기사: 지난번 과업을 받은 사람에게 이어서 (2026-12-19 · js/commonmgr.js)
  // 개인고객 전화 · 개인 업무 줄의 담당자 바꾸기 (2026-11-30 · 팀장이 다른 사람에게 넘김 · js/commonmgr.js dwAsk) — 단체고객은 없음
  //  2026-11-30 더함: 개인고객 과업에 과업 담당(who)이 있어 따로 나온 줄(recOwn false)도 고름 → 그 줄의 과업들(data-tids)의 담당만 바꿈 (통화 담당은 그대로)
  //  2026-11-30 여러 명: 체크 목록(js/common.js SY.whoBtn · 한 명 이상) — 개인 업무 = 그 업무의 담당들(d.owners) · 개인고객 = 그 줄 사람 → 고른 사람들 (js/commonmgr.js dwSave)
  const dWho = r => { const sel = r.ex ? [] : (r.owners||[r.owner]), cur = r.ex || sel, tids = r.kind==='개인' ? (r.tasks||[]).map(t=>t.id) : null;
    return SY.whoBtn({sel, names:memNames, need:1, def:'담당 없음', cls:'cmx-who dwho'+(me && sel.includes(me) ? ' me' : ''), title: r.ex ? '담당자 정하기 (전 담당 '+r.ex.join(', ')+')' : '담당자 변경 · '+SY.names(sel).join(', '),
      attrs:`data-dreown="${esc(r.kind)}" data-rid="${esc(r.rid)}" data-name="${esc(r.name)}" data-cur="${esc(JSON.stringify(SY.names(cur)))}"${r.recOwn===false ? '' : ' data-recown="1"'}${tids ? ` data-tids="${esc(JSON.stringify(tids))}"` : ''} aria-label="${esc(r.name)} 담당자"`}); };
  // 바꿀 수 없는 줄의 담당 (2026-11-30 · 운영팀 「변경이 되는 거랑 비슷한 느낌으로 통일성 있게」): 고르기 칸과 같은 자리 · 같은 모양(화살표만 없음)
  const dWhoRO = (name, title) => `<span class="cmx-who dwho dwho-ro${me && name===me ? ' me' : ''}" title="${esc(title)}">${esc(name||'담당 없음')}</span>`;
  const cmWho = (r, t) => r.cm==='quote' ? dWhoRO((lastReq.owners||[]).join(', '), '견적서 담당 (견적서 화면에서 정함)') : r.daily ? dWhoRO(r.daily.join(', '), '담당 (그 화면 「알림 관리」에서 정함)') : !memNames.length ? '' : SY.whoBtn({sel:[], names:memNames, def:'담당 없음', cls:'cmx-who', title:'담당자 배정 (여러 명 가능)',
      attrs:`data-cmwho="${esc(r.cm)}" data-keys="${esc(JSON.stringify(r.cmKeys))}" data-name="${esc(r.name)}" data-made="${esc(r.made)}" data-text="${esc(t||'')}" data-href="${esc(r.href||'')}" aria-label="${esc(r.name)} 담당자"`});   // 2026-11-30 여러 명
  //  고객 요청 사안(who = reqWho)은 두 줄: [이름표] 제목 · 이름 / 생성일 — 가운데 할 일 줄은 없음 (2026-12-23 운영팀 「중간 행은 고객 요청 사안에서 아예 지우기 · 모든 고객 요청 사안에 다 적용」 · 할 일 글은 배정할 때 data-text 로 그대로)
  const cmLi = (r, who) => { if(typeof who!=='function') who=cmWho; const A=r.href ? `a href="${esc(r.href)}"` : 'div class="dnolink"', t=(r.tasks[0]||{}).title, end=r.end ? `만료일 ${SY.dateDisp(r.end)}` : '';
    return `<li class="drec cmx"><label class="cmx-ck" title="체크하면 없앨지 묻습니다"><input type="checkbox" data-cmx="${esc(r.cm)}"${who===reqWho ? ' data-req="1"' : ''} data-keys="${esc(JSON.stringify(r.cmKeys))}" data-name="${esc(r.name)}" data-made="${esc(r.made)}" aria-label="${esc(r.name)} 없애기"></label>`
      + `<${A}><span class="dr-h">${pwSrcTag(r.cm)}<b>${esc(pwName(r.cm, r.name))}</b></span>${t && who!==reqWho ? `<span class="dr-t">${esc(t)}</span>` : ''}<span class="dr-t cmx-made">생성일 ${esc(SY.dateDisp(r.made))}${end ? ` · ${esc(end)}` : ''}${r.more ? (M => M.txt ? ` · <span title="${esc(M.tip)}">${esc(M.txt)}</span>` : '')(opsMiss(r.cmKeys)) : ''}</span></${r.href?'a':'div'}>${who(r, t||end)}</li>`; };   // 배정하면 만료일이 그 개인 업무의 메모로
  //  고객 요청 사안의 담당 (2026-12-18): 모든 줄에서 고름 · 지금 담당 = 배정한 개인 업무의 담당(없으면 견적서 담당) · 바꾸면 그 개인 업무의 담당을 바꿈 · 모두 빼면 배정을 되돌림 (js/portal/06-team-work.js data-reqwho)
  //  담당이 다른 기록에 있는 종류(SY_REQ.via — 단체예약 신청 = 그 예약의 영업 담당 한 명)는 그 값을 읽고 그 고르기 방식(한 명 · 볼 수 있는 팀)으로 · 그 밖은 모두 여러 명 (2026-12-18 저녁 · 줄 종류마다 따로 두지 않음)
  const reqWho = (r, t) => { const V=SY_REQ.via(r.cm), cur = SY_REQ.owners(lastItems, r.cm, r.cmKeys, r.qown ? (lastReq.owners||[]).join(', ') : r.rowOwn||'');   // 담당 = 그 요청의 개인 업무 → 없으면 요청 쪽 값(견적서 담당 · 취소 요청 화면의 담당자) · js/common/15-req-owner.js
    const lab = (V && V.what) || '담당자';
    return !memNames.length ? dWhoRO(cur.join(', '), lab) : SY.whoBtn({def:'담당 없음', ...((V && V.opts)||{}), sel:cur, names:memNames, cls:'cmx-who dwho'+(me && cur.includes(me) ? ' me' : ''), title: cur.length ? lab+' 변경 · '+cur.join(', ') : V ? lab+' 정하기' : '담당자 배정 (여러 명 가능)',
      attrs:`data-reqwho="${esc(r.cm)}" data-keys="${esc(JSON.stringify(r.cmKeys))}" data-name="${esc(r.name)}" data-made="${esc(r.made)}" data-text="${esc(t||'')}" data-href="${esc(r.href||'')}" data-task="${esc(r.asg ? r.asg.it.id : '')}" data-cur="${esc(JSON.stringify(cur))}" aria-label="${esc(r.name)} 담당자"`}); };
  const dl = d => d<today ? `<span class="late">지남 ${esc(opsDateLabel(d))}</span>` : d===today ? '오늘' : d===tomorrow ? '내일' : esc(opsDateLabel(d));
  const first = r => r.due.reduce((m,t)=>{ const k=(t.due||'9999')+' '+(t.time||'99:99'); return k<m?k:m; }, '9999');   // 같은 날이면 알림 시각 순 (2026-12-01)
  // 마감 기간 (2026-11-24 · 위 왼쪽 버튼 · 「내일 마감도 보기」 대신): 오늘 · 내일 · 이번주 · 이번달 = 그날까지(지난 것 포함) · 기간설정 = 고른 시작일 ~ 끝날
  const [rFrom, rTo] = dashRangeDates(today), rLabel = DASH_RANGES.find(x=>x[0]===dashRange.k)?.[1] || '오늘까지';
  const list = src => ({ L:src.map(r=>({...r, due:r.tasks.filter(t=>(!rFrom || t.due>=rFrom) && t.due<=rTo)})).filter(r=>r.due.length).sort((a,b)=>first(a).localeCompare(first(b)) || a.name.localeCompare(b.name)) });
  // 구분 이름표 (2026-12-04 운영팀 「공통업무와 개인 업무의 경우 구분도 앞에」 · 모양 = 알림 모아보기 · SY_AUTO.tag): 개인 업무 = 그 업무의 나의 할일 구분(없으면 비움) · 담당 없는 예약 과업 = 단체예약 · 개인예약 · 공통 업무 알림 = 그 알림의 구분
  const catTag = r => r.kind==='단체' ? SY_AUTO.tag('단체예약') : r.kind==='개인' ? SY_AUTO.tag('개인예약') : r.list==='운영' ? pwSrcTag('', '개인 업무') : SY_AUTO.listTag(r.list);   // 운영 구분 개인 업무(전 담당이 없어져 공통 업무로 온 것)는 「개인 업무」 (2026-12-23)
  const items = (L, showOwner, who, cat) => L.map(r=>{ const late=r.due.some(t=>t.due<today), sw=(who || (r.ex && r.kind!=='단체')) && r.rid && !r.cm && memNames.length, ro=!sw && showOwner;   // 전 담당이 없어져 공통 업무로 온 개인고객 과업 · 개인 업무(r.ex)는 여기서 새 담당을 고름 (2026-12-11 · 단체는 그 예약에서)   // sw = 담당자 고르기 (위 dWho) · ro = 바꿀 수 없는 줄의 같은 모양 담당 (dWhoRO)
    const D=r.due.slice().sort((a,b)=>a.due.localeCompare(b.due)), A=r.href ? `a href="${r.href}"` : 'div class="dnolink"';
    return `<li class="drec${late?' late':''}${r.cm?' cm':''}${sw||ro?' dw':''}"><${A}><span class="dr-h">${cat ? catTag(r) : ''}${(r.tags||[]).map(s=>`<span class="dr-tag">${esc(s)}</span>`).join('')}<b>${esc(r.name)}</b></span>`   // 내 이름 칸만 초록 (2026-11-25) · 개인고객 구분 · 채널 이름표 (2026-11-30)
      + D.map(t=>`<span class="dr-t">${dl(t.due)} · ${esc(t.title)}</span>`).join('') + (r.ex ? `<span class="dr-t dr-ex">전 담당 ${esc(r.ex.join(', '))}</span>` : '') + `</${r.href?'a':'div'}>`
      + (sw ? dWho(r) : ro ? dWhoRO((r.owners||[]).length>1 ? `${r.owners[0]} 외 ${r.owners.length-1}` : r.owner, r.kind==='단체' ? (r.ex ? '담당 없음 · 전 담당 '+r.ex.join(', ')+' (예약을 열면 담당을 정합니다)' : '영업 담당 (단체 예약은 그 예약에서)') : '담당') : '')
      + (r.cm ? `<button type="button" class="cm-done" data-cmdone="${esc(r.cm)}" data-day="${esc(r.cmKey||D[0].due)}" title="${r.cmKey ? '확인했으면 누릅니다 (공통 업무에서 빠짐)' : esc(opsDateLabel(D[0].due))+' 것을 끝냄'}">${esc(r.cmBtn||'완료')}</button>` : '') + `</li>`; }).join('');
  const box = (kind, title, src, extraHead, opt={}) => { const {L}=list(src), pre=opt.pre||'', n=L.length+(opt.preN||0);
    return `<div class="dcol${opt.cls?' '+opt.cls:''}"><div class="dcol-h"><b>${title}</b><span class="dn">${n}</span>${extraHead||''}</div>`
      + (n ? `<ul class="dlist">${pre}${items(L, opt.owner!==false, opt.who, opt.cat)}</ul>` : `<p class="hint dempty">${esc(rLabel)} 기준 할 것이 없습니다.</p>`) + `</div>`; };
  // ③ 고객 요청 사안 (2026-12-18 운영팀 「개인업무가 있는 칸은 고객 요청 사안 보드로 · 공통업무의 과업 형태랑 동일하게」): 고객이 넣은 요청(PW_REQ_CM — 고객 견적서 · 거래명세서 요청 · 분실물 신고)은
  //  공통 업무에서 빼 이 칸에 · 모양 · 체크 · 담당 배정은 공통 업무 줄(cmLi) 그대로 · 견적서 담당이 정해져 담당의 개인 업무로 간 견적 요청도 처리 전이면 여기 그대로(담당 = 견적서 담당 · 바꿀 수 없음)
  //  예전 「개인 업무」 칸(멤버 고르기로 나열)은 「공통 업무」 제목 옆 「개인업무」 단추(팀장 · 관리자만 · js/portal/06-team-work.js)로 옮김
  //  2026-12-18 운영팀 「모든 사안에 담당 지정 · 담당이 있어도 고객 요청 사안에 계속」: 담당을 정해(그 사람의 개인 업무로 가도) 이 칸에 남음 — 담당 칸 = 그 개인 업무의 담당(pwReqTask)
  //   빠지는 때: 이 칸의 체크로 완료 · 맡은 사람이 그 할일을 체크해 끝냄 — 원래 일이 끝나도(견적 처리) 체크할 때까지 남음(ended · REQ_KEEP_FROM · 2026-12-18) — 분실물 반환 · 예약 취소 요청 처리 완료(2026-12-19)는 바로 빠짐
  // 분실물 신고는 찾는 중이면 늘 이 칸에 (2026-12-22 운영팀 「찾는 중이면 무조건 고객 요청 사안에」) — 예전 체크 표시 · 맡은 사람의 할일 끝냄으로는 빠지지 않고, 분실물 상태(미반환 종료 · 반환 완료)로만 빠짐
  // 예약 취소 요청도 처리 전이면 늘 이 칸에 (2026-12-29 운영팀 「분실물처럼 처리 완료 전까지 남게」 · PW_REQ_KEEP) — 예전 체크 표시가 남아 있어도 다시 보임 · 체크 = 처리 완료로 바꾸는 창
  const cmKill = r => !PW_REQ_KEEP.includes(r.cm) && (r.cmKeys||[]).every(k=>{ const v=(cmData().done[r.cm]||{})[k]; return v && !v.to; });   // 체크로 없앤 것(배정 표시 to 가 없는 것)
  const reqs = [...alertsAll.filter(r=>PW_REQ_CM.includes(r.cm) && !cmKill(r)),
      ...all.filter(r=>r.src==='quote' && r.owner && cmOn('quote')).map(r=>({...r, cm:'quote', qown:1})).filter(r=>!cmKill(r))]
    .map(r=>{ const t=pwReqTask(r.cm, r.cmKeys); return !PW_REQ_KEEP.includes(r.cm) && pwReqDone(t) ? null : {...r, asg:t}; }).filter(Boolean)
    .sort((a,b)=>String(b.made).localeCompare(String(a.made)) || String(b.at||'').localeCompare(String(a.at||'')) || a.name.localeCompare(b.name, 'ko'));
  const commonAlerts = alerts.filter(r=>!PW_REQ_CM.includes(r.cm));
  //  메일 포워딩 (2026-12-23 · js/portal/07-mailfwd.js): 나에게 온 것 가운데 내가 아직 처리하지 않은 것만 · 다른 고객 요청 사안과 한 목록(생성일 최근 순)
  const reqAll = [...reqs.map(r=>({made:r.made, at:r.at, name:r.name, h:cmLi(r, reqWho)})), ...(typeof mfReqRows==='function' ? mfReqRows(me, memNames) : [])]
    .sort((a,b)=>String(b.made).localeCompare(String(a.made)) || String(b.at||'').localeCompare(String(a.at||'')) || String(a.name).localeCompare(String(b.name), 'ko'));
  pwAll = all; pwRepaint();
  // ④ 2행 공통 업무: 담당이 없는 과업 (고객 견적 요청 · 담당 없는 예약 과업 등) + 정기 재고조사 날
  // 2026-11-25 · 1열 2행 「오늘 마감」: 내 것(단체 · 개인 · 개인 업무) 중 오늘 마감 + 지난 마감 — 위 마감 기간 버튼과 상관없이 늘 오늘 · 초록 「나의 할일」 = 팝업 열기
  //  2026-11-25 고침: 제목 「오늘 마감 · 내 이름」 · 줄마다 구분 표시 · 과업마다 체크 칸(바로 완료) · 이름 · 과업을 누르면 그 예약을 팝업으로 열어 바로 고침 · 단체 · 개인고객은 「바로가기」(그 화면으로) · 「오늘」 글자는 안 씀 (지난 것만 「지남 날짜」)
  //  2026-11-27: 직접 넣은 업무(개인 업무)는 업무마다 한 줄 · 한 번만 셈 — 반복 업무를 하루 안 했으면 「지난 날 · 오늘」 두 줄로 나와 과업 하나가 2개로 세어졌음.
  //   나의 할일 「오늘 마감」과 같게: 오늘 할 날이 있으면 오늘, 없으면 안 한 지난 날 중 가장 이른 날 (나머지 지난 날 수는 글자로 · 체크하면 그 줄의 날이 완료되고 다음 것이 나옴)
  const one = r => { if(r.kind!=='기타' || r.due.length<2) return r; const t=r.due.find(x=>x.due===today) || r.due[0]; return {...r, due:[{...t, more:r.due.length-1, miss:r.due.map(x=>x.due)}]}; };
  //  2026-11-27 다시 고침: 이 칸의 줄 · 숫자 = 나의 할일 「오늘 마감」 목록 그대로 — 과업 계산 창(#dashEngine)의 myDueList (js/group/14-task-sim.js)를 읽어 예약 · 통화별로 묶기만 함.
//   예전엔 여기서 따로 골라(dashRecs), 나의 할일에는 없는 과업(영업 담당이 아닌 예약에 내 이름으로 남은 준비 과업 등)이 하나 더 세어지기도 했음. 계산 창이 준비되기 전 몇 초만 아래 예전 방식
  const dueFromMy = () => { const E=engine(); if(!E || !me) return null;
    try{ if((E.savedOwner()||'')!==me) return null; const by=new Map();
      E.myDueList().forEach(T=>{ const r=T._r||{}, P=T.kind==='p';
        if(T.kind==='a'){ by.set('a|'+T.tid, {kind:'근태', rid:'att', name:T.title, q:T.title+' 근태', href:'', due:[{id:T.tid, day:T.day, due:T.day, time:T.time||''}]}); return; }   // 근태 출근 · 퇴근 찍기 (2026-12-01 · js/opslib.js opsAttTasks)
        if(T.kind==='e'){ by.set('e|'+T.rid, {kind:'기타', rid:T.rid, name:T.title||'(업무)', q:T.title||'', href:'#mypop', list:SY_AUTO.ofTask(T.d), cmid:(T.d && T.d.cm && T.d.cm.id)||'', acc:(T.d && T.d.acc)||'', go:(opsTaskLink(T.d)||{}).href||'', gsrc:(opsTaskLink(T.d)||{}).src||'', due:[{day:T.day, due:T.day, time:T.time||'', more:(T.before||[]).length, miss:[T.day, ...(T.before||[])]}]}); return; }
        const k=T.kind+'|'+T.rid;
        if(!by.has(k)) by.set(k, {kind:P?'개인':'단체', rid:T.rid, name:P ? (r.contact||r.phone||'(이름 없음)') : (r.org||r.contact||r.phone||'(업체 미정)'), q:(P ? [r.contact,r.phone] : [r.org,r.contact,r.phone]).join(' '), href:(P?'personal.html':'group.html')+'?open='+encodeURIComponent(T.rid), due:[]});
        by.get(k).due.push({id:T.tid, title:T.title, due:T.due, time:T.time||''}); });
      return [...by.values()];
    }catch(_){ return null; } };
  const todayBox = () => { const L=(dueFromMy() || all.filter(r=>me && (r.owners||[r.owner]).includes(me)).map(r=>one({...r, due:r.tasks.filter(t=>t.due<=today).sort((a,b)=>a.due.localeCompare(b.due))})).filter(r=>r.due.length)).sort((a,b)=>first(a).localeCompare(first(b)) || a.name.localeCompare(b.name));
    const n=L.reduce((s,r)=>s+r.due.length, 0);
    const ck = (r, t) => `<label class="dtd-ck" title="체크하면 완료"><input type="checkbox" data-dck="${esc([r.kind, r.rid||'', t.id||'', t.day||''].join('|'))}"></label>`;
    const open = r => r.kind==='기타' ? 'data-mypop' : `data-recpop="${esc(r.href.replace('?open=', '?embed=1&open='))}"`;
    const tm = t => t.time ? `<b class="dtd-tm" title="알림 시각">${esc(t.time)}</b>` : '';   // 알림 시각 (2026-12-01)
    const late = t => (t.due<today ? `<small class="late">지남 ${esc(opsDateLabel(t.due))}</small>` : '') + (t.more ? (M => M.txt ? `<small class="late" title="${esc(M.tip)}">${esc(M.txt)}</small>` : '')(opsMiss(t.miss, today)) : '');   // 「안 한 지난 날 n일 더」 → 「어제 안 함」 · 「밀린 날 n일」 (2026-12-26 · js/opslib.js opsMiss)
    const li = r => { const k=DTD_KIND[r.kind]||[r.kind,''];
      if(r.kind==='근태') return `<li class="dtd">${r.due.map(t=>`<div class="dtd-t">${ck(r,t)}${SY_AUTO.tag('근태')}<button type="button" class="dtd-x" data-attgo="1" title="근태 창 (출근 · 퇴근 시각 고치기)">${esc(r.name)}</button></div>`).join('')}</li>`;   // 체크 = 지금 시각으로 찍기 (dashCheck)
      if(r.kind==='기타') return `<li class="dtd">${r.due.map(t=>`<div class="dtd-t">${ck(r,t)}${SY_AUTO.listTag(r.list)}${r.acc || r.gsrc || !r.list ? `<span class="dk ${k[1]}">${r.acc ? '사고' : r.gsrc || k[0]}</span>` : ''}${tm(t)}${r.go ? `<a class="dtd-x" href="${esc(r.go)}" title="그 화면으로 (등록된 곳)">${esc(r.gsrc ? pwName(r.cmid, r.name) : r.name)}</a>` : `<button type="button" class="dtd-x" ${open(r)} title="나의 할일에서 고치기">${esc(r.name)}</button>`}${late(t)}</div>`).join('')}</li>`;   // 그 화면 이름표(gsrc)가 있으면 제목 앞 같은 종류 이름은 뺌(pwName · 2026-12-23) · go = 그 과업이 등록된 화면 (2026-11-30 · js/opslib.js opsTaskLink — 사고 · 공통 업무 배정 · 예약 취소 요청 …) · 이름을 누르면 그 화면으로, 구분 이름표는 그 화면 이름 · 돋보기 바로가기는 없앰 (같은 날 운영팀)
      return `<li class="dtd"><div class="dtd-h">${SY_AUTO.tag(r.kind==='개인' ? '개인예약' : '단체예약')}<button type="button" class="dtd-x dtd-name" ${open(r)} title="눌러서 바로 고치기 (팝업)">${esc(r.name)}</button></div>`   // 돋보기 바로가기는 없앰 (2026-11-30 운영팀 — 이름을 누르면 그 예약 · 통화가 열림)
        + r.due.map(t=>`<div class="dtd-t">${ck(r,t)}${tm(t)}<button type="button" class="dtd-x" ${open(r)} title="눌러서 바로 고치기 (팝업)">${esc(t.title)}</button>${late(t)}</div>`).join('') + `</li>`; };
    //  관리자 계정(admin)은 칸만 두고 비움 (2026-12-16 운영팀 「칸은 만들어 두고 admin 계정이라서 비워져 있습니다 · 레이아웃은 동일하게」) — 팀 자료가 늦게 와도 맞게 둘 다 그리고 css/portal.css 의 html.sy-nomy 로 바꿔 보임
    return `<div class="dcol dtoday"><div class="dcol-h"><b>오늘까지<span class="dtd-me">${me?` · ${esc(me)}`:''}</span></b><span class="dn">${n}</span></div>`
      + (L.length ? `<ul class="dlist dtd-list">${L.map(li).join('')}</ul>` : `<p class="hint dempty">마감인 내 과업이 없습니다.</p>`)
      + `<p class="hint dempty dtd-adm">관리자 계정이라 비어 있습니다.</p></div>`; };
  const commonBox = () => { const {L}=list(noown), n=L.length+commonAlerts.length;
    return `<div class="dcol dcommon"><div class="dcol-h"><b>공통 업무</b><span class="dn">${n}</span>${pwBtn()}${cmMgrBtn}</div>`
      + (n ? `<ul class="dlist">${commonAlerts.map(cmLi).join('')}${items(L, true, false, true)}</ul>` : `<p class="hint dempty">공통 업무가 없습니다.</p>`) + `</div>`; };
  $('#dashBody').innerHTML = `<div class="dcols d2">`
    // 2026-11-25 배치: 1행 = 캘린더(1 · 2열) · 개인고객 전화(3열) · 개인 업무(4열) / 2행 = 오늘 마감(1열) · 공지사항(2열) · 단체고객 전화(3열) · 공통 업무(4열)
    + `<div class="dcol dcal-col">${calHTML(today)}</div>`
    + todayBox()
    + `<div class="dcol dnotice">${noticeHTML()}</div>`   // 2026-12-01 저녁: 공지사항은 원래 자리 그대로 (근무자는 캘린더 아래 회색 상자 — calWorkHTML)
    + box('개인','개인 고객 응대', mine.filter(r=>r.kind==='개인'), '', {cls:'dpc', who:1})
    + box('단체','단체 고객 응대', mine.filter(r=>r.kind==='단체'), '', {cls:'dgc'})
    + commonBox()   // 2026-11-30: 4열은 공통 업무가 위 · 개인 업무가 아래 (운영팀 요청 · 자리는 css/portal.css)
    + `<div class="dcol dmine dreq"><div class="dcol-h"><b>고객 요청 사안</b><span class="dn">${reqAll.length}</span>${reqMgrBtn}</div>`
    + (reqAll.length ? `<ul class="dlist">${reqAll.map(x=>x.h).join('')}</ul>` : `<p class="hint dempty">고객 요청 사안이 없습니다.</p>`) + `</div>`
    + `</div>`;
  calRestore(); ntArcPaint();
}
