# 16. Build 지침 — 2단계: 5·6학년 단어 80개 넣기

> 단계: Build (2단계). 근거: 승인된 `spec.md` 17장(17.2, 17.4, 17.6, 17.8 2단계, 17.9 #6 승인), 1단계 결과(`js/lib/words.js`, PR #3)
> 담당: Build 서브에이전트 (opus, 추론 강도 엑스트라). Review는 별도 에이전트가 `instructions/17-review-grade56-words.md`로 한다.

## 1. 해야 할 일

1. **`memory/words.js`**: `"5-1"`~`"6-2"` 네 묶음을 더한다. 값은 `/mnt/project-files/plans/words-grade5-6-proposal.md` 2장 표 순서·값 그대로, 단 17.9 #6(승인됨) 반영:
   - 이모지: rainy 🌦️, snowy 🌨️, road 🛣️, street 🚦
   - 뜻: tooth '이(치아)', eye '눈(신체)'
   - 머리 주석에 17.2의 규칙 4줄.
2. **듣고 쓰기 오답 범위 보강**: 1단계에서 `poolKeys()` 범위는 적용됨. 그런데 기존 `listen/similar.js`의 3·4학년 단어 함정에 5·6학년 단어가 7개 있다(big, tall, road, winter, ear, slow, hot). 3·4학년 학기 문제에서는 **그 학기 `poolKeys()` 범위 밖의 5·6학년 기본 단어**가 함정·오답으로 나오지 않게 거른다(similar.js 데이터는 3단계에서 고치므로, 이번에는 고르는 코드에서 거른다). 스피드 퀴즈 함정도 같은 규칙.
3. **소리가 같은 단어 막기**: `listen/similar.js`에 `window.LISTEN_SOUNDALIKE`(17.4: right–write, road–rode, sea–see, nose–knows, eye–i), `listen/pick.js`의 `add()`가 답과 짝인 단어를 건너뛴다.
4. **대시보드**: 학생 상세 학기 줄(`js/services/sheet/data.js`)이 5학년 학생에게 5-1~6-2 + 기록 있는 다른 학기로 나오는지 확인, 필요하면 고친다.
5. **그림 80장** (사용자 확인 전이면 넣지 않음 — 이 지침을 받을 때 함께 적힌 "그림 반영 여부"를 따른다):
   - 반영이라면 `/mnt/project-files/images-grade56/png/*.png` 80장을 `memory/images/`로 복사하고(비교 단어 10개 big small tall long fast slow heavy light old young은 "비교 단어 포함" 표시가 있을 때만), `listen/images.js`에 학기 주석과 함께 더한다.
6. **문서**: `memory/README.md`, `listen/README.md`, `speed/README.md`, `SHARE.md`, `HANDOFF.md`의 "3-1~4-2" 표현을 5·6학년까지로, `memory/images/그림_넣는_방법.txt`에 5·6학년 단어 이름.

## 2. 범위와 금지

- 수정 가능: 위에 적은 파일. `js/lib/words.js`는 버그가 있을 때만 최소한으로.
- 바꾸지 않음: `jewel/`(4단계), `speed/quiz.js`의 `CONFUSABLE`(3단계), `server/`, `config.js`, `CLAUDE.md`, `instructions/`, `spec.md`(필요한 기록은 보고에), `/mnt/project-files/`.
- 실제 기록 서버로 요청 금지, 비밀값 금지, git 커밋·푸시 금지.

## 3. 스스로 확인할 것 (17.8 2단계 기준)

- 점검 스크립트: 중복 없음, `^[a-z]{2,12}$`, 뜻 1~10자, 학기마다 20개, 기존 80개와 겹침 없음.
- 3게임에서 8개 학기 고르기, 묶음 단추가 이제 보임. 그림 0장(또는 일부)이어도 오류 없음.
- 3-1 듣고 쓰기 오답 1,000번 시뮬레이션에 5·6학년 단어 0번, right 문제에 write 0번.
- restaurant·scientist가 360px에서 카드·뭉치에 들어가는지.
- 가짜 서버(`MEMORY_STORE=1` 등)나 체험 모드로 sem '5-2' 기록이 대시보드 학생 상세에 보이는지.
- 1단계 회귀(3·4학년) 차이 없음.

## 4. 보고

- 바뀐 파일과 요약, 확인 결과, 못 한 것, Review가 볼 곳. 한국어 개조식.
