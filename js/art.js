/* رسوم اللعبة: أقنعة اللاعبين، كلها مرسومة بالكود */
const AVC = ['#F26B4E', '#F7B733', '#35B38A', '#4FA3E3', '#B784E8', '#EF7FA8', '#9CBF3B', '#E0D3B8'];
/* 64 قناعًا مرسومًا (0-63)، ثم 21 وجهًا من مجلد avatars (64-84) */
const FACES = 21;
/* شخصيات ثلاثية الأبعاد (85 وما بعدها) ورقصاتها، بنفس ترتيب js/chars.min.js */
const CHAR_NAMES = ['الفنك', 'الطارقي', 'الطباخة', 'رائد الفضاء', 'القرصان', 'الروبوت', 'النينجا', 'الملكة', 'لاعب الكرة', 'الساحر', 'البغل', 'الجدة', 'الأشقر'];
const DANCE_NAMES = ['الراي', 'القبائلي', 'العلاوي', 'الروبوت', 'النطّة', 'الديسكو', 'الموجة', 'الدوّامة', 'سالسا', 'تشارلستون', 'الروسية', 'مون ووك', 'بريك دانس', 'الهندية', 'الدجاجة', 'لامبادا'];
function mask(n) {
  if ((n | 0) >= 85) return `<img class="mask" src="chars/${Math.min(n | 0, 84 + CHAR_NAMES.length) - 85}.webp" alt="">`;
  if ((n | 0) >= 64) return `<img class="mask" src="avatars/${Math.min(n | 0, 63 + FACES) - 64}.webp?v=2" alt="">`;
  n = (n | 0) & 63;
  const c = AVC[n & 7], f = n >> 3, k = '#21180F';
  const ears = ['<path d="M14 36 8 6l26 14zM66 36l6-30-26 14z"/>', '<circle cx="17" cy="20" r="12"/><circle cx="63" cy="20" r="12"/>',
    '<rect x="17" y="-2" width="14" height="36" rx="7"/><rect x="49" y="-2" width="14" height="36" rx="7"/>', '<path d="M40 2l8 20H32z"/>'][f & 3];
  const eyes = [
    `<circle cx="28" cy="44" r="5"/><circle cx="52" cy="44" r="5"/>`,
    `<path d="M21 45q7-9 14 0M45 45q7-9 14 0" fill="none" stroke="${k}" stroke-width="4" stroke-linecap="round"/>`,
    `<circle cx="28" cy="44" r="5"/><path d="M45 44h14" stroke="${k}" stroke-width="4" stroke-linecap="round"/>`,
    `<path d="M18 38h44v6a10 10 0 0 1-20 2h-4a10 10 0 0 1-20-2z"/>`][(f + (f >> 2)) & 3];
  const mouth = [`<path d="M32 59q8 7 16 0" fill="none" stroke="${k}" stroke-width="4" stroke-linecap="round"/>`, `<path d="M31 57h18q-1 10-9 10t-9-10z"/>`][(f >> 2) & 1];
  return `<svg viewBox="0 -4 80 84" class="mask" aria-hidden="true"><g fill="${c}">${ears}<rect x="8" y="16" width="64" height="60" rx="26"/></g><g fill="${k}">${eyes}${mouth}</g></svg>`;
}
