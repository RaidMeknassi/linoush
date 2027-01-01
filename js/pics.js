/* صورك الخاصة: تُحفظ في هاتفك فقط، وتُرسل مشفّرة إلى لاعبي غرفتك. لا تُنشر في الموقع. */
const PICS = {}, PIC_ID = /^u[0-9a-z]{6,16}$/, PIC_DATA = /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]{40,60000}$/;
const picHash = (s) => { let a = 2166136261, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = (Math.imul(b, 33) ^ c) | 0; } return 'u' + (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const isPic = (v) => typeof v === 'string' && PIC_ID.test(v);
const BLANK = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" fill="#c9b98f"/></svg>');
let askPic = () => {};
/* يقبل الصورة فقط إذا كانت صورة فعلًا وتطابق بصمتها */
function addPic(h, d) {
  if (!isPic(h) || typeof d !== 'string' || !PIC_DATA.test(d) || picHash(d) !== h) return false;
  if (!PICS[h] && Object.keys(PICS).length > 80) return false;
  PICS[h] = d; document.querySelectorAll(`img[data-pic="${h}"]`).forEach((i) => { i.src = d; }); return true;
}
function picImg(h) { if (!PICS[h]) askPic(h); return `<img class="mask" data-pic="${h}" src="${PICS[h] || BLANK}" alt="">`; }

/* ---------- نافذة القص ---------- */
function openCrop(file, onsave) {
  const dlg = document.getElementById('crop'), V = 300, O = 200;
  dlg.innerHTML = `<div class="pf"><h2>قص الصورة</h2><p class="muted">حرّكها بإصبعك، وكبّرها حتى يملأ الوجه المربع.</p><canvas id="cv" width="${V * 2}" height="${V * 2}"></canvas><label class="zm">تكبير<input type="range" id="zm" min="0" max="100" value="0" style="--p:0%"></label>
  <div class="row"><canvas id="cp" width="${O}" height="${O}"></canvas><label class="ck grow"><input type="checkbox" id="bg" checked> أزل الخلفية البيضاء</label></div><button class="btn" id="csave">احفظ الصورة</button><button class="ghost" id="cdone">إغلاق</button></div>`;
  const $c = (s) => dlg.querySelector(s), cv = $c('#cv'), x = cv.getContext('2d'), pv = $c('#cp'), px = pv.getContext('2d', { willReadFrequently: true });
  let img, s, x0, y0, min, max, pend;
  const clampAll = () => { s = Math.min(max, Math.max(min, s)); const w = img.width * s, h = img.height * s; x0 = w > V ? Math.min(0, Math.max(V - w, x0)) : (V - w) / 2; y0 = h > V ? Math.min(0, Math.max(V - h, y0)) : (V - h) / 2; };
  const paint = (c, size) => { const k = size / V; c.clearRect(0, 0, size, size); c.drawImage(img, x0 * k, y0 * k, img.width * s * k, img.height * s * k); };
  function out() {
    paint(px, O); if (!$c('#bg').checked) return;
    const d = px.getImageData(0, 0, O, O), a = d.data, seen = new Uint8Array(O * O), st = []; const w = (i) => { const r = a[i * 4], g = a[i * 4 + 1], b = a[i * 4 + 2], m = Math.min(r, g, b); return a[i * 4 + 3] < 10 || (m > 205 && Math.max(r, g, b) - m < 16); };
    const add = (i) => { if (!seen[i] && w(i)) { seen[i] = 1; st.push(i); } }; for (let i = 0; i < O; i++) { add(i); add(O * (O - 1) + i); add(i * O); add(i * O + O - 1); }
    while (st.length) { const i = st.pop(), c = i % O; if (c) add(i - 1); if (c < O - 1) add(i + 1); if (i >= O) add(i - O); if (i < O * (O - 1)) add(i + O); }
    for (let i = 0; i < O * O; i++) if (seen[i]) a[i * 4 + 3] = 0;
    /* نحذف القصاصات الصغيرة من الصور المجاورة */
    const id = new Int32Array(O * O), sz = [0]; for (let i = 0; i < O * O; i++) { if (id[i] || a[i * 4 + 3] < 10) continue; const k = sz.length; let n = 0; id[i] = k; st.push(i); while (st.length) { const j = st.pop(), c = j % O; n++; for (const t of [c ? j - 1 : -1, c < O - 1 ? j + 1 : -1, j - O, j + O]) if (t >= 0 && t < O * O && !id[t] && a[t * 4 + 3] >= 10) { id[t] = k; st.push(t); } } sz.push(n); }
    const big = Math.max(...sz); for (let i = 0; i < O * O; i++) if (id[i] && sz[id[i]] < big * .12) a[i * 4 + 3] = 0;
    px.putImageData(d, 0, 0);
  }
  const draw = () => { clampAll(); paint(x, V * 2); const z = $c('#zm'), v = Math.log(s / min) / Math.log(max / min) * 100; z.value = v; z.style.setProperty('--p', v + '%'); clearTimeout(pend); pend = setTimeout(out, 60); };
  const zoom = (n, cx = V / 2, cy = V / 2) => { n = Math.min(max, Math.max(min, n)); x0 = cx - (cx - x0) * n / s; y0 = cy - (cy - y0) * n / s; s = n; draw(); };
  const P = new Map(); let gap = 0; const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * V / r.width, (e.clientY - r.top) * V / r.height]; };
  cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, pos(e)); gap = 0; };
  cv.onpointermove = (e) => { if (!img || !P.has(e.pointerId)) return; const o = P.get(e.pointerId), n = pos(e); P.set(e.pointerId, n); const a = [...P.values()]; if (a.length === 1) { x0 += n[0] - o[0]; y0 += n[1] - o[1]; draw(); } else { const g = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (gap) zoom(s * g / gap, (a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2); gap = g; } };
  cv.onpointerup = cv.onpointercancel = (e) => { P.delete(e.pointerId); gap = 0; };
  cv.onwheel = (e) => { e.preventDefault(); if (img) zoom(s * (e.deltaY < 0 ? 1.12 : .89), ...pos(e)); };
  $c('#zm').oninput = (e) => img && zoom(min * (max / min) ** (e.target.value / 100)); $c('#bg').onchange = () => img && out();
  $c('#cdone').onclick = () => dlg.close();
  $c('#csave').onclick = () => { if (!img) return; clearTimeout(pend); out(); let d = ''; for (const q of [.85, .7, .5]) { d = pv.toDataURL('image/webp', q); if (d.length < 30000) break; } if (!PIC_DATA.test(d)) return toast('الصورة كبيرة، جرّب غيرها'); const h = picHash(d); addPic(h, d); onsave(h, d); };
  const url = URL.createObjectURL(file), im = new Image();
  im.onload = () => { const k = Math.min(1, 2400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); img = c; min = V / Math.max(c.width, c.height); max = min * 14; s = min; x0 = y0 = 0; draw(); };
  im.onerror = () => { dlg.close(); toast('تعذّر فتح هذه الصورة'); }; im.src = url; dlg.showModal();
}
