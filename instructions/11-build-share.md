# Build 지침 — 공유 준비 (기록 주소 잠금, 카드 뒤집기 메인으로, SHARE.md, README)

> 담당: Build 서브에이전트 (opus). 근거: `spec-share.md` 1장 A~D. 먼저 `CLAUDE.md`, `HANDOFF.md`, `spec-share.md`를 읽는다.

## 1. 할 일

### A. 기록 주소 잠금 `RECORD_SITE`
- 루트 `config.js`에 `RECORD_SITE: "hyunsik-jo20.github.io/word-jewel-quest",` 를 `RECORD_URL` 바로 아래에 더하고, 초등 교사가 메모장으로 이해할 수 있게 한국어 주석을 단다(뜻: "이 주소에서 열렸을 때만 RECORD_URL로 기록을 보냄. 복제했다면 내 사이트 주소로 바꾸거나 비워 두세요").
- `js/lib/records.js`의 `url()`에서 잠금을 건다. 모든 화면(포털 `settings.js`의 `rec().url()`, 카드 뒤집기·보석·듣고 쓰기·스피드 퀴즈)이 이 함수를 거치므로 한 곳만 고친다. `configure()`로 받은 덮어쓰기 주소(memory/config.js)에도 똑같이 적용한다.
  - 비교: `RECORD_SITE`를 소문자로, 앞의 `http(s)://`와 끝의 `/` 제거. 현재 위치는 `location.host + location.pathname`(소문자). 현재 위치가 `RECORD_SITE`로 시작하고 그 다음 글자가 없거나 `/`이면 통과(예: `.../word-jewel-quest-copy`는 통과하면 안 됨).
  - `RECORD_SITE`가 비어 있거나 없으면 잠금 없음.
  - `localhost`·`127.0.0.1`·`file:`에서 열면 잠금에 걸린다(실제 서버로 시험 기록이 가지 않게) — 의도된 동작. 단 Review가 시험할 수 있도록 `RECORD_SITE`를 비우면 잠금이 풀린다는 점을 주석에 적는다.
  - 잠겼는지 알 수 있게 `FunEngRecords.locked()`(boolean)를 내보낸다.
- 포털: 잠금 때문에 체험 모드일 때 교사 로그인 화면과 대시보드의 체험 모드 안내 자리에 "이 사이트 주소가 config.js의 RECORD_SITE와 달라서 기록을 보내지 않아요. SHARE.md를 보세요." 같은 한 줄을 보여 준다. 기존 체험 모드 안내 코드를 찾아 거기에 더한다. 학생 화면에는 보이지 않아도 된다.
- 기존 동작(잠금 통과 시)은 하나도 바뀌면 안 된다.

### B. 카드 뒤집기 "메인으로"
- `memory/index.html` 약 785줄: `MAIN_URL`이 비어 있으면 숨기지 말고 `../#/select`로, `target="_top"`을 준다(포털 iframe 안에서도 전체 창이 이동). `MAIN_URL`이 있으면 그 주소. `#noauth-main`도 같게(로그인 없이 들어온 경우엔 `../#/`로 가는 것이 더 맞으면 그렇게 하고 보고).
- `memory/config.js`·`memory/README.md`의 설명 주석을 새 동작에 맞춘다.

### C. `SHARE.md` (저장소 맨 위, 새 파일)
- 독자: GitHub를 처음 쓰는 초등 선생님. 한국어, 짧은 문장, 번호 순서, 화면에서 누를 버튼 이름을 굵게.
- 차례: ① 무엇을 얻나(우리 반 전용 Fun English 주소 + 내 구글 시트 기록) ② 준비물(GitHub 계정, 개인 구글 계정) ③ GitHub 가입 ④ **Use this template → Create a new repository**, Public 선택(무료 계정 Pages 조건) ⑤ Settings → Pages → Branch `main` / `/ (root)` → Save, 1~2분 뒤 주소 확인 ⑥ 기록 서버 만들기: `server/aistudio/설정_안내.md`로 안내(내용을 베끼지 말고 링크, 걸리는 시간 약 20~30분) ⑦ `config.js` 고치기: `RECORD_URL` = 내 서버 주소, `RECORD_SITE` = `아이디.github.io/저장소이름`, `SCHOOL_NAME`·학년·반·번호 범위 ⑧ 확인하기(학생 1-99-01 같은 시험 번호로 한 판 → 시트에 줄 생김 → 교사 코드로 대시보드) ⑨ (선택) 단어 바꾸기(`memory/words.js` 등 실제 단어 파일 위치를 확인해 적기) ⑩ 학생에게 주소·QR 나눠 주기 ⑪ 알아 둘 점: 업데이트가 자동으로 오지 않음, 교사 코드·키를 저장소에 적지 말 것, 학생 정보는 학년·반·번호만, RECORD_SITE를 안 고치면 기록이 안 쌓임 ⑫ 문제가 생기면(표).
- 앱 화면에는 SHARE.md 링크를 넣지 않는다.

### D. `README.md`
- 맨 위에 "이 앱을 우리 학교에서 쓰려면 → [SHARE.md](SHARE.md)" 안내를 넣는다.
- 첫 목록의 원본 앱 주소들은 "원본 체험 주소(조현식 선생님 반 기록 서버에 연결됨, 다른 학교 학생에게 나눠 주지 마세요)"로 성격을 밝힌다. 설정 표에 `RECORD_SITE`를 더한다.

## 2. 수정 범위
- 고칠 수 있는 파일: `config.js`, `js/lib/records.js`, 체험 모드 안내를 보여 주는 포털 화면 파일(`js/screens/teacher-login.js`, `js/screens/dashboard.js` 등 필요한 곳만), 필요하면 관련 CSS 한두 줄, `memory/index.html`(메인으로 부분만), `memory/config.js`, `memory/README.md`, `README.md`, 새 파일 `SHARE.md`.
- 손대지 말 것: `CLAUDE.md`, `spec.md`, `spec-share.md`, `design/`, `instructions/`, `server/`, `jewel/`, `listen/`, `speed/`, `review.md`, LICENSE(만들지 않음).
- 실제 서버(`*.ai.studio`)로 요청을 보내지 않는다. git 커밋·푸시 금지. 띄운 프로세스는 정리한다.

## 3. 스스로 확인
- `node --check`로 바꾼 JS 확인.
- 잠금 판단 함수를 Node나 브라우저에서 표로 시험: 원본 주소 통과 / 다른 아이디 / 같은 아이디 다른 저장소 / 접두어만 같은 저장소(`word-jewel-quest-copy`) / localhost / RECORD_SITE 비움 / `https://` 붙여 적음 / 끝에 `/` 붙여 적음.
- 로컬 서버(`python3 -m http.server`)에서 포털·카드 뒤집기를 열어 콘솔 오류 0, 체험 모드 안내 문구, 메인으로 버튼 동작 확인(Playwright 사용 가능, 실제 서버 요청은 `page.route`로 막기).

## 4. 보고
바꾼 파일 목록, 각 항목을 어떻게 했는지, spec과 다르게 한 점, 시험 결과를 한국어로 짧게.
