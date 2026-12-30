// Rajecké Teplice, Lúčna 609/40 (Poľná cesta) a susedia, podľa Street View 6/2026
(() => {
  const { pridaj, dlazba } = STAV, X0 = 6413.5, Z0 = 11815.5;
  // súradnice v metroch od domu č. 40: x na východ, z na juh
  const LL = (x, z) => [49.235 - (Z0 + z) / 111200, 18.6 + (X0 + x) / 72803];
  const seg = (a, b) => { const x = X0 + a[0], z = Z0 + a[1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return { x, z, ux: dx / l, uz: dz / l, nx: dz / l, nz: -dx / l, l } };
  const mid = F => [F.x + F.ux * F.l / 2 - X0, F.z + F.uz * F.l / 2 - Z0];
  const hrana = (K, x, z) => { let q = 0, d = 1e9; for (let i = 0; i < K.p.length; i++) { const F = K.F(i), m = mid(F), v = Math.hypot(m[0] - x, m[1] - z); if (F.l > 2 && v < d) { d = v; q = i } } return q };
  const uz = (F, z) => (Z0 + z - F.z) / F.uz;               // poloha na stene podľa svetovej súradnice z
  const okno = (F, za, zb, y0, y1, o = {}) => { const a = uz(F, za), b = uz(F, zb); return { u0: Math.min(a, b), u1: Math.max(a, b), y0, y1, pr: [2, 1], hl: .14, ...o } };
  const uroven = (K, F) => Math.max(SV.hAt(...K.bod(F, F.l / 2, 1.5)), K.hi - 1.8) + .1;
  const steny = (K, y0, y1, k, H = {}, l = 'om') => { for (let i = 0; i < K.p.length; i++) { const F = K.F(i); if (F.l > .05) K.stena(F, 0, F.l, y0, y1, H[i] || [], l, typeof k === 'function' ? k(i) : k) } };
  // voľne stojaci úsek plota kopírujúci terén; kus(F, spodok) kreslí jeden diel
  const usek = (K, a, b, kus, krok = 2.4, pevny = 0) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / krok)); for (let i = 0; i < n; i++) { const p = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], F = seg(p(i / n), p((i + 1) / n)); g = SV.hAt(...K.bod(F, F.l / 2, 0)); if (pevny) kus(F, g); else K.krehke(K.bod(F, 0, 0), K.bod(F, F.l, 0), null, 5, () => kus(F, g), { ub: .08 }) } K.tuhyF(seg(a, b), 0, l, -.15, .15); if (!pevny) K.ch.cols[K.ch.cols.length - 1].kr = 1 };
  const stlpik = (K, x, z, k = '#cdb98f', h = 1.6, s = .42) => { const F = seg([x, z - s / 2], [x, z + s / 2]), g = SV.hAt(X0 + x, Z0 + z); K.kv('om', F, 0, s, g - .2, g + h, -s / 2, s / 2, k, 2); K.kv('v', F, -.05, s + .05, g + h, g + h + .09, -s / 2 - .05, s / 2 + .05, '#a8976f', 2); for (let y = .2; y < h; y += .2) K.kv('vn', F, -.008, s + .008, g + y, g + y + .012, -s / 2 - .008, s / 2 + .008, '#8d7c58', 2) };
  const zivy = (K, a, b, h, r = .6, k = '#3c6a2c') => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / (r * 1.2)); for (let i = 0; i <= n; i++) { const t = i / n, x = X0 + a[0] + (b[0] - a[0]) * t, z = Z0 + a[1] + (b[1] - a[1]) * t; K.krik(x, z, r, h * (.96 + (i * 7 % 5) * .02), i % 3 ? k : '#457534', SV.hAt(x, z) - .1, 2) } };
  // strihaný živý plot: hranaté diely s mierne rôznou výškou a odtieňom
  const strihany = (K, a, b, h, w) => usek(K, a, b, (F, g) => { const i = Math.abs(F.x * 7 + F.z * 13 | 0); K.kv('v', F, -.02, F.l + .02, g - .1, g + h - (i % 4) * .025, -w / 2, w / 2, ['#25421a', '#28441c', '#233e18'][i % 3], 2); for (let j = 0; j < 9; j++) { const u = (i * 3 + j * 7) % 10 / 10 * F.l, y = (i + j * 5) % 9 / 9 * (h - .2); K.kv('vn', F, u, u + .16, g + y, g + y + .14, -w / 2 - .04, w / 2 + .04, j % 2 ? '#2f4e21' : '#1d3415', 2) } }, .8);
  const ihlican = (K, x, z, h, r, k = '#2f4f2e') => K.krik(X0 + x, Z0 + z, r, h, k, SV.hAt(X0 + x, Z0 + z) - .15, 1);

  // všeobecné ploty z mapy tu nahrádzajú tie podľa skutočnosti
  STAV.bezPlota(X0 - 36, Z0 - 63, X0 - 10, Z0 + 24); STAV.bezPlota(X0 - 27, Z0 - 12, X0 + 13, Z0 + 52);

  // skutočné stromy (v Ultre s listami): [x, z, ihličnan, veľkosť]
  for (const [x, z, i, v] of [[-16, 6.6, 0, .62], [-9.5, -13, 1, .8], [-6, -14.5, 1, .95], [12.5, 10, 0, .8], [-31, -5, 1, 1.1], [-32.5, -2.2, 1, 1.25], [-31.2, 4.4, 1, 1], [-32.2, 7, 1, 1.15], [-33, -7.5, 1, .9], [-34.2, 29, 1, .75], [-29.5, -41, 0, .8], [-30, -34, 0, 1], [-30.5, -27, 0, .85], [-33, -45, 1, 1], [-33.5, -21, 1, .95],
    [-17, 30, 0, .7], [-9, 36, 0, .75], [-4, 28.5, 0, .55], [-18, 42, 0, .8], [-6, 45, 0, .85]]) STAV.strom(...LL(x, z), i, v);

  // zaparkované auto: az = kam smeruje predok (0 sever, 90 východ)
  const auto = (K, x, z, az, id, farba) => {
    const X = X0 + x, Z = Z0 + z, r = Math.PI - az / 57.29578, f = Math.sin(r), g = Math.cos(r), y0 = SV.hAt(X - f * 1.35, Z - g * 1.35), y1 = SV.hAt(X + f * 1.35, Z + g * 1.35), o = new THREE.Object3D(), c = new THREE.Color(farba);
    o.position.set(X, (y0 + y1) / 2 + .07, Z); o.rotation.set(-Math.atan2(y1 - y0, 2.7), r, 0, 'YXZ'); o.updateMatrix();
    (K.ch.pk ||= []).push(Object.assign([X, Z, r, 3], { st: { id, x: X, z: Z, M: new Float32Array(o.matrix.elements), r: c.r, g: c.g, b: c.b, ur: -1, pu: -1, mt: 1, cell: 1 } }));
  };
  const KAM = '#b09b75', SPAR = '#8c7956';
  // murovaný stĺpik zo štiepaného pieskovca so šikmou čiapkou
  const pilier = (K, x, z, h = 1.42, s = .46) => K.krehke([X0 + x, Z0 + z - s / 2], [X0 + x, Z0 + z + s / 2], h, 6, () => {
    const F = seg([x, z - s / 2], [x, z + s / 2]), g = SV.hAt(X0 + x, Z0 + z), n = Math.round(h / .2); K.kv('v', F, .012, s - .012, g - .4, g + h, -s / 2 + .012, s / 2 - .012, SPAR, 2);
    for (let i = 0; i < n; i++) { const y = g + h * i / n, y2 = g + h * (i + 1) / n - .014, m = i % 2 ? s * .4 : s * .62, k = ['#b09b75', '#b8a582', '#a89068', '#b29e7a'][(i * 3 + (x * 5 | 0) & 3)], k2 = ['#b5a27e', '#aa946c', '#b09b75'][(i + (z | 0) + 9) % 3]; K.kv('v', F, 0, m - .007, y, y2, -s / 2, s / 2, k, 2); K.kv('v', F, m + .007, s, y, y2, -s / 2, s / 2, k2, 2) }
    K.kv('v', F, -.05, s + .05, g + h, g + h + .07, -s / 2 - .05, s / 2 + .05, '#877652', 2); K.kv('v', F, .06, s - .06, g + h + .07, g + h + .12, -s / 2 + .06, s / 2 - .06, '#7c6c4b', 2)
  }, { ub: .1 });
  // kamenný múr: rady kameňov rôznej dĺžky a odtieňa
  const kamen = (K, F, g, h, d = .14, r = .2) => { K.kv('v', F, 0, F.l, g - .4, g + h - .01, -d + .012, d - .012, SPAR, 2); for (let y = 0, i = Math.abs(F.x * 3 | 0); y < h - .05; y += r, i++) { let u = 0, j = i * 3; while (u < F.l - .01) { const w = Math.min(F.l - u, .32 + (j * 7 % 5) * .07), e = u + w > F.l - .12 ? F.l : u + w; K.kv('v', F, u, e - .012, g + y, g + Math.min(h, y + r) - .012, -d, d, ['#b09b75', '#b6a380', '#a58e68', '#ad9978', '#a09076'][j % 5], 2); u = e; j++ } } K.kv('v', F, 0, F.l, g + h, g + h + .06, -d - .04, d + .04, '#877652', 2) };
  const laty = (K, F, g, y0, k = '#e6e8e8') => { for (let i = 0; i < 4; i++) K.kv('v', F, .03, F.l - .03, g + y0 + .08 + i * .19, g + y0 + .19 + i * .19, -.02, .02, k, 2); for (const u of [.03, F.l - .08]) K.kv('v', F, u, u + .05, g + y0, g + y0 + .78, -.032, .032, k, 2) };
  const plot40 = K => (F, g) => { kamen(K, F, g, .42); laty(K, F, g, .46) };
  // zelené pletivo na stĺpikoch
  const pletivo = (K, y0 = 0, h = 1.45) => (F, g) => { const k = '#1f6b45'; K.kv('v', F, -.03, .03, g - .2, g + y0 + h + .06, -.03, .03, k, 2); for (let y = .04; y <= h; y += .2) K.kv('vn', F, 0, F.l, g + y0 + y, g + y0 + y + .012, -.006, .006, k, 2); for (let u = .2; u < F.l - .05; u += .2) K.kv('vn', F, u, u + .01, g + y0, g + y0 + h, -.005, .005, k, 2) };

  // ---------- č. 40: drevený kváder, za ním krémové krídlo s plechovou strechou, terasa, parkovisko, záhrada ----------
  dlazba([LL(-20.1, -9), LL(-21.1, .9), LL(-12.3, .9), LL(-12.3, -9)], '#8f887f');           // parkovisko
  dlazba([LL(-12.3, -7.4), LL(-12.3, -5.9), LL(-1, -5.2), LL(-1, -6.9)], '#a39d94');         // chodník od bráničky k dverám
  dlazba([LL(-11, -5.9), LL(-10, -5.9), LL(-10.4, 10.6), LL(-11.4, 10.6)], '#a39d94');       // chodník popri dome k terase
  dlazba([LL(-9.2, 11.6), LL(-8.6, 5.2), LL(-1.4, 5.2), LL(-2.5, 12.3)], '#8a7258');         // podklad terasy
  pridaj('lucna40', ...LL(1, 4), K => {
    const F = K.F(hrana(K, -8.5, .5)), y = Math.max(uroven(K, F), SV.hAt(X0 - 2.5, Z0 + 5.4) + .1), G = K.lo - 1.4, dr = '#4f382c', om = '#d3c4a2', ram = '#54585b', pl = '#868f94', w = (a, b) => { const p = K.bod(F, a, b); return [p[0], p[1]] };
    // drevený kváder
    const V = y + 4.9, A = [w(0, 0), w(F.l, 0), w(F.l, -10.6), w(0, -10.6)], a = Math.min(uz(F, -2.7), uz(F, 1.9)), b = Math.max(uz(F, -2.7), uz(F, 1.9)), sever = F.uz < 0 ? 1 : 3, juh = 4 - sever;
    const D = { 0: [{ u0: a, u1: b, y0: y + .72, y1: y + 2.55, pr: [4, 1], ram, hl: .16, sk: '#26313a' }], [sever]: [{ u0: 3.4, u1: 4.5, y0: y + .03, y1: y + 2.25, pr: [1, 1], ram: '#3f4447', dv: '#4a3428', dvh: 1.9 }, { u0: 4.6, u1: 5.1, y0: y + .03, y1: y + 2.25, pr: [1, 1], ram: '#3f4447' }, { u0: 6.6, u1: 8.4, y0: y + 1.2, y1: y + 2.25, pr: [2, 1], ram }], [juh]: [{ u0: 2.6, u1: 6.4, y0: y + .06, y1: y + 2.5, pr: [3, 1], ram, hl: .16, sk: '#26313a' }] };
    for (let i = 0; i < 4; i++) { const E = K.F(i, A); K.stena(E, 0, E.l, G, V, D[i] || [], 'dr', dr); for (const u of [0, E.l - .05]) K.kv('v', E, u, u + .05, G, V, 0, .02, '#4a3226', 1) }
    K.ploch(A, V + .02, 'v', '#868d91'); K.pas(A, V - .05, V + .1, .07, '#8b9296'); K.atika(A, V, .1, '#7d8488', '#8e9599');
    for (const [u, n] of [[F.l * .35, -4], [F.l * .7, -7]]) K.kv('v', F, u, u + .5, V, V + .35, n - .5, n, '#7d8589', 1);
    // žalúzie: krabica a lamely
    K.kv('v', F, a - .04, b + .04, y + 2.5, y + 2.86, 0, .13, '#c9cdcf', 1);
    for (let h = 1.02; h < 2.5; h += .085) K.sikma('v', K.F ? STAV.P(F, a + .05, y + h, .03) : 0, STAV.P(F, b - .05, y + h, .03), STAV.P(F, b - .05, y + h + .045, .09), STAV.P(F, a + .05, y + h + .045, .09), [F.nx, .6, F.nz], '#d3d6d8');
    for (let i = 0; i <= 4; i++) { const u = a + (b - a) * i / 4; K.kv('v', F, u - .025, u + .025, y + .72, y + 2.5, .02, .1, '#aeb4b7', 1) }
    K.kv('v', F, a - .06, b + .06, y + .66, y + .72, 0, .12, '#9aa1a5');
    // prístrešok nad vchodom
    { const E = K.F(sever, A); K.kv('v', E, .5, 9.6, y + 2.95, y + 3.27, 0, 2.5, '#98a0a5'); K.kv('v', E, .42, 9.68, y + 3.27, y + 3.33, 0, 2.58, '#7f878c'); for (const u of [.75, 5, 9.35]) K.kv('v', E, u - .06, u + .06, y - 1, y + 2.95, 2.25, 2.37, '#8d959a', 2); K.kv('ne', E, 3.7, 4.2, y + 2.92, y + 2.95, 1, 1.4, '#fff2cf', 2) }
    // krémové krídlo so sedlovou strechou z falcovaného plechu
    const W = seg([-2.7, 13.6], [-.1, -3.6]), S = 10.2, e = y + 3.1, R = 2.15, B = [[0, 0], [W.l, 0], [W.l, -S], [0, -S]].map(q => K.bod(W, ...q));
    const okna = [[[.5, 2.7], [2.95, 5.15], [5.4, 7.4]].map(q => ({ u0: q[0], u1: q[1], y0: y + .08, y1: y + 2.45, pr: [2, 1], ram, hl: .2, sk: '#2b363e' })), [{ u0: 6.2, u1: 7.6, y0: y + 1, y1: y + 2.3, ram }], [2, 6, 10, 13.6].map(u => ({ u0: u, u1: u + 1.5, y0: y + .95, y1: y + 2.35, ram, par: '#aab0b3' })), [{ u0: 1.4, u1: 2.8, y0: y + .95, y1: y + 2.35, ram, par: '#aab0b3' }, { u0: 5.2, u1: 8.4, y0: y + .08, y1: y + 2.45, pr: [3, 1], ram, hl: .2 }]];
    for (let i = 0; i < 4; i++) { const E = K.F(i, B); K.stena(E, 0, E.l, G, e, okna[i], 'om', om); K.kv('v', E, 0, E.l, G, y - .02, 0, .04, '#9a958b', 1) }
    K.strecha(W, 0, W.l, -S, 0, e, R, { l: 'v', k: pl, st: om, ov: .75, os: .5, kr: '#8b9296', zl: '#7f878c' });
    { const t = R / (S / 2); for (let u = -.4; u < W.l + .45; u += .55) for (const s of [0, 1]) K.tyc(STAV.P(W, u, e - .75 * t + .06, s ? -S - .75 : .75), STAV.P(W, u, e + R + .04, -S / 2), .018, '#6f777c', 'vn') }
    // nerezový komín a satelit
    { const [x, z] = K.bod(W, 6, -3.2); K.rot(x, z, e + .8, [[.13, 0], [.13, 2.5], [.2, 2.52], [.2, 2.6], [.02, 2.75]], '#c4cacd', 12); K.rot(x + .5, z + .3, e + 1.2, [[.02, 0], [.02, .9]], '#8d9296', 6); K.oval(K.fr(x + .5, z + .3, 200, 1), .5, e + 2.2, .38, .38, .1, { sk: '#d9dcdd' }) }
    // terasa: drevená podlaha na kamennom múriku, zábradlie so sklom, stôl
    { const T1 = seg([-9.2, 11.6], [-8.6, 5.2]), T2 = seg([-2.6, 12.3], [-9.2, 11.6]), p = [[-9.2, 11.6], [-8.6, 5.2], [-1.4, 5.2], [-2.5, 12.3]].map(q => [X0 + q[0], Z0 + q[1]]), v = y + .03;
      K.ploch(p, v, 'dr', '#a98a6c'); for (const E of [T1, T2]) { const g = SV.hAt(...K.bod(E, E.l / 2, .3)); kamen(K, E, g - .3, v - g + .22, .16); K.zabr(E, .1, E.l - .1, v, -.12, '#6b7074', 1, '#9fb4bb') }
      const [x, z] = [X0 - 5.4, Z0 + 8.6]; K.rot(x, z, v, [[.3, 0], [.05, .06], [.05, .7], [.62, .71], [.62, .76], [.01, .76]], '#5a4031', 16); for (let i = 0; i < 4; i++) { const Q = K.fr(x + Math.sin(i * 1.571 + .6) * 1.05, z + Math.cos(i * 1.571 + .6) * 1.05, 180 - (i * 1.571 + .6) * 57.3, .46); K.kv('v', Q, 0, .46, v + .4, v + .46, -.23, .23, '#4b5053', 2); K.kv('v', Q, 0, .46, v + .46, v + .88, .19, .23, '#4b5053', 2); for (const u of [.02, .4]) for (const n of [-.21, .17]) K.kv('vn', Q, u, u + .04, v, v + .4, n, n + .04, '#33373a', 2) }
      K.rot(x + 2.1, z + 1.8, v, [[.28, 0], [.28, .1], [.03, .12], [.03, .9], [.13, 1], [.17, 1.7], [.02, 2.5]], '#d8cdb4', 10) }
    // plot do ulice, plot medzi parkoviskom a záhradou, vnútorný plot s bráničkou
    const fx = z => -19 - z * .11, pz = [1.1, 3.8, 6.5, 9.2, 12]; for (const z of pz) pilier(K, fx(z), z); for (let i = 0; i < 4; i++) usek(K, [fx(pz[i]) - .02, pz[i] + .25], [fx(pz[i + 1]), pz[i + 1] - .25], plot40(K), 9);
    const px = [-19.1, -16.8, -14.5, -12.3]; for (const x of px.slice(1)) pilier(K, x, 1.1, 1.3, .4); for (let i = 0; i < 3; i++) usek(K, [px[i] + .24, 1.1], [px[i + 1] - .22, 1.1], plot40(K), 1.1);
    for (const z of [-1.7, -4.6, -5.9, -7.5, -9]) pilier(K, -12.3, z, 1.3, .4); for (const [a, b] of [[.85, -1.45], [-1.95, -4.35], [-4.85, -5.65], [-7.75, -8.75]]) usek(K, [-12.3, a], [-12.3, b], plot40(K), 9);
    usek(K, [-12.3, -6.12], [-12.3, -7.28], (E, g) => { for (let h = .1; h < 1.2; h += .15) K.kv('v', E, .05, E.l - .05, g + h, g + h + .1, -.02, .02, '#c3c9cc', 2); for (const u of [0, E.l - .05]) K.kv('v', E, u, u + .05, g + .05, g + 1.28, -.03, .03, '#aab1b5', 2); K.kv('v', E, .1, .14, g + .7, g + .85, -.08, .08, '#33373a', 2) }, 9);
    strihany(K, [-18.15, 1.75], [-19.3, 12.2], 2, 1); strihany(K, [-17.4, 1.95], [-12.6, 1.95], 1.85, .8); strihany(K, [-11.45, 1.2], [-11.45, -5.4], 1.4, .55); strihany(K, [-11.6, -9.9], [10.5, -8.3], 2.3, 1.1);
    // betónové skrinky pred plotom, elektromer a lampa s ramenom
    { const g = SV.hAt(X0 - 19.7, Z0 + 2.4), be = '#a9a79f'; for (const [a, b, h] of [[1.55, 2.2, 1.02], [2.2, 2.95, 1.45], [2.95, 3.55, .98]]) { const E = seg([-19.62, b], [-19.55, a]); K.kv('v', E, .006, E.l - .006, g - .2, g + h, -.17, .17, be, 2); K.kv('v', E, -.02, E.l + .02, g + h, g + h + .05, -.2, .2, '#8f8d85', 2); K.kv('vn', E, .05, E.l - .05, g + h * .48, g + h * .49, .17, .175, '#6f6d66', 1); if (h < 1.1) K.kv('v', E, E.l * .5, E.l * .5 + .16, g + h - .3, g + h - .14, .17, .185, '#3f4244', 1) } K.kv('v', seg([-19.9, 4.6], [-19.87, 4.3]), 0, .3, g + .1, g + .95, -.1, .1, '#e2e3e1', 2);
      const x = X0 - 18.95, z = Z0 + 2.75; K.rot(x, z, g - .2, [[.13, 0], [.13, 1.2], [.085, 1.3], [.06, 8.4]], '#9aa1a4', 10); K.tyc([x, g + 8.1, z], [x - .5, g + 8.75, z], .04, '#9aa1a4'); K.tyc([x - .5, g + 8.75, z], [x - 1.5, g + 8.95, z], .04, '#9aa1a4'); K.kv('v', K.fr(x - 1.8, z, 0, .7), 0, .7, g + 8.88, g + 9.02, -.14, .14, '#7f868a', 2); K.kv('ne', K.fr(x - 1.8, z, 0, .5), 0, .5, g + 8.85, g + 8.88, -.1, .1, '#fff2cf', 2) }
    // severná strana: kamenný múr, schránka, okrasné trávy, smetiak
    { const mur = (E, g) => kamen(K, E, g, 1.95, .2, .24); usek(K, [-15, -18.4], [-15.4, -12.9], mur, 2.8); usek(K, [-15.4, -12.9], [-18.4, -10.5], mur, 3.9); const E = seg([-18.75, -9.75], [-18.95, -10.6]), g = SV.hAt(X0 - 18.9, Z0 - 10.2); kamen(K, E, g, 1.5, .3, .22); K.kv('v', E, .28, .62, g + .85, g + 1.2, -.33, -.29, '#d8dcde', 2); K.kv('v', E, .28, .62, g + .85, g + 1.2, .29, .33, '#d8dcde', 2);
      for (let i = 0; i < 15; i++) { const x = X0 - 17.7 + i * .36, z = Z0 - 9.75 - (i * 5 % 4) * .22, q = SV.hAt(x, z), h = 1.05 + (i * 7 % 5) * .09; for (let j = 0; j < 11; j++) { const t = j * .571 + i, d = .16 + (j * 3 % 4) * .07; K.tyc([x, q, z], [x + Math.cos(t) * d, q + h * (.75 + j % 3 * .12), z + Math.sin(t) * d], .009, ['#8ea653', '#7b9a48', '#a3b265'][j % 3], 'vn') } K.krik(x, z, .3, h * .6, '#7f9a4a', q - .05) }
      const b = SV.hAt(X0 - 19.7, Z0 - 9.7), Q = K.fr(X0 - 19.6, Z0 - 9.7, 270, .55); K.kv('v', Q, 0, .55, b + .08, b + .98, -.3, .3, '#24282b', 2); K.kv('v', Q, -.03, .58, b + .98, b + 1.06, -.33, .35, '#1b1f21', 2) }
    // skalka pod terasou, okrasné kríky a záhony
    for (let i = 0; i < 26; i++) { const t = i / 25, x = X0 - 10.6 - Math.sin(t * 9) * .7 - t * .6, z = Z0 + 5.4 + t * 7.4; if (i % 4 === 2) K.krik(x - .5, z, .38 + (i % 3) * .08, .5 + (i % 5) * .08, ['#4d7a35', '#6d8f3f', '#3c6a3a'][i % 3]); else K.rot(x, z, SV.hAt(x, z) - .1, [[.34, 0], [.36, .14], [.22, .32], [.01, .36 + (i % 3) * .05]], ['#b0ada3', '#9d9a91', '#c2beb2'][i % 3], 6, 'v', i, i + 6.2832, 1.2) }
    for (const [x, z, r, h, k] of [[-13.4, 10.4, .55, 1.9, '#3a6130'], [-14.6, 11.2, .5, 1, '#6f8f42'], [-17, 10.8, .6, .8, '#4a7a38'], [-4, 14.2, .5, .9, '#58803a'], [-6, 13.8, .6, 1.1, '#44713a'], [-8, 13.6, .5, .8, '#6d8f3f']]) K.krik(X0 + x, Z0 + z, r, h, k);
    // východný a južný okraj pozemku
    usek(K, [11.6, -8], [9.2, 24.8], pletivo(K));
    auto(K, -16.4, -4.2, 247, 'lc120', '#4d1420');
  });

  // ---------- prístrešok pre autá pri č. 40: drevená stena, stupňovitá rímsa, solárne panely, biely múr s pletivom ----------
  // podlaha je úplne rovná: vzadu zapustená do svahu, vpredu krátky nájazd z ulice
  const PRI = seg([-21, 20.3], [-20.2, 13.1]), PY = 433.7, bP = (u, n) => [PRI.x + PRI.ux * u + PRI.nx * n - X0, PRI.z + PRI.uz * u + PRI.nz * n - Z0];
  SV.rovina(PRI, 9, 2.3, PY); dlazba([bP(0, 0), bP(PRI.l, 0), bP(PRI.l, -9), bP(0, -9)].map(q => LL(...q)), '#8a857d');
  for (let i = 0; i < 8; i++) { const a = PRI.l * i / 8, b = PRI.l * (i + 1) / 8; dlazba([bP(a, 2.28), bP(b, 2.28), bP(b, 0), bP(a, 0)].map(q => LL(...q)), '#8a857d') }
  pridaj('lucna40c', ...LL(-15, 17), K => {
    const A = seg([-21, 20.3], [-20.2, 13.1]), d = 9.4, l = A.l, y = PY + 3, km = '#cdbf9f', si = '#8d959a';
    [[0, .17, 0], [.17, .34, .07], [.34, .52, .14]].forEach(([a, b, o]) => K.kv('v', A, -o, l + o, y + a, y + b, -d - o, o, km, 2)); K.kv('v', A, -.2, l + .2, y + .52, y + .6, -d - .2, .2, '#7a8287', 2);
    for (let i = 1; i < 6; i++) K.kv('vn', A, .1, l - .1, y - .02, y + .001, -d * i / 6 - .02, -d * i / 6 + .02, '#cfc3a6', 2);
    const nohy = [[l - .14, -.15], [l - .14, -d / 2], [l - .3, -d + .75], [.16, -.15], [l / 2, -d + .75]]; for (const [u, n] of nohy) { const [x, z] = K.bod(A, u, n), g = SV.hAt(x, z); K.kv('v', A, u - .08, u + .08, g - .3, y, n - .08, n + .08, u < 1 ? km : si, 2); const X = [[-.1, -.1], [.1, -.1], [.1, .1], [-.1, .1]].map(q => [x + q[0], z + q[1]]); K.tuhy(X, 2) }
    // južná stena z vodorovných dosiek
    { const S = seg([-11.7, 21.2], [-21, 20.25]), g = PY; usek(K, [-11.7, 21.2], [-21, 20.25], (E, q) => K.kv('om', E, 0, E.l, PY - .7, Math.max(PY + .3, SV.hAt(...K.bod(E, E.l / 2, .5)) + .12), -.13, .13, '#b9b5ac', 2), 1.6, 1); K.kv('dr', S, 0, S.l, g + .25, y + .02, -.06, .06, '#6e4c38', 2); K.tuhyF(S, 0, S.l, -.1, .1); for (let u = 0; u < S.l; u += 2.3) K.kv('v', S, u, u + .08, g + .3, y, -.13, -.06, '#6b4936', 2) }
    // nízky múrik a sivé laty na severnej a východnej strane
    // drží svah, preto je vzadu vyšší
    const bok = F => { const h = Math.max(.45, Math.max(...[.1, .5, .9].map(t => SV.hAt(...K.bod(F, F.l * t, .75)))) - PY + .22); kamen(K, F, PY, h, .2); laty(K, F, PY, h + .05, si) }; usek(K, bP(l, -.25), bP(l, -9.05), bok, 1.76, 1); usek(K, bP(l, -9.05), bP(0, -9.05), bok, 1.81, 1);
    // solárne panely v dvoch radoch
    for (const n of [-1.1, -5.3]) for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const u = .5 + i * 1.08, a = n - j * 1.72, c = a - 1.66, h0 = y + .72, h1 = y + .92; K.sikma('gl', STAV.P(A, u, h0, a), STAV.P(A, u, h0, c), STAV.P(A, u + 1, h1, c), STAV.P(A, u + 1, h1, a), [0, 1, 0], '#14203a'); for (const [p, q] of [[[u, h0, a], [u, h0, c]], [[u + 1, h1, a], [u + 1, h1, c]], [[u, h0, a], [u + 1, h1, a]], [[u, h0, c], [u + 1, h1, c]]]) K.tyc(STAV.P(A, ...p), STAV.P(A, ...q), .02, '#c3c8cb'); K.kv('vn', A, u + .9, u + .95, y + .6, h1, c + .1, c + .15, '#9aa0a3', 2); K.kv('vn', A, u + .9, u + .95, y + .6, h1, a - .15, a - .1, '#9aa0a3', 2) }
    // biely múr so zeleným pletivom ku susednej záhrade
    usek(K, [-22, 20.75], [-11, 21.9], (F, g) => { K.kv('om', F, 0, F.l, g - .6, g + .75, -.13, .13, '#d6d4cd', 2); K.kv('v', F, 0, F.l, g + .75, g + .81, -.16, .16, '#b9b5ac', 2); pletivo(K, .8, 1.15)(F, g) }, 2.4);
    usek(K, [-11, 21.9], [9.2, 24.9], (F, g) => { K.kv('om', F, 0, F.l, g - .6, g + .45, -.13, .13, '#d6d4cd', 2); K.kv('v', F, 0, F.l, g + .45, g + .51, -.16, .16, '#b9b5ac', 2); pletivo(K, .5, 1.15)(F, g) }, 2.5);
    // ovocná záhrada na juh od domu: pletivo, bránička, kríky
    { const E = seg([-22.4, 21.6], [-22.6, 23]), g = SV.hAt(X0 - 22.5, Z0 + 22.3), k = '#1f6b45'; for (const u of [0, E.l]) K.kv('v', E, u - .04, u + .04, g - .2, g + 1.75, -.04, .04, k, 2); for (const h of [.1, .85, 1.6]) K.kv('v', E, 0, E.l, g + h, g + h + .05, -.025, .025, k, 2); for (let u = .1; u < E.l; u += .1) K.kv('vn', E, u, u + .01, g + .1, g + 1.6, -.005, .005, k, 2) }
    usek(K, [-22.6, 23.1], [-23.3, 31], pletivo(K)); usek(K, [-23.3, 31], [-25.4, 48.6], pletivo(K)); usek(K, [-25.4, 48.6], [-1, 50], pletivo(K));
    for (let i = 0; i < 9; i++) K.krik(X0 - 10.5 + i * 1.15, Z0 + 25.6 + i * .16, .5 + (i % 3) * .1, 1 + (i * 5 % 4) * .18, i % 2 ? '#3a6433' : '#4f7d38');
    strihany(K, [-19, 47.2], [-9, 47.8], 1.1, .8);
  }, { volny: true });

  // ---------- záhradná pergola pri č. 40 ----------
  pridaj('lucna40p', ...LL(3.5, 21), K => {
    const A = seg([.2, 22.6], [1, 17.8]), d = 7, k = '#5a4334', y = SV.hAt(X0 + 3.6, Z0 + 20.4) + 2.55; for (const u of [.1, A.l - .1]) for (const n of [-.1, -d / 2, -d + .1]) { const [x, z] = K.bod(A, u, n); K.kv('v', A, u - .07, u + .07, SV.hAt(x, z) - .3, y, n - .07, n + .07, k, 2) }
    for (const u of [.1, A.l / 2, A.l - .1]) K.kv('v', A, u - .06, u + .06, y, y + .18, -d - .3, .3, k, 2); for (let n = .15; n > -d - .25; n -= .5) K.kv('v', A, -.3, A.l + .3, y + .18, y + .3, n - .04, n + .04, k, 2);
    for (const n of [-1.6, -4.6]) { const [x, z] = K.bod(A, A.l / 2, n), g = SV.hAt(x, z); K.kv('dr', A, A.l / 2 - .9, A.l / 2 + .9, g + .4, g + .47, n - .22, n + .22, '#a98a6c', 2); for (const u of [-.8, .7]) K.kv('v', A, A.l / 2 + u, A.l / 2 + u + .1, g - .1, g + .4, n - .18, n + .18, k, 2) }
  }, { volny: true });

  // ---------- č. 34: krémový dom so štítom do ulice, tmavá strecha, smreky a tmavý latkový plot ----------
  pridaj('polna34', ...LL(-45, 1), K => {
    const A = seg([-40, -3.6], [-39.3, 6]), y = uroven(K, A), G = K.lo - .5, k = '#e4e1d6', iE = hrana(K, -39.5, 3.5);
    steny(K, G, y + 3.4, k, { [iE]: [okno(K.F(iE), 2, 4.6, y + .9, y + 2.4, { ram: '#efefec' })], [hrana(K, -45, 5.5)]: [{ u0: 2, u1: 3.8, y0: y + .9, y1: y + 2.3 }, { u0: 6, u1: 7.8, y0: y + .9, y1: y + 2.3 }] });
    K.strecha(A, 0, A.l, -10, 0, y + 3.4, 3.3, { poz: false, k: '#3a3230', st: k, kr: '#4a3a32', ov: .55, os: .5 });
    for (const u of [A.l / 2 - 1.3, A.l / 2 + .3]) { K.kv('v', A, u - .08, u + 1.08, y + 3.6, y + 4.9, -.02, .06, '#5a3a2a', 2); K.kv('gl', A, u, u + 1, y + 3.68, y + 4.82, .06, .08, '#2c3a44') }
    const plot = (F, g) => { for (let u = .05; u < F.l; u += .16) K.kv('v', F, u, u + .09, g + .08, g + 1.25, -.02, .02, '#3d2a22', 2); for (const h of [.3, 1]) K.kv('v', F, 0, F.l, g + h, g + h + .07, -.05, -.02, '#2e201a', 2) };
    usek(K, [-28.4, -6], [-29.3, 0], plot); usek(K, [-29.5, 1.6], [-30.2, 8], plot);
    stlpik(K, -29.4, .5, '#b9b7b0', 1.45, .55);
  });

  // ---------- č. 566: krémový dom s balkónom, hnedá drevená brána ----------
  pridaj('polna566', ...LL(-45, 16), K => {
    const iE = hrana(K, -41, 17), A = seg([-41, 12.8], [-40.8, 21]), y = uroven(K, A), G = K.lo - .5, k = '#ece3c8', hn = '#4a2e22', F = K.F(iE);
    steny(K, G, y + 3.7, k, { [iE]: [okno(F, 18.6, 20, y + .9, y + 2.2, { ram: hn }), okno(F, 14.1, 15.5, y + .05, y + 2.25, { ram: hn, pr: [1, 2], kl: 0 })] });
    K.strecha(A, 0, A.l, -9, 0, y + 3.7, 3.1, { poz: false, k: '#4a2e2a', st: k, kr: hn, ov: .7, os: .9 });
    for (const z of [15, 18.6]) { const u = uz(A, z); K.kv('v', A, u - .62, u + .62, y + 3.02, y + 4.45, -.02, .06, hn, 2); K.kv('gl', A, u - .52, u + .52, y + 3.1, y + 4.36, .06, .08, '#2c3a44'); K.kv('v', A, u - .025, u + .025, y + 3.1, y + 4.36, .08, .1, hn, 2) }
    K.kv('v', A, .8, A.l - .8, y + 2.62, y + 2.8, 0, 1.05, '#8a8078', 2);
    for (const h of [3.02, 3.24, 3.46]) K.kv('v', A, .8, A.l - .8, y + h, y + h + .15, .99, 1.04, '#6a442c', 2);
    for (const u of [.85, A.l / 3, A.l * 2 / 3, A.l - .85]) K.kv('v', A, u - .04, u + .04, y + 2.8, y + 3.72, .97, 1.07, '#b9bcbe', 2);
    K.kv('v', A, .75, A.l - .75, y + 3.7, y + 3.77, .95, 1.09, '#b9bcbe', 2);
    const brana = (F, g) => { for (let h = .15; h < 1.45; h += .17) K.kv('v', F, .08, F.l - .08, g + h, g + h + .13, -.025, .025, '#6a4a34', 2); for (const u of [0, F.l - .07]) K.kv('v', F, u, u + .07, g, g + 1.6, -.06, .06, '#aeb2b4', 2) };
    usek(K, [-30.2, 11.5], [-31, 20], brana, 2.1);
    stlpik(K, -31.1, 20.5, '#b9a67f', 1.75, .6); stlpik(K, -30.1, 11, '#b9a67f', 1.75, .5);
    zivy(K, [-33, 10.5], [-38, 10.2], 1.6, .7);
  });

  // ---------- č. 12: rozostavaný sivý trojposchodový dom ----------
  pridaj('polna12', ...LL(-50, 36), K => {
    const F = K.F(hrana(K, -45.5, 36)), y = uroven(K, F), G = K.lo - .5, H = {};
    for (let i = 0; i < K.p.length; i++) { const e = K.F(i).l; if (e < 3) continue; H[i] = []; const n = Math.floor(e / 3.4); for (let p = 0; p < 3; p++) for (let j = 0; j < n; j++) { const u = e * (j + .5) / n; H[i].push({ u0: u - .55, u1: u + .55, y0: y + 1 + p * 2.8, y1: y + 2.3 + p * 2.8, pr: [1, 1], ram: '#5a3028', hl: .2 }) } }
    steny(K, G, y + 8.6, '#aaa6a0', H);
    for (const h of [2.75, 5.55]) K.pas(K.p, y + h, y + h + .16, .04, '#918d86');
    K.pas(K.p, y + 8.6, y + 8.85, .55, '#77736d'); K.atika(K.p, y + 8.85, .12, '#8a867f', '#77736d');
    ihlican(K, -34.6, 31, 5.5, .8, '#456b34');
  });

  // ---------- č. 35: nízky krémový dom s hnedou valbovou strechou schovaný za zeleňou ----------
  pridaj('polna35', ...LL(-39, -34), K => {
    const iE = hrana(K, -38, -35), y = uroven(K, K.F(iE)), G = K.lo - .5, k = '#e0dcd0', A = seg([-35.5, -39], [-35.5, -28]);
    steny(K, G, y + 3.3, k, { [iE]: [{ u0: K.F(iE).l / 2 - .8, u1: K.F(iE).l / 2 + .8, y0: y + .9, y1: y + 2.3 }] });
    K.strecha(A, 0, A.l, -9.5, 0, y + 3.3, 2.7, { k: '#6a4a40', st: k, hb: .8, ov: .6 });
    K.kv('om', A, 2, 2.6, y + 4.4, y + 6.3, -4, -3.4, '#b8a898', 2);
    const zelezo = (F, g) => { K.kv('om', F, 0, F.l, g - .2, g + .35, -.1, .1, '#b9b4a8', 2); for (const h of [.5, 1.3]) K.kv('v', F, 0, F.l, g + h, g + h + .04, -.015, .015, '#1f2224', 2); for (let u = .06; u < F.l; u += .14) K.kv('vn', F, u, u + .02, g + .35, g + 1.45, -.01, .01, '#1f2224', 2) };
    usek(K, [-25.8, -44], [-27.6, -20], zelezo);
    zivy(K, [-28.6, -43], [-30, -20.5], 1.9, .8, '#47762f');
  });

  // ---------- č. 41: krémová vila s červenou škridlou, oblými oknami v štítoch, kamenným múrom a kovanou bránou ----------
  pridaj('polna41', ...LL(-3, -51), K => {
    const A = seg([-12.2, -59], [-11.6, -44]), y = uroven(K, A), G = K.lo - .5, k = '#eee6c8', ram = '#b86a30', H = {};
    for (let i = 0; i < K.p.length; i++) { const F = K.F(i), e = F.l; if (e < 3) continue; const n = Math.max(1, Math.floor(e / 4)); H[i] = []; for (let j = 0; j < n; j++) { const u = e * (j + .5) / n; H[i].push({ u0: u - .75, u1: u + .75, y0: y + .8, y1: y + 2.5, pr: [2, 1], ram, hl: .16 }) } }
    steny(K, G, y + 3.5, k, H);
    K.strecha(seg([-9, -44.5], [-9, -52]), 0, 7.5, -13, 0, y + 3.5, 2.6, { k: '#a84c34', st: k, hb: .7, ov: .6, poz: false });
    K.strecha(seg([-10, -51], [-10, -59]), 0, 8, -17, 0, y + 3.7, 3, { k: '#a84c34', st: k, hb: .6, ov: .6, poz: false });
    // dva štíty do ulice s polkruhovými oknami
    for (const [za, zb, x] of [[-58.4, -52.4, -11.9], [-50.4, -45.4, -10.9]]) { const F = seg([x, zb], [x, za]); K.stit(F, 0, F.l, y + 3.7, 2.1, -3.2, 0, k, '#a84c34'); K.oval(F, F.l / 2, y + 4.45, .8, .65, .03, { sk: '#3a4650' }); K.kv('v', F, F.l / 2 - .95, F.l / 2 + .95, y + 4.35, y + 4.5, .02, .14, ram, 2) }
    { const F = seg([-12.4, -44], [-12.4, -59]); K.kv('v', F, 0, F.l, y + 3.15, y + 3.4, -.3, .9, '#a84c34', 2); for (const u of [F.l * .2, F.l * .45]) K.kv('v', F, u - .07, u + .07, y - .3, y + 3.15, .65, .8, '#5a3a2a', 2) }
    const mur = (F, g) => { K.kv('om', F, 0, F.l, g - .3, g + 1.55, -.16, .16, '#c9bb9a', 2); K.kv('v', F, 0, F.l, g + 1.55, g + 1.64, -.2, .2, '#a89a7a', 2); for (let h = .25, r = 0; h < 1.5; h += .25, r++) { K.kv('vn', F, 0, F.l, g + h, g + h + .012, -.168, .168, '#8d8168', 2); for (let u = .15 + (r % 2) * .25; u < F.l; u += .5) K.kv('vn', F, u, u + .012, g + h - .24, g + h, -.168, .168, '#8d8168', 2) } };
    const nizky = (F, g) => { K.kv('om', F, 0, F.l, g - .3, g + .5, -.14, .14, '#c9bb9a', 2); K.kv('v', F, 0, F.l, g + .5, g + .57, -.17, .17, '#a89a7a', 2) };
    const brana = (F, g) => { for (const h of [.15, 1.35]) K.kv('v', F, 0, F.l, g + h, g + h + .06, -.02, .02, '#17191b', 2); for (let u = .06, i = 0; u < F.l; u += .15, i++) { const v = g + 1.45 + Math.sin(u / F.l * Math.PI) * .3; K.kv('v', F, u, u + .025, g + .1, v, -.012, .012, '#17191b', 2) } };
    usek(K, [-15.8, -59.5], [-15, -52.5], nizky); usek(K, [-15, -52.5], [-14.8, -49], mur); usek(K, [-14.8, -49], [-14.6, -45.6], brana, 4);
    stlpik(K, -14.5, -45.3, '#c9bb9a', 1.8, .45);
    zivy(K, [-14.6, -59.2], [-13.9, -53], 1.9, .75, '#3f7a2a');
  });
})();
