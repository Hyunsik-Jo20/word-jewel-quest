# AI Studio Build 채팅창에 붙여 넣을 프롬프트

> 쓰는 방법 (자세한 순서는 [설정_안내.md](설정_안내.md) 4단계)
> 1. 아래 **"--- 여기부터 복사 ---"** 와 **"--- 여기까지 복사 ---"** 사이 글을 모두 복사해 AI Studio Build 채팅창에 붙여 넣습니다.
> 2. 같은 메시지 맨 끝에, 이 폴더의 `server.js` 파일 내용 **전체**를 이어서 붙여 넣고 보냅니다.
> 3. 서비스 계정 키, 시트 ID, 교사 코드 같은 **비밀값은 채팅창에 쓰지 않습니다.** 설정(Settings) → Secrets 에만 넣습니다.
> 4. 이미 만든 서버에 **듣고 쓰기(listen)·스피드 퀴즈(speed)를 더할 때**는 [설정_안내.md](설정_안내.md)의 "듣고 쓰기·스피드 퀴즈를 더할 때 다시 배포하기" 절을 따르세요(새로 만들 필요 없음, 한 번만 하면 됨).
> 5. 이미 만든 서버에 **선생님 단어 추가(우리 반 단어)** 를 더할 때는 [설정_안내.md](설정_안내.md)의 "단어 추가를 쓰려면 새 server.js로 다시 배포하기" 절을 따르세요.
>
> **만든 뒤 코드(Code) 보기에서 확인할 것**
> - 기록 경로 5개: `POST /api/record`, `GET /api/records`, `GET /api/player`, `GET /api/rank`, `GET /api/health`
> - 단어 경로 5개: `GET /api/words`, `GET /api/word-images`, `POST /api/words/list`, `POST /api/words/save`, `POST /api/words/delete`
> - `/api/health` 응답에 `features: ['words']`가 있는지
> - 단어 API는 교사 코드를 **주소(?code=)가 아니라 POST 본문**에서 읽는지
> - `/api/word-images`만 `Cache-Control: public, max-age=31536000, immutable`(나머지 `/api/`는 `no-store`)인지
> - 시트 탭 `기록`(열 15개)·`단어`(열 10개) 머리글과 Secrets 이름 3개가 그대로인지, 코드에 비밀값이 적혀 있지 않은지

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
  - (선택) `MAX_WORDS`(기본 200), `MAX_WORDS_PER_SET`(기본 30), `WORD_SAVE_PER_MIN`(기본 20), `WORD_BODY_KB`(기본 64) : 선생님 추가 단어 한도
- 학생 개인정보는 받지 않아. 학생은 학년-반-번호(예: `4-2-07`)로만 나타내. **IP 주소는 시트나 로그에 남기지 말고** 빈도 제한에만 메모리에서 잠깐 써.
- `/` 주소에는 "기록 서버가 켜져 있어요" 정도의 짧은 안내만 보여 주면 돼. 기록 내용은 보여 주지 마.

## API (모든 응답에 `Access-Control-Allow-Origin: *`, `OPTIONS` 요청은 204)
| 요청 | 내용 | 응답 |
|---|---|---|
| `POST /api/record` | 본문은 JSON **문자열**, `Content-Type: text/plain;charset=utf-8` (CORS 허용 필요. 게임은 2xx·400이면 다음 줄로, 429·5xx면 30초 뒤 다시 보냄) | `{ ok:true }` / 값이 틀리면 400 `{ ok:false, error }` |
| `GET /api/records?code=교사코드` | 전체 기록 | `{ ok:true, records:[...] }` / 코드가 틀리면 401 `{ ok:false, error:'BAD_CODE' }` |
| `GET /api/player?student=4-2-07&game=memory` | 그 학생의 진행(학기별 깬 단계·단계별 최고 점수, 성공한 기록만). game은 `memory`·`listen`·`speed` | `{ ok:true, progress:{ '3-1':{ cleared:3, best:{ 1:점수 } } } }` |
| `GET /api/rank?game=memory&sem=3-1` | 순위(단계별 최고 점수의 합 순, 최대 40명) | `{ ok:true, list:[{ student, cleared, total }] }` |
| `GET /api/health` | 연결 확인 (`?sheet=1`이면 시트까지 확인). `features`로 교사 화면이 단어 API가 있는지 안다 | `{ ok:true, features:['words'] }` |

기록 한 줄(JSON):
```json
{ "student":"4-2-07", "grade":4, "cls":2, "num":7,
  "game":"memory", "sem":"3-1", "level":3, "mission":"", "words":"",
  "score":1234, "cleared":true, "seconds":57, "moves":12, "missed":"",
  "ts":"2026-12-01T09:12:00+09:00", "rid":"k3j2h4g5f6d7" }
```
- 듣고 쓰기(`"game":"listen"`) 기록은 `missed`에 놓친 단어를, 스피드 퀴즈(`"game":"speed"`) 기록은 틀린 단어를 소문자 영어로 `,` 이어 보낸다. 예: `"missed":"apple,turtle"`. 다른 게임은 빈 글자.
- 검사: 학생 ID 정규식 `^[1-6]-\d{1,2}-\d{2}$`(반·번호 0은 안 됨), game은 `memory`·`jewel`·`listen`·`speed`만, 점수 0~1,000,000, 문자열 길이 제한(학기 5자, 미션 40자, 단어 80자, 놓친 단어 200자·`^[a-z ,]*$`). `memory`·`listen`·`speed`는 학기가 꼭 있어야 해. 학년·반·번호는 학생 ID에서 다시 계산해.
- `rid`는 같은 기록이 두 번 왔을 때 한 번만 적으려고 쓰는 값이야(시트에는 적지 않음).
- `ts`가 이상하거나 너무 옛날/미래면 서버 시각을 써.

## 구글 시트
- 첫 실행 때 `기록` 탭이 없으면 만들고, 1행에 머리글을 넣어:
  `시간, 학생, 학년, 반, 번호, 게임, 학기, 단계, 미션, 단어, 점수, 결과, 걸린시간, 움직임, 놓친단어`
- 이미 `기록` 탭이 있고 머리글이 `움직임`(14칸)에서 끝나면, 기록은 그대로 두고 **맨 끝(O1)에 `놓친단어` 머리글만 덧붙여.** 열 순서는 바꾸지 마.
- 한 줄에 한 판. 시간은 한국 시간 `2026-12-01 09:12:00`, 결과는 `성공`/`실패`.
- 쓰기는 `valueInputOption: 'RAW'` (`3-1`이 날짜로, `=`로 시작하는 글자가 수식으로 바뀌지 않게).
- 읽기 API는 시트를 30초에 한 번만 읽고(캐시), 쓰기는 들어온 기록을 모아 1.1초에 한 번씩 붙여(구글 시트 쓰기 한도 분당 60번).

## 선생님 추가 단어 (시트 `단어` 탭)
교사 화면 "우리 반 단어"에서 선생님이 단어와 그림을 더한다. 교사 코드가 필요한 요청은 코드를 **POST 본문**으로 받는다(주소에 싣지 않음, 요청 기록에 남지 않게). POST 본문은 기록과 같이 `Content-Type: text/plain;charset=utf-8`의 JSON 글자, 크기는 64KB(`WORD_BODY_KB`)까지.

| 요청 | 교사 코드 | 하는 일 | 응답 |
|---|---|---|---|
| `GET /api/words` | 필요 없음 | `보임` 단어 목록(그림 글자는 빼고 그림 버전만)과 학기별 그림 묶음 버전 | `{ ok, words:[{ id, set, en, ko, emoji, img, source, status, updated }], imgv:{ '4-1':'9f2c1a0b' } }` |
| `GET /api/word-images?set=4-1&v=버전` | 필요 없음 | 그 학기 `보임` 단어의 그림 묶음. `v`가 지금 버전과 같을 때만 `Cache-Control: public, max-age=31536000, immutable` | `{ ok, images:{ 아이디:'data:image/webp;base64,…' } }` |
| `POST /api/words/list` | 본문 `{ code, set }` | 그 학기의 모든 단어(숨김·그림 포함)와 사이트 전체 요약. 시트에서 새로 읽는다 | `{ ok, words:[…], all:[{ id, set, en, ko, status, img }], max, perSet }` |
| `POST /api/words/save` | 본문 `{ code, word }` | id가 없으면 새로 만들고, 있으면 고친다(빠진 칸은 그대로, `image:''`이면 그림 지움) | `{ ok, word }` / 400 `BAD_VALUE`(+`field`)·`BAD_IMAGE`·`BAD_WORD`·`DUPLICATE`·`NO_WORD`, 409 `FULL`(+`scope`·`max`), 401 `BAD_CODE` |
| `POST /api/words/delete` | 본문 `{ code, id }` | 그 줄을 비운다(빈 줄은 다음 저장 때 다시 씀) | `{ ok, gone }` (`gone:true`면 이미 없던 줄) |

- 첫 저장 때 `단어` 탭이 없으면 만들고, 1행에 머리글을 넣어: `아이디, 학기, 영어, 뜻, 이모지, 그림, 그림출처, 상태, 만든때, 고친때`
- 검사: 학기 `^[1-6]-[12]$`, 영어 `^[a-z]{2,12}$`, 뜻 0~10자(뜻이 비면 '기본 단어에 그림만 더하기' 줄이라 그림이 꼭 있어야 함), 그 밖에는 그림이나 이모지(이모지 한 개) 중 하나는 꼭. 그림이 있으면 그림 출처(60자까지)가 꼭. `<`·`>`와 제어 문자는 받지 않고, 짧은 금지어 목록(영어·한글)에 걸리면 `BAD_WORD`.
- 그림은 `data:image/(png|jpeg|webp);base64,…` 글자 45,000자까지. 앞 바이트(PNG·JPEG·WebP 표시)가 형식과 맞아야 한다. svg는 받지 않는다.
- 같은 영어 단어는 추가 단어끼리 한 번만(`DUPLICATE`). 사이트 전체 200줄(`MAX_WORDS`), 한 학기 새 단어 30개(`MAX_WORDS_PER_SET`, 그림만 더하는 줄은 세지 않음)를 넘으면 `FULL`.
- 상태는 `보임`/`숨김`. 새 단어는 `보임`. 시간은 한국 시간.
- 단어 저장·지우기도 기록과 **같은 쓰기 줄(1.1초 간격)** 을 거친다(서비스 계정 하나가 쓰기 한도를 함께 쓰므로). 단어 목록은 메모리에 5분 두고, 저장·지우기 때 바로 다시 만든다. 그림 묶음 버전은 그 학기 그림 글자들의 sha1 앞 8자.

## 보호
- 접속 IP는 `X-Forwarded-For`의 **맨 끝** 값을 쓴다(맨 앞은 위조 가능). 같은 IP 분당 600번(RATE_LIMIT_PER_MIN) 넘으면 429 `{ ok:false, error:'TOO_MANY' }` (`/api/health`는 제외). 학생 한 명(학생 ID)은 기록을 분당 30줄까지.
- 교사 코드를 같은 IP에서 10번 틀리면 2분 동안 429(학교는 IP를 함께 쓰므로 짧게). 기록 읽기와 단어 API가 이 잠금을 함께 쓴다.
- 단어 저장·지우기는 같은 IP 분당 20번(`WORD_SAVE_PER_MIN`)까지.
- 교사 코드 비교는 시간 차 공격을 막는 방식(timingSafeEqual)으로.

다 만들면 Secrets에 넣어야 할 값 이름 3개를 다시 알려 주고, 배포(Publish) 뒤 `주소/api/health`가 `{"ok":true,"features":["words"]}`를 돌려주는지 확인하는 방법을 알려 줘. 기록 경로 5개와 단어 경로 5개가 모두 있는지도 목록으로 확인해 줘.

아래가 server.js 내용이야:

--- 여기까지 복사 ---

(여기에 `server.js` 파일 내용 전체를 이어서 붙여 넣으세요)
