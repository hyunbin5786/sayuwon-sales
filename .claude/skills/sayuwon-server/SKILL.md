---
name: sayuwon-server
description: 사유원 운영 시스템의 서버 코드와 DB. cloudflare/worker.js 를 고치기 전, DB 표 · 칸 · calls 의 data · 설정 줄 · 로그인 방식을 알아야 할 때, Cloudflare 에 서버 코드를 붙여 넣게 할 때 반드시 읽는다. 4절(DB 는 이렇게 생겼다) · 7절(서버 코드를 고쳤을 때) · 헌법 스물하나(클립보드 + 코드 상자).
---

# 사유원 서버 코드 · DB (CLAUDE.md 에서 옮김 · 2026-12-05 · 내용은 그대로)

DB 를 다루는 철칙(5절)은 CLAUDE.md 에 그대로 있다 — 그것이 먼저다.

## 4. DB 는 이렇게 생겼다

표는 모두 `cloudflare/schema.sql` 에 있다. 뒤에 생긴 표(`clergy` · `press` · `manual`)와 멤버 연락처 칸은 서버도 처음 쓸 때 스스로 만든다 (`worker.js` 의 `ensure…` — 그래서 Cloudflare 콘솔에서 따로 실행하지 않아도 된다). 칸 목록은 `docs/코드-지도.md` 6절.

| 표 | 한 줄 = | 알아 둘 것 |
|---|---|---|
| `calls` | 기록 하나 (단체 예약 · 개인고객 통화 · 개인 업무 · 분실물 · 사고 · 재고 · 공지 …) | **거의 모든 것이 여기.** 내용 전체는 `data` 칸에 JSON 글자로. `call_type`(통화 구분) · `visit_date` · `updated` · `deleted` 만 따로 칸. 설정도 정해진 id 의 줄로 들어 있다 (`mabangdb` · `bookdb` · `pcats` · `spdisc` · `noticedb` · `mentdb` · `menudb`(메뉴설정) 등 · docs 14-4절) |
| `members` | 멤버 한 명 (이름 + 전화번호 `phone` 또는 사번 = 로그인 · 2026-12-04) | 빼도 줄은 남고 `deleted` 에 표시 |
| `quotereq` | 고객 견적 요청 | 로그인 없이 고객이 넣음 |
| `quote_history` | 견적서 · 거래명세서 발급 한 번 | `data` 에 내역 전체 JSON |
| `kv` | 이름 하나에 값 하나 | `catalog`(품목 관리) · `admin`(관리자 사이트 현황) · `role:quote`(담당 지정) · `rev`(바뀜 알림) · `fail:IP`(틀린 로그인) |
| `files` + `file_chunks` | 올린 파일 · 그 내용 조각 | 내용은 base64 글자를 100만 자씩 나눠 담음 (D1 은 값 하나 2MB 까지) |
| `clergy` · `press` · `manual` | 무료입장 명부 · 기자 리스트 · 고객 응대 매뉴얼 | 개인 연락처 · 내부 정보 — 로그인한 사람만 |
| `locks` | 「고치는 중」 표시 | 2분 30초짜리 |

- 로그인 = 첫 화면에서 **이름 + 전화번호**(같은 칸에 사번도 됨 · 2026-12-04) → 서버 `login`(`memberLogin` · `findLogin` — 전화번호는 숫자만 견줌 · 같은 이름 + 번호가 여럿이면 안 됨 · 틀린 로그인 막기 그대로)이 맞는 사람의 **사번을 돌려줌** → 브라우저 `sy_user = {name, emp}` → 그 뒤로는 예전처럼 요청마다 붙는 `who:{name, emp}` 를 서버가 `members` 로 확인 (`authOk`). 사번은 화면에 보이지 않고, 이름 + 번호가 맞을 때만 돌려준다. 전화번호가 없는 멤버(임시 사번 `NEW-` 등)는 멤버관리에서 연락처를 넣어야 들어갈 수 있다 · 백업 · 테스트 도구(`tools\my-login.json`)는 사번 그대로. 로그인 없이 되는 동작은 `worker.js` `api()` 의 「여기부터 로그인(멤버)만」 줄 위에 있는 것뿐이다.
- 서버 동작 목록은 `worker.js` 의 `api()` 를 읽는다 (한 줄에 하나).

## 7. 서버 코드(`cloudflare/worker.js`)를 고쳤을 때

1. `localhost` 의 `?mock=cf` (또는 `?mock=1`)로 먼저 확인한다. `SY_CF.sql('SELECT …')` 로 가짜 DB 를 들여다볼 수 있다.
2. 파일을 클립보드에 넣고 **답에도 코드 상자로 통째로 보인 뒤**(0절 헌법 스물하나), 사람에게 시킨다: Cloudflare › Workers & Pages › **`sayuwon-api-test`** › Edit code › 전체 지우고 붙여넣기 › Deploy.
3. 올라갔는지 직접 확인한다: 서버 주소를 열면 `{"ok":true,…,"api":10,…}` 이 나온다. 이 번호는 `worker.js` 맨 아래 `app: 'sayuwon-group-intake', api: 10` 의 숫자다 (동작마다 돌려주는 `api: 7` · `api: 11` 같은 숫자와는 다른 것). **서버 코드를 고칠 때 이 숫자를 하나 올려 두면** 올라갔는지 숫자로 알 수 있다 (`tools\check.ps1` 도 이 숫자로 견준다).
4. 「푸시」할 때 같은 내용을 **`sayuwon-api`** 에도. 화면보다 서버 먼저.
5. 비밀 값은 Settings › Variables and Secrets 에 **Type = Secret**, 이름은 정확히 (예전에 이름 칸에 `Secret` 을 넣어 안 된 적이 있다).

**스물하나 — Cloudflare 에 붙여 넣을 서버 코드는 클립보드에 넣고 · 답에 코드 상자로도 보인다 (2026-12-04 운영팀이 정함 · 「클립보드에 넣어주는 것 + 코드박스에 넣어서 바로 복사 버튼을 누를 수 있도록」):**

1. **무엇**: 사람에게 Cloudflare 서버(`sayuwon-api-test` · `sayuwon-api`)에 서버 코드를 붙여 넣게 할 때는 **두 가지를 모두** 한다 — ① 그 코드를 클립보드에 넣는다(`Get-Content cloudflare\worker.js -Raw -Encoding UTF8 | Set-Clipboard` · 넣은 뒤 글자 수가 파일과 같은지 봄) ② 같은 코드를 **답 안에 코드 상자(```javascript … ```)로 통째로** 보인다 — 클립보드가 그 사이 다른 것으로 바뀌어도 앱의 코드 상자 「복사」 단추로 바로 다시 복사할 수 있게.
2. **어떻게**: 코드 상자는 답의 맨 끝에 하나(파일 전체 · 줄임 없이 · 상자 안에 다른 글 섞지 않음). 그 위에 붙여 넣을 곳(어느 서버 · Edit code › 전체 지우고 붙여넣기 › Deploy)과 「아래 상자 오른쪽 위 복사 단추로도 복사됩니다」 한 줄. 어느 서버인지(이름 끝에 `-test` 가 있나 없나)는 굵게.
3. **지킬 것**: 서버 코드(`cloudflare/worker.js`)에는 열쇠 · 비밀 값을 적지 않는다(비밀 값은 Cloudflare Secret 에만 · 7절 5) — 그래서 답에 통째로 보여도 된다. 열쇠 · 비밀 값 자체는 코드 상자에도 클립보드에도 넣지 않고 사람이 직접 넣는다.
4. **세부 세션도 같게**: 서버 코드를 고친 세션이 붙여넣기를 부탁할 때도 이대로 한다(6절 「세부 세션에 넘길 때」).

