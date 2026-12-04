# 18. Build 지침 — 3단계: 비슷한 철자 + 헷갈리는 짝

> 단계: Build (3단계). 근거: 승인된 `spec.md` 17장(17.4 듣고 쓰기·스피드 퀴즈, 17.8 3단계, 부록 A·D), 2단계 결과(커밋 7e9d9a5, PR 4)
> 담당: Build 서브에이전트 (opus, 추론 강도 엑스트라). Review는 별도 에이전트가 `instructions/19-review-grade56-distractors.md`로 한다.

## 1. 해야 할 일

1. **`listen/similar.js`**: 5·6학년 80개 단어마다 `LISTEN_SIMILAR` 항목(함정 2~4개)을 더한다. 초안은 spec 17장 부록 A.
   - 기존 규칙: 초등 수준의 실제 단어, 동음이의어 금지(`LISTEN_SOUNDALIKE` 짝 포함), 비속어 금지, 과거형 금지.
   - 초안 함정 단어를 교육과정 초등 권장 799개(`/mnt/project-files/plans/elementary-basic-words-2022.csv`의 표제어, 괄호 안 관련형·굴절형 포함)와 대조한다. 목록 밖 단어는 되도록 목록 안 단어로 바꾸고, 남기는 단어는 파일 주석이나 보고에 이유를 적는다.
   - 3·4학년 단어의 기존 항목은 바꾸지 않는다(2단계의 범위 거르기가 이미 처리).
2. **헷갈리는 짝을 데이터로**: `speed/quiz.js:54` 근처에 고정된 `CONFUSABLE` 4짝을 `listen/similar.js`의 `window.WORD_CONFUSABLE`로 옮기고, 부록 D의 새 짝을 더한다. `speed/speed.js`가 `ctx.confusable`로 넘기고, `quiz.js`는 `ctx`에서 받는다(없으면 빈 목록).
3. **앞부분 겹침 규칙(17.4)**: 스피드 퀴즈에서 답과 `a.startsWith(b) || b.startsWith(a)`인 단어를 같은 문제의 보기(함정·같은 학기 오답 모두)에 넣지 않는다. 3·4학년에서 바뀌는 것은 eraser→erase, ruler→rule 같은 경우뿐이어야 한다.
4. **(참고 D)** 스피드 퀴즈 함정도 `LISTEN_SOUNDALIKE` 짝을 건너뛴다.

## 2. 범위와 금지

- 수정 가능: `listen/similar.js`, `speed/quiz.js`, `speed/speed.js`, `speed/README.md`, `listen/README.md`(바뀐 규칙 한두 줄).
- 바꾸지 않음: 그 밖의 파일 전부(`memory/`, `jewel/`, `js/`, `server/`, `config.js`, `spec.md`, `instructions/`, `/mnt/project-files/`).
- 실제 기록 서버 요청 금지, 비밀값 금지, 커밋·푸시 금지.

## 3. 스스로 확인할 것 (17.8 3단계)

- 새 80개 모두 함정 2~4개, 목록 밖 단어 수와 이유.
- 학기마다 스피드 퀴즈 1,000문제 시뮬레이션: 같은 보기 중복 0, 헷갈리는 짝 함께 나옴 0, 앞부분 겹침 함께 나옴 0, 답이 둘로 보이는 보기 0.
- 듣고 쓰기 5·6학년 학기 오답에 동음이의어 0, 3·4학년 학기에 5·6학년 단어 0(2단계 규칙 유지).
- 3·4학년 회귀: 바뀐 것이 앞부분 겹침(eraser·ruler 등) 경우뿐인지.
- 브라우저: 듣고 쓰기·스피드 퀴즈 8학기 시작, JS 오류 0.

## 4. 보고

- 바뀐 파일과 요약, 목록 밖 함정 단어 표(단어·이유), 확인 결과, Review가 볼 곳. 한국어 개조식.
