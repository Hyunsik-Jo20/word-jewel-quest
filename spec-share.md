# spec-share.md — 다른 선생님과 공유 준비 (현재 저장소 기준)

> 2026-12-04. 사용자가 다른 채팅에서 세운 계획(12개 결정, 모두 추천안 승인)을 현재 `Hyunsik-Jo20/word-jewel-quest` main에 맞춰 다시 적었다.
> 원래 계획은 이전 버전(eversunk2-tech 저장소, 아이디·비밀번호 로그인) 기준이라 그대로 맞지 않는 항목은 아래 2장에 뺀 이유를 적는다.

## 1. 이번에 할 것

| # | 항목 | 내용 |
|---|---|---|
| A | 기록 주소 잠금 `RECORD_SITE` | 루트 `config.js`에 `RECORD_SITE`(예: `hyunsik-jo20.github.io/word-jewel-quest`)를 더한다. 앱이 열린 주소(호스트+경로 앞부분)가 `RECORD_SITE`와 다르면 `RECORD_URL`을 쓰지 않고 체험 모드가 된다. 그래서 템플릿으로 복제한 다른 학교 사이트의 학생 기록이 원본 선생님 시트로 가지 않는다. `RECORD_SITE`가 비어 있으면 잠금 없음(지금과 같음). 잠금 때문에 체험 모드가 되면 교사 로그인·대시보드에 이유를 한 줄 알린다. |
| B | 카드 뒤집기 "메인으로" 버튼 | `memory/config.js`의 `MAIN_URL`이 비어 있으면 버튼을 숨기던 것을, 기본으로 `../#/select`(게임 고르기, `target="_top"`)로 가게 한다. 보석 게임 버튼과 같은 동작. |
| C | SHARE.md | 다른 선생님용 화면 순서 안내서(저장소 맨 위). Use this template → Pages 켜기 → 기록 서버 만들기(`server/aistudio/설정_안내.md` 연결) → `config.js`의 `RECORD_URL`·`RECORD_SITE` 고치기 → 단어 바꾸기(선택) → 학생에게 주소·QR 나눠 주기 → 업데이트는 자동으로 오지 않음. 앱 화면에는 링크를 두지 않는다. |
| D | README 정리 | 원본 앱 주소를 학생용 주소처럼 보이게 적은 부분을 "원본 체험 주소"로 낮추고, 복제해 쓰는 선생님은 SHARE.md를 보라고 맨 위에 안내. |
| E | 템플릿 지정 | 저장소 주인이 이제 Hyunsik-Jo20이므로 사용자가 직접 Settings → General → Template repository를 켠다(코드 작업 아님, 안내만). |
| F | LICENSE | 저작권자 이름·공동 기여자(sungchul, winter0402, eversunk2-tech) 동의를 사용자가 정한 뒤에 넣는다. 이번 Build에서는 만들지 않는다. |

## 2. 원래 계획에서 뺀 것 (현재 저장소에서는 맞지 않음)

| 원래 항목 | 뺀 이유 |
|---|---|
| 학생 로그인을 "번호와 이름" 칸으로, 비밀번호 칸 빼기, 구글 버튼 "준비 중", 이름 규칙(결정 1~4) | 12/1에 이미 학년·반·번호 선택 로그인으로 바뀌었다(`js/services/sheet/auth.js`). 학생마다 다른 ID(`4-2-07`)가 게임과 시트로 간다. CLAUDE.md는 이름을 받지 않기로 정했으므로 이름 칸을 만들면 개인정보 원칙과 어긋난다. |
| 보석 게임 "메인으로" 경로 고치기 | 지금 링크는 `../#/select`라 Pages에서도 `/word-jewel-quest/#/select`로 맞게 간다. |
| 이름 길이 20자/12자 어긋남, 숫자 이름(07→7) | 학생 ID가 정해진 모양(`학년-반-두자리번호`)이고 서버가 `RAW`로 저장해 바뀌지 않는다. |
| 시트 코드(Code.gs) 고치기 | Apps Script가 아니라 AI Studio 서버(`server/aistudio/server.js`)로 바뀌었다. 잠금은 화면 쪽에서 하므로 서버는 고치지 않는다. |
| 안 쓰는 옛 파일 6개(js/audio.js 등) 지우기 | 이미 없다. |
| 템플릿은 eversunk2-tech 계정만 지정 가능 | 지금 저장소 주인은 Hyunsik-Jo20이다. |
