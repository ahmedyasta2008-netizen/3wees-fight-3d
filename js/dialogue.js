// Character Dialogue & Arabic TTS Voice System
// Exact lines from the user's dialogue file for Owais and Sakartah
window.GAME = window.GAME || {};

const DIALOGUE = {
  owais: {
    all: ['انه', 'بضان بضان', 'هفرقعلك', 'يا سكرتحي', 'خلاااااااااص', 'بابي'],
    intro: ['يا سكرتحي', 'هفرقعلك', 'انه'],
    attack: ['هفرقعلك', 'انه', 'يا سكرتحي'],
    special: ['هفرقعلك', 'خلاااااااااص'],
    hurt: ['بضان بضان', 'خلاااااااااص', 'بابي'],
    taunt: ['بضان بضان', 'يا سكرتحي', 'انه', 'بابي'],
    win: ['خلاااااااااص', 'هفرقعلك', 'يا سكرتحي']
  },
  sakartah: {
    all: ['عليك اللعنه', 'السكرتح قادم انتبه'],
    intro: ['السكرتح قادم انتبه', 'عليك اللعنه'],
    attack: ['عليك اللعنه', 'السكرتح قادم انتبه'],
    special: ['السكرتح قادم انتبه', 'عليك اللعنه'],
    hurt: ['عليك اللعنه'],
    taunt: ['السكرتح قادم انتبه', 'عليك اللعنه'],
    win: ['السكرتح قادم انتبه', 'عليك اللعنه']
  },
  referee: {
    name: 'الحكم عرجة',
    ready: 'استعدوا! عرجة بيحكم!',
    begin: 'ابدأ! خناقة! FIGHT!',
    half: 'نصف نقطة! HALF POINT',
    full: 'نقطة كاملة! FULL POINT',
    ko: 'ضربة قاضية! K.O!',
    draw: 'انتهى الوقت! TIME UP!',
    lines: ['يبنلللل', 'ههههه بتحبو'],
    shock: [
      'يبنلللل',
      'ههههه بتحبو',
      'يبنلللل! إيه ده!!',
      'ههههه بتحبو! يا ساتر!!'
    ]
  },
  specialNames: {
    owais: 'فرقعة عويس! 💥',
    sakartah: 'لعنة السكرتح! ⚡'
  }
};

// Real recorded voiceover clips mapped by exact dialogue text
const VOICE_CLIPS = {
  'بابي': 'audio/owais/babi.mp4',
  'خلاااااااااص': 'audio/owais/khalas.mp4',
  'هفرقعلك': 'audio/owais/hafarga3lak.mp4',
  'بضان بضان': 'audio/owais/bedan.mp4',
  'انه': 'audio/owais/enaho.mp4'
};

const VoiceEngine = {
  enabled: true,
  lastSpokenAt: 0,
  arabicVoice: null,
  audioPool: {},
  currentAudio: null,

  init() {
    // Preload real voiceover clips for instant zero-lag playback on mobile & desktop
    for (const [text, src] of Object.entries(VOICE_CLIPS)) {
      try {
        const a = new Audio(src);
        a.preload = 'auto';
        this.audioPool[text] = a;
      } catch (_) {}
    }

    if (!('speechSynthesis' in window)) return;
    const load = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      this.arabicVoice =
        voices.find(v => v.lang && v.lang.toLowerCase().startsWith('ar-eg')) ||
        voices.find(v => v.lang && v.lang.toLowerCase().startsWith('ar')) ||
        null;
    };
    load();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = load;
    }
  },

  pickLine(charId, category = 'all', indexOverride = -1) {
    const bank = DIALOGUE[charId] || DIALOGUE.owais;
    const arr = bank[category] || bank.all;
    if (indexOverride >= 0) return arr[indexOverride % arr.length];
    return arr[Math.floor(Math.random() * arr.length)];
  },

  speak(text, charId = 'owais', force = false) {
    if (!this.enabled) return;
    const now = performance.now();
    if (!force && now - this.lastSpokenAt < 850) return;

    // 1. Play real recorded voiceover clip if available!
    if (VOICE_CLIPS[text]) {
      this.lastSpokenAt = now;
      try {
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        if (this.currentAudio) {
          this.currentAudio.pause();
          this.currentAudio.currentTime = 0;
        }
        const a = this.audioPool[text] || new Audio(VOICE_CLIPS[text]);
        a.currentTime = 0;
        a.volume = 1.0;
        this.currentAudio = a;
        const p = a.play();
        if (p && p.catch) p.catch(() => {});
      } catch (_) {}
      return;
    }

    // 2. Fallback to Arabic TTS for lines without recorded audio yet
    if (!('speechSynthesis' in window)) return;
    this.lastSpokenAt = now;

    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ar-EG';
      if (this.arabicVoice) u.voice = this.arabicVoice;
      if (charId === 'sakartah') {
        u.pitch = 0.72; // Deeper menacing voice for Sakartah
        u.rate = 1.05;
      } else if (charId === 'referee') {
        u.pitch = 0.9;
        u.rate = 1.15;
      } else {
        u.pitch = 1.18; // Energetic voice for Owais
        u.rate = 1.12;
      }
      u.volume = 0.95;
      window.speechSynthesis.speak(u);
    } catch (_) {
      // Ignore speech errors if browser blocks autoplay before gesture
    }
  }
};

VoiceEngine.init();
window.GAME.DIALOGUE = DIALOGUE;
window.GAME.VoiceEngine = VoiceEngine;
