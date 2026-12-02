# Build 지침 — 03 듣고 쓰기 (Listen & Type)

> 담당: Build 서브에이전트 (opus, 추론 강도 xhigh)
> 근거: `spec.md` 15장 (2026-12-02 사용자 승인)
> 저장소: `/home/claude/word-jewel-quest` (GitHub Pages `https://hyunsik-jo20.github.io/word-jewel-quest/` 에서 그대로 열려야 함)

## 1. 목표

새 게임 `listen/`을 만든다. 하늘에서 **비슷한 단어 3~4장이 한 줄(뭉치)** 로 내려오고, 내려오는 동안 **정답 영어 단어를 음성으로** 읽어 준다. 학생이 **들은 영어 단어를 입력**하면 뭉치 전체가 한꺼번에 사라진다.

## 2. 수정 범위

- **새로 만들 것**: `listen/index.html`, `listen/listen.js`(필요하면 여러 파일), `listen/listen.css`, `listen/README.md`
- **고칠 것**
  - `js/content/games.js`의 `listen` 항목: 이름 **듣고 쓰기**, label `03 LISTEN`, skill `듣기·쓰기`, `url: 'listen/index.html'`, desc·steps·soon을 새 규칙으로. 학생 게임 선택·플레이 화면이 이 게임을 iframe으로 열도록(카드 뒤집기·보석과 같은 방식, `nick=학생ID`).
  - 게임 선택 화면·플레이 화면에서 listen 전용으로 필요한 최소 수정
  - 교사 대시보드(`js/services/sheet/data.js`, `js/services/sheet/demo.js`, `js/screens/dashboard.js`, `css/screens/dashboard.css`): 게임 필터·요약·차트·학생 상세에 `listen`(듣고 쓰기, 색 = 보라 `--cobalt`) 추가, **'자주 틀린 단어' 패널**(반·기간 필터 적용, 놓친 횟수 상위 10개, 단어 눌러 발음 듣기) 추가
  - `server/aistudio/server.js`, `server/aistudio/AI_STUDIO_PROMPT.md`, `server/aistudio/설정_안내.md`: `GAMES`에 `'listen'` 추가, 기록 줄에 `missed`(놓친 단어, 소문자 영어 단어를 `,`로, 최대 200자, `^[a-z ,]*$`) 열 1개 추가(시트 머리글 끝에 `놓친단어`, 기존 시트에 열이 없으면 머리글만 덧붙임). 안내서에 "듣고 쓰기 추가 시 AI Studio에서 다시 배포하는 법" 절 추가.
  - `js/lib/records.js`(필요하면 `missed` 필드 허용만), `README.md`(게임 목록)
- **손대지 말 것**: `memory/words.js`(단어 목록), `memory/index.html`, `jewel/`, `design/`, `CLAUDE.md`, `spec.md`, `instructions/`, `review.md`, `config.js`, `css/clay-theme.css`의 기존 토큰(새 클래스 추가만 허용)
- `memory/images/`에는 메인 세션이 Canva 그림(`영어단어.png`, 512×512 투명 또는 흰 배경)을 넣는다. 게임은 그림 파일이 있으면 쓰고, 없으면 그 단어는 **그림 뭉치를 만들지 않는다**(이모지로 대신하지 않음). 그림 있는 단어 목록은 `listen/images.js`에 `window.LISTEN_IMAGES = ['apple', ...]` 형태로 둔다(메인 세션이 그림을 넣은 뒤 채움 — 지금은 아래 70개로 미리 적어 두되, 파일이 없으면 404를 조용히 처리하고 그 단어의 그림 뭉치를 건너뛴다).
  - 그림 70개: 명사 60(`memory/words.js`의 동사가 아닌 단어 전부) + 동작 10: run jump swim fly climb sing eat sleep drink ride
  - 그림 없음 10개: read write draw sit open cook wash wear buy make
- git 커밋·푸시는 하지 않는다. 외부 라이브러리·빌드 도구를 쓰지 않는다.

## 3. 게임 규칙

### 단어와 뭉치
- 단어: `memory/words.js`의 학기별 80개(3-1, 3-2, 4-1, 4-2). 시작 화면에서 학기와 단계를 고른다(카드 뒤집기와 같은 학기 버튼 모양).
- 뭉치 = 같은 높이에서 나란히 내려오는 3장(1~3단계) 또는 4장(4~5단계). 그중 1장이 정답, 나머지는 **비슷한 단어**.
- 뭉치 종류 3가지(무작위, 그림이 없는 단어는 영어·한글만):
  1. **영어 뭉치**: 영어 단어 카드. 오답은 철자·소리가 비슷한 단어 — 같은 첫 글자, 비슷한 길이, 편집 거리 작은 순으로 같은 학기에서 고르고 모자라면 다른 학기에서. 추가로 학기 단어에 없는 **비슷한 철자 단어 목록**을 `listen/similar.js`에 직접 만들어 섞어도 된다(예: cat→cap, hat, cut / bed→bad, red, bet). 초등 수준 실제 영어 단어만, 비속어 금지.
  2. **그림 뭉치**: 정답 단어 그림 + 같은 학기 다른 단어 그림.
  3. **한글 뭉치**: 정답 한글 뜻 + 같은 학기 다른 단어의 한글 뜻.
- 어느 뭉치든 학생이 입력하는 답은 **들은 영어 단어**(대소문자 무시, 앞뒤 공백 무시).

### 소리
- Web Speech API `speechSynthesis`, `lang='en-US'`, 영어 목소리가 있으면 그것을 고름. 뭉치가 나타날 때 1번, 화면 중간쯤에서 1번 더 읽는다.
- **뭉치를 누르면(클릭·터치) 다시 읽는다.**
- 🐢 **천천히 듣기** 토글: 켜면 rate 0.7(기본 0.9).
- 영어 목소리가 없거나 speechSynthesis가 없으면 시작 화면에 "이 기기에서는 영어 음성이 나오지 않아요" 안내, 게임 중에는 뭉치 위에 첫 글자+글자 수 힌트(예: `a _ _ _ _`)를 항상 보여 준다.
- iOS·크롬 자동재생 제한: 시작 버튼을 누를 때 빈 발화로 음성을 깨운다.

### 입력
- 화면 아래 입력칸 + **큰 알파벳 화면 키보드**(QWERTY 3줄 + ⌫ + 확인, 버튼 최소 44px). 실제 키보드 입력도 받는다. 입력칸은 `inputmode="none"`(태블릿 한글 자판 방지)이지만 PC 키보드 입력은 문서 keydown으로 받는다.
- 입력이 화면의 어느 뭉치 정답과 같으면 즉시 그 뭉치가 터진다(Enter 없이). 확인 버튼/Enter는 틀린 경우 칸 흔들림 + 입력 지움.
- 동시에 뭉치가 2개면 정답이 맞는 뭉치만 터진다.

### 진행
- 하트 3개. 뭉치가 바닥에 닿으면 하트 -1, 그 단어는 '놓친 단어'.
- 5단계:

| 단계 | 장수 | 떨어지는 시간(위→바닥) | 동시 뭉치 | 한 판 문제 수 |
|---|---|---|---|---|
| 1 | 3 | 14초 | 1 | 8 |
| 2 | 3 | 12초 | 1 | 10 |
| 3 | 3 | 10초 | 1~2 | 12 |
| 4 | 4 | 9초 | 2 | 14 |
| 5 | 4 | 8초 | 2 | 16 |

- 점수: 맞힘 100 + 남은 높이 비율×50, 연속 맞힘 콤보 +10씩(최대 +50). **첫 글자 힌트** 버튼(💡, 한 판 3번): 가장 아래 뭉치 정답의 첫 글자를 입력칸에 넣어 주고 그 뭉치 점수 -40.
- 문제 수를 모두 내면(하트가 남아 있으면) 성공, 하트 0이면 실패. 단계 성공 시 다음 단계 열림(학기별, 이 기기 localStorage).
- **끝난 화면**: 점수, 맞힌 단어·놓친 단어 목록(영어+뜻+그림 있으면 작은 그림), 단어를 누르면 발음 듣기, 다시 하기·다음 단계 버튼.

### 기록
- `js/lib/records.js`(`FunEngRecords`)로 한 판 끝날 때 한 줄: `game:'listen'`, `sem`, `level`, `score`, `cleared`, `seconds`, `moves`(입력 확인 횟수), `missed`(놓친 단어 `,`로). `nick`(학생 ID)이 없으면 보내지 않는다. 연습 모드(`practice=1`)면 보내지 않는다.

## 4. 디자인

- `../css/clay-theme.css`와 `design/DESIGN.md` Clay 파스텔. 하늘 배경은 밝은 하늘색→크림 그라데이션, 뭉치 카드는 흰 카드 + 종류별 테두리 색(영어=보라, 그림=청록, 한글=황토), 카드 글자 크게(영어 Fredoka 28px 이상, 한글 Jua 24px 이상).
- 뭉치 위에 작은 🔊 표시(누르면 다시 듣기). 터질 때 짧은 반짝임 효과, 놓치면 바닥에서 흐려짐.
- 1024×700 태블릿 가로, 430px 휴대폰 세로 모두 쓸 수 있게. 화면 키보드는 휴대폰에서 아래 고정.
- 색만으로 구분하지 않게 종류 라벨(ABC / 그림 / 가)을 뭉치 왼쪽에 둔다.

## 5. 확인 방법 (Build가 직접 할 것)

- `python3 -m http.server`로 열고 Python Playwright로:
  1. 단독 열기(`listen/index.html?nick=4-2-07`) → 학기·단계 선택 → 뭉치가 3장 한 줄로 내려오는지, 3종류 뭉치가 나오는지(그림 파일이 아직 없으면 그림 뭉치가 안 나오는 것 확인 — 확인용으로 `/tmp`에 임시 PNG 몇 개를 만들어 `memory/images/`에 잠깐 넣었다가 **반드시 지운다**)
  2. `speechSynthesis.speak`을 가로채서 정답 단어로 불리는지, 뭉치 클릭 시 다시 불리는지, 🐢 켜면 rate 0.7인지
  3. 정답 입력(화면 키보드 클릭과 실제 키보드 둘 다) → 뭉치 전체 사라짐, 오답 → 흔들림, 바닥 → 하트 감소, 힌트 → 첫 글자·감점
  4. 끝난 화면 목록, 기록 1줄(가짜 서버 `server/aistudio` `MEMORY_STORE=1`, `missed` 포함) — `config.js`는 임시로만 바꾸고 원래대로 되돌린다
  5. 포털에서 학생 로그인 → 게임 선택 03 → iframe에 `nick` 전달
  6. 대시보드: 듣고 쓰기 필터, 자주 틀린 단어 패널
  7. 캡처: 시작 화면, 게임 중(1024×700, 430×900), 끝난 화면, 대시보드 자주 틀린 단어
- `node --check`로 서버 문법 확인.

## 6. 보고

바꾼 파일, 5장 확인 결과(캡처 경로), spec과 다른 점, 남은 문제를 한국어로 짧게.

## 7. 다시 시작 메모 (2026-12-02, 앞선 Build가 중간에 멈춤)

- 앞선 Build가 남긴 `listen/similar.js`, `listen/images.js`는 그대로 써도 되고 고쳐도 된다(내용을 먼저 확인할 것).
- `memory/images/`에 Canva 그림 **59개**가 이미 들어 있다(`ls memory/images/*.png`). `listen/images.js`는 실제로 있는 59개만 적는다. 아직 없는 11개(socks pants pizza rice egg carrot tomato bus car train boat)는 나중에 추가될 예정이므로, 목록에만 넣으면 되는 구조로 둔다. `memory/images/canva_media_ids.txt`는 메인 세션 메모이니 건드리지 않는다.
- 시험용 임시 PNG는 만들 필요 없다(실제 그림이 있음). `memory/images/`의 파일을 지우거나 바꾸지 않는다.
- `css/screens/dashboard.css`의 범례 색 상자 선택자는 이제 `i.sw`다(게임 선택 화면 스위치 `.sw`와 겹쳐서 바꿈). 듣고 쓰기 색은 `i.sw.c-listen`처럼 추가한다. `.sw`로 시작하는 전역 규칙을 새로 만들지 않는다.
