# 36. Build 지침 — 교육과정 권장 단어 그림 204개 넣기

> 단계: Build. 근거: 2026-12-04 사용자 요청 "이미지 모두 만들어서 업로드한 파일 확인해서 앱에 넣어줘"(프롬프트 `/mnt/project-files/images-all/chatgpt-prompts-all.md` 장 1~34).
> 담당: Build 서브에이전트. Review는 별도 에이전트가 `instructions/37-review-images-all.md`로 한다.

## 1. 재료 (이미 준비됨, 고치지 말 것)

- 잘라 둔 그림 204개: `/mnt/project-files/images-all/png/<영어>.png` (200×200 흰 바탕 RGB PNG, 60KB 이하)
- 학기별 단어 목록(계획 배정 기준): `/mnt/project-files/images-all/words-by-semester.txt`
- 확인용 한눈 보기: `/mnt/project-files/images-all/contact-sheet-1.png`, `-2.png`

## 2. 해야 할 일

1. 그림 204개를 `memory/images/`에 그대로 복사한다. 이미 있는 파일과 이름이 겹치면 덮어쓰지 말고 멈춰 보고한다(겹치는 것은 없어야 정상).
2. `listen/images.js`의 `window.LISTEN_IMAGES` 끝에 204개를 더한다.
   - 기존 150개와 순서·주석은 그대로 둔다.
   - 학기별 주석 한 줄 + 단어 줄(한 줄 10개 안팎)로, `words-by-semester.txt` 순서 그대로. 주석 예: `// 계획 3-1 (24개 — 교육과정 권장 단어, ChatGPT 같은 화풍, 2026-12-04)`
   - 맨 위 설명 주석의 개수(150개)를 354개(기본 게임 단어 150 + 교육과정 권장 단어 204)로 고친다. 학기 배정은 원본 관리자가 바꿀 수 있으므로 "계획 배정 기준"이라고 적는다.
   - 중복 단어가 없어야 한다(전체 354개 모두 다름).
3. 문서의 그림 개수 표기를 고친다: `HANDOFF.md`(그림 150개 → 354개 설명), `memory/README.md`·`listen/README.md`에 그림 개수가 적혀 있으면 같이.

## 3. 범위와 금지

- 수정 가능: `memory/images/`(파일 추가만), `listen/images.js`, `HANDOFF.md`, `memory/README.md`, `listen/README.md`(있으면).
- 바꾸지 않음: 그 밖의 모든 코드(`js/`, `memory/index.html`, `listen/listen.js`, `speed/`, `jewel/`, `data/`, `server/`, `config.js`), `spec.md`, `instructions/`, `/mnt/project-files/`.
- 실제 기록 서버 요청 금지(Playwright에서 막기), 비밀값 금지, 커밋·푸시 금지.

## 4. 스스로 확인할 것

- `node`로 `listen/images.js`를 읽어 354개, 중복 0, 모든 단어에 `memory/images/<단어>.png` 파일이 있음.
- 204개 단어가 모두 `data/word-plan-2022.js`의 키이고, 학기가 주석과 같음.
- Playwright(로컬 정적 서버, 기록 서버 요청 차단)로 계획 단어가 게임에 나오는 설정(config `GAME_WORDS` 기본값)에서:
  - 듣고 쓰기·스피드 퀴즈·카드 뒤집기를 3-1, 4-1, 5-2, 6-1에서 한 판씩 시작해 새 그림이 실제로 뜨는지(이미지 404 0, JS 오류 0)
  - 교사 단어 목록(#/words)에서 "그림 있음" 수가 늘었는지
- 기록 값(보내는 내용) 모양이 바뀌지 않음.

Playwright: `NODE_PATH=/opt/node22/lib/node_modules` 또는 전역 `require('playwright')`. 임시 파일은 `/tmp/build36/`.

## 5. 보고

- 바뀐 파일과 요약, 확인 결과(숫자), 못 한 것, Review가 볼 곳. 한국어 개조식.
