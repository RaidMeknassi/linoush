/* الاتصال بين الهواتف عبر وسطاء رسائل عامّين (MQTT).
   نستعمل ثلاثة معًا: إذا تعطل واحد تستمر اللعبة. الرسائل مشفّرة بمفتاح من رمز الغرفة. */
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const BROKERS = LOCAL && new URLSearchParams(location.search).get('ws')
  ? ['ws://127.0.0.1:' + parseInt(new URLSearchParams(location.search).get('ws'), 10)]
  : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const b64 = (u) => { let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

class Net {
  constructor() { this.clients = []; this.seen = new Set(); this.onstatus = () => {}; }
  async open(code, channel, handler) {
    const te = new TextEncoder();
    const raw = await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('linoush-v1'), iterations: 120000 }, raw, 384));
    this.key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    this.base = 'linoush/1/' + [...bits.slice(32)].map((b) => b.toString(16).padStart(2, '0')).join('') + '/';
    this.clients = BROKERS.map((url) => {
      const c = mqtt.connect(url, { clientId: 'lin_' + Math.random().toString(36).slice(2, 12), reconnectPeriod: 2500, connectTimeout: 8000, keepalive: 30, queueQoSZero: false });
      c.on('connect', () => { c.subscribe(this.base + channel, () => this.onstatus(this.up())); });
      c.on('close', () => this.onstatus(this.up()));
      c.on('error', () => {});
      c.on('message', (_, d) => this.read(d.toString(), handler));
      return c;
    });
  }
  up() { return this.clients.some((c) => c.connected); }
  async read(s, handler) {
    try {
      const u = unb64(s), iv = s.slice(0, 16);
      if (this.seen.has(iv)) return;
      this.seen.add(iv);
      if (this.seen.size > 600) this.seen = new Set([...this.seen].slice(-300));
      const d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, this.key, u.slice(12));
      handler(JSON.parse(new TextDecoder().decode(d)));
    } catch { /* رسالة تالفة أو غريبة */ }
  }
  async send(channel, obj) {
    if (!this.key) return;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, new TextEncoder().encode(JSON.stringify(obj))));
    const u = new Uint8Array(12 + d.length); u.set(iv); u.set(d, 12);
    const s = b64(u);
    for (const c of this.clients) if (c.connected) c.publish(this.base + channel, s);
  }
  close() { this.clients.forEach((c) => c.end(true)); this.clients = []; }
}
