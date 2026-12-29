// Stromy pre Ultra: každý druh vyrastie z kmeňa, konárov a vetvičiek s listami. Krásna a Rýchla majú vlastné stromy v svet.js.
// Druhy: 0 smrek, 1 buk a lipa, 2 tuja (ultra.js), 3 breza, 4 veľký strom s otvorenou korunou, 5 ker, 6 borovica.
const STROM = (() => {
const T = THREE, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dl = a => Math.hypot(a[0], a[1], a[2]) || 1, jed = a => { const l = dl(a); return [a[0] / l, a[1] / l, a[2] / l] }, krat = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const N = 2048;
// výrezy v obrázku listov [x, y, šírka, výška] v bodoch; vetvička ide vždy zľava doprava
const VYR = { buk: [0, 0, 512, 512], buk2: [512, 0, 512, 512], vel: [1024, 0, 512, 512], breza: [1536, 0, 512, 512], smrek: [0, 512, 1024, 512], bor: [1024, 512, 512, 512], ker: [1536, 512, 512, 512], bukV: [0, 1024, 512, 512], velV: [512, 1024, 512, 512], brezaV: [0, 1536, 512, 512], borV: [512, 1536, 512, 512] };
const KORA = [[1024, 1024, 512, 1024], [1536, 1024, 256, 1024], [1792, 1024, 256, 1024]];   // hnedá zbrázdená, brezová, ihličnany

// ---------- obrázok listov a kôry ----------
function listy() {
  return SV.tex(N, N, g => {
    const r = SV.rng(77); g.clearRect(0, 0, N, N); g.lineCap = 'round';
    const vyrez = (k, f) => { const [x, y, w, h] = VYR[k]; g.save(); g.beginPath(); g.rect(x + 14, y + 14, w - 28, h - 28); g.clip(); g.translate(x + 14 + w * .03, y + 14 + h * .03); g.scale(.94 - 28 / w, .94 - 28 / h); f(w, h); g.restore() };
    const ciara = (a, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]); g.stroke() };
    const list = (x, y, u, l, w, v, zl) => { const c = `rgb(${v * (.93 + zl * .1) | 0},${v | 0},${v * (.86 - zl * .12) | 0})`, d = `rgb(${v * .74 * (1 + zl * .1) | 0},${v * .8 | 0},${v * .7 | 0})`; g.save(); g.translate(x, y); g.rotate(u); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .25, -w * .75, l * .7, -w * .6, l, 0); g.lineTo(0, 0); g.fill(); g.fillStyle = d; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .25, w * .75, l * .7, w * .6, l, 0); g.lineTo(0, 0); g.fill(); g.restore() };
    // vetvička: os, striedavé bočné vetvičky a na nich listy; tv = tvar obrysu, rad = koľko ďalších rozvetvení
    const vetva = (W, H, { n, l, w, hust = 1, rad = 1, uhol = .85, tv = t => Math.sin(Math.PI * Math.pow(t, .75)) * .92 + .12, drev = '#77705f', visi = 0 }) => {
      const V = [], L = [], rast = (x, y, u, d, k, h) => { const p = [x, y], m = Math.max(3, d / 16 | 0); let a = u; for (let i = 1; i <= m; i++) { a += (r() - .5) * .22 + visi * .02; x += Math.cos(a) * d / m; y += Math.sin(a) * d / m; p.push(x, y); if (k > 0 && i < m && i % 2 === 0) { const s = (i / 2 | 0) % 2 ? 1 : -1; rast(x, y, a + s * (uhol * .75 + r() * .3), d * (.55 - .3 * i / m) + l, k - 1, h * .6) } if (k <= 0 || i > m * .6) for (let e = 0; e < hust; e++) if (r() < .93) { const s = r() < .5 ? 1 : -1; L.push([x + (r() - .5) * l * .7, y + (r() - .5) * l * .7, a + s * (.35 + r() * .9), l * (.65 + r() * .5), w * (.7 + r() * .45), r()]) } } L.push([x, y, a + (r() - .5) * .5, l * (.8 + r() * .4), w, r()]); V.push([p, h]) };
      const os = [6, H / 2]; let y = H / 2; for (let i = 1; i <= 12; i++) { y += (r() - .5) * 10; os.push(6 + i / 12 * W * .84, y) } V.push([os, 4.5]);
      for (let i = 0; i < n; i++) { const t = .04 + i / n * .94, q = cl(t * 12, 0, 11.99), a = q | 0, x = mix(os[a * 2], os[a * 2 + 2], q - a), yy = mix(os[a * 2 + 1], os[a * 2 + 3], q - a), s = i % 2 ? 1 : -1; rast(x, yy, s * (uhol * (1.1 - .45 * t) + (r() - .5) * .25), H * .47 * tv(t) * (.75 + r() * .3), rad, 2.4) }
      rast(6 + W * .84, y, 0, W * .1, 0, 2); for (const [p, h] of V) ciara(p, h, drev); L.sort((a, b) => a[5] - b[5]); for (const [x, y, u, a, b, z] of L) list(x, y, u, a, b, 44 + 200 * z * (.72 + r() * .36), r() < .16 ? 1.1 : r() * .5);
    };
    vyrez('buk', (w, h) => vetva(w, h, { n: 13, l: 25, w: 16, hust: 2 })); vyrez('buk2', (w, h) => vetva(w, h, { n: 12, l: 27, w: 17, hust: 2, uhol: 1 }));
    vyrez('vel', (w, h) => vetva(w, h, { n: 11, l: 27, w: 15, hust: 1, uhol: .8 })); vyrez('ker', (w, h) => vetva(w, h, { n: 14, l: 27, w: 15, hust: 2, uhol: .95 }));
    vyrez('bukV', (w, h) => vetva(w, h, { n: 17, l: 19, w: 12, hust: 3 })); vyrez('velV', (w, h) => vetva(w, h, { n: 13, l: 17, w: 10, hust: 2 }));
    // breza: dlhé visiace prútiky
    for (const [k, n, l] of [['breza', 13, 21], ['brezaV', 20, 14]]) vyrez(k, (W, H) => { const L = []; for (let i = 0; i < n; i++) { let y = H * (.16 + .68 * (i + .5) / n + (r() - .5) * .05), y0 = H / 2 + (y - H / 2) * .25, x = 6, a = 0; const e = W * (.55 + r() * .42), p = [x, y0]; while (x < e) { x += 9; const t = x / W; a += (r() - .5) * 1.5; const Y = mix(y0, y, cl(t * 2.6)) + a * 2.4; p.push(x, Y); if (t > .08) for (const s of [-1, 1]) if (r() < .5) L.push([x, Y, s * (.4 + r() * .7), l * (.7 + r() * .5), l * .68, r()]) } ciara(p, 1.7, '#5d4d43') } L.sort((a, b) => a[5] - b[5]); for (const [x, y, u, a, b, z] of L) list(x, y, u, a, b, 105 + 140 * z, r() * .7) });
    // smrek: plochá vetva s radmi vetvičiek, medzi nimi vidno skrz
    const ihly = (x, y, u, d, n, l, v) => { for (let i = 0; i < n; i++) { const t = i / n, X = x + Math.cos(u) * d * t, Y = y + Math.sin(u) * d * t, k = v * (.62 + r() * .6) * (.8 + .35 * t); g.strokeStyle = `rgb(${k * .93 | 0},${k | 0},${k * .84 | 0})`; for (const s of [-1, 1]) { const a = u + s * (.5 + r() * .5), q = l * (.7 + r() * .5) * (1 - t * .35); g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); g.stroke() } } };
    vyrez('smrek', (W, H) => { ciara([4, H / 2, W * .5, H / 2 + 5, W * .95, H / 2], 7, '#6b5a48'); g.lineWidth = 2.7; for (const kolo of [0, 1]) for (let i = 0; i < 62; i++) { const t = i / 62, s = i % 2 ? 1 : -1, x = 12 + t * W * .9, d = (H * .47 * Math.pow(1 - t, .62) * (.55 + r() * .5) + 26) * (kolo ? .8 : 1), u = s * (1.02 - .5 * t + (r() - .5) * .22), y = H / 2; ciara([x, y, x + Math.cos(u) * d, y + Math.sin(u) * d], 2.6, '#5b4b3c'); g.lineWidth = 2.7; const v = kolo ? 178 : 112; ihly(x, y, u, d, d / 4 | 0, 15, v); for (let e = 1; e < d / 34; e++) { const q = e * 34 / d, z = e % 2 ? 1 : -1, X = x + Math.cos(u) * d * q, Y = y + Math.sin(u) * d * q, m = d * .36 * (1 - q) + 14; ihly(X, Y, u + z * .62, m, m / 4 | 0, 13, v * 1.06) } } ihly(W * .86, H / 2, 0, W * .11, 30, 17, 190) });
    for (const [k, n, l] of [['bor', 15, 50], ['borV', 34, 30]]) vyrez(k, (W, H) => { const K = []; for (let i = 0; i < n; i++) { const t = .2 + .8 * Math.sqrt((i + .5) / n), a = (r() - .5) * 2.3; K.push([W * .08 + Math.cos(a) * W * .8 * t, H / 2 + Math.sin(a) * H * .4 * t, a * .8]) } for (const [x, y, a] of K) { g.strokeStyle = '#7a6250'; g.lineWidth = 4; g.beginPath(); g.moveTo(5, H / 2); g.quadraticCurveTo(x * .55, H / 2 + (y - H / 2) * .4, x, y); g.stroke() } K.forEach(([x, y, a], j) => { for (let i = 0; i < 230; i++) { const u = a + (r() - .5) * 3.5, t = r() * l * .9, X = x - Math.cos(a) * t, Y = y - Math.sin(a) * t, q = l * (.65 + r() * .45), v = (95 + 60 * j / n) * (.6 + r() * .8); g.strokeStyle = `rgb(${v * .9 | 0},${v | 0},${v * .9 | 0})`; g.lineWidth = 2.2; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(u) * q, Y + Math.sin(u) * q); g.stroke() } }) });
    // kôra po bodoch: hrebene natiahnuté po výške
    const R = new Float32Array(65536).map(() => r()), sum = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, h = y - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); const q = (a, b) => R[(((a % p) + p) % p + (b & 255) * 256) & 65535]; return mix(mix(q(i, j), q(i + 1, j), f), mix(q(i, j + 1), q(i + 1, j + 1), f), h) };
    KORA.forEach(([X, Y, w, h], k) => { const im = g.createImageData(w, h), D = im.data; for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) { const u = x / w, v = y / h; let c;
      if (k === 1) { const z = sum(u * 5, v * 90, 5), b = sum(u * 3 + 9, v * 34, 3), m = z * z * b > .3 ? cl((z * z * b - .3) * 9) : 0, s = .84 + .16 * sum(u * 9, v * 160, 9); const q = v > .82 ? cl((v - .82) * 5) * sum(u * 8, v * 26, 8) : 0, e = cl(m + q); c = [mix(236 * s, 44, e), mix(230 * s, 38, e), mix(218 * s, 34, e)] }
      else { const p = k ? 9 : 13, wv = (sum(u * 5, v * 13, 5) - .5) * 1.9 + (sum(u * 11, v * 38, 11) - .5) * .9, X1 = u * p + wv, a = Math.abs(X1 - Math.floor(X1) - .5) * 2, b = Math.abs(sum(u * p * 2 + wv * 2, v * (k ? 44 : 13) + 40, p * 2) * 2 - 1), e = sum(X1 * 1.01 + 7, v * (k ? 34 : 20), p), j = sum(u * 60, v * 190, 60), q = cl((1 - Math.pow(a, 1.7)) * (.2 + 1.05 * e) * .85 + b * .28 - .06) * (.66 + .5 * j), t = 40 + 185 * q; c = k ? [t, t * .84, t * .72] : [t, t * .92, t * .82] }
      D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255 } g.putImageData(im, X, Y) });
  });
}

// Skutočné vetvičky (textury/vetvy_f.webp, vyrába ich nastroje/vetvy.py) prekryjú kreslené listy; kôra ostáva
function skutocne(t, im) { const g = t.image.getContext('2d'); for (const [x, y, w, h] of Object.values(VYR)) { g.clearRect(x, y, w, h); g.drawImage(im, x, y, w, h, x, y, w, h) } t.needsUpdate = true }

// ---------- stavba stromu ----------
class Geo {
  constructor() { this.P = []; this.N = []; this.U = []; this.K = []; this.I = [] }
  bod(p, n, u, v, k) { this.P.push(...p); this.N.push(...n); this.U.push(u, v); this.K.push(k[0], k[1], k[2]); return this.P.length / 3 - 1 }
  // konár: krúžky okolo lomenej čiary
  rura(b, rr, st, ko, far, v0 = 0) {
    const [X, Y, W, H] = KORA[ko]; let s = v0, pr = -1; b.forEach((p, j) => { const d = jed(add(b[Math.min(j + 1, b.length - 1)], b[Math.max(j - 1, 0)], -1)), a = jed(krat(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), c = krat(d, a); if (j) s += dl(add(p, b[j - 1], -1)); const i0 = this.P.length / 3;
      for (let i = 0; i <= st; i++) { const w = i / st * 6.28318, n = add(add([0, 0, 0], a, Math.cos(w)), c, Math.sin(w)), u = 1 - Math.abs(1 - 2 * i / st); this.bod(add(p, n, rr[j]), n, (X + 12 + u * (W - 24) * Math.min(1, .35 + rr[j] * 4)) / N, 1 - (Y + 4 + (H - 8) * (1 - cl(s / 7))) / N, far(p)) }
      if (pr >= 0) for (let i = 0; i < st; i++) this.I.push(pr + i, i0 + i, pr + i + 1, pr + i + 1, i0 + i, i0 + i + 1); pr = i0 });
  }
  // vetvička s listami: a = začiatok, d = smer, n = kolmica plochy; zlom = preliačenie na dve polovice
  list(vy, a, d, n, l, w, nf, k, zlom = 0) {
    const [X, Y, W, H] = VYR[vy], s = jed(krat(d, n)), u0 = (X + 16) / N, u1 = (X + W - 16) / N, v0 = 1 - (Y + H - 16) / N, v1 = 1 - (Y + 16) / N, vm = (v0 + v1) / 2, e = add(a, d, l), b = (p, u, v) => this.bod(p, nf(p, n), u, v, k(p)), o = add([0, 0, 0], n, -zlom * w);
    if (!zlom) { const q = [b(add(a, s, -w), u0, v0), b(add(e, s, -w), u1, v0), b(add(e, s, w), u1, v1), b(add(a, s, w), u0, v1)]; this.I.push(q[0], q[1], q[2], q[0], q[2], q[3]); return }
    const q = [b(add(add(a, s, -w), o), u0, v0), b(add(add(e, s, -w), o), u1, v0), b(a, u0, vm), b(e, u1, vm), b(add(add(a, s, w), o), u0, v1), b(add(add(e, s, w), o), u1, v1)]; for (const i of [0, 2]) this.I.push(q[i], q[i + 1], q[i + 3], q[i], q[i + 3], q[i + 2]);
  }
  hotovo() { const g = new T.BufferGeometry(); for (const [a, b, z] of [['position', this.P, 3], ['normal', this.N, 3], ['uv', this.U, 2], ['color', this.K, 3]]) g.setAttribute(a, new T.Float32BufferAttribute(b, z)); g.setIndex(this.I); return g }
}
const lin = h => new T.Color(h).toArray();

// Listnaté: koruna vyplní obrys ob(y) = polomer vo výške y. Podrobnosť p: 3 zblízka, 2 do 270 m, 1 do 1 km, 0 len na tieň.
const LIST = {
  1: { H: 7.7, kr: [1.35, 6.9], n1: 40, n2: 9, r0: .17, el: [-.12, 1.05], ob: t => 2.95 * Math.pow(Math.sin(Math.PI * Math.pow(cl(t * .93 + .07), .72)), .62), c: ['buk', 'buk2', 'bukV'], l: [.68, 1.45, 2.2], ca: '#2a3220', cb: '#727f4e', ko: 0, vis: .42, cha: 1.15, tv: .97 },
  4: { H: 7.3, kr: [1.7, 6.2], n1: 26, n2: 7, r0: .23, el: [.2, 1.05], ob: t => 3.85 * Math.pow(Math.sin(Math.PI * Math.pow(cl(t * .85 + .13), .85)), .6), c: ['vel', 'vel', 'velV'], l: [.84, 1.5, 2.3], ca: '#323e28', cb: '#7a8a57', ko: 0, vis: .05, cha: .45, tv: .66 },
  3: { H: 9.2, kr: [1.9, 8.7], n1: 30, n2: 6, r0: .095, el: [.55, 1.05], ob: t => 1.62 * Math.pow(Math.sin(Math.PI * Math.pow(cl(t * .9 + .08), .75)), .7), c: ['breza', 'breza', 'brezaV'], l: [.72, 1.25, 1.9], ca: '#485240', cb: '#88917a', ko: 1, vis: 1, tv: .74 },
  5: { H: 3.5, kr: [.75, 2.9], n1: 24, n2: 6, r0: .06, el: [-.05, 1.05], ob: t => 1.75 * Math.pow(Math.sin(Math.PI * cl(t * .66 + .3)), .6), c: ['ker', 'ker', 'bukV'], l: [.72, 1.15, 1.7], ca: '#2f3a22', cb: '#75834f', ko: 0, vis: .2, cha: .9, tv: .5 }
};
function listnac(k, p) {
  const o = LIST[k], g = new Geo(), r = SV.rng(101 + k * 17), A = lin(o.ca), B = lin(o.cb), y0 = o.kr[0] - .5, y1 = o.H, ym = (y0 + y1) / 2 - .5, Rm = o.ob(.5), ob = y => { const t = (y - y0) / (y1 - y0); return t < 0 || t > 1 ? 0 : o.ob(t) }, hl = q => cl(Math.max(Math.hypot(q[0], q[2]) / Math.max(.4, ob(q[1])), (q[1] - ym) / (y1 - ym)));
  const kf = q => { const f = .38 + .62 * cl(Math.hypot(q[0] / Rm, (q[1] - ym) / (y1 - ym) * .9, q[2] / Rm)), z = o.ko === 1 ? [.95, .94, .9] : [.31, .285, .26]; return z.map(v => v * f) };
  const nf = (q, n) => { const v = jed([q[0] / Rm, (q[1] - ym) / (y1 - ym) + .22, q[2] / Rm]), s = n[0] * v[0] + n[1] * v[1] + n[2] * v[2] < 0 ? -.6 : .6; return jed(add(v, n, s)) };
  const kmen = [[0, -.4, 0]], kr = [o.r0 * 1.5]; for (let i = 0; i <= 8; i++) { const t = i / 8; kmen.push([Math.sin(t * 5 + k) * .13 * t, t * o.H * .9, Math.cos(t * 4 + k * 2) * .12 * t]); kr.push(o.r0 * (i ? Math.pow(1 - t, .85) + .05 : 1.12)) } const os = y => { const t = cl(y / o.H / .9) * 8, i = Math.min(7, t | 0); return kmen[i + 1].map((v, c) => mix(v, kmen[i + 2][c], t - i)) };
  if (k === 5) { for (let i = 0; i < (p > 1 ? 7 : 0); i++) { const a = i * 2.4; g.rura([[0, -.2, 0], [Math.cos(a) * .4, 1, Math.sin(a) * .4], [Math.cos(a) * .9, 2.3, Math.sin(a) * .9]], [.06, .045, .02], 4, 0, kf) } } else if (p === 3) g.rura(kmen, kr, 11, o.ko, kf); else g.rura(kmen.filter((_, i) => i % (p === 2 ? 3 : 4) === 0), kr.filter((_, i) => i % (p === 2 ? 3 : 4) === 0), p === 2 ? 5 : 3, o.ko, kf);
  const farba = () => { const z = (r() - .5) * .5, zj = .8 + r() * .4; return q => { const h = hl(q), t = cl(.12 + .5 * h * h + .38 * (q[1] - y0) / (y1 - y0) + z), s = (.4 + .6 * Math.pow(h, 1.5)) * zj; return A.map((v, c) => mix(v, B[c], t) * s) } };
  for (let i = 0; i < o.n1; i++) {
    const t = (i + .5) / o.n1, y = mix(o.kr[0], o.kr[1], Math.pow(t, o.tv)), a = i * 2.39996 + (r() - .5) * .7, el = mix(o.el[0], o.el[1], t) + (r() - .5) * .25, d0 = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)], z = os(y), k0 = .86 + r() * .22; let L = .3; while (L < 5) { const q = add(z, d0, L); if (Math.hypot(q[0], q[2]) > ob(q[1]) * k0) break; L += .08 }
    const B1 = [z], m = 5; let d = d0; for (let j = 1; j <= m; j++) { d = jed([d[0] + (r() - .5) * .22, d[1] + (k === 3 ? .02 : .05) + (r() - .5) * .2, d[2] + (r() - .5) * .22]); B1.push(add(B1[j - 1], d, L / m)) } const rb = Math.max(.02, o.r0 * (k === 4 ? .56 : .42) * Math.pow(1 - t * .75, .8) * Math.min(1, L / 1.6)), na = f => { const q = cl(f) * m, j = Math.min(m - 1, q | 0); return B1[j].map((v, c) => mix(v, B1[j + 1][c], q - j)) }, sm = f => { const j = Math.min(m - 1, cl(f) * m | 0); return jed(add(B1[j + 1], B1[j], -1)) };
    if (p === 3) g.rura(B1, B1.map((_, j) => rb * (1 - j / m * .82)), 6, o.ko, kf); else if (p === 2 && (k === 4 || k === 3) && L > .7) g.rura([B1[0], B1[2], B1[5]], [rb, rb * .7, rb * .25], 3, o.ko, kf);
    const plocha = s => { const q = o.cha > .8 ? 2.6 : 1.5; return jed([(r() - .5) * q, .75 + r() * .4, (r() - .5) * q]) }, poc = p === 3 ? o.n2 : p === 2 ? 4 : p === 1 ? 2 : 1;
    const trs = (q, dd, l) => { const f = farba(); if (k === 3) { const hv = cl((q[1] / y1 - .72) * 3.4), h = jed([dd[0] * .5 + (r() - .5) * .5, -.9 + hv * 1.5 + (r() - .5) * .3, dd[2] * .5 + (r() - .5) * .5]), w = r() * 6.28; g.list(p === 3 ? o.c[0] : o.c[2], q, h, jed(krat(h, [Math.cos(w), .1, Math.sin(w)])), l, l * .46, nf, f); return } const s = jed([dd[0] + (r() - .5) * o.cha, dd[1] - o.vis * (1 - .7 * cl(q[1] / y1)) + (r() - .5) * o.cha * .7, dd[2] + (r() - .5) * o.cha]); g.list(p === 3 ? o.c[r() < .5 ? 0 : 1] : o.c[2], q, s, jed(krat(s, krat(plocha(s), s))), l, l * .48, nf, f, p === 3 ? .16 : 0) };
    for (let j = 0; j < poc; j++) {
      const f = poc === 1 ? .55 : mix(p === 3 ? .22 : .3, 1, j / (poc - 1)), q = na(f), u = sm(f), s = j % 2 ? 1 : -1, b = krat(u, jed([(r() - .5) * .8, 1, (r() - .5) * .8])), kon = j === poc - 1, dd = kon ? u : jed(add(add([0, 0, 0], u, .55 + r() * .3), jed(b), s * (.6 + r() * .4))), l = o.l[p === 3 ? 0 : p === 2 ? 1 : 2] * (.8 + r() * .4);
      if (p < 3) { trs(add(q, dd, -l * .35), dd, l * (p ? 1 : 1.15)); if (p === 2 && r() < .35) trs(add(q, dd, -l * .4), jed(add(dd, [0, .5, 0])), l * .8); continue }
      const lb = kon ? .25 : Math.min(1.25, L * .42) * (1.05 - .5 * f) + .12, e = add(q, dd, lb), md = add(add(q, dd, lb * .5), [0, .05, 0]); if (!kon) g.rura([q, md, e], [rb * .34 + .006, rb * .22 + .005, .006], 3, o.ko, kf);
      for (const [h, ot] of k === 3 ? [[.35, 0], [.75, 0], [1, 0]] : [[.3, .75], [.65, -.7], [1, 0]]) { const c = add(q, dd, lb * h), bk = jed(krat(dd, [0, 1, .01])); trs(c, jed(add(dd, bk, ot)), l) }
    }
  }
  return g.hotovo();
}
// Ihličnany: smrek má poschodia previsnutých vetiev, borovica holý kmeň a korunu z chumáčov hore
function ihlicnan(k, p) {
  const g = new Geo(), r = SV.rng(300 + k), H = 9, bor = k === 6, A = lin(bor ? '#2b4029' : '#27342a'), B = lin(bor ? '#6a7c58' : '#61704e'), ym = bor ? 6.4 : 3.6, KM = lin(bor ? '#96694a' : '#6d5a4a'), kf = q => { const h = bor ? cl((q[1] - 2) / 4) : .25; return KM.map((v, c) => v * (bor ? mix([.55, .62, .7][c], 1.1, h) : .7)) };
  const nf = (q, n) => { const v = jed([q[0], bor ? (q[1] - ym) * .9 + .3 : .75, q[2]]); return jed(add(v, n, .35 * (n[1] < 0 ? -1 : 1))) }, m = p === 3 ? 7 : p === 2 ? 4 : 2, km = [], kr = [], r0 = bor ? .13 : .15; km.push([0, -.4, 0]); kr.push(r0 * 1.35); for (let i = 0; i <= m; i++) { const t = i / m; km.push([Math.sin(t * 3.7) * (bor ? .16 : .03), t * H * (bor ? .93 : .97), Math.sin(t * 2.9 + 1) * (bor ? .13 : .02)]); kr.push(r0 * (1 - t * .92)) } g.rura(km, kr, p === 3 ? 9 : p === 2 ? 5 : 3, 2, kf);
  if (!bor) {
    const n = [38, 60, 128, 300][p], ks = [1.8, 1.5, 1.25, 1.05][p];
    for (let i = 0; i < n; i++) { const t = (i + .4) / n, y = .55 + Math.pow(t, 1.12) * (H - .75), a = i * 2.39996 + (r() - .5) * .5, L = (2.05 * Math.pow(1 - (y - .55) / (H - .5), .78) + .14) * (.62 + r() * .5), sp = mix(.5, -.35, t) + (r() - .5) * .18, d = jed([Math.cos(a), -sp, Math.sin(a)]), z = [0, y, 0], w = (L * (p === 3 ? .22 : .3) + .13) * ks, tn = r(), f = q => { const h = cl(Math.hypot(q[0], q[2]) / (1.95 * Math.pow(1 - cl((q[1] - .1) / H), .78) + .2)), s = .38 + .62 * Math.pow(h, 1.3); return A.map((v, c) => mix(v, B[c], cl(.1 + .55 * h + .25 * t + (tn - .5) * .4)) * s) };
      if (p === 3) { const e = add(z, d, L * .62), d2 = jed([d[0], d[1] + .42, d[2]]); g.list('smrek', z, d, jed([Math.cos(a) * sp, 1, Math.sin(a) * sp]), L * .8, w, nf, f, .32); g.list('smrek', add(z, d, L * .45), d2, jed([-d2[0] * d2[1], 1, -d2[2] * d2[1]]), L * .6, w * .72, nf, f, .25); if (y < H * .8) { const b = [-Math.sin(a), 0, Math.cos(a)]; for (const s of [-1, 1]) { const q = add(z, d, L * (.3 + r() * .25)); g.list('smrek', q, jed([d[0] * .8 + b[0] * s * .7, -.5, d[2] * .8 + b[2] * s * .7]), jed([Math.cos(a) * .7, .8, Math.sin(a) * .7]), L * .46, w * .5, nf, f) } } }
      else g.list('smrek', z, d, jed([Math.cos(a) * sp + (r() - .5) * 1.3, 1, Math.sin(a) * sp + (r() - .5) * 1.3]), L * 1.05, w, nf, f, p === 2 ? .32 : 0) }
    for (const a of [0, 1.57]) g.list('smrek', [0, H - 1, 0], [0, 1, 0], [Math.cos(a), 0, Math.sin(a)], 1.05, .2, nf, () => B);
  } else {
    const n = [9, 13, 20, 26][p];
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = mix(4.1, H * .96, Math.pow(t, .85)), a = i * 2.39996 + r() * .6, L = (1.75 * Math.pow(Math.sin(Math.PI * cl(.3 + t * .62)), .8)) * (.7 + r() * .5), el = mix(.05, .85, t), d = jed([Math.cos(a), Math.tan(el), Math.sin(a)]), z = [0, y, 0], e = add(add(z, d, L), [0, .12, 0]), tn = r(), f = q => { const h = cl(Math.hypot(q[0] / 1.7, (q[1] - ym) / 3, q[2] / 1.7)), s = .34 + .66 * h; return A.map((v, c) => mix(v, B[c], cl(.15 + .55 * h + (tn - .5) * .5)) * s) };
      if (p === 3) g.rura([z, add(add(z, d, L * .5), [0, -.06, 0]), e], [.05, .035, .012], 4, 2, kf); const pc = [2, 3, 5, 12][p], l = [1.7, 1.45, 1.15, .72][p]; for (let j = 0; j < pc; j++) { const q = add(z, d, L * mix(.4, 1, pc > 1 ? j / (pc - 1) : 1)), w = r() * 6.28, s = jed([d[0] * .9 + Math.cos(w) * .75, .35 + r() * .5, d[2] * .9 + Math.sin(w) * .75]); g.list(p === 3 ? 'bor' : 'borV', add(q, s, -l * .2), s, jed(krat(s, jed([r() - .5, r() * .5, r() - .5]))), l, l * .46, nf, f) } }
    if (p > 1) for (let i = 0; i < 6; i++) { const a = i * 2.4, y = 1.6 + i * .42; g.rura([[0, y, 0], [Math.cos(a) * (.35 + r() * .5), y + .1, Math.sin(a) * (.35 + r() * .5)]], [.022, .006], 3, 2, kf) }
  }
  return g.hotovo();
}
// Živý plot (diel 2,6 m) a guľatý ker (polomer 1, výška 1) z tých istých vetvičiek: tmavé riedke vnútro, navrchu listy s nerovným obrysom
function krovie(plot) {
  const g = new Geo(), r = SV.rng(plot ? 611 : 733), A = lin('#2c3a20'), B = lin('#75874c'), VY = ['ker', 'buk', 'ker', 'bukV'], f0 = (h, z) => q => { const t = cl(h * (.35 + .65 * cl(q[1] / (plot ? 1.2 : 1))) + z), s = .3 + .7 * h; return A.map((v, c) => mix(v, B[c], t) * s) };
  const nf = (q, n) => { const v = jed(plot ? [n[0] * .3, (q[1] - .55) * 1.1 + .35, q[2] * 2.4] : [q[0], (q[1] - .4) * 1.2 + .25, q[2]]), s = n[0] * v[0] + n[1] * v[1] + n[2] * v[2] < 0 ? -.4 : .4; return jed(add(v, n, s)) };
  const karta = (p, v, l, h) => { const d = jed([v[0] * .55 + (r() - .5) * 1.5, v[1] * .55 + (r() - .35) * 1.2, v[2] * .55 + (r() - .5) * 1.5]), n = jed(krat(d, krat(jed([v[0] + (r() - .5) * .9, v[1] + (r() - .5) * .9 + .2, v[2] + (r() - .5) * .9]), d))); g.list(VY[r() * 4 | 0], add(p, d, -l * .45), d, n, l, l * .46, nf, f0(h, (r() - .5) * .35)) };
  if (plot) {
    for (let i = 0; i < 16; i++) karta([-1.25 + i * .166, .25 + (i * 7 % 5) * .17, (r() - .5) * .2], [0, .2, i % 2 ? 1 : -1], .8, .18);
    for (let i = 0; i < 118; i++) { const x = -1.32 + 2.64 * ((i * .618034) % 1), u = r() * 2.95, o = Math.sin(x * 4.83) * .045 + (r() - .5) * .13, H = 1.03 + o, z = .27 + o * .6, [p, v] = u < 1.05 ? [[x, u * H / 1.05, -z], [0, .15, -1]] : u > 1.9 ? [[x, (2.95 - u) * H / 1.05, z], [0, .15, 1]] : [[x, H, (u - 1.475) / .425 * z], [0, 1, 0]]; karta(p, v, .34 + r() * .2, .75 + r() * .25) }
    for (let i = 0; i < 9; i++) { const x = -1.2 + i * .3; g.rura([[x, -.1, 0], [x + (r() - .5) * .2, .5, (r() - .5) * .25], [x + (r() - .5) * .3, 1.02, (r() - .5) * .35]], [.02, .014, .005], 3, 0, () => [.2, .18, .15]) }
  } else {
    for (let i = 0; i < 9; i++) karta([Math.cos(i * 2.4) * .3, .2 + (i % 3) * .2, Math.sin(i * 2.4) * .3], [Math.cos(i), .3, Math.sin(i)], 1, .2);
    for (let i = 0; i < 74; i++) { const y = 1 - 1.55 * (i + .5) / 74, w = i * 2.39996, q = Math.sqrt(Math.max(0, 1 - y * y)), k = .8 + r() * .14, v = [Math.cos(w) * q, y, Math.sin(w) * q]; karta([v[0] * k, .42 + y * .5 * k, v[2] * k], v, .46 + r() * .24, .72 + r() * .28) }
    for (let i = 0; i < 6; i++) { const w = i * 1.05; g.rura([[0, -.05, 0], [Math.cos(w) * .35, .4, Math.sin(w) * .35], [Math.cos(w) * .7, .8, Math.sin(w) * .7]], [.035, .022, .008], 3, 0, () => [.2, .18, .15]) }
  }
  return g.hotovo();
}
const urob = (k, p) => k === 0 || k === 6 ? ihlicnan(k, p) : k === 5 ? listnac(k, p).translate(0, 1.45, 0) : listnac(k, p);   // ker sa v mape zapúšťa do zeme
return { listy, skutocne, urob, krovie, VYR, KORA, N };
})();
