# spec.md — Fun English 웹 UI 골격

> **상태: 승인됨 (2026-11-14).** 사용자가 12장 질문 1–8을 **모두 추천안대로** 승인했다.
> 승인 때 바뀐 점: `.claude/launch.json`은 만들지 않는다. 이 컴퓨터에서는 바탕화면 폴더에서 띄운 로컬 서버가 macOS 개인정보 보호 때문에 파일을 읽지 못하므로, 확인은 Build·Review 지침에 적힌 대로 임시 폴더에 복사해서 띄운다.
> 작성: Plan 서브에이전트 · 2026-11-14
> 근거: `CLAUDE.md`, `design/DESIGN.md`, `design/mockup.html`, 스타일 스킬 `ui-design-foundation`·`ui-style-bold-retro`
> 읽는 순서: 사용자는 1·2·3·12·13장, Build는 전체, Review는 5·7·9·11장을 중심으로 본다.

쉬운 말 풀이 (이 문서에 자주 나오는 말)

- **해시 주소**: 주소 끝에 `#/select`처럼 `#` 뒤에 화면 이름을 붙이는 방식. `#` 뒤는 서버로 가지 않아서 GitHub Pages에서도 새로고침이 안전하다.
- **가짜 데이터**: 학생 이름, 점수처럼 화면을 채우기 위해 지어낸 값. 모두 한 파일에 모아 두고, 나중에 진짜 데이터로 바꾼다.
- **데이터 한 겹(services)**: 화면이 데이터·로그인을 직접 만지지 않고 반드시 거치는 중간 창구. 나중에 백엔드를 붙일 때 이 창구 안쪽만 바꾸면 화면은 그대로 둔다.

---

## 1. 한 줄 요약

승인된 Fun English 시안(화면 5개)을 **GitHub Pages 첫 주소(https://eversunk2-tech.github.io/card-lab1/)에서 바로 열리는 진짜 웹 앱의 뼈대**로 옮기고, 게임 4종의 "곧 열려요" 자리 화면, 한곳에 모은 가짜 데이터, 나중에 어떤 백엔드든 끼울 수 있는 "데이터 한 겹"을 함께 만든다.

---

## 2. 이번 단계 범위

### 2.1 넣을 것

1. 시안 화면 5개를 앱으로 옮기기 — 인트로, 학생 로그인, 교사 로그인, 게임 선택, 교사 대시보드. 모양·토큰·흐름은 시안 그대로.
2. **게임 자리 화면 4종** — 게임 선택에서 START를 누르면 들어가는 화면. 게임 판은 없고 "곧 열려요"와 돌아가기만 둔다. (7.6절, 질문 3)
3. **길을 잃었어요 화면** — 없는 주소로 들어왔을 때 보여 주는 작은 화면. 데이터를 못 불러왔을 때의 오류 화면도 같은 틀로 쓴다. (7.8절)
4. 화면 이동 — 주소마다 화면 하나, 뒤로·앞으로 가기, 새로고침해도 같은 화면, 링크로 바로 열기.
5. 가짜 데이터를 한 파일(`js/services/mock/fixtures.js`)에 모으고, 화면은 데이터 한 겹(`js/services/`)만 거친다.
6. 가짜 로그인 — 진짜 확인은 하지 않는다. 학생은 예시 학생 "김하린", 교사는 예시 선생님 "박지수"로 들어간다. 로그인 상태는 탭을 닫을 때까지만 기억한다. (질문 4)
7. 시안의 화면 상태 전부 — 기본, 올림, 누름, 포커스, 오류(빈 칸 로그인), 로딩(구글 버튼), 빈 상태(기록 없음).
8. 연습 모드·효과음 스위치를 브라우저에 기억 (새로고침해도 유지).
9. 발음 듣기 — 브라우저 음성 합성(`speechSynthesis`, en-US).
10. 반응형(360 / 768 / 1280px), 접근성, 움직임 줄이기.
11. GitHub Pages 배포 준비 — `.nojekyll`, 상대 경로, 탭 아이콘.

### 2.2 뺄 것 (다음 단계)

- 진짜 구글 로그인, 아이디·비밀번호 확인, 진짜 세션 유지
- 데이터베이스·백엔드 선택과 연결, 학습 기록 저장, 교사 대시보드의 진짜 집계
- 게임 4종의 실제 게임 판과 규칙
- 학생 아이디 만들기·관리 화면 (버튼만 두고 "다음 단계에서 만들어요" 안내를 띄운다)
- 단어 그림 카드, 효과음, 배경 음악 같은 에셋 (DESIGN.md대로 `ui-assets-with-gemini` 순서로 목록을 먼저 승인받는다)
- 별, 연속 학습, 오늘의 미션, "첫 도전 별 +5"의 실제 규칙 (지금은 시안의 가짜 숫자만 보여 준다)

### 2.3 다음 단계로 미루는 결정 (지금 묻지 않음)

| 결정 | 언제 |
|---|---|
| 데이터베이스·백엔드 서비스와 구조 | 백엔드 단계 (CLAUDE.md 규칙: 반드시 사용자에게 묻는다) |
| 교사 로그인 방식 (시안의 구글 + 이메일은 임시) | 백엔드 단계 |
| 학생 아이디 형식 (시안의 `hanbit4-07`은 예시) | 학생 아이디 관리 단계 |
| 별·연속 학습·오늘의 미션 규칙, 오늘의 단어 고르는 규칙 | 게임 단계 |
| 게임별 세부 규칙 (판 크기, 문제 수, 제한 시간) | 게임 단계 |
| 인트로의 `CLASS BEST` 표시 여부 (로그인 전이라 어느 반인지 알 수 없음) | 백엔드 단계 |
| 단어 그림 카드·효과음 에셋 목록 | 게임 단계 (`ui-assets-with-gemini`) |

---

## 3. 기술 방식

### 3.1 프런트엔드 방식 — **사용자 승인 필요 (질문 1)**

**추천: 빌드 없는 HTML / CSS / 자바스크립트(ES 모듈)**

- `index.html` 하나 + CSS 파일 몇 개 + 자바스크립트 모듈 파일들. 설치하는 도구(node, npm)도, 빌드 단계도 없다.
- 외부 라이브러리 0개. 글꼴만 Google Fonts에서 불러온다.

이유

1. GitHub Pages가 저장소 파일을 그대로 내보낸다. 지금 설정(main 브랜치 루트)을 바꾸지 않고, 푸시하면 1분 안팎에 반영된다.
2. 승인된 시안이 이미 HTML/CSS/JS라서 모양을 거의 그대로 옮길 수 있다. 시안과 달라질 위험이 가장 적다.
3. 고치는 사람이 파일을 열어 바로 고치고 바로 확인한다. 유지보수할 도구가 없다.
4. 화면 7개, 라이브러리 0개 규모라 빌드 도구의 장점(파일 묶기, 압축)이 작다.
5. 나중에 붙을 백엔드: 화면은 데이터 한 겹(3.3절)만 거치므로 어떤 백엔드든 그 안쪽만 바꾸면 된다. 대부분의 백엔드 서비스는 브라우저에서 바로 불러 쓰는 모듈을 제공한다. 정말 빌드 도구가 필요해지면 ES 모듈 코드를 거의 그대로 Vite로 옮길 수 있다.

단점과 대처

- 파일을 더블클릭해서 열면 동작하지 않는다(ES 모듈 보안 규칙). → 3.7절의 간단한 로컬 서버로 연다.
- 배포 직후 10분쯤 예전 파일이 보일 수 있다(GitHub Pages 캐시). → 강력 새로고침으로 해결. 지금 단계에서는 따로 처리하지 않는다.

대안

| 대안 | 장점 | 단점 |
|---|---|---|
| B. Vite 같은 빌드 도구 + GitHub Actions 자동 배포 | 파일 묶기·압축, 캐시 문제 자동 처리, npm 패키지(백엔드 SDK 등)를 쓰기 쉬움 | node 설치와 `package.json` 관리, Pages 소스를 "GitHub Actions"로 바꿔야 함(지금 설정 변경), 시안(`design/`)도 빌드 결과에 복사해야 함, 고칠 때마다 빌드 |
| C. React·Vue 같은 프레임워크 + Vite | 화면이 아주 많아질 때 정리하기 좋음 | 지금 규모에는 너무 큼. 배울 것·고칠 것이 많아짐 |

### 3.2 라우팅(화면 주소) 방식 — **사용자 승인 필요 (질문 2)**

**추천: 해시 주소** — 예: `https://eversunk2-tech.github.io/card-lab1/#/select`

이유

1. GitHub Pages에는 "없는 경로를 `index.html`로 돌려주는" 설정이 없다. 일반 주소(`/card-lab1/select`)는 새로고침하면 404가 난다.
2. `#` 뒤는 서버로 가지 않으므로 어떤 화면에서 새로고침·즐겨찾기·링크 공유를 해도 항상 `index.html`이 열리고, 앱이 주소를 보고 화면을 고른다.
3. 시안에서 같은 방식이 실제 Pages 주소에서 잘 동작하는 것을 이미 확인했다.
4. 단점은 주소에 `#`이 보이는 것뿐이다. 검색 노출용 사이트가 아니므로 문제 없다.

대안

| 대안 | 장점 | 단점 |
|---|---|---|
| B. 화면마다 HTML 파일 (`select.html`, `dashboard.html` …) | 새로고침 안전, 주소에 `#` 없음 | 머리 부분·그림 모음을 파일마다 반복, 화면 이동마다 전체를 다시 불러와 글꼴이 깜빡임, 게임 자리 화면이 파일 4개 |
| C. 일반 주소 + `404.html` 우회 | 주소가 깔끔함 | 첫 접속이 404를 거치는 꼼수라 불안정. 비추천 |

### 3.3 데이터·로그인은 "한 겹"을 거친다 (설계 원칙, 확정)

```
화면 (js/screens, js/ui)
   │  import는 js/services/index.js 한 곳에서만
   ▼
js/services/index.js  ──→  mock/      (지금: 가짜 데이터·가짜 로그인)
                      └─→  <백엔드>/  (나중: 같은 함수 이름, 같은 입력·출력 모양)
```

규칙

1. 화면 코드는 `js/services/index.js`에서 `auth`, `data`, `prefs` 세 가지만 가져온다. `mock/` 폴더를 직접 가져오지 않는다.
2. 화면 코드는 `localStorage`, `sessionStorage`, `fetch`를 직접 쓰지 않는다. 저장·통신은 모두 services 안에서만.
3. `auth`와 `data`의 모든 함수는 **Promise를 돌려준다**(가짜도). 나중에 네트워크로 바뀌어도 화면 코드는 그대로다.
4. 돌려주는 값은 "날것"이다: 숫자, ISO 시각 문자열, id. `"1분 42초"`, `"오늘 09:12"` 같은 글자 모양은 화면 쪽 `js/lib/format.js`가 만든다.
5. 돌려줄 때는 깊은 복사(`structuredClone`)를 해서, 화면이 값을 고쳐도 가짜 데이터 원본은 바뀌지 않게 한다.
6. 로그인 결과는 `{ ok: true, user, notice? }` 또는 `{ ok: false, code }` 모양이다. `notice`는 가짜 로그인만 채우는 안내 문장이다(예: "체험 화면이라 예시 학생 ‘김하린’으로 들어가요."). 진짜 백엔드는 비워 둔다.
7. 백엔드를 붙일 때는 `js/services/<백엔드이름>/`을 만들어 같은 함수를 구현하고, `js/services/index.js`의 내보내기 한 줄만 바꾼다.

### 3.4 비밀값 (공개 저장소)

이번 단계에는 비밀값을 넣을 자리를 만들지 않는다. 나중에도 **브라우저로 보내는 코드는 누구나 볼 수 있으므로 프런트엔드에는 "공개돼도 되는 값"(공개용 클라이언트 ID 등)만 두고, 진짜 비밀값은 백엔드 서비스 콘솔·서버 환경 변수·GitHub Secrets에만 둔다. 내 컴퓨터용 설정 파일(`.env*`, `*.local.*`)은 `.gitignore`로 저장소에서 뺀다.**

또, 공개 저장소이므로 가짜 데이터에는 **실제 학생·교사 이름을 절대 넣지 않는다.**

### 3.5 배포 (GitHub Pages)

- 저장소 `eversunk2-tech/card-lab1`, `main` 브랜치 루트를 그대로 내보낸다. 설정 변경 없음.
- 루트에 `index.html`이 생기면 첫 주소(`/card-lab1/`)에 README 대신 앱이 열린다.
- 빈 파일 `.nojekyll`을 둔다 → Jekyll 변환 없이 파일을 그대로 내보낸다(배포가 빠르고 예측 가능). 시안 `/card-lab1/design/mockup.html`은 그대로 열린다.
- 모든 경로는 **상대 경로**(`css/…`, `js/…`, `assets/…`)로 쓴다. `/`로 시작하는 경로는 `/card-lab1/` 아래에서 깨지므로 쓰지 않는다.

### 3.6 지원 브라우저

교실에서 쓰는 기기를 기준으로 한다: 크롬북·윈도 PC의 Chrome / Edge / 웨일, 아이패드 Safari(iPadOS 16 이상), 안드로이드 태블릿 삼성 인터넷·Chrome. 각 최신 2개 버전.

### 3.7 내 컴퓨터에서 보기

프로젝트 폴더에서 `python3 -m http.server 8000` 실행 → 브라우저에서 `http://localhost:8000/` 열기. (이 컴퓨터에서는 바탕화면 폴더 제한 때문에 임시 폴더에 복사한 뒤 띄운다. `.claude/launch.json`은 만들지 않는다.)

---

## 4. 파일 구조

`★` = 이번에 새로 만드는 것. 나머지는 손대지 않는다.

```
/  (저장소 루트 = https://eversunk2-tech.github.io/card-lab1/)
├── index.html                ★ 앱의 유일한 HTML. 글꼴·CSS 연결, SVG 그림 모음(인라인), 건너뛰기 링크, #app, 토스트 자리, js/app.js
├── .nojekyll                 ★ 빈 파일. Pages가 Jekyll 변환 없이 파일을 그대로 내보내게 함
├── .gitignore                ★ .env, .env.*, *.local.*, .DS_Store 를 저장소에서 뺌
├── README.md                   (3줄 추가) 앱 주소, 시안 주소, 내 컴퓨터에서 보는 법
├── assets/
│   └── favicon.svg           ★ 탭 아이콘. 노란 네모 + 3px 검정 테두리 + 오른쪽 아래 하드 섀도 + 검정 "F"(굵은 고딕)
├── css/
│   ├── tokens.css            ★ DESIGN.md 토큰 → CSS 변수 (색, 글꼴, 그림자, 모서리, 간격, 글자 크기, 움직임)
│   ├── base.css              ★ 초기화, 본문 글자, 포커스, sr-only, 건너뛰기 링크, .screen 틀, 움직임 줄이기
│   ├── components.css        ★ 공통 부품: 아이콘, 망점, 창, 버튼, 스티커, 입력 칸, 알림, 스위치, 칩, 아바타, 막대, 단계 목록, 게임 색 테마, 토스트
│   ├── bars.css              ★ 상단 바 3종(topbar, subbar, hud)과 로고·모드 태그·플레이어 표시
│   └── screens/
│       ├── intro.css         ★ 인트로 (검은 띠, 포스터, 미리보기 창, 오늘의 단어 띠)
│       ├── login.css         ★ 학생·교사 로그인 공통 (마스코트, 말풍선, 폼, 메모 카드)
│       ├── select.css        ★ 게임 선택 (카트리지, READY.EXE)
│       ├── play.css          ★ 게임 자리 화면
│       ├── dashboard.css     ★ 교사 대시보드
│       └── lost.css          ★ 길을 잃었어요 / 오류 화면
├── js/
│   ├── app.js                ★ 시작점. 라우터 시작, 토스트·발음 듣기 공통 연결, iOS 누름 표시 보정
│   ├── router.js             ★ 해시 주소 해석, 화면 바꾸기, 로그인 확인, 제목·스크롤·포커스 처리
│   ├── routes.js             ★ 주소 목록 (주소 ↔ 화면 모듈 ↔ 필요한 로그인)
│   ├── content/
│   │   └── games.js          ★ 게임 4종 고정 정보 (번호, 라벨, 이름, 색, 그림, 설명, 놀이 방법, 기록 종류)
│   ├── services/             ★ 데이터 한 겹. 화면은 index.js만 부른다
│   │   ├── index.js          ★ 입구. 지금은 mock을 내보냄 (백엔드 붙일 때 이 파일만 바꿈)
│   │   ├── prefs.js          ★ 연습 모드·효과음 설정 (localStorage, 실패해도 동작)
│   │   └── mock/
│   │       ├── fixtures.js   ★ 가짜 데이터 전부 (반, 교사, 학생 24명, 주간 기록, 게임 기록, 단어 20개, 자주 틀린 단어)
│   │       ├── auth.js       ★ 가짜 로그인 (sessionStorage에 역할과 id만)
│   │       └── data.js       ★ 가짜 데이터 읽기 함수 (fixtures → 화면이 받을 모양, 집계 계산)
│   ├── screens/
│   │   ├── intro.js          ★ 인트로
│   │   ├── student-login.js  ★ 학생 로그인
│   │   ├── teacher-login.js  ★ 교사 로그인
│   │   ├── select.js         ★ 게임 선택
│   │   ├── play.js           ★ 게임 자리 화면 (4종 공통, 주소의 게임 이름으로 구분)
│   │   ├── dashboard.js      ★ 교사 대시보드
│   │   └── lost.js           ★ 길을 잃었어요 / 오류 화면
│   ├── ui/
│   │   ├── parts.js          ★ 여러 화면이 같이 쓰는 마크업 조각 (아이콘, 게임 그림, 창 제목줄, 로고, 플레이어, 아바타, 뒤로 버튼)
│   │   ├── login-form.js     ★ 로그인 폼 공통 동작 (빈 칸 검사, 흔들림, 보기/숨기기, 구글 버튼 로딩, 제출 중 표시)
│   │   ├── toast.js          ★ 토스트
│   │   └── speech.js         ★ 발음 듣기
│   └── lib/
│       ├── html.js           ★ 안전한 html`` 템플릿 (넣는 값을 자동으로 이스케이프)
│       ├── format.js         ★ 날짜·시간·숫자·기록 글자 만들기 (Asia/Seoul 기준)
│       └── words.js            (17장 추가) 공통 단어 한 겹 window.FunEngWords — 학기 목록·학년 묶음·단어·그림 있음 (일반 <script>, 게임 3종·포털이 함께 씀)
├── design/                     (그대로 둠) DESIGN.md, mockup.html — 참고 자료
├── instructions/               (그대로 둠) 서브에이전트 지침
├── CLAUDE.md                   (그대로 둠)
└── spec.md                     (이 문서)
```

**Build 수정 범위**: 위 `★` 파일 생성 + `README.md` 3줄 추가. `design/`, `instructions/`, `CLAUDE.md`, `spec.md`는 고치지 않는다.

---

## 5. 라우팅

### 5.1 주소 목록

| 주소 | 화면 | 로그인 필요 (질문 4 추천안 기준) | 화면 모듈 |
|---|---|---|---|
| `#/` (또는 `#` 없음, `#`만) | 인트로 | — | `intro.js` |
| `#/login/student` | 학생 로그인 | — | `student-login.js` |
| `#/login/teacher` | 교사 로그인 | — | `teacher-login.js` |
| `#/select` | 게임 선택 (기본 게임 선택됨) | 학생 | `select.js` |
| `#/select/:game` | 게임 선택 (그 게임 선택됨) | 학생 | `select.js` |
| `#/play/:game` | 게임 자리 화면 | 학생 | `play.js` |
| `#/dashboard` | 교사 대시보드 | 교사 | `dashboard.js` |
| 그 밖의 모든 주소 | 길을 잃었어요 | — | `lost.js` |

`:game`은 `memory` | `jewel` | `listen` | `speed` 중 하나.

### 5.2 주소 해석 규칙

1. `location.hash`에서 `#`를 떼고, `?` 뒤는 버리고, 소문자로 바꾸고, 끝의 `/`를 지운다(`/`만 남으면 그대로). 빈 값은 `/`.
2. `/`로 시작하지 않는 해시(시안 주소 `#intro` 등)는 "없는 주소"로 본다.
3. 경로 조각을 `routes.js`의 패턴과 차례로 맞춘다. `:game`은 위 4개 중 하나여야 맞는다.
4. `#/select/abc`처럼 게임 이름이 틀리면 게임 선택 화면을 기본 선택으로 그리고, 주소를 `#/select`로 조용히 바꾼다(`history.replaceState`).
5. `#/play/abc`, `#/play`처럼 게임이 틀리거나 없으면 길을 잃었어요 화면.

### 5.3 라우터 동작 (`js/router.js`)

공개 함수

| 함수 | 하는 일 |
|---|---|
| `start(routes)` | `hashchange`를 듣고 첫 화면을 그린다 |
| `navigate(path, { replace = false } = {})` | `#` 없는 경로(`'/select'`)를 받아 이동. `replace`면 `location.replace('#' + path)`로 지금 기록을 바꾼다. 지금 주소와 같으면 `hashchange`가 안 생기므로 직접 다시 그린다 |
| `setPathQuietly(path)` | `history.replaceState`로 주소만 바꾸고 **화면은 다시 그리지 않는다**(기록도 늘지 않음). 카트리지를 고를 때 쓴다 |
| `reload()` | 지금 화면을 다시 그린다(오류 화면의 "다시 시도") |

그리는 순서 (주소가 바뀔 때마다)

1. 주소 해석 → 맞는 경로와 `params` 찾기.
2. 로그인 확인: 경로에 필요한 역할이 있고 `await auth.getCurrentUser()`의 `role`이 다르면 → 학생 경로는 `navigate('/login/student', { replace: true })`, 교사 경로는 `navigate('/login/teacher', { replace: true })` 하고 토스트 "먼저 로그인해 주세요." 후 멈춘다(바뀐 주소가 다시 그리기를 부른다).
3. 이번 그리기에 번호를 붙인다. `await mod.load(ctx)` 동안 다른 주소로 바뀌면 이 결과는 버린다(빠르게 눌러도 화면이 뒤섞이지 않게).
4. `load`가 실패하면 오류 화면(7.8절)을 그린다. 주소는 그대로.
5. 이전 화면의 정리 함수 실행 → `#app`에 새 화면 마크업 넣기 → `document.title` 바꾸기 → 맨 위로 스크롤 → (첫 화면이 아닐 때만) 새 화면의 `h1`에 포커스(`tabindex="-1"`) → `mod.mount()` 실행, 돌려받은 정리 함수 보관.

화면 모듈 규칙 (모든 `js/screens/*.js`)

```js
export const title = (data, ctx) => '게임 고르기';          // document.title 앞부분. 뒤에 " · Fun English"를 라우터가 붙인다
export async function load(ctx) { /* services만 사용 */ return data; }
export function view(data, ctx) { return html`...`; }      // 마크업만. 이벤트 없음
export function mount(root, data, ctx) { /* 이벤트 연결 */ return () => { /* 떠날 때 정리 */ }; }
// ctx = { params, user, services, navigate, setPathQuietly, toast, speak, reduceMotion }
```

### 5.4 화면 사이 이동

| 어디서 | 무엇을 | 어디로 | 기록 |
|---|---|---|---|
| 인트로 | 학생 로그인 | `#/login/student` | 추가 |
| 인트로 | 교사 로그인 | `#/login/teacher` | 추가 |
| 학생 로그인 | 처음으로 | `#/` | 추가 |
| 학생 로그인 | 교사 로그인 | `#/login/teacher` | 추가 |
| 학생 로그인 | 구글 계정으로 로그인 (0.9초 로딩) / 시작하기! | `#/select` + 안내 토스트 | **바꿈**(뒤로 가기로 로그인 폼에 돌아오지 않게) |
| 교사 로그인 | 처음으로 | `#/` | 추가 |
| 교사 로그인 | 구글 계정으로 로그인 / 대시보드로 가기 | `#/dashboard` + 안내 토스트 | 바꿈 |
| 게임 선택 | 카트리지 고르기 | `#/select/<게임>` | **조용히 바꿈**(화면 다시 안 그림) |
| 게임 선택 | START | `#/play/<게임>` | 추가 |
| 게임 선택 | 로그아웃 | `#/` + 토스트 "로그아웃했어요." | 바꿈 |
| 게임 자리 | 게임 고르기 (위 바, 오른쪽 창 두 곳) | `#/select/<게임>` | 추가 |
| 대시보드 | 로그아웃 | `#/` + 토스트 "로그아웃했어요." | 바꿈 |
| 길을 잃었어요 | 처음으로 | `#/` | 추가 |

- 학생으로 로그인한 뒤에는 원래 가려던 주소와 상관없이 `#/select`로 간다. 교사는 `#/dashboard`.
- 로그인 화면에서 로딩 중에 다른 화면으로 떠나면, 로딩이 끝나도 이동하지 않는다(정리 함수가 `alive = false`로 막는다).

### 5.5 없는 주소 처리

| 들어온 주소 | 결과 |
|---|---|
| `…/card-lab1/`, `#`, `#/` | 인트로 |
| `#/select/` (끝 슬래시), `#/SELECT` | `#/select`와 같음 |
| `#/select/abc` | 게임 선택(기본 선택), 주소를 `#/select`로 조용히 바꿈 |
| `#/play`, `#/play/abc` | 길을 잃었어요 |
| `#/아무거나`, `#intro`(시안 방식) | 길을 잃었어요 |
| 로그인 없이 `#/select`, `#/play/…` | 학생 로그인 + "먼저 로그인해 주세요." |
| 로그인 없이(또는 학생으로) `#/dashboard` | 교사 로그인 + "먼저 로그인해 주세요." |

---

## 6. 공통 요소

**원칙**: CSS·SVG·마크업은 `design/mockup.html`에서 **그대로 옮긴다**(클래스 이름 유지). 시안 값(간격·글자 크기)을 바꾸지 않는다. 새로 만드는 부분(게임 자리, 길을 잃었어요)만 6.1절의 간격·크기 토큰을 쓴다.

### 6.1 토큰 (`css/tokens.css`)

시안 11–27줄의 `:root`를 그대로 옮기고, 아래를 더한다.

| 토큰 | 값 | DESIGN.md 연결 / 쓰는 곳 |
|---|---|---|
| `--paper` `--paper-2` `--paper-3` `--ink` `--ink-2` | 시안 그대로 | 색 표 |
| `--red` `--cobalt` `--yellow` `--night` `--green` | 시안 그대로 | 색 표 |
| `--line` (3px solid ink) | 시안 그대로 | 간격과 모양 — 테두리 3px |
| `--hs-1` `--hs-2` `--hs-3` (4/6/10px) | 시안 그대로 | 빛과 층 — 하드 섀도 3단계 |
| `--r-1` (6px) | 시안 그대로 | 버튼·입력 모서리 |
| `--f-title` `--f-dot` `--f-body` | 시안 그대로 | 글꼴 표 |
| `--t-fast` `--t-mid` `--t-slow` (120/240/400ms), `--pop` | 시안 그대로 | 움직임 |
| `--gut` (48 / 24 / 16px) | 시안 그대로 | 화면 좌우 여백 |
| **새로** `--r-win: 4px` | 창 모서리 | 간격과 모양 |
| **새로** `--r-cart: 14px 14px 6px 6px` | 카트리지 모서리 (시안 값. DESIGN.md의 12px과 다름 → 13장) | 간격과 모양 |
| **새로** `--red-tint: #ffe1d6` | 오류 알림 바탕 (시안 `.alert`에 흩어져 있던 값) | 위험·오류 |
| **새로** `--red-tint-2: #fff4ef` | 잘못 적은 입력 칸 바탕 | 위험·오류 |
| **새로** `--paper-dim: #faf5ea` | 기록 없는 학생 줄 바탕 | 빈 상태 |
| **새로** `--ink-3: #6b6253` | 입력 칸 예시 글자 (paper-2 위 5.9:1) | 보조 글자 |
| **새로** `--night-ink: #0d0b14` | 밤색 창 안 카드 테두리·그림자 | 그림 체계 |
| **새로** `--sp-1`…`--sp-8` | 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64px | 간격 4px 단위 |
| **새로** `--fs-12`…`--fs-96` | 12 · 14 · 16 · 20 · 28 · 40 · 64 · 96px | 글자 크기 단계 |

색 hex 값은 `tokens.css`와 SVG 그림 모음(index.html) 밖에 쓰지 않는다. 광택·주사선용 반투명 흰색(`rgba(255,255,255,…)`, `rgba(255,253,247,…)`)과 스위치 안쪽 그림자(`rgba(20,20,20,.18)`)는 시안 그대로 허용.

### 6.2 시안 CSS를 어디로 옮기나

| 시안 CSS 구역 (`mockup.html`) | 줄 | 옮길 곳 |
|---|---|---|
| 토큰 | 11–27 | `tokens.css` |
| 기본 (`*`, `html`, `body`, `button,input`, 제목 초기화, `:focus-visible`, `.sr-only`, `.num`, `.dot`) | 29–41 | `base.css` |
| 아이콘 `.i` `.i--lg` `.i--star` `.i--flame` | 42–45 | `components.css` |
| `.screen` | 47–48 | `base.css` — `display:flex`로 고정 (숨김·보임 토글은 없앰. 한 번에 한 화면만 그린다) |
| 망점 원 `.halftone` | 50–53 | `components.css` |
| 창 `.win*`, `.scan` | 55–64 | `components.css` |
| 버튼 `.btn*`, `.spin`, `.gloss`, `.sheen`, `.linkbtn` | 66–86 | `components.css` |
| 스티커 `.sticker*`, `@keyframes pop` | 88–93 | `components.css` |
| `.subbar`, `.logo`, `.mode`, `.player` | 95–103 | `bars.css` |
| `.avatar*`, `.chip` | 104–109 | `components.css` |
| `.ribbon`, `.today*` | 112–117, 145–150 | `screens/intro.css` |
| `.topbar`, `.tag` | 118–120 | `bars.css` |
| 인트로 나머지 (`.intro`, `.poster`, `.lead`, `.cta-row`, `.hint`, `.mm*`, `.mcard*`) | 121–144 | `screens/intro.css` |
| `.field`, `.input`, `.pw*`, `.g-mark`, `.or`, `.alert`, `@keyframes shake` | 164–179 | `components.css` |
| 로그인 나머지 (`.login*`, `.mascot`, `.bit`, `.bubble`, `.form`, `.help`, `.tl`, `.notes`, `.note`) | 152–188 | `screens/login.css` |
| `.hud` | 191–192 | `bars.css` |
| `.t-memory` `.t-jewel` `.t-listen` `.t-speed` (+ 222줄) | 218–222 | `components.css` (게임 자리·대시보드도 씀) |
| `.mini-h`, `.steps` | 229–232 | `components.css` (게임 자리도 씀) |
| `.switch-row`, `.sw`, `.switch` | 240–247 | `components.css` |
| 게임 선택 나머지 | 193–239 | `screens/select.css` |
| `.bar` | 294–295 | `components.css` |
| 대시보드 나머지 | 250–308 | `screens/dashboard.css` |
| `.proto` (시안 탐색 도구) | 311–319 | **버림** |
| `.toast` | 320–321 | `components.css` (`bottom: 24px`로 → 13장) |
| 반응형 | 323–385 | 각 파일에서 해당 부품 바로 아래로 나눠 옮김 (같은 너비 기준값 유지) |
| 움직임 줄이기 | 386–389 | `base.css` (새 애니메이션 포함, 9장) |

CSS를 고쳐야 하는 곳

- 올림(`:hover`) 효과는 모두 `@media (hover: hover) { … }` 안으로 옮긴다(터치 기기에서 눌렀다 뗀 뒤 떠 있는 채로 남지 않게). 대상: `.btn:hover`, `.btn--xl:hover`, `.cart:hover`, `.side button:hover`, `.sheen:hover::after`.
- 제목 태그가 바뀌므로(9.1절) 태그 선택자를 클래스로 바꾼다: `.form h2` → `.form__title`, `.ready__hero h3` → `.ready__name`, `.notes h3` → `.notes__title`, `.kpi__label`은 그대로(h3 → h2여도 클래스로 잡힘).
- 밤색 창 안 포커스: `.win--night :focus-visible { outline-color: var(--yellow) }` (코발트는 밤색 위에서 잘 안 보임).
- `body`에 `-webkit-tap-highlight-color: transparent` (누름 효과를 우리가 직접 그리므로).
- `.today__right`의 `margin-right:180px` 삭제(시안 탐색 도구 자리였음).

### 6.3 창 `.win`

| 클래스 | 모양 | 쓰는 곳 |
|---|---|---|
| `.win` | paper-2 바탕, 3px 테두리, 모서리 4px, `--hs-2` | 모든 창 |
| `.win__bar` > `.win__box` · `.win__title` · `.win__box` | 40px 줄무늬 제목줄, 가운데 창 이름(Silkscreen 14px) | 모든 창 |
| `.win__body` | 안쪽 여백 32px (640px 이하 22px) | |
| `.win--cobalt` | 창 이름 바탕 코발트 + 흰 글자 | 교사 로그인 `TEACHER.EXE` |
| `.win--night` + `.scan` | 몸통 밤색 + 아주 얕은 주사선 | 인트로 미리보기 `FUNENG.EXE`, 게임 자리 `<GAME>.EXE` |

창 이름 목록: `FUNENG.EXE`(인트로), `LOGIN.EXE`(학생 로그인), `TEACHER.EXE`(교사 로그인), `READY.EXE`(게임 선택), `MEMORY.EXE`·`JEWEL.EXE`·`LISTEN.EXE`·`SPEED.EXE`·`GUIDE.EXE`(게임 자리), `STUDENTS.EXE`·`WORDS.EXE`(대시보드), `LOST.EXE`·`ERROR.EXE`(길을 잃었어요·오류).

마크업 조각: `parts.winBar(title)` → `<div class="win__bar"><i class="win__box"></i><span class="win__title">${title}</span><i class="win__box"></i></div>`

### 6.4 버튼 `.btn`

| 변형 | 모양 | 쓰는 곳 |
|---|---|---|
| `.btn` | paper-2, 3px 테두리, `--hs-1`, 높이 48px | 기본 |
| `.btn--primary` | 빨강(주색) | 학생 로그인, 시작하기!, START, 학생 아이디 만들기, 게임 고르기로(게임 자리), 처음으로(길을 잃었어요) |
| `.btn--cobalt` | 코발트 + 흰 글자 | 대시보드로 가기 |
| `.btn--xl` | 높이 72px(640px 이하 64px), 글자 24px, `--hs-2` | 큰 주 버튼 |
| `.btn--sm` | 높이 44px, 글자 15px | 상단 바 버튼 |
| `.btn--icon` | 44×44 | 자주 틀린 단어의 스피커 |
| `.btn--block` | 너비 100% | 폼, 오른쪽 창 |
| `.gloss` | 윗부분 흰 타원 하이라이트(광택 코팅) | 주 버튼 |
| `.sheen` | 올렸을 때 빛 한 번 | **학생 로그인, 시작하기!, START에만** (DESIGN.md) |
| `.linkbtn` | 밑줄 글자 버튼 | 비밀번호를 잊었어요 |

상태: 기본 / 올림(2px 떠오르고 그림자 6px, `hover: hover` 기기만) / 누름(그림자 위치까지 내려앉음, 120ms) / 포커스(4px 코발트 외곽선, 4px 띄움) / 로딩(`aria-busy="true"`: paper-3 바탕, `.spin` 보임, 클릭 막기).

### 6.5 스티커 `.sticker`

노랑 바탕(기본), 3px 테두리, `--hs-1`, Gasoek One, 기울기 `--rot`, 윗부분 광택, 튀어나오기(240ms, `--pop`). 둥근 스티커 `.sticker--round`(`--size`). 쓰는 곳: 인트로 "NEW! 보석 게임"(빨강 둥근)·"게임 4가지", 게임 선택 "오늘의 미션 ★×2"(빨강), 게임 자리 "준비 중"(노랑 둥근). 스티커는 모두 `aria-hidden="true"`이고 필요한 뜻은 `sr-only` 글로 따로 준다.

### 6.6 입력 칸과 알림

- `.field` > `label` + `.input`. 높이 54px, 안쪽 그림자 `inset 3px 3px 0 var(--paper-3)`(파인 칸).
- 비밀번호: `.pw` 안에 `.input` + `.pw__toggle`(보기/숨기기, `aria-pressed`, `aria-controls`).
- 오류: `.input[aria-invalid="true"]` → 빨간 테두리 + `--red-tint-2` 바탕. 알림 `.alert`는 `--red-tint` 바탕 + 노란 느낌표 아이콘 + 문장, 보일 때 좌우로 흔들림(320ms).
- **알림 동작 (시안과 다름 → 13장)**: `.alert`는 처음부터 `role="alert"`로 비어 있게 두고, 오류가 생길 때 문장을 넣으며 `.is-on`을 붙인다(문장이 새로 들어가야 화면 낭독기가 읽는다). 잘못된 칸에는 `aria-describedby="<알림 id>"`를 붙인다.

### 6.7 스위치 `.switch`

`button[role="switch"][aria-checked]`, 64×36, 켜지면 초록 바탕 + 동그라미 오른쪽. 옆에 "켜짐/꺼짐" 글자를 같이 보여 준다(`.switch-state`, 색만으로 알리지 않음). 이름은 `aria-labelledby`로 왼쪽 설명과 연결.

### 6.8 토스트 `#toast`

`index.html`에 하나만 있고(`role="status"`, `aria-live="polite"`) 화면이 바뀌어도 남는다. 노랑 바탕, `--hs-3`, 화면 아래 가운데(`bottom: 24px`), 2.8초 뒤 사라짐. `ui/toast.js`의 `toast(message)`.

토스트 문장 모음 (Review가 확인)

| 언제 | 문장 | 어디서 만드나 |
|---|---|---|
| 구글 로그인 (학생·교사) | 체험 화면이라 바로 넘어가요. 진짜 구글 로그인은 백엔드를 정한 뒤 연결해요. | mock auth의 `notice` |
| 아이디 로그인 (학생) | 체험 화면이라 예시 학생 ‘김하린’으로 들어가요. | mock auth의 `notice` |
| 이메일 로그인 (교사) | 체험 화면이라 예시 선생님 ‘박지수’로 들어가요. | mock auth의 `notice` |
| 비밀번호를 잊었어요 | 비밀번호 찾기는 로그인 방식을 정한 뒤 연결해요. | 화면 |
| 학생 아이디 관리 / 만들기 | 학생 아이디 관리는 다음 단계에서 만들어요. | 화면 |
| 로그인 없이 보호된 주소 | 먼저 로그인해 주세요. | 라우터 |
| 로그아웃 | 로그아웃했어요. | 화면 |
| 발음 듣기를 못 쓰는 브라우저 | 이 브라우저에서는 발음 듣기를 쓸 수 없어요. | `ui/speech.js` |

공통 연결: `app.js`가 문서 전체에서 `[data-toast]` 클릭 → `toast(그 값)`, `[data-speak]` 클릭 → `speak(그 값)`을 한 번에 처리한다(화면을 새로 그려도 다시 연결할 필요 없음).

### 6.9 SVG 그림 모음

시안 395–504줄의 `<svg width="0" height="0" …><defs>…</defs></svg>`를 **그대로** `index.html`의 `<body>` 바로 아래에 넣는다. 화면은 `<use href="#…">`로 쓴다.

| id | 그림 | 쓰는 곳 |
|---|---|---|
| `i-arrow` `i-back` `i-speaker` `i-star` `i-flame` `i-key` `i-door` `i-check` `i-alert` `i-plus` | 선 아이콘 24×24 | 버튼, 칩, 알림 |
| `apple` | 사과 (단어 그림 카드 예시) | 인트로 미리보기, `art-memory` 안 |
| `art-memory` `art-jewel` `art-listen` `art-speed` | 게임 그림 120×96 | 카트리지, READY, 게임 자리, 대시보드 KPI |
| `bit` | 마스코트 비트 160×170 | 학생 로그인에만 (질문 5) |

마크업 조각: `parts.icon(id, extraClass)` → `<svg class="i …" aria-hidden="true"><use href="#id"/></svg>`, `parts.art(gameId, className)` → `<svg class="…" viewBox="0 0 120 96" aria-hidden="true"><use href="#art-<gameId>"/></svg>`.

그림 체계(DESIGN.md): 3px 검정 외곽선, 팔레트 단색, 그라데이션 없음, 윗면 하이라이트 하나, 오른쪽 아래 하드 섀도. 새 그림을 그리면 이 규칙을 따른다(이번에는 `favicon.svg`만 새로 그린다).

### 6.10 상단 바들 (`css/bars.css`)

| 바 | 구성 | 화면 |
|---|---|---|
| `.ribbon` (검은 띠, 흐르는 글자) | `SEASON 1 ★ 4 GAMES ★ WORD PACK … ★ TODAY'S WORD … ★ CLASS BEST …` 두 번 반복, `aria-hidden` | 인트로 (intro.css) |
| `.topbar` | 왼쪽 `.tag`(검은 `.mode` "SEASON 1" + "초등 영어 단어 게임"), 오른쪽 "교사 로그인" `.btn--sm` | 인트로 |
| `.subbar` | 뒤로 버튼(`i-back` + 글자, 480px 이하는 아이콘만 + `aria-label`) · `.logo` · (선택) `.mode` 태그 · 오른쪽 요소 | 학생·교사 로그인, 게임 자리, 대시보드, 길을 잃었어요 |
| `.hud` | `.logo` · `.player` · 별 칩 · 연속 칩 · 로그아웃 | 게임 선택 |

공통 조각 (`ui/parts.js`)

- `logo({ teacher = false, hideEnglishOnSmall = false })` → `<p class="logo" lang="en">Fun <span class="outline">English</span>[ <span class="mode">TEACHER</span>]</p>`
- `avatar({ label, color, size })` → `<span class="avatar avatar--<color>[ avatar--sm]" aria-hidden="true">label</span>` (`color`: yellow는 클래스 없음, cobalt / red / paper)
- `player({ avatar, name, sub })` → `.player` (아바타 + `<b>이름</b><small>설명</small>`)
- `backButton({ href, text })` → `<a class="btn btn--sm" href="…" aria-label="text">아이콘 <span class="back-text">text</span></a>`

### 6.11 안전한 마크업 (`js/lib/html.js`)

```js
html`<b>${name}</b>`   // → SafeHtml. ${} 값은 자동 이스케이프(& < > " ')
raw(trustedString)     // 우리가 직접 쓴 마크업만 그대로 넣을 때
// 값 규칙: SafeHtml → 그대로 / 배열 → 각 항목에 같은 규칙 후 이어 붙임 / null·undefined·false → 빈 글자 / 그 밖 → String() 후 이스케이프
```

- 화면 마크업은 모두 `html`` `로 만든다. 나중에 DB에서 오는 학생 이름 등에 꺾쇠가 섞여도 안전하게.
- 속성 값은 항상 따옴표로 감싼다. 인라인 이벤트(`onclick=`)는 쓰지 않는다.
- `innerHTML`은 라우터가 화면을 넣을 때와 목록을 다시 그릴 때만, 항상 `String(html`…`)`으로 쓴다.

### 6.12 그 밖의 공통

- 망점 원 `.halftone`: `--c`로 점 색 지정. 인트로·학생 로그인·길을 잃었어요 = 빨강, 교사 로그인 = 코발트, 게임 자리 = 그 게임 색.
- 게임 색 테마 `.t-memory`(노랑/검정 글자) `.t-jewel`(밤색/흰 글자, 라벨 노랑) `.t-listen`(코발트/흰 글자) `.t-speed`(빨강/검정 글자): `--bg`, `--fg`를 정한다.
- 칩 `.chip`, 아바타 `.avatar`, 막대 `.bar` — 시안 그대로.
- 건너뛰기 링크 `.skip` (새로): "본문으로 건너뛰기". 평소엔 화면 밖, 포커스를 받으면 왼쪽 위(16px)에 노란 버튼 모양으로 나타난다. 클릭하면 `preventDefault()` 후 지금 화면의 `#main`에 포커스(주소의 해시를 바꾸지 않기 위해). 모든 화면의 `<main>`에 `id="main" tabindex="-1"`.

---

## 7. 화면별 명세

공통: 화면 하나 = `<div class="screen" data-screen="이름">` 안에 위 바(header) + `<main id="main" tabindex="-1">` (+ 인트로만 footer). 마크업은 시안의 해당 줄을 옮기고, 가짜 값이 박혀 있던 자리를 services에서 받은 값으로 바꾼다.

### 7.1 인트로 — `#/`

- 시안: 509–563줄. 제목: `Fun English · 초등 영어 단어 게임` (이 화면만 " · Fun English"를 붙이지 않는다)
- 데이터: `data.getIntro()`, 게임 수는 `GAMES.length`
- 구성 (위 → 아래)
  1. 검은 띠: `★ SEASON {season} ★ {GAMES.length} GAMES ★ WORD PACK: {pack.code} · {pack.wordCount} ★ TODAY'S WORD: {todayWord.en 대문자} {todayWord.ko} ★ CLASS BEST: {classBestScore 쉼표} PTS` (두 번 반복, 48초에 한 바퀴. 노랑 강조·한글 글꼴은 시안 512줄 그대로)
  2. topbar: SEASON 1 태그 / 교사 로그인(`#/login/teacher`)
  3. 왼쪽: `h1.poster` "Fun / English"(`lang="en"`), 소개 문장, 학생 로그인 `btn--primary btn--xl gloss sheen`(`#/login/student`) + 안내 "구글 계정이나 선생님이 만들어 준 아이디로 들어가요"
  4. 오른쪽: `FUNENG.EXE` 미리보기 창(카드 8장, PAIRS 3/8 · TIME 0:48 · ★12, COMBO x3 +300) + 스티커 2개. **꾸밈이므로 데이터가 아니라 `intro.js`에 고정**. `role="img"` + `aria-label="카드 뒤집기 게임 미리보기"`, 안쪽은 `aria-hidden`
  5. 빨간 띠 footer: `TODAY'S WORD` / `rabbit`(`lang="en"`) / `토끼` / 듣기 버튼(`data-speak="rabbit"`, `aria-label="rabbit 발음 듣기"`) / "이번 주 단어 **20**개 · 게임 **4**가지"
- 상태: 버튼 기본·올림·누름·포커스. 스티커 튀어나오기, 띠 흐름(움직임 줄이기면 멈춤)
- 반응형: 1280 두 칸 / 900px 이하 한 칸(미리보기가 아래, 최대 560px) / 480px 이하 태그 글자 숨김, 미리보기 HUD 12px / 360 포스터 56px, 소개 18px, 큰 버튼 64px

### 7.2 학생 로그인 — `#/login/student`

- 시안: 568–613줄. 제목: `학생 로그인`
- 데이터: 없음(문구 고정). 로그인은 `auth.signInStudentWithGoogle()`, `auth.signInStudentWithId({ loginId, password })`
- 구성
  1. subbar: 처음으로(`#/`) · 로고 · 교사 로그인(`#/login/teacher`, 640px 이하 "교사"만)
  2. 왼쪽: 말풍선 "Hello! 오늘도 같이 놀자!" + 마스코트 비트(`role="img"`, `aria-label="마스코트 비트"`)
  3. 오른쪽 `LOGIN.EXE` 창 안 폼(`novalidate`): `h1.form__title` "학생 로그인", "어떻게 들어갈까요? 둘 중 하나를 골라요.", 구글 버튼, "또는 선생님이 만든 아이디로", 알림 자리, 아이디(`autocomplete="username"`, `autocapitalize="none"`, `spellcheck="false"`, 예시 "예: hanbit4-07"), 비밀번호 + 보기, 시작하기!(`btn--primary btn--xl btn--block gloss sheen`, 안에 `.spin` 추가), "아이디가 생각나지 않으면 선생님께 물어보세요."
- 상태
  - **오류(빈 칸)**: 시작하기!를 눌렀는데 빈 칸이 있으면 → 알림에 "아이디와 비밀번호를 모두 적어 주세요." + 흔들림, 빈 칸마다 `aria-invalid="true"`, 첫 빈 칸에 포커스. 그 칸에 글자를 넣으면 `aria-invalid="false"`
  - **로딩(구글)**: 누르면 `aria-busy="true"`, G 표시 숨김, 스피너, 글자 "구글에 연결하는 중…" → 0.9초 뒤 원래대로 + `notice` 토스트 + `#/select`(바꿈)
  - **제출 중(새로)**: 시작하기! 누르고 빈 칸이 없으면 0.4초 동안 `aria-busy="true"` + 글자 "들어가는 중…" → `notice` 토스트 + `#/select`(바꿈)
  - 서비스가 `{ ok: false, code }`를 주면(가짜는 주지 않음, 다음 단계용 자리) 알림에 코드별 문장: `WRONG_CREDENTIALS` "아이디나 비밀번호가 맞지 않아요. 선생님께 물어보세요." / `NETWORK` "인터넷 연결을 확인하고 다시 해 봐요." / 그 밖 "지금은 들어갈 수 없어요. 잠시 뒤에 다시 해 봐요."
- 공통 동작은 `ui/login-form.js`: `bindLoginForm(form, { emptyMessage, onSubmit })`, `bindGoogleButton(button, { onClick })`. 둘 다 진행 중 두 번 누르기를 막는다.
- 반응형: 1280 마스코트(200px) | 창(520px) / 900px 이하 위아래로, 마스코트는 가로 줄(말풍선 오른쪽, 꼬리 왼쪽), 비트 110px / 480px 이하 뒤로 버튼 아이콘만 / 400px 이하 비트 88px, 말풍선 14px

### 7.3 교사 로그인 — `#/login/teacher`

- 시안: 618–665줄. 제목: `선생님 로그인`
- 데이터: 없음. 로그인은 `auth.signInTeacherWithGoogle()`, `auth.signInTeacherWithEmail({ email, password })`
- 구성
  1. subbar: 처음으로(`#/`) · 로고 + `TEACHER` 태그
  2. `TEACHER.EXE`(`.win--cobalt`): 왼쪽 폼 — `h1.form__title` "선생님 로그인", "학생들의 학습 기록을 보고, 학생 아이디를 만들어요.", 구글 버튼, "또는 이메일로", 알림 자리, 이메일(`type="email"`, 예시 `teacher@school.example`), 비밀번호 + 보기, 대시보드로 가기(`btn--cobalt btn--xl btn--block gloss`, `.sheen` 없음), 비밀번호를 잊었어요(`.linkbtn`, 토스트). 오른쪽 메모 카드 — "대시보드에서 할 수 있어요" / 01 학생별 학습 기록과 정답률, 자주 틀린 단어를 봐요. / 02 학생 아이디를 만들고 비밀번호를 다시 정해 줘요.
- 상태: 학생 로그인과 같음. 빈 칸 문장은 "이메일과 비밀번호를 모두 입력해 주세요." 성공하면 `#/dashboard`(바꿈). 이메일 형식 검사는 하지 않는다(다음 단계).
- 반응형: 1280 폼 | 메모(230px) / 900px 이하 메모가 아래 2칸 / 640px 이하 1칸

### 7.4 게임 선택 — `#/select`, `#/select/:game`

- 시안: 670–746줄. 제목: `게임 고르기`
- 데이터: `data.getStudentHome(user.id)`, 게임 정보는 `content/games.js`, 설정은 `prefs.getPrefs()`
- 구성
  1. hud: 로고 · 플레이어(아바타 "하"/노랑, **김하린**, "4학년 2반 · hanbit4-07" — 구글 로그인 학생이면 "4학년 2반 · 구글 계정") · 별 칩(`i-star` + **128** + sr "개의 별") · 연속 칩(`i-flame` + "5일 연속", 0이면 숨김) · 로그아웃(`<button>`, `i-door`)
  2. 왼쪽 머리: `h1.h-xl` "오늘은 어떤 게임?" + 단어 묶음 스티커(`ANIMALS` + "이번 주 단어 20개")
  3. 카트리지 4개 `.carts`(`role="group"`, `aria-label="게임 고르기"`): 게임마다 `button.cart.t-<id>[aria-pressed]` — 홈 줄무늬 / 라벨(번호 영문, 한글 이름, 그림) / 아래(학습 영역 칩, 최고 기록) / 선택 체크. 오늘의 미션 게임에는 빨간 스티커 "오늘의 미션 ★×{배수}" + sr "오늘의 미션, 별 {배수}배"
  4. 오른쪽 `READY.EXE`(`aside.win.ready.t-<id>`): 머리(영문 라벨, `h2.ready__name`, 그림, `aria-live="polite"`) / 설명 / "이렇게 놀아요" 3단계 / 첫 도전 띠 / 기록 3칸(최고 기록 · 해 본 횟수 · 마지막) / 연습 모드 스위치("시간 제한 없이 천천히") / 효과음 스위치 / START(`btn--primary btn--xl btn--block gloss sheen`, `START`는 Silkscreen)
- 기본 선택: 주소의 게임 → 없으면 오늘의 미션 게임(가짜 데이터에서 `listen`) → 없으면 `memory`
- 카트리지 기록 글자 (`format.js`)

  | 게임 | 기록 종류 | 카트리지 | READY 최고 기록 | 가짜 값 (김하린) |
  |---|---|---|---|---|
  | memory | time (짧을수록 좋음) | 최고 1분 42초 | 1분 42초 | 102000ms, 12번, 어제 |
  | jewel | score | 최고 2,340점 | 2,340점 | 2340, 7번, 3일 전 |
  | listen | correct | 최고 18/20 정답 | 18 / 20 | 18/20, 9번, 오늘 |
  | speed | score | 아직 기록 없음(`.rec--empty`) | — | 없음, 0번, 아직 없음 |

- 상태
  - 카트리지 기본·올림·누름·포커스·선택(`aria-pressed="true"`: 4px 더 떠오르고 `--hs-3`, 초록 체크 튀어나옴, 라벨에 8초마다 빛 한 번)
  - 카트리지를 고르면: 모든 카트리지 `aria-pressed` 갱신, READY의 테마 클래스·영문 라벨·이름·그림(`use`의 `href`)·설명·단계·기록을 **그 자리에서 글자만 바꾼다**(시안 방식. `aria-live` 영역을 지우고 다시 만들지 않는다), `setPathQuietly('/select/<id>')`, 1100px 이하면 READY로 스크롤(움직임 줄이기면 즉시)
  - **빈 상태**: 해 본 횟수 0 → 카트리지 "아직 기록 없음", READY에 첫 도전 띠 "첫 도전이에요! 끝까지 하면 별 +5"(`.ready.is-new`), 기록 칸 "—" · "0번" · "아직 없음"
  - 스위치: 누르면 `aria-checked`와 "켜짐/꺼짐" 글자가 바뀌고 `prefs.setPrefs()`로 저장 → 새로고침해도 유지
  - START → `navigate('/play/<id>')`
  - 로그아웃 → `auth.signOut()` → `navigate('/', { replace: true })` → 토스트 "로그아웃했어요."
- 반응형: 1280 카트리지 2×2 | READY 380px(위에 붙어 따라옴) / 1100px 이하 READY가 아래(최대 640px, 따라오지 않음) / 900px 이하 hud 로고 숨김 / 640px 이하 카트리지 1줄, 기록 칸 세로, 플레이어 설명 숨김 / 400px 이하 카트리지 그림 92×74, 이름 28px

### 7.5 게임 진행 흐름 메모

게임 선택 → START → 게임 자리 → "게임 고르기" → 같은 게임이 선택된 게임 선택 화면. 브라우저 뒤로 가기도 같은 결과다(카트리지를 고를 때 주소를 조용히 바꿔 두었기 때문).

### 7.6 게임 자리 화면 4종 — `#/play/:game` — **사용자 승인 필요 (질문 3)**

**추천 A안: "게임기 화면 + 곧 열려요"** — 게임 4종이 같은 틀을 쓰고, 색·라벨·그림·문구만 바뀐다. 다음 단계에서 왼쪽 창 안을 진짜 게임 판으로 바꾸면 된다.

```
┌ subbar ───────────────────────────────────────────────────────────┐
│ [← 게임 고르기]  Fun English  [01 MEMORY]               (하) 김하린 │
└───────────────────────────────────────────────────────────────────┘
      ( 망점 원: 게임 색 )
 ┌ [MEMORY.EXE] ─────────────────────────────┐  ┌ GUIDE.EXE ───────────┐
 │ 밤색 + 주사선                               │  │ 이렇게 놀 거예요       │
 │  ┌───────────┐   01 MEMORY                 │  │ 01 …                  │
 │  │ 게임 그림  │   카드 뒤집기          (h1)  │  │ 02 …                  │
 │  │ 220×176   │   COMING SOON_              │  │ 03 …                  │
 │  │   (준비 중)│   설명 한 줄                 │  │ 고른 설정              │
 │  └───────────┘   ○○ 판을 만들고 있어요.     │  │ [연습 모드 꺼짐]       │
 │                  곧 열려요!                 │  │ [효과음 켜짐]          │
 └─────────────────────────────────────────────┘  │ [← 게임 고르기로] 빨강  │
                                                  └───────────────────────┘
```

- 제목: `{게임 이름} 준비 중`. 데이터: `data.getStudentHome(user.id)`(플레이어 표시), `prefs.getPrefs()`, `content/games.js`
- 구성
  1. subbar: 뒤로 "게임 고르기"(`#/select/<id>`) · 로고 · `.mode` 태그 "01 MEMORY" · 플레이어(오른쪽). 좁은 화면에서 한 줄에 들어가도록 640px 이하는 플레이어 이름·설명을 숨기고 아바타만(이름은 sr-only), 480px 이하는 뒤로 버튼 아이콘만 + 로고 숨김
  2. 망점 원: `--c`를 게임 색으로(memory 노랑, jewel 밤색, listen 코발트, speed 빨강)
  3. 왼쪽 큰 창 `section.win.win--night.t-<id>.soon`: 창 이름 칸 바탕을 게임 색(`--bg`/`--fg`)으로. 몸통 `.scan`. 안에 2칸 — 왼쪽 게임 그림(220×176) + 노랑 둥근 스티커 "준비 중"(`--size:96px`, `--rot:10deg`, 그림 오른쪽 위에 겹침), 오른쪽 글: 영문 라벨(Silkscreen, 노랑) / `h1` 게임 이름(Gasoek One, `clamp(36px, 5vw, 56px)`, paper-2) / `COMING SOON` + 깜빡이는 `_`(Silkscreen 28px 노랑, 1초에 한 번, `aria-hidden`; 대신 sr-only "곧 열려요") / 설명(`games.desc`) / 준비 문장
  4. 오른쪽 창 `aside.win` `GUIDE.EXE`: `.mini-h` "이렇게 놀 거예요" + `.steps`(게임의 3단계) / `.mini-h` "고른 설정" + 칩 두 개 "연습 모드 켜짐|꺼짐", "효과음 켜짐|꺼짐" / "게임 고르기로" `btn--primary btn--xl btn--block gloss`(왼쪽에 `i-back`, `.sheen` 없음) → `#/select/<id>`
- 게임별 글

  | 게임 | 창 이름 | 라벨 | h1 | 준비 문장 |
  |---|---|---|---|---|
  | memory | MEMORY.EXE | 01 MEMORY | 카드 뒤집기 | 카드 판을 만들고 있어요. 곧 열려요! |
  | jewel | JEWEL.EXE | 02 JEWEL | 보석 게임 | 보석 판을 만들고 있어요. 곧 열려요! |
  | listen | LISTEN.EXE | 03 LISTEN | 듣고 고르기 | 듣기 판을 만들고 있어요. 곧 열려요! |
  | speed | SPEED.EXE | 04 SPEED | 스피드 퀴즈 | 퀴즈 판을 만들고 있어요. 곧 열려요! |

- 상태: 버튼 기본·올림·누름·포커스. 스티커 튀어나오기, 커서 깜빡임(움직임 줄이기면 멈춤). 왼쪽 창 안에는 누를 것이 없다.
- 반응형 (`play.css`, 새 CSS는 간격 토큰 사용): 1280 두 칸(`minmax(0,1fr) 340px`, 간격 `--sp-7`, 최대 너비 1200px) / 900px 이하 한 칸(GUIDE가 아래, 최대 640px), 창 안도 한 칸(그림 위, 글 아래, 가운데 정렬 아님·왼쪽 정렬) / 640px 이하 그림 160×128, 창 안 여백 22px / 360 가로 스크롤 없음

대안

- **B안**: A안 + 창 안 아래쪽에 "판 자리" 흐린 미리보기(메모리는 카드 뒷면 8장, 보석은 보석 격자, 듣기는 스피커와 그림 카드 4칸, 스피드는 시간 막대와 보기 4칸). 더 게임 같지만 그림 작업이 늘고, 아직 정하지 않은 판 크기를 미리 보여 주게 된다.
- **C안**: 자리 화면 없이 시안처럼 START를 누르면 토스트만. 가장 간단하지만 "START → 게임 화면" 흐름을 미리 만들어 둘 수 없다.

### 7.7 교사 대시보드 — `#/dashboard`

- 시안: 751–835줄. 제목: `학습 기록`
- 데이터: `data.getTeacherHome(user.id)`, `data.getClassWeekReport(classId)` (classId = 첫 번째 반)
- 구성
  1. subbar: 로고(640px 이하 "English" 숨김) + `TEACHER` · 플레이어(아바타 "박"/코발트, **박지수 선생님**, "한빛초 4학년 2반") · 로그아웃(`<button>`, 640px 이하 아이콘만 + sr "로그아웃")
  2. 왼쪽 메뉴 `nav.side`(`aria-label="대시보드 메뉴"`): "학습 기록"(`<a href="#/dashboard" aria-current="page">`) / "학생 아이디 관리" + 학생 수 **24**(`<button data-toast>`)
  3. 머리: `h1.h-lg` "{반 이름} 학습 기록" + "이번 주 · 11월 9일(월) – 11월 13일(금)" + 학생 아이디 만들기(`btn--primary gloss`, `i-plus`, 토스트)
  4. 요약 3칸 `.kpis` (각 `section`, 제목 `h2.kpi__label`)
     - 이번 주 참여(노랑): **21** / 24명, 칸 24개 중 21개 채움(`.pix`), "3명은 이번 주 기록이 없어요"(0명이면 "모두 참여했어요!")
     - 평균 정답률: **82**%, "▲ 지난주보다 4%p"(초록). 내려가면 "▼ 지난주보다 N%p"(paper-3 바탕), 같으면 "지난주와 같아요", 지난주 값이 없으면 숨김. 참여 0명이면 "—"
     - 가장 많이 한 게임: 그림 + **카드 뒤집기** **46**판. 없으면 "아직 없어요"
  5. `STUDENTS.EXE` 표: 거르기 칩 5개(`role="group"`, `aria-label="많이 한 게임으로 보기"`: 전체 / 카드 뒤집기 / 보석 게임 / 듣고 고르기 / 스피드 퀴즈) → 표(`.table-wrap`, `tabindex="0"`, `role="region"`, `aria-label="학생별 학습 기록 표, 옆으로 넘겨 볼 수 있어요"`) → 아래 "24명 중 **N**명 표시"(`aria-live="polite"`)
     - 열: 학생(아바타 + 이름) / 로그인(`ID` 노랑 태그 + 아이디, 또는 `GOOGLE` 태그 + "구글 계정") / 마지막 학습 / 이번 주(N판) / 정답률(막대 + %, 60% 미만이면 빨간 "도움 필요" 깃발) / 많이 한 게임
     - 줄 순서: 마지막 학습이 최근인 순 → 기록 없는 학생은 맨 아래(번호 순)
     - 기록 없는 학생 줄(`.is-idle`, `--paper-dim`): 마지막 "—", "0판", 점선 태그 "이번 주 기록 없음", 많이 한 게임 "—"
  6. `WORDS.EXE` 자주 틀린 단어(제목 `h2.hard-h`, "반 전체 정답률이 낮은 순서"): 4개, 줄마다 스피커 버튼(`aria-label="giraffe 발음 듣기"`) / 영어(`lang="en"`) + 뜻 / % / 빨간 막대. 비었으면 "아직 틀린 단어 기록이 없어요."
- 상태
  - 거르기: 누른 칩만 `aria-pressed="true"`, 해당 게임을 가장 많이 한 학생만 표시(기록 없는 학생은 "전체"에서만), 아래 숫자 갱신. 결과가 0명이면 표 안에 한 줄 "이 게임을 가장 많이 한 학생이 없어요." (거르기 상태는 새로고침하면 "전체"로 돌아간다)
  - 기대 숫자: 전체 24 / 카드 뒤집기 8 / 보석 게임 5 / 듣고 고르기 4 / 스피드 퀴즈 4
  - 학생 아이디 관리·만들기 → 토스트 "학생 아이디 관리는 다음 단계에서 만들어요."
- 반응형: 1380px 이하 표 아래로 자주 틀린 단어(2칸) / 1280 메뉴 210px | 본문 / 900px 이하 메뉴가 가로 줄(넘치면 옆으로 넘김), 요약 2칸(참여 칸은 한 줄 전체) / 700px 이하 자주 틀린 단어 1칸 / 640px 이하 요약 1칸, 만들기 버튼 아래로 / 360 표는 자기 영역 안에서만 옆으로 넘기고 화면 전체에는 가로 스크롤 없음

### 7.8 길을 잃었어요 / 오류 — 그 밖의 주소

- 제목: `길을 잃었어요` (오류일 때 `화면을 불러오지 못했어요`)
- 구성: subbar(처음으로 `#/` · 로고) / 빨간 망점 원 / 가운데 `.win` 최대 560px
  - 없는 주소: 창 이름 `LOST.EXE`, 라벨 `ERROR 404`(Silkscreen), `h1` "길을 잃었어요"(Gasoek One 40px), "이 주소에는 화면이 없어요. 처음 화면에서 다시 시작해요.", 처음으로(`btn--primary btn--xl gloss`)
  - 데이터 오류: 창 이름 `ERROR.EXE`, 라벨 `ERROR`, `h1` "화면을 불러오지 못했어요", "잠시 뒤에 다시 해 봐요. 계속 안 되면 선생님께 알려 주세요.", 다시 시도(`btn--primary`, `router.reload()`) + 처음으로(`btn`)
  - 큰 느낌표 아이콘(`i-alert`, 48px) 하나. 마스코트는 넣지 않는다(DESIGN.md: 로그인 화면에만).
- 반응형: 가운데 정렬 창, 좌우 여백 `--gut`.

---

## 8. 데이터 모양

### 8.1 원칙 (나중에 DB로 옮기기 쉽게)

- 배열 하나 = 나중의 테이블(컬렉션) 하나. 모든 항목에 문자열 `id`.
- 서로는 id로 잇는다(`studentId`, `classId`, `gameId`, `wordId`).
- 시각은 ISO 8601 + 한국 시간대(`2026-11-13T09:12:00+09:00`), 날짜는 `YYYY-MM-DD`.
- 비율은 0–1 숫자(`0.88`), 시간은 밀리초(`102000`), 점수는 정수. **글자로 꾸민 값("1분 42초")은 저장하지 않는다.**
- 비밀번호는 어디에도 두지 않는다(다음 단계의 인증 서비스가 맡는다).
- 가짜 데이터의 "지금"은 `MOCK_NOW = '2026-11-13T15:30:00+09:00'`(금요일 오후)로 고정. 데이터 함수는 `asOf`로 이 값을 돌려주고, 화면은 "오늘/어제"를 `asOf` 기준으로 계산한다. 그래서 날짜가 지나도 가짜 화면이 시안과 똑같이 보인다. 진짜 백엔드는 실제 현재 시각을 `asOf`로 준다.
- `games`(게임 4종)는 데이터가 아니라 **앱 내용**이라 `js/content/games.js`에 둔다.

### 8.2 게임 정보 (`js/content/games.js`)

```js
export const GAMES = [
  { id: 'memory', no: '01', label: '01 MEMORY', name: '카드 뒤집기', skill: '읽기', color: 'yellow', exe: 'MEMORY.EXE',
    record: 'time', soon: '카드 판을 만들고 있어요. 곧 열려요!',
    desc: '뒤집힌 카드를 두 장씩 열어 영어 단어와 그림의 짝을 찾아요.',
    steps: ['카드 두 장을 차례로 눌러 뒤집어요.', '단어와 그림의 뜻이 같으면 짝 성공!', '모든 짝을 찾으면 끝. 빠를수록 별이 많아요.'] },
  { id: 'jewel', no: '02', label: '02 JEWEL', name: '보석 게임', skill: '단어', color: 'night', exe: 'JEWEL.EXE',
    record: 'score', soon: '보석 판을 만들고 있어요. 곧 열려요!',
    desc: '같은 보석을 3개 이상 이어 터뜨리고, 보석 속 영어 단어를 모아요.',            // 질문 6에 따라 바뀔 수 있음
    steps: ['이웃한 보석 두 개를 바꿔 3개 이상 맞춰요.', '단어 보석이 터지면 발음과 뜻이 나와요.', '목표 단어를 모두 모으면 스테이지 클리어!'] },
  { id: 'listen', no: '03', label: '03 LISTEN', name: '듣고 고르기', skill: '듣기', color: 'cobalt', exe: 'LISTEN.EXE',
    record: 'correct', soon: '듣기 판을 만들고 있어요. 곧 열려요!',
    desc: '영어 발음을 듣고 알맞은 그림 카드를 골라요.',
    steps: ['스피커를 눌러 단어를 들어요.', '그림 카드 4장 중 하나를 골라요.', '틀려도 괜찮아요. 다시 들을 수 있어요.'] },
  { id: 'speed', no: '04', label: '04 SPEED', name: '스피드 퀴즈', skill: '순발력', color: 'red', exe: 'SPEED.EXE',
    record: 'score', soon: '퀴즈 판을 만들고 있어요. 곧 열려요!',
    desc: '제한 시간 안에 영어 단어 카드를 보고 알맞은 뜻을 빠르게 골라요.',
    steps: ['영어 단어 카드가 나타나요.', '알맞은 뜻이나 그림을 빨리 눌러요.', '연속으로 맞히면 콤보 점수가 올라가요.'] },
];
export const GAME_IDS = GAMES.map(g => g.id);
export const getGame = id => GAMES.find(g => g.id === id) ?? null;
```

### 8.3 가짜 데이터 (`js/services/mock/fixtures.js`)

```js
export const MOCK_NOW = '2026-11-13T15:30:00+09:00';
export const HELP_THRESHOLD = 0.6;                 // 정답률 60% 미만이면 "도움 필요"
export const app = { season: 1 };

export const classes = [
  { id: 'c-01', school: '한빛초', grade: 4, room: 2, label: '4학년 2반', teacherId: 't-01', currentPackId: 'p-animals' },
];
export const teachers = [
  { id: 't-01', name: '박지수', email: 'teacher@school.example', classIds: ['c-01'], avatar: { label: '박', color: 'cobalt' } },
];
export const students = [  // 8.4 표의 24명
  { id: 's-07', classId: 'c-01', number: 7, name: '김하린', loginType: 'id', loginId: 'hanbit4-07', avatar: { label: '하', color: 'yellow' } },
  { id: 's-14', classId: 'c-01', number: 14, name: '이도윤', loginType: 'google', loginId: null, avatar: { label: '도', color: 'cobalt' } },
  // …
];
export const weekStats = [ // 학생별 이번 주 요약 (진짜 백엔드에서는 plays를 모아 계산) — 8.4 표
  { studentId: 's-07', weekStart: '2026-11-09', plays: { memory: 5, jewel: 3, listen: 6, speed: 0 }, accuracy: 0.88, lastPlayedAt: '2026-11-13T09:12:00+09:00' },
  // 기록 없는 학생: plays 모두 0, accuracy null, lastPlayedAt null
];
export const classWeekSummaries = [ // 지난주 비교용
  { classId: 'c-01', weekStart: '2026-11-02', avgAccuracy: 0.78 },
];
export const gameRecords = [ // 학생별·게임별 누적 기록 (김하린만)
  { studentId: 's-07', gameId: 'memory', plays: 12, best: { kind: 'time', value: 102000 }, lastPlayedAt: '2026-11-12T16:20:00+09:00' },
  { studentId: 's-07', gameId: 'jewel',  plays: 7,  best: { kind: 'score', value: 2340 }, lastPlayedAt: '2026-11-10T15:30:00+09:00' },
  { studentId: 's-07', gameId: 'listen', plays: 9,  best: { kind: 'correct', value: 18, total: 20 }, lastPlayedAt: '2026-11-13T09:12:00+09:00' },
  // speed: 기록 없음 (항목 자체가 없음)
];
export const progress = [ { studentId: 's-07', stars: 128, streakDays: 5 } ];
export const dailyPlans = [ // 오늘의 단어·미션
  { classId: 'c-01', date: '2026-11-13', wordId: 'w-rabbit', mission: { gameId: 'listen', starMultiplier: 2 } },
];
export const wordPacks = [
  { id: 'p-animals', code: 'ANIMALS', title: '동물', weekStart: '2026-11-09', wordIds: [/* 8.5 표 순서대로 20개 */] },
];
export const words = [ { id: 'w-rabbit', en: 'rabbit', ko: '토끼', packId: 'p-animals' } /* … 20개 */ ];
export const hardWords = [ // 반 전체 정답률 낮은 단어 (진짜 백엔드에서는 plays의 답을 모아 계산)
  { classId: 'c-01', weekStart: '2026-11-09', wordId: 'w-giraffe',  accuracy: 0.54 },
  { classId: 'c-01', weekStart: '2026-11-09', wordId: 'w-squirrel', accuracy: 0.61 },
  { classId: 'c-01', weekStart: '2026-11-09', wordId: 'w-turtle',   accuracy: 0.68 },
  { classId: 'c-01', weekStart: '2026-11-09', wordId: 'w-elephant', accuracy: 0.72 },
];
```

다음 단계의 저장 모양 (지금은 만들지 않음, 참고용)

```js
// plays: 게임 한 판 = 한 줄. weekStats·hardWords·gameRecords는 이것을 모아 계산한다.
{ id, studentId, classId, gameId, wordPackId, startedAt, endedAt, practice: false,
  result: { kind: 'time' | 'score' | 'correct', value, total? },
  answers: [ { wordId, correct: true, ms: 1800 } ] }
```

### 8.4 학생 24명 (모두 지어낸 이름)

주간 기록의 `plays` 순서는 [memory, jewel, listen, speed]. 날짜는 모두 2026년 11월, 한국 시간. 표의 줄 순서(`#`) = 대시보드 기본 순서. 학생 `number`(반 번호)는 id의 숫자다(`s-07` → 7번). 아이디 로그인 학생의 `loginId`는 `hanbit4-` + 두 자리 번호.

| # | id | 이름 | 아바타 | 로그인 | 아이디 | plays [m, j, l, s] | 판 | 정답률 | 마지막 학습 | 많이 한 게임 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | s-07 | 김하린 | 하 / yellow | id | hanbit4-07 | 5, 3, 6, 0 | 14 | 0.88 | 13일 09:12 | listen |
| 2 | s-08 | 송다인 | 다 / cobalt | id | hanbit4-08 | 1, 3, 6, 2 | 12 | 0.95 | 13일 09:05 | listen |
| 3 | s-11 | 양지유 | 지 / cobalt | id | hanbit4-11 | 1, 2, 5, 1 | 9 | 0.90 | 13일 08:58 | listen |
| 4 | s-14 | 이도윤 | 도 / cobalt | google | — | 3, 5, 2, 1 | 11 | 0.91 | 13일 08:55 | jewel |
| 5 | s-02 | 고은서 | 은 / red | id | hanbit4-02 | 4, 2, 1, 2 | 9 | 0.92 | 13일 08:41 | memory |
| 6 | s-05 | 문하준 | 하 / red | id | hanbit4-05 | 3, 1, 2, 1 | 7 | 0.83 | 13일 08:32 | memory |
| 7 | s-09 | 신채원 | 채 / red | google | — | 3, 1, 2, 1 | 7 | 0.89 | 12일 17:10 | memory |
| 8 | s-12 | 박서아 | 서 / red | id | hanbit4-12 | 5, 1, 2, 1 | 9 | 0.76 | 12일 16:40 | memory |
| 9 | s-17 | 전소윤 | 소 / cobalt | id | hanbit4-17 | 4, 2, 2, 1 | 9 | 0.87 | 12일 16:15 | memory |
| 10 | s-03 | 권도현 | 도 / yellow | google | — | 1, 5, 2, 1 | 9 | 0.86 | 12일 15:20 | jewel |
| 11 | s-19 | 정하은 | 은 / yellow | id | hanbit4-19 | 4, 2, 1, 1 | 8 | 0.84 | 12일 13:05 | memory |
| 12 | s-16 | 장서준 | 서 / yellow | google | — | 1, 4, 2, 2 | 9 | 0.85 | 12일 12:30 | jewel |
| 13 | s-24 | 황수아 | 수 / cobalt | google | — | 3, 2, 1, 1 | 7 | 0.85 | 12일 10:45 | memory |
| 14 | s-18 | 조유나 | 유 / red | id | hanbit4-18 | 3, 1, 2, 1 | 7 | 0.82 | 11일 15:00 | memory |
| 15 | s-20 | 최준우 | 준 / paper | google | — | 2, 0, 1, 3 | 6 | 0.58 | 11일 14:20 | speed (도움 필요) |
| 16 | s-04 | 류건우 | 건 / cobalt | id | hanbit4-04 | 1, 1, 1, 3 | 6 | 0.79 | 11일 13:50 | speed |
| 17 | s-10 | 안주원 | 주 / yellow | id | hanbit4-10 | 1, 3, 1, 1 | 6 | 0.80 | 11일 09:40 | jewel |
| 18 | s-06 | 배시현 | 시 / yellow | google | — | 0, 1, 3, 1 | 5 | 0.77 | 10일 14:10 | listen |
| 19 | s-22 | 홍태오 | 태 / yellow | id | hanbit4-22 | 0, 1, 1, 3 | 5 | 0.78 | 10일 11:25 | speed |
| 20 | s-01 | 강민준 | 민 / cobalt | google | — | 1, 2, 0, 0 | 3 | 0.63 | 10일 10:30 | jewel |
| 21 | s-15 | 임지호 | 지 / red | id | hanbit4-15 | 0, 1, 1, 2 | 4 | 0.74 | 9일 13:15 | speed |
| 22 | s-13 | 오시우 | 시 / paper | id | hanbit4-13 | 0, 0, 0, 0 | 0 | — | — | — |
| 23 | s-21 | 윤지아 | 지 / paper | id | hanbit4-21 | 0, 0, 0, 0 | 0 | — | — | — |
| 24 | s-23 | 한예준 | 예 / paper | id | hanbit4-23 | 0, 0, 0, 0 | 0 | — | — | — |

이 표로 계산하면 나오는 값 (Review가 확인)

- 참여 21 / 24명, 기록 없는 학생 3명
- 평균 정답률 = 참여 학생 21명 정답률의 단순 평균 = 17.22 / 21 = **0.820 → 82%**, 지난주 78% → **▲ 4%p** (`Math.round(현재×100) − Math.round(지난주×100)`)
- 게임별 판 수 합계: memory **46**, listen 44, jewel 43, speed 29 → 가장 많이 한 게임 **카드 뒤집기 46판**
- 많이 한 게임별 학생 수: memory 8, jewel 5, listen 4, speed 4 (동점 없음)
- 도움 필요(60% 미만): 최준우 1명
- 시안의 8명(김하린, 이도윤, 박서아, 최준우, 정하은, 강민준, 윤지아, 한예준)은 이름·아이디·판 수·정답률·마지막 학습·많이 한 게임이 시안과 같다.

### 8.5 이번 주 단어 묶음 ANIMALS 20개 (질문 7)

| # | id | 영어 | 뜻 | | # | id | 영어 | 뜻 |
|---|---|---|---|---|---|---|---|---|
| 1 | w-rabbit | rabbit | 토끼 | | 11 | w-cow | cow | 소 |
| 2 | w-giraffe | giraffe | 기린 | | 12 | w-horse | horse | 말 |
| 3 | w-squirrel | squirrel | 다람쥐 | | 13 | w-duck | duck | 오리 |
| 4 | w-turtle | turtle | 거북 | | 14 | w-frog | frog | 개구리 |
| 5 | w-elephant | elephant | 코끼리 | | 15 | w-monkey | monkey | 원숭이 |
| 6 | w-cat | cat | 고양이 | | 16 | w-lion | lion | 사자 |
| 7 | w-dog | dog | 개 | | 17 | w-tiger | tiger | 호랑이 |
| 8 | w-bird | bird | 새 | | 18 | w-bear | bear | 곰 |
| 9 | w-fish | fish | 물고기 | | 19 | w-zebra | zebra | 얼룩말 |
| 10 | w-pig | pig | 돼지 | | 20 | w-snake | snake | 뱀 |

1–5번은 시안에 나온 단어(오늘의 단어, 자주 틀린 단어)다. 인트로 미리보기 카드의 `apple`은 단어 묶음과 상관없는 꾸밈 그림이라 그대로 둔다(동물 그림은 에셋 승인 뒤에 그린다).

### 8.6 데이터 접근 함수 (`js/services/index.js`가 내보내는 것)

`auth` — 모두 Promise

| 함수 | 입력 | 출력 | 가짜 동작 | 쓰는 곳 |
|---|---|---|---|---|
| `getCurrentUser()` | — | `User \| null` | sessionStorage `funeng.session`(`{ role, userId }`)을 읽어 fixtures에서 찾음 | 라우터 |
| `signInStudentWithGoogle()` | — | `AuthResult` | 0.9초 뒤 s-07로 로그인 | 학생 로그인 |
| `signInStudentWithId({ loginId, password })` | 문자열 2개 | `AuthResult` | 0.4초 뒤 s-07로 로그인(어떤 값이든). 빈 값이면 `{ ok:false, code:'EMPTY' }` | 학생 로그인 |
| `signInTeacherWithGoogle()` | — | `AuthResult` | 0.9초 뒤 t-01 | 교사 로그인 |
| `signInTeacherWithEmail({ email, password })` | 문자열 2개 | `AuthResult` | 0.4초 뒤 t-01. 빈 값이면 `EMPTY` | 교사 로그인 |
| `signOut()` | — | `void` | sessionStorage 지움 | 게임 선택, 대시보드 |

```js
// User
{ role: 'student', id: 's-07', name: '김하린', classId: 'c-01', classLabel: '4학년 2반', school: '한빛초',
  loginType: 'id', loginId: 'hanbit4-07', avatar: { label: '하', color: 'yellow' } }
{ role: 'teacher', id: 't-01', name: '박지수', classIds: ['c-01'], avatar: { label: '박', color: 'cobalt' } }
// AuthResult
{ ok: true, user: User, notice?: string }  |  { ok: false, code: 'EMPTY' | 'WRONG_CREDENTIALS' | 'NETWORK' | 'UNKNOWN' }
```

`data` — 모두 Promise, 깊은 복사본을 돌려줌

| 함수 | 입력 | 출력 | 쓰는 곳 |
|---|---|---|---|
| `getIntro()` | — | `{ season, pack: { code, wordCount }, todayWord: { id, en, ko }, classBestScore }` — `classBestScore`는 gameRecords 중 `score` 최고값(2340) | 인트로 |
| `getStudentHome(studentId)` | id | `{ asOf, student: User, stars, streakDays, pack: { code, wordCount }, mission: { gameId, starMultiplier } \| null, records: { memory, jewel, listen, speed } }` — 각 기록 `{ plays, best: { kind, value, total? } \| null, lastPlayedAt \| null }`, 기록이 없는 게임도 `{ plays: 0, best: null, lastPlayedAt: null }`로 채움 | 게임 선택, 게임 자리 |
| `getTeacherHome(teacherId)` | id | `{ teacher: User, classes: [{ id, label, school, studentCount }] }` | 대시보드 |
| `getClassWeekReport(classId, weekStart?)` | id, `YYYY-MM-DD`(없으면 `asOf`가 든 주의 월요일) | `{ asOf, class: { id, label, school }, range: { start, end }, summary: { totalStudents, activeStudents, avgAccuracy \| null, prevAvgAccuracy \| null, topGame: { gameId, plays } \| null }, rows: [{ student: { id, number, name, loginType, loginId, avatar }, lastPlayedAt \| null, weekPlays, accuracy \| null, topGameId \| null, needsHelp }], hardWords: [{ word: { id, en, ko }, accuracy }] }` — `range.end` = 월요일 + 4일(금), `rows`는 8.4 순서로 정렬해서 줌, `needsHelp = accuracy < HELP_THRESHOLD` | 대시보드 |
| `getWordPack(packId)` | id | `{ id, code, title, words: [{ id, en, ko }] }` — 지금 화면에서는 안 쓰지만 게임 단계용으로 만들어 둔다 | (다음 단계) |

`prefs` — 브라우저에만 저장, 동기 함수

| 함수 | 입력 | 출력 | 동작 |
|---|---|---|---|
| `getPrefs()` | — | `{ practiceMode: false, sound: true }` (기본값) | localStorage `funeng.prefs` 읽기. 읽기 실패(사생활 보호 모드 등)면 기본값 |
| `setPrefs(partial)` | `{ practiceMode? , sound? }` | 합친 결과 | 저장 실패해도 오류 없이 메모리에만 기억 |

다음 단계에서 추가할 함수 (이름만 예약, 지금은 만들지 않음): `data.savePlayResult(play)`, `data.listStudents(classId)`, `data.createStudent(input)`, `data.resetStudentPassword(studentId)`, `data.updateStudent(id, patch)`.

### 8.7 글자 만들기 (`js/lib/format.js`, 모두 Asia/Seoul 기준)

| 함수 | 예 |
|---|---|
| `formatDuration(ms)` | 102000 → "1분 42초", 42000 → "42초", 120000 → "2분" |
| `formatNumber(n)` | 2340 → "2,340" |
| `formatPercent(ratio)` | 0.88 → "88%" (반올림) |
| `formatBest(best, 'cart')` | time → "최고 1분 42초", score → "최고 2,340점", correct → "최고 18/20 정답", null → "아직 기록 없음" |
| `formatBest(best, 'stat')` | "1분 42초" / "2,340점" / "18 / 20" / "—" |
| `formatDaysAgo(iso, asOf)` | 같은 날 "오늘", 하루 전 "어제", 2–6일 전 "N일 전", 그보다 전 "M월 D일", null "아직 없음" |
| `formatLastStudy(iso, asOf)` | 같은 날 "오늘 09:12", 하루 전 "어제 16:40", 그보다 전 "11월 11일", null "—" |
| `formatWeekRange(range)` | "11월 9일(월) – 11월 13일(금)" |
| `formatPlays(n)` | "12번" (게임 선택), `formatGames(n)` "14판" (대시보드) |

날짜 비교는 두 시각을 Asia/Seoul의 `YYYY-MM-DD`로 바꾼 뒤 날 수 차이로 계산한다(기기 시간대가 달라도 같은 결과).

---

## 9. 접근성·반응형·움직임 기준

### 9.1 접근성

1. 글자 대비 4.5:1 이상 — DESIGN.md 색 표 그대로. 빨강·노랑·초록 위 글자는 검정, 코발트·밤색 위만 흰색.
2. 누를 곳 44×44px 이상, 진짜 `button` / `a` / `input`. 정해진 곳으로 가는 이동은 `a`, 동작(로그아웃·고르기·스위치·로그인)은 `button`. START처럼 고른 게임에 따라 가는 곳이 바뀌는 버튼은 시안대로 `button`.
3. 키보드만으로 인트로 → 학생 로그인 → 게임 선택 → START → 게임 고르기 → 로그아웃, 인트로 → 교사 로그인 → 대시보드(거르기·발음 듣기) → 로그아웃을 끝까지 할 수 있다.
4. 포커스: 4px 코발트 외곽선, 4px 띄움. 밤색 창 안은 노랑. `h1[tabindex="-1"]:focus`는 외곽선 없음(화면 바뀔 때 옮겨 간 포커스용).
5. 화면마다 `h1` 하나: 인트로 "Fun English", 학생 로그인 "학생 로그인", 교사 로그인 "선생님 로그인", 게임 선택 "오늘은 어떤 게임?", 게임 자리 게임 이름, 대시보드 "4학년 2반 학습 기록", 길을 잃었어요 "길을 잃었어요". 그 아래 구역은 `h2`(READY 게임 이름, 요약 칸 제목, 표 제목(sr-only), 자주 틀린 단어).
6. 화면이 바뀌면 `document.title`이 바뀌고(`○○ · Fun English`), `h1`로 포커스가 간다(첫 화면 제외).
7. 영어 단어에는 `lang="en"`. `<html lang="ko">`.
8. 정답·오답·오류·상태는 색 + 아이콘 + 문장. 스위치는 "켜짐/꺼짐" 글자, 도움 필요는 깃발 아이콘 + 글자, 기록 없음은 점선 태그 + 글자.
9. 꾸밈(망점, 스티커, 띠, 미리보기 창 안쪽, 아바타, 게임 그림)은 `aria-hidden="true"`.
10. 깜빡임은 초당 3회 이하(게임 자리 커서는 초당 1회).
11. 건너뛰기 링크가 첫 번째 탭 위치.
12. `<noscript>`: "이 게임은 자바스크립트를 켜야 열려요."

### 9.2 반응형

- 확인 너비: **360 / 768 / 1280px** (시안의 기준값 1380 · 1100 · 900 · 700 · 640 · 480 · 400px 유지).
- 어느 너비에서도 **화면 전체 가로 스크롤 없음**(`document.documentElement.scrollWidth <= window.innerWidth`). 대시보드 표만 자기 영역 안에서 옆으로 넘긴다.
- `min-height: 100dvh`(지원 안 하면 `100vh`).
- 화면별 바뀌는 점은 7장 각 화면의 "반응형"을 따른다.

### 9.3 움직임

| 움직임 | 시간 | 움직임 줄이기 켜면 |
|---|---|---|
| 버튼·카트리지 올림/누름 | 120ms | 즉시(1ms) |
| 스티커·체크·말풍선 튀어나오기 | 240ms, `--pop` | 멈춤(바로 보임) |
| 오류 알림 흔들림 | 320ms | 멈춤 |
| 주 버튼 흐르는 빛(올렸을 때) | 0.7s | 숨김 |
| 선택된 카트리지 빛 | 8초마다 | 숨김 |
| 인트로 검은 띠 흐름 | 48초 한 바퀴 | 멈춤 |
| 토스트 나타남 | 240ms | 즉시 |
| 게임 자리 커서 깜빡임 | 1초 | 멈춤(계속 보임) |
| READY로 스크롤(1100px 이하) | 부드럽게 | 즉시 |

`base.css`에 시안 386–389줄 규칙을 그대로 두고, 새 애니메이션(커서)도 포함되는지 확인한다. 자바스크립트는 `matchMedia('(prefers-reduced-motion: reduce)')`로 스크롤 방식을 고른다(`ctx.reduceMotion`).

### 9.4 터치 기기

- 올림 효과는 `@media (hover: hover)` 안에서만.
- iOS Safari에서 누름(`:active`) 효과가 보이도록 `app.js`에서 `document.addEventListener('touchstart', () => {}, { passive: true })`.

### 9.5 발음 듣기 (`ui/speech.js`)

- `speak(word)`: `speechSynthesis`가 없으면 토스트. 있으면 이전 소리 취소 → `SpeechSynthesisUtterance(word)`, `lang='en-US'`, `rate=0.85`, en-US 목소리가 있으면 그것을 고른다.
- 발음 듣기는 학습 내용이므로 **효과음 스위치와 상관없이** 항상 소리 난다.

---

## 10. Build 작업 순서

각 단계가 끝나면 로컬 서버(3.7절)로 열어 콘솔 오류가 없는지 보고 다음으로 간다.

1. **뼈대** — `.nojekyll`, `.gitignore`, `assets/favicon.svg`, `index.html`(글꼴, CSS 링크, 그림 모음, 건너뛰기 링크, `#app`, 토스트, `<noscript>`, `<script type="module" src="js/app.js">`), `css/tokens.css`, `css/base.css`.
2. **도구** — `lib/html.js`, `lib/format.js`, `ui/toast.js`, `ui/speech.js`, `content/games.js`.
3. **데이터 한 겹** — `services/mock/fixtures.js`(8.3–8.5 그대로), `services/mock/auth.js`, `services/mock/data.js`(집계 계산 포함), `services/prefs.js`, `services/index.js`. 브라우저 콘솔에서 `getClassWeekReport('c-01')` 결과가 8.4절의 계산 값과 같은지 확인.
4. **라우터** — `routes.js`, `router.js`, `app.js`. 화면 모듈은 처음엔 `h1`만 있는 빈 모듈로 두고 주소 이동·로그인 확인·없는 주소·제목·포커스를 먼저 확인.
5. **공통 CSS** — `components.css`, `bars.css` (6.2절 표대로 옮기기 + 6.2절 "고쳐야 하는 곳"), `ui/parts.js`.
6. **화면** — 인트로 → 학생 로그인(`ui/login-form.js` 포함) → 교사 로그인 → 게임 선택 → 게임 자리 → 대시보드 → 길을 잃었어요. 화면마다 시안과 나란히 열어 비교.
7. **마무리** — 360 / 768 / 1280px 확인, 키보드만으로 흐름 확인, 움직임 줄이기 확인, `README.md`에 3줄 추가, 11장 목록을 스스로 한 번 훑기.

Build가 하지 않는 것: git 커밋·푸시(Embed 단계), `design/`·`CLAUDE.md`·`instructions/`·`spec.md` 수정, 외부 라이브러리 추가.

---

## 11. Review 검증 목록

준비: 프로젝트를 임시 폴더에 복사해 `python3 -m http.server 8000`으로 띄움(Review 지침 참고) → `http://localhost:8000/`. 시안은 `http://localhost:8000/design/mockup.html`. 화면마다 "통과 / 실패(이유)"를 `review.md`에 적는다.

### A. 구조·배포

1. `index.html`, `.nojekyll`, `assets/favicon.svg`가 루트에 있고 4장 구조와 같다.
2. `index.html`·CSS·JS 어디에도 `/`로 시작하는 경로(`href="/…"`, `src="/…"`, `url(/…)`, `import '/…'`)가 없다.
3. 첫 로드부터 모든 화면을 돌 때까지 콘솔 오류 0개, 네트워크 404 0개(탭 아이콘 포함).
4. 외부 요청은 `fonts.googleapis.com`, `fonts.gstatic.com`뿐이다.
5. `git diff --stat`에 `design/`, `CLAUDE.md`, `instructions/`, `spec.md` 변경이 없다.

### B. 라우팅

6. 5.1절의 주소를 하나씩 직접 열면 해당 화면이 나온다(보호된 주소는 먼저 로그인).
7. 학생으로 로그인한 뒤 `#/select/jewel`, `#/play/speed`에서 새로고침해도 같은 화면(보석 게임 선택됨 / 스피드 퀴즈 자리)이다. 교사로 로그인한 뒤 `#/dashboard` 새로고침도 같다.
8. 브라우저 뒤로·앞으로 가기가 5.4절 표대로 움직인다. 로그인 성공 뒤 뒤로 가기를 누르면 로그인 폼이 아니라 그 전 화면(인트로)이 나온다.
9. 게임 선택에서 카트리지를 여러 번 바꿔도 `history.length`가 늘지 않고, 주소는 `#/select/<마지막 게임>`이다.
10. START → `#/play/<게임>` → "게임 고르기" → `#/select/<같은 게임>`, 그 카트리지가 선택돼 있다.
11. 5.5절 표의 주소마다 결과가 같다(`#/nope`, `#intro`, `#/play/abc` → 길을 잃었어요 / `#/select/abc` → 게임 선택 + 주소 `#/select` / `#/SELECT/` → 게임 선택).
12. 새 탭에서 로그인 없이 `#/select`, `#/play/memory` → 학생 로그인 + "먼저 로그인해 주세요." / `#/dashboard` → 교사 로그인 + 같은 토스트. 학생으로 로그인한 상태에서 `#/dashboard` → 교사 로그인.
13. 로그아웃 뒤 `#/select`를 열면 다시 학생 로그인으로 간다.
14. 화면이 바뀌면 `document.title`이 9.1절대로 바뀌고, 포커스가 `h1`에 있으며, 페이지 맨 위가 보인다.

### C. 화면별

15. **인트로**: 띠 글자가 `SEASON 1 · 4 GAMES · WORD PACK: ANIMALS · 20 · TODAY'S WORD: RABBIT 토끼 · CLASS BEST: 2,340 PTS`. 아래 띠 "rabbit 토끼 / 이번 주 단어 20개 · 게임 4가지". 듣기 버튼이 소리를 낸다(또는 미지원 토스트).
16. **학생 로그인 빈 칸**: 아무것도 안 쓰고 시작하기! → 알림 "아이디와 비밀번호를 모두 적어 주세요."가 흔들리며 나타나고, 두 칸 모두 `aria-invalid="true"`, 포커스가 아이디 칸. 아이디만 쓰고 다시 → 비밀번호 칸만 `true`, 포커스가 비밀번호 칸.
17. **학생 로그인 로딩**: 구글 버튼을 누른 직후 `aria-busy="true"`, 글자 "구글에 연결하는 중…", 스피너 보임 → 약 0.9초 뒤 7.2절 토스트와 함께 `#/select`. 로딩 중 여러 번 눌러도 한 번만 이동.
18. **보기/숨기기**: 비밀번호 칸 `type`이 `password` ↔ `text`, 버튼 글자 "보기" ↔ "숨기기", `aria-pressed` 바뀜.
19. **교사 로그인**: 빈 칸 문장 "이메일과 비밀번호를 모두 입력해 주세요.", 구글·이메일 둘 다 `#/dashboard`로, "비밀번호를 잊었어요" → 토스트.
20. **게임 선택 기본**: 듣고 고르기가 선택돼 있고 미션 스티커가 붙어 있다. 플레이어 "김하린 · 4학년 2반 · hanbit4-07", 별 128, 5일 연속.
21. **카트리지 기록**: 7.4절 표와 같다(최고 1분 42초 / 최고 2,340점 / 최고 18/20 정답 / 아직 기록 없음).
22. **READY**: 각 카트리지를 누르면 테마 색·라벨·이름·그림·설명·3단계·기록 3칸이 그 게임 것으로 바뀐다. 스피드 퀴즈만 첫 도전 띠가 보이고 기록 칸이 "— · 0번 · 아직 없음".
23. **스위치**: 연습 모드를 켜고 효과음을 끈 뒤 새로고침 → 그대로 유지. 게임 자리 화면의 "고른 설정" 칩도 "연습 모드 켜짐 · 효과음 꺼짐".
24. **게임 자리 4종**: 7.6절 표의 창 이름·라벨·h1·준비 문장이 맞고, 망점 원과 창 이름 칸 색이 게임 색이다.
25. **대시보드 요약**: 21 / 24명(칸 21개 채움), "3명은 이번 주 기록이 없어요", 82%, "▲ 지난주보다 4%p", 카드 뒤집기 46판, 범위 "이번 주 · 11월 9일(월) – 11월 13일(금)", 메뉴 학생 수 24.
26. **대시보드 표**: 24줄, 8.4절 순서, 시안에 있던 8명의 값이 시안과 같다. 최준우만 "도움 필요". 마지막 3줄은 흐린 "이번 주 기록 없음".
27. **거르기**: 전체 24 / 카드 뒤집기 8 / 보석 게임 5 / 듣고 고르기 4 / 스피드 퀴즈 4, 아래 "24명 중 N명 표시"가 맞게 바뀐다.
28. **자주 틀린 단어**: giraffe 54%, squirrel 61%, turtle 68%, elephant 72% 순서, 스피커 버튼마다 `aria-label`.
29. **학생 아이디 관리 / 만들기**: 토스트 "학생 아이디 관리는 다음 단계에서 만들어요."
30. **길을 잃었어요**: `LOST.EXE`, "길을 잃었어요", 처음으로 → 인트로.

### D. 데이터 한 겹

31. `js/screens/`, `js/ui/`, `js/router.js`, `js/app.js`에서 `services/mock`을 가져오는 곳이 없다(`grep -rn "services/mock\|/mock/" js/screens js/ui js/router.js js/app.js` 결과 없음).
32. `js/screens/`, `js/ui/`, `js/router.js`, `js/app.js`에 `localStorage`, `sessionStorage`, `fetch(`가 없다.
33. `auth`·`data` 함수가 모두 Promise를 돌려준다. 받은 값을 고쳐도 다음 호출 결과가 바뀌지 않는다(깊은 복사).
34. fixtures에 "1분 42초", "오늘 09:12" 같은 꾸민 글자가 없다(숫자·ISO 시각만). 비밀번호 필드가 없다.
35. 기기 시간대를 바꿔도(예: 브라우저 시간대를 UTC로) "오늘 09:12", "3일 전" 같은 글자가 같다. (어려우면 `format.js`가 `timeZone: 'Asia/Seoul'`을 쓰는지 코드로 확인)

### E. 안전·공개 저장소

36. 화면 마크업이 `html`` `로 만들어진다. `innerHTML`에 문자열을 직접 이어 붙이는 곳이 없다(`grep -rn "innerHTML" js`로 확인, 모두 `String(html…)`).
37. 인라인 이벤트(`onclick=` 등)가 없다.
38. API 키·비밀번호·토큰처럼 보이는 값이 없다. `.gitignore`에 `.env`, `.env.*`, `*.local.*`, `.DS_Store`가 있다.
39. 가짜 데이터의 이름이 8.4절의 지어낸 이름뿐이다.

### F. 반응형

40. 360 / 768 / 1280px에서 화면 7종 모두 가로 스크롤 없음(`document.documentElement.scrollWidth <= innerWidth`), 글자·버튼이 겹치거나 잘리지 않는다.
41. 1100px 이하 게임 선택에서 카트리지를 누르면 READY가 보이게 스크롤된다.
42. 대시보드 표는 360px에서 표 영역 안에서만 옆으로 넘어간다.

### G. 접근성

43. 키보드만으로 9.1절 3번의 두 흐름을 끝까지 할 수 있고, 모든 포커스가 보인다.
44. 첫 Tab이 "본문으로 건너뛰기"이고, 누르면 주소가 바뀌지 않고 `main`으로 포커스가 간다.
45. 화면마다 `h1`이 정확히 하나, 렌더된 문서에 같은 `id`가 두 번 나오지 않는다.
46. 누를 수 있는 모든 것이 44×44px 이상(DevTools로 상단 바 버튼·스피커·거르기 칩·비밀번호 보기 확인).
47. 알림이 `role="alert"`이고 오류일 때 문장이 들어간다. 잘못된 칸에 `aria-describedby`가 있다.

### H. 움직임

48. 움직임 줄이기를 켜면(DevTools 렌더링 → `prefers-reduced-motion: reduce`) 띠 흐름, 흐르는 빛, 튀어나오기, 흔들림, 커서 깜빡임이 모두 멈춘다. (켤 수 없으면 `base.css` 규칙으로 확인)
49. 터치 기기 흉내(DevTools 기기 모드)에서 버튼을 누른 뒤 떠 있는 상태로 남지 않는다.

### I. 디자인 일치

50. 1280px에서 시안과 앱의 화면 5개를 나란히 캡처해 비교 — 13장에 적힌 차이 말고는 색·글꼴·선·그림자·간격이 같다.
51. `tokens.css` 색 값이 DESIGN.md 색 표와 같다. 새 hex 색은 6.1절 "새로" 항목뿐이다.
52. `.sheen`은 학생 로그인(인트로), 시작하기!, START 세 곳에만 있다.
53. 마스코트 비트는 학생 로그인에만 나온다. 이모지 아이콘이 없다.

---

## 12. 사용자가 정할 것

> 모두 추천대로 하려면 **"모두 추천대로"** 라고만 답해 주셔도 됩니다. 바꾸고 싶은 번호만 따로 말씀해 주세요.

1. **만드는 방식** — 추천: **빌드 없이 HTML·CSS·자바스크립트 파일 그대로.** GitHub Pages에 올리면 바로 열리고, 설치할 도구가 없어 고치기 쉽습니다. 대안: Vite 같은 빌드 도구 + GitHub Actions 자동 배포(설치·설정이 늘고 Pages 설정을 바꿔야 함). (3.1절)
2. **화면 주소 방식** — 추천: **해시 주소** (`…/card-lab1/#/select`). 어느 화면에서 새로고침하거나 링크를 보내도 GitHub Pages에서 깨지지 않습니다. 시안에서 이미 확인한 방식입니다. 대안: 화면마다 HTML 파일 따로. (3.2절)
3. **게임 자리 화면 모양** — 추천: **A안** — 게임 그림 + "준비 중" 스티커 + "COMING SOON" + 놀이 방법 3단계 + 고른 설정 + "게임 고르기로" 버튼. 대안: B안(A안 + 흐린 게임 판 미리보기), C안(자리 화면 없이 시안처럼 알림만). (7.6절)
4. **로그인하지 않고 주소로 바로 들어오면** — 추천: **로그인 화면으로 보냄.** 가짜 로그인 상태는 탭을 닫을 때까지 기억해서 새로고침해도 그대로입니다. 대안: 이번 단계에서는 막지 않고 누구나 모든 화면을 바로 열 수 있게(예시 학생·선생님으로 자동 표시). (5.3–5.5절)
5. **마스코트 '비트'** — 추천: **그대로 둠** (학생 로그인 화면에만). 대안: 빼기, 또는 다른 캐릭터로 바꾸기(새 그림 필요).
6. **보석 게임의 영어 학습 방식** — 추천: **'단어 보석'** — 판에 영어 단어가 적힌 보석이 섞여 있고, 그 보석을 포함해 3개 이상 맞추면 발음과 뜻이 나오며, 목표 단어를 다 모으면 클리어. 시안에서 승인된 설명 그대로이고 그림 에셋이 따로 필요 없습니다. 대안: 그림 보석(같은 그림 3개를 맞추면 그 단어가 나옴, 동물 그림 20장 필요), 보상 퀴즈(평범한 보석 맞추기 + 콤보 때 짧은 단어 퀴즈). 이번 단계에서는 설명 문구에만 쓰이고, 판 크기·목표 수 같은 세부 규칙은 게임 단계에서 정합니다.
7. **이번 주 단어 묶음** — 추천: **ANIMALS 20개** (8.5절 목록: rabbit, giraffe, squirrel, turtle, elephant, cat, dog, bird, fish, pig, cow, horse, duck, frog, monkey, lion, tiger, bear, zebra, snake)를 가짜 데이터로 사용. 대안: 다른 주제나 개수(목록을 주시면 바꿉니다).
8. **가짜 학생·선생님 이름과 숫자** — 추천: **시안의 지어낸 이름·숫자를 그대로 쓰고, 표를 24명으로 채움** (새로 16명도 모두 지어낸 이름, 8.4절). 시안의 "24명 중 8명 표시"는 실제 앱에서는 어색해서 24명을 다 보여 줍니다. 대안: 시안처럼 8명만. 어느 쪽이든 공개 저장소라 실제 학생 이름은 넣지 않습니다.

---

## 13. 시안과 달라지는 점

| # | 시안 | 앱 | 이유 |
|---|---|---|---|
| 1 | 주소 `#intro`, `#student`, `#teacher`, `#select`, `#dashboard` | `#/`, `#/login/student`, `#/login/teacher`, `#/select(/:game)`, `#/dashboard`, `#/play/:game` | 게임 이름 같은 값을 주소에 담고 없는 주소를 구별하기 위해 |
| 2 | 오른쪽 아래 "시안 화면" 탐색 도구 | 없음 | 시안 전용 도구 |
| 3 | 오늘의 단어 띠 오른쪽 여백 180px, 토스트 `bottom: 84px` | 여백 없음, 토스트 `bottom: 24px` | 탐색 도구 자리였음 |
| 4 | START → 토스트 "시안은 여기까지예요" | START → 게임 자리 화면 | 이번 단계 범위 |
| 5 | 없음 | 게임 자리 화면 4종, 길을 잃었어요·오류 화면 | 이번 단계 범위, 없는 주소 처리 |
| 6 | 대시보드 표 8줄, "24명 중 8명 표시" | 24줄 전부, 최근 학습 순 + 기록 없는 학생 맨 아래 | 거르기 숫자와 요약 숫자가 실제로 맞게 (질문 8) |
| 7 | 값이 마크업·`GAMES` 안에 글자로 박혀 있음 ("1분 42초", "오늘 09:12") | 가짜 데이터는 `fixtures.js`에 숫자·시각으로, 글자는 `format.js`가 만듦 | 나중에 DB로 바꾸기 쉽게 |
| 8 | 로그인 상태 없음, 로그아웃은 인트로 링크 | 가짜 로그인 상태(탭 동안), 로그아웃은 버튼 + 토스트 | 새로고침 유지, 보호 주소 처리 (질문 4) |
| 9 | 구글 로그인 토스트 "시안이라 바로 넘어가요…" | "체험 화면이라 바로 넘어가요…" + 아이디·이메일 로그인에도 예시 사용자 안내 토스트 | 어떤 아이디로 들어가도 '김하린'이 나와서 헷갈리지 않게 |
| 10 | 시작하기!·대시보드로 가기에 로딩 상태 없음 | 0.4초 "들어가는 중…" 로딩 | 데이터 한 겹이 비동기라 두 번 누르기 방지 |
| 11 | 알림이 처음부터 `role="alert"`로 숨어 있다가 보임 | 빈 알림에 오류 때 문장을 넣음 + 칸에 `aria-describedby` | 화면 낭독기가 확실히 읽도록 |
| 12 | 화면 제목이 `h2`(인트로만 `h1`) | 화면마다 `h1` 하나, 모양은 같음 | 접근성 |
| 13 | `:hover` 효과가 모든 기기에 | `@media (hover: hover)`에서만 + iOS 누름 보정 | 태블릿에서 눌렀다 뗀 뒤 떠 있는 채로 남는 문제 |
| 14 | 밤색 창 안 포커스도 코발트 | 노랑 | 밤색 위 코발트는 잘 안 보임 |
| 15 | 보조 색 5개(`#ffe1d6`, `#fff4ef`, `#faf5ea`, `#6b6253`, `#0d0b14`)가 CSS에 흩어져 있음 | 같은 값을 토큰으로 묶음 | 토큰 한곳 관리 |
| 16 | 카트리지 모서리 14px(위)·6px(아래) — DESIGN.md에는 12px | 시안 값 14px 유지(`--r-cart`) | 승인된 모양 그대로. DESIGN.md 숫자만 다름 |
| 17 | 고른 카트리지·스위치 상태가 새로고침하면 처음으로 | 카트리지는 주소에, 스위치는 브라우저에 기억 | "새로고침해도 같은 화면" |
| 18 | 없음 | "본문으로 건너뛰기" 링크, `<noscript>` 안내, 탭 아이콘 | 접근성, 배포 |
| 19 | 화면 5개가 한 HTML에 모두 있고 숨김·보임 전환 | 한 번에 한 화면만 그림 (모양은 같음) | 화면별 파일로 나눠 관리 |
| 20 | 미션 sr 글 "별 두 배" | "별 2배" (숫자는 데이터에서) | 배수가 데이터로 바뀌므로 |

### Review 뒤에 바뀐 점 (2026-11-14, review.md 반영)

| # | spec 원래 값 | 바뀐 값 | 이유 |
|---|---|---|---|
| 21 | 게임 자리 화면: 900px 이하에서 한 칸 | **1100px 이하에서 한 칸** (창 안 그림/글 한 칸은 900px 그대로) | 901–1100px에서 글 칸이 좁아 제목이 창 밖으로 나감. 게임 선택 화면과 같은 기준 |
| 22 | `COMING SOON_` 줄바꿈 허용, 크기 28px | 줄바꿈 막음, 480px 이하 20px | 좁은 폭에서 두 줄로 꺾임 |
| 23 | 인트로 "게임 4가지" 스티커 위치 시안 값 | 900px 이하에서 화면 안쪽으로 이동 | 한 칸 배치에서 왼쪽이 잘림 |
| 24 | 발음: en-US 목소리 | en-US 기본 목소리 → 믿을 만한 목소리 → 없으면 브라우저 기본. 장난감 목소리 제외 | 첫 en-US 목소리가 장난감 목소리(Albert)로 골라짐 |

---

## 14. 학생 로그인 단순화 + 구글 시트 기록 (2026-12-01 요청, 사용자 승인)

### 사용자 결정
- 구글 로그인은 정상 동작하지 않아 **뺀다**. 학생은 **학년·반·번호만** 고르고 들어간다(비밀번호 없음). 학생 ID = `학년-반-번호` (예: `4-2-07`).
- 게임 결과는 **구글 시트**에 쌓는다. 연결 방식은 사용자가 **Google AI Studio 앱(Build, 서버 포함)** 을 골랐다.
- 교사 대시보드는 **시트 기록을 읽어 앱 안 표로** 보여 준다.

### 화면·기능
1. 학생 로그인(#/login/student): 학년(3~6)·반(1~12)·번호(1~40) 선택 → `시작하기!`. 구글 버튼·아이디·비밀번호 칸 삭제. 이 기기에 마지막 선택을 기억.
2. 게임 결과 보내기: 카드 뒤집기(이미 있음)·보석 게임(새로 추가) 모두 단계가 끝날 때 한 줄 기록.
   - 보내는 값: 시간, 학생 ID, 게임(memory/jewel), 학기·단계(또는 보석 미션), 점수, 성공/실패, 걸린 시간·움직임 수
   - 인터넷이 끊기면 이 기기에 모아 두었다가 다음에 보냄(카드 뒤집기 방식 그대로).
3. 교사 로그인(#/login/teacher): 구글·이메일 로그인 대신 **교사 코드 1개**(서버 비밀값과 비교).
4. 교사 대시보드: 서버에서 기록을 받아 학생별 요약(최근 학습, 판 수, 최고 점수, 많이 한 게임)과 반 필터를 보여 줌. 서버 주소가 비어 있으면 지금처럼 예시 데이터.
5. 서버 주소는 `config.js` 한 곳에만 적는다(`RECORD_URL`). 게임 화면은 같은 주소를 쓴다.

### 서버(AI Studio 앱) 구조
- AI Studio Build의 서버(Node.js)에 API 두 개: `POST /api/record`(기록 한 줄 추가), `GET /api/records?code=교사코드`(전체 기록).
- 주의: AI Studio의 Sheets 연동 기본값은 **앱을 쓰는 사람이 각자 구글 로그인**해서 자기 시트에 쓰는 방식이다. 학생은 로그인하지 않으므로, 서버가 **선생님 시트 1개에 대신 쓰도록** 선생님이 한 번만 권한을 주는 방식(서비스 계정을 시트에 공유하거나, 선생님 계정 1회 승인)으로 설정해야 한다.
- 배포는 AI Studio → Cloud Run. Google Cloud 결제 계정 연결이 필요할 수 있다.
- 대안: 같은 API를 Apps Script 웹 앱으로 만들면 결제·서버 없이 바로 쓸 수 있다(게임 쪽 코드는 그대로).

### 하지 않는 것
- 학생 개인정보를 담지 않으려는 것이 이 방식의 목적이다(사용자). 이름·계정은 받지도 저장하지도 않고, 학년·반·번호만 쓴다. 예시 데이터도 번호로만 표시한다.
- 교사는 별도 교사 로그인(교사 코드)으로 들어가고, 대시보드는 학생별 차트 + 목록 조합으로 만든다(사용자 추가 요청).

---

## 15. 03 듣고 고르기 → 03 듣고 쓰기(Listen & Type) 새로 만들기 (2026-12-02 요청, 사용자 승인)

### 사용자 요구
1. 하늘에서 비슷한 단어 3~4개가 **같은 줄(뭉치)** 로 내려온다.
2. 내려오는 동안 **정답 단어를 영어 음성**으로 읽어 준다.
3. 정답 영어 단어를 **입력**하면 그 뭉치가 **한꺼번에** 사라진다.
4. 뭉치 종류는 3가지: ① 영어 단어 ② 관련 그림 ③ 한글 뜻. 그림으로 나타내기 어려운 단어는 그림 뭉치를 만들지 않는다.
5. 뭉치를 **누르면(터치) 다시 들려준다.**
6. 그림은 **Canva**로 만든다.

### 판단: 가능
- 음성: 브라우저 내장 음성(Web Speech API, en-US). 크롬북·윈도우·아이패드 대부분 지원. 영어 음성이 없는 기기는 안내 + 음성 대신 철자 힌트.
- 단어: 학기별 80개(`memory/words.js`)를 함께 쓴다. 비슷한 단어는 철자·소리가 비슷한 것(첫 글자·길이·편집 거리)을 같은 학기에서 고르고, 모자라면 다른 학기에서 채운다. 그림·한글 뭉치는 같은 학기의 다른 단어 그림·뜻을 섞는다.
- 그림: Canva로 같은 화풍(둥근 스티커 일러스트)의 PNG를 만들어 `memory/images/영어단어.png`로 넣는다 → 카드 뒤집기 그림 카드도 이모지 대신 이 그림을 자동으로 쓴다. 대상은 그림이 뚜렷한 명사·동작 약 70개, 나머지(예: buy, make, open)는 그림 뭉치 없이 영어·한글 뭉치만.
- 기록: 결과를 같은 서버로 보낸다. **서버 `GAMES`에 'listen'을 추가해 AI Studio에서 다시 배포해야 한다**(선생님 작업 1회).

### 화면·규칙(초안)
- 뭉치 = 같은 높이에서 나란히 내려오는 3~4장. 그중 1장이 정답, 나머지는 비슷한 단어.
- 정답 입력: 화면 아래 입력칸 + 큰 알파벳 화면 키보드(태블릿에서 한글 자판 문제 방지). Enter 또는 자동 판정.
- 맞히면 뭉치 전체가 터지며 점수, 틀리면 칸 흔들림. 뭉치가 바닥에 닿으면 하트 -1(하트 3개).
- 단계: 1단계 뭉치 3장·느리게 → 5단계 4장·빠르게·동시에 2뭉치.
- 끝나면 맞힌 단어·놓친 단어 목록과 발음 다시 듣기.

### 사용자 결정 (2026-12-02)
1. 이름: **듣고 쓰기 (Listen & Type)** 로 바꾼다.
2. 그림·한글 뭉치일 때도 입력하는 답은 **들은 영어 단어**다.
3. 추가 기능 6가지 모두 넣는다: 화면 알파벳 키보드, 하트 3개·5단계, 🐢 천천히 듣기(0.7배), 첫 글자 힌트(점수 감점), 끝난 뒤 맞힌·놓친 단어 복습(눌러서 듣기), 놓친 단어 기록 → 대시보드 '자주 틀린 단어'.
4. Canva 그림은 **그림이 뚜렷한 70개**만 먼저 만든다(명사 60 + 동작 10: run jump swim fly climb sing eat sleep drink ride). 그림 없는 10개: read write draw sit open cook wash wear buy make.

---

## 16. 04 스피드 퀴즈 (Speed Quiz) — A안 4지선다 타임어택 + 콤보 (2026-12-02 사용자 선택·승인)

### 핵심
- 보자마자 뜻을 떠올리는 **순발력** 게임. 한 판 60초 동안 최대한 많이 맞힌다.
- 화면 가운데 문제 카드 1장 + 아래 큰 보기 버튼(1단계 3개, 2단계부터 4개).
- 문제 유형 4가지 무작위: ① 영어 → 한글 뜻 고르기 ② 영어 → 그림 고르기(그림 있는 단어만) ③ 그림·한글 → 영어 고르기 ④ 🔊 소리 → 그림(없으면 영어) 고르기.
- 콤보: 연속 정답마다 배수 ×1 → ×2(3콤보) → ×3(6콤보). 5콤보마다 +3초. 오답은 콤보 끊김, -2초.
- 피버 타임: 10콤보면 5초간 점수 2배, 반짝이는 배경.
- 단계 5개: 1단계 보기 3개·학기 단어 → 5단계 보기 4개·철자 비슷한 함정 보기(cat·cut·cap)·문제당 제한 3초 표시.
- 끝난 화면: 맞힌 개수, 최고 콤보, 점수, 틀린 단어 다시 보기(눌러서 발음 듣기), 다시 하기·다음 단계.
- 단어·그림·음성은 다른 게임과 같은 것(`memory/words.js`, `memory/images/`, 브라우저 영어 음성). 터치만으로 할 수 있게(키보드 1~4 단축키도).
- 기록: `game:'speed'`, 점수·성공(목표 개수 이상)·맞힌 수·틀린 단어(`missed`)를 같은 서버로 → 대시보드 '자주 틀린 단어'에 반영. 서버 `GAMES`에 'speed' 추가(재배포 필요).

## 17. 5·6학년 단어 확장 (2026-12-04 요청, 사용자 승인: 17.9 추천안 9개 그대로)

> 요청(2026-12-04): "좋아. 바꿔줘. 그리고 이 단어를 넣어서 게임을 어떻게 확장할지 계획을 세워줘."
> 확정 단어표: `/mnt/project-files/plans/words-grade5-6-proposal.md` 2장(80개)
> 교육과정 대조: `/mnt/project-files/plans/elementary-basic-words-2022.md` 4장
> 함께 맞춘 계획: `/mnt/project-files/plans/spec-teacher-words.md` 10장(단어 한 겹 약속, 아직 사용자 승인 전)
> 줄 번호는 커밋 `de02546` 기준이다. 앱은 실제로 띄워 보지 않았고 코드만 읽었다. 확인하지 못한 것은 "추측"이라고 적었다.

### 17.0 한눈에 보기 (추천안)
- **단어 데이터**
  - `memory/words.js`에 `"5-1"`~`"6-2"` 네 묶음을 지금 모양 그대로 더한다.
  - 항목은 `["영어","뜻","이모지"]`이고, 칸은 늘리지 않는다.
- **학기 목록**
  - 4곳에 따로 고정된 학기 목록을 없앤다: memory·listen·speed의 `SEMS`, 대시보드 `MEMORY_SEMS`.
  - 대신 공통 단어 한 겹 `js/lib/words.js`(`window.FunEngWords`)에서 읽는다.
  - spec-teacher-words 10장 약속을 따르고, 학년 묶음 함수 몇 개만 덧붙인다.
- **학기 고르기 화면(B안)**
  - 학기 카드 위에 "3·4학년 | 5·6학년" 묶음 단추를 둔다.
  - 로그인 학년의 묶음이 먼저 열린다. 다른 묶음도 누르면 볼 수 있다.
  - 학기 카드 4장의 배치는 지금 그대로다.
- **색**
  - 5·6학년 학기 색 4개를 더한다: 복숭아, 하늘(새 색), 라벤더, 라임(새 색).
  - 8개 학기 모두 대비 기준을 넘도록 글자색을 맞춘다.
- **보석 게임**
  - 기본 단계 31~50을 더한다. 5·6학년 단어 20단계다.
  - 9글자 이상인 scientist, restaurant는 보석 게임에서만 뺀다.
- **듣고 쓰기·스피드 퀴즈**
  - 새 단어 80개의 '비슷한 철자' 목록과 '한 문제에 함께 내지 않는 짝'을 데이터로 더한다.
  - 같은 학기에서 오답을 뽑는 지금 규칙은 8개 학기에서도 맞다.
- **그림**
  - 기존 화풍으로 만든다. 비교 형용사 10장은 선생님이 확인한 뒤에 넣는다.
  - 그림이 없어도 먼저 배포할 수 있다. 카드 뒤집기는 이모지를 보여 주고, 듣고 쓰기·스피드 퀴즈는 글자 문제만 낸다.
- **기록 서버**
  - 고칠 것도, 다시 배포할 것도 없다.
  - 학기 규칙 `^([1-6]-[12])?$`가 이미 5-1~6-2를 받는다(17.6).

### 17.1 지금 구조 (코드로 확인한 사실)

#### 단어·그림 데이터
- **`memory/words.js`**
  - `window.WORDS = { "3-1": [[영어, 뜻, 이모지], ...], ... }` 모양이다. 학기 4개 × 20개 = **80개**.
- **그림 파일**
  - `memory/images/<영어>.png` 70장이 있다.
  - 그림이 없는 단어는 10개다: read, write, draw, sit, open, cook, wash, wear, buy, make.
  - 제안서 1장의 "기존 3·4학년 70개"는 그림 수다. 단어는 80개다.
  - 새 80개를 기존 80개 전체와 다시 대조했다. 영어·이모지가 겹치지 않는다.
- **`listen/images.js`**
  - `window.LISTEN_IMAGES` 70개다. "그림이 있는 단어" 목록 역할을 한다.
  - 듣고 쓰기·스피드 퀴즈는 이 목록에 있는 단어만 그림 문제로 낸다. 이모지로 대신하지 않는다.
- **카드 뒤집기 그림**
  - `LISTEN_IMAGES`를 보지 않는다.
  - `memory/images/<영어>`를 png·jpg·jpeg·webp·gif 순서로 시도하고, 없으면 이모지를 보여 준다.
- **기존 그림 규격과 화풍**
  - 200×200 RGB, 흰 바탕, 19~60KB.
  - 귀여운 스티커 그림: 두꺼운 진갈색 테두리, 파스텔 색, 작은 반짝이.

#### 학기 3-1~4-2가 고정되었거나 `window.WORDS`·`LISTEN_IMAGES`를 직접 읽는 곳 (전부)

| 파일:줄 | 지금 내용 | 바꾸는 방법 |
|---|---|---|
| `memory/index.html:499`, `539` | `window.WORDS` 직접 읽기, `wordsOf(sem)` | `FunEngWords.list(key)` |
| `memory/index.html:519–520` | `SEMS`, `SEM_COLOR` (노랑·코발트·빨강·나이트) | `FunEngWords.sets()`의 `key`·`color` |
| `memory/index.html:592` | 기록 서버 진도 맞추기(syncPlayer)에서 `SEMS` 돌기 | `sets()` 전체(8개) |
| `memory/index.html:771` | 들어올 때 학기별 진도 칸 만들기 `SEMS.forEach(prog)` | `sets()` 전체 |
| `memory/index.html:799–813` | 학기 카트 4개 그리기 | 묶음 단추 + 고른 묶음의 `sets({band})` |
| `memory/index.html:860`, `866` | 단어 목록 창: 기본 `'3-1'`, 학기 칩 4개 | 추천 학기, 지금 묶음의 칩 |
| `memory/index.html:893–897` | 순위 창: 기본 `'3-1'`, 학기 칩 4개 | 추천 학기, 지금 묶음의 칩 |
| `memory/index.html:134–138` | `.t-*` 학기 색 class(이 파일 안). `.t-night`는 흰 글자(대비 2.49) | `css/clay-theme.css` 한 곳으로 옮김 |
| `listen/listen.js:9`, `13` | `WORDS`·`LISTEN_IMAGES` 직접 읽기 | 한 겹 |
| `listen/listen.js:16–17` | `SEMS`, `SEM_COLOR` | 한 겹 |
| `listen/listen.js:53–62` | `INFO`·`EN_BY_SEM` 만들기(`^[a-z]+$` 거름) | `await ready()` 뒤에 한 겹에서 만들기 |
| `listen/listen.js:75`, `237`, `263` | 기기에 하나뿐인 `db.sem`(기본 `'3-1'`) | 학생별 마지막 학기(17.3) |
| `listen/listen.js:249–269`, `296–311`, `317` | 학기 단추, syncPlayer, `st.sem` 기본 `'3-1'` | 한 겹 |
| `listen/listen.js:435` | 영어 오답 후보를 모든 학기에서 모음 | 묶음 규칙(17.4) |
| `listen/listen.css:58`, `74–77`, `241` | 학기 단추 4열(≤820px 2열), 색 class(`.t-red` 흰 글자 대비 2.83) | 배치 그대로, 색 class는 clay-theme으로 |
| `speed/speed.js:8`, `12`, `15–16`, `42–51` | `WORDS`·`LISTEN_IMAGES` 직접 읽기, `SEMS`·`SEM_COLOR`, `BY_SEM` | 한 겹 |
| `speed/speed.js:63`, `221`, `252` | 기기에 하나뿐인 `db.sem` | 학생별 마지막 학기 |
| `speed/speed.js:238–258`, `288–300`, `304` | 학기 단추, syncPlayer, `st.sem` | 한 겹 |
| `speed/speed.css:62`, `78–81`, `293` | 4열, 색 class | 배치 그대로, 색 class는 clay-theme으로 |
| `speed/quiz.js:54` | `CONFUSABLE` 4짝이 코드에 고정 | 데이터로 옮김(17.4) |
| `js/services/sheet/data.js:21` | `MEMORY_SEMS` | 한 겹(포털이 스크립트를 불러옴) |
| `js/services/sheet/data.js:322`, `329`, `336` | 학생 상세 학기 줄 = `MEMORY_SEMS` + 기록에 있는 학기 | 학생 학년 묶음 + 기록에 있는 학기 |
| `js/services/sheet/data.js:25`, `360` | 보석 게임 전체 단계 `JEWEL_MISSIONS = 30` | 학년 묶음별 30·50 |
| `js/services/sheet/demo.js:11–17`, `25–36`, `93–95`, `101`, `114`, `133` | 데모는 4학년 2반, 4-1·4-2만 | 바꾸지 않음(추천, 17.9 #9) |
| `jewel/js/levels.js:70–460` | 기본 30단계(학기 개념 없음) | 31~50단계 추가(17.4) |
| `jewel/js/levels.js:469–487` | 저장된 단계 목록(`gem_word_missions_v4`)이 있으면 그것만 씀 → 새 기본 단계가 안 보임 | 합치기 규칙(17.4) |
| `jewel/js/game.js:43–52`, `89–106` | 항상 1단계부터 시작, 단계 고르기 `<select>` | 학년별 시작 단계, 묶음별 묶기 |

#### 이미 5·6학년을 받는 곳 (바꿀 필요 없음)
- **로그인**: 학년 목록 `GRADES: [3,4,5,6]`(`config.js`).
- **기록 보내기**: `js/lib/records.js:149`가 `sem: text(f.sem, 5, /^([1-6]-[12])?$/)`이다.
- **기록 서버 `server/aistudio/server.js`**
  - 108행은 같은 학기 규칙이다.
  - 120행은 memory·listen·speed에 학기를 꼭 요구한다.
  - 494행 순위 API도 같은 규칙이다.
  - 237행은 RAW로 쓴다. 그래서 '5-1'이 날짜로 바뀌지 않는다.
- **학기 이름**: 카드 뒤집기의 `s[0]+'학년 '+s[2]+'학기'`는 그대로 '5학년 1학기'가 된다.
- **대시보드 계산**
  - `data.js:181–187` 최고 기록 비교는 문자열 비교라 5·6학년에도 맞다.
  - `data.js:322/329/336`은 이미 "기록에 있는 학기"를 더한다.
- **학년 알아내기**: 게임은 `?nick=학년-반-번호`로 열린다. `FunEngRecords.parseStudent(nick).grade`로 학년을 알 수 있다(`records.js:95`).

### 17.2 words.js 구조와 공통 단어 한 겹

#### 추가 형식
```js
window.WORDS = {
  "3-1": [ /* 지금 그대로 */ ],
  // ... "3-2", "4-1", "4-2" 그대로 ...
  "5-1": [
    ["doctor", "의사", "🩺"],
    // ... 제안서 2장 표 순서대로 20개
  ],
  "5-2": [ /* 20개 */ ],
  "6-1": [ /* 20개 */ ],
  "6-2": [ /* 20개 */ ]
};
```
- **값의 기준**: 순서와 값은 제안서 2장 표 그대로다. 17.9 #6에서 사용자가 승인한 손보기만 반영한다.
- **넣을 단어(영어만 적음. 뜻·이모지는 제안서 표)**
  - 5-1: doctor, nurse, farmer, pilot, singer, dancer, artist, police, scientist, violin, math, science, music, art, lunch, homework, piano, guitar, baseball, tennis
  - 5-2: hospital, library, restaurant, bank, church, city, store, town, zoo, market, left, right, road, street, bridge, map, subway, taxi, airplane, walk
  - 6-1: sunny, rainy, snowy, cloudy, windy, hot, cold, spring, summer, fall, winter, umbrella, sick, head, nose, tooth, ear, eye, exercise, water
  - 6-2: trip, beach, mountain, sea, camping, ticket, movie, festival, camera, present, big, small, tall, long, fast, slow, heavy, light, old, young
- **머리 주석에 넣을 규칙 4줄**
  - 학기 열쇠는 `학년-학기`(`^[1-6]-[12]$`)다.
  - 영어는 소문자 a~z 2~12자이고, 모든 학기를 통틀어 하나만 둔다.
  - 뜻은 1~10자다.
  - 그림 이름은 `images/<영어>.png`다.

#### 판단: 학기 목록·학년 묶음을 words.js에 두지 않는다
- **쓰지 않는 안**: 지침에 예로 나온 `window.SEMESTERS`를 words.js 안에 두는 안.
  - spec-teacher-words 약속 1(words.js 모양 그대로)과 어긋난다.
  - 선생님 단어 작업과 학기 목록을 두 곳에서 관리하게 된다.
- **추천**
  - 학기 목록은 단어 한 겹이 `Object.keys(window.WORDS)`를 정렬해 만든다.
  - 학기 색은 한 겹 안의 `SET_META` 한 곳에 둔다.
  - 학년 묶음은 학기 열쇠의 첫 글자로 계산한다. 따로 저장하지 않는다.
- **결과**
  - 학기가 늘어도 words.js에 묶음만 더하면 게임 4종·대시보드에 나타난다.
  - 색은 `SET_META`에 한 줄만 더하면 된다. 색이 없으면 기본 회색을 쓴다.

#### 단어 한 겹 `js/lib/words.js` (`window.FunEngWords`)
- **기본 모양**: spec-teacher-words 10장 약속 3의 모양을 그대로 만든다. ES 모듈이 아닌 일반 `<script>`다.
- **이 작업이 먼저 Build하는 경우(약속 7)**: "기본 단어·학기 목록·기본 그림만" 만든다.
  - `ready()`는 바로 끝난다.
  - `loadImages()`는 아무것도 하지 않고 끝난다.
  - `status()`는 `{ teacherWords: 0, from: 'none' }`을 돌려준다.
- **이 작업이 약속 3에 덧붙이는 것**: 기존 함수 모양은 바꾸지 않는다.
```js
FunEngWords.sets(opt)              // 항목마다 band 칸 추가:
                                   //   { key:'5-1', grade:5, term:1, band:'5-6', count:20, extra:0, color:'peach' }
                                   //   opt.band('3-4' | '5-6')를 주면 그 묶음만. opt.grade는 약속 3 그대로
FunEngWords.bands()                // 단어가 있는 묶음 ['3-4', '5-6'] (하나뿐이면 묶음 단추를 숨김)
FunEngWords.bandOf(grade)          // 3·4 → '3-4', 5·6 → '5-6', 그 밖(1·2학년 시험 번호, 모름) → '3-4'
FunEngWords.suggestSet(grade, date)// 처음 열 학기. 3~8월 → 1학기, 9~2월 → 2학기 ('5' + 12월 → '5-2')
                                   //   그 학기가 없으면 그 묶음의 첫 학기, 학년을 모르면 전체 첫 학기
FunEngWords.poolKeys(key)          // 듣고 쓰기 영어 오답 후보 학기 = 그 학기의 묶음 + 아래 묶음
                                   //   '3-1' → 3·4학년 4개(지금과 같음), '5-1' → 8개 전부
```
- **SET_META 8개**
  - `{ '3-1':'yellow', '3-2':'cobalt', '4-1':'red', '4-2':'night', '5-1':'peach', '5-2':'sky', '6-1':'lavender', '6-2':'lime' }`
  - 색 값과 글자색은 17.3 표를 따른다.
- **이 덧붙임을 다른 계획에도 반영해야 한다**: 덧붙인 내용은 spec-teacher-words 약속 3에도 반영되어야 한다(그 파일은 이 작업에서 고치지 않음). 17.7 참고.
- **불러오는 순서**: 약속 3의 순서를 따르고, 게임마다 아래처럼 바뀐다.
  - 포털 `index.html`
    - `config.js` → `js/lib/records.js` → `memory/words.js` → `listen/images.js` → `js/lib/words.js` → (모듈) `js/app.js`.
    - 모듈은 나중에 실행되므로 대시보드 `data.js`가 `window.FunEngWords`를 읽을 수 있다.
    - 한 겹이 없을 때를 대비해 지금 목록 4개로 돌아가는 안전 장치를 둔다.
  - `memory/index.html`
    - `../config.js` → `config.js` → `../js/lib/records.js` → `words.js` → `../listen/images.js`(새로 불러옴) → `../js/lib/words.js` → 게임 스크립트
  - `listen/index.html`
    - `../memory/words.js` → `similar.js` → `images.js` → `../js/lib/words.js` → `pick.js` → `listen.js`
  - `speed/index.html`
    - `../memory/words.js` → `../listen/similar.js` → `../listen/images.js` → `../js/lib/words.js` → `quiz.js` → `speed.js`
  - `jewel/index.html`
    - `../config.js` → `../js/lib/records.js` → `../memory/words.js` → `../js/lib/words.js` → `js/audio.js` → `js/levels.js` → …
    - spec-teacher-words 9.5와 같다. `LISTEN_IMAGES`가 없으면 한 겹은 빈 목록으로 본다.
- **시작 순서**
  - 게임 4종의 시작 코드는 `await FunEngWords.ready()` 다음에 학기 단추·단어 목록을 만든다(spec-teacher-words 11.2).
  - 이 작업 단계에서 `ready()`는 바로 끝나므로 화면이 늦어지지 않는다.

#### 데이터 점검 결과 (Build가 스크립트로 다시 확인)
- **형식**
  - 80개 안에서 영어 중복이 없다.
  - 기존 80개와 영어·이모지가 겹치지 않는다.
  - 모두 `^[a-z]{2,12}$`를 만족한다.
- **글자 수**
  - 3글자 9, 4글자 18, 5글자 19, 6글자 20, 7글자 4, 8글자 8.
  - 9글자(scientist) 1, 10글자(restaurant) 1.
- **앞부분이 겹치는 단어**
  - 같은 학기: art·artist(5-1).
  - 다른 학기: sun·sunny, rain·rainy, snow·snowy, cloud·cloudy, sing·singer.
  - 기존에도 bed·bedroom, car·carrot이 있었다.
- **뜻이 같은 단어**: '눈'이 snow(4-1)와 eye(6-1) 두 단어의 뜻이다.
- **소리가 같은 단어**: right(5-2)와 write(3-1).
- **비슷한 이모지**
  - 같은 학기에서 rainy ☔·umbrella ☂️(6-1), snowy ☃️·winter ⛄(6-1)이 비슷하다.
  - road의 🛤️는 실제로 기찻길 그림이다.

### 17.3 학년·학기 고르기 화면

#### 안 비교

| | A. 8개 학기를 한 화면에 | **B. 학년 묶음 단추 (추천)** | C. 로그인 학년만 |
|---|---|---|---|
| 화면 | 카드 8장. 카드 뒤집기는 2열×4줄이 되어 시작 단추가 밀려 내려감(360px에서 스크롤) | 지금 4장 배치 그대로 + 단추 줄 하나 | 2장 + "다른 학년 보기" 단추 |
| 로그인 학년 반영 | 없음(강조 표시만 가능) | 자기 묶음이 먼저 열림 | 자기 학년만 보임 |
| 복습·선행 | 바로 | 단추 한 번 | 펼치기 한 번 |
| 색 | 한 화면에서 8색이 모두 달라야 함 | 한 번에 4색만 보임 | 2색 |
| 3·4학년 영향 | 화면이 크게 바뀜 | 거의 없음(단추 줄 하나) | 3학년이 4학년 단어를 보려면 펼쳐야 해서 지금보다 불편함 |
| 만들기 | 쉬움 | 보통 | 보통 |

- **추천: B안**
  - 지금 화면을 거의 그대로 두면서 5·6학년이 자기 단어를 바로 찾는다.
  - 5·6학년이 3·4학년 단어를 복습하기도 쉽다.

#### B안 상세
- **자리**
  - 학기 카드(카트) 목록 바로 위에 단추 2개를 둔다: "3·4학년", "5·6학년".
  - 카드 뒤집기·듣고 쓰기·스피드 퀴즈 세 게임에 똑같이 둔다.
- **모양**
  - Clay 파스텔을 따르고, `css/clay-theme.css`에 `.bandtabs`와 `.bandtab`을 더한다.
  - 높이 48px 이상인 알약 모양에 2px 남색(ink #1f2547) 테두리를 쓴다.
  - 고르지 않은 단추는 흰 바탕에 남색 글자, 고른 단추는 남색 바탕에 흰 글자다.
  - `:focus-visible` 테두리는 clay-theme 규칙을 그대로 쓴다.
- **접근성**
  - 묶음을 `role="group" aria-label="학년 고르기"`로 감싸고, 단추마다 `aria-pressed`를 단다.
  - 이것은 카드 뒤집기 학기 칩(`memory/index.html:866`)과 같은 방식이다.
- **표시**
  - 로그인 학년 묶음 단추에 작은 "내 학년" 배지(노랑 알약)를 붙인다.
- **숨김**
  - `FunEngWords.bands()`가 하나뿐이면 묶음 단추 줄을 숨긴다.
  - 그래서 1단계(17.8)를 배포해도 5·6학년 단어가 들어가기 전에는 화면이 지금과 같다.
- **카드 배치**: 고른 묶음의 학기 4장을 지금 배치 그대로 보여 준다.
  - 카드 뒤집기 `.carts`는 2열이고, ≤560px에서 1열이다.
  - 듣고 쓰기·스피드 퀴즈 `.sems`는 4열이고, ≤820px에서 2열이다.
- **같은 묶음만 보이는 곳**
  - 순위 창과 단어 목록 창(WORDS.EXE)의 학기 칩.
  - 처음에는 지금 묶음의 학기만 보인다. 다른 묶음은 위쪽 묶음 단추로 바꾼다.
- **연습·미리 보기**: 학생 번호 없이 열린 경우에는 3·4학년 묶음이 먼저 열린다.

#### 처음 열리는 학기
- **듣고 쓰기·스피드 퀴즈**: `sel.sem`을 아래 순서로 정한다.
  1. 이 학생의 마지막 학기다. `db.players[NICK].sem`에 새로 저장한다. 지금은 기기 전체에 `db.sem` 하나뿐이라 같은 컴퓨터를 쓰는 다른 학생의 학기가 열린다.
  2. `db.sem`이 로그인 학년과 같은 묶음이면 그것을 쓴다. 옛 저장값을 이어 쓰기 위해서다.
  3. `FunEngWords.suggestSet(학년, 오늘)`를 쓴다. 예: 12월에 5학년 → '5-2', 4학년 → '4-2'.
- **3·4학년에게 생기는 변화**
  - 저장된 학기가 없는 3·4학년 학생은 '3-1' 대신 자기 학년·학기가 먼저 선택된다(17.9 #3).
- **카드 뒤집기**
  - 미리 골라 두는 학기가 없다. 그래서 묶음 단추만 로그인 학년 묶음으로 열린다.
  - (선택) 추천 학기 카트에 "지금 학기" 배지를 단다.
  - 단어 목록 창·순위 창의 기본 학기(860, 894행 `'3-1'`)는 추천 학기로 바꾼다.

#### 학기 색 8개
- **대비 계산 방법**: WCAG 공식으로 계산했다(화면에서 잰 값이 아님).

| 학기 | 색 토큰 | 값 | 글자색 | 대비 |
|---|---|---|---|---|
| 3-1 | `--yellow` | #f5b83d | 남색 | 8.35 |
| 3-2 | `--cobalt` | #7c5cff | 흰색(지금 그대로) | 4.35 (큰 글자 기준 3 통과. 남색은 3.42) |
| 4-1 | `--red` | #ff5fa2 | **남색으로** (듣고 쓰기 흰 글자 2.83 → 고침) | 5.24 |
| 4-2 | `--night` | #14b8a6 | **남색으로** (카드 뒤집기 흰 글자 2.49 → 고침) | 5.97 |
| 5-1 | `--peach`(있음) | #ffb38a | 남색 | 8.53 |
| 5-2 | `--sky`(새 토큰) | #38a3f5 | 남색 | 5.46 |
| 6-1 | `--lavender`(있음) | #a78bfa | 남색 | 5.46 |
| 6-2 | `--lime`(새 토큰) | #a3d65c | 남색 | 8.72 |

- **`--green`(#22b573)은 쓰지 않는다**: 성공 표시 전용이다.
- **색 class를 한 곳으로**
  - 지금 세 파일에 따로 있는 `.t-*` class를 `css/clay-theme.css` 한 곳에 모은다: `memory/index.html:134–138`, `listen/listen.css:74–77`, `speed/speed.css:78–81`.
  - 그런 다음 세 파일에서 지운다.
  - 새 class: `.t-peach`, `.t-sky`, `.t-lavender`, `.t-lime`.
- **색만으로 구별하지 않는다**: 학기 카드에는 지금처럼 "5학년 1학기" 글자가 함께 있다.
- **`design/DESIGN.md`**
  - 색 표에 `--sky`, `--lime`을 더하고 학기 색 표를 적는다.
  - 사용자 승인 뒤 1단계 Build에서 한다.

### 17.4 게임별 반영

#### 카드 뒤집기 (`memory/index.html`)
- **학기 선택**: 17.3 B안을 따른다. 진도 칸(771)과 syncPlayer(592)는 `sets()` 전체 8개를 돈다.
- **그림**
  - 지금 `resolveImg` 그대로 둔다: 기본 그림 여러 확장자를 시도하고, 없으면 이모지 `.emo`.
  - 5·6학년 그림이 없는 동안에는 이모지 카드가 나온다.
- **긴 단어**
  - 카드 글자 크기는 `min(.28, 1.3/글자수)` × 카드 폭이다. restaurant(10자)는 카드 폭의 13%다.
  - 360px 화면의 카드 수가 가장 많은 단계에서 읽히는지 Review가 확인한다(추측: 10px 안팎).
  - 너무 작으면 최소 글자 크기를 정하고 자간을 줄인다.
- **단계별 단어 수**: 단계 1~5의 단어 수는 지금 그대로다(5단계 8개). 학기마다 20개라 충분하다.
- **저장**: 저장 키 `wordcard-game-v1`의 진도는 학기 열쇠별이라 그대로 늘어난다.

#### 보석 게임 (`jewel/`)
- **안 비교**
  - J1: 그대로 둔다. 5·6학년 단어 없음.
  - **J2(추천)**: 기본 단계 31~50을 더한다. 5·6학년 단어를 손으로 고른 20단계다.
  - J3: 학기를 고르면 그 학기 단어로 코스를 자동으로 만든다.
    - spec-teacher-words 9.5의 "추가 단어로 코스 만들기"와 같은 기능이다. 그쪽에서 만들도록 미룬다.
- **J2 단계 표**: 부록 C. 학기마다 5단계, 등급 5개(초급·중급·고급·전문가·마스터) × 4단계.
  - 각 단계의 설정 칸은 같은 등급 기존 단계의 칸을 그대로 따른다: `difficulty`, `gridSize`, `targetSwapDistance`, `timeLimit`, `dummyLetters`, 방해 글자·와일드카드.
  - 두 단어 단계는 기존 두 단어 단계와 같은 방식이다(`words` 배열에 2개).
  - id는 `g56-easy-1` … `g56-mst-4`다. 기록 규칙 `^[A-Za-z0-9_-]*$`, 40자 이하.
- **보드 한계**
  - 격자는 최대 8×8이라 3~8글자 단어만 쓴다. 9글자 이상(scientist, restaurant)은 보석 게임에서만 뺀다.
  - 보석 색(`CLAY_PALETTE`)이 12개라 한 판의 서로 다른 글자는 12개 이하여야 한다. 부록 C의 단계는 모두 11개 이하다.
  - 반복 글자(ZOO, EXERCISE)와 두 단어 단계는 `board.js` `initBoard`의 100번 시도 안에 만들어지는지 Review가 시뮬레이션한다(추측).
- **뜻 표시**
  - `COMMON_WORD_DICT`를 먼저 찾고, 없으면 `FunEngWords.meaning(en)`을 쓴다(예: '미술 🖼️'). spec-teacher-words 9.5와 같다.
  - `COMMON_WORD_DICT`의 이모지 2개를 words.js와 맞춘다.
    - `DOCTOR '의사 🧑‍⚕️'` → `'의사 🩺'`
    - `SUMMER '여름 🏖️'` → `'여름 🍉'`. 🏖️는 beach의 이모지다.
  - (선택) 같은 사전에 두 번 있는 `PIZZA` 열쇠 하나를 지운다.
- **단계 고르기(`game.js:89–106`)**
  - `<optgroup>`으로 묶는다: "3·4학년 (1~30)", "5·6학년 (31~50)", "선생님 코스".
  - 선생님 코스(`custom-`)만 있으면 그 묶음 하나만 보인다.
- **시작 단계(`game.js:43–52`)**
  - 로그인 학년이 5·6이면 첫 `g56-` 단계(31)에서 시작한다. 그 밖에는 지금처럼 1단계다.
  - 고르기 상자로 어느 단계든 고를 수 있다.
- **저장된 단계 목록 합치기(`levels.js:469–487`)**
  - 저장본에 기본 id(`custom-`가 아닌 것)가 하나라도 있으면, 저장본에 없는 기본 단계를 기본 순서대로 뒤에 붙인다.
  - 선생님이 고친 기본 단계는 고친 그대로 둔다.
  - `custom-`만 있는 저장본은 손대지 않는다. `applyGradeWordBatch()`로 통째로 바꾼 경우다.
- **기록**
  - `level`은 지금처럼 목록 순서+1이라 31~50이 된다.
  - `mission`은 `g56-…`이다.
  - `words`는 `HOT&COLD`처럼 대문자와 `&`라 규칙 `^[A-Za-z& ]*$`를 통과한다.
- **문서**: `jewel/README.md`에 31~50단계를 적는다.

#### 듣고 쓰기 (`listen/`)
- **학기 선택**: 17.3 B안을 따르고, 학생별 마지막 학기를 쓴다.
- **단어 목록**: `INFO`·`EN_BY_SEM`은 한 겹에서 만든다. 영어가 전체에서 하나라 `INFO[영어]`가 덮어써지는 일이 없다.
- **영어 오답 후보 범위(새 규칙)**
  - `englishDistractors(answer, sem, bySem, …)`에 넘기는 `bySem`을 `FunEngWords.poolKeys(sem)`의 학기만으로 줄인다.
  - 3·4학년 학기는 지금과 똑같다. 5·6학년 단어가 3학년 오답으로 나오지 않는다.
  - 5·6학년 학기는 8개 학기 전체를 쓴다.
  - `pick.js` 계산은 그대로다.
- **소리가 같은 단어 막기**
  - `listen/similar.js`에 `window.LISTEN_SOUNDALIKE = [['right','write'], ['road','rode'], ['sea','see'], ['nose','knows'], ['eye','i']]`를 더한다.
  - `pick.js`의 `add()`가 답과 짝인 단어를 건너뛴다.
  - 지금 단어로 실제로 걸리는 것은 right·write뿐이다. 5-2 right 문제에 3-1 write가 오답으로 나올 수 있다.
  - 3-1 write 문제는 묶음 규칙 때문에 right가 나오지 않는다.
- **비슷한 철자 목록**
  - 새 80개 항목을 `LISTEN_SIMILAR`에 더한다. 초안은 부록 A다.
  - 자동 고르기로는 긴 단어의 오답이 엉성하다. 예: umbrella → summer·exercise·library.
  - 기존 규칙을 지킨다: 초등 수준의 실제 단어, 동음이의어 금지, 비속어 금지.
  - Build는 초안 단어를 기본 어휘 799개(`elementary-basic-words-2022.md`)와 대조한다. 목록 밖 단어는 되도록 바꾸고, 남기는 단어는 이유를 적는다.
- **그림 목록**
  - 그림 파일이 들어온 묶음만 `listen/images.js`에 학기 주석과 함께 더한다(17.5).
  - 그림 뭉치는 같은 학기에 그림이 (장수−1)개 이상일 때만 나온다(`canPic`). 그림이 없는 동안에는 영어·한글 뭉치만 나온다.
- **긴 단어·입력**
  - 입력 칸 최대 15자(`MAX_INPUT`)는 restaurant 10자보다 크다.
  - 뭉치 글자 맞추기(`fitBunch`, 최소 12px)가 360px에서 restaurant·scientist에 맞는지 Review가 확인한다.
- **같은 학기 앞부분 겹침**
  - art·artist는 `conflicts()`(`pick.js:45–47`)가 이미 두 뭉치를 함께 띄우지 않는다.
  - 오답으로 함께 보이는 것은 좋은 함정이라 막지 않는다. 오답은 터지지 않는다.
- **발음**: 브라우저 영어 음성으로 80개를 모두 들어 본다(Review). 'present'(명사·동사 강세)를 특히 본다.

#### 스피드 퀴즈 (`speed/`)
- **학기 선택**: 17.3 B안을 따르고, 학생별 마지막 학기를 쓴다.
- **"같은 학기에서 오답" 규칙은 8개 학기에서도 맞다**
  - 학기마다 20개라 오답 후보가 19개다.
  - 헷갈리는 짝을 빼도(단어당 최대 3개: snowy, cold, big) 15개 이상 남는다. 4지선다의 오답 3개를 채우고도 남는다.
  - 한글 뜻 보기: 새 학기 안에는 같은 뜻이 없다. '큰'(big)과 '키가 큰'(tall)은 헷갈리는 짝으로 막는다.
  - '눈' 겹침(snow 4-1·eye 6-1)은 학기가 달라 한 문제에 함께 나오지 않는다.
- **그림 문제**
  - `picOptionsOk`는 같은 학기에 그림이 있는 다른 단어가 (보기 수−1)개 이상일 때만 그림 보기를 만든다(지금 규칙).
  - 그림이 없는 동안 유형 ②와 그림 문제는 저절로 빠진다. 유형 ④(소리)는 영어 보기로 나온다.
- **헷갈리는 짝(`CONFUSABLE`)을 데이터로 옮김**
  - 지금 `quiz.js:54`에 4짝이 고정되어 있다.
  - 이것을 `listen/similar.js`의 `window.WORD_CONFUSABLE`로 옮긴다(스피드 퀴즈가 이미 이 파일을 불러옴).
  - `speed.js`가 `ctx.confusable`로 넘긴다.
  - 기존 4짝과 부록 D의 새 짝을 모두 넣는다.
- **5단계 함정 보기**
  - 새 80개의 함정은 `LISTEN_SIMILAR`의 새 항목에서 나온다.
  - `PAST_TENSE` 거르기는 그대로 둔다. 6-2가 '과거 경험' 묶음이지만 단어표에 과거형은 없다.
- **새 규칙: 앞부분이 겹치는 단어는 보기에 함께 넣지 않는다**
  - 함정과 같은 학기 오답 모두에 적용한다. 조건은 `a.startsWith(b) || b.startsWith(a)`다.
  - 막는 경우: singer 그림 → 'sing', artist → 'art', rainy → 'rain' 처럼 그림·뜻 문제에서 답이 둘로 보이는 경우.
  - 기존 eraser → 'erase', ruler → 'rule' 함정도 같이 고쳐진다. 이것이 3·4학년에서 바뀌는 유일한 점이다.

#### 뜻이 여럿이거나 그림으로 헷갈리는 단어

| 단어 | 문제 | 처리 |
|---|---|---|
| left, right | 화살표만 보면 둘이 짝 | 글자 없는 방향 표지판 그림. 같은 학기라 함께 나와도 답이 하나라 좋은 듣기 연습 → 그대로 둠 |
| right | '옳은' 뜻도 있음, write와 소리 같음 | 뜻은 '오른쪽' 하나만. 듣고 쓰기 소리 같은 단어 막기 |
| light | '빛' 뜻도 있음 | 뜻 '가벼운', 그림은 깃털(저울). 비교 형용사라 그림은 선생님 확인 뒤(17.5) |
| old | '오래된' 뜻도 있음 | 뜻 '나이 든', 그림은 할아버지. young과 짝 |
| cold | '감기' 뜻도 있음, 겨울·눈과 그림이 비슷 | 그림은 눈 없이 떠는 아이. 스피드 퀴즈에서 sick·winter·snowy와 함께 내지 않음 |
| sick | 감기 걸린 아이 그림과 비슷 | 체온계·침대 그림. cold와 함께 내지 않음 |
| fall | '떨어지다' 뜻도 있음 | 뜻 '가을', 그림은 떨어지는 단풍잎(사람이 넘어지는 그림 금지) |
| eye | 뜻 '눈'이 snow와 같음 | 뜻을 '눈(신체)'로 바꾸기 추천(17.9 #6). snowy와 함께 내지 않음 |
| tooth | 뜻 '이' 한 글자는 '이것'·숫자 2와 헷갈림 | '이(치아)'로 바꾸기 추천(17.9 #6) |
| art, artist / science, scientist | 그림이 비슷 | art = 액자 그림만(사람 없음), artist = 그리는 사람. science = 현미경·플라스크만, scientist = 보안경 쓴 사람. 스피드 퀴즈 짝 막기 |
| head | 이모지 🗣️는 '말하는 머리' | 그림이 생기면 해결. 이모지는 그대로 |
| present | '현재·발표하다' 뜻, 발음 강세 | 뜻 '선물'. 음성은 Review에서 확인(추측) |

### 17.5 그림 80장 확보
- **규칙(기존과 같음)**
  - 파일 이름은 `memory/images/<영어>.png`이고, 소문자 영어 그대로다.
  - 200×200 정사각, PNG, 흰 바탕(투명 아님), 60KB 이하.
  - 그림 안에 글자·숫자·간판 글씨를 넣지 않는다. 듣고 쓰기의 답이 그림에 보이면 안 되기 때문이다. 예: TAXI, HOSPITAL, BANK 글씨는 기호로 대신한다.
- **화풍 기준**
  - 기존 그림 3장을 기준으로 삼는다: `teacher.png`(사람), `bus.png`(탈것), `rain.png`(날씨).
  - 귀여운 스티커 그림, 두꺼운 진갈색 테두리, 파스텔 색, 작은 반짝이, 가운데 배치.
- **만드는 방법(단계별, 기존 방식)**
  1. Canva 또는 ChatGPT에 기준 그림 3장을 함께 올린다. 그리고 같은 문장 틀로 만든다. 예시 문장: "cute kawaii sticker illustration of {장면}, thick dark brown outline, soft pastel colors, plain white background, small sparkles, centered, no text, no letters, no numbers, square".
  2. 장면 문장은 부록 B를 쓴다.
  3. 200×200으로 줄이고 PNG로 저장한다. 60KB가 넘으면 색 수를 줄여 압축한다.
  4. 선생님(사용자)이 학기 묶음 20장을 한 번에 보고 화풍·뜻이 맞는지 확인한다.
  5. 통과한 묶음을 `memory/images/`에 넣는다. 같은 커밋에서 `listen/images.js`에 그 단어들을 학기 주석과 함께 더한다.
- **순서(묶음 하나씩 따로 배포 가능)**
  - 1차: 5-2·6-2(지금이 2학기). 6-2는 비교 형용사를 뺀 10장이다.
  - 2차: 5-1·6-1(3월 새 학년 전).
  - 3차: 비교 형용사 10장(big, small, tall, long, fast, slow, heavy, light, old, young).
    - 대비 그림(큰 공·작은 공 등)은 둘 중 무엇이 답인지 헷갈릴 수 있다.
    - 그래서 선생님이 본 뒤에 파일을 넣는다.
    - 파일을 넣으면 카드 뒤집기는 저절로 그림을 쓰므로, 확인 전에는 파일 자체를 넣지 않는다.
- **이모지 대신 보여 주기는 유지한다(추천)**
  - 카드 뒤집기는 그림이 없으면 이모지를 보여 준다.
  - 듣고 쓰기·스피드 퀴즈는 지금처럼 이모지를 쓰지 않고 글자 문제만 낸다.
- **그림보다 단어를 먼저 배포해도 된다**
  - 위 동작이 저절로 이루어지므로 오류가 없다.
  - Review가 "그림 0장인 학기"로 3게임을 확인한다.
- **문서**
  - `memory/images/그림_넣는_방법.txt:17–24`에 5·6학년 단어와 규칙을 더한다.
  - `memory/README.md:14`, `listen/README.md:11`, `speed/README.md:18`, `SHARE.md:119`, `HANDOFF.md:19`의 "3-1~4-2" 표현을 고친다.

### 17.6 기록·교사 대시보드
- **기록 값**

| 게임 | sem | level | mission | words |
|---|---|---|---|---|
| memory·listen·speed | '5-1'~'6-2' | 1~5 | (빈칸) | (빈칸) |
| jewel | '' | 31~50 | 'g56-…' | 'HOT&COLD' 등 |

- **기록 서버는 바꾸지 않는다. 다시 배포도 없다.** 직접 확인했다.
  - `js/lib/records.js:149`: `/^([1-6]-[12])?$/`
  - `server/aistudio/server.js:108`: 같은 규칙. 120행은 memory·listen·speed에 학기가 꼭 있어야 한다는 규칙. 494행 순위 API도 같은 규칙.
  - 보석 기록 칸 규칙: mission `^[A-Za-z0-9_-]*$` 40자, words `^[A-Za-z& ]*$` 80자, level 0~999.
  - 시트 쓰기는 RAW라 '5-1'이 날짜로 바뀌지 않는다(237행).
- **배포된 서버가 저장소의 `server.js`와 같은지는 확인하지 못했다(추측).**
  - 2단계 배포 뒤 사용자가 시험 번호(예: 1학년 99반 1번)로 5-1 한 판을 해 보고 대시보드에 보이는지 확인하면 된다(선택).
  - Build·Review는 실제 서버에 보내지 않는다.
- **대시보드**
  - 반·기간·게임 필터: 학기와 관계없어 그대로 둔다.
  - 학생 상세의 학기 줄(`data.js:322/329/336`)
    - `MEMORY_SEMS` 대신 그 학생 학년 묶음의 4학기에 기록이 있는 다른 학기를 더한다.
    - 예: 5학년이 3-2를 복습했으면 5-1~6-2와 3-2 줄이 보인다.
  - 보석 전체 단계(`data.js:25, 360`): 3·4학년은 30, 5·6학년은 50이다. 지금처럼 최고 단계가 더 크면 그 값을 쓴다.
  - 자주 틀린 단어: 영어 소문자라 규칙 `^[a-z ,]*$`를 통과한다. 바꾸지 않는다.
  - CSV: 학기 칸에 '5-1'이 그대로 나간다.
    - 엑셀에서 열면 날짜처럼 보일 수 있다(추측).
    - 이것은 '3-1'과 같은 기존 문제라 이번에는 바꾸지 않는다.
- **데모 데이터(`demo.js`)**: 4학년 2반 그대로 둔다(추천). 5·6학년 데모 반은 나중에 따로 정한다(17.9 #9).
- **백엔드 질문 없음**: 서비스·구조·시트 열이 바뀌지 않으므로 CLAUDE.md의 "백엔드는 사용자에게 묻기"에 해당하는 결정이 없다.

### 17.7 교사 단어·그림 추가 기능과의 연결 지점
- **참조**: `/mnt/project-files/plans/spec-teacher-words.md` **10장(5·6학년 단어 확장과의 약속, 약속 1~8)**. 이 장은 그 약속을 따른다. 그 계획은 아직 사용자 승인 전이므로, 바뀌면 17.2와 이 절을 맞춰 고친다.
- **약속별로 이 장이 지키는 것**
  - 약속 1: words.js 모양 그대로, 칸을 늘리지 않음 → 17.2.
  - 약속 2: 게임·대시보드는 `window.WORDS`·`LISTEN_IMAGES`·고정 `SEMS`를 직접 읽지 않음 → 17.1 표의 모든 곳을 한 겹으로 바꿈.
  - 약속 3: 한 겹 모양을 그대로 쓴다.
    - 이 장이 덧붙이는 것: `band` 칸, `bands()`, `bandOf()`, `suggestSet()`, `poolKeys()`, `SET_META`의 5·6 색.
    - **이 덧붙임은 spec-teacher-words 약속 3에도 반영해야 한다(코디네이터 확인 필요).**
  - 약속 4: 합치기에서 기본 단어가 이긴다.
    - 80개가 기본 단어가 된다. 그래서 선생님이 그 전에 같은 영어(예: doctor)를 추가해 두었다면, 그 단어는 새 단어가 되지 않는다.
    - 대신 '그림만 더하기'로 바뀐다. 그 단어에 기본 그림이 없을 때만 해당된다.
  - 약속 5·9.1: 선생님 단어는 v1에서 기본 단어에 있는 학기에만 더할 수 있다. 이 작업 뒤에는 5-1~6-2에도 더할 수 있다.
  - 약속 6: 기록 규칙 그대로 → 17.6에서 확인.
  - 약속 7: 한 겹은 먼저 Build하는 쪽이 만든다 → 17.8 1단계. 그 작업이 먼저 만들었으면 1단계는 덧붙임만 한다.
  - 약속 8: 영어 단어는 전체에서 하나 → 17.2 점검 결과 이상 없음.
- **새 단어 데이터가 지켜야 할 점(요약)**
  - 학기 열쇠는 `^[1-6]-[12]$`다.
  - 항목은 `["영어","뜻","이모지"]`이고, 영어는 `^[a-z]{2,12}$`로 전체에서 하나, 뜻은 1~10자다.
  - 그림은 `memory/images/<영어>.png`(200×200)이다. "그림 있음" 표시는 `listen/images.js`이고, 한 겹에서는 `hasImage()`로 읽는다.
  - 학기 색은 `SET_META` 한 곳에 둔다. 학년 묶음은 열쇠 첫 글자로 계산한다.
- **그림 빈자리와 보석 코스**
  - 5·6학년 그림이 늦어지면 학교마다 선생님 '그림만 더하기'(spec-teacher-words 9.1)로 채울 수 있다.
  - 보석 게임의 학기별 자동 코스(J3)는 그쪽 9.5 "추가 단어로 코스 만들기"로 대신한다.

### 17.8 작업 순서 (Build 단계)
- **진행 방식**
  - 단계마다 Build(지침 파일) → Review(별도 서브에이전트, review.md) → Embed(커밋·푸시) 순서로 하고, 단계마다 따로 배포할 수 있다.
  - 서버는 다시 배포하지 않는다.
- **지침 파일 번호**: 14번부터 쓴다. spec-teacher-words의 지침은 그다음 빈 번호를 쓴다.
- **모든 단계 공통 Review**
  - 콘솔 오류 0.
  - 화면 폭 360·430·768·1024px.
  - 실제 기록 서버에 요청하지 않는다. 가짜 서버 `MEMORY_STORE=1` 또는 체험 모드로 확인한다.
  - 서비스 계정 키·SHEET_ID·교사 코드를 어디에도 적지 않는다.

#### 1단계 — 단어 한 겹 + 학년 묶음 화면 틀 (5·6학년 단어는 아직 없음)
- **지침**: `instructions/14-build-words-layer.md`, `instructions/15-review-words-layer.md`
- **바뀌는 파일**
  - 새 파일: `js/lib/words.js`.
    - 선생님 단어 작업이 이미 만들었으면 새로 만들지 않는다.
    - 대신 `band`·`bands()`·`bandOf()`·`suggestSet()`·`poolKeys()`·`SET_META`만 더한다.
  - 게임 화면: `memory/index.html`, `listen/index.html`·`listen.js`·`listen.css`, `speed/index.html`·`speed.js`·`speed.css`.
  - 공통·포털: `css/clay-theme.css`(묶음 단추, 색 class 8개, `--sky`·`--lime`), `index.html`(스크립트 3개), `js/services/sheet/data.js`.
  - 문서: `design/DESIGN.md`(승인 시), spec 4장 파일 구조에 `js/lib/words.js` 한 줄.
- **완료 기준**
  - 고정 학기 목록 4곳이 사라진다.
  - 3·4학년 화면은 대비를 고친 글자색과 처음 열리는 학기 추천 말고는 지금과 같다. 묶음이 하나라 묶음 단추는 숨는다.
  - 학생별 마지막 학기가 저장된다.
- **Review**
  - 회귀: 4게임의 학기 단추·단어·그림·기록 값(sem·level)이 이전과 같은지 본다.
  - 카드 뒤집기의 jpg·webp 그림이 그대로 뜨는지 본다.
  - 시험용 페이지에서만 가짜 5-1 묶음을 넣었을 때:
    - 묶음 단추가 나오는지,
    - `?nick=5-1-01`에서 5·6학년 묶음이 먼저 열리는지,
    - 12월에 `suggestSet(4)`가 '4-2'인지 본다. 커밋하지 않는다.
  - 같은 기기에서 학생 두 명이 서로 다른 학기를 기억하는지 본다.
  - 대비 값과 `aria-pressed`를 확인한다.

#### 2단계 — 5·6학년 단어 80개 넣기
- **지침**: `instructions/16-build-grade56-words.md`, `instructions/17-review-grade56-words.md`
- **바뀌는 파일**
  - `memory/words.js`: 80개와 머리 주석. 17.9 #6을 승인하면 이모지 4개와 뜻 2개를 손본다.
  - `listen/listen.js`: 오답 후보 묶음 규칙.
  - `listen/similar.js`, `listen/pick.js`: `LISTEN_SOUNDALIKE`.
  - 대시보드: `js/services/sheet/data.js`(학생 상세 학기 줄 확인).
  - 문서: `memory/README.md`, `listen/README.md`, `speed/README.md`, `SHARE.md`, `HANDOFF.md`.
- **완료 기준**
  - 3게임에서 8개 학기를 고를 수 있다.
  - 그림 0장이어도 오류가 없다. 카드 뒤집기는 이모지, 듣고 쓰기·스피드 퀴즈는 글자 문제만 나온다.
  - 가짜 서버에 sem '5-2' 기록이 저장되고, 대시보드 학생 상세에 보인다.
- **Review**
  - 점검 스크립트: 중복, `^[a-z]{2,12}$`, 뜻 1~10자, 학기마다 20개, 기존 단어와 겹침 없음.
  - 3-1 듣고 쓰기 오답 1,000번 시뮬레이션에 5·6학년 단어가 0번인지 본다.
  - right 문제에 write가 0번인지 본다.
  - restaurant·scientist가 360px에서 카드·뭉치에 들어가는지 본다.
  - 80개 발음을 들어 본다(Chrome·Edge·Safari 중 2개).
  - 5학년 학생의 묶음 기본값을 확인한다.

#### 3단계 — 듣고 쓰기 비슷한 철자 + 스피드 퀴즈 헷갈리는 짝
- **지침**: `instructions/18-build-grade56-distractors.md`, `instructions/19-review-grade56-distractors.md`
- **바뀌는 파일**
  - `listen/similar.js`: 80개 항목, `WORD_CONFUSABLE`.
  - `speed/quiz.js`: `CONFUSABLE`를 `ctx`에서 받기, 앞부분 겹침 규칙.
  - `speed/speed.js`: `ctx.confusable` 넘기기.
- **완료 기준**
  - 새 80개 모두 함정 단어 2~4개가 있다.
  - 스피드 퀴즈 5단계에서 헷갈리는 짝·앞부분 겹침 단어가 한 문제에 함께 나오지 않는다.
- **Review**
  - 함정 단어가 실제 초등 단어인지, 799개 목록 대조 결과와 목록 밖 단어의 이유를 본다.
  - 동음이의어·과거형이 없는지 본다.
  - 학기마다 1,000문제 시뮬레이션: 같은 보기 중복, 금지 짝, 답이 둘로 보이는 보기가 0인지 본다.
  - 3·4학년에서 바뀐 것이 eraser·ruler 함정뿐인지 본다.

#### 4단계 — 보석 게임 31~50단계
- **지침**: `instructions/20-build-grade56-jewel.md`, `instructions/21-review-grade56-jewel.md`
- **바뀌는 파일**
  - `jewel/index.html`: 스크립트 2개.
  - `jewel/js/levels.js`: 20단계, 뜻 보충, 이모지 2개, 저장본 합치기.
  - `jewel/js/game.js`: optgroup, 학년별 시작.
  - `js/services/sheet/data.js`: 보석 전체 단계 30/50.
  - 문서: `jewel/README.md`.
- **완료 기준**
  - 5·6학년은 31단계에서 시작하고, 3·4학년은 1단계에서 시작한다.
  - 저장본이 있는 기기에서도 31~50단계가 보인다. 선생님 코스만 있는 기기는 그대로다.
- **Review**
  - 20단계 × 200번 보드 생성: 실패·대체 배치 0, 서로 다른 글자 12개 이하.
  - 저장본 5가지를 확인한다: 없음 / 기본만 / 고친 기본 / `custom-`만 / 옛 v3.
  - 기록의 level 31~50, mission id, words를 확인한다.
  - 대시보드에서 5학년 전체 단계 50을 확인한다.

#### 5단계 — 그림 (묶음마다 따로 배포)
- **지침**: `instructions/22-build-grade56-images.md`, `instructions/23-review-grade56-images.md`. 묶음마다 같은 지침을 다시 쓴다.
- **바뀌는 파일**: `memory/images/*.png`(묶음 20장 또는 10장), `listen/images.js`, `memory/images/그림_넣는_방법.txt`.
- **완료 기준**
  - 사용자가 확인한 그림만 들어간다.
  - 그 학기에서 듣고 쓰기 그림 뭉치와 스피드 퀴즈 그림 문제가 나온다.
- **Review**
  - 이름·크기·용량·흰 바탕을 확인한다.
  - 글자가 없는지 본다(눈으로).
  - `images.js`와 파일 목록이 같은지 본다.
  - 카드 뒤집기에서 이모지 대신 그림이 나오는지 본다.

#### 6단계 (선택·나중) — 데모에 5·6학년 반
- `js/services/sheet/demo.js`에 5·6학년 반과 5·6학년 학기 기록을 더한다. 17.9 #9에서 "예"일 때만 한다.

### 17.9 사용자가 정할 것
1. **학기 고르기 화면**: A(8개 한 화면) / **B(학년 묶음 단추, 추천)** / C(내 학년만).
   - 이유: 지금 화면을 거의 그대로 두면서 5·6학년이 자기 단어를 바로 찾고, 복습도 단추 한 번으로 된다.
2. **학기 목록을 공통 단어 한 겹 `js/lib/words.js`로 모으기**: spec-teacher-words 10장 약속을 따르고 학년 묶음 함수를 덧붙인다. **추천: 예.**
   - 이유: 4곳을 각각 고치면 선생님 단어 작업과 같은 곳을 두 번 고치게 된다.
   - 새 파일이 하나 생긴다.
3. **처음 열리는 학기를 로그인 학년과 달로 추천하기(3·4학년에게도 적용)**: **추천: 예.**
   - 이유: 같은 컴퓨터를 쓰는 다른 학생의 학기나 늘 '3-1'이 열리는 지금보다 맞다.
   - 대안: 지금처럼 마지막 학기, 없으면 '3-1'.
4. **5·6학년 학기 색**
   - 5-1 복숭아, 5-2 하늘(새), 6-1 라벤더, 6-2 라임(새), 모두 남색 글자.
   - 기존 흰 글자 대비 문제(4-1 듣고 쓰기, 4-2 카드 뒤집기)도 함께 고친다. DESIGN.md 색 표도 고친다.
   - **추천: 예.** 대안: 기존 4색을 5·6학년에도 다시 쓴다. 새 색은 없지만 묶음이 바뀐 것을 알아보기 어렵다.
5. **보석 게임**: J1(그대로) / **J2(기본 31~50단계 추가, 추천)** / J3(학기별 자동 코스).
   - 이유: J2는 단어마다 보드 한계를 미리 확인할 수 있다.
   - J3는 선생님 단어 작업의 "추가 단어로 코스 만들기"와 겹친다.
6. **확정 단어표 조금 손보기(승인한 표를 바꾸는 일이라 따로 묻습니다)**: **추천: 예.**
   - 이모지 4개
     - rainy ☔ → 🌦️ (umbrella ☂️와 구별)
     - snowy ☃️ → 🌨️ (winter ⛄와 구별)
     - road 🛤️(기찻길) → 🛣️
     - street 🛣️ → 🚦
   - 뜻 2개: tooth '이' → '이(치아)', eye '눈' → '눈(신체)'. snow '눈'과 겹치지 않게 하려는 것이다.
7. **그림**
   - 사용자가 Canva 또는 ChatGPT로 기존 화풍을 따라 만든다. 200×200 PNG, 글자 없음.
   - 순서는 2학기 묶음(5-2·6-2) 먼저, 다음에 1학기 묶음이다.
   - 비교 형용사 10장은 선생님이 확인한 뒤 넣는다. **추천: 이대로.**
   - 어떤 도구를 쓸지와 학기 묶음마다 확인해 줄 사람을 정해 주세요.
8. **그림보다 단어를 먼저 배포**: **추천: 예.** 그림이 없어도 세 게임이 오류 없이 동작한다.
9. **데모(체험) 데이터에 5·6학년 반 더하기**: **추천: 지금은 아니오.** 대시보드 동작은 실제 기록으로 확인되고, 데모는 화면 소개용이다.
- **백엔드**: 물을 것이 없다. 서버·시트 구조·기록 규칙이 바뀌지 않는다.

### 17.10 확인하지 못한 것 (추측)
- **실행·서버**
  - 앱을 띄워 보지 않았다. 줄 번호는 `de02546` 기준이다.
  - 배포된 기록 서버가 저장소의 `server/aistudio/server.js`와 같은지 모른다.
- **교과서와의 관계**: 학기 배치(5-1 직업 … 6-2 비교)가 교과서 단원 순서와 맞는지 모른다. 제안서가 정한 묶음이다.
- **이모지 표시**
  - 오래된 Windows 10에서 직업 이모지(👩‍⚕️ 🧑‍🌾 🧑‍✈️ 👩‍🎤 🧑‍🎨 🧑‍🔬, 여러 글자를 이은 것)가 둘로 쪼개져 보일 수 있다.
  - 🪨 🪶(Emoji 13)는 아예 안 보일 수 있다.
  - 기존 🪟도 같은 경우다. Review가 학교 PC에서 확인한다.
- **화면에서 확인할 것**
  - 브라우저 영어 음성이 present 등을 자연스럽게 읽는지.
  - 360px에서 restaurant·scientist 글자가 읽히는 크기인지.
  - 보석 보드가 ZOO·EXERCISE·두 단어 단계에서 100번 시도 안에 만들어지는지.
- **색**
  - 새 색 4개가 서로·기존 색과 잘 구별되는지, 색약 학생에게 어떻게 보이는지.
  - 대비 값은 공식으로만 계산했다.
- **그림**: Canva·ChatGPT로 기존 화풍을 그대로 재현할 수 있는지.
- **보석 저장본**: 보석 게임 저장 단계 목록이 남아 있는 학교 기기가 얼마나 되는지.
- **부록 A**: 초안 함정 단어 중 기본 어휘 799개 밖 단어가 얼마나 되는지. Build가 대조한다.
- **CSV**: 엑셀에서 '5-1'이 날짜로 보이는지(기존 '3-1'과 같은 문제).
- **다른 계획**: spec-teacher-words.md가 아직 승인 전이다. 그 계획이 바뀌면 17.2·17.7을 맞춰 고친다.

### 부록 A. `listen/similar.js` 새 항목 초안 (Build가 799개 목록·동음이의어·과거형 규칙으로 다시 확인)
- **5-1**
  - doctor: actor, color, doll / nurse: horse, purse, nice / farmer: farm, father, hammer
  - pilot: pillow, plot, pink / singer: sing, finger, single / dancer: dance, danger, dinner
  - artist: art, arm, aunt / police: polite, place, pencil / scientist: science, scissors, artist
  - violin: video, visit, violet / math: bath, mat, path / science: silence, scene, scissors
  - music: magic, museum, mushroom / art: arm, ant, part / lunch: bunch, punch, lucky
  - homework: homeroom, hometown, network / piano: panda, potato, plane / guitar: sugar, guide, garden
  - baseball: basketball, football, snowball / tennis: tent, ten, tunnel
- **5-2**
  - hospital: hotel, house, festival / library: lady, lily, lovely / restaurant: restroom, rest, return
  - bank: band, tank, back / church: chicken, cheese, search / city: kitty, silly, sixty
  - store: story, stone, score / town: down, tower, toy / zoo: too, zero, shoe
  - market: basket, marker, carpet / left: lift, life, lamp / right: night, bright, fight
  - road: load, toad, rock / street: sweet, sheet, strong / bridge: fridge, bride, bread
  - map: mop, cap, nap / subway: highway, railway, someday / taxi: task, text, tiny
  - airplane: air, airport, apple / walk: wake, talk, wall
- **6-1**
  - sunny: funny, bunny, sun / rainy: rain, tiny, ready / snowy: snow, show, slowly
  - cloudy: cloud, clown, cloth / windy: wind, winner, sandy / hot: hat, hit, pot
  - cold: gold, hold, cool / spring: string, strong, spray / summer: hammer, super, sugar
  - fall: ball, wall, fail / winter: window, winner, writer / umbrella: under, uncle, usual
  - sick: sock, kick, stick / head: heat, hand, bed / nose: rose, note, noise
  - tooth: truth, touch, toast / ear: year, car, eat / eye: bye, key, egg
  - exercise: exit, excite, exam / water: later, waiter, writer
- **6-2**
  - trip: trap, drip, tip / beach: peach, teach, bench / mountain: fountain, monster, mouth
  - sea: tea, seat, sad / camping: camp, jumping, clapping / ticket: pocket, rocket, tickle
  - movie: move, money, mommy / festival: feast, fresh, hospital / camera: camel, cream, corner
  - present: pleasant, parent, print / big: bag, pig, dig / small: smell, smile, mall
  - tall: tail, tell, ball / long: song, lung, along / fast: last, past, fist
  - slow: blow, low, snow / heavy: happy, heater, navy / light: night, fight, lift
  - old: gold, hold, owl / young: yellow, yummy, yarn
- **일부러 넣지 않은 동음이의어**: right–write, road–rode, sea–see, nose–knows, eye–I, beach–beech, tail(tall 함정)은 tale과 짝이 아님.

### 부록 B. 그림 장면 메모 (글자·숫자 없이)
- **5-1**
  - 직업: 직업마다 도구가 보이는 아이 한 명이다.
    - doctor는 청진기, nurse는 간호사 모자·주사기 없이 반창고, farmer는 밀짚모자·당근 밭, pilot은 조종사 모자·비행기.
  - music = 음표만. art = 이젤 위 액자 그림만(사람 없음). science = 현미경·플라스크만. scientist = 보안경 쓴 아이와 플라스크.
  - lunch = 식판. homework = 공책과 연필, 책상.
  - baseball = 야구공·방망이(⚽와 구별). tennis = 라켓·공.
- **5-2**
  - hospital = 빨간 십자 건물. bank = 동전·지폐가 보이는 건물(글씨 없음). church = 첨탑 건물. store = 차양이 있는 작은 가게. market = 과일 노점 여러 칸.
  - road = 차가 다니는 넓은 찻길. street = 가로등·가게가 있는 동네 길.
  - left·right = 화살표 표지판 하나씩(글자 없음). map = 접힌 지도.
  - taxi = 지붕 등이 있는 노란 차(글자 없음). subway = 지하철 입구와 열차. walk = 걷는 아이 옆모습.
- **6-1**
  - rainy = 우산 없이 비 오는 거리. snowy = 눈사람 없이 눈 내리는 풍경. cloudy = 해를 가린 회색 구름. windy = 바람에 날리는 나뭇잎·머리카락.
  - hot = 땀 흘리는 아이와 해. cold = 눈 없이 떨고 있는 아이.
  - spring = 새싹과 꽃. summer = 수박. fall = 떨어지는 단풍잎. winter = 눈 덮인 나무.
  - sick = 체온계를 문 아이가 침대에 누움.
  - head·nose·tooth·ear·eye = 그 부위를 크게 강조(나머지는 흐리게).
  - exercise = 줄넘기 아이. water = 물컵.
- **6-2**
  - trip = 여행 가방. beach = 모래·파라솔. mountain = 산봉우리. sea = 파도.
  - 비교 형용사는 3차, 선생님 확인 뒤에 넣는다.
    - big·small = 큰 공 하나 / 작은 공 하나. 둘 다 그리지 말고 답 하나만 크게, 비교 대상은 흐리게.
    - tall = 키 큰 기린. long = 긴 뱀. fast = 달리는 치타(속도선). slow = 달팽이.
    - heavy = 저울이 기운 바위. light = 떠 있는 깃털. old = 할아버지. young = 아기.

### 부록 C. 보석 게임 31~50단계 초안

| 단계 | id | 단어 | 학기 | 등급(기존 같은 등급 설정을 따름) |
|---|---|---|---|---|
| 31 | g56-easy-1 | ART | 5-1 | 초급: 6×6, 60초 |
| 32 | g56-easy-2 | ZOO | 5-2 | 초급 |
| 33 | g56-easy-3 | EAR | 6-1 | 초급 |
| 34 | g56-easy-4 | SEA | 6-2 | 초급 |
| 35 | g56-med-1 | MATH | 5-1 | 중급: 7×7, 90초 |
| 36 | g56-med-2 | TAXI | 5-2 | 중급 |
| 37 | g56-med-3 | NOSE | 6-1 | 중급 |
| 38 | g56-med-4 | TRIP | 6-2 | 중급 |
| 39 | g56-hard-1 | PIANO | 5-1 | 고급: 8×8, 120초 |
| 40 | g56-hard-2 | BEACH | 6-2 | 고급 |
| 41 | g56-hard-3 | HOT + COLD | 6-1 | 고급, 두 단어 |
| 42 | g56-hard-4 | BIG + SMALL | 6-2 | 고급, 두 단어 |
| 43 | g56-exp-1 | DOCTOR | 5-1 | 전문가: 방해 글자 1~2개, 110~120초 |
| 44 | g56-exp-2 | GUITAR | 5-1 | 전문가 |
| 45 | g56-exp-3 | BRIDGE | 5-2 | 전문가 |
| 46 | g56-exp-4 | LEFT + RIGHT | 5-2 | 전문가, 두 단어 |
| 47 | g56-mst-1 | LIBRARY | 5-2 | 마스터: 방해 글자 2개, 와일드카드 최대 1, 100초 |
| 48 | g56-mst-2 | EXERCISE | 6-1 | 마스터 |
| 49 | g56-mst-3 | UMBRELLA | 6-1 | 마스터 |
| 50 | g56-mst-4 | MOUNTAIN | 6-2 | 마스터 |

- **학기별 수**: 5단계씩이다.
  - 5-1: ART, MATH, PIANO, DOCTOR, GUITAR
  - 5-2: ZOO, TAXI, BRIDGE, LEFT+RIGHT, LIBRARY
  - 6-1: EAR, NOSE, HOT+COLD, EXERCISE, UMBRELLA
  - 6-2: SEA, TRIP, BEACH, BIG+SMALL, MOUNTAIN
- **이름 형식**: `Level 31: ART (미술)`이고, 뜻은 `meaning(en)`(예: '미술 🖼️')이다.
- **서로 다른 글자 수(방해 글자 제외)**: 가장 많은 것은 LEFT+RIGHT로 8개다. 방해 글자 2개를 더해도 12개 이하다.

### 부록 D. 한 문제에 함께 내지 않는 짝 초안 (`WORD_CONFUSABLE`, 기존 4짝에 더함)
- **5-1**: doctor–nurse, science–scientist, art–artist(앞부분 규칙으로도 걸러짐), music–singer
- **5-2**: road–street, store–market, city–town
- **6-1**
  - rainy–umbrella, cloudy–rainy, snowy–winter, snowy–cold, winter–cold
  - sunny–hot, sunny–summer, hot–summer, sick–cold, eye–snowy
- **6-2**
  - beach–sea, trip–camping, camping–mountain, movie–ticket, movie–camera
  - big–tall, big–long, tall–long, big–heavy, small–light

### 17.11 소리 카드 (2026-12-04 사용자 요청·승인 "5,6학년 확장 작업에 이어서 넣어줘", 별도 PR)

- **목표**: 카드 뒤집기에서 그림이 없는 단어는 이모지 대신 🔊 **소리 카드**로 짝을 만든다. 소리 카드를 뒤집으면 그 단어 발음이 들린다. 짝은 "영어 단어 카드 + 소리 카드"(듣고 글자 찾기).
- **그림 있음 판단**: `FunEngWords.hasImage(en)` 하나로 통일한다(기본 그림 목록 `listen/images.js` + 선생님 그림, 교사 단어 계획과 같은 기준). 카드 뒤집기의 여러 확장자 찾기(`resolveImg`)는 `hasImage`가 참인 단어에만 쓴다.
- **한 판의 소리 카드 수**: 짝 수의 절반 이하, 최대 3장(1단계 2짝 → 1장, 5단계 8짝 → 3장). 그림 있는 단어를 먼저 뽑고, 그래도 그림 없는 단어가 넘치면 넘친 단어는 지금처럼 이모지 카드.
- **소리 재생**: 기존 `speak()`(브라우저 영어 음성)를 쓴다. 카드를 뒤집는 탭이 사용자 동작이라 iOS에서도 재생된다. START 단추를 누를 때 빈 음성을 한 번 말해 iOS 음성을 깨운다. 영어 음성이 없거나 `speechSynthesis`가 없으면 소리 카드를 쓰지 않고 이모지로 돌아간다.
- **다시 듣기**: 앞면이 열린 소리 카드(짝 맞춘 뒤 포함)를 다시 누르면 다시 들린다. 미리 보기 시간에는 소리 카드가 🔊 그림만 보이고 소리는 나지 않는다.
- **이어폰 안내**: 소리 카드가 있는 판을 시작할 때 한 번 "🔊 소리 카드가 있어요. 이어폰을 쓰면 좋아요" 안내(학생별로 하루 한 번).
- **끄기**: 카드 뒤집기 설정에 "소리 카드" 켜기/끄기(기본 켬, 기기 저장). 끄면 이모지 카드.
- **모양**: Clay 파스텔, 소리 카드 앞면은 연한 하늘색 바탕에 기존 `i-speaker` 아이콘, 접근성 이름 "소리 카드". 색만으로 구별하지 않게 아이콘을 크게.
- **기록**: 바뀌지 않음(서버·시트 변경 없음).
- **작업 순서**: 17.8의 4단계 뒤에 7단계로 한다. 지침 `instructions/32-build-sound-card.md`, `33-review-sound-card.md`(24~31번은 교사 단어 작업이 씀). Review: 그림 0장·일부·전부인 학기, 1~5단계 소리 카드 수, iOS Safari·Chrome·Edge 재생(가능한 범위), 음성 없는 브라우저에서 이모지로 돌아가는지, 3·4학년 회귀.

#### 17.11-1 소리 카드 규칙 바꿈 (2026-12-04 사용자 지시, 이 절이 17.11보다 앞섬)

- 그림이 없는 단어는 **모두** "영어 + 뜻 + 소리 카드" 3장 세트. 한 판 소리 카드 수 제한(짝 수 절반·최대 3)과 "그림 있는 단어 먼저 뽑기"를 없앤다.
- 그림이 있는 단어도 높은 레벨에서 그림 대신 소리 카드로 나와 난이도를 높인다(2026-12-04 사용자 결정 "그림 대신 소리 카드", 3장 세트 유지): 레벨 1~3 없음, 레벨 4는 그림 단어 중 2개, 레벨 5는 3개.
- 영어 음성이 없거나 소리 카드를 끄면: 그림 없는 단어는 이모지 카드, 그림 있는 단어는 그림 카드.
- 듣고 쓰기는 음성이 기본이라 그림 없는 단어도 음성 + 뜻 + 영어로 진행할 수 있다(교사 단어 배정 작업에서 연결).

## 18. 계획 단어를 게임 4종에 넣기 (2026-12-04 요청, 사용자 승인 "추천안대로 진행")

- **자세한 계획**: [docs/plans/spec-plan-words-games.md](docs/plans/spec-plan-words-games.md) (결정 1~9 모두 추천안). 지침 `instructions/31-build-plan-words-games.md`.
- **단어 출처**: 공통 단어 한 겹 `js/lib/words.js`가 `ready({plan:true})`로 부를 때만 교육과정 계획 단어(`data/word-plan-2022.js`)와 원본 관리자가 고친 값(`GET {WORD_REQUEST_URL}/api/word-plan`, 기기 캐시 10분, 캐시가 없으면 최대 3초 기다림)을 합친다. 규칙 R1~R7(글자 모양 `^[a-z]{2,12}$`, 중복은 게임 단어가 이김, 복수형, 같은 학기 같은 뜻, 민감 단어 9개, 게임 단어가 있는 학기, 뜻 있음). 합친 결과 학기당 88~114개, 합계 805개(그림 단어 150개). 포털·교사 단어 목록은 합치지 않는다(숫자 그대로).
- **전환**: 루트 `config.js` `GAME_WORDS: "plan"`(기본, 값이 없어도 plan) / `"game"`(예전처럼 160개, 화면·판이 예전과 같음).
- **게임별**
  - 카드 뒤집기: 소리 카드를 쓸 수 있으면 한 판 = 그림 없는 단어(소리 카드) 1·1·2·2·4장 + 그림 단어. PR 8의 `PIC_SOUND`는 계획 포함일 때 쓰지 않는다. 소리를 못 쓰면 계획 단어를 빼고 예전 판. 뜻이 겹치는 단어·소리가 같은 짝은 한 판에 함께 내지 않는다. 한글 카드 8자 이상은 두 줄 크기.
  - 듣고 쓰기: ⌈n/3⌉은 그림 뭉치, 나머지는 학기 전체에서 영어·한글 뭉치를 번갈아(`ListenPick.buildPlanShare`). 소리 같은 짝은 동시에 떨어지지 않고, 한글 뭉치에 뜻 겹치는 단어를 넣지 않는다.
  - 스피드 퀴즈: 3문제마다 1문제는 그림 단어 덱에서. 보기에 뜻 겹치는 단어를 넣지 않는다.
  - 보석 게임: 코스 상자(기본 단계 1~50 / 학기 단어 3-1~6-2). 학기 코스는 3~8글자 단어로 등급마다 2개씩 10단계를 열 때마다 새로 뽑고 저장하지 않는다(id `sem-5-1-about`, 기록 sem·level 1~10).
- **기록·대시보드**: 서버·시트·기록 규칙은 그대로. 대시보드 보석 최고 미션은 기본 코스 기록(sem '')만 세고, 학생 상세에 "보석 학기 코스" 줄(학기마다 깬 최고 단계·판 수)을 더했다.
- **`LISTEN_SOUNDALIKE`**에 10쌍(two–too, for–four, by–buy, no–know, be–bee, son–sun, meet–meat, wear–where, red–read, wait–weight)을 더했다.
- **교사 단어 목록**: 탭 "그림 단어 아님", 요약 "그림 단어(게임 기본)", 안내 한 줄, R1·R3·R4·R5에 걸린 줄에 "게임 제외 (이유)" 꼬리표.
- **Build에서 계획과 달라진 점**
  - 포털 미리 받기(선택 사항 `prefetchPlan`)는 만들지 않았다.
  - `SEM_COURSE_SKIP`은 비어 있다. 같은 글자가 3번 이상인 14단어를 포함해 학기 코스 후보 762개를 보드 시뮬레이션했을 때 시작 보드에 단어가 이미 있거나 계획된 바꾸기로 풀리지 않는 단어가 없었다.
  - 보석 게임: `GAME_WORDS "game"`이면 코스 상자를 숨긴다(예전 화면 그대로). 마지막에 학기 코스를 골랐던 학생은 계획 단어를 합친 뒤(최대 3초) 그 코스로 시작한다(기본 코스는 기다리지 않음).
  - 대시보드 "보석 학기 코스" 줄은 기록이 있는 학기만 보여 준다.
  - 카드 뒤집기 한글 카드: 8자 이상 두 줄 크기에 더해, 13자 이상 뜻은 위 색 띠 아래에서 줄 간격을 줄여 다섯 줄까지 넣고(글자 사이에서 줄 바꿈), 17자 이상은 작은 카드(폭 55px 미만, 360px 5단계)에서만 최소 글자 크기를 10px로 낮춘다. 지금 데이터의 가장 긴 뜻은 10자(11px 그대로)이고, 20자는 원본 관리자가 고친 뜻에만 생길 수 있다.
  - 보석 게임: 마지막에 학기 코스를 골랐던 학생은 계획 단어를 기다리는 동안 코스 상자 아래에 "학기 단어를 불러오는 중…"이 보이고 보드는 비어 있다(최대 3초).
