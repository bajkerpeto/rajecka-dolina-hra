// Zvuk motora. Autá v tabuľke NAHR hrajú slučky zo skutočnej nahrávky (zvuk/<id>.mp3 + .json, pripraví ich nastroje/zvuk_auta.py).
// Ostatným sa nič nesťahuje: z poradia zapaľovania, rezonancie výfuku a šumu sa vypočítajú krátke slučky
// v niekoľkých otáčkach (pod plynom a bez plynu) a počas jazdy sa medzi nimi plynule mieša, takže výška tónu sa mení len málo.
// Nové auto = jeden riadok v tabuľke AUTO. Auto, ktoré v nej nie je, dostane obyčajný tichý motor.
const ZVUK = (() => {
  const SR = 32000, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  // Druhy motorov. b = poradie vetiev výfuku pri zapaľovaní (jeden cyklus = 2 otáčky), t = doznievanie výstrelu [s], sum = podiel šumu,
  // rv = rezonancie výfuku [Hz, ostrosť, sila], pr = skreslenie pod plynom, ner = nerovnosť valcov, kl = klepanie nafty
  const DRUH = {
    r4: { b: [0, 0, 0, 0], t: .0014, sum: .16, pr: 1.3, ner: .1, rv: [[95, 1.6, .8], [210, 2, .9], [430, 2.4, .8], [900, 2, .45], [1900, 1.6, .16]] },
    r4s: { b: [0, 0, 0, 0], t: .0012, sum: .18, pr: 2.2, ner: .13, rv: [[105, 1.8, 1], [235, 2.4, 1], [520, 2.6, .95], [1150, 2.2, .55], [2300, 1.6, .24]] },
    nafta: { b: [0, 0, 0, 0], t: .0028, sum: .3, pr: 1.5, ner: .16, kl: .55, rv: [[80, 1.6, 1], [170, 2, .9], [360, 2, .45], [1500, 1.6, .1]] },
    v6: { b: [0, 1, 0, 1, 0, 1], t: .0011, sum: .13, pr: 1.8, ner: .08, rv: [[120, 1.8, .8], [280, 2.6, 1], [640, 3, .9], [1400, 2.4, .48], [2800, 1.8, .16]] },
    // radový šesťvalec s dvoma turbami: hladký, kovový, výrazná tretia harmonická
    r6t: { b: [0, 0, 0, 1, 1, 1], t: .001, sum: .16, pr: 3.4, ner: .07, rv: [[130, 1.8, .8], [330, 3.2, 1.05], [820, 3.4, .9], [1750, 2.8, .52], [3300, 2, .2]] },
    // plochý šesťvalec: vetvy sa striedajú a každá má iný výfuk, preto drsný „bzukot“ a silná stredná poloha
    b6t: { b: [0, 1, 0, 1, 0, 1], t: .0011, sum: .2, pr: 3.2, ner: .17, rozd: .5, rv: [[150, 2.2, .9], [410, 3.6, 1.2], [690, 3.4, .95], [1300, 2.6, .5], [2700, 2, .24]] },
    // V6 s dvoma turbami: hlbší a hrubší, veľa nasávania
    v6t: { b: [0, 1, 0, 1, 0, 1], t: .0014, sum: .28, pr: 3.8, ner: .13, rozd: .28, rv: [[88, 1.8, 1.2], [215, 2.6, 1.15], [500, 2.8, .8], [1050, 2.2, .46], [2100, 1.6, .24]] },
    // V8 s krížovým kľukovým hriadeľom: nerovnomerné vetvy dávajú bublanie
    v8: { b: [1, 0, 1, 0, 0, 1, 0, 1], t: .0014, sum: .17, pr: 3.6, ner: .16, rozd: .62, rv: [[72, 1.8, 1.3], [155, 2.6, 1.3], [340, 2.8, 1.2], [760, 2.4, .85], [1700, 1.8, .45], [3200, 1.6, .16]] },
    // V8 s plochým kľukovým hriadeľom: vetvy sa pravidelne striedajú, vysoký jačiaci tón
    v8p: { b: [0, 1, 0, 1, 0, 1, 0, 1], t: .0009, sum: .17, pr: 4, ner: .1, rozd: .34, rv: [[140, 2, .9], [360, 3, 1.1], [870, 3.4, 1.05], [1900, 2.8, .6], [3600, 2, .26]] },
  };
  // d = druh, v = voľnobeh [ot./min], h = hlasitosť, tu = pískanie turba, pf = odfuk pri pustení plynu, pr = praskanie do výfuku
  const AUTO = {
    p911: { d: 'b6t', v: 850, h: 1, tu: .5, pf: .5, pr: 1 },
    gtr: { d: 'v6t', v: 800, h: 1, tu: 1, pf: 1, pr: .8 },
    rs6: { d: 'v8', v: 700, h: 1, tu: .35, pf: .3, pr: 1 },
    m3: { d: 'r6t', v: 780, h: 1.2, tu: .45, pf: .4, pr: .9 },
    gti: { d: 'r4s', v: 820, h: .66, tu: .4, pf: .5, pr: .35 },
    octRS: { d: 'r4s', v: 800, h: .62, tu: .35, pf: .35, pr: .25 },
    lexus: { d: 'v6', v: 720, h: .6, tu: 0, pf: 0, pr: 0 },
    lc120: { d: 'nafta', v: 750, h: .52, tu: .4, pf: 0, pr: 0 },
    yaris: { d: 'r4', v: 780, h: .38, tu: 0, pf: 0, pr: 0 },
    bus: { d: 'nafta', v: 600, h: .7, tu: .5, pf: 0, pr: 0 },
    truck: { d: 'nafta', v: 580, h: .72, tu: .6, pf: 0, pr: 0 },
    ...Object.fromEntries(['oct2', 'a4', 'duc', 't6', 'berl'].map(k => [k, { d: 'nafta', v: 780, h: .46, tu: .3, pf: 0, pr: 0 }])),
  }, OBYC = { d: 'r4', v: 760, h: .42, tu: .12, pf: 0, pr: 0 }; // sportage, policia, tajna a každé ďalšie
  const nahoda = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };

  // pásmový filter cez slučku; prvý prechod ustáli stav, takže koniec presne nadväzuje na začiatok
  function pasmo(x, y, f, q, g) {
    const w = 6.283185 * f / SR, a = Math.sin(w) / (2 * q), k = 1 / (1 + a), b0 = a * k, a1 = -2 * Math.cos(w) * k, a2 = (1 - a) * k, n = x.length; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let p = 0; p < 2; p++) for (let i = p ? 0 : Math.max(0, n - 9000); i < n; i++) { const v = b0 * (x[i] - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; if (p) y[i] += v * g }
  }
  // jedna slučka: celý počet cyklov motora pri otáčkach ot
  function slucka(D, ot, plyn, seed) {
    const r = nahoda(seed), n = D.b.length, K = Math.max(6, Math.round((plyn ? 1.7 : 2.1) * ot / 120)), N = Math.round(K * 120 / ot * SR), V = [new Float32Array(N), new Float32Array(N)], y = new Float32Array(N);
    const sila = D.b.map(() => 1 + (r() - .5) * 2 * D.ner), t1 = D.t * SR * (plyn ? 1 : 1.7), dl = Math.min(N, t1 * 7 | 0), sm = D.sum * (plyn ? 1 : .45), kl = D.kl ? new Float32Array(N) : null;
    for (let c = 0; c < K; c++) for (let j = 0; j < n; j++) {
      const p = (c + j / n + (r() - .5) * (plyn ? .002 : .008)) / K * N, A = sila[j] * (1 + (r() - .5) * (plyn ? .07 : .3)), o = V[D.b[j]], i0 = Math.ceil(p); let s = 0;
      for (let i = 0; i < dl; i++) { const t = (i0 - p + i) / t1, e = t * Math.exp(1 - t); s += ((r() * 2 - 1) - s) * .55; o[(i0 + i + N) % N] += A * e * (1 - .32 * t + s * sm * 2.2) }
      if (kl) { const q = 60 + r() * 25, a = D.kl * (.6 + r() * .8); for (let i = 0; i < 420; i++) kl[(i0 + i + N) % N] += a * (r() * 2 - 1) * Math.exp(-i / q) }
    }
    // každá vetva výfuku má trochu inú dĺžku, preto aj iné rezonancie
    for (let b = 0; b < 2; b++) { const o = V[b]; if (b && !D.b.includes(1)) break; let m = 0; for (let i = 0; i < N; i++) m += o[i]; m /= N; for (let i = 0; i < N; i++) o[i] -= m; const k = b ? 1 + (D.rozd || .1) * .22 : 1, g = b ? 1 - (D.rozd || 0) * .35 : 1; for (const [f, q, s] of D.rv) pasmo(o, y, f * k, q, s * g * (plyn || f < 600 ? 1 : .45)); pasmo(o, y, 60, .5, .35 * g) }
    if (kl) { pasmo(kl, y, 2100, 1.4, 1); pasmo(kl, y, 3600, 1.8, .5) }
    let e = 0; for (let i = 0; i < N; i++) e += y[i] * y[i]; const z = 1 / Math.sqrt(e / N + 1e-12), d = plyn ? D.pr : 1 + (D.pr - 1) * .25; let m = 0, h = 0;
    for (let i = 0; i < N; i++) { const v = y[i] * z * .5 * d + .12 * d * .2; y[i] = v / (1 + Math.abs(v)); m += y[i] } m /= N; e = 0; for (let i = 0; i < N; i++) { y[i] -= m; e += y[i] * y[i]; h = Math.max(h, Math.abs(y[i])) }
    const g = Math.min(.2 / Math.sqrt(e / N), .9 / h); for (let i = 0; i < N; i++) y[i] *= g; return { y, ot: K * 120 * SR / N };
  }
  // krátke zvuky: výstrel do výfuku, odfuk turba, štartér
  function vystrel(seed) { const r = nahoda(seed), N = SR * .16 | 0, x = new Float32Array(N), y = new Float32Array(N); for (let i = 0; i < N; i++) x[i] = (r() * 2 - 1) * Math.exp(-i / SR / .016) * Math.min(1, i / 14); pasmo2(x, y, 190 + r() * 90, 1.4, 1.5); pasmo2(x, y, 700 + r() * 500, 1.1, 1); pasmo2(x, y, 2300, .8, .5); return norm(y, .85) }
  function odfuk() { const r = nahoda(5), N = SR * .5 | 0, x = new Float32Array(N), y = new Float32Array(N); for (let i = 0; i < N; i++) { const t = i / SR; x[i] = (r() * 2 - 1) * Math.min(1, t / .02) * Math.exp(-t / .12) } pasmo2(x, y, 2600, .9, 1); pasmo2(x, y, 4800, 1.2, .5); return norm(y, .6) }
  const ZR = .9; // hlasitosť nahrávok
  const CH = .78; // ako dlho točí štartér [s]
  function starter(D) {
    const r = nahoda(9), N = SR * (CH + .12) | 0, x = new Float32Array(N), y = new Float32Array(N); let f = 0, w = 0; for (let i = 0; i < N; i++) { const t = i / SR, k = Math.abs(Math.sin(Math.PI * t * (D.b.length * 1.5 + 2))), a = Math.min(1, t / .02) * Math.min(1, (N - i) / SR / .12); w += (190 - 45 * k) / SR; f += (1180 - 260 * k) / SR; x[i] = a * ((w % 1 * 2 - 1) * .5 + Math.sin(f * 6.283) * .16 + (r() * 2 - 1) * (.18 + .3 * k)) * (.6 + .4 * k) + (t < .03 ? (r() * 2 - 1) * Math.exp(-t / .006) : 0) }
    pasmo2(x, y, 240, 1, 1); pasmo2(x, y, 620, 1.2, .8); pasmo2(x, y, 1500, 1, .45); return norm(y, .7);
  }
  function pasmo2(x, y, f, q, g) { const w = 6.283185 * f / SR, a = Math.sin(w) / (2 * q), k = 1 / (1 + a); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = k * (a * (x[i] - x2) + 2 * Math.cos(w) * y1 - (1 - a) * y2); x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] += v * g } }
  function norm(y, v) { let m = 1e-9; for (const q of y) m = Math.max(m, Math.abs(q)); for (let i = 0; i < y.length; i++) y[i] *= v / m; return y }

  // skutočné nahrávky: v = otáčky voľnobehu [ot./min]; keď sa súbor nenačíta, auto dostane vypočítaný zvuk
  const NAHR = { rs6: { v: 955, h: 1, tu: 0, pf: 0, pr: 0 } }, zle = {};
  async function nacitaj(S) {
    const u = 'zvuk/' + S.id, OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, [J, m] = await Promise.all([fetch(u + '.json').then(r => r.json()), fetch(u + '.mp3').then(r => { if (!r.ok) throw r.status; return r.arrayBuffer() })]);
    const y = (await new Promise((a, b) => new OC(1, 1, 44100).decodeAudioData(m, a, b))).getChannelData(0); let z = 0; for (let i = 0; i < 13000; i++) if (Math.abs(y[i]) > Math.abs(y[z])) z = i; z -= J.zn; // značka na začiatku ukáže, o koľko dekodér zvuk posunul
    const kus = ([a, n]) => y.slice(a + z, a + z + n); S.pas = [J.bez, J.plyn].map(L => L.map(q => ({ y: kus(q), ot: q[2] }))); S.st = kus(J.st); S.chyt = J.st[2]; S.hotovo = true;
  }

  // slučky vybraného auta; počítajú sa po kúskoch, aby sa obraz nezasekol
  let sada = null, spolu = null;
  function vyber(id, red, hned) {
    if (sada?.id === id) return sada; if (NAHR[id] && !zle[id]) { const S = sada = { id, A: NAHR[id], red, real: true, hotovo: false }; nacitaj(S).catch(() => { zle[id] = 1; if (sada === S) { sada = null; vyber(id, red) } }); return S } const A = AUTO[id] || OBYC, D = DRUH[A.d], S = sada = { id, A, D, red, pas: [], hotovo: false }, n = 6, uloh = [];
    for (let i = 0; i < n; i++) for (const p of [1, 0]) uloh.push(() => { (S.pas[i] ||= [])[p] = slucka(D, A.v * (red / A.v) ** (i / (n - 1)), p, 100 + i * 7 + p) });
    uloh.push(() => { S.st = starter(D); spolu ||= { v: [1, 2, 3, 4].map(vystrel), o: odfuk() }; S.hotovo = true });
    const krok = () => { if (sada !== S) return; uloh.shift()(); if (uloh.length) setTimeout(krok, 12) }; if (hned) while (uloh.length) uloh.shift()(); else setTimeout(krok, 60); return S;
  }

  // prehrávanie v danom zvukovom kontexte
  function motor(c, ciel) {
    const gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g }, buf = (y, sr = SR) => { const b = c.createBuffer(1, y.length, sr); b.getChannelData(0).set(y); return b };
    const flt = (t, f, q, to) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.connect(to); return b };
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 6; lim.attack.value = .004; lim.release.value = .12; lim.connect(ciel);
    const kab = flt('lowpass', 9000, .5, lim), hl = gain(0, kab), extra = gain(1, kab); // kab = tlmenie v kabíne
    const tw = c.createOscillator(), tg = gain(0, extra); tw.type = 'sine'; tw.frequency.value = 3000; tw.connect(tg); tw.start();
    let S = null, st = null, hraj = [], cas = -9, thrB = 0, xB = 0, shB = 0, on = false, xs = 0, bufV, bufO;
    const nast = (p, v, k) => { if (Math.abs((p.cc ?? 1e9) - v) > 1e-4 * (1 + Math.abs(v))) { p.cc = v; p.setTargetAtTime(v, c.currentTime, k) } };
    function nasad(s) {
      for (const h of hraj) { h.g.gain.setTargetAtTime(0, c.currentTime, .02); h.s.stop(c.currentTime + .15) } S = s; hraj = []; kab.disconnect(); kab.connect(s.real ? ciel : lim); st?.stop(); st = null;
      // nahrávky začnú naraz a v rovnakej fáze zapaľovania, takže sa pri prelínaní navzájom nerušia
      if (s.real) { const t = c.currentTime + .05; s.pas.forEach((P, p) => P.forEach((L, i) => { const q = c.createBufferSource(), g = gain(0, hl); q.buffer = buf(L.y, 44100); q.loop = true; q.playbackRate.value = s.A.v / L.ot; q.connect(g); q.start(t); hraj.push({ s: q, g, ot: L.ot, i, p }) })); return }
      s.pas.forEach((P, i) => P.forEach((L, p) => { const q = c.createBufferSource(), g = gain(0, hl); q.buffer = buf(L.y); q.loop = true; q.connect(g); q.start(0, (i * .37 + p * .21) % 1); hraj.push({ s: q, g, ot: L.ot, i, p }) })); bufV ||= spolu.v.map(q => buf(q)); bufO ||= buf(spolu.o);
    }
    const raz = (b, t, v, r = 1) => { const q = c.createBufferSource(), g = gain(v, extra); q.buffer = b; q.playbackRate.value = r; q.connect(g); q.start(t); };
    // skutočná nahrávka: plynulé prelínanie susedných slučiek, výška tónu sa len jemne dolaďuje
    const zmes = (d, r) => { const u = d * 1.5708, k = 1 / Math.sqrt(1 + r * Math.sin(2 * u)); return [Math.cos(u) * k, Math.sin(u) * k] };
    function skutocny(o, t) {
      const ticho = () => { st?.stop(); st = null };
      if (!o.on) { nast(hl.gain, 0, .04); if (on && st) { ticho(); cas = -1 } on = false; return } on = true;
      if (cas === -1) { ticho(); cas = t; const q = c.createBufferSource(), g = gain(.3 * ZR * (o.view ? .7 : 1), kab); q.buffer = S.stB ||= buf(S.st, 44100); q.connect(g); q.start(t); st = { g, stop() { g.gain.setTargetAtTime(0, c.currentTime, .09); q.stop(c.currentTime + .7) } } }
      const x = cl((o.x - .15) / .85), ot = S.A.v + (S.red - S.A.v) * x, zp = cl(o.sh ? .1 : o.thr * 1.15), e = t - cas; if (st && (e > S.st.length / 44100 - .75 || e > S.chyt && (zp > .1 || x > .06))) ticho();
      const vp = zmes(zp, .5); for (let p = 0; p < 2; p++) { const L = S.pas[p]; let i = 0; while (i < L.length - 2 && ot > L[i + 1].ot) i++; const w = zmes(cl(Math.log(ot / L[i].ot) / Math.log(L[i + 1].ot / L[i].ot)), .5); for (const h of hraj) if (h.p === p) nast(h.g.gain, (h.i === i ? w[0] : h.i === i + 1 ? w[1] : 0) * vp[1 - p], .04) }
      for (const h of hraj) nast(h.s.playbackRate, ot / h.ot, .025);
      nast(hl.gain, st ? 0 : ZR * (.3 + .28 * x + (.3 + .24 * x) * zp) * (o.sh ? .6 : 1) * (o.view ? .7 : 1), e < S.st.length / 44100 + .5 ? .09 : .04); nast(kab.frequency, o.view ? 1500 + 1500 * zp + 800 * x : 18000, .06);
    }
    return {
      // nová jazda: štartér, chytenie, krátke vytočenie, voľnobeh
      start() { cas = -1 },
      // o: on = jazdí sa, x = otáčky (0.15 voľnobeh až 1 červené pole), thr = plyn, sh = radí sa, tb = tlak turba, view = 1 z auta, v = rýchlosť
      tick(o) {
        const t = c.currentTime; if (S !== sada) { if (!sada?.hotovo) { nast(hl.gain, 0, .03); nast(tg.gain, 0, .03); return } nasad(sada) } if (!S) return; if (S.real) { nast(tg.gain, 0, .03); skutocny(o, t); return } const A = S.A, n = S.pas.length;
        if (!o.on) { nast(hl.gain, 0, .04); nast(tg.gain, 0, .04); if (on) { on = false; if (cas > 0 && t < cas + CH) cas = -1 } return } on = true;
        if (cas === -1) { cas = t; raz(buf(S.st), t, .3 * (.6 + .4 * A.h)); thrB = 0 }
        const e = t - cas - CH, rozb = e < 0 ? 0 : e < .16 ? e / .16 : Math.exp(-(e - .16) / .32), kr = cl(rozb * (A.pr > .5 ? .4 : .24));
        const x = Math.max(cl((o.x - .15) / .85), kr), plyn = Math.max(o.sh ? .15 : o.thr, e > 0 && e < .2 ? .7 : 0); xs = x;
        // otáčky, medzi ktorými sa mieša; pri státí jemne kolíšu
        const ot = (A.v + (S.red - A.v) * x) * (1 + (x < .03 ? .008 * Math.sin(t * 5.1) + .005 * Math.sin(t * 8.7) : 0)), k = cl(Math.log(ot / A.v) / Math.log(S.red / A.v), 0, 1) * (n - 1);
        const zp = cl(plyn * 1.15), pz = Math.sin(zp * 1.5708), pv = Math.cos(zp * 1.5708);
        for (const h of hraj) { const d = Math.abs(k - h.i), w = d < 1 ? Math.cos(d * 1.5708) : 0; nast(h.g.gain, w * (h.p ? pz : pv), .035); if (w > 0 || h.g.gain.cc !== 0) nast(h.s.playbackRate, ot / h.ot, .025) }
        const sila = A.h * (.3 + .28 * x + (.34 + .3 * x) * zp) * (o.sh ? .5 : 1) * (e < 0 ? 0 : 1); nast(hl.gain, sila * (o.view ? .7 : 1) * 1.15, e < .2 ? .02 : o.sh ? .018 : .05);
        nast(kab.frequency, o.view ? 700 + 900 * zp * A.h + 500 * x : 3200 + 5200 * zp + 2500 * x, .06);
        const tb = cl(o.tb || 0) * x; nast(tw.frequency, 2600 + 5200 * tb, .08); nast(tg.gain, A.tu * .02 * tb * tb * (o.view ? .5 : 1), .06);
        // pustenie plynu vo vysokých otáčkach: odfuk a praskanie; pri radení pod plynom jeden výstrel
        if (thrB > .55 && o.thr < .15 && x > .45) { if (A.pf && (o.tb || 0) > .4) raz(bufO, t, A.pf * .16 * (o.view ? .6 : 1), .9 + Math.random() * .2); if (A.pr) { let q = t + .07; for (let i = 0, m = 2 + A.pr * 5 * x * (.6 + Math.random() * .6); i < m; i++) { raz(bufV[i * 3 % 4], q, A.pr * A.h * (.2 + Math.random() * .3) * Math.exp(-i * .16), .8 + Math.random() * .5); q += .05 + Math.random() * .13 } } thrB = 0 }
        if (o.sh && !shB && o.thr > .6 && x > .5 && A.pr > .5) raz(bufV[Math.random() * 4 | 0], t + .02, A.h * .3, .9 + Math.random() * .2);
        shB = o.sh; thrB = o.thr > thrB ? o.thr : thrB + (o.thr - thrB) * .12; xB = x;
      },
    };
  }
  // Píšťala Rajeckej Anče (jednotka 813): takmer čistý hvizd 848 Hz dlhý 1,1 s, zmeraný z jázd na trati Rajec – Žilina.
  // Tón po fúknutí krátko dobehne nahor, na konci klesne; 3. a 5. harmonická sú silnejšie než 2. a 4. (krytá píšťala), k tomu syčanie vzduchu.
  function pistala(c, kam, sila, t = 1.1) {
    const T = c.currentTime + .01, K = T + t, F = 848, g = c.createGain(); g.connect(kam);
    g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(sila * 1.06, T + .05); g.gain.linearRampToValueAtTime(sila, T + .16); g.gain.setValueAtTime(sila, K); g.gain.setTargetAtTime(0, K, .035);
    const vlna = c.createPeriodicWave(new Float32Array(6), new Float32Array([0, 1, .04, .13, .015, .04])), o = c.createOscillator(); o.setPeriodicWave(vlna);
    o.frequency.setValueAtTime(F * .955, T); o.frequency.exponentialRampToValueAtTime(F * 1.006, T + .07); o.frequency.linearRampToValueAtTime(F, T + .25); o.frequency.setValueAtTime(F, K); o.frequency.linearRampToValueAtTime(F * .97, K + .12);
    const b = c.createBuffer(1, Math.ceil(c.sampleRate * (t + .4)), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = b;
    // vzduch: úzky pás okolo tónu ho jemne rozochveje, široký hore syčí
    for (const [f, q, v] of [[F, 14, .32], [F * 3, 1.2, .05]]) { const p = c.createBiquadFilter(), h = c.createGain(); p.type = 'bandpass'; p.frequency.value = f; p.Q.value = q; h.gain.value = v; s.connect(p); p.connect(h); h.connect(g) }
    o.connect(g); for (const x of [o, s]) { x.start(T); x.stop(K + .35) } o.onended = () => g.disconnect();
  }
  return { vyber, motor, pistala, AUTO, OBYC, DRUH, NAHR, get sada() { return sada } };
})();
