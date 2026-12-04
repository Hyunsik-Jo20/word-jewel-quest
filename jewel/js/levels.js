// Levels and Mission Definitions

const COMMON_WORD_DICT = {
    'ANT': '개미 🐜',
    'CAT': '고양이 🐱',
    'DOG': '강아지 🐶',
    'SUN': '태양 ☀️',
    'CUP': '컵 🥛',
    'FOX': '여우 🦊',
    'PIG': '돼지 🐷',
    'BAT': '박쥐/배트 🦇',
    'CAR': '자동차 🚗',
    'HAT': '모자 🎩',
    'BUS': '버스 🚌',
    'BOX': '상자 📦',
    'EGG': '달걀 🥚',
    'BOY': '소년 👦',
    'TOY': '장난감 🧸',
    'BEE': '꿀벌 🐝',
    'COW': '소 🐮',
    'MAP': '지도 🗺️',
    'KEY': '열쇠 🔑',
    'PEN': '펜 🖊️',
    'FISH': '물고기 🐟',
    'STAR': '별 ⭐️',
    'BOOK': '책 📖',
    'TREE': '나무 🌳',
    'BIRD': '새 🐦',
    'DUCK': '오리 🦆',
    'LION': '사자 🦁',
    'MOON': '달 🌙',
    'BEAR': '곰 🐻',
    'FROG': '개구리 🐸',
    'MILK': '우유 🥛',
    'CAKE': '케이크 🎂',
    'DOLL': '인형 🪆',
    'BLUE': '파란색 💙',
    'PINK': '분홍색 💖',
    'RING': '반지 💍',
    'SHIP': '배 🚢',
    'SNOW': '눈 ❄️',
    'RAIN': '비 🌧️',
    'WIND': '바람 💨',
    'APPLE': '사과 🍎',
    'WATER': '물 💧',
    'SMILE': '미소 😊',
    'TIGER': '호랑이 🐯',
    'BREAD': '빵 🍞',
    'HOUSE': '집 🏠',
    'TRAIN': '기차 🚆',
    'PIZZA': '피자 🍕',
    'PENCIL': '연필 ✏️',
    'FLOWER': '꽃 🌸',
    'BANANA': '바나나 🍌',
    'RABBIT': '토끼 🐰',
    'SCHOOL': '학교 🏫',
    'FRIEND': '친구 🤝',
    'ORANGE': '오렌지 🍊',
    'MONKEY': '원숭이 🐵',
    'SPRING': '봄 🌱',
    'WINTER': '겨울 ⛄',
    'TEACHER': '선생님 🧑‍🏫',
    'ELEPHANT': '코끼리 🐘',
    'SUMMER': '여름 🍉',     // 🏖️는 beach의 이모지라 words.js와 맞춤 (spec 17.4)
    'GARDEN': '정원 🌷',
    'DOCTOR': '의사 🩺'      // words.js(5-1 doctor)와 같은 이모지
};

// 단어 뜻 찾기 (spec 17.4, spec-teacher-words 9.5 '뜻 보충'):
// 이 파일의 COMMON_WORD_DICT를 먼저 보고, 없으면 공통 단어 한 겹(../js/lib/words.js)의 meaning(예: '미술 🖼️').
// 한 겹이나 단어 파일(../memory/words.js)을 못 불러왔으면 '' — 보석 게임은 뜻 없이 그대로 동작한다.
function wordMeaning(word) {
    const w = String(word == null ? '' : word).trim().toUpperCase();
    if (!w) return '';
    if (Object.prototype.hasOwnProperty.call(COMMON_WORD_DICT, w)) return COMMON_WORD_DICT[w];
    const fw = window.FunEngWords;
    if (!fw || typeof fw.meaning !== 'function') return '';
    try {
        return String(fw.meaning(w.toLowerCase()) || '');
    } catch (e) {
        return '';
    }
}

// 단계 이름에 넣을 뜻: '미술 🖼️' → '미술' (끝의 이모지를 뗀다)
function meaningLabel(meaning) {
    const parts = String(meaning || '').trim().split(/\s+/).filter(Boolean);
    while (parts.length > 1 && !/[가-힣A-Za-z0-9]/.test(parts[parts.length - 1])) parts.pop();
    return parts.join(' ');
}

// 3·4학년 기본 단계 1~30
const BASE_PRESETS = [
    // [초급 1~5단계] 3글자 단어 - 6x6 보드, 1~2스왑 바로 완성 (60초)
    {
        id: 'easy-1',
        name: 'Level 1: ANT (개미)',
        difficulty: 'easy',
        words: ['ANT'],
        meanings: { 'ANT': '개미 🐜' },
        dummyLetters: ['O', 'P'],
        description: '1~2번만 블록을 바꿔서 가로·세로·대각선으로 ANT를 연결해보세요!',
        gridSize: 6,
        targetSwapDistance: 1,
        timeLimit: 60
    },
    {
        id: 'easy-2',
        name: 'Level 2: BOY (소년)',
        difficulty: 'easy',
        words: ['BOY'],
        meanings: { 'BOY': '소년 👦' },
        dummyLetters: ['P', 'X'],
        description: 'B, O, Y 글자를 연결해 멋진 소년을 완성하세요!',
        gridSize: 6,
        targetSwapDistance: 1,
        timeLimit: 60
    },
    {
        id: 'easy-3',
        name: 'Level 3: CAT (고양이)',
        difficulty: 'easy',
        words: ['CAT'],
        meanings: { 'CAT': '고양이 🐱' },
        dummyLetters: ['R', 'S'],
        description: 'C, A, T 글자를 연결해 귀여운 CAT을 완성하세요!',
        gridSize: 6,
        targetSwapDistance: 1,
        timeLimit: 60
    },
    {
        id: 'easy-4',
        name: 'Level 4: DOG (강아지)',
        difficulty: 'easy',
        words: ['DOG'],
        meanings: { 'DOG': '강아지 🐶' },
        dummyLetters: ['M', 'E'],
        description: 'D, O, G 글자를 연결해보세요!',
        gridSize: 6,
        targetSwapDistance: 1,
        timeLimit: 60
    },
    {
        id: 'easy-5',
        name: 'Level 5: SUN (태양)',
        difficulty: 'easy',
        words: ['SUN'],
        meanings: { 'SUN': '태양 ☀️' },
        dummyLetters: ['B', 'L'],
        description: '반짝이는 SUN을 만들어보세요!',
        gridSize: 6,
        targetSwapDistance: 2,
        timeLimit: 60
    },

    // [중급 6~10단계] 4글자 단어 - 7x7 보드, 뒤 2글자 스마트 결합 (90초)
    {
        id: 'med-1',
        name: 'Level 6: FISH (물고기)',
        difficulty: 'medium',
        words: ['FISH'],
        meanings: { 'FISH': '물고기 🐟' },
        dummyLetters: ['O'],
        description: '뒤의 S, H가 모여있습니다. F와 I를 연결해 FISH를 완성하세요!',
        gridSize: 7,
        targetSwapDistance: 2,
        timeLimit: 90
    },
    {
        id: 'med-2',
        name: 'Level 7: STAR (별)',
        difficulty: 'medium',
        words: ['STAR'],
        meanings: { 'STAR': '별 ⭐️' },
        dummyLetters: ['O'],
        description: '밤하늘에 빛나는 S-T-A-R를 완성해보세요!',
        gridSize: 7,
        targetSwapDistance: 2,
        timeLimit: 90
    },
    {
        id: 'med-3',
        name: 'Level 8: BOOK (책)',
        difficulty: 'medium',
        words: ['BOOK'],
        meanings: { 'BOOK': '책 📖' },
        dummyLetters: ['A'],
        description: '지혜가 담긴 B-O-O-K 단어를 완성해보세요!',
        gridSize: 7,
        targetSwapDistance: 2,
        timeLimit: 90
    },
    {
        id: 'med-4',
        name: 'Level 9: TREE (나무)',
        difficulty: 'medium',
        words: ['TREE'],
        meanings: { 'TREE': '나무 🌳' },
        dummyLetters: ['S'],
        description: '푸른 T-R-E-E 단어를 완성해보세요!',
        gridSize: 7,
        targetSwapDistance: 2,
        timeLimit: 90
    },
    {
        id: 'med-5',
        name: 'Level 10: MOON (달)',
        difficulty: 'medium',
        words: ['MOON'],
        meanings: { 'MOON': '달 🌙' },
        dummyLetters: ['T'],
        description: '은은한 빛의 M-O-O-N을 만들어보세요!',
        gridSize: 7,
        targetSwapDistance: 2,
        timeLimit: 90
    },

    // [고급 11~15단계] 5글자 단어 & 2개 단어 연계 미션 - 8x8 보드 (120초)
    {
        id: 'hard-1',
        name: 'Level 11: APPLE (사과)',
        difficulty: 'hard',
        words: ['APPLE'],
        meanings: { 'APPLE': '사과 🍎' },
        dummyLetters: ['O'],
        description: '5글자 단어 APPLE! 차례대로 정렬해 사과를 완성하세요.',
        gridSize: 8,
        targetSwapDistance: 3,
        timeLimit: 120
    },
    {
        id: 'hard-2',
        name: 'Level 12: WATER (물)',
        difficulty: 'hard',
        words: ['WATER'],
        meanings: { 'WATER': '물 💧' },
        dummyLetters: ['S'],
        description: '5글자 단어 WATER! 맑은 물방울 단어를 모아보세요.',
        gridSize: 8,
        targetSwapDistance: 3,
        timeLimit: 120
    },
    {
        id: 'hard-3',
        name: 'Level 13: DUAL [CAT & DOG]',
        difficulty: 'hard',
        words: ['CAT', 'DOG'],
        meanings: { 'CAT': '고양이 🐱', 'DOG': '강아지 🐶' },
        dummyLetters: [],
        description: '보드 유지 듀얼 미션! CAT과 DOG 두 단어를 모두 완성해보세요.',
        gridSize: 8,
        targetSwapDistance: 2,
        timeLimit: 120
    },
    {
        id: 'hard-4',
        name: 'Level 14: DUAL [SUN & MOON]',
        difficulty: 'hard',
        words: ['SUN', 'MOON'],
        meanings: { 'SUN': '해 ☀️', 'MOON': '달 🌙' },
        dummyLetters: [],
        description: '하늘의 해(SUN)와 달(MOON)을 보드에서 모두 연결하세요!',
        gridSize: 8,
        targetSwapDistance: 2,
        timeLimit: 120
    },
    {
        id: 'hard-5',
        name: 'Level 15: MASTER [FOX & BEAR]',
        difficulty: 'hard',
        words: ['FOX', 'BEAR'],
        meanings: { 'FOX': '여우 🦊', 'BEAR': '곰 🐻' },
        dummyLetters: [],
        description: '숲속 동물 친구들 FOX와 BEAR를 연속으로 완성하는 마스터 미션!',
        gridSize: 8,
        targetSwapDistance: 3,
        timeLimit: 120
    },

    // [최상급 16~25단계] 6글자 단어 & 듀얼 미션 - 8x8 보드, 방해 보석 추가 (110~120초)
    {
        id: 'exp-1',
        name: 'Level 16: PENCIL',
        difficulty: 'expert',
        words: ['PENCIL'],
        meanings: { 'PENCIL': COMMON_WORD_DICT['PENCIL'] },
        dummyLetters: [],
        extraDummies: 1,
        description: '6글자 도전! 방해 보석이 늘어났어요. P-E-N-C-I-L을 완성하세요.',
        gridSize: 8,
        targetSwapDistance: 3,
        timeLimit: 120
    },
    {
        id: 'exp-2',
        name: 'Level 17: FLOWER',
        difficulty: 'expert',
        words: ['FLOWER'],
        meanings: { 'FLOWER': COMMON_WORD_DICT['FLOWER'] },
        dummyLetters: [],
        extraDummies: 1,
        description: '6글자 FLOWER! 비슷한 색 보석에 속지 마세요.',
        gridSize: 8,
        targetSwapDistance: 3,
        timeLimit: 120
    },
    {
        id: 'exp-3',
        name: 'Level 18: BANANA',
        difficulty: 'expert',
        words: ['BANANA'],
        meanings: { 'BANANA': COMMON_WORD_DICT['BANANA'] },
        dummyLetters: [],
        extraDummies: 1,
        description: 'A와 N이 여러 번 나와요. B-A-N-A-N-A 순서를 잘 보세요!',
        gridSize: 8,
        targetSwapDistance: 3,
        timeLimit: 120
    },
    {
        id: 'exp-4',
        name: 'Level 19: RABBIT',
        difficulty: 'expert',
        words: ['RABBIT'],
        meanings: { 'RABBIT': COMMON_WORD_DICT['RABBIT'] },
        dummyLetters: [],
        extraDummies: 1,
        description: 'B가 두 번! R-A-B-B-I-T를 완성하세요.',
        gridSize: 8,
        targetSwapDistance: 3,
        timeLimit: 120
    },
    {
        id: 'exp-5',
        name: 'Level 20: DUAL [TIGER & LION]',
        difficulty: 'expert',
        words: ['TIGER', 'LION'],
        meanings: { 'TIGER': COMMON_WORD_DICT['TIGER'], 'LION': COMMON_WORD_DICT['LION'] },
        dummyLetters: [],
        extraDummies: 1,
        description: '듀얼 동물 미션! TIGER와 LION을 차례로 완성하세요.',
        gridSize: 8,
        targetSwapDistance: 3,
        timeLimit: 120
    },
    {
        id: 'exp-6',
        name: 'Level 21: SCHOOL',
        difficulty: 'expert',
        words: ['SCHOOL'],
        meanings: { 'SCHOOL': COMMON_WORD_DICT['SCHOOL'] },
        dummyLetters: [],
        extraDummies: 2,
        description: '방해 보석 2개 추가! O가 두 번 나오는 SCHOOL을 완성하세요.',
        gridSize: 8,
        targetSwapDistance: 3,
        timeLimit: 110
    },
    {
        id: 'exp-7',
        name: 'Level 22: FRIEND',
        difficulty: 'expert',
        words: ['FRIEND'],
        meanings: { 'FRIEND': COMMON_WORD_DICT['FRIEND'] },
        dummyLetters: [],
        extraDummies: 2,
        description: '6글자 FRIEND! 친구라는 뜻을 떠올리며 모아 보세요.',
        gridSize: 8,
        targetSwapDistance: 3,
        timeLimit: 110
    },
    {
        id: 'exp-8',
        name: 'Level 23: ORANGE',
        difficulty: 'expert',
        words: ['ORANGE'],
        meanings: { 'ORANGE': COMMON_WORD_DICT['ORANGE'] },
        dummyLetters: [],
        extraDummies: 2,
        description: '6글자 ORANGE! 시간이 조금 줄었어요.',
        gridSize: 8,
        targetSwapDistance: 3,
        timeLimit: 110
    },
    {
        id: 'exp-9',
        name: 'Level 24: MONKEY',
        difficulty: 'expert',
        words: ['MONKEY'],
        meanings: { 'MONKEY': COMMON_WORD_DICT['MONKEY'] },
        dummyLetters: [],
        extraDummies: 2,
        description: '6글자 MONKEY! 힌트 보석을 아껴 쓰세요.',
        gridSize: 8,
        targetSwapDistance: 3,
        timeLimit: 110
    },
    {
        id: 'exp-10',
        name: 'Level 25: DUAL [APPLE & PIZZA]',
        difficulty: 'expert',
        words: ['APPLE', 'PIZZA'],
        meanings: { 'APPLE': COMMON_WORD_DICT['APPLE'], 'PIZZA': COMMON_WORD_DICT['PIZZA'] },
        dummyLetters: [],
        extraDummies: 2,
        description: '듀얼 음식 미션! APPLE과 PIZZA를 모두 완성하세요.',
        gridSize: 8,
        targetSwapDistance: 3,
        timeLimit: 110
    },

    // [마스터 26~30단계] 6~8글자 단어 - 방해 보석 2개, 힌트 보석 1개, 100초
    {
        id: 'mst-1',
        name: 'Level 26: SPRING',
        difficulty: 'expert',
        words: ['SPRING'],
        meanings: { 'SPRING': COMMON_WORD_DICT['SPRING'] },
        dummyLetters: [],
        extraDummies: 2,
        maxWildcards: 1,
        description: '마스터 단계! 힌트 보석은 1개뿐이에요. SPRING을 완성하세요.',
        gridSize: 8,
        targetSwapDistance: 3,
        timeLimit: 100
    },
    {
        id: 'mst-2',
        name: 'Level 27: SUMMER',
        difficulty: 'expert',
        words: ['SUMMER'],
        meanings: { 'SUMMER': COMMON_WORD_DICT['SUMMER'] },
        dummyLetters: [],
        extraDummies: 2,
        maxWildcards: 1,
        description: 'M이 두 번 나오는 SUMMER! 힌트 보석 1개로 도전하세요.',
        gridSize: 8,
        targetSwapDistance: 3,
        timeLimit: 100
    },
    {
        id: 'mst-3',
        name: 'Level 28: DUAL [WINTER & SNOW]',
        difficulty: 'expert',
        words: ['WINTER', 'SNOW'],
        meanings: { 'WINTER': COMMON_WORD_DICT['WINTER'], 'SNOW': COMMON_WORD_DICT['SNOW'] },
        dummyLetters: [],
        extraDummies: 2,
        maxWildcards: 1,
        description: '계절 듀얼 미션! WINTER와 SNOW를 차례로 완성하세요.',
        gridSize: 8,
        targetSwapDistance: 3,
        timeLimit: 100
    },
    {
        id: 'mst-4',
        name: 'Level 29: TEACHER',
        difficulty: 'expert',
        words: ['TEACHER'],
        meanings: { 'TEACHER': COMMON_WORD_DICT['TEACHER'] },
        dummyLetters: [],
        extraDummies: 2,
        maxWildcards: 1,
        description: '7글자 TEACHER! 가장 긴 단어에 도전해 보세요.',
        gridSize: 8,
        targetSwapDistance: 3,
        timeLimit: 100
    },
    {
        id: 'mst-5',
        name: 'Level 30: ELEPHANT',
        difficulty: 'expert',
        words: ['ELEPHANT'],
        meanings: { 'ELEPHANT': COMMON_WORD_DICT['ELEPHANT'] },
        dummyLetters: [],
        extraDummies: 2,
        maxWildcards: 1,
        description: '최종 보스! 8글자 ELEPHANT를 완성하면 보석 마스터!',
        gridSize: 8,
        targetSwapDistance: 3,
        timeLimit: 100
    }
];

// 5·6학년 기본 단계 31~50 (spec.md 17.4 J2, 부록 C): 5·6학년 단어(../memory/words.js의 5-1~6-2)로 고른 20단계.
// - 학기마다 5단계, 등급(초급·중급·고급·전문가·마스터)마다 4단계. 설정 칸은 같은 등급 기본 단계(1~30)를 그대로 따른다.
//   초급 = 1~4단계, 중급 = 6~9단계, 고급 = 11~14단계(한 단어 2개 + 두 단어 2개), 전문가 = 16·17단계(방해 1개, 120초)와
//   21단계·25단계(방해 2개, 110초, 두 단어), 마스터 = 26~30단계.
// - 9글자 이상(scientist, restaurant)은 8×8 보드에 들어가지 않아 보석 게임에서만 뺀다.
// - 한 판의 서로 다른 글자(방해 글자 포함)는 보석 색(board.js CLAY_PALETTE) 수인 12개 이하다. 가장 많은 LEFT+RIGHT가 11개.
// - id는 'g56-등급-번호'. 기록의 mission 칸 규칙(^[A-Za-z0-9_-]*$, 40자 이하)을 지킨다.
// - 이름('Level 31: ART (미술)')과 뜻(meanings)은 아래 grade56Preset()이 wordMeaning()으로 채운다.
const GRADE56_LEVELS = [
    // [초급 31~34] 3글자 - 6x6 보드, 1번 스왑으로 완성 (60초)
    { id: 'g56-easy-1', words: ['ART'], difficulty: 'easy', dummyLetters: ['O', 'P'], gridSize: 6, targetSwapDistance: 1, timeLimit: 60,
      description: 'A, R, T 글자를 연결해 ART를 완성하세요!' },                         // 5-1
    { id: 'g56-easy-2', words: ['ZOO'], difficulty: 'easy', dummyLetters: ['P', 'X'], gridSize: 6, targetSwapDistance: 1, timeLimit: 60,
      description: 'O가 두 번! Z, O, O 글자를 연결해 ZOO를 완성하세요!' },             // 5-2
    { id: 'g56-easy-3', words: ['EAR'], difficulty: 'easy', dummyLetters: ['M', 'S'], gridSize: 6, targetSwapDistance: 1, timeLimit: 60,
      description: 'E, A, R 글자를 연결해 EAR를 완성하세요!' },                         // 6-1
    { id: 'g56-easy-4', words: ['SEA'], difficulty: 'easy', dummyLetters: ['B', 'L'], gridSize: 6, targetSwapDistance: 1, timeLimit: 60,
      description: 'S, E, A 글자를 연결해 SEA를 완성하세요!' },                         // 6-2

    // [중급 35~38] 4글자 - 7x7 보드, 뒤 2글자가 모여 있는 배치 (90초)
    { id: 'g56-med-1', words: ['MATH'], difficulty: 'medium', dummyLetters: ['O'], gridSize: 7, targetSwapDistance: 2, timeLimit: 90,
      description: '뒤의 T, H가 모여 있어요. M과 A를 연결해 MATH를 완성하세요!' },     // 5-1
    { id: 'g56-med-2', words: ['TAXI'], difficulty: 'medium', dummyLetters: ['O'], gridSize: 7, targetSwapDistance: 2, timeLimit: 90,
      description: 'T-A-X-I 순서로 글자를 모아 TAXI를 완성하세요!' },                  // 5-2
    { id: 'g56-med-3', words: ['NOSE'], difficulty: 'medium', dummyLetters: ['A'], gridSize: 7, targetSwapDistance: 2, timeLimit: 90,
      description: 'N-O-S-E 순서로 글자를 모아 NOSE를 완성하세요!' },                  // 6-1
    { id: 'g56-med-4', words: ['TRIP'], difficulty: 'medium', dummyLetters: ['S'], gridSize: 7, targetSwapDistance: 2, timeLimit: 90,
      description: 'T-R-I-P 순서로 글자를 모아 TRIP을 완성하세요!' },                  // 6-2

    // [고급 39~42] 5글자 단어 & 두 단어 미션 - 8x8 보드 (120초)
    { id: 'g56-hard-1', words: ['PIANO'], difficulty: 'hard', dummyLetters: ['S'], gridSize: 8, targetSwapDistance: 3, timeLimit: 120,
      description: '5글자 단어 PIANO! 차례대로 정렬해 완성하세요.' },                  // 5-1
    { id: 'g56-hard-2', words: ['BEACH'], difficulty: 'hard', dummyLetters: ['O'], gridSize: 8, targetSwapDistance: 3, timeLimit: 120,
      description: '5글자 단어 BEACH! B-E-A-C-H 순서로 모아 보세요.' },                // 6-2
    { id: 'g56-hard-3', words: ['HOT', 'COLD'], difficulty: 'hard', dummyLetters: [], gridSize: 8, targetSwapDistance: 2, timeLimit: 120,
      description: '반대말 듀얼 미션! HOT과 COLD 두 단어를 모두 완성해 보세요.' },      // 6-1
    { id: 'g56-hard-4', words: ['BIG', 'SMALL'], difficulty: 'hard', dummyLetters: [], gridSize: 8, targetSwapDistance: 2, timeLimit: 120,
      description: '반대말 듀얼 미션! BIG과 SMALL 두 단어를 모두 완성해 보세요.' },     // 6-2

    // [전문가 43~46] 6글자 단어 & 두 단어 미션 - 8x8 보드, 방해 보석 1~2개 (110~120초)
    { id: 'g56-exp-1', words: ['DOCTOR'], difficulty: 'expert', dummyLetters: [], extraDummies: 1, gridSize: 8, targetSwapDistance: 3, timeLimit: 120,
      description: '6글자 도전! O가 두 번 나오는 DOCTOR를 완성하세요.' },              // 5-1
    { id: 'g56-exp-2', words: ['GUITAR'], difficulty: 'expert', dummyLetters: [], extraDummies: 1, gridSize: 8, targetSwapDistance: 3, timeLimit: 120,
      description: '6글자 GUITAR! G-U-I-T-A-R 순서를 잘 보세요.' },                    // 5-1
    { id: 'g56-exp-3', words: ['BRIDGE'], difficulty: 'expert', dummyLetters: [], extraDummies: 2, gridSize: 8, targetSwapDistance: 3, timeLimit: 110,
      description: '방해 보석 2개 추가! 6글자 BRIDGE를 완성하세요.' },                 // 5-2
    { id: 'g56-exp-4', words: ['LEFT', 'RIGHT'], difficulty: 'expert', dummyLetters: [], extraDummies: 2, gridSize: 8, targetSwapDistance: 3, timeLimit: 110,
      description: '방향 듀얼 미션! LEFT와 RIGHT를 차례로 완성하세요.' },              // 5-2

    // [마스터 47~50] 7~8글자 단어 - 방해 보석 2개, 힌트 보석 1개, 100초
    { id: 'g56-mst-1', words: ['LIBRARY'], difficulty: 'expert', dummyLetters: [], extraDummies: 2, maxWildcards: 1, gridSize: 8, targetSwapDistance: 3, timeLimit: 100,
      description: '마스터 단계! 힌트 보석은 1개뿐이에요. LIBRARY를 완성하세요.' },    // 5-2
    { id: 'g56-mst-2', words: ['EXERCISE'], difficulty: 'expert', dummyLetters: [], extraDummies: 2, maxWildcards: 1, gridSize: 8, targetSwapDistance: 3, timeLimit: 100,
      description: 'E가 세 번 나오는 8글자 EXERCISE! 힌트 보석 1개로 도전하세요.' },   // 6-1
    { id: 'g56-mst-3', words: ['UMBRELLA'], difficulty: 'expert', dummyLetters: [], extraDummies: 2, maxWildcards: 1, gridSize: 8, targetSwapDistance: 3, timeLimit: 100,
      description: 'L이 두 번 나오는 8글자 UMBRELLA를 완성하세요.' },                 // 6-1
    { id: 'g56-mst-4', words: ['MOUNTAIN'], difficulty: 'expert', dummyLetters: [], extraDummies: 2, maxWildcards: 1, gridSize: 8, targetSwapDistance: 3, timeLimit: 100,
      description: '최종 보스! 8글자 MOUNTAIN을 완성하면 5·6학년 보석 마스터!' }      // 6-2
];

// 위 표 한 줄 → 미션 하나 (기본 단계와 같은 모양, 같은 칸 순서)
function grade56Preset(def, index) {
    const level = BASE_PRESETS.length + index + 1; // 31~50
    const words = def.words.slice();
    const meanings = {};
    words.forEach(w => { meanings[w] = wordMeaning(w); });
    let name;
    if (words.length > 1) {
        name = `Level ${level}: DUAL [${words.join(' & ')}]`; // 두 단어 단계는 기본 13·14·20·25·28단계와 같은 이름 모양
    } else {
        const label = meaningLabel(meanings[words[0]]);
        name = `Level ${level}: ${words[0]}${label ? ` (${label})` : ''}`;
    }
    const mission = { id: def.id, name, difficulty: def.difficulty, words, meanings, dummyLetters: def.dummyLetters.slice() };
    if (typeof def.extraDummies !== 'undefined') mission.extraDummies = def.extraDummies;
    if (typeof def.maxWildcards !== 'undefined') mission.maxWildcards = def.maxWildcards;
    mission.description = def.description;
    mission.gridSize = def.gridSize;
    mission.targetSwapDistance = def.targetSwapDistance;
    mission.timeLimit = def.timeLimit;
    return mission;
}

// 기본 단계 전체(1~50): 3·4학년 1~30 다음에 5·6학년 31~50
const DEFAULT_PRESETS = BASE_PRESETS.concat(GRADE56_LEVELS.map(grade56Preset));
const GRADE56_PREFIX = 'g56-';
const CUSTOM_PREFIX = 'custom-';

const DEFAULT_IDS = new Set(DEFAULT_PRESETS.map(m => m.id));
const clonePresets = list => JSON.parse(JSON.stringify(list));

// 저장된 미션 한 줄이 게임에 쓸 수 있는 모양인가 (단어 목록이 있어야 보드·고르기 상자가 만들어진다)
function isPlayableMission(m) {
    return !!m && typeof m === 'object' && Array.isArray(m.words) && m.words.length > 0 &&
        m.words.every(w => typeof w === 'string' && w.trim() !== '');
}

// ---- 학기 코스 (spec.md 18장, docs/plans/spec-plan-words-games.md 3.4 J-A) ----
// 코스 상자에서 학기를 고르면 그 학기 단어(공통 단어 한 겹 FunEngWords.list: 게임 단어 + 교육과정 계획 단어)로 10단계를 새로 뽑는다.
// - 후보: 3~8글자 a~z 단어(9글자 이상은 8×8 보드에 들어가지 않음, 31~50단계와 같은 규칙). SEM_COURSE_SKIP 단어는 뺀다.
// - 등급마다 2개씩 무작위: 3글자 초급, 4글자 중급, 5글자 고급, 6글자 전문가, 7~8글자 마스터. 등급 후보가 모자라면 옆 등급에서
//   가져온다(그 단어의 설정 칸은 글자 수에 맞는 등급을 따른다. 보드가 단어보다 작아지지 않게).
// - 설정 칸은 같은 등급의 기본 단계(31~50)와 같다. 두 단어 단계는 만들지 않는다.
// - 학기 코스는 저장하지 않는다(gem_word_missions_v4, 선생님 창, 기본 세팅 복원과 상관없음). 코스를 열 때마다 새로 뽑는다.
// - id 'sem-5-1-about'(기록 mission 칸 규칙 ^[A-Za-z0-9_-]*$, 40자 이하), 이름 '5-1 학기 3: ABOUT (~에 대하여)'.
const SEM_COURSE_PREFIX = 'sem-';
const SEM_COURSE_WORD_RE = /^[a-z]{3,8}$/;
const SEM_COURSE_KEY_RE = /^[3-6]-[12]$/;
const SEM_COURSE_PER_TIER = 2;
const SEM_DUMMY_LETTERS = ['O', 'P', 'X', 'B', 'M', 'S']; // board.js의 기본 방해 글자와 같은 6개
// 같은 글자가 3번 이상인 단어 중 보드 시뮬레이션(initBoard)에서 시작 보드에 이미 단어가 있거나 배치가 풀리지 않는 단어.
// 학기 코스에서만 뺀다(기본 단계·선생님 코스에는 영향 없음)
const SEM_COURSE_SKIP = new Set([]);
const SEM_COURSE_TIERS = [
    { name: '초급', lens: [3], difficulty: 'easy', gridSize: 6, targetSwapDistance: 1, timeLimit: 60, dummies: 2,
      text: w => `블록을 한 번만 바꾸면 ${w} 완성! 가로·세로·대각선 어느 쪽이든 좋아요.` },
    { name: '중급', lens: [4], difficulty: 'medium', gridSize: 7, targetSwapDistance: 2, timeLimit: 90, dummies: 1,
      text: w => `뒤의 두 글자가 모여 있어요. 앞 글자를 모아 ${w} 완성!` },
    { name: '고급', lens: [5], difficulty: 'hard', gridSize: 8, targetSwapDistance: 3, timeLimit: 120, dummies: 1,
      text: w => `5글자 단어 ${w}! 차례대로 글자를 모아 완성하세요.` },
    { name: '전문가', lens: [6], difficulty: 'expert', gridSize: 8, targetSwapDistance: 3, timeLimit: 120, extraDummies: 1,
      text: w => `6글자 도전! 빠진 글자를 제자리로 바꿔 ${w} 완성!` },
    { name: '마스터', lens: [7, 8], difficulty: 'expert', gridSize: 8, targetSwapDistance: 3, timeLimit: 100, extraDummies: 2, maxWildcards: 1,
      text: w => `마스터 단계! 힌트 보석은 1개뿐이에요. ${w.length}글자 ${w} 완성!` }
];

function semTierOf(len) {
    return SEM_COURSE_TIERS.findIndex(t => t.lens.includes(len));
}

function semShuffle(list, rnd) {
    const a = list.slice();
    const r = rnd || Math.random;
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

// 공통 단어 한 겹이 계획 단어를 합쳤는가 (config.js GAME_WORDS "game"이거나 계획 파일을 못 불러왔으면 false → 학기 코스 없음)
function semPlanOn() {
    const fw = window.FunEngWords;
    try {
        return !!(fw && typeof fw.status === 'function' && fw.status().planWords > 0);
    } catch (e) {
        return false;
    }
}

// 학기 코스 후보 단어(소문자). 한 겹이 없거나 계획 단어를 합치지 않았으면 []
function semCourseWords(key) {
    const fw = window.FunEngWords;
    if (!SEM_COURSE_KEY_RE.test(String(key || '')) || !semPlanOn() || typeof fw.list !== 'function') return [];
    const seen = new Set();
    const out = [];
    (fw.list(key) || []).forEach(item => {
        const w = String(item && item.en || '').toLowerCase().trim();
        if (!SEM_COURSE_WORD_RE.test(w) || SEM_COURSE_SKIP.has(w) || seen.has(w)) return;
        seen.add(w);
        out.push(w);
    });
    return out;
}

// 학기 코스 한 단계 (기본 단계와 같은 모양, 같은 칸 순서. course 칸은 학기 키)
function semCourseMission(key, word, order, rnd) {
    const tier = SEM_COURSE_TIERS[semTierOf(word.length)];
    const W = word.toUpperCase();
    const meaning = wordMeaning(W);
    const label = meaningLabel(meaning);
    const dummies = tier.dummies ? semShuffle(SEM_DUMMY_LETTERS.filter(l => !W.includes(l)), rnd).slice(0, tier.dummies) : [];
    const mission = {
        id: SEM_COURSE_PREFIX + key + '-' + word,
        name: `${key} 학기 ${order}: ${W}${label ? ` (${label})` : ''}`,
        difficulty: tier.difficulty,
        words: [W],
        meanings: { [W]: meaning },
        dummyLetters: dummies
    };
    if (typeof tier.extraDummies !== 'undefined') mission.extraDummies = tier.extraDummies;
    if (typeof tier.maxWildcards !== 'undefined') mission.maxWildcards = tier.maxWildcards;
    mission.description = tier.text(W);
    mission.gridSize = tier.gridSize;
    mission.targetSwapDistance = tier.targetSwapDistance;
    mission.timeLimit = tier.timeLimit;
    mission.course = key;
    return mission;
}

// 학기 코스 10단계 (후보가 모자란 학기는 있는 만큼). rnd: 시험용 난수(없으면 Math.random)
function buildSemesterCourse(key, rnd) {
    const words = semCourseWords(key);
    if (words.length === 0) return [];
    const pools = SEM_COURSE_TIERS.map(() => []);
    words.forEach(w => pools[semTierOf(w.length)].push(w));
    const bags = pools.map(p => semShuffle(p, rnd));
    const picked = SEM_COURSE_TIERS.map(() => []);
    bags.forEach((bag, i) => {
        while (picked[i].length < SEM_COURSE_PER_TIER && bag.length) picked[i].push(bag.shift());
    });
    // 모자란 등급은 옆 등급에서(가까운 등급부터, 같은 거리면 쉬운 쪽 먼저)
    picked.forEach((list, i) => {
        for (let d = 1; list.length < SEM_COURSE_PER_TIER && d < bags.length; d++) {
            [i - d, i + d].forEach(j => {
                while (j >= 0 && j < bags.length && list.length < SEM_COURSE_PER_TIER && bags[j].length) list.push(bags[j].shift());
            });
        }
    });
    const order = [];
    picked.forEach(list => list.slice().sort((a, b) => a.length - b.length).forEach(w => order.push(w)));
    return order.map((w, i) => semCourseMission(key, w, i + 1, rnd));
}

class LevelManager {
    constructor() {
        this.storageKey = 'gem_word_missions_v4';
        this.legacyKey = 'gem_word_missions_v3';
        // 목록을 저장할 때 그때 알던 기본 단계 id 목록. 합치기(mergeDefaults)는 이 목록에 없는 새 기본 단계만 붙인다
        this.knownKey = 'gem_word_missions_v4_known';
        // 예전에 지운 기본 단계를 기억하던 키. 이제 knownKey가 대신하므로 읽지 않고, 저장할 때 지운다
        this.oldRemovedKey = 'gem_word_missions_v4_removed';
        this.missions = this.loadMissions();
        // 지금 고른 코스: '' = 기본 코스(this.missions, 선생님 창이 고치는 목록), '5-1' = 그 학기 코스(this.courseList, 저장 안 함)
        this.course = '';
        this.courseList = [];
    }

    // ---- 학기 코스 (위 buildSemesterCourse). game.js만 아래 함수를 쓴다.
    // 선생님 창(teacher.js)은 getAllMissions·getMission으로 기본 코스만 본다 ----

    // 학기 코스를 만들 수 있는 학기 키 목록(계획 단어를 합친 뒤에만. 아니면 [])
    courseKeys() {
        const fw = window.FunEngWords;
        if (!semPlanOn() || typeof fw.sets !== 'function') return [];
        return (fw.sets() || []).map(s => s.key).filter(k => semCourseWords(k).length > 0);
    }

    // 그 학기 코스를 새로 뽑아 돌려준다(저장·상태 변경 없음)
    semesterCourse(key, rnd) {
        return buildSemesterCourse(key, rnd);
    }

    // 코스 고르기: '' = 기본 코스, '5-1' = 그 학기 코스(부를 때마다 새로 뽑음). 학기 코스를 못 만들면 기본 코스.
    // 돌려주는 값: 고른 코스 키('' 또는 학기)
    setCourse(key, rnd) {
        const list = key ? buildSemesterCourse(String(key), rnd) : [];
        if (list.length > 0) {
            this.course = String(key);
            this.courseList = list;
        } else {
            this.course = '';
            this.courseList = [];
        }
        return this.course;
    }

    // 지금 코스의 단계 목록
    playList() {
        return this.course ? this.courseList : this.missions;
    }

    // 지금 코스의 단계 하나(없으면 첫 단계. 기본 코스에서는 getMission과 같음)
    playMission(id) {
        const list = this.playList();
        return list.find(m => m.id === id) || list[0];
    }

    loadMissions() {
        try {
            let saved = localStorage.getItem(this.storageKey);
            let known = saved ? this.readKnown() : null;
            // 예전(v3) 저장본: 선생님이 직접 만든 코스(custom-)가 있을 때만 그대로 이어 씀
            if (!saved) {
                const legacy = localStorage.getItem(this.legacyKey);
                if (legacy && legacy.includes('"custom-')) saved = legacy;
            }
            if (saved) {
                const parsed = JSON.parse(saved);
                // 망가진 줄(단어 목록 없음 등)은 빼고 쓴다. 쓸 수 있는 줄이 하나도 없으면 기본 단계
                const list = Array.isArray(parsed) ? parsed.filter(isPlayableMission) : [];
                if (list.length > 0) {
                    return this.mergeDefaults(list, known);
                }
            }
        } catch (e) {
            console.warn('Failed to load levels from storage', e);
        }
        return clonePresets(DEFAULT_PRESETS);
    }

    // 저장된 목록에 새 기본 단계 합치기 (spec.md 17.4)
    // - 저장할 때 그때 알던 기본 단계 id 목록(knownKey)을 함께 남긴다. 합칠 때는 그 목록에 없는
    //   기본 단계(그 뒤 업데이트로 새로 생긴 단계)만 기본 순서대로 뒤에 붙인다.
    //   그래서 선생님이 🗑️ 삭제로 지운 단계나 JSON으로 불러온 짧은 코스에 없는 단계는 되살아나지 않는다.
    // - 알던 목록 표시가 없는 옛 저장본(v3 포함)은 1~30단계를 알던 것으로 본다 → 31~50단계(g56-)만 붙는다.
    // - 선생님이 고친 기본 단계는 같은 id가 이미 있으므로 고친 그대로 둔다.
    // - custom-만 있는 저장본(단계별 단어 코스로 목록을 통째로 바꾼 경우)은 손대지 않는다.
    // 합친 목록은 바로 저장하지 않는다. 선생님이 목록을 고쳐 저장할 때 함께 저장된다.
    mergeDefaults(list, known) {
        const builtinId = id => typeof id === 'string' && id !== '' && !id.startsWith(CUSTOM_PREFIX);
        if (!list.some(m => builtinId(m.id))) return list;
        const have = new Set(list.map(m => m.id));
        const knownIds = new Set(known || BASE_PRESETS.map(m => m.id));
        const missing = DEFAULT_PRESETS.filter(d => !have.has(d.id) && !knownIds.has(d.id));
        return missing.length > 0 ? list.concat(clonePresets(missing)) : list;
    }

    // 저장된 "알던 기본 단계 id 목록". 없거나 망가졌으면 null(= 표시 없는 옛 저장본)
    readKnown() {
        try {
            const list = JSON.parse(localStorage.getItem(this.knownKey));
            return Array.isArray(list) ? list.filter(id => typeof id === 'string') : null;
        } catch (e) {
            return null;
        }
    }

    // 목록 저장 = 지금 목록 + 지금 아는 기본 단계 id 전체.
    // 🗑️ 삭제, JSON 불러오기, 단계별 코스, [기본 세팅으로 복원] 모두 이 함수로 저장하므로
    // 그 뒤로는 지금 기본 단계가 다시 붙지 않는다(복원은 50단계 전체를 저장).
    saveMissions() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.missions));
            localStorage.setItem(this.knownKey, JSON.stringify(DEFAULT_PRESETS.map(m => m.id)));
            localStorage.removeItem(this.oldRemovedKey);
        } catch (e) {
            console.error('Failed to save levels', e);
        }
    }

    resetToDefault() {
        this.missions = clonePresets(DEFAULT_PRESETS);
        this.saveMissions();
        return this.missions;
    }

    // 단계 고르기 상자 묶음: 'g34' = 3·4학년 기본 단계(1~30), 'g56' = 5·6학년 기본 단계(31~50, id 'g56-…'),
    // 'custom' = 선생님 코스(custom-… 또는 기본 단계에 없는 id, 예: 불러온 JSON의 다른 id)
    groupOf(mission) {
        const id = mission && typeof mission.id === 'string' ? mission.id : '';
        if (!DEFAULT_IDS.has(id)) return 'custom';
        return id.startsWith(GRADE56_PREFIX) ? 'g56' : 'g34';
    }

    getMission(id) {
        return this.missions.find(m => m.id === id) || this.missions[0];
    }

    getAllMissions() {
        return this.missions;
    }

    addMission(missionData) {
        if (!missionData.id) {
            missionData.id = 'custom-' + Date.now();
        }
        if (typeof missionData.timeLimit === 'undefined') {
            missionData.timeLimit = 60;
        }
        this.missions.push(missionData);
        this.saveMissions();
        return missionData;
    }

    updateMission(id, updatedData) {
        const idx = this.missions.findIndex(m => m.id === id);
        if (idx !== -1) {
            this.missions[idx] = { ...this.missions[idx], ...updatedData };
            this.saveMissions();
            return this.missions[idx];
        }
        return null;
    }

    deleteMission(id) {
        this.missions = this.missions.filter(m => m.id !== id);
        if (this.missions.length === 0) {
            this.resetToDefault();
        } else {
            // 저장할 때 알던 기본 단계 목록도 함께 남으므로, 지운 기본 단계는 다음에 열어도 다시 붙지 않는다
            this.saveMissions();
        }
        return this.missions;
    }

    // 단계별 사전 단어 일괄 설정 (교사가 원하는 만큼 단어를 입력하면 레벨이 무제한 동적 확장 생성!)
    applyGradeWordBatch({ easyWords, medWords, hardWords, easyTime, medTime, hardTime }) {
        const newMissions = [];
        let levelCounter = 1;

        // 1. 초급 단어들 (3글자 중심 -> 6x6 보드)
        easyWords.forEach(word => {
            const w = word.trim().toUpperCase();
            if (!w) return;
            const meaning = wordMeaning(w) || w;
            newMissions.push({
                id: `custom-easy-${levelCounter}`,
                name: `Level ${levelCounter}: ${w}`,
                difficulty: 'easy',
                words: [w],
                meanings: { [w]: meaning },
                dummyLetters: ['O', 'P'],
                description: `1~2번만 블록을 바꿔서 ${w}를 완성해보세요!`,
                gridSize: 6,
                targetSwapDistance: 1,
                timeLimit: parseInt(easyTime, 10) || 60
            });
            levelCounter++;
        });

        // 2. 중급 단어들 (4글자 중심 -> 7x7 보드)
        medWords.forEach(word => {
            const w = word.trim().toUpperCase();
            if (!w) return;
            const meaning = wordMeaning(w) || w;
            newMissions.push({
                id: `custom-med-${levelCounter}`,
                name: `Level ${levelCounter}: ${w}`,
                difficulty: 'medium',
                words: [w],
                meanings: { [w]: meaning },
                dummyLetters: ['O'],
                description: `글자를 모아 ${w}를 완성해보세요!`,
                gridSize: 7,
                targetSwapDistance: 2,
                timeLimit: parseInt(medTime, 10) || 90
            });
            levelCounter++;
        });

        // 3. 고급 단어들 (5글자 이상 또는 듀얼 단어 -> 8x8 보드 자동 확장!)
        hardWords.forEach(item => {
            const trimmed = item.trim().toUpperCase();
            if (!trimmed) return;
            const parts = trimmed.split(/[+&]/).map(p => p.trim()).filter(Boolean);

            if (parts.length > 1) {
                const meanings = {};
                parts.forEach(p => meanings[p] = wordMeaning(p) || p);
                newMissions.push({
                    id: `custom-hard-${levelCounter}`,
                    name: `Level ${levelCounter}: DUAL [${parts.join(' & ')}]`,
                    difficulty: 'hard',
                    words: parts,
                    meanings: meanings,
                    dummyLetters: [],
                    description: `보드 유지 연속 미션! ${parts.join('와 ')}를 모두 완성하세요.`,
                    gridSize: 8,
                    targetSwapDistance: 2,
                    timeLimit: parseInt(hardTime, 10) || 120
                });
            } else {
                const w = parts[0];
                const meaning = wordMeaning(w) || w;
                newMissions.push({
                    id: `custom-hard-${levelCounter}`,
                    name: `Level ${levelCounter}: ${w}`,
                    difficulty: 'hard',
                    words: [w],
                    meanings: { [w]: meaning },
                    dummyLetters: ['O'],
                    description: `고난도 단어 ${w}! 전략적으로 완성해보세요.`,
                    gridSize: w.length >= 5 ? 8 : 7,
                    targetSwapDistance: 3,
                    timeLimit: parseInt(hardTime, 10) || 120
                });
            }
            levelCounter++;
        });

        if (newMissions.length > 0) {
            this.missions = newMissions;
            this.saveMissions();
            return true;
        }
        return false;
    }
}

window.COMMON_WORD_DICT = COMMON_WORD_DICT;
window.levelManager = new LevelManager();
