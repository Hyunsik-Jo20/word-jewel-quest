# Build 지침 — 학년·반·번호 로그인 + 구글 시트 기록 + 교사 대시보드

> 담당: Build 서브에이전트 (opus, 추론 강도 xhigh)
> 근거: `spec.md` 14장 (2026-12-01 사용자 승인), 사용자 추가 요청
> 저장소: `/home/claude/word-jewel-quest` (GitHub Pages `https://hyunsik-jo20.github.io/word-jewel-quest/` 에서 그대로 열려야 함)

## 1. 목표

1. 학생은 **학년·반·번호만 골라** 들어간다. 구글 로그인 버튼, 아이디·비밀번호 칸을 모두 없앤다.
2. 카드 뒤집기(`memory/`)·보석 게임(`jewel/`) 결과를 **서버(Google AI Studio 앱)** 로 보내 **구글 시트**에 쌓는다.
3. 교사는 **별도 교사 로그인**(교사 코드 1개)으로 들어가고, 대시보드에서 **학생별 결과를 차트 + 목록**으로 본다.
4. 서버 주소가 아직 없으면(빈 값) 지금처럼 **체험 모드**로 동작한다(예시 데이터·이 기기 저장). 지금 공개 주소가 깨지면 안 된다.
5. AI Studio에 올릴 **서버 코드와 선생님용 설정 안내서**를 만든다.

## 2. 수정 범위

- **고칠 것**: `index.html`, `js/` 아래 파일(특히 `js/services/`, `js/screens/student-login.js`, `js/screens/teacher-login.js`, `js/screens/dashboard.js`, `js/screens/intro.js`의 로그인 안내 문구, `js/ui/login-form.js`), `css/` 아래 화면 CSS(필요한 만큼), `memory/index.html`, `memory/config.js`, `jewel/index.html`, `jewel/js/game.js`(기록 보내기만), `README.md`(설정 절 추가)
- **새로 만들 것**: 루트 `config.js`, `js/services/sheet/` (auth·data), `js/lib/records.js`(공통 기록 보내기, 필요하면), `server/aistudio/` (서버 코드·안내서)
- **손대지 말 것**: `design/`, `instructions/`, `CLAUDE.md`, `spec.md`, `review.md`, `jewel/js/board.js`·`levels.js`(게임 규칙), Clay 테마 파일의 색·글꼴 토큰(`css/clay-theme.css`, `jewel/css/clay.css`)은 새 클래스 추가만 허용
- git 커밋·푸시는 하지 않는다.
- 외부 라이브러리·빌드 도구를 쓰지 않는다(지금처럼 순수 HTML·CSS·ES 모듈). 차트는 직접 그린 SVG.

## 3. 설정 한 곳: 루트 `config.js`

```js
// 메모장으로 열어 따옴표 안의 값만 바꾸세요.
window.FUNENG_CONFIG = {
  // AI Studio 앱(서버) 주소. 예: "https://fun-english-records-xxxx.run.app"  (끝에 / 없이)
  // 비워 두면 체험 모드: 예시 데이터로 보이고 기록은 이 기기에만 남습니다.
  RECORD_URL: "",
  SCHOOL_NAME: "",          // 화면에 보일 학교 이름(선택)
  GRADES: [3, 4, 5, 6],     // 로그인 화면 학년 선택지
  MAX_CLASS: 12,            // 반 선택지 1..MAX_CLASS
  MAX_NUMBER: 40            // 번호 선택지 1..MAX_NUMBER
};
```
- 포털 `index.html`은 `config.js`를 모듈보다 먼저 일반 `<script>`로 불러온다.
- `memory/index.html`, `jewel/index.html`은 `../config.js`를 불러온다. `memory/config.js`의 `RECORD_URL`이 비어 있으면 루트 값을 쓴다(기존 선생님 설정과 호환).

## 4. 학생 ID와 로그인

- 학생 ID 형식: `학년-반-번호` 두 자리 번호, 예 `4-2-07`. 화면 표시는 `4학년 2반 7번`.
- 학생 로그인 화면(#/login/student): 학년·반·번호 세 개의 큰 선택(초등학생이 누르기 쉬운 큰 버튼 또는 select, 최소 48px) + `시작하기!` 버튼. 마스코트·Clay 디자인 유지. 마지막 선택을 localStorage에 기억해 다음에 미리 골라 둔다. 하나라도 비면 알림(색 + 아이콘 + 문장).
- 세션: 지금처럼 sessionStorage에 `{role:'student', userId:'4-2-07', grade:4, cls:2, num:7}`. 학생 user 객체는 fixtures에 없어도 만들어져야 한다(이름 = `4학년 2반 7번`, 아바타 글자 = 번호, classLabel = `4학년 2반`).
- 인트로 화면·게임 선택 화면 등에서 "구글 계정"·"아이디" 로그인 안내 문구를 학년·반·번호 기준으로 바꾼다.
- 게임 자리 화면(play.js)은 게임 iframe 주소에 `nick=4-2-07`(학생 ID)을 넘긴다.

## 5. 기록 보내기 (두 게임 공통 규칙)

서버 API (서버 주소 = `RECORD_URL`):

| 요청 | 내용 | 응답 |
|---|---|---|
| `POST {URL}/api/record` | 본문은 JSON 문자열, `Content-Type: text/plain;charset=utf-8` (CORS 사전 요청을 피하려고 text/plain, `mode:'no-cors'`) | 무시 |
| `GET {URL}/api/records?code=교사코드` | 전체 기록 | `{ ok:true, records:[...] }` / 코드가 틀리면 `{ ok:false, error:'BAD_CODE' }` |
| `GET {URL}/api/player?student=4-2-07&game=memory` | 그 학생의 진행(카드 뒤집기 학기별 깬 단계·최고 점수) | `{ ok:true, progress:{ '3-1':{cleared, best:{1:점수}} } }` |
| `GET {URL}/api/rank?game=memory&sem=3-1` | 순위 (최대 40명) | `{ ok:true, list:[{student, cleared, total}] }` |
| `GET {URL}/api/health` | 연결 확인 | `{ ok:true }` |

기록 한 줄(JSON) 모양:
```json
{ "student":"4-2-07", "grade":4, "cls":2, "num":7,
  "game":"memory" | "jewel",
  "sem":"3-1",            // 카드 뒤집기 학기 (보석은 "")
  "level":3,               // 카드 뒤집기 단계 1~5, 보석은 미션 순번(1~)
  "mission":"exp-2",      // 보석 미션 id (카드 뒤집기는 "")
  "words":"FLOWER",       // 보석 목표 단어(여러 개면 & 로), 카드 뒤집기는 ""
  "score":1234, "cleared":true, "seconds":57, "moves":12,
  "ts":"2026-12-01T09:12:00+09:00" }
```
- 카드 뒤집기: 이미 있는 `sendRecord`/대기열(`db.pending`)/`syncPlayer`/순위 기능을 이 API로 바꾼다. `nick`은 학생 ID로 쓴다. 연습 모드 기록은 보내지 않는다(지금 규칙 유지).
- 보석 게임: 미션 성공(모든 목표 단어 완성)과 시간 초과(실패) 때 한 줄 보낸다. `nick` 쿼리가 없으면(단독 실행) 보내지 않는다. 인터넷이 끊겨도 잃지 않도록 localStorage 대기열에 넣고 다음에 다시 보낸다(카드 뒤집기와 같은 방식, 최대 300줄).
- `RECORD_URL`이 비어 있으면 아무것도 보내지 않는다(오류 없이).

## 6. 교사 로그인 (별도 화면)

- #/login/teacher: 구글 로그인·이메일 칸을 없애고 **교사 코드** 칸 하나 + `대시보드로` 버튼. (코드 보기 토글은 유지 가능)
- `RECORD_URL`이 있으면 `GET /api/records?code=` 로 확인 → ok면 sessionStorage에 `{role:'teacher', code}` 저장 후 #/dashboard. 틀리면 "교사 코드가 맞지 않아요" 알림. 연결 실패면 "기록 서버에 연결할 수 없어요" 알림.
- `RECORD_URL`이 비어 있으면 아무 코드나 넣어도 **체험 대시보드**(지금 예시 데이터)로 들어가고, 화면 위에 "체험 모드: 예시 데이터예요. 기록 서버를 연결하면 우리 반 기록이 보여요." 띠를 보인다.
- 학생 화면에서 교사 화면으로 가는 링크는 지금처럼 오른쪽 위 작은 버튼으로 둔다(학생이 실수로 누르기 어렵게).

## 7. 교사 대시보드 (학생별 차트 + 목록)

`js/services/sheet/data.js`가 기록 배열을 받아 화면이 쓸 모양으로 계산한다(서버 연결 시). 체험 모드는 지금 fixtures를 같은 모양으로 바꿔 쓴다.

화면 구성(Clay 디자인, 데스크톱 2단 / 좁은 화면 1단):
1. **위 필터**: 학년·반 선택(기록에 있는 반만), 기간(이번 주 / 최근 30일 / 전체), 게임(전체·카드 뒤집기·보석), `새로고침` 버튼, 마지막 불러온 시각.
2. **요약 카드 4개**: 참여 학생 수, 총 판 수, 평균 성공률, 가장 많이 한 게임.
3. **반 차트**: 최근 14일 날짜별 판 수 막대 차트(게임별 색 누적: 카드=노랑, 보석=청록).
4. **학생 목록 표**: 번호, 학생(4학년 2반 7번), 마지막 학습(상대 시간), 판 수, 성공률(막대+%), 카드 뒤집기 최고 단계, 보석 최고 미션, 최고 점수. 열 제목을 눌러 정렬. 기록이 없는 번호는 보이지 않아도 된다.
5. **학생 상세(목록에서 한 명 누르면 오른쪽/아래 패널)**:
   - 점수 추이 선 차트(최근 20판, 게임별 색 점·선, x축 날짜)
   - 게임별 진행: 카드 뒤집기 학기별 깬 단계(5칸 막대), 보석 미션 최고 단계(30칸 중 몇)
   - 최근 기록 목록 10줄(시간, 게임, 단계/미션, 점수, 성공·실패 배지)
   - 닫기 버튼, 키보드로도 열고 닫을 수 있게(버튼·Esc)
6. **CSV 내려받기** 버튼(현재 필터의 기록, UTF-8 BOM, 엑셀에서 한글 깨지지 않게).
- 차트는 SVG로 직접 그린다. 색만으로 구분하지 않도록 범례와 수치 라벨(마우스를 올리면 title 툴팁)을 둔다. 데이터가 없으면 "아직 기록이 없어요" 빈 상태.
- 학생 아이디 생성·관리 메뉴는 이제 필요 없으므로 없애거나 "학년·반·번호로 바로 들어가요" 안내로 바꾼다.

## 8. 서버: `server/aistudio/`

AI Studio Build(Node.js 서버 + Cloud Run 배포)에 그대로 옮길 수 있는 작은 서버와 안내서를 만든다.

- `server/aistudio/server.js` — Express(또는 Node 기본 http). 위 5장 API 전부. 모든 응답에 `Access-Control-Allow-Origin: *`, `OPTIONS` 처리. `POST /api/record`는 text/plain 본문을 JSON으로 파싱하고 값 검증(학생 ID 정규식 `^[1-6]-\d{1,2}-\d{2}$`, game 두 값, 점수 0~1,000,000, 문자열 길이 제한) 후 시트에 한 줄 추가. 빈도 제한(같은 IP 분당 120회) 정도의 간단한 보호.
- 시트 접근: **googleapis** 패키지 + **서비스 계정** 키(JSON)를 비밀값 `GOOGLE_SERVICE_ACCOUNT_JSON`으로 받는다. 시트 ID는 `SHEET_ID`, 교사 코드는 `TEACHER_CODE` 비밀값. 첫 실행 때 `기록` 탭과 머리글(시간, 학생, 학년, 반, 번호, 게임, 학기, 단계, 미션, 단어, 점수, 결과, 걸린시간, 움직임)을 만든다.
- 읽기 API는 매번 시트를 읽되 30초 캐시.
- `server/aistudio/package.json` — `start` 스크립트, Node 20.
- `server/aistudio/AI_STUDIO_PROMPT.md` — 선생님이 AI Studio Build 채팅창에 그대로 붙여 넣을 **한국어 프롬프트**(위 API·시트 구조·비밀값 이름을 그대로 담아, AI Studio 에이전트가 같은 서버를 만들게 함. server.js 내용을 함께 붙여 넣으라는 안내 포함).
- `server/aistudio/설정_안내.md` — 선생님용 단계별 안내(한국어, 초보자 눈높이, 번호 목록):
  1. 구글 시트 새로 만들기 → 주소에서 시트 ID 복사
  2. Google Cloud 콘솔에서 Sheets API 사용 설정, 서비스 계정 만들기, 키(JSON) 내려받기
  3. 시트 공유에 서비스 계정 이메일을 **편집자**로 추가
  4. AI Studio(aistudio.google.com) → Build → 새 앱 → 프롬프트 붙여 넣기 → 서버 파일 확인
  5. 설정(Secrets)에 `GOOGLE_SERVICE_ACCOUNT_JSON`, `SHEET_ID`, `TEACHER_CODE` 넣기
  6. 배포(Deploy to Cloud Run) → 나온 주소 복사 (결제 계정 연결이 필요할 수 있음을 적기)
  7. 저장소의 `config.js` `RECORD_URL`에 주소 붙여 넣기(GitHub 웹에서 연필 아이콘으로 고치는 방법)
  8. 확인: `주소/api/health` 열어 `{"ok":true}` 보이기, 학생으로 한 판 → 시트에 줄 생김, 교사 코드로 대시보드
  - 서비스 계정 키와 교사 코드는 **저장소·채팅에 올리지 말 것** 경고.
- 서버 코드에 비밀값을 적지 않는다.

## 8-1. 개인정보 원칙 (사용자가 이 방식을 고른 이유)

- 이름·이메일·구글 계정 등 **학생 개인정보를 어디에도 받거나 저장하거나 보내지 않는다.** 저장·전송되는 학생 정보는 학년·반·번호뿐이다.
- 체험 모드 예시 데이터도 지어낸 이름 대신 `4학년 2반 7번`처럼 번호로만 보이게 바꾼다(fixtures의 name을 화면에 쓰지 않거나 번호 표기로 교체).
- 서버는 IP 주소를 시트에 기록하지 않는다(빈도 제한용으로 메모리에만 잠깐 사용).
- 로그인 화면에 "이름은 적지 않아요. 학년·반·번호만 골라요." 안내 한 줄.

## 9. 확인 방법 (Build가 직접 할 것)

- `python3 -m http.server`로 열고 Playwright(파이썬, 이미 설치됨)로:
  1. 학생 로그인 → 학년·반·번호 선택 → 게임 선택 → 카드 뒤집기·보석 게임 iframe에 `nick=4-2-07` 전달 확인
  2. 체험 모드(빈 RECORD_URL): 콘솔 오류 없음, 아무 요청도 안 나감
  3. 가짜 서버: `server/aistudio/server.js`를 **시트 대신 메모리 저장**으로 돌리는 테스트 모드(`MEMORY_STORE=1` 환경변수)를 만들어 로컬에서 띄우고, `config.js`를 임시로 그 주소로 바꿔서: 카드 뒤집기 한 단계 성공·보석 미션 성공 → 기록 2줄 저장 확인 → 교사 코드 틀림/맞음 → 대시보드에 그 학생과 차트·상세 표시 확인. 끝나면 `config.js`를 빈 값으로 되돌린다.
  4. 화면 캡처: 학생 로그인, 교사 로그인, 대시보드(목록+상세), 430px 폭 대시보드
- `node --check`로 서버 문법 확인. `npm install`이 되면 실제로 띄워 본다(googleapis 설치가 막히면 MEMORY_STORE 모드만이라도).

## 10. 보고

끝나면 다음을 짧게 보고한다: 바꾼 파일 목록, 9장 확인 결과(캡처 경로 포함), spec과 다른 점, 남은 문제.
