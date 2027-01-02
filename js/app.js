/* واجهة اللعبة */
const $ = (s, r = document) => r.querySelector(s), app = $('#app');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('lin_' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('lin_' + k, JSON.stringify(v)); } catch {} } };
const tab = new URLSearchParams(location.search).get('as') || ''; /* للتجربة: عدة لاعبين في متصفح واحد */
const ME = { id: store.get('id' + tab) || Math.random().toString(36).slice(2, 12), name: store.get('name' + tab, ''), av: store.get('av' + tab, 64 + Math.floor(Math.random() * FACES)) };
store.set('id' + tab, ME.id);
if (ME.av > 63 + FACES) { ME.av = 64 + Math.floor(Math.random() * FACES); store.set('av' + tab, ME.av); } /* من اختار شخصية 3D سابقًا */
/* صوري المحفوظة في هذا الهاتف */
let mine = store.get('pics' + tab, []).filter((p) => addPic(p.h, p.d));
if (isPic(ME.av) && !PICS[ME.av]) ME.av = 64;
let net, eng, S = null, my = {}, key = '', deadline = 0, total = 1, lastSeen = 0, room = '', joinedAt = 0, timers = [], lastPhase = '', muted = store.get('mute', false);

/* ---------- صوت ---------- */
let ac;
function beep(seq) {
  if (muted) return;
  try {
    ac = ac || new (window.AudioContext || webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    seq.forEach(([f, at, len = .12, type = 'triangle']) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); });
  } catch {}
}
const SFX = { tap: [[520, 0, .07]], go: [[392, 0], [523, .1], [659, .2, .2]], no: [[220, 0, .15, 'square'], [165, .14, .2, 'square']], show: [[330, 0, .1]], truth: [[523, 0], [659, .09], [784, .18], [1047, .27, .35]], win: [[523, 0], [523, .14], [784, .28], [659, .42], [1047, .56, .5]] };
let toastT; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }

/* ---------- الاتصال ---------- */
const link = () => location.origin + location.pathname + '#' + room;
const packet = (x) => ({ id: ME.id, name: ME.name, av: ME.av, g: S?.gid, r: S?.round, ...my, out: document.hidden ? 1 : 0, ...x });
function push(x) { if (eng) eng.input(packet(x)); else net?.send('h', packet(x)); }

/* الأسئلة التي ظهرت على هذا الهاتف، سواء كان مضيفًا أو ضيفًا */
const seenQ = store.get('seen', null) || Object.fromEntries(store.get('used2', []).map((i) => [QUESTIONS[i]?.k, 1]).filter((e) => e[0]));
const remember = (q) => { if (q && Object.hasOwn(QKEY, q.k) && !((seenQ[q.k] || 0) >= q.n)) { seenQ[q.k] = q.n | 0; store.set('seen', seenQ); } };
let toldAt = 0;
/* تبادل الصور: كل هاتف يطلب الصورة التي تنقصه، ومن يملكها يرسلها */
const out = () => (eng ? 'p' : 'h'), asked = {};
askPic = (h) => { if (!net || Date.now() - (asked[h] || 0) < 2500) return; asked[h] = Date.now(); net.send(out(), { want: h }); };
const sent = {};
function picMsg(m) {
  if (m && isPic(m.want)) { if (PICS[m.want] && Date.now() - (sent[m.want] || 0) > 800) { sent[m.want] = Date.now(); net?.send(out(), { pic: m.want, d: PICS[m.want] }); } else if (!PICS[m.want] && eng) askPic(m.want); return true; }
  if (m && m.pic) { if (addPic(m.pic, m.d) && eng && Date.now() - (sent[m.pic] || 0) > 800) { sent[m.pic] = Date.now(); net?.send('p', { pic: m.pic, d: m.d }); } return true; }
  return false;
}
async function enter(code, asHost, saved) {
  leave(); room = code; key = ''; S = null; my = {}; lastSeen = 0; joinedAt = Date.now();
  history.replaceState(null, '', location.pathname + location.search + '#' + code);
  net = new Net();
  let dirty = false;
  if (asHost) {
    eng = new Engine(code, ME.id, saved);
    for (const k in seenQ) eng.cnt[k] = Math.max(eng.cnt[k] || 0, seenQ[k]);
    if (!saved) { Object.assign(eng.set, store.get('set', {})); if (!store.get('sl')) { eng.set.rounds = LIMITS.rounds.def; store.set('sl', 1); } for (const k in LIMITS) { const l = LIMITS[k]; if (!(eng.set[k] >= l.min && eng.set[k] <= l.max)) eng.set[k] = l.def; } { const n = Object.keys(CATS).length; if (store.get('ncats') !== n) { eng.set.cats = Object.keys(CATS); store.set('ncats', n); } } /* فئات جديدة: نفعّلها كلها */ eng.set.cats = eng.set.cats.filter((c) => CATS[c]); }
    eng.onchange = () => { if (!dirty) { dirty = true; queueMicrotask(() => { dirty = false; const v = eng.view(); got(v); net.send('p', v); store.set('host', { at: Date.now(), d: eng.save() }); }); } };
    push();
    eng.changed();
    timers.push(setInterval(() => eng.tick(), 300), setInterval(() => { push(); net.send('p', eng.view()); }, 3000));
  } else { render(); timers.push(setInterval(push, 3000)); }
  net.onstatus = (up) => { if (up) { asHost ? net.send('p', eng.view()) : push(); } };
  await net.open(code, asHost ? 'h' : 'p', (m) => { if (picMsg(m)) return; if (asHost) { if (m.seen) return eng.learn(String(m.id), m.seen); if (m.id !== ME.id) eng.input(m); } else if (m.over && m.code === room) goHome('أنهى المضيف اللعبة'); else got(m); });
  timers.push(setInterval(clock, 250));
  try { wake = await navigator.wakeLock?.request('screen'); } catch {}
}
let wake;
/* هل الخروج الآن غش؟ أثناء الكتابة، أو أثناء التصويت قبل أن يصوّت */
const risky = () => S && (S.phase === 'write' || (S.phase === 'vote' && my.vote === undefined && !S.done?.includes(ME.id)));
document.addEventListener('visibilitychange', () => { if (document.hidden && room && S) { if (risky()) my.cheat = 1; push(); } });
document.addEventListener('visibilitychange', async () => { if (!document.hidden && room) { push(); try { wake = await navigator.wakeLock?.request('screen'); } catch {} } });
function leave(over) {
  if (net) { const n = net; if (!eng) n.send('h', packet({ bye: 1 })); else if (over) n.send('p', { over: 1, code: room }); setTimeout(() => n.close(), 400); }
  timers.forEach(clearInterval); timers = []; $('#edge').classList.remove('on'); net = eng = null; S = null; room = ''; wake?.release?.();
}

function got(v) {
  if (!v || !Array.isArray(v.players) || v.code !== room) return;
  if (S && v.seq < S.seq && Date.now() - lastSeen < 8000) return;
  lastSeen = Date.now();
  if (S && S.gid === v.gid && S.round === v.round) for (const p of v.players) { const o = P(p.id); if (p.ch && o && !o.ch) alarm(p); }
  if (!S || S.round !== v.round || S.gid !== v.gid) my = {};
  const end = Date.now() + v.left;
  if (!S || S.phase !== v.phase || S.round !== v.round || Math.abs(end - deadline) > 1200) { if (!S || S.phase !== v.phase || S.round !== v.round) total = Math.max(v.left, 1); deadline = end; }
  S = v; S.end = !!v.left;
  remember(v.q);
  if (!eng && P(ME.id) && !P(ME.id).sn && Date.now() - toldAt > 4000) { toldAt = Date.now(); net.send('h', { id: ME.id, seen: seenQ }); }
  if (v.phase === 'write' && my.n && v.rej?.[ME.id] === my.n) { delete my.ans; store.set('my' + tab, null); } /* كتب الحقيقة: ليست كذبته */
  const bk = store.get('my' + tab); if (!my.ans && bk && bk.g === v.gid && bk.r === v.round && v.phase !== 'write') my.ans = bk.ans;
  render();
}
/* آخر 5 ثوانٍ: صوت وحواف حمراء تومض */
const last5 = (s) => s <= 5 && s > 0 && ['write', 'vote'].includes(S?.phase);
function clock() {
  if (S) for (const p of S.players) if (isPic(p.av) && !PICS[p.av]) askPic(p.av);
  const b = $('.bar');
  $('#edge').classList.toggle('on', !!(b && S?.end && last5(Math.ceil((deadline - Date.now()) / 1000))));
  if (b && S?.end) {
    const ms = Math.max(0, deadline - Date.now()), s = Math.ceil(ms / 1000);
    b.firstChild.style.transform = `scaleX(${Math.min(1, ms / total)})`; b.classList.toggle('hot', s <= 10 && ['write', 'vote'].includes(S.phase));
    const e = $('.sec'); if (e && e.textContent !== String(s)) { e.textContent = s; if (last5(s)) beep(s === 1 ? [[1047, 0, .3, 'square']] : [[784, 0, .12, 'square']]); }
  }
  if (!eng) {
    const quiet = Date.now() - (lastSeen || joinedAt), a = $('#away');
    if (a) a.hidden = quiet < 9000;
    if (!S && quiet > 12000 && !$('#nohost')) render();
  }
}

/* ---------- الشاشات ---------- */
const P = (id) => S.players.find((p) => p.id === id);
const I = {
  snd: () => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${muted ? '<path d="m17 9 5 6m0-6-5 6"/>' : '<path d="M17 8.500a5 5 0 0 1 0 7M19.500 6a9 9 0 0 1 0 12"/>'}</svg>`,
  pen: '<svg class="re" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  re: '<svg class="re" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/></svg>',
};
const btnSnd = () => `<button class="icon" data-do="mute" aria-label="${muted ? 'تشغيل الصوت' : 'كتم الصوت'}">${I.snd()}</button>`;
const top_ = () => `<div class="top"><button class="ghost out" data-do="home">خروج</button><span>${S.round}/${S.set.rounds}</span>${S.end ? '<div class="bar"><i></i></div><span class="sec"></span>' : '<span class="grow"></span>'}${btnSnd()}</div>${strip()}`;
const away = () => eng ? '' : '<p class="away" id="away" hidden>ننتظر هاتف المضيف... اطلب منه أن يفتح اللعبة.</p>';
const qcard = (sm) => { const c = CATS[S.q.c] || { name: '', color: '#333' }; return `<section class="card qcard ${sm ? 'small' : ''}"><span class="tag" style="background:${c.color}">${c.name}</span>${S.q.rnd ? '<span class="tag rnd">فئة عشوائية</span>' : ''}<h2>${esc(S.q.t)}</h2>${Array.isArray(S.q.h) ? `<p class="fmt"><span>شكل الجواب:</span>${S.q.h.map((x) => `<b>${esc(x)}</b>`).join('')}</p>` : ''}${photo(S.phase === 'reveal')}</section>`; };
/* صور حقيقية: الأعلام محفوظة هنا، والباقي من ويكيميديا كومنز */
const imgUrl = (k) => k.startsWith('flag:') ? 'flags/' + k.slice(5) + '.svg' : photoUrl(k);
const photo = (rv) => { const k = S.q.im; if (!k || !IMGS.has(k)) return ''; const f = k.startsWith('flag:'); return `<figure class="ph ${f ? 'fl' : ''}"><img src="${esc(imgUrl(k))}" alt="صورة السؤال" referrerpolicy="no-referrer">${rv && !f ? `<figcaption><a href="https://commons.wikimedia.org/wiki/File:${esc(encodeURIComponent(k))}" target="_blank" rel="noopener">مصدر الصورة وصاحبها: ويكيميديا كومنز</a></figcaption>` : ''}</figure>`; };
app.addEventListener('error', (e) => {
  const i = e.target, f = i.closest?.('.ph'), k = S?.q?.im; if (!f || !k) return;
  const n = i.dataset.n = +(i.dataset.n || 0) + 1; /* نعيد المحاولة مرتين من مسار آخر */
  if (n <= 2 && !k.startsWith('flag:')) setTimeout(() => { i.src = n === 1 ? photoByName(k) : photoUrl(k) + '?r=' + n; }, 900 * n);
  else f.innerHTML = '<p class="muted">تعذّر تحميل الصورة</p>';
}, true);
const hostBtn = (t) => eng ? `<button class="ghost push" data-do="skip">${t}</button>` : '';
/* شريط اللاعبين: رمادي = لم يجب بعد، ملوّن = أجاب. اضغط على لاعب لترى ملفه */
const nextBtn = (t, d = 0) => eng ? `<button class="btn push nx" style="--d:${d}s" data-do="skip">${t}</button>` : '<p class="center push">ننتظر المضيف ليكمل...</p>';
const strip = () => `<div class="strip" id="strip">${S.players.map((p) => { const w = ['write', 'vote'].includes(S.phase), d = S.done?.includes(p.id), st = p.ch ? 'غشاش' : !p.on ? 'غير متصل' : p.out ? 'خرج' : w ? (d ? 'أجاب' : 'يفكر') : ''; return `<button data-do="who" data-id="${esc(p.id)}" class="${w && !d ? 'wait' : ''} ${p.ch ? 'cheat' : ''} ${p.on ? '' : 'off'}" aria-label="ملف ${esc(p.name)}${st ? '، ' + st : ''}">${mask(p.av)}<b>${esc(p.name)}</b>${p.ch ? '<em>غشاش</em>' : w && d ? '<i>✓</i>' : ''}</button>`; }).join('')}</div>`;
let alarmT;
function alarm(p) {
  const e = $('#alarm'); e.innerHTML = `${mask(p.av)}<span><b>غشاش!</b> ${p.id === ME.id ? 'خرجت من اللعبة أثناء السؤال' : esc(p.name) + ' خرج من اللعبة'}</span>`;
  e.classList.add('on'); beep([[880, 0, .15, 'square'], [587, .17, .15, 'square'], [880, .34, .15, 'square'], [587, .51, .2, 'square']]); navigator.vibrate?.([120, 60, 120]);
  clearTimeout(alarmT); alarmT = setTimeout(() => e.classList.remove('on'), 4000);
}
function profile(id) {
  const p = P(id), d = $('#prof'); if (!p) return;
  const r = 1 + ranked().findIndex((x) => x.score === p.score), row = (t, v, c = '') => `<div class="${c}"><dt>${t}</dt><dd>${v}</dd></div>`;
  d.innerHTML = `<div class="pf"><div class="pfm">${mask(p.av)}</div><h2>${esc(p.name)}</h2><p class="muted">${p.id === S.host ? 'المضيف، ' : ''}${!p.on ? 'غير متصل' : p.out ? 'خارج اللعبة الآن' : 'في اللعبة'}</p>
  <dl>${row('الترتيب', r)}${row('النقاط', p.score | 0)}${row('كشف الحقيقة', p.right | 0)}${row('خدع غيره', p.fooled | 0)}${row('انخدع', p.duped | 0)}${row('مرات الغش', p.cheats | 0, p.cheats ? 'red' : '')}</dl><button class="btn" autofocus>إغلاق</button></div>`;
  if (!d.open) d.showModal();
}
$('#prof').addEventListener('click', (e) => { if (e.target.id === 'prof' || e.target.closest('button')) $('#prof').close(); });
const faces = (ids) => `<div class="who">${ids.map(P).filter(Boolean).map((p) => `<span>${esc(p.name)}${mask(p.av)}</span>`).join('')}</div>`;
const ranked = () => [...S.players].sort((a, b) => b.score - a.score);
const rank = () => { const r = ranked(); return `<ol class="rank">${r.map((p) => `<li class="${p.id === ME.id ? 'self' : ''}"><span class="n">${1 + r.findIndex((x) => x.score === p.score)}</span>${mask(p.av)}<span>${esc(p.name)}${p.cheats ? `<small class="cht">غشاش ×${p.cheats | 0}</small>` : ''}</span><span class="s">${p.score | 0}</span>${S.gain?.[p.id] ? `<span class="g">+${S.gain[p.id] | 0}</span>` : ''}</li>`).join('')}</ol>`; };

/* ---------- تثبيت اللعبة على الهاتف ---------- */
let inst = null;
const isApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const dlIcon = '<svg viewBox="0 0 40 36" fill="#fff" aria-hidden="true"><path d="M17 1h6v15h8L20 27 9 16h8z"/><path d="M2 20h3.500v11.500h29V20H38v15H2z"/></svg>';
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); inst = e; });
window.addEventListener('appinstalled', () => { inst = null; toast('ثُبّتت لينوش على جهازك'); $('.dl')?.remove(); });

const qrIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8V4a1 1 0 0 1 1-1h4M16 3h4a1 1 0 0 1 1 1v4M21 16v4a1 1 0 0 1-1 1h-4M8 21H4a1 1 0 0 1-1-1v-4M7 7h4v4H7zM14 14h3v3h-3zM14 7h3M7 14h3v3"/></svg>';
const mineHtml = () => mine.map((p) => `<span class="mp"><button data-do="face" data-n="${p.h}" aria-label="صورتي" aria-pressed="${p.h === ME.av}">${mask(p.h)}</button><button class="x" data-do="delpic" data-n="${p.h}" aria-label="حذف الصورة">×</button></span>`).join('');
const locked = (t, n) => `<section class="card center lock"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 22v-7a10 10 0 0 1 20 0v7" fill="none" stroke="#21180F" stroke-width="5" stroke-linecap="round"/><rect x="8" y="21" width="32" height="23" rx="7" fill="#F7B733"/><circle cx="24" cy="32" r="4" fill="#21180F"/></svg><h2>${t}</h2><p class="muted">${n}</p></section>`;
/* ترتيب الكشف: كل الأكاذيب المكتوبة (من لم يصدّقها أحد أولًا)، ثم الجواب الصحيح في الأخير دائمًا */
function plan() { const lies = S.opts.filter((o) => !o.ok && (o.by.length || o.v.length)).sort((a, b) => a.v.length - b.v.length), at = []; let t = .6; for (const o of lies) { at.push(t); t += o.v.length ? 2.6 : 1.5; } return { lies, at, end: t }; }
/* يخبر المضيف كم مرة يختار كل لاعب */
const fairNote = () => {
  const n = eng.here().length, r = S.set.rounds; if (n < 2) return '';
  const k = Math.floor(r / n), x = r % n; if (!k) return '<p class="center muted">الجولات أقل من اللاعبين، فلن يختار الجميع الفئة.</p>';
  return `<p class="center muted">كل لاعب يختار الفئة ${k === 1 ? 'مرة واحدة' : k === 2 ? 'مرتين' : k + (k < 11 ? ' مرات' : ' مرة')}${x ? `، و${x === 1 ? 'آخر جولة فئتها عشوائية' : x === 2 ? 'آخر جولتين فئتهما عشوائية' : `آخر ${x} ${x < 11 ? 'جولات' : 'جولة'} فئتها عشوائية`}` : ''}.</p>`;
};
const V = {
  home() {
    const h = hashRoom();
    return `<header class="hero"><img class="face" src="logo.webp" width="485" height="560" alt=""><h1>لينوش</h1><p>العب وبيّن روحك: مثقف أو غبي أو كذاب</p></header>
    <section class="card"><div class="me"><button class="avb" data-do="av" aria-label="اختر وجهك" aria-expanded="false">${mask(ME.av)}<span>${I.pen}</span></button><label class="grow">اسمك<input class="field" id="name" maxlength="14" autocomplete="nickname" placeholder="مثلًا: رائد" value="${esc(ME.name)}"></label></div><div id="faces" hidden><input type="file" id="pick" accept="image/*" hidden><button class="btn addp" data-do="addpic">+ أضف صورة من هاتفك</button><div class="faces" id="mine">${mineHtml()}</div><div class="faces">${[...Array(FACES)].map((_, i) => 64 + i).concat([0, 9, 18, 27, 36, 45, 54]).map((n) => `<button data-do="face" data-n="${n}" aria-label="وجه ${n}" aria-pressed="${n === ME.av}">${mask(n)}</button>`).join('')}</div></div></section>
    ${h ? `<button class="btn" data-do="join" data-c="${h}">انضم إلى الغرفة ${h}</button><button class="ghost" data-do="nohash">أنشئ غرفة أخرى</button>`
      : `<button class="btn" data-do="create">أنشئ غرفة جديدة</button><div class="or"><input class="field grow" id="code" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="رمز الغرفة" aria-label="رمز الغرفة"><button class="btn alt" data-do="joincode">ادخل</button></div><button class="ghost scanb" data-do="scan">${qrIcon}<span>امسح رمز الغرفة</span></button>`}
    ${isApp() ? '' : `<button class="dl" data-do="install">${dlIcon}<span>حمّل اللعبة</span></button><p class="card" id="dlhow" hidden></p>`}
    <ol class="how"><li>يظهر سؤال غريب، فيكتب كل لاعب جوابًا كاذبًا يبدو صحيحًا.</li><li>تختلط الأكاذيب بالجواب الصحيح، وعليك أن تكشفه.</li><li>نقطتان (+2) إن كشفت الحقيقة، ونقطة (+1) عن كل صاحب خدعته.</li></ol>`;
  },
  wait() {
    const q = Date.now() - joinedAt > 12000;
    return `<div class="hero" style="margin:auto 0"><img class="face" src="logo.webp" width="485" height="560" alt=""><h2 style="font-size:34px">${q ? 'لم نجد الغرفة' : 'ندخل الغرفة...'}</h2>
    ${q ? `<p id="nohost">تأكد من الرمز ${esc(room)}، وأن المضيف يفتح اللعبة في هاتفه. سنستمر في المحاولة.</p>` : ''}</div><button class="ghost" data-do="home">رجوع</button>`;
  },
  lobby() {
    const slide = (k, t, u) => { const l = LIMITS[k], v = S.set[k]; return `<section class="slide"><label for="r_${k}">${t}</label><p class="val"><b id="v_${k}">${v | 0}</b> ${u}</p><input type="range" id="r_${k}" data-k="${k}" min="${l.min}" max="${l.max}" step="${l.step}" value="${v | 0}" style="--p:${pct(k, v)}"><p class="ends"><span>${l.min}</span><span>${l.max}</span></p></section>`; };
    const qr = qrcode(0, 'M'); qr.addData(link()); qr.make();
    return `<div class="row"><button class="ghost" data-do="home">خروج</button><span class="grow"></span>${btnSnd()}</div>
    <section class="card"><div class="row"><div class="grow"><p class="muted">رمز الغرفة</p><p class="code">${esc(S.code)}</p></div><button class="qr" data-do="bigqr" aria-label="كبّر رمز QR">${qr.createSvgTag({ scalable: true, margin: 0 })}</button></div><p class="muted" style="margin-top:8px">اضغط على المربع لتكبيره</p>
    <button class="btn" data-do="share" style="margin-top:14px">أرسل الرابط لأصحابك</button></section>${away()}
    <h2>اللاعبون (${S.players.length})</h2><ul class="plist">${S.players.map((p) => `<li class="${p.on ? '' : 'off'}">${mask(p.av)}${esc(p.name)}${p.id === S.host ? '<small>المضيف</small>' : ''}${eng && p.id !== ME.id ? `<button class="x" data-do="kick" data-id="${esc(p.id)}" aria-label="إخراج ${esc(p.name)}">×</button>` : ''}</li>`).join('')}</ul>
    ${eng ? `${slide('rounds', 'عدد الجولات', '')}${fairNote()}${slide('write', 'وقت كتابة الكذبة', 'ثانية')}
    <section class="set"><div class="row"><h3 class="grow" style="font-size:21px">الفئات (${S.set.cats.length})</h3><button class="ghost" data-do="all">${S.set.cats.length === Object.keys(CATS).length ? 'إلغاء الكل' : 'اختر الكل'}</button></div><div class="chips">${Object.values(CATS).map((c) => `<button class="chip" data-do="cat" data-id="${c.id}" aria-pressed="${S.set.cats.includes(c.id)}">${c.name}</button>`).join('')}</div></section>
    <p class="center" id="qleft">أسئلة لم تلعبوها بعد: ${S.set.cats.length ? eng.left() : 0}</p><button class="btn push" data-do="start" ${S.set.cats.length ? '' : 'disabled'}>${S.players.length < 2 ? 'جرّب وحدك' : 'ابدأ اللعبة'}</button><p class="muted center">أبقِ اللعبة مفتوحة في هاتفك، فهو الذي يدير الغرفة.</p>`
      : `<p class="center push">عدد الجولات: ${S.set.rounds}، وعدد الفئات: ${S.set.cats.length}. ننتظر المضيف ليبدأ.</p>`}`;
  },
  pick() {
    const me = S.picker === ME.id, p = P(S.picker);
    return `${top_()}${away()}<div class="center"><h2 style="font-size:34px">${me ? 'دورك! اختر الفئة' : 'الدور على ' + esc(p?.name)}</h2>${me ? '' : '<p>لاختيار الفئة</p>'}</div>
    <div class="cats">${S.choices.filter((c) => CATS[c]).map((c) => `<button class="cat" style="background:${CATS[c].color}" data-do="pick" data-id="${c}" ${me ? '' : 'disabled'}>${CATS[c].name}</button>`).join('')}</div>${S.after && P(S.after) ? `<p class="center muted">الدور التالي: ${esc(P(S.after).name)}</p>` : ''}${hostBtn('اختر عشوائيًا')}`;
  },
  write() {
    const done = S.done.includes(ME.id), rej = S.rej?.[ME.id] !== undefined && S.rej[ME.id] === my.n;
    return `${top_()}${away()}${qcard()}${done || (my.ans && !rej) ? locked('أُرسلت كذبتك', 'جوابك مخفي، فلا تقلق ممن يجلس بجانبك. ننتظر بقية الكذّابين...')
      : `<form class="opts" id="lie">${rej ? '<p class="err">هذا هو الجواب الصحيح! لا تفضحه، واكتب كذبة بدلًا منه.</p>' : ''}<input class="field" id="ans" maxlength="40" autocomplete="off" enterkeyhint="send" placeholder="${S.q.s === 'n' ? 'اكتب رقمًا كاذبًا مقنعًا' : S.q.s === 'l' ? 'اكتب كذبتك باللاتينية ABC' : 'اكتب جوابًا كاذبًا مقنعًا'}" ${S.q.s === 'l' ? 'lang="en" autocapitalize="words" spellcheck="false"' : ''} aria-label="كذبتك" value="${rej ? '' : esc(my.draft || '')}"><button class="btn">أرسل الكذبة</button></form>`}`;
  },
  /* لا شيء هنا يكشف كذبتك أو اختيارك لمن ينظر إلى شاشتك */
  vote() {
    const done = my.vote !== undefined || S.done.includes(ME.id), all = S.players.filter((p) => p.on).every((p) => S.done.includes(p.id));
    return `${top_()}${away()}${qcard(1)}${done ? locked('سُجّل اختيارك', all ? 'أجاب الجميع! تظهر الأجوبة عند انتهاء الوقت.' : 'اختيارك مخفي حتى ينتهي الوقت.')
      : `<h2 class="center">أين الحقيقة؟</h2><div class="opts">${S.opts.map((t, i) => `<button class="opt" data-do="vote" data-i="${i}">${esc(t)}</button>`).join('')}</div>`}${all ? hostBtn('اكشف الأجوبة الآن') : ''}`;
  },
  reveal() {
    const { lies, at, end } = plan(), t = S.opts.find((o) => o.ok), g = S.gain[ME.id], fooled = S.opts.filter((o) => !o.ok && o.by.includes(ME.id)).reduce((n, o) => n + o.v.length, 0), none = S.players.filter((p) => !S.opts.some((o) => o.by.includes(p.id)));
    return `${top_()}${away()}${qcard(1)}<h2 class="center">كل الأجوبة</h2>${lies.map((o, i) => `<div class="rv ${o.v.length ? '' : 'calm'}" style="--d:${at[i]}s">${o.by.length ? `<div class="wrote"><span>كتبها</span>${faces(o.by)}</div>` : '<div class="wrote"><span>كذبة من اللعبة</span></div>'}<b>${esc(o.t)}</b>
      <div class="by">${o.v.length ? `<div class="wrote"><span>صدّقها</span>${faces(o.v)}</div><p class="got">${o.by.length ? 'خدعك ' + o.by.map((x) => esc(P(x)?.name || '؟')).join('، ') : 'خدعك لينوش'}</p>` : '<p>لم يصدّقها أحد</p>'}</div></div>`).join('')}
    ${none.length ? `<p class="center muted rvn" style="--d:${end - .4}s">لم يكتب كذبة: ${none.map((p) => esc(p.name)).join('، ')}</p>` : ''}
    <div class="rv true" style="--d:${end}s"><p>الجواب الصحيح</p><b>${esc(t.t)}</b>${t.v.length ? `<div class="wrote mid"><span>كشفها</span>${faces(t.v)}</div>` : '<p>لم يكشفه أحد!</p>'}</div><p class="gain" style="--d:${end + .9}s">${g ? '+' + (g | 0) : 'لا نقاط هذه المرة'}</p>${g ? `<p class="center muted rvn" style="--d:${end + .9}s">${[t.v.includes(ME.id) ? 'الجواب الصحيح +2' : '', fooled ? `صدّقوا كذبتك +${fooled}` : ''].filter(Boolean).join('، ')}</p>` : ''}${nextBtn('التالي', end + 1.3)}`;
  },
  score() { return `${top_()}${away()}<h2 class="center" style="font-size:36px">الترتيب</h2>${rank()}${nextBtn(S.round >= S.set.rounds ? 'النتيجة النهائية' : 'الجولة التالية')}`; },
  end() {
    const r = ranked(), hi = r[0]?.score, lo = r[r.length - 1]?.score, mt = Math.max(0, ...r.map((p) => p.tricks | 0));
    const title = (c, t, ps, note, d) => ps.length ? `<section class="ttl ${c}" style="--d:${d}s"><p>${t}</p><div class="tf">${ps.slice(0, 4).map((p) => mask(p.av)).join('')}${c === 'top1' ? `<img class="cup" src="trophy.webp" width="232" height="480" alt="كأس الدماغ الذهبي">` : ''}${c === 'dumb' ? `<img class="cup" src="poop.webp" width="249" height="640" alt="جائزة الأغبى">` : ''}</div><h2>${ps.map((p) => esc(p.name)).join(' و')}</h2><small>${note}</small></section>` : '';
    return `${away()}${title('top1', 'المثقف صاحب لقب دكتور الحياة هو...', r.filter((p) => p.score === hi), 'النقاط: ' + (hi | 0), .2)}
    <div class="two">${title('dumb', 'أغبى واحد هو...', lo < hi ? r.filter((p) => p.score === lo) : [], 'النقاط: ' + (lo | 0), 1.6)}${title('liar', 'وأكبر كذاب هو...', mt ? r.filter((p) => (p.tricks | 0) === mt) : [], 'نقاط من الخداع: ' + mt, 3)}</div>${rank()}
    ${eng ? '<button class="btn push" data-do="again">لعبة جديدة</button>' : '<p class="center push">ننتظر المضيف ليبدأ لعبة جديدة.</p>'}<button class="ghost" data-do="home">خروج</button>`;
  },
};

let dragging = false;
const pct = (k, v) => ((v - LIMITS[k].min) / (LIMITS[k].max - LIMITS[k].min)) * 100 + '%';
function render(force) {
  const scr = !room ? 'home' : !S ? 'wait' : S.phase;
  const rest = !S ? [Date.now() - joinedAt > 12000] : scr === 'lobby' ? [S.players, S.set] : scr === 'write' ? [S.done.includes(ME.id), S.rej?.[ME.id], my.ans, my.n] : scr === 'vote' ? [my.vote, S.done.includes(ME.id), S.players.filter((p) => p.on).every((p) => S.done.includes(p.id))] : scr === 'score' || scr === 'end' ? [S.gid] : [S.picker];
  const k = JSON.stringify([scr, S?.round, S?.gid, muted, rest]);
  if (S && !P(ME.id) && lastSeen - joinedAt > 20000) { leave(); toast('خرجت من الغرفة'); history.replaceState(null, '', location.pathname + location.search); return render(); }
  if (k === key && !force) { const s = $('#strip'); if (s && S) { const n = document.createElement('div'); n.innerHTML = strip(); if (n.innerHTML !== s.outerHTML) s.replaceWith(n.firstChild); } return; }
  if (dragging && scr === 'lobby') return;
  dragging = false; key = k;
  const fresh = lastPhase !== scr + S?.round; lastPhase = scr + S?.round;
  document.body.dataset.p = scr; 
  const y = scrollY;
  const draft = $('#ans'); if (draft) my.draft = draft.value;
  app.innerHTML = V[scr](); app.classList.toggle('enter', fresh && scr !== 'reveal');
  if (fresh) {
    scrollTo(0, 0);
    if (scr === 'write') { beep(SFX.go); if (matchMedia('(hover:hover)').matches) $('#ans')?.focus(); }
    if (scr === 'pick' && S.picker === ME.id) navigator.vibrate?.(120);
    if (scr === 'vote') beep(SFX.show);
    if (scr === 'reveal') { const r = S.round, { at, end } = plan(); [...at, end].forEach((d, i) => setTimeout(() => { if (S?.phase !== 'reveal' || S.round !== r) return; beep(i < at.length ? SFX.show : SFX.truth); app.querySelectorAll('.rv')[i]?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, d * 1000)); }
    if (scr === 'end') { beep(SFX.win); confetti(); }
  } else scrollTo(0, y);
  clock();
}
function confetti() { for (let i = 0; i < 50; i++) { const e = document.createElement('i'); e.className = 'conf'; e.style.cssText = `left:${Math.random() * 98}vw;background:${AVC[i % 8]};animation-duration:${2 + Math.random() * 2.5}s;animation-delay:${Math.random()}s`; document.body.append(e); setTimeout(() => e.remove(), 6000); } }

/* ---------- الأزرار ---------- */
const hashRoom = () => (latinDigits(location.hash).match(/^#(\d{4}|\d{6})$/) || [])[1] || '';
function named() { const n = $('#name').value.trim(); if (!n) { toast('اكتب اسمك أولًا'); $('#name').focus(); return false; } ME.name = n.slice(0, 14); store.set('name' + tab, ME.name); store.set('av' + tab, ME.av); return true; }
function goHome(msg) { if (eng) store.set('host', null); leave(1); $('#out').close(); $('#prof').close(); history.replaceState(null, '', location.pathname + location.search); render(true); if (msg) toast(msg); }
function askOut() {
  const many = S.players.length > 1, t = eng ? (many ? 'أنت المضيف، فإذا خرجت تنتهي اللعبة للجميع.' : 'ستنتهي هذه اللعبة.') : `يكمل الباقون بدونك. نقاطك محفوظة، ويمكنك العودة بالرمز ${esc(room)}.`;
  $('#out').innerHTML = `<div class="pf"><h2>هل تخرج من اللعبة؟</h2><p>${t}</p><button class="btn" data-x="0" autofocus>أكمل اللعب</button><button class="ghost" data-x="1">نعم، اخرج</button></div>`;
  if (!$('#out').open) $('#out').showModal();
}
$('#out').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b?.dataset.x === '1') goHome(); else if (b || e.target.id === 'out') $('#out').close(); });
const DO = {
  av() { const g = $('#faces'); g.hidden = !g.hidden; $('.avb').setAttribute('aria-expanded', !g.hidden); },
  face(b) { ME.av = isPic(b.dataset.n) ? b.dataset.n : +b.dataset.n; store.set('av' + tab, ME.av); $('.avb .mask').outerHTML = mask(ME.av); app.querySelectorAll('[data-do=face]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.n === String(ME.av))); },
  bigqr(b) { bigQR(b.innerHTML, room); },
  scan() { if (named()) openScan((c) => { beep(SFX.go); enter(c, false); }); },
  addpic() { const f = $('#pick'); f.value = ''; f.onchange = () => { if (f.files[0]) openCrop(f.files[0], (h, d) => { if (!mine.some((p) => p.h === h)) mine = [{ h, d }, ...mine].slice(0, 40); store.set('pics' + tab, mine); $('#mine').innerHTML = mineHtml(); DO.face({ dataset: { n: h } }); toast('حُفظت! اقطع وجهًا آخر، أو أغلق'); }); }; f.click(); },
  delpic(b) { const h = b.dataset.n; mine = mine.filter((p) => p.h !== h); store.set('pics' + tab, mine); if (ME.av === h) DO.face({ dataset: { n: '64' } }); $('#mine').innerHTML = mineHtml(); },
  create() { if (named()) enter(String(crypto.getRandomValues(new Uint32Array(1))[0] % 9000 + 1000), true); },
  join(b) { if (named()) enter(b.dataset.c, false); },
  joincode() { const c = latinDigits($('#code').value).replace(/\D/g, ''); if (c.length !== 4) return toast('الرمز من 4 أرقام'); if (named()) enter(c, false); },
  nohash() { ME.name = $('#name').value; history.replaceState(null, '', location.pathname + location.search); render(true); },
  home() { const mid = S && !['lobby', 'end'].includes(S.phase); if (mid || (eng && S?.players.length > 1)) askOut(); else goHome(); },
  async install() {
    if (inst) { const e = inst; inst = null; e.prompt(); await e.userChoice; return; }
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), h = $('#dlhow');
    h.textContent = ios ? 'في آيفون: اضغط زر المشاركة في المتصفح، ثم اختر «إضافة إلى الشاشة الرئيسية».' : 'افتح قائمة المتصفح، ثم اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».';
    h.hidden = false; h.scrollIntoView({ block: 'center', behavior: 'smooth' });
  },
  mute() { muted = !muted; store.set('mute', muted); render(true); },
  async share() { const d = { title: 'لينوش', text: 'العب معي لينوش! رمز الغرفة: ' + room, url: link() }; try { if (navigator.share) return await navigator.share(d); } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(link()); toast('نُسخ الرابط'); } catch { prompt('انسخ الرابط:', link()); } },
  cat(b) { const c = eng.set.cats, i = b.dataset.id; eng.configure({ cats: c.includes(i) ? c.filter((x) => x !== i) : [...c, i] }); store.set('set', eng.set); },
  all() { const a = Object.keys(CATS); eng.configure({ cats: eng.set.cats.length === a.length ? [] : a }); store.set('set', eng.set); },
  kick(b) { eng.kick(b.dataset.id); }, start() { eng.start(); }, skip() { eng.skip(); }, again() { eng.again(); },
  pick(b) { my.pick = b.dataset.id; push(); },
  who(b) { profile(b.dataset.id); },
  vote(b) { if (my.vote !== undefined) return; if (S.liars?.includes(ME.id) && my.ans && same(S.opts[+b.dataset.i], my.ans)) return toast('لا يمكنك اختيار هذا، اختر غيره'); my.vote = +b.dataset.i; push(); render(); },
};
app.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) { beep(SFX.tap); DO[b.dataset.do](b); } });
app.addEventListener('submit', (e) => { e.preventDefault(); let t = $('#ans').value.trim(); if (!norm(t)) return toast('اكتب كذبة أولًا');
  /* كذبة بشكل مختلف عن الجواب تفضح نفسها، فنطلب الشكل نفسه */
  const k = S.q.s, L = /[a-z\u00C0-\u024F]/i.test(t), A = /[\u0600-\u065F\u066E-\u06EF]/.test(t);
  if (k === 'n') { t = latinDigits(t).replace(/\s/g, ''); if (!/^-?\d+$/.test(t)) return toast('اكتب رقمًا فقط، بلا كلمات'); }
  if (k === 'l') { if (!L || A) return toast('اكتب كذبتك بالحروف اللاتينية ABC'); t = t.replace(/(^|\s)(\p{Ll})/gu, (m) => m.toUpperCase()); }
  if (k === 'a' && L) return toast('اكتب كذبتك بالعربية');
  my.ans = t; my.n = (my.n || 0) + 1; store.set('my' + tab, { g: S.gid, r: S.round, ans: t }); document.activeElement?.blur(); push(); render(); });
/* بعد الرقم الرابع يدخل الغرفة مباشرة */
app.addEventListener('input', (e) => { if (e.target.id === 'code' && latinDigits(e.target.value).replace(/\D/g, '').length === 4 && $('#name').value.trim()) { e.target.blur(); DO.joincode(); } });
/* شريط السحب: الرقم يتغير أثناء السحب، ويُرسل للجميع عند الإفلات */
app.addEventListener('input', (e) => { const r = e.target; if (r.type !== 'range') return; dragging = true; $('#v_' + r.dataset.k).textContent = r.value; r.style.setProperty('--p', pct(r.dataset.k, r.value)); });
app.addEventListener('change', (e) => { const r = e.target; if (r.type !== 'range') return; dragging = false; eng.configure({ [r.dataset.k]: +r.value }); store.set('set', eng.set); });
app.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'code') DO.joincode(); });
window.addEventListener('hashchange', () => { if (hashRoom() !== room) { if (room) leave(); render(true); } });

/* إذا حدّث المضيف الصفحة تعود الغرفة كما كانت، واللاعب يعود إليها أيضًا */
const saved = store.get('host'), h0 = hashRoom();
if (h0 && saved?.d?.code === h0 && saved.d.hostId === ME.id && Date.now() - saved.at < 7200000) enter(h0, true, saved.d);
else render();
