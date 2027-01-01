// Hra s kamošmi cez internet (MP). Jeden hráč hru vytvorí a dostane kód, ostatní sa cez kód pripoja.
// Spojenie ide priamo medzi počítačmi (WebRTC, knižnica peerjs.min.js); verejný server PeerJS len pomôže nájsť sa podľa kódu.
// Hostiteľ preposiela polohy ostatným. Premávku, vlak a počasie má každý hráč svoje, spoločné sú len autá hráčov.
const MP = (() => {
const VER = 1, MAX = 8, KAZDYCH = 66, MESKANIE = 130, TICHO = 30000, PRED = 'rajecka-dolina-jazda-', ZNAKY = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const $ = i => document.getElementById(i), cars = PREM.hostia, S = { stav: 'nic', kod: '', text: '' };      // stav: nic, caka, host, klient
let H, peer = null, spoj = null, klienti = new Map(), dalsi = 1, casovac = 0, pokus = 0, ja = null, lx = 0, lz = 0, v3, stare = '', relacia = 0;
const cislo = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
const meno = t => String(t ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 16) || 'Kamoš';
const kod = t => String(t ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
const novyKod = () => Array.from(crypto.getRandomValues(new Uint32Array(6)), n => ZNAKY[n % ZNAKY.length]).join('');
const posli = (c, m) => { if (c?.open) try { c.send(m) } catch { } };
const vsetkym = (m, okrem) => { for (const k of klienti.values()) if (k.info && k.id !== okrem) posli(k.c, m) };

// ---------- autá kamošov ----------
// Z cudzieho počítača sa berie len to, čo má správny tvar
function udaje(m) { const s = AUTA.SPEC.find(q => q.id === m.a); return s && { n: meno(m.n), a: s.id, f: /^#[0-9a-f]{6}$/i.test(m.f) ? m.f : s.col } }
function poloha(s) { return Array.isArray(s) && s.length === 9 && cislo(s[0], 0, 1e12) && cislo(s[1], 0, SV.M.wx) && cislo(s[2], -500, 3000) && cislo(s[3], 0, SV.M.wz) && [4, 5, 6].every(i => cislo(s[i], -1e4, 1e4)) && cislo(s[7], -150, 150) && Number.isInteger(s[8]) && cislo(s[8], 0, 255) ? s : null }
const najdi = id => cars.find(c => c.mp === id);
function auto(id, u) {
  let c = najdi(id); const s = AUTA.SPEC.find(q => q.id === u.a);
  if (c && c.auto !== u.a) { zrus(c); const n = postav(id, s, u); Object.assign(n, { Q: c.Q, off: c.off }); c = n } else if (!c) { c = postav(id, s, u); H.note(u.n + ' je v hre') }
  if (c.farba !== u.f) { c.farba = u.f; AUTA.lak(c.pt, s, u.f) } if (c.meno !== u.n) { c.meno = u.n; c.el.firstChild.textContent = u.n } zoznam();
}
function postav(id, s, u) {
  const o = AUTA.npc(s.mod || s.id), el = document.createElement('div'), b = document.createElement('b'), i = document.createElement('i'); el.append(b, i); el.hidden = true; $('mpmena').append(el);
  const c = { ...o, mp: id, auto: s.id, spec: o.s, L: o.s.L, W: o.s.W, big: !!o.s.big, kg: s.kg || 1450, on: false, x: 0, z: 0, y: 0, fx: 0, fz: 1, v: 0, yaw: 0, kvx: 0, kvz: 0, kvy: 0, stun: 0, hold: false, dodge: 0, duch: true, Q: [], off: null, el, zn: 0, tr: 0, meno: '', farba: '' };
  c.pt.envMapIntensity = AUTA.m.black.envMapIntensity; c.g.rotation.order = 'YXZ'; c.g.visible = false; H.scene.add(c.g); cars.push(c); return c;
}
function zrus(c) { const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1); H.scene.remove(c.g); c.pt.dispose(); c.el.remove() }
function odisiel(id) { const c = najdi(id); if (!c) return; H.note(c.meno + ' už nie je v hre'); zrus(c); zoznam() }
function prislo(id, s) {
  const c = najdi(id); if (!c || !(s = poloha(s))) return; const t = performance.now() - s[0]; c.off = c.off === null || t > c.off + 3000 ? t : Math.min(c.off + .3, t);      // rozdiel hodín: platí najrýchlejšia správa
  const Q = c.Q; if (Q.length && s[0] <= Q[Q.length - 1][0]) { if (Q[Q.length - 1][0] - s[0] < 5000) return; Q.length = 0 } Q.push(s); if (Q.length > 40) Q.shift();
}
const uhol = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
// raz za snímku, pred premávkou, aby kamošov videla
function update(dt, now) {
  if (!H) return; const P = H.P, skok = Math.hypot(P.x - lx, P.z - lz) > 15; lx = P.x; lz = P.z;
  for (const c of cars) {
    const Q = c.Q; if (!Q.length) continue; const t = performance.now() - c.off - MESKANIE; while (Q.length > 2 && Q[1][0] <= t) Q.shift();
    const a = Q[0], b = Q[1] || a, D = b[0] - a[0]; let x, y, z, yaw, pt, rl, v;
    if (b !== a && t <= b[0]) { const k = Math.max(0, Math.min(1, (t - a[0]) / D)), da = Math.hypot(b[1] - a[1], b[3] - a[3]) > 25; const q = da ? 1 : k; x = a[1] + (b[1] - a[1]) * q; y = a[2] + (b[2] - a[2]) * q; z = a[3] + (b[3] - a[3]) * q; yaw = uhol(a[4], b[4], q); pt = a[5] + (b[5] - a[5]) * q; rl = a[6] + (b[6] - a[6]) * q; v = a[7] + (b[7] - a[7]) * q }
    else { const e = Math.max(0, Math.min(.25, (t - b[0]) / 1000)); [, x, y, z, yaw, pt, rl, v] = b; x += Math.sin(yaw) * v * e; z += Math.cos(yaw) * v * e; if (t - b[0] > 1500) v = 0 }      // správa mešká: chvíľu pokračuje rovno
    if (skok || !c.on || Math.hypot(x - c.x, z - c.z) > 15) c.duch = true; c.on = true; Object.assign(c, { x, y, z, yaw, v, fx: Math.sin(yaw), fz: Math.cos(yaw) });
    // po štarte alebo presune môžu stáť dve autá v sebe: narážať začnú, až keď sa rozídu
    const d = Math.hypot(x - P.x, z - P.z); if (c.duch && (d > (c.L + P.L) / 2 + 1 || Math.abs(y - P.y) > 4)) c.duch = false;
    c.g.position.set(x, y, z); c.g.rotation.set(-pt, yaw, rl); const f = b[8]; c.brOn = !!(f & 1); c.blk = f >> 1 & 3; c.bb = now % 760 < 400 ? c.blk : 0; c.flash = f & 8 ? Math.max(.1, (c.flash || 0) > dt ? c.flash - dt : .6) : 0;
    c.tr -= dt; if (f & 16 && c.tr <= 0) { c.tr = .33; if (d < 300) PREM.listen.honk?.(c) }
    if (d < 1500) AUTA.kresli(c, d, dt); else c.g.visible = false;
  }
}
// menovky nad autami: obyčajný text cez obraz, po nastavení kamery
function mena(cam, jazda) {
  if (!cars.length) return; v3 ??= new THREE.Vector3(); for (const c of cars) {
    const d = c.on ? cam.position.distanceTo(v3.set(c.x, c.y + (c.spec.H || 1.5) + .7, c.z)) : 1e9; if (jazda && d < 900) v3.project(cam); const vid = jazda && d < 900 && v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1; if (c.el.hidden === vid) c.el.hidden = !vid; if (!vid) continue;
    c.el.style.transform = `translate(-50%,-100%) translate(${((v3.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v3.y) / 2 * innerHeight).toFixed(1)}px)`; const m = d < 60 ? '' : Math.round(d / 10) * 10 + ' m'; if (c.el.lastChild.textContent !== m) c.el.lastChild.textContent = m;
  }
}
function mapa(g, s, r) { g.textAlign = 'center'; g.font = `800 ${14 * r}px Overpass,Arial`; for (const c of cars) if (c.on) { g.fillStyle = '#5dff9b'; g.strokeStyle = '#0a2342'; g.lineWidth = 2 * r; g.beginPath(); g.arc(c.x * s, c.z * s, 7 * r, 0, 7); g.fill(); g.stroke(); g.lineWidth = 4 * r; g.strokeText(c.meno, c.x * s, c.z * s + 22 * r); g.fillText(c.meno, c.x * s, c.z * s + 22 * r) } }

// ---------- spojenie ----------
const mojeInfo = () => ({ k: 'i', v: VER, n: meno($('mpmeno').value), a: H.auto().id, f: H.farba() });
function moj() { const P = H.P, z = n => Math.round(n * 1e3) / 1e3; return [Math.round(performance.now()), z(P.x), z(P.y), z(P.z), z(P.yaw % 6.283185307), z(P.pt), z(P.rl), z(P.vx), H.znaky()] }
function vysielaj() {
  const now = performance.now(), i = mojeInfo(), t = JSON.stringify(i), nove = t !== stare; stare = t; const s = moj();
  if (S.stav === 'host') { if (nove) vsetkym({ ...i, id: 0 }); vsetkym({ k: 's', id: 0, s }); for (const k of [...klienti.values()]) if (now - k.cas > TICHO) koniecKlienta(k) }
  else if (S.stav === 'klient') { if (nove) posli(spoj, i); posli(spoj, { k: 's', s }); if (now - ja.cas > TICHO) koniec('Spojenie s hrou sa stratilo.') }
}
function koniecKlienta(k) { if (!klienti.delete(k.id)) return; try { k.c.close() } catch { } if (k.info) { vsetkym({ k: 'x', id: k.id }); odisiel(k.id) } }
function prijmi(c) {      // hostiteľ: niekto sa pripája
  const k = { id: dalsi++, c, cas: performance.now(), info: null }; if (klienti.size >= MAX * 2) { c.close(); return } klienti.set(k.id, k);
  c.on('data', m => {
    if (!klienti.has(k.id) || !m || typeof m !== 'object') return; k.cas = performance.now();
    if (m.k === 'i') {
      const u = udaje(m), plno = !k.info && [...klienti.values()].filter(q => q.info).length >= MAX - 1; if (m.v !== VER || !u || plno) { posli(c, { k: 'n', t: plno ? 'plno' : 'verzia' }); setTimeout(() => koniecKlienta(k), 500); return }
      const prvy = !k.info; k.info = u; if (prvy) { posli(c, { k: 'ok' }); posli(c, { ...mojeInfo(), id: 0 }); for (const q of klienti.values()) if (q.info && q !== k) posli(c, { k: 'i', id: q.id, ...q.info }) }
      vsetkym({ k: 'i', id: k.id, ...u }, k.id); auto(k.id, u);
    } else if (m.k === 's' && k.info && poloha(m.s)) { vsetkym({ k: 's', id: k.id, s: m.s }, k.id); prislo(k.id, m.s) }
  });
  c.on('close', () => koniecKlienta(k)); c.on('error', () => koniecKlienta(k));
}
function odHostitela(m) {
  if (!m || typeof m !== 'object') return; ja.cas = performance.now();
  if (m.k === 'ok') { clearTimeout(pokus); nastav('klient'); spusti(); H.note('Si v hre s kamošmi') }
  else if (m.k === 'n') koniec(m.t === 'plno' ? `Hra je plná, zmestí sa do nej ${MAX} hráčov.` : 'Máte rôzne verzie hry. Všetci potrebujete rovnakú.');
  else if (!Number.isInteger(m.id) || m.id < 0) return;
  else if (m.k === 'i') { const u = udaje(m); if (u && (najdi(m.id) || cars.length < MAX)) auto(m.id, u) } else if (m.k === 's') prislo(m.id, m.s); else if (m.k === 'x') odisiel(m.id);
}
function spusti() { clearInterval(casovac); stare = JSON.stringify(mojeInfo()); casovac = setInterval(vysielaj, KAZDYCH) }
const CHYBY = { 'peer-unavailable': 'Hru s týmto kódom som nenašiel. Skontroluj kód a či ju má kamoš zapnutú.', 'browser-incompatible': 'Tento prehliadač to nepodporuje. Skús Chrome alebo Edge.' };
function kniznica() { return kniznica.p ??= new Promise((ok, zle) => { const s = document.createElement('script'); s.src = 'peerjs.min.js'; s.onload = ok; s.onerror = () => { kniznica.p = null; s.remove(); zle() }; document.head.append(s) }) }
async function zacni(id) {      // spoločný začiatok; po zrušení sa staré odpovede ignorujú
  koniec(''); nastav('caka', 'Spájam…'); const r = relacia; try { await kniznica() } catch { if (r === relacia) koniec('Chýba súbor peerjs.min.js.'); return null } if (r !== relacia) return null;
  const p = peer = id ? new Peer(id, window.MP_PEER || {}) : new Peer(window.MP_PEER || {}); pokus = setTimeout(() => r === relacia && koniec('Nepodarilo sa spojiť. Skontroluj internet a skús to znova.'), 25000);
  p.on('disconnected', () => { if (r === relacia && S.stav !== 'caka') setTimeout(() => { if (r === relacia && p.disconnected && !p.destroyed) try { p.reconnect() } catch { } }, 4000) });
  return { p, plati: () => r === relacia };
}
async function vytvor(n = 0) {
  const k = novyKod(), z = await zacni(PRED + k); if (!z) return;
  z.p.on('open', () => { if (!z.plati() || S.stav === 'host') return; clearTimeout(pokus); S.kod = k; nastav('host'); spusti() });
  z.p.on('connection', c => { if (z.plati()) prijmi(c); else c.close() });
  z.p.on('error', e => { if (!z.plati()) return; if (e.type === 'unavailable-id' && S.stav === 'caka' && n < 3) vytvor(n + 1); else if (S.stav === 'caka') koniec(CHYBY[e.type] || 'Nepodarilo sa spojiť. Skontroluj internet a skús to znova.') });
}
async function pripoj() {
  const k = kod($('mpkod').value); if (k.length !== 6) { nastav('nic', 'Kód má 6 znakov.'); return } const z = await zacni(); if (!z) return;
  z.p.on('open', () => {
    if (!z.plati() || spoj) return; ja = { cas: performance.now() }; const c = spoj = z.p.connect(PRED + k, { serialization: 'json', reliable: false });
    c.on('open', () => z.plati() && posli(c, mojeInfo())); c.on('data', m => z.plati() && odHostitela(m)); c.on('close', () => z.plati() && koniec('Hra skončila: kamoš ju vypol alebo sa stratilo spojenie.'));
  });
  z.p.on('error', e => { if (z.plati() && S.stav === 'caka') koniec(CHYBY[e.type] || 'Nepodarilo sa spojiť. Skontroluj internet a skús to znova.') });
}
function koniec(text = '') {
  relacia++; clearInterval(casovac); clearTimeout(pokus); const p = peer; peer = spoj = null; klienti.clear(); dalsi = 1; S.kod = ''; for (const c of [...cars]) zrus(c); if (p) try { p.destroy() } catch { }
  const bol = S.stav === 'klient'; nastav('nic', text); if (bol && text) H.note(text);
}

// ---------- ponuka ----------
function nastav(s, t = '') { S.stav = s; S.text = t; zoznam() }
function zoznam() {
  const s = S.stav; $('mpstart').hidden = s === 'host' || s === 'klient'; $('mphra').hidden = !$('mpstart').hidden; for (const i of ['mpnova', 'mpok', 'mpkod']) $(i).disabled = s === 'caka'; $('mpkodbox').hidden = s !== 'host'; $('mpvid').textContent = S.kod;
  $('mpstav').textContent = S.text || (s === 'host' ? cars.length ? '' : 'Pošli kód kamošom a čakaj, kým sa pripoja.' : s === 'klient' ? 'Pripojenie funguje.' : ''); $('mpkonc').textContent = s === 'host' ? 'Ukončiť hru' : 'Odpojiť sa';
  $('mpludia').replaceChildren(...cars.map(c => { const d = document.createElement('div'), t = document.createElement('span'), b = document.createElement('button'); t.textContent = c.meno; b.type = 'button'; b.textContent = 'Presunúť sa sem'; b.onclick = () => { if (c.on) H.presun(c) }; d.append(t, b); return d }));
}
function init(h) {
  H = h; $('mpmeno').value = h.store.get('meno', ''); $('mpmeno').onchange = () => { h.store.set('meno', $('mpmeno').value.trim().slice(0, 16)) }; $('mpnova').onclick = () => vytvor(); $('mpok').onclick = pripoj; $('mpkonc').onclick = () => koniec('');
  for (const i of ['mpmeno', 'mpkod']) for (const n of ['keydown', 'keyup']) $(i).addEventListener(n, e => { e.stopPropagation(); if (n === 'keydown' && e.key === 'Enter' && i === 'mpkod' && !$('mpok').disabled) pripoj() });
  $('mpkopia').onclick = async () => { try { await navigator.clipboard.writeText(S.kod); $('mpkopia').textContent = 'Skopírované' } catch { $('mpkopia').textContent = 'Nejde to, opíš ho' } setTimeout(() => $('mpkopia').textContent = 'Kopírovať', 1800) };
  addEventListener('pagehide', () => { if (peer) try { peer.destroy() } catch { } }); zoznam();
}
return { init, update, mena, mapa, cars, S };
})();
