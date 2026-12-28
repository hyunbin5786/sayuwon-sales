// ▣ js/group/09-tasks.js — 추후 과업: 자동 과업 목록(AUTO_TASKS) · 조건으로 생기고 빠짐(syncAutoTasks) · 마감(autoDue) · 과업 문구(전산 비고 등) · 서류 올리기 · 입금 확인 알림
// ===================== 추후 과업 =====================
// 예약 단계·결제 방식에 따라 자동으로 생기는 과업 + 직접 추가한 과업. 과업마다 체크 · 메모
// ---- 사전답사 정보 (rec.tour = "성명: 홍길동, 연락처: 010-…, 일자: 2026-12-01, 인원: 2명, 시간: 10:00") ----
// 단체상담 입력의 '답사 요청 정보' · 예약 내용의 「사전답사」 팝업이 같은 칸에 씀. 성명 · 연락처가 비면 담당자(첫 줄) 이름 · 연락처
const TOUR_KEYS = [['name','성명',/성명|이름|신청자|담당자/],['phone','연락처',/연락처|전화|휴대|핸드폰/],['date','일자',/일자|날짜|일시|답사일/],['people','인원',/인원/],['time','입장시각',/입장|시간|시각/]];   // 시간 → 입장시각 (2026-11-17, 예전 '시간'도 읽음)
function tourParse(s){ const o={extra:[]}; String(s||'').split(/\s*,\s*/).filter(Boolean).forEach(p=>{ const m=p.match(/^([^:：]+?)\s*[:：]\s*(.*)$/); const hit=m && TOUR_KEYS.find(([,,re])=>re.test(m[1]));
    if(hit && !o[hit[0]]) o[hit[0]]=m[2].trim(); else o.extra.push(p.trim()); }); return o; }
function tourJoin(o){ return [...TOUR_KEYS.filter(([k])=>String(o[k]||'').trim()).map(([k,l])=>`${l}: ${String(o[k]).replace(/\s*,\s*/g,' ').trim()}`), ...(o.extra||[])].join(', '); }
function tourWithDefaults(r, s){ const o=tourParse(s), c=contactsOf(r)[0]||{}, org=String(r.org||'').trim();   // 성명 = 단체명(성명), 기본은 담당자
  if(!o.name && c.name) o.name=c.name; if(o.name && org && !o.name.includes(org)) o.name=`${org}(${o.name})`; if(!o.name && org) o.name=org;
  if(!o.phone && c.phone) o.phone=c.phone; return o; }
const tourPeople = r => numOf(tourParse(r.tour).people);
const tourNote = r => { const pay=tourPeople(r)-1; return `${String(r.org||'').trim()||'단체명'} 사전답사${pay>=1?`/${pay}명 현장 결제 필요`:''}`; };   // 답사 1명은 무료 → 2명 이상이면 (인원 − 1)명 현장 결제 필요 (2026-11-17)
const tourMemo = r => String(r.tour||'').split(/\s*,\s*/).filter(Boolean).join('\n');
// 고객이 사전답사 신청을 고쳐 다시 내면 과업 「사전답사 전산에 등록하기」를 새 내용으로 (2026-12-21 운영팀 「추후과업이 체크된 후에 고객님이 신청한 내용을 수정하면 예약 메모에 남기고 추후과업도 새로운 내용으로 다시」)
//  t = 그 과업(고쳐 씀) · gd = gdStateOf · tour = 그 예약의 사전답사 칸 → 바꿨으면 true
//  그 과업을 만든 뒤(또는 끝낸 뒤 · 지난번에 맞춘 뒤)에 고객이 다시 낸 것(문서 줄 visit.n 2 이상)만: 끝냈으면 완료를 풂 · 열려 있으면 그대로(과업 하나) · 메모 = 사전답사 칸 + 「고객 사전답사 수정 (일시)」 바뀐 점 · 마감 = 다시 낸 날(직접 바꾼 마감은 그대로)
//  지운 과업은 되살리지 않음 · 서버(gdocVisit)가 고객이 앞서 낸 그대로인 사전답사 칸은 새 내용으로 바꿔 둠(직원이 고친 칸은 그대로 — 바뀐 점은 예약 메모와 이 메모에)
function tourReopen(t, gd, tour){
  if(!t || t.removed || !gd || !gd.visitLast || (+gd.visitN||0)<2) return false;
  const base=[t.visitAt, t.at, t.doneAt].map(x=>String(x||'')).sort().pop();
  if(gd.visitLast<=base) return false;
  const when=typeof gdWhen==='function' ? gdWhen(gd.visitLast) : gd.visitLast.slice(0,16).replace('T',' ');
  const memo=[String(tour||'').split(/\s*,\s*/).filter(Boolean).join('\n'), (gd.visitChg||[]).length ? `[고객 사전답사 수정 ${when}]\n`+gd.visitChg.join('\n') : ''].filter(Boolean).join('\n\n');
  t.memo=memo; t.memoTour=memo; delete t.noteEdit;
  if(t.done){ t.done=false; t.doneAt=''; delete t.manualDone; delete t.doneBy; delete t.autoDone; }
  t.visitAt=gd.visitLast; if(!t.dueSet) t.due=ymd(new Date(gd.visitLast));
  return true; }
const AUTO_TASKS = { gasend:'단체예약 신청서 보내기', gdsend:'단체예약 안내서 · 서약서 보내기', gvsend:'사전답사 신청서 보내기', gcall:'전화 상담 진행', gedit:'예약 신청서 변경 내용 검토하기', gerp:'전산예약하기', erpcheck:'전산 내역 대조 (총 금액 · 할인)', tour:'사전답사 전산에 등록하기', onsitecall:'현장 결제 인원 확인 연락', wkcheck:'다음주 예약 점검', mabang:'몽몽마방 관련 과업', coupon:'음료쿠폰 관련 과업', progstaff:'프로그램 · 굿즈 담당 입력', staffbrief:'담당자에게 일정 전달', goodsprep:'굿즈 준비', erp:'전산 예약', erpfix:'전산 예약 수정', quote:'견적서 발급', stmt:'거래명세서 발급', tax:'세금계산서 발행', linksend:'결제링크 전송', paycheck:'입금 확인', clergy:'대구대교구 정보 기입',
  pplchk:PPL_TITLE, erpkeep:'전산 예약을 예약 내용대로 수정', prep:'단체 준비', memocheck:'예약 메모 확인', remind:'예약 취소 · 다시 연락할 날' };   // remind = 예약취소 사유 「일정 변경」의 리마인드 날짜에 영업 담당에게 (2026-12-11 · 아래 REMIND_RULES)   // memocheck = 영업 담당이 아닌 사람이 예약 메모를 고치거나 메모를 남기면 영업 담당에게 (2026-11-24)   // prep = 담당자마다 생기는 「단체 준비 : 동행 도슨트」 (실제 id 는 prep:이름 · 추후과업 메시지 관리의 「단체 준비」 하나로 이름 · 끄기 · 조건 · 마감 · 세부 과업을 정함, 2026-11-24)   // 2026-11-23: 조건이 아니라 「일이 생겼을 때」 만들어지는 자동 과업 두 개도 추후과업 메시지 관리 목록에 (이름 · 마감 · 세부 과업 · 문구 · 끄기)
// ===== 과업이 끝났는지 (2026-11-23 정리) =====
//  - 보통 과업: 사람이 체크하면 끝 (어느 화면에서든 · t.done + t.manualDone)
//  - 아래 여섯 가지는 예약 내용으로 확인한 뒤에만 끝남 (2026-11-23에 「체크만으로 완료」로 바꿨다가 같은 날 되돌림 — 요청):
//    전산 예약 = 전산 내역을 붙여넣어야 · 전산 예약 수정 = 품목 · 인원이 바뀌었으면 붙여넣어야 · 전산 내역 대조 = 총 금액 · 할인이 같아야
//    · 프로그램 · 굿즈 담당 입력 = 담당 칸이 다 차야 · 입금 확인 = 결제링크 전송을 먼저 체크해야
// 금액을 사유원(관람)과 신라(관람 외 전부)로 나눔. 관람+식사 패키지는 관람 가격만큼 사유원
// noMb: 몽몽마방 식사 금액은 빼고 (몽몽마방 결제가 '마방' = 손님이 식당에서 결제 → 전산 비고 현장결제 금액에 넣지 않음)
function moneySplit(r, noMb){
  if(r===rec && erpList.length){ const t=erpTotals(); let saw=t.saw, shilla=t.shilla; const E=erpByKey();
    if(noMb && E.m.mb){ const m=erpRowMoney('mb', E.m.mb); saw=Math.max(0, saw-m.tf); shilla=Math.max(0, shilla-m.tx); }
    // 예약 내역에는 있는데 전산 내역에 없는 품목(예: 몽몽마방 식사를 전산에 안 넣음)은 예약 칸으로 계산해 더함 — 관람은 사유원, 그 밖(식사 · 프로그램 · 굿즈)은 신라 (2026-11-16)
    erpMissing().forEach(x=>{ if(noMb && x.key==='mb') return; saw+=x.m.tf; shilla+=x.m.tx; });
    return {saw, shilla, etc:0, missing:false, erp:true}; }   // 전산 내역이 있으면 전산 금액 (세금계산서 문구 등)
  if(!quoteCat || !r.date || !numOf(r.people)) return null;
  const d=new Date(r.date+'T00:00'), viewSrc=viewSrcOf(r), vp=priceOf(viewSrc);
  let saw=0, shilla=0, missing=false;
  const {blocks, skipped} = quoteBlocks(r);
  blocks.forEach(b=>{ if(noMb && (b.key==='mb' || b.product==='몽몽마방 단품')) return; const m=blockMoney(b, r); if(!m){ missing=true; return; } saw+=m.tf; shilla+=m.tx; });   // 줄마다 비과세 = 사유원, 과세 = 신라 (할인 · 직접 고친 할인액 반영)
  void d; void viewSrc; void vp;
  const es=etcSplit(r), etc=es.tx+es.tf; saw=Math.max(0,saw-es.tf); shilla=Math.max(0,shilla-es.tx);   // 기타 할인: 비과세는 사유원, 과세는 신라에서
  return {saw, shilla, etc, missing: missing || skipped.length>0};
}
// 기타 할인: 금액 · 어느 쪽(사유원 / 신라, 기본 신라) · 사유
// 기타 할인: 과세(신라) · 비과세(사유원) 금액을 직접 (예전 기록: 금액 + 대상 신라/사유원 → 그쪽으로)
const numW = v => Math.max(0, parseInt(String(v||'').replace(/\D/g,''))||0);
function etcSplit(r){ let tx=numW(r.etcDiscTx), tf=numW(r.etcDiscTf); if(!tx && !tf && numW(r.etcDisc)){ if(r.etcDiscTo==='사유원') tf=numW(r.etcDisc); else tx=numW(r.etcDisc); } return {tx, tf}; }
const etcAmt = r => { const s=etcSplit(r); return s.tx+s.tf; };
document.querySelectorAll('[data-etc]').forEach(el=>{
  const take=()=>{ const k=el.dataset.etc; let v=el.value;
    if(/^etcDisc(Tx|Tf)$/.test(k)){ v=v.replace(/\D/g,''); if(v!==el.value) el.value=v;
      if(rec.etcDisc){ const o=etcSplit(rec); rec.etcDiscTx=String(o.tx||''); rec.etcDiscTf=String(o.tf||''); rec.etcDisc=''; rec.etcDiscTo=''; touched.add('etcDisc'); } }   // 예전 한 칸 금액은 두 칸으로 옮기고 지움
    rec[k]=v; touched.add(k); startTimer(); renderSide(); };
  el.addEventListener(el.tagName==='SELECT'?'change':'input', take);
});
const memoLines = () => $('#memoBox').value.split('\n').map(s=>s.trim()).filter(Boolean);
// 전산 내역 대조: 예약 내용으로 계산한 총 금액 · 할인 합계 = 전산 내역의 금액 · 할인 합계인지 (할인 버튼 % + 기타 할인 기준, 줄에서 고친 할인액은 넣지 않음)
function erpCheck(){
  if(!erpList.length) return {ok:false, pasted:false};
  const eTot=erpList.reduce((s,x)=>s+(+x.amount||0),0)+erpFeeOf(), eDisc=erpList.reduce((s,x)=>s+(+x.disc||0),0);
  if(!quoteCat || !rec.date) return {ok:false, pasted:true, eTot, eDisc, why:'방문일 · 품목 가격이 있어야 대조할 수 있습니다'};
  const plain={...rec, idamt:''}, {blocks, skipped}=quoteBlocks(rec); let tot=0, disc=0, missing=[...skipped];
  blocks.forEach(b=>{ const m=blockMoney(b, plain); if(!m){ missing.push(itemLabel(b.product)); return; } tot+=m.amount; disc+=m.full-m.amount; });
  const etc=etcAmt(rec); tot-=etc; disc+=etc;
  const okTot=Math.abs(tot-eTot)<1, okDisc=Math.abs(disc-eDisc)<1;
  return {ok: okTot && okDisc && !missing.length, pasted:true, tot, disc, eTot, eDisc, okTot, okDisc, missing};
}
const erpCheckHTML = c => !c.pasted ? '' : c.why ? `<span class="ck bad">대조 못 함: ${esc(c.why)}</span>`
  : `<span class="ck ${c.okDisc?'ok':'bad'}">${c.okDisc?'✓':'✗'} 할인 합계 · 예약 ${won(c.disc)}원 / 전산 ${won(c.eDisc)}원</span><span class="ck ${c.okTot?'ok':'bad'}">${c.okTot?'✓':'✗'} 총 금액 · 예약 ${won(c.tot)}원 / 전산 ${won(c.eTot)}원</span>${c.missing&&c.missing.length?`<span class="ck bad">가격 없는 품목: ${esc(c.missing.join(', '))}</span>`:''}`;
// 전산 비고에 붙여넣을 문구
// 2026-11-19 간소화: 「프로그램 / 현장결제 / 도착시간 입장문 (영업 담당)」 — 다음날 고객 응대 준비의 비고와 같은 모양
//  - 도착시간 · 입장문은 꼭 (9시 치허문 · 10:30 곡신문, 입장문을 아직 안 정했으면 「9시 입장」) · 관람만이면 「관람」은 안 씀
//  - 런치 · 디너 · 일출(해오름) · 프로그램(시간 · 코스 · 장소 · 담당은 괄호로) · 현장결제 · 입장 때 확인할 것(특별 할인 증빙 · 학생)만
//  - 금액 · 출입구 미정 · 인원 변경 · 몽몽마방 · 굿즈 · 메모는 넣지 않음. 끝에 항상 (영업 담당 이름)
const erpShortT = t => { const m=String(t||'').replace(/\s/g,'').match(/^(\d{1,2}):?(\d{2})$/); return m ? (m[2]==='00' ? `${+m[1]}시` : `${+m[1]}:${m[2]}`) : String(t||'').trim(); };
// 프로그램 이름은 비고 규칙의 말로 (런치 · 디너 · 일출 · 일몰 · 동행도슨트 · PPT세미나 · 자체세미나) — 대관은 자체세미나(장소)
// 프로그램 시간 (2026-11-19 점검): 정시~정시 범위는 「15-16시」, 그 밖은 시작 시각만 「14:30」 · 「14시」 (규칙 예: 13:30 동행도슨트 / 15-16시 자체세미나)
const erpProgT = t => { const s=String(t||'').replace(/\s/g,''); const m=s.match(/^(\d{1,2})(?::?(\d{2}))?[~\-–](\d{1,2})(?::?(\d{2}))?/);
  if(m){ const z=v=>!v||v==='00'; return z(m[2]) && z(m[4]) ? `${+m[1]}-${+m[3]}시` : erpShortT(`${m[1]}:${m[2]||'00'}`); }
  return erpShortT(s); };
// 도슨트 코스 (2026-11-19 점검): 「앵당삼거리 시작」 → 「앵당~」 (규칙 예: 동행도슨트(앵당~, 김수정해설사))
const erpCrs = c => { const s=crsNorm(c); return s ? s.replace(/삼거리/g,'').replace(/~$/,'')+'~' : ''; };   // 출발지 → 「앵당~」 · 「치허문~」 (2026-11-19)
const ERP_PROG_NAME = { donghaeng:'동행도슨트', seminar:'PPT세미나', seminar2:'PPT세미나', haeorum:'일출', chabang:'자체세미나(차방)', dangdu:'자체세미나(당두)', yoga:'요가', sound:'사운드워킹', scent:'사유의 향' };
// 전산 비고 규칙 (2026-11-24 정리) — 추후과업 메시지 관리의 「전산 예약」 · 「전산 예약 수정」을 열면 이 글이 그대로 보임 (js/taskcfg.js). 규칙을 바꾸면 이 글도 같이 고쳐 주세요
const ERP_NOTE_RULES = `■ 모양
  항목 / 항목 / 항목 … (영업 담당 이름)
  예) 현장 결제 필요 / 10시 입장 / 12시 몽몽마방(사유의 밥상 10명) / 13시 PPT세미나(당두봉갈, 김철수 담당) / 음료쿠폰 40개 / 굿즈 고추장 2개 (홍길동)

■ 순서
  ① 맨 앞 — 시간이 없는 확인 사항: 현장 결제 필요(또는 현장 재결제 필요) → 특별 할인 증빙 → 대구대교구 시트기입 → 학생 확인
  ② 가운데 — 도착(입장)과 시간이 있는 일정을 이른 시간부터: 입장 · 몽몽마방 · 프로그램 · 대관 · 도슨트
     (시간이 있는 일정이 하나도 없으면 ①을 쓰고 도착을 그 뒤에)
  ③ 맨 뒤 — 음료쿠폰 → 굿즈
  ④ 끝에 늘 (영업 담당 이름)

■ 항목마다 쓰는 말
  · 현장 결제 필요 — 결제 방법이 「현장 결제」일 때
  · 현장 재결제 필요 — 「현장 재결제」에 체크했을 때 (결제링크로 받고 현장에서 카드로 다시 결제)
  · 특별 할인 — 「간송 할인 3명 증빙서류 확인 필요」처럼 할인마다 (가이드 무료는 안 씀)
  · 대구대교구 — 「대구대교구 2명 시트기입」
  · 학생 — 관람 · 관람+식사 줄의 학생 인원을 더해 「학생 5명 확인 필요」
  · 도착 — 입장 시각 + 입장문: 「9시 치허문」 · 「10:30 곡신문」 (입장문을 아직 안 정했으면 「9시 입장」)
  · 시각 쓰는 법 — 정시는 「9시」, 그 밖은 「10:30」 · 일정이 정시~정시면 「15-16시」, 아니면 시작 시각만
  · 몽몽마방 식사 — 「12시 몽몽마방(사유의 밥상 10명)」: 마방 시간 · 메뉴 · 인원 중 넣은 것만
  · 프로그램 · 대관 · 도슨트 — 「시간 이름(출발지, 장소, ○○○ 담당)」 · 괄호는 항목마다 하나, 안에서 쉼표로 나눔
       이름: 동행 도슨트 = 동행도슨트 · 세미나 도슨트 = PPT세미나 · 새벽 해오름 산책 = 일출 · 차방 대관 = 자체세미나(차방)
             · 당두봉갈 대관 = 자체세미나(당두) · 요가 · 사운드워킹 · 사유의 향 · 그 밖의 프로그램은 품목 이름(띄어쓰기 없이)
       도슨트 출발지: 「앵당~」 · 「치허문~」 · 세미나 도슨트 장소: (당두봉갈) · 세미나 도슨트가 2회 이상이면 회차마다 따로 한 칸
       대관(차방 · 당두봉갈)에 시작 · 끝을 더했으면 시간대마다 따로 한 칸 — 예) 10-11시 자체세미나(당두) / 15-16시 자체세미나(당두)
  · 음료쿠폰 — 「음료쿠폰 40개」
  · 굿즈 — 「굿즈 고추장 2개, 모과청 1개」 (예약 내역의 굿즈 품목 · 수량 그대로)
  · 담당자 — 예약 내역의 「담당」 칸에 고른 사람을 그 항목의 괄호 안에 「김철수 담당」으로 (2026-11-27)
       예) 13:30 동행도슨트(앵당~, 김철수 담당) · 15-16시 자체세미나(당두, 김철수 담당) · 10시 요가(김철수 담당)
           음료쿠폰 40개(김철수 담당) · 굿즈 고추장 2개, 모과청 1개(김철수 담당)
       담당이 영업 담당(끝의 괄호)과 같은 사람이면 안 씀 · 담당 칸이 비어 있어도 안 씀 · 여러 명이면 「김철수·이영희 담당」
       세미나 도슨트 2회 이상은 회차마다 담당을 따로 · 굿즈 담당은 굿즈 전체에 한 명 · 몽몽마방은 담당 칸이 없음

■ 넣지 않는 것
  사담 런치 · 디너(전산에 상품으로 있음) · 금액 · 출입구 미정 · 인원 변경 · 예약 메모 · 영업 담당과 같은 사람인 항목 담당자

■ 비고가 비는 때
  입장 시각이 아직 미정이면 비고를 만들지 않음 (입장 시각을 넣으면 생김)

■ 쓰이는 곳
  「전산 예약」 · 「전산 예약 수정」 과업의 문구 {전산비고} — 예약 내용을 바꾸면 문구도 저절로 바뀜 (과업 칸에서 직접 고친 글은 그대로)

■ 바꾸는 법
  · 앞뒤에 늘 붙일 말이 있으면: 아래 「복사 멘트」 칸에서 {전산비고} 앞이나 뒤에 적기
  · 규칙(순서 · 이름 · 쓰는 말) 자체를 바꾸려면: js/group/09-tasks.js 의 erpNote (코드) — 이 글(ERP_NOTE_RULES)도 같이 고치기`;
function erpNote(r, noMeal){   // noMeal: 「전산 예약 수정」 과업 문구는 런치 · 디너를 뺌 (2026-11-19)
  const items=[];
  const who=(r.owner||savedOwner()||'').trim();   // 끝에 항상 (영업 담당 이름)
  // 2026-11-27: 항목 담당자도 괄호 안에 「김철수 담당」 — 괄호는 항목마다 하나(쉼표로 나눔) · 영업 담당과 같은 사람이거나 비어 있으면 안 씀 · 여러 명이면 「김철수·이영희 담당」
  const stfTag = v => { const L=String(v||'').split(/\s*,\s*/).map(w=>w.trim()).filter(Boolean); return !L.length || (L.length===1 && L[0]===who) ? '' : `${L.join('·')} 담당`; };
  const withStf = (s, v) => s + (stfTag(v) ? `(${stfTag(v)})` : '');
  // 런치 · 디너는 비고에 안 씀 (2026-11-19 · 상품으로 전산에 있음). noMeal 은 예전 호출 그대로 둠
  // 2026-11-24: 몽몽마방 식사 · 음료쿠폰도 비고에 (대관 · 도슨트 · 프로그램은 예전부터) — 「12시 몽몽마방(사유의 밥상 10명)」 · 「음료쿠폰 40개」
  if(numOf(r.mabangL) || r.mabangTime){ const inner=[String(r.mabangMenu||'').trim(), numOf(r.mabangL)?`${numOf(r.mabangL)}명`:''].filter(Boolean).join(' '); items.push([erpProgT(r.mabangTime), '몽몽마방'+(inner?`(${inner})`:'')].filter(Boolean).join(' ')); }
  // 맨 뒤에 붙는 것 (2026-11-24 순서): 음료쿠폰 → 굿즈 — 시간 순 일정 뒤 · (영업 담당) 앞
  const tail=[];
  if(String(r.gaga||'').trim() && String(r.gaga).trim()!=='0') tail.push(withStf(`음료쿠폰 ${/^\d+$/.test(String(r.gaga).trim())?String(r.gaga).trim()+'개':String(r.gaga).trim()}`, r.stf_gaga));
  if(String(r.goods||'').trim() && goodsText(r)) tail.push(withStf(`굿즈 ${goodsText(r)}`, r.stf_goods));
  FIELDS.filter(f=>/^프로그램/.test(f[0]) && !isSub(f[1]) && r[f[1]] && f[1]!=='gaga').forEach(f=>{   // 음료쿠폰은 위에서 따로
    const k=f[1], sub=p=>String(r[`${p}_${k}`]||'').trim(), name=ERP_PROG_NAME[k] || String(f[2]).replace(/\s+/g,'');
    const paren=[erpCrs(sub('crs')), /\(/.test(name) ? '' : sub('plc'), stfTag(sub('stf')), sessPaxT(r, k, 0)].filter(Boolean).join(', ');   // 괄호 = 도슨트 출발 위치 · 장소 · 담당자 (담당자는 2026-11-27 부터) · 자체세미나(당두)처럼 이름에 장소가 있으면 장소는 빼고
    const full = /\(/.test(name) && paren ? name.replace(/\)$/, `, ${paren})`) : name+(paren?`(${paren})`:'');
    items.push([erpProgT(sub('tm')), full].filter(Boolean).join(' '));
    if(k===DH_KEY) itemSlots(r, k).forEach((v,i)=>{ if(!slotTm(v).replace('~','').trim()) return; const p2=[erpCrs(slotCrs(v)||sub('crs')), stfTag(slotStf(v)||sub('stf')), sessPaxT(r, k, i+1)].filter(Boolean).join(', '); items.push([erpProgT(slotTm(v)), name+(p2?`(${p2})`:'')].filter(Boolean).join(' ')); });   // 동행 도슨트 2회차부터: 회차마다 한 칸 · 그 회차의 출발지(비었으면 1회차 것) (2026-12-07)
    else
    itemSlotTimes(r, k).forEach(v=>items.push([erpProgT(v), full].filter(Boolean).join(' ')));   // 대관에 더한 시작 · 끝: 시간대마다 따로 한 칸 (2026-11-27)
    if(k==='seminar') semXKeys(r).forEach(sk=>{ if(!(r['tm_'+sk]||r['plc_'+sk]||stfTag(r['stf_'+sk]))) return; const p2=[String(r['plc_'+sk]||'').trim(), stfTag(r['stf_'+sk]), sessPaxT(r, 'seminar', semNo(sk)-1)].filter(Boolean).join(', '); items.push([erpProgT(r['tm_'+sk]), name+(p2?`(${p2})`:'')].filter(Boolean).join(' ')); });   // 세미나 도슨트 2회 이상: 회차마다 따로 한 칸 (3회차부터 2026-11-27)
  });
  if(r.onsite) items.push('현장 재결제 필요'); else if(r.pay==='현장 결제') items.push('현장 결제 필요');   // 2026-11-25: 「현장 재결제」 체크면 「현장 재결제 필요」 · 2026-11-24: 「현장결제」 → 「현장 결제 필요」 (사전답사 비고의 「n명 현장 결제 필요」와 같은 말투)
  { const all=specialCounts(r), cl=all.find(s=>s.k==='dClergy'), sp=all.filter(s=>s.k!=='dClergy' && s.k!=='dGuide'); sp.forEach(s=>items.push(`${s.short} ${s.n}명 증빙서류 확인 필요`));   /* 2026-11-24: 끝에 「필요」 */ if(cl) items.push(`${cl.short} ${cl.n}명 시트기입`); }   // 입장 때 확인할 것
  { const st = pplSplit(r) ? pplStu(r) : viewsParse(r.views).filter(x=>/학생/.test(x.src)).reduce((a,x)=>a+(+x.qty||0),0) + Object.entries(istuMap(r)).filter(([k])=>isAreaKey(k)).reduce((a,[,n])=>a+n,0); if(st) items.push(`학생 ${st}명 확인 필요`); }   // 관람 인원을 성인 · 학생으로 나눴으면 그 학생 수 (2026-12-23 · 프로그램 줄 학생은 겹치므로 빼고 셈)
  const gate = r.gate && r.gate!=='미정' ? r.gate : '';
  const arrive = r.tin ? `${erpShortT(r.tin)} ${gate || '입장'}` : '';   // 입장문을 아직 안 정했으면 「9시 입장」 · 입장 시간이 미정이면 도착은 안 씀 (2026-11-19)
  // 시간이 적힌 프로그램이 있으면 도착부터 시간 순 (13시 곡신문 / 13:30 동행도슨트 / 15:00 세미나도슨트), 없으면 맨 뒤에 도착 (런치1부 / 현장결제 / 10:30 곡신문)
  const startMin = s => { const m=String(s).match(/^(\d{1,2})(?::(\d\d))?(?=시|\s|-|~)/); return m ? +m[1]*60+(+m[2]||0) : null; };
  const timed=items.filter(s=>startMin(s)!=null), rest=items.filter(s=>startMin(s)==null);
  const parts = [...(timed.length && r.tin ? [...rest, ...[arrive, ...timed].sort((a,b)=>(startMin(a)??-1)-(startMin(b)??-1))] : [...items, arrive].filter(Boolean)), ...tail];
  if(!r.tin) return '';   // 입장 시간이 미정이면 전산 비고에 남길 것이 없음 (2026-11-19)
  return parts.join(' / ') + (who ? ` (${who})` : '');
}
// 세금계산서 발행 요청 문구
function taxMsg(r){
  const m=moneySplit(r), email=(contactsOf(r).find(c=>c.email)||{}).email;
  return `[세금계산서] ${r.org||'(단체명)'}\n1. 금액\n- 사유원 : ${m?won(m.saw):'      '}원\n- 신라 : ${m?won(m.shilla):'      '}원\n2. 사업자 등록증 : 파일 첨부\n3. 이메일 : ${email||'(담당자 이메일)'}\n4. 발행일 : ${(r.taxDate||r.date)?(r.taxDate||r.date).replace(/-/g,'.')+' '+dowTag(r.taxDate||r.date):'(방문일자)'}\n5. 실제 방문일 : ${r.date?r.date.replace(/-/g,'.')+' '+dowTag(r.date):'(방문일자)'}\n감사합니다~`;   // 5. 실제 방문일 (2026-11-19)
}
// ---- 금액 연동 과업 (2026-12-22 운영팀 「인원이 바뀌면 금액과 연관된 거는 다 바뀌잖아 · 체크 완료된 것은 체크가 풀려서 다시 · 체크가 안 됐으면 값만」) ----
//  과업 규칙 한 곳: 여기 MONEY_TASKS 에 적은 과업 + 추후과업 메시지 관리에서 「금액이 바뀌면 다시 열기」를 켠 과업(설정 money · 원래 과업은 끄면 noMoney) — js/taskcfg.js 가 같은 목록을 읽음
//  값: split = 세금계산서 문구의 사유원 · 신라 금액(moneySplit · 전산 내역을 붙여 넣었으면 전산 금액) · total = 예약 내역으로 계산한 총 금액(견적서 · 거래명세서 · 결제링크 · 입금)
//  과업마다 마지막으로 본 금액(t.amt · 보이는 글 t.amtL)을 두고 — 처음 보는 과업은 금액만 적어 둠(다시 열지 않음) · 같으면 아무것도 안 함 · 금액을 계산할 수 없으면(방문일 · 인원 · 가격 없음) 그대로 둠
//  달라지면: 열려 있는 과업은 금액만 따라감(문구는 늘 새 금액 · 직접 고친 문구도 금액 숫자만 바꿈) · 끝낸 과업은 체크를 풀고 마감 = 그날 · t.amtChg = {from, to, at} → 과업 아래 「금액이 바뀌었습니다: 이전 → 새」 · 수정 기록 「금액 변경으로 다시 열림」
//  결제링크 전송 · 입금 확인은 예약 내용의 전송 · 입금 일시도 지움(그래야 다시 열림) · 견적서 · 거래명세서는 세부(생성 · 전송 · NAS)도 풂
//  방문일이 지난 예약 · 예약취소는 다시 열지 않고 금액만 적어 둠 · 다시 열린 뒤 끝내면 t.amtChg 를 지움
const MONEY_TASKS = { tax:'split', quote:'total', stmt:'total', linksend:'total', paycheck:'total' };
const MONEY_OWN = new Set(['erpcheck','erpfix','pplchk']);   // 금액 · 인원이 바뀌면 이미 스스로 다시 열리는 과업 (메시지 관리에 「금액 연동」 칸을 두지 않음)
function moneyOn(id){ if(MONEY_OWN.has(id) || /^prep:/.test(String(id))) return false; const c=typeof tcfgOf==='function' ? tcfgOf(id) : null; return MONEY_TASKS[id] ? !(c && c.noMoney) : !!(c && c.money); }
function moneyVal(id, r){ const kind=MONEY_TASKS[id]||'split';
  const m = kind==='split' ? moneySplit(r) : moneySplit({...r});   // 사본 = 전산 내역 말고 예약 내역으로 계산
  if(!m || m.missing) return null;
  return kind==='split' ? {k:`${m.saw}|${m.shilla}`, l:`사유원 ${won(m.saw)}원 · 신라 ${won(m.shilla)}원`, n:[m.saw, m.shilla]} : {k:String(m.saw+m.shilla), l:`${won(m.saw+m.shilla)}원`, n:[m.saw+m.shilla]}; }
// 금액 연동 규칙 (추후과업 메시지 관리에서 「금액이 바뀌면 다시 열기」를 켠 과업을 열면 보임 · js/taskcfg.js) — 규칙을 바꾸면 이 글도 같이 (moneySync)
const MONEY_RULES = `■ 무엇
  예약의 인원 · 품목 · 할인이 바뀌어 금액이 달라지면, 금액이 들어가는 추후 과업을 저절로 새 금액에 맞춤
  직원이 단체 화면에서 고칠 때 · 고객이 고쳐 낸 신청서대로 직원이 예약 내역을 고칠 때 모두 (고객 신청서는 예약 내역에 바로 들어가지 않음 — 「예약 신청서 변경 내용 검토하기」)

■ 금액 연동 과업 (처음부터 켜 둔 것)
  세금계산서 발행 — 문구의 사유원 · 신라 금액 (전산 내역을 붙여 넣었으면 전산 금액)
  견적서 발급 · 거래명세서 발급 · 결제링크 전송 · 입금 확인 — 예약 내역으로 계산한 총 금액
  다른 과업 · 새로 만든 과업도 「금액이 바뀌면 다시 열기」를 켜면 같게 (세금계산서와 같은 사유원 · 신라 금액)

■ 아직 체크 안 한 과업
  금액(문구)만 새 금액으로 — 직접 고친 문구도 금액 숫자만 바꿈

■ 이미 체크한 과업
  체크가 풀려 다시 할 일로 (마감 = 그날)
  과업 아래 「금액이 바뀌었습니다: 이전 → 새」 · 수정 기록 「금액 변경으로 다시 열림 · 이전 → 새」
  견적서 · 거래명세서는 세부(생성 · 전송 · NAS)도 풀림 · 결제링크 전송 · 입금 확인은 예약 내용의 전송 · 입금 일시도 지워짐

■ 바뀌지 않는 때
  금액이 그대로면 아무것도 안 함 (같은 값으로 저장해도 그대로)
  방문일이 지난 예약 · 예약취소 단계는 다시 열지 않음 (금액만 적어 둠)
  금액을 계산할 수 없으면(방문일 · 인원 · 품목 가격이 없음) 그대로

■ 따로 다시 열리는 과업 (이 칸 없음)
  전산 내역 대조 · 전산 예약 수정 · 예약내역&전산 확인 — 금액 · 인원이 바뀌면 원래부터 스스로 다시 열림`;
const amtChgText = t => !t.amtChg ? '' : t.amtChg.from===t.amtChg.to ? `금액이 바뀌었다가 처음 금액으로 돌아왔습니다: ${t.amtChg.to}` : `금액이 바뀌었습니다: ${t.amtChg.from} → ${t.amtChg.to}`;
function moneySync(want){
  const now=new Date().toISOString(), past=!!(rec.date && rec.date<todayYmd()) || effStage(rec)==='예약취소';
  tasks.forEach(t=>{ if(t.removed || !moneyOn(t.id) || !(want.includes(t.id) || t.custom || t.done)) return;
    if(t.done && t.amtChg){ delete t.amtChg; }   // 다시 열린 뒤 끝냄 → 알림 글을 지움
    const v=moneyVal(t.id, rec); if(!v) return;
    if(t.amt===undefined || t.amt===v.k){ t.amt=v.k; t.amtL=v.l; return; }
    const was=t.amtL||'', wasN=String(t.amt).split('|').map(Number);
    if(t.noteEdit) wasN.forEach((n,i)=>{ const nn=v.n[i]; if(n>=1000 && nn!=null && n!==nn) t.noteEdit=t.noteEdit.split(won(n)).join(won(nn)); });   // 직접 고친 문구: 예전 금액 숫자만 새 금액으로
    if(t.done && !past){
      t.done=false; t.doneAt=''; delete t.manualDone; delete t.doneBy; delete t.autoDone; t.due=todayYmd(); delete t.dueSet; t.at=now;
      if(t.subs) Object.keys(t.subs).forEach(k=>{ t.subs[k]=false; }); (t.xsubs||[]).forEach(x=>{ if(/^c:/.test(String(x.id))) x.done=false; });   // 견적서 · 거래명세서: 다시 만들고 · 보내고 · 올리게
      if(t.id==='linksend' && rec.linkSent){ rec.linkSent=''; touched.add('linkSent'); }
      if(t.id==='paycheck' && rec.paidAt){ rec.paidAt=''; touched.add('paidAt'); }
      t.amtChg={from:was, to:v.l, at:now}; }
    else if(t.amtChg && !t.done) t.amtChg={...t.amtChg, to:v.l};   // 다시 열린 채로 또 바뀜 → 처음 금액 → 지금 금액
    t.amt=v.k; t.amtL=v.l; }); }
// 현장 결제 인원 확인 연락: 전주 목요일에 읽을 문구
const onsiteMsg = r => `안녕하세요, 사유원입니다. ${r.org?`<${r.org}> `:''}${r.date?mdLabel(r.date)+' ':''}방문 건으로 연락드렸습니다.\n최종 인원이 ${r.people?`총 ${r.people}명`:'몇 분'} 맞으신가요?\n현장 결제로 진행되기 때문에 당일에는 인원 변경이 어려운 점 다시 한번 안내드립니다.\n변경이 있으시면 지금 말씀해 주세요. 감사합니다.`;
// 담당자에게 일정 전달 (방문 전날): 담당자별로 맡은 프로그램 · 굿즈
function staffMsg(r){
  const by=staffBy(r), head=staffHead(r), c=contactsOf(r)[0]||{};
  return `[단체 일정 전달] ${head}\n` + Object.entries(by).map(([w,l])=>`- ${w}: ${l.join(', ')}`).join('\n') + (c.name||c.phone ? `\n고객 담당: ${[c.name,c.phone].filter(Boolean).join(' ')}` : '') + `\n영업 담당: ${(r.owner||savedOwner()||'').trim()||'-'}`;
}
const staffHead = r => [r.org&&`<${r.org}>`, r.date&&dateLabel(r.date), r.people&&`${r.people}명`, r.tin&&`입장 ${r.tin}${r.gate&&r.gate!=='미정'?' '+r.gate:''}`].filter(Boolean).join(' · ');
// 담당자 준비 과업 (2026-11-24): 프로그램 · 대관 · 도슨트 · 음료쿠폰 · 굿즈의 담당으로 고른 사람마다 「단체 준비」 과업 하나 (id prep:이름 · who = 그 사람)
//  그 사람의 나의 할일 · 첫 화면 「단체고객 전화」에 단체예약으로 나옴 (영업 담당에게는 안 보임) · 마감 = 방문 전날 · 아래 문구 = 그 사람이 맡은 것만
const prepWho = r => Object.keys(staffBy(r)).filter(w=>w!=='(담당 미정)');
function prepMsg(r, who){ const L=staffBy(r)[who]||[], c=contactsOf(r)[0]||{};
  return `[단체예약 준비] ${staffHead(r)}\n${L.map(s=>'- '+s).join('\n')}` + (c.name||c.phone ? `\n고객 담당: ${[c.name,c.phone].filter(Boolean).join(' ')}` : '') + `\n영업 담당: ${(r.owner||savedOwner()||'').trim()||'-'}`; }
// 담당 입력 규칙 (추후과업 메시지 관리 「프로그램 · 굿즈 담당 입력」을 열면 보임 · js/taskcfg.js · 2026-11-27) — 규칙을 바꾸면 이 글도 같이 (missingStaff · syncAutoTasks)
const PROGSTAFF_RULES = `■ 무엇
  예약 내역에 넣은 품목 가운데 「담당」 칸이 비어 있는 것(빨간 칸)이 하나라도 있으면, 그 예약의 추후 과업에 이 과업이 생김
  과업 이름 아래에 어느 품목의 담당이 비었는지 한 줄로 나옴 — 예) 담당이 비어 있는 칸: 요가 · 당두봉갈 대관 · 세미나 도슨트 2회차

■ 담당이 있어야 하는 품목
  개별 프로그램(요가 · 사운드워킹 · 사유의 향 등) · 시간 프로그램(차방 대관 · 당두봉갈 대관 · 동행 도슨트 · 세미나 도슨트) · 음료쿠폰 · 굿즈
  세미나 도슨트가 2회 이상이면 회차마다 담당 칸이 따로 있고, 하나라도 비면 「세미나 도슨트 n회차」로 나옴
  굿즈는 여러 줄이어도 담당이 한 명 (비어 있으면 영업 담당이 저절로 들어감)
  담당 칸이 없는 품목(관람 · 관람+식사 · 사담 · 몽몽마방)은 과업을 만들지 않음

■ 누구에게 · 언제
  그 예약의 영업 담당에게 — 나의 할일 · 첫 화면 · 과업 알림에 다른 과업과 똑같이 셈
  가예약 · 예약확정 단계에서 생김 (예약상담 · 예약취소 단계는 자동 과업이 없어 안 생김 — 가예약으로 바뀌면 그때 생김)
  마감 = 과업이 생긴 날 (아래 마감 칸에서 바꿀 수 있음)

■ 끝나는 때
  담당 칸을 모두 채우면 저절로 끝남 (직접 체크할 수 없음 — 나의 할일에서 체크 칸을 누르면 그 예약이 열림)
    · 메모 · 세부 과제를 적어 둔 과업은 「완료」로 체크되어 남고, 손대지 않은 과업은 목록에서 빠짐 (나의 할일 · 알림에서도 사라짐)
  끝난 뒤 담당이 빈 칸이 다시 생기면(품목을 더하거나 담당을 지우면) 다시 생기거나 다시 열림

■ 과업 보조 설명
  기본 「담당이 비어 있는 칸: {빈담당}」 — {빈담당} 자리에 담당이 빈 품목 이름이 들어감 · 다 채워지면 이 줄은 안 보임`;
// ===== 몽몽마방 관련 과업 (2026-11-27) =====
// 몽몽마방 식사가 들어가면 과업 하나(id mabang) + 세부 과업 넷(DOC_SUBS.mabang: time · pay · report · menu). 예전엔 따로 과업 둘: 「몽몽마방 식당에 시간 확인」(mbcall) · 「몽몽마방 메뉴 선택」(mbmenu)
// 규칙 (추후과업 메시지 관리 「몽몽마방 관련 과업」을 열면 보임 · js/taskcfg.js) — 규칙을 바꾸면 이 글도 같이
const MABANG_RULES = `■ 무엇
  예약 내역에 몽몽마방 식사(인원이나 시간)가 들어가면 과업 「몽몽마방 관련 과업」 하나가 생김
  그 아래 세부 과업 넷 — 모두 체크하면 과업이 끝남
    1. 시간 확인 — 몽몽마방 식당에 전화해 고객님이 말씀하신 시각이 되는지, 그날 예약할 수 있는 시간이 모두 언제인지 확인 (메모에 적어 두기) · 사람이 체크
    2. 결제방식 정하기 — 예약 내역 몽몽마방 줄의 「결제」에서 사무실 · 마방 · 기타를 고르면 저절로 체크 · 다시 미정으로 돌리면 풀림
    3. 마방측에 내용 보고하기 — 과업 안의 글(복사 멘트)을 복사해 식당에 보내고 사람이 체크
    4. 메뉴 선택 — 몽몽마방 줄에서 메뉴를 고르면 저절로 체크 · 메뉴를 비우면 풀림
  저절로 체크되는 두 가지는 직접 체크하거나 풀 수도 있음 (그 뒤 칸이 다시 바뀌면 칸에 맞춰짐)

■ 누구에게 · 언제
  그 예약의 영업 담당에게 (아래 담당 칸에서 바꿀 수 있음) — 나의 할일 · 첫 화면 · 과업 알림에 과업 하나로 셈
  가예약 · 예약확정 단계에서 생김 · 마감 = 과업이 생긴 날 (아래 마감 칸에서 바꿀 수 있음)
  몽몽마방 식사를 빼면: 손대지 않은 과업은 목록에서 빠지고, 직접 체크했거나 메모를 적은 과업은 남음
  과업을 끝낸 뒤 몽몽마방 인원이 늘거나 줄면 다시 열림 (마감 = 그날 · 「마방측에 내용 보고하기」가 풀림 — 바뀐 인원을 다시 보고) · 날짜 · 시간 · 메뉴만 바뀐 것은 그대로

■ 복사 멘트 (마방측에 보고할 글)
  기본 {마방보고} = 방문일 시작 시각 단체명 인원 메뉴 + 「있습니다」 — 넣은 것만 · 예약 내용이 바뀌면 글도 바뀜
  예) 12/5(토) 12:00 중앙교육연수원 10명 사유의 밥상 있습니다
  둘째 줄 「담당자 {담당자연락처}」 = 고객 쪽 담당자(맨 위 한 사람) 이름(전화번호) — 번호가 없으면 이름만 · 둘 다 없으면 줄이 안 나옴
  예) 담당자 김담당(010-0000-0000)
  「예약 목록 이미지 복사」 (컴퓨터에서만 보임): 오늘부터 앞으로 있는 몽몽마방 예약을 모두 표 이미지로 복사 → 메신저에 Ctrl+V 로 붙여 글과 같이 보냄
    · 이번에 보고하는 예약(지금 열어 둔 예약)은 줄 바탕이 노란색 · 오른쪽 위 「이번에 추가/변경된 예약」 · 복사가 안 되는 브라우저에서는 파일로 내려받음
  과업에서 글을 직접 고칠 수도 있음 (고친 뒤 「다시 만들기」를 누르면 예약 내용으로)

■ 다른 과업과 겹치는 것
  「다음주 예약 점검」의 세부 과업 「미정 · 몽몽마방 결제」 · 「미입력 · 몽몽마방 시간」은 그대로 있음 (고객님께 여쭤 볼 것을 모으는 줄) — 결제를 고르면 양쪽이 함께 정리됨

■ 예전 과업 (2026-11-27 전에 만들어진 예약)
  예전 「몽몽마방 식당에 시간 확인」 · 「몽몽마방 메뉴 선택」은 예약을 열 때(나의 할일에서 셀 때도) 이 과업으로 바뀜 — 메모 · 마감 · 순서 · 직접 더한 세부 과제는 그대로
    · 시간 확인을 이미 끝낸 예약 = 이 과업도 끝난 것으로 (세부 과업 모두 체크) — 끝난 일이 다시 열리지 않음
    · 아직 안 끝낸 예약 = 「시간 확인」이 안 된 채로 열려 있고, 결제방식 · 메뉴는 칸에 맞춰 체크됨
    · 예전 과업을 지워 둔 예약 = 이 과업도 안 뜸`;
// 마방측에 보고할 글 (복사 멘트 {마방보고}): 넣은 것만
//  2026-11-27 (같은 날 다시 · 운영팀이 정한 모양): 「12/3(목) 11:00 의성군가족센터 23명 사유의 밥상 있습니다」 — 방문일 · 시작 시각 · 단체명 · 인원 · 메뉴 + 「있습니다」 (결제 · 비고 · 끝 시각은 넣지 않음)
const mbReport = r => [r.date && dateLabel(r.date), String(r.mabangTime||'').split('~')[0].trim(), String(r.org||'').trim(), numOf(r.mabangL) ? numOf(r.mabangL)+'명' : '', String(r.mabangMenu||'').trim(), '있습니다'].filter(Boolean).join(' ');
// 몽몽마방 예약 목록 이미지 (2026-11-27): 보고하는 날(오늘)부터 앞으로 있는 몽몽마방 예약 모두를 표 한 장으로 → 클립보드에 복사 (메신저에 Ctrl+V 로 붙여 넣어 보고 글과 같이 보냄 · 컴퓨터에서만 — 버튼은 renderTasks)
//  자료 = 예약 현황의 몽몽마방 목록과 같음 (mbAllRows — 단체 예약의 몽몽마방 식사 + 직접 넣은 것) · 지금 열어 둔 예약(이번에 보고하는 것)은 줄 바탕만 노랗게 (2026-11-28: 「새 예약」 이름표 · 굵은 갈색 글자는 없앰 — 운영팀 요청 「배경만」 · 오른쪽 위 범례는 그대로)
async function mbListImg(){
  const today=todayYmd(), rows=mbAllRows().filter(x=>x.d && x.d>=today).sort((a,b)=>(a.d+String(a.t)).localeCompare(b.d+String(b.t)));
  //  2026-12-04 운영팀 「카카오톡에 넣으니 가로가 짤려 · 구분은 몽몽마방측에 전달할 필요가 없어서」 → 「구분」 열(단체예약 / 직접 추가 · 2026-11-28)을 빼고 폭 1020 → 760
  return listTableImg({ title:'몽몽마방 예약 목록', rows, empty:'앞으로 있을 몽몽마방 예약이 없습니다',
    cols:[['일자',120,'c',x=>({t:dateLabel(x.d), red:isRedDay(x.d)})], ['시간',140,'c',x=>({t:x.t||'미정', red:!x.t})], ['단체',0,'l',x=>({t:x.n, px:21, b:1, sub:x.ct||''})], ['인원',70,'c',x=>({t:x.p ? x.p+'명' : '-'})], ['메뉴',180,'l',x=>({t:x.m||''})]], note:x=>x.note }); }
// 예약 목록 표 이미지 (몽몽마방 · 음료쿠폰 같이 씀 · 2026-12-04 mbListImg 에서 떼어 냄 — 모양은 그대로): 폭 760(카카오톡에서 안 잘림) · 제목 · 「○ 기준 · 앞으로 있을 예약 n건」 · 이번 예약(x.cur) 줄 바탕 노랑
//  cols = [[열 이름, 폭(0 = 나머지), 'c'|'l', x => {t:글, red, px, b, sub}]] · 칸보다 긴 글은 끝에 「…」
//  sub (2026-12-14) = 그 칸 글 아래 작은 회색 둘째 줄 — 단체 이름 아래 고객 쪽 담당자 「이름(전화번호)」 (contactLabel · 폭 760 을 지키려고 열을 늘리지 않음) · sub 가 있는 줄만 조금 높음
async function listTableImg({title, rows, cols, empty, w, head, note}){   // note = x => 비고 글 (2026-12-16 운영팀 「과업 이미지에도 비고」): 열을 늘리지 않고(폭 760 그대로) 그 줄 아래에 표 폭 가득 「비고 …」 로 줄임표 없이 모두   // w = 이미지 폭(기본 760) · head = 제목 아래 작은 줄(기본 「○ 기준 · 앞으로 있을 예약 n건」) — 예약 현황 공유 몽몽마방 이미지 출력이 1280 · 고른 조건으로 씀 (2026-12-16)
  const today=todayYmd(), W=w||760, PAD=24, FONT=getComputedStyle(document.body).fontFamily || 'sans-serif', f=(px,b)=>`${b?'700 ':''}${px}px ${FONT}`;
  const COLS=cols.map(c=>c.slice()), TW=W-PAD*2; { const fl=COLS.find(c=>!c[1]); if(fl) fl[1]=TW-COLS.reduce((s,c)=>s+c[1],0); }
  const probe=document.createElement('canvas').getContext('2d');
  const cut=(text,w,px,b)=>{ probe.font=f(px,b); let s=String(text||''); if(probe.measureText(s).width<=w) return s; while(s && probe.measureText(s+'…').width>w) s=s.slice(0,-1); return s+'…'; };
  //  wrap (2026-12-16 · 예약 현황 공유 몽몽마방 이미지의 비고): 줄임표 없이 칸 안에서 줄을 바꿔 모두 — 띄어쓰기에서 먼저, 한 낱말이 길면 글자 단위로 · 그 줄만 높아짐
  const wrapL=(text,w,px,b)=>{ probe.font=f(px,b); const fits=s=>probe.measureText(s).width<=w, out=[]; let line='';
    for(const tok of String(text||'').split(/(?<=\s)/)){ if(fits(line+tok)){ line+=tok; continue; } if(line.trim()){ out.push(line.trim()); line=''; }
      for(const ch of tok){ if(!fits(line+ch) && line){ out.push(line); line=ch; } else line+=ch; } }
    if(line.trim()) out.push(line.trim()); return out.length ? out : ['']; };
  //  (2026-12-16 운영팀 「담당자 이름도 절대 안 잘리게」) 어느 칸도 「…」 로 줄이지 않음 — 칸보다 길면 그 칸 안에서 줄을 바꿈(단체 이름 · 고객 담당자 · 담당 · 메뉴 모두) · 그 줄만 높아짐
  const NLH=26, noteL=x=>{ const t=note ? String(note(x)||'').trim() : ''; return t ? wrapL('비고  '+t, TW-28, 18) : []; }, noteH=x=>{ const n=noteL(x).length; return n ? n*NLH+12 : 0; };
  const padOf=al=>al==='c'?12:22, SLH=20, LHo=px=>px+8;
  const cellOf=(c,x)=>{ const [,w,al,get]=c, v=get(x)||{}, px=v.px||20, main=wrapL(v.t, w-padOf(al), px, v.b), sub=v.sub ? wrapL(String(v.sub).replace(/\s*\(/,' ('), w-padOf(al), 17) : [];
    return { v, px, main, sub, h: main.length*LHo(px) + (sub.length ? 2+sub.length*SLH : 0) }; };
  const RH=56, HEAD=118, TH=52, FOOT=24, rh0=x=>Math.max(RH, 26+Math.max(...COLS.map(c=>cellOf(c,x).h))), rh=x=>rh0(x)+noteH(x), body=rows.reduce((s,x)=>s+rh(x),0)||RH, H=HEAD+TH+body+FOOT;
  const cv=document.createElement('canvas'); cv.width=W; cv.height=H; const ctx=cv.getContext('2d'); ctx.textBaseline='middle';
  ctx.fillStyle='#f5f3ee'; ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#2b2a26'; ctx.font=f(32,1); ctx.fillText(title, PAD, 44);
  ctx.fillStyle='#7a766b'; ctx.font=f(18); ctx.fillText(head || `${dateLabel(today)} 기준 · 앞으로 있을 예약 ${rows.length}건`, PAD, 86);
  if(rows.some(x=>x.cur)){ const lx=W-PAD-290; ctx.fillStyle='#ffe9b0'; ctx.fillRect(lx, 74, 26, 24); ctx.fillStyle='#8a5a00'; ctx.font=f(18,1); ctx.fillText('이번에 추가/변경된 예약', lx+36, 86); }
  const tx=PAD, ty=HEAD;
  ctx.fillStyle='#3f5440'; ctx.fillRect(tx,ty,TW,TH);
  { let cx=tx; ctx.font=f(19,1); ctx.fillStyle='#fff'; COLS.forEach(([n,w,al])=>{ ctx.textAlign=al==='c'?'center':'left'; ctx.fillText(n, al==='c'?cx+w/2:cx+14, ty+TH/2); cx+=w; }); ctx.textAlign='left'; }
  let y=ty+TH;
  rows.forEach((x,i)=>{ const cur=!!x.cur, RH=rh(x); ctx.fillStyle = cur ? '#ffe9b0' : i%2 ? '#faf8f3' : '#fff'; ctx.fillRect(tx,y,TW,RH); if(i){ ctx.fillStyle='#ebe7dd'; ctx.fillRect(tx,y,TW,1); }
    let cx=tx; const mid=y+rh0(x)/2, ink='#2b2a26';
    COLS.forEach(c=>{ const [,w,al]=c, C=cellOf(c,x), v=C.v, top=mid-C.h/2, tx0=al==='c'?cx+w/2:cx+14; ctx.textAlign=al==='c'?'center':'left';
      ctx.font=f(C.px, v.b); ctx.fillStyle = v.red ? '#b3412e' : ink; C.main.forEach((s,k)=>ctx.fillText(s, tx0, top+LHo(C.px)/2+k*LHo(C.px)));
      if(C.sub.length){ ctx.font=f(17); ctx.fillStyle = cur ? '#6b5a2e' : '#7a766b'; const sy=top+C.main.length*LHo(C.px)+2; C.sub.forEach((s,k)=>ctx.fillText(s, tx0, sy+SLH/2+k*SLH)); }
      cx+=w; });
    { const L=noteL(x); if(L.length){ const ny=y+rh0(x); ctx.textAlign='left'; ctx.font=f(18); ctx.fillStyle = cur ? '#6b5a2e' : '#4a4740'; L.forEach((s,k)=>ctx.fillText(s, tx+14, ny+NLH/2+k*NLH)); ctx.fillRect(tx+14, ny+NLH/2+11, ctx.measureText('비고').width, 1.5);   /* 「비고」 글자에 밑줄 (2026-12-16 운영팀 「잘 구분이 안 됨」) */ } }   // 그 줄 아래 비고 (줄임표 없이)
    y+=RH; });
  ctx.textAlign='left';
  if(!rows.length){ ctx.fillStyle='#fff'; ctx.fillRect(tx,y,TW,RH); ctx.textAlign='center'; ctx.font=f(19); ctx.fillStyle='#7a766b'; ctx.fillText(empty, tx+TW/2, y+RH/2); ctx.textAlign='left'; }
  window.__mbImgCanvas=cv;   // 마지막으로 만든 이미지 (확인용)
  return { blob: await new Promise(r=>cv.toBlob(r, 'image/png')), n:rows.length, cur:rows.filter(x=>x.cur).length }; }
// 이미지를 만들어 클립보드로 (안 되면 파일로 내려받음) · make = mbListImg | cpListImg · what = 알림 글의 이름 「몽몽마방」 · 「음료쿠폰」
async function listImgCopy(btn, make, what){ const txt=btn.textContent; btn.disabled=true; btn.textContent='만드는 중…';
  try{ const r=await make(); if(!r.blob){ toast('이미지를 만들지 못했습니다.'); return; }
    try{ await navigator.clipboard.write([new ClipboardItem({'image/png': r.blob})]); toast(`${what} 예약 ${r.n}건을 이미지로 복사했습니다. 보낼 곳에 붙여넣으세요 (Ctrl+V).`, 3600); }
    catch(_){ bkDownload(r.blob, `${what}-예약목록-${todayYmd()}.png`); toast('이미지를 복사하지 못해 파일로 내려받았습니다. 내려받은 파일을 붙여 보내 주세요.', 4200); } }
  finally{ btn.disabled=false; btn.textContent=txt; } }
const mbListImgCopy = btn => listImgCopy(btn, mbListImg, '몽몽마방');
document.addEventListener('click', e=>{ const b=e.target.closest && e.target.closest('#taskList [data-mbimg]'); if(b) mbListImgCopy(b); });
// ===== 음료쿠폰 관련 과업 (2026-12-04 · 운영팀 「음료쿠폰도 몽몽마방처럼 이미지 복사 · 텍스트 복사 · 담당자에게 알려야 하거든」) =====
// 예약 내역에 음료쿠폰(품목 관리 구분 「음료쿠폰」 · 이름이 음료쿠폰인 굿즈 · 예전 칸 gaga)이 들어가면 과업 하나(id coupon) — 문구 · 예약 목록 이미지를 복사해 담당자에게 보냄
// 규칙 (추후과업 메시지 관리 「음료쿠폰 관련 과업」을 열면 보임 · js/taskcfg.js) — 규칙을 바꾸면 이 글도 같이
const COUPON_RULES = `■ 무엇
  예약 내역에 음료쿠폰이 들어가면 과업 「음료쿠폰 관련 과업」 하나가 생김
  음료쿠폰 = 품목 관리에서 구분이 「음료쿠폰」인 품목 · 이름에 「음료쿠폰」 · 「(몽몽차방)」 · 「(가가빈빈)」이 든 굿즈 (예전 방식 그대로)
  과업 안의 글(복사 멘트)과 예약 목록 이미지를 복사해 음료쿠폰 담당자에게 보내고 체크하면 끝

■ 누구에게 · 언제
  그 예약의 영업 담당에게 (아래 담당 칸에서 바꿀 수 있음) — 나의 할일 · 첫 화면 · 과업 알림에 과업 하나로 셈
  가예약 · 예약확정 단계에서 생김 · 마감 = 과업이 생긴 날 (아래 마감 칸에서 바꿀 수 있음) · 방문일이 지난 예약에는 새로 생기지 않음
  음료쿠폰을 빼면: 손대지 않은 과업은 목록에서 빠지고, 직접 체크했거나 메모를 적은 과업은 남음
  과업을 끝낸 뒤 음료쿠폰 매수가 늘거나 줄면(쿠폰 종류가 바뀌어도) 다시 열림 (마감 = 그날) · 날짜만 바뀐 것은 그대로

■ 복사 멘트 (담당자에게 보낼 글)
  기본 {쿠폰보고} = 방문일 단체명 쿠폰 종류 매수(비고) + 「있습니다」 — 넣은 것만 · 예약 내용이 바뀌면 글도 바뀜
  예) 12/5(토) 중앙교육연수원 음료쿠폰(가가빈빈) 40장 있습니다
  둘째 줄 「담당자 {담당자연락처}」 = 고객 쪽 담당자(맨 위 한 사람) 이름(전화번호) — 번호가 없으면 이름만 · 둘 다 없으면 줄이 안 나옴
  「예약 목록 이미지 복사」 (컴퓨터에서만 보임): 오늘부터 앞으로 있는 음료쿠폰 예약을 모두 표 이미지로 복사 (예약 현황 「음료쿠폰」 목록과 같은 자료 · 일자 · 단체 · 쿠폰 종류 · 매수)
    · 이번에 보내는 예약(지금 열어 둔 예약)은 줄 바탕이 노란색 · 오른쪽 위 「이번에 추가/변경된 예약」 · 복사가 안 되는 브라우저에서는 파일로 내려받음
  과업에서 글을 직접 고칠 수도 있음 (고친 뒤 「다시 만들기」를 누르면 예약 내용으로)

■ 다른 과업과 겹치는 것
  음료쿠폰의 담당은 「프로그램 · 굿즈 담당 입력」 · 「담당자에게 일정 전달」 · 「단체 준비」에도 그대로 들어감 (굿즈와 같은 담당)`;
// 이 예약의 음료쿠폰: [{name, qty(매수 글), note}] — 예전 칸 gaga(음료쿠폰(가가빈빈)) + 굿즈 중 음료쿠폰
function couponList(r){ const out=[], notes=Object.fromEntries(String(r.inotes||'').split(/\s*;\s*/).map(s=>{ const i=s.indexOf('='); return i>0 ? [s.slice(0,i).trim(), s.slice(i+1).trim()] : null; }).filter(Boolean));
  const g=String(r.gaga||'').trim(); if(g && g!=='0') out.push({name:LABEL.gaga||PROG_SRC.gaga, qty:/^\d+$/.test(g) ? g+'장' : g, note:notes.gaga||''});
  goodsParse(r.goods).filter(x=>isDrinkSrc(x.src) && x.qty).forEach(x=>out.push({name:goodsName(x.src), qty:x.qty+'장', note:notes['g:'+x.src]||''}));
  return out; }
// 담당자에게 보낼 글 (복사 멘트 {쿠폰보고}): 「12/5(토) 중앙교육연수원 음료쿠폰(가가빈빈) 40장 있습니다」 · 쿠폰이 여럿이면 쉼표로 · 비고가 있으면 매수 뒤 괄호
const cpReport = r => [r.date && dateLabel(r.date), String(r.org||'').trim(), couponList(r).map(c=>`${c.name} ${c.qty}${c.note?`(${c.note})`:''}`).join(', '), '있습니다'].filter(Boolean).join(' ');
// 음료쿠폰 예약 목록 이미지: 자료 = 예약 현황 「음료쿠폰」 목록과 같음 (단체 예약에서 온 것 + 직접 추가) · 담당자에게 필요한 열만 (구분 · 담당 · 비고는 뺌)
function cpListImg(){
  const today=todayYmd(), rows=[...bookRows(true), ...manualRows()].filter(x=>x.cat==='coupon' && x.d && x.d>=today).map(x=>({...x, cur:!!x.me})).sort((a,b)=>(a.d+(a.tm||'99')).localeCompare(b.d+(b.tm||'99')));
  return listTableImg({ title:'음료쿠폰 예약 목록', rows, empty:'앞으로 있을 음료쿠폰 예약이 없습니다',
    cols:[['일자',120,'c',x=>({t:dateLabel(x.d), red:isRedDay(x.d)})], ['단체',0,'l',x=>({t:x.org, px:21, b:1, sub:x.ct||''})], ['쿠폰 종류',220,'l',x=>({t:x.item||'음료쿠폰'})], ['매수',90,'c',x=>({t:x.ppl ? x.ppl+'장' : '-'})]], note:x=>x.note }); }
document.addEventListener('click', e=>{ const b=e.target.closest && e.target.closest('#taskList [data-cpimg]'); if(b) listImgCopy(b, cpListImg, '음료쿠폰'); });
// 예전 과업 옮기기: 저장된 예약의 mbcall(시간 확인) · mbmenu(메뉴 선택) → mabang. 예약을 열 때 · 열지 않은 예약을 셀 때(simTasks) 돌고, 저장하면 그 모양으로 남음 (자료를 한꺼번에 고치지 않음)
//  - 묶음이 아직 없으면 예전 과업을 그 자리에서 묶음으로 바꿈 (메모 · 마감 · 순서 · 파일 · 세부 과제 · 지운 표시 그대로) · 직접 고친 제목은 메모로
//  - 시간 확인을 끝낸 예약은 묶음도 끝난 것으로 (끝난 과업에 세부 과업이 더해지면 모두 체크 — syncAutoTasks 의 원래 규칙) · 사람이 끝낸 것이라 manualDone
//  - 묶음이 이미 있으면(예전 화면이 남은 브라우저가 예전 과업을 다시 만든 경우) 체크 · 메모만 합치고 예전 과업은 뺌
function mbMigrate(){ const oc=tasks.find(t=>t.id==='mbcall'), om=tasks.find(t=>t.id==='mbmenu'); if(!oc && !om) return;
  let mb=tasks.find(t=>t.id==='mabang');
  const join=(a,b)=>{ a=String(a||''); b=String(b||'').trim(); return !b || a.includes(b) ? a : [a, b].filter(Boolean).join(' / '); };
  const merge=o=>{ if(!o || o===mb) return; if(!o.removed){ mb.memo=join(mb.memo, o.titleSet ? [o.title, o.memo].filter(Boolean).join(' — ') : o.memo);
      (o.xsubs||[]).forEach(x=>{ const xs=mb.xsubs ||= []; if(!xs.some(y=>y.title===x.title)) xs.push(x); }); (o.files||[]).forEach(f=>{ const fs=mb.files ||= []; if(!fs.some(y=>y.url===f.url)) fs.push(f); }); }
    tasks.splice(tasks.indexOf(o), 1); };
  if(!mb){ mb = oc || om; const wasDone=!!(oc && oc.done);
    mb.id='mabang'; if(mb.titleSet){ mb.memo=join(mb.title, mb.memo); delete mb.titleSet; } mb.title=AUTO_TASKS.mabang; delete mb.autoDone;
    if(wasDone){ mb.done=true; mb.manualDone=1; delete mb.subs; }   // 세부 과업은 syncAutoTasks 가 모두 체크로 채움
    else { mb.done=false; mb.doneAt=''; delete mb.manualDone; mb.subs={time:false}; }
  } else if(oc && oc.done && !oc.removed && !mb.removed){ (mb.subs ||= {}).time=true; }
  merge(oc); merge(om); }
// 단체 준비 규칙 (추후과업 메시지 관리 「단체 준비」를 열면 보임 · js/taskcfg.js) — 규칙을 바꾸면 이 글도 같이
const PREP_RULES = `■ 무엇
  예약 내역에서 프로그램 · 대관 · 도슨트 · 음료쿠폰 · 굿즈의 「담당」으로 고른 사람마다 과업이 하나씩 생김
  예) 단체 준비 : 동행 도슨트 · 요가

■ 누구에게 보이나
  그 담당자의 나의 할일(단체예약 구분 · 오늘까지) · 첫 화면 「단체 고객 응대」의 그 사람 줄 · 마감 알림
  영업 담당의 나의 할일 · 첫 화면에는 안 나옴 (예약 화면의 추후 과업 목록에는 모두 보임)
  영업 담당은 「담당자에게 일정 전달」 하나 — 담당자마다 세부 과업 「김선영 : 동행 도슨트」 (모두 체크하면 완료)

■ 제목
  이 과업 이름(기본 「단체 준비」) + " : " + 그 사람이 맡은 것 이름 (같은 이름은 한 번)
  이름 칸을 바꾸면 앞말만 바뀜 (예: 「준비할 것」 → 「준비할 것 : 동행 도슨트」)

■ 마감 · 조건
  기본 마감 = 방문 전날 · 아래 마감 칸에서 바꿀 수 있음
  예약상담 · 방문일이 지난 예약은 새로 만들지 않음 · 담당이 비면 안 생김 · 담당을 바꾸면 새 사람 것으로
  「이 과업을 자동으로 만들지 않음」에 체크하면 담당자 과업이 안 생김 (「담당자에게 일정 전달」의 담당자별 세부 과업 줄은 그대로)

■ 문구 · 메모
  문구와 메모 칸은 없음 (과업 이름만) — 필요하면 아래 「과업 보조 설명」에 적기 (예: {단체명} {방문일} 입장 {입장시간})

■ 담당 고르기
  예약 내역의 담당 칸은 멤버 목록에서 고름 · 목록에 없으면 「＋ 새 멤버」로 이름만 만들고 사번 · 연락처는 멤버관리에서`;
// 제목 「단체 준비 : 동행 도슨트 · 요가」 (앞말 = 추후과업 메시지 관리의 「단체 준비」 이름 · 2026-11-24) · 문구 · 메모 칸은 없음 (담당자에게는 할 일 이름만)
const prepItems = (r, who) => (staffBy(r)[who]||[]).map(s=>s.replace(/\s+\d.*$/,'').replace(/\s*\(.*$/,'').trim()).filter((v,i,a)=>v && a.indexOf(v)===i);
const prepTitle = (r, who) => `${String(AUTO_TASKS.prep||'단체 준비').trim()} : ${prepItems(r, who).join(' · ')||'단체 일정'}`.slice(0,80);
function staffBy(r){
  const by={}, add=(who,s)=>{ String(who||'').split(/\s*,\s*/).map(w=>w.trim()).filter(Boolean).concat(String(who||'').trim()?[]:['(담당 미정)']).forEach(w=>{ (by[w] ||= []).push(s); }); };   // 담당이 여러 명이면 「문현빈, 김선영」 → 각자
  FIELDS.filter(f=>/^프로그램/.test(f[0]) && !isSub(f[1]) && r[f[1]]).forEach(f=>{ const k=f[1], v=String(r[k]), sub=p=>String(r[`${p}_${k}`]||'').trim();
    // 세미나 도슨트 2회 이상 (3회차부터 2026-11-27): 회차 담당이 1회차 담당과 다르면 그 사람에게 따로 「세미나 도슨트 1회 …」, 같거나 비었으면 1회차 줄 뒤에 이어 적음
    if(k===DH_KEY && dhCount(r)>1){   // 동행 도슨트 2회 이상 (2026-12-07): 회차 담당마다 그 사람의 회차만 「동행 도슨트 2시간씩 2회 13:00~15:00 · 15:30~17:30」 · 회차 담당이 비었으면 1회차 담당에게
      const nt = key => r===rec && itemNote(key) ? ` (비고:${itemNote(key)})` : '', one = o => `${o.t}${o.p?' '+o.p:''}${o.c?` (출발지:${o.c})`:''}${o.n}`.trim();
      const rounds=[{w:sub('stf'), t:sub('tm'), c:sub('crs'), n:nt(k), p:sessPaxT(r, k, 0)}, ...itemSlots(r, k).map((x,i)=>({w:slotStf(x)||sub('stf'), t:slotTm(x), c:slotCrs(x), n:nt(dhNoteKey(i+2)), p:sessPaxT(r, k, i+1)}))];
      [...new Set(rounds.map(o=>o.w))].forEach(w=>{ const L=rounds.filter(o=>o.w===w); add(w, `${f[2]} ${dhEach(r)}시간${L.length>1?`씩 ${L.length}회`:''} ${L.map(one).filter(Boolean).join(' · ')}`.trim()); });
      return; }
    const sx = k==='seminar' ? semXKeys(r) : [], sxOf = sk => ({ w:String(r['stf_'+sk]||'').trim(), t:String(r['tm_'+sk]||'').trim(), p:String(r['plc_'+sk]||'').trim(), x:sessPaxT(r, 'seminar', semNo(sk)-1), n: r===rec && itemNote(sk) ? ` (비고:${itemNote(sk)})` : '' });
    const other = sx.filter(sk=>sxOf(sk).w && sxOf(sk).w!==sub('stf')), mine = sx.filter(sk=>!other.includes(sk));
    add(sub('stf'), `${f[2]} ${/^\d+(\+\d+)*$/.test(v) ? (other.length ? (1+mine.length)+UNIT(k) : qtyText(r, k, v)) : v}${sub('tm')?' '+sub('tm'):''}${sessPaxT(r, k, 0)?' '+sessPaxT(r, k, 0):''}${itemSlotTimes(r, k).map(x=>' · '+x).join('')}${sub('crs')?` (출발지:${sub('crs')})`:''}${sub('plc')?` (장소:${sub('plc')})`:''}${r===rec && itemNote(k)?` (비고:${itemNote(k)})`:''}${mine.map(sk=>{ const o=sxOf(sk); return o.t||o.p||o.x ? ` ·${o.t?' '+o.t:''}${o.x?' '+o.x:''}${o.p?` (장소:${o.p})`:''}${o.n}` : ''; }).join('')}`);
    other.forEach(sk=>{ const o=sxOf(sk); add(o.w, `${f[2]} 1${UNIT(k)}${o.t?' '+o.t:''}${o.x?' '+o.x:''}${o.p?` (장소:${o.p})`:''}${o.n}`); }); });
  if(r.goods) add(r.stf_goods, '굿즈 '+goodsText(r)+(r===rec ? goodsParse(r.goods).map(g=>itemNote('g:'+g.src)?` (${goodsName(g.src)} 비고:${itemNote('g:'+g.src)})`:'').join('') : ''));
  return by;
}
const taskAuto = t => { const base=taskAutoBase(t); return typeof tcfgNote==='function' ? tcfgNote(t, base) : base; };   // 추후과업 메시지 관리에서 고친 문구 틀이 있으면 그것 (js/taskcfg.js, 2026-11-20)
const withCt = s => { const c=contactLabel(rec); return c ? s+'\n담당자 '+c : s; };   // 몽몽마방 · 음료쿠폰 복사 멘트의 둘째 줄: 고객 쪽 담당자 (없으면 줄 없음 · 메시지 관리의 기본 틀 {담당자연락처} 와 같은 글)
const taskAutoBase = t => (t.id==='erp' || t.id==='gerp') ? erpNote(rec) : t.id==='erpfix' ? erpNote(rec, true) : t.id==='tax' ? taxMsg(rec) : t.id==='tour' ? tourNote(rec) : t.id==='mabang' ? withCt(mbReport(rec)) : t.id==='coupon' ? withCt(cpReport(rec)) : t.id==='clergy' ? CLERGY_MSG : (t.id==='gasend' || t.id==='gdsend' || t.id==='gvsend') && typeof gdMsg==='function' ? gdMsg(t.id) : '';   // 2026-12-14: 둘째 줄 「담당자 이름(전화번호)」 (withCt)   // 음료쿠폰 관련 과업: 담당자에게 보낼 글 (2026-12-04)   // 몽몽마방 관련 과업: 마방측에 보고할 글 (2026-11-27)   // 단체 준비(prep:이름)는 문구 없음 (2026-11-24 · 예전 [단체예약 준비] 문구는 없앰)   // 사전답사 전산 예약: 전산 비고 <단체명> 사전답사(/n명 현장 결제 필요)   // 자동으로 만든 문구
// 대구대교구 정보 기입: 고객에게 보낼 소속 확인 문구 (2026-12-18 운영팀 · 추후과업 메시지 관리에서 고칠 수 있음 · 아래 「문구 복사」)
const CLERGY_MSG = `[사유원] 대구대교구 소속 확인
안녕하세요, 사유원입니다.

대구대교구 소속 신부/수녀/신학생 예약을 도와드리기 위해 다음의 정보를 요청드립니다.

<대구대교구 소속자 정보>
- 소속
- 성함
- 직책(신부, 수녀, 신학생 중 택1)
- 연락처
**대구대교구 소속인 분들 모두의 정보를 적어주세요.

아래의 정보를 입력해주시면 예약 도와드리겠습니다.
방문하실 때 대구대교구 소속을 증명하는 증빙서류 지참해주세요. (소속증명서는 본당에 요청하면 발급받으실 수 있습니다.)

감사합니다.`;
const taskText = t => taskAuto(t) ? (t.noteEdit || taskAuto(t)) : '';   // 직접 고쳤으면 그 글 (전산 비고 등)
// 과업 기한(due): 생기면 그날이 기본, 각자 바꿀 수 있음(dueSet). 미정 항목 연락 = 답변일, 현장 결제 인원 확인 = 전주 목요일(지났으면 전날), 결제 확인 = 다음날
const todayYmd = () => ymd(new Date());
function autoDue(id, r){
  { const cd = typeof tcfgDue==='function' ? tcfgDue(id, r) : null; if(cd) return cd; }   // 추후과업 메시지 관리에서 만든 새 과업의 마감
  if(id==='wkcheck'){ const thu = r.date ? tbdLimit(r.date) : '';   // 다음주 예약 점검 = 방문일 전주 목요일. 미정 항목이 있고 그 답변일이 더 이르면 답변일 (2026-11-23 · 미정 항목 확인 연락을 여기로 합침)
    //  방문일이 없으면 마감 없음(9999-12-31 · 나의 할일 「마감 없음」 에 보임) — 방문일이 들어오면 위 규칙으로 저절로 바뀜(FOLLOW_DUE · 미정 항목 답변일도 그때 updTbdDate 가 채움) (2026-12-19 운영팀 「방문일이 미정인데 오늘로 찍히면 안 되지」)
    return r.tbd && r.tbdDate && (!thu || r.tbdDate < thu) ? r.tbdDate : (thu || '9999-12-31'); }
  if(id==='onsitecall') return r.date ? tbdLimit(r.date) : todayYmd();
  if(id==='gcall' || id==='gerp'){ const g=typeof gdStateOf==='function' ? gdStateOf(editingId) : null, at=g && (id==='gcall' ? g.apply : g.pledge); return at ? ymd(new Date(at)) : todayYmd(); }   // 문서 허브: 신청서가 들어온 날 · 서약서에 서명한 날 (2026-12-19)
  if(id==='gedit'){ const g=typeof gdStateOf==='function' ? gdStateOf(editingId) : null; return g && g.edit ? ymd(new Date(g.edit)) : todayYmd(); }   // 예약 신청서 변경 내용 검토 = 고쳐 낸 날
  if(id==='remind') return r.cancelRemind || todayYmd();   // 취소 리마인드 = 고른 날 (2026-12-11)
  if(id==='paycheck') return ymd(nextDay(r.linkSent || new Date().toISOString()));   // 입금 확인 = 결제링크 보낸 다음날
  if(id==='staffbrief') return r.date ? staffFri(r.date) : todayYmd();   // 담당자에게 일정 전달 = 방문 전주 금요일 (2026-11-21 · 예전: 프로그램이 있으면 방문 주 월요일, 굿즈만이면 방문 전날)
  if(id==='goodsprep' || /^prep:/.test(id)){ if(!r.date) return todayYmd(); const d=new Date(r.date+'T00:00'); d.setDate(d.getDate()-1); return ymd(d); }   // 방문 전날 (담당자 준비 과업도)
  return todayYmd();
}
const taskDue = t => t.due || (t.at ? ymd(new Date(t.at)) : todayYmd());   // 예전 과업은 생긴 날
const DOC_SUBS = { quote:[['make','견적서 생성'],['send','견적서 전송'],['nas','견적서 NAS에 업로드']], stmt:[['make','거래명세서 생성'],['send','거래명세서 전송'],['nas','거래명세서 NAS에 업로드']] , clergy:[['ask','고객에게 정보 받기'],['sheet','대구대교구 입력']],   // 2026-12-18 이름 바꿈(예전 「예약자에게 정보 요청 · 대구대교구 시트 기입」 · 저장된 체크는 열쇠 ask · sheet 그대로)
  mabang:[['time','시간 확인'],['pay','결제방식 정하기'],['report','마방측에 내용 보고하기'],['menu','메뉴 선택']],
  gcall:[['call','예약내용 확인 후 전화'],['mail','단체관람 안내서와 서약서 메일로 송부']] };   // 전화 상담 진행 = 문서 허브 ① 단체예약 신청서가 들어오면 (2026-12-19 · GDOC_RULES · 21-doc-hub.js)   // 몽몽마방 관련 과업 (2026-11-27 · MABANG_RULES)   // 대구대교구 특별 할인이 들어가면 (2026-11-17)
const ONSITE_SUB = '현장 결제 인원 확인 연락';   // 다음주 예약 점검의 세부 과업 (현장 결제일 때 · 2026-11-23 · 예전엔 따로 과업 onsitecall)
// 방문 전주 금요일 (방문 주 월요일 − 3일). 이미 지났으면 방문일 전날, 그것도 지났으면 오늘 (전주 목요일 tbdLimit 와 같은 규칙)
function staffFri(d){ const t=new Date(d+'T00:00'); if(isNaN(t)) return todayYmd(); t.setDate(t.getDate()-((t.getDay()+6)%7)-3); const fri=ymd(t), today=todayYmd(); if(fri>=today) return fri; const p=new Date(d+'T00:00'); p.setDate(p.getDate()-1); const pd=ymd(p); return pd>=today ? pd : today; }
const staffFriName = d => d && staffFri(d)===(()=>{ const t=new Date(d+'T00:00'); t.setDate(t.getDate()-((t.getDay()+6)%7)-3); return ymd(t); })() ? '방문 전주 금요일' : '방문 전날';
const FOLLOW_DUE = new Set(['onsitecall','wkcheck','staffbrief','goodsprep','paycheck']);   // 답변일 · 방문일이 바뀌면 기한도 따라감 (직접 바꾸기 전까지)
// 예약에서 아직 안 넣은 칸 (예약 내역의 빨간 칸 · 관람 인원 · 입장시각) — 미정 항목 확인 연락의 세부 과업 (2026-11-20 · 프로그램 담당은 고객님께 묻는 것이 아니라 뺌)
function askMissing(){ const out=[];
  if(!String(rec.people||'').trim()) out.push('관람 인원'); if(!String(rec.tin||'').trim()) out.push('입장 시간');
  itemKeysFromRec().forEach(k=>{ const t=itemKind(k), nm=itemName(k);
    if(!String(itemQty(k)||'').trim() || String(itemQty(k)).trim()==='0') out.push(`${nm} ${itemUnit(k)==='명'?'인원':itemUnit(k)==='개'?'수량':'시간 수'}`);
    if(t==='mb' && !mbTimes()[0]) out.push(`${nm} 시간`);
    if(t==='prog' && !COUPON_IN_GOODS.includes(k)){ if(!tmTimes(k)[0]) out.push(`${nm} 시간`); if(FIELDS.some(f=>f[1]==='plc_'+k) && !rec['plc_'+k]) out.push(`${nm} 장소`); if(FIELDS.some(f=>f[1]==='crs_'+k) && !crsNorm(rec['crs_'+k])) out.push(`${nm} 출발지`); } });
  return out; }
function syncAutoTasks(){
  const want = [], consult = quietStage(effStage(rec));   // 예약상담은 기록용: 추후 과업 없음
  const needAsk = !!rec.tbd || askMissing().length>0;   // 미정 항목 · 아직 안 넣은 칸(빨간 칸)이 있음 → 다음주 예약 점검의 세부 과업으로 (2026-11-23 · 예전 「미정 항목 확인 연락」)   // 미정 항목 · 아직 안 넣은 칸(빨간 칸)이 있으면 연락 (2026-11-20)   // 미정 항목(결제 방법 포함)이 있으면 답변일에 연락
  // 현장 결제 인원 확인 연락: 따로 과업을 만들지 않고 다음주 예약 점검의 세부 과업으로 (2026-11-23 · 아래 ONSITE_SUB)
  if((rec.date && (rec.date>=todayYmd() || tasks.some(t=>t.id==='wkcheck'))) || needAsk) want.push('wkcheck');   // 다음주 예약 점검 (2026-11-20 · 지난 방문일은 새로 만들지 않음): 미정 · 미입력 항목이 없어도 예약마다 방문일 전주 목요일에 점검 (예전엔 나의 할일에 한 줄로 모아서)
  if(needsErp(rec)) want.push('erp', 'erpcheck');   // 전산 예약 + 전산 내역을 붙여 넣어 예약 내용과 총 금액 · 할인이 같은지 대조 (같으면 자동 완료)
  // 문서 허브 (2026-12-19 · 21-doc-hub.js · GDOC_RULES): ① 단체예약 신청서가 들어오면 「전화 상담 진행」 · ③ 서약서에 서명하면 「전산 예약」 대신 「전산예약하기」
  //  문서 허브로 신청서 · 서약서가 들어온 예약만 (예전 예약 · 전화로 만든 예약은 그대로) · 서명 전에는 전산 예약 과업을 만들지 않음 (② 안내서만으로는 그대로) · 이미 있는 「전산 예약」 과업은 그대로
  { const gd=typeof gdStateOf==='function' ? gdStateOf(editingId) : null;
    if(gd && gd.edit) want.push('gedit');   // 고객이 신청서를 고쳐 보냄 → 바뀐 점 검토 (예약 내역에는 넣지 않음 · 2026-12-19 · 메모는 아래)
    if(gd && (gd.apply || gd.pledge)){ if(gd.apply) want.push('gcall');
      if(!tasks.some(t=>t.id==='erp' && !t.removed)){ const i=want.indexOf('erp'); if(i>=0) want.splice(i,1);
        if(gd.pledge){ if(needsErp(rec)) want.push('gerp'); }
        else if(!rec.erp){ const j=want.indexOf('erpcheck'); if(j>=0) want.splice(j,1); } } } }
  // 문서 허브 체크 (2026-12-19 저녁 운영팀 「신청서 앞에 체크 하나 · 안내서와 서약서를 묶어 체크 하나 · 체크하면 추후과업」): 고객에게 보낼 멘트(예약 전용 링크)를 복사하는 과업 · 예약상담에서도 생김
  if(rec.wantApply) want.push('gasend');
  if(rec.wantGdoc) want.push('gdsend');
  if(rec.wantVisit) want.push('gvsend');   // 문서 허브 ④ 사전답사 체크 (2026-12-19 · 운영팀 「사전답사 체크를 누르면 사전답사 보내라는 추후과업」)
  if(rec.pay==='세금계산서') want.push('tax');
  if(rec.pay==='결제링크') want.push('linksend', 'paycheck');   // 결제링크: 보내기(오늘) · 입금 확인(보낸 다음날). 예약 내용의 버튼과 서로 맞춤
  if(rec.wantQuote) want.push('quote');
  if(rec.wantStmt) want.push('stmt');
  const ms=missingStaff(rec); if(ms.length) want.push('progstaff');   // 프로그램 담당이 비면 입력하라고
  const mbNeed=mbNeedsMenu(rec);   // 몽몽마방 예약인데 메뉴를 안 고름 → 「몽몽마방 관련 과업」의 세부 과업 「메뉴 선택」 (2026-11-27 · 예전엔 따로 과업 mbmenu)
  if(rec.goods) want.push('goodsprep');   // 굿즈가 들어가면 방문 전날까지 굿즈 준비 (그날 13시 · 17시 알림)
  if(rec.date && STAFF_BASES().some(k=>rec[k])) want.push('staffbrief');   // 프로그램 · 굿즈가 있으면 담당자에게 일정 전달 (마감 = 방문 전주 금요일, 2026-11-21) (영업 담당이 직접 체크)
  // 담당자 준비 과업 (2026-11-24): 담당으로 고른 사람마다 하나 (예약상담 · 방문일이 지난 예약은 새로 만들지 않음)
  //  추후과업 메시지 관리 「단체 준비」에서 끄거나(off) 조건(when)을 바꿀 수 있음 · 메모는 쓰지 않음(예전 메모도 지움)
  const prepCfg = (typeof tcfgOf==='function' && tcfgOf('prep')) || {}, prepOn = !prepCfg.off && (!Array.isArray(prepCfg.when) || (typeof tcfgCondOk==='function' && tcfgCondOk({conds:prepCfg.when}, rec, {})));
  if(prepOn && !consult && (!rec.date || rec.date>=todayYmd() || tasks.some(t=>/^prep:/.test(t.id)))) prepWho(rec).forEach(w=>{ const id='prep:'+w; want.push(id);
    const t=tasks.find(x=>x.id===id); if(!t) tasks.push({id, who:w, title:prepTitle(rec, w), done:false, memo:'', at:new Date().toISOString(), due:autoDue(id, rec)});
    else { if(!t.whoSet) t.who=w; if(!t.titleSet) t.title=prepTitle(rec, w); t.memo=''; delete t.noteEdit; } });
  if(memoNew().length) want.push('memocheck');   // 예약 메모 확인 (2026-11-24 · 아래 memocheck)
  if(rec.mabangL || rec.mabangTime) want.push('mabang');   // 몽몽마방이 들어가면 「몽몽마방 관련 과업」 하나 (세부 과업: 시간 확인 · 결제방식 정하기 · 마방측에 내용 보고하기 · 메뉴 선택 — 2026-11-27 · 예전엔 따로 과업 mbcall · mbmenu)
  if(couponList(rec).length && (!rec.date || rec.date>=todayYmd() || tasks.some(t=>t.id==='coupon'))) want.push('coupon');   // 음료쿠폰이 들어가면 「음료쿠폰 관련 과업」 하나 (2026-12-04 · 문구 · 예약 목록 이미지를 담당자에게 · 방문일이 지난 예약은 새로 만들지 않음)
  if((parseInt(rec.dClergy)||0)>0) want.push('clergy');   // 대구대교구 특별 할인 → 대구대교구 정보 기입 (예약자에게 정보 요청 · 대구대교구 시트 기입)
  // 전산 예약 수정: 전산 등록을 마친 뒤 인원 · 날짜 · 식사 등이 바뀌면 생김
  const e0=tasks.find(t=>t.id==='gerp' && !t.removed) || tasks.find(t=>t.id==='erp');   // 전산예약하기(gerp · 문서 허브)도 전산 예약과 같게 (2026-12-19)
  if(e0){ e0.done=!!rec.erp;
    if(e0.done && e0.base && e0.base.v!==5){ const f0=tasks.find(t=>t.id==='erpfix'); const T=[e0.doneAt, f0&&f0.done&&f0.doneAt, /^\d{4}-\d{2}-\d{2}$/.test(rec.erp||'') ? rec.erp+'T23:59:59' : ''].filter(Boolean).sort().pop() || ''; e0.base = T ? erpBaseUp(e0.base, T) : erpSnap(); }   // 예전 기준(v:3 · v:4) → 수정 기록으로 되살림
    if(e0.done && !e0.base){ const f0=tasks.find(t=>t.id==='erpfix' && !t.done && (t.changes||[]).length && t.at); e0.base = f0 ? erpBaseUp({v:0}, new Date(new Date(f0.at).getTime()-1).toISOString()) : erpSnap(); }   // 기준이 없는데 (다음날 고객 응대 준비 등에서 생긴) 전산 예약 수정이 열려 있으면 그 전 내용을 기준으로
    if(!e0.done) delete e0.base; }
  tasks.forEach(t=>{ if(t.noteEdit && /출입구\s*미정/.test(t.noteEdit)) t.noteEdit=t.noteEdit.split(/\s+\/\s+/).filter(p=>!/^출입구\s*미정$/.test(p.trim())).join(' / ').replace(/\s*출입구\s*미정\s*\/?\s*/g,' ').trim(); });   // 예전 문구의 「출입구 미정」은 안 씀 (2026-11-19)
  tasks.forEach(t=>{ if(t.id==='erpfix' && t.noteEdit && /런치|디너/.test(t.noteEdit)) t.noteEdit=t.noteEdit.split(/\s+\/\s+/).filter(p=>!/^(런치\s*[12]부|디너)$/.test(p.trim())).join(' / '); });   // 전산 예약 수정 문구엔 런치 · 디너 안 씀
  const fixes = e0 && e0.base ? erpDiff(e0.base, erpSnap()) : [];
  if(fixes.length) want.push('erpfix');
  if(rec.tour) want.push('tour');   // 사전 답사가 잡히면 답사도 전산에 예약
  if(effStage(rec)==='예약취소' && rec.cancelRemind) want.push('remind');   // 취소 리마인드 (2026-12-11): 일정 변경으로 취소하며 고른 날에 영업 담당에게 다시 연락하라는 과업
  if(typeof tcfgWant==="function") tcfgWant(rec, want);
  { ['tbdcall','onsitecall'].forEach(id=>{ const i=want.indexOf(id); if(i>=0) want.splice(i,1); });   // 「미정 항목 확인 연락」 · 「현장 결제 인원 확인 연락」은 따로 만들지 않음 (다음주 예약 점검의 세부 과업)
    if(needAsk && !want.includes('wkcheck') && !(typeof tcfgOf==='function' && (tcfgOf('wkcheck')||{}).off)) want.push('wkcheck'); }   // 방문일이 아직 없어도 물어볼 것이 있으면 점검 과업   // 추후과업 메시지 관리: 끈 과업은 빼고 조건이 맞는 새 과업은 넣음 (2026-11-20)
  if(consult){ const keep=want.filter(id=>id==='tour' || id==='clergy' || id==='memocheck' || id==='remind' || id==='gasend' || id==='gdsend' || id==='gvsend' || id==='gedit'); want.length=0; want.push(...keep); }   // 예약상담이면 자동 과업은 사전답사 전산 예약 · 예약 메모 확인(2026-11-26)만 (손대지 않은 것은 아래에서 빠짐)
  mbMigrate();   // 예전 몽몽마방 과업(mbcall · mbmenu) → 몽몽마방 관련 과업 (새로 만들기 전에)
  want.forEach(id=>{ if(!tasks.some(t=>t.id===id)) tasks.push({id, title:AUTO_TASKS[id], done:false, memo: id==='tour' ? tourMemo(rec) : id==='remind' ? remindMemo(rec) : '', ...(id==='remind' ? {memoAuto:1} : {}), ...(id==='tour' ? {memoTour:tourMemo(rec)} : {}), at:new Date().toISOString(), due:autoDue(id, rec), ...(id==='wkcheck' && editingId && rec.date && wkDone(rec.owner||savedOwner()||'', prevWeekThu(rec.date))[editingId] ? {done:true, doneAt:wkDone(rec.owner||savedOwner()||'', prevWeekThu(rec.date))[editingId]} : {})}); });   // 사전 답사 과업 메모 = 답사 정보
  { const gd=typeof gdStateOf==='function' ? gdStateOf(editingId) : null; tourReopen(tasks.find(t=>t.id==='tour'), gd, rec.tour); }   // 고객이 사전답사 신청을 고쳐 다시 냄 → 과업 다시 열기 (2026-12-21 · 위 tourReopen)
  // 예약 신청서 변경 내용 검토하기 (2026-12-19 운영팀): 메모 = 고객이 고친 바뀐 점(예약 메모에 들어간 그대로) · 끝낸 뒤 또 고쳐 내면 다시 열리고 메모를 새 것으로 · 열려 있으면 아래에 더함
  { const g0=tasks.find(t=>t.id==='gedit'), gd=typeof gdStateOf==='function' ? gdStateOf(editingId) : null;
    if(g0 && g0.removed && gd && gd.edit && String(g0.editAt||'')<gd.edit){ delete g0.removed; g0.done=true; }   // 지운 뒤에 또 고쳐 내면 되살림 (아래에서 다시 열림)
    const ge = g0 && !g0.removed ? g0 : null;
    if(ge && gd && gd.edit && String(ge.editAt||'')<gd.edit){ const tx=gd.editText||'';
      if(ge.done || !ge.editAt){ ge.memo=tx; ge.editFrom=gd.edit; if(ge.done){ ge.done=false; ge.doneAt=''; delete ge.manualDone; delete ge.doneBy; delete ge.autoDone; delete ge.autoWhy; } }   // editFrom = 이번에 열린 뒤 처음 고쳐 낸 일시 (그 뒤 고쳐 낸 것을 모두 견줌)
      else ge.memo=[String(ge.memo||'').replace(/\s+$/,''), tx].filter(Boolean).join('\n\n');
      ge.editAt=gd.edit; if(!ge.dueSet) ge.due=ymd(new Date(gd.edit)); }
    //  예약 내역을 고친 신청서대로 고쳤으면 저절로 완료 (2026-12-21 운영팀 · 19-apply-view.js gaEditDone) — 바뀐 줄마다 지금 예약이 마지막 신청서와 같을 때 · 추후과업 메시지 관리 「저절로 완료 안 함」이면 그대로
    if(ge && !ge.done && gd && gd.edit && typeof gaEditDone==='function' && !(typeof tcfgOf==='function' && (tcfgOf('gedit')||{}).noAutoDone)){ let ok=false; try{ ok=gaEditDone(rec, editingId, ge.editFrom||ge.editAt||gd.edit); }catch(_){}
      if(ok){ ge.done=true; ge.doneAt=new Date().toISOString(); ge.autoDone=true; ge.autoWhy='예약 내역이 고친 신청서와 같음'; } } }
  { const rm=tasks.find(t=>t.id==='remind' && !t.removed); if(rm && !rm.memo && !rm.memoAuto){ rm.memo=remindMemo(rec); rm.memoAuto=1; }   // 메모 = 고객 담당자 이름(연락처) — 처음 한 번만 채움 (2026-12-11 저녁 · 14-task-sim.js remindMemo)
      // 리마인드 날짜를 고치면 과업 마감도 따라감 · 끝낸 뒤에 날짜를 새로 잡으면 다시 열림 (직접 바꾼 마감은 그대로)
    if(rm && want.includes('remind') && !rm.dueSet && rm.due!==rec.cancelRemind){ rm.due=rec.cancelRemind; if(rm.done){ rm.done=false; rm.doneAt=''; delete rm.manualDone; delete rm.doneBy; delete rm.autoDone; } } }
  if(typeof tcfgSubs==="function") tcfgSubs(tasks);
  if(typeof tcfgWhoApply==="function") tcfgWhoApply(tasks);   // 추후과업 메시지 관리의 담당 (2026-11-25)
  if(typeof tcfgOnFix==="function") tcfgOnFix(tasks);   // 다시 켠 과업: 끈 동안 지난 마감 → 다시 켠 날 (js/taskcfg.js · 2026-11-25)
  // 예약내역&전산 확인 (pplchk · 2026-11-24): 가장 최근에 붙여 넣은 전산 내역이 지금 예약 내역과 같으면(총 금액 · 할인 · erpCheck) 바뀐 내용이 이미 전산에 반영된 것 → 저절로 완료
  //  열지 않은 예약도 같음 (나의 할일 · 첫 화면) · 추후과업 메시지 관리 「전날 확인 변경 → 예약내역&전산 확인」의 📋 규칙
  { const pc=tasks.find(t=>t.id==='pplchk' && !t.removed);
    if(pc && !pc.done && (erpList||[]).length && !(typeof tcfgOf==='function' && (tcfgOf('pplchk')||{}).noAutoDone)){ let ok=false; try{ ok=erpCheck().ok; }catch(_){}
      if(ok){ pc.done=true; pc.doneAt=new Date().toISOString(); pc.autoDone=true; pc.autoWhy='가장 최근 전산 내역에 이미 반영됨'; } } }
  // 예약 메모 확인 (2026-11-24): 안 읽은 메모(영업 담당이 아닌 사람이 예약 메모를 고친 것 · 남긴 메모)가 있으면 영업 담당에게 · 누가 고쳤는지 (memoBy) · 모두 확인하면 저절로 완료 · 새로 고치면 다시 열림
  //  2026-11-26: 예약상담 · 예약취소 단계에서도 생김 (예전엔 그 단계는 자동 과업이 없어 안 떴음) · 영업 담당이 이 과업을 지운 뒤에도 누가 또 고치면 다시 생김 (예전엔 한 번 지우면 그 예약에서는 다시 안 떴음)
  { const mc0=tasks.find(t=>t.id==='memocheck');
    if(mc0 && mc0.removed){ const last=memoNew().map(m=>m.t||'').sort().pop()||''; if(last && last>(mc0.doneAt||'')){ delete mc0.removed; delete mc0.doneBy; } }   // 지운 뒤에 새로 고친 메모가 있으면 되살림 (아래에서 다시 열림)
    const mc = mc0 && !mc0.removed ? mc0 : null;
    if(mc){ const nm=memoNew(), now=new Date().toISOString();
      mc.memoBy=[...new Set(nm.map(m=>m.by))].join(', '); mc.memoAt=nm.map(m=>m.t||'').sort().pop()||'';
      if(!nm.length && !mc.done){ mc.done=true; mc.doneAt=now; mc.autoDone=true; }
      if(nm.length && mc.done && (!mc.doneAt || mc.memoAt>mc.doneAt)){ mc.done=false; mc.doneAt=''; delete mc.manualDone; delete mc.autoDone; mc.due=todayYmd(); mc.at=now; } } }
  // 담당자에게 일정 전달 (2026-11-24): 담당자마다 세부 과업 「김선영 : 동행 도슨트」 (id s:이름 · 모두 체크하면 완료 · 담당이 빠지면 그 줄도 뺌)
  { const sb=tasks.find(t=>t.id==='staffbrief' && !t.removed);
    if(sb){ const W=prepWho(rec), xs=sb.xsubs ||= [];
      W.forEach(w=>{ const ttl=`${w} : ${prepItems(rec, w).join(' · ')||'단체 일정'}`, x=xs.find(y=>y.id==='s:'+w); if(x) x.title=ttl; else { xs.push({id:'s:'+w, title:ttl, done:false}); if(sb.done && !sb.manualDone){ sb.done=false; delete sb.doneAt; } } });
      for(let i=xs.length-1;i>=0;i--) if(/^s:/.test(xs[i].id) && !W.includes(xs[i].id.slice(2)) && !xs[i].done) xs.splice(i,1); } }   // 추후과업 메시지 관리의 세부 과업 (2026-11-20)
  // 미정 항목 확인 연락 (2026-11-20): 미정 항목 + 빨간 칸(아직 안 넣은 것)을 세부 과업으로 — 하나씩 체크하며 고객님께 여쭘. 다 체크하면 완료
  { const tq=tasks.find(t=>t.id==='wkcheck' && !t.removed), old=tasks.find(t=>t.id==='tbdcall');
    if(old){   // 예전에 저장된 「미정 항목 확인 연락」: 체크해 둔 세부 과업 · 메모를 다음주 예약 점검으로 옮기고 없앰 (2026-11-23)
      if(tq && !old.removed){ const xs=tq.xsubs ||= []; (old.xsubs||[]).forEach(x=>{ if(!xs.some(y=>y.title===x.title)) xs.push(x); }); if(old.memo && !String(tq.memo||'').includes(old.memo)) tq.memo=[tq.memo, old.memo].filter(Boolean).join(' / '); }
      tasks.splice(tasks.indexOf(old), 1); }
    if(tq){ const want2=!want.includes('wkcheck') || (typeof tcfgNoAutoSubs==='function' && tcfgNoAutoSubs('wkcheck')) ? [] : [...String(rec.tbd||'').split(/\s*,\s*/).filter(Boolean).map(l=>`미정 · ${l}`), ...askMissing().map(l=>`미입력 · ${l}`)];
    const xs=tq.xsubs||[], keep=xs.filter(x=>!/^q:/.test(x.id) || want2.includes(x.title)); want2.forEach(l=>{ if(!keep.some(x=>x.title===l)){ keep.push({id:'q:'+Date.now().toString(36)+Math.random().toString(36).slice(2,5), title:l, done:false}); if(tq.done){ tq.done=false; delete tq.doneAt; delete tq.doneBy; delete tq.autoDone; } } }); tq.xsubs=keep; }   // 점검을 끝낸 뒤에 물어볼 것이 새로 생기면 다시 열림
    // 현장 결제 인원 확인 연락 (2026-11-23): 현장 결제 예약이면 다음주 예약 점검의 세부 과업 「p:onsite」(맨 위). 예전에 따로 저장된 과업(onsitecall)은 체크 · 메모를 옮기고 없앰
    const os=tasks.find(t=>t.id==='onsitecall'), osOn = !!tq && want.includes('wkcheck') && rec.pay==='현장 결제' && !!rec.date && !(typeof tcfgNoOnsiteSub==='function' && tcfgNoOnsiteSub());
    if(tq){ const xs=tq.xsubs ||= [], i=xs.findIndex(x=>x.id==='p:onsite');
      if(osOn && i<0){ const was=!!(os && os.done && !os.removed); xs.unshift({id:'p:onsite', title:ONSITE_SUB, done:was, ...(was && os.doneAt ? {doneAt:os.doneAt} : {})});
        if(!was && tq.done && !os){ tq.done=false; delete tq.doneAt; delete tq.doneBy; delete tq.autoDone; } }   // 점검을 끝낸 뒤 현장 결제로 바뀌면 다시 열림
      if(!osOn && i>=0) xs.splice(i,1);   // 현장 결제가 아니게 되면 뺌
      if(os){ if(os.memo && !String(tq.memo||'').includes(os.memo)) tq.memo=[tq.memo, os.memo].filter(Boolean).join(' / '); tasks.splice(tasks.indexOf(os), 1); } } }
  // 방문일 · 답변일 · 결제링크 전송일을 따라가는 마감: 이미 지난 마감은 그 바탕(dueKey)이 그대로면 그대로 둠 (2026-11-21 · 예전엔 지나면 「방문일 전날 · 오늘」로 밀려 빨간 「지남」이 사라졌음)
  { const dk=[rec.date||'', rec.tbdDate||'', rec.linkSent||''].join('|'), td=todayYmd();
    tasks.forEach(t=>{ if((FOLLOW_DUE.has(t.id) || /^prep:/.test(t.id)) && !t.dueSet && !t.done){ const keep = t.due && t.due<td && (t.dueKey===undefined || t.dueKey===dk); if(!keep){ const d=autoDue(t.id, rec); if(t.due!==d) t.due=d; } t.dueKey=dk; } if(!t.due) t.due=taskDue(t); }); }
  tasks.forEach(t=>{ if(!t.custom && !t.titleSet && AUTO_TASKS[t.id] && t.title!==AUTO_TASKS[t.id]) t.title=AUTO_TASKS[t.id]; if((t.id==='pplchk' || t.id==='erpkeep') && !t.titleSet && AUTO_TASKS[t.id] && t.title!==AUTO_TASKS[t.id]) t.title=AUTO_TASKS[t.id]; });   // 추후과업 메시지 관리에서 바꾼 이름 (직접 고친 제목은 그대로)
  const fx=tasks.find(t=>t.id==='erpfix');
  if(fx && !fx.removed){ if(fixes.length){ if(fx.done){ fx.done=false; fx.at=new Date().toISOString(); fx.due=todayYmd(); delete fx.dueSet; } fx.changes=fixes; fx.v=4; } else if(!fx.done && e0 && e0.base){ fx.changes=[]; if(!(fx.xsubs||[]).length){ fx.done=true; fx.doneAt=new Date().toISOString(); fx.autoDone=true; } } }   // 예약 내용이 전산에 올린 때와 같아지면 저절로 완료 (2026-11-19)
  // 하위 과업: 견적서 · 거래명세서는 기본 3개(생성 · 전송 · NAS 업로드) + 누구나 직접 추가한 세부 과제(xsubs). 하위 과업이 있으면 모두 체크될 때 완료
  // (전산 예약 · 프로그램 담당처럼 칸을 채우면 끝나는 과업은 하위 과업과 상관없이 그 조건으로)
  // 몽몽마방 관련 과업 (2026-11-27): 세부 과업 「결제방식 정하기」 · 「메뉴 선택」은 예약 내역의 칸을 채우면 저절로 체크 (칸이 바뀐 때에만 맞춤 — 그 사이 사람이 직접 체크하거나 푼 것은 그대로)
  { const mb=tasks.find(t=>t.id==='mabang' && !t.removed), ds=DOC_SUBS.mabang||[];
    if(mb){ if(!mb.subs) mb.subs=Object.fromEntries(ds.map(([k])=>[k, !!mb.done]));
      const on=want.includes('mabang'), au=mb.au ||= {};
      [['pay', on && !!rec.mabangPay && rec.mabangPay!=='미정'], ['menu', on && !mbNeed]].forEach(([k,ok])=>{ if(!ds.some(([x])=>x===k)) return;
        if(ok && !au[k]){ au[k]=1; mb.subs[k]=true; } if(!ok && au[k]){ au[k]=0; mb.subs[k]=false; } }); } }
  // 몽몽마방 인원 · 음료쿠폰 매수가 바뀌면 다시 (2026-12-16 운영팀 「인원이 줄거나 늘었을 때 다 공유해야」): 과업마다 마지막으로 본 수(t.qty)를 두고, 끝낸 뒤에 수가 달라지면 다시 열림(마감 = 그날)
  //  몽몽마방은 세부 과업 「마방측에 내용 보고하기」 · 음료쿠폰은 메시지 관리에서 더한 세부 과업(c:)을 풀어 다시 보내게 · 열려 있는 동안 바뀌면 수만 따라감(겹쳐 만들지 않음) · 처음 보는 예전 과업은 수만 적어 둠 · 날짜 · 시간 · 메뉴만 바뀐 것은 그대로
  { const now=new Date().toISOString();
    [['mabang', String(numOf(rec.mabangL)||'')], ['coupon', couponList(rec).map(c=>c.name+' '+c.qty).join(', ')]].forEach(([id,q])=>{ const t=tasks.find(x=>x.id===id && !x.removed); if(!t || !want.includes(id)) return;
      if(t.qty===undefined || t.qty===q){ t.qty=q; return; }
      if(t.done){ t.done=false; t.doneAt=''; delete t.manualDone; delete t.doneBy; delete t.autoDone; t.due=todayYmd(); delete t.dueSet; t.at=now;
        if(id==='mabang' && t.subs) t.subs.report=false; (t.xsubs||[]).forEach(x=>{ if(/^c:/.test(String(x.id))) x.done=false; }); }
      t.qty=q; }); }
  moneySync(want);   // 금액 연동 과업: 금액이 바뀌면 값을 바꾸고, 끝낸 것은 다시 엶 (2026-12-22 · 아래 MONEY_TASKS)
  // 문서 허브 보내기 과업: 고객이 신청서를 냈으면 「신청서 보내기」 · 서약서에 서명했으면 「안내서 · 서약서 보내기」는 저절로 완료 · 「안내서 · 서약서 보내기」를 끝내면 「전화 상담 진행」의 세부 과업 「안내서와 서약서 메일로 송부」도 체크
  { const gd=typeof gdStateOf==='function' ? gdStateOf(editingId) : null, now=new Date().toISOString();
    [['gasend', gd && gd.applyAny], ['gdsend', gd && gd.pledge], ['gvsend', gd && gd.visit]].forEach(([id,at])=>{ const t=tasks.find(x=>x.id===id && !x.removed); if(t && at && !t.done){ t.done=true; t.doneAt=now; t.autoDone=1; } });
    const gs=tasks.find(x=>x.id==='gdsend' && !x.removed && x.done), gc=tasks.find(x=>x.id==='gcall' && !x.removed && !x.done);
    if(gs && gc && !(gc.subs||{}).mail) gc.subs={...(gc.subs||{}), mail:true}; }
  tasks.forEach(t=>{ if(t.removed) return; const ds=DOC_SUBS[t.id]; if(ds && !t.subs) t.subs=Object.fromEntries(ds.map(([k])=>[k, !!t.done]));   // 삭제한 과업은 그대로
    if(ds && t.subs && t.done) ds.forEach(([k])=>{ if(!(k in t.subs)) t.subs[k]=true; });   // 추후과업 메시지 관리에서 세부 과업을 더해도 이미 끝난 과업은 다시 열리지 않게 (2026-11-21)
    if(['erp','gerp','erpcheck','progstaff'].includes(t.id)) return;
    if(t.id==='tour' && typeof tourPasted==='function' && !tourPasted(t)) return;   // 사전답사 전산 등록: 전산 내역을 붙여 넣은 뒤에만 세부 과업(「전산 고치기」 등)을 모두 체크하면 완료 (2026-12-22)
    const st=[...(ds ? ds.map(([k])=>!!t.subs[k]) : []), ...(t.xsubs||[]).map(x=>!!x.done)]; if(!st.length) return;
    const all=st.every(Boolean); if(all && !t.done){ t.done=true; t.doneAt=new Date().toISOString(); } if(!all && t.done && !t.manualDone){ t.done=false; t.doneAt=''; } });   // 위 체크로 끝낸 과업(manualDone)은 하위 과업이 남아도 완료 그대로
  tasks = tasks.filter(t=> t.custom || want.includes(t.id) || t.done || t.memo || (t.files||[]).length || (t.subs && Object.values(t.subs).some(Boolean)) || (t.xsubs||[]).some(x=>x.done || !/^c:/.test(String(x.id))));   // 조건이 사라진 자동 과업은 (손대지 않았으면) 뺌 · 추후과업 메시지 관리의 세부 과업(c:)만 있고 하나도 체크 안 한 것도 손대지 않은 것 (2026-11-26 · 예전엔 세부 과업을 정해 둔 과업은 조건이 사라져도 남았음)
  const ps=tasks.find(t=>t.id==='progstaff' && !t.removed); if(ps){ ps.done=!ms.length; ps.missing=ms.map(k=>semXName(k, rec)||LABEL[k]||k); }   // 어느 품목의 담당이 비었는지 (세미나 도슨트 2회 이상은 「세미나 도슨트 2회차」 · 2026-11-27) → 과업 보조 설명 {빈담당}
  const ec=tasks.find(t=>t.id==='erpcheck'); if(ec){ const c=erpCheck(); const was=ec.done; ec.done=c.ok; ec.check=c; if(c.ok && !was) ec.doneAt=new Date().toISOString(); if(!c.ok) ec.doneAt=''; }   // 전산 내역 대조: 맞으면 자동 완료, 다르면 다시 열림
  { const ls=tasks.find(t=>t.id==='linksend'); if(ls){ if(!rec.linkSent && ls.done && ls.manualDone){ rec.linkSent=ls.doneAt||new Date().toISOString(); touched.add('linkSent'); }   // 나의 할일 · 알림에서 체크한 것 → 전송 일시로
      ls.done=!!rec.linkSent; ls.doneAt=rec.linkSent||''; }   // 결제링크 전송 = 버튼을 누른 일시
    const pc=tasks.find(t=>t.id==='paycheck'); if(pc){ if(rec.paidAt){ pc.done=true; pc.doneAt=rec.paidAt; } else if(pc.done){ rec.paidAt=pc.doneAt||new Date().toISOString(); touched.add('paidAt'); } } }   // 입금 확인 (알림 팝업에서 완료한 것도 일시로)
  const ORDER=['gasend','gcall','gedit','gdsend','gvsend','tour','clergy','onsitecall','wkcheck','mabang','coupon','progstaff','staffbrief','goodsprep','gerp','erp','erpcheck','erpfix','quote','stmt','tax','linksend','paycheck'];
  // 순서: 마감일이 빠른 순, 마감일이 같으면 최근에 추가된 것이 위. 직접 옮긴 과업(ordSet)은 그 순서 그대로 두고,
  // 옮기지 않은 과업은 그 사이에 마감일에 맞게 끼워 넣음 (같은 마감일이면 직접 옮긴 것보다 위). 끝난 과업은 맨 아래
  const byNew=(a,b)=>taskDue(a).localeCompare(taskDue(b)) || String(b.at||'').localeCompare(String(a.at||''));
  const openT=tasks.filter(t=>!t.done), doneT=tasks.filter(t=>t.done).sort(byNew);
  const list=openT.filter(t=>t.ordSet).sort((a,b)=>a.ord-b.ord);
  openT.filter(t=>!t.ordSet).sort(byNew).forEach(t=>{ const d=taskDue(t); let i=list.findIndex(x=>x.ordSet && taskDue(x)>=d); if(i<0) i=list.length; list.splice(i,0,t); });
  tasks=[...list, ...doneT];
}
// 전산 예약 수정 (2026-11-19 v:5): 전산 등록(또는 전산 내역 다시 붙여넣기)을 마친 뒤 「예약 내용」이 하나라도 바뀌면 생김 (관람 인원 · 날짜 · 시간 · 식사 · 프로그램 · 결제 · 차량 …)
//  기준 = 전산에 올린 때의 예약 내용(erp 과업 base.s). 지금 내용이 기준과 같아지면(되돌리면) 전산 내역을 다시 붙여 넣지 않아도 저절로 완료
//  담당자 · 예약 메모 · 과업 · 전산 내역 · 미정 체크 · 견적서 요청 · 결제링크 · 사전답사처럼 전산 예약과 상관없는 칸은 보지 않음
const ERP_SKIP = /^(task|tmemo|tadd|tfile|tsub|tnote|tdue|tttl|twho|ttime|terp):|^(note|taskOrder|readDone|erp|erpList|tbd|tbdLate|tbdDate|stage|owner|wantQuote|wantStmt|wantApply|wantGdoc|wantVisit|linkSent|paidAt|tour|payContact|taxDate|etcDiscWhy|inotes|cancelWhy|cancelRemind)$/;
const contentSnap = s => Object.fromEntries(Object.entries(s||{}).filter(([k,v])=>!ERP_SKIP.test(k) && !isCKey(k) && String(v??'').trim()!=='').map(([k,v])=>[k, String(v).trim()]));
const erpSnap = () => ({v:5, s:contentSnap(snap())});
// 예전 기준(v:3 · v:4)은 수정 기록으로 되살림: 전산에 올린 때(T) 뒤의 기록을 거꾸로 되돌린 내용
function erpBaseUp(b, T){ if(!b || b.v===5) return b;
  const s={...snap()}; for(let j=hist.length-1;j>=0;j--){ const h=hist[j]; if(!h || !(String(h.t||'')>T)) break; Object.entries(h.ch||{}).forEach(([k,c])=>{ if(Array.isArray(c)) s[k]=c[0]||''; }); }
  return {v:5, s:contentSnap(s)}; }
// 예약 내역(품목 · 인원 · 할인)이 전산에 올린 때와 다른지 (2026-11-19): 다르면 「전산 예약 수정」을 끝낼 때 전산 내역을 다시 붙여넣음, 아니면 체크만
const ERP_ITEM_KEY = k => ['people','istu','views','viewN','viewSrc','sadam1','sadam2','sadamD','mabangL','mabangD','mabangMenu','goods','idisc','isp','idamt','etcDisc','etcDiscTo','etcDiscTx','etcDiscTf','feeSaw','feeShi'].includes(k) || PROG_KEYS().includes(k) || SPECIAL.some(s=>s.k===k);
function erpItemsChanged(){ const e0=tasks.find(t=>t.id==='gerp' && !t.removed) || tasks.find(t=>t.id==='erp'); if(!e0 || !e0.base || e0.base.v!==5) return true;
  const a=e0.base.s||{}, b=contentSnap(snap()); return [...new Set([...Object.keys(a), ...Object.keys(b)])].some(k=>ERP_ITEM_KEY(k) && (a[k]||'')!==(b[k]||'')); }
const erpDiff = (a,b) => { if(!a || a.v!==5 || !a.s) return [];
  return [...new Set([...Object.keys(a.s), ...Object.keys(b.s)])].filter(k=>(a.s[k]||'')!==(b.s[k]||'')).map(k=>{ const l=LABEL[k]||k, x=a.s[k]||'', y=b.s[k]||''; if(k==='views') return '관람 품목 · 인원이 바뀜'; return !x ? `${l} ${y} 입력` : !y ? `${l} ${x} 지움` : `${l} ${x} → ${y}`; }); };
const nextDay = iso => { const d=new Date(iso); d.setDate(d.getDate()+1); return d; };
// 하위 과업 칸: 기본 하위 과업(견적서 · 거래명세서) + 직접 추가한 세부 과제(× 로 빼기) + 추가 입력칸
function subsHTML(t){
  const ds=DOC_SUBS[t.id]||[];
  const go = k => t.id==='clergy' && k==='sheet' ? SY.openIcon('target="_blank" rel="noopener"', {href:'clergy.html', label:'대구대교구 무료입장 명부 열기', sm:1}) : '';   // 대구대교구 입력 → 무료입장 명부 바로가기 (2026-12-18)
  const rows=[...ds.map(([k,l])=>{ const lb=`<label class="tsub${t.subs&&t.subs[k]?' on':''}"><input type="checkbox" data-tsub="${esc(t.id)}|${k}"${t.subs&&t.subs[k]?' checked':''}> ${l}</label>`, g=go(k); return g ? `<div class="tsub-row">${lb}${g}</div>` : lb; }),
    ...(t.xsubs||[]).map(x=>`<div class="tsub-row"><label class="tsub${x.done?' on':''}"><input type="checkbox" data-xsub="${esc(t.id)}|${esc(x.id)}"${x.done?' checked':''}> ${esc(x.title)}</label><button type="button" class="tsub-del" data-xdel="${esc(t.id)}|${esc(x.id)}" title="세부 과제 빼기">×</button></div>`)];
  return `<div class="tsubs">${rows.join('')}<div class="tsub-add"><input data-ime="ko" data-xadd="${esc(t.id)}" placeholder="+ 세부 과제 추가 (적고 Enter)" autocomplete="off"><button type="button" class="btn" data-xaddbtn="${esc(t.id)}">추가</button></div></div>`;
}
function addXsub(tid){
  const inp=document.querySelector(`#taskList [data-xadd="${CSS.escape(tid)}"]`), v=inp ? inp.value.trim() : ''; const t=tasks.find(x=>x.id===tid);
  if(!v || !t) return;
  (t.xsubs ||= []).push({id:'x'+Date.now().toString(36), title:v, done:false});
  inp.blur(); renderTasks(); renderSide(); autoSave();
  document.querySelector(`#taskList [data-xadd="${CSS.escape(tid)}"]`)?.focus();   // 이어서 또 적을 수 있게
}
const consultTask = t => t.id==='gasend' || t.id==='gdsend' || t.id==='gvsend' || t.id==='gedit' || t.id==='tour' || t.id==='clergy' || t.id==='memocheck' || t.id==='remind' || t.custom;   // 예약상담에서 보이는 과업: 사전답사 전산 예약 + 예약 메모 확인(2026-11-26 · 예약상담 · 예약취소에서도 뜸) + 직접 추가한 과업
// 과업 담당 고르기 (2026-11-30 · 운영팀 요청 「추후과업에서 담당자를 드롭다운으로 · 자동으로 지정되던 것은 그대로 · 바꿀 수 있게」): 맨 위 「영업 담당 (기본)」 = t.who 없음 → 영업 담당이 함
//  다른 멤버를 고르면 t.who · t.whoSet → 그 사람의 나의 할일 · 첫 화면에 (js/group/14-task-sim.js taskForMe). 담당자 준비 과업(prep:)은 저절로 그 담당 — 바꾸면(whoSet) 다시 덮어쓰지 않음 (위 syncTasks)
//  2026-11-30 여러 명: 체크 목록(js/common.js SY.whoBtn)으로 한 명 이상 · t.who(첫 사람) + t.whos(모두) · 고른 사람 모두의 나의 할일에 · 누구든 체크하면 끝남
function tWhoSel(t){ const own=String(rec.owner||'').trim(), me=savedOwner(); let L=SY.whoList(t); if(L.length===1 && L[0]===own) L=[];
  return SY.whoBtn({sel:L, names:MEMBER_NAMES, def:own||'영업 담당', attrs:`data-twho="${esc(t.id)}" aria-label="과업 담당"`, cls:'twho'+(L.length?' set':'')+(L.includes(me) && me!==own?' me':'')}); }
document.addEventListener('sy-who', e=>{ const id=e.detail.ds.twho; if(id==null || !document.getElementById('taskList')) return; const t=tasks.find(x=>x.id===id); if(!t) return;
  const own=String(rec.owner||'').trim(), L=e.detail.list; SY.setWho(t, L.length===1 && L[0]===own ? [] : L); t.whoSet=1; renderTasks(); renderSide(); autoSave(); });
// 과업 알림 시각 (2026-12-01 · SY.timeBtn): t.time = '14:30' · 빼면 지움 — 그 시각 몇 분 전에 담당 모두에게 과업 알림 (js/group/15-lock-popups.js checkTimed)
document.addEventListener('sy-time', e=>{ const id=e.detail.ds.ttime; if(id==null || !document.getElementById('taskList')) return; const t=tasks.find(x=>x.id===id); if(!t) return;
  if(e.detail.time) t.time=e.detail.time; else delete t.time; renderTasks(); renderSide(); autoSave(); });
// 과업 제목에 마우스를 올리면 과업 이름 전체(잘린 제목 · 같은 날 운영팀 「이름만」 으로 줄임)를 공통 말풍선으로 (2026-12-22 운영팀 · 예전 「눌러서 제목 고치기」 · 누르면 고치는 것은 그대로)
const gTaskTip = t => String(t.title||'').trim();   // 2026-12-22 운영팀 「말풍선에는 과업 이름만 · 너무 길면 별로」 — 설명 · 메모는 넣지 않음
function renderTasks(){
  syncAutoTasks();
  const consultOnly = quietStage(effStage(rec));   // 예약상담: 자동 과업은 없고(사전답사 전산 예약만) 직접 추가한 과업은 그대로
  $('#taskAdd').hidden = false;
  const shownTasks = (consultOnly ? tasks.filter(consultTask) : tasks).filter(t=>!t.removed);   // 삭제한 자동 과업(removed)은 숨김 (다시 생기지 않게 기록만 남김)
  if(consultOnly && !shownTasks.length){ paintDocBtns(); $('#taskList').innerHTML=''; return; }
  paintDocBtns();
  const box=$('#taskList'), ae=document.activeElement, focus=box.contains(ae) && (ae.tagName==='TEXTAREA' || (ae.tagName==='INPUT' && ae.type!=='checkbox' && !ae.readOnly && !ae.classList.contains('dpick')));   // 메모 · 글자 칸에 쓰는 중일 때만 다시 그리지 않음
  const changeTag = t => { const txt=taskText(t); return !t.copied ? '' : t.copied===txt ? '<span class="hint" style="margin:0">붙여넣은 내용과 같음</span>' : '<span class="chg">예약 내용이 바뀜 · 다시 복사해서 붙여넣기</span>'; };
  if(focus){   // 메모를 쓰는 중이면 문구만 새로
    tasks.forEach(t=>{ const pre=document.getElementById('tpre_'+t.id); if(pre && document.activeElement!==pre) pre.value=taskText(t); const c=document.getElementById('tchg_'+t.id); if(c) c.innerHTML=changeTag(t); });
    return;
  }
  const SUB = { erp:'전산에 예약을 등록하고, 아래 문구를 전산 비고에 붙여넣은 뒤 체크하세요.', gerp:'전산에 예약을 등록하고, 아래 문구를 전산 비고에 붙여넣은 뒤 체크하세요.', tax:'고객 안내 후, 아래 내용으로 세금계산서 발행을 요청하세요.',
    quote:'아래 세 가지를 모두 체크하면 완료됩니다. 버튼을 누르면 견적서 사이트에 예약 내용이 채워집니다. 출력하면 「견적서 생성」이 체크되고, 출력한 내용은 견적서 사이트 발급 내역에서 봅니다.',
    stmt:'아래 세 가지를 모두 체크하면 완료됩니다. 버튼을 누르면 거래명세서로 채워집니다. 출력하면 「거래명세서 생성」이 체크되고, 출력한 내용은 견적서 사이트 발급 내역에서 봅니다.' };
  box.innerHTML = shownTasks.map(t=>{
    const txt=taskText(t);
    const sub = t.id==='paycheck' ? (rec.paidAt ? `입금 확인 ${esc(dtLabel(rec.paidAt))}` : rec.linkSent ? `결제링크를 ${esc(dtLabel(rec.linkSent))}에 보냈습니다. 입금되면 예약 내용의 <b>「입금 확인」</b>을 누르거나 체크하세요 (누른 일시가 기록됩니다). 보낸 다음날(${mdLabel(ymd(nextDay(rec.linkSent)))}) 아침에 이 창을 열면 확인 알림이 뜹니다.` : '결제링크를 먼저 보내세요 (결제링크 전송). 입금되면 예약 내용의 <b>「입금 확인」</b>을 누르거나 체크하세요.')
      : t.id==='linksend' ? (rec.linkSent ? `결제링크 전송 ${esc(dtLabel(rec.linkSent))}` : '고객님께 결제링크를 보내고, 예약 내용 결제 칸 아래 <b>「결제링크 전송」</b>을 누르거나 체크하세요 (누른 일시가 기록됩니다).')
      : t.id==='tour' ? `사전 답사를 사유원 전산에 예약하고 체크하세요. 답사 정보는 아래 메모에 있습니다.`
      : t.id==='wkcheck' ? `기한(${esc(mdLabel(taskDue(t)))} · ${t.dueSet || !rec.date ? '직접 정한 날' : tbdLimitName(rec.date)})에 이 예약을 점검하고 체크하세요. 인원 · 입장 시간 · 식사 · 프로그램 · 결제 · 전산 내역이 맞는지, 미정 · 미입력 항목이 남았는지 확인합니다.` + (rec.tbd ? `<br>미정: <b>${esc(rec.tbd)}</b>${rec.tbdDate ? ` · 답변일 ${esc(mdLabel(rec.tbdDate))}` : ''} — 고객님께 연락해 확인하고, 정해진 내용을 칸에 채운 뒤 아래 세부 과업을 하나씩 체크하세요.` : '')
          + ((t.xsubs||[]).some(x=>x.id==='p:onsite') ? `<br>현장 결제 예약: 고객님께 연락해 <b>최종 인원</b>을 확인하고, <b>당일 인원 변경이 어렵다는 점</b>을 다시 한번 안내한 뒤 「${ONSITE_SUB}」를 체크하세요.` : '')
      : t.id==='onsitecall' ? `현장 결제 예약입니다. 기한(${esc(mdLabel(taskDue(t)))} · ${t.dueSet || !rec.date ? '직접 정한 날' : tbdLimitName(rec.date)})에 고객님께 연락해 <b>최종 인원</b>을 확인하고, <b>당일 인원 변경이 어렵다는 점</b>을 다시 한번 안내하세요.`
      : t.id==='goodsprep' ? `굿즈: <b>${esc(goodsText(rec)||'없음')}</b>${goodsParse(rec.goods).map(g=>itemNote('g:'+g.src)?` · ${esc(goodsName(g.src))} 비고: ${esc(itemNote('g:'+g.src))}`:'').join('')}<br>방문 전날(${esc(rec.date?mdLabel(taskDue(t)):'방문일 미정')})까지 준비하고 체크하세요. 그날 13시 · 17시에 알림이 뜹니다.`
      : /^prep:/.test(t.id) ? `<b>${esc(SY.whoList(t).join(', ')||t.id.slice(5))}</b> 님 담당 — 맡은 것을 방문 전날(${esc(rec.date?mdLabel(taskDue(t)):'방문일 미정')})까지 준비하고 체크하세요. 이 과업은 ${esc(SY.whoList(t).join(', ')||t.id.slice(5))} 님의 나의 할일 · 첫 화면 「단체 고객 응대」에 단체예약으로 나옵니다.`
      : t.id==='memocheck' ? `<b>${esc(t.memoBy||'다른 직원')}</b>님이 예약 메모를 고쳤거나 메모를 남겼습니다${t.memoAt?` (${esc(dtLabel(t.memoAt))})`:''}. 예약 메모를 확인하고 체크하세요 — 체크하면 아래 새 메모가 모두 「확인함」으로 바뀝니다.`
      : t.id==='staffbrief' ? `${staffFriName(rec.date)}(${esc(rec.date?mdLabel(taskDue(t)):'방문일 미정')}) 각 담당자에게 아래 일정을 전달하고 체크하세요. 영업 담당이 이 예약의 프로그램 · 굿즈를 모두 챙깁니다.`
      : t.id==='progstaff' ? ((t.missing||[]).length ? `담당이 비어 있는 칸: <b>${esc(t.missing.join(' · '))}</b><br>프로그램 · 굿즈 옆 <b>담당</b>에 이름을 넣으면 자동으로 완료됩니다. (개별 · 시간 프로그램 · 굿즈 모두 담당 필수)` : '프로그램 · 굿즈 담당을 모두 넣었습니다.')
      : t.id==='erpcheck' ? (!erpList.length ? '전산에 예약을 넣은 뒤 <b>전산 내역을 붙여 넣어</b> 실제 예약이 이 예약 내용과 같은지 확인하세요. <b>할인 합계</b>와 <b>총 금액</b>이 같으면 저절로 완료됩니다.'
          : `<span class="erp-ck">${erpCheckHTML(erpCheck())}</span><br>${t.done ? '전산 내역과 예약 내용이 같습니다.' : '다른 곳을 전산이나 예약 내용에서 고친 뒤 전산 내역을 다시 붙여 넣으세요 (예약 내역 줄의 할인 · 기타 할인 · 인원 확인).'}`)
      : t.id==='erpfix' ? ((t.changes||[]).length ? `전산 등록 후 바뀐 내용: <b>${esc(t.changes.join(' · '))}</b><br>전산 예약을 고치고 비고도 새 문구로 바꾼 뒤 체크하세요.${erpItemsChanged() ? ' <b>예약 내역(품목 · 인원 · 할인)이 바뀌어</b> 체크하면 전산 내역을 다시 붙여넣습니다.' : ''}` : '전산에 반영했습니다.')
      : t.id==='pplchk' ? `인원수 변경에 따른 예약 내역 확인${t.pplFrom||t.pplTo ? ` (관람 인원 ${esc(t.pplFrom||'?')}명 → ${esc(t.pplTo||'?')}명)` : ''}${t.done && t.autoDone ? ' — <b>자동 완료</b> (가장 최근 전산 내역에 이미 반영됨)' : !t.done ? ' — 전산 내역을 붙여 넣어 예약 내역과 같으면 저절로 완료됩니다' : ''}`
      : SUB[t.id] || '';
    const docBtn = (t.id==='quote'||t.id==='stmt') ? `<div class="tbtn"><button type="button" class="btn" data-tquote="${t.id==='stmt'?'statement':'quote'}">${t.id==='stmt'?'거래명세서 만들기':'견적서 만들기'}</button></div>` : '';
    // 견적서 · 거래명세서 파일 링크는 안 보임 (출력한 내용은 견적서 사이트 발급 내역에서, 2026-11-21)
    const files = !['tax','quote','stmt'].includes(t.id) && (t.files||[]).length ? `<div class="tfiles">${t.files.map(f=>`<a href="${esc(f.url)}" target="_blank" rel="noopener">📄 ${esc(f.name)}</a>`).join('')}</div>` : '';
    const due=taskDue(t), late=!t.done && due<todayYmd(); const subsDone=taskSubsDone(t), fold=t.done && subsDone && !openDone.has(t.id);   // 아래 하위 과업 · 세부 과제가 다 체크돼야 접힘   // 끝난 과업은 첫 줄만 (누르면 펼침)
    return `<li class="task${t.done?' done':late?' late':''}${fold?' collapsed':''}${SY.whoList(t).includes(savedOwner()) && String(rec.owner||'').trim()!==savedOwner() ? ' tk-mine' : ''}" data-id="${esc(t.id)}">
      <div class="task-h">${t.done?'':`${SY.dragHandle()}`}<span class="task-c"><input type="checkbox" data-tk="${esc(t.id)}"${t.done?' checked':''} title="체크하면 완료"><input class="ttl" data-tttl="${esc(t.id)}" value="${esc(t.title)}" data-ime="ko" spellcheck="false" autocomplete="off" title="${esc(gTaskTip(t))}"></span>${t.done && subsDone?`<button type="button" class="texp" data-texp="${esc(t.id)}">${fold?'자세히 ▾':'접기 ▴'}</button>`:''}<span class="tctl">${tWhoSel(t)}
        <label class="tdue" title="마감일 · 바꿀 수 있음">${late?'기한 지남 ':due==='9999-12-31'?'마감 없음 ':'마감 '}${dboxHTML(t.done ? `data-tdue="${esc(t.id)}"` : SY.timeAttrs(t.time, `data-tdue="${esc(t.id)}" data-nodue data-ttime="${esc(t.id)}"`), due==="9999-12-31" ? "" : due)}</label>${!t.done && due!=="9999-12-31" ? SY.timeBtn(t.time, `data-ttime="${esc(t.id)}"`) : ""}<button type="button" class="tsave" data-tsave="${esc(t.id)}" title="이 과업의 고친 내용(체크 · 제목 · 마감일 · 메모 · 세부 과제)을 지금 저장">저장</button><button type="button" class="del" data-tdel="${esc(t.id)}" title="이 과업 삭제 (확인 뒤)" aria-label="과업 삭제">×</button></span></div>
      ${t.amtChg && !t.done ? `<div class="tk-chg tchg-line">${esc(amtChgText(t))}</div>` : ''}${typeof tcfgDescHTML==='function' ? tcfgDescHTML(t) : (t.id==='pplchk' && pplChanges(t).length ? `<div class="tk-chg tchg-line">바뀐 내용: ${pplChanges(t).map(esc).join(' · ')}</div>` : '')}${t.id==='memocheck'?memoTaskList():''}${subsHTML(t)}${docBtn}${files}
      ${txt?`<textarea class="tnote${t.noteEdit?' edited':''}" id="tpre_${esc(t.id)}" data-tnote="${esc(t.id)}" spellcheck="false" title="자동으로 만든 문구 · 직접 고칠 수 있음">${esc(txt)}</textarea><div class="tbtn">${t.id==='mabang' && innerWidth>=700 && !matchMedia('(pointer:coarse)').matches ? `<button type="button" class="btn" data-mbimg="1" title="오늘부터 앞으로 있는 몽몽마방 예약을 모두 표 이미지로 복사합니다 (이 예약은 다른 색) · 메신저에 Ctrl+V 로 붙여넣기">예약 목록 이미지 복사</button>` : ''}${t.id==='coupon' && innerWidth>=700 && !matchMedia('(pointer:coarse)').matches ? `<button type="button" class="btn" data-cpimg="1" title="오늘부터 앞으로 있는 음료쿠폰 예약을 모두 표 이미지로 복사합니다 (이 예약은 다른 색) · 메신저에 Ctrl+V 로 붙여넣기">예약 목록 이미지 복사</button>` : ''}<button type="button" class="btn" data-tcopy="${esc(t.id)}">${t.id.startsWith('erp')||t.id==='tour'?'비고 문구 복사':t.id==='gasend'||t.id==='gdsend'?'멘트 복사':'문구 복사'}</button>${t.id==='tax' && typeof bankBtnsHTML==='function' ? bankBtnsHTML() : ''}${t.noteEdit?`<button type="button" class="btn" data-tregen="${esc(t.id)}" title="고친 내용을 버리고 예약 내용으로 다시 만들기">다시 만들기</button><span class="hint" style="margin:0">직접 고친 문구</span>`:''}<span id="tchg_${esc(t.id)}">${changeTag(t)}</span></div>`:''}
      ${/^prep:/.test(t.id) ? "" : `<textarea data-tm="${esc(t.id)}" placeholder="메모">${esc(t.memo||"")}</textarea>`}   <!-- 단체 준비 과업은 메모 칸 없음 (2026-11-24) -->
    </li>`; }).join('');
  if(typeof gdTaskTok==='function') gdTaskTok();   // 문서 허브 멘트의 링크 열쇠가 아직 없으면 만들어 둠
  if(typeof paintDirty==='function' && window.__autoReady) paintDirty();   // 다시 그린 과업 「저장」에도 노란 점
}
const autoSave = () => { if(editingId) save({auto:true}); };   // 과업 체크 · 메모 등은 바로 자동 저장 (수정 기록은 이 세션 줄에 모임)
// 사업자등록증 올리기 → 서버가 DB(files · file_chunks 표)에 저장하고 링크(/file/…)를 돌려줌 (2026-11-23 전에는 구글 드라이브) → 과업에 링크 보관
let upBusy=false;
async function uploadFile(t, file){
  if(!getKey()){ toast('공유 기록에 연결된 뒤에 올릴 수 있습니다.'); return; }
  if(!/^(image\/|application\/pdf$)/.test(file.type)){ toast('사진이나 PDF만 올릴 수 있습니다.'); return; }
  if(file.size > 10*1024*1024){ toast('10MB 이하 파일만 올릴 수 있습니다.'); return; }
  upBusy=true; renderTasks();
  try{
    const data = await new Promise((ok,no)=>{ const fr=new FileReader(); fr.onload=()=>ok(String(fr.result).split(',')[1]); fr.onerror=()=>no(fr.error); fr.readAsDataURL(file); });
    const j = await SY.call({action:'upload', name:file.name, mime:file.type, data, org:rec.org||'', date:rec.date||'', kind:'사업자등록증'});
    (t.files ||= []).push({name:j.file.name, url:j.file.url, at:j.file.at});
    toast(editingId ? '올렸습니다.' : '올렸습니다. 예약을 저장하면 링크가 함께 저장됩니다.');
    upBusy=false; renderTasks(); autoSave();
  }catch(e){
    upBusy=false; renderTasks();
    toast('올리지 못했습니다: '+e.message);
  }
}
$('#taskList').addEventListener('change', async e=>{
  const tt=e.target.dataset.tttl; if(tt){ const t=tasks.find(x=>x.id===tt); if(!t) return; const v=e.target.value.trim(); if(!v){ e.target.value=t.title; return; } if(v!==t.title){ t.title=v; t.titleSet=1; startTimer(); renderSide(); autoSave(); } return; }   // 과업 제목 고치기 (제목을 눌러서)
  const xs=e.target.dataset.xsub; if(xs){ const [tid,xid]=xs.split('|'), t=tasks.find(x=>x.id===tid), x=t && (t.xsubs||[]).find(s=>s.id===xid); if(x){ x.done=e.target.checked; renderTasks(); renderSide(); autoSave(); } return; }   // 직접 추가한 세부 과제 체크
  const ts=e.target.dataset.tsub; if(ts){ const [tid,k]=ts.split('|'), t=tasks.find(x=>x.id===tid); if(t){ t.subs=t.subs||{}; t.subs[k]=e.target.checked; renderTasks(); renderSide(); autoSave(); } return; }   // 하위 과업 체크
  const du=e.target.dataset.tdue; if(du){ const t=tasks.find(x=>x.id===du); if(t && !e.target.value){ t.due='9999-12-31'; t.dueSet=1; t.dueSetAt=new Date().toISOString(); e.target.blur(); renderTasks(); renderSide(); autoSave(); return; }   // 달력의 「삭제」 = 마감 없음 (2026-11-24 · 9999-12-31 = 맨 아래 · 지남 아님)
    if(t && e.target.value){ t.due=e.target.value; t.dueSet=1; t.dueSetAt=new Date().toISOString(); e.target.blur(); renderTasks(); renderSide(); autoSave(); } return; }   // 마감일 바꾸기
  const up=e.target.dataset.tup;
  if(up){ const t=tasks.find(x=>x.id===up), f=e.target.files[0]; if(t && f) uploadFile(t, f); return; }
  const id=e.target.dataset.tk; if(!id) return; const t=tasks.find(x=>x.id===id); if(!t) return;
  if(id==='erpcheck'){ e.target.checked=!!t.done; $('#erpPasteBtn')?.click(); return; }   // 체크 = 전산 내역 붙여넣는 칸을 엶 (맞으면 저절로 완료, 2026-11-20)
  if((id==='erp' || id==='gerp' || (id==='erpfix' && erpItemsChanged())) && e.target.checked){ e.target.checked=false; askErpForTask(id); return; }   // 전산 예약 완료 = 전산 내역을 붙여넣어 예약 내용과 맞는지 확인한 뒤 · 전산 예약 수정은 예약 내역(품목 · 인원 · 할인)이 바뀐 때만 (2026-11-19, 그 밖엔 체크만)
  if(id==='tour' && e.target.checked){ e.target.checked=false; askTourErp(id); return; }   // 사전답사 전산 등록 완료 = 전산 내역을 붙여 넣어 사전답사 신청과 견주어 본 뒤 (2026-12-22 · js/group/22-tour-erp.js)
  if(id==='paycheck' && e.target.checked && !rec.linkSent){ e.target.checked=false; toast('결제링크 전송을 먼저 체크해 주세요. (결제링크를 보내기 전에는 입금 확인을 할 수 없습니다)'); return; }   // 결제링크 전송 전에는 입금 확인 불가
  if(id==='linksend' && !e.target.checked && rec.paidAt){ if(!(await SY.yes('결제링크 전송을 해제하면 입금 확인도 함께 해제됩니다. 계속할까요?', '해제'))){ e.target.checked=true; return; } rec.paidAt=''; touched.add('paidAt'); const pc=tasks.find(x=>x.id==='paycheck'); if(pc){ pc.done=false; pc.doneAt=''; delete pc.manualDone; } }   // 결제링크를 다시 보낼 때: 입금 확인도 함께 해제
  t.done=e.target.checked; t.doneAt=t.done?new Date().toISOString():'';
  if(t.done){ t.manualDone=1; t.doneBy=actName()||'';   // 맨 위 체크 = 아래 세부 과업(기본 하위 과업 · 직접 추가한 세부 과제)도 모두 처리한 것으로 (2026-11-23 · 나의 할일에서 완료할 때와 같게)
    const ds=DOC_SUBS[t.id]||[]; if(ds.length || t.subs){ t.subs=t.subs||{}; ds.forEach(([k])=>{ t.subs[k]=true; }); Object.keys(t.subs).forEach(k=>{ t.subs[k]=true; }); }
    (t.xsubs||[]).forEach(x=>{ x.done=true; }); }
  else { delete t.manualDone; if(taskDue(t)<todayYmd()){ t.due=todayYmd(); t.dueSet=1; t.dueSetAt=new Date().toISOString(); }   /* 다시 열면 마감이 지났어도 오늘 마감 (2026-11-19) */ if(t.subs) Object.keys(t.subs).forEach(k=>t.subs[k]=false); (t.xsubs||[]).forEach(x=>x.done=false); }   // 끄면 세부 과업도 모두 해제 (2026-11-18)
  if(id==='memocheck' && t.done){ const me=savedOwner()||'', now=new Date().toISOString(); memos=memos.map(m=>!m.seen && m.by!==me ? {...m, seen:true, seenAt:now} : m); if(typeof paintLock==='function') paintLock(); if(typeof paintMemoCount==='function') paintMemoCount(); }   // 예약 메모 확인을 체크 = 안 읽은 메모를 모두 읽음으로 (2026-11-24)
  if(id==='erp' || id==='gerp'){ rec.erp = t.done ? ymd(new Date()) : ''; touched.add('erp'); }
  if(id==='linksend' || id==='paycheck'){ const k=id==='linksend'?'linkSent':'paidAt'; rec[k] = t.done ? t.doneAt : ''; touched.add(k); paintFields(); }   // 과업 체크 = 예약 내용 버튼도 (일시 기록)
  if(id==='erpfix' && t.done){ const e=tasks.find(x=>x.id==='gerp' && !x.removed) || tasks.find(x=>x.id==='erp'); if(e) e.base=erpSnap(); t.changes=[]; }   // 전산에 고친 지금 내용을 기준으로
  renderSide(); autoSave();
});
$('#taskList').addEventListener('click', e=>{
  const rg=e.target.closest('[data-tregen]'); if(rg){ const t=tasks.find(x=>x.id===rg.dataset.tregen); if(t){ t.noteEdit=''; renderTasks(); renderSide(); autoSave(); toast('예약 내용으로 문구를 다시 만들었습니다.'); } return; }
  const tx=e.target.closest('[data-texp]'); if(tx){ const id=tx.dataset.texp; openDone.has(id) ? openDone.delete(id) : openDone.add(id); tx.blur(); renderTasks(); return; }   // 끝난 과업 펼치기 / 접기
  const xd=e.target.closest('[data-xdel]'); if(xd){ const [tid,xid]=xd.dataset.xdel.split('|'), t=tasks.find(x=>x.id===tid); if(t){ t.xsubs=(t.xsubs||[]).filter(s=>s.id!==xid); renderTasks(); renderSide(); autoSave(); } return; }   // 세부 과제 빼기
  const xb=e.target.closest('[data-xaddbtn]'); if(xb){ addXsub(xb.dataset.xaddbtn); return; }
  const mv=e.target.closest('[data-tmv]'); if(mv){ const [id,dir]=mv.dataset.tmv.split('|'), consult=quietStage(effStage(rec));   // 과업 순서 바꾸기 (안 끝난 과업끼리)
    const open=tasks.filter(t=>!t.done && (!consult || consultTask(t))), i=open.findIndex(t=>t.id===id), j=i+(+dir);
    if(i<0 || j<0 || j>=open.length) return; [open[i],open[j]]=[open[j],open[i]]; open.forEach((t,k)=>{ t.ord=k*10; t.ordSet=1; });
    renderTasks(); autoSave(); return; }
  const sv=e.target.closest('[data-tsave]'); if(sv){ document.activeElement?.blur(); setTimeout(()=>{ if(!editingId && !canSave()){ toast('업체나 방문일을 먼저 입력하세요.'); return; } save(true); },0); return; }   // 과업마다 「저장」: 고치던 칸을 확정하고 바로 저장 (자동 저장도 그대로)
  const c=e.target.dataset.tcopy, d=e.target.dataset.tdel, q=e.target.dataset.tquote;
  if(q){ openQuote(q); return; }
  if(c && (c==='gasend' || c==='gdsend' || c==='gvsend') && typeof gdTokFirst==='function' && gdTokFirst(()=>e.target.click())) return;   // 문서 허브 멘트: 예약 전용 링크(열쇠)가 아직 없으면 만든 뒤 복사
  if(c){ const t=tasks.find(x=>x.id===c); const txt=taskText(t); copy(txt, '복사했습니다. 붙여넣으세요.'); t.copied=txt; renderTasks(); autoSave(); }
  if(d){ e.preventDefault(); document.activeElement.blur(); const t=tasks.find(x=>x.id===d); if(!t) return;   // 삭제: 확인 팝업 → 직접 추가한 과업은 지우고, 자동 과업은 다시 생기지 않게 숨김(removed · 완료로)
    askDelete(`「${t.title}」 과업을 정말로 삭제할 건가요?`, ()=>{ if(t.custom) tasks=tasks.filter(x=>x.id!==d); else { t.removed=1; t.done=true; t.doneAt=new Date().toISOString(); t.doneBy=actName()||''; } renderTasks(); renderSide(); autoSave(); toast('과업을 삭제했습니다.'); }); }
});
// 과업 순서: 왼쪽 손잡이를 잡고 끌어서 놓기 (안 끝난 과업끼리 · 순서 값 ord) — 2026-12-05 공통 모듈 SY.sortable 로(헌법 스물셋 · 마우스 · 터치 · 끄는 줄이 떠서 따라오고 놓일 자리가 보임 · 끝 가까이 저절로 스크롤)
const dragOpen = () => { const consult=quietStage(effStage(rec)); return tasks.filter(t=>!t.done && (!consult || consultTask(t))); };
SY.sortable($('#taskList'), {item:'li.task:not(.done)', onEnd: rows=>{ const ids=rows.map(li=>li.dataset.id), open=dragOpen(), at=t=>{ const i=ids.indexOf(t.id); return i<0 ? ids.length : i; };
  open.map((t,k)=>[t,k]).sort((a,b)=>at(a[0])-at(b[0]) || a[1]-b[1]).forEach(([t],k)=>{ t.ord=k*10; t.ordSet=1; }); renderTasks(); autoSave(); }});
$('#taskList').addEventListener('keydown', e=>{ if(e.target.dataset.tttl!==undefined){ if(e.key==='Enter' && !e.isComposing){ e.preventDefault(); e.target.blur(); } else if(e.key==='Escape'){ const t=(typeof taskOf==='function'?taskOf:(id=>tasks.find(x=>x.id===id)))(e.target.dataset.tttl); if(t) e.target.value=t.title; e.target.blur(); } } });   // 과업 제목: Enter = 확정, Esc = 되돌리기
$('#taskList').addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.isComposing && e.target.dataset.xadd!==undefined){ e.preventDefault(); addXsub(e.target.dataset.xadd); } });   // 세부 과제: 적고 Enter
$('#taskList').addEventListener('input', e=>{ const id=e.target.dataset.tnote; if(!id) return; const t=tasks.find(x=>x.id===id); if(!t) return; t.noteEdit=e.target.value; e.target.classList.add('edited'); startTimer(); });   // 문구 직접 고치기
$('#taskList').addEventListener('focusout', e=>{ const id=e.target.dataset.tnote; if(!id) return; const t=tasks.find(x=>x.id===id); if(!t) return; if(e.target.value.trim()===taskAuto(t).trim()) t.noteEdit=''; setTimeout(()=>{ renderTasks(); autoSave(); },0); });   // 자동 문구와 같아지면 자동으로
$('#taskList').addEventListener('input', e=>{ const id=e.target.dataset.tm; if(!id) return; const t=tasks.find(x=>x.id===id); if(t) t.memo=e.target.value; });
$('#taskList').addEventListener('focusout', e=>{ if(e.target.dataset.tm!==undefined) autoSave(); });
$('#taskAdd').addEventListener('submit', e=>{ e.preventDefault(); const v=$('#taskAddIn').value.trim(); if(!v) return;
  tasks.push({id:'c'+Date.now().toString(36), title:v, custom:true, done:false, memo:'', at:new Date().toISOString(), due:todayYmd()}); $('#taskAddIn').value=''; renderTasks(); autoSave(); });   // 마감은 오늘 (바꿀 수 있음)
// 예약 메모: 칠 때마다 과업 · 자동 저장 계산을 하면 느려져서, 치기를 멈추고 0.4초 뒤에 한 번만 (한글 조합 중에는 안 함)
let memoT=0;
$('#memoBox').addEventListener('input', e=>{ clearTimeout(memoT); if(e.isComposing) return; memoT=setTimeout(()=>{ renderTasks(); if(window.__autoReady){ scheduleAuto(); saveViewSoon(); } }, 400); });
$('#memoBox').addEventListener('compositionend', ()=>{ clearTimeout(memoT); memoT=setTimeout(()=>{ renderTasks(); if(window.__autoReady){ scheduleAuto(); saveViewSoon(); } }, 400); });
$('#memoBox').addEventListener('blur', ()=>{ if(!memoT) return; clearTimeout(memoT); memoT=0; renderTasks(); if(window.__autoReady){ scheduleAuto(); saveViewSoon(); } });   // 칸을 나가면 바로

// 견적서 사이트가 출력 후 드라이브에 올린 파일 링크를 같은 사이트 저장소(sy_intake_docs)로 돌려줌 → 그 예약의 견적서/거래명세서 과업에 붙이고 완료
const DOCS_LS='sy_intake_docs';
let takingDocs=false;
async function takeDocs(){
  if(BOOK_ONLY) return;   // 예약 현황 공유 페이지에서는 안 함
  if(takingDocs) return; takingDocs=true;
  try{
    let list=[]; try{ list=JSON.parse(localStorage.getItem(DOCS_LS)||'[]'); }catch(_){}
    if(!list.length) return;
    const left=[];
    for(const d of list){
      const id = d.doc==='statement' ? 'stmt' : 'quote', title = AUTO_TASKS[id], now=new Date().toISOString();
      const attach = ts => { let t=ts.find(x=>x.id===id); if(!t){ t={id, title, done:false, memo:'', at:now, due:todayYmd()}; ts.push(t); } t.files=[...(t.files||[]), ...d.files];
        const ds=DOC_SUBS[id]; t.subs={...Object.fromEntries(ds.map(([k])=>[k, !!t.done])), ...(t.subs||{}), make:true}; t.done=ds.every(([k])=>t.subs[k]); t.doneAt=t.done?now:''; };   // 출력해서 파일이 오면 하위 과업 '생성' 체크
      if(d.recId && d.recId===editingId){ attach(tasks); renderTasks(); await save(true); continue; }
      const r=(cache||[]).find(x=>x.id===d.recId);
      if(!r){ if(Date.now()-new Date(d.at)<7*864e5) left.push(d); continue; }   // 목록을 아직 못 받았으면 다음에
      await store.patch(r.id, r=>{ const ph=parseHist(r); attach(ph.tasks); ph.h.push({t:now, by:actName()||'', what:`[과업] ${title} 출력`});   // 최신 기록 위에 (겹치면 다시 · 07-store.js store.patch)
        return {...r, history:JSON.stringify({h:ph.h, tasks:ph.tasks, erp:ph.erp, memos:ph.memos, notes:ph.notes}), saved:now}; });
    }
    try{ left.length ? localStorage.setItem(DOCS_LS, JSON.stringify(left)) : localStorage.removeItem(DOCS_LS); }catch(_){}
    if(list.length>left.length){ await store.list(); toast('견적서 사이트에서 출력해 과업 「생성」을 체크했습니다.'); }
  } finally { takingDocs=false; }
}
window.addEventListener('storage', e=>{ if(e.key===DOCS_LS && e.newValue) takeDocs(); });
window.addEventListener('focus', ()=>{ if(window.__tasksReady) takeDocs(); });

// 결제 확인 알림:결제링크를 보낸 다음날부터, 이 창을 열면 아직 확인 안 한 예약을 띄움 (하루 한 번)
function duePayChecks(){
  const today=ymd(new Date());
  // 결제링크를 보낸(「결제링크 전송」) 다음날부터. 보내기 전이면 알림 없음 (예전 기록은 과업이 생긴 다음날부터)
  return (cache||[]).map(r=>{ const ph=parseHist(r), t=ph.tasks.find(t=>t.id==='paycheck' && !t.done); if(!t) return null; const x=xOf(r); if(x.paidAt) return null;
    const base = x.linkSent || (ph.tasks.some(y=>y.id==='linksend') ? '' : t.at); return base && ymd(new Date(base))<today ? {r,t} : null; }).filter(Boolean);
}
function checkPayPopup(force){
  if(BOOK_ONLY || MY_EMBED) return;   // 예약 현황 공유 페이지 · 나의 할일 팝업 안에서는 안 함
  const today=ymd(new Date()); let seen=''; try{ seen=sessionStorage.getItem('sayuwon_paycheck_seen')||''; }catch(_){}
  if(!force && seen===today) return;
  const due=duePayChecks();
  if(!due.length){ $('#payModal').hidden=true; return; }
  try{ sessionStorage.setItem('sayuwon_paycheck_seen', today); }catch(_){}
  $('#payList').innerHTML = due.map(({r,t})=>`<li><span class="who"><b>${esc(r.org||r.contact||'(업체 미정)')}</b> · 방문 ${esc(dateLabel(r.date))}${r.owner?` · ${esc(r.owner)}`:''}<br><small class="hint" style="margin:0">결제링크 ${esc(mdLabel(ymd(new Date(t.at))))} 전송${t.memo?` · ${esc(t.memo)}`:''}</small></span><button class="btn primary" data-pcdone="${esc(r.id)}">입금 확인함</button>${SY.openIcon(`data-pcopen="${esc(r.id)}"`)}</li>`).join('');
  $('#payModal').hidden=false;
}
$('#payLater').onclick=()=>{ $('#payModal').hidden=true; };
$('#payList').addEventListener('click', async e=>{
  const done=e.target.dataset.pcdone, open=e.target.dataset.pcopen;
  if(open){ const r=cache.find(x=>x.id===open); $('#payModal').hidden=true; if(r) openRecordG(r); }
  if(done){
    const r=cache.find(x=>x.id===done); if(!r) return;
    if(editingId===done){ const t=tasks.find(x=>x.id==='paycheck'); if(t){ t.done=true; t.doneAt=new Date().toISOString(); } await save(true); }
    else {
      const now=new Date().toISOString();
      await store.patch(r.id, r=>{ const ph=parseHist(r), t=ph.tasks.find(x=>x.id==='paycheck'); if(t){ t.done=true; t.doneAt=now; }
        ph.h.push({t:now, by:actName()||'', what:'[과업] 결제 확인 완료'});
        return {...r, history:JSON.stringify({h:ph.h, tasks:ph.tasks, erp:ph.erp, memos:ph.memos, notes:ph.notes}), saved:now}; });
    }
    await store.list(); toast('결제 확인으로 표시했습니다.'); checkPayPopup(true);
  }
});
const fmt=s=>dtLabel(s);
const LIST_SHOW_DEF = {'예약상담':false, '가예약':true, '예약확정':true, '예약취소':false};   // 단체예약 목록에 보일 단계 (기본 = 가예약 · 예약확정, 버튼으로 켜고 끔 · 브라우저에 기억, 2026-11-18)
let listShow = {...LIST_SHOW_DEF, ...SY.readJSON('sayuwon_list_show', {})};
let listSortS = null;   // 열 제목 정렬 (2026-12-28 운영팀 「열 제목으로 바꿔」 · 공통 SY_SORT) — null = 기본 순서(방문일 가까운 날부터 · 찾을 때는 늦은 날부터) · 예전 위쪽 「방문일 순 · 접수 순 · 수정 순」 단추와 브라우저 기억(sayuwon_list_sort)은 없앰
const LIST_SORT_T = {date:'date', ppl:'num', recv:'date', mod:'date'};
// 접수 = 수정 기록의 「처음 저장」 시각 (없으면 통화 시작 · 저장 시각) · 마지막 수정 = 저장할 때마다 바뀌는 saved (2026-12-03 · 예전 「접수」 열은 saved 를 보여 사실상 마지막 수정이었음)
// 「처음 저장」 줄이 없으면(예전 · 관리자 사이트에서 온 예약) 남은 시각(첫 기록 · 통화 시작 · 저장) 중 가장 이른 것
const recvMemo = new Map();   // id → [saved, 접수] (저장할 때마다 다시 셈)
const recvAt = r => { const m=recvMemo.get(r.id); if(m && m[0]===r.saved) return m[1]; const h=parseHist(r).h, f=h.find(x=>x&&x.first); const v=String((f&&f.t) || [h[0]&&h[0].t, r.callStart, r.saved].filter(Boolean).map(String).sort()[0] || ''); recvMemo.set(r.id, [r.saved, v]); return v; };
// 기본 순서: 방문일 가까운 날부터(날짜 없으면 뒤) · 같으면 먼저 저장한 것부터
const listOrder = (a,b) => ((a.date||'9999')).localeCompare(b.date||'9999') || String(a.saved||'').localeCompare(String(b.saved||''));
// 담당자: 이름(전화번호), 여러 명이면 쉼표로
function contactCell(r){ const sp=v=>String(v||'').split(/\s*\/\s*/); const n=sp(r.contact), p=sp(r.phone);
  return n.map((x,i)=>[x.trim(), (p[i]||'').trim()]).filter(([x,y])=>x||y).map(([x,y])=>y ? `${esc(x)}(${esc(y)})` : esc(x)).join(', '); }
document.addEventListener('click', e=>{ const b=e.target.closest('#stageFilter button'); if(!b) return; const s=b.dataset.f; listShow[s]=!listShow[s]; SY.writeJSON('sayuwon_list_show', listShow); renderList(); });   // 단계 버튼: 누르면 켜고 끔
let listSearchT=null; document.addEventListener('input', e=>{ if(e.target.id!=='listSearch') return; clearTimeout(listSearchT); listSearchT=setTimeout(renderList, 150); });
async function renderList(){
  // 예전 기록의 '단체예약'도 함께 (일반 문의·기타는 제외)
  const all=(await store.list()).filter(r=>['단체예약',...STAGES,...Object.keys(OLD_STAGE)].includes(r.callType||'단체예약'));
  const SVG=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;   // 수정 · 삭제 = 선 그림 아이콘 단추 (2026-12-03 · 헌법 열 .ic-btn)
  const del=id=>`<span class="row-acts"><button type="button" class="ic-btn act-fix" data-fix="${id}" title="수정 (단계 · 전산 · 견적서 · 거래명세서 · 영업 담당 — 남의 예약은 영업 담당만 · 사유 필수)" aria-label="수정">${SVG('<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>')}</button><button type="button" class="ic-btn act-del" data-del="${id}" title="삭제 (사유를 고른 뒤)" aria-label="삭제">${SVG('<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 12.5h9l1-12.5"/><path d="M10 11v5.5M14 11v5.5"/>')}</button></span>`;
  const needCall = r => /^자동 등록/.test(r.summary||'');
  const nCall = all.filter(needCall).length;
  // 단계: 시트 '통화 구분' 칸 (예전 이름은 normStage). 예전 '단체예약'은 결제 · 전산으로 판단. 관리자 사이트에서 온 예약은 예약확정
  const stageOf = r => /^adm/.test(r.id) && !STAGES.includes(normStage(r.callType)) ? '예약확정' : STAGES.includes(normStage(r.callType)) ? normStage(r.callType) : stageAuto({...r, ...unpackExtra(r)});
  const erpOf = r => /^adm/.test(r.id) || !!unpackExtra(r).erp;
  // 목록 = 앞으로 있을 예약 (2026-11-26: 기본 기간이 오늘부터라 방문일이 지난 예약은 빠짐 — 기간의 시작을 앞으로 고르면 함께 · 검색하면 지난 것까지). 기본은 가예약 · 예약확정만, 「예약상담」 · 「예약취소」는 버튼으로 켜고 끔 (2026-11-18)
  const today=todayYmd(), isPast = r => !!r.date && r.date < today;
  $('#callCount').hidden = !nCall; $('#callCount').innerHTML = `<span class="hd-y">전화 필요 </span>${nCall}`; $('#callCount').title = `전화 필요 ${nCall}`;   // 건수 숫자는 없앰 (2026-11-26 · 머리줄 버튼 · 단계 버튼)
  $('#adminHint').textContent = adminData?.updated ? `관리자 사이트 ${fmtAgo(adminData.updated)} 갱신` : '';
  document.querySelectorAll('#stageFilter button').forEach(b=>{ const s=b.dataset.f; b.classList.toggle('on', !!listShow[s]); b.textContent=s; b.title=listShow[s] ? '누르면 숨기기' : '누르면 보이기'; });
  { const ss=$('#stageSum'); if(ss) ss.textContent=''; }   // 「보기」 글자는 없앰 (2026-11-18)
  // 검색어가 있으면 단계 버튼과 상관없이 모두에서 업체명 · 담당자 이름 · 전화번호(숫자만 비교) · 영업 담당으로 찾음
  const q=String($('#listSearch')?.value||'').trim(), qd=q.replace(/\D/g,''), qs=q.replace(/\s/g,'').toLowerCase();
  const hit = r => { const t=[r.org, r.contact, r.owner, r.takenBy, r.email].join(' ').replace(/\s/g,'').toLowerCase(); return (qs && t.includes(qs)) || (qd.length>=3 && String(r.phone||'').replace(/\D/g,'').includes(qd)); };
  const stageOn = s => !!listShow[s];
  const pool=all, cal=listViewMode==='cal';
  // 기간 (2026-11-26): 버튼 줄의 「기간」(방문일 순 왼쪽) — 기본은 오늘부터 끝까지(= 앞으로 있을 예약). 방문일이 그 기간인 예약만 (방문일 없는 예약은 끝을 안 정했을 때만 · 검색 · 캘린더에는 적용 안 함). 지난 예약은 시작을 앞으로 고르거나 비우면 (「지난 예약 보기」 체크 칸은 없앰)
  const pf=$('#pastFrom').value, pt=$('#pastTo').value, inRange = r => r.date ? ((!pf || r.date>=pf) && (!pt || r.date<=pt)) : !pt;
  // 지난 예약: 표에서는 기간의 시작을 앞으로 고르거나 비웠을 때 · 검색하면 늘 함께 · 캘린더는 달을 넘겨 보므로 늘 함께
  const shown = q ? pool.filter(hit) : pool.filter(r=>stageOn(stageOf(r)) && (cal || inRange(r)));
  document.querySelectorAll('#stageFilter button').forEach(b=>b.classList.toggle('dim', !!q));   // 검색 중에는 단계 버튼이 적용 안 됨
  const stageTag = r => `<span class="tag st-${stageOf(r)}">${stageOf(r)}</span>`;
  // 예약취소는 방문일 칸에 날짜 대신 취소 사유 · 리마인드 날짜 — 누르면 그 자리에서 고침 (2026-12-11 밤 운영팀 「취소된 고객은 방문일이 없으니 방문일 칸에 사유를」 · 예약 화면 단계 줄의 「사유: …」는 없앰 · openCancelFor)
  const dateCell = r => { if(stageOf(r)!=="예약취소") return dateLabel(r.date); const x=unpackExtra(r), cw=x.cancelWhy||'', rm=x.cancelRemind||'';
    return `<button type="button" class="cancel-why" data-cw="${r.id}" title="취소 사유 · 리마인드 날짜 고치기">${cw ? esc(cw) : '사유 없음'}${rm ? `<br>리마인드 ${dateLabel(rm)}` : ''}</button>`; };
  // 기본(열 제목을 안 눌렀을 때): 방문일 가까운 날부터 · 검색했을 때는 방문일이 늦은 것부터 / 열 제목을 누르면 그 열로 (같으면 기본 순서)
  const base = q ? (a,b)=>String(b.date||'').localeCompare(String(a.date||'')) || String(b.saved||'').localeCompare(String(a.saved||'')) : listOrder;
  const lval = (r,k) => k==='date' ? r.date : k==='stage' ? STAGES.indexOf(stageOf(r))+1 || '' : k==='org' ? r.org : k==='contact' ? r.contact : k==='ppl' ? numOf(r.people) || '' : k==='tin' ? r.tin : k==='owner' ? (r.owner||r.takenBy) : k==='recv' ? recvAt(r) : k==='mod' ? r.saved : '';
  const order = listSortS ? ((c)=>(a,b)=>c(a,b) || base(a,b))(SY_SORT.cmp(listSortS, lval, {...LIST_SORT_T, stage:'num'})) : base;
  const sorted=shown.slice().sort(order); listView = { shown:sorted, stageOf, erpOf };   // 엑셀로 내려받기에 씀 (표에 보이는 그대로)
  { const pb=$('#pastBar'); pb.classList.toggle('dim', !!q); $('#pastSum').textContent = `${sorted.length}건`; $('#pastSum').title = q ? '검색 결과 (검색 중에는 기간이 적용되지 않습니다)' : ''; $('#pastTo').min = pf || ''; }
  $('#listBody').innerHTML=sorted.map(r=>`<tr class="r${isPast(r)?' past':''}${stageOf(r)==='예약취소'?' cancel':''}" data-id="${r.id}"><td class="num">${dateCell(r)}</td><td>${stageTag(r)}</td><td>${needCall(r)?'<span class="tag call">전화 필요</span> ':''}${esc(r.org||(needCall(r)?`예약자 ${r.contact||''}`:''))}${needCall(r)?`<br><small class="hint">${esc((r.summary||'').replace(/^자동 등록 · 전화 필요 · /,''))}</small>`:''}</td><td class="contacts-cell">${contactCell(r)}</td><td class="num">${esc(r.people)}</td><td class="num">${esc((r.tin||'')+(r.tout?'~'+r.tout:''))}</td><td>${esc(mealSum(r))}</td><td>${docTag(r,"quote")}</td><td>${docTag(r,"stmt")}</td><td class="owner">${esc(r.owner||r.takenBy)}</td><td class="num">${fmt(recvAt(r))}</td><td class="num">${fmt(r.saved)}</td><td class="acts">${del(r.id)}</td></tr>`).join('')
    || `<tr><td colspan="13" class="hint">${q ? `'${esc(q)}'(으)로 찾은 예약이 없습니다.` : !pool.length ? '저장한 단체예약이 없습니다.' : '이 기간 · 보이는 단계에 해당하는 예약이 없습니다. 지난 예약은 기간의 시작 날짜를 앞으로 바꾸세요.'}</td></tr>`;
  if(!sorted.length && !q && gWaiting()) $('#listBody').innerHTML=SY.skel('table', 8, {cols:13, label:'예약 목록을 불러오는 중'});   // 사본이 없고 처음 받는 중이면 「저장한 단체예약이 없습니다」 대신 스켈레톤 (2026-11-27 · js/group/07-store.js gWaiting)
  // 캘린더 보기: 같은 단계 버튼 · 검색으로 고른 예약을 달력에. 검색어가 바뀌면 찾은 예약이 있는 달로 (앞으로 있을 가장 가까운 예약 · 없으면 가장 최근에 지난 예약 — 그 뒤 ‹ › 로 넘기는 것은 그대로)
  if(!q) calJumpQ=''; else if(cal && q!==calJumpQ){ calJumpQ=q; const ds=shown.map(r=>r.date).filter(Boolean).sort(), to=ds.find(d=>d>=today) || ds[ds.length-1]; if(to) calMonth=to.slice(0,7); }
  const calList = shown;
  paintListView(); if(cal) renderListCal(calList, stageOf, erpOf, needCall);
  document.querySelectorAll('#listBody tr.r').forEach(tr=>tr.onclick=async e=>{
    const ab=e.target.closest('[data-del],[data-fix],[data-cw]');
    if(ab && ab.dataset.cw){ e.stopPropagation(); openCancelFor(ab.dataset.cw); return; }   // 아이콘 단추: 그림(svg)을 눌러도 단추로
    if(ab && ab.dataset.del){ e.stopPropagation(); openDel(ab.dataset.del); return; }
    if(ab && ab.dataset.fix){ e.stopPropagation(); openFix(ab.dataset.fix); return; }
    const r=cache.find(x=>x.id===tr.dataset.id); if(!r) return;
    openRecordG(r);
  });
  renderInfo(curInfoKey);
}
// ---- 단체예약 목록 · 캘린더 보기 (2026-11-18): 표 / 캘린더 버튼, 고른 보기는 이 브라우저에 기억 ----
let listViewMode = (()=>{ try{ return localStorage.getItem('sayuwon_list_view')==='cal' ? 'cal' : 'table'; }catch(_){ return 'table'; } })();
let calMonth = todayYmd().slice(0,7);   // 보고 있는 달 YYYY-MM
let calJumpQ = '';   // 캘린더를 찾은 예약의 달로 옮겨 준 검색어 (같은 검색어로는 다시 옮기지 않음 — 달을 넘겨 볼 수 있게)
bfSet('pastFrom', todayYmd());   // 기간의 기본 = 오늘부터 끝까지 (화면을 새로 열면 다시 이 값)
// 기간 칸 (시작 ~ 끝): 시작이 끝보다 뒤면 끝을 맞춤 · 「오늘부터」 = 기본으로 (오늘 ~ 끝까지)
document.addEventListener('change', e=>{ const id=e.target.id; if(id!=='pastFrom' && id!=='pastTo') return; const f=$('#pastFrom').value, t=$('#pastTo').value; if(f && t && t<f) bfSet(id==='pastFrom'?'pastTo':'pastFrom', id==='pastFrom'?f:t); renderList(); });
document.addEventListener('click', e=>{ if(e.target.id!=='pastClear') return; bfSet('pastFrom', todayYmd()); bfSet('pastTo',''); renderList(); });
function paintListView(){
  document.querySelectorAll('#viewSeg button').forEach(b=>b.classList.toggle('on', b.dataset.v===listViewMode));
  $('#listModal .tw').hidden = listViewMode==='cal'; $('#listCal').hidden = listViewMode!=='cal';
  $('#pastBar').style.visibility = listViewMode==='cal' ? 'hidden' : '';   // 캘린더는 달을 넘겨 보므로 기간이 필요 없음
}
document.addEventListener('click', e=>{ const b=e.target.closest('#viewSeg button'); if(!b) return; listViewMode=b.dataset.v; try{ localStorage.setItem('sayuwon_list_view', listViewMode); }catch(_){} renderList(); });
SY_SORT.bind($('#listHead'), ()=>listSortS, s=>{ listSortS=s; renderList(); }, LIST_SORT_T);   // 열 제목 정렬 (2026-12-28)
SY_TABWIN.bind($('#listModal > section'), {full:true});   // 표 · 캘린더 · 단계 거르기 · 찾기를 바꿔도 창 윗변 그대로 (2026-12-24 · 공통 SY_TABWIN · 헌법 스물여덟 6 — 줄 수가 끝없이 바뀌는 목록이라 가장 긴 높이 = 창의 높이 한계)
function renderListCal(list, stageOf, erpOf, needCall){
  const [Y,M]=calMonth.split('-').map(Number), first=new Date(Y,M-1,1), days=new Date(Y,M,0).getDate(), lead=first.getDay(), today=todayYmd();
  const byDay={}; list.forEach(r=>{ if(r.date && r.date.slice(0,7)===calMonth) (byDay[r.date]=byDay[r.date]||[]).push(r); });
  const nMonth=Object.values(byDay).reduce((a,x)=>a+x.length,0), noDate=list.filter(r=>!r.date).length, q=String($('#listSearch')?.value||'').trim();
  const ev = r => { const s=stageOf(r), noE = false;   // 전산 미등록 표시는 없앰 (2026-11-18)
    return `<button type="button" class="lc-ev st-${esc(s)}${noE?' noerp':''}" data-cid="${esc(r.id)}" title="${esc([r.org||r.contact, s, noE?'전산 미등록':'', r.people?r.people+'명':'', r.tin?'입장 '+r.tin+(r.tout?'~'+r.tout:''):'', r.owner||r.takenBy].filter(Boolean).join(' · '))}">${r.tin?`<i>${esc(r.tin)}</i>`:''}${needCall(r)?'☎ ':''}${esc(r.org||r.contact||'(업체 미정)')}${r.people?` <em>${esc(r.people)}명</em>`:''}</button>`; };
  let cells=''; for(let i=0;i<lead;i++) cells+='<div class="lc-d lc-off"></div>';
  for(let d=1; d<=days; d++){ const k=`${calMonth}-${String(d).padStart(2,'0')}`, dow=new Date(Y,M-1,d).getDay(), evs=(byDay[k]||[]).sort((a,b)=>String(a.tin||'99').localeCompare(String(b.tin||'99')));
    cells+=`<div class="lc-d${k===today?' lc-today':''}${k<today?' lc-past':''}"><div class="lc-n${dow===0?' sun':dow===6?' sat':''}">${d}${evs.length>1?`<small>${evs.length}건</small>`:''}</div>${evs.map(ev).join('')}</div>`; }
  const tail=(7-(lead+days)%7)%7; for(let i=0;i<tail;i++) cells+='<div class="lc-d lc-off"></div>';
  $('#listCal').innerHTML = `<div class="lc-bar"><button type="button" class="btn" data-cm="-1" title="이전 달">‹</button><b>${Y}년 ${M}월</b><button type="button" class="btn" data-cm="1" title="다음 달">›</button><button type="button" class="btn" data-cm="0" title="오늘이 있는 달로 가서 오늘 날짜 칸을 보여 줍니다">오늘</button><small class="hint">${q?`찾은 예약 ${list.length}건 중 `:''}이 달 ${nMonth}건${noDate?` · 방문일 없는 예약 ${noDate}건은 표에서`:''}</small></div>`
    + `<div class="lc-grid">${[...DOW].map((w,i)=>`<div class="lc-h${i===0?' sun':i===6?' sat':''}">${w}</div>`).join('')}${cells}</div>`;
}
$('#listCal').addEventListener('click', e=>{
  const m=e.target.closest('[data-cm]'); if(m){ const v=+m.dataset.cm; if(!v) calMonth=todayYmd().slice(0,7); else { const [y,mo]=calMonth.split('-').map(Number), d=new Date(y, mo-1+v, 1); calMonth=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; }
    const p=renderList(); if(!v) p.then(()=>{ const t=$('#listCal .lc-today'); if(t) t.scrollIntoView({block:'center'}); });   // 「오늘」: 오늘 칸이 보이게
    return; }
  const c=e.target.closest('[data-cid]'); if(c){ const r=cache.find(x=>x.id===c.dataset.cid); if(r) openRecordG(r); }
});
// 저장된 예약 하나를 칸에 불러오기
// 다른 사람 · 다른 PC 가 체크한 과업을 열어 둔 예약에도 받음 (2026-12-01 · 담당이 여러 명이면 한 사람이 체크하면 모두에게서 끝)
//  예전: 예약을 열어 둔 쪽은 과업을 새로 받지 않아 계속 「안 끝남」으로 보이고, 그 뒤 무엇이든 저장하면 예전 상태로 덮어 과업이 모두에게 다시 나타났음
//  tasksBase = 이 화면이 마지막으로 불러오거나 저장한 공유 기록의 과업. 서버 쪽만 바뀐 완료 · 되돌리기 · 삭제 · 세부 과업 체크만 받음 (여기서도 바꾼 것은 여기 것을 둠)
let tasksBase=[];
const tkCopy = x => JSON.parse(JSON.stringify(x==null ? null : x));
const tkDoneSig = t => JSON.stringify([!!t.done, !!t.removed]);
const tkSubSig = t => JSON.stringify([t.subs||{}, (t.xsubs||[]).map(x=>[x.id, x.title, !!x.done])]);
function taskSync(){
  if(!editingId) return 0;
  const r=cache.find(x=>x.id===editingId); if(!r) return 0;
  const srv=parseHist(r).tasks||[], got=[];
  srv.forEach(s=>{ if(!s || !s.id) return; const b=tasksBase.find(x=>x.id===s.id), l=tasks.find(x=>x.id===s.id);
    if(!b){ if(!l){ tasks.push(tkCopy(s)); got.push(s.id); } return; }   // 다른 곳에서 더한 과업
    if(!l) return;   // 여기서 지운 과업
    let hit=false;
    if(tkDoneSig(s)!==tkDoneSig(b) && tkDoneSig(l)===tkDoneSig(b)){ ['done','doneAt','doneBy','manualDone','autoDone','removed'].forEach(k=>{ if(s[k]===undefined) delete l[k]; else l[k]=tkCopy(s[k]); }); hit=true; }
    if(tkSubSig(s)!==tkSubSig(b) && tkSubSig(l)===tkSubSig(b)){ if(s.subs) l.subs=tkCopy(s.subs); else delete l.subs; if(s.xsubs) l.xsubs=tkCopy(s.xsubs); else delete l.xsubs; hit=true; }
    if(hit) got.push(s.id); });
  tasksBase=tkCopy(srv);
  if(got.length && baseSnap){ const now=snap(); Object.keys(now).forEach(k=>{ const m=/^[a-z]+:(.+)$/.exec(k); if(m && got.includes(m[1])) baseSnap[k]=now[k]; }); }   // 받아 온 것은 「내가 고친 것」이 아님 (저장 점 · 수정 기록에 안 들어감)
  return got.length;
}
function openRecord(r){
    newCall(false);
    KEYS.forEach(k=>{ rec[k]=r[k]||''; if(rec[k]) touched.add(k); });
    LEGACY_KEYS.forEach(k=>{ if(r[k]) rec[k]=r[k]; });   // 예전 프로그램 값은 그대로 들고 있다가 다시 저장
    if(r.mabangD) rec.mabangD=r.mabangD;   // 예전 '마방 디너' 값도 그대로
    if(!rec.owner) rec.owner=savedOwner();   // 자동 등록된 예약 등 담당이 비어 있으면 이 컴퓨터의 영업 담당
    rec.tbd='';   // 새 통화 기본 미정(차량 대수 · 결제 방법)이 저장된 예약에 섞이지 않게 — 그 예약의 미정 항목만 (2026-11-18)
    const ex=unpackExtra(r); Object.assign(rec,ex); Object.keys(ex).forEach(k=>touched.add(k));
    //  관람 인원 학생이 비었는데 고객 신청서로 만든 예약이면 신청서의 학생 수 (2026-12-23 · 서버 api 95 전에 만든 예약 · 인원이 신청서와 같을 때만 · 고치지 않으면 저장되지 않음)
    if(!pplSplit(rec) && numOf(rec.people) && typeof gaFind==='function'){ const f=gaFind(r.id), d=f && f.h && f.h.d; if(d && !d.peopleTbd && +d.people===numOf(rec.people)) rec.pstu=String(Math.min(+d.stu||0, numOf(rec.people))); }
    if(!rec.pay) rec.pay='미정';   // 결제를 안 고른 예전 기록은 미정으로
    if(!rec.gate) rec.gate='미정';   // 입장문을 안 고른 예전 기록도 미정으로
    if(rec.seminar2){ rec.seminar=String((numOf(rec.seminar)||1)+(numOf(rec.seminar2)||1)); rec.seminar2=''; }   // 예전 「세미나 도슨트(2)」 줄 → 세미나 도슨트 수량 2 (시간 · 장소 · 비고는 두 번째 칸 그대로, 2026-11-18)
    { const gl=goodsParse(rec.goods), mv=gl.filter(g=>goodsKeyOf(g.src)); if(mv.length){ mv.forEach(g=>{ const c=goodsKeyOf(g.src); rec[c]=String((numOf(rec[c])||0)+(g.qty||0)); }); rec.goods=goodsJoin(gl.filter(g=>!goodsKeyOf(g.src))); } }   // 굿즈로 넣은 음료쿠폰(가가빈빈) → 예전 칸 gaga 한 줄로 (같은 품목이 두 줄이 되지 않게, 2026-11-18)
    syncPayTbd(rec);   // 결제가 미정이면 미정 항목 '결제 방법'
    if(/^adm/.test(r.id) && !rec.erp) rec.erp='관리자 예약';   // 관리자 사이트에서 온 예약은 이미 전산에 있음
    rec.stage = STAGES.includes(normStage(r.callType)) && normStage(r.callType)!==stageAuto(rec) ? normStage(r.callType) : '';   // 결제로 정해지는 단계와 다를 때만 직접 고른 것으로
    const cs=splitContacts(r); Object.assign(rec,cs); Object.keys(cs).forEach(k=>{ if(cs[k]) touched.add(k); });
    nContacts=Math.max(1,nContactsOf(rec)); editingId=r.id; openedRaw=rawPick(r); openedObj=liveVals(r); mergeReset(r); noteLoad(r); memoOpened=r.note||'';
    const ph=parseHist(r); hist=ph.h; tasks=ph.tasks; tasksBase=tkCopy(ph.tasks||[]); erpList=ph.erp||[]; memos=ph.memos||[];
    lockOwner=otherOwner(r); paintLock(); acquireEdit(r.id); if(typeof ownAsk==='function') ownAsk(r.id);   // 남이 담당인 예약: 잠금 (메모만)
    renderContacts(); renderForm(); resetWarn(true); baseSnap=snap(); SID=Math.random().toString(36).slice(2); lastAuto=null; clearTimeout(autoT); renderHist(); paintDirty(); closeList(); window.scrollTo({top:0,behavior:"smooth"}); if(typeof pinScrollTop==="function") pinScrollTop();
    try{ heldOverlay(r.id); }catch(e){ console.warn('heldOverlay', e); }   // 연결이 끊긴 사이 저장했다가 겹쳐서 못 올린 내 수정이 있으면 다시 얹음 (18-merge.js)
    setTimeout(()=>syncSavedTasks(r.id), 1200);   // 화면에서 저절로 바뀐 과업 상태를 저장된 예약에도 (나의 할일 · 대시보드가 같게)
}

// ===================== 새 통화·단축키 =====================
function newCall(withToast=true){
  if(typeof endStart==='function') endStart();   // 첫 화면(단체명으로 먼저 찾기)을 걷음 (js/group/15-lock-popups.js)
  resetState(); clearInterval(timerInt); tick(); noteLoad(null); status('');
  hist=[]; baseSnap=null; tasks=[]; tasksBase=[]; erpList=[]; tbdAuto=false; memos=[]; lockOwner=''; if(typeof mergeReset==='function') mergeReset(null); if(typeof releaseEdit==='function') releaseEdit(); { const hd=document.getElementById('histDet'); if(hd) hd.open=false; }   // 수정 기록은 예약을 열 때마다 접어 둠
  renderHist(); if(typeof paintLock==='function') paintLock();
  renderContacts(); renderForm(); resetWarn(false); emptySnap=snap(); SID=Math.random().toString(36).slice(2); lastAuto=null; clearTimeout(autoT); renderHist(); paintDirty(); if(typeof pinScrollTop==="function") pinScrollTop();
  if(withToast){ toast('새 통화를 시작합니다.'); $('#memoBox').focus(); }
}
$('#newBtn').onclick=async()=>{   // 새 통화: 고치던 내용이 있으면 바로 저장하고 새 통화 (저장할 수 없으면 예전처럼 묻기, 2026-11-17)
  if(isDirty() && canSave() && !lockOwner){ await save({auto:true}); if(!isDirty()){ newToStart(); toast('고치던 내용을 저장했습니다.'); return; } }
  guardLeave(newToStart); };   // 새 통화 = 첫 화면 「어느 단체인가요?」 (2026-12-15 운영팀 · 예전엔 빈 입력 화면)
// 새 통화 단추 · Alt+N: 빈 예약으로 바꾼 뒤 첫 화면(단체명 · 전화번호 찾기 · 전산내역 입력 · 새 통화로 시작)을 보임 (2026-12-15)
function newToStart(){ newCall(false); if(typeof showStart!=='function'){ $('#f_org')?.focus(); return; } $('#startQ').value=''; showStart(true); window.scrollTo(0,0); setTimeout(()=>$('#startQ').focus(), 0); }
// 안 읽은 메모: 영업 담당이 아닌 사람이 예약 메모를 고친 것 · 남긴 메모 (2026-11-24 · 예약 메모 확인 과업)
const memoNew = () => (memos||[]).filter(m=>m && !m.seen && m.by && m.by!==String(rec.owner||'').trim());
// 「예약 메모 확인」 과업 안의 메모 (최근 것부터): 아직 확인 안 한 것만 · 모두 확인했으면 마지막에 한꺼번에 확인한 것만 (2026-12-10 운영팀 「과거에 수정한 것까지 내용이 들어가서 혼란」 — 예전엔 확인한 옛 메모까지 모두 · 옛 메모는 예약 메모 기록에 그대로 있음)
const memoTaskList = () => { const own=String(rec.owner||'').trim(), A=(memos||[]).filter(m=>m && m.by && m.by!==own), N=A.filter(m=>!m.seen), last=A.map(m=>m.seenAt||'').sort().pop()||'', L=(N.length ? N : A.filter(m=>last && m.seenAt===last)).slice().reverse();
  return L.length && typeof memoLi==='function' ? `<ul class="tk-memos">${L.map(m=>memoLi(m,true)).join('')}</ul>` : ''; };
// 취소 리마인드 규칙 (추후과업 메시지 관리 「일정 변경으로 취소 · 다시 연락할 날」을 열면 보임 · js/taskcfg.js) — 규칙을 바꾸면 이 글도 같이
const REMIND_RULES = `■ 무엇
  예약을 「예약취소」로 바꿀 때 사유 아래 「리마인드 날짜」를 넣으면 생기는 과업 (다시 연락해 새 일정을 여쭘)
  어느 사유든 날짜를 넣을 수 있고, 사유에 「일정 변경」이 들어가면 날짜를 꼭 골라야 함

■ 언제 보이나
  날짜를 넣어 취소한 때부터 끝낼 때까지 — 마감 = 리마인드 날짜 (방문일이 30일 넘게 지난 예약이어도 보임)
  나의 할일 「단체예약」 · 첫 화면 「단체 고객 응대」에는 바로 보이고, 「오늘까지」에는 그 날짜가 되면 올라옴

■ 누구에게
  그 예약의 영업 담당 (메시지 관리에서 담당을 정하면 그 사람)
  영업 담당이 멤버관리에서 없어진 사람이면 첫 화면 「단체 고객 응대」에 「담당 없음」으로 보이고,
  그 예약을 처음 여는 사람에게 「내가 담당」 · 「다른 사람 지정」을 물음

■ 메모
  영업 담당이 바뀌면 과업 메모에 「전 영업 담당 이름 (연락처)」가 저절로 들어감 — 새 담당이 모르는 내용을 물어볼 수 있게
  (영업 담당이 멤버관리에서 없어진 동안은 이름만 보임)

■ 날짜를 고치거나 취소를 되돌리면
  취소한 예약에서 「사유: …」를 눌러 리마인드 날짜를 고치면 과업 마감도 그 날짜로 바뀜 (이미 끝낸 과업은 다시 열림)
  날짜를 지우거나 다른 단계로 되살리면 과업도 빠짐 (이미 끝냈거나 메모를 적은 과업은 기록으로 남음)`;
// 예약 메모 확인 규칙 (추후과업 메시지 관리 「예약 메모 확인」을 열면 보임 · js/taskcfg.js) — 규칙을 바꾸면 이 글도 같이
const MEMOCHECK_RULES = `■ 무엇
  영업 담당이 아닌 사람이 남의 단체예약에서 예약 메모를 고쳐 저장하면, 그 예약의 영업 담당에게 「예약 메모 확인」 과업이 생김

■ 언제 생기나 (2026-11-26 고침)
  예약 메모에 원래 글이 있었든 비어 있었든 상관없이, 영업 담당이 아닌 사람이 내용을 바꿔 저장하면 바로 생김
  예약 단계와 상관없음 — 예약상담 · 예약취소 예약에서도 생김 (예전엔 가예약 · 예약확정에서만 떴음)
  영업 담당 본인이 고친 것은 생기지 않음
  2026-11-27: 예약 메모가 「쌓이는 기록」이 됨 — 영업 담당이 아닌 사람이 기록을 더하거나 · 자기 기록을 고치거나 지워 저장하면 생김 (과업 안에는 방금 더한 기록의 글이 보임)
  이미 안 끝난 과업이 있으면 새로 만들지 않고 그 과업 안에 메모가 더해짐
  2026-12-10: 과업 안에는 이번에 새로 남기거나 고친 기록만 한 건씩 보임 (기록마다 한 줄 · 그 기록을 손댄 때) — 아직 확인 안 한 앞의 것은 남고, 확인한 옛 메모는 다시 나오지 않음
  영업 담당이 이 과업을 지웠어도, 그 뒤에 누가 또 고치면 다시 생김
  방문일이 30일 넘게 지난 예약은 나의 할일에 나오지 않음 (다른 과업과 같음)
  (「메모를 확인하세요」 팝업은 2026-11-24부터 안 뜸 — 메모는 이 과업 안에서 봄)

■ 과업 보조 설명
  기본은 없음 (2026-11-24 · 예전 「고친 사람: 테스트」는 없앰 — 아래 메모마다 시각 · 이름이 나옴)
  메시지 관리에서 과업 보조 설명을 적으면 {메모고친사람} 으로 고친 사람 이름을 넣을 수 있음

■ 과업 안의 메모 (2026-11-24)
  이 예약에 영업 담당이 아닌 사람이 남긴 메모 · 고친 예약 메모를 과업 안에 모두 보여 줌 (최근 것부터 · 새 메모는 연한 빨강 바탕)
  예전 위쪽 「다른 사람이 남긴 메모」 상자는 없앰

■ 끝나는 때
  과업을 체크하면 안 읽은 메모가 모두 「확인함」으로 바뀌고 과업 완료 (나의 할일에서 체크해도 같음)
  완료한 뒤 누가 또 고치면 다시 열림 (마감 = 그날)

■ 고치는 쪽 (영업 담당이 아닌 사람)
  예약 메모 위에 흐린 글 「수정 사안이 있다면 예약 메모에 남겨 두세요」 · 쓰고 1.5초 뒤 · 칸을 나가면 · 「저장」 버튼으로 저장
  예약 메모만 저장 (예약의 다른 칸은 고칠 수 없음)

■ 바꾸는 법
  이름 · 마감 · 세부 과업 · 과업 보조 설명은 아래 칸에서 · 「이 과업을 자동으로 만들지 않음」에 체크하면 과업은 안 생기고 팝업만 뜸
  과업 보조 설명에서 {메모고친사람} = 고친 사람 이름`;
// 예약내역&전산 확인 규칙 (추후과업 메시지 관리 「전날 확인 변경 → 예약내역&전산 확인」을 열면 보임 · js/taskcfg.js) — 규칙을 바꾸면 이 글도 같이
const PPLCHK_RULES = `■ 언제 생기나
  저장한 예약의 관람 인원이 바뀌면 (단체 화면에서 고치거나 · 다음날 고객 응대 준비에서 바꾸면)
  과업 아래 「바뀐 내용: 관람 인원 20 → 25 (단체 화면)」

■ 저절로 끝나는 때 (2026-11-24)
  가장 최근에 붙여 넣은 전산 내역과 지금 예약 내역을 대조해 총 금액 · 할인이 같으면 = 바뀐 내용이 이미 전산에 반영됨 → 자동 완료
  (전산 예약 · 전산 내역 대조 과업과 같은 대조 · 열지 않은 예약도 나의 할일 · 첫 화면에서 같이)
  같지 않으면 그대로 열려 있음 → 전산을 고치고 전산 내역을 다시 붙여 넣으면 그때 완료
  아래 「전산 내역이 이미 같으면 저절로 완료」 체크를 빼면 사람이 체크해야만 완료

■ 다시 열리는 때
  관람 인원이 또 바뀌면 다시 열림 (바뀐 내용 줄이 새로)`;
