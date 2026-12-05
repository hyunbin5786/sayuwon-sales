---
name: sayuwon-push
description: 사유원 운영 시스템에서 「푸시」(test 의 내 저장을 메인에 올림)를 받았을 때의 순서. 사람이 「푸시」 · 「메인에 푸시」 · 「바로 메인에 푸시」라고 하면 올리기 전에 반드시 읽는다. 내 저장만 골라 옮기는 법(저장소 밖 사본 · cherry-pick · 겹칠 때).
---

# 사유원 「푸시」 순서 (CLAUDE.md 6절에서 옮김 · 2026-12-05 · 내용은 그대로)

먼저 CLAUDE.md 0절 헌법 넷(내 것만 올린다)을 따른다. 내 저장에 서버 코드가 들어 있으면 `sayuwon-server` 스킬(7절)대로 서버부터.

**「푸시」 라고 하면** (이 세션이 고친 기능만 test → main · 코드만 · DB 는 안 감 · 0절 헌법 넷)
먼저 `git status -sb`: 내가 저장 안 한 수정이 있거나 내 저장이 아직 test 에 안 올라갔으면 **멈추고**, test 에 올려 사람이 테스트 사이트에서 본 뒤에 한다. `git fetch` 뒤 `git log --oneline origin/main..origin/test` 로 메인에 안 간 저장을 보고, **내 것과 남의 것을 가른다.** 내 저장에 `worker.js` 가 들어 있으면 **먼저** 7절대로 배포 서버에 올리게 한다.

- **남은 것이 모두 내 저장이면**: README 「최근 바뀐 것」의 내 줄을 `메인까지` 로 고쳐 test 에 올린 뒤 `git push origin origin/test:main` (저장소 폴더의 브랜치를 바꾸지 않고 test 의 끝을 그대로 메인으로 — 다른 세션이 같은 폴더를 쓰고 있어서 `git checkout main` 을 하지 않는다 · 거절되면 강제로 올리지 않고 아래 방법으로).
- **남의 저장이 섞여 있으면 — 내 저장만 골라 옮긴다** (저장소 폴더 밖에 메인 사본을 잠깐 꺼내서 · 저장소 폴더의 브랜치와 파일은 건드리지 않는다):
  1. `git worktree add --detach <저장소 밖 임시 폴더> origin/main`
  2. 그 폴더에서 `git cherry-pick <내 저장들 · 오래된 것부터>`. 겹치면: HTML 의 `?v=` → 메인 쪽을 받고 그 폴더에서 `tools\bump.ps1` 다시 (**HTML 파일을 통째로 메인 쪽으로 받지 않는다** — 내 저장이 그 HTML 의 칸 · 글자도 바꿨으면 그 줄은 살린다. 2026-11-30 통째로 받았다가 개인고객 화면의 새 칸이 빠져 배포 화면 코드가 멈춘 일) · `js/group.js`(합친 파일) → 그 폴더에서 `tools\build.ps1` 다시 · `README.md` · `docs/바뀐-것-기록.md` → 메인 것에 **내 줄만** 더함. **그 밖의 코드가 겹치면 멈춘다** — `git cherry-pick --abort` 하고 사람에게 알린다(헌법 넷의 3번 · 남의 것을 함께 올려서 풀지 않는다).
  3. 옮겨진 내용에 남의 수정이 섞이지 않았는지 `git diff origin/main --stat` 으로 본다(내가 고친 파일 + `?v=` 가 바뀐 HTML + 합친 파일 + 문서 두 개뿐이어야 한다). **빠진 것도 본다**: 내가 고친 파일(HTML 포함)이 test 의 그 파일과 `?v=` 말고 같은지 — `git diff origin/test -- <내 파일들>` 에 `?v=` 줄 말고는 없어야 한다. 그 폴더의 README 에서 내 줄의 상태를 `메인까지` 로.
  4. `git push origin HEAD:main` → `git worktree remove <임시 폴더>`
  5. 저장소 폴더(test)로 돌아와 `git fetch` → `git merge origin/main` 으로 메인에 생긴 저장을 test 에도 받는다(`?v=` 가 겹치면 test 쪽을 살리고 `tools\bump.ps1` 다시 · 문서는 양쪽 줄 모두) → README 의 내 줄을 `메인까지` 로 맞추고 `git push origin test`.
- 끝나면 배포 사이트에 새 `?v=` 와 내 수정이 보이는지 확인하고, **무엇이 갔고 무엇이 안 갔는지**(test 에 남은 남의 저장)를 사람에게 알린다.

