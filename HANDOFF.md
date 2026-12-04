# Claude Code 인계 문서 (2026-12-04)

이 폴더는 claude.ai(클라우드 세션)에서 개발하던 **Fun English** 프로젝트를 Claude Code로 옮겨 온 것이다.
작업 규칙은 `CLAUDE.md`, 전체 설계는 `spec.md`, 검증 결과는 `review.md`를 따른다.

## 1. 저장소·배포

* GitHub: https://github.com/Hyunsik-Jo20/word-jewel-quest (public, `main` 브랜치)
* 서비스 주소(GitHub Pages): https://hyunsik-jo20.github.io/word-jewel-quest/
* 기록 서버(Google AI Studio 앱): https://fun-english-record-server.ai.studio — 주소는 루트 `config.js`의 `RECORD_URL` 한 곳에만 적는다.
* 옛 폴더 `D:\hyunsik\OneDrive\Documents\cardgame`(원격 eversunk2-tech/card-lab1)은 **이전 버전**이다. 새 작업은 이 폴더에서 한다.

## 2. 현재 완성 상태

| 게임 | 폴더 | 상태 |
| --- | --- | --- |
| 01 카드 뒤집기 | `memory/` | 3장 1세트, 1단계 3×2 ~ 5단계 5×5(가운데 ⭐ 보너스), 미리 보기 2·2·2·3·4초 |
| 02 보석 게임 | `jewel/` | 50단계(1~30 3·4학년, 31~50 5·6학년, 16~30 expert), 가로·세로·**대각선** 정답 |
| 03 듣고 쓰기 | `listen/` | 비슷한 단어 묶음 낙하, TTS, 들은 영어 입력, 그림 354개(`memory/images/`, 기본 게임 단어 150개[3·4학년 70개 + 5·6학년 80개] + 교육과정 권장 단어 204개[계획 배정 기준, 같은 화풍]) |
| 04 스피드 퀴즈 | `speed/` | 60초 4지선다 타임어택·콤보·피버 |

* 단어: `memory/words.js` 학기 8개 × 20개 = 160개(3·4학년 3-1~4-2, 5·6학년 5-1~6-2). 카드 뒤집기·듣고 쓰기·스피드 퀴즈·대시보드는 공통 단어 한 겹 `js/lib/words.js`로 읽고, 학기 화면 위 **3·4학년 | 5·6학년** 단추로 묶음을 고른다. 보석 게임 5·6학년 단계(31~50)는 아직 없음(spec 17.8 4단계).
* 계획 단어(spec 18장, 2026-12-04): 루트 `config.js`의 `GAME_WORDS: "plan"`(기본)이면 게임 4종이 학기마다 게임 단어 20개 + 교육과정 계획 단어(`data/word-plan-2022.js`, 원본 관리자 고친 값)를 함께 쓴다(학기당 88~114개, 합계 805개). 보석 게임은 코스 상자에서 학기 단어 코스(10단계, 저장 안 함)를 고른다. `"game"`이면 예전처럼 160개.
* 디자인: Clay 파스텔 (`design/DESIGN.md`, `css/clay-theme.css`, `jewel/css/clay.css`)
* 학생 로그인: 학년·반·번호만 (`학년-반-번호`, 예 4-2-07 → 게임에 `?nick=`로 전달). 이름·비밀번호 없음.
* 교사: 교사 코드 로그인 → 대시보드(학생별 차트+목록, 반·기간·게임 필터, CSV)
* 기록: `js/lib/records.js` 큐 → AI Studio 서버(`server/aistudio/server.js`) → 구글 시트 '기록'(15열, 마지막 '놓친단어')
* 100명 동시 전송 시험 통과(2.5초, 손실 없음)

## 3. 남은 일

1. **패들렛 소개 카드 갱신** — 보드 「2026년도 AI선도교사 양성 후속연수_교과별 사례」 '초등 3' 칸의 기존 카드
   「Fun English 영어 단어 게임 - 카드 뒤집기·보석 게임(조현식)」을 수정한다.
   * 그림: `assets/fun-english-thumb.jpg`(게임 4종 썸네일)
   * 제목: 「Fun English 영어 단어 게임 4종(조현식)」
   * 본문: [제작 의도] / [사용 방법] ① 학년·반·번호 로그인 ② 게임 4종 소개 ③ 교사 대시보드·구글 시트 기록 / 🔗 서비스 주소 / 제작: 부산 주감초 수석교사 조현식
   * 카드 작성 계정(사용자 본인)으로 로그인된 브라우저에서만 편집 가능. 교사 코드는 절대 넣지 않는다.
2. (선택) `listen/similar.js`의 너무 어려운 방해 단어 정리.
3. 시험용 기록 행(1-99-xx, 1학년 91~99반) 정리 여부 사용자 확인.

## 4. 지켜야 할 것

* 서비스 계정 키(GOOGLE_SERVICE_ACCOUNT_JSON), SHEET_ID, TEACHER_CODE는 저장소·채팅·패들렛 어디에도 적지 않는다(AI Studio 앱의 환경 변수에만 있음).
* 학생 개인정보(이름·계정)는 저장하지 않는다. 학년·반·번호만.
* 실제 서버에 불필요한 시험 요청을 보내지 않는다. 시험 시에는 1-99-xx 같은 시험용 번호를 쓴다.
* 커밋 작성자: `Hyunsik-Jo20 <Hyunsik-Jo20@users.noreply.github.com>`
