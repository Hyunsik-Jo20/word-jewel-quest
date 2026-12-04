# Review 지침 — 공유 준비 (Build와 다른 에이전트)

> 근거: `spec-share.md`, `instructions/11-build-share.md`. Build 보고를 믿지 말고 직접 실행해 확인한다.

## 1. 확인 목록
A. **잠금 판단**: `js/lib/records.js`의 `url()`·`locked()`를 원본 주소 / 대문자 호스트 / 다른 아이디 / 같은 아이디 다른 저장소 / `word-jewel-quest-copy` / 사용자 도메인 / localhost / file: / RECORD_SITE 비움·없음 / `https://`·끝 `/` 붙여 적음 / `configure()` 덮어쓰기 주소로 시험. 잠금 중 `send()`·`get()`이 서버로 아무것도 보내지 않는지, 대기열에 쌓이지 않거나 쌓여도 문제없는지 판단.
B. **회귀**: RECORD_SITE를 비우거나 주소가 맞을 때 포털 로그인·대시보드·카드 뒤집기·보석·듣고 쓰기·스피드 퀴즈 기록이 전과 같은지(시험 서버로 가로채 확인). 4개 게임 모두 `../config.js`·`records.js`를 쓰는지, 잠금이 4개 게임 모두에 적용되는지.
C. **안내 문구**: 교사 로그인·대시보드 잠금 문구가 잠겼을 때만, RECORD_URL이 비었을 때는 원래 문구만. 430px 폭에서 잘림 없음. 학생 화면 변화 없음.
D. **카드 뒤집기 메인으로**: 포털 iframe 안·단독 열기·로그인 없이 열기·MAIN_URL 지정 각각.
E. **SHARE.md·README**: 실제 GitHub 화면 순서·버튼 이름(Use this template, Settings → Pages 등)이 2026년 현재와 맞는지, `설정_안내.md`·`config.js`의 실제 내용과 어긋나는 설명이 없는지, 링크가 깨지지 않았는지, 교사 코드·키 노출 없음, 초등 교사가 따라 할 수 있는 문장인지. 템플릿 복제 시 RECORD_SITE를 안 바꾸면 생기는 일을 분명히 알리는지.
F. **개인정보·보안**: 학년-반-번호 외 수집 없음, 비밀값 없음.
G. `node --check`, 콘솔 오류(원래 없는 bgm.mp3 404는 제외).

## 2. 수정 범위
- `review.md` 끝에 `## 2026-12-04 공유 준비 Review` 절을 덧붙인다(항목별 결과 표, 직접 고친 것, 남은 문제와 심각도).
- 명백한 작은 문제(몇 줄, 오탈자, 잘못된 링크)는 Build가 고칠 수 있던 파일 범위 안에서 직접 고치고 적는다. 큰 변경은 남은 문제로.
- 손대지 말 것: `CLAUDE.md`, `spec.md`, `spec-share.md`, `design/`, `instructions/`, `server/`, `jewel/`, `listen/`, `speed/`.
- 실제 서버(`*.ai.studio`) 요청 금지, git 커밋·푸시 금지, 띄운 프로세스 정리.

## 3. 보고
한국어로 짧게: 통과 여부, 고친 것, 남은 문제.
