/* ماسح رمز الغرفة داخل التطبيق. لا يفتح أي رابط: يأخذ منه رقم الغرفة فقط. */
const codeFrom = (t) => { t = latinDigits(String(t || '')).trim(); const m = t.match(/^(\d{4}|\d{6})$/) || (t.startsWith(location.origin + location.pathname) && t.match(/#(\d{4}|\d{6})$/)); return m ? m[1] : ''; };
let jsqrP; const loadJsQR = () => jsqrP ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/jsqr.min.js?v=1'; s.onload = ok; s.onerror = () => { jsqrP = null; no(); }; document.head.append(s); });
const qrCanvas = document.createElement('canvas'), qrCtx = qrCanvas.getContext('2d', { willReadFrequently: true });
async function jsRead(src, w, h, size) { await loadJsQR(); const k = Math.min(1, size / Math.max(w, h)); qrCanvas.width = w * k; qrCanvas.height = h * k; qrCtx.drawImage(src, 0, 0, qrCanvas.width, qrCanvas.height); const r = jsQR(qrCtx.getImageData(0, 0, qrCanvas.width, qrCanvas.height).data, qrCanvas.width, qrCanvas.height, { inversionAttempts: 'dontInvert' }); return r ? [r.data] : []; }
async function openScan(onCode) {
  const dlg = document.getElementById('scan'), HINT = 'أبعد الهاتف قليلًا (نحو 25 سم) حتى تتضح الصورة';
  let stream, live = true, warned = 0, cams = [], at = -1, run = 0, det = null;
  dlg.innerHTML = `<div class="pf"><h2>امسح رمز الغرفة</h2><p class="muted" id="sm">${HINT}</p><div class="cam"><video id="sv" playsinline muted></video><i></i></div>
  <label class="zm" id="szb" hidden>تقريب<input type="range" id="sz"></label>
  <div class="row"><button class="ghost grow" id="sw" hidden>الصورة ضبابية؟ بدّل الكاميرا</button></div><button class="ghost" id="sp">التقط صورة للرمز بدلًا من ذلك</button><input type="file" id="sf" accept="image/*" capture="environment" hidden><button class="ghost" id="sx">إغلاق</button></div>`;
  const $d = (s) => dlg.querySelector(s), v = $d('#sv'), msg = (t) => { $d('#sm').textContent = t; };
  const kill = () => { stream?.getTracks().forEach((t) => t.stop()); stream = null; };
  const done = (code) => { navigator.vibrate?.(80); dlg.close(); onCode(code); };
  dlg.onclose = () => { live = false; kill(); }; $d('#sx').onclick = () => dlg.close(); dlg.showModal();
  try { if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) det = new BarcodeDetector({ formats: ['qr_code'] }); } catch {}

  /* كاميرا الهاتف نفسها تركّز أفضل: نقرأ الرمز من صورة ملتقطة */
  $d('#sp').onclick = () => $d('#sf').click();
  $d('#sf').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; msg('نقرأ الصورة...'); const u = URL.createObjectURL(f), im = new Image();
    try { im.src = u; await im.decode(); let got = []; if (det) try { got = (await det.detect(im)).map((b) => b.rawValue); } catch {} for (const s of [900, 1500, 500]) if (!got.some(codeFrom)) got = got.concat(await jsRead(im, im.naturalWidth, im.naturalHeight, s)); const c = got.map(codeFrom).find(Boolean); if (c) return done(c); msg('لم نجد الرمز في الصورة. جرّب صورة أوضح.'); } catch { msg('تعذّر فتح الصورة'); } finally { URL.revokeObjectURL(u); }
  };

  /* التركيز المستمر والتقريب إن كانت العدسة تدعمهما */
  async function tune(track) {
    const c = track.getCapabilities?.() || {}, set = async (o) => { try { await track.applyConstraints({ advanced: [o] }); } catch {} };
    if (c.focusMode?.includes('continuous')) await set({ focusMode: 'continuous' });
    const z = $d('#sz'); $d('#szb').hidden = !c.zoom || c.zoom.max <= c.zoom.min;
    if (!$d('#szb').hidden) { const hi = Math.min(c.zoom.max, Math.max(c.zoom.min, 1) * 5), go = (n) => { z.style.setProperty('--p', (n - c.zoom.min) / (hi - c.zoom.min) * 100 + '%'); return set({ zoom: n }); }; z.min = c.zoom.min; z.max = hi; z.step = c.zoom.step || .1; const s = Math.min(hi, Math.max(c.zoom.min, 1.8)); z.value = s; z.oninput = () => go(+z.value); await go(s); }
    $d('.cam').onclick = async () => { if (c.focusMode?.includes('single-shot')) { await set({ focusMode: 'single-shot' }); setTimeout(() => c.focusMode.includes('continuous') && set({ focusMode: 'continuous' }), 1200); } };
  }
  async function start(id) {
    const me = ++run; kill();
    const size = { width: { ideal: 1920 }, height: { ideal: 1080 } };
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: id ? { deviceId: { exact: id }, ...size } : { facingMode: { ideal: 'environment' }, ...size } });
    if (!live || me !== run) return s.getTracks().forEach((t) => t.stop());
    stream = s; v.srcObject = s; await v.play(); await tune(s.getVideoTracks()[0]);
    if (!cams.length) { const all = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput'), back = all.filter((d) => !/front|user|أمام|face/i.test(d.label)); cams = (back.length ? back : all).map((d) => d.deviceId); at = Math.max(0, cams.indexOf(s.getVideoTracks()[0].getSettings().deviceId)); $d('#sw').hidden = cams.length < 2; }
  }
  $d('#sw').onclick = async () => { at = (at + 1) % cams.length; msg(`الكاميرا ${at + 1} من ${cams.length}`); setTimeout(() => live && msg(HINT), 2000); try { await start(cams[at]); store.set('cam', cams[at]); } catch { msg('هذه الكاميرا لا تعمل، بدّل مرة أخرى'); } };
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw 0;
    const last = store.get('cam', ''); try { await start(last); } catch (e) { if (!last) throw e; store.set('cam', ''); await start(''); }
  } catch (e) { kill(); $d('.cam').hidden = true; return msg(e?.name === 'NotAllowedError' ? 'الكاميرا ممنوعة. التقط صورة للرمز، أو اكتب الأرقام الأربعة.' : 'تعذّر تشغيل الكاميرا. التقط صورة للرمز، أو اكتب الأرقام الأربعة.'); }
  let n = 0;
  while (live) {
    if (v.videoWidth && stream) { let got = []; try { if (det) got = (await det.detect(v)).map((b) => b.rawValue); if (!got.length && (!det || ++n % 4 === 0)) got = await jsRead(v, v.videoWidth, v.videoHeight, n % 8 ? 700 : 1000); } catch {} if (!live) return; const code = got.map(codeFrom).find(Boolean); if (code) return done(code); if (got.length && !warned) { warned = 1; msg('هذا ليس رمز غرفة لينوش'); setTimeout(() => { warned = 0; if (live) msg(HINT); }, 2500); } }
    await new Promise((r) => setTimeout(r, 130));
  }
}
/* تكبير رمز QR ليسهل مسحه من بعيد */
function bigQR(svg, code) { const d = document.getElementById('scan'); d.onclose = null; d.innerHTML = `<div class="pf bq"><div class="bqr">${svg}</div><p class="code">${esc(code)}</p><button class="btn">إغلاق</button></div>`; d.querySelector('button').onclick = () => d.close(); d.showModal(); }
