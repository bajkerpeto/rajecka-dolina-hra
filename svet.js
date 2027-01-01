// Three.js zdieľa program medzi skupinami s farbou a bez nej; biela farba navyše zabráni sčerneniu
{ const I = THREE.InstancedMesh; THREE.InstancedMesh = class extends I { constructor(g, m, n) { super(g, m, n); this.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3).fill(1), 3) } } }
// Svet: terén, cesty, budovy, stromy, pumpy. Dáta: mapa.json (x na východ, z na juh, metre).
const SV = (() => {
const T = THREE; T.ColorManagement.legacyMode = false; // three r147
const M = {}, CH = 500, HC = 40;
const WID = [11, 8.6, 7.2, 5.6, 3.8, 5.6], LIFT = [.17, .19, .16, .12, .08, .15];
let H, C, gw, gh, cs, R, B, L, scene, night = 0;
const ways = [], lines = [], hash = new Map(), nodes = new Map(), chunks = new Map(), byChunk = new Map(), mats = {}, geo = {};
const key = (i, j) => i + j * 4096;
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const slot = k => { let c = byChunk.get(k); if (!c) byChunk.set(k, c = { r: [], b: [], l: [], p: [] }); return c };

async function gun(s, A) {
  const b = Uint8Array.from(atob(s), c => c.charCodeAt(0));
  return new A(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
// ---------- výška: terén sa prispôsobuje cestám ----------
// Základ je hrubá sieť 40 m. Okolo ciest sa počíta jemná sieť 2,5 m: cesta je naprieč vodorovná a svah k nej plynule nadväzuje.
const FS = 2.5, FP = 400, FM = 163, MAXB = 28; let H1, fine = [], fw = 0, fh = 0; const seg = [], sof = [], bof = [], dh = new Map(), pads = [], cist = [];
// Podklad je sieť 10 m z laserového merania (vysky.bin), na diaľku stačí hrubá sieť 40 m.
let HX = null, hxw = 0, hxh = 0; const HS = 10;
async function nacitajVysky() {
  const r = await fetch('vysky.bin'); if (!r.ok) throw new Error('výšky ' + r.status); let b = new Uint8Array(await r.arrayBuffer()); if (b[0] === 31 && b[1] === 139) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const d = new DataView(b.buffer), w = d.getUint32(0, true), h = d.getUint32(4, true), n = w * h, a = new Int16Array(n); for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o++) a[o] = (b[8 + o] | b[8 + n + o] << 8) + (i ? a[o - 1] : 0) + (j ? a[o - w] : 0) - (i && j ? a[o - w - 1] : 0); HX = a; hxw = w; hxh = h;
}
function baseH(x, z) {
  const u = Math.max(0, Math.min(hxw - 1.001, x / HS)), v = Math.max(0, Math.min(hxh - 1.001, z / HS)), i = u | 0, j = v | 0, f = u - i, g = v - j, o = j * hxw + i, b = HX[o + 1], c = HX[o + hxw];
  return 250 + (f + g <= 1 ? HX[o] + (b - HX[o]) * f + (c - HX[o]) * g : HX[o + hxw + 1] + (c - HX[o + hxw + 1]) * (1 - f) + (b - HX[o + hxw + 1]) * (1 - g)) / 10;
}
function raster(ids, X0, Z0, st, nx, nz, out) {
  const n = nx * nz, W = new Float32Array(n), So = new Float32Array(n), Sy = new Float32Array(n), Ym = new Float32Array(n).fill(1e9), Yv = new Float32Array(n).fill(1e9);
  // kde sa vozovky nad sebou prekrývajú, terén patrí tej nižšej; vyššia dostane oporný múr
  for (const id of ids) { const s = seg[id]; if (s.p < 1) continue; const vm = RON(s.x0, s.z0) ? 2.6 : s.p >= 2 && !s.rail && !s.pad ? 1.9 : 0, m0 = (s.r + .9) ** 2, m = s.r + .9 + vm, dx = s.x1 - s.x0, dz = s.z1 - s.z0, L2 = dx * dx + dz * dz || 1; for (let j = Math.max(0, Math.ceil((Math.min(s.z0, s.z1) - m - Z0) / st)); j <= Math.min(nz - 1, Math.floor((Math.max(s.z0, s.z1) + m - Z0) / st)); j++) for (let i = Math.max(0, Math.ceil((Math.min(s.x0, s.x1) - m - X0) / st)); i <= Math.min(nx - 1, Math.floor((Math.max(s.x0, s.x1) + m - X0) / st)); i++) { const px = X0 + i * st - s.x0, pz = Z0 + j * st - s.z0; let t = (px * dx + pz * dz) / L2; const pr = t < 0 ? -t : t > 1 ? t - 1 : 0; if (pr * pr * L2 > .5) continue; t = t < 0 ? 0 : t > 1 ? 1 : t; const e2 = (px - dx * t) ** 2 + (pz - dz * t) ** 2; if (e2 < m * m) { const o = j * nx + i, y = s.y0 + (s.y1 - s.y0) * t; if (e2 < m0) Ym[o] = Math.min(Ym[o], y); if (vm) Yv[o] = Math.min(Yv[o], y) } } }
  const Pm = new Float32Array(n), Dm = new Float32Array(n).fill(9);
  for (const id of ids) { const s = seg[id]; if (s.p < 2 || s.rail || s.pad) continue; const m = s.r + 3.6, dx = s.x1 - s.x0, dz = s.z1 - s.z0, L2 = dx * dx + dz * dz || 1; for (let j = Math.max(0, Math.ceil((Math.min(s.z0, s.z1) - m - Z0) / st)); j <= Math.min(nz - 1, Math.floor((Math.max(s.z0, s.z1) + m - Z0) / st)); j++) for (let i = Math.max(0, Math.ceil((Math.min(s.x0, s.x1) - m - X0) / st)); i <= Math.min(nx - 1, Math.floor((Math.max(s.x0, s.x1) + m - X0) / st)); i++) { const px = X0 + i * st - s.x0, pz = Z0 + j * st - s.z0, o = j * nx + i; let t = (px * dx + pz * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = Math.hypot(px - dx * t, pz - dz * t) - s.r - 1.1; if (d < 2.5 && s.y0 + (s.y1 - s.y0) * t <= Ym[o] + .5) { if (s.p > Pm[o]) { Pm[o] = s.p; Dm[o] = d } else if (s.p === Pm[o] && d < Dm[o]) Dm[o] = d } } }
  for (const id of ids) {
    const s = seg[id], m = s.h + MAXB, i0 = Math.max(0, Math.ceil((Math.min(s.x0, s.x1) - m - X0) / st)), i1 = Math.min(nx - 1, Math.floor((Math.max(s.x0, s.x1) + m - X0) / st)), j0 = Math.max(0, Math.ceil((Math.min(s.z0, s.z1) - m - Z0) / st)), j1 = Math.min(nz - 1, Math.floor((Math.max(s.z0, s.z1) + m - Z0) / st)), dx = s.x1 - s.x0, dz = s.z1 - s.z0, L2 = dx * dx + dz * dz || 1, l = Math.sqrt(L2), R = s.h + MAXB, tol = .5 + Math.max(0, Math.abs(s.y1 - s.y0) / l - .08) * 8;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = X0 + i * st - s.x0, pz = Z0 + j * st - s.z0; const t0 = (px * dx + pz * dz) / L2, t = t0 < 0 ? 0 : t0 > 1 ? 1 : t0, pr = (t0 - t) * l, ox = px - dx * t, oz = pz - dz * t, c2 = ox * ox + oz * oz; if (c2 > R * R) continue;
      const c = Math.sqrt(c2), d = c - s.h, o = j * nx + i, a = Math.max(-s.h, Math.min(s.h, (oz * dx - ox * dz) / l)), y = s.y0 + (s.y1 - s.y0) * (t + Math.max(-5, Math.min(5, pr)) / l) + (s.b0 + (s.b1 - s.b0) * t) * a; let w = 1;
      if (d > 0) { const D = Math.min(MAXB, 5 + 2.2 * Math.abs(y - out[o])); if (d >= D) continue; const q = d / D; w = 1 - q * q * (3 - 2 * q) }
      const k = w * w / (1 - w + 1e-4) * s.p / (1 + pr * pr * .5) ** 2 / (.16 + (c / s.r) ** 2) * (c > s.r ? Math.exp(-2.6 * Math.min(4, c - s.r)) : 1) * (y > Ym[o] + tol || y > Yv[o] + .6 + tol ? 1e-8 : 1) * (s.p < Pm[o] && !s.rail ? Math.max(1e-4, Math.max(0, Dm[o] / 2.5) ** 2) : 1); So[o] += k; Sy[o] += k * (y - 400); if (w > W[o]) W[o] = w;
    }
  }
  for (let o = 0; o < n; o++) if (W[o]) out[o] += (Sy[o] / So[o] + 400 - out[o]) * W[o]; return W;
}
// Terén nesmie prečnievať nad mostovku: kde by zasahoval, zreže sa do svahu
function podmost(L, X0, Z0, h, W) {
  for (const [w, i] of L) { const x0 = w.x[i], z0 = w.z[i], dx = w.x[i + 1] - x0, dz = w.z[i + 1] - z0, L2 = dx * dx + dz * dz || 1, r = w.w / 2 + (w.ex || .3) + .6, m = r + 24, n = w.x.length - 2;
    for (let b = Math.max(0, Math.ceil((Math.min(z0, z0 + dz) - m - Z0) / FS)); b <= Math.min(FM - 1, Math.floor((Math.max(z0, z0 + dz) + m - Z0) / FS)); b++) for (let a = Math.max(0, Math.ceil((Math.min(x0, x0 + dx) - m - X0) / FS)); a <= Math.min(FM - 1, Math.floor((Math.max(x0, x0 + dx) + m - X0) / FS)); a++) {
      const px = X0 + a * FS - x0, pz = Z0 + b * FS - z0, t0 = (px * dx + pz * dz) / L2, t = Math.max(0, Math.min(1, t0)); if (t0 < -.02 && i === 0 || t0 > 1.02 && i === n) continue; const d = Math.hypot(px - dx * t, pz - dz * t) - r; if (d > 24) continue; const o = b * FM + a; if (d > .8 && W[o] > .85) continue; const y = w.y[i] + (w.y[i + 1] - w.y[i]) * t - (w.rail ? .1 : .03) + Math.max(0, d) * 1.1; if (h[o] > y) { h[o] = y; if (!W[o]) W[o] = 1e-3 } } }
}
function patch(i, j) {
  const k = j * fw + i; if (fine[k]) return fine[k]; const h = new Float32Array(FM * FM), X0 = i * FP - FS, Z0 = j * FP - FS, inf = new Uint8Array(100);
  for (let b = 0, o = 0; b < FM; b++) for (let a = 0; a < FM; a++, o++) h[o] = baseH(X0 + a * FS, Z0 + b * FS);
  const W = raster(sof[k] || [], X0, Z0, FS, FM, FM, h); if (bof[k]) podmost(bof[k], X0, Z0, h, W); for (let b = 0; b < 10; b++) for (let a = 0; a < 10; a++) { let y = 0; for (let v = 0; v < 17 && !y; v++) for (let u = 0; u < 17; u++) if (W[(b * 16 + v + 1) * FM + a * 16 + u + 1]) { y = 1; break } inf[b * 10 + a] = y }
  return fine[k] = { h, inf, i, j };
}
// Rovné plochy (podlahy) presne v obdĺžniku: F = predná hrana {x, z, ux, uz, nx, nz (von), l}, d hĺbka, p dĺžka nájazdu pred ňou, y výška, m presah pod múry
const ROV = []; let rvA = 1e9, rvB = -1e9, rvC = 1e9, rvD = -1e9;
function rovina(F, d, p, y, m = .2) { const X = [], Z = []; for (const u of [-m, F.l + m]) for (const n of [p, -d - m]) { X.push(F.x + F.ux * u + F.nx * n); Z.push(F.z + F.uz * u + F.nz * n) } const r = { F, d, p, y, m, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) }; ROV.push(r); rvA = Math.min(rvA, r.x0); rvB = Math.max(rvB, r.x1); rvC = Math.min(rvC, r.z0); rvD = Math.max(rvD, r.z1) }
function hAt(x, z) {
  if (x > rvA && x < rvB && z > rvC && z < rvD) for (const { F, d, p, y, m } of ROV) { const a = x - F.x, b = z - F.z, u = a * F.ux + b * F.uz, n = a * F.nx + b * F.nz; if (u < -m || u > F.l + m || n > p || n < -d - m) continue; if (n <= 0) return y; const h = hSiet(x, z); return y + (h - y) * n / p }
  return hSiet(x, z);
}
function hSiet(x, z) {
  const i = Math.max(0, Math.min(fw - 1, x / FP | 0)), j = Math.max(0, Math.min(fh - 1, z / FP | 0)), f = fine[j * fw + i] || patch(i, j), H2 = f.h, u = Math.max(0, Math.min(161.99, (x - i * FP) / FS + 1)), v = Math.max(0, Math.min(161.99, (z - j * FP) / FS + 1)), a = u | 0, b = v | 0, p = u - a, q = v - b, o = b * FM + a, B1 = H2[o + 1], C1 = H2[o + FM];
  return p + q <= 1 ? H2[o] + (B1 - H2[o]) * p + (C1 - H2[o]) * q : H2[o + FM + 1] + (C1 - H2[o + FM + 1]) * (1 - p) + (B1 - H2[o + FM + 1]) * (1 - q);
}
// Výška na hrubej sieti (40 m), ako sa kreslí v diaľke; za okrajom mapy krajina pokračuje zrkadlovo
const zrkadlo = (v, m) => { v = Math.abs(v) % (2 * m); return v > m ? 2 * m - v : v };
function hHr(x, z) { x = zrkadlo(x, (gw - 1) * cs) / cs; z = zrkadlo(z, (gh - 1) * cs) / cs; const i = Math.min(gw - 2, x | 0), j = Math.min(gh - 2, z | 0), p = x - i, q = z - j, o = j * gw + i; return p + q <= 1 ? H1[o] + (H1[o + 1] - H1[o]) * p + (H1[o + gw] - H1[o]) * q : H1[o + gw + 1] + (H1[o + gw] - H1[o + gw + 1]) * (1 - p) + (H1[o + 1] - H1[o + gw + 1]) * (1 - q) }
// Mostovka pod autom vo výške y (alebo tesne nad ním); inak -1e9
const PRI = [6, 5, 4, 2, 1, 3];
function vHlavnej(w, x, z) { if (w.br || !w.nb) return false; const a = hash.get(key(x / HC | 0, z / HC | 0)); if (a) for (let k = 0; k < a.length; k += 2) { const o = ways[a[k]]; if (o === w || o.br || PRI[o.b] <= PRI[w.b] || !w.nb.has(o)) continue; const i = a[k + 1], dx = o.x[i + 1] - o.x[i], dz = o.z[i + 1] - o.z[i], t = Math.max(0, Math.min(1, ((x - o.x[i]) * dx + (z - o.z[i]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - o.x[i] - dx * t, z - o.z[i] - dz * t) < o.w / 2) return true } return false }
function deck(x, z, y, skip, presne) { const a = dh.get(key(x / HC | 0, z / HC | 0)); let m = -1e9; if (a) for (let k = 0; k < a.length; k += 2) { const w = ways[a[k]]; if (w === skip) continue; const i = a[k + 1], dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], px = x - w.x[i], pz = z - w.z[i], L2 = dx * dx + dz * dz || 1, t0 = (px * dx + pz * dz) / L2, t = Math.max(0, Math.min(1, t0)); if (presne && Math.abs(t0 - t) * Math.sqrt(L2) > .6) continue; const ox = px - dx * t, oz = pz - dz * t; if (ox * ox + oz * oz > (w.w / 2 + (w.ex || 0) + .6) ** 2 || (t0 < 0 && (i === 0 || !w.br && !sup(w, i - 1)) || t0 > 1 && (i === w.x.length - 2 || !w.br && !sup(w, i + 1))) && Math.abs(t0 - t) * Math.sqrt(L2) > .25 && (t ? w.y[i + 1] : w.y[i]) - hAt(x, z) < .8) continue; if (t0 !== t) { const j = t0 < 0 ? i - 1 : i + 1; if (j >= 0 && j < w.x.length - 1) { const ex = w.x[j + 1] - w.x[j], ez = w.z[j + 1] - w.z[j], r = ((x - w.x[j]) * ex + (z - w.z[j]) * ez) / (ex * ex + ez * ez || 1); if (r >= 0 && r <= 1) continue } } const q = w.y[i] + (w.y[i + 1] - w.y[i]) * t0 + (w.bk[i] + (w.bk[i + 1] - w.bk[i]) * t) * (oz * dx - ox * dz) / Math.sqrt(L2); if (q <= y + 1.5 && q > m && (w.br || q < hAt(x, z) + .12 || !vHlavnej(w, x, z))) m = q } return m }
const toDeck = (w, i) => { const e = w.w / 2 + 3, x0 = Math.min(w.x[i], w.x[i + 1]) - e, x1 = Math.max(w.x[i], w.x[i + 1]) + e, z0 = Math.min(w.z[i], w.z[i + 1]) - e, z1 = Math.max(w.z[i], w.z[i + 1]) + e; for (let a = Math.max(0, x0 / HC | 0); a <= x1 / HC; a++) for (let b = Math.max(0, z0 / HC | 0); b <= z1 / HC; b++) { const k = key(a, b); let h = dh.get(k); if (!h) dh.set(k, h = []); h.push(w.id, i) } };
// Úsek, pod ktorým terén patrí nižšej ceste: vozovka si drží vlastnú výšku
function sup(w, i) {
  if (w.br || i < 0 || i > w.x.length - 2) return false; const c = w.sf || (w.sf = []); if (c[i] !== undefined) return c[i]; const dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], l = Math.hypot(dx, dz) || 1, n = Math.max(1, Math.ceil(l / 4)), q = w.w * .45; let f = false;
  for (let k = 0; k <= n && !f; k++) for (const s of [-1, 0, 1]) { const t = k / n, X = w.x[i] + dx * t - dz / l * q * s, Z = w.z[i] + dz * t + dx / l * q * s; if (w.y[i] + (w.y[i + 1] - w.y[i]) * t + (w.bk[i] + (w.bk[i + 1] - w.bk[i]) * t) * s * q - hAt(X, Z) > .45 && !vHlavnej(w, X, Z)) { f = true; break } }
  if (f) toDeck(w, i); return c[i] = f;
}
const surf = (x, z, y) => Math.max(hAt(x, z), deck(x, z, y), naKolaji(x, z));
// Trať: štrkové lôžko so svahmi, podvaly a koľajnice. Pri priecestí klesne do roviny s cestou, medzi koľajnicami sú čierne gumené panely (podľa Street View).
const KZ = .34, KV = .21, KH = 1.55;      // o koľko je trať zdvihnutá, výška hlavy koľajnice nad cestou, polovica šírky lôžka hore
let PRC = null;
function priec() {      // kde trať križuje cestu: stred a polovica dĺžky panelov pozdĺž koľaje
  PRC = new Map(); const G = new Map();
  for (const w of ways) if (!w.br) for (let i = 0; i < w.x.length - 1; i++) { const a = [w.x[i], w.x[i + 1]], b = [w.z[i], w.z[i + 1]]; for (let p = Math.min(...a) / 100 | 0; p <= Math.max(...a) / 100; p++) for (let q = Math.min(...b) / 100 | 0; q <= Math.max(...b) / 100; q++) { const k = key(p, q); let e = G.get(k); if (!e) G.set(k, e = []); e.push([w, i]) } }
  for (const l of lines) if (l.t === 0 && !l.br) for (let j = 0; j < l.x.length - 1; j++) { const x = l.x[j], z = l.z[j], dx = l.x[j + 1] - x, dz = l.z[j + 1] - z, L = Math.hypot(dx, dz), S = new Set(); for (let p = Math.min(x, x + dx) / 100 | 0; p <= Math.max(x, x + dx) / 100; p++) for (let q = Math.min(z, z + dz) / 100 | 0; q <= Math.max(z, z + dz) / 100; q++) for (const e of G.get(key(p, q)) || []) S.add(e);
    for (const [w, i] of S) { const ex = w.x[i + 1] - w.x[i], ez = w.z[i + 1] - w.z[i], d = dx * ez - dz * ex; if (Math.abs(d) < 1e-6) continue; const t = ((w.x[i] - x) * ez - (w.z[i] - z) * ex) / d, u = ((w.x[i] - x) * dz - (w.z[i] - z) * dx) / d; if (t < 0 || t > 1 || u < 0 || u > 1 || Math.abs(w.y[i] + (w.y[i + 1] - w.y[i]) * u - l.y[j] - (l.y[j + 1] - l.y[j]) * t) > 1.5) continue;
      const wl = Math.hypot(ex, ez), sn = Math.abs(d) / L / wl, cs = Math.abs(dx * ex + dz * ez) / L / wl, c = { x: x + dx * t, z: z + dz * t, h: Math.min(15, (w.w / 2 + .3 + KH * cs) / Math.max(.15, sn)) };
      for (let p = (c.x - 60) / 100 | 0; p <= (c.x + 60) / 100; p++) for (let q = (c.z - 60) / 100 | 0; q <= (c.z + 60) / 100; q++) { const k = key(p, q); let e = PRC.get(k); if (!e) PRC.set(k, e = []); e.push(c) } } }
}
const priecD = (x, z) => { if (!PRC) priec(); let m = 99; for (const c of PRC.get(key(x / 100 | 0, z / 100 | 0)) || []) m = Math.min(m, Math.hypot(x - c.x, z - c.z) - c.h); return m };      // vzdialenosť od priecestia, pod nulou = na ňom
const zdvih = (x, z) => { const q = Math.max(0, Math.min(1, priecD(x, z) / 18)); return KZ * q * q * (3 - 2 * q) };
function naKolaji(x, z) {      // povrch lôžka pre kolesá
  let m = -1e9; const L = sof[(z / FP | 0) * fw + (x / FP | 0)]; if (L) for (const id of L) { const s = seg[id]; if (!s.rail) continue; const dx = s.x1 - s.x0, dz = s.z1 - s.z0, t = Math.max(0, Math.min(1, ((x - s.x0) * dx + (z - s.z0) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - s.x0 - dx * t, z - s.z0 - dz * t); if (d < 2.3) m = Math.max(m, s.y0 + (s.y1 - s.y0) * t + zdvih(x, z) - .1 - Math.max(0, d - KH) * .7) } return m;
}
const KO = { hl: new T.Color('#85807a'), hr: new T.Color('#6d4a35'), pv: ['#6b5d50', '#5f5348', '#776a5c'].map(c => new T.Color(c)), lm: new T.Color('#8f8b82'), zl: new T.Color('#0c0d0e') };
function trat(b, w, i) {
  const len = w.l[i + 1] - w.l[i], M2 = t => { const x = w.x[i] + (w.x[i + 1] - w.x[i]) * t, z = w.z[i] + (w.z[i + 1] - w.z[i]) * t, nx = w.nx[i] + (w.nx[i + 1] - w.nx[i]) * t, nz = w.nz[i] + (w.nz[i + 1] - w.nz[i]) * t, d = w.br ? 99 : priecD(x, z), y = w.y[i] + (w.y[i + 1] - w.y[i]) * t, zv = w.br ? KZ * .6 : zdvih(x, z);
    const zem = o => w.br ? -1e9 : hAt(x + nx * o, z + nz * o), T1 = y + KV + zv, B = Math.max(T1 - .19, zem(0) + .05, zem(-KH) + .05, zem(KH) + .05), H = Math.max(T1, B + .16);
    return { t, x, z, nx, nz, d, y, zem, H, B, s: w.l[i] + len * t, P: (o, h) => [x + nx * o, h, z + nz * o] } };
  const S = [M2(0)]; for (let t = 0; t < 1 - 1e-6;) { const d = S[S.length - 1].d, k = d < 1 ? .5 : d < 20 ? 2 : 5; t = Math.min(1, t + k / Math.max(len, .01)); if (1 - t < .15 / len) t = 1; S.push(M2(t)) }
  const qd = (f, a, c, e, g, N, U, K) => { f.tri(a, c, e, N, U[0], U[1], U[2], K); f.tri(a, e, g, N, U[0], U[2], U[3], K) };
  for (let k = 1; k < S.length; k++) { const p = S[k - 1], q = S[k], v0 = p.s / 2, v1 = q.s / 2, gum = (p.d + q.d) / 2 < 0;
    if (gum) {      // priecestie: gumené panely, lem a žliabok pri koľajnici, všetko v rovine s cestou
      const h = (m, o) => m.zem(o) + .2, pas = (f, o0, o1, dy, K) => qd(f, p.P(o0, h(p, o0) + dy), p.P(o1, h(p, o1) + dy), q.P(o1, h(q, o1) + dy), q.P(o0, h(q, o0) + dy), UP, [[o0 / .6, p.s / .6], [o1 / .6, p.s / .6], [o1 / .6, q.s / .6], [o0 / .6, q.s / .6]], K);
      for (const [o0, o1] of [[-1.5, -.79], [-.66, 0], [0, .66], [.79, 1.5]]) pas(b.guma, o0, o1, 0); for (const m of [-1, 1]) { pas(b.kol, m * 1.5, m * 1.62, .002, KO.lm); pas(b.kol, m * .66, m * .715, -.008, KO.zl); pas(b.kol, m * .715, m * .79, .008, KO.hl) } continue }
    qd(b.strk, p.P(-KH, p.B), p.P(KH, p.B), q.P(KH, q.B), q.P(-KH, q.B), UP, [[-KH / 2, v0], [KH / 2, v0], [KH / 2, v1], [-KH / 2, v1]]);
    for (const m of [-1, 1]) {
      const dn = r => { if (w.br) return [2.02, r.y + .02]; const g = r.zem(m * 2.2), e = KH + .2 + Math.min(1.1, Math.max(0, r.B - g) * 1.5); return [e, Math.min(r.B - .02, r.zem(m * e) - .06)] }, [e0, y0] = dn(p), [e1, y1] = dn(q), l = Math.hypot(p.nx, p.nz) || 1, N = [p.nx * m / l * .5, .86, p.nz * m / l * .5];
      qd(b.strk, p.P(m * KH, p.B), p.P(m * e0, y0), q.P(m * e1, y1), q.P(m * KH, q.B), N, [[m * KH / 2, v0], [m * e0 / 2, v0], [m * e1 / 2, v1], [m * KH / 2, v1]]);
      const a = m * .715, c = m * .79, n = p.nx / l, n2 = p.nz / l, U = [[0, 0], [0, 0], [0, 0], [0, 0]]; qd(b.kol, p.P(a, p.H), p.P(c, p.H), q.P(c, q.H), q.P(a, q.H), UP, U, KO.hl);
      for (const [o, z] of [[a, -m], [c, m]]) qd(b.kol, p.P(o, p.H), p.P(o, p.B - .02), q.P(o, q.B - .02), q.P(o, q.H), [n * z, 0, n2 * z], U, KO.hr) } }
  for (let c = Math.ceil(w.l[i] / .62); c * .62 < w.l[i + 1]; c++) { const m = M2((c * .62 - w.l[i]) / len); if (m.d < .2) continue; const l = Math.hypot(m.nx, m.nz) || 1, tx = -m.nz / l * .125, tz = m.nx / l * .125, y = Math.min(m.B + .045, m.H - .05), A = (o, e, h) => { const r = m.P(o, h); r[0] += tx * e; r[2] += tz * e; return r }, K = KO.pv[(c * 7 + (c >> 2)) % 3], U = [[0, 0], [0, 0], [0, 0], [0, 0]]; qd(b.kol, A(-1.21, -1, y), A(1.21, -1, y), A(1.21, 1, y), A(-1.21, 1, y), UP, U, K); for (const e of [-1, 1]) qd(b.kol, A(-1.21, e, y), A(1.21, e, y), A(1.21, e, m.B - .02), A(-1.21, e, m.B - .02), [tx * 8 * e, 0, tz * 8 * e], U, K) }
}
const wayY = (w, i, x, z) => { const dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], t = Math.max(0, Math.min(1, ((x - w.x[i]) * dx + (z - w.z[i]) * dz) / (dx * dx + dz * dz || 1))); return w.y[i] + (w.y[i + 1] - w.y[i]) * t };
// Vzdialenosť od najbližšej cesty na zemi, bez prepísania posledného výsledku near()
const mimo = (x, z, skip) => { const o = { ...hit }, d = near(x, z, 1, skip).d; Object.assign(hit, o); return d };
// Leží bod vo výške y na jazdnom pruhu inej cesty? (zbiehanie rámp)
function zavadza(x, z, y, skip) { const a = dh.get(key(x / HC | 0, z / HC | 0)); if (a) for (let k = 0; k < a.length; k += 2) { const w = ways[a[k]]; if (w === skip || w.b === 4) continue; const i = a[k + 1], dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], L2 = dx * dx + dz * dz || 1, t = ((x - w.x[i]) * dx + (z - w.z[i]) * dz) / L2; if (t > 0 && t < 1 && Math.hypot(x - w.x[i] - dx * t, z - w.z[i] - dz * t) < w.w / 2 - .2 && Math.abs(w.y[i] + (w.y[i + 1] - w.y[i]) * t - y) < 1.3) return true } return Math.abs(hAt(x, z) - y) < .8 && mimo(x, z) < -.3 }
// Zábradlie mosta
function railing(x, z, y, rad) { const a = dh.get(key(x / HC | 0, z / HC | 0)); if (!a) return null; for (let k = 0; k < a.length; k += 2) { const w = ways[a[k]], i = a[k + 1], dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], px = x - w.x[i], pz = z - w.z[i], L2 = dx * dx + dz * dz || 1, l = Math.sqrt(L2), t = (px * dx + pz * dz) / L2; if (t <= 0 || t >= 1) continue; const vy = w.y[i] + (w.y[i + 1] - w.y[i]) * t - y, s = (pz * dx - px * dz) / l, eo = w.w / 2 + (w.ex || 0) + .1; if (!w.br && vy > .9 && vy < 12) { const as = Math.abs(s), q = Math.sign(s), E = eo + .4 + rad; if (as < E && as > w.w / 2 - 1.2 && mimo(x, z, w) > -.4) return { nx: -dz / l * q, nz: dx / l * q, d: E - as }; continue } if (Math.abs(vy) > 1.6) continue; const e = w.gr ? w.w / 2 + .1 : eo, as = Math.abs(s), q = Math.sign(s); if (as + rad <= e || as > eo + rad) continue; const nx = -dz / l * q, nz = dx / l * q; const gp = w.box ? .6 : 1.8, ex = x + nx * (eo + gp - as), ez = z + nz * (eo + gp - as); if (deck(ex, ez, y, w.box && w, !w.box && RON(x, z)) > y - 1.6 || hAt(ex, ez) > y - .8 && (!w.br || w.box || mimo(ex, ez) < .4)) continue; if (!w.box && (w.br || deck(x, z, y, w) > y - 1.2) && zavadza(x, z, y, w)) continue; return as > eo + .05 ? { nx, nz, d: eo + rad - as } : { nx: -nx, nz: -nz, d: as + rad - e } } return null }
const onPad = (x, z, m = 0) => { if (m === 3) for (const p of cist) { const dx = x - p.x, dz = z - p.z, a = dx * p.c - dz * p.s, b = dx * p.s + dz * p.c; if (a > p.q[0] && a < p.q[1] && b > p.q[2] && b < p.q[3]) return true } for (const p of pads) { const dx = x - p.x, dz = z - p.z, a = dx * p.c - dz * p.s, b = dx * p.s + dz * p.c; if (a > p.x0 - m && a < p.x1 + m && b > p.z0 - m && b < p.z1 + m) return true } return false };
// Vozovky sú naprieč úplne vodorovné, aj v zákrutách.
function banking() { for (const w of ways) w.bk = new Float32Array(w.x.length) }
function makeSegs() {
  fw = Math.ceil((gw - 1) / 10); fh = Math.ceil((gh - 1) / 10); const PR = [6, 6, 5, 2, 1, 4];
  const add = s => { const id = seg.push(s) - 1, m = s.h + MAXB + 4; for (let j = Math.max(0, (Math.min(s.z0, s.z1) - m) / FP | 0); j <= Math.min(fh - 1, (Math.max(s.z0, s.z1) + m) / FP | 0); j++) for (let i = Math.max(0, (Math.min(s.x0, s.x1) - m) / FP | 0); i <= Math.min(fw - 1, (Math.max(s.x0, s.x1) + m) / FP | 0); i++) (sof[j * fw + i] = sof[j * fw + i] || []).push(id) }, zarez = (w, i) => { const m = w.w / 2 + 30; for (let b = Math.max(0, (Math.min(w.z[i], w.z[i + 1]) - m) / FP | 0); b <= Math.min(fh - 1, (Math.max(w.z[i], w.z[i + 1]) + m) / FP | 0); b++) for (let a = Math.max(0, (Math.min(w.x[i], w.x[i + 1]) - m) / FP | 0); a <= Math.min(fw - 1, (Math.max(w.x[i], w.x[i + 1]) + m) / FP | 0); a++) (bof[b * fw + a] = bof[b * fw + a] || []).push([w, i]) };
  const strip = (w, i, h, r, p, dy, bk) => add({ x0: w.x[i], z0: w.z[i], x1: w.x[i + 1], z1: w.z[i + 1], y0: w.y[i] + dy, y1: w.y[i + 1] + dy, b0: bk ? bk[i] : 0, b1: bk ? bk[i + 1] : 0, h, r, p, rail: p === 8 });
  for (const w of ways) for (let i = 0; i < w.x.length - 1; i++) { if (!w.br) { strip(w, i, w.w / 2 + (w.b === 4 ? 2.7 : 3.4), w.w / 2, PR[w.b], 0, w.bk); continue } toDeck(w, i); zarez(w, i) }
  for (const w of lines) for (let i = 0; i < w.x.length - 1; i++) if (w.t === 0 && w.br) zarez(w, i); else if (w.t === 0) strip(w, i, 4.4, 1.8, 8, 0); else if (w.t === 1) strip(w, i, w.hw + .6, w.hw, .25, -.9);
  for (const p of pads) add(p.seg); H1 = Float32Array.from(H, v => v / 20); raster(seg.keys(), 0, 0, cs, gw, gh, H1);
}
const cls = (x, z) => { const i = x / 10 | 0, j = z / 10 | 0; return i < 0 || j < 0 || i >= M.cw || j >= M.cz ? 0 : C[j * M.cw + i] };

// Dláždené centrá miest, medzi nimi ostávajú parky
const CITY = { 'Žilina': 800, 'Rajec': 170 }; let cen;
let PZ; const CMP = [];
// Šírka rieky podľa mapy: od osi do oboch strán, kým je pod ňou voda
function rieky() {
  for (const w of lines) { if (w.t !== 1) continue; const n = w.x.length, H2 = [], O = []; for (let i = 0; i < n; i++) { const l = Math.hypot(w.nx[i], w.nz[i]) || 1, R = [-1, 1].map(s => { let d = 0, m = 0; for (let k = 3; k < 110; k += 3) { if (cls(w.x[i] + w.nx[i] / l * k * s, w.z[i] + w.nz[i] / l * k * s) === 6) { d = k; m = 0 } else if (++m > 4) break } return d }); H2.push((R[0] + R[1]) / 2); O.push((R[1] - R[0]) / 2) }
    const q = H2.slice().sort((a, b) => a - b)[n >> 1]; w.hw = q > 14 ? Math.min(52, q - 3) : 6; if (q > 14) { for (let i = 0; i < n; i++) { const l = Math.hypot(w.nx[i], w.nz[i]) || 1, o = Math.max(-25, Math.min(25, (O[Math.max(0, i - 1)] + O[i] + O[Math.min(n - 1, i + 1)]) / 3)); w.x[i] += w.nx[i] / l * o; w.z[i] += w.nz[i] / l * o } prepWay(w) } }
}
const vPol = (P, x, z) => { let c = false; for (let i = 0, j = P.X.length - 1; i < P.X.length; j = i++) if (P.Z[i] > z !== P.Z[j] > z && x < (P.X[j] - P.X[i]) * (z - P.Z[i]) / (P.Z[j] - P.Z[i]) + P.X[i]) c = !c; return c };
function zelen() {
  PZ = new Uint8Array(M.cw * M.cz); for (const c of M.CM || []) { const P = { k: c[0], X: [], Z: [] }; for (let i = 1; i < c.length; i += 2) { P.X.push(c[i] * M.u); P.Z.push(c[i + 1] * M.u) } P.x0 = Math.min(...P.X); P.x1 = Math.max(...P.X); P.z0 = Math.min(...P.Z); P.z1 = Math.max(...P.Z); let b = 0; P.X.forEach((x, i) => { const j = (i + 1) % P.X.length, l = Math.hypot(P.X[j] - x, P.Z[j] - P.Z[i]); if (l > b) { b = l; P.a = Math.atan2(P.Z[j] - P.Z[i], P.X[j] - x) } }); CMP.push(P);
    for (let j = Math.max(0, P.z0 / 10 | 0); j <= P.z1 / 10 && j < M.cz; j++) for (let i = Math.max(0, P.x0 / 10 | 0); i <= P.x1 / 10 && i < M.cw; i++) if (vPol(P, i * 10 + 5, j * 10 + 5)) PZ[j * M.cw + i] = P.k }
}
function cintorin(I, J, ch, P, ox, oz, add) {
  const X0 = I * CH, Z0 = J * CH, G = []; for (const c of CMP) {
    if (c.x1 < X0 || c.x0 > X0 + CH || c.z1 < Z0 || c.z0 > Z0 + CH) continue; const r = rng(c.x0 * 7 + c.z0 | 0), inn = (x, z, m) => x >= X0 && x < X0 + CH && z >= Z0 && z < Z0 + CH && vPol(c, x, z) && near(x, z).d > m && nearP(x, z).d > m * .7 && !onPad(x, z, 1) && !ch.cols.some(o => x > o.x0 - m && x < o.x1 + m && z > o.z0 - m && z < o.z1 + m);
    const st = c.k === 1 ? 8.5 : 10.5; for (let x = c.x0; x < c.x1; x += st) for (let z = c.z0; z < c.z1; z += st) { const a = x + r() * st, b = z + r() * st, v = r(), e = r(), g = r() * 6.28; if (v > (c.k === 1 ? .5 : .62) || !inn(a, b, 1.8)) continue; const t = c.k === 1 ? (e < .3 ? 2 : e < .5 ? 0 : 1) : e < .2 ? 0 : 1; P[t].push([a, hAt(a, b) - .15, b, t === 2 ? 1 + v : .8 + v, g]) }
    if (c.k !== 1) continue; const ca = Math.cos(c.a), sa = Math.sin(c.a), cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, R = Math.hypot(c.x1 - cx, c.z1 - cz); let q = 0; for (let v = -R; v < R; v += 3.1, q++) for (let u = -R, k = 0; u < R; u += 1.55, k++) { const e = r(), f = r(); if (e < .16 || k % 17 === 0 || q % 13 === 0) continue; const x = cx + ca * u - sa * v, z = cz + sa * u + ca * v; if (inn(x, z, 1.1)) G.push([x, z, f]) }
    for (let i = 0; i < c.X.length; i++) { const j = (i + 1) % c.X.length, dx = c.X[j] - c.X[i], dz = c.Z[j] - c.Z[i], l = Math.hypot(dx, dz); for (let d = .8; d < l; d += 1.5) { const x = c.X[i] + dx * d / l, z = c.Z[i] + dz * d / l; if (x >= X0 && x < X0 + CH && z >= Z0 && z < Z0 + CH && near(x, z).d > .8 && nearP(x, z).d > .5) P[2].push([x, hAt(x, z) - .1, z, .72, d]) } }
    if (G.length) { const m = new T.InstancedMesh(geo.hrob, mats.prop, G.length); G.forEach(([x, z, f], i) => { m.setMatrixAt(i, at(x - ox, hAt(x, z), z - oz, .85 + f * .3, .7 + f * .6, 1, -c.a)); m.setColorAt(i, HROB[f * 97 % HROB.length | 0]) }); m.position.set(ox, 0, oz); m.frustumCulled = false; m.receiveShadow = true; add(m, 1); (ch.near = ch.near || []).push(m); G.length = 0 }
  }
}
const HROB = ['#ffffff', '#8d8f92', '#55575b', '#b9a796', '#d9d4ca', '#6f5f58', '#a3a7a8', '#3f4246'].map(c => new T.Color(c));
const city = (x, z) => { if (PZ && PZ[(z / 10 | 0) * M.cw + (x / 10 | 0)]) return false; cen = cen || M.places.filter(p => CITY[p[0]]).map(p => [p[1], p[2], CITY[p[0]]]); for (const c of cen) if (Math.hypot(x - c[0], z - c[1]) < c[2] * (1 + .12 * Math.sin(x * .03 + z * .02))) return Math.sin(x * .019 + 1) * Math.sin(z * .023) < .82; return false };
function decode(A, head) {
  const o = []; let p = 0;
  while (p < A.length) {
    const w = { t: A[p], h: head === 3 ? A[p + 1] / 10 : 0, x: [], z: [] }, n = A[p + head - 1]; p += head;
    let x = 0, z = 0;
    for (let i = 0; i < n; i++, p += 2) { if (i) { x += A[p] << 16 >> 16; z += A[p + 1] << 16 >> 16 } else { x = A[p]; z = A[p + 1] } w.x.push(x * M.u); w.z.push(z * M.u) }
    o.push(w);
  }
  return o;
}
// Koľaj na priecestí sa drží výšky cesty; rozdiel sa rozloží na 90 m trate
function priecestia() {
  const K = (x, z) => Math.round(x / M.u) * 65536 + Math.round(z / M.u), N = new Map(); for (const w of ways) if (!w.br) w.x.forEach((x, i) => { const k = K(x, w.z[i]), o = N.get(k); if (!o || w.b < o[1]) N.set(k, [w.y[i], w.b]) });
  for (const w of lines) if (w.t === 0) { const Z = []; w.x.forEach((x, i) => { const o = N.get(K(x, w.z[i])); if (o && Math.abs(o[0] - w.y[i]) > .015) Z.push([w.l[i], o[0] - w.y[i]]) }); if (Z.length) w.y = w.y.map((y, i) => { let a = 0, b = 0; for (const [s, d] of Z) { const q = Math.max(0, 1 - Math.abs(s - w.l[i]) / 90), k = q * q * (3 - 2 * q); if (k > b) { b = k; a = d * k } } return y + a }) }
}function napoj() {
  const PR = [6, 5, 4, 2, 1, 3], K = (x, z) => Math.round(x / M.u) * 65536 + Math.round(z / M.u), nd = new Map(), G = new Map(); let pocet = 0;
  for (const w of ways) if (!w.br && w.b !== 4) for (let i = 0; i < w.x.length - 1; i++) { const a = Math.min(w.x[i], w.x[i + 1]) - 14, b = Math.max(w.x[i], w.x[i + 1]) + 14, c = Math.min(w.z[i], w.z[i + 1]) - 14, d = Math.max(w.z[i], w.z[i + 1]) + 14; for (let p = a / HC | 0; p <= b / HC; p++) for (let q = c / HC | 0; q <= d / HC; q++) { const k = key(p, q); let e = G.get(k); if (!e) G.set(k, e = []); e.push([w, w.x[i], w.z[i], w.x[i + 1], w.z[i + 1], w.y[i], w.y[i + 1]]) } }
  // hlavná cesta pri bode: vzdialenosť od jej okraja a jej výška
  const hl = (w, p0, x, z, y) => { let g = 1e9, r = 0; for (const [o, x0, z0, x1, z1, y0, y1] of G.get(key(x / HC | 0, z / HC | 0)) || []) { if (o === w || PR[o.b] < p0) continue; const dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - x0 - dx * t, z - z0 - dz * t) - o.w / 2, q = y0 + (y1 - y0) * t; if (d < g && Math.abs(q - y) < 1.5) { g = d; r = q } } return [g, r] };
  for (const w of ways) w.x.forEach((x, i) => { const k = K(x, w.z[i]); let e = nd.get(k); if (!e) nd.set(k, e = new Set()); e.add(w) });
  for (const w of ways) { w.nb = new Set(); w.x.forEach((x, i) => { for (const o of nd.get(K(x, w.z[i]))) if (o !== w) w.nb.add(o) }) }
  for (const w of ways) if (!w.br && !w.rb) for (const e of [0, 1]) {
    let X = w.x.slice(), Z = w.z.slice(), Y = Array.from(w.y); if (e) { X.reverse(); Z.reverse(); Y.reverse() }
    const k0 = K(X[0], Z[0]), all = [...nd.get(k0)]; if (all.some(o => o.br)) continue; let o = null, oi = 0;
    for (const c of all) { if (c === w || c.b === 4) continue; const i = c.x.findIndex((x, i) => K(x, c.z[i]) === k0), vn = i > 0 && i < c.x.length - 1; if ((PR[c.b] > PR[w.b] || PR[c.b] === PR[w.b] && vn) && (!o || PR[c.b] > PR[o.b])) { o = c; oi = i } }
    if (!o) continue; const D = [0]; let kon = X.length - 1; for (let i = 1; i < X.length; i++) { D.push(D[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1])); if (i < kon && nd.get(K(X[i], Z[i]))?.size > 1 && (w.b !== 4 || i > 1)) { kon = i } }
    const at = (A, d) => { let i = 1; while (i < D.length - 1 && D[i] < d) i++; return A[i - 1] + (A[i] - A[i - 1]) * Math.min(1, (d - D[i - 1]) / (D[i] - D[i - 1] || 1)) };
    const dl = Math.min(8, D[D.length - 1]), ux = (at(X, dl) - X[0]) / dl, uz = (at(Z, dl) - Z[0]) / dl, a = Math.max(0, oi - 1), b = Math.min(o.x.length - 1, oi + 1), ol = Math.hypot(o.x[b] - o.x[a], o.z[b] - o.z[a]) || 1, sn = Math.abs(ux * (o.z[b] - o.z[a]) - uz * (o.x[b] - o.x[a])) / ol; let r = Math.min(16, (o.w / 2 + 1.2) / sn), ym = null; if (sn < .4) { if (ux * (o.x[b] - o.x[a]) + uz * (o.z[b] - o.z[a]) === 0) continue; ym = [Y[0]]; const de = Math.min(70, kon < X.length - 1 ? D[kon] - 6 : D[kon] * .6); r = 0; for (let d = 1; d <= de; d++) { const [g, q] = hl(w, PR[o.b], at(X, d), at(Z, d), at(Y, d)); if (g > w.w / 2 + .5) { r = d; break } ym.push(q) } if (r < 3) continue; ym.push(ym[ym.length - 1] * 2 - ym[ym.length - 2]) }
    const L = Math.min(32, (kon < X.length - 1 ? D[kon] : D[kon] * (ym ? .9 : .5)) - r); if (L < 6) continue;
    let y0 = Y[0], bd = 1e9; for (let i = a; i < b; i++) { const dx = o.x[i + 1] - o.x[i], dz = o.z[i + 1] - o.z[i], px = at(X, r) - o.x[i], pz = at(Z, r) - o.z[i], t = Math.max(0, Math.min(1, (px * dx + pz * dz) / (dx * dx + dz * dz || 1))), g = Math.hypot(px - dx * t, pz - dz * t); if (g < bd) { bd = g; y0 = o.y[i] + (o.y[i + 1] - o.y[i]) * t } } if (ym) y0 = ym[r];
    const f1 = at(Y, r + L), s0 = ym ? (ym[r] - ym[r - 2]) / 2 : (y0 - Y[0]) / r, yh = d => { if (!ym) return Y[0] + s0 * d; const i = Math.min(r - 1, d | 0); return ym[i] + (ym[i + 1] - ym[i]) * (d - i) }, s1 = (at(Y, r + L) - at(Y, r + L - 2)) / 2, sr = (at(Y, r + 2) - at(Y, r)) / 2; let nz = Math.abs(at(Y, r) - y0); if (ym) for (let d = 1; d < r; d++) nz = Math.max(nz, Math.abs(at(Y, d) - ym[d])); if (nz < .05 && Math.abs(sr - s0) < .035) continue;
    const H3 = d => { const t = (d - r) / L, q = t * t, c = q * t; return (2 * c - 3 * q + 1) * y0 + (c - 2 * q + t) * L * s0 + (3 * q - 2 * c) * f1 + (c - q) * L * s1 }, P = X.map((x, i) => [D[i], x, Z[i], D[i] <= r ? yh(D[i]) : D[i] < r + L ? H3(D[i]) : Y[i]]);
    for (const q of [0, 3, 6, 10, 15, 21, L]) { const d = r + q; if (q > L || q < L && q > L - 2 || P.some(p => Math.abs(p[0] - d) < 1)) continue; P.push([d, at(X, d), at(Z, d), H3(d)]) }
    if (ym) for (let d = 5; d < r - 2; d += 5) if (!P.some(p => Math.abs(p[0] - d) < 1)) P.push([d, at(X, d), at(Z, d), yh(d)]);
    P.sort((p, q) => p[0] - q[0]); if (e) P.reverse(); w.x = P.map(p => p[1]); w.z = P.map(p => p[2]); w.y = Float32Array.from(P, p => p[3]); pocet++;
  }
  return pocet;
}
// ---------- plynulé oblúky ----------
// Body ciest z mapy spája lomená čiara. Medzi ne sa vložia ďalšie na hladkej krivke, ktorá pôvodnými bodmi prechádza; križovatky a mosty ostávajú na mieste.
// w.ov = poradie pôvodných bodov. Kilometre trasy (M.rl) sa nemenia, lebo sa podľa nich zapisujú čiary a chodníky.
function obluky() {
  const K = (x, z) => Math.round(x / M.u) * 65536 + Math.round(z / M.u), nd = new Map(), obs = new Set(), vl = new Map(), jd = (a, b, c, d) => { const x = c - a, z = d - b, l = Math.hypot(x, z) || 1; return [x / l, z / l, l] }, uh = (a, b) => Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]));
  const hl = w => w.b !== 4, V = 14; for (const w of ways) { w.x.forEach((x, i) => obs.add(K(x, w.z[i]))); if (hl(w)) for (const e of [0, w.x.length - 1]) { const k = K(w.x[e], w.z[e]); if (!nd.has(k)) nd.set(k, []); nd.get(k).push([w, e]) } }
  // smer von z cesty na jej konci e
  const von = (w, e) => { const o = w.ov, a = o[e ? o.length - 1 : 0], b = o[e ? o.length - 2 : 1]; return jd(w.x[b], w.z[b], w.x[a], w.z[a]) };
  // cesta, ktorá na konci plynule pokračuje: obe si musia byť navzájom najlepším pokračovaním
  const naj = (w, e) => { const i = e ? w.x.length - 1 : 0, s = von(w, e); let r = null, m = .62; for (const [o, j] of nd.get(K(w.x[i], w.z[i])) || []) { if (o === w) continue; const q = von(o, j ? 1 : 0), u = uh(s, [-q[0], -q[1]]) + (o.b === w.b ? 0 : .12) + (o.w === w.w ? 0 : .04); if (u < m) { m = u; r = [o, j ? 1 : 0, q] } } return r };
  const spoj = (a, b) => { const p = Math.min(V, a[2]), q = Math.min(V, b[2]); return jd(0, 0, a[0] * q + b[0] * p, a[1] * q + b[1] * p) }; let pocet = 0; const NW = [];
  for (const w of ways) {
    if (!hl(w) || w.br) continue; const o = w.ov, n = o.length, S = [], Tg = [], lim = w.rb ? .95 : .7; for (let i = 0; i < n - 1; i++) S.push(jd(w.x[o[i]], w.z[o[i]], w.x[o[i + 1]], w.z[o[i + 1]]));
    for (let i = 0; i < n; i++) {
      if (i && i < n - 1) { Tg.push(uh(S[i - 1], S[i]) < lim ? spoj(S[i - 1], S[i]) : null); continue }
      const e = i ? 1 : 0, r = naj(w, e), q = r && naj(r[0], r[1]); if (!r || !q || q[0] !== w) { Tg.push(null); continue } const v = [-r[2][0], -r[2][1], r[2][2]]; if (r[0].br) { Tg.push(e ? v : [-v[0], -v[1], v[2]]); continue } Tg.push(e ? spoj(S[n - 2], v) : spoj([-v[0], -v[1], v[2]], S[0]))
    }
    // sklon v bodoch, aby bol plynulý aj pozdĺžny profil
    const D = w.l, y = w.y, m = w.x.length, sk = Array.from({ length: m }, (_, i) => { const a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1); if (a === i || b === i) return (y[b] - y[a]) / (D[b] - D[a] || 1); const p = D[i] - D[a] || 1, q = D[b] - D[i] || 1; return ((y[i] - y[a]) / p * q + (y[b] - y[i]) / q * p) / (p + q) });
    const X = [w.x[0]], Z = [w.z[0]], Y = [y[0]], ov = [0], kr = w.b === 3 ? .055 : .03;
    for (let i = 0; i < n - 1; i++) {
      const a = o[i], b = o[i + 1], L = D[b] - D[a], A = S[i], T0 = Tg[i] || A, T1 = Tg[i + 1] || A, u0 = uh(T0, A), u1 = uh(A, T1), dl = L > 2 * V, t = []; for (let k = a + 1; k < b; k++) t.push(D[k] - D[a]); const pev = t.slice();
      const del = (p, q, u) => { const c = Math.min(Math.ceil(u / kr), Math.floor((q - p) / 1.1)); for (let k = 1; k < c; k++) t.push(p + (q - p) * k / c) }; if (dl) { if (u0 > .012) { del(0, V, u0 * 2); t.push(V) } if (u1 > .012) { del(L - V, L, u1 * 2); t.push(L - V) } } else if (u0 + u1 > .02) del(0, L, u0 + u1);
      t.sort((p, q) => p - q); const f = (d, p, q, R0, R1) => { const l = q - p, s = (d - p) / l, s2 = s * s, s3 = s2 * s, h1 = s3 - 2 * s2 + s, h2 = s3 - s2, c = s - (h1 + h2) - (3 * s2 - 2 * s3 - (h1 + h2)); return [w.x[a] + A[0] * (p + l * (3 * s2 - 2 * s3)) + (R0[0] * h1 + R1[0] * h2) * l, w.z[a] + A[1] * (p + l * (3 * s2 - 2 * s3)) + (R0[1] * h1 + R1[1] * h2) * l] };
      const vn = []; let dp = 0; for (const d of t) {
        if (d - dp < .7 && !pev.includes(d) || L - d < .7) continue; const [x, z] = !dl ? f(d, 0, L, T0, T1) : d < V ? f(d, 0, V, T0, A) : d > L - V ? f(d, L - V, L, A, T1) : [w.x[a] + A[0] * d, w.z[a] + A[1] * d], k = K(x, z), pv = pev.includes(d); if (!pv && obs.has(k)) continue; obs.add(k);
        let j = a; while (j < b - 1 && D[j + 1] <= D[a] + d) j++; const g = D[j + 1] - D[j] || 1, s = (D[a] + d - D[j]) / g, s2 = s * s, s3 = s2 * s; X.push(x); Z.push(z); Y.push(y[j] * (2 * s3 - 3 * s2 + 1) + y[j + 1] * (3 * s2 - 2 * s3) + (sk[j] * (s3 - 2 * s2 + s) + sk[j + 1] * (s3 - s2)) * g); vn.push([x, z, d / L]); dp = d; pocet++ }
      X.push(w.x[b]); Z.push(w.z[b]); Y.push(y[b]); ov.push(X.length - 1); if (vn.length) { const k0 = K(w.x[a], w.z[a]), k1 = K(w.x[b], w.z[b]); vl.set(k0 + '|' + k1, vn); vl.set(k1 + '|' + k0, vn.map(q => [q[0], q[1], 1 - q[2]]).reverse()) }
    }
    NW.push([w, X, Z, Y, ov])
  }
  for (const [w, X, Z, Y, ov] of NW) { w.x = X; w.z = Z; w.y = Float32Array.from(Y); w.ov = ov }
  // trasa ide po tých istých bodoch
  const R = M.route, N = [], L2 = [], ix = []; let s = 0; R.forEach((p, i) => { ix.push(N.length); N.push(p); L2.push(s); const q = R[i + 1]; if (!q) return; const l = Math.hypot(q[0] - p[0], q[1] - p[1]), v = vl.get(K(p[0], p[1]) + '|' + K(q[0], q[1])); if (v) for (const c of v) { N.push([c[0], c[1]]); L2.push(s + l * c[2]) } s += l }); M.route = N; M.rl = L2; M.stops = M.stops.map(i => ix[i]); return pocet;
}
// Šírka cesty z počtu pruhov v OSM; bez údaja bežná šírka danej triedy
function laneInfo(w) {
  w.b = w.t & 7; w.one = !!(w.t & 8); w.sp = (w.t >> 7 & 15) * 10; w.rb = !!(w.t & 2048); w.br = !!(w.t & 4096); const n = w.t >> 4 & 7, d = w.b === 0 ? 2 : w.one ? 1 : 2; w.n = n || d;
  w.w = w.b === 4 ? 3.8 : w.b === 3 ? (w.n === 1 && !w.one ? 4 : w.one ? 4.4 : 5.8) : w.b === 0 ? w.n * 3.75 + 3 : w.one ? w.n * 3.5 + 1.3 : w.n < 3 ? WID[w.b] : w.n * 3.4 + 1;
}
function prepWay(w) {           // dĺžky a zrazené normály v bodoch
  const n = w.x.length; w.l = [0]; w.nx = []; w.nz = [];
  for (let i = 1; i < n; i++) w.l.push(w.l[i - 1] + Math.hypot(w.x[i] - w.x[i - 1], w.z[i] - w.z[i - 1]));
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    const d = (p, q) => { const x = w.x[q] - w.x[p], z = w.z[q] - w.z[p], l = Math.hypot(x, z) || 1; return [x / l, z / l] };
    let [ax, az] = a === i ? d(i, b) : d(a, i), [bx, bz] = b === i ? d(a, i) : d(i, b); if (RON(w.x[i], w.z[i])) { if (!ax && !az) { ax = bx; az = bz } else if (!bx && !bz) { bx = ax; bz = az } } // zdvojený bod v mape
    let x = ax + bx, z = az + bz; const l = Math.hypot(x, z) || 1; x /= l; z /= l;
    const m = Math.min(1.6, 1 / Math.max(.4, x * ax + z * az)); w.nx.push(-z * m); w.nz.push(x * m);
  }
}
// ---------- plynulé prechody medzi počtami pruhov ----------
// w.tr[koniec] = { L, q }: q sú polohy hraníc pruhov priamo v uzle (m od osi, + vpravo v smere cesty); do vzdialenosti L sa plynulo zmenia na bežné
const PM = w => w.one ? w.n : Math.max(2, w.n), PB = w => { if (w.pb) return w.pb; const m = PM(w); return w.pb = Array.from({ length: m + 1 }, (_, j) => (-.455 + .91 * j / m) * w.w) };
const PG = w => w.one ? [0, w.n] : w.n < 3 ? [1, 1] : w.fw > 0 && w.fw < w.n ? [w.n - w.fw, w.fw] : [w.n >> 1, w.n - (w.n >> 1)];
function prof(w, d) {
  if (!w.tr) return null; const T = w.l[w.l.length - 1]; for (const e of [0, 1]) { const r = w.tr[e]; if (!r) continue; const t = (e ? T - d : d) / r.L; if (t >= 1) continue; const u = Math.max(0, t), s = u * u * (3 - 2 * u), B = PB(w); return r.q.map((v, j) => v + (B[j] - v) * s) } return null;
}
const kraje = (w, d) => { const p = prof(w, d); return p && [p[0] - w.w * .045, p[p.length - 1] + w.w * .045] };
// posun stredu pruhu k (0 = pravý) oproti bežnej polohe, + vpravo v smere jazdy
function pruhPosun(w, d, dir, k) { const p = prof(w, d); if (!p) return 0; const B = PB(w), m = B.length - 1, j = Math.max(0, Math.min(m - 1, dir > 0 ? m - 1 - k : k)); return ((p[j] + p[j + 1]) - (B[j] + B[j + 1])) / 2 * dir }
function prechody() {
  const K = (x, z) => Math.round(x / M.u) * 65536 + Math.round(z / M.u), nd = new Map(), flip = E => E.map(v => -v).reverse(), PR = [6, 5, 4, 2, 1, 3]; let pocet = 0;
  for (const w of ways) if (w.b !== 4) for (let i = 0; i < w.x.length; i++) { const k = K(w.x[i], w.z[i]); let a = nd.get(k); if (!a) nd.set(k, a = []); a.push([w, i]) }
  const konce = (x, z) => (nd.get(K(x, z)) || []).filter(([w, i]) => i === 0 || i === w.x.length - 1).map(([w, i]) => { const e = i ? 1 : 0, S = e ? -1 : 1; let j = i, l = 0; while (l < 9 && j + S >= 0 && j + S < w.x.length) { j += S; l = Math.hypot(w.x[j] - w.x[i], w.z[j] - w.z[i]) } l = l || 1; const ux = (w.x[j] - w.x[i]) / l, uz = (w.z[j] - w.z[i]) / l; return { w, e, ux, uz, tx: e ? -ux : ux, tz: e ? -uz : uz } });
  const fit = (E, n, s) => { const m = E.length - 1; return Array.from({ length: n + 1 }, (_, j) => n < m ? E[0] + (E[m] - E[0]) * j / n : s === 'L' ? E[Math.max(0, j - (n - m))] : E[Math.min(j, m)]) };
  const set = (p, q) => { const w = p.w, B = PB(w); if (w.rb || q.some((v, j) => !(v === v)) || q.length !== B.length) return; let r = 0; q.forEach((v, j) => r = Math.max(r, Math.abs(v - B[j]))); if (r < .13) return; if (w.br && (q[0] < -w.w / 2 - .1 || q[q.length - 1] > w.w / 2 + .1)) return; if (!w.tr) w.tr = [null, null]; if (!w.tr[p.e]) pocet++; w.tr[p.e] = { q, L: Math.min(75, Math.max(w.b === 0 || w.b === 5 ? 60 : w.sp >= 70 ? 52 : 36, r * 11)) } };
  const dot = (a, b, c, d) => a * c + b * d, vpravo = (tx, tz, ux, uz) => -tz * ux + tx * uz;
  // na ktorej strane pribúda alebo ubúda pruh: podľa toho, kam sa na druhom konci odbočuje
  const strana = p => { let w = p.w, e = 1 - p.e; for (let g = 0; g < 5; g++) { const i = e ? w.x.length - 1 : 0, A = konce(w.x[i], w.z[i]), me = A.find(a => a.w === w && a.e === e); if (!me) return 'R'; const O = A.filter(a => a !== me); if (O.length === 1 && O[0].w.one && O[0].w.n >= p.w.n && O[0].e !== e) { w = O[0].w; e = 1 - O[0].e; continue } let R = 0, L = 0; for (const o of O) { if (o.w.one && (o.e === 0) !== (e === 1)) continue; const v = vpravo(me.tx, me.tz, o.ux, o.uz); if (v > .25) R++; else if (v < -.25) L++ } return L && !R ? 'L' : 'R' } return 'R' };
  const par1 = (a, b) => { // a vchádza do uzla, b z neho vychádza
    const [W, N] = a.w.n > b.w.n || a.w.n === b.w.n && a.w.w > b.w.w ? [a, b] : [b, a]; set(W, fit(PB(N.w), W.w.n, W.w.n === N.w.n ? 'R' : strana(W))) };
  const par2 = (a, b) => { const la = a.w.l[a.w.l.length - 1], lb = b.w.l[b.w.l.length - 1], ma = PM(a.w), mb = PM(b.w), [W, N] = ma > mb || ma === mb && (Math.abs(a.w.w - b.w.w) > .2 ? a.w.w > b.w.w : la > lb) ? [a, b] : [b, a]; if (W.w.b === 5 || N.w.b === 5) return; let E = PB(N.w), [l, r] = PG(N.w); const [L, R] = PG(W.w); if (W.e === N.e) { E = flip(E); [l, r] = [r, l] } set(W, [...fit(E.slice(0, l + 1), L, 'R'), ...fit(E.slice(l), R, 'L').slice(1)]) };
  for (const A of nd.values()) {
    if (A.length < 2 || A.some(([w]) => w.rb)) continue; const [w0, i0] = A[0], P = konce(w0.x[i0], w0.z[i0]), TH = A.filter(([w, i]) => i > 0 && i < w.x.length - 1); if (!P.length) continue;
    if (TH.length) { if (TH.length > 1) continue; const [M0, i] = TH[0], dx = M0.x[i + 1] - M0.x[i - 1], dz = M0.z[i + 1] - M0.z[i - 1], l = Math.hypot(dx, dz) || 1;
      for (const p of P) { if (!p.w.one) continue; const c = dot(p.tx, p.tz, dx / l, dz / l), s = c > 0 ? 1 : -1; if (Math.abs(c) < .8 || M0.one && s < 0) continue; let E = s > 0 ? PB(M0) : flip(PB(M0)); const g = PG(M0); if (!M0.one) E = E.slice(-(s > 0 ? g[1] : g[0]) - 1); const m = E.length - 1, v = vpravo(p.tx, p.tz, p.ux, p.uz); set(p, p.w.n >= m ? fit(E, p.w.n, v > 0 ? 'R' : 'L') : v > 0 || !M0.one ? E.slice(m - p.w.n) : E.slice(0, p.w.n + 1)) } continue }
    const tw = P.filter(p => !p.w.one), on = P.filter(p => p.w.one), vz = new Set();
    if (tw.length > 1) { let b = -.8, h = null; for (let i = 0; i < tw.length; i++) for (let j = i + 1; j < tw.length; j++) { const c = dot(tw[i].ux, tw[i].uz, tw[j].ux, tw[j].uz) - (PR[tw[i].w.b] + PR[tw[j].w.b]) * .02; if (c < b) { b = c; h = [tw[i], tw[j]] } } if (h) par2(...h) }
    if (tw.length === 1 && on.length) { const T0 = tw[0], m = PM(T0.w), g = PG(T0.w), kr = T0.e ? g[1] : g[0], E = T0.e ? PB(T0.w) : flip(PB(T0.w));
      for (const o of on) { const c = dot(o.ux, o.uz, -T0.ux, -T0.uz); if (c < .5) continue; vz.add(o); const Q = o.e === 0 ? E.slice(m - kr) : flip(E).slice(kr); set(o, fit(Q, o.w.n, 'L')) } }
    const R = on.filter(o => !vz.has(o)), I = R.filter(o => o.e === 1), O = R.filter(o => o.e === 0);
    const kmen = (T0, V) => { const X = V.map(p => ({ p, c: dot(p.tx, p.tz, T0.tx, T0.tz), v: vpravo(T0.tx, T0.tz, p.ux, p.uz) })).filter(q => q.c > .6).sort((a, b) => a.v - b.v); if (!X.length) return; const E = PB(T0.w), N = T0.w.n; if (X.length === 1) { if (X[0].c > .7) T0.e ? par1(T0, X[0].p) : par1(X[0].p, T0); return } if (X.length > 2) return;
      const [l, r] = X.map(q => q.p); let kl = l.w.n, kr = r.w.n; if (kl + kr > N) { kl = Math.min(kl, N); kr = Math.min(kr, N) } else if (kl >= kr) kl = N - kr; else kr = N - kl; set(l, fit(E.slice(0, kl + 1), l.w.n, 'L')); set(r, fit(E.slice(N - kr), r.w.n, 'R')) };
    if (I.length === 1 && O.length) kmen(I[0], O); else if (O.length === 1 && I.length) kmen(O[0], I); else for (const a of I) { let b = .95, h = null; for (const o of O) { const c = dot(a.tx, a.tz, o.tx, o.tz); if (c > b) { b = c; h = o } } if (h) par1(a, h) }
  }
  for (const w of ways) if (w.tr) { const T = w.l[w.l.length - 1], f = w.tr[0] && w.tr[1] ? .49 : .94; for (const r of w.tr) if (r) r.L = Math.max(1, Math.min(r.L, T * f)) }
  // krátke spojky vnútri veľkej križovatky sú bez čiar
  const ram = w => [0, w.x.length - 1].map(i => (nd.get(K(w.x[i], w.z[i])) || []).reduce((a, [o, j]) => a + (j > 0 && j < o.x.length - 1 ? 2 : 1), 0));
  for (const w of ways) { if (w.b === 4 || w.b === 3 || w.rb) continue; const T = w.l[w.l.length - 1]; if (T > 40) continue; const [a, b] = ram(w); if (a < 3 || b < 3) continue; const x = (w.x[0] + w.x[w.x.length - 1]) / 2, z = (w.z[0] + w.z[w.z.length - 1]) / 2; if (T < 24 || SEM.some(q => Math.hypot(q[0] - x, q[1] - z) < 42)) w.vk = 1 }
  return pocet;
}
// kus cesty s meniacou sa šírkou: asfalt a namaľované čiary
function pasPrechod(b, w, i, t0, t1, lift, own) {
  const l0 = w.l[i], len = w.l[i + 1] - l0, P = (t, o) => { const nx = w.nx[i] + (w.nx[i + 1] - w.nx[i]) * t, nz = w.nz[i] + (w.nz[i + 1] - w.nz[i]) * t, x = w.x[i] + (w.x[i + 1] - w.x[i]) * t + nx * o, z = w.z[i] + (w.z[i + 1] - w.z[i]) * t + nz * o; return [x, (own ? w.y[i] + (w.y[i + 1] - w.y[i]) * t + (w.bk ? w.bk[i] + (w.bk[i + 1] - w.bk[i]) * t : 0) * o : hAt(x, z)) + lift, z] };
  const n = Math.min(w.n, 6), S = styl(w), s = S[Math.min(S.length - 1, (l0 + len * (t0 + t1) / 2) / 6 | 0)], c = s & 3, e = s >> 2, g = PG(w), dv = w.one || n < 3 ? 0 : g[0], A = own ? 1 : 3, C2 = own ? 2 : 6, mg = w.w * .045, B = PB(w), zb = w.b === 3 && !(w.fl & 16);
  const asf = zb ? b.res : b['r1000' + (w.b === 5 ? 'l' : '')] || (b['r1000' + (w.b === 5 ? 'l' : '')] = new Buf()), lin = b.lin || (b.lin = new Buf()), V = zb ? 12 : 9; let pr = null, pp = null;
  for (let a = 0; a <= A; a++) { const t = t0 + (t1 - t0) * a / A, d = l0 + len * t, p = prof(w, d) || B, x0 = p[0] - mg, x1 = p[p.length - 1] + mg, row = Array.from({ length: C2 + 1 }, (_, k) => P(t, x0 + (x1 - x0) * k / C2)), v = d / V;
    if (pr) for (let k = 0; k < C2; k++) { const u = k / C2, q = (k + 1) / C2; asf.tri(pr[0][k], pr[0][k + 1], row[k], UP, [u, pr[1]], [q, pr[1]], [u, v]); asf.tri(pr[0][k + 1], row[k + 1], row[k], UP, [q, pr[1]], [q, v], [u, v]) }
    if (pp && !zb) { const cara = (f, ds) => { let a0 = 0, a1 = 1; const D0 = pp.d, D1 = d, Z = []; if (ds) { const pe = ds === 2 ? 3 : 9, za = ds === 2 ? 1.5 : 6; for (let k = Math.floor(D0 / pe); k * pe < D1; k++) { const u = Math.max(D0, k * pe + za), q = Math.min(D1, k * pe + pe); if (q > u + .02) Z.push([(u - D0) / (D1 - D0), (q - D0) / (D1 - D0)]) } } else Z.push([0, 1]); for (const [u, q] of Z) { const o0 = f(pp.p) + (f(p) - f(pp.p)) * u, o1 = f(pp.p) + (f(p) - f(pp.p)) * q, T0 = pp.t + (t - pp.t) * u, T1 = pp.t + (t - pp.t) * q, y = r => { r[1] += .012; return r }; const h = ds === 2 ? .125 : .075, k0 = y(P(T0, o0 - h)), k1 = y(P(T0, o0 + h)), k2 = y(P(T1, o1 + h)), k3 = y(P(T1, o1 - h)); lin.tri(k0, k1, k3, UP, QN, QN, QN); lin.tri(k1, k2, k3, UP, QN, QN, QN) } };
      if (e === 1 || e === 2) cara(q => q[0] + .07); if (e === 1 || e === 3) cara(q => q[q.length - 1] - .07);
      if (c) for (let j = 1; j < n; j++) { const uz = Math.min(p[j] - p[j - 1], p[j + 1] - p[j]); if (j === dv) { if (n > 3) { cara(q => q[j] - .14); cara(q => q[j] + .14) } else cara(q => q[j]) } else if (uz > 1.1) cara(q => q[j], uz < (B[B.length - 1] - B[0]) / n - .18 ? 2 : c !== 2) } }
    pr = [row, v]; pp = { p, d, t } }
}
// Najbližší okraj cesty: {d: vzdialenosť od okraja (záporná = na ceste), w, i}
const hit = { d: 1e9, w: null, i: 0, c: 0 };
function near(x, z, gr, skip) {
  hit.d = 1e9; hit.w = null; const a = hash.get(key(x / HC | 0, z / HC | 0)); if (!a) return hit;
  for (let k = 0; k < a.length; k += 2) {
    const w = ways[a[k]]; if (gr && w.br || w === skip) continue; const i = a[k + 1], ax = w.x[i], az = w.z[i], dx = w.x[i + 1] - ax, dz = w.z[i + 1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), c = Math.hypot(x - ax - dx * t, z - az - dz * t); let d = c - w.w / 2; if (w.tr && c < w.w / 2 + 12) { const E = kraje(w, w.l[i] + (w.l[i + 1] - w.l[i]) * t); if (E) { const s = (z - az) * dx - (x - ax) * dz > 0 ? c : -c; d = Math.max(E[0] - s, s - E[1]) } }
    if (d < hit.d) { hit.d = d; hit.w = w; hit.i = i; hit.c = c }
  }
  return hit;
}

// ---------- skutočné čiary a chodníky ----------
// Hlavná cesta podľa Street View (6/2026). Metre od Rajca: [od, do, stred, kraje]. Stred: 0 bez čiary, 1 prerušovaná, 2 plná. Kraje: 0 bez čiar, 1 obe, 2 vľavo, 3 vpravo (v smere do Žiliny).
const CIARY = [[0, 400, 0, 0], [400, 800, 2, 0], [800, 1050, 1, 3], [1050, 1300, 0, 0], [1300, 1500, 2, 0], [1500, 1950, 2, 1], [1950, 2300, 1, 1], [2300, 2500, 2, 1], [2500, 2750, 0, 0], [2750, 3000, 1, 0], [3000, 3300, 1, 3], [3300, 4000, 2, 1], [4000, 4300, 1, 1], [4300, 4500, 2, 1], [4500, 5250, 1, 1], [5250, 5500, 1, 0], [5500, 5800, 1, 1], [5800, 6050, 1, 0], [6050, 6500, 2, 0], [6500, 6850, 0, 0], [6850, 7450, 1, 1], [7450, 8000, 1, 0], [8000, 8300, 1, 1], [8300, 8550, 2, 2], [8550, 8950, 1, 2], [8950, 9200, 1, 0], [9200, 9500, 2, 1], [9500, 9900, 2, 2], [9900, 10800, 2, 1], [10800, 11050, 1, 1], [11050, 11550, 2, 1], [11550, 12550, 1, 1], [12550, 12750, 2, 3], [12750, 14000, 1, 1], [14000, 14550, 2, 3], [14550, 15500, 1, 1], [15500, 15800, 2, 1], [15800, 16100, 1, 1], [16100, 16400, 2, 0], [16400, 16550, 1, 0], [16550, 17300, 2, 1], [19950, 20400, 1, 0], [20400, 21000, 2, 1]];
// Chodníky pri ceste, ktoré v OpenStreetMap chýbajú a na Street View sú: [od, do, strana (−1 vľavo, 1 vpravo), asfalt]
const CHOD = [[250, 420, -1, 0], [2520, 2750, 1, 1], [3040, 3300, 1, 0], [5800, 6060, 1, 0], [8550, 9200, 1, 0], [12540, 12730, -1, 1], [16340, 16500, 1, 1]];
const pav = [], ph = new Map(), phit = { d: 1e9, w: null, lf: 0 }; let rg = null, rdBase = null;
function naTrase(x, z, fx, fz) {
  if (!rg) { rg = { h: new Map(), l: M.rl }; const r = M.route; for (let i = 0; i < r.length - 1; i++) { const dx = r[i + 1][0] - r[i][0], dz = r[i + 1][1] - r[i][1], l = Math.hypot(dx, dz); const n = Math.max(1, Math.ceil(l / 20)); for (let k = 0; k <= n; k++) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const q = key(((r[i][0] + dx * k / n) / 40 | 0) + a, ((r[i][1] + dz * k / n) / 40 | 0) + b); let e = rg.h.get(q); if (!e) rg.h.set(q, e = []); if (e[e.length - 1] !== i) e.push(i) } } }
  const a = rg.h.get(key(x / 40 | 0, z / 40 | 0)); if (!a) return null; let bd = 5, R = null; const r = M.route; for (const i of a) { const dx = r[i + 1][0] - r[i][0], dz = r[i + 1][1] - r[i][1], l = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((x - r[i][0]) * dx + (z - r[i][1]) * dz) / l / l)), d = Math.hypot(x - r[i][0] - dx * t, z - r[i][1] - dz * t), c = (dx * fx + dz * fz) / l; if (d < bd && Math.abs(c) > .8) { bd = d; R = { s: rg.l[i] + (rg.l[i + 1] - rg.l[i]) * t, d: c > 0 ? 1 : -1 } } } return R;
}
// Bod a smer cesty v metri d
function naCeste(w, d) { d = Math.max(0, Math.min(w.l[w.l.length - 1], d)); let i = 0; while (i < w.l.length - 2 && w.l[i + 1] < d) i++; const l = w.l[i + 1] - w.l[i] || 1, t = (d - w.l[i]) / l, dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], q = Math.hypot(dx, dz) || 1; return [w.x[i] + dx * t, w.z[i] + dz * t, dx / q, dz / q, i] }
// Druh čiar po 6 m: stred | kraje << 2
function styl(w) {
  if (w.st) return w.st; const L = w.l[w.l.length - 1], n = Math.max(1, Math.ceil(L / 6)), S = w.st = new Uint8Array(n), fl = w.fl, two = !w.one && w.n === 2, no = w.vk || fl & 8 && !(fl & 16), ter = w.b === 2 && fl & 32 && !(fl & 16), rul = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    const [x, z, fx, fz, i] = naCeste(w, (k + .5) * 6), town = cls(x, z) === 3 || cls(x - fz * 14, z + fx * 14) === 3 || cls(x + fz * 14, z - fx * 14) === 3; let c = 1, e = 1;
    if (no) c = e = 0; else if (w.b === 3) e = 0; else if (ter) { c = town ? 0 : 1; e = 0 } else if (w.b === 2) e = town ? 0 : 1; if (w.n < 2) c = 0;
    const r = two && (w.b === 1 || w.b === 2) && naTrase(x, z, fx, fz), t = r && CIARY.find(q => r.s >= q[0] && r.s < q[1]); if (t) { c = t[2]; e = t[3]; if (r.d < 0 && e > 1) e = 5 - e }
    else if (two && c === 1) { const a = naCeste(w, k * 6 - 17), b = naCeste(w, k * 6 + 23); if (Math.abs(Math.atan2(a[2] * b[3] - a[3] * b[2], a[2] * b[2] + a[3] * b[3])) > .24 || w.br && L > 25 && w.b < 3) rul[k] = 1 }
    if (c === 1) for (const q of SEM) if (Math.abs(q[0] - x) < 28 && Math.abs(q[1] - z) < 28 && Math.hypot(q[0] - x, q[1] - z) < 28) { c = 2; break }
    // kraj jazdného pásu sa nekreslí tam, kde sa pásy zbiehajú
    if (e && (w.one || w.b === 5)) { const pf = prof(w, (k + .5) * 6), f = s => { const o = pf ? (s < 0 ? pf[0] : pf[pf.length - 1]) : (w.w / 2 - .3) * s, h = near(x - fz * o, z + fx * o, 0, w); return h.d < 0 && h.w.b !== 4 && Math.abs(h.w.y[h.i] - w.y[i]) < 1.5 }, l = e !== 3 && !f(-1), p = e !== 2 && !f(1); e = l ? p ? 1 : 2 : p ? 3 : 0 }
    S[k] = c | e << 2;
  }
  for (let k = 0; k < n; k++) if (rul[k]) for (let j = Math.max(0, k - 2); j <= Math.min(n - 1, k + 2); j++) if ((S[j] & 3) === 1) S[j]++;
  return S;
}
const SEM = [];
function druh(w, d) { const S = styl(w), s = S[Math.min(S.length - 1, d / 6 | 0)], n = Math.min(w.n, 6), f = w.fw, dv = w.one || n < 3 ? 0 : f > 0 && f < n ? n - f : n % 2 ? 0 : n / 2; return 'r' + n + dv + (s & 3) + (s >> 2) + (w.b === 5 ? 'l' : '') }
function roadMat(k) {
  if (k === 'lin' && !mats.lin) { mats.lin = new T.MeshStandardMaterial({ color: '#cfcec6', roughness: .66, polygonOffset: true, polygonOffsetFactor: -4.5, polygonOffsetUnits: -5 }); mats.lin.envMapIntensity = mats.res.envMapIntensity }
  if (mats[k]) return mats[k]; const n = +k[1], dv = +k[2], c = +k[3], e = +k[4], m = mats[k] = new T.MeshStandardMaterial({ roughness: .86, polygonOffset: true, polygonOffsetFactor: k[5] ? -3 : n < 2 ? -3.5 : -4, polygonOffsetUnits: -4 }); m.envMapIntensity = mats.res.envMapIntensity;
  m.map = tex(512, 1024, (g, w, h) => {
    g.drawImage(rdBase, 0, 0); const a = w * .045, b = w * .955, t = n > 2 ? 9 : 10, X = [], ln = (x, y) => { g.fillStyle = '#e6e5dc'; g.fillRect(x - t / 2, 0, t, y); X.push(x) }; if (e === 1 || e === 2) ln(a + t / 2, h); if (e === 1 || e === 3) ln(b - t / 2, h);
    if (c) for (let i = 1; i < n; i++) { const x = a + (b - a) * i / n; if (i === dv) { if (n > 3) { ln(x - t, h); ln(x + t, h) } else ln(x, h) } else ln(x, c === 2 ? h : h / 3) }
    const r = rng(n * 7 + c); for (const x of X) for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(75,76,80,${.15 + r() * .5})`; g.fillRect(x - t / 2 + r() * t, r() * h, 1 + r() * 2.5, 1 + r() * 5) }
  }); if (ultraV) UL.foto(m, UL.cestaF(k)); return povrch(m, true);
}
// Najbližší okraj cesty aj so smerom od nej. co: 0 bežné cesty, 1 účelové, 2 krátke mosty
const ok = { d: 1e9, w: null, ux: 0, uz: 0, fx: 0, fz: 0 };
function okraj(x, z, co, skip) {
  ok.d = 1e9; ok.w = null; const a = hash.get(key(x / HC | 0, z / HC | 0)); if (a) for (let k = 0; k < a.length; k += 2) {
    const w = ways[a[k]]; if (w === skip || (co === 2 ? !w.br || w.b === 0 || w.l[w.l.length - 1] > 60 : w.br || (w.b === 4 && !w.bay) !== (co === 1))) continue; const i = a[k + 1], ax = w.x[i], az = w.z[i], dx = w.x[i + 1] - ax, dz = w.z[i + 1] - az, l = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l / l)), px = x - ax - dx * t, pz = z - az - dz * t, c = Math.hypot(px, pz); let d = c - w.w / 2; if (w.tr && c < w.w / 2 + 12) { const E = kraje(w, w.l[i] + (w.l[i + 1] - w.l[i]) * t); if (E) { const s = (z - az) * dx - (x - ax) * dz > 0 ? c : -c; d = Math.max(E[0] - s, s - E[1]) } }
    if (d < ok.d) { ok.d = d; ok.w = w; ok.fx = dx / l; ok.fz = dz / l; if (c > .02) { ok.ux = px / c; ok.uz = pz / c } else { ok.ux = -dz / l; ok.uz = dx / l } }
  } return ok;
}
function nearP(x, z) { phit.d = 1e9; phit.w = null; const a = ph.get(key(x / HC | 0, z / HC | 0)); if (a) for (let k = 0; k < a.length; k += 2) { const w = pav[a[k]], i = a[k + 1], ax = w.x[i], az = w.z[i], dx = w.x[i + 1] - ax, dz = w.z[i + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - ax - dx * t, z - az - dz * t) - w.w / 2; if (d < phit.d) { phit.d = d; phit.w = w; phit.lf = w.lf[i] + (w.lf[i + 1] - w.lf[i]) * t } } return phit }
// Chodník: pri ceste sa pritlačí k obrubníku, cez vozovku sa preruší, cez vjazd sa zníži
function addPav(X, Z, wd, mt, sd) {
  const x = [X[0]], z = [Z[0]]; for (let i = 1; i < X.length; i++) { const l = Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]); if (l < .05) continue; const n = Math.ceil(l / 3); for (let k = 1; k <= n; k++) { x.push(X[i - 1] + (X[i] - X[i - 1]) * k / n); z.push(Z[i - 1] + (Z[i] - Z[i - 1]) * k / n) } }
  const n = x.length; if (n < 2) return; const w = { x, z, w: wd, mt, g: new Uint8Array(n), lf: new Float32Array(n).fill(.1), ks: new Int8Array(n), id: pav.length }, x0 = x.slice(), z0 = z.slice(), hw = wd / 2, lim = sd ? 1.7 : .3;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let dx = x0[b] - x0[a], dz = z0[b] - z0[a]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const q = okraj(x0[i], z0[i], 0);
    if (q.w) { const par = Math.abs(q.fx * dx + q.fz * dz) > .8, gp = q.d - hw; if (par && q.d > -2.8 && gp < lim) { const k = gp < lim * .6 ? 1 : (lim - gp) / (lim * .4), m = (.08 - gp) * k; x[i] += q.ux * m; z[i] += q.uz * m; if (k > .5) { w.lf[i] = LIFT[q.w.bay || q.w.b] + .12; w.ks[i] = q.ux * dz - q.uz * dx > 0 ? 1 : -1 } if (okraj(x[i], z[i], 0, q.w).d < hw - .4) w.g[i] = 1 } else if (q.d < (par ? hw - .3 : .05)) w.g[i] = 1 }
    if (okraj(x[i], z[i], 1).d < .3) { w.lf[i] = Math.min(w.lf[i], .15); w.ks[i] = 0 } if (okraj(x[i], z[i], 2).d < 3 || onPad(x[i], z[i], .2) || onRail(x[i], z[i])) w.g[i] = 1; w.lf[i] += w.id % 5 * .004;
  }
  prepWay(w); pav.push(w); for (let i = 0; i < n - 1; i++) { if (w.g[i] || w.g[i + 1]) continue; slot(key((x[i] + x[i + 1]) / 2 / CH | 0, (z[i] + z[i + 1]) / 2 / CH | 0)).p.push([w.id, i]); const e = hw + 9, X0 = Math.min(x[i], x[i + 1]) - e, X1 = Math.max(x[i], x[i + 1]) + e, Z0 = Math.min(z[i], z[i + 1]) - e, Z1 = Math.max(z[i], z[i + 1]) + e; for (let a = Math.max(0, X0 / HC | 0); a <= X1 / HC; a++) for (let b = Math.max(0, Z0 / HC | 0); b <= Z1 / HC; b++) { const k = key(a, b); let h = ph.get(k); if (!h) ph.set(k, h = []); h.push(w.id, i) } }
}
function chodniky(A) {
  for (const w of decode(A, 2)) addPav(w.x, w.z, (w.t >> 4) / 10, w.t & 1, w.t >> 1 & 1);
  // chodníky, ktoré sú v mape len ako vlastnosť cesty
  for (const w of ways) { if (w.b < 1 || w.b > 3 || w.br) continue; const L = w.l[w.l.length - 1], n = Math.ceil(L / 3), wd = w.b < 3 ? 1.7 : 1.4, o = w.w / 2 + .08 + wd / 2; for (const s of [-1, 1]) { let X = [], Z = [], mt = 1; for (let k = 0; k <= n + 1; k++) { let on = false; if (k <= n) { const [x, z, fx, fz] = naCeste(w, k * L / n); on = !!(w.fl & (s < 0 ? 1 : 2)); if (!on && w.b < 4) { const r = naTrase(x, z, fx, fz), c = r && CHOD.find(q => r.s >= q[0] && r.s <= q[1] && q[2] * r.d === s); if (c) { on = true; mt = c[3] } } if (!on && w.b > 1) { const v = pohlad(x, z, -fz * s, fx * s); if (v && v.ch && nearP(x - fz * o * s, z + fx * o * s).d > .5) { on = true; mt = v.ch - 1 } } if (on) { X.push(x - fz * o * s); Z.push(z + fx * o * s) } } if (!on) { if (X.length > 2) addPav(X, Z, wd, mt, 1); X = []; Z = [] } } } }
}
function chodnik(b, w, i) {
  const B = w.mt ? b.walkA : b.walk, hw = w.w / 2, E = j => { const nx = w.nx[j], nz = w.nz[j], l = Math.hypot(nx, nz) || 1, P = [w.x[j] - nx * hw, 0, w.z[j] - nz * hw], Q = [w.x[j] + nx * hw, 0, w.z[j] + nz * hw], a = hAt(P[0], P[2]), c = hAt(Q[0], Q[2]), f = w.lf[j], k = w.ks[j]; if (k < 0) { P[1] = a + f; Q[1] = Math.max(c + .06, P[1] - .05) } else if (k > 0) { Q[1] = c + f; P[1] = Math.max(a + .06, Q[1] - .05) } else { P[1] = a + f; Q[1] = c + f; const m = hAt(w.x[j], w.z[j]) + f - .02 - (P[1] + Q[1]) / 2; if (m > 0) { P[1] += m; Q[1] += m } } return [P, Q, w.l[j] / 2.4, k, [nx / l, 0, nz / l]] };
  const p = E(i), q = E(i + 1), U = w.w / 2.4, mix = (a, t) => [a[0][0] + (a[1][0] - a[0][0]) * t, a[0][1] + (a[1][1] - a[0][1]) * t, a[0][2] + (a[1][2] - a[0][2]) * t], down = (a, d) => [a[0], a[1] - d, a[2]], quad = (o, a, c, d, e, N, u0, u1) => { o.tri(a, c, d, N, [u0, p[2]], [u1, p[2]], [u1, q[2]]); o.tri(a, d, e, N, [u0, p[2]], [u1, q[2]], [u0, q[2]]) };
  const kl = p[3] < 0 && q[3] < 0 ? .13 / w.w : 0, kr = p[3] > 0 && q[3] > 0 ? 1 - .13 / w.w : 1; quad(B, mix(p, kl), mix(p, kr), mix(q, kr), mix(q, kl), UP, kl * U, kr * U);
  if (kl) quad(b.krb, p[0], mix(p, kl), mix(q, kl), q[0], UP, .3, .9); if (kr < 1) quad(b.krb, mix(p, kr), p[1], q[1], mix(q, kr), UP, .3, .9);
  const n0 = [-p[4][0], 0, -p[4][2]]; quad(kl ? b.krb : B, down(p[0], .32), p[0], q[0], down(q[0], .32), n0, 0, .25); quad(kr < 1 ? b.krb : B, down(p[1], .32), p[1], q[1], down(q[1], .32), p[4], 0, .25);
}
// Svetlo pod lampami leží na zemi: sieť presne kopíruje terén, jas je v bodoch. L = [x, z, natočenie], a/b = polomery svetla
function svetloNaZemi(L, ox, oz, a = 11.5, b = 13.6, A = 1.7) {
  const V = new Map(), I = new Map(), P = [], Cl = [], X = []; for (const [x, z, r] of L) { const cx = x + Math.cos(r) * A, cz = z - Math.sin(r) * A; for (let j = Math.floor((cz - b) / FS); j <= Math.ceil((cz + b) / FS); j++) for (let i = Math.floor((cx - a) / FS); i <= Math.ceil((cx + a) / FS); i++) { const q = 1 - Math.hypot((i * FS - cx) / a, (j * FS - cz) / b); if (q <= 0) continue; const k = i * 8192 + j; V.set(k, Math.min(1.15, (V.get(k) || 0) + q)) } }
  const v = (i, j) => { const k = i * 8192 + j; let n = I.get(k); if (n === undefined) { n = P.length / 3; I.set(k, n); const x = i * FS, z = j * FS, q = V.get(k) || 0; P.push(x - ox, hAt(x, z) + .24, z - oz); Cl.push(q, q * .625, q * .255) } return n }, C2 = new Set(); for (const k of V.keys()) { const i = Math.floor(k / 8192), j = k - i * 8192; for (const [p, q] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) C2.add((i + p) * 8192 + j + q) }
  for (const k of C2) { const i = Math.floor(k / 8192), j = k - i * 8192, p = v(i, j), q = v(i, j + 1), r = v(i + 1, j), s = v(i + 1, j + 1); X.push(p, q, r, r, q, s) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Cl, 3)); g.setIndex(X); return g;
}
// Miesto za chodníkom: kam sa dá postaviť plot alebo lampa
function zaChodnik(x, z, ux, uz, r) { for (let k = 0; k < 9; k++) { const d = nearP(x, z).d; if (d >= r) return [x, z]; const m = Math.max(.08, r - d); x += ux * m; z += uz * m } return null }

// ---------- textúry ----------
function tex(w, h, f, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (!o.lin) t.encoding = T.sRGBEncoding; return t;
}
function grain(g, w, h, amt, n = 9000, max = 2.2) { const r = rng(w + n); for (let i = 0; i < n; i++) { const v = r() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${r() * amt})`; g.fillRect(r() * w, r() * h, 1 + r() * max, 1 + r() * max) } }
// ---------- povrch ciest a chodníkov ----------
// Drsnosť a nerovnosť kreslí spoločná mapa (červená = výška zrna, zelená = drsnosť, v stopách kolies hladšia); veľké škvrny z polohy vo svete rozbijú opakovanie textúry.
const SUM = { value: null }; let zrno;
// Dážď v Ultra: krúžky od kvapiek v mlákach a svetlo lampy alebo auta natiahnuté po mokrej ceste
const DAZD = `
vec2 kruhy(vec2 p,float vz){vec2 o=vec2(0.);float f=smoothstep(34.,12.,vz);if(f<=0.)return o;for(int k=0;k<2;k++){vec2 q=p*(2.6+float(k)*1.3)+float(k)*7.3,c=floor(q);float t=uTd*1.25+fract(sin(dot(c,vec2(12.9,78.2)))*43758.5),n=floor(t);t-=n;vec2 h=fract(sin(vec2(dot(c,vec2(39.3,11.1)),dot(c,vec2(73.1,52.2)))+n*1.7)*43758.5);vec2 d=q-c-.3-h*.4;float r=length(d),e=r-t*.42;o+=d/max(r,.02)*sin(e*52.)*smoothstep(.13,0.,abs(e))*(1.-t)*smoothstep(.5,.4,r);}return o*f*.16;}
// odraz svetla je dlhý a tenký: naprieč pohľadu úzky (ax), pozdĺž natiahnutý (ay); najsilnejší v mláke
float mokro(vec3 L,vec3 I,vec3 n,float nv,float kal){float d2=dot(L,L);if(d2>5000.)return 0.;L*=inversesqrt(d2);vec3 h=normalize(L-I);vec2 t=normalize(I.xz+1e-5),g=h.xz-n.xz*h.y;float ax=mix(.045,.018,kal),ay=mix(.3,.12,kal),x=dot(g,vec2(-t.y,t.x))/ax,y=dot(g,t)/ay,q=x*x+y*y+h.y*h.y,f=.03+.97*pow(1.-max(0.,dot(L,h)),5.),s=f*min(1./(4.*nv),5.)*max(0.,L.y)/(3.14*ax*ay*q*q);return s/(1.+s*.7)*mix(.4,1.,kal)/(d2*.3+7.);}
`;
function povrch(m, cesta) {
  zrno ??= tex(512, 1024, (g, w, h) => {
    const im = g.createImageData(w, h), r = rng(61); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const u = x / w; let s = 0; for (const c of [.17, .3, .7, .83]) s = Math.max(s, 1 - Math.abs(u - c) / .065); im.data[i] = 90 + r() * 165; im.data[i + 1] = 150 + r() * 70 - Math.max(0, s) * 95; im.data[i + 3] = 255 } g.putImageData(im, 0, 0) }, { lin: 1 });
  if (cesta) m.defines = { ...m.defines, CESTA: 1 };
  m.onBeforeCompile = s => {
    s.uniforms.zT = { value: zrno }; s.uniforms.nT = SUM;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSv=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSv;uniform sampler2D zT,nT;\n#ifdef SHADOWMAP_TYPE_PCF\n#ifdef CESTA\nuniform sampler2D uTm;\n#endif\n#ifndef SN\n#define SN\nuniform float uSn;\n#endif\nuniform vec4 uLa[6],uSv[8];uniform vec3 uSc[8];uniform float uDz,uTd,uNoc;' + DAZD + '\n#endif').replace('#include <map_fragment>', `#include <map_fragment>
      vec2 zr=texture2D(zT,vUv).rg;float jas=dot(diffuseColor.rgb,vec3(.333)),sk=texture2D(nT,vSv*.0121).r*.6+texture2D(nT,vSv*.0027+.37).r*.4,ciara=0.,zap=0.;
      #ifdef CESTA
        ciara=smoothstep(.22,.42,jas);
        // občasná záplata: obdĺžnik v jednej polovici cesty
        {float k=floor(vUv.y*.5),h=fract(sin(k*12.9898+floor(vSv.x*.0025)*7.31)*43758.5453),q=fract(h*61.7);vec2 a=vec2(h<.05?.52:.07,.12),b=a+vec2(.2+q*.21,.16+q*.4),p=vec2(vUv.x,fract(vUv.y*.5)),d=min(p-a,b-p)*vec2(7.,18.);float e=min(d.x,d.y);if(h<.1)zap=smoothstep(0.,.06,e)*(1.+.5*smoothstep(.12,.05,e));}
        diffuseColor.rgb*=mix(1.+(sk-.5)*.95,1.+(sk-.5)*.2,ciara)*(1.-.24*zap*(1.-ciara));
      #else
        diffuseColor.rgb*=1.+(sk-.5)*.34;
      #endif
      #ifdef SHADOWMAP_TYPE_PCF
      float nizke=max(smoothstep(.42,.15,uZs.y),uNoc);   // suchý lesk len pri nízkom slnku a v noci
      #if FOTO>0
      // veľké mäkké škvrny, prach a hlina pri nerovnom okraji: vzor fotky sa neopakuje
      float skv,pra=0.;{vec4 a1=texture2D(uDe,vSv*.0137),a2=texture2D(uDe,vSv.yx*.0041+.3);float q1=a1.a*.55+a2.a*.45;skv=smoothstep(.5,.66,q1);diffuseColor.rgb*=(1.-.24*skv*(1.-.6*ciara))*(1.+.16*smoothstep(.48,.34,q1)*(1.-ciara));
        #ifdef CESTA
        float e=min(vUv.x,1.-vUv.x)*7.,n1=texture2D(uDe,vSv*.31).b,n2=texture2D(uDe,vSv*.071).a,n3=texture2D(uDe,vSv*2.7).b;e+=3.*smoothstep(1.5,.6,texture2D(uTm,vSv/336.).r*4.);   // kde sa stretnú dve cesty, okraj nie je
        pra=smoothstep(1.1,0.,e+(n1*.5+n2*.5-.5)*2.4);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.255,.205)*(.65+.7*n3),pra*.5*(1.-.65*ciara));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.12,.115,.06),vec3(.27,.24,.19),smoothstep(.4,.62,n3)),.85*smoothstep(.2,.04,e+(n1-.5)*.9+(n3-.5)*.25));
        #endif
      }
      #endif
      // dážď: mokrý povrch je tmavší; mláky s mäkkým okrajom stoja v stopách kolies a pri krajoch
      float kal=0.;vec2 rip=vec2(0.);if(uDz>0.){float n=texture2D(nT,vSv*.021).r*.5+texture2D(nT,vSv*.083+.3).r*.3+texture2D(nT,vSv*.0063).r*.2;
        #ifdef CESTA
        vec4 st=max(vec4(0.),1.-abs(vUv.x-vec4(.17,.3,.7,.83))/.075);n+=.13*max(max(st.x,st.y),max(st.z,st.w))+.2*max(smoothstep(.09,.01,vUv.x),smoothstep(.91,.99,vUv.x));
        #endif
        kal=smoothstep(.58,.7,n);diffuseColor.rgb*=mix(mix(.5,.36,kal),.8,ciara);if(kal>0.)rip=kruhy(vSv,length(vViewPosition))*kal;}
      #endif`).replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness;
      #ifdef CESTA
        roughnessFactor=mix(roughness+(zr.g-.7)*.42+(sk-.5)*.12+zap*.05,.6,ciara);
      #else
        roughnessFactor=roughness+(zr.g-.7)*.16-jas*.12;
      #endif
      roughnessFactor=clamp(roughnessFactor,.55,1.);
      #ifdef SHADOWMAP_TYPE_PCF
      #if FOTO>0
      // stopy kolies sú vyhladené, okraje, prach a záplaty drsnejšie
      #ifdef CESTA
      {vec4 s4=max(vec4(0.),1.-abs(vUv.x-vec4(.17,.3,.7,.83))/.08);roughnessFactor=.9-.27*max(max(s4.x,s4.y),max(s4.z,s4.w))*(.55+.9*sk)+.1*pra+.07*zap-.06*skv+(fN.z-(FOTO==1?.93:.77))*.8;}
      #else
      roughnessFactor=.9+(fN.z-.8)*.5-.08*skv;
      #endif
      roughnessFactor=mix(clamp(roughnessFactor,.55,1.),.68,ciara);roughnessFactor=mix(min(1.,roughnessFactor+.15),roughnessFactor,nizke);
      #endif
      if(uDz>0.)roughnessFactor=mix(roughnessFactor*.62,.07,kal);
      #endif`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {float vz=length(vViewPosition),vy=(jas*.9+zr.r*.22)*.012*(1.-smoothstep(6.,26.,vz));
      #ifdef SHADOWMAP_TYPE_PCF
      #if FOTO>0
      vy=0.;
      #endif
      #endif
      vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(vy)*r1+dFdy(vy)*r2)+normal*1e-7);
      #ifdef SHADOWMAP_TYPE_PCF
      if(uDz>0.)normal=normalize(mix(normal,geometryNormal,.35+.65*kal)+(viewMatrix*vec4(rip.x,0.,rip.y,0.)).xyz);
      #endif
      }`).replace('#include <output_fragment>', `
      #ifdef SHADOWMAP_TYPE_PCF
      // Ultra: suchý asfalt sa leskne len pri pohľade zboku, rozmazane; v noci sa v ňom tiahnu svetlá lámp
      {vec3 P=svetP(),I=P-cameraPosition;float dl=length(I);I/=dl;float nv=max(.001,-I.y),F=pow(1.-nv,7.)*(1.-smoothstep(120.,260.,dl));vec3 nw=(vec4(normal,0.)*viewMatrix).xyz,n2=normalize(vec3(nw.x*.3,1.,nw.z*.3));
      if(uDz>0.){if(nw.y>.7){
        // mokrá cesta: odraz je rozmazaný a do diaľky natiahnutý, v mláke ostrý
        float z1=fract(52.9829189*fract(dot(gl_FragCoord.xy+uSn,vec2(.06711056,.00583715)))),z2=fract(z1*61.7);vec3 g=normalize(vec3(rip.x*.5,1.,rip.y*.5)),R=reflect(I,normalize(g+vec3(z1-.5,0.,z2-.5)*mix(.055,.01,kal)));R.y=max(R.y,.012);
        float W=(.02+.98*pow(1.-nv,5.))*mix(.72,1.,kal)*(1.-.4*ciara)*(1.-smoothstep(150.,260.,dl))*mix(1.,mix(.34,.75,kal),uNoc),lo=clamp(log2(dl*.12),0.,6.),
        // zrno asfaltu a mokré fľaky roztrhajú pásy svetla
        tr=mix(.1+.9*smoothstep(.4,.62,textureLod(nT,vSv*.7,lo).r*.5+textureLod(nT,vSv.yx*3.1,lo).r*.5),1.,kal*.8);if(W>.022){vec4 o=obraz(P+vec3(0.,.04,0.),R,.35,mix(4.2,.8,kal));outgoingLight+=o.a*(o.rgb*W-reflectedLight.indirectSpecular);}
        for(int i=0;i<6;i++)if(uLa[i].w>0.)outgoingLight+=vec3(1.,.7,.38)*uLa[i].w*46.*tr*mokro(uLa[i].xyz-P,I,g,nv,kal);
        for(int i=0;i<8;i++)if(uSv[i].w>0.)outgoingLight+=uSc[i]*uSv[i].w*9.*tr*mokro(uSv[i].xyz-P,I,g,nv,kal);}
      }else{
      if(F>.03&&nw.y>.7){vec4 o=obraz(P+vec3(0.,.04,0.),reflect(I,n2),.35,4.6);outgoingLight=mix(outgoingLight,o.rgb,o.a*F*.34*mix(.35,1.,nizke)*(1.35-roughnessFactor));}
      for(int i=0;i<6;i++){if(uLa[i].w<=0.)continue;vec3 L=uLa[i].xyz-P;float d2=dot(L,L);if(d2>2500.)continue;L*=inversesqrt(d2);vec3 h=normalize(L-I);float nh=max(0.,dot(n2,h)),a2=.03,k=nh*nh*(a2-1.)+1.,fr=.04+.96*pow(1.-max(0.,dot(L,h)),5.);outgoingLight+=vec3(1.,.7,.38)*uLa[i].w*46./(d2+6.)*min(a2/(3.14*k*k)*fr*min(1./(4.*nv),3.)*max(0.,L.y),2.5)*(1.6-roughnessFactor);}}}
      #endif
      #include <output_fragment>`);
  }; return m;
}
// ---------- voda ----------
// Vlnky sú dve posúvané mapy sklonov a prúdenie pozdĺž rieky (v textúrových súradniciach ide po prúde). Šírku rieky nesie normála v osi x (metre / 1000).
// Odraz stromov, brehov a mostov sa hľadá v zmenšenom obraze z minulej snímky (dopĺňa ho hra.js), inak sa odráža obloha.
// Plynulé striedanie podrobností: každý bod obrazu má svoj prah, dva tvary sa v ňom presne dopĺňajú
const SUMOK = '\n#ifndef SN\n#define SN\nuniform float uSn;\n#endif\nfloat sumok(){return fract(52.9829189*fract(dot(gl_FragCoord.xy+uSn,vec2(.06711056,.00583715))));}';
// Večer v Ultra (uVe): steblá a listy stoja, preto chytia nízke slnko zboku aj na svahu, ktorý je k nemu odvrátený, a viac svetla z oblohy.
// n = normála, k = sila slnka, o = svetlo z oblohy (jeho farba sa tlmí, aby tieň ostal zelený), f = slnko rozptýlené medzi listami aj v tieni
// Ultra: zem pod trávou má farbu trávy (rovnaký výpočet ako steblá v ultra.js), pri okraji cesty prechádza do drobného štrku. uTm = vzdialenosť od ciest z mapy trávy
const POD = `{vec2 w=vG.xz;vec4 tm=texture2D(uTm,w/336.);float gd=tm.r*4.-2.,gv=smoothstep(165.,70.,distance(w,cameraPosition.xz)),sn=texture2D(uDe,w*.23).b-.5+(texture2D(uDe,w*.061).b-.5)*1.1;
vec3 zf=sampledDiffuseColor.rgb;zf=mix(vec3(.082,.125,.03),zf,smoothstep(.1,.45,1.-zf.b/max(zf.g,1e-3)));   // sivá cesta z hrubej mapy nesmie zosivieť trávu
vec3 tr=mix(vec3(.135,.2,.038),zf*vec3(1.25,1.3,1.05)*.8,.42)*(.84+.28*sin(w.x*.13+sin(w.y*.11)*2.)*sin(w.y*.17));gv*=1.-smoothstep(.15,.5,tm.g*tm.b);tr*=vec3(.86,.96,.9)+sin(w.x*.021+sin(w.y*.017)*2.)*sin(w.y*.019+1.)*vec3(.16,.09,.06);tr*=mix(.56,1.,smoothstep(12.,55.,distance(w,cameraPosition.xz)));tr.r*=1.+.2*sin(w.x*.05-w.y*.07)+tm.g*.08;tr*=(.7+.6*texture2D(uDe,w*1.7).b)*mix(vec3(1.),fotoK,.6);
diffuseColor.rgb=mix(diffuseColor.rgb,tr,gv*.88*smoothstep(-.1,.5,gd+sn*.5));
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.15,.138,.118),vec3(.4,.375,.33),smoothstep(.36,.68,texture2D(uDe,w*4.3).b)),gv*.8*smoothstep(-1.,-.7,gd)*smoothstep(.5,-.1,gd+sn*1.1));
#if FOTO==3
diffuseColor.rgb=mix(diffuseColor.rgb,fotoK*vec3(.242,.2035,.161)*mix(.95,.4,zMo),zKs);
#endif
}`;
const VECER = `
#define VECER(n,k,o,f) if(uVe>0.){vec3 sc=directionalLights[0].color,al=max(diffuseColor.rgb,vec3(1e-4)),oi=reflectedLight.indirectDiffuse/al;float wv=smoothstep(-.45,.3,dot(n,directionalLights[0].direction));\
reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,max(reflectedLight.directDiffuse,al*directLight.color*k*(.25+.75*wv)),uVe);\
reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,al*(mix(oi,dot(oi,vec3(.3,.5,.2))*vec3(1.04,1.03,.8),.72)*o+sc*f*(.6+.4*wv)),uVe);}
`;
// Ultra: listy presvitajú, keď je slnko za nimi
const PRESVIT = `
#ifndef PRES
#define PRES 1.
#endif
#if NUM_DIR_LIGHTS > 0
#ifdef SHADOWMAP_TYPE_PCF
diffuseColor.rgb=mix(diffuseColor.rgb,sqrt(diffuseColor.rgb)*.27,.55*uVe);   // tmavé vnútro koruny večer nesčernie
VECER(normal,.17,3.7,.06)
#endif
{vec3 sl=directionalLights[0].direction;float ps=max(0.,dot(-normalize(vViewPosition),sl));reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.1,1.12,.5)*mix(directionalLights[0].color,directLight.color,.7)*(.02+.15*max(0.,-dot(normal,sl))+.36*ps*ps*ps)*PRES*smoothstep(.6,2.5,directionalLights[0].color.r);}
#endif
`;
const HLA = .25, OKR_R = 6;   // Ultra: hladina je o kúsok nižšie a pás vody siaha až k svahu, kde ju zastaví skutočná zem; ostatné kvality kreslia pôvodný pás
const VODA = { t: { value: 0 }, on: { value: 0 }, px: { value: null }, pm: { value: new T.Matrix4() }, r0: { value: new T.Vector4() }, r1: { value: new T.Vector4() }, ka: { value: 0 } };
let vlny; const VL = { value: null };
function vlnky() {
  if (vlny) return vlny; const r = rng(91), K = []; for (let i = 0; i < 26; i++) { const a = Math.round((r() - .5) * 18), b = Math.round((r() - .5) * 18), k = Math.hypot(a, b) || 1; K.push([a, b, r() * 6.283, 1 / k ** .9]) }
  return VL.value = vlny = tex(256, 256, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { let e = 0, dx = 0, dy = 0; for (const [a, b, f, m] of K) { const q = 6.28318 * (a * x / w + b * y / h) + f; e += Math.sin(q) * m; dx += Math.cos(q) * m * a; dy += Math.cos(q) * m * b } im.data[i] = 128 + dx * 9; im.data[i + 1] = 128 + dy * 9; im.data[i + 2] = 128 + e * 32; im.data[i + 3] = 255 } g.putImageData(im, 0, 0) }, { lin: 1 });
}
const KAUST = 'float kau(vec2 p,float t){float a=texture2D(vT,p*.43+vec2(t*.03,t*.019)).b,b=texture2D(vT,p.yx*.57-vec2(t*.025,t*.034)).b;return pow(max(0.,1.-abs(a+b-1.)*2.4),3.);}';
function hladina(m) {
  vlnky(); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { vT: VL, vt: VODA.t, ka: VODA.ka, von: VODA.on, vpx: VODA.px, vpm: VODA.pm });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec3 vR;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vR=vec3(uv,normal.x/max(normal.y,.5)*1000.);if(vR.z>10.){float w=vR.z-'+(OKR_R*2).toFixed(1)+';vR.x=(uv.x*vR.z-'+OKR_R.toFixed(1)+')/w;vR.z=w;\n#ifdef ULTRA\ntransformed.y-='+HLA+';vW.y-='+HLA+';\n#endif\n}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW;varying vec3 vR;\n#ifdef ULTRA\nuniform sampler2D uTm;uniform mediump sampler2DArray uF3f;\n#endif\nuniform sampler2D vT,vpx;uniform float vt,von,ka;uniform mat4 vpm;${KAUST}`)
      .replace('#include <map_fragment>', `float vz=length(vViewPosition),breh=min(vR.x,1.-vR.x)*vR.z,ply=smoothstep(min(3.,vR.z*.3),0.,breh);
      vec2 pr=vec2(vR.x*vR.z,vR.y*8.);vec2 sk=(texture2D(vT,vW.xz*.27+vec2(vt*.03,-vt*.022)).rg+texture2D(vT,vW.zx*.093-vec2(vt*.013,vt*.009)).rg+texture2D(vT,pr*vec2(.41,.15)-vec2(0.,vt*.14)).rg*1.2-1.6)*mix(.17,.07,smoothstep(10.,160.,vz))*(1.-ply*.4);
      float dno=texture2D(vT,vW.xz*.37).b*.5+texture2D(vT,vW.zx*.9).b*.5;
      #ifndef ULTRA
      if(breh<0.)discard;
      #else
      // hl = hĺbka vody nad skutočným dnom (z mapy okolo auta, ďalej podľa tvaru koryta); zálivy a plytčiny ju menia, preto okraj nie je rovný
      float hl=min(.71,(4.2+breh)*.27);{vec4 tm=texture2D(uTm,vW.xz/336.);float nA=smoothstep(.42,.62,texture2D(uDe,vW.xz*.019).b),nB=smoothstep(.42,.62,texture2D(uDe,vW.xz*.11).b);
      if(breh<.5&&tm.a>.02&&distance(vW.xz,cameraPosition.xz)<158.)hl=tm.a*4.-3.1;hl-=(.32*nA+.13*nB)*(1.-.45*smoothstep(.45,.7,hl));if(vR.z<10.)hl=breh*.3-.12*nB;}
      if(hl<0.)discard;
      vec3 Iv=normalize(vW-cameraPosition);float sik=1./max(-Iv.y,.28);
      
      // dno z riečnych kameňov, posunuté lomom svetla; s hĺbkou tmavne do zelena
      vec2 qd=(vW.xz+Iv.xz*sik*hl*.6+sk*hl*1.6)*.5;vec3 dn=texture(uF3f,vec3(qd,2.)).rgb;dn=dn*dn*4.*vec3(.242,.2035,.161)*mix(.42,.52,smoothstep(0.,.3,hl));
      dn+=vec3(.15,.16,.11)*min(1.,ka*2.)*kau(vW.xz,vt)*smoothstep(.02,.2,hl)*(1.-smoothstep(25.,60.,vz));
      ply=exp(-hl*(1.+sik*.7)*1.5);diffuseColor.rgb=mix(vec3(.021,.031,.017)*(.75+.5*dno),dn,exp(-hl*(1.+sik*.7)*vec3(1.35,1.2,2.)));
      // pena len tam, kde rieka padá rýchlejšie
      {vec3 gn=cross(dFdx(vW),dFdy(vW));float sp=smoothstep(.009,.026,length(gn.xz)/max(abs(gn.y),1e-7))*(1.-smoothstep(60.,130.,vz));if(sp>0.&&vR.z>10.){float pe=texture2D(uDe,pr*vec2(.31,.09)-vec2(0.,vt*.11)).b*.6+texture2D(uDe,pr.yx*vec2(.21,.53)-vec2(vt*.2,0.)).b*.4;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.64,.62),sp*.42*smoothstep(.55,.7,pe)*smoothstep(0.,.12,hl));}}
      #endif
      #ifndef ULTRA
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.115,.062)*(.55+dno*.9),ply*.85);
      #endif
      `)
      .replace('#include <normal_fragment_begin>', 'vec3 nW=normalize(vec3(sk.x,1.,sk.y));vec3 normal=normalize((viewMatrix*vec4(nW,0.)).xyz);vec3 geometryNormal=normal;float faceDirection=1.;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.24,smoothstep(20.,220.,vz));\n#ifdef ULTRA\nroughnessFactor=mix(.42,roughnessFactor,smoothstep(0.,.07,hl));\n#endif\n')
      .replace('#include <output_fragment>', `\n#ifdef ULTRA\nif(von>0.){vec3 I=normalize(vW-cameraPosition),Q=reflect(I,normalize(vec3(sk.x*.45,1.,sk.y*.45)));Q.y=max(Q.y,.02);float F=.03+.97*pow(1.-max(0.,dot(-I,nW)),5.),st=.8;vec3 p=vW;vec4 hit=vec4(0.);
        for(int i=0;i<11;i++){p+=Q*st;vec4 c=vpm*vec4(p,1.);vec2 q=c.xy/c.w*.5+.5;if(c.w<=0.||q.x<0.||q.x>1.||q.y>1.||q.y<0.)break;vec4 o=textureLod(vpx,q,0.);float d=c.w-o.a;if(d>0.&&d<st*1.6+1.){vec2 e=smoothstep(vec2(0.),vec2(.08),q)*smoothstep(vec2(0.),vec2(.08),1.-q);hit=vec4(o.rgb,e.x*e.y);break;}st*=1.42;}
        outgoingLight=mix(outgoingLight,hit.rgb,hit.a*F*von*smoothstep(0.,.1,hl));}
      #endif
      #include <output_fragment>`);
  }; return m;
}
// Mihotavé svetlo od hladiny na spodku mostov: len plochy otočené nadol pri najbližšom úseku rieky (r0, r1 = body s polovicou šírky)
function odlesky(m) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { vT: VL, vt: VODA.t, r0: VODA.r0, r1: VODA.r1, ka: VODA.ka });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=vec4((modelMatrix*vec4(position,1.)).xyz,normal.y);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vK;uniform sampler2D vT;uniform vec4 r0,r1;uniform float vt,ka;${KAUST}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if(ka>0.&&vK.w<-.7){vec2 a=vK.xz-r0.xz,b=r1.xz-r0.xz;float d=length(a-b*clamp(dot(a,b)/max(dot(b,b),.01),0.,1.)),h=vK.y-r0.y;totalEmissiveRadiance+=vec3(1.,.94,.78)*ka*.3*kau(vK.xz*.6,vt)*smoothstep(r0.w+5.,r0.w-1.,d)*smoothstep(11.,3.,h)*step(0.,h);}`);
  };
}
// Ultra pridá vode odrazy okolia a mihotanie svetla; bez nej sa tento kód ani neprekladá
let ultraV = false; function ultra(u) { if (u === ultraV || !mats.water) return; ultraV = u; if (u) { mats.water.defines.ULTRA = mats.leaf.defines.ULTRA = mats.leaf.defines.LOD = 1; mats.leaf.alphaTest = .3; odlesky(mats.con) } else { delete mats.water.defines.ULTRA; delete mats.leaf.defines.ULTRA; delete mats.leaf.defines.LOD; mats.leaf.alphaTest = .45; delete mats.con.onBeforeCompile } mats.water.needsUpdate = mats.con.needsUpdate = mats.leaf.needsUpdate = true; grass.visible = !u }
// Najbližší úsek rieky k bodu; vráti vzdialenosť od brehu
function rieka(x, z) {
  let b = 1e9, L = null, k = 0; for (const w of lines) if (w.t === 1) for (let i = 0; i < w.x.length - 1; i++) { const ax = w.x[i], az = w.z[i], ex = w.x[i + 1] - ax, ez = w.z[i + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))), d = Math.hypot(x - ax - ex * t, z - az - ez * t) - w.hw; if (d < b) { b = d; L = w; k = i } }
  if (L) { VODA.r0.value.set(L.x[k], L.y[k], L.z[k], L.hw); VODA.r1.value.set(L.x[k + 1], L.y[k + 1], L.z[k + 1], L.hw) } return b;
}
// Breh rieky pri bode: d = vzdialenosť od okraja koryta, y = výška hladiny v Ultra; ďaleko od rieky null
let brH = null; const brV = { d: 0, y: 0 };
function breh(x, z) {
  if (!brH) { brH = new Map(); for (const w of lines) if (w.t === 1 && w.x[0] === w.x[0]) for (let i = 0; i < w.x.length - 1; i++) { const m = w.hw + 18; for (let a = Math.floor((Math.min(w.x[i], w.x[i + 1]) - m) / 32); a <= (Math.max(w.x[i], w.x[i + 1]) + m) / 32; a++) for (let b = Math.floor((Math.min(w.z[i], w.z[i + 1]) - m) / 32); b <= (Math.max(w.z[i], w.z[i + 1]) + m) / 32; b++) { const k = a * 65536 + b; let q = brH.get(k); if (!q) brH.set(k, q = []); q.push(w, i) } } }
  const q = brH.get(Math.floor(x / 32) * 65536 + Math.floor(z / 32)); if (!q) return null; let b = 16;
  for (let k = 0; k < q.length; k += 2) { const w = q[k], i = q[k + 1], ax = w.x[i], az = w.z[i], ex = w.x[i + 1] - ax, ez = w.z[i + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))), d = Math.hypot(x - ax - ex * t, z - az - ez * t) - w.hw; if (d < b) { b = d; brV.y = w.y[i] + (w.y[i + 1] - w.y[i]) * t + .06 - HLA } }
  if (b >= 16) return null; brV.d = b; return brV;
}
// Rastlina by stála v koryte rieky alebo v potoku; kmene stromov držia odstup podľa veľkosti
let potH = null; const potoky = (x, z) => { if (!potH) { potH = new Map(); for (const w of lines) if (w.t && w.t !== 1) for (let i = 0; i < w.x.length - 1; i++) for (let a = Math.floor((Math.min(w.x[i], w.x[i + 1]) - 4) / 32); a <= (Math.max(w.x[i], w.x[i + 1]) + 4) / 32; a++) for (let b = Math.floor((Math.min(w.z[i], w.z[i + 1]) - 4) / 32); b <= (Math.max(w.z[i], w.z[i + 1]) + 4) / 32; b++) { const k = a * 65536 + b, q = potH.get(k); q ? q.push([w, i]) : potH.set(k, [[w, i]]) } } return potH.get(Math.floor(x / 32) * 65536 + Math.floor(z / 32)) };
const voVode = (x, z, v, t) => { const m = t === 2 || t === 5 ? .5 : .5 + .5 * v, b = breh(x, z); if (b && (b.d < m || b.d < OKR_R && hAt(x, z) < b.y + .12)) return true; const s = potoky(x, z); return !!s && s.some(([w, i]) => { const dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], q = Math.max(0, Math.min(1, ((x - w.x[i]) * dx + (z - w.z[i]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - w.x[i] - dx * q, z - w.z[i] - dz * q) < 1.2 + m }) };
function makeMats() {
  const road = (base, f) => tex(512, 1024, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); grain(g, w, h, .13, 120000, .9); grain(g, w, h, .035, 500, 26); for (const x of [.17, .3, .7, .83]) { const q = g.createLinearGradient(w * (x - .06), 0, w * (x + .06), 0); q.addColorStop(0, '#0000'); q.addColorStop(.5, 'rgba(0,0,0,.12)'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(w * (x - .06), 0, w * .12, h) } f?.(g, w, h) });
  const po = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };
  const S = p => new T.MeshStandardMaterial(p);
  rdBase = road('#4b4c50').image;
  mats.res = S({ map: road('#5d5d5f'), roughness: .94, ...po });
  mats.dlz = S({ map: tex(512, 1024, (g, w, h) => { const r = rng(11); g.fillStyle = '#6d675e'; g.fillRect(0, 0, w, h); for (let y = 0; y < 72; y++) for (let x = -1; x < 26; x++) { const v = 132 + r() * 44 | 0, e = Math.sin((x + y * .5) * .9) * 3; g.fillStyle = `rgb(${v + 5},${v},${v - 9})`; g.fillRect((x + y % 2 / 2) * w / 26 + 1.2, y * h / 72 + 1.2 + e, w / 26 - 2.4, h / 72 - 2.4) } for (const q of [.13, .87]) { g.fillStyle = '#bdb7aa'; g.fillRect(w * q - 9, 0, 18, h) } grain(g, w, h, .12, 40000, 1.3) }), roughness: .95, ...po, polygonOffsetFactor: -1 });
  mats.srv = S({ map: road('#7b776f'), roughness: 1, ...po, polygonOffsetFactor: -1 });
  // zámková dlažba, asfaltový chodník a betónový obrubník; textúry po 2,4 m
  mats.walk = S({ map: tex(512, 512, (g, w, h) => { const r = rng(5); g.fillStyle = '#77756e'; g.fillRect(0, 0, w, h); for (let y = 0; y < 24; y++) for (let x = -1; x < 12; x++) { const v = 142 + r() * 26 | 0; g.fillStyle = `rgb(${v + 4},${v + 1},${v - 7})`; g.fillRect((x + y % 2 / 2) * w / 12 + 1, y * h / 24 + 1, w / 12 - 2, h / 24 - 2) } grain(g, w, h, .1, 26000, 1.4); grain(g, w, h, .03, 60, 60) }), roughness: .95, ...po, polygonOffsetFactor: -1 });
  mats.walkA = S({ map: tex(512, 512, (g, w, h) => { g.fillStyle = '#6f6e6d'; g.fillRect(0, 0, w, h); grain(g, w, h, .15, 60000, 1.2); grain(g, w, h, .04, 120, 40) }), roughness: .95, ...po, polygonOffsetFactor: -1 });
  mats.krb = S({ map: tex(128, 512, (g, w, h) => { g.fillStyle = '#918e86'; g.fillRect(0, 0, w, h); grain(g, w, h, .14, 9000, 1.6); g.fillStyle = '#0005'; for (let k = 0; k < 2; k++) g.fillRect(0, k * h / 2, w, 4) }), roughness: .92, ...po, polygonOffsetFactor: -1.5 });
  mats.water = hladina(S({ color: '#1c2f28', roughness: .1, ...po, polygonOffsetFactor: -1 }));
  mats.strk = S({ color: '#c2beb8', map: tex(512, 512, (g, w, h) => { const r = rng(31), C = ['#a39c90', '#8b857b', '#b8b1a4', '#746d64', '#968a7a', '#c4beb2', '#7d7468']; g.fillStyle = '#4d473f'; g.fillRect(0, 0, w, h); for (let k = 0; k < 3400; k++) { const x = r() * w, y = r() * h, q = 5 + r() * 8, a = r() * 6.28, n = 5 + (r() * 3 | 0), R = Array.from({ length: n }, () => .7 + r() * .4), c = C[r() * C.length | 0]; for (const ox of [0, x < 16 ? w : x > w - 16 ? -w : 0]) for (const oy of [0, y < 16 ? h : y > h - 16 ? -h : 0]) for (const [d, f] of [[1.5, '#2a2621aa'], [0, c]]) { g.fillStyle = f; g.beginPath(); for (let i = 0; i < n; i++) { const t = a + i / n * 6.283; g.lineTo(x + ox + Math.cos(t) * q * R[i], y + oy + d + Math.sin(t) * q * R[i] * .8) } g.fill() } } }), roughness: .96, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 });
  mats.kol = S({ vertexColors: true, roughness: .62, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -8 });
  mats.guma = S({ map: tex(256, 256, (g, w, h) => { g.fillStyle = '#232527'; g.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const X = x * 16 + (y % 2) * 8, Y = y * 16; for (const o of [0, -w]) { g.fillStyle = '#121314'; g.beginPath(); g.moveTo(X + o + 8, Y + 2); g.lineTo(X + o + 15, Y + 9); g.lineTo(X + o + 8, Y + 16); g.lineTo(X + o + 1, Y + 9); g.fill(); g.fillStyle = '#3b3e41'; g.beginPath(); g.moveTo(X + o + 8, Y + 2); g.lineTo(X + o + 13, Y + 7); g.lineTo(X + o + 8, Y + 12); g.lineTo(X + o + 3, Y + 7); g.fill() } } g.fillStyle = '#0d0e0f'; g.fillRect(0, 0, w, 5); grain(g, w, h, .1, 1500, 2) }), roughness: .8, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -8 });
  for (const k of ['res', 'dlz', 'srv', 'walk', 'walkA', 'krb']) povrch(mats[k], k === 'res');
  // fasády 4 × 4 okná; druhá textúra sú rozsvietené okná v noci
  const wall = (k, draw) => {
    const r = rng(k * 99 + 5), lit = Array.from({ length: 16 }, () => r() < .42);
    const f = em => (g, w) => { const s = w / 4; g.fillStyle = em ? '#000' : '#f4f1ea'; g.fillRect(0, 0, w, w); if (!em) grain(g, w, w, .04, 40000, 1); for (let i = 0; i < 16; i++) { g.save(); g.translate(i % 4 * s, (i >> 2) * s); draw(g, s, em, lit[i], r, i); g.restore() } };
    return S({ map: tex(1024, 1024, f(false)), emissiveMap: tex(512, 512, f(true)), emissive: '#ffffff', emissiveIntensity: 0, vertexColors: true, roughness: .92 });
  };
  const win = (g, x, y, w, h, em, lit) => {
    if (em) { if (lit) { g.fillStyle = '#ffc46b'; g.fillRect(x, y, w, h); g.fillStyle = '#ffe3ae'; g.fillRect(x + w * .1, y + h * .1, w * .35, h * .8) } return }
    g.fillStyle = '#0003'; g.fillRect(x - 5, y - 3, w + 12, h + 12); g.fillStyle = '#fbfaf6'; g.fillRect(x - 5, y - 5, w + 10, h + 10);
    const q = g.createLinearGradient(x, y, x + w, y + h); q.addColorStop(0, '#5d7f93'); q.addColorStop(.5, '#2b3d4a'); q.addColorStop(1, '#46606f'); g.fillStyle = q; g.fillRect(x, y, w, h);
    g.fillStyle = '#fbfaf6'; g.fillRect(x + w / 2 - 2, y, 4, h); g.fillStyle = '#ffffff2e'; g.fillRect(x, y, w * .3, h); g.fillStyle = '#b9b3a6'; g.fillRect(x - 8, y + h + 5, w + 16, 5);
  };
  mats.w2 = wall(3, (g, s, em, l) => { if (!em) { g.fillStyle = '#0000000f'; for (let i = 0; i < s; i += 8) g.fillRect(i, 0, 3, s) } win(g, s * .06, s * .3, s * .88, s * .2, em, l) });
  matsOkolie(S, po, wall);
  mats.con = S({ map: tex(512, 512, (g, w, h) => { const r = rng(17); g.fillStyle = '#e4e1d8'; g.fillRect(0, 0, w, h); grain(g, w, h, .07, 60000, 1.2); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(70,66,52,${r() * .045})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 70, 14 + r() * 40, 0, 0, 7); g.fill() } for (let i = 0; i < 120; i++) { const x = r() * w, y = r() * h, l = 50 + r() * 200, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(58,54,44,${.04 + r() * .1})`); q.addColorStop(1, 'rgba(58,54,44,0)'); g.fillStyle = q; g.fillRect(x, y, 2 + r() * 9, l) } g.fillStyle = '#00000026'; g.fillRect(0, 0, 3, h); g.fillRect(w / 2, 0, 2, h) }), vertexColors: true, roughness: .93, emissive: '#8f8e94', emissiveIntensity: .24 });
  mats.rib = S({ map: tex(512, 512, (g, w, h) => { const r = rng(23); g.fillStyle = '#d6cbb4'; g.fillRect(0, 0, w, h); grain(g, w, h, .08, 60000, 1.2); for (let x = 0; x < w; x += 512 / 24) { g.fillStyle = 'rgba(60,50,36,.34)'; g.fillRect(x, 0, 5, h); g.fillStyle = 'rgba(255,250,235,.22)'; g.fillRect(x + 5, 0, 4, h) } for (let i = 0; i < 90; i++) { const x = r() * w, l = 80 + r() * 300, q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, `rgba(48,42,32,${.08 + r() * .16})`); q.addColorStop(1, 'rgba(48,42,32,0)'); g.fillStyle = q; g.fillRect(x, 0, 4 + r() * 16, l) } g.fillStyle = 'rgba(40,34,26,.6)'; for (let x = 0; x < w; x += 512 / 3) g.fillRect(x, 0, 4, h) }), vertexColors: true, roughness: .95, emissive: '#8f8e94', emissiveIntensity: .2 });
  mats.scr = S({ map: tex(64, 64, (g, w, h) => { g.fillStyle = 'rgba(205,220,226,.17)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(70,82,90,.5)'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 1.4) }), transparent: true, side: T.DoubleSide, depthWrite: false, roughness: .2 });
  mats.bar = S({ map: tex(128, 128, (g, w, h) => { g.fillStyle = '#fff'; for (let x = 5; x < w; x += 16) g.fillRect(x, 0, 6, h); g.fillRect(0, 0, w, 7); g.fillRect(0, h - 14, w, 6) }), vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false, roughness: .7 });
  mats.veg = S({ vertexColors: true, roughness: 1, flatShading: true });
  // listy: vľavo hore okrúhle a drobné, vľavo dole veľké a kôra (hnedá, brezová); vpravo ihličie
  const leaf = tex(2048, 1024, g => {
    const r = rng(31); g.clearRect(0, 0, 2048, 1024);
    const trs = (X, Y, n, a, b, sp) => { g.save(); g.beginPath(); g.rect(X + 4, Y + 4, 504, 504); g.clip(); const V = []; for (let i = 0; i < 17; i++) { const t = i * 2.4 + r() * .5, d = 40 + r() * 175; V.push([X + 256 + Math.cos(t) * d, Y + 256 + Math.sin(t) * d, t]) } g.strokeStyle = '#8b8371'; g.lineCap = 'round'; for (const [x, y] of V) { g.lineWidth = 3; g.beginPath(); g.moveTo(X + 256, Y + 256); g.quadraticCurveTo((X + 256 + x) / 2 + r() * 20 - 10, (Y + 256 + y) / 2 + r() * 20 - 10, x, y); g.stroke() }
      for (let i = 0; i < n; i++) { const c = V[r() * V.length | 0], q = r() * 6.283, d = Math.sqrt(r()) * sp, x = c[0] + Math.cos(q) * d, y = c[1] + Math.sin(q) * d; if (Math.hypot(x - X - 256, y - Y - 256) > 238) continue; const v = 108 + 147 * Math.min(1, i / n * .75 + r() * .3) | 0, l = a * (.7 + r() * .6), w = b * (.7 + r() * .5); g.save(); g.translate(x, y); g.rotate(q + r() * 1.6 - .8); g.fillStyle = `rgb(${v},${v},${v * .9 | 0})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * .1, -w * 1.5, l, 0); g.quadraticCurveTo(-l * .1, w * 1.5, -l, 0); g.fill(); g.strokeStyle = `rgba(${v * .7 | 0},${v * .7 | 0},${v * .6 | 0},.8)`; g.lineWidth = 1; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l * .8, 0); g.stroke(); g.restore() } g.restore() };
    trs(0, 0, 620, 17, 10, 74); trs(512, 0, 760, 12, 7, 66); trs(0, 512, 430, 22, 13, 78);
    for (const [X, br] of [[512, 0], [768, 1]]) { g.fillStyle = br ? '#ffffff' : '#c9c3b8'; g.fillRect(X, 512, 256, 512); for (let i = 0; i < (br ? 70 : 420); i++) { const x = X + r() * 256, y = 512 + r() * 512; g.fillStyle = br ? `rgba(30,28,26,${.5 + r() * .5})` : `rgba(${r() < .6 ? '30,24,18' : '255,245,225'},${.12 + r() * .3})`; br ? g.fillRect(x, y, 10 + r() * 50, 2 + r() * 7) : g.fillRect(x, y, 2 + r() * 6, 20 + r() * 90) } }
    g.save(); g.scale(2, 2); g.lineCap = 'round'; for (let i = 0; i < 1500; i++) { const x = 530 + r() * 470, t = (x - 530) / 470, w = 200 * (1 - t) ** .7 * (.7 + r() * .35) + 14, s = r() < .5 ? -1 : 1, v = 95 + r() * 150 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 2.6 + r() * 2.6; g.beginPath(); g.moveTo(x, 256 + s * r() * w * .5); g.lineTo(Math.min(1018, x + 22 + r() * 18), 256 + s * w * (.45 + r() * .55)); g.stroke() } g.strokeStyle = '#9b8c78'; g.lineWidth = 6; g.beginPath(); g.moveTo(516, 256); g.lineTo(990, 256); g.stroke(); g.restore()
  });
  mats.leaf = S({ map: leaf, vertexColors: true, roughness: .95, alphaTest: .45, side: T.DoubleSide, alphaToCoverage: false });
  mats.leaf.onBeforeCompile = s => { s.uniforms.vt = VODA.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float vt;\n#ifdef LOD\nuniform vec4 uLod;varying vec2 vLd;\n#ifdef BL\nuniform vec2 uBl;varying float vBl;\n#endif\n#endif').replace('#include <begin_vertex>', `#include <begin_vertex>
#if defined(LOD) && defined(USE_INSTANCING)
{float d=distance((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xz,cameraPosition.xz);vLd=smoothstep(uLod.xz,uLod.yw,vec2(d));if(LOD==1&&vLd.x>=1.||LOD==2&&(vLd.x<=0.||vLd.y>=1.))transformed=vec3(0.);
#ifdef BL
vBl=smoothstep(uBl.x,uBl.y,d);if(BL==1&&vBl<=0.||BL==2&&vBl>=1.)transformed=vec3(0.);
#endif
}
#endif
#if defined(ULTRA) && defined(USE_INSTANCING)
{vec2 q=instanceMatrix[3].xz;float h=clamp(position.y*.2,0.,1.6);h*=h;transformed.x+=(sin(vt*1.1+q.x*.3+q.y*.2)*.07+sin(vt*2.7+position.z*1.7+q.x)*.03)*h;transformed.z+=(sin(vt*.9+q.y*.3)*.05+sin(vt*3.1+position.x*1.9+q.y)*.03)*h;}
#endif`); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#ifdef ULTRA\n' + PRESVIT + '\n#endif\n'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n#ifdef LOD\nvarying vec2 vLd;\n#ifdef BL\nvarying float vBl;\n#endif\n' + SUMOK + VECER + '\n#endif').replace('#include <map_fragment>', '#ifdef LOD\n{float n=sumok();if(LOD==1?n<vLd.x:n>=vLd.x||n<vLd.y)discard;\n#ifdef BL\nif(BL==1&&n>=vBl||BL==2&&n<vBl)discard;\n#endif\n}\n#endif\n#ifdef BL\n{vec4 q=texture2D(map,vUv,-1.4);q.rgb/=max(q.a,.3);diffuseColor*=q;}\n#else\n#include <map_fragment>\ndiffuseColor.rgb/=max(diffuseColor.a,.3);\n#endif\nvec2 tq=vUv*vec2(2048.,\n#ifdef BL\n2048.\n#else\n1024.\n#endif\n);float ml=max(0.,.5*log2(max(dot(dFdx(tq),dFdx(tq)),dot(dFdy(tq),dFdy(tq)))));\n#ifdef BL\n// v diaľke sa drobné listy zlejú: hranica je zrnitá, aby koruna ostala riedka a nerobila veľké fľaky\ndiffuseColor.a+=.45-mix(.42,.1+.62*sumok(),clamp(ml*.7-.6,0.,1.));\n#else\ndiffuseColor.a*=1.+ml*.3;\n#endif\n').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;float faceDirection=gl_FrontFacing?1.:-1.;').replace('vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;', 'vec3 totalSpecular = reflectedLight.directSpecular * .12 + reflectedLight.indirectSpecular * .3;') };
  mats.prop = S({ vertexColors: true, roughness: .7 });
  mats.lamp = new T.MeshBasicMaterial({ color: '#d8d8d0' });
  mats.pool = new T.MeshBasicMaterial({ vertexColors: true, blending: T.AdditiveBlending, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
}

// Spojí jednoduché tvary do jednej geometrie s farbou vo vrcholoch
function merge(parts) {
  const P = [], N = [], K = [], c = new T.Color();
  for (const [g0, col, m] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone(); if (m) g.applyMatrix4(m); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); if (typeof col === 'function') col(c, p.getX(i), p.getY(i), p.getZ(i)); else c.set(col); K.push(c.r, c.g, c.b) }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); return g;
}
const at = (x, y, z, sx = 1, sy = sx, sz = sx, ry = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(sx, sy, sz));
function makeGeo() {
  const jag = (g, a, s) => { const p = g.attributes.position, r = v => { const q = Math.sin(v * 127.1 + s) * 43758.5; return q - Math.floor(q) - .5 }; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.round(x * 50) + Math.round(y * 50) * 3.1 + Math.round(z * 50) * 7.7; p.setXYZ(i, x + r(k) * a, y + r(k + 1) * a, z + r(k + 2) * a) } return g };
  const shade = (a, b, y0, y1) => { const A = new T.Color(a), Z = new T.Color(b); return (c, x, y) => c.copy(A).lerp(Z, Math.max(0, Math.min(1, (y - y0) / (y1 - y0)))) };
  const con = (s, l) => { const p = [[new T.CylinderGeometry(.14, .2, 1.6, 5), '#59432f', at(0, .7, 0)]]; for (let i = 0; i < l; i++) { const y = 1.2 + i * 6.6 / l; p.push([jag(new T.ConeGeometry(1.9 * (1 - i / (l + .8)), 9.4 / l + .7, s, 1), .2, i), shade('#16331f', '#4c7a40', y - 1, y + 3.2), at(0, y + 1.4, 0, 1, 1, 1, i)]) } return merge(p) };
  // koruna z listových kariet s normálami od stredu stromu
  const crown = (cards, trunk, tc) => { const P = [], N = [], U = [], K = [], t = trunk.toNonIndexed(), tp = t.attributes.position, tn = t.attributes.normal, c = new T.Color(tc); for (let i = 0; i < tp.count; i++) { P.push(tp.getX(i), tp.getY(i), tp.getZ(i)); N.push(tn.getX(i), tn.getY(i), tn.getZ(i)); U.push(.31, .25); K.push(c.r, c.g, c.b) } for (const { q, n, u, k } of cards) for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...q[i]); N.push(...n[i]); U.push(...u[i]); K.push(k.r, k.g, k.b) } const g = new T.BufferGeometry(); for (const [a, b, z] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', K, 3]]) g.setAttribute(a, new T.Float32BufferAttribute(b, z)); return g };
  const nrm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) }, R1 = rng(12), dcards = [], ccards = [], e1 = new T.Euler(), v1 = new T.Vector3();
  for (let i = 0; i < 64; i++) { const a = i * 2.39996, y = 1 - 2 * (i + .5) / 64, r = Math.sqrt(1 - y * y), f = .62 + R1() * .36, cx = Math.cos(a) * r * 2.05 * f, cy = 4.7 + y * 2.35 * f, cz = Math.sin(a) * r * 2.05 * f, s = .95 + R1() * .5; e1.set(R1() * 6, R1() * 6, R1() * 6); const q = [[-s, -s], [s, -s], [s, s], [-s, s]].map(([u, v]) => { v1.set(u, v, 0).applyEuler(e1); return [cx + v1.x, cy + v1.y, cz + v1.z] }); dcards.push({ q, n: q.map(p => nrm([p[0], (p[1] - 4.2) * .9 + .5, p[2]])), u: [[.01, .02], [.49, .02], [.49, .98], [.01, .98]], k: new T.Color('#36541f').lerp(new T.Color('#8fae4a'), Math.max(0, Math.min(1, (cy - 2.6) / 4.6 * .75 + f * .3 - .1))) }) }
  for (let i = 0; i < 84; i++) { const t = i / 84, y = 1 + t * 7.1, L = 2.05 * (1 - t) ** .82 + .28, a = i * 2.39996, dx = Math.cos(a), dz = Math.sin(a), w = L * .46 + .1, dr = L * (.42 - t * .25), q = [[-.05, -w], [L, -w * .8], [L, w * .8], [-.05, w]].map(([o, s], j) => [dx * o - dz * s, y + (o > 0 ? -dr : .12) - Math.abs(s) * .22, dz * o + dx * s]); ccards.push({ q, n: q.map(p => nrm([p[0] + dx * .5, 1.1, p[2] + dz * .5])), u: [[.515, .02], [.995, .02], [.995, .98], [.515, .98]], k: new T.Color('#1d3b20').lerp(new T.Color('#4f7a3c'), .25 + t * .5 + R1() * .2) }) }
  // koruny listnáčov: trsy na povrchu niekoľkých guľových zhlukov
  const kor = (lb, n, s0, cell, ca, cb, kme, sd) => {
    const R = rng(sd), P = [], N = [], U = [], K = [], c = new T.Color(), A = new T.Color(ca), Z = new T.Color(cb), y0 = Math.min(...lb.map(l => l[1] - l[3])), y1 = Math.max(...lb.map(l => l[1] + l[3])), sum = lb.reduce((a, l) => a + l[3] ** 2, 0), my = (y0 + y1) / 2 - .4, X = new T.Vector3(), Y = new T.Vector3(), W = new T.Vector3(), M4 = new T.Matrix4();
    const cyl = (a, b, r0, r1, br) => { const h = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new T.CylinderGeometry(r1, r0, h, 7, 1, true).toNonIndexed(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3((b[0] - a[0]) / h, (b[1] - a[1]) / h, (b[2] - a[2]) / h)); g.translate(0, h / 2, 0).applyMatrix4(M4.compose(new T.Vector3(...a), q, new T.Vector3(1, 1, 1))); const p = g.attributes.position, m = g.attributes.normal, t = g.attributes.uv, k = new T.Color(br ? '#e9e6de' : '#6b5846'); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(m.getX(i), m.getY(i), m.getZ(i)); U.push((br ? .378 : .253) + t.getX(i) * .118, .01 + t.getY(i) * .48); const d = .62 + .38 * Math.min(1, Math.max(0, 1 - (p.getY(i) - y0 + .6) / 2)); K.push(k.r * d, k.g * d, k.b * d) } };
    for (const q of kme) cyl(...q);
    for (const [lx, ly, lz, lr] of lb) { const m = Math.max(5, Math.round(n * lr * lr / sum)); for (let i = 0; i < m; i++) {
      const a = i * 2.39996 + lx * 3, yy = 1 - 2 * (i + .5) / m, r = Math.sqrt(1 - yy * yy), f = .7 + R() * .32, d = [Math.cos(a) * r, yy, Math.sin(a) * r], C0 = [lx + d[0] * lr * f, ly + d[1] * lr * f * .92, lz + d[2] * lr * f]; if (lb.some(o => o[0] !== lx && Math.hypot(C0[0] - o[0], C0[1] - o[1], C0[2] - o[2]) < o[3] * .62)) continue;
      W.set(d[0] + (R() - .5) * 1.5, d[1] + (R() - .5) * 1.5 + .15, d[2] + (R() - .5) * 1.5).normalize(); X.set(-W.z, .001, W.x).normalize(); Y.crossVectors(W, X); const t = R() * 6.283, ct = Math.cos(t), st = Math.sin(t), s = s0 * (.75 + R() * .5), ax = X.clone().multiplyScalar(ct).addScaledVector(Y, st), ay = Y.clone().multiplyScalar(ct).addScaledVector(X, -st);
      const q = [[-s, -s], [s, -s], [s, s], [-s, s]].map(([u, v]) => [C0[0] + ax.x * u + ay.x * v, C0[1] + ax.y * u + ay.y * v, C0[2] + ax.z * u + ay.z * v]), hh = (C0[1] - y0) / (y1 - y0), out = Math.min(1, Math.hypot(C0[0], (C0[1] - my) * .8, C0[2]) / 2.2); c.copy(A).lerp(Z, Math.max(0, Math.min(1, hh * .6 + out * .35 + (R() - .5) * .35 - .08))); c.multiplyScalar(.62 + .24 * hh + .22 * out);
      const [cx, cy] = cell, uv = [[cx + .004, cy + .008], [cx + .246, cy + .008], [cx + .246, cy + .492], [cx + .004, cy + .492]]; for (const e of [0, 1, 2, 0, 2, 3]) { const p = q[e]; P.push(...p); N.push(...nrm([(p[0] - lx) / lr * .8 + p[0] * .3, (p[1] - ly) / lr * .8 + (p[1] - my) * .25 + .45, (p[2] - lz) / lr * .8 + p[2] * .3])); U.push(...uv[e]); K.push(c.r, c.g, c.b) }
    } }
    const g = new T.BufferGeometry(); for (const [a, b, z] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', K, 3]]) g.setAttribute(a, new T.Float32BufferAttribute(b, z)); return g
  };
  geo.lipa = kor([[0, 4.9, 0, 1.85], [1.35, 4.2, .5, 1.35], [-1.25, 4.4, -.5, 1.4], [.2, 3.8, -1.4, 1.25], [-.45, 3.8, 1.35, 1.2], [.35, 6.15, .2, 1.25]], 112, .74, [0, .5], '#2c4a20', '#86a34c', [[[0, -.3, 0], [.05, 3.1, 0], .27, .17], [[0, -.35, 0], [0, .45, 0], .38, .25], [[.05, 2.9, 0], [1.2, 4.5, .45], .11, .04], [[.05, 2.7, 0], [-1.1, 4.6, -.4], .11, .04], [[.05, 3, 0], [.2, 5.8, .1], .15, .04], [[.05, 2.6, 0], [-.3, 4.1, 1.2], .09, .03]], 12);
  geo.breza = kor([[0, 4.3, 0, 1.15], [.45, 5.6, .2, 1], [-.45, 3.3, .35, 1.05], [.05, 6.9, -.1, .72], [.4, 3.1, -.55, .9], [-.3, 5.1, -.4, .85]], 96, .62, [.25, .5], '#4a6a2b', '#a3b65c', [[[0, -.3, 0], [.12, 3.6, 0], .16, .1, 1], [[.12, 3.5, 0], [.05, 6.9, 0], .1, .03, 1], [[.08, 2.4, 0], [-.7, 3.9, .4], .05, .02, 1], [[.1, 2.9, 0], [.8, 4.7, -.3], .05, .02, 1]], 21);
  geo.jasen = kor([[0, 4.3, 0, 1.45], [.55, 5.8, .3, 1.25], [-.6, 3.5, -.3, 1.3], [.05, 7.1, 0, .95], [1.05, 4.5, -.6, 1.05], [-.95, 5.1, .6, 1.1], [.2, 3.3, 1.05, 1]], 112, .7, [0, 0], '#26431f', '#6f9142', [[[0, -.3, 0], [0, 3.4, 0], .24, .15], [[0, 3.2, 0], [.3, 6.6, .1], .14, .04], [[0, 2.8, 0], [1, 4.6, -.5], .09, .03], [[0, 2.9, 0], [-.9, 5.1, .5], .09, .03]], 33);
  geo.ker = kor([[0, 2.55, 0, 1.15], [1.05, 2.3, .4, .95], [-1, 2.35, -.4, 1], [.1, 2.15, -1.1, .9], [-.2, 2.25, 1.1, .92], [.25, 3.15, .1, .85]], 84, .62, [0, .5], '#2a4520', '#7f9c4a', [[[0, 1.5, 0], [.5, 2.8, .2], .06, .03], [[0, 1.5, 0], [-.5, 2.8, -.2], .06, .03]], 44);
  geo.con = crown(ccards, new T.CylinderGeometry(.05, .2, 8, 6).translate(0, 3.9, 0), '#4f3b2a'); geo.conF = con(6, 3);
  const blobs = [[0, 4.6, 0, 2.1], [1.3, 3.9, .5, 1.5], [-1.2, 4.1, -.6, 1.55], [.1, 3.7, -1.3, 1.4], [-.3, 5.9, .4, 1.4]];
  geo.dec = crown(dcards, new T.CylinderGeometry(.13, .25, 4.4, 7).translate(0, 2.1, 0), '#5c4a38'); geo.decF = merge([...blobs.map(([x, y, z, r], i) => [jag(new T.IcosahedronGeometry(r, 0), .3, i), shade('#2b4720', '#7d984a', 2.6, 7), at(x, y, z)])]); { const bx = (x, y, z) => new T.BoxGeometry(x, y, z); geo.hrob = merge([[bx(.95, .3, 2), '#d6d4ce', at(0, .1, 0)], [bx(.72, .9, .15), '#ffffff', at(0, .6, -.88)], [bx(.3, .22, .22), '#c43a4a', at(.1, .33, .5)]]) } geo.tuj = merge([[jag(new T.LatheGeometry([[.02, 0], [.4, .12], [.52, .6], [.45, 1.3], [.26, 1.95], [0, 2.4]].map(p => new T.Vector2(p[0], p[1])), 8), .07, 5), shade('#1d3319', '#5c8542', 0, 2.3), at(0, 0, 0)]]);
  geo.brezaF = merge([[0, 4.2, 0, 1.25], [.3, 5.7, .1, 1.05], [0, 6.9, 0, .65], [0, 3, 0, 1]].map(([x, y, z, r], i) => [jag(new T.IcosahedronGeometry(r, 0), .25, i), shade('#3c5a26', '#93a856', 2.4, 7.4), at(x, y, z)])); geo.kerF = merge([[0, 2.6, 0, 1.4], [.9, 2.3, .3, 1.1], [-.9, 2.3, -.4, 1.1]].map(([x, y, z, r], i) => [jag(new T.IcosahedronGeometry(r, 0), .25, i), shade('#27401e', '#728d44', 1.7, 3.8), at(x, y, z)]));
  const box = (x, y, z) => new T.BoxGeometry(x, y, z);
  geo.post = merge([[box(.12, 1, .1), '#f3f3ee', at(0, .5, 0)], [box(.13, .16, .11), '#15161a', at(0, .82, 0)]]);
  geo.lamp = merge([[new T.CylinderGeometry(.06, .1, 7.6, 6), '#8b9094', at(0, 3.8, 0)], [box(1.7, .07, .07), '#8b9094', at(.8, 7.55, 0)], [box(.7, .1, .24), '#a7abae', at(1.7, 7.56, 0)]]);
  geo.bulb = box(.6, .05, .2).translate(1.7, 7.48, 0);
  // ploty: drevený, múrik s mrežou, živý plot
  // 3 pletivo, 4 mreža, 5 múr, 6 podmurovka
  const fen = (f, m) => { const P = [], n = 2.5; f(P, n); (geo.plotP ||= []).push(P); return merge(P) }; geo.fence = [   // plotP = diely plotov pre Ultra (bez živého plotu)
   
    fen(P => { for (let i = 0; i < 9; i++) P.push([box(.17, .95 + (i % 2) * .07, .035), '#ffffff', at(-1.12 + i * .28, .62, 0)]); P.push([box(2.5, .07, .05), '#c9c9c9', at(0, .34, -.03)], [box(2.5, .07, .05), '#c9c9c9', at(0, .86, -.03)], [box(.11, 1.25, .11), '#b5b5b5', at(-1.25, .55, 0)]) }),
    fen(P => { P.push([box(2.5, .6, .2), '#ffffff', at(0, .1, 0)], [box(2.5, .06, .26), '#a9a9a9', at(0, .42, 0)], [box(.26, 1.5, .26), '#ffffff', at(-1.25, .55, 0)], [box(2.3, .04, .04), '#3a3f45', at(0, 1.16, 0)]); for (let i = 0; i < 8; i++) P.push([box(.03, .74, .03), '#3a3f45', at(-1.0 + i * .28, .8, 0)]) }),
    merge([[jag(new T.BoxGeometry(2.6, 1.3, .7, 8, 4, 3), .17, 3), shade('#1f3318', '#6f8f45', -.2, 1.25), at(0, .55, 0)]]),
    fen(P => { P.push([box(.05, 1.5, .05), '#ffffff', at(-1.25, .5, 0)]); for (const y of [.12, .32, .52, .72, .92, 1.12]) P.push([box(2.5, .012, .012), '#d5d5d5', at(0, y, 0)]); for (let i = 0; i < 12; i++) P.push([box(.01, 1.1, .01), '#d5d5d5', at(-1.15 + i * .21, .62, 0)]) }),
    fen(P => { P.push([box(.09, 1.5, .09), '#ffffff', at(-1.25, .5, 0)]); for (const y of [.18, 1.12]) P.push([box(2.5, .045, .035), '#f0f0f0', at(0, y, 0)]); for (let i = 0; i < 17; i++) P.push([box(.026, 1.1, .02), '#ffffff', at(-1.12 + i * .145, .66, 0)]) }),
    fen(P => { P.push([box(2.52, 1.35, .2), '#ffffff', at(0, .28, 0)], [box(2.52, .06, .28), '#b5b2aa', at(0, .97, 0)]) }),
    fen(P => { P.push([box(2.52, .75, .22), '#ffffff', at(0, 0, 0)], [box(2.52, .05, .27), '#cfccc4', at(0, .39, 0)], [box(.28, 1.7, .28), '#ffffff', at(-1.25, .5, 0)], [box(.34, .06, .34), '#c4c0b8', at(-1.25, 1.36, 0)]) }),
    fen(P => { P.push([box(2.52, 1.96, .2), '#ffffff', at(0, 0, 0)], [box(2.52, .04, .23), '#d8d5cd', at(0, .98, 0)]) }),
    fen(P => { P.push([box(.08, 1.5, .08), '#c0c0c0', at(-1.25, .47, 0)]); for (let i = 0; i < 8; i++) P.push([box(2.48, .115, .03), '#ffffff', at(0, .17 + i * .143, .03)]) })];      // vodorovné lamely      // nízky betónový pás, výška = mierka
  // steblá trávy
  const P = [], K = [], a = new T.Color('#435729'), b = new T.Color('#98a35c');
  for (let i = 0; i < 26; i++) { const r = i * 2.4, q = .05 + i * .013, x = Math.cos(r) * q, z = Math.sin(r) * q, w = .011, c = Math.cos(r * 3) * w, s = Math.sin(r * 3) * w, h = .1 + (i * 7 % 10) * .021, X = x + Math.cos(r) * .09, Z = z + Math.sin(r) * .09, A = [x - c, 0, z - s], B = [x + c, 0, z + s], D = [X, h, Z]; P.push(...A, ...B, ...D, ...B, ...A, ...D); for (let k = 0; k < 2; k++) K.push(a.r, a.g, a.b, a.r, a.g, a.b, b.r, b.g, b.b) }
  geo.tuft = new T.BufferGeometry(); geo.tuft.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.tuft.setAttribute('color', new T.Float32BufferAttribute(K, 3)); geo.tuft.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
}

// ---------- terén ----------
function terrain() {
  const N = 256, no = new Float32Array(N * N), r = rng(4);
  for (let o = 0, s = 8; o < 5; o++, s *= 2) { const g = Array.from({ length: s * s }, r), am = .5 ** (o + 1) * 1.05; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * s, v = y / N * s, i = u | 0, j = v | 0, q = k => k * k * (3 - 2 * k), f = q(u - i), h = q(v - j), G = (a, b) => g[(b % s) * s + a % s]; no[y * N + x] += am * ((G(i, j) * (1 - f) + G(i + 1, j) * f) * (1 - h) + (G(i, j + 1) * (1 - f) + G(i + 1, j + 1) * f) * h) } }
  const PAVE = [82, 85, 84], cols = [[76, 96, 48], [138, 126, 76], [70, 94, 43], [76, 93, 50], [90, 95, 68], [54, 73, 42], [68, 81, 46]];
  const big = tex(M.cw, M.cz, (g, w, h) => {
    const im = g.createImageData(w, h), d = im.data;
    for (let j = 0, p = 0, q = 0; j < h; j++) for (let i = 0; i < w; i++, p++, q += 4) {
      const c = C[p], k = (c === 3 || c === 0) && city(i * 10 + 5, j * 10 + 5) ? PAVE : cols[c], n = no[(j * 3 & 255) * N + (i * 3 & 255)], m = no[((j >> 2) & 255) * N + ((i >> 2) & 255)], a = .72 + n * .28 + m * .32, f = c === 1 ? (m - .5) * 90 : c === 4 ? (m > .52 ? -26 : 6) : 0;
      d[q] = k[0] * a + f; d[q + 1] = k[1] * a + f * .3; d[q + 2] = k[2] * a - f * .2; d[q + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    g.strokeStyle = '#77756f'; for (const w of ways) if (w.b !== 4) { g.lineWidth = w.b < 3 ? 1.1 : .6; g.beginPath(); w.x.forEach((x, i) => g.lineTo(x / 10, w.z[i] / 10)); g.stroke() }
    B.forEach((b, i) => { g.fillStyle = ['#8a826a66', '#8f8a7466', '#7d7c6066', '#94907c66'][i & 3]; const s = b.t === 0 || b.t === 4 ? 1 : 2; g.fillRect(b.x[0] / 10, b.z[0] / 10, s, s) });
  });
  big.generateMipmaps = true; big.wrapS = big.wrapT = T.ClampToEdgeWrapping;
  const det = tex(N, N, g => { const im = g.createImageData(N, N); for (let i = 0; i < N * N; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = no[i] * 255; im.data[i * 4 + 3] = 255 } g.putImageData(im, 0, 0) }, { lin: 1 });
  SUM.value = det;
  // trsy trávy a hrudky zblízka
  const blades = tex(512, 512, (g, w, h) => { g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, w, h); const R = rng(77); for (let i = 0; i < 9000; i++) { const x = R() * w, y = R() * h, l = 5 + R() * 15, a = R() * 6.28, v = R() < .5 ? 30 + R() * 60 : 130 + R() * 90; g.strokeStyle = `rgba(${v},${v},${v},.5)`; g.lineWidth = 1 + R() * 1.6; for (const [ox, oy] of [[0, 0], [w, 0], [0, h], [-w, 0], [0, -h]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l * .6, y + oy + Math.sin(a) * l * .6, x + ox + Math.cos(a + .5) * l, y + oy + Math.sin(a + .5) * l); g.stroke() } } }, { lin: 1 });
  const m = mats.ground = new T.MeshStandardMaterial({ map: big, roughness: 1 });
  m.onBeforeCompile = s => {
    s.uniforms.dT = { value: det }; s.uniforms.gT = { value: blades };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;varying float vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvN=normal.y;vG=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;varying float vN;uniform sampler2D dT,gT;\n#ifdef SHADOWMAP_TYPE_PCF\nuniform sampler2D uLes,uTm;\n' + VECER + '\n#endif').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if defined(SHADOWMAP_TYPE_PCF) && NUM_DIR_LIGHTS > 0\nVECER(normal,.12,1.6,.012)\n#endif\n').replace('#include <map_fragment>', '#include <map_fragment>\n\n#ifdef SHADOWMAP_TYPE_PCF\nvec3 fotoK=diffuseColor.rgb/max(sampledDiffuseColor.rgb,vec3(1e-3));\n#endif\nfloat dd=texture2D(dT,vG.xz*.31).r*.3+texture2D(dT,vG.xz*.043).r*.4+texture2D(dT,vG.xz*.0061).r*.3;diffuseColor.rgb*=vec3(.45,.5,.5)+dd*vec3(1.1,1.,.95);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.112,.142,.055)*(.45+dd*1.1),.85*smoothstep(.988,.945,vN));float gg=texture2D(gT,vG.xz*.43).r*.62+texture2D(gT,vG.zx*.117+.3).r*.38;\n#ifdef SHADOWMAP_TYPE_PCF\n#if FOTO>0\ngg=mix(gg,.43,.75);\n#endif\n#endif\ndiffuseColor.rgb*=mix(vec3(.3,.34,.27),vec3(1.6,1.56,1.5),gg);\n#ifdef SHADOWMAP_TYPE_PCF\n{float le=smoothstep(.25,.8,texture2D(uLes,vUv).r);\n#if FOTO==3\n// lesná zem z fotky: vetvičky, staré listy, trochu machu\ndiffuseColor.rgb=mix(diffuseColor.rgb,fotoK*mix(vec3(.105,.077,.043),vec3(.085,.09,.034),smoothstep(.45,.62,texture2D(uDe,vG.xz*.037).b)),zLe);\n#else\ndiffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.34,.32,.25),le);\n#endif\nfloat w1=texture2D(uDe,vG.xz*.00083).a*.6+texture2D(uDe,vG.zx*.0067).a*.4,w2=texture2D(uDe,vG.xz*.047).b;diffuseColor.rgb*=mix(vec3(.78,.86,.8),vec3(1.24,1.12,1.02),smoothstep(.3,.7,w1))*(.72+.56*w2);}\n' + POD + '\n#endif\n');
  };
  const nx = new Float32Array(gw * gh * 3);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const h = (a, b) => H1[Math.max(0, Math.min(gh - 1, b)) * gw + Math.max(0, Math.min(gw - 1, a))], x = (h(i - 1, j) - h(i + 1, j)) / (2 * cs), z = (h(i, j - 1) - h(i, j + 1)) / (2 * cs), l = Math.hypot(x, 1, z); nx.set([x / l, 1 / l, z / l], (j * gw + i) * 3) }
  const Q = 40;
  for (let J = 0; J < gh - 1; J += Q) for (let I = 0; I < gw - 1; I += Q) {
    const a = Math.min(Q, gw - 1 - I), b = Math.min(Q, gh - 1 - J), P = [], Nn = [], U = [];
    for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const o = (J + j) * gw + I + i; P.push(i * cs, H1[o], j * cs); Nn.push(nx[o * 3], nx[o * 3 + 1], nx[o * 3 + 2]); U.push((I + i) * cs / (M.cw * 10), 1 - (J + j) * cs / (M.cz * 10)) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    const me = new T.Mesh(g, m); me.position.set(I * cs, 0, J * cs); me.receiveShadow = true; scene.add(me); const bl = { g, a, b, I, J }; blocks.set(key(I / Q, J / Q), bl); blockIndex(bl);
  }
}
// Hrubá sieť vynechá miesta, kde už stojí jemná
const blocks = new Map(), fm = new Map();
function blockIndex(k) { const X = []; for (let j = 0; j < k.b; j++) for (let i = 0; i < k.a; i++) { if (fm.has(key((k.I + i) / 10 | 0, (k.J + j) / 10 | 0))) continue; const p = j * (k.a + 1) + i, q = p + k.a + 1; X.push(p, q, p + 1, p + 1, q, q + 1) } k.g.setIndex(X); if (!k.g.boundingSphere) k.g.computeBoundingSphere() }
function fineMesh(i, j) {
  const f = patch(i, j), P = [], Nn = [], U = [], X = [], ix = new Int32Array(161 * 161).fill(-1), X0 = i * FP, Z0 = j * FP, h = (a, b) => f.h[(b + 1) * FM + a + 1];
  const vt = (a, b, dy) => { const x = (h(a - 1, b) - h(a + 1, b)) / (2 * FS), z = (h(a, b - 1) - h(a, b + 1)) / (2 * FS), l = Math.hypot(x, 1, z); P.push(a * FS, h(a, b) - dy, b * FS); Nn.push(x / l, 1 / l, z / l); U.push((X0 + a * FS) / (M.cw * 10), 1 - (Z0 + b * FS) / (M.cz * 10)); return P.length / 3 - 1 }, V = (a, b) => { const k = b * 161 + a; return ix[k] < 0 ? ix[k] = vt(a, b, 0) : ix[k] };
  const skirt = (a, b, c, d) => { const p = V(a, b), q = V(c, d), r = vt(a, b, 6), s = vt(c, d, 6); X.push(p, q, r, q, s, r, p, r, q, q, r, s) };
  // pri rovných plochách sa políčko rozdelí po 25 cm, aby hrana výkopu bola ostrá
  const jemne = (A, B, st) => { const x0 = X0 + A * FS, z0 = Z0 + B * FS, w = st * FS; if (!ROV.some(r => r.x1 > x0 && r.x0 < x0 + w && r.z1 > z0 && r.z0 < z0 + w)) return false; const n = st * 10, e = .25, o = P.length / 3;
    for (let v = 0; v <= n; v++) for (let u = 0; u <= n; u++) { const x = x0 + u * e, z = z0 + v * e, a = (hAt(x - .1, z) - hAt(x + .1, z)) / .2, c = (hAt(x, z - .1) - hAt(x, z + .1)) / .2, l = Math.hypot(a, 1, c); P.push(x - X0, hAt(x, z), z - Z0); Nn.push(a / l, 1 / l, c / l); U.push(x / (M.cw * 10), 1 - z / (M.cz * 10)) }
    for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { const p = o + v * (n + 1) + u, q = p + n + 1; X.push(p, q, p + 1, p + 1, q, q + 1) } return true };
  for (let b = 0; b < 10; b++) for (let a = 0; a < 10; a++) { if ((i * 10 + a) >= gw - 1 || (j * 10 + b) >= gh - 1) continue; const st = f.inf[b * 10 + a] ? 1 : 4; for (let v = 0; v < 16; v += st) for (let u = 0; u < 16; u += st) { const A = a * 16 + u, B2 = b * 16 + v, p = V(A, B2), q = V(A, B2 + st), r = V(A + st, B2), s = V(A + st, B2 + st); if (jemne(A, B2, st)) continue; X.push(p, q, r, r, q, s); if (A === 0) skirt(0, B2, 0, B2 + st); if (A + st === 160) skirt(160, B2, 160, B2 + st); if (B2 === 0) skirt(A, 0, A + st, 0); if (B2 + st === 160) skirt(A, 160, A + st, 160) } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(X); const me = new T.Mesh(g, mats.ground); me.position.set(X0, 0, Z0); me.receiveShadow = true; return me;
}
let FR = 760; const ft = []; let fx = -1e9, fz = 0;
function fineUpdate(px, pz, ms) {
  const dist = (i, j) => Math.hypot(Math.max(0, i * FP - px, px - i * FP - FP), Math.max(0, j * FP - pz, pz - j * FP - FP)), redo = (i, j) => { const b = blocks.get(key(i / 4 | 0, j / 4 | 0)); if (b) blockIndex(b) };
  if (Math.hypot(px - fx, pz - fz) > 50) {
    fx = px; fz = pz; ft.length = 0; const n = Math.ceil(FR / FP) + 1, I = px / FP | 0, J = pz / FP | 0; for (let j = Math.max(0, J - n); j <= Math.min(fh - 1, J + n); j++) for (let i = Math.max(0, I - n); i <= Math.min(fw - 1, I + n); i++) if (!fm.has(key(i, j)) && dist(i, j) < FR) ft.push([i, j, dist(i, j)]); ft.sort((a, b) => b[2] - a[2]);
    for (const [k, o] of fm) if (dist(o.i, o.j) > FR + 220) { fm.delete(k); scene.remove(o.m); o.m.geometry.dispose(); redo(o.i, o.j) } fine.forEach((f, k) => { if (f && Math.hypot(f.i * FP + 200 - px, f.j * FP + 200 - pz) > 4200) fine[k] = null });
  }
  const t = performance.now(); while (ft.length && (performance.now() - t < ms || ft[ft.length - 1][2] < 60)) { const [i, j] = ft.pop(), m = fineMesh(i, j); scene.add(m); fm.set(key(i, j), { i, j, m }); redo(i, j) } return ft.length;
}
// ---------- časti mapy (500 × 500 m) ----------
// Údaje domu pre Ultra vo vrchole (aV): výška zeme, výška odkvapu, náhoda domu 0-1 (+1 starý dom); kov 10, drevo 20. Bez údajov nuly
const DV = { v: null, m: 0 };
class Buf {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = [] }
  v(x, y, z, n, u, v, c) { this.p.push(x, y, z); this.n.push(n[0], n[1], n[2]); this.u.push(u, v); if (c) this.c.push(c.r, c.g, c.b); const d = this.dv || DV.v; if (d) { if (!this.e) this.e = new Array(this.p.length - 3).fill(0); this.e.push(d[0], d[1], DV.m || d[2]) } else if (this.e) this.e.push(0, 0, 0) }
  tri(a, b, c, n, ua, ub, uc, k) {      // otočí trojuholník tak, aby pozeral v smere n
    const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2];
    if ((y1 * z2 - z1 * y2) * n[0] + (z1 * x2 - x1 * z2) * n[1] + (x1 * y2 - y1 * x2) * n[2] < 0) [b, c, ub, uc] = [c, b, uc, ub];
    this.v(...a, n, ...ua, k); this.v(...b, n, ...ub, k); this.v(...c, n, ...uc, k);
  }
  mesh(mat, ox, oz) {
    if (!this.p.length) return null; const g = new T.BufferGeometry(); for (let i = 0; i < this.p.length; i += 3) { this.p[i] -= ox; this.p[i + 2] -= oz }
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); if (this.c.length) g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); if (this.e) g.setAttribute('aV', new T.Float32BufferAttribute(this.e, 3));
    const m = this.me = new T.Mesh(g, mat); m.position.set(ox, 0, oz); m.receiveShadow = true; return m;
  }
}
const UP = [0, 1, 0];
// Pás cesty. Kde by terén medzi bodmi vyčnieval, delí sa hustejšie.
function ribbon(b, w, i, wd, lift, vs, own, cb, N = UP) {
  const len = w.l[i + 1] - w.l[i], n = Math.max(1, Math.ceil(len / 6)), P = (t, s) => { const nx = (w.nx[i] + (w.nx[i + 1] - w.nx[i]) * t) * wd / 2, nz = (w.nz[i] + (w.nz[i + 1] - w.nz[i]) * t) * wd / 2, x = w.x[i] + (w.x[i + 1] - w.x[i]) * t + nx * s, z = w.z[i] + (w.z[i + 1] - w.z[i]) * t + nz * s; return [x, (own ? w.y[i] + (w.y[i + 1] - w.y[i]) * t + (w.bk ? w.bk[i] + (w.bk[i + 1] - w.bk[i]) * t : 0) * s * wd / 2 : hAt(x, z)) + lift, z] };
  for (let k = 0; k < n; k++) {
    const t0 = k / n, dt = 1 / n; if (cb && w.tr && (prof(w, w.l[i] + len * t0) || prof(w, w.l[i] + len * (t0 + dt)))) { pasPrechod(cb, w, i, t0, t0 + dt, lift, own); continue } const bb = typeof b === 'function' ? b(w.l[i] + len * (t0 + dt / 2)) : b; let A = 1, C2 = 2;
    if (!own) { const q = [P(t0, -1), P(t0, 0), P(t0, 1), P(t0 + dt, -1), P(t0 + dt, 0), P(t0 + dt, 1)]; let e = 0; for (const u of [0, .25, .5, .75, 1]) for (const s of [-.75, -.5, -.25, 0, .25, .5, .75]) { const o = s < 0 ? 0 : 1, g = s < 0 ? s + 1 : s; e = Math.max(e, P(t0 + dt * u, s)[1] - (q[o][1] * (1 - g) + q[o + 1][1] * g) * (1 - u) - (q[o + 3][1] * (1 - g) + q[o + 4][1] * g) * u) } if (e > .03) { A = Math.max(2, Math.ceil(len / n / 1.3)); C2 = Math.max(4, Math.ceil(wd / 2.4) * 2) } }
    let pr = null; for (let a = 0; a <= A; a++) { const t = t0 + dt * a / A, v = (w.l[i] + len * t) / vs, row = []; for (let c = 0; c <= C2; c++) row.push(P(t, c / C2 * 2 - 1)); if (pr) for (let c = 0; c < C2; c++) { const u = c / C2, q = (c + 1) / C2; bb.tri(pr[0][c], pr[0][c + 1], row[c], N, [u, pr[1]], [q, pr[1]], [u, v]); bb.tri(pr[0][c + 1], row[c + 1], row[c], N, [q, pr[1]], [q, v], [u, v]) } pr = [row, v] }
  }
}
function cap(b, x, z, r, lift, y) { const h = (a, c) => (y === undefined ? hAt(a, c) : y) + lift; for (let k = 0; k < 10; k++) { const p = a => [x + Math.cos(a) * r, h(x + Math.cos(a) * r, z + Math.sin(a) * r), z + Math.sin(a) * r]; b.tri([x, h(x, z), z], p(k * .6283), p(k * .6283 + .6283), UP, [.45, .1], [.4, .2], [.5, .2]) } }
// Mosty. Diaľničné majú komorový nosník so šikmými stenami, menšie dosku; D1 v Lietavskej Lúčke je podľa fotiek (stĺpy po 66 m, priehľadné steny, portál).
const CON = new T.Color('#b3afa5'), CON2 = new T.Color('#9a978e'), STEEL = new T.Color('#9aa4aa'), PAN = new T.Color('#9da8b0'), ASF = new T.Color('#46474a');
const ANCH = [[9247, 6335], [9256, 6321]];
const KOL = new Map(), kol = h => { let c = KOL.get(h); if (!c) KOL.set(h, c = new T.Color(h)); return c };
// Mosty podľa fotiek zo Street View (6/2026): šírka chodníka ex, zvodidlo gr, strany S/J/V/Z alebo a = obe; [druh, farba, farba stĺpikov].
// tyc = zvislé tyče, rura = tyče s hrubou rúrou, dve = dve vodorovné rúrky, sklo a stena = protihlukové steny
const SVS = { S: [0, -1], J: [0, 1], V: [1, 0], Z: [-1, 0] }, MST = [
  [49.0873, 18.63685, { ex: 1.4, a: ['dve', '#8b949a'] }],
  [49.09532, 18.64211, { ex: .6, a: ['tyc', '#8a5c3a'], v: [10, 16] }],
  [49.12825, 18.67517, { ex: 1.15, gr: 1, a: ['rura', '#2a5fc0'], v: [30, 26, 46] }],
  [49.12583, 18.67571, { ex: 1.4, J: ['dve', '#c23a2c', '#ece8e0'], S: ['dve', '#3f74bd', '#ece8e0'], v: [26, 18] }],
  [49.1305, 18.68188, { ex: 1.6, a: ['tyc', '#e0aa3c', '#2b56ad'], v: [26, 20] }],
  [49.14198, 18.71972, { ex: 1.15, gr: 1, a: ['dve', '#a3a9a8'], v: [16, 14] }],
  [49.14805, 18.72958, { ex: 1.1, gr: 1, a: ['nic'], v: [12, 16] }],
  [49.15751, 18.72307, { ex: 1.15, gr: 1, a: ['tyc', '#a2abb0'], v: [18, 14] }],
  [49.1603, 18.72419, { ex: .7, a: ['tyc', '#70492e'], v: [18, 14] }],
  [49.16708, 18.72185, { ex: .9, a: ['tyc', '#70492e'], v: [18, 16] }],
  [49.1785, 18.7273, { ex: 1.4, a: ['tyc', '#6b4433'] }],
  [49.19568, 18.73394, { th: .6, lav: 1, a: ['plech', '#c9ced0'] }],
  [49.19656, 18.7334, { ex: 1.5, gr: 1, a: ['tyc', '#4f9a86'] }],
  [49.19661, 18.73515, { w: 10.4, ex: 1.15, gr: 1, Z: ['sklo'], V: ['nic'], st: 1 }],
  [49.19657, 18.73536, { w: 10.4, ex: 1.15, gr: 1, V: ['sklo'], Z: ['nic'], st: 1 }],
  [49.20471, 18.73277, { ex: 2.4, a: ['tyc', '#6f9a8d'], wc: '#c08a80', ram: 1 }],
  [49.21512, 18.7321, { ex: 1.15, gr: 1, Z: ['dve', '#3f8f6c'], V: ['stena'] }],
  [49.21565, 18.73174, { ex: 1.15, gr: 1, a: ['dve', '#9a4a36'] }],
  [49.13812, 18.71261, { tr: 1 }], [49.15232, 18.72347, { pl: 1 }], [49.14811, 18.7299, { pl: 1 }], [49.17088, 18.72098, { pl: 1 }]
].map(([la, lo, o]) => [(lo - 18.6) * 72803, (49.235 - la) * 111200, o]);
const RON = (x, z) => Math.hypot(x - 9573, z - 1900) < 420;
const PRED = [['tyc', '#7a5236'], ['dve', '#8b949a'], ['tyc', '#5f7a6b'], ['dve', '#80603f'], ['tyc', '#5d7f9f'], ['dve', '#5f7a6b']];
function bridges() {
  // nadväzujúce časti cesty majú na spoji spoločnú kolmicu, aby medzi nimi nevznikol zub ani záplata
  for (const w of ways) if (w.b !== 4) for (const e of [0, 1]) { const j = e ? w.x.length - 1 : 0, a = nodes.get(Math.round(w.x[j] / M.u) * 65536 + Math.round(w.z[j] / M.u)) || [], two = a.length === 4; if (!w.br && !two) continue; let q = null, qi = 0, bd = .75; for (let k = 0; k < a.length; k += 2) { const o = ways[a[k]], i = a[k + 1]; if (o === w || i && i !== o.x.length - 1 || two && o.b !== w.b) continue; const f = (i ? 1 : 0) === e ? -1 : 1, c = f * (w.nx[j] * o.nx[i] + w.nz[j] * o.nz[i]) - Math.abs(o.w - w.w) * .02; if (c > bd) { bd = c; q = o; qi = i } }
    if (q) { if (two) w.sv = (w.sv || 0) | 1 << e; const f = (qi ? 1 : 0) === e ? -1 : 1; let x = w.nx[j] + f * q.nx[qi], z = w.nz[j] + f * q.nz[qi]; const l = Math.hypot(x, z) || 1, m = 1 / Math.max(.8, (x * w.nx[j] + z * w.nz[j]) / l / (Math.hypot(w.nx[j], w.nz[j]) || 1)); x *= m / l; z *= m / l; w.nx[j] = x; w.nz[j] = z; q.nx[qi] = f * x; q.nz[qi] = f * z } }
  const B0 = ways.filter(w => w.br), D1 = B0.filter(w => w.b === 0), len = w => w.l[w.l.length - 1], end = (w, i) => w.x[i < 0 ? w.x.length - 1 : i] + '/' + w.z[i < 0 ? w.x.length - 1 : i];
  const seg = (w, x, z) => { let d = 1e9, p = 0; for (let i = 0; i < w.x.length - 1; i++) { const dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - w.x[i]) * dx + (z - w.z[i]) * dz) / L2)), e = Math.hypot(x - w.x[i] - dx * t, z - w.z[i] - dz * t); if (e < d) { d = e; p = w.l[i] + Math.sqrt(L2) * t } } return [d, p] };
  const naj = (w, m) => { let r = null, bd = 4; for (const [x, z, o] of MST) if (!!(o.tr || o.pl) === m) { const d = seg(w, x, z)[0]; if (d < bd) { bd = d; r = o } } return r };
  const daj = (w, o) => { const m = w.x.length >> 1; for (const k of ['w', 'ex', 'gr', 'wc', 'th', 'lav', 'st', 'ram']) if (o[k] !== undefined) w[k] = o[k]; w.sd = [-1, 1].map(s => { if (o.a) return o.a; let b = null, bd = 0; for (const k in SVS) if (o[k]) { const d = s * (w.nx[m] * SVS[k][0] + w.nz[m] * SVS[k][1]); if (d > bd) { bd = d; b = o[k] } } return b || ['dve'] }) };
  for (const w of lines) if (w.br) { const o = naj(w, true); if (o) { w.tr = o.tr; w.pl = o.pl } else if (len(w) < 45) w.pl = 1 }
  for (const w of B0) {
    if (w.b) { const o = naj(w, false); if (o) { daj(w, o); continue } if (RON(w.x[0], w.z[0])) { daj(w, w.b === 2 && w.one ? { ex: 1.25, gr: 1, a: ['tyc', '#a9c2b0'] } : { a: w.z[0] < 1775 ? ['tyc', '#a9c2b0'] : ['dve', '#8a5038'] }); continue } }
    if (w.b === 0) { w.box = true; w.ex = .7; w.scr = Math.hypot(w.x[0] - 9050, w.z[0] - 5950) < 900; continue }
    w.sd = w.b === 3 && !w.one || w.b < 3 && len(w) < 90 ? Array(2).fill(PRED[Math.abs(Math.round(w.x[0] * 3 + w.z[0])) % 6]) : [['dve'], ['dve']]; if (w.b === 3) w.ex = .35;
    if (w.b > 2 || w.one || len(w) > 90) continue; const m = w.x.length >> 1, mx = (w.x[m - 1] + w.x[m]) / 2, mz = (w.z[m - 1] + w.z[m]) / 2;
    if (!B0.some(o => o !== w && Math.abs(o.y[0] - w.y[0]) < 3 && seg(o, mx, mz)[0] < (w.w + o.w) / 2 + 3)) w.ex = 1.4;
  }
  for (const [x, z] of ANCH) { let b = null, bd = 9, bp = 0; for (const w of D1) { const [d, p] = seg(w, x, z); if (d < bd) { bd = d; b = w; bp = p } } if (b) b.pa = bp }
  for (let k = 0; k < 5; k++) for (const w of D1) if (w.pa === undefined) for (const o of D1) if (o.pa !== undefined) { if (end(o, -1) === end(w, 0)) w.pa = o.pa - len(o); else if (end(w, -1) === end(o, 0)) w.pa = len(w) + o.pa }
}
// D = oceľ a drobnosti, K = betón, G = priehľadné steny, Z = zvislé tyče zábradlia
const ZP = [[0, .4], [.06, .48], [0, .57], [.06, .66], [0, .74]], STD = new T.Color('#7f898f'), QN = [.004, .004];
// Zvodidlo medzi bodmi a, b (päta), n mieri k ceste
function zvodidlo(D, a, b, n, post) {
  const p = (v, o, h) => [v[0] + n[0] * o, v[1] + h, v[2] + n[1] * o], F = (a, b, c, d, N, k) => { D.tri(a, b, c, N, QN, QN, QN, k); D.tri(a, c, d, N, QN, QN, QN, k) };
  for (let j = 0; j < 4; j++) { const [o0, h0] = ZP[j], [o1, h1] = ZP[j + 1]; F(p(a, o0, h0), p(b, o0, h0), p(b, o1, h1), p(a, o1, h1), [n[0] * .82, j % 2 ? .57 : -.57, n[1] * .82], j % 2 ? STEEL : STD) } F(p(a, -.01, .4), p(b, -.01, .4), p(b, -.01, .74), p(a, -.01, .74), [-n[0], 0, -n[1]], STD);
  if (post) { const t = [n[1] * .05, -n[0] * .05], q = (o, m, h) => { const v = p(b, o, h); return [v[0] + t[0] * m, v[1], v[2] + t[1] * m] }; for (const [o, d] of [[-.02, 1], [-.14, -1]]) F(q(o, -1, -.3), q(o, 1, -.3), q(o, 1, .7), q(o, -1, .7), [n[0] * d, 0, n[1] * d], STD); for (const m of [-1, 1]) F(q(-.02, m, -.3), q(-.14, m, -.3), q(-.14, m, .7), q(-.02, m, .7), [t[0] * m * 20, 0, t[1] * m * 20], STD) }
}
// Hranol medzi dvoma bodmi
function nosnik(D, a, b, r, k) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; let u = [d[2] / l, 0, -d[0] / l], ul = Math.hypot(u[0], u[2]); if (ul < .05) { u = [1, 0, 0]; ul = 1 } u = [u[0] / ul, 0, u[2] / ul]; const v = [(d[1] * u[2]) / l, (d[2] * u[0] - d[0] * u[2]) / l, -(d[1] * u[0]) / l], c = (p, x, y) => [p[0] + (u[0] * x + v[0] * y) * r, p[1] + (v[1] * y) * r, p[2] + (u[2] * x + v[2] * y) * r];
  for (const [x0, y0, x1, y1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, N = [u[0] * mx + v[0] * my, v[1] * my, u[2] * mx + v[2] * my], A = c(a, x0, y0), B = c(b, x0, y0), C = c(b, x1, y1), E = c(a, x1, y1); D.tri(A, B, C, N, QN, QN, QN, k); D.tri(A, C, E, N, QN, QN, QN, k) }
}
const OCEL = new T.Color('#8d969a'), MODR = new T.Color('#8fa0ab');
function bridge(D, K, G, Z, w, i, wall, cols) {
  const len = w.l[i + 1] - w.l[i], n = Math.max(1, Math.ceil(len / (w.box ? 2 : 3))), wd = w.w / 2, ex = w.ex || 0, e0 = wd + ex, E = e0 + .5, walk = ex > 1, q0 = [.004, .004], top = walk ? .34 : .3, LF = w.rail ? .1 : LIFT[w.b];
  const f4 = (a, b, c, d, N, k, B = D) => { B.tri(a, b, c, N, q0, q0, q0, k); B.tri(a, c, d, N, q0, q0, q0, k) }, u4 = (B, a, b, c, d, N, k, ua, ub, va, vb) => { B.tri(a, b, c, N, [ua, va], [ub, va], [ub, vb], k); B.tri(a, c, d, N, [ua, va], [ub, vb], [ua, vb], k) };
  const c1 = E * .53, c2 = E * .4, th = w.box ? 2.55 : w.th || (w.rail ? 1.1 : 1.25), ron = wall && RON(w.x[i], w.z[i]), pf = wall ? [] : w.box ? [[-E, top], [-E, -.32], [-c1, -.62], [-c2, -th], [c2, -th], [c1, -.62], [E, -.32], [E, top]] : w.rail || w.w < 5 ? [[-E, top], [-E, -th], [E, -th], [E, top]] : [[-E, top], [-E, -.45], [-E + 1.1, -th], [E - 1.1, -th], [E, -.45], [E, top]]; let pr = null;
  for (let k = 0; k <= n; k++) {
    const t = k / n, x = w.x[i] + (w.x[i + 1] - w.x[i]) * t, z = w.z[i] + (w.z[i + 1] - w.z[i]) * t, nx = w.nx[i] + (w.nx[i + 1] - w.nx[i]) * t, nz = w.nz[i] + (w.nz[i + 1] - w.nz[i]) * t, y = w.y[i] + (w.y[i + 1] - w.y[i]) * t, bk = w.bk ? w.bk[i] + (w.bk[i + 1] - w.bk[i]) * t : 0, l = w.l[i] + len * t;
    const P = (o, h) => [x + nx * o, y + bk * o + h, z + nz * o], gp = w.box ? .7 : 1.5, open = [-1, 1].map(s => deck(x + nx * s * (e0 + gp), z + nz * s * (e0 + gp), y + .5, w.box && w) > y - 1.5 || hAt(x + nx * s * (e0 + 1.8), z + nz * s * (e0 + 1.8)) > y - .8 && (wall || w.box || w.rail || mimo(x + nx * s * (e0 + 1.8), z + nz * s * (e0 + 1.8)) < .4) || !w.box && !w.rail && !wall && zavadza(x + nx * s * e0, z + nz * s * e0, y, w)), lo = [-1, 1].map(s => wall ? Math.min(-.3, hAt(x + nx * s * E, z + nz * s * E) - y - .6) : 0), c = { P, open, lo, l };
    if (pr) {
      const A = pr.P, B = P, ua = pr.l / 6, ub = l / 6; let v = 0;
      // otvorená strana: ústie rampy alebo susedný pruh; na Rondli tam bok dosky ani zábradlie nesmie trčať nad vozovku
      const rn = !w.box && RON(w.x[i], w.z[i]), vb = rn ? LF - .05 : .1, opn = [-1, 1].map((s, q) => pr.open[q] && open[q] || rn && !wall && !w.rail && [wd + .2, e0 + .28].some(o => { const a = pr.P(s * o, 0), b = P(s * o, 0); return [0, .5, 1].some(u => zavadza(a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u, a[1] + (b[1] - a[1]) * u, w)) }));
      for (let j = 0; j < pf.length - 1; j++) { const [oa, ha0] = pf[j], [ob, hb0] = pf[j + 1], ha = rn && !j && opn[0] ? vb : ha0, hb = rn && j === pf.length - 2 && opn[1] ? vb : hb0, g = Math.hypot(ob - oa, hb - ha), no = (hb - ha) / g, nh = -(ob - oa) / g; u4(K, A(oa, ha), B(oa, ha), B(ob, hb), A(ob, hb), [nx * no, nh, nz * no], nh < -.9 ? CON2 : CON, ua, ub, v, v += g / 6) }
      for (const s of [-1, 1]) {
        const N = [nx * s, 0, nz * s], M2 = [-N[0], 0, -N[2]], q = (s + 1) / 2, o = s * E, e = s * e0, op = opn[q], hw = op && rn ? vb : top;
        if (wall) u4(ron ? K.rib : K, A(o, pr.lo[q]), B(o, lo[q]), B(o, hw), A(o, hw), N, CON, ua, ub, 0, .5);
        if (ex) { const a = s * wd, wk = walk && !op, h = wk ? top : op ? LF - .03 : LF; if (wk) f4(A(a, 0), B(a, 0), B(a, h), A(a, h), M2, CON, K); if (wk) u4(K, A(a, h), B(a, h), B(e, h), A(e, h), UP, w.wc ? kol(w.wc) : CON, ua, ub, 0, .25); else f4(A(a, h), B(a, h), B(e, h), A(e, h), UP, ASF) }
        if (op) { f4(A(e, vb), B(e, vb), B(o, vb), A(o, vb), UP, w.box || rn ? ASF : CON2); continue }
        u4(K, A(e, top), B(e, top), B(o, top), A(o, top), UP, CON, ua, ub, 0, .1); if (!walk) f4(A(e, .05), B(e, .05), B(e, top), A(e, top), M2, CON2, K);
        const lx = w.x[i + 1] - w.x[i], lz = w.z[i + 1] - w.z[i], ll = Math.hypot(lx, lz) || 1, sl = (h0, h1, r, k2, B2 = D) => { for (const d of [N, M2]) f4(A(r, h0), B(r, h0), B(r, h1), A(r, h1), d, k2, B2) }, post = (r, a, h0, h1, k2) => { const V = (h, m, g2) => { const p = B(r + g2 * a, h); return [p[0] + lx / ll * a * m, p[1], p[2] + lz / ll * a * m] }; for (const d of [1, -1]) f4(V(h0, -1, d * s), V(h0, 1, d * s), V(h1, 1, d * s), V(h1, -1, d * s), d > 0 ? N : M2, k2); for (const d of [1, -1]) f4(V(h0, d, -1), V(h0, d, 1), V(h1, d, 1), V(h1, d, -1), [lx / ll * d, 0, lz / ll * d], k2) };
        if (w.box) {
          const g = s * (e0 + .06), r = s * (E - .1); sl(.62, .92, g, STEEL); sl(1.02, 1.32, g, STEEL); f4(A(g - .05, 1.32), B(g - .05, 1.32), B(g + .05, 1.32), A(g + .05, 1.32), UP, STEEL); if (k % 2) post(g + s * .05, .05, top, 1.2, STEEL);
          if (w.scr) { sl(top, 1.05, r, PAN); post(r, .08, -.1, 2.62, PAN); for (const d of [-.05, .05]) f4(A(r + d, 2.5), B(r + d, 2.5), B(r + d, 2.6), A(r + d, 2.6), d * s > 0 ? N : M2, STEEL); u4(G, A(r, 1.05), B(r, 1.05), B(r, 2.5), A(r, 2.5), N, CON, pr.l / 2, l / 2, 0, 3.6) } else { sl(1.5, 1.58, r, STEEL); post(r, .04, top, 1.55, STEEL) }
          const p = s * (c1 + .55), ph = -.98; f4(A(p - .1, ph), B(p - .1, ph), B(p + .1, ph), A(p + .1, ph), [0, -1, 0], PAN); for (const d of [-.1, .1]) f4(A(p + d, ph), B(p + d, ph), B(p + d, ph + .2), A(p + d, ph + .2), d * s > 0 ? N : M2, PAN);
        } else if (w.rail) {
          if (w.tr) { const r = s * 2.35, t = A(r, 2.5), v = B(r, 2.5), lo2 = A(r, -.35), hi2 = B(r, -.35), nj = (a, b, q2) => nosnik(D, a, b, q2, OCEL); nj(lo2, hi2, .2); nj(t, v, .15); nj(hi2, v, .1); if (k === 1) nj(lo2, t, .12); if ((k + i) % 2) nj(lo2, v, .09); else nj(t, hi2, .09); const rr = s * 3; nj(A(rr, 1.15), B(rr, 1.15), .03); nj(A(rr, .7), B(rr, .7), .025); nj(B(rr, 0), B(rr, 1.15), .035) }
          else { const r = s * (E - .1); if (w.pl) { sl(-1, .75, o * 1.015, MODR); for (const h of [-1, .75]) f4(A(o - s * .16, h), B(o - s * .16, h), B(o + s * .12, h), A(o + s * .12, h), h > 0 ? UP : [0, -1, 0], MODR); post(o * 1.02, .06, -1, .75, OCEL) } sl(1.5, 1.56, r, OCEL); sl(1.1, 1.15, r, OCEL); post(r, .04, top, 1.56, OCEL) }
        } else {
          const Y = ron ? w.x[i] < 9584 && w.z[i] < 1775 ? ['tyc', '#a9c2b0'] : ['dve', '#7b4a30'] : wall || !w.sd ? ['dve'] : w.sd[q], y0 = Y[0], r = s * (E - .22), kc = kol(Y[1] || '#9aa4aa'), kp = kol(Y[2] || Y[1] || '#9aa4aa'), cap2 = (h, m, k2) => f4(A(r - m, h), B(r - m, h), B(r + m, h), A(r + m, h), UP, k2);
          if (w.gr && !wall) { const g = s * (wd + .2); zvodidlo(D, A(g, walk ? top : LF), B(g, walk ? top : LF), [-N[0], -N[2]], 1) }
          if (y0 === 'tyc') { u4(Z, A(r, top), B(r, top), B(r, 1.42), A(r, 1.42), N, kc, pr.l / 1.2, l / 1.2, 0, 1); cap2(1.45, .045, kp); sl(1.38, 1.45, r, kp); post(r, .05, top, 1.45, kp) }
          else if (y0 === 'rura') { u4(Z, A(r, top), B(r, top), B(r, 1.26), A(r, 1.26), N, kc, pr.l / 1.6, l / 1.6, 0, 1); for (const d of [-.09, .09]) f4(A(r + d, 1.24), B(r + d, 1.24), B(r + d, 1.42), A(r + d, 1.42), d * s > 0 ? N : M2, kc); cap2(1.42, .09, kc); post(r, .075, top, 1.3, kc) }
          else if (y0 === 'dve') { const c2 = Y[2] && k % 2 ? kp : kc; sl(.72, .8, r, c2); sl(1.12, 1.2, r, c2); cap2(1.2, .035, c2); post(r, .045, top, 1.2, kc) }
          else if (y0 === 'plech') { sl(top, 1.8, r, kc); cap2(1.8, .05, kc) }
          else if (y0 === 'sklo') { sl(top, 1.15, r, kol('#7c9789')); u4(G, A(r, 1.15), B(r, 1.15), B(r, 3.1), A(r, 3.1), N, CON, pr.l / 2, l / 2, 0, 4); sl(3.1, 3.2, r, STEEL); post(r, .08, -.1, 3.2, PAN) }
          else if (y0 === 'stena') { let h = top; for (const [t2, c] of [[1.2, '#2f7d5a'], [1.7, '#cdbb8c'], [2.7, '#2f7d5a'], [3.2, '#cdbb8c'], [4.3, '#2f7d5a']]) { sl(h, t2, r, kol(c)); h = t2 } post(r, .1, -.1, 4.4, kol('#c9d0d2')); const g = s * (e0 - .25); sl(1.1, 1.18, g, kol('#3f8f6c')); post(g, .04, top, 1.18, kol('#3f8f6c')) }
        }
      }
    }
    pr = c;
  }
  if (wall) return;
  const st = w.pa !== undefined ? 66 : w.box ? 42 : 26, b0 = w.pa !== undefined ? w.pa : st / 2, L = w.l[w.l.length - 1];
  for (let d = Math.ceil((w.l[i] - b0) / st) * st + b0; d < w.l[i + 1]; d += st) {
    if (d < 4 || d > L - 4) continue; const fixed = Math.abs(d - w.pa) < 1; for (const sh of fixed ? [0] : [0, 4, -4, 8, -8, 12, -12]) {
      const t = (d + sh - w.l[i]) / len; if (t < 0 || t > 1) continue; const x = w.x[i] + (w.x[i + 1] - w.x[i]) * t, z = w.z[i] + (w.z[i + 1] - w.z[i]) * t, y = w.y[i] + (w.y[i + 1] - w.y[i]) * t - th, g = hAt(x, z); if (y - g < (w.box ? 2.6 : 1.7)) break; const nl = Math.hypot(w.nx[i], w.nz[i]) || 1, nx = w.nx[i] / nl, nz = w.nz[i] / nl;
      const twin = w.box ? !(w.pa !== undefined && x > 9225) : wd > 3.4, cc = w.box ? c2 - .9 : wd * .56, o = twin ? [-cc, cc] : [0], q = w.box ? .9 : .5, a = w.box ? c2 - 1 : q;
      if (!fixed && (twin ? o : [-a, 0, a]).some(v => { const X = x + nx * v, Z2 = z + nz * v; return near(X, Z2, 1).d < q + .7 || onRail(X, Z2) || deck(X, Z2, y - 1.6) > g + 1 })) continue;
      const W = (v, t2, h) => [x + nx * v + nz * t2, y + h, z + nz * v - nx * t2], TN = [nz, 0, -nx], NN = [nx, 0, nz], neg = v => v.map(c => -c), H = y - g + 1.2;
      const bx = (B, v0, v1, h0, h1, t0, t1, k) => { for (const [v, N] of [[v0, neg(NN)], [v1, NN]]) u4(B, W(v, t0, h0), W(v, t1, h0), W(v, t1, h1), W(v, t0, h1), N, k, .1, .1 + (t1 - t0) / 6, -h1 / 6, -h0 / 6); for (const [t2, N] of [[t0, neg(TN)], [t1, TN]]) u4(B, W(v0, t2, h0), W(v1, t2, h0), W(v1, t2, h1), W(v0, t2, h1), N, k, .1, .1 + (v1 - v0) / 6, -h1 / 6, -h0 / 6); u4(B, W(v0, t0, h1), W(v1, t0, h1), W(v1, t1, h1), W(v0, t1, h1), UP, k, .1, .3, .1, .3); u4(B, W(v0, t0, h0), W(v1, t0, h0), W(v1, t1, h0), W(v0, t1, h0), [0, -1, 0], k, .1, .3, .1, .3) };
      const foot = (v0, v1, t0, t1) => { const p = [W(v0, t0, 0), W(v1, t0, 0), W(v1, t1, 0), W(v0, t1, 0)], X = p.map(c => c[0]), Z2 = p.map(c => c[2]); cols.push({ yt: y, x: X, z: Z2, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z2), z1: Math.max(...Z2), t: 9 }) };
      const plat = (v0, v1, t0, t1, h) => { bx(K, v0, v1, h, h + .1, t0, t1, STEEL); for (const m of [.55, 1.05]) { bx(K, v0, v1, h + m, h + m + .05, t1 - .05, t1, STEEL); for (const v of [v0, v1 - .05]) bx(K, v, v + .05, h + m, h + m + .05, t0, t1, STEEL) } for (let j = 0; j <= 4; j++) { const v = v0 + (v1 - v0 - .05) * j / 4; bx(K, v, v + .05, h, h + 1.1, t1 - .05, t1, STEEL) } };
      if (!w.box) { for (const v of o) { bx(K, v - q, v + q, -H, .05, -q, q, CON); foot(v - q, v + q, -q, q) } if (twin) bx(K, -wd * .8, wd * .8, -.8, .05, -.55, .55, CON) }
      else if (twin) { for (const v of o) { bx(K, v - q, v + q, -H, -.25, -q, q, CON); bx(K, v - .5, v + .5, -.25, .02, -.5, .5, CON2); foot(v - q, v + q, -q, q) } plat(-cc + q, cc - q, -.7, .7, -1.5) }
      else {
        const s = .85, h1 = Math.min(3, H * .5), h2 = h1 * .37, F = [[[-a, -H], [a, -H], [a, -h1], [-a, -h1]], [[-a, -h1], [a, -h1], [c2, -h2], [-c2, -h2]], [[-c2, -h2], [-.7, -h2], [-1.3, -.25], [-c2, -.25]], [[.7, -h2], [c2, -h2], [c2, -.25], [1.3, -.25]]];
        for (const f of F) for (const m of [-1, 1]) { const p = f.map(([v, h]) => W(v, s * m, h)), uv = f.map(([v, h]) => [v / 6, -h / 6]), N = m > 0 ? TN : neg(TN); K.tri(p[0], p[1], p[2], N, uv[0], uv[1], uv[2], CON); K.tri(p[0], p[2], p[3], N, uv[0], uv[2], uv[3], CON) }
        const O = [[-c2, -.25], [-c2, -h2], [-a, -h1], [-a, -H]], ed = (p, r2, N) => u4(K, W(p[0], -s, p[1]), W(p[0], s, p[1]), W(r2[0], s, r2[1]), W(r2[0], -s, r2[1]), N, CON, 0, .28, -p[1] / 6, -r2[1] / 6); for (const m of [1, -1]) for (let j = 0; j < 3; j++) { const p = O[j], r2 = O[j + 1]; ed([p[0] * m, p[1]], [r2[0] * m, r2[1]], [-nx * m, j === 1 ? -.7 : 0, -nz * m]) }
        for (const m of [-1, 1]) { ed([m * .7, -h2], [m * 1.3, -.25], [-nx * m, .5, -nz * m]); ed([m * 1.3, -.25], [m * c2, -.25], UP); bx(K, Math.min(m * 1.5, m * (c2 - .2)), Math.max(m * 1.5, m * (c2 - .2)), -.25, .02, -.5, .5, CON2) } ed([-.7, -h2], [.7, -h2], UP);
        plat(-c2 + .3, c2 - .3, s, s + 1, -h2 - .5); foot(-a, a, -s, s);
      } break;
    }
  }
}
// Zvodidlá po celej mape: hlavná cesta podľa Street View (6/2026), ostatné podľa OpenStreetMap a násypov. M.zv = [druh, x, z, x, z…] v decimetroch; 0 oceľové, 1 betónové
const ZVB = new Map(), ZVP = new Map(), zvBlizko = (x, z, r) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const p of ZVP.get(((x / 8 | 0) + a) * 65536 + (z / 8 | 0) + b) || []) if (Math.hypot(p[0] - x, p[1] - z) < r) return true; return false };
function zvPriprav() {
  for (const q of [...(M.zv || []), ...(typeof STAV !== 'undefined' ? STAV.zvodidla : [])]) { const P = []; for (let i = 1; i < q.length - 2; i += 2) { const x0 = q[i] / 10, z0 = q[i + 1] / 10, dx = q[i + 2] / 10 - x0, dz = q[i + 3] / 10 - z0, n = Math.max(1, Math.round(Math.hypot(dx, dz) / 4)); for (let k = i > 1 ? 1 : 0; k <= n; k++) P.push([x0 + dx * k / n, z0 + dz * k / n]) }
    P.t = q[0]; P.forEach((p, i) => { const k = (p[0] / 8 | 0) * 65536 + (p[1] / 8 | 0); let e = ZVP.get(k); if (!e) ZVP.set(k, e = []); e.push(p); if (i) { const c = P[i - 1], g = key(Math.floor((p[0] + c[0]) / 2 / CH), Math.floor((p[1] + c[1]) / 2 / CH)); let h = ZVB.get(g); if (!h) ZVB.set(g, h = []); h.push([P, i]) } }) }
}
// výška, smer k ceste a či je bod voľný; počíta sa až pri stavbe kúska mapy
function zvBod(P, i) {
  const p = P[i]; if (p.length > 2) return p; const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, [x, z] = p, A = near(x + nx * 1.2, z + nz * 1.2, 1).d, B = near(x - nx * 1.2, z - nz * 1.2, 1).d, s = A <= B ? 1 : -1;
  p.push(hAt(x, z), nx, nz, s, near(x, z, 1).d > .1 && !onPad(x, z, .6) && !onRail(x, z), near(x - nx * s * 2.6, z - nz * s * 2.6, 1).d < .6); return p;
}
function* zvStavaj(I, J, ch, ox, oz, add) {
  const L = ZVB.get(key(I, J)); if (!L) return; const D = new Buf(); let q = 0;
  const volne = (P, i) => { if (i < 1 || i >= P.length) return false; const a = zvBod(P, i - 1), b = zvBod(P, i); if (!a[6] || !b[6]) return false; const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; return near(x, z, 1).d > .1 };
  const most = p => { const h = near(p[0], p[1]); return !!h.w && h.w.br && h.d < 1.6 };
  for (const [P, i] of L) {
    if (++q % 60 === 0) yield; if (!volne(P, i)) continue; const a = zvBod(P, i - 1), b = zvBod(P, i), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (ch.cols.some(o => o.zv === undefined && mx > o.x0 - .5 && mx < o.x1 + .5 && mz > o.z0 - .5 && mz < o.z1 + .5)) continue;
    let ka = 0, kb = 0; if (!volne(P, i - 1)) ka = most(a) ? 0 : 1; if (!volne(P, i + 1)) kb = most(b) ? 0 : 1;
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, s = a[5] === b[5] ? a[5] : near(mx - uz * 1.2, mz + ux * 1.2, 1).d <= near(mx + uz * 1.2, mz - ux * 1.2, 1).d ? 1 : -1, n = [-uz * s, ux * s];
    if (P.t) {
      const R = [[.3, -.3], [.3, .09], [.13, .33], [.09, ka || kb ? 1 : 1]], pt = (p, o, h, k) => [p[0] - uz * o, p[2] + (k && h > .3 ? .3 : h), p[1] + ux * o];
      for (const m of [1, -1]) for (let j = 0; j < 3; j++) { const [o0, h0] = R[j], [o1, h1] = R[j + 1], N = [-uz * m, j === 1 ? .6 : .1, ux * m], A = pt(a, o0 * m, h0, ka), B = pt(b, o0 * m, h0, kb), C = pt(b, o1 * m, h1, kb), E = pt(a, o1 * m, h1, ka); D.tri(A, B, C, N, QN, QN, QN, CON); D.tri(A, C, E, N, QN, QN, QN, CON) }
      { const A = pt(a, .09, 1, ka), B = pt(b, .09, 1, kb), C = pt(b, -.09, 1, kb), E = pt(a, -.09, 1, ka); D.tri(A, B, C, UP, QN, QN, QN, CON); D.tri(A, C, E, UP, QN, QN, QN, CON) }
      for (const [k, p] of [[ka, a], [kb, b]]) if (k) { const A = pt(p, .3, 0), B = pt(p, -.3, 0), C = pt(p, -.09, .3), E = pt(p, .09, .3); for (const m of [1, -1]) { const N = [ux * m, 0, uz * m]; D.tri(A, B, C, N, QN, QN, QN, CON); D.tri(A, C, E, N, QN, QN, QN, CON) } }
    } else {
      const Y = (p, k) => [p[0], p[2] - k * .62, p[1]], A = Y(a, ka), B = Y(b, kb); zvodidlo(D, A, B, n, !kb);
      if (a[7] && b[7]) { const o = .17, m = p => [p[0] - n[0] * o, p[1], p[2] - n[1] * o]; zvodidlo(D, m(A), m(B), [-n[0], -n[1]], 0) }
    }
    const h = P.t ? .2 : .09, X = [a[0] - n[0] * h, b[0] - n[0] * h, b[0] + n[0] * h, a[0] + n[0] * h], Z = [a[1] - n[1] * h, b[1] - n[1] * h, b[1] + n[1] * h, a[1] + n[1] * h]; ch.cols.push({ zv: 1, x: X, z: Z, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), t: 9, yt: Math.max(a[2], b[2]) + 1.3 });
  }
  if (D.p.length) add(D.mesh(mats.prop, ox, oz), 1);
}
// Zvodidlá pokračujúce za mostom, protihlukové steny pri 64b a rampy pre chodcov pri nadjazde Kamenná
function nabehy() {
  const D = new Buf(), F = (a, b, c, d, N, k) => { for (const m of [1, -1]) { const n = N.map(v => v * m); D.tri(a, b, c, n, QN, QN, QN, k); D.tri(a, c, d, n, QN, QN, QN, k) } }, tuhe = (a, b, nx, nz, h) => { const X = [a[0] - nx * h, b[0] - nx * h, b[0] + nx * h, a[0] + nx * h], Z2 = [a[2] - nz * h, b[2] - nz * h, b[2] + nz * h, a[2] + nz * h]; solids.push({ x: X, z: Z2, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z2), z1: Math.max(...Z2), t: 9 }) };
  // body po ceste nadväzujúcej na koniec mosta
  const dalej = (w, e, L) => { const n = w.x.length - 1, j = e ? n : 0, p = e ? n - 1 : 1; let dx = w.x[j] - w.x[p], dz = w.z[j] - w.z[p], l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; let x = w.x[j], z = w.z[j], hw = w.w / 2, rest = L, cur = w; const out = [[x, z, dx, dz, hw]];
    for (let g = 0; g < 12 && rest > 0; g++) { const a = nodes.get(Math.round(x / M.u) * 65536 + Math.round(z / M.u)) || []; let bw = null, bi = 0, bs = 1, bd = .8; for (let k = 0; k < a.length; k += 2) { const o = ways[a[k]], i = a[k + 1]; if (o === cur || o === w || o.br || o.b === 4) continue; for (const st of [1, -1]) { const q = i + st; if (q < 0 || q >= o.x.length) continue; const ux = o.x[q] - o.x[i], uz = o.z[q] - o.z[i], ul = Math.hypot(ux, uz) || 1, c = (ux * dx + uz * dz) / ul; if (c > bd) { bd = c; bw = o; bi = i; bs = st } } } if (!bw) break; cur = bw; hw = bw.w / 2;
      for (let i = bi; rest > 0 && i + bs >= 0 && i + bs < bw.x.length; i += bs) { const ux = bw.x[i + bs] - bw.x[i], uz = bw.z[i + bs] - bw.z[i], ul = Math.hypot(ux, uz) || 1, m = Math.max(1, Math.round(ul / 3)); dx = ux / ul; dz = uz / ul; for (let k = 1; k <= m && rest > 0; k++) { out.push([bw.x[i] + ux * k / m, bw.z[i] + uz * k / m, dx, dz, hw]); rest -= ul / m } x = bw.x[i + bs]; z = bw.z[i + bs] } } return out };
  for (const w of ways) { if (!w.br || !w.gr || RON(w.x[0], w.z[0])) continue;
    for (const e of [0, 1]) { const P = dalej(w, e, 18), W2 = w.st && dalej(w, e, 150);
      for (const s of [-1, 1]) { const Y = w.sd[((e ? s : -s) + 1) / 2][0]; let pr = null; const pz = P[Math.min(3, P.length - 1)], uz = P.length > 1 && zvBlizko(pz[0] - pz[3] * s * (pz[4] + .35), pz[1] + pz[2] * s * (pz[4] + .35), 4.4);
        for (let k = 0; k < P.length && !uz; k++) { const [x, z, dx, dz, hw] = P[k], nx = -dz * s, nz = dx * s, X = x + nx * (hw + .35), Z2 = z + nz * (hw + .35); if (k && near(X, Z2, 1).d < .15) break; const y = k ? hAt(X, Z2) : w.y[e ? w.x.length - 1 : 0] + .34, c = [X, y - (k > P.length - 3 ? (k - P.length + 3) * .36 : 0), Z2]; if (pr) { zvodidlo(D, pr, c, [-nx, -nz], k % 2 === 0); tuhe(pr, c, nx, nz, .08) } pr = c }
        if (W2 && Y === 'sklo') { pr = null; for (let k = 0; k < W2.length; k++) { const [x, z, dx, dz, hw] = W2[k], nx = -dz * s, nz = dx * s, X = x + nx * (hw + 2.6), Z2 = z + nz * (hw + 2.6); if (near(X, Z2, 1).d < .6 || onRail(X, Z2)) { pr = null; continue } const y = Math.max(hAt(X, Z2), k ? -99 : w.y[0] - 1), c = [X, y, Z2], up = (p, h) => [p[0], p[1] + h, p[2]]; if (pr) { let h = -.6; for (const [t, q] of [[1.7, '#8f979b'], [2.15, '#4b5154'], [2.95, '#e2902f'], [3.5, '#8f979b']]) { F(up(pr, h), up(c, h), up(c, t), up(pr, t), [nx, 0, nz], kol(q)); h = t } tuhe(pr, c, nx, nz, .12) } nosnik(D, up(c, -.6), up(c, 3.65), .1, kol('#c3cacd')); pr = c } } } }
    }
  const kam = ways.find(w => w.ram); if (kam) for (const [cx, cz] of [[9665.6, 3372], [9699, 3366]]) {
    let bd = 1e9, by = 0, bx = 0, bz = 0; for (let i = 0; i < kam.x.length - 1; i++) { const dx = kam.x[i + 1] - kam.x[i], dz = kam.z[i + 1] - kam.z[i], n = Math.ceil(Math.hypot(dx, dz) / .5); for (let k = 0; k <= n; k++) { const x = kam.x[i] + dx * k / n, z = kam.z[i] + dz * k / n, d = Math.abs(x - cx) + Math.abs(z - cz) * .02; if (d < bd) { bd = d; bx = x; bz = z; by = kam.y[i] + (kam.y[i + 1] - kam.y[i]) * k / n } } }
    const U = [.078, -.997], V = [.997, .078], z0 = bz + kam.w / 2 + kam.ex + .6, L = 25, ox = cx, oz = z0 + L / 2 + 1.4, W = (u, v, y) => [ox + U[0] * u + V[0] * v, y, oz + U[1] * u + V[1] * v], g = Math.min(...[-1, 1].map(m => hAt(...[0, 2].map(q => W(L / 2 * m, 0, 0)[q])))), H = by + .34 - g, SED = kol('#a7aaa6'), RUZ = kol('#b98279'), ZEL = kol('#6f9a8d');
    const doska = (u0, y0, u1, y1, v0, v1) => { F(W(u0, v0, y0), W(u1, v0, y1), W(u1, v1, y1), W(u0, v1, y0), UP, RUZ); F(W(u0, v0, y0 - .28), W(u1, v0, y1 - .28), W(u1, v1, y1 - .28), W(u0, v1, y0 - .28), [0, -1, 0], SED); for (const v of [v0, v1]) F(W(u0, v, y0 - .3), W(u1, v, y1 - .3), W(u1, v, y1 + .12), W(u0, v, y0 + .12), [V[0], 0, V[1]], SED) }, zab = (u0, y0, u1, y1, v) => { for (const h of [.35, .6, .85, 1.1]) nosnik(D, W(u0, v, y0 + h), W(u1, v, y1 + h), h > 1 ? .035 : .02, ZEL); const n = Math.max(1, Math.round(Math.abs(u1 - u0) / 1.6)); for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n, y = y0 + (y1 - y0) * k / n; nosnik(D, W(u, v, y), W(u, v, y + 1.1), .03, ZEL) } };
    const N = 4, a = L / 2 - 2; for (let j = 0; j < N; j++) { const y0 = g + .05 + H * j / N, y1 = g + .05 + H * (j + 1) / N, m = j % 2 ? 1 : -1, v = j % 2 ? 1.35 : -1.35, u0 = -a * -m, u1 = a * -m; doska(u0, y0, u1, y1, v - 1.1, v + 1.1); zab(u0, y0, u1, y1, v - 1.05); zab(u0, y0, u1, y1, v + 1.05); if (j < N - 1) { const q = Math.sign(u1); doska(u1, y1, u1 + q * 2, y1, -2.45, 2.45); zab(u1, y1, u1 + q * 2, y1, -2.4); zab(u1, y1, u1 + q * 2, y1, 2.4); } }
    const yt = g + .05 + H, ue = -a * 1; doska(a, yt, L / 2 + 1.4 + .9, yt, -.2, 2.45); zab(a, yt, L / 2 + 1.4, yt, -.15); zab(a, yt, L / 2 + 1.4, yt, 2.4);
    for (const u of [-a, 0, a]) for (const v of [-2.75, 2.75]) { const h = H + 1.5, p = (du, dv, y) => W(u + du, v + dv, y); for (const [x0, w0, x1, w1, N2] of [[-.45, -.25, .45, -.25, [-V[0], 0, -V[1]]], [.45, .25, -.45, .25, [V[0], 0, V[1]]], [.45, -.25, .45, .25, [U[0], 0, U[1]]], [-.45, .25, -.45, -.25, [-U[0], 0, -U[1]]]]) F(p(x0, w0, g - .5), p(x1, w1, g - .5), p(x1, w1, g + h), p(x0, w0, g + h), N2, SED); F(p(-.45, -.25, g + h), p(.45, -.25, g + h), p(.45, .25, g + h), p(-.45, .25, g + h), UP, SED) }
    const c = [W(-L / 2, -2.9, 0), W(L / 2, -2.9, 0), W(L / 2, 2.9, 0), W(-L / 2, 2.9, 0)], X = c.map(p => p[0]), Z2 = c.map(p => p[2]); solids.push({ x: X, z: Z2, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z2), z1: Math.max(...Z2), t: 9 });
  }
  const m = D.mesh(mats.prop, 9000, 6000); if (m) { m.castShadow = m.receiveShadow = true; scene.add(m) }
}
// Lávka s reklamnými tabuľami pred nadjazdom v Bytčici (texty sú vymyslené)
function lavka() {
  const w = ways.find(q => q.lav); if (!w) return; const R2 = [['#f4f4f0', '#1c4f9c', 'PNEUSERVIS'], ['#d8262c', '#fff', 'STAVEBNINY'], ['#fff', '#d8262c', 'AUTODIELY'], ['#1b6f3a', '#fff', 'ZÁHRADNÉ CENTRUM'], ['#f0c419', '#222', 'POŽIČOVŇA NÁRADIA'], ['#fff', '#222', 'OKNÁ A DVERE'], ['#23406e', '#fff', 'KÚPEĽNE'], ['#f4f4f0', '#1b6f3a', 'KVETY'], ['#e8791e', '#fff', 'NÁBYTOK'], ['#fff', '#1c4f9c', 'OPTIKA'], ['#2b2b2d', '#f0c419', 'AUTOUMYVÁREŇ'], ['#f4f4f0', '#a3202a', 'REŠTAURÁCIA']];
  const n = R2.length, map = tex(4096, 96, (g, W, H) => { const p = W / n; R2.forEach(([b, f, t], k) => { g.fillStyle = b; g.fillRect(k * p, 0, p, H); g.fillStyle = '#00000055'; g.fillRect(k * p, 0, 3, H); g.fillStyle = f; g.font = '700 50px Overpass,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, k * p + p / 2, H / 2 + 4, p - 30) }) }); map.wrapS = T.RepeatWrapping;
  const L = w.l[w.l.length - 1], pos = [], uv = [], nor = []; for (const s of [-1, 1]) for (let i = 0; i < w.x.length - 1; i++) { const c = (j, h) => { const o = s * (w.w / 2 + (w.ex || 0) + .31); return [w.x[j] + w.nx[j] * o, w.y[j] + h, w.z[j] + w.nz[j] * o] }, a = c(i, .32), b = c(i + 1, .32), d = c(i + 1, 1.78), e = c(i, 1.78), ua = w.l[i] / L, ub = w.l[i + 1] / L, U = v => s > 0 ? v : 1 - v, T4 = s > 0 ? [[a, ua, 0], [d, ub, 1], [b, ub, 0], [a, ua, 0], [e, ua, 1], [d, ub, 1]] : [[a, ua, 0], [b, ub, 0], [d, ub, 1], [a, ua, 0], [d, ub, 1], [e, ua, 1]]; for (const [p, u, v] of T4) { pos.push(...p); uv.push(U(u), v); nor.push(w.nx[i] * s, 0, w.nz[i] * s) } }
  const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); ge.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); const m = new T.Mesh(ge, new T.MeshStandardMaterial({ map, roughness: .6, side: T.DoubleSide })); scene.add(m);
}
// Presklená lávka pre chodcov medzi hotelom Aphrodite a Aphrodite Palace v Rajeckých Tepliciach (podľa Street View 6/2026)
function kupele() {
  const D = new Buf(), P = [[6019.5, 11786.8], [6044.6, 11782], [6063.2, 11788.3], [6070.6, 11812.5]], g0 = hAt(6050, 11781), yb = g0 + 5.6, HW = 1.45, n = P.length;
  const F = (a, b, c, d, N, k) => { for (const m of [1, -1]) { const q = N.map(v => v * m); D.tri(a, b, c, q, QN, QN, QN, k); D.tri(a, c, d, q, QN, QN, QN, k) } };
  const HN = kol('#74402c'), TR = kol('#33211a'), DR = kol('#a8683a'), SK = kol('#a9ccd4'), SK2 = kol('#86b3bf'), TY = kol('#2b8a90'), ST = kol('#4b4c50'), BI = kol('#ebe8df');
  const dir = i => { const x = P[i + 1][0] - P[i][0], z = P[i + 1][1] - P[i][1], l = Math.hypot(x, z); return [x / l, z / l, l] }, O = P.map((p, i) => { const a = dir(Math.max(0, i - 1)), b = dir(Math.min(n - 2, i)); let x = -(a[1] + b[1]), z = a[0] + b[0]; const l = Math.hypot(x, z); x /= l; z /= l; const k = 1 / (x * -b[1] + z * b[0]); return [x * k, z * k] });
  for (let i = 0; i < n - 1; i++) { const [dx, dz, l] = dir(i), M2 = Math.max(2, Math.round(l / 1.9)), at2 = (t, s, h, w = HW) => { const ox = O[i][0] + (O[i + 1][0] - O[i][0]) * t, oz = O[i][1] + (O[i + 1][1] - O[i][1]) * t; return [P[i][0] + (P[i + 1][0] - P[i][0]) * t + ox * s * w, yb + h, P[i][1] + (P[i + 1][1] - P[i][1]) * t + oz * s * w] };
    F(at2(0, -1, 0), at2(1, -1, 0), at2(1, 1, 0), at2(0, 1, 0), [0, -1, 0], DR); for (let k = 1; k < M2 * 3; k++) nosnik(D, at2(k / M2 / 3, -.98, -.02), at2(k / M2 / 3, .98, -.02), .025, HN);
    for (const s of [-1, 1]) { const N = [-dz * s, 0, dx * s];
      F(at2(0, s, 0), at2(1, s, 0), at2(1, s, 1.78), at2(0, s, 1.78), N, HN);
      for (const [h, r] of [[.08, .1], [1.72, .1]]) nosnik(D, at2(0, s, h, HW + .06), at2(1, s, h, HW + .06), r, TR);
      for (let k = 0; k < M2; k++) { const a = k / M2, b = (k + 1) / M2; nosnik(D, at2(a, s, .08, HW + .05), at2(a, s, 1.72, HW + .05), .06, TR); nosnik(D, at2(a, s, .1, HW + .04), at2(b, s, 1.7, HW + .04), .045, TR); nosnik(D, at2(b, s, .1, HW + .04), at2(a, s, 1.7, HW + .04), .045, TR);
        for (const q of [0, .5]) { const u = a + (b - a) * q, v = u + (b - a) * .5; F(at2(u, s, 1.82), at2(v, s, 1.82), at2(v, s, 2.62, HW - .06), at2(u, s, 2.62, HW - .06), N, k % 3 ? SK : SK2); F(at2(u, s, 2.62, HW - .06), at2(v, s, 2.62, HW - .06), at2(v, s, 3.1, HW - .4), at2(u, s, 3.1, HW - .4), [N[0] * .8, .6, N[2] * .8], SK); nosnik(D, at2(u, s, 1.8), at2(u, s, 2.62, HW - .05), .03, TY); nosnik(D, at2(u, s, 2.62, HW - .05), at2(u, s, 3.1, HW - .39), .03, TY) } }
      for (const [h, w] of [[1.84, HW], [2.62, HW - .05], [3.1, HW - .39]]) nosnik(D, at2(0, s, h, w), at2(1, s, h, w), .04, TY);
      F(at2(0, s, 3.1, HW - .3), at2(1, s, 3.1, HW - .3), at2(1, 0, 3.42), at2(0, 0, 3.42), [N[0] * .3, .95, N[2] * .3], ST) } }
  const tuhy = (x, z, r) => solids.push({ x: [x - r, x + r, x + r, x - r], z: [z - r, z - r, z + r, z + r], x0: x - r, x1: x + r, z0: z - r, z1: z + r, t: 9 });
  // biele okrúhle stĺpy s tyrkysovými vzperami
  const [ax, az] = dir(0), [cx, cz] = dir(2); for (const [x, z, ux, uz] of [[P[1][0] - ax * 8.6, P[1][1] - az * 8.6, ax, az], [P[1][0] - ax * 19, P[1][1] - az * 19, ax, az], [P[2][0] + cx * .3, P[2][1] + cz * .3, cx, cz], [P[2][0] + cx * 3, P[2][1] + cz * 3, cx, cz]]) { const g = hAt(x, z) - .4, q = 14; for (let k = 0; k < q; k++) { const a = k / q * 6.2832, b = (k + 1) / q * 6.2832, A = [x + Math.cos(a) * .34, 0, z + Math.sin(a) * .34], B2 = [x + Math.cos(b) * .34, 0, z + Math.sin(b) * .34], h = yb - .75; const na = [Math.cos(a), 0, Math.sin(a)]; D.tri([A[0], g, A[2]], [B2[0], g, B2[2]], [B2[0], h, B2[2]], na, QN, QN, QN, BI); D.tri([A[0], g, A[2]], [B2[0], h, B2[2]], [A[0], h, A[2]], na, QN, QN, QN, BI); D.tri([A[0], g, A[2]], [B2[0], h, B2[2]], [B2[0], g, B2[2]], na, QN, QN, QN, BI); D.tri([A[0], g, A[2]], [A[0], h, A[2]], [B2[0], h, B2[2]], na, QN, QN, QN, BI) } for (const s of [-1, 1]) for (const m of [-1, 1]) nosnik(D, [x, yb - .85, z], [x - uz * s * 1.2 + ux * m * .7, yb - .02, z + ux * s * 1.2 + uz * m * .7], .05, TY); tuhy(x, z, .3) }
  // priehradová veža pri chodníku
  const [bx2, bz2] = dir(1), X0 = P[1][0] + bx2 * 3.6, Z0 = P[1][1] + bz2 * 3.6, W2 = (u, v, y) => [X0 + bx2 * u - bz2 * v, y, Z0 + bz2 * u + bx2 * v], g = hAt(X0, Z0), T0 = yb + 4.5;
  for (const s of [-1, 1]) { const v0 = s * 1.68, v1 = s * 2.55, C4 = [[-.5, v0], [.5, v0], [.5, v1], [-.5, v1]], st = 1.12, m = Math.round((T0 - g) / st); for (const [u, v] of C4) nosnik(D, W2(u, v, g - .3), W2(u, v, T0), .06, TY); for (let k = 0; k < m; k++) { const y0 = g + (T0 - g) * k / m, y1 = g + (T0 - g) * (k + 1) / m; for (let e = 0; e < 4; e++) { const a = C4[e], b = C4[(e + 1) % 4]; nosnik(D, W2(a[0], a[1], y1), W2(b[0], b[1], y1), .035, TY); nosnik(D, W2(...(k % 2 ? a : b), y0), W2(...(k % 2 ? b : a), y1), .035, TY) } } tuhy(...[0, 2].map(q => W2(0, s * 2.1, 0)[q]), .5); F(W2(-.8, s * 1.3, g + .12), W2(.8, s * 1.3, g + .12), W2(.8, s * 2.9, g + .12), W2(-.8, s * 2.9, g + .12), UP, kol('#b5b2aa')) }
  for (const u of [-.5, .5]) { nosnik(D, W2(u, -1.68, T0), W2(u, 0, T0 + .55), .06, TY); nosnik(D, W2(u, 1.68, T0), W2(u, 0, T0 + .55), .06, TY); nosnik(D, W2(u, -2.55, T0), W2(u, -1.2, T0 + .16), .05, TY); nosnik(D, W2(u, 2.55, T0), W2(u, 1.2, T0 + .16), .05, TY); nosnik(D, W2(u, -1.68, T0), W2(u, 1.68, T0), .04, TY) } nosnik(D, W2(-.5, 0, T0 + .55), W2(.5, 0, T0 + .55), .05, TY);
  const m = D.mesh(mats.prop, 6000, 11800); m.castShadow = m.receiveShadow = true; scene.add(m);
  // nápis z oboch strán, šípka ukazuje k hotelu
  const LN = dir(1)[2] - 4.6, ob = s => { const map = tex(2048, 232, (c, w, h) => { c.clearRect(0, 0, w, h); c.textBaseline = 'middle'; c.textAlign = 'left'; c.lineJoin = 'round'; const w0 = [['HOTEL', 66], ['APHRODITE', 138], ['KÚPELE', 88], ['•', 70], ['SPA', 88], ['•', 70], ['BAD', 88]], f = z => c.font = `800 ${z}px Overpass,Arial,sans-serif`; let tot = 0; const q = w0.map(([t, z]) => { f(z); const v = c.measureText(t).width; tot += v; return v }), gp = (w - 260 - tot) / (w0.length - 1), x0 = s > 0 ? 250 : 20; let x = x0; const pis = (t, X) => { c.strokeStyle = '#2a1711'; c.lineWidth = 16; c.strokeText(t, X, h / 2 + 8); c.fillStyle = '#f0cf45'; c.fillText(t, X, h / 2 + 8) }; w0.forEach(([t, z], k) => { f(z); pis(t, x); x += q[k] + gp }); const X = s > 0 ? 110 : w - 110, e = s > 0 ? -1 : 1; c.beginPath(); for (const [a, b] of [[-70, -22], [10, -22], [10, -56], [80, 0], [10, 56], [10, 22], [-70, 22], [-50, 0]]) c.lineTo(X + a * e, h / 2 + b); c.closePath(); c.strokeStyle = '#2a1711'; c.lineWidth = 12; c.stroke(); c.fillStyle = '#f0cf45'; c.fill() });
    const mt = new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0, transparent: true, depthWrite: false, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }); signs.push([mt, .5]); const q = new T.Mesh(new T.PlaneGeometry(LN, 1.52), mt), u = 4.4 + LN / 2, o = (HW + .13) * s; q.position.set(P[1][0] + bx2 * u - bz2 * o, yb + .9, P[1][1] + bz2 * u + bx2 * o); q.rotation.y = Math.atan2(-bz2 * s, bx2 * s); scene.add(q) }; ob(1); ob(-1);
}
// Portál nad D1 pred odbočkou na Žilinu a Prievidzu
function portal() {
  const w = ways.find(q => q.br && q.b === 0 && q.pa !== undefined && !(q.n > 2) && q.pa > 0 && q.pa < q.l[q.l.length - 1]); if (!w) return; const d = w.pa - 2; let i = 0; while (i < w.x.length - 2 && w.l[i + 1] < d) i++; const t = (d - w.l[i]) / (w.l[i + 1] - w.l[i]), tx = w.x[i + 1] - w.x[i], tz = w.z[i + 1] - w.z[i], g = new T.Group(), box = (a, b, c) => new T.BoxGeometry(a, b, c), P = [], E = w.w / 2 + w.ex + .5;
  g.position.set(w.x[i] + tx * t, w.y[i] + (w.y[i + 1] - w.y[i]) * t, w.z[i] + tz * t); g.rotation.y = Math.atan2(-tx, -tz);
  const S1 = '#a4acb1', put = (a, b, c, x, y, z, k = S1) => P.push([box(a, b, c), k, at(x, y, z)]); for (const s of [-1, 1]) { put(.34, 10.6, .34, s * (E + .22), 3.4, 0); put(.7, .5, .5, s * (E + .05), -.4, 0) } for (const y of [6.6, 8.55]) put(E * 2 + .5, .22, .22, 0, y, 0); for (let k = -4; k <= 4; k++) put(.1, 1.8, .1, k * 1.4, 7.6, 0); put(8.4, 3.55, .1, -.1, 7.85, .22, '#8d9599'); put(2.2, .8, .1, 3, 10.05, .22, '#8d9599'); for (const s of [-1, 1]) put(1.1, 2.3, .3, s * 5.25, 7.6, .25, '#202325');
  const sg = (W, H, x, y, z, f, em) => { const map = tex(1024, Math.round(1024 * H / W), f), m = new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: em || 0, roughness: .55 }); if (!em) signs.push([m, .16]); const q = new T.Mesh(new T.PlaneGeometry(W, H), m); q.position.set(x, y, z); g.add(q) };
  const GR2 = '#054a2b';
  const txt = (c, v, s, x, y, k, al = 'center') => { c.fillStyle = k; c.font = `600 ${s}px Overpass,Arial,sans-serif`; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(v, x, y) }, sh = (c, v, x, y, k) => { c.fillStyle = '#fff'; c.fillRect(x - 32, y - 22, 64, 44); c.fillStyle = k; c.fillRect(x - 28, y - 18, 56, 36); txt(c, v, 32, x, y + 3, '#fff') }, arr = (c, x0, y0, x1, y1) => { const a = Math.atan2(y1 - y0, x1 - x0); c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 13; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.save(); c.translate(x1, y1); c.rotate(a); c.beginPath(); c.moveTo(34, 0); c.lineTo(-22, -27); c.lineTo(-22, 27); c.fill(); c.restore() };
  sg(8.4, 3.55, -.1, 7.85, .28, (c, W, H) => { c.fillStyle = GR2; c.fillRect(0, 0, W, H); c.strokeStyle = '#fff'; c.lineWidth = 6; c.strokeRect(6, 6, W - 12, H - 12); c.fillStyle = '#fff'; c.fillRect(W * .5 - 5, 6, 10, H - 12); sh(c, 'D1', 58, 52, '#c4122f'); sh(c, 'D1', 440, 52, '#c4122f'); sh(c, '64b', 955, 52, '#1f4fa0'); arr(c, 58, 395, 58, 140); arr(c, 440, 395, 440, 140); arr(c, 880, 395, 955, 140); ['Prešov', 'Martin', 'Vrútky'].forEach((v, k) => txt(c, v, 62, 250, 185 + k * 68, '#fff')); txt(c, 'Žilina', 62, 545, 250, '#fff', 'left') });
  sg(2.2, .8, 3, 10.05, .28, (c, W, H) => { c.fillStyle = GR2; c.fillRect(0, 0, W, H); c.strokeStyle = '#fff'; c.lineWidth = 16; c.strokeRect(16, 16, W - 32, H - 32); txt(c, 'Prievidza', 220, W / 2, H / 2 + 14, '#fff') });
  for (const s of [-1, 1]) sg(1, 1, s * 5.25, 7.75, .41, (c, W) => { c.fillStyle = '#101214'; c.fillRect(0, 0, W, W); c.strokeStyle = '#ff3a2a'; c.lineWidth = 90; c.beginPath(); c.arc(W / 2, W / 2, W * .4, 0, 7); c.stroke(); txt(c, '100', 400, W / 2, W / 2 + 30, '#ffffff') }, .8);
  const m = new T.Mesh(merge(P), mats.prop); m.castShadow = true; g.add(m); scene.add(g);
}
const VRB = [...MST.filter(b => b[2].v).map(([x, z, o]) => [x, z, o.v[2] || 27, o.v[0]]), [9282, 6306, 13, 22], [9237, 6286, 10, 14], [9247, 6266, 15, 26], [9226, 6258, 13, 20], [9252, 6246, 13, 18], [9296, 6282, 12, 16], [9312, 6262, 12, 14], [9300, 6318, 11, 12]];
const HUST = [...MST.filter(b => b[2].v).map(([x, z, o]) => [x, z, (o.v[2] || 27) * .6, o.v[1]]), [9203, 6352, 13, 34], [9190, 6368, 12, 22], [9252, 6352, 8, 14], [9268, 6362, 12, 24], [9222, 6322, 5, 5], [9150, 6262, 22, 36], [9172, 6290, 16, 22]];
const onRail = (x, z) => { const L2 = sof[(z / FP | 0) * fw + (x / FP | 0)] || []; for (const id of L2) { const s = seg[id]; if (!s.rail) continue; const dx = s.x1 - s.x0, dz = s.z1 - s.z0, t = Math.max(0, Math.min(1, ((x - s.x0) * dx + (z - s.z0) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - s.x0 - dx * t, z - s.z0 - dz * t) < 2.9) return true } return false };const PLAS = ['#f2ead8', '#e9d9b4', '#f4f2ec', '#dfc9a0', '#d8dcd4', '#e8c9a9', '#c9d3c4', '#efe0c4', '#d9b79a', '#f7f3e6'].map(c => new T.Color(c)), ROOF = ['#8c3b2a', '#7a3527', '#9c4a33', '#5a4038', '#4a4c52', '#83402f', '#6b3a2e'].map(c => new T.Color(c));
const PANE = ['#e8e4da', '#e3c79c', '#c8d6d9', '#dfb7a0', '#d5dcb8'].map(c => new T.Color(c)), HALL = ['#cfd4d6', '#b9c4cc', '#d8d4c8', '#a9b7bf'].map(c => new T.Color(c)), FLAT = new T.Color('#6f6d6a'), DOOR = ['#5a3c26', '#3d2a1e', '#2f4a3a', '#6b4a30', '#3a4652'].map(c => new T.Color(c)), FCOL = ['#8a5f3c', '#6d4a30', '#a98a62', '#e9e6dc', '#4f6b52'].map(c => new T.Color(c)), tmp = new T.Color();

// ---------- podrobnosti domov pri hlavnej ceste ----------
const MC = new Set(), nearMain = (x, z) => { if (!MC.size) for (let d = 0, e = M.rl[M.rl.length - 1]; d < e; d += 15) { const p = M.pt(d); for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) MC.add(key((p[0] / 45 | 0) + a, (p[1] / 45 | 0) + c)) } return MC.has(key(x / 45 | 0, z / 45 | 0)) };
const CC = a => a.map(c => new T.Color(c)), TRIM = CC(['#fbfaf6', '#fbfaf6', '#b98a5e', '#8a5f3c', '#d8b98a', '#c9cdd0', '#a8583f']), GUT = CC(['#7a4a38', '#e8e6e0', '#6f7478', '#55423a']), BALK = CC(['#8a5a34', '#6d4428', '#e9e6dc', '#4f5a60', '#9c6b3e']), GAR = CC(['#e6e4dd', '#7a5236', '#8f979c', '#5b6a5e']), BPAN = CC(['#d98a5a', '#7fa3b8', '#e0c46a', '#8fb28a', '#c9cdd0', '#b5604a']), FLW = CC(['#d2263a', '#e65a8a', '#c81f2e', '#f2eef0', '#e8742c']), ACC = CC(['#2f5f8f', '#a8343a', '#5d6a72', '#2f7a5a', '#c98a2c']), [SILL, GLS, SLAB, LEAF, WHT, DRK, GATE] = CC(['#b9b3a6', '#2b3d4a', '#c9c5bb', '#3f6b32', '#f6f5f0', '#5c5a57', '#98a1a6']), U0 = [.5, .5], DN = [0, -1, 0];
// Kváder na stene: u pozdĺž steny, n von zo steny; tenký má len prednú plochu
function obx(D, F, u0, u1, y0, y1, n0, n1, k) {
  const P = (u, y, n) => [F.x + F.ux * u + F.nx * n, y, F.z + F.uz * u + F.nz * n], q = (a, b, c, d, m) => { D.tri(a, b, c, m, U0, U0, U0, k); D.tri(a, c, d, m, U0, U0, U0, k) };
  const a = P(u0, y0, n1), b = P(u1, y0, n1), c = P(u1, y1, n1), d = P(u0, y1, n1); q(a, b, c, d, [F.nx, 0, F.nz]); if (n1 - n0 < .055) return;
  const a2 = P(u0, y0, n0), b2 = P(u1, y0, n0), c2 = P(u1, y1, n0), d2 = P(u0, y1, n0); q(d, c, c2, d2, UP); q(a, b, b2, a2, DN); q(a, d, d2, a2, [-F.ux, 0, -F.uz]); q(b, c, c2, b2, [F.ux, 0, F.uz]);
}
// ---------- budovy podľa druhu ----------
// k: 0 dom, 1 panelák, 2 bytovka, 3 hala, 4 obchod, 5 kancelárie, 6 verejná budova, 7 kostol, 8 garáž, 9 kôlňa, 10 historický dom, 11 prístrešok, 12 skleník, 13 silá
const PALB = ['', '#f3efe4', '#ece2c8', '#e6d3a3', '#e3c27a', '#dcb98a', '#e4c0a0', '#cdb9a8', '#d8d6cf', '#c4c6c6', '#dfe3d2', '#c5d2b4', '#cfdbe0', '#b8c4c9', '#d9a37e', '#c98a6a', '#f6f5f1', '#d98a3c', '#3f6f9c', '#a8bf3a', '#b8262c', '#7e8a92', '#55606a', '#a8c0a8', '#e8d9c0', '#f0dfa8', '#d7c4d0', '#ad9c86', '#2f3438', '#e9b98c', '#bcae98', '#efe9dc'].map(c => c && new T.Color(c).multiplyScalar(.86));
const FAR = { 0: [16, 16, 16, 1, 1, 31, 2, 2, 24, 24, 3, 25, 4, 5, 6, 29, 14, 10, 11, 8, 8, 9, 7, 12, 30], 1: [16, 1, 8, 31, 2, 24, 25, 10, 12, 9], 2: [1, 2, 3, 24, 25, 6, 10, 12, 8, 16], 3: [8, 9, 13, 16, 24, 1, 27, 12], 4: [16, 8, 9, 1, 2, 13], 5: [8, 9, 16, 2, 13, 24, 6], 6: [2, 3, 1, 24, 25, 6, 16, 10], 7: [16, 1, 2, 31], 8: [8, 24, 30, 1, 9, 7], 9: [27, 30, 7, 9, 27, 21], 10: [31, 3, 6, 12, 10, 25, 26, 5, 16, 11, 29, 24, 2], 11: [8], 12: [12], 13: [8] };
const PRUH = CC(['#d98a5a', '#7fa3b8', '#e0b04a', '#8fb28a', '#c97b6a', '#9aa7ae', '#e2c79a', '#6f93a8', '#b98a9a', '#d9b25a']), DREVO = CC(['#6b4a30', '#7d5a3a', '#8a6844', '#5a4030']), KOV = CC(['#5f7f6e', '#3c4046', '#7a3a30', '#4d6a5e']), [ZLATA, CIFER, LUVR, TMA] = CC(['#d8b04a', '#f4f1e6', '#4a4038', '#25282b']), T0 = [.004, .004], T1 = [.005, .004], T2B = [.004, .005];
const hrs = (x, z) => rng(Math.imul(x * 10 | 0, 73856093) ^ Math.imul(z * 10 | 0, 19349663));
// Rozdelí pravouhlý pôdorys na najviac tri obdĺžniky (hlavná časť a krídla)
function casti(b) {
  const n = b.x.length, x0 = b.x[0], z0 = b.z[0]; let bl = 0, c = 1, s = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = b.x[j] - b.x[i], dz = b.z[j] - b.z[i], l = Math.hypot(dx, dz); if (l > bl) { bl = l; c = dx / l; s = dz / l } }
  const U = [], V = []; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9, A = 0; for (let i = 0; i < n; i++) { const X = b.x[i] - x0, Z = b.z[i] - z0, u = X * c + Z * s, v = -X * s + Z * c; U.push(u); V.push(v); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v) }
  let off = 0, per = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, du = Math.abs(U[j] - U[i]), dv = Math.abs(V[j] - V[i]), l = Math.hypot(du, dv); per += l; A += U[i] * V[j] - U[j] * V[i]; if (l > .8 && Math.min(du, dv) / l > .2) off += l } A = Math.abs(A) / 2;
  const G = { c, s, x0, z0, A, box: [u0, u1, v0, v1], L: [], P: (u, v) => [x0 + u * c - v * s, z0 + u * s + v * c] }, whole = () => { G.L = [{ u0, u1, v0, v1 }]; G.ap = 1; return G };
  if (n === 4 && off < per * .3) return whole(); if (off > per * .16) return A > (u1 - u0) * (v1 - v0) * .8 && n < 12 ? whole() : G;
  const cl = a => { const q = [...a].sort((p, r) => p - r), o = []; let g = [q[0]]; for (let i = 1; i <= q.length; i++) if (i < q.length && q[i] - g[0] < .8) g.push(q[i]); else { o.push((g[0] + g[g.length - 1]) / 2); g = [q[i]] } return o }, C0 = cl(U), C1 = cl(V), a = C0.length - 1, d = C1.length - 1; if (a < 1 || d < 1) return whole(); if (a * d > 260) return G;
  const I = new Uint8Array(a * d), D = new Uint8Array(a * d); for (let i = 0; i < a; i++) for (let j = 0; j < d; j++) { const u = (C0[i] + C0[i + 1]) / 2, v = (C1[j] + C1[j + 1]) / 2; let k = false; for (let p = 0, q = n - 1; p < n; q = p++) if ((V[p] > v) !== (V[q] > v) && u < (U[q] - U[p]) * (v - V[p]) / (V[q] - V[p]) + U[p]) k = !k; I[i * d + j] = k ? 1 : 0 }
  for (let r = 0; r < 3; r++) {
    let be = 0, B2 = null; for (let i = 0; i < a; i++) { const ok = new Uint8Array(d).fill(1), sc = new Float32Array(d); for (let k = i; k < a; k++) { for (let j = 0; j < d; j++) { if (!I[k * d + j]) ok[j] = 0; if (!D[k * d + j]) sc[j] += (C0[k + 1] - C0[k]) * (C1[j + 1] - C1[j]) } for (let j = 0; j < d; j++) { if (!ok[j]) continue; let t = 0; for (let m = j; m < d && ok[m]; m++) { t += sc[m]; if (t > be + .01) { be = t; B2 = [i, k, j, m] } } } } }
    if (!B2 || r && be < 7) break; const [i, k, j, m] = B2, R = { u0: C0[i], u1: C0[k + 1], v0: C1[j], v1: C1[m + 1] }; if (r && Math.min(R.u1 - R.u0, R.v1 - R.v0) < 2) { for (let p = i; p <= k; p++) for (let q = j; q <= m; q++) D[p * d + q] = 1; continue } G.L.push(R); for (let p = i; p <= k; p++) for (let q = j; q <= m; q++) D[p * d + q] = 1;
  }
  return G;
}
function wallDet(D, E, F, b, l, c, fl, y0, top, X, i, o0) {
  const q = X.q, cw = l / Math.max(1, c), H = (top - y0) / Math.max(1, fl), k = b.k;
  if (k === 1 || k === 2) {      // panelák: atika, sokel, vchod a balkóny
    if (b.s === 0) obx(E, F, -.05, l + .05, top - .15, top + .5, -.3, .07, SLAB); obx(E, F, 0, l, y0, y0 + 1.15, 0, .05, DRK); if (l < 9 || c < 3) return; const every = 5, face = i === X.long || X.front === i;
    for (let m = 0; m < c; m++) { const t = (o0 + m) % 4, u = (m + .5) * cw; if (X.front === i && (c < 7 ? m === c >> 1 : m % every === 2)) { const g = hAt(F.x + F.ux * u, F.z + F.uz * u) + .1; obx(E, F, u - 1.3, u + 1.3, g, g + 2.5, 0, .09, WHT); obx(E, F, u - 1.12, u - .06, g + .1, g + 2.35, 0, .11, GLS); obx(E, F, u + .06, u + 1.12, g + .1, g + 2.35, 0, .11, GLS); obx(E, F, u - 1.9, u + 1.9, g + 2.62, g + 2.8, 0, 1.7, SLAB); continue } if (!face || t !== 2) continue;
      for (let f = 1; f < fl; f++) { const h = cw * .44, y = y0 + H * f + .1; obx(E, F, u - h, u + h, y - .14, y, 0, 1.15, SLAB); obx(E, F, u - h, u + h, y, y + 1, 1.07, 1.15, X.pan); for (const e of [-1, 1]) obx(E, F, u + e * h - .04, u + e * h + .04, y, y + 1, 0, 1.13, X.pan) } }
    return;
  }
  if (k === 3 || k === 8) {      // hala: farebný pás pod strechou a brány
    if (k === 3 && b.s === 0) obx(E, F, -.05, l + .05, top - .8, top + .25, -.25, .08, X.acc); if (k === 3) obx(E, F, 0, l, y0, y0 + 1, 0, .05, DRK); if ((i === X.front || i === X.long) && l > 12 && k === 3) for (let m = 0, n = Math.min(4, l / 12 | 0); m < n; m++) { const u = l * (m + .5) / n, g = hAt(F.x + F.ux * u, F.z + F.uz * u) + .05, h = Math.min(3.8, top - g - 1.2); if (h < 2.2) continue; obx(E, F, u - 1.95, u + 1.95, g, g + h + .16, 0, .07, DRK); for (let e = 0; e < 5; e++) obx(E, F, u - 1.8, u + 1.8, g + h * e / 5 + .02, g + h * (e + 1) / 5 - .02, 0, .1, GATE) }
    return;
  }
  if (k === 4 || k === 5) { if (b.s === 0) obx(E, F, -.05, l + .05, top - .5, top + .3, -.25, .1, k === 4 ? X.acc : SLAB); obx(E, F, 0, l, y0, y0 + .75, 0, .05, DRK); if (i === X.front && l > 7) { const g = hAt(F.x + F.ux * l / 2, F.z + F.uz * l / 2) + .05, w = Math.min(2.6, l * .3); obx(E, F, l / 2 - w, l / 2 + w, g + 2.68, g + 2.82, 0, 1.5, k === 4 ? X.acc : DRK); obx(E, F, l / 2 - 1.1, l / 2 - .04, g + .05, g + 2.5, 0, .1, GLS); obx(E, F, l / 2 + .04, l / 2 + 1.1, g + .05, g + 2.5, 0, .1, GLS); obx(E, F, l / 2 - 1.2, l / 2 + 1.2, g + 2.5, g + 2.6, 0, .12, WHT) } return }
  if (k === 6) { obx(E, F, 0, l, y0, y0 + 1, 0, .06, DRK); obx(E, F, -.05, l + .05, top - .28, top + (b.s ? 0 : .3), -.2, b.s ? .3 : .1, SLAB); if (i === X.front && l > 8) { const g = hAt(F.x + F.ux * l / 2, F.z + F.uz * l / 2) + .1; obx(E, F, l / 2 - 1.5, l / 2 + 1.5, g - .5, g + .02, 0, 1.6, SLAB); obx(E, F, l / 2 - 1.1, l / 2 + 1.1, g, g + 2.6, 0, .1, DRK); obx(E, F, l / 2 - .95, l / 2 - .05, g + .1, g + 2.45, 0, .13, GLS); obx(E, F, l / 2 + .05, l / 2 + .95, g + .1, g + 2.45, 0, .13, GLS); obx(E, F, l / 2 - 1.8, l / 2 + 1.8, g + 2.8, g + 2.98, 0, 1.9, X.acc) } return }
  if (k === 10) { const yg = X.yg; obx(E, F, -.02, l + .02, top - .42, top - .2, 0, .16, WHT); obx(E, F, -.05, l + .05, top - .2, top, 0, .34, X.tr2); obx(E, F, 0, l, yg - .1, yg + .12, 0, .13, WHT); if (l > 5) for (const u of [.18, l - .18]) obx(E, F, u - .16, u + .16, yg, top - .4, 0, .07, WHT); return }
  if (k !== 0 || !c) return;
  const gar = X.gar && (X.re ? i === X.front && c > 1 : fl > 1 && cw > 2.7 && c > 2) ? (X.gar = 0, X.re || q() < .5 ? 0 : c - 1) : -1, bal = i === (X.re ? X.front : X.long) && X.bal && fl > 1 && c > (X.re ? 1 : 2) ? 1 + (q() * (c - 2) | 0) : -1;
  if (X.band) for (let f = 1; f < fl; f++) obx(D, F, 0, l, y0 + H * f - .07, y0 + H * f + .06, 0, .06, X.tr); DV.m = 10; obx(D, F, .1, .2, y0 + .2, top, .03, .12, X.gt); DV.m = 0;
  if (X.door && X.door.i === i) { const { m, hw, yd } = X.door; obx(D, F, m - hw - .1, m - hw, yd, yd + 2.2, 0, .1, X.tr); obx(D, F, m + hw, m + hw + .1, yd, yd + 2.2, 0, .1, X.tr); obx(D, F, m - hw - .1, m + hw + .1, yd + 2.1, yd + 2.2, 0, .1, X.tr); obx(D, F, m - .22, m + .22, yd + 1.25, yd + 1.85, 0, .095, GLS); obx(D, F, m - hw - .45, m + hw + .45, yd + 2.42, yd + 2.52, 0, 1.15, X.rf); for (const e of [-1, 1]) obx(D, F, m + e * (hw + .38) - .04, m + e * (hw + .38) + .04, yd - .3, yd + 2.42, 1, 1.08, X.tr); obx(D, F, m - hw - .35, m + hw + .35, yd - .7, yd - .02, 0, 1.1, SLAB); obx(D, F, m - hw - .35, m + hw + .35, yd - .7, yd - .2, 1.1, 1.45, SLAB) }
  for (let f = X.shop === i ? 1 : 0; f < fl; f++) for (let m = 0; m < c; m++) {
    const u = (m + .5) * cw, h = cw * .2, yt = y0 + H * (f + .74), yb = y0 + H * (f + .32);
    if (f === 0 && m === gar) { const g = hAt(F.x + F.ux * u, F.z + F.uz * u) + .04, w2 = Math.min(1.25, cw * .37); obx(D, F, u - w2 - .1, u + w2 + .1, g, g + 2.32, 0, .06, X.tr); DV.m = 10; for (let e = 0; e < 4; e++) obx(D, F, u - w2, u + w2, g + .55 * e + .02, g + .55 * e + .53, 0, .09, X.gk); DV.m = 0; continue }
    if (f === 1 && m === bal) { const y = y0 + H + .05, e = Math.min(cw * .82, 2.4), u0 = Math.max(.1, u - e), u1 = Math.min(l - .1, u + e), n = Math.ceil((u1 - u0) / .9); obx(D, F, u - h, u + h, y, yb + .03, 0, .035, WHT); obx(D, F, u - h + .1, u + h - .1, y + .14, yb - .02, 0, .04, GLS); obx(D, F, u0, u1, y - .18, y, 0, 1.25, SLAB); for (let j = 0; j <= n; j++) { const p = u0 + .04 + (u1 - u0 - .08) * j / n; obx(D, F, p - .035, p + .035, y, y + 1.02, 1.14, 1.21, X.bk) } for (const g of [.2, .46, .72, .98]) { obx(D, F, u0, u1, y + g - .08, y + g + .08, 1.16, 1.22, X.bk); for (const p of [u0, u1 - .06]) obx(D, F, p, p + .06, y + g - .08, y + g + .08, 0, 1.2, X.bk) } continue }
    if (X.sur) { obx(D, F, u - h - .13, u + h + .13, yt, yt + .13, 0, .045, X.tr); obx(D, F, u - h - .13, u - h - .01, yb, yt, 0, .045, X.tr); obx(D, F, u + h + .01, u + h + .13, yb, yt, 0, .045, X.tr) } else if (X.rol) obx(D, F, u - h - .02, u + h + .02, yt - .16, yt + .03, 0, .1, WHT);
    obx(D, F, u - h - .15, u + h + .15, yb - .1, yb - .03, 0, .17, SILL);
    if (X.flw && q() < .75) { obx(D, F, u - h, u + h, yb - .03, yb + .12, .02, .2, BALK[1]); obx(D, F, u - h - .03, u + h + .03, yb + .1, yb + .2, .02, .25, LEAF); const fk = q() * FLW.length | 0; for (let j = 0; j < 11; j++) { const p = u - h + 2 * h * (j + q()) / 11 - .03, v = q() * .11, z = .1 + q() * .13; obx(D, F, p, p + .07, yb + .16 + v, yb + .23 + v, z, z + .07, FLW[q() < .7 ? fk : q() * FLW.length | 0]) } }
  }
}
// Sedlová strecha: žľaby, štítové dosky, strešné okná alebo vikier
function roofDet(D, p, e, f, wd, ln, X, k, face) {
  const L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], dn = (a, h) => [a[0], a[1] + h, a[2]];
  DV.m = 10; for (const [a, b] of [[p[0], p[1]], [p[2], p[3]]]) nosnik(D, a, b, .075, X.gt); DV.m = 0; if (!X.pv) for (const [a, b] of [[p[1], e], [e, p[2]], [p[3], f], [f, p[0]]]) nosnik(D, dn(a, -.05), dn(b, -.05), .08, X.tr2); nosnik(D, dn(e, .03), dn(f, .03), .1, X.rf);
  if (wd < 5.5 || ln < 6) return; const q = X.q;
  for (const [E0, E1, R0, R1] of [[p[0], p[1], f, e], [p[3], p[2], f, e]]) {
    const S = (t, s) => L(L(E0, E1, t), L(R0, R1, t), s), a = S(0, 0), b = S(1, 0), c = S(0, 1), x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2]; let N = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2]; const nl = Math.hypot(...N) * (N[1] < 0 ? -1 : 1) || 1; N = N.map(v => v / nl); const v = X.vik != null ? X.vik : q();
    if (v < .34 && wd > 7.6 && ln > 7.5) {      // vikier
      const al = Math.hypot(x1, z1), A = [x1 / al, z1 / al], hz = Math.hypot(N[0], N[2]) || 1, O = [N[0] / hz, N[2] / hz], tg = hz / N[1], B = S(.5, .24), w2 = .95, h = 1.25, P = (u, y, o) => [B[0] + A[0] * u + O[0] * o, B[1] + y, B[2] + A[1] * u + O[1] * o], N2 = [O[0], 0, O[1]], T3 = (a, b, c, m, K) => D.tri(a, b, c, m, U0, U0, U0, K);
      T3(P(-w2, -.3, 0), P(w2, -.3, 0), P(w2, h, 0), N2, k); T3(P(-w2, -.3, 0), P(w2, h, 0), P(-w2, h, 0), N2, k); T3(P(-w2, h, 0), P(w2, h, 0), P(0, h + .62, 0), N2, k); for (const m of [-1, 1]) { T3(P(w2 * m, 0, 0), P(w2 * m, h, 0), P(w2 * m, h, -h / tg), [A[0] * m, 0, A[1] * m], k); const g = 1.14, a2 = P(w2 * m * g, h - .09, .22), b2 = P(0, h + .66, .22), c2 = P(0, h + .66, -(h + .66) / tg), d2 = P(w2 * m * g, h - .09, -(h - .09) / tg); face(a2, b2, c2); face(a2, c2, d2); nosnik(D, a2, b2, .05, X.tr2) }
      const F = { x: P(0, 0, 0)[0], z: P(0, 0, 0)[2], ux: A[0], uz: A[1], nx: O[0], nz: O[1] }; obx(D, F, -.62, .62, B[1] + .14, B[1] + 1.14, 0, .04, WHT); obx(D, F, -.54, -.04, B[1] + .22, B[1] + 1.06, 0, .05, GLS); obx(D, F, .04, .54, B[1] + .22, B[1] + 1.06, 0, .05, GLS);
    } else if (v < .72) for (const t of ln > 9.5 ? [.3, .7] : [.5]) { const dt = .42 / ln, up = (s, o) => { const z = S(t + s[0] * dt * o, .42 + s[1] * .11 * o), h = o === 1 ? .07 : .085; return [z[0] + N[0] * h, z[1] + N[1] * h, z[2] + N[2] * h] }; for (const [o, K] of [[1, DRK], [.8, GLS]]) { const Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(s => up(s, o)); D.tri(Q[0], Q[1], Q[2], N, U0, U0, U0, K); D.tri(Q[0], Q[2], Q[3], N, U0, U0, U0, K) } }
  }
}
function building(b, ...a) { let lo = 1e9, hi = -1e9; for (let i = 0; i < b.x.length; i++) { const h = hAt(b.x[i], b.z[i]); lo = Math.min(lo, h); hi = Math.max(hi, h) } const h = Math.abs(Math.sin(b.x[0] * 12.9898 + b.z[0] * 78.233) * 43758.5453) % 1; DV.v = [lo, (lo + hi) / 2 + b.h, h * .98 + (h < .055 && !b.re && (b.k === 0 || b.k === 8 || b.k === 9) ? 1 : 0)]; try { dom(b, ...a) } finally { DV.v = null; DV.m = 0 } }
function dom(b, W, RF, r, cols, DT, DB, SG) {
  if (b.sk || b.st) return; const n = b.x.length, k = b.k; let lo = 1e9, hi = -1e9, cx = 0, cz = 0;
  for (let i = 0; i < n; i++) { const h = hAt(b.x[i], b.z[i]); lo = Math.min(lo, h); hi = Math.max(hi, h); cx += b.x[i] / n; cz += b.z[i] / n }
  for (const f of M.fuel) { const S = STN[f[0]]; if (!S || Math.abs(f[1] - cx) + Math.abs(f[2] - cz) > 95) continue; const dx = cx - f[1], dz = cz - f[2], c = Math.cos(S.ry), s = Math.sin(S.ry), X = dx * c - dz * s, Z = dx * s + dz * c, ds = q => q && X > q[0] && X < q[1] && Z > q[2] && Z < q[3]; if (ds(S.hide) || ds(S.hide2)) return }
  // stavba krížom cez cestu (podjazd, brána): malú vynechať, cez veľkú sa dá prejsť
  let over = false, sz = 0, li = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(b.x[j] - b.x[i], b.z[j] - b.z[i]); if (l > sz) { sz = l; li = i } if (!over) for (let t = 0, m = Math.max(1, l / 2 | 0); t < m; t++) { const q = near(b.x[i] + (b.x[j] - b.x[i]) * t / m, b.z[i] + (b.z[j] - b.z[i]) * t / m); if (q.w && q.w.b < 4 && q.c < 1.6) { over = true; break } } } if (over && sz < 16) return;
  const q = hrs(b.x[0], b.z[0]), pk = a => a[q() * a.length | 0], FA = FAR[k] || FAR[0], KS = k === 7 ? KST.find(s => Math.hypot(s[0] - cx, s[1] - cz) < 16) : null, C = KS ? CC([KS[2]])[0] : b.wf || PALB[b.wc || pk(FA)], y0 = lo - .4, top = (lo + hi) / 2 + (KS ? KS[4] : b.h), fl = b.fl, rk = KS ? CC([KS[3]])[0] : b.rc, det = DT && (!!b.re || nearMain(cx, cz)), G = b.GN || casti(b), base = b.bf || tmp2.copy(C).multiplyScalar(k === 0 || k === 2 ? .45 + q() * .2 : .5).clone();
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < n; i++) { x0 = Math.min(x0, b.x[i]); x1 = Math.max(x1, b.x[i]); z0 = Math.min(z0, b.z[i]); z1 = Math.max(z1, b.z[i]) }
  const face = (a, c, d, K = rk) => { const x1 = c[0] - a[0], y1 = c[1] - a[1], z1 = c[2] - a[2], x2 = d[0] - a[0], y2 = d[1] - a[1], z2 = d[2] - a[2]; let N = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2]; const l = Math.hypot(...N) || 1, s = N[1] < 0 ? -1 : 1; N = N.map(q => q / l * s); const f = b.re && b.re.pl ? () => [.1, .06] : N[1] > .985 ? p => [p[0] / 5, p[2] / 5] : (() => { const h = Math.hypot(N[0], N[2]) || 1, ex = -N[2] / h, ez = N[0] / h; return p => [(p[0] * ex + p[2] * ez) / 3.4, p[1] / Math.max(.25, h) / 3.4] })(); RF.tri(a, c, d, N, f(a), f(c), f(d), K) };
  const wall = (w, a, c, ya, yb, N, uv, K) => { const A = [a[0], ya, a[1]], B2 = [c[0], ya, c[1]], C2 = [c[0], yb, c[1]], D2 = [a[0], yb, a[1]]; w.tri(A, B2, C2, N, [uv[0], uv[2]], [uv[1], uv[2]], [uv[1], uv[3]], K); w.tri(A, C2, D2, N, [uv[0], uv[2]], [uv[1], uv[3]], [uv[0], uv[3]], K) }, SOL = [.004, .005, .004, .005];
  if (k === 11) {      // prístrešok: len strecha na stĺpikoch
    const s = b.x.map((x, i) => new T.Vector2(x, b.z[i])), y = hi + b.h; for (const t of T.ShapeUtils.triangulateShape(s, [])) { const [a, c, d] = t.map(i => [s[i].x, y, s[i].y]); face(a, c, d); W[0].tri([a[0], y - .22, a[2]], [c[0], y - .22, c[2]], [d[0], y - .22, d[2]], DN, T0, T0, T0, SLAB) } for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(b.x[j] - b.x[i], b.z[j] - b.z[i]); if (l < .05) continue; wall(W[0], [b.x[i], b.z[i]], [b.x[j], b.z[j]], y - .22, y, [(b.z[j] - b.z[i]) / l, 0, -(b.x[j] - b.x[i]) / l], SOL, SLAB); if (n < 9) { const e = .92, X = cx + (b.x[i] - cx) * e, Z = cz + (b.z[i] - cz) * e; if (near(X, Z).d > .4) prism(W[0], X, Z, .08, hAt(X, Z) - .2, y - .2, GATE) } } return;
  }
  if (k === 13) {      // betónové silá cementárne
    const [u0, u1, v0, v1] = G.box, L = u1 - u0, R = Math.min(3.2, (v1 - v0) / 2), m = Math.max(3, Math.round(L / (R * 2))), vm = (v0 + v1) / 2, K = PALB[30]; for (let i = 0; i < m; i++) { const u = u0 + L * (i + .5) / m, rr = L / m / 2 * .98; for (let a = 0; a < 16; a++) { const A = a * Math.PI / 8, B2 = A + Math.PI / 8, p = G.P(u + Math.cos(A) * rr, vm + Math.sin(A) * rr), s = G.P(u + Math.cos(B2) * rr, vm + Math.sin(B2) * rr), o = G.P(u, vm), mx = (p[0] + s[0]) / 2 - o[0], mz = (p[1] + s[1]) / 2 - o[1], ml = Math.hypot(mx, mz); wall(W[0], p, s, y0, lo + 17, [mx / ml, 0, mz / ml], SOL, K) } } const P = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(p => G.P(...p)); for (let i = 0; i < 4; i++) { const a = P[i], c = P[(i + 1) % 4], l = Math.hypot(c[0] - a[0], c[1] - a[1]), dx = c[0] - a[0], dz = c[1] - a[1]; wall(W[2], a, c, lo + 17, lo + 20.4, [dz / l, 0, -dx / l], [0, l / 20, 0, .25], PALB[8]) } face([P[0][0], lo + 20.4, P[0][1]], [P[1][0], lo + 20.4, P[1][1]], [P[2][0], lo + 20.4, P[2][1]]); face([P[0][0], lo + 20.4, P[0][1]], [P[2][0], lo + 20.4, P[2][1]], [P[3][0], lo + 20.4, P[3][1]]); cols.push({ x: b.x, z: b.z, x0, x1, z0, z1, t: b.t });
    if (SG) { const sd = near(cx, cz), A = G.P((u0 + u1) / 2, v0), B2 = G.P((u0 + u1) / 2, v1), rx = 8855, rz = 6911, o = Math.hypot(A[0] - rx, A[1] - rz) < Math.hypot(B2[0] - rx, B2[1] - rz) ? -1 : 1, e = o < 0 ? A : B2; SG.push({ x: e[0] - G.s * o * .5, z: e[1] + G.c * o * .5, nx: -G.s * o, nz: G.c * o, y: lo + 13, w: L * .9, h: 2, t: 'C E M E N T', bg: '#b0aba0', fg: '#f3f1ea' }) } return;
  }
  // priečelie: strana k najbližšej ceste
  let front = li; { const h = near(cx, cz); let tx = 0, tz = 0; if (h.w && h.d < 45) { const w = h.w, i = h.i, dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], t = Math.max(0, Math.min(1, ((cx - w.x[i]) * dx + (cz - w.z[i]) * dz) / (dx * dx + dz * dz || 1))); tx = w.x[i] + dx * t - cx; tz = w.z[i] + dz * t - cz; const tl = Math.hypot(tx, tz) || 1; let be = -1e9; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ex = b.x[j] - b.x[i], ez = b.z[j] - b.z[i], l = Math.hypot(ex, ez); if (l < 3) continue; const v = (ez * tx - ex * tz) / l / tl + Math.min(1, l / sz) * .55; if (v > be) { be = v; front = i } } } }
  const ww = k === 1 || k === 2 ? 1 : k === 3 ? 2 : k === 4 ? 2 : k === 5 ? 6 : k === 6 || k === 7 || k === 10 ? 4 : 0, w = W[ww], cwid = k === 1 || k === 2 ? 3.3 : k === 3 || k === 4 ? 5 : k === 6 ? 3 : k === 7 ? 3.8 : k === 10 ? 2.6 : 3.4, plain = k === 8 || k === 9, stripes = k === 1 ? q() < .8 : k === 2 ? q() < .4 : 0, acK = pk(PRUH), acT = q(), du = k === 0 ? (q() * 4 | 0) : k === 1 || k === 2 ? (q() * 2 | 0) * 2 : q() * 4 | 0, dv = k === 0 ? (q() * 2 | 0) * 2 : q() * 4 | 0;
  const split = k === 10 || k === 4 && fl > 1 || k === 4 && b.h > 5.4 || b.fr && (k === 0 || k === 2 || k === 6 || k === 5), gH = k === 10 ? Math.min(3.9, (top - y0) / fl + .3) : k === 4 ? 3.9 : k === 0 ? (top - y0) / fl : 3.5, wood = b.dd ? b.gd ? b.gk : null : k === 0 && (b.re ? b.re.dr : q() < .16) ? pk(DREVO) : null; let door = 0, X = null;
  if (det) { const tr = pk(TRIM), wd = G.L[0] ? Math.min(G.L[0].u1 - G.L[0].u0, G.L[0].v1 - G.L[0].v0) : 0; X = { q, long: li, front, tr, tr2: q() < .5 ? tr : pk(GUT), gt: pk(GUT), bk: pk(BALK), gk: pk(GAR), pan: stripes ? acK : pk(BPAN), acc: pk(ACC), rf: rk, sur: q() < .5, rol: q() < .5, flw: q() < .3, gar: q() < .5 ? 1 : 0, bal: q() < .65, band: q() < .3, door: null, yg: y0 + gH, shop: b.fr && k === 0 ? front : -1, wd }; if (b.re) { const e = b.re; X.re = e; X.gar = e.gar || 0; X.bal = e.bal || 0; X.band = false; X.flw = false; X.tr2 = X.gt = b.rc.clone().multiplyScalar(.6); X.bk = e.ram ? CC([e.ram])[0].lerp(DRK, .4) : DRK; X.pv = b.pv; X.rol = false; if (e.ram) { X.tr = CC([e.ram])[0]; X.sur = true } if (e.gf) X.gk = CC([e.gf])[0]; if (e.vik != null) X.vik = [.9, .1, .5][e.vik] } }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, dx = b.x[j] - b.x[i], dz = b.z[j] - b.z[i], l = Math.hypot(dx, dz); if (l < .05) continue;
    const N = [dz / l, 0, -dx / l], c = l > 2.2 && !plain && !b.dd ? i === front && b.re && b.re.os && k === 0 ? Math.max(1, Math.ceil(l / 5.5), Math.min(b.re.os, Math.round(l / 1.9))) : Math.max(1, Math.round(l / cwid)) : 0, P = [b.x[i], b.z[i]], Q2 = [b.x[j], b.z[j]], o0 = du, at2 = t => [b.x[i] + dx * t, b.z[i] + dz * t];
    if (b.s) DV.v[1] = Math.abs(N[0] * G.c + N[2] * G.s) > .7 === (!G.L[0] || G.L[0].u1 - G.L[0].u0 >= G.L[0].v1 - G.L[0].v0) ? top + 1e3 : top;   // štít nemá nad sebou odkvap
    let yb = y0; const shop = split && c && (k === 10 ? l > 4 : k === 4 ? i === front || l > sz * .5 && q() < .35 : i === front);
    if (k === 10 && c) { const g = y0 + gH, dv2 = i === front || shop && (N[0] * .3 + N[2]) > -.4 ? q() * 2 | 0 : 2 + (q() * 2 | 0); wall(W[5], P, Q2, y0, g, N, [du / 4, (du + c) / 4, dv2 / 4, (dv2 + 1) / 4], C); yb = g } else if (shop) { const g = Math.min(top - .5, y0 + gH), m = Math.max(1, Math.round(l / (k === 4 ? 3 : 2.6))); wall(W[3], P, Q2, y0, g, N, [du / 4, (du + m) / 4, dv / 4, (dv + 1) / 4], k === 4 ? WHT : C); yb = g }
    const f2 = yb === y0 ? fl : Math.max(1, fl - 1), top2 = b.s === 0 && !plain ? top + .35 : top;
    if (b.dd) continue;      // steny podrobných domov kreslí domy.js
    if (!c) wall(w, P, Q2, yb, top2, N, SOL, C);
    else if (k === 4 && yb !== y0 && fl === 1) wall(w, P, Q2, yb, top2, N, SOL, C);
    else if (stripes && c > 2) { for (let m = 0; m < c; m++) { const t = (o0 + m) % 4, K = acT < .5 ? (t === 2 ? acK : C) : acT < .8 ? (t === 0 ? acK : C) : m === 0 || m === c - 1 ? acK : C; wall(w, at2(m / c), at2((m + 1) / c), yb, top, N, [(o0 + m) / 4, (o0 + m + 1) / 4, dv / 4, (dv + f2) / 4], K) } if (top2 > top) wall(w, P, Q2, top, top2, N, SOL, acK) }
    else { wall(w, P, Q2, yb, top, N, [o0 / 4, (o0 + c) / 4, dv / 4, (dv + f2) / 4], C); if (top2 > top) wall(w, P, Q2, top, top2, N, SOL, C) }
    if ((k === 0 || k === 7) && c) { const of = (p, y, o) => [p[0] + N[0] * o, y, p[1] + N[2] * o], yk = y0 + .85, A = of(P, 0, .05), B2 = of(Q2, 0, .05); if (!shop) wall(w, [A[0], A[2]], [B2[0], B2[2]], y0, yk, N, SOL, base);
      if (k === 0 && !door && c > 1 && l > 5 && !shop && (!b.re || i === front || Math.hypot(b.x[(front + 1) % n] - b.x[front], b.z[(front + 1) % n] - b.z[front]) <= 5)) { door = 1; const cw = l / c, m = cw * (1 + (q() * (c - 1) | 0)), hw = Math.min(.5, cw * .26), H2 = at2(m / l), yd = Math.max(lo, hAt(H2[0], H2[1])) + .12, a = at2((m - hw) / l), e = at2((m + hw) / l); wall(w, [a[0] + N[0] * .08, a[1] + N[2] * .08], [e[0] + N[0] * .08, e[1] + N[2] * .08], yd, yd + 2.1, N, SOL, pk(DOOR)); if (X) X.door = { i, m, hw, yd } } }
    if (k === 8 && i === (sz > 7.5 ? front : shortFront(b, front))) { const m = Math.max(1, Math.round(l / 3.1)), gk = pk(GAR); for (let e = 0; e < m; e++) { const a = at2((e + .12) / m), d = at2((e + .88) / m), g = hAt((a[0] + d[0]) / 2, (a[1] + d[1]) / 2) + .03; wall(w, [a[0] + N[0] * .05, a[1] + N[2] * .05], [d[0] + N[0] * .05, d[1] + N[2] * .05], g, Math.min(top - .2, g + 2.15), N, SOL, gk, DV.m = 10) } DV.m = 0 }
    if (X) wallDet(DT, DB, { x: b.x[i], z: b.z[i], ux: dx / l, uz: dz / l, nx: N[0], nz: N[2] }, b, l, c, fl, y0, top, X, i, o0);
  }
  DV.v[1] = top; strecha(b, G, W, RF, face, wall, { k, top, cx, cz, C: b.gk || C, wood, rk, X, q, DT, DB, y0, lo, fl, det, SOL, KS });
  // nápisy na priečelí
  if (SG && typeof STAV !== 'undefined' && STAV.nazvy) STAV.nazvy();
  if (SG && b.nm) { const j = (front + 1) % n, dx = b.x[j] - b.x[front], dz = b.z[j] - b.z[front], l = Math.hypot(dx, dz), nx = dz / l, nz = -dx / l, m = b.nm.length; b.nm.forEach(([t, bg, fg], e) => { let h = k === 3 || k === 4 || k === 5 ? Math.min(1.3, .6 + l / 40) : .62, wd = Math.min(l / m * .86, h * (1.2 + t.length * .56)); h = Math.min(h, wd / (1.2 + t.length * .42)); const u = typeof STAV !== 'undefined' && STAV.miesto ? STAV.miesto(b, front, l * (e + .5) / m, wd, l) : l * (e + .5) / m; if (u < 0) return; const y = split || b.fr ? Math.min(top - h * .55, y0 + gH + h * .6 + .12) : fl === 1 ? top - h * .8 : top - (top - y0) / fl * .93; SG.push({ x: b.x[front] + dx / l * u + nx * .17, z: b.z[front] + dz / l * u + nz * .17, nx, nz, y, w: wd, h, t, bg, fg }) }) }
  if (!over) cols.push({ x: b.x, z: b.z, x0, x1, z0, z1, t: b.t });
}
function shortFront(b, f) { const n = b.x.length; if (n !== 4) return f; const l = i => Math.hypot(b.x[(i + 1) % 4] - b.x[i % 4], b.z[(i + 1) % 4] - b.z[i % 4]); return l(f) <= l(f + 1) + .4 ? f : near(b.x[(f + 1) % 4], b.z[(f + 1) % 4]).d < near(b.x[f], b.z[f]).d ? (f + 1) % 4 : (f + 3) % 4 }
const tmp2 = new T.Color();
function strecha(b, G, W, RF, face, wall, S) {
  const { k, top, cx, cz, C, wood, rk, X, q, DT, DB, y0, lo, fl, det, SOL } = S, n = b.x.length, sh = b.s, flat = y => { const s = b.x.map((x, i) => new T.Vector2(x, b.z[i])); for (const [a, c, d] of T.ShapeUtils.triangulateShape(s, [])) face([s[a].x, y, s[a].y], [s[c].x, y, s[c].y], [s[d].x, y, s[d].y]) };
  const rovne = y => { for (const m of G.L) { const Q = [[m.u0, m.v0], [m.u1, m.v0], [m.u1, m.v1], [m.u0, m.v1]].map(p => { const r = G.P(...p); return [r[0], y, r[1]] }); face(Q[0], Q[1], Q[2]); face(Q[0], Q[2], Q[3]) } };      // plochá strecha bez nízkych krídel
  const M0 = G.L[0], w = W[k === 7 || k === 6 || k === 10 ? 4 : k === 3 || k === 4 ? 2 : k === 1 || k === 2 ? 1 : 0];
  if (k === 7 && (S.KS || !M0) || !M0 && sh !== 0 && k !== 11 && k !== 12 && k < 11) {
    const R = hrebenova(b, G, face, S, k === 7 ? (S.KS?.[5] === 'stan' ? .34 : S.KS?.[5] === 'nic' ? .55 : 1.12) : k === 3 || k === 4 ? .22 : .52, k === 7); if (R) { if (k === 7) S.KS ? vezeKS(b, G, W, face, wall, S, R) : veza(b, G, W, face, wall, S, R.y); return }
  }
  if (sh === 0 || !M0) {
    if (!M0 && sh !== 0 && n <= 14) { let star = true; for (let i = 0; i < n && star; i++) { const j = (i + 1) % n; if ((b.x[i] - cx) * (b.z[j] - cz) - (b.x[j] - cx) * (b.z[i] - cz) <= 0) star = false } if (star) { const R = Math.sqrt(G.A) * (k === 7 ? .5 : .21); for (let i = 0; i < n; i++) { const j = (i + 1) % n, o = 1.04; face([cx + (b.x[i] - cx) * o, top - .1, cz + (b.z[i] - cz) * o], [cx + (b.x[j] - cx) * o, top - .1, cz + (b.z[j] - cz) * o], [cx, top + R, cz]) } if (k === 7) veza(b, G, W, face, wall, S, top + R); return } }
    if (b.GN) rovne(top); else flat(top); if (!M0) { if (k === 7) veza(b, G, W, face, wall, S, top); return } const [u0, u1, v0, v1] = [M0.u0, M0.u1, M0.v0, M0.v1], L = u1 - u0, wd = v1 - v0;
    // strojovne výťahov, vetranie
    if (k === 1) { const m = Math.max(1, Math.round(Math.max(L, wd) / 19)); for (let i = 0; i < m; i++) { const t = (i + .5) / m, p = L > wd ? G.P(u0 + L * t, (v0 + v1) / 2) : G.P((u0 + u1) / 2, v0 + wd * t); kocka(W[0], face, p, G, 2.6, 1.9, top, top + 2.5, C) } } else if (k > 2 && k < 7 && G.A > 380) for (let i = 0; i < Math.min(4, G.A / 500); i++) kocka(W[0], face, G.P(u0 + L * (.2 + q() * .6), v0 + wd * (.2 + q() * .6)), G, .9 + q(), .8 + q() * .5, top, top + 1.1 + q() * .5, GATE); else if (k === 0 && q() < .7) prism(W[0], ...G.P(u0 + L * .3, v0 + wd * .6), .3, top, top + 1.1, ROOF[0]); return;
  }
  if (sh === 5) {      // pultová strecha: spád na dlhšiu stranu
    let lw = M0.u1 - M0.u0 >= M0.v1 - M0.v0, sm = 1; const hv = b.dd && b.dd.hv; if (hv != null) { const j = (hv + 1) % n, ex = b.z[j] - b.z[hv], ez = b.x[hv] - b.x[j], du = ex * G.c + ez * G.s, dv = -ex * G.s + ez * G.c; lw = Math.abs(dv) >= Math.abs(du); sm = (lw ? dv : du) < 0 ? -1 : 1 }      // hv: stena, pri ktorej je strecha najvyššie
    const c0 = lw ? M0.v0 : M0.u0, c1 = lw ? M0.v1 : M0.u1, tg = hv != null ? b.rise / (c1 - c0) : Math.min(.2, 1.7 / (c1 - c0)), Y = c => top + (sm > 0 ? c - c0 : c1 - c) * tg; for (const m of G.L) { const a0 = lw ? m.u0 : m.v0, a1 = lw ? m.u1 : m.v1, d0 = lw ? m.v0 : m.u0, d1 = lw ? m.v1 : m.u1, pt = (a, c, y) => { const p = lw ? G.P(a, c) : G.P(c, a); return [p[0], y, p[1]] }, e = .35, R = [pt(a0 - e, d0 - e, Y(d0 - e) + .05), pt(a1 + e, d0 - e, Y(d0 - e) + .05), pt(a1 + e, d1 + e, Y(d1 + e) + .05), pt(a0 - e, d1 + e, Y(d1 + e) + .05)]; face(R[0], R[1], R[2]); face(R[0], R[2], R[3]);
      const st = (a, b2, ya, yb) => { const A = pt(...a, top - .02), B2 = pt(...b2, top - .02), C2 = [B2[0], yb, B2[2]], D2 = [A[0], ya, A[2]], o = pt((a0 + a1) / 2, (d0 + d1) / 2, 0), dx = B2[0] - A[0], dz = B2[2] - A[2], l = Math.hypot(dx, dz) || 1, sg = (A[0] - o[0]) * dz - (A[2] - o[2]) * dx > 0 ? 1 : -1, N = [dz / l * sg, 0, -dx / l * sg]; w.tri(A, B2, C2, N, T0, T1, T2B, C); w.tri(A, C2, D2, N, T0, T1, T2B, C) }; st([a0, d0], [a0, d1], Y(d0), Y(d1)); st([a1, d0], [a1, d1], Y(d0), Y(d1)); if (Y(d1) > top + .02) st([a0, d1], [a1, d1], Y(d1), Y(d1)); if (Y(d0) > top + .02) st([a0, d0], [a1, d0], Y(d0), Y(d0)) } if (!b.GN && (G.ap || G.L.length > 1)) flat(top + .01); return }
  if (sh === 4) { const m = 10, lw = M0.u1 - M0.u0 >= M0.v1 - M0.v0, A0 = lw ? M0.v0 : M0.u0, A1 = lw ? M0.v1 : M0.u1, B0 = lw ? M0.u0 : M0.v0, B1 = lw ? M0.u1 : M0.v1, H = (A1 - A0) * .3, pt = (a, c) => lw ? G.P(c, a) : G.P(a, c); let pr = null; for (let i = 0; i <= m; i++) { const a = A0 + (A1 - A0) * i / m, y = top + Math.sin(i / m * Math.PI) * H, p = pt(a, B0), s = pt(a, B1), e = [[p[0], y, p[1]], [s[0], y, s[1]]]; if (pr) { face(pr[0], pr[1], e[1]); face(pr[0], e[1], e[0]); for (const f of [0, 1]) { const c0 = pt((A0 + A1) / 2, f ? B1 : B0), c1 = pt((A0 + A1) / 2, f ? B0 : B1), nx = c0[0] - c1[0], nz = c0[1] - c1[1], l = Math.hypot(nx, nz); w.tri([pr[f][0], top - .02, pr[f][2]], pr[f], e[f], [nx / l, 0, nz / l], T0, T0, T0, C); w.tri([pr[f][0], top - .02, pr[f][2]], e[f], [e[f][0], top - .02, e[f][2]], [nx / l, 0, nz / l], T0, T0, T0, C) } } pr = e } return }
  const lU = M0.u1 - M0.u0, lV = M0.v1 - M0.v0, along = b.ra != null && (sh === 1 || Math.max(lU, lV) / Math.min(lU, lV) < 1.5) ? Math.abs(Math.cos(b.ra) * G.c + Math.sin(b.ra) * G.s) > .707 : (lU >= lV) !== (sh === 2 && Math.max(lU, lV) / Math.min(lU, lV) < 1.8), wd0 = along ? lV : lU, ln0 = along ? lU : lV, hip = sh === 3;
  const tg = b.dd ? Math.min(1.7, b.rise / (wd0 / 2)) : k === 7 ? 1.05 : k === 3 || k === 4 ? (wd0 > 26 ? .12 : .2) : k === 8 || k === 9 ? .28 : k === 10 ? .72 : k === 6 || k === 5 || k === 2 ? (hip ? .48 : .5) : hip ? (wd0 > 10.5 || fl > 1 ? .42 : .5) : b.re && b.re.pk ? (wd0 > 10 ? .7 : .82) : b.re ? (wd0 > 10 ? .42 : .52) : fl > 1 ? (wd0 > 8.5 ? .5 : .62) : wd0 > 10 ? .62 : .8, R0 = Math.min(wd0 / 2 * tg, k === 7 ? 9 : k === 10 ? 5.2 : 5.4), ov = k === 10 ? .25 : k === 7 ? .3 : k > 7 ? .2 : k === 3 || k === 4 ? .25 : .5; let covered = 0;
  G.L.forEach((m, e) => {
    let { u0, u1, v0, v1 } = m, al = along, i0 = false, i1 = false;      // i0, i1: koniec hrebeňa je vnútri hlavnej strechy
    if (e) { const oV0 = M0.v0 - v0, oV1 = v1 - M0.v1, oU0 = M0.u0 - u0, oU1 = u1 - M0.u1, sideV = Math.max(oV0, oV1), sideU = Math.max(oU0, oU1), across = along ? sideV > .3 : sideU > .3; if (across) { al = !along; if (along) { const c = (M0.v0 + M0.v1) / 2; if (oV1 > .3 && oV0 <= .3) { v0 = c; i0 = true } else if (oV0 > .3 && oV1 <= .3) { v1 = c; i1 = true } } else { const c = (M0.u0 + M0.u1) / 2; if (oU1 > .3 && oU0 <= .3) { u0 = c; i0 = true } else if (oU0 > .3 && oU1 <= .3) { u1 = c; i1 = true } } } else if (along) { if (oU1 > .3 && u0 >= M0.u0) { u0 = Math.max(u0, M0.u1 - .3); i0 = true } else if (oU0 > .3 && u1 <= M0.u1) { u1 = Math.min(u1, M0.u0 + .3); i1 = true } } else { if (oV1 > .3 && v0 >= M0.v0) { v0 = Math.max(v0, M0.v1 - .3); i0 = true } else if (oV0 > .3 && v1 <= M0.v1) { v1 = Math.min(v1, M0.v0 + .3); i1 = true } } }
    const wd = al ? v1 - v0 : u1 - u0, ln = al ? u1 - u0 : v1 - v0; if (wd < 1.2 || ln < 1) return; const rise = Math.min(wd / 2 * tg, e ? R0 * .97 : R0), a0 = al ? u0 : v0, a1 = al ? u1 : v1, c0 = al ? v0 : u0, c1 = al ? v1 : u1, cm = (c0 + c1) / 2, pt = (a, c, y) => { const p = al ? G.P(a, c) : G.P(c, a); return [p[0], y, p[1]] }, ye = top - ov * tg * .6, o0 = i0 ? 0 : ov, o1 = i1 ? 0 : ov, yr = top + rise, pv = !hip && b.pv && !i0 && !i1 && ln > wd * .6, h = hip ? Math.min(ln / 2 - .02, wd / 2) : pv ? wd * .2 : 0, r0 = a0 - ((hip || pv) && !i0 ? -h : o0), r1 = a1 + ((hip || pv) && !i1 ? -h : o1);
    const p = [pt(a0 - o0, c0 - ov, ye), pt(a1 + o1, c0 - ov, ye), pt(a1 + o1, c1 + ov, ye), pt(a0 - o0, c1 + ov, ye)], f = pt(r0, cm, yr), g = pt(r1, cm, yr); covered += (u1 - u0) * (v1 - v0);
    if (pv) {      // polvalba: štít je hore zrezaný
      const t = .55, S = (e, a) => pt(a, e + (cm - e) * t, ye + (yr - ye) * t), s0 = S(c0 - ov, a0 - o0), s1 = S(c0 - ov, a1 + o1), s2 = S(c1 + ov, a1 + o1), s3 = S(c1 + ov, a0 - o0); face(p[0], p[1], s1); face(p[0], s1, g); face(p[0], g, f); face(p[0], f, s0); face(p[2], p[3], s3); face(p[2], s3, f); face(p[2], f, g); face(p[2], g, s2); face(s3, s0, f); face(s1, s2, g);
      for (const [a, s] of [[a0, -1], [a1, 1]]) { const A = pt(a, c0, top - .02), B2 = pt(a, c1, top - .02), o = pt(a + s, c0, top), N = [o[0] - A[0], 0, o[2] - A[2]], y = top + rise * t - .1, C2 = pt(a, c1 + (cm - c1) * t, y), D2 = pt(a, c0 + (cm - c0) * t, y); (DV.m = wood ? 20 : 0, w.tri(A, B2, C2, N, T0, T1, T2B, wood || C), DV.m = 0); (DV.m = wood ? 20 : 0, w.tri(A, C2, D2, N, T0, T1, T2B, wood || C), DV.m = 0) }
    } else if (b.mz && !i0 && !i1) {      // manzarda: dole strmá, hore plochá
      const t = .22, S = (e, a) => pt(a, e + (cm - e) * t, ye + (yr - ye) * .68), s0 = S(c0 - ov, r0), s1 = S(c0 - ov, r1), s2 = S(c1 + ov, r1), s3 = S(c1 + ov, r0); face(p[0], p[1], s1); face(p[0], s1, s0); face(s0, s1, g); face(s0, g, f); face(p[2], p[3], s3); face(p[2], s3, s2); face(s2, s3, f); face(s2, f, g);
      for (const [a, s] of [[a0, -1], [a1, 1]]) { const A = pt(a, c0, top - .02), B2 = pt(a, c1, top - .02), o = pt(a + s, c0, top), N = [o[0] - A[0], 0, o[2] - A[2]], y = top + rise * .66, C2 = pt(a, c1 + (cm - c1) * t, y), D2 = pt(a, c0 + (cm - c0) * t, y), E2 = pt(a, cm, yr - .1); w.tri(A, B2, C2, N, T0, T1, T2B, C); w.tri(A, C2, D2, N, T0, T1, T2B, C); w.tri(D2, C2, E2, N, T0, T1, T2B, C) }
    } else { face(p[0], p[1], g); face(p[0], g, f); face(p[2], p[3], f); face(p[2], f, g); } if (pv || b.mz && !i0 && !i1); else if (hip) { if (!i1) face(p[1], p[2], g); if (!i0) face(p[3], p[0], f) }
    else for (const [a, inn, s] of [[a0, i0, -1], [a1, i1, 1]]) { if (inn) continue; const A = pt(a, c0, top - .02), B2 = pt(a, c1, top - .02), t = pt(a, cm, yr - .1), o = pt(a + s, c0, top), nx = o[0] - A[0], nz = o[2] - A[2], uu = k === 0 && !b.dd && wd > 5 && !wood && fl < 3; if (uu && rise > 1.9) { const y1 = top + rise * .52, m2 = wd * .24, A1 = pt(a, cm - m2, y1), B1 = pt(a, cm + m2, y1), Z0 = pt(a, cm - m2, top - .02), Z1 = pt(a, cm + m2, top - .02), v = q() < .5 ? 0 : .5, N = [nx, 0, nz], cl = wd > 7 ? 2 : 1, d = q() * 3 | 0; w.tri(Z0, Z1, B1, N, [d / 4, v], [(d + cl) / 4, v], [(d + cl) / 4, v + .25], C); w.tri(Z0, B1, A1, N, [d / 4, v], [(d + cl) / 4, v + .25], [d / 4, v + .25], C); w.tri(A, Z0, A1, N, T0, T0, T0, C); w.tri(Z1, B2, B1, N, T0, T0, T0, C); w.tri(A1, B1, t, N, T0, T0, T0, C) } else (DV.m = wood ? 20 : 0, w.tri(A, B2, t, [nx, 0, nz], T0, T1, T2B, wood || C), DV.m = 0); if (k === 3 && det && 0) continue }
    if (DT && X && (k === 0 || k === 2 || k === 6 || k === 10) && !i0 && !i1) { if (hip) { for (const [a, c] of [[p[0], p[1]], [p[1], p[2]], [p[2], p[3]], [p[3], p[0]]]) nosnik(DT, a, c, .07, X.gt); nosnik(DT, [f[0], f[1] + .03, f[2]], [g[0], g[1] + .03, g[2]], .09, rk) } else if (!b.mz) roofDet(DT, p, g, f, wd, ln, X, C, face) }
    if (!e && (k === 0 || k === 10 || k === 2) && (b.re && b.re.kom != null ? b.re.kom > 0 : q() < .85)) for (const km of b.dd && b.dd.km && b.dd.km.length ? b.dd.km : [0]) { const t = r0 + (r1 - r0) * (km ? km[1] : .25 + q() * .5), c = cm + wd * .12, P2 = pt(t, c, 0), kk = km ? CC([km[0]])[0] : q() < .5 ? b.re ? KOMIN : ROOF[0] : PALB[8]; prism(W[0], P2[0], P2[2], .27, top + rise * .4, yr + .85, kk); prism(W[0], P2[0], P2[2], .34, yr + .85, yr + .95, DRK) }
  });
  if (covered < G.A * .985 || G.ap && k !== 0) if (!b.GN) flat(top + .01); if (k === 7) veza(b, G, W, face, wall, S, top + R0, along);
}
// Valbová strecha nad ľubovoľným pôdorysom: každá hrana steny sa spojí s najbližším miestom hrebeňa (oblá svätyňa, prístavby).
function hrebenova(b, G, face, S, tg, vzdy) {
  if (S.KS?.[5] === 'stan') { const s = b.x.map((x, i) => new T.Vector2(x, b.z[i])); for (const [i, j, e] of T.ShapeUtils.triangulateShape(s, [])) face([s[i].x, S.top, s[i].y], [s[j].x, S.top, s[j].y], [s[e].x, S.top, s[e].y]) } const [u0, u1, v0, v1] = G.box, n = b.x.length, lw = u1 - u0 >= v1 - v0, A0 = lw ? u0 : v0, A1 = lw ? u1 : v1, vm = lw ? (v0 + v1) / 2 : (u0 + u1) / 2, L = A1 - A0, wd = Math.min(lw ? v1 - v0 : u1 - u0, G.A / L * 1.08), r0 = A0 + Math.min(L / 2, wd * .5), r1 = A1 - Math.min(L / 2, wd * .5), pt = (a, c) => lw ? G.P(a, c) : G.P(c, a), P0 = pt(0, 0), dx = pt(1, 0)[0] - P0[0], dz = pt(1, 0)[1] - P0[1], y = S.top + Math.min(vzdy ? 10 : 5, wd / 2 * tg), on = (x, z) => { const a = Math.max(r0, Math.min(r1, (x - P0[0]) * dx + (z - P0[1]) * dz)), p = pt(a, vm); return [p[0], y, p[1]] };
  let bad = 0, per = 0, sg = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; sg += b.x[i] * b.z[j] - b.x[j] * b.z[i] } for (let i = 0; i < n; i++) { const j = (i + 1) % n, o = on((b.x[i] + b.x[j]) / 2, (b.z[i] + b.z[j]) / 2), ex = b.x[j] - b.x[i], ez = b.z[j] - b.z[i], l = Math.hypot(ex, ez), c = ((b.x[i] - o[0]) * (b.z[j] - o[2]) - (b.x[j] - o[0]) * (b.z[i] - o[2])) * Math.sign(sg); per += l; if (c <= l * .3) bad += l } if (!vzdy && bad > per * .06) return null;
  const V = b.x.map((x, i) => { const o = on(x, b.z[i]), l = Math.hypot(x - o[0], b.z[i] - o[2]) || 1, k = 1 + .38 / l; return [[o[0] + (x - o[0]) * k, S.top - .16, o[2] + (b.z[i] - o[2]) * k], o] });
  for (let i = 0; i < n; i++) { const [a, oa] = V[i], [c, oc] = V[(i + 1) % n]; if (S.KS?.[5] === 'stan') continue; face(a, c, oc); if (Math.hypot(oa[0] - oc[0], oa[2] - oc[2]) > .05) face(a, oc, oa) } return { y, r0, r1, A0, A1, vm, wd, pt };
}
// Kostoly pri trase podľa Google Street View: [x, z, omietka, strecha, výška stien, typ]
const KST = [[2393, 16422, '#f6f5f0', '#4b4744', 8.6, 'sanktus'], [5779, 11911, '#ead9b2', '#3b3d42', 7.6, 'stan'], [5810, 11944, '#ecd694', '#43474c', 5.6, 'ihla'], [9055, 8741, '#e3cb9b', '#6d5b50', 4.6, 'nic'], [9574, 5776, '#f0e2bd', '#50545a', 7.8, 'zvon'], [10092, 1307, '#f7f6f2', '#55585e', 12, 'dve', [10171, 1301]], [10259, 1197, '#efe8d6', '#5b5f60', 12, 'katedrala'], [10098, 1074, '#f1e3bf', '#8d4a38', 10, 'sanktus'], [9697, 1164, '#ece7da', '#6b7a72', 10, 'kupola'], [10066, 4018, '#e9dcc0', '#7a4a3c', 7, 'zvon'], [9251, 2098, '#ece5d0', '#6f7071', 6, 'sanktus']];
function vezeKS(b, G, W, face, wall, S, R) {
  const { C, y0, lo } = S, w = W[0], t = S.KS[5], TM = CC(['#33363b', '#6a4436', '#5f8f7c', '#4a4e54']), ang = Math.atan2(G.s, G.c), D = S.DB || w;
  const ring = (x, z, r1, h1, r2, h2, K, m = 8) => { for (let i = 0; i < m; i++) { const A = i * 2 * Math.PI / m + Math.PI / m + ang, B2 = A + 2 * Math.PI / m, P = (r, t, y) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r]; if (r2 < .02) face(P(r1, A, h1), P(r1, B2, h1), [x, h2, z], K); else { face(P(r1, A, h1), P(r1, B2, h1), P(r2, B2, h2), K); face(P(r1, A, h1), P(r2, B2, h2), P(r2, A, h2), K) } } }, profil = (x, z, y, L, K, m) => { for (let i = 0; i < L.length - 1; i++) ring(x, z, L[i][0], y + L[i][1], L[i + 1][0], y + L[i + 1][1], K, m) };
  const kriz = (x, z, y, k = 1) => { prism(w, x, z, .06 * k, y - .3, y + 1.6 * k, ZLATA); for (const s of [-1, 1]) prism(w, x + G.c * .28 * s * k, z + G.s * .28 * s * k, .06 * k, y + .9 * k, y + 1.03 * k, ZLATA) };
  const telo = (x, z, a, y1, y2, hod = 1) => { kocka(w, face, [x, z], G, a, a, y1, y2, C); for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2, ux = G.c * Math.cos(t) - G.s * Math.sin(t), uz = G.s * Math.cos(t) + G.c * Math.sin(t), F = { x: x + uz * a, z: z - ux * a, ux, uz, nx: uz, nz: -ux }; obx(D, F, -a * .32, a * .32, y2 - 3.2, y2 - 1, 0, .06, LUVR); for (let e = 0; e < 5; e++) obx(D, F, -a * .32, a * .32, y2 - 3.1 + e * .43, y2 - 2.95 + e * .43, 0, .12, WHT); for (const s of [-1, 1]) obx(D, F, s * a - .22, s * a + .22, y1, y2, 0, .1, WHT); if (hod) { obx(D, F, -a * .36, a * .36, y2 - 5, y2 - 5 + a * .72, 0, .07, CIFER); obx(D, F, -.05, .05, y2 - 5 + a * .36, y2 - 5 + a * .64, .07, .1, TMA); obx(D, F, -.05, a * .24, y2 - 5 + a * .32, y2 - 5 + a * .41, .07, .1, TMA) } obx(D, F, -a * .16, a * .16, y1 + (y2 - y1) * .3, y1 + (y2 - y1) * .3 + 1.8, 0, .05, LUVR); obx(D, F, -a - .14, a + .14, y2 - .38, y2, 0, .18, WHT) } };
  const IHLA = (a, h) => [[a * 1.52, 0], [a * .95, h * .13], [.01, h]], ZVON = (a, h) => [[a * 1.55, 0], [a * 1.4, h * .14], [a * 1.3, h * .3], [a * .95, h * .46], [a * .5, h * .58], [a * .24, h * .74], [.01, h]], CIB = (a, h) => [[a * 1.52, 0], [a * 1.25, h * .16], [a * .8, h * .28], [a * .42, h * .38], [a * .42, h * .52], [a * .74, h * .6], [a * .6, h * .72], [a * .2, h * .84], [.01, h]];
  // vežu dať na koniec s rovným priečelím (menej lomov pôdorysu), svätyňa býva oblá
  const cnt = [R.A0, R.A1].map(a => { const p = R.pt(a, R.vm); return b.x.reduce((s, x, i) => s + (Math.hypot(x - p[0], b.z[i] - p[1]) < R.wd * .7 ? 1 : 0), 0) }), K6 = S.KS[6], e = K6 ? (Math.hypot(...R.pt(R.A0, R.vm).map((v, i) => v - K6[i])) < Math.hypot(...R.pt(R.A1, R.vm).map((v, i) => v - K6[i])) ? 0 : 1) : cnt[0] <= cnt[1] ? 0 : 1, sg = e ? -1 : 1, E = e ? R.A1 : R.A0, V = (d, c = 0) => R.pt(E + sg * d, R.vm + c);
  if (t === 'nic') return; if (t === 'sanktus') { for (const [d, k] of [[R.r0 + (R.r1 - R.r0) * (e ? .2 : .8), 1], [R.r0 + (R.r1 - R.r0) * (e ? .75 : .25), 1.35]]) { const p = R.pt(d, R.vm), y = R.y - .5; ring(...p, .95 * k, y, .95 * k, y + 2.3 * k, TM[1]); profil(...p, y + 2.3 * k, CIB(.8 * k, 3.6 * k), TM[1]); kriz(...p, y + 5.9 * k, .8) } return }
  if (t === 'stan') { const p = [S.KS[0] + 5, S.KS[1] - 1], l = R.wd * .52; profil(...p, S.top + .02, [[l, 0], [l * .42, 1.9], [l * .17, 4.2], [.12, 7.4]], S.rk, 16); kriz(...p, S.top + 7.2, 1.9); return }
  if (t === 'kupola') { const p = R.pt((R.A0 + R.A1) / 2, R.vm), r = R.wd * .33, y = S.top + 1.2; ring(...p, r, y - 1.5, r, y + 3.4, C, 20); profil(...p, y + 3.4, [[r * 1.06, 0], [r * 1.0, r * .32], [r * .84, r * .62], [r * .56, r * .86], [r * .2, r * .99], [r * .16, r * .99 + 1.4], [.01, r * .99 + 2.6]], TM[2], 20); kriz(...p, y + 6 + r * .99); const g = V(2.6); telo(...g, 2.4, y0, lo + 25); profil(...g, lo + 25, [[3.5, 0], [.01, 2.4]], TM[2], 8); kriz(...g, lo + 27.4); return }
  if (t === 'dve') { const a = Math.min(2.7, R.wd * .19); for (const s of [-1, 1]) { const g = V(a, s * (R.wd / 2 - a)); telo(...g, a, y0, lo + 21); profil(...g, lo + 21, IHLA(a, 11), TM[3]); kriz(...g, lo + 32) } return }
  const a = t === 'ihla' ? 1.55 : Math.max(2.1, Math.min(3.1, R.wd * .2)), hv = lo + (t === 'ihla' ? 11.5 : t === 'katedrala' ? 27 : 17), g = V(a - .3); telo(...g, a, y0, hv, t !== 'ihla'); const H = t === 'ihla' ? 9 : t === 'katedrala' ? 10 : 6.4; profil(...g, hv, t === 'ihla' ? IHLA(a, H) : t === 'katedrala' ? CIB(a, H) : ZVON(a, H), t === 'katedrala' ? TM[2] : TM[0]); kriz(...g, hv + H); if (t === 'katedrala') { const p = R.pt(R.r0 + (R.r1 - R.r0) * (e ? .2 : .8), R.vm); ring(...p, 1, R.y - .5, 1, R.y + 1.8, TM[2]); profil(...p, R.y + 1.8, CIB(.9, 4), TM[2]); kriz(...p, R.y + 5.8, .8) }
}
function kocka(w, face, p, G, a, b2, y0, y1, K) { const c = [[-a, -b2], [a, -b2], [a, b2], [-a, b2]].map(([u, v]) => [p[0] + u * G.c - v * G.s, p[1] + u * G.s + v * G.c]); for (let i = 0; i < 4; i++) { const s = c[i], e = c[(i + 1) % 4], l = Math.hypot(e[0] - s[0], e[1] - s[1]), N = [(e[1] - s[1]) / l, 0, -(e[0] - s[0]) / l], A = [s[0], y0, s[1]], B2 = [e[0], y0, e[1]], C2 = [e[0], y1, e[1]], D2 = [s[0], y1, s[1]]; w.tri(A, B2, C2, N, T0, T0, T0, K); w.tri(A, C2, D2, N, T0, T0, T0, K) } const t = c.map(q => [q[0], y1, q[1]]); face(t[0], t[1], t[2], FLAT); face(t[0], t[2], t[3], FLAT) }
// Kostolná veža: lodžie zvonov, hodiny, helmica a kríž. Stojí na konci lode oproti svätyni.
function veza(b, G, W, face, wall, S, yr, along = true) {
  const { C, q, y0, lo, cx, cz } = S, w = W[0], M0 = G.L[0], big = G.A > 170; if (!M0) { helma(cx, cz, 1.1, yr - 1.5, yr + 2.2, 2.8); return }
  function helma(x, z, a, y1, y2, hh, st = q() < .55 ? 1 : 0, K = KOV[q() * KOV.length | 0]) {
    kocka(w, face, [x, z], G, a, a, y1, y2, C); const ring = (r1, h1, r2, h2) => { for (let i = 0; i < 8; i++) { const A = i * Math.PI / 4 + Math.PI / 8 + Math.atan2(G.s, G.c), B2 = A + Math.PI / 4, P = (r, t, y) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r]; if (r2 < .02) face(P(r1, A, h1), P(r1, B2, h1), P(0, 0, h2), K); else { face(P(r1, A, h1), P(r1, B2, h1), P(r2, B2, h2), K); face(P(r1, A, h1), P(r2, B2, h2), P(r2, A, h2), K) } } };
    if (st) { ring(a * 1.5, y2, a * 1.25, y2 + hh * .16); ring(a * 1.25, y2 + hh * .16, a * .8, y2 + hh * .3); ring(a * .8, y2 + hh * .3, a * .42, y2 + hh * .42); prism(w, x, z, a * .34, y2 + hh * .4, y2 + hh * .58, C); ring(a * .62, y2 + hh * .57, a * .46, y2 + hh * .72); ring(a * .46, y2 + hh * .72, 0, y2 + hh) } else { ring(a * 1.5, y2, a * .95, y2 + hh * .18); ring(a * .95, y2 + hh * .18, 0, y2 + hh * 1.1) }
    const yk = y2 + hh * (st ? 1 : 1.1); prism(w, x, z, .06, yk - .3, yk + 1.5, ZLATA); for (const s of [-1, 1]) prism(w, x + G.c * .28 * s, z + G.s * .28 * s, .06, yk + .85, yk + .97, ZLATA);
    for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2, ux = G.c * Math.cos(t) - G.s * Math.sin(t), uz = G.s * Math.cos(t) + G.c * Math.sin(t), F = { x: x + uz * a, z: z - ux * a, ux, uz, nx: uz, nz: -ux }, D = S.DB || w; if (y2 - y1 > 6) { obx(D, F, -a * .34, a * .34, y2 - 3.1, y2 - .9, 0, .06, LUVR); for (let e = 0; e < 5; e++) obx(D, F, -a * .34, a * .34, y2 - 3 + e * .42, y2 - 2.86 + e * .42, 0, .12, WHT); obx(D, F, -a * .4, a * .4, y2 - 5.1, y2 - 5.1 + a * .8, 0, .07, CIFER); obx(D, F, -.05, .05, y2 - 5.1 + a * .4, y2 - 5.1 + a * .72, .07, .1, TMA); obx(D, F, -.05, a * .26, y2 - 5.1 + a * .36, y2 - 5.1 + a * .45, .07, .1, TMA); obx(D, F, -a * .16, a * .16, y1 + (y2 - y1) * .32, y1 + (y2 - y1) * .32 + 1.7, 0, .05, LUVR) } obx(D, F, -a - .12, a + .12, y2 - .35, y2, 0, .16, WHT) }
  }
  const { u0, u1, v0, v1 } = M0, vm = (v0 + v1) / 2, um = (u0 + u1) / 2, wd = along ? v1 - v0 : u1 - u0, E = along ? [[u0, vm], [u1, vm]] : [[um, v0], [um, v1]]; if (!big) { const p = G.P(...(along ? [u0 + (u1 - u0) * .22, vm] : [um, v0 + (v1 - v0) * .22])); helma(p[0], p[1], .75, yr - 1.6, yr + 1.1, 2.2); return }
  const cnt = E.map(e => { const p = G.P(...e); return b.x.reduce((a, x, i) => a + (Math.hypot(x - p[0], b.z[i] - p[1]) < wd * .75 ? 1 : 0), 0) }); const nr = E.map(e => { const p = G.P(...e); return near(p[0], p[1]).d }); let e = Math.abs(cnt[0] - cnt[1]) > 2 ? cnt[0] < cnt[1] ? 0 : 1 : nr[0] <= nr[1] ? 0 : 1, a = Math.max(1.9, Math.min(3, wd * .21)), sg = e ? -1 : 1, p = null;
  for (const m of G.L.slice(1)) { const mu = (m.u0 + m.u1) / 2, mv = (m.v0 + m.v1) / 2, W2 = m.u1 - m.u0, H2 = m.v1 - m.v0; for (const i of [0, 1]) if (along ? Math.abs(mv - vm) < wd * .2 && H2 < wd * .7 && H2 > 3 && (i ? m.u1 > u1 + 1 : m.u0 < u0 - 1) : Math.abs(mu - um) < wd * .2 && W2 < wd * .7 && W2 > 3 && (i ? m.v1 > v1 + 1 : m.v0 < v0 - 1)) { a = Math.min(3.1, (along ? H2 : W2) / 2 + .1); p = along ? [i ? m.u1 - a : m.u0 + a, mv] : [mu, i ? m.v1 - a : m.v0 + a] } }
  const two = Math.hypot(cx - 10207, cz - 1287) < 30, hv = Math.max(yr + 3.5, lo + (G.A > 420 ? 23 : 17)), pos = p || (along ? [E[e][0] + sg * (a - .15), vm] : [um, E[e][1] + sg * (a - .15)]);
  if (two) for (const s of [-1, 1]) { const g = G.P(...(along ? [pos[0], vm + s * (wd / 2 - a)] : [um + s * (wd / 2 - a), pos[1]])); helma(g[0], g[1], a, y0, yr + 3, 11, 0, KOV[1]) } else { const g = G.P(...pos); helma(g[0], g[1], a, y0, hv, G.A > 420 ? 9 : 7) }
}
function napisy(L, ox, oz) {      // všetky nápisy v časti mapy v jednej textúre
  if (!L.length) return null; const n = Math.min(64, L.length), H = Math.max(2, 2 ** Math.ceil(Math.log2(Math.ceil(n / 2)))) * 64, D = new Buf();
  const t = tex(1024, H, g => { g.fillStyle = '#888'; g.fillRect(0, 0, 1024, H); g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < n; i++) { const s = L[i], x = i % 2 * 512, y = (i >> 1) * 64; g.fillStyle = s.bg; g.fillRect(x, y, 512, 64); g.save(); g.beginPath(); g.rect(x, y, 512, 64); g.clip(); g.translate(x + 256, y + 34); const asp = s.w / s.h, f = 512 / 64 / asp; g.scale(f, 1); let z = 46; do g.font = `700 ${z}px Overpass,Arial,sans-serif`; while (g.measureText(s.t).width > 512 / f * .92 && (z -= 2) > 10); g.fillStyle = s.fg; g.fillText(s.t, 0, 0); g.restore() } });
  for (let i = 0; i < n; i++) { const s = L[i], ux = s.nz, uz = -s.nx, u = i % 2 / 2 + .002, v = 1 - (i >> 1) * 64 / H - 1 / H, dv = 62 / H, P = (a, y) => [s.x + ux * a * s.w / 2, s.y + y * s.h / 2, s.z + uz * a * s.w / 2], N = [s.nx, 0, s.nz], A = P(-1, -1), B2 = P(1, -1), C2 = P(1, 1), D2 = P(-1, 1); D.tri(A, B2, C2, N, [u, v - dv], [u + .496, v - dv], [u + .496, v]); D.tri(A, C2, D2, N, [u, v - dv], [u + .496, v], [u, v]) }
  const m = new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: night * .75, roughness: .6 }), me = D.mesh(m, ox, oz); me.userData.tx = t; return me;
}
function prism(w, x, z, q, a, b, k) { const c = [[-q, -q], [q, -q], [q, q], [-q, q]]; for (let i = 0; i < 4; i++) { const p = c[i], s = c[(i + 1) % 4], N = [(p[0] + s[0]) / 2 / q, 0, (p[1] + s[1]) / 2 / q], A = [x + p[0], a, z + p[1]], B2 = [x + s[0], a, z + s[1]], C2 = [x + s[0], b, z + s[1]], D = [x + p[0], b, z + p[1]], u = [.004, .004]; w.tri(A, B2, C2, N, u, u, u, k); w.tri(A, C2, D, N, u, u, u, k) } }

// ---------- okolie budov: protihlukové steny, múry, ploty, parkoviská, námestia, ihriská, komíny, stožiare ----------
const OKR = new Map(), okr = (x, z) => { const k = key(x / CH | 0, z / CH | 0); let o = OKR.get(k); if (!o) OKR.set(k, o = { s: [], p: [], t: [], f: [], c: [] }); return o };
function rozdelOkolie() {
  for (const o of M.OB || []) { const n = (o.length - 2) / 2; if (o[0] < 4) { for (let i = 0; i < n - 1; i++) { const ax = o[2 + i * 2], az = o[3 + i * 2], dx = o[4 + i * 2] - ax, dz = o[5 + i * 2] - az, l = Math.hypot(dx, dz), m = Math.max(1, Math.round(l / (o[0] === 3 ? 2.4 : 3.6))); if (l < .3) continue; for (let k = 0; k < m; k++) okr(ax + dx * (k + .5) / m, az + dz * (k + .5) / m).s.push([o[0], o[1] / 10, ax + dx * k / m, az + dz * k / m, ax + dx * (k + 1) / m, az + dz * (k + 1) / m, ax * 3 + az | 0]) } } else { const X = [], Z = []; let cx = 0, cz = 0; for (let i = 0; i < n; i++) { X.push(o[2 + i * 2]); Z.push(o[3 + i * 2]); cx += o[2 + i * 2] / n; cz += o[3 + i * 2] / n } okr(cx, cz).p.push([o[0], o[1] / 10, X, Z]) } }
  for (const t of [...(M.TR || []), ...(typeof STAV !== 'undefined' ? STAV.stromy : [])]) okr(t[0], t[1]).t.push(t); for (const t of M.FO || []) okr(t[0], t[1]).f.push(t); for (const t of M.KO || []) okr(t[0], t[1]).c.push(t);
}
const vPark = (x, z) => { if (typeof STAV !== 'undefined' && STAV.vDl(x, z)) return true; const o = OKR.get(key(x / CH | 0, z / CH | 0)); if (o) for (const p of o.p) if (p[0] !== 7) { const b = p.b || (p.b = [Math.min(...p[2]), Math.max(...p[2]), Math.min(...p[3]), Math.max(...p[3])]); if (x > b[0] && x < b[1] && z > b[2] && z < b[3] && vnutri(p[2], p[3], x, z)) return true } return false };
const vIhr = (x, z) => { const o = OKR.get(key(x / CH | 0, z / CH | 0)); if (o) for (const p of o.p) if (p[0] !== 7 && p[0] !== 5) { const b = p.b || (p.b = [Math.min(...p[2]), Math.max(...p[2]), Math.min(...p[3]), Math.max(...p[3])]); if (x > b[0] && x < b[1] && z > b[2] && z < b[3] && vnutri(p[2], p[3], x, z)) return true } return false };
const vnutri = (X, Z, x, z) => { let k = false; for (let i = 0, j = X.length - 1; i < X.length; j = i++) if ((Z[i] > z) !== (Z[j] > z) && x < (X[j] - X[i]) * (z - Z[i]) / (Z[j] - Z[i]) + X[i]) k = !k; return k };
function plocha(D, X, Z, lift, us, K) {      // plocha kopírujúca terén
  const s = X.map((x, i) => new T.Vector2(x, Z[i])), V = (x, z) => [x, hAt(x, z) + lift, z], st = T.ShapeUtils.triangulateShape(s, []).map(t => t.map(i => [s[i].x, s[i].y])); let g = 0; while (st.length && g++ < 9000) { const t = st.pop(); let e = 0, m = 0; for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (l > m) { m = l; e = i } } if (m > 5.5) { const a = t[e], b = t[(e + 1) % 3], c = t[(e + 2) % 3], q = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; st.push([a, q, c], [q, b, c]); continue } D.tri(V(...t[0]), V(...t[1]), V(...t[2]), UP, [t[0][0] / us, t[0][1] / us], [t[1][0] / us, t[1][1] / us], [t[2][0] / us, t[2][1] / us], K) }
}
const PHS = [['#1f5a3c', '#cdbb84'], ['#7fae7c', '#b9bd8c'], ['#4f5a50', '#6b5a48'], ['#2c6a48', '#2c6a48']].map(CC), MUR = CC(['#b9b4a8', '#cfc6b2', '#a9a49a', '#d9d0bd', '#9a8f80']), PLT = CC(['#4a5a4e', '#5a6066', '#3c4046', '#6b7a6e']), POVR = CC(['#5f9a4a', '#b5623c', '#4a7f9a']);
function* okolie(I, J, ch, ox, oz, add, inst) {
  const o = OKR.get(key(I, J)); if (!o) return; const D = new Buf(), B2 = new Buf(), PK = new Buf(), PV = new Buf(), IH = new Buf(), hd = []; let q = 0;
  for (let [k, h, x0, z0, x1, z1, id] of o.s) {
    [x0, z0] = odZast(x0, z0); [x1, z1] = odZast(x1, z1);
    if (++q % 60 === 0) yield; const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; if (l < .2 || near(mx, mz).d < .25 || near(x0, z0).d < .1 || onPad(mx, mz, .5)) continue; const ux = dx / l, uz = dz / l, ya = hAt(x0, z0), yb = hAt(x1, z1), y = Math.min(ya, yb), F = { x: x0, z: z0, ux, uz, nx: uz, nz: -ux }, F2 = { x: x1, z: z1, ux: -ux, uz: -uz, nx: -uz, nz: ux };
    if (k === 3) { hd.push([mx, mz, Math.atan2(-dz, dx), h]); continue }
    if (k === 0) { const id2 = z0 > 3400 ? 1 : z0 > 2885 ? 0 : z0 > 2690 ? 2 : 0, P = PHS[id2], t = y + h; for (const f of [F, F2]) { obx(D, f, 0, l, y - .6, y + .75, 0, .09, MUR[0]); obx(D, f, 0, l, y + .75, t, 0, .06, P[0]); obx(D, f, 0, l, y + h * .6, y + h * .6 + .42, .06, .075, P[1]); if (id2 < 2 && (mx + mz | 0) % 9 < 5) obx(D, f, 0, l, y + h * .84, y + h * .84 + .3, .06, .075, P[1]); obx(D, f, -.1, .1, y - .5, t + .12, 0, .14, GATE) } }
    else if (k === 1) { const K = MUR[Math.abs(id) % 5], t = Math.max(ya, yb) + h; for (const f of [F, F2]) { obx(D, f, 0, l, y - .5, t, 0, .12, K); obx(D, f, 0, l, t, t + .08, 0, .17, SLAB) } }
    else { const K = PLT[Math.abs(id) % 4], P = [[x0, ya + .08, z0], [x1, yb + .08, z1], [x1, yb + h, z1], [x0, ya + h, z0]], N = [uz, 0, -ux], n = Math.max(1, Math.round(l / 3)), bl = near(mx, mz).d < 14, mi = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, A = mi(P[0], P[1], a), B = mi(P[0], P[1], b), C2 = mi(P[3], P[2], b), E = mi(P[3], P[2], a), U = [[a * l / 1.4, 0], [b * l / 1.4, 0], [b * l / 1.4, 1], [a * l / 1.4, 1]], v0 = B2.p.length / 3, d0 = D.p.length / 3; B2.tri(A, B, C2, N, U[0], U[1], U[2], K); B2.tri(A, C2, E, N, U[0], U[2], U[3], K); if (!i) prism(D, x0, z0, .045, ya - .3, ya + h + .06, K); if (bl) obx(D, F, a * l, b * l, y - .3, Math.max(ya, yb) + .18, -.08, .08, MUR[0]); const p = [[B2, v0, B2.p.length / 3]]; if (D.p.length / 3 > d0) p.push([D, d0, D.p.length / 3]); krehka(ch.kre ||= [], (A[0] + B[0]) / 2, (A[2] + B[2]) / 2, ux, uz, l / n / 2, h, 4, p) } }
    const nx = uz * .1, nz = -ux * .1, X = [x0 + nx, x1 + nx, x1 - nx, x0 - nx], Z = [z0 + nz, z1 + nz, z1 - nz, z0 - nz]; ch.cols.push({ x: X, z: Z, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), t: 2, yt: Math.max(ya, yb) + h + .4, kr: k > 1 ? 1 : 0 });
  }
  yield; const lp = [], bn = [], kv = [], volno = (x, z, r) => !ch.cols.some(c => x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r);
  ch.pk ||= [];
  for (const [k, sf, X, Z] of o.p) {
    yield; if (k === 7) continue; if (k === 4) plocha(PK, X, Z, .055, 8); else if (k === 5) plocha(PV, X, Z, .09, 3.2); else plocha(IH, X, Z, .07, 6, POVR[sf]);
    let bl = 0, c = 1, s = 0; const n = X.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = X[j] - X[i], b = Z[j] - Z[i], l = Math.hypot(a, b); if (l > bl) { bl = l; c = a / l; s = b / l } } let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let i = 0; i < n; i++) { const u = X[i] * c + Z[i] * s, v = -X[i] * s + Z[i] * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v) } const W = (u, v) => [u * c - v * s, u * s + v * c], cara = (a, b, w, K) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * w, nz = (b[0] - a[0]) / l * w, m = Math.ceil(l / 3); for (let i = 0; i < m; i++) { const P = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p = P(i / m), r = P((i + 1) / m), Q = [[p[0] + nx, p[1] + nz], [p[0] - nx, p[1] - nz], [r[0] - nx, r[1] - nz], [r[0] + nx, r[1] + nz]].map(e => [e[0], hAt(e[0], e[1]) + .1, e[1]]); IH.tri(Q[0], Q[1], Q[2], UP, T0, T0, T0, K); IH.tri(Q[0], Q[2], Q[3], UP, T0, T0, T0, K) } };
    if (k === 4) {      // státia: dvojrady s uličkou 6 m
      const H = v1 - v0, rows = []; if (H < 4) { for (let u = u0 + 3; u < u1 - 2.5; u += 6) { const p = W(u, (v0 + v1) / 2); if (near(p[0], p[1]).d > .9) ch.pk.push([p[0], p[1], Math.atan2(c, s), Math.abs(u * 7 + v0) | 0]) } continue } if (H < 10) rows.push([v0 + 2.6, 1]); else for (let v = v0 + 2.6, i = 0; v < v1 - 2.4; i++) { rows.push([v, i % 2 ? -1 : 1]); v += i % 2 ? 5 : 11 }
      for (const [v, d] of rows) for (let u = u0 + 1.6, e = 0; u < u1 - 1.4; u += 2.6, e++) { const p = W(u, v), a = W(u - 1.2, v - 2.3), b = W(u + 1.2, v + 2.3), a2 = W(u + 1.2, v - 2.3), b2 = W(u - 1.2, v + 2.3); if (![a, b, a2, b2].every(t => vnutri(X, Z, t[0], t[1])) || near(p[0], p[1]).d < 2.3 || nearP(p[0], p[1]).d < 1 || !volno(p[0], p[1], 1.6)) continue; cara(W(u - 1.3, v - 2.4), W(u - 1.3, v + 2.4), .055, WHT); ch.pk.push([p[0], p[1], Math.atan2(-s * d, c * d), Math.abs((u * 13 | 0) + e * 7 + (v | 0))]); if (e % 40 === 0) yield }
    } else if (k === 6) { const m = 1.2, A = W(u0 + m, v0 + m), B = W(u1 - m, v0 + m), C2 = W(u1 - m, v1 - m), E = W(u0 + m, v1 - m); if (u1 - u0 < 140 && [A, B, C2, E].every(p => vnutri(X, Z, p[0], p[1]))) { for (const [a, b] of [[A, B], [B, C2], [C2, E], [E, A], [W((u0 + u1) / 2, v0 + m), W((u0 + u1) / 2, v1 - m)]]) cara(a, b, .07, WHT); if (sf !== 1 && u1 - u0 > 22) for (const e of [-1, 1]) { const g = W(e < 0 ? u0 + m : u1 - m, (v0 + v1) / 2), w = u1 - u0 > 70 ? 3.66 : 1.5, y = hAt(g[0], g[1]), F = { x: g[0], z: g[1], ux: -s, uz: c, nx: c * -e, nz: s * -e }; obx(D, F, -w - .06, -w + .06, y - .2, y + 2.1, -.06, .06, WHT); obx(D, F, w - .06, w + .06, y - .2, y + 2.1, -.06, .06, WHT); obx(D, F, -w, w, y + 2, y + 2.12, -.06, .06, WHT) } } }
    else for (let u = u0 + 4, e = 0; u < u1; u += 9, e++) for (let v = v0 + 4, f = 0; v < v1; v += 9, f++) { const p = W(u, v); if (!vnutri(X, Z, p[0], p[1]) || near(p[0], p[1]).d < 1.6 || !volno(p[0], p[1], 1.4)) continue; const a = -Math.atan2(s, c); ((e + f) % 3 === 0 ? lp : (e + f) % 3 === 1 ? bn : kv).push([p[0], p[1], a + (e % 2) * 1.57]) }
  }
  add(D.mesh(mats.prop, ox, oz), 1); add(B2.mesh(mats.bar, ox, oz)); add(PK.mesh(mats.park, ox, oz)); add(PV.mesh(mats.walk, ox, oz)); add(IH.mesh(mats.ihr, ox, oz)); yield;
  if (hd.length) { const me = new T.InstancedMesh(geo.fence[2], mats.prop, hd.length); hd.forEach(([x, z, a, h], i) => { me.setMatrixAt(i, at(x - ox, hAt(x, z), z - oz, 1, h / 1.15, 1, a)); me.setColorAt(i, tmp.setHSL(.22, .15, .8)); krehka(ch.kre ||= [], x, z, Math.cos(a), -Math.sin(a), 1.25, h, 4, [[me, i]], { zel: 1 }) }); me.position.set(ox, 0, oz); me.frustumCulled = false; add(me, 1); (ch.kry ||= []).push({ s: me, t: 1 }) }
  inst(geo.hlamp, mats.prop, lp, 1); inst(geo.lavic, mats.prop, bn, 1); inst(geo.kvet, mats.prop, kv, 1);
  const st = o.c.filter(c => c[2] === 2 && near(c[0], c[1]).d > 1); inst(geo.pylon, mats.prop, st.map(c => [c[0], c[1], (c[0] * 7 | 0) % 6]), 1);
  const P = []; for (const [x, z, k, h] of o.c) if (k === 3) { // silá starej cementárne s vysokou murovanou nadstavbou
      const y = hAt(x, z), g = '#b4aea2', ux = -.24, uz = .97, ry = Math.atan2(ux, uz); for (let i = -2; i < 3; i++) for (const s of [0, 1]) { const px = x + ux * i * 5.9 + uz * s * 5.9, pz = z + uz * i * 5.9 - ux * s * 5.9; P.push([new T.CylinderGeometry(2.9, 2.9, h, 18), g, at(px - ox, y + h / 2 - .5, pz - oz)]); for (const e of [.25, .5, .75]) P.push([new T.CylinderGeometry(2.96, 2.96, .16, 18), '#9c968a', at(px - ox, y + h * e, pz - oz)]) }
      const cx = x + uz * 2.95 - ox, cz = z - ux * 2.95 - oz, bx = (w, hh, l, K, dy) => P.push([new T.BoxGeometry(w, hh, l).rotateY(ry), K, at(cx, y + dy, cz)]); bx(11.6, .5, 29.6, '#a39d91', h - .3); bx(7.4, 3.6, 29, '#c0baac', h + 1.7); const s = new T.Shape(); s.moveTo(-4.1, 0); s.lineTo(-3.2, 1.5); s.lineTo(0, 2.6); s.lineTo(3.2, 1.5); s.lineTo(4.1, 0); P.push([new T.ExtrudeGeometry(s, { depth: 29.8, bevelEnabled: false }).translate(0, 0, -14.9).rotateY(ry), '#7f7a70', at(cx, y + h + 3.45, cz)]); for (let i = -4; i < 5; i++) for (const sd of [-1, 1]) P.push([new T.BoxGeometry(.12, 1.4, 1.5).translate(sd * 3.72, 0, i * 3).rotateY(ry), '#3a4146', at(cx, y + h + 1.9, cz)])
    } else if (k < 2) { const y = hAt(x, z), n = k ? 1 : Math.max(3, Math.round(h / 9)), r = k ? 4 : Math.max(.9, Math.min(4.5, h * .035)); for (let i = 0; i < n; i++) { const e = i / n, r0 = k ? r : r * (1 - e * .4), r1 = k ? r : r * (1 - (i + 1) / n * .4), hh = k ? 8 : h; P.push([new T.CylinderGeometry(r1, r0, hh / n, 16), k ? '#c9cdcf' : h > 55 && i > n * .5 && (n - i) % 2 ? '#c03a30' : h < 45 ? '#9c5a44' : '#cfcac0', at(x - ox, y - .5 + hh * (i + .5) / n, z - oz)]) } } for (const [x, z, r] of o.f) { const y = hAt(x, z); if (near(x, z).d < r + .4) continue; P.push([new T.CylinderGeometry(r, r, .55, 24, 1, true), '#bdb8ac', at(x - ox, y + .3, z - oz)], [new T.TorusGeometry(r, .14, 6, 26).rotateX(Math.PI / 2), '#cfcabe', at(x - ox, y + .58, z - oz)], [new T.CylinderGeometry(r * .98, r * .98, .05, 24), '#4f93a8', at(x - ox, y + .44, z - oz)], [new T.CylinderGeometry(.22, .34, 1.1, 10), '#bdb8ac', at(x - ox, y + .8, z - oz)], [new T.CylinderGeometry(r * .42, .1, .22, 14), '#c9c4b8', at(x - ox, y + 1.4, z - oz)]); for (let i = 0; i < 7; i++) { const a = i * .9; P.push([new T.CylinderGeometry(.012, .05, 1.1, 4), '#dcecf2', at(x - ox + Math.cos(a) * .22 * r, y + 1.35, z - oz + Math.sin(a) * .22 * r)]) } ch.cols.push({ x: [x - r, x + r, x + r, x - r], z: [z - r, z - r, z + r, z + r], x0: x - r, x1: x + r, z0: z - r, z1: z + r, t: 9 }) }
  if (P.length) { const m = new T.Mesh(merge(P), mats.prop); m.position.set(ox, 0, oz); add(m, 1) } yield;
}
function geoOkolie() {
  const box = (x, y, z) => new T.BoxGeometry(x, y, z), C = (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n);
  geo.hlamp = merge([[C(.05, .08, 3.4), '#2f3338', at(0, 1.7, 0)], [C(.13, .16, .5), '#2f3338', at(0, .2, 0)], [C(.2, .13, .42, 6), '#e9e2c8', at(0, 3.6, 0)], [new T.ConeGeometry(.27, .22, 6), '#2f3338', at(0, 3.92, 0)]]);
  geo.lavic = merge([...[-.7, .7].flatMap(x => [[box(.07, .45, .42), '#4a4f54', at(x, .22, 0)], [box(.07, .5, .06), '#4a4f54', at(x, .68, -.2)]]), ...[-.14, 0, .14].map(z => [box(1.8, .04, .11), '#9a6a3e', at(0, .47, z)]), ...[.66, .84].map(y => [box(1.8, .11, .04), '#9a6a3e', at(0, y, -.2)])]);
  geo.kvet = merge([[C(.62, .5, .55, 12), '#a9a397', at(0, .27, 0)], ...Array.from({ length: 16 }, (_, i) => [new T.IcosahedronGeometry(.17 + i % 3 * .03, 0), ['#4f7a3a', '#d2365a', '#5f8a44', '#e9a02e'][i % 4], at(Math.cos(i * 2.4) * .36, .62 + i % 4 * .05, Math.sin(i * 2.4) * .36)])]);
  const L = [], K = '#9aa2a6', tyc = (a, b, r) => { const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), m = new T.Matrix4().compose(new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()), new T.Vector3(1, 1, 1)); L.push([C(r, r, l, 4), K, m]) }, w = y => 2.4 * (1 - y / 30) + .35, R = [0, 5, 10, 14, 18, 21, 24, 28];
  for (let i = 0; i < R.length - 1; i++) { const a = w(R[i]), b = w(R[i + 1]); for (const [p, s] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { tyc([p * a, R[i], s * a], [p * b, R[i + 1], s * b], .07); const n = [-s, p]; tyc([p * a, R[i], s * a], [n[0] * b, R[i + 1], n[1] * b], .04) } } for (const [y, e] of [[19, 6], [23, 4.6], [26.5, 3.4]]) for (const s of [-1, 1]) { tyc([0, y + 1, 0], [s * e, y, 0], .06); tyc([0, y - .5, 0], [s * e, y, 0], .06); tyc([s * e, y, 0], [s * e, y - 1.4, 0], .05) } geo.pylon = merge(L);
}
function matsOkolie(S, po, wall) {
  mats.park = S({ map: tex(512, 512, (g, w, h) => { g.fillStyle = '#5c5d5f'; g.fillRect(0, 0, w, h); grain(g, w, h, .15, 70000, 1.1); grain(g, w, h, .05, 160, 34) }), roughness: .95, ...po, polygonOffsetFactor: -.5 });
  mats.ihr = S({ map: tex(256, 256, (g, w, h) => { g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, w, h); grain(g, w, h, .16, 26000, 1.6) }), vertexColors: true, roughness: .95, ...po, polygonOffsetFactor: -2 });
  // okno s rámom, záclonou a žalúziou
  const okno = (g, x, y, w, h, em, lit, o) => {
    if (em) { if (lit) { g.fillStyle = o.lt || '#ffc46b'; g.fillRect(x, y, w, h); g.fillStyle = '#ffe3ae'; g.fillRect(x + w * .08, y + h * .08, w * .36, h * .84); g.fillStyle = '#000'; for (let i = 1; i < o.n; i++) g.fillRect(x + w * i / o.n - 3, y, 6, h) } return }
    const f = o.f || '#fbfaf6'; g.fillStyle = '#0003'; g.fillRect(x - 7, y - 5, w + 16, h + 16); g.fillStyle = f; g.fillRect(x - 7, y - 7, w + 14, h + 14); const q = g.createLinearGradient(x, y, x + w * .7, y + h); q.addColorStop(0, '#7c98a8'); q.addColorStop(.42, '#33454f'); q.addColorStop(1, '#4c626e'); g.fillStyle = q; g.fillRect(x, y, w, h);
    if (o.c) { g.fillStyle = 'rgba(238,236,228,.5)'; g.fillRect(x, y, w * .2, h); g.fillRect(x + w * .8, y, w * .2, h); g.fillStyle = 'rgba(238,236,228,.22)'; g.fillRect(x + w * .2, y, w * .6, h * .5) } if (o.b) { g.fillStyle = '#dcd8cc'; g.fillRect(x, y, w, h * o.b); g.fillStyle = '#0002'; for (let i = 0; i < h * o.b; i += 7) g.fillRect(x, y + i, w, 2) }
    g.fillStyle = f; for (let i = 1; i < o.n; i++) g.fillRect(x + w * i / o.n - 3.5, y, 7, h); if (o.t) g.fillRect(x, y + h * o.t - 3, w, 6); g.fillStyle = '#ffffff26'; g.beginPath(); g.moveTo(x, y + h * .7); g.lineTo(x + w * .45, y); g.lineTo(x + w * .62, y); g.lineTo(x, y + h * .95); g.fill(); g.fillStyle = '#a9a396'; g.fillRect(x - 11, y + h + 7, w + 22, 6);
  };
  mats.w0 = wall(1, (g, s, em, l, r, i) => { const b = i < 8, c = i % 4; okno(g, s * .3, s * .26, s * .4, s * .42, em, l, { n: c === 1 ? 3 : 2, f: b ? (c > 1 ? '#6b4a32' : '#54402f') : '#fbfaf6', c: c !== 2, b: c === 3 ? .45 : i === 9 ? .25 : 0 }) });
  mats.w1 = wall(2, (g, s, em, l, r, i) => { const c = i % 4; if (!em) { g.strokeStyle = '#0000001c'; g.lineWidth = 3; g.strokeRect(0, 0, s, s) } if (c === 2) { const gl = i === 6 || i === 10; if (em) { if (l) { g.fillStyle = '#d99a4a'; g.fillRect(s * .12, s * .16, s * .76, s * .42) } return } g.fillStyle = '#3a3f43'; g.fillRect(s * .05, s * .05, s * .9, s * .9); g.fillStyle = '#b9b2a4'; g.fillRect(s * .09, s * .09, s * .82, s * .82); g.fillStyle = '#0005'; g.fillRect(s * .05, s * .05, s * .9, s * .14); okno(g, s * .16, s * .2, s * .42, s * .36, 0, 0, { n: 2, c: 1 }); okno(g, s * .66, s * .2, s * .18, s * .62, 0, 0, { n: 1 }); g.fillStyle = '#f1eee6'; g.fillRect(s * .03, s * .6, s * .94, s * .36); g.fillStyle = '#0002'; g.fillRect(s * .03, s * .6, s * .94, 4); for (let k = 1; k < 4; k++) g.fillRect(s * (.03 + .235 * k), s * .6, 3, s * .36); if (gl) { g.fillStyle = 'rgba(150,180,195,.55)'; g.fillRect(s * .05, s * .06, s * .9, s * .54); g.fillStyle = '#fbfaf6'; for (let k = 0; k < 5; k++) g.fillRect(s * (.05 + .22 * k), s * .06, 5, s * .54) } return } const w = c === 3 ? .4 : .62; okno(g, s * (.5 - w / 2), s * .22, s * w, s * .5, em, l, { n: c === 3 ? 2 : 3, c: i % 3 !== 0, b: i % 5 === 1 ? .35 : 0 }) });
  mats.w3 = wall(4, (g, s, em, l, r, i) => { const x = s * .04, y = s * .08, w = s * .92, h = s * .82; if (em) { g.fillStyle = '#e8c890'; g.fillRect(x, y, w, h); g.fillStyle = '#fff3d6'; g.fillRect(x + 8, y + 10, w - 16, h * .2); g.fillStyle = '#7a5a30'; for (let k = 0; k < 4; k++) g.fillRect(x + 14 + k * w / 4, y + h * .5, w * .16, h * .4); return } g.fillStyle = '#4a5056'; g.fillRect(x - 6, y - 6, w + 12, h + 12); const q = g.createLinearGradient(x, y, x + w, y + h); q.addColorStop(0, '#9db4c0'); q.addColorStop(.4, '#3a4a54'); q.addColorStop(1, '#66757c'); g.fillStyle = q; g.fillRect(x, y, w, h); g.globalAlpha = .5; for (let k = 0; k < 7; k++) { g.fillStyle = ['#c9503f', '#d9b24a', '#4a7fa0', '#e8e4d8', '#5a9a5e'][(r() * 5) | 0]; g.fillRect(x + 8 + k * w / 7, y + h * (.55 + r() * .15), w / 9, h * .28) } g.globalAlpha = 1; g.fillStyle = '#ffffff30'; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + w * .5, y); g.lineTo(x + w * .75, y); g.lineTo(x + w * .25, y + h); g.fill(); g.fillStyle = '#4a5056'; g.fillRect(x + w / 2 - 4, y, 8, h); g.fillRect(x, y + h * .2, w, 6); if (i % 4 === 1) { g.fillRect(x + w * .5, y + h * .2, 9, h * .8); g.fillRect(x + w - 9, y, 9, h); g.fillStyle = '#e8e8e4'; g.fillRect(x + w * .56, y + h * .55, 5, h * .16) } });
  mats.w4 = wall(5, (g, s, em, l, r, i) => { const w = .38, x = s * (.5 - w / 2), y = s * .2, h = s * .54; if (!em) { g.fillStyle = '#ffffffcc'; g.fillRect(x - 20, y - 18, s * w + 40, h + 40); g.fillStyle = '#0000001a'; g.fillRect(x - 20, y + h + 20, s * w + 40, 5); g.fillStyle = '#fff'; g.fillRect(x - 28, y - 32, s * w + 56, 16); g.fillStyle = '#0002'; g.fillRect(x - 28, y - 16, s * w + 56, 4) } okno(g, x, y, s * w, h, em, l, { n: 2, t: .3, c: i % 2, f: i < 8 ? '#fbfaf6' : '#8a7a66' }) });
  mats.w5 = wall(6, (g, s, em, l, r, i) => { const c = i % 4, ar = i > 7; const obl = (x, y, w, h) => { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath() }; if (!em) { g.fillStyle = '#0000000d'; for (let k = 0; k < 6; k++) g.fillRect(0, k * s / 6, s, 3) } if (ar) { const x = s * .13, w = s * .74, y = s * .14, h = s * .86; if (em) { g.fillStyle = l ? '#e0a860' : '#3a2a16'; obl(x, y, w, h); g.fill(); return } g.fillStyle = '#ffffffb0'; obl(x - 14, y - 14, w + 28, h + 14); g.fill(); g.fillStyle = '#2c2a28'; obl(x, y, w, h); g.fill(); g.save(); obl(x, y, w, h); g.clip(); if (c === 1) { g.fillStyle = '#5e3d25'; g.fillRect(x, y, w, h); g.fillStyle = '#0004'; for (let k = 1; k < 7; k++) g.fillRect(x + w * k / 7, y, 4, h); g.fillRect(x + w / 2 - 3, y, 6, h) } else { g.fillStyle = '#5b7684'; g.fillRect(x + w * .12, y + h * .22, w * .76, h * .66); g.fillStyle = '#c9a45e88'; g.fillRect(x + w * .18, y + h * .5, w * .3, h * .3); g.fillStyle = '#6b4a30'; g.fillRect(x + w * .48, y + h * .2, 8, h * .7); g.fillRect(x + w * .1, y + h * .86, w * .8, h * .14); g.fillStyle = '#0005'; g.fillRect(x, y, w * .12, h) } g.restore() } else if (c === 2) { if (em) return; g.fillStyle = '#ffffffb0'; g.fillRect(s * .3, s * .16, s * .4, s * .84); g.fillStyle = '#5a3c26'; g.fillRect(s * .34, s * .2, s * .32, s * .8); g.fillStyle = '#0003'; g.fillRect(s * .37, s * .26, s * .11, s * .3); g.fillRect(s * .52, s * .26, s * .11, s * .3); g.fillRect(s * .37, s * .62, s * .11, s * .3); g.fillRect(s * .52, s * .62, s * .11, s * .3) } else okno(g, s * .32, s * .28, s * .36, s * .42, em, l, { n: 2, t: .3, f: '#6b5238' }) });
  mats.w6 = wall(7, (g, s, em, l, r, i) => { if (em) { if (l) { g.fillStyle = '#d9e2e0'; g.fillRect(s * .03, s * .22, s * .94, s * .48) } return } g.fillStyle = '#00000014'; g.fillRect(0, 0, s, 5); g.fillStyle = '#5a6268'; g.fillRect(0, s * .2, s, s * .52); const q = g.createLinearGradient(0, s * .2, s, s * .72); q.addColorStop(0, '#86a6b8'); q.addColorStop(.5, '#38505e'); q.addColorStop(1, '#6d8c9c'); g.fillStyle = q; for (let k = 0; k < 3; k++) g.fillRect(s * (.02 + k * .325), s * .22, s * .305, s * .48); if (i % 3 === 0) { g.fillStyle = '#dcd8ccc0'; g.fillRect(s * .345, s * .22, s * .305, s * .2) } });
  mats.roof = S({ side: T.DoubleSide, map: tex(512, 512, (g, w, h) => { const r = rng(9); g.fillStyle = '#e2e2e2'; g.fillRect(0, 0, w, h); for (let y = 0; y < 12; y++) for (let x = 0; x < 16; x++) { const X = x * 32, Y = y * h / 12, v = 205 + r() * 48 | 0, q = g.createLinearGradient(X, 0, X + 32, 0); q.addColorStop(0, `rgb(${v * .72 | 0},${v * .72 | 0},${v * .72 | 0})`); q.addColorStop(.35, `rgb(${v},${v},${v})`); q.addColorStop(.8, `rgb(${v * .9 | 0},${v * .9 | 0},${v * .9 | 0})`); q.addColorStop(1, `rgb(${v * .62 | 0},${v * .62 | 0},${v * .62 | 0})`); g.fillStyle = q; g.fillRect(X, Y, 32, h / 12 + 1); g.fillStyle = '#0005'; g.fillRect(X, Y, 32, 4) } grain(g, w, h, .1, 16000, 1.6) }), vertexColors: true, roughness: .98 });
}
// ---------- autobusové zastávky: označník, prístrešok, nástupište a skutočné zálivy ----------
const zast = [], zasW = new Map(), zasB = new Map();
const blizko = (x, z) => { if (!zasB.size) for (const o of zast) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = key((o.x / 40 | 0) + i, (o.z / 40 | 0) + j); if (!zasB.has(k)) zasB.set(k, []); zasB.get(k).push(o) } return zasB.get(key(x / 40 | 0, z / 40 | 0)) || [] };
// steny a ploty obídu prístrešok zozadu, stromy doň nevrastajú
function odZast(x, z) { for (const o of blizko(x, z)) { if (!+o.sh) continue; const dx = x - o.cx, dz = z - o.cz, s = dx * o.fx + dz * o.fz, a = dz * o.fx - dx * o.fz, m = o.ed + 6.1; if (s > -20 && s < 9 && a > o.hw && a < m) return [x - o.fz * (m - a), z + o.fx * (m - a)] } return [x, z] }
const vPristr = (x, z) => blizko(x, z).some(o => +o.sh && Math.hypot(x - o.sx, z - o.sz) < 3.9);
// Bod na ceste v metri d; za koncom pokračuje najrovnejšou ďalšou cestou
function poz(w, d) {
  let s = 1; for (let g = 0; g < 8; g++) {
    const L = w.l[w.l.length - 1]; if (d >= 0 && d <= L) { const p = naCeste(w, d), i = p[4], t = (d - w.l[i]) / (w.l[i + 1] - w.l[i] || 1); return [p[0], p[1], p[2] * s, p[3] * s, w.y[i] + (w.y[i + 1] - w.y[i]) * t, w] }
    const f = d > L, e = f ? w.x.length - 1 : 0, o = f ? d - L : -d, k = f ? e - 1 : 1; let ux = w.x[e] - w.x[k], uz = w.z[e] - w.z[k]; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; const a = nodeAt(w, e); let bc = .86, B0 = null; for (let i = 0; i < a.length; i += 2) { const v = ways[a[i]], j = a[i + 1]; if (v === w || v.b === 4 || Math.abs(v.w - w.w) > 4.2) continue; for (const q of [-1, 1]) if (v.x[j + q] !== undefined) { const dx = v.x[j + q] - v.x[j], dz = v.z[j + q] - v.z[j], c = (dx * ux + dz * uz) / (Math.hypot(dx, dz) || 1); if (c > bc) { bc = c; B0 = [v, j, q] } } }
    if (!B0) return null; s *= B0[2] * (f ? 1 : -1); w = B0[0]; d = w.l[B0[1]] + o * B0[2];
  } return null;
}
function zastavky() {
  const zar = (w, r) => { const e = w.w / 2 + 9; for (let i = 0; i < w.x.length - 1; i++) { slot(key((w.x[i] + w.x[i + 1]) / 2 / CH | 0, (w.z[i] + w.z[i + 1]) / 2 / CH | 0)).r.push([w.id, i]); for (let a = Math.max(0, (Math.min(w.x[i], w.x[i + 1]) - e) / HC | 0); a <= (Math.max(w.x[i], w.x[i + 1]) + e) / HC; a++) for (let b = Math.max(0, (Math.min(w.z[i], w.z[i + 1]) - e) / HC | 0); b <= (Math.max(w.z[i], w.z[i + 1]) + e) / HC; b++) { const k = key(a, b); let h = hash.get(k); if (!h) hash.set(k, h = []); h.push(w.id, i) } } };
  for (const [la, lo, h, sh, by] of [[49.09289, 18.63923, 179, 1], [49.10568, 18.64592, 201, 3], [49.11669, 18.65504, 44, 0], [49.11733, 18.65629, 239, 2], [49.13267, 18.68873, 122, 4], [49.1486, 18.72888, 138, 4], [49.16192, 18.72363, 167, 2], [49.17397, 18.72273, 46, 0], [49.18865, 18.73373, 11, 6], [49.19404, 18.73448, 178, 4], [49.19841, 18.73413, 342, 6], [49.19928, 18.73355, 163, 5], [49.20415, 18.73296, 7, 4], [49.20501, 18.73292, 182, 5], [49.2133, 18.73142, 179, 0, 1]]) {
    const r = h * Math.PI / 180, fx = Math.sin(r), fz = -Math.cos(r), x = (lo - 18.6) * 72803 + fx * 24 - fz * 6, z = (49.235 - la) * 111200 + fz * 24 + fx * 6; let bd = 16, B0 = null; for (const q of M.ZS || []) { const l = Math.hypot(q[0] * M.u - x, q[1] * M.u - z); if (l < bd) { bd = l; B0 = q } } if (!B0) { console.warn('zastavka', la, lo); continue } B0[3] = sh; if (by) B0[4] = by }
  for (const [a, b, ni, sh, bay] of M.ZS || []) {
    const x = a * M.u, z = b * M.u, seen = new Set(); let bd = 17, R0 = null;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const h = hash.get(key((x / HC | 0) + i, (z / HC | 0) + j)); if (h) for (let k = 0; k < h.length; k += 2) { const id = h[k] * 4096 + h[k + 1]; if (seen.has(id)) continue; seen.add(id); const w = ways[h[k]], i = h[k + 1]; if (w.b < 1 || w.b > 3 || w.br || w.rb || w.bay) continue; const dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], l = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((x - w.x[i]) * dx + (z - w.z[i]) * dz) / l / l)), ox = x - w.x[i] - dx * t, oz = z - w.z[i] - dz * t, c = Math.hypot(ox, oz), r = -ox * dz + oz * dx > 0, e = c - w.w / 2 + (w.one && !r ? 14 : 0); if (e < bd) { bd = e; R0 = { w, d: w.l[i] + l * t, dir: r || w.one ? 1 : -1, c, i, bad: w.one && !r } } } }
    if (!R0 || R0.bad) continue; const { w, d, dir, c } = R0, hw = w.w / 2, P = s => { const p = poz(w, d + s * dir); return p && [p[0], p[1], p[2] * dir, p[3] * dir, p[4], p[5]] }, p0 = P(0); let zl = bay === 2 ? c - hw > 5.4 && c - hw < 13 && w.b < 3 : bay === 1; if (zast.some(q => q.w === w && q.dir === dir && Math.abs(q.d - d) < 25)) continue;
    if (zl) {      // záliv: nábeh 14 m, 16 m rovno, výjazd 13 m
      const X = [], Z = [], Y = [], u0 = [[-28, 0], [-24.5, .25], [-21, .5], [-17.5, .75], [-14, 1], [-10, 1], [-6, 1], [-2, 1], [2, 1], [5.2, .75], [8.5, .5], [11.8, .25], [15, 0]]; for (const [s, k] of u0) { const p = P(s); if (!p || p[5].br) { zl = false; break } const o = hw - 1.75 + 3.3 * k; X.push(p[0] - p[3] * o); Z.push(p[1] + p[2] * o); Y.push(p[4]); if (k === 1) { const e = hw + 3.2, ex = p[0] - p[3] * e, ez = p[1] + p[2] * e, h = near(ex, ez, 1, p[5]); if (h.d < .2 && h.w !== w && !h.w.bay && h.w.b !== 4 && !(bay === 1 && h.w.b === 3) || onRail(ex, ez) || onPad(ex, ez, .5)) { zl = false; break } } }
      if (zl) { const q = { x: X, z: Z, y: Float32Array.from(Y), t: 4, b: 4, bay: w.b, one: true, n: 1, w: 3.5, sp: 0, rb: false, br: false, fl: 0, fw: 0, sv: 3, bk: new Float32Array(X.length), id: ways.length }; prepWay(q); ways.push(q); zar(q) }
    }
    const ed = hw + (zl ? 3.3 : 0), o = { x: p0[0] - p0[3] * (ed + .55), z: p0[1] + p0[2] * (ed + .55), fx: p0[2], fz: p0[3], w, d, dir, o: zl ? hw + 1.62 : Math.max(0, hw - 1.6), cx: p0[0], cz: p0[1], y: p0[4], hw, ed, bay: zl, nm: ni, sh, P }; const ps = P(-5) || p0, so = ed + Math.max(2.05, Math.min(c - ed, 3.6)); o.sx = ps[0] - ps[3] * so; o.sz = ps[1] + ps[2] * so; o.sa = Math.atan2(ps[2], ps[3]); o.sf = [ps[2], ps[3]]; zast.push(o); if (!zasW.has(w.id)) zasW.set(w.id, []); zasW.get(w.id).push(o);
  }
}
function nastupista() { for (const o of zast) { const p = o.P(-5); if (!p || nearP(p[0] - p[3] * (o.ed + .9), p[1] + p[2] * (o.ed + .9)).d < .25) continue; const X = [], Z = []; for (let s = -13; s < 2.6; s += 3) { const q = o.P(s); if (!q) continue; X.push(q[0] - q[3] * (o.ed + 1.18)); Z.push(q[1] + q[2] * (o.ed + 1.18)) } if (X.length > 2) addPav(X, Z, 2.2, 0, 1) } }// Miesta pre ploty v obci, za chodníkom, ak tam nejaký je
function ploty(w, i, fc) {
  if (w.br || sup(w, i) || typeof STAV !== 'undefined' && STAV.svojePloty && STAV.svojePloty(w)) return; const rt = pohlady(w.x[i], w.z[i]).length || pohlady(w.x[i + 1], w.z[i + 1]).length || pohlady((w.x[i] + w.x[i + 1]) / 2, (w.z[i] + w.z[i + 1]) / 2).length, len = w.l[i + 1] - w.l[i], mx = (w.x[i] + w.x[i + 1]) / 2, mz = (w.z[i] + w.z[i + 1]) / 2; if (!rt && cls(mx, mz) !== 3 && cls(mx + w.nx[i] * 14, mz + w.nz[i] * 14) !== 3 && cls(mx - w.nx[i] * 14, mz - w.nz[i] * 14) !== 3) return;
  for (const s of [-1, 1]) for (let d = Math.ceil(w.l[i] / 2.5) * 2.5; d < w.l[i + 1] - (i < w.x.length - 2 ? 0 : 1.2); d += 2.5) {
    const r = rng(w.id * 131 + (d / 27.5 | 0) * 17 + s)(), t = (d - w.l[i]) / len, nx = (w.nx[i] + (w.nx[i + 1] - w.nx[i]) * t) * s, nz = (w.nz[i] + (w.nz[i + 1] - w.nz[i]) * t) * s, l = Math.hypot(nx, nz) || 1, x = w.x[i] + (w.x[i + 1] - w.x[i]) * t, z = w.z[i] + (w.z[i + 1] - w.z[i]) * t, v = pohlad(x, z, nx / l, nz / l), zn = v && v.t != null; if (zn ? v.t < 0 : r > .62) continue; let o = w.w / 2 + 1.6; for (let k = 5; k > 0; k--) if (nearP(x + nx * (o + k), z + nz * (o + k)).d < .5) { o += k; break } const p = zaChodnik(x + nx * o, z + nz * o, nx / l, nz / l, .4);
    if (!p || Math.hypot(p[0] - x, p[1] - z) > w.w / 2 + 9 || near(p[0], p[1]).d < Math.min(1.35, Math.hypot(p[0] - x, p[1] - z) - w.w / 2 - .25) || onPad(p[0], p[1], 2) || typeof STAV !== 'undefined' && STAV.plotDomu?.(p[0], p[1])) continue; fc.push([p[0], p[1], Math.atan2(-(w.z[i + 1] - w.z[i]), w.x[i + 1] - w.x[i]), zn ? v.t : r < .3 ? 0 : r < .48 ? 1 : 2, r * 997 % 5 | 0, v]);
  }
}
const stareMesto = (x, z) => Math.hypot(x - 2576, z - 16288) < 120 || Math.hypot(x - 10163, z - 1301) < 185 || Math.hypot(x - 10290, z - 1395) < 90;
// ---------- elektrické vedenie v obciach a opravy asfaltu ----------
let elM = null;
function elStlpy(w) {      // polohy stĺpov pozdĺž cesty, oproti lampám; počítajú sa raz
  if (w.elS) return w.elS; const S = w.elS = [], L = w.l[w.l.length - 1]; if (w.b < 1 || w.b > 3 || w.bay || L < 70) return S;
  let i = 0; for (let d = 14; d < L - 6; d += 34) { while (i < w.l.length - 2 && w.l[i + 1] < d) i++; if (w.br) break; const t = (d - w.l[i]) / (w.l[i + 1] - w.l[i]), n = Math.hypot(w.nx[i], w.nz[i]) || 1, px = w.x[i] + (w.x[i + 1] - w.x[i]) * t, pz = w.z[i] + (w.z[i + 1] - w.z[i]) * t, ux = -w.nx[i] / n, uz = -w.nz[i] / n, o = w.w / 2 + .9; if (pz < 5000 || cls(px, pz) !== 3 && cls(px + ux * 14, pz + uz * 14) !== 3) continue;
    const q = zaChodnik(px + ux * o, pz + uz * o, ux, uz, .4); if (!q || near(q[0], q[1]).d < .6 || onPad(q[0], q[1], 1) || onRail(q[0], q[1]) || typeof STAV !== 'undefined' && !STAV.volno(q[0], q[1])) continue; S.push({ d, i, x: q[0], z: q[1], y: hAt(q[0], q[1]), a: Math.atan2(-uz, ux), ux, uz }) } return S
}
function elektrina(L, ox, oz, add, inst) {
  if (!elM) { elM = { dr: mats.drot = new T.LineBasicMaterial({ color: '#23262a', transparent: true, opacity: .8 }), zap: new T.MeshStandardMaterial({ color: '#25272a', roughness: 1, transparent: true, opacity: .34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }) }; geo.eStlp = merge([[new T.CylinderGeometry(.1, .16, 9.2, 7), '#6f6353', at(0, 4.3, 0)], [new T.BoxGeometry(1.7, .1, .12), '#5d5a55', at(0, 8.45, 0)], ...[-.75, 0, .75].map(x => [new T.CylinderGeometry(.045, .06, .2, 6), '#d9d6cc', at(x, 8.6, 0)]), [new T.BoxGeometry(.34, .46, .26), '#9ba0a2', at(.2, 3.2, 0)]]); geo.eBet = merge([[new T.CylinderGeometry(.11, .19, 9.2, 8), '#a9a69e', at(0, 4.3, 0)], [new T.BoxGeometry(1.7, .1, .12), '#74787a', at(0, 8.45, 0)], ...[-.75, 0, .75].map(x => [new T.CylinderGeometry(.045, .06, .2, 6), '#8a4a30', at(x, 8.6, 0)])]); if (typeof UL !== 'undefined' && UL.on) UL.stlpy(1) }
  const D = [], B = [], V = [], Z = new Buf(), dr = (a, b, s) => { const n = 7, y = t => a[1] + (b[1] - a[1]) * t - 4 * s * t * (1 - t); for (let i = 0; i < n; i++) for (const t of [i / n, (i + 1) / n]) V.push(a[0] + (b[0] - a[0]) * t - ox, y(t), a[2] + (b[2] - a[2]) * t - oz) };
  for (const [wi, i] of L) { const w = ways[wi]; if (w.b > 3 || w.b < 0) continue; const S = elStlpy(w);
    for (let k = 0; k < S.length; k++) { const p = S[k]; if (p.i !== i) continue; (wi % 3 ? D : B).push([p.x, p.z, p.a]); const q = S[k + 1]; if (q && q.d - p.d < 75) { const l = Math.hypot(q.x - p.x, q.z - p.z); for (const o of [-.75, 0, .75]) dr([p.x + p.ux * o, p.y + 8.7, p.z + p.uz * o], [q.x + q.ux * o, q.y + 8.7, q.z + q.uz * o], .35 + l * .012) } }
    // záplaty: obdĺžniky v jazdnom pruhu a zaliate praskliny
    if (w.br || sup(w, i) || w.bay || w.w < 4.5) continue; const l0 = w.l[i], l1 = w.l[i + 1], r = rng(wi * 7349 + i * 911), st = w.b === 1 ? 46 : 30; for (let d = Math.ceil(l0 / st) * st; d < l1; d += st) { const h = rng(wi * 131 + d * 17); if (h() > .55) continue; const ty = h(), ln = ty < .6 ? 1.5 + h() * 5 : 5 + h() * 9, wd = ty < .6 ? .8 + h() * 1.1 : .07, sd = h() < .5 ? -1 : 1, o0 = sd * (w.w * .25 + (h() - .5) * .7), n = Math.max(1, Math.ceil(ln / 1.5)), P = (e, u) => { const t = Math.min(1, (d + e - l0) / (l1 - l0)), nl = Math.hypot(w.nx[i], w.nz[i]) || 1, o = o0 + u + (ty < .6 ? 0 : Math.sin(e * 1.7 + d) * .12), x = w.x[i] + (w.x[i + 1] - w.x[i]) * t + w.nx[i] / nl * o, z = w.z[i] + (w.z[i + 1] - w.z[i]) * t + w.nz[i] / nl * o; return [x, hAt(x, z) + LIFT[w.b] + .012, z] }; if (d + ln > l1) continue;
      for (let k = 0; k < n; k++) { const a = P(ln * k / n, -wd / 2), b = P(ln * k / n, wd / 2), c = P(ln * (k + 1) / n, wd / 2), e = P(ln * (k + 1) / n, -wd / 2); Z.tri(a, b, c, UP, [0, 0], [1, 0], [1, 1], [1, 1, 1]); Z.tri(a, c, e, UP, [0, 0], [1, 1], [0, 1], [1, 1, 1]) } } }
  inst(geo.eStlp, mats.prop, D, 1); inst(geo.eBet, mats.prop, B, 1); if (V.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); const m = new T.LineSegments(g, elM.dr); m.position.set(ox, 0, oz); add(m) } if (Z.p.length) { const m = Z.mesh(elM.zap, ox, oz); m.renderOrder = 1; add(m) }
}
// ---------- Rajecké Teplice podľa skutočnosti (teplice.js) ----------
let POH = null; const pohlady = (x, z) => { if (typeof RTD === 'undefined') return []; if (!POH) { POH = new Map(); for (const v of RTD.p) { v.dx = Math.sin(v.a); v.dz = -Math.cos(v.a); for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { const k = key((v.x / 24 | 0) + a, (v.z / 24 | 0) + c); let L = POH.get(k); if (!L) POH.set(k, L = []); L.push(v) } } } return POH.get(key(x / 24 | 0, z / 24 | 0)) || [] };
// pohľad na tú stranu cesty, kam ukazuje n
const pohlad = (x, z, nx, nz) => { let m = 21, r = null; for (const v of pohlady(x, z)) { const d = Math.hypot(v.x - x, v.z - z); if (d < m && v.dx * nx + v.dz * nz > .6) { m = d; r = v } } return r };
// obraz hry farby prisýti, preto sú steny z fotiek o niečo bledšie
const zFotky = (h, k, sy) => { const c = new T.Color(h), g = c.r * .3 + c.g * .59 + c.b * .11; return c.setRGB(g + (c.r - g) * sy, g + (c.g - g) * sy, g + (c.b - g) * sy).multiplyScalar(k) };
const KOMIN = new T.Color('#8a6555');
function realita() {
  if (typeof RTD === 'undefined') return; for (const i in RTD.d) {
    const b = B[i], e = RTD.d[i]; if (!b) continue; const n = b.x.length, cx = b.x.reduce((a, v) => a + v) / n, cz = b.z.reduce((a, v) => a + v) / n; if (Math.hypot(cx - e.x, cz - e.z) > 16) { M.nesedi = (M.nesedi || 0) + 1; continue }
    b.re = e; if (e.k) b.wf = zFotky(e.k, .93, .78); if (e.k2) b.bf = zFotky(e.k2, 1, .7); if (e.sk) b.rc = zFotky(e.sk, 1.3, .8); if (e.a != null) b.ra = e.a;
    if (e.st) { b.s = { sedlo: 1, polvalba: 1, manzard: 1, valba: 3, stan: 3, plocha: 0, pult: 5 }[e.st]; b.pv = e.st === 'polvalba' }
    if (e.n && (b.k < 3 || b.k === 10)) { b.fl = e.n; b.h = .55 + e.n * 2.85 + (e.pk && b.s ? .35 : 0) }
  }
  // domy, ktoré z ulice nevidno: farby podľa jedného z najbližších skutočných susedov
  const S = B.filter(b => b.re && b.k === 0 && b.wf && b.re.sk); for (let i = 0; i < B.length; i++) { const b = B[i]; if (b.re && b.wf && b.re.sk || b.k !== 0 && b.k !== 8 && b.k !== 9) continue; const x = b.x[0], z = b.z[0]; if (x < 4300 || x > 7900 || z < 10300 || z > 13900) continue; const L = []; for (const q of S) { const d = Math.hypot(q.x[0] - x, q.z[0] - z); if (d < 130) L.push([d, q]) } if (!L.length) continue; L.sort((a, c) => a[0] - c[0]); const q = L[hrs(x, z)() * Math.min(5, L.length) | 0][1]; if (!b.re || !b.re.sk) b.rc = q.rc; if (b.k !== 9 && !b.wf) b.wf = q.wf }
  for (const i in RTD.c) if (ways[i] && ways[i].b === 3) ways[i].pv = RTD.c[i];
}
// domy, ktoré na mape zasahujú rohom do cesty, sa odsunú na jej okraj
function odsun() {
  let n = 0; const mer = (b, dx, dz) => { let m = 9, X = 0, Z = 0; for (let k = 0, N = b.x.length; k < N; k++) { const j = (k + 1) % N, l = Math.hypot(b.x[j] - b.x[k], b.z[j] - b.z[k]), c = Math.max(1, Math.ceil(l / 1.5)); for (let t = 0; t < c; t++) { const x = b.x[k] + (b.x[j] - b.x[k]) * t / c + dx, z = b.z[k] + (b.z[j] - b.z[k]) * t / c + dz, q = near(x, z); if (q.w && q.w.b < 4 && !q.w.br && q.d < m) { m = q.d; X = x; Z = z } } } return [m, X, Z] };
  for (const b of B) { if (b.st || b.sk || b.k === 7 || b.k === 11) continue; const [m, X, Z] = mer(b, 0, 0); if (m >= (b.re ? .3 : -.2)) continue; const e = .3, gx = near(X + e, Z).d - near(X - e, Z).d, gz = near(X, Z + e).d - near(X, Z - e).d, l = Math.hypot(gx, gz), s = .7 - m; if (l < .1 || s > 3.2) continue; const dx = gx / l * s, dz = gz / l * s; if (mer(b, dx, dz)[0] < m + .4) continue; b.x = b.x.map(v => v + dx); b.z = b.z.map(v => v + dz); n++ } return n;
}
function* build(I, J, ch) {
  const s = byChunk.get(key(I, J)), ox = (I + .5) * CH, oz = (J + .5) * CH, r = rng(I * 7919 + J * 104729), g = ch.g;
  const add = (m, sh) => { if (m) { m.castShadow = !!sh; g.add(m) } };
  const TU = []; if (s) {
    const b = { walkA: new Buf(), krb: new Buf(), res: new Buf(), srv: new Buf(), dlz: new Buf(), water: new Buf(), strk: new Buf(), kol: new Buf(), guma: new Buf(), walk: new Buf(), con: new Buf(), scr: new Buf(), bar: new Buf(), rib: new Buf() }, dk = new Buf(), posts = [], lamps = [], fc = []; b.con.rib = b.rib; let q = 0;
    for (const [wi, i] of s.r) {
      const w = ways[wi], pl = w.bay ? b.res : w.b > 2 && stareMesto(w.x[i], w.z[i]) ? b.dlz : w.pv && w.b === 3 ? b[w.pv] : w.b === 4 ? b.srv : w.b === 3 && !(w.fl & 16) ? b.res : null; if (w.b === 4 && onPad((w.x[i] + w.x[i + 1]) / 2, (w.z[i] + w.z[i + 1]) / 2)) continue; const su = sup(w, i); ribbon(pl || (d => { const k = druh(w, d); return b[k] || (b[k] = new Buf()) }), w, i, w.w, w.bay ? LIFT[w.bay] - .02 : LIFT[w.b], pl ? 12 : 9, w.br || su, b); if (w.br || su) bridge(dk, b.con, b.scr, b.bar, w, i, su, ch.cols);
      if (w.b !== 4) { const kap = (e, i) => { const r = w.tr && w.tr[e]; if (!r) return [w.x[i], w.z[i], w.w / 2]; const q = r.q, m = (q[0] + q[q.length - 1]) / 2; return [w.x[i] + w.nx[i] * m, w.z[i] + w.nz[i] * m, (q[q.length - 1] - q[0]) / 2 + w.w * .045] }; const cb = w.b === 3 ? b.res : b.r1000 || (b.r1000 = new Buf()); if (i === 0 && !(w.sv & 1)) cap(cb, ...kap(0, 0), LIFT[w.b] - .02, w.br || sup(w, 0) ? w.y[0] : undefined); if (i === w.x.length - 2 && !(w.sv & 2)) cap(cb, ...kap(1, i + 1), LIFT[w.b] - .02, w.br || sup(w, i) ? w.y[i + 1] : undefined) }
      if (w.b < 4 && !w.br) for (let d = Math.ceil(w.l[i] / 25) * 25; d < w.l[i + 1]; d += 25) {
        const t = (d - w.l[i]) / (w.l[i + 1] - w.l[i]), n = Math.hypot(w.nx[i], w.nz[i]) || 1, px = w.x[i] + (w.x[i + 1] - w.x[i]) * t, pz = w.z[i] + (w.z[i + 1] - w.z[i]) * t, sd = (d / 25 | 0) % 2 ? 1 : -1, off = (w.w / 2 + 1) * sd, x = px + w.nx[i] / n * off, z = pz + w.nz[i] / n * off;
        if (near(x, z).d < .6 || onPad(x, z, 1)) continue;
        const town = cls(px, pz) === 3 || cls(x + off * 3, z) === 3; if (town) { if (sd > 0 && w.b !== 0) { const q = zaChodnik(x, z, w.nx[i] / n * sd, w.nz[i] / n * sd, .25); if (q && near(q[0], q[1]).d > .55) lamps.push([q[0], q[1], Math.atan2(w.nz[i] * sd, -w.nx[i] * sd)]) } } else if (w.b < 3) posts.push([x, z, Math.atan2(-w.nz[i], w.nx[i])]);
      }
      if (w.b > 0 && w.b < 4) ploty(w, i, fc);
      if (++q % 40 === 0) yield;
    }
    for (const [pi, i] of s.p) { chodnik(b, pav[pi], i); if (++q % 120 === 0) yield }
    for (const [li, i] of s.l) { const w = lines[li]; if (w.t) { const W = w.t === 1 ? (w.hw + OKR_R) * 2 : 2.4; ribbon(b.water, w, i, W, .06, 8, w.t === 1, 0, [W / 1000, 1, 0]) } else { trat(b, w, i); if (w.br) bridge(dk, b.con, b.scr, b.bar, w, i, false, ch.cols) } }
    for (const k in b) { if (b[k].p.length) add(b[k].mesh(mats[k] || roadMat(k), ox, oz), k === 'con' || k === 'rib'); yield } add(dk.mesh(mats.prop, ox, oz), 1);
    const inst = (ge, m, L2, sh) => { if (!L2.length) return; const me = new T.InstancedMesh(ge, m, L2.length); L2.forEach(([x, z, a], i) => me.setMatrixAt(i, at(x - ox, hAt(x, z), z - oz, 1, 1, 1, a))); me.position.set(ox, 0, oz); me.frustumCulled = false; add(me, sh); return me };
    inst(geo.post, mats.prop, posts); inst(geo.lamp, mats.prop, lamps, 1); inst(geo.bulb, mats.lamp, lamps); yield; elektrina(s.r, ox, oz, add, inst);
    if (lamps.length) { const me = new T.Mesh(svetloNaZemi(lamps, ox, oz), mats.pool); me.position.set(ox, 0, oz); me.renderOrder = 3; ch.pool = me; ch.lmp = lamps; me.visible = night > 0; g.add(me) }
    yield;
    const W = Array.from({ length: 7 }, () => new Buf()), SG = [], RF = new Buf(), DT = new Buf(), DB = new Buf(); q = 0;
    for (const bi of s.b) { building(B[bi], W, RF, r, ch.cols, DT, DB, SG); if (++q % 12 === 0) yield }
    for (let i = 0; i < 7; i++) { add(W[i].mesh(mats['w' + i], ox, oz), 1); yield } { const me = napisy(SG, ox, oz); if (me) { ch.nap = me; add(me); (ch.sgn = ch.sgn || []).push(me) } } yield; if (typeof STAV !== 'undefined') yield* STAV.build(s.b, B, ch, ox, oz, add, I, J); yield; yield* okolie(I, J, ch, ox, oz, add, inst);
    add(RF.mesh(mats.roof, ox, oz), 1); yield; add(DB.mesh(mats.prop, ox, oz), 1); { const me = DT.mesh(mats.prop, ox, oz); if (me) { add(me, 1); (ch.near = ch.near || []).push(me) } } yield;
    for (const o of solids) if (Math.floor((o.x0 + o.x1) / 2 / CH) === I && Math.floor((o.z0 + o.z1) / 2 / CH) === J) ch.cols.push(o);
    if (typeof ZN !== 'undefined') yield* ZN.build(I, J, ch, ox, oz); yield; yield* zvStavaj(I, J, ch, ox, oz, add); yield;
    // ploty len pri rodinných domoch
    const F = [[], [], [], [], [], [], [], [], []], VJ = []; q = 0; for (const f of fc) { if (++q % 60 === 0) yield; const [x, z, , k] = f; let home = false, bad = false, hd = 28; for (const o of ch.cols) { const d = Math.max(o.x0 - x, x - o.x1, o.z0 - z, z - o.z1); if (d < 1.4 || typeof STAV !== 'undefined' && STAV.bezPl(x, z)) { bad = true; break } if (d < (f[5] && f[5].t != null ? Math.min(28, hd) : 15) && o.t === 0) { home = o; hd = d } } const v = f[5], zn = v && v.t != null; if ((home || zn) && !bad) { if (zn) { const ax = Math.cos(f[2]), az = -Math.sin(f[2]), e = (v.x - x) * ax + (v.z - z) * az; if ((v.b || v.vj) && Math.abs(e - 2.5) <= 1.25) { if (v.vj) VJ.push([x, z, ax, az, v]); if (v.b) F[4].push([x, z, f[2], 4, 0, { k: v.b, h: v.h }]) } else { F[k].push(f); if (v.pod && k !== 5 && k !== 2) F[v.st || v.pod === 1 || v.pod === true ? 6 : 7].push(f) } } else F[k].push(f); const hv = home ? Math.abs(Math.sin(home.x0 * 1.7 + home.z0 * .9)) : Math.abs(Math.sin(v.x)); if (v && v.g ? v.g[2] > 1 || v.g[2] && Math.abs(Math.sin(x * 3.1 + z * 5.7)) < .22 : hv < .3) { const ax = Math.cos(f[2]), az = -Math.sin(f[2]), sd = (v ? v.dx * -az + v.dz * ax : ((home.x0 + home.x1) / 2 - x) * -az + ((home.z0 + home.z1) / 2 - z) * ax) > 0 ? 1 : -1; for (const e of [-.84, 0, .84]) TU.push([x + ax * e - az * sd * 1.05, z + az * e + ax * sd * 1.05, .62 + hv * 1.5]) } } }
    // vjazdy do dvora: od kraja cesty cez bránu k domu
    if (typeof RTD !== 'undefined') for (const v of RTD.p) if (v.vj && !(v.t >= 0) && Math.floor(v.x / CH) === I && Math.floor(v.z / CH) === J) { pohlady(v.x, v.z); const h = near(v.x, v.z), w = h.w, i = h.i; if (!w || h.d > 4) continue; const l = w.l[i + 1] - w.l[i], ax = (w.x[i + 1] - w.x[i]) / l, az = (w.z[i + 1] - w.z[i]) / l; VJ.push([v.x - ax * 2.5 + v.dx * (w.w / 2 + 2), v.z - az * 2.5 + v.dz * (w.w / 2 + 2), ax, az, v]) }
    ch.vj = []; { const vb = {}; for (const [x, z, ax, az, v] of VJ) { const s = v.dx * -az + v.dz * ax > 0 ? 1 : -1, nx = -az * s, nz = ax * s, m = 1.35; let a = 0, e = 0; while (a > -6 && near(x + nx * a, z + nz * a).d > .1) a -= .4; if (a <= -6) continue; for (; e < 15; e += .5) { const X = x + nx * e, Z = z + nz * e; if (near(X, Z).d < 1 || ch.cols.some(o => X > o.x0 - .3 && X < o.x1 + .3 && Z > o.z0 - .3 && Z < o.z1 + .3)) break } if (e < 1) continue; ch.vj.push([x, z, nx, nz, a, e]); const b = vb[v.vj] || (vb[v.vj] = new Buf()), P = (d, u) => { const X = x + nx * d + ax * u, Z = z + nz * d + az * u; return [X, hAt(X, Z) + .07, Z] }, n = Math.ceil((e - a) / 1.2), U = u => v.vj === 'dlz' ? .5 + u / 7 : .5 + u / 5; for (let k = 0; k < n; k++) for (const [u0, u1] of [[-m, 0], [0, m]]) { const d0 = a + (e - a) * k / n, d1 = a + (e - a) * (k + 1) / n, V0 = d0 / 12, V1 = d1 / 12, A = P(d0, u0), B2 = P(d0, u1), C2 = P(d1, u1), D2 = P(d1, u0); b.tri(A, B2, C2, UP, [U(u0), V0], [U(u1), V0], [U(u1), V1]); b.tri(A, C2, D2, UP, [U(u0), V0], [U(u1), V1], [U(u0), V1]) } } for (const k in vb) if (vb[k].p.length) add(vb[k].mesh(mats[k], ox, oz)) } yield;
    F.forEach((L2, k) => { if (!L2.length) return; const me = new T.InstancedMesh(geo.fence[k], mats.prop, L2.length); L2.forEach(([x, z, a, , ci, v], i) => { const zn = v && (v.t != null || v.k); me.setMatrixAt(i, at(x - ox, hAt(x, z), z - oz, 1, k === 7 ? v.pod : zn && v.h && k !== 6 ? v.h / [1.15, 1.3, 1.2, 1.2, 1.2, 1, 1, 1, 1.2][k] : 1, 1, a)); me.setColorAt(i, k === 6 || k === 7 ? tmp.set(v && (v.spk || v.st) || '#b9b4aa') : zn && v.k && k !== 2 ? tmp.copy(zFotky(v.k, 1, .7)) : k > 2 ? tmp.set('#8d9094') : k === 2 ? v && v.dd ? tmp.setHSL(.22 + ci * .02, .2, .4) : tmp.setHSL(.2 + ci * .02, .2, .8) : k === 1 ? PLAS[ci * 2] : FCOL[ci]); { const mur = k > 4 && k < 8; krehka(ch.kre ||= [], x, z, Math.cos(a), -Math.sin(a), 1.25, k === 6 ? .5 : k === 7 ? v.pod : zn && v.h || [1.15, 1.3, 1.2, 1.2, 1.2, 1][k] || 1.2, mur ? 6 : 4, [[me, i]], { ub: mur ? .12 : .06, zel: k === 2 ? 1 : 0 }) } }); me.position.set(ox, 0, oz); me.frustumCulled = false; me.receiveShadow = true; add(me, 1); (ch.near = ch.near || []).push(me); if (k === 2) (ch.kry ||= []).push({ s: me, t: 1 }); else (ch.plo ||= []).push({ s: me, k: k > 2 ? k - 1 : k }) }); yield;
  }
  // stromy
  const P = [[], [], []], st = 13.5, col = new T.Color();
  for (let a = 0; a < CH; a += st) {
    for (let c = 0; c < CH; c += st) {
      const x = I * CH + a + r() * st, z = J * CH + c + r() * st, k = cls(x, z), v = r(), f = k === 5, v2 = r(), v3 = r();
      if (k === 6 || !f && v > (k === 3 ? .17 : k === 1 ? .004 : k === 4 ? .03 : .035)) continue;
      if (k === 3 && pohlady(x, z).some(v => v.g && Math.hypot(v.x + v.dx * 14 - x, v.z + v.dz * 14 - z) < 14)) continue; if (near(x, z).d < (f ? 3 : 2.5) || nearP(x, z).d < 1.3 || onRail(x, z) || onPad(x, z, 3)) continue;
      if (!f && ch.cols.some(o => x > o.x0 - 2.5 && x < o.x1 + 2.5 && z > o.z0 - 2.5 && z < o.z1 + 2.5)) continue;
      const h = hAt(x, z), con = f ? v2 < Math.min(.85, .35 + (h - 400) / 500) : v2 < (k === 3 ? .42 : .22); P[con ? 0 : 1].push([x, h - .15, z, (f ? 1.35 : .8) + v3 * (f ? 1.1 : .7), v * 63 % 6.28]);
    }
    if (a % 54 < 13) yield;
  }
  cintorin(I, J, ch, P, I * CH + CH / 2, J * CH + CH / 2, (m, sh) => { m.castShadow = !!sh; g.add(m) }); yield;
  { const o = OKR.get(key(I, J)); if (o) for (const [x, z, k, v] of o.t) { if (near(x, z).d < .7 || nearP(x, z).d < .1 || onRail(x, z) || onPad(x, z, 1)) continue; P[k === 1 ? 0 : 1].push([x, hAt(x, z) - (k === 2 ? 1.7 * v : .15), z, v || .8 + r() * .6, r() * 6.28]) } }
  // rastliny nestoja vo vjazde
  const voVj = (x, z) => ch.vj && ch.vj.some(([X, Z, nx, nz, a, e]) => { const d = (x - X) * nx + (z - Z) * nz; return d > a - 1 && d < e + 1 && Math.abs((x - X) * -nz + (z - Z) * nx) < 2 });
  for (const [x, z, q] of TU) if (!voVj(x, z) && near(x, z).d > .5 && nearP(x, z).d > .1 && !onPad(x, z, 1)) P[2].push([x, hAt(x, z) - .08, z, q + r() * .1, r() * 6.28]);
  if (s) for (const bi of s.b) { const b = B[bi]; if (b.k !== 0 || b.x.length < 4 || b.re) continue; const q = rng(bi * 7 + 3), n = b.x.length, cx = b.x.reduce((a, v) => a + v) / n, cz = b.z.reduce((a, v) => a + v) / n, R = Math.hypot(b.x[0] - cx, b.z[0] - cz); if (q() > .7) continue; for (let t = 0; t < 4; t++) { const a = q() * 6.28, d = R + 2 + q() * 5, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, sz = q(); if (near(x, z).d < 2 || nearP(x, z).d < 1.2 || onRail(x, z) || onPad(x, z, 3) || ch.cols.some(o => x > o.x0 - 1.8 && x < o.x1 + 1.8 && z > o.z0 - 1.8 && z < o.z1 + 1.8)) continue; if (sz < .3) { for (let e = 0; e < 3; e++) P[2].push([x + Math.cos(a + 1.57) * e * 1.3, hAt(x, z) - .1, z + Math.sin(a + 1.57) * e * 1.3, .9 + q() * .5, a + e]) } else P[sz < .7 ? 0 : 1].push([x, hAt(x, z) - .15, z, .5 + q() * .7, a]); break } }
  if (typeof RTD !== 'undefined') for (const v of RTD.p) { if (!v.g || Math.floor(v.x / CH) !== I || Math.floor(v.z / CH) !== J) continue; pohlady(v.x, v.z); const q = rng(v.x * 31 + v.z * 7 | 0), w = near(v.x, v.z).w, d0 = (w ? w.w / 2 : 3) + 3.6; let sd = q() < .5 ? -1 : 1; v.g.forEach((n, t) => { if (t === 2) return; for (let e = 0; e < n; e++) for (let c = 0; c < 6; c++) { sd = -sd; const o = sd * (2.5 + q() * 8), d = d0 + q() * (t === 3 ? 3 : 5), x = v.x + v.dx * d - v.dz * o, z = v.z + v.dz * d + v.dx * o; if (voVj(x, z) || near(x, z).d < 1.6 || nearP(x, z).d < .6 || onRail(x, z) || onPad(x, z, 2) || ch.cols.some(o => x > o.x0 - 1.6 && x < o.x1 + 1.6 && z > o.z0 - 1.6 && z < o.z1 + 1.6)) continue; if (t === 3) P[1].push([x, hAt(x, z) - .5, z, .3 + q() * .12, q() * 6.28]); else P[t].push([x, hAt(x, z) - .15, z, .5 + q() * .45, q() * 6.28]); break } }) }
  if (s && typeof DOMY !== 'undefined') for (const bi of s.b) if (B[bi].dd) for (const [t, x, z, h] of DOMY.zelen(B[bi], near, rng)) { const m = t < 2 ? 1.6 : .45; if (voVj(x, z) || near(x, z).d < (t < 2 ? 1.8 : 1) || nearP(x, z).d < .4 || onRail(x, z) || onPad(x, z, 1) || ch.cols.some(o => x > o.x0 - m && x < o.x1 + m && z > o.z0 - m && z < o.z1 + m && (o.x.length < 5 || dnu(o, x, z, m)))) continue; const k = h / [8.4, 7.6, 2.6, 2.6][t]; P[t === 3 ? 1 : t].push([x, hAt(x, z) - (t === 3 ? 1.4 * k + .3 : .1), z, k, t === 3 ? Math.abs(Math.sin(x * 7 + z)) * 6.28 : r() * 6.28]) }
  // stromy a kríky popri Rajčanke a ostatných riekach, húštiny pri moste D1
  const zel = (x, z, s2) => { if (cls(x, z) === 6 || near(x, z).d < 2.4 || onRail(x, z) || onPad(x, z, 3) || ch.cols.some(o => x > o.x0 - 2 && x < o.x1 + 2 && z > o.z0 - 2 && z < o.z1 + 2)) return; if (s && s.l.some(([li, i]) => { const w = lines[li]; if (!w.t) return false; const dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], t = Math.max(0, Math.min(1, ((x - w.x[i]) * dx + (z - w.z[i]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - w.x[i] - dx * t, z - w.z[i] - dz * t) < (w.t === 1 ? w.hw + .6 : 1.8) })) return; P[1].push([x, hAt(x, z) - (s2 < .7 ? 1.7 * s2 : .15), z, s2, r() * 6.28]) };
  if (s) for (const [li, i] of s.l) { const w = lines[li], l = w.l[i + 1] - w.l[i]; if (w.t !== 1) continue; for (let d = r() * 4; d < l; d += 4.4) for (const sd of [-1, 1]) { const v = r(), o = sd * (w.hw + 1.8 + r() * 5.5), t = d / l; if (v < .6) zel(w.x[i] + (w.x[i + 1] - w.x[i]) * t + w.nx[i] * o, w.z[i] + (w.z[i + 1] - w.z[i]) * t + w.nz[i] * o, v < .3 ? .38 + r() * .26 : .85 + r() * .7) } }
  if (s) for (const [wi, i] of s.r) { const w = ways[wi]; if (w.b === 3 || w.b === 4 || w.br || w.rb || sup(w, i)) continue; const q = rng(wi * 977 + i * 131 + 7), l = w.l[i + 1] - w.l[i]; for (const sd of [-1, 1]) for (let d = q() * 9; d < l; d += 6.5 + q() * 5) { const t = d / l, mx = w.x[i] + (w.x[i + 1] - w.x[i]) * t, mz = w.z[i] + (w.z[i + 1] - w.z[i]) * t, nl = Math.hypot(w.nx[i], w.nz[i]) || 1, town = cls(mx + w.nx[i] / nl * sd * 14, mz + w.nz[i] / nl * sd * 14) === 3, v = q(), bush = v < .5, s2 = bush ? .36 + q() * .3 : .85 + q() * .8, o = sd * (w.w / 2 + 3.4 + s2 * 2.1 + q() * (town ? 7 : 11)); if (pohlady(mx, mz).some(v => v.dd && Math.hypot(v.x - mx, v.z - mz) < 17 && (v.dx * w.nx[i] + v.dz * w.nz[i]) * sd > 0)) continue; const hu = Math.sin(mx * .023 + mz * .011) + Math.sin(mz * .027 - mx * .013) > (town || w.b === 0 || w.b === 5 ? -.35 : .75); if (hu) for (let e = 0; e < 3; e++) { const k = w.w / 2 + 5 + q() * 22, X = mx + w.nx[i] / nl * sd * k + q() * 5, Z = mz + w.nz[i] / nl * sd * k + q() * 5, z2 = q() < .35 ? .4 + q() * .3 : .8 + q() * .9; if (cls(X, Z) !== 1) zel(X, Z, z2) } if (q() > (hu ? .95 : town ? .74 : .66)) continue; zel(mx + w.nx[i] / nl * o, mz + w.nz[i] / nl * o, s2) } }
  for (const [x, z, R2, n] of HUST) if (Math.floor(x / CH) === I && Math.floor(z / CH) === J) for (let k = 0; k < n; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * R2; zel(x + Math.cos(a) * d, z + Math.sin(a) * d, .34 + r() * .34) }
  for (const [x, z, R2, n] of VRB) if (Math.floor(x / CH) === I && Math.floor(z / CH) === J) for (let k = 0; k < n; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * R2; zel(x + Math.cos(a) * d, z + Math.sin(a) * d, k % 3 ? .9 + r() * .75 : .4 + r() * .25) }
  { const D4 = [[], [], [], []]; for (const q of P[1]) { const h = q[4] * 7.31 % 1, k = q[1] < hAt(q[0], q[2]) - .3 ? 3 : h < .42 ? 0 : h < .62 ? 1 : 2; D4[k].push(q) } P.splice(1, 1, D4[0]); P.push(D4[1], D4[2], D4[3]) }
  ch.trees = P.map((L2, t) => {
    L2 = L2.filter(q => !voVode(q[0], q[2], q[3], t) && !vPristr(q[0], q[2]) && (q[5] === 9 || !vIhr(q[0], q[2])) && (typeof STAV === 'undefined' || STAV.volno(q[0], q[2]) && !(t !== 2 && q[5] !== 9 && STAV.vDl(q[0], q[2]))));
    if (!L2.length) return null;
    const mk = ge => { const m = new T.InstancedMesh(ge, ge.attributes.uv ? mats.leaf : mats.veg, L2.length); m.position.set(ox, 0, oz); return m }, n = mk([geo.con, geo.lipa, geo.tuj, geo.breza, geo.jasen, geo.ker][t]), f = mk([geo.conF, geo.decF, geo.tuj, geo.brezaF, geo.decF, geo.kerF][t]);
    n.instanceColor = new T.InstancedBufferAttribute(new Float32Array(L2.length * 3), 3);
    L2.forEach(([x, y, z, s2, a], i) => { n.setMatrixAt(i, at(x - ox, y, z - oz, s2, s2 * (.9 + (a % 1) * .3), s2, a)); t === 2 ? col.setHSL(.22 + (a % 1) * .08, .22, .36 + (a * 7 % 1) * .14) : col.setHSL(.16 + (a % 1) * .17, .2, .72 + (a * 7 % 1) * .22); n.setColorAt(i, col) });
    f.instanceMatrix = n.instanceMatrix; f.instanceColor = n.instanceColor; n.castShadow = true; n.receiveShadow = true;
    const y = hAt(ox, oz); for (const m of [n, f]) { m.frustumCulled = false; g.add(m) }
    ch.tb = new T.Sphere(new T.Vector3(ox, y, oz), 420); return { n, f, L: L2 };
  });
  ch.g.traverse(obal);
  if (ch.kre) { const e = (ch.kry || []).find(q => q.kr); for (const o of ch.kre) o.p = o.p.map(q => q.krk !== undefined ? { e, i: q.krk } : q.tb ? [q.tb.me, 0, 4] : q[0].isObject3D ? q : [q[0].me, q[1], q[2]]) }
  ch.done = true;
}
// Hromadné objekty (stĺpy, ploty, stromy) dostanú guľu okolo všetkých kusov, aby sa mimo obrazu a mimo mapy tieňov nekreslili
// bod je v pôdoryse alebo do m metrov od jeho steny
function dnu(o, x, z, m) { let d = false; const n = o.x.length; for (let i = 0, j = n - 1; i < n; j = i++) { const ex = o.x[i] - o.x[j], ez = o.z[i] - o.z[j], t = Math.max(0, Math.min(1, ((x - o.x[j]) * ex + (z - o.z[j]) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(x - o.x[j] - ex * t, z - o.z[j] - ez * t) < m) return true; if ((o.z[i] > z) !== (o.z[j] > z) && x < (o.x[j] - o.x[i]) * (z - o.z[i]) / (o.z[j] - o.z[i]) + o.x[i]) d = !d } return d }
const iO = T.Frustum.prototype.intersectsObject, gu = new T.Sphere();
T.Frustum.prototype.intersectsObject = function (o) { return o.gula ? this.intersectsSphere(gu.copy(o.gula).applyMatrix4(o.matrixWorld)) : iO.call(this, o) };
function obal(o) {
  if (!o.isInstancedMesh || o.frustumCulled) return; const a = o.instanceMatrix.array, B3 = new T.Box3(), v = new T.Vector3(), g = o.geometry; let k = 1; if (!g.boundingSphere) g.computeBoundingSphere();
  for (let i = 0; i < a.length; i += 16) { B3.expandByPoint(v.set(a[i + 12], a[i + 13], a[i + 14])); k = Math.max(k, Math.hypot(a[i], a[i + 1], a[i + 2]), Math.hypot(a[i + 4], a[i + 5], a[i + 6]), Math.hypot(a[i + 8], a[i + 9], a[i + 10])) }
  o.gula = B3.getBoundingSphere(new T.Sphere()); o.gula.radius += (g.boundingSphere.center.length() + g.boundingSphere.radius) * k + 3; o.frustumCulled = true;
}

// ---------- plánovač ----------
const Q = [], fr = new T.Frustum(), pm = new T.Matrix4(); let VR = 2300, TR = 330;
function update(px, pz, cam, ms = 5) {
  const I = Math.floor(px / CH), J = Math.floor(pz / CH), n = Math.ceil(VR / CH);
  if (update.k !== key(I, J) + VR) {
    update.k = key(I, J) + VR;
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const a = I + i, b = J + j, k = key(a, b); if (a < 0 || b < 0 || a * CH > M.wx || b * CH > M.wz || i * i + j * j > n * n + 1 || chunks.has(k)) continue; const c = { g: new T.Group(), cols: [], a, b, x: (a + .5) * CH, z: (b + .5) * CH }, sv = STAV.auta?.filter(q => Math.floor(q[0] / CH) === a && Math.floor(q[1] / CH) === b); if (sv?.length) c.pk = sv;      // STAV.auta = zaparkované autá na danom mieste: x, z, smer, kód druhu a farby
      c.it = build(a, b, c); chunks.set(k, c); scene.add(c.g); Q.push(c) }
    for (const [k, c] of chunks) if (Math.hypot(c.x - px, c.z - pz) > VR + 1100) { scene.remove(c.g); if (c.nap) { c.nap.userData.tx.dispose(); c.nap.material.dispose() } c.g.traverse(o => { if (o.geometry && !Object.values(geo).flat().includes(o.geometry)) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose() }); chunks.delete(k); const q = Q.indexOf(c); if (q >= 0) Q.splice(q, 1) }
    Q.sort((a, b) => Math.hypot(b.x - px, b.z - pz) - Math.hypot(a.x - px, a.z - pz));
  }
  padaj(); const left = fineUpdate(px, pz, ms * .6);
  const t = performance.now(); while (Q.length && performance.now() - t < ms) if (Q[Q.length - 1].it.next().done) Q.pop().ok = 1;
  if (cam) {
    fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const c of chunks.values()) { const d = Math.hypot(c.x - px, c.z - pz); if (c.near) for (const q of c.near) q.visible = d < Math.max(TR + 200, 560); if (c.sgn) for (const q of c.sgn) q.visible = d < 900; if (c.trees && !ultraV) { const v = fr.intersectsSphere(c.tb || (c.tb = new T.Sphere(new T.Vector3(c.x, 400, c.z), 420))) || d < 400; for (const t2 of c.trees) if (t2) { t2.n.visible = v && d < TR + 250; t2.f.visible = v && !t2.n.visible } } }
  }
  return Q.length + left;
}
const chunkAt = (x, z) => chunks.get(key(Math.floor(x / CH), Math.floor(z / CH)));

// ---------- búranie: ploty, kríky a malé stromy spadnú, keď do nich auto vrazí dosť rýchlo; pomalé auto zastavia ----------
// Krehká vec (ch.kre): x, z = stred, ux, uz = smer, l = polovica dĺžky (0 = ker s polomerom r), h = výška, v = najmenšia rýchlosť v m/s, ub = koľko spomalí,
// zel = zeleň, p = čo spadne: [sieť, od, po] vrcholy, [hromadná sieť, kus] alebo { e, i } = kus zelene, ktorý má v Ultre vlastnú sieť
const PADA = [], KREH = [], HMAX = 5.5, potreba = h => h > HMAX ? 1e9 : h < 2.2 ? 4 : 4 + (h - 2.2) * 1.8;      // ker od 14 km/h, stromček 5,5 m od 36 km/h, vyšší strom odolá
const krehka = (L, x, z, ux, uz, l, h, v, p, o) => { L.push({ x, z, ux, uz, l, r: 0, h, v, ub: .06, p, dole: 0, ...o }) };
const vysStr = (q, t) => { if (q.vy === undefined) { const g = [geo.con, geo.lipa, geo.tuj, geo.breza, geo.jasen, geo.ker][t]; if (!g.boundingBox) g.computeBoundingBox(); q.vy = q[1] + g.boundingBox.max.y * q[3] * (.9 + (q[4] % 1) * .3) - hAt(q[0], q[2]) } return q.vy };
function otoc(o, k) {      // zvalí všetky kusy o časť uhla k (0-1) okolo päty
  const a = o.uh * k * k, D = new T.Matrix4().makeTranslation(o.x, o.y + o.dv * k, o.z).multiply(new T.Matrix4().makeRotationAxis(new T.Vector3(o.dz, 0, -o.dx), a)).multiply(new T.Matrix4().makeTranslation(-o.x, -o.y, -o.z));
  for (const c of o.C) {
    const L = new T.Matrix4().copy(c.W).invert().multiply(D).multiply(c.W);
    if (c.P) {
      const v = new T.Vector3(), p = c.g.attributes.position, n = c.g.attributes.normal; for (let i = 0; i < c.P.length; i += 3) { v.fromArray(c.P, i).applyMatrix4(L).toArray(p.array, c.od * 3 + i); v.fromArray(c.N, i).transformDirection(L).toArray(n.array, c.od * 3 + i) }
      for (const q of [p, n]) { const u = q.updateRange, b = c.od * 3, e = b + c.P.length; if (u.count < 0) { u.offset = b; u.count = c.P.length } else { const e0 = Math.max(e, u.offset + u.count); u.offset = Math.min(u.offset, b); u.count = e0 - u.offset } q.needsUpdate = true }
    } else { L.multiply(c.M); if (c.e) { c.e.L[c.i].copy(L); if (c.e.n) { c.e.n.setMatrixAt(c.i, L); c.e.n.instanceMatrix.needsUpdate = true } } else { c.me.setMatrixAt(c.i, L); c.me.instanceMatrix.needsUpdate = true } }
  }
}
const svetM = m => { m.updateWorldMatrix(true, false); return m.matrixWorld.clone() }, kusM = (me, i) => { const M = new T.Matrix4(); me.getMatrixAt(i, M); return { me, i, M, W: svetM(me) } };
function zval(x, z, dx, dz, h, dv, C, dlho) {      // dx, dz = kam padá; na svahu ľahne na svah
  const y = hAt(x, z), o = { x, y, z, dx, dz, dv, C, T: dlho, t0: performance.now(), uh: Math.PI / 2 - Math.atan2(hAt(x + dx * h, z + dz * h) - y, h) - .03 }; PADA.push(o); return o;
}
// stromy, ktoré už ležia: Ultra si stavia vlastné siete a obrázky neskôr, Nízka tiež
function padli(c) {
  if (!c.pad) { if (c.u) c.u.pad = 1; return } const nic = (m, i) => { const a = m.geometry.attributes.ia; a.array[i * 4 + 3] = 0; a.needsUpdate = true };
  for (const p of c.pad) {
    if (c.niz && c.niz.obr) { let i = p.i; for (let k = 0; k < p.k; k++) if (c.trees[k]) i += c.trees[k].L.length; nic(c.niz.obr, i) }
    if (c.u && c.u.i) { const a = c.u.i.geometry.attributes.ia.array; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - p.x) < .02 && Math.abs(a[i + 2] - p.z) < .02) { nic(c.u.i, i / 4); break } }
    if (c.u && !c.u.pad) otoc({ ...p.o, C: vUltre(c, p.x, p.z) }, 1);
  }
  if (c.u) c.u.pad = 1;
}
const vUltre = (c, x, z) => { if (c.u) for (const n of c.u.n) if (n) { const a = n.instanceMatrix.array; for (let i = 0; i < n.count; i++) if (Math.abs(a[i * 16 + 12] - x) < .02 && Math.abs(a[i * 16 + 14] - z) < .02) return [kusM(n, i)] } return [] };
function padaj() {
  if (!PADA.length) return; const t = performance.now(); for (let i = PADA.length - 1; i >= 0; i--) { const o = PADA[i], k = Math.min(1, (t - o.t0) / o.T); otoc(o, k); if (k === 1) PADA.splice(i, 1) }
  if (typeof NIZKA !== 'undefined') NIZKA.zmena(); if (typeof UL !== 'undefined') UL.zmena();
}
// Kruh auta (x, z, rad) idúceho rýchlosťou v smerom sx, sz: čo zlomí (n, spomalenie ub, zeleň zel) a do čoho narazí pomaly (h = normála von)
function naraz(x, z, rad, py, v, sx, sz) {
  const R = { n: 0, ub: 0, zel: 0, h: null }, sl = Math.hypot(sx, sz) || 1, V = new Set(); sx /= sl; sz /= sl; for (const a of [-15, 15]) for (const b of [-15, 15]) { const c = chunkAt(x + a, z + b); if (c && c.done) V.add(c) }
  const prejdi = L => {
    for (const o of L) {
      if (o.dole) continue; const dx = x - o.x, dz = z - o.z, m = o.l + o.r + rad + .1; if (dx > m || dx < -m || dz > m || dz < -m) continue;
      const a = Math.max(-o.l, Math.min(o.l, dx * o.ux + dz * o.uz)), ex = dx - o.ux * a, ez = dz - o.uz * a, d = Math.hypot(ex, ez), q = o.r ? rad * .7 + o.r * .6 : rad + .05; if (d > q || py - hAt(o.x, o.z) > o.h) continue;
      if (v >= o.v) {
        o.dole = 1; R.n++; R.ub += o.ub; if (o.zel) R.zel++; let fx = sx, fz = sz; if (o.l) { const s = -o.uz * sx + o.ux * sz < 0 ? -1 : 1; fx = -o.uz * s; fz = o.ux * s }
        zval(o.x, o.z, fx, fz, o.h, o.zel ? .05 : .1, o.p.map(p => { if (p.e) return { e: p.e, i: p.i, M: p.e.L[p.i].clone(), W: svetM(p.e.s) }; if (p.length < 3) return kusM(p[0], p[1]); const g = p[0].geometry; return { g, od: p[1], P: g.attributes.position.array.slice(p[1] * 3, p[2] * 3), N: g.attributes.normal.array.slice(p[1] * 3, p[2] * 3), W: svetM(p[0]) } }), o.zel ? 380 : 260);
      } else if (o.h > .6 && (!R.h || q - d > R.h.d)) R.h = d > .01 ? { nx: ex / d, nz: ez / d, d: q - d } : { nx: -sx, nz: -sz, d: q };
    }
  };
  prejdi(KREH); const tu = chunkAt(x, z); for (const c of V) {
    if (c.kre) prejdi(c.kre); if (v < 4 && c === tu) continue;
    c.trees.forEach((t, k) => { if (t) for (let i = 0; i < t.L.length; i++) {
      const q = t.L[i], dx = x - q[0], dz = z - q[2]; if (dx > 4 || dx < -4 || dz > 4 || dz < -4 || q.dole) continue; const d = Math.hypot(dx, dz), pe = rad * .7 + .22 * q[3]; if (d > rad * .7 + (k === 5 ? .8 : .22) * q[3] + .05) continue;
      const h = vysStr(q, k); if (v < potreba(h)) { if (c !== tu && d < pe) R.h = { nx: dx / (d || 1), nz: dz / (d || 1), d: pe - d }; continue }      // strom presahujúci zo susedného štvorca
      if (py - hAt(q[0], q[2]) > h) continue;
      q.dole = 1; R.n++; R.zel++; R.ub += .02 + h * .03; const X = q[0] - c.x, Z = q[2] - c.z, o = zval(q[0], q[2], sx, sz, h, .05, [kusM(t.n, i), ...vUltre(c, X, Z)], 480); (c.pad ||= []).push({ x: X, z: Z, k, i, o }); padli(c);
    } });
  }
  return R;
}

// Náraz do budovy alebo stromu: vráti normálu von
function solid(x, z, rad, py, auto) {      // auto = ploty a zeleň vynechá, tie rieši naraz()
  for (const [dx, dz] of [[0, 0], [-rad * 3, 0], [rad * 3, 0], [0, -rad * 3], [0, rad * 3]]) {
    const c = chunkAt(x + dx, z + dz); if (!c || !c.done || dx + dz && c === chunkAt(x, z)) continue;
    for (const o of c.cols) if (!(auto && o.kr) && x > o.x0 - rad && x < o.x1 + rad && z > o.z0 - rad && z < o.z1 + rad && !(o.yt !== undefined && py > o.yt - .4)) {
      let ins = false, bd = 1e9, bx = 0, bz = 0; const n = o.x.length;
      for (let i = 0, j = n - 1; i < n; j = i++) { const ax = o.x[j], az = o.z[j], ex = o.x[i] - ax, ez = o.z[i] - az; if ((o.z[i] > z) !== (az > z) && x < (ax - o.x[i]) * (z - o.z[i]) / (az - o.z[i]) + o.x[i]) ins = !ins; const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))), qx = ax + ex * t, qz = az + ez * t, d = Math.hypot(x - qx, z - qz); if (d < bd) { bd = d; bx = qx; bz = qz } }
      if (ins || bd < rad) { const l = bd || 1, s = ins ? -1 : 1; return { nx: (x - bx) / l * s, nz: (z - bz) / l * s, d: ins ? bd + rad : rad - bd } }
    }
    if (!dx && !dz) for (const t of c.trees) if (t) for (const e of t.L) { if (e.dole) continue; const [tx, , tz, s] = e, d = Math.hypot(x - tx, z - tz), q = rad * .7 + .22 * s; if (d < q) return { nx: (x - tx) / (d || 1), nz: (z - tz) / (d || 1), d: q - d } }
  }
  return null;
}

// ---------- pumpy a tabule ----------
const BR = { Slovnaft: '#1c4fa1', Orlen: '#d8232a', OMV: '#0f7a4a', Shell: '#f2b90f', VOMS: '#1c74b8', 'Tankujeme!': '#e0641b', Tanker: '#23844c' };
const signs = [];
function label(txt, bg, fg, w, h, font) { const m = new T.MeshStandardMaterial({ emissive: '#ffffff', emissiveIntensity: 0, map: tex(512, Math.round(512 * h / w), (g, W, H2) => { g.fillStyle = bg; g.fillRect(0, 0, W, H2); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const L2 = [].concat(txt), s = H2 / L2.length; L2.forEach((t, i) => { let z = s * (font || L2.length > 1 ? .62 : 1.02); do g.font = `${font || 800} ${z}px Overpass,Arial,sans-serif`; while (g.measureText(t).width > W * .88 && (z -= 3) > 8); g.fillText(t, W / 2, s * (i + .54)) }); if (font) { g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(12, 12, W - 24, H2 - 24) } }), roughness: .6 }); m.emissiveMap = m.map; signs.push([m, font ? .16 : .85]); return m }
const glow = [], solids = [];
// Pumpy podľa satelitnej mapy a Street View (6/2026). Miestna sústava: X od hlavnej cesty preč, Z pozdĺž nej; ry = natočenie.
const STN = {
  VOMS: { ry: -Math.PI / 4, road: -15.4, pad: [[-8.6, 13, -44, 30], [-11.4, -8.6, 22, 36], [-8.6, -4, 30, 35], [-11.4, -8.6, -44, -30]], strip: [-10.9, -8.6, -29.6, 21.6], hide: [-9, 12, -28, 6], lit: [2, .3, 16, 8.6], y: 4.86 },
  'Tankujeme!': { ry: .2765, road: -22, pad: [[-15.4, 7, -23, 24], [-18.4, -15.4, -26, -14], [-19.4, -15.4, 14, 27]], strip: [-17.5, -15.5, -13.6, 13.6], hide: [-15, 4, -11, 7], lit: [-6.4, 0, 11, 8.4], y: 4.86, zlte: 1 },
  Orlen: { ry: -.058, road: 20.6, pad: [[-12.4, 13.6, -34, 25], [13.6, 15.8, -12.5, 25]], strip: [13.7, 15.5, -33.5, -12.6], hide: [-11, 16, -11, 20], lit: [2.9, -2.9, 23, 12.2], y: 5 },
  Shell: { ry: .951, road: 0, pad: [[-14, 12, -28, 15], [-3.6, 13, 14.9, 40.5], [-13, 12, -38, -27.9], [2, 24.5, -51, -37.9]], hide: [-13, 16, -26, 6], hide2: [0, 26, -56, -28], cist: [-17, 46, 10, 47], lit: [0, 0, 18.4, 7], y: 4.6 },
  Slovnaft: { ry: -.2386, road: -30, pad: [[-8.6, 13, -19, 10], [-14, -8.5, -23, -13.5], [-14, 7, 9.9, 17.5], [-19, -13.9, -17.8, -11.9]], cist: [-27, -8, -34, 17], hide: [-9, 16, -16, 9], lit: [0, 0, 11, 13.4], y: 4.5 } };
function makePads() {
  for (const f of M.fuel) {
    const S = STN[f[0]]; if (!S) continue; const c = Math.cos(S.ry), s = Math.sin(S.ry), W = (X, Z) => [f[1] + X * c + Z * s, f[2] - X * s + Z * c]; f[5] = W;
    const ry = (X, Z) => { const [x, z] = W(X, Z); let bd = 1e9, y = 0; for (const w of ways) if (w.b < 2 && !w.br) for (let i = 0; i < w.x.length - 1; i++) { const dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], t = Math.max(0, Math.min(1, ((x - w.x[i]) * dx + (z - w.z[i]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - w.x[i] - dx * t, z - w.z[i] - dz * t); if (d < bd) { bd = d; y = w.y[i] + (w.y[i + 1] - w.y[i]) * t } } return y };
    if (S.cist) cist.push({ x: f[1], z: f[2], c, s, q: S.cist }); S.pad.forEach(([x0, x1, z0, z1], k) => { const m = (x0 + x1) / 2, h = (x1 - x0) / 2, q = Math.min(h, (z1 - z0) / 2 - .1), a = W(m, z0 + q), b = W(m, z1 - q); pads.push({ x: f[1], z: f[2], c, s, x0, x1, z0, z1, main: !k, seg: { x0: a[0], z0: a[1], x1: b[0], z1: b[1], y0: ry(S.road, z0 + q), y1: ry(S.road, z1 - q), b0: 0, b1: 0, h: h + 1.5, r: h, p: k ? .5 : 3, pad: 1 } }) });
  }
}
const kry = []; // zeleň pri pumpách, ktorú Ultra nahradí kríkmi z listov: s = pôvodná sieť, t = 1 živý plot, 0 ker, L = miesta
function station(f) {
  const [name, x, z] = f, S = STN[name], W = f[5], g = new T.Group(), ZP = [], ZM = [], P = [], GL = [], CE = [], PL = new Map(), HP = Math.PI / 2, y = hAt(x, z), box = (a, b, c) => new T.BoxGeometry(a, b, c); g.position.set(x, y, z); g.rotation.y = S.ry; f[4] = g;
  const B2 = (x0, x1, y0, y1, z0, z1, c, L2 = P) => L2.push([box(x1 - x0, y1 - y0, z1 - z0), c, at((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)]), glass = (...a) => B2(...a, '#ffffff', GL), zem = (X, Z) => { const [a, b] = W(X, Z); return hAt(a, b) - y };
  const cyl = (a, b, r, c, n = 8, L2 = P) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); L2.push([new T.CylinderGeometry(r, r, l, n), c, new T.Matrix4().compose(new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1))]) }, hose = (p, r, c) => P.push([new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v => new T.Vector3(...v))), 11, r, 5), c]);
  // mnohouholník s rovnou strechou; o = presah von
  const poly = (pts, y0, y1, c, o = 0) => { let a = 0, cx = 0, cz = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; cx += p[0] / pts.length; cz += p[1] / pts.length }); const q = (a > 0 ? pts : [...pts].reverse()).map(p => [p[0] + Math.sign(p[0] - cx) * o, p[1] + Math.sign(p[1] - cz) * o]), V = []; q.forEach((p, i) => { const r = q[(i + 1) % q.length]; V.push(p[0], y0, p[1], p[0], y1, p[1], r[0], y1, r[1], p[0], y0, p[1], r[0], y1, r[1], r[0], y0, r[1]); V.push(p[0], y1, p[1], cx, y1, cz, r[0], y1, r[1]) }); const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(V, 3)); P.push([G, c]) };
  const krP = [], solid = (pts, t = 2, kr = 0) => { const q = pts.map(p => W(p[0], p[1])), X = q.map(p => p[0]), Z = q.map(p => p[1]); solids.push({ x: X, z: Z, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), t, kr }) }, rect = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
  // tabule: rovnaký obrázok sa kreslí naraz
  const pl = (m, w, h, X, Y, Z, r) => { const q = new T.PlaneGeometry(w, h).toNonIndexed(); q.applyMatrix4(at(X, Y, Z, 1, 1, 1, r)); if (!PL.has(m)) PL.set(m, []); PL.get(m).push(q) }, lc = {}, sign = (t, bg, fg, w, h, X, Y, Z, r) => { const k = [t, bg, w, h].join(); pl(lc[k] = lc[k] || label(t, bg, fg, w, h), w, h, X, Y, Z, r) };
  const obr = (w, h, draw, em = .16, cut) => { const m = new T.MeshStandardMaterial({ emissive: '#ffffff', emissiveIntensity: 0, map: tex(w, h, draw), roughness: .55, alphaTest: cut ? .45 : 0 }); m.emissiveMap = m.map; signs.push([m, em]); return m }, F0 = (g, s, w = 800) => { g.font = `${w} ${s}px Overpass,Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle' }, zaob = (g, a, b, w, h, r) => { g.beginPath(); g.moveTo(a + r, b); g.arcTo(a + w, b, a + w, b + h, r); g.arcTo(a + w, b + h, a, b + h, r); g.arcTo(a, b + h, a, b, r); g.arcTo(a, b, a + w, b, r); g.closePath() };
  // ostrovček so zaoblenými koncami
  const island = (X, z0, z1, zlty) => { const c = '#aeaba3', w = .62; B2(X - w, X + w, -.3, .16, z0 + w, z1 - w, c); for (const Z of [z0 + w, z1 - w]) { P.push([new T.CylinderGeometry(w, w, .46, 18), c, at(X, -.07, Z)]); if (zlty) P.push([new T.CylinderGeometry(w + .015, w + .015, .15, 18), '#d9a92a', at(X, .075, Z)]) } solid(rect(X - .6, X + .6, z0, z1)) };
  // výdajný stojan s obrazovkou, pištoľami a hadicami z oboch strán
  const disp = (X, Z, o) => {
    const hz = o.w || .64, hx = .29; B2(X - hx + .03, X + hx - .03, .16, .28, Z - hz + .03, Z + hz - .03, '#2a2d30'); B2(X - hx, X + hx, .28, .96, Z - hz, Z + hz, o.low); B2(X - hx, X + hx, .96, 1.62, Z - hz, Z + hz, o.body); B2(X - hx - .03, X + hx + .03, 1.62, 1.7, Z - hz - .02, Z + hz + .02, '#34383c'); B2(X - hx + .05, X + hx - .05, 1.7, 2.12, Z - hz, Z + hz, o.top); B2(X - hx + .02, X + hx - .02, 2.12, 2.16, Z - hz - .02, Z + hz + .02, '#c9ccce');
    for (const s of [-1, 1]) {
      const e = X + s * hx, F = (d, y0, y1, z0, z1, c) => B2(Math.min(e, e + s * d), Math.max(e, e + s * d), y0, y1, z0, z1, c); F(.015, 1.06, 1.55, Z - .25, Z + .25, '#14181b'); F(.022, 1.38, 1.5, Z - .2, Z + .2, '#a9bca2'); F(.022, 1.23, 1.34, Z - .2, Z + .2, '#a9bca2'); F(.022, 1.1, 1.19, Z - .2, Z - .02, '#7f9a86'); F(.022, 1.1, 1.19, Z + .04, Z + .2, '#565c60'); F(.012, .34, .9, Z - .24, Z + .24, o.pan || o.low);
      o.h.forEach((c, i) => { const q = Z + [-.53, -.37, .37, .53][i] * hz / .64; F(.07, .8, 1.2, q - .06, q + .06, '#1a1d1f'); F(.17, .98, 1.12, q - .032, q + .032, c); F(.13, .84, .99, q - .022, q + .022, '#22262a'); hose([[e + s * .02, 1.66, q], [e + s * .24, 1.56, q + .02], [e + s * .33, 1.02, q + .05], [e + s * .27, .5, q + .04], [e + s * .18, .44, q + .01], [e + s * .14, .62, q], [e + s * .12, .88, q]], .018, '#121416') });
      if (o.m) pl(o.m, hz * 1.7, .34, X + s * (hx - .045), 1.91, Z, s * HP)
    }
  };
  // dopravné značky a drobnosti
  const disk = { zakaz: () => obr(128, 128, (c, w) => { c.beginPath(); c.arc(64, 64, 63, 0, 7); c.fillStyle = '#f4f4f0'; c.fill(); c.beginPath(); c.arc(64, 64, 59, 0, 7); c.fillStyle = '#c8141c'; c.fill(); c.fillStyle = '#f4f4f0'; c.fillRect(20, 52, 88, 24) }, .16, 1), smer: () => obr(128, 128, c => { c.beginPath(); c.arc(64, 64, 63, 0, 7); c.fillStyle = '#f4f4f0'; c.fill(); c.beginPath(); c.arc(64, 64, 59, 0, 7); c.fillStyle = '#1c5fb8'; c.fill(); c.translate(64, 64); c.rotate(.78); c.fillStyle = '#f4f4f0'; c.fillRect(-10, -14, 20, 56); c.beginPath(); c.moveTo(0, -48); c.lineTo(32, -8); c.lineTo(-32, -8); c.fill() }, .16, 1), park: () => obr(128, 128, c => { c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#1c5fb8'; c.fillRect(5, 5, 118, 118); c.fillStyle = '#f4f4f0'; F0(c, 104); c.fillText('P', 64, 72) }) }, dm = {}, znak = (k, X, Z, r, h = 2.3, d = .62) => { const m = dm[k] = dm[k] || disk[k](), b = zem(X, Z), n = [Math.sin(r), Math.cos(r)]; if (h > 1) cyl([X, b - .2, Z], [X, b + h + d * .4, Z], .035, '#9a9fa3'); pl(m, d, d, X + n[0] * .06, b + h, Z + n[1] * .06, r); if (k !== 'park') P.push([new T.CylinderGeometry(d / 2 - .01, d / 2 - .01, .02, 20).rotateX(HP).rotateY(r), '#8d9296', at(X + n[0] * .045, b + h, Z + n[1] * .045)]); else P.push([box(d, d, .02).rotateY(r), '#8d9296', at(X + n[0] * .045, b + h, Z + n[1] * .045)]) };
  const lampa = (X, Z, h, a) => { const b = zem(X, Z), dx = Math.sin(a), dz = Math.cos(a); cyl([X, b - .2, Z], [X, b + h, Z], .075, '#9aa0a4'); cyl([X, b + h - .02, Z], [X + dx * 1.5, b + h + .3, Z + dz * 1.5], .045, '#9aa0a4'); P.push([box(.24, .1, .7).rotateY(a), '#b3b7ba', at(X + dx * 1.8, b + h + .33, Z + dz * 1.8)]); solid(rect(X - .12, X + .12, Z - .12, Z + .12)) };
  const okno = (n, a, b, y0, y1, k, c = '#f1f1ee') => { /* n: [os, súradnica, smer von] */ const [o, v, s] = n, E = (d0, d1, p, q, r0, r1, col, L2) => { const u = [v + s * d0, v + s * d1].sort((m, h) => m - h); o === 'x' ? B2(u[0], u[1], r0, r1, p, q, col, L2) : B2(p, q, r0, r1, u[0], u[1], col, L2) }; E(-.05, .05, a - .07, b + .07, y0 - .07, y1 + .07, c); E(-.05, .06, a, b, y0, y1, '#ffffff', GL); for (let i = 1; i < (k || 1); i++) { const m = a + (b - a) * i / k; E(-.05, .08, m - .035, m + .035, y0, y1, c) } };
  const regal = (o, v, s, a, b, h, cs) => { const E = (d0, d1, p, q, r0, r1, col) => { const u = [v + s * d0, v + s * d1].sort((m, k) => m - k); o === 'x' ? B2(u[0], u[1], r0, r1, p, q, col) : B2(p, q, r0, r1, u[0], u[1], col) }; for (const p of [a, b - .04]) E(.08, .5, p, p + .04, 0, h, '#4a4e52'); for (let r = 0; r < 3; r++) { const y0 = .12 + r * (h - .2) / 3; E(.08, .5, a, b, y0, y0 + .03, '#5b6064'); const n = Math.floor((b - a) / .17); for (let i = 0; i < n; i++) E(.16, .42, a + .04 + i * .17, a + .17 + i * .17, y0 + .03, y0 + .25 + (i * 7 % 3) * .03, cs[(i + r * 2) % cs.length]) } };
  const kosi = (X, Z, cs, dx, dz) => cs.forEach((c, i) => { const a = X + dx * i * .72, b = Z + dz * i * .72; B2(a - .3, a + .3, .06, .92, b - .3, b + .3, c); B2(a - .33, a + .33, .92, 1.02, b - .33, b + .33, c) });
  if (name === 'VOMS') {
    const RD = '#d2392c', WH = '#efece4';
    B2(-6.35, 10.45, 4.86, 4.9, -4.3, 4.85, '#e6e3da', CE); for (let k = 0; k < 17; k++) B2(-6.3 + k * 1.03, -6.27 + k * 1.03, 4.84, 4.87, -4.3, 4.85, '#c4c1b8', CE); B2(-6.4, 10.5, 4.9, 5.74, -4.35, 4.9, WH); B2(-6.5, 10.6, 5.74, 5.82, -4.45, 5, '#b9b7b0'); B2(-6.45, 10.55, 4.88, 4.98, -4.4, 4.95, '#dedbd2');
    // červená rúra okolo atiky, pri rohoch prerušená
    const ru = (a, b) => cyl([a[0], 5.34, a[1]], [b[0], 5.34, b[1]], .19, RD, 14); ru([-6.5, -4.05], [-6.5, 3.75]); ru([-6.5, 4.15], [-6.5, 4.98]); ru([-1.9, 4.98], [9.6, 4.98]); ru([9.95, 4.98], [10.62, 4.98]); ru([-6.5, 4.98], [-5.9, 4.98]); ru([10.6, 4.98], [10.6, -4.4]); ru([10.6, -4.42], [-6, -4.42]);
    // nápis VOMS z písmen na strane od Rajca
    const vm = obr(512, 128, (c, w, h) => { c.clearRect(0, 0, w, h); F0(c, 128, 900); c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = '#fbfaf6'; c.strokeText('VOMS', w / 2, h * .57, w * .92); c.fillStyle = '#cf2f28'; c.fillText('VOMS', w / 2, h * .57, w * .92) }, .85, 1); pl(vm, 3.3, .86, -3.95, 5.36, 5.08, 0);
    const po = obr(256, 192, (c, w, h) => { c.fillStyle = '#c8261f'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2d98a'; c.fillRect(14, 14, w - 28, h - 28); c.save(); c.beginPath(); c.rect(14, 14, w - 28, h - 28); c.clip(); c.strokeStyle = '#d9543a'; c.lineWidth = 13; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(w * .1, h * 1.35, 150 + i * 34, 0, 7); c.stroke() } c.restore(); c.fillStyle = '#b01e19'; F0(c, 38); c.fillText('VOMS karta', w / 2, 60); F0(c, 24, 700); c.fillText('tankujte výhodne', w / 2, 98) }), pr = obr(96, 384, (c, w, h) => { c.fillStyle = '#e9c12f'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8261f'; for (let i = 0; i < 6; i++) c.fillRect(8, 12 + i * 62, w - 16, 34); c.fillStyle = '#fff'; F0(c, 22); for (let i = 0; i < 6; i++) c.fillText(['KÁVA', 'OLEJE', 'DIAĽNICE', 'BAGETY', 'LPG', 'UMÝVANIE'][i], w / 2, 30 + i * 62, w - 22) }), tb = obr(128, 160, (c, w, h) => { c.fillStyle = '#f4f2ec'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8261f'; c.fillRect(0, 0, w, 46); c.fillStyle = '#fff'; F0(c, 30); c.fillText('VOMS', w / 2, 26); c.fillStyle = '#c8261f'; F0(c, 24); c.fillText('95  D', w / 2, 80); c.fillText('LPG', w / 2, 120) });
    const O = { low: '#c9cccd', body: '#e6e7e6', top: '#d2392c', pan: '#b9bcbe', h: ['#1d7a3a', '#1b1e20', '#1d7a3a', '#1b1e20'] };
    for (const X of [-3.6, 2, 7.6]) {
      island(X, -3.6, 4.3); for (const Z of [-.75, 1.45]) disp(X, Z, O); for (const Z of [-2.6, 3.3]) { B2(X - .2, X + .2, 0, 4.95, Z - .2, Z + .2, '#ebe9e2'); B2(X - .24, X + .24, .16, .5, Z - .24, Z + .24, '#c6c3bb') }
      for (const [Z, s] of [[3.52, 1], [-2.82, -1]]) { B2(X - .92, X + .92, 3.08, 4.44, Z - .05, Z + .05, '#c8261f'); pl(po, 1.7, 1.22, X, 3.76, Z + s * .06, s > 0 ? 0 : Math.PI); for (const m of [-.8, .8]) cyl([X + m, 4.4, Z], [X + m, 4.9, Z], .025, '#9a9fa3', 5) }
      for (const s of [-1, 1]) pl(pr, .36, 1.5, X + s * .21, 1.75, 3.3, s * HP); B2(X - .28, X + .28, .16, 1.58, 4.02, 4.08, '#d9d8d3'); pl(tb, .54, .68, X, 1.22, 4.09, 0); znak('smer', X, 4.04, 0, .56, .46);
    }
    // priesvitný oblúk z polykarbonátu medzi predajňou a strechou
    const N = 18, ar = k => { const a = Math.PI * k / N; return [-7.45 - Math.cos(a) * 3.3, 3.75 + 1.85 * k / N + Math.sin(a) * 3.05] }, V = [], X0 = -6.2, X1 = 6.4; for (let k = 0; k < N; k++) { const [a, b] = ar(k), [c, d] = ar(k + 1); V.push(X0, b, a, X1, b, a, X1, d, c, X0, b, a, X1, d, c, X0, d, c); for (let i = 0; i <= 12; i++) cyl([X0 + (X1 - X0) * i / 12, b, a], [X0 + (X1 - X0) * i / 12, d, c], i % 12 ? .028 : .05, '#a48f68', 5); if (k && k % 3 === 0) cyl([X0, b, a], [X1, b, a], .024, '#a48f68', 5) }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(V, 3)); G.computeVertexNormals(); g.add(new T.Mesh(G, new T.MeshStandardMaterial({ color: '#dcd9cc', transparent: true, opacity: .8, side: T.DoubleSide, roughness: .45, depthWrite: false })));
    for (const X of [X0, X1]) cyl([X, 3.75, -4.15], [X, 0, -4.15], .06, '#d8d5cb');
    // predajňa: béžové steny, červený pás pod strechou
    const sh = rect(-6.65, 2.4, -26.9, -9.48); solid(sh); poly(sh, -.8, .2, '#8d8a83', .04); poly(sh, .2, 3.6, '#e4ddcf'); poly(sh, 3.6, 3.78, '#5d5a55', .1); for (const [a, b, c, d] of [[-6.3, 2.05, -26.98, -26.88], [-6.73, -6.63, -26.55, -9.85], [2.38, 2.48, -26.55, -9.85], [-6.3, 2.05, -9.5, -9.4]]) B2(a, b, 2.98, 3.3, c, d, RD);
    for (let k = 0; k < 6; k++) okno(['x', -6.65, -1], -24.2 + k * 1.5, -23.55 + k * 1.5, 1.35, 2.5); for (const [a, b] of [[-14.4, -11.8], [-18.8, -16.2], [-24.6, -22.4]]) okno(['x', 2.4, 1], a, b, .35, 2.6, 2); okno(['z', -26.9, -1], -1, 1.2, .15, 2.5, 2); okno(['z', -9.48, 1], -4.5, -1.7, .35, 2.6, 3); okno(['z', -9.48, 1], -1.4, 1.2, .1, 2.6, 2); sign('OTVORENÉ', '#2c6e3c', '#fff', .9, .24, -.1, 2.76, -9.41, 0);
    regal('z', -9.48, 1, -6.2, -4.75, 1.3, ['#e0b21f', '#2a2c2e', '#d2392c', '#3b6fb0']); regal('z', -9.48, 1, 1.35, 2.3, 1.3, ['#e0b21f', '#c9ccce', '#3d8a4a']); P.push([new T.SphereGeometry(.5, 12, 6, 0, 7, 0, 1.1), '#8b8e90', at(-3.2, 3.78, -14)]);
    // terasa s drevenou mriežkou a stanom
    { const w = '#b9733c', w2 = '#a3602f', pan = (a, b, o, v) => { const E = (p, q, y0, y1, t = .03) => o === 'x' ? B2(v - t, v + t, y0, y1, p, q, w) : B2(p, q, y0, y1, v - t, v + t, w); for (let k = 0; k < 4; k++) o === 'x' ? B2(v - .05, v + .05, .05 + k * .16, .19 + k * .16, a, b, w2) : B2(a, b, .05 + k * .16, .19 + k * .16, v - .05, v + .05, w2); for (let h = .85; h < 1.8; h += .17) E(a, b, h, h + .03); for (let q = a; q <= b + .01; q += .17) E(q - .015, q + .015, .72, 1.82, .02); for (const q of [a, b]) E(q - .045, q + .045, 0, 1.9, .045) }; pan(-9.1, -7.4, 'x', -8.45); pan(-7.4, -5.75, 'x', -8.45); pan(-8.45, -6.6, 'z', -5.75); for (const [X, Z] of [[-8.35, -9.1], [-5.7, -9.1], [-8.35, -5.8], [-5.7, -5.8]]) cyl([X, 0, Z], [X, 2.3, Z], .035, '#d5d8da'); P.push([new T.ConeGeometry(2.45, .75, 4).rotateY(Math.PI / 4), '#cfdbe8', at(-7, 2.72, -7.45)]); for (const [a, b, c, d] of [[-8.75, -5.25, -9.2, -9.16], [-8.75, -5.25, -5.74, -5.7], [-8.75, -8.71, -9.2, -5.7]]) B2(a, b, 2.12, 2.36, c, d, '#dfe7ef'); for (const [X, Z] of [[-7.5, -8.3], [-6.4, -6.8]]) { cyl([X, 0, Z], [X, .72, Z], .03, '#2c2f32'); P.push([new T.CylinderGeometry(.38, .38, .03, 14), '#3a3d40', at(X, .73, Z)]); for (const m of [-.62, .62]) { B2(X + m - .2, X + m + .2, .42, .46, Z - .2, Z + .2, '#23262a'); B2(X + m * 1.33 - .02, X + m * 1.33 + .02, .46, .85, Z - .2, Z + .2, '#23262a'); for (const u of [-.17, .17]) for (const v of [-.17, .17]) cyl([X + m + u, 0, Z + v], [X + m + u, .42, Z + v], .015, '#23262a', 4) } } }
    // totem s cenami pri vjazde od Rajca
    { const b = zem(-2.8, 41) - .3, tm = obr(320, 1024, (c, w, h) => { c.fillStyle = '#f3f3f1'; c.fillRect(0, 0, w, h); c.save(); zaob(c, 60, 46, 200, 210, 52); c.clip(); c.fillStyle = '#a92a25'; c.fillRect(0, 0, w, 300); c.strokeStyle = '#ead9b0'; c.lineWidth = 17; for (const r of [250, 292]) { c.beginPath(); c.arc(40, 330, r, -1.5, 0); c.stroke() } c.fillStyle = '#ead9b0'; F0(c, 44); c.fillText('VOMS', 160, 214); c.restore(); [['1,451', '95'], ['1,609', 'D'], ['0,869', 'LPG']].forEach(([t, n], i) => { const q = 330 + i * 92; c.fillStyle = '#5b6064'; c.fillRect(26, q + 8, 66, 38); c.fillStyle = '#fff'; F0(c, 28); c.fillText(n, 59, q + 29); c.fillStyle = '#17090a'; c.fillRect(106, q, 188, 58); c.fillStyle = '#ff3b2c'; F0(c, 54); c.fillText(t, 200, q + 33) }); c.fillStyle = '#8b9094'; for (let i = 0; i < 4; i++) { zaob(c, 34 + i * 66, 800, 50, 44, 6); c.fill() } }, .85); B2(-4.05, -1.55, b, b + 8.1, 40.8, 41.2, '#f3f3f1'); B2(-4.42, -1.95, b + .5, b + 8.55, 40.88, 41.12, '#d2392c'); for (const s of [1, -1]) pl(tm, 2.5, 8, -2.8, b + 4.05, 41 + s * .215, s > 0 ? 0 : Math.PI); solid(rect(-4.4, -1.5, 40.7, 41.3)) }
    // kiosk s kamenným soklom, pne po kríkoch, lampy, značky
    { const b = zem(1.6, 60) - .4; B2(0, 3.2, b, b + 1.4, 58.4, 61.6, '#958f84'); B2(-.12, 3.32, b + 1.4, b + 1.55, 58.28, 61.72, '#b5652a'); B2(.15, 3.05, b + 1.55, b + 3.3, 58.55, 61.45, '#3b2a1f'); glass(.12, .2, b + 1.8, b + 2.9, 59, 61); P.push([new T.ConeGeometry(2.9, 1.3, 4).rotateY(Math.PI / 4), '#4a3428', at(1.6, b + 3.95, 60)]); solid(rect(0, 3.2, 58.4, 61.6)) }
    for (let k = 0; k < 20; k++) { const Z = -4.5 + k * 1.32, b = zem(-9.75, Z); for (let j = 0; j < 4; j++) { const a = k * 3.1 + j * 1.7, X = -9.75 + Math.cos(a) * .13, q = Z + Math.sin(a) * .16; cyl([X, b - .1, q], [X + Math.cos(a) * .09, b + .26 + (k * 7 + j * 3) % 5 * .05, q + Math.sin(a) * .09], .035 + (j % 2) * .015, '#6e5238', 5) } }
    lampa(12.6, 28, 8.2, -HP); lampa(12.6, -14, 8.2, -HP); lampa(5, -34, 8.2, Math.PI); znak('park', 12.2, 24.5, -HP, 2.2); znak('park', 12.2, 13, -HP, 2.2); znak('zakaz', -9.6, -28.7, Math.PI, 2.2);
  } else if (name === 'Tankujeme!') {
    const TE = '#b2604f', X0 = -12.2, X1 = 0, Z0 = -4.5, Z1 = 4.4; B2(X0, X1, 5.02, 5.82, Z0, Z1, TE); B2(X0 - .05, X1 + .05, 5.8, 5.9, Z0 - .05, Z1 + .05, '#8c4a3d'); B2(X0 + .06, X1 - .06, 4.98, 5.03, Z0 + .06, Z1 - .06, '#b9b5a6', CE); for (let k = 0; k < 46; k++) B2(X0 + .08 + k * .264, X0 + .16 + k * .264, 4.95, 4.99, Z0 + .06, Z1 - .06, '#98948a', CE);
    // nosníky, stĺpy pri ostrovčeku a krátke stĺpiky na streche predajne
    const NO = '#b7af98'; for (const Z of [-2.75, -1.35, 1.35, 2.75]) { B2(X0 + .3, X1 - .3, 4.74, 4.95, Z - .07, Z + .07, NO); B2(-7.37, -7.23, 4.5, 4.75, Z - .07, Z + .07, NO); B2(-1.75, -1.65, 3.6, 4.75, Z - .05, Z + .05, '#2a2c2e') } B2(-7.42, -7.18, 4.26, 4.52, -4.1, 4.1, NO);
    island(-7.3, -4.7, 4.7, 1); for (const Z of [-3.45, 3.45]) { B2(-7.45, -7.15, 0, 4.3, Z - .15, Z + .15, '#26282a'); B2(-7.5, -7.1, .16, .24, Z - .2, Z + .2, '#26282a') } for (const Z of [-1.7, 1.7]) B2(-9.9, -9.7, 4.66, 4.74, Z - .6, Z + .6, '#eceae2');
    const lg = obr(192, 192, (c, w, h) => { c.fillStyle = '#e2502a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff6e4'; c.beginPath(); c.ellipse(92, 112, 46, 50, .2, 0, 7); c.fill(); c.beginPath(); c.arc(118, 62, 26, 0, 7); c.fill(); c.fillStyle = '#f7b52c'; c.beginPath(); c.moveTo(142, 58); c.lineTo(172, 68); c.lineTo(142, 76); c.fill(); c.beginPath(); c.moveTo(48, 90); c.quadraticCurveTo(10, 50, 34, 34); c.quadraticCurveTo(40, 66, 66, 78); c.fill(); c.fillStyle = '#c3201a'; for (const [a, b] of [[102, 34], [116, 28], [130, 36]]) { c.beginPath(); c.arc(a, b, 10, 0, 7); c.fill() } c.fillStyle = '#1c1c1c'; c.beginPath(); c.arc(124, 58, 4, 0, 7); c.fill() });
    for (const [Z, s] of [[3.62, 1], [-3.62, -1]]) { B2(-7.95, -6.65, 3.02, 4.2, Z - .04, Z + .04, '#d9481f'); pl(lg, 1.16, 1.06, -7.3, 3.63, Z + s * .05, s > 0 ? 0 : Math.PI); B2(-7.8, -6.8, 2.5, 2.98, Z - .03, Z + .03, '#26282a') } znak('smer', -7.3, 3.7, 0, .8, .5);
    disp(-7.3, -.1, { w: .86, low: '#dcdedd', body: '#eceeed', top: '#f2f2f0', pan: '#c9cccd', h: ['#1d7a3a', '#1b1e20', '#1b1e20', '#1d7a3a'], m: obr(256, 64, (c, w, h) => { c.fillStyle = '#f2f2f0'; c.fillRect(0, 0, w, h); c.fillStyle = '#d9481f'; F0(c, 34); c.fillText('95     D', w / 2, 34) }) }); B2(-7.65, -6.95, .16, .4, 1.9, 3, '#5d6063');
    // nápis so žltými písmenami na bočných hranách strechy
    const tk = obr(1024, 280, (c, w, h) => { c.clearRect(0, 0, w, h); F0(c, 186, 900); c.translate(w / 2, h / 2 + 8); c.rotate(-.035); c.transform(1, 0, -.16, 1, 0, 0); c.lineJoin = 'round'; const t = 'TANKUJEME!', sp = 96, q = [...t].map((k, i) => [k, (i - 4.6) * sp, (i % 2 ? -7 : 6), (i * 37 % 7 - 3) * .012]), P2 = (st, lw, fi) => { for (const [k, a, b, r] of q) { c.save(); c.translate(a, b); c.rotate(r); if (st) { c.lineWidth = lw; c.strokeStyle = st; c.strokeText(k, 0, 0) } if (fi) { c.fillStyle = fi; c.fillText(k, 0, 0) } c.restore() } }; P2('#241a14', 46); P2('#e9b12a', 8); const gr = c.createLinearGradient(0, -80, 0, 80); gr.addColorStop(0, '#ffd84a'); gr.addColorStop(1, '#ef8b1c'); P2(null, 0, gr) }, .85, 1);
    pl(tk, 4.3, 1.18, -8.75, 5.5, Z1 + .14, 0); pl(tk, 4.3, 1.18, -8.75, 5.5, Z0 - .14, Math.PI); for (const s of [Z1 + .07, Z0 - .07]) B2(-10.4, -7.1, 5.25, 5.75, s - .05, s + .05, '#241a14'); for (const X of [-8.6, -7.9]) { cyl([X, 5.8, -4.3], [X, 7.6, -4.3], .03, '#3a3d40'); B2(X - .12, X + .12, 7.35, 7.5, -4.4, -4.2, '#c9a53a') } cyl([-8.25, 5.8, -4.2], [-8.25, 8.8, -4.2], .015, '#6b7074', 4);
    // predajňa
    const sh = rect(-2.3, 2.7, -9.3, 4); solid(sh); poly(sh, -.8, 3.55, '#838485'); poly(sh, 3.55, 3.7, '#5c5f61', .06); B2(-2.36, -2.25, 0, .3, -9.3, 4, '#5f6163'); okno(['x', -2.3, -1], -6.4, -5.65, 1.25, 2.25, 2); okno(['x', -2.3, -1], -5.25, -3.3, .85, 2.35); okno(['x', -2.3, -1], -2.1, -1.05, .08, 2.3, 2); okno(['x', 2.7, 1], -7, -6, 1.3, 2.3); okno(['z', -9.3, -1], .2, 1.1, 1.3, 2.3);
    { const o = obr(256, 96, (c, w, h) => { c.clearRect(0, 0, w, h); zaob(c, 3, 3, w - 6, h - 6, 44); c.fillStyle = '#e2702a'; c.fill(); c.fillStyle = '#ffd24a'; F0(c, 46, 900); c.fillText('SHOP', w / 2, h / 2 + 4) }, .7, 1); B2(-2.42, -2.3, 2.58, 2.9, -2.2, -.95, '#d2611f'); pl(o, 1.4, .5, -2.44, 2.74, -1.58, -HP) }
    { const q = obr(128, 192, (c, w, h) => { c.fillStyle = '#e9e4d6'; c.fillRect(0, 0, w, h); c.fillStyle = '#4c8a74'; c.fillRect(10, 10, w - 20, 80); c.fillStyle = '#b5522c'; c.fillRect(10, 104, w - 20, 30); c.fillStyle = '#777'; for (let i = 0; i < 3; i++) c.fillRect(16, 146 + i * 13, w - 32 - i * 14, 6) }); pl(q, .55, .82, -2.37, 1.95, -2.75, -HP); pl(q, .55, .82, -2.37, 1.75, -.55, -HP); pl(q, .6, .9, -2.37, 1.7, .9, -HP) }
    regal('x', -2.3, -1, -3.15, -2.35, 1.4, ['#c9ccce', '#c03a2b', '#2f6d4a']); regal('x', -2.3, -1, .2, 1.35, 1.45, ['#4d7d46', '#d8b13a', '#c9ccce', '#b5462f']); kosi(-2.75, 1.85, ['#e2b81f', '#2b63a8', '#b32a3a', '#b8322a'], 0, 1);
    B2(-3.15, -2.36, 0, .06, -9.2, -7.5, '#33363a'); for (let k = 0; k <= 10; k++) cyl([-3.13, 0, -9.2 + k * .17], [-3.13, 1.95, -9.2 + k * .17], .012, '#6b7074', 4); for (const h of [.02, .95, 1.95]) B2(-3.15, -3.11, h, h + .04, -9.2, -7.5, '#50555a'); for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) for (const o of [0, .32]) cyl([-2.92 + o, .1 + r * .95, -9.02 + k * .33], [-2.92 + o, .72 + r * .95, -9.02 + k * .33], .14, '#b3221d', 9); B2(-3.15, -2.36, 1.98, 2.03, -9.2, -7.5, '#4a4e52');
    // cenovka, slnečník, lavica, značky, lampa
    { const m = obr(256, 260, (c, w, h) => { c.fillStyle = '#0e1012'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4f6f8'; F0(c, 92); c.fillText('1,624', w / 2, 78); c.fillText('1,664', w / 2, 206); c.fillStyle = '#3a3e42'; c.fillRect(0, 126, w, 8); F0(c, 20, 700); c.fillStyle = '#c9ccce'; c.fillText('NATURAL 95', w / 2, 20); c.fillText('DIESEL', w / 2, 152) }, .85), b = zem(-9, 17.9); for (const X of [-9.75, -8.25]) cyl([X, b - .2, 17.9], [X, b + 1.6, 17.9], .05, '#17191b'); B2(-9.95, -8.05, b + 1.25, b + 3.2, 17.82, 17.98, '#0e1012'); B2(-9.45, -8.55, b + 3.2, b + 4.05, 17.84, 17.96, '#0e1012'); for (const s of [1, -1]) { pl(m, 1.85, 1.88, -9, b + 2.22, 17.9 + s * .085, s > 0 ? 0 : Math.PI); pl(lg, .78, .76, -9, b + 3.63, 17.9 + s * .07, s > 0 ? 0 : Math.PI) } solid(rect(-9.9, -8.1, 17.75, 18.05)) }
    { const b = zem(5.8, 11); cyl([5.8, b, 11], [5.8, b + 2.7, 11], .03, '#d9dadb'); P.push([new T.ConeGeometry(.22, 1.9, 8), '#c8202a', at(5.8, b + 1.9, 11)]); for (const X of [5, 6.6]) B2(X - .2, X + .2, b + .42, b + .47, 10.2, 11.9, '#7f5b39'); B2(5.4, 6.2, b + .74, b + .79, 10.2, 11.9, '#8a6440'); for (const Z of [10.45, 11.65]) B2(5.1, 6.5, b, b + .72, Z - .04, Z + .04, '#6b4c2f') }
    znak('park', 6.4, 7, -HP, 2.1); znak('park', 6.4, 16, -HP, 2.1); znak('zakaz', -16.5, -12.9, Math.PI, 2.2, .75); znak('smer', -16.5, 12.8, 0, 1.55, .6); lampa(5.6, 21, 7.5, -HP);
    // guľaté kríky v páse pri ceste
    { const K2 = new T.InstancedMesh(geo.ker, mats.leaf, 15), c = new T.Color(); for (let k = 0; k < 15; k++) { const Z = -12 + k * 1.72, s = .235 + (k * 7 % 5) * .008; K2.setMatrixAt(k, at(-16.5 + (k % 3 - 1) * .06, zem(-16.5, Z) - s * 2.15, Z, s, s * (1 + (k % 4) * .03), s, k * 1.9)); K2.setColorAt(k, c.setHSL(.25, .16, .56 + (k % 3) * .05)) } K2.castShadow = K2.receiveShadow = true; K2.frustumCulled = false; g.add(K2); kry.push({ s: K2, t: 0, L: Array.from({ length: 15 }, (_, k) => { const Z = -12 + k * 1.72; return at(-16.5 + (k % 3 - 1) * .06, zem(-16.5, Z) - .12, Z, .54 + (k * 7 % 5) * .02, .68, .54, k * 1.9) }) }) }
    // susedný sklad: palety s dlažbou, múrik a plot
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const X = -9 + i * 2.7, Z = -33 - j * 3.1, b = zem(X, Z), h = .8 + (i * 5 + j * 3) % 3 * .75; B2(X - .6, X + .6, b, b + h, Z - .55, Z + .55, ['#9da19f', '#8b908d', '#aaa79d', '#7f8a90'][(i + j) % 4]); B2(X - .62, X + .62, b + h, b + h + .03, Z - .57, Z + .57, '#c9ccc8') } for (let k = 0; k < 14; k++) { const X = -14 + k * 2.2, b = zem(X, -29.4); krP.push([X, -29.4, P.length, 5]); B2(X - 1.1, X + 1.1, b - .3, b + .55, -29.5, -29.3, '#8f8d86'); cyl([X, b, -29.4], [X, b + 1.9, -29.4], .025, '#3c5a46', 5); for (const h of [.9, 1.3, 1.85]) B2(X - 1.1, X + 1.1, b + h, b + h + .015, -29.41, -29.39, '#4c6a56') }
  } else if (name === 'Shell') {
    // Rajec, cesta I/64: Z smeruje k hlavnej ceste, X pozdĺž nej do Žiliny
    const YE = '#f6c21b', OR = '#e5681d', WH = '#f1f0ec', RE = '#d8232a', mus = (c, x, y, r) => { c.save(); c.translate(x, y); c.beginPath(); c.moveTo(-r * .4, r * .82); c.lineTo(-r * .52, r * .58); c.lineTo(-r * .98, r * .3); const p = i => { const a = Math.PI * (1.04 + .92 * i / 7); return [Math.cos(a) * r, Math.sin(a) * r * .92 + r * .16] }; for (let i = 0; i < 7; i++) { const [a, b] = p(i), [d, e] = p(i + 1), m = 1.16; if (!i) c.lineTo(a, b); c.quadraticCurveTo((a + d) / 2 * m, ((b + e) / 2 - r * .16) * m + r * .16, d, e) } c.lineTo(r * .98, r * .3); c.lineTo(r * .52, r * .58); c.lineTo(r * .4, r * .82); c.closePath(); c.fillStyle = YE; c.fill(); c.lineJoin = 'round'; c.strokeStyle = RE; c.lineWidth = r * .15; c.stroke(); c.lineWidth = r * .075; for (let i = 1; i < 7; i++) { const [a, b] = p(i); c.beginPath(); c.moveTo((i - 3.5) * r * .11, r * .62); c.lineTo(a * .86, b * .86 + r * .02); c.stroke() } c.restore() };
    const lg = obr(256, 256, (c, w, h) => { c.fillStyle = '#f7f6f2'; c.fillRect(0, 0, w, h); mus(c, 128, 122, 96) }, .85), vp = obr(128, 96, (c, w, h) => { c.fillStyle = RE; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; F0(c, 34, 900); c.fillText('V-Power', w / 2, h / 2 + 3, w * .88) }, .5);
    const CX = 9.4, CZ = 3.6; B2(-CX, CX, 4.62, 4.8, -CZ, CZ, WH); B2(-CX, CX, 4.8, 5.1, -CZ, CZ, YE); B2(-CX, CX, 5.1, 5.4, -CZ, CZ, OR); B2(-CX - .05, CX + .05, 5.4, 5.5, -CZ - .05, CZ + .05, '#f7f6f2'); B2(-CX + .06, CX - .06, 4.58, 4.63, -CZ + .06, CZ - .06, '#dfe0dd', CE); for (let k = 0; k < 24; k++) B2(-CX + .3 + k * .78, -CX + .33 + k * .78, 4.56, 4.6, -CZ + .06, CZ - .06, '#bfc1be', CE);
    B2(5.55, 6.75, 4.5, 5.7, CZ, CZ + .14, '#f7f6f2'); pl(lg, 1.1, 1.1, 6.15, 5.1, CZ + .16, 0); B2(CX, CX + .14, 4.5, 5.7, -.6, .6, '#f7f6f2'); pl(lg, 1.1, 1.1, CX + .16, 5.1, 0, HP); B2(-CX - .14, -CX, 4.5, 5.7, -.6, .6, '#f7f6f2'); pl(lg, 1.1, 1.1, -CX - .16, 5.1, 0, -HP);
    // predĺženie strechy k predajni
    B2(-7.6, 0, 4.2, 4.6, -9.4, -CZ, WH); B2(-7.6, 0, 4.16, 4.2, -9.3, -CZ, '#dfe0dd', CE);
    const ds = obr(256, 72, (c, w, h) => { c.fillStyle = '#f7f6f2'; c.fillRect(0, 0, w, h); mus(c, 42, 34, 26); c.fillStyle = RE; F0(c, 38); c.fillText('FuelSave', 158, 38, 170) }, .5); [-6.2, 0, 6.2].forEach((X, i) => { island(X, -3.3, 3.3); for (const Z of [-2.75, 2.75]) { B2(X - .14, X + .14, 0, 4.62, Z - .14, Z + .14, '#eeeeea'); B2(X - .18, X + .18, .16, .55, Z - .18, Z + .18, YE); B2(X - .42, X + .42, 3.1, 3.75, Z - .16, Z + .16, RE); for (const s of [1, -1]) pl(vp, .8, .6, X, 3.42, Z + s * .175, s > 0 ? 0 : Math.PI) } for (const Z of [-1.05, 1.05]) disp(X, Z, { low: YE, body: '#f1f1ee', top: RE, pan: '#eab414', m: ds, h: ['#1d7a3a', '#1b1e20', '#1d7a3a', '#1b1e20'] }); sign(String(i + 1), '#f7f6f2', '#c8202a', .36, .36, X, 2.3, 2.91, 0) });
    // predajňa: biela, dolu drevený obklad, výklad k stojanom
    const sh = rect(-9, 3, -21.8, -9.4); solid(sh); poly(sh, -.8, .3, '#7d7a74', .03); poly(sh, .3, 3.7, '#eceae4'); poly(sh, 3.7, 3.95, '#f7f6f2', .12); B2(-9.02, 3.02, 3.15, 3.45, -9.42, -9.34, YE); B2(-9.02, 3.02, 3.45, 3.7, -9.42, -9.34, RE); B2(-8.8, -5.2, .3, 1.05, -9.41, -9.33, '#a2683a'); okno(['z', -9.4, 1], -8.7, -5.3, 1.1, 2.75, 3, '#3a3d40'); okno(['z', -9.4, 1], -4.6, -2.4, .1, 2.75, 2, '#3a3d40'); okno(['z', -9.4, 1], -1.9, 2.6, .5, 2.75, 3, '#3a3d40'); okno(['x', 3, 1], -14.2, -10.6, .9, 2.6, 3, '#3a3d40'); okno(['x', -9, -1], -13.4, -12, 1.5, 2.4); okno(['x', -9, -1], -17.4, -16, 1.5, 2.4); B2(3.02, 3.1, .3, 1, -14.4, -10.4, '#a2683a');
    { const m = obr(512, 96, (c, w, h) => { c.fillStyle = RE; c.fillRect(0, 0, w, h); mus(c, 62, 46, 34); c.fillStyle = '#fff'; F0(c, 58, 900); c.fillText('Shell Café', 300, 52, 380) }, .85); pl(m, 3.4, .62, -3.4, 3.25, -9.3, 0) } regal('z', -9.4, 1, 1, 2.6, 1.35, ['#c8202a', '#f0c419', '#2b63a8', '#3a3d40']); kosi(-8.4, -8.5, ['#f0c419', '#c8202a', '#2b63a8'], 1, 0);
    // živý plot medzi vjazdom a stojanmi
    { const H = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.25); for (let k = 0; k <= n; k++) { const X = a[0] + (b[0] - a[0]) * k / n, Z = a[1] + (b[1] - a[1]) * k / n, b0 = zem(X, Z); ZM.push(at(X, b0 - .1, Z, .76, 1.42 + (k % 3) * .1, .76, k * 2.1)); ZP.push([new T.SphereGeometry(.72, 9, 7), (c, x2, y2, z2) => c.set('#24431f').lerp(new T.Color('#6a8f45'), Math.max(0, Math.min(1, (y2 - b0) / 1.7 + Math.sin(x2 * 31 + y2 * 17 + z2 * 23) * .2))), at(X, b0 + .6, Z, .95, 1.05 + (k % 3) * .08, .95)]) } }; H([-15.4, -14], [-15.2, 6]); H([-15, 7.2], [-11.4, 12.6]); solid(rect(-16, -14.7, -14.6, 6.4), 2, 1) }
    // nádrž na plyn, skriňa a cenový stĺp
    { const b = zem(-11, 24); P.push([new T.CylinderGeometry(.62, .62, 3, 16).rotateZ(HP), '#eef0ef', at(-12.4, b + 1.25, 24)]); for (const m of [-1.5, 1.5]) P.push([new T.SphereGeometry(.62, 14, 10), '#eef0ef', at(-12.4 + m, b + 1.25, 24, .55, 1, 1)]); for (const m of [-1, 1]) B2(-12.5 + m, -12.3 + m, b - .2, b + .8, 23.5, 24.5, '#8f9598'); B2(-9.4, -6.6, b - .2, b + 2.6, 22.9, 25.1, '#eceae6'); B2(-9.5, -6.5, b + 2.6, b + 2.7, 22.8, 25.2, '#c9cccf'); const vv = obr(256, 256, (c, w, h) => { c.fillStyle = YE; c.fillRect(0, 0, w, h); mus(c, 128, 74, 48); c.fillStyle = RE; F0(c, 34); c.fillText('Vitajte', w / 2, 168); c.fillText('v Rajci', w / 2, 210) }, .4); pl(vv, 1.9, 1.9, -8, b + 1.45, 25.12, 0); solid(rect(-9.5, -6.5, 22.8, 25.2)); solid(rect(-14.4, -10.4, 23.3, 24.7)); for (let k = 0; k <= 8; k++) for (const Z of [21.9, 26]) cyl([-15 + k * .68, b - .1, Z], [-15 + k * .68, b + 1.5, Z], .02, '#3f6b4e', 4); for (const Z of [21.9, 26]) for (const h of [.4, .95, 1.5]) B2(-15, -9.55, b + h, b + h + .03, Z - .015, Z + .015, '#3f6b4e') }
    { const X = -6.5, Z = 35.5, b = zem(X, Z) - .3, tm = obr(320, 1024, (c, w, h) => { c.fillStyle = '#f7f6f2'; c.fillRect(0, 0, w, h); mus(c, 160, 152, 118); c.fillStyle = YE; c.fillRect(0, 292, w, 12); c.fillStyle = '#2d6d5a'; c.fillRect(20, 322, 280, 78); c.fillStyle = '#fff'; F0(c, 48, 900); c.fillText('Café', 160, 364); [['95', '1,639'], ['V-P', '1,849'], ['D', '1,689'], ['LPG', '0,859']].forEach(([n, t], i) => { const q = 420 + i * 104; c.fillStyle = ['#1d7a3a', RE, '#1b1e20', '#2b63a8'][i]; c.fillRect(20, q, 280, 92); c.fillStyle = '#fff'; F0(c, 34); c.fillText(n, 66, q + 48, 72); F0(c, 62); c.fillText(t, 204, q + 50) }); c.fillStyle = '#dcdad4'; c.fillRect(0, 850, w, 174) }, .85); B2(X - .16, X + .16, b, b + 7.2, Z - 1.15, Z + 1.15, '#f1f0ec'); B2(X - .2, X + .2, b, b + .5, Z - 1.25, Z + 1.25, '#9b9ea0'); for (const s of [1, -1]) pl(tm, 2.26, 7, X + s * .175, b + 3.68, Z, s * HP); solid(rect(X - .25, X + .25, Z - 1.3, Z + 1.3)) }
    // umyváreň vzadu
    { const b = zem(13, -45); for (const X of [3.9, 10.2, 16.4, 22.7]) for (const Z of [-48.4, -41.6]) B2(X - .1, X + .1, b, b + 3.4, Z - .1, Z + .1, '#e6e6e2'); B2(3.5, 23.1, b + 3.4, b + 3.62, -48.9, -41.1, WH); B2(3.5, 23.1, b + 3.62, b + 3.9, -48.9, -41.1, YE); B2(3.5, 23.1, b + 3.9, b + 4.15, -48.9, -41.1, OR); for (const X of [10.2, 16.4]) B2(X - .05, X + .05, b, b + 2.4, -48.3, -42.2, '#b9d3dc'); B2(16.6, 22.6, b, b + 3.2, -48.5, -43.6, '#eceae4'); solid(rect(16.6, 22.6, -48.5, -43.6)); okno(['z', -43.6, 1], 17.4, 20, b + .4, b + 2.6, 2, '#3a3d40'); sign('UMYVÁREŇ', '#f7f6f2', '#c8202a', 3, .42, 9, b + 3.78, -41.04, 0) }
    znak('zakaz', -12.6, 14.6, 0, 2.2); lampa(12.8, -20, 7.5, -HP); lampa(-13.6, -22, 7.5, HP); B2(9.3, 9.9, 0, 1.75, -4.7, -4.1, '#2458a6'); B2(9.3, 9.9, 1.75, 1.85, -4.7, -4.1, '#e9e9e6');
  } else if (name === 'Slovnaft') {
    // Rajec, Partizánska: X smeruje od cesty, Z na juh
    const TM = '#3b3f43', YE = '#f3bd19', WA = '#e6dccb', HN = '#8b6a50', logo = (c, x, y, r) => { c.lineWidth = r * .24; c.strokeStyle = YE; c.beginPath(); c.arc(x, y, r * .86, 0, 7); c.stroke(); c.lineCap = 'round'; for (const m of [-.26, .26]) { c.beginPath(); c.moveTo(x + r * m, y - r * .34); c.lineTo(x + r * m, y + r * .34); c.stroke() } c.lineCap = 'butt' };
    const pas = obr(1024, 74, (c, w, h) => { c.fillStyle = TM; c.fillRect(0, 0, w, h); c.fillStyle = '#d5d3cc'; c.beginPath(); c.moveTo(380, h); c.lineTo(470, 0); c.lineTo(560, 0); c.lineTo(610, h); c.fill(); c.fillStyle = YE; c.beginPath(); c.moveTo(470, 0); c.lineTo(720, 0); c.lineTo(690, h); c.lineTo(600, h); c.quadraticCurveTo(560, 16, 470, 0); c.fill(); c.fillRect(960, 0, 64, h); c.fillStyle = '#23272a'; c.beginPath(); c.moveTo(712, 0); c.lineTo(968, 0); c.lineTo(944, h); c.lineTo(688, h); c.fill(); c.fillStyle = '#fff'; F0(c, 56, 800); c.fillText('Slovnaft', 828, h / 2 + 4) }, .75);
    const CX = 5.7, CZ = 6.8, h0 = 4.5, h1 = 5.45; B2(-CX, CX, h0, h1, -CZ, CZ, TM); B2(-CX - .04, CX + .04, h1, h1 + .07, -CZ - .04, CZ + .04, '#c9ccce'); B2(-CX + .06, CX - .06, h0 - .05, h0, -CZ + .06, CZ - .06, '#e4e2db', CE); for (let k = 0; k < 28; k++) B2(-CX + .1 + k * .41, -CX + .13 + k * .41, h0 - .07, h0 - .04, -CZ + .06, CZ - .06, '#bdbbb4', CE); const hm = (h0 + h1) / 2, hh = h1 - h0 - .04; pl(pas, CZ * 2, hh, -CX - .012, hm, 0, -HP); pl(pas, CZ * 2, hh, CX + .012, hm, 0, HP); pl(pas, CX * 2, hh, 0, hm, CZ + .012, 0); pl(pas, CX * 2, hh, 0, hm, -CZ - .012, Math.PI);
    const ds = obr(256, 72, (c, w, h) => { c.fillStyle = TM; c.fillRect(0, 0, w, h); logo(c, 44, 36, 26); c.fillStyle = '#fff'; F0(c, 38); c.fillText('Slovnaft', 162, 39, 170) }, .6); [-3, 1.9].forEach((X, i) => { island(X, -4.9, 4.9); for (const Z of [-4, 4]) { cyl([X, .1, Z], [X, h0, Z], .13, '#dddedb', 14); B2(X - .2, X + .2, .16, .6, Z - .2, Z + .2, YE) } for (const Z of [-1.6, 1.6]) disp(X, Z, { low: TM, body: '#eceded', top: TM, pan: YE, m: ds, h: ['#1d7a3a', '#1b1e20', '#1d7a3a', '#f3bd19'] }); P.push([new T.CylinderGeometry(.24, .21, .8, 12), '#3a3e42', at(X, .56, 0)]); for (const s of [-1, 1]) sign(String(i * 2 + (s > 0 ? 2 : 1)), '#23272a', '#f3bd19', .42, .42, X + s * .15, 3.3, 4, s * HP) });
    // predajňa: béžová, hnedý sokel, rovná strecha
    const S1 = rect(6.1, 12.6, -5.8, 5.2), S2 = rect(4.3, 9.3, -13, -5.8); for (const q of [S1, S2]) { solid(q); poly(q, -.8, .85, HN, .03); poly(q, .8, 3.5, WA); poly(q, 3.5, 3.72, '#6b6f72', .1) } for (let k = 0; k < 4; k++) okno(['x', 4.3, -1], -12.2 + k * 1.55, -11.3 + k * 1.55, 1.9, 2.6, 1, '#7a5238'); okno(['z', -13, -1], 5.4, 6.8, 1.7, 2.6, 2, '#7a5238'); B2(8, 8.95, .1, 2.15, -13.06, -13, '#7a5238');
    okno(['x', 6.1, -1], -4.4, -1.6, .35, 2.6, 2, '#2f3336'); okno(['x', 6.1, -1], -1.2, 1, .08, 2.6, 2, '#2f3336'); okno(['x', 6.1, -1], 1.4, 4.8, .35, 2.6, 3, '#2f3336'); okno(['z', 5.2, 1], 7.4, 9.6, 1.2, 2.5, 2, '#2f3336'); { const m = obr(512, 72, (c, w, h) => { c.fillStyle = '#23272a'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2efe6'; F0(c, 46); c.fillText('FRESH CORNER', w / 2, h / 2 + 3) }, .85); pl(m, 4.2, .6, 6.02, 3.05, -.2, -HP) } regal('x', 6.1, -1, -4.6, -3, 1.35, ['#3a7d3f', '#e0b21f', '#2b63a8', '#c9ccce']); regal('x', 6.1, -1, 3.1, 4.9, 1.35, ['#c03a2b', '#e0b21f', '#3d8a4a', '#c9ccce']);
    // štyri stožiare, cenový stĺp, reklama
    for (let k = 0; k < 4; k++) { const X = -9.6, Z = -6 + k * .75, b = zem(X, Z); cyl([X, b - .2, Z], [X, b + 6.4, Z], .045, '#d3d6d8'); cyl([X, b + 6.4, Z], [X, b + 6.75, Z], .06, YE) }
    { const X = -23.5, Z = 11.5, b = zem(X, Z) - .3, tm = obr(420, 900, (c, w, h) => { c.clearRect(0, 0, w, h); const tv = (o, f) => { c.beginPath(); c.moveTo(0, 0); c.lineTo(w - o - 40, 0); c.quadraticCurveTo(w - o + 34, h * .45, w - o - 90, h); c.lineTo(0, h); c.closePath(); c.fillStyle = f; c.fill() }; tv(6, YE); tv(40, '#f4f3ee'); tv(56, TM); logo(c, 168, 142, 96); [['D', '1,699'], ['95', '1,649'], ['100', '1,879']].forEach(([n, t], i) => { const q = 300 + i * 128; c.fillStyle = '#15181a'; c.fillRect(24, q, 302, 104); c.fillStyle = '#fff'; F0(c, 42); c.fillText(n, 66, q + 54); c.fillStyle = '#ff7a2e'; F0(c, 76); c.fillText(t, 214, q + 57, 200) }); c.fillStyle = '#d9dadb'; F0(c, 34); c.fillText('FRESH CORNER', 172, 730, 270); c.fillText('6:00 – 22:00', 172, 790, 270) }, .85, 1); cyl([X - .9, b, Z], [X - .9, b + 1.8, Z], .16, '#a7acaf', 12); cyl([X + .6, b, Z], [X + .6, b + 1.8, Z], .16, '#a7acaf', 12); B2(X - 1.68, X + .82, b + 1.55, b + 7.8, Z - .12, Z + .12, TM); pl(tm, 3.5, 7.1, X + .02, b + 4.7, Z + .14, 0); { const q = new T.PlaneGeometry(3.5, 7.1).toNonIndexed(), uv = q.attributes.uv; q.applyMatrix4(at(X + .02, b + 4.7, Z - .14, 1, 1, 1, Math.PI)); PL.get(tm).push(q) } solid(rect(X - 1.8, X + 1.6, Z - .25, Z + .25)) }
    { const X = -20, Z = -4.5, b = zem(X, Z), m = obr(384, 144, (c, w, h) => { c.fillStyle = '#e2571f'; c.fillRect(0, 0, w, h); c.fillStyle = '#f7d9a6'; c.beginPath(); c.ellipse(90, 78, 58, 38, 0, 0, 7); c.fill(); c.fillStyle = '#7a3b1c'; c.fillRect(38, 74, 104, 14); c.fillStyle = '#fff'; F0(c, 44, 900); c.fillText('HOT DOG', 262, 58, 210); F0(c, 34); c.fillText('+ káva', 262, 104) }); for (const s of [-1.4, 1.4]) cyl([X + s, b - .2, Z], [X + s, b + 1.7, Z], .035, '#6f7478'); B2(X - 1.6, X + 1.6, b + .5, b + 1.7, Z - .03, Z + .03, '#d9d9d5'); for (const s of [1, -1]) pl(m, 3.1, 1.14, X, b + 1.1, Z + s * .045, s > 0 ? 0 : Math.PI) }
    B2(5.2, 6, 0, 1.9, -5.75, -5.1, '#e9b81c'); B2(5.1, 6.05, 0, .12, 5.4, 9, '#8f9598'); znak('park', 11.8, -17.8, Math.PI, 2.2); lampa(-8.4, -20, 7.5, HP); lampa(-7.8, 13.4, 7.5, HP);  } else {
    const RD = '#d3161d', SI = '#c5cacd', C0 = 5.06, C1 = 6.12, pas = (x0, x1, z0, z1, n) => n === 'x+' ? B2(x1, x1 + .07, 5.24, 5.96, z0, z1, RD) : n === 'x-' ? B2(x0 - .07, x0, 5.24, 5.96, z0, z1, RD) : n === 'z+' ? B2(x0, x1, 5.24, 5.96, z1, z1 + .07, RD) : B2(x0, x1, 5.24, 5.96, z0 - .07, z0, RD);
    B2(-9.3, 15, C0, C1, -10.2, 2.9, SI); B2(-9.2, 3.2, C0, C1, 2.9, 7.8, SI); B2(-9.4, 15.1, C1, C1 + .08, -10.3, 3, '#e6e9ea'); B2(-9.3, 3.3, C1, C1 + .08, 3, 7.9, '#e6e9ea'); pas(-9.3, 15, -9.6, 2.3, 'x+'); pas(-8.8, 14.5, -10.2, 0, 'z-'); pas(3.8, 14.5, 0, 2.9, 'z+'); pas(-9.2, 3.2, 3.5, 7.3, 'x+'); pas(-9.3, 0, -9.6, 7, 'x-');
    B2(-9.2, 14.9, 5, 5.05, -10.1, 2.8, '#4c5358', CE); B2(-9.1, 3.1, 5, 5.05, 2.8, 7.7, '#4c5358', CE); for (let k = 0; k < 40; k++) B2(-9.2, 14.9, 4.95, 5.01, -10.05 + k * .325, -9.93 + k * .325, '#383e42', CE); for (let k = 0; k < 15; k++) B2(-9.1, 3.1, 4.95, 5.01, 2.95 + k * .325, 3.07 + k * .325, '#383e42', CE); const NO = '#6d757a'; for (const Z of [-7.7, -3.7, .2]) B2(-9.2, 14.9, 4.72, 4.97, Z - .1, Z + .1, NO); for (const X of [-4.8, 1.5, 7.6, 12]) B2(X - .1, X + .1, 4.68, 4.95, -10.1, X < 3 ? 7.6 : 2.8, NO);
    const ol = obr(768, 128, (c, w, h) => { c.fillStyle = RD; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; F0(c, 104); c.fillText('ORLEN', w * .6, h * .56); c.beginPath(); c.moveTo(60, 34); c.quadraticCurveTo(118, 8, 168, 44); c.lineTo(214, 66); c.lineTo(176, 68); c.quadraticCurveTo(150, 74, 128, 104); c.quadraticCurveTo(126, 66, 60, 34); c.fill() }, .8), lo = obr(192, 192, (c, w, h) => { c.fillStyle = RD; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; F0(c, 46); c.fillText('ORLEN', w / 2, 150); c.save(); c.translate(-30, 14); c.scale(.92, .92); c.beginPath(); c.moveTo(60, 34); c.quadraticCurveTo(118, 8, 168, 44); c.lineTo(214, 66); c.lineTo(176, 68); c.quadraticCurveTo(150, 74, 128, 104); c.quadraticCurveTo(126, 66, 60, 34); c.fill(); c.restore() }, .7);
    pl(ol, 4.2, .7, 11.9, 5.6, -10.29, Math.PI); pl(ol, 4.2, .7, 11.9, 5.6, 2.99, 0);
    // stĺpy s modrým pásom, ostrovčeky a stojany
    const ve = obr(96, 512, (c, w, h) => { c.fillStyle = '#1d3f96'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2f4f8'; c.save(); c.translate(w / 2 + 2, h * .62); c.rotate(-HP); F0(c, 62); c.fillText('verva', 0, 0); c.restore(); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(18 + i * 20, 90); c.lineTo(30 + i * 20, 90); c.lineTo(44 + i * 20, 30); c.lineTo(32 + i * 20, 30); c.fill() } }, .5), ds = obr(256, 72, (c, w, h) => { c.fillStyle = RD; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; F0(c, 48); c.fillText('ORLEN', w / 2, 39) }, .6);
    [7.6, 1.5, -4.8].forEach((X, i) => { island(X, -8.6, 1.1); for (const Z of [-7.7, .2]) { B2(X - .36, X + .36, 0, 5.02, Z - .3, Z + .3, '#c3c8cb'); B2(X - .4, X + .4, .16, .5, Z - .34, Z + .34, '#8f9598'); for (const s of [-1, 1]) pl(ve, .46, 2.5, X + s * .37, 1.75, Z, s * HP); sign(String(i + 1), '#c3c8cb', '#3a3f43', .5, .5, X + .371, 3.75, Z, HP); sign(String(i + 1), '#c3c8cb', '#3a3f43', .5, .5, X - .371, 3.75, Z, -HP) } const O = i ? { low: '#d3161d', body: '#d3161d', top: '#e9ebec', pan: '#b8131a' } : { low: '#d3161d', body: '#e9ebec', top: '#e9ebec', pan: '#d3161d' }; for (const Z of i ? [-5.4, -2.2] : [-1.3]) disp(X, Z, { ...O, m: ds, h: ['#1d7a3a', '#1b1e20', '#2356a8', '#1b1e20'] }); P.push([new T.CylinderGeometry(.24, .21, .8, 12), '#3a3e42', at(X, .56, -.6)]) });
    // kontajner AdBlue
    { const a = obr(512, 384, (c, w, h) => { c.fillStyle = '#f3f4f3'; c.fillRect(0, 0, w, h); c.fillStyle = RD; c.fillRect(18, 16, 112, 92); c.fillStyle = '#fff'; F0(c, 28); c.fillText('ORLEN', 74, 84); c.beginPath(); c.moveTo(40, 34); c.lineTo(108, 50); c.lineTo(76, 66); c.fill(); c.fillStyle = '#1d4fa3'; c.fillRect(18, 114, 112, 44); c.fillStyle = '#fff'; F0(c, 26); c.fillText('AdBlue', 74, 138); c.fillStyle = '#c4181e'; F0(c, 34); c.textAlign = 'left'; ['Tankujte AdBlue', 'pre osobné', 'aj nákladné autá'].forEach((t, i) => c.fillText(t, 150, 52 + i * 42)); c.fillStyle = RD; c.fillRect(410, 120, 102, 210); c.fillStyle = '#23272b'; c.fillRect(420, 138, 92, 70); c.fillRect(410, 316, 102, 24); c.fillStyle = '#f3f4f3'; c.fillRect(424, 270, 34, 18); c.fillStyle = RD; c.beginPath(); c.moveTo(18, 340); c.lineTo(18, 270); c.quadraticCurveTo(60, 226, 120, 250); c.lineTo(166, 292); c.lineTo(166, 340); c.fill(); c.fillStyle = '#23272b'; c.beginPath(); c.arc(60, 340, 24, 0, 7); c.arc(140, 340, 24, 0, 7); c.fill(); c.fillStyle = '#7d8489'; F0(c, 26); c.fillText('TIR', 290, 250) }, .3); B2(6.55, 8.85, .2, 2.85, -6.9, -3.5, '#eef0ef'); B2(6.5, 8.9, 2.85, 2.95, -6.95, -3.45, '#cfd3d5'); for (const s of [1, -1]) pl(a, 3.35, 2.55, 7.7 + s * 1.165, 1.52, -5.2, s * HP); for (const Z of [-6.6, -5.2, -3.8]) B2(6.6, 8.8, .06, .22, Z - .12, Z + .12, '#5b6064'); solid(rect(6.5, 8.9, -6.95, -3.45)) }
    // predajňa so sedlovou strechou
    const sh = rect(-7.9, 2.2, 8.9, 17.6); solid(sh); poly(sh, -.8, .55, '#6f7275', .03); poly(sh, .5, 3.05, '#eeedea'); { const V = [], t = (a, b, c) => V.push(...a, ...b, ...c), q = (a, b, c, d) => { t(a, b, c); t(a, c, d) }, xm = -2.85, yt = 5.1, z0 = 8.3, z1 = 18.2, e = 2.95; for (const s of [-1, 1]) { const xe = xm + s * 5.7; for (const d of [0, -.16]) { const a = [xm, yt + d, z0], b = [xm, yt + d, z1], c = [xe, e + d, z1], f2 = [xe, e + d, z0]; (s > 0) === (d === 0) ? q(a, b, c, f2) : q(a, f2, c, b) } } const G2 = new T.BufferGeometry(); G2.setAttribute('position', new T.Float32BufferAttribute(V, 3)); P.push([G2, (c, X, Y, Z) => c.set(Math.floor(X * 3.4) % 2 ? '#7c2f37' : '#86353d')]); const W2 = []; for (const [Z, s] of [[8.92, -1], [17.58, 1]]) { const a = [-7.9, 3, Z], b = [2.2, 3, Z], c = [xm, 5, Z]; W2.push(...a, ...(s > 0 ? b : c), ...(s > 0 ? c : b)) } const G3 = new T.BufferGeometry(); G3.setAttribute('position', new T.Float32BufferAttribute(W2, 3)); P.push([G3, '#eeedea']); for (const s of [-1, 1]) { cyl([xm + s * 5.72, 2.88, z0], [xm + s * 5.72, 2.88, z1], .07, '#9aa0a4'); B2(xm + s * 5.05 - .04, xm + s * 5.05 + .04, .1, 2.9, 17.45, 17.53, '#9aa0a4') } for (const Z of [z0, z1]) for (const s of [-1, 1]) cyl([xm, yt - .08, Z], [xm + s * 5.7, 2.87, Z], .07, '#9b9ea0', 5); cyl([xm, yt + .02, z0], [xm, yt + .02, z1], .1, '#6b2830', 6) }
    okno(['z', 8.9, -1], -6.4, -2.6, .15, 2.55, 3, '#35393c'); okno(['z', 8.9, -1], -2.2, .4, .1, 2.55, 2, '#d3161d'); B2(-6.6, 1.2, 2.66, 2.95, 8.74, 8.9, RD); sign('STOP CAFE', '#d3161d', '#fff', 2.4, .27, -2.6, 2.8, 8.73, Math.PI);
    { const m = obr(192, 400, (c, w, h) => { c.fillStyle = RD; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(40, 40); c.quadraticCurveTo(100, 14, 150, 58); c.lineTo(176, 70); c.lineTo(146, 72); c.quadraticCurveTo(116, 80, 104, 104); c.quadraticCurveTo(96, 66, 40, 40); c.fill(); F0(c, 44); c.fillText('ORLEN', w / 2, 140); [['95', '1,649'], ['D', '1,699'], ['98', '1,849'], ['D+', '1,899']].forEach(([n, t], i) => { c.fillStyle = '#14171a'; c.fillRect(12, 178 + i * 54, w - 24, 46); c.fillStyle = '#ffb52e'; F0(c, 34); c.fillText(t, 122, 204 + i * 54); c.fillStyle = '#fff'; F0(c, 24); c.fillText(n, 38, 203 + i * 54) }) }, .85); B2(2.18, 2.34, .7, 2.95, 9, 10.12, RD); pl(m, 1.08, 2.2, 2.35, 1.83, 9.56, HP) }
    // terasa pri stene, stĺpiky, automat a klimatizácia na štíte
    B2(2.2, 4.3, -.3, .12, 8.4, 18.4, '#b3b0a8'); B2(-8.4, 4.3, -.3, .12, 17.6, 18.9, '#b3b0a8'); for (const Z of [11.6, 13.6, 15.6]) { B2(2.75, 3.4, .72, .76, Z - .35, Z + .35, '#8b8f92'); cyl([3.07, .12, Z], [3.07, .72, Z], .035, '#3a3d40'); for (const m of [-.68, .68]) { B2(2.86, 3.28, .54, .58, Z + m - .2, Z + m + .2, '#1d2023'); B2(2.86, 3.28, .58, .98, Z + m * 1.28 - .02, Z + m * 1.28 + .02, '#1d2023'); for (const u of [2.9, 3.24]) for (const v of [-.17, .17]) cyl([u, .12, Z + m + v], [u, .55, Z + m + v], .015, '#1d2023', 4) } } for (const Z of [8.7, 18.1]) cyl([4.05, 0, Z], [4.05, 1.1, Z], .055, '#e2b21c'); B2(-6.9, -6, .12, 2.05, 17.62, 18.35, '#17191b'); B2(-4.6, -3.7, 2.1, 2.75, 17.6, 17.95, '#e4e6e6'); for (const Z of [8.7, 18.1]) solid(rect(3.95, 4.15, Z - .1, Z + .1));
    // odvodňovací žľab, stĺp s kartami, živý plot pri trati
    B2(4.7, 13.4, .1, .115, 3.35, 3.62, '#4b4f53'); { const b = zem(14.4, -11.4); cyl([14.4, b - .2, -11.4], [14.4, b + 3.7, -11.4], .05, '#c9cccf'); for (const [t, bg, h] of [['DKV', '#e8731c', 3.15], ['EW', '#1d4fa3', 2.4]]) { B2(13.85, 14.95, b + h, b + h + .62, -11.44, -11.36, bg); for (const s of [1, -1]) sign(t, bg, '#fff', 1.05, .58, 14.4, b + h + .31, -11.4 + s * .05, s > 0 ? 0 : Math.PI) } }
    for (let k = 0; k < 21; k++) { const Z = -30 + k * 2.4, b = zem(-13.6, Z); ZM.push(at(-13.6, b - .2, Z, 1, 2.35 + (k % 3) * .12, 1.9, HP)); ZP.push([geo.fence[2], (c, X, Y, Z2) => c.set('#1f3b1d').lerp(new T.Color('#5d8140'), Math.max(0, Math.min(1, (Y - b) / 3.4 + (Math.sin(X * 31 + Y * 17 + Z2 * 23) * .22)))), at(-13.6, b - .2, Z, 1, 2.35 + (k % 3) * .12, 1.9, HP)]) } solid(rect(-14.2, -13, -31, 19.5), 2, 1); lampa(-11.8, -20, 7.5, HP); lampa(-11.8, 21, 7.5, HP);
  }
  if (S.strip) { const [a, b, c, d] = S.strip, h = (X, Z) => zem(X, Z), kr = (x0, x1, z0, z1, col) => { const n = Math.max(1, Math.round((z1 - z0) / 4)); for (let k = 0; k < n; k++) { const p = z0 + (z1 - z0) * k / n, q = z0 + (z1 - z0) * (k + 1) / n, e = h((x0 + x1) / 2, (p + q) / 2); B2(x0, x1, e - .3, e + .2, p, q, col) } }, Y = S.zlte ? '#d6a72c' : '#b2b0a9'; for (const q of [[a, a + .15, c + 1.4, d - 1.4, '#a9a7a0'], [b - .15, b, c + 1.4, d - 1.4, '#a9a7a0'], [a, a + .15, c, c + 1.4, Y], [b - .15, b, c, c + 1.4, Y], [a, a + .15, d - 1.4, d, Y], [b - .15, b, d - 1.4, d, Y], [a, b, c, c + .15, Y], [a, b, d - .15, d, Y]]) kr(...q); if (S.zlte) solid(rect(a + .3, b - .3, c + .5, d - .5)) }
  if (ZP.length) { const m = new T.Mesh(merge(ZP), mats.prop); m.castShadow = m.receiveShadow = true; g.add(m); kry.push({ s: m, t: ZP[0][0] === geo.fence[2] ? 1 : 0, L: ZM }) }
  const m = new T.Mesh(merge(P), mats.prop); m.castShadow = m.receiveShadow = true; { let v = 0; const S0 = [0]; for (const [q] of P) S0.push(v += q.index ? q.index.count : q.attributes.position.count); for (const [X, Z, i, n] of krP) { const [a, b] = W(X, Z), [c, d] = W(X + 1, Z); krehka(KREH, a, b, c - a, d - b, 1.1, 1.9, 5, [[m, S0[i], S0[i + n]]], { ub: .1 }) } } const gm = new T.Mesh(merge(GL.length ? GL : [[box(.01, .01, .01), '#fff']]), mats.glass); g.add(m, gm, new T.Mesh(merge(CE), mats.ceil));
  for (const [mt, L2] of PL) { const G = new T.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const A = []; for (const q of L2) A.push(...q.attributes[k].array); G.setAttribute(k, new T.Float32BufferAttribute(A, n)) } g.add(new T.Mesh(G, mt)) }
  const [lx, lz, lw, ld] = S.lit, lit = new T.Mesh(new T.PlaneGeometry(lw * .8, ld * .8).rotateX(Math.PI / 2), mats.lamp2); lit.position.set(lx, S.y - .22, lz); g.add(lit); const [pux, puz] = W(lx, lz), pq = Math.abs(Math.cos(S.ry)) > .7, pool = new T.Mesh(svetloNaZemi([[pux, puz, 0]], x, z, pq ? lw * .72 : ld * .72 + 4, pq ? ld * .72 + 4 : lw * .72, 0), mats.pool); pool.position.set(x, 0, z); pool.renderOrder = 3; pool.visible = false; scene.add(pool); glow.push(pool, lit); lit.visible = false; scene.add(g);
  // asfaltová plocha kopíruje sklon cesty
  const D = new Buf(); for (const [x0, x1, z0, z1] of S.pad) { const nx = Math.ceil((x1 - x0) / 2), nz = Math.ceil((z1 - z0) / 2), v = (i, j) => { const X = x0 + (x1 - x0) * i / nx, Z = z0 + (z1 - z0) * j / nz, [a, b] = W(X, Z); return [[a, hAt(a, b) + (S.cist ? .135 : .1), b], [X / 8, Z / 8]] }; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1); D.tri(a[0], b[0], c[0], UP, a[1], b[1], c[1]); D.tri(a[0], c[0], d[0], UP, a[1], c[1], d[1]) } } scene.add(D.mesh(mats.pad, x, z));
}
// Červeno-biele zábradlie medzi chodníkom a traťou od Rajeckých Teplíc k pumpe VOMS
function zabradlie(d0, d1) {
  const P = [], box = (a, b, c) => new T.BoxGeometry(a, b, c), kol2 = (x, z) => { let b = 1e9, r = null; for (const w of lines) if (w.t === 0) for (let i = 0; i < w.x.length - 1; i++) { if (Math.abs(w.x[i] - x) > 300 || Math.abs(w.z[i] - z) > 300) continue; const dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], t = Math.max(0, Math.min(1, ((x - w.x[i]) * dx + (z - w.z[i]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - w.x[i] - dx * t, z - w.z[i] - dz * t); if (d < b) { b = d; r = [w.x[i] + dx * t, w.z[i] + dz * t] } } return [b, r] };
  let pr = null, ox = 0, oz = 0; for (let d = d0; d < d1; d += 2) {
    const q = M.pt(d), h = near(q[0], q[1], 1), w = h.w; if (!w || w.b > 2) { pr = null; continue } const i = h.i, dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((q[0] - w.x[i]) * dx + (q[1] - w.z[i]) * dz) / L2)), cx = w.x[i] + dx * t, cz = w.z[i] + dz * t, l = Math.sqrt(L2), [, r] = kol2(cx, cz); if (!r) continue; const s = Math.sign((r[0] - cx) * -dz + (r[1] - cz) * dx), o = w.w / 2 + 2, x = cx - dz / l * o * s, z = cz + dx / l * o * s;
    if (kol2(x, z)[0] < 1.95 || near(x, z, 1).d < 1.4 || onPad(x, z, 1)) { pr = null; continue } if (!ox) { ox = x; oz = z } const p = [x, hAt(x, z), z]; if (pr && Math.hypot(p[0] - pr[0], p[2] - pr[2]) < 3.2) { const a = Math.atan2(p[0] - pr[0], p[2] - pr[2]), L = Math.hypot(p[0] - pr[0], p[2] - pr[2]), my = (p[1] + pr[1]) / 2, mx = (p[0] + pr[0]) / 2 - ox, mz = (p[2] + pr[2]) / 2 - oz, k = Math.round(d / 2) % 2; for (const [hh, c] of [[1.05, k ? '#f1efe9' : '#c3262a'], [.6, '#c3262a']]) P.push([box(.05, .05, L), c, at(mx, my + hh, mz, 1, 1, 1, a)]); P.push([box(.06, 1.25, .06), '#c3262a', at(p[0] - ox, p[1] + .45, p[2] - oz, 1, 1, 1, a)]); const nx = Math.cos(a) * .06, nz = -Math.sin(a) * .06, X = [p[0] - nx, p[0] + nx, pr[0] + nx, pr[0] - nx], Z = [p[2] - nz, p[2] + nz, pr[2] + nz, pr[2] - nz]; solids.push({ x: X, z: Z, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), t: 2 }) } pr = p
  }
  if (P.length) { const m = new T.Mesh(merge(P), mats.prop); m.position.set(ox, 0, oz); m.castShadow = true; scene.add(m) }
}
// Stromy za traťou a pri vjazde k VOMS
for (const [X, Z, R2, n] of [[36, 20, 8, 15], [36, 38, 9, 20], [35, 56, 9, 20], [34, 74, 9, 20], [40, 4, 7, 9], [10, 52, 5, 9], [10, 66, 6, 10]]) VRB.push([6921 + (X - Z) * .7071, 11435 + (X + Z) * .7071, R2, n]);
function props() {
  const box = (x, y, z) => new T.BoxGeometry(x, y, z);
  mats.glass = new T.MeshStandardMaterial({ color: '#33434d', roughness: .08, metalness: .55, emissive: '#ffcf94', emissiveIntensity: 0 }); mats.lamp2 = new T.MeshBasicMaterial({ color: '#fff4dc' }); mats.ceil = new T.MeshBasicMaterial({ vertexColors: true });
  mats.pad = new T.MeshStandardMaterial({ map: tex(512, 512, (g, w, h) => { g.fillStyle = '#7f7e7a'; g.fillRect(0, 0, w, h); grain(g, w, h, .16, 60000, 1); grain(g, w, h, .04, 260, 30); g.strokeStyle = '#0002'; g.lineWidth = 2; g.strokeRect(0, 0, w, h) }), roughness: .93, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -3 });
  for (const f of M.fuel) if (STN[f[0]]) station(f); portal(); zvPriprav(); nabehy(); lavka(); kupele();  // tabule obcí na trase, z oboch smerov
  const Rt = M.route, L2 = M.rl;
  const pt = d => { let i = 1; while (i < L2.length - 1 && L2[i] < d) i++; const a = Rt[i - 1], b = Rt[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = (d - L2[i - 1]) / (L2[i] - L2[i - 1] || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l] }; M.pt = pt; zabradlie(7640, 7985);
  for (const [n, x, z] of M.places) {
    if (/^(Hliny|Vlčince|Staré|Malá|Solinky|Bôrik|Celulózka)/.test(n)) continue; if (M.T.some(t => t[0] === 4 && M.TN[t[4]].endsWith(n))) continue; let bd = 1e9, bi = 0; Rt.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; bi = i } }); if (bd > 650) continue;
    for (const s of [1, -1]) { const d = L2[bi] - s * 420; if (d < 5 || d > L2[L2.length - 1] - 5) continue; const [X, Z, fx, fz] = pt(d), ox = X - fz * s * 6.2, oz = Z + fx * s * 6.2, g = new T.Group(); g.position.set(ox, hAt(ox, oz), oz); g.rotation.y = Math.atan2(-fx * s, -fz * s); const b = new T.Mesh(new T.PlaneGeometry(2.4, .8), label(n, '#fff', '#111', 2.4, .8, 700)); b.position.set(0, 2.1, .06); const p = new T.Mesh(merge([[box(.07, 2.6, .07), '#8b9094', at(-.8, 1.2, 0)], [box(.07, 2.6, .07), '#8b9094', at(.8, 1.2, 0)], [box(2.42, .82, .05), '#9a9d9f', at(0, 2.1, 0)]]), mats.prop); p.castShadow = true; g.add(b, p); scene.add(g) }
  }
}

// ---------- tráva okolo auta ----------
let grass; const GN = 5200, GR = 46, gd = [];
function makeGrass() { const r = rng(77); grass = new T.InstancedMesh(geo.tuft, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), GN); grass.frustumCulled = false; grass.receiveShadow = true; for (let i = 0; i < GN; i++) gd.push({ x: r() * GR * 2, z: r() * GR * 2, s: (.7 + r() * 1.1) * (i % 9 ? 1 : 1.9), a: r() * 6, k: 1e9 }); scene.add(grass) }
const travaOk = (x, z, c) => c < 4 && !vPark(x, z) && !(typeof ZN !== 'undefined' && ZN.gor(x, z)) && near(x, z).d > .25 && nearP(x, z).d > .15 && !onPad(x, z) && !((c === 3 || c === 0) && city(x, z));
function rozsad(m, d, n, R, px, pz) {
  const D2 = R * 2, X0 = px - R, Z0 = pz - R; let ch = false;
  for (let i = 0; i < n; i++) { const g = d[i], x = X0 + ((g.x - X0) % D2 + D2) % D2, z = Z0 + ((g.z - Z0) % D2 + D2) % D2, k = x * 3 + z; if (Math.abs(k - g.k) < .01) continue; g.k = k; ch = true; const c = cls(x, z), ok = travaOk(x, z, c); m.setMatrixAt(i, at(x, hAt(x, z) - .02, z, ok ? g.s : 0, ok ? g.s * (c === 1 ? 1.5 : 1) : 0, ok ? g.s : 0, g.a)) }
  if (ch) m.instanceMatrix.needsUpdate = true;
}
function grassAt(px, pz) { if (!ultraV) rozsad(grass, gd, GN, GR, px, pz) }
// Vzdialenosť od kraja miesta, kde smie rásť tráva (záporná = nesmie)
const travaD = (x, z, les) => { const c = cls(x, z); if (c > 3 && !(les && c === 5) && !(les === 2 && c === 6) || vPark(x, z) || typeof ZN !== 'undefined' && ZN.gor(x, z) || onPad(x, z) || (c === 3 || c === 0) && city(x, z)) return -2; return Math.min(2, near(x, z).d - .25, nearP(x, z).d - .15) };
// Dohľad podľa kvality: časti mapy, jemný terén, podrobné stromy, trsy trávy
const DOH = [[1500, 420, 100, 1800], [2300, 760, 330, GN], [2300, 1200, 330, GN]];
function dohlad(q) { [VR, FR, TR, grass.count] = DOH[q]; update.k = 0; fx = -1e9 }

async function load(sc, data, prog) {
  scene = sc; const vys = nacitajVysky(); Object.assign(M, data); gw = M.gw; gh = M.gh; cs = M.cs; prog('Rozbaľujem mapu');
  let RY, LY, PA, RS, BX, RI, LI; [H, C, R, B, L, RY, LY, PA, RS, BX, RI, LI] = await Promise.all([gun(M.H, Int16Array), gun(M.C, Uint8Array), gun(M.R, Uint16Array), gun(M.B, Uint16Array), gun(M.L, Uint16Array), gun(M.RY, Uint16Array), gun(M.LY, Uint16Array), gun(M.P, Uint16Array), gun(M.RS, Uint8Array), gun(M.BX, Uint8Array), gun(M.RI, Uint8Array), gun(M.LI, Uint8Array)]); await vys;
  // medzi body mapy sú vložené ďalšie tam, kde sa cesta vlní; počet dielov úseku je v I
  const heights = (ws, A, I, K) => { let p = 0, q = 0; for (const w of ws) { const X = [w.x[0]], Z = [w.z[0]]; w.ov = [0]; for (let i = 1; i < w.x.length; i++) { const n = I[q++]; for (let k = 1; k <= n; k++) { const t = k / n; X.push(k === n ? w.x[i] : w.x[i - 1] + (w.x[i] - w.x[i - 1]) * t); Z.push(k === n ? w.z[i] : w.z[i - 1] + (w.z[i] - w.z[i - 1]) * t) } w.ov.push(X.length - 1) } w.x = X; w.z = Z; w.y = new Float32Array(X.length); let y = 0; for (let i = 0; i < X.length; i++, p++) { y = i ? y + (A[p] << 16 >> 16) : A[p]; w.y[i] = M.y0 + y / K } } };
  for (const w of decode(R, 2)) { laneInfo(w); prepWay(w); w.id = ways.length; w.fl = RS[w.id * 2] || 0; w.fw = RS[w.id * 2 + 1] || 0; ways.push(w) }
  for (const t of M.T) if (t[0] === 0) SEM.push([t[1] * M.u, t[2] * M.u]);
  heights(ways, RY, RI, M.yk); for (const w of ways) prepWay(w); M.obluky = obluky(); M.napojene = napoj(); for (const w of ways) prepWay(w); M.prechody = prechody();
  for (const w of decode(L, 2)) { w.br = !!(w.t & 4); w.t &= 3; if (w.br) { w.w = 4.2; w.rail = true } prepWay(w); w.id = lines.length; lines.push(w) }
  heights(lines, LY, LI, M.yl); for (const w of lines) prepWay(w); priecestia(); rieky(); zelen(); B = decode(B, 3); for (let i = 0, p = 0; i < B.length; i++, p += 6) { const b = B[i], v = BX[p + 2] | BX[p + 3] << 8; b.k = BX[p] & 31; b.fr = BX[p] >> 5; b.fl = BX[p + 1]; b.s = BX[p + 4]; b.wc = BX[p + 5]; b.rc = new T.Color().setRGB((v >> 11) / 31, (v >> 5 & 63) / 63, (v & 31) / 31, T.SRGBColorSpace || 'srgb').multiplyScalar(1.18); let a = 0; const n = b.x.length; for (let j = 0; j < n; j++) { const q = (j + 1) % n; a += b.x[j] * b.z[q] - b.x[q] * b.z[j] } if (a < 0) { b.x.reverse(); b.z.reverse() } }
  for (const [i, t, bg, fg] of M.BN) (B[i].nm = B[i].nm || []).push([t, bg, fg]);
  realita(); if (typeof STAV !== 'undefined') STAV.prirad(B); if (typeof DOMY !== 'undefined') DOMY.podrobne(B);
  const mid = (w, i) => slot(key((w.x[i] + w.x[i + 1]) / 2 / CH | 0, (w.z[i] + w.z[i + 1]) / 2 / CH | 0));
  for (const w of ways) for (let i = 0; i < w.x.length; i++) {
    if (w.b !== 4) { const k = Math.round(w.x[i] / M.u) * 65536 + Math.round(w.z[i] / M.u); let a = nodes.get(k); if (!a) nodes.set(k, a = []); a.push(w.id, i) }
    if (i === w.x.length - 1) continue; mid(w, i).r.push([w.id, i]); const e = w.w / 2 + 9, x0 = Math.min(w.x[i], w.x[i + 1]) - e, x1 = Math.max(w.x[i], w.x[i + 1]) + e, z0 = Math.min(w.z[i], w.z[i + 1]) - e, z1 = Math.max(w.z[i], w.z[i + 1]) + e;
    for (let a = Math.max(0, x0 / HC | 0); a <= x1 / HC; a++) for (let b = Math.max(0, z0 / HC | 0); b <= z1 / HC; b++) { const k = key(a, b); let h = hash.get(k); if (!h) hash.set(k, h = []); h.push(w.id, i) }
  }
  for (const w of lines) for (let i = 0; i < w.x.length - 1; i++) mid(w, i).l.push([w.id, i]);
  { const t = performance.now(); M.odsunute = [odsun(), Math.round(performance.now() - t)] }
  B.forEach((b, i) => slot(key(b.x[0] / CH | 0, b.z[0] / CH | 0)).b.push(i));
  // pavilón Carisma pod lávkou je prízemný
  for (const b of B) if (b.x.length === 4 && Math.abs(b.x[0] - 6064) < 3 && Math.abs(b.z[0] - 11792) < 3) { b.t = 4; b.h = 3.1; b.k = 4; b.fl = 1; b.s = 0 } else if (b.x.length < 14 && b.x.some((x, i) => Math.hypot(x - 6063, b.z[i] - 11788) < 7) && b.x.some((x, i) => Math.hypot(x - 6046, b.z[i] - 11783) < 9)) b.sk = 1; // samotná lávka je v mape ako dom
  prog('Maľujem krajinu'); await new Promise(r => setTimeout(r, 30));
  makeMats(); mats.prop0 = new T.MeshStandardMaterial({ color: '#d9dadb' }); makeGeo(); geoOkolie(); prog('Vyrovnávam cesty'); await new Promise(r => setTimeout(r, 20)); banking(); bridges(); makePads(); zastavky(); makeSegs(); chodniky(PA); nastupista(); rozdelOkolie(); terrain(); props(); makeGrass();
}
function setNight(n) { night = n; if (typeof STAV !== 'undefined') STAV.night(n); for (const k of ['w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6']) mats[k].emissiveIntensity = n * (k === 'w3' ? .7 : .85); for (const c of chunks.values()) if (c.nap) c.nap.material.emissiveIntensity = n * .75; mats.lamp.color.set(n ? '#fff0cf' : '#d8d8d0'); mats.pool.opacity = n * .8; /* svetlo lampy násobí farbu cesty, aby čiary ostali viditeľné */ Object.assign(mats.pool, { blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }); mats.pool.color.setScalar(4.4); for (const c of chunks.values()) if (c.pool) c.pool.visible = n > 0; for (const g of glow) g.visible = n > 0; mats.glass.emissiveIntensity = n * .55; mats.con.emissiveIntensity = .24 * (1 - n * .95); mats.rib.emissiveIntensity = .2 * (1 - n * .95); mats.ceil.color.set(n ? '#b9a98c' : '#8f9088'); for (const [m, k] of signs) m.emissiveIntensity = n * k }
const nodeAt = (w, i) => nodes.get(Math.round(w.x[i] / M.u) * 65536 + Math.round(w.z[i] / M.u)) || [];
return { DV, zdvih, kry, city, onRail, building, VODA, ultra, rieka, breh, voVode, nearP, pav, styl, druh, naTrase, M, ways, lines, solids, nodes, mats, Buf, LIFT, CH, grain, surf, deck, sup, railing, wayY, onPad, load, domy: () => B, zFotky, rovina, hAt, cls, near, update, solid, naraz, padli, krehka, potreba, setNight, zast, zasW, plocha, casti, pruhPosun, prof, kraje, B: () => B, grassAt, merge, at, tex, rng, nodeAt, hash, key, HC, chunks, dohlad, geo, hHr, zrkadlo, byChunk, travaD, SUMOK, PRESVIT, VECER, farba: b => PALB[b.wc || (FAR[b.k] || FAR[0])[hrs(b.x[0], b.z[0])() * (FAR[b.k] || FAR[0]).length | 0]], H1: () => H1 };
})();
