// 音频管理器

class AudioManager {
    constructor() {
        this.sounds = {};
        this.bgMusic = null;
        this.currentBgMusicIndex = 0;
        this.bgMusicEnabled = true;
        this.soundEnabled = true;
        this.bgMusicVolume = 0.3;
        this.soundVolume = 0.6;
        this.bgMusicList = [];
        this.isInitialized = false;
    }

    // 初始化音频
    async init() {
        if (this.isInitialized) return;

        // 使用Web Audio API生成音效
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();

        // 预生成所有音效
        this.generateSoundEffects();

        // 生成背景音乐
        this.generateBackgroundMusic();

        this.isInitialized = true;
    }

    // 生成音效
    generateSoundEffects() {
        // 发牌声
        this.sounds.deal = () => this.playTone(800, 0.05, 'square');

        // 出牌声
        this.sounds.play = () => this.playTone(600, 0.1, 'triangle');

        // 叫地主声
        this.sounds.callLandlord = () => this.playChord([400, 500, 600], 0.3);

        // 抢地主声
        this.sounds.grabLandlord = () => this.playChord([500, 600, 700], 0.3);

        // 不叫/不抢
        this.sounds.pass = () => this.playTone(300, 0.2, 'sine');

        // 单牌
        this.sounds.single = () => this.playTone(500, 0.1, 'triangle');

        // 对子
        this.sounds.pair = () => this.playChord([500, 600], 0.15);

        // 三张
        this.sounds.triple = () => this.playChord([500, 600, 700], 0.15);

        // 顺子
        this.sounds.straight = () => this.playArpeggio([400, 500, 600, 700, 800], 0.08);

        // 连对
        this.sounds.pairStraight = () => this.playArpeggio([400, 450, 500, 550, 600, 650], 0.06);

        // 三带一
        this.sounds.tripleOne = () => this.playChord([500, 600, 700, 400], 0.2);

        // 四带二
        this.sounds.fourTwo = () => this.playChord([400, 500, 600, 700, 350, 450], 0.25);

        // 炸弹
        this.sounds.bomb = () => {
            this.playExplosion();
        };

        // 王炸
        this.sounds.rocket = () => {
            this.playRocketSound();
        };

        // 胜利
        this.sounds.win = () => this.playVictoryFanfare();

        // 失败
        this.sounds.lose = () => this.playDefeatSound();

        // 春天
        this.sounds.spring = () => this.playSpringSound();

        // 要不起
        this.sounds.cantPlay = () => this.playTone(250, 0.15, 'sine');
    }

    // 播放单音
    playTone(frequency, duration, type = 'sine') {
        if (!this.soundEnabled || !this.audioContext) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.frequency.value = frequency;
        oscillator.type = type;

        gainNode.gain.setValueAtTime(this.soundVolume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    }

    // 播放和弦
    playChord(frequencies, duration) {
        if (!this.soundEnabled || !this.audioContext) return;

        frequencies.forEach(freq => {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            oscillator.frequency.value = freq;
            oscillator.type = 'triangle';

            gainNode.gain.setValueAtTime(this.soundVolume * 0.5, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + duration);
        });
    }

    // 播放琶音
    playArpeggio(frequencies, noteGap) {
        if (!this.soundEnabled || !this.audioContext) return;

        frequencies.forEach((freq, index) => {
            setTimeout(() => {
                this.playTone(freq, 0.1, 'triangle');
            }, index * noteGap * 1000);
        });
    }

    // 爆炸音效（炸弹）
    playExplosion() {
        if (!this.soundEnabled || !this.audioContext) return;

        const duration = 0.5;
        const bufferSize = this.audioContext.sampleRate * duration;
        const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.1));
        }

        const source = this.audioContext.createBufferSource();
        const gainNode = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();

        filter.type = 'lowpass';
        filter.frequency.value = 500;

        source.buffer = buffer;
        source.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        gainNode.gain.setValueAtTime(this.soundVolume, this.audioContext.currentTime);

        source.start();
    }

    // 王炸音效
    playRocketSound() {
        if (!this.soundEnabled || !this.audioContext) return;

        // 上升音效
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.frequency.setValueAtTime(200, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(1000, this.audioContext.currentTime + 0.3);

        gainNode.gain.setValueAtTime(this.soundVolume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.5);

        // 爆炸
        setTimeout(() => this.playExplosion(), 300);
    }

    // 胜利音效
    playVictoryFanfare() {
        if (!this.soundEnabled) return;

        const notes = [523, 659, 784, 1047, 784, 1047];
        notes.forEach((freq, i) => {
            setTimeout(() => this.playTone(freq, 0.2, 'triangle'), i * 150);
        });
    }

    // 失败音效
    playDefeatSound() {
        if (!this.soundEnabled) return;

        const notes = [400, 350, 300, 250];
        notes.forEach((freq, i) => {
            setTimeout(() => this.playTone(freq, 0.3, 'sine'), i * 200);
        });
    }

    // 春天音效
    playSpringSound() {
        if (!this.soundEnabled) return;

        // 播放一段欢快的旋律
        const notes = [523, 587, 659, 698, 784, 880, 988, 1047];
        notes.forEach((freq, i) => {
            setTimeout(() => this.playTone(freq, 0.15, 'triangle'), i * 100);
        });
    }

    // 播放音效
    playSound(soundName) {
        if (!this.soundEnabled) return;

        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }

        const sound = this.sounds[soundName];
        if (sound) {
            sound();
        }
    }

    // 根据牌型播放音效
    playSoundByCardType(cardType) {
        const soundMap = {
            'single': 'single',
            'pair': 'pair',
            'triple': 'triple',
            'triple_one': 'tripleOne',
            'triple_two': 'tripleOne',
            'straight': 'straight',
            'pair_straight': 'pairStraight',
            'airplane': 'straight',
            'airplane_wings': 'straight',
            'four_two': 'fourTwo',
            'bomb': 'bomb',
            'rocket': 'rocket'
        };

        const soundName = soundMap[cardType] || 'play';
        this.playSound(soundName);
    }

    // 生成背景音乐
    generateBackgroundMusic() {
        // 背景音乐将使用简单的旋律生成
        this.bgMusicList = [
            { name: '欢快节奏', tempo: 120, style: 'upbeat' },
            { name: '悠闲旋律', tempo: 80, style: 'relaxed' },
            { name: '紧张氛围', tempo: 140, style: 'tense' }
        ];
    }

    // 播放背景音乐
    playBackgroundMusic(index = 0) {
        if (!this.bgMusicEnabled || !this.audioContext) return;

        this.stopBackgroundMusic();

        this.currentBgMusicIndex = index;
        const music = this.bgMusicList[index];

        // 创建一个简单的循环旋律
        this.bgMusicInterval = setInterval(() => {
            if (!this.bgMusicEnabled) return;
            this.playBgNote(music);
        }, (60 / music.tempo) * 1000);

        this.bgNoteIndex = 0;
    }

    // 播放背景音乐音符
    playBgNote(music) {
        if (!this.bgMusicEnabled || !this.audioContext) return;

        const scales = {
            upbeat: [523, 587, 659, 698, 784, 698, 659, 587],
            relaxed: [392, 440, 494, 523, 494, 440, 392, 349],
            tense: [440, 466, 494, 523, 494, 466, 440, 415]
        };

        const scale = scales[music.style];
        const freq = scale[this.bgNoteIndex % scale.length];

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.frequency.value = freq;
        oscillator.type = 'sine';

        const noteDuration = (60 / music.tempo) * 0.8;

        gainNode.gain.setValueAtTime(this.bgMusicVolume * 0.3, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + noteDuration);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + noteDuration);

        this.bgNoteIndex++;
    }

    // 停止背景音乐
    stopBackgroundMusic() {
        if (this.bgMusicInterval) {
            clearInterval(this.bgMusicInterval);
            this.bgMusicInterval = null;
        }
    }

    // 切换背景音乐
    switchBackgroundMusic(index) {
        this.currentBgMusicIndex = index;
        if (this.bgMusicEnabled) {
            this.playBackgroundMusic(index);
        }
    }

    // 设置背景音乐开关
    setBgMusicEnabled(enabled) {
        this.bgMusicEnabled = enabled;
        if (enabled) {
            this.playBackgroundMusic(this.currentBgMusicIndex);
        } else {
            this.stopBackgroundMusic();
        }
    }

    // 设置音效开关
    setSoundEnabled(enabled) {
        this.soundEnabled = enabled;
    }

    // 设置背景音乐音量
    setBgMusicVolume(volume) {
        this.bgMusicVolume = volume;
    }

    // 设置音效音量
    setSoundVolume(volume) {
        this.soundVolume = volume;
    }

    // 获取背景音乐列表
    getBgMusicList() {
        return this.bgMusicList;
    }

    // 获取当前背景音乐索引
    getCurrentBgMusicIndex() {
        return this.currentBgMusicIndex;
    }

    // 恢复音频上下文
    resumeAudioContext() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    }
}

// 导出单例
export const audioManager = new AudioManager();
export default audioManager;
