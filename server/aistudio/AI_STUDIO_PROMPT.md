# AI Studio Build 채팅창에 붙여 넣을 프롬프트

> 쓰는 방법 (자세한 순서는 [설정_안내.md](설정_안내.md) 4단계)
> 1. 아래 **"--- 여기부터 복사 ---"** 와 **"--- 여기까지 복사 ---"** 사이 글을 모두 복사해 AI Studio Build 채팅창에 붙여 넣습니다.
> 2. 같은 메시지 맨 끝에, 이 폴더의 `server.js` 파일 내용 **전체**를 이어서 붙여 넣고 보냅니다.
> 3. 서비스 계정 키, 시트 ID, 교사 코드 같은 **비밀값은 채팅창에 쓰지 않습니다.** 설정(Settings) → Secrets 에만 넣습니다.

--- 여기부터 복사 ---

초등학교 영어 단어 게임 "Fun English"의 **기록 서버**를 만들어 줘. 화면(프런트엔드)은 필요 없고 Node.js 서버 API만 있으면 돼.
게임 화면은 GitHub Pages(다른 주소)에 있고, 거기서 이 서버로 기록을 보내고 읽어 가. 그래서 모든 응답에 CORS 허용이 필요해.

## 꼭 지킬 것
- 이 메시지 맨 끝에 붙인 `server.js`(Express)를 **그대로** 서버 코드로 써 줘. 프로젝트 구조상 파일 이름이나 위치(예: server.ts)를 바꿔야 하면 바꿔도 되지만, **동작은 똑같이** 옮겨 줘.
- API 경로, 요청·응답 JSON 모양, 시트 탭 이름과 열 순서, 비밀값 이름은 **바꾸지 마.** 게임 쪽 코드가 이 모양에 맞춰져 있어.
- 패키지: `express`, `googleapis`. 서버는 `process.env.PORT`(없으면 3000)로 열어 줘.
- 구글 시트 접근은 **서비스 계정**으로 해. Integrations 패널의 Google Sheets 연동(앱을 쓰는 사람이 각자 "Sign in with Google" 하는 방식)은 **쓰지 마.** 학생은 로그인하지 않고, 서버가 선생님 시트 1개에 대신 써야 해.
- 비밀값은 코드에 적지 말고 환경 변수(Secrets)에서 읽어:
  - `GOOGLE_SERVICE_ACCOUNT_JSON` : 서비스 계정 키 JSON 파일 내용 전체
  - `SHEET_ID` : 구글 시트 ID
  - `TEACHER_CODE` : 교사 코드
  - (선택) `RATE_LIMIT_PER_MIN` : 같은 IP 분당 요청 제한, 기본 600
- 학생 개인정보는 받지 않아. 학생은 학년-반-번호(예: `4-2-07`)로만 나타내. **IP 주소는 시트나 로그에 남기지 말고** 빈도 제한에만 메모리에서 잠깐 써.
- `/` 주소에는 "기록 서버가 켜져 있어요" 정도의 짧은 안내만 보여 주면 돼. 기록 내용은 보여 주지 마.

## API (모든 응답에 `Access-Control-Allow-Origin: *`, `OPTIONS` 요청은 204)
| 요청 | 내용 | 응답 |
|---|---|---|
| `POST /api/record` | 본문은 JSON **문자열**, `Content-Type: text/plain;charset=utf-8` (CORS 허용 필요. 게임은 2xx·400이면 다음 줄로, 429·5xx면 30초 뒤 다시 보냄) | `{ ok:true }` / 값이 틀리면 400 `{ ok:false, error }` |
| `GET /api/records?code=교사코드` | 전체 기록 | `{ ok:true, records:[...] }` / 코드가 틀리면 401 `{ ok:false, error:'BAD_CODE' }` |
| `GET /api/player?student=4-2-07&game=memory` | 그 학생의 진행(학기별 깬 단계·단계별 최고 점수, 성공한 기록만) | `{ ok:true, progress:{ '3-1':{ cleared:3, best:{ 1:점수 } } } }` |
| `GET /api/rank?game=memory&sem=3-1` | 순위(단계별 최고 점수의 합 순, 최대 40명) | `{ ok:true, list:[{ student, cleared, total }] }` |
| `GET /api/health` | 연결 확인 (`?sheet=1`이면 시트까지 확인) | `{ ok:true }` |

기록 한 줄(JSON):
```json
{ "student":"4-2-07", "grade":4, "cls":2, "num":7,
  "game":"memory", "sem":"3-1", "level":3, "mission":"", "words":"",
  "score":1234, "cleared":true, "seconds":57, "moves":12,
  "ts":"2026-12-01T09:12:00+09:00", "rid":"k3j2h4g5f6d7" }
```
- 검사: 학생 ID 정규식 `^[1-6]-\d{1,2}-\d{2}$`(반·번호 0은 안 됨), game은 `memory`·`jewel`만, 점수 0~1,000,000, 문자열 길이 제한(학기 5자, 미션 40자, 단어 80자). 학년·반·번호는 학생 ID에서 다시 계산해.
- `rid`는 같은 기록이 두 번 왔을 때 한 번만 적으려고 쓰는 값이야(시트에는 적지 않음).
- `ts`가 이상하거나 너무 옛날/미래면 서버 시각을 써.

## 구글 시트
- 첫 실행 때 `기록` 탭이 없으면 만들고, 1행에 머리글을 넣어:
  `시간, 학생, 학년, 반, 번호, 게임, 학기, 단계, 미션, 단어, 점수, 결과, 걸린시간, 움직임`
- 한 줄에 한 판. 시간은 한국 시간 `2026-12-01 09:12:00`, 결과는 `성공`/`실패`.
- 쓰기는 `valueInputOption: 'RAW'` (`3-1`이 날짜로, `=`로 시작하는 글자가 수식으로 바뀌지 않게).
- 읽기 API는 시트를 30초에 한 번만 읽고(캐시), 쓰기는 들어온 기록을 모아 1.1초에 한 번씩 붙여(구글 시트 쓰기 한도 분당 60번).

## 보호
- 접속 IP는 `X-Forwarded-For`의 **맨 끝** 값을 쓴다(맨 앞은 위조 가능). 같은 IP 분당 600번(RATE_LIMIT_PER_MIN) 넘으면 429 `{ ok:false, error:'TOO_MANY' }` (`/api/health`는 제외). 학생 한 명(학생 ID)은 기록을 분당 30줄까지.
- 교사 코드를 같은 IP에서 10번 틀리면 2분 동안 429(학교는 IP를 함께 쓰므로 짧게).
- 교사 코드 비교는 시간 차 공격을 막는 방식(timingSafeEqual)으로.

다 만들면 Secrets에 넣어야 할 값 이름 3개를 다시 알려 주고, 배포(Publish) 뒤 `주소/api/health`가 `{"ok":true}`를 돌려주는지 확인하는 방법을 알려 줘.

아래가 server.js 내용이야:

--- 여기까지 복사 ---

(여기에 `server.js` 파일 내용 전체를 이어서 붙여 넣으세요)
