---
name: sayuwon-pitfalls
description: 사유원 운영 시스템 코드에서 헷갈리기 쉬운 것(이름과 실제가 다르거나 같은 일이 여러 곳에 있는 것). 코드를 고치기 전에 — 특히 처음 손대는 화면, 「한 곳만 고쳤는데 다른 화면이 안 바뀐다 · 다른 화면까지 바뀐다」 싶을 때 반드시 읽는다. 9절.
---

# 사유원 코드에서 헷갈리기 쉬운 것 (CLAUDE.md 9절에서 옮김 · 2026-12-05 · 내용은 그대로)

## 9. 헷갈리기 쉬운 것 (이름과 실제가 다르거나 · 같은 일이 여러 곳에 있는 것)

고칠 때 「한 곳만 고쳤는데 다른 화면이 안 바뀐다 · 다른 화면까지 바뀐다」의 원인이 대개 여기 있다. 2026-11-25 에 조사한 것이다 (정리해서 합치지는 않았다 — 시험 코드가 없는 채로 동작을 건드리는 것이 더 위험해서).

- **큰 JS 파일은 합쳐 만든 것이다 — 조각을 고친다** (2026-12-10). `js/group.js` · `js/personal.js` · `js/portal.js` · `js/work.js` · `js/common.js` · `js/manual.js`(2026-12-17) · `js/agency.js` · `js/accident.js`(2026-12-18) · `js/naver.js`(2026-12-19) 는 `js/○○/NN-*.js` 조각을 `tools\build.ps1` 이 이름 순서대로 이어 붙인 파일이다(지금 목록 · 조각마다 든 것은 `docs/코드-지도.md` 3절). 합친 파일을 직접 고치면 다음에 합칠 때 사라진다. 찾을 때는 조각 폴더에서 찾고(합친 파일에서 찾았으면 그 위쪽의 `// ▣ js/○○/NN-….js` 줄이 어느 조각인지 알려 준다), 고친 뒤 `tools\build.ps1`. 조각은 따로 도는 파일이 아니라 한 파일을 자른 것이라, 앞 조각에서 만든 이름을 뒤 조각이 그대로 쓴다(순서 · 번호를 바꾸지 않는다 · 새 조각은 맞는 자리의 번호로). 다른 세션이 옛 통짜 파일을 고쳐 올린 것과 겹치면: 상대의 수정을 조각의 맞는 자리에 옮기고 다시 합친다.
- **색 · 크기의 값은 `css/tokens.css` 한 곳이다** (2026-11-30). 예전에는 화면 CSS 마다 `--amber` · `--red-soft` 같은 이름을 따로 정의해 같은 이름의 값이 달랐다(운영보조 화면의 `--amber` 는 #b06a00 — 지금은 `--orange-51` · 네이버 화면의 `--accent` · `--bad` · 견적서의 `--surface` · `--danger` 등은 없어지고 공통 이름으로). 옛 이름을 JS 나 새 CSS 에 쓰면 색이 빠진다 — `css/tokens.css` 에 있는 이름만 쓴다.
- **`css/prep.css` 는 다음날 준비 화면 것이면서 9개 화면의 기본 모양이다** (머리줄 · 버튼 · 표: agency · cancel · clergy · manual · press · promo · rent · status). `css/ops.css` 도 분실물 · 사고 · 재고 · 스마트스토어 · 멘트가 같이 읽는다. 이 둘을 고치면 여러 화면이 바뀐다 — 어느 화면이 읽는지는 `docs/코드-지도.md` 4절.
- **「매뉴얼」이 둘이다.** `manual.html` + `js/manual.js` = 고객 응대 매뉴얼(기능). `manual/` 폴더 = 첫 화면 「매뉴얼」 버튼이 띄우는 사용법 글(`js/menu.js` 가 읽음). 서로 상관없다.
- **재고관리는 `js/stockx.js` 가 진짜다.** `js/stock.js` 는 칸 정의뿐이고, `js/opsboard.js` 의 `renderStock` 은 `stockx.js` 가 바꿔 써서 돌지 않는다. 재고 품목의 속성(이름 · 가격 등)을 화면에서 손으로 고치는 창은 없다 — 품목관리(굿즈)와 엑셀 불러오기에서 온다.
- **운영보조 화면(분실물 · 사고 · 재고 · 스마트스토어)의 제목 글자는 HTML 이 아니라 `js/opsboard.js` 가 그 화면 파일의 `OPS_PAGE.title` 로 넣는다** (자리는 HTML 의 `.b-head`). 분실물은 휴대폰 폭(700px 아래)에서 `js/lostm.js` 가 다른 첫 화면을 보인다 — **휴대폰으로 쓰는 화면은 좁은 폭으로도 확인한다.**
- **품목 · 가격 목록은 예전에 `document/js/document.js` 안에 있었고**, 여러 곳이 그 파일을 글자로 읽어 갔다(`js/group/10-price.js` · `js/opslib.js` · `document/js/request.js` · `js/common/13-cat-kind.js`). 품목 목록의 모양을 바꾸면 이 다섯 곳을 다 본다. **→ 2026-12-17 부터 기본 품목 목록은 DB(kv `catalog` 의 `base`)에만 있다**: 코드 안 목록과 글자로 읽는 길은 지웠다 · 견적서 · 단체 · 운영보조 · 고객 견적 요청 · 구분 읽기(`SY_KIND`)가 모두 `SY.quote.get()` 의 `data.base` 를 읽는다(docs 화면/08-품목관리.md 끝).
- **고객 신청서(apply.html · /a) · 단체 「예약 신청서 관리」의 품목 목록은 `js/common/16-apply-items.js` `SY_APPLY` 한 곳이다** (2026-12-21): 품목 · 가격은 품목관리에서 읽고, 묶음(관람 · 관람+식사 · 관람+프로그램 · 프로그램 · 음료쿠폰 · 굿즈)은 품목관리 「구분」(kind)으로 `lines()` 가 나눈다 — **품목관리에 구분이 새로 생기면 `lines()` 에 묶음을 더하고** 신청서 관리 탭(`js/group/20-apply-mgr.js` GRPS · SORT) · 신청서 화면(`js/apply.js` allLines · 묶음 그리기) · 끌어서 순서를 받는 서버 `gaApplyCfg` 의 묶음 목록도 함께. 안 하면 그 구분의 품목은 신청서에 조용히 안 나온다(2026-12-18 관람+프로그램이 그랬음).
- **과세(신라) · 비과세(사유원) 나눔 규칙이 두 벌이다** (2026-12-11): 견적서 화면 `document/js/document.js` 의 `taxParts`(· `expandRow` · `unitPrice` · `blockRows`)와 단체 화면 `js/group/10-price.js` 의 `splitOf` · `stuSplitOf`. 둘 다 품목관리의 과세 · 비과세 금액이 기준이고(비어 있으면 관람 = 비과세 · 관람+식사 = 그날 관람 가격만큼 비과세 · 그 밖 = 저장된 발급), 발급은 그 값에서 저절로 나온다(고르는 칸 없음). 규칙을 바꾸면 둘 다 고치고 같은 예약으로 두 화면의 금액을 견준다. 관람+식사의 「그날 관람 가격」 은 품목 관리의 「요일」 칸(평일 · 주말 · 공휴일)을 골라 둔 품목이면 그 요일 것 — 견적서 `it.weekend` · 단체 `pkgViewSrc` (2026-12-14).
- **고객 신청서 받을 항목의 처음 값 · 잠금이 두 벌이다** (2026-12-23): 화면 `js/common/20-form-fields.js` `SY_FORMF.DEF` 와 서버 `cloudflare/worker.js` `FLD_DEF`. 칸을 더하거나 잠금 · 처음 필수를 바꾸면 둘 다 고친다 — 한쪽만 고치면 화면은 받는데 서버가 막거나(그 반대) 한다. 안내서 · 서약서의 블록 모양도 `js/gdoc.js` block() · 서버 `gdDocClean` · 편집기 `js/gdocedit.js`(blockHTML · blockOf · 쪽 나눔 덩어리 ATOMS) 셋이 같아야 한다(새 블록을 만들면 셋 다). 인쇄 쪽 규칙은 `css/gdoc.css` 의 `html.gd-pr …` 에만 적는다 — `@media print` 에 따로 적으면 편집기의 쪽 나눔과 PDF 가 어긋난다.
- **공휴일 목록은 `js/common/23-holidays.js` `SY_HOLI` 한 곳이다 — 네이버 이관만 따로** (2026-12-24 리팩토링): 공통 달력 `syIsHoliday` · 첫 화면 캘린더 이름 · 단체 가격(`js/group/12-quote-stage-list.js` `HOLIDAYS` · 주말/공휴일 관람권) · 신규상품 양식(`NP.HOL`)이 모두 이것을 읽는다(`names` = 주말과 겹친 날까지 · `wd` · `wdNames` = 토 · 일이 아닌 날만). 해가 바뀌면 이 한 곳에 날짜 · 이름을 더한다 — **네이버 이관 `js/naverxl.js` `HOLIDAYS`(네이버 평일 / 주말 가격) 는 따로라 그것도 더한다.** 근무일정표 `js/work/01-base-load-draw.js` `HOL` 은 해마다 같은 기념일 이름(월-일)이라 해마다 고칠 것 없음. 빠지면 `tools\smoke.ps1` 이 알려 준다.
- **단체 할인율 규칙이 두 벌이다**: 단체 화면 `js/group/10-price.js` 의 `groupRate` (0명 0% · 1~19명 5% · 20명부터 10% · **전체 인원이 아니라 그 품목 줄의 인원** 기준) 와 견적서 화면 `document/js/document.js` 의 `autoRate`. 규칙을 바꾸면 둘 다 고친다. 금액 · 할인처럼 돈이 걸린 규칙은 답하기 전에 부르는 곳까지 확인한다.
- **전산 방문자내역 엑셀을 읽는 길이 둘이다** (2026-12-17 리팩토링으로 셋 → 둘): 다음날 준비 `js/prep.js` 의 `parseVisitors` 와 예약 현황 공유 `js/status.js` 의 `parse` 는 공통 `js/visitxl.js`(`VisitXL.read` — 표 찾기 · 두 줄 머리 열 이름 · 예약 줄 고르기 · 제목 날짜 / `VisitXL.lines` — 한 칸 여러 줄)로 읽고 찾는 열 · 꺼내는 것만 화면마다. 협업 여행사 집계 `js/agency.js`(조각 `js/agency/04-excel.js`) 의 `readSheet` 는 엑셀 읽기 도구로 어떤 표든 읽고 칸을 미리 보기에서 고르는 따로의 길(여러 줄의 인원은 다음날 준비와 같이 모두 더함). 전산의 열 · 머리줄이 바뀌면 `js/visitxl.js` 와 `js/agency.js` 를 본다.
- **전산 예약 글(관리자 사이트의 예약 화면 복사)을 읽는 코드가 여러 벌이다**: 단체 `js/group/11-erp-paste.js` 의 `parseErp` · 개인고객 `js/personal.js` 의 `parseAdminText` · 사고현황 `js/accident.js`(조각 `js/accident/05-main.js`) 의 `accErpApply` · 예약 취소 요청 `js/cancel.js` 의 `parseErpCx`(예약번호 · 결제수단까지 읽음). 화면마다 채우는 칸이 달라 따로 있다 — 전산 화면의 모양이 바뀌면 넷 다 본다. (2026-12-19 리팩토링에서 살펴보고 합치지 않기로 함 — 네 곳이 읽어 내는 것이 다르고 같은 것은 날짜 · 「이름(전화)」 한 줄씩뿐 · 단체 것은 금액 나눔에 쓰여 건드리는 위험이 더 큼 · 이유는 README 「코드 리팩토링」 표 2 ③)
- **작은 도구가 파일마다 따로 있기도 하다**: `esc` · `toast` · 날짜 글자 등. 공통은 `js/common.js` 의 `SY.*` 이고, 새로 만들 때는 그것을 쓴다. `js/naver.js`(조각 `js/naver/01-base.js`) 는 옮겨 온 화면이라 자기 것만 쓴다.
- **화면은 모두 저장소 맨 위에 있다고 가정한다** (서로 `group.html?open=…` 처럼 파일 이름으로 부름 · 약 70곳). 하위 폴더를 아는 것은 `js/menu.js` 의 `document/` 처리뿐이다. **화면 파일을 다른 폴더로 옮기지 않는다** — 주소가 바뀌어 직원들의 즐겨찾기와 화면 사이 이동이 깨진다.
- **로그인 확인 한 줄이 HTML 20여 개의 머리에 똑같이 들어 있다** (`/sayuwon-sales/test/` 면 `test:sy_user`). 새 화면을 만들 때는 가까운 화면의 HTML 을 통째로 본떠 시작한다.
- **예전 주소 두 개**: `mypage.html` · `ops.html` 은 옛 즐겨찾기를 새 화면으로 넘기기만 한다. `ship.html`(스마트스토어 발송 보고)은 메뉴에서 뺐고 주소로만 열린다.
- **옛 이름이 남은 것**: 서버 · 백업 파일의 이름표 `sayuwon-group-intake`, `SY.getKey` (없앤 팀 비밀번호의 이름). 바꾸지 않는다 (백업 파일 · 예전 화면과 맞아야 함).
- **`document/index.html` 은 머리 부분이 특이하다** (한 줄로 줄인 `<head>` 뒤에 `<title>` · `<link>` 가 몸통에 있음). 옮겨 온 화면이라 그렇고, 그대로 돈다. 손대지 않는다.
- **`cloudflare/schema-console.sql`** 은 `schema.sql` 에서 설명 줄을 뺀 사본이다 (Cloudflare 콘솔이 설명 줄을 못 읽어서). 표를 바꾸면 둘 다 고친다.

