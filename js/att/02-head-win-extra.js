// ▣ js/att/02-head-win-extra.js — 머리줄 출근 단추 · 창(그날 출근 · 퇴근 · 고치기) · 추가 근무 신청
  // ---------- 머리줄 단추 ----------
  //  2026-12-03 운영팀 「헤더에 출근 시간을 적어주고 그 옆에 퇴근찍기 버튼 · 근태의 내용도 헤더에」: 「출근 08:00」(출근이 있을 때 · 누르면 근태 창) + 「퇴근 찍기」(찍었으면 「퇴근 18:02」 · 누르면 근태 창)
  const hd=document.querySelector('header'), hw=document.createElement('span'); hw.className='att-hd';
  hw.innerHTML='<button type="button" class="att-hin"></button>';
  const hin=hw.querySelector('.att-hin');
  if(hd){ const after=['.smenu-my', '[data-mypop]', '#myOpenBtn', '.me', '.sys-me'].map(s=>hd.querySelector(s)).find(Boolean); if(after) after.after(hw); else hd.appendChild(hw); }   // 「나의 할일」 바로 뒤 (휴대폰 머리줄에서는 숨김 — 아래 첫 화면 캘린더 위 줄)
  //  휴대폰(폭 700 아래 · 2026-12-03 운영팀 「출근찍기랑 퇴근찍기는 모바일에서도 · 퇴근찍기는 캘린더 위에 배치 · 헤더에 넣지 말고」): 첫 화면 캘린더 위에 한 줄 — 「출근 08:00」(누르면 근태 창) + 출근 찍기(출근 · 퇴근이 없을 때) + 퇴근 찍기(찍었으면 「퇴근 18:02」 · 누르면 근태 창)
  const dash=document.getElementById('dash'), mb=document.createElement('div'); mb.className='att-mbar';
  mb.innerHTML='<button type="button" class="att-mt" data-attm="open"></button><button type="button" class="btn primary" data-attm="in">출근 찍기</button>';
  if(dash && !document.documentElement.classList.contains('cal-only')) dash.prepend(mb);
  mb.addEventListener('click', async e=>{ const b=e.target.closest('[data-attm]'); if(!b) return; const k=b.dataset.attm, r=recOf(ME, seoul().d);
    if(k==='open' || r.in){ open(ME, seoul().d); return; }
    b.disabled=true; try{ await punchIn(); } catch(e2){ toast(e2 && e2.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다'); } finally{ b.disabled=false; } });
  function paint(){ const n=seoul(), r=recOf(ME, n.d), tip=`오늘 출근 ${r.in||'-'}`;
    //  머리줄 「출근」 = 늘 「나의 할일」 바로 뒤에 고정 (2026-12-17 운영팀 「출근 버튼은 거기 고정」) — 아직 안 찍었으면 「출근 -」 · 출근 안 한 날 「출근 안 함」 · 누르면 근태 창
    hin.title=tip; hin.hidden=false; hw.hidden=false; hin.classList.toggle('off', !r.in); hin.innerHTML = `출근<b>${esc(r.in || (r.none ? '안 함' : '-'))}</b>`;
    mb.querySelector('.att-mt').innerHTML=`<span>오늘 근태</span>출근 <b>${esc(r.in||(r.none ? '안 함' : '-'))}</b>`; mb.querySelector('.att-mt').title=tip;
    mb.querySelector('[data-attm="in"]').hidden = !!(r.in || r.out || r.none); }
  hw.addEventListener('click', e=>{ if(e.target.closest('button')) open(ME, seoul().d); });

  // ---------- 창 (그날 출근 · 퇴근 · 고치기) ----------
  const M=document.createElement('div'); M.className='att-modal'; M.hidden=true;
  //  2026-12-03 운영팀 「근무일정표 2열의 출근 퇴근 ui 가 마음에 들어 · 헤더의 퇴근찍기 ui 도 그렇게」: 날짜 / 지금 시각(크게 · 오늘 · 내 것일 때) / 출근 · 퇴근 두 칸(누르면 시각 고르기) / 찍기 단추(가로로 꽉)
  //  제목 옆 「?」 = 출근 · 퇴근이 찍히는 과정 (헌법 열하나 · 설정의 기본 출근 · 퇴근 시각을 읽어 씀 · helpText)
  M.innerHTML=`<section class="att-win" style="--win-top-w:70px" role="dialog" aria-modal="true" aria-labelledby="attT" tabindex="-1"><h2 class="sy-ttl"><span id="attT">근태</span><button type="button" class="sy-help" id="attHelpBtn" aria-label="출근 · 퇴근이 찍히는 과정">?</button></h2><button type="button" class="win-x" title="닫기" aria-label="닫기">×</button>
    <div class="att-nav"><button type="button" data-attmv="-1" aria-label="전날">‹</button><b id="attD"></b><button type="button" data-attmv="1" aria-label="다음날">›</button></div>
    <div class="att-now" id="attNow" hidden></div>
    <div class="att-ios"><label class="att-io" id="attInBox"><span>출근</span><input id="attIn" data-tp="1" inputmode="numeric" placeholder="--:--" autocomplete="off"></label>
      <div class="att-io" id="attOutBox" hidden><span>퇴근</span><input id="attOut" data-tp="1" inputmode="numeric" placeholder="--:--" autocomplete="off" aria-label="퇴근"><button type="button" class="btn sm" id="attOutClr">초기화</button></div>
      <div class="att-io att-oro" id="attOutRo" hidden><span>퇴근</span><b id="attOutV"></b></div></div>
    <div class="att-go" id="attGo"><button type="button" class="btn primary" id="attInNow">출근 찍기</button><button type="button" class="btn" id="attNone">출근 안 함</button><button type="button" class="btn" id="attOtBtn">추가 근무 신청</button><button type="button" class="btn primary" id="attOutNow" hidden>퇴근 찍기</button></div>
    <div class="att-ot" id="attOt" hidden><div class="att-otst" id="attOtSt"></div>
      <div class="att-otf" id="attOtForm" hidden><div class="att-row"><span>퇴근 *</span><div class="att-ott" id="attOtT"></div></div>
        <div class="att-row"><span>사유 *</span><input id="attOtWhy" maxlength="60" data-ime="ko" autocomplete="off" aria-label="추가 근무 사유"></div>
        <p class="att-err" id="attOtErr"></p><div class="att-go"><button type="button" class="btn primary" id="attOtGo">신청</button></div></div></div>
    <div class="att-ot att-lv" id="attLv" hidden><div class="att-row"><span>근무 상태</span><select class="sy-sel" id="attLvK" aria-label="근무 상태"></select></div>
      <div class="att-lvrng" id="attLvRng" hidden></div>
      <div class="att-row" id="attLvTR" hidden><span>시간</span><div class="att-ott" id="attLvT1"></div><i>~</i><div class="att-ott" id="attLvT2"></div></div>
      <div class="att-row" id="attLvMR" hidden><span>메모</span><input id="attLvMemo" maxlength="60" data-ime="ko" autocomplete="off" aria-label="메모"></div>
      <p class="att-err" id="attLvErr"></p><div class="att-go" id="attLvGoR" hidden><button type="button" class="btn primary" id="attLvGo">바꾸기</button></div></div>
    <div class="att-row" id="attWhyRow" hidden><span>사유 *</span><select class="sy-sel" id="attWhy"></select></div>
    <div class="att-row" id="attEtcRow" hidden><span></span><input id="attEtc" maxlength="60" placeholder="사유를 적어 주세요" data-ime="ko" autocomplete="off"></div>
    <p class="att-err" id="attErr"></p>
    <div class="att-btns win-top"><button type="button" class="btn primary" id="attSave">저장</button></div></section>`;
  document.body.appendChild(M);
  const q=s=>M.querySelector(s); let cur={name:ME, d:''}, base='', punchT='';
  const snap=()=>JSON.stringify([q('#attIn').value.trim(), q('#attOut').value.trim()]);
  //  출근 · 퇴근을 고치거나 퇴근을 초기화하면 사유를 꼭 적음 (2026-12-02 운영팀 「퇴근찍기를 다르게 한 사람 · 수정 및 초기화 · 사유를 무조건」 · 「출근을 사용자가 변경할 때에는 사유」)
  //  사유는 고르기 (2026-12-02 운영팀 「퇴근 시간 변경, 출근 시간 변경 사유도 우선 드롭다운으로」) — 무엇을 고쳤는지(출근 · 퇴근 · 퇴근 초기화)에 맞는 것만 · 「기타」는 직접 적기
  const whyOpts=()=>{ const [i0, o0]=JSON.parse(base||'["",""]'), [i1, o1]=JSON.parse(snap()), L=[];
    if(i1!==i0 && !(!i0 && i1===DEF(cur.name, cur.d).in && o1)) L.push(...ATT_WHY.in);   // 퇴근만 넣어 출근이 08:00 으로 저절로 들어간 것은 출근 고침으로 치지 않음
    if(o1!==o0) L.push(...(o0 && !o1 ? ATT_WHY.clr : !o0 && o1===punchT && band(o1) ? ATT_WHY[band(o1)] : ATT_WHY.out));   // 「퇴근 찍기」가 17시 전 · 19시 뒤 → 이른 · 늦은 퇴근 사유
    return [...new Set(L), ATT_ETC]; };
  const dirty=()=>{ const ch=snap()!==base; q('#attSave').classList.toggle('dirty', ch); q('#attWhyRow').hidden=!ch; q('#attOutClr').hidden=true;
    const s=q('#attWhy'), L=ch ? whyOpts() : [], v=s.value;
    if(s.dataset.k!==L.join('|')){ s.dataset.k=L.join('|'); s.innerHTML=`<option value="">고르세요</option>${L.map(x=>`<option${x===v ? ' selected' : ''}>${esc(x)}</option>`).join('')}`; }
    q('#attEtcRow').hidden = !ch || s.value!==ATT_ETC;
    q('#attInBox').classList.toggle('done', !!q('#attIn').value.trim()); q('#attOutBox').classList.toggle('done', !!q('#attOut').value.trim()); };
  const clk=()=>{ const t=new Date(), p=n=>String(n).padStart(2,'0'); return `${p(t.getHours())}:${p(t.getMinutes())}<small>:${p(t.getSeconds())}</small>`; };
  setInterval(()=>{ const c=q('#attNow'); if(!M.hidden && !c.hidden) c.innerHTML=clk(); }, 1000);
  //  「?」 설명 — 지금 설정 값(근무일정표 설정의 기본 출근 · 퇴근)으로 씀
  const hm=m=>`${String(Math.floor(((m%1440)+1440)%1440/60)).padStart(2,'0')}:${String(((m%60)+60)%60).padStart(2,'0')}`;
  const helpText=()=>{ const D=DEF(), i=tm(D.in);
    return `<p><b>출근</b></p><ul><li>그날 처음 운영 시스템을 열면 저절로 적힙니다 (근무표에 근무인 날 · 새벽 4시부터).</li><li>${hm(i+LATE_MIN)}까지 들어오면 ${D.in}(내 근무유형의 출근 시각)으로 적힙니다.</li><li>그 뒤에 처음 들어오면 「계약대로 출근」 인지 「늦게 출근」(시각 · 사유) 인지 묻습니다.</li><li>근무표에 쉬는 날인데 들어오면 출근했는지(휴일 근무) 묻습니다.</li><li>「출근 찍기」 단추도 같습니다.</li><li>출근하지 않았는데 적혔으면 「출근 안 함」을 누릅니다.</li></ul>`
      + `<p><b>추가 근무</b></p><ul><li>퇴근은 계약 시각으로 봅니다. 늦게 퇴근했으면 「추가 근무 신청」 을 남기면, 팀장 · 근태 관리자가 월말에 근무일정표 「월별 근태 관리」 에서 모아 승인합니다.</li></ul>`
      + `<p><b>고치기</b></p><ul><li>출근 칸을 누르면 시각을 고를 수 있고, 고치면 사유를 골라 저장합니다. 수정 기록에 남습니다.</li></ul>`
      + `<p><b>내 출근 시각</b> — 오늘 ${D.in}</p><ul><li>근무일정표에서 그날 이름표에 넣은 시각 → 내 근무유형 → 기본 ${BASE().in} 순서입니다.</li></ul>`; };
  SY.help(q('#attHelpBtn'), helpText);   // ? 에 올리면 · 누르면 공통 말풍선 (헌법 열하나)
  //  근태 설정 (2026-12-04 운영팀 「출근찍기 시간을 개인이 자신에 맞게 · 기본은 8시 출근 6시 퇴근 · 설정에서 수정」): 근태 창의 톱니 · 주소 #att-set → 공통 설정 창(SY.settings · 헌법 열둘) 「출퇴근 시각」
  //   저장 = 사람마다 줄 attp{이름 해시} (통화 구분 「근태」) {name, in, out, log} · 「기본」(비움) = 근무일정표 설정의 기본(처음 08:00 · 18:00) · 근무표에서 그날 이름표에 넣은 시각이 이것보다 먼저 (DEF)
  //   근태 창이 다른 사람의 것을 보이는 중이면 그 사람의 설정 (근무일정표 2열에서 연 창)
  let setApi=null, setWho=ME, setBase='';
  const setSel=k=>setApi && setApi.body.querySelector(`[data-attset="${k}"]`);
  let setDef={in:'', out:''};   // 기본(근무일정표 설정) — 드롭다운에 처음부터 골라져 있고, 그대로면 「기본」(비움)으로 봄 (2026-12-05)
  const setRd=k=>{ const v=SY.timeRead(setSel(k)); return v===setDef[k] ? '' : v; };
  const setSnap=()=>JSON.stringify([setRd('in'), setRd('out')]);
  const setDirty=()=>{ if(setApi) setApi.win.querySelector('[data-attsetsave]').classList.toggle('dirty', setSnap()!==setBase); };
  async function setOpen(name){ setWho=String(name||ME); try{ await pull(); }catch(_){}
    const B=BASE(), P=prefOf(setWho); setDef={in:B.in, out:B.out};
    setApi=SY.settings({id:'attSetWin', title: setWho===ME ? '근태 설정' : `근태 설정 · ${setWho}`, top:'<button type="button" class="btn primary" data-attsetsave>저장</button>',
      sections:[{key:'time', label:'출퇴근 시각', html:`<div class="att-srow"><span>출근</span>${SY.timeSel(P.in, {attrs:'data-attset="in"', def:B.in, label:'출근'})}</div>`
        + `<div class="att-srow"><span>퇴근</span>${SY.timeSel(P.out, {attrs:'data-attset="out"', def:B.out, label:'퇴근'})}</div><p class="att-err" data-attseterr></p>`}]});
    setBase=setSnap(); setDirty(); setApi.open('time'); }
  document.addEventListener('change', e=>{ if(e.target.closest && e.target.closest('#attSetWin')) setDirty(); });
  document.addEventListener('click', async e=>{ const b=e.target.closest && e.target.closest('#attSetWin [data-attsetsave]'); if(!b || !setApi) return;
    const er=m=>{ setApi.body.querySelector('[data-attseterr]').textContent=m||''; }, [i, o]=JSON.parse(setSnap()); er('');
    if(setSnap()===setBase){ setApi.close(); return; }
    { const B=BASE(), I=i||B.in, O=o||B.out; if(tm(O)<=tm(I)){ er('퇴근은 출근보다 늦어야 합니다.'); return; } }
    b.disabled=true;
    try{ await pull(); const id=prefId(setWho), it=items.find(x=>x.id===id && !x.deleted), h=hist(id)||{log:[]}, was=`${h.in||'기본'} ~ ${h.out||'기본'}`, at=new Date().toISOString();
      h.name=setWho; if(i) h.in=i; else delete h.in; if(o) h.out=o; else delete h.out;
      h.log=[...(h.log||[]), {at, by:ME, what:`출퇴근 시각 ${i||'기본'} ~ ${o||'기본'} (전 ${was})`}].slice(-100);
      const item={...(it||{}), id, callType:TYPE, saved:(it && it.saved)||at, takenBy:(it && it.takenBy)||ME, owner:'', summary:`근태 설정 ${setWho}`, history:JSON.stringify(h)};
      delete item.date; delete item.org;
      await SY.call({action:'put', item}); if(SY.live && SY.live.post) SY.live.post({t:'put', item});
      const k=items.findIndex(x=>x.id===id); if(k>=0) items[k]=item; else items.push(item);
      setBase=setSnap(); setDirty(); setApi.close(); paint(); if(!M.hidden) fill(); document.dispatchEvent(new CustomEvent('sy-att', {detail:{name:setWho}})); toast('출퇴근 시각을 저장했습니다'); }
    catch(x){ er(x && x.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((x && (x.code||x.message))||'')); }
    finally{ b.disabled=false; } });
  //  근태 창 제목 옆 설정(톱니) 단추는 없앰 (2026-12-17 운영팀) — 근태 설정은 주소 index.html#att-set · syAtt.setOpen 으로만
  function fill(){ const r=recOf(cur.name, cur.d), n=seoul(), mine=cur.name===ME, td=cur.d===n.d;
    q('#attT').textContent = mine ? '근태' : `근태 · ${cur.name}`; q('#attD').textContent=dlab(cur.d)+(td ? ' 오늘' : '');
    q('#attIn').value=r.in||''; q('#attOut').value=r.out||''; q('#attIn').placeholder = r.none ? '안 함' : '--:--'; q('#attWhy').value=''; q('#attEtc').value=''; q('#attErr').textContent=''; punchT='';
    const now=td && mine; q('#attNow').hidden=!now; if(now) q('#attNow').innerHTML=clk();
    q('#attInNow').hidden = !now || !!r.in || !!r.out; q('#attOutNow').hidden = true;   // 이미 찍은 퇴근은 다시 찍지 않고 퇴근 칸에서 사유와 함께 고침 (2026-12-02)
    q('#attNone').hidden = !r.in || !!r.out;   // 출근이 찍혔는데 실제로는 출근하지 않은 날 (2026-12-04 운영팀 「출근 안함 버튼」) — 퇴근까지 찍은 날은 고치기로
    //  퇴근 = 보기만 (2026-12-17 운영팀 「캘린더를 누르면 이날 몇 시 출근 · 몇 시 퇴근인지」): 승인된 추가 근무 시각 → 적힌 퇴근 → 계약 퇴근(근무유형) · 늦게 퇴근했으면 아래 「추가 근무 신청」(팀장 승인) · 출근한 날만
    { const o=(r.ot && r.ot.st==='승인' && r.ot.out) || r.out || DEF(cur.name, cur.d).out, show=!!r.in && !r.none && (!td || seoul().t>=o); q('#attOutRo').hidden=!show;
      if(show){ q('#attOutV').textContent=o; q('#attOutRo').title = r.ot && r.ot.st==='승인' ? '추가 근무 승인' : r.out ? '적힌 퇴근' : '계약 퇴근 시각'; q('#attOutRo').classList.add('done'); } }
    otPaint(r, mine); lvPaint(mine);
    q('#attGo').hidden = q('#attInNow').hidden && q('#attOutNow').hidden && q('#attNone').hidden && q('#attOtBtn').hidden;   // 「출근 안 함」 · 「추가 근무 신청」 = 한 줄 (2026-12-17 운영팀)
    base=snap(); dirty(); }
  // ---------- 추가 근무 신청 (2026-12-17 운영팀 「퇴근은 기본적으로 계약서상 시간 · 그렇지 않으면 팀장에게 늦게 퇴근했음을 남기고 · 팀장이 그 신청이력을 보고 승인 · 머리줄 출근 단추에서 신청 · 나의 할일로 추가하지 마 · 근무집계에 쌓이고 월말에 팀장이 한번에」) ----------
  //  저장 = 그날 근태 기록 days[날짜].ot {out(신청한 퇴근), why, at, by, st:'신청'|'승인'|'반려', ok:{by, at}} — 과업 · 알림은 만들지 않음 · 승인 · 반려는 근무일정표 「근무 집계」 › 「추가 근무 신청」(js/work/02-summary.js)
  //  내 근태 창에서만 · 관리자 계정은 없음 · 신청 중이면 「신청 취소」 · 반려되면 「다시 신청」
  const OT_ST={'신청':'신청 중', '승인':'승인', '반려':'반려'};
  //  신청 줄의 「수정」 · 「취소」 = 선 그림 아이콘 단추 둘 (2026-12-17 운영팀 「신청 수정과 취소 버튼을 2개 · 글씨가 아니라 아이콘」 · ic-btn · 헌법 열) — 취소는 한 번 더 눌러 확인(빨갛게 바뀜)
  const SVG=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC_ED=SVG('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'), IC_DEL=SVG('<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>');
  const ibs=(ed, del)=>`<span class="att-ibs"><button type="button" class="ic-btn att-ib" ${ed} title="신청 수정" aria-label="신청 수정">${IC_ED}</button><button type="button" class="ic-btn att-ib" ${del} title="신청 취소" aria-label="신청 취소">${IC_DEL}</button></span>`;
  const sureOk=b=>{ if(b.classList.contains('sure')) return true; b.classList.add('sure'); b.title='한 번 더 누르면 취소됩니다'; toast('한 번 더 누르면 신청이 취소됩니다'); return false; };
  function otPaint(r, mine){ const box=q('#attOt'), ot=r.ot, no=!mine || isAdm(); box.hidden = no || !ot; q('#attOtBtn').hidden=true; if(no) return;   // 신청 줄이 없으면 상자를 숨김 · 「추가 근무 신청」 단추는 위 「출근 안 함」 줄에 (2026-12-17)
    q('#attOtForm').hidden=true; q('#attOtErr').textContent=''; q('#attOtGo').textContent='신청';
    q('#attOtSt').innerHTML = ot ? `<span>추가 근무 <b>~ ${esc(ot.out)}</b></span><span class="st${ot.st==='승인' ? ' ok' : ot.st==='반려' ? ' no' : ''}" title="${esc(ot.ok ? `${ot.ok.by} · ${SY.atYmd(ot.ok.at)}` : `사유 ${ot.why||''}`)}">${esc(OT_ST[ot.st]||ot.st)}</span>${ot.st==='신청' ? ibs('data-attoted="1"', 'id="attOtDel"') : ''}` : '';
    q('#attOtBtn').hidden = !!ot && ot.st!=='반려'; q('#attOtBtn').textContent = ot ? '다시 신청' : '추가 근무 신청'; }
  q('#attOtBtn').onclick=()=>{ const D=DEF(cur.name, cur.d), r=recOf(cur.name, cur.d);
    q('#attOtT').innerHTML=SY.timeSel(r.ot ? r.ot.out : hm(tm(D.out)+60), {attrs:'data-attot="1"', label:'추가 근무 끝 시각', def:hm(tm(D.out)+60)});
    q('#attOtWhy').value=(r.ot && r.ot.st==='신청' && r.ot.why)||''; q('#attOtErr').textContent=''; q('#attOtForm').hidden=false; q('#attOt').hidden=false; q('#attOtBtn').hidden=true; q('#attGo').hidden = q('#attInNow').hidden && q('#attOutNow').hidden && q('#attNone').hidden; q('#attOtWhy').focus(); };
  q('#attOtGo').onclick=async()=>{ const b=q('#attOtGo'), C={...cur}, D=DEF(C.name, C.d), t=SY.timeRead(q('[data-attot]')), why=q('#attOtWhy').value.trim(), e=m=>{ q('#attOtErr').textContent=m||''; };
    if(!t){ e('퇴근 시각을 골라 주세요.'); return; }
    if(tm(t)<=tm(D.out)){ e(`계약 퇴근 ${D.out} 보다 늦은 시각을 골라 주세요.`); return; }
    if(!why){ e('사유를 적어 주세요.'); q('#attOtWhy').focus(); return; }
    b.disabled=true; e('');
    try{ await save(C.name, C.d, y=>{ y.ot={out:t, why, at:new Date().toISOString(), by:ME, st:'신청'}; }, `추가 근무 신청 ${t} (계약 ${D.out}) · 사유 ${why}`); fill(); toast('추가 근무를 신청했습니다'); }
    catch(x){ e(x && x.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((x && (x.code||x.message))||'')); }
    finally{ b.disabled=false; } };
  q('#attOtWhy').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); q('#attOtGo').click(); } });
  M.addEventListener('click', e=>{ if(e.target.closest('[data-attoted]')){ q('#attOtBtn').click(); q('#attOtGo').textContent='수정'; } });   // 신청 중인 추가 근무 고치기 = 같은 칸에 지금 값 · 저장하면 다시 「신청」 상태
  M.addEventListener('click', async e=>{ const b=e.target.closest('#attOtDel'); if(!b || !sureOk(b)) return; const C={...cur}; b.disabled=true;
    try{ await save(C.name, C.d, y=>{ if(!y.ot || y.ot.st!=='신청') return false; delete y.ot; }, '추가 근무 신청 취소'); fill(); toast('신청을 취소했습니다'); }
    catch(x){ err(x && x.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다'); b.disabled=false; } });
