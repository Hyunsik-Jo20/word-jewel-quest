# Review 지침 — 단어 목록 799개 + 교사 단어 요청 (지침 26번 Build 검증)

> 담당: Review 서브에이전트 (opus, 추론 xhigh). Build와 다른 서브에이전트다.
> 먼저 `CLAUDE.md`, `HANDOFF.md`, `instructions/26-build-word-list-requests.md`를 읽는다. 브랜치는 main(5·6학년 공통 단어 파일 `js/lib/words.js` 포함)을 병합한 상태다. `git diff origin/main...HEAD`로 이 작업의 변경만 본다.

## 확인할 것
1. **범위·제거**: 그림 직접 올리기 관련 코드(`image-shrink.js`, `/api/words*`, `/api/word-images`, `단어` 탭, 격자 나누기)가 남아 있지 않은지. 게임 폴더와 `js/lib/words.js`는 이 작업에서 바뀌지 않았는지. main과의 병합 결과가 맞는지.
2. **FunEngWords 연결**: main에 들어온 `js/lib/words.js`가 있을 때 단어 목록 화면이 `FunEngWords`(sets/list/hasImage)를 실제로 쓰고, 배정 학기·그림 유무가 맞게 나오는지(없을 때의 대체 경로도). `js/lib/words.js` API 모양과 맞는지 코드로 대조.
3. **데이터**: `data/basic-words-2022.js`가 CSV(`/mnt/project-files/plans/elementary-basic-words-2022.csv`) 799개와 순서·표기가 일치하는지 스크립트로 대조.
4. **서버**: `POST /api/word-requests`(검사·제한·중복·4KB·금지어·하루 한도), `POST /api/word-requests/list`(교사 코드 본문만, 잠금 공유), `요청` 탭 생성·쓰기 줄 1.1초, googleapis 호출 인자(가짜 Sheets 서버로), 기존 기록 API 회귀 없음, CORS. 누구나 쓰는 공개 쓰기 API이므로 남용·시트 오염 위험을 특히 점검.
5. **화면**: 교사만 접근, 799행 성능(그리기 시간 측정), 탭·검색·A~Z, 요청 흐름·"요청함" 표시, 받은 요청 보기의 노출 조건(원본 사이트에서만, 복제 학교 교사 코드가 원본으로 가지 않음), XSS(서버 응답의 단어·메모·사이트에 태그 넣기), 430·1280px, 콘솔 오류 0, 체험 모드·`WORD_REQUEST_URL` 빈 값·옛 서버 안내.
6. **개인정보**: 요청에 학생 정보·교사 코드가 실리지 않는지.
7. **문서**: `SHARE.md`, `설정_안내.md`, `AI_STUDIO_PROMPT.md`, `docs/단어_요청_처리_안내.md`가 실제 동작과 맞고 초등 교사가 따라 할 수 있는지, 비밀값 없음.

## 규칙
- 시험: `MEMORY_STORE=1 TEACHER_CODE=test-code`, 로컬 정적 서버, Playwright(설치됨). 실제 기록 서버와 외부 googleapis로 요청 금지(가로채서 막기). `config.js` 파일은 바꾸지 않는다.
- 높음·중간 문제는 지침 26번 수정 범위 안에서 직접 고친다. 낮음은 적기만 해도 된다.
- `review.md` 맨 위에 "2026-12-04 단어 목록·단어 요청 Review" 절을 더한다(기존 내용 유지).
- 깃 커밋·푸시 금지. 끝나면 한국어 요약(문제·심각도, 고친 것, 남은 것).
