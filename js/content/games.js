// 게임 4종 고정 정보 (데이터가 아니라 앱 내용).
// record: 'time'(짧을수록 좋음) | 'score' | 'correct'

export const GAMES = [
  { id: 'memory', no: '01', label: '01 MEMORY', name: '카드 뒤집기', skill: '읽기', color: 'yellow', exe: 'MEMORY.EXE',
    record: 'time', soon: '지금 바로 카드 뒤집기를 시작해보세요!', url: 'memory/index.html',
    desc: '영어·한글·그림 또는 소리 카드 세 장을 뒤집어 같은 단어의 짝을 찾아요.',
    steps: ['처음 2초(카드가 많은 4·5단계는 3·4초) 동안 모든 카드를 보여 줘요. 위치를 기억한 뒤 한 장씩 뒤집어요.', '세 장이 같은 단어면 성공! 5단계 가운데 별 카드는 보너스예요.', '3×2부터 5×5까지 5단계. 빠를수록 점수가 높아요.'] },
  { id: 'jewel', no: '02', label: '02 JEWEL', name: '보석 게임', skill: '단어', color: 'night', exe: 'JEWEL.EXE',
    record: 'score', soon: '지금 바로 보석을 맞춰 단어를 완성해보세요!', url: 'jewel/index.html',
    desc: '같은 보석을 3개 이상 이어 터뜨리고, 보석 속 영어 단어를 모아요. 코스 상자에서 학기 단어 코스도 골라요.',
    steps: ['이웃한 보석 두 개를 바꿔 목표 단어 철자를 이어요.', '가로·세로·대각선 어느 방향이든 단어가 완성되면 발음과 뜻이 나와요.', '목표 단어를 모두 모으면 스테이지 클리어!'] },
  { id: 'listen', no: '03', label: '03 LISTEN', name: '듣고 쓰기', skill: '듣기·쓰기', color: 'cobalt', exe: 'LISTEN.EXE',
    record: 'score', soon: '지금 바로 단어를 듣고 써 보세요!', url: 'listen/index.html',
    desc: '하늘에서 내려오는 단어 줄의 영어 발음을 듣고, 들은 영어 단어를 써서 터뜨려요.',
    steps: ['비슷한 단어 3~4장이 한 줄로 내려오면서 정답 단어를 읽어 줘요. 줄을 누르면 다시 들려줘요.', '들은 영어 단어를 알파벳 키보드로 써요. 맞으면 그 줄이 한꺼번에 터져요.', '바닥에 닿으면 하트가 하나 줄어요. 하트 3개로 5단계에 도전해요.'] },
  { id: 'speed', no: '04', label: '04 SPEED', name: '스피드 퀴즈', skill: '순발력', color: 'red', exe: 'SPEED.EXE',
    record: 'score', soon: '지금 바로 60초 스피드 퀴즈에 도전해 보세요!', url: 'speed/index.html',
    desc: '60초 동안 문제 카드를 보고 알맞은 뜻·그림·영어 단어를 빠르게 골라요.',
    steps: ['가운데 문제 카드(영어 단어·그림·한글 뜻·소리)를 보고 아래 보기 중 알맞은 것을 눌러요. 키보드 1~4로도 골라요.', '연속으로 맞히면 점수가 ×2·×3! 5콤보마다 +3초, 10콤보면 5초 동안 점수 2배 피버 타임이에요.', '틀리면 2초가 줄어요. 60초 안에 목표 개수를 맞히면 다음 단계가 열려요(5단계).'] },
];

export const GAME_IDS = GAMES.map((g) => g.id);

export const getGame = (id) => GAMES.find((g) => g.id === id) ?? null;
