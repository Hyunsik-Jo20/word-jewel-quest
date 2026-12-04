// 데이터 한 겹의 입구. 화면 코드는 이 파일에서 auth, data, prefs, words만 가져온다.
// - sheet/: 학년·반·번호 로그인 + 기록 서버(구글 시트, spec 14장).
//   루트 config.js의 RECORD_URL이 비어 있으면 체험 모드(예시 데이터, 기록은 이 기기에만)로 동작한다.
// - mock/: 앱 내용(오늘의 단어·단어 묶음)과 체험 모드 예시 데이터.
// - sheet/words.js: 단어 요청(교사 화면 '단어 목록'에서 원본 관리자에게 영어 단어 보내기·받은 요청 보기).

export { auth } from './sheet/auth.js';
export { data } from './sheet/data.js';
export { prefs } from './prefs.js';
export { words } from './sheet/words.js';
