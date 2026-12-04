# Build 지침 — 교사 단어·그림 추가 (1단계 요청 창구 + 3단계 서버 API·교사 화면·격자 그림 나누기)

> 담당: Build 서브에이전트 (opus, 추론 xhigh). 근거: `/mnt/project-files/plans/spec-teacher-words.md`(이하 spec) — 3·4·5·6·11장, 13장 1·3단계.
> 먼저 읽을 것: `CLAUDE.md`, `HANDOFF.md`, spec 전체, `server/aistudio/server.js`, `js/lib/records.js`, `js/routes.js`, `js/screens/dashboard.js`·`teacher-login.js`, `js/services/sheet/*.js`, `js/ui/parts.js`, `js/lib/html.js`, `design/DESIGN.md`, `css/clay-theme.css`, `SHARE.md`, `server/aistudio/설정_안내.md`·`AI_STUDIO_PROMPT.md`, `memory/images/그림_넣는_방법.txt`.
> 사용자 결정(2026-12-04): 방식 = A(학교 시트 `단어` 탭에 바로 추가) + B-1(원본 구글 폼 요청). spec 14장 세부 항목은 모두 **추천안**대로.

## 0. 하지 말 것 (다른 작업과 충돌 방지)

- **`js/lib/words.js`(공통 단어 한 겹 FunEngWords)는 만들지 않는다.** 5·6학년 확장 작업이 동시에 만든다.
- **게임 파일은 고치지 않는다**: `memory/`, `listen/`, `speed/`, `jewel/` 전부, `js/services/sheet/data.js`의 `MEMORY_SEMS`. (게임 연결은 다음 단계)
- 기록(`기록` 탭) 열·`/api/record`·`/api/records` 동작은 바꾸지 않는다.
- 실제 기록 서버(`config.js`의 RECORD_URL)에 요청을 보내지 않는다. 시험은 `MEMORY_STORE=1 TEACHER_CODE=test-code node server.js`와 로컬 정적 서버로.
- 깃 커밋·푸시 금지(Embed 단계에서 따로 함).

## 1. 할 일

### A. 요청 창구 (spec 13장 1단계)
- `config.js`에 `WORD_REQUEST_URL: ""` 추가(초등 교사용 한국어 주석: 원본에 단어를 제안하는 구글 폼 주소, 비우면 버튼 숨김). 원본 값은 사용자가 폼을 만든 뒤 넣으므로 빈 값으로 둔다.
- `SHARE.md` 9장(단어 바꾸기)에 "우리 반 단어 화면에서 추가하기"와 "원본에 제안하기", 그림 규칙(spec 5.1)을 짧게 더하고, 11장(업데이트)에 덮어써도 되는 파일/덮어쓰지 않는 것(spec 7장)을 적는다.
- `docs/단어_요청_처리_안내.md`(관리자용) 새 파일: 구글 폼 만드는 법(문항 목록 spec 13장 1단계·5.2), 응답 시트 `처리` 열, 그림을 PNG 200×200(흰 바탕, 60KB 이하, 소문자 `영어.png`)로 바꿔 `memory/images/영어.png`·`memory/words.js`·`listen/images.js`에 넣는 순서, 거절 파일 지우기, "커밋 전에 검토"(깃 기록에 남음).

### B. 서버 단어 API (spec 3.2, 6장, 11.1)
- `server/aistudio/server.js`에 spec 11.1 표의 API 6개를 더한다. 시트 탭 `단어`(열 A~J, spec 3.2)는 처음 쓸 때 스스로 만든다. `MEMORY_STORE=1`에서도 메모리로 동작.
- 교사 코드는 **POST 본문**으로 받고 기존 `badCodes` 잠금을 같이 쓴다. 상수 비교는 기존 `sameCode`.
- 검사: 영어 `^[a-z]{2,12}$`, 학기 `^[1-6]-[12]$`, 뜻 0~10자(새 단어는 1자 이상), 그림 또는 이모지 중 하나 필수(그림만 더하기 줄은 예외 처리 spec 9.1), 그림 data URL 형식·45,000자·첫 바이트 검사(spec 4장), 그림 있으면 출처 필수 60자, `< >` 거절, 짧은 금지어 목록. 영어 단어 중복(추가 단어끼리) 거절 `DUPLICATE`, 200줄 `FULL`, 학기당 30개.
  - 기본 단어(memory/words.js)와 겹치는지는 서버가 알 수 없으므로 화면에서 경고하고, 서버는 받는다(그림만 더하기 용도).
- 쓰기는 기존 쓰기 줄(1.1초 간격)과 같은 줄을 거친다. 읽기는 메모리 캐시, 저장·지우기 때 갱신.
- `GET /api/word-images`만 `Cache-Control: public, max-age=31536000, immutable`(기존 no-store 덮어쓰기). 버전은 그림 글자 sha1 앞 8자.
- 단어 API 요청 본문 64KB, IP당 분당 20번(저장·지우기), 환경 변수로 바꿀 수 있게(`MAX_WORDS` 등).
- `/api/health`에 `features:['words']`.
- `설정_안내.md`에 "단어 추가를 쓰려면 새 server.js로 다시 배포하기" 절, `AI_STUDIO_PROMPT.md`에 새 경로 확인 목록.

### C. 교사 화면 "우리 반 단어" `#/words` (spec 11.3)
- `js/routes.js`에 `{ path: '/words', screen: words, role: 'teacher' }`, 대시보드 위쪽에 **단어 관리** 버튼.
- 새 파일: `js/screens/words.js`, `js/services/sheet/words.js`(API 호출, 교사 코드는 세션에서), `js/lib/image-shrink.js`(순수 함수), `css/screens/words.css`(index.html에 link).
- 학기 목록: `window.FunEngWords?.sets?.()`가 있으면 그것을, 없으면 `memory/words.js`를 이 화면에서만 동적으로 불러와(`<script>` 추가) `window.WORDS`의 키로 만든다. 기본 단어 목록도 같은 방식(`FunEngWords.list(key)` 있으면 우선).
- 목록·추가·고치기·숨기기·지우기·그림만 더하기, 발음 들어 보기(speechSynthesis en-US), 출처·확인 체크 2개, 기본 단어와 겹침 경고, 소리 같은 단어 안내, 원본에 제안하기 링크(`WORD_REQUEST_URL` 비면 숨김).
- 상태 안내: 체험 모드/사이트 잠금 → 기본 단어만 보이고 "기록 서버를 연결하면…", 서버에 `features` 없음 → 재배포 안내.
- 그림 줄이기: spec 4장을 따르되 크기는 **200×200**(D절 규칙 맞춤): 200px contain, 흰 바탕 불투명, WebP 0.85 → 0.7 → 0.55 → 160px 단계적 축소, Safari는 JPEG 대체, svg·heic 거절, 10MB 상한, 미리 보기와 크기 표시.

### D. 격자 그림 나누기 (사용자 요청, 2026-12-04 · 코디네이터 규칙 맞춤 반영)
- ChatGPT 등으로 한 장에 여러 그림(기본 **3열×2행**, ChatGPT 가로 1536×1024)을 만든 뒤 잘라 쓰는 기능. "우리 반 단어" 화면에 **격자 그림 나누기** 버튼.
- 격자 선택지: **3×2(기본)**, 2×3, 2×2, 3×3 (열×행).
- 칸 나누기: 먼저 **흰 여백 줄**(가로·세로로 거의 흰 띠)을 찾아 칸 경계를 정하고, 못 찾으면 똑같이 나눈다.
- 칸마다: 테두리 안쪽 4% 잘라 경계선 제거 → 거의 흰색(예: RGB 각 240 이상) 여백 자동 다듬기 → 그림 부분만 잘라 **정사각형 가운데에 여백 8%**로 둠 → **200×200**, 바탕 **흰색 불투명**(투명 아님) → 위 그림 줄이기 규칙 통과(WebP, Safari는 JPEG) → 칸 미리 보기 그리드. 순서는 왼쪽 위부터 가로로 1, 2, 3…
- (선택) 원본 저장소용 내려받기를 넣는다면 PNG, 소문자 `영어.png`, 60KB 이하.
- 그림 크기 규칙 변경(C절 그림 줄이기에도 적용): 256px 대신 **200×200**(기존 그림 70장과 같음). 줄이기 단계는 200 → 160. 45,000자 상한은 그대로.
- 칸마다 단어 연결: 영어 입력(또는 그림 없는 기본 단어 고르기), 뜻·이모지, 빈 칸은 건너뛰기 체크. 출처·확인 체크는 한 번만 입력해 모든 칸에 적용. **모두 저장**은 한 칸씩 차례로 저장 API 호출(실패 칸 표시).
- 자르기 함수는 `js/lib/image-shrink.js`에 순수 함수로(`splitGrid(img, cols, rows, opts)`), 다른 작업(원본 80개 그림 자르기)과 같은 규칙을 쓰므로 주석에 규칙을 적는다.

### E. 디자인·접근성
- Clay 파스텔(`css/clay-theme.css`, `design/DESIGN.md`), 기존 `winBar`·버튼 부품 재사용. 430px 폭에서 깨지지 않기. 모든 사용자 글자는 `html` 태그 함수로 이스케이프.

## 2. 수정 범위 (이 밖은 고치지 않는다)
`config.js`, `SHARE.md`, `docs/단어_요청_처리_안내.md`(새), `server/aistudio/server.js`·`설정_안내.md`·`AI_STUDIO_PROMPT.md`, `index.html`(css link만), `js/routes.js`, `js/screens/dashboard.js`(버튼만), `js/screens/words.js`(새), `js/services/sheet/words.js`(새), `js/services/sheet/index.js` 등 서비스 등록에 꼭 필요한 곳, `js/lib/image-shrink.js`(새), `css/screens/words.css`(새), `memory/images/그림_넣는_방법.txt`(안내 한 줄).

## 3. 자체 확인
- `node --check` 모든 수정 JS, `MEMORY_STORE=1`로 서버 띄워 API 정상·오류 경우를 curl로 확인(코드 없음/틀림/10번 잠금, 45,001자 그림, svg data URL, 가짜 형식, 중복, FULL).
- Playwright(설치되어 있음, `require('playwright')`)로 로컬 정적 서버 + 메모리 서버(RECORD_SITE를 비운 임시 config로, 원본 config.js는 원래대로 되돌림)에서 교사 로그인 → 단어 관리 → 추가(그림 포함) → 숨기기 → 지우기, 격자 나누기(테스트용 2×3 그림을 캔버스로 만들어 사용)를 시험하고 콘솔 오류 0.
- 기존 화면(학생 로그인, 게임 선택, 대시보드) 회귀 없음.
- 마지막에 바꾼 파일 목록, 시험 결과, 남은 문제를 보고한다.
