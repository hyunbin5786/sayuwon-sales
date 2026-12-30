// ▣ js/common/06-auto.js — 자동 알림 · 과업 목록 SY_AUTO (헌법 열여섯 — 사이트가 저절로 만드는 알림 · 과업 · 공통 업무 · 팝업을 이 목록 한 곳에)
// ===== 과업 알림 시각 (2026-11-25 · 나의 할일 설정에서 사람마다 · 시각 · 횟수) =====
//  분 단위 목록(480 = 오전 8시) · 이 컴퓨터(sy_alert_times)에 두고, 단체 화면이 공유 기록(내 개인업무목록 줄의 alertTimes)과 맞춤
//  알림은 캘린더 새 창처럼 따로 뜨는 창(group.html?alert=1 · 창 이름 sy_alert)으로.
//  2026-11-26: 브라우저는 「누르지도 않았는데 뜨는 새 창」을 막는다(팝업 허용을 해 둔 브라우저만 됨) → 막히면 그 시각 뒤 화면을 처음 누를 때 연다
//  (누를 때 여는 창은 캘린더 ↗ 버튼처럼 팝업 허용 없이 열린다). 그래도 안 열리면 그 화면 안 팝업(fallback)으로.
//  한 시각에 한 번: 본 시각을 이 브라우저(sayuwon_task_slot)에 적어 두어 다른 화면 · 다른 탭으로 옮겨도 다시 뜨지 않는다.
// ===== 자동 알림 · 과업 목록 SY_AUTO (2026-12-04 운영팀 「알림 설정을 하나로 모아 · 하나의 api 로 여러 곳에」 · 헌법 열여섯) =====
//  사이트가 저절로 만드는 알림 · 과업 · 공통 업무 · 팝업을 이 목록 한 곳에 적는다. 아래 곳들이 모두 이 목록을 읽는다 — 고칠 때는 이 줄 하나만:
//   ① 첫 화면 머리줄 「알림」 단추(매뉴얼 왼쪽) → 모아보기 창 SY_AUTO.open() — 구분별 · 말풍선 · 「자세히 보기」(그림 SY_AUTO.wf) · 「설정 열기」
//   ② 각 화면의 알림 관리 · 추후과업 관리 창의 제목 옆 구분 이름표 — SY.setWin(창, {alerts:'id'}) 또는 SY_AUTO.tag(id)
//   ③ 첫 화면 공통 업무 「관리」의 기본 알림 목록(js/commonmgr.js CM_SYS = SY_AUTO.cmSys()) · 나의 할일 「구분」(SY_AUTO.listOf · ofTask)
//  구분은 셋: 운영 · 개인예약 · 단체예약 (나의 할일 구분 값: 운영 · @personal · @group · 「근태」는 2026-12-11 없앰 — 운영팀 「근무일정표를 수정하게 되어 해당 구분이 필요 없어졌어」) — 새 자동 과업을 만들 때 d.list = SY_AUTO.listOf('id')
//  한 줄 = {id, cat, name, kind(task 나의 할일 · common 첫 화면 공통 업무 · popup 저절로 뜨는 창), where(생기는 화면), when · due · who(짧은 말),
//           go:{label, href}(설정이 있는 곳 · href 끝 #sy-alerts = 그 화면 머리줄 종 아이콘 「알림」을 엶 · #sy-open=단추id = 그 단추를 누름), wf:{from, act, to, row}(그림), cm:{…}(공통 업무 관리의 기본 알림)}
const SY_AUTO = (function(){
  const CATS = ['운영', '개인예약', '단체예약'];
  const LIST_OF = {'운영':'운영', '개인예약':'@personal', '단체예약':'@group'};
  const CM = '첫 화면 공통 업무 › 관리', CMGO = 'index.html#sy-open=cmMgrBtn', TC = '단체고객 응대 › 추후과업 메시지 관리', TCGO = 'group.html#sy-open=tcfgBtn', MYSET = '나의 할일 › 설정';
  //  단체 추후 과업의 끝나는 조건 · 다시 열림 (2026-12-17 · js/group/09-tasks.js 에서 조사) · 예약상담 · 예약취소 단계에서도 생기는 과업(G_ONLY)
  const G_EA = {gvsend:['고객이 사전답사 신청서를 내면 · 직접 체크','체크를 풀었다 다시 켜도 (끝난 과업은 그대로)'], gasend:['고객이 신청서를 내면 · 직접 체크','체크를 풀었다 다시 켜도 (끝난 과업은 그대로)'], gdsend:['고객이 서약서에 서명하면 · 직접 체크','체크를 풀었다 다시 켜도 (끝난 과업은 그대로)'], gcall:['세부 과업 둘(예약내용 확인 후 전화 · 안내서와 서약서 메일로 송부)을 모두 체크 · 직접 체크','없음 (신청서를 다시 내도 새로 생기지 않음)'], gedit:['예약 내역을 고친 신청서대로 고치면 (바뀐 칸 · 품목이 모두 같아지면) · 직접 체크','고객이 신청서를 또 고쳐 내면 (메모가 새 바뀐 점으로)'], gerp:['전산 내역을 붙여 넣으면 (체크만으로는 안 끝남)','과업 체크를 풀면 (전산 등록 기록이 지워짐)'], wkcheck:['세부(미정 · 안 넣은 칸 · 현장 결제 확인)를 모두 체크 · 직접 체크','미정 · 안 넣은 칸이 새로 생기거나 현장 결제로 바뀌면'], erp:['전산 내역을 붙여 넣으면 (체크만으로는 안 끝남)','체크를 풀면'], erpcheck:['붙여 넣은 전산 내역의 총 금액 · 할인이 같으면 저절로','금액이 다시 달라지면'], erpfix:['예약 내용이 전산에 올린 때와 같아지면 · 체크','또 바뀌면 (마감 그날)'], erpkeep:['체크','전산 내역을 또 붙여 넣고 「예약 내용 그대로」를 또 고르면'], pplchk:['최근 전산 내역과 예약 내역이 같으면 저절로 · 체크','관람 인원이 또 바뀌면'], tour:['전산 내역을 붙여 넣어 확인하면 (체크만으로는 안 끝남)','고객이 사전답사 신청을 고쳐 다시 내면 (완료가 풀리고 메모가 새 내용 · 바뀐 점으로)'], mabang:['세부 넷 모두 체크 · 직접 체크','인원이 늘거나 줄면 (「마방측 보고」가 풀림 · 마감 그날) · 결제 미정 · 메뉴를 비우면'], coupon:['체크','매수 · 쿠폰 종류가 바뀌면 (마감 그날)'], progstaff:['담당 칸을 모두 채우면 저절로 (직접 체크 안 됨)','빈 담당 칸이 새로 생기면'], staffbrief:['담당자 줄(세부)을 모두 체크 · 직접 체크','새 담당자가 생기면 그 줄이 더해짐'], goodsprep:['체크','없음'], prep:['체크','담당을 바꾸면 새 사람에게 새로'], quote:['세부(생성 · 전송 · NAS) 모두 체크 · 출력하면 「생성」 저절로','금액이 바뀌면 (세부도 풀림 · 마감 그날 · 금액 연동)'], stmt:['세부(생성 · 전송 · NAS) 모두 체크 · 출력하면 「생성」 저절로','금액이 바뀌면 (세부도 풀림 · 마감 그날 · 금액 연동)'], tax:['체크','금액이 바뀌면 (과업 아래 「금액이 바뀌었습니다: 이전 → 새」 · 마감 그날 · 금액 연동)'], linksend:['「결제링크 전송」을 누르거나 체크','전송 기록을 지우면 · 금액이 바뀌면 (전송 기록도 지워짐 · 금액 연동)'], paycheck:['「입금 확인」 · 결제 확인 창 「입금 확인함」 · 체크','결제링크 전송을 풀면 · 금액이 바뀌면 (입금 기록도 지워짐 · 금액 연동)'], clergy:['세부(정보 요청 · 시트 기입) 모두 체크','없음'], memocheck:['안 읽은 메모가 없어지면 저절로 · 체크하면 모두 확인함','누가 또 고치면 (지운 뒤에도 · 마감 그날)'], remind:['체크 · 날짜를 지우거나 다른 단계로 되살리면 빠짐','리마인드 날짜를 새로 고르면 (마감 새 날짜)']};
  const G_ONLY = ['tour', 'clergy', 'memocheck', 'remind', 'gasend', 'gdsend', 'gvsend', 'gedit'];
  const L = [
    // ---------- 근태 ---------- (2026-12-09 운영팀 「퇴근찍기 없애기 · 알림과 관련된 것은 모두 삭제」: 퇴근 찍기 attout · 근무표 변경 attsch · 출근 찍기 attin · 퇴근 안 찍은 날 attmiss · 쉬는 날 출근 확인 attoff 다섯 줄을 뺌 · 2026-12-10 「휴가 근태 과업은 없애줘」: 휴가 · 근태 과업 lvt 도 뺌)
    //   2026-12-11 「근태」 구분을 없애며 하나 남았던 다음 달 근무표 만들기(work)도 뺌 — 공통 업무 · 근무일정표 알림 창 · 담당 한눈에 모두 이 목록을 읽어 함께 빠짐 · 이미 배정된 과업은 js/opslib.js opsTaskOff 가 가림
    // ---------- 운영 ----------
    {id:'dstatus', end:'그날 누가 엑셀을 넣으면 (담당 과업도 저절로 끝) · 공통 업무에서 체크', again:'다음 날 새로', cat:'운영', kind:'common', name:'예약 현황 공유 (매일 아침)', where:'예약 현황 공유', when:'담당이 없으면 08:30 까지 아무도 안 했을 때 공통 업무 · 담당이 있으면 공통 업무 대신 담당의 나의 할일 「운영」(08:30 시각 알림)', due:'그날', who:'담당 나의 할일 · 담당이 없으면 모두', go:{label:'예약 현황 공유 › 알림', href:'status.html#sy-alerts'}, wf:{from:'예약 현황 공유', act:'08:30 · 엑셀 아직', to:'common', row:'예약 현황 공유'},
      cm:{title:'예약 현황 공유', text:'', when:'매일 아침 · 공통 업무에 띄울 시각(처음 08:30)까지 아무도 안 했으면 (그 화면에서 엑셀을 넣으면 빠짐 · 시각 · 담당은 예약 현황 공유 화면 머리줄 「알림」에서도 고침)', href:'status.html', noText:1}},
    {id:'dnaver', end:'엑셀을 넣거나 텍스트 정리 · 「네이버 예약 없음」 · 공통 업무에서 체크', again:'다음 날 새로 · 「네이버 예약 없음」을 되돌리면 다시', cat:'운영', kind:'common', name:'네이버 → 사유원 전산 이관 (매일 아침)', where:'네이버 이관', when:'담당이 없으면 08:30 까지 아무도 안 했을 때 공통 업무 · 담당이 있으면 공통 업무 대신 담당의 나의 할일 「운영」(08:30 시각 알림)', due:'그날', who:'담당 나의 할일 · 담당이 없으면 모두', go:{label:'네이버 이관 › 알림', href:'naver.html#sy-alerts'}, wf:{from:'네이버 이관', act:'08:30 · 이관 아직', to:'common', row:'네이버 이관'},
      cm:{title:'네이버 → 사유원 전산 이관', text:'', when:'매일 아침 · 공통 업무에 띄울 시각(처음 08:30)까지 아무도 안 했으면 (그 화면에서 엑셀을 넣거나 텍스트를 정리하거나 「네이버 예약 없음」을 누르면 빠짐 · 시각 · 담당은 네이버 이관 화면 머리줄 「알림」에서도 고침)', href:'naver.html', noText:1}},
    {id:'dprep', end:'그날 방문자내역 엑셀을 넣으면 · 공통 업무에서 체크', again:'다음 날 새로', cat:'운영', kind:'common', name:'다음날 고객 응대 준비 (매일 오후)', where:'다음날 준비', when:'담당이 없으면 16:00 까지 아무도 방문자내역 엑셀을 안 넣었을 때 공통 업무 · 담당이 있으면 공통 업무 대신 담당의 나의 할일 「운영」(16:00 시각 알림)', due:'그날', who:'담당 나의 할일 · 담당이 없으면 모두', go:{label:'다음날 준비 › 알림', href:'prep.html#sy-alerts'}, wf:{from:'다음날 준비', act:'16:00 · 엑셀 아직', to:'common', row:'다음날 고객 응대 준비'},
      cm:{title:'다음날 고객 응대 준비', text:'', when:'매일 오후 · 공통 업무에 띄울 시각(처음 16:00)까지 아무도 안 했으면 (그 화면에서 방문자내역 엑셀을 넣으면 빠짐 · 시각 · 담당은 다음날 준비 화면 머리줄 「담당」 · 「알림」에서도 고침)', href:'prep.html', noText:1}},
    // 마감 시각 팝업(id 'ddue')은 2026-12-17 목록에서 뺌 — 그 창은 2026-12-04 에 없앴음(js/dailyguard.js) · 목록에만 남아 있었음
    {id:'ddup', end:'「메뉴로」 또는 「무시하고 시작하기」를 누르면 닫힘', again:'그 화면을 열 때마다 (오늘 다른 사람이 한 기록이 있으면)', cat:'운영', kind:'popup', name:'오늘 이미 한 작업', where:'예약 현황 공유 · 네이버 이관', when:'오늘 다른 사람이 이미 한 작업을 또 하려 하면', due:'그 화면을 열 때', who:'여는 사람', go:{label:'예약 현황 공유 · 네이버 이관 › 알림', href:'status.html#sy-alerts'}, wf:{from:'네이버 이관', act:'오늘 이미 함', to:'popup', row:'오늘 이미 한 작업입니다'}},
    {id:'quote', end:'요청이 「접수」에서 다른 상태로 바뀌면 · 공통 업무에서 체크', again:'없음', cat:'운영', kind:'common', name:'고객 견적 요청', where:'고객 견적 요청', when:'고객이 견적을 요청하고 아직 「접수」인 동안 · 견적서 담당이 있으면 공통 업무 대신 담당의 개인 업무', due:'요청한 날', who:'견적서 담당의 개인 업무 · 담당이 없으면 모두(공통 업무)', go:{label:CM, href:CMGO}, wf:{from:'고객 휴대폰', act:'견적 요청 보냄', to:'common', row:'고객 견적 요청 · ○○님'},
      cm:{title:'고객 견적 요청', text:'견적서 · 거래명세서 발급', when:'고객이 견적을 요청하고 아직 「접수」인 동안 (생성일 = 요청한 날)', href:'document/'}},
    {id:'noowner', end:'그 예약에서 과업을 끝내거나 담당을 정하면 (체크로 없앨 수 없음)', again:'담당이 다시 비거나 멤버에서 빠지면', cat:'운영', kind:'common', name:'담당 없는 예약 과업', where:'단체 · 개인고객 · 개인 업무', when:'단체 · 개인 예약의 과업 중 담당이 정해지지 않았거나 관리자 계정인 것 · 담당이 멤버관리에서 없어진 사람인 과업(남이 맡긴 업무 · 자동 알림으로 생긴 업무 — 단체 예약은 영업 담당이 없어지면 첫 화면 「단체 고객 응대」에 「담당 없음」)', due:'그 과업의 마감', who:'모두', go:{label:CM, href:CMGO}, wf:{from:'단체 예약', act:'과업 담당 없음', to:'common', row:'담당 없는 예약 과업'},
      cm:{title:'담당 없는 예약 과업', text:'', when:'단체 · 개인 예약의 과업 중 담당이 정해지지 않은 것', noText:1}},
    {id:'stock', end:'두 곳을 모두 세어 다음 조사일이 바뀌면 · 체크', again:'다음 조사일이 되면 다시', cat:'운영', kind:'common', name:'정기 재고조사', where:'재고관리', when:'재고관리의 다음 조사일이 되면', due:'다음 조사일', who:'모두 · 「관리」에서 담당을 정하면 그 사람 나의 할일', go:{label:CM, href:CMGO}, wf:{from:'재고관리', act:'다음 조사일', to:'common', row:'정기 재고조사'},
      cm:{title:'정기 재고조사', text:'붕정 · 차방을 세어 재고관리에 기록', when:'재고관리의 다음 조사일이 되면 (두 곳 모두 세면 다음 주기로)', href:'stock.html'}},
    {id:'promo', end:'프로모션 화면 「확인」 · 폐지 · 다음 해 연장 · 만료 7일이 지나면 · 체크', again:'2달 전을 끝내도 1달 전이 되면 새로', cat:'운영', kind:'common', name:'기업 프로모션 만료', where:'기업 프로모션', when:'할인 표의 기간 끝 몇 달 전 (처음 2달 · 1달 전)', due:'만료 n달 전', who:'모두 · 담당이 있으면 그 사람 나의 할일', go:{label:'기업 프로모션 › 알림', href:'promo.html#sy-alerts'}, wf:{from:'기업 프로모션', act:'만료 2달 전', to:'common', row:'기업 프로모션 만료 · ○○'},
      cm:{title:'기업 프로모션', text:'', when:'기업 프로모션 할인 표의 기간 끝(만료) 몇 달 전', months:'2, 1', href:'promo.html', noText:1}},
    {id:'agency', end:'그 기간 집계 기록을 넣으면 · 체크', again:'다음 기간이 끝나면 새로', cat:'운영', kind:'common', name:'협업 여행사 집계기록 넣기', where:'협업 여행사', when:'집계 기간(반기 · 분기)이 끝났는데 그 기간 기록이 없으면', due:'다음 기간 첫날', who:'모두 · 「관리」에서 담당을 정하면 그 사람 나의 할일', go:{label:CM, href:CMGO}, wf:{from:'협업 여행사', act:'반기 끝 · 기록 없음', to:'common', row:'협업 여행사 집계기록 넣기'},
      cm:{title:'협업 여행사 집계기록 넣기', text:'방문기록 엑셀을 넣어 여행사별 집계', when:'집계 기간(반기 · 분기)이 끝났는데 그 기간 기록이 없으면', href:'agency.html'}},
    {id:'agyear', end:'체크 · 배정 · 다음 해 1월 31일이 지나면', again:'2달 전을 끝내도 1달 전이 되면 새 줄로', cat:'운영', kind:'common', name:'협업 여행사 점검 (협업 만료)', where:'협업 여행사', when:'협업 끝(12월 31일) 몇 달 전 · 여행사마다', due:'만료 n달 전', who:'모두 · 담당자가 있으면 그 사람 나의 할일', go:{label:'협업 여행사 › 알림', href:'agency.html#sy-alerts'}, wf:{from:'협업 여행사', act:'12/31 두 달 전', to:'common', row:'협업 여행사 점검 · ○○'},
      cm:{title:'협업 여행사 점검', text:'', when:'협업 끝(그 해 12월 31일) 몇 달 전 · 명단의 여행사마다 (담당자가 있으면 그 사람에게 · 공통 업무에서 배정하면 그 사람이 담당자로)', months:'2, 1', href:'agency.html', noText:1}},
    {id:'gapply', end:'그 예약에 영업 담당이 정해짐(줄을 처음 누르면 「영업 담당자를 누구로 할까요?」 · 줄의 담당 칸 · 단체 화면) — 그 뒤로는 「단체 고객 응대」 칸 · 고객 요청 사안에서 체크(완료) · 그 예약을 삭제', again:'없음', cat:'단체예약', kind:'common', name:'고객 단체예약 신청', where:'고객 단체예약 신청', when:'고객이 단체예약 신청서를 보내면 · 단체 예약(예약상담)이 저절로 만들어지고 영업 담당이 정해지기 전까지', due:'신청한 날', who:'모두 (첫 화면 「고객 요청사안」)', go:{label:CM, href:CMGO}, wf:{from:'고객 휴대폰 · PC', act:'단체예약 신청서 보냄', to:'common', row:'고객 단체예약 신청 · 단체명'},
      cm:{title:'단체예약 신청', text:'예약 상담을 열어 영업 담당 정하기', when:'고객이 단체예약 신청서를 보내 예약 상담이 만들어지면 (생성일 = 신청한 날 · 처음 누른 사람이 영업 담당을 고름 · 영업 담당이 정해지면 빠지고 「단체 고객 응대」 에서 관리 · 그 예약을 삭제하거나 체크해도 빠짐)', href:'group.html'}},
    {id:'lost', end:'반환 완료 · 미반환 종료로 바꾸거나 접수일 + 기한(기본 7일 · 고객 요청 사안 › 관리)이 지남(저절로 미반환 종료) · 삭제 · 체크', again:'기한 안에 상태를 「찾는 중」으로 되돌리면 다시 (체크로 없앤 것은 안 옴)', cat:'운영', kind:'common', name:'분실물 신고', where:'분실물', when:'분실물 신고가 접수되고 「찾는 중」인 동안', due:'접수한 날', who:'모두 · 「관리」에서 담당을 정하면 그 사람 나의 할일', go:{label:CM, href:CMGO}, wf:{from:'분실물', act:'분실 신고 접수', to:'common', row:'분실물 신고 · 우산'},
      cm:{title:'분실물 신고', text:'찾아보고 신고자에게 안내', when:'분실물 신고가 새로 접수되고 「찾는 중」인 동안 (생성일 = 접수일 · 분실물 찾기에서 「반환 완료」 · 「미반환 종료」로 바꾸거나 접수일 + 기한(아래 설정 · 기본 7일)이 지나거나 체크해 없애면 빠짐)', href:'lost.html'}},
    {id:'mailfwd', end:'누구든 한 사람이 고객 요청 사안에서 체크 · 포워딩 대상이 나의 할일에서 체크 · 메일 포워딩 화면의 그 메일에서 「처리 완료」 (한 사람만 하면 모두에게서 빠짐) · 보낸 사람이 그 메일을 삭제하거나 대상에서 뺌', again:'메일 포워딩 화면에서 「처리 완료 되돌리기」', cat:'운영', kind:'common', name:'메일 포워딩', where:'메일 포워딩', when:'직원이 메일 포워딩(메일 제목 · 본문)을 보내면 · 포워딩 대상 모두에게', due:'보낸 날', who:'모두 (첫 화면 「고객 요청사안」 · 담당 = 포워딩 대상 · 체크는 누구나) · 포워딩 대상의 나의 할일 › 운영', go:{label:'첫 화면 고객 요청 사안 › 관리', href:'index.html#sy-open=reqMgrBtn'}, wf:{from:'메일 포워딩', act:'메일을 직원에게 넘김', to:'common', row:'메일 포워딩 · 메일 제목'},
      cm:{title:'메일 포워딩', text:'', when:'직원이 메일 포워딩을 보내면 처리 전인 동안 모두의 고객 요청 사안에 (담당 = 포워딩 대상 · 체크는 누구나 · 생성일 = 보낸 날 · 한 사람이 체크하면 모두에게서 빠지고 보낸 사람 화면에 「처리 완료」 · 2026-12-23)', href:'mailfwd.html', noText:1}},
    {id:'acc', end:'그 사고를 열어 저장(담당 정해짐) · 처리 완료 · 삭제 · 체크', again:'담당이 다시 비면 다시', cat:'운영', kind:'common', name:'사고 접수 (담당자 없음)', where:'사고현황 접수', when:'로그인 없이(휴대폰) 사고가 접수되고 아직 담당자가 없는 동안', due:'접수한 날', who:'모두 · 「관리」에서 담당을 정하면 그 사람 나의 할일', go:{label:CM, href:CMGO}, wf:{from:'휴대폰 사고 접수', act:'담당자 없이 접수', to:'common', row:'사고 접수 · 장소'},
      cm:{title:'사고 접수', text:'담당자를 정해 사고 처리', when:'로그인 없이(휴대폰) 사고가 접수되고 아직 담당자가 없는 동안 (생성일 = 접수일 · 사고현황 접수에서 그 사고를 열어 저장하면(담당자가 정해짐) · 처리 완료 · 삭제 · 체크해 없애면 빠짐)', href:'accident.html'}},
    {id:'acctask', end:'체크 · 사고를 처리 완료 · 삭제하면 남은 과업 모두 끝', again:'같은 일이 또 생기면 새 과업 (안 끝낸 같은 과업이 없을 때)', cat:'운영', kind:'task', name:'사고 추후과업', where:'사고현황 접수', when:'담당자로 지정되면 · 담당자가 아닌 사람이 메모를 남기면 (처음 규칙 둘 · 접수 · 단계 바뀜은 추후과업 관리에서 더하면)', due:'규칙의 마감 (며칠 뒤)', who:'그 사고의 담당자', go:{label:'사고현황 접수 › 추후과업 관리', href:'accident.html#sy-open=accTcfgBtn'}, wf:{from:'사고현황 접수', act:'담당자 지정', to:'task', row:'담당자로 지정됨 · 내용 확인', src:'사고'}},
    {id:'renttask', end:'체크 (세부 과제 모두) · 고객이 그 문서를 내면 「보내기」 과업은 저절로 · 그 체크를 풀거나 결제 방식을 바꾸면 안 끝난 과업은 빠짐', again:'체크를 풀었다 다시 켜면 (끝난 과업은 그대로)', cat:'운영', kind:'task', name:'대관 추후 과업 (신청서 · 안내서 · 서약서 · 사전답사 보내기 · 견적서 · 거래명세서 발급 · 세금계산서 발행 · 결제링크 전송 · 입금 확인)', where:'대관고객 응대', when:'대관 예약에서 문서 허브 · 견적서 · 거래명세서를 체크하면 바로 · 결제 방식을 세금계산서 · 결제링크로 저장하면', due:'그날 (입금 확인은 결제링크를 보낸 다음 날)', who:'추후과업 관리에서 고른 담당 · 없으면 영업 담당', go:{label:'대관고객 응대 › 추후과업 관리', href:'rentcs.html#sy-open=tcfgBtn'}, wf:{from:'대관고객 응대', act:'문서 허브 체크', to:'task', row:'대관 신청서 보내기'}},   // 2026-12-27 · 과업마다 이름 · 켜기 · 담당 · 세부 과제 · 문구는 그 창(js/rentcs.js TC_ID)
    {id:'cancel', end:'처리 완료 · 삭제 (고객 요청 사안의 체크 = 처리 완료로 바꿈 · 담당의 할일 끝냄으로는 빠지지 않음)', again:'처리 전으로 되돌리면 다시', cat:'운영', kind:'common', name:'예약 취소 요청 (담당자 없음)', where:'예약 취소 요청', when:'예약 취소 요청을 담당자 없이 보냈으면', due:'보낸 날', who:'모두', go:{label:CM, href:CMGO}, wf:{from:'예약 취소 요청', act:'담당자 없이 보냄', to:'common', row:'예약 취소 요청 · 이름'},
      cm:{title:'예약 취소 요청', text:'담당자를 정해 취소 처리', when:'예약 취소 요청을 담당자 없이 보냈거나 · 고른 담당자가 멤버에서 빠진 사람이면 (생성일 = 보낸 날 · 첫 화면 고객 요청 사안에 처리 완료할 때까지 늘 남음 — 체크하면 처리 완료로 바꿈 · 담당자를 골라 보낸 요청은 그 사람의 나의 할일에도 뜨고 처리 완료하면 함께 빠짐)', href:'cancel.html'}},
    {id:'cxtask', end:'체크 · 요청을 처리 완료하면 · 담당에서 빼면 빠짐 (할일을 체크해도 고객 요청 사안의 요청은 처리 완료까지 남음)', again:'담당을 바꾸면 새 사람에게 새로', cat:'운영', kind:'task', name:'예약 취소 요청 (담당자 과업)', where:'예약 취소 요청', when:'예약 취소 요청을 담당자를 골라 보내면 · 처리 완료하면 빠짐', due:'보낸 날', who:'고른 담당자', go:{label:'예약 취소 요청 › 알림', href:'cancel.html#sy-alerts'}, wf:{from:'예약 취소 요청', act:'담당자 골라 보냄', to:'task', row:'예약 취소 요청 · 이름', src:'예약 취소 요청'}},
    {id:'newmem', end:'멤버관리에서 사번을 넣으면 · 체크', again:'없음', cat:'운영', kind:'common', name:'사번 입력', where:'멤버관리', when:'이름만 넣어 만든 멤버(임시 사번)가 있으면 한 사람마다', due:'멤버를 만든 날', who:'모두 · 「관리」에서 담당을 정하면 그 사람 나의 할일', go:{label:CM, href:CMGO}, wf:{from:'담당 고르기', act:'＋ 새 멤버 (이름만)', to:'common', row:'사번 입력 · 이름'},
      cm:{title:'사번 입력', text:'멤버관리에서 사번을 넣기', when:'이름만 넣어 만든 멤버(단체 예약 담당 고르기 · 근무일정표 근무자 추가 등 · 임시 사번 NEW-…)가 있으면 한 사람마다 · 멤버관리에서 사번을 넣으면 빠짐', href:'index.html#members'}},
    {id:'pressnew', end:'판단전 기사를 모두 등록 · 삭제로 정하면 · 체크(그날만)', again:'정하지 않은 기사가 남으면 다음 날 또 · 새 기사가 나오면 지난번 기사 과업을 받은 사람에게 새로(옛 과업은 삭제 · 마감 · 메모는 이어 받음)', cat:'운영', kind:'common', name:'새 사유원 기사', where:'사유원 기사', when:'하루 한 번 뉴스 검색에서 새 「사유원」 기사를 찾으면', due:'찾은 날 (지난번 과업을 이어 받으면 그 마감)', who:'기자 리스트를 보는 팀 · 지난번 기사 과업을 받은 사람(지금 멤버)이 있으면 그 사람 나의 할일', go:{label:CM, href:CMGO}, wf:{from:'뉴스 검색 (하루 한 번)', act:'새 「사유원」 기사를 찾음', to:'common', row:'새 사유원 기사 3건'},
      cm:{title:'새 사유원 기사', text:'기사를 보고 등록 · 삭제 정하기', when:'서버가 하루 한 번 뉴스 검색에서 「사유원」 기사를 찾아 · 아직 정하지 않은 기사가 있으면 (생성일 = 마지막으로 찾은 날 · 누르면 사유원 기사 화면의 판단전 · 기사마다 「등록」(기자에게 달아 기자 리스트로) · 「삭제」를 모두 정하면 빠짐 · 홍보 기자 리스트를 볼 수 있는 팀에게만 · 이 알림으로 과업을 받은 사람(지금 멤버)이 있으면 새 기사가 나올 때 공통 업무 대신 그 사람에게 새 과업으로 가고 예전 과업은 삭제 — 끝내지 않은 과업이었으면 그 마감 · 메모를 그대로)', href:'press.html?news=1'}},
    {id:'pressrev', end:'검토 결과의 기자를 모두 「바꾸기 · 그대로」로 정하면 · 체크(그 검토만)', again:'다음 전체 검토(6개월마다 · 「전체 검토」 요청) 결과가 오면 새로', cat:'운영', kind:'common', name:'기자 구분 검토', where:'홍보 기자 리스트', when:'전체 검토(6개월마다 저절로 · 기자 리스트 「기자 구분 검토」 › 「전체 검토」 요청)에서 기자 구분이 바뀔 기자가 나오면', due:'검토한 날', who:'기자 리스트를 보는 팀 · 「관리」에서 담당을 정하면 그 사람 나의 할일 (사유원 기사 과업 담당과 상관없이 새로 뜸)', go:{label:CM, href:CMGO}, wf:{from:'전체 검토 (6개월마다)', act:'기자 구분이 바뀔 기자를 찾음', to:'common', row:'기자 구분 검토 12명'},
      cm:{title:'기자 구분 검토', text:'검토 결과를 보고 기자마다 바꾸기 · 그대로 정하기', when:'기자마다 최근 기사를 찾아 읽는 전체 검토(6개월마다 저절로 · 기자 리스트 「기자 구분 검토」 › 「전체 검토」 로 요청해도)에서 기자 구분이 바뀔 기자가 있으면 (생성일 = 검토한 날 · 누르면 기자 리스트의 검토 결과 창 · 모두 정하면 빠짐 · 홍보 기자 리스트를 볼 수 있는 팀에게만 · 사유원 기사 과업을 받은 사람과 상관없이 새로 뜸)', href:'press.html?review=1'}},
    {id:'ment', end:'유효기간을 새로 넣거나 비움 · 멘트 삭제 · 체크', again:'새 유효기간이 되면 다시', cat:'운영', kind:'common', name:'통화멘트 점검', where:'고객 응대 멘트', when:'멘트에 넣은 유효기간이 된 날부터 · 멘트마다', due:'유효기간', who:'모두 · 담당이 있으면 그 사람 나의 할일', go:{label:'고객 응대 멘트 › 알림', href:'ment.html#sy-alerts'}, wf:{from:'고객 응대 멘트', act:'유효기간이 됨', to:'common', row:'통화멘트 점검 · 제목'},
      cm:{title:'통화멘트 점검', text:'', when:'고객 응대 멘트에 넣은 유효기간이 된 날부터 · 멘트마다 (생성일 = 유효기간 · 누르면 그 멘트가 열림 · 멘트를 고쳐 유효기간을 새로 넣거나 비우면 · 멘트를 삭제하거나 · 체크해 없애면 빠짐 · 담당이 있으면 그 사람의 개인 업무로)', href:'ment.html', noText:1}},
    // 식음 메뉴 점검(id 'cafe' · 매월 1일)은 2026-12-12 에 없앰 — 운영팀 「매달마다 올려달라는 알림은 필요 없어」 · 이미 배정됐던 과업은 끝난 것으로 봄(js/opslib.js opsCmEnded)
    {id:'bookadd', end:'체크 · 그 예약을 목록에서 빼면 (날짜가 지나도 안 빠짐)', again:'없음', cat:'운영', kind:'common', name:'예약 현황 직접 추가', where:'예약 현황 공유', when:'몽몽마방 · 대관 · 도슨트 · 프로그램 · 음료쿠폰 현황에 예약을 직접 추가하면', due:'추가한 날', who:'모두 · 「관리」에서 담당을 정하면 그 사람 나의 할일', go:{label:CM, href:CMGO}, wf:{from:'예약 현황', act:'직접 추가', to:'common', row:'예약 현황 직접 추가 · 대관'},
      cm:{title:'예약 현황 직접 추가', text:'내용을 확인', when:'예약 현황 공유(몽몽마방 · 대관 · 도슨트 · 프로그램 · 음료쿠폰)에 예약을 직접 추가하면 (생성일 = 추가한 날 · 체크해 없애거나 그 예약을 목록에서 빼면 빠짐)', href:'group.html?book=mb'}},
    {id:'cmtask', end:'그 업무를 체크 · 원래 일이 끝나면 저절로 빠짐', again:'배정을 되돌리면 공통 업무로 돌아감', cat:'운영', kind:'task', name:'공통 업무 배정 · 담당 과업', where:'첫 화면 공통 업무', when:'공통 업무 줄에서 담당을 고르거나 · 그 알림에 담당이 정해져 있으면 그 사람 나의 할일로', due:'고른 날 · 생긴 날', who:'고른 담당', go:{label:CM, href:CMGO}, wf:{from:'첫 화면 공통 업무', act:'담당 고르기', to:'task', row:'분실물 신고 · 우산', src:'분실물'}},
    {id:'cmcustom', end:'그날 것을 체크 · 「관리」에서 끔 · 지움 · 끝 날짜', again:'반복 날마다 새로 (밀린 날은 한 줄로)', cat:'운영', kind:'common', name:'직접 더한 공통 업무', where:'첫 화면 공통 업무', when:'「관리」에서 더한 업무의 반복(한 번 · 매일 · 매주 · 매달 …)대로', due:'정한 날', who:'모두 · 「관리」에서 담당을 정하면 그 사람 나의 할일', go:{label:CM, href:CMGO}, wf:{from:'공통 업무 관리', act:'＋ 새 공통 업무', to:'common', row:'직접 더한 업무'}},
    {id:'attlate', cat:'운영', kind:'popup', name:'늦은 접속 출근 확인', where:'모든 화면 (PC · 휴대폰)', when:'근무표에 근무인 날 · 내 출근 시각(멤버관리 근무유형) + 2시간 뒤에 그날 처음 사이트를 열면 — 「계약대로 출근」 또는 「늦게 출근」(시각 · 사유)', due:'그날 처음 열 때', who:'본인 (관리자 계정에는 안 뜸)', end:'답하거나 × 로 닫으면 그날은 끝', again:'다음 근무일', go:{label:'근무일정표 › 알림', href:'work.html#sy-alerts'}, wf:{from:'10:30 첫 접속', act:'출근 + 2시간 지남', to:'popup', row:'계약대로 출근 · 늦게 출근'}},   // js/att.js askIn (2026-12-17 되살림)
    {id:'attoff', cat:'운영', kind:'popup', name:'쉬는 날 출근 확인', where:'모든 화면 (PC · 휴대폰)', when:'근무표에 쉬는 날 · 하루 휴가인 날 사이트를 열거나 출근이 찍히면 — 「출근 안 함 · 사이트만 봄」 또는 「출근함 · 휴일 근무」', due:'그날 처음 열 때', who:'본인 (관리자 계정에는 안 뜸)', end:'답하거나 × 로 닫으면 그날은 끝', again:'다음 쉬는 날', go:{label:'근무일정표 › 알림', href:'work.html#sy-alerts'}, wf:{from:'쉬는 날 접속', act:'근무표에 휴무', to:'popup', row:'오늘 출근했나요?'}},   // js/att.js offAsk · offCheck (2026-12-17 되살림 · 과업은 만들지 않음)
    {id:'talert', end:'창을 보면 그 시각은 끝 · 과업을 끝내면 안 울림', again:'다음 알림 시각 · 시각을 넣은 과업은 정한 간격마다', cat:'운영', kind:'popup', name:'과업 알림 창', where:'모든 화면 (PC · 휴대폰)', when:'정한 시각(처음 08:00 · 11:00 · 13:00 · 17:00)에 오늘 마감 · 지난 과업이 있으면 · 시각을 넣은 과업은 그 몇 분 전 · 시각이 지나도 안 끝냈으면 정한 간격(처음 10분)마다 다시', due:'정한 시각', who:'본인 (관리자 계정에는 안 뜸 · 휴대폰은 화면 안 창으로)', go:{label:MYSET+' › 과업 알림', href:'index.html#sy-myset'}, wf:{from:'11:00', act:'오늘 마감 과업 있음', to:'popup', row:'오늘 마감 · 지난 과업'}},
    // ---------- 개인예약 ----------
    {id:'pcask', end:'체크 (세부 과제 모두)', again:'없음', cat:'개인예약', kind:'task', name:'개인고객 과업 (문의 내용 · 없으면 문의 처리 현황 점검)', where:'개인고객 응대', when:'개인고객 통화를 처음 저장하면 · 과업을 넣으면 (고객 응대 멘트 과업이 있으면 생기지 않음)', due:'그날 · 정한 날', who:'통화 담당(마지막으로 저장한 사람) · 고른 담당 · 관리자 계정은 담당 아님', go:{label:'개인고객 응대 › 알림', href:'personal.html#sy-alerts'}, wf:{from:'개인고객 응대', act:'통화 저장', to:'task', row:'문의 처리 현황 점검'}},
    {id:'mentask', end:'체크 · 그 멘트 체크를 풀면 빠짐', again:'없음', cat:'개인예약', kind:'task', name:'고객 응대 멘트 과업', where:'개인고객 응대 › 추후 과업 아래 「고객 응대 멘트」', when:'개인고객 응대에서 그 고객에게 고객 응대 멘트를 체크하면 (여럿 가능 · 체크를 풀면 빠짐)', due:'멘트마다 정한 마감 (그날 · 며칠 뒤 · 방문 일시 · 그 하루 전)', who:'멘트마다 정한 담당 · 없으면 통화 담당', go:{label:'개인고객 응대 › 알림 › 멘트 과업', href:'personal.html#sy-alerts'}, wf:{from:'개인고객 응대', act:'고객 응대 멘트 체크', to:'task', row:'멘트마다 정한 과업'}},   // 2026-12-05 · js/personal.js 「고객 응대 멘트」 · 멘트마다 넣을 과업 = 알림 창 「멘트 과업」(commondb mentTask)
    {id:'paypop', cat:'단체예약', kind:'popup', name:'결제 확인 (입금 확인 안 된 예약)', where:'단체고객 응대', when:'결제링크를 보낸 다음날부터 입금 확인이 안 된 예약이 있으면 · 단체 화면을 열 때 하루 한 번', due:'단체 화면을 열 때', who:'단체 화면을 여는 사람', end:'창에서 「입금 확인함」 · 입금 확인 과업을 끝내면', again:'다음 날 단체 화면을 열 때 (아직 확인 안 된 것)', go:{label:`${TC} › 입금 확인`, href:`${TCGO}@b:paycheck`}, wf:{from:'단체 예약', act:'결제링크 보낸 다음날', to:'popup', row:'결제 확인'}},   // js/group/09-tasks.js duePayChecks · checkPayPopup (2026-12-17 목록에 더함)
    {id:'ownask', cat:'단체예약', kind:'popup', name:'담당이 없는 예약입니다', where:'단체고객 응대', when:'영업 담당이 멤버관리에서 없어진 예약을 처음 여는 사람에게 · 「내가 담당」 · 「다른 사람 지정」', due:'그 예약을 열 때', who:'그 예약을 여는 사람', end:'담당을 정하면', again:'없음', go:{label:'멤버관리', href:'index.html#members'}, wf:{from:'멤버관리', act:'영업 담당이 빠짐', to:'popup', row:'담당이 없는 예약입니다'}},   // js/group/15-lock-popups.js ownAsk (2026-12-17 목록에 더함)
    // ---------- 단체예약 (단체고객 응대의 자동 추후 과업 하나하나 — 2026-12-04 운영팀 「추후과업 메시지 관리 내용도 모아보기에 모두」)
    //  id = 'g:' + 과업 id (js/group/09-tasks.js AUTO_TASKS) · 이름 · 조건 · 마감 · 담당 · 켜기 · 끄기는 추후과업 메시지 관리(js/taskcfg.js)에서 고침 — 여기 글은 처음 규칙
    //  「설정 열기」 = 메시지 관리를 열고 그 과업 항목으로 (#sy-open=tcfgBtn@b:과업id) · 직원이 더한 과업은 모아보기를 열 때 그 설정 줄에서 읽어 더함(extra)
    ...[['wkcheck','다음주 예약 점검','미정 항목 · 안 넣은 칸이 있거나 방문일이 있으면 (지난 방문일은 안 생김 · 미정 · 안 넣은 칸 · 현장 결제 인원 확인은 세부 과업)','방문 전주 목요일 (지났으면 전날 · 미정 답변일이 더 이르면 그날)','방문일 저장'],
      ['gasend','단체예약 신청서 보내기','문서 허브의 단체예약 신청서 앞을 체크하면 (예약상담에서도 · 고객 링크가 든 멘트 복사 · 고객이 신청서를 내면 끝)','체크한 날','신청서 체크'],
      ['gdsend','단체예약 안내서 · 서약서 보내기','문서 허브의 안내서 · 서약서 앞을 체크하면 (예약상담에서도 · 고객 링크 둘이 든 멘트 복사 · 고객이 서약서에 서명하면 끝)','체크한 날','안내서 · 서약서 체크'],
      ['gvsend','사전답사 신청서 보내기','문서 허브의 사전답사 앞을 체크하면 (예약상담에서도 · 고객 사전답사 신청 링크가 든 멘트 복사 · 고객이 사전답사 신청서를 내면 끝)','체크한 날','사전답사 체크'],
      ['gcall','전화 상담 진행','고객이 문서 허브의 단체예약 신청서를 내면 (예약 전용 링크 · 일반 신청서 모두 · 세부 과업: 예약내용 확인 후 전화 · 단체관람 안내서와 서약서 메일로 송부)','신청서가 들어온 날','신청서 제출'],   // 문서 허브 (2026-12-19 · js/group/21-doc-hub.js)
      ['gedit','예약 신청서 변경 내용 검토하기','고객이 낸 단체예약 신청서를 고쳐 다시 내면 (예약 내역은 그대로 · 바뀐 점은 예약 메모와 이 과업 메모에)','고쳐 낸 날','신청서 수정'],   // 2026-12-19
      ['gerp','전산예약하기','고객이 문서 허브의 서약서에 서명하면 (안내서를 읽었는지와 상관없음 · 문서 허브로 신청서 · 서약서가 들어온 예약은 서명 전에 「전산 예약」이 생기지 않음 · 전산 내역을 붙여 넣으면 끝)','서명한 날','서약서 서명'],
      ['erp','전산 예약','가예약 · 예약확정이면 (전산 내역을 붙여 넣으면 끝)','그날','예약확정'],
      ['erpcheck','전산 내역 대조 (총 금액 · 할인)','가예약 · 예약확정이면 (붙여 넣은 전산 내역의 총 금액 · 할인이 같으면 끝)','그날','예약확정'],
      ['erpfix','전산 예약 수정','전산 등록 뒤 예약 내용(인원 · 날짜 · 품목 등)이 바뀌면','바뀐 날','인원 바꿈'],
      ['erpkeep','전산 예약을 예약 내용대로 수정','전산 내역을 붙여 넣고 「예약 내용 그대로」를 고르면','그날','예약 내용 그대로'],
      ['pplchk','전날 확인 변경 → 예약내역&전산 확인','저장한 예약의 관람 인원이 바뀌면 (단체 화면 · 다음날 고객 응대 준비)','그날','관람 인원 바꿈'],
      ['tour','사전답사 전산에 등록하기','사전 답사가 있으면 (고객이 사전답사 신청서를 내면 — 담당 = 영업 담당 · 예약상담에서도)','그날','사전답사 신청서 제출'],
      ['mabang','몽몽마방 관련 과업','몽몽마방 인원 · 시간이 있으면 (결제 · 메뉴는 세부 과업)','그날','몽몽마방 넣음'],
      ['coupon','음료쿠폰 관련 과업','음료쿠폰이 있으면 (문구 · 예약 목록 이미지를 담당자에게 · 지난 방문일은 안 생김)','그날','음료쿠폰 넣음'],
      ['progstaff','프로그램 · 굿즈 담당 입력','프로그램 · 굿즈 담당 칸이 비었으면','그날','프로그램 넣음'],
      ['staffbrief','담당자에게 일정 전달','방문일이 있고 프로그램 · 굿즈가 있으면 (담당자마다 세부 과업)','방문 전주 금요일 (지났으면 전날)','프로그램 넣음'],
      ['goodsprep','굿즈 준비','굿즈가 있으면','방문 전날','굿즈 넣음'],
      ['prep','단체 준비 (담당자마다)','프로그램 · 굿즈 담당으로 고른 사람마다 (지난 방문일은 안 생김)','방문 전날','담당자 고름','고른 담당자'],
      ['quote','견적서 발급','견적서 요청을 체크하면','그날','견적서 원함 체크'],
      ['stmt','거래명세서 발급','거래명세서 요청을 체크하면','그날','명세서 원함 체크'],
      ['tax','세금계산서 발행','결제 방식이 세금계산서이면','그날','세금계산서 고름'],
      ['linksend','결제링크 전송','결제 방식이 결제링크이면','그날','결제링크 고름'],
      ['paycheck','입금 확인','결제 방식이 결제링크이면','결제링크 보낸 다음날','결제링크 보냄'],
      ['clergy','대구대교구 정보 기입','대구대교구 특별 할인이 있으면','그날','대교구 할인 넣음'],
      ['memocheck','예약 메모 확인','영업 담당이 아닌 사람이 예약 메모를 고치거나 남기면','그날','남이 메모 고침'],
      ['remind','예약 취소 · 다시 연락할 날','예약취소 사유 창에서 리마인드 날짜를 넣으면 (「일정 변경」은 꼭)','리마인드 날짜','날짜를 넣어 취소','영업 담당 (멤버관리에서 없어진 사람이면 첫 화면 단체 고객 응대에 「담당 없음」)']]
      .map(([k, name, when, due, act, who])=>({id:'g:'+k, cat:'단체예약', kind:'task', name, where:'단체고객 응대', when:G_ONLY.includes(k) ? when : when+' · 예약상담 · 예약취소 단계에서는 안 생김', due, who:who||'영업 담당 (메시지 관리에서 고른 담당 · 관리자 계정이면 첫 화면 「담당 없는 예약 과업」)', end:G_EA[k][0], again:G_EA[k][1], go:{label:`${TC} › ${name}`, href:`${TCGO}@b:${k}`}, wf:{from:'단체 예약', act, to:'task', row:name}})),
  ];
  const byId = Object.fromEntries(L.map(x=>[x.id, x]));
  const get = id => byId[id] || null;
  const cat = id => (byId[id] || {}).cat || '운영';
  const listOf = idOrCat => LIST_OF[CATS.includes(idOrCat) ? idOrCat : cat(idOrCat)];
  const catOfList = v => Object.keys(LIST_OF).find(k=>LIST_OF[k]===v) || '';
  // 저장된 과업 d 의 나의 할일 구분 — d.list 가 없으면(예전에 구분 없이 만든 과업) 어디서 왔는지로: 사고 → 사고 추후과업 · 공통 업무 배정 → 그 공통 업무
  const ofTask = d => { if(!d) return ''; if(d.list && d.list!=='작업') return d.list;
    if(d.acc) return listOf('acctask'); if(d.cm && d.cm.id) return listOf(byId[d.cm.id] ? d.cm.id : 'cmtask'); return ''; };
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  // 대분류 = 어디에 뜨나 (2026-12-04 운영팀 「나의 할일에 뜨는 것 · 팝업으로 뜨는 것을 처음 대분류에서」): 나의 할일 과업 · 첫 화면 공통 업무 · 저절로 뜨는 창
  //  한 알림이 두 곳에 뜨면 둘 다 (공통 업무인데 담당이 있으면 담당 나의 할일에도 — who 에 「나의 할일」이 적힌 것)
  const KIND = {task:'나의 할일', common:'공통 업무', popup:'팝업'}, KINDS = Object.keys(KIND);
  const shows = x => !x ? [] : x.kind==='common' && /나의 할일/.test(x.who||'') ? ['common', 'task'] : [x.kind];
  const kindTxt = x => shows(x).map(k=>KIND[k]).join(' · ');
  const tip = x => `${x.name}\n어디에: ${kindTxt(x)}\n언제: ${x.when}\n마감: ${x.due}\n누구에게: ${x.who}\n구분: ${x.cat}${x.go ? '\n설정: '+x.go.label : ''}`;
  // 구분 이름표 (모양 css/menu.css 「자동 알림 목록」 .sy-acat) — id 나 구분 이름
  const tag = idOrCat => { const c = CATS.includes(idOrCat) ? idOrCat : cat(idOrCat), x = byId[idOrCat];
    return `<span class="sy-acat" data-acat="${esc(c)}"${x ? ` title="${esc(tip(x))}"` : ` title="나의 할일 구분: ${esc(c)}"`}>${esc(c)}</span>`; };
  // 나의 할일 구분 값(d.list) 그대로의 이름표 — 넷이면 위 tag · 사람이 만든 구분은 회색 · 없으면 빈 글자 (첫 화면 공통 업무 · 개인 업무 줄 · 2026-12-04)
  const listTag = v => { if(!v) return ''; const c = catOfList(v); return c ? tag(c) : `<span class="sy-acat" data-acat="기타" title="나의 할일 구분: ${esc(v)}">${esc(v)}</span>`; };
  // 첫 화면 공통 업무 관리의 기본 알림 (예전 js/commonmgr.js CM_SYS 그대로의 모양)
  const CM_ORDER = ['quote','noowner','stock','promo','agency','agyear','lost','mailfwd','acc','cancel','newmem','ment','dstatus','dnaver','bookadd','dprep','pressnew','pressrev'];   // 관리 창에 보이던 순서 그대로 (새 것은 맨 뒤)
  const cmSys = () => L.filter(x=>x.cm).map(x=>({id:x.id, ...x.cm})).sort((a, b)=>((CM_ORDER.indexOf(a.id)+1)||99)-((CM_ORDER.indexOf(b.id)+1)||99));
  // ---------- 켜기 · 끄기 (2026-12-04 운영팀 「설정 열기가 없는 것도 설정에서 손볼 수 있도록」) ----------
  //  설정이 따로 없던 알림(근무표 변경 · 퇴근 안 찍은 날 · 쉬는 날 출근 확인 · 오늘 이미 한 작업 · 취소 요청 담당 과업 · 개인고객 과업)의 켜기 · 끄기 한 곳
  //  저장 = 공통 업무 설정 줄 commondb 의 autoOff {알림 id: true(꺼짐)} — 없으면 켜짐 · 다른 설정(rules · done …)은 그대로 둠
  //  읽기 isOn(id, items?) (items 를 주면 거기서 · 없으면 마지막으로 읽은 값 · 처음에는 이 브라우저 사본) · 창 안 칸 switchHTML(ids, items) · 저장 switchSave(창, '어느 화면')
  //  각 화면 「알림 관리」 창에 칸을 두고(근무일정표 · 예약 현황 공유 · 네이버 이관) · 창이 없던 화면은 머리줄 「알림」을 만듦(headBtn — 예약 취소 요청 · 개인고객 응대)
  const CMROW = 'commondb', CMT = '공통업무설정';
  let OFF = null;
  const histOfCm = items => { const it=(items||[]).find(x=>x && x.id===CMROW && !x.deleted); if(!it) return null; try{ return JSON.parse(it.history||'null')||{}; }catch(_){ return {}; } };
  const offOf = items => { const h=items ? histOfCm(items) : null; if(h) OFF={...(h.autoOff||{})}; return OFF||{}; };
  const isOn = (id, items) => !offOf(items)[id];
  try{ if(typeof SY!=='undefined' && SY.listCached) setTimeout(()=>SY.listCached().then(I=>{ if(I && !OFF) offOf(I); }).catch(()=>{}), 0); }catch(_){}
  const switchHTML = (ids, items) => `<div class="sy-asw">${[].concat(ids).map(id=>{ const x=byId[id]; if(!x) return '';
    return `<label class="sy-alon" title="${esc(tip(x))}"><input type="checkbox" data-asw="${esc(id)}"${isOn(id, items) ? ' checked' : ''}><span>${esc(x.name)}</span>${tag(id)}<span class="sy-akind">${esc(kindTxt(x))}</span></label>`; }).join('')}</div>`;
  const switchSnap = root => JSON.stringify([...(root||document).querySelectorAll('[data-asw]')].map(c=>[c.dataset.asw, c.checked]));
  async function switchSave(root, where){ const want=[...(root||document).querySelectorAll('[data-asw]')].map(c=>[c.dataset.asw, c.checked]);
    const j=await SY.list(), items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]), it=items.find(x=>x.id===CMROW && !x.deleted), h=histOfCm(items)||{};
    const off={...(h.autoOff||{})}, ch=[];
    want.forEach(([id, on])=>{ if(!off[id]===on) return; if(on) delete off[id]; else off[id]=true; ch.push(`${(byId[id]||{}).name||id} ${on ? '켜짐' : '꺼짐'}`); });
    if(!ch.length) return false;
    const me=(SY.user()||{}).name||'', now=new Date().toISOString(), what=`${ch.join(' · ')}${where ? ` (${where})` : ''}`;
    const item={...(it||{}), id:CMROW, callType:(it && it.callType)||CMT, saved:(it && it.saved)||now, takenBy:(it && it.takenBy)||me, owner:'', summary:`공통 업무 알림 · ${what}`.slice(0,120),
      history:JSON.stringify({...h, autoOff:off, log:[...(Array.isArray(h.log) ? h.log : []), {at:now, by:me, what}].slice(-200)})};
    delete item.date; delete item.org;
    await SY.call({action:'put', item}); try{ SY.live.post({t:'put', item}); }catch(_){}
    OFF=off; return true; }
  //  창이 없던 화면의 머리줄 종 아이콘 「알림」 (공통 단추 SY.bellBtn · 헌법 스물둘 · 휴대폰에서는 숨김) → 켜기 · 끄기 창 하나
  function headBtn(ids, where){ const hd=document.querySelector('header'); if(!hd || hd.querySelector('.sy-albtn.sy-aswbtn')) return null;
    const b=SY.bellBtn({cls:'sy-albtn sy-aswbtn', title:`${where} 알림 켜기 · 끄기`});
    const fz=hd.querySelector(':scope > .fz-wrap'); if(fz) fz.before(b); else hd.appendChild(b);   // 자리 = 이 화면의 일(새 · 목록 · 관리) 뒤 · 「가가」 앞 (2026-12-17 헌법 서른 ②) — 「가가」가 아직 없으면 끝(js/menu.js 가 그 뒤에 가가 · 매뉴얼을 붙임)
    let W=null, base='';
    b.onclick = async () => { b.disabled=true; let items=null; try{ const j=await SY.list(); items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]); }catch(_){} b.disabled=false;
      if(!W){ W=SY.settings({id:'syAswWin', title:`알림 관리 · ${where}`, alerts:ids, top:'<button type="button" class="btn primary" data-aswsave>저장</button>', sections:[{key:'set', label:'알림 켜기 · 끄기', html:'<div data-aswbox></div><p class="err" data-aswerr hidden></p>'}]});
        const S=W.root.querySelector('[data-aswsave]'), dirty=()=>S.classList.toggle('dirty', switchSnap(W.root)!==base);
        W.root.addEventListener('change', e=>{ if(e.target.matches('[data-asw]')) dirty(); });
        S.onclick = async () => { const E=W.root.querySelector('[data-aswerr]'); if(switchSnap(W.root)===base){ W.close(); return; } S.disabled=true; E.hidden=true;
          try{ await switchSave(W.root, where); W.close(); SY.toast('저장했습니다.'); }
          catch(e){ E.textContent = e && e.code==='bad_key' ? SY.authFail() : '저장하지 못했습니다: '+((e && (e.code||e.message))||''); E.hidden=false; }
          finally{ S.disabled=false; } }; }
      W.root.querySelector('[data-aswbox]').innerHTML=switchHTML(ids, items); base=switchSnap(W.root); W.root.querySelector('[data-aswsave]').classList.remove('dirty'); W.open('set'); };
    return b; }
  // ---------- 그림 (와이어프레임) : 왼쪽 = 무슨 일이 생기면 · 오른쪽 = 어디에 뜨는지 ----------
  const cut = (s, n) => { s=String(s||''); return s.length>n ? s.slice(0, n-1)+'…' : s; };
  const T = (x, y, s, o) => `<text x="${x}" y="${y}" style="font:${(o&&o.w)||400} ${(o&&o.fs)||9}px var(--sans);fill:var(${(o&&o.c)||'--ink'})"${o&&o.mid?' text-anchor="middle"':''}>${esc(s)}</text>`;
  const R = (x, y, w, h, f, s, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r==null?3:r}" style="fill:var(${f})${s?`;stroke:var(${s})`:''}"/>`;
  const frame = (x, title) => R(x, 4, 150, 140, '--white', '--line', 6) + `<path d="M${x} 10a6 6 0 0 1 6-6h138a6 6 0 0 1 6 6v12H${x}z" style="fill:var(--pine)"/>` + T(x+8, 17, cut(title, 18), {c:'--white', w:600, fs:8.5});
  const lines = (x, y, n, w) => Array.from({length:n}, (_, i)=>R(x, y+i*11, (w||110)-(i%2)*24, 5, '--gray-92', '', 2)).join('');
  const hl = (x, y, w, s, o) => R(x, y, w, 20, (o&&o.f)||'--amber-soft', (o&&o.s)||'--amber', 4) + T(x+6, y+13.5, cut(s, (o&&o.n)||19), {fs:8.5, w:600, c:(o&&o.c)||'--ink'});
  function right(x, w){ const to=w.to, row=w.row;
    if(to==='common') return frame(x, '첫 화면') + Array.from({length:12}, (_, i)=>R(x+8+(i%3)*16, 32+Math.floor(i/3)*16, 13, 13, '--card-2', '--line', 2)).join('')
      + T(x+62, 38, '공통 업무', {fs:8, w:700, c:'--pine'}) + lines(x+62, 46, 2, 80) + hl(x+60, 70, 86, row, {f:'--pine-soft', s:'--pine', n:14}) + lines(x+62, 98, 3, 80);
    if(to==='task') return frame(x, '나의 할일') + CATS.map((c, i)=>{ const on=c===w.cat, cx=x+8+i*35; return R(cx, 28, 32, 13, on?'--pine':'--card-2', on?'':'--line', 6.5) + T(cx+16, 37.5, c.slice(0, 2), {fs:7, mid:1, w:on?700:400, c:on?'--white':'--muted'}); }).join('')
      + lines(x+10, 52, 2, 120) + R(x+8, 72, 134, 34, '--pine-soft', '--pine', 4) + R(x+14, 78, 9, 9, '--white', '--pine', 2) + T(x+28, 86, cut(row, 19), {fs:8.5, w:600})
      + (w.src ? R(x+28, 91, Math.min(100, 12+w.src.length*8), 11, '--pine', '', 5.5) + T(x+34, 99, cut(w.src, 11), {fs:7, w:600, c:'--white'}) : T(x+28, 99, '마감 오늘', {fs:7, c:'--muted'})) + lines(x+10, 114, 2, 120);
    // popup
    return frame(x, '화면') + lines(x+10, 32, 9, 120) + R(x, 22, 150, 122, '--overlay', '', 0) + R(x+14, 46, 122, 66, '--white', '--line', 5)
      + T(x+22, 62, cut(row, 19), {fs:8.5, w:700}) + lines(x+22, 70, 2, 90) + `<path d="M${x+114} 104 ${x+124} 94M${x+116} 94h8v8" style="stroke:var(--muted);stroke-width:1.8;fill:none;stroke-linecap:round;stroke-linejoin:round"/>`; }   // 그 곳으로 가는 ↗ (헌법 스물)
  const wf = x => { const w={...(x.wf||{}), cat:x.cat}; return `<svg class="sy-awf" viewBox="0 0 334 148" role="img" aria-label="${esc((w.from||'')+' · '+(w.act||'')+' → '+(w.row||''))}">`
    + frame(4, w.from||x.where) + lines(14, 32, 3, 120) + hl(12, 70, 134, w.act||x.when) + lines(14, 100, 3, 120)
    + `<path d="M158 80h12" style="stroke:var(--pine);stroke-width:2.2;fill:none"/><path d="M168 74l7 6-7 6z" style="fill:var(--pine)"/>`
    + right(180, w) + `</svg>`; };
  // ---------- 모아보기 창 (첫 화면 머리줄 「알림」 · SY.settings 모듈) — 대분류(어디에 뜨나) › 구분 항목 · 줄마다 이름표 · 말풍선 · 자세히 보기 · 설정 열기 ----------
  //  단체 추후과업은 메시지 관리의 설정 줄(taskcfg)을 읽어 바뀐 이름 · 꺼 둔 것을 보이고, 직원이 더한 과업도 한 줄씩 더함 (extra · 저장 자료는 그대로)
  function extra(items){ let j={}; try{ const r=(items||[]).find(x=>x && x.id==='taskcfg' && !x.deleted); j=JSON.parse((r && r.history)||'{}')||{}; }catch(_){ j={}; }
    const b=j.b && typeof j.b==='object' ? j.b : {}, cs=Array.isArray(j.c) ? j.c : [];
    const out=L.map(x=>{ if(!x.id.startsWith('g:')) return {...x, off:!isOn(x.id, items)}; const o=b[x.id.slice(2)]||{}, t=String(o.title||'').trim();
      return {...x, name:t || x.name, off:!!o.off, wf:{...x.wf, row:t || x.wf.row}}; });
    cs.forEach(c=>{ if(!c || !c.id) return; const name=String(c.title||'').trim() || '(이름 없는 과업)';
      out.push({id:'g:'+c.id, cat:'단체예약', kind:'task', name, where:'단체고객 응대', when:'직원이 더한 과업 · 메시지 관리에서 정한 조건이 맞으면', due:'메시지 관리에서 정한 마감', who:String(c.who||'').trim() || '영업 담당', off:!!c.off,
        go:{label:`${TC} › ${name}`, href:TCGO}, wf:{from:'단체 예약', act:'조건이 맞음', to:'task', row:name}}); });
    return out; }
  const rowHTML = x => `<li class="sy-arow${x.off ? ' off' : ''}" data-aid="${esc(x.id)}" data-aq="${esc([x.name, x.cat, kindTxt(x), x.where, x.when, x.due, x.who, x.go ? x.go.label : '', x.id].join(' ').toLowerCase())}"><div class="sy-ahead">${tag(byId[x.id] ? x.id : x.cat)}<b class="sy-aname" title="${esc(tip(x))}">${esc(x.name)}</b><span class="sy-akind">${esc(kindTxt(x))}${x.off ? ' · 꺼짐' : ''}</span>`
    + `<span class="sy-abtns"><button type="button" class="btn sm" data-adet aria-expanded="false">자세히 보기</button>${x.go && x.go.href ? SY.openIcon('', {href:x.go.href, label:`설정 열기 · ${x.go.label}`, sm:1}) : ''}</span></div>`
    + `<div class="sy-adet" hidden>${wf(x)}<dl><dt>어디에</dt><dd>${esc(kindTxt(x))}</dd><dt>언제</dt><dd>${esc(x.when)}</dd><dt>마감</dt><dd>${esc(x.due)}</dd><dt>누구에게</dt><dd>${esc(x.who)}</dd><dt>설정</dt><dd>${esc(x.go ? x.go.label : '따로 없음')}</dd></dl></div></li>`;
  const ul = A => `<ul class="sy-alist">${A.map(rowHTML).join('')}</ul><p class="sy-anone" hidden>찾는 알림이 없습니다.</p>`;
  //  찾기 칸 (창 오른쪽 위 · 2026-12-04 운영팀 「각 창에서 검색할 수 있도록 · 오른쪽 정렬」): 이름 · 구분 · 대분류 · 언제 · 누구에게 · 설정 곳에 든 글자로 모든 항목의 줄을 거름
  const find = (root, q) => { q=String(q||'').trim().toLowerCase(); root.querySelectorAll('.sy-alist').forEach(u=>{ let n=0; u.querySelectorAll(':scope > .sy-arow').forEach(li=>{ const on=!q || li.dataset.aq.includes(q); li.hidden=!on; if(on) n++; }); const e=u.nextElementSibling; if(e && e.classList.contains('sy-anone')) e.hidden=n>0; }); };
  let win = null;
  async function open(c){ let items=null; try{ items=await SY.listCached(); }catch(_){}
    const A=extra(items), sections=[{key:'all', label:`전체 (${A.length})`, html:ul(A)}];
    KINDS.forEach(k=>{ const K=A.filter(x=>shows(x).includes(k)); CATS.forEach(ct=>{ const B=K.filter(x=>x.cat===ct); if(B.length) sections.push({key:`${k}:${ct}`, label:`${ct} (${B.length})`, group:`${KIND[k]} (${K.length})`, html:ul(B)}); }); });
    win = SY.settings({id:'syAutoWin', title:'자동 알림 모아보기', sections, active:c||'all', top:'<input type="search" class="sy-afind" placeholder="알림 찾기" aria-label="알림 찾기" autocomplete="off">'}); win.root.classList.add('sy-autowin');
    if(!win.root._afind){ win.root._afind=1; win.root.addEventListener('input', e=>{ if(e.target.matches('.sy-afind')) find(win.root, e.target.value); }); }
    if(!win.root._adet){ win.root._adet=1; win.root.addEventListener('click', e=>{ const b=e.target.closest('[data-adet]'); if(!b) return; const d=b.closest('.sy-arow').querySelector('.sy-adet'), v=d.hidden; d.hidden=!v; b.setAttribute('aria-expanded', String(v)); b.textContent = v ? '접기' : '자세히 보기'; }); }
    win.open(sections.some(s=>s.key===c) ? c : 'all'); return win; }
  // ---------- 매뉴얼 「자동 알림」 탭 (2026-12-17 운영팀 「알림 모아보기는 헤더가 아니라 매뉴얼의 새 탭으로 · 새 자동 알림이 생기면 계속 여기에 · 직접 만든 알림도 바로 연동」) ----------
  //  첫 화면 「매뉴얼」 › 「자동 알림」 탭을 열 때마다 js/menu.js 가 manual(본문 상자)를 부름 — 이 목록(L) + 지금 설정(공유 기록)을 그때 읽어 그림
  //  · 코드로 정한 알림 = 위 L 그대로(새 줄을 넣으면 저절로 나옴) · 끝나는 조건 end · 다시 열림 again 칸
  //  · 바꾼 설정 = 공통 업무 관리(commondb rules — 이름 · 끔 · 지움 · 담당) · 추후과업 메시지 관리(taskcfg b — 이름 · 끔 · 담당) · 켜기 · 끄기(autoOff)
  //  · 직접 만든 것 = 공통 업무 관리 「＋ 새 공통 업무」(commondb rules 의 sys 아닌 줄) · 추후과업 메시지 관리에서 더한 과업(taskcfg c) · 사고 추후과업 관리에서 더한 과업(acctaskcfg c)
  const histOf = (items, id) => { const r=(items||[]).find(x=>x && x.id===id && !x.deleted); if(!r) return {}; try{ return JSON.parse(r.history||'{}')||{}; }catch(_){ return {}; } };
  const DOW = ['일','월','화','수','목','금','토'];
  const md = s => s ? `${+s.slice(5,7)}/${+s.slice(8,10)}` : '';
  const repTxt = r => r.repeat==='daily' ? '매일' : r.repeat==='weekly' ? `매주 ${(r.dows||[]).slice().sort((a,b)=>((a+6)%7)-((b+6)%7)).map(i=>DOW[i]).join('·')}`
    : r.repeat==='monthly' ? `매달 ${+r.dom>=31 ? '말일' : (r.dom||1)+'일'}` : r.repeat==='months' ? `${Math.max(1,+r.n||1)}달마다 (${md(r.start)}부터)` : r.repeat==='yearly' ? `매년 ${md(r.start)}` : r.start ? `${r.start} 한 번` : '날짜 없음';
  //  사고 추후과업의 「언제」 (js/accident.js ACC_WHENS 와 같은 글 — 거기를 바꾸면 여기도)
  const ACC_W = {new:'사고를 새로 접수했을 때', owner:'담당자로 지정되었을 때', memo:'담당자가 아닌 사람이 메모를 남겼을 때', st1:'단계가 「보험 접수」가 되었을 때', st2:'단계가 「손해사정사 현장 방문」이 되었을 때', st3:'단계가 「손해사정중」이 되었을 때', st4:'단계가 「처리 완료」가 되었을 때'};
  function manualRows(items){
    const cm=histOf(items, CMROW), rules=Array.isArray(cm.rules) ? cm.rules : [], rOf=id=>rules.find(r=>r && r.id===id) || null;
    const A=extra(items).map(x=>{ const r=rOf(x.id), o={...x};
      if(r){ const t=String(r.title||'').trim(), t0=t.replace(/^📋\s*/u,'').trim(); if(t) o.name = t!==t0 && (t0===(x.cm||{}).title || t0===x.name) ? t0 : t;   // 옛 이름(📋 붙은 것)은 지금 이름으로 (2026-12-28)
        if(r.on===false || r.removed) o.off=true; if(r.owner) o.now=r.owner; }
      if(x.id.startsWith('g:')){ const b=((histOf(items, 'taskcfg').b)||{})[x.id.slice(2)]||{}; if(b.who) o.now=[].concat(b.whos||b.who).join(', '); }
      if(o.mine===undefined && x.id.startsWith('g:') && !byId[x.id]) o.mine='단체고객 응대 › 추후과업 메시지 관리';
      return o; });
    rules.filter(r=>r && !r.sys && !byId[r.id] && r.id!=='work' && !r.removed && String(r.title||'').trim()).forEach(r=>{ const own=String(r.owner||'').trim();
      A.push({id:'cm:'+r.id, cat:'운영', kind:'common', name:String(r.title).trim(), where:'첫 화면 공통 업무', when:`${repTxt(r)}${r.stop ? ` (${r.stop} 까지)` : ''}${r.text ? ' · '+r.text : ''}`, due:'정한 날',
        who:own ? '담당의 나의 할일' : '모두', now:own, end:'첫 화면 공통 업무에서 체크해 없애면 (반복이면 그날 것만)', again:!r.repeat || r.repeat==='none' ? '없음' : '다음 반복 날에 새로', off:r.on===false,
        go:{label:CM, href:CMGO}, mine:'첫 화면 공통 업무 › 관리', wf:{from:'공통 업무 관리', act:repTxt(r), to:'common', row:String(r.title).trim()}}); });
    const ac=histOf(items, 'acctaskcfg'); (Array.isArray(ac.c) ? ac.c : []).forEach(c=>{ const t=String((c && c.title)||'').trim(); if(!t) return;
      A.push({id:'acc:'+c.id, cat:'운영', kind:'task', name:t, where:'사고현황 접수', when:ACC_W[c.when] || '사고 추후과업 관리에서 정한 때', due:+c.due ? `${+c.due}일 뒤` : '그날', who:c.when==='owner' ? '새 담당자' : '그 사고의 담당자',
        end:'나의 할일에서 체크하면', again:'없음 (같은 사고에 안 끝낸 같은 과업이 있으면 또 만들지 않음)', off:!!c.off, go:{label:'사고현황 접수 › 추후과업 관리', href:`accident.html#sy-open=accTcfgBtn@${c.id}`}, mine:'사고현황 접수 › 추후과업 관리', wf:{from:'사고현황 접수', act:ACC_W[c.when]||'', to:'task', row:t, src:'사고'}}); });
    return A; }
  const KIND_ORDER = ['task', 'common', 'popup'];
  const manRow = x => { const ks=shows(x);
    return `<li class="sy-arow${x.off ? ' off' : ''}" data-aid="${esc(x.id)}" data-ak="${esc(ks.join(' '))}" data-aq="${esc([x.name, x.cat, kindTxt(x), x.where, x.when, x.due, x.who, x.end, x.again, x.now, x.mine ? '직접 만든 것 '+x.mine : '', x.go ? x.go.label : ''].join(' ').toLowerCase())}">`
    + `<div class="sy-ahead">${tag(byId[x.id] ? x.id : x.cat)}${x.mine ? '<span class="sy-amine">직접 만듦</span>' : ''}<b class="sy-aname">${esc(x.name)}</b><span class="sy-akind">${esc(kindTxt(x))}${x.off ? ' · 꺼짐' : ''}</span>`
    + `<span class="sy-abtns"><button type="button" class="btn sm" data-adet aria-expanded="false">자세히 보기</button>${x.go && x.go.href ? SY.openIcon('', {href:x.go.href, label:`설정 열기 · ${x.go.label}`, sm:1}) : ''}</span></div>`
    + `<p class="sy-awhen">${esc(x.when)}</p>`
    + `<div class="sy-adet" hidden>${wf(x)}<dl><dt>어디에</dt><dd>${esc(kindTxt(x))} · ${esc(x.where)}</dd><dt>언제</dt><dd>${esc(x.when)}</dd><dt>마감</dt><dd>${esc(x.due)}</dd><dt>누구에게</dt><dd>${esc(x.who)}</dd>`
    + `${x.now ? `<dt>지금 담당</dt><dd>${esc(x.now)}</dd>` : ''}<dt>끝나는 조건</dt><dd>${esc(x.end || '나의 할일 · 공통 업무에서 체크하면')}</dd><dt>다시 열림</dt><dd>${esc(x.again || '없음')}</dd>`
    + `<dt>설정</dt><dd>${esc(x.go ? x.go.label : '따로 없음')}</dd>${x.mine ? `<dt>만든 곳</dt><dd>${esc(x.mine)}</dd>` : ''}</dl></div></li>`; };
  function manFilter(root){ const q=String((root.querySelector('.sy-amfind')||{}).value||'').trim().toLowerCase(), k=(root.querySelector('.sy-amchips .on')||{dataset:{}}).dataset.amk||'';
    root.querySelectorAll('.sy-amsec').forEach(s=>{ let n=0; s.querySelectorAll('.sy-arow').forEach(li=>{ const on=(!q || li.dataset.aq.includes(q)) && (!k || li.dataset.ak.split(' ').includes(k)); li.hidden=!on; if(on) n++; }); s.hidden=!n; });
    const e=root.querySelector('.sy-anone'); if(e) e.hidden=!!root.querySelector('.sy-amsec:not([hidden])'); }
  async function manual(body){ if(!body) return; let items=null;
    try{ const j=await SY.list(); items=SY.live && SY.live.apply ? SY.live.apply(j.items||[]) : (j.items||[]); }catch(_){ try{ items=await SY.listCached(); }catch(__){} }
    const A=manualRows(items), keep=body.querySelector('.sy-amfind'), q0=keep ? keep.value : '', k0=(body.querySelector('.sy-amchips .on')||{dataset:{}}).dataset.amk||'';
    const secs=[...CATS.map(c=>[c, A.filter(x=>x.cat===c && !x.mine)]), ['직접 만든 것', A.filter(x=>x.mine)]];
    const cnt=k=>A.filter(x=>shows(x).includes(k)).length;
    body.innerHTML = `<div class="sy-aman"><h1>자동 알림</h1><div class="sy-amtop"><input type="search" class="sy-amfind" placeholder="알림 찾기" aria-label="알림 찾기" autocomplete="off">`
      + `<div class="sy-amchips" role="group" aria-label="어디에 뜨나">${[['', `전체 ${A.length}`], ...KIND_ORDER.map(k=>[k, `${KIND[k]} ${cnt(k)}`])].map(([k, l])=>`<button type="button" class="${k===k0 ? 'on' : ''}" data-amk="${k}" aria-pressed="${k===k0}">${esc(l)}</button>`).join('')}</div></div>`
      + secs.map(([c, B])=>`<section class="sy-amsec"${B.length ? '' : ' hidden'}><h2>${esc(c)} <small>${B.length}</small></h2><ul class="sy-alist">${B.map(manRow).join('')}</ul></section>`).join('')
      + `<p class="sy-anone" hidden>찾는 알림이 없습니다.</p></div>`;
    if(q0) body.querySelector('.sy-amfind').value=q0;
    if(!body._aman){ body._aman=1;
      body.addEventListener('input', e=>{ if(e.target.matches('.sy-amfind')) manFilter(body); });
      body.addEventListener('click', e=>{ const c=e.target.closest('[data-amk]'); if(c){ body.querySelectorAll('[data-amk]').forEach(b=>{ const on=b===c; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); manFilter(body); return; }
        const b=e.target.closest('[data-adet]'); if(!b) return; const d=b.closest('.sy-arow').querySelector('.sy-adet'), v=d.hidden; d.hidden=!v; b.setAttribute('aria-expanded', String(v)); b.textContent = v ? '접기' : '자세히 보기'; }); }
    manFilter(body); return A.length; }
  // 각 화면 알림 관리 창 제목 옆 구분 이름표 + 대분류 글자 (SY.setWin(창, {alerts:'id' | ['id', …]}) 이 부름)
  function decorate(w){ const ids=[].concat((w._setO||{}).alerts||[]).filter(Boolean); if(!ids.length) return; const h=w.querySelector(':scope > .sy-setttl'); if(!h) return;
    const cs=[...new Set(ids.map(i=>CATS.includes(i) ? i : cat(i)))], ks=KINDS.filter(k=>ids.some(i=>shows(byId[i]).includes(k))); let box=h.querySelector(':scope > .sy-acats');
    if(!box){ box=document.createElement('span'); box.className='sy-acats'; h.appendChild(box); }
    const html=cs.map(c=>tag(ids.length===1 && !CATS.includes(ids[0]) ? ids[0] : c)).join('') + (ks.length ? `<span class="sy-akind">${esc(ks.map(k=>KIND[k]).join(' · '))}</span>` : ''); if(box.innerHTML!==html) box.innerHTML=html; }
  // 주소 끝 #sy-alerts = 머리줄 종 아이콘 「알림」(SY.bell · 헌법 스물둘)을 엶 · #sy-open=단추id = 그 단추를 누름 · #sy-open=단추id@항목 = 누른 뒤 설정 창의 그 항목으로 (모아보기의 「설정 열기」)
  (function(){ const h0=decodeURIComponent(location.hash||''); if(!/^#sy-(alerts|open=|myset$)/.test(h0)) return; const t0=Date.now(), at=h0.indexOf('@'), h=at>0 ? h0.slice(0, at) : h0, sec=at>0 ? h0.slice(at+1) : '';
    //  #sy-myset = 나의 할일 창(js/menu.js openMyPop)을 열고 그 안의 「설정」(#mySetBtn) — 과업 알림 시각 (2026-12-04)
    const myset = () => { if(typeof window.openMyPop!=='function') return null; if(!window.myPopOpen || !window.myPopOpen()) window.openMyPop();
      const fr=document.querySelector('#myPop iframe, .mypop iframe'); try{ return fr && fr.contentDocument ? fr.contentDocument.getElementById('mySetBtn') : null; }catch(_){ return null; } };
    const find = () => h==='#sy-myset' ? myset() : h==='#sy-alerts' ? [...document.querySelectorAll('header .sy-bell:not(.sy-autobtn)')].find(b=>b.offsetParent) : document.getElementById(h.slice(9));
    const go = (doc, key) => setTimeout(()=>{ const g=doc.querySelector(`.sy-setnav [data-setgo="${CSS.escape(key)}"]`); if(g) g.click(); }, 300);
    const tick = () => { const b=find(); if(b && !b.disabled){ try{ history.replaceState(null, '', location.pathname+location.search); }catch(_){} setTimeout(()=>{ b.click(); if(h==='#sy-myset') go(b.ownerDocument, 'alert'); else if(sec) go(document, sec); }, 150); return; } if(Date.now()-t0<10000) setTimeout(tick, 300); };
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', ()=>setTimeout(tick, 400)); else setTimeout(tick, 400); })();
  return Object.freeze({CATS, KIND, LIST:L, get, cat, shows, listOf, catOfList, ofTask, tag, listTag, tip, cmSys, wf, open, manual, manualRows, decorate, isOn, switchHTML, switchSnap, switchSave, headBtn});
})();
