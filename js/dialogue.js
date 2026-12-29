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

const VoiceEngine = {
  enabled: true,
  lastSpokenAt: 0,
  arabicVoice: null,

  init() {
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
    if (!this.enabled || !('speechSynthesis' in window)) return;
    const now = performance.now();
    if (!force && now - this.lastSpokenAt < 900) return;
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
