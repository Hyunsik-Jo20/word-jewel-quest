# 15. Review 지침 — 1단계: 공통 단어 한 겹 + 학년 묶음 화면 틀

> 단계: Review (1단계). Build와 다른 에이전트가 한다.
> 근거: `spec.md` 17장(승인), `instructions/14-build-words-layer.md`
> 담당: Review 서브에이전트 (opus, 추론 강도 엑스트라)

## 1. 목표

작업 트리의 커밋 안 된 변경(`git diff`, 새 파일 `js/lib/words.js`)이 14번 지침과 spec 17장(17.1~17.3, 17.6, 17.7, 17.8 1단계)대로 되었는지, 정상 동작하는지, 코드에 문제가 없는지 검증한다.

## 2. 검증 목록

1. **범위**: 14번 지침이 허락한 파일만 바뀌었는지. `memory/words.js`, `listen/images.js`, `listen/similar.js`, `speed/quiz.js`, `jewel/`, `server/`, `config.js`, `CLAUDE.md`가 그대로인지.
2. **고정 학기 목록 제거**: memory·listen·speed의 `SEMS`·`SEM_COLOR`, `data.js`의 `MEMORY_SEMS`가 사라지고 `FunEngWords`를 쓰는지. `grep`으로 `'3-1'` 같은 고정 학기가 남은 곳 확인.
3. **한 겹 `js/lib/words.js`**: spec-teacher-words 약속 3(`/mnt/project-files/plans/spec-teacher-words.md`, 읽기만)과 spec 17.2의 함수 모양이 맞는지. `ready()`가 Promise, 내부 `addExtra` 자리가 있는지. `WORDS`·`LISTEN_IMAGES`가 없을 때 오류가 없는지. `suggestSet`·`bandOf`·`poolKeys` 경계값(1·2학년, 학년 모름, 2월·3월·8월·9월).
4. **회귀 (3·4학년)**: 4게임과 포털·대시보드(체험 모드)에서 학기 단추·단어·그림·기록 값(sem·level)이 바뀌기 전(`git stash` 또는 HEAD 사본)과 같은지. 의도한 차이는 4-1·4-2 글자색, 처음 학기 추천, 숨은 묶음 단추뿐.
5. **새 동작**: 시험용으로만 가짜 `"5-1"` 묶음을 넣었을 때 묶음 단추(`role="group"`, `aria-pressed`, 48px, "내 학년" 배지), `?nick=5-1-01`에서 5·6학년 묶음, 학생별 마지막 학기 저장(같은 기기 두 학생), 옛 `db.sem` 처리. 시험용 변경은 커밋하지 않고 원래대로 돌린다.
6. **화면**: 폭 360·430·768·1024px에서 가로 넘침·글자 잘림 없음, 콘솔 오류 0(이전부터 있던 그림 확장자 404, bgm 404는 제외하고 이유를 적는다).
7. **색·대비**: spec 17.3 표와 `css/clay-theme.css`·`design/DESIGN.md`가 같은지, 대비 값.
8. **포털 iframe 안 그림 주소**: 듣고 쓰기·스피드 퀴즈 그림이 `FW.imageUrl()` 절대 주소로 바뀌었으므로 포털에서 열었을 때와 GitHub Pages 하위 경로(`/word-jewel-quest/`)를 흉내 낸 경로에서 그림이 뜨는지.
9. **코드 품질**: 전역 이름 충돌, 예외 처리, 쓸데없는 중복, 접근성 속성, 주석 정확성.
10. **안전**: 실제 기록 서버로 요청을 보내지 않는다. 비밀값이 어디에도 없는지.

Build가 남긴 시험 스크립트(`/tmp/claude-0/-home-user/b1c67476-4585-5e79-a0d1-0a45a1d84d20/scratchpad/capture.js`, `check-new.js`)를 참고해도 되지만, 그대로 믿지 말고 직접 확인한다. Playwright는 `require('playwright')`, `chromium.launch()`로 쓴다(`NODE_PATH=/opt/node22/lib/node_modules`).

## 3. 범위와 금지

- 수정할 수 있는 파일: `review.md` 한 개(끝에 "1단계(5·6학년 확장) Review" 절 추가). 코드는 고치지 않는다. 문제는 review.md와 보고에 적는다.
- git 커밋·푸시를 하지 않는다.

## 4. 보고

- 항목별 통과/문제 표, 문제마다 파일:줄·재현 방법·고칠 방법·심각도(꼭 고침/권장/참고).
