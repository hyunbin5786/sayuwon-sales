// ▣ js/accident/04-guest.js — 접수 칸 정의(ACC_FIELDS) · 화면 설정(OPS_PAGE) · 휴대폰 · 로그인 없이 접수(ACC_GUEST · 접수 끝 화면)
// ---------- 휴대폰 · 로그인 없이 접수 (2026-12-01 · 운영팀 「모바일에서 로그인 없이 · 편하게 등록」 · 분실물 찾기와 같은 방식) ----------
//  로그인하지 않았으면(ACC_GUEST) 접수만: 아래 짧은 칸(ACC_QFIELDS)으로 서버 accAdd · 사진 accImgPut (목록 · 고치기 · 개인정보 보기는 로그인한 사람만 — 서버에 읽는 동작이 없음)
//   담당자 없이 「접수」로 저장 → 첫 화면 공통 업무 「사고 접수」(js/portal.js · 누르면 accident.html?open=) · 로그인한 사람이 열어 저장하면 그 사람이(또는 고른 담당자가) 담당 → 공통 업무에서 빠짐
//  로그인했어도 휴대폰 폭(700px 아래)에서 새로 접수할 때는 같은 짧은 칸 (저장은 예전대로 · 나머지 칸은 저장한 뒤 열어서)
const ACC_GUEST = !opsKey();
let ACC_FIELDS = null;   // 아래 OPS_PAGE.fields (긴 칸 · PC)
const ACC_PLACES = ['소대','쉼자리길','가가빈빈','현암','소요헌','남명','별유동천','소백세심대','몽몽마방','몽몽차방','곡신문','주차장','매표소'];
const OPS_PAGE =
{ key:'accident', title:'사고현황 접수', add:'사고 접수', hint:'', members:true,
    fields:[
      // 묶음 제목의 col = 창의 몇째 열 (2026-11-28 · 단체 화면처럼 3열 · opsboard.js paintForm) — 새로 접수: 개요 | 대상자 | 내용 · 고칠 때: 사고 내용(세 묶음) | 뒤처리 · 보험 | 진행(단계 · 추후과업 · 메모 = #accSide)
      {type:'head', l:'① 사고 발생 · 사고 개요', col:1},
      {w:2, html:()=>`<button type="button" class="btn sm" id="accErpBtn">예약 내역 넣기</button>`},   // 전산의 상품 정보를 붙여 넣는 창 (#accErpModal) → 넣을 수 있는 칸을 채움 (아래 「예약 내역 넣기」)
      {k:'date', l:'사고 일자', type:'date', def:()=>opsToday(), req:()=>!accEd()}, {k:'time', l:'사고 시각', type:'time'},
      {k:'type', l:'구분', type:'select', opts:['부상','시설 파손','분실 · 도난','민원','기타'], def:()=>'부상'},
      {k:'visitType', def:()=>'', html:d=>`<label for="e_visitType">방문 유형</label><select class="sy-sel" id="e_visitType" data-k="visitType"><option value="">선택</option>${[...new Set(['단체','개인','도슨트 투어','몽몽마방 식사','기타', d.visitType].filter(Boolean))].map(o=>`<option${o===d.visitType?' selected':''}>${esc(o)}</option>`).join('')}</select>`},   // 처음에는 「선택」(빈 값)
      {k:'place', l:'사고 장소 (사유원 안)', type:'text', ph:'고르거나 직접 적기 · 예: 소요헌 안 계단', list:ACC_PLACES, req:()=>!accEd()}, {k:'group', l:'방문 단체', type:'text', ph:'단체 이름 (개인이면 비움)'},
      {k:'owner', def:()=>accMe(), html:()=>'<i class="ef-none"></i>'},   // 담당자: 칸은 제목 줄 오른쪽(#accOwnerSel · 아래 「제목 줄의 담당자」) — 여기는 처음 값(접수한 사람)만

      {type:'head', l:'대표 예약자 · 사고 대상자', col:1},
      {k:'booker', l:'대표 예약자 이름', type:'text'}, {k:'bookerPhone', l:'대표 예약자 연락처', ...accTel('대표 예약자 연락처')},
      {k:'bookerSame', w:2, html:d=>`<label class="acc-same"><input type="checkbox" id="accSame"${d.bookerSame?' checked':''}> 사고 대상자가 대표 예약자와 같음</label>`},   // 체크하면 사고 대상자 이름 · 연락처 = 대표 예약자의 것 (적는 대로 따라감 · 아래 「사고 대상자 = 대표 예약자」)
      {k:'person', l:'사고 대상자 이름', type:'text', req:()=>!accEd()}, {k:'phone', l:'사고 대상자 연락처', ...accTel('사고 대상자 연락처'), req:()=>!accEd()},   // 꼭 넣기 = 새로 접수할 때만 (2026-12-01 운영팀 · 예전 사고를 고칠 때는 비어 있어도 저장됨 — 사고 일자 · 장소와 같은 방식)
      {k:'personNote', l:'대상자 비고 (성별 · 연령대 등)', type:'text', w:2},
      {k:'erp', l:'예약 내역 (상품 정보)', type:'textarea', w:2, show:d=>!!String(d.erp||'').trim()},   // 「예약 내역 넣기」로 넣은 글 그대로 (넣은 뒤에만 보임 · 고칠 수 있음)

      {type:'head', l:'사고 내용', col:1},
      {k:'what', l:'사고 내용', type:'textarea', w:2},
      {k:'injury', l:'부상 부위 · 진단', type:'text'}, {k:'staff', l:'현장 대응 직원', type:'text', def:()=>accMe()},
      {k:'action', l:'현장 조치', type:'textarea', w:2},
      {k:'after', l:'이후 경과 (병원 진료 등)', type:'textarea', w:2},
      {k:'witness', l:'목격자 · 동행인', type:'text', w:2},
      {k:'photos', l:'현장 사진 (없어도 됨)', type:'photos', w:2},
      {k:'cctv', l:'사고 장소 CCTV', type:'select', opts:['미확인','있음','없음'], def:()=>'미확인'}, {k:'cctvKept', l:'CCTV 영상 확보', type:'select', opts:['미확인','확보함','미확보','해당 없음'], def:()=>'미확인'},
      {k:'memo', l:'내부 메모', type:'textarea', w:2},

      // 가운데 열 = 진행 단계별 묶음 (2026-11-28 · sec = 그 단계의 순서 1~4 — 지금 단계보다 뒤의 묶음은 접혀 있고 제목을 누르면 펼쳐짐 · 아래 「단계별 묶음 접기」). 저장 이름은 그대로 · 놓인 자리만 바뀜
      {type:'head', l:'② 보험 접수', col:2, sec:1},
      {k:'rcptDate', l:'보험 접수일', type:'date'}, {k:'product', l:'보험 상품명', type:'text', list:['영업배상책임보험','생산물배상책임보험(Ⅰ)']},
      {k:'accNo', l:'사고번호', type:'text'}, {k:'policyNo', l:'증권번호', type:'text'},
      {k:'insCause', l:'사고원인 (보험사 기준)', type:'text', list:['치료비','파손','품질불량','주차장사고']}, {k:'insType', l:'사고유형 (보험사 기준)', type:'text', list:['배상책임','생산물(PL)']},
      {k:'lossObj', l:'손해목적', type:'text', list:['대인(배상책임)','대물(배상책임)']}, {k:'claimAmt', l:'고객 측 청구 금액 (원)', type:'num'},
      {k:'addr', l:'사고 장소 (주소 · 보험사에 낸 것)', type:'text', w:2},
      {k:'claim', l:'고객 요청 사항 · 안내한 내용', type:'textarea', w:2},
      {k:'evidence', l:'확보 자료', type:'text', ph:'진단서 · 영수증 · 사진 등', w:2},

      {type:'head', l:'③ 손해사정사 현장 방문', col:2, sec:2},
      {k:'visitDate', l:'손해사정사 현장 방문일', type:'date'}, {k:'adjuster', l:'위임업체 (손해사정)', type:'text'},
      {k:'visitNote', l:'현장 방문 메모', type:'text', ph:'담당 손해사정사 · 방문 시간', w:2},

      {type:'head', l:'④ 손해사정중', col:2, sec:3},
      {k:'adjDate', l:'손해사정 시작일', type:'date'}, {k:'examiner', l:'심사자', type:'text'},
      {k:'insStatus', l:'보험사 진행상태', type:'text', list:['사고조사','보상종결','면책종결']}, {k:'diagnosis', l:'진단명', type:'text'},

      {type:'head', l:'⑤ 처리 완료', col:2, sec:4},
      {k:'procDate', l:'처리 완료일', type:'date'}, {k:'payout', l:'보험금 (원)', type:'num'},
      {k:'cause', l:'사고 사유', type:'textarea', w:2},
      {k:'prevent', l:'재발 방지 대책', type:'textarea', w:2} ],
    cols:[['date','사고 일시'],['place','장소'],['type','구분'],['status','단계']],
    ownDirty:true,   // 「저장」 노란 점 · 고친 채 닫으면 묻기는 이 화면 것(05-main.js accIsDirty — 메모는 빼고 셈) · 공통 엔진은 손대지 않음 (2026-12-28)
    status:'status', open:ACC_OPEN, summary:d=>`${d.type||''} ${d.place||''} · ${accStatus(d)}`.trim(),
    render:accRender,
    owner:(d, r)=>accOwner(d, r),
    lockBy:row=>accCan(row) ? '' : accOwners(row.d, row.r).join(', '),
    normalize:d=>{ d.status=accStatus(d); if(d.what!=null) d.what=accWhat(d); if(accEd() && !d.owner) d.owner=accOwner(d, editRow.r) || (ACC_GUEST ? '' : accMe()); SY.setOwners(d, accOwners(d, accEd() ? editRow.r : null)); delete d._tasks; delete d._notes; delete d._copy; },
    onField:(k, d)=>{ if(k==='status') accStageDate(d); },
    afterPaint:(f, row, ro)=>{ accSidePaint(row, ro); accSameLock(); accOwnerPaint(ro); accSecPaint(); accDirtyPaint(); const h=document.getElementById('accLock'); if(h){ h.hidden=!ro; h.textContent = ro ? `담당자 ${ro} · 보기와 메모만 됩니다` : ''; } },
    // 저장한 뒤: 새 사고 = 담당자의 나의 할일에 한 건 · 담당자를 바꿨으면 남은 과업을 새 담당자에게 · 처리 완료면 남은 과업을 끝냄
    afterSave:async (nr, was)=>{ accGo=nr.r.id; try{ const o=accOwners(nr.d, nr.r), id=nr.r.id, me=accMe();
        // 처음 접수: 담당자가 접수한 사람 자신이면 과업을 만들지 않는다(2026-11-28 운영팀) — 다른 사람을 담당자로 정해 접수했을 때만 그 사람들에게 「담당자로 지정됨」
        if(!was){ const done=accStatus(nr.d)==='처리 완료', si=ACC_ST.indexOf(accStatus(nr.d)), nw=o.filter(n=>n!==me); let k=0;
          if(!done){ k+=await accFire('new', nr, o); if(nw.length) k+=await accOwnerTask(nr, nw); }
          if(si>0) k+=await accFire('st'+si, nr, o);
          if(k && accEd() && editRow.r.id===id) accSide(); return; }
        const po=accOwners(was.d, was.r);
        const s0=ACC_ST.indexOf(accStatus(was.d)), s1=ACC_ST.indexOf(accStatus(nr.d));
        if(s1===4){ await accTasksClose(id); if(s0!==4) await accFire('st4', nr, o); return; }
        if(!accSame(po, o)){ await accTasksMove(id, po, o); const nw=o.filter(n=>!po.includes(n)); if(nw.length) await accOwnerTask(nr, nw); }   // 남은 과업은 새 담당자들에게 · 새로 든 사람에게만 「담당자로 지정됨」
        if(s1!==s0 && s1>0) await accFire('st'+s1, nr, o);
        if(accEd() && editRow.r.id===id) accSide(); }catch(e){ accFail(e); } },
    afterDel:row=>{ accTasksClose(row.r.id); if(!accEd() || editRow.r.id===row.r.id) openEdit(null); } };
ACC_FIELDS = OPS_PAGE.fields;
// 짧은 칸 (휴대폰 · 로그인 없이) — 저장 이름은 긴 칸과 같음. 서버 accAdd 가 받는 칸도 이것뿐
const ACC_QFIELDS = [
  {k:'date', l:'사고 일자', type:'date', def:()=>opsToday(), req:()=>true}, {k:'time', l:'사고 시각', type:'time'},
  {k:'type', l:'구분', type:'select', opts:['부상','시설 파손','분실 · 도난','민원','기타'], def:()=>'부상'},
  {k:'place', l:'사고 장소', type:'text', ph:'예: 소요헌 안 계단', list:ACC_PLACES, req:()=>true},
  {k:'what', l:'사고 내용', type:'textarea', w:2},
  {k:'person', l:'사고 대상자 이름', type:'text', req:()=>true}, {k:'phone', l:'사고 대상자 연락처', ...accTel('사고 대상자 연락처'), req:()=>true},
  {k:'injury', l:'부상 부위', type:'text', w:2},
  {k:'photos', l:'현장 사진', type:'photos', w:2},
  {k:'staff', l:ACC_GUEST ? '접수자 이름' : '현장 대응 직원', type:'text', w:2, def:()=>accMe()},
  ...(ACC_GUEST ? [] : [{k:'owner', def:()=>accMe(), html:()=>'<i class="ef-none"></i>'}]) ];
let accGDone=false;   // 로그인 없이 접수가 끝났음 → 「접수되었습니다」 화면 (아래 첫 화면)
if(ACC_GUEST) Object.assign(OPS_PAGE, { guest:1, guestList:null, guestAdd:'accAdd', guestImg:'accImgPut', members:false, fields:ACC_QFIELDS, render:()=>{}, lockBy:()=> '', afterSave:()=>{ accGDone=true; },
  afterPaint:()=>{ accSidePaint(null, ''); $('#eTitle').textContent='사고 접수'; $('#eSave').textContent='접수'; accDirtyPaint(); } });

