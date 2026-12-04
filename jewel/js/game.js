// Main Game UI Application Controller

class GameApp {
    constructor() {
        this.board = null;
        this.currentMissionId = null;
        this.boardContainer = document.getElementById('game-grid');
        this.targetWordContainer = document.getElementById('target-word-display');
        this.scoreDisplay = document.getElementById('score-val');
        this.movesDisplay = document.getElementById('moves-val');
        this.missionTitle = document.getElementById('mission-title');
        this.missionDesc = document.getElementById('mission-desc');
        this.missionSelector = document.getElementById('mission-select');
        this.winModal = document.getElementById('win-modal');
        this.timeOverModal = document.getElementById('timeover-modal');

        // Wildcard Joker Gem Modal Elements
        this.wildcardModal = document.getElementById('wildcard-modal');
        this.wildcardQuickLetters = document.getElementById('wildcard-quick-letters');
        this.wildcardCustomInput = document.getElementById('wildcard-custom-input');
        this.btnWildcardSubmit = document.getElementById('btn-wildcard-custom-submit');
        this.wildcardResolve = null;
        this.isWildcardModalOpen = false;

        // Timer elements
        this.timerText = document.getElementById('timer-val');
        this.timerBar = document.getElementById('timer-bar-fill');
        this.timerInterval = null;
        this.timeLeft = 60;
        this.initialTime = 60;

        this.freeSwapMode = false;
        this.hintTimeout = null;

        // 기록 보내기 (../js/lib/records.js): 포털이 넘긴 학생 ID(?nick=4-2-07)가 있을 때만.
        // 단독 실행(nick 없음)이면 보내지 않는다
        const student = this.readStudent();
        this.studentId = student ? student.student : '';
        this.studentGrade = student ? student.grade : 0; // 시작 단계 고르기(5·6학년 → 31단계)
        this.missionStartedAt = 0;
        this.recordSent = false;

        // 코스 상자 (spec.md 18장, docs/plans/spec-plan-words-games.md 3.4): 기본 단계(1~50) 또는 학기 단어 코스(3-1~6-2, 10단계)
        this.courseSelect = document.getElementById('course-select');
        this.courseBox = document.getElementById('course-select-box');
        this.btnReroll = document.getElementById('btn-course-reroll');
        this.courseNote = document.getElementById('course-note');
        this.courseStoreKey = 'funeng.jewel.course'; // 마지막에 고른 코스(학생 ID마다, 없으면 이 기기)
        this.courseReady = false;
        this.courseNoteTimer = null;
        // 지금 판의 코스·코스 안 순서(기록의 sem·level). 기본 코스면 '' (level은 예전처럼 보낼 때 목록에서 찾는다)
        this.missionCourse = '';
        this.missionLevel = 0;

        this.init();
    }

    init() {
        this.loadCourseUI([]);
        this.loadMissionListUI();
        this.bindEvents();

        // 시작 단계: 로그인 학년이 5·6이면 첫 5·6학년 단계(31단계), 그 밖에는(학년을 모르면) 목록의 첫 단계.
        // 마지막에 학기 코스를 골랐으면 계획 단어를 합친 뒤(캐시가 없고 서버가 늦으면 최대 3초) 그 코스로 시작한다.
        // 기본 코스는 기다리지 않고 바로 시작한다
        const saved = this.savedCourse();
        if (!saved) {
            const firstMission = this.startingMission();
            if (firstMission) {
                this.startMission(firstMission.id);
            }
        } else {
            this.showCourseNote('학기 단어를 불러오는 중…');
        }
        this.waitCourses(saved);
    }

    // ---- 코스 상자 ----

    // config.js GAME_WORDS "game"이면 학기 코스를 쓰지 않는다(코스 상자를 숨겨 예전 화면 그대로)
    courseOff() {
        const cfg = window.FUNENG_CONFIG || {};
        return String(cfg.GAME_WORDS == null ? '' : cfg.GAME_WORDS).trim().toLowerCase() === 'game';
    }

    // 공통 단어 한 겹이 계획 단어를 합칠 때까지 기다렸다가 학기 코스 선택지를 켠다
    waitCourses(saved) {
        const done = () => {
            if (this.courseReady) return;
            this.courseReady = true;
            const keys = this.courseOff() ? [] : window.levelManager.courseKeys();
            this.loadCourseUI(keys);
            if (!saved || this.board) return; // 그사이 다른 판(선생님 창 등)을 시작했으면 그대로 둔다
            this.showCourseNote('');
            if (keys.includes(saved)) {
                this.switchCourse(saved);
            } else {
                const firstMission = this.startingMission();
                if (firstMission) this.startMission(firstMission.id);
            }
        };
        const fw = window.FunEngWords;
        if (this.courseOff() || !fw || typeof fw.ready !== 'function') { done(); return; }
        let job = null;
        try { job = fw.ready({ plan: true }); } catch (e) { job = null; }
        Promise.resolve(job).catch(() => {}).then(done);
    }

    // 마지막에 고른 학기 코스('3-1'…'6-2', 없으면 '')
    savedCourse() {
        if (this.courseOff()) return '';
        try {
            const all = JSON.parse(localStorage.getItem(this.courseStoreKey) || '{}');
            const key = all && typeof all === 'object' && !Array.isArray(all) ? all[this.studentId || '(device)'] : '';
            return typeof key === 'string' && /^[3-6]-[12]$/.test(key) ? key : '';
        } catch (e) {
            return '';
        }
    }

    saveCourse(key) {
        try {
            let all = JSON.parse(localStorage.getItem(this.courseStoreKey) || '{}');
            if (!all || typeof all !== 'object' || Array.isArray(all)) all = {};
            const who = this.studentId || '(device)';
            if (key) all[who] = key; else delete all[who];
            if (Object.keys(all).length) localStorage.setItem(this.courseStoreKey, JSON.stringify(all));
            else localStorage.removeItem(this.courseStoreKey);
        } catch (e) { /* 저장 못 해도 게임은 그대로 */ }
    }

    // 코스 상자 그리기. keys: 학기 코스를 만들 수 있는 학기(아직 모르면 []: 학기 선택지는 꺼 둔다)
    loadCourseUI(keys) {
        const sel = this.courseSelect;
        if (!sel) return;
        const mgr = window.levelManager;
        const fw = window.FunEngWords;
        const all = !this.courseOff() && fw && typeof fw.sets === 'function' ? fw.sets().map(s => s.key) : [];
        sel.innerHTML = '';
        const base = document.createElement('option');
        base.value = '';
        base.textContent = '기본 단계 (1~50)';
        sel.appendChild(base);
        // 학년 묶음별로, 로그인 학년 묶음을 먼저
        const bands = [{ re: /^[34]-/, label: '3·4학년 학기 단어' }, { re: /^[56]-/, label: '5·6학년 학기 단어' }];
        if (this.studentGrade === 5 || this.studentGrade === 6) bands.reverse();
        bands.forEach(b => {
            const list = all.filter(k => b.re.test(k));
            if (!list.length) return;
            const group = document.createElement('optgroup');
            group.label = b.label;
            list.forEach(k => {
                const opt = document.createElement('option');
                opt.value = k;
                opt.textContent = `학기 단어 ${k}` + (this.courseReady ? '' : ' (불러오는 중)');
                opt.disabled = !keys.includes(k);
                group.appendChild(opt);
            });
            sel.appendChild(group);
        });
        sel.value = mgr.course || '';
        // 학기 코스를 쓸 수 없으면(GAME_WORDS "game", 계획 단어를 못 불러옴) 코스 상자를 숨긴다
        if (this.courseBox) this.courseBox.hidden = this.courseOff() || (this.courseReady && keys.length === 0);
        this.updateCourseUI();
    }

    // "다른 단어로" 단추는 학기 코스일 때만
    updateCourseUI() {
        if (this.btnReroll) this.btnReroll.hidden = !window.levelManager.course;
    }

    showCourseNote(text) {
        if (!this.courseNote) return;
        clearTimeout(this.courseNoteTimer);
        this.courseNote.textContent = text || '';
        if (text) this.courseNoteTimer = setTimeout(() => { this.courseNote.textContent = ''; }, 6000);
    }

    // 코스 바꾸기: '' = 기본 코스(로그인 학년의 시작 단계부터), '5-1' = 그 학기 코스를 새로 뽑아 1단계부터
    switchCourse(key) {
        const mgr = window.levelManager;
        const course = mgr.setCourse(key);
        this.saveCourse(course);
        if (this.courseSelect) this.courseSelect.value = course;
        this.updateCourseUI();
        this.loadMissionListUI();
        const first = course ? mgr.playList()[0] : this.startingMission();
        if (first) this.startMission(first.id);
        return course;
    }

    // 포털이 넘긴 학생 ID(?nick=5-1-07) → { student, grade, cls, num } | null
    readStudent() {
        const rec = window.FunEngRecords;
        if (!rec) return null;
        let nick = '';
        try { nick = new URLSearchParams(window.location.search).get('nick') || ''; } catch (e) { nick = ''; }
        return rec.parseStudent(nick) || null;
    }

    // spec.md 17.4: 5·6학년은 첫 'g56-' 단계(31단계)에서 시작한다. 선생님이 5·6학년 단계를 모두 지웠거나
    // 선생님 코스만 있으면 첫 단계. 단계 고르기 상자로 어느 단계든 고를 수 있다
    startingMission() {
        const mgr = window.levelManager;
        const missions = mgr.getAllMissions();
        if (this.studentGrade === 5 || this.studentGrade === 6) {
            const g56 = missions.find(m => mgr.groupOf(m) === 'g56');
            if (g56) return g56;
        }
        return missions[0];
    }

    // 미션 한 판이 끝났을 때(성공·시간 초과) 기록 한 줄. 같은 판은 한 번만 보낸다
    sendRecord(cleared, score, moves) {
        const rec = window.FunEngRecords;
        if (!rec || !this.studentId || this.recordSent || !this.board) return;
        this.recordSent = true;
        const mission = this.board.mission || {};
        // 학기 코스: sem = 학기, level = 코스 안 순서(1~10). 기본 코스: sem '' , level = 목록 순서(예전 그대로)
        const course = this.missionCourse || '';
        let level = this.missionLevel;
        if (!course) {
            const missions = window.levelManager.getAllMissions();
            level = missions.findIndex(m => m.id === this.currentMissionId) + 1;
        }
        const seconds = this.initialTime > 0
            ? this.initialTime - Math.max(0, this.timeLeft)
            : Math.round((Date.now() - this.missionStartedAt) / 1000);
        rec.send({
            student: this.studentId,
            game: 'jewel',
            sem: course,
            level: level,
            mission: String(this.currentMissionId || ''),
            words: (mission.words || []).join('&'),
            score: score,
            cleared: cleared,
            seconds: seconds,
            moves: moves
        });
    }

    loadMissionListUI() {
        if (!this.missionSelector) return;
        this.missionSelector.innerHTML = '';
        const mgr = window.levelManager;
        // 학기 코스: 그 코스 단계만 한 묶음으로
        if (mgr.course) {
            const optgroup = document.createElement('optgroup');
            optgroup.label = `${mgr.course} 학기 코스 (1~${mgr.playList().length})`;
            mgr.playList().forEach(m => optgroup.appendChild(this.missionOption(m)));
            this.missionSelector.appendChild(optgroup);
            if (this.currentMissionId) this.missionSelector.value = this.currentMissionId;
            return;
        }
        const missions = mgr.getAllMissions();

        // 학년 묶음으로 나눠 보여 준다 (spec.md 17.4). 단계가 없는 묶음은 빼므로, 선생님 코스만 있으면 그 묶음 하나만 보인다
        const groups = [
            { key: 'g34', label: '3·4학년 (1~30)', items: [] },
            { key: 'g56', label: '5·6학년 (31~50)', items: [] },
            { key: 'custom', label: '선생님 코스', items: [] }
        ];
        missions.forEach(m => {
            const group = groups.find(g => g.key === mgr.groupOf(m)) || groups[2];
            group.items.push(m);
        });

        groups.filter(g => g.items.length > 0).forEach(g => {
            const optgroup = document.createElement('optgroup');
            optgroup.label = g.label;
            g.items.forEach(m => optgroup.appendChild(this.missionOption(m)));
            this.missionSelector.appendChild(optgroup);
        });

        if (this.currentMissionId) {
            this.missionSelector.value = this.currentMissionId;
        }
    }

    // 단계 고르기 상자의 한 줄
    missionOption(m) {
        const opt = document.createElement('option');
        opt.value = m.id;
        const diffSymbol = m.difficulty === 'easy' ? '🟢' : m.difficulty === 'medium' ? '🟡' : m.difficulty === 'expert' ? '🟣' : '🔴';
        const timeInfo = m.timeLimit ? ` [${m.timeLimit}초]` : ' [무제한]';
        opt.textContent = `${diffSymbol} ${m.name} (${m.words.join(', ')})${timeInfo}`;
        return opt;
    }

    bindEvents() {
        // 코스 상자·다른 단어로
        if (this.courseSelect) {
            this.courseSelect.addEventListener('change', (e) => {
                const course = this.switchCourse(e.target.value);
                this.showCourseNote(course ? `${course} 학기 단어로 10단계를 만들었어요.` : '');
            });
        }
        if (this.btnReroll) {
            this.btnReroll.addEventListener('click', () => {
                const mgr = window.levelManager;
                if (!mgr.course) return;
                const course = this.switchCourse(mgr.course);
                this.showCourseNote(course ? '새 단어로 코스를 다시 만들었어요.' : '');
            });
        }

        if (this.missionSelector) {
            this.missionSelector.addEventListener('change', (e) => {
                this.startMission(e.target.value);
            });
        }

        // 재시작 버튼
        const btnRestart = document.getElementById('btn-restart');
        if (btnRestart) {
            btnRestart.addEventListener('click', () => {
                if (this.currentMissionId) {
                    this.startMission(this.currentMissionId);
                }
            });
        }

        // 힌트 버튼
        const btnHint = document.getElementById('btn-hint');
        if (btnHint) {
            btnHint.addEventListener('click', () => {
                this.showHint();
            });
        }

        // 사운드 토글
        const btnSound = document.getElementById('btn-sound-toggle');
        if (btnSound) {
            btnSound.addEventListener('click', () => {
                window.soundEngine.soundEnabled = !window.soundEngine.soundEnabled;
                btnSound.textContent = window.soundEngine.soundEnabled ? '🔊 효과음 ON' : '🔇 효과음 OFF';
                btnSound.classList.toggle('off', !window.soundEngine.soundEnabled);
            });
        }

        // 발음 토글
        const btnSpeech = document.getElementById('btn-speech-toggle');
        if (btnSpeech) {
            btnSpeech.addEventListener('click', () => {
                window.soundEngine.speechEnabled = !window.soundEngine.speechEnabled;
                btnSpeech.textContent = window.soundEngine.speechEnabled ? '🗣️ 발음 ON' : '🤐 발음 OFF';
                btnSpeech.classList.toggle('off', !window.soundEngine.speechEnabled);
            });
        }

        // 자유 스왑 모드 토글
        const chkFreeSwap = document.getElementById('chk-free-swap');
        if (chkFreeSwap) {
            chkFreeSwap.addEventListener('change', (e) => {
                this.freeSwapMode = e.target.checked;
                if (this.board) {
                    this.board.freeSwapMode = this.freeSwapMode;
                }
            });
        }

        // 승리 모달 버튼
        const btnNextLevel = document.getElementById('btn-next-level');
        if (btnNextLevel) {
            btnNextLevel.addEventListener('click', () => {
                this.winModal.classList.remove('active');
                this.goToNextMission();
            });
        }

        const btnPlayAgain = document.getElementById('btn-play-again');
        if (btnPlayAgain) {
            btnPlayAgain.addEventListener('click', () => {
                this.winModal.classList.remove('active');
                this.startMission(this.currentMissionId);
            });
        }

        const btnHearWord = document.getElementById('btn-hear-word');
        if (btnHearWord) {
            btnHearWord.addEventListener('click', () => {
                if (this.board && this.board.mission) {
                    this.board.mission.words.forEach(w => window.soundEngine.speakWord(w));
                }
            });
        }

        // 타임오버 모달 버튼
        const btnRetryTimeover = document.getElementById('btn-retry-timeover');
        if (btnRetryTimeover) {
            btnRetryTimeover.addEventListener('click', () => {
                this.timeOverModal.classList.remove('active');
                this.startMission(this.currentMissionId);
            });
        }

        // 와일드카드 모달 직접 입력 제출 버튼
        if (this.btnWildcardSubmit) {
            this.btnWildcardSubmit.addEventListener('click', () => {
                const char = (this.wildcardCustomInput ? this.wildcardCustomInput.value : '').trim().toUpperCase();
                if (char && /^[A-Z]$/.test(char)) {
                    this.finishWildcardPrompt(char);
                } else {
                    alert('알파벳 한 글자(A~Z)를 입력해주세요!');
                }
            });
        }

        // 와일드카드 직접 입력란 엔터 키 지원
        if (this.wildcardCustomInput) {
            this.wildcardCustomInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    if (this.btnWildcardSubmit) {
                        this.btnWildcardSubmit.click();
                    }
                }
            });
        }
    }

    startMission(missionId) {
        const mgr = window.levelManager;
        // 학기 코스를 하는 중에 기본 코스의 단계를 열면(선생님 창의 플레이·기본 세팅 복원·불러오기 등) 기본 코스로 돌아간다
        if (mgr.course && !mgr.playList().some(m => m.id === missionId) && mgr.getAllMissions().some(m => m.id === missionId)) {
            mgr.setCourse('');
            this.saveCourse('');
            if (this.courseSelect) this.courseSelect.value = '';
            this.updateCourseUI();
            this.loadMissionListUI();
        }
        this.stopTimer();
        this.currentMissionId = missionId;
        if (this.missionSelector) {
            this.missionSelector.value = missionId;
        }

        // 기본 코스에서는 getMission과 같다(없는 id면 첫 단계)
        const mission = mgr.playMission(missionId);
        if (!mission) return;
        this.missionCourse = mgr.course;
        this.missionLevel = mgr.playList().indexOf(mission) + 1;
        if (mgr.course && mission.id !== missionId) {
            this.currentMissionId = mission.id;
            if (this.missionSelector) this.missionSelector.value = mission.id;
        }

        // 헤더 정보 업데이트
        if (this.missionTitle) this.missionTitle.textContent = mission.name;
        if (this.missionDesc) this.missionDesc.textContent = mission.description || '';

        this.missionStartedAt = Date.now();
        this.recordSent = false;

        // 타이머 초기화 (기본 60초 또는 미션 설정값)
        this.initialTime = (typeof mission.timeLimit !== 'undefined') ? mission.timeLimit : 60;
        this.timeLeft = this.initialTime;
        this.updateTimerDisplay();
        this.startTimer();

        // 게임 보드 생성 (4자 이상 시 마법 힌트 보석 프롬프트 핸들러 연결)
        this.board = new window.GameBoard(mission, {
            freeSwapMode: this.freeSwapMode,
            onPromptWildcard: (tile) => this.showWildcardPrompt(tile),
            onStateChange: (event, data) => this.handleBoardStateChange(event, data),
            onWordCompleted: (word) => this.handleWordCompleted(word),
            onMissionCompleted: (result) => this.handleMissionCompleted(result)
        });

        this.renderTargetWordUI();
        this.renderGrid();
        this.updateStats();

        // 시작 단어 발음 들려주기
        setTimeout(() => {
            window.soundEngine.speakWord(this.board.targetWord);
        }, 400);

        this.resetHintTimer();
    }

    // --- 타이머 기능 ---
    startTimer() {
        this.stopTimer();
        if (this.initialTime <= 0) {
            if (this.timerText) this.timerText.textContent = '무제한';
            if (this.timerBar) this.timerBar.style.width = '100%';
            return;
        }

        this.timerInterval = setInterval(() => {
            // 애니메이션 중이거나 힌트 보석 모달 열려있을 때는 시간 일시 정지 배려
            if (!this.board || this.board.isProcessing || this.isWildcardModalOpen) return;

            this.timeLeft--;
            this.updateTimerDisplay();

            // 10초 이하 경고음
            if (this.timeLeft <= 10 && this.timeLeft > 0) {
                window.soundEngine.playTick();
            }

            if (this.timeLeft <= 0) {
                this.stopTimer();
                this.handleTimeOver();
            }
        }, 1000);
    }

    // --- 마법의 힌트 보석 (와일드카드) 변신 팝업 UI 제어 ---
    showWildcardPrompt(tile) {
        return new Promise((resolve) => {
            this.wildcardResolve = resolve;
            this.isWildcardModalOpen = true;

            if (this.wildcardModal) {
                this.wildcardModal.classList.add('active');
            }

            if (this.wildcardCustomInput) {
                this.wildcardCustomInput.value = '';
                setTimeout(() => this.wildcardCustomInput.focus(), 120);
            }

            // 추천 글자 버튼 목록 구성: 현재 목표 단어 철자들 및 미션 내 모든 단어 철자들
            if (this.wildcardQuickLetters && this.board) {
                this.wildcardQuickLetters.innerHTML = '';

                const currentTargetLetters = this.board.targetWord.split('');
                const extraLetters = [];
                this.board.allWords.forEach(w => {
                    for (let c of w) {
                        if (!currentTargetLetters.includes(c) && !extraLetters.includes(c)) {
                            extraLetters.push(c);
                        }
                    }
                });

                const allSuggested = [...currentTargetLetters, ...extraLetters];
                allSuggested.forEach(char => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'wildcard-letter-btn';
                    const style = window.getGemStyle(char);
                    btn.style.background = style.bg;
                    btn.style.borderColor = style.border;
                    btn.style.boxShadow = `0 4px 0 ${style.border}`;
                    btn.textContent = char;

                    btn.addEventListener('click', () => {
                        this.finishWildcardPrompt(char);
                    });

                    this.wildcardQuickLetters.appendChild(btn);
                });
            }
        });
    }

    finishWildcardPrompt(char) {
        const cleanChar = (char || '').trim().toUpperCase();
        if (!cleanChar || !/^[A-Z]$/.test(cleanChar)) return;

        if (this.wildcardModal) {
            this.wildcardModal.classList.remove('active');
        }
        this.isWildcardModalOpen = false;

        if (this.wildcardResolve) {
            const resolveFn = this.wildcardResolve;
            this.wildcardResolve = null;
            resolveFn(cleanChar);
        }
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    updateTimerDisplay() {
        if (!this.timerText) return;
        if (this.initialTime <= 0) {
            this.timerText.textContent = '무제한 ♾️';
            if (this.timerBar) this.timerBar.style.width = '100%';
            return;
        }

        const mins = Math.floor(this.timeLeft / 60);
        const secs = this.timeLeft % 60;
        this.timerText.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

        const pct = Math.max(0, Math.min(100, (this.timeLeft / this.initialTime) * 100));
        if (this.timerBar) {
            this.timerBar.style.width = `${pct}%`;
            if (pct <= 25) {
                this.timerBar.className = 'timer-bar-fill danger';
            } else if (pct <= 50) {
                this.timerBar.className = 'timer-bar-fill warning';
            } else {
                this.timerBar.className = 'timer-bar-fill normal';
            }
        }
    }

    handleTimeOver() {
        if (this.board) this.sendRecord(false, this.board.score, this.board.moveCount);
        window.soundEngine.playGameOver();
        if (this.timeOverModal) {
            this.timeOverModal.classList.add('active');
        }
    }

    // --- 타겟 단어 트래커 UI ---
    renderTargetWordUI() {
        if (!this.targetWordContainer || !this.board) return;
        this.targetWordContainer.innerHTML = '';

        const mission = this.board.mission;
        const currentTarget = this.board.targetWord;

        mission.words.forEach(w => {
            const wordBox = document.createElement('div');
            const isDone = this.board.completedWords.includes(w);
            const isCurrent = (w === currentTarget) && !isDone;

            wordBox.className = `target-word-box ${isDone ? 'completed' : ''} ${isCurrent ? 'active-target' : ''}`;

            const meaning = (mission.meanings && mission.meanings[w]) ? mission.meanings[w] : '';

            let letterBoxesHtml = '';
            for (let char of w) {
                const style = window.getGemStyle(char);
                letterBoxesHtml += `
                    <div class="target-letter-gem" style="background: ${style.bg}; border-color: ${style.border};">
                        ${char}
                    </div>
                `;
            }

            wordBox.innerHTML = `
                <div class="target-word-letters">
                    ${letterBoxesHtml}
                </div>
                <div class="target-word-meta">
                    <span class="word-text">${w}</span>
                    <span class="word-meaning">${meaning}</span>
                    ${isDone ? '<span class="status-check">✅ 완성!</span>' : isCurrent ? '<span class="status-target">🎯 목표</span>' : '<span class="status-wait">대기</span>'}
                </div>
            `;

            wordBox.addEventListener('click', () => {
                window.soundEngine.speakWord(w);
            });

            this.targetWordContainer.appendChild(wordBox);
        });
    }

    renderGrid() {
        if (!this.boardContainer || !this.board) return;

        const size = this.board.size;
        this.boardContainer.innerHTML = '';
        this.boardContainer.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
        this.boardContainer.style.gridTemplateRows = `repeat(${size}, 1fr)`;

        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                const tile = this.board.grid[r][c];
                const tileEl = document.createElement('div');
                tileEl.className = 'gem-tile';
                tileEl.id = `tile-el-${r}-${c}`;
                tileEl.dataset.row = r;
                tileEl.dataset.col = c;

                this.updateTileElement(tileEl, tile);

                // 마우스 드래그 및 터치 스와이프
                let startX = 0;
                let startY = 0;
                let isDragging = false;

                tileEl.addEventListener('mousedown', (e) => {
                    startX = e.clientX;
                    startY = e.clientY;
                    isDragging = true;
                });

                tileEl.addEventListener('mouseup', (e) => {
                    if (!isDragging) return;
                    isDragging = false;
                    const diffX = e.clientX - startX;
                    const diffY = e.clientY - startY;
                    const threshold = 25;

                    if (Math.abs(diffX) > threshold || Math.abs(diffY) > threshold) {
                        this.clearHints();
                        let targetR = r;
                        let targetC = c;
                        if (Math.abs(diffX) > Math.abs(diffY)) {
                            targetC += diffX > 0 ? 1 : -1;
                        } else {
                            targetR += diffY > 0 ? 1 : -1;
                        }
                        if (targetR >= 0 && targetR < this.board.size && targetC >= 0 && targetC < this.board.size) {
                            this.board.selectedTile = this.board.grid[r][c];
                            this.board.handleTileClick(targetR, targetC);
                            return;
                        }
                    }

                    this.clearHints();
                    this.board.handleTileClick(r, c);
                });

                tileEl.addEventListener('touchstart', (e) => {
                    const touch = e.touches[0];
                    startX = touch.clientX;
                    startY = touch.clientY;
                }, { passive: true });

                tileEl.addEventListener('touchend', (e) => {
                    const touch = e.changedTouches[0];
                    const diffX = touch.clientX - startX;
                    const diffY = touch.clientY - startY;
                    const threshold = 25;

                    if (Math.abs(diffX) > threshold || Math.abs(diffY) > threshold) {
                        this.clearHints();
                        let targetR = r;
                        let targetC = c;
                        if (Math.abs(diffX) > Math.abs(diffY)) {
                            targetC += diffX > 0 ? 1 : -1;
                        } else {
                            targetR += diffY > 0 ? 1 : -1;
                        }
                        if (targetR >= 0 && targetR < this.board.size && targetC >= 0 && targetC < this.board.size) {
                            this.board.selectedTile = this.board.grid[r][c];
                            this.board.handleTileClick(targetR, targetC);
                            return;
                        }
                    }

                    this.clearHints();
                    this.board.handleTileClick(r, c);
                });

                this.boardContainer.appendChild(tileEl);
            }
        }
    }

    updateTileElement(el, tile) {
        if (!tile || !tile.letter) {
            el.className = 'gem-tile empty';
            el.style.background = 'transparent';
            el.style.borderColor = 'transparent';
            el.style.boxShadow = 'none';
            el.innerHTML = '';
            return;
        }

        // 마법의 힌트 보석 (와일드카드 Joker Gem: ?)
        if (tile.letter === '?' || tile.isWildcard) {
            const style = window.getGemStyle('?');
            el.className = 'gem-tile wildcard-gem';
            el.style.background = style.bg;
            el.style.borderColor = style.border;
            el.style.boxShadow = `0 5px 0 ${style.border}, 0 0 16px ${style.shadow}`;
            el.innerHTML = `
                <span class="gem-shine"></span>
                <span class="gem-letter wildcard-pulse">?</span>
            `;

            if (this.board.selectedTile && this.board.selectedTile.row === tile.row && this.board.selectedTile.col === tile.col) {
                el.classList.add('selected');
            }
            if (tile.matched) {
                el.classList.add('pop-match');
            }
            return;
        }

        const targetWord = (this.board && this.board.targetWord) ? this.board.targetWord : '';
        const isTargetLetter = targetWord.includes(tile.letter);

        const style = window.getGemStyle(tile.letter);
        el.className = 'gem-tile';
        el.style.background = style.bg;
        el.style.borderColor = style.border;
        el.style.boxShadow = `0 5px 0 ${style.border}, 0 8px 14px ${style.shadow}`;

        if (isTargetLetter) {
            el.classList.add('target-word-gem');
        } else {
            // 목표 단어가 아닌 방해 더미 글자는 살짝 톤다운하여 시각적 혼란 방지
            el.classList.add('dummy-gem');
        }

        el.innerHTML = `
            <span class="gem-shine"></span>
            <span class="gem-letter">${tile.letter}</span>
        `;

        if (this.board.selectedTile && this.board.selectedTile.row === tile.row && this.board.selectedTile.col === tile.col) {
            el.classList.add('selected');
        }

        if (tile.matched) {
            el.classList.add('pop-match');
        }

        if (tile.isWordPart) {
            el.classList.add('word-sparkle');
        }
    }

    syncAllTiles() {
        if (!this.board) return;
        const size = this.board.size;
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                const el = document.getElementById(`tile-el-${r}-${c}`);
                if (el) {
                    el.style.transform = '';
                    el.style.transition = '';
                    el.style.zIndex = '';
                    this.updateTileElement(el, this.board.grid[r][c]);
                }
            }
        }
        this.updateStats();
    }

    updateStats() {
        if (this.scoreDisplay && this.board) this.scoreDisplay.textContent = this.board.score;
        if (this.movesDisplay && this.board) this.movesDisplay.textContent = this.board.moveCount;
    }

    // --- 스왑 슬라이딩 애니메이션 및 상태 핸들러 ---
    handleBoardStateChange(event, data) {
        this.resetHintTimer();

        if (event === 'tile_selected') {
            const el = document.getElementById(`tile-el-${data.tile.row}-${data.tile.col}`);
            if (el) el.classList.add('selected');
        } else if (event === 'tile_deselected') {
            document.querySelectorAll('.gem-tile.selected').forEach(el => el.classList.remove('selected'));
        } else if (event === 'tile_transformed') {
            // 마법의 힌트 보석이 새로운 알파벳으로 변신했을 때 빛나는 연출!
            this.syncAllTiles();
            const el = document.getElementById(`tile-el-${data.tile.row}-${data.tile.col}`);
            if (el) {
                el.classList.add('transform-sparkle');
                setTimeout(() => el.classList.remove('transform-sparkle'), 650);
            }
        } else if (event === 'swap_anim_start') {
            // 보석 2개가 서로 부드럽게 위치를 바꾸는 물리적 슬라이딩 애니메이션 실행!
            this.animateSwap(data.tileA, data.tileB, false);
        } else if (event === 'swap_anim_rollback') {
            // 무효 이동 시 다시 제자리로 돌아오는 모션
            this.animateSwapRollback(data.tileA, data.tileB);
        } else if (event === 'swap_anim_confirm' || event === 'swap_anim_end' || event === 'board_refilled') {
            this.syncAllTiles();
        } else if (event === 'tiles_matched') {
            this.syncAllTiles();
            // 매칭된 위치에 플로팅 점수 표시
            if (data.matches && data.matches.length > 0) {
                const centerTile = data.matches[Math.floor(data.matches.length / 2)];
                const comboText = data.combo > 1 ? `COMBO x${data.combo}! ` : '';
                this.showFloatingScore(centerTile.row, centerTile.col, `+${data.gainedScore} ${comboText}`, data.combo > 1);
            }
        } else if (event === 'word_formed') {
            this.renderTargetWordUI();
            this.highlightCompletedWordOnBoard(data);
        } else if (event === 'next_word_ready') {
            this.renderTargetWordUI();
            this.syncAllTiles();
            setTimeout(() => {
                window.soundEngine.speakWord(data.word);
            }, 600);
        }
    }

    // 완성된 단어의 정확한 위치를 보드 위에서 눈에 띄게 보여주고, 철자 및 단어를 순차적으로 낭독
    highlightCompletedWordOnBoard(data) {
        const { word, tiles, wordScore } = data;
        const gridEl = this.boardContainer;
        if (!gridEl || !tiles || tiles.length === 0) return;

        // 1. 보드 전체에 스포트라이트 활성화 (다른 타일 딤 처리)
        gridEl.classList.add('word-spotlight-active');

        // 2. 완성된 타일 요소들 수집 및 골든 포커스 부여
        const tileElements = tiles.map(t => document.getElementById(`tile-el-${t.row}-${t.col}`)).filter(Boolean);
        tileElements.forEach(el => {
            el.classList.add('word-focus-tile');
        });

        // 3. 음성 낭독 (철자 하나씩 읽으며 통통 튀고 -> 전체 단어 낭독)
        window.soundEngine.spellAndReadWord(word, (index, char) => {
            if (tileElements[index]) {
                const el = tileElements[index];
                el.classList.remove('spelling-bounce');
                void el.offsetWidth; // 트리거 리플로우
                el.classList.add('spelling-bounce');
            }
        });

        // 4. 플로팅 보너스 점수 표시
        const midTile = tiles[Math.floor(tiles.length / 2)];
        this.showFloatingScore(midTile.row, midTile.col, `+${wordScore} 🌟 WORD COMPLETE!`, true);

        // 5. 전체 단어 축하 배너 출력 (전체 낭독 시점에 맞춤)
        setTimeout(() => {
            this.showWordBanner(word, wordScore);
        }, word.length * 480);

        // 6. 감상이 끝난 후 스포트라이트 정리
        const cleanupDuration = word.length * 480 + 1500;
        setTimeout(() => {
            gridEl.classList.remove('word-spotlight-active');
            tileElements.forEach(el => {
                el.classList.remove('word-focus-tile');
                el.classList.remove('spelling-bounce');
            });
        }, cleanupDuration);
    }

    // 두 타일의 실제 물리적 위치를 교차시키는 슬라이딩 애니메이션
    animateSwap(tileA, tileB, isRollback = false) {
        const elA = document.getElementById(`tile-el-${tileA.row}-${tileA.col}`);
        const elB = document.getElementById(`tile-el-${tileB.row}-${tileB.col}`);
        if (!elA || !elB) return;

        const rectA = elA.getBoundingClientRect();
        const rectB = elB.getBoundingClientRect();
        const deltaX = rectB.left - rectA.left;
        const deltaY = rectB.top - rectA.top;

        elA.style.zIndex = '15';
        elB.style.zIndex = '15';
        elA.style.transition = 'transform 0.24s cubic-bezier(0.25, 1, 0.5, 1)';
        elB.style.transition = 'transform 0.24s cubic-bezier(0.25, 1, 0.5, 1)';

        elA.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
        elB.style.transform = `translate(${-deltaX}px, ${-deltaY}px)`;
    }

    animateSwapRollback(tileA, tileB) {
        const elA = document.getElementById(`tile-el-${tileA.row}-${tileA.col}`);
        const elB = document.getElementById(`tile-el-${tileB.row}-${tileB.col}`);
        if (!elA || !elB) return;

        elA.style.transition = 'transform 0.2s ease-out';
        elB.style.transition = 'transform 0.2s ease-out';
        elA.style.transform = 'translate(0px, 0px)';
        elB.style.transform = 'translate(0px, 0px)';
    }

    // 보석 파괴 시 위로 떠오르는 획득 점수 텍스트 팝업
    showFloatingScore(row, col, text, isGold = false) {
        const tileEl = document.getElementById(`tile-el-${row}-${col}`);
        if (!tileEl) return;

        const rect = tileEl.getBoundingClientRect();
        const floatEl = document.createElement('div');
        floatEl.className = `floating-score ${isGold ? 'gold' : ''}`;
        floatEl.textContent = text;
        floatEl.style.left = `${rect.left + rect.width / 2}px`;
        floatEl.style.top = `${rect.top}px`;

        document.body.appendChild(floatEl);

        setTimeout(() => {
            floatEl.remove();
        }, 900);
    }

    showWordBanner(word, bonusScore = 0) {
        const banner = document.createElement('div');
        banner.className = 'word-celebration-banner';
        const meaning = (this.board.mission.meanings && this.board.mission.meanings[word]) ? this.board.mission.meanings[word] : '';
        banner.innerHTML = `
            <div class="banner-content">
                <div class="banner-title">✨ 단어 완성! ✨</div>
                <div class="banner-word">${word}</div>
                <div class="banner-sub">${meaning}</div>
                ${bonusScore > 0 ? `<div class="banner-score">+${bonusScore} BONUS!</div>` : ''}
            </div>
        `;
        document.body.appendChild(banner);

        setTimeout(() => {
            banner.classList.add('fade-out');
            setTimeout(() => banner.remove(), 400);
        }, 1400);
    }

    handleWordCompleted(word) {
        this.renderTargetWordUI();
    }

    // 미션 클리어: 빠른 클리어 시간 보너스 계산 및 승리 팝업
    handleMissionCompleted(result) {
        this.stopTimer();
        clearTimeout(this.hintTimeout);

        // 빠른 시간 해결 보너스 계산! (남은 초당 25점 추가)
        const timeBonus = (this.initialTime > 0) ? Math.max(0, this.timeLeft * 25) : 0;
        const totalFinalScore = result.score + timeBonus;
        this.sendRecord(true, totalFinalScore, result.moves);

        const winTitle = document.getElementById('win-title');
        const winWordList = document.getElementById('win-words-summary');
        const winScore = document.getElementById('win-score');
        const winMoves = document.getElementById('win-moves');
        const winTimeBonus = document.getElementById('win-time-bonus');

        if (winTitle) winTitle.textContent = `🎉 ${result.mission.name} 클리어!`;
        // 학기 코스 마지막 단계: "새 코스" 안내(다음 단추를 누르면 새 단어로 코스를 다시 만든다)
        const courseDone = !!this.missionCourse && this.missionLevel >= window.levelManager.playList().length;
        const winSub = this.winModal ? this.winModal.querySelector('.win-modal-subtitle') : null;
        if (winSub) {
            if (this.winSubText == null) this.winSubText = winSub.textContent;
            winSub.textContent = courseDone ? `${this.missionCourse} 학기 코스를 모두 깼어요! 새 코스로 새 단어를 만나요.` : this.winSubText;
        }
        const btnNext = document.getElementById('btn-next-level');
        if (btnNext) {
            if (this.nextText == null) this.nextText = btnNext.textContent;
            btnNext.textContent = courseDone ? '새 코스 🔁' : this.nextText;
        }
        if (winScore) winScore.textContent = totalFinalScore.toLocaleString();
        if (winMoves) winMoves.textContent = result.moves;
        if (winTimeBonus) {
            winTimeBonus.textContent = timeBonus > 0 ? `+${timeBonus.toLocaleString()}점 (${this.timeLeft}초 남음 x 25점)` : '없음';
        }

        if (winWordList) {
            winWordList.innerHTML = '';
            result.mission.words.forEach(w => {
                const meaning = (result.mission.meanings && result.mission.meanings[w]) || '';
                const item = document.createElement('div');
                item.className = 'win-word-card';
                item.innerHTML = `<strong>${w}</strong> <span>${meaning}</span> <button class="btn-speaker" onclick="window.soundEngine.speakWord('${w}')">🔊</button>`;
                winWordList.appendChild(item);
            });
        }

        setTimeout(() => {
            this.winModal.classList.add('active');
        }, 800);
    }

    goToNextMission() {
        const mgr = window.levelManager;
        if (mgr.course) {
            const list = mgr.playList();
            const idx = list.findIndex(m => m.id === this.currentMissionId);
            if (idx !== -1 && idx + 1 < list.length) {
                this.startMission(list[idx + 1].id);
                return;
            }
            // 학기 코스 10단계를 다 깼으면 새 단어로 코스를 다시 만든다
            const done = mgr.course;
            this.switchCourse(done);
            this.showCourseNote(`🎉 ${done} 학기 코스 완료! 새 단어로 코스를 다시 만들었어요.`);
            return;
        }
        const missions = mgr.getAllMissions();
        const currentIdx = missions.findIndex(m => m.id === this.currentMissionId);
        if (currentIdx !== -1 && currentIdx + 1 < missions.length) {
            this.startMission(missions[currentIdx + 1].id);
        } else {
            this.startMission(missions[0].id);
        }
    }

    showHint() {
        if (!this.board || this.board.isProcessing) return;
        this.clearHints();

        const hint = this.board.findHint();
        if (hint) {
            const elA = document.getElementById(`tile-el-${hint.tileA.row}-${hint.tileA.col}`);
            const elB = document.getElementById(`tile-el-${hint.tileB.row}-${hint.tileB.col}`);

            if (elA) elA.classList.add('hint-pulse');
            if (elB) elB.classList.add('hint-pulse');

            const hintTip = document.getElementById('hint-tooltip');
            if (hintTip) {
                hintTip.textContent = hint.message;
                hintTip.classList.add('active');
                setTimeout(() => hintTip.classList.remove('active'), 3500);
            }
        } else {
            alert('현재 바로 매칭할 수 있는 블록이 없습니다. 다른 블록을 움직여보세요!');
        }
    }

    clearHints() {
        document.querySelectorAll('.hint-pulse').forEach(el => el.classList.remove('hint-pulse'));
        const hintTip = document.getElementById('hint-tooltip');
        if (hintTip) hintTip.classList.remove('active');
    }

    resetHintTimer() {
        clearTimeout(this.hintTimeout);
        this.hintTimeout = setTimeout(() => {
            if (this.board && !this.board.isProcessing) {
                const hint = this.board.findHint();
                if (hint) {
                    const elA = document.getElementById(`tile-el-${hint.tileA.row}-${hint.tileA.col}`);
                    const elB = document.getElementById(`tile-el-${hint.tileB.row}-${hint.tileB.col}`);
                    if (elA) elA.classList.add('hint-pulse');
                    if (elB) elB.classList.add('hint-pulse');
                }
            }
        }, 7000);
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.gameApp = new GameApp();
    window.teacherApp = new window.TeacherManager();
});
