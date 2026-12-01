# Fun English · 초등 영어 단어 게임

- 앱 주소: https://hyunsik-jo20.github.io/word-jewel-quest/
- 01 카드 뒤집기 (단독): https://hyunsik-jo20.github.io/word-jewel-quest/memory/
- 02 보석 게임 (단독): https://hyunsik-jo20.github.io/word-jewel-quest/jewel/
- 디자인 기준: [design/DESIGN.md](design/DESIGN.md) (Clay 파스텔)

## 로그인과 기록 (설정)

- **학생**: 학년·반·번호만 골라 들어갑니다(이름·아이디·비밀번호·구글 로그인 없음). 학생 ID는 `4-2-07`(4학년 2반 7번) 모양입니다.
- **선생님**: 오른쪽 위 **교사 로그인**에서 교사 코드 하나로 대시보드에 들어갑니다. 학생별 판 수·성공률·최고 기록을 차트와 목록으로 보고, CSV로 내려받습니다.
- **기록**: 카드 뒤집기·보석 게임의 한 단계가 끝날 때마다 기록 서버(Google AI Studio 앱)를 거쳐 **선생님 구글 시트**에 한 줄씩 쌓입니다. 저장되는 학생 정보는 학년·반·번호뿐입니다.
- **설정은 맨 위 폴더의 [`config.js`](config.js) 한 곳**에서 합니다(메모장이나 GitHub 연필 아이콘으로 수정).

| 값 | 뜻 |
|---|---|
| `RECORD_URL` | 기록 서버 주소(끝에 `/` 없이). **비워 두면 체험 모드**: 대시보드는 예시 데이터, 학생 기록은 그 기기에만 남음 |
| `SCHOOL_NAME` | 화면에 보일 학교 이름(선택) |
| `GRADES`, `MAX_CLASS`, `MAX_NUMBER` | 학생 로그인 화면의 학년·반·번호 선택지 |

- 기록 서버 만드는 방법(구글 시트 + 서비스 계정 + AI Studio 배포): **[server/aistudio/설정_안내.md](server/aistudio/설정_안내.md)**
- 서버 코드: [server/aistudio/server.js](server/aistudio/server.js), AI Studio에 붙여 넣을 프롬프트: [server/aistudio/AI_STUDIO_PROMPT.md](server/aistudio/AI_STUDIO_PROMPT.md)
- 서비스 계정 키(JSON)와 교사 코드는 저장소·채팅에 올리지 말고 AI Studio의 Secrets에만 넣으세요.

## 내 컴퓨터에서 보기

- 보석 게임만: `jewel/index.html`을 더블클릭하면 바로 열립니다.
- 전체 포털(로그인·게임 선택): 브라우저 보안 때문에 파일 더블클릭으로는 열리지 않습니다. 위 앱 주소를 쓰거나, 프로젝트 폴더에서 `python -m http.server 8000` 실행 → http://localhost:8000/ 을 여세요.

## 보석 게임 단계

| 단계 | 난이도 | 내용 |
|---|---|---|
| 1~5 | 🟢 초급 | 3글자 단어, 6×6 보드, 60초 |
| 6~10 | 🟡 중급 | 4글자 단어, 7×7 보드, 90초 |
| 11~15 | 🔴 상급 | 5글자 단어·듀얼 미션, 8×8 보드, 120초 |
| 16~25 | 🟣 최상급 | 6글자 단어·듀얼 미션, 방해 보석 추가, 110~120초 |
| 26~30 | 🟣 마스터 | 6~8글자(TEACHER, ELEPHANT), 힌트 보석 1개, 100초 |
