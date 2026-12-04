# Review 지침 — 교사 단어·그림 추가 (지침 24번 Build 검증)

> 담당: Review 서브에이전트 (opus, 추론 xhigh). Build와 다른 서브에이전트다. 근거: `instructions/24-build-teacher-words.md`, `/mnt/project-files/plans/spec-teacher-words.md`(3·4·4.1·5·6·11장).
> 먼저 `CLAUDE.md`, `HANDOFF.md`, 지침 24번을 읽고, `git diff`와 새 파일(`js/screens/words.js`, `js/services/sheet/words.js`, `js/lib/image-shrink.js`, `css/screens/words.css`, `docs/단어_요청_처리_안내.md`)을 직접 읽는다.

## 1. 확인할 것
1. **범위**: 지침 24번 "수정 범위" 밖 파일이 바뀌지 않았는지. 특히 `memory/`·`listen/`·`speed/`·`jewel/`, `js/lib/words.js` 없음, `config.js`의 `RECORD_URL`·`RECORD_SITE` 값 그대로.
2. **서버 보안·정확성** (`server/aistudio/server.js`)
   - 교사 코드: POST 본문만, 상수 시간 비교, 틀린 코드 잠금이 단어 API에도 적용, 코드가 로그·주소에 남지 않음.
   - 입력 검사(spec 3.2·6장·9.1), 그림 data URL 검사(형식·45,000자·첫 바이트), svg 거절, 금지어, 중복·한도, 본문 크기 제한.
   - 시트 쓰기가 기존 쓰기 줄을 거치는지, 시트 탭 자동 생성, 줄 비우기·다시 쓰기, 캐시 무효화. 실제 Sheets API 호출 코드(googleapis)의 범위 문자열·인자가 맞는지 코드로 꼼꼼히 확인(실제 시트로는 시험 불가).
   - 기존 `/api/record`·`/api/records`·`/api/player`·`/api/rank` 동작 회귀 없음. CORS·Cache-Control.
   - 동시 요청 시 경쟁 상태(같은 영어 동시 저장, 지우기와 저장 겹침).
3. **화면** (`#/words`)
   - XSS: 뜻·출처·영어에 `<img src=x onerror=alert(1)>` 등 → 이스케이프되는지. `innerHTML` 사용처 점검.
   - 교사만 들어감, 체험 모드·사이트 잠금·옛 서버 안내.
   - 그림 줄이기(200×200, 흰 불투명 바탕, WebP→Safari JPEG, 45,000자), 격자 나누기(3×2 기본·2×3·2×2·3×3, 흰 여백 줄 찾기·실패 시 균등, 4% 테두리, 여백 8%, 왼쪽 위부터 가로 순서), PNG 내려받기(소문자 `영어.png`, 60KB 이하).
   - 430px·1280px 화면, Clay 디자인 일관성, 콘솔 오류 0.
4. **문서**: `SHARE.md`·`설정_안내.md`·`AI_STUDIO_PROMPT.md`·`docs/단어_요청_처리_안내.md`가 초등 교사가 따라 할 수 있게 정확한지, 교사 코드·키·개인정보가 없는지, 실제 코드 동작과 맞는지.
5. **시험 실행**: `MEMORY_STORE=1 TEACHER_CODE=test-code node server.js`(의존성 설치가 필요하면 저장소 밖 임시 폴더에서) + 로컬 정적 서버 + Playwright(`require('playwright')`, 이미 설치됨). 실제 RECORD_URL로는 요청하지 않는다. config.js는 요청 가로채기 등으로 바꾸고 파일 자체는 건드리지 않는다.

## 2. 산출물
- `review.md` 맨 위에 "2026-12-04 교사 단어·그림 추가 Review" 절을 더한다(기존 내용은 지우지 않음): 확인한 것, 결과, 문제(심각도 높음/중간/낮음), 남은 확인 항목.
- **높음·중간 문제는 직접 고치고** 무엇을 고쳤는지 적는다. 고칠 때도 지침 24번 수정 범위 안에서만. 낮음은 적기만 해도 된다.
- 깃 커밋·푸시 금지. `/mnt/project-files`는 읽기만.
- 마지막에 결과 요약(문제 목록, 고친 것, 남은 것)을 돌려준다.
