// Ultra: ďaleký svet, plynulé stromy, tráva a viac máp tieňov. Pri Krásnej a Rýchlej sa z tohto súboru nič nekreslí ani nepočíta.
const UL = (() => {
const T = THREE, CH = 500, KD = 5200, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
let R, scene, on = false, geo, mats, M, amb = 1.85, cas = 0, noc = 0;
// Hodnoty spoločné pre všetky materiály (shader ich použije, len keď ich pozná)
const U = {
  uLod: { value: new T.Vector4(140, 185, 430, 540) },   // prechod blízky → stredný strom, stredný strom → obrázok
  uBl: { value: new T.Vector2(58, 72) },                  // prechod stromu so všetkými vetvičkami na blízky
  uSn: { value: 0 },                                      // posun zrna medzi snímkami
  uHz: { value: new T.Vector4() },                        // útlm vzduchu: rozptyl po farbách + opar
  uK: { value: new Float32Array(16).fill(.001) },         // vzdialené mapy tieňov: mierka, posun, počet bodov; hĺbka, sklon, zapnutie
  uK2: { value: null }, uK3: { value: null }, uNoc: { value: 0 }, uLes: { value: null },
  uSon: { value: null }, uSonP: { value: new T.Vector4() },   // skutočné okolie auta (kocka so šiestimi obrazmi) a jeho stred
  uOb: { value: null }, uObM: { value: new T.Matrix4() }, uObP: { value: new T.Vector4(1, 1, 0, 0) },   // obraz z minulej snímky so vzdialenosťou v alfe
  uZe: { value: new T.Color(0, 0, 0) }, uZs: { value: new T.Vector3(0, 1, 0) }, uDe: { value: null },   // svetlo odrazené od zeme, smer slnka, drobné nerovnosti povrchov
  uHo: { value: new Float32Array(48) },                    // farba oblohy pri obzore v 16 smeroch: do nej sa stráca diaľka
  uLa: { value: Array.from({ length: 6 }, () => new T.Vector4()) }
};
{ const o = T.UniformsUtils.clone; T.UniformsUtils.clone = u => Object.assign(o(u), U) }

// ---------- skutočná obloha (HDRI, pozri AUTORI.md) ----------
// V pamäti je vždy len obloha dennej doby, ktorá sa práve hrá: malá rozmazaná v plnom rozsahu jasu (.bin) a drobná kresba ako pomer k nej (.jpg).
const HO = `uniform vec3 uHo[16];vec3 obzor(float x,float z){float f=(atan(z,x)*.1591549+1.)*16.,k=floor(f);int i=int(mod(k,16.)),j=int(mod(k+1.,16.));f-=k;return mix(uHo[i],uHo[j],f*f*(3.-2.*f));}`;
const NEBO = { den: 4, vecer: 4, noc: 7 }; let nk = null, nc = null, nz = null;
const nebo = {
  HO, get kto() { return nk },
  mat: env => new T.ShaderMaterial({ depthTest: false, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: null }, b: { value: null }, hi: { value: 4 }, sd: { value: new T.Vector3(0, 1, 0) }, sc: { value: new T.Color() }, gr: { value: new T.Color() }, env: { value: env }, uSb: U.uSb, uHo: U.uHo, uSn: U.uSn },
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 vD;uniform sampler2D t,b;uniform vec3 sd,sc,gr;uniform float hi,env,uSb,uSn;${HO}
    void main(){vec3 d=normalize(vD),o=obzor(d.x,d.z);float y=max(d.y,0.),m=dot(d,sd);
    // slnko v obrázku je presne v strede šírky a v správnej výške, stačí ho otočiť k slnku hry
    vec2 q=vec2(fract((atan(d.z,d.x)-atan(sd.z,sd.x))*.1591549+.5),asin(min(y,1.))*.6366198);
    float R=hi+3.,z=fract(52.9829189*fract(dot(gl_FragCoord.xy+uSn,vec2(.06711056,.00583715))))-.5;
    vec3 c=textureLod(b,q,0.).rgb*exp2(textureLod(t,q,env>0.||uSb>0.?2.:0.).rgb*R-3.+z*R/255.);
    // kotúč slnka alebo mesiaca len v priamom pohľade; v odrazoch a okolitom svetle nie je, svieti už svetlo hry
    if(env<=0.&&uSb<=0.)c+=sc*(smoothstep(.99985,.99995,m)*60.+pow(max(m,0.),6000.)*3.);
    c=mix(c,o,exp(-y*y*900.));if(d.y<0.)c=env>0.?mix(o,gr,smoothstep(0.,-.12,d.y)):o;gl_FragColor=vec4(c*(env>0.?env:1.),1.+uSb*999.);}` }),
  // vráti true, keď je obloha pripravená; inak ju začne sťahovať a potom zavolá hotovo
  daj(k, hotovo) {
    if (nk === k) { nc = null; return true } if (nc === k || nz === k) return false; nc = k; const i = new Image(); i.src = `obloha/${k}.jpg`;
    Promise.all([i.decode(), fetch(`obloha/${k}.bin`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer() })]).then(([, a]) => {
      if (nc !== k) return; nebo.zahod(); const t = nebo.t = new T.Texture(i), h = new Uint16Array(a), b = nebo.b = new T.DataTexture(h, 128, 32, T.RGBAFormat, T.HalfFloatType);
      t.minFilter = T.LinearMipmapLinearFilter; t.wrapS = b.wrapS = T.RepeatWrapping; b.minFilter = b.magFilter = T.LinearFilter; t.needsUpdate = b.needsUpdate = true; R.initTexture(t); i.src = ''; t.image = { width: 4096, height: 1024 };
      const f = q => { const e = q >> 10 & 31, m = (q & 1023) / 1024; return e ? 2 ** (e - 15) * (1 + m) : m / 16384 }, H = nebo.h = new Float32Array(48);
      // obzor: priemer spodných riadkov okolo každého zo 16 smerov
      for (let j = 0; j < 16; j++) for (let c = 0; c < 3; c++) { let s = 0, w = 0; for (let x = -10; x <= 10; x++) { const g = 11 - Math.abs(x), p = (j * 8 + x + 128) % 128; s += f(h[p * 4 + c]) * g; w += g } H[j * 3 + c] = s / w }
      nk = k; nc = null; hotovo(k);
    }).catch(() => { if (nc === k) { nebo.zahod(); nz = k; hotovo(k) } });
  },
  zahod() { nc = nz = null; if (!nk) return; nk = null; nebo.t.dispose(); nebo.b.dispose(); nebo.t = nebo.b = null },
  nastav(m, o, d) { const u = m.uniforms; u.t.value = nebo.t; u.b.value = nebo.b; u.hi.value = NEBO[nk]; u.sd.value.copy(d); u.sc.value.set(o.sun).multiplyScalar(o.night ? .25 : 1); u.gr.value.set(o.gr) },
  // skutočný obzor, otočený k slnku; kým sa obloha sťahuje, obzor nakreslenej oblohy
  obzor(o, d) {
    const V = U.uHo.value, a = Math.atan2(d.z, d.x), h = new T.Color(o.hor), n = [1.6, 1.2, .8], l = Math.hypot(d.x, d.z);
    for (let j = 0; j < 16; j++) { const w = j / 16 * Math.PI * 2, x = ((w - a) / Math.PI / 2 + 1.5) % 1 * 16, i = Math.floor(x), f = x - i, s = Math.pow(Math.max(0, (Math.cos(w) * d.x + Math.sin(w) * d.z) / l), 5) * o.k * .1; for (let c = 0; c < 3; c++) V[j * 3 + c] = nk ? nebo.h[i % 16 * 3 + c] * (1 - f) + nebo.h[(i + 1) % 16 * 3 + c] * f : h.toArray()[c] * (1 + (n[c] - 1) * s) }
  }
};

// ---------- odrazy ----------
// Lesklé plochy odrážajú najprv to, čo je v obraze (okná, výklady, voda), potom kocku s okolím auta a až napokon oblohu.
const ODRAZ = `uniform samplerCube uSon;uniform vec4 uSonP;uniform sampler2D uOb;uniform mat4 uObM;uniform vec4 uObP;uniform sampler2D uDe;uniform vec3 uZe,uZs;
  // slnko sa odráža od zeme nahor a od osvetlených stien naproti, preto tienisté steny nie sú ploché
  vec3 zeme(vec3 n){return uZe*((.5-.5*n.y)*1.3+max(0.,-dot(n.xz,uZs.xz))*(1.-.5*abs(n.y)));}
  vec3 svetP(){return cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz;}
  // vzdialenosť domov a stromov je v alfe kocky, preto odraz sedí aj na boku auta a plynulo sa posúva
  vec4 sonda(vec3 P,vec3 r,float ro){vec3 o=P-uSonP.xyz;float v=uSonP.w*smoothstep(42.,16.,length(o));if(v<=0.)return vec4(0.);vec3 d=normalize(o+r*clamp(textureLod(uSon,r,4.).a,1.5,400.));d=normalize(o+r*clamp(textureLod(uSon,d,3.5).a,1.5,400.));return vec4(min(textureLod(uSon,d,ro*6.).rgb,vec3(30.)),v);}
  vec4 obraz(vec3 P,vec3 r,float st,float mip){if(uObP.z<=0.)return vec4(0.);vec3 p=P;float t=0.;
    for(int i=0;i<13;i++){p+=r*st;t+=st;vec4 c=uObM*vec4(p,1.);vec2 q=c.xy/c.w*.5+.5;if(c.w<=.1||q.x<0.||q.y<0.||q.x>1.||q.y>1.)break;float d=c.w-texelFetch(uOb,ivec2(q*uObP.xy),0).a;
      if(d>0.&&d<st*1.4+.25){vec3 a=p-r*st,b=p;for(int k=0;k<4;k++){vec3 m=(a+b)*.5;c=uObM*vec4(m,1.);if(c.w>texelFetch(uOb,ivec2((c.xy/c.w*.5+.5)*uObP.xy),0).a)b=m;else a=m;}c=uObM*vec4(b,1.);q=c.xy/c.w*.5+.5;vec2 e=smoothstep(vec2(0.),vec2(.09),q)*smoothstep(vec2(0.),vec2(.09),1.-q);return vec4(min(textureLod(uOb,q,mip*min(1.,t*.25)).rgb,vec3(20.)),e.x*e.y);}st*=1.45;}return vec4(0.);}`;
{ const C = T.ShaderChunk, k = 'envmap_physical_pars_fragment'; C[k] = C[k].replace('return PI * envMapColor.rgb * envMapIntensity;', '\n#ifdef SHADOWMAP_TYPE_PCF\nreturn (PI*envMapColor.rgb*(.5+.3*worldNormal.y)+zeme(worldNormal))*envMapIntensity;\n#else\nreturn PI * envMapColor.rgb * envMapIntensity;\n#endif\n').replace('#if defined( USE_ENVMAP )', '#ifdef SHADOWMAP_TYPE_PCF\n' + ODRAZ + '\n#endif\n#if defined( USE_ENVMAP )').replace('vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );', `vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );
  #ifdef SHADOWMAP_TYPE_PCF
  vec3 c=envMapColor.rgb*envMapIntensity;if(roughness<.6){vec3 P=svetP();vec4 z=sonda(P,reflectVec,roughness);c=mix(c,z.rgb,z.a*smoothstep(.6,.45,roughness));
  #ifdef ZRK
    if(roughness<.3){z=obraz(P+normalize((vec4(normal,0.)*viewMatrix).xyz)*.05,reflectVec,.5,roughness*8.);c=mix(c,z.rgb,z.a);}
  #endif
  }return c;
  #endif`).replace('return envMapColor.rgb * envMapIntensity;\n\t\t#else\n\t\t\treturn vec3( 0.0 );\n\t\t#endif\n\t}\n#endif', '#ifndef SHADOWMAP_TYPE_PCF\nreturn envMapColor.rgb * envMapIntensity;\n#endif\n#else\nreturn vec3( 0.0 );\n#endif\n}\n#endif') }
// Drobné nerovnosti: zrno omietky, kameňa a škridly, hrboľatá zem. DET: 1 zem, 2 omietka, 3 strecha, 4 kameň a drevo
T.ShaderChunk.normal_fragment_maps += `
#if defined(SHADOWMAP_TYPE_PCF)&&defined(DET)
if(roughness>.35){vec3 P=svetP(),wn=normalize((vec4(normal,0.)*viewMatrix).xyz);float vz=length(vViewPosition);
#if DET==1
  vec2 d=(textureLod(uDe,P.xz*.0023,3.).xy-.5)*.9*smoothstep(4000.,900.,vz)+(texture2D(uDe,P.zx*.019).xy-.5)*.34*smoothstep(320.,60.,vz)+(texture2D(uDe,P.xz*.17).xy-.5)*.75*smoothstep(80.,12.,vz);
  normal=normalize(normal+(viewMatrix*vec4(d.x,0.,d.y,0.)).xyz);
#else
  #ifdef USE_MAP
  float zk=1.-smoothstep(30.,110.,vz);if(zk>0.){vec2 ux=dFdx(vUv),uy=dFdy(vUv);float h=dot(texture2D(map,vUv).rgb,vec3(.333)),hx=dot(texture2D(map,vUv+ux).rgb,vec3(.333))-h,hy=dot(texture2D(map,vUv+uy).rgb,vec3(.333))-h;
  vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2)*zk*(DET==2?.02:DET==3?.07:.045)+normal*1e-7);}
  #endif
  if(vz<160.){vec3 tx=abs(wn.y)>.8?vec3(1.,0.,0.):normalize(vec3(wn.z,0.,-wn.x)),ty=cross(wn,tx);vec2 q=vec2(dot(P,tx),dot(P,ty));
  vec2 d=(texture2D(uDe,q*.11).xy-.5)*(DET==2?.16:.2)*smoothstep(160.,60.,vz)+(texture2D(uDe,q*.83).xy-.5)*(DET==2?.3:.36)*smoothstep(45.,8.,vz);normal=normalize(normal+(viewMatrix*vec4(tx*d.x+ty*d.y,0.)).xyz);}
#endif
}
#endif
`;
function zrno() {   // dlaždicová mapa: sklon do strán, výška, škvrny
  const n = 512, h = new Float32Array(n * n), f = new Float32Array(n * n), D = new Uint8Array(n * n * 4); let sd = 7; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (const [o, p, a] of [[h, 6, .3], [h, 14, .24], [h, 34, .2], [h, 80, .14], [h, 180, .09], [f, 4, .5], [f, 11, .3], [f, 40, .2]]) { const g = Float32Array.from({ length: p * p }, rn); for (let y = 0; y < n; y++) { const v = y * p / n, j = v | 0, t = v - j, b = t * t * (3 - 2 * t), J = j * p, K = (j + 1) % p * p; for (let x = 0; x < n; x++) { const u = x * p / n, i = u | 0, c = u - i, e = c * c * (3 - 2 * c), I = (i + 1) % p, q = g[J + i], w = g[K + i]; const m = q + (g[J + I] - q) * e, l = w + (g[K + I] - w) * e; o[y * n + x] += (m + (l - m) * b) * a } } }
  const B = v => Math.max(0, Math.min(255, v)); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = y * n + x, q = o * 4; D[q] = B(127.5 + (h[y * n + (x + n - 1) % n] - h[y * n + (x + 1) % n]) * 1500); D[q + 1] = B(127.5 + (h[(y + n - 1) % n * n + x] - h[(y + 1) % n * n + x]) * 1500); D[q + 2] = B(h[o] * 263); D[q + 3] = B(f[o] * 255) }
  const t = new T.DataTexture(D, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = t.needsUpdate = true; t.anisotropy = 4; return t;
}
const povrchy = () => { const m = SV.mats, t = STAV.mt; return [[m.ground, 1], ...fasady().map(q => [q, 2]), [m.con, 2], [m.roof, 3], [t.om, 2], [t.ka, 4], [t.te, 4], [t.sk, 3], [t.pl, 3], [t.dl, 4], [t.si, 4], [t.dr, 4]].filter(q => q[0]) };
// Sklo v textúre fasády sa pozná podľa tmavej modrastej farby; dostane lesk, každá tabuľa s trochu iným sklonom
function okna(m) {
  m.defines.ZRK = 1; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat gm;{vec3 c=diffuseColor.rgb;gm=smoothstep(1.2,1.5,c.b/max(c.r,.002))*smoothstep(.6,.42,dot(c,vec3(.333)));}')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.05,gm);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec2 t=floor(vUv*8.);vec3 h=fract(sin(vec3(dot(t,vec2(12.9,78.2)),dot(t,vec2(39.3,11.1)),dot(t,vec2(73.1,52.2))))*43758.5)-.5;normal=normalize(mix(normal,geometryNormal,gm)+h*.035*gm);}')
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor=mix(material.specularColor,vec3(.2),gm);material.diffuseColor*=1.-.5*gm;') }; m.needsUpdate = true;
}
const sklo = () => [SV.mats.glass, STAV.mt.gl, STAV.mt.gz].filter(Boolean), fasady = () => ['w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6'].map(k => SV.mats[k]);
// Lak hráčovho auta má vlastnú náhradu okolia (auta.js); keď beží skutočný odraz, ustúpi mu
function lakAuta(car) {
  if (!on) return; car.root.traverse(o => { const m = o.material; if (!m || !m.vlo || m.sonU) return; const f = m.onBeforeCompile, k = m.customProgramCacheKey; m.sonU = 1; m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('okol(clearcoatRadiance,rq,.012),LAKM)', 'okol(clearcoatRadiance,rq,.012),LAKM*SONM)').replace('oko1(radiance,rq,.3),LAKM)', 'oko1(radiance,rq,.3),LAKM*SONM)').replace('#define LAKM 1.', '#define LAKM 1.\n#ifdef SHADOWMAP_TYPE_PCF\n#define SONM (1.-uSonP.w)\n#else\n#define SONM 1.\n#endif') }; m.customProgramCacheKey = () => k.call(m) + 'son'; m.needsUpdate = true });
}
// Kocka: každú snímku jedna strana, po šiestich sa vymení za predošlú
let kA, kB, kub, ks = 0, skc = 0; const kS = new T.Vector3();
function sonda(P, car) {
  if (!on || skc++ % ST.so && U.uSonP.value.w) return; if (!kub) { const n = () => new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); kA = n(); kB = n(); kub = new T.CubeCamera(.4, 420, kB); ks = 0; U.uSonP.value.w = 0 }
  if (kS.distanceTo(P) > 60) { ks = 0; U.uSonP.value.w = 0 } const n = U.uSonP.value.w ? 1 : 6, D = U.uLod.value, d0 = D.z, d1 = D.w, V = [], sk = (o, v) => { if (o && o.visible !== v) { V.push(o); o.visible = v } }, sh = R.shadowMap.autoUpdate, ob = U.uObP.value.z, vo = SV.VODA.on.value;
  sk(car.root, false); for (const m of dl) sk(m, false); for (const m of bliz) sk(m, false); for (const c of bun.values()) sk(c.g, false); for (const c of SV.chunks.values()) { const q = Math.hypot(c.x - P.x, c.z - P.z); if (q > 700) sk(c.g, false); else if (c.u) { c.u.n.forEach((n, k) => { sk(n, false); sk(c.u.m[k], false) }); sk(c.u.i, true) } }
  D.z = -2; D.w = -1; R.shadowMap.autoUpdate = false; U.uObP.value.z = 0; SV.VODA.on.value = 0; U.uSb.value = 1; const rt0 = R.getRenderTarget();
  for (let i = 0; i < n; i++) { if (!ks) { kS.set(P.x, P.y + .95, P.z); kub.position.copy(kS); kub.updateMatrixWorld() } R.setRenderTarget(kB, ks); kB.texture.generateMipmaps = ks === 5; R.render(scene, kub.children[ks]); if (++ks === 6) { ks = 0; [kA, kB] = [kB, kA]; U.uSon.value = kA.texture; U.uSonP.value.set(kS.x, kS.y, kS.z, 1) } }
  R.setRenderTarget(rt0); U.uSb.value = 0; D.z = d0; D.w = d1; R.shadowMap.autoUpdate = sh; U.uObP.value.z = ob; SV.VODA.on.value = vo; for (const o of V) o.visible = !o.visible;
}
U.uSb = { value: 0 };

// Tuja z drobných vetvičiek okolo tmavého jadra
function tuja(J = 7, kr = 1, zv = 1) {
  const r = SV.rng(8), P = [], N = [], V = [], K = [], c = new T.Color(), a = new T.Color('#1f3a1b'), b = new T.Color('#6a9449'), R0 = y => y < .6 ? .34 + y * .3 : .52 * Math.pow(Math.max(0, 1 - (y - .6) / 1.95), .75), put = (p, n, u, k) => { P.push(...p); N.push(...n); V.push(...u); K.push(k.r, k.g, k.b) };
  for (let j = 0; j < J; j++) for (let i = 0; i < J; i++) { const q = (i, j) => { const w = i / J * 6.28318, y = j / J * 2.3, k = R0(y) * .8; return [[Math.cos(w) * k, y, Math.sin(w) * k], [Math.cos(w), .3, Math.sin(w)]] }, A = q(i, j), B = q(i + 1, j), C = q(i + 1, j + 1), D = q(i, j + 1); c.set('#1c3017'); for (const e of [A, D, C, A, C, B]) put(e[0], e[1], [.31, .25], c) }
  for (let i = 0; i < 130; i += kr) { const w = i * 2.39996, y = .02 + Math.pow(i / 130, .9) * 2.2, k = R0(y) * (.72 + r() * .2), X = Math.cos(w), Z = Math.sin(w), h = (.3 + r() * .22) * zv, s = (.17 + r() * .09) * zv, t = r() * 1.2 - .6, tx = -Z * Math.cos(t), tz = X * Math.cos(t), ty = Math.sin(t) * .4, o = .12 + r() * .1, q = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([e, f]) => [X * (k + o * f) + tx * s * e, y + h * f + ty * s * e, Z * (k + o * f) + tz * s * e]), u = [[.515, .02], [.515, .98], [.995, .98], [.995, .02]]; c.copy(a).lerp(b, cl(y / 2.6 + r() * .5)); for (const e of [0, 1, 2, 0, 2, 3]) put(q[e], [X, .45, Z], u[e], c) }
  for (let i = 0; i < V.length; i += 2) if (V[i] < .5) { V[i] = .6; V[i + 1] = .3 } else { V[i] = .008 + (V[i] - .515) * 1.008; V[i + 1] = .508 + (V[i + 1] - .02) * .244 }   // výrez vetvy smreka zo STROM.listy
  const g = new T.BufferGeometry(); for (const [k, x, z] of [['position', P, 3], ['normal', N, 3], ['uv', V, 2], ['color', K, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(x, z)); return g;
}
// ---------- obrázky stromov: osem strán každého druhu, farba a sklon listov ----------
const NA = 8, NT = 7; let atlF, atlN, rozm;
function obrazky() {
  const F = 256, sc = new T.Scene(), c = new T.OrthographicCamera(-1, 1, 1, 0, -20, 20), D = geo.zblizka, st = [R.getRenderTarget(), R.autoClear, R.getClearColor(new T.Color()), R.getClearAlpha(), R.shadowMap.autoUpdate];
  const rt = () => new T.WebGLRenderTarget(F * NA, F * NT, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: 4 });
  const m = new T.ShaderMaterial({ vertexColors: true, side: T.DoubleSide, uniforms: { t: { value: listy }, n: { value: 0 } }, vertexShader: 'varying vec2 u;varying vec3 k,q;void main(){u=uv;k=color;q=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D t;uniform float n;varying vec2 u;varying vec3 k,q;void main(){vec4 c=texture2D(t,u);if(c.a<.4)discard;gl_FragColor=n>.5?vec4(normalize(q)*.5+.5,1.):vec4(sqrt(c.rgb/max(c.a,.3)*k),1.);}' });
  rozm = D.map(g => { g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position; let r = 0; for (let i = 0; i < p.count; i++) r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); return new T.Vector3(r * 2.04, b.max.y - Math.max(-.2, b.min.y) + .1, Math.max(-.2, b.min.y)) });
  R.shadowMap.autoUpdate = false; atlF = rt(); atlN = rt();
  for (const [t, k] of [[atlF, 0], [atlN, 1]]) {
    m.uniforms.n.value = k; R.setRenderTarget(t); R.setClearColor(k ? new T.Color(.5, .8, .7) : new T.Color(.42, .52, .3), 0); R.autoClear = false; R.clear();
    D.forEach((g, i) => { const q = rozm[i], me = new T.Mesh(g, m); me.frustumCulled = false; sc.add(me); c.left = -q.x / 2; c.right = q.x / 2; c.bottom = q.z; c.top = q.z + q.y; c.updateProjectionMatrix(); for (let a = 0; a < NA; a++) { const w = (a + .5) / NA * 6.28318; c.position.set(Math.sin(w), 0, Math.cos(w)); c.lookAt(0, 0, 0); t.viewport.set(a * F, i * F, F, F); t.scissor.copy(t.viewport); t.scissorTest = true; R.setRenderTarget(t); R.render(sc, c) } sc.remove(me) });
    t.viewport.set(0, 0, F * NA, F * NT); t.scissorTest = false;
  }
  R.setRenderTarget(st[0]); R.autoClear = st[1]; R.setClearColor(st[2], st[3]); R.shadowMap.autoUpdate = st[4]; m.dispose();
}
const ZAN = { value: 0 }; // priebeh výmeny ďalekých stromov za skutočné
function obrMat(def) {
  const m = new T.MeshStandardMaterial({ roughness: .95 }); m.defines = { ...m.defines, ...def, PRES: '.6' }; m.side = T.DoubleSide;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { aF: { value: atlF.texture }, aN: { value: atlN.texture }, rz: { value: rozm }, zan: ZAN });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 ia,ib;uniform vec3 rz[${NT}];uniform vec4 uLod;varying vec2 vI;varying vec3 vT,vR,vF;varying float vD;`)
      .replace('#include <begin_vertex>', `vec3 wp=ia.xyz+modelMatrix[3].xyz;vec2 dv=cameraPosition.xz-wp.xz;float dd=length(dv);dv/=max(dd,.01);vD=smoothstep(uLod.z,uLod.w,dd);
      float kb=floor(ib.w*255.+.5);int ty=int(mod(kb,8.));float q=floor(kb/8.)/31.;vec3 rr=rz[ty];vR=vec3(dv.y,0.,-dv.x);vF=vec3(dv.x,0.,dv.y);
      vec3 transformed=ia.xyz+vD0(vD)*(vR*position.x*rr.x*ia.w+vec3(0.,(rr.z+position.y*rr.y)*ia.w*(.86+q*.42),0.));
      float fr=floor(fract(atan(dv.x,dv.y)/6.28318+q*7.3+1.)*${NA}.);vI=(vec2(fr,float(ty))+vec2(position.x+.5,position.y)*.985+.0075)/vec2(${NA}.,${NT}.);vT=ib.rgb*ib.rgb;`)
      .replace('void main() {', 'float vD0(float d){return d>0.?1.:0.;}\nvoid main() {');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vI;varying vec3 vT,vR,vF;varying float vD;uniform sampler2D aF,aN;uniform float zan;${SV.SUMOK}`)
      .replace('#include <map_fragment>', `vec4 ob=texture2D(aF,vI);vec2 tq=vI*vec2(${NA * 256}.,${NT * 256}.);float ml=max(0.,.5*log2(max(dot(dFdx(tq),dFdx(tq)),dot(dFdy(tq),dFdy(tq)))));
      if(ob.a*(1.+ml*.16)<.5)discard;{float n=sumok();if(n>=vD)discard;
      #ifdef PRICH
        if(n>=zan)discard;
      #endif
      #ifdef ODCH
        if(n<zan)discard;
      #endif
      }diffuseColor.rgb=ob.rgb*ob.rgb*vT;`)
      .replace('#include <normal_fragment_begin>', 'vec3 ns=texture2D(aN,vI).rgb*2.-1.;vec3 normal=normalize((viewMatrix*vec4(vR*ns.x+vec3(0.,ns.y,0.)+vF*ns.z,0.)).xyz);vec3 geometryNormal=normal;float faceDirection=1.;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + SV.PRESVIT)
      .replace('vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;', 'vec3 totalSpecular = reflectedLight.indirectSpecular * .3;');
  };
  return m;
}
// Každý strom má vlastnú farbu, veľkosť a výšku podľa miesta, kde stojí
const kf = new T.Color(), hs = (x, z) => { const q = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return q - Math.floor(q) };
function lisi(x, z, k) { const a = hs(x, z), b = hs(z, x + 3.1), c = hs(x + 7.7, z - 1.3), d = Math.sin(x * .011 + 1.3) * Math.sin(z * .009); if (k === 0 || k === 2 || k === 6) kf.setHSL(.2 + a * .2, .04 + b * .12, .62 + c * .3); else if (a > .93 && k !== 1) kf.setHSL(.14 + b * .03, .18 + b * .16, .7 + c * .14); else kf.setHSL(.15 + a * .14 + d * .03, .06 + b * .18, .6 + c * .34); return { s: .8 + b * b * .55, q: a * 31 | 0 } }
// Les v údolí: prevažne smrek a borovica v súvislých porastoch, buky a brezy v pásoch
const zl = v => v - Math.floor(v);
function les(x, z, h, v) {
  const n = Math.sin(x * .0061 + Math.sin(z * .0043) * 2) * Math.sin(z * .0053 + 1.7 + Math.sin(x * .0037) * 2), c = cl(.84 + (h - 400) / 900 + n * .45, .35, .97), q = zl(v * 57.31);
  if (v < c) return q < (Math.sin(x * .0047 + 2) * Math.sin(z * .0061 + .6) > .05 ? .68 : .12) ? 6 : 0; return q < .62 ? 1 : q < .74 ? 3 : 4;
}
// L = [x, y, z, veľkosť, natočenie, druh]
function obrMesh(L, ox, oz, m) {
  const g = new T.InstancedBufferGeometry(), n = L.length, A = new Float32Array(n * 4), K = new Uint8Array(n * 4); let y0 = 1e9, y1 = -1e9;
  g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  L.forEach(([x, y, z, s, a, t], i) => { const v = lisi(x, z, t); A.set([x - ox, y, z - oz, s * v.s], i * 4); y0 = Math.min(y0, y); y1 = Math.max(y1, y); K.set([Math.sqrt(kf.r) * 255, Math.sqrt(kf.g) * 255, Math.sqrt(kf.b) * 255, t + 8 * v.q], i * 4) });
  g.setAttribute('ia', new T.InstancedBufferAttribute(A, 4)); g.setAttribute('ib', new T.InstancedBufferAttribute(K, 4, true)); g.instanceCount = n; g.boundingSphere = new T.Sphere(new T.Vector3(0, (y0 + y1) / 2 + 6, 0), Math.hypot(370, (y1 - y0) / 2 + 14));
  const me = new T.Mesh(g, m); me.position.set(ox, 0, oz); me.receiveShadow = true; return me;
}

// ---------- ďaleké domy: jeden zlúčený kus na 500 × 500 m, okná a svetlá kreslí shader ----------
function domMat() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vO;uniform float uNoc;').replace('#include <emissivemap_fragment>', `if(vO.y>-50.){vec2 c=vO/vec2(3.2,3.),w=fwidth(c),f=fract(c);float k=1.-smoothstep(.35,1.1,max(w.x,w.y)),o=mix(.2,step(.28,f.x)*step(f.x,.72)*step(.3,f.y)*step(f.y,.78),k)*step(0.,vO.y);
      vec2 id=floor(c);float h=fract(sin(dot(id,vec2(12.99,78.23)))*43758.5);diffuseColor.rgb*=1.-.62*o;totalEmissiveRadiance+=vec3(1.,.62,.27)*uNoc*o*mix(.34,step(.66,h),k)*1.5;}`) };
  return m;
}
const HOR = [0, 1, 0], NIC = [0, -99];
function dom(W, b) {
  if (b.sk || b.k === 11) return; const n = b.x.length; let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { const h = SV.hHr(b.x[i], b.z[i]); lo = Math.min(lo, h); hi = Math.max(hi, h) } const y0 = lo - 1.5, top = (lo + hi) / 2 + (b.h || 6), C = SV.farba(b), K = b.rc, S = b.x[0] * 7 % 40 | 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = b.x[j] - b.x[i], dz = b.z[j] - b.z[i], l = Math.hypot(dx, dz); if (l < .4) continue; const N = [dz / l, 0, -dx / l], a = [b.x[i], y0, b.z[i]], c = [b.x[j], y0, b.z[j]], d = [b.x[j], top, b.z[j]], e = [b.x[i], top, b.z[i]], u = S * 3.2, v = lo - y0, h = top - lo; W.tri(a, c, d, N, [u, -v], [u + l, -v], [u + l, h], C); W.tri(a, d, e, N, [u, -v], [u + l, h], [u, h], C) }
  const G = b.s && n < 13 ? SV.casti(b) : null;
  if (!G || !G.L.length) { const s = b.x.map((x, i) => new T.Vector2(x, b.z[i])); for (const t of n === 4 ? [[0, 1, 2], [0, 2, 3]] : T.ShapeUtils.triangulateShape(s, [])) W.tri(...t.map(i => [s[i].x, top, s[i].y]), HOR, NIC, NIC, NIC, K); return }
  for (const { u0, u1, v0, v1 } of G.L) {
    const al = u1 - u0 >= v1 - v0, w = al ? v1 - v0 : u1 - u0, H = Math.min(5.4, w * (w > 10 ? .28 : .36)), o = .4, P = (a, c, y) => { const q = al ? G.P(a, c) : G.P(c, a); return [q[0], y, q[1]] }, a0 = (al ? u0 : v0) - o, a1 = (al ? u1 : v1) + o, c0 = (al ? v0 : u0) - o, c1 = (al ? v1 : u1) + o, cm = (c0 + c1) / 2, A = P(a0, cm, top + H), B = P(a1, cm, top + H);
    for (const c of [c0, c1]) { const D = P(a0, c, top - .15), E = P(a1, c, top - .15), m = P(a0, cm, 0), nx = D[0] - m[0], nz = D[2] - m[2], l = Math.hypot(nx, nz) || 1, q = Math.hypot(H, l), N = [nx / l * H / q, l / q, nz / l * H / q]; W.tri(D, E, B, N, NIC, NIC, NIC, K); W.tri(D, B, A, N, NIC, NIC, NIC, K) }
    for (const [a, X] of [[a0 + o, a1], [a1 - o, a0]]) { const D = P(a, c0 + o, top), E = P(a, c1 - o, top), F = P(a, cm, top + H - .1), m = P(X, cm, 0), nx = F[0] - m[0], nz = F[2] - m[2], l = Math.hypot(nx, nz) || 1; W.tri(D, E, F, [nx / l, 0, nz / l], NIC, NIC, NIC, C) }
  }
}

// ---------- ďaleké lampy: v noci bodky svetla v dedinách a v meste ----------
let lamM;
function lampy(P, ox, oz) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P.map((v, i) => i % 3 === 0 ? v - ox : i % 3 === 2 ? v - oz : v), 3)); const m = new T.Points(g, lamM); m.position.set(ox, 0, oz); m.renderOrder = 4; m.visible = noc > 0; return m }

// ---------- ďaleké časti sveta (500 × 500 m), od najbližšej ----------
const bun = new Map(), kraj = new Map(), Q = [], key = (i, j) => i + j * 4096; let kde = null, vym = null;
const maChunk = (a, b) => { const c = SV.chunks.get(key(a, b)); return c && c.ok && c.u ? c : null };
function* stavBunku(c) {
  const { a, b } = c, X0 = a * CH, Z0 = b * CH, ox = c.x, oz = c.z, r = SV.rng((a + 60) * 7919 + (b + 60) * 104729), L = [], st = 10.5, vnu = X0 >= 0 && Z0 >= 0 && ox < M.wx && oz < M.wz, mx = M.cw * 10 - 1, mz = M.cz * 10 - 1; c.g = new T.Group(); c.g.visible = !maChunk(a, b);
  for (let i = 0; i < CH; i += st) {
    for (let j = 0; j < CH; j += st) { const x = X0 + i + r() * st, z = Z0 + j + r() * st, k = SV.cls(SV.zrkadlo(x, mx), SV.zrkadlo(z, mz)), v = r(), f = k === 5, v2 = r(), v3 = r(); if (k === 6 || !f && v > (k === 3 ? .17 : k === 1 ? .004 : k === 4 ? .03 : .035)) continue; const h = SV.hHr(x, z); if (f && r() < .85) { const X = x + 4 + r() * 5, Z = z + 4 + r() * 5, e = r() * 6.28; L.push([X, SV.hHr(X, Z) - .3, Z, 1.2 + r() * 1.1, e, les(X, Z, h, r())]) } const con = v2 < (k === 3 ? .42 : .22), an = v * 63 % 6.28, q = an * 7.31 % 1; L.push([x, h - .3, z, (f ? 1.35 : .8) + v3 * (f ? 1.1 : .7), an, f ? les(x, z, h, v2) : con ? 0 : q < .42 ? 1 : q < .62 ? 3 : 4]) }
    if (i % 108 < 13) yield;
  }
  const s = vnu && SV.byChunk.get(key(a, b)), P = [];
  if (s) {
    for (const [li, i] of s.l) { const w = SV.lines[li], l = w.l[i + 1] - w.l[i]; if (w.t !== 1) continue; for (let d = r() * 9; d < l; d += 9) for (const e of [-1, 1]) if (r() < .55) { const t = d / l, o = e * (w.hw + 2 + r() * 6), x = w.x[i] + (w.x[i + 1] - w.x[i]) * t + w.nx[i] * o, z = w.z[i] + (w.z[i + 1] - w.z[i]) * t + w.nz[i] * o, an = r() * 6.28; L.push([x, SV.hHr(x, z) - .3, z, .8 + r() * .7, an, an * 7.31 % 1 < .5 ? 1 : 4]) } }
    for (const [wi, i] of s.r) { const w = SV.ways[wi], l = w.l[i + 1] - w.l[i]; if (w.b > 3) continue; for (let d = Math.ceil(w.l[i] / 25) * 25; d < w.l[i + 1]; d += 25) { const t = (d - w.l[i]) / l, x = w.x[i] + (w.x[i + 1] - w.x[i]) * t, z = w.z[i] + (w.z[i + 1] - w.z[i]) * t, e = (d / 25 | 0) % 2 ? 1 : -1; if (SV.cls(x, z) === 3) { if (e > 0 && w.b) P.push(x, SV.hHr(x, z) + 7.4, z) } else if (!w.br && w.b !== 3 && r() < .5) { const o = e * (w.w / 2 + 5 + r() * 9), X = x + w.nx[i] * o, Z = z + w.nz[i] * o, an = r() * 6.28; L.push([X, SV.hHr(X, Z) - .3, Z, .6 + r() * .8, an, an * 7.31 % 1 < .5 ? 1 : 4]) } } }
    yield; const W = new SV.Buf(); let q = 0; for (const bi of s.b) { dom(W, SV.B()[bi]); if (++q % 25 === 0) yield }
    const me = W.mesh(mats.domyD, ox, oz); if (me) { me.receiveShadow = false; c.g.add(me) } yield;
  }
  if (L.length) c.g.add(c.s = obrMesh(L, ox, oz, mats.obrU)); if (P.length) c.g.add(c.l = lampy(P, ox, oz)); scene.add(c.g); c.ok = 1;
}
// Krajina za okrajom mapy: zrkadlové pokračovanie terénu, aby sa svet nekončil rovnou hranou
function krajina(I, J) {
  const H1 = SV.H1(), gw = M.gw, gh = M.gh, cs = M.cs, n = 40, ri = i => { i = Math.abs(i) % (2 * gw - 2); return i > gw - 1 ? 2 * gw - 2 - i : i }, rj = j => { j = Math.abs(j) % (2 * gh - 2); return j > gh - 1 ? 2 * gh - 2 - j : j }, h = (i, j) => H1[rj(j) * gw + ri(i)], P = [], N = [], V = [], X = [], v = new T.Vector3();
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const a = I * n + i, b = J * n + j; P.push(i * cs, h(a, b), j * cs); v.set(h(a - 1, b) - h(a + 1, b), 2 * cs, h(a, b - 1) - h(a, b + 1)).normalize(); N.push(v.x, v.y, v.z); V.push(ri(a) * cs / (M.cw * 10), 1 - rj(b) * cs / (M.cz * 10)) }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = I * n + i, b = J * n + j; if (a >= 0 && b >= 0 && a < gw - 1 && b < gh - 1) continue; const p = j * (n + 1) + i, q = p + n + 1; X.push(p, q, p + 1, p + 1, q, q + 1) }
  if (!X.length) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(V, 2)); g.setIndex(X); const m = new T.Mesh(g, mats.ground); m.position.set(I * n * cs, 0, J * n * cs); return m;
}
const zmaz = c => { scene.remove(c.g); c.g?.traverse(o => o.geometry?.dispose()) };
function svet(px, pz, ms) {
  const I = Math.floor(px / CH), J = Math.floor(pz / CH), n = Math.ceil(KD / CH);
  if (kde !== key(I, J)) {
    kde = key(I, J); const d = c => Math.hypot(c.x - px, c.z - pz);
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const a = I + i, b = J + j, k = key(a, b); if (i * i + j * j > n * n + 1 || bun.has(k)) continue; const c = { a, b, x: (a + .5) * CH, z: (b + .5) * CH }; c.it = stavBunku(c); bun.set(k, c); Q.push(c) }
    for (const [k, c] of bun) if (d(c) > KD + 900) { zmaz(c); bun.delete(k); const q = Q.indexOf(c); if (q >= 0) Q.splice(q, 1) } Q.sort((a, b) => d(b) - d(a));
    const s = 40 * M.cs, m = Math.ceil((KD + 600) / s), A = Math.floor(px / s), B = Math.floor(pz / s), r = c => Math.hypot(Math.max(0, Math.abs((c.I + .5) * s - px) - s / 2), Math.max(0, Math.abs((c.J + .5) * s - pz) - s / 2));
    for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const c = { I: A + i, J: B + j }, k = key(c.I, c.J); if (kraj.has(k) || r(c) > KD + 600) continue; c.g = krajina(c.I, c.J); if (c.g) scene.add(c.g); kraj.set(k, c) } for (const [k, c] of kraj) if (r(c) > KD + 1500) { if (c.g) { scene.remove(c.g); c.g.geometry.dispose() } kraj.delete(k) }
  }
  const t = performance.now(); while (Q.length && performance.now() - t < ms) { const c = Q[Q.length - 1]; if (maChunk(c.a, c.b) && Math.hypot(c.x - px, c.z - pz) < 1900) { Q.pop(); bun.delete(key(c.a, c.b)); if (c.g) zmaz(c); continue } if (c.it.next().done) { Q.pop(); c.it = null } }
}
// ---------- stromy v častiach mapy: podrobný → riedky → obrázok ----------
let rob = null; const fr = new T.Frustum(), pm = new T.Matrix4(), gu = new T.Sphere();
const poz = new T.Matrix4(), otc = new T.Quaternion(), oe = new T.Euler(), vp = new T.Vector3(), vs = new T.Vector3();
function* pridaj(c) {
  const u = { n: [], m: [], i: null, l: null }, D = [[], [], [], [], [], [], []], L = []; if (c.trees) c.trees.forEach((t, k) => { if (t) for (const q of t.L) { const d = k !== 2 && k !== 5 && SV.cls(q[0], q[2]) === 5 ? les(q[0], q[2], q[1], zl(q[4] * 3.17)) : k; D[d].push([q[0], q[1], q[2], q[3], q[4], d]) } });
  // hustejší les: ďalšie stromy a podrast ďalej od ciest, kam sa autom nedostaneš
  const X0 = c.a * CH, Z0 = c.b * CH, r = SV.rng(c.a * 5881 + c.b * 9973), sl = SV.byChunk.get(key(c.a, c.b)), cesty = sl && (sl.r.length || sl.l.length || sl.p.length), st = 9;
  for (let i = 0; i < CH; i += st) { for (let j = 0; j < CH; j += st) { const x = X0 + i + r() * st, z = Z0 + j + r() * st, v = r(), w = r(), e = r() * 6.28; if (SV.cls(x, z) !== 5) continue; const d = cesty ? Math.min(SV.near(x, z).d, SV.nearP(x, z).d + 4) : 99; if (d < 5 || cesty && (SV.onPad(x, z, 3) || !STAV.volno(x, z))) continue; const h = SV.hAt(x, z); if (d < 13 || v < .22) D[5].push([x, h - .75, z, .4 + w * .4, e, 5]); else { const k = les(x, z, h, (v - .22) / .78); D[k].push([x, h - .15, z, 1.1 + w * 1.1, e, k]) } } if (i % 48 < st) yield }
  // siete po štvrtinách (250 m), aby sa kreslili len tie, ktoré treba; poradie = štvrtina * NT + druh
  for (let k = 0; k < NT; k++) for (let e = 0; e < 4; e++) {
    const Q = D[k].filter(t => (t[0] > c.x ? 1 : 0) + (t[2] > c.z ? 2 : 0) === e), K = e * NT + k; if (!Q.length) continue; let y0 = 1e9, y1 = -1e9; const n = new T.InstancedMesh(geo.plny[k], mats.leafU, Q.length); n.position.set(c.x, 0, c.z);
    Q.forEach(([x, y, z, s, a], i) => { const v = lisi(x, z, k), h = hs(x + 1.7, z), q = s * v.s * (k === 2 ? 1.05 : 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y); n.setMatrixAt(i, poz.compose(vp.set(x - c.x, y, z - c.z), otc.setFromEuler(oe.set((h - .5) * .1, a, (h * 7 % 1 - .5) * .1)), vs.set(q, q * (.86 + v.q / 31 * .42), q))); n.setColorAt(i, kf); L.push(Q[i]) });
    n.sx = c.x + (e & 1 ? 125 : -125); n.sz = c.z + (e & 2 ? 125 : -125); n.gula = new T.Sphere(new T.Vector3(n.sx - c.x, (y0 + y1) / 2 + 6, n.sz - c.z), Math.hypot(190, (y1 - y0) / 2 + 16)); n.castShadow = n.receiveShadow = true; n.visible = false; const m = new T.InstancedMesh(geo.riedke[k], mats.leafM, Q.length); m.instanceMatrix = n.instanceMatrix; m.instanceColor = n.instanceColor; m.position.copy(n.position); m.gula = n.gula; m.receiveShadow = true; m.visible = false; c.g.add(n, m); u.n[K] = n; u.m[K] = m; yield }
  if (L.length) { u.i = obrMesh(L, c.x, c.z, mats.obrU); u.i.visible = false; c.g.add(u.i) } yield;
  if (c.lmp) { const P = []; for (const q of c.lmp) P.push(q[0] + Math.cos(q[2]) * 1.7, SV.hAt(q[0], q[1]) + 7.4, q[1] - Math.sin(q[2]) * 1.7); c.g.add(u.l = lampy(P, c.x, c.z)) }
  if (c.trees) for (const t of c.trees) if (t) t.n.visible = t.f.visible = false; c.u = u; blN++;
}
function stromy(px, pz, cam, ms) {
  fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const D = U.uLod.value; let nov = null, nd = 1e9;
  for (const c of SV.chunks.values()) {
    if (!c.done) continue; const ax = Math.abs(c.x - px), az = Math.abs(c.z - pz), dn = Math.hypot(Math.max(0, ax - 262), Math.max(0, az - 262)), df = Math.hypot(ax + 262, az + 262); if (!c.u) { if (dn < nd) { nd = dn; nov = c } continue }
    const v = dn < 150 || fr.intersectsSphere(c.tb || (c.tb = new T.Sphere(new T.Vector3(c.x, 400, c.z), 420)));
    c.u.n.forEach((n, k) => { const ex = Math.abs(n.sx - px), ez = Math.abs(n.sz - pz), en = Math.hypot(Math.max(0, ex - 137), Math.max(0, ez - 137)), w = v && en < D.w; n.visible = w && en < D.y; c.u.m[k].visible = w && Math.hypot(ex + 137, ez + 137) > D.x }); if (c.u.i) c.u.i.visible = v && df > D.z;
  }
  if (rob && !SV.chunks.has(key(rob.c.a, rob.c.b))) rob = null; if (!rob && nov) rob = { c: nov, it: pridaj(nov) }; const t0 = performance.now(); while (rob && performance.now() - t0 < ms) if (rob.it.next().done) rob = null;
  // výmena ďalekých častí za postavené, prelínaním
  if (!vym) { const A = []; for (const c of bun.values()) if (c.ok) { const h = maChunk(c.a, c.b), d = Math.hypot(c.x - px, c.z - pz); if (h && c.g.visible) A.push([c, h]); else if (!h && !c.g.visible) c.g.visible = true; else if (h && d < 1700) { zmaz(c); bun.delete(key(c.a, c.b)) } else if (h) c.g.visible = false } if (A.length) { vym = { t: 0, A }; for (const [c, h] of A) { if (c.s) c.s.material = mats.obrO; if (h.u.i) h.u.i.material = mats.obrP } } }
}
// Najbližšie stromy so všetkými vetvičkami: spoločné siete, ktoré sa plnia podľa miesta kamery
let bliz = [], blN = 0, blS = -1; const blP = new T.Vector3(1e9, 0, 0);
function blizke(x, z) {
  const r = U.uBl.value.y; for (const m of bliz) if (m) m.visible = r > 1; if (r <= 1 || blS === blN && Math.hypot(x - blP.x, z - blP.z) < 5) return; blS = blN; blP.set(Math.round(x), 0, Math.round(z));
  for (let k = 0; k < NT; k++) {
    const V = []; for (const c of SV.chunks.values()) { if (c.u) for (let e = 0; e < 4; e++) { const n = c.u.n[e * NT + k]; if (!n || Math.abs(n.sx - x) > 145 + r || Math.abs(n.sz - z) > 145 + r) continue; const a = n.instanceMatrix.array; for (let i = 0, o = 12; i < n.count; i++, o += 16) if (Math.hypot(a[o] + c.x - x, a[o + 2] + c.z - z) < r + 7) V.push([n, i, c.x - blP.x, c.z - blP.z]) } }
    let m = bliz[k]; if (V.length && (!m || m.kap < V.length)) { if (m) { scene.remove(m); m.dispose() } const q = Math.ceil(V.length * 1.5) + 8; m = bliz[k] = new T.InstancedMesh(geo.zblizka[k], mats.leafB, q); m.kap = q; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(q * 3), 3); m.frustumCulled = false; m.receiveShadow = true; scene.add(m) }
    if (!m) continue; const A = m.instanceMatrix.array, K = m.instanceColor.array; V.forEach(([n, i, dx, dz], j) => { A.set(n.instanceMatrix.array.subarray(i * 16, i * 16 + 16), j * 16); A[j * 16 + 12] += dx; A[j * 16 + 14] += dz; K.set(n.instanceColor.array.subarray(i * 3, i * 3 + 3), j * 3) }); m.count = V.length; m.position.copy(blP); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
  }
}
function vymena(dt) {
  if (!vym) return; vym.t += dt / 1.1; ZAN.value = Math.min(1, vym.t); if (vym.t < 1) return;
  for (const [c, h] of vym.A) { if (h.u?.i) h.u.i.material = mats.obrU; if (c.s) c.s.material = mats.obrU; if (c.g) c.g.visible = false } vym = null;
}

// ---------- tráva: rozmiestňuje ju grafická karta podľa máp výšky a povrchu okolo auta ----------
class Okno {      // štvorcová mapa, ktorá sa posúva s autom; dopočítava len nové riadky a stĺpce
  constructor(n, krok, kan, pole, o) { this.n = n; this.k = krok; this.c = kan; this.d = pole; this.X = new Int32Array(n).fill(-1e9); this.Z = new Int32Array(n).fill(-1e9); this.J = []; this.t = new T.DataTexture(pole, n, n, o.format, o.type); Object.assign(this.t, o); this.t.needsUpdate = true }
  posun(px, pz) {
    const { n, k, c, d, X, Z, J } = this, x0 = Math.floor(px / k) - n / 2, z0 = Math.floor(pz / k) - n / 2, A = [], B = []; for (let i = 0; i < n; i++) { const x = x0 + ((i - x0) % n + n) % n, z = z0 + ((i - z0) % n + n) % n; if (X[i] !== x) { X[i] = x; A.push(i) } if (Z[i] !== z) { Z[i] = z; B.push(i) } } if (!A.length && !B.length) return;
    if (A.length + B.length > n * .6) { d.fill(0); J.length = 0; for (let i = 0; i < n; i++) J.push([1, i]) } else { for (const i of A) { for (let j = 0; j < n * c; j += c) d[j * n + i * c] = 0; J.push([1, i]) } for (const j of B) { d.fill(0, j * n * c, (j + 1) * n * c); J.push([0, j]) } }
    const q = ([s, i]) => Math.abs((s ? X[i] : Z[i]) * k - (s ? px : pz)); J.sort((a, b) => q(b) - q(a)); this.t.needsUpdate = true;
  }
  rob(f, ms) { const { J, n, k, X, Z } = this; if (!J.length) return; const t = performance.now(); do { const [s, i] = J.pop(); for (let j = 0; j < n; j++) s ? f(j * n + i, X[i] * k, Z[j] * k) : f(i * n + j, X[j] * k, Z[i] * k) } while (J.length && performance.now() - t < ms); this.t.needsUpdate = true }
}
const DT = 20, HN = 128, MN = 336, HUS = 3600, TR = { value: 150 }; let oH, oM, dl = [], tg = [];
function travaGeo(nb, ohyb, sd) {
  const r = SV.rng(sd), P = [], S = [], K = [], I = []; for (let i = 0; i < nb; i++) { const f = r() * 6.28, q = Math.sqrt(r()) * .3, w = .008 + r() * .007, h = .15 + r() * .24, l = .05 + r() * .13, X = Math.cos(f) * q, Z = Math.sin(f) * q, g = r() * 6.28, dx = Math.cos(g), dz = Math.sin(g), b = P.length / 3, v = (t, s) => { P.push(X + dx * l * t * t, h * t, Z + dz * l * t * t); S.push(-dz * w * s * (1 - t * .55), dx * w * s * (1 - t * .55)); K.push(t, i % 4 / 4) };
    if (ohyb) { v(0, -1); v(0, 1); v(.55, -1); v(.55, 1); v(1, 0); I.push(b, b + 1, b + 3, b, b + 3, b + 2, b + 2, b + 3, b + 4) } else { v(0, -1.25); v(0, 1.25); v(1, 0); I.push(b, b + 1, b + 2) } }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('sir', new T.Float32BufferAttribute(S, 2)); g.setAttribute('kt', new T.Float32BufferAttribute(K, 2)); g.setIndex(I);
  const q = SV.rng(5), A = new Float32Array(HUS * 4); for (let i = 0; i < HUS; i++) A.set([(q() - .5) * DT, (q() - .5) * DT, i / HUS, q()], i * 4); g.setAttribute('ig', new T.InstancedBufferAttribute(A, 4)); g.boundingSphere = new T.Sphere(new T.Vector3(), 17); return g;
}
const RO = d => Math.pow(Math.min(1, 17 / Math.max(d, 1)), 1.25);
function travaMat() {
  const m = new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tH: { value: oH.t }, tM: { value: oM.t }, tG: { value: mats.ground.map }, vt: SV.VODA.t, tr: TR });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 ig;attribute vec2 sir,kt;uniform sampler2D tH,tM,tG;uniform float vt,tr;varying vec3 vTc;float hh(ivec2 i){return texelFetch(tH,i&${HN - 1},0).r;}`)
      .replace('#include <beginnormal_vertex>', `vec2 w=modelMatrix[3].xz+ig.xy;float d=distance(w,cameraPosition.xz),ro=pow(min(1.,17./max(d,1.)),1.25);vec4 mm=texture2D(tM,w/${MN}.);
      float vk=clamp((ro-ig.z)/(ro*.3),0.,1.)*(1.-smoothstep(tr*.72,tr,d))*smoothstep(2.,2.35,mm.r*4.),h=0.;vec3 objectNormal=vec3(0.,1.,0.);
      if(vk>.02){vec2 g=w/2.5,f=fract(g);ivec2 i=ivec2(floor(g));float a=hh(i),b=hh(i+ivec2(1,0)),c=hh(i+ivec2(0,1)),e=hh(i+ivec2(1,1));h=f.x+f.y<=1.?a+(b-a)*f.x+(c-a)*f.y:e+(c-e)*(1.-f.x)+(b-e)*(1.-f.y);objectNormal=normalize(vec3(a-b,2.5,a-c));}`)
      .replace('#include <begin_vertex>', `vec3 transformed=vec3(0.);if(vk>.02){float sc=(.72+ig.w*.85)*vk*(1.+mm.g*.6)*(1.-mm.b*.34),an=ig.w*61.;mat2 ot=mat2(cos(an),sin(an),-sin(an),cos(an));float ws=min(5.,inversesqrt(ro))*(.8+.2*mm.b);
        transformed=vec3(0.,position.y*sc,0.);transformed.xz=ot*(position.xz*(.7+.3*sc)*(1.+smoothstep(20.,90.,d)*.8)+sir*ws);
        float vie=sin(w.x*.21+w.y*.16+vt*1.7)*.6+sin(w.x*.9-w.y*.7+vt*3.1)*.3;transformed.xz+=vec2(vie,vie*.6)*position.y*position.y*sc*1.1;transformed+=vec3(ig.x,h-.015-modelMatrix[3].y,ig.y);}
      vec3 zem=texture2D(tG,vec2(w.x/${M.cw * 10}.,1.-w.y/${M.cz * 10}.)).rgb;vTc=mix(vec3(.05,.102,.016),vec3(.33,.435,.086),kt.x*(.68+kt.y*.42));vTc=mix(vTc,zem*vec3(1.25,1.3,1.05)*(.5+kt.x*.95),.42+.3*smoothstep(30.,120.,d));
      vTc*=.84+.28*sin(w.x*.13+sin(w.y*.11)*2.)*sin(w.y*.17)+.16*sin(w.x*7.1+w.y*5.3);vTc.r*=1.+.2*sin(w.x*.05-w.y*.07)+mm.g*.25;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTc;').replace('#include <map_fragment>', 'diffuseColor.rgb=vTc;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;float faceDirection=1.;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n{float ps=max(0.,dot(-normalize(vViewPosition),directionalLights[0].direction));reflectedLight.directDiffuse*=1.+vec3(2.1,2.2,1.1)*ps*ps*ps;}\n#endif\n').replace('#include <output_fragment>', '#include <output_fragment>\ngl_FragColor.a=2.;'); // alfa 2 = steblá sa v kútoch nestmavujú
  }; return m;
}
function trava(px, pz, ms) {
  oH.posun(px, pz); oM.posun(px, pz); oH.rob((o, x, z) => { oH.d[o] = SV.hAt(x, z) }, ms * .4); oM.rob((o, x, z) => { const c = SV.cls(x + .5, z + .5), q = o * 4; oM.d[q] = Math.max(0, SV.travaD(x + .5, z + .5) + 2) * 63.7; oM.d[q + 1] = c === 1 ? 255 : 0; oM.d[q + 2] = c === 3 ? 255 : 0 }, ms);
  const D = TR.value, n = Math.ceil(D / DT), I = Math.floor(px / DT), J = Math.floor(pz / DT); let k = 0;
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const x = (I + i + .5) * DT, z = (J + j + .5) * DT, d = Math.hypot(Math.max(0, Math.abs(x - px) - DT / 2), Math.max(0, Math.abs(z - pz) - DT / 2)); if (d > D) continue; let m = dl[k++]; if (!m) { m = new T.Mesh(tg[0], mats.travaU); m.receiveShadow = true; m.onBeforeRender = function () { this.geometry.instanceCount = this.kus }; scene.add(m); dl.push(m) } const g = tg[d < 22 ? 0 : d < 58 ? 1 : 2]; m.geometry = g; m.kus = Math.max(1, Math.ceil(HUS * RO(d - 2))); if (m.position.x !== x || m.position.z !== z) m.position.set(x, SV.hAt(x, z), z); m.visible = true }
  for (; k < dl.length; k++) dl[k].visible = false;
}

// ---------- vzdialené mapy tieňov: stredná (±200 m) a široká (±700 m), skladaná po kúskoch ----------
let k2, k3, k3b, M2 = new T.Matrix4(), M3 = new T.Matrix4(), M3n = new T.Matrix4(), sl = null, sn = 0, k3x = 1e9, k3z = 0, k3n = -1, k3d = new T.Vector3(), a1 = new T.Vector3(), a2 = new T.Vector3(), Pz = { x: 0, y: 0, z: 0 }; const K2 = 200, K3 = 700, NK = 3;
function kaskada(q, r, near, far, d) {      // svetlo mimo scény, z ktorého sa kreslí mapa
  const l = new T.DirectionalLight(), s = l.shadow, c = s.camera; l.castShadow = true; s.mapSize.setScalar(q); c.left = c.bottom = -r; c.right = c.top = r; c.near = near; c.far = far; c.updateProjectionMatrix(); s.normalBias = 0; l.d = d; return l;
}
function mier(l, d, x, y, z, r) {      // stred zarovnaný na body mapy, aby sa hrany nechveli
  const tx = 2 * r / l.shadow.mapSize.x, c = x * d.x + y * d.y + z * d.z; a1.set(d.z, 0, -d.x).normalize(); a2.crossVectors(d, a1); const a = Math.round((x * a1.x + z * a1.z) / tx) * tx, b = Math.round((x * a2.x + y * a2.y + z * a2.z) / tx) * tx;
  l.target.position.set(0, 0, 0).addScaledVector(a1, a).addScaledVector(a2, b).addScaledVector(d, c); l.position.copy(l.target.position).addScaledVector(d, l.d); l.updateMatrixWorld(); l.target.updateMatrixWorld();
}
const BIAS = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
function kresli(o, l, cam, r, x, z) {      // hodia tieň riedke stromy, podrobné by boli zbytočne drahé
  const V = []; for (const c of SV.chunks.values()) if (c.u && Math.abs(c.x - x) < r + 420 && Math.abs(c.z - z) < r + 420) c.u.n.forEach((n, k) => { if (Math.abs(n.sx - x) > r + 175 || Math.abs(n.sz - z) > r + 175) { if (n.visible) { V.push([n, c.u.m[k], c.u.m[k].visible, c.u.m[k].geometry]); n.castShadow = false } return } const m = c.u.m[k]; V.push([n, m, m.visible, m.geometry]); n.castShadow = false; m.geometry = geo.tien[k % NT]; m.castShadow = m.visible = true });
  o.call(R.shadowMap, [l], scene, cam); for (const [n, m, v, g] of V) { n.castShadow = true; m.castShadow = false; m.visible = v; m.geometry = g }
}
function tiene(sun) {
  const o = R.shadowMap.render, W = R.shadowMap;
  W.render = function (L, s, cam) {
    if (!on || s !== scene || !W.autoUpdate || !L.length) return o.call(this, L, s, cam);
    const d = sun.d, x = Pz.x, z = Pz.z;
    if (sn++ % ST.k2 === 0 || !k2.shadow.map) { mier(k2, d, x + Pz.sx * 70, Pz.y, z + Pz.sz * 70, K2); kresli(o, k2, cam, K2, x, z); M2.copy(k2.shadow.matrix); U.uK2.value = k2.shadow.map.texture }
    // široká mapa sa prekreslí, keď sa auto pohne alebo pribudnú domy; jedna devätina za snímku
    if (!sl && (Math.hypot(x - k3x, z - k3z) > 60 || k3d.distanceToSquared(d) > 1e-6 || k3n !== pocet && sn % 90 === 0 || k3n < 0)) { k3x = x; k3z = z; k3d.copy(d); k3n = pocet; sl = { i: 0 }; mier(k3b, d, x, Pz.y, z, K3); const c = k3b.shadow.camera; c.clearViewOffset(); c.updateProjectionMatrix(); c.position.setFromMatrixPosition(k3b.matrixWorld); a1.setFromMatrixPosition(k3b.target.matrixWorld); c.lookAt(a1); c.updateMatrixWorld(); M3n.copy(BIAS).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse) }
    if (sl) {
      const S = k3b.shadow, i = sl.i % NK, j = sl.i / NK | 0, cv = S.camera, vp = S.getViewport(0), cc = R.clear; cv.setViewOffset(NK, NK, i, NK - 1 - j, 1, 1); vp.set(i / NK, j / NK, 1 / NK, 1 / NK); if (sl.i) R.clear = () => { };
      kresli(o, k3b, cam, K3, k3x, k3z); R.clear = cc; if (++sl.i === NK * NK) { sl = null; cv.clearViewOffset(); [k3, k3b] = [k3b, k3]; M3.copy(M3n); U.uK3.value = k3.shadow.map.texture; hot3 = 1 }
    }
    o.call(this, L, s, cam); const K = U.uK.value, I = pm.copy(sun.shadow.matrix).invert();
    [[M2, k2, K2, 1], [M3, k3, K3, hot3]].forEach(([m, l, r, z], i) => { const e = mm.multiplyMatrices(m, I).elements, c = l.shadow.camera, t = 2 * r / l.shadow.mapSize.x; K.set([e[0], e[12], e[13], l.shadow.mapSize.x, e[10], e[14], t * 1.1 / (c.far - c.near), z], i * 8) });
  };
}
const mm = new T.Matrix4(); let hot3 = 0, pocet = 0;

// ---------- zapnutie, vypnutie, každá snímka ----------
function init(r, s, sun) { R = r; scene = s; tiene(sun) }
function zapni(u) {
  if (u === on || !SV.mats.ground) return; on = u; geo = SV.geo; mats = SV.mats; M = SV.M;
  if (u) {
    if (!geo.plny) { const F = p => [0, 1, 2, 3, 4, 5, 6].map(k => k === 2 ? p > 1 ? tuja() : p ? tuja(5, 5, 1.8) : tuja(4, 999) : STROM.urob(k, p)); geo.zblizka = F(3); geo.plny = F(2); geo.riedke = F(1); geo.tien = F(0); listy = STROM.listy() } obrazky();
    if (!U.uLes.value) { const A = new Uint8Array(M.cw * M.cz); for (let j = 0; j < M.cz; j++) for (let i = 0; i < M.cw; i++) A[(M.cz - 1 - j) * M.cw + i] = SV.cls(i * 10 + 5, j * 10 + 5) === 5 ? 255 : 0; const t = U.uLes.value = new T.DataTexture(A, M.cw, M.cz, T.RedFormat); t.unpackAlignment = 1; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = t.needsUpdate = true } amb = mats.ground.envMapIntensity;
    for (const [k, d] of [['leafB', { LOD: 1, BL: 2 }], ['leafU', { LOD: 1, BL: 1 }], ['leafM', { LOD: 2, BL: 0 }]]) { const L = mats[k] = mats.leaf.clone(); L.onBeforeCompile = mats.leaf.onBeforeCompile; L.defines = { ...mats.leaf.defines, ...d, PRES: '.6' }; L.map = listy } blS = -1; mats.obrU = obrMat({}); mats.obrP = obrMat({ PRICH: 1 }); mats.obrO = obrMat({ ODCH: 1 }); mats.domyD = domMat();
    lamM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uNoc: U.uNoc, px: U.uPx }, vertexShader: 'uniform float px;varying float k;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float d=-p.z;k=smoothstep(40.,140.,d)*min(1.,420./d)*exp(-d*.00012);gl_PointSize=clamp(1100./d,2.2,7.)*px;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float uNoc;varying float k;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.66,.3)*4.5*uNoc*k*pow(max(0.,1.-r),1.6),0.);}' });
    oH = new Okno(HN, 2.5, 1, new Float32Array(HN * HN), { format: T.RedFormat, type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); oM = new Okno(MN, 1, 4, new Uint8Array(MN * MN * 4), { format: T.RGBAFormat, type: T.UnsignedByteType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping });
    tg = [travaGeo(10, 1, 311), travaGeo(9, 0, 17), travaGeo(7, 0, 29)]; mats.travaU = travaMat(); for (const k of ['leafB', 'leafU', 'leafM', 'obrU', 'obrP', 'obrO', 'domyD', 'travaU']) mats[k].envMapIntensity = amb;
    U.uDe.value ??= zrno(); for (const [m, k] of povrchy()) { (m.defines ??= {}).DET = k; m.needsUpdate = true }
    for (const m of fasady()) okna(m); for (const m of sklo()) { m.defines.ZRK = 1; m.needsUpdate = true }
    k2 = kaskada(2048, K2, 10, 1100, 500); k3 = kaskada(2048, K3, 10, 3200, 1500); k3b = kaskada(2048, K3, 10, 3200, 1500); k3n = -1; hot3 = 0; sl = null; kde = null;
  } else {
    for (const [m] of povrchy()) { delete m.defines.DET; m.needsUpdate = true }
    for (const m of fasady()) { delete m.defines.ZRK; delete m.onBeforeCompile; m.needsUpdate = true } for (const m of sklo()) { delete m.defines.ZRK; m.needsUpdate = true } kA?.dispose(); kB?.dispose(); kub = null; U.uSon.value = U.uOb.value = null; U.uSonP.value.w = U.uObP.value.z = 0;
    for (const c of bun.values()) zmaz(c); bun.clear(); Q.length = 0; for (const c of kraj.values()) if (c.g) { scene.remove(c.g); c.g.geometry.dispose() } kraj.clear(); vym = rob = null; kde = null;
    for (const c of SV.chunks.values()) if (c.u) { for (const m of [...c.u.n, ...c.u.m]) if (m) { c.g.remove(m); m.dispose() } for (const m of [c.u.i, c.u.l]) if (m) { c.g.remove(m); m.geometry.dispose() } c.u = null }
    for (const m of dl) scene.remove(m); dl = []; for (const g of tg) g.dispose(); tg = []; for (const l of [k2, k3, k3b]) l.shadow.map?.dispose(); k2 = k3 = k3b = null; U.uK2.value = U.uK3.value = null; oH.t.dispose(); oM.t.dispose(); atlF.dispose(); atlN.dispose(); lamM.dispose(); for (const m of bliz) if (m) { scene.remove(m); m.dispose() } bliz = []; listy.dispose(); for (const F of [geo.zblizka, geo.plny, geo.riedke, geo.tien]) for (const g of F) g.dispose();
    for (const k of ['leafB', 'leafU', 'leafM', 'obrU', 'obrP', 'obrO', 'domyD', 'travaU']) { mats[k].dispose(); delete mats[k] }
  }
}
let listy; U.uPx = { value: 1 };
// Keď počítač nestíha, uberá sa najprv z najdrahšieho a najmenej viditeľného; rozlíšenie až nakoniec
const STUP = [{ mb: 1, bl: [58, 72], tr: 150, so: 1, k2: 3, ob: 1, ao: 1, l: [140, 185, 430, 540] }, { bl: [58, 72], tr: 150, so: 1, k2: 3, ob: 1, ao: 1, l: [140, 185, 430, 540] }, { bl: [48, 60], tr: 120, so: 2, k2: 5, ob: 1, ao: 1, l: [125, 165, 380, 480] }, { bl: [36, 46], tr: 90, so: 2, k2: 6, ob: 1, ao: 1, l: [110, 150, 330, 420] }, { bl: [26, 34], tr: 80, so: 3, k2: 8, ob: 0, ao: 1, l: [95, 130, 270, 350] }, { bl: [0, .01], tr: 60, so: 4, k2: 10, ob: 0, ao: 0, l: [80, 110, 210, 280] }]; let ST = STUP[0], lv = 0;
function uroven(n) { lv = Math.max(0, Math.min(STUP.length, n)); ST = STUP[Math.min(lv, STUP.length - 1)]; TR.value = ST.tr; U.uLod.value.fromArray(ST.l); U.uBl.value.fromArray(ST.bl); blS = -1; return lv }
function svetlo(o, d) { U.uZs.value.copy(d); U.uZe.value.set(o.sun).multiply(new T.Color(.245, .228, .18)).multiplyScalar(o.si * Math.max(.05, d.y) * 1.15 / o.amb * 1.85) }
function nocne(n) { noc = U.uNoc.value = n; for (const c of bun.values()) if (c.l) c.l.visible = n > 0; for (const c of SV.chunks.values()) if (c.u?.l) c.u.l.visible = n > 0 }
function update(P, cam, dt, ms, cakaju) {
  if (!on) return 0; Pz = { x: P.x, y: P.y, z: P.z, sx: 0, sz: 0 }; const e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; Pz.sx = -e[8] / l; Pz.sz = -e[10] / l; pocet = SV.chunks.size - cakaju;
  svet(P.x, P.z, ms * (cakaju ? .3 : .5)); stromy(P.x, P.z, cam, ms * .35); vymena(dt); blizke(cam.position.x, cam.position.z); trava(cam.position.x + Pz.sx * 8, cam.position.z + Pz.sz * 8, ms * .3); return Q.length;
}
return { U, nebo, uroven, svetlo, get lv() { return lv }, get ST() { return ST }, init, zapni, update, nocne, lakAuta, sonda, zostava: () => Q.length, get on() { return on } };
})();
