# Build 지침 — 단어 목록(교육과정 799개) + 교사 단어 요청 (범위 변경판)

> 담당: Build 서브에이전트 (opus, 추론 xhigh). 먼저 `CLAUDE.md`, `HANDOFF.md`, 이 지침, `instructions/24-build-teacher-words.md`(이전 Build), `review.md` 맨 위 절, `/mnt/project-files/plans/elementary-basic-words-2022.md`(1~3장)·`.csv`를 읽는다.

## 0. 사용자 결정 (2026-12-04)

- "교사가 그림까지 직접 올리는 기능은 빼고, 단어만 올리도록 해줘. 그래야 그림의 일관성을 유지할 수 있어."
- 앱 한쪽에 **단어 목록(설정)** 화면을 두고 교육과정 초등 권장 단어 799개를 순서대로 모두 보여 준다. 교사는 여기서 추가하고 싶은 단어를 **단어만** 요청한다. 원본 관리자(사용자)가 수시로 모아 학기를 정하고 그림을 만들어 원본 `memory/words.js`·`memory/images/`에 반영한다.
- 3·4학년 70개는 사용자가 이미 교육과정 단어로 검증해 넣었다. 다시 검증하지 않는다.

## 1. 빼는 것 (이전 Build 24번 결과에서 제거)

지금 브랜치에는 24번 Build(교사가 학교 시트에 단어·그림 직접 추가)가 커밋돼 있다. 아래를 **제거**한다. 깃 기록에는 남는다.
- `js/lib/image-shrink.js`, 격자 그림 나누기, 그림 올리기·줄이기·PNG 내려받기, 단어 추가·고치기·숨기기·지우기 UI.
- 서버의 `단어` 탭 관련 API(`/api/words`, `/api/word-images`, `/api/words/list|save|delete`)와 관련 상수·검사·캐시·환경 변수(`MAX_WORDS` 등).
- `docs/단어_요청_처리_안내.md`의 구글 폼 내용 → 3절 D에 맞게 새로 쓴다.
- `SHARE.md`·`설정_안내.md`·`AI_STUDIO_PROMPT.md`의 직접 추가·그림 관련 문구 → 새 흐름으로 고친다.
- 제거 후 기존 기능(기록 API, 대시보드, 학생 로그인)은 main과 같게 동작해야 한다.

## 2. 하지 말 것

- `js/lib/words.js`(5·6학년 작업 PR #3에서 만듦, 아직 병합 전)를 만들거나 고치지 않는다. 게임 폴더(`memory/` `listen/` `speed/` `jewel/`)를 고치지 않는다.
- 실제 기록 서버(`https://fun-english-record-server.ai.studio`)에 요청을 보내지 않는다. 시험은 `MEMORY_STORE=1 TEACHER_CODE=test-code`.
- 깃 커밋·푸시 금지.

## 3. 만들 것

### A. 교육과정 단어 데이터
- `data/basic-words-2022.js` (새, 일반 스크립트): `window.BASIC_WORDS_2022 = [["a","an"], ["about",""], ...]` — CSV(`/mnt/project-files/plans/elementary-basic-words-2022.csv`) 순서 그대로 799개, 표제어의 `*` 표시는 떼고 원문 표기는 유지(예: 대문자·하이픈·띄어쓰기). 맨 위 주석에 출처(2022 개정 영어과 교육과정 [별표] 기본 어휘 중 초등 권장 `*` 단어, `elementary-basic-words-2022.md` 1장 링크)와 "학년 구분 없음"을 적는다. 생성 스크립트를 쓰면 저장소 밖에 둔다.

### B. 단어 목록 화면 `#/words` (교사만, 기존 경로 재사용)
- 대시보드 버튼 이름은 **단어 목록**. 화면 제목 "단어 목록 · 교육과정 권장 단어 799개".
- 데이터 합치기: 
  - 게임 배정·뜻·그림: `window.FunEngWords`가 있으면 `sets()`/`list(key)`/`hasImage(en)`을 쓰고, 없으면 이 화면에서 `memory/words.js`와 `listen/images.js`를 동적으로 불러와 `window.WORDS`·`window.LISTEN_IMAGES`로 계산한다(PR #3 병합 뒤에는 자동으로 5·6학년 80개도 보이게).
  - 각 행: 번호, 영어(원문 표기, 관련형은 작게), **배정 학기**(예 `3-1`, 없으면 `미배정`), 뜻(배정된 단어만), **그림 있음/없음**, 선택 체크(미배정 단어만).
  - 게임에는 있지만 799개에 없는 단어(예: 5·6학년 일부)는 목록 아래 "교육과정 목록 밖 게임 단어" 절에 따로 보여 준다(영어 비교는 소문자, `*`·관련형 무시).
- 보기: 학년 묶음 탭 **전체 / 3·4학년 배정 / 5·6학년 배정 / 미배정**, 첫 글자(A~Z) 바로가기, 검색, 요약(전체 799 · 배정 n · 그림 있음 n · 미배정 n).
- 799행이므로 가볍게: 한 번에 그리되 DOM 최소화(표 하나), 검색은 입력 지연 150ms.
- 디자인은 Clay 파스텔, 기존 대시보드 부품 재사용. 430px에서 가로 넘침 없음. 모든 글자는 `html` 태그 함수로.

### C. 단어 요청 보내기
- 화면 아래(휴대폰에선 하단 고정 막대): "선택한 단어 n개" + **직접 적기** 칸(목록에 없는 단어, 쉼표로 여러 개) + 메모(선택, 예: 교과서 단원, 60자) + **요청 보내기**.
- 보내는 곳: `config.js` 새 값 `WORD_REQUEST_URL` = **원본 기록 서버 주소**(기본값 `"https://fun-english-record-server.ai.studio"`). 복제한 학교도 이 값을 그대로 두면 원본으로 요청이 간다. 비우면 요청 막대를 숨기고 "요청 기능이 꺼져 있어요"만 보인다. 주석: "단어 요청을 받는 원본 서버 주소입니다. 바꾸지 마세요(학생 기록은 보내지 않습니다)."
  - `RECORD_SITE` 잠금은 학생 기록용이므로 단어 요청에는 적용하지 않는다. 체험 모드에서도 요청은 보낼 수 있다.
- 요청 본문: `{ words:["penguin","..."], note:"", site: location.host+pathname }` (학생 정보·교사 코드 없음). `Content-Type: text/plain` JSON(사전 요청 없는 단순 요청).
- 성공하면 "요청을 보냈어요. 원본 관리자가 모아서 그림과 함께 넣어요(반영되면 원본 사이트에 나타나요)." 실패 메시지: 연결 끊김·너무 많음·잘못된 단어.
- 같은 기기에서 이미 보낸 단어는 localStorage(`funeng.requested`)로 "요청함" 표시(이중 전송 방지, 저장 실패해도 동작).

### D. 서버 (`server/aistudio/server.js`)
- `POST /api/word-requests` (교사 코드 없음, 누구나): 
  - 검사: words 1~20개, 각 `^[a-z][a-z' -]{0,23}$`(소문자로 바꾼 뒤, 앞뒤 공백 제거), 중복 제거; note 0~60자 `< >` 거절; site 0~100자 `^[a-z0-9.\-/:_~%]*$`(소문자). 짧은 금지어 목록(이전 Build에 있던 것 재사용 가능) 걸리면 `BAD_WORD`.
  - 제한: IP당 분당 10번, 서버 전체 하루 500단어, 본문 4KB. 같은 site+단어는 하루 1번만 기록(나머지는 ok:true, duplicate).
  - 저장: 시트 탭 `요청`(없으면 생성), 열 = 요청때(한국 시간) | 단어 | 교육과정(`권장`/`밖`, 서버에 799개 목록을 넣지 말고 요청 쪽이 보낸 값 대신 서버는 판단 안 함 → 이 열은 빼도 됨, Build가 판단) | 메모 | 사이트 | 처리(빈칸, 관리자가 `반영`/`보류` 적음). 단어마다 한 줄. 쓰기는 기존 쓰기 줄(1.1초 간격)로.
- `POST /api/word-requests/list` (본문 `{code}`, 교사 코드 + 기존 잠금): 요청 모아 보기 — 단어별 `{ word, count, sites, first, last, done }`, 많이 요청한 순.
- `/api/health`의 `features`는 `['word-requests']`.
- `MEMORY_STORE=1`에서도 동작.

### E. 관리자 보기 (원본 사이트에서만 의미)
- 단어 목록 화면 위쪽에 **받은 요청 보기** 접힘 칸: 교사 세션의 코드로 `WORD_REQUEST_URL`의 `/api/word-requests/list`를 부른다. 401이면 "원본 관리자만 볼 수 있어요"로 조용히 숨긴다(복제 학교 교사 코드는 원본에서 틀리므로). 목록: 단어, 요청 수, 학교 수, 마지막 요청, 처리.
  - 교사 코드는 POST 본문으로만.

### F. 문서
- `docs/단어_요청_처리_안내.md`(관리자용, 새로 씀): 요청이 모이는 곳(시트 `요청` 탭), 처리 순서(학기 정하기 → 뜻·이모지 → 그림 만들기: 5·6학년 작업의 격자 그림 방법 `/mnt/project-files/images-grade56/` 참고, 200×200 흰 바탕 PNG 60KB 이하, 소문자 `영어.png` → `memory/words.js`·`listen/images.js`·`memory/images/` → 커밋 → `처리` 열에 반영), 서버 재배포 필요(원본 서버만 1번).
- `SHARE.md`: 9장 단어 바꾸기에 "단어 목록에서 원본에 요청하기"(복제 학교는 서버 재배포 필요 없음), 11장 업데이트 때 `WORD_REQUEST_URL`은 그대로 두기. 이전 Build가 넣은 직접 추가·그림 규칙 문구는 정리.
- `설정_안내.md`·`AI_STUDIO_PROMPT.md`: 새 경로 2개, `요청` 탭. "단어 요청은 원본 서버만 받으면 되므로 복제 학교는 다시 배포하지 않아도 된다"를 적는다.

## 4. 수정 범위
`config.js`, `data/basic-words-2022.js`(새), `index.html`(필요한 script/link), `js/routes.js`, `js/screens/dashboard.js`(버튼), `js/screens/words.js`, `js/services/index.js`, `js/services/sheet/words.js`, `css/screens/words.css`, `js/lib/image-shrink.js`(삭제), `server/aistudio/server.js`·`설정_안내.md`·`AI_STUDIO_PROMPT.md`, `SHARE.md`, `docs/단어_요청_처리_안내.md`, `review.md`(손대지 않음 — Review가 씀).

## 5. 자체 확인
- `node --check`, 메모리 서버 curl(정상·잘못된 단어·21개·금지어·분당 11번·같은 site 중복·list 401/200), Playwright로 교사 로그인 → 단어 목록(799행, 탭·검색·A~Z) → 미배정 3개 + 직접 1개 요청 → "요청함" 표시 → 받은 요청 보기(메모리 서버를 WORD_REQUEST_URL로 가로채기). config.js 파일 자체는 바꾼 뒤 원래대로(기본값 포함) 두고, 시험은 요청 가로채기로.
- 430·1280px, 콘솔 오류 0, 실제 서버 요청 0. 바꾼 파일·시험 결과·남은 문제를 보고.
