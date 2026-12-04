# Review 지침 — 799개 단어 학기 배정·뜻, 관리자 고치기 (지침 28번 Build 검증)

> 담당: Review 서브에이전트 (opus, 추론 xhigh). Build와 다른 서브에이전트다.
> 먼저 `CLAUDE.md`, `HANDOFF.md`, `instructions/28-build-word-plan.md`를 읽고 `git diff origin/main...HEAD`로 변경을 본다.

## 확인할 것
1. 범위: 게임 폴더·`js/lib/words.js`·`config.js` 변경 없음.
2. 데이터 `data/word-plan-2022.js`: 799개 모두, 학기 값, 뜻 품질(초등 수준, 틀린 뜻 표본 검사 최소 100개 — 명백히 틀린 뜻·학기는 고친다), 게임 단어 학기·뜻 일치, 학기별 개수 균형.
3. 서버 `/api/word-plan`, `/save`, `/reset`: 교사 코드 본문만·잠금 공유·검사·분당 제한·쓰기 줄·시트 `배정` 탭(가짜 Sheets 서버로 googleapis 인자 확인), 날짜로 바뀐 칸 처리, 기존 API 회귀 없음, 공개 GET 남용 위험.
4. 화면: "권장 300 / 배정 n", 학년·학기 칩 거르기, 탭, 계획·고침 표시, 관리자만 고치기(복제 학교 코드가 원본으로 가지 않음), 실패 안내, XSS, 430·1280px, 성능, 콘솔 오류 0.
5. 문서 4개가 동작과 맞고 비밀값 없음.

## 규칙
- 시험은 `MEMORY_STORE=1 TEACHER_CODE=test-code`, 로컬 정적 서버, Playwright. 실제 기록 서버·외부 googleapis 요청 금지.
- 높음·중간은 지침 28번 수정 범위 안에서 고친다. `review.md` 맨 위에 "2026-12-04 학기 배정 Review" 절. 커밋·푸시 금지. 끝나면 한국어 요약.
