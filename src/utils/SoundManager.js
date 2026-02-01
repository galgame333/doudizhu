class SoundManager {
    constructor() {
        this.audioContext = null;
        this.musicNode = null;
        this.bgmEnabled = false;
        this.currentBgmIndex = 0;
        this.bgmList = [
            '/audio/bgm1.mp3', // Happy/Upbeat
            '/audio/bgm2.mp3', // Tense
            '/audio/bgm3.mp3'  // Relaxed
        ];
        this.sounds = {};
    }

    init() {
        // Initialize user interaction for audio context
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    toggleMusic(enable) {
        this.bgmEnabled = enable;
        if (enable) {
            this.playBgm(this.currentBgmIndex);
        } else {
            this.stopBgm();
        }
    }

    switchBgm(index) {
        if (index >= 0 && index < this.bgmList.length) {
            this.currentBgmIndex = index;
            if (this.bgmEnabled) {
                this.playBgm(index);
            }
        }
    }

    playBgm(index) {
        if (this.musicAudio) {
            this.musicAudio.pause();
        }
        this.musicAudio = new Audio(this.bgmList[index]);
        this.musicAudio.loop = true;
        this.musicAudio.volume = 0.5;
        this.musicAudio.play().catch(e => console.log("Audio play failed (interaction needed):", e));
    }

    stopBgm() {
        if (this.musicAudio) {
            this.musicAudio.pause();
        }
    }

    playSound(type) {
        // Map types to files
        const soundMap = {
            'deal': '/audio/deal.mp3',
            'call': '/audio/call_landlord.mp3',
            'rob': '/audio/rob_landlord.mp3',
            'play': '/audio/play_card.mp3', // Generic play sound
            'win': '/audio/win.mp3',
            'lose': '/audio/lose.mp3',
            'SINGLE': '/audio/single.mp3',
            'PAIR': '/audio/pair.mp3',
            'TRIPLE': '/audio/triple.mp3',
            'BOMB': '/audio/bomb.mp3',
            'ROCKET': '/audio/rocket.mp3',
            'STRAIGHT': '/audio/straight.mp3',
            'SPRING': '/audio/spring.mp3',
            'ILLEGAL': '/audio/illegal.mp3'
        };

        const file = soundMap[type] || soundMap['play'];
        if (file) {
            const audio = new Audio(file);
            audio.play().catch(e => { }); // Ignore interaction errors
        }
    }
}

export const soundManager = new SoundManager();
