// Nové budovy (tento súbor je pre nových spolupracovníkov, návod je v NAVOD.md)
(() => {
  const { pridaj, P } = STAV;

  // Jednoduchý dom podľa skutočného pôdorysu z mapy. Všetky údaje sú nepovinné:
  // az = kam pozerá priečelie (0 sever, 90 východ, 180 juh, 270 západ), n = počet podlaží, v = výška podlažia v metroch,
  // k = farba steny, roz = rozstup okien, ram = farba rámov, str = farba strechy, vs = výška strechy (0 = plochá), t = nápis, tk = farba nápisu
  const dom = (o = {}) => K => {
    const y = K.y + .1, n = o.n || 2, v = o.v || 3, F = K.F(K.az(o.az || 0)), ok = { w: 1.3, h: 1.5, s: .9, pr: [2, 1], ram: o.ram || '#fbfbf9', par: '#d9d8d3', zal: .4 };
    K.obv(y, { k: o.k || '#efe3bd', soc: [.5, '#8a857c'], pod: Array.from({ length: n }, () => ({ v, roz: o.roz || 3, ok })) });
    const h = y + n * v, vs = o.vs ?? 2.6; if (vs) { K.rims(K.p, h, '#f4f1e8', .8); K.mans(K.p, h, [[vs, vs * 1.1]], 'sk', o.str || '#7a3527') } else { K.ploch(K.p, h, 'dl', '#9b9a96'); K.atika(K.p, h, .4, o.k || '#efe3bd') }
    STAV.vchod(K, F, F.l / 2, y, { w: 1.6, h: 2.4 }); if (o.t) K.pis(F, F.l / 2, y + v + .35, .12, .5, o.t, { k: o.tk || '#23406e', em: .4 });
  };

  // Do konzoly prehliadača (F12) počas jazdy: POZRI(šírka, dĺžka, az, vzdialenosť) postaví auto pred budovu
  window.POZRI = (la, lo, az = 0, d = 28) => { const a = az / 57.29578, [x, z] = STAV.XZ(la, lo), s = Math.sin(a), c = Math.cos(a); HRA.put(x + s * d, z - c * d, Math.atan2(-s, c), 0) };

  // Nová budova = jeden riadok: krátky názov bez medzier, zemepisná šírka, dĺžka (stred domu z mapy) a vzhľad
  // pridaj('moj-dom', 49.10886, 18.64636, dom({ az: 109, n: 2, k: '#e8d9b0', str: '#6b3a2c', t: 'POTRAVINY' }));

  /* ---------- Žilina, Mariánske námestie podľa fotografií (Wikimedia Commons a Mapillary, autori v AUTORI.md) ----------
     Miery sú v metroch nad dlažbou pred domom. Zlomok f ide po priečelí zľava doprava, ako dom vidí človek na námestí. */
  const az = F => Math.atan2(F.nx, -F.nz) * 57.29578, vedla = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180), pred = F => Math.max(SV.hAt(F.x, F.z), SV.hAt(F.x + F.ux * F.l, F.z + F.uz * F.l)) + .05;
  // priečelie = krajná stena obrátená na daný azimut (dvorové steny v pôdoryse bývajú dlhšie)
  const celo = (K, a) => { let m = -1e9, r = 0; for (let i = 0; i < K.p.length; i++) { const F = K.F(i), d = (F.x - K.cx) * F.nx + (F.z - K.cz) * F.nz; if (F.l > 5 && vedla(az(F), a) < 25 && d > m) { m = d; r = i } } return r };
  const lista = (K, F, u0, u1, y0, y1, w, k, n = .04, l = 'vn') => { K.kv(l, F, u0, u1, y0, y0 + w, 0, n, k); K.kv(l, F, u0, u1, y1 - w, y1, 0, n, k); K.kv(l, F, u0, u0 + w, y0 + w, y1 - w, 0, n, k, 1); K.kv(l, F, u1 - w, u1, y0 + w, y1 - w, 0, n, k, 1) };
  // hranatá ihla alebo zrezaný ihlan nad bodom u, n: [[polovica šírky, výška, polovica hĺbky]…]
  const ihlan = (K, F, u, n, pr, k, l = 'sk') => { for (let i = 0; i < pr.length - 1; i++) { const [a, y0, c = a] = pr[i], [b, y1, d = b] = pr[i + 1], A = [[-a, c], [a, c], [a, -c], [-a, -c]], B = [[-b, d], [b, d], [b, -d], [-b, -d]]; for (let j = 0; j < 4; j++) { const q = (j + 1) % 4, m = [(A[j][0] + A[q][0]) / a, (A[j][1] + A[q][1]) / c]; K.sikma(l, P(F, u + A[j][0], y0, n + A[j][1]), P(F, u + A[q][0], y0, n + A[q][1]), P(F, u + B[q][0], y1, n + B[q][1]), P(F, u + B[j][0], y1, n + B[j][1]), [F.ux * m[0] + F.nx * m[1], .3, F.uz * m[0] + F.nz * m[1]], k) } } };
  // podlubie za otvormi v prízemí: boky, strop, dlažba a zadná stena s výkladmi
  const podlubie = (K, F, u0, u1, y, h, d, H, o = {}) => { const k = o.k || '#e9e5da'; K.kv('om', F, u0, u0 + .12, y - .6, y + h, -d, -.1, k); K.kv('om', F, u1 - .12, u1, y - .6, y + h, -d, -.1, k); K.kv('om', F, u0, u1, y + h, y + h + .1, -d, -.05, o.st || '#d9d5ca'); K.kv('dl', F, u0, u1, y - .6, y, -d, .02, '#a9a59c', 1); K.stena(F, u0, u1, y - .1, y + h, H, o.l || 'om', k, -d) };
  // štít s ramenom vysokým s a trojuholníkom vysokým g; R = rady okien [{y0, y1, H}] nad pätou štítu
  const stit = (K, F, y, s, g, R, l, k, n = 0) => { const L = F.l, od = t => t <= s ? 0 : (t - s) / g * L / 2, N = [F.nx, 0, F.nz], v = [0, s, s + g]; for (const r of R) v.push(r.y0, r.y1); v.sort((a, b) => a - b);
    for (let i = 0; i < v.length - 1; i++) { const a = v[i], b = v[i + 1]; if (b - a < .01) continue; const p = od(a), q = od(b), r = R.find(r => r.y0 <= a + .01 && r.y1 >= b - .01); if (L - 2 * q > .02) K.stena(F, q, L - q, y + a, y + b, r ? r.H : [], l, k, n); if (q > p) for (const m of [0, 1]) { const w = u => m ? L - u : u; K.tri(l, P(F, w(p), y + a, n), P(F, w(q), y + a, n), P(F, w(q), y + b, n), N, k) } } };
  // sedlová strecha s hrebeňom kolmo na námestie, vpredu lem okolo štítu
  const sedlo = (K, F, d, y, g, k, b, o = {}) => { const L = F.l, m = L / 2, e = o.e ?? .22; for (const [u, s] of [[0, -1], [L, 1]]) { K.sikma('sk', P(F, u, y, e), P(F, m, y + g, e), P(F, m, y + g, -d), P(F, u, y, -d), [F.ux * s, 1, F.uz * s], k); K.tyc(P(F, u, y - .1, e - .06), P(F, m, y + g - .1, e - .06), .13, b); K.tyc(P(F, u, y + .03, e), P(F, m, y + g + .03, e), .05, '#5b4a44', 'vn') } K.siktri('om', P(F, 0, y, -d), P(F, L, y, -d), P(F, m, y + g, -d), [-F.nx, 0, -F.nz], o.k || '#ddd8cb'); K.tyc(P(F, m, y + g + .04, e), P(F, m, y + g + .04, -d), .09, k) };
  const OKN = { hl: .16, pr: [2, 2], vet: .66, ram: '#4a2f22', zal: .35, svp: .3 };

  /* Meštiansky dom: az priečelia; vp výška prízemia, e rímsa pod štítom, s rameno, g štít; k steny, b lišty, str strecha;
     ark = otvory podlubia [f, šírka, výška, oblúk], ok = okná poschodia, f = ich miesta, hore = okná v štíte [f, y, šírka, výška, oblúk] */
  const mest = o => K => {
    const i0 = celo(K, o.az), F = K.F(i0), l = F.l, y = pred(F), { vp, e } = o, s = o.s || 0, g = o.g, b = o.b || '#fbfaf6', G = K.lo - .6, hl = o.hl || 2.9, u = f => l * (1 - f); let hb = 0; for (const [x, z] of K.p) hb = Math.max(hb, -((x - F.x) * F.nx + (z - F.z) * F.nz)); const d = o.d || hb;
    // ostatné steny; voľný bok domu má okná
    for (let i = 0; i < K.p.length; i++) { if (i === i0) continue; const S = K.F(i), H = []; if (S.l < .05) continue; if (o.bok !== undefined && S.l > 9 && vedla(az(S), o.bok) < 30) for (const [h, q] of [[vp + .7, 1.6], [1.2, 1.7]]) { const m = Math.floor(S.l / 3.6); for (let j = 0; j < m; j++) if ((j * 7 + (h > 2 ? 1 : 0)) % 5) H.push({ ...OKN, ...o.ok, nad: 0, kl: 0, w: 0, u0: S.l * (j + .5) / m - .5, u1: S.l * (j + .5) / m + .5, y0: y + h, y1: y + h + q }) } K.stena(S, 0, S.l, G, y + e + s, H, 'om', o.k) }
    K.ploch(K.p, y + e + s - .02, 'pl', '#7b6a62');
    // prízemie s podlubím
    const A = o.ark.map(([f, w, h, kl = 1]) => ({ u0: u(f) - w / 2, u1: u(f) + w / 2, y0: y - .5, y1: y + h, kl, hl: o.hr || .55, nic: 1, os: o.ko || b, ...(kl && o.arl ? { sam: [b, .16, .05] } : {}) })), hs = Math.max(...o.ark.map(a => a[2])) + .25;
    K.stena(F, 0, l, G, y + vp, A, o.pl || 'om', o.kp || o.k); if (o.kvad) for (const a of [0, l]) for (let q = 0; q < 7; q++) K.kv('vn', F, a ? l - .95 : .02, a ? l - .02 : .95, y + .1 + q * .5, y + .52 + q * .5, 0, .07, o.kp, 0);
    const V = []; for (const a of o.ark) { const m = Math.max(1, Math.round(a[1] / 2.3)), w = a[1] / m; for (let j = 0; j < m; j++) { const c = u(a[0]) - a[1] / 2 + w * (j + .5), dv = V.length % 2 === 0; V.push({ u0: c - w * .39, u1: c + w * .39, y0: y + (dv ? .03 : .5), y1: y + Math.min(2.75, hs - .5), kl: o.vkl || 0, hl: .12, pr: dv ? [2, 1] : [1, 1], ram: o.vram || '#4a382c', svp: .75, ...(dv ? { dv: o.vram || '#4a382c' } : {}) }) } }
    podlubie(K, F, 0, l, y, hs, hl, V, { k: o.kz });
    // poschodie
    const w = { ...OKN, w: 1.05, h: 1.8, s: .6, ...o.ok }, O = o.f.map((f, j) => ({ ...w, u0: u(f) - w.w / 2, u1: u(f) + w.w / 2, y0: y + vp + w.s, y1: y + vp + w.s + w.h })); if (o.pole) { const a = Math.min(...O.map(h => h.u0)) - .55, c = Math.max(...O.map(h => h.u1)) + .55; K.stena(F, a, c, y + vp + w.s - .15, y + vp + w.s + w.h + 1, O, 'te', o.pole); for (const [p, q, r, t] of [[0, a, vp, e], [c, l, vp, e], [a, c, vp, vp + w.s - .15], [a, c, vp + w.s + w.h + 1, e]]) K.stena(F, p, q, y + r, y + t, [], 'om', o.k) } else K.stena(F, 0, l, y + vp, y + e, O, o.l1 || 'om', o.k);
    if (o.kvety) for (const h of O) for (const t of [.12, .37, .63, .88]) { const [x, z] = K.bod(F, h.u0 + (h.u1 - h.u0) * t, .2); K.rot(x, z, h.y0 - .16, [[.02, 0], [.17, .1], [.19, .24], [.1, .36], [.01, .4]], o.kvety, 6, 'vn') }
    for (const [h, t, n] of [[vp - .12, .24, .1], ...(o.pasy || [])]) K.kv('v', F, 0, l, y + h, y + h + t, 0, n, b); for (const f of o.pil || []) K.kv('v', F, Math.max(0, u(f) - .24), Math.min(l, u(f) + .24), y + vp + .12, y + e - .45, 0, .1, b, 1);
    K.kv('v', F, 0, l, y + e - .42, y + e - .2, 0, .16, b); K.kv('v', F, 0, l, y + e - .2, y + e, 0, .34, b); if (o.zuby) for (let q = .3; q < l - .2; q += .62) K.kv('vn', F, q, q + .2, y + e - .62, y + e - .2, 0, .26, b);
    // štít a strecha
    if (o.hreb) K.strecha(F, 0, l, -Math.min(d, 13), 0, y + e, g, { poz: true, os: 0, ov: .4, k: o.str, st: o.k }); else {
      const R = []; for (const [f, h, q, v, kl = 0] of o.hore || []) { const H = { ...OKN, ...o.ok, nad: 0, pr: [q > 1.5 ? 3 : 2, 2], ...o.okh, kl, u0: u(f) - q / 2, u1: u(f) + q / 2, y0: y + e + h, y1: y + e + h + v }; let r = R.find(r => h >= r.y0 - .01 && h < r.y1); if (!r) R.push(r = { y0: h, y1: h + v, H: [] }); r.y1 = Math.max(r.y1, h + v); r.H.push(H) }
      stit(K, F, y + e, s, g, R, 'om', o.kh || o.k); sedlo(K, F, d, y + e + s, g, o.str, o.lem || b, { k: o.k }); if (s) for (const a of [0, l - .2]) K.kv('vn', F, a, a + .2, y + e, y + e + s, 0, .05, o.lem || b) }
    if (o.nap) K.pis(F, u(o.nap[1] ?? .5), y + (o.nap[2] ?? vp - .55), .1, o.nap[3] || .34, o.nap[0], { k: o.nap[4] || '#3a2c24', em: .25, v: 700, f: 'Georgia,serif', hl: 0 });
    if (o.okrem) o.okrem(K, F, y, u)
  };
  const HN = '#4a2f22', CK = '#7e3b2d', CT = '#5d3a33';
  const RAD = [
    // severozápadný rad, zľava 18 až 9
    ['18', 49.22386, 18.73847, { az: 150, d: 24, vp: 3.95, e: 8.2, s: .95, g: 3.9, k: '#f1e4b9', b: '#d9c9a0', lem: '#8a6a64', str: CT, bok: 240, ark: [[.30, 2.15, 2.75], [.76, 2.15, 2.75]], f: [.28, .51, .74], ok: { w: 1, h: 1.55, s: .75, ram: '#8a5226', vet: .5 }, hore: [[.48, .05, 2.1, 1.25, .35]], pasy: [[8.75, .16, .1]] }],
    ['17', 49.22377, 18.73864, { az: 150, vp: 3.95, e: 7.95, g: 3.1, hreb: 1, k: '#e39a7c', l1: 'te', kp: '#d8ccb6', b: '#efe5d3', str: '#8a4a3a', ark: [[.48, 5, 3.2, 0]], hr: .8, kvad: 1, f: [.23, .5, .77], ok: { w: 1.05, h: 2, s: .75, ram: '#eceae2', sam: ['#efe5d3', .2, .07], nad: 2 }, kvety: '#6d8a3a', nap: ['FASHION', .55, 3.55, .34, '#3b3a38'] }],
    ['16', 49.22391, 18.73863, { az: 150, d: 17, vp: 4.4, e: 9.4, g: 2.7, hreb: 1, zuby: 1, k: '#cc8f96', kp: '#b97d84', b: '#efe7de', str: '#6e5048', ark: [[.49, 6.6, 3.7, 0]], hr: .9, kvad: 1, f: [.2, .4, .6, .8], ok: { w: 1.1, h: 2, s: 1.05, ram: '#dcd8cc', sam: ['#efe7de', .24, .07], nad: 2 }, pasy: [[4.5, .55, .06]] }],
    ['15', 49.22385, 18.73886, { az: 150, vp: 4.3, e: 9.5, s: 1, g: 5.6, k: '#f6f5f0', b: '#ebe9e2', str: '#a4513a', ark: [[.27, 3, 3.3], [.71, 3, 3.3]], f: [.16, .39, .62, .85], ok: { w: 1.1, h: 2, s: 1.1, ram: '#e8dfb4', sam: ['#ebe9e2', .18, .06], nad: 2 }, hore: [[.22, .35, 1, 1.25], [.39, .35, 1, 1.25], [.61, .35, 1, 1.25], [.78, .35, 1, 1.25], [.5, 3.1, 1, 1.35]] }],
    ['14', 49.22401, 18.73886, { az: 150, d: 24, vp: 4.4, e: 9.7, s: .35, g: 5.3, k: '#ece3a8', b: '#f1ebc4', kp: '#cfc5ac', str: CK, ark: [[.28, 3.7, 3.6, 0], [.72, 3.7, 3.6, 0]], hr: .8, f: [.16, .36, .64, .84], ok: { w: 1, h: 2, s: 1.1, ram: '#4a2420', sam: ['#f1ebc4', .2, .07], nad: 2 }, pil: [.02, .5, .98], hore: [[.36, .08, 1, 1.6], [.645, .08, 1, 1.6]], nap: ['Voyage Voyage', .74, 3.86, .32, '#4a4438'] }],
    ['13', 49.22395, 18.73907, { az: 150, vp: 4.2, e: 9.4, s: 2.3, g: 3.4, k: '#7f97b6', b: '#f7f7f4', str: '#5a4a48', ark: [[.47, 4.3, 3.2, .8]], f: [.16, .48, .81], ok: { w: 1.15, h: 1.95, s: .95, ram: '#f4f4ef', pr: [2, 2] }, pil: [.03, .32, .64, .97], pasy: [[7.6, .16, .08], [8.35, .16, .08]], hore: [[.33, .05, 1.1, 1.3], [.69, .05, 1.1, 1.3], [.5, 2.5, .8, 1.4]] }],
    ['12', 49.22397, 18.73916, { az: 150, vp: 4.1, e: 8.8, s: 1.1, g: 4.5, k: '#f0e4c6', b: '#faf6ea', str: CT, ark: [[.5, 4.9, 3.1, .5]], f: [.2, .5, .8], ok: { w: 1.2, h: 1.5, s: 1.1, ram: '#5a3524', pr: [2, 2], vet: .5 }, hore: [[.5, .1, 1.35, 1.5], [.2, .1, .8, 1.05, .5], [.8, .1, .8, 1.05, .5]], nap: ['Caffé', .72, 4.5, .42, '#8a7a5a'] }],
    ['11', 49.22401, 18.73924, { az: 150, vp: 3.95, e: 8.5, s: .5, g: 4.7, k: '#e2ecf3', b: '#f7fafb', str: CT, ark: [[.27, 2.6, 3.1, 0], [.73, 2.6, 3.1, 0]], f: [.3, .7], ok: { w: 1.55, h: 1.6, s: 1, ram: '#e3cf9a', sam: ['#f7fafb', .14, .05] }, hore: [[.5, .25, 1.7, 1.1]], okh: { ram: '#6a3f28' } }],
    ['10', 49.22404, 18.73933, { az: 150, vp: 4.1, e: 8.3, s: .9, g: 4.5, k: '#ecd08f', b: '#faf8f0', str: CK, ark: [[.28, 2.4, 2.95], [.72, 2.4, 2.95]], f: [.21, .47, .73], ok: { w: 1, h: 2.05, s: .55, ram: '#4a2420', sam: ['#faf8f0', .12, .05], nad: 1 }, kvety: '#b8262c', hore: [[.21, .06, 1, 1.2, .3], [.47, .06, 1, 1.55, .15], [.73, .06, 1, 1.2, .3]] }],
    ['9', 49.22407, 18.73943, { az: 150, vp: 4.1, e: 8.5, s: 1.25, g: 4.1, k: '#cfd4de', b: '#fdfdfc', str: CK, bok: 60, arl: 1, ark: [[.26, 2.2, 3.1], [.69, 2.2, 3.1]], f: [.23, .51, .79], ok: { w: 1, h: 1.75, s: .75, ram: HN, sam: ['#fdfdfc', .24, .05], nad: 1 }, pasy: [[4.75, .1, .07]], hore: [[.23, .1, 1, .85], [.5, .1, 1, 1.2], [.77, .1, 1, .85]] }],
    // východná strana, zľava 8, 7, 6 a 4, 3, 2
    ['8', 49.22403, 18.73983, { az: 243, vp: 4.1, e: 8.7, s: .15, g: 5, k: '#f3f3f1', b: '#ffffff', str: CK, bok: 333, ark: [[.31, 2.8, 3.1], [.74, 2.9, 3.1]], vkl: .8, f: [.19, .4, .79], ok: { w: 1.05, h: 1.65, s: 1.2, ram: '#33291f', sam: ['#ffffff', .2, .05] }, hore: [[.48, .12, 1.1, 1.65]] }],
    ['7', 49.22395, 18.73989, { az: 243, vp: 4.1, e: 9.3, s: .2, g: 5.1, zuby: 1, k: '#f1f1ee', b: '#e2e1dc', str: CK, kp: '#d3cab6', pl: 'ka', ark: [[.29, 3.7, 3.4, 0], [.71, 3.7, 3.4, 0]], hr: .8, kvad: 1, f: [.16, .36, .63, .85], ok: { w: 1, h: 2.05, s: 1.1, ram: '#5f3820', sam: ['#e9e8e3', .2, .06], nad: 1 }, pil: [.03, .5, .97], hore: [[.36, .1, 1, 1.75], [.63, .1, 1, 1.75]] }],
    ['6', 49.22387, 18.73995, { az: 243, vp: 4.2, e: 9.6, s: .2, g: 5.7, k: '#d3e8c6', b: '#ecf4e4', str: '#a34a34', kp: '#d3cab6', pl: 'ka', ark: [[.27, 4.3, 3.5, 0], [.73, 4.3, 3.5, 0]], hr: .8, kvad: 1, f: [.14, .38, .62, .86], ok: { w: 1.1, h: 2.1, s: 1.05, ram: '#7c3a30', sam: ['#ecf4e4', .22, .07], nad: 1 }, pil: [.02, .98], hore: [[.38, .15, 1.1, 1.8], [.63, .15, 1.1, 1.8]] }],
    ['4', 49.22359, 18.74024, { az: 243, vp: 4, e: 8.8, s: .3, g: 4.5, k: '#eef0df', b: '#fbfbf5', str: CK, bok: 333, ark: [[.28, 2.4, 3], [.72, 2.4, 3]], f: [.2, .5, .8], ok: { w: 1.1, h: 1.7, s: 1, ram: '#7a2e22', sam: ['#fbfbf5', .18, .05], nad: 1 }, hore: [[.5, .3, 1.6, 1.5, .5]] }],
    ['3', 49.22356, 18.74046, { az: 243, d: 30, vp: 4.3, e: 9.4, s: .15, g: 4.3, k: '#f0c896', b: '#faf4e6', str: CK, kp: '#cdb58c', pl: 'ka', ark: [[.5, 4.7, 3.5, 0]], hr: .9, kvad: 1, f: [.18, .5, .83], ok: { w: 1.15, h: 2.2, s: 1.05, ram: '#2e2522', sam: ['#faf4e6', .2, .07], nad: 2 }, pil: [.03, .34, .67, .97], hore: [[.5, .05, 1.1, 2.1]], okh: { sam: ['#faf4e6', .4, .06], ram: '#2e2522' }, nap: ['LAHÔDKY · REŠTAURANT · PENZIÓN', .5, 4.72, .3, '#4a2a22'] }],
    ['2', 49.22349, 18.74043, { az: 243, vp: 4.3, e: 9.4, s: .15, g: 4.4, zuby: 1, k: '#efe9de', b: '#fbfaf5', str: CK, kp: '#cdbb98', pl: 'ka', ark: [[.5, 4.9, 3.4, 0]], hr: .9, kvad: 1, pole: '#e8dcae', f: [.26, .52, .78], ok: { w: 1.1, h: 2, s: 1, ram: '#8a5836', sam: ['#fbfaf5', .16, .08], nad: 2 }, hore: [[.51, .05, 1.1, 1.65]], okh: { sam: ['#fbfaf5', .16, .05] }, nap: ['Privatbanka', .4, 3.62, .36, '#8a2f2a'] }]
  ];
  for (const [c, la, lo, o] of RAD) pridaj('nam-' + c, la, lo, mest(o), { r: 5 });

  // Číslo 5: ružový trojštít s veľkými šikmými oknami
  pridaj('nam-5', 49.22378, 18.74039, K => {
    const i0 = celo(K, 244.7), F = K.F(i0), l = F.l, y = pred(F), k = '#eec5c9', b = '#f7f3ee', r = '#e9b3bb', G = K.lo - .6, vp = 4.3, e = 8.7, g = 5.4, w = l / 3, OK = { hl: .14, pr: [3, 2], vet: .75, ram: '#f3e3e4', svp: .3, zal: .5 };
    for (let i = 0; i < K.p.length; i++) { if (i === i0) continue; const S = K.F(i), m = Math.floor(S.l / 5), H = []; if (S.l < .05) continue; if (S.l > 12) for (let j = 0; j < m; j++) for (const h of [1, 5.2]) H.push({ ...OK, u0: S.l * (j + .5) / m - 1.2, u1: S.l * (j + .5) / m + 1.2, y0: y + h, y1: y + h + 2 }); K.stena(S, 0, S.l, G, y + e, H, 'om', k) } K.ploch(K.p, y + e - .02, 'pl', '#7b6a62');
    const A = [], V = [], O = []; for (let i = 0; i < 6; i++) { const u = w / 2 * (i + .5); A.push({ u0: u - w * .2, u1: u + w * .2, y0: y - .5, y1: y + 3.4, kl: .5, hl: .5, nic: 1, os: b }); V.push({ u0: u - w * .21, u1: u + w * .21, y0: y + (i % 2 ? .4 : .03), y1: y + 2.7, hl: .1, pr: [2, 1], ram: '#5b4a42', svp: .8 }); O.push({ ...OK, u0: u - w * .2, u1: u + w * .2, y0: y + 5.3, y1: y + 7.5 }) }
    K.stena(F, 0, l, G, y + vp, A, 'om', b); podlubie(K, F, 0, l, y, 3.65, 3.4, V); K.stena(F, 0, l, y + vp, y + e, O, 'om', k); for (let i = 1; i < 6; i++) { const [x, z] = K.bod(F, w / 2 * i, .1); K.rot(x, z, y - .3, [[.42, 0], [.42, 2.6], [.55, 2.75], [.62, 3.05], [.62, 3.2]], '#f4f0ea', 12) }
    K.kv('v', F, 0, l, y + vp - .1, y + vp + .15, 0, .14, b); K.kv('v', F, 0, l, y + e - .75, y + e - .55, 0, .1, r);
    const q = w / 2; for (let i = 0; i < 3; i++) { const S = { ...K.po(F, w * i), l: w }, Y = y + e; stit(K, S, Y, 0, g, [], 'om', k); sedlo(K, S, 46, Y, g, CK, r, { k });
      // šikmé presklenie kopíruje štít; pri krajných štítoch len smerom od stredu
      for (const m of i === 1 ? [-1, 1] : [i ? 1 : -1]) { const v = t => q + m * t, a = q * .1, c = q * .8, h = t => (1 - t / q) * g - .45, N = [F.nx, 0, F.nz], n = .05, z = i === 1 ? q * .42 : a; K.qd('gl', P(S, v(z), Y + .25, n), P(S, v(c), Y + .25, n), P(S, v(c), Y + h(c), n), P(S, v(z), Y + h(z), n), N, '#3a4a56'); for (const [p, s] of [[z, 0], [c, 0], [(z + c) / 2, 0]]) K.tyc(P(S, v(p), Y + .25, n), P(S, v(p), Y + h(p), n), .05, '#f3e3e4'); K.tyc(P(S, v(z), Y + h(z), n), P(S, v(c), Y + h(c), n), .06, '#f3e3e4'); for (const t of [.25, 1.4]) K.tyc(P(S, v(z), Y + t, n), P(S, v(t > 1 && h(c) < 1.4 ? q * (1 - 1.85 / g) : c), Y + t, n), .05, '#f3e3e4') }
      if (i === 1) { K.oval(S, q, Y + 2.1, .42, .42, 0, { ram: '#f3e3e4', sam: b }); for (let j = 0; j < 12; j++) for (const R of [2.1, 2.5]) { const t = j => Math.PI * j / 12, p = j => P(S, q - Math.cos(t(j)) * R, y + vp + .3 + Math.sin(t(j)) * R * .5, .1); K.tyc(p(j), p(j + 1), .11, b) } } else K.oval(S, q + (i ? -1 : 1) * q * .32, Y + 1.5, .36, .5, 0, { ram: '#f3e3e4', sam: r }) }
  }, { r: 10 });

  // ---------- Stará radnica, č. 1 ----------
  const cifernik = (g, w) => { const c = w / 2; g.clearRect(0, 0, w, w); g.fillStyle = '#f7f5ee'; g.beginPath(); g.arc(c, c, c * .97, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#23272a'; g.lineWidth = w * .05; g.stroke(); for (let i = 0; i < 12; i++) { g.save(); g.translate(c, c); g.rotate(i * Math.PI / 6); g.fillRect(-w * .02, -c * .84, w * .04, c * .2); g.restore() } for (const [a, l, t] of [[5.3, .46, .07], [1.05, .7, .045]]) { g.save(); g.translate(c, c); g.rotate(a); g.fillRect(-w * t / 2, -c * l, w * t, c * (l + .1)); g.restore() } };
  pridaj('nam-1-radnica', 49.2234, 18.74042, K => {
    const i0 = celo(K, 243), F = K.F(i0), l = F.l, y = pred(F), k = '#f3efe4', b = '#fbf9f2', kam = '#cbbfa6', G = K.lo - .6, vp = 4.4, e = 10.2, u = f => l * (1 - f), med = '#6fa08a';
    for (let i = 0; i < K.p.length; i++) { if (i === i0) continue; const S = K.F(i), H = []; if (S.l < .05) continue; if (S.l > 12 && vedla(az(S), 153) < 40) for (let j = 1; j < S.l / 4.5 - 1; j++) for (const [h, q] of [[1.3, 1.7], [5.4, 2]]) if (j > 1 || h > 2) H.push({ ...OKN, u0: 4.5 * j - .5, u1: 4.5 * j + .5, y0: y + h, y1: y + h + q, ram: '#3a2620' }); K.stena(S, 0, S.l, G, y + e, H, 'om', k) } K.ploch(K.p, y + e - .02, 'pl', '#6a4a42');
    const A = [[.19, 1.8], [.45, 1.45], [.715, 1.85]]; K.stena(F, 0, l, G, y + vp, A.map(([f, w]) => ({ u0: u(f) - w / 2, u1: u(f) + w / 2, y0: y - .5, y1: y + 3.5, kl: .4, hl: .75, nic: 1 })), 'ka', kam); for (const f of [.03, .325, .59, .93]) for (let q = 0; q < 6; q++) K.kv('vn', F, u(f) - (f > .9 ? .5 : .23), u(f) + (f > .9 ? .45 : .23), y + .1 + q * .48, y + .48 + q * .48, 0, .08, '#d6cbb4');
    podlubie(K, F, 0, l, y, 3.8, 2.9, A.map(([f]) => ({ u0: u(f) - .5, u1: u(f) + .5, y0: y + 1.2, y1: y + 3, kl: .4, hl: .14, pr: [2, 2], ram: '#35261f', svp: .4 })));
    const W = { ...OKN, hl: .14, vet: .6, ram: '#3a2620', sam: [b, .2, .07], nad: 1 }, o = (f, n = 0) => ({ ...W, u0: u(f) - .54, u1: u(f) + .54, y0: y + 5.3, y1: y + 7.5 }); K.stena(F, 0, l, y + vp, y + e, [o(.195), o(.71)], 'om', k);
    // stredný rizalit s hodinami
    const a = u(.6), c = u(.3); K.stena(F, a, c, y + vp, y + e + .15, [o(.45)], 'om', b, .5); for (const v of [a, c - .06]) K.kv('om', F, v, v + .06, y + vp, y + e + .15, 0, .5, b); K.kv('v', F, a, c, y + vp - .1, y + vp, 0, .5, b); for (const v of [a + .3, c - .55]) K.kv('v', F, v, v + .25, y + vp - .55, y + vp - .1, 0, .42, kam); K.obr(F, (a + c) / 2, y + 8.85, .56, .85, .85, 'cif-rad', cifernik, { px: 128, em: .6, cut: 1 });
    for (const [h, t, n] of [[vp - .1, .28, .16], [e - .5, .14, .12], [e - .2, .2, .34]]) { K.kv('v', F, 0, l, y + h, y + h + t, 0, n, b); K.kv('v', F, a - .06, c + .06, y + h, y + h + t, .4, .5 + n, b) } for (let q = .2; q < l - .1; q += .6) K.kv('vn', F, q, q + .16, y + e - .45, y + e - .2, 0, .26, b); for (const v of [.02, l - .72]) K.kv('v', F, v, v + .7, y + vp + .3, y + e - .5, 0, .09, b, 1);
    // zvonkohra
    for (const s of [.19, .71]) for (let q = 0; q < 7; q++) { const m = s < .5 ? 1 : -1, r = .13 - q * .009, [x, z] = K.bod(F, u(s) + m * (.62 - q * .2), .2); K.rot(x, z, y + 8.1 + (q % 2 ? 0 : .32), [[r, 0], [r * .75, r * .7], [r * .6, r * 1.5], [.02, r * 1.9]], '#3a3f3c', 7, 'vn') }
    K.strecha(F, 0, l, -36, 0, y + e, 4.6, { poz: false, hb: .85, ov: .45, k: '#70392e', zl: '#3a2f2c' });
    // medená vežička s erbom mesta a dvoma hrotmi
    const m = (a + c) / 2; ihlan(K, F, m, -.45, [[1.2, y + e + .1, 1.05], [.95, y + e + 1.7, .8], [.55, y + e + 4.2, .4], [.55, y + e + 4.35, .4]], med, 'pl'); K.kv('v', F, m - .55, m + .55, y + e + .3, y + e + 2, -.2, .72, '#3f5a4e'); K.rot(...K.bod(F, m, .2), y + e + 2, [[.6, 0], [.5, .25], [.05, .45]], '#4d6f60', 10); K.kv('v', F, m - .26, m + .26, y + e + .75, y + e + 1.55, .7, .77, '#2f8a3e', 1); K.kv('vn', F, m - .03, m + .03, y + e + .8, y + e + 1.5, .77, .8, '#e2b93c'); for (const h of [1.12, 1.32]) K.kv('vn', F, m - .15, m + .15, y + e + h, y + e + h + .05, .77, .8, '#e2b93c');
    for (const s of [-.42, .42]) { const [x, z] = K.bod(F, m + s, -.45); K.rot(x, z, y + e + 4.3, [[.12, 0], [.07, .2], [.15, .4], [.05, .6], [.02, 1.9]], '#2f3a36', 7) }
  }, { r: 8 });

  // ---------- Kostol Obrátenia sv. Pavla: dve veže, vlnitý štít, biela a modrosivá ----------
  pridaj('nam-kostol', 49.22324, 18.73863, K => {
    const A0 = 62.2, C = K.fr(K.cx, K.cz, A0, 0), U = [], Nn = []; for (const [x, z] of K.p) { U.push((x - C.x) * C.ux + (z - C.z) * C.uz); Nn.push((x - C.x) * C.nx + (z - C.z) * C.nz) } const u0 = Math.min(...U), n1 = Math.max(...Nn), hb = n1 - Math.min(...Nn), F = K.po(C, u0, n1, Math.max(...U) - u0), l = F.l, y = pred(F), G = K.lo - .7;
    const W = '#f6f6f4', M = '#55606c', ZL = '#d8a637', SK = '#3c434d', S = 5.2, c = l / 2, st = -.35, H1 = 14.6, D = '#2b3238', ob = { hl: .22, ram: '#39424a', svp: .15, sk: '#26313a' }, ok = (u, w, a, b, o = {}) => ({ u0: u - w / 2, u1: u + w / 2, y0: y + a, y1: y + b, ...ob, ...o });
    // loď za priečelím
    for (let i = 0; i < K.p.length; i++) { const E = K.F(i), m = Math.max(...[0, E.l].map(u => { const [x, z] = K.bod(E, u, 0); return (x - F.x) * F.nx + (z - F.z) * F.nz })); if (E.l < .05 || vedla(az(E), A0) < 45 && m > -3) continue; const n = Math.floor(E.l / 5.5); K.stena(E, 0, E.l, G, y + 11.8, E.l > 9 ? Array.from({ length: n }, (_, j) => ok(E.l * (j + .5) / n, 1.5, 5, 9.4, { kl: 1, pr: [3, 5] })) : [], 'om', W) }
    K.ploch(K.p, y + 11.8, 'pl', SK); K.strecha(F, 2.8, l, -hb, -1.2, y + 11.8, 5.2, { poz: false, k: SK, ov: .3, st: W, kr: W });
    // spodok priečelia
    const T = [[0, S], [l - S, l]], pn = c - 2.5, pp = c + 2.5, stE = [(S + pn) / 2, (l - S + pp) / 2];
    for (const [a, b] of T) { const m = (a + b) / 2; K.kv('om', F, a, b, G, y + H1, -S, -.3, W); K.stena(F, a, b, G, y + H1, [ok(m, 1.15, 6.4, 8.7, { pr: [2, 4], sam: [W, .26, .1], nad: 2 })], 'om', W); for (const v of [a, b - .3]) K.kv('om', F, v, v + .3, G, y + H1, -.7, -.001, W); K.oval(F, m, y + 11.1, .68, .5, 0, { ram: D, sam: M }) }
    K.stena(F, S, l - S, G, y + H1, [{ u0: c - 1.75, u1: c + 1.75, y0: y - .5, y1: y + 4.35, kl: 1, hl: .7, nic: 1, os: W, sam: [W, .32, .12] }, ok(c, 2.1, 6.3, 10, { kl: .7, pr: [4, 6], sam: [W, .26, .1] }), ...stE.map(u => ok(u, 1.05, 6.4, 8.6, { pr: [2, 4], sam: [W, .22, .1], nad: 2 }))], 'om', W, st);
    const B = K.po(F, 0, st, l); podlubie(K, K.po(F, c - 2.4, st, 4.8), 0, 4.8, y, 4.6, 3.6, [{ u0: 1.4, u1: 3.4, y0: y + .05, y1: y + 3.4, kl: .5, hl: .2, pr: [2, 1], ram: '#4a3022', dv: '#5a3a26', dvh: 2.6, sk: '#3a2a1e', svp: 0 }], { k: '#e6e6e2' }); K.oval(B, c, y + 11.1, .95, .62, 0, { ram: D, sam: M }); for (const u of stE) K.oval(B, u, y + 11.1, .62, .48, 0, { ram: D, sam: M });
    // tmavé polia, piliere, rímsy
    for (const [Q, a, b] of [[F, 0, S], [F, l - S, l], [B, S, pn], [B, pp, l - S]]) { const p = Q === F ? .72 : .42, x0 = a + p, x1 = b - p; lista(K, Q, x0, x1, y + 5.95, y + 12.1, .24, M); if (Q === F) lista(K, Q, x0, x1, y + 1, y + 4.6, .24, M); else K.kv('v', Q, x0, x1, y + 1, y + 4.6, 0, .03, M); K.kv('v', Q, x0, x1, y + 12.6, y + 13.75, 0, .03, M); K.kv('vn', Q, x0 + .28, x1 - .28, y + 12.88, y + 13.47, 0, .07, W) }
    lista(K, B, pn + .42, pp - .42, y + 5.95, y + 12.1, .24, M); for (const [x0, x1] of [[pn + .42, c - 2.1], [c + 2.1, pp - .42]]) K.kv('v', B, x0, x1, y + 1, y + 4.6, 0, .03, M); K.kv('v', B, pn + .42, pp - .42, y + 12.6, y + 13.75, 0, .03, M); K.kv('vn', B, pn + .9, pp - .9, y + 12.88, y + 13.47, 0, .07, W);
    for (const [Q, a, w] of [[F, 0, .7], [F, S - .7, .7], [F, l - S, .7], [F, l - .7, .7], [B, pn - .4, .8], [B, pp - .4, .8]]) { K.kv('v', Q, a, a + w, y + 1, y + 11.7, 0, .16, W); K.kv('v', Q, a - .06, a + w + .06, y + 11.7, y + 12.15, 0, .26, W); K.kv('v', Q, a - .06, a + w + .06, G, y + 1, 0, .24, '#9aa1a8') }
    for (const [Q, a, b] of [[F, 0, S], [F, l - S, l], [B, S, l - S]]) for (const [h, t, n] of [[4.65, .28, .22], [5.6, .26, .2], [12.15, .3, .3], [13.8, .3, .34], [14.1, .5, .62]]) K.kv('v', Q, a, b, y + h, y + h + t, 0, n, W);
    // vlnitý štít s výklenkom sv. Pavla
    const vr = t => t <= 2.5 ? 20.2 : 15.8 + 3.9 * Math.sqrt(Math.max(0, 1 - ((t - 2.5) / (c - S - 2.5)) ** 2)), r = -1.2, NF = [F.nx, 0, F.nz], NB = [-F.nx, 0, -F.nz], Y = y + H1;
    K.stena(B, pn, pp, Y, y + 20.3, [{ u0: c - .7, u1: c + .7, y0: y + 16.3, y1: y + 18.9, kl: 1, hl: .55, nic: 1, os: M, sam: [M, .2, .06] }], 'om', W); K.kv('v', B, c - .8, c + .8, y + 16.2, y + 19, -.6, -.5, '#caa24a'); K.rot(...K.bod(B, c, -.22), y + 16.3, [[.34, 0], [.3, .15], [.22, .3], [.27, 1.1], [.2, 1.5], [.1, 1.62], [.14, 1.78], [.02, 1.98]], '#eceae4', 9); K.qd('om', P(F, pn, Y, r), P(F, pp, Y, r), P(F, pp, y + 20.3, r), P(F, pn, y + 20.3, r), NB, W);
    for (const m of [-1, 1]) for (let j = 0; j < 10; j++) { const w = c - S - 2.5, a = 2.5 + w * j / 10, b = a + w / 10, e = c + m * a, f = c + m * b; for (const [n, N] of [[st, NF], [r, NB]]) K.qd('om', P(F, e, Y, n), P(F, f, Y, n), P(F, f, y + vr(b), n), P(F, e, y + vr(a), n), N, W); K.sikma('v', P(F, e, y + vr(a) + .1, st + .22), P(F, f, y + vr(b) + .1, st + .22), P(F, f, y + vr(b) + .1, r), P(F, e, y + vr(a) + .1, r), [F.ux * m, 1, F.uz * m], '#dcdcd8'); K.qd('v', P(F, e, y + vr(a) - .25, st + .2), P(F, f, y + vr(b) - .25, st + .2), P(F, f, y + vr(b) + .1, st + .2), P(F, e, y + vr(a) + .1, st + .2), NF, W); if (j < 9) K.qd('v', P(F, e, y + vr(a) - .75, st + .03), P(F, f, y + vr(b) - .75, st + .03), P(F, f, y + vr(b) - .45, st + .03), P(F, e, y + vr(a) - .45, st + .03), NF, M) }
    for (const m of [-1, 1]) { K.kv('v', B, c + m * 2.5 - .3, c + m * 2.5 + .3, Y, y + 19.9, 0, .16, W); K.oval(B, c + m * 3.75, y + 16.4, .5, .38, 0, { ram: D, sam: M }) } lista(K, B, pn + .4, pp - .4, Y + .1, y + 20, .22, M); K.oval(B, c, y + 19.55, .42, .3, 0, { ram: D, sam: M }); K.kv('v', B, pn - .3, pp + .3, y + 20.15, y + 20.45, r - st, .3, W); K.stit(B, pn - .35, pp + .35, y + 20.45, 1.5, r - st, .25, M, W, SK); K.rot(...K.bod(B, c, -.3), y + 21.9, [[.12, 0], [.08, .35], [.3, .5], [.34, .8], [.22, 1.05], [.02, 1.15]], ZL, 10);
    // veže
    T.forEach(([a, b], t) => { const m = (a + b) / 2, q = 2.38, [x, z] = K.bod(F, m, -S / 2 + .1), Y1 = 21.9; for (let i = 0; i < 4; i++) { const g = A0 + i * 90, s = g / 57.29578, E = K.fr(x + Math.sin(s) * q, z - Math.cos(s) * q, g, q * 2), L = q * 2; K.stena(E, 0, L, Y, y + Y1, [ok(q, 1.15, 17.2, 19.5, { kl: 1, pr: [1, 7], ram: '#454f58', sk: '#20262b', svp: 0, sam: [W, .2, .1] })], 'om', W); for (const v of [0, L - .55]) K.kv('v', E, v, v + .55, Y, y + 20.9, 0, .14, W, 1); lista(K, E, .62, L - .62, y + 15.2, y + 20.6, .22, M); for (const [h, w, n] of [[14.6, .5, .26], [20.85, .22, .22], [21.5, .22, .3], [21.72, .28, .5]]) K.kv('v', E, -n, L + n, y + h, y + h + w, 0, n, W); if (!i) K.obr(E, q, y + 21.25, .3, .95, .95, 'cif-kost', (g, w) => { cifernik(g, w); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#2b323855'; g.fillRect(0, 0, w, w) }, { px: 128, em: .5, cut: 1 }) }
      const E = K.fr(x, z, A0, 0); K.kv('v', E, -q, q, y + Y1, y + Y1 + .1, -q, q, W, 2); ihlan(K, E, 0, 0, [[2.95, y + 22], [2.55, y + 22.55], [2.05, y + 23.6], [1.35, y + 26], [.68, y + 28.4], [.08, y + 30.4]], SK); K.rot(x, z, y + 30.2, [[.06, 0], [.28, .25], [.3, .45], [.18, .65], [.05, .75]], ZL, 9); K.kv('v', E, -.05, .05, y + 30.9, y + 32.4, -.05, .05, ZL, 2); for (const [h, w] of [[31.4, .3], [31.8, .42]]) K.kv('v', E, -w, w, y + h, y + h + .09, -.05, .05, ZL, 2) });
  }, { r: 10 });

  // ---------- Kláštor jezuitov, č. 23: päť oblúkov, biely, červená škridla ----------
  pridaj('nam-klastor', 49.22304, 18.73879, K => {
    const i0 = celo(K, 62), E0 = K.F(i0), rov = [], U = []; for (let i = 0; i < K.p.length; i++) { const E = K.F(i), n = (E.x - E0.x) * E0.nx + (E.z - E0.z) * E0.nz; if (vedla(az(E), 62) < 25 && Math.abs(n) < 1.2) { rov.push(i); for (const [x, z] of [[E.x, E.z], K.bod(E, E.l, 0)]) U.push((x - E0.x) * E0.ux + (z - E0.z) * E0.uz) } }
    const F = K.po(E0, Math.min(...U), 0, Math.max(...U) - Math.min(...U)), l = F.l, y = pred(F), k = '#f4f4f1', b = '#e9ebec', G = K.lo - .6, e = 13, w = l / 5, O = [], A = [], V = [], W = { ...OKN, ram: '#8d9298', vet: .6 };
    for (let i = 0; i < 5; i++) { const u = w * (i + .5); A.push({ u0: u - 1.5, u1: u + 1.5, y0: y - .5, y1: y + 4.1, kl: 1, hl: .7, nic: 1, os: b, sam: [b, .18, .06, b] }); V.push({ u0: u - .7, u1: u + .7, y0: y + (i % 2 ? .05 : 1.2), y1: y + 2.8, hl: .14, pr: [2, 1], ram: '#4a3a30', svp: .3, ...(i % 2 ? { dv: '#4a3a30' } : {}) }); O.push({ ...W, u0: u - .58, u1: u + .58, y0: y + 5.95, y1: y + 7.8, sam: [b, .16, .05], nad: 1 }, { ...W, u0: u - .58, u1: u + .58, y0: y + 9.8, y1: y + 11.4, sam: [b, .12, .04] }) }
    for (let i = 0; i < K.p.length; i++) { if (rov.includes(i)) continue; const S = K.F(i), n = Math.floor(S.l / 4.4), H = []; if (S.l < .05) continue; if (S.l > 9) for (let j = 0; j < n; j++) for (const [h, q] of [[1.5, 1.6], [5.95, 1.8], [9.8, 1.6]]) H.push({ ...W, u0: S.l * (j + .5) / n - .55, u1: S.l * (j + .5) / n + .55, y0: y + h, y1: y + h + q }); K.stena(S, 0, S.l, G, y + e, H, 'om', k) }
    K.stena(F, 0, l, G, y + 5.2, A, 'om', k); podlubie(K, F, 0, l, y, 4.4, 3.4, V, { k: '#ecebe6' }); K.stena(F, 0, l, y + 5.2, y + e, O, 'om', k); for (const [h, t, n] of [[5.1, .22, .12], [9.45, .12, .08], [e - .75, .2, .12], [e - .35, .35, .4]]) K.kv('v', F, 0, l, y + h, y + h + t, 0, n, b); for (let i = 0; i <= 5; i++) K.kv('v', F, Math.max(0, w * i - .42), Math.min(l, w * i + .42), y + 5.3, y + e - .7, 0, .1, b, 1);
    const [x, z] = K.bod(F, l / 2, .08); K.rot(x, z, y + 8.45, [[.02, 0], [.42, .35], [.42, .5], [.02, .85]], '#6a655c', 12, 'vn');
    K.ploch(K.p, y + e - .02, 'pl', '#8a4a3a'); const T = { poz: true, hb: .45, ov: .4, k: '#ab4a31' }; K.strecha(F, 0, l, -13, 0, y + e, 3.9, T); K.strecha(F, 0, l, -27.5, -14, y + e, 3.9, T);
  }, { r: 8 });
  // dvorové krídlo kláštora
  pridaj('nam-klastor-dvor', 49.22303, 18.7382, K => { const y = K.y + .1; K.obv(y, { k: '#efeeea', soc: [.6, '#a9a8a4'], pod: Array.from({ length: 3 }, () => ({ v: 4.1, roz: 4, ok: { ...OKN, ram: '#8d9298', w: 1.1, h: 1.6, s: 1.2 } })) }); K.rims(K.p, y + 12.3, '#e9ebec', .8); K.mans(K.p, y + 12.3, [[2.9, 2.6]], 'sk', '#a4482f') }, { r: 5 });

  // ================= ŠTART V ŽILINE: Mostná ulica (I/60), podľa fotiek z ulice 2024 a 2025 =================
  const { volne, stromy, zvodidla } = STAV, GR = 3.6;
  // okno paneláka: biely rám a úzke tabule v jednej rovine – málo trojuholníkov, vyzerá dobre aj z diaľky
  const pokno = (K, F, u, y, w, h, o = {}) => {
    const N = [F.nx, 0, F.nz], n = o.n || 0, c = o.c || 3, s = .11, q = K.q(), l = q < .34 ? 'gz' : 'gl', t = (w - s * (c + 1)) / c; K.qd('v', P(F, u, y, n + .03), P(F, u + w, y, n + .03), P(F, u + w, y + h, n + .03), P(F, u, y + h, n + .03), N, o.ram || '#eceae4');
    for (let i = 0; i < c; i++) { const a = u + s + i * (t + s), z = K.q() < .3 ? y + h - s - (h - 2 * s) * (.3 + K.q() * .5) : 0; K.qd(l, P(F, a, y + s, n + .05), P(F, a + t, y + s, n + .05), P(F, a + t, y + h - s, n + .05), P(F, a, y + h - s, n + .05), N, '#33424c'); if (z) K.qd('vn', P(F, a, z, n + .06), P(F, a + t, z, n + .06), P(F, a + t, y + h - s, n + .06), P(F, a, y + h - s, n + .06), N, '#d3d2cc') }
    K.kv('vn', F, u - .05, u + w + .05, y - .07, y, n, n + .1, '#c9ccce')
  };
  /* PANELÁK na viac použití. o: n počet poschodí, v výška poschodia, z výška prízemia, k farba, kd farba spodných „dn" poschodí, ks sokel,
     steny: [{ az, tol, t: 'okna' | 'lodzie' | 'stit', w, h, s, c, kde }] – steny, ktoré v zozname nie sú, ostanú hladké (zozadu ich z cesty nevidno) */
  const panelak = (K, o) => {
    const y = K.y, v = o.v || 2.8, z = o.z || 2.6, Y = y + z + o.n * v, ka = o.ka || '#d5d2ca', dn = y + z + (o.dn || 0) * v;
    for (let i = 0; i < K.p.length; i++) {
      const F = K.F(i), l = F.l, N = [F.nx, 0, F.nz]; if (l < .05) continue; const S = o.steny.find(s => vedla(az(F), s.az) < (s.tol || 25)), pl = (u0, u1, a, b, k, n = 0) => K.qd('om', P(F, u0, a, n), P(F, u1, a, n), P(F, u1, b, n), P(F, u0, b, n), N, k);
      pl(0, l, K.lo - .6, y + z, o.ks || '#b3b1ab'); const m = Math.round(l / GR), g = l / Math.max(1, m);
      if (S && S.t === 'lodzie' && m) {
        const D = 1.25, bi = o.kb || '#e7e4de', pa = o.kp || '#cfcbc5';
        for (let f = 0; f < o.n; f++) { const a = y + z + f * v; K.qd('v', P(F, 0, a + v, -D), P(F, l, a + v, -D), P(F, l, a + v, 0), P(F, 0, a + v, 0), [0, -1, 0], '#c3c0ba'); K.qd('om', P(F, 0, a, -D), P(F, l, a, -D), P(F, l, a + v, -D), P(F, 0, a + v, -D), N, bi); K.qd('v', P(F, 0, a, -D), P(F, l, a, -D), P(F, l, a, 0), P(F, 0, a, 0), [0, 1, 0], '#a9a7a2');
          for (let b = 0; b < m; b++) { const u = b * g, q = K.q(); pokno(K, F, u + .35, a + .75, 1.25, 1.55, { n: -D, c: 2 }); pokno(K, F, u + 1.95, a + .08, .85, 2.25, { n: -D, c: 1 }); K.qd('om', P(F, u + .07, a - .08, .05), P(F, u + g - .07, a - .08, .05), P(F, u + g - .07, a + 1.08, .05), P(F, u + .07, a + 1.08, .05), N, pa); K.qd('v', P(F, u + .07, a + 1.08, -.06), P(F, u + g - .07, a + 1.08, -.06), P(F, u + g - .07, a + 1.08, .05), P(F, u + .07, a + 1.08, .05), [0, 1, 0], '#e9e7e2'); K.qd('v', P(F, u + .07, a, -.06), P(F, u + g - .07, a, -.06), P(F, u + g - .07, a + 1.08, -.06), P(F, u + .07, a + 1.08, -.06), [-F.nx, 0, -F.nz], pa);
            if (q < .62) { const c = 4, w = (g - .14) / c; if (q < .5) K.qd(q < .14 ? 'gz' : 'gl', P(F, u + .07, a + 1.08, -.02), P(F, u + g - .07, a + 1.08, -.02), P(F, u + g - .07, a + v - .14, -.02), P(F, u + .07, a + v - .14, -.02), N, '#56666e'); for (let j = 0; j <= c; j++) K.kv(j % c ? 'vn' : 'v', F, u + .07 + w * j - .03, u + .07 + w * j + .03, a + 1.08, a + v - .1, -.03, .02, '#eeece7', 1); K.kv('v', F, u + .07, u + g - .07, a + v - .2, a + v - .1, -.03, .02, '#eeece7') } }
        } for (let b = 0; b <= m; b++) { const u = Math.min(l - .1, Math.max(.1, b * g)); K.kv('om', F, u - .1, u + .1, y + z - .1, Y, -D, .03, o.kd2 || '#dcd9d3', 1) } K.kv('v', F, 0, l, y + z - .3, y + z - .08, -.1, .07, pa)
      } else {
        if (o.dn) pl(0, l, y + z, dn, o.kd || o.k); pl(0, l, dn, Y, o.k);
        if (S && S.t === 'okna' && l > 3) for (let f = 0; f < o.n; f++) for (let b = 0; b < Math.max(1, m); b++) { const w = S.w || 2.15; pokno(K, F, (b + .5) * g - w / 2, y + z + f * v + (S.s ?? .85), w, S.h || 1.5, { c: S.c || 3 }) }
        if (S && S.t === 'stit') for (let f = 0; f < o.n; f++) for (const u of S.kde || []) pokno(K, F, u - .45, y + z + f * v + .95, .9, 1.2, { c: 1, ram: '#8d8f90' })
        // škáry medzi panelmi
        if (S && S.t !== 'stit') for (let f = 1; f < o.n; f++) K.kv('vn', F, 0, l, y + z + f * v - .02, y + z + f * v + .02, 0, .012, o.kr || '#a7a49d')
      }
    }
    K.atika(K.p, Y, .55, o.kh || ka); K.ploch(K.p, Y + .02, 'pl', '#6c6d6e');
    // strojovne výťahov a stožiar s anténami
    for (const [dx, dz, w, d, h] of o.str || []) { const F = K.fr(K.cx + dx, K.cz + dz, 268, w); K.kv('om', F, 0, w, Y, Y + h, -d / 2, d / 2, ka, 2); K.kv('v', F, -.15, w + .15, Y + h, Y + h + .15, -d / 2 - .15, d / 2 + .15, '#8a8c8e', 2) }
    for (const [dx, dz, h] of o.ant || []) { const x = K.cx + dx, q = K.cz + dz; K.tyc([x, Y, q], [x, Y + h, q], .06, '#8b9094'); for (const t of [.62, .8, .95]) K.kv('v', K.fr(x, q, 250 + t * 90, .3), 0, .3, Y + h * t - .7, Y + h * t + .5, .08, .22, '#e4e6e7', 2) }
  };
  // sever: sivý blok s oknami; stred: žltý; juh: svetlosivý s lodžiami (jeden dom so žltým)
  pridaj('mos-sivy', 49.22113, 18.73184, K => panelak(K, { n: 9, v: 2.75, z: 2.1, k: '#b4b5af', ks: '#9c9d98', ka: '#c2c3be', kr: '#8f908b', steny: [{ az: 268, t: 'okna' }], str: [[3, -9, 4, 5, 2.4], [3, 9, 4, 5, 2.4]], ant: [[-1, -10, 3.4]] }), { r: 6 });
  pridaj('mos-zlty', 49.22081, 18.73180, K => panelak(K, { n: 10, z: 3, k: '#f0ae5a', kd: '#ec9a38', dn: 4, ks: '#d9973a', ka: '#e9e2d0', kr: '#d99a3c', steny: [{ az: 267, t: 'okna' }, { az: 357, t: 'stit', kde: [5.4, 8.6] }], str: [[2, 0, 4.4, 5, 2.6]], ant: [[-3, -8, 4.2], [-2.4, -3, 3]] }), { r: 6 });
  pridaj('mos-lodzie', 49.22050, 18.73183, K => panelak(K, { n: 10, z: 2.9, k: '#d9d6d0', ks: '#b9b6b0', ka: '#dedbd5', steny: [{ az: 267, t: 'lodzie' }], str: [[2, 2, 4.4, 5, 2.6]], ant: [[-2, 4, 5.5]] }), { r: 6 });

  // ---------- dvojdom nad svahom: ružovobéžová omietka, hnedé okná, na štíte modrá tabuľa ----------
  const svah = (id, la, lo, o) => pridaj(id, la, lo, K => {
    const i0 = celo(K, 180), F = K.F(i0), y = K.hi + .15, e = o.e, OK = { ...OKN, pr: [2, 1], ram: '#4a352b', w: 1.5, h: 1.35, s: 1 }, st = Math.max(...K.p.map((q, i) => { const E = K.F(i), n = (F.x - E.x) * F.nx + (F.z - E.z) * F.nz; return n }));
    for (let i = 0; i < K.p.length; i++) { const E = K.F(i), a = az(E), J = vedla(a, 180) < 30, Z = vedla(a, 270) < 30 && o.stit && E.l > 5; if (E.l < .05) continue; K.stena(E, 0, E.l, K.lo - .5, y + e, J ? [.25, .75].flatMap(t => [0, 1].map(f => ({ ...OK, u0: E.l * t - .75, u1: E.l * t + .75, y0: y + f * 2.7 + .9, y1: y + f * 2.7 + 2.2 }))) : Z ? [0, 1].map(f => ({ ...OK, pr: [1, 1], u0: E.l * .68 - .45, u1: E.l * .68 + .45, y0: y + f * 2.7 + .7, y1: y + f * 2.7 + 2.2 })) : [], 'om', o.k)
      if (Z) { const T0 = y + e - 2.3; K.kv('v', E, E.l * .3 - 1.25, E.l * .3 + 1.25, T0, T0 + 2.2, .03, .12, '#23408c'); K.pis(E, E.l * .3, T0 + .75, .14, .62, 'avis', { k: '#f0d9a0', it: 1 }); K.tyc(P(E, E.l * .3 - 1.8, T0 - .5, .05), P(E, E.l * .3 - 1.8, T0 - .5, .9), .03, '#4a4a4a', 'vn') } }
    K.strecha(F, 0, F.l, -st, 0, y + e, o.g, { poz: true, k: o.str || '#6b4233', ov: .7, st: o.k, kr: '#5a4034', os: .5 })
  }, { r: 4 });
  svah('mos-dvojdom-z', 49.22175, 18.73133, { e: 5.5, g: 2.7, k: '#dcc5b1', stit: 1 }); svah('mos-dvojdom-v', 49.22174, 18.73145, { e: 5.5, g: 2.7, k: '#dcc5b1' });
  svah('mos-dom-28434', 49.22175, 18.73162, { e: 5.6, g: 2.8, k: '#e3dccb', str: '#7a4a38' }); svah('mos-dom-28411', 49.22149, 18.73173, { e: 5.7, g: 2.9, k: '#e0cdb4', str: '#7d4634' });

  // ---------- západ: tmavá predajňa krbov s obrázkom ohňa ----------
  const ohen = (g, W, H) => { g.fillStyle = '#17120f'; g.fillRect(0, 0, W, H); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 260; i++) { const x = r() * W, h = H * (.25 + r() * .75) * (.55 + .45 * Math.sin(x / W * 9 + 1)), w = 10 + r() * 46, y = H - h * r(), q = g.createRadialGradient(x, y, 1, x, y, w); q.addColorStop(0, `rgba(${200 + r() * 55 | 0},${70 + r() * 80 | 0},20,.24)`); q.addColorStop(1, 'rgba(120,20,0,0)'); g.fillStyle = q; g.save(); g.translate(x, y); g.scale(1, 2.2); g.translate(-x, -y); g.fillRect(x - w, y - w, w * 2, w * 2); g.restore() } g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(10,8,8,.45)'; g.fillRect(0, 0, W, H * .12) };
  pridaj('mos-krby', 49.22105, 18.73055, K => {
    const i0 = celo(K, 80), F = K.F(i0), l = F.l, y = K.y, k = '#26282c', e = 7.3; let d = 0; for (const q of K.p) d = Math.max(d, -((q[0] - F.x) * F.nx + (q[1] - F.z) * F.nz));
    for (let i = 0; i < K.p.length; i++) { const E = K.F(i), S = vedla(az(E), 350) < 30; K.stena(E, 0, E.l, K.lo - .5, y + e, S ? [.3, .5, .7].map(t => ({ hl: .1, pr: [1, 1], ram: '#15171a', svp: .2, u0: E.l * t - .6, u1: E.l * t + .6, y0: y + 4.6, y1: y + 5.9 })) : [], 'pl', k); if (S) { for (const [u, w] of [[E.l * .56, 1], [E.l * .44, .9]]) K.kv('v', E, u - w / 2, u + w / 2, y + 6.5, y + 7.6, .02, .1, '#dfe6e8'); K.pis(E, E.l * .56, y + 7.05, .12, .5, 'HT', { k: '#2c3a42' }) } }
    K.strecha(F, 0, l, -d, 0, y + e, 1.3, { poz: true, l: 'pl', sl: 'pl', k: '#3a3d42', st: k, kr: '#1c1e21', ov: .12, os: .1 });
    // svetlá obrázková plocha na južnej časti priečelia (u = 0 je vpravo od diváka)
    K.obr(F, l * .72, y + 3.6, .06, l * .5, 4.6, 'mos-ohen', ohen, { px: 768, em: .35 }); K.kv('v', F, l * .47, l * .97, y + .15, y + 1.2, .04, .1, '#b3261e'); K.pis(F, l * .72, y + .7, .12, .55, 'SHOWROOM KRBOV', { k: '#f6f1ea' });
    for (const t of [.25, .5, .8]) { const [x, z] = K.bod(F, l * t, -d * .5); K.rot(x, z, y + e + 1, [[.16, 0], [.16, 1.2], [.26, 1.25], [.26, 1.5]], '#a9adb0', 8) }
  }, { r: 6 });

  // ---------- západ: bielosivý dom s garážou, pásom reklám a veľkou tabuľou na streche ----------
  pridaj('mos-biely', 49.22141, 18.73053, K => {
    const i0 = celo(K, 80), F = K.F(i0), l = F.l, y = K.y, e = 6.1, k = '#d3d4d1'; let d = 0; for (const q of K.p) d = Math.max(d, -((q[0] - F.x) * F.nx + (q[1] - F.z) * F.nz));
    const A = { hl: .12, pr: [2, 1], ram: '#f2f2ee', svp: .3 }; for (let i = 0; i < K.p.length; i++) { const E = K.F(i); if (E.l < .05) continue; K.stena(E, 0, E.l, K.lo - .5, y + e, i === i0 ? [.3, .68].map(t => ({ ...A, u0: l * t - .85, u1: l * t + .85, y0: y + 4.35, y1: y + 5.35 })) : [], 'om', k) }
    K.kv('v', F, l * .1, l * .46, y, y + 2.75, .01, .08, '#ecebe7'); for (let j = 1; j < 5; j++) K.kv('vn', F, l * .1, l * .46, y + j * .55 - .015, y + j * .55 + .015, .08, .095, '#b9bab8'); for (let j = 0; j < 4; j++) K.qd('gl', P(F, l * (.13 + j * .08), y + 2, .1), P(F, l * (.185 + j * .08), y + 2, .1), P(F, l * (.185 + j * .08), y + 2.35, .1), P(F, l * (.13 + j * .08), y + 2.35, .1), [F.nx, 0, F.nz], '#33424c');
    K.kv('v', F, l * .1, l * .93, y + 2.95, y + 4.1, .02, .1, '#1d2a38'); K.kv('v', F, l * .68, l * .93, y + 2.95, y + 4.1, .1, .12, '#a81f27'); K.kv('v', F, l * .4, l * .55, y + 3.1, y + 3.95, .1, .12, '#1f8fa3');
    K.strecha(F, 0, l, -d, 0, y + e, 2.1, { poz: true, k: '#3b3a3a', ov: .75, os: .7, st: k, kr: '#4a4644' });
    const u = l * .27, Y = y + e + 1.5; for (const s of [-2, 2]) K.tyc(P(F, u + s, Y - 1, -1.6), P(F, u + s, Y + 2.6, -1.6), .07, '#6d7276'); K.kv('v', F, u - 2.7, u + 2.7, Y, Y + 2.8, -1.55, -1.4, '#a9b0b5', 2); K.kv('vn', F, u - 2.6, u + 2.6, Y + .1, Y + 2.7, -1.4, -1.38, '#8f989e')
  }, { r: 5 });

  // ---------- ploty pri koľaji: tmavé s obrázkami pri predajni, ďalej betón s farebnými kresbami ----------
  volne('mos-plot', 49.22141, 18.73066, K => {
    const L = [[9500.6, 1497.5], [9503.4, 1507], [9506.6, 1519], [9509, 1530]], M = ['#c9ccd0', '#b9b4a8', '#d3d0c6'], R = SV.rng(77);
    for (let i = 0; i < L.length - 1; i++) { const [a, b] = [L[i], L[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), F = { x: b[0], z: b[1], ux: (a[0] - b[0]) / l, uz: (a[1] - b[1]) / l, nx: 0, nz: 0, l }; F.nx = F.uz * -1; F.nz = F.ux; if (F.nx < 0) { F.nx *= -1; F.nz *= -1 } const n = Math.round(l / 2.4), y = Math.min(SV.hAt(...a), SV.hAt(...b)), tm = i > 1;
      for (let j = 0; j < n; j++) { const u0 = l * j / n, u1 = l * (j + 1) / n; K.kv(tm ? 'v' : 'ka', F, u0 + .02, u1 - .02, y - .4, y + 1.75, -.06, .06, tm ? '#23262a' : M[j % 3], 2); for (let q = 0; q < (tm ? 1 : 3); q++) { const w = tm ? 1.3 : .5 + R() * .8, c = tm ? '#8b8f92' : ['#e8e6ee', '#3b4a7a', '#7a4fa0', '#2c2c30', '#49a0a8'][R() * 5 | 0], a0 = u0 + .15 + R() * Math.max(.1, u1 - u0 - w - .3), h = y + .35 + R() * .6; K.kv('vn', F, a0, Math.min(u1 - .1, a0 + w), h, h + (tm ? .45 : .3 + R() * .5), .06, .075 + q * .01, c, 1) } } K.tuhyF(F, 0, l, -.1, .1, y + 1.8) }
  });

  // ---------- vysoké hrdzavé stožiare so štyrmi svetlometmi, po 42 m na oboch stranách ----------
  const STZ = [[9505, 1484, 80], [9512, 1525, 80], [9520.5, 1567, 80], [9530.3, 1609, 85], [9532.6, 1651, 85], [9535.6, 1693, 88], [9535.4, 1735, 88], [9554.5, 1469, 255], [9562.6, 1511, 255], [9571.4, 1553, 258], [9576.4, 1595, 263], [9580, 1637, 266], [9582.4, 1679, 266], [9586, 1721, 262]];
  STZ.forEach(([x, z, a], i) => { const la = 49.235 - z / 111200, lo = 18.6 + x / 72803; volne('mos-stoziar-' + i, la, lo, K => { const y = K.y, H = 14.5, k = '#45302a'; K.rot(x, z, y - .3, [[.23, 0], [.22, 1.4], [.2, 1.45], [.19, H * .5], [.15, H * .52], [.11, H]], k, 8); for (const h of [2.6, 5.4]) K.rot(x, z, y + h, [[.215, 0], [.235, .03], [.235, .1], [.215, .13]], '#3f2a21', 8, 'vn'); K.kv('vn', K.fr(x, z, a, .3), 0, .3, y + .7, y + 1.7, .18, .24, '#8a8f92');
    K.rot(x, z, y + H - .35, [[.12, 0], [.34, .15], [.34, .3], [.1, .4]], '#33302e', 8); for (let j = 0; j < 4; j++) { const F = K.fr(x, z, a + 45 + j * 90, .62); K.kv('v', F, 0, .62, y + H - .2, y + H + .1, .3, .85, '#2f2d2c', 2); K.qd('ne', P(F, .06, y + H - .22, .36), P(F, .56, y + H - .22, .36), P(F, .56, y + H - .22, .8), P(F, .06, y + H - .22, .8), [0, -1, 0], '#fff0cf') } K.tuhyF(K.fr(x, z, 0, .5), 0, .5, -.25, .25, y + 14) }) });

  // ---------- zvodidlo medzi cestou a koľajou (body v decimetroch) ----------
  zvodidla.push([0, 95085, 14507, 95142, 14751, 95202, 14990, 95247, 15196, 95292, 15403, 95340, 15666, 95364, 15797, 95384, 15927, 95396, 16039, 95405, 16153, 95426, 16378, 95453, 16708, 95483, 17038, 95510, 17370]);

  // ---------- svah na východnej strane: husté kríky (vlastné kríky hry, v Ultre z listov), medzi nimi stromy; nič nestojí na ceste ani na chodníku ----------
  { const R = SV.rng(4911), K0 = [[9549, 1440], [9556, 1470], [9563, 1500], [9567, 1520], [9573.5, 1553], [9577, 1590], [9581, 1640], [9584, 1690], [9587, 1725]], bod = t => { let i = 0; while (i < K0.length - 2 && K0[i + 1][1] < t) i++; const [a, b] = [K0[i], K0[i + 1]], q = (t - a[1]) / (b[1] - a[1]); return a[0] + (b[0] - a[0]) * q };
    for (let z = 1450; z < 1724; z += 2.3) for (let r = 0; r < 3; r++) if (R() < .78) stromy.push([bod(z) + .6 + r * 2.9 + R() * 1.8, z + R() * 1.8, 2, .34 + R() * .26]); // 2 = krík: malý listnatý stromček zapustený do zeme
    for (let z = 1478; z < 1726; z += 8.5) { const x = bod(z) + 4.5 + R() * 4.5; stromy.push([x, z + R() * 4, R() < .22 ? 1 : 0]) } }

  // ================= RONDEL: domy na západ a juhozápad od mosta, podľa fotiek z mosta (Mapillary, 7. 4. 2024) =================
  // podrobné sú len steny, ktoré vidno z mosta a z I/60; zadné ostávajú hladké. u = 0 je pravý kraj steny pri pohľade zvonka
  const zpSt = (K, F, a, b, k, u0 = 0, u1 = F.l, n = 0, l = 'om') => K.qd(l, P(F, u0, a, n), P(F, u1, a, n), P(F, u1, b, n), P(F, u0, b, n), [F.nx, 0, F.nz], k);
  // pásové okno: diely asi po 6 m, aby v noci nesvietilo celé poschodie naraz
  const zpPas = (K, F, u0, u1, y, h, o = {}) => { const m = Math.max(1, Math.round((u1 - u0) / 6)), w = (u1 - u0) / m; for (let i = 0; i < m; i++) pokno(K, F, u0 + i * w, y, w, h, { ram: '#6b6e73', c: Math.max(2, Math.round(w / 1.5)), ...o }) };
  // rad rovnakých okien so stredmi rozloženými po stene
  const zpRad = (K, F, u0, u1, m, y, w, h, o) => { for (let i = 0; i < m; i++) pokno(K, F, u0 + (i + .5) * (u1 - u0) / m - w / 2, y, w, h, o) };
  // oblúková plechová strecha nad pásom hĺbky D za stenou F, s bielym čelom na koncoch (kon: ktoré konce vidno)
  const zpObluk = (K, F, u0, u1, D, y, h, k, kc, kon = [1, 1], ov = .7) => {
    const S = 10, a = u0 - (kon[0] ? ov : 0), b = u1 + (kon[1] ? ov : 0), B = Array.from({ length: S + 1 }, (_, i) => { const s = i / S; return [ov - s * (D + 2 * ov), y + h * 4 * s * (1 - s)] });
    for (let i = 0; i < S; i++) { const [n0, y0] = B[i], [n1, y1] = B[i + 1]; K.sikma('pl', P(F, a, y0, n0), P(F, b, y0, n0), P(F, b, y1, n1), P(F, a, y1, n1), [F.nx * (n0 + n1 + D) * .1, 1, F.nz * (n0 + n1 + D) * .1], k);
      for (const [e, u, uo, z] of [[0, u0, a, -1], [1, u1, b, 1]]) if (kon[e]) { const N = [F.ux * z, 0, F.uz * z], c0 = Math.max(-D, Math.min(0, n0)), c1 = Math.max(-D, Math.min(0, n1)); K.qd('om', P(F, u, y - .05, c0), P(F, u, y - .05, c1), P(F, u, y1, c1), P(F, u, y0, c0), N, kc); K.qd('v', P(F, uo, y0 - .32, n0), P(F, uo, y1 - .32, n1), P(F, uo, y1, n1), P(F, uo, y0, n0), N, '#565c61') } }
    K.qd('v', P(F, a, y - .32, ov), P(F, b, y - .32, ov), P(F, b, y, ov), P(F, a, y, ov), [F.nx, 0, F.nz], '#565c61'); K.qd('v', P(F, a, y - .3, 0), P(F, b, y - .3, 0), P(F, b, y - .3, ov), P(F, a, y - .3, ov), [0, -1, 0], '#8b9095')
  };
  // priehradový stožiar na streche
  const zpStoz = (K, x, z, y, h, s = .75) => { const R = [[-1, -1], [1, -1], [1, 1], [-1, 1]], b = (i, t) => { const r = s * (1 - t * .7), q = R[i % 4]; return [x + q[0] * r, y + h * t, z + q[1] * r] }; for (let i = 0; i < 4; i++) { K.tyc(b(i, 0), b(i, 1), .05, '#5b5e63'); for (let j = 0; j < 5; j++) K.tyc(b(i + j % 2, j / 5), b(i + 1 - j % 2, (j + 1) / 5), .03, '#6d6f74', 'vn') } K.tyc([x, y + h, z], [x, y + h + 2, z], .04, '#5b5e63'); for (const t of [.55, .78]) for (const a of [80, 200, 320]) K.kv('v', K.fr(x, z, a, .3), 0, .3, y + h * t, y + h * t + 1.3, .5, .65, '#e2e3e4', 2) };

  /* dve kancelárske veže: čelá svetlé s úzkym pásom okien, dlhá stena má pri južnom rohu plný sivý pruh a ďalej pásové okná,
     hore otvorený rám strechy. od = od ktorého poschodia dlhú stenu vidno (nižšie ju kryje spojovací dom) */
  const zpVeza = (id, x, z, o) => pridaj(id, 49.235 - z / 111200, 18.6 + x / 72803, K => {
    const y = K.y + .1, v = 3.16, n = 10, z0 = 1.5, Y = y + z0 + n * v, V = Y + 2.4;
    for (let i = 0; i < K.p.length; i++) {
      const F = K.F(i), a = az(F), l = F.l; if (l < .05) continue;
      const V1 = vedla(a, 78) < 30, C = vedla(a, 168) < 30 || vedla(a, 348) < 30, k = C ? '#b4aea6' : V1 ? '#8f9196' : '#9b9c9e';
      zpSt(K, F, K.lo - .6, Y, k); if (!C && !V1) { zpSt(K, F, Y, V, k); continue }
      // pri vysokej východnej stene je u = l južný roh (vľavo pre pohľad z mosta)
      if (C) { zpSt(K, F, Y, V, k); for (let f = 0; f < n; f++) { zpPas(K, F, l * .2, l * .72, y + z0 + f * v + .95, 1.45, { c: 4 }); K.kv('vn', F, 0, l, y + z0 + f * v - .05, y + z0 + f * v + .05, 0, .03, '#96918a') } }
      else {
        const p = 6.2; zpSt(K, F, y, V, '#65676d', l - p, l, .06); K.qd('om', P(F, l - p, y, 0), P(F, l - p, y, .06), P(F, l - p, V, .06), P(F, l - p, V, 0), [-F.ux, 0, -F.uz], '#65676d');
        for (let f = o.od; f < n; f++) { zpPas(K, F, .5, l - p - .3, y + z0 + f * v + .95, 1.65); K.kv('v', F, 0, l - p, y + z0 + f * v + .72, y + z0 + f * v + .92, 0, .14, '#a5a7ab') }
        // rám strechy: nosník a stĺpiky, cez ktoré vidno oblohu
        K.kv('v', F, 0, l - p, V - .55, V, -.35, .06, '#6d6f75', 2); for (let j = 0; j < 5; j++) { const u = .25 + j * (l - p - .5) / 5; K.kv('v', F, u - .2, u + .2, Y, V - .5, -.3, .05, '#74767b', 3) } K.kv('v', F, 0, l - p, Y, Y + .5, -.2, .05, '#7d7f84', 2);
        if (o.tab) { const u = l - p + .35, T = V - 21; zpSt(K, F, T, T + 5.8, '#3d8fc4', u, l - .35, .12, 'v'); zpSt(K, F, T, T + 1.3, '#dfe6ea', u, l - .35, .14, 'v'); const N = [F.nx, 0, F.nz], b = (a, c) => P(F, u + a, T + c, .15); K.tri('v', b(1, 3.2), b(3.3, 4.1), b(2.6, 2.6), N, '#1d2228'); K.tri('v', b(2.4, 2.5), b(4.6, 3.5), b(3, 3.7), N, '#1d2228') }
      }
    }
    K.ploch(K.p, Y + .02, 'pl', '#64666a');
    // strojovňa pri južnom čele a stožiar
    const J = K.F(celo(K, 168)); K.kv('om', J, .4, J.l - .4, Y, V + .3, -6.2, -.02, '#85868a', 2); if (o.st) { const [x, z] = K.bod(J, J.l / 2, -3.2); zpStoz(K, x, z, V + .3, o.st) }
  }, { r: 6 });
  zpVeza('ron-veza-v', 9378, 1722, { od: 0, tab: 1, st: 7.5 });
  zpVeza('ron-veza-z', 9341, 1730, { od: 7 });
  // spojovací dom medzi vežami: pásové okná na juh
  pridaj('ron-spoj', 49.21950, 18.72855, K => {
    const y = K.y + .1, v = 3.3, n = 7;
    for (let i = 0; i < K.p.length; i++) { const F = K.F(i); if (F.l < .05) continue; zpSt(K, F, K.lo - .6, y + 24.2, '#8f9196'); if (vedla(az(F), 168) < 30) for (let f = 0; f < n; f++) { zpPas(K, F, .5, F.l - .5, y + 1.1 + f * v, 1.7); K.kv('v', F, 0, F.l, y + .85 + f * v, y + 1.05 + f * v, 0, .14, '#a5a7ab') } }
    K.ploch(K.p, y + 23.7, 'pl', '#64666a')
  }, { r: 6 });

  /* biely dom s oblúkovou strechou pri moste a jeho západné krídlo: modré linky, žltý výstupok nad sivým vchodom */
  const zpB = '#eceae6', zpLin = (K, F, y, u0 = 0, u1 = F.l) => { for (let j = 0; j < 5; j++) K.kv(j % 2 ? 'vn' : 'v', F, u0, u1, y + j * .56, y + j * .56 + .13, 0, .025, '#4d62a8', 1) }, zpO = { ram: '#dfe2e4' };
  pridaj('ron-biely', 49.21968, 18.72994, K => {
    const y = K.y + .1, E = y + 13.6, G = '#777b80';
    for (let i = 0; i < K.p.length; i++) {
      const F = K.F(i), a = az(F), l = F.l; if (l < .05) continue; const mx = F.x + F.ux * l / 2, mz = F.z + F.uz * l / 2, niz = mx < 9448 && mz > 1711.6;
      zpSt(K, F, K.lo - .6, niz ? y + 8 : E, niz ? G : zpB); if (niz) { if (vedla(a, 174) < 30 && l > 5) zpPas(K, F, .5, l - .5, y + .3, 2.6, { ram: '#4b4f54' }); if (vedla(a, 90) < 30 && l > 3) zpPas(K, F, .6, l - .6, y + 4.4, 1.6, { ram: '#4b4f54' }); continue }
      const J = vedla(a, 174) < 25 && l > 30, S = vedla(a, 354) < 25 && l > 8, V = vedla(a, 95) < 25 && l > 10;
      if (J || S) { const m = Math.round(l / 4.3); for (const h of [1.45, 5]) zpRad(K, F, 0, l, m, y + h, 2.1, 1.35, { ...zpO, c: 3 }); zpRad(K, F, 0, l, Math.round(l / 1.9), y + 8.45, .8, 1.35, { ...zpO, c: 1 }); zpRad(K, F, 0, l, m, y + 11, 1.9, 1.35, { ...zpO, c: 2 }) }
      if (V) { pokno(K, F, l * .5 - .7, y + 10.6, 1.4, 2.6, { ...zpO, c: 1 }); pokno(K, F, l * .5 - .5, y + 8.45, 1, 1.35, { ...zpO, c: 1 }); for (const h of [1.45, 5]) { pokno(K, F, l * .22, y + h, 1.9, 1.35, { ...zpO, c: 2 }); pokno(K, F, l * .62, y + h, 1.5, 1.35, { ...zpO, c: 2 }) } }
      if (J || V || S) zpLin(K, F, y + 7.55)
    }
    const F = K.F(K.p.findIndex((_, i) => { const f = K.F(i); return f.l > 30 && vedla(az(f), 174) < 25 })), W = F.l, ZL = '#e3c02e';
    zpSt(K, F, y + 7, E, '#5a5e64', W, W + 20.8); zpObluk(K, F, 0, W + 20.8, 12.3, E, 2.4, '#6f767b', zpB); K.ploch(K.p, y + 8.02, 'pl', '#6a6d70');
    // žltý výstupok s oknami a šikmou nohou na východnom konci
    K.kv('om', F, W + .2, W + 16.6, y + 8.1, y + 15.3, -2.5, 4.6, ZL, 2); K.qd('pl', P(F, W + .2, y + 15.32, -2.5), P(F, W + 16.6, y + 15.32, -2.5), P(F, W + 16.6, y + 15.32, 4.6), P(F, W + .2, y + 15.32, 4.6), [0, 1, 0], '#c9ab2c'); K.kv('om', F, W + .2, W + .9, K.lo - .3, y + 8.1, 3.4, 4.6, ZL, 3);
    zpRad(K, F, W + 1.2, W + 15.8, 5, y + 10, 1.5, 1.5, { n: 4.6, c: 2, ram: '#f0e6b8' })
  }, { r: 6 });
  pridaj('ron-biely-z', 49.21964, 18.72934, K => {
    const y = K.y + .1, E = y + 11.9; let J = null;
    for (let i = 0; i < K.p.length; i++) { const F = K.F(i), l = F.l; if (l < .05) continue; zpSt(K, F, K.lo - .6, E, zpB); if (vedla(az(F), 174) < 25 && l > 15) { J = F; zpSt(K, F, y, y + 3.1, '#2f6fa8', 0, l, .03); zpPas(K, F, .6, l - .6, y + .5, 2.1, { ram: '#cfd8de' }); zpPas(K, F, .6, l - .6, y + 4, 1.4, zpO); zpRad(K, F, 0, l, 10, y + 6.9, 1.5, 1.35, { ...zpO, c: 2 }); zpRad(K, F, 0, l, 6, y + 9.6, 1.9, 1.35, { ...zpO, c: 2 }); K.kv('v', F, 0, l, y + 3.1, y + 3.4, 0, .06, '#4d62a8'); K.kv('v', F, 0, l, y + 8.6, y + 8.75, 0, .03, '#4d62a8'); K.kv('v', F, 0, l, y + 9.05, y + 9.2, 0, .03, '#4d62a8') } }
    if (J) zpObluk(K, J, 0, J.l, 12.2, E, 2.2, '#6f767b', zpB, [0, 1])
  }, { r: 6 });

  /* modrý dom s reklamnou tabuľou na streche, pred autom pri zjazde z mosta: vľavo svetlé panely, vpravo tmavomodré sklo */
  pridaj('ron-modry', 49.21843, 18.72967, K => {
    const y = K.y + .1, Y = y + 14.8;
    for (let i = 0; i < K.p.length; i++) {
      const F = K.F(i), a = az(F), l = F.l, S = vedla(a, 33) < 30, V = vedla(a, 121) < 30; if (l < .05) continue; zpSt(K, F, K.lo - .6, Y, S || V ? '#c3c7ca' : '#a9adb0');
      if (S) { const u1 = l * .74; zpSt(K, F, y + .4, Y - .3, '#1c2c55', .7, u1, .04, 'v'); for (let f = 0; f < 4; f++) { zpPas(K, F, .9, u1 - .2, y + .9 + f * 3.5, 2.5, { n: .04, ram: '#22386e' }); K.kv('v', F, .7, u1, y + .45 + f * 3.5, y + .7 + f * 3.5, .04, .16, '#3b5597') } zpRad(K, F, u1, l, 1, y + 4.6, 1.6, 7.6, { c: 1, ram: '#8f969b' }) }
      if (V) for (let f = 0; f < 4; f++) zpRad(K, F, 0, l, 3, y + 1.3 + f * 3.5, 2, 1.6, { c: 2, ram: '#8f969b' })
      if (S) { K.kv('v', F, -.9, l + .4, Y, Y + .45, -2, .9, '#2a2d33', 2); // tmavá rímsa a dve modré tabule na stojkách
        for (const [u0, u1, h0, h] of [[l * .52, l + .2, .7, 3.4], [2.6, 6.6, .5, 2.1]]) { K.kv('v', F, u0, u1, Y + h0, Y + h0 + h, .1, .3, '#1f3f8f', 2); for (const [t, w, q] of [[.72, .5, .13], [.46, .74, .17], [.2, .4, .1]]) zpSt(K, F, Y + h0 + h * t - h * q / 2, Y + h0 + h * t + h * q / 2, '#d5dcec', (u0 + u1) / 2 - (u1 - u0) * w / 2, (u0 + u1) / 2 + (u1 - u0) * w / 2, .32, 'v'); for (const u of [u0 + .5, u1 - .5]) K.tyc(P(F, u, Y + .2, -1.2), P(F, u, Y + h0 + h * .8, .1), .06, '#4a4d52') } }
    }
    K.ploch(K.p, Y + .02, 'pl', '#6a6d70')
  }, { r: 6 });

  // vzdialený tmavý kancelársky dom so svetlými pásmi medzi poschodiami, vidno ho v osi mosta
  pridaj('ron-pasy', 49.21814, 18.72785, K => {
    const y = K.y + .1, n = 8, v = 3.35, Y = y + n * v;
    for (let i = 0; i < K.p.length; i++) { const F = K.F(i), a = az(F), l = F.l; if (l < .05) continue; zpSt(K, F, K.lo - .6, Y + .5, '#3a3e42'); if (vedla(a, 33) < 30 || vedla(a, 121) < 30) for (let f = 0; f < n; f++) { if (f) zpPas(K, F, .3, l - .3, y + f * v + .75, 2.3, { ram: '#2f3337', c: 3 }); K.kv('v', F, -.1, l + .1, y + f * v + v - .35, y + f * v + v + .2, 0, .25, '#b9bbb6') } }
    K.ploch(K.p, Y + .3, 'pl', '#5d5f63'); const F = K.fr(K.cx, K.cz, 33, 9); K.kv('om', F, 0, 9, Y, y + 30.5, -4, 4, '#4a4e52', 2); K.qd('pl', P(F, 0, y + 30.5, -4), P(F, 9, y + 30.5, -4), P(F, 9, y + 30.5, 4), P(F, 0, y + 30.5, 4), [0, 1, 0], '#5d5f63')
  }, { r: 6 });
  // vysoké stožiare so štyrmi svetlometmi stoja na zemi vedľa mosta a prečnievajú nad cestu
  [[9510, 1768, 25], [9525, 1783, 205], [9590.5, 1769.5, 180], [9547.3, 1746, 20], [9478, 1851, 120]].forEach(([x, z, a], i) => volne('ron-stoziar-' + i, 49.235 - z / 111200, 18.6 + x / 72803, K => {
    const y = K.y, H = (i === 4 ? 348 : 347.6) + 13.5 - y, k = '#39393d'; K.rot(x, z, y - .4, [[.26, 0], [.25, 1.6], [.2, H * .5], [.12, H]], k, 8); for (const h of [H * .32, H * .62]) K.rot(x, z, y + h, [[.23, 0], [.26, .04], [.26, .12], [.23, .16]], '#2c2c2f', 8, 'vn'); K.rot(x, z, y + H - .35, [[.12, 0], [.34, .15], [.34, .3], [.1, .4]], '#33302e', 8);
    for (let j = 0; j < 4; j++) { const F = K.fr(x, z, a + 45 + j * 90, .62); K.kv('v', F, 0, .62, y + H - .2, y + H + .1, .3, .85, '#2f2d2c', 2); K.qd('ne', P(F, .06, y + H - .22, .36), P(F, .56, y + H - .22, .36), P(F, .56, y + H - .22, .8), P(F, .06, y + H - .22, .8), [0, -1, 0], '#fff0cf') } K.tuhyF(K.fr(x, z, 0, .5), 0, .5, -.25, .25, y + 16)
  }));
  // nízka budova za stromami pri moste: meranie zo vzduchu (12,4 m) zachytilo koruny stromov, na fotke z mosta tam nič také vysoké nie je
  pridaj('ron-nizka', 49.218736, 18.729709, K => { const y = K.y + .1; K.obv(y, { k: '#d9d5ca', soc: [.5, '#8f8b84'], pod: Array.from({ length: 2 }, () => ({ v: 3.4, roz: 3.6, ok: { ...OKN, w: 1.5, h: 1.4, s: 1 } })) }); K.ploch(K.p, y + 6.8, 'pl', '#77787a'); K.atika(K.p, y + 6.8, .4, '#d9d5ca') }, { r: 5 });

  // ================= RONDEL, VÝCHOD: bytovky za rampou a vežiaky pri kruhu, podľa fotiek zo 7. 4. 2024, 31. 5. 2023 a 3. 6. 2025 =================
  // okná majú len strany, ktoré vidno z rampy, z mosta alebo z cesty I/60; u sa v zoznamoch meria od ľavého kraja pohľadu (vyU to otočí)
  const vyU = (F, a, w) => F.l - a - w;
  const vyPl = (K, F, a, w, y0, y1, k, n = 0) => { const u = vyU(F, a, w); K.qd('om', P(F, u, y0, n), P(F, u + w, y0, n), P(F, u + w, y1, n), P(F, u, y1, n), [F.nx, 0, F.nz], k) };
  // balkón pred stenou: doska, tri strany zábradlia, vrchná lišta; za ním dvere a okno
  const vyBalkon = (K, F, a, w, y, o) => {
    const u = vyU(F, a, w), d = o.d || 1.1, N = [F.nx, 0, F.nz], h = 1.02;
    if (o.kz) K.qd('om', P(F, u, y - .1, .015), P(F, u + w, y - .1, .015), P(F, u + w, y + o.v - .1, .015), P(F, u, y + o.v - .1, .015), N, o.kz);
    pokno(K, F, u + w * .52, y + .85, w * .4, 1.4, { c: 2, n: .01 }); pokno(K, F, u + w * .1, y + .05, w * .3, 2.2, { c: 1, n: .01 });
    K.kv('om', F, u, u + w, y - .14, y, 0, d, o.kd || '#c4c1ba', 2);
    K.qd('v', P(F, u, y + .06, d + .01), P(F, u + w, y + .06, d + .01), P(F, u + w, y + h, d + .01), P(F, u, y + h, d + .01), N, o.kp); K.qd('v', P(F, u, y + .06, d - .04), P(F, u + w, y + .06, d - .04), P(F, u + w, y + h, d - .04), P(F, u, y + h, d - .04), [-F.nx, 0, -F.nz], o.kp);
    for (const [q, s] of [[u, -1], [u + w, 1]]) K.qd('v', P(F, q, y + .06, 0), P(F, q, y + .06, d), P(F, q, y + h, d), P(F, q, y + h, 0), [F.ux * s, 0, F.uz * s], o.kp);
    K.kv('vn', F, u - .02, u + w + .02, y + h, y + h + .05, d - .06, d + .04, '#d9dadb');
    // zasklený balkón
    if (K.q() < (o.zas || 0)) { K.qd('gl', P(F, u, y + h, d - .02), P(F, u + w, y + h, d - .02), P(F, u + w, y + o.v - .14, d - .02), P(F, u, y + o.v - .14, d - .02), N, '#5a6a72'); for (let j = 0; j < 5; j++) K.kv('vn', F, u + (w - .06) * j / 4, u + (w - .06) * j / 4 + .06, y + h, y + o.v - .14, d - .03, d + .02, '#eceae5', 1) }
  };
  // vežiak: 9 poschodí, na strane k ceste dva rady balkónov s farebným zábradlím a medzi nimi okrové pásy s oknami
  const vyVeza = (K, o) => {
    const v = 2.75, z = 1.7, n = 9, y = K.y + z, Y = y + n * v;
    for (let i = 0; i < K.p.length; i++) {
      const F = K.F(i), l = F.l, A = az(F); if (l < .05) continue; vyPl(K, F, 0, l, K.lo - .6, y, '#a9a49b'); vyPl(K, F, 0, l, y, Y, o.k);
      if (l > 20 && vedla(A, o.az) < 25) {
        const g = l / 6; for (const b of [2, 5]) vyPl(K, F, b * g + .1, g - .2, y, Y, o.ko, .012);
        for (let f = 0; f < n; f++) { const a = y + f * v; for (let b = 0; b < 6; b++) if (b % 3) pokno(K, F, vyU(F, b * g + (g - 1.9) / 2, 1.9), a + .85, 1.9, 1.45, { c: 2, n: .015 }); else vyBalkon(K, F, b * g + .2, g - .4, a, { v, d: .95, kp: o.kp, kz: o.kz, zas: .22 }); if (f) K.kv('vn', F, 0, l, a - .02, a + .02, 0, .025, o.kr) }
      } else if (l < 20 && o.st.some(a => vedla(A, a) < 25)) { for (let f = 0; f < n; f++) for (const u of [l * .3, l * .62]) pokno(K, F, vyU(F, u, 1.5), y + f * v + .85, 1.5, 1.45, { c: 2 }); for (let f = 1; f < n; f++) K.kv('vn', F, 0, l, y + f * v - .02, y + f * v + .02, 0, .012, o.kr) }
    }
    K.atika(K.p, Y, .55, o.k); K.ploch(K.p, Y + .02, 'pl', '#6c6d6e'); const F = K.fr(K.cx, K.cz, o.az, 5); K.kv('om', F, 0, 5, Y, Y + 2.5, -2.2, 2.2, o.k, 2); K.kv('v', F, -.15, 5.15, Y + 2.5, Y + 2.65, -2.35, 2.35, '#8a8c8e', 2); K.tyc([K.cx + 1, Y + 2.6, K.cz], [K.cx + 1, Y + 6, K.cz], .05, '#8b9094')
  };
  pridaj('ron-veza-modra', 49.21854, 18.73237, K => vyVeza(K, { az: 291, st: [20, 200], k: '#e3d9bd', ko: '#d3a066', kp: '#3f7fae', kz: '#c79a68', kr: '#b9ae92' }), { r: 6 });
  pridaj('ron-veza-zlta', 49.21885, 18.73283, K => vyVeza(K, { az: 292, st: [21], k: '#d3d4cf', ko: '#bfc2c0', kp: '#e6d43a', kr: '#a5a7a4' }), { r: 6 });
  pridaj('ron-veza-juh1', 49.21800, 18.73217, K => vyVeza(K, { az: 278, st: [7, 187], k: '#e6d5a8', ko: '#d9bb80', kp: '#d8cfb8', kr: '#bfae84' }), { r: 6 });
  pridaj('ron-veza-juh2', 49.21754, 18.73201, K => vyVeza(K, { az: 278, st: [187], k: '#ecd59a', ko: '#dfbd76', kp: '#e2dccb', kr: '#c6ae78' }), { r: 6 });

  // oblúkové okno v šikmej plechovej streche: biely rám, sklo, priečky a oblá strieška dozadu
  const vyObluk = (K, F, a, w, y, h, n, d, c) => {
    const u = vyU(F, a, w) + w / 2, S = 10, N = [F.nx, 0, F.nz], E = (i, q, m) => { const t = Math.PI * i / S; return P(F, u - Math.cos(t) * w / 2 * q, y + Math.sin(t) * h * q, m) }, q = 1 - .3 / h;
    for (let i = 0; i < S; i++) { K.tri(K.lit ? 'gz' : 'gl', P(F, u, y, n), E(i, q, n), E(i + 1, q, n), N, '#3a4750'); K.qd('v', E(i, q, n + .03), E(i + 1, q, n + .03), E(i + 1, 1, n + .03), E(i, 1, n + .03), N, '#f2f2ef'); const t = Math.PI * (i + .5) / S; K.sikma('pl', E(i, 1, n + .08), E(i + 1, 1, n + .08), E(i + 1, 1, n - d), E(i, 1, n - d), [-F.ux * Math.cos(t), Math.sin(t) + .01, -F.uz * Math.cos(t)], '#c9ccce') }
    K.kv('v', F, u - w / 2, u + w / 2, y - .1, y + .08, n - .05, n + .1, '#f2f2ef'); for (let i = 1; i < c; i++) { const x = w * (i / c - .5); K.kv('v', F, u + x - .05, u + x + .05, y, y + h * q * Math.sqrt(Math.max(0, 1 - (2 * x / w / q) ** 2)), n, n + .05, '#f2f2ef', 1) }
  };
  // bytovka s oblúkovými oknami v podkroví: šesť podlaží, štyri rady hranatých balkónov, presklené schodisko v strede
  pridaj('ron-obluky', 49.219955, 18.731794, K => {
    const v = 2.72, n = 6, y = K.y + .1, Y = y + n * v, k = '#b9b8b6';
    for (let i = 0; i < K.p.length; i++) {
      const F = K.F(i), l = F.l; if (l < .05) continue; vyPl(K, F, 0, l, K.lo - .6, Y, k); if (l < 20 || vedla(az(F), 267) > 25) continue;
      for (const [a, w] of [[4.1, 3], [18, 2.9]]) vyPl(K, F, a, w, y, Y, '#cfcecb', .01); vyPl(K, F, 10.9, 3, y, Y, '#a3a3a2', .01);
      for (let f = 0; f < n; f++) { const a = y + f * v; for (const b of [.2, 7.2, 14.3, 21.3]) if (f) vyBalkon(K, F, b, 3.6, a, { v, d: 1.15, kp: '#bfd3cb', kd: '#d2d1cd', zas: .25 }); else pokno(K, F, vyU(F, b + .7, 2.2), a + .85, 2.2, 1.45, { c: 2 }); for (const b of [4.7, 18.6]) pokno(K, F, vyU(F, b, 1.7), a + .85, 1.7, 1.45, { c: 2, n: .015 }); for (const e of [.35, 1.6]) pokno(K, F, vyU(F, 11.3, 2.2), a + e, 2.2, .95, { c: 3, n: .015 }) }
      for (const [a, w, h, c] of [[1, 5.4, 2.1, 5], [8, 2.3, 1.9, 3], [11.6, 2.3, 1.9, 3], [15.2, 2.3, 1.9, 3], [19.1, 5.4, 2.1, 5]]) { K.lit = K.q() < .3; vyObluk(K, F, a, w, Y + .45, h, .2, 1.6, c) }
      // výťah na streche so zaoblenou plechovou strieškou
      const G = K.fr(K.cx, K.cz, 267, 3.6), T = Y + 2.9; K.kv('pl', G, 0, 3.6, T - .1, T + 1.7, -2, 2, '#aeb1b3', 2); for (let j = 0; j < 6; j++) { const e = q => [1.8 - 1.95 * Math.cos(Math.PI * q / 6), T + 1.7 + .6 * Math.sin(Math.PI * q / 6)], p = e(j), q = e(j + 1); K.sikma('pl', P(G, ...p, 2.1), P(G, ...q, 2.1), P(G, ...q, -2.1), P(G, ...p, -2.1), [G.ux * (p[0] + q[0] - 3.6), 1, G.uz * (p[0] + q[0] - 3.6)], '#bfc2c4'); K.tri('pl', P(G, 1.8, T + 1.7, 2), P(G, ...p, 2), P(G, ...q, 2), [G.nx, 0, G.nz], '#aeb1b3') }
    }
    K.atika(K.p, Y - .1, .3, '#d6d7d6'); K.mans(K.p, Y + .2, [[2.7, 1.25]], 'pl', '#d6d9da', '#85898c', .3)
  }, { r: 6 });

  // nižší panelový dom za ňou: sivý, hladký tmavší štít, na dlhej strane pásy okien so zelenými výplňami a svetlé parapety
  pridaj('ron-zelene', 49.219559, 18.731822, K => {
    const v = 2.85, n = 5, y = K.y + .1, Y = y + n * v, zel = ['#2f7d63', '#8fc3ae', '#3c8f70', '#d4dcd6'];
    for (let i = 0; i < K.p.length; i++) {
      const F = K.F(i), l = F.l, A = az(F); if (l < .05) continue; const m = l > 20 && vedla(A, 267) < 15; vyPl(K, F, 0, l, K.lo - .6, Y, m ? '#b7b1a5' : '#96948f'); if (!m) continue;
      const g = (l - 1.6) / 7; for (let f = 0; f < n; f++) { const a = y + f * v; if (f) vyPl(K, F, .8, l - 1.6, a - .35, a + .88, '#dedcd5', .02); for (let b = 0; b < 7; b++) { pokno(K, F, vyU(F, .8 + b * g + .05, 2.3), a + .9, 2.3, 1.45, { c: 3 }); if (f) vyPl(K, F, .8 + b * g + 2.4, g - 2.42, a + .9, a + 2.35, zel[K.q() * 4 | 0], .03) } }
    }
    K.atika(K.p, Y, .5, '#8a8985'); K.ploch(K.p, Y + .02, 'pl', '#6c6d6e')
  }, { r: 6 });

  // nízke domy medzi vežiakmi a rampou: rovná strecha, pásy tmavých okien
  const vyNizky = (K, o) => {
    const Y = K.y + o.h - .5; for (let i = 0; i < K.p.length; i++) {
      const F = K.F(i), l = F.l; if (l < .05) continue; vyPl(K, F, 0, l, K.lo - .6, Y, o.k); if (l < 4 || !o.az.some(a => vedla(a, az(F)) < 15)) continue;
      const m = Math.max(1, Math.round((l - 1) / o.g)), g = (l - 1) / m; for (const [a, h] of o.r) for (let b = 0; b < m; b++) pokno(K, F, .5 + b * g + .08, K.y + a, g - .16, h, { c: o.c, ram: o.ram }); if (o.pas) K.kv('v', F, 0, l, Y - .5, Y, 0, .06, o.pas, 1)
    } K.atika(K.p, Y, .5, o.ka); K.ploch(K.p, Y + .02, 'pl', '#5f6062')
  };
  pridaj('ron-hnedy', 49.220162, 18.731822, K => vyNizky(K, { h: 10, k: '#a8948c', az: [267, 358], g: 4.4, c: 4, ram: '#4a4644', r: [[3.9, 1.6], [7, 1.7]], pas: '#4c4746', ka: '#4c4746' }), { r: 6 });
  pridaj('ron-tanec', 49.219424, 18.732275, K => vyNizky(K, { h: 10.2, k: '#d9d6cc', az: [177], g: 3.4, c: 3, ram: '#efeee9', r: [[1, 1.7], [4.1, 1.7], [7.3, 1.7]], ka: '#c9c6bc' }), { r: 6 });
})();
