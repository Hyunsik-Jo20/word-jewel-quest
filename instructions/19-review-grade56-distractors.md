# 19. Review 지침 — 3단계: 비슷한 철자 + 헷갈리는 짝

> 단계: Review (3단계). Build와 다른 에이전트가 한다.
> 근거: `spec.md` 17장(17.4, 17.8 3단계, 부록 A·D), `instructions/18-build-grade56-distractors.md`
> 담당: Review 서브에이전트 (opus, 추론 강도 엑스트라)

## 1. 대상

main 위의 커밋 안 된 변경 중 **이 5개 파일만**: `listen/similar.js`, `speed/quiz.js`, `speed/speed.js`, `speed/README.md`, `listen/README.md`. (같은 작업 트리에서 4단계 보석 게임 작업이 `jewel/`, `js/services/sheet/data.js` 등을 동시에 고칠 수 있으니 그 파일들은 보지 않는다.)

## 2. 검증 목록

1. **범위**: 3단계 변경이 위 5개 파일에만 있는지.
2. **함정 단어(`LISTEN_SIMILAR` 5·6학년 80개)**: 개수 2~4개, 실제 초등 단어, 동음이의어·`LISTEN_SOUNDALIKE` 짝·과거형·비속어·놀리는 말 없음. `/mnt/project-files/plans/elementary-basic-words-2022.csv`(표제어+괄호 관련형)와 직접 대조해 목록 밖 단어와 이유 확인. 그림(`memory/images/<단어>.png`)과 겹쳐 답이 둘로 보일 함정이 있는지 표본 확인.
3. **`WORD_CONFUSABLE`**: 기존 4짝 + 부록 D + Build 추가 4짝(street–store, sunny–cloudy, windy–fall, small–young)이 맞는지, 추가 4짝이 타당한지 의견.
4. **`speed/quiz.js`**: `clash`·`others`·`englishWrongs`, `ctx` 값이 없을 때, 대소문자. 학기마다 1,000문제 시뮬레이션으로 중복·금지 짝·앞부분 겹침·소리 같은 짝·답이 둘로 보이는 보기 0인지, 오답이 모자라 문제를 못 만드는 경우가 없는지.
5. **3·4학년 회귀**: 바뀐 것이 앞부분 겹침 경우뿐인지(Build 보고: pencil→pen 등 12개, car↔carrot). car↔carrot이 같은 학기 오답에서도 막히는 것이 문제를 만들 때 오답 부족을 일으키지 않는지.
6. **듣고 쓰기**: 5·6학년 학기 오답에 동음이의어 0, 3·4학년 학기에 5·6학년 단어 0.
7. **브라우저**: 듣고 쓰기·스피드 퀴즈 8학기 시작, JS 오류 0, 화면 폭 360·1024px.
8. **안전**: 실제 기록 서버 요청 0, 비밀값 없음.

Playwright: `NODE_PATH=/opt/node22/lib/node_modules`. Build 시험 스크립트(`/tmp/claude-0/-home-user/b1c67476-4585-5e79-a0d1-0a45a1d84d20/scratchpad/sim/`)는 참고만 하고 직접 확인한다.

## 3. 범위와 금지

- 수정 가능: `review.md`(끝에 "3단계(함정 단어·헷갈리는 짝) Review" 절)만. 코드 수정·커밋·푸시 금지.

## 4. 보고

- 항목별 통과/문제 표, 문제마다 파일:줄·재현·고칠 방법·심각도. 한국어 개조식, 짧게.
