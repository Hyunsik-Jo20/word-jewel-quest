# Plan 지침 — 학기 배정 단어(계획 포함)로 게임 4종 진행 (2단계)

> 담당: Plan 서브에이전트 (opus, 추론 xhigh). **계획만. 코드 수정 금지.**
> 읽을 것: `CLAUDE.md`, `HANDOFF.md`, `spec.md` 17장(5·6학년 확장, 17.11 소리 카드), `instructions/28-build-word-plan.md`, `data/word-plan-2022.js` 머리, `js/lib/words.js`, `memory/index.html`, `listen/listen.js`·`pick.js`·`similar.js`, `speed/speed.js`·`quiz.js`, `jewel/js/levels.js`·`teacher.js`·`board.js`, `js/screens/words.js`·`js/services/sheet/words.js`(배정 불러오기).
> 소리 카드 PR 8(https://github.com/Hyunsik-Jo20/word-jewel-quest/pull/8, 병합 대기)의 변경은 `git fetch origin && git diff origin/main...origin/<PR 8 head 브랜치>`(gh api repos/Hyunsik-Jo20/word-jewel-quest/pulls/8 로 head 확인)로 읽는다.

## 사용자 요구 (2026-12-04)
- "학년과 학기를 선택하면 해당 단어들이 보이는 게임으로 진행되어야 해." → 게임은 그 학기에 배정된 단어(게임 단어 + 계획 배정 단어, 원본 관리자 수정값 반영)로 진행.
- 카드 원칙: 카드 뒤집기에서 그림 없는 단어 = 영어·뜻·소리 3장, 그림 있는 단어 = 영어·뜻·그림 3장(+소리 카드는 난이도 높일 때). 듣고 쓰기는 음성이 전제라 그림 없이 음성+뜻+영어로 진행 가능.

## 계획서에 담을 것
1. 단어 출처: `js/lib/words.js` ready()에서 `data/word-plan-2022.js` + 원본 서버 `GET /api/word-plan`(WORD_REQUEST_URL, 3초 제한, 캐시) 수정값을 합쳐 addExtra(origin 'plan')로 더하는 방법. 기본 단어 우선, 영어 중복·파생형 처리, 뜻·이모지 없는 plan 단어, 형식 밖 단어(띄어쓰기·하이픈·대문자 I 등) 처리.
2. 게임별 설계: 카드 뒤집기(한 판 뽑기 — 학기 100개 중 그림·plan 비율, 소리 카드 상한과의 관계, 이모지 없는 경우), 듣고 쓰기(그림 없는 단어 진행, 함정 단어 poolKeys·LISTEN_SOUNDALIKE·WORD_CONFUSABLE, 기능어 a/the 같은 단어 제외 여부), 스피드 퀴즈(뜻 보기, 함정 clash), 보석 게임(학기별 단계 추가 방식, 3~8글자, levels.js 저장본 합치기 규칙).
3. 기록·대시보드 영향(놓친 단어 규칙 ^[a-z ,]*$, 학기 키), 성능(단어 수 증가), 교사가 "게임 단어만 / 계획 포함" 전환을 둘지.
4. 사용자에게 물을 결정 목록(추천 포함), 작업 순서와 Build/Review 지침 파일 이름(31번부터), 위험.
산출물: `/mnt/project-files/plans/spec-plan-words-games.md`. Write 도구가 없으면 본문 전체를 "=== SPEC START ===" / "=== SPEC END ===" 사이에 돌려준다. 한국어 개조식, 짧고 구체적으로.
