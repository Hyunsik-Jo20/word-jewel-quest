# 21. Review 지침 — 4단계: 보석 게임 31~50단계

> 단계: Review (4단계). Build와 다른 에이전트가 한다.
> 근거: `spec.md` 17장(17.4 보석 게임 J2, 17.6, 17.8 4단계, 부록 C), `instructions/20-build-grade56-jewel.md`
> 담당: Review 서브에이전트 (opus, 추론 강도 엑스트라)

## 1. 대상

main 위의 커밋 안 된 변경 중 **이 5개 파일만**: `jewel/index.html`, `jewel/js/levels.js`, `jewel/js/game.js`, `js/services/sheet/data.js`, `jewel/README.md`. (같은 작업 트리에 3단계 변경 `listen/`·`speed/`가 있으니 보지 않는다.)

## 2. 검증 목록

1. **범위**: 4단계 변경이 위 5개 파일뿐인지. `jewel/js/board.js`, `jewel/js/teacher.js`, `jewel/css/`, `js/lib/`, `server/`, `config.js` 그대로인지.
2. **단계 데이터**: 31~50이 부록 C(id·단어·순서)와 같은지, 각 단계 설정이 같은 등급 기존 단계와 맞는지(Build 보고 표), 이름 `Level 31: ART (미술)`·두 단어 `DUAL [HOT & COLD]` 형식, 뜻 찾기(`COMMON_WORD_DICT` → `FunEngWords.meaning`). DOCTOR 🩺, SUMMER 🍉, PIZZA 중복 제거. 1~30단계는 SUMMER 이모지 말고 HEAD와 같은지.
3. **보드**: 20단계 × 200판 이상 직접 돌려 실패·대체 배치 0, 서로 다른 글자 12개 이하. 와일드카드 예외 비율이 기존 같은 구성 단계와 비슷한지.
4. **저장본 합치기**: 없음 / 기본만 / 고친 기본 / `custom-`만 / 옛 v3, 망가진 JSON. Build가 더한 **삭제 기억**(`gem_word_missions_v4_removed`, `deleteMission`, `resetToDefault`)이 맞게 동작하는지, JSON 가져오기·내보내기·선생님 단계별 코스와 부딪치지 않는지, 이 추가가 타당한지 의견.
5. **고르기 상자·시작 단계**: optgroup 3묶음, 빈 묶음 숨김, 선생님 코스만 있을 때. 5·6학년 nick → 31단계, 그 밖·학년 없음·이상한 값 → 1단계. 31단계를 지운 경우.
6. **한 겹 없을 때**: `memory/words.js`나 `js/lib/words.js`가 404여도 50단계·JS 오류 0.
7. **기록**: level·mission `g56-…`·words `HOT&COLD`가 `server/aistudio/server.js`의 정리 규칙과 `js/lib/records.js`를 통과하는지(가짜 서버나 가로채기). 대시보드 5학년 "/ 50", 3학년 "/ 30", 최고 단계가 더 큰 경우.
8. **화면**: 360·1024px, JS 오류 0. 360px 헤더 넘침이 HEAD와 같은지(원래 문제인지).
9. **문서**: `jewel/README.md` 정확성. `HANDOFF.md` 등 "30단계" 표현이 남은 곳 목록(고치기는 Embed 때).
10. **안전**: 실제 기록 서버 요청 0, 비밀값 없음.

Playwright: `NODE_PATH=/opt/node22/lib/node_modules`. Build 시험 스크립트(`/tmp/claude-0/-home-user/b1c67476-4585-5e79-a0d1-0a45a1d84d20/scratchpad/sim/`)는 참고만 하고 직접 확인한다.

## 3. 범위와 금지

- 수정 가능: `review.md`(끝에 "4단계(보석 게임 31~50단계) Review" 절)만. 코드 수정·커밋·푸시 금지. 3단계 Review가 같은 파일에 절을 더할 수 있으니, 쓰기 직전에 다시 읽고 끝에만 덧붙인다.

## 4. 보고

- 항목별 통과/문제 표, 문제마다 파일:줄·재현·고칠 방법·심각도(꼭 고침/권장/참고). 한국어 개조식, 짧게.
