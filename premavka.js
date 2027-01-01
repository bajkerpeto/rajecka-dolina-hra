// Premávka: autá jazdia po skutočných cestách, držia pruh a rýchlosť, predbiehajú a uhýbajú.
const PREM = (() => {
const cars = [], hostia = [] /* autá kamošov, plní ich mp.js */, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const rank = w => ZN.rk(w);
const lim = w => Math.min(w.sp || (w.b === 0 ? 130 : w.b === 3 ? 45 : w.b === 5 ? 50 : 70), w.od || 999) / 3.6;
// Vedie v najbližších D metroch stredom plná čiara?
function plna(c, D) { const p = c.p; for (let j = 1; j < p.length; j++) { const o = p[j]; if (o.c < c.s) continue; const s0 = Math.max(c.s, p[j - 1].c); if (s0 > c.s + D) break; if (o.w.nov) return true; const S = SV.styl(o.w); for (let s = s0; s < Math.min(o.c, c.s + D); s += 6) { const d = o.w.l[o.i] - o.d * (o.c - s); if ((S[Math.max(0, Math.min(S.length - 1, d / 6 | 0))] & 3) === 2) return true } } return false }
const lanes = (w, d = 1) => w.one ? w.n : w.n < 3 ? 1 : w.fw > 0 && w.fw < w.n ? (d > 0 ? w.fw : w.n - w.fw) : Math.max(1, w.n >> 1);          // pruhy v mojom smere
// Jednosmerný pruh, ktorý sa napája na obojsmernú cestu: pri napojení sa auto drží vpravo, nie v strede
function ends(w) {
  if (w.eo) return w.eo; const m = w.x.length - 1, f = (i, j) => { const dx = w.x[i] - w.x[j], dz = w.z[i] - w.z[j], l = Math.hypot(dx, dz) || 1, a = SV.nodeAt(w, i) || []; let r = 0; for (let k = 0; k < a.length; k += 2) { const v = SV.ways[a[k]], q = a[k + 1]; if (v === w || v.one || v.b === 4) continue; for (const p of [q - 1, q + 1]) if (p >= 0 && p < v.x.length) { const ex = v.x[p] - v.x[q], ez = v.z[p] - v.z[q], e = Math.hypot(ex, ez) || 1; if ((ex * dx + ez * dz) / e / l > .7) r = Math.max(r, laneOff(v, 0)) } } return r };
  return w.eo = [f(0, 1), f(m, m - 1)];
}
const edge = (w, x, z, c) => { if (w.tr) { for (const o of c.p) if (o.c >= c.s) return o.w === w ? SV.pruhPosun(w, w.l[o.i] - o.d * (o.c - c.s), o.d, c.lane) : 0; return 0 } if (!w.one || w.n > 1) return 0; const [a, b] = ends(w), m = w.x.length - 1; if (b && Math.hypot(x - w.x[m], z - w.z[m]) < 26) return b; return a && Math.hypot(x - w.x[0], z - w.z[0]) < 12 ? a : 0 };
const laneOff = (w, k) => w.n === 1 ? (w.one ? 0 : Math.max(w.w * .21, Math.min(1.12, w.w / 2 - .75))) : (w.n / 2 - .5 - k) * (w.w - 1) / w.n;

function push(c, w, i, d) {
  const p = c.p, l = p[p.length - 1], x = w.x[i], z = w.z[i], s = Math.hypot(x - l.x, z - l.z); if (s < .05) { c.w = w; c.i = i; c.d = d; return }
  const o = { x, z, w, d, i, c: l.c + s, v: 60, y: false, h: w.y[i], k: w.bk[i] * d, b: w.br || SV.sup(w, d > 0 ? i - 1 : i) }, sg = ZN.at(Math.round(x / SV.M.u) * 65536 + Math.round(z / SV.M.u)); p.push(o); c.w = w; const rx = VLAK.at(w, d > 0 ? i - 1 : i); if (rx) o.rx = { c: rx.c, s: l.c + s * (d > 0 ? rx.q : 1 - rx.q) - rx.back };
  if (sg) for (const e of sg) if (((x - l.x) * e.fx + (z - l.z) * e.fz) / s > .5) { if (e.k === 0) { o.sg = e; c.ls = o.c } else { o.y = e.so + .3; if (e.k === 2) o.st = e } } c.i = i; c.d = d;
  if (w.hr) { const a = i - d; for (const b of w.hr) { const e = (b.d - w.l[a]) * d; if (e >= 0 && e < Math.abs(w.l[i] - w.l[a])) c.hb.push(l.c + e) } if (c.hb.length > 1) c.hb.sort((a, b) => a - b) }
  if (c.id === 'bus') { const a = i - d, zs = SV.zasW.get(w.id); if (zs) for (const z of zs) { const e = (z.d - w.l[a]) * d; if (z.dir === d && e >= 0 && e < Math.abs(w.l[i] - w.l[a])) c.zs.push({ z, s: l.c + e }) } if (c.zs.length > 1) c.zs.sort((a, b) => a.s - b.s) }
  const n = p.length; if (n > 2) { const a = p[n - 3], b = p[n - 2], e = p[n - 1], u = Math.atan2(b.x - a.x, b.z - a.z), q = Math.atan2(e.x - b.x, e.z - b.z), t = Math.abs(Math.atan2(Math.sin(q - u), Math.cos(q - u))), R = (Math.min(30, b.c - a.c) + Math.min(30, e.c - b.c)) / 2 / Math.max(.02, t); b.v = Math.max(3.4, Math.sqrt(2.9 * Math.max(t > .3 ? Math.min(R, 11 / t) : R, 4))) }
}
// Čiara, za ktorú sa pri dávaní prednosti nesmie: celé auto ostane mimo jazdného pásu hlavnej cesty
function ciara(c, v, j, ux, uz) { const q = j + 1 < v.x.length ? j + 1 : j - 1, dx = v.x[q] - v.x[j], dz = v.z[q] - v.z[j], l = Math.hypot(dx, dz) || 1, sn = Math.abs(ux * dz - uz * dx) / l, cs = Math.abs(ux * dx + uz * dz) / l; return Math.min(24, (v.w / 2 + .55 + c.W / 2 * cs) / Math.max(.3, sn)) }
// Pri šikmom napojení sa cesty prekrývajú dlho: čaká sa až tam, kde je auto celé mimo hlavnej
function sikma(c, b, v, j) {
  if (b.y < 13) return; const L = c.p[0].c + 2, me = b.w, V = [[v, j]], nd = SV.nodeAt(v, j) || []; for (let k = 0; k < nd.length; k += 2) { const o = SV.ways[nd[k]]; if (o !== v && o !== me && o.b <= v.b && o.b !== 4) V.push([o, nd[k + 1]]) } for (let q = b.y - 3; q < 62 && b.c - q > L; q += 1.5) { const a = at(c, b.c - q), o = 1.6, x = a.x - a.fz * o, z = a.z + a.fx * o; let d = 1e9; for (const [v, j] of V) for (let i = Math.max(0, j - 9); i < Math.min(v.x.length - 1, j + 9); i++) { const dx = v.x[i + 1] - v.x[i], dz = v.z[i + 1] - v.z[i], t = cl(((x - v.x[i]) * dx + (z - v.z[i]) * dz) / (dx * dx + dz * dz || 1)); d = Math.min(d, Math.hypot(x - v.x[i] - dx * t, z - v.z[i] - dz * t) - v.w / 2) } b.y = q; if (d > c.W / 2 + .3) return }
}
// Cesta, ktorá sa na hlavnú vlieva pod ostrým uhlom cez protismer: autá si radšej vyberú inú
const slucka = w => !w.rb && w.x.length > 3 && w.x[0] === w.x[w.x.length - 1] && w.z[0] === w.z[w.z.length - 1];   // malý okruh, z ktorého treba hneď odbočiť
const OS = new Map(), kus = (w, i, d, D) => { const x = w.x[i], z = w.z[i]; let k = i; while (w.x[k + d] !== undefined && Math.hypot(w.x[k] - x, w.z[k] - z) < D) k += d; const l = Math.hypot(w.x[k] - x, w.z[k] - z) || 1; return [(w.x[k] - x) / l, (w.z[k] - z) / l] };
function ostry(w, d) {
  const key = w.id * 2 + (d > 0 ? 1 : 0) + '/' + w.x[0]; let r = OS.get(key); if (r !== undefined) return r; r = false; const e = d > 0 ? w.x.length - 1 : 0, nd = SV.nodeAt(w, e), a = kus(w, e, -d, 28);
  if (!w.rb && !w.one) for (let k = 0; k < nd.length; k += 2) { const v = SV.ways[nd[k]], j = nd[k + 1]; if (v === w || v.b === 4 || v.one || v.rb || rank(v) >= rank(w)) continue; for (const q of [1, -1]) { if (v.x[j + q] === undefined) continue; const b = kus(v, j, q, 28); if (a[0] * b[0] + a[1] * b[1] > .87 && b[0] * a[1] - b[1] * a[0] > 0) r = true } }
  OS.set(key, r); return r;
}
function extend(c) {
  let g = 0;
  while (!c.dead && c.p[c.p.length - 1].c - c.s < 300 && g++ < 80) {
    const w = c.w, i = c.i + c.d, end = i < 0 || i >= w.x.length, nd = SV.nodeAt(w, c.i);
    if (!end && (nd.length < 4 || !ZN.maZakaz(w, c.i, c.d) && !ostry(w, c.d) && !slucka(w) && Math.random() > (c.id === 'bus' ? .05 : .16))) { if (nd.length > 2 && !w.rb) { const p = c.p, b = p[p.length - 1], a = p[p.length - 2]; const q = ZN.ved(w, c.i, c.d), m = q && q.v, mj = q && q.j; if (q && a) b.rh = q.rh; if (m && a && !(b.c - c.ls < 45)) { const l = b.c - a.c || 1; b.y = ciara(c, m, mj, (b.x - a.x) / l, (b.z - a.z) / l); b.mw = m; b.both = !m.one; sikma(c, b, m, mj) } } push(c, w, i, c.d); continue }
    const p = c.p, a = p[p.length - 2], b = p[p.length - 1], ux = (b.x - a.x) / (b.c - a.c || 1), uz = (b.z - a.z) / (b.c - a.c || 1), o = []; let sum = 0;
    for (let k = 0; k < nd.length; k += 2) for (const d of [1, -1]) {
      const v = SV.ways[nd[k]], j = nd[k + 1], q = j + d; if (q < 0 || q >= v.x.length || v.one && d < 0 || v === w && d === -c.d) continue;
      const dx = v.x[q] - v.x[j], dz = v.z[q] - v.z[j], cs = (dx * ux + dz * uz) / (Math.hypot(dx, dz) || 1); if (cs < -.6 || c.big && v.b === 3 && nd.length > 4) continue; const zk = ZN.zakaz(v, c) ? 1e-4 : ZN.smie(w, c.i, c.d, dx / (Math.hypot(dx, dz) || 1), dz / (Math.hypot(dx, dz) || 1)) ? 1 : 1e-5;
      const wt = zk * Math.exp(cs * 3.2) * (rank(v) <= rank(w) ? 1.6 : v.b === 3 ? .25 : .7) * (c.id === 'bus' && v.b < 3 && v.b > 0 ? 3 : 1) * (w.rb && !v.rb ? 5 : 1) * (ostry(v, d) ? .002 : 1) * (slucka(v) ? .02 : 1); sum += wt; o.push([v, j, d, wt, cs < .8 && dz * ux - dx * uz < 0, cs]);
    }
    if (!o.length) { if (!end) { push(c, w, i, c.d); continue } c.dead = true; break }
    let r = Math.random() * sum, k = 0; while ((r -= o[k][3]) > 0 && k < o.length - 1) k++;
    const [v, j, d, , left] = o[k]; b.tn = w.rb && !v.rb ? 2 : v.rb || o[k][5] > .8 || o.length < 2 && o[k][5] > .5 ? 0 : left ? 1 : 2; const vd = !(v.rb && !w.rb) && ZN.ved(w, c.i, c.d); if ((v.rb && !w.rb || vd && !vd.volny) && !(b.c - c.ls < 45)) { b.rh = vd && vd.rh; b.y = ciara(c, v, j, ux, uz); sikma(c, b, v, j); b.mw = v; b.both = left && !v.one; const e = Math.hypot(v.x[j + d] - v.x[j], v.z[j + d] - v.z[j]) || 1; b.ex = [(v.x[j + d] - v.x[j]) / e, (v.z[j + d] - v.z[j]) / e] } else if (left && !w.one) b.y = -1; push(c, v, j + d, d);
  }
  while (c.p.length > 3 && c.p[1].c < c.s - 26) c.p.shift();
}
// Bod na trase vo vzdialenosti s: poloha, smer a cesta
const A = { d: 1, x: 0, z: 0, fx: 0, fz: 1, w: null, j: 1, h: 0, k: 0, b: false }, lvl = (f, o, x, z) => f.b ? f.h + f.k * o : SV.surf(x, z, f.h - 1.15);
function at(c, s) {
  const p = c.p; let j = 1; while (j < p.length - 1 && p[j].c < s) j++;
  const a = p[j - 1], b = p[j], l = b.c - a.c || 1, t = (s - a.c) / l; A.fx = (b.x - a.x) / l; A.fz = (b.z - a.z) / l;
  A.x = a.x + (b.x - a.x) * t; A.z = a.z + (b.z - a.z) * t; A.h = a.h + (b.h - a.h) * t; A.k = a.k + (b.k - a.k) * t; A.w = b.w; A.d = b.d || 1; A.b = b.b; A.j = j; return A;
}
// Bočná poloha pruhu na úseku j trasy
function pruh(c, j, s) {
  const b = c.p[j], w = b.w, d = b.d || 1, nl = lanes(w, d), k = c.lv >= nl && !c.pro ? nl - 1 : c.lv, t = w.l[b.i] - d * (b.c - s); let o = laneOff(w, k);
  if (w.tr) o += SV.pruhPosun(w, t, d, k); else if (w.one && w.n < 2) { const [e, f] = ends(w), T0 = w.l[w.l.length - 1]; o += f * cl((28 - T0 + t) / 16) + e * cl((20 - t) / 14) * (f ? cl((T0 - t - 12) / 16) : 1) } return o;
}
// Plynulá dráha v pruhu: priemer lomenej čiary pruhu v okne ±W. V križovatke z nej vyjde oblúk, na rovnej ceste sa nič nezmení.
const Q = { x: 0, z: 0, fx: 0, fz: 1 }, B0 = [0, 0], B1 = [0, 0];
function bod(c, j, s, r) { const a = c.p[j - 1], b = c.p[j], l = b.c - a.c || 1, t = (s - a.c) / l, fx = (b.x - a.x) / l, fz = (b.z - a.z) / l, o = pruh(c, j, s); r[0] = a.x + (b.x - a.x) * t - fz * o; r[1] = a.z + (b.z - a.z) * t + fx * o; return r }
function draha(c, s) {
  const p = c.p, W = c.hw, s0 = s - W, s1 = s + W, m = p.length - 1; let j = 1, x = 0, z = 0, u = s0; while (j < m && p[j].c <= s0) j++;
  bod(c, j, s0, B0); for (; ; j++) { const e = j === m ? s1 : Math.min(s1, p[j].c); while (e > u + 6) { bod(c, j, u + 2, B1); x += B1[0] * 4; z += B1[1] * 4; u += 4 } if (e > u) { bod(c, j, (u + e) / 2, B1); x += B1[0] * (e - u); z += B1[1] * (e - u); u = e } if (u >= s1 - 1e-6 || j === m) break }
  bod(c, j, s1, B1); const dx = B1[0] - B0[0], dz = B1[1] - B0[1], l = Math.hypot(dx, dz) || 1; Q.x = x / (2 * W); Q.z = z / (2 * W); Q.fx = dx / l; Q.fz = dz / l; return Q;
}
// Zmena pruhu bez skoku: rozdiel dráh sa pripočíta k bočnej odchýlke a tá potom plynulo zmizne
function naPruh(c, k, nl) { const q = Math.min(4.2, c.L * .3); let r = draha(c, c.s + q); const x = r.x, z = r.z; c.lv = k; c.pro = k >= nl; r = draha(c, c.s + q); c.dl += -(x - r.x) * r.fz + (z - r.z) * r.fx }
// Prekrývajú sa dva obdĺžniky (autá)?
function kryje(x, z, fx, fz, L, W, X, Z, FX, FZ, L2, W2) {
  const dx = X - x, dz = Z - z, cs = Math.abs(fx * FX + fz * FZ), sn = Math.abs(fx * FZ - fz * FX);
  return Math.abs(dx * fx + dz * fz) < L + L2 * cs + W2 * sn && Math.abs(-dx * fz + dz * fx) < W + L2 * sn + W2 * cs && Math.abs(dx * FX + dz * FZ) < L2 + L * cs + W * sn && Math.abs(-dx * FZ + dz * FX) < W2 + L * sn + W * cs;
}
// Kde budú autá v najbližších sekundách
const PT = [.4, .8, 1.2, 1.7, 2.2, 2.8];
function predpoved(c) { const r = c.pr || (c.pr = new Float64Array(PT.length * 4)); if (c === PE) { PT.forEach((t, k) => { r[k * 4] = c.x + c.fx * c.v * t; r[k * 4 + 1] = c.z + c.fz * c.v * t; r[k * 4 + 2] = c.fx; r[k * 4 + 3] = c.fz }); return } PT.forEach((t, k) => { const q = draha(c, c.s + Math.max(0, c.v * t + cl(c.acc || 0, -4, 1.5) * t * t / 2)); r[k * 4] = q.x - q.fz * c.dl; r[k * 4 + 1] = q.z + q.fx * c.dl; r[k * 4 + 2] = q.fx; r[k * 4 + 3] = q.fz }) }
// Pri hroziacej zrážke ustúpi práve jedno z dvojice
function ustupim(c, e) {
  const dx = e.x - c.x, dz = e.z - c.z, a = dx * c.fx + dz * c.fz > .5, b = -(dx * e.fx + dz * e.fz) > .5; if (a !== b) return a; if ((c.pn || 0) !== (e.pn || 0)) return (c.pn || 0) > (e.pn || 0);
  const r = -dx * c.fz + dz * c.fx > 0, q = dx * e.fz - dz * e.fx > 0; return r !== q ? r : cars.indexOf(c) > cars.indexOf(e);
}
let PE = null, sig = 0, listen = {};
function init(n, scene) { AUTA.scena(scene); for (let i = 0; i < n; i++) { const o = AUTA.npc(AUTA.MIX[i % AUTA.MIX.length]), s = o.s, c = { ...o, spec: s, L: s.L, W: s.W, big: !!s.big, kg: s.kg || 1450, on: false, x: 0, z: 0, fx: 0, fz: 1, v: 0, y: 0, yaw: 0, kx: 0, kz: 0, kvx: 0, kvz: 0, ky: 0, kvy: 0 }; c.g.visible = false; scene.add(c.g); cars.push(c) } }
// Povahy vodičov. per = rýchlosť voči limitu, am = rozjazd, od = odstup, med = medzera potrebná na pripojenie,
// zak = rýchlosť v zákrutách, ob = o koľko pomalší musí byť predný, aby ho obiehal, sm = ako dlho bliká pred zmenou pruhu
const POVAHA = {
  opatrny: { per: [.72, .84], am: .68, od: 1.5, med: 1.45, zak: .86, ob: 99, sm: 1.6, kol: .05 },
  pokojny: { per: [.89, .97], am: .9, od: 1.15, med: 1.12, zak: .95, ob: 4, sm: 1.1, kol: .02 },
  bezny: { per: [.97, 1.04], am: 1, od: 1, med: 1, zak: 1, ob: 2.4, sm: .9, kol: 0 },
  svizny: { per: [1.1, 1.22], am: 1.5, od: .75, med: .8, zak: 1.16, ob: 1.4, sm: .6, kol: 0, rych: 1 },
  pirat: { per: [1.32, 1.55], am: 2.1, od: .5, med: .62, zak: 1.36, ob: .7, sm: .25, kol: 0, rych: 2 },
  velky: { per: [.85, .97], am: 1, od: 1.1, med: 1, zak: 1, ob: 99, sm: 1.1, kol: 0 }
};
const OSTRE = new Set(['m3', 'gtr', 'rs6', 'p911', 'gti', 'octRS', 'sport']), TICHE = new Set(['felic', 'yaris', 'fab', 'berl', 'dus']);
function povaha(c) {
  if (c.big) return 'velky'; const r = Math.random(), V = OSTRE.has(c.id) ? [.02, .16, .4, .7] : TICHE.has(c.id) ? [.28, .62, .86, .96] : [.12, .42, .72, .9];
  return ['opatrny', 'pokojny', 'bezny', 'svizny', 'pirat'][V.filter(q => r >= q).length];
}
function spawn(c, px, pz, cf, min) {
  for (let t = 0; t < 10; t++) {
    const a = Math.random() * 6.283, d = rnd(min, 640), x = px + Math.sin(a) * d, z = pz + Math.cos(a) * d; if (x < 60 || z < 60) continue;
    if (min > 90 && d < 380 && Math.sin(a) * cf[0] + Math.cos(a) * cf[1] > .35) continue;
    const h = SV.hash.get(SV.key(x / SV.HC | 0, z / SV.HC | 0)); if (!h) continue; const q = (Math.random() * h.length / 2 | 0) * 2, w = SV.ways[h[q]], i = h[q + 1];
    if (w.b === 4 || w.b === 3 && (c.big || Math.random() < .8) || ZN.zakaz(w, c)) continue;
    const d2 = w.one || Math.random() < .5 ? 1 : -1, i0 = d2 > 0 ? i : i + 1, i1 = i0 + d2, gapS = w.one && w.n > 1 ? rnd(28, 60) : rnd(55, 130), hx = w.x[i1] - w.x[i0], hz = w.z[i1] - w.z[i0]; if (ostry(w, d2) || slucka(w) || cars.some(o => { if (!o.on) return false; const d = Math.hypot(o.x - w.x[i0], o.z - w.z[i0]); return d < 24 || d < gapS && o.fx * hx + o.fz * hz > 0 })) continue;
    c.p = [{ x: w.x[i0], z: w.z[i0], w, c: 0, v: 60, y: false, h: w.y[i0], k: 0, b: false }]; c.dead = false; c.hb = []; c.zs = []; c.zq = null; c.jn = 0; c.yl = false; c.an = 0; c.hq = 0; c.sl = 0; c.tg = 0; c.wait = 0; c.ls = -99; c.hold = false; push(c, w, i1, d2); if (c.p.length < 2) continue; c.s = c.p[1].c * Math.random();
    c.pov = povaha(c); c.vo = POVAHA[c.pov]; c.nerv = !!c.vo.rych; c.per = rnd(c.vo.per[0], c.vo.per[1]); c.sila = OSTRE.has(c.id) ? 1.2 : TICHE.has(c.id) ? .8 : 1; c.bl2 = 4; c.lane = lanes(w, d2) > 1 && Math.random() < .35 ? 1 : 0; c.lv = c.lane; c.pro = false; c.off = c.bs = laneOff(w, c.lane); c.dl = c.ov = 0; c.rx = undefined; c.hw = 9; c.sq = c.sn = 0; c.pn = 0; c.acc = 0; c.v = lim(w) * .7; c.ot = null; c.tm = Math.random(); c.lt = 0; c.stun = 0; c.still = 0; c.ghost = 0; c.hug = 0; c.uh = 0; c.us = 1; c.dodge = 0; c.bored = 0; c.ob = null; c.ow = c.ok = c.cuv = c.om = c.obr = 0; c.nejde = false; c.rel = 0; c.flash = 0; c.blk = 0; c.kx = c.kz = c.kvx = c.kvz = c.ky = c.kvy = 0; c.on = true; c.g.visible = true; c.ur = c.pu = -1; c.mt = 1; extend(c); for (const p of c.p) if (p.c > c.s - 6 && p.c < c.s + 30) c.v = Math.min(c.v, Math.sqrt(p.v * p.v + 4 * Math.max(0, p.c - c.s - 6))); place(c, 0); return true;
  }
  return false;
}
function place(c, dt) {      // predná náprava ide po dráhe, zadná je ťahaná za ňou
  const q = Math.min(4.2, c.L * .3), T0 = draha(c, c.s + q), x1 = T0.x - T0.fz * c.dl, z1 = T0.z + T0.fx * c.dl, ya = lvl(at(c, c.s + q), c.off, x1, z1);
  if (c.rx === undefined || !dt || Math.abs(Math.hypot(x1 - c.rx, z1 - c.rz) - 2 * q) > 2) { const r = draha(c, c.s - q); c.rx = r.x - r.fz * c.dl; c.rz = r.z + r.fx * c.dl } const l = Math.hypot(x1 - c.rx, z1 - c.rz) || 1; c.fx = (x1 - c.rx) / l; c.fz = (z1 - c.rz) / l; c.rx = x1 - c.fx * 2 * q; c.rz = z1 - c.fz * 2 * q;
  c.x = (c.rx + x1) / 2 + c.kx; c.z = (c.rz + z1) / 2 + c.kz; const yb = lvl(at(c, c.s - q), c.off, c.rx, c.rz), y = (ya + yb) / 2 + SV.LIFT[at(c, c.s).w.b] - .005; c.y = dt ? c.y + (y - c.y) * Math.min(1, dt * 12) : y;
  c.g.position.set(c.x, c.y, c.z); c.g.rotation.y = Math.atan2(c.fx, c.fz) + c.ky; c.g.rotation.x = -Math.atan2(ya - yb, 2 * q) - cl(c.acc || 0, -5, 3) * .006;
}
const near = [];
function gather(c, D) {      // poloha ostatných voči mojej dráhe: a = pred/za mnou po dráhe, l = bočne, s = súhlas smerov, hl/hw = polovičná dĺžka a šírka v smere dráhy
  near.length = 0;
  for (const e of cars.concat(hostia, PE)) {
    if (e === c || !e.on || c.ghost > 0 && e !== PE) continue; const dx = e.x - c.x, dz = e.z - c.z, d2 = dx * dx + dz * dz; if (d2 > D * D || Math.abs(e.y - c.y) > 3.5 + Math.sqrt(d2) * .12) continue;
    let a = dx * c.fx + dz * c.fz, l, s; if (a > 0) { a = Math.sqrt(d2); let r = 0; for (let k = 0; k < 3; k++) { const p = at(c, c.s + Math.min(a, 270)); r = (e.x - p.x) * p.fx + (e.z - p.z) * p.fz; a = Math.max(0, a + r); if (Math.abs(r) < .4) break } if (Math.abs(e.y - A.h) > 3.5) continue; /* na kopci sa výška porovnáva s cestou pri ňom, nie so mnou */ const p = draha(c, c.s + Math.min(a, 270)); r = (e.x - p.x) * p.fx + (e.z - p.z) * p.fz; l = -(e.x - p.x) * p.fz + (e.z - p.z) * p.fx; a = Math.max(0, a + cl(r, -3, 3)); if (Math.abs(r) > 3) l += (l < 0 ? -1 : 1) * Math.abs(r); l += c.bs; s = e.fx * p.fx + e.fz * p.fz } else if ((c.ob || c.obr) && a > -24) {      // auto je pri obchádzaní natočené, preto sa aj prekážka vedľa a vzadu meria voči dráhe
      for (let k = 0; k < 2; k++) { const p = draha(c, c.s + a); a += (e.x - p.x) * p.fx + (e.z - p.z) * p.fz } const p = draha(c, c.s + a); l = -(e.x - p.x) * p.fz + (e.z - p.z) * p.fx + c.bs; s = e.fx * p.fx + e.fz * p.fz
    } else { l = -dx * c.fz + dz * c.fx + c.off; s = e.fx * c.fx + e.fz * c.fz }
    const sn = Math.sqrt(Math.max(0, 1 - s * s)), cs = Math.abs(s); near.push({ e, a, l, s, hl: cs * e.L / 2 + sn * e.W / 2, hw: cs * e.W / 2 + sn * e.L / 2 });
  }
}
const free = (o, back, fwd) => !near.some(n => n.a > -back && n.a < fwd && Math.abs(n.l - o) < 1 + Math.max(.9, n.hw));

// Policajné auto so sirénou mieri do tej istej križovatky z inej cesty
function sirena(c, p) {
  if (!PE.sir || PE.idle > 3 || PE.v < 2 || Math.abs(PE.y - c.y) > 3.5 || Math.abs(c.fx * PE.fx + c.fz * PE.fz) > .8) return false; const x = p.x - PE.x, z = p.z - PE.z, r = Math.hypot(x, z), a = x * PE.fx + z * PE.fz; return r < cl(PE.v * 5, 40, 120) && (r < 9 ? a > -4 : a / r > .72);
}
// Dá sa teraz bezpečne vojsť do križovatky? Ráta sa čas, za ktorý tam prídu ostatní.
function plno(c, p, d) {
  if (c.wait < 14 && sirena(c, p)) return true;
  const left = p.y < 0, T = ((left ? 4 : p.both ? 5.6 : 4.3) + (c.big ? 2.2 : 0) + Math.max(0, p.y - 12) / 6) * c.vo.med * (1 - Math.min(.5, c.wait / 45)), ya = Math.max(0, p.y - 12), am = (c.big ? .9 : 1.9) * c.vo.am;
  // šikmé napojenie: rozhoduje, za koľko auto prejde celý spoločný úsek
  const T0 = Math.max(2.2, T, ya > 1 ? (Math.sqrt(c.v * c.v + 2 * am * (p.y + c.L / 2 + 2)) - c.v) / am * (.75 + .25 * c.vo.med) : 0);
  for (const n of near) {
    const e = n.e, v = Math.abs(e.v); if (p.rh && (c.fz * e.fx - c.fx * e.fz < .3 || v < 1)) continue; if (e.hold && v < .5) continue; if (left && n.s > -.4) continue; if (!left && e.cw === c.cw && e.cw !== p.mw) continue; if (n.s > .7 && Math.abs(n.l - c.off) < 2.6 && n.a < d + 2 && n.a > -60) continue;
    const qx = p.x - e.x, qz = p.z - e.z, r = Math.hypot(qx, qz), al = qx * e.fx + qz * e.fz; if (p.ex && !p.both && e.fx * p.ex[0] + e.fz * p.ex[1] < -.3) continue;
    if (v < 1.5) { if (c.wait < 14 && !left) { const hx = p.x + (p.ex ? p.ex[0] : c.fx) * 7 - e.x, hz = p.z + (p.ex ? p.ex[1] : c.fz) * 7 - e.z; if (Math.hypot(hx, hz) < 5.5) return true } continue }
    if (al < -5 - e.L / 2 || r > 12 && al / r < .6) continue; if (r < 9 && al > -4 - e.L / 2 || (al - ya) / v < T0) return true;
  } return false;
}
// Kruh áut, ktoré čakajú jedno na druhé
function knot(c) { let e = c.ld; for (let k = 0; e && k < 12; k++) { if (e === c) return true; if (e === PE || !(e.v < .5)) return false; e = e.ld } return false }

// Zaradenie do pruhu, z ktorého sa smie ísť tam, kam auto mieri (šípky na ceste, inak odbočenie)
function radenie(c, w, dr, nl) {
  let t = -1, ds = 0; for (let j = at(c, c.s).j; j < c.p.length - 1; j++) { const q = c.p[j], e = q.c - c.s; if (e > 170) break; if (q.tn !== undefined && (q.tn || q.w !== c.p[j + 1].w && SV.nodeAt(q.w, q.d > 0 ? q.w.x.length - 1 : 0).length > 4)) { t = q.tn; ds = e; break } } if (t < 0) return false;
  const T = w.tl && w.tl[dr], ok = k => { if (!T) return t === 1 ? k === nl - 1 : t === 2 ? k === 0 : true; const L = T[0], i = L - 1 - Math.min(k, L - 1), a = T[1] >> 3 * (L - 1 - i) & 7; return !a || (t === 0 ? a === 1 || a === 4 || a === 5 : t === 1 ? a === 2 || a === 4 || a === 6 : a === 3 || a === 5 || a === 6) };
  if (ok(c.lane)) return true; let b = -1; for (let k = 0; k < nl; k++) if (ok(k) && (b < 0 || Math.abs(k - c.lane) < Math.abs(b - c.lane))) b = k; if (b < 0) return false; const n = c.lane + Math.sign(b - c.lane); if (!c.mp && c.lt > 1.2 && free(laneOff(w, n), ds < 40 ? 7 : 11, ds < 40 ? 6 : 10)) { c.lane = n; c.lt = 0 } return true;
}
// ---------- obchádzanie stojacich prekážok ----------
// Stojaci hráč, autobus na zastávke alebo nabúrané auto. Vodič vybočí radšej doľava, aj cez plnú čiaru a cez dva pruhy, prípadne trochu mimo cesty,
// ale len keď protismer stihne. Bočný posun sa počíta podľa prejdenej dráhy, preto auto opíše oblúk ako naozaj.
const zastavka = e => e.id === 'bus' && e.zs && e.zs[0] && e.zs[0].st === 1, KRIV = c => c.big ? 1 / 11 : 1 / 5.6;
function stoji(n) { const e = n.e; if (e === PE) return Math.abs(PE.v) < .8 && !PE.hold && !PE.rada && PE.idle > (n.a > 18 ? .5 : 1.2); return e.v < .3 && !e.ob && (e.stun > .5 || zastavka(e) && e.zt > 2.5) }
// Koľko metrov treba na plynulý návrat do pruhu a koľko ešte auto ostane v protismere
const navrat = (c, t, v) => Math.min(34, Math.sqrt(4 * Math.abs(t) * Math.max(1 / KRIV(c), v * v / 1.4)) * .8), vProti = e => e.ob ? e.ob.proti ? e.ob.end : 0 : e.obr && e.dl < -1 ? navrat(e, e.dl, e.v) + e.L / 2 : 0;
const vzadu = (c, d) => !near.some(n => n.a < 0 && Math.abs(n.l - c.off) < c.W / 2 + n.hw + .15 && -n.a - c.L / 2 - n.hl < d);
// Kadiaľ okolo skupiny prekážok na strane s (-1 vľavo): bočný posun t, začiatok a koniec prekážok
function okolo(c, prva, s) {
  const E = [prva], h = c.W / 2, kraj = m => s < 0 ? Math.min(...E.map(n => n.l - c.bs - n.hw)) - m - h : Math.max(...E.map(n => n.l - c.bs + n.hw)) + m + h; let a1 = prva.a + prva.hl, t = 0;
  for (let k = 0; k < 6; k++) { t = kraj(.7); const n = near.find(n => !E.includes(n) && n.e.v < .5 && Math.abs(n.e.v) < .8 && n.a + n.hl > prva.a - prva.hl - c.L * .5 && (n.a - n.hl < a1 + c.L + 1 && Math.abs(n.l - c.bs - t) < h + n.hw + .2 || n.a - n.hl < a1 + c.L + 9 && Math.abs(n.l - c.bs) < h + n.hw + .2 && stoji(n))); if (!n) break; if (!stoji(n) && !(c.ob && c.ob.E.includes(n.e))) return null; E.push(n); a1 = Math.max(a1, n.a + n.hl) }
  let proti = false, von = 0, m = .7; for (const n of E) { const q = c.s + Math.max(0, n.a), f = at(c, q), w = f.w, d = f.d, o = pruh(c, f.j, q), k = w.w / 2, lim0 = k - h + (f.b ? -.1 : 1.1), x = (t + o) * s - lim0; if (x > .3) return null; if (x > 0) m = Math.min(m, .7 - x); const y = t + o - h, st = w.n < 3 ? 0 : k - lanes(w, d) * w.w / w.n; if (!w.one && s < 0 && y < st - .15) proti = true; von = Math.max(von, (t + o) * s + h - k) }
  t = kraj(m); for (let a = Math.max(0, prva.a - prva.hl - 3); a < a1 + 4; a += 2.5) { const p = draha(c, c.s + a), x = p.x - p.fz * t, z = p.z + p.fx * t; if (SV.solid(x, z, h, c.y) || von > -.3 && SV.railing(x, z, c.y, h)) return null }
  return { s, t, m, a0: prva.a - prva.hl, a1, E: E.map(n => n.e), proti, von, cena: (proti ? 1 : 0) + Math.max(0, von) * 2 + (s > 0 ? .6 : 0) };
}
// Stihne to? Protiidúci, autá za mnou, ktoré už obiehajú, priecestie a semafor
function stihne(c, q, k) {
  const h = c.W / 2, end = q.a1 + c.L / 2 + navrat(c, q.t, cl(c.v, 6, 11)), am = c.big ? 1 : 2 * c.vo.am, vp = 8, d1 = (vp * vp - c.v * c.v) / 2 / am, T = ((c.v >= vp ? end / Math.min(c.v, 10) : d1 > end ? (Math.sqrt(c.v * c.v + 2 * am * end) - c.v) / am : (vp - c.v) / am + (end - d1) / vp) + .5) * k; q.end = end;
  for (const n of near) { const e = n.e, v = Math.abs(e.v), b = Math.abs(n.l - c.bs - q.t) - h - n.hw; if (q.E.includes(e)) continue;
    if (n.a > 0 && n.s < -.3) { if (vProti(e) && n.a < 110) return false; if (b < (n.a > 40 ? 1.2 : .35) && n.a - n.hl - (v < .5 ? 0 : e === PE ? v + 1 : Math.max(v, Math.min(v + 5, lim(e.cw || c.cw) * (e.per || 1)))) * T < end + 12) return false }
    else if (n.a > 0 && n.s < .4) { if (v > 1 && n.a < end + 8 && Math.abs(n.l - c.bs) < 9) return false }
    else if (n.a <= 0 && n.s > .3 && b < .3 && Math.abs(n.l - c.off) > .9 && -n.a - c.L / 2 - n.hl < 1 + Math.max(0, e.v - c.v) * 2.6) return false }
  for (const p of c.p) if (p.c > c.s && p.c < c.s + end + 4 && (p.rx && p.c < c.s + end + 4 || p.sg && p.sg.s || (p.y || p.tn) && c.ow < 6)) return false; return true;
}
function obchadzka(c, dt) {      // vráti, ako ďaleko smie auto prísť, kým čaká na voľnú cestu
  const h = c.W / 2; let ob = c.ob; if (ob) {
    ob.cas += dt; const N = near.filter(n => ob.E.includes(n.e)), live = N.filter(n => n.a + n.hl + c.L / 2 > (c.v > 5 ? 2.5 : .5)); if (!live.length || c.stun > 0 || ob.cas > 45) { c.ob = null; return 1e9 }
    live.sort((a, b) => a.a - b.a); const g = live[0].a - live[0].hl - c.L / 2;
    if (live.some(n => Math.abs(n.e.v) > 2.2) && g > 1) { c.ob = null; return 1e9 }      // prekážka odišla, obchádzať netreba
    ob.t = ob.s < 0 ? Math.min(...live.map(n => n.l - c.bs - n.hw)) - ob.m - h : Math.max(...live.map(n => n.l - c.bs + n.hw)) + ob.m + h; ob.a1 = Math.max(...live.map(n => n.a + n.hl)); ob.end = ob.a1 + c.L / 2 + navrat(c, ob.t, cl(c.v, 6, 11));
    if ((ob.tk -= dt) < 0) { ob.tk = .3; const q = okolo(c, live[0], ob.s); if (q) { ob.E = q.E; ob.m = q.m; ob.proti = q.proti } if (g > 4 + c.v * c.v / 7 && !(q && stihne(c, q, .85))) { c.ob = null; c.ow = Math.max(c.ow, .1) } } return 1e9;
  }
  if (c.ot || c.uh > 0 || c.stun > 0 || c.dodge > 0 || c.ghost > 0 || c.lv !== c.lane) { c.ow = 0; return 1e9 }
  let n = null; for (const e of near) if (e.a > 0 && !(e.e.ob && e.s > .5 && e.e.v > 1.5) && Math.abs(e.l - c.bs) < h + e.hw + .25 && (!n || e.a - e.hl < n.a - n.hl)) n = e; const g = n ? n.a - n.hl - c.L / 2 : 0; if (n && g < 40 && n.s > .6 && n.e.id === 'bus' && n.e.zs && n.e.zs[0] && !n.e.zs[0].st && n.e.zs[0].s - n.e.s < 40) return Math.max(0, g - (c.big ? 9 : 7)); /* autobus ide zastaviť: nechať si miesto na vybočenie */ if (!n || g > 28 + c.v * 3.4 || !stoji(n)) { c.ow = Math.max(0, c.ow - dt * 3); return 1e9 }
  c.ow += dt; if (c.gD > 200 && (c.ok -= dt) < 0) { c.ok = .2; const L = [okolo(c, n, -1), okolo(c, n, 1)].filter(q => q).sort((a, b) => a.cena - b.cena); c.nejde = !L.length; for (const q of L) if (!(q.s > 0 && q.von > .15 && c.ow < (L.length > 1 ? 9 : 4)) && stihne(c, q, c.vo.med * (1.1 - Math.min(.35, c.ow / 45)))) { c.ob = { ...q, cas: 0, tk: .3, z: 0 }; c.ow = 0; const tr = Math.min(c.big ? 8 : 6, Math.sqrt(4 * (Math.abs(q.t) - .4) / KRIV(c)) - .8); c.cuv = c.v < .5 && g < tr ? tr - g : 0; return 1e9 } }
  return g > 7.8 || c.v > 1 ? Math.max(0, g - (c.big ? 10 : 7.3)) : 1e9;
}
function think(c, dt) {
  const w = at(c, c.s).w, dr = A.d, two = !w.one, nl = lanes(w, dr); c.cw = w; c.hw = cl(5 + c.v * .32, 6, 13) + (c.big ? 2.5 : 0); const lve = c.pro ? c.lv : Math.min(c.lv, nl - 1); c.mp = c.lt < 60 && (lve !== c.lane || Math.abs(c.dl) > .8); c.bs = pruh(c, A.j, c.s); c.off = c.bs + c.dl; c.gD = c.ob || c.ow > 0 ? 290 : 90; gather(c, c.gD > 90 ? 290 : c.ot || c.v > 12 || c.vo.rych && c.v > 6 ? 290 + c.vo.rych * 35 : c.yl ? 190 : PE.sir ? 140 : 90); c.yl = false;
  const vo = c.vo, R = vo.rych || 0; let v0 = Math.min(lim(w) * c.per * (1 + vo.kol * Math.sin(c.s / 70)), c.big ? 24 : 45), acc, lead = null, gap = 1e9, stop = 1e9; if (c.jn > 0) c.jn -= dt; const ob = R && c.ot && c.stun <= 0, am = R ? Math.min(6.5, 2.3 * vo.am * c.sila * (ob ? 1.35 : c.jn > 0 ? 1.25 : 1)) : (c.big ? 1.1 : 2.3) * vo.am * (c.jn > 0 ? 1.35 : 1), tgt = c.bs + laneOff(w, c.lane) - laneOff(w, lve), uz = c.sq > 0 ? .5 : 1; let kst = 1e9, onc1 = false;
  kst = obchadzka(c, dt); const ob1 = c.ob, cielS = ob1 ? c.bs + ob1.t : tgt;
  // dve autá vedľa seba, každé čaká na druhé: to, ktoré je naozaj vpredu, ide
  const prve = n => (n.e.ld === c || n.e.ot === c || c.ot && c.ot === n.e) && n.s > .2 && n.a < (c.L + n.e.L) / 2 + 2 && (n.e.x - c.x) * (c.fx + n.e.fx) + (n.e.z - c.z) * (c.fz + n.e.fz) < 0;
  for (const n of near) if (n.a > 0 && !(c.dodge > 0 && n.e === PE) && !prve(n) && !(ob1 && ob1.E.includes(n.e)) && Math.min(Math.abs(n.l - c.off), Math.abs(n.l - cielS)) < (c.W / 2 + n.hw) * uz + (n.s > .8 ? .25 : n.s < -.8 ? -.05 : .02)) { const g = n.a - c.L / 2 - n.hl * (uz < 1 ? .8 : 1); if (g < gap) { gap = g; lead = n } }
  // hroziaca zrážka v najbližších sekundách: jedno z dvojice pribrzdí
  c.pn = 0; for (const p of c.p) { if (p.c > c.s + 25) break; if (p.c > c.s - 12 && p.y) c.pn = Math.max(c.pn, p.y > 0 ? 2 : 1) }
  if (c.pr && c.ghost <= 0) for (const n of near) {
    const e = n.e; if (n.s < -.8 && n.a > 0 && n.a < 26) onc1 = true; if (n.s < -.4 && vProti(e) && n.a > 0 && Math.abs(n.l - c.off) < c.W / 2 + n.hw + 1.2) kst = Math.min(kst, Math.max(0, n.a - vProti(e) - c.L / 2 - 1.5)); if (e === PE || ob1 && ob1.E.includes(e) || !e.pr || n === lead || n.a > 45 || n.a < -9 || e.v + c.v < .8 || e.ghost > 0) continue; if (kryje(c.x, c.z, c.fx, c.fz, c.L / 2, c.W / 2, e.x, e.z, e.fx, e.fz, e.L / 2, e.W / 2)) continue;
    for (let k = 0; k < PT.length; k++) { const i = k * 4, a = c.pr, b = e.pr; if (!kryje(a[i], a[i + 1], a[i + 2], a[i + 3], c.L / 2 * uz + .25, c.W / 2 * uz + .08, b[i], b[i + 1], b[i + 2], b[i + 3], e.L / 2, e.W / 2)) continue; if (ustupim(c, e)) kst = Math.min(kst, Math.max(0, c.v * PT[k] - 1.8)); break }
  }
  c.lt += dt; c.tm -= dt; if (c.sq > 0) c.sq -= dt; if (c.hug > 0) { c.hug -= dt; v0 *= .72 }
  // autobus: zastávky na trase
  let zk = 0, zo = 0, zb = 0; if (c.id === 'bus') { while (c.zs.length && c.s - c.L / 2 > c.zs[0].s + 14) { c.zs.shift(); c.zq = null } const q = c.zs[0]; if (q) { const f = q.s - c.s - c.L / 2, rel = -f; if (!q.st && (f < -1.5 || c.stun > 0 || f < c.v * c.v / 6 - 1)) q.st = 9; if (q.st !== 9) {
    zo = q.z.o; zk = q.st === 2 ? 1 - cl((rel - 1.5) / 16) : cl((rel + 24) / 17); zk = zk * zk * (3 - 2 * zk); if (!q.st && f < 110) { stop = Math.min(stop, f); c.lane = 0; if (f < 45) zb = 2; if (f < 1.6 && c.v < .4) { q.st = 1; c.zt = rnd(7, 13) } }
    else if (q.st === 1) { c.zt -= dt; stop = 0; zb = c.zt < 1.5 ? 1 : 2; if (c.zt <= 0 && (c.zt < -14 || !near.some(n => n.a < 4 && n.a > -(14 + n.e.v * 3.6) && n.s > .5 && n.e.v > 1.5 && n.l - c.off < -.9))) { q.st = 2; c.jn = 4 } } else if (q.st === 2 && rel < 12) zb = 1 } } }
  // spomaľovač
  while (c.hb.length && c.hb[0] < c.s - c.L / 2) c.hb.shift(); if (c.hb.length) { const f = c.hb[0] - c.s - c.L / 2; if (f < 70) v0 = Math.min(v0, Math.sqrt((c.big ? 14 : 27) + 3.6 * Math.max(0, f))) }
  // zákruty a dávanie prednosti
  { const q = c.p[at(c, c.s).j - 1]; if (c.s - q.c < 6 && q.v) v0 = Math.min(v0, q.v * vo.zak + Math.max(0, c.s - q.c) * .25) }
  for (let j = at(c, c.s).j; j < c.p.length - 1; j++) { const p = c.p[j], d = p.c - c.s; if (p.rx && (p.rx.c.on || p.rx.c.typ === 2 && p.rx.c.a < .85)) { const f = p.rx.s - c.s - c.L / 2; if (f > -1.2 && f < 95 && (p.rx.c.t > 2.2 || !p.rx.c.on || f > c.v * c.v / 9)) stop = Math.min(stop, f) } if (d > (R ? 170 : 95)) break;
    if (p.sg) { const f = d - p.sg.so - c.L / 2 + (c.uh > 0 ? 1 : 0), s = p.sg.s; if (f > -1.2 && (s > 1 || f > -.5 && f > c.v * c.v / 9 - .5 && sirena(c, p) || s === 1 && f > c.v * c.v / 9 || lead && lead.s > .3 && lead.e.v < 1.5 && f < 25 && gap > f && gap < f + p.sg.so + 9 + c.L)) stop = Math.min(stop, f) }
    if (p.st) { const f = d - p.st.so - c.L / 2; if (f < 1.8 && c.v < .5) p.st = null; else if (f > -1) stop = Math.min(stop, f) }
    v0 = Math.min(v0, Math.sqrt(p.v * p.v * vo.zak * vo.zak + 2 * [2.4, 3, 4][R] * Math.max(0, d - 6))); { const w2 = c.p[j + 1].w; if (w2 !== w && d > 0) { const q = lim(w2) * c.per; if (q < v0) v0 = Math.min(v0, Math.sqrt(q * q + 2.6 * Math.max(0, d - 6))) } }
    if (p.y && !p.go && d > 0 && d < 90) { const left = p.y < 0, f = d - c.L / 2 - (left ? 1.2 : p.y); c.yl = true; if (f < -1.1) p.go = 1; else if (f < Math.max(4, c.v * 1.5)) { if (plno(c, p, d)) { stop = Math.min(stop, f); if (c.v < 1) c.wait += dt } else { p.go = 1; c.wait = 0; c.jn = 4 } } else { v0 = Math.min(v0, 4.5 + f * .33); if (left) v0 = Math.min(v0, Math.sqrt(20 + 5 * f)) } } }
  // pruh sa o chvíľu končí: zaradiť sa do medzery, a keď nie je, spomaliť a počkať na ňu
  if (nl > 1 && c.lane > 0 && !c.ot) for (let j = at(c, c.s).j; j < c.p.length; j++) { const d = c.p[j - 1].c - c.s; if (d > 90) break; const n2 = lanes(c.p[j].w, c.p[j].d); if (d <= 0 || n2 > c.lane) continue; if (!c.mp && c.lv === c.lane) { const z = c.v < 2.5; if (free(laneOff(w, c.lane - 1), z ? 6.5 : 9, z ? 5 : 8)) { c.lane--; c.lt = vo.sm * .5 } else v0 = Math.min(v0, 1.2 + Math.sqrt(3.2 * Math.max(0, d - 9))) } break }
  // auto tesne vedľa pri zaraďovaní: ustúpi to, ktoré mení pruh
  if (c.mp && !c.ot && !ob1) for (const n of near) if (n.s > .6 && Math.abs(n.a) < (c.L + n.e.L) / 2 + 1 && !n.e.mp && Math.abs(n.l - c.off) < 3.6 && Math.abs(n.l - c.off) > .8 && (n.l - c.off) * (tgt - c.off || -c.dl) > 0 && n.a > -c.L * .6) v0 = Math.min(v0, Math.max(0, n.e.v - 3));
  // autobus vychádza zo zastávky: pustiť ho pred seba
  for (const n of near) if (n.e.id === 'bus' && n.e.zs && n.e.zs[0] && n.e.zs[0].st === 2 && n.s > .6 && Math.abs(n.l - c.off) < 3.4) { const g = n.a - (c.L + n.e.L) / 2; if (g > 0 && g < 60) v0 = Math.min(v0, n.e.v + Math.sqrt(4 * Math.max(0, g - 4))) }
  // hráč zozadu: pustiť ho
  const pl = near.find(n => n.e === PE); if (pl && pl.a < -3 && pl.a > -55 && pl.s > .5) { const close = Math.abs(pl.l - c.off) < 2; if (!c.mp && nl > 1 && c.lane > 0 && close && (sig > 0 || PE.v > c.v + 1.5) && free(laneOff(w, c.lane - 1), 9, 12)) { c.lane--; c.lt = 0 } else if (sig > 0 && close && c.hug <= 0) { c.hug = 5; if (c.nerv && Math.random() < .2) listen.honk?.(c) } }
  // siréna za chrbtom alebo oproti: smerovka, na kraj a pomaly, kým policajné auto neprejde; v dvoch pruhoch vznikne ulička
  if (c.uh > 0) c.uh -= dt; if (pl && PE.sir && PE.idle < 4 && c.stun <= 0 && Math.abs(pl.l - c.off) < 12) { const da = cl(Math.abs(PE.v) * 5, 50, 130); if (pl.s > .5 ? pl.a > -da && pl.a < 9 : pl.s < -.5 && two && pl.a > -6 && pl.a < da) c.uh = 1.3 }
  if (c.uh > 0) { if (nl > 1 && c.lane > 0 && !c.mp && !c.ot && c.lt > .4 && free(laneOff(w, c.lane - 1), 8, 8)) { c.lane--; c.lt = 0 } c.us = nl > 1 && c.lane > 0 ? -1 : 1; if (!c.ot) v0 = Math.min(v0, Math.max(c.big ? 3.5 : 4.5, c.v * .75)) }
  else if (pl && PE.sir && PE.v > 2 && PE.idle < 3 && Math.abs(pl.s) < .8) { const D = c.fx * PE.fz - c.fz * PE.fx, x = PE.x - c.x, z = PE.z - c.z, a = (x * PE.fz - z * PE.fx) / D, u = (x * c.fz - z * c.fx) / D; if (Math.abs(D) > .5 && u > -3 && u < Math.min(60, PE.v * 4) && a < 60 && a > c.L / 2 + 5 && a > c.v * c.v / 7) stop = Math.min(stop, a - c.L / 2 - 5) }
  // chodec na ceste: zastaviť pred ním
  if (typeof LUDIA !== 'undefined') stop = Math.min(stop, LUDIA.predAutom(c));
  if (c.tm <= 0 && c.stun <= 0 && !c.hold && !ob1 && !(c.ow > 0)) {
    c.tm = .35;
    if (!c.ot && !(c.uh > 0) && !c.obr && lead && !(two && nl < 2 && (lead.e.ob || lead.e.obr || lead.e.ow > 0 || near.some(n => n.a > 0 && n.a < 50 + c.v * 9 && Math.abs(n.l) < 5 && (n.e.ob || n.e.obr || stoji(n))))) && lead.s > .5 && gap < 14 + c.v * 1.4 && lead.e.v < Math.min(v0, lim(w) * c.per) - vo.ob) {
      const parked = c.v < 4 && (lead.e.stun > 0 || lead.e === PE && PE.idle > 2.5) && !lead.e.hold && !near.some(n => n.e !== lead.e && n.a > lead.a && n.a < lead.a + 22 && Math.abs(n.l - lead.l) < 1.6);
      if (nl > 1 && c.lane < nl - 1) { if (!c.mp && free(laneOff(w, c.lane + 1), R > 1 ? 12 : R ? 17 : 22, R > 1 ? 8 : 14)) { c.lane++; c.lt = 0 } }
      else if (R > 1 && nl > 1 && c.lane > 0 && !c.mp && c.lt > 2 && free(laneOff(w, c.lane - 1), 12, gap + lead.e.L + 14)) { c.lane--; c.lt = 0 }   // pirát podbieha sprava
      else if (two && nl < 2 && w.n < 4 && (!c.big || parked) && (parked || c.v > [12, 10, 7][R] && w.b < 3 && lim(w) > (R > 1 ? 13 : 17) && lead.e.v > 5 && lead.e.v < 23)) {
        const o = laneOff(w, nl), need = parked ? 45 : (c.v + 24) * [6.5, 5.3, 4.8][R]; let ok = free(o, 14, gap + lead.e.L + 6); if (ok) for (const n of near) if (n.a > 0 && n.a < (R && !parked ? (c.v + 6 + Math.max(20, n.e.v + 3)) * [0, 5.4, 5][R] : need) && n.s < .2 && Math.abs(n.l - o) < 2.4) ok = false;
        if (ok && !parked && plna(c, [60 + c.v * 5, 30 + c.v * 2, 20 + c.v][R])) ok = false; if (ok && !parked) for (const p of c.p) if (p.c > c.s && p.c < c.s + [150, 105, 85][R] && (p.sg || p.y || p.rx)) { ok = false; break }
        if (ok && !parked) for (const p of c.p) if (p.c > c.s && p.c < c.s + [210, 155, 130][R] && (p.v < [19, 16, 14][R] || p.w.one || lanes(p.w, p.d) > 1)) { ok = false; break }
        // bočné auto pri križovatke alebo žiadna medzera pred obiehaným
        if (ok && !parked && near.some(n => n.s > .4 && Math.abs(n.a) < 60 && n.e !== PE && (n.e.ot || n.e.mp) || n.a > 0 && n.a < need * .6 && Math.abs(n.s) < .85 && n.e.v > .3 || n.s > .5 && n.a > lead.a + .5 && n.a < lead.a + (lead.e.L + n.e.L) / 2 + c.L + [14, 11, 7][R] && Math.abs(n.l - lead.l) < 1.6)) ok = false;
        if (ok) { c.ot = lead.e; c.lane = nl; c.lt = 0 }
      }
    }
    if (c.ot) { const n = near.find(q => q.e === c.ot), ahead = n && n.a > -2, onc = near.find(q => q.a > 0 && q.s < .2 && Math.abs(q.l - c.off) < 2.4 && q.a < (c.v + q.e.v) * 2.6); if (!n || n.a < -(c.L + c.ot.L) / 2 - [5, 4, 3][R] || onc && ahead || c.lt > 16 || w.one) { const o0 = laneOff(w, 0), kv = onc ? .8 : 1.4, fw = onc ? 4 : 10; if (!near.some(q => q.s > .2 && Math.abs(q.l - o0) < 1 + Math.max(.9, q.hw) && (q.a > 0 ? q.a < fw + q.e.L / 2 : -q.a < (c.L + q.e.L) / 2 + 1 + Math.max(0, q.e.v - c.v) * kv))) { c.lane = 0; c.ot = null; c.lt = 0 } } }
    else if (c.lane >= nl) { c.lane = nl - 1; c.lt = 0 } else if (c.uh > 0 || nl > 1 && radenie(c, w, dr, nl)) ; else if (!c.mp && c.lane > 0 && c.lt > (R > 1 ? 7 : 4) && free(laneOff(w, c.lane - 1), 11, 30 + c.v)) { c.lane--; c.lt = 0 }
  }
  if (c.ot) { v0 = Math.max(v0, Math.min(c.ot.v + 7.5 + R * 3.5, Math.max(lim(w) * Math.max(1.12, c.per), c.ot.v + 3 + R * 2))); const o = near.find(q => q.a > 0 && q.s < .2 && Math.abs(q.l - c.off) < 2.2 && q.a < (c.v + q.e.v) * 2.2), n = near.find(q => q.e === c.ot); 
    // rýchly vodič si zráta, či predbiehanie stihne: keď áno, neuberá, keď nie, vzdá ho skôr
    const vzdat = R ? near.some(q => q.a > 0 && q.s < .2 && Math.abs(q.l - c.off) < 2.4 && n && q.a - (c.L + q.e.L) / 2 < (c.v + q.e.v) * (Math.max(0, n.a + (c.L + n.e.L) / 2 + 3) / Math.max(4, c.v + 2 - n.e.v) + 1.3)) : o;
    if (vzdat && n && n.a > -2 && !prve(n)) v0 = Math.max(0, c.ot.v - 3.5) }
  // popri prekážke pomalšie, a kým nie je auto dosť bokom, len tak rýchlo, aby sa stihlo vyhnúť
  let cuva = false; if (ob1) for (const n of near) { if (!ob1.E.includes(n.e)) continue; const g = n.a - n.hl - c.L / 2, ev = Math.abs(n.e.v), vp = 5.5 + ob1.m * 4 + R * 1.5 + ev; if (n.a + n.hl + c.L / 2 > 0) v0 = Math.min(v0, Math.sqrt(vp * vp + 4 * Math.max(0, g)));
    const re = (ob1.s < 0 ? c.dl + c.W / 2 - (n.l - c.bs - n.hw) : n.l - c.bs + n.hw - c.dl + c.W / 2) + .4, av = Math.max(.3, g + 1), rz = re - Math.abs(c.om || 0) * av * .6; if (g > -1 && rz > 0) v0 = Math.min(v0, Math.max(1.5, av / Math.sqrt(4 * rz / 1.9)));
    if (ev > 2.2 && n.a > -c.L * .3) v0 = Math.min(v0, Math.max(0, ev - 3));
    if (c.ghost <= 0 && kryje(c.x + c.fx * (.35 + c.v * .3), c.z + c.fz * (.35 + c.v * .3), c.fx, c.fz, c.L / 2, c.W / 2 - .05, n.e.x, n.e.z, n.e.fx, n.e.fz, n.e.L / 2, n.e.W / 2)) { v0 = 0; kst = 0; ob1.z += dt; if (ob1.z > .5 && !(c.cuv > 0) && vzadu(c, 1.5)) c.cuv = 2; if (ob1.z > 5) { c.ghost = 4; ob1.z = 0 } } }
  if (c.cuv > 0) { if (c.v < .3 && ob1 && vzadu(c, .7)) { cuva = true; const u = Math.min(1.1, .3 + c.cuv) * dt; c.cuv -= u; c.s = Math.max(c.p[0].c + 6, c.s - u) } else if (!ob1 || c.v < .3) c.cuv = 0; v0 = 0; kst = 0 }
  if (c.dead) v0 = Math.min(v0, Math.sqrt(4 * Math.max(0, c.p[c.p.length - 1].c - c.s - 4)));
  if (c.stun > 0) { c.stun -= dt; v0 = 0 }
  // rýchly vodič drží plyn skoro až po cieľovú rýchlosť a pri obiehaní sa rozbieha už za predným autom, kým vybočuje
  const tlak = ob && lead && lead.e === c.ot;
  acc = am * (1 - Math.pow(c.v / Math.max(.3, v0), v0 < c.v ? 2 : R ? 8 : 4)); if (lead) { const dv = c.v - Math.max(0, lead.e.v * lead.s), g = Math.max(.4, gap), ss = (c.uh > 0 ? 1.3 : tlak ? 1.8 : 2.4) + Math.max(0, c.v * 1.15 * (tlak ? .15 : vo.od) + c.v * dv / (2 * Math.sqrt(am * 3))); acc = Math.min(acc, am * (1 - (ss / g) ** 2)) }
  c.hold = stop < 5 && c.v < 2 || !!(lead && lead.s > .6 && lead.e.hold && !zastavka(lead.e) && gap < 12); if (stop < 1e8) { const g = Math.max(.3, stop + .4), ss = .8 + c.v * .9 + c.v * c.v / (2 * Math.sqrt(am * 3)); acc = Math.min(acc, am * (1 - (ss / g) ** 2)) } if (kst < 1e8) { const g = Math.max(.3, kst + .4), ss = .8 + c.v * .7 + c.v * c.v / (2 * Math.sqrt(am * 4)); acc = Math.min(acc, am * (1 - (ss / g) ** 2)) }
  acc = cl(acc, -7.5, am); c.acc = (c.acc || 0) + (acc - (c.acc || 0)) * Math.min(1, dt * 6); c.v = Math.max(0, c.v + acc * dt); c.s += c.v * dt; c.ld = lead && lead.e;
  if (c.v < .3 && !c.hold && !cuva) { c.still += dt; if (c.still > (lead && lead.s > .7 ? (knot(c) ? 2 : 25) : 1.5 + c.per)) { c.still = 0; if (++c.sn > (lead && lead.s < -.6 && c.off < c.bs - 1 ? 1 : 5)) { c.ghost = 4; c.sn = 0 } else c.sq = 3 } } else if (c.v > 1.5) c.still = c.sn = 0; if (c.ghost > 0) c.ghost -= dt;
  // hráč stojí v ceste: po chvíli ho obísť
  if (c.dodge > 0) c.dodge -= dt; else if (c.v < .4 && lead && lead.e === PE && !PE.hold && PE.idle > (lead.s > .7 ? 3 : 1)) { c.bored = (c.bored || 0) + dt; if (c.bored > (c.nejde ? 5 : 22)) { c.dodge = 6; c.ghost = 6; c.side = lead.l > c.off ? -1 : 1; c.bored = 0 } } else c.bored = 0;
  // do vedľajšieho pruhu: najprv smerovka, potom plynulý oblúk; keď sa miesto medzitým zaplnilo, ostane kde je
  if (c.lv !== c.lane && lve === c.lane) { if (!c.p.some((p, k) => k && p.c > c.s - 22 && c.p[k - 1].c < c.s + 22 && lanes(p.w, p.d) !== nl)) { c.lv = c.lane; c.pro = false } } else if (lve !== c.lane && c.lt > (c.ot ? Math.min(.5, vo.sm) : vo.sm)) { if (!c.ot && c.lane < nl && (!free(laneOff(w, c.lane), 5, 5) || c.p.some((p, k) => k && p.c > c.s - 14 && c.p[k - 1].c < c.s + 12 + c.v * 3 && lanes(p.w, p.d) !== nl))) { c.lane = lve; c.lt = 0 } else { naPruh(c, c.lane, nl); c.bs = pruh(c, at(c, c.s).j, c.s) } }
  { let t = (c.hug > 0 && nl === 1 && !c.ot ? .75 : 0) + (c.dodge > 1.5 ? c.side * 2.1 : 0) + (onc1 && w.n === 1 && two ? cl(w.w / 2 - 1 - c.bs, 0, .45) : 0); if (zk > 0) t += (zo - c.bs - t) * zk; let von = false; if (ob1 || c.obr) t = ob1 ? ob1.t : 0; else if (!c.ot && c.dodge <= 0 && zk <= 0) { const m = c.s + c.L * .3 + c.hw * .4, f = at(c, m), k = f.w.w / 2 - c.W / 2 - .1, o = pruh(c, f.j, m), h0 = Math.min(0, -k - o), h1 = Math.max(0, k - o); if (c.uh > 0 && !w.rb) t = c.us > 0 ? Math.min(h1, 1.7) : two ? Math.max(h0, -.35) : Math.max(h0, -1.2); if (c.dl < h0 - .05 || c.dl > h1 + .05) { von = true; t = cl(t, h0, h1) } } if (ob1 || c.obr) {      // oblúk podľa prejdenej dráhy: krivosť obmedzuje rejd a bočné zrýchlenie
      const ds = c.v * dt, d = t - c.dl, k = Math.min(KRIV(c), (ob1 ? 1.9 : 1.4) / Math.max(1, c.v * c.v)), m = Math.sign(d) * Math.min(.75, Math.sqrt(1.5 * k * Math.abs(d)), Math.abs(d) * .5); c.om = cl((c.om || 0) + cl(m - (c.om || 0), -k * ds, k * ds), -.75, .75); c.dl += c.om * ds; c.ov = c.om * c.v; c.obr = ob1 || Math.abs(c.dl) > .12 || Math.abs(c.om) > .02 ? 1 : 0; c.off = c.bs + c.dl } else { c.om = 0; const d = t - c.dl, sl = von || c.dodge > 0 || zk > 0 || c.uh > 0, am2 = sl ? 1.8 : c.ot ? 1.3 + R * .6 : .85 + R * .6, vm = Math.min(sl ? 1.9 : c.ot ? 2 + R * .6 : 1.45 + R * .7, c.v * (sl ? .42 : .2)), vt = Math.sign(d) * Math.min(vm, Math.sqrt(1.2 * am2 * Math.abs(d)), Math.abs(d) * 2.5); c.ov = cl(c.ov + cl(vt - c.ov, -am2 * 1.5 * dt, am2 * 1.5 * dt), -vm, vm); c.dl += c.ov * dt; c.off = c.bs + c.dl } }
  // smerovky a brzdy
  let tn = 0; for (let j = Math.max(1, at(c, c.s).j - 1); j < c.p.length - 1; j++) { const q = c.p[j], e = q.c - c.s; if (e > Math.max(32, c.v * 3.2)) break; if (q.tn && e > -c.L * .5 - 3) { tn = q.tn; break } }
  const dv = lve !== c.lane && c.lv !== c.lane ? tgt - c.bs : zk > 0 ? 0 : ob1 ? ob1.t - c.dl : c.ow > .6 && c.v < 6 ? -1 : -c.dl, bl = c.stun > 0 ? 3 : zb ? zb : tn ? tn : c.uh > 0 ? (c.us > 0 ? 2 : 1) : c.hug <= 0 && Math.abs(dv) > .5 ? (dv < 0 ? 1 : 2) : 0, on = performance.now() % 760 < 400; c.blk = bl; c.bb = on ? bl : 0;
  c.brOn = c.acc < -.9 || c.v < .3;
}
// Trúbenie na hráča, keď niečo vyparatí
let trT = 0, cerv = null;
let trG = 0; function trub(c, k, t) { if (c.an > 0 || c.hq > 0 || PE.sir) return; c.an = 9 + Math.random() * 10; if (k === 'protismer' && Math.random() < .5) c.flash = .6; if (k === 'naraz' ? Math.random() < .45 : !c.nerv || trG > 0 || Math.random() < .35) return; trG = 7 + Math.random() * 9; c.hk = k; c.hq = t }
function zlost(c, dt, d) {
  if (c.hq > 0 && (c.hq -= dt) <= 0) { if (trT <= 0) { trT = .3; listen.honk?.(c, c.hk); if (c.hk === 'protismer') c.flash = .6 } else c.hq = .15 } if (c.an > 0) c.an -= dt; if (d > 75 || c.dodge > 0 && c.an > 0) return;
  if (c.stun > 4 && !c.hi) { c.hi = 1; c.an = 0; trub(c, 'naraz', .7) } else if (!(c.stun > 0)) c.hi = 0; const n = near.find(q => q.e === PE); if (!n || c.stun > 0) { c.sl = c.tg = 0; return }
  const la = Math.abs(n.l - c.off), v = Math.abs(PE.v), g = n.a - (c.L + PE.L) / 2, ja = c.ld === PE;
  if (n.a > 0 && n.s < -.5 && v > 3 && c.v > 2 && !c.ot && la < 1.9 && n.a < (c.v + v) * 1.9) trub(c, 'protismer', .05);
  else if (ja && c.v > 4 && c.acc < -3.4 && g < c.v * 1.6 && !PE.hold) trub(c, n.s < .5 ? 'prednosť' : 'vbehol', .12);
  else if (ja && c.v < .6 && !PE.hold && PE.idle > 2 && g < 9) trub(c, 'stojíš', .2 + Math.random());
  c.sl = ja && n.s > .8 && g < 24 && v > .5 && v < lim(c.cw) * .42 && lim(c.cw) > 12 && !PE.hold ? c.sl + dt : 0; if (c.sl > 5) { c.sl = 0; trub(c, 'pomaly', .1) }
  c.tg = n.a < 0 && n.s > .9 && la < 1.3 && -n.a - (c.L + PE.L) / 2 < 3.5 && v > 11 ? c.tg + dt : 0; if (c.tg > 1.6) { c.tg = 0; trub(c, 'lepíš', .05) }
}
// Hráč prešiel na červenú: zatrúbia najbližší
function naCervenu(dt) {
  trT -= dt; trG -= dt; const r = ZN.red(PE.x, PE.z, PE.fx, PE.fz, 7); if (r >= 0) cerv = { t: .8, r }; else if (cerv) { cerv.t -= dt; if (PE.v > 3 && cerv.r < 1.6) { let k = 0; for (const c of cars) if (c.on && k < 1 && c.nerv && Math.hypot(c.x - PE.x, c.z - PE.z) < 55) { c.an = 0; trub(c, 'červená', .25 + k++ * .5) } cerv = null } else if (cerv.t < 0) cerv = null }
}
function update(dt, pe, cam, signal, on) {
  PE = pe; sig = signal; PE.idle = Math.abs(PE.v) < .5 ? (PE.idle || 0) + dt : 0; const cf = [Math.sin(cam), Math.cos(cam)]; ZN.tick(dt); { const q = SV.near(PE.x, PE.z); PE.cw = q.d < 1 ? q.w : null } naCervenu(dt);
  PE.hold = PE.idle > 0 && (ZN.red(PE.x, PE.z, PE.fx, PE.fz, 16) >= 0 || VLAK.red(PE.x, PE.z, PE.fx, PE.fz, 16) >= 0 || cars.some(c => { if (!c.on || !c.hold || zastavka(c)) return false; const dx = c.x - PE.x, dz = c.z - PE.z, a = dx * PE.fx + dz * PE.fz; return a > 0 && a < 16 && Math.abs(dx * PE.fz - dz * PE.fx) < 2.5 }));
  // hráč stojí v rade za inými čakajúcimi autami: neobchádzať ho hneď
  PE.rada = PE.idle < 15 && cars.some(c => { if (!c.on || c.v > 1 || c.stun > 0 || zastavka(c) || c.fx * PE.fx + c.fz * PE.fz < .6) return false; const dx = c.x - PE.x, dz = c.z - PE.z, a = dx * PE.fx + dz * PE.fz; return a > 0 && a < 6 + (c.L + PE.L) / 2 && Math.abs(dx * PE.fz - dz * PE.fx) < 1.8 });
  for (const c of cars) if (c.on) predpoved(c);
  for (const c of cars) {
    if (!c.on) { if (on) spawn(c, pe.x, pe.z, cf, update.warm ? 220 : 60); continue }
    if (c.kvx || c.kvz || c.kvy || c.kx || c.kz) { const f = Math.exp(-dt * 3); c.kvx *= f; c.kvz *= f; c.kvy *= f; c.kx += c.kvx * dt; c.kz += c.kvz * dt; c.ky += c.kvy * dt; if (c.v > 1) { const q = Math.exp(-dt * .9); c.kx *= q; c.kz *= q; c.ky *= q; if (Math.abs(c.kx) + Math.abs(c.kz) < .02) c.kx = c.kz = c.ky = c.kvx = c.kvz = c.kvy = 0 } }
    think(c, dt); extend(c); const dx = c.x - pe.x, dz = c.z - pe.z, d = Math.hypot(dx, dz); if (on) zlost(c, dt, d); place(c, dt);
    if (c.sn > 1 && c.v < .3 && (d > 140 || d > 25 && dx * cf[0] + dz * cf[1] < 0)) { c.on = false; c.g.visible = false; continue }
    if (d > 760 || c.dead && c.p[c.p.length - 1].c - c.s < 6 && d > 120 || d > 430 && dx * cf[0] + dz * cf[1] < 0) { c.on = false; c.g.visible = false; continue }
    AUTA.kresli(c, d, dt);
    // kto koho predbehol
    const a = dx * pe.fx + dz * pe.fz, l = Math.abs(-dx * pe.fz + dz * pe.fx), sm = c.fx * pe.fx + c.fz * pe.fz > .6 && l < 8 && Math.abs(a) < 40; if (!sm) c.rel = 0; else if (a > 5) { if (c.rel < 0 && c.v > 3) listen.passedBy?.(c); c.rel = 1 } else if (a < -5) { if (c.rel > 0 && pe.v > 3 && c.v > 1.5) listen.passed?.(c); c.rel = -1 }
    if (c.flash > 0) c.flash -= dt;
    // pirát nalepený na pomalšom občas zabliká diaľkovými
    if (c.vo.rych > 1 && (c.bl2 -= dt) < 0) { c.bl2 = 5 + Math.random() * 7; if (c.ld && c.v > 8 && c.ld.v < lim(c.cw) * c.per - 2 && Math.hypot(c.ld.x - c.x, c.ld.z - c.z) < 22) c.flash = .6 }
  }
  update.warm = 1;
}
// Trúbenie a blikanie: oproti idúci odbliknú, zastavený sa pohne
function signalAt(kind) { for (const c of cars) { if (!c.on) continue; const dx = c.x - PE.x, dz = c.z - PE.z, a = dx * PE.fx + dz * PE.fz, d = Math.hypot(dx, dz); if (kind === 'flash' && a > 8 && d < 150 && c.fx * PE.fx + c.fz * PE.fz < -.5 && Math.random() < .55) setTimeout(() => c.flash = .5, 350 + Math.random() * 500); if (kind === 'horn' && a > 0 && d < 30 && c.v < 1) { if (c.hold) c.wait += 12; else c.ghost = 3 } } }
return { povahy: POVAHA, ostry, cars, hostia, init, update, signalAt, listen, laneOff, edge, lim, plna, reset() { update.warm = 0; for (const c of cars) { c.on = false; c.g.visible = false } }, limit(n) { while (cars.length > n) { const c = cars.pop(); c.on = false; c.g.parent?.remove(c.g) } } };
})();
