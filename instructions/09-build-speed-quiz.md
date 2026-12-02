# Build 지침 — 04 스피드 퀴즈 (Speed Quiz, A안)

> 담당: Build 서브에이전트 (opus, 추론 강도 xhigh)
> 근거: `spec.md` 16장 (2026-12-02 사용자 승인)
> 저장소: `/home/claude/word-jewel-quest` (GitHub Pages에서 그대로 열려야 함)

## 1. 목표
새 게임 `speed/`: 4지선다 타임어택 + 콤보. 보자마자 뜻을 떠올리는 순발력 게임. 다른 게임(특히 `listen/`)과 같은 구조·디자인·기록 방식을 따른다.

## 2. 수정 범위
- **새로 만들 것**: `speed/index.html`, `speed/speed.js`(필요하면 여러 파일), `speed/speed.css`, `speed/README.md`
- **고칠 것**
  - `js/content/games.js`의 `speed`: `url: 'speed/index.html'`, desc·steps·soon를 새 규칙으로. 포털에서 iframe으로 열리게(listen과 같은 방식, `nick=학생ID`). 필요하면 `css/screens/play.css`에 speed 창 높이.
  - 대시보드(`js/services/sheet/data.js`, `demo.js`, `js/screens/dashboard.js`, `css/screens/dashboard.css`): 게임 필터·요약·차트·학생 상세·CSV에 `speed`(스피드 퀴즈, 색 = 산호/핫핑크 `--red`) 추가. '자주 틀린 단어'에 speed의 `missed`도 합친다. 범례 색 상자는 `i.sw.c-speed`(전역 `.sw` 규칙 금지).
  - `server/aistudio/server.js`, `AI_STUDIO_PROMPT.md`, `설정_안내.md`: `GAMES`에 `'speed'` 추가. speed 기록도 `sem` 필수, `missed` 허용. 안내서의 '다시 배포' 절을 "듣고 쓰기·스피드 퀴즈 추가 시 다시 배포"로 합친다(한 번만 하면 되도록).
  - `js/lib/records.js`: `speed` 허용(필요한 경우만)
  - `README.md` 게임 목록
- **손대지 말 것**: `memory/`(words.js·images 포함), `jewel/`, `listen/`(재사용할 코드는 복사하지 말고 읽어서 같은 방식으로; 공통으로 빼고 싶으면 남은 문제로 보고), `design/`, `CLAUDE.md`, `spec.md`, `instructions/`, `review.md`, `config.js`, `css/clay-theme.css` 기존 토큰
- git 커밋·푸시 금지. 외부 라이브러리·빌드 도구 금지. 학생 개인정보는 학년-반-번호만.

## 3. 게임 규칙
- 단어: `memory/words.js` 학기별 80개. 그림: `listen/images.js`의 `window.LISTEN_IMAGES`(실제로 있는 그림 목록)를 그대로 불러 써서 `memory/images/영어단어.png`. 그림 없는 단어는 그림이 필요한 문제 유형에서 빠진다.
- 시작 화면: 학기 선택 + 단계 선택(이 기기 localStorage + 서버 진행으로 잠금 해제, listen과 같은 방식), 영어 음성 없음 안내.
- 한 판 **60초**. 가운데 문제 카드 1장 + 아래 큰 보기 버튼(1단계 3개, 2~5단계 4개, 2×2 배치, 최소 높이 64px). PC 키보드 1~4로도 고름.
- 문제 유형 4가지(무작위, 직전과 같은 단어 반복 금지):
  1. 영어 단어 → 한글 뜻 고르기
  2. 영어 단어 → 그림 고르기(정답·오답 모두 그림 있는 단어)
  3. 그림 또는 한글 뜻 → 영어 단어 고르기
  4. 🔊 소리(정답 자동 재생, 카드 누르면 다시) → 그림 고르기(그림 부족하면 영어 보기)
- 오답 보기: 같은 학기 다른 단어. **5단계**는 영어 보기에 철자 비슷한 함정 단어(`listen/similar.js`의 `window.LISTEN_SIMILAR` 또는 그 파일이 제공하는 구조를 읽어 사용)를 섞는다.
- 단계표:

| 단계 | 보기 | 문제 유형 | 문제당 제한 | 성공 기준(60초 안 정답 수) |
|---|---|---|---|---|
| 1 | 3 | 1·2 | 없음 | 8 |
| 2 | 4 | 1·2·3 | 없음 | 10 |
| 3 | 4 | 1~4 | 없음 | 12 |
| 4 | 4 | 1~4 | 5초(넘으면 오답 처리) | 14 |
| 5 | 4 | 1~4 + 함정 보기 | 3초 | 16 |

- 점수: 정답 10점 × 배수. 배수 ×1, 3콤보부터 ×2, 6콤보부터 ×3. 5콤보마다 +3초(남은 시간 표시에 +3s 효과). 오답: 콤보 0, -2초, 정답 보기를 0.6초 보여 줌(초록 테두리) 후 다음.
- **피버 타임**: 10콤보 달성 시 5초간 점수 추가 2배, 배경 반짝임(움직임 줄이기 설정 시 정적 표시).
- 끝난 화면: 성공/실패, 점수, 맞힌 수/푼 수, 최고 콤보, 틀린 단어 목록(영어·뜻·그림, 누르면 발음), 다시 하기·다음 단계.
- 음성: Web Speech API en-US(listen과 같은 규칙: 시작 버튼에서 음성 깨우기, 목소리 없으면 유형 4 제외하고 안내).
- 연습 모드(`practice=1`): 시간 제한 없이(남은 시간 대신 푼 수 표시, 20문제에서 끝), 기록 안 보냄, 최고 점수에 안 넣음.

## 4. 기록
`FunEngRecords.send` 한 판 한 줄: `game:'speed'`, `sem`, `level`, `score`, `cleared`(성공 기준 이상), `seconds`(60 + 보너스 − 남은), `moves`(푼 문제 수), `missed`(틀린 단어, `,`로, 소문자). `nick` 없거나 연습 모드면 안 보냄.

## 5. 디자인
Clay 파스텔(`../css/clay-theme.css`, design/DESIGN.md). 이모지 아이콘 대신 SVG(listen과 같은 아이콘 방식). 문제 카드 흰 카드 큰 글자(영어 Fredoka 40px+, 한글 Jua 32px+), 보기 버튼 파스텔 4색(색만으로 구분하지 않게 1~4 번호 표시). 위쪽 HUD: 남은 시간 막대(청록→황토→산호), 점수, 콤보·배수 배지, 피버 표시. 1024×700, 430×900, 360 폭에서 잘림 없게.

## 6. 확인 (Build가 직접)
Python Playwright + 가짜 speechSynthesis + 저장소 밖 시험 서버(`MEMORY_STORE=1`, config.js는 고치지 말고 page.route로 가로채기 — Playwright `route.continue_`는 프로토콜이 다르면 안 되므로 `route.fetch(url=...)` 후 `fulfill` 사용). 실제 서버(ai.studio)로 요청 금지.
1. 단계별 보기 수·문제 유형·문제당 제한 시간·함정 보기(5단계)
2. 콤보 배수·+3초·오답 -2초·피버 2배 점수 계산을 직접 계산과 비교
3. 끝난 화면, 연습 모드, 기록 한 줄(`missed` 포함), nick 없음/연습 모드 미전송
4. 포털 학생 로그인 → 04 → iframe `nick` 전달, 게임 선택 화면 최고 기록 반영
5. 대시보드 speed 필터·차트·상세·자주 틀린 단어 합산·CSV
6. 회귀: listen·memory·jewel 기록이 여전히 저장, 게임 선택 화면 스위치
7. 캡처: 시작, 게임 중(1024×700·430×900), 피버, 끝난 화면, 대시보드 → `/tmp/sq/shots/`
`node --check`.

## 7. 보고
바꾼 파일, 확인 결과(캡처 경로), spec과 다른 점, 남은 문제를 한국어로 짧게.
