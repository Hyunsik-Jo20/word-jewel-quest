# Build 지침 — 학기 배정 단어(계획 포함)로 게임 4종 진행 (계획서 1~4단계 한 번에)

> 담당: Build 서브에이전트 (opus, 추론 xhigh).
> 근거: `docs/plans/spec-plan-words-games.md`(이하 spec, 사용자가 2026-12-04 "추천안대로 진행" 승인 — 8장 결정 9개 모두 추천안).
> 먼저 `CLAUDE.md`, `HANDOFF.md`, spec 전체, `spec.md` 17.11·17.11-1(소리 카드), `js/lib/words.js`, `data/word-plan-2022.js` 머리, 각 게임 파일을 읽는다. main에는 PR 7(배정)·PR 8(소리 카드)이 이미 병합되어 있다. spec은 병합 전 코드 기준으로 쓴 것이라 행 번호가 다를 수 있으니 실제 코드를 확인한다.

## 사용자 원칙 (꼭 지킬 것)
- 학년·학기를 고르면 그 학기에 배정된 단어(게임 단어 + 계획 배정 + 원본 관리자 고친 값)로 게임이 진행된다.
- 카드 뒤집기: 그림 없는 단어 = 영어·뜻·소리 3장, 그림 있는 단어 = 영어·뜻·그림 3장(소리 카드는 난이도 높일 때).
- 듣고 쓰기는 음성이 전제라 그림 없이 음성+뜻+영어로 진행해도 된다.

## 할 일 (spec 순서대로, 단계마다 자체 시험 후 다음 단계)
1. spec 2장·5장·7장: 한 겹(`js/lib/words.js`) 계획 합치기(`ready({plan:true})`, 캐시·3초·거르기, R1~R7, `addExtra` origin 'plan', `sameMeaning`, `planRule`, `status` 확장), 게임 페이지 4곳 script 태그, `config.js` `GAME_WORDS: "plan"`(주석 포함, 다른 값 변경 금지), `LISTEN_SOUNDALIKE` 10쌍, 단어 목록 화면 문구·"게임 제외" 표시, `data/word-plan-2022.js` 머리 주석, `SHARE.md` 한 줄, `spec.md`에 18장(요약 + `docs/plans/spec-plan-words-games.md` 링크).
2. spec 3.2·3.3: 듣고 쓰기·스피드 퀴즈 연결.
3. spec 3.1: 카드 뒤집기 연결(PR 8 소리 카드 위에).
4. spec 3.4·4장: 보석 학기 코스 + 대시보드 보석 집계.

## 규칙
- `GAME_WORDS:"game"`이면 지금(main)과 똑같이 동작해야 한다(회귀).
- 서버(`server/aistudio/`)·기록 규칙은 바꾸지 않는다.
- 실제 기록 서버(https://fun-english-record-server.ai.studio)와 외부 googleapis로 요청 금지(가로채기·메모리 서버로 시험). 깃 커밋·푸시 금지.
- 각 단계 자체 시험: `node --check`, spec 9장 Review 항목을 가능한 만큼 미리 돌려 보기(시뮬레이션 스크립트는 저장소 밖), Playwright로 4게임 한 판씩(360·1280px, 콘솔 오류 0).
- 끝나면 바꾼 파일, 단계별 시험 결과, spec과 다르게 한 점과 이유, 남은 문제를 한국어로 보고.
