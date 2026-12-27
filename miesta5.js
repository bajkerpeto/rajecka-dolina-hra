// Kostoly v Žiline podľa skutočnosti: katedrála s Burianovou vežou, Vlčince, Hájik a Nová synagóga
(() => {
  const { pridaj, P, offs } = STAV, OK = '#2b3136', ZL = '#d8a637';
  // rozmery pôdorysu v sústave s čelom na azimut az
  const ram = (K, az) => { const F = K.fr(K.cx, K.cz, az, 0), U = [], N = []; for (const [x, z] of K.p) { const a = x - F.x, b = z - F.z; U.push(a * F.ux + b * F.uz); N.push(a * F.nx + b * F.nz) } return { F, u0: Math.min(...U), u1: Math.max(...U), n0: Math.min(...N), n1: Math.max(...N) } };
  const stvor = (K, x, z, az, a, b = a) => { const F = K.fr(x, z, az, 0); return [[-a, b], [a, b], [a, -b], [-a, -b]].map(([u, n]) => K.bod(F, u, n)) };
  const kriz = (K, x, z, y, k = 1, az = 0) => { const F = K.fr(x, z, az, 0); K.kv('v', F, -.06 * k, .06 * k, y, y + 2 * k, -.06 * k, .06 * k, ZL, 2); K.kv('v', F, -.55 * k, .55 * k, y + 1.25 * k, y + 1.37 * k, -.06 * k, .06 * k, ZL, 2) };
  const cifer = (g, w) => { const c = w / 2; g.clearRect(0, 0, w, w); g.fillStyle = '#f7f4e8'; g.beginPath(); g.arc(c, c, c * .96, 0, 7); g.fill(); g.lineWidth = w * .035; g.strokeStyle = '#1f2326'; g.stroke(); g.fillStyle = '#1f2326'; for (let i = 0; i < 12; i++) { g.save(); g.translate(c, c); g.rotate(i * Math.PI / 6); g.fillRect(-w * .018, -c * .86, w * .036, c * (i % 3 ? .14 : .24)); g.restore() } for (const [a, l, t] of [[5.3, .5, .05], [1.05, .74, .034]]) { g.save(); g.translate(c, c); g.rotate(a); g.fillRect(-w * t / 2, -c * l, w * t, c * (l + .1)); g.restore() } };
  const okna = (l, n, w, y0, y1, o = {}) => Array.from({ length: n }, (_, i) => { const u = l * (i + 1) / (n + 1); return { u0: u - w / 2, u1: u + w / 2, y0, y1, kl: 1, hl: .35, pr: [1, 1], ram: '#4a4036', sk: OK, svp: 0, ...o } });
  // medená ihla s prstencami
  const ihla = (K, x, z, y, a, h, k) => { const q = [[1.5, 0], [1.46, .02], [1.12, .1], [.92, .18], [.84, .28], [.98, .3], [.96, .325], [.7, .35], [.6, .5], [.72, .52], [.7, .545], [.46, .57], [.36, .72], [.47, .74], [.44, .765], [.22, .79], [.1, .92], [.02, 1]]; K.rot(x, z, y, q.map(([r, t]) => [r * a, t * h]), k, 8, 'v', Math.PI / 8 + .29, Math.PI * 2 + Math.PI / 8 + .29); K.rot(x, z, y + h - .1, [[.02, 0], [.28, .15], [.34, .4], [.22, .65], [.02, .75]], ZL, 10); kriz(K, x, z, y + h + .5, .9) };

  // ---------- Burianova veža ----------
  pridaj('burianova-veza', 49.22399, 18.74076, K => {
    const k = '#efdca6', b = '#fbf6e6', y = K.y, p = K.p, V = 30.5, n = p.length; let G = K.lo - .6;
    for (let i = 0; i < n; i++) { const F = K.F(i), l = F.l; if (l < 2) continue;
      K.stena(F, 0, l, G, y + 25, [...(i === 0 ? [{ u0: l / 2 - .85, u1: l / 2 + .85, y0: y + .1, y1: y + 3.1, kl: 1, hl: .5, pr: [2, 1], ram: '#5a3d25', dv: '#5a3d25', dvh: 2.1, sk: '#3a2a1c', svp: 0, sam: [b, .3, .08] }] : []), ...okna(l, 1, .9, y + 7.2, y + 9.4, { sam: [b, .2, .06] }), ...okna(l, 1, .9, y + 13, y + 15.2, { sam: [b, .2, .06] }), ...okna(l, 2, 1.25, y + 19.6, y + 23.4, { sam: [b, .24, .08] })], 'om', k);
      for (const u of [0, l - .85]) for (let e = 0; e < 25; e++) K.kv('v', F, u + (u ? (e % 2 ? .25 : 0) : 0), u + .85 - (u ? 0 : e % 2 ? .25 : 0), y + e + .04, y + e + .94, 0, .07, b, 1);
      for (const h of [11.2, 17.6]) K.kv('v', F, 0, l, y + h, y + h + .35, 0, .22, b); K.kv('ka', F, 0, l, G, y + 1.3, 0, .16, '#b9ad93');
    }
    // ochodza s arkádami
    const q = offs(p, -.95), r = offs(p, .9); K.pas(p, y + 24.2, y + 24.7, .5, b); K.ploch(q, y + 25.05, 'ka', '#c9bfa8'); K.ploch(q, y + 24.7, 'om', b, [0, -1, 0]); K.pas(p, y + 24.7, y + 25.05, .95, b);
    for (let i = 0; i < n; i++) { const F = K.F(i, q), I = K.F(i, r); if (F.l < 2) continue; K.bal(F, 0, F.l, y + 25.05, b, 1.05, -.18, .24); K.stena(I, 0, I.l, y + 25.05, y + V, okna(I.l, 2, 1.5, y + 25.9, y + 29.4, { sam: [b, .22, .07] }), 'om', k) }
    K.rims(r, y + V + .1, b, 1.1); K.ploch(offs(r, -.4), y + V + .12, 'v', '#4d7f6c'); ihla(K, K.cx, K.cz, y + V + .1, 3.9, 17, '#3f7362');
  }, { r: 10 });

  // ---------- Katedrála Najsvätejšej Trojice ----------
  pridaj('katedrala', 49.22423, 18.74091, K => {
    const k = '#ecd59a', b = '#f8eccb', med = '#5b9a83', y = K.y, V = 12.5, n = K.p.length, G = K.lo - .6;
    for (let i = 0; i < n; i++) { const F = K.F(i), l = F.l; if (l < .05) continue; const m = Math.max(1, Math.round(l / 5.2)), H = l > 2.4 ? okna(l, l > 7 ? m : 1, Math.min(1.7, l * .42), y + 3.6, y + 9.6, { ram: '#3f362c', pr: [2, 3], sam: [b, .16, .05] }) : []; K.stena(F, 0, l, G, y + V, H, 'om', k); K.kv('ka', F, 0, l, G, y + 1.1, 0, .14, '#c9b98d'); if (l > 7) for (let e = 0; e <= m; e++) { const u = Math.max(.45, Math.min(l - .45, l * e / m)); K.kv('om', F, u - .45, u + .45, G, y + 5.2, 0, 1.5, k); K.kv('om', F, u - .4, u + .4, y + 5.2, y + 10, 0, .8, k); for (const [h, a, c] of [[5.2, 1.62, .95], [10, .92, .16]]) K.sikma('v', P(F, u - .55, y + h, a), P(F, u + .55, y + h, a), P(F, u + .55, y + h + .75, 0), P(F, u - .55, y + h + .75, 0), [F.nx, 1, F.nz], '#4a5a55') } }
    K.rims(K.p, y + V + .12, b, .9); K.ploch(K.p, y + V + .05, 'v', med);
    const R = ram(K, 164), F = R.F, a = R.u0 + 1.2, c = R.u1 - 1, d = R.n0 + 1.4, e = R.n1 - 1.4, dl = c - a, H = 9.5;
    K.strecha(F, a, c, d, e, y + V + .1, H, { l: 'pl', k: med, ov: .5, hb: .55, zl: '#3f6f5f' });
    // veža na západnom konci, sanktusník na hrebeni
    const zap = Math.abs(((Math.atan2(F.ux, -F.uz) * 57.29578) - 74 + 540) % 360 - 180) < 60 ? a + 3.6 : c - 3.6, T = K.bod(F, zap, (d + e) / 2), p = stvor(K, ...T, 164, 3.5), Y1 = y + 31;
    for (let i = 0; i < 4; i++) { const S = K.F(i, p), l = S.l; K.stena(S, 0, l, y + V - 1, Y1, [...okna(l, 1, 1.3, y + 24.6, y + 28.2, { sam: ['#f3efe2', .2, .07] }), ...okna(l, 1, .8, y + 16, y + 17.8, {})], 'om', '#f7f3e8'); for (const u of [0, l - .7]) K.kv('v', S, u, u + .7, y + V, Y1, 0, .09, '#e6dcc2', 1); K.kv('v', S, 0, l, y + 23.4, y + 23.8, 0, .24, '#e6dcc2'); K.obr(S, l / 2, y + 21.2, .1, 2.6, 2.6, 'cifer', cifer, { px: 256 }) }
    K.rims(p, Y1 + .1, '#e6dcc2', 1); K.ploch(offs(p, -.4), Y1 + .12, 'v', '#4d7f6c'); ihla(K, ...T, Y1 + .1, 3.4, 16.5, '#3f7362');
    const s = K.bod(F, zap < (a + c) / 2 ? c - dl * .3 : a + dl * .3, (d + e) / 2); K.rot(...s, y + V + H - 1, [[.75, 0], [.75, 2.6], [1.05, 2.7], [.85, 3.4], [.4, 4.2], [.45, 4.6], [.06, 6.4]], '#3f7362', 8); kriz(K, ...s, y + V + H + 5.2, .7);
  }, { r: 14 });

  // ---------- Vlčince: červená lomená strecha a pylón ----------
  pridaj('kostol-vlcince', 49.21373, 18.75482, K => {
    const y = K.y + .1, b = '#efeadb', c = '#a5342e', n = K.p.length, G = K.lo - .5, V = 4.9, vn = offs(K.p, 2.2);
    for (let i = 0; i < n; i++) { const F = K.F(i), I = K.F(i, vn), l = F.l; if (l > .4) { K.kv('om', F, 0, l, y + 3.2, y + V, -.35, 0, b, 2); K.kv('v', F, 0, l, y + V, y + V + .14, -.4, .1, '#8d8f90', 2) } if (I.l > .3) K.stena(I, 0, I.l, G, y + 3.4, I.l > 2.5 ? Array.from({ length: Math.round(I.l / 3.2) }, (_, j, q = I.l / Math.round(I.l / 3.2)) => ({ u0: q * j + .25, u1: q * j + q - .25, y0: y + .5, y1: y + 2.8, pr: [2, 1], ram: '#5b4a3c', svp: .3, hl: .12 })) : [], 'om', '#d9d3c2'); if (l > 3) for (let u = .5; u <= l - .3; u += Math.max(3, (l - 1) / Math.max(1, Math.round((l - 1) / 4.6)))) K.kv('om', F, u - .25, u + .25, G, y + 3.2, -.6, -.1, '#cfcabb', 2) }
    K.ploch(K.p, y + V, 'om', '#8b8d8e'); K.ploch(K.p, y + 3.2, 'om', '#e4dfd1', [0, -1, 0]);
    const R = ram(K, 13), F = R.F, um = (R.u0 + R.u1) / 2, nm = (R.n0 + R.n1) / 2, A = [[-13, 13], [13, 13], [13, -13], [-13, -13]], B = [[-7, 5], [4, 7], [6, -4], [-5, -8]], pt = (q, h, k = 1) => P(F, um + q[0] * k, y + h, nm + q[1] * k), hB = [15.5, 13, 16.5, 19];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, v = [F.ux * (A[i][0] + A[j][0]) + F.nx * (A[i][1] + A[j][1]), 8, F.uz * (A[i][0] + A[j][0]) + F.nz * (A[i][1] + A[j][1])], M = [(A[i][0] + A[j][0]) * .54, (A[i][1] + A[j][1]) * .54]; K.siktri('pl', pt(A[i], V), pt(M, V), pt(B[i], hB[i]), v, c); K.siktri('pl', pt(M, V), pt(A[j], V), pt(B[j], hB[j]), v, c); K.siktri('pl', pt(M, V), pt(B[j], hB[j]), pt(B[i], hB[i]), v, c); K.tyc(pt(B[i], hB[i]), pt(B[j], hB[j]), .12, '#7e2622'); K.tyc(pt(A[i], V + .05), pt(B[i], hB[i]), .1, '#7e2622') }
    K.siktri('pl', pt(B[0], hB[0]), pt(B[1], hB[1]), pt(B[2], hB[2]), [0, 1, 0], c); K.siktri('pl', pt(B[0], hB[0]), pt(B[2], hB[2]), pt(B[3], hB[3]), [0, 1, 0], c);
    const S = K.fr(...K.bod(F, um - 9.5, nm - 10), 60, 0), T = 34; K.kv('om', S, -1.7, 1.7, G, y + T - 6, -.9, .9, b, 2); for (const u of [-1.7, .95]) K.kv('om', S, u, u + .75, y + T - 6, y + T - (u < 0 ? 0 : 1.6), -.9, .9, b, 2); K.kv('om', S, -1.7, 1.7, y + T - 1.9, y + T - 1.3, -.8, .8, b, 2); K.rot(S.x, S.z, y + T - 5.4, [[.62, 0], [.5, .3], [.36, .9], [.1, 1.2]], '#8a6a34', 12); K.kv('v', S, -.1, .1, y + T - .2, y + T + 3, -.08, .08, ZL, 2); K.kv('v', S, -.8, .8, y + T + 1.7, y + T + 1.9, -.08, .08, ZL, 2);
  }, { r: 20 });

  // ---------- Hájik: oblé steny a plechová koruna ----------
  pridaj('kostol-hajik', 49.21247, 18.71099, K => {
    const y = K.y + .1, k = '#ece6d3', me = '#8fa3a3', n = K.p.length, G = K.lo - .5, V = 11.5;
    for (let i = 0; i < n; i++) { const F = K.F(i), l = F.l; if (l < .05) continue; const H = []; if (l > 6.5) for (let j = 0; j < 5; j++) H.push({ u0: l / 2 - 2.2 + j * .95, u1: l / 2 - 1.75 + j * .95, y0: y + 3.4 - j * .12, y1: y + 9.4 - j * .5, pr: [1, 5], ram: '#5a6468', svp: .1, hl: .2 }); if (l > 12) H.push({ u0: 1, u1: 4.2, y0: y + .6, y1: y + 1.9, pr: [3, 1], ram: '#7a4a32', svp: .4 }); K.stena(F, 0, l, G, y + V, H, 'om', k); K.kv('ka', F, 0, l, G, y + .5, 0, .1, '#a9a393') }
    K.pas(K.p, y + V - .3, y + V + 1.5, .9, me, 'pl'); K.pas(K.p, y + V + 1.5, y + V + 1.7, 1.05, '#6f8484'); K.ploch(offs(K.p, -.9), y + V + 1.55, 'pl', '#9db0b0');
    const R = ram(K, 83), F = R.F, um = (R.u0 + R.u1) / 2, nm = (R.n0 + R.n1) / 2, c = K.bod(F, um, nm); K.rot(...c, y + V + 1.4, [[8.5, 0], [8.1, 1.1], [6.4, 2.4], [3.6, 3.3], [.02, 3.7]], me, 26, 'pl');
    const d = K.bod(F, um + (R.u1 - R.u0) * .22, R.n1 - 3.4); K.rot(...d, G, [[4.6, 0], [4.6, y - G + 7.2], [4.8, y - G + 7.3], [4.8, y - G + 7.6], [.02, y - G + 8.2]], '#7f9494', 24, 'pl');
    const S = K.fr(...K.bod(F, um, R.n0 + 3), 83, 0); for (const u of [-1.1, .75]) K.kv('om', S, u, u + .35, y + V, y + 24, -.5, .5, k, 2); for (const h of [15, 19, 23]) K.kv('v', S, -1.1, 1.1, y + h, y + h + .25, -.3, .3, me, 2); K.rot(S.x, S.z, y + 20.4, [[.6, 0], [.46, .3], [.32, .8], [.1, 1.1]], '#8a6a34', 12); kriz(K, S.x, S.z, y + 24, 1.6, 83);
  }, { r: 20 });

  // ---------- Nová synagóga (Peter Behrens): kamenný kváder s kupolou ----------
  pridaj('synagoga', 49.22445, 18.73705, K => {
    const y = K.y + .1, n = K.p.length, G = K.lo - .6, sv = '#ddd6c4', tm = '#a8977c', V = 10.6;
    for (let i = 0; i < n; i++) { const F = K.F(i), l = F.l; if (l < .05) continue; const m = Math.max(1, Math.round((l - 1.4) / 2.9)), at = j => l * (j + .5) / m, D = [], H = []; if (l > 3) for (let j = 0; j < m; j++) { D.push({ u0: at(j) - .6, u1: at(j) + .6, y0: y + 1, y1: y + 2.9, pr: [2, 1], ram: '#3d4043', svp: .4, hl: .3 }); H.push({ u0: at(j) - .42, u1: at(j) + .42, y0: y + 5.2, y1: y + 8.8, pr: [1, 4], ram: '#3d4043', svp: .25, hl: .35 }) } K.stena(F, 0, l, G, y + 3.9, D, 'ka', tm); K.stena(F, 0, l, y + 3.9, y + V, H, 'ka', sv) }
    K.pas(K.p, y + 3.75, y + 4.1, .16, '#c9bfa9'); K.pas(K.p, y + V - .3, y + V + .1, .28, '#cfc7b4'); K.atika(K.p, y + V, .8, sv);
    const R = ram(K, 100), F = R.F, w = Math.min(R.u1 - R.u0, R.n1 - R.n0), r = Math.min(8.6, w * .33), c = K.bod(F, (R.u0 + R.u1) / 2, (R.n0 + R.n1) / 2), p = stvor(K, ...c, 100, r + 1.2); for (let i = 0; i < 4; i++) { const S = K.F(i, p); K.stena(S, 0, S.l, y + V, y + V + 3.2, Array.from({ length: 5 }, (_, j) => ({ u0: S.l * (j + .5) / 5 - .5, u1: S.l * (j + .5) / 5 + .5, y0: y + V + 1.2, y1: y + V + 2.5, pr: [1, 1], ram: '#3d4043', svp: .3, hl: .2 })), 'ka', sv) } K.pas(p, y + V + 3, y + V + 3.4, .2, '#cfc7b4'); K.ploch(p, y + V + 3.35, 'om', '#8f8d86');
    K.rot(...c, y + V + 3.3, [[r, 0], [r, .7], ...Array.from({ length: 9 }, (_, i) => { const t = (i + 1) / 9 * Math.PI / 2; return [Math.cos(t) * r * .97 + .01, .7 + Math.sin(t) * r * .72] })], '#7f9d90', 32); for (const q of p) { const S = K.fr(q[0], q[1], 100, 0); K.kv('ka', S, -.7, .7, y + V + 3.3, y + V + 4.6, -.7, .7, sv, 2) }
  }, { r: 14 });
})();