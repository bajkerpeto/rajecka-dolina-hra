// Chodci: chodia po chodníkoch, peších zónach a námestiach. Na vedľajšej ceste sa najprv rozhliadnu, hlavné cesty neprechádzajú.
// Po námestiach sa chodí voľne: každý si vyberie vlastný cieľ a ide k nemu miernym oblúkom. Hráč môže chodca zraziť, ten po chvíli vstane.
// Vzhľad a pohyby sú v postavy.js. Kreslia sa len ľudia v okolí hráča, každá postava jedným kreslením.
const LUDIA = (() => {
const T = THREE, HB = 16, DB = 20, DOS = 170, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const L = [], naCeste = [], U = [];      // ľudia, tí z nich, čo sú práve na ceste, uzly siete [x, z, cesta, index]
const hs = new Map(), hk = (x, z) => (x / HB | 0) * 4096 + (z / HB | 0), sus = new Map(), zle = new Map();
let P10 = null, scena, kr = [], ox = 1e9, oz = 0, tc = 0, ciel = 0, kand = [], lx = 1e9, lz = 0, PE = null;
// dláždené plochy z mapy (námestia, pešie zóny), po ktorých sa chodí krížom-krážom
const PLOCHY = [], VN = [];      // obrys a voľné miesta každej plochy
const vnutri = (p, x, z) => { let q = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) q = !q; return q };

// ---------- sieť ----------
function uzol(x, z, w, i) { const n = U.length; U.push([x, z, w, i, w ? PLOCHY.findIndex(p => x > p.b[0] && x < p.b[1] && z > p.b[2] && z < p.b[3] && vnutri(p, x, z)) : i]); const k = hk(x, z), a = hs.get(k); if (a) a.push(n); else hs.set(k, [n]); return n }
function siet() {
  for (const o of SV.M.OB || []) { if (o[0] !== 5) continue; const p = []; let a = 0; for (let i = 2; i < o.length; i += 2) p.push([o[i], o[i + 1]]); p.forEach((q, i) => { const e = p[(i + 1) % p.length]; a += q[0] * e[1] - e[0] * q[1] }); if (Math.abs(a) < 500) continue; const X = p.map(q => q[0]), Z = p.map(q => q[1]); p.b = [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)]; PLOCHY.push(p); VN.push([]) }
  for (const w of SV.pav) { w.u0 = U.length; for (let i = 0; i < w.x.length; i++) uzol(w.x[i], w.z[i], w, i) }
  PLOCHY.forEach((p, k) => { for (let x = p.b[0]; x < p.b[1]; x += 4.5) for (let z = p.b[2]; z < p.b[3]; z += 4.5) { const a = x + rnd(-1.6, 1.6), b = z + rnd(-1.6, 1.6); if (vnutri(p, a, b) && SV.near(a, b).d > 1) VN[k].push(uzol(a, b, null, k)) } });
}
const zivy = n => { const [, , w, i] = U[n]; return !w || !w.g[i] };
// Lavičky, kvetináče, lampy a fontány: pridajú sa, keď je štvorec mapy postavený
const PK = new Map(), pk1 = (x, z, r) => { const k = hk(x, z), a = PK.get(k); if (a) a.push([x, z, r]); else PK.set(k, [[x, z, r]]) };
function prekazky(c) {
  c.ludia = 1;
  // terasy podnikov (miesta3.js): predné zábradlie 7 x 0,2 m a bočné 0,16 x 3,8 m; dnu medzi stoly sa nechodí
  const M = (c.cols || []).filter(o => o.x.length === 4).map(({ x: X, z: Z }) => ({ X, Z, a: Math.hypot(X[1] - X[0], Z[1] - Z[0]), b: Math.hypot(X[2] - X[1], Z[2] - Z[1]), x: (X[0] + X[2]) / 2, z: (Z[0] + Z[2]) / 2 })), je = (o, a, b) => Math.abs(o.a - a) < .02 && Math.abs(o.b - b) < .02;
  for (const o of M) if (je(o, 7, .2)) { const b = M.find(q => je(q, .16, 3.8) && Math.hypot(q.x - o.x, q.z - o.z) < 4.5); if (!b) continue; const ux = (o.X[1] - o.X[0]) / 7, uz = (o.Z[1] - o.Z[0]) / 7, e = (b.x - o.x) * -uz + (b.z - o.z) * ux > 0 ? 1 : -1; for (const i of [-2.35, 0, 2.35]) for (const j of [1, 3.1]) pk1(o.x + ux * i - uz * e * j, o.z + uz * i + ux * e * j, 1.35) }
  const D = [[SV.geo.hlamp, .22], [SV.geo.lavic, .8], [SV.geo.kvet, .62]], m = new T.Matrix4(); c.g.traverse(o => { if (!o.isInstancedMesh) return; const q = D.find(d => d[0] === o.geometry); if (!q) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); pk1(m.elements[12] + o.position.x, m.elements[14] + o.position.z, q[1]) } });
}
const prek = (x, z, r) => { for (let i = (x - 3) / HB | 0; i <= ((x + 3) / HB | 0); i++) for (let j = (z - 3) / HB | 0; j <= ((z + 3) / HB | 0); j++) { const a = PK.get(i * 4096 + j); if (a) for (const o of a) if (Math.abs(o[0] - x) < o[2] + r && Math.abs(o[1] - z) < o[2] + r && Math.hypot(o[0] - x, o[1] - z) < o[2] + r) return o } return null };
// Stojí na uzle dom, strom alebo stĺp? Kým sa okolie nepostaví, nevie sa.
function volny(n) {
  if (!zivy(n)) return false; const r = zle.get(n); if (r !== undefined) return r; const [x, z, w] = U[n], c = SV.chunks.get(SV.key(Math.floor(x / SV.CH), Math.floor(z / SV.CH))); if (!c || !c.done) return false; if (!c.ludia) prekazky(c);
  const ok = (w || !prek(x, z, .5)) && !SV.solid(x, z, .32, SV.hAt(x, z)) && !SV.onRail(x, z); zle.set(n, ok); return ok;
}
const okolo = (x, z, r, f) => { for (let i = (x - r) / HB | 0; i <= ((x + r) / HB | 0); i++) for (let j = (z - r) / HB | 0; j <= ((z + r) / HB | 0); j++) { const a = hs.get(i * 4096 + j); if (a) for (const n of a) f(n) } };
// Prechod medzi dvoma bodmi: 0 = po chodníku, 1 = cez vedľajšiu cestu, -1 = nedá sa
function prechod(a, b, c, d) {
  const l = Math.hypot(c - a, d - b), k = Math.max(2, Math.ceil(l / 1.2)); let r = 0; for (let i = 1; i < k; i++) { const x = a + (c - a) * i / k, z = b + (d - b) * i / k; if (SV.onRail(x, z) || SV.onPad(x, z) || prek(x, z, .3) || SV.solid(x, z, .25, SV.hAt(x, z))) return -1; const h = SV.near(x, z); if (h.d < -.15) { if (h.w.b < 3 || h.w.br) return -1; if (h.w.b === 3) r = 1 } } return r;
}
function susedia(n) {
  let s = sus.get(n); if (s) return s; s = []; const [x, z, w, i] = U[n], je = m => s.some(q => q[0] === m); let kon = !w;
  if (w) for (const d of [-1, 1]) {
    let j = i + d; if (j < 0 || j >= w.x.length) { kon = true; continue } if (!w.g[j]) { s.push([w.u0 + j, 0]); continue }
    kon = true; let l = 0; while (j >= 0 && j < w.x.length && w.g[j] && l < 15) { l += Math.hypot(w.x[j] - w.x[j - d], w.z[j] - w.z[j - d]); j += d } if (j < 0 || j >= w.x.length || w.g[j]) continue; const p = prechod(x, z, w.x[j], w.z[j]); if (p >= 0) s.push([w.u0 + j, p]);
  }
  // napojenie na iný chodník, na koncoch aj cez ulicu
  const R = kon && w ? 11 : w ? 3 : 6.6, best = new Map(); okolo(x, z, R, m => { if (m === n || !zivy(m)) return; const [a, b, v] = U[m], d = Math.hypot(a - x, b - z); if (d > R || v && v === w || je(m)) return; if (!v && !w) { s.push([m, -2]); return } const k = v ? v.id : -1, q = best.get(k); if (!q || d < q[0]) best.set(k, [d, m]) });
  for (const [d, m] of [...best.values()].sort((a, b) => a[0] - b[0]).slice(0, 5)) { const v = U[m][2], bl = (w ? w.w : 2) / 2 + (v ? v.w : 2) / 2 + 1; if (!kon && d > bl) continue; const p = prechod(x, z, U[m][0], U[m][1]); if (p < 0 || !p && d > bl + 2.5) continue; s.push([m, p]) }
  s = s.filter(q => { if (q[1] !== -2) return true; q[1] = prechod(x, z, U[q[0]][0], U[q[0]][1]); return q[1] === 0 });
  sus.set(n, s); return s;
}
// výška povrchu: na chodníku rovnako ako ho kreslí svet.js, inak cesta alebo terén
const hran = (w, j) => { const c = w.vy || (w.vy = []); if (c[j]) return c[j]; const nx = w.nx[j], nz = w.nz[j], h = w.w / 2, a = SV.hAt(w.x[j] - nx * h, w.z[j] - nz * h), b = SV.hAt(w.x[j] + nx * h, w.z[j] + nz * h), f = w.lf[j], k = w.ks[j]; let p, q; if (k < 0) { p = a + f; q = Math.max(b + .06, p - .05) } else if (k > 0) { q = b + f; p = Math.max(a + .06, q - .05) } else { p = a + f; q = b + f; const m = SV.hAt(w.x[j], w.z[j]) + f - .02 - (p + q) / 2; if (m > 0) { p += m; q += m } } return c[j] = [p, q] };
const okraj5 = (x, z) => PLOCHY.some(p => x > p.b[0] && x < p.b[1] && z > p.b[2] && z < p.b[3] && vnutri(p, x, z));
function vyska(x, z) {
  let v = -1e9; if (okraj5(x, z)) v = SV.hAt(x, z) + .09; const h = SV.near(x, z); if (h.d < 0) v = Math.max(v, SV.hAt(x, z) + SV.LIFT[h.w.b]);
  okolo(x, z, 4, n => { const [ax, az, w, i] = U[n]; if (!w || i + 1 >= w.x.length || w.g[i] || w.g[i + 1]) return; const dx = w.x[i + 1] - ax, dz = w.z[i + 1] - az, l = dx * dx + dz * dz || 1, t = ((x - ax) * dx + (z - az) * dz) / l; if (t < -.02 || t > 1.02) return; const nx = w.nx[i] + (w.nx[i + 1] - w.nx[i]) * t, nz = w.nz[i] + (w.nz[i + 1] - w.nz[i]) * t, o = ((x - ax - dx * t) * nx + (z - az - dz * t) * nz) / (w.w / 2); if (Math.abs(o) > 1.02) return; const A = hran(w, i), B = hran(w, i + 1), s = (o + 1) / 2; v = Math.max(v, (A[0] + (A[1] - A[0]) * s) * (1 - t) + (B[0] + (B[1] - B[0]) * s) * t) });
  return v > -1e8 ? v : SV.hAt(x, z) + .02;
}

// ---------- správanie ----------
const sirka = n => { const w = U[n][2]; return w ? Math.max(.12, w.w / 2 - .42) : 1.2 };
// Na námestí: vlastný cieľ kdekoľvek na ploche, ku ktorému vedie voľná cesta
function volnyCiel(n) {
  const [x, z, , , p] = U[n]; if (!(p >= 0)) return -1; const V = VN[p]; for (let t = 0; t < 5; t++) { const m = V[Math.random() * V.length | 0], d = Math.hypot(U[m][0] - x, U[m][1] - z); if (m !== n && d > 9 && d < 62 && volny(m) && prechod(x, z, U[m][0], U[m][1]) === 0) return m } return -1;
}
function dalej(c) {      // kam z uzla c.m: radšej rovno, späť len keď sa inak nedá
  if (U[c.m][4] >= 0 && Math.random() < (U[c.m][2] ? .3 : .72)) { const m = volnyCiel(c.m); if (m >= 0) { c.q = m; c.qp = 0; return } }
  const S = susedia(c.m).filter(q => q[0] !== c.n && volny(q[0])), [x, z] = U[c.m], [a, b] = U[c.n]; let l = Math.hypot(x - a, z - b) || 1; const ux = (x - a) / l, uz = (z - b) / l; let s = 0; const W = S.map(q => { const [e, f] = U[q[0]], d = Math.hypot(e - x, f - z) || 1, k = ((e - x) * ux + (f - z) * uz) / d, v = Math.exp(k * 2.6) * (q[1] ? .35 : 1) * (k < -.5 ? .05 : 1); s += v; return v });
  if (!S.length) { c.q = c.n; c.qp = c.pr; return } let r = Math.random() * s, i = 0; while ((r -= W[i]) > 0 && i < S.length - 1) i++; c.q = S[i][0]; c.qp = S[i][1];
}
// Je cesta voľná na prejdenie? Pozerá aj na hráča.
function volnaCesta(c) {
  const [a, b] = U[c.m], [d, e] = U[c.q], x = (a + d) / 2, z = (b + e) / 2, l = Math.hypot(d - a, e - b), t = l / c.v0 + 1.2;
  for (const v of [PE, ...PREM.cars]) { if (v !== PE && !v.on) continue; const dx = x - v.x, dz = z - v.z; if (Math.abs(dx) + Math.abs(dz) > 170) continue; const s = Math.abs(v.v), o = v.v < 0 ? -1 : 1, f = (dx * v.fx + dz * v.fz) * o, k = Math.abs(dx * v.fz - dz * v.fx); if (f > -v.L / 2 - 1.5 && k < l / 2 + 3 + f * .12 && f - v.L / 2 < s * t + (s < .3 ? 1.2 : 7)) return false } return true;
}
function postav(c, n, m, pr) { const [x, z] = U[n]; c.pad = null; c.pw = 0; c.hro = null; c.des = 0; c.obl = rnd(-1, 1); c.kc = c.kt = 0; c.n = n; c.m = m; c.pr = pr; c.x = x; c.z = z; c.st = 0; c.cak = 0; c.uh = 0; c.uhx = c.uhz = 0; c.v = c.v0; c.mix = 1; c.y = vyska(x, z); const [a, b] = U[m]; c.a = Math.atan2(a - x, b - z); c.k = c.kc = Math.random() < .75 ? rnd(.05, .95) : rnd(-.8, .1); c.on = true; dalej(c) }
function zrod(blizko, cf) {
  for (let t = 0; t < 8 && kand.length; t++) {
    const n = kand[Math.random() * kand.length | 0], [x, z] = U[n], dx = x - PE.x, dz = z - PE.z, d = Math.hypot(dx, dz); if (d < 9 || d > DOS - 12 || !blizko && d < 85 && dx * cf[0] + dz * cf[1] > d * .2 || !blizko && d < 26) continue;
    if (!volny(n) || L.some(q => q.on && Math.abs(q.x - x) + Math.abs(q.z - z) < 2.4)) continue; let S = susedia(n).filter(q => !q[1] && volny(q[0])); if (U[n][4] >= 0) { const m = volnyCiel(n); if (m >= 0) S = [[m, 0]] } if (!S.length) continue; const s = S[Math.random() * S.length | 0];
    const prvy = novy(); postav(prvy, n, s[0], 0); if (U[n][4] >= 0 && Math.random() < .35) prvy.st = rnd(3, 14);
    // každý štvrtý ide s niekým vedľa seba
    if (Math.random() < .25) { const d2 = novy(prvy.t); postav(d2, n, s[0], 0); d2.vod = prvy; d2.v0 = prvy.v0; d2.x -= Math.cos(d2.a) * .72; d2.z += Math.sin(d2.a) * .72; d2.st = prvy.st } return prvy;
  } return null;
}
function novy(nie = -1) {
    // z desiatich postáv tá, ktorá je v okolí najmenej
    const poc = P10.map((_, i) => L.filter(q => q.on && q.t === i).length + Math.random() * .9 + (i === nie ? 99 : 0)), ty = poc.indexOf(Math.min(...poc)), o = P10[ty].o; let c = L.find(q => !q.on); if (!c) L.push(c = {}); Object.assign(c, { t: ty, o, s: o.vy / 1.78 * rnd(.975, 1.025), v0: o.v * rnd(.92, 1.08), ph: Math.random(), id: Math.random(), vod: null, on: true }); return c;
}
// ---------- zrážka ----------
// Telo sú dva body (nohy a hlava) spojené tyčou: letia, odrážajú sa a šúchajú po zemi, kým nezastanú.
const LB = 1.55, RB = .14;
function zraz(c, v, sp, w) {
  const dx = v.fx * w, dz = v.fz * w, b = (-(c.x - v.x) * v.fz + (c.z - v.z) * v.fx) / (v.W / 2), bo = cl(b, -1, 1) * sp * .16, vy = Math.min(5.2, sp * .24), vysoke = (v.H || 1.45) > 1.9, L2 = LB * c.s, k = Math.min(sp, 34), P = (y, f, u) => ({ x: c.x, y: c.y + y, z: c.z, vx: dx * k * f - v.fz * bo, vy: u, vz: dz * k * f + v.fx * bo });
  c.pad = { F: P(RB, vysoke ? .95 : 1.02, vy * .75), H: P(RB + L2, vysoke ? .9 : .5, vy * 1.15), fx: Math.sin(c.a), fy: 0, fz: Math.cos(c.a), t: 0, kl: 0, vst: 0, cas: 5 + Math.min(14, sp * .55) + Math.random() * 3, pr: .4, lim: .35, zem: 0, sp }; c.st = 0; c.vod = null; c.v = 0; for (const e of L) if (e.vod === c) e.vod = null;
  for (const e of L) if (e.on && e !== c && !e.pad && Math.hypot(e.x - c.x, e.z - c.z) < 20) { e.des = rnd(4, 8); e.dx = e.x - v.x; e.dz = e.z - v.z; e.st = 0; if ((U[e.m][0] - e.x) * e.dx + (U[e.m][1] - e.z) * e.dz < 0 && e.pr !== 1) { const n = e.n; e.n = e.m; e.m = n; dalej(e) } }
  listen.naraz?.(sp, c);
}
function krokPadu(c, dt) {
  const p = c.pad, L2 = LB * c.s, B = [p.F, p.H]; p.t += dt; c.pw = Math.min(1, c.pw + dt * 9);
  if (p.vst > 0) {      // vstáva: cez podrep na nohy
    p.vst += dt / 2.3; const k = p.vst, e = cl((k - .05) / .5), q = e * e * (3 - 2 * e), u = new T.Vector3(p.ux * (1 - q), p.uy * (1 - q) + q, p.uz * (1 - q)).normalize(); p.H.x = p.F.x + u.x * L2; p.H.y = p.F.y + u.y * L2; p.H.z = p.F.z + u.z * L2; p.lim = k < .55 ? 1 - .7 * cl(k / .5) : .3 * (1 - cl((k - .55) / .4));
    if (e > 0) { p.fx += (p.gx - p.fx) * Math.min(1, dt * 5); p.fz += (p.gz - p.fz) * Math.min(1, dt * 5); p.fy *= 1 - Math.min(1, dt * 5) } c.x = p.F.x; c.z = p.F.z; c.y = p.F.y - RB; if (k >= 1) { c.a = Math.atan2(p.fx, p.fz); c.y = vyska(c.x, c.z); c.pad = null; c.v = 0; c.mix = 0; c.pz = 1; c.des = 3; c.dx = Math.sin(c.a); c.dz = Math.cos(c.a) } return;
  }
  const g = B.map(b => vyska(b.x, b.z) + RB), n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; let dot = 0;
  for (let i = 0; i < n; i++) {
    for (const b of B) { b.vy -= 9.81 * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h }
    const dx = p.H.x - p.F.x, dy = p.H.y - p.F.y, dz = p.H.z - p.F.z, l = Math.hypot(dx, dy, dz) || 1, e = (l - L2) / l / 2, rv = ((p.H.vx - p.F.vx) * dx + (p.H.vy - p.F.vy) * dy + (p.H.vz - p.F.vz) * dz) / l / l / 2; for (const [b, s] of [[p.F, 1], [p.H, -1]]) { b.x += dx * e * s; b.y += dy * e * s; b.z += dz * e * s; b.vx += dx * rv * s; b.vy += dy * rv * s; b.vz += dz * rv * s }
    B.forEach((b, j) => { if (b.y < g[j]) { dot++; b.y = g[j]; if (b.vy < 0) b.vy *= b.vy < -1.5 ? -.24 : 0; const f = Math.hypot(b.vx, b.vz), q = Math.max(0, 1 - 6.2 * h / (f || 1)); b.vx *= q; b.vz *= q } });
  }
  for (const b of B) { const s = SV.solid(b.x, b.z, .2, b.y); if (s) { b.x += s.nx * s.d; b.z += s.nz * s.d; const q = b.vx * s.nx + b.vz * s.nz; if (q < 0) { b.vx -= s.nx * q * 1.3; b.vz -= s.nz * q * 1.3 } } }
  // auto pod letiacim telom: kapota a strecha ho nesú, ležiace telo auto prejde
  const v = PE, w = v.v < 0 ? -1 : 1, sp = Math.abs(v.v), y0 = v.y, Hs = v.H || 1.45; if (Math.abs(c.x - v.x) + Math.abs(c.z - v.z) < 9) {
    const km = -((p.F.x + p.H.x) / 2 - v.x) * v.fz + ((p.F.z + p.H.z) / 2 - v.z) * v.fx;      // z auta sa šmýka na bližší bok
    for (const b of B) { const dx = b.x - v.x, dz = b.z - v.z, f = dx * v.fx + dz * v.fz, k = -dx * v.fz + dz * v.fx; if (Math.abs(f) > v.L / 2 || Math.abs(k) > v.W / 2 || b.y < y0 + .45) continue; const st = Hs > 1.9 ? Hs : f > v.L * .24 ? .98 : f > v.L * .08 ? 1.2 : f > -v.L * .36 ? Hs : 1.05, t = y0 + st + RB; if (b.y < t) { if (b.y > t - .55) { b.y = t; b.vy = Math.max(b.vy, .4); const u = Math.min(1, dt * 1.1), q = (km < 0 ? -1 : 1) * (sp < 4 ? 9 : 3.5) * dt; b.vx += (v.fx * v.v - b.vx) * u - v.fz * q; b.vz += (v.fz * v.v - b.vz) * u + v.fx * q } else if (f * w > 0) { const e = v.L / 2 - Math.abs(f) + .02; b.x += v.fx * w * e; b.z += v.fz * w * e; const r = b.vx * v.fx + b.vz * v.fz; b.vx += v.fx * (v.v * 1.03 - r); b.vz += v.fz * (v.v * 1.03 - r) } } }
    const mx = (p.F.x + p.H.x) / 2 - v.x, mz = (p.F.z + p.H.z) / 2 - v.z, my = (p.F.y + p.H.y) / 2 - y0, f = (mx * v.fx + mz * v.fz) * w, k = Math.abs(-mx * v.fz + mz * v.fx), pod = my < .45 && my > -.6 && k < v.W / 2 + .3 && Math.abs(f) < v.L / 2; p.pr -= dt; const os = !pod ? 0 : f > 0 ? 1 : 2; if (os && os !== p.os && sp > .8 && p.pr < 0) { listen.prejdenie?.(sp); for (const b of B) { b.vx += v.fx * w * sp * rnd(.05, .16); b.vz += v.fz * w * sp * rnd(.05, .16); b.vy += rnd(.3, .9) } p.kl += rnd(-4, 4); p.cas = Math.max(p.cas, p.t + 5) } if (os !== p.os) p.os = os; if (pod) p.cas = Math.max(p.cas, p.t + 1.5);
  }
  // pretáčanie okolo osi tela; na zemi skončí na chrbte alebo na bruchu
  const ux = (p.H.x - p.F.x) / L2, uy = (p.H.y - p.F.y) / L2, uz = (p.H.z - p.F.z) / L2; { const d = p.fx * ux + p.fy * uy + p.fz * uz; p.fx -= ux * d; p.fy -= uy * d; p.fz -= uz * d; let l = Math.hypot(p.fx, p.fy, p.fz); if (l < .05) { p.fx = uz; p.fy = 0; p.fz = -ux; l = Math.hypot(ux, uz) || 1 } p.fx /= l; p.fy /= l; p.fz /= l }
  const vx = (p.F.vx + p.H.vx) / 2, vz = (p.F.vz + p.H.vz) / 2, sm = Math.hypot(vx, vz), lezi = dot > 0 && Math.abs(uy) < .5; const bx = uy * p.fz - uz * p.fy, by = uz * p.fx - ux * p.fz, bz = ux * p.fy - uy * p.fx; if (p.t < .1) p.kl = p.kl || rnd(-5, 5); if (lezi) { const valenie = (vx * uz - vz * ux) * 3.2; p.kl += (valenie - p.kl) * Math.min(1, dt * 6); if (sm < 1.6) p.kl = cl((p.fy >= 0 ? 1 : -1) * by * 7, -5, 5) } { const a = p.kl * dt, C = Math.cos(a), S = Math.sin(a); p.fx = p.fx * C + bx * S; p.fy = p.fy * C + by * S; p.fz = p.fz * C + bz * S }
  const tl = lezi && p.t > .4 ? 1 : .6 + .1 * Math.sin(p.t * 11); p.lim += (tl - p.lim) * Math.min(1, dt * 7);
  c.x = (p.F.x + p.H.x) / 2; c.z = (p.F.z + p.H.z) / 2; c.y = Math.min(p.F.y, p.H.y) - RB;
  if ((lezi || p.t > p.cas + 3) && sm < .4 && p.t > p.cas && !(Math.hypot(c.x - v.x, c.z - v.z) < 6 && sp > 1)) { p.vst = .001; p.ux = ux; p.uy = uy; p.uz = uz; for (const b of B) b.vx = b.vy = b.vz = 0; const l = Math.hypot(ux, uz) || 1; const s = p.fy > 0 ? 1 : -1; p.gx = ux / l * s; p.gz = uz / l * s }
}
function krok(c, dt) {
  if (c.pad) { krokPadu(c, dt); return } if (c.pw > 0) c.pw = Math.max(0, c.pw - dt * 4);
  // cieľ kus pred sebou na trase, po pravej strane chodníka
  if (c.vod && (!c.vod.on || c.vod.pad)) c.vod = null; if (c.vod) { const V = c.vod; c.n = V.n; c.m = V.m; c.q = V.q; c.pr = V.pr; c.qp = V.qp }
  let vt = c.v0; const [ax, az] = U[c.n], [bx, bz] = U[c.m], l = Math.hypot(bx - ax, bz - az) || 1, tx = (bx - ax) / l, tz = (bz - az) / l, s = (c.x - ax) * tx + (c.z - az) * tz, V = c.vod;
  if ((c.kt -= dt) < 0) { c.kt = rnd(5, 14); c.kc = cl(c.kc + rnd(-.45, .45), -.7, 1) } c.k += (c.kc - c.k) * dt * .35;
  let gx, gz; if (V) {      // vo dvojici: vedľa druhého, pri zastavení otočený k nemu
    const S = Math.sin(V.a), C = Math.cos(V.a), px = V.x - C * .72, pz = V.z + S * .72, f = (px - c.x) * S + (pz - c.z) * C, d = Math.hypot(px - c.x, pz - c.z); c.st = 0; vt = V.v < .15 && d < .5 ? 0 : cl(V.v + f * 1.3, 0, 2.1); gx = px + S * 1.6; gz = pz + C * 1.6; if (d > 2) { gx = px; gz = pz; vt = Math.max(vt, 1.4) } if (!vt) { gx = V.x; gz = V.z; V.poz = Math.atan2(c.x - V.x, c.z - V.z); c.poz = 1 } else c.poz = null; if (d > 14) c.vod = null;
  } else if (s > l - (U[c.m][2] ? .35 : .9) || c.qp !== 1 && c.pr !== 1 && Math.hypot(c.x - bx, c.z - bz) < 2.4 && (c.zt > .9 || (c.x - bx) * (U[c.q][0] - bx) + (c.z - bz) * (U[c.q][1] - bz) > .1)) {      // v ohybe stačí byť pri uzle
    if (c.qp === 1 && !volnaCesta(c)) { vt = 0; c.cak += dt; c.poz = Math.atan2(U[c.q][0] - bx, U[c.q][1] - bz); if (c.cak > 14) { c.q = c.n; c.qp = c.pr; c.cak = 0 } }
    else { c.cak = 0; c.poz = null; c.n = c.m; c.m = c.q; c.pr = c.qp; dalej(c); if (!c.pr && !c.st) { const w = U[c.n][2], r = Math.random(); if (!c.des && r < (w ? w.w > 3 ? .006 : .0025 : .4)) c.st = rnd(4, 22) } }
    gx = c.x + Math.sin(c.a); gz = c.z + Math.cos(c.a); if (!vt) { gx = c.x + Math.sin(c.poz); gz = c.z + Math.cos(c.poz) } else { const [qx, qz] = U[c.m]; gx = qx; gz = qz }
  } else {
    let e = s + 1.5, px = ax + tx * e, pz = az + tz * e, ux = tx, uz = tz, o = Math.min(sirka(c.n), sirka(c.m)); if (e > l) { const [qx, qz] = U[c.q], d = Math.hypot(qx - bx, qz - bz) || 1; if (c.qp === 1 || c.q === c.n) { px = bx; pz = bz } else { ux = (qx - bx) / d; uz = (qz - bz) / d; px = bx + ux * (e - l); pz = bz + uz * (e - l); o = Math.min(o, sirka(c.q)) } } const volne = !U[c.n][2] && !U[c.m][2] || l > 9; o = volne ? c.obl * Math.min(4.5, l * .13) * Math.sin(Math.PI * cl(e / l)) : o * c.k; gx = px - uz * o; gz = pz + ux * o;
  }
  if (c.des > 0) { c.des = Math.max(0, c.des - dt); vt = c.v0 * 1.95; c.st = 0 }
  if (c.st > 0) { c.st -= dt; vt = 0; if (c.st < 0) c.st = 0 } else if (!V && vt) c.poz = null;
  if (c.st > 0 && c.poz != null) { gx = c.x + Math.sin(c.poz); gz = c.z + Math.cos(c.poz) }
  if (c.pr === 1 && vt) vt *= 1.18;
  // iní ľudia: obísť vpravo, v tesnej blízkosti spomaliť
  let bo = 0; const sa = Math.sin(c.a), ca = Math.cos(c.a); for (const e of L) if (e !== c && e.on && e.vod !== c && c.vod !== e) { const dx = e.x - c.x, dz = e.z - c.z; if (dx > 2.2 || dx < -2.2 || dz > 2.2 || dz < -2.2) continue; const f = dx * sa + dz * ca, r = -dx * ca + dz * sa, d = Math.hypot(dx, dz); if (f > 0 && Math.abs(r) < .62) { bo += (r > .12 ? -1 : 1) * (1 - d / 3.2); if (d < .75 && vt) vt *= .45 } if (d < .5) { const q = (.5 - d) * Math.min(1, dt * 5) / (d || 1); c.x -= dx * q; c.z -= dz * q } }
  // lavičky a kvetináče: včas uhnúť, nikdy cez ne
  if (vt) { const o = prek(c.x + sa * .9, c.z + ca * .9, .42); if (o) { const r = -(o[0] - c.x) * ca + (o[1] - c.z) * sa; bo += r > 0 ? -1.3 : 1.3 } } { const h = SV.solid(c.x, c.z, .24, c.y); if (h) { const q = Math.min(h.d, dt * 1.6); c.x += h.nx * q; c.z += h.nz * q } } { const o = prek(c.x, c.z, .2); if (o) { const dx = c.x - o[0], dz = c.z - o[1], d = Math.hypot(dx, dz) || 1, q = Math.min(o[2] + .2 - d, dt * 2); c.x += dx / d * q; c.z += dz / d * q } }
  // auto sa rúti na chodca: odskočí nabok
  c.uh = Math.max(0, c.uh - dt); for (const v of c.blz) { const w = v.v < 0 ? -1 : 1, sp = Math.abs(v.v), dx = c.x - v.x, dz = c.z - v.z, f = (dx * v.fx + dz * v.fz) * w, r = -dx * v.fz + dz * v.fx, m = v.W / 2 + (v === PE ? .42 : .2), ja = v === PE; if (ja && sp > 2.8 && Math.abs(f) < v.L / 2 + .16 && Math.abs(r) < v.W / 2 + .14) { zraz(c, v, sp, w); return }
    if (sp > 1.5 && f > -v.L / 2 && f < v.L / 2 + sp * 1.25 + .6 && Math.abs(r) < m + .25) { if (ja) { const n = performance.now(); if (!c.hro || n - c.hro.t > 2500) c.hro = { ano: Math.random() < (sp < 7 ? .55 : sp < 15 ? .35 : .2) }; c.hro.t = n; if (!c.hro.ano) continue } const z2 = r >= 0 ? 1 : -1; c.uh = .55; c.uhx = -v.fz * z2; c.uhz = v.fx * z2; c.uhv = Math.max(2.6, Math.min(6, (m + .5 - Math.abs(r)) / Math.max(.12, (f - v.L / 2) / sp))) }
    if (Math.abs(f) < v.L / 2 + .25 && Math.abs(r) < m) { const z2 = r >= 0 ? 1 : -1, k = m - Math.abs(r); c.x += -v.fz * z2 * k; c.z += v.fx * z2 * k } }
  if (c.uh > 0) { const k = c.uhv * dt, nx = c.x + c.uhx * k, nz = c.z + c.uhz * k; if (!SV.solid(nx, nz, .25, c.y)) { c.x = nx; c.z = nz } vt = Math.max(vt, 1); c.st = 0 }
  c.v += cl(vt - c.v, -4 * dt, 2.6 * dt); if (vt || c.poz != null) { const h = Math.atan2(gx - c.x, gz - c.z) - bo * .55, d = Math.atan2(Math.sin(h - c.a), Math.cos(h - c.a)); c.a += cl(d * Math.min(1, dt * 6), -3.4 * dt, 3.4 * dt); if (Math.abs(d) > 1.1) c.v = Math.min(c.v, .55) }
  const k = c.v * dt; c.x += Math.sin(c.a) * k; c.z += Math.cos(c.a) * k; c.ph = (c.ph + (k + (c.uh > 0 ? c.uhv * dt * .5 : 0)) / (P10[c.t].krok * c.s / (c.o.vy / 1.78))) % 1; c.id = (c.id + dt / 7) % 1; c.mix += cl(cl(c.v / .5) - c.mix, -dt * 3.5, dt * 3.5);
  // šliape na mieste proti prekážke: otočí sa a ide inam, a keď nepomôže ani to, zmizne (ak sa naň hráč nepozerá zblízka)
  if (!V && c.v > .25 && !(c.st > 0)) { c.zt = (c.zt || 0) + dt; if (c.zx == null || Math.hypot(c.x - c.zx, c.z - c.zz) > .8) { c.zx = c.x; c.zz = c.z; if (c.zt < 2) c.zk = 0; c.zt = 0 } else if (c.zt > 2.5) { c.zt = 0; c.zk = (c.zk || 0) + 1; if (c.zk > 2 && c.d > 30) c.on = false; else { const n = c.n; c.n = c.m; c.m = n; c.k = c.kc = -c.k; c.obl = 0; dalej(c) } } } else c.zt = 0;
  // zablúdil: vráti sa na trasu
  if (Math.hypot(c.x - ax - tx * cl(s, 0, l), c.z - az - tz * cl(s, 0, l)) > 5) { c.zab = (c.zab || 0) + dt; if (c.zab > 8) { c.on = false; c.zab = 0 } } else c.zab = 0;
}

// ---------- kreslenie ----------
const ZAS = 14, JED = new T.Vector3(1, 1, 1), VX = new T.Vector3(), VY = new T.Vector3(), VZ = new T.Vector3(); let M4, V3, Q4, OY, fr, pm, gu;
const listen = {};
function init(sc) {
  if (P10) return; scena = sc; siet(); for (const [x, z, q] of SV.M.FO || []) pk1(x, z, (q || 1.6) + .15); P10 = POSTAVY.init(); M4 = new T.Matrix4(); V3 = new T.Vector3(); Q4 = new T.Quaternion(); OY = new T.Vector3(0, 1, 0); fr = new T.Frustum(); pm = new T.Matrix4(); gu = new T.Sphere(new T.Vector3(), 2);
  kr = P10.map(p => p.tvar.map(g => { const ia = new T.InstancedBufferAttribute(new Float32Array(ZAS * 4), 4); ia.setUsage(T.DynamicDrawUsage); g.setAttribute('ia', ia); const m = new T.InstancedMesh(g, p.mat, ZAS); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.customDepthMaterial = p.tien; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; m.visible = false; sc.add(m); return m }));
}
function update(dt, pe, cam, noc, kv) {
  if (!P10) return; PE = pe; const skok = Math.hypot(pe.x - lx, pe.z - lz) > 90; lx = pe.x; lz = pe.z; if (skok) { for (const c of L) c.on = false; tc = 0 }
  if ((tc -= dt) <= 0) {      // koľko ľudí sem patrí: v pešej zóne husto, na dedine zriedka, v noci takmer nikto
    tc = .6; kand = []; for (const p of P10) p.mat.emissiveIntensity = noc ? .085 : 0; let q = 0; okolo(pe.x, pe.z, DOS, n => { const [x, z, w] = U[n]; if (Math.hypot(x - pe.x, z - pe.z) > DOS || !zivy(n)) return; const a = w ? w.w > 3 ? 3 : 1 : 3; for (let i = 0; i < a; i++) kand.push(n); q += w ? w.w > 3 ? .14 : .036 : .12 }); ciel = Math.round(Math.min(kv ? 60 : 24, q) * (noc ? .22 : 1)); if (q > .5) ciel = Math.max(ciel, noc ? 1 : 3);
  }
  const cf = [cam.matrixWorld.elements[8], cam.matrixWorld.elements[10]].map(v => -v); let ziv = 0; naCeste.length = 0;
  for (const c of L) { if (!c.on) continue; const d = Math.hypot(c.x - pe.x, c.z - pe.z); if (d > DOS || ziv > ciel + 6 && d > 60) { c.on = false; continue } ziv++; if (!dt) continue; c.d = d; c.blz = [];
    for (const v of PREM.cars) if (v.on && Math.abs(v.x - c.x) + Math.abs(v.z - c.z) < 30 && Math.abs(v.y - c.y) < 3) c.blz.push(v); if (d < 50 && Math.abs(pe.y - c.y) < 3) c.blz.push(pe);
    // ďalekých stačí počítať každú druhú snímku
    c.dt = (c.dt || 0) + dt; if (d > 70 && !c.pad && (c.pre = !c.pre)) continue; krok(c, Math.min(.1, c.dt)); c.dt = 0; if (c.pad) { if (SV.near(c.x, c.z).d < .3) naCeste.push(c); continue } const y = vyska(c.x, c.z); c.y += (y - c.y) * (Math.abs(y - c.y) > 1 ? 1 : Math.min(1, dt * 9)); if (c.pr === 1 || SV.near(c.x, c.z).d < -.1) naCeste.push(c) }
  if (dt) for (let i = 0; i < (skok ? 60 : 2) && ziv < ciel; i++) if (zrod(skok, cf)) ziv++;
  // presnosť: polohy sa rátajú od blízkeho bodu, nie od začiatku mapy
  if (Math.abs(pe.x - ox) + Math.abs(pe.z - oz) > 200) { ox = Math.round(pe.x); oz = Math.round(pe.z); for (const m of kr.flat()) m.position.set(ox, 0, oz) }
  fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const m of kr.flat()) m.count = 0; const R1 = kv ? DB : 9, cp = cam.position;
  for (const c of L) if (c.on) { const d = Math.hypot(c.x - cp.x, c.z - cp.z); gu.center.set(c.x, c.y + .9, c.z); if (d > 30 && !fr.intersectsSphere(gu)) continue; const m = kr[c.t][d < R1 ? 0 : 1], i = m.count; if (i >= ZAS) continue; m.count++; const p = c.pad; if (p) { const L2 = LB * c.s, ux = (p.H.x - p.F.x) / L2, uy = (p.H.y - p.F.y) / L2, uz = (p.H.z - p.F.z) / L2; VY.set(ux, uy, uz); VZ.set(p.fx, p.fy, p.fz); VX.crossVectors(VY, VZ).normalize(); VZ.crossVectors(VX, VY); M4.makeBasis(VX, VY, VZ).setPosition(p.F.x - ux * RB - ox, p.F.y - uy * RB, p.F.z - uz * RB - oz) } else M4.compose(V3.set(c.x - ox, c.y, c.z - oz), Q4.setFromAxisAngle(OY, c.a), JED); M4.scale(V3.setScalar(c.s)); m.setMatrixAt(i, M4); m.geometry.attributes.ia.setXYZW(i, c.ph, c.id, c.mix, Math.round(c.pw * 100) + cl(p ? p.lim : 0) * .95) }
  for (const m of kr.flat()) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.ia.needsUpdate = true } m.castShadow = !!kv }
}
// Ako ďaleko pred autom premávky je chodec na ceste
function predAutom(c) { let r = 1e9; for (const p of naCeste) { const dx = p.x - c.x, dz = p.z - c.z; if (dx > 60 || dx < -60 || dz > 60 || dz < -60 || Math.abs(p.y - c.y) > 3) continue; const f = dx * c.fx + dz * c.fz, k = Math.abs(dx * c.fz - dz * c.fx); if (f > c.L / 2 && k < c.W / 2 + .9 + (f < 25 ? .8 : 0)) r = Math.min(r, f - c.L / 2 - 1.8) } return r }
return { prek, init, listen, zraz, update, predAutom, L, U, susedia, volny, PLOCHY, get ciel() { return ciel }, get kr() { return kr } };
})();
