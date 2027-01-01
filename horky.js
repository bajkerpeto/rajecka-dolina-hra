// Hôrky, ulica Dlhá: domy a ploty podľa Google Street View (6/2026) a leteckých snímok
(() => {
  const { P, XZ, pridaj } = STAV, BI = '#f4f3ee', TM = '#3a3f42', HN = '#7a4a2c', TE = '#a5583f';
  // p = vlastný pôdorys (z leteckej snímky) namiesto nepresného z mapy, nova = stavba, ktorá v mape chýba, skry = krabice z mapy, ktoré dom nahrádza [[x, z]…]
  const prirad0 = STAV.prirad, vTvare = (p, x, z) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r }, stred = b => [b.x.reduce((a, c) => a + c) / b.x.length, b.z.reduce((a, c) => a + c) / b.z.length];
  const tvar = (b, p) => { b.x = p.map(q => q[0]); b.z = p.map(q => q[1]); b.bb = null };
  STAV.prirad = B => {
    const S = STAV.ZOZ.filter(s => s.p || s.skry), blizo = s => B.filter(b => Math.abs(b.x[0] - s.xz[0]) < 60 && Math.abs(b.z[0] - s.xz[1]) < 60);
    for (const s of S) if (s.nova) { const b = { ...blizo(s)[0], h: 3, k: 0, fl: 1, s: 0, nm: undefined, re: undefined, st: undefined, sk: 0 }; tvar(b, s.p); B.push(b) }
    prirad0(B); for (const s of S) if (s.b && s.p) tvar(s.b, s.p);
    for (const s of S) for (const b of blizo(s)) if (!b.st) { const c = stred(b); if (s.p && vTvare(s.p, ...c) || (s.skry || []).some(q => Math.hypot(q[0] - c[0], q[1] - c[1]) < 2.5)) b.sk = 1 }
  };
  // povrchy, ktoré v stavebnici chýbali (3 x 3 m na textúru): tv = tvárnice 40 x 20 cm, kn = tenký skladaný kameň, lk = lomový kameň so svetlými škárami
  const povrch = (id, kresli) => Object.defineProperty(STAV.mt, id, { configurable: true, get() { const m = new THREE.MeshStandardMaterial({ map: SV.tex(1024, 1024, (g, w, h) => { kresli(g, w, h, SV.rng(id.charCodeAt(0) * 7)); SV.grain(g, w, h, .13, 70000, 1.8) }), vertexColors: true, roughness: .93 }); Object.defineProperty(STAV.mt, id, { value: m, writable: true, configurable: true }); return m } });
  povrch('tv', (g, w, h, r) => { g.fillStyle = '#a9a49a'; g.fillRect(0, 0, w, h); for (let y = 0; y < 15; y++) for (let x = -1; x < 8; x++) { const v = 206 + r() * 42 | 0, X = (x + y % 2 / 2) * w / 8, Y = y * h / 15; g.fillStyle = `rgb(${v},${v - 3},${v - 8})`; g.fillRect(X + 2, Y + 2, w / 8 - 4, h / 15 - 4); for (let i = 0; i < 7; i++) { g.fillStyle = r() < .5 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.09)'; g.fillRect(X + 4 + r() * 90, Y + 4 + r() * 46, 12 + r() * 28, 5 + r() * 12) } g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(X + 2, Y + h / 15 - 8, w / 8 - 4, 5) } });
  povrch('kn', (g, w, h, r) => { g.fillStyle = '#8d867b'; g.fillRect(0, 0, w, h); for (let y = 0; y < h;) { const v0 = Math.min(h - y, 13 + r() * 18); for (let x = -r() * 90; x < w;) { const l = 40 + r() * 120, v = 196 + r() * 52 | 0; g.fillStyle = `rgb(${v},${v - r() * 9 | 0},${v - 4 - r() * 12 | 0})`; g.fillRect(x + 1.5, y + 1.5, l - 3, v0 - 3); x += l } y += v0 } });
  povrch('lk', (g, w, h, r) => { g.fillStyle = '#efeadf'; g.fillRect(0, 0, w, h); const N = 11, B = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) B.push([(i + .5 + (r() - .5) * .8) * w / N, (j + .5 + (r() - .5) * .8) * h / N]); for (let q = 0; q < B.length; q++) { const [x, y] = B[q]; let p = [[-140, -140], [140, -140], [140, 140], [-140, 140]]; for (const [a, b] of B) for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const dx = a + ox - x, dy = b + oy - y, l = Math.hypot(dx, dy); if (l < 1 || l > 300) continue; const m = l / 2 - 5, o = []; for (let i = 0; i < p.length; i++) { const A = p[i], C = p[(i + 1) % p.length], da = (A[0] * dx + A[1] * dy) / l - m, dc = (C[0] * dx + C[1] * dy) / l - m; if (da <= 0) o.push(A); if (da * dc < 0) { const t = da / (da - dc); o.push([A[0] + (C[0] - A[0]) * t, A[1] + (C[1] - A[1]) * t]) } } p = o } const v = 105 + r() * 95; g.fillStyle = `rgb(${v | 0},${v * (.86 + r() * .08) | 0},${v * (.68 + r() * .16) | 0})`; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.beginPath(); p.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a + ox, y + b + oy)); g.closePath(); g.fill() } } });
  /* Fasáda sa píše textom, jeden reťazec na podlažie, percentá zľava pri pohľade z ulice: 'o20 d60 v85'; 'x' = stena tam nie je.
     o okno, d dvojité, t trojité, m malé, u úzke, n nízky pás, h veľké so žalúziou, p pivničné (v sokli), b a B balkónové dvere, v vchod, w vchod dvojkrídlový, g garáž, G široká garáž */
  const OK = { o: { w: 1.15, h: 1.35, s: .9 }, d: { w: 1.75, h: 1.35, s: .9 }, t: { w: 2.5, h: 1.45, s: .85, pr: [3, 1] }, m: { w: .6, h: .6, s: 1.5, pr: [1, 1], par: 0 }, u: { w: .65, h: 1.1, s: 1, pr: [1, 1] }, n: { w: 1.45, h: .7, s: 1.45, pr: [2, 1] }, h: { w: 1.5, h: 1.5, s: .75, pr: [1, 9], rw: .04, sk: '#23282b', zal: 0, svp: 0 }, p: {},
    b: { w: .95, h: 2.15, s: .06, pr: [1, 1], par: 0 }, B: { w: 2, h: 2.15, s: .06, pr: [2, 1], par: 0 }, v: { w: 1, h: 2.1, s: .02, pr: [1, 1], par: 0, zal: 0, dvh: 1.5 }, w: { w: 1.7, h: 2.15, s: .02, pr: [3, 1], par: 0, zal: 0, dvh: 1.2 }, g: { w: 2.6, h: 2.2, s: 0, brana: 1 }, G: { w: 3.4, h: 2.7, s: 0, brana: 1 } };
  // za percentami môže byť presný rozmer: 'o28:1.4x1.2@.9/3!' = šírka x výška @ parapet nad podlahou / počet krídel, ! = stiahnutá roleta
  const citaj = (s, l) => (s || '').split(' ').filter(q => q.length > 1).map(q => { const m = q.match(/^(.)([\d.]+)(?::([\d.]+)x([\d.]+))?(?:@(-?[\d.]+))?(?:\/(\d))?(!)?$/); if (!m) throw new Error('zlý zápis otvoru: ' + q); const o = {}; if (m[3]) { o.w = +m[3]; o.h = +m[4] } if (m[5]) o.s = +m[5]; if (m[6]) o.pr = [+m[6], (OK[m[1]].pr || [2, 1])[1]]; return { t: m[1], u: l * (1 - m[2] / 100), o, rol: m[7] } });
  // rozsah pôdorysu v sústave steny: [u0, u1, n0, n1]
  const rozsah = (K, F) => { const u = [], n = []; for (const [x, z] of K.p) { u.push((x - F.x) * F.ux + (z - F.z) * F.uz); n.push((x - F.x) * F.nx + (z - F.z) * F.nz) } return [Math.min(...u), Math.max(...u), Math.min(...n), Math.max(...n)] };
  // okno bez otvoru v stene (štíty, sokel)
  const naStene = (K, F, u, y, w, h, ram, pr = 2, n = 0, sk = '#33424c') => { const N = [F.nx, 0, F.nz], a = u - w / 2, b = u + w / 2, r = Math.min(.07, h * .12); K.qd(sk === '#33424c' && K.q() < .35 ? 'gz' : 'gl', P(F, a, y, n + .02), P(F, b, y, n + .02), P(F, b, y + h, n + .02), P(F, a, y + h, n + .02), N, sk); for (const [c, d, e, f] of [[a, a + r, y, y + h], [b - r, b, y, y + h], [a, b, y, y + r], [a, b, y + h - r, y + h]]) K.kv('v', F, c, d, e, f, n, n + .05, ram, 1); for (let i = 1; i < pr; i++) K.kv('vn', F, a + w * i / pr - .03, a + w * i / pr + .03, y, y + h, n, n + .045, ram, 1); K.kv('v', F, a - .06, b + .06, y - .06, y, n, n + .1, '#d9d8d3') };
  const komin = (K, F, u, n, y0, y1, k = TE, s = .6) => { K.kv('te', F, u - s / 2, u + s / 2, y0, y1, n - s / 2, n + s / 2, k, 2); K.kv('v', F, u - s / 2 - .07, u + s / 2 + .07, y1, y1 + .1, n - s / 2 - .07, n + s / 2 + .07, '#a9a69e', 2); K.kv('v', F, u - .12, u + .12, y1 + .1, y1 + .35, n - .12, n + .12, '#5d5a55', 2) };

  /* Sedlová strecha: ov presah pri žľabe, os [presah štítu, …], pv [polovalba na začiatku, na konci] ako podiel výšky, ap poloha hrebeňa */
  function sedlo(K, F, u, n, y, h, o) {
    const poz = o.poz ?? (u[1] - u[0] >= n[1] - n[0]), A = poz ? [...u, ...n] : [...n, ...u], pt = (a, yy, c) => poz ? P(F, a, yy, c) : P(F, c, yy, a), ov = o.ov ?? .6, os = Array.isArray(o.os) ? o.os : [o.os ?? .5, o.os ?? .5], pv = o.pv || [0, 0], m = A[2] + (A[3] - A[2]) * (o.ap ?? .5), O = pt(0, 0, 0), sm = (a, yy, c) => { const q = pt(a, yy, c); return [q[0] - O[0], q[1] - O[1], q[2] - O[2]] };
    const a = [A[0] - os[0], A[1] + os[1]], l = o.l || 'sk', k = o.k, kr = o.kr || '#e9e6df', wd = [m - A[2], A[3] - m];
    const rr = i => pv[i] ? pv[i] * Math.min(...wd) * .85 : 0, H0 = pt(a[0] + rr(0), y + h, m), H1 = pt(a[1] - rr(1), y + h, m), roh = [];
    for (const s of [0, 1]) {
      const d = s ? 1 : -1, t = h / wd[s], ye = y - ov * t, ce = (s ? A[3] : A[2]) + d * ov, E = [pt(a[0], ye, ce), pt(a[1], ye, ce)], C = [0, 1].map(i => pt(a[i], y + h * (1 - pv[i]), m + d * wd[s] * pv[i])), v = sm(0, .8, d); roh.push(C);
      const q = [E[0], E[1]]; if (pv[1]) q.push(C[1]); q.push(H1, H0); if (pv[0]) q.push(C[0]); const N = (() => { const f = Math.hypot(t, 1), w = sm(0, 0, d); return [w[0] * t / f, 1 / f, w[2] * t / f] })();
      for (let i = 1; i < q.length - 1; i++) { K.tri(l, q[0], q[i], q[i + 1], N, k); K.tri('v', ...[q[0], q[i], q[i + 1]].map(p => [p[0], p[1] - .13, p[2]]), N.map(x => -x), kr) }
      K.tyc(E[0], E[1], .075, o.zl || '#7d8286'); for (const i of [0, 1]) K.tyc([E[i][0], E[i][1] - .07, E[i][2]], pv[i] ? [C[i][0], C[i][1] - .07, C[i][2]] : i ? [H1[0], H1[1] - .07, H1[2]] : [H0[0], H0[1] - .07, H0[2]], .09, o.lem || kr);
      for (const [b, e, w = .8, hh = 1.15, pa] of (o.sv || {})[s] || []) {      // strešné okná a panely: podiel pozdĺž, podiel hore po streche
        const L = Math.hypot(h, wd[s]), aa = A[0] + (A[1] - A[0]) * b, Q = (x, z, o2) => { const g = e + z / L, p = pt(aa + x, y + h * g, (s ? A[3] : A[2]) - d * wd[s] * g); return p.map((c, j) => c + N[j] * o2) };
        for (const [x, z, o2, kk, ly] of [[w / 2 + .07, hh / 2 + .07, .05, pa ? '#8d9296' : '#4a4642', 'v'], [w / 2, hh / 2, .07, pa || '#6f8796', 'gl']]) K.qd(ly, Q(-x, -z, o2), Q(x, -z, o2), Q(x, z, o2), Q(-x, z, o2), N, kk);
        if (pa) for (let i = 1; i < Math.round(w); i++) { const x = -w / 2 + i * w / Math.round(w); K.tyc(Q(x, -hh / 2, .08), Q(x, hh / 2, .08), .015, '#9aa0a4', 'vn') }
      }
    }
    K.tyc(H0, H1, .1, k);
    for (const i of [0, 1]) { const A0 = i ? A[1] : A[0], v = sm(i ? 1 : -1, 0, 0), g = pt(A0, y - .02, A[2]), e = pt(A0, y - .02, A[3]), st = (Array.isArray(o.st) ? o.st[i] : o.st) || '#efe9da', sl = o.sl || 'om'; if (pv[i]) { const c0 = pt(A0, y + h * (1 - pv[i]), m - wd[0] * pv[i]), c1 = pt(A0, y + h * (1 - pv[i]), m + wd[1] * pv[i]); K.siktri(sl, g, e, c1, v, st); K.siktri(sl, g, c1, c0, v, st); const w = sm(i ? 1 : -1, .6, 0); K.siktri(l, roh[0][i], roh[1][i], i ? H1 : H0, w, k); K.tyc(roh[0][i], roh[1][i], .06, o.zl || '#7d8286') } else K.siktri(sl, g, e, pt(A0, y + h - .03, m), v, st) }
  }
  // Pultová strecha: vysoká strana hs = 'u0' | 'u1' | 'n0' | 'n1'
  function pult(K, F, u, n, y, h, o) {
    const ov = o.ov ?? .4, U = [u[0] - ov, u[1] + ov], N = [n[0] - ov, n[1] + ov], f = (a, c) => y + h * (o.hs === 'u1' ? (a - u[0]) / (u[1] - u[0]) : o.hs === 'u0' ? (u[1] - a) / (u[1] - u[0]) : o.hs === 'n1' ? (c - n[0]) / (n[1] - n[0]) : (n[1] - c) / (n[1] - n[0])), Q = (a, c, d = 0) => P(F, a, f(a, c) + d, c), R = [[U[0], N[0]], [U[1], N[0]], [U[1], N[1]], [U[0], N[1]]];
    K.sikma(o.l || 'fa', ...R.map(q => Q(...q, .16)), [0, 1, 0], o.k); K.sikma('v', ...R.map(q => Q(...q, -.04)), [0, -1, 0], o.kr || '#e9e6df');
    for (let i = 0; i < 4; i++) { const a = R[i], c = R[(i + 1) % 4], v = P(F, (a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2), w = P(F, (u[0] + u[1]) / 2, 0, (n[0] + n[1]) / 2); K.sikma('v', Q(...a, -.05), Q(...c, -.05), Q(...c, .18), Q(...a, .18), [v[0] - w[0], 0, v[2] - w[2]], o.lem || o.k) }
    if (o.st) { const S = [[u[0], n[0]], [u[1], n[0]], [u[1], n[1]], [u[0], n[1]]]; for (let i = 0; i < 4; i++) { const a = S[i], c = S[(i + 1) % 4], v = P(F, (a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2), w = P(F, (u[0] + u[1]) / 2, 0, (n[0] + n[1]) / 2); K.sikma('om', P(F, a[0], y - .02, a[1]), P(F, c[0], y - .02, c[1]), Q(...c), Q(...a), [v[0] - w[0], 0, v[2] - w[2]], o.st) } }
  }

  /* dom: k stena, k1 a l1 prízemie, soc [výška nad podlahou, farba, druh], str strecha, l krytina (sk škridla, fa plech), v výšky podlaží, z podlaha nad terénom (lo = od najnižšieho rohu),
     ram rámy, sam [farba, šírka] orámovanie, s {stena: [prízemie, poschodie…, štít]}, r strechy, vch vchody, bal balkóny, x čokoľvek navyše */
  // hra farby sýti, preto sa farby z fotiek trochu zmiernia
  const zmier = (k, s = .72, l = .02) => { const c = new THREE.Color(k), h = {}; c.getHSL(h); return '#' + c.setHSL(h.h, h.s * s, Math.min(.95, h.l + l)).getHexString() };
  const mimoCesty = (x, z, r) => { for (let i = 0; i < 14; i++) { const d = SV.near(x, z).d; if (d > r * .55 + .15) break; const gx = SV.near(x + .3, z).d - SV.near(x - .3, z).d, gz = SV.near(x, z + .3).d - SV.near(x, z - .3).d, l = Math.hypot(gx, gz); if (l < 1e-3) break; x += gx / l * .3; z += gz / l * .3 } return [x, z] };
  const tuja = (K, x0, z0, r, h, k, y) => { const [x, z] = mimoCesty(x0, z0, r); y ??= SV.hAt(x, z) - .1; K.rot(x, z, y, [[r * .75, 0], [r, h * .25], [r * .9, h * .6], [r * .55, h * .86], [.02, h]], k, 8) };
  const dom = o => { o.k = o.k && zmier(o.k); o.k1 = o.k1 && zmier(o.k1); if (o.str) o.str = zmier(o.str, .75, 0); if (o.soc && o.soc[1]) o.soc[1] = zmier(o.soc[1], .65, 0); return (K, Dz, ul) => {
    const S = Dz && miesto(Dz, ul), y = (o.lo ? K.lo : K.hi) + (o.z ?? .45), v = o.v || [2.8], ram = o.ram || BI, dv = o.dv || '#6b4630', H = y + v.reduce((a, c) => a + c), str = o.str || '#7a3527', zl = o.zl || '#7d8286';
    const zaklad = { ram, pr: [2, 1], par: '#d9d8d3', zal: 0, ...(o.sam ? { sam: [o.sam[0], o.sam[1] || .13, .035] } : {}) };
    for (let i = 0; i < K.p.length; i++) {
      const F = K.F(i), D = F.l > 6 ? 'o28 o72' : F.l > 3.4 ? 'o50' : '', R = o.s && o.s[i] || v.map(() => D); let yy = y; if (F.l < .05) continue;
      v.forEach((h, f) => {
        const br = [], dalsie = [], rol = []; if (R[f] === 'x') { yy += h; return }
        for (const q of citaj(R[f], F.l)) { const T = { ...OK[q.t], ...q.o }; if (q.t === 'p') { naStene(K, F, q.u, y - .55, .75, .4, '#4a4540', 1, .07); continue } const e = { ...zaklad, ...T, u: q.u }; if (e.par === 0) delete e.par; if (T.dvh) { e.dv = dv; e.ram = o.dvr || dv; delete e.sam } if (T.brana) { const g = SV.hAt(F.x + F.ux * q.u, F.z + F.uz * q.u) + .05; e.w = q.o.w || o.gw || T.w; e.s = g - yy; e.nic = 1; delete e.sam; delete e.par; br.push([q.u, g, e.w, T.h]) } if (e.s + e.h > h - .05) e.h = h - .05 - e.s; if (q.rol) rol.push([q.u, e.w, yy + e.s, e.h]); dalsie.push(e) }
        K.fas(F, yy, { ...(f ? { dole: yy } : {}), k: o.kf && o.kf[i] || !f && o.k1 || o.k, l: !f && o.l1 || o.l0 || 'om', soc: f || br.length || o.soc === 0 ? 0 : o.soc || [.03, '#8f8b84'], pod: [{ v: h, dalsie }] });
        for (const [u, g, w, hh] of br) { const h2 = Math.min(hh, yy + h - .05 - g); K.kv('v', F, u - w / 2, u + w / 2, g - .1, g + h2, -.2, -.12, o.gar || '#e9e8e3', 1); for (let j = 1; j < 5; j++) K.kv('vn', F, u - w / 2, u + w / 2, g + h2 * j / 5 - .012, g + h2 * j / 5 + .012, -.12, -.108, '#8b8d8e', 1) }
        for (const [u, w, a, hh] of rol) { K.kv('v', F, u - w / 2, u + w / 2, a, a + hh, -.12, -.085, o.rol || '#dcdad4', 1); for (let j = 1; j < 10; j++) K.kv('vn', F, u - w / 2, u + w / 2, a + hh * j / 10 - .008, a + hh * j / 10 + .008, -.085, -.078, '#9c9a95', 1) }
        yy += h
      });
      for (const q of citaj(R[v.length], F.l)) {      // štít strechy môže stáť kúsok pred stenou, okno sa posunie s ním
        const T = { ...OK[q.t], ...q.o }, bd = q.t === 'b' || q.t === 'B', [X, , Z] = P(F, q.u, 0, 0); let n0 = 0;
        for (const r of o.r || [{ e: 0 }]) { const G = K.F(r.e || 0), S = rozsah(K, G), A = r.u ? r.u.map((c, j) => c ?? S[j]) : [S[0], S[1]], B = r.n ? r.n.map((c, j) => c ?? S[2 + j]) : [S[2], S[3]], a = (X - G.x) * G.ux + (Z - G.z) * G.uz, b = (X - G.x) * G.nx + (Z - G.z) * G.nz; for (const [e, m] of [[A[1] - a, F.nx * G.ux + F.nz * G.uz], [a - A[0], -F.nx * G.ux - F.nz * G.uz], [B[1] - b, F.nx * G.nx + F.nz * G.nz], [b - B[0], -F.nx * G.nx - F.nz * G.nz]]) if (m > .9 && e > n0 && e < .7) n0 = e }
        naStene(K, F, q.u, H + (q.o.s ?? (bd ? (o.sb ?? .05) : o.sh ?? .5)), T.w, T.h * (bd || q.o.h ? 1 : .88), ram, T.pr && q.t !== 'h' ? T.pr[0] : q.t === 'h' ? 1 : 2, n0 && n0 + .03, T.sk)
      }
    }
    for (const r of o.r || [{ e: 0 }]) {
      const F = K.F(r.e || 0), R = rozsah(K, F), u = r.u ? r.u.map((q, i) => q ?? R[i]) : [R[0], R[1]], n = r.n ? r.n.map((q, i) => q ?? R[2 + i]) : [R[2], R[3]], yy = (r.f != null ? y + v.slice(0, r.f).reduce((a, c) => a + c, 0) : H) + (r.dy || 0), h = r.h || 2.8, Z = { k: str, l: o.l || 'sk', st: o.k, kr: o.kr, lem: o.lem, zl, ...r };
      if (r.t === 'plocha') { const e = r.ov ?? .3; K.kv('v', F, u[0] - e, u[1] + e, yy, yy + (r.h || .35), n[0] - e, n[1] + e, r.k || '#8f9294', 2); K.kv('v', F, u[0] - e + .15, u[1] + e - .15, yy + (r.h || .35), yy + (r.h || .35) + .02, n[0] - e + .15, n[1] + e - .15, '#8c8e8e') }
      else if (r.t === 'pult') pult(K, F, u, n, yy, h, Z); else if (r.hb) K.strecha(F, u[0], u[1], n[0], n[1], yy, h, { ...Z, ov: r.ov ?? .65, kr: o.kr || '#d9d5cb' }); else sedlo(K, F, u, n, yy, h, Z);
      for (const [a, c, vy = .7, kk] of r.kom || []) komin(K, F, u[1] - (u[1] - u[0]) * a, n[0] + (n[1] - n[0]) * c, yy + .3, yy + h + vy, kk)
    }
    for (const i of o.zv || []) { const F = K.F(i); for (const e of [.12, F.l - .12]) { const q = K.bod(F, e, .1), g = SV.hAt(...q); K.tyc([q[0], g - .1, q[1]], [q[0], H - .25, q[1]], .05, zl) } }
    for (const q of o.vch || []) {      // schody a strieška nad vchodom
      const F = K.F(q.e), u = F.l * (1 - q.u / 100), w = q.w || 1.8, d = q.d || 1.2, yv = y + (q.dy || 0), g = SV.hAt(...K.bod(F, u, d + .5)), m = Math.max(0, Math.round((yv - g) / .17)); K.kv(q.l || 'v', F, u - w / 2, u + w / 2, g - .5, yv, 0, d, q.ks || '#b5b1a8'); if (m > 1) K.schody(F, u - w / 2 + .1, u + w / 2 - .1, g, yv - .17, d, .28, q.ks || '#b5b1a8', m - 1);
      if (q.zab && yv - g > .4) { const L = d + (m - 1) * .28; for (const e of [-1, 1]) { const U = u + e * (w / 2 - .05); K.tyc(P(F, U, yv + .95, 0), P(F, U, yv + .95, d), .03, q.zab); K.tyc(P(F, U, yv + .95, d), P(F, U, g + .95, L), .03, q.zab); K.tyc(P(F, U, yv + .5, d), P(F, U, g + .5, L), .02, q.zab); for (const [n, b] of [[d, yv], [L, g]]) K.tyc(P(F, U, b, n), P(F, U, b + .95, n), .03, q.zab) } }
      if (q.str) { const S = q.st || .5; if (S === 'p') K.kv('v', F, u - w / 2 - .15, u + w / 2 + .15, yv + 2.4, yv + 2.5, 0, d + .2, q.str); else sedlo(K, F, [u - w / 2, u + w / 2], [0, d + .1], yv + 2.4, w * .28, { poz: false, k: q.str, l: o.l || 'sk', kr: o.kr, os: [.1, .15], ov: .15, st: o.k }); for (const e of q.stl ? [-1, 1] : []) K.kv('v', F, u + e * (w / 2 - .06) - .07, u + e * (w / 2 - .06) + .07, yv, yv + 2.45, d - .1, d + .04, q.stl) }
    }
    for (const q of o.bal || []) {      // balkón: t kov, plna, lat (vodorovné laty)
      const F = K.F(q.e), a = F.l * (1 - q.b / 100), c = F.l * (1 - q.a / 100), yy = y + v.slice(0, q.f ?? 1).reduce((s, h) => s + h, 0), d = q.d || 1.2, k = q.k || '#6d4428'; K.kv('v', F, a, c, yy - .18, yy + .02, 0, d, q.ks || '#c9c6be');
      if (q.t === 'plna') { K.kv('v', F, a, c, yy, yy + .95, d - .1, d, k); for (const u of [a, c - .1]) K.kv('v', F, u, u + .1, yy, yy + .95, 0, d - .1, k) }
      else if (q.t === 'lat') { for (let i = 0; i < 4; i++) { const h = yy + .1 + i * .24; K.kv('v', F, a, c, h, h + (q.lh || .13), d - .06, d - .02, k); for (const u of [a, c - .04]) K.kv('v', F, u, u + .04, h, h + (q.lh || .13), 0, d - .06, k) } for (let u = a; u <= c + .01; u += (c - a) / 4) K.kv('v', F, u - .03, u + .03, yy, yy + 1, d - .1, d - .06, q.k2 || k) }
      else { K.zabr(F, a + .04, c - .04, yy, d - .05, k); for (const u of [a + .04, c - .04]) for (const h of [1.05, .7, .36]) K.tyc(P(F, u, yy + h, 0), P(F, u, yy + h, d - .05), h > 1 ? .03 : .014, k) }
      for (const s of q.stl || []) { const u = F.l * (1 - s / 100); K.kv('v', F, u - .2, u + .2, SV.hAt(...K.bod(F, u, d - .2)) - .3, yy - .16, d - .45, d - .05, q.ks || o.k) }
    }
    if (o.x) o.x(K, y, H, S)
  } };

  // ---------- ploty pozdĺž ulice ----------
  // Os ulice a vzdialenosť po nej; každý plot siaha do polovice medzery k susedovi
  const DLHA = { w: () => [SV.near(6832, 3340, 1).w, SV.near(6605, 3126.6, 1).w], D: [] }, JARKY = { w: () => [SV.near(6733, 3090, 1).w], D: [] }; let UL11 = DLHA;
  const os = ul => { const DOMY = ul.D; let OS = ul.os;
    if (OS) return OS; const W = ul.w(), p = []; for (const w of W) w.x.forEach((x, i) => p.push([x, w.z[i]])); const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    OS = ul.os = { p, L, w: W, r: W[0].w / 2 }; OS.na = (x, z) => { let b = [1e9]; for (let i = 0; i < p.length - 1; i++) { const dx = p[i + 1][0] - p[i][0], dz = p[i + 1][1] - p[i][1], l = dx * dx + dz * dz; if (l < 1e-4) continue; const t = Math.max(0, Math.min(1, ((x - p[i][0]) * dx + (z - p[i][1]) * dz) / l)), d = Math.hypot(x - p[i][0] - dx * t, z - p[i][1] - dz * t); if (d < b[0]) b = [d, L[i] + Math.sqrt(l) * t, (x - p[i][0]) * -dz + (z - p[i][1]) * dx > 0 ? 1 : -1] } return b };
    OS.bod = (s, o) => { let i = 0; while (i < p.length - 2 && L[i + 1] <= s) i++; const l = L[i + 1] - L[i] || 1, dx = (p[i + 1][0] - p[i][0]) / l, dz = (p[i + 1][1] - p[i][1]) / l, t = s - L[i]; return [p[i][0] + dx * t - dz * o, p[i][1] + dz * t + dx * o] };
    const M = DOMY.filter(d => d.b).map(d => { const q = d.b.x.map((x, i) => OS.na(x, d.b.z[i])), sd = OS.na(d.b.x.reduce((a, c) => a + c) / d.b.x.length, d.b.z.reduce((a, c) => a + c) / d.b.z.length)[2]; return { d, sd, a: Math.min(...q.map(e => e[1])), b: Math.max(...q.map(e => e[1])), v: Math.min(...q.map(e => e[0])) } }).filter(m => m.v < 24);
    for (const m of M) { let a = m.a - 7, b = m.b + 7; for (const q of M) if (q !== m && q.sd === m.sd) { if (q.a + q.b < m.a + m.b) a = Math.max(a, (q.b + m.a) / 2); else b = Math.min(b, (m.b + q.a) / 2) } m.d.usek = [a, b, m.sd, m.v] } return OS
  };
  const vnutri = (x, z) => SV.B().some(b => { if (b.sk || Math.abs(b.x[0] - x) > 40 || Math.abs(b.z[0] - z) > 40) return false; let r = false; for (let i = 0, j = b.x.length - 1; i < b.x.length; j = i++) if ((b.z[i] > z) !== (b.z[j] > z) && x < (b.x[j] - b.x[i]) * (z - b.z[i]) / (b.z[j] - b.z[i]) + b.x[i]) r = !r; return r });
  /* plot: t lat (zvislé latky), vod (vodorovné laty), tyc (kov), ple (pletivo), mur (len múr), ziv (živý plot), dos (plná doska); k farba, h výška, m [výška múrika, farba, druh, farba vrchu], s [farba, druh, výška, každý koľký, polovičná hrúbka] stĺpy,
     r vzdialenosť od osi ulice v metroch, od a do rozsah v % zľava z ulice (inak celý úsek), br [[stred v % zľava z ulice, šírka, farba, druh, výška]…] brány. Plotov môže byť viac: [{…}, {…}] */
  const diel = (K, p0, p1, o, g, prvy, posl, i = 0) => {      // jeden diel plota medzi dvoma bodmi; g = brána
    const m = o.m || [0], h = o.h || 1.1, F = K.F(0, [p0, p1]), y0 = SV.hAt(...p0), y1 = SV.hAt(...p1), Y = u => y0 + (y1 - y0) * u / F.l, l = F.l; if (l < .05) return; K.tuhyF(F, 0, l, -.1, .1);
    const pan = (u0, u1, h0, h1, k, e = .02, ly = 'v') => { for (const c of [1, -1]) K.qd(ly, P(F, u0, Y(u0) + h0, e * c), P(F, u1, Y(u1) + h0, e * c), P(F, u1, Y(u1) + h1, e * c), P(F, u0, Y(u0) + h1, e * c), [F.nx * c, 0, F.nz * c], k); K.qd(ly, P(F, u0, Y(u0) + h1, e), P(F, u1, Y(u1) + h1, e), P(F, u1, Y(u1) + h1, -e), P(F, u0, Y(u0) + h1, -e), [0, 1, 0], k) };
    if (o.t === 'ziv' && !g) { const c = Math.max(1, Math.round(l / .62)); for (let j = 0; j < c; j++) { const e = K.q(), q = K.bod(F, l * (j + .5) / c, (K.q() - .5) * .2); tuja(K, q[0], q[1], .5 + e * .1, h * (.9 + e * .2), o.k ? o.k : ['#48602f', '#506a38', '#3f562c'][e * 3 | 0]) } return }
    const mh = g ? 0 : m[0]; if (mh) { pan(0, l, -.4, mh, m[1], .13, m[2] || 'te'); pan(0, l, mh, mh + .05, m[3] || '#a5a198', .17) }
    if (o.s) { const q = o.s, e = q[4] || .2; for (const [u, y, je] of [[0, y0, prvy || g || i % (q[3] || 1) === 0], [l, y1, posl]]) if (je) { K.kv(q[1] || 'te', F, u - e, u + e, y - .4, y + q[2], -e, e, q[0], 2); K.kv('v', F, u - e - .05, u + e + .05, y + q[2], y + q[2] + .07, -e - .05, e + .05, q[5] || '#a5a198', 2) } } else if (o.t !== 'mur') for (const [u, y] of posl ? [[0, y0], [l, y1]] : [[0, y0]]) K.kv('v', F, u - .03, u + .03, y + mh - .2, y + mh + h + .08, -.03, .03, o.ks || o.k, 2);
    if (o.t === 'mur' && !g) return; const t = g ? g[3] || (g[2] ? 'vod' : o.t === 'mur' ? 'vod' : o.t) : o.t, k = g && g[2] || o.k || '#5b5f63', H0 = mh + .08, H1 = g ? g[4] || Math.max(1.25, m[0] + h) : mh + h;
    if (t === 'vod') { const c = Math.max(3, Math.round((H1 - H0) / .17)); for (let j = 0; j < c; j++) pan(.02, l - .02, H0 + (H1 - H0) * j / c, H0 + (H1 - H0) * (j + .78) / c, k) }
    else if (t === 'dos') { pan(.03, l - .03, H0, H1, k, .025); for (let u = .5; u < l - .3; u += .5) for (const c of [1, -1]) K.kv('vn', F, u - .008, u + .008, Y(u) + H0, Y(u) + H1, c > 0 ? .025 : -.032, c > 0 ? .032 : -.025, '#3a3a38', 1) }
    else if (t === 'ple') { if (o.p) pan(0, l, H0, H1, o.p, .008); else for (const c of [0, .5, 1]) K.tyc(P(F, 0, y0 + H0 + (H1 - H0) * c, 0), P(F, l, y1 + H0 + (H1 - H0) * c, 0), c === .5 ? .008 : .014, k, 'vn'); if (!o.p) for (let u = .12; u < l; u += .16) for (const e of [-1, 1]) K.tyc(P(F, u, Y(u) + H0, 0), P(F, Math.max(0, Math.min(l, u + e * .5)), Y(u) + H1, 0), .005, '#8d8f8a', 'vn') }
    else { const w = t === 'tyc' ? .014 : (o.w || .09) / 2, c = Math.max(1, Math.round(l / (t === 'tyc' ? .15 : w * 2 + (o.md || .08)))); for (const e of [H0 + .12, H1 - .16]) K.tyc(P(F, 0, y0 + e, -.03), P(F, l, y1 + e, -.03), .022, o.ks || k); for (let j = 0; j < c; j++) { const u = l * (j + .5) / c; K.kv('vn', F, u - w, u + w, Y(u) + H0, Y(u) + H1 + (j % 2 && o.vl ? .05 : 0), -.012, .014, k, 2) } }
  };
  // rozdelí úsek na diely po asi 2,5 m, brány dostanú presné miesto
  const rozdel = (a, b, br) => { const D = [], cast = (p, q) => { if (q - p < .12) return; const n = Math.max(1, Math.round((q - p) / 2.5)); for (let i = 0; i < n; i++) D.push([p + (q - p) * i / n, p + (q - p) * (i + 1) / n, null, i === 0, i === n - 1, i]) }; let s = a; for (const g of br.sort((p, q) => p[0] - q[0])) { const g0 = Math.max(s, g[0]), g1 = Math.min(b, g[1]); if (g1 - g0 < .3) continue; cast(s, g0); D.push([g0, g1, g, true, true, 0]); s = g1 } cast(s, b); return D };
  const miesto = (D, ul) => { const S = (p, r) => { const A = os(ul), U = D.usek; if (!U) return null; const [a, b, sd] = U; return A.bod(sd < 0 ? a + (b - a) * p / 100 : b - (b - a) * p / 100, sd * r) }; S.y = (p, r) => SV.hAt(...S(p, r)); S.F = (p, r) => { const a = S(p, r), b = S(p, r - 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[0] - a[0]) / l, nz = (b[1] - a[1]) / l; return { x: a[0], z: a[1], ux: -nz, uz: nx, nx, nz, l: 0 } }; return S };
  const zf = new Map(), Z = c => { if (typeof c !== 'string') return c; let q = zf.get(c); if (!q) zf.set(c, q = zmier(c)); return q };      // aj farby plota sa zmiernia
  const zmierPlot = o => ({ ...o, k: Z(o.k), ks: Z(o.ks), p: Z(o.p), m: o.m && [o.m[0], Z(o.m[1]), o.m[2], Z(o.m[3])], s: o.s && [Z(o.s[0]), ...o.s.slice(1, 5), Z(o.s[5])], br: o.br && o.br.map(q => [q[0], q[1], Z(q[2]), q[3], q[4]]) });
  function plot(K, D, ul) {
    const A = os(ul), U = D.usek; if (!U || !D.pl) return; const [a0, b0, sd, v] = U, zl = q => sd < 0 ? a0 + (b0 - a0) * q / 100 : b0 - (b0 - a0) * q / 100;      // 0 % = vľavo pri pohľade z ulice
    for (const o0 of [].concat(D.pl)) {
      if (!o0) continue; const o = zmierPlot(o0); const [a, b] = [zl(o.od ?? 0), zl(o.do ?? 100)].sort((p, q) => p - q), r = o.r || Math.min(A.r + 1.5, v - .7); if (r < A.r + .35) continue;
      for (const [s0, s1, g, e0, e1, i] of rozdel(a, b, (o.br || []).map(q => [zl(q[0]) - q[1] / 2, zl(q[0]) + q[1] / 2, ...q.slice(2)]))) { const p0 = A.bod(s0, sd * r), p1 = A.bod(s1, sd * r), pm = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2]; if ([p0, pm, p1].some(q => vnutri(...q) || SV.near(...q).d < .25)) continue; diel(K, p0, p1, o, g, e0, e1, i) }
    }
  }
  let mojeB = null; STAV.plotDomu = (x, z) => { if (x < 6350 || x > 6950 || z < 2850 || z > 3480) return false; mojeB = mojeB || SV.B().filter(b => b.st?.blizko); return mojeB.some(b => { for (let i = 0; i < b.x.length; i++) { const j = (i + 1) % b.x.length, dx = b.x[j] - b.x[i], dz = b.z[j] - b.z[i], t = Math.max(0, Math.min(1, ((x - b.x[i]) * dx + (z - b.z[i]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - b.x[i] - dx * t, z - b.z[i] - dz * t) < 10) return true } return false }) };
  STAV.svojePloty = w => [DLHA, JARKY].some(u => os(u).w.includes(w));

  const D = (c, la, lo, o, pl) => { const ul = UL11, f = dom(o), d = { r: 3, pl, blizko: 1, p: o.p, nova: o.nova, skry: o.skry };     // blizko: Ultra nekreslí namiesto domu ďalekú krabicu, kým sa ulica stavia
    pridaj((ul === DLHA ? 'dlha-' : 'jarky-') + c, la, lo, K => { f(K, d.z, ul); plot(K, d.z, ul) }, d); d.z = STAV.ZOZ[STAV.ZOZ.length - 1]; ul.D.push(d.z) };
  // ploty z tvárnic a latiek, ktoré sa na ulici opakujú
  const PIESOK = '#cdb27c', HNEDE = '#4a352a', LATY = '#5f3128';

  // ---------- drobnosti okolo domu; F = stena (K.F(i)), u = miesto na nej v metroch (pozri PC), n = vzdialenosť pred stenou, y = výška vo svete ----------
  const PC = (F, p) => F.l * (1 - p / 100);      // percentá zľava pri pohľade spredu -> u
  const zem = (K, F, u, n) => SV.hAt(...K.bod(F, u, n));
  const MAL = {
    obklad: (K, F, u0, u1, y0, y1, l, k, n = .04) => K.kv(l, F, Math.min(u0, u1), Math.max(u0, u1), y0, y1, 0, n, k),      // iný povrch na kuse steny
    zvod: (K, F, u, y0, y1, k = '#7d8286') => K.tyc(P(F, u, y0, .09), P(F, u, y1, .09), .045, k),
    svetlo: (K, F, u, y, k = '#23272a') => { K.kv('v', F, u - .08, u + .08, y, y + .24, 0, .12, k); K.kv('gz', F, u - .055, u + .055, y + .05, y + .19, .12, .125, '#ffe2b0', 1) },
    cislo: (K, F, u, y, t, k = '#1f3f78', kt = '#ffffff') => { K.kv('v', F, u - .15, u + .15, y, y + .2, 0, .02, k, 1); K.pis(F, u, y + .1, .03, .13, t, { k: kt, hl: 0, em: .1 }) },
    skrinka: (K, F, u, y, w = .5, h = .7, n = 0, k = '#c9c8c0') => { K.kv('v', F, u - w / 2, u + w / 2, y, y + h, n, n + .06, k); K.kv('vn', F, u - w / 2 + .03, u + w / 2 - .03, y + h - .05, y + h - .035, n + .06, n + .065, '#6d6c68', 1) },
    schranka: (K, F, u, y, n = 0, k = '#3a3f42') => { K.kv('v', F, u - .18, u + .18, y, y + .3, n, n + .11, k); K.kv('vn', F, u - .13, u + .13, y + .21, y + .235, n + .11, n + .115, '#c9ccce', 1) },
    klima: (K, F, u, y) => { K.kv('v', F, u - .4, u + .4, y, y + .55, .08, .38, '#e8e8e4', 2); const S = 10, c = P(F, u - .1, y + .28, .39); for (let i = 0; i < S; i++) { const a = i * 6.2832 / S, b = (i + 1) * 6.2832 / S; K.tri('vn', c, P(F, u - .1 + Math.cos(a) * .22, y + .28 + Math.sin(a) * .22, .39), P(F, u - .1 + Math.cos(b) * .22, y + .28 + Math.sin(b) * .22, .39), [F.nx, 0, F.nz], '#4a4d50') } },
    satelit: (K, F, u, y, n = .35, r = .38, k = '#d6d6d2') => { K.tyc(P(F, u, y, 0), P(F, u, y, n), .02, '#7d8286'); const S = 12, c = P(F, u, y, n); for (let i = 0; i < S; i++) { const a = i * 6.2832 / S, b = (i + 1) * 6.2832 / S, A = P(F, u + Math.cos(a) * r, y + .06 + Math.sin(a) * r, n + .13), B = P(F, u + Math.cos(b) * r, y + .06 + Math.sin(b) * r, n + .13); K.siktri('v', c, A, B, [F.nx, .2, F.nz], k); K.siktri('v', c, A, B, [-F.nx, -.2, -F.nz], '#a9a9a5') } K.tyc(c, P(F, u, y - .05, n + .4), .012, '#7d8286', 'vn') },
    smetiak: (K, F, u, n, k = '#33373a', v = k) => { if (!F) { F = K.fr(u, n, 0, 0); u = n = 0 } const y = zem(K, F, u, n); K.kv('v', F, u - .27, u + .27, y + .06, y + .95, n - .32, n + .3, k, 2); K.kv('v', F, u - .3, u + .3, y + .95, y + 1.03, n - .36, n + .34, v, 2) },
    pergola: (K, F, u0, u1, n0, n1, y, k = '#5a4030', kr = 0) => { for (const u of [u0, u1]) for (const n of [n0, n1]) if (n > .3) { const g = zem(K, F, u, n); K.kv('v', F, u - .07, u + .07, g - .2, y, n - .07, n + .07, k, 2) } for (const n of [n0, n1]) K.kv('v', F, u0 - .2, u1 + .2, y, y + .16, n - .06, n + .06, k, 2); for (let i = 0, c = Math.round((u1 - u0) / .7); i <= c; i++) { const u = u0 + (u1 - u0) * i / c; K.kv('v', F, u - .04, u + .04, y + .16, y + .28, n0 - .2, n1 + .3, k, 2) } if (kr) K.kv('v', F, u0 - .25, u1 + .25, y + .28, y + .33, n0 - .25, n1 + .35, kr, 2) },
    // plocha po teréne (dlažba, betón, štrk): body [u, n] v metroch od steny
    plocha: (K, F, b, k = '#b9b5ac', l = 'dl') => { const q = F ? b.map(([u, n]) => K.bod(F, u, n)) : b; SV.plocha(K.lay(l), q.map(a => a[0]), q.map(a => a[1]), .05, 2, STAV.kol(k)) },
    krik: (K, F, u, n, h = 1.2, r = .7, k = '#4f7038') => { const [x, z] = mimoCesty(...(F ? K.bod(F, u, n) : [u, n]), r); K.krik(x, z, r, h, k, SV.hAt(x, z) - .1) },
    strom: (K, F, u, n, h = 5, r = 1.7, k = '#466a38') => { const [x, z] = mimoCesty(...(F ? K.bod(F, u, n) : [u, n]), .4), y = SV.hAt(x, z); K.tyc([x, y - .2, z], [x, y + h * .45, z], .06 + h * .012, '#5a4636'); K.krik(x, z, r, h * .72, k, y + h * .28) },
    // plot kdekoľvek: body [u, n] v sústave steny F, alebo F = 0 a body z S(percento, metre), nastavenia ako pri plote ulice (bez od, do, r), brány br [[metre od prvého bodu po stred, šírka, farba, druh, výška]…]
    plotik: (K, F, b, o) => { o = zmierPlot(o); let d = 0; for (let i = 0; i < b.length - 1; i++) { const A = F ? K.bod(F, ...b[i]) : b[i], B = F ? K.bod(F, ...b[i + 1]) : b[i + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]), pt = s => [A[0] + (B[0] - A[0]) * s / l, A[1] + (B[1] - A[1]) * s / l]; for (const [s0, s1, g, e0, e1, j] of rozdel(0, l, (o.br || []).map(q => [q[0] - q[1] / 2 - d, q[0] + q[1] / 2 - d, ...q.slice(2)]).filter(q => q[1] > 0 && q[0] < l))) diel(K, pt(s0), pt(s1), o, g, e0, e1, j); d += l } },
    tujaF: (K, F, u, n, h = 2.4, r = .5, k = '#48602f') => { const p = F ? K.bod(F, u, n) : [u, n]; tuja(K, p[0], p[1], r, h, k) }
  };

D(2, 49.204826, 18.694087, { lo: 1, z: .75, v: [2.4, 3.2], k: '#cdac86', soc: [.02, '#a8604a', 'te'], ram: '#e4e6e4', str: '#a5706a', kr: '#4f5a50', lem: '#46524a', zl: '#5a5f5c',
    s: { 1: ['t25.5:1.92x1.22@.06 t85:2.02x1.22@.06', 't25.5:1.92x1.39@.41 t85:2.02x1.39@.41', 't52:2x1.25@.29'], 0: ['v30 d72', 'o25 d72'], 2: ['o30 o70', 'o30 o70'], 3: ['o30 o70', 'o30 o70', 'o50'] },
    r: [{ e: 1, h: 3.75, poz: false, pv: [.2, .22], os: .7, ov: .85, kom: [[.5, .4]] }], vch: [{ e: 0, u: 30, zab: '#5b5f63', str: '#8a5f58' }], zv: [1],
    x: (K, y, H, S) => {
      const F = K.F(1), o = y - .75, sk = '#a9b0a4', ra = '#c3cac4';
      for (const u of [1.1, F.l - 1.1]) K.kv('vn', F, u - .09, u + .09, H + .5, H + .72, 0, .65, '#46524a');      // väznice
      for (const u of [.2, .5]) K.kv('vn', F, u - .12, u + .12, o + 3.85, o + 4.05, 0, .02, '#d9dcda');      // tabuľky s číslom
      // skleník
      const a = -.35, b = 1.65, m = .65, n0 = 3, n1 = 7.1, e = o + .97, t = o + 1.9;
      K.kv('v', F, a, b, o - .6, e, n0, n1, sk);
      sedlo(K, F, [a, b], [n0, n1], e, t - e, { k: sk, l: 'v', st: sk, kr: sk, lem: ra, poz: false, os: .03, ov: .03 });
      for (const u of [a, m, b]) K.tyc(P(F, u, o, n1 + .02), P(F, u, u === m ? t : e, n1 + .02), .025, ra, 'vn');
      for (let i = 0; i < 5; i++) { const n = n0 + (n1 - n0) * i / 4; K.tyc(P(F, b + .02, o, n), P(F, b + .02, e, n), .025, ra, 'vn') }
      K.tyc(P(F, a, e, n1 + .03), P(F, b, e, n1 + .03), .03, ra, 'vn');
      // nádrž a kompostér
      K.kv('v', F, 5.9, 7, o, o + 1.1, 1, 2, '#d5d8d6'); K.kv('v', F, 9.4, 10.5, o, o + 1.05, 1, 2, '#2b2d2f');
      for (let i = 0; i < 8; i++) MAL.tujaF(K, F, -4.3, 1 + i * 1.55, 3.8, 1, '#263f20');      // tuje na hranici
      MAL.strom(K, F, 6.9, 3.6, 4.5, 2.4, '#48602c')
    } }, { t: 'lat', r: 3.7, k: '#8f4a34', w: .07, md: .055, h: 1.2, m: [.45, '#8b877c', 'ka', '#7d7a70'], s: 0 });
D(4, 49.205059, 18.694084, { lo: 1, z: .75, v: [4], k: '#d0b8a2', soc: [.02, '#a87c66', 'te'], ram: '#7a4426', str: '#a0a5a5', kr: '#7a4a38', lem: '#6d6f6e', zl: '#c9cccd',
    s: { 1: ['d24.5:1.9x1.47@1.28 d87:1.87x1.47@1.28 p26:.8x.44@-.46 p87.5:.77x.44@-.46'], 0: ['v40 o75:1.5x1.4@1.28'], 2: ['o30:1.5x1.4@1.28 o70:1.5x1.4@1.28'], 3: ['o50:1.5x1.4@1.28'] },
    r: [{ e: 1, h: 3.75, hb: 1, ov: .8, kom: [[.5, .4, .3]] }], vch: [{ e: 0, u: 40, zab: '#8d9296', str: '#b4b8b8', st: 'p' }], zv: [1],
    x: (K, y, H, S) => {
      const F = K.F(1), o = y - .75;
      K.vik(F, 4.77, H + 1.3, .95, .05, -1.85, 1, { t: 'sed', k: '#4e5557', rk: '#b4b8b8', r: .75 });      // trojuholníkový vikier
      MAL.satelit(K, F, 4.75, o + 2.7);
      for (const h of [3.3, 3.55]) K.kv('vn', F, .12, .36, o + h - .1, o + h + .1, 0, .02, '#cfd3d6');      // tabuľky s číslom
      K.tyc(P(F, 3.6, H + 2, -3.6), P(F, 3.6, H + 3.4, -3.6), .035, '#4a4c4e', 'vn');      // stožiar prípojky
      MAL.krik(K, F, 6, .9, 1.1, .55, '#46632c'); MAL.krik(K, F, 10.7, .8, 1.6, .75, '#3a5426');
      // drevená kôlnička vľavo
      const L = S.F(17.5, 17.2), g = S.y(17.5, 17.2);
      K.kv('dr', L, -1.3, 1.1, g - .2, g + 1.8, -1.6, 0, '#7d6450');
      sedlo(K, L, [-1.3, 1.1], [-1.6, 0], g + 1.8, .75, { k: '#8a5a48', l: 'sk', st: '#7d6450', kr: '#6a4a3a', lem: '#6a4a3a', poz: false, os: .25, ov: .25 });
      MAL.krik(K, 0, ...S(35.5, 6.1), .75, .28, '#d79ab0'); MAL.krik(K, 0, ...S(17, 6.6), .8, .3, '#b8507e')      // pivónie
    } }, [{ t: 'lat', r: 5.5, od: 24, k: '#74817d', w: .11, md: .12, h: 1.2, m: [.08, '#77736c', 'v'] }, { t: 'lat', r: 5.7, od: 0, do: 24, k: '#a04a40', w: .09, md: .08, h: 1.55, m: [.1, '#8f8b84', 'v'] }]);
  D(6, 49.205283, 18.694106, { lo: 1, z: 1.6, v: [3.3], k: '#c0aa96', soc: 0, ram: '#8a4f2c', dv: '#6b4128', str: '#5f5150', l: 'sk', kr: '#4a3a34', lem: '#3f3330', zl: '#4a3a34',
    s: { 5: ['o47.5:1.5x1.5@.94/2', 'm40:.46x.56@1.16/1 m63.5:.46x.56@1.16/1'], 0: ['m49.5:.5x.5@1.4/1 m67.5:.5x.5@1.4/1 m85:.5x.5@1.4/1'], 4: ['o14:1.2x1.3@.9 v30 o44:1.2x1.3@.9 o62:1.2x1.3@.9 o84:1.2x1.3@.9'], 1: ['m30 m70'], 3: [''], 2: [''] },
    r: [{ e: 0, u: [null, null], n: [-6.7, null], h: 2.6, poz: true, ov: .6, os: [.6, .5], pv: [0, 1], kom: [[.77, .7, .3, '#a59c90']] }, { e: 0, u: [19.4, null], n: [null, -3.35], h: 2.6, poz: false, ov: .6, os: [.5, 0], k: '#86604c' }],
    zv: [5],
    x: (K, y, H, S) => {
      const F = K.F(3), A = K.F(5), B = K.F(4), k = '#a8977c';
      // otvorená kôlňa: tmavé vnútro, latky a murované stĺpiky
      for (const [a, b] of [[0, 47], [54, 93]]) {
        const u1 = PC(F, a), u0 = PC(F, b);
        K.kv('v', F, u0, u1, y + .7, y + 2.85, 0, .03, '#1d1612'); K.kv('dr', F, u0, u1, y, y + .7, 0, .06, '#5b442d');
        for (let u = u0 + .35; u < u1 - .1; u += .7) K.kv('vn', F, u - .06, u + .06, y + .7, y + 2.85, .03, .07, '#4a3524')
      }
      for (const [a, b] of [[47, 54], [93, 100]]) K.kv('om', F, PC(F, b), PC(F, a), y - .3, H - .25, 0, .1, k);
      K.kv('dr', F, 0, F.l, y + 2.85, y + 3.1, 0, .1, '#5b442d');
      K.kv('vn', A, 2.72, 4.3, y + .86, y + .92, 0, .1, '#8a4f2c');
      naStene(K, A, PC(A, 41), y - 1.25, .55, .45, '#3a2f28', 1, .01);
      MAL.satelit(K, B, 3.3, y + 1.8);
      // veľký ker pred pravým rohom a zeleň pri severnej stene
      MAL.strom(K, 0, ...S(53.5, 5.3), 5.5, 1.9, '#6f8f2a'); MAL.krik(K, 0, ...S(49.5, 5.1), 1.9, .85, '#6f8f2a');
      const G = K.F(0); MAL.krik(K, G, 18.5, 1.6, 2.2, 1.5, '#3f5a26'); MAL.krik(K, G, 21.5, 1.8, 2.4, 1.5, '#3f5a26');
      const L = S.F(71.5, 4.5), yl = S.y(71.5, 4.5) + 1.05; K.kv('vn', L, -.17, .17, yl, yl + .28, 0, .04, '#d8d6cf'); K.pis(L, 0, yl + .05, .05, .18, '172', { k: '#2a2a2a', hl: 0 })
    } }, { t: 'lat', r: 4.4, k: '#8a3428', w: .06, md: .09, h: 1.3, m: [.35, '#8f8b84', 'v'], br: [[74, 1.1, '#8a3428', 'lat', 1.3]] });
  D(8, 49.205478, 18.694056, { lo: 1, z: 1.12, v: [3.96], k: '#dfc297', soc: [.02, '#94402f', 'te'], ram: '#2f3336', dv: '#5b4636', str: '#8a5040', l: 'sk', kr: '#4a3d36', lem: '#5a4a42', zl: '#6d767a', zv: [2],
    s: { 2: ['o30:1.58x1.45@1.03/3 o75.5:1.58x1.45@1.03/3 p30:.75x.53@-.71 p76:.77x.54@-.71'], 1: ['v35:1x2.1 o70:1.4x1.45@1.03'], 3: ['o30:1.4x1.45@1.03 o70:1.4x1.45@1.03'], 0: ['o35:1.2x1.3@1.1'] },
    r: [{ e: 2, h: 3.5, poz: false, hb: 1, ov: .8, kom: [[.56, .52, .7, '#9a9588']] }],
    vch: [{ e: 1, u: 35, zab: '#5b5f63' }],
    x: (K, y, H, S) => {
      const F = K.F(2);
      for (const p of [30, 75.5]) { const u = PC(F, p); K.kv('vn', F, u - .8, u + .8, y + 2.38, y + 2.53, 0, .06, '#6b4a38'); K.kv('vn', F, u - .84, u + .84, y + .97, y + 1.03, 0, .1, '#4a4038') }
      K.kv('vn', F, 8.38, 8.62, y - .72, y - .42, 0, .04, '#a9a59a');      // dvierka v sokli
      // elektrická skriňa pri plote, chodník, smetiak a pivónie
      const L = S.F(43, 5.3), yl = S.y(43, 5.3); K.kv('v', L, -.6, .6, yl - .1, yl + 1.45, -.2, .2, '#8d9a9e'); K.kv('vn', L, -.01, .01, yl + .1, yl + 1.35, .2, .21, '#6a7579'); K.kv('vn', L, -.4, -.25, yl + .8, yl + 1, .2, .21, '#e0a52a');
      MAL.plocha(K, F, [[-.3, 4.8], [-1.3, 4.8], [-1.3, 0], [-.3, 0]], '#a8a396', 'dl');
      const [bx, bz] = S(79, 4.1), by = S.y(79, 4.1); K.tyc([bx, by, bz], [bx, by + .85, bz], .25, '#a9b0b2', 'v'); K.tyc([bx, by + .85, bz], [bx, by + .92, bz], .29, '#8f979a', 'v');
      MAL.krik(K, 0, ...S(62, 7.6), 1.1, .65, '#a03f6c'); MAL.krik(K, 0, ...S(59.5, 7), .9, .5, '#d9d6cc'); MAL.krik(K, 0, ...S(84, 7.4), 1.1, .6, '#a03f6c'); MAL.krik(K, 0, ...S(46, 8.5), .9, .5, '#a8406c')
    } }, { t: 'ple', r: 4.6, k: '#5e4a42', h: 1, m: [.7, '#a39a88', 'ka', '#a19c90'], s: ['#6e4c40', 'v', 1.75, 3, .04] });
  D(10, 49.205669, 18.694005, { lo: 1, z: .85, v: [3.85], k: '#dfae62', soc: [.02, '#a8604a', 'te'], ram: '#8a5a3a', dv: '#8a5a3a', str: '#a85a52', l: 'sk', kr: '#8a4a40', lem: '#8a3f38', zl: '#9a4a42', zv: [0],
    s: { 0: ['h22.7:1.2x1.38@1.13/1 h75:1.22x1.38@1.13/1 p26:1.05x.46@-.68 p74:.9x.44@-.67'], 1: ['o25:1x1.2@1.2'], 3: ['v40 o75:1.2x1.38@1.13'] },
    r: [{ e: 0, h: 3.45, hb: 1, ov: .8, kom: [[.47, .5, .85, '#9a4a40']], sv: { 1: [[.62, .72, .4, .3]] } }],
    vch: [{ e: 3, u: 40, zab: '#9a4038' }],
    x: (K, y, H, S) => {
      const F = K.F(0), g = y - .85;
      K.tyc(P(F, 2.76, H, -1.5), P(F, 2.76, H + 2.1, -1.5), .025, '#7a5a50', 'vn');      // stožiar prípojky na streche
      K.kv('vn', F, 2.6, 2.92, H + 1.95, H + 2.0, -1.53, -1.47, '#5a4a45');
      for (const h of [2.92, 3.17]) K.kv('vn', F, .43, .66, g + h - .1, g + h + .1, 0, .02, '#dfe0de');      // číslo domu
      MAL.svetlo(K, F, .3, g + 3.5);
      MAL.tujaF(K, F, 5.15, 1.7, 5.5, 1.6, '#3c5a34');
      const B = S.F(62.7, 4.55), b = S.y(62.7, 4.55); K.kv('v', B, -.28, .28, b, b + 1.2, -.15, .12, '#dfe0dc'); K.kv('vn', B, -.08, .08, b + .85, b + .95, .12, .125, '#4a4d4c');      // elektrická skriňa
      for (const p of [43.5, 52, 60, 68.7, 78]) { const Q = S.F(p, 4.8), q = S.y(p, 4.8); for (const d of [-.1, .1]) K.kv('v', Q, d - .04, d + .04, q, q + 1.45, -.04, .04, '#a8584c') }      // dvojité stĺpiky
      for (const p of [45, 50, 55, 58]) MAL.krik(K, 0, ...S(p, 4.5), .55, .45, '#567238');
      for (const p of [44, 49]) MAL.krik(K, 0, ...S(p, 6), 1.3, .7, '#4d6b35')
    } }, { t: 'ple', r: 4.8, k: '#7d8a78', h: .9, m: [.5, '#8f8b84', 'v'], br: [[85, 2.6, '#a8483e', 'dos', 1.45]] });
  D(12, 49.205862, 18.693971, { lo: 1, z: 1.32, v: [2.93, 1.45], k: '#cc8570', k1: '#e6cc92', soc: [.01, '#b04a36'], ram: '#f0f0ee', dv: BI, str: '#5a3a36', l: 'sk', kr: '#4a3a36', lem: '#3d2f2b', zl: '#4a3a34', sam: ['#c98a78', .13], zv: [1],
    s: { 1: ['o30:1.68x1.36@1/2 o72:1.68x1.36@1/2 p72:.48x.34@-.48', '', 'o34:.82x1.1@-.27/1 o66:.82x1.1@-.27/1'], 0: ['v60 o25', ''], 2: ['m55:.6x.55@1.75', 'm55:.6x.6@.4'], 3: ['', ''], 4: ['', ''], 5: ['', ''] },
    r: [{ e: 1, n: [-7.9, 0], h: 2.25, poz: false, ov: 1.2, os: [0, .8], kom: [[.5, .42, .7, '#cfcac0']] }],
    vch: [{ e: 0, u: 60, zab: '#3a3f42' }],
    x: (K, y, H, S) => {
      const F = K.F(1), g = y - 1.32, W = K.F(4), V = K.F(3), z = '#e3c98c', T = '#c9ac80', d = '#2a2d2f';
      K.stena(W, 0, W.l, H, H + 1.77, [], 'om', zmier('#cc8570'));
      const o = P(V, 0, 0, 1), i = P(V, 0, 0, 0), s = .57, q0 = H + .12, n1 = -7.85, n2 = -11.9, L = F.l;      // zadná užšia časť pod tým istým hrebeňom
      K.sikma('om', P(V, 0, H, 0), P(V, V.l, H, 0), P(V, V.l, H + 1.77, 0), P(V, V.l - .85, H + 2.25, 0), [o[0] - i[0], 0, o[2] - i[2]], zmier('#cc8570'));
      K.sikma('sk', P(F, L + 1.2, q0 - 1.2 * s, n1), P(F, L + 1.2, q0 - 1.2 * s, n2), P(F, L / 2, q0 + 2.25, n2), P(F, L / 2, q0 + 2.25, n1), [0, 1, 0], '#5a3a36');
      K.sikma('sk', P(F, 2.3, q0 + 2.3 * s, n1), P(F, 2.3, q0 + 2.3 * s, n2), P(F, L / 2, q0 + 2.25, n2), P(F, L / 2, q0 + 2.25, n1), [0, 1, 0], '#5a3a36');
      for (const p of [34, 66]) { const u = PC(F, p), a = H - .27, b = a + 1.1;      // žlté orámovanie okien v štíte
        K.kv('vn', F, u - .55, u - .41, a - .12, b + .13, 0, .06, z); K.kv('vn', F, u + .41, u + .55, a - .12, b + .13, 0, .06, z); K.kv('vn', F, u - .41, u + .41, b, b + .13, 0, .06, z); K.kv('vn', F, u - .55, u + .55, a - .1, a, 0, .1, '#e8e8e4') }
      K.pis(F, .79, g + 3.39, .03, .2, '165', { k: '#3a3230', hl: 0 });
      MAL.satelit(K, K.F(0), K.F(0).l - .5, g + 3.8);
      for (const [p, w] of [[5.5, .5], [24.3, .55], [42.6, .96], [57, .56]]) { const Q = S.F(p, 5.7), q = S.y(p, 5.7); K.kv('te', Q, -w / 2, w / 2, q, q + 1.72, -.25, .25, T); K.kv('v', Q, -w / 2 - .04, w / 2 + .04, q + 1.72, q + 1.79, -.29, .29, '#b39a74') }      // murované stĺpy
      const M = S.F(42.6, 5.45), m = S.y(42.6, 5.7) + 1.1; K.kv('v', M, -.21, .21, m, m + .46, 0, .14, '#3f2f28'); K.kv('vn', M, -.15, .15, m + .33, m + .37, .14, .145, '#8a7a70');
      const N = S.F(57, 5.45), n = S.y(57, 5.7); K.kv('vn', N, -.14, .14, n + 1.3, n + 1.54, 0, .02, '#e8e9ea'); K.kv('vn', N, -.14, .14, n + 1.05, n + 1.28, 0, .02, '#d9484a');
      K.pis(N, 0, n + 1.42, .03, .13, '165', { k: '#26282a', hl: 0 }); K.pis(N, 0, n + 1.165, .03, .13, '12', { k: '#ffffff', hl: 0 });
      for (const [p, c, v] of [[30.4, '#3f6b3c', '#4f7f48'], [36.3, '#26292b', '#33373a']]) { const B = S.F(p, 5.2), b = S.y(p, 5.2); K.kv('v', B, -.25, .25, b + .05, b + .95, -.25, .25, c); K.kv('v', B, -.28, .28, b + .95, b + 1.03, -.28, .3, v) }      // smetiaky
      MAL.krik(K, 0, ...S(6, 7.3), 2.3, .8, '#4d6b35'); MAL.krik(K, 0, ...S(18, 7), 1.9, .65, '#55753a'); MAL.krik(K, 0, ...S(35, 7), 1.2, .5, '#7d9268'); MAL.strom(K, 0, ...S(92, 15), 4.6, 2, '#55703f')
    } }, [{ t: 'tyc', r: 5.7, od: 0, do: 24, k: '#2a2d2f', h: .75, m: [.9, '#c9ac80', 'te', '#b39a74'] }, { t: 'tyc', r: 5.7, od: 25, do: 40, k: '#2a2d2f', h: 1.55, m: [.1, '#9a9488', 'v'] }, { t: 'tyc', r: 5.7, od: 46, do: 100, k: '#2a2d2f', h: 1.5, m: [.08, '#9a9488', 'v'], br: [[50.8, .95, '#2a2d2f', 'tyc', 1.55]] }]);
D(14, 49.205891, 18.694136, { lo: 1, z: .75, v: [3.1], k: '#d9cfc0', str: '#8f4a55', kr: '#6a4a44', lem: '#5a4a48', zl: '#6d6f70',
    s: { 0: ['v14 m28'], 4: ['o28 o70'], 3: ['o50'], 2: ['m25 m50 m80'] },
    // západ sedlo ako pri dome 12, stred sivá plochá strecha, východ svetlá plochá; vpredu nižší prístavok
    r: [{ e: 2, u: [0, 3.5], h: 2.5, poz: true, ap: .45, os: [.1, .1], ov: .3 }, { e: 2, t: 'plocha', u: [3.5, 8.8], dy: .15, k: '#a3a5a3' }, { e: 2, t: 'plocha', u: [8.8, 15.9], k: '#d5d2cc' },
      { e: 0, t: 'pult', hs: 'n0', u: [0, 5.3], n: [0, 2.6], dy: -1.1, h: .5, k: '#8d8f94', l: 'fa' }],
    x: (K, y, H) => { const F = K.F(0); K.kv('v', F, .1, 5.2, y - .9, H - 1.1, 0, 2.4, '#d9cfc0'); naStene(K, F, 2.6, y + .8, 1.4, 1, '#e4e6e4', 2, 2.41) } });
  D(16, 49.206, 18.693933, { lo: 1, z: .08, v: [4.6], k: '#e6e8ec', soc: [.3, '#cfd0dc'], ram: '#f2f3f4', dv: '#f2f3f4', gar: '#da3f42', s: { 0: ['w48:1.85x2.15 o48:1.8x.86@2.27/1'], 6: ['g49:3.45x3.3'], 1: ['o25 o60'], 2: [''], 3: [''], 4: ['o50'], 5: [''], 7: [''] }, r: [],
    x: (K, y, H, S) => {
      K.atika(K.p, H, .3, '#e6e8ec', '#77787a', '#5a6064');
      const F = K.F(0), G = K.F(6), g = y - .08, t = '#2b3034', c = PC(F, 22.5), r = '#d2383c';
      K.kv('v', F, c - .07, c + .07, g + 3.35, g + 4.58, 0, .08, t); K.kv('v', F, c - .4, c + .4, g + 4.08, g + 4.22, 0, .08, t);      // kríž
      const a = PC(F, 71), b = PC(F, 25); K.kv('v', F, a, b, g + 3.5, g + 3.59, 0, .6, '#4a5257');      // strieška
      for (const u of [a + .06, b - .06]) K.tyc(P(F, u, g + 2.95, .03), P(F, u, g + 3.5, .55), .025, t, 'vn');
      K.pis(F, PC(F, 49), g + 3.9, .04, .25, 'DOM SMÚTKU', { k: t, hl: 0 }); K.pis(G, PC(G, 49), g + 3.8, .04, .27, 'HASIČSKÁ ZBROJNICA', { k: t, hl: 0 });
      for (const p of [17, 82]) { const u = PC(F, p); K.kv('vn', F, u - .03, u + .03, g + 2.95, g + 3.2, 0, .12, t); K.kv('vn', F, u - .1, u + .1, g + 2.88, g + 2.98, .04, .24, t) }      // lampy
      MAL.skrinka(K, F, PC(F, 16), g + 1.17, .46, .68, 0, '#a9adb0');
      K.kv('vn', F, PC(F, 97), PC(F, 68), g + 1.05, g + 1.5, 0, .02, '#f6f6f6'); K.pis(F, PC(F, 82.5), g + 1.34, .03, .17, 'ZÁKAZ PARKOVAŤ', { k: '#c8383c', hl: 0 });
      K.kv('vn', F, PC(F, 86), PC(F, 80), g + .75, g + .9, 0, .03, '#b9bcc0');
      K.kv('vn', G, PC(G, 97), PC(G, 84), g + 3.03, g + 3.37, 0, .02, r); K.kv('vn', G, PC(G, 94.5), PC(G, 85.5), g + 2.25, g + 2.8, 0, .02, r); K.kv('vn', G, PC(G, 92), PC(G, 88), g + 2.42, g + 2.63, .02, .025, '#f0d8d8');
      K.kv('vn', G, PC(G, 49) - .02, PC(G, 49) + .02, g + .1, g + 3.35, 0, .01, '#a82e32');
      MAL.plocha(K, F, [[0, 0], [7.9, 0], [7.9, 3.6], [0, 3.6]], '#a9a59f', 'dl'); MAL.plocha(K, G, [[-.2, 0], [5.45, 0], [5.45, 4.8], [-.2, 4.8]], '#b3b1ac', 'dl');
      MAL.plotik(K, F, [[5.85, -.3], [8.1, -.3]], { t: 'lat', h: 1, k: '#b9c4b4', m: [.55, '#e2e3e6', 'v'] });      // škôlkarsky plot vľavo
      MAL.plotik(K, F, [[8.1, -.3], [13.5, -.3]], { t: 'lat', h: 1.5, k: '#6f9a78' });
      MAL.tujaF(K, F, 7, -11, 14, 2.6, '#3f5a3a')
    } });
  D('skolka', 49.206152, 18.694544, { lo: 1, z: 1.2, v: [3.1, 3.1, 3], k: '#e6dccb', soc: [1.1, '#a39b90'], ram: '#f0f0ee', dv: '#5a6068', str: '#646975', l: 'fa', kr: '#e4e2dc', lem: '#e4e2dc', zl: 0,
    s: { 0: ['d18 d50 d82', 'd18 d50 d82', 'd18 d50 d82'], 1: ['d50', 'd50', 'd50'], 2: ['d7 w20 d33 d46 d59 d72 d85 d95', 'd7 d20 d33 d46 d59 d72 d85 d95', 'd7 d20 d33 d46 d59 d72 d85 d95'], 3: ['', '', ''],
      4: ['v35 o75', 'x', 'x'], 5: ['d15 d38 d62 d85', 'x', 'x'], 6: ['d25 d70', 'x', 'x'], 7: ['o50', 'x', 'x'], 8: ['d15 d38 d62 d85', 'd15 d38 d62 d85', 'd15 d38 d62 d85'], 9: ['', '', ''] },
    r: [{ e: 2, t: 'plocha', u: [0, 24.9], n: [-12.5, 0], ov: 0, os: 0 }, { e: 0, t: 'plocha', u: [0, 10.3], n: [-3.2, 0], ov: 0, os: 0 }, { e: 5, t: 'plocha', f: 1, u: [0, 14], n: [-9.95, 0], ov: 0, os: 0 }],
    x: (K, y, H) => {
      const k = zmier('#e6dccb'), A = K.F(3), B = K.F(8), y1 = y + 3.1, b = '#e9e7e1';
      const J = 4.8 + 7.9, Z = -2.1;      // roh vyššej časti nad nízkym krídlom
      K.stena(A, 4.8, J, y1, H, [], 'om', k); K.stena(B, Z, 0, y1, H, [], 'om', k);
      for (const f of [1, 2]) for (const u of [6.9, 10.4]) naStene(K, A, u, y + f * 3.1 + .9, 1.5, 1.5, '#f0f0ee', 2, .01);
      const at = (F, u0, u1, h) => K.kv('v', F, u0, u1, h - .1, h + .5, -.35, .08, b);      // svetlá atika
      for (const i of [0, 1, 2, 9]) at(K.F(i), 0, K.F(i).l, H);
      at(A, 0, J, H); at(B, Z, B.l, H);
      for (const i of [4, 5, 6, 7]) at(K.F(i), 0, K.F(i).l, y1);
      for (const [i, u1, n, h] of [[2, K.F(2).l, -12.4, H], [0, K.F(0).l, -3.3, H], [5, 14, -9.9, y1]]) K.kv('v', K.F(i), .1, u1 - .1, h, h + .4, n, -.1, '#6c717d');      // tmavá krytina
      const F = K.F(2), L = F.l;      // presklený prístrešok vľavo na južnej strane
      K.sikma('fa', P(F, L - 7.2, y + 2.5, 2.6), P(F, L + .6, y + 2.5, 2.6), P(F, L + .6, y + 2.85, 0), P(F, L - 7.2, y + 2.85, 0), [0, 1, 0], '#c3c2c6');
      for (const u of [L - 7.1, L - 4.5, L - 2, L + .5]) K.kv('v', F, u - .05, u + .05, y - 1.2, y + 2.5, 2.45, 2.55, '#8a8d92');
      for (const [u, n] of [[5.5, -4.5], [12, -7], [17.5, -3.5]]) K.kv('vn', F, u - .15, u + .15, H, H + .6, n - .15, n + .15, '#9a9ca0')      // vetracie komínky
    } });
  D(24, 49.20649, 18.693338, { lo: 1, z: 1.2, v: [3.75], k: '#c9a76e', soc: 0, ram: '#4a3026', dv: '#6b3a2a', str: '#6a5448', l: 'sk', kr: '#4f4038', lem: '#4a3a32', zl: '#5a4a40',
    s: { 0: ['o30:.9x1.3@.9/2'], 1: ['v28.5:1.2x2.3 o70.5:1x1.55@.8/2'], 2: [''], 3: ['o50:1x1.4@.9/2'] },
    r: [{ e: 0, h: 2.15, poz: false, os: [0, .35], ov: .75 }],
    x: (K, y, H, S) => {
      const F = K.F(0), G = K.F(1), n0 = y - 1.2, L = F.l, W = G.l;
      for (const a of [1.96, 2.73]) K.kv('vn', F, L - a - .21, L - a, n0 + 5.05, n0 + 5.3, 0, .02, '#231d19');      // vetracie otvory v štíte
      K.kv('vn', F, .1, L - 1.8, n0 + 4.86, n0 + 4.93, 0, .05, '#b0946c');      // rímsa
      for (const [f, a, b, c, d, k] of [[F, L - .8, L - .05, 3.4, 4.7, '#b3a184'], [F, L - 3.6, L - 1.1, 4, 4.75, '#b9a684'], [G, .05, .3, 1.7, 4.2, '#ddc9a4'], [G, .3, 3.4, 1.62, 1.85, '#c2ae92'], [F, L - 1.4, L - .05, 1.62, 2, '#c2ae92']]) K.kv('vn', f, a, b, n0 + c, n0 + d, 0, .012, k);      // vyblednutá omietka
      for (const [f, a, b, c] of [[G, .5, 2.1, 1.62], [G, 2.1, 3, 1.5], [F, L - 1.7, L - .1, 1.6]]) K.kv('te', f, a, b, n0 + c - .4, n0 + c, 0, .02, '#b5654a');      // odkryté tehly
      K.kv('vn', G, W - .75, W - .3, n0 + 1.65, n0 + 2.1, 0, .12, '#4c5040');
      K.tyc(P(G, 2.7, H - .5, .6), P(G, 2.7, H + .85, .6), .03, '#5c5a50', 'vn'); K.tyc(P(G, 2.45, H + .7, .6), P(G, 2.95, H + .7, .6), .02, '#5c5a50', 'vn');      // stožiarik na odkvape
      for (const [p, m, h] of [[-110, 6, 1.9], [-38, 7, 1.9], [30, 7.4, 1.8]]) { const [a, b] = S(p, m), t = S.y(p, m); K.tyc([a, t - .2, b], [a, t + h, b], .045, '#6b4538', 'v') }      // hrdzavé stĺpiky
      MAL.tujaF(K, F, .3, 1.9, 10, 2.3, '#40533a');      // smrek pred štítom
      MAL.krik(K, G, W - 3.4, .7, 1.7, .55, '#76903e'); MAL.krik(K, F, L - 2.6, 1, 1.2, .9, '#5f7a3a'); MAL.krik(K, F, L - 1, 1.3, .9, .8, '#6a843f');
      MAL.krik(K, 0, ...S(-150, 9), 1.7, 1.4, '#566f35')
    } });
  D('24b', 49.206567, 18.693336, { lo: 1, z: .15, v: [3.7], k: '#c9a76e', soc: 0, ram: '#4a3026', dv: '#6b3a2a', str: '#6a5448', l: 'sk', kr: '#4f4038', lem: '#4a3a32', zl: '#5a4a40',
    s: { 0: ['v16:1.1x2.15 v45.6:1.1x2.15 o71:.95x1.5@.8/2 o91.5:.95x1.5@.8/2'], 1: ['', 'm50:.5x.6@.5'], 2: ['o50:1x1.4@.9/2'], 3: [''] },
    r: [{ e: 3, u: [0, 6.3], h: 2.15, poz: false, os: [.4, 0], ov: .75 }],
    x: (K, y, H) => {
      const G = K.F(0);
      K.tyc(P(G, 2.2, H - .3, .4), P(G, 2.2, H + 1.9, .4), .035, '#6a6c62', 'vn');      // stožiar na streche
      K.kv('te', G, 4.2, 5.6, y - .15, y + .3, 0, .02, '#b5654a'); K.kv('vn', G, .1, 3.8, y + .3, y + .55, 0, .012, '#c2ae92')      // tehly a vyblednutý spodok
    } });
  D(26, 49.207022, 18.693046, { lo: 1, z: .6, v: [2.7, 2.2], k: '#e2d8c6', soc: [.5, '#a59c90'], ram: '#e8e6e0', dv: '#6a4a38', str: '#6e4658', l: 'sk', kr: '#5a3a30', lem: '#4a2c38', zl: '#4a2c38',
    s: { 0: ['', ''], 1: ['o20 m50 o80', 'o20 o50 o80'], 2: ['o25 o70', 'o25 o70'], 3: ['v13 d45 d80', 'o15 d45 d80'] },
    r: [{ e: 3, t: 'pult', hs: 'n0', h: 3.1, ov: .8, os: [.9, 0] }],
    x: (K, y, H) => {
      const F = K.F(3), L = F.l, a = L - 2.2, b = L - .3;
      komin(K, F, 4.2, -1.4, H, H + 1.48, '#a08478', .6);
      K.sikma('fa', P(F, a, y + 2.4, 3.5), P(F, b, y + 2.4, 3.5), P(F, b, y + 2.75, 0), P(F, a, y + 2.75, 0), [0, 1, 0], '#7f93a8');      // prístrešok nad vchodom
      for (const u of [a + .1, b - .1]) K.kv('v', F, u - .05, u + .05, y - .8, y + 2.4, 3.3, 3.4, '#6a6e74');
      K.kv('dl', F, a, b, y - .8, y - .05, 0, 1.3, '#a8a49c')
    } });
  // krajný dom radovky, z ulice ho nevidno: podľa satelitu pultová strecha vysoká na severe
  D(28, 49.207022, 18.692937, { lo: 1, z: .4, v: [2.7, 2.5], k: '#e2d8c6', soc: [.35, '#a59c90'], ram: '#e8e6e0', str: '#6e4658', l: 'sk', kr: '#5a3a30', lem: '#4a2c38', zl: '#4a2c38', zv: [1],
    s: { 1: ['b28 o68:1.6x1.35@.9/2', 'o28:1.4x1.35@.9/2 o70:1.4x1.35@.9/2'], 2: ['o30:1.2x1.3@.9', 'o30:1.2x1.3@.9 o68:1.2x1.3@.9'], 3: ['v30 o70:1.2x1.2@1', 'o30:1.2x1.3@.9/2 o70:1.2x1.3@.9/2'] },
    r: [{ e: 1, t: 'pult', hs: 'n0', h: 3.1, ov: .8, os: [0, .7] }],
    x: (K, y, H) => {
      const F = K.F(1), v = n => H + 3.1 * -n / 11.4;      // výška strechy v hĺbke n
      komin(K, F, 3.8, -1.4, v(-1.4) - .3, v(-1.4) + 1.1, '#a08478', .6);
      komin(K, F, .5, -6.2, v(-6.2) - .3, v(-6.2) + 1, '#a08478', .5);
    } });
  D(32, 49.206703, 18.692039, { p: [[6690.9, 3137.1], [6707.3, 3143.5], [6703.8, 3153.2], [6694.4, 3149.4], [6695.8, 3146], [6688.5, 3143.1]], lo: 1, z: 1.2, v: [3.5], k: '#b29f96', soc: 0, ram: '#8a5a38', dv: '#7a4a2c', str: '#a3a8a6', kr: '#5a3a30', lem: '#4a342c', zl: '#4a342c', zv: [2],
    s: { 2: ['o17:2.35x1.15@1.2/3 v38:1.05x2.05'], 1: ['o26.8:1.6x1.2@1.15/2 o72.3:1.65x1.2@1.15/2 p32:1x.28@-.5'], 0: ['m43:.6x.65@1.9 m51.5:.5x.65@1.9 m67.5:1.1x.6@1.9 m88:1.3x.6@1.9'], 3: ['o50:1.1x1.2@1.15'], 4: ['o25:1.5x1.2@1.15/2 o75:1.5x1.2@1.15/2'], 5: ['o50:1.4x1.2@1.15/2'] },
    r: [{ e: 2, u: [0, 10.1], n: [-10.3, 0], h: 3.4, poz: true, hb: 1, ov: .8, os: [.8, .8] },
      { e: 4, u: [-4.5, null], n: [-6.5, 0], h: 2.1, poz: true, ov: .7, os: [0, .5] },
      { e: 1, u: [3.1, 7.5], n: [-5, 0], dy: 2.4, h: .75, poz: false, hb: 1, ov: .6, os: [0, .6] }],
    x: (K, y, H, S) => {
      const F = K.F(2), G = K.F(1), l = G.l, k = zmier('#b29f96'), pas = zmier('#998175'), hn = '#6b3a30', sv = '#cfc6b2', y0 = y - 1.2;
      // vikier nad stenou 1: čelo, plechové boky, okno
      K.stena(G, 3.1, 7.5, H - .1, H + 2.45, [], 'om', k);
      K.kv('fa', G, 3.02, 3.14, H - .2, H + 2.42, -4.6, .35, '#a3a8a6'); K.kv('fa', G, 7.46, 7.58, H - .2, H + 2.42, -4.6, .35, '#a3a8a6');
      K.kv('vn', G, 2.99, 3.17, H - .2, H + 2.42, .35, .39, '#4a342c'); K.kv('vn', G, 7.43, 7.61, H - .2, H + 2.42, .35, .39, '#4a342c');
      naStene(K, G, 5.3, H + .75, 1.3, 1.2, '#8a5a38', 2, .02);
      // tmavší pás medzi oknami
      for (const [a, b] of [[0, 19], [34.8, 64], [80.6, 100]]) K.kv('om', G, l * (1 - b / 100), l * (1 - a / 100), y0 + 2.28, y0 + 3.63, 0, .015, pas);
      // presklená strieška nad vchodom
      komin(K, F, 4.3, -5.4, H + 2.7, H + 3.9, '#8f8b80', .5);
      const c0 = 3.5, c1 = 9.9;
      K.sikma('v', P(F, c0, H - .6, .02), P(F, c1, H - .6, .02), P(F, c1, H - .92, 1.4), P(F, c0, H - .92, 1.4), [0, 1, 0], sv);
      K.sikma('v', P(F, c0, H - .62, .02), P(F, c1, H - .62, .02), P(F, c1, H - .94, 1.4), P(F, c0, H - .94, 1.4), [0, -1, 0], '#b5ad9c');
      K.kv('v', F, c0, c1, H - 1, H - .92, 1.36, 1.42, sv); K.kv('vn', F, c0, c1, H - 1.25, H - 1.2, 1.1, 1.15, sv);
      for (let i = 0; i <= 6; i++) { const u = c0 + (c1 - c0) * i / 6; K.tyc(P(F, u, H - 1.3, .02), P(F, u, H - .97, 1.38), .02, sv, 'vn'); }
      // terasa so zábradlím a schodmi
      K.kv('om', F, 4.6, 9.2, y0, y - .03, 0, 1.6, k); K.zabr(F, 4.6, 9.2, y, 1.55, '#a9adaf', .95);
      // plot na rohu a pozdĺž Hore Jarky
      const a = S(73.5, 4.4), b = K.bod(G, l + .3, 2.3), d = K.bod(G, -1.1, 2.3), e = K.bod(G, -2.6, 2.3);
      MAL.plotik(K, 0, [a, b, d], { t: 'vod', k: hn, h: .95, w: .1, md: .17, m: [.35, '#b89a8c', 'om', '#8a6254'], s: [hn, 'v', 1.35, 2, .06] });
      MAL.plotik(K, 0, [d, e], { t: 'mur', h: 0, m: [1.3, '#a8694e', 'te', '#a8694e'] });
      // tabule ulíc
      const T = S.F(70.6, 4.28), t = S.y(70.6, 4.4) + 1.2;
      K.kv('v', T, -.46, .46, t, t + .42, 0, .03, '#8a2f35'); K.kv('v', T, -.43, .43, t + .03, t + .39, .03, .04, '#e8e8e6');
      K.pis(T, 0, t + .07, .05, .17, 'DLHÁ', { k: '#27407a', hl: 0 }); K.pis(T, 0, t + .27, .05, .08, 'ULICA', { k: '#27407a', hl: 0 });
      const J = S.y(70.6, 4.4) + .75; K.kv('v', G, 7.6, 8.6, J, J + .42, 2.4, 2.43, '#8a2f35'); K.kv('v', G, 7.63, 8.57, J + .03, J + .39, 2.43, 2.44, '#e8e8e6'); K.pis(G, 8.1, J + .1, 2.45, .14, 'HORE JARKY', { k: '#27407a', hl: 0 });
      // zeleň
      MAL.krik(K, 0, ...S(65.3, 4.7), 2.6, 1.4, '#a6b724'); MAL.krik(K, 0, ...S(77, 6), 2.7, 1.1, '#4f7a2c');
      MAL.krik(K, G, 4.4, .9, 1.7, .9, '#4c7030'); MAL.krik(K, G, 1.9, .9, 1.9, 1.1, '#4c7030');
      for (const p of [57, 64, 71]) MAL.krik(K, 0, ...S(p, 3.7), .7, .5, '#6f8a52');
    } }, { t: 'vod', k: '#6b3a30', r: 4.4, od: 0, do: 73.5, h: 1.45, w: .1, md: .06, m: [.35, '#b89a8c', 'om', '#8a6254'], s: ['#6b3a30', 'v', 1.85, 1, .07], br: [[26, 3.6, '#6b3a30', 'vod', 1.7], [54.5, 1.1, '#6b3a30', 'vod', 1.7]] });
  D(36, 49.206981, 18.690999, { lo: 1, p: [[6620.6, 3108.1], [6636.2, 3114.2], [6633.5, 3120.9], [6626.2, 3118], [6625.7, 3119.2], [6617.4, 3115.9]], k: '#e2e3e8', soc: 0, z: .55, v: [4.95], ram: '#9a5a34', dv: '#b0562c', sam: ['#e6d3a0', .15], str: '#a8684a', l: 'sk', kr: '#8a6a50', lem: '#a4553f', zl: '#8d9aa0', zv: [4],
    s: { 4: ['o29.5:1.6x1.3@2/2 o69:1.6x1.3@2/2'], 2: ['v28:.95x2.0 o73.5:1.5x1.3@2/2'], 0: ['o25:1.2x1.3@1.6 o50:1.2x1.3@1.6 o76:1.2x1.3@1.6'], 1: ['o50:1.5x1.3@2'], 3: [''], 5: ['o50:1.5x1.3@2'] },
    r: [{ e: 2, u: [0, 16.2], n: [-7.1, 0], h: 3.05, poz: true, hb: 1, ov: .7 }, { e: 4, u: [-.3, null], n: [-8.4, 0], h: 3.25, poz: true, hb: 1, ov: .7, kom: [[.5, .5, .4, '#b3aca2']] }],
    x: (K, y, H, S) => {
      const F = K.F(4), G = K.F(2), A = K.F(3), c = '#dccba0';
      for (const E of [F, G, A]) K.kv('v', E, 0, E.l, y + 3.9, H - .35, 0, .02, c);      // krémový pás pod strechou
      // lavička a drevo pri stene
      for (let i = 0; i < 3; i++) K.kv('vn', G, 2.6, 3.95, y + .45 + i * .14, y + .56 + i * .14, .3, .34, '#d9b84e');
      K.kv('vn', G, 2.6, 3.95, y + .36, y + .42, .34, .8, '#d9b84e'); K.kv('vn', G, .95, 2.4, y, y + .6, .1, .6, '#a8683e');
      // satelit na streche
      K.tyc(P(G, .85, H - .3, .1), P(G, .85, H + .75, .1), .03, '#8d9296', 'vn'); for (const [a, b] of [[.42, .17], [.32, .32], [.17, .42]]) K.kv('vn', G, .85 - a, .85 + a, H + .8 - b, H + .8 + b, .14, .18, '#c9ccd0');
      MAL.strom(K, F, 12.2, 3, 4.4, 2.1, '#6e5a42'); MAL.krik(K, F, 14.6, 1.5, 3.6, 1.2, '#5f8a35');
      MAL.krik(K, F, 4.2, 1.2, 2.9, .55, '#6d8f45'); MAL.krik(K, F, 1.6, 1.2, 3.1, .6, '#6d8f45'); MAL.krik(K, G, 6.9, 1.6, 2.5, .5, '#6d8f45');
      // sivý lamelový plot šikmo od stĺpa dozadu
      MAL.plotik(K, S.F(22, 4.7), [[0, 0], [4.4, -4.2], [6.7, -4.2]], { t: 'vod', h: 1.45, k: '#b9bec2', w: .13, md: .02, m: [.35, '#b09c7e', 'tv', '#b8ab97'] })
    } }, [{ t: 'mur', r: 4.6, od: 23.8, do: 35, m: [1.6, '#b09c7e', 'tv', '#b8ab97'] }, { t: 'mur', r: 4.6, od: 37.3, do: 100, m: [1.4, '#b09c7e', 'tv', '#b8ab97'] },
      { t: 'mur', r: 4.6, od: 21.8, do: 23.8, m: [1.85, '#b09c7e', 'tv', '#b8ab97'] }, { t: 'mur', r: 4.6, od: 35, do: 37.3, m: [1.85, '#b09c7e', 'tv', '#b8ab97'] }]);
  D(38, 49.207076, 18.690667, { lo: 1, k: '#d6d4cb', soc: 0, z: 1.7, v: [3, 1.45], ram: '#e9ebec', str: '#a05e44', l: 'sk', kr: '#6b4a38', lem: '#4a3a32', zl: '#3f332e', zv: [0],
    s: { 0: ['d12.5:1.15x1.4@.75 v42 d87:1.1x1.4@.8', ''], 3: ['o36:1.5x1.4@.75 o80:1.5x1.4@.75', '', 'd53.5:1.5x1.4@-.55 d80.5:1.6x1.4@-.55'], 1: ['o30 o70', '', 'd50:1.5x1.4@-.55'], 2: ['o25 m50 o75', ''] },
    r: [{ e: 0, h: 3.9, poz: true, ov: .8, os: .7, kom: [[.55, .5, .3, '#77706a']], sv: { 1: [[.78, .74, 1.05, 1.45, '#33434f'], [.89, .74, 1.05, 1.45, '#33434f']] } },
      { e: 0, f: 1, t: 'pult', hs: 'n0', u: [4.7, 7.7], n: [0, 1.7], dy: -1.15, h: 1, ov: .2 }],
    x: (K, y, H, S) => {
      const F = K.F(0);
      for (const u of [4.8, 7.6]) K.tyc(P(F, u, y - 1, 1.6), P(F, u, y + 1.9, 1.6), .07, '#8a6a50', 'v');      // stĺpiky prístrešku
      // satelit na komíne
      K.tyc(P(F, 4.6, H + 3.9, -4.5), P(F, 4.6, H + 4.6, -4.5), .03, '#77706a', 'vn'); for (const [a, b] of [[.36, .15], [.27, .27], [.15, .36]]) K.kv('vn', F, 4.6 - a, 4.6 + a, H + 4.6 - b, H + 4.6 + b, -4.46, -4.42, '#9a7468');
      for (const [p, h] of [[48, 2.6], [57, 2.6], [63.5, 2.9], [71, 2.6], [76, 2.8], [84, 2.8]]) MAL.tujaF(K, 0, ...S(p, 4.2), h, .7, '#6b8a48')
    } }, { t: 'ziv', r: 4.1, h: 2.4, k: '#466a24' });
  D(40, 49.207151, 18.690355, { lo: 1, p: [[6573.6, 3090.7], [6584.6, 3095.5], [6582.7, 3100], [6571.9, 3095.3]], k: '#d8cbb0', soc: 0, z: .4, v: [2.4], str: '#a5504a', l: 'sk',
    s: { 1: ['v30 o70'], 3: ['o50'], 0: [''], 2: ['o20 v45 o75'] },
    r: [{ e: 2, h: 2.2, poz: true, ap: .65, ov: .4, os: .3, kom: [[.12, .5, .4, '#9a8f86']] }],
    x: (K, y, H, S) => {
      const F = K.F(2), L = S.F(50.1, 3.5), g = S.y(50.1, 3.5) - 1.1, b = '#2f5fb8', w = '#e4e7ea';
      // dopravná značka s bielou šípkou
      K.tyc(P(L, 0, g + 1.1, -.05), P(L, 0, g + 3.7, -.05), .03, '#9a9ea2', 'v'); K.kv('v', L, -.22, .22, g + 2.55, g + 3.7, 0, .02, w); K.kv('v', L, -.19, .19, g + 2.58, g + 3.67, .02, .03, b);
      for (let i = 0; i < 8; i++) K.kv('vn', L, -.13 + i * .016, .13 - i * .016, g + 2.75 + i * .1, g + 2.85 + i * .1, .03, .04, w);
      // stromy za plotom a v záhrade
      for (const [u, n, h, r] of [[10.5, 4, 7.5, 2], [1, 3.5, 7, 2.2], [6, -8.5, 9, 2.8], [-3, -5, 8.5, 2.6]]) MAL.strom(K, F, u, n, h, r, '#48642f');
      for (const [p, h] of [[43.5, 3], [54, 3.4], [60, 2.8], [68, 2.9]]) MAL.tujaF(K, 0, ...S(p, 4.2), h, .75, '#6b8a48');
      const t = p => { const q = S(p, 4.4); return [q[0], S.y(p, 4.4) + 1.45, q[1]] };
      for (let p = 0; p < 39; p += 13) K.tyc(t(p), t(p + 13), .05, '#b5834e', 'v')      // drevená lata na plote
    } }, [{ t: 'ziv', r: 4.1, od: 39.5, do: 100, h: 2.7, k: '#4a7024' }, { t: 'ple', r: 4.4, od: 0, do: 39.5, h: 1.4, k: '#4d6b58', s: ['#b5834e', 'dr', 1.45, 2, .05] }]);
  D(42, 49.207327, 18.689704, { lo: 1, z: .05, v: [2.3, 2.8, 2.85], k: '#e6d8c6', k1: '#7d4e3a', soc: 0, ram: '#8a5230', dv: '#8a5230', gar: '#54301f', gw: 3, s: { 5: ['g22.5:2.3x1.96', 'd22.5:2.1x1.45@.95 v55.5:1.05x2.55@.08', 'x'], 4: ['', 'o50', 'o50'], 0: ['', 'o50', 'o50'], 1: ['', '', ''], 2: ['', '', ''], 3: ['', 'o50', 'o50'] }, r: [],
    x: (K, y, H, S) => {
      const F = K.F(5), l = F.l, a = l * .055, c = l * .51, f = H - 2.85, st = '#e6d8c6', tm = '#d3b9a1', d = '#7a4a38', r = '#8a5230';
      K.atika(K.p, H, .85, '#d6bfa4', '#8c8e8e', '#6d6a66'); K.pas(K.p, H + .72, H + .86, .1, '#8a7260');
      // poschodie: ľavá časť v rovine, vpravo zapustená lodžia
      K.kv('om', F, c, l, f, H, -1.5, 0, st); K.kv('om', F, 0, a, f, H, -1.5, 0, st); K.kv('om', F, a, c, f, H, -1.6, -1.4, tm);
      K.kv('om', F, a, c, f - .12, f + .06, -1.5, .06, st); K.kv('om', F, a, c, H - .08, H, -1.5, 0, tm);
      naStene(K, F, l * .775, f + 1.04, 2.1, 1.47, r, 2, .01);
      naStene(K, F, c - .5, f + .1, .85, 2.1, r, 1, -1.39); naStene(K, F, a + 1.1, f + .1, .85, 2.1, r, 1, -1.39);
      K.kv('vn', F, l * .32 - .14, l * .32 + .14, f + 1.75, f + 2.03, -1.4, -1.28, '#e8e2d2');
      K.tyc(P(F, l * .22, f, -.1), P(F, l * .22, H, -.1), .035, d, 'v');
      for (let i = 0; i < 4; i++) K.kv('v', F, a, c, f + .16 + i * .25, f + .27 + i * .25, -.02, .03, d);
      for (const q of [.12, .22, .32, .42]) K.kv('vn', F, l * q - .03, l * q + .03, f, f + .95, -.06, -.02, d);
      for (const q of [.1, .35, .62, .9]) K.kv('vn', F, l * q - .06, l * q + .06, H + .12, H + .24, 0, .02, '#4a3a30');      // otvory v rímse
      // prízemie vpravo je tmavšie
      K.kv('om', F, 0, 3.6, y + 2.2, f - .12, 0, .02, tm);
      K.pis(F, l * .545, y + 4.05, .03, .24, '68', { k: '#5a4a40', hl: 0 });
      // schody od dverí k ulici
      const s0 = 3.6, s1 = 4.8; K.kv('v', F, s0, s1, y + 2.2, y + 2.34, 0, .4, '#8f8a80'); K.schody(F, s0, s1, y + .7, y + 2.3, .4, .2, '#8f897e');
      K.kv('te', F, 2.6, 5, y - .3, y + .72, 1.9, 2.9, '#9a6a50'); K.kv('lk', F, 5, 5.35, y - .3, y + .8, .3, 3.2, '#8f8a7c');
      for (const u of [s0, s1]) { for (const h of [.5, .95]) { K.tyc(P(F, u, y + 2.3 + h, 0), P(F, u, y + 2.3 + h, .4), .04, d, 'v'); K.tyc(P(F, u, y + 2.3 + h, .4), P(F, u, y + .75 + h, 2), .04, d, 'v') } K.tyc(P(F, u, y + 2.3, .4), P(F, u, y + 3.25, .4), .04, d, 'v'); K.tyc(P(F, u, y + .7, 2), P(F, u, y + 1.7, 2), .04, d, 'v') }
      // garážové vráta: delenie a sklá
      for (const q of [-.86, -.3, .3, .86]) K.kv('vn', F, l * .775 + q - .15, l * .775 + q + .15, y + .75, y + 1.75, 0, .03, '#2c2622');
      // vinič nad garážou
      K.tyc(P(F, l, y + 2.25, .9), P(F, l * .42, y + 2.25, .9), .04, d, 'v');
      for (let i = 0; i < 34; i++) { const u = l * 1.01 - i * .17, j = (i * 7 % 5) / 5; K.kv('v', F, u - .15, u + .15, y + 2.2 - j * .3, y + 2.5 + j * .35, 0, .6 + j * .4, ['#4d6829', '#5a7631', '#415a24'][i % 3]) }
      for (const [u, q] of [[l * .97, .5], [l * .92, 1.3], [l * .6, .9], [l * .53, .6], [l * .48, 1.1]]) K.kv('v', F, u - .28, u + .28, y + q, y + 2.3, .05, .6, '#4a6428');
      MAL.krik(K, F, -.3, .9, 5.2, 1.1, '#465f28');
      MAL.krik(K, 0, ...S(17, 13), 2.4, 1.2, '#40592a'); MAL.krik(K, 0, ...S(26, 11), 2.1, .9, '#465f28');
      for (const q of [22, 25, 28]) MAL.krik(K, 0, ...S(q, 4.9), 1.1, .45, q === 25 ? '#8f3058' : '#465f28');
    } }, { t: 'lat', r: 3.95, k: '#8f6650', w: .13, md: .1, h: 1.2, m: [.4, '#a8a294', 'ka'], br: [[38, 3.15, '#8f6650', 'lat', 1.6]] });
  D(44, 49.20743, 18.689228, { lo: 1, z: 1.7, v: [2.75, 1.2], k: '#e6d3b0', soc: [.05, '#a89a86', 'om'], ram: '#6b3a28', dv: '#6b3a28', str: '#a8583c', l: 'sk', kr: '#8a3a30', lem: '#7a3028', zl: '#8a3a34', zv: [10],
    s: { 10: ['o30 o72', ''], 12: ['v50', ''], 14: ['d50', ''], 15: ['o30 o70', ''], 4: ['o50', ''], 0: ['o50', ''] },
    r: [{ e: 10, u: [-1.3, null], n: [null, .35], h: 2.8, poz: true, ov: .7, os: [.15, .6], kom: [[.4, .45, .5, '#a8583c']], sv: { 1: [[.3, .5, 1, .85], [.85, .5, .8, 1]] } }, { e: 12, u: [-.35, 3.55], n: [-3.8, 0], dy: -.25, h: 1.35, poz: false, ov: .35, os: [0, .7] }],
    x: (K, y, H, S) => {
      const F = K.F(10), G = K.F(12), d = '#7a3028';
      K.kv('v', F, -.8, F.l, H - .78, H - .7, 0, .66, '#8a3a30');      // červené podbitie
      for (let i = 0; i < 6; i++) K.kv('vn', F, i - .05, i + .05, H - .88, H - .78, 0, .62, d);
      for (const [u, h] of [[1.6, .95], [-.1, -.2], [3.3, -.2]]) K.kv('vn', G, u - .07, u + .07, H - .25 + h - .09, H - .25 + h + .09, 0, .68, d);
      // ihličnany a kry za plotom
      MAL.tujaF(K, 0, ...S(61.7, 5.7), 5, 1, '#557a35'); MAL.tujaF(K, 0, ...S(73.5, 5.7), 4.6, 1.3, '#557a35');
      MAL.krik(K, 0, ...S(67.3, 6), 4.1, .85, '#5f6b42');
      MAL.tujaF(K, 0, ...S(50, 6), 4.3, 1.1, '#77782f'); MAL.tujaF(K, 0, ...S(56, 6.2), 4.1, 1, '#77782f');
      MAL.tujaF(K, 0, ...S(80.5, 6.3), 4.6, 1.2, '#6e7230');
    } }, { t: 'lat', r: 4, k: '#5e2a20', w: .15, md: .08, h: 1.17, m: [.35, '#c4bfae', 'ka', '#aaa598'], s: ['#a8442c', 'v', 1.52, 1, .04] });
  D(46, 49.207075, 18.688687, { p: [[6445, 3106.6], [6459.6, 3098.6], [6464.2, 3107.1], [6449.4, 3115.1]], lo: 1, z: .6, v: [2.8, 1.4], k: '#e4d6b8', soc: [.05, '#a89a86', 'om'], str: '#bd7d74', l: 'sk', kr: '#e8e2d8', lem: '#e8e2d8', zl: '#8a5a50', dv: '#6b4a38',
    s: { 1: ['v30 d70', '', 'o35 o65'], 0: ['o25 o50 o75', ''], 2: ['o20 d50 o80', ''], 3: ['o30 o70', '', 'o50'] },
    r: [{ e: 0, h: 4.1, poz: true, ov: .6, os: [.5, .5], kom: [[.3, .42, .5, '#d8cfc4']], sv: { 0: [[.45, .37, .9, 1.3], [.6, .37, .9, 1.3]] } }, { e: 0, u: [5.4, 16.2], n: [-4.6, 0], dy: 1.7, h: 2.2, t: 'pult', hs: 'n0', ov: .5, os: [.2, .2] }],
    vch: [{ e: 1, u: 30, w: 1.8, d: 1.1, zab: '#5b5f63', str: '#bd7d74' }],
    x: (K, y, H, S) => {
      // široký vikier na severnej strane podľa satelitu
      const F = K.F(0); K.kv('om', F, 5.4, 16.2, H - .1, H + 1.7, -4, 0, '#e4d6b8');
      for (const u of [7.4, 10.8, 14.2]) naStene(K, F, u, H + .35, 1.2, 1.1, '#f2f0ea', 2, .01);
      // smrek a smetiaky pri plote
      MAL.tujaF(K, 0, ...S(30, 6.6), 6, 1.6, '#3f5f3a');
      MAL.smetiak(K, 0, ...S(88, 3.9)); MAL.krik(K, 0, ...S(62, 6.5), 1.4, .7, '#5f7f33');
    } }, [{ t: 'lat', r: 4.4, od: 0, do: 72, k: '#5a3e30', w: .11, md: .05, h: 1.05, m: [.45, '#c9a56a', 'ka', '#a09c92'], br: [[50, 1.1, '#5a3e30', 'lat', 1.3]] }, { t: 'mur', r: 4.4, od: 72, do: 100, m: [1.35, '#c9a56a', 'ka', '#a09c92'] }]);
  D(48, 49.206957, 18.688927, { lo: 1, z: .9, v: [2.8, 2.8], k: '#cdbfa8', soc: [.5, '#a39c90'], ram: '#5a3f30', dv: '#5a3f30', str: '#8b9599', kr: '#5a3a2c', lem: '#4a3026', zl: '#4a3026',
    s: { 0: ['o30 o70', 'o30 o70'], 1: ['v20 d50 d87:1.5x1.25@.9', 'd22 B52 d87:1.5x1.25@.5'], 2: ['o30 o70', 'o30 o70'], 3: ['d30 d70', 'd30 d70'] },
    r: [{ e: 0, t: 'plocha', k: '#8b9599', ov: .7 }],
    bal: [{ e: 1, f: 1, a: 38, b: 66, d: 1.2, k: '#6b4636', t: 'lat' }], vch: [{ e: 1, u: 20, str: '#8b9599', st: 'p' }], zv: [1] },
    { t: 'lat', k: '#4d382d', w: .1, h: 1.1 });
  D('hl31', 49.204405, 18.693704, { lo: 1, z: .35, v: [4.7], k: '#e6c884', soc: [.72, '#94827a'], ram: '#26282c', str: '#5a4a45', l: 'sk', kr: '#45403d', lem: '#3f4145', zl: '#3f4145', dv: '#4a3a30', sam: ['#d9c085', .1],
    s: { 4: ['o31:1x1.5@2/1'], 5: ['m3:.9x.7@2.9 m17:.75x.75@2.85'], 0: ['o50'], 1: [''], 2: [''], 3: ['o50'] },
    r: [{ e: 4, h: 3.25, poz: false, ap: .6, os: [.1, .78], ov: .8 }],
    x: (K, y, H, S) => {
      const F = K.F(4), B = K.F(5), b = y - .35, d = '#3a3634';
      K.kv('v', B, B.l * .15 - .1, B.l * .15 + .1, b + 3.45, b + 3.65, 0, .02, '#2b2a28');      // vetrák
      K.kv('v', F, 7.55, 8.02, b + 3.2, b + 3.43, 0, .03, '#2a2b2c'); K.pis(F, 7.95, b + 3.24, .035, .16, '31', { k: '#c9c4b4', hl: 0 });
      K.kv('v', F, 6.25, 6.5, b + 6.62, b + 6.86, 0, .74, d); K.kv('v', F, 1.95, 2.2, b + 6.3, b + 6.54, 0, .74, d);      // väznice
      komin(K, B, 9.2, -.35, H, b + 7.5, '#b5b0a5', .5); K.kv('v', B, 8.85, 9.55, b + 7.5, b + 7.62, -.7, 0, '#4a4a4a');
      // gabionový plot: od steny 5 k rohu a šikmo pred domom po bránku
      const go = { t: 'mur', m: [1.7, '#8d9494', 'kn', '#8c9190'] };
      MAL.plotik(K, F, [[8.55, -1.2], [8.65, 1.6]], go);
      const o = P(F, 5.02, 0, 3.4), q = P(F, 5.02 + .447, 0, 3.4 + .894), G = K.fr(o[0], o[2], 90 + Math.atan2(q[2] - o[2], q[0] - o[0]) * 57.29578, 8.1), L = 8.09;
      K.kv('kn', G, 0, 8.1, b - .9, b + 1.8, -.2, .1, '#8d9494', 2); K.tuhy([[0, -.2], [8.1, -.2], [8.1, .1], [0, .1]].map(a => K.bod(G, ...a)));
      for (let u = L; u > -.1; u -= 2.69) K.kv('v', G, u - .05, u + .05, b - .3, b + 1.88, .1, .22, '#9299a0');      // oceľové stĺpiky
      K.kv('v', F, 8.62, 8.74, b - .2, b + 1.7, .75, .87, '#6a4030');
      K.kv('v', G, 6.52, 7.54, b + .33, b + 1.05, .1, .26, '#c9c7b4'); K.kv('v', G, 6.46, 7.6, b + 1.05, b + 1.1, .1, .32, '#d6d4c4'); K.kv('vn', G, 7.02, 7.04, b + .35, b + 1.03, .26, .265, '#77766a');
      for (const u of [6.95, 7.11]) K.kv('vn', G, u - .02, u + .02, b + .66, b + .74, .26, .275, '#3a3a36');
      K.kv('v', G, .65, 2.05, b + .62, b + 1.82, .16, .2, '#26272b'); K.kv('vn', G, .7, 2, b + 1.02, b + 1.24, .2, .205, '#b8302c'); K.pis(G, 1.92, b + 1.3, .21, .15, 'AUTOSERVIS', { k: '#e8e8e8', hl: 0 });
      MAL.plotik(K, F, [[1.2, 5.3], [-1.9, 5.5]], { t: 'tyc', h: 1.6, k: '#a4aaae' }); MAL.plotik(K, F, [[-1.95, 5.5], [-2.6, 5.5]], go);
      MAL.smetiak(K, F, .3, 6);
      MAL.tujaF(K, F, -3.6, 3, 8, 1.8, '#3d5a3c'); MAL.tujaF(K, F, -7, 4.6, 8, 1.9, '#3a5639'); MAL.tujaF(K, F, -.8, 2.6, 2.3, .6, '#4b6b3d')
    } }, []);
  D('hl29', 49.204411, 18.693921, { lo: 1, z: .5, v: [3.4], k: '#99927f', soc: [.8, '#8b8575', 'om'], ram: '#6e4433', str: '#6d5b49', l: 'sk', kr: '#5a4c42', lem: '#6b5a4c', zl: '#77797a', dv: '#5f4334',
    s: { 4: ['o28:1.42x1.55@.9/2 o71.5:1.42x1.55@.9/2'], 5: ['o35 v55 o80'], 1: ['o50'], 0: [''], 2: [''], 3: [''] },
    r: [{ e: 4, n: [-6, 0], h: 3.05, poz: true, pv: [.3, 1], ov: .45 }, { e: 5, u: [3, null], n: [-4.9, 0], h: 2.6, poz: true, hb: 1, ov: .4 }],
    x: (K, y, H, S) => {
      const F = K.F(4), b = y - .5;
      for (const [p, rol] of [[28, 1], [71.5, 0]]) {
        const u = PC(F, p), t = b + 2.95, d = '#6e4433';
        K.kv('v', F, u - .71, u + .71, t - .6, t - .52, 0, .05, d);      // priečka pod malými tabuľkami
        for (const s of [-.24, .24]) K.kv('vn', F, u + s - .025, u + s + .025, t - .55, t, 0, .04, d);
        if (rol) { K.kv('v', F, u - .66, u + .66, b + 1.44, t - .6, 0, .03, '#7a5443'); for (let i = 1; i < 9; i++) K.kv('vn', F, u - .66, u + .66, b + 1.44 + i * .1, b + 1.455 + i * .1, .03, .036, '#533629') }
        else K.kv('vn', F, u - .66, u + .66, b + 1.83, b + 1.93, 0, .03, '#a59c8c');
      }
      K.kv('v', F, 0, F.l, b + 3.5, b + 3.72, 0, .1, '#7d7768');      // rímsa pod strechou
      for (const [p, w, h0, h1] of [[14, 1.1, 1.4, 2.2], [50, 1.6, 1.35, 1.75], [90, .8, 1.9, 2.9], [40, 2.2, .1, .5], [82, 1.8, .2, .6]]) { const u = PC(F, p); K.kv('vn', F, u - w / 2, u + w / 2, b + h0, b + h1, 0, .008, '#8a8372') }      // fľaky omietky
      K.tyc(P(F, 5.9, b + 6.7, -3), P(F, 5.9, b + 7.5, -3), .02, '#4a4a4a', 'vn'); K.tyc(P(F, .6, b + 6.7, -3), P(F, .6, b + 7.5, -3), .02, '#4a4a4a', 'vn');
      for (const [u, n, h, r] of [[8.2, 1.6, .7, .7], [5.6, 2, .8, .8], [3.4, 1.7, .7, .7], [1.4, 1.9, .7, .7]]) MAL.krik(K, F, u, n, h, r, '#6f8f45')
    } });
D('stodola', 49.205011, 18.693714, { lo: 1, k: '#40352f', l0: 'dr', k1: '#40352f', l1: 'dr', v: [3.26], z: .2, soc: 0, str: '#5b4943', kr: '#2b221f', lem: '#2b221f', zl: '#3a302c', s: { 0: [''], 1: [''], 2: [''], 3: [''] },
    r: [{ e: 3, h: 3.05, poz: true, ov: .5, os: [.2, .45], st: '#2f2623', sl: 'dr' }],
    x: (K, y, H) => {
      const F = K.F(3), l = F.l, a = y - .2, om = '#b5a898', se = '#aaa6a8', d = '#2a211e';
      K.kv('om', F, l - .48, l + .02, a - .3, a + 2.88, 0, .14, om);      // omietnutý stĺp vľavo
      K.kv('te', F, l - .47, l + .01, a - .3, a + .75, .1, .15, '#9a6a52');
      K.kv('te', F, l - 4.26, l - 3.81, a - .3, a + 2.9, 0, .14, '#a37763');      // tehlový stĺp
      K.kv('dr', F, l - 3.81, l - .48, a + .12, a + 2.88, .02, .09, '#3a2e29');      // vráta
      K.kv('v', F, l - 2.16, l - 2.13, a + .12, a + 2.88, .09, .1, '#120e0c');
      K.kv('dr', F, l - 3.8, l - .5, a + .1, a + .5, .09, .1, '#6a5e59');
      K.kv('v', F, l - 3.32, l - 1.05, a + 1.5, a + 1.58, .1, .17, '#8d8f90');
      K.kv('dr', F, 0, l + .3, a + 2.9, a + 3.08, 0, .2, d);
      K.kv('om', F, l, l + 2.79, a - .4, a + 2.62, -.3, .06, se);      // sivý múr vľavo
      K.kv('v', F, l - .05, l + 2.86, a + 2.62, a + 2.68, -.36, .14, '#5a4a43');
      for (const [m, h] of [[1.95, 1.13], [.77, 1.09]]) { K.kv('dr', F, l + m - .19, l + m + .19, h + a - .13, h + a + .13, .06, .09, '#5a4738'); K.kv('v', F, l + m - .12, l + m + .12, h + a - .07, h + a + .07, .09, .095, '#15110f'); }
      for (let i = 0; i < 6; i++) K.kv('sk', F, 1.4 + i * .12, 5.1 - i * .1, a + .45 + i * .23, a + .66 + i * .23, .05, .62 - (i % 2) * .1, i % 2 ? '#7a5648' : '#6b5049');      // zložené škridly
      const pl = { t: 'lat', k: '#a9b6b6', w: .05, md: .06, h: 1.05 };
      MAL.plotik(K, F, [[l - .2, .16], [l - .2, 1.1], [l + 2.05, .4], [l + 2.95, .2], [l + 4.4, -.7], [l + 5.6, -1.2]], pl);
      MAL.plotik(K, F, [[5.6, .2], [4.9, .85], [.1, 1.1]], pl);
      MAL.strom(K, F, l + 5, -3.4, 6.6, 2.3, '#3f5a2c'); MAL.krik(K, F, 5.75, .4, .5, .3, '#4c6a33');
    } });
  D('dvor', 49.205004, 18.693553, { lo: 1, z: .35, v: [2.7, 1.45], k: '#cfc6b4', soc: [.02, '#a59c8c'], ram: '#6a4632', dv: '#5b4030', str: '#94604e', l: 'sk', kr: '#5a4436', lem: '#5a4038', zl: '#6d6a66', zv: [0],
    s: { 0: ['o20:1.3x1.3@.9 v45 o75:1.3x1.3@.9', ''], 2: ['m30 m65', ''], 1: ['', ''], 3: ['o50:1.1x1.2@.9', '', 'm50:.7x.8@.4'] },
    r: [{ e: 0, h: 2.55, poz: true, ov: .5, os: [.45, .1] }] });
D(1, 49.205246, 18.693552, { p: [[6805.3, 3306.3], [6822.3, 3301.9], [6823.8, 3308.1], [6806.9, 3312.6]], lo: 1, z: .8, v: [2.5, 2.25], k: '#b8aa9d', zv: [0], soc: 0, ram: '#33271f', dv: '#3a2519', str: '#6e4246', kr: '#75695f', lem: '#3d2c27', zl: '#33302e',
    s: { 0: ['', 'm25:.6x.7@1.3 m49:.6x.7@1.3'], 1: ['x', ''], 2: ['B25 o60', 'o30 o70'], 3: ['o50', 'o50'] },
    r: [{ e: 0, t: 'pult', hs: 'n0', h: 1.65, ov: .6, os: [1, .6], l: 'fa', st: '#b8aa9d', kom: [[.45, .7, .1, '#8f8880']] }],
    x: (K, y, H, S) => {
      const F = K.F(1), l = F.l, a = y - .8, s = '#b3aca2', k = zmier(s), t = '#33302e', T = a + 3.3;
      K.stena(F, l - .59, l, a, T, [], 'kn', k); K.stena(F, 0, l - 3.19, a, T, [], 'kn', k);      // prízemie okolo zádveria
      K.kv('kn', F, l - 3.3, l - .5, a, T, -1.4, -1.2, s); K.kv('kn', F, l - .61, l - .4, a, T, -1.2, -.02, s); K.kv('kn', F, l - 3.39, l - 3.17, a, T, -1.2, -.02, s);
      K.kv('v', F, l - 3.19, l - .59, a + 3.14, T, -1.2, -.03, '#8d8278'); K.kv('dl', F, l - 3.19, l - .59, a, a + .8, -1.2, 0, '#8d8780');
      K.kv('v', F, l - 2.18, l - 1.17, a + .8, a + 2.82, -1.2, -1.15, '#3a2519');      // dvere
      K.kv('gl', F, l - 1.86, l - 1.74, a + 1, a + 2.65, -1.15, -1.14, '#20262a'); K.kv('vn', F, l - 2.02, l - 1.98, a + 1.3, a + 2.4, -1.12, -1.08, '#c9ccce');
      naStene(K, F, l - 2.97, a + 2.4, .4, .68, t, 1, -1.19);
      naStene(K, F, l - 4.94, a + 1.74, 1.35, 1.29, t, 2, .01);
      for (let i = 0; i < 14; i++) K.kv('vn', F, l - 5.58, l - 4.3, a + 1.79 + i * .088, a + 1.84 + i * .088, .05, .075, '#4a4541');      // žalúzie
      K.kv('vn', F, l - 5.65, l - 4.22, a + 1.66, a + 1.75, 0, .16, t);
      naStene(K, F, l - 1.72, a + 4.7, .91, 1.28, '#33271f', 1, .01); naStene(K, F, l - 4.95, a + 5.04, 1.36, .77, '#33271f', 2, .01); K.kv('v', F, l - 2.14, l - 1.3, a + 5.52, a + 5.95, .04, .08, '#5d5750'); K.kv('vn', F, l - 2.2, l - 1.24, a + 4.62, a + 4.71, 0, .16, t); K.kv('vn', F, l - 5.67, l - 4.23, a + 4.96, a + 5.05, 0, .16, t); const N = K.F(0); K.kv('kn', N, N.l - 1, N.l + .02, a, T, 0, .03, s);      // napoly stiahnutá roleta
      K.kv('kn', F, l, l + 3.15, a - .3, a + 4, -5, -.3, s); K.kv('v', F, l - .02, l + 3.25, a + 4, a + 4.1, -5.1, -.2, '#3a3a3a');      // nižšia časť vľavo
      naStene(K, F, l + .8, a + 2.4, .74, .56, t, 2, -.29); naStene(K, F, l + .16, a + 2.4, .3, .56, t, 1, -.29);
      K.kv('vn', F, l + 2.72, l + 2.84, a + 3.25, a + 3.37, -.3, -.1, '#e4e4e2');
      K.kv('vn', F, l - .43, l - .18, a + 2.98, a + 3.05, 0, .06, t); K.pis(F, l - .3, a + 2.86, .03, .16, '174/1', { k: '#23262a', hl: 0 });
      for (const [u, c] of [[l - 2.6, '#8d5560'], [l - 2.95, '#4d6a38']]) { K.kv('vn', F, u - .13, u + .13, a + .8, a + 1.05, -.95, -.7, '#5b4a42'); K.kv('vn', F, u - .18, u + .18, a + 1.05, a + 1.4, -1, -.65, c); }
      for (const [p, w] of [[48.3, .54], [63.7, .55], [75.4, .65], [96, .95], [20, .55]]) {      // stĺpy plota
        const L = S.F(p, 5.2), g = S.y(p, 5.2); K.kv('kn', L, -w / 2, w / 2, g - .3, g + 1.02, -.24, .24, s); K.kv('v', L, -w / 2 - .04, w / 2 + .04, g + 1.02, g + 1.08, -.28, .28, '#3f444a') }
      const Z = S.F(63.7, 4.96), g = S.y(63.7, 5.2); K.kv('vn', Z, -.1, .07, g + .6, g + .97, 0, .04, '#17191b'); K.kv('vn', Z, -.05, .02, g + .68, g + .76, .04, .05, '#d5d8da');
      MAL.krik(K, 0, ...S(33, 7), 2.7, 1.3, '#2a4230');
    } }, { t: 'dos', r: 5.2, k: '#7d7263', h: .36, m: [.6, '#b3aca2', 'kn', '#3f444a'], br: [[69.4, 1, '#7d7263', 'dos', 1]] });
  D(3, 49.205351, 18.693475, { lo: 1, z: .7, v: [2.85, 2.1], k: '#c9c1c1', soc: 0, ram: '#2c3033', dv: '#2f373c', str: '#565a5e', kr: '#b9bcc0', lem: '#6d7175', zl: '#5a5e62',
    s: { 0: ['B50:2.4x2.2', '', 'o50:1.6x1.3@-.6'], 1: ['o20 o45 o70', ''], 2: ['v22:1.3x2.4', '', 'o23:1.3x1.45@-.95/1'], 3: ['', ''], 4: ['', '', ''], 5: ['o20 B50 o80', ''] },
    r: [{ e: 1, h: 2.75, poz: true, ap: .54, ov: .2, os: [.3, .8], kom: [[.6, .6, .45, '#6a6d70']], sv: { 0: [[.22, .5, 1.9, 2, '#8fb4c8'], [.47, .5, .7, .9], [.63, .5, .7, .9], [.75, .5, .7, .9], [.83, .55, .7, .9]] } }],
    x: (K, y, H, S) => {
      // stromček a krík za múrom
      MAL.tujaF(K, 0, ...S(5, 6.3), 2.6, .75, '#38563f'); MAL.krik(K, 0, ...S(38, 9), 2.7, .85, '#8b8f38');
    } }, [{ t: 'mur', r: 4.3, od: 40, do: 100, m: [1.45, '#a39a89', 'tv', '#8d8271'] }, { t: 'mur', r: 4.5, od: 0, do: 40, m: [1.05, '#b9b4a8', 'kn', '#8e8f90'] }]);
  D('garaz3', 49.205368, 18.69361, { lo: 1, z: 0, v: [3], s: Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map(i => [i, ['x']])), r: [], x: (K, y, H, S) => {
      const F = K.F(2), l = F.l, G = K.F(0), k = '#8593aa', d = '#596468';
      K.kv('om', F, .1, l, y - .5, y + 3.45, -7.7, 0, k, 2); K.kv('v', F, .04, l + .06, y + 3.45, y + 3.57, -7.76, .06, '#8d9aa8', 2);      // garáž s plochou strechou
      K.kv('v', F, 1.24, 3.86, y + .1, y + 2.66, .01, .04, '#cba96c', 1);
      for (let i = 1; i < 5; i++) K.kv('vn', F, 1.24, 3.86, y + .1 + i * .512 - .01, y + .1 + i * .512 + .01, .04, .05, '#a88c58', 1);
      K.kv('gl', F, -.25, l - .1, y + 3.25, y + 3.29, 0, .75, '#9fc0c4', 2); K.kv('v', F, -.25, l - .1, y + 3.2, y + 3.26, .7, .76, '#8d9aa8', 1);      // sklená strieška
      for (const u of [.3, 1.7, 3.1, 4.5]) K.tyc(P(F, u, y + 3.5, .06), P(F, u, y + 3.28, .7), .015, '#8d9aa8', 'vn');
      K.kv('vn', F, 2.3, 2.6, y + 2.84, y + 2.95, 0, .1, '#2c3033', 1); K.kv('vn', F, 4.42, 4.54, y + 2.93, y + 3.02, 0, .18, '#e8e8e8', 1);      // svetlo a kamera
      // prístrešok na auto
      for (const n of [-.15, -5.6]) { K.kv('v', G, .1, G.l + .1, y + 3.02, y + 3.2, n - .05, n + .05, d, 2); K.kv('v', G, .45, .57, y - .2, y + 3.02, n - .06, n + .06, d, 2) }
      K.kv('v', G, .45, .57, y - .2, y + 3.02, -2.9, -2.78, d, 2);
      for (const u of [.15, .5, G.l]) K.kv('v', G, u - .05, u + .05, y + 3.04, y + 3.2, -5.9, .1, d, 2);
      for (let i = 0; i < 13; i++) K.kv('vn', G, .1, G.l + .1, y + 3.2, y + 3.25, -5.8 + i * .47, -5.74 + i * .47, d, 2);
      K.kv('gl', G, .1, G.l + .1, y + 3.25, y + 3.28, -5.9, .15, '#7f959b', 2);
      MAL.plocha(K, F, [[-5.3, 0], [l, 0], [l, 4], [-5.3, 4]], '#a39b90', 'dl');
      MAL.plotik(K, G, [[-.4, 5.4], [-.4, -9]], { t: 'mur', m: [1.3, '#9a9387', 'tv', '#8d8271'] });      // múr k susedovi
      const g = '#4b5055';      // rámy brán
      for (const p of [17.5, 29, 41, 53, 65, 77, 89, 99.5]) { const B = S.F(p, 4.3), b = S.y(p, 4.3); K.kv('vn', B, -.05, .05, b + .05, b + 1.27, .03, .07, g, 1) }
      MAL.schranka(K, S.F(12, 4.3), 0, S.y(12, 4.3) + 1, .15);
      const Z = S.F(60, 4.3), z = S.y(60, 4.3) + 1.1; K.kv('vn', Z, -.06, .06, z, z + .22, .1, .16, '#33383c', 1);      // zvonček
    } }, { t: 'mur', r: 4.3, m: [1.45, '#a39a89', 'tv', '#8d8271'], br: [[35.2, 3.25, '#62676c', 'dos', 1.27], [82, 3.2, '#62676c', 'dos', 1.27]] });
  D(5, 49.205496, 18.693663, { p: [[6810, 3279], [6821.4, 3276], [6823.5, 3283.6], [6811.9, 3286.7]], lo: 1, z: .5, v: [2.7, 1.45], k: '#e0ddd8', kf: { 1: '#aaa396' }, soc: [.05, '#c9b79a'], ram: '#3a322d', str: '#76564a', kr: '#cfcac4', lem: '#d9d6d0', zl: '#4a3a33',
    s: { 0: ['o30 o72', 'x'], 1: ['o78:1.4x1.3', ''], 2: ['m13.5:.5x.6@1.78 m29:.55x.57@1.73 o48:1.16x1.33@1.2/1', 'x', 'o62:.5x.95@.62/1'], 3: ['v50', 'x'] },
    r: [{ e: 2, u: [0, 7.65], h: 3.05, poz: false, ap: .46, ov: .9, os: [.3, .7], pv: [0, .3], kom: [[.55, .8, .7, '#9d998f']] },
      { e: 2, f: 1, u: [7.65, null], h: .9, t: 'pult', hs: 'u0', ov: .4, os: .5 }],
    x: (K, y, H, S) => {
      const F = K.F(2), B = K.F(0), k = zmier('#e0ddd8'), w = 7.65;
      K.stena(F, 0, w, y + 2.7, H, [], 'om', k); K.stena(B, B.l - w, B.l, y + 2.7, H, [], 'om', k);      // vyššia časť domu
      K.kv('om', F, w - .15, w, y + 2.6, H, -7.8, 0, '#e0ddd8', 2);
      MAL.smetiak(K, 0, ...S(32, 5.9));
      for (const [p, r, h] of [[45, 5.4, 2.6], [50, 5.2, 3], [59, 5.3, 3.1], [69, 5.2, 3], [80, 5.3, 2.8]]) MAL.krik(K, 0, ...S(p, r), h, .8, '#40602c');
      const A = S.F(9, 4.2), a = S.y(9, 4.2);      // skrine v pilieri
      K.kv('v', A, -.2, .42, a + .15, a + .92, .1, .17, '#a9acab', 1); K.kv('vn', A, .02, .18, a + .6, a + .72, .17, .18, '#3a3f42', 1);
      K.kv('v', A, -.62, -.24, a + .1, a + 1.08, .1, .22, '#838b8d', 1);
      const q = S(11, 5), b = S.y(11, 5); K.tyc([q[0], b - .3, q[1]], [q[0], b + 9, q[1]], .14, '#8a8378', 'v');      // stĺp
      MAL.plocha(K, K.F(1), [[4.4, 0], [K.F(1).l + 2, 0], [K.F(1).l + 2, 2], [4.4, 2]], '#a39b90', 'dl');
    } }, [{ t: 'dos', r: 4.3, od: 0, do: 4.5, h: 1.27, k: '#62676c' }, { t: 'mur', r: 4.2, od: 6, do: 16.5, m: [1.42, '#a39a89', 'tv', '#8d8271'] },
      { t: 'tyc', r: 4.1, od: 16.5, do: 43.5, h: 1.65, k: '#1f2224', br: [[30, 3.1, '#1f2224', 'tyc', 1.65]] }, { t: 'mur', r: 4.3, od: 43.5, do: 100, m: [.45, '#8f8a7e', 'lk', '#8f8a7e'] }]);
  D(7, 49.205649, 18.69357, { lo: 1, skry: [[6823.9,3272.8]], p: [[6806.4, 3259], [6817.3, 3256.3], [6821.3, 3273], [6810.4, 3275.7]], z: .3, v: [.8, 1.9], k: '#bd8442', soc: 0, ram: '#5a3426', dv: '#4a2a20', str: '#7c3336', l: 'sk', kr: '#4a2a22', lem: '#4c2622', zl: '#4c2622',
    s: { 0: ['', 'o30:1.2x1.3@-.1 o70:1.2x1.3@-.1'], 1: ['', 'x'], 2: ['', 'x'], 3: ['', 'x'] },
    r: [{ e: 1, u: [0, 12.25], h: 3.75, poz: false, ap: .487, os: .7, ov: .5, kom: [[.45, .35, .7, '#8a5a48']] }],
    x: (K, y, H, S) => {
      const F = K.F(1), B = K.F(3), k = zmier('#bd8442'), y0 = y - .3, d = '#4a2a22';
      K.stena(F, 0, 12.4, y + .8, H, [], 'om', k); K.stena(B, B.l - 12.4, B.l, y + .8, H, [], 'om', k);
      // nízka časť vľavo, miernejšia strecha
      const [, , n0] = rozsah(K, F), T = [[12.6, 2.76], [17.5, 1.02]];
      K.sikma('sk', P(F, T[0][0], y0 + T[0][1], .7), P(F, T[1][0], y0 + T[1][1], .7), P(F, T[1][0], y0 + T[1][1], n0 - .7), P(F, T[0][0], y0 + T[0][1], n0 - .7), [0, 1, 0], '#5e282b');
      for (let i = 0; i < 8; i++) { const a = 12.4 + i * .6, h = 2.6 - i * .213; for (const [W, u] of [[F, a], [B, B.l - a - .6]]) K.stena(W, u, u + .6, y + .8, Math.max(y + .82, y0 + h - .05), [], 'om', k) }
      K.tyc(P(F, 12.6, y0 + 2.66, .68), P(F, 17.5, y0 + .92, .68), .1, d, 'v');
      // okná v štíte a na prízemí
      for (const [a, w, b, h, kr] of [[57.6, .88, 4.05, 1.2, 1], [71.5, .86, 4.04, 1.2, 1], [40.3, 1.38, .9, 1.29, 2], [58.4, .92, .9, 1.27, 1], [91, 1, .3, 1.88, 1]]) naStene(K, F, PC(F, a), y0 + b, w, h, '#5a3426', kr, .01);
      K.kv('dr', F, 12.5, 15.05, y0 + .3, y0 + 1.73, 0, .05, '#3a241b');
      K.kv('v', F, 4.25, 7.65, y0 + 5.6, y0 + 5.74, .5, .64, d);      // klieština pod štítom
      // strieška nad vchodom
      const Q = (u, h, n) => P(F, u, y0 + h, n), r = '#6e2c2e';
      K.sikma('sk', Q(2.6, 2.12, 1.7), Q(7.1, 2.12, 1.7), Q(5.7, 2.85, .75), Q(3.4, 2.85, .75), [0, 1, 0], r);
      K.sikma('sk', Q(7.1, 2.12, 1.7), Q(7.1, 2.12, 0), Q(5.7, 2.85, 0), Q(5.7, 2.85, .75), [0, 1, 0], r); K.sikma('sk', Q(2.6, 2.12, 0), Q(2.6, 2.12, 1.7), Q(3.4, 2.85, .75), Q(3.4, 2.85, 0), [0, 1, 0], r);
      K.sikma('sk', Q(3.4, 2.85, .75), Q(5.7, 2.85, .75), Q(5.7, 2.85, 0), Q(3.4, 2.85, 0), [0, 1, 0], r); K.kv('v', F, 2.6, 7.1, y0 + 2.02, y0 + 2.12, 0, 1.7, d);
      for (const u of [3.2, 5.4]) K.kv('dr', F, u - .08, u + .08, y0, y0 + 2.1, 1.65, 1.81, d);
      // prístrešok pre auto vľavo
      sedlo(K, F, [13.6, 18.2], [.5, 4.4], y0 + 2, .75, { k: '#6e3532', l: 'sk', st: d, kr: d, lem: d, poz: false, os: .2, ov: .2 });
      for (const u of [13.8, 18]) for (const n of [.7, 4.2]) K.kv('dr', F, u - .08, u + .08, y0 - .2, y0 + 2, n - .08, n + .08, d);
      const V = S.F(30.5, 3.9), yv = S.y(30.5, 3.9); for (let i = 1; i < 8; i++) K.kv('vn', V, -2.42, 2.08, yv + i * .15, yv + i * .15 + .012, .02, .06, '#4c4a48')      // škáry na bráne
    } }, [{ t: 'mur', r: 3.9, od: 0, do: 21.3, m: [1.25, '#b09c84', 'lk', '#c3c8cc'] }, { t: 'dos', r: 3.9, od: 21.3, do: 39.7, h: 1.2, k: '#6c6a68' }, { t: 'mur', r: 3.9, od: 39.7, do: 100, m: [1.25, '#b09c84', 'lk', '#c3c8cc'] }]);
  D('potraviny', 49.205837, 18.693487, { lo: 1, z: .35, v: [4.82], k: '#b2a689', soc: [.6, '#a89b7d'], ram: '#8f9294', dv: '#6a3a34', str: '#a8434c', l: 'fa', kr: '#5a4a44', lem: '#4a3a38', zl: '#4a3a38', zv: [3],
    s: { 0: ['p28:.69x.38@-.38 p41.5:.6x.38@-.38'], 3: ['w12 t32 t50 t68 t86'], 1: ['n20 n40 n60 n80'], 2: ['v50'] },
    r: [{ e: 0, h: 1.69, poz: false, ov: .3, os: .3, kom: [[.44, .93, 1.15, '#4a4644']] }],
    vch: [{ e: 3, u: 12, w: 3, d: 1.6, str: '#8a3a34', stl: '#8a5a48' }],
    x: (K, y, H, S) => {
      const F = K.F(0), q = y - .35, U = a => PC(F, a);
      K.obr(F, U(59.5), q + 4.92, .06, 5.98, .96, 'dlha-coop-b', (g, w, h) => { g.fillStyle = '#b02a34'; g.fillRect(0, 0, w, h); g.fillStyle = '#e4e2e0'; g.fillRect(0, 0, w * .25, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${h * .88}px Arial`; g.fillText('POTRAVINY', w * .625, h * .54, w * .7); g.fillStyle = '#b02a34'; g.font = `900 ${h * .5}px "Arial Black",Arial`; g.fillText('coop', w * .125, h * .4, w * .2); g.fillStyle = '#2c3f78'; g.font = `800 ${h * .18}px Arial`; g.fillText('JEDNOTA', w * .125, h * .82, w * .16) }, { px: 1024, em: .3 });
      K.kv('v', F, U(33.4), U(27.6), q + 4.5, q + 5.6, 0, .05, '#6e2f2a');      // červené dvierka vedľa tabule
      K.kv('v', F, U(83), U(79.8), q + 3.41, q + 3.82, 0, .05, '#d5d6d4');
      for (let i = 0; i < 5; i++) K.kv('vn', F, U(82.6), U(80.2), q + 3.46 + i * .07, q + 3.49 + i * .07, .05, .06, '#7d8082');
      K.kv('v', F, U(97.1), U(91.8), q + 2.98, q + 3.26, 0, .04, '#d9dbe0'); K.pis(F, U(94.5), q + 3.03, .05, .16, 'DLHÁ', { k: '#23406e', hl: 0 });
      for (const a of [18, 5.5]) {      // klimatizácie
        K.kv('v', F, U(a) - .62, U(a) + .62, q + 3, q + 4.15, .1, .5, '#bcbdb8');
        for (const h of [3.3, 3.85]) K.kv('vn', F, U(a) - .3, U(a) + .5, q + h - .23, q + h + .23, .5, .51, '#8d9190');
        for (const s of [-.5, .5]) K.kv('vn', F, U(a) + s - .03, U(a) + s + .03, q + 2.85, q + 3, 0, .5, '#8d9190')
      }
      // tehlový vstup do pivnice s mrežou a plechovou strieškou
      for (const [a, b] of [[55, 58.5], [67, 70]]) K.kv('te', F, U(b), U(a), q - .3, q + 1.05, 0, .9, '#8a5548');
      K.kv('v', F, U(67), U(58.5), q - .3, q + 1.05, .3, .35, '#2c2824');
      for (let i = 0; i < 9; i++) { const u = U(66.6) + i * .12; K.kv('vn', F, u - .012, u + .012, q - .3, q + 1.05, .8, .82, '#4a3a34') }
      K.sikma('pl', P(F, U(71.5), q + 1.38, 0), P(F, U(54), q + 1.38, 0), P(F, U(54), q + 1.1, 1.15), P(F, U(71.5), q + 1.1, 1.15), [0, 1, 0], '#9a9ca0');
      K.kv('v', F, U(71), U(54.5), q + 1.36, q + 1.5, 0, .12, '#7a3432');
      // skruž studne, guľaté stromy, zeleň
      const [cx, cz] = S(50.5, 7.6), cy = S.y(50.5, 7.6); K.tyc([cx, cy - .2, cz], [cx, cy + .16, cz], .85, '#8f8d84', 'v');
      MAL.strom(K, 0, ...S(38, 8), 2.5, .9, '#3c5230'); MAL.strom(K, 0, ...S(25.5, 8), 2.5, .9, '#3c5230')
    } }, { t: 'ple', r: 6.9, od: 0, do: 65, k: '#2f4a38', h: 1 });
D(9, 49.20608, 18.69343, { p: [[6797.9, 3210.6], [6808.8, 3208.9], [6810.9, 3222.2], [6800, 3223.9]], lo: 1, z: 1.35, v: [2.82], k: '#e2e5e8', soc: 0, ram: '#f1f1ef', dv: '#eceae6', l: 'fa', str: '#555c61', kr: '#3b4145', lem: '#33383c', zl: '#33383c',
    s: { 0: ['o30 o70'], 1: ['x'], 2: ['x', 'x'], 3: ['x'] },
    r: [{ e: 1, u: [0, 10.1], n: [null, 0], h: 3.4, poz: true, ov: .65, os: [1.1, .02] }],
    x: (K, y, H, S) => {
      const F = K.F(1), B = K.F(3), k = zmier('#e2e5e8'), d = '#2c2a29', ro = '#555c61', st = (n) => H - .62 * n, V = (u, n, o) => P(F, u, st(n) + (o || 0), n), W = K.F(0).l;
      // steny: juzna tretina podorysu je v skutocnosti otvoreny pristresok
      K.stena(F, 0, 10.1, y - 1.4, H, [], 'om', k); K.stena(B, B.l - 10.1, B.l, y - 1.4, H, [], 'om', k);
      K.kv('om', F, 10, 10.1, y - 1.4, H, -W, 0, '#e2e5e8');
      naStene(K, F, 1.72, y + .8, 1.3, 1, '#f1f1ef', 2, .01);
      K.kv('v', F, .95, 2.5, y + .72, y + .78, 0, .3, d); K.kv('vn', F, .95, 2.5, y + .98, y + 1, .27, .3, d);
      for (let i = 0; i < 9; i++) { const p = K.bod(F, 1.05 + i * .17, .17); K.krik(p[0], p[1], .15, .28, i % 2 ? '#a8284a' : '#c23a5c', y + .78) }
      // vchod s bocnymi sklami, okno na verande
      naStene(K, F, 4.95, y + .05, .75, 2.1, '#f1f1ef', 1, .01); naStene(K, F, 4.1, y + .05, .75, 2.1, '#f1f1ef', 1, .01); naStene(K, F, 7.7, y + .8, 1.2, 1.2, '#f1f1ef', 2, .01);
      K.pis(F, .36, y + 1.6, .03, .2, '107', { k: '#2b2b2b', hl: 0 });
      // strecha verandy a pristresok vlavo
      K.sikma('fa', V(2.9, -.3, .17), V(10.4, -.3, .17), V(8.3, 2.15, .12), V(2.9, 2.15, .12), [F.nx, 2, F.nz], ro);
      K.sikma('v', V(2.9, 0, -.08), V(10.4, 0, -.08), V(8.3, 2.15, -.08), V(2.9, 2.15, -.08), [0, -1, 0], '#3b4145');
      K.tyc(V(2.9, 2.2, -.02), V(8.3, 2.2, -.02), .07, '#33383c', 'v');
      const a = P(F, 10.1, 5.05 + y - 1.35, -1.1), b = P(F, 14.1, 4.95 + y - 1.35, -1.1), c = P(F, 14.6, y + 1, 1.9), e = V(8.3, 2.15, .1), g = P(F, 14.1, y + 1, -6), h = P(F, 10.3, y + 1, -6), dn = (q) => [q[0], q[1] - .1, q[2]];
      K.sikma('fa', a, b, c, e, [F.nx, 2, F.nz], ro); K.sikma('fa', b, a, h, g, [-F.nx, 2, -F.nz], ro);
      K.sikma('v', dn(a), dn(b), dn(c), dn(e), [0, -1, 0], '#3b4145'); K.sikma('v', dn(b), dn(a), dn(h), dn(g), [0, -1, 0], '#3b4145'); K.tyc(e, c, .06, '#33383c', 'v');
      for (const [u, n, t] of [[13.9, 1.5, 1.1], [13.9, -5.7, 1], [10.6, -5.7, 1]]) K.kv('v', F, u - .07, u + .07, y - 1.5, y + t, n - .07, n + .07, d);
      // veranda: podlaha, drevo pod nou, stlpy, zabradlie, kvety
      K.kv('v', F, 2.95, 8.4, y - .16, y, 0, 2.05, '#b9b6ae'); K.kv('v', F, 3, 8.35, y - 1.5, y - .16, 0, 1.6, '#4a3b2e');
      for (let i = 0; i < 40; i++) for (let j = 0; j < 4; j++) K.kv('vn', F, 3.05 + i * .13, 3.15 + i * .13, y - .72 + j * .13, y - .62 + j * .13, 1.6, 1.68, (i * 7 + j * 5) % 3 ? '#b08a5c' : '#8a6a48');
      for (const u of [2.98, 4.5, 5.05, 6.6, 8.2]) K.kv('v', F, u - .07, u + .07, y, st(2) - .08, 1.93, 2.07, d);
      K.zabr(F, 2.98, 8.3, y, 2, d, .8);
      for (const u of [4.1, 6]) { const p = K.bod(F, u, 2.12); K.krik(p[0], p[1], .22, .3, '#a8385a', y + .62) }
      // solarne panely
      K.sikma('v', V(6.2, -.7, .1), V(9.2, -.7, .1), V(9.2, -4.4, .1), V(6.2, -4.4, .1), [F.nx, 2, F.nz], '#23262c');
      for (const u of [6.2, 7.2, 8.2, 9.2]) K.tyc(V(u, -.7, .11), V(u, -4.4, .11), .018, '#5a6066', 'vn');
      for (const n of [-.7, -2.55, -4.4]) K.tyc(V(6.2, n, .11), V(9.2, n, .11), .018, '#5a6066', 'vn');
      // komin a satelit
      komin(K, F, 3.65, -4.8, H + 2.3, H + 4.05, '#b4b0a8', .85);
      K.tyc(P(F, 4.75, H + 2.9, -5), P(F, 4.75, H + 3.6, -5), .03, '#6b6f72', 'vn');
      const o = []; for (let i = 0; i < 8; i++) o.push(P(F, 4.75 + .32 * Math.cos(i * .785), H + 3.6 + .5 * Math.sin(i * .785), -4.9 + .12 * Math.cos(i * .785)));
      for (const s of [1, -1]) { const N = [F.nx * s, 0, F.nz * s]; K.sikma('vn', o[0], o[1], o[2], o[3], N, '#5d6468'); K.sikma('vn', o[0], o[3], o[4], o[7], N, '#5d6468'); K.sikma('vn', o[4], o[5], o[6], o[7], N, '#5d6468') }
      // skrinka v muriku
      const L = S.F(58.2, 5.15), yl = S.y(58.2, 5.4) + .4; K.kv('v', L, -.38, .38, yl, yl + .58, -.1, .03, '#b4b6b2'); K.kv('vn', L, -.08, .08, yl + .33, yl + .43, .03, .04, '#2e3133'); K.kv('vn', L, .14, .28, yl + .33, yl + .43, .03, .04, '#2e3133'); K.kv('vn', L, -.36, .36, yl + .24, yl + .25, .03, .035, '#8a8c88');
      // zelen
      for (const [q, r, v, w, f] of [[33, 4.6, 1.4, 1.2, '#3b5526'], [38, 4.6, 1.5, 1.3, '#415c2a'], [42.5, 4.7, 1.2, 1, '#3b5526'], [55, 4.8, .95, .85, '#657f38'], [69, 4.8, .9, .8, '#657f38']]) MAL.krik(K, 0, ...S(q, r), v, w, f);
      MAL.tujaF(K, 0, ...S(71, 15), 5.2, .9, '#2f4a2a'); MAL.tujaF(K, 0, ...S(74, 15.5), 4.6, .9, '#2f4a2a');
      // drevena strieska v zahrade
      const Z = S.F(68.5, 9.5), z0 = S.y(68.5, 9.5), q = (u, n, t) => P(Z, u, z0 + t, n);
      for (const u of [-.7, .7]) K.kv('v', Z, u - .06, u + .06, z0, z0 + 1.7, -.06, .06, '#5a4636');
      K.sikma('pl', q(-1.1, .7, 1.35), q(1.1, .7, 1.35), q(1.1, -.2, 2.2), q(-1.1, -.2, 2.2), [Z.nx, 1, Z.nz], '#b5b3ae'); K.sikma('pl', q(-1.1, -1, 1.35), q(1.1, -1, 1.35), q(1.1, -.2, 2.2), q(-1.1, -.2, 2.2), [-Z.nx, 1, -Z.nz], '#b5b3ae')
    } }, [{ t: 'tyc', r: 5.4, od: 0, do: 53.5, k: '#2a2c2e', h: .9, m: [.42, '#a8665a', 'te', '#b57a6c'], s: ['#a8665a', 'te', 1.3] }, { t: 'mur', r: 5.4, od: 53.5, do: 61.5, m: [1.35, '#a8665a', 'te', '#b57a6c'] }, { t: 'tyc', r: 5.4, od: 61.5, do: 100, k: '#2a2c2e', h: .9, m: [.42, '#a8665a', 'te', '#b57a6c'], s: ['#a8665a', 'te', 1.3] }]);
D(13, 49.206376, 18.69283, { lo: 1, z: .78, v: [2.85], k: '#d0cbc1', soc: [.02, '#b0766a', 'te'], ram: '#5a4334', dv: '#6a4f3a', str: '#c6cac9', l: 'fa', kr: '#47524d', lem: '#5a3a34', zl: '#5a3a34',
    s: { 2: [''], 3: ['d28 d72'], 1: ['v40 o75'], 0: ['o30 o70'] },
    r: [{ e: 2, h: 4.95, hb: 1, ov: .45, kom: [[.4, .4, .4, '#a89a8c']] }], vch: [{ e: 1, u: 40, zab: '#5b5f63' }],
    x: (K, y, H, S) => {
      const F = K.F(2);
      // podhlad nad ulicou, pivnicne okienko
      K.sikma('v', P(F, -.4, H - .1, 0), P(F, F.l + .4, H - .1, 0), P(F, F.l + .4, H - .56, .44), P(F, -.4, H - .56, .44), [0, -1, 0], '#47524d');
      K.kv('v', F, 2.94, 3.36, y - .37, y - .03, 0, .06, '#5a4334'); K.kv('v', F, 2.99, 3.31, y - .33, y - .07, .06, .065, '#1d2226');
      // vetracia rurka nad soklom
      K.kv('vn', F, 3.12, 3.36, y + .06, y + .26, 0, .01, '#8f8a80'); K.tyc(P(F, 3.24, y + .17, 0), P(F, 3.3, y + .13, .2), .06, '#c9cbca', 'vn');
      // drevo za pletivom vpravo od domu
      const L = S.F(96, 4.25), y0 = S.y(96, 4.25), w = 1.65; K.kv('v', L, -w, w, y0 - .1, y0 + .98, -.8, -.03, '#4a3829');
      for (const u of [-1.7, -.2]) K.kv('v', L, u - .04, u + .04, y0 - .1, y0 + 1.15, .06, .14, '#8a3f38');
      for (let j = 0; j < 8; j++) for (let i = 0; i < 24; i++) { const u = -w + .08 + i * .135 + (j % 2) * .05, r = .058 + ((i * 7 + j * 3) % 4) * .006, t = y0 + .07 + j * .13; K.tyc(P(L, u, t, -.1), P(L, u, t, .02 + (i * 5 + j) % 3 * .02), r, ['#8f7350', '#7a5e40', '#a1865f'][(i + j * 2) % 3], 'vn') }
    } });
D(15, 49.206314, 18.692559, { lo: 1, z: .7, v: [3.53], k: '#e0cfa2', soc: [.02, '#8a4a3c'], ram: '#5a4630', sam: ['#d8c48a', .1], str: '#8a4c4a', l: 'sk', kr: '#6a3432', lem: '#5e2f2d', zl: '#5e2f2d',
    s: { 0: ['o58:1.2x1.4@.95 o76.5:.5x.92@1.3/1 o86.5:.5x.92@1.3/1'], 3: ['d50'], 1: ['o30 o70'], 2: ['v50'] },
    r: [{ e: 0, h: 4, hb: 1, ov: .6, kom: [[.5, .55, .35, '#7d6a58']] }], zv: [0, 3],
    x: (K, y, H, S) => {
      const F = K.F(0);
      // smreky pri ulici, tuja a kvitnuci ker pred stenou
      for (const [q, m, v, w] of [[29.8, 4.7, 5.2, 1.5], [14, 7, 3.9, 1.3]]) for (const [a, b] of [[.6, 1], [.8, .74], [.93, .46], [1.03, .2]]) MAL.tujaF(K, 0, ...S(q, m), v * a, w * b, '#2c4219');
      MAL.tujaF(K, F, 3.9, 1.5, 2.7, 1.1, '#3f6a34'); MAL.krik(K, F, 6.3, 2.4, 2.3, 1.3, '#cdb7a6');
      // zeleny doskovy plot
      MAL.plotik(K, F, [[-1, 3.2], [3.6, 3.2]], { t: 'dos', h: 1, k: '#2f5a45' })
    } });
D(17, 49.206478, 18.692068, { lo: 1, z: .8, v: [3.35, .8], k: '#b8ad9c', kf: { 6: '#b8ad9c', 7: '#b3b5ad', 8: '#b3b5ad', 9: '#b3b5ad' }, soc: 0, ram: BI, str: '#454b50', l: 'sk', kr: '#5a3f34', lem: '#5a3f34', zl: '#2b2f31',
    s: { 5: ['m33:.52x.8@1.58/1', ''], 4: ['o50', ''], 3: ['x', 'x'], 2: ['x', 'x'], 1: ['x', 'x'], 0: ['', ''], 6: ['', ''], 7: ['m77:.42x.63@1.7/1', 'x'], 8: ['v35 o70', 'x'], 9: ['', 'x'] },
    r: [{ e: 5, u: [0, 7.9], n: [-7.95, 0], h: 3.75, poz: true, ap: .55, pv: [.45, .45], os: [.7, .45], ov: .5, st: '#b8ad9c', kom: [[.6, .5, .35, '#3a3f43']], sv: { 1: [[.28, .5, .7, 1, '#dfe6ea'], [.53, .5, .7, 1, '#dfe6ea']] } }], zv: [],
    x: (K, y, H, S) => {
      const A = K.F(5), J = K.F(1), Z = K.F(4), P7 = K.F(7), N = K.F(3), W = K.F(2), b = y - .8, k = zmier('#b8ad9c'), zk = zmier('#b8a87b');
      K.kv('om', A, 7.78, 7.9, b + 4.1, H, -7.95, -.05, '#b8ad9c'); K.stena(Z, -3.6, 0, b, H, [], 'om', k); K.stena(J, 0, 7.35, b, H, [], 'om', k);      // štít nad prístavbou, západ a juh
      const p0 = K.bod(A, 0, 0), p1 = K.bod(A, 1, 0), sm = [p1[0] - p0[0], 0, p1[1] - p0[1]];
      for (const [u, z] of [[0, -1], [7.9, 1]]) K.sikma('om', P(A, u, H - .02, 0), P(A, u, H - .02, -7.95), P(A, u, H + 2.25, -5.35), P(A, u, H + 2.25, -2.18), sm.map(q => q * z), '#b8ad9c');      // štíty pod polovalbou
      K.kv('v', A, 7.88, 7.94, b + 4.35, b + 6.2, -2.7, -1.75, '#e9e9e6'); K.kv('gl', A, 7.9, 7.955, b + 4.5, b + 6.08, -2.58, -1.87, '#39444c');      // balkónové dvere na strechu prístavby
      naStene(K, J, 1, y + 1, 1.1, 1.3, BI, 2, .02); naStene(K, J, 4.6, y, 2, 2.1, BI, 2, .02);
      K.kv('v', P7, -.05, 2.67, b + 4.15, b + 4.3, -5.6, .15, '#a3a297');      // plochá strecha prístavby so strieškou
      for (const [F, a, c] of [[N, 0, N.l], [W, 0, W.l], [J, 7.35, J.l]]) K.stena(F, a, c, b, b + 3.05, [], 'om', zk);      // nízka časť vzadu
      K.kv('v', N, -.15, N.l + .1, b + 3.05, b + 3.2, -3.75, .2, '#5b3a30');
      MAL.pergola(K, J, 1.7, 7.3, 0, 3.6, y + 2.5, '#6b4a38', '#c3ced4');
      K.kv('vn', A, 5.02, 5.9, b + 2.26, b + 2.37, 0, .03, '#aaa08f'); K.kv('vn', A, 5.02, 5.9, b + 3.19, b + 3.43, 0, .03, '#aaa08f'); K.kv('vn', A, 5.58, 5.9, b + 2.37, b + 3.19, 0, .03, '#aaa08f');
      K.kv('vn', A, 4, 4.14, b + 3.82, b + 3.95, 0, .06, '#1f1f1f');
      for (const u of [.4, 1.1]) K.kv('vn', P7, u, u + .13, b + 3.5, b + 3.63, 0, .06, '#1f1f1f');
      K.kv('vn', A, 7.45, 7.72, b + 3.3, b + 3.5, 0, .02, '#e8e8e4'); K.kv('vn', A, 7.12, 7.39, b + 3.3, b + 3.5, 0, .02, '#e8e8e4');
      K.pis(A, 7.585, b + 3.33, .03, .13, '81', { k: '#a03030', hl: 0 });
      K.kv('dl', A, 1.6, 5.4, b, b + 1.15, .5, 1.2, '#747b7e');      // zložená dlažba za plotom
      const L = S.F(42.6, 4.02), yl = S.y(42.6, 4.02) + 1.05; K.kv('v', L, -.2, .2, yl, yl + .5, 0, .16, '#b9b8b0'); K.kv('vn', L, -.13, .13, yl + .36, yl + .39, .16, .165, '#3a3a3a')
    } }, { t: 'ple', r: 4.1, do: 93, k: '#2f5a3c', p: '#1d3327', h: 1.55, s: ['#1f4a30', 'v', 1.95, 2.5, .07], br: [[42.3, 1.25, '#8b8d88', 'tyc', 1.75]] });
D('garaz17', 49.206746, 18.691487, { lo: 1, z: .3, v: [2.2], k: '#aeaba3', soc: 0, l: 'fa', str: '#b9c0c4', kr: '#6d6a64', lem: '#8d9296', zl: '#8d9296',
    s: { 0: ['x'], 1: ['x'], 2: ['x'], 3: ['g50:2.2x2'] },
    r: [{ e: 2, t: 'pult', hs: 'n1', u: [3.6, null], h: .45, ov: .15, st: '#aeaba3' }],
    x: (K, y, H, S) => {
      const J = K.F(2), N = K.F(0), k = zmier('#aeaba3'), b = y - .3;
      K.stena(J, 3.6, J.l, b, H, [], 'om', k); K.stena(N, 0, N.l - 3.6, b, H, [], 'om', k);      // krytá časť
      K.kv('v', J, 3.6, 3.7, b, H, -3.1, 0, '#8b7a68');
      const q = (u, n, d) => { const t = (n + 3.1) / 3.1; return P(J, u, H + .45 * t + d, n) };      // pásy plechu na streche
      for (const [a, c, m, n, f] of [[6.6, 8.1, -2.3, -.7, '#2b3036'], [4.7, 6.3, -2.3, -.7, '#2b3036'], [3.6, 4.2, -3.1, 0, '#8a5a4c']]) K.sikma('v', q(a, n, .24), q(c, n, .24), q(c, m, .24), q(a, m, .24), [0, 1, 0], f);
      for (const [u, n] of [[.1, -.1], [1.8, -.1], [.1, -3], [1.8, -3]]) K.kv('dr', J, u - .06, u + .06, b, b + 1.9, n - .06, n + .06, '#6f5a45');      // otvorený sklad
      K.kv('dr', J, 1.9, 3.3, b, b + 1, -2.4, -.8, '#a98a5c'); K.kv('v', J, .4, 1.6, b, b + .7, -1.8, -.5, '#9a9da0'); K.kv('te', J, .6, 1.7, b, b + .6, -2.9, -2.1, '#a5604a')
    } });
D(21, 49.206475, 18.691491, { skry: [[6665.6, 3166.7]], p: [[6662.2, 3165.9], [6667, 3170], [6650, 3193], [6645, 3189.6]], lo: 1, z: 2.5, v: [3.5], k: '#d3d0c8', soc: 0, ram: BI, str: '#6a6764', kr: '#6d6a66', lem: '#5a5654', zl: '#6d6a66',
    s: { 0: [''], 3: ['o15 o38 o62 o85'], 1: ['v40 o70'], 2: ['o50'] },
    r: [{ e: 0, h: 2.9, poz: false, ap: .55, os: .15, ov: .35, st: '#cfccc4' }], zv: [],
    x: (K, y, H, S) => {
      const F = K.F(0), b = y - 2.5;
      K.kv('om', F, .4, 5.85, b + 2.95, b + 5.4, 0, .03, '#aeaaa1');      // sivá omietka po zbúranej časti
      K.kv('te', F, .1, 6.2, b + 5.52, b + 5.6, 0, .07, '#8f6a56');
      for (const [u0, u1, y0, y1] of [[.1, 5.9, 2.3, 2.8], [5.95, 6.2, 2.6, 5.3], [2.9, 3.7, 8.1, 8.4], [2.2, 3.1, 7, 7.5], [1.6, 2.5, 6.4, 6.9], [4.6, 5.4, 5.7, 6]]) K.kv('v', F, u0, u1, b + y0, b + y1, 0, .02, '#b39683');      // odkryté tehly
      K.oval(F, 3.93, b + 7.37, .16, .26, -.06, { ram: '#c9b98a', sam: '#d8cfb4', sk: '#5a4a30' });
      const G = S.F(22, 6), yg = S.y(22, 6); K.kv('te', G, -.28, .28, yg - .3, yg + 1.9, -.28, .28, '#7a4436'); K.kv('v', G, -.34, .34, yg + 1.9, yg + 2, -.34, .34, '#7a4a3c');
      MAL.plocha(K, 0, [S(29, 4.4), S(25, 7), S(17, 14.5), S(30, 14.5), S(44, 7.2), S(35, 4.6)], '#85837d', 'v')
    } }, { t: 'ple', r: 6, do: 21, k: '#4a4038', h: 1.2, m: [.55, '#3a3633', 'v', '#3a3633'], s: ['#4a4038', 'v', 1.8, 2.5, .04] });
  D(27, 49.206796, 18.690643, { p: [[6597.7, 3129.6], [6604.5, 3133.3], [6599.6, 3144.4], [6592.4, 3140.6]], lo: 1, z: 1.95, v: [2.4, 3.51], k: '#d3d4d0', k1: '#6f5f63', soc: 0, ram: '#33373a', dv: '#26282b', gar: '#35393d', rol: '#2b2d30', str: '#a9aaa7', l: 'fa', kr: '#4b4b4c', lem: '#3b3f44', zl: '#3b3f44',
    s: { 0: ['x', 'o72:1.6x2.06@.74/2!'], 1: ['x', 'o30 o70'], 2: ['B40 o80', 'o30@1.3 o70@1.3'], 3: ['o35', 'o30@1.3 o70@1.3'] },
    r: [],
    x: (K, y, H, S) => {
      const F = K.F(0), W = K.F(1), b = y - 1.95, p = '#6f5f63', t = '#47444a', a = '#33383d', g = K.po(F, 0, -1.5), L = F.l;
      // pultová strecha stúpa doľava, nad ulicu presahuje 0,7 m
      const [R0, R1, N0] = rozsah(K, F), h = u => b + 7.86 + .5 * u / L, U0 = R0 - .25, U1 = R1 + .4, A = N0 - .4, Z = .7, q = K.bod(F, 0, 0), w = K.bod(F, 0, 1), v = K.bod(F, 1, 0);
      const no = [w[0] - q[0], 0, w[1] - q[1]], uo = [v[0] - q[0], 0, v[1] - q[1]], mi = a => a.map(c => -c), B = (u, n, d) => P(F, u, h(u) + d, n), T = .2;
      K.sikma('fa', B(U0, Z, T), B(U1, Z, T), B(U1, A, T), B(U0, A, T), [0, 1, 0], '#a9aaa7'); K.sikma('v', B(U0, Z, 0), B(U1, Z, 0), B(U1, A, 0), B(U0, A, 0), [0, -1, 0], '#4b4b4c');
      for (const [u, n, u2, n2, s] of [[U0, Z, U1, Z, no], [U0, A, U1, A, mi(no)], [U0, Z, U0, A, mi(uo)], [U1, Z, U1, A, uo]]) K.sikma('v', B(u, n, 0), B(u2, n2, 0), B(u2, n2, T), B(u, n, T), s, '#3b3f44');
      const km = zmier('#d3d4d0'), kl = (G, s) => { const a = K.bod(G, 0, 0), e = K.bod(G, G.l, 0), z = c => h((c[0] - q[0]) * uo[0] + (c[1] - q[1]) * uo[2]); K.sikma('om', [a[0], H - .02, a[1]], [e[0], H - .02, e[1]], [e[0], z(e), e[1]], [a[0], z(a), a[1]], s, km) };
      kl(F, no); kl(W, uo); kl(K.F(2), mi(no)); kl(K.F(3), mi(uo));
      // zapustený vchod vľavo
      K.stena(g, 3.9, L, b + 1.2, b + 4.33, [], 'om', zmier(t)); K.stena(W, 1.5, W.l, b - .3, b + 4.33, [], 'om', zmier(p));
      K.kv('v', F, 0, L, b + 4.27, b + 4.33, -1.5, 0, '#8d8d8b'); K.kv('dl', F, 4.09, L, b + 1.5, b + 1.88, -1.5, .1, '#8b8985');
      K.kv('v', g, 4.2, 5.43, b + 1.88, b + 3.98, 0, .05, '#1f2225'); K.kv('v', g, 4.3, 5.0, b + 1.95, b + 3.9, .05, .08, '#30343a'); K.kv('vn', g, 4.86, 4.9, b + 2.4, b + 3.4, .08, .13, '#b5b8ba');
      // garáž predsadená pred poschodie
      K.kv('om', F, 3.38, 4.09, b + 1.5, b + 4.97, -1.5, .7, p); K.kv('om', F, .05, .74, b + 1.5, b + 4.97, -.2, .7, p); K.kv('om', F, .74, 3.38, b + 4.35, b + 4.97, -.2, .7, p);
      K.kv('v', F, .74, 3.38, b + 1.5, b + 4.35, .2, .3, '#35393d'); for (let i = 1; i < 5; i++) K.kv('vn', F, .74, 3.38, b + 2 + i * .47, b + 2.02 + i * .47, .3, .305, '#1d2022');
      // zábradlie balkóna
      for (let i = 0; i < 7; i++) { const h = b + 5.06 + i * .125; K.kv('v', F, .05, 4.2, h, h + .055, .66, .69, a); K.kv('v', F, 4.17, 4.2, h, h + .055, 0, .69, a); K.kv('v', F, .05, .08, h, h + .055, 0, .69, a) }
      K.kv('v', F, .02, 4.23, b + 5.92, b + 5.97, .64, .71, a); K.kv('v', F, 4.16, 4.22, b + 5.92, b + 5.97, 0, .7, a); K.kv('v', F, .03, .09, b + 5.92, b + 5.97, 0, .7, a);
      for (let i = 0; i < 4; i++) { const u = .08 + i * 1.363; K.kv('v', F, u - .03, u + .03, b + 4.97, b + 5.95, .64, .7, a) }
      K.kv('vn', F, 3.7, 3.93, b + 5.03, b + 5.19, .7, .72, '#e4e6e6'); K.kv('vn', F, 3.45, 3.68, b + 5.03, b + 5.19, .7, .72, '#e4e6e6');
      K.pis(K.po(F, 0, .7), 3.815, b + 5.11, .03, .1, '418', { k: '#22303c', hl: 0 }); K.pis(K.po(F, 0, .7), 3.565, b + 5.11, .03, .1, '27', { k: '#b03030', hl: 0 });
      // štrkový dvor, kôš, betónový poklop, hračky a kočík
      const D0 = S.F(50, 4.4); MAL.plocha(K, D0, [[4.3, 1], [-5.6, 1], [-5.6, -2.6], [4.3, -2.6]], '#8f8e89', 'v');
      MAL.smetiak(K, 0, ...S(7.5, 4), '#3f6b45'); const Q = S.F(12, 6), yq = S.y(12, 6); K.kv('vn', Q, -.42, .42, yq, yq + .14, -.4, .4, '#a39f90');
      const n = [[7.1, '#c4386e'], [6.65, '#3c3f45'], [6.3, '#5da23c'], [5.9, '#b03a3a']]; for (const [u, f] of n) { K.kv('vn', F, u - .14, u + .14, b + 2, b + 2.3, -.7, -.5, f); K.kv('vn', F, u - .02, u + .02, b + 1.9, b + 2.6, -.62, -.58, f) }
      K.kv('vn', F, 5.0, 5.45, b + 2.25, b + 2.6, -.7, -.1, '#3a3f49'); K.kv('vn', F, 5.0, 5.45, b + 2.6, b + 2.9, -.7, -.45, '#4a505b'); for (const u of [5.0, 5.45]) K.tyc(P(F, u, b + 1.9, -.6), P(F, u, b + 2.9, .05), .02, '#24272b', 'vn');
      MAL.krik(K, 0, ...S(-3, 14), 4.8, 1.7, '#4f6b32')
    } });
  D(123, 49.206751, 18.690785, { lo: 1, z: 1.2, v: [2.3], k: '#d8cbb0', soc: 0, str: '#b98078', l: 'sk',
    s: { 0: ['o20 v50 o80'], 1: ['o30 o70'], 2: ['o25 B55 o82'], 3: ['o50'] },
    r: [{ e: 0, h: 1.8, poz: true, kom: [[.4, .5, .7]] }],
    x: (K, y, H, S) => {
      // vysoké tuje pri ulici, k susedovi klesajú
      for (const [a, m, h, r] of [[6, 5.6, 8.6, 1.7], [22, 5.4, 9, 1.8], [38, 5.6, 9.2, 1.8], [54, 5.4, 9.4, 1.8], [69, 5.6, 8, 1.6], [81, 5.8, 6.6, 1.4], [92, 6.4, 5.8, 1.2]]) MAL.tujaF(K, 0, ...S(a, m), h, r, '#4a5829');
      // elektrické skrinky na doske a oranžová rúra
      const L = S.F(96, 3.7), yl = S.y(96, 3.7) + .35;
      K.kv('v', L, -.75, .75, yl - .08, yl, -.2, .2, '#8b8578'); for (const u of [-.7, .7]) K.kv('v', L, u - .04, u + .04, yl - .5, yl, -.1, 0, '#6d675b');
      K.kv('v', L, 0, .68, yl, yl + .66, -.15, .15, '#b9b8b0'); K.kv('v', L, -.4, -.03, yl, yl + .7, -.15, .15, '#aeb2b3');
      K.kv('vn', L, .42, .54, yl + .45, yl + .56, .15, .155, '#c05a45'); K.kv('vn', L, .28, .4, yl + .06, yl + .2, .15, .155, '#d9b93c');
      K.tyc(P(L, .02, yl + .6, .2), P(L, -.65, yl + .56, .2), .06, '#cf6a45', 'v')
    } }, [{ t: 'ziv', r: 4.6, od: 0, do: 86, h: 6, k: '#5b6a33' }, { t: 'lat', r: 4.4, od: 86, do: 94, h: 1.2, k: '#7d6a4d', w: .1, md: .05 }]);
  D('garaz31', 49.206883, 18.690506, { lo: 1, k: '#dccb98', v: [2.15], z: .55, soc: 0, gar: '#55443a', kr: '#4a3b34', lem: '#3a2e2a', zl: '#33302f',
    s: { 0: [''], 1: [''], 2: ['g50:2.6x1.85'], 3: [''], 4: [''], 5: [''] },
    r: [{ e: 2, t: 'pult', hs: 'u1', h: .7, ov: .3, u: [-2.72, null], k: '#6a4a42', st: '#dccb98' }],
    x: (K, y, H, S) => {
      const F = K.F(0), h = '#5a473d';
      K.stena(F, 0, F.l, y - .4, H, [], 'om', zmier('#dccb98'));
      K.kv('om', F, 0, F.l, y - .4, H, 0, .78, zmier('#dccb98'));      // predok zarovnaný s garážou
      K.kv('v', F, .28, 2.65, y - .1, y + 1.85, .78, .82, h);      // hnedé latkové vráta
      for (let u = .34; u < 2.6; u += .16) K.kv('vn', F, u, u + .12, y - .08, y + 1.83, .82, .84, '#665146');
      MAL.plotik(K, F, [[-.1, .2], [-1.9, .2]], { t: 'lat', h: 1.6, k: '#9b9c5c', w: .12, md: .03 });
      for (const [p, m, v, r] of [[74, 6, 4.5, 1.3], [80, 5.6, 5.5, 1.6], [86.5, 6, 4.5, 1.3]]) MAL.strom(K, 0, ...S(p, m), v, r, '#4a6535');      // orgován
      MAL.smetiak(K, 0, ...S(70.5, 2.75)); MAL.smetiak(K, 0, ...S(77, 2.75));
      const [sx, sz] = S(66.3, 3.8), sy = S.y(66.3, 3.8); K.tyc([sx, sy - .2, sz], [sx, sy + 7, sz], .13, '#6f5d4e', 'v');      // drevený stĺp vedenia
      const B = S.F(62.6, 3.3), g = S.y(62.6, 3.3); K.kv('v', B, -.25, .1, g - .2, g + 1.55, -.12, .12, '#aaa698');      // betónový stĺp
      const L = S.F(94.5, 3.3), q = S.y(94.5, 3.3); K.kv('v', L, -.36, .36, q + .4, q + 1.25, .1, .24, '#a59c82')
    } }, { t: 'mur', r: 3.3, od: 62, do: 100, m: [1.35, '#b7a274', 'tv', '#94835c'] });
  D(29, 49.206571, 18.690284, { p: [[6577.9, 3143.2], [6582, 3145.2], [6574, 3162], [6577.6, 3163.9], [6574.6, 3169.4], [6565.3, 3165.2]], lo: 1, z: 1.5, v: [2.6], k: '#e6d3a8', soc: 0, str: '#8a5358', l: 'sk',
    s: { 0: ['o50'], 1: ['o10 o27 v42 o60 o82'], 2: ['v50'], 3: ['o50'], 4: ['o25 B60'], 5: ['o12 m30 o48 o68 o88'] },
    // dlhé nízke krídlo a naprieč vyššia valba vzadu, podľa satelitu
    r: [{ e: 0, u: [-.65, 4.6], n: [-21, 0], h: 1.9, poz: false, ov: .55 }, { e: 4, n: [-6.3, 0], h: 2.8, poz: true, hb: 1, ov: .5, kom: [[.5, .4, .5]] }] });
  D(31, 49.206873, 18.690258, { lo: 1, z: 1.95, v: [2.85, .7], k: '#e0c498', soc: [.02, '#b88a5c', 'ka'], ram: '#f1f1ee', dv: '#f1f1ee', str: '#6b4c42', kr: '#e2cda6', lem: '#3f302c', zl: '#33302f',
    s: { 0: ['o60:.85x1.5@.9/1', ''], 1: ['', ''], 2: ['', ''], 3: ['B50', '', 'o50'], 4: ['o25 o50 o75', ''], 5: ['o22.5:.97x1.26@.9/2 w50:1.7x1.98 b67:.5x2.05 t78:1.75x1.1@.98', '', ''] },
    r: [{ e: 5, h: 5.3, poz: false, os: [.5, 1.35], ov: .4, kom: [[.8, .56, .3, '#d8d4cc']] }],
    x: (K, y, H, S) => {
      const F = K.F(5), l = F.l, k = '#e0c498', b = '#f1f1ee', f = y + 2.85;
      K.kv('om', F, -.03, l, y + 2.42, y + 2.72, 0, 1, zmier(k));      // doska balkóna
      for (const s of [0, 1]) for (const [a, c, h] of [[0, .27, .02], [.27, .54, .27]]) K.kv('om', F, s ? l - c : a, s ? l - a : c, y + 2.7, H + h, 0, 1, zmier(k));      // bočné steny balkóna
      K.zabr(F, .54, l - .54, y + 2.72, .95, '#8d8a86', .95);
      for (const [a, c] of [[0, .4], [3.65, 4.1]]) K.kv('om', F, a, c, y - .3, y + 2.42, .55, .95, zmier(k));      // stĺpy
      naStene(K, F, l - 3.98, y + 3.72, 1.3, 1.25, b, 2, .01); naStene(K, F, l - 4.93, y + 2.9, .56, 2.07, b, 1, .01); naStene(K, F, l - 5.5, y + 3.72, .58, 1.25, b, 1, .01);
      K.kv('dl', F, 0, l, y - .5, y - .02, 0, 1.1, '#b98f66'); K.schody(F, 4.1, 6, y - .5, y - .02, 1.1, .3, '#b98f66');
      K.zabr(F, .45, 3.6, y, .9, '#8d8a86', .9);
      K.kv('v', F, l / 2 - .82, l / 2 + .82, y + .03, y + 1.94, .02, .06, b); for (const [u, h, w] of [[-.64, 1.25, .07], [.64, 1.25, .07], [-.22, 1.2, .06], [.22, 1.2, .06], [0, 1.45, .1]]) K.kv('vn', F, l / 2 + u - w, l / 2 + u + w, y + h, y + 1.72, .06, .07, '#2b3236');      // biele dvere s malými sklami
      for (const u of [3.4, 4.5, 5.6]) MAL.krik(K, K.F(0), u, .9, .8, .5, '#4f7037');
      MAL.svetlo(K, F, l * .5, y + 5.4);
      // stĺpy plota z tvárnic, skrinka na múre
      for (const p of [13, 34.7, 48.1, 61.4, 72]) { const P0 = S.F(p, 3.45), g = S.y(p, 3.45); K.kv('tv', P0, -.24, .24, g - .3, g + 1.3, -.2, .2, '#b7a274'); K.kv('v', P0, -.27, .27, g + 1.3, g + 1.36, -.23, .23, '#94835c') }
      const L = S.F(2.2, 3.3), g = S.y(2.2, 3.3); K.kv('v', L, -.4, .4, g + .4, g + 1.25, .1, .24, '#a59c82')
    } }, [{ t: 'mur', r: 3.3, od: 0, do: 5.6, m: [1.35, '#b7a274', 'tv', '#94835c'] },
    { t: 'tyc', r: 3.45, od: 5.6, do: 100, k: '#1f2123', h: .78, m: [.42, '#b7a274', 'tv', '#94835c'], br: [[8.8, 1.1, '#1f2123', 'tyc', 1.25]] }]);
  D(33, 49.206972, 18.690038, { lo: 1, z: 1.3, v: [2.55, 1.65], k: '#b9aaa7', soc: 0, ram: '#24262a', dv: '#1f2124', gar: '#2a2e30', str: '#5f443f', kr: '#3d2a26', lem: '#33231f', zl: '#33231f',
    s: { 0: ['v12:1.05x2.1/2 u46:.57x.72@1.43/1', '', 'o28:1.02x1.46@-.56/1'], 1: ['', 'x'], 2: ['g48:2.02x1.9', 'x'], 3: ['m50 o75', 'x'], 4: ['B50', '', 'o50:1.2x1.4@-.3'], 5: ['o35 o70', ''] },
    r: [{ e: 0, n: [null, 0], h: 2.86, poz: false, os: .8, ov: .75 }, { e: 2, f: 1, dy: -.05, u: [-.85, 3.95], n: [-3.1, 0], h: 1.05, poz: false, ov: .43, os: [0, .8] }],
    x: (K, y, H, S) => {
      const F = K.F(0), G = K.F(2), B = K.F(3), k = zmier('#b9aaa7'), R = rozsah(K, F)[1], d = '#33231f';
      K.stena(F, F.l, R, y + 2.5, H, [], 'om', k); K.stena(B, 3.05, B.l, y + 2.5, H, [], 'om', k);      // poschodie nad garážou a bok
      naStene(K, F, F.l + 1.12, y + 3.66, .98, 1.42, '#24262a', 1, .01);
      for (const [u, h] of [[R / 2, 2.5], [R / 2 - 2.2, 1.05], [R / 2 + 2.2, 1.05], [.1, -.45], [R - .1, -.45]]) K.kv('vn', F, u - .08, u + .08, H + h - .1, H + h + .1, 0, .78, d);      // väznice pod štítom
      for (const [u, h] of [[1.55, .72], [-.6, -.12], [3.7, -.12]]) K.kv('vn', G, u - .07, u + .07, y + 2.5 + h - .08, y + 2.5 + h + .08, 0, .78, d);
      K.pis(G, .55, y + 2.13, .03, .27, '234', { k: '#231f1e', hl: 0 });
      const L = S.F(49.6, 3.55), yl = S.y(49.6, 3.55) + .78; K.kv('v', L, -.22, .22, yl, yl + .4, 0, .12, '#3b4a5c'); K.kv('vn', L, -.05, .17, yl + .27, yl + .3, .12, .125, '#c9ccce', 1)
    } }, { t: 'mur', r: 3.7, m: [1.35, '#93827a', 'kn', '#a8948a'], br: [[24.2, 5.7, '#4a5a70', 'vod', 1.3], [44.9, 1.05, '#4a5a70', 'vod', 1.3]] });
  D(35, 49.206959, 18.689693, { lo: 1, k: '#d6d6da', v: [3.1], z: .9, soc: [.35, '#8f8c88', 'om'], ram: '#f1f1ee', dv: '#5b4032', str: '#8a5f54', kr: '#d9d5cb', lem: '#5a4640', zl: '#4a403c',
    s: { 0: ['o30 o70'], 1: ['o23:1.1x1.5@1.1 o52:1.1x1.5@1.1 o80:1.1x1.5@1.1'], 2: ['o47:1.2x1.5@1.1 v80:1x2.1'], 3: ['o30 o70'] },
    r: [{ e: 1, h: 4.2, poz: false, hb: 1, ov: .5, kom: [[.8, .84, -.6, '#9a5a48'], [.55, .5, .7, '#8f9296']] }],
    x: (K, y, H, S) => {
      const F = K.F(2), G = K.F(1), t = '#2f3a36';
      const ok = (A, p, w) => { const u = A.l * (1 - p / 100); for (const s of [-1, 1]) K.kv('vn', A, u + s * (w / 2 + .27) - .22, u + s * (w / 2 + .27) + .22, y + 1.08, y + 2.62, 0, .05, t) };      // okenice
      ok(F, 47, 1.2); for (const p of [23, 52, 80]) ok(G, p, 1.1);
      const a = F.l * .1, b = F.l * .4;      // biela markíza nad vchodom
      K.sikma('v', P(F, a, y + 2.45, .02), P(F, b, y + 2.45, .02), P(F, b, y + 1.95, 1.5), P(F, a, y + 1.95, 1.5), [0, 1, 0], '#f2f2f0');
      K.schody(F, F.l * .14, F.l * .27, y - .6, y, .05, .3, '#a8a49c');
      MAL.tujaF(K, 0, ...S(36, 11), 3.6, .85, '#3f5a33');
      MAL.krik(K, 0, ...S(70, 4.9), 1.5, .45, '#4c3a38'); MAL.krik(K, 0, ...S(78, 4.9), 1.4, .5, '#4c3a38')
    } }, { t: 'tyc', r: 3.8, od: 0, do: 91, k: '#94685d', h: 1.05, m: [.18, '#8b867c', 'om'], s: ['#96695f', 'v', 1.25, 2.4, .04] });
D(37, 49.207084, 18.689679, { lo: 1, z: .6, v: [2.5, 3.3], k: '#cfb080', soc: 0, ram: '#8a4f2c', dv: '#7a4a28', gar: '#5a2226', str: '#77787a', kr: '#d9c39a', lem: '#4a3a30',
    s: { 5: ['x', 'x'], 4: ['', 'o30 o70'], 6: ['', ''], 3: ['', 'o30 o70'], 7: ['', 'o30 o70'], 0: ['', ''], 1: ['', ''], 2: ['', ''] }, r: [],
    x: (K, y, H, S) => {
      const F = K.F(5), G = K.F(4), L = F.l, Y = y - .6, k = zmier('#cfb080'), sv = '#e6d8ba', te = '#6e3426', ce = '#8e3626', tm = '#3f2c26', N = -1.3;
      K.atika(K.p, H, .3, '#cfb080', '#77787a', '#4a3a30');
      K.stena(F, 8.65, L, Y - .3, H, [], 'om', k);                                   // predná plocha vľavo
      K.kv('om', F, 8.45, 8.65, Y, H, N, 0, '#c4a372');                               // bok výklenku
      K.kv('om', F, 0, 8.65, Y + 3.2, H, N - .15, N, sv);                             // stena lodžie
      K.kv('te', F, 0, 8.65, Y - .2, Y + 3.2, N - .15, N, te);                        // tehlové prízemie
      K.kv('om', F, 6.8, 8.65, Y + 3.2, H, N, N + .02, '#cfb080');
      K.kv('om', F, 6.65, 6.87, Y + 3.2, H, N, 0, '#cfb080'); K.kv('om', F, 0, .2, Y - .2, H, N, 0, '#cfb080');
      K.kv('om', F, 0, 8.65, Y + 5.92, H, N, 0, '#cfb080');                           // rímsa nad lodžiou
      K.kv('v', F, 0, 6.87, Y + 3, Y + 3.2, N, 0, '#8d8780'); K.kv('te', F, 0, 6.9, Y + 3, Y + 3.26, 0, .04, '#a04a38');
      for (const u of [1.64, 3.8, 6.09, 12.3, 15.1]) { K.kv('vn', F, u - .13, u + .13, Y + 6, Y + 6.24, 0, .02, '#a09a90'); for (let i = 0; i < 4; i++) K.kv('vn', F, u - .11, u + .11, Y + 6.03 + i * .05, Y + 6.05 + i * .05, .02, .035, '#6f6a62') }
      // balkónové dvere s oknom, okno
      naStene(K, F, 5.52, Y + 3.3, .8, 2.38, '#8a4f2c', 1, N + .01); naStene(K, F, 4.6, Y + 4.2, 1.02, 1.48, '#8a4f2c', 1, N + .01); naStene(K, F, 1.3, Y + 4.2, 1.75, 1.48, '#8a4f2c', 2, N + .01);
      // vchod so svetlíkom
      naStene(K, F, 7.7, Y + 2.19, .95, 2.15, '#7a4a28', 1, N + .03); K.kv('v', F, 7.23, 8.17, Y + 4.34, Y + 5.6, N, N + .06, '#7a4a28'); K.kv('gl', F, 7.33, 8.07, Y + 4.46, Y + 5.5, N + .06, N + .07, '#3a3d30');
      K.kv('v', F, 7.28, 8.12, Y + 2.22, Y + 2.75, N, N + .08, '#7a4a28'); K.kv('v', F, 7.28, 8.12, Y + 3.25, Y + 3.35, N, N + .08, '#7a4a28');
      // garáže s krížom
      for (const [a, b] of [[3.7, 6.1], [.3, 2.65]]) {
        const m = (a + b) / 2, d = Y + .9, h = Y + 2.82, n = N + .06;
        K.kv('v', F, a, b, d, h, N, n, '#5a2226'); K.kv('vn', F, m - .02, m + .02, d, h, n, n + .02, '#34120f');
        for (const c of [a, m]) { const e = c + (b - a) / 2, g = (d + h) / 2; for (const q of [[c, d, e, g], [c, g, e, d], [c, g, e, h], [c, h, e, g]]) K.tyc(P(F, q[0], q[1], n), P(F, q[2], q[3], n), .012, '#74343a', 'vn') }
      }
      // podesta, schody, zábradlie
      K.kv('te', F, 7.2, 8.6, Y, Y + 2.1, N, -.35, te); K.kv('v', F, 7.15, 8.65, Y + 2.1, Y + 2.19, N, -.3, '#756a60');
      for (let i = 1; i < 6; i++) K.kv('v', F, 7.2, 8.6, Y + 2.12 - i * .25, Y + 2.19 - i * .25, -.35 + (i - 1) * .29, i * .29, '#756a60');
      for (const u of [7.15, 8.65]) for (const [h, r, c] of [[.95, .05, tm], [.65, .045, tm], [.35, .045, tm], [-.08, .06, ce]]) K.tyc(P(F, u, Y + 2.15 + h, -.35), P(F, u, Y + .85 + h, 1.15), r, c, 'v');
      for (const u of [7.15, 8.65]) for (const [n, h] of [[-.35, 2.1], [1.15, .8]]) K.kv('v', F, u - .03, u + .03, Y + h - .5, Y + h + 1.05, n - .03, n + .03, ce);
      // zábradlie balkóna
      for (const [a, b] of [[3.5, 3.68], [3.8, 3.98], [4.06, 4.18]]) K.kv('v', F, .2, 6.85, Y + a, Y + b, .03, .07, tm);
      K.kv('v', F, .2, 6.87, Y + 4.25, Y + 4.29, .02, .07, ce);
      for (const u of [.5, 1.9, 4.45, 5.65, 6.82]) K.kv('v', F, u - .02, u + .02, Y + 3.2, Y + 4.27, 0, .03, ce); K.kv('v', F, 3.17, 3.29, Y + 3.3, Y + 4.27, .06, .09, tm);
      // pivničné okno, skrinka, čísla
      naStene(K, F, 11.6, Y + 1.7, 1.02, .8, '#4a3d33', 1, .01); K.kv('vn', F, 8.72, 9.02, Y + 2.4, Y + 3.08, 0, .04, '#c9a978');
      K.pis(F, 8.55, Y + 4.65, N + .06, .16, '71', { k: '#6b4a2c', hl: 0 }); K.kv('vn', F, 8.38, 8.45, Y + 3.5, Y + 3.72, N + .02, N + .06, '#3a3430');
      const T = S.F(28, 4.06), t = S.y(28, 4.06); K.kv('vn', T, -.12, .12, t + .92, t + 1.12, 0, .02, '#e8e6e0'); K.kv('vn', T, -.12, .12, t + .69, t + .89, 0, .02, '#e8e6e0');
      K.pis(T, 0, t + .95, .03, .14, '71', { k: '#222', hl: 0 }); K.pis(T, 0, t + .72, .03, .14, '37', { k: '#b03a30', hl: 0 });
      const M = S.F(30, 4.06); K.kv('v', M, -.14, .14, t + .78, t + 1.15, 0, .12, '#4a3a34');
      // komín s tromi rúrami
      K.kv('v', F, 11.5, 12.75, H + .2, H + 1.4, -2.3, -1.7, '#8a8580'); for (const u of [11.75, 12.13, 12.5]) { K.tyc(P(F, u, H + 1.4, -2), P(F, u, H + 2.2, -2), .11, '#9a9c9c', 'v'); K.kv('v', F, u - .17, u + .17, H + 2.2, H + 2.26, -2.17, -1.83, '#85888a') }
      MAL.krik(K, 0, ...S(16, 4.9), 2, .9, '#3f5626'); MAL.krik(K, 0, ...S(-17, 6), 2, .6, '#4e2a2e'); MAL.tujaF(K, 0, ...S(-24, 9), 3.2, .7, '#3f5a30');
    } }, [{ t: 'tyc', k: '#8a4a38', h: 1.05, r: 4, od: -18, do: 31, m: [.12, '#8f8b84', 'v'] }, { t: 'lat', k: '#8e3626', w: .06, md: .08, h: .9, r: 4, od: 31, do: 100, m: [.33, '#8a3424', 'v'], s: ['#8e3626', 'v', 1.25, 3.6, .07], br: [[34.8, 1.13, '#8e3626', 'lat', 1.2], [49, 3.6, '#8e3626', 'lat', 1.2]] }]);
D(39, 49.207135, 18.689377, { lo: 1, z: 1.5, v: [2.6, 1.5], k: '#c39a48', k1: '#b98468', soc: 0, ram: '#d8d6d0', dv: '#5a4030', str: '#5b4a42', l: 'sk', kr: '#6a4a34', lem: '#4a3a32', zl: '#3a3a3a',
    s: { 4: ['o39:.42x.7@1.42/1', ''], 5: ['d30 d70', ''], 3: ['v50 o80', ''], 0: ['d30 d70', ''], 1: ['', ''], 2: ['', ''] },
    r: [{ e: 4, n: [-9.1, 0], h: 3.65, poz: true, pv: [.28, .28], os: [1, 1], ov: .85, sv: { 1: [[.4, .42, .85, .95], [.13, .42, .85, .95]] } }, { e: 0, n: [-7.1, 0], h: 3.3, poz: false, pv: [0, .28], os: [0, .8], ov: .8 }], zv: [4],
    x: (K, y, H, S) => {
      const F = K.F(4), Y = y - 1.5;
      K.tyc(P(F, 7.15, Y + 6.5, -1.6), P(F, 7.15, Y + 7.15, -1.6), .1, '#8a5a48', 'v'); K.kv('vn', F, 7, 7.3, Y + 7.15, Y + 7.21, -1.75, -1.45, '#7a4a3a');      // odvetrávacia rúra
      K.tyc(P(F, 2.2, Y + 9, -4.5), P(F, 2.2, Y + 10.1, -4.5), .015, '#8a8a8a', 'vn');
      // stĺpy plota z pieskového kameňa
      for (let i = -2; i < 4; i++) { const p = 54.2 + 16.3 * i, G = S.F(p, 4.15), t = S.y(p, 4.15); K.kv('te', G, -.24, .24, t - .2, t + 1.27, -.2, .2, '#c2a468'); K.kv('v', G, -.29, .29, t + 1.27, t + 1.34, -.25, .25, '#a8a296') }
      // zlaté tuje
      for (const [p, r, h, w] of [[37, 5.5, 3.6, 1.15], [42.5, 5.5, 3.3, 1], [63, 5.5, 3.8, 1.2], [69.5, 5.5, 3.5, 1.15], [75.5, 5.5, 3.5, 1.05]]) MAL.krik(K, 0, ...S(p, r), h, w, '#7f7c26');
    } }, { t: 'lat', r: 4.15, k: '#44342a', w: .11, md: .035, h: .78, m: [.5, '#c2a468', 'te', '#8a8474'] });
  D(41, 49.207237, 18.689164, { lo: 1, z: .8, v: [3.85], k: '#d39a35', soc: 0, ram: '#4a3224', dv: '#4a3224', str: '#5f4a42', kr: '#a98a5c', lem: '#3b2d28', zl: '#2f3836',
    s: { 0: ['d50'], 1: ['x'], 2: ['x'], 3: [''], 4: [''], 5: [''], 6: ['o50'], 7: ['v30 B70'] },
    r: [{ e: 1, h: 2.85, poz: true, os: [1, .2], ov: .8, kom: [[.61, .6, .8, '#d9bf88']], sv: { 1: [[.33, .5, .9, .9], [.65, .5, .9, .9]] } }],
    x: (K, y, H, S) => {
      const F = K.F(1), l = F.l, o = y - .8, a = 8.07, k = zmier('#d39a35'), te = '#c9a667', vr = '#a39c90', hn = '#4d382d';
      K.stena(F, 0, a, o - .4, H, [], 'om', k);
      // krytý vstup v ľavom rohu: preklad, zadná a bočná stena, stĺp
      K.kv('om', F, a, l, o + 3, H, -2, 0, k);
      K.kv('om', F, a, l - .6, o - .4, o + 3, -2.1, -2, k); K.kv('om', F, a - .1, a, o - .4, o + 3, -2, -.02, k);
      K.kv('te', F, l - .62, l, o - .4, o + 3, -2.3, -1.9, '#b59a6a'); K.kv('dl', F, a, l, o - .4, y, -2, 0, '#a39c90');
      naStene(K, F, 9.55, y + .9, .8, 1.3, '#4a3224', 1, -1.99);
      K.kv('vn', F, 8.3, 9.4, y + .4, y + .47, -1.6, -1.1, '#3a281e'); K.kv('vn', F, 8.3, 9.4, y + .5, y + .95, -1.65, -1.6, '#3a281e');      // lavička
      naStene(K, F, 5.03, o + 1.84, .62, 1.19, '#4a3224', 1, .01);
      K.kv('vn', F, 4.76, 5.3, o + 1.86, o + 2, .03, .15, '#4a3224'); K.kv('vn', F, 4.78, 5.28, o + 2, o + 2.12, .04, .16, '#b52a5c');      // kvety
      MAL.svetlo(K, F, 8.62, o + 3.4); K.kv('vn', F, 5.58, 5.7, o + 3.05, o + 3.24, 0, .1, '#33302c');
      // plot pred domom
      const n = 1.7, mur = (u0, u1, t) => { K.kv('te', F, u0, u1, o - .7, o + t, n - .18, n + .12, te); K.kv('v', F, u0 - .04, u1 + .04, o + t, o + t + .06, n - .22, n + .16, vr) };
      const lat = (u0, u1, d) => { const m = Math.round((u1 - u0) / .135), w = (u1 - u0) / m;
        for (let i = 0; i < m; i++) K.kv('v', F, u0 + i * w + .015, u0 + (i + 1) * w - .015, o + d, o + 1.5 + .08 * Math.sin((i + .5) / m * Math.PI), n, n + .025, hn);
        for (const t of [d + .15, 1.3]) K.kv('v', F, u0, u1, o + t, o + t + .07, n - .04, n, hn) };
      lat(9.08, 10.37, .12);      // bránka
      for (const [u0, u1] of [[10.4, 10.95], [8.48, 9.05], [3.89, 5.74], [.74, 1.42]]) mur(u0, u1, 1.5);
      for (const [u0, u1] of [[5.74, 8.48], [1.42, 3.89], [-1.7, .74]]) { mur(u0, u1, .45); lat(u0, u1, .56) }
      K.kv('ka', F, -1.7, 9.05, o - .7, o + .02, n + .12, n + .17, '#cdbb98');
      MAL.skrinka(K, F, 4.8, o + .5, .74, .8, n + .12, '#a9acad'); K.kv('vn', F, 4.72, 4.95, o + .93, o + 1.04, n + .25, n + .26, '#d8432e');
      K.kv('vn', F, 8.12, 8.42, o + 1.08, o + 1.3, n + .03, n + .05, '#e8e8e4'); K.pis(F, 8.27, o + 1.12, n + .055, .14, '62', { k: '#222', hl: 0 });
      K.kv('vn', F, 8.12, 8.42, o + .8, o + 1.04, n + .03, n + .05, '#c23a30'); K.kv('vn', F, 8.14, 8.4, o + .82, o + 1.02, n + .05, n + .055, '#efeeea'); K.pis(F, 8.27, o + .85, n + .06, .14, '41', { k: '#c23a30', hl: 0 });
      K.kv('vn', F, 8.68, 8.84, o + 1.05, o + 1.3, n + .12, n + .15, '#b9bbb8');
      for (const [u, h] of [[6.6, 3.4], [4.05, 3.4], [1.2, 3.3]]) MAL.tujaF(K, F, u, .85, h, .95, '#56662f');
    } }, { t: 'lat', r: 3.3, do: 75, k: '#4d382d', w: .105, md: .03, h: 1, m: [.5, '#c9a667', 'te', '#a39c90'], s: ['#c9a667', 'te', 1.5, 3] });
  D('garaz41', 49.207147, 18.689208, { lo: 1, z: .4, v: [2.35], k: '#d39a35', soc: 0, ram: '#4a3224', dv: '#4a3224', str: '#6a4d42', kr: '#6b4a36', lem: '#4a342b', zl: '#3a322e',
    s: { 0: ['x'], 1: [''], 2: ['v50'], 3: ['x'] },
    r: [{ e: 0, h: 1.5, hb: 1, ov: .5 }],
    x: (K, y, H) => {
      // otvorený altánok: drevené stĺpy, zábradlie a lavica (z ulice vidno len roh)
      const d = '#5a3d2c';
      for (const i of [0, 3]) { const F = K.F(i), l = F.l;
        K.kv('dr', F, 0, l, H - .28, H - .08, -.16, 0, d);
        for (const u of [.08, l / 2, l - .08]) K.kv('dr', F, u - .08, u + .08, y - .6, H - .1, -.16, 0, d);
        K.kv('dr', F, l / 2, l, y + .8, y + .88, -.12, -.04, d);
        for (let u = l / 2 + .2; u < l - .1; u += .2) K.kv('vn', F, u - .03, u + .03, y, y + .8, -.1, -.06, d) }
      K.kv('dl', K.F(0), 0, K.F(0).l, y - .6, y, -5.05, 0, '#a39c90');
    } });
  pridaj('dlha-kaplnka', 49.204662, 18.693567, K => {
    const cx = 6812.5, cz = 3374.6, R = 7.5, S = 48, D2 = Math.PI / 180, bod = (a, r, y) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];
    const g = Math.min(...Array.from({ length: 12 }, (_, i) => { const p = bod(i * .5236, R, 0); return SV.hAt(p[0], p[2]) }));      // nula = najnižší roh
    // výšky po obvode [uhol od východu na juh, vrch tehly, vrch steny]
    const T0 = [[-180, 1, 2.9], [-125, 1.1, 2.8], [-90, 1.4, 3.2], [-65, 1.75, 4.2], [-50, 2, 5.15], [-40, 1.98, 5.3], [-30, 1.86, 4.63], [-19, 1.54, 4.02], [-9, 1.24, 3.45], [0, .85, 3.02], [8, .62, 2.8], [15, .55, 2.65], [30, .7, 2.5], [60, 1.05, 2.5], [120, 1.1, 2.7], [180, 1, 2.9]];
    const v = (a, j) => { let d = a / D2; d = ((d + 180) % 360 + 360) % 360 - 180; let i = 0; while (i < T0.length - 2 && T0[i + 1][0] < d) i++; const p = T0[i], q = T0[i + 1], t = (d - p[0]) / (q[0] - p[0]); return g + p[j] + (q[j] - p[j]) * t }, hb = a => v(a, 1), ht = a => v(a, 2);
    const vx = cx + .2, vz = cz - 1.6, V = [vx, g + 5.5, vz];
    for (let i = 0; i < S; i++) {
      const a = i / S * 6.28319, b = (i + 1) / S * 6.28319, m = (a + b) / 2, N = [Math.cos(m), 0, Math.sin(m)], Q = (r0, r1, A, B, l, k, n = N) => K.sikma(l, bod(a, r0, A(a)), bod(b, r0, A(b)), bod(b, r1, B(b)), bod(a, r1, B(a)), n, k);
      Q(R + .06, R + .06, () => g - .5, hb, 'te', '#664639'); Q(R, R, hb, x => ht(x) + .05, 'om', '#f5f5f3'); Q(R + .06, R, hb, hb, 'v', '#5a3630', [0, 1, 0]);
      Q(R + .9, R + .9, x => ht(x) + .22, x => ht(x) + .64, 'fa', '#3a3735'); Q(R, R + .9, x => ht(x) + .02, x => ht(x) + .22, 'v', '#4a4540', [0, -1, 0]);
      K.siktri('fa', bod(a, R + .9, ht(a) + .64), bod(b, R + .9, ht(b) + .64), V, [N[0], 2, N[2]], '#7f8a87')
    }
    // oblúkové okno na sústave steny
    const obl = (F, u, w, y0, y1, n, l, k) => { const o = P(F, 0, 0, 0), q = P(F, 0, 0, 1), N = [q[0] - o[0], 0, q[2] - o[2]], r = w / 2, s = y1 - r; K.sikma(l, P(F, u - r, y0, n), P(F, u + r, y0, n), P(F, u + r, s, n), P(F, u - r, s, n), N, k); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI, b = (i + 1) / 8 * Math.PI; K.siktri(l, P(F, u, s, n), P(F, u + Math.cos(a) * r, s + Math.sin(a) * r, n), P(F, u + Math.cos(b) * r, s + Math.sin(b) * r, n), N, k) } };
    for (const [d, y0, y1, w, t] of [[15, .66, 2.43, .56], [8.2, .64, 2.47, .56, 1], [1.2, .92, 2.74, .56], [-7.3, 1.22, 3.02, .56], [-34, .35, 4.6, .6, 2], [118, 1.25, 2.35, .56], [135, 1.25, 2.35, .56], [152, 1.25, 2.4, .56]]) {
      const p = bod(d * D2, R, 0), F = K.fr(p[0], p[2], 90 + d, w), h = '#8a4a2c';
      obl(F, w / 2, w + .1, g + y0 - .05, g + y1 + .05, .075, 'v', '#dcdcd8'); obl(F, w / 2, w, g + y0, g + y1, .085, 'v', h); obl(F, w / 2, w - .14, g + y0 + .08, g + y1 - .07, .095, 'v', '#2c3438');
      K.kv('v', F, -.06, w + .06, g + y0 - .08, g + y0 - .02, 0, .16, '#5c5450');
      if (t === 1) { K.kv('v', F, .06, .5, g + 1, g + 1.07, .09, .11, h); K.kv('v', F, .06, .5, g + 2.13, g + 2.2, .09, .11, h) }
      if (t === 2) K.kv('v', F, 0, w, g + .3, g + 2, .06, .12, '#5d352a')
    }
    // veža
    const s = 2.3, r = s / 2, al = -5 * D2, c = Math.cos(al), z = Math.sin(al), F = K.fr(vx + c * r, vz + z * r, 85, s), T = g + 8;
    K.kv('om', F, 0, s, g + 4.6, T, -s, 0, '#f5f5f3', 2);
    for (const G of [F, K.bok(F, s, 0, 1, s), K.bok(F, 0, 0, -1, s)]) { obl(G, r, .56, g + 5.5, g + 6.88, .012, 'v', '#dcdcd8'); obl(G, r, .46, g + 5.55, g + 6.83, .02, 'v', '#262b2d'); for (let i = 0; i < 8; i++) K.kv('vn', G, r - .2, r + .2, g + 5.62 + i * .13, g + 5.65 + i * .13, .02, .05, '#4a5052') }
    const pr = [[1.32, 8], [.98, 8.42], [.64, 9.4], [.32, 10.3], [.03, 11.2]], ro = [[1, 1], [-1, 1], [-1, -1], [1, -1]], X = (i, j) => P(F, r + ro[i % 4][0] * pr[j][0], g + pr[j][1], -r + ro[i % 4][1] * pr[j][0]), f0 = P(F, r, 0, -r);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const A = X(i, j), B = X(i + 1, j); K.sikma('fa', A, B, X(i + 1, j + 1), X(i, j + 1), [(A[0] + B[0]) / 2 - f0[0], .5, (A[2] + B[2]) / 2 - f0[2]], '#56645e') }
    K.sikma('v', X(0, 0), X(1, 0), X(2, 0), X(3, 0), [0, -1, 0], '#4a4540');
    K.rot(vx, vz, g + 11.1, [[.05, 0], [.17, .1], [.17, .25], [.03, .36]], '#33373a', 8); K.tyc([vx, g + 11.2, vz], [vx, g + 13.7, vz], .04, '#33373a');
    for (const [h, w] of [[13.1, .32], [12.65, .45]]) K.tyc([vx - w * .85, g + h, vz - w * .5], [vx + w * .85, g + h, vz + w * .5], .035, '#33373a');
    K.tuhy(Array.from({ length: 12 }, (_, i) => { const p = bod(i * .5236, R, 0); return [p[0], p[2]] }));
    // okolie: drevené zábradlie, kríky, stromy, zrkadlo
    const p0 = bod(15 * D2, 7.24, 0), W = K.fr(p0[0], p0[2], 105, 3.83), zem = (u, n) => { const q = K.bod(W, u, n); return SV.hAt(q[0], q[1]) }, nn = u => 2.75 + (u - .85) * .065;
    for (let i = 0; i < 6; i++) {
      const u = 4.6 - i * 1.88, n = nn(u), y = zem(u, n);
      for (const e of [-.09, .09]) K.tyc(P(W, u + e, y - .1, n), P(W, u + e, y + .62, n), .025, '#dedfda');
      K.tyc(P(W, u - .09, y + .62, n), P(W, u + .09, y + .62, n), .025, '#dedfda');
      if (i < 5) { const u1 = u - 1.88, m = nn(u1), y1 = zem(u1, m); for (const h of [.25, .47]) for (const e of [0, .05]) K.sikma('dr', P(W, u + .05, y + h, n + .03), P(W, u1 - .05, y1 + h, m + .03), P(W, u1 - .05, y1 + h + .09, m + .03), P(W, u + .05, y + h + .09, n + .03), [P(W, 0, 0, 1)[0] - P(W, 0, 0, 0)[0], 0, P(W, 0, 0, 1)[2] - P(W, 0, 0, 0)[2]].map(q => e ? -q : q), '#5a4438') }
    }
    for (const [u, n, h, q] of [[4.3, 1.9, .6, .75], [3.1, 1.9, .55, .6], [1.6, 1.8, .5, .6], [-.6, 1.8, .5, .6]]) MAL.krik(K, W, u, n, h, q, '#5f8a3c');
    MAL.strom(K, W, 5.4, 0, 4.5, 1.85, '#4f6f38'); MAL.strom(K, W, -5.8, -1, 4.4, 1.6, '#4a6b36');
    const zy = zem(5, 2.1); K.tyc(P(W, 5, zy - .1, 2.1), P(W, 5, g + 2, 2.1), .04, '#9aa0a2');
    K.kv('v', W, 4.45, 5.55, g + 1.95, g + 2.72, 2.12, 2.17, '#e9e6e2'); K.kv('v', W, 4.55, 5.45, g + 2.04, g + 2.63, 2.17, 2.18, '#8e9ba3');
    for (let i = 0; i < 5; i++) for (const h of [1.95, 2.63]) K.kv('vn', W, 4.45 + i * .24, 4.57 + i * .24, g + h, g + h + .09, 2.17, 2.185, '#c8392f');
    const ty = zem(.85, 2.9); K.tyc(P(W, .85, ty - .1, 2.9), P(W, .85, g + 2.66, 2.9), .03, '#b4b8b8'); K.kv('v', W, .81, .89, g + 2, g + 2.6, 2.65, 3.2, '#b8453f')
  }, { r: 6, volny: 1, blizko: 1, p: [[6820.0, 3374.6], [6819.0, 3378.3], [6816.2, 3381.1], [6812.5, 3382.1], [6808.8, 3381.1], [6806.0, 3378.3], [6805.0, 3374.6], [6806.0, 3370.8], [6808.8, 3368.1], [6812.5, 3367.1], [6816.2, 3368.1], [6819.0, 3370.8]] });
D('solar', 49.205102, 18.69372, { p: [[6818.4, 3322.3], [6826.2, 3320.4], [6827.8, 3327], [6820, 3329]], nova: 1, lo: 1, k: '#d9d3c6', v: [2.9], z: .15, str: '#7d525c', l: 'sk', kr: '#5a463e', lem: '#5a3a40', s: { 0: ['v30 o68'], 1: [''], 2: [''], 3: [''] },
    // sedlová strecha s hrebeňom pozdĺž ulice, na oboch stranách 2 x 7 panelov
    r: [{ e: 1, h: 2.1, poz: true, ov: .4, os: .35, sv: Object.fromEntries([0, 1].map((s) => [s, [.1, .233, .367, .5, .633, .767, .9].flatMap((a) => [[a, .28, .9, 1.75, '#26304a'], [a, .72, .9, 1.75, '#26304a']])])) }] });
  D('garazbiela', 49.206331, 18.69317, { lo: 1, p: [[6780.2, 3182.8], [6787.8, 3185.8], [6785.2, 3193.3], [6778.9, 3190.1]], nova: 1, z: .3, v: [2.6], k: '#e2e1dc', soc: [.3, '#b9b8b3'], gar: '#d4d5d3', str: '#c9cac7', lem: '#e8e8e4', kr: '#e2e1dc',
    s: { 0: ['G26:3.4x2.2'], 1: [''], 2: ['m50'], 3: [''] },
    r: [{ e: 0, t: 'plocha' }],
    x: (K, y, H, S) => {
      for (let i = 0; i < 4; i++) { const F = K.F(i); K.kv('v', F, 0, F.l, H - .05, H + .22, -.22, .04, '#e8e8e4') }      // biela atika
      const F = K.F(0); MAL.plocha(K, F, [[F.l * .5, 0], [F.l, 0], [F.l, 1.1], [F.l * .5, 1.1]], '#cfcdc8', 'dl')      // betónový nájazd
    } });
D('garazmodra', 49.206535, 18.69191, { p: [[6689.4, 3161.4], [6693.9, 3161.9], [6693.2, 3169.3], [6688.7, 3168.8]], nova: 1, lo: 1, z: .2, v: [2.03], k: '#b9b8b0', soc: 0, ram: BI, dv: '#e4e6e4', gar: '#5d7d96', l: 'fa', str: '#7f929f', kr: '#3b4147', lem: '#30363b', zl: '#30363b',
    s: { 0: ['g50:2.7x2.2'], 1: ['v26.7:.82x1.85'], 2: [''], 3: [''] },
    r: [{ e: 0, t: 'pult', hs: 'n1', h: .75, ov: .2, st: '#b9b8b0' }],
    x: (K, y, H) => {
      const F = K.F(1), u = PC(F, 26.7);
      K.kv('vn', F, u - .32, u + .32, y + 1.12, y + 1.75, 0, .03, '#4d5457');      // sklo vo dverách
      for (const [a, h] of [[.6, 1.9], [1.2, .9], [1.9, 2.1], [2.6, 1.2], [3.3, 1.9], [3.9, .7], [4.6, 1.5], [.9, 1.4], [2.9, .5]]) K.kv('vn', F, a, a + .09, y + h, y + h + .13, 0, .006, '#a19f95')      // fľaky na omietke
    } });
  D('pristavba41', 49.207269, 18.688941, { lo: 1, p: [[6477, 3077.5], [6478.7, 3084.1], [6475.6, 3086.9], [6470.7, 3082.1]], z: .15, v: [2.6], k: '#d39a35', soc: 0, ram: '#4a3224', str: '#6a4d42', kr: '#5a4030', lem: '#4a342b', zl: '#3a322e',
    s: { 0: [''], 1: ['v50'], 2: ['m50'], 3: [''] },
    r: [{ e: 0, h: 1.5, hb: 1, ov: .4 }],
    x: (K, y, H, S) => {
      const te = '#c9a667', vr = '#a39c90';
      // murovaný koniec plota so skrinkou, výklenok na smetiak a koncový stĺp
      const F = S.F(75, 3.3), g = S.y(75, 3.3) - .12, mur = (u0, u1) => { K.kv('te', F, u0, u1, g - .5, g + 1.4, -.15, .15, te); K.kv('v', F, u0 - .04, u1 + .04, g + 1.4, g + 1.46, -.19, .19, vr) };
      mur(-1.6, 1.55); mur(-3.1, -2.4); K.kv('te', F, -2.4, -1.6, g - .5, g + 1.4, -.75, -.6, te);
      K.kv('ka', F, -3.1, 1.55, g - .5, g + .25, .15, .2, '#cdbb98');
      MAL.skrinka(K, F, .35, g + .5, .7, .8, .15, '#c9cbca'); MAL.smetiak(K, F, -2, -.15);
      for (const [h, r] of [[4.5, 2.5], [7, 2], [9, 1.4], [11, .8]]) MAL.tujaF(K, 0, ...S(28, 5.6), h, r, '#3a5030');      // veľký smrek
    } }, { t: 'lat', r: 3.3, od: 0, do: 50, k: '#4d382d', w: .105, md: .03, h: .88, m: [.45, '#c9a667', 'te', '#a39c90'] });

  // ---------- Hôrky, ulica Hore Jarky (od Dlhej na sever) ----------
  UL11 = JARKY;
  // z ulice ho skoro nevidno: podľa satelitu dve sedlové strechy za sebou
  D(1, 49.206958, 18.691636, { p: [[6668.3, 3111.6], [6684.5, 3118.3], [6681.4, 3125.9], [6675.4, 3123.4], [6674.6, 3125.2], [6664.7, 3120.9]], lo: 1, z: .7, v: [3.2], k: '#e2d8c8', soc: [.35, '#a59c90'], ram: '#e8e6e0', str: '#4a4e58', kr: '#d8d4cb', lem: '#3a3d45', zl: '#3a3d45', zv: [2, 4],
    s: { 4: ['o25:1.6x1.35@.9/2 o70:1.6x1.35@.9/2'], 2: ['v25 o68:1.5x1.35@.9/2'], 0: ['o15 o40 o62 o85'], 1: ['o30 o70', 'o50:1.2x1.3@.6'], 5: ['o30 o70', 'o35:1.1x1.3@.7 o65:1.1x1.3@.7'] },
    r: [{ e: 4, u: [0, null], n: [-10, 0], h: 4.1, poz: true, ov: .6, os: [.2, .6], kom: [[.42, .32, .3, '#c9c4ba']], sv: { 0: [[.12, .55, .8, 1.2]], 1: [[.3, .45, .8, 1.2]] } },
      { e: 2, u: [0, 7.2], n: [-8.2, 0], h: 3.4, poz: true, ov: .6, os: [.6, 0], sv: { 1: [[.66, .5, .8, 1.2]] } }],
    vch: [{ e: 2, u: 25, w: 2, d: 1.2, str: '#4a4e58', st: 'p' }] });
  D(3, 49.206852, 18.692121, { lo: 1, z: .5, v: [3.1, 1.25], k: '#cbb79e', k1: '#cba582', kf: { 1: '#cba582' }, soc: 0, ram: '#eceae6', l: 'fa', str: '#787170', kr: '#5a4038', lem: '#4a3832', zl: '#3f302c',
    s: { 0: ['o30 o70', '', 'o50:1.2x1.2@-.25'], 1: ['o36.5:1.7x1.3@1.15 o70.5:1.6x1.3@1.15', ''], 2: ['o33:1.5x1.1@1.2 v52', '', 'o48:1.25x1.15@-.25 o67:1.25x1.15@-.25'], 3: ['o30 o70', ''] },
    r: [{ e: 1, h: 4.85, poz: true, ov: .7, os: [.1, .1], kom: [[.6, .5, 1.05, '#8a5a44']] }], zv: [1],
    x: (K, y, H, S) => {
      const F = K.F(2), G = K.F(1), l = F.l, a = l * .36, b = l * .82, d = '#5a3d34', w = '#6e453a';
      K.sikma('fa', P(F, a, y + 3.2, 0), P(F, b, y + 3.2, 0), P(F, b, y + 2.6, 1.6), P(F, a, y + 2.6, 1.6), [F.nx, 2, F.nz], '#7a4a3e');      // strieška nad vchodom
      K.kv('v', F, a, b, y + 2.46, y + 2.6, 1.46, 1.58, d);
      for (const u of [a + .15, b - .15]) K.kv('v', F, u - .06, u + .06, y - .5, y + 2.5, 1.4, 1.52, d);
      K.kv('v', G, .05, G.l - .05, H - .6, H - .42, 0, .03, '#e6dcc8', 1);      // svetlý pás pod strechou
      MAL.satelit(K, F, .5, y + 3.7); K.pis(G, G.l * .86, y + 2.15, .03, .16, '82', { k: '#3a302a', hl: 0 });
      const M = S.F(46.3, 7), ym = S.y(46.3, 7); MAL.plocha(K, M, [[.65, 2.3], [-.65, 2.3], [-.65, -5], [.65, -5]], '#9a918a', 'dl');
      MAL.schranka(K, M, .1, ym + 1.25, .1);
      for (const [p, k, t] of [[52.4, '#3a3f4a', '82'], [54.2, '#b8323c', '3']]) { const L = S.F(p, 6.88), q = S.y(p, 7) + 1.5; K.kv('v', L, -.17, .17, q, q + .26, 0, .02, '#e8e8e6'); K.pis(L, 0, q + .13, .03, .16, t, { k, hl: 0 }) }
      const E = S.F(67.6, 6.85), ye = S.y(67.6, 6.85); K.kv('v', E, -.2, .2, ye, ye + 1.7, 0, .25, '#b9bab6'); K.kv('vn', E, -.09, .09, ye + 1.38, ye + 1.56, .25, .27, '#4a4c4c');
      MAL.krik(K, 0, ...S(65, 9.3), 1.9, .5, '#4a6a34'); MAL.krik(K, 0, ...S(80, 9), 1.5, .7, '#5d7a40'); MAL.krik(K, 0, ...S(94, 5.2), 1.2, .9, '#7d9c48');
    } }, { t: 'vod', r: 7, od: 22, do: 100, k: '#6a3a30', h: 1.6, w: .11, md: .1, m: [.2, '#7a4a3e', 'v'], s: ['#603329', 'v', 1.85, 1, .06], br: [[46.3, 1.3, '#6a3a30', 'vod', 1.7]] });
  D(5, 49.206953, 18.692179, { lo: 1, z: .95, v: [3.55, 1.8], k: '#bcbda6', soc: [-.25, '#8a8d88', 'lk'], ram: '#5a3226', dv: '#6a3a2a', str: '#b5664a', kr: '#6a4436', lem: '#7a4030', zl: '#7a3a2c',
    s: { 0: ['o14:1x1.9@.9 o36.5:1.8x1.65@.9 o80:1.5x1.4@1.1', '', 'B31:1.5x2.1@-1.75 o82:1.1x1.2@-.5'], 1: ['v50', ''], 3: ['o50:1.1x1.4@1', 'o50:1.1x1.4@.6'], 6: ['o30 o70', ''], 7: ['', '', ''] },
    r: [{ e: 0, n: [null, -.65], h: 4.05, poz: true, ov: .3, os: [.35, .1], kom: [[.55, .5, .5]], sv: { 0: [[.35, .5, .8, 1.2], [.65, .5, .8, 1.2]] } },
      { e: 0, u: [1.7, 10.5], n: [-4.4, 0], h: 3.35, poz: false, ov: .3, os: [0, .8] },
      { e: 0, u: [0, 4.4], n: [-3, 0], h: 2, poz: false, ov: .3, os: [0, .6] }],
    bal: [{ e: 0, f: 1, a: 19, b: 58, d: 1, k: '#4a2c24', ks: '#c9cab8' }],
    x: (K, y, H, S) => {
      const F = K.F(0), l = F.l;
      for (const [u, h, r] of [[l + 1, 4.6, .8], [l - .1, 5.1, .9], [l + .5, 4, .7], [l - .9, 3.2, .6]]) MAL.krik(K, F, u, .35, h, r, '#4a6b36');      // brečtan na rohu
      MAL.krik(K, F, l * .57, 1, 2.1, .6, '#4c6a34'); MAL.krik(K, F, .8, 4.5, 2.2, 1, '#75885a');
      MAL.strom(K, F, 2.7, 3.4, 8.8, 2.5, '#6f8a38');
      const L = S.F(0, 3.7), g = '#4a5560'; MAL.plocha(K, L, [[0, .6], [-4.6, .6], [-5.2, -5], [-3.6, -10], [0, -10]], '#99928b', 'dl');
      const yb = S.y(12, 3.7); for (const h of [.12, .36, 1.32, 1.56]) K.kv('vn', L, -4.4, -.1, yb + h, yb + h + .04, .02, .06, g);      // pásy ozdôb na bráne
      MAL.smetiak(K, 0, ...S(32, 7)); MAL.smetiak(K, 0, ...S(38, 7.2));
    } }, { t: 'tyc', r: 3.7, k: '#4a5560', h: 1.6, s: ['#4a5560', 'v', 1.7, 1, .08], br: [[11.8, 4.4, '#4a5560', 'tyc', 1.6]] });
  D(7, 49.207087, 18.69227, { lo: 1, z: 1.25, v: [2.7, 2.7, 2.15], k: '#dbd9d6', soc: [-.08, '#cfc8bd', 'kn'], ram: '#a0603a', str: '#8a5258', l: 'fa', kr: '#4a3a36', lem: '#3a3030', zl: '#3a3232', kf: { 4: '#cf9682' },
    s: { 5: ['o27:1.4x1.35@1.15 o70:1.4x1.35@1.15 p30:1x.6@-.9 p72:1x.6@-.9', 'o27:1.4x1.3@1.15 o70:1.4x1.3@1.15', 'B50:1.6x2@.02'], 4: ['o50', 'o50', '', 'o50'], 6: ['v50', 'o50', ''], 3: ['o30 o70', 'o30 o70', ''], 0: ['', 'o50', ''] },
    r: [{ e: 5, u: [0, 9.4], h: 2.3, poz: true, ov: .8, os: [.7, .8], kom: [[.62, .5, .7]] }, { e: 5, u: [.7, 6.9], n: [-3.4, 1], h: .8, t: 'pult', hs: 'n0', dy: .4, ov: .15, os: .1 }, { e: 0, u: [0, 2.7], n: [-1.7, 0], h: .1, t: 'plocha', ov: .3 }],
    vch: [{ e: 6, u: 50, zab: '#5b5f63' }], zv: [5],
    x: (K, y, H, S) => {
      const F = K.F(5), l = F.l, c = '#c98f7c', s = zmier(c);
      K.kv('om', F, .7, 6.9, y + 5.1, y + 5.42, 0, 1, s);      // lososová loggia v podkroví
      for (const u of [.7, 6.4]) K.kv('om', F, u, u + .5, y + 5.42, H + .4, 0, 1, s);
      K.zabr(F, 1.2, 6.4, y + 5.42, .95, '#c9cdd0', 1);
      K.pis(F, l * .92, y + 1.75, .03, .22, '84', { k: '#2a2a2a', hl: 0 });
      for (const p of [.3, .72]) for (let i = -2; i < 3; i++) K.kv('vn', F, l * (1 - p) + i * .18 - .07, l * (1 - p) + i * .18 + .07, y - .88, y - .68, .02, .16, i % 2 ? '#c2405a' : '#4f7038');      // kvety v oknách pivnice
      MAL.krik(K, F, 1.2, 3.4, 10, 2.4, '#4c6b45');
      MAL.tujaF(K, 0, ...S(24.5, 7), 2.1, .75, '#6b8a40'); MAL.tujaF(K, 0, ...S(28.5, 7.8), 1.5, .5, '#8a9440'); MAL.krik(K, 0, ...S(17, 8.5), 2.6, 1.3, '#4a6b3c');
      MAL.smetiak(K, 0, ...S(53.8, 5)); MAL.smetiak(K, 0, ...S(56.6, 5.2));
      const B = S.F(59, 4.3), yb = S.y(59, 4.3); K.kv('v', B, -.14, .14, yb - .2, yb + 1.9, -.14, .14, '#a9a59a');      // betónový stĺpik
      const N = S.F(43, 3.75), yn = S.y(43, 4.3) + .95; K.kv('v', N, -.17, .17, yn, yn + .26, 0, .02, '#e8e8e6'); K.pis(N, 0, yn + .13, .03, .16, '7', { k: '#b8323c', hl: 0 });
    } }, [{ t: 'ziv', r: 4.3, od: 0, do: 47, h: 1.3, k: '#55752f' }, { t: 'tyc', r: 4.3, od: 47, do: 51, h: 1.35, k: '#c4c4bc', s: ['#6a5a50', 'v', 1.45, 1, .04] }, { t: 'mur', r: 7.3, od: 55, do: 75, m: [1.9, '#9b9d94', 'tv', '#a9a9a0'] }, { t: 'ziv', r: 4.3, od: 61, do: 100, h: 1.25, br: [[92, 3, '#6a5a50']] }]);
  D(9, 49.207278, 18.692191, { lo: 1, z: .05, v: [1.8], k: '#dccbb2', soc: 0, kf: { 4: '#b5a087', 5: '#c4af96' }, ram: '#4a3028', dv: '#4a3028', str: '#43464a', kr: '#5c3a30', lem: '#3a3c3f', zl: '#26282b',
    s: { 0: [''], 1: [''], 2: [''], 3: ['o11:.8x.7@.45/1 o45:.9x.7@.45 o75:.9x.7@.45'], 4: ['v14:.95x1.75'], 5: [''] },
    r: [{ e: 0, u: [-4.7, 2.1], n: [null, 0], h: 4.69, poz: false, t: 'pult', hs: 'u1', ov: .6, os: [.5, .75] }, { e: 0, u: [3.3, 5.8], n: [null, 0], dy: 2.3, h: 2.26, poz: false, t: 'pult', hs: 'u0', ov: .6, os: [.5, 1.3] }],
    x: (K, y, H, S) => {
      const F = K.F(0), A = K.F(1), Z = K.F(2), C = K.F(3), k = zmier('#dccbb2'), v = H + 5.1, R = u => v - .69 * (2.7 - u), o = '#dccbb2', d = '#3a3c3f';
      // vyššia južná strana (nesúmerná strecha)
      K.stena(A, 0, A.l, H, H + 2.3, [], 'om', k); K.stena(F, 2.7, 5.8, H, H + 2.3, [], 'om', k); K.stena(Z, 0, 3.1, H, H + 2.3, [], 'om', k);
      for (const [f, a, b, c] of [[F, 2.1, 2.7, 3.3], [Z, 3.7, 3.1, 2.5]]) { const p = P(f, 0, 0, 1), s = P(f, 0, 0, 0); K.kv('om', f, Math.min(a, c), Math.max(a, c), H, v - .62, -.12, 0, o); K.sikma('om', P(f, c, v - .63, 0), P(f, a, v - .63, 0), P(f, b + (a - b) * .1, v - .1, 0), P(f, b + (c - b) * .1, v - .1, 0), [p[0] - s[0], 0, p[2] - s[2]], o) }      // štít pod hrebeňom
      // okná a balkónové dvere v štíte
      naStene(K, F, 4.55, y + .6, .9, 1.55, '#4a3028', 1, .01); naStene(K, F, 2.5, y + 1.3, .95, .75, '#4a3028', 1, .01);
      naStene(K, F, 4.55, y + 2.9, .85, 2.1, '#4a3028', 1, .01); naStene(K, F, 2.5, y + 2.9, .85, 2.1, '#4a3028', 1, .01);
      for (const u of [1.5, 3.2, 4.8]) naStene(K, A, u * 2.2, y + .8, 1.2, 1.3, '#4a3028', 2, .01);
      for (const u of [1.6, 6]) naStene(K, Z, u, y + .7, 1.1, 1.1, '#4a3028', 2, .01);
      // strešné okná (severná a južná strana)
      const W = (a, u0, u1, r) => { const c = (x, w) => P(F, w, r(w) + .34, x); K.sikma('v', c(a, u0), c(a + .8, u0), c(a + .8, u1), c(a, u1), [0, 1, 0], '#c3ced6') };
      W(-8.7, -.1, .8, R); for (const a of [-3, -6.2, -8.6]) W(a, 4.1, 4.9, u => v - .903 * (u - 2.7));
      // predĺžený presah nad balkónom
      const q = (a, b, n0, n1, e) => [P(F, a, R(a) + e, n0), P(F, b, R(b) + e, n0), P(F, b, R(b) + e, n1), P(F, a, R(a) + e, n1)];
      K.sikma('sk', ...q(-2.3, 2.7, .3, 1.3, .1), [0, 1, 0], '#43464a'); K.sikma('v', ...q(-2.3, 2.7, 0, 1.3, -.08), [0, -1, 0], '#5c3a30');
      K.tyc(P(F, -2.3, R(-2.3), 1.3), P(F, 2.7, R(2.7), 1.3), .09, d, 'v');
      // krytý vchod v rohu: stĺp, nároží múrik a štít nad ním
      const m = .45, h = y + 2.05;
      K.kv('om', F, -1.45, -.9, y - .3, h, -.1, m, o); K.kv('om', F, -4.7, -4.2, y - .3, H, -1.6, m, o);
      K.sikma('om', P(F, -.9, h, m), P(F, -4.45, h, m), P(F, -4.45, R(-4.45) - .02, m), P(F, -.9, R(-.9) - .05, m), [P(F, 0, 0, 1)[0] - P(F, 0, 0, 0)[0], 0, P(F, 0, 0, 1)[2] - P(F, 0, 0, 0)[2]], o);
      K.kv('om', F, -.98, -.9, h, R(-.9) - .1, 0, m, o);
      // balkón
      K.kv('v', F, -.85, 6.2, y + 2.6, y + 2.78, 0, 1.3, '#cfc0aa');
      const L = '#a9adb0', b = y + 2.78;
      for (const u of [-.8, .9, 2.65, 4.4, 6.15]) K.tyc(P(F, u, b - .1, 1.25), P(F, u, b + 1, 1.25), .025, L, 'v');
      for (let i = 1; i < 6; i++) { const t = b + i * .2, r = i > 4 ? .028 : .012; K.tyc(P(F, -.8, t, 1.25), P(F, 6.15, t, 1.25), r, L, 'vn'); K.tyc(P(F, -.8, t, 1.25), P(F, -.8, t, 0), r, L, 'vn'); K.tyc(P(F, 6.15, t, 1.25), P(F, 6.15, t, 0), r, L, 'vn') }
      komin(K, C, 5.3, -6.4, H + 3.6, v + .75, '#5b5f64', .6);
      MAL.zvod(K, C, C.l - .3, y - .2, H - .3);
      // sivý múr šikmo cez záhradu, studňa, zeleň
      MAL.plotik(K, 0, [S(21, 6), S(35, 7.4), S(49, 9.6)], { t: 'mur', m: [.9, '#a5a29b', 'ka', '#b4b1aa'] });
      const w = S.F(51.5, 7.6), yw = S.y(51.5, 7.6); for (let i = 0; i < 4; i++) { const c = [[-.4, .4, -.18, .18], [-.18, .18, -.4, .4], [-.3, .3, -.3, .3], [-.34, .34, -.25, .25]][i]; K.kv('v', w, c[0], c[1], yw - .1, yw + .4, c[2], c[3], '#9c9a92') }
      MAL.krik(K, 0, ...S(40.5, 6.9), 1.1, 1, '#5f7038'); MAL.krik(K, 0, ...S(45, 7.6), 1, .7, '#6d7f42');
      MAL.strom(K, 0, ...S(56, 9.5), 6.4, 1.7, '#5d7a44'); MAL.krik(K, 0, ...S(53.8, 5.5), 2.4, .8, '#3f6a2c');
      MAL.tujaF(K, 0, ...S(66, 9), 8, 1.7, '#3b5a35');
      // starý stĺp so skrinkou a hrdzavá skriňa
      const T = S.F(53.8, 5.5), yt = S.y(53.8, 5.5); K.kv('v', T, -.16, .16, yt, yt + 8.5, -.16, .16, '#8d877c'); K.kv('v', T, -.05, .5, yt + 3.2, yt + 3.7, .16, .4, '#a6a59c');
      const G = S.F(57, 4.8), yg = S.y(57, 4.8); K.kv('v', G, -.45, .45, yg, yg + 1.8, -.3, .3, '#b3aca0'); K.kv('vn', G, -.42, .42, yg + .05, yg + .6, .3, .31, '#8a5a40')
    } }, { t: 'mur', r: 4.1, m: [.45, '#b5b5b2', 'lk', '#a09a8c'], br: [[10, 3, '#5a4a40', 'lat', 1.3]] });
  D(11, 49.207471, 18.691965, { lo: 1, z: 1, v: [4.5], k: '#d8c9a2', soc: 0, ram: '#4a3026', dv: '#4a3026', str: '#66504a', kr: '#4c3e36', lem: '#4a3c34', zl: '#46524e',
    s: { 0: ['x'], 1: ['x'], 2: ['x'], 3: ['x'], 4: ['x'], 5: ['x'], 6: ['x'], 7: ['x'] },
    r: [{ e: 7, u: [.8, 8], n: [-9, -.8], h: 2.95, poz: false, ov: 1, os: [0, .85], pv: [0, .42] }, { e: 1, u: [-7.9, 4.3], n: [-8.2, -.8], h: 2.95, poz: true, ov: .95, os: [.8, .8], pv: [.35, .2], kom: [[.6, .4, .5, '#8a6a5c']], sv: { 1: [[.78, .42, .7, .9]], 0: [[.3, .45, .8, 1.1], [.5, .45, .8, 1.1]] } }],
    x: (K, y, H, S) => {
      // obrys na mape je okraj strechy, steny sú o 0,8 m dnu
      const F = K.F(7), G = K.F(1), E = K.F(2), o = '#d8c9a2', r = '#4a3026', t = '#3d302a', g = '#46524e', z = y - 1;
      K.kv('om', F, .8, 8, z - .3, H, -6, -.8, o); K.kv('om', G, -7.9, 4.3, z - .3, H, -8.2, -.8, o);
      const n = -.79;
      naStene(K, F, 4.48, z + 2.1, 1.45, 1.22, r, 2, n); naStene(K, F, 4.5, z + 5, 1.42, 1.32, r, 2, n);
      for (const s of [-1, 1]) for (const [a, b, c] of [[.68, .8, .5], [.58, .8, .36], [.44, .8, .22], [.24, .8, .1]]) K.kv('v', F, 4.5 + Math.min(s * a, s * b), 4.5 + Math.max(s * a, s * b), z + 6.4 - c, z + 6.4, n, n + .1, o);      // oblúk okna
      K.kv('v', F, 3.55, 5.38, z + 4.78, z + 5, n, n + .32, t); for (const u of [3.75, 5.18]) K.kv('vn', F, u - .06, u + .06, z + 4.64, z + 4.78, n, n + .28, t);
      // stena vedľa: okno s kvetmi, vchod
      naStene(K, G, 2.05, z + 2.2, .85, 1.05, r, 1, n); K.kv('v', G, 1.55, 2.5, z + 2, z + 2.2, n, n + .27, t);
      for (let i = 0; i < 5; i++) { const p = K.bod(G, 1.65 + i * .19, n + .15); K.krik(p[0], p[1], .12, .2, i % 2 ? '#a8386a' : '#c25a8c', z + 2.17) }
      K.kv('v', G, -.1, .8, z + 1.1, z + 3.25, n, n + .03, t);
      for (const u of [2.8, 6.2]) naStene(K, E, u, z + 2.1, 1.2, 1.2, r, 2, .41);
      // zvody s kolenom
      for (const [u, e] of [[.72, -.15], [8.08, 8.85]]) { K.tyc(P(F, u, z, -.72), P(F, u, z + 3.8, -.72), .06, g, 'v'); K.tyc(P(F, u, z + 3.8, -.72), P(F, e, z + 4.3, -.4), .06, g, 'v') }
      // plot: betónový múrik, pletivo so zelenou plachtou, ďalej narovnané drevo
      const m = .6; MAL.plotik(K, F, [[9.4, m], [-.3, m]], { t: 'ple', k: '#3a5a48', h: 1.5, m: [.45, '#77725f', 'v'] });
      K.kv('v', F, -.3, 8.2, z + .35, z + 2.05, m + .03, m + .06, '#24493d'); K.kv('lk', F, -8.3, -.35, z - .3, z + 2.2, .1, .5, '#a98a66');
      MAL.krik(K, F, 8.9, .75, 2.2, .75, '#54702f'); MAL.krik(K, F, 8, .7, .9, .5, '#54702f');
      MAL.strom(K, G, 4.5, .9, 4.6, 1.6, '#7c9448')
    } });
  D(2, 49.207363, 18.69282, { lo: 1, z: 1.2, v: [3.1], k: '#ddd2b4', soc: [.5, '#a39a8a'], ram: '#6a4632', dv: '#6a4632', gar: '#8fa38c', str: '#8b8580', kr: '#5a4a44', lem: '#6b6560', zl: '#5c5854', l: 'fa',
    s: { 0: ['o18 o42 v76'], 1: ['o28 o72'], 2: ['o20 o50 o80'], 3: ['o30 o70'] },
    r: [{ e: 0, h: 4.4, poz: true, hb: 1, ov: .6, os: .6, kom: [[.52, .38, .5, '#9a7a6c'], [.6, .56, .4, '#9a7a6c']] }],
    x: (K, y, H, S) => {
      const F = K.F(0), W = K.F(1), T = '#6b5950';
      // trojuholníkové vikiere a svetlý prístrešok pri vchode (zo satelitu)
      K.vik(F, F.l * .52, H + 1.3, 1.1, .1, -1.5, 1.4, { t: 'sed', k: '#8b8580', rk: '#8b8580', ram: '#4a4642' }); K.vik(W, W.l * .5, H + 1.3, 1.1, .1, -1.5, 1.4, { t: 'sed', k: '#8b8580', rk: '#8b8580', ram: '#4a4642' });
      pult(K, F, [0, 4], [0, 2.1], y + 2.35, .35, { k: '#d9d9d4', l: 'pl', hs: 'n0', ov: .1 });
      for (const u of [.15, 3.85]) K.tyc(P(F, u, y - 1, 2), P(F, u, y + 2.35, 2), .05, '#6a4632', 'v');
      // plné spodky brán, schránka
      const pl = (a, w) => { const L = S.F(a, 6.6), g = S.y(a, 6.6); K.kv('v', L, -w / 2, w / 2, g + .08, g + .65, -.02, .02, '#7d685c') };
      pl(59.4, .95); pl(65.6, 1.7); pl(73.5, 1.7);
      for (const a of [57, 61.8, 69.7, 77.5]) { const L = S.F(a, 6.6), g = S.y(a, 6.6); K.kv('v', L, -.07, .07, g, g + 1.6, -.07, .07, T) }
      const B = S.F(59.8, 6.6), b = S.y(59.8, 6.6) + 1.05; K.kv('v', B, -.13, .13, b, b + .42, .03, .17, '#39434c');
      // narovnané drevo pod modrou plachtou
      for (const [a, w, h] of [[14, 4.6, .8], [34, 4.4, .75], [50, 2.6, .7]]) { const L = S.F(a, 7.7), g = S.y(a, 7.7); K.kv('dr', L, -w / 2, w / 2, g, g + h, -.5, .4, '#8a6a4a'); K.kv('v', L, -w / 2 - .05, w / 2 + .05, g + h - .1, g + h + .5, -.55, .46, '#2f4fae'); K.kv('v', L, -w / 2, w / 2, g + h + .5, g + h + .62, -.5, .35, '#c9ccd0') }
      MAL.plocha(K, 0, [S(62, 3.2), S(77, 3.2), S(77, 6.5), S(62, 6.5)], '#a39c8c', 'dl');
      MAL.strom(K, 0, ...S(43.7, 3.3), 7, 2.3, '#5f8a35'); MAL.strom(K, 0, ...S(22, 10), 8, 2.6, '#4c7a30');
      MAL.strom(K, 0, ...S(78, 13), 5.2, 2.3, '#5c7f3c'); MAL.strom(K, 0, ...S(88, 9.5), 4.6, 1.9, '#5c7f3c'); MAL.krik(K, 0, ...S(53, 8.8), 1.6, .8, '#4a7030')
    } }, { t: 'tyc', r: 6.6, k: '#6b5950', h: 1.3, m: [.2, '#5f5a50', 'v'], s: ['#6b5950', 'v', 1.55, 2.5, .05], br: [[59.4, 1.1, '#6b5950', 'tyc', 1.45], [69.65, 3.65, '#6b5950', 'tyc', 1.45]] });
  D(8, 49.207888, 18.692365, { lo: 1, z: 1.9, v: [2.7, .85], k: '#e0caa4', soc: [.05, '#a3988a'], ram: '#6a4632', dv: '#5b3d2a', str: '#94685a', l: 'sk', kr: '#a58a6a', lem: '#6b4a40', zl: '#7a5a4c', zv: [1],
    s: { 1: ['o25:1.4x1.4@.95 o75:1.4x1.4@.95 p25 p75', ''], 0: ['o28:1.5x1.4@.95 o70:1.5x1.4@.95', ''], 2: ['o40:1.2x1.3@.95 o75:1.4x1.4@.95', 'x'], 3: ['o50:1.2x1.2@.95', 'x'], 4: ['', 'x'], 5: ['v50', ''] },
    r: [{ e: 1, u: [null, null], n: [-9.7, 0], h: 3.65, hb: 1, ov: .7, kom: [[.38, .53, .7, '#cfc8ba']] }, { e: 3, f: 1, u: [null, null], n: [-2.4, 0], h: .3, t: 'pult', hs: 'n0', ov: .2, l: 'fa', k: '#5b6e86' }],
    vch: [{ e: 5, u: 50, zab: '#6a4632' }],
    x: (K, y, H, S) => {
      const F = K.F(2), G = K.F(5), k = zmier('#e0caa4');
      K.stena(F, 0, 9.7, y + 2.7, H, [], 'om', k); K.stena(G, -6.1, 0, y + 2.7, H, [], 'om', k);      // múr nad nízkou prístavbou
      const A = K.F(1); MAL.tujaF(K, A, 7.6, 3.2, 4.6, 1.1, '#38552a'); MAL.krik(K, A, 4.6, 3, 2.2, 1.3, '#4a6a2c'); MAL.krik(K, A, 1.6, 3.2, 1.7, 1, '#4a6a2c')
    } });
D(10, 49.208024, 18.692238, { lo: 1, k: '#e6e5e1', v: [1.9, 3], z: .2, soc: 0, ram: '#6b4030', dv: '#6a3a26', str: '#a8474f', kr: '#7a4a3c', lem: '#8a3a40',
    s: { 7: ['', 'o30:1.75x1.5@.65/3'], 0: ['', 'o25 o75'], 1: ['', 'o30 o70', 'o50:1.1x1.1@.6'], 6: ['v50:1x1.85', 'o50'], 4: ['g50:2.4x1.8', 'x'], 2: ['', 'o50'], 3: ['', 'x'], 5: ['', 'x'] },
    r: [{ e: 7, u: [-.2, 9.4], h: 4, poz: false, ov: .6, os: .7, pv: [.3, .3], kom: [[.5, .48, .8, '#d8d4cc'], [.5, .29, .8, '#d8d4cc']] }, { e: 2, u: [-.2, 5.8], n: [-5, .3], h: 2.7, poz: false, ov: .5, os: [0, .7] }, { e: 4, f: 1, t: 'plocha', u: [0, 4.5], n: [-2.8, 0], ov: .1, k: '#a39c94', l: 'v' }],
    x: (K, y, H) => {
      const F = K.F(6), A = K.F(4), B = K.F(7), t = y + 1.9;
      K.stena(F, -4.5, 0, t, H - .15, [], 'om', zmier('#e6e5e1')); naStene(K, F, -2, t + 1.05, 1.5, 2.05, '#6b4030', 2, .01);      // stena za terasou
      K.zabr(A, 0, A.l, t + .1, -.08, '#6b4030', .95);
      MAL.strom(K, B, 5.4, 3.2, 1.9, 1.1, '#5f7a72'); MAL.tujaF(K, B, 9.6, 3, 2.4, .7, '#33502f');
    } });
D(12, 49.208236, 18.692104, { lo: 1, z: 1.5, v: [3.9], k: '#e4e2de', soc: 0, ram: '#7a4a30', dv: '#6a4230', str: '#a06a4e', l: 'sk', kr: '#7a5a44', lem: '#7a4a38', zl: '#6a4a3c',
    s: { 1: ['o25 o70'], 0: ['o32:1.85x1.5@1/2 o78:1.85x1.5@1/2'], 2: ['o30 o70'], 3: ['v35 o70'] },
    r: [{ e: 1, h: 4.05, hb: 1, poz: true, ov: .7, kom: [[.62, .72, .2, '#a8a49e']] }],
    x: (K, y, H, S) => {
      const F = K.F(0), G = K.F(1);
      K.kv('vn', F, 3.85, 3.97, y + 1.65, y + 1.8, 0, .05, '#6a5a50');                      // svietidlo medzi oknami
      MAL.krik(K, F, F.l - 1.6, 1.6, 1.9, 1, '#4f6638'); MAL.krik(K, F, F.l - 3.6, 1.8, 1.7, .9, '#5a7040'); MAL.krik(K, F, 1.2, 1.8, 2.2, 1.1, '#6d8048');
      MAL.strom(K, G, 3.5, 4.5, 8.5, 2.4, '#6a8048'); MAL.strom(K, G, G.l + 1, 5, 6, 2, '#7a8f45');      // vŕby pred západnou stenou
    } });
  // z ulice nevidno, podľa satelitu: hrebeň kolmo na stenu 0, tmavý plech
  D('garaz', 49.207613, 18.692289, { lo: 1, z: .1, v: [2.6], k: '#d8d4cc', soc: 0, gar: '#4a4038', str: '#4b4f5c', l: 'fa', lem: '#33363e', zl: '#33363e', s: { 0: ['v38 g74:2.8x2.2'], 1: ['m50'], 2: ['m50'], 3: ['m50'] }, r: [{ e: 0, h: 2.2, poz: false, ov: .15, os: .15 }] });
  D('medzi2', 49.208559, 18.691243, { lo: 1, z: .5, v: [2.7, 3], k: '#e3e5e3', soc: 0, ram: '#8a8e90', rol: '#a5a9ab',
    s: { 2: ['d21:2.3x2.15@0 d77:1.55x1.4@.88', 'o30:1.15x.88@1.42/1 o63:1.25x.9@1.42/1'], 1: ['o50:.65x1.3@.9/1', 'o24:.65x1.15@1.3/1 d68:1.6x1.4@1.12'], 3: ['B50', 'o30 o70'], 0: ['o50', 'o50'] }, r: [],
    x: (K, y, H, S) => {
      K.atika(K.p, H, .3, '#e3e5e3', '#8c8e8e', '#b9b5ab');
      const F = K.F(2), N = K.F(1), l = F.l;
      K.kv('v', F, l * .43, l * .64, y + 4.12, y + 5, 0, .02, '#aeb3b6', 1);      // sivý pás medzi oknami
      MAL.pergola(K, F, l * .66, l + .3, 0, 3.3, y + 2.4, '#a9aeb0', '#c3cbd0');
      K.kv('v', F, l * .47, l * .66, y + 2.42, y + 2.48, 0, .9, '#b4b9bb');
      MAL.satelit(K, F, l * .3, y + 4.75);
      // trampolína
      const c = K.bod(N, 5.5, 1.9), g = SV.hAt(...c), bod = (a, h) => [c[0] + Math.cos(a) * 1.5, g + h, c[1] + Math.sin(a) * 1.5];
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, b = a + Math.PI / 4; K.tyc(bod(a, 0), bod(a, 2.6), .035, '#23463c', 'v'); K.tyc(bod(a, 2.6), bod(b, 2.6), .025, '#2a3033', 'v'); K.tyc(bod(a, .8), bod(b, .8), .05, '#23463c', 'v') }
      // bazén
      const q = K.bod(N, 8.65, 2.25); K.rot(q[0], q[1], SV.hAt(...q) - .05, [[1.25, 0], [1.25, 1.15], [.02, 1.16]], '#4c9cc4', 20);
      // kamenné polia medzi betónovými stĺpmi
      for (let s = 51.3 - 10.2 * 5; s < 98; s += 10.2) {
        const a = Math.max(1, s + 1.2), b = Math.min(99, s + 9), m = (a + b) / 2, L = S.F(m, 5.5), w = (b - a) * .18, y0 = S.y(m, 5.5);
        K.kv('kn', L, -w, w, y0 + .4, y0 + 1.82, 0, .22, '#bba881', 2); K.kv('v', L, -w - .08, w + .08, y0 + .33, y0 + .4, 0, .28, '#c3c2ba', 2)
      }
    } }, { t: 'mur', r: 5.5, m: [1.85, '#85867c', 'v', '#a9aaa1'] });
  D(17, 49.208267, 18.691393, { lo: 1, z: 1.1, v: [2.65], k: '#e8e8e4', soc: 0, ram: '#23292e', dv: '#2f373c', gar: '#39424a', gw: 4, rol: '#24282b', str: '#3a3f44', kr: '#d6d4cd', lem: '#1e2124', zl: '#1c1f22',
    s: { 4: ['G46:4x2.5@-1'], 2: ['o28:1.35x1.27@.88/1! v73:1.35x2.15'], 3: ['v86:.9x2.15'], 1: [''], 0: [''], 9: ['o19:.65x.9@1.4/1 o30:.65x.9@1.4/1 o43:.65x.9@1.4/1'], 5: ['h15 B45 h70'], 6: ['B50'], 7: ['o50'], 8: ['h50'] },
    r: [{ e: 4, u: [-.15, 7.15], n: [-18.2, 0], h: 1.9, hb: 1, ov: .9, os: .9 }, { e: 4, u: [-7.7, 3], n: [-17, -5.75], h: 2.85, hb: 1, ov: .9, os: .9 }, { e: 4, u: [-10.35, -.6], n: [-23.3, -8.5], h: 2.5, hb: 1, ov: .9, os: .9, kom: [[.5, .5, .1, '#4a4e52']] }],
    vch: [{ e: 2, u: 73, w: 1.9, d: 1, ks: '#e4e0d6' }],
    x: (K, y, H, S) => {
      const F = K.F(2), G = K.F(4), B = K.F(3), l = F.l, d = l * .27, t = y + .42, gr = (Q, u, n) => SV.hAt(...K.bod(Q, u, n)), zem = Math.min(gr(F, 0, 1), gr(F, l, 1), gr(B, 4, 1.4)) - .6;
      // múrik terasy: biely kameň, tmavá platňa, hore rastlinky
      const mur = (Q, a, b, n) => {
        K.kv('kn', Q, a, b, zem, t, n, n + .28, '#f6f4ee', 2); K.kv('v', Q, a - .03, b + .03, t, t + .06, n - .04, n + .32, '#5d6064', 2);
        for (let u = a + .3; u < b - .2; u += .65) { const p = K.bod(Q, u, n + .14); K.krik(p[0], p[1], .12, .2, '#5f7d3c', t + .05) }
      };
      mur(F, d + .95, l - 1.2, .85); mur(B, .85, 4, 1.2);
      const W = K.F(0, [S(69, 4.9), K.bod(F, d - .95, 1)]); mur(W, 0, W.l, -.14);
      K.kv('v', F, d + .95, l, zem, y, 0, .85, '#d9d5cb'); K.kv('v', B, .85, 4, zem, y, 0, 1.2, '#d9d5cb'); K.kv('v', F, -1.8, 0, zem, y, -2.6, -1.1, '#d9d5cb'); K.kv('v', F, 0, d - .95, zem, y, 0, .5, '#d9d5cb');
      // hrubý čierny žľab po okraji strechy
      for (const [a, b, n0, n1] of [[-8.65, -1, -4.88, -4.74], [-1.12, -.98, -4.8, .95], [-1.12, 8.1, .86, 1]]) K.kv('v', G, a, b, H - .66, H - .42, n0, n1, '#1c1f22');
      // črepníky pri schodoch
      for (const u of [d - 1.25, d + 1.25]) { const p = K.bod(F, u, .99); K.rot(p[0], p[1], t + .06, [[.14, 0], [.25, .12], [.24, .27], [.02, .28]], '#4a4e52', 10); K.krik(p[0], p[1], .2, .32, '#6a8a40', t + .3) }
      // štrkový záhon s trávami a kameňmi
      MAL.plocha(K, F, [[d + 1.05, 1.15], [l - 1.5, 1.15], [l - 1.5, 4.5], [d + 1.05, 2.9]], '#a59c8e', 'v');
      for (const [u, n, r, h] of [[d + 1.7, 2.5, .3, .5], [d + 2.8, 2.9, .5, .7], [d + 3.7, 3.4, .5, .75]]) { const p = K.bod(F, u, n); if (SV.near(...p).d > .25) K.krik(p[0], p[1], r, h, ['#6d8f3e', '#587a36', '#7d9a4a'][u * 7 % 3 | 0]) }
      for (const [u, n, h] of [[d + 1.7, 1.75, 1], [d + 2.8, 1.8, 1.15], [d + 3.7, 2, 1.15], [.1, 1.45, 1.1]]) { const p = K.bod(F, u, n), g = SV.hAt(...p); if (SV.near(...p).d > .25) for (let i = 0; i < 34; i++) { const a = i * 2.4, r = .08 + .42 * ((i * 7 % 17) / 17), v = h * (1.05 - r * .8); K.tyc([p[0] + Math.cos(a) * r * .3, g - .05, p[1] + Math.sin(a) * r * .3], [p[0] + Math.cos(a) * r, g + v, p[1] + Math.sin(a) * r], .017, ['#6f8c48', '#5b7a3c', '#87a05a'][i % 3], 'vn') } }      // vysoké trávy
      for (const [u, n, r] of [[d + 2.1, 2.3, .28], [d + 3.2, 2.4, .32]]) { const p = K.bod(F, u, n); K.rot(p[0], p[1], SV.hAt(...p) - .05, [[r, 0], [r * .95, r * .6], [r * .5, r * 1.1], [.02, r * 1.2]], '#a9a69f', 7) }
      K.pis(F, d + 1.05, y + 1.83, .04, .17, '390', { k: '#23272a', hl: 0 }); K.pis(F, d + 1.05, y + 1.62, .04, .17, '17', { k: '#23272a', hl: 0 });
      for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; K.kv('vn', F, d - .1 + Math.cos(a) * .22 - .07, d - .1 + Math.cos(a) * .22 + .07, y + 1.5 + Math.sin(a) * .22 - .07, y + 1.5 + Math.sin(a) * .22 + .07, .02, .1, i % 2 ? '#dfe0d2' : '#8a9a6a') }      // veniec
      for (const [Q, u, h] of [[F, d + 1.25, 1.95], [F, d - 1.3, 1.9], [G, .8, 1.9], [G, 6.3, 1.9], [B, 2.9, 2.3]]) { K.kv('v', Q, u - .09, u + .09, y + h, y + h + .24, 0, .12, '#23272a'); K.kv('gz', Q, u - .06, u + .06, y + h + .05, y + h + .19, .12, .125, '#ffe2b0', 1) }
      K.tyc(P(F, .06, y - .3, .07), P(F, .06, H - .75, .07), .045, '#1c1f22', 'v'); K.tyc(P(F, .06, H - .75, .07), P(F, -.7, H - .42, .75), .045, '#1c1f22', 'v');
      for (let i = 0; i < 6; i++) { const a = K.bod(G, 12.4, 4.6 - i * 3.6), b = K.bod(G, 12.4, 1 - i * 3.6), W = K.F(0, [a, b]), g0 = SV.hAt(...a), g1 = SV.hAt(...b); K.kv('v', W, 0, W.l, Math.min(g0, g1) - .4, Math.max(g0, g1) + .5, -.1, .1, '#e6e4de', 2) }
    } });
  // dláždený príjazd pri garáži a na ňom zaparkovaná biela Škoda Karoq predkom k domu
  { const u = [-.342, .94], n = [.94, .342], B = (a, c) => [6663.6 + u[0] * a + n[0] * c, 2978.7 + u[1] * a + n[1] * c], LA = ([x, z]) => [49.235 - z / 111200, 18.6 + x / 72803]; STAV.dlazba([[0, 0], [0, 1.1], [2, 1.5], [7, 4.4], [12.2, 5.6], [12.2, -5.5], [7, -5.5], [7, 0]].map(q => LA(B(...q))), '#cdc6ba'); STAV.auta = [[...B(8.7, 1.1), Math.atan2(-n[0], -n[1]), 205]]; for (const [a, c] of [[9, 0], [10, 4]]) STAV.cisto(...LA(B(a, c)), 5) }
})();
