/* شخصيات لينوش ثلاثية الأبعاد ورقصاتها. كل شيء مرسوم بالكود، بلا ملفات نماذج. */
import { WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, SphereGeometry, CapsuleGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, LatheGeometry, ExtrudeGeometry, Shape, Vector2, Vector3, HemisphereLight, DirectionalLight, Box3, DoubleSide, SRGBColorSpace, ACESFilmicToneMapping, CanvasTexture, Quaternion, PMREMGenerator } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import CLIPS from './clips.json';

const PI = Math.PI, mats = {};
const M = (c, o) => { const k = c + JSON.stringify(o || ''); return mats[k] ||= new MeshStandardMaterial({ color: c, roughness: .5, metalness: 0, ...o }); };
const mesh = (g, c, o) => new Mesh(g, typeof c === 'object' ? c : M(c, o));
const put = (p, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); p.add(m); return m; };
const S = (r, c, o) => mesh(new SphereGeometry(r, 40, 28), c, o);
const ell = (x, y, z, c, o) => { const m = S(1, c, o); m.scale.set(x, y, z); return m; };
const cap = (r, l, c, o) => mesh(new CapsuleGeometry(r, l, 10, 22), c, o);
const cyl = (a, b, h, c, o) => mesh(new CylinderGeometry(a, b, h, 40), c, o);
const cone = (r, h, c, o) => mesh(new ConeGeometry(r, h, 40), c, o);
const tor = (r, t, c, arc = 2 * PI, o) => mesh(new TorusGeometry(r, t, 14, 44, arc), c, o);
const lathe = (pts, c, o) => mesh(new LatheGeometry(pts.map((p) => new Vector2(...p)), 44), c, { side: DoubleSide, ...o });
const R = .84; /* نصف قطر الرأس */
/* يضع شيئًا على سطح الرأس: خط الطول a وخط العرض b */
function on(h, m, a, b, r = R) { const v = new Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); const g = new Group(); g.position.copy(v).multiplyScalar(r); g.lookAt(v.multiplyScalar(9)); g.add(m); h.add(g); return g; }
const starGeo = (r, d = .05) => { const s = new Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, q = i % 2 ? r * .45 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return new ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 }); };

/* ملامح الوجه */
function eyes(h, { b = .06, a = .33, r = .15, iris = '#1d1410', lid, sclera = '#ffffff' } = {}) {
  for (const s of [-1, 1]) { const g = on(h, new Group(), s * a, b); put(g, ell(r, r * 1.18, .06, sclera, { roughness: .25 })); put(g, ell(r * .56, r * .68, .05, iris, { roughness: .15 }), -s * r * .12, 0, .035); put(g, S(r * .17, '#ffffff', { roughness: .1, emissive: '#ffffff', emissiveIntensity: .5 }), r * .16, r * .28, .085); if (lid) put(g, ell(r * 1.1, r * .55, .085, lid), 0, r * .85, 0); }
}
const brows = (h, c, { b = .36, a = .34, tilt = .15, w = .17, t = .038 } = {}) => { for (const s of [-1, 1]) { const m = cap(t, w, c); m.rotation.z = PI / 2 + s * tilt; on(h, m, s * a, b, R + .01); } };
const smile = (h, c = '#5b1c14', { b = -.25, r = .2, t = .027 } = {}) => { const m = tor(r, t, c, PI * .8); m.rotation.z = PI * 1.1; m.position.y = r * .6; on(h, m, 0, b, R + .005); };
function grin(h, { b = -.34, w = .27 } = {}) { const g = new Group(); const s = new Shape(); s.moveTo(-w, .06); s.quadraticCurveTo(0, .02, w, .06); s.quadraticCurveTo(w * .8, -w * .85, 0, -w * .85); s.quadraticCurveTo(-w * .8, -w * .85, -w, .06); const k = mesh(new ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, curveSegments: 20 }), '#4a0f12'); k.position.z = -.045; g.add(k); put(g, ell(w * .5, w * .24, .03, '#e5575f'), 0, -w * .52, .01); const t = cap(.034, w * 1.15, '#ffffff'); put(g, t, 0, .012, .008, 0, 0, PI / 2); on(h, g, 0, b, R + .01); }
const nose = (h, c, x = .1, y = .1, z = .12, b = -.08) => on(h, ell(x, y, z, c), 0, b, R + .03);
const ears = (h, c, inn) => { for (const s of [-1, 1]) { put(h, ell(.1, .19, .15, c), s * R * .98, -.04, 0); put(h, ell(.05, .12, .1, inn), s * (R + .05), -.04, .04); } };
const cheeks = (h, c = '#f08a78') => { for (const s of [-1, 1]) on(h, ell(.12, .085, .02, c, { roughness: .8 }), s * .58, -.17, R - .002); };
function stache(h, c, { b = -.2, w = .2 } = {}) { const g = new Group(); for (const s of [-1, 1]) { put(g, ell(w, .075, .07, c), s * w * .8, -.01, 0, 0, 0, -s * .28); put(g, ell(.07, .045, .045, c), s * w * 1.72, .03, 0, 0, 0, s * .7); } on(h, g, 0, b, R + .03); }
const hairCap = (h, c, { cut = .52, r = R + .05, tilt = -.35, sy = 1 } = {}) => { const m = mesh(new SphereGeometry(r, 44, 24, 0, 2 * PI, 0, PI * cut), c, { side: DoubleSide, roughness: .6 }); m.rotation.x = tilt; m.scale.y = sy; h.add(m); return m; };
const curls = (h, c, n, { r = .19, minB = .1, back = true } = {}) => { for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * (1.15), a = i * 2.39996, b = Math.asin(Math.max(-1, Math.min(1, y))); const z = Math.cos(a) * Math.cos(b); if (z > .35 && b < .62) continue; if (b < minB && z > -.1) continue; on(h, S(r * (.85 + (i * 7 % 5) * .07), c, { roughness: .7 }), a, b, R + .04); } };

/* الهيكل: مفاصل تتحرك */
function rig(o) {
  const r = { root: new Group(), hips: new Group(), torso: new Group(), head: new Group() };
  r.root.add(r.hips); r.hips.add(r.torso);
  const sk = o.skin, sh = o.shirt, sl = o.sleeve || sh, pa = o.pants, ha = o.hand || sk;
  put(r.hips, ell(.33, .24, .27, pa), 0, .02, 0);
  const body = lathe([[.001, 0], [.3, 0], [.345, .1], [.335, .28], [.29, .5], [.22, .66], [.1, .74], [.001, .75]], sh, { side: 2 }); body.scale.z = .84; r.torso.add(body); r.body = body;
  put(r.torso, cyl(.12, .14, .16, sk), 0, .76, 0);
  put(r.torso, r.head, 0, .78 + R * .9, 0); r.head.add(o.noHead ? new Group() : Object.assign(S(R, sk), {})); if (!o.noHead) r.head.children[0].scale.set(1, .97, .96);
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    const a = r['a' + k] = new Group(), e = r['e' + k] = new Group(), l = r['l' + k] = new Group(), n = r['k' + k] = new Group();
    put(r.torso, a, s * .29, .55, 0); put(a, cap(.105, .32, sl), 0, -.2, 0); put(a, e, 0, -.42, 0); put(e, cap(.09, .27, o.bare ? sk : sl), 0, -.15, 0);
    const hd = put(e, ell(.14, .155, .135, ha), 0, -.39, 0); put(hd, ell(.38, .62, .38, ha), -s * .55, .3, .62); if (o.cuff) put(e, tor(.1, .035, o.cuff), 0, -.21, 0, PI / 2);
    put(r.hips, l, s * .17, -.04, 0); put(l, cap(.135, .2, pa), 0, -.15, 0); put(l, n, 0, -.36, 0); put(n, cap(.115, .2, o.sock || pa), 0, -.13, 0);
    const f = put(n, new Group(), 0, -.36, .05); put(f, ell(.15, .12, .235, o.shoe), 0, .02, .04); put(f, ell(.155, .045, .24, o.sole || '#ffffff'), 0, -.07, .04); r['f' + k] = f;
  }
  return r;
}
const belt = (r, c, b = '#f7c948') => { put(r.torso, tor(.325, .05, c), 0, .06, 0, PI / 2).scale.y = .86; put(r.torso, ell(.085, .07, .04, b, { metalness: .5, roughness: .3 }), 0, .06, .31); };
const skirt = (r, c, w = .6, len = .62, trim) => { const m = lathe([[.3, .12], [.34, 0], [w * .8, -len * .6], [w, -len]], c); put(r.hips, m, 0, .06, 0); if (trim) put(r.hips, tor(w, .035, trim), 0, .06 - len, 0, PI / 2); return m; };

/* ---------- الشخصيات ---------- */
export const CHARS = [
  ['الفنك', () => { const c = '#eeb061', w = '#fff3dc', r = rig({ skin: c, shirt: '#1f8f7a', pants: '#8a4b2a', shoe: '#f26b4e', bare: 1, hand: w }), h = r.head;
    for (const s of [-1, 1]) { const e = new Group(); const o = cone(.36, 1.15, c); o.scale.z = .45; put(e, o, 0, .5, 0); const i = cone(.23, .85, '#f08f7a'); i.scale.z = .3; put(e, i, 0, .42, .1); put(h, e, s * .56, .58, -.02, 0, 0, -s * .5); }
    on(h, ell(.42, .3, .17, w), 0, -.36, R - .05); for (const s of [-1, 1]) on(h, ell(.25, .22, .06, w), s * .5, -.2, R - .04); eyes(h, { r: .16 }); brows(h, '#8a4b2a', { tilt: -.2 }); on(h, ell(.1, .075, .07, '#2b1d14', { roughness: .2 }), 0, -.24, R + .12); smile(h, '#5b2a18', { b: -.44, r: .14 });
    const t = new Group(); put(t, ell(.19, .44, .19, c), 0, .3, 0); put(t, ell(.14, .2, .14, w), 0, .66, 0); put(r.hips, t, 0, .05, -.28, -.95); r.tail = t; put(r.torso, tor(.2, .07, '#f7b733'), 0, .66, 0, PI / 2); return r; }],
  ['الطارقي', () => { const b = '#2446b8', d = '#17307f', r = rig({ skin: '#8a5532', shirt: b, sleeve: d, pants: d, shoe: '#7a4a24', sole: '#3a2414' }), h = r.head;
    const wr = (a, rx, rz, y, t = .17) => { const m = tor(R * .93, t, a); m.scale.z = 1.25; put(h, m, 0, y, 0, PI / 2 + rx, rz, 0); }; wr(b, -.12, 0, .36); wr(d, .05, .1, .56, .16); wr(b, -.1, -.1, .74, .15); put(h, ell(.66, .36, .66, d), 0, .8, 0);
    const v = mesh(new SphereGeometry(R + .06, 44, 20, 0, 2 * PI, PI * .6, PI * .4), b, { side: DoubleSide }); h.add(v); put(h, tor(R * .97, .08, d), 0, -.28, .02, PI / 2); eyes(h, { b: .03, r: .14, iris: '#2a1608' }); brows(h, '#1d110a', { b: .24, tilt: -.12, t: .045 });
    put(h, ell(.3, .5, .1, d), -.42, -.62, -.62, .3); const m = skirt(r, b, .56, .6, '#f7c948'); m.material = M(b, { side: DoubleSide }); const dm = mesh(starGeo(.13, .04), '#f7c948', { metalness: .6, roughness: .3 }); put(r.torso, dm, 0, .42, .3, -.15); return r; }],
  ['الطباخة', () => { const w = '#fbfaf5', r = rig({ skin: '#f2bd94', shirt: w, pants: '#3a4a63', shoe: '#22262e', cuff: '#e2473f' }), h = r.head; ears(h, '#f2bd94', '#e59c78'); hairCap(h, '#6b3317', { cut: .56, tilt: -.5 }); for (const s of [-1, 1]) { put(h, S(.25, '#6b3317'), s * .88, -.38, -.1); put(h, tor(.13, .05, '#e2473f'), s * .84, -.2, -.08, PI / 2); }
    put(h, cyl(.6, .56, .42, w), 0, .82, -.05, -.08); for (let i = 0; i < 7; i++) put(h, S(.34, w), Math.cos(i * 2 * PI / 7) * .42, 1.2, Math.sin(i * 2 * PI / 7) * .42 - .08); put(h, S(.46, w), 0, 1.3, -.08); put(h, tor(.585, .045, '#e2473f'), 0, .68, -.04, PI / 2 - .08);
    eyes(h); brows(h, '#6b3317', { tilt: -.15 }); nose(h, '#e9a57c', .09, .08, .09); cheeks(h); grin(h, { w: .22 }); put(r.torso, tor(.19, .075, '#e2473f'), 0, .68, 0, PI / 2); for (const s of [-1, 1]) for (const y of [.22, .4]) put(r.torso, S(.035, '#e2473f'), s * .1, y, .3 - y * .05); put(r.hips, lathe([[.345, .08], [.36, -.05], [.4, -.34]], '#f7b733'), 0, 0, 0); return r; }],
  ['رائد الفضاء', () => { const w = '#f1f3f7', r = rig({ skin: '#a86b42', shirt: w, pants: w, shoe: '#f26b4e', hand: '#f26b4e', cuff: '#2a3350' }), h = r.head; hairCap(h, '#1c1310', { cut: .5, tilt: -.45 }); eyes(h); brows(h, '#1c1310'); nose(h, '#96592f'); grin(h); ears(h, '#a86b42', '#8d5430');
    const gl = S(R + .27, M('#bfe6ff', { transparent: true, opacity: .2, roughness: .05, depthWrite: false })); gl.renderOrder = 3; h.add(gl); const sh = mesh(new SphereGeometry(R + .31, 44, 24, 0, 2 * PI, 0, PI * .5), w, { side: DoubleSide }); sh.rotation.x = -.98; h.add(sh); put(h, tor(R + .27, .075, '#f26b4e'), 0, .03, .02, .6 - .02); for (const s of [-1, 1]) put(h, cyl(.2, .2, .14, '#2a3350'), s * 1.1, 0, -.08, 0, 0, PI / 2);
    put(r.torso, tor(.27, .08, '#2a3350'), 0, .7, 0, PI / 2); const p = put(r.torso, cap(.24, .22, '#c9cfdb'), 0, .38, -.36); p.scale.z = .7; put(r.torso, ell(.17, .12, .05, '#2a3350'), 0, .36, .29); ['#f7b733', '#35b38a', '#e2473f'].forEach((c, i) => put(r.torso, S(.032, c, { emissive: c, emissiveIntensity: .5 }), (i - 1) * .085, .36, .335)); return r; }],
  ['القرصان', () => { const r = rig({ skin: '#e8a877', shirt: '#f5efe0', pants: '#27314a', shoe: '#5a3219', sole: '#2b170b', bare: 1 }), h = r.head; ears(h, '#e8a877', '#d28a5c'); const k = mesh(new SphereGeometry(R + .05, 44, 24, 0, 2 * PI, 0, PI * .42), '#d33434', { side: DoubleSide }); k.rotation.x = -.3; h.add(k); for (let i = 0; i < 9; i++) on(k, S(.05, '#ffffff'), i * .7, .5 + (i % 3) * .3, R + .045); put(h, S(.14, '#d33434'), -.72, .2, -.5); put(h, ell(.1, .28, .05, '#d33434'), -.86, -.06, -.52, 0, 0, -.35);
    eyes(h); on(h, ell(.22, .2, .09, '#16161c'), -.34, .06, R + .01); const st = tor(R + .02, .025, '#16161c'); put(h, st, 0, .08, 0, PI / 2, .1); brows(h, '#3a2010', { tilt: .2 }); nose(h, '#dc9160', .13, .12, .15);
    const be = mesh(new SphereGeometry(R + .07, 40, 20, PI * .02, PI * .96, PI * .63, PI * .3), '#3a2010', { side: DoubleSide, roughness: .8 }); h.add(be); stache(h, '#3a2010', { b: -.26 }); on(h, ell(.13, .05, .05, '#b5473f'), 0, -.41, R + .06); put(h, tor(.1, .025, '#f7c948', 2 * PI, { metalness: .7, roughness: .25 }), .93, -.27, 0, 0, PI / 2);
    for (const y of [.14, .3, .46]) { const q = tor(.34 - Math.max(0, y - .28) * .28, .038, '#d33434'); q.scale.y = .86; put(r.torso, q, 0, y, 0, PI / 2); } belt(r, '#4a2812'); return r; }],
  ['الروبوت', () => { const m = { metalness: .35, roughness: .32 }, g = '#7fd1c6', r = rig({ skin: '#5b6b7c', shirt: g, sleeve: '#5b6b7c', pants: '#5b6b7c', shoe: '#f7b733', hand: '#f7b733', noHead: 1 }), h = r.head;
    const b = mesh(new CapsuleGeometry(.62, .46, 14, 40), g, m); b.rotation.z = PI / 2; b.scale.set(1.12, 1, .95); h.add(b); const f = mesh(new CapsuleGeometry(.44, .5, 14, 40), '#14232e', { roughness: .15 }); f.rotation.z = PI / 2; f.scale.set(1, 1, .4); put(h, f, 0, .02, .47, 0, 0, PI / 2); const L = { emissive: '#62ffe0', emissiveIntensity: 1.1, roughness: .3 };
    for (const s of [-1, 1]) { put(h, ell(.115, .15, .03, '#62ffe0', L), s * .27, .1, .645); put(h, cyl(.17, .2, .16, '#f7b733', m), s * .97, 0, 0, 0, 0, PI / 2); } const mo = tor(.17, .03, '#62ffe0', PI, L); put(h, mo, 0, -.12, .65, 0, 0, PI); put(h, cyl(.03, .03, .42, '#5b6b7c', m), 0, .8, 0); put(h, S(.12, '#f26b4e', { emissive: '#f26b4e', emissiveIntensity: .6 }), 0, 1.05, 0);
    put(r.torso, ell(.17, .13, .05, '#14232e'), 0, .36, .28); put(r.torso, mesh(starGeo(.07, .02), '#62ffe0', L), 0, .36, .33); return r; }],
  ['النينجا', () => { const k = '#2b2f3a', r = rig({ skin: k, shirt: k, pants: k, shoe: '#15171d', sole: '#15171d' }), h = r.head; const f = mesh(new SphereGeometry(R + .012, 44, 16, PI / 2 - .78, 1.56, PI / 2 - .34, .56), '#eeb68c'); h.add(f); eyes(h, { r: .15, b: .05, a: .33 }); brows(h, '#1d1410', { b: .24, tilt: .35, t: .045, a: .3 }); const bd = tor(R + .005, .085, '#e2332f'); bd.scale.z = 1.3; put(h, bd, 0, .36, -.02, PI / 2 + .12).scale.set(.94, .94, 1.3); put(h, S(.12, '#e2332f'), 0, .28, -.84);
    r.flaps = []; for (const s of [-1, 1]) { const q = new Group(); put(q, ell(.075, .36, .03, '#e2332f'), 0, -.32, 0); put(h, q, s * .08, .28, -.88, .5, 0, s * .4); r.flaps.push(q); } belt(r, '#e2332f', '#e2332f'); const sw = new Group(); put(sw, cap(.045, 1.05, '#15171d'), 0, 0, 0); put(sw, cap(.05, .25, '#f7c948'), 0, .68, 0); put(r.torso, sw, 0, .4, -.34, 0, 0, .75); const a = ell(.3, .09, .05, '#e2332f'); return r; }],
  ['الملكة', () => { const g = { metalness: .7, roughness: .25 }, hr = '#2a1712', r = rig({ skin: '#c98a5c', shirt: '#7b2fb0', pants: '#7b2fb0', shoe: '#f7c948', bare: 1 }), h = r.head; hairCap(h, hr, { cut: .56, tilt: -.55 }); put(h, ell(.86, .95, .5, hr), 0, -.36, -.5); for (const s of [-1, 1]) { put(h, ell(.2, .62, .24, hr), s * .84, -.42, -.12); put(h, S(.085, '#3fd0d8', { roughness: .15 }), s * .84, -.5, .22); }
    eyes(h, { lid: '#9a4fc4', iris: '#3a1d10' }); brows(h, hr, { tilt: -.25, t: .03 }); nose(h, '#b97648', .075, .07, .09); on(h, ell(.12, .055, .05, '#c92344'), 0, -.33, R + .01); cheeks(h, '#d9735f');
    put(h, cyl(.5, .46, .2, '#f7c948', g), 0, .84, 0); for (let i = 0; i < 8; i++) { const a = i * PI / 4; put(h, cone(.13, .34, '#f7c948', g), Math.sin(a) * .44, 1.06, Math.cos(a) * .44); put(h, S(.06, i % 2 ? '#e2332f' : '#3fd0d8', { roughness: .15 }), Math.sin(a) * .44, 1.25, Math.cos(a) * .44); } skirt(r, '#8d3cc4', .68, .68, '#f7c948'); put(r.torso, tor(.17, .035, '#f7c948', 2 * PI, g), 0, .68, .02, PI / 2); put(r.torso, S(.06, '#e2332f', { roughness: .15 }), 0, .58, .25); return r; }],
  ['لاعب الكرة', () => { const r = rig({ skin: '#9a6038', shirt: '#ffffff', pants: '#138a4e', shoe: '#e2332f', sock: '#ffffff', bare: 1, cuff: '#138a4e' }), h = r.head; ears(h, '#9a6038', '#7f4c2a'); curls(h, '#17100d', 90, { r: .18, minB: .28 }); hairCap(h, '#17100d', { cut: .45, tilt: -.5 }); eyes(h); brows(h, '#17100d', { tilt: .05 }); nose(h, '#8a5230', .12, .1, .12); grin(h, { w: .26 }); const hb = tor(R + .02, .05, '#138a4e'); put(h, hb, 0, .42, .0, PI / 2 + .1).scale.set(.93, .93, 1.4);
    const sd = mesh(new SphereGeometry(.35, 30, 20, -PI / 2, PI), '#138a4e'); const st = cap(.05, .42, '#138a4e'); put(r.torso, st, 0, .32, .27, -.1); put(r.torso, mesh(starGeo(.07, .02), '#e2332f'), .15, .46, .245, -.2, .3); return r; }],
  ['الساحر', () => { const p = '#33308f', r = rig({ skin: '#f0c3a0', shirt: p, pants: p, shoe: '#6b3fa0', cuff: '#f7c948' }), h = r.head; const gold = { metalness: .5, roughness: .3, emissive: '#7a5200', emissiveIntensity: .4 }; const ht = new Group(); put(ht, lathe([[1.22, 0], [1.24, .05], [.82, .1], [.66, .42], [.4, .95], [.2, 1.35]], p), 0, 0, 0); const tip = cone(.21, .55, p); put(ht, tip, .1, 1.52, 0, 0, 0, -.5); put(ht, tor(.79, .07, '#f7c948', 2 * PI, gold), 0, .13, 0, PI / 2); put(ht, mesh(starGeo(.19, .04), '#f7c948', gold), 0, .5, .6, -.3); put(ht, mesh(starGeo(.11, .04), '#f7c948', gold), .34, .85, .3, -.3, .8); put(h, ht, 0, .36, -.03, -.13);
    eyes(h, { b: .0 }); brows(h, '#f4f4f6', { b: .22, tilt: .2, t: .065 }); nose(h, '#e5a27c', .12, .11, .17); const w = '#f4f4f6'; for (const [x, y, z, s] of [[0, -.72, .62, .36], [-.36, -.55, .58, .27], [.36, -.55, .58, .27], [-.6, -.34, .42, .22], [.6, -.34, .42, .22], [0, -1.06, .6, .25], [0, -1.3, .58, .15]]) put(h, S(s, w, { roughness: .8 }), x, y, z); stache(h, w, { b: -.24, w: .22 }); skirt(r, p, .58, .62, '#f7c948'); return r; }],
  ['البغل', () => { const c = '#8c7868', l = '#dccdbb', r = rig({ skin: c, shirt: '#f7b733', pants: '#3a5fa8', shoe: '#3b2f28', hand: '#4a3c33', bare: 1 }), h = r.head; for (const s of [-1, 1]) { const e = new Group(); put(e, ell(.19, .62, .11, c), 0, .52, 0); put(e, ell(.11, .46, .06, '#e3a79a'), 0, .5, .075); put(h, e, s * .42, .62, -.05, 0, 0, -s * .3); (r.ears ||= []).push(e); }
    for (let i = 0; i < 6; i++) put(h, ell(.12, .22, .14, '#3b2c24'), 0, .92 - i * i * .035, .22 - i * .2, -i * .32); put(h, ell(.56, .42, .46, l), 0, -.38, .6); for (const s of [-1, 1]) put(h, ell(.07, .09, .05, '#5b463b'), s * .22, -.26, 1.02); eyes(h, { b: .24, a: .36, r: .17, lid: c }); brows(h, '#3b2c24', { b: .55, tilt: -.25 });
    const mo = tor(.26, .028, '#5b2f28', PI * .8); put(h, mo, 0, -.38, 1.0, .35, 0, PI * 1.1); for (const s of [-1, 1]) put(h, ell(.07, .085, .03, '#ffffff'), s * .075, -.64, 1.0, .5); const hp = tor(R + .1, .07, '#e2332f', PI); put(h, hp, 0, .02, -.05); for (const s of [-1, 1]) put(h, cyl(.26, .26, .2, '#e2332f'), s * .92, 0, -.05, 0, 0, PI / 2); const t = new Group(); put(t, cap(.045, .4, c), 0, -.22, 0); put(t, ell(.09, .16, .09, '#3b2c24'), 0, -.52, 0); put(r.hips, t, 0, .05, -.27, .5); r.tail = t; return r; }],
  ['الجدة', () => { const g = '#c9c6cf', r = rig({ skin: '#f3c6a5', shirt: '#c2547a', pants: '#c2547a', shoe: '#6a3348' }), h = r.head; ears(h, '#f3c6a5', '#e5a584'); hairCap(h, g, { cut: .54, tilt: -.42 }); put(h, S(.42, g), 0, 1.02, -.2); put(h, tor(.3, .06, '#c2547a'), 0, .78, -.14, PI / 2 - .2); eyes(h, { r: .13 }); for (const s of [-1, 1]) { const q = tor(.235, .032, '#b9862c', 2 * PI, { metalness: .6, roughness: .3 }); on(h, q, s * .33, .04, R + .08); } const br = tor(.1, .028, '#b9862c', PI, { metalness: .6, roughness: .3 }); on(h, br, 0, .06, R + .1);
    brows(h, '#aaa6b2', { b: .42, tilt: -.2 }); nose(h, '#eaa988', .11, .09, .12, -.12); cheeks(h); smile(h, '#a4324a', { r: .17, b: -.34 }); skirt(r, '#c2547a', .58, .6, '#f7c948'); put(r.torso, lathe([[.17, .78], [.34, .6], [.47, .3], [.45, .26]], '#1f8f7a'), 0, 0, 0); for (let i = 0; i < 9; i++) { const a = i * 2 * PI / 9; put(r.torso, S(.05, i % 2 ? '#f7b733' : '#fff4dc'), Math.sin(a) * .42, .36, Math.cos(a) * .42); } return r; }],
  ['الأشقر', () => real('models/caracter.glb')],
];

/* ---------- الرقصات: r مفاصل، b نبضة الإيقاع ---------- */
const sn = Math.sin, cs = Math.cos, ab = Math.abs, ease = (x) => x * x * (3 - 2 * x), sq = (x) => Math.tanh(sn(x) * 3.5);
const arms = (r, lz, rz, lx = 0, rx = 0, le = 0, re = 0) => { r.aL.rotation.z = lz; r.aR.rotation.z = -rz; r.aL.rotation.x = lx; r.aR.rotation.x = rx; r.eL.rotation.x = -le; r.eR.rotation.x = -re; };
const legs = (r, l, lk, q, qk) => { r.lL.rotation.x = -l; r.kL.rotation.x = lk; r.lR.rotation.x = -q; r.kR.rotation.x = qk; };
export const DANCES = [
  ['الراي', (r, b) => { const s = sn(b * 2); arms(r, 1.45 + .25 * s, 1.45 - .25 * s, 0, 0, .5 + .3 * s, .5 - .3 * s); r.torso.rotation.z = .1 * s; r.torso.rotation.y = .28 * s; r.hips.rotation.z = -.13 * s; r.hips.position.x = .09 * s; r.head.rotation.z = .14 * sn(b); const k = .25 + .2 * ab(sn(b)); legs(r, k, 2 * k, k, 2 * k); r.root.rotation.y = .35 * sn(b / 4); }],
  ['القبائلي', (r, b) => { const s = sn(b * 3); arms(r, 2.1 + .2 * sn(b), 2.1 - .2 * sn(b), .2, .2, .7 + .3 * sn(b * 2), .7 - .3 * sn(b * 2)); r.hips.rotation.y = .4 * s; r.hips.rotation.z = .2 * s; r.torso.rotation.y = -.42 * s; r.torso.rotation.z = -.17 * s; r.head.rotation.z = .1 * sn(b); legs(r, .2 + .12 * s, .42, .2 - .12 * s, .42); r.root.rotation.y = b / 4; }],
  ['العلاوي', (r, b) => { const p = ((b / PI) % 2 + 2) % 2, k = p < 1 ? ease(sn(p * PI)) : 0, q = p >= 1 ? ease(sn((p - 1) * PI)) : 0; legs(r, .15 + 1.0 * k, .3 + 1.2 * k, .15 + 1.0 * q, .3 + 1.2 * q); arms(r, .35, 1.95 + .25 * sn(b * 2), 0, -.25, .6, .1); const s = sn(b * 4); r.torso.rotation.x = .1; r.torso.position.y = .05 * ab(s); r.torso.rotation.z = .07 * s; r.head.rotation.x = .12 * sn(b * 2); r.root.position.x += .3 * sn(b / 2); }],
  ['الروبوت', (r, b) => { const q = (x) => Math.round(sn(x) * 2) / 2 * .6 + sq(x) * .4, s = q(b), c = q(b + PI / 2); arms(r, 1.5, 1.5, 0, 0, 0, 0); r.aL.rotation.x = 0; r.eL.rotation.set(0, 0, s > 0 ? 1.5 : -1.5); r.eR.rotation.set(0, 0, s > 0 ? 1.5 : -1.5); r.torso.rotation.y = .5 * c; r.head.rotation.y = -.7 * c; r.head.rotation.z = .12 * s; legs(r, .12 + .15 * s, .3, .12 - .15 * s, .3); r.root.position.y += 0; }],
  ['النطّة', (r, b) => { const j = ab(sn(b)), c = 1 - j; r.jump = .62 * j; const k = .5 * c; legs(r, k, 2 * k, k, 2 * k); arms(r, .4 + 1.65 * j, .4 + 1.65 * j, 0, 0, .5 * c, .5 * c); r.lL.rotation.z = .5 * j; r.lR.rotation.z = -.5 * j; r.head.rotation.x = -.18 * j + .1 * c; r.root.rotation.y = .3 * sn(b / 2); }],
  ['الديسكو', (r, b) => { const u = (sq(b) + 1) / 2, d = 1 - u; arms(r, .35, .2 + 1.8 * u + .55 * d, -.1, -.35 * d, 1.7, .15); r.aL.rotation.z = .75; r.eL.rotation.set(-.2, 0, -1.9); if (d > .5) r.aR.rotation.z = .25 * d; r.torso.rotation.z = -.14 * u + .14 * d; r.torso.rotation.y = .3 * u - .3 * d; r.hips.position.x = -.13 * u + .13 * d; r.hips.rotation.z = .12 * u - .12 * d; r.head.rotation.y = -.5 * u + .4 * d; r.head.rotation.x = -.2 * u + .15 * d; legs(r, .12 + .35 * u, .25 + .7 * u, .12, .25); }],
  ['الموجة', (r, b) => { r.aL.rotation.z = 1.5 + .45 * sn(b); r.eL.rotation.z = .65 * sn(b - .9); r.aR.rotation.z = -1.5 + .45 * sn(b - 3.0); r.eR.rotation.z = .65 * sn(b - 2.1); r.torso.rotation.z = .16 * sn(b - 1.5); r.torso.position.x = .07 * sn(b - 1.5); r.head.rotation.z = .2 * sn(b - 1.5); r.hips.position.x = -.08 * sn(b - 1.2); const k = .18 + .12 * sn(b * 2); legs(r, k, 2 * k, k, 2 * k); r.root.rotation.y = .25 * sn(b / 3); }],
  ['الدوّامة', (r, b) => { const p = ((b / (4 * PI)) % 1 + 1) % 1, s = p < .5 ? 0 : ease((p - .5) * 2); r.root.rotation.y = s * 4 * PI; const w = p >= .5; if (w) { arms(r, 1.9, 1.9, 0, 0, .25, .25); legs(r, .05, .1, 1.1, 1.9); r.head.rotation.x = -.15; } else { const t = sn(b * 2); arms(r, .6, .6, -1.0 - .5 * t, -1.0 + .5 * t, 1.1, 1.1); legs(r, .25 + .25 * t, .5, .25 - .25 * t, .5); r.torso.rotation.y = .3 * t; r.head.rotation.z = .12 * t; } }],
];
/* رقصات مسجّلة من راقصين حقيقيين (CMU Motion Capture) */
const ORD = ['hips', 'torso', 'head', 'aL', 'eL', 'aR', 'eR', 'lL', 'kL', 'lR', 'kR'], un = (s) => new Int16Array(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
const q0 = new Quaternion(), q1 = new Quaternion(), v0 = new Vector3(), v1 = new Vector3(), UP = new Vector3(0, 1, 0);
for (const [name, c] of CLIPS) DANCES.push([name, (r, b, t) => {
  c.Q ||= un(c.q); c.P ||= un(c.p); const x = (t * c.f) % c.n, i = x | 0, j = (i + 1) % c.n, w = x - i;
  ORD.forEach((k, s) => { const a = (i * 11 + s) * 4, d = (j * 11 + s) * 4; q0.fromArray(c.Q, a).normalize(); q1.fromArray(c.Q, d).normalize(); r[k].quaternion.copy(q0.slerp(q1, w)); });
  const g = (o) => (c.P[i * 3 + o] * (1 - w) + c.P[j * 3 + o] * w) / 10000; r.root.position.x += g(0) * .8; r.root.position.z += g(2) * .8; r.clipH = g(1);
}]);
function pose(r, t, dance) {
  for (const k of ['hips', 'torso', 'head', 'aL', 'aR', 'eL', 'eR', 'lL', 'lR', 'kL', 'kR', 'root']) r[k].rotation.set(0, 0, 0);
  r.hips.position.set(0, 0, 0); r.torso.position.set(0, .12, 0); r.root.position.set(r.x0 || 0, 0, 0); r.jump = 0; r.clipH = 0;
  const b = t * 2 * PI * (112 / 60) / 2;
  if (dance == null) { arms(r, .22, .22, 0, 0, .15, .15); legs(r, .03, .06, .03, .06); r.torso.rotation.z = .015 * sn(t * 1.6); r.head.rotation.z = .04 * sn(t * 1.1); r.torso.position.y = .12 + .012 * sn(t * 2.2); }
  else DANCES[dance][1](r, b, t);
  /* القدم على الأرض دائمًا */
  const len = (l, k) => .04 + .36 * cs(l.rotation.x) * cs(l.rotation.z) + .36 * cs(l.rotation.x + k.rotation.x) + .1;
  if (r.clipH) {
    r.hips.position.y = r.clipH * .86; r.root.updateMatrixWorld(true); if (!r.real) { const y = r.head.getWorldPosition(v0).y; if (y < R) { r.hips.position.y += R - y; r.root.updateMatrixWorld(true); } }
    for (const s of ['L', 'R']) { r['k' + s].getWorldQuaternion(q0); v0.set(0, 0, 1).applyQuaternion(q0); q1.setFromAxisAngle(UP, Math.atan2(v0.x, v0.z)); r['f' + s].quaternion.copy(q0.invert().multiply(q1)); }
  } else r.hips.position.y = Math.max(len(r.lL, r.kL), len(r.lR, r.kR)) + r.jump;
  if (!r.clipH) for (const s of ['L', 'R']) r['f' + s].rotation.x = -(r['l' + s].rotation.x + r['k' + s].rotation.x) * .85;
  if (r.after) r.after();
  if (r.tail) r.tail.rotation.z = .4 * sn(b * 2); if (r.ears) r.ears.forEach((e, i) => { e.rotation.x = .2 * sn(b * 2 + i); }); if (r.flaps) r.flaps.forEach((e, i) => { e.rotation.x = .6 + .3 * sn(b * 2 + i * 1.4); });
}

/* ---------- الشخصيات الواقعية: نموذج بهيكل عظمي يتبع الهيكل نفسه ---------- */
const proxy = () => { const r = {}; for (const k of ['root', ...ORD, 'fL', 'fR']) r[k] = new Group(); r.root.add(r.hips); r.hips.add(r.torso, r.lL, r.lR); r.torso.add(r.head, r.aL, r.aR); r.aL.add(r.eL); r.aR.add(r.eR); r.lL.add(r.kL); r.lR.add(r.kR); r.kL.add(r.fL); r.kR.add(r.fR); return r; };
const files = {};
async function real(url) {
  const g = await (files[url] ||= new GLTFLoader().loadAsync(new URL('../' + url, import.meta.url).href).catch((e) => { delete files[url]; throw e; }));
  const r = proxy(), box = new Group(), m = clone(g.scene), B = {}, SC = 1.92; m.traverse((o) => { o.frustumCulled = false; if (o.isBone) B[o.name] = o; if (o.material && !o.material.userData.t) { o.material.userData.t = 1; o.material.color.setScalar(.66); } });
  /* المشهد يُستعمل مرة واحدة في كل وقت: نعيد العظام إلى وضع البداية */
  const bind = g.bind ||= Object.fromEntries(Object.entries(B).map(([k, b]) => [k, b.position.clone()]));
  const DOWN = new Vector3(0, -1, 0), fix = {}; for (const [k, c] of [['aL', 'eL'], ['eL', 'hL'], ['aR', 'eR'], ['eR', 'hR'], ['lL', 'kL'], ['kL', 'fL'], ['lR', 'kR'], ['kR', 'fR']]) fix[k] = new Quaternion().setFromUnitVectors(bind[c].clone().normalize(), DOWN);
  /* بطانة داكنة داخل الأكمام والسترة تسدّ الفراغات حين ترتفع الذراع */
  { const ln = '#2b2c30', tube = (b, c, a, e, rx, rz) => { const v = bind[c], L = v.length(), k = cyl(a, e, L, ln, { roughness: .8 }); k.scale.set(rx, 1, rz); k.position.copy(v).multiplyScalar(.5); k.quaternion.setFromUnitVectors(DOWN, v.clone().normalize()); B[b].add(k); }; for (const q of ['L', 'R']) { tube('a' + q, 'e' + q, .05, .042, .95, 1.25); tube('e' + q, 'h' + q, .042, .03, 1, 1.1); } const t = cap(.1, .3, ln, { roughness: .8 }); t.scale.set(1.5, 1, .74); t.position.set(0, .02, -.005); B.chest.add(t); }
  box.scale.setScalar(SC); box.add(m); r.root.add(box); r.env = 1; r.real = 1;
  const W = {}, set = (k, q) => { W[k] = q.clone(); const p = B[k].parent, pq = p.isBone ? W[p.name] : q0.identity(); B[k].quaternion.copy(pq.clone().invert().multiply(q)); };
  const gq = (k) => r[k].getWorldQuaternion(new Quaternion()), FL = .951, AN = .096;
  r.after = () => {
    const rq = r.root.quaternion.clone(), rp = r.root.position.clone(); r.root.updateMatrixWorld(true); const Q = {}; for (const k of [...ORD, 'fL', 'fR']) Q[k] = gq(k); const inv = rq.clone().invert(); for (const k in Q) Q[k].premultiply(inv);
    set('hips', Q.hips); set('spine', Q.hips.clone().slerp(Q.torso, .5)); set('chest', Q.torso); set('head', Q.torso.clone().slerp(Q.head, .85));
    for (const s of ['L', 'R']) { set('a' + s, Q['a' + s].clone().multiply(fix['a' + s])); set('e' + s, Q['e' + s].clone().multiply(fix['e' + s])); set('h' + s, W['e' + s]); set('l' + s, Q['l' + s].clone().multiply(fix['l' + s])); set('k' + s, Q['k' + s].clone().multiply(fix['k' + s])); set('f' + s, Q['f' + s]); }
    /* ارتفاع الحوض: القدم على الأرض، أو كما سُجّل في الرقصة */
    const y = (s) => { let t = v0.copy(bind['l' + s]).applyQuaternion(W.hips).y; t += v0.copy(bind['k' + s]).applyQuaternion(W['l' + s]).y; return t + v0.copy(bind['f' + s]).applyQuaternion(W['k' + s]).y; };
    const low = -Math.min(y('L'), y('R')) + AN, h = r.clipH ? Math.max(r.clipH * .885, low - .02) : low + r.jump * .5;
    B.hips.position.set(r.hips.position.x / SC * 1.3, h, r.hips.position.z / SC);
  };
  return r;
}

/* ---------- المسرح ---------- */
let gl, raf = 0, cur;
function blob() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false }); }
function setup() {
  gl = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); gl.outputColorSpace = SRGBColorSpace; gl.toneMapping = ACESFilmicToneMapping; gl.toneMappingExposure = 1.18; gl.setClearColor(0, 0);
}
function scene() {
  const s = new Scene(); s.add(new HemisphereLight('#ffffff', '#b98d78', 1.9)); const k = new DirectionalLight('#fff3e0', 2.5); k.position.set(2.5, 5, 5); s.add(k); const r = new DirectionalLight('#a8d4ff', 2.2); r.position.set(-4, 3, -4); s.add(r); const f = new DirectionalLight('#ffd9c2', .7); f.position.set(-4, 1, 4); s.add(f); return s;
}
let shadowMat;
/* el: عنصر يُعرض فيه المسرح. list: [{c: الشخصية, d: الرقصة أو null}] */
let envMap; const useEnv = (s, rs) => { for (const r of rs) if (r.env) { envMap ||= new PMREMGenerator(gl).fromScene(new RoomEnvironment(), .04).texture; r.root.traverse((o) => { if (o.isSkinnedMesh) { o.material.envMap = envMap; o.material.envMapIntensity = .35; } }); } };
export async function stage(el, list) {
  if (!gl) setup();
  cancelAnimationFrame(raf); const token = cur = {};
  const built = await Promise.all(list.map((p) => CHARS[p.c][1]())); if (token !== cur || !el.isConnected) return;
  const s = scene(), n = list.length, gap = 2.15; shadowMat ||= blob();
  const rs = list.map((p, i) => { const r = built[i]; r.x0 = (i - (n - 1) / 2) * gap; r.d = p.d; s.add(r.root); const sh = new Mesh(new CylinderGeometry(.85, .85, .001, 32), shadowMat); sh.position.set(r.x0, .005, 0); s.add(sh); r.sh = sh; return r; });
  const cam = new PerspectiveCamera(26, 1, .1, 60);
  rs.forEach((r) => pose(r, 0, null)); const top = Math.max(...rs.map((r) => new Box3().setFromObject(r.root).max.y + (r.d === 4 ? .62 : 0)));
  const t0 = performance.now(); el.replaceChildren(gl.domElement); gl.domElement.style.cssText = 'width:100%;height:100%;display:block';
  let W = 0, H = 0;
  useEnv(s, rs);
  const frame = (now) => {
    if (token !== cur) return;
    if (!el.isConnected) { cur = null; rs.forEach((r) => { if (!r.real) r.root.traverse((o) => o.geometry?.dispose()); }); return; }
    raf = requestAnimationFrame(frame);
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    if (w !== W || h !== H) { W = w; H = h; gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setSize(w, h, false); cam.aspect = w / h; const needH = top + .55, needW = 2.9 + (n - 1) * gap + Math.max(...rs.map((r) => (r.d === 12 ? 2 : r.real ? .7 : 0))), d = Math.max(needH, needW / cam.aspect) / 2 / Math.tan(13 * PI / 180); cam.position.set(0, needH / 2 + .35, d + .9); cam.lookAt(0, needH / 2 - .12, 0); cam.updateProjectionMatrix(); }
    const t = (now - t0) / 1000;
    rs.forEach((r, i) => { pose(r, t + i * .07, r.d); const q = 1 - r.jump * .6; r.sh.scale.set(q, 1, q); r.sh.position.x = r.root.position.x; });
    gl.render(s, cam);
  };
  raf = requestAnimationFrame(frame);
}
export function stop() { cur = null; cancelAnimationFrame(raf); }
/* صورة ثابتة (لصنع الأيقونات) */
export async function still(c, { size = 256, d = null, t = 0, head = true, ry = 0 } = {}) {
  if (!gl) setup(); stop(); const s = scene(), r = await CHARS[c][1](); s.add(r.root); useEnv(s, [r]); pose(r, t, d); r.root.rotation.y += ry; gl.setPixelRatio(1); gl.setSize(size, size, false); const cam = new PerspectiveCamera(22, 1, .1, 60);
  if (head && r.real) { const cam = new PerspectiveCamera(22, 1, .1, 60); cam.position.set(0, 3.38, 2.75); cam.lookAt(0, 3.33, 0); gl.render(s, cam); return gl.domElement.toDataURL('image/webp', .9); }
  if (head) { s.remove(r.root); s.add(r.head); r.head.position.set(0, 0, 0); r.head.rotation.set(0, ry, 0); } s.updateMatrixWorld(true); const bx = new Box3().setFromObject(head ? r.head : r.root), c0 = bx.getCenter(new Vector3()), z = bx.getSize(new Vector3()), sz = Math.max(z.x, z.y) * 1.07; cam.position.set(c0.x, c0.y + .15, sz / 2 / Math.tan(11 * PI / 180) + (head ? .75 : .3)); cam.lookAt(c0.x, c0.y, 0); gl.render(s, cam); return gl.domElement.toDataURL('image/webp', .9);
}
