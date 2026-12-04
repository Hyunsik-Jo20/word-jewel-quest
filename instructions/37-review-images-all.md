# 37. Review 지침 — 교육과정 권장 단어 그림 204개

> 단계: Review. Build(`instructions/36-build-images-all.md`)와 다른 에이전트가 한다. 코드는 고치지 않고 `review.md`에 결과를 쓴다.

## 1. 볼 것

1. `git diff origin/main`: 바뀐 파일이 지침 36의 범위 안인지. `memory/images/`는 추가만(기존 파일 변경·삭제 0).
2. `listen/images.js`: 354개, 중복 0, 기존 150개 순서 그대로, 새 204개가 `/mnt/project-files/images-all/words-by-semester.txt`와 같은 단어·학기.
3. 그림 파일: 204개 모두 200×200 PNG, 60KB 이하, 이름이 소문자 영어 = 목록 단어. 파일 내용이 `/mnt/project-files/images-all/png/`와 같음(해시 비교).
4. 그림과 단어가 맞는지: 무작위 30개 이상을 직접 열어 보고(이미지 보기) 단어 뜻과 맞는지, 글자·숫자가 들어간 그림이 없는지. 장 순서 표는 `/mnt/project-files/images-all/chatgpt-prompts-all.md`.
5. 실제 동작(Playwright, 기록 서버 요청 차단): 듣고 쓰기·스피드 퀴즈·카드 뒤집기를 3-2, 4-2, 5-1, 6-2에서 시작해 새 그림이 뜨는지, 이미지 404 0, JS 오류 0. 교사 단어 목록 "그림 있음" 수.
6. 문서 개수 표기(HANDOFF.md 등)가 맞는지.

## 2. 결과

- `review.md` 맨 위에 "37. 그림 204개 Review" 절을 더한다(기존 내용은 지우지 않음): 통과/문제, 확인한 숫자, 고칠 것.
- 고칠 것이 있으면 무엇을 어떻게 고칠지 적되 직접 고치지 않는다. 커밋·푸시 금지. 임시 파일은 `/tmp/review37/`.
