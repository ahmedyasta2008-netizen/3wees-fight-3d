// Online 2-Player WebRTC P2P Networking via PeerJS
// Works over the Internet AND LAN with zero backend server setup!
window.GAME = window.GAME || {};

const ROOM_PREFIX = '3wees-ik-fight-';
const PEER_CONFIG = {
  debug: 0,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' }
    ]
  }
};

class OnlineManager {
  constructor() {
    this.peer = null;
    this.conn = null;
    this.role = null; // 'host' (P1) or 'guest' (P2)
    this.roomCode = '';
    this.connected = false;
    this.remoteInput = { left: false, right: false, up: false, down: false, punch: false, kick: false, special: false, taunt: false };
    this.callbacks = {};
  }

  on(event, fn) {
    this.callbacks[event] = fn;
  }

  emit(event, data) {
    if (this.callbacks[event]) this.callbacks[event](data);
  }

  generateCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  destroy() {
    try { if (this.conn) this.conn.close(); } catch (_) {}
    try { if (this.peer) this.peer.destroy(); } catch (_) {}
    this.peer = null;
    this.conn = null;
    this.role = null;
    this.connected = false;
    this.roomCode = '';
  }

  createRoom() {
    this.destroy();
    if (typeof window.Peer === 'undefined') {
      this.emit('error', 'مكتبة الأونلاين (PeerJS) غير محمّلة. تأكد من اتصالك بالإنترنت.');
      return;
    }

    this.role = 'host';
    this.roomCode = this.generateCode();
    const peerId = ROOM_PREFIX + this.roomCode;

    this.emit('status', 'جاري إنشاء الغرفة...');
    this.peer = new window.Peer(peerId, PEER_CONFIG);

    this.peer.on('open', () => {
      this.emit('roomCreated', this.roomCode);
      this.emit('status', 'في انتظار دخول اللاعب الثاني...');
    });

    this.peer.on('connection', (conn) => {
      if (this.conn && this.connected) {
        conn.close();
        return;
      }
      this.setupConnection(conn);
    });

    this.peer.on('error', (err) => {
      this.emit('error', 'خطأ في الاتصال: ' + (err.type || err.message));
    });
  }

  joinRoom(code) {
    this.destroy();
    if (typeof window.Peer === 'undefined') {
      this.emit('error', 'مكتبة الأونلاين (PeerJS) غير محمّلة. تأكد من اتصالك بالإنترنت.');
      return;
    }

    const clean = (code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean.length < 4) {
      this.emit('error', 'أدخل كود الغرفة الصحيح (5 حروف/أرقام)');
      return;
    }

    this.role = 'guest';
    this.roomCode = clean;
    this.emit('status', 'جاري الاتصال بالغرفة ' + clean + '...');

    this.peer = new window.Peer(PEER_CONFIG);
    this.peer.on('open', () => {
      const conn = this.peer.connect(ROOM_PREFIX + clean, { reliable: true });
      this.setupConnection(conn);
    });

    this.peer.on('error', (err) => {
      if (err.type === 'peer-unavailable') {
        this.emit('error', 'الغرفة غير موجودة! تأكد من الكود.');
      } else {
        this.emit('error', 'تعذر الاتصال: ' + (err.type || err.message));
      }
    });
  }

  setupConnection(conn) {
    this.conn = conn;

    conn.on('open', () => {
      this.connected = true;
      this.emit('connected', { role: this.role, roomCode: this.roomCode });
    });

    conn.on('data', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.t === 'inp') {
        // Latch one-shot attack buttons so quick mobile taps are never dropped between frames!
        const d = msg.d || {};
        this.remoteInput.left = !!d.left;
        this.remoteInput.right = !!d.right;
        this.remoteInput.down = !!d.down;
        if (d.up) this.remoteInput.up = true;
        if (d.punch) this.remoteInput.punch = true;
        if (d.kick) this.remoteInput.kick = true;
        if (d.special) this.remoteInput.special = true;
        if (d.taunt) this.remoteInput.taunt = true;
      } else if (msg.t === 'state') {
        this.emit('state', msg.d);
      } else if (msg.t === 'lobby') {
        this.emit('lobby', msg.d);
      } else if (msg.t === 'start') {
        this.emit('start', msg.d);
      } else if (msg.t === 'event') {
        this.emit('event', msg.d);
      }
    });

    conn.on('close', () => {
      this.connected = false;
      this.emit('disconnected');
    });

    conn.on('error', () => {
      this.connected = false;
      this.emit('disconnected');
    });
  }

  send(type, data) {
    if (this.conn && this.connected) {
      try {
        this.conn.send({ t: type, d: data });
      } catch (_) {}
    }
  }
}

window.GAME.OnlineManager = new OnlineManager();
