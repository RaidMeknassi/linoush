/* ماسح رمز الغرفة داخل التطبيق. لا يفتح أي رابط: يأخذ منه رقم الغرفة فقط. */
const codeFrom = (t) => { t = latinDigits(String(t || '')).trim(); const m = t.match(/^(\d{6})$/) || (t.startsWith(location.origin + location.pathname) && t.match(/#(\d{6})$/)); return m ? m[1] : ''; };
let jsqrP; const loadJsQR = () => jsqrP ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/jsqr.min.js?v=1'; s.onload = ok; s.onerror = () => { jsqrP = null; no(); }; document.head.append(s); });
async function openScan(onCode) {
  const dlg = document.getElementById('scan'); let stream, live = true, warned = 0;
  dlg.innerHTML = '<div class="pf"><h2>امسح رمز الغرفة</h2><p class="muted" id="sm">وجّه الكاميرا إلى الرمز في هاتف المضيف</p><div class="cam"><video id="sv" playsinline muted></video><i></i></div><button class="ghost" id="sx">إغلاق</button></div>';
  const v = dlg.querySelector('#sv'), msg = (t) => { dlg.querySelector('#sm').textContent = t; };
  const stop = () => { live = false; stream?.getTracks().forEach((t) => t.stop()); stream = null; };
  dlg.onclose = stop; dlg.querySelector('#sx').onclick = () => dlg.close(); dlg.showModal();
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw 0;
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
    if (!live) return stream.getTracks().forEach((t) => t.stop());
    v.srcObject = stream; await v.play();
  } catch (e) { stop(); dlg.querySelector('.cam').hidden = true; return msg(e?.name === 'NotAllowedError' ? 'الكاميرا ممنوعة. اسمح بها من إعدادات التطبيق أو المتصفح، أو اكتب الرمز بيدك.' : 'تعذّر تشغيل الكاميرا. اكتب الرمز بيدك.'); }
  let det = null; try { if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) det = new BarcodeDetector({ formats: ['qr_code'] }); } catch {}
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  const read = async () => {
    if (det) try { return (await det.detect(v)).map((b) => b.rawValue); } catch { det = null; }
    await loadJsQR(); const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight)); c.width = v.videoWidth * k; c.height = v.videoHeight * k; x.drawImage(v, 0, 0, c.width, c.height); const r = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' }); return r ? [r.data] : [];
  };
  while (live) {
    if (v.videoWidth) { let got = []; try { got = await read(); } catch {} if (!live) return; const code = got.map(codeFrom).find(Boolean); if (code) { navigator.vibrate?.(80); dlg.close(); return onCode(code); } if (got.length && !warned) { warned = 1; msg('هذا ليس رمز غرفة لينوش'); setTimeout(() => { warned = 0; if (live) msg('وجّه الكاميرا إلى الرمز في هاتف المضيف'); }, 2500); } }
    await new Promise((r) => setTimeout(r, 140));
  }
}
