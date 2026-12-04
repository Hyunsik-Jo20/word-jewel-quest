# 20. Build 지침 — 4단계: 보석 게임 31~50단계

> 단계: Build (4단계). 근거: 승인된 `spec.md` 17장(17.4 보석 게임 J2, 17.6, 17.8 4단계, 부록 C)
> 담당: Build 서브에이전트 (opus, 추론 강도 엑스트라). Review는 별도 에이전트가 `instructions/21-review-grade56-jewel.md`로 한다.

## 1. 해야 할 일

1. **`jewel/index.html`**: spec 17.2 순서대로 `../memory/words.js`, `../js/lib/words.js`를 불러온다(`../config.js`, `../js/lib/records.js` 다음, `js/audio.js` 앞). 한 겹이 없어도 보석 게임이 그대로 동작해야 한다.
2. **`jewel/js/levels.js`**
   - 부록 C의 20단계(31~50, id `g56-easy-1` … `g56-mst-4`)를 기본 단계 뒤에 더한다. 각 단계의 설정 칸은 같은 등급 기존 단계 설정을 따른다. 두 단어 단계는 기존 두 단어 단계 방식.
   - 뜻은 `COMMON_WORD_DICT`를 먼저, 없으면 `FunEngWords.meaning(en)`. 이름 형식 `Level 31: ART (미술)`.
   - `COMMON_WORD_DICT`의 DOCTOR 이모지 🧑‍⚕️ → 🩺, SUMMER 🏖️ → 🍉, 두 번 있는 `PIZZA` 하나 지우기.
   - **저장된 단계 목록 합치기**(`levels.js:469–487` 근처): 저장본에 기본 id(`custom-`가 아닌 것)가 하나라도 있으면 저장본에 없는 기본 단계를 기본 순서대로 뒤에 붙인다. 선생님이 고친 기본 단계는 그대로. `custom-`만 있는 저장본은 손대지 않는다. 옛 v3 저장본도 안전하게.
3. **`jewel/js/game.js`**: 단계 고르기 `<select>`를 `<optgroup>`으로 "3·4학년 (1~30)", "5·6학년 (31~50)", "선생님 코스"로 묶고(선생님 코스만 있으면 그 묶음만), 로그인 학년이 5·6이면 첫 `g56-` 단계(31)에서 시작, 그 밖은 1단계. 학년은 `FunEngRecords.parseStudent(nick).grade`(없으면 1단계).
4. **`js/services/sheet/data.js`**: 보석 전체 단계 `JEWEL_MISSIONS`를 학년 묶음별로(3·4학년 30, 5·6학년 50). 최고 단계가 더 크면 그 값.
5. **`jewel/README.md`**: 31~50단계 설명.

## 2. 범위와 금지

- 수정 가능: 위 5개 파일. (`jewel/js/board.js`는 보드 생성이 실패하는 단계가 있을 때만 최소한으로, 이유를 보고.)
- 바꾸지 않음: `listen/`, `speed/`, `memory/`, `js/lib/`, `server/`, `config.js`, `spec.md`, `instructions/`, `/mnt/project-files/`. (같은 작업 트리에서 3단계 Review가 `listen/`·`speed/` 파일을 보고 있다. 그 파일들을 건드리지 않는다.)
- 실제 기록 서버 요청 금지, 비밀값 금지, 커밋·푸시 금지.

## 3. 스스로 확인할 것 (17.8 4단계)

- 20단계 × 200번 보드 생성: 실패·대체 배치 0, 한 판의 서로 다른 글자 12개 이하.
- 저장본 5가지: 없음 / 기본만 / 고친 기본 / `custom-`만 / 옛 v3.
- 5·6학년 학생은 31단계에서, 3·4학년은 1단계에서 시작. 고르기 상자 묶음.
- 기록 값: level 31~50, mission `g56-…`, words `HOT&COLD` 형식이 기록 규칙(`js/lib/records.js`)을 통과하는지(가짜 서버나 가로채기로, 실제 서버 금지).
- 대시보드 체험 모드나 가짜 서버로 5학년 보석 전체 단계 50 표시.
- 1~30단계 회귀 없음, 화면 폭 360·1024px, JS 오류 0.

## 4. 보고

- 바뀐 파일과 요약, 확인 결과, Review가 볼 곳. 한국어 개조식.
