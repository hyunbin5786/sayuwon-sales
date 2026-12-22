// ▣ js/common/08-ui-pickers.js — 화면 공통 동작 ①: 팝업 막힘 안내 줄 · 전화번호 칸(data-tel) · 마감 날짜 + 알림 시각 고르기 · 담당 여러 명 고르기 창 · 「다른 팀 보기…」
// ===== 팝업이 막혀 있으면 화면 아래 가운데 안내 줄 (2026-12-02 · 운영팀 「클로드처럼 하단에」 · 「팝업이 잘 뜨면 · 허용했는지 체크 · 안 됐으면 안내」) =====
//  로그인한 사람 · PC(휴대폰 폭 아님) · 맨 바깥 화면(팝업 · 계산 창 안 아님) · 알림 창 · 예약 현황 공유 · 고객 견적 요청 화면 아님 · 이 브라우저의 팝업이 막혀 있을 때(SY_ALERT.popState)
//  아직 모르면(처음) 화면을 연 뒤 사람이 누르지 않은 때 한 번 열어 봄(popCheck — 허용돼 있으면 작은 창이 잠깐 열렸다 닫힘 · 그 뒤로는 재지 않음) · 막혀 있으면 화면을 열 때마다 다시 재어 허용하면 바로 사라짐
//  「허용 방법」 = 크롬 · 엣지 안내 창(SY_ALERT.guide) · × = 오늘은 그만 (sy_popbar_day)
(function(){
  const DAY_LS='sy_popbar_day', today=()=>{ const d=new Date(); return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`; };
  //  2026-12-04 운영팀 「이 안내는 PC 에서만 · 휴대폰은 팝업이 아니라 화면 안 모달」: 휴대폰(SY_ALERT.mobile — 과업 알림을 모달로 띄우는 것과 같은 판단) · 좁은 창(폭 700 아래 = 휴대폰 모양)이면 안내도 · 팝업 검사(창을 열어 봄)도 안 함
  const place = () => { try{ return window.top===window && !/[?&](alert|book|embed|engine)=/.test(location.search) && !/(\/document\/request|\/apply|\/gdoc)\.html$/.test(location.pathname) && !SY_ALERT.mobile() && innerWidth>=700; }catch(_){ return false; } };
  const want = () => { try{ return place() && !!SY.user() && !SY_TEAM.noMy() && SY_ALERT.popState()==='no' && localStorage.getItem(DAY_LS)!==today(); }catch(_){ return false; } };
  let bar=null;
  const hide = () => { if(bar){ bar.remove(); bar=null; } };
  const paint = () => { if(!want()){ hide(); return; }
    if(!bar){ bar=document.createElement('div'); bar.className='sy-popbar'; bar.setAttribute('role','status'); document.body.appendChild(bar);
      bar.innerHTML = `<svg class="nb-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 9h18M9 13l6 5M15 13l-6 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
        + `<div class="nb-body"><div class="nb-msg">과업 알림 창(팝업)이 막혀 있어 다른 탭을 보고 있을 때 알림이 뜨지 않습니다.</div>`
        + `<button type="button" class="btn primary sm" data-nbgo>허용 방법</button></div>`
        + `<button type="button" class="win-x in-row" title="닫기" aria-label="닫기" data-nbx>×</button>`; } };
  document.addEventListener('click', e=>{ const t=e.target.closest && e.target.closest('.sy-popbar [data-nbgo],.sy-popbar [data-nbx]'); if(!t) return;
    if(t.dataset.nbx!=null){ try{ localStorage.setItem(DAY_LS, today()); }catch(_){} hide(); return; }
    SY_ALERT.guide(); });
  const start = () => { if(!place()) return;
    paint(); setInterval(paint, 30000);   // 같은 탭에서 로그인 · 로그아웃해도
    addEventListener('sy-popup', paint); document.addEventListener('sy-teams', paint); document.addEventListener('sy-teamdata', paint);   // 관리자 계정(SY_TEAM.noMy)은 과업 알림이 없어 이 안내도 없음 (2026-12-16)
    addEventListener('storage', e=>{ if(e.key==null || /sy_user|sy_popup_ok|sy_popbar_day/.test(e.key)) paint(); });   // 다른 탭에서 재거나 로그인 · ×
    let n=0; const t=setInterval(()=>{ n++; if(n>60){ clearInterval(t); return; } if(!SY.user() || SY_TEAM.noMy() || SY_ALERT.popState()==='yes'){ if(SY_ALERT.popState()==='yes') clearInterval(t); return; }   // 로그인하면 · 아직 모르거나 막혀 있으면 한 번 재어 봄
      if(document.hidden || !place()) return; const r=SY_ALERT.popCheck(); if(r!=null){ clearInterval(t); paint(); } }, 2000); };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', ()=>setTimeout(start, 1500)); else setTimeout(start, 1500);
})();
// ===== 전화번호 · 연락처 칸 공통 (2026-11-28 · 운영팀이 정한 화면 규칙 — CLAUDE.md 8절): 입력 칸에 data-tel 만 붙이면 됨 =====
//  ① 빈 칸을 누르면(들어가면) 010- 이 저절로 · 커서는 그 뒤  ② 치는 동안 - 를 저절로 (SY.phoneTyping — 02 · 031 · 1588 도 자릿수에 맞춰)  ③ 아무것도 더 안 치고 나가면 도로 비움 · 나갈 때 모양을 한 번 더 맞춤
//  값을 읽는 쪽은 그냥 el.value 를 읽으면 됨 (010- 만 든 채 저장을 누르는 경우만 SY.telBlank 로 거름). 예전부터 있던 칸(단체 · 개인 · 분실물)은 저마다 같은 동작을 따로 갖고 있어 그대로 둠
(function(){ const T = e => { const el=e.target; return el && el.matches && el.matches('input[data-tel]') && !el.readOnly && !el.disabled ? el : null; };
  document.addEventListener('focusin', e=>{ const el=T(e); if(!el || el.value) return; el.value='010-'; el.dataset.autop='1'; setTimeout(()=>{ try{ el.setSelectionRange(4,4); }catch(_){} }, 0); });
  document.addEventListener('input', e=>{ const el=T(e); if(!el) return; if(/^delete/.test(e.inputType||'')) delete el.dataset.autop; el.value=SY.phoneTyping(el, e.inputType); });
  document.addEventListener('focusout', e=>{ const el=T(e); if(!el) return; delete el.dataset.autop; if(SY.telBlank(el.value)){ el.value=''; return; } const f=SY.fmtPhone(el.value); if(f) el.value=f; });
})();
// ===== 마감 날짜 + 알림 시각 고르기 (2026-12-01 · 12-02 날짜 칸에 합침 · 12-02 오후 달력을 직접 그림) =====
//  운영팀 「브라우저 달력을 불러오면 시간 고르기가 달력 뒤로 가서 고를 수 없다 → 달력을 직접 그려서 날짜와 시간을 같이 입력」
//  ① 시각을 받는 날짜 칸(.dpick 에 data-timeok · SY.timeAttrs)을 누르면 브라우저 달력 대신 이 창: 위 = 달(‹ 2026년 12월 ›) · 날짜 칸 / 아래 = 시각(시각 없음 · 오전 12시 ~ 오후 11시 · 분 10분 단위) / 「확인」
//     날짜를 바꾸면 그 날짜 칸에 값을 넣고 input · change (그 화면이 예전처럼 저장) → 시각이 바뀌었으면 'sy-time' 이벤트 {ds:날짜 칸의 data-…, time:'14:30' 또는 ''}
//     data-nodue 가 있는 칸은 「마감 없음」(값을 비움 = 예전 달력의 「삭제」 · 단추 글자는 data-nonelab 으로 바꿈) · data-notime 이 있는 칸은 시각 줄 없이 날짜만 (2026-12-17 · 멤버관리 유효기간 「없음으로」)
//  ② 날짜 칸 옆 「14:30」(SY.timeBtn) · 반복 업무의 「12/2(수) 오늘」 글자: 옆에 날짜 칸이 있으면 같은 창, 없으면 시각만
//  화면 가운데 모달(뒤 가림 · 제목 · 오른쪽 위 ×) · ×(Esc · 뒤를 누름) = 바꾸지 않고 닫음
(function(){ let P=null;
  const pad = n => String(n).padStart(2,'0'), ymdOf = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  // 공휴일 = 빨간 글씨 (일요일처럼 · 2026-12-02) — 첫 화면 캘린더(js/portal.js CAL_HOLI) · 단체 화면(js/group/12-quote-stage-list.js HOLIDAYS)과 같은 목록. 해마다 셋 다 더함
  const CP_HOLI = new Set(['2026-01-01','2026-02-16','2026-02-17','2026-02-18','2026-03-02','2026-05-01','2026-05-05','2026-05-25','2026-06-03','2026-07-17','2026-08-17','2026-09-24','2026-09-25','2026-10-05','2026-10-09','2026-12-25',
    '2027-01-01','2027-02-08','2027-02-09','2027-03-01','2027-05-03','2027-05-05','2027-05-13','2027-07-19','2027-08-16','2027-09-14','2027-09-15','2027-09-16','2027-10-04','2027-10-11','2027-12-27']);
  window.syIsHoliday = v => CP_HOLI.has(String(v||''));   // 그 날(2026-12-25)이 공휴일인가 — 견적서 화면이 이용일에 맞는 품목만 보일 때 씀 (2026-12-14 · 토 · 일은 부르는 쪽이 따로 봄)
  const close = () => { if(!P) return; P.wrap.remove(); P=null; };
  const fire = (ds, time, el) => document.dispatchEvent(new CustomEvent('sy-time', {detail:{ds, time, el}}));
  // 2026-12-02 캘린더 일정: 날짜 칸에 data-trange 면 시각이 한 줄 「시간 [시][분] ~ [시][분]」 (24시간제 · 시작이 비면 하루 종일 · 끝은 없어도 됨 · 시작을 고르면 끝 = 1시간 뒤) — 값 '10:00' · '10:00~11:30' · data-ttitle = 창 제목
  //  (운영팀 「오전 오후를 나누지 말고 24시간제 · 시작을 누르면 +1시간으로 끝을 자동 · 시작과 끝을 한 줄에」 · 나의 할일의 알림 시각 한 줄은 그대로)
  const rangeOf = v => { const m=String(v||'').match(/^\s*(\d{1,2}):(\d{2})\s*(?:~\s*(\d{1,2}):(\d{2}))?\s*$/), f=(h,mi)=>SY.timeOk(`${pad(+h)}:${mi}`);
    if(!m || !f(m[1],m[2])) return ['','']; return [f(m[1],m[2]), m[3]!=null ? f(m[3],m[4]) : '']; };
  const rowHTML = (cur, lab, none, k, off, keep) => { const h=cur ? +cur.slice(0,2) : -1, mins=[0,10,20,30,40,50]; let m=cur ? +cur.slice(3) : 0;
    if(!keep) m=Math.floor(m/10)*10; else if(!mins.includes(m)){ mins.push(m); mins.sort((a,b)=>a-b); }   // 캘린더의 예전 값(10:05 등)은 그대로 보임
    return `<div class="cp-time"><span>${lab}</span><select data-cph${k} aria-label="${lab} 시"${off?' disabled':''}><option value="">${none}</option>${Array.from({length:24},(_,i)=>`<option value="${i}"${i===h?' selected':''}>${i<12?'오전':'오후'} ${i%12||12}시</option>`).join('')}</select>`
      + `<select data-cpm${k} aria-label="${lab} 분"${cur && !off?'':' disabled'}>${mins.map(x=>`<option value="${x}"${x===m?' selected':''}>${x ? x+'분' : '정각'}</option>`).join('')}</select></div>`; };
  const minsOf = cur => { const mins=[0,10,20,30,40,50], m=cur ? +cur.slice(3) : 0; if(!mins.includes(m)){ mins.push(m); mins.sort((a,b)=>a-b); } return mins; };   // 예전 값(10:05 등)은 그대로 보임
  const hSel = (k, cur, none, off, lab) => { const h=cur ? +cur.slice(0,2) : -1;
    return `<select data-cph${k} aria-label="${lab} 시"${off?' disabled':''}><option value="">${none}</option>${Array.from({length:24},(_,i)=>`<option value="${i}"${i===h?' selected':''}>${pad(i)}시</option>`).join('')}</select>`; };
  const mSel = (k, cur, off, lab) => { const m=cur ? +cur.slice(3) : 0;
    return `<select data-cpm${k} aria-label="${lab} 분"${cur && !off?'':' disabled'}>${minsOf(cur).map(x=>`<option value="${x}"${x===m?' selected':''}>${pad(x)}분</option>`).join('')}</select>`; };
  const timeHTML = (cur, range) => { if(!range) return rowHTML(cur, '알림', '시각 없음', '', false, false); const [a,b]=rangeOf(cur);
    return `<div class="cp-time cp-range"><span>시간</span>${hSel('', a, '하루 종일', false, '시작')}${mSel('', a, false, '시작')}<i>~</i>${hSel('2', b, '없음', !a, '끝')}${mSel('2', b, !a, '끝')}</div>`; };
  const readOne = (box, k) => { const h=box.querySelector(`[data-cph${k}]`).value; return h==='' ? '' : `${pad(+h)}:${pad(+box.querySelector(`[data-cpm${k}]`).value)}`; };
  // SY.timeSel 칸(span.sy-timesel): 「시」를 고르면 「분」이 켜짐 (위 SY.timeSel)
  document.addEventListener('change', e=>{ const t=e.target, b=t.matches && t.matches('.sy-timesel [data-cph]') && t.closest('.sy-timesel'); if(!b) return; const M=b.querySelector('[data-cpm]'); M.disabled = t.value==='';
    if(t.value==='' || !(b.dataset.tmin || b.dataset.tmax)) return;   // 범위(min · max)가 있으면 그 시에 고를 수 있는 분만 (이미 들어 있던 범위 밖 시각은 그 시를 다시 고르면 그대로)
    const p=n=>String(n).padStart(2,'0'), hh=p(+t.value), lo=b.dataset.tmin||'', hi=b.dataset.tmax||'', keep=b.dataset.tkeep||'', cur=+M.value||0;
    const ok=x=>{ const v=hh+':'+p(x); return v===keep || ((!lo || v>=lo) && (!hi || v<=hi)); }, ms=[0,10,20,30,40,50, ...(keep && keep.slice(0,2)===hh ? [+keep.slice(3)] : [])].filter((x,i,a)=>a.indexOf(x)===i).sort((a,b)=>a-b).filter(ok);
    M.innerHTML=ms.map(x=>`<option value="${x}">${p(x)}분</option>`).join(''); M.value=String(ms.includes(cur) ? cur : ms[0]); });
  const readTime = (box, range) => { const a=readOne(box, ''); if(!range || !a) return a; const b=readOne(box, '2'); return b && b>a ? `${a}~${b}` : a; };   // 끝이 시작보다 앞이면 끝은 뺌
  const gridHTML = () => { const {ym, sel}=P, co=!!(P.pick && P.pick.dataset.closedoff!=null), today=ymdOf(new Date()), [y,mo]=ym.split('-').map(Number), first=new Date(y, mo-1, 1), start=new Date(y, mo-1, 1-first.getDay());
    let h=`<div class="cp-head"><button type="button" data-cpmv="-1" aria-label="이전 달">‹</button><b>${y}년 ${mo}월</b><button type="button" data-cpmv="1" aria-label="다음 달">›</button></div><div class="cp-grid">`
      + ['일','월','화','수','목','금','토'].map((w,i)=>`<span class="cp-w${i===0?' sun':i===6?' sat':''}">${w}</span>`).join('');
    for(let i=0;i<42;i++){ const d=new Date(start); d.setDate(start.getDate()+i); const v=ymdOf(d);
      //  날짜 칸에 data-closedoff = 휴관일(SY_CLOSED) · 고를 수 있는 범위(min · max) 밖은 흐리게 막음 (고객 신청서 · 2026-12-22) · data-closedok="날짜 …" = 휴관일이어도 고를 수 있는 날(앞서 낸 날짜)
      const cl = co && window.SY_CLOSED && SY_CLOSED.has(v) && !String(P.pick.dataset.closedok||'').split(' ').includes(v), off = co && (cl || (P.pick.min && v<P.pick.min) || (P.pick.max && v>P.pick.max));
      h+=`<button type="button" class="cp-d${d.getMonth()!==mo-1?' out':''}${v===today?' today':''}${v===sel?' on':''}${d.getDay()===0 || CP_HOLI.has(v)?' sun':''}${off?' off':''}${cl?' closed':''}" data-cpd="${v}"${off?' disabled':''}${cl?' title="휴관" aria-label="'+d.getDate()+'일 휴관"':CP_HOLI.has(v)?' title="공휴일"':''}>${d.getDate()}${cl?'<i>휴관</i>':''}</button>`; }
    return h+'</div>'; };
  // 2026-12-02 저녁: 날짜 칸 아래에 붙여 띄우던 것 → 화면 가운데 모달(뒤 가림 · 제목 · 오른쪽 위 × · 운영팀 「모달로 뜨게」)
  // 날짜 + 시각 창 (pick = 날짜 칸 · 그 칸이 없으면 시각만)
  const open = (anchor, pick, ds, btn) => { close(); const range=ds.trange!=null, nt=ds.notime!=null, cur=nt ? '' : range ? rangeOf(ds.tval).filter(Boolean).join('~') : SY.timeOk(ds.tval), sel=pick ? (pick.value||'') : '';
    const title = ds.ttitle || (pick ? '마감 날짜 · 알림 시각' : '알림 시각');
    const wrap=document.createElement('div'); wrap.className='calmodal';
    const box=document.createElement('div'); box.className='calpop'+(pick?'':' only-time')+(range?' range':''); box.setAttribute('role','dialog'); box.setAttribute('aria-modal','true'); box.setAttribute('aria-label', title); box.tabIndex=-1;
    P={wrap, box, pick, ds, btn, cur, sel, range, ym:(sel||ymdOf(new Date())).slice(0,7)};
    const two = pick && pick.dataset.nodue!=null;   // 버튼이 하나(확인)면 × 옆으로 (CLAUDE.md 8절 · .win-top — 휴대폰은 아래 그대로)
    box.innerHTML = `<h2 class="cp-title">${SY.esc(title)}</h2><button type="button" class="win-x" title="닫기" aria-label="닫기" data-cpx>×</button>`
      + (pick ? `<div class="cp-cal">${gridHTML()}</div>` : '') + (nt && pick ? '' : timeHTML(cur, range))
      + `<div class="cp-foot row-btns${two?'':' win-top'}">${two ? `<button type="button" class="btn" data-cpnone>${SY.esc(pick.dataset.nonelab||'마감 없음')}</button>` : ''}<button type="button" class="btn primary" data-cpok>확인</button></div>`;
    wrap.appendChild(box); document.body.appendChild(wrap);
    (box.querySelector('.cp-d.on') || box.querySelector('[data-cph]') || box).focus(); };
  const findPick = b => { const ok = x => x && x.dataset.timeok!=null ? x : null;
    return ok(b.parentElement && b.parentElement.querySelector('.dpick[data-timeok]')) || ok(b.previousElementSibling && b.previousElementSibling.querySelector && b.previousElementSibling.querySelector('.dpick[data-timeok]')); };
  // 날짜 칸: 브라우저 달력 대신 (그 화면의 달력 여는 동작보다 먼저 받음 — 문서 맨 위 capture 에서 멈춤)
  const dtxtPick = t => { const p=t && t.parentElement && t.parentElement.querySelector('.dpick'); return p && p.dataset.timeok!=null && !t.dataset.editing ? p : null; };
  ['mousedown','click'].forEach(ev=>document.addEventListener(ev, e=>{ const t=e.target.closest && e.target.closest('.dtxt'), p=dtxtPick(t); if(!p) return;
    e.preventDefault(); e.stopPropagation(); if(ev==='click'){ if(P && P.pick===p) close(); else open(t.closest('.dbox')||t, p, {...p.dataset}, null); } }, true));
  document.addEventListener('keydown', e=>{ const t=e.target.closest && e.target.closest('.dtxt'), p=dtxtPick(t); if(!p || !['Enter',' ','ArrowDown'].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); open(t.closest('.dbox')||t, p, {...p.dataset}, null); }, true);
  // 「14:30」 · 반복 업무의 날짜 글자
  document.addEventListener('click', e=>{ const b=e.target.closest && e.target.closest('.timepick'); if(!b) return; e.preventDefault(); e.stopPropagation(); if(P && P.btn===b){ close(); return; }
    const p=findPick(b); open(p ? (p.closest('.dbox')||b) : b, p, {...(p ? p.dataset : b.dataset), tval:b.dataset.tval||''}, b); }, true);
  document.addEventListener('mousedown', e=>{ if(P && !P.box.contains(e.target) && !(e.target.closest && e.target.closest('.timepick,.dtxt'))) close(); }, true);
  document.addEventListener('change', e=>{ const t=e.target; if(!P || !(t.matches && t.matches('.calpop select'))) return; const B=P.box, q=s=>B.querySelector(s);
    if(t.matches('[data-cph]')) q('[data-cpm]').disabled = t.value==='';
    if(t.matches('[data-cph2]')) q('[data-cpm2]').disabled = t.value==='';
    if(!P.range) return;
    if(t.matches('[data-cph2],[data-cpm2]')){ P.autoEnd=false; return; }   // 끝을 손으로 고르면 그다음부터는 그대로
    const h2=q('[data-cph2]'), m2=q('[data-cpm2]'), a=readOne(B, '');
    if(!a){ h2.value=''; h2.disabled=true; m2.disabled=true; return; }   // 하루 종일이면 끝도 막음
    h2.disabled=false; const b=readOne(B, '2');
    if(P.autoEnd || !b || b<=a){ const H=+a.slice(0,2)+1, M=+a.slice(3); P.autoEnd=true;   // 시작을 고르면 끝 = 1시간 뒤 (23시대면 끝 없음)
      if(H>23){ h2.value=''; m2.disabled=true; return; }
      if(![...m2.options].some(o=>+o.value===M)) m2.add(new Option(pad(M)+'분', String(M)));
      h2.value=String(H); m2.value=String(M); m2.disabled=false; } });
  document.addEventListener('click', e=>{ if(!P || !(e.target.closest && e.target.closest('.calpop'))) return; const T=e.target;
    if(T.closest('[data-cpx]')){ e.preventDefault(); close(); return; }
    const mv=T.closest('[data-cpmv]'); if(mv){ e.preventDefault(); const [y,m]=P.ym.split('-').map(Number), d=new Date(y, m-1+(+mv.dataset.cpmv), 1); P.ym=ymdOf(d).slice(0,7); P.box.querySelector('.cp-cal').innerHTML=gridHTML(); return; }
    const dd=T.closest('[data-cpd]'); if(dd){ e.preventDefault(); if(dd.disabled) return; P.sel=dd.dataset.cpd; if(P.sel.slice(0,7)!==P.ym) P.ym=P.sel.slice(0,7); P.box.querySelector('.cp-cal').innerHTML=gridHTML(); P.box.querySelector(`[data-cpd="${P.sel}"]`)?.focus(); return; }
    const ok=T.closest('[data-cpok]'), none=T.closest('[data-cpnone]'); if(!ok && !none) return; e.preventDefault();
    //  창을 연 사이 그 화면이 다시 그려졌으면(30초마다 받기 등) 같은 이름의 날짜 칸을 다시 찾음 — 떨어져 나간 칸에 넣으면 저장되지 않음
    let {pick}=P; const {ds, btn, cur, sel}=P, same = x => Object.keys(ds).every(k=>k==='tval' || k==='dbox' || x.dataset[k]===ds[k]) && (!pick.id || x.id===pick.id);
    if(pick && !pick.isConnected) pick=[...document.querySelectorAll('.dpick[data-timeok]')].find(same) || pick;
    const oldDate=pick ? (pick.value||'') : '', t=none || !P.box.querySelector('[data-cph]') ? cur : readTime(P.box, P.range), date = none ? '' : sel, range=P.range;
    close();
    if(pick && date!==oldDate && (date || none)){ pick.value=date; pick.dispatchEvent(new Event('input', {bubbles:true})); pick.dispatchEvent(new Event('change', {bubbles:true})); }
    if(none ? cur : (t!==cur && (!pick || date))) fire(ds, none ? '' : t, btn); });   // 마감 없음 = 시각도 뺌
  document.addEventListener('sy-closed', ()=>{ const c=P && P.pick && P.box.querySelector('.cp-cal'); if(c) c.innerHTML=gridHTML(); });   // 휴관일을 늦게 받으면 열린 달력을 다시 그림
  document.addEventListener('keydown', e=>{ if(P && e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); close(); } }, true);
})();
// ===== 담당 여러 명 고르기 (2026-11-30 · SY.whoBtn 이 만든 단추): 누르면 단추 아래에 멤버 체크 목록 · 맨 위 「○○ (기본)」(있을 때) = 아무도 안 고름 =====
//  「확인」 또는 목록 바깥을 누르면 고른 것이 바뀐 때만 'sy-who' 이벤트 · Esc = 바꾸지 않고 닫음 · data-wneed 면 한 명 이상이어야 닫힘
(function(){ let P=null;
  const wall = btn => { try{ return SY.noAdm(JSON.parse(btn.dataset.wall||'[]')); }catch(_){ return []; } };   // 관리자 계정은 후보에서 뺌 (2026-12-11)
  //  내 팀만 보이는 단추(data-wmine)에서 아직 안 보이는 다른 팀 멤버 — 「다른 팀 보기」를 누르면 목록에 더함 (2026-12-05)
  const isMine = btn => btn.dataset.wmine!=null || btn.dataset.wfree!=null;   // 내 팀만 (기본 · 또는 볼 수 있는 팀이 안 정해진 메뉴)
  const mineMore = (btn, shown) => !isMine(btn) ? [] : wall(btn).filter(n=>!shown.includes(n));
  const rows = (btn, all, names, sel) => { const esc=SY.esc, what=btn.dataset.wwhat||'', mn=isMine(btn), A=mn ? wall(btn) : [];
    return all.map(n=>`<label><input type="checkbox" data-wn="${esc(n)}"${sel.includes(n)?' checked':''}><span>${esc(n)}${names.includes(n) || what ? '' : ' ('+esc(mn ? (A.includes(n) ? '다른 팀' : '멤버 아님') : (btn.dataset.wout||'멤버 아님'))+')'}</span></label>`).join('')
      || `<p class="wp-none">${what ? esc(what)+'이(가) 없습니다' : '멤버가 없습니다'}</p>`; };
  const close = apply => { if(!P) return; const {box, btn, ds, start}=P; P=null; box.remove();
    if(!apply) return; const list=[...box.querySelectorAll('input[data-wn]:checked')].map(x=>x.dataset.wn);
    if(ds.wneed && !list.length) return; if(JSON.stringify(list)===JSON.stringify(start)) return;
    document.dispatchEvent(new CustomEvent('sy-who', {detail:{ds, list, el:btn}})); };
  const open = btn => { if(btn.dataset.wteam!=null || btn.dataset.wmine!=null) SY.whoTeam(btn);   // 볼 수 있는 팀으로 좁힌 후보를 지금 팀 자료로 다시 (whoBtn team)
    let sel=[], names=[]; try{ sel=JSON.parse(btn.dataset.wsel||'[]'); names=JSON.parse(btn.dataset.wnames||'[]'); }catch(_){}
    const all=[...new Set([...names, ...sel])], def=btn.dataset.wdef||'', what=btn.dataset.wwhat||'', esc=SY.esc;   // what = 담당이 아닌 것을 고를 때의 이름 (2026-12-04 · 팀 — whoBtn 의 what)
    const box=document.createElement('div'); box.className='whopop'; box.setAttribute('role','dialog'); box.setAttribute('aria-label',(what||'담당')+' 고르기');
    box.innerHTML = (def && !btn.dataset.wneed ? `<label class="wp-def"><input type="checkbox" data-wdefck${sel.length?'':' checked'}><span>${esc(def)} (기본)</span></label>` : '')
      + `<div class="wp-list">${rows(btn, all, names, sel)}</div>`
      + `<div class="wp-foot">${mineMore(btn, all).length ? '<button type="button" class="btn sm" data-wmore>다른 팀 보기</button>' : ''}<button type="button" class="btn sm primary" data-wok>확인</button></div>`;
    document.body.appendChild(box);
    const r=btn.getBoundingClientRect(), bw=box.offsetWidth, bh=box.offsetHeight;
    box.style.left=Math.max(8, Math.min(r.left, innerWidth-bw-8))+'px'; box.style.top=(r.bottom+bh+8>innerHeight && r.top-bh-4>8 ? r.top-bh-4 : r.bottom+4)+'px';
    P={box, btn, ds:{...btn.dataset}, start:sel.slice()}; (box.querySelector('input:checked')||box.querySelector('input'))?.focus(); };
  document.addEventListener('click', e=>{ const b=e.target.closest && e.target.closest('.whopick'); if(!b) return; e.preventDefault(); e.stopPropagation(); const was=P && P.btn===b; close(true); if(!was && !b.disabled) open(b); }, true);
  document.addEventListener('mousedown', e=>{ if(P && !P.box.contains(e.target) && !(e.target.closest && e.target.closest('.whopick'))) close(true); }, true);
  document.addEventListener('change', e=>{ if(!P || !P.box.contains(e.target)) return; const t=e.target;
    if(t.dataset.wdefck!=null && t.checked) P.box.querySelectorAll('input[data-wn]').forEach(x=>{ x.checked=false; });
    if(t.dataset.wn!=null && t.checked && P.btn.dataset.wone) P.box.querySelectorAll('input[data-wn]').forEach(x=>{ if(x!==t) x.checked=false; });   // 한 명만 (whoBtn one)
    if(t.dataset.wn!=null){ const d=P.box.querySelector('[data-wdefck]'); if(d) d.checked=!P.box.querySelector('input[data-wn]:checked'); } });
  document.addEventListener('click', e=>{ if(P && e.target.closest && e.target.closest('.whopop [data-wok]')){ e.preventDefault(); close(true); } });
  document.addEventListener('click', e=>{ const m=P && e.target.closest && e.target.closest('.whopop [data-wmore]'); if(!m) return; e.preventDefault();   // 다른 팀 보기 — 체크는 그대로 두고 모두
    const L=P.box.querySelector('.wp-list'), on=[...L.querySelectorAll('input[data-wn]:checked')].map(x=>x.dataset.wn), shown=[...L.querySelectorAll('input[data-wn]')].map(x=>x.dataset.wn);
    const A=wall(P.btn), all=[...new Set([...shown, ...A])]; L.innerHTML=rows(P.btn, all, A, on); m.remove(); (L.querySelector('input:checked')||L.querySelector('input'))?.focus(); });
  document.addEventListener('keydown', e=>{ if(P && e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); close(false); } }, true);
  addEventListener('scroll', e=>{ if(P && !P.box.contains(e.target)) close(true); }, true); addEventListener('resize', ()=>close(true));
})();
// ===== 고르기 칸의 「다른 팀 보기…」 (2026-12-05 · SY.teamPick): 고르면 나머지 멤버를 그 칸에 더하고 앞 값으로 되돌림 · 칸을 다시 펼침 =====
(function(){
  const prev = e => { const s=e.target; if(s && s.tagName==='SELECT' && s.querySelector('option[value="__allteam"]')) s.dataset.syPrev=s.value; };
  document.addEventListener('focusin', prev, true); document.addEventListener('pointerdown', prev, true);
  document.addEventListener('input', e=>{ const s=e.target; if(s && s.tagName==='SELECT' && s.value==='__allteam') e.stopImmediatePropagation(); }, true);   // change 앞에 오는 input 도 화면에 가지 않게
  document.addEventListener('change', e=>{ const s=e.target; if(!s || s.tagName!=='SELECT') return; if(s.value!=='__allteam'){ if(s.dataset.syPrev!=null) s.dataset.syPrev=s.value; return; } e.stopImmediatePropagation();
    const o=s.querySelector('option[value="__allteam"]'); let A=[]; try{ A=JSON.parse(o.dataset.all||'[]'); }catch(_){}
    const has=new Set([...s.options].map(x=>x.value)); A.filter(n=>!has.has(n)).forEach(n=>{ const x=document.createElement('option'); x.value=n; x.textContent=n; s.insertBefore(x, o); });
    const back = s.dataset.syPrev!=null ? s.dataset.syPrev : ([...s.options].find(x=>x.defaultSelected)||{}).value;   // 앞 값을 못 적었으면 처음 그린 값
    o.remove(); s.value=back==null ? '' : back; if(s.selectedIndex<0) s.selectedIndex=0;
    try{ s.showPicker(); }catch(_){} }, true);
})();
