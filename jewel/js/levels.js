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
    'PIZZA': '피자 🍕',
    'SUMMER': '여름 🏖️',
    'GARDEN': '정원 🌷',
    'DOCTOR': '의사 🧑‍⚕️'
};

const DEFAULT_PRESETS = [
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

class LevelManager {
    constructor() {
        this.storageKey = 'gem_word_missions_v4';
        this.legacyKey = 'gem_word_missions_v3';
        this.missions = this.loadMissions();
    }

    loadMissions() {
        try {
            let saved = localStorage.getItem(this.storageKey);
            // 예전(v3) 저장본: 선생님이 직접 만든 코스(custom-)가 있을 때만 그대로 이어 씀
            if (!saved) {
                const legacy = localStorage.getItem(this.legacyKey);
                if (legacy && legacy.includes('"custom-')) saved = legacy;
            }
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    return parsed;
                }
            }
        } catch (e) {
            console.warn('Failed to load levels from storage', e);
        }
        return JSON.parse(JSON.stringify(DEFAULT_PRESETS));
    }

    saveMissions() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.missions));
        } catch (e) {
            console.error('Failed to save levels', e);
        }
    }

    resetToDefault() {
        this.missions = JSON.parse(JSON.stringify(DEFAULT_PRESETS));
        this.saveMissions();
        return this.missions;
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
            const meaning = COMMON_WORD_DICT[w] || `${w}`;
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
            const meaning = COMMON_WORD_DICT[w] || `${w}`;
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
                parts.forEach(p => meanings[p] = COMMON_WORD_DICT[p] || p);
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
                const meaning = COMMON_WORD_DICT[w] || `${w}`;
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
