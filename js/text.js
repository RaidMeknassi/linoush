/* أدوات النص العربي: مقارنة الأجوبة مهما اختلف الإملاء */
const latinDigits = (s) => String(s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
function norm(s) {
  return latinDigits(s).toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/\s+/).filter(Boolean)
    .map((w) => (w.length > 4 && w.startsWith('ال') ? w.slice(2) : w)).join(' ');
}
/* تطابق تام بعد توحيد الإملاء (الهمزات، التاء المربوطة، ال، الأرقام).
   تغيير حرف واحد يُعد كذبة مقبولة: «نقلاوة» فخ لغوي وليست «بقلاوة». */
const same = (a, b) => norm(a) === norm(b);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
