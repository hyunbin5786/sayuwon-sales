// ===== 분실물 찾기 (lost.html) — 이 페이지의 칸 · 목록 열만. 동작은 js/opsboard.js (운영보조 공통 엔진 · 분실물은 renderLost) =====
// 칸: {k 저장 이름, l 화면 이름, type, req 꼭 넣기, def 처음 값, show 보일 조건, w:2 두 칸 너비, ph 안내 글씨, opts 고르는 값(함수면 그때의 칸 값으로)}
// 2026-11-24: 「분실 신고」와 「습득」을 두 대시보드(2열)로 나눔 — 상태도 따로
//   분실 신고: 찾는 중 · 처리완료        습득: 보관중 · 반환 완료 · 폐기 (습득은 사진 꼭)
//   예전 기록의 상태는 lostStatus() 로 그 구분에 맞게 읽음 (분실 신고의 보관중 → 찾는 중 · 반환 완료/폐기 → 처리완료, 습득의 찾는 중 → 보관중)
// 2026-12-22 (운영팀): 분실 신고는 세 단계 — 찾는 중 · 미반환 종료 · 반환 완료. 예전 「처리완료」는 반환 완료로 봄(저장된 값은 그대로 · 다음에 저장할 때 바뀜).
//   접수일 + 1주일(js/opslib.js opsLostDue · 그날까지 찾는 중)이 지나도록 찾는 중이면 저절로 미반환 종료 — 읽을 때 날짜로 판단(서버 · 저장 값을 한꺼번에 바꾸지 않음)
//   예전 화면(찾는 중 · 처리완료)이 「처리완료」로 저장해도 → 반환 완료 · 이 화면이 저장한 「반환 완료」 · 「미반환 종료」를 예전 화면은 처리완료로 읽음 (둘 다 /반환/)
const LOST_ST = { '습득':['보관중','반환 완료','폐기'], '분실 신고':['찾는 중','미반환 종료','반환 완료'] };
const LOST_AUTO = () => `자동 · ${opsLostCfg().days===7 ? '1주일' : opsLostCfg().days+'일'} 지남`;   // 저절로 미반환 종료가 된 것을 수정 기록에 남길 때 (다음에 저장할 때 · lostAutoNote · 기한은 고객 요청 사안 › 관리)
const lostKind = d => d.kind==='분실 신고' ? '분실 신고' : '습득';
// 2026-11-27: 분실 신고의 person · phone 칸 이름을 「사유원 담당자」 · 「사유원 담당자 연락처」로 (접수한 직원이 들어가는 칸이라 · 저장 이름은 그대로 — 예전 신고도 그대로 보임).
//   물건을 잃어버린 고객은 새 칸 reporter(분실물 신고자) · reporterPhone(분실물 신고자 전화번호)
const lostWho = d => lostKind(d)==='습득' ? '습득자' : '사유원 담당자';
// 새 칸을 보일지: 서버가 13 번부터 고객 이름 · 번호를 로그인 없는 목록에 보내지 않고(lostList) 로그인 없는 접수에서도 받음(lostAdd) — 그 전 서버면 새 칸을 보이지 않음 (로그인 없는 사람에게 새어 나가지 않게 · opsboard.js LOST_RP).
//   이미 값이 있는 신고를 고칠 때는 늘 보임 (칸이 안 보이는 채로 저장하면 값이 빠지므로)
const lostRp = d => lostKind(d)==='분실 신고' && (!!window.LOST_RP || !!d.reporter || !!d.reporterPhone);
// 2026-11-30: 분실 신고의 「방문일」 · 「방문 시간」(visitDate · visitTime · 새로 접수할 때 꼭). 로그인 없이 넣는 접수는 서버가 15 번부터 받음(lostAdd) — 그 전 서버면 로그인하지 않은 사람에게는 칸을 보이지 않음 (적어도 버려지므로 · opsboard.js LOST_VISIT)
const lostVisit = d => lostKind(d)==='분실 신고' && (!lostGuest() || !!window.LOST_VISIT || !!d.visitDate || !!d.visitTime);
const lostNew = () => typeof editRow==='undefined' || !editRow;   // 새로 접수하는 중 (고치는 중이 아님 · opsboard.js editRow)
const lostGuest = () => typeof GUEST!=='undefined' && GUEST;      // 로그인하지 않음
// 표의 「이름 + 아래 줄에 연락처」 칸
const lostNameTel = (n, t) => ({html:`${esc(n||'')}${t ? `${n?'<br>':''}<span class="hint lost-tel">${esc(t)}</span>` : ''}`});   // lost-tel = 번호가 중간에서 줄바뀌지 않게 (css/lost.css · 2026-12-27)
// 정렬 = 날짜(접수일) 내림차순 · 같은 날은 나중에 넣은 것 먼저 (2026-11-24 · 표 · 휴대폰 검색 모두). 날짜 모양이 달라도(2026.11.20 등) 숫자만 비교
const lostDateKey = x => String(x.d.date||'').replace(/\D/g,'').slice(0,8).padEnd(8,'0') + String(x.r.saved||'');
const lostSort = (a, b) => lostDateKey(b).localeCompare(lostDateKey(a));
function lostStatus(d){
  const k=lostKind(d), s=d.status||'';
  if(LOST_ST[k].includes(s) && s!=='찾는 중') return s;
  if(k==='분실 신고'){ if(s==='찾는 중' || !opsLostDone(d)) return opsLostOver(d) ? '미반환 종료' : '찾는 중'; return /미반환|종료/.test(s) ? '미반환 종료' : '반환 완료'; }
  return s==='찾는 중' || !s ? '보관중' : s;
}
// 상태 고르기에 보일 것: 기한이 지난 신고는 찾는 중을 고를 수 없음 (골라도 바로 미반환 종료로 보이므로 · 2026-12-22)
const lostOpts = d => LOST_ST[lostKind(d)].filter(s=>!(s==='찾는 중' && lostKind(d)==='분실 신고' && opsLostOver(d)));
// 저장된 상태는 아직 찾는 중인데 1주일이 지나 미반환 종료로 보이는 신고 → 다음에 저장할 때 수정 기록에 한 줄 (js/opsboard.js B.autoNote)
const lostAutoNote = d => lostKind(d)==='분실 신고' && !opsLostDone(d) && opsLostOver(d) ? `상태 찾는 중 → 미반환 종료 (${LOST_AUTO()})` : '';
// 표의 접수일 칸: 찾는 중인 신고는 아래 줄에 기한 「~ 12/29까지」
const lostDateCell = (v, d) => lostKind(d)==='분실 신고' && opsLostCfg().auto && lostStatus(d)==='찾는 중' && opsLostDue(d) ? {html:`${esc(opsDateLabel(v))}<br><span class="hint lost-due">~ ${esc(opsDateLabel(opsLostDue(d)).replace(/\(.\)$/,''))}까지</span>`} : opsDateLabel(v);
const OPS_PAGE =
{ key:'lost', title:'분실물 찾기', add:'분실물 접수', hint:'', guest:true,   // guest: 로그인 없이 보기 · 접수 (2026-11-24 · opsboard.js GUEST)
    fields:[ {k:'kind', l:'구분', type:'select', opts:['습득','분실 신고'], def:()=>'습득'}, {k:'date', l:'접수일', type:'date', def:()=>opsToday()},
      {k:'item', l:'물품', type:'text', req:1}, {k:'feature', l:'설명', type:'text', ph:'색 · 브랜드 · 안에 든 것', show:d=>lostKind(d)!=='습득'},   // 설명은 분실물 신고만 (습득은 사진으로 · 2026-11-24)
      {k:'photos', l:d=>lostKind(d)==='습득' ? '습득물 사진' : '분실물 사진 (고객이 보내 준 사진 · 없어도 됨)', type:'photos', w:2, req:d=>lostKind(d)==='습득',   // 습득이면 사진 꼭 (찍기 · 고르기 · 붙여넣기 · png / jpeg) — js/opsboard.js 의 photos 칸
        show:d=>lostKind(d)==='습득' || !(typeof GUEST!=='undefined' && GUEST) || !!window.LOST_GUEST_PH},   // 신고에도 사진 (2026-11-26 · 꼭은 아님). 로그인 없이 넣는 신고는 서버가 api 11 부터 사진을 받음 — 예전 서버면 칸을 보이지 않음 (opsboard.js LOST_GUEST_PH)
      {k:'place', l:d=>lostKind(d)==='습득' ? '습득 장소' : '분실 추정 장소', type:'text', w:d=>lostRp(d) && !lostVisit(d) ? 2 : 1},   // 2026-11-30: 신고는 방문일과 같은 줄 (방문일 칸이 안 보일 때만 한 줄을 통째로 — 아래 신고자 두 칸 · 담당자 두 칸이 나란히 놓이게)
      {k:'visitDate', l:'방문일', type:'date', show:d=>lostVisit(d), req:()=>lostNew()},   // 2026-11-30 · 신고만 · 「방문 시간」 칸은 같은 날 없앰(운영팀 — 필요 없는 정보 · 그 사이 적힌 visitTime 값은 기록에 남아 있고 화면 · 복사 글에는 안 나옴)
      // 2026-11-28: 보관 장소는 습득을 새로 접수할 때 꼭 (습득자 연락처와 같은 기준 — 예전 습득 기록을 고칠 때는 비어 있어도 저장됨 · 띄어쓰기만 넣은 것은 빈 것 · 확인은 화면에서만 — 서버 lostAdd 는 물품 · 사진만 봄)
      {k:'storage', l:'보관 장소', type:'text', show:d=>lostKind(d)==='습득', req:d=>lostKind(d)==='습득' && lostNew()},   // 2026-11-27: 습득의 칸 이름 「발견 장소」 · 「보관 위치」 → 「습득 장소」 · 「보관 장소」 (저장 이름 place · storage 는 그대로)
      // 2026-11-27: 분실물 신고자(고객) — 신고만. 2026-12-05 (운영팀): 이름은 없어도 됨 · 전화번호를 새로 접수할 때 꼭 (예전 신고를 고칠 때는 비어 있어도 저장됨 · 010- 만 든 것은 빈 것 — opsboard.js telBlank)
      {k:'reporter', l:'분실물 신고자', type:'text', ph:'물건을 잃어버린 분', show:lostRp}, {k:'reporterPhone', l:'분실물 신고자 전화번호', type:'tel', show:lostRp, ph:'010-0000-0000', req:()=>lostNew(),
        // 2026-11-27: 번호 모양을 맞춤 — 치는 동안 - 를 저절로 넣고(fmt · js/common.js SY.phoneTyping), 000-0000-0000 · 000-000-0000 모양이 아니면 저장을 막음(bad · 비워 두는 것은 됨) — js/opsboard.js
        fmt:'phone', bad:v=>!v || /^\d{3}-\d{3,4}-\d{4}$/.test(v) ? '' : '분실물 신고자 전화번호를 010-0000-0000 처럼 넣어 주세요 (지금: '+v+')'},
      // 2026-11-24: 구분에 따라 이름이 바뀜 (분실물 신고 = 사유원 담당자(2026-11-27 · 예전 이름 신고자) · 분실물 습득 = 습득자)
      //   꼭 넣기: 습득자 이름 · 신고의 사유원 담당자(로그인했을 때 — 저절로 채워짐 · 로그인 없이 접수하면 비워도 됨). 담당자 연락처는 꼭이 아님 (예전 「신고자 연락처 꼭」은 고객에게 연락하려던 것 — 이제 고객 번호는 위 칸)
      {k:'person', l:d=>lostWho(d), type:'text', req:d=>lostKind(d)==='습득' || !lostGuest()}, 
      // 2026-11-27: 습득자 연락처는 새로 접수할 때 꼭 (예전 습득 기록을 고칠 때는 비어 있어도 저장됨) — 로그인했으면 멤버관리의 연락처가 저절로 들어감 (아래 onField · opsboard.js 의 opsMe)
      // 2026-11-27: 이 칸도 전화번호 입력 틀(fmt:'phone' · js/opsboard.js) — 빈 칸에 들어가면 010- · 치는 동안 - 를 저절로 · 010- 만 든 채로는 빈 것.
      //   모양 확인(bad)은 이번에 손댄 번호만 (둘째 값 touched) — 예전 기록의 번호 · 저절로 채운 멤버 연락처는 그대로 저장됨. 지역 번호(02 · 053 …) · 대표번호(1588-0000)도 받음
      {k:'phone', l:d=>lostWho(d)+' 연락처', type:'tel', ph:'010-0000-0000', req:d=>lostKind(d)==='습득' && lostNew(), fmt:'phone',
        bad:(v, touched)=>!v || !touched || /^(\d{2,4}-\d{3,4}-\d{4}|1\d{3}-\d{4})$/.test(v) ? '' : '연락처를 010-0000-0000 처럼 넣어 주세요 (지금: '+v+')'},
      // 상태 칸은 접수 · 수정 창에 없음 (2026-11-24): 처음은 신고 = 찾는 중 · 습득 = 보관중 (onField) · 바꾸기는 표의 드롭다운에서만
      {k:'returnDate', l:'반환일', type:'date', show:d=>d.status==='반환 완료'},
      {k:'returnTo', l:'반환 받은 분', type:'text', show:d=>d.status==='반환 완료'},
      {k:'memo', l:'메모', type:'textarea', w:2} ],
    // 구분을 바꾸면 상태를 그 구분의 첫 상태로 (opsboard.js 가 칸을 바꿀 때 부름)
    //  습득이면 습득자 · 연락처 = 로그인한 사람 (멤버관리에 적은 연락처 · 두 칸이 비어 있을 때만 · 2026-11-24 · opsboard.js 의 opsMe)
    onField:(k, d)=>{ if(k!=='kind') return; d.status = LOST_ST[lostKind(d)][0];
      if(!window.opsMe) return;
      // 2026-11-26: 신고도 습득과 같이 — 신고자(2026-11-27 부터 이름 「사유원 담당자」) · 연락처 = 로그인한 사람 (예전에는 신고로 바꾸면 자동으로 넣은 내 이름을 뺐음). 로그인하지 않았으면 빈칸 그대로 · 넣은 뒤 고칠 수 있음
      if(!d.person && !d.phone && opsMe.name){ d.person = opsMe.name; d.phone = opsMe.phone || ''; } },
    normalize:d=>{ d.status = lostStatus(d); }, stOpts:lostOpts, autoNote:lostAutoNote,
    // 두 대시보드 (opsboard.js renderLost)
    boards:[
      { kind:'분실 신고', title:'분실물 신고', add:'분실 신고 접수', open:['찾는 중'], photo:true, noPhoto:'',
        help:()=>{ const c=opsLostCfg(), n=c.days===7 ? '1주일' : c.days+'일';   // 지금 설정(고객 요청 사안 › 관리)을 읽어 씀 (헌법 열하나 3)
          return c.auto ? `<p>접수일 기준 ${n}이 지나도록 「찾는 중」이면 저절로 「미반환 종료」가 되고, 첫 화면 고객 요청 사안에서도 빠집니다.</p><p>「미반환 종료」가 된 뒤에도 주인을 찾으면 「반환 완료」로 바꿀 수 있습니다.</p><p>기한은 첫 화면 고객 요청 사안의 「관리」에서 바꿉니다.</p>`
            : `<p>자동 종료가 꺼져 있어, 「반환 완료」 · 「미반환 종료」로 바꿀 때까지 「찾는 중」입니다.</p><p>켜기 · 기한은 첫 화면 고객 요청 사안의 「관리」에서 바꿉니다.</p>`; },   // 사진 칸 (2026-11-26): 고객이 보내 준 사진이 있으면 작게 · 없으면 빈칸
        cols:[['date','접수일',lostDateCell],['item','물품',(v,d)=>({html:`<b>${esc(v||'')}</b>${d.feature?`<br><span class="hint">${esc(d.feature)}</span>`:''}`})],['place','분실 추정 장소'],
          ['reporter','분실물 신고자',(v,d)=>lostNameTel(v, d.reporterPhone), 'in'],   // 넷째 값 'in' = 로그인한 사람에게만 보이는 열 (opsboard.js renderLost · 고객 이름 · 번호)
          ['person','사유원 담당자',(v,d)=>lostNameTel(v, d.phone)]] },
      { kind:'습득', title:'분실물 습득', add:'습득물 접수', open:['보관중'], photo:true,
        cols:[['date','접수일',v=>opsDateLabel(v)],['item','물품'],['place','습득 장소'],['storage','보관 장소'],['person','습득자'],['phone','습득자 연락처',v=>({html:`<span class="lost-tel">${esc(v||'')}</span>`})]] } ],
    cols:[['date','접수일',v=>opsDateLabel(v)],['kind','구분'],['item','물품'],['status','상태']],
    status:'status', open:['보관중','찾는 중'], summary:d=>`${lostKind(d)} ${d.item||''} · ${lostStatus(d)}` };
// 「텍스트 복사」에 들어갈 글 (2026-11-30 · 접수 · 고치기 창의 버튼 #eCopy — js/opsboard.js 가 OPS_PAGE.copyText 가 있는 화면에서만 부름)
//   첫 줄 [분실물 신고] / [분실물 습득] · 그 아래 「칸 이름: 값」 — 위 fields 의 순서 · 이름 그대로 (칸을 바꾸면 따라감). 빈 칸 · 지금 구분에 없는 칸은 빠짐 · 사진은 장수만 · 상태 줄은 넣지 않음 (2026-11-30 운영팀)
//   창이 가진 값(form)만으로 만듦 — 서버를 다시 부르지 않음 (로그인하지 않은 사람은 자기가 적은 것만 들어감)
OPS_PAGE.copyText = d => { const P=OPS_PAGE, b=P.boards.find(x=>x.kind===lostKind(d)), L=[`[${b.title}]`];
  P.fields.forEach(f=>{
    if(f.k==='kind' || (f.show && !f.show(d))) return;
    // 2026-11-30 (운영팀): 신고의 복사 글에는 사유원 담당자 · 담당자 연락처를 넣지 않고, 신고자는 「이름 (전화번호)」 한 줄로 (이름이 없으면 전화번호 줄만)
    const tel=SY.telBlank(d.reporterPhone) ? '' : String(d.reporterPhone??'').trim(), who=String(d.reporter??'').trim();
    if(lostKind(d)==='분실 신고' && (f.k==='person' || f.k==='phone')) return;
    if(f.k==='reporter' && who && tel){ L.push(`${f.l}: ${who} (${tel})`); return; }
    if(f.k==='reporterPhone' && who) return;
    const name=String(typeof f.l==='function' ? f.l(d) : f.l).replace(/\s*\(.*\)$/,''), raw=d[f.k];
    const v = f.type==='photos' ? (Array.isArray(raw) && raw.length ? raw.length+'장' : '') : f.type==='date' ? SY.dateDisp(raw||'') : f.type==='tel' && SY.telBlank(raw) ? '' : String(raw??'').trim();
    if(v) L.push(`${name}: ${v}`); });
  return L.join('\n'); };
