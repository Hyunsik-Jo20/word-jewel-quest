# 14. Build 지침 — 1단계: 공통 단어 한 겹 + 학년 묶음 화면 틀

> 단계: Build (1단계). 근거: 승인된 `spec.md` 17장 (2026-12-04, 17.9 추천안 9개 그대로 승인)
> 담당: Build 서브에이전트 (opus, 추론 강도 엑스트라). Review는 별도 에이전트가 `instructions/15-review-words-layer.md`로 한다.

## 1. 목표

`spec.md` 17.8 "1단계"를 구현한다. 5·6학년 단어는 아직 넣지 않는다(2단계). 이 단계가 끝나면:
- 학기 목록이 고정된 4곳(memory·listen·speed의 `SEMS`, 대시보드 `MEMORY_SEMS`)이 사라지고, 모두 새 공통 단어 한 겹 `js/lib/words.js`(`window.FunEngWords`)에서 읽는다.
- 3·4학년 화면은 대비를 고친 글자색과 처음 열리는 학기 추천 말고는 지금과 같다(묶음이 하나뿐이라 학년 묶음 단추는 숨는다).
- 듣고 쓰기·스피드 퀴즈는 학생별 마지막 학기를 기억한다.

## 2. 먼저 읽을 것

- `CLAUDE.md`, `spec.md` 17장 전체(특히 17.1 표, 17.2, 17.3, 17.6, 17.7, 17.8 1단계), `design/DESIGN.md`, `css/clay-theme.css`
- 교사 단어 계획의 약속: `/mnt/project-files/plans/spec-teacher-words.md` 10장과 약속 3(한 겹 함수 모양), 9.5, 11.2 (읽기만)

## 3. 해야 할 일

1. **`js/lib/words.js` 새로 만들기** (일반 `<script>`, ES 모듈 아님, 전역 `window.FunEngWords`)
   - spec-teacher-words 약속 3의 함수 모양을 그대로 만들고, spec 17.2의 덧붙임(`sets()` 항목의 `band` 칸과 `opt.band`, `bands()`, `bandOf()`, `suggestSet()`, `poolKeys()`, `SET_META` 8색)을 넣는다.
   - 이 단계에서는 "기본 단어·학기 목록·기본 그림만": `ready()`는 바로 끝나는 Promise, `loadImages()`는 아무것도 하지 않는 Promise, `status()`는 `{ teacherWords: 0, from: 'none' }`.
   - **나중에 교사 단어를 합칠 자리**를 남긴다: 내부 `addExtra(words)`(또는 같은 역할의 내부 함수)와 주석. 교사 단어 스레드가 다음에 이 자리에 서버 단어 합치기를 얹는다. 기본 단어가 이긴다(약속 4), 영어 단어는 전체에서 하나(약속 8).
   - `window.WORDS`·`window.LISTEN_IMAGES`가 없을 때도 오류 없이 빈 목록으로 동작.
2. **게임·대시보드 연결**: spec 17.1 표의 "바꾸는 방법" 열대로 `memory/index.html`, `listen/index.html`·`listen.js`·`listen.css`, `speed/index.html`·`speed.js`·`speed.css`, `js/services/sheet/data.js`, 포털 `index.html`(스크립트 순서 17.2)을 고친다. 시작 코드는 `await FunEngWords.ready()` 뒤에 학기 단추·단어 목록을 만든다.
3. **학년 묶음 단추(B안, 17.3)**: 세 게임에 `.bandtabs`·`.bandtab`, `role="group"`, `aria-pressed`, "내 학년" 배지. `bands()`가 하나면 숨김. 학년은 `FunEngRecords.parseStudent(nick).grade`.
4. **처음 열리는 학기(17.3)**: 학생별 마지막 학기 `db.players[NICK].sem` → 옛 `db.sem`(같은 묶음일 때) → `suggestSet(학년, 오늘)`. 카드 뒤집기는 단어 목록 창·순위 창 기본 학기를 추천 학기로.
5. **학기 색(17.3 표)**: `.t-*` class를 `css/clay-theme.css` 한 곳으로 모으고 세 파일에서 지운다. `--sky`, `--lime` 토큰과 `.t-peach`, `.t-sky`, `.t-lavender`, `.t-lime` 추가. 4-1·4-2 글자색을 남색으로 고쳐 대비를 맞춘다. `design/DESIGN.md` 색 표에 `--sky`·`--lime`과 학기 색 표를 더한다.
6. **듣고 쓰기 오답 후보 범위**: 17.4의 `poolKeys()` 규칙은 이 단계에서 함수만 만들어 두고, 실제 적용은 2단계에서 해도 된다(3·4학년만 있는 지금은 결과가 같음). 적용했다면 그렇다고 보고한다.
7. **spec 4장 파일 구조**에 `js/lib/words.js` 한 줄을 더한다.

## 4. 범위와 금지

- 수정 가능: 위에 적은 파일, `js/lib/words.js`(새 파일), `spec.md`(4장 한 줄만), `design/DESIGN.md`(색 표만).
- 바꾸지 않음: `memory/words.js`(5·6학년 단어는 2단계), `listen/images.js`, `listen/similar.js`, `speed/quiz.js`, `jewel/` 전체, `server/` 전체, `config.js`, `CLAUDE.md`, `instructions/`, `/mnt/project-files/`.
- 실제 기록 서버로 요청을 보내지 않는다. 비밀값을 어디에도 적지 않는다.
- git 커밋·푸시를 하지 않는다(Embed 단계에서 따로 한다).

## 5. 스스로 확인할 것

- Playwright(설치되어 있음, `require('playwright')`, `chromium.launch()`)로 정적 서버(`python3 -m http.server`)를 띄워 4게임과 포털 대시보드(체험 모드)를 열고 콘솔 오류 0, 화면 폭 360·1024px 확인.
- 학기 단추 4개·단어·그림·기록 값(sem·level)이 이전과 같은지.
- 시험용으로만(커밋하지 않는 임시 페이지나 콘솔에서) 가짜 `"5-1"` 묶음을 넣어 묶음 단추가 나타나는지, `?nick=5-1-01`에서 5·6학년 묶음이 먼저 열리는지 확인.

## 6. 끝나면 보고할 것

- 바뀐 파일 목록과 각 변경 요약, `FunEngWords` 공개 함수 목록과 `addExtra` 자리 설명, 확인한 것과 못 한 것, Review가 특히 볼 곳.
