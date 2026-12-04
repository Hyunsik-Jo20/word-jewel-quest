// Fun English 설정 — 메모장으로 열어 따옴표 안의 값만 바꾸세요.
// 포털(index.html)·카드 뒤집기(memory/)·보석 게임(jewel/)이 모두 이 파일 하나를 씁니다.
// 기록 서버 만드는 방법: server/aistudio/설정_안내.md
window.FUNENG_CONFIG = {
  // AI Studio 앱(서버) 주소. 예: "https://fun-english-records-xxxx.run.app"  (끝에 / 없이)
  // 비워 두면 체험 모드: 예시 데이터로 보이고 기록은 이 기기에만 남습니다.
  RECORD_URL: "https://fun-english-record-server.ai.studio",
  // 이 사이트 주소(https:// 빼고 적기). 이 주소에서 열렸을 때만 RECORD_URL로 기록을 보냅니다.
  // 템플릿으로 복제했다면 내 사이트 주소(예: "내아이디.github.io/내저장소이름")로 바꾸거나 비워 두세요.
  // 주소가 다르면 기록을 보내지 않고 체험 모드가 됩니다(내 컴퓨터 localhost에서 열 때도 같음).
  // 비워 두면("") 어느 주소에서 열든 RECORD_URL로 기록을 보냅니다.
  RECORD_SITE: "hyunsik-jo20.github.io/word-jewel-quest",
  SCHOOL_NAME: "",          // 화면에 보일 학교 이름(선택)
  GRADES: [3, 4, 5, 6],     // 로그인 화면 학년 선택지
  MAX_CLASS: 12,            // 반 선택지 1..MAX_CLASS
  MAX_NUMBER: 40,           // 번호 선택지 1..MAX_NUMBER
  // 게임 4종이 쓸 단어. "plan"(기본): 학기마다 게임 단어 20개 + 교육과정 계획 단어(data/word-plan-2022.js, 원본 관리자가 고친 값 포함)
  //   = 학기당 약 90~110개. 그림이 없는 단어는 카드 뒤집기 소리 카드·듣고 쓰기·스피드 퀴즈 글자 문제로 나와요.
  // "game": 예전처럼 게임 단어(memory/words.js) 학기당 20개만 씁니다.
  GAME_WORDS: "plan",
  // 단어 요청을 받는 원본 서버 주소입니다. 바꾸지 마세요(학생 기록은 보내지 않습니다).
  // 교사 화면 "단어 목록"에서 고른 영어 단어만 이 주소로 보냅니다. 비워 두면("") 요청 기능이 꺼집니다.
  WORD_REQUEST_URL: "https://fun-english-record-server.ai.studio"
};
