// Dopravné značky, semafory a čiary na ceste. Miesta sú z OpenStreetMap (mapa.json: T, TN),
// doplnené sú len značky pri priechodoch, kruháčoch a vedľajších cestách, ktoré v mape chýbajú.
const ZN = (() => {
const T = THREE, slots = new Map(), sigs = [], stopAt = new Map(), mats = {}, nameCell = new Map(); let clk = 0, bulbs = null, shelter = null, NR = 1;
const STOP = 0, YIELD = 1, MAIN = 2, NOENT = 3, NOSTOP = 4, NORIGHT = 5, KIDS = 6, CROSS = 7, RAIL = 8, WARN = 9, ROUND = 10, BUS = 11, SPEED = { 20: 12, 30: 13, 40: 14, 50: 15, 60: 16, 70: 17, 80: 18, 90: 19, 100: 20, 130: 21 }, BLACK = 30, GREY = 31, WALK = 22, KEEPR = 23, PL = 24, PR = 25, PYL = 26, PYR = 27, P12 = 28, ONEW = 29,
  NOLEFT = 32, NOUT = 33, ONLYS = 34, ONLYR = 35, ONLYL = 36, NOVEH = 37, NOTRUCK = 38, PLATE = 39, LIVE = 40, LIVEEND = 41, HRBY = 42, ZAKR = 43, ZAKL = 44, DVAL = 45, DVAR = 46, CHR = 47, CHL = 48, ZAVORY = 49, VLACIK = 50, SEMAF = 51, PARK = 52, NOOVER = 53, ENDOVER = 54;
const slot = (x, z) => { const k = SV.key(x / SV.CH | 0, z / SV.CH | 0); let s = slots.get(k); if (!s) slots.set(k, s = { posts: [], names: [], marks: [], patch: [], poles: [], shel: [], bus: [], klin: [], obl: [], hrb: [] }); return s };

// ---------- kresby značiek ----------
const poly = (g, p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill() };
const disc = (g, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(128, 128, r, 0, 7); g.fill() };
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke() };
const RED = '#c8102e', BLUE = '#0b57a4', INK = '#111';
function warn(g, down) { const p = down ? [[30, 44], [226, 44], [128, 214]] : [[128, 40], [226, 210], [30, 210]]; g.lineJoin = 'round'; g.lineWidth = 40; g.strokeStyle = '#fff'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.stroke(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 30; g.strokeStyle = RED; g.stroke() }
function man(g, x, y, s, c) { g.lineCap = 'round'; g.fillStyle = c; g.beginPath(); g.arc(x + 3 * s, y - 36 * s, 10 * s, 0, 7); g.fill(); line(g, c, 13 * s, [x, y - 18 * s], [x - 2 * s, y + 8 * s]); line(g, c, 9 * s, [x - 2 * s, y + 8 * s], [x + 13 * s, y + 24 * s], [x + 14 * s, y + 42 * s]); line(g, c, 9 * s, [x - 2 * s, y + 8 * s], [x - 9 * s, y + 26 * s], [x - 22 * s, y + 40 * s]); line(g, c, 7 * s, [x, y - 16 * s], [x + 18 * s, y + 2 * s]); line(g, c, 7 * s, [x, y - 16 * s], [x - 17 * s, y + 2 * s]) }
const tvar = (g, m, ...v) => { g.fillStyle = '#fff'; g.fillRect(6, 6, 244, 244); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(12, 12, 232, 232); g.lineCap = 'butt'; g.lineJoin = 'round'; for (const p of v) line(g, INK, 13, ...p); line(g, INK, 36, ...m) };
const DRAW = {
  [STOP](g) { const o = r => Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4; return [128 + Math.cos(a) * r, 128 + Math.sin(a) * r] }); poly(g, o(126), '#fff'); poly(g, o(116), RED); g.fillStyle = '#fff'; g.font = '800 82px Overpass,Arial'; g.fillText('STOP', 128, 136) },
  [YIELD]: g => warn(g, true),
  [MAIN](g) { const d = r => [[128, 128 - r], [128 + r, 128], [128, 128 + r], [128 - r, 128]]; poly(g, d(126), INK); poly(g, d(121), '#fff'); poly(g, d(86), INK); poly(g, d(82), '#f7c600') },
  [NOENT](g) { disc(g, 124, '#fff'); disc(g, 118, RED); g.fillStyle = '#fff'; g.fillRect(40, 106, 176, 44) },
  [NOSTOP](g) { disc(g, 124, '#fff'); disc(g, 120, RED); disc(g, 94, BLUE); line(g, RED, 26, [58, 58], [198, 198]); line(g, RED, 26, [198, 58], [58, 198]) },
  [NORIGHT](g) { disc(g, 124, '#fff'); disc(g, 120, RED); disc(g, 92, '#fff'); line(g, INK, 22, [100, 186], [100, 112], [150, 112]); poly(g, [[146, 78], [194, 112], [146, 146]], INK); line(g, RED, 20, [64, 64], [192, 192]) },
  [KIDS](g) { warn(g); man(g, 104, 150, .82, INK); man(g, 152, 158, .66, INK) },
  [CROSS](g) { g.fillStyle = '#fff'; g.fillRect(6, 6, 244, 244); g.fillStyle = BLUE; g.fillRect(13, 13, 230, 230); poly(g, [[128, 34], [230, 218], [26, 218]], '#fff'); for (let i = 0; i < 5; i++) { g.fillStyle = INK; g.fillRect(62 + i * 28, 196, 16, 14) } man(g, 128, 146, .92, INK) },
  [RAIL](g) { for (const a of [.52, -.52]) { g.save(); g.translate(128, 128); g.rotate(a); g.fillStyle = RED; g.fillRect(-126, -24, 252, 48); g.fillStyle = '#fff'; g.fillRect(-104, -14, 208, 28); g.restore() } },
  [WARN](g) { warn(g); g.fillStyle = INK; poly(g, [[116, 92], [140, 92], [135, 156], [121, 156]], INK); g.beginPath(); g.arc(128, 176, 12, 0, 7); g.fill() },
  [ROUND](g) { disc(g, 124, '#fff'); disc(g, 118, BLUE); g.lineCap = 'butt'; for (let i = 0; i < 3; i++) { g.save(); g.translate(128, 128); g.rotate(i * 2.0944); g.strokeStyle = '#fff'; g.lineWidth = 21; g.beginPath(); g.arc(0, 0, 62, -.35, -1.72, true); g.stroke(); g.rotate(-1.72); poly(g, [[36, 3], [89, 3], [60, -42]], '#fff'); g.restore() } },
  [BUS](g) { g.fillStyle = '#fff'; g.fillRect(18, 6, 220, 244); g.fillStyle = BLUE; g.fillRect(25, 13, 206, 230); g.fillStyle = '#fff'; g.fillRect(48, 56, 160, 144); g.fillStyle = INK; g.fillRect(64, 82, 128, 82); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) g.fillRect(72 + i * 29, 94, 23, 26); g.fillStyle = INK; for (const x of [94, 162]) { g.beginPath(); g.arc(x, 166, 14, 0, 7); g.fill() } },
  [WALK](g) { warn(g); man(g, 128, 150, .9, INK); for (let i = 0; i < 4; i++) { g.fillStyle = INK; g.fillRect(74 + i * 30, 190, 18, 8) } },
  [KEEPR](g) { disc(g, 124, '#fff'); disc(g, 118, BLUE); g.lineCap = 'butt'; line(g, '#fff', 34, [70, 70], [152, 152]); poly(g, [[194, 194], [104, 178], [178, 104]], '#fff') },
  [PL]: g => tvar(g, [[128, 214], [128, 128], [42, 128]], [[128, 128], [128, 42]], [[128, 128], [214, 128]]), [PR]: g => tvar(g, [[128, 214], [128, 128], [214, 128]], [[128, 128], [128, 42]], [[128, 128], [42, 128]]),
  [PYL]: g => tvar(g, [[42, 128], [128, 128], [128, 42]], [[128, 214], [128, 128]]), [PYR]: g => tvar(g, [[214, 128], [128, 128], [128, 42]], [[128, 214], [128, 128]]),
  [P12](g) { g.fillStyle = '#fff'; g.fillRect(6, 40, 244, 176); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(12, 46, 232, 164); g.fillStyle = INK; g.fillRect(52, 66, 96, 46); g.fillRect(154, 80, 42, 32); for (const x of [74, 100, 176]) { g.beginPath(); g.arc(x, 116, 12, 0, 7); g.fill() } g.font = '800 62px Overpass,Arial'; g.fillText('12 t', 128, 174) },
  [ONEW](g) { g.fillStyle = '#fff'; g.fillRect(6, 6, 244, 244); g.fillStyle = BLUE; g.fillRect(13, 13, 230, 230); g.lineCap = 'butt'; line(g, '#fff', 34, [128, 214], [128, 110]); poly(g, [[128, 38], [190, 122], [66, 122]], '#fff') },
  [BLACK](g) { g.fillStyle = '#14171a'; g.fillRect(0, 0, 256, 256) }, [GREY](g) { g.fillStyle = '#8b9094'; g.fillRect(0, 0, 256, 256) } };
for (const v in SPEED) DRAW[SPEED[v]] = g => { disc(g, 124, '#fff'); disc(g, 120, RED); disc(g, 90, '#fff'); g.fillStyle = INK; g.font = `800 ${v > 99 ? 88 : 116}px Overpass,Arial`; g.fillText(v, 128, 138) };
const auto = (g, x, y, s, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - 34 * s, y + 20 * s); g.lineTo(x - 34 * s, y - 4 * s); g.lineTo(x - 22 * s, y - 28 * s); g.lineTo(x + 22 * s, y - 28 * s); g.lineTo(x + 34 * s, y - 4 * s); g.lineTo(x + 34 * s, y + 20 * s); g.closePath(); g.fill(); g.fillRect(x - 32 * s, y + 18 * s, 14 * s, 14 * s); g.fillRect(x + 18 * s, y + 18 * s, 14 * s, 14 * s); g.fillStyle = '#fff'; poly(g, [[x - 21 * s, y - 6 * s], [x - 15 * s, y - 21 * s], [x + 15 * s, y - 21 * s], [x + 21 * s, y - 6 * s]], '#fff'); g.fillRect(x - 28 * s, y + 3 * s, 12 * s, 7 * s); g.fillRect(x + 16 * s, y + 3 * s, 12 * s, 7 * s) };
const kruh = g => { disc(g, 124, '#fff'); disc(g, 120, RED); disc(g, 92, '#fff') }, modry = g => { disc(g, 124, '#fff'); disc(g, 118, BLUE); g.lineCap = 'butt'; g.lineJoin = 'miter' }, zrkadlo = (g, f) => { g.translate(256, 0); g.scale(-1, 1); f(g) };
const stvorec = (g, c) => { g.fillStyle = '#fff'; g.fillRect(6, 6, 244, 244); g.fillStyle = c; g.fillRect(13, 13, 230, 230) };
const obytna = g => { stvorec(g, BLUE); poly(g, [[150, 92], [186, 58], [222, 92]], '#fff'); g.fillStyle = '#fff'; g.fillRect(158, 92, 56, 48); g.fillStyle = BLUE; g.fillRect(178, 108, 18, 32); man(g, 64, 92, 1, '#fff'); man(g, 112, 108, .66, '#fff'); auto(g, 150, 196, 1, '#fff'); g.fillStyle = BLUE; poly(g, [[129, 190], [135, 175], [165, 175], [171, 190]], BLUE); g.fillStyle = '#fff'; g.beginPath(); g.arc(70, 190, 13, 0, 7); g.fill() };
const zak1 = g => { warn(g); g.lineCap = 'butt'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 20; g.beginPath(); g.moveTo(108, 194); g.lineTo(108, 160); g.quadraticCurveTo(108, 134, 134, 124); g.stroke(); poly(g, [[124, 100], [164, 110], [138, 146]], INK) }, zak2 = g => { warn(g); g.lineCap = 'butt'; g.strokeStyle = INK; g.lineWidth = 18; g.beginPath(); g.moveTo(112, 196); g.bezierCurveTo(108, 168, 156, 168, 142, 142); g.quadraticCurveTo(134, 128, 126, 118); g.stroke(); poly(g, [[108, 122], [120, 88], [146, 112]], INK) };
const sipkyT = g => { g.fillStyle = '#fff'; g.fillRect(6, 34, 244, 188); g.fillStyle = RED; g.fillRect(12, 40, 232, 176); g.save(); g.beginPath(); g.rect(12, 40, 232, 176); g.clip(); for (const x of [30, 138]) poly(g, [[x, 40], [x + 40, 40], [x + 96, 128], [x + 40, 216], [x, 216], [x + 56, 128]], '#fff'); g.restore() };
Object.assign(DRAW, {
  [NOLEFT]: g => zrkadlo(g, DRAW[NORIGHT]), [NOUT](g) { kruh(g); g.lineCap = 'butt'; g.strokeStyle = INK; g.lineWidth = 20; g.beginPath(); g.moveTo(160, 188); g.lineTo(160, 112); g.arc(130, 112, 30, 0, Math.PI, true); g.lineTo(100, 136); g.stroke(); poly(g, [[74, 134], [126, 134], [100, 176]], INK); line(g, RED, 20, [64, 64], [192, 192]) },
  [ONLYS](g) { modry(g); line(g, '#fff', 30, [128, 210], [128, 104]); poly(g, [[128, 34], [180, 112], [76, 112]], '#fff') }, [ONLYR](g) { modry(g); line(g, '#fff', 30, [92, 206], [92, 118], [150, 118]); poly(g, [[212, 118], [142, 68], [142, 168]], '#fff') }, [ONLYL]: g => zrkadlo(g, DRAW[ONLYR]),
  [NOVEH]: kruh, [NOTRUCK](g) { kruh(g); g.fillStyle = INK; g.fillRect(56, 92, 90, 58); poly(g, [[152, 108], [182, 108], [200, 130], [200, 150], [152, 150]], INK); poly(g, [[160, 114], [179, 114], [190, 129], [160, 129]], '#fff'); for (const x of [78, 104, 176]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, 154, 16, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(x, 154, 12, 0, 7); g.fill() } },
  [PLATE](g) { g.fillStyle = '#fff'; g.fillRect(16, 6, 224, 96); g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(21, 11, 214, 86); g.fillStyle = INK; g.font = '700 33px Overpass,Arial'; g.fillText('okrem', 128, 38); g.fillText('zásobovania', 128, 74) },
  [LIVE]: obytna, [LIVEEND](g) { obytna(g); g.lineCap = 'butt'; line(g, RED, 20, [22, 234], [234, 22]) },
  [HRBY](g) { warn(g); g.fillStyle = INK; for (const x of [98, 158]) { g.beginPath(); g.ellipse(x, 184, 30, 28, 0, Math.PI, 0); g.fill() } g.fillRect(64, 183, 128, 9) },
  [ZAKR]: zak1, [ZAKL]: g => zrkadlo(g, zak1), [DVAL]: zak2, [DVAR]: g => zrkadlo(g, zak2), [CHR]: sipkyT, [CHL]: g => zrkadlo(g, sipkyT),
  [ZAVORY](g) { warn(g); g.fillStyle = INK; for (const y of [132, 162]) g.fillRect(70, y, 116, 10); for (let i = 0; i < 4; i++) { const x = 78 + i * 28; poly(g, [[x, 122], [x + 8, 112], [x + 16, 122], [x + 16, 190], [x, 190]], INK) } },
  [VLACIK](g) { warn(g); g.fillStyle = INK; g.fillRect(84, 138, 70, 34); g.fillRect(142, 112, 34, 60); g.fillRect(94, 116, 14, 24); g.fillStyle = '#fff'; g.fillRect(150, 120, 18, 18); g.fillStyle = INK; poly(g, [[84, 172], [66, 188], [84, 188]], INK); for (const x of [98, 126, 160]) { g.beginPath(); g.arc(x, 182, 12, 0, 7); g.fill() } },
  [SEMAF](g) { warn(g); g.fillStyle = INK; g.fillRect(108, 94, 40, 104); for (const [y, c] of [[112, '#e0202c'], [146, '#f2b01e'], [180, '#1f9d55']]) { g.fillStyle = c; g.beginPath(); g.arc(128, y, 14, 0, 7); g.fill() } },
  [PARK](g) { stvorec(g, BLUE); g.fillStyle = '#fff'; g.font = '800 210px Overpass,Arial'; g.fillText('P', 128, 146) },
  [NOOVER](g) { kruh(g); auto(g, 88, 132, .92, RED); auto(g, 168, 132, .92, INK) }, [ENDOVER](g) { disc(g, 124, INK); disc(g, 119, '#fff'); auto(g, 88, 132, .92, '#8a8f94'); auto(g, 168, 132, .92, '#8a8f94'); for (let i = -2; i < 3; i++) line(g, INK, 7, [196 + i * 11, 44 + i * 11], [44 + i * 11, 196 + i * 11]) } });
// Bunky pre značky s číslom vznikajú podľa potreby
const CELY = new Map(); let volna = 56; const cela = (k, f) => { if (!CELY.has(k)) { if (volna > 79) return WARN; DRAW[volna] = f; CELY.set(k, volna++) } return CELY.get(k) };
const zonC = (v, end) => cela('z' + v + end, g => { stvorec(g, '#fff'); g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(14, 14, 228, 228); g.save(); g.translate(128, 100); g.scale(.6, .6); g.translate(-128, -128); disc(g, 124, end ? '#8a8f94' : RED); disc(g, 94, '#fff'); g.fillStyle = end ? '#8a8f94' : INK; g.font = '800 118px Overpass,Arial'; g.fillText(v, 128, 138); g.restore(); g.fillStyle = end ? '#8a8f94' : INK; g.font = '800 50px Overpass,Arial'; g.fillText('ZÓNA', 128, 212); if (end) for (let i = -2; i < 3; i++) line(g, INK, 6, [226 + i * 6, 30 + i * 6], [30 + i * 6, 226 + i * 6]) });
// Zadné strany: osem tvarov v poslednom rade
const ZAD = [g => disc(g, 124, INK), g => { g.lineJoin = 'round'; g.lineWidth = 40; g.strokeStyle = INK; poly(g, [[128, 40], [226, 210], [30, 210]], INK); g.beginPath(); g.moveTo(128, 40); g.lineTo(226, 210); g.lineTo(30, 210); g.closePath(); g.stroke() }, g => { g.translate(0, 254); g.scale(1, -1); ZAD[1](g) }, g => poly(g, Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4; return [128 + Math.cos(a) * 126, 128 + Math.sin(a) * 126] }), INK), g => poly(g, [[128, 2], [254, 128], [128, 254], [2, 128]], INK), g => { g.fillStyle = INK; g.fillRect(18, 6, 220, 244) }, g => { g.fillStyle = INK; g.fillRect(6, 40, 244, 176) }, g => { g.fillStyle = INK; g.fillRect(16, 6, 224, 96) }];
const zad = c => 80 + (c === YIELD ? 2 : c === STOP ? 3 : c === MAIN ? 4 : c === P12 || c === CHR || c === CHL ? 6 : c === PLATE ? 7 : [KIDS, WARN, WALK, HRBY, ZAKR, ZAKL, DVAL, DVAR, ZAVORY, VLACIK, SEMAF].includes(c) ? 1 : [CROSS, BUS, PL, PR, PYL, PYR, ONEW, LIVE, LIVEEND, PARK].includes(c) || [...CELY].some(([k, v]) => v === c && (k[0] === 'z' || k[0] === 'o')) ? 5 : 0);function makeMats(low) {
  const k = low ? .5 : 1, lit = o => new T.MeshStandardMaterial({ emissive: '#ffffff', emissiveIntensity: .07, roughness: .55, ...o });
  // desať radov značiek, v poslednom sivé zadné strany
  const a = SV.tex(2048 * k, 2816 * k, g => { g.scale(k, k); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const c in DRAW) { g.save(); g.translate(c % 8 * 256, (c >> 3) * 256); DRAW[c](g); g.restore() } ZAD.forEach((f, i) => { g.save(); g.translate(i * 256, 2560); f(g); g.restore() }); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#868b8f'; g.fillRect(0, 2560, 2048, 256) });
  mats.sign = lit({ map: a, emissiveMap: a, alphaTest: .5 }); NR = Math.ceil(nameCell.size / 5); const cw = 2048 / 5, ch = 4096 / NR;
  const b = SV.tex(2048 * k, 4096 * k, g => { g.scale(k, k); g.textBaseline = 'middle'; for (const [s, i] of nameCell) { g.save(); g.translate(i % 5 * cw, (i / 5 | 0) * ch); board(g, s, cw, ch); g.restore() } });
  mats.name = lit({ map: b, emissiveMap: b }); mats.mark = new T.MeshStandardMaterial({ color: '#dddcd4', roughness: .8, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -16 });
  mats.markY = mats.mark.clone(); mats.markY.color.set('#d9a21c'); mats.zast = nazvy(k, lit);
  mats.under = 1; mats.patch = new T.MeshStandardMaterial({ map: SV.tex(512, 512, (g, w, h) => { g.fillStyle = '#4b4c50'; g.fillRect(0, 0, w, h); SV.grain(g, w, h, .13, 60000, .9); SV.grain(g, w, h, .035, 260, 26) }), roughness: .86, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }); mats.under = mats.patch.clone(); mats.under.polygonOffsetFactor = -2; mats.under.polygonOffsetUnits = -2;
}
const fit = (g, t, x, y, z, w) => { do g.font = `700 ${z}px Overpass,Arial`; while (g.measureText(t).width > w && (z -= 2) > 10); g.fillText(t, x, y) };
function board(g, s, w, h) {
  if (s[0] === '|') { g.fillStyle = '#1f6b3c'; g.fillRect(0, 0, w, h); g.fillStyle = '#e2b23a'; g.textAlign = 'center'; const L = [...s.slice(1)], q = h / L.length; L.forEach((c, i) => { g.save(); g.translate(w / 2, q * (i + .55)); g.scale(4.2, 1); g.font = `800 ${q * 1.02}px Overpass,Arial`; g.fillText(c, 0, 0); g.restore() }); return }
  if (s[0] !== '>') { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = INK; g.textAlign = 'center'; const q = s.slice(1).split(/ - /); q.forEach((t, i) => fit(g, t, w / 2, h * (q.length > 1 ? .32 + i * .38 : .53), q.length > 1 ? 54 : 70, w - 50)); if (s[0] === 'E') { g.lineCap = 'butt'; line(g, RED, 15, [14, h - 14], [w - 14, 14]) } return }
  const c = s[1] === 'D' ? '#00703c' : BLUE, [ref, ...L] = s.slice(2).split('|'); g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16); g.textAlign = 'left'; const n = L.length + (ref ? 1 : 0), st = (h - 30) / Math.max(n, 2), y0 = h / 2 - st * (n - 1) / 2 + 3;
  if (ref) { g.font = `800 ${st * .62}px Overpass,Arial`; const t = ref.split(' ').slice(0, 3).join('  '), tw = g.measureText(t).width; g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(24, y0 - st * .4, tw + 18, st * .74); g.fillStyle = '#fff'; g.fillText(t, 33, y0) } g.fillStyle = '#fff'; L.forEach((t, i) => fit(g, t, 26, y0 + st * (i + (ref ? 1 : 0)), Math.min(52, st * .84), w - 128));
  g.lineCap = 'butt'; line(g, '#fff', 13, [w - 84, h / 2 + 34], [w - 42, h / 2 - 12]); poly(g, [[w - 24, h / 2 - 34], [w - 66, h / 2 - 22], [w - 36, h / 2 + 8]], '#fff');
}

// ---------- stavebné kamene ----------
// názvy zastávok majú vlastnú tabuľu písma
function nazvy(k, lit) { const n = SV.M.ZNM || [], a = SV.tex(2048 * k, 4096 * k, g => { g.scale(k, k); g.textAlign = 'center'; g.textBaseline = 'middle'; n.forEach((t, i) => { const x = i % 4 * 512, y = (i >> 2) * 64; g.fillStyle = '#1c4f9c'; g.fillRect(x, y, 512, 64); g.fillStyle = '#fff'; g.fillRect(x + 4, y + 4, 504, 56); g.fillStyle = '#1c4f9c'; g.fillRect(x + 4, y + 4, 52, 56); g.fillStyle = '#fff'; g.font = '800 40px Overpass,Arial'; g.fillText('A', x + 30, y + 35); g.fillStyle = '#14243c'; fit(g, t || 'Zastávka', x + 284, y + 35, 38, 430) }) }); return lit({ map: a, emissiveMap: a }) }
const UZ = i => { const u = i % 4 / 4, v = 1 - ((i >> 2) + 1) / 64, e = .0004; return [[u + e, v + e], [u + .25 - e, v + e], [u + .25 - e, v + 1 / 64 - e], [u + e, v + 1 / 64 - e]] };
// žltá kľukatá čiara a nápis BUS na státí autobusu, prerušovaná čiara medzi zálivom a cestou
const PIS = { B: [[0, 0, 0, 2], [0, 0, .42, .1], [0, 1, .42, 1], [0, 2, .42, 1.9], [.5, .15, .5, .85], [.5, 1.15, .5, 1.85]], U: [[0, .1, 0, 2], [.5, .1, .5, 2], [.05, 0, .45, 0]], S: [[.45, 2, .05, 2], [0, 1.9, 0, 1.1], [.05, 1, .45, 1], [.5, .9, .5, .1], [.45, 0, .05, 0]] };
function busCiary(Y, K, o) {
  const l = SV.LIFT[o.w.b] + (o.bay ? -.005 : .015), at = (s, a) => { const p = o.P(s) || [o.cx + o.fx * s, o.cz + o.fz * s, o.fx, o.fz, o.y], x = p[0] - p[3] * a, z = p[1] + p[2] * a; return [x, SV.surf(x, z, p[4] + .3) + l, z] }, cr = (b, s0, a0, s1, a1, w) => { const n = Math.max(1, Math.ceil(Math.hypot(s1 - s0, a1 - a0) / 2.5)), L = Math.hypot(s1 - s0, a1 - a0) || 1, ns = -(a1 - a0) / L * w, na = (s1 - s0) / L * w; for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n, S = q => s0 + (s1 - s0) * q, Q = q => a0 + (a1 - a0) * q; quad(b, [at(S(t) + ns, Q(t) + na), at(S(t) - ns, Q(t) - na), at(S(u) - ns, Q(u) - na), at(S(u) + ns, Q(u) + na)], UP, U0) } };
  const m = o.o, h = 1.05; for (const [s0, s1] of [[-13, -9.4], [-4.2, .6]]) { const n = Math.round((s1 - s0) / 1.2); for (let i = 0; i < n; i++) cr(Y, s0 + (s1 - s0) * i / n, m + (i % 2 ? h : -h), s0 + (s1 - s0) * (i + 1) / n, m + (i % 2 ? -h : h), .06) }
  cr(Y, -13, m - h, .6, m - h, .06); cr(Y, -13, m + h, .6, m + h, .06); [...'BUS'].forEach((c, i) => { for (const [x0, y0, x1, y1] of PIS[c]) cr(Y, -8 + y0 * 1.35, m - .95 + i * .7 + x0, -8 + y1 * 1.35, m - .95 + i * .7 + x1, .055) });
  if (o.bay) for (let s = -26; s < 13; s += 3) cr(K, s, o.hw - .18, s + 1.5, o.hw - .18, .11);
}
const quad = (b, p, n, u) => { b.tri(p[0], p[1], p[2], n, u[0], u[1], u[2]); b.tri(p[0], p[2], p[3], n, u[0], u[2], u[3]) };
const UC = c => { const q = [(c % 8 + .5) / 8, 1 - ((c >> 3) + .5) / 11]; return [q, q, q, q] };
const UQ = c => { const u = c % 8 / 8, h = 1 / 11, v = 1 - ((c >> 3) + 1) * h, e = .0006, s = .125; return [[u + e, v + e], [u + s - e, v + e], [u + s - e, v + h - e], [u + e, v + h - e]] };
const UN = i => { const u = i % 5 / 5, h = 1 / NR, v = 1 - ((i / 5 | 0) + 1) * h, e = .0008; return [[u + e, v + e], [u + .2 - e, v + e], [u + .2 - e, v + h - e], [u + e, v + h - e]] };
// kváder: stred, smer jazdy (fx, fz), polovičné rozmery vpravo, hore, dopredu
function bx(b, x, y, z, fx, fz, hr, hy, hf, c) { const P = (r, u, f) => [x - fz * r * hr + fx * f * hf, y + u * hy, z + fx * r * hr + fz * f * hf], U = UC(c); for (const s of [1, -1]) { quad(b, [P(-1, -1, s), P(1, -1, s), P(1, 1, s), P(-1, 1, s)], [fx * s, 0, fz * s], U); quad(b, [P(s, -1, -1), P(s, -1, 1), P(s, 1, 1), P(s, 1, -1)], [-fz * s, 0, fx * s], U); if (hr > .1 || hf > .1) quad(b, [P(-1, s, -1), P(1, s, -1), P(1, s, 1), P(-1, s, 1)], [0, s, 0], U) } }
// tabuľa otočená k vodičovi, ktorý ide smerom (fx, fz)
function plate(b, x, y, z, fx, fz, w, h, u, back, bu) { const P = (r, v, o) => [x - fz * r * w / 2 + fx * o, y + v * h / 2, z + fx * r * w / 2 + fz * o], q = o => [P(-1, -1, o), P(1, -1, o), P(1, 1, o), P(-1, 1, o)]; quad(b, q(-.06), [-fx, 0, -fz], u); quad(back, q(-.04), [fx, 0, fz], bu) }
const pt = (e, a, f, l) => { const x = e.x - e.fz * a + e.fx * f, z = e.z + e.fx * a + e.fz * f; return [x, SV.surf(x, z, e.y0 ?? 0) + l, z] }, UP = [0, 1, 0], U0 = [[0, 0], [0, 0], [0, 0], [0, 0]];
const mq = (b, e, l, a0, a1, f0, f1) => quad(b, [pt(e, a0, f0, l), pt(e, a1, f0, l), pt(e, a1, f1, l), pt(e, a0, f1, l)], UP, U0);
const mt = (b, e, l, ...p) => { const q = p.map(([a, f]) => pt(e, a, f, l)); b.tri(q[0], q[1], q[2], UP, U0[0], U0[0], U0[0]) };
const lift = w => SV.LIFT[w.b] + .015;

// ---------- príprava ----------
function pick(x, z, fx, fz, bd = 4.5, sv = 0) {
  let r = null; const h = SV.hash.get(SV.key(x / SV.HC | 0, z / SV.HC | 0)); if (!h) return null;
  for (let k = 0; k < h.length; k += 2) { const w = SV.ways[h[k]], i = h[k + 1]; if (sv ? w.b !== 4 || w.bay : w.b === 4) continue; const ax = w.x[i], az = w.z[i], dx = w.x[i + 1] - ax, dz = w.z[i + 1] - az, l = Math.hypot(dx, dz) || 1, c = (dx * fx + dz * fz) / l; if (Math.abs(c) < .7 || w.one && c < 0) continue; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), d = Math.hypot(x - ax - dx * t, z - az - dz * t) + (1 - Math.abs(c)) * 3; if (d < bd) { bd = d; r = { w, i, d: c > 0 ? 1 : -1 } } }
  return r;
}
function side(e, o = .8) { if (e.way && e.way.w.br) return null; const h = e.way ? e.way.w.w / 2 : 3; for (let b = 0; b < 15; b += 1.5) { const x = e.x - e.fx * b - e.fz * (h + o), z = e.z - e.fz * b + e.fx * (h + o); if (SV.near(x, z).d > .35 && !GOR.has((x | 0) * 32768 + (z | 0))) return [x, z] } return null }
function post(q, e, c) { const s = slot(q[0], q[1]), o = s.posts.find(p => Math.hypot(p.x - q[0], p.z - q[1]) < 2.4 && p.fx * e.fx + p.fz * e.fz > .85); if (o) { if (o.c.includes(c)) return; if (o.c.length < 3) o.c.push(c); else if (!s.posts.some(p => p.c.includes(c) && Math.hypot(p.x - q[0], p.z - q[1]) < 7)) s.posts.push({ x: q[0] - e.fx * 3.4, z: q[1] - e.fz * 3.4, fx: e.fx, fz: e.fz, c: [c] }) } else s.posts.push({ x: q[0], z: q[1], fx: e.fx, fz: e.fz, c: [c] }) }
const put = (e, c) => { const q = side(e); if (q) post(q, e, c) };
const cellOf = s => { if (!nameCell.has(s)) nameCell.set(s, nameCell.size); return nameCell.get(s) };
const rk = w => w.b === 5 ? 2.5 : w.obz ? 3.9 : w.b;
// Komu treba dať prednosť pri príchode po ceste w do uzla i v smere d: { v, j } hlavná cesta, rh = platí pravá ruka, volny = pripájací pruh pokračuje, netreba stáť
const VED = new Map();
function ved(w, i, d) {
  const key = w.id * 8192 + i * 2 + (d > 0 ? 1 : 0); if (VED.has(key)) return VED.get(key); let R = null; const a = SV.nodeAt(w, i) || [];
  if (!w.rb && w.b !== 0 && a.length > 2 && i - d >= 0 && i - d < w.x.length) {
    const A = [], arm = (v, i, j) => { const x = v.x[j] - v.x[i], z = v.z[j] - v.z[i], l = Math.hypot(x, z) || 1; return { v, i, j, x: x / l, z: z / l, r: rk(v), in: !v.one || j < i, out: !v.one || j > i } }; for (let k = 0; k < a.length; k += 2) { const v = SV.ways[a[k]], q = a[k + 1]; if (v.b === 4 && w.b !== 4) continue; for (const j of [q - 1, q + 1]) if (j >= 0 && j < v.x.length) A.push(arm(v, q, j)) }
    const me = A.find(m => m.v === w && m.i === i && m.j === i - d), O = A.filter(m => m !== me);
    if (me && O.length > 1) {
      const inn = O.filter(m => m.in), mn = inn.length ? inn.reduce((p, q) => q.r < p.r ? q : p) : null, out = O.filter(m => m.out);
      if (mn && mn.r < me.r - .4) R = { v: mn.v, j: mn.i };
      else if (mn) {
        let T = null; for (const p of inn) for (const q of out) if (p !== q && p.r <= me.r + .4 && q.r <= me.r + .4 && p.x * q.x + p.z * q.z < -.82 && !T) T = p;
        const st = O.some(m => m.out && m.x * me.x + m.z * me.z < -.82 && m.r <= me.r + .4);
        if (T && (!st || w.b === 5 && T.v.b !== 5)) R = { v: T.v, j: T.i }; else if (w.b === 3 && inn.some(m => m.r <= 3.4 && me.x * m.z - me.z * m.x > .5)) { const m = inn.find(m => me.x * m.z - me.z * m.x > .5); R = { v: m.v, j: m.i, rh: true } }
      }
      if (R && !R.rh && out.length === 1 && out[0].v.one && w.one) { const n = inn.reduce((s, m) => s + (m.v.one ? m.v.n : 1), w.n); if (out[0].v.n >= n) R.volny = true }
    }
  }
  VED.set(key, R); return R;
}

// Vzorky po 2,5 m pozdĺž ramena križovatky smerom von
// kraje ramena vo vzdialenosti s od uzla: [vľavo, vpravo] pri pohľade von z križovatky
const KR = (m, s) => { const w = m.w, d = Math.sign(m.j - m.i), E = SV.kraje(w, w.l[m.i] + d * s) || [-w.w / 2, w.w / 2]; return d > 0 ? E : [-E[1], -E[0]] };
function luc(m, L, pos) {
  let w = m.w, i = m.i, d = Math.sign(m.j - m.i), s = 0, nx = 0; const R = [];
  for (let g = 0; g < 60 && s < L; g++) {
    if (i + d < 0 || i + d >= w.x.length) { const a = SV.nodeAt(w, i) || []; if (a.length !== 4) break; const k = SV.ways[a[0]] === w ? 2 : 0, v = SV.ways[a[k]]; if (v === w || v.b > 2 && v.b !== 5) break; w = v; i = a[k + 1]; d = i === 0 ? 1 : -1; if (i + d < 0 || i + d >= w.x.length) break }
    const dx = w.x[i + d] - w.x[i], dz = w.z[i + d] - w.z[i], l = Math.hypot(dx, dz) || .01; for (; nx <= s + l && nx <= L; nx += 2.5) { const t = (nx - s) / l; R.push({ x: w.x[i] + dx * t, z: w.z[i] + dz * t, y: w.y[i] + (w.y[i + d] - w.y[i]) * t, fx: dx / l, fz: dz / l, h: w.w / 2, w }); if (pos && w.tr) { const E = SV.kraje(w, w.l[i] + (w.l[i + d] - w.l[i]) * t); if (E) { const r = R[R.length - 1], c = (E[0] + E[1]) / 2 * d; r.x -= r.fz * c; r.z += r.fx * c; r.h = (E[1] - E[0]) / 2 } } } s += l; i += d
  }
  for (let k = 1; k < R.length - 1; k++) { const a = R[k - 1], b = R[k + 1], x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1; R[k].fx = x / l; R[k].fz = z / l } return R;
}
const GOR = new Set(), sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
function klin(x, z, arms) {
  const l = Math.min(...arms.map(m => SV.LIFT[m.w.b])) - .014, Q = [], H = [], E = []; let P;
  if (arms.length === 2) { const [a, b] = arms[0].w.w < arms[1].w.w ? arms : [arms[1], arms[0]], e = (b.w.w - a.w.w) / 2; if (a.w.tr || b.w.tr || e < .5 || a.x * b.x + a.z * b.z > -.8) return false; const R = luc(a, 18); R.forEach((r, k) => { const o = r.h + e * (1 - sm(k * 2.5 / 17)); Q.push([[r.x + r.fz * o, r.z - r.fx * o, r.y], [r.x - r.fz * o, r.z + r.fx * o, r.y]]) }) }
  else {
    let S = null; for (const m of arms) { const O = arms.filter(q => q !== m); if (O.every(q => q.x * m.x + q.z * m.z < -.45) && O.every(q => O.every(r => r.x * q.x + r.z * q.z > .55))) S = m } if (!S) return false; P = arms.filter(m => m !== S); if (P.length !== 2) return false;
    let [A, B] = P; if (A.x * B.z - A.z * B.x < 0) [A, B] = [B, A]; const La = luc(A, 75, 1), Lb = luc(B, 75, 1), PT = A.w.tr || B.w.tr ? 0 : 1, n = Math.min(La.length, Lb.length), hS = S.w.w / 2; let stop = 0;
    for (let k = 0; k < n; k++) {
      const a = La[k], b = Lb[k], ea = PT * Math.max(0, hS - a.h) * (1 - sm(k * 2.5 / 17)), eb = PT * Math.max(0, hS - b.h) * (1 - sm(k * 2.5 / 17)), g = (b.x + b.fz * b.h - a.x + a.fz * a.h) * -a.fz + (b.z - b.fx * b.h - a.z - a.fx * a.h) * a.fx; if (Math.abs(a.y - b.y) > .7 || g > 4.4) { if (k * 2.5 > 17) break; stop = 1 }
      const oa = [a.x + a.fz * (a.h + ea), a.z - a.fx * (a.h + ea), a.y], ob = [b.x - b.fz * (b.h + eb), b.z + b.fx * (b.h + eb), b.y]; Q.push([oa, ob]); if (stop) break;
      if (g > .35) H.push([[a.x - a.fz * (a.h - .12), a.z + a.fx * (a.h - .12), a.y], [b.x + b.fz * (b.h - .12), b.z - b.fx * (b.h - .12), b.y], g]);
      if (g > .2) for (let t = 0; t <= g; t += .7) GOR.add(((a.x - a.fz * (a.h + t)) | 0) * 32768 + ((a.z + a.fx * (a.h + t)) | 0));
    }
  }
  if (P && P[0].w.b % 5 && P[1].w.b % 5 && P[0].inn !== P[1].inn) { const h = H.find(h => h[2] > 1.3); if (h) { const k = H.indexOf(h), n = H[k + 1] || H[k - 1]; let fx = n[0][0] + n[1][0] - h[0][0] - h[1][0], fz = n[0][2] + n[1][2] - h[0][2] - h[1][2]; if (n === H[k - 1]) { fx = -fx; fz = -fz } const f = Math.hypot(fx, fz) || 1; post([(h[0][0] + h[1][0]) / 2, (h[0][2] + h[1][2]) / 2], { fx: fx / f, fz: fz / f }, KEEPR) } }
  if (Q.length > 1) slot(x, z).klin.push({ Q, H, l }); return true;
}
// Zaoblené rohy medzi susednými ramenami: vejár z rohu na oblúk
function obluky(x, z, y, arms, l) {
  const A = arms.map(m => { const L = luc(m, 9), e = L[L.length - 1] || { x: x + m.x, z: z + m.z }; let dx = e.x - x, dz = e.z - z, q = Math.hypot(dx, dz); if (q < 1) { dx = m.x; dz = m.z; q = 1 } return { m, x: dx / q, z: dz / q, a: Math.atan2(dz, dx), h: KR(m, Math.min(6, m.l)), r: rk(m.w) } }).sort((p, q) => p.a - q.a), R = [];
  if (A.length > 1) A.forEach((a, k) => {
    const b = A[(k + 1) % A.length]; let th = b.a - a.a; if (th <= 0) th += 2 * Math.PI; if (th < .5 || th > 2.65) return; const mr = Math.max(a.r, b.r), sn = Math.sin(th), hf = th / 2, i = .38, ha = a.h[1] - i, hb = -b.h[0] - i; let r = mr <= 2.5 ? 10 : mr < 4 ? 6.5 : 3.6, t = r / Math.tan(hf); if (t > 15) { t = 15; r = t * Math.tan(hf) }
    // roh vnútri asfaltu a dotykové body na krajoch ciest
    const cx = x + (a.x * hb + b.x * ha) / sn, cz = z + (a.z * hb + b.z * ha) / sn, bx = a.x + b.x, bz = a.z + b.z, bl = Math.hypot(bx, bz) || 1, q = r / Math.sin(hf), ox = cx + bx / bl * q, oz = cz + bz / bl * q, a0 = Math.atan2(cz + a.z * t - oz, cx + a.x * t - ox); let da = Math.atan2(cz + b.z * t - oz, cx + b.x * t - ox) - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const n = r > 5 ? 8 : 5, P = []; for (let k = 0; k <= n; k++) { const g = a0 + da * k / n; P.push([ox + Math.cos(g) * r, oz + Math.sin(g) * r, Math.cos(g), Math.sin(g)]) } R.push({ c: [cx, cz], P, b: mr <= 2.5 && !a.m.w.vk && !b.m.w.vk });
    for (const p of P) for (let f = .2; f <= 1.01; f += .2) GOR.add(((cx + (p[0] - cx) * f) | 0) * 32768 + ((cz + (p[1] - cz) * f) | 0));
  });
  if (R.length) slot(x, z).obl.push({ y, l, R });
}
// ---------- obmedzenia z OpenStreetMap (mapa.json: DZ) ----------
const smer = h => [Math.sin(h * Math.PI / 180), Math.cos(h * Math.PI / 180)], OBM = new Map(), okey = (w, i, d) => w.id * 8192 + i * 2 + (d > 0 ? 1 : 0), VJ = [];
// vlastnosti ciest a zákazy odbočenia; musí bežať skôr, než sa ráta prednosť
function obmedz() {
  const D = SV.M.DZ, u = SV.M.u; if (!D) return;
  for (const [k, v, ...L] of D.F) { const W = new Set(); for (let j = 0; j < L.length; j += 3) { const [fx, fz] = smer(L[j + 2]), p = pick(L[j] * u, L[j + 1] * u, fx, fz, 1.8); if (p) W.add(p.w) } for (const w of W) { if (k === 1) { w.obz = 1; w.sp = v } else if (k === 2) { w.zn = v; w.sp = v } else w[[0, 0, 0, 'zv', 'hz', 'hd', 'mt', 'vy', 'nov', 'od'][k]] = v || 1 } }
  for (const [k, a, b, h, t] of D.R) {
    const x = a * u, z = b * u, [fx, fz] = smer(h), p = pick(x - fx * 2, z - fz * 2, fx, fz, 2.5); if (!p) continue; let i = p.d > 0 ? p.i + 1 : p.i; if (Math.hypot(p.w.x[i] - x, p.w.z[i] - z) > 3) continue;
    if (t >= 0) { const [tx, tz] = smer(t), q = okey(p.w, i, p.d); if (!OBM.has(q)) OBM.set(q, []); OBM.get(q).push({ k, x: tx, z: tz }) } VJ.push({ k, w: p.w, i, d: p.d, x: p.w.x[i], z: p.w.z[i], fx, fz });
  }
  for (const [a, b, t] of D.B) { const x = a * u, z = b * u, h = SV.near(x, z), w = h.w, i = h.i; if (!w || h.c > 2.5 || w.bay) continue; const dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], l = Math.hypot(dx, dz) || 1, s = Math.max(0, Math.min(l, ((x - w.x[i]) * dx + (z - w.z[i]) * dz) / l)), e = { t, x: w.x[i] + dx / l * s, z: w.z[i] + dz / l * s, fx: dx / l, fz: dz / l, y0: w.y[i] + .5, w, h: w.w / 2 - .15 }; (w.hr = w.hr || []).push({ d: w.l[i] + s, t }); slot(e.x, e.z).hrb.push(e); const c = SV.key(e.x / 8 | 0, e.z / 8 | 0); for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const c = SV.key((e.x / 8 | 0) + p, (e.z / 8 | 0) + q); if (!HRB.has(c)) HRB.set(c, []); HRB.get(c).push(e) } }
  // cesty bez údaja o rýchlosti: v obci 50, mimo nej 90, medzi dvoma rovnakými úsekmi to isté
  const obec = w => { let n = 0, t = 0; for (let i = 0; i < w.x.length; i++) { const nx = w.nx[i] * 16, nz = w.nz[i] * 16; n++; if (SV.cls(w.x[i], w.z[i]) === 3 || SV.cls(w.x[i] + nx, w.z[i] + nz) === 3 || SV.cls(w.x[i] - nx, w.z[i] - nz) === 3) t++ } return t * 2 >= n };
  const N = []; for (const P of tahy()) { const W = []; for (const p of P) if (W[W.length - 1] !== p.w) W.push(p.w); W.forEach((w, i) => { if (w.sp || w.b < 1 || w.b > 2) return; let a = 0, b = 0; for (let k = i - 1; k >= 0 && !a; k--) a = W[k].sp; for (let k = i + 1; k < W.length && !b; k++) b = W[k].sp; N.push([w, a === b && a && w.l[w.l.length - 1] < 400 ? a : obec(w) ? 50 : 90]) }) } for (const [w, v] of N) w.sp = v;
}
const HRB = new Map();
// výška spomaľovača pod kolesom
function hrb(x, z) { const L = HRB.get(SV.key(x / 8 | 0, z / 8 | 0)); if (!L) return 0; for (const e of L) { const dx = x - e.x, dz = z - e.z, f = Math.abs(dx * e.fx + dz * e.fz), m = e.t ? 2 : .16, r = e.t ? .9 : .3; if (f < m + r && Math.abs(dz * e.fx - dx * e.fz) < e.h) return (e.t ? .09 : .055) * (f < m ? 1 : 1 - (f - m) / r) } return 0 }
// Smie sa z cesty w v uzle i odbočiť smerom (dx, dz)?
const smie = (w, i, d, dx, dz) => { const L = OBM.get(okey(w, i, d)); if (L) for (const r of L) { if (r.k === 3) continue; const c = dx * r.x + dz * r.z; if (r.k < 4 ? c > .92 : c < .8) return false } return true }, maZakaz = (w, i, d) => OBM.has(okey(w, i, d));
// Smie auto c na cestu v?
const zakaz = (v, c) => !!(v.zv || c.big && (v.mt && v.mt < (c.id === 'bus' ? 120 : 180) || v.vy && v.vy < 38 || (v.hz || v.hd) && c.id !== 'bus'));
// o r metrov späť po ceste, proti smeru jazdy
function spat(x, z, fx, fz, r) { let g = 0, W = null; while (g < r) { const p = pick(x, z, fx, fz, 6); if (!p) break; const w = p.w, i = p.i, dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], l = Math.hypot(dx, dz) || 1, t = ((x - w.x[i]) * dx + (z - w.z[i]) * dz) / l / l; fx = dx / l * p.d; fz = dz / l * p.d; W = { x: w.x[i] + dx * t, z: w.z[i] + dz * t, fx, fz, way: p, g }; const s = Math.min(6, r - g + .01); x = W.x - fx * s; z = W.z - fz * s; g += s } return W }
// Súvislé ťahy ciest rovnakej triedy cez križovatky
function tahy() {
  const used = new Set(), R = [], dal = (w, d) => { const i = d > 0 ? w.x.length - 1 : 0, a = SV.nodeAt(w, i) || [], ax = w.x[i] - w.x[i - d], az = w.z[i] - w.z[i - d], l = Math.hypot(ax, az) || 1; let b = .75, r = null; for (let k = 0; k < a.length; k += 2) { const v = SV.ways[a[k]], q = a[k + 1], m = v.x.length - 1; if (v === w || used.has(v) || v.b === 4 || v.rb || v.one !== w.one || Math.abs(rk(v) - rk(w)) > 1.1) continue; if (q !== 0 && q !== m) continue; const e = q === 0 ? 1 : -1; if (v.one && e !== d) continue; const bx = v.x[q + e] - v.x[q], bz = v.z[q + e] - v.z[q], c = (ax * bx + az * bz) / l / (Math.hypot(bx, bz) || 1) - Math.abs(rk(v) - rk(w)) * .1; if (c > b) { b = c; r = [v, e] } } return r };
  for (const w of SV.ways) {
    if (used.has(w) || w.b === 4 || w.rb) continue; used.add(w); const L = [[w, 1]]; for (let g = 0; g < 400; g++) { const [v, d] = L[L.length - 1], n = dal(v, d); if (!n) break; used.add(n[0]); L.push(n) } for (let g = 0; g < 400; g++) { const [v, d] = L[0], n = dal(v, -d); if (!n) break; used.add(n[0]); L.unshift([n[0], -n[1]]) }
    for (const o of w.one ? [1] : [1, -1]) { const Q = o > 0 ? L : [...L].reverse().map(([v, d]) => [v, -d]), P = []; let s = 0; for (const [v, d] of Q) { const m = v.x.length; for (let k = 0; k < m; k++) { const i = d > 0 ? k : m - 1 - k, x = v.x[i], z = v.z[i], p = P[P.length - 1]; if (p && Math.hypot(p.x - x, p.z - z) < .4) { if (k === 0) { p.w = v; p.i = i } continue } if (p) s += Math.hypot(p.x - x, p.z - z); const a = SV.nodeAt(v, i) || []; let n = 0; for (let q = 0; q < a.length; q += 2) { const c = SV.ways[a[q]], j = a[q + 1]; if (c.b !== 4) n += (j > 0) + (j < c.x.length - 1) } P.push({ x, z, s, w: v, i, n }) } } if (P.length > 1) R.push(P) }
  }
  return R;
}
const naTahu = (P, s) => { let a = 0, b = P.length - 1; if (s < 0 || s > P[b].s) return null; while (b - a > 1) { const m = a + b >> 1; if (P[m].s <= s) a = m; else b = m } const p = P[a], q = P[b], l = q.s - p.s || 1, t = (s - p.s) / l; return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, fx: (q.x - p.x) / l, fz: (q.z - p.z) / l, way: { w: p.w } } };
// Doplnenie chýbajúcich značiek
function dopln(E, find, al) {
  const D = SV.M.DZ, u = SV.M.u, CNT = {}, SEEN = []; if (!D) return CNT;
  const daj = (n, e, c, r = 0) => { if (!e) return; if (r && SEEN.some(o => o[4] === c && Math.hypot(o[0] - e.x, o[1] - e.z) < r && o[2] * e.fx + o[3] * e.fz > .5)) return; SEEN.push([e.x, e.z, e.fx, e.fz, c]); CNT[n] = (CNT[n] || 0) + 1; put(e, c) };
  // odbočenia
  for (const v of VJ) { const c = [NOLEFT, NORIGHT, 0, NOUT, ONLYS, ONLYR, ONLYL][v.k]; if (!c) continue; const a = SV.nodeAt(v.w, v.i) || []; let mw = 0; for (let k = 0; k < a.length; k += 2) if (SV.ways[a[k]] !== v.w) mw = Math.max(mw, SV.ways[a[k]].w); const i = v.i, d = v.d, w = v.w, l = Math.abs(w.l[i] - w.l[i - d]) || 1, fx = (w.x[i] - w.x[i - d]) / l, fz = (w.z[i] - w.z[i - d]) / l, bk = Math.min(mw / 2 + 1.6, l * .9); daj('odbočenie', { x: v.x - fx * bk, z: v.z - fz * bk, fx, fz, way: { w } }, c, 14) }
  // zóny a zákazy: značka na začiatku úseku, pri zóne aj koniec
  const zona = (n, f, on, off) => { for (const a of SV.nodes.values()) { if (a.length < 4) continue; const A = []; let mw = 0; for (let k = 0; k < a.length; k += 2) { const w = SV.ways[a[k]], i = a[k + 1]; if (w.b === 4) continue; mw = Math.max(mw, w.w); for (const j of [i - 1, i + 1]) if (j >= 0 && j < w.x.length) { const dx = w.x[j] - w.x[i], dz = w.z[j] - w.z[i], l = Math.hypot(dx, dz) || 1; A.push({ w, x: dx / l, z: dz / l, l, X: w.x[i], Z: w.z[i], in: !w.one || j < i, out: !w.one || j > i, v: f(w) }) } }
    for (const m of A) if (m.v && A.some(o => o.v !== m.v)) { const b = Math.min(mw / 2 + 3, m.l * .9), e = { x: m.X + m.x * b, z: m.Z + m.z * b, way: { w: m.w } }; if (m.out) for (const c of on(m.v)) daj(n, { ...e, fx: m.x, fz: m.z }, c, 12); if (off && m.in) daj(n + ' koniec', { ...e, fx: -m.x, fz: -m.z }, off(m.v), 12) } } };
  zona('obytná zóna', w => w.obz, () => [LIVE], () => LIVEEND); zona('zóna', w => w.zn, v => [zonC(v, 0)], v => zonC(v, 1)); zona('zákaz vjazdu', w => w.zv, () => [NOVEH]); zona('nákladné', w => w.hz ? 1 : w.hd ? 2 : 0, v => v > 1 ? [PLATE, NOTRUCK] : [NOTRUCK]); zona('hmotnosť', w => w.mt, v => [cela('t' + v, g => { disc(g, 124, '#fff'); disc(g, 120, RED); disc(g, 92, '#fff'); g.fillStyle = INK; g.font = '800 74px Overpass,Arial'; g.fillText(String(v / 10).replace('.', ',') + ' t', 128, 136) })]); zona('výška', w => w.vy, v => [cela('m' + v, g => { disc(g, 124, '#fff'); disc(g, 120, RED); disc(g, 92, '#fff'); g.fillStyle = INK; g.font = '800 58px Overpass,Arial'; g.fillText(String(v / 10).replace('.', ',') + ' m', 128, 134); poly(g, [[128, 92], [104, 52], [152, 52]], INK); poly(g, [[128, 168], [104, 208], [152, 208]], INK) })]); zona('predbiehanie', w => w.nov, () => [NOOVER], () => ENDOVER); zona('odporúčaná', w => w.od, v => [cela('o' + v, g => { g.fillStyle = '#fff'; g.fillRect(6, 6, 244, 244); g.fillStyle = BLUE; g.fillRect(13, 13, 230, 230); g.fillStyle = '#fff'; g.font = '800 140px Overpass,Arial'; g.fillText(v, 128, 138) })]);
  // rýchlosť a zákruty po ťahoch
  const RY = [], koniec = v => cela('k' + v, g => { disc(g, 124, INK); disc(g, 119, '#fff'); g.fillStyle = '#8a8f94'; g.font = '800 116px Overpass,Arial'; g.fillText(v, 128, 138); for (let i = -2; i < 3; i++) line(g, INK, 7, [196 + i * 11, 44 + i * 11], [44 + i * 11, 196 + i * 11]) });
  for (const P of tahy()) {
    let sp = 0, last = -1e9; const n = P.length - 1, len = P[n].s;
    for (let k = 0; k < n; k++) {
      const w = P[k].w, v = w.sp; if (!v || w.obz || w.zn) { sp = v; continue } const kr = P[k].n > 2; let c = 0;
      if (v !== sp) { let j = k; while (j < n && P[j].w.sp === v) j++; if (P[j].s - P[k].s < 45) continue; c = !sp ? v !== 50 && v < 90 ? 1 : 0 : v < sp ? 1 : v === 50 || v === 90 || v === 130 ? 2 : 1 } else if (kr && v !== 50 && v < 90 && w.b < 3 && P[k].s - last > 180) c = 1;
      const o = sp; sp = v; if (!c || c === 1 && !SPEED[v]) continue; const e = naTahu(P, Math.min(len - 1, P[k].s + (kr ? 11 : 3))); if (!e) continue; last = P[k].s;
      if (find(e.x, e.z, 49, q => (q.k === 6 && q.v === v || q.k === 4 && v === 50 || q.k === 5 && v >= 90) && al(q, e, .5)) || RY.some(q => q[4] === v && Math.hypot(q[0] - e.x, q[1] - e.z) < 60 && q[2] * e.fx + q[3] * e.fz > .5)) continue; RY.push([e.x, e.z, e.fx, e.fz, v]); daj(c > 1 ? 'koniec rýchlosti' : 'rýchlosť', e, c > 1 ? koniec(o) : SPEED[v]);
    }
    if (len < 160) continue; const H = [], m = len / 5 | 0; for (let i = 0; i < m; i++) { const a = naTahu(P, i * 5), b = naTahu(P, i * 5 + 5); H.push(a && b ? Math.atan2(b.x - a.x, b.z - a.z) : 0) } const df = i => { const q = H[i + 1] - H[i]; return Math.atan2(Math.sin(q), Math.cos(q)) }, Z = [];
    for (let i = 0; i < m - 11; i++) { let t = 0; for (let j = 0; j < 10; j++) t += df(i + j); if (Math.abs(t) < .6) continue; let a = i, b = i + 10, g = Math.sign(t), T = t; while (b < m - 2 && df(b) * g > .012) T += df(b++); while (a < b && df(a) * g < .02) a++; const w = naTahu(P, a * 5).way.w; if (w.b > 0 && w.b < 3 && w.sp >= 60) Z.push({ a: a * 5, b: b * 5, g, T: Math.abs(T) }); i = b }
    for (let i = 0; i < Z.length; i++) { const q = Z[i], r = Z[i + 1], pr = Z[i - 1]; if (!(pr && q.a - pr.b < 110) && q.a > 55) { const e = naTahu(P, Math.max(10, q.a - 110)), dv = r && r.a - q.b < 110; daj('zákruta', e, dv ? (q.g < 0 ? DVAR : DVAL) : q.g < 0 ? ZAKR : ZAKL, 70) }
      if (q.T > .75) for (let k = -1; k < 2; k++) { const s = (q.a + q.b) / 2 + k * 9 + 4, e = naTahu(P, s), f = naTahu(P, Math.max(0, s - 22)); if (!e || !f || e.way.w.br) continue; const o = (e.way.w.w / 2 + 1.7) * (q.g < 0 ? -1 : 1), x = e.x - e.fz * o, z = e.z + e.fx * o; if (SV.near(x, z).d < .6 || slot(x, z).posts.some(p => Math.hypot(p.x - x, p.z - z) < 4)) continue; const lx = e.x - f.x, lz = e.z - f.z, l = Math.hypot(lx, lz) || 1; post([x, z], { fx: lx / l, fz: lz / l }, q.g < 0 ? CHR : CHL); CNT['vodiace tabule'] = (CNT['vodiace tabule'] || 0) + 1 } }
  }
  // priecestia, semafory mimo obce, spomaľovače
  for (const c of VLAK.X) for (const p of c.posts) if (p.w.b < 4) { const e = spat(p.x + p.fz * p.o, p.z - p.fx * p.o, p.fx, p.fz, p.w.b < 3 ? 100 : 60); if (e && e.g > 30) daj('priecestie', e, c.typ === 2 ? ZAVORY : VLACIK, 60) }
  for (const e of E) if (e.k === 0 && e.way.w.sp >= 60) { const q = spat(e.x, e.z, e.fx, e.fz, 130); if (q && q.g > 70) daj('semafor', q, SEMAF, 90) }
  for (const s of slots.values()) for (const h of s.hrb) if (h.w.b !== 4) for (const d of h.w.one ? [1] : [1, -1]) { const q = spat(h.x, h.z, h.fx * d, h.fz * d, 22); if (q && q.g > 8) daj('spomaľovač', q, HRBY, 70) }
  // účelové cesty a parkoviská
  for (const [k, a, b, h] of D.S) { const [fx, fz] = smer(h), e = { k, x: a * u, z: b * u, fx, fz, so: 1, key: a * 65536 + b }; e.way = pick(e.x - fx, e.z - fz, fx, fz, 3, 1) || pick(e.x, e.z, fx, fz, 3, 1); if (!e.way) continue; slot(e.x, e.z).marks.push(e); if (k > 1) { daj('účelové', e, k === 2 ? STOP : YIELD); if (!stopAt.has(e.key)) stopAt.set(e.key, []); stopAt.get(e.key).push(e) } }
  for (const [a, b, h] of D.K) { const [fx, fz] = smer(h); daj('parkovisko', { x: a * u - fx, z: b * u - fz, fx, fz }, PARK) }
  return CNT;
}let CNT = null;
function init(scene, low) {
  obmedz();
  const M = SV.M, u = M.u, E = [], grid = new Map(), gk = (x, z) => SV.key(x / 50 | 0, z / 50 | 0), idx = e => { const k = gk(e.x, e.z); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(e) };
  const find = (x, z, r, f) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const a = grid.get(SV.key((x / 50 | 0) + i, (z / 50 | 0) + j)); if (a) for (const e of a) if (Math.hypot(e.x - x, e.z - z) < r && f(e)) return e } return null };
  for (const [k, a, b, h, v, o] of M.T) { const r = h * Math.PI / 180, e = { k, x: a * u, z: b * u, fx: Math.sin(r), fz: Math.cos(r), v, o, key: a * 65536 + b, so: 1 }; if (k === 16) { e.x += e.fx * 8; e.z += e.fz * 8 } if (!o) { e.way = pick(e.x - e.fx * 2.5, e.z - e.fz * 2.5, e.fx, e.fz) || pick(e.x, e.z, e.fx, e.fz); if (!e.way) continue } else if (!k) continue; E.push(e); idx(e) }
  const al = (e, o, c = .6) => e.fx * o.fx + e.fz * o.fz > c, extra = [], hlav = [], hl2 = [], tvary = [];
  // križovatky: čistý asfalt bez čiar, značky na vedľajších cestách a kruháčoch
  for (const a of SV.nodes.values()) {
    if (a.length < 4) continue; const arms = []; let mw = 0, mr = 9, ring = false, lined = false;
    for (let k = 0; k < a.length; k += 2) { const w = SV.ways[a[k]], i = a[k + 1]; mw = Math.max(mw, w.w); mr = Math.min(mr, rk(w)); ring = ring || w.rb; lined = lined || w.b !== 3; for (const j of [i - 1, i + 1]) if (j >= 0 && j < w.x.length) { const dx = w.x[j] - w.x[i], dz = w.z[j] - w.z[i], l = Math.hypot(dx, dz) || 1; arms.push({ w, x: dx / l, z: dz / l, l, i, j, inn: !w.one || j < i }) } }
    if (!lined) continue; const w0 = SV.ways[a[0]], x = w0.x[a[1]], z = w0.z[a[1]], vel = arms.filter(m => m.w.b !== 4); if (vel.length < 4 && vel.length > 1 && !ring && vel.every(m => m.w.b !== 3) && klin(x, z, vel) && vel.length === arms.length) { if (arms.length < 3) continue } else if (arms.length < 3) continue; else slot(x, z).patch.push({ x, z, y: w0.y[a[1]] + .3, arms, r: Math.max(...vel.map(m => { const E = KR(m, 0); return Math.min(-E[0], E[1]) }), 1.6) - .25, l: SV.LIFT[arms.reduce((p, q) => SV.LIFT[q.w.b] > SV.LIFT[p] ? q.w.b : p, 3)] });
    if (!ring || arms.some(m => !m.w.rb)) obluky(x, z, w0.y[a[1]] + .3, arms, SV.LIFT[arms.reduce((p, q) => SV.LIFT[q.w.b] > SV.LIFT[p] ? q.w.b : p, 3)]);
    let vv = 0; for (const m of arms) { const V = !m.w.rb && ved(m.w, m.i, m.i - m.j); if (!m.inn || m.w.rb || !(ring || V && !V.rh) || m.w.obz && !ring) continue; if (m.w.b <= 2 || m.w.b === 3) vv = Math.max(vv, m.w.b <= 2 || m.w.b === 5 ? 2 : 1); const f = { fx: -m.x, fz: -m.z }, bk = Math.min(mw / 2 + 1.3, m.l * .95), e = { k: 3, x: x + m.x * bk, z: z + m.z * bk, ...f, so: 0, way: { w: m.w }, auto: 1 }, t = find(x, z, 38, o => (o.k === 0 || o.k === 2 || o.k === 3) && !o.o && al(o, f)); if (ring) { put(t && t.k ? t : e, YIELD); put(t && t.k ? t : e, ROUND) } if (!t) extra.push(e) }
    const r0 = Math.min(...vel.map(m => rk(m.w))), H2 = vel.filter(m => rk(m.w) === r0), ohyb = !ring && vv && r0 <= 2 && vel.length > 2 && H2.length === 2 && H2.every(m => !m.w.one && m.inn) && H2[0].x * H2[1].x + H2[0].z * H2[1].z > -.8, tab = m => { const o = H2[0] === m ? H2[1] : H2[0]; return -m.x * o.z + m.z * o.x > 0 ? PR : PL };
    if (ohyb) for (const m of vel) if (m.inn && !H2.includes(m) && m.w.b < 4) { const st = H2.find(o => o.x * m.x + o.z * m.z < -.75), o = H2.find(o => o !== st); if (st && o && m.l > 4) { const bk = Math.min(mw / 2 + 1.3, m.l * .95), c = -m.x * o.z + m.z * o.x > 0 ? PYR : PYL; tvary.push([{ x: x + m.x * bk, z: z + m.z * bk, fx: -m.x, fz: -m.z, way: { w: m.w } }, c]) } }
    if (!ring) for (const m of vel) if (m.w.one && !m.w.rb && m.w.b > 1 && m.w.b < 4 && m.l > 3 && vel.some(o => !o.w.one)) { const bk = Math.min(mw / 2 + 4, m.l * .9), out = { x: x + m.x * bk, z: z + m.z * bk, fx: m.x, fz: m.z, way: { w: m.w } }; if (find(out.x, out.z, 26, o => o.k === 10 && al(o, out))) continue; tvary.push([out, m.inn ? NOENT : ONEW]) }
    if (vv && !ring) for (const m of arms) if (m.inn && (m.w.b === 1 || m.w.b === 2) && !ved(m.w, m.i, m.i - m.j)) hlav.push({ m, x, z, vv, tab: ohyb && H2.includes(m) ? tab(m) : 0 });
  }
  // hlavná cesta: značka pred križovatkou, v rade blízkych križovatiek len raz
  hlav.sort((a, b) => !!b.tab - !!a.tab || b.vv - a.vv); for (const { m, x, z, vv, tab } of hlav) { let i = m.i, d = Math.sign(m.j - m.i), r = vv > 1 ? 32 : 24, X = x, Z = z, w = m.w; while (r > 0 && i + d >= 0 && i + d < w.x.length) { const dx = w.x[i + d] - w.x[i], dz = w.z[i + d] - w.z[i], l = Math.hypot(dx, dz) || 1, t = Math.min(1, r / l); X = w.x[i] + dx * t; Z = w.z[i] + dz * t; r -= l; i += d } const e = { k: 9, x: X, z: Z, fx: -m.x, fz: -m.z, so: 0, way: { w } }; if (tab) { const t = find(X, Z, 49, o => o.k === 9 && al(o, e, .5)); if (t) { tvary.push([t, tab]); continue } if (!hl2.some(o => al(o, e, .5) && Math.hypot(o.x - X, o.z - Z) < 40)) { hl2.push(e); extra.push(e); tvary.push([e, tab]) } continue } if (find(X, Z, 49, o => (o.k === 9 || o.k === 0 || o.k === 2 || o.k === 3) && al(o, e, .5)) || hl2.some(o => al(o, e, .5) && Math.hypot(o.x - X, o.z - Z) < (vv > 1 ? 90 : 260))) continue; hl2.push(e); extra.push(e) }
  // svetelné križovatky: skupiny a dve fázy
  const S = E.filter(e => e.k === 0), g = S.map((_, i) => i), root = i => g[i] === i ? i : g[i] = root(g[i]); S.forEach((a, i) => S.forEach((b, j) => { if (j < i && Math.hypot(a.x - b.x, a.z - b.z) < 55) g[root(i)] = root(j) })); const G = new Map(); S.forEach((e, i) => { const r = root(i); if (!G.has(r)) G.set(r, []); G.get(r).push(e) });
  for (const L of G.values()) { const m = L.reduce((a, b) => rk(b.way.w) < rk(a.way.w) || b.way.w.n > a.way.w.n && rk(b.way.w) === rk(a.way.w) ? b : a); let two = false; for (const e of L) { e.ph = Math.abs(e.fx * m.fx + e.fz * m.fz) > .7 ? 0 : 1; two = two || e.ph } for (const e of L) { e.two = two; e.off = (m.x * .37 + m.z * .21) % 39 } }
  const zeb = (e) => { const o = find(e.x, e.z, 9, q => q.k === 1 && Math.abs(q.fx * e.fx + q.fz * e.fz) > .6); if (o) { const a = (o.x - e.x) * e.fx + (o.z - e.z) * e.fz; if (a > -8 && a < 5) e.so = Math.max(1, 3.3 - a) } };
  const dirSeen = [];
  for (const e of E.concat(extra)) {
    const w = e.way && e.way.w, s = slot(e.x, e.z); if (e.k === 0 || (e.k === 2 || e.k === 3) && !e.auto) zeb(e);
    if (e.k === 0) { if (!stopAt.has(e.key)) stopAt.set(e.key, []); stopAt.get(e.key).push(e); e.s = -1; e.q = side(e, .7) || [e.x - e.fz * (w.w / 2 + .7), e.z + e.fx * (w.w / 2 + .7)]; const nl = w.one ? w.n : w.n >> 1; e.arm = nl > 1 || w.b < 2 ? (w.one ? w.w / 2 : w.w / 4) + .7 : 0; e.y = SV.hAt(e.q[0], e.q[1]); sigs.push(e); slot(e.q[0], e.q[1]).poles.push(e); s.marks.push(e) }
    else if (e.k === 1) { s.marks.push(e); put(e, CROSS); if (!w.one) put({ ...e, fx: -e.fx, fz: -e.fz }, CROSS) }
    else if (e.k === 2 || e.k === 3) {
      if (e.o) { post(SV.near(e.x, e.z).d > .3 ? [e.x, e.z] : side({ ...e, way: null }) || [e.x, e.z], e, e.k === 2 ? STOP : YIELD); continue } put(e, e.k === 2 ? STOP : YIELD); s.marks.push(e);
      if (!e.auto && !find(e.x, e.z, 45, o => o.k === 0 && al(o, e))) { if (!stopAt.has(e.key)) stopAt.set(e.key, []); stopAt.get(e.key).push(e) }
    }
    else if (e.k === 4 || e.k === 5) { const q = side(e, 1.5); if (q) slot(q[0], q[1]).names.push({ x: q[0], z: q[1], fx: e.fx, fz: e.fz, w: 2.3, h: 1, y: 1.95, i: cellOf((e.k === 4 ? 'T' : 'E') + M.TN[e.v]) }) }
    else if (e.k === 6) { if (SPEED[e.v]) put(e, SPEED[e.v]) }
    else if (e.k === 7) continue;
    else if (e.k === 16) { const t = M.TN[e.v]; if (dirSeen.some(o => o.v === e.v && al(o, e, .3) && Math.hypot(o.x - e.x, o.z - e.z) < 220)) continue; const q = side(e, 2.3); if (!q) continue; const u = dirSeen.filter(o => al(o, e, .7) && Math.hypot(o.bx - q[0], o.bz - q[1]) < 14); if (u.length > 1) continue; if (u.length) { q[0] = u[0].bx; q[1] = u[0].bz; e.fx = u[0].fx; e.fz = u[0].fz } e.bx = q[0]; e.bz = q[1]; dirSeen.push(e); slot(q[0], q[1]).names.push({ x: q[0], z: q[1], fx: e.fx, fz: e.fz, w: 3.5, h: 1.52, y: 2.9 + u.length * 1.6, i: cellOf(t) }) }
    else if (e.k === 17) { s.marks.push(e); (w.tl = w.tl || {})[e.way.d] = [e.v & 7, e.v >> 3] }
    else { const c = { 9: MAIN, 10: NOENT, 12: NOSTOP, 13: NORIGHT, 14: KIDS, 15: RAIL, 18: WARN }[e.k]; if (c === undefined || c === RAIL && VLAK.X.some(q => Math.hypot(q.x - e.x, q.z - e.z) < 45)) continue; if (e.o && SV.near(e.x, e.z).d > .3) post([e.x, e.z], e, c); else put(e.o ? { ...e, way: pick(e.x, e.z, e.fx, e.fz) } : e, c) }
  }
  for (const o of SV.zast) { slot(o.x, o.z).bus.push(o); post([o.x, o.z], o, BUS); if (o.sh) slot(o.sx, o.sz).shel.push([o.sx, o.sz, o.sa, o]) }
  const VY = []; for (const [e, c] of tvary) { if (c === ONEW) { const q = side(e); if (!q || slot(q[0], q[1]).posts.some(p => Math.hypot(p.x - q[0], p.z - q[1]) < 5)) continue } if (e.k !== 9 || !e.o) put(e, c) }
  // výstraha pred nesvetelným priechodom na širokej alebo rýchlej ceste
  for (const e of E) { if (e.k !== 1 || !e.way || e.way.i === undefined) continue; const w = e.way.w; if (w.b < 1 || w.b > 2 || (w.one ? w.n : w.n / 2) < 2 && !(w.sp > 55) || find(e.x, e.z, 40, o => o.k === 0)) continue; for (const d of w.one ? [1] : [1, -1]) { let i = e.way.i + (d > 0 ? 0 : 1), X = e.x, Z = e.z, r = 55, fx = 0, fz = 0; for (; i >= 0 && i < w.x.length && r > 0; i -= d) { const dx = w.x[i] - X, dz = w.z[i] - Z, l = Math.hypot(dx, dz); if (l < .01) continue; const t = Math.min(1, r / l); fx = -dx / l; fz = -dz / l; X += dx * t; Z += dz * t; r -= l } if (r < 25 && (fx || fz) && !VY.some(v => Math.hypot(v[0] - X, v[1] - Z) < 40 && v[2] * fx + v[3] * fz > .5)) { VY.push([X, Z, fx, fz]); put({ x: X, z: Z, fx, fz, way: { w } }, WALK) } } }
  CNT = dopln(E, find, al);
  // ručne podľa Street View: Porúbka (odbočka na Turie), stĺp ŽILINA v Bytčici
  { const at = (la, lo, h) => { const r = h * Math.PI / 180, e = { x: (lo - 18.6) * 72803, z: (49.235 - la) * 111200, fx: Math.sin(r), fz: -Math.cos(r) }; e.way = pick(e.x, e.z, e.fx, e.fz); return e }, a = at(49.14799, 18.72966, 325); put(a, NORIGHT); put(a, P12); const kl = at(49.10632, 18.64609, 7); if (!find(kl.x, kl.z, 45, o => o.k === 9 && al(o, kl))) put(kl, MAIN); put(kl, PR); const b = at(49.17999, 18.72862, 203), q = side(b, 3.4); if (q) slot(q[0], q[1]).names.push({ x: q[0], z: q[1], fx: b.fx, fz: b.fz, w: .62, h: 2.7, y: 3.5, i: cellOf('|ŽILINA'), pyl: 1 }) }
  makeMats(low);
  // svetlá všetkých semaforov naraz
  let n = 0; for (const e of sigs) { e.b = n; e.hd = e.arm ? 2 : 1; n += e.hd * 3 } bulbs = new T.InstancedMesh(new T.CircleGeometry(.115, 16), new T.MeshBasicMaterial({ color: '#ffffff' }), Math.max(1, n)); bulbs.frustumCulled = false; bulbs.instanceColor = new T.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3), 3);
  for (const e of sigs) for (let h = 0; h < e.hd; h++) for (let i = 0; i < 3; i++) { const p = headAt(e, h); bulbs.setMatrixAt(e.b + h * 3 + i, SV.at(p[0] - e.fx * .115, p[1] + .31 - i * .31, p[2] - e.fz * .115, 1, 1, 1, Math.atan2(-e.fx, -e.fz))) } scene.add(bulbs);
  const B = (x, y, z) => new T.BoxGeometry(x, y, z), A = SV.at; shelter = SV.merge([[B(1.7, .1, 4), '#3b4c58', A(0, 2.45, 0)], [B(.06, 1.9, 3.7), '#8fa5ae', A(-.72, 1.3, 0)], [B(1.2, 1.9, .06), '#8fa5ae', A(-.1, 1.3, -1.82)], [B(1.2, 1.9, .06), '#8fa5ae', A(-.1, 1.3, 1.82)], [B(.4, .07, 2.6), '#8a5f3c', A(-.45, .55, 0)], [B(.08, .5, .08), '#4a5258', A(-.45, .28, -1)], [B(.08, .5, .08), '#4a5258', A(-.45, .28, 1)], ...[[-.72, -1.85], [-.72, 1.85], [.6, -1.85], [.6, 1.85]].map(([x, z]) => [B(.09, 2.6, .09), '#4a5258', A(x, 1.15, z)]), [B(2, .3, 4.2), '#a3a19a', A(0, -.06, 0)], [B(.05, 1.3, .9), '#e9e7df', A(-.67, 1.45, .9)], [new T.CylinderGeometry(.19, .16, .75, 10), '#3f7a4a', A(.5, .5, 2.25)], [new T.CylinderGeometry(.2, .2, .05, 10), '#2d3338', A(.5, .9, 2.25)]]);
  { const lav = [[B(.4, .07, 2.6), '#8a5f3c', A(-.45, .55, 0)], [B(.08, .5, .08), '#4a5258', A(-.45, .28, -1)], [B(.08, .5, .08), '#4a5258', A(-.45, .28, 1)], [B(2, .3, 4.2), '#a3a19a', A(0, -.06, 0)], [new T.CylinderGeometry(.19, .16, .75, 10), '#3f7a4a', A(.5, .5, 2.4)], [B(.05, 1, .75), '#e9e7df', A(-.62, 1.5, .9)]];
    const sikma = (r, l) => new T.CylinderGeometry(r, r, l, 3).rotateX(-Math.PI / 2), obluk = () => new T.CylinderGeometry(1, 1, 4.1, 12, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);
    const drevo = (c, s, f) => [...lav, [B(.07, 2, 3.8), c, A(-.74, 1.15, 0)], [B(1.3, 1.1, .07), c, A(-.1, .7, -1.86)], [B(1.3, 1.1, .07), c, A(-.1, .7, 1.86)], ...[[-.72, -1.86], [-.72, 1.86], [.62, -1.86], [.62, 1.86]].map(([x, z]) => [B(.12, 2.3, .12), s, A(x, 1.25, z)]), ...[.7, 1.15, 1.6].map(y => [B(.02, .03, 3.8), s, A(-.7, y, 0)]), [B(.1, .14, 4), s, A(.62, 2.3, 0)], [sikma(1.22, 4.4), f, A(-.05, 2.62, 0, 1.05, .5, 1)]];
    const mur = (c, s) => [...lav, [B(.2, 2.35, 3.9), c, A(-.72, 1.2, 0)], [B(1.5, 2.35, .2), c, A(0, 1.2, -1.9)], [B(1.5, 2.35, .2), c, A(0, 1.2, 1.9)], [B(.2, 2.35, .7), c, A(.68, 1.2, -1.5)], [B(2.1, .16, 4.4), s, A(.05, 2.44, 0)], [B(1.52, .3, .22), '#8b8a85', A(0, .2, -1.9)], [B(1.52, .3, .22), '#8b8a85', A(0, .2, 1.9)]];
    shelter = [shelter, drevo('#d9a62e', '#7a4f22', '#5d3b2a'), mur('#d8cdb4', '#9b9992'), drevo('#6b4a30', '#4a3220', '#3d3f42'), mur('#a5583f', '#8b8a86'), [...lav, [B(.05, 1.9, 3.7), '#86aa9a', A(-.74, 1.3, 0)], [B(1.2, 1.9, .05), '#86aa9a', A(-.1, 1.3, -1.86)], [B(1.2, 1.9, .05), '#86aa9a', A(-.1, 1.3, 1.86)], ...[[-.74, -1.86], [-.74, 0], [-.74, 1.86], [.62, -1.86], [.62, 1.86]].map(([x, z]) => [B(.09, 2.4, .09), '#2f6b46', A(x, 1.2, z)]), [B(.1, .12, 4), '#2f6b46', A(.62, 2.35, 0)], [obluk(), '#2f6b46', A(-.05, 2.38, 0, 1, .42, 1)]]].map((g, i) => i ? SV.merge(g) : g) }
  tick(0);
}
const headAt = (e, h) => h ? [e.q[0] + e.fz * e.arm - e.fx * .16, e.y + 5.35, e.q[1] - e.fx * e.arm - e.fz * .16] : [e.q[0] - e.fx * .2, e.y + 2.95, e.q[1] - e.fz * .2];

// ---------- stavba časti mapy ----------
const ARROW = { 1: [1], 2: [2], 3: [3], 4: [1, 2], 5: [1, 3], 6: [2, 3] };
function arrow(b, e, l, a, c) { for (const k of ARROW[c] || []) { const L = (x, f) => [a + x, f], s = k === 2 ? -1 : 1; if (k === 1) { mq(b, e, l, a - .08, a + .08, -2, .8); mt(b, e, l, L(-.32, .7), L(.32, .7), L(0, 2.3)) } else { mq(b, e, l, a - .08, a + .08, -2, .1); mq(b, e, l, a + Math.min(0, s * .5) - .08, a + Math.max(0, s * .5) + .08, -.1, .16); mt(b, e, l, L(s * .5, -.75), L(s * .5, .8), L(s * 1.05, .03)) } } }
function mark(b, e) {
  const w = e.way.w; if (e.y0 === undefined) e.y0 = e.way.i === undefined ? w.y[0] : SV.wayY(w, e.way.i, e.x, e.z) + .3; const l = lift(w); let h = w.w / 2, hl = h; if (w.tr) { let bd = 1e9, E = null, g = 1; for (let i = 0; i < w.x.length - 1; i++) { const dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], t = Math.max(0, Math.min(1, ((e.x - w.x[i]) * dx + (e.z - w.z[i]) * dz) / (dx * dx + dz * dz || 1))), c = Math.hypot(e.x - w.x[i] - dx * t, e.z - w.z[i] - dz * t); if (c < bd) { bd = c; E = SV.kraje(w, w.l[i] + (w.l[i + 1] - w.l[i]) * t); g = dx * e.fx + dz * e.fz } } if (E && bd < 3) { h = g > 0 ? E[1] : -E[0]; hl = g > 0 ? -E[0] : E[1] } }
  if (e.k === 1) { const d = w.b === 3 ? 1.5 : 2; for (let a = -hl + .35; a < h - .5; a += 1) mq(b, e, l, a, a + .5, -d, d); return }
  if (e.k === 17) {
    const len = e.v & 7, code = e.v >> 3, tot = w.l[w.l.length - 1], lw = (w.w - 1) / Math.max(w.n, len);
    for (const back of [13, 38]) { if (back > tot - 3) break; const s = e.way.d > 0 ? tot - back : back; let i = 0; while (i < w.l.length - 2 && w.l[i + 1] < s) i++; const t = (s - w.l[i]) / (w.l[i + 1] - w.l[i] || 1), dx = (w.x[i + 1] - w.x[i]) * e.way.d, dz = (w.z[i + 1] - w.z[i]) * e.way.d, q = Math.hypot(dx, dz) || 1, o = { x: w.x[i] + (w.x[i + 1] - w.x[i]) * t, z: w.z[i] + (w.z[i + 1] - w.z[i]) * t, fx: dx / q, fz: dz / q, y0: w.y[i] + .5 }; for (let k = 0; k < len; k++) arrow(b, o, l, (w.w - 1) / 2 - (len - k - .5) * lw + SV.pruhPosun(w, s, e.way.d, len - 1 - k), code >> 3 * (len - 1 - k) & 7) } return
  }
  const a0 = w.one ? -hl + .35 : .12, a1 = h - .35; if (e.k !== 3) mq(b, e, l, a0, a1, -e.so - .5, -e.so); else for (let a = a0; a + .5 <= a1; a += .75) mt(b, e, l, [a, -e.so], [a + .5, -e.so], [a + .25, -e.so - .65]);
}
function* build(I, J, ch, ox, oz) {
  const s = slots.get(SV.key(I, J)); if (!s) return; const S = new SV.Buf(), N = new SV.Buf(), K = new SV.Buf(), P = new SV.Buf(), G = UC(GREY); let q = 0; ch.sgn = [];
  const add = (b, m, sh) => { const o = b.mesh(m, ox, oz); if (o) { o.castShadow = !!sh; ch.g.add(o); ch.sgn.push(o) } };
  for (const p of s.patch) {
    const uv = v => [v[0] / 7 % 64, v[2] / 7 % 64], l = p.l + .004, at = (x, z) => [x, SV.surf(x, z, p.y) + l, z], c = at(p.x, p.z); for (let k = 0; k < 14; k++) { const a = k * .4488, d = a + .4488, A = at(p.x + Math.cos(a) * p.r, p.z + Math.sin(a) * p.r), B = at(p.x + Math.cos(d) * p.r, p.z + Math.sin(d) * p.r); P.tri(c, A, B, UP, uv(c), uv(A), uv(B)) }
    for (const m of p.arms) { const L = Math.min(p.r + .7, m.l), E0 = KR(m, 0), E1 = KR(m, L), h = E0[1] - .25, h0 = -E0[0] - .25, h1 = E1[1] - .25, h2 = -E1[0] - .25, Q = [at(p.x - m.z * h, p.z + m.x * h), at(p.x + m.z * h0, p.z - m.x * h0), at(p.x + m.x * L + m.z * h2, p.z + m.z * L - m.x * h2), at(p.x + m.x * L - m.z * h1, p.z + m.z * L + m.x * h1)]; quad(P, Q, UP, Q.map(uv)) } if (++q % 40 === 0) yield;
  }
  for (const p of s.obl) { const at = (x, z, e) => [x, SV.surf(x, z, p.y) + p.l + e, z], uv = v => [v[0] / 7 % 64, v[2] / 7 % 64]; for (const o of p.R) { const c = at(o.c[0], o.c[1], .002), V = o.P.map(q => at(q[0], q[1], .002)); for (let k = 0; k < V.length - 1; k++) { const m = i => [(c[0] + V[i][0]) / 2, 0, (c[2] + V[i][2]) / 2], a = at(m(k)[0], m(k)[2], .002), b = at(m(k + 1)[0], m(k + 1)[2], .002); P.tri(c, a, b, UP, uv(c), uv(a), uv(b)); quad(P, [a, V[k], V[k + 1], b], UP, [a, V[k], V[k + 1], b].map(uv)); if (o.b && SV.near((o.P[k][0] + o.P[k + 1][0]) / 2, (o.P[k][1] + o.P[k + 1][1]) / 2).d > -.5) { const e = (i, f) => at(o.P[i][0] + o.P[i][2] * f, o.P[i][1] + o.P[i][3] * f, .03); quad(K, [e(k, .14), e(k, .27), e(k + 1, .27), e(k + 1, .14)], UP, U0) } } } if (++q % 30 === 0) yield }
  const U = new SV.Buf(), uw = v => [v[0] / 7 % 64, v[2] / 7 % 64]; for (const p of s.klin) {
    const at = (a, l) => [a[0], SV.surf(a[0], a[1], a[2] + .4) + l, a[1]], mx = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    for (let k = 0; k < p.Q.length - 1; k++) { const [a, b] = p.Q[k], [c, d] = p.Q[k + 1], n = 6; for (let i = 0; i < n; i++) { const V = [at(mx(a, b, i / n), p.l), at(mx(a, b, (i + 1) / n), p.l), at(mx(c, d, (i + 1) / n), p.l), at(mx(c, d, i / n), p.l)]; quad(U, V, UP, V.map(uw)) } }
    const Hm = p.H, hl = p.l + .05; for (let k = 0; k < Hm.length - 1; k++) { const [a, b, g] = Hm[k], [c, d, g2] = Hm[k + 1]; for (const [u, v] of [[a, c], [b, d]]) { const L = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, nx = -(v[1] - u[1]) / L * .075, nz = (v[0] - u[0]) / L * .075, q = (e, s) => at([e[0] + nx * s, e[1] + nz * s, e[2]], hl); quad(K, [q(u, 1), q(u, -1), q(v, -1), q(v, 1)], UP, U0) } if (g > .9) { const t0 = .1, t1 = .32, e = Math.min(.68, g * .16); quad(K, [at(mx(a, c, t0), hl), at(mx(a, c, t1), hl), at(mx(b, d, t1 + e), hl), at(mx(b, d, t0 + e), hl)], UP, U0) } } if (++q % 8 === 0) yield;
  }
  for (const e of s.marks) { mark(K, e); if (++q % 60 === 0) yield }
  for (const p of s.posts) { const y = SV.hAt(p.x, p.z), n = p.c.length, H = (p.c[0] === CHR || p.c[0] === CHL ? .55 : 1.95) + n * .82; bx(S, p.x, y + H / 2 - .15, p.z, p.fx, p.fz, .035, H / 2 + .15, .035, GREY); [...p.c].sort((a, b) => (a === ROUND || a > 23 && a < 29 || a === PLATE) - (b === ROUND || b > 23 && b < 29 || b === PLATE)).forEach((c, i) => plate(S, p.x, y + H - .42 - i * .82, p.z, p.fx, p.fz, .8, .8, UQ(c), S, UQ(zad(c)))); if (++q % 60 === 0) yield }
  for (const p of s.names) { const y = SV.hAt(p.x, p.z) + p.y; plate(N, p.x, y, p.z, p.fx, p.fz, p.w, p.h, UN(p.i), S, G); if (p.pyl) { bx(S, p.x + p.fx * .32, y - .9, p.z + p.fz * .32, p.fx, p.fz, .34, 3.1, .25, GREY); continue } for (const o of [-.36, .36]) bx(S, p.x - p.fz * p.w * o, y + p.h / 2 - (p.y + p.h / 2) / 2 - .1, p.z + p.fx * p.w * o, p.fx, p.fz, .045, (p.y + p.h / 2) / 2 + .1, .035, GREY) }
  for (const e of s.poles) { const H = e.arm ? 6 : 3.5, [x, z] = e.q; bx(S, x, e.y + H / 2 - .1, z, e.fx, e.fz, .06, H / 2 + .1, .06, GREY); if (e.arm) bx(S, x + e.fz * e.arm / 2, e.y + 5.9, z - e.fx * e.arm / 2, e.fx, e.fz, e.arm / 2, .05, .05, GREY); for (let h = 0; h < e.hd; h++) { const p = headAt(e, h); bx(S, p[0], p[1], p[2], e.fx, e.fz, .19, .5, .1, BLACK) } }
  const Y = new SV.Buf(), Z = new SV.Buf();
  for (const e of s.hrb) {      // spomaľovač: žltočierny prah alebo zvýšená plocha s bielymi trojuholníkmi
    const l = SV.LIFT[e.w.b] + .012, V = (a, f, y) => pt(e, a, f, l + y); if (e.t) { for (const d of [1, -1]) for (let a = -e.h; a + .5 <= e.h; a += .75) { const A = [a, a + .5, a + .25].map((v, i) => V(v, d * (i < 2 ? -2.9 : -2.1), .02)); K.tri(A[0], A[1], A[2], UP, U0[0], U0[0], U0[0]) } continue }
    for (let a = -e.h, i = 0; a < e.h - .1; a += .5, i++) { const b = Math.min(e.h, a + .5), B = i % 2 ? Y : S, U = i % 2 ? U0 : UC(BLACK); for (const [f, y, g, t] of [[-.46, 0, -.16, .055], [-.16, .055, .16, .055], [.16, .055, .46, 0]]) quad(B, [V(a, f, y), V(b, f, y), V(b, g, t), V(a, g, t)], y === t ? UP : [-Math.sign(t - y) * e.fx * .2, .98, -Math.sign(t - y) * e.fz * .2], U) }
  } for (const o of s.bus) { busCiary(Y, K, o); plate(Z, o.x, SV.hAt(o.x, o.z) + 1.72, o.z, o.fx, o.fz, 1.15, .15, UZ(o.nm), S, G); yield }
  yield; const sh = s.shel.filter(([x, z]) => SV.near(x, z).d > 1.05 && !ch.cols.some(o => x > o.x0 - 1.8 && x < o.x1 + 1.8 && z > o.z0 - 1.8 && z < o.z1 + 1.8)); for (let dr = 0; dr < 6; dr++) { const all = sh, sq = all.filter(q => Math.max(0, (+q[3].sh || 1) - 1) === dr); if (!sq.length) continue; { const sh = sq, m = new T.InstancedMesh(shelter[dr], SV.mats.prop, sh.length); sh.forEach(([x, z, a], i) => m.setMatrixAt(i, SV.at(x - ox, SV.hAt(x, z), z - oz, 1, 1, 1, a))); for (const [x, z, , o] of sh) { const [fx, fz] = o.sf; plate(Z, x + fz * .88, SV.hAt(x, z) + 2.62, z - fx * .88, -fz, fx, 3, .36, UZ(o.nm), S, G) } m.position.set(ox, 0, oz); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; ch.g.add(m); ch.sgn.push(m) } }
  add(U, mats.under); add(P, mats.patch); add(K, mats.mark); add(Y, mats.markY); add(Z, mats.zast); yield; add(S, mats.sign, 1); add(N, mats.name);
}

// ---------- semafory ----------
// 0 zelená, 1 oranžová, 2 červená, 3 červená s oranžovou
function state(e) { const q = (clk + e.off) % 39; return !e.two ? (q < 24 ? 0 : q < 27 ? 1 : q < 38 ? 2 : 3) : e.ph ? (q < 20 ? 2 : q < 21 ? 3 : q < 33 ? 0 : q < 36 ? 1 : 2) : q < 15 ? 0 : q < 18 ? 1 : q < 38 ? 2 : 3 }
const ON = [[7, .35, .2], [6.5, 2.9, .15], [.15, 5.2, 1.7]], OFF = [[.05, .008, .006], [.05, .03, .006], [.006, .04, .02]];
function tick(dt) { clk += dt; let ch = false; for (const e of sigs) { const s = state(e); if (s === e.s) continue; e.s = s; ch = true; for (let h = 0; h < e.hd; h++) for (let i = 0; i < 3; i++) { const c = (i === 0 ? s > 1 : i === 1 ? s & 1 : s === 0) ? ON[i] : OFF[i]; bulbs.instanceColor.setXYZ(e.b + h * 3 + i, ...c) } } if (ch) bulbs.instanceColor.needsUpdate = true }
// Vzdialenosť k čiare pred červenou, inak -1
function red(x, z, fx, fz, D) { let r = -1; for (const e of sigs) { if (!e.s || e.fx * fx + e.fz * fz < .6) continue; const dx = e.x - e.fx * e.so - x, dz = e.z - e.fz * e.so - z, a = dx * fx + dz * fz; if (a < 0 || a > D || Math.abs(dx * fz - dz * fx) > e.way.w.w / 2 + 1 || r >= 0 && a > r) continue; r = a } return r }
const night = (n, amb) => { for (const m of [mats.sign, mats.name, mats.zast]) { m.emissiveIntensity = n ? .2 : .07; m.envMapIntensity = amb } mats.mark.envMapIntensity = mats.markY.envMapIntensity = mats.under.envMapIntensity = mats.patch.envMapIntensity = amb;
  const d = UL.U.uDz.value > 0; mats.patch.color.setScalar(d ? .5 : 1); mats.patch.roughness = d ? .42 : .86; mats.mark.roughness = mats.markY.roughness = d ? .4 : .8 };   // dážď (len Ultra)
return { mats, rk, ved, smie, maZakaz, zakaz, hrb, tahy, naTahu, get pocty() { return CNT }, gor: (x, z) => GOR.has((x | 0) * 32768 + (z | 0)), init, build, tick, red, night, sigs, slots, at: k => stopAt.get(k), stopAt };
})();
