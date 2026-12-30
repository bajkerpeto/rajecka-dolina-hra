// Nízka grafika pre slabé počítače: podrobné stromy len blízko a ďalej ploché obrázky, stĺpy a ploty len v okolí auta, menej tieňov.
// Pri Strednej a Vysokej sa z tohto súboru nič nekreslí ani nepočíta; po prepnutí sa všetko vráti do pôvodného stavu.
const NIZKA = (() => {
const T = THREE, RS = 70, RP = 200, RV = 600, KR = 8, F = 256;      // dosah podrobných stromov, stĺpov a plotov, priecestí; po koľkých metroch sa výber obnoví
const TVARY = ['con', 'lipa', 'tuj', 'breza', 'jasen', 'ker'];     // poradie ako ch.trees v svet.js
let on = false, R, scene, cam, atl = null, rozm, mat = null, nov = 1, px = 1e9, pz = 0, pu = 9, velke = [], menene = [];
const bazen = new Map();

// ---------- obrázok stromov: každý druh odfotený zboku z podrobného modelu ----------
function obrazky() {
  const N = TVARY.length, G = TVARY.map(k => SV.geo[k]), sc = new T.Scene(), c = new T.OrthographicCamera(-1, 1, 1, 0, -20, 20), biele = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); biele.needsUpdate = true;
  const st = [R.getRenderTarget(), R.autoClear, R.getClearColor(new T.Color()), R.getClearAlpha(), R.shadowMap.autoUpdate];
  atl = new T.WebGLRenderTarget(F * N, F, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: 2 });
  const mt = map => new T.ShaderMaterial({ vertexColors: true, side: T.DoubleSide, uniforms: { t: { value: map } }, vertexShader: 'varying vec2 u;varying vec3 k;void main(){u=uv;k=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 u;varying vec3 k;void main(){vec4 c=texture2D(t,u);if(c.a<.45)discard;gl_FragColor=vec4(sqrt(c.rgb*k),1.);}' }), A = mt(SV.mats.leaf.map), B = mt(biele);
  rozm = G.map(g => { g.computeBoundingBox(); const b = g.boundingBox, w = 2.04 * Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z); return new T.Vector3(w, b.max.y - b.min.y + .1, b.min.y) });
  R.shadowMap.autoUpdate = false; R.autoClear = false; R.setRenderTarget(atl); R.setClearColor(new T.Color(.42, .5, .3), 0); R.clear();
  G.forEach((g, i) => { const q = rozm[i], me = new T.Mesh(g, g.attributes.uv ? A : B); me.frustumCulled = false; sc.add(me); c.left = -q.x / 2; c.right = q.x / 2; c.bottom = q.z; c.top = q.z + q.y; c.updateProjectionMatrix(); atl.viewport.set(i * F, 0, F, F); atl.scissor.copy(atl.viewport); atl.scissorTest = true; R.setRenderTarget(atl); R.render(sc, c); sc.remove(me) });
  atl.viewport.set(0, 0, F * N, F); atl.scissorTest = false; R.setRenderTarget(st[0]); R.autoClear = st[1]; R.setClearColor(st[2], st[3]); R.shadowMap.autoUpdate = st[4]; A.dispose(); B.dispose(); biele.dispose();
}
function material() {
  const m = new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide }); m.envMapIntensity = SV.mats.leaf.envMapIntensity;
  m.onBeforeCompile = s => {
    s.uniforms.aF = { value: atl.texture }; s.uniforms.rz = { value: rozm };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 ia,ib;uniform vec3 rz[${TVARY.length}];varying vec2 vI;varying vec3 vT;`)
      .replace('#include <beginnormal_vertex>', 'vec3 wp=ia.xyz+modelMatrix[3].xyz;vec2 dv=cameraPosition.xz-wp.xz;float dd=length(dv);dv/=max(dd,.01);vec3 vR=vec3(dv.y,0.,-dv.x);vec3 objectNormal=normalize(vR*position.x*1.7+vec3(dv.x,0.,dv.y)*.55+vec3(0.,.25+position.y*.6,0.));')
      .replace('#include <begin_vertex>', `int ty=int(floor(ib.w));vec3 rr=rz[ty];vec3 transformed=dd<${RS}.?ia.xyz:ia.xyz+vR*position.x*rr.x*ia.w+vec3(0.,(rr.z+position.y*rr.y)*ia.w*fract(ib.w)*2.,0.);
      vI=vec2((float(ty)+(position.x+.5)*.985+.0075)/${TVARY.length}.,position.y*.985+.0075);vT=ib.rgb;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vI;varying vec3 vT;uniform sampler2D aF;')
      .replace('#include <map_fragment>', `vec4 ob=texture2D(aF,vI);vec2 tq=vI*vec2(${TVARY.length * F}.,${F}.);float ml=max(0.,.5*log2(max(dot(dFdx(tq),dFdx(tq)),dot(dFdy(tq),dFdy(tq)))));if(ob.a*(1.+ml*.2)<.5)discard;diffuseColor.rgb=ob.rgb*ob.rgb*vT;`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;float faceDirection=1.;');
  };
  return m;
}
// všetky stromy jedného štvorca mapy v jednom kreslení
function obrazkyStvorca(c) {
  const L = c.trees.map((t, k) => t && [t.n, k]).filter(Boolean), n = L.reduce((a, [q]) => a + q.count, 0); if (!n) return;
  const A = new Float32Array(n * 4), K = new Float32Array(n * 4), B = new T.Box3(), v = new T.Vector3(), g = new T.InstancedBufferGeometry(); let i = 0;
  for (const [q, k] of L) { const a = q.instanceMatrix.array, f = q.instanceColor.array; for (let j = 0; j < q.count; j++, i++) { const o = j * 16, s = Math.hypot(a[o], a[o + 2]), h = a[o + 5] / s; A.set([a[o + 12], a[o + 13], a[o + 14], s], i * 4); K.set([f[j * 3], f[j * 3 + 1], f[j * 3 + 2], k + Math.min(.99, h / 2)], i * 4); B.expandByPoint(v.set(a[o + 12], a[o + 13], a[o + 14])) } }
  g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('ia', new T.InstancedBufferAttribute(A, 4)); g.setAttribute('ib', new T.InstancedBufferAttribute(K, 4)); g.instanceCount = n; g.boundingSphere = B.getBoundingSphere(new T.Sphere()); g.boundingSphere.radius += 22;
  const me = new T.Mesh(g, mat); me.position.copy(L[0][0].position); c.g.add(me); return me;
}

// ---------- prevzatie štvorca mapy ----------
const skry = (z, o) => { z.maska.push([o, o.layers.mask]); o.layers.mask = 0 }, bezTiena = (z, o) => { if (o.castShadow) { o.castShadow = false; z.tien.push(o) } };
function prevezmi(c) {
  const z = c.niz = { p: [], s: [], maska: [], tien: [], obr: null }, { prop, veg, leaf } = SV.mats, G = new Set(Object.values(SV.geo).flat()); G.delete(SV.geo.pylon);
  c.g.traverse(o => { if (!o.isMesh || o.material !== prop && o.material !== veg && o.material !== leaf) return; bezTiena(z, o); if (o.isInstancedMesh && o.material === prop && o.parent === c.g && G.has(o.geometry)) { z.p.push(o); skry(z, o) } });
  if (c.trees) { for (const t of c.trees) if (t) { z.s.push(t.n); skry(z, t.n); skry(z, t.f) } z.obr = obrazkyStvorca(c); SV.padli(c) }
  nov = 1;
}
function vrat(c) { const z = c.niz; if (!z) return; for (const [o, m] of z.maska) o.layers.mask = m; for (const o of z.tien) o.castShadow = true; if (z.obr) { c.g.remove(z.obr); z.obr.geometry.dispose() } c.niz = null }

// ---------- blízke kusy zo všetkých štvorcov spolu, po druhoch ----------
function vyber(x, z, uh) {
  px = Math.round(x); pz = Math.round(z); pu = uh; nov = 0; const sx = Math.sin(uh), sz = Math.cos(uh), cs = Math.cos(Math.min(3.1, Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + .6));
  for (const q of bazen.values()) q.L.length = 0;
  for (const c of SV.chunks.values()) {
    const S = c.niz; if (!S) continue; const d = Math.hypot(Math.max(0, Math.abs(c.x - x) - 262), Math.max(0, Math.abs(c.z - z) - 262)); if (d > RP + KR) continue;
    for (const [L, r] of [[S.p, RP + KR], [S.s, RS + KR]]) if (d < r) for (const o of L) {
      const a = o.instanceMatrix.array, ox = o.position.x - x, oz = o.position.z - z, k = o.geometry.uuid + o.material.uuid; let q = bazen.get(k);
      for (let i = 0, e = 12; i < o.count; i++, e += 16) { const dx = a[e] + ox, dz = a[e + 2] + oz, l = Math.hypot(dx, dz); if (l > r || l > 25 && dx * sx + dz * sz < l * cs) continue; if (!q) bazen.set(k, q = { g: o.geometry, m: o.material, me: null, kap: 0, L: [] }); q.L.push(o, i) }
    }
  }
  for (const q of bazen.values()) {
    const n = q.L.length / 2; if (q.me && n > q.kap) { scene.remove(q.me); q.me.dispose(); q.me = null }
    if (!n) { if (q.me) q.me.visible = false; continue }
    if (!q.me) { q.kap = Math.ceil(n * 1.5) + 8; const me = q.me = new T.InstancedMesh(q.g, q.m, q.kap); me.instanceColor = new T.InstancedBufferAttribute(new Float32Array(q.kap * 3), 3); me.frustumCulled = false; me.receiveShadow = true; scene.add(me) }
    const A = q.me.instanceMatrix.array, K = q.me.instanceColor.array; for (let j = 0; j < n; j++) { const o = q.L[j * 2], i = q.L[j * 2 + 1], a = o.instanceMatrix.array, f = o.instanceColor?.array; for (let e = 0; e < 16; e++) A[j * 16 + e] = a[i * 16 + e]; A[j * 16 + 12] += o.position.x - px; A[j * 16 + 13] += o.position.y; A[j * 16 + 14] += o.position.z - pz; for (let e = 0; e < 3; e++) K[j * 3 + e] = f ? f[i * 3 + e] : 1 }
    q.me.position.set(px, 0, pz); q.me.count = n; q.me.visible = true; q.me.instanceMatrix.needsUpdate = q.me.instanceColor.needsUpdate = true;
  }
  // priecestia sú jedna sieť pre celú trať v poradí za sebou: nakreslí sa len úsek okolo auta
  for (const v of velke) { let a = 1e9, b = -1; v.S.forEach(([X, Z], i) => { if (Math.hypot(X - x, Z - z) < RV) { a = Math.min(a, i); b = i } }); v.o.geometry.setDrawRange(b < 0 ? 0 : a * v.k, b < 0 ? 0 : (b - a + 1) * v.k) }
}

function zapni(u) {
  if (u === on || !R) return; on = u;
  if (u) {
    if (!atl) { obrazky(); mat = SV.mats.nObr = material() } nov = 1; velke = []; menene = [];
    for (const o of scene.children) if (o.isMesh && !o.isInstancedMesh && o.material === SV.mats.prop) { if (o.castShadow) { o.castShadow = false; menene.push(o) } const p = o.geometry.attributes.position, k = 300; if (!o.geometry.index && p.count > 30000) { const S = []; for (let i = 0; i < p.count; i += k) S.push([p.getX(i) + o.position.x, p.getZ(i) + o.position.z]); velke.push({ o, S, k }) } }
  } else {
    for (const c of SV.chunks.values()) vrat(c); for (const q of bazen.values()) if (q.me) { scene.remove(q.me); q.me.dispose() } bazen.clear();
    for (const o of menene) o.castShadow = true; for (const v of velke) v.o.geometry.setDrawRange(0, Infinity); menene = []; velke = [];
  }
}
function update(x, z) {
  if (!on) return; let n = 0; for (const c of SV.chunks.values()) if (c.done && !c.niz) { prevezmi(c); if (++n > 2) break }
  const e = cam.matrixWorld.elements, uh = Math.atan2(-e[8], -e[10]), du = Math.abs(Math.atan2(Math.sin(uh - pu), Math.cos(uh - pu)));
  if (nov || du > .3 || Math.hypot(x - px, z - pz) > KR - 1.5) vyber(x, z, uh);
}
return { init(r, s, c) { R = r; scene = s; cam = c }, zapni, update, zmena() { nov = 1 }, obnov() { if (!atl) return; atl.dispose(); mat.dispose(); obrazky(); mat.needsUpdate = true }, get on() { return on } };
})();
