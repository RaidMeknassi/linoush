/* محرك اللعبة: يعمل في هاتف المضيف فقط، وهو الحَكَم */
/* القواعد: غيّر الأرقام هنا */
const LIMITS = { rounds: { min: 3, max: 20, step: 1, def: 10 }, write: { min: 10, max: 60, step: 5, def: 60 } },
   PT_TRUTH = 2, PT_FOOL = 1;
const MAX_PLAYERS = 12, AWAY = 15000;
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

class Engine {
  constructor(code, hostId, saved) {
    this.onchange = () => {};
    Object.assign(this, saved || {
      code, hostId, phase: 'lobby', players: {}, order: [], banned: [], cnt: {}, said: [], seq: 0, round: 0, turn: 0,
      set: { rounds: LIMITS.rounds.def, write: LIMITS.write.def, cats: Object.keys(CATS) }, end: 0, q: null,
    });
    this.code = code; this.hostId = hostId;
    this.cnt ||= {}; this.said ||= [];
    this.last = Date.now();
    for (const p of Object.values(this.players)) p.seen = Date.now();
  }
  save() { const { onchange, last, ...d } = this; return d; }
  here() { const t = Date.now(); return this.order.filter((id) => id === this.hostId || t - this.players[id].seen < AWAY); }

  /* رسالة من لاعب: تحمل دائمًا حالته الكاملة، فلا يضر ضياع بعضها */
  input(m) {
    if (!m || typeof m.id !== 'string' || m.id.length > 24 || ['__proto__', 'constructor', 'prototype'].includes(m.id) || this.banned.includes(m.id)) return;
    let p = this.players[m.id], ch = false;
    if (!p) {
      if (m.bye || this.order.length >= MAX_PLAYERS) return;
      p = this.players[m.id] = { id: m.id, name: '', av: 0, score: 0, fooled: 0, tricks: 0, right: 0, duped: 0, cheats: 0, chR: 0, picks: Math.min(...this.order.map((i) => this.players[i]?.picks || 0), 999) % 999 };
      this.order.push(m.id); ch = true;
    }
    const wasAway = Date.now() - (p.seen || 0) > AWAY;
    p.seen = m.bye ? 0 : Date.now();
    if (wasAway || m.bye) ch = true;
    const name = String(m.name || 'لاعب').trim().slice(0, 14), av = isPic(m.av) ? m.av : Math.min(95, Math.max(0, m.av | 0));
    if (p.name !== name || p.av !== av) { p.name = name; p.av = av; ch = true; }
    if (m.bye && this.phase === 'lobby' && m.id !== this.hostId) { delete this.players[m.id]; this.order = this.order.filter((x) => x !== m.id); ch = true; }
    const out = !!m.out && !m.bye;
    if (!!p.out !== out) { p.out = out; ch = true; }
    /* خرج من اللعبة أثناء السؤال: غشاش، مرة واحدة على الأكثر في كل جولة */
    if (m.cheat && m.r === this.round && m.g === this.gid && p.chR !== this.round && this.round) { p.chR = this.round; p.cheats = (p.cheats || 0) + 1; ch = true; }
    if (!m.bye && m.r === this.round && m.g === this.gid) {
      if (this.phase === 'pick' && m.id === this.picker && this.choices.includes(m.pick)) return this.ask(m.pick);
      if (this.phase === 'write' && typeof m.ans === 'string' && !this.ans[m.id]) ch = this.answer(m.id, m.ans, m.n | 0) || ch;
      if (this.phase === 'vote' && Number.isInteger(m.vote) && this.votes[m.id] === undefined) {
        const o = this.opts[m.vote];
        if (o && !o.by.includes(m.id)) { this.votes[m.id] = m.vote; ch = true; }
      }
    }
    if (ch) this.changed();
    this.check();
  }
  answer(id, text, n) {
    text = text.replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!norm(text)) return false;
    if (this.q.alts.some((a) => same(a, text))) {
      if (this.rej[id] === n) return false;
      this.rej[id] = n; return true;
    }
    this.ans[id] = text; delete this.rej[id];
    return true;
  }
  check() {
    const here = this.here();
    if (this.phase === 'write' && here.length && here.every((id) => this.ans[id])) this.toVote();
    /* التصويت: لا تُكشف الأجوبة قبل انتهاء الوقت (إلا إن كنت تلعب وحدك، أو كشفها المضيف) */
    else if (this.phase === 'vote' && this.order.length === 1 && here.length && here.every((id) => this.votes[id] !== undefined)) this.toReveal();
  }
  go(phase, sec) { this.phase = phase; this.end = sec ? Date.now() + sec * 1000 : 0; this.changed(); }
  changed() { this.seq++; this.onchange(); }

  configure(s) { if (this.phase === 'lobby') { Object.assign(this.set, s); this.changed(); } }
  kick(id) { if (id === this.hostId) return; this.banned.push(id); delete this.players[id]; this.order = this.order.filter((x) => x !== id); this.changed(); this.check(); }

  start() {
    if (this.phase !== 'lobby' || !this.set.cats.length) return;
    this.gid = Math.random().toString(36).slice(2, 8);
    for (const p of Object.values(this.players)) Object.assign(p, { score: 0, fooled: 0, tricks: 0, right: 0, duped: 0, cheats: 0, chR: 0 });
    this.said = []; this.round = 0; const here = this.here();
    for (const p of Object.values(this.players)) p.picks = 0;
    this.lastPick = here[Math.floor(Math.random() * here.length)];
    this.next();
  }
  times(q) { return this.cnt[q.k] || 0; }
  /* الفئات التي ما زال فيها أسئلة لم تُلعب في هذه الدورة */
  freshCats() { const qs = QUESTIONS.filter((q) => this.set.cats.includes(q.c)), m = Math.min(...qs.map((q) => this.times(q))); return [...new Set(qs.filter((q) => this.times(q) === m).map((q) => q.c))]; }
  left() { const qs = QUESTIONS.filter((q) => this.set.cats.includes(q.c)), m = Math.min(...qs.map((q) => this.times(q))); return qs.filter((q) => this.times(q) === m).length; }
  /* ذاكرة كل لاعب: ما رآه أي واحد منكم يُحسب للجميع */
  learn(id, seen) { const p = this.players[id]; if (!p || !seen || typeof seen !== 'object') return; for (const k of Object.keys(seen).slice(0, 2000)) { const n = seen[k] | 0; if (Object.hasOwn(QKEY, k) && n > 0 && n < 1000) this.cnt[k] = Math.max(this.cnt[k] || 0, n); } p.sn = 1; this.changed(); }
  /* عدد الجولات يبقى كما اختاره المضيف. إن لم يُقسم على اللاعبين، فالجولات الزائدة في الأخير فئتها عشوائية،
     فيختار كل لاعب العدد نفسه من المرات */
  bonus(round) {
    const ids = this.here(), c = ids.map((id) => this.players[id].picks || 0);
    return ids.length > 1 && c[0] > 0 && c.every((x) => x === c[0]) && this.set.rounds - round + 1 < ids.length;
  }
  /* الدور بالترتيب: الأقل اختيارًا أولًا، ثم من يلي آخر من اختار */
  nextPicker(skip) {
    let ids = this.here().filter((id) => id !== skip); if (!ids.length) ids = [this.hostId];
    const m = Math.min(...ids.map((id) => this.players[id].picks || 0)), n = this.order.length, from = this.order.indexOf(this.lastPick);
    for (let i = 1; i <= n; i++) { const id = this.order[(from + i + n) % n]; if (ids.includes(id) && (this.players[id].picks || 0) === m) return id; }
    return ids[0];
  }
  next() {
    if (this.round >= this.set.rounds) return this.go('end');
    this.round++; this.rnd = this.bonus(this.round);
    if (this.rnd) { this.picker = ''; this.choices = []; return this.ask(shuffle(this.freshCats())[0]); }
    this.picker = this.nextPicker(); this.players[this.picker].picks++; this.lastPick = this.picker;
    this.choices = shuffle(this.freshCats()).slice(0, 4);
    if (this.choices.length === 1) return this.ask(this.choices[0]);
    this.go('pick');
  }
  ask(cat) {
    /* لا يعود سؤال قبل أن تنتهي كل الأسئلة: نختار دائمًا من الأقل ظهورًا */
    let pool = QUESTIONS.filter((q) => q.c === cat), m = Math.min(...pool.map((q) => this.times(q)));
    pool = pool.filter((q) => this.times(q) === m);
    const other = pool.filter((q) => !this.said.includes(norm(q.a))); if (other.length) pool = other; /* ولا جواب يتكرر في اللعبة نفسها */
    this.q = pool[Math.floor(Math.random() * pool.length)];
    this.cnt[this.q.k] = m + 1; this.said.push(norm(this.q.a));
    this.ans = {}; this.rej = {}; this.votes = {}; this.opts = [];
    this.go('write', this.set.write);
  }
  toVote() {
    const o = [];
    for (const [id, t] of Object.entries(this.ans)) {
      const hit = o.find((x) => same(x.t, t));
      if (hit) hit.by.push(id); else o.push({ t, by: [id] });
    }
    /* لا تقل الخيارات عن أربعة، ولو لعبت وحدك */
    for (const d of shuffle(this.q.d)) if (o.length < 3 && !o.some((x) => same(x.t, d))) o.push({ t: d, by: [], bot: 1 });
    o.push({ t: this.q.a, by: [], ok: 1 });
    this.opts = shuffle(o);
    this.go('vote', 30 + Math.max(0, o.length - 5) * 3);
  }
  toReveal() {
    const gain = {}; /* +2 لمن اختار الجواب الصحيح، و+1 لصاحب الكذبة عن كل لاعب اختارها، في كل الجولات */
    this.opts.forEach((o) => { o.v = []; });
    for (const [id, i] of Object.entries(this.votes)) {
      const o = this.opts[i], p = this.players[id];
      if (!p) continue;
      o.v.push(id);
      if (o.ok) { gain[id] = (gain[id] || 0) + PT_TRUTH; p.right++; }
      else {
        p.duped++;
        for (const b of o.by) if (this.players[b]) { gain[b] = (gain[b] || 0) + PT_FOOL; this.players[b].fooled++; this.players[b].tricks = (this.players[b].tricks || 0) + PT_FOOL; }
      }
    }
    for (const [id, g] of Object.entries(gain)) this.players[id].score += g;
    this.gain = gain;
    this.go('reveal'); /* بلا مؤقت: المضيف يضغط «التالي» */
  }
  /* زر «التالي» عند المضيف، أو انتهاء الوقت */
  skip() {
    ({
      pick: () => this.ask(shuffle(this.choices)[0]), write: () => this.toVote(), vote: () => this.toReveal(),
      reveal: () => this.go('score'), score: () => this.next(),
    }[this.phase] || (() => {}))();
  }
  again() { this.round = 0; this.order = this.here(); for (const id of Object.keys(this.players)) if (!this.order.includes(id)) delete this.players[id]; this.go('lobby'); }
  tick() {
    const t = Date.now(), gap = t - this.last;
    this.last = t;
    if (gap > 4000) { if (this.end) this.end += gap; for (const p of Object.values(this.players)) p.seen += gap; this.changed(); return; }
    /* من عليه الدور خرج تمامًا: ينتقل الدور إلى التالي */
    if (this.phase === 'pick' && !this.here().includes(this.picker)) {
      const gone = this.players[this.picker]; if (gone) gone.picks = Math.max(0, gone.picks - 1); /* لم يختر، فلا يُحسب عليه */
      this.picker = this.nextPicker(this.picker); this.players[this.picker].picks++; this.lastPick = this.picker; return this.changed();
    }
    if (!this.end) return;
    if (t >= this.end) this.skip(); else this.check();
  }
  /* ما يُرسل للجميع: الجواب الصحيح لا يخرج قبل الكشف */
  view() {
    const here = this.here(), P = this.phase;
    const v = {
      code: this.code, host: this.hostId, seq: this.seq, gid: this.gid, phase: P, round: this.round, set: this.set,
      left: this.end ? Math.max(0, this.end - Date.now()) : 0,
      players: this.order.map((id) => { const p = this.players[id]; return { id, name: p.name, av: p.av, sn: p.sn | 0, score: p.score, fooled: p.fooled, tricks: p.tricks | 0, right: p.right, duped: p.duped, out: !!p.out, ch: !!this.round && p.chR === this.round, cheats: p.cheats | 0, on: here.includes(id) }; }),
    };
    if (P === 'pick') Object.assign(v, { picker: this.picker, choices: this.choices, after: this.round < this.set.rounds && this.here().length > 1 && !this.bonus(this.round + 1) ? this.nextPicker() : '' });
    if (['write', 'vote', 'reveal'].includes(P)) v.q = { rnd: this.rnd ? 1 : 0, k: this.q.k, n: this.cnt[this.q.k] | 0, t: this.q.q, c: this.q.c, ...(P === 'write' ? shape(this.q.a) : {}), im: this.q.late && P !== 'reveal' ? '' : this.q.img };
    if (P === 'write') Object.assign(v, { done: Object.keys(this.ans), rej: this.rej });
    if (P === 'vote') Object.assign(v, { done: Object.keys(this.votes), liars: Object.keys(this.ans), opts: this.opts.map((o) => o.t) });
    if (P === 'reveal') Object.assign(v, { opts: this.opts, gain: this.gain });
    if (P === 'score') v.gain = this.gain;
    return v;
  }
}
