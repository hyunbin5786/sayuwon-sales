// ▣ js/att/04-off-auto-leave.js — 출근 안 함 · 쉬는 날 출근 확인 · 자동 출근 · 휴가를 넣으면 근태 관리자에게 보고 창 · 끝
  // ---------- 출근 안 함 · 쉬는 날 출근 확인 (2026-12-04 운영팀 「출근을 안 한건데 찍혔을 수도 · 출근 안함 버튼」 · 「근태 스케줄에는 휴무인데 출근찍기가 된 사람에게 출근한게 맞는지 확인하는 팝업 · 출근 안함인데 사이트를 확인한건지 아니면 출근을 했는데 아직 근태스케줄을 못 바꾼건지」) ----------
  //  출근 안 함 = 그날 출근(in · login · auto)을 지우고 none{by, at, was} 를 남김 → 그날 자동 출근 · 로그인 출근 · 퇴근 찍기 과업이 다시 생기지 않음 · 나중에 출근 · 퇴근을 찍으면 none 은 빠짐
  //  쉬는 날 출근 확인 = 근무표에 그날 근무가 없거나 하루 휴가인데 내 출근이 찍혀 있으면(퇴근 전 · 아직 답하지 않음) 묻는 창 — 「출근함」 = 나의 할일 「근무표 변경」 과업(아래 · 다시 안 물음) / 「출근 안 함」 = 위와 같음 · × = 이 브라우저에서 그날 다시 안 물음
  const MN=document.createElement('div'); MN.className='att-modal'; MN.hidden=true;
  MN.innerHTML=`<section class="att-win" style="--win-top-w:110px" role="dialog" aria-modal="true" aria-labelledby="attNT" tabindex="-1"><h2 id="attNT"></h2><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>
    <p class="att-msq" id="attNQ"></p>
    <div class="att-go col" id="attNOff"><button type="button" class="btn primary" id="attNNo">출근 안 함 · 사이트만 봄</button><button type="button" class="btn primary" id="attNYes">출근함 · 근무표를 아직 못 바꿈</button></div>
    <p class="att-err" id="attNErr"></p>
    <div class="att-btns win-top" id="attNOne"><button type="button" class="btn primary" id="attNGo">출근 안 함</button></div></section>`;
  document.body.appendChild(MN);
  const qn=s=>MN.querySelector(s); let nCur={name:ME, d:'', off:''};
  const nClose=()=>{ if(!MN.hidden && nCur.off){ try{ localStorage.setItem('sy_att_off', nCur.d+'|'+ME); }catch(_){} } MN.hidden=true; };
  qn('.win-x').onclick=nClose;
  MN.addEventListener('mousedown', e=>{ if(e.target===MN) nClose(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !MN.hidden){ e.preventDefault(); e.stopImmediatePropagation(); nClose(); } }, true);
  //  pre = 아직 출근이 안 찍힌 채로 묻기 (쉬는 날 그날 처음 사이트를 열 때 · offAsk · 2026-12-04 운영팀 「쉬는 날에도 저절로 물어 줘」)
  function nShow(name, d, off, pre){ const r=recOf(name, d); nCur={name, d, off:off||'', pre:!!pre}; qn('#attNErr').textContent='';
    qn('#attNT').textContent = off ? '출근 확인' : '출근 안 함';
    qn('#attNQ').textContent = pre ? `근무표에는 ${dlab(d)}이 ${off}로 되어 있습니다. 오늘 출근했나요?`
      : off ? `근무표에는 ${dlab(d)}이 ${off}로 되어 있는데 출근 ${r.in||''}이 찍혔습니다. 출근한 게 맞나요?`
      : `${name!==ME ? `${name}의 ` : ''}${dlab(d)} 출근 ${r.in||''}을 지우고 출근 안 함으로 둘까요?`;
    qn('#attNOff').hidden=!off; qn('#attNOne').hidden=!!off; MN.hidden=false; qn('.att-win').focus(); }
  async function nRun(fn, what, msg, b){ b.disabled=true; qn('#attNErr').textContent=''; const C={...nCur};
    try{ const x=await save(C.name, C.d, fn, what); MN.hidden=true; if(x){ toast(msg); if(!M.hidden) fill(); } else open(C.name, C.d); }
    catch(e){ qn('#attNErr').textContent = e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||''); }
    finally{ b.disabled=false; } }
  const noneFn=y=>{ if(!y.in || y.out) return false; y.none={by:ME, at:new Date().toISOString(), was:y.in}; ['in', 'login', 'auto', 'offOk', 'fix', 'hw', 'late', 'conf'].forEach(k=>{ delete y[k]; }); };
  const noneGo=b=>{ const r=recOf(nCur.name, nCur.d);
    if(nCur.pre){ nRun(y=>{ if(y.in || y.out) return false; y.none={by:ME, at:new Date().toISOString(), was:''}; }, `출근 안 함 (근무표 ${nCur.off} · 처음 접속 ${seoul().t} · 사이트만 봄)`, '출근 안 함으로 두었습니다', b); return; }   // 아직 안 찍힌 날 = 「출근 안 함」만 남김
    nRun(noneFn,`출근 안 함 (찍혔던 출근 ${r.in||'-'}${nCur.off ? ` · 근무표 ${nCur.off} · 사이트만 봄` : ''})${nCur.name!==ME ? ` (${nCur.name})` : ''}`, '출근 안 함으로 두었습니다', b); };
  qn('#attNGo').onclick=()=>noneGo(qn('#attNGo'));
  qn('#attNNo').onclick=()=>noneGo(qn('#attNNo'));
  //  「출근함 · 휴일 근무」 (2026-12-17 되살림 · 예전 「출근함 · 근무표를 아직 못 바꿈」 + 나의 할일 「근무표 변경」 과업은 만들지 않음 — 운영팀 「나의 할일로 추가하지 마」 · 근무 집계에 「휴일근무」 로 보임)
  //   아직 출근이 안 찍힌 채로 물은 것(pre)이면 이어서 출근을 적음 — 근무일과 같은 셈: 내 출근 + 2시간까지 = 내 출근 시각 · 그 뒤 = 출근 시각을 묻는 창(askIn) / 이미 찍힌 것이면 hw · offOk 만 남김
  qn('#attNYes').textContent='출근함 · 휴일 근무';
  qn('#attNYes').onclick=async()=>{ const b=qn('#attNYes'), C={...nCur}; b.disabled=true; qn('#attNErr').textContent='';
    try{ try{ localStorage.setItem('sy_att_off', C.d+'|'+ME); }catch(_){}
      if(C.pre){ const n=seoul(), IN=inAt(n.t); if(!IN){ MN.hidden=true; askIn(n, true, true); return; }
        const x=await save(ME, C.d, y=>{ if(y.in || y.out) return false; y.in=IN; y.login=n.t; y.auto=1; y.hw=1; y.offOk=1; delete y.none; }, `출근 ${IN} (처음 접속 ${n.t} · 근무표 ${C.off} · 휴일 근무)`);
        MN.hidden=true; toast(x ? `출근 ${IN} 으로 적었습니다 · 휴일 근무` : '이미 출근이 있습니다'); return; }
      await save(C.name, C.d, y=>{ if(!y.in) return false; y.hw=1; y.offOk=1; }, `휴일 근무 (근무표 ${C.off} · 출근 ${recOf(C.name, C.d).in||'-'})`);
      MN.hidden=true; toast('휴일 근무로 두었습니다'); }
    catch(e){ qn('#attNErr').textContent = e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||''); }
    finally{ b.disabled=false; } };
  //  쉬는 날인데 출근이 찍혀 있으면(첫 화면 로그인 · 출근 찍기) 출근했는지 묻기 / 쉬는 날 그날 처음 사이트를 열면(출근 · 출근 안 함이 없을 때) 묻기 — × = 이 브라우저에서 그날 다시 안 물음(sy_att_off)
  //   켜기 · 끄기 = 자동 알림 attoff (근무일정표 머리줄 「알림」) · 과업 알림 작은 창(?alert=1)에서는 안 물음 · 관리자 계정은 안 물음
  const offSeen=d=>{ let v=''; try{ v=localStorage.getItem('sy_att_off')||''; }catch(_){} return v===d+'|'+ME; };
  function offCheck(){ if(isAdm() || !autoOn('attoff')) return; const n=seoul(), r=recOf(ME, n.d);
    if(!r.in || r.out || r.none || r.hw || r.offOk || !MN.hidden || !MI.hidden || offSeen(n.d) || /[?&]alert=1/.test(location.search)) return;
    const why=offWhy(n.d); if(why) nShow(ME, n.d, why); }
  function offAsk(n){ if(isAdm() || !autoOn('attoff') || !MN.hidden || !MI.hidden || offSeen(n.d) || /[?&]alert=1/.test(location.search)) return false;
    const why=offWhy(n.d); if(!why) return false; nShow(ME, n.d, why, true); return true; }
  q('#attNone').onclick=()=>nShow(cur.name, cur.d, '');
  q('#attInNow').onclick=async()=>{ const b=q('#attInNow'); b.disabled=true; err('');
    try{ const x=await punchIn(); if(x && !M.hidden) fill(); } catch(e){ fail(e); } finally{ b.disabled=false; } };
  q('#attOutClr').onclick=()=>{ q('#attOut').value=''; dirty(); q('#attWhy').focus(); };
  q('#attEtc').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); q('#attSave').click(); } });   // 퇴근 초기화 = 퇴근 칸을 비움 → 사유 적고 저장 (그러면 나의 할일 「퇴근 찍기」가 다시 생김)
  q('#attSave').onclick=async()=>{ if(snap()===base){ close(); return; } const vo=q('#attOut').value.trim(), vi=q('#attIn').value.trim() || (vo ? DEF(cur.name, cur.d).in : ''), ti=vi ? normT(vi) : '', to=vo ? normT(vo) : '';
    if(ti===null || to===null){ err('시각은 18:30 처럼 적어 주세요.'); return; }
    const sel=q('#attWhy').value, etc=q('#attEtc').value.trim(), why = sel===ATT_ETC ? etc : sel;
    if(!sel){ err('사유를 골라 주세요.'); q('#attWhy').focus(); return; }
    if(!why){ err('사유를 적어 주세요.'); q('#attEtc').focus(); return; }
    const b=q('#attSave'), C={...cur}; b.disabled=true; err(''); let w0={};
    //  수정 기록(log)에 고친 것을 따로 남김 — 근무일정표 「고침 사유」(관리자가 모아 봄 · js/work.js fixOpen)가 읽음
    try{ await save(C.name, C.d, x=>{ w0={in:x.in||'', out:x.out||''}; const was=`${x.in||'-'} → ${x.out||'-'}`; if(ti) x.in=ti; else delete x.in; if(to) x.out=to; else delete x.out; delete x.auto; if(ti || to) delete x.none; x.fix={by:ME, at:new Date().toISOString(), was, why}; }, `고침 출근 ${ti||'-'} · 퇴근 ${to||'-'}${C.name!==ME ? ` (${C.name})` : ''} · 사유 ${why}`,
        ()=>({fix:{d:C.d, name:C.name, was:w0, now:{in:ti||'', out:to||''}, why, kind: sel===ATT_ETC ? '기타' : sel}}));
      close(); toast('저장했습니다'); }
    catch(e){ fail(e); } finally{ b.disabled=false; } };

  // ---------- 자동 출근 ----------
  //  2026-12-09 운영팀 「퇴근찍기 없애기 · 알림과 관련된 것은 모두 삭제」: 「퇴근을 찍지 않은 날」 · 늦은 출근 묻기 · 쉬는 날 출근 확인 창과 「근무표 변경」 과업을 없앰 — 자동 출근은 묻지 않고 조용히 적기만 (쉬는 날 · 하루 휴가 · 관리자 계정은 적지 않음)
  async function auto(){ const n=seoul(), K='sy_att_auto', tag=n.d+'|'+ME; let v=''; try{ v=localStorage.getItem(K)||''; }catch(_){}
    await pull(); paint(); if(isAdm()) return;
    offCheck();   // 쉬는 날인데 이미 출근이 찍힌 경우 (첫 화면 로그인 출근 등)
    if(v===tag || n.h<4) return;
    const mark=()=>{ try{ localStorage.setItem(K, tag); }catch(_){} }, r=recOf(ME, n.d);
    if(r.in || r.out || r.none){ mark(); return; }
    //  쉬는 날 · 하루 휴가: 적지 않고 출근했는지 묻기(offAsk · 2026-12-17 되살림) · 묻지 않았으면 「오늘은 끝」으로 기억하지 않음 — 그날 근무표가 뒤에 채워지거나 바뀌면 다음에 열 때 적히게 (2026-12-10)
    if(!workToday(n.d)){ if(offAsk(n)) mark(); return; }
    //  내 출근 + 2시간 뒤 첫 접속 = 묻는 창 (2026-12-17 되살림 · × 로 닫으면 그날은 다시 안 물음 · 「출근 찍기」로 다시) — 묻는 창을 꺼 두면(자동 알림 attlate) 예전처럼 들어온 시각으로 적음
    let IN=inAt(n.t); if(!IN){ if(autoOn('attlate') && !/[?&]alert=1/.test(location.search)){ mark(); if(MI.hidden && MN.hidden) askIn(n, true); return; } IN=n.t; }
    await save(ME, n.d, x=>{ if(x.in || x.out) return false; x.in=IN; x.login=n.t; x.auto=1; }, `출근 ${IN} (처음 접속 ${n.t} · 자동)`); mark(); }
  // ---------- 휴가를 넣으면 「근태 관리자에게 보고」 창 (2026-12-17 운영팀 「개인이 연차나 휴가를 등록하는 경우 근태 관리자에게 해당 사안을 꼭 보고하라는 팝업」) ----------
  //  본인이 자기 휴가(출장 · 근무 · 휴무 말고 · 연차 · 반차 · 병가 …)를 새로 넣거나 종류 · 날짜를 바꿨을 때 — 근태 창 「근무 상태」 · 근무일정표 이름표 창(js/work/03-leave.js lvPut) · 근태 관리자 = 내 팀들의 근태 관리자(근무일정표 설정 attAdminsBy · 없으면 attAdmins)
  const MR=document.createElement('div'); MR.className='att-modal'; MR.hidden=true;
  MR.innerHTML=`<section class="att-win att-rpt" role="dialog" aria-modal="true" aria-labelledby="attRT" tabindex="-1"><h2 id="attRT">근태 관리자에게 보고</h2>
    <p class="att-msq" id="attRQ"></p><div class="att-go"><button type="button" class="btn primary" id="attRGo">확인</button></div></section>`;
  document.body.appendChild(MR);
  const admOf=()=>{ const c=hist('workcfg')||{}, tH=hist(SY_TEAM.ID), T=tH ? SY_TEAM.of(tH, ME) : [], L=[]; T.forEach(t=>L.push(...SY.names((c.attAdminsBy||{})[t]||''))); if(!L.length) L.push(...SY.names(c.attAdmins||'')); return [...new Set(L)].filter(n=>n!==ME); };
  function lvNotice(kind, d1, d2){ if(!kind || kind==='출장' || kind===OFFK || isAdm()) return; const rng=d2 && d2!==d1 ? `${dlab(d1)} ~ ${dlab(d2)}` : dlab(d1);
    rShow(`<b>${esc(kind)}</b> · ${esc(rng)} 을(를) 등록했습니다.`); }
  //  근무표를 바꾼 것(근무일정표 1열 끌어 옮기기 등 · 근태 관리자가 아닌 사람이 했을 때)도 같은 창 — what = 수정 기록의 글 (2026-12-17)
  function report(what){ if(isAdm()) return; rShow(`근무표를 바꿨습니다 — <b>${esc(what)}</b>`); }
  function rShow(head){ const A=admOf(); MR.querySelector('#attRQ').innerHTML=`${head}<br>근태 관리자${A.length ? `(<b>${esc(A.join(', '))}</b>)` : ''}에게 꼭 보고해 주세요.`;
    MR.hidden=false; MR.querySelector('#attRGo').focus(); }
  const rClose=()=>{ MR.hidden=true; };
  MR.querySelector('#attRGo').onclick=rClose;   // 「확인」 하나만 (2026-12-17 운영팀 · × 없음 · Esc 도 확인과 같음)
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !MR.hidden){ e.preventDefault(); e.stopImmediatePropagation(); rClose(); } }, true);
  window.syAtt={open, lvNotice, report, rec:recOf, idOf, pull, def:DEF, base:BASE, pref:prefOf, setOpen, band, WHY:ATT_WHY, ETC:ATT_ETC, punch:k=>k==='in' ? punchIn() : Promise.resolve(null), get IN(){ return DEF().in; }};
  //  나의 할일 · 첫 화면 오늘까지 · 과업 알림의 「출근 찍기」 · 「퇴근 찍기」 (js/opslib.js opsAttTasks · 2026-12-01): 이름 · 「열기」 = 이 창 / 거기서 찍으면 머리줄도 바로
  document.addEventListener('click', e=>{ if(e.target.closest && e.target.closest('[data-attgo]')){ e.preventDefault(); open(ME, seoul().d); } });
  document.addEventListener('sy-att', ()=>{ pull().then(paint).catch(()=>{}); });
  //  주소 index.html#att (어느 화면이든 #att) = 근태 창 — 나의 할일 · 과업 알림의 「근태」 단추가 그 화면 밖에서 여는 길 (2026-12-01 · 헌법 여덟)
  //  #att-set = 근태 설정 (내 출퇴근 시각 · 2026-12-04 · 자동 알림 모아보기의 「설정 열기」)
  const hashAtt = () => { const h=location.hash; if(h!=="#att" && h!=="#att-set") return; history.replaceState(null, "", location.pathname+location.search); if(h==="#att-set") setOpen(ME); else open(ME, seoul().d); };
  window.addEventListener('hashchange', hashAtt); setTimeout(hashAtt, 0);
  if(SY.live && SY.live.on) SY.live.on(m=>{ if(m && m.item && /^att/.test(m.item.id)){ const i=items.findIndex(x=>x.id===m.item.id); if(i>=0) items[i]=m.item; else items.push(m.item); paint(); } });
  auto().catch(()=>{});
  document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible') auto().catch(()=>{}); });   // 밤새 열어 둔 화면도 다음 날 아침에
})();
