// ▣ js/work/07-settings-start.js — 설정 창(근무자 · 근무 자리 · 변경 사유) · 알림 · 창 열고 닫기 · 누르기 · 시작 — 여기서 묶음이 닫힘 })()
  // ---------- 설정 (근무자 · 근무 자리 · 변경 사유) ----------
  let cd=null, cfgBase='';
  const cfgSnap = () => JSON.stringify(cd);
  const wmDirty = () => !!(window.SY_WM && SY_WM.isDirty && SY_WM.isDirty());
  const cfgDirty = () => $('#cfgSave').classList.toggle('dirty', cfgSnap()!==cfgBase || wmDirty());
  //  설정 + 근무유형 한 창 (2026-12-09 운영팀 「설정이랑 근무유형을 하나로 합치자 · 근무일정표가 안 만들어져도 근무유형이 보여지도록」): 근무 기본(js/workmem.js)의 세 항목을 이 창 맨 앞에 끼움 — 근태 관리자(와 관리자 계정)에게만 보임 · 「저장」 하나로 둘 다 저장
  async function cfgOpen(sec){ await memP; const def = n => (cfg.staff||[]).find(s=>s.name===n)||{};
    //  구분 = 지금 보고 있는 달의 구분 (2026-12-02 운영팀 「설정에서 구분을 변경했을 때 캘린더에 바로바로」) · 근무자의 구분은 이름이 같은 그 달 구분으로 맞춤
    const P=clone(W ? mpos() : posList()), toM = id => { if(!id || P.some(p=>p.id===id)) return id||''; const nm=(posList().find(p=>p.id===id)||{}).name; return (P.find(p=>p.name===nm)||{}).id || id; };
    const DF=attDef();
    cd={attIn:DF.in, attOut:DF.out, staff:roster().map(n=>({name:n, show:def(n).show||'', pos:toM(def(n).pos), t:String(def(n).t||'')})), out:(cfg.out||[]).filter(n=>memNames.includes(n)), pos:P, reasons:reasons().slice()};
    $('#defIn').value=DF.in; $('#defOut').value=DF.out;
    const M=$('#cfgModal'); let wm=false; if(window.SY_WM && SY_WM.mount && wmOk()){ try{ wm=await SY_WM.mount(M, {onDirty:()=>cfgDirty(), onErr:m=>showErr('#cfgErr', m)}); }catch(_){ wm=false; } }
    ['wmmem', 'wmtype'].forEach(k=>{ const s=M.querySelector('[data-sec="'+k+'"]'); if(!s) return; if(wm) delete s.dataset.hide; else s.dataset.hide='1'; });
    cfgBase=cfgSnap(); cfgDraw(); showErr('#cfgErr', ''); SY.setWin(M); SY.setShow(M, wm && sec ? sec : 'wmteam'); openM('#cfgModal'); }   // 2026-12-09 운영팀: 「기본 근무 시각」 항목 없앰(근무유형마다 시각이 달라서 · 저장된 값 attIn · attOut 은 그대로 — 근무유형이 없는 사람의 기본) · 「구분」은 「팀 기본 구분」 항목 안으로 · 순서 = 구분 · 팀 기본 구분 → 멤버 근무유형   // 사이드바 설정 창 (헌법 열둘)
  const upBtn = (k, i) => i ? `<button type="button" class="wk-x" data-up="${k}" data-i="${i}" title="위로" aria-label="위로">↑</button>` : `<span class="wk-x"></span>`;
  const wmPos = () => { if(window.SY_WM && SY_WM.setPos && cd) SY_WM.setPos(cd.pos.map(p=>({id:p.id, name:String(p.name||'').trim()})).filter(p=>p.name)); };   // 고치는 중인 구분을 팀 기본 구분 · 멤버 근무유형의 고르기에 바로
  function cfgDraw(){ const P=cd.pos; wmPos();
    $('#cfgStaff').innerHTML = `<thead><tr><th>근무자</th><th>표시 이름</th><th></th></tr></thead><tbody>`
      + (cd.staff.length ? cd.staff.map((s,i)=>`<tr><td class="wk-rn">${esc(s.name)}</td><td><input data-cs="show" data-i="${i}" value="${esc(s.show)}" placeholder="${esc(s.name)}" data-ime="ko" maxlength="12"></td>`
        + `<td hidden><select data-cs="pos" data-i="${i}"><option value="">없음</option>${P.map(p=>`<option value="${esc(p.id)}"${p.id===s.pos?' selected':''}>${esc(p.name)}${P.filter(q=>q.name===p.name).length>1 ? ' '+(P.filter(q=>q.name===p.name).indexOf(p)+1) : ''}</option>`).join('')}</select></td>`
        + `<td class="wk-btns">${upBtn('staff', i)}<button type="button" class="wk-x" data-del="staff" data-i="${i}" title="빼기" aria-label="${esc(s.name)} 빼기">×</button></td></tr>`).join('')
        : `<tr><td colspan="4" class="empty">근무자가 없습니다.</td></tr>`) + `</tbody>`;
    $('#cfgOut').innerHTML = cd.out.length ? `<span class="wk-outl">뺀 사람</span>${cd.out.map((n,i)=>`<button type="button" class="wk-chip off" data-back="${i}" title="다시 근무자로">${esc(n)} ＋</button>`).join('')}` : '';
    $('#cfgPos').innerHTML = P.map((p,i)=>`<li><input data-cp="${i}" value="${esc(p.name)}" data-ime="ko" maxlength="16">${upBtn('pos', i)}<button type="button" class="wk-x" data-del="pos" data-i="${i}" title="빼기" aria-label="${esc(p.name)} 빼기">×</button></li>`).join('');
    $('#cfgWhy').innerHTML = cd.reasons.map((r,i)=>`<li><input data-cw="${i}" value="${esc(r)}" data-ime="ko" maxlength="30">${upBtn('reasons', i)}<button type="button" class="wk-x" data-del="reasons" data-i="${i}" title="빼기" aria-label="${esc(r)} 빼기">×</button></li>`).join('');
    cfgDirty(); }
  $('#cfgModal').addEventListener('input', e=>{ const t=e.target, d=t.dataset; if(!cd) return;
    if(t.id==='defIn') cd.attIn=t.value; else if(t.id==='defOut') cd.attOut=t.value; else if(d.cs) cd.staff[+d.i][d.cs]=t.value; else if(d.cp!=null) cd.pos[+d.cp].name=t.value; else if(d.cw!=null) cd.reasons[+d.cw]=t.value; else return; cfgDirty(); });
  $('#cfgModal').addEventListener('change', e=>{ const t=e.target, d=t.dataset; if(cd && d.cp!=null) wmPos(); if(cd && d.cs){ cd.staff[+d.i][d.cs]=t.value; cfgDirty(); } });
  $('#cfgModal').addEventListener('click', e=>{ const u=e.target.closest('[data-up]'), x=e.target.closest('[data-del]'); if(!cd) return;
    if(u){ const L=cd[u.dataset.up], i=+u.dataset.i; [L[i-1], L[i]]=[L[i], L[i-1]]; cfgDraw(); }
    if(x){ const [g]=cd[x.dataset.del].splice(+x.dataset.i, 1); if(x.dataset.del==='staff' && g && memNames.includes(g.name)) cd.out.push(g.name); cfgDraw(); }   // 멤버를 빼면 「뺀 사람」으로
    const bk=e.target.closest('[data-back]'); if(bk){ const [n]=cd.out.splice(+bk.dataset.back, 1); const s=(cfg.staff||[]).find(x=>x.name===n)||{}; cd.staff.push({name:n, show:s.show||'', pos:s.pos||'', t:String(s.t||'')}); cfgDraw(); } });
  $('#cfgAddBtn').onclick = async () => { const b=$('#cfgAddBtn'); b.disabled=true;
    try{ const n=await addName($('#cfgAdd'), x=>cd.staff.some(s=>s.name===x), '#cfgErr'); if(n){ cd.out=cd.out.filter(x=>x!==n); cd.staff.push({name:n, show:'', pos:'', t:''}); cfgDraw(); } } finally{ b.disabled=false; } };
  $('#cfgAdd').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); $('#cfgAddBtn').click(); } });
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

  // ---------- 알림 (공통 업무 설정 줄 commondb · rules id 'work' {on, owner} — js/promo.js 「만료 알림」과 같은 방식) ----------
  let alOwn='', alBase='';
  const cmHistOf = () => hist(CMID)||{};
  const cmRuleOf = () => ((cmHistOf().rules||[]).find(r=>r.id==='work')) || {};
  //  담당은 근무표 팀마다 따로 (2026-12-04 운영팀 「담당자는 팀마다 달라야 · 그 팀 소속이어야」): rules 'work' 의 ownerBy {팀 id: 이름} · 그 팀 값이 없으면 예전 하나뿐인 owner(팀 없음 근무표도 owner)
  //   후보 = 보고 있는 근무표 팀의 멤버만 · 한 명 · 다음 달 근무표 만들기 공통 업무도 팀마다 하나(js/portal.js · 열쇠 「YYYY-MM|팀 id」)
  function ownOf(R, t){ return t && R.ownerBy && Object.prototype.hasOwnProperty.call(R.ownerBy, t) ? String(R.ownerBy[t]||'') : String(R.owner||''); }
  const alSnap = () => JSON.stringify([$('#alOn').checked, SY.names(alOwn).join(',')]);   // (2026-12-09 퇴근 찍기 과업 · 근태 알림 켜기 · 끄기는 없앰)   // 끝 = 「근태 알림」 켜기 · 끄기 (근무표 변경 · 퇴근 안 찍은 날 · 쉬는 날 출근 확인 — SY_AUTO · 2026-12-04)
  const alDirty = () => $('#alSave').classList.toggle('dirty', alSnap()!==alBase);
  const alPaintOwn = () => { $('#alOwnBox').innerHTML=SY.whoBtn({sel:SY.names(alOwn), names:memNames, only:memNames.filter(n=>inTeam(n, team||'')), outLab:'이 팀 밖', def:'없음 (공통 업무)', attrs:'data-alown="1"', cls:'wk-who sy-sel'}); };
  function alBtnText(){ const R=cmRuleOf(); SY.bell($('#alBtn'), {off:R.on===false, title:R.on===false ? '다음 달 근무표 만들기 알림 (꺼짐)' : `다음 달 근무표 만들기 알림 · 매월 마지막 주 월요일${SY.names(ownOf(R, team||'')).length ? ' · 담당 '+SY.names(ownOf(R, team||'')).join(', ') : ''}`}); }   // 종 아이콘 「알림」 (공통 단추 · 헌법 스물둘)
  function alList(){   // 알림 날짜 표 — 「다음 달 근무표 만들기」 항목 안 (2026-12-04 운영팀 「알림 일정은 없애고 하나로」 · 저장하는 값은 그대로 commondb rules 'work')
    const on=$('#alOn').checked, done=(cmHistOf().done||{}).work||{}, base=today.slice(0,7);
    const L=on ? [0,1,2].map(k=>{ const m=opsYmAdd(base, k), due=opsWorkLastMon(m), nx=opsYmAdd(m, 1), d=done[nx]; return {due, nx, st: opsWorkAllFixed(items, nx) ? '확정됨' : d ? (d.to ? '배정' : '끝냄') : due<=today ? '나감' : '예정', to: d && d.to ? d.to : (SY.names(alOwn).join(', ') || '공통 업무')}; }) : [];
    $('#alList').innerHTML = `<thead><tr><th>알림 날짜</th><th>근무표</th><th>받는 곳</th></tr></thead><tbody>`
      + (L.length ? L.map(a=>`<tr><td>${esc(SY.dateDisp(a.due))}</td><td>${esc(ymLab(a.nx))}</td><td>${esc(a.to)}<small>${a.st}</small></td></tr>`).join('') : `<tr><td colspan="3" class="empty">알림이 꺼져 있습니다.</td></tr>`) + `</tbody>`; }
  $('#alBtn').onclick = async () => { const b=$('#alBtn'); b.disabled=true; try{ const j=await SY.list(); items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]); cfg=hist(CFG)||cfg; }catch(_){} b.disabled=false;
    const R=cmRuleOf(); $('#alOn').checked=R.on!==false; alOwn=ownOf(R, team||''); alPaintOwn();
    showErr('#alErr', ''); alBase=alSnap(); alDirty(); alList(); SY.setWin($('#alModal'), {alerts:['work']}); SY.setShow($('#alModal'), 'set'); openM('#alModal'); };   // 사이드바 설정 창 (헌법 열둘)
  $('#alOn').addEventListener('change', ()=>{ alDirty(); alList(); });
  document.addEventListener('sy-who', e=>{ if(e.detail.ds.alown==null || $('#alModal').hidden) return; alOwn=e.detail.list.join(', '); alPaintOwn(); alDirty(); alList(); });
  $('#alSave').onclick = async () => { if(alSnap()===alBase){ closeM('#alModal'); return; } const B=JSON.parse(alBase), on=$('#alOn').checked, owner=SY.names(alOwn).join(', '), b=$('#alSave'); b.disabled=true;
    try{ if(on!==B[0] || SY.names(alOwn).join(',')!==B[1]){ const what=`다음 달 근무표 만들기 알림 ${on?'켜짐':'꺼짐'} · ${team ? teamLab(team)+' ' : ''}담당 ${owner||'없음'} (근무일정표 화면)`; const tt=team||'';
        await putRow(CMID, CMTYPE, h=>{ h=h||{}; const rules=(Array.isArray(h.rules)?h.rules:[]).map(r=>({...r})), i=rules.findIndex(r=>r.id==='work'), nr={...(i>=0 ? rules[i] : {id:'work', sys:1}), on}; if(tt) nr.ownerBy={...(nr.ownerBy||{}), [tt]:owner}; else nr.owner=owner;
          if(i>=0) rules[i]=nr; else rules.push(nr); return {...h, rules, log:[...(h.log||[]), {at:new Date().toISOString(), by:me, what}].slice(-200)}; }, `공통 업무 알림 · 다음 달 근무표 만들기 알림 ${on?'켜짐':'꺼짐'}`); }
      closeM('#alModal', true); alBtnText(); render(); toast('저장했습니다.'); }
    catch(e){ showErr('#alErr', errMsg(e)); }
    finally{ b.disabled=false; } };

  // ---------- 창 열고 닫기 · 확인 ----------
  function openM(id){ const M=$(id); M.hidden=false; const p=M.querySelector('.panel'); if(p) p.focus(); }
  function closeM(id, force){ const M=$(id); if(M.hidden) return; if(id==='#whyModal' && !force && whyDone){ const f=whyDone; whyDone=null; f(null); } M.hidden=true; }
  let askDone=null;
  function ask(msg, yes){ return new Promise(ok=>{ askDone=ok; $('#askMsg').textContent=msg; $('#askYes').textContent=yes||'확인'; openM('#askModal'); $('#askYes').focus(); }); }
  const askEnd = v => { const f=askDone; askDone=null; $('#askModal').hidden=true; f && f(v); };
  //  2026-12-03 운영팀 「근무 규칙을 바꿔도 캘린더에 적용이 안 돼」: js/common.js 의 SY.ask 가 페이지를 다 읽은 뒤(DOMContentLoaded) 같은 단추의 onclick 을 덮어써서
  //   이 화면의 확인 창(다시 채우기 · 확정 · 휴가 취소 · 구분 삭제 …)이 「예」를 눌러도 닫히기만 했음 → onclick 대신 addEventListener (SY.ask 쪽은 할 일이 없을 때 창만 닫으므로 같이 돌아도 됨)
  $('#askYes').addEventListener('click', () => askEnd(true)); $('#askNo').addEventListener('click', () => askEnd(false));
  document.querySelectorAll('.pmodal .win-x').forEach(x=>{ x.onclick = () => closeM('#'+x.closest('.pmodal').id); });
  document.addEventListener('keydown', e=>{ if(e.key!=='Escape') return; if(document.querySelector('.whopop:not([hidden])')) return;
    if(!$('#askModal').hidden){ askEnd(false); return; }
    const open=[...document.querySelectorAll('.pmodal')].filter(m=>!m.hidden && m.id!=='askModal').pop(); if(open){ e.preventDefault(); closeM('#'+open.id); } });

  // ---------- 누르기 ----------
  document.addEventListener('click', e=>{ const t=e.target;
    if(t.closest('#makeBtn')){ makeNow(); return; }
    if(t.closest('#cfgBtn')){ cfgOpen(); return; }
    if(t.closest('#wmBtn')){ if(window.SY_WM && wmOk()) SY_WM.open().catch(er=>toast(errMsg(er))); return; }   // 근무 기본 창 (멤버관리와 같은 창 · js/workmem.js)
    if(t.closest('#prevM') || t.closest('#nextM')){ ym=opsYmAdd(ym, t.closest('#prevM') ? -1 : 1); if(loaded) team=pickTeam(); W=wOf(); medit=false; selDay=''; urlSet(); render(); load(); return; }
    const pe=t.closest('[data-posedit]'); if(pe){ pgOpen(+pe.dataset.posedit); return; }
    if(t.closest('#posAddG')){ pgOpen(null); return; }
    const de=t.closest('[data-dayedit]'); if(de){ dayOpen(de.dataset.dayedit); return; }
    { const ck=t.closest('.wk-chip[data-tm]'); if(ck && !t.closest('[data-mdel]')){ if(W) chipOpen(ck); return; } }   // 근무 자리 이름표 누르기 = 그날 출퇴근 시각 창 (2026-12-04 · 끌어 옮기기는 그대로)
    if(t.closest('.wk-g .wk-chip')) return;   // 휴무 줄 이름표 = 아무것도 안 함 (2026-12-02 밤 · 끌어 놓기만)
    const sd=t.closest('[data-sel]'); if(sd){ selDay=sd.dataset.sel; render();
      if(!MOB.matches && !matchMedia('(min-width:1280px)').matches){ const A=$('#attPanel'); if(A.getBoundingClientRect().top>innerHeight*0.6) A.scrollIntoView({behavior:'smooth', block:'start'}); return; }   // 두 열이 안 되는 폭: 아래 2열로
      const D=$('.wk-mday'); if(D && D.getBoundingClientRect().top>innerHeight*0.6) D.scrollIntoView({behavior:'smooth', block:'start'}); return; }
    if(t.closest('#meditBtn')){ medit=!medit; render(); return; }
    const ao=t.closest('[data-atopen]'); if(ao && window.syAtt){ window.syAtt.open(ao.dataset.atopen, selDay); return; }
    const md0=t.closest('[data-mdel]'); if(md0){ moveChip({day:selDay, pos:md0.dataset.mdel, s:md0.dataset.s}, {day:selDay, pos:''}, false); return; } });
  document.addEventListener('change', e=>{ const s=e.target.closest && e.target.closest('[data-madd]'); if(!s || !s.value) return; const n=s.value; s.value='';
    moveChip({day:selDay, pos:'', s:n}, {day:selDay, pos:s.dataset.madd}, false); });
  document.addEventListener('keydown', e=>{ const ck=e.target.closest && e.target.closest('.wk-chip[data-tm]'); if(ck && W && (e.key==='Enter' || e.key===' ')){ e.preventDefault(); chipOpen(ck); } });   // 키보드로 이름표 → 그날 시각
  MOB.addEventListener ? MOB.addEventListener('change', render) : MOB.addListener(render);

  // ---------- 시작 ----------
  const paintMemList = () => { $('#memList').innerHTML=memNames.map(n=>`<option value="${esc(n)}">`).join(''); };
  const memP = SY.call({action:'members'}).then(j=>{ memNames=[...new Set((j.members||[]).filter(x=>!x.deleted).map(x=>String(x.name||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko')); paintMemList(); }).catch(()=>{});
  memP.then(()=>admPaint());   // 근태 관리자 드롭다운에 멤버 목록
  render(); load();
  //  머리줄(초록 띠) 높이 → --wk-hd: 캘린더 요일 줄 · 2열 상자가 그 바로 아래에 따라붙음 (2026-12-02 · 글자 크기 · 폭이 바뀌어도)
  //  + 캘린더 제목 줄(달 이동 · 단추) 높이 → --wk-th: 요일 줄이 그 아래에 (PC 만 · 휴대폰은 제목 줄이 붙지 않음)
  const hdEl=document.querySelector('body > header'), thEl=$('.wk-panel h2.wk-title'), hdSet=()=>{ const S=document.documentElement.style; S.setProperty('--wk-hd', (hdEl ? hdEl.offsetHeight : 0)+'px'); S.setProperty('--wk-th', (thEl && !MOB.matches ? thEl.offsetHeight : 0)+'px'); };
  hdSet(); if(window.ResizeObserver){ const ro=new ResizeObserver(hdSet); if(hdEl) ro.observe(hdEl); if(thEl) ro.observe(thEl); } addEventListener('resize', hdSet);
  document.addEventListener('sy-att', ()=>load());   // 근태 창에서 찍거나 고치면 2열도 바로
  document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible' && ![...document.querySelectorAll('.pmodal')].some(m=>!m.hidden)) load(); });
  setInterval(()=>{ if(document.visibilityState==='visible' && !drag && ![...document.querySelectorAll('.pmodal')].some(m=>!m.hidden)) load(); }, 60000);
})();
