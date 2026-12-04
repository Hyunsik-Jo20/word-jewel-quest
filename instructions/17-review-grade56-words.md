# 17. Review 지침 — 2단계: 5·6학년 단어 80개 넣기

> 단계: Review (2단계). Build와 다른 에이전트가 한다.
> 근거: `spec.md` 17장(17.2, 17.4, 17.6, 17.8 2단계, 17.9 #6), `instructions/16-build-grade56-words.md`
> 담당: Review 서브에이전트 (opus, 추론 강도 엑스트라)

## 1. 대상

1단계 커밋(`f060907`) 위의 커밋 안 된 변경(`git diff`). 단, `spec.md`의 17.11 절(소리 카드 계획)과 `instructions/16·17`은 검토 대상이 아니다. 그림은 이번 변경에 들어 있지 않다(사용자 확인 전).

## 2. 검증 목록

1. **범위**: 16번 지침이 허락한 파일만 바뀌었는지(`speed/speed.js`는 함정 거르기만 허용). `jewel/`, `speed/quiz.js`, `server/`, `config.js`, `CLAUDE.md`, `memory/images/*.png`, `listen/images.js` 그대로인지.
2. **단어 데이터**: `memory/words.js` 80개가 `/mnt/project-files/plans/words-grade5-6-proposal.md` 2장 표와 같은지(순서·뜻·이모지), 17.9 #6 반영(rainy 🌦️, snowy 🌨️, road 🛣️, street 🚦, tooth '이(치아)', eye '눈(신체)'), 중복·형식 규칙, 기존 80개와 겹침 없음. 직접 스크립트로 대조한다.
3. **오답 범위**: 3·4학년 학기에서 듣고 쓰기 오답·스피드 퀴즈 함정에 5·6학년 단어가 0번인지(시뮬레이션), 5·6학년 학기에서는 8개 학기 범위를 쓰는지, `keepInPool`·`soundalike`의 경계(대소문자, 학기 단어가 아닌 함정).
4. **소리 같은 단어**: right 문제에 write가 나오지 않는지(목록에 write를 일부러 넣어도).
5. **화면**: 3게임 × 8학기 시작, 묶음 단추·"내 학년"·처음 학기 추천, 360·430·768·1024px, JS 오류 0, 그림 0장 상태 동작.
6. **긴 단어**: 카드 뒤집기 레벨 5에서 restaurant·scientist 글자 크기(Build는 360px에서 6.4px라고 보고). 읽을 수 있는지 판단하고, 고친다면 어떻게(최소 글자 크기 등) 제안한다.
7. **대시보드**: 가짜 서버나 체험 모드로 5학년 학생 상세 학기 줄, sem '5-2' 기록 표시.
8. **3·4학년 회귀**: 의도한 변화(5·6학년 함정 7개 빠짐) 말고 같은지.
9. **문서**: README·SHARE·HANDOFF·그림_넣는_방법.txt가 정확한지.
10. **안전**: 실제 기록 서버 요청 0, 비밀값 없음.

Playwright: `NODE_PATH=/opt/node22/lib/node_modules`, `require('playwright')`, `chromium.launch()`. Build 스크립트(`/tmp/claude-0/-home-user/b1c67476-4585-5e79-a0d1-0a45a1d84d20/scratchpad/`의 check-words.js, sim.js, regress.js)는 참고만 하고 직접 확인한다.

## 3. 범위와 금지

- 수정 가능: `review.md`(끝에 "2단계(5·6학년 단어) Review" 절 추가)만. 코드는 고치지 않는다. 커밋·푸시 금지.

## 4. 보고

- 항목별 통과/문제 표, 문제마다 파일:줄·재현·고칠 방법·심각도(꼭 고침/권장/참고). 한국어 개조식.
