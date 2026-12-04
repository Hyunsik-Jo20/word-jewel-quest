// 게임 설정 (메모장으로 열어 따옴표 안의 값만 바꾸세요)
window.CONFIG = {
  // 반 전체 기록 저장소(기록 서버) 주소.
  // 비워 두면 저장소 맨 위 config.js의 RECORD_URL을 씁니다(권장: 주소는 그곳 한 곳에만 적기).
  // 여기에 적어도 맨 위 config.js의 RECORD_SITE(사이트 주소 잠금)는 똑같이 적용됩니다.
  // 둘 다 비어 있으면 기록이 이 기기(브라우저)에만 저장됩니다. 서버 만드는 방법: server/aistudio/설정_안내.md
  RECORD_URL: "",

  // 메인 페이지 주소: "메인으로" 버튼이 이 주소로 이동합니다.
  // 비워 두면 Fun English 포털의 게임 고르기 화면(../#/select)으로 갑니다. 포털과 함께 쓰면 비워 두세요.
  MAIN_URL: "",

  // 메인 페이지에서 학생 ID(학년-반-번호, 예: 4-2-07)를 넘겨받는 방법 (둘 중 하나만 맞으면 됩니다)
  // 1) 게임 주소 뒤에 붙여서 넘김:  index.html?nick=4-2-07   (Fun English 포털은 이 방법을 씁니다)
  NICK_PARAM: "nick",
  // 2) 메인 페이지가 같은 사이트에서 localStorage 또는 sessionStorage에 저장한 키 이름
  NICK_STORAGE_KEY: ""
};
