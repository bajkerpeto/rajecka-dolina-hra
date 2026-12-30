// Čerpacie stanice v Žiline, časť 4 (stavebnica je v pumpy.js, opisy podľa Street View)
// OMV Solinky, METRO, Pumpa Express, Tanker a Kinekus; podľa snímok 6/2026 (Kinekus 5/2025)
(() => {
  const { stanica, LZ, vpis } = PUMPA, C95 = '1,549', CD = '1,489', CP = '1,729', CL = '0,769', AS = '#75726d';
  // stožiar so zástavou; a = kam pozerá látka
  const zastava = (K, D, u, n, id, draw, { h = 6, w = 1, v = 3.4, a = 0 } = {}) => { const q = D.W(u, n); if (SV.near(...q).d < .3) return; const y = D.zem(u, n); K.rot(q[0], q[1], y - .1, [[.055, 0], [.035, h + .1]], '#c4c8ca', 8); if (id) for (const s of [0, 180]) K.obr(D.f(u, n, a + s), s ? -w / 2 - .05 : w / 2 + .05, y + h - v / 2, .01, w, v, 'pz:' + id, draw, { em: .3, px: 128 }) };
  const krik = (K, D, u, n, r, h, k = '#3f6a35', t = 0) => { const q = D.W(u, n); if (SV.near(...q).d > r * .7) K.krik(q[0], q[1], r, h, k, SV.hAt(...q), t) };
  // okrúhla modrá značka s bielou šípkou hore na stĺpiku striešky
  const sipka = (D, u, n, y, a) => D.znak(u, n, y, .62, .62, 'sipka', (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2, w * .49, 0, 7); g.fill(); g.fillStyle = '#1558a8'; g.beginPath(); g.arc(w / 2, h / 2, w * .45, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(w * .45, h * .35, w * .1, h * .45); g.beginPath(); g.moveTo(w / 2, h * .16); g.lineTo(w * .7, h * .42); g.lineTo(w * .3, h * .42); g.fill() }, a, { cut: 1, px: 128 });

  // ===== OMV SOLINKY ===== u = juh, n = východ
  const omv = (g, w, h) => { g.fillStyle = '#eef0f1'; g.fillRect(0, 0, w, h); g.fillStyle = '#12326e'; vpis(g, 'OMV', w / 2, h * .54, w * .74, h * .62, 700) };
  const maxx = (g, w, h) => { g.fillStyle = '#173c86'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; vpis(g, 'MAXX', w * .4, h * .34, w * .5, h * .36, 900); g.fillStyle = '#f0a020'; vpis(g, 'Motion', w * .54, h * .7, w * .7, h * .4, 900) };
  const vivab = (g, w, h) => { g.fillStyle = '#2b1f1a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8d3b0'; vpis(g, 'VIVA', w / 2, h * .32, w * .8, h * .4); g.fillStyle = '#f2b51c'; vpis(g, 'BILLA', w / 2, h * .72, w * .8, h * .4) };
  stanica('omv-solinky', {
    la: 49.2018, lo: 18.7341, az: 85.4, r: 19, meno: 'OMV Solinky', tank: [[4.3, 3]], cisto: [[4, 2, 17], [4, -14, 15], [-1, 22, 6], [-4.8, -26, 6]], zrus: [[49.20174, 18.73393], [49.2018, 18.7341]],
    plocha: [[[[-2.6, -19.9], [-2.6, -9], [-3.9, -8], [-3.9, 8.5], [-1.2, 22], [-.8, 36], [4.8, 36], [5.4, 26], [8.6, 17], [14.8, 7.6], [23.6, -4.6], [28.6, -11.5], [27, -21], [20.9, -21.8], [19.9, -9], [14.3, -8.8], [14.3, -19.9]], AS], [[[-6, -13], [-6, -1.6], [-4.1, -1.6], [-4.1, -8], [-2.8, -9], [-2.8, -13]], '#b9b4aa', 'dl']]
  }, (K, D) => {
    const M = '#1f4c9c', Z = '#45b52c', s = D.strieska(-2.5, 11.7, -7.25, 6.8, { y: 4.55, pas: [[.14, Z, .05], [.95, M]], sp: '#e3e6e6', hr: '#4f6f66', stlpy: [[.7, 3.4], [8, 3.4]], sk: '#dfe2e3', sr: .15, svetla: 3.6 });
    for (const u of [.7, 8]) D.kv(u - .14, u + .14, -9, -7.2, s.y - .02, s.y + .3, '#b9bebf');      // vzadu je strieška kotvená do strechy predajne
    // severný výstupok striešky nad východnou polovicou
    D.kv(-3.7, -2.5, -1.2, 6.8, s.y + .14, s.h, M); D.kv(-3.75, -2.5, -1.25, 6.85, s.y, s.y + .14, Z); D.kv(-3.6, -2.5, -1.1, 6.7, s.y - .05, s.y, '#e3e6e6');
    for (const [u, n, a] of [[-2.5, -5.1, -90], [-1.6, 6.8, 0], [11.7, -5.1, 90]]) { D.kv(...(a ? [u - .1, u + .1, n - 1.05, n + 1.05] : [u - 1.05, u + 1.05, n - .1, n + .1]), s.y + .06, s.h + .22, '#e6e9ea'); D.znak(u + (a ? Math.sign(a) * .1 : 0), n + (a ? 0 : .1), s.y + .66, 2, 1.15, 'omvS', omv, a) }
    for (const u of [.7, 8]) {
      D.ostrov(u, 3.4, 1.15, 6.6); D.stojan(u, 4.75, { a: 90, w: 1.25, k: ['#173c86', '#eef0f0', '#173c86'], t: 'OMV' }); D.kos(u, 1.7, '#173c86');
      const y = D.zem(u, 6.2); D.kv(u - .05, u + .05, 6.05, 6.15, y, y + 2.9, '#c4c8ca'); D.znak(u, 6.16, y + 2.5, 1, .8, 'maxx', maxx); D.znak(u, 6.04, y + 2.5, 1, .8, 'maxx', maxx, 180)
    }
    // hnedá predajňa VIVA s vodorovnými latami
    const H = '#4a372e', p = D.predajna(-2.45, 13.65, -19.1, -8.65, {
      h: 4.05, k: H, l: 'v', atika: .32, sokel: '#2f2723', ram: '#25201d', hr: '#9b9a95', otvory: [['okno', -1.2, 1.45, .4, 2.75, 2], ['posuv', 1.8, 4.4, .03, 2.75, 2], ['okno', 4.6, 12.8, .4, 2.75, 5]],
      ine: { zad: [['dvere', -.7, .5, .05, 2.2, 1, 1, '#e8e8e6'], ['okno', 2.3, 3.5, 1.2, 2.2, 2, 1, '#e8e8e6'], ['dvere', 7.8, 8.8, .05, 2.2, 1, 1, '#e8e8e6'], ['okno', 9.6, 10.6, 1.3, 2.2, 1, 1, '#e8e8e6'], ['okno', 11.7, 12.7, 1.3, 2.2, 1, 1, '#e8e8e6']], minus: [['okno', -14.6, -9.4, .4, 2.6, 4]] }
    });
    for (const y of [3.12, 3.47, 3.82]) D.kv(-2.5, 13.7, -19.15, -8.6, p.y + y, p.y + y + .13, '#c49b76');
    D.kv(-1.5, .5, -8.7, -8.5, p.y + 2.95, p.y + 4.15, '#2b1f1a'); D.znak(-.5, -8.5, p.y + 3.55, 1.9, 1.1, 'vivab', vivab); D.pis(8.2, -8.6, p.y + 3.35, .5, 'VIVA', '#f2e4cd'); D.kos(5.1, -8.2, '#2f2723');
    // terasa: tuje a zložené slnečníky
    for (let n = -12.4; n < -2; n += .95) krik(K, D, -6.5, n, .42, 1.9, '#2f5a33', 1);
    for (const n of [-4.2, -10.8]) { const q = D.W(-4.4, n), y = D.zem(-4.4, n); K.rot(q[0], q[1], y, [[.3, 0], [.3, .1], [.03, .12], [.03, 1.2], [.24, 1.3], [.13, 2.5], [.02, 2.9]], '#d8cdb8', 10); D.kv(-5.1, -3.9, n + .8, n + 2, y + .7, y + .75, '#6d4a34'); D.kv(-4.55, -4.45, n + 1.35, n + 1.45, y, y + .7, '#2f2723') }
    // biele obytné bunky s klimatizáciou, na západe schodík
    { const y = D.zem(-6, -15.7); for (const [a, b] of [[-15.65, -13.4], [-18, -15.75]]) { D.kv(-9, -2.7, a - .0, b, y - .5, y + 2.65, '#c3c8c8'); D.kv(-9.04, -2.7, a - .03, b + .03, y + 2.5, y + 2.7, '#cfd3d3') } for (const n of [-14.6, -16.6]) D.kv(-5.6, -4.5, n - .35, n + .35, y + 2.7, y + 3.4, '#c7cbcc'); D.kv(-6.9, -5.9, -18.05, -18, y + .1, y + 2.1, '#b9bebf'); D.tuhy(-9, -2.7, -18, -13.4) }
    for (const [u, n, r] of [[-6.2, 6.4, 1.05], [-6.3, 4, 1.1], [-6.1, 1.8, 1], [-6.2, 0, .95]]) krik(K, D, u, n, r, 1.75, '#4d7a35', 2);
    for (const n of [7.9, 8.6, 9.3]) zastava(K, D, -7, n, '', null, { h: 6.4 });
    const vz = (g, w, h) => { g.fillStyle = '#7a5a4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#eec35a'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * .86); g.lineTo(w, h * .74); g.lineTo(w, h); g.fill(); g.translate(w / 2, h * .4); g.rotate(-Math.PI / 2); g.fillStyle = '#f0e2cc'; vpis(g, 'VIVA', h * .16, 0, h * .3, w * .5); g.fillStyle = '#f2b51c'; vpis(g, 'BILLA', -h * .16, 0, h * .3, w * .5) };
    zastava(K, D, -4.9, -21.7, 'vzast', vz, { a: -90 }); zastava(K, D, -5.1, -23.9, 'vzast', vz, { a: -90 });
    // cenový totem pri Obvodovej a malý totem pri vjazde z Javorovej
    const znO = (g, w, h) => { g.fillStyle = '#eef0f1'; g.fillRect(0, 0, w, h); const r = w * .17, x = w * .5, y = h * .4; g.strokeStyle = '#1b438f'; g.lineWidth = w * .1; g.beginPath(); g.arc(x, y, r, Math.PI * .95, Math.PI * 2.55); g.stroke(); g.fillStyle = '#1b438f'; g.fillRect(x - r * 1.7, y - r * .2, r * 1.5, w * .09); vpis(g, 'OMV', w / 2, h * .84, w * .6, h * .24, 700) };
    const zltv = (g, w, h) => { g.fillStyle = '#eef0f1'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b1f1a'; g.beginPath(); g.ellipse(w / 2, h / 2, w * .22, h * .46, 0, 0, 7); g.fill(); g.fillStyle = '#f2b51c'; vpis(g, 'VIVA', w / 2, h * .34, w * .3, h * .34); vpis(g, 'BILLA', w / 2, h * .68, w * .34, h * .34) };
    D.totem(-5.6, -28.4, { id: 'omvso', w: 2.3, h: 6.6, d: .45, a: 55, k: '#45b52c', dosky: [[.33, znO], [.14, zltv], [.13, maxx], [.27, D.ceny([['Diesel', CD], ['95', C95], ['MaxxM.', CP]], '#173c86', '#fff', '#dfe6f2')], [.13, '#173c86']] });
    D.totem(-5, 33.5, { id: 'omvso2', w: 1.9, h: 4.9, a: 0, dosky: [[.05, '#c8202c'], [.32, znO], [.2, LZ.text('VIVA', '#eef0f1', '#d01f2e')], [.43, maxx]] }); for (const [u, n] of [[-5.4, 31], [-6.2, 35.6], [-6, 32.4], [-4.2, 35.4]]) krik(K, D, u, n, 1.1, 1.3, '#8f9a3a');
    // malý murovaný domček pri vjazde (na snímke zhora má červenú striešku)
    { const y = D.zem(-6, 21); D.kv(-6.9, -5.1, 19.6, 22.4, y - .3, y + 2.2, '#d9d6cd'); K.strecha(D.f(0, 0), -6.9, -5.1, 19.6, 22.4, y + 2.2, .6, { k: '#8f4334', ov: .2, hb: 1, l: 'v' }); D.tuhy(-6.9, -5.1, 19.6, 22.4) }
    D.vysavac(15.4, -22.6, '#173c86', '#45b52c'); D.lampa(-5.2, 14.5, 7, 90); D.obrubnik([[-4, 8.6], [-1.3, 22], [-.95, 28]]);
  });

  // ===== METRO ===== u = sever, n = západ (priečelie s cenami pri ceste)
  const MM = '#1d3f9e', MZ = '#f6cf1c';
  const metro = (K, D, u, n, y, a, h = .62) => { const e = 2.1; D.kv(...(a % 180 ? [u - .06, u + .06, n - e, n + e] : [u - e, u + e, n - .06, n + .06]), y - .46, y + .46, MM); const s = a === 0 ? [0, .06] : a === 180 ? [0, -.06] : [Math.sign(a) * .06, 0]; D.pis(u + s[0], n + s[1], y, h, 'METRO', MZ, a, { zu: 1.25 }) };
  stanica('metro', {
    la: 49.19565, lo: 18.73867, az: 253.5, r: 18, meno: 'METRO', tank: [[-3.2, 0], [4, 0]], cisto: [[0, 0, 16], [0, 18, 12], [-24, 9, 16]], zrus: [[49.1956, 18.73841], [49.19562, 18.7384], [49.19557, 18.73842], [49.19559, 18.7387], [49.19565, 18.73867], [49.19572, 18.73864], [49.19541, 18.73865]],
    plocha: [[[[12.7, -4.6], [12.7, 3.9], [8.8, 5.6], [6.4, 14.8], [9.7, 17], [9.8, 23.6], [3, 25.5], [-5.9, 23.6], [-6.2, 14], [-9.8, 8], [-11.2, -6], [-6, -13.6], [6, -14], [11, -11]], AS], [[[-28.6, -3.2], [-28.6, 21.4], [-19.4, 21.4], [-19.4, -3.2]], '#8f908d']]
  }, (K, D) => {
    const pas = [[.24, MZ, .03], [.66, MM]], st = '#5d646a', s = D.strieska(-11.7, 12.4, -4.1, 3.5, { y: 4.95, pas, sp: '#8c9194', hr: '#c6cacb', stlpy: [-6.7, .4, 7.6].flatMap(u => [[u, -2.05], [u, 1.45]]), sk: st, sr: .13, ob: 1, svetla: 4.8 });
    metro(K, D, .4, 3.5, s.y + .47, 0); metro(K, D, .4, -4.1, s.y + .47, 180);
    for (const u of [-6.7, .4, 7.6]) { D.ostrov(u, -.3, 1, 4.6); D.stojan(u, -.3, { a: 90, w: 1.7, k: ['#2a2e33', '#dfe3e5', MM], t: 'METRO', tk: MZ }); D.kv(u - .16, u + .16, 1.62, 1.9, D.zem(u, 1.7) + .9, D.zem(u, 1.7) + 1.6, '#c9252c') }
    // platobné búdky s veľkými cenami pod malou strieškou
    const m = D.strieska(-5.7, 9.45, 17.4, 22.5, { y: 5.05, pas, sp: '#7e8487', hr: '#c6cacb', stlpy: [[1.2, 18.7], [1.2, 21.2], [-2.45, 18.7], [-2.45, 21.2], [3.75, 18.7], [3.75, 21.2], [-5, 18.7], [-5, 21.2], [8.8, 18.7], [8.8, 21.2]], sk: st, sr: .07, ob: 1, svetla: 5 }), lcd = t => (g, w, h) => { g.fillStyle = '#f3d32a'; g.fillRect(0, 0, w, h); g.fillStyle = '#23262b'; vpis(g, t, w / 2, h * .55, w * .86, h * .72, 700) };
    for (const [a, b, t] of [[1.45, 3.5, C95], [-4.75, -2.7, CD]]) {
      const y = D.zem((a + b) / 2, 20); D.kv(a - .15, b + .15, 18.2, 21.7, y - .3, y + .14, '#a9a79f'); D.kv(a, b, 18.45, 21.45, y, y + 3.45, MM); D.kv(a - .04, b + .04, 18.4, 21.5, y + 3.4, y + 3.52, '#2c4fae'); D.znak((a + b) / 2, 21.45, y + 1.95, 1.8, 1.2, 'mcena' + t, lcd(t)); D.kv((a + b) / 2 - .4, (a + b) / 2 + .4, 19.4, 20.1, y + 3.52, y + 4.05, '#b9bfc2');
      for (const [u, e] of [[a, -1], [b, 1]]) { D.kv(Math.min(u, u + e * .03), Math.max(u, u + e * .03), 19, 20.6, y + 1.1, y + 2.2, '#dfe3e5'); D.kv(Math.min(u, u + e * .05), Math.max(u, u + e * .05), 19.08, 20.52, y + 1.18, y + 2.12, '#33434c') } D.tuhy(a, b, 18.45, 21.45);
      // závora medzi búdkami
      D.kv((a + b) / 2 - 1.55, (a + b) / 2 - 1.25, 22.1, 22.4, y, y + 1.05, '#5d646a')
    }
    // samoobslužná umyváreň: päť boxov otvorených na sever
    { const y = D.zem(-25, 9) + .02, r = D.strieska(-28.2, -21.4, -2.9, 21.1, { y: 3.35, pas: [[.2, MZ, .03], [.5, MM], [.14, '#2b50b4', -.12]], sp: '#c9cdce', hr: '#b9bec0', svetla: 4.8 }); D.pis(-21.4 + .03, 9, r.y + .46, .42, 'AUTOUMYVÁREŇ 24h', MZ, 90);
      for (let i = 0; i <= 5; i++) { const n = -2.7 + i * 4.72; D.kv(-28, -22.6, n - .05, n + .05, y, y + 2.4, '#dfe3e5'); for (const u of [-28, -25.3, -22.6]) D.kv(u - .06, u + .06, n - .07, n + .07, y, y + 3.35, MM); D.tuhy(-28, -22.6, n - .08, n + .08); if (i < 5) { D.kv(-28.05, -27.95, n + .05, n + 4.67, y, y + 2.4, i % 2 ? '#c9252c' : '#e6e9ea'); D.kv(-27.95, -27.9, n + 1.1, n + 3.6, y + .5, y + 2, i % 2 ? '#e6e9ea' : '#c9252c'); D.kv(-22.9, -22.5, n + .06, n + .5, y, y + 1.7, MM); D.kv(-22.49, -22.44, n + .12, n + .44, y + 1, y + 1.45, '#dfe3e5'); sipka(D, -22.52, n, y + 2.9, 90) } } D.tuhy(-28.1, -27.9, -2.7, 20.9) }
    for (const [u, n] of [[-14.6, 15.4], [-14.4, 24.6]]) if (SV.near(...D.W(u, n)).d > .8) { const y = D.zem(u, n), R = (a, b, h) => { const q = D.W(u + a, n + b); return [q[0], y + h, q[1]] }; D.kv(u - .6, u + .6, n - 1.1, n + 1.1, y - .2, y + .12, '#b4b1a9'); D.kv(u - .35, u + .35, n - .7, n + .7, y + .1, y + 1.3, MM); D.kv(u - .1, u + .1, n - .12, n + .12, y + 1.3, y + 2.6, '#8d9296'); for (const e of [-1, 1]) { K.tyc(R(0, 0, 2.55), R(0, e * .9, 2.4), .03, '#1b1d1f', 'vn'); K.tyc(R(0, e * .9, 2.4), R(0, e * 1, .7), .03, '#1b1d1f', 'vn') } D.tuhy(u - .5, u + .5, n - 1, n + 1) }
    // rad zástav pozdĺž príjazdovej cesty
    const mz = (g, w, h) => { g.fillStyle = '#2b57bd'; g.fillRect(0, 0, w, h); g.fillStyle = MZ; g.fillRect(0, h * .95, w, h * .05); g.translate(w / 2, h * .5); g.rotate(-Math.PI / 2); vpis(g, 'METRO', 0, 0, h * .8, w * .8) };
    for (let i = 0; i < 6; i++) { const x = 10079.8 - i * 1.55 - 10095.6, z = 4353 + i * 3.5 - 4375.7; zastava(K, D, -.284 * x - .9588 * z, -.9588 * x + .284 * z, 'mzast', mz, { h: 7, v: 4, w: 1.1, a: 60 }) }
    // smerová tabuľa
    if (SV.near(...D.W(5.4, 31.6)).d > .6) { const u = 5.4, n = 31.6, y = D.zem(u, n), F = D.f(u, n, 20); for (const e of [-1, 1]) K.kv('v', F, e * 1.05 - .06, e * 1.05 + .06, y - .3, y + 3.1, -.06, .06, '#8d9296', 2); K.kv('v', F, -1.2, 1.2, y + .95, y + 3.15, -.09, .09, MM, 2); K.obr(F, 0, y + 2.05, .1, 2.3, 2.1, 'pz:mtab', (g, w, h) => { g.fillStyle = MM; g.fillRect(0, 0, w, h); g.fillStyle = MZ; vpis(g, 'METRO', w / 2, h * .16, w * .8, h * .22); g.fillStyle = '#fff'; ['Príjem tovaru', 'Parkovisko pre zákazníkov', 'Samoobslužná umyváreň', 'Čerpacia stanica', 'Tranzit'].forEach((t, i) => { vpis(g, t, w * .46, h * (.36 + i * .13), w * .7, h * .075, 600); g.fillText(i < 2 ? '›' : '‹', i < 2 ? w * .92 : w * .06, h * (.36 + i * .13)) }) }, { em: .5 }) }
    D.lampa(13.6, 2.6, 8, 180); D.obrubnik([[12.9, -4.6], [12.9, 4], [9, 5.7], [6.6, 14.8]]);
  });

  // ===== PUMPA EXPRESS (Kamenná, pri Truckshope) ===== u = juh, n = východ
  const EM = '#1c2c80', ET = '#5cc4cf', pumpaX = (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#f4f6f8'; vpis(g, 'Pumpa', w * .42, h * .38, w * .8, h * .74, 700); g.font = `italic 900 ${h * .3}px Overpass,Arial,sans-serif`; g.lineWidth = h * .05; g.strokeStyle = '#fff'; g.strokeText('express', w * .78, h * .85); g.fillStyle = '#c4242e'; g.fillText('express', w * .78, h * .85) };
  stanica('express', {
    la: 49.19727, lo: 18.72707, az: 90, r: 14, meno: 'Pumpa Express', tank: [[-3.6, 0], [3.8, 0]], cisto: [[0, 0, 16], [-6, 26, 14], [4, -16, 9]], zrus: [[49.19727, 18.72707]],
    plocha: [[[[-13.4, -20.5], [-13.6, 3], [-14.2, 22], [-17, 24.5], [-19.5, 42], [-6, 45], [14, 45.5], [26, -13], [20, -20.5]], AS]]
  }, (K, D) => {
    const Z = '#4f6558', s = D.strieska(-8.3, 8.3, -6.15, 6.15, { y: 5.2, pas: [[.08, '#2b3038'], [.2, ET, .02], [.95, EM]], sp: '#6d767a', hr: '#aeb9c2', stlpy: [-7.7, 0, 7.7].flatMap(u => [[u, -5], [u, 0], [u, 5]]), sk: Z, sr: .1, svetla: 5.4 });
    for (const n of [-5, 0, 5]) D.kv(-8, 8, n - .09, n + .09, s.y - .35, s.y - .05, '#5b666b'); for (const [n, a] of [[6.15, 0], [-6.15, 180]]) D.znak(0, n, s.y + .72, 2.9, 1, 'pumpax', pumpaX, a, { cut: 1 });
    // stredný ostrovček: dva naftové stojany, medzi nimi červený kôš
    D.ostrov(0, 0, 1.2, 11, '#c9b45a', 0); for (const n of [-2.6, 3.2]) D.stojan(0, n, { a: 90, w: 1, h: 2.3, k: ['#23292a', '#2f5f50', '#23292a'], had: ['#16181a', '#16181a'], t: 'NAFTA' }); { const y = D.zem(0, .8); D.kv(-.24, .24, .55, 1.05, y + .5, y + 1.3, '#c9422e'); D.kv(-.05, .05, .75, .85, y, y + .5, '#4a4f52') }
    { const y = D.zem(0, 5); for (const u of [0, -7.7]) sipka(D, u, 5.12, y + 3.1, 0); D.znak(0, 5.12, y + 2.35, .62, .62, 'zakaz', (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#c4242e'; g.beginPath(); g.arc(w / 2, h / 2, w * .49, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2, w * .37, 0, 7); g.fill(); g.fillStyle = '#222'; vpis(g, 'Prejazd', w / 2, h * .44, w * .56, h * .15, 700); vpis(g, 'zakázaný', w / 2, h * .6, w * .6, h * .15, 700) }, 0, { cut: 1, px: 128 }) }
    // biela nádrž AdBlue pri severnom rade stĺpov
    { const y = D.zem(-7.4, -2.6); D.kv(-8.3, -6.5, -3.8, -1.4, y, y + 2.55, '#e4e7e6'); for (const [u, n, a] of [[-7.4, -1.4, 0], [-6.5, -2.6, 90]]) D.znak(u, n, y + 1.5, 1.7, 1.3, 'adblue4', (g, w, h) => { g.fillStyle = '#e4e7e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a9a3c'; g.beginPath(); g.ellipse(w / 2, h * .22, w * .24, h * .12, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; vpis(g, 'GreenChem', w / 2, h * .23, w * .4, h * .12, 700); g.fillStyle = '#23282b'; vpis(g, 'AdBlue4you', w / 2, h * .62, w * .7, h * .2, 800) }, a); D.tuhy(-8.3, -6.5, -3.8, -1.4) }
    // zelený ostrovček s kríkmi južne od striešky
    { const L = [[9.4, -5.5, 13], [11.2, -5, 14.5], [13, -3.5, 14.5], [14.8, 0, 13.5]]; for (const [u, a, b] of L) { const y = D.zem(u, (a + b) / 2); D.kv(u - .9, u + .9, a, b, y - .4, y + .16, '#5f7f3e') } for (const [u, n, r, h, k] of [[10, -3.6, 1.2, 1.7], [10.4, 0, 1.5, 2.4, '#4f7a3a'], [10.2, 3.6, 1.3, 1.8], [10.6, 7.4, 1.6, 2.8, '#557f45'], [10.2, 11, 1.4, 2, '#46703a'], [12.6, 2, 1.4, 2], [13, 6, 1.5, 2.2, '#4f7a3a'], [12.8, 10.4, 1.4, 1.9]]) krik(K, D, u, n, r, h, k); for (let n = -4; n < 14; n += 1.3) krik(K, D, 14.3 + (n < 0 ? n * .35 : 0), n, .75, 1.1, '#3f6a35', 2) }
  });
  // budova pri Kamennej (predajňa Pumpa Express a vedľa FREMST), pootočená podľa ulice
  stanica('express-dom', { la: 49.1972, lo: 18.72738, az: 80, r: 12, zrus: [[49.1972, 18.72738]] }, (K, D) => {
    const T = '#212527', F = D.f(0, 0), b = D.predajna(-7.2, 7.2, -6.6, 2.5, { h: 3.1, k: '#9aafbb', l: 'om', atika: 0, sokel: '#7b868b', ram: '#e9ebea', ine: { minus: [['okno', -4.6, -3.4, 1, 2.2, 2]], plus: [['okno', -3.4, -2.4, 1.1, 2.1, 1, 1, '#7a4a2c']], zad: [['okno', -5, -3.6, 1, 2.2, 2], ['dvere', -.6, .5, .05, 2.2, 1], ['okno', 3, 4.4, 1, 2.2, 2]] } });
    K.strecha(F, -7.2, 7.2, -6.6, 2.5, b.y + 3.1, 3.5, { l: 'sk', k: '#3b3f44', st: '#9aafbb', kr: '#55483f', ov: .55 }); for (const [u, a] of [[-7.2, -90], [7.2, 90]]) { const G = D.f(u, -2.05, a); K.kv('v', G, -.55, .55, b.y + 3.6, b.y + 4.85, 0, .05, '#eef0ef'); for (const e of [-.25, .25]) K.kv('v', G, e - .2, e + .2, b.y + 3.7, b.y + 4.75, .05, .06, '#3c4a52') }
    const p = D.predajna(-7.25, 7.25, 2.5, 6.6, { h: 3.7, k: '#c9cdce', l: 'v', atika: .1, sokel: T, ram: '#b9bec0', otvory: [['dvere', 4.35, 5.7, .03, 2.55, 1], ['okno', -.1, 3.7, .35, 2.55, 3], ['okno', -4.75, -.8, .35, 2.55, 3], ['dvere', -6.3, -5.1, .03, 2.55, 1]], ine: { plus: [['okno', 3, 6.1, .35, 2.55, 3]] } });
    for (const [u, v] of [[5.75, 7.25], [3.75, 4.3], [-.75, -.15], [-5.05, -4.8], [-7.25, -6.35]]) D.kv(u, v, 6.6, 6.66, p.y, p.y + 2.6, T);
    // sivý pás FREMST vľavo, modrý Pumpa vpravo
    D.kv(-.05, 7.35, 2.6, 7.1, p.y + 2.65, p.y + 3.85, '#d3d6d7'); D.kv(-7.35, -.05, 2.6, 7.15, p.y + 2.95, p.y + 3.9, EM); D.kv(-7.37, -.05, 2.6, 7.17, p.y + 2.75, p.y + 2.95, ET); D.kv(-7.35, -.05, 2.6, 7.13, p.y + 2.65, p.y + 2.75, '#e6e9ea');
    D.znak(3.3, 7.1, p.y + 3.28, 1.9, .72, 'fremst', LZ.text('FREMST', '#2a3558', '#f0f2f4', 800, .6)); D.znak(-3.8, 7.18, p.y + 3.32, 3.3, 1.14, 'pumpax', pumpaX, 0, { cut: 1 }); D.znak(-7.36, 4.8, p.y + 3.32, 3.3, 1.14, 'pumpax', pumpaX, -90, { cut: 1 });
    // polepy výkladov: VIAC AKO PALIVO
    ['VIAC', 'AKO', 'PALIVO'].forEach((t, i) => D.znak(-1.46 - i * 1.32, 6.6, p.y + 1.45, 1.12, 2.05, 'expol' + i, (g, w, h) => { g.fillStyle = '#dfe5ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#50606c'; g.fillRect(0, 0, w, h * .11); g.fillStyle = '#fff'; vpis(g, t, w / 2, h * .06, w * .7, h * .09); g.fillStyle = '#2a3558'; vpis(g, ['Quality', 'DIESEL', 'Palivo'][i], w / 2, h * .28, w * .7, h * .09, 800); if (i === 1) { g.fillStyle = '#1d4f9c'; g.fillRect(w * .3, h * .42, w * .4, h * .46); g.fillStyle = '#fff'; vpis(g, 'KARTA', w / 2, h * .55, w * .34, h * .07) } else { g.fillStyle = '#2f62b0'; g.fillRect(0, h * .66, w, h * .12); g.fillStyle = '#d9622c'; g.fillRect(0, h * .78, w, h * .04) } }, 0, { px: 256, em: .4 }));
    // modrý totem s cenou a otváracími hodinami, vedľa vyššia tabuľa na stĺpikoch
    const hod = (g, w, h) => { g.fillStyle = EM; g.fillRect(0, 0, w, h); [['PONDELOK - PIATOK', .06, .08], ['6:00 - 20:00', .2, .16], ['SOBOTA', .37, .08], ['8:00 - 12:00', .51, .16], ['NEDEĽA', .68, .08], ['ZATVORENÉ', .82, .13]].forEach(([t, y, k]) => { g.fillStyle = '#fff'; vpis(g, t, w / 2, h * y, w * .84, h * k, 800) }) };
    D.totem(.7, 12.7, { id: 'expr', w: 1.45, h: 5.1, a: 0, k: '#dfe3e5', dosky: [[.17, (g, w, h) => { g.fillStyle = EM; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; vpis(g, 'Pumpa', w / 2, h * .42, w * .7, h * .42, 700); g.fillStyle = ET; vpis(g, 'Express', w / 2, h * .76, w * .6, h * .26, 700) }], [.13, D.ceny([['Diesel', CD]], EM)], [.42, hod], [.1, LZ.text('XTREAM', EM, '#e8edf5')], [.18, (g, w, h) => { g.fillStyle = '#b3262e'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; vpis(g, 'Tankuj výhodne!', w / 2, h * .25, w * .84, h * .24); g.fillStyle = '#2f62b0'; g.fillRect(w * .1, h * .5, w * .8, h * .36) }]] });
    D.totem(-.1, 10.9, { id: 'expr2', w: 1.7, h: 2.6, d: .16, nohy: 3.3, a: 0, nk: '#e4e7e8', dosky: [[.24, LZ.text('ČERPACIA STANICA', '#c4242e', '#fff')], [.2, LZ.text('NAFTA €', '#23282b', '#fff')], [.16, LZ.text('Pumpa Express', '#eef0f1', EM, 700)], [.4, LZ.text('Pumpa', EM, '#fff', 700)]] });
    D.lampa(-2.6, 12.9, 8, 180);
  });

  // ===== TANKER (Kamenná) ===== u = juh, n = východ; autá prechádzajú popod striešku naprieč
  const TZ = '#f0c01a', TC = '#cf2a22', tpis = (D, u, n, y, a, h = .72) => D.pis(u, n, y, h, 'TANKER', TC, a, { it: 1 });
  stanica('tanker', {
    la: 49.20443, lo: 18.72902, az: 93.4, r: 20, meno: 'Tanker', tank: [[-3.7, 0], [5.4, 0]], cisto: [[0, 0, 19], [4, -22, 12], [-18, 6, 6]], zrus: [[49.20443, 18.72902], [49.20434, 18.72837]],
    plocha: [[[[-15.2, -13.2], [-15.2, 20.6], [17, 21], [17, -30.6], [-7.4, -31.2], [-7.6, -15.6]], AS], [[[-18.3, -12.6], [-18, 7.6], [-15.4, 8.6], [-15.4, -13]], '#96948e']]
  }, (K, D) => {
    const s = D.strieska(-14.5, 15.1, -5.4, 5.8, { y: 5.3, pas: [[.3, TZ], [.13, TC, .02], [.72, TZ]], sp: '#c9cdce', hr: '#8d8c86', stlpy: [-8.4, .9, 9.8].flatMap(u => [[u, -2.7], [u, 3.1]]), sk: '#d9dcdb', sr: .2, ob: 1, svetla: 4.6 });
    for (const u of [-8.4, .9, 9.8]) D.kv(u - .12, u + .12, -5.2, 5.6, s.y - .42, s.y - .05, '#c2c6c7'); for (const n of [-2.7, 3.1]) D.kv(-14.3, 14.9, n - .1, n + .1, s.y - .36, s.y - .05, '#c2c6c7');
    // nápisy na rohoch, pod nimi žltý podklad preruší červenú linku
    for (const [u, n, a] of [[-14.5, -3, -90], [-11.6, -5.4, 180], [-11.6, 5.8, 0], [15.1, -3, 90], [12.2, -5.4, 180], [12.2, 5.8, 0]]) { const e = a === 0 ? [0, .05] : a === 180 ? [0, -.05] : [Math.sign(a) * .05, 0]; D.kv(...(a % 180 ? [u - .05, u + .05, n - 2, n + 2] : [u - 2, u + 2, n - .05, n + .05]), s.y + .02, s.h - .02, TZ); tpis(D, u + e[0], n + e[1], s.y + .6, a) }
    for (const u of [-8.4, .9, 9.8]) {
      D.ostrov(u, .2, 1.3, 8.4, '#b4b1a9', 0); D.stojan(u, .9, { a: 90, w: 2.1, d: .74, h: 1.9, k: [TC, '#e2392c', '#d9dcdb'], had: ['#1d7a3a', '#16181a', '#1c4f9c', '#c9252c', '#16181a'], t: 'TANKER', tk: TC }); const y = D.zem(u, -1) + .15;
      D.kv(u - .36, u + .36, -.98, -.2, y, y + 2.15, '#dfe1e0'); D.kv(u - .37, u + .37, -.99, -.19, y + 1.95, y + 2.2, TC); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) D.kv(...(e < 0 ? [u - .42, u - .36] : [u + .36, u + .42]), -.88 + i * .24, -.8 + i * .24, y + .35, y + 1.9, '#1b1d1f', 'vn');
      D.kv(u - .17, u + .17, -1.95, -1.6, y, y + 1.75, TZ); D.kv(u - .18, u + .18, -1.96, -1.59, y + .55, y + .95, TC); D.kos(u, 2.3, '#4a4f52'); for (const n of [-3.6, 4]) { const q = D.W(u, n); K.rot(q[0], q[1], y - .05, [[.09, 0], [.09, .95]], TZ, 10) }
    }
    // LPG na južnom ostrovčeku
    { const y = D.zem(9.8, -3.3); D.znak(9.8, -2.92, y + 2.9, .8, .5, 'lpg4', LZ.text('LPG', '#1d7a3a', '#fff'), 180) }
    // tmavé displeje s červenými číslami na žltom podklade
    const tceny = (g, w, h) => { g.fillStyle = '#f0c01a'; g.fillRect(0, 0, w, h); [['95', C95], ['DIESEL', CD], ['PREMIUM', CP], ['LPG', CL]].forEach(([a, c], i) => { const q = h / 4, y = i * q; g.fillStyle = '#23282b'; vpis(g, a, w * .19, y + q * .54, w * .3, q * .36, 800); g.fillRect(w * .37, y + q * .12, w * .57, q * .76); g.fillStyle = '#ff5a3c'; vpis(g, c, w * .655, y + q * .55, w * .5, q * .6, 800) }) };
    // totem: žltý hranol s červeným pruhom na bočnej hrane
    { const u = -18.4, n = 9.4, y = D.zem(u, n); D.totem(u, n, { id: 'tank4', w: 1.6, h: 7.1, d: .8, a: 0, k: TZ, dosky: [[.14, LZ.text('TANKER', TZ, TC, 900, .6)], [.36, tceny], [.12, '#f0c01a'], [.14, LZ.text('NON STOP', '#f6d64a', '#1c4f9c')], [.12, LZ.text('KAVIAREŇ', TZ, '#23282b')], [.12, TZ]] }); if (SV.near(...D.W(u, n)).d >= .3) for (const e of [-1, 1]) D.kv(u + e * .82 - .02, u + e * .82 + .02, n - .12, n + .12, y + .4, y + 6.8, TC) }
    // žltá prevádzková budova s kaviarňou: nižšia časť k stanici, vyššia vzadu
    const okn = (a, b, r, y0, y1) => { const L = []; for (let x = a + r / 2; x < b - .5; x += r) L.push(['okno', x - .6, x + .6, y0, y1, 2, 1, '#eceeed']); return L };
    const V = D.predajna(3.5, 20.3, -46, -30.9, { h: 5.9, k: TZ, l: 'om', atika: .35, sokel: '#8f8d86', hr: '#8b8f92', ram: '#e4e6e5', otvory: [['okno', 5, 8.6, .5, 2.6, 3], ['posuv', 9.4, 11.6, .03, 2.6, 2], ['okno', 12.4, 18.6, .5, 2.6, 5], ...okn(4, 20, 3.2, 3.7, 4.9)], ine: { minus: [...okn(-45.5, -31.4, 3.4, 1.1, 2.4), ...okn(-45.5, -31.4, 3.4, 3.7, 4.9)], plus: okn(-45.5, -31.4, 3.4, 3.7, 4.9) } });
    const B2 = D.predajna(3.5, 20.3, -62.4, -46, { h: 6.9, k: TZ, l: 'om', atika: .35, sokel: '#8f8d86', hr: '#8b8f92', ram: '#e4e6e5', ine: { minus: [...okn(-62, -46.4, 3.4, 1.1, 2.4), ...okn(-62, -46.4, 3.4, 3.7, 4.9)], zad: okn(4, 20, 3.2, 3.7, 4.9) } });
    for (const [o, a, b] of [[V, -46, -30.9], [B2, -62.4, -46]]) D.kv(3.42, 20.38, a - .04, b + .08, o.h - .42, o.h + .04, TC); D.kv(8.8, 12.2, -30.9, -29.4, V.y + 2.75, V.y + 3.05, TC); tpis(D, 15.6, -30.8, V.y + 3.15, 0, .6); D.pis(6.6, -30.86, V.y + 3.1, .42, 'KAVIAREŇ', TC);
    D.lampa(-16.9, -9.5, 8, 180); D.lampa(-16.9, 17.5, 8, 180); D.obrubnik([[-15.3, -13], [-15.3, 9]]);
  });

  // ===== KINEKUS (Kamenná, areál) ===== u = západ, n = juh
  const KZ = '#e9dc22', KM = '#16357c', stoj = (g, x, y, m) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, m, 0, 7); g.fill(); g.lineWidth = m * .1; g.strokeStyle = KM; g.stroke(); g.fillStyle = KM; g.fillRect(x - m * .42, y - m * .52, m * .55, m); g.fillRect(x - m * .52, y + m * .48, m * .75, m * .12); g.fillStyle = '#fff'; g.fillRect(x - m * .32, y - m * .4, m * .35, m * .3); g.lineWidth = m * .11; g.beginPath(); g.moveTo(x + m * .13, y); g.lineTo(x + m * .34, y + m * .05); g.lineTo(x + m * .34, y + m * .42); g.lineTo(x + m * .52, y + m * .38); g.lineTo(x + m * .5, y - m * .15); g.lineTo(x + m * .3, y - m * .4); g.stroke() };
  const kpas = (g, w, h) => { g.fillStyle = KZ; g.fillRect(0, 0, w, h); g.fillStyle = '#23282b'; vpis(g, 'ČERPACIA STANICA', w * .335, h * .55, w * .39, h * .6, 700); g.fillStyle = '#1b4fa8'; vpis(g, 'KiNEKUS', w * .68, h * .55, w * .26, h * .7); stoj(g, w * .9, h * .5, h * .38); stoj(g, w * .07, h * .5, h * .3) };
  stanica('kinekus', {
    la: 49.20496, lo: 18.72921, az: 185, r: 11, meno: 'Kinekus', tank: [[0, 2.4]], cisto: [[0, 0, 12], [3, 11, 8], [6, -14, 15]], zrus: [[49.20496, 18.72921], [49.205, 18.72928], [49.205, 18.72915], [49.20511, 18.72913]],
    plocha: [[[[17.8, -3.2], [16.8, 6.2], [-3, 18], [-5.8, 23.2], [-13, 23.2], [-16.5, 10], [-13.6, -4], [-10.2, -6.4], [-10.2, -2.4], [-5.2, -2.4], [-5.2, 5], [7.6, 5], [7.6, -2.9]], AS], [[[-5.2, -2.4], [-5.2, 5], [7.6, 5], [7.6, -2.4]], '#a09c94', 'dl']]
  }, (K, D) => {
    const s = D.strieska(-4.45, 4.55, -4.35, 4.65, { y: 4.7, pas: [[.95, KZ], [.05, '#c9ccca', .03]], sp: '#9da3a4', hr: '#8b9092', stlpy: [[3.1, -.5], [-3.1, -.5]], sk: '#d3d6d5', sr: .14, svetla: 4.4 });
    for (const n of [-2.4, 0, 2.6]) D.kv(-4.3, 4.4, n - .07, n + .07, s.y - .26, s.y - .05, '#7f8688'); for (const u of [-3.1, 3.1]) D.kv(u - .09, u + .09, -4.2, 4.5, s.y - .34, s.y - .05, '#7f8688');
    for (const [u, n, a] of [[.05, 4.65, 0], [.05, -4.35, 180], [4.55, .15, 90], [-4.45, .15, -90]]) D.znak(u, n, s.y + .475, 8.96, .93, 'kinpas', kpas, a, { px: 1024 });
    // jeden dlhý ostrovček: stojan, stĺp, biela nádrž AdBlue, stojan, stĺp, žltý kôš
    D.ostrov(.1, -.5, 8.8, 1, '#c8b448', 0); const y = D.zem(0, -.5) + .15; for (const u of [4, -2.1]) D.stojan(u, -.5, { w: .95, d: .6, h: 2.1, k: ['#eceeed', '#3a4146', '#e4e6e5'], had: ['#1d7a3a', '#16181a'] });
    D.kv(-.95, 1.15, -.98, -.02, y, y + 2.5, '#eceeec'); for (const [n, a] of [[-.02, 0], [-.98, 180]]) D.znak(.1, n, y + 1.25, 2, 2.4, 'kadb', (g, w, h) => { g.fillStyle = '#eceeec'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a9a3c'; g.beginPath(); g.ellipse(w * .5, h * .1, w * .2, h * .05, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; vpis(g, 'GreenChem', w / 2, h * .105, w * .34, h * .05, 700); g.fillStyle = '#23282b'; vpis(g, 'AdBlue', w * .5, h * .42, w * .6, h * .12); g.fillRect(w * .06, h * .3, w * .12, h * .5); for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) g.fillRect(w * i / 12, h * (.86 + j * .04), w / 12, h * .04) }, a, { px: 256, em: .4 });
    D.tuhy(-.95, 1.15, -.98, -.02); { const Y = D.zem(-4.1, .3); D.kv(-4.35, -3.85, -.75, -.25, Y, Y + 1, '#f0c81a') }
    // modrá búdka obsluhy so žltým pásom a cenovkou
    const p = D.predajna(1.5, 7.6, -4.8, -2.4, { h: 2.55, k: '#1d4690', l: 'fa', atika: 0, sokel: '#173a78', hr: '#7f8688', ram: '#eceeed', otvory: [['okno', 5.9, 7, 1, 2.1, 1], ['okno', 3.4, 4.4, 1, 2.1, 1], ['okno', 2.1, 3.1, 1, 2.1, 1]], ine: { plus: [['dvere', -4.4, -3.4, .05, 2.1, 1]] } }); D.kv(1.35, 7.75, -4.9, -2.1, p.y + 2.5, p.y + 2.92, '#edc21c'); D.pis(4.55, -2.1, p.y + 2.71, .27, 'NAKUPUJTE V KINEKUSE A TANKUJTE ZADARMO', KM);
    D.znak(5.15, -2.4, p.y + 1.45, 1, 1.5, 'kceny', (g, w, h) => { g.fillStyle = '#edc21c'; g.fillRect(0, 0, w, h * .38); g.fillStyle = '#c4242e'; vpis(g, 'TANKUJTE', w / 2, h * .12, w * .8, h * .1); vpis(g, 'ZADARMO', w / 2, h * .26, w * .8, h * .1); g.translate(0, h * .38); D.ceny([['Diesel', CD], ['95', C95], ['Premium', CP], ['AdBlue', '0,650']], '#1d4690', '#fff', '#fff')(g, w, h * .62) }, 0, { px: 256 });
    for (let i = 0; i < 10; i++) D.kv(7.4, 7.66, -2.42, -2.36, p.y + i * .25, p.y + i * .25 + .25, i % 2 ? '#23282b' : '#edc21c');
    // sklad z tvárnic s reklamnými plachtami
    const kvd = '#a39d90', q = D.predajna(-9.6, .5, -6.4, -2.5, { h: 2.75, k: kvd, l: 'te', atika: 0, sokel: '', hr: '#7f8688' }); D.znak(-6.9, -2.5, q.y + 1.65, 5, 1.7, 'kplach', (g, w, h) => { g.fillStyle = '#eef0ee'; g.fillRect(0, 0, w, h); g.fillStyle = KZ; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * .32, 0); g.lineTo(w * .24, h); g.lineTo(0, h); g.fill(); stoj(g, w * .13, h * .34, h * .22); g.fillStyle = '#1b4fa8'; vpis(g, 'KiNEKUS', w * .13, h * .78, w * .22, h * .22); vpis(g, 'NATANKUJTE U NÁS', w * .63, h * .36, w * .62, h * .3); g.fillStyle = '#4a4f52'; vpis(g, 'kvalitné palivo za dobrú cenu', w * .63, h * .7, w * .56, h * .15, 600) }, 0, { em: .3 });
    D.kv(-3.2, 1.4, -3.1, -3, q.y + 2.8, q.y + 4.05, '#6f7577'); D.znak(-.9, -3, q.y + 3.42, 4.5, 1.2, 'kkval', (g, w, h) => { g.fillStyle = '#8d7f56'; g.fillRect(0, 0, w, h); g.fillStyle = KZ; g.fillRect(w * .72, 0, w * .28, h); g.fillStyle = '#5a9a3a'; g.fillRect(0, h * .74, w * .72, h * .26); g.fillStyle = '#fff'; vpis(g, 'Tankujte KVALITU', w * .36, h * .4, w * .62, h * .36); stoj(g, w * .86, h * .5, h * .34) }, 0, { em: .3 });
    // oblúková plechová hala za stanicou na múriku z tvárnic
    { const G = K.fr(...D.W(7.27, -15.75), 171.3, 0), g = D.zem(7.3, -14), L = 15.2, S = 9.55, Y = g + 2.7, N = 16, R = 5.2, PP = STAV.P, B = i => { const t = i / N * Math.PI; return [Y + Math.sin(t) * R, Math.cos(t) * S] }; K.kv('te', G, -L, L, g - .6, Y, -S, S, kvd, 2);
      for (let i = 0; i < N; i++) { const [a, m] = B(i), [b, o] = B(i + 1), v = [G.nx * (m + o), .4 * S, G.nz * (m + o)]; K.sikma('pl', PP(G, -L - .2, a, m), PP(G, L + .2, a, m), PP(G, L + .2, b, o), PP(G, -L - .2, b, o), v, '#c3c8ca'); for (const e of [-1, 1]) K.siktri('pl', PP(G, e * L, a, m), PP(G, e * L, b, o), PP(G, e * L, Y, 0), [G.ux * e, 0, G.uz * e], '#aab0b2') }
      for (const e of [-1, 1]) { const Q = K.fr(...K.bod(G, e * L, 0), 171.3 + e * 90, 0); K.kv('fa', Q, -2.2, 2.2, g, g + 4, 0, .06, '#7f8b92') } K.tuhyF(G, -L, L, -S, S) }
    // tmavá tabuľa so šípkou pri plote na Kamennej
    D.totem(12.6, 24.2, { id: 'kintab', w: 2.3, h: 3.6, d: .2, a: 90, nohy: 1.6, k: '#3c4a48', dosky: [[.42, (g, w, h) => { g.fillStyle = '#3c4a48'; g.fillRect(0, 0, w, h); g.fillStyle = '#eef0ee'; vpis(g, 'ČERPACIA', w / 2, h * .22, w * .8, h * .26); vpis(g, 'STANICA', w / 2, h * .52, w * .8, h * .26); vpis(g, 'KiNEKUS', w / 2, h * .82, w * .8, h * .26) }], [.4, (g, w, h) => { g.fillStyle = '#3c4a48'; g.fillRect(0, 0, w, h); stoj(g, w / 2, h / 2, h * .44) }], [.18, (g, w, h) => { g.fillStyle = '#eef0ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#3c4a48'; g.fillRect(w * .15, h * .42, w * .5, h * .16); g.beginPath(); g.moveTo(w * .62, h * .16); g.lineTo(w * .88, h * .5); g.lineTo(w * .62, h * .84); g.fill() }]] });
  });
})();
