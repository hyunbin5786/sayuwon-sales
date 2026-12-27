// ▣ js/work/07-settings-start.js — 설정 창(근무자 · 근무 자리 · 변경 사유) · 알림 · 창 열고 닫기 · 누르기 · 시작 — 여기서 묶음이 닫힘 })()
  // ---------- 설정 (근무자 · 근무 자리 · 변경 사유) ----------
  let cd=null, cfgBase='';
  const cfgSnap = () => JSON.stringify(cd);
  const wmDirty = () => !!(window.SY_WM && SY_WM.isDirty && SY_WM.isDirty());
  const cfgDirty = () => $('#cfgSave').classList.toggle('dirty', cfgSnap()!==cfgBase || wmDirty());
  //  설정 + 근무유형 한 창 (2026-12-09 운영팀 「설정이랑 근무유형을 하나로 합치자 · 근무일정표가 안 만들어져도 근무유형이 보여지도록」): 근무 기본(js/workmem.js)의 세 항목을 이 창 맨 앞에 끼움 — 근태 관리자(와 관리자 계정)에게만 보임 · 「저장」 하나로 둘 다 저장
  async function cfgOpen(sec){ await memP; await load({mem:1});   /* 창을 열기 직전에 새로 받음 — 다른 사람이 방금 더한 구분 · 사유를 옛 목록으로 덮어쓰지 않게 (2026-12-15) */ const def = n => (cfg.staff||[]).find(s=>s.name===n)||{};
    //  구분 = 지금 보고 있는 달의 구분 (2026-12-02 운영팀 「설정에서 구분을 변경했을 때 캘린더에 바로바로」) · 근무자의 구분은 이름이 같은 그 달 구분으로 맞춤
    const P=clone(W ? mpos() : posList()), toM = id => { if(!id || P.some(p=>p.id===id)) return id||''; const nm=(posList().find(p=>p.id===id)||{}).name; return (P.find(p=>p.name===nm)||{}).id || id; };
    const DF=attDef();
    cd={attIn:DF.in, attOut:DF.out, staff:roster().map(n=>({name:n, show:def(n).show||'', pos:toM(def(n).pos), t:String(def(n).t||'')})), out:(cfg.out||[]).filter(n=>memNames.includes(n)), pos:P, reasons:reasons().slice()};
    $('#defIn').value=DF.in; $('#defOut').value=DF.out;
    const M=$('#cfgModal'); let wm=false; if(window.SY_WM && SY_WM.mount && wmSee()){ try{ wm=await SY_WM.mount(M, {onDirty:()=>cfgDirty(), onErr:m=>showErr('#cfgErr', m)}); }catch(_){ wm=false; } }
    ['wmteam', 'wmmem'].forEach(k=>{ const s=M.querySelector('[data-sec="'+k+'"]'); if(!s) return; if(wm) delete s.dataset.hide; else s.dataset.hide='1'; });
    { const s=M.querySelector('[data-sec="fixst"]'); if(W){ delete s.dataset.hide; fixDraw(); } else s.dataset.hide='1'; }   // 「확정 · 초기화」 = 이 달 팀마다 확정 현황 + 확정 취소 · 초기화 (js/work/05-rules.js fixDraw · 2026-12-22)
    cfgBase=cfgSnap(); cfgDraw(); showErr('#cfgErr', ''); SY.setWin(M); SY.setShow(M, wm && sec ? sec : 'pos'); openM('#cfgModal'); }   // 2026-12-12 운영팀 「구분을 따로 하나로 빼기 · 근무유형은 멤버관리에서만 · 근무자탭은 없애기」: 항목 = 구분 · 팀 기본 구분 · 멤버 근무유형 · 변경 사유 — 근무유형을 만들고 고치는 칸(wmtype)과 「근무자」 항목을 뺌(근무자 자료 cfg.staff · cfg.out 은 그대로 두고 저장 때 그대로 다시 적음 · 읽는 곳도 그대로)   // 2026-12-09 운영팀: 「기본 근무 시각」 항목 없앰(근무유형마다 시각이 달라서 · 저장된 값 attIn · attOut 은 그대로 — 근무유형이 없는 사람의 기본) · 「구분」은 「팀 기본 구분」 항목 안으로 · 순서 = 구분 · 팀 기본 구분 → 멤버 근무유형   // 사이드바 설정 창 (헌법 열둘)
  const upBtn = (k, i) => i ? `<button type="button" class="wk-x" data-up="${k}" data-i="${i}" title="위로" aria-label="위로">↑</button>` : `<span class="wk-x"></span>`;
  const wmPos = () => { if(window.SY_WM && SY_WM.setPos && cd) SY_WM.setPos(cd.pos.map(p=>({id:p.id, name:String(p.name||'').trim()})).filter(p=>p.name)); };   // 고치는 중인 구분을 팀 기본 구분 · 멤버 근무유형의 고르기에 바로
  function cfgDraw(){ const P=cd.pos; wmPos();
    //  구분 지우기 = 팀 목록(근무 기본 창)과 같은 쓰레기통 아이콘 (2026-12-27 운영팀 · 전체 QA 질문)
    $('#cfgPos').innerHTML = P.map((p,i)=>`<li data-i="${i}">${SY.dragHandle()}<input data-cp="${i}" value="${esc(p.name)}" data-ime="ko" maxlength="16"><button type="button" class="ic-btn" data-del="pos" data-i="${i}" title="구분 지우기" aria-label="${esc(p.name)} 지우기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg></button></li>`).join('');
    $('#cfgWhy').innerHTML = cd.reasons.map((r,i)=>`<li data-i="${i}">${SY.dragHandle()}<input data-cw="${i}" value="${esc(r)}" data-ime="ko" maxlength="30"><button type="button" class="wk-x" data-del="reasons" data-i="${i}" title="빼기" aria-label="${esc(r)} 빼기">×</button></li>`).join('');
    cfgDirty(); }
  $('#cfgModal').addEventListener('input', e=>{ const t=e.target, d=t.dataset; if(!cd) return;
    if(t.id==='defIn') cd.attIn=t.value; else if(t.id==='defOut') cd.attOut=t.value; else if(d.cp!=null) cd.pos[+d.cp].name=t.value; else if(d.cw!=null) cd.reasons[+d.cw]=t.value; else return; cfgDirty(); });
  $('#cfgModal').addEventListener('change', e=>{ const t=e.target, d=t.dataset; if(cd && d.cp!=null) wmPos(); });
  $('#cfgModal').addEventListener('click', e=>{ const u=e.target.closest('[data-up]'), x=e.target.closest('[data-del]'); if(!cd) return;
    if(u){ const L=cd[u.dataset.up], i=+u.dataset.i; [L[i-1], L[i]]=[L[i], L[i-1]]; cfgDraw(); }
    if(x){ cd[x.dataset.del].splice(+x.dataset.i, 1); cfgDraw(); } });
  //  순서 바꾸기 = 끌어서 (2026-12-12 운영팀 「버튼이 아니라 · 우리가 쓰던 ui 로」 · 헌법 스물셋 SY.sortable) — 구분 · 변경 사유 둘 다 · 「저장」을 눌러야 저장(노란 점)
  [['#cfgPos', 'pos'], ['#cfgWhy', 'reasons']].forEach(([q, k])=>SY.sortable($(q), {item:'li', onEnd:rows=>{ if(!cd) return; const L=cd[k]; cd[k]=rows.map(r=>L[+r.dataset.i]).filter(x=>x!==undefined); cfgDraw(); }}));
  $('#posAddBtn').onclick = () => { const v=$('#posAdd').value.trim(); if(!v) return; if(cd.pos.some(p=>p.name.trim()===v)){ showErr('#cfgErr', '이미 있는 구분입니다.'); return; } showErr('#cfgErr', ''); cd.pos.push({id:'p'+opsId().slice(-6), name:v}); $('#posAdd').value=''; cfgDraw(); };
  $('#posAdd').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#posAddBtn').click(); } });
  $('#whyAddBtn').onclick = () => { const v=$('#whyAdd').value.trim(); if(!v) return; if(!cd.reasons.includes(v)) cd.reasons.push(v); $('#whyAdd').value=''; cfgDraw(); };
  $('#whyAdd').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#whyAddBtn').click(); } });
  const wmDone = () => { if(window.SY_WM && SY_WM.unmount) SY_WM.unmount(); document.dispatchEvent(new CustomEvent('sy-wm')); };   // 근무유형도 저장했으면 창을 닫은 뒤 그 달 근무표에 물음 (sy-wm → wmApply)
  $('#cfgSave').onclick = async () => { const wmD=wmDirty();
    if(cfgSnap()===cfgBase){ if(wmD){ const b0=$('#cfgSave'); b0.disabled=true; try{ await SY_WM.commit(); }catch(e){ showErr('#cfgErr', e.message); return; } finally{ b0.disabled=false; } closeM('#cfgModal', true); toast('저장했습니다.'); wmDone(); return; } closeM('#cfgModal'); return; }
    const ai=normHM(cd.attIn), ao=normHM(cd.attOut);
    if(!ai || !ao){ showErr('#cfgErr', '시각은 08:00 처럼 적어 주세요.'); $(ai ? '#defOut' : '#defIn').focus(); return; }
    if(tMin(ao)<=tMin(ai)){ showErr('#cfgErr', '퇴근 시각이 출근 시각보다 앞입니다.'); $('#defOut').focus(); return; }
    const D0=attDef(), defCh = ai!==D0.in || ao!==D0.out;
    const pos=cd.pos.map(p=>({id:p.id, name:p.name.trim()})).filter(p=>p.name), why=[...new Set(cd.reasons.map(r=>r.trim()).filter(Boolean))];
    if(!pos.length){ showErr('#cfgErr', '구분을 하나 이상 두어 주세요.'); return; }
    if(new Set(pos.map(p=>p.name)).size!==pos.length){ showErr('#cfgErr', '같은 이름의 구분이 둘 있습니다.'); return; }
    if(!why.length){ showErr('#cfgErr', '변경 사유를 하나 이상 두어 주세요.'); return; }
    const out=[...new Set(cd.out)], staff=[...cd.staff.map(s=>({name:s.name, show:s.show.trim(), pos:pos.some(p=>p.id===s.pos) ? s.pos : '', t:s.t})), ...(cfg.staff||[]).filter(s=>out.includes(s.name))];   // 뺀 사람의 기본 자리 · 시각은 남겨 둠 (되살릴 때)
    //  그 달 표의 구분도 같게 (이름표 자료 cells 는 지우지 않음 · 구분 창의 삭제와 같음) — 빠지는 구분에 이름이 있으면 먼저 묻고 · 확정한 달이면 사유
    const M0=W ? mpos().map(p=>({id:p.id, name:p.name})) : null, posCh = !!M0 && JSON.stringify(M0)!==JSON.stringify(pos);
    if(posCh){ const gone=M0.filter(p=>!pos.some(q=>q.id===p.id)), c=namesIn(gone.map(p=>p.id));
      if(c && !(await ask(`「${gone.map(p=>p.name).join('」 · 「')}」 구분을 ${ymLab(ym)} 표에서 지웁니다. 든 이름 ${c}개도 표에서 빠집니다.`, '저장'))) return; }
    const b=$('#cfgSave'); b.disabled=true;
    try{ if(wmD) await SY_WM.commit();
      const next=await putRow(CFG, CFGT, h=>{ h=h||{}; return {...h, staff, out, ...(W && W.posv!==2 ? {} : {pos, posv:2, ...(h.posv===2 ? {} : {pos0:Array.isArray(h.pos) ? h.pos : []})}), reasons:why, why5:1, attIn:ai, attOut:ao, log:[...(h.log||[]), {at:new Date().toISOString(), by:me, what:`설정 저장 (근무자 ${staff.length} · 자리 ${pos.length} · 사유 ${why.length}${defCh ? ` · 기본 출근 ${ai} · 퇴근 ${ao}` : ''})`}].slice(-200)}; }, '근무일정표 설정');
      cfg=next||cfg; closeM('#cfgModal', true); render(); toast('저장했습니다.');
      if(defCh && window.syAtt && window.syAtt.pull) window.syAtt.pull().catch(()=>{});
      if(posCh){ const what=[...M0.filter(p=>!pos.some(q=>q.id===p.id)).map(p=>`삭제 ${p.name}`), ...pos.filter(p=>!M0.some(q=>q.id===p.id)).map(p=>`추가 ${p.name}`), ...pos.filter(p=>M0.some(q=>q.id===p.id && q.name!==p.name)).map(p=>`${M0.find(q=>q.id===p.id).name} → ${p.name}`)];
        await edit(h=>{ h.pos=clone(pos); }, `구분 (설정) · ${what.join(' · ') || '순서'}`); }
      if(wmD) wmDone(); }
    catch(e){ showErr('#cfgErr', errMsg(e)); }
    finally{ b.disabled=false; } };

  // (2026-12-11 「알림」 창을 없앰 — 운영팀 「근태 구분이 필요 없어졌어 · 해당 내용 삭제」: 하나 남았던 「다음 달 근무표 만들기」 알림 · 담당 설정 · 머리줄 종 단추 · 상태 줄의 「담당」 글자 · 저장돼 있던 설정(commondb rules 'work')은 그대로 두고 읽지 않음)

  // ---------- 창 열고 닫기 · 확인 ----------
  function openM(id){ const M=$(id); M.hidden=false; const p=M.querySelector('.panel'); if(p) p.focus(); }
  function closeM(id, force){ const M=$(id); if(M.hidden) return; if(id==='#whyModal' && !force && whyDone){ const f=whyDone; whyDone=null; f(null); } M.hidden=true; }
  let askDone=null;
  //  no: 「취소」 자리 글자 · false 면 「확인」 하나만 (2026-12-17 추가 근무 안내)
  function ask(msg, yes, no){ return new Promise(ok=>{ askDone=ok; $('#askMsg').textContent=msg; $('#askYes').textContent=yes||'확인'; $('#askNo').hidden = no===false; $('#askNo').textContent = typeof no==='string' ? no : '취소'; openM('#askModal'); $('#askYes').focus(); }); }
  const askEnd = v => { const f=askDone; askDone=null; $('#askModal').hidden=true; f && f(v); };
  //  2026-12-03 운영팀 「근무 규칙을 바꿔도 캘린더에 적용이 안 돼」: js/common.js 의 SY.ask 가 페이지를 다 읽은 뒤(DOMContentLoaded) 같은 단추의 onclick 을 덮어써서
  //   이 화면의 확인 창(다시 채우기 · 확정 · 휴가 취소 · 구분 삭제 …)이 「예」를 눌러도 닫히기만 했음 → onclick 대신 addEventListener (SY.ask 쪽은 할 일이 없을 때 창만 닫으므로 같이 돌아도 됨)
  $('#askYes').addEventListener('click', () => askEnd(true)); $('#askNo').addEventListener('click', () => askEnd(false));
  //  × · Esc 로 닫을 때 그 창의 「저장」 에 노란 점(고친 것이 있음)이 있으면 먼저 묻는다 (2026-12-27 전체 QA · 운영팀 「고치는 창을 고친 채 닫으면 묻기」) — 저장 뒤 코드가 닫는 closeM 은 그대로
  async function tryClose(id){ const M=$(id); if(!M || M.hidden) return; if(M.querySelector('.btn.dirty') && !(await ask('저장하지 않은 수정이 있습니다. 닫을까요?', '닫기'))) return; closeM(id); }
  document.querySelectorAll('.pmodal .win-x').forEach(x=>{ x.onclick = () => tryClose('#'+x.closest('.pmodal').id); });
  document.addEventListener('keydown', e=>{ if(e.key!=='Escape') return; if(document.querySelector('.whopop:not([hidden])')) return;
    if(!$('#askModal').hidden){ askEnd(false); return; }
    const open=[...document.querySelectorAll('.pmodal')].filter(m=>!m.hidden && m.id!=='askModal').pop(); if(open){ e.preventDefault(); tryClose('#'+open.id); } });

  // ---------- 누르기 ----------
  //  그날(YYYY-MM-DD)로 · 그 달(YYYY-MM)로 — 달이 바뀌면 그 달 근무표를 다시 읽음
  function goDay(d){ const m=d.slice(0,7), ch=m!==ym; ym=m; selDay = d.length>7 ? d : ''; if(ch){ if(loaded) team=pickTeam(); W=wOf(); medit=false; } urlSet(); render(); if(ch) load(); }
  document.addEventListener('click', e=>{ const t=e.target;
    if(t.closest('#makeBtn')){ makeNow(); return; }
    if(t.closest('#cfgBtn')){ cfgOpen(); return; }
    if(t.closest('#wmBtn')){ if(window.SY_WM && wmSee()) SY_WM.open().catch(er=>toast(errMsg(er))); return; }   // 근무 기본 창 (멤버관리와 같은 창 · js/workmem.js)
    //  주 단추 (2026-12-12): PC = 고른 날을 7일 앞 · 뒤로(그 주에 오늘이 있으면 오늘) — 달이 바뀌면 그 달 근무표로 · 휴대폰 = 예전대로 달 · 「이번 주」 = 오늘
    if(t.closest('#prevM') || t.closest('#nextM')){ const k=t.closest('#prevM') ? -1 : 1;
      if(MOB.matches){ goDay(''+opsYmAdd(ym, k)); return; }
      const L=weekOf(addD(selDay, 7*k)); let g=L.includes(today) ? today : L[0];
      //  달이 걸친 주(11/29 ~ 12/5)에서 첫날의 달 근무표가 없고 다른 달 근무표가 있으면 그 달로 — 있는 근무표 칸이 「근무표 만들기」 에 가려지지 않게 (2026-12-26 전체 QA)
      if(g===L[0]){ const m0=L[0].slice(0,7), m1=L[6].slice(0,7); if(m0!==m1 && !hist(opsWorkId(m0, team)) && hist(opsWorkId(m1, team))) g=L.find(d=>d.slice(0,7)===m1); }
      goDay(g); return; }
    if(t.closest('#thisW')){ goDay(today); return; }
    const pe=t.closest('[data-posedit]'); if(pe){ pgOpen(+pe.dataset.posedit); return; }
    const de=t.closest('[data-dayedit]'); if(de){ dayOpen(de.dataset.dayedit); return; }
    { const ck=t.closest('.wk-chip[data-tm], .wk-rosn[data-tm]'); if(ck && !t.closest('[data-mdel]')){ if(W){ if(ck.matches('.wk-rosn[data-off]')) offToWork(ck); else chipOpen(ck); } return; } }   // 근무 자리 이름표 누르기 = 그날 출퇴근 시각 창 (2026-12-04 · 끌어 옮기기는 그대로)
    if(t.closest('.wk-g .wk-chip')) return;   // 다른 달에 걸친 날의 이름표(보기만)
    const sd=t.closest('[data-sel]'); if(sd){ if(sd.dataset.sel.slice(0,7)!==ym){ goDay(sd.dataset.sel); return; } selDay=sd.dataset.sel; render();
      if(!MOB.matches && !matchMedia('(min-width:1280px)').matches){ const A=$('#attPanel'); if(A.getBoundingClientRect().top>innerHeight*0.6) A.scrollIntoView({behavior:'smooth', block:'start'}); return; }   // 두 열이 안 되는 폭: 아래 2열로
      const D=$('.wk-mday'); if(D && D.getBoundingClientRect().top>innerHeight*0.6) D.scrollIntoView({behavior:'smooth', block:'start'}); return; }
    if(t.closest('#meditBtn')){ medit=!medit; render(); return; }
    const ao=t.closest('[data-atopen]'); if(ao && window.syAtt){ window.syAtt.open(ao.dataset.atopen, selDay); return; }
    const md0=t.closest('[data-mdel]'); if(md0){ moveChip({day:selDay, pos:md0.dataset.mdel, s:md0.dataset.s}, {day:selDay, pos:''}, false); return; } });
  document.addEventListener('change', e=>{ const s=e.target.closest && e.target.closest('[data-madd]'); if(!s || !s.value) return; const n=s.value; s.value='';
    moveChip({day:selDay, pos:'', s:n}, {day:selDay, pos:s.dataset.madd}, false); });
  document.addEventListener('keydown', e=>{ const ck=e.target.closest && e.target.closest('.wk-chip[data-tm], .wk-rosn[data-tm]'); if(ck && W && (e.key==='Enter' || e.key===' ')){ e.preventDefault(); if(ck.matches('.wk-rosn[data-off]')) offToWork(ck); else chipOpen(ck); } });   // 키보드로 이름표 → 그날 시각
  MOB.addEventListener ? MOB.addEventListener('change', render) : MOB.addListener(render);

  // ---------- 시작 ----------
  const paintMemList = () => { $('#memList').innerHTML=memNames.map(n=>`<option value="${esc(n)}">`).join(''); };
  //  멤버 목록 (2026-12-15 운영팀 「멤버관리에서 바뀐 것이 근무일정표에 반영이 안 돼」 — 예전에는 화면을 열 때 한 번만 받았음): 저절로 다시 받을 때마다 같이 받음 · 15초 안에 받았으면 그대로(force 면 꼭) · 바뀌었으면 이름 목록 · 근태 관리자 칸을 다시
  let memAt=0, memBusy=null;
  const memPull = force => { if(memBusy) return memBusy; if(!force && memAt && Date.now()-memAt<15000) return Promise.resolve();
    memBusy=SY.call({action:'members'}).then(j=>{ memAt=Date.now(); const L=[...new Set((j.members||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko'));
      if(L.join('\n')!==memNames.join('\n')){ memNames=L; paintMemList(); admPaint(); } }).catch(()=>{}).finally(()=>{ memBusy=null; }); return memBusy; };
  const memP = memPull(true);
  render(); load();
  //  머리줄(초록 띠) 높이 → --wk-hd: 캘린더 요일 줄 · 2열 상자가 그 바로 아래에 따라붙음 (2026-12-02 · 글자 크기 · 폭이 바뀌어도)
  //  + 캘린더 제목 줄(달 이동 · 단추) 높이 → --wk-th: 요일 줄이 그 아래에 (PC 만 · 휴대폰은 제목 줄이 붙지 않음)
  const hdEl=document.querySelector('body > header'), thEl=$('.wk-panel h2.wk-title'), hdSet=()=>{ const S=document.documentElement.style; S.setProperty('--wk-hd', (hdEl ? hdEl.offsetHeight : 0)+'px'); S.setProperty('--wk-th', (thEl && !MOB.matches ? thEl.offsetHeight : 0)+'px'); };
  hdSet(); if(window.ResizeObserver){ const ro=new ResizeObserver(hdSet); if(hdEl) ro.observe(hdEl); if(thEl) ro.observe(thEl); } addEventListener('resize', hdSet);
  document.addEventListener('sy-att', ()=>load());   // 근태 창에서 찍거나 고치면 2열도 바로
  //  내 팀 · 관리자 직책을 새로 알게 되면(첫 화면을 거치지 않고 열었거나 멤버관리에서 바뀜) 단추(내 팀만)를 다시 맞춤 (2026-12-17)
  document.addEventListener('sy-teams', ()=>{ if(loaded && !syncBusy()) render(); });
  //  다른 창 · 다른 PC 에서 바뀐 것을 저절로 받기 (2026-12-15 운영팀 「나의 할일이 실시간으로 연동되듯 여기에서도」 — 첫 화면 대시보드(js/portal/05-today-due.js)와 같은 길 · 같은 간격)
  //   같은 브라우저의 다른 창이 저장하면 그 순간(SY.live.on · 멤버를 더하고 뺀 것은 SY.live.onMem) · 다른 PC 가 저장하면 약 1초 안(SY.live.onRev) · 20초마다 · 이 창으로 돌아올 때
  //   예전: 60초마다 한 번 + 멤버 목록은 화면을 열 때 한 번뿐 → 멤버관리에서 고친 직후 「근무표 만들기」 · 「초기화」 가 옛 값으로 돌았음
  //   창이 열려 있거나 · 끄는 중이거나 · 칸을 고르는 중이면 미뤘다가(1.5초마다 다시 봄 · 서버에는 묻지 않음) 끝나면 반영 — 손으로 채운 칸은 건드리지 않음(받아서 다시 그리기만 · 근무표에 쓰는 일은 없음)
  const syncBusy = () => { const a=document.activeElement;
    return !!drag || document.documentElement.classList.contains('sy-sorting') || !!document.querySelector('.pmodal:not([hidden]), .sy-set:not([hidden]), .whopop:not([hidden])')
      || !!(a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && a.type!=='checkbox' && a.getClientRects().length); };
  let syncT=0, syncO={};
  function syncSoon(ms, o){ o=o||{}; syncO={force:syncO.force || o.force || o.auto===false, mem:syncO.mem || o.mem}; clearTimeout(syncT);
    syncT=setTimeout(()=>{ if(document.visibilityState!=='visible' || !loaded) return;   // 안 보이는 창은 돌아올 때(visibilitychange) 한 번에
      if(syncBusy()){ syncSoon(1500); return; }
      const q=syncO; syncO={}; load({auto:!q.force, mem:q.mem}); }, ms||0); }
  const syncRel = m => { const id=String(m.t==='del' ? m.id : (m.item||{}).id||''); return m.t==='del' || /^(work|att)/.test(id) || id===OPS_TEAM_ID || id==='calendardb' || (m.item||{}).callType==='휴가'; };   // 근무표가 읽는 줄
  try{ SY.live.on(m=>syncSoon(150, {force:syncRel(m)})); SY.live.onRev(()=>syncSoon(0)); if(SY.live.onMem) SY.live.onMem(()=>syncSoon(150, {mem:1})); }catch(_){}
  setInterval(()=>syncSoon(0), 20000);
  window.addEventListener('focus', ()=>syncSoon(0));
  document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible') syncSoon(0); });
})();
