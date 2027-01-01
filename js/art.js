/* رسوم اللعبة: فنك ماكر وأقنعة اللاعبين، كلها مرسومة بالكود */
const FOX = `<svg viewBox="0 0 220 190" class="fox" aria-hidden="true">
<g class="ear l"><path d="M70 92C40 70 16 34 14 6c34 4 70 34 84 66z" fill="#F2B661"/><path d="M68 80C48 62 32 40 28 22c22 8 44 28 54 48z" fill="#E8735A"/></g>
<g class="ear r"><path d="M150 92c30-22 54-58 56-86-34 4-70 34-84 66z" fill="#F2B661"/><path d="M152 80c20-18 36-40 40-58-22 8-44 28-54 48z" fill="#E8735A"/></g>
<path d="M110 54c38 0 62 24 62 56 0 20-14 34-30 48-10 9-20 20-32 20s-22-11-32-20c-16-14-30-28-30-48 0-32 24-56 62-56z" fill="#F2B661"/>
<path d="M110 120c16-20 42-20 60-4-3 17-16 29-28 42-10 10-20 20-32 20s-22-10-32-20c-12-13-25-25-28-42 18-16 44-16 60 4z" fill="#FFF4DC"/>
<path d="M73 108c5-9 18-9 23 0" fill="none" stroke="#2B1D14" stroke-width="6" stroke-linecap="round"/>
<g class="eye"><ellipse cx="136" cy="106" rx="9" ry="11" fill="#2B1D14"/><circle cx="139" cy="102" r="3" fill="#fff"/></g>
<path d="M124 84c8-6 18-6 25 0" fill="none" stroke="#2B1D14" stroke-width="5" stroke-linecap="round"/>
<ellipse cx="110" cy="142" rx="9" ry="6.500" fill="#2B1D14"/><path d="M92 155c10 10 30 9 38-4" fill="none" stroke="#2B1D14" stroke-width="5" stroke-linecap="round"/></svg>`;

const AVC = ['#F26B4E', '#F7B733', '#35B38A', '#4FA3E3', '#B784E8', '#EF7FA8', '#9CBF3B', '#E0D3B8'];
/* 64 قناعًا: 8 ألوان × 8 وجوه */
function mask(n) {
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
