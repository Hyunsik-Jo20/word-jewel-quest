// Fun English 설정 — 메모장으로 열어 따옴표 안의 값만 바꾸세요.
// 포털(index.html)·카드 뒤집기(memory/)·보석 게임(jewel/)이 모두 이 파일 하나를 씁니다.
// 기록 서버 만드는 방법: server/aistudio/설정_안내.md
window.FUNENG_CONFIG = {
  // AI Studio 앱(서버) 주소. 예: "https://fun-english-records-xxxx.run.app"  (끝에 / 없이)
  // 비워 두면 체험 모드: 예시 데이터로 보이고 기록은 이 기기에만 남습니다.
  RECORD_URL: "https://fun-english-record-server.ai.studio",
  SCHOOL_NAME: "",          // 화면에 보일 학교 이름(선택)
  GRADES: [3, 4, 5, 6],     // 로그인 화면 학년 선택지
  MAX_CLASS: 12,            // 반 선택지 1..MAX_CLASS
  MAX_NUMBER: 40            // 번호 선택지 1..MAX_NUMBER
};
