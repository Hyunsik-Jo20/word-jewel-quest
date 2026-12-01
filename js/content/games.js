// 게임 4종 고정 정보 (데이터가 아니라 앱 내용).
// record: 'time'(짧을수록 좋음) | 'score' | 'correct'

export const GAMES = [
  { id: 'memory', no: '01', label: '01 MEMORY', name: '카드 뒤집기', skill: '읽기', color: 'yellow', exe: 'MEMORY.EXE',
    record: 'time', soon: '지금 바로 카드 뒤집기를 시작해보세요!', url: 'memory/index.html',
    desc: '영어·한글·그림 카드 세 장을 뒤집어 같은 단어의 짝을 찾아요.',
    steps: ['처음 2초(카드가 많은 4·5단계는 3·4초) 동안 모든 카드를 보여 줘요. 위치를 기억한 뒤 한 장씩 뒤집어요.', '세 장이 같은 단어면 성공! 5단계 가운데 별 카드는 보너스예요.', '3×2부터 5×5까지 5단계. 빠를수록 점수가 높아요.'] },
  { id: 'jewel', no: '02', label: '02 JEWEL', name: '보석 게임', skill: '단어', color: 'night', exe: 'JEWEL.EXE',
    record: 'score', soon: '지금 바로 보석을 맞춰 단어를 완성해보세요!', url: 'jewel/index.html',
    desc: '같은 보석을 3개 이상 이어 터뜨리고, 보석 속 영어 단어를 모아요.',
    steps: ['이웃한 보석 두 개를 바꿔 목표 단어 철자를 이어요.', '가로·세로·대각선 어느 방향이든 단어가 완성되면 발음과 뜻이 나와요.', '목표 단어를 모두 모으면 스테이지 클리어!'] },
  { id: 'listen', no: '03', label: '03 LISTEN', name: '듣고 고르기', skill: '듣기', color: 'cobalt', exe: 'LISTEN.EXE',
    record: 'correct', soon: '듣기 판을 만들고 있어요. 곧 열려요!',
    desc: '영어 발음을 듣고 알맞은 그림 카드를 골라요.',
    steps: ['스피커를 눌러 단어를 들어요.', '그림 카드 4장 중 하나를 골라요.', '틀려도 괜찮아요. 다시 들을 수 있어요.'] },
  { id: 'speed', no: '04', label: '04 SPEED', name: '스피드 퀴즈', skill: '순발력', color: 'red', exe: 'SPEED.EXE',
    record: 'score', soon: '퀴즈 판을 만들고 있어요. 곧 열려요!',
    desc: '제한 시간 안에 영어 단어 카드를 보고 알맞은 뜻을 빠르게 골라요.',
    steps: ['영어 단어 카드가 나타나요.', '알맞은 뜻이나 그림을 빨리 눌러요.', '연속으로 맞히면 콤보 점수가 올라가요.'] },
];

export const GAME_IDS = GAMES.map((g) => g.id);

export const getGame = (id) => GAMES.find((g) => g.id === id) ?? null;
