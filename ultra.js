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
  uTm: { value: null },                                    // mapa trávy: kde rastie a ako ďaleko je cesta
  uDf: { value: new T.Vector4(0, 0, 0, 1) },               // mäkké svetlo z oblohy: prídavok farby a násobok; odrazy ostávajú
  uVe: { value: 0 },                                      // večer: 1 = nízke slnko presvecuje steblá a listy zboku
  uDz: { value: 0 }, uTd: { value: 0 }, uSv: { value: Array.from({ length: 8 }, () => new T.Vector4()) }, uSc: { value: Array.from({ length: 8 }, () => new T.Vector3()) },   // dážď: zapnutý, čas, svetlá áut a ich farby pre mokrú cestu
  uHo: { value: new Float32Array(48) },                    // farba oblohy pri obzore v 16 smeroch: do nej sa stráca diaľka
  uLa: { value: Array.from({ length: 6 }, () => new T.Vector4()) }
};
// Povrchy z fotiek (textury/, pozri AUTORI.md): meno a skutočná šírka fotky v metroch. FOTO: 1 hlavné cesty a parkoviská, 2 vedľajšie cesty, 3 tráva, 4 omietka, 5 škridla, 6 chodník; tehla a kameň majú FOTO 4 a TEH 1, 2
const FOTKY = [['asphalt_04', 4.04, 1.7, [.247, .231, .218]], ['asphalt_02', 3, 1.1, [.114, .113, .1]], ['zem', 2, .9, [.328, .241, .106], 3], ['steny', 3, 1.2, 0, 4], ['strechy', 2.6, 1.2, 0, 2], ['concrete_pavement', 1.8, 1.4, [.22, .18, .137]], ['tehla', 1.4, 1.2, 0, 2]];
const ft1 = (...c) => { const t = new T.DataTexture(new Uint8Array(c), 1, 1); t.needsUpdate = true; return t }, F0n = ft1(128, 128, 230, 255), F0f = ft1(128, 128, 128, 255), ftV = c => { const t = new T.DataArrayTexture(new Uint8Array([...c, ...c, ...c]), 1, 1, 3); t.needsUpdate = true; return t }, F0 = FOTKY.map(q => q[4] ? { n: ftV([128, 128, 230, 255]), f: ftV([128, 128, 128, 255]) } : ({ n: F0n, f: q[3] ? ft1(...q[3].map(v => v * 255), 255) : F0f }));   // štvrtá hodnota = priemerná farba farebnej fotky, vypíše ju nastroje/textury.py; piata = počet vrstiev (fotky pod sebou v jednom obrázku, farba delená priemerom)
FOTKY.forEach((q, i) => { U[`uF${i + 1}n`] = { value: F0[i].n }; U[`uF${i + 1}f`] = { value: F0[i].f } }); U.uFb = { value: 0 }; U.uFc = { value: new T.Vector3() }; U.uFp = { value: Array.from({ length: 4 }, () => new T.Vector2()) };
{ const o = T.UniformsUtils.clone; T.UniformsUtils.clone = u => Object.assign(o(u), U) }

// ---------- skutočná obloha (HDRI, pozri AUTORI.md) ----------
// V pamäti je vždy len obloha dennej doby, ktorá sa práve hrá: malá rozmazaná v plnom rozsahu jasu (.bin) a drobná kresba ako pomer k nej (.jpg).
// Nahrá obrázok do grafickej karty a potom ho v pamäti zahodí; vráti false, keď sa nahratie nepodarilo. Po obnovení grafiky sa preto musí stiahnuť znova (obnov)
function nahraj(t, i) { const g = R.getContext(); for (let k = 0; k < 9 && g.getError(); k++); R.initTexture(t); const w = i.width, h = i.height; i.src = ''; t.image = { width: w, height: h }; return !g.getError() }
const HO = `uniform vec3 uHo[16];vec3 obzor(float x,float z){float f=(atan(z,x)*.1591549+1.)*16.,k=floor(f);int i=int(mod(k,16.)),j=int(mod(k+1.,16.));f-=k;return mix(uHo[i],uHo[j],f*f*(3.-2.*f));}`;
const NEBO = { den: 4, vecer: 4, noc: 7, dazd: 4 }; let nk = null, nc = null, nz = null;
const nebo = {
  HO, get kto() { return nk },
  mat: env => new T.ShaderMaterial({ depthTest: false, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: null }, b: { value: null }, hi: { value: 4 }, sd: { value: new T.Vector3(0, 1, 0) }, sc: { value: new T.Color() }, gr: { value: new T.Color() }, ja: { value: new T.Vector3(1, 1, 1) }, env: { value: env }, uSb: U.uSb, uHo: U.uHo, uSn: U.uSn },
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 vD;uniform sampler2D t,b;uniform vec3 sd,sc,gr,ja;uniform float hi,env,uSb,uSn;${HO}
    void main(){vec3 d=normalize(vD),o=obzor(d.x,d.z);float y=max(d.y,0.),m=dot(d,sd);
    // slnko v obrázku je presne v strede šírky a v správnej výške, stačí ho otočiť k slnku hry
    vec2 q=vec2(fract((atan(d.z,d.x)-atan(sd.z,sd.x))*.1591549+.5),asin(min(y,1.))*.6366198);
    float R=hi+3.,z=fract(52.9829189*fract(dot(gl_FragCoord.xy+uSn,vec2(.06711056,.00583715))))-.5;
    vec3 c=textureLod(b,q,0.).rgb*exp2(textureLod(t,q,env>0.||uSb>0.?(textureSize(t,0).x>5000?3.:2.):0.).rgb*R-3.+z*R/255.)*ja;
    // kotúč slnka alebo mesiaca len v priamom pohľade; v odrazoch a okolitom svetle nie je, svieti už svetlo hry
    if(env<=0.&&uSb<=0.)c+=sc*(smoothstep(.99985,.99995,m)*60.+pow(max(m,0.),6000.)*3.);
    c=mix(c,o,exp(-y*y*900.));if(d.y<0.)c=env>0.?mix(o,gr,smoothstep(0.,-.12,d.y)):o;gl_FragColor=vec4(c*(env>0.?env:1.),1.+uSb*999.);}` }),
  // vráti true, keď je obloha pripravená; inak ju začne sťahovať a potom zavolá hotovo
  daj(k, hotovo) {
    if (nk === k) { nc = null; return true } if (nc === k || nz === k) return false; nc = k; const i = new Image(); i.src = `obloha/${k}${k === 'vecer' && (R.capabilities.maxTextureSize < 8192 || matchMedia('(pointer:coarse)').matches) ? '_m' : ''}.jpg`;   // večerná má 8192 bodov, telefóny a tablety dostanú polovičnú
   
    Promise.all([i.decode(), fetch(`obloha/${k}.bin`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer() })]).then(([, a]) => {
      if (nc !== k) return; nebo.zahod(); const t = nebo.t = new T.Texture(i), h = new Uint16Array(a), b = nebo.b = new T.DataTexture(h, 128, 32, T.RGBAFormat, T.HalfFloatType);
      t.minFilter = T.LinearMipmapLinearFilter; t.wrapS = b.wrapS = T.RepeatWrapping; b.minFilter = b.magFilter = T.LinearFilter; t.needsUpdate = b.needsUpdate = true; if (!nahraj(t, i)) { t.dispose(); b.dispose(); throw 0 }
      const f = q => { const e = q >> 10 & 31, m = (q & 1023) / 1024; return e ? 2 ** (e - 15) * (1 + m) : m / 16384 }, H = nebo.h = new Float32Array(48);
      // obzor: priemer spodných riadkov okolo každého zo 16 smerov
      for (let j = 0; j < 16; j++) for (let c = 0; c < 3; c++) { let s = 0, w = 0; for (let x = -10; x <= 10; x++) { const g = 11 - Math.abs(x), p = (j * 8 + x + 128) % 128; s += f(h[p * 4 + c]) * g; w += g } H[j * 3 + c] = s / w }
      nk = k; nc = null; hotovo(k);
    }).catch(() => { if (nc === k) { nebo.zahod(); nz = k; hotovo(k) } });
  },
  zahod() { nc = nz = null; if (!nk) return; nk = null; nebo.t.dispose(); nebo.b.dispose(); nebo.t = nebo.b = null },
  nastav(m, o, d) { const u = m.uniforms; u.t.value = nebo.t; u.b.value = nebo.b; u.hi.value = NEBO[nk]; u.sd.value.copy(d); u.ja.value.fromArray(o.ja || [1, 1, 1]); u.sc.value.set(o.kot || o.sun).multiplyScalar(o.night ? .25 : o.kot ? .3 : 1); u.gr.value.set(o.gr) },
  // skutočný obzor, otočený k slnku; kým sa obloha sťahuje, obzor nakreslenej oblohy
  obzor(o, d) {
    const V = U.uHo.value, a = Math.atan2(d.z, d.x), h = new T.Color(o.hor), n = [1.6, 1.2, .8], l = Math.hypot(d.x, d.z);
    for (let j = 0; j < 16; j++) { const w = j / 16 * Math.PI * 2, x = ((w - a) / Math.PI / 2 + 1.5) % 1 * 16, i = Math.floor(x), f = x - i, s = Math.pow(Math.max(0, (Math.cos(w) * d.x + Math.sin(w) * d.z) / l), 5) * o.k * .1; for (let c = 0; c < 3; c++) V[j * 3 + c] = nk ? (nebo.h[i % 16 * 3 + c] * (1 - f) + nebo.h[(i + 1) % 16 * 3 + c] * f) * (o.ja ? o.ja[c] : 1) : h.toArray()[c] * (1 + (n[c] - 1) * s) }
  }
};

// ---------- dážď ----------
// Čiary kvapiek v kvádri okolo kamery, natiahnuté podľa rýchlosti voči kamere. Pod mostom, v lese a v aute neprší: strechu pozná mapa tieňov, lebo svetlo ide v daždi zhora.
const dazd = (() => {
  const N = 9000, B = [22, 13, 22], VD = new T.Vector3(1.1, -9.4, .6), of = new T.Vector3(), pc = new T.Vector3(), vc = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), fa = new T.Vector3(1, 1, 1); let sc, m, prv = 1;
  const mod = (x, k) => (x % k + k) % k;
  function urob() {
    const g = new T.InstancedBufferGeometry(), S = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) S[i] = Math.random(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('s', new T.InstancedBufferAttribute(S, 4)); g.instanceCount = N;
    m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, uniforms: { d: { value: null }, sm: { value: null }, sM: { value: new T.Matrix4() }, ci: { value: new T.Matrix4() }, cb: { value: new T.Vector3() }, o: { value: new T.Vector3() }, c0: { value: new T.Vector3() }, vr: { value: new T.Vector3() }, vp: { value: new T.Vector2() }, fa: { value: fa }, hp: { value: new T.Vector3() }, hd: { value: new T.Vector3() }, hs: { value: 0 }, uLa: U.uLa },
      vertexShader: `attribute vec4 s;uniform sampler2D sm;uniform mat4 sM,ci;uniform vec3 cb,o,c0,vr,fa,hp,hd;uniform vec2 vp;uniform float hs;uniform vec4 uLa[6];varying vec4 vC;varying vec2 vX;
      void main(){vec3 B=vec3(${B.map(v => v.toFixed(1))}),p=mod(s.xyz*B+o-c0,B)-B*.5+c0,q=p-vr*(.6+.5*s.w),w=cameraPosition+p;gl_Position=vec4(2.,2.,2.,1.);vC=vec4(0.);vX=position.xy;
      vec3 l=abs((ci*vec4(w,1.)).xyz-vec3(0.,cb.y,0.));if(all(lessThan(l,cb)))return;
      vec4 h=sM*vec4(w,1.);if(all(lessThan(abs(h.xy-.5),vec2(.49)))&&dot(textureLod(sm,h.xy,0.),vec4(.99609375,.00389099,.0000151992,5.9371e-8))<h.z-.002)return;
      vec4 a=projectionMatrix*vec4(mat3(viewMatrix)*p,1.),b=projectionMatrix*vec4(mat3(viewMatrix)*q,1.);if(a.w<.25||b.w<.25)return;
      vec2 e=(b.xy/b.w-a.xy/a.w)*vp;float L=length(e);if(L<.01)return;vec2 n=vec2(-e.y,e.x)/L;float r=.0028*projectionMatrix[1][1]*vp.y/a.w,k=max(r,.85);vec4 c=mix(a,b,position.y);c.xy+=n*position.x*k/vp*c.w;gl_Position=c;
      // svetlo oblohy, vlastných svetlometov a lámp
      vec3 col=fa;if(hs>0.){vec3 z=w-hp;float x=dot(z,hd);if(x>0.){vec3 y=z-hd*x;float R=.5+x*.34;col+=vec3(1.,.95,.84)*hs*max(0.,1.-dot(y,y)/(R*R))*exp(-x*.07);}}
      for(int i=0;i<6;i++){if(uLa[i].w<=0.)continue;vec3 z=uLa[i].xyz-w;col+=vec3(1.,.68,.34)*uLa[i].w*4./(dot(z,z)+3.)*step(0.,z.y);}
      float D=length(p);vC=vec4(col,min(1.,r/k)*.8*smoothstep(12.,6.,D)*smoothstep(.4,1.4,D));}`,
      fragmentShader: 'uniform sampler2D d;varying vec4 vC;varying vec2 vX;void main(){if(texelFetch(d,ivec2(gl_FragCoord.xy),0).x<gl_FragCoord.z)discard;gl_FragColor=vec4(vC.rgb,vC.a*(1.-vX.x*vX.x)*smoothstep(0.,.25,vX.y)*smoothstep(1.,.6,vX.y));}' }));
    m.frustumCulled = false; sc = new T.Scene(); sc.add(m);
  }
  return {
    farba(c) { if (c) fa.fromArray(c); else prv = 1 },
    kresli(R, ciel, cam, dt, uH, sun, car, hs) {
      if (!sun.shadow.map) return; if (!m) urob(); const u = m.material.uniforms, C = cam.position; U.uTd.value = performance.now() / 1000 % 3600;
      vc.copy(C).sub(pc).divideScalar(Math.max(dt, .001)); if (prv || vc.length() > 110) vc.set(0, 0, 0); pc.copy(C); prv = 0; of.addScaledVector(VD, dt);
      const w = [C.x, C.y, C.z], O = of.toArray().map((v, i) => mod(v, B[i])); of.fromArray(O); u.o.value.fromArray(O.map((v, i) => mod(v - w[i], B[i]))); cam.getWorldDirection(a); u.c0.value.copy(a).multiplyScalar(6.5);
      u.vr.value.copy(VD).sub(vc).multiplyScalar(.034); if (u.vr.value.length() > .9) u.vr.value.setLength(.9); u.d.value = uH.d.value; u.sm.value = sun.shadow.map.texture; u.sM.value.copy(sun.shadow.matrix); u.vp.value.set(ciel.width * .5, ciel.height * .5);
      u.ci.value.copy(car.root.matrixWorld).invert(); u.cb.value.set(car.s.W * .5, (car.s.H || 1.5) * .5, car.s.L * .5); u.hs.value = hs * 90; if (hs) { car.sp.getWorldPosition(u.hp.value); car.sp.target.getWorldPosition(b); u.hd.value.copy(b).sub(u.hp.value).normalize() }
      R.autoClear = false; R.setRenderTarget(ciel); R.render(sc, cam); R.autoClear = true;
    },
    // osem najbližších svetiel áut sa ťahá po mokrej ceste
    svetla(P) { for (const v of U.uSv.value) v.w = 0; const D = Array(8).fill(1e9); return (x, y, z, r, g, b) => { const d = (x - P.x) ** 2 + (z - P.z) ** 2; if (d > 8100) return; let i = 0; for (let j = 1; j < 8; j++) if (D[j] > D[i]) i = j; if (d >= D[i]) return; D[i] = d; U.uSv.value[i].set(x, y, z, cl((90 - Math.sqrt(d)) / 30)); U.uSc.value[i].set(r, g, b) } }
  };
})();
// ---------- odrazy ----------
// Lesklé plochy odrážajú najprv to, čo je v obraze (okná, výklady, voda), potom kocku s okolím auta a až napokon oblohu.
const ODRAZ = `
#ifndef FOTO
#define FOTO 0
#endif
#ifndef TEH
#define TEH 0
#endif
${FOTKY.map((q, i) => `#if FOTO==${i === 6 ? '4&&TEH>0' : i === 3 ? '4&&TEH==0' : i + 1}\nuniform ${q[4] ? 'mediump sampler2DArray' : 'sampler2D'} uF${i + 1}n,uF${i + 1}f;uniform vec3 uFc;uniform vec2 uFp[4];uniform float uFb;\n#define FTN uF${i + 1}n\n#define FTF uF${i + 1}f\n#define FTM ${q[1].toFixed(2)}\n#define FTS ${q[2].toFixed(2)}\n${q[3] ? `#define FTC vec3(${q[3]})\n` : ''}#endif`).join('\n')}
uniform samplerCube uSon;uniform vec4 uSonP;uniform sampler2D uOb;uniform mat4 uObM;uniform vec4 uObP;uniform sampler2D uDe;uniform vec3 uZe,uZs;uniform vec4 uDf;
  // slnko sa odráža od zeme nahor a od osvetlených stien naproti, preto tienisté steny nie sú ploché
  vec3 zeme(vec3 n){return uZe*((.5-.5*n.y)*1.3+max(0.,-dot(n.xz,uZs.xz))*(1.-.5*abs(n.y)));}
  vec3 svetP(){return cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz;}
  // vzdialenosť domov a stromov je v alfe kocky, preto odraz sedí aj na boku auta a plynulo sa posúva
  vec4 sonda(vec3 P,vec3 r,float ro){vec3 o=P-uSonP.xyz;float v=uSonP.w*smoothstep(42.,16.,length(o));if(v<=0.)return vec4(0.);vec3 d=normalize(o+r*clamp(textureLod(uSon,r,4.).a,1.5,400.));d=normalize(o+r*clamp(textureLod(uSon,d,3.5).a,1.5,400.));return vec4(min(textureLod(uSon,d,ro*(log2(float(textureSize(uSon,0).x))-2.)).rgb,vec3(30.)),v);}
  vec4 obraz(vec3 P,vec3 r,float st,float mip){if(uObP.z<=0.)return vec4(0.);vec3 p=P;float t=0.;
    for(int i=0;i<13;i++){p+=r*st;t+=st;vec4 c=uObM*vec4(p,1.);vec2 q=c.xy/c.w*.5+.5;if(c.w<=.1||q.x<0.||q.y<0.||q.x>1.||q.y>1.)break;float d=c.w-texelFetch(uOb,ivec2(q*uObP.xy),0).a;
      if(d>0.&&d<st*1.4+.25){vec3 a=p-r*st,b=p;for(int k=0;k<4;k++){vec3 m=(a+b)*.5;c=uObM*vec4(m,1.);if(c.w>texelFetch(uOb,ivec2((c.xy/c.w*.5+.5)*uObP.xy),0).a)b=m;else a=m;}c=uObM*vec4(b,1.);q=c.xy/c.w*.5+.5;vec2 e=smoothstep(vec2(0.),vec2(.09),q)*smoothstep(vec2(0.),vec2(.09),1.-q);return vec4(min(textureLod(uOb,q,mip*min(1.,t*.25)).rgb,vec3(20.)),e.x*e.y);}st*=1.45;}return vec4(0.);}`;
{ const C = T.ShaderChunk, k = 'envmap_physical_pars_fragment'; C[k] = C[k].replace('return PI * envMapColor.rgb * envMapIntensity;', '\n#ifdef SHADOWMAP_TYPE_PCF\nreturn (PI*envMapColor.rgb*(.5+.3*worldNormal.y)*uDf.a+uDf.rgb*(.7+.3*worldNormal.y)+zeme(worldNormal))*envMapIntensity;\n#else\nreturn PI * envMapColor.rgb * envMapIntensity;\n#endif\n').replace('#if defined( USE_ENVMAP )', '#ifdef SHADOWMAP_TYPE_PCF\n' + ODRAZ + '\n#endif\n#if defined( USE_ENVMAP )').replace('vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );', `vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );
  #ifdef SHADOWMAP_TYPE_PCF
  vec3 c=envMapColor.rgb*envMapIntensity;if(roughness<.6){vec3 P=svetP();vec4 z=sonda(P,reflectVec,roughness);c=mix(c,z.rgb,z.a*smoothstep(.6,.45,roughness));
  #ifdef ZRK
    if(roughness<.3){z=obraz(P+normalize((vec4(normal,0.)*viewMatrix).xyz)*.05,reflectVec,.5,roughness*8.);c=mix(c,z.rgb,z.a);}
  #endif
  }return c;
  #endif`).replace('return envMapColor.rgb * envMapIntensity;\n\t\t#else\n\t\t\treturn vec3( 0.0 );\n\t\t#endif\n\t}\n#endif', '#ifndef SHADOWMAP_TYPE_PCF\nreturn envMapColor.rgb * envMapIntensity;\n#endif\n#else\nreturn vec3( 0.0 );\n#endif\n}\n#endif') }
// Cesty, zem a chodníky majú aj skutočné farby fotky (FTC = jej priemer), domy len kresbu, nerovnosti a drsnosť. Zem a asfalt miešajú dve natočenia fotky, aby sa neopakovala. fN = sklon a drsnosť, fM = kde fotka platí
T.ShaderChunk.map_fragment += `
#ifdef SHADOWMAP_TYPE_PCF
#ifdef FOTO
#if FOTO>0
vec3 fN,fT,fB;float fM=1.;
#if FOTO==3
float zLe=0.,zKs=0.,zMo=0.;
#endif
#if FOTO==4||FOTO==5
float zKov=0.,zMa=0.;
#endif
{vec3 v=(vec4(-vViewPosition,0.)*viewMatrix).xyz;vec2 q;
#if FOTO==4||FOTO==5
  vec3 wn=normalize((vec4(vNormal,0.)*viewMatrix).xyz);fM=step(abs(wn.y),FOTO==4?.7:.985);vec3 tx=fM<.5?vec3(1.,0.,0.):normalize(vec3(wn.z,0.,-wn.x)),ty=cross(wn,tx);v+=cameraPosition;vec2 pm=vec2(dot(v,tx),dot(v,ty));q=pm/FTM;fT=(viewMatrix*vec4(tx,0.)).xyz;fB=(viewMatrix*vec4(ty,0.)).xyz;
#elif FOTO==6
  q=vUv*2.4/FTM;vec3 e1=dFdx(-vViewPosition),e2=dFdy(-vViewPosition);vec2 d1=dFdx(q),d2=dFdy(q);float dt=d1.x*d2.y-d1.y*d2.x;fT=(e1*d2.y-e2*d1.y)*sign(dt);fB=(e2*d1.x-e1*d2.x)*sign(dt);fT/=max(length(fT),1e-9);fB/=max(length(fB),1e-9);
#else
  v+=cameraPosition-uFc;q=vec2(v.x,-v.z)/FTM+uFp[FOTO];fT=(viewMatrix*vec4(1.,0.,0.,0.)).xyz;fB=(viewMatrix*vec4(0.,0.,-1.,0.)).xyz;
#endif
#if FOTO==4
  // steny: 0 omietka, 1 opadaná omietka starých domov, 2 betónový sokel, 3 drevo; fotka dostane farbu domu
  #define OKNO(c) (1.-smoothstep(.3,.5,min(c.r,min(c.g,c.b))))
  float vz=length(vViewPosition),bl=1.-smoothstep(70.,150.,vz),ma=step(.5,vDv.y),se=fract(vDv.z),st=vDv.z>1.&&vDv.z<3.?1.:0.,hz=ma>.5?v.y-vDv.x:9.,he=vDv.y-v.y;vec3 f=vec3(1.);
#ifdef FVR
  float kod=20.;
#else
  float kod=vDv.z;fM*=smoothstep(.5,.7,min(sampledDiffuseColor.r,min(sampledDiffuseColor.g,sampledDiffuseColor.b)));
#endif
  if(kod>5.&&kod<15.){fN=vec3(.5,.5,.42);zKov=1.;}
#if TEH>0
  else{float L=float(TEH-1);if(TEH==2)q*=.56;      // tehla (0) a kameň (1) majú vlastné fotky
#else
  else{float L=kod>15.?3.:hz<.45?2.:0.;q+=se*vec2(3.7,1.9);
#endif
    fN=texture(FTN,vec3(q,L),uFb).rgb;f=texture(FTF,vec3(q,L),uFb).rgb;f*=f*4.;
    float n1=texture2D(uDe,pm*.045+se).b-.5,n2=texture2D(uDe,pm*.19+se).b-.5;
#if TEH==0
    if(L<.5){vec3 g=texture(FTF,vec3(q*.27+.4,0.),uFb).rgb;f*=mix(vec3(1.),g*g*4.,.7);f=mix(vec3(1.),max(f,vec3(.72)),min(1.,.5+.35*step(.7,se)+st));   // väčšina domov je udržiavaná
      if(st>.5){float w=smoothstep(-.04,.1,n1*.7+n2*.8+.12*smoothstep(1.6,.2,hz));vec3 o=texture(FTF,vec3(q*.8,1.),uFb).rgb;f=mix(f*vec3(.95,.93,.9),mix(vec3(.9),o*o*4.,.55),w);fN=mix(fN,texture(FTN,vec3(q*.8,1.),uFb).rgb,w);}}
    if(L>2.5)f=mix(vec3(dot(f,vec3(.333))),f,.3);
#else
    f=mix(vec3(dot(f,vec3(.333))),f,.45);
#endif
    // veľké mäkké rozdiely odtieňa, žiadna stena nie je jednofarebná
    f*=(1.+n1*.42+n2*.16)*(1.+n1*vec3(.13,.02,-.12));
    if(ma>.5&&bl>0.){float si=.4+.8*st+.4*step(.7,se);
      f*=mix(vec3(1.),vec3(.6,.56,.47),bl*min(1.,smoothstep(1.35,.05,hz+n2*1.7)*.4*si));   // špina a odstreknutá voda pri zemi
      if(he>-.02){f*=1.-bl*.34*smoothstep(.75,0.,he);   // tieň v kúte pod strechou
        f*=1.-bl*.15*si*smoothstep(.5,.66,texture2D(uDe,vec2(pm.x*.83+se,pm.y*.03)).b)*smoothstep(2.6,.1,he);}
#if defined(USE_MAP)&&!defined(FVR)
      // stopy po daždi pod okennými parapetmi: okno je o kúsok vyššie v kresbe fasády
      float o=max(OKNO(texture2D(map,vUv+vec2(0.,.022))),max(OKNO(texture2D(map,vUv+vec2(0.,.05)))*.75,OKNO(texture2D(map,vUv+vec2(0.,.085)))*.4));
      f*=1.-bl*.2*si*o*smoothstep(.42,.6,texture2D(uDe,vec2(pm.x*1.37+se,pm.y*.05)).b);
#endif
    }}
#endif
#if FOTO==5
  // strechy: 0 pálená škridla pre červené, 1 bridlica pre sivé; mach len na starších
  float se=fract(vDv.z),st=vDv.z>1.&&vDv.z<3.?1.:0.,sl=0.;
#ifdef USE_COLOR
  sl=1.-step(1.2,vColor.r/max(vColor.b,.01));
#endif
  q+=se*vec2(2.3,5.1);fN=texture(FTN,vec3(q,sl),uFb).rgb;vec3 f=texture(FTF,vec3(q,sl),uFb).rgb;f*=f*4.;f=mix(vec3(dot(f,vec3(.333))),f,.3);
  {float n1=texture2D(uDe,pm*.037+se).b-.5,n2=texture2D(uDe,pm*.9).b-.5,n3=texture2D(uDe,pm*.23+se).b-.5;f*=(1.+n1*.4+n2*.5)*(1.+n1*vec3(.1,0.,-.08));
    zMa=(st+step(.74,se)*.5)*smoothstep(.12,.34,n3+n2*.6+(vDv.y>.5?.12*smoothstep(1.6,0.,v.y-vDv.y):0.));}
#endif
#if FOTO<3||FOTO==6
  fN=texture2D(FTN,q,uFb).rgb;vec3 f=texture2D(FTF,q,uFb).rgb;
#endif
#if FOTO<4
  vec2 w=svetP().xz;float m=smoothstep(.4,.6,texture2D(uDe,w*.031).b*.6+texture2D(uDe,w.yx*.0113+.3).b*.4);vec2 r=vec2(-q.y,q.x)+vec2(.37,.61);
#if FOTO==3
  // zem má vrstvy: 0 tráva, 1 lesná zem; pozdĺž neostrej hranice lesa sa prelínajú
  zLe=smoothstep(.3,.7,texture2D(uLes,vUv).r+(texture2D(uDe,w*.11).b-.5)*.5+(texture2D(uDe,w*.023).b-.5)*.4);vec3 f=vec3(0.);
#define VRS(l,k) {vec3 b=texture(FTN,vec3(r,l),uFb).rgb;fN+=k*mix(texture(FTN,vec3(q,l),uFb).rgb,vec3(b.y,1.-b.x,b.z),m);b=mix(texture(FTF,vec3(q,l),uFb).rgb,texture(FTF,vec3(r,l),uFb).rgb,m);f+=k*b*b*4.;}
  // 2 riečne kamene: pás pri vode podľa výšky nad hladinou, do trávy sa stráca nerovno; pri vode sú mokré a tmavé
  {float br=3.1-4.*texture2D(uTm,w/336.).a,n=texture2D(uDe,w*.047).b-.5,o=texture2D(uDe,w*.31).b-.5;zKs=smoothstep(1.,.35,br+n*2.2+o*1.1)*smoothstep(2.4,1.9,br)*smoothstep(160.,90.,distance(w,cameraPosition.xz));zMo=zKs*smoothstep(.34,.06,br+o*.35);}
  fN=vec3(0.);if(zLe<.99&&zKs<.99)VRS(0.,(1.-zLe)*(1.-zKs))if(zLe>.01&&zKs<.99)VRS(1.,zLe*(1.-zKs))if(zKs>.01)VRS(2.,zKs)f*=FTC;
#else
  vec3 b=texture2D(FTN,r,uFb).rgb;fN=mix(fN,vec3(b.y,1.-b.x,b.z),m);f=mix(f,texture2D(FTF,r,uFb).rgb,m);
#endif
#endif
#if FOTO==5||FOTO==6||TEH>0
  // vlastná kresba škridiel a dlaždíc sa nahradí jej priemernou farbou
  vec3 c0=diffuse*texture2D(map,vUv,14.).rgb;
#ifdef FTC
  c0=mix(c0,FTC,.5);
#endif
  diffuseColor.rgb=mix(diffuseColor.rgb,c0*(.93+.14*texture2D(uDe,q*.043).b),fM);
#endif
#ifdef FTC
  f/=FTC;
#if FOTO<3&&defined(USE_MAP)
  // farba asfaltu je napoly z hry a napoly zo skutočnej fotky; biele čiary ostávajú
  {float a=dot(diffuseColor.rgb,vec3(.333)),b=dot(diffuse*texture2D(map,vUv,14.).rgb,vec3(.333));diffuseColor.rgb=mix(diffuseColor.rgb,FTC*(FOTO==1?.62:1.05)*clamp(a/max(b,.01),.4,1.6),.55*(1.-smoothstep(.22,.42,a)));}
#endif
#endif
  diffuseColor.rgb*=mix(vec3(1.),f,fM);
#if FOTO==5
  {vec3 m=vec3(.062,.075,.022);
#ifdef USE_COLOR
  m/=max(vColor.rgb,vec3(.04));
#endif
  diffuseColor.rgb=mix(diffuseColor.rgb,m*(.5+.7*dot(f,vec3(.333))),min(.6,zMa*.6)*fM);}
#endif
fN.xy=(fN.xy-.5)*2.*FTS*fM;}
#endif
#endif
#endif
`;
// Lak áut (LAKM majú len materiály laku, pozri lakuj a flMat v auta.js): o tretinu slabšie odrazy a mäkší vrchný lak; sklá ostávajú
T.ShaderChunk.lights_physical_fragment += `
#if defined(SHADOWMAP_TYPE_PCF)&&defined(LAKM)&&defined(USE_CLEARCOAT)
material.clearcoat*=1.-.35*LAKM;material.clearcoatRoughness=min(material.clearcoatRoughness+.08*LAKM,1.);material.specularColor*=1.-.2*LAKM;
#endif
#ifdef SHADOWMAP_TYPE_PCF
// drobné nerovnosti, ktoré sa v diaľke nezmestia do bodu obrazu, plochu zdrsnia: nič sa netrbliece
{vec3 a=dFdx(normal),b=dFdy(normal);float v=min((dot(a,a)+dot(b,b))*.6,.3);
#if defined(LAKM)&&defined(USE_CLEARCOAT)
a=dFdx(clearcoatNormal);b=dFdy(clearcoatNormal);lkR=sqrt(.0036+min((dot(a,a)+dot(b,b))*.4,.12));v*=1.-LAKM;
#endif
material.roughness=min(1.,sqrt(material.roughness*material.roughness+v));}
#endif
`;
// Odlesk slnka: na laku malá ostrá iskra s krátkym mäkkým okrajom, na skle krátky zlatý záblesk, na ceste, kove a dreve mäkký pás len proti nízkemu slnku. Jas je zhora obmedzený, farba slnka ostáva
{ const C = T.ShaderChunk, k = 'lights_physical_pars_fragment', a = 'clearcoatSpecular += ccIrradiance * BRDF_GGX( directLight.direction, geometry.viewDir, geometry.clearcoatNormal, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );', b = 'reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometry.viewDir, geometry.normal, material.specularColor, material.specularF90, material.roughness );';
  C[k] = C[k].replace(a, `
#ifdef SHADOWMAP_TYPE_PCF
#ifdef LAKM
clearcoatSpecular+=strop(ccIrradiance*BRDF_GGX(directLight.direction,geometry.viewDir,geometry.clearcoatNormal,material.clearcoatF0,material.clearcoatF90,mix(material.clearcoatRoughness,lkR,LAKM)),mix(5.,11.,LAKM))+LAKM*strop(ccIrradiance*BRDF_GGX(directLight.direction,geometry.viewDir,geometry.clearcoatNormal,material.clearcoatF0,material.clearcoatF90,material.clearcoatRoughness+.06),.2);
#else
clearcoatSpecular+=strop(ccIrradiance*BRDF_GGX(directLight.direction,geometry.viewDir,geometry.clearcoatNormal,material.clearcoatF0,material.clearcoatF90,material.clearcoatRoughness),5.);
#endif
#else
${a}
#endif
`).replace(b, `
#ifdef SHADOWMAP_TYPE_PCF
{vec3 s=irradiance*BRDF_GGX(directLight.direction,geometry.viewDir,geometry.normal,material.specularColor,material.specularF90,material.roughness);float hl=smoothstep(.42,.2,material.roughness),m=mix(.75,7.,hl);
#ifdef LAKM
m=mix(m,.3,LAKM);hl=max(hl,LAKM);
#endif
#ifdef DMAT
if(vDv.y>-.5)
#endif
reflectedLight.directSpecular+=strop(s,m)*mix(mix(.35,1.15,smoothstep(.42,.15,uZs.y)),1.,hl);}
#else
${b}
#endif
`).replace('void RE_Direct_Physical(', `
#ifdef SHADOWMAP_TYPE_PCF
float lkR=.06;
vec3 strop(vec3 s,float m){return s/(1.+max(s.r,max(s.g,s.b))/m);}
#endif
void RE_Direct_Physical(`); if (C[k].split('strop(').length < 6) console.error('odlesk slnka: iná verzia Three.js') }
T.ShaderChunk.roughnessmap_fragment += `
#ifdef SHADOWMAP_TYPE_PCF
#ifdef FOTO
#if FOTO>0
roughnessFactor=mix(roughnessFactor,clamp(fN.z*1.1,.8,1.)*min(1.,roughness*1.25),fM);
#if FOTO==3
roughnessFactor=mix(roughnessFactor,.36,zMo);
#endif
#if FOTO==4
roughnessFactor=mix(roughnessFactor,.4,zKov);
#endif
#endif
#endif
#endif
`;
// Odkvapy, zvody a garážové brány (kov = 10 v údajoch domu) majú mäkký lesk
T.ShaderChunk.roughnessmap_fragment += `
#if defined(SHADOWMAP_TYPE_PCF)&&defined(DMAT)
if(vDv.z>5.)roughnessFactor=.36+.12*texture2D(uDe,svetP().xy*.7).b;
#endif
`;
T.ShaderChunk.metalnessmap_fragment += `
#if defined(SHADOWMAP_TYPE_PCF)&&defined(DMAT)
if(vDv.z>5.)metalnessFactor=.3;
#endif
`;
{ const p = '\n#ifdef SHADOWMAP_TYPE_PCF\n#ifndef FOTO\n#define FOTO 0\n#endif\n#if FOTO==4||FOTO==5||defined(DMAT)\n', k = '\n#endif\n#endif\n', C = T.ShaderChunk; C.uv_pars_vertex += p + 'attribute vec3 aV;varying vec3 vDv;' + k; C.uv_vertex += p + 'vDv=aV;' + k; C.uv_pars_fragment += p + 'varying vec3 vDv;' + k }
// Stĺpy (aV.y = -1) nikdy nedosiahnu jas, od ktorého obraz žiari
T.ShaderChunk.output_fragment = `
#if defined(SHADOWMAP_TYPE_PCF)&&defined(DMAT)
if(vDv.y<-.5)outgoingLight*=min(1.,.6/max(.001,max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b))));
#endif
` + T.ShaderChunk.output_fragment;
// Drobné nerovnosti: zrno omietky, kameňa a škridly, hrboľatá zem. DET: 1 zem, 2 omietka, 3 strecha, 4 kameň a drevo
T.ShaderChunk.normal_fragment_maps += `
#ifdef SHADOWMAP_TYPE_PCF
#if FOTO>0
normal=normalize(normal+fT*fN.x+fB*fN.y);
#endif
#endif
#if defined(SHADOWMAP_TYPE_PCF)&&defined(DET)
if(roughness>.35&&FOTO!=5){vec3 P=svetP(),wn=normalize((vec4(normal,0.)*viewMatrix).xyz);float vz=length(vViewPosition);
#if DET==1
  vec2 d=(textureLod(uDe,P.xz*.0023,3.).xy-.5)*.9*smoothstep(4000.,900.,vz)+(texture2D(uDe,P.zx*.019).xy-.5)*.34*smoothstep(320.,60.,vz);
#if FOTO==0
  d+=(texture2D(uDe,P.xz*.17).xy-.5)*.75*smoothstep(80.,12.,vz);
#endif
  normal=normalize(normal+(viewMatrix*vec4(d.x,0.,d.y,0.)).xyz);
#else
  #ifdef USE_MAP
  float zk=1.-smoothstep(30.,110.,vz);
#if FOTO==4
  zk*=1.-fM;
#endif
if(zk>0.){vec2 ux=dFdx(vUv),uy=dFdy(vUv);float h=dot(texture2D(map,vUv).rgb,vec3(.333)),hx=dot(texture2D(map,vUv+ux).rgb,vec3(.333))-h,hy=dot(texture2D(map,vUv+uy).rgb,vec3(.333))-h;
  vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2)*zk*(DET==2?.02:DET==3?.07:.045)+normal*1e-7);}
  #endif
#if FOTO==0
  if(vz<160.){vec3 tx=abs(wn.y)>.8?vec3(1.,0.,0.):normalize(vec3(wn.z,0.,-wn.x)),ty=cross(wn,tx);vec2 q=vec2(dot(P,tx),dot(P,ty));
  vec2 d=(texture2D(uDe,q*.11).xy-.5)*(DET==2?.16:.2)*smoothstep(160.,60.,vz)+(texture2D(uDe,q*.83).xy-.5)*(DET==2?.3:.36)*smoothstep(45.,8.,vz);normal=normalize(normal+(viewMatrix*vec4(tx*d.x+ty*d.y,0.)).xyz);}
#endif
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
// Fotky sa sťahujú, až keď sa zapne Ultra; dovtedy ich nahradí hladká plocha
const fotky = () => { const m = SV.mats, t = STAV.mt; return [[m.srv, 1], [m.park, 1], [ZN.mats.patch, 1], [m.res, 2], [m.ground, 3], ...fasady().map(q => [q, 4]), [t.om, 4], [t.dr, 4], [t.te, 4], [t.ka, 4], [m.roof, 5], [t.sk, 5], [m.walk, 6], [m.walkA, 6], ...Object.keys(m).filter(k => /^r\d/.test(k)).map(k => [m[k], cestaF(k)])].filter(q => q[0]) };
const cestaF = k => +k[1] > 2 || +k[3] || +k[4] ? 1 : 2;   // cesta s čiarami alebo viacerými pruhmi je hlavná
function foto(m, k) { if (on) { (m.defines ??= {}).FOTO = k; if (m === STAV.mt.dr) m.defines.FVR = 1; const q = m === STAV.mt.te ? 1 : m === STAV.mt.ka ? 2 : 0; if (q) { m.defines.FVR = 1; m.defines.TEH = q } m.needsUpdate = true } }
// Keď sa fotka nestiahne alebo sa nezmestí do karty, skúsi sa o 4 sekundy znova, spolu trikrát; potom v polovičnej veľkosti
let beh = 0; async function nacitajFotky(k = 0, id = ++beh) {
  let zle = 0; for (let i = 0; i < FOTKY.length; i++) for (const p of ['n', 'f']) {
    if (!on || id !== beh) return; const u = U[`uF${i + 1}${p}`], z = F0[i][p]; if (u.value !== z) continue; let g = new Image(); g.src = `textury/${FOTKY[i][0]}_${p}.jpg`;
    try { await g.decode() } catch { zle = 1; continue } if (!on || id !== beh) return;
    if (FOTKY[i][4]) { const v = FOTKY[i][4], n = k > 3 ? g.width >> 1 : g.width, c = document.createElement('canvas'); c.width = n; c.height = n * v; const x = c.getContext('2d'); x.drawImage(g, 0, 0, n, n * v); const t = new T.DataArrayTexture(new Uint8Array(x.getImageData(0, 0, n, n * v).data.buffer), n, n, v); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = t.needsUpdate = true; t.anisotropy = 8; const e = R.getContext(); for (let j = 0; j < 9 && e.getError(); j++); R.initTexture(t); if (e.getError()) { t.dispose(); zle = 1 } else u.value = t; continue }
    if (k > 3) { const c = document.createElement('canvas'); c.width = g.width >> 1; c.height = g.height >> 1; c.getContext('2d').drawImage(g, 0, 0, c.width, c.height); g = c }
    const t = new T.Texture(g); if (p === 'f') { if (FOTKY[i][3]) t.encoding = T.sRGBEncoding; else t.format = T.RedFormat } t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 16; t.needsUpdate = true; if (nahraj(t, g)) u.value = t; else { t.dispose(); zle = 1 }
  }
  if (zle && k < 4) setTimeout(() => { if (on && id === beh) nacitajFotky(k + 1, id) }, 4000);
}
function zahodFotky() { for (let i = 1; i <= FOTKY.length; i++) for (const p of ['n', 'f']) { const u = U[`uF${i}${p}`], z = F0[i - 1][p]; if (u.value !== z) { u.value.dispose(); u.value = z } } }
const povrchy = () => { const m = SV.mats, t = STAV.mt; return [[m.ground, 1], ...fasady().map(q => [q, 2]), [m.con, 2], [m.roof, 3], [t.om, 2], [t.ka, 4], [t.te, 4], [t.sk, 3], [t.pl, 3], [t.dl, 4], [t.si, 4], [t.dr, 4]].filter(q => q[0]) };
// Sklo v textúre fasády sa pozná podľa tmavej modrastej farby; dostane lesk, každá tabuľa s trochu iným sklonom
function okna(m) {
  m.defines.ZRK = 1; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat gm;{vec3 c=diffuseColor.rgb;gm=smoothstep(1.2,1.5,c.b/max(c.r,.002))*smoothstep(.6,.42,dot(c,vec3(.333)));}')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.06,gm);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec2 t=floor(vUv*8.);vec3 h=fract(sin(vec3(dot(t,vec2(12.9,78.2)),dot(t,vec2(39.3,11.1)),dot(t,vec2(73.1,52.2))))*43758.5)-.5;normal=normalize(mix(normal,geometryNormal,gm)+h*.07*gm);}')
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
  if (!on || skc++ % ST.so && U.uSonP.value.w) return; const F = ST.mb ? 512 : 256; if (kub && kA.width !== F) { kA.dispose(); kB.dispose(); kub = null }   // najvyšší stupeň má ostrejšiu kocku
  if (!kub) { const n = () => new T.WebGLCubeRenderTarget(F, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); kA = n(); kB = n(); kub = new T.CubeCamera(.4, 420, kB); ks = 0; U.uSonP.value.w = 0 }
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
// Listy z obrázkov skutočných vetvičiek; kým sa nestiahnu alebo keď sa to nepodarí, ostanú kreslené
let listyN; async function vetvy(k = 0) {
  const g = new Image(), n = new Image(); g.src = 'textury/vetvy_f.webp'; n.src = 'textury/vetvy_n.webp'; try { await Promise.all([g.decode(), n.decode()]) } catch { if (k < 3) setTimeout(vetvy, 4000, k + 1); return }
  STROM.skutocne(listy, g); const t = new T.Texture(n); t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; listyN = t; if (!on) return; for (const m of ['leafB', 'leafU', 'leafM', 'leafZ']) mats[m].normalMap = t; obrazky(1);
}
function obrazky(znova) {
  const F = 256, sc = new T.Scene(), c = new T.OrthographicCamera(-1, 1, 1, 0, -20, 20), D = geo.zblizka, st = [R.getRenderTarget(), R.autoClear, R.getClearColor(new T.Color()), R.getClearAlpha(), R.shadowMap.autoUpdate];
  const rt = () => new T.WebGLRenderTarget(F * NA, F * NT, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: 4 });
  const m = new T.ShaderMaterial({ vertexColors: true, side: T.DoubleSide, uniforms: { t: { value: listy }, n: { value: 0 } }, vertexShader: 'varying vec2 u;varying vec3 k,q;void main(){u=uv;k=color;q=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D t;uniform float n;varying vec2 u;varying vec3 k,q;void main(){vec4 c=texture2D(t,u);if(c.a<.4)discard;gl_FragColor=n>.5?vec4(normalize(q)*.5+.5,1.):vec4(sqrt(c.rgb/max(c.a,.3)*k),1.);}' });
  rozm = D.map(g => { g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position; let r = 0; for (let i = 0; i < p.count; i++) r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); return new T.Vector3(r * 2.04, b.max.y - Math.max(-.2, b.min.y) + .1, Math.max(-.2, b.min.y)) });
  R.shadowMap.autoUpdate = false; if (!znova) { atlF = rt(); atlN = rt() }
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
      varying vec2 vI;varying vec3 vT,vR,vF;varying float vD;uniform sampler2D aF,aN;uniform float zan;${SV.SUMOK}${SV.VECER}`)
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
  const S = vnu ? L.filter(q => !SV.voVode(q[0], q[2], q[3], q[5])) : L; if (S.length) c.g.add(c.s = obrMesh(S, ox, oz, mats.obrU)); if (P.length) c.g.add(c.l = lampy(P, ox, oz)); scene.add(c.g); c.ok = 1;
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
// Živé ploty a kríky z listov namiesto hranatých; miesta majú spoločné s pôvodnou sieťou, aby ich auto vedelo ďalej zlomiť
// ---------- ploty: drevo, kov a betón z fotiek ----------
// Krásna a Rýchla majú jednofarebný plot (geo.fence). V Ultra ho blízko auta nahradí dvojča: tie isté miesta a farby (spoločné polia), diely navyše vedia, z čoho sú.
const PLF = [[.121, .072, .041], [.046, .071, .03], [.271, .242, .163]], pT = {}; let plotG, plotM, plotT;
function plotGeo(P, k) {   // aP: materiál (0 drevo, 1 kov, 2 betón), náhoda dielu, výška vrchu, výška spoja; aU: pozdĺž a naprieč dielu
  const O = { position: [], normal: [], color: [], aP: [], aU: [] }, c = new T.Color(), v = new T.Vector3(), n = new T.Vector3(), X = ['x', 'y', 'z'], J = [.34, 1.16, .32, 1.12, 9, 9, 9, 9][k];
  P.forEach(([g0, col, mx], j) => {
    const g = g0.toNonIndexed(), p = g.attributes.position, q = g.attributes.normal, b = g0.parameters, D = [b.width, b.height, b.depth], L = D.indexOf(Math.max(...D)), mt = k === 0 ? 0 : k === 1 ? col === '#3a3f45' ? 1 : 2 : k < 4 ? 1 : 2, vr = mx.elements[13] + b.height / 2; c.set(col);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); n.fromBufferAttribute(q, i); const N = [n.x, n.y, n.z].findIndex(e => Math.abs(e) > .5), A = N === L ? (L + 1) % 3 : L, B = 3 - N - A; O.aU.push(v[X[A]] + j * .37, mt ? v[X[B]] : v[X[B]] / D[B] + .5);
      v.applyMatrix4(mx); n.transformDirection(mx); O.position.push(v.x, v.y, v.z); O.normal.push(n.x, n.y, n.z); O.color.push(c.r, c.g, c.b); O.aP.push(mt, (j * .618 + .13) % 1, vr, k === 0 && b.height < .9 ? -1 : J);
    }
  });
  const g = new T.BufferGeometry(); for (const a in O) g.setAttribute(a, new T.Float32BufferAttribute(O[a], a === 'aP' ? 4 : a === 'aU' ? 2 : 3)); return g;
}
function plotMat() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, envMapIntensity: amb }); m.onBeforeCompile = s => {
    s.uniforms.plF = pT.f; s.uniforms.plN = pT.n;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aP;attribute vec2 aU;varying vec4 vPl;varying vec3 vPu;').replace('#include <begin_vertex>', `#include <begin_vertex>
      {float h=fract(sin(dot(instanceMatrix[3].xz+modelMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453),e=fract(aP.y*7.13+h);vPl=vec4(aP.x,e,position.y,aP.w);vPu=vec3(aU,aP.z);
      // latky nie sú rovnako vysoké ani celkom zvislé
      if(aP.x<.5&&aP.w>0.){transformed.x+=(position.y-.3)*(e-.5)*.035;transformed.y+=step(.6,position.y)*(fract(e*17.3)-.5)*.05;}}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform mediump sampler2DArray plF,plN;varying vec4 vPl;varying vec3 vPu;').replace('#include <color_fragment>', `#include <color_fragment>
      float plR,plE=0.;vec3 pN,pT,pB;{int L=int(vPl.x+.5);vec3 W=svetP();vec2 q;float y=vPl.z,e=vPl.y;
      if(L==0)q=vec2(vPu.x/1.8+e*7.7,.0375+(floor(e*12.99)+.08+.84*clamp(vPu.y,0.,1.))/13.);else if(L==1)q=vPu.xy/1.3+e*3.3;else{vec3 n=normalize((vec4(vNormal,0.)*viewMatrix).xyz);q=abs(n.y)>.7?W.xz/2.6:vec2(dot(W.xz,vec2(-n.z,n.x)),-W.y)/2.6;}
      pN=texture(plN,vec3(q,float(L))).rgb;vec3 f=pow(texture(plF,vec3(q,float(L))).rgb,vec3(2.2))/(L==0?vec3(PLF0):L==1?vec3(PLF1):vec3(PLF2));f=min(mix(vec3(dot(f,vec3(.333))),f,L==0?.55:.3),vec3(2.4));
      {vec3 e1=dFdx(-vViewPosition),e2=dFdy(-vViewPosition);vec2 d1=dFdx(q),d2=dFdy(q);float dt=d1.x*d2.y-d1.y*d2.x;pT=(e1*d2.y-e2*d1.y)*sign(dt);pB=-(e2*d1.x-e1*d2.x)*sign(dt);pT/=max(length(pT),1e-9);pB/=max(length(pB),1e-9);}
      float n1=texture2D(uDe,vec2(W.x+W.z,W.y)*.83).b,n2=texture2D(uDe,vec2(W.x-W.z,W.y*.6)*.19).b,g=smoothstep(.45,.02,y+(n1-.5)*.4),t=smoothstep(.2,0.,vPu.z-y);
      vec3 c=diffuseColor.rgb*f;plR=mix(.72,1.,pN.b);
      if(L==0){c*=.74+.5*e;c=mix(c,vec3(dot(c,vec3(.333)))*1.45,.4*t);plE=smoothstep(.36,.5,abs(vPu.y-.5));}
      else if(L==1){float r=clamp((smoothstep(.1,.01,abs(y-vPl.w))*.7+g*.4+smoothstep(.62,.72,n1)*.3)*smoothstep(.5,.66,n2+(n1-.5)*.7),0.,.8);c=mix(c,vec3(.2,.08,.03)*(.5+n1),r);plR=mix(.36+.2*pN.b,.95,r);}
      else{c*=.86+.28*n2;c*=1.-.3*t*smoothstep(.4,.7,n1);plR=mix(.82,1.,pN.b);}
      // pri zemi tmavšie, na dreve a betóne trochu machu
      c*=mix(vec3(1.),vec3(.52,.55,.44),g*.8);if(L!=1)c=mix(c,vec3(.07,.095,.035)*(.6+n1),g*smoothstep(.5,.62,n2+(n1-.5)*.6)*.7);
      diffuseColor.rgb=c;pN.xy=(pN.xy-.5)*2.*(L==1?.5:.9)*smoothstep(90.,30.,length(vViewPosition));}`.replace('PLF0', PLF[0]).replace('PLF1', PLF[1]).replace('PLF2', PLF[2]))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(1.,plR,smoothstep(140.,50.,length(vViewPosition)));').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+pT*pN.x+pB*pN.y);')
      // proti nízkemu slnku sa hrany latiek teplo rozsvietia
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS>0\nreflectedLight.directDiffuse+=diffuseColor.rgb*directLight.color*vec3(1.,.8,.55)*plE*uVe*.5*pow(max(0.,dot(-geometry.viewDir,directLight.direction)),5.);\n#endif');
  }; return m;
}
async function plotFotky(k = 0) {
  const vrstvy = async (m, n) => { const g = new Image(); g.src = `textury/ploty_${m}.jpg`; await g.decode(); const c = document.createElement('canvas'); c.width = n; c.height = n * 3; const x = c.getContext('2d'); x.drawImage(g, 0, 0, n, n * 3); const t = new T.DataArrayTexture(new Uint8Array(x.getImageData(0, 0, n, n * 3).data.buffer), n, n, 3); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = t.needsUpdate = true; t.anisotropy = 8; return t };
  try { const f = await vrstvy('f', 1024), n = await vrstvy('n', 512); pT.f = { value: f }; pT.n = { value: n } } catch { if (k < 3) setTimeout(plotFotky, 4000, k + 1); return }
  plotG = SV.geo.plotP.map(plotGeo); { const g = plotG.tien = new T.PlaneGeometry(2.6, .9).rotateX(-Math.PI / 2); g.translate(0, .05, 0) } SV.geo.plotU = [...plotG, plotG.tien];
  // mäkký tieň v tráve pod plotom; zrazenému plotu zmizne
  plotT = new T.MeshBasicMaterial({ color: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); plotT.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=position.z/.45;if(instanceMatrix[1].y<.6)transformed=vec3(0.);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS;').replace('#include <color_fragment>', 'diffuseColor=vec4(0.,0.,0.,.42*pow(max(0.,1.-abs(vS)),2.));') };
}
function plot(e, c) {
  const { s, k } = e, n = new T.InstancedMesh(plotG[k], mats.plot, s.count), t = new T.InstancedMesh(plotG.tien, plotT, s.count); n.instanceMatrix = t.instanceMatrix = s.instanceMatrix; n.instanceColor = s.instanceColor; if (s.gula) n.gula = s.gula;
  for (const m of [n, t]) { m.position.copy(s.position); m.frustumCulled = false; m.visible = s.visible; s.parent.add(m) } n.castShadow = n.receiveShadow = true; e.n = n; e.t = t; s.visible = false; const i = c.near ? c.near.indexOf(s) : -1; if (i >= 0) c.near[i] = n;
}
function neplot(e, c) { if (!e.n) return; const i = c.near ? c.near.indexOf(e.n) : -1; if (i >= 0) c.near[i] = e.s; e.s.visible = e.n.visible; for (const m of [e.n, e.t]) m.parent?.remove(m); e.n = e.t = null }
function ploty(P) { if (!plotG) return; if (!mats.plot) mats.plot = plotMat(); for (const c of SV.chunks.values()) if (c.plo) { const d = Math.max(Math.abs(c.x - P.x), Math.abs(c.z - P.z)) - 250; for (const e of c.plo) { if (!e.n && d < 90) plot(e, c); else if (e.n && d > 130) neplot(e, c); if (e.t) e.t.visible = e.n.visible && lv < 5 } } }
let kc = 0; function zelen(e, c) {
  if (e.n) return;
  const { s, L } = e, n = new T.InstancedMesh(geo.krovie[e.t], mats.leafZ, L ? L.length : s.count); if (L) L.forEach((m, i) => n.setMatrixAt(i, m)); else n.instanceMatrix = s.instanceMatrix;
  const a = n.instanceMatrix.array, X = s.position.x + (s.parent?.position.x || 0), Z = s.position.z + (s.parent?.position.z || 0); for (let i = 0; i < n.count; i++) { lisi(a[i * 16 + 12] + X, a[i * 16 + 14] + Z, 5); n.setColorAt(i, kf) }
  n.position.copy(s.position); n.castShadow = n.receiveShadow = true; if (s.gula) n.gula = s.gula; else n.frustumCulled = false; s.parent.add(n); e.n = n; s.visible = false; const i = c?.near ? c.near.indexOf(s) : -1; if (i >= 0) c.near[i] = n;
}
function nezelen(e, c) { if (!e.n) return; const i = c?.near ? c.near.indexOf(e.n) : -1; if (i >= 0) c.near[i] = e.s; e.s.visible = true; e.n.parent?.remove(e.n); e.n.dispose(); e.n = null }
function* pridaj(c) {
  if (c.kry) for (const e of c.kry) zelen(e, c);
  const u = { n: [], m: [], i: null, l: null }, D = [[], [], [], [], [], [], []], L = []; if (c.trees) c.trees.forEach((t, k) => { if (t) for (const q of t.L) { const d = k !== 2 && k !== 5 && SV.cls(q[0], q[2]) === 5 ? les(q[0], q[2], q[1], zl(q[4] * 3.17)) : k; D[d].push([q[0], q[1], q[2], q[3], q[4], d]) } });
  // hustejší les: ďalšie stromy a podrast ďalej od ciest, kam sa autom nedostaneš
  const X0 = c.a * CH, Z0 = c.b * CH, r = SV.rng(c.a * 5881 + c.b * 9973), sl = SV.byChunk.get(key(c.a, c.b)), cesty = sl && (sl.r.length || sl.l.length || sl.p.length), st = 9;
  for (let i = 0; i < CH; i += st) { for (let j = 0; j < CH; j += st) { const x = X0 + i + r() * st, z = Z0 + j + r() * st, v = r(), w = r(), e = r() * 6.28; if (SV.cls(x, z) !== 5) continue; const d = cesty ? Math.min(SV.near(x, z).d, SV.nearP(x, z).d + 4) : 99; if (d < 5 || cesty && (SV.onPad(x, z, 3) || !STAV.volno(x, z))) continue; const h = SV.hAt(x, z); if (d < 13 || v < .22) { if (!SV.voVode(x, z, .5, 5)) D[5].push([x, h - .75, z, .4 + w * .4, e, 5]) } else { const k = les(x, z, h, (v - .22) / .78); if (!SV.voVode(x, z, 1.1 + w * 1.1, k)) D[k].push([x, h - .15, z, 1.1 + w * 1.1, e, k]) } } if (i % 48 < st) yield }
  // siete po štvrtinách (250 m), aby sa kreslili len tie, ktoré treba; poradie = štvrtina * NT + druh
  for (let k = 0; k < NT; k++) for (let e = 0; e < 4; e++) {
    const Q = D[k].filter(t => (t[0] > c.x ? 1 : 0) + (t[2] > c.z ? 2 : 0) === e), K = e * NT + k; if (!Q.length) continue; let y0 = 1e9, y1 = -1e9; const n = new T.InstancedMesh(geo.plny[k], mats.leafU, Q.length); n.position.set(c.x, 0, c.z);
    Q.forEach(([x, y, z, s, a], i) => { const v = lisi(x, z, k), h = hs(x + 1.7, z), q = s * v.s * (k === 2 ? 1.05 : 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y); n.setMatrixAt(i, poz.compose(vp.set(x - c.x, y, z - c.z), otc.setFromEuler(oe.set((h - .5) * .1, a, (h * 7 % 1 - .5) * .1)), vs.set(q, q * (.86 + v.q / 31 * .42), q))); n.setColorAt(i, kf); L.push(Q[i]) });
    n.sx = c.x + (e & 1 ? 125 : -125); n.sz = c.z + (e & 2 ? 125 : -125); n.gula = new T.Sphere(new T.Vector3(n.sx - c.x, (y0 + y1) / 2 + 6, n.sz - c.z), Math.hypot(190, (y1 - y0) / 2 + 16)); n.castShadow = n.receiveShadow = true; n.visible = false; const m = new T.InstancedMesh(geo.riedke[k], mats.leafM, Q.length); m.instanceMatrix = n.instanceMatrix; m.instanceColor = n.instanceColor; m.position.copy(n.position); m.gula = n.gula; m.receiveShadow = true; m.visible = false; c.g.add(n, m); u.n[K] = n; u.m[K] = m; yield }
  if (L.length) { u.i = obrMesh(L, c.x, c.z, mats.obrU); u.i.visible = false; c.g.add(u.i) } yield;
  if (c.lmp) { const P = []; for (const q of c.lmp) P.push(q[0] + Math.cos(q[2]) * 1.7, SV.hAt(q[0], q[1]) + 7.4, q[1] - Math.sin(q[2]) * 1.7); c.g.add(u.l = lampy(P, c.x, c.z)) }
  if (c.trees) for (const t of c.trees) if (t) t.n.visible = t.f.visible = false; c.u = u; SV.padli(c); blN++;
}
function stromy(px, pz, cam, ms) {
  fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const D = U.uLod.value; let nov = null, nd = 1e9;
  for (const c of SV.chunks.values()) {
    if (!c.done) continue; const ax = Math.abs(c.x - px), az = Math.abs(c.z - pz), dn = Math.hypot(Math.max(0, ax - 262), Math.max(0, az - 262)), df = Math.hypot(ax + 262, az + 262); if (!c.u) { if (dn < nd) { nd = dn; nov = c } continue }
    const v = dn < 150 || fr.intersectsSphere(c.tb || (c.tb = new T.Sphere(new T.Vector3(c.x, 400, c.z), 420)));
    c.u.n.forEach((n, k) => { const ex = Math.abs(n.sx - px), ez = Math.abs(n.sz - pz), en = Math.hypot(Math.max(0, ex - 137), Math.max(0, ez - 137)), w = v && en < D.w; n.visible = w && en < D.y; c.u.m[k].visible = w && Math.hypot(ex + 137, ez + 137) > D.x }); if (c.u.i) c.u.i.visible = v && df > D.z;
  }
  if (kc % 15 === 0) ploty({ x: px, z: pz });
  if (++kc % 30 === 0) for (const c of SV.chunks.values()) if (c.kry) for (const e of c.kry) if (!e.n) zelen(e, c);   // kríky pri domoch, ktoré sa dostavali neskôr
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
const DT = 20, HN = 128, MN = 336, HUS = 6500, TR = { value: 150 }; let oH, oM, dl = [], tg = [];
function travaGeo(nb, cl, sd, kl) {   // nb stebiel z cl článkov, každé inak vysoké, široké a ohnuté; kl = navyše jeden klas
  const r = SV.rng(sd), P = [], S = [], K = [], B = [], I = []; for (let i = 0; i < nb; i++) {
    const f = r() * 6.28, q = Math.sqrt(r()) * .36, w = .008 + r() * r() * .011, h = .13 + Math.pow(r(), 1.5) * .31, l = .03 + r() * r() * .26, pad = r() < .25 ? .4 : .12, X = Math.cos(f) * q, Z = Math.sin(f) * q, g = r() * 6.28, dx = Math.cos(g), dz = Math.sin(g), b = P.length / 3, c = r() * 8 | 0, sr = r();
    const v = (t, s, m) => { P.push(X + dx * l * t * t, h * (t - pad * t * t * t), Z + dz * l * t * t); S.push(-dz * w * s * m, dx * w * s * m); K.push(t, i % 4 / 4); B.push(s * .5 + .5, c, sr) };
    if (cl < 2) { v(0, -1, 1.35); v(0, 1, 1.35); v(1, 0, 0); I.push(b, b + 1, b + 2); continue }
    for (let j = 0; j < cl; j++) { const t = [0, .42, .76][j], m = [1, .92, .6][j]; v(t, -1, m); v(t, 1, m) } v(1, 0, 0); for (let j = 0; j < cl - 1; j++) { const o = b + j * 2; I.push(o, o + 1, o + 3, o, o + 3, o + 2) } const o = b + cl * 2 - 2; I.push(o, o + 1, o + 2);
  }
  if (kl) { const h = .4 + r() * .12, g = r() * 6.28, dx = Math.cos(g), dz = Math.sin(g), b = P.length / 3, c = 8 + (r() * 4 | 0); for (const t of [0, 1]) for (const s of [-1, 1]) { P.push(-dz * .06 * t, h * t, dx * .06 * t); S.push(dx * h / 8 * s, dz * h / 8 * s); K.push(t, .5); B.push(s * .5 + .5, c, .5) } I.push(b, b + 1, b + 3, b, b + 3, b + 2) }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('sir', new T.Float32BufferAttribute(S, 2)); g.setAttribute('kt', new T.Float32BufferAttribute(K, 2)); g.setAttribute('bt', new T.Float32BufferAttribute(B, 3)); g.setIndex(I);
  const q = SV.rng(5), A = new Float32Array(HUS * 4); for (let i = 0; i < HUS; i++) A.set([(q() - .5) * DT, (q() - .5) * DT, i / HUS, q()], i * 4); g.setAttribute('ig', new T.InstancedBufferAttribute(A, 4)); g.boundingSphere = new T.Sphere(new T.Vector3(), 17); return g;
}
// skutočné steblá a klasy (textury/trava.webp, robí ju nastroje/trava.py); kým sa stiahne, sú steblá hladké
const tT = { value: ft1(128, 128, 128, 255) }; async function travaFotka(k = 0) { const g = new Image(); g.src = 'textury/trava.webp'; try { await g.decode() } catch { if (k < 3) setTimeout(travaFotka, 4000, k + 1); return } const t = new T.Texture(g); t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; tT.value = t }
const RO = d => Math.pow(Math.min(1, 11 / Math.max(d, 1)), 1.25);
function travaMat() {
  const m = new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tH: { value: oH.t }, tM: { value: oM.t }, tG: { value: mats.ground.map }, tT, vt: SV.VODA.t, tr: TR });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 ig;attribute vec2 sir,kt;attribute vec3 bt;uniform sampler2D tH,tM,tG;uniform float vt,tr;varying vec3 vTc,vTu;float hh(ivec2 i){return texelFetch(tH,i&${HN - 1},0).r;}`)
      .replace('#include <beginnormal_vertex>', `vec2 w=modelMatrix[3].xz+ig.xy;float d=distance(w,cameraPosition.xz),ro=pow(min(1.,11./max(d,1.)),1.25);vec4 mm=texture2D(tM,w/${MN}.);
      float vk=clamp((ro-ig.z)/(ro*.3),0.,1.)*(1.-smoothstep(tr*.72,tr,d)),h=0.;
      // les = lesná zem (oba kanály naraz): len riedka nízka tráva v ostrovčekoch; er = metre od okraja, k nemu je tráva nižšia a redšia
      float les=smoothstep(.15,.5,mm.g*mm.b),er=mm.r*4.-2.,sm=sin(w.x*1.9+sin(w.y*2.3)*1.3)*sin(w.y*1.4+1.)+.35*sin(w.x*.37-w.y*.29),pl=sin(w.x*.021+sin(w.y*.017)*2.)*sin(w.y*.019+1.);mm.gb*=1.-les;
      vk*=smoothstep(0.,.3,er-.45*max(0.,sm))*(.4+.6*smoothstep(0.,1.6,er+sm*.3))*step(fract(ig.w*37.7),.22+.9*smoothstep(-.1,1.5,er+sm*.35))*step(fract(ig.w*17.3),mix(1.,.06+.3*max(0.,sm),les));
      // pri rieke: vo vode a na kameňoch nič, nad nimi vyššia tráva
      float br=3.1-4.*mm.a;vk*=smoothstep(.3,.95,br+sm*.3);
      float klas=step(7.5,bt.y);if(klas>.5)vk*=step(fract(ig.w*53.7),(.05+.13*mm.g)*(1.+pl*.8))*(1.-mm.b)*(1.-les)*smoothstep(.6,1.4,er)*(1.-smoothstep(40.,56.,d));vec3 objectNormal=vec3(0.,1.,0.);
      if(vk>.02){vec2 g=w/2.5,f=fract(g);ivec2 i=ivec2(floor(g));float a=hh(i),b=hh(i+ivec2(1,0)),c=hh(i+ivec2(0,1)),e=hh(i+ivec2(1,1));h=f.x+f.y<=1.?a+(b-a)*f.x+(c-a)*f.y:e+(c-e)*(1.-f.x)+(b-e)*(1.-f.y);objectNormal=normalize(vec3(a-b,2.5,a-c));}`)
      .replace('#include <begin_vertex>', `vec3 transformed=vec3(0.);if(vk>.02){float sc=mix((.55+ig.w*ig.w*1.2+.14*pl)*(1.+mm.g*.6)*(1.-.3*les),.5+.12*ig.w,mm.b)*vk*(1.+.75*smoothstep(.4,.8,br)*smoothstep(2.1,1.2,br)),an=ig.w*61.;mat2 ot=mat2(cos(an),sin(an),-sin(an),cos(an));float ws=klas>.5?sc:min(5.,inversesqrt(ro))*(.8+.2*mm.b);
        transformed=vec3(0.,position.y*sc,0.);transformed.xz=ot*(position.xz*(.7+.3*sc)*(1.+smoothstep(20.,90.,d)*.8)+sir*ws);
        float vie=sin(w.x*.21+w.y*.16+vt*1.7)*.6+sin(w.x*.9-w.y*.7+vt*3.1)*.3;transformed.xz+=vec2(vie,vie*.6)*position.y*position.y*sc*1.1;transformed+=vec3(ig.x,h-.015-modelMatrix[3].y,ig.y);}
      vec3 zem=texture2D(tG,vec2(w.x/${M.cw * 10}.,1.-w.y/${M.cz * 10}.)).rgb;zem=mix(vec3(.082,.125,.03),zem,smoothstep(.1,.45,1.-zem.b/max(zem.g,1e-3)));vTc=mix(vec3(.026,.056,.01),vec3(.225,.375,.062),kt.x*(.68+kt.y*.42));vTc=mix(vTc,zem*vec3(1.25,1.3,1.05)*(.3+kt.x*1.28),.42+.3*smoothstep(30.,120.,d));
      vTc*=.68+.23*sin(w.x*.13+sin(w.y*.11)*2.)*sin(w.y*.17)+.16*sin(w.x*7.1+w.y*5.3);vTc.r*=1.+.2*sin(w.x*.05-w.y*.07)+mm.g*.08;vTc*=vec3(.86,.96,.9)*(1.+pl*vec3(.16,.09,.06))*(1.-.3*les);
      // suché žlté steblá, v niektorých miestach viac; klasy sú slamové
      vTc=mix(vTc,vec3(.4,.31,.125)*(.25+kt.x),.85*step(fract(bt.z*7.3+ig.w*91.),(.07+.09*max(0.,pl+.2))*(1.-.7*mm.b)));if(klas>.5)vTc=vec3(.29,.225,.12)*(.35+.65*kt.x);
      vTu=vec3(klas>.5?.5+(bt.y-8.+bt.x)*.125:(bt.y+.08+.84*bt.x)*.0625,kt.x,klas);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTc,vTu;uniform sampler2D tT;\n' + SV.VECER).replace('#include <map_fragment>', '{vec4 q=texture2D(tT,vTu.xy);if(vTu.z>.5&&q.a<.3)discard;diffuseColor.rgb=vTc*q.rgb*q.rgb*4.;}').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;float faceDirection=1.;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n{float ps=max(0.,dot(-normalize(vViewPosition),directionalLights[0].direction));\n#ifdef SHADOWMAP_TYPE_PCF\nVECER(normal,.13,1.6,.014)\n#endif\nreflectedLight.directDiffuse*=1.+vec3(.8,1.05,.25)*ps*ps*ps*(.15+1.3*vTu.y)*(1.-.55*uVe);}\n#endif\n').replace('#include <output_fragment>', '#include <output_fragment>\ngl_FragColor.a=2.;'); // alfa 2 = steblá sa v kútoch nestmavujú
  }; return m;
}
function trava(px, pz, ms) {
  oH.posun(px, pz); oM.posun(px, pz); oH.rob((o, x, z) => { oH.d[o] = SV.hAt(x, z) }, ms * .4); oM.rob((o, x, z) => { const c = SV.cls(x + .5, z + .5), q = o * 4, b = SV.breh(x + .5, z + .5); oM.d[q + 3] = b ? Math.max(0, Math.min(255, (3.1 - Math.max(SV.hAt(x + .5, z + .5) - b.y, (b.d - 5) * .5)) * 63.75)) : 0; oM.d[q] = Math.max(0, Math.min(SV.onRail(x + .5, z + .5) ? .55 : 2, SV.travaD(x + .5, z + .5, b ? 2 : 1)) + 2) * 63.7; oM.d[q + 1] = c === 1 || c === 5 ? 255 : 0; oM.d[q + 2] = c === 3 || c === 5 ? 255 : 0 }, ms);
  const D = TR.value, n = Math.ceil(D / DT), I = Math.floor(px / DT), J = Math.floor(pz / DT); let k = 0;
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const x = (I + i + .5) * DT, z = (J + j + .5) * DT, d = Math.hypot(Math.max(0, Math.abs(x - px) - DT / 2), Math.max(0, Math.abs(z - pz) - DT / 2)); if (d > D) continue; let m = dl[k++]; if (!m) { m = new T.Mesh(tg[0], mats.travaU); m.receiveShadow = true; m.onBeforeRender = function () { this.geometry.instanceCount = this.kus }; scene.add(m); dl.push(m) } const g = tg[d < 16 ? 0 : d < 58 ? 1 : 2]; m.geometry = g; m.kus = Math.max(1, Math.ceil(HUS * RO(d - 2))); if (m.position.x !== x || m.position.z !== z) m.position.set(x, SV.hAt(x, z), z); m.visible = true }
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
let slnko; function init(r, s, sun) { R = r; scene = s; slnko = sun; tiene(sun) }
// Po strate a obnovení grafiky sú v karte prázdne všetky fotky, obloha a obrazy, ktoré sa kreslia len raz. Three.js má vtedy aj nový objekt tieňov
function obnov() {
  tiene(slnko); nebo.zahod(); if (!on) return; zahodFotky(); nacitajFotky(); obrazky(1); ks = 0; U.uSonP.value.w = U.uObP.value.z = 0; k3n = -1; hot3 = sn = 0; sl = null;
}
// Stĺpy a stožiare: zvetrané tmavšie farby len v Ultre, farby ostatných nastavení sa vrátia. aV.y = -1 znamená matný povrch bez odlesku slnka
const STLPY = { pylon: { '#9aa2a6': '#5f6567' }, lamp: { '#8b9094': '#62676a', '#a7abae': '#62676a' }, eStlp: { '#6f6353': '#4f453c', '#5d5a55': '#4f453c', '#d9d6cc': '#7d7b74', '#9ba0a2': '#7d7b74' }, eBet: { '#a9a69e': '#85827a', '#74787a': '#62676a', '#8a4a30': '#7d7b74' } };
function stlpy(u) {
  for (const k in STLPY) { const g = SV.geo[k]; if (!g) continue;
    if (!g.fU) { const a = g.fK = g.attributes.color, b = g.fU = a.clone(), v = new Float32Array(a.count * 3), c = new T.Color(), d = new T.Color(); for (let i = 0; i < a.count; i++) { v[i * 3 + 1] = -1; for (const o in STLPY[k]) if (Math.abs(c.set(o).r - a.getX(i)) + Math.abs(c.g - a.getY(i)) + Math.abs(c.b - a.getZ(i)) < .004) { d.set(STLPY[k][o]); b.setXYZ(i, d.r, d.g, d.b); break } } g.setAttribute('aV', new T.BufferAttribute(v, 3)) }
    g.setAttribute('color', u ? g.fU : g.fK) }
  const m = SV.mats.drot; if (m) { if (!m.defines) { m.defines = {}; m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vDr;').replace('#include <project_vertex>', '#include <project_vertex>\nvDr=length(mvPosition.xyz);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDr;').replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef DIAL\ndiffuseColor.a*=1.-smoothstep(250.,900.,vDr);\n#endif') } } if (u) m.defines.DIAL = 1; else delete m.defines.DIAL; m.needsUpdate = true }
}
function zapni(u) {
  if (u === on || !SV.mats.ground) return; on = u; geo = SV.geo; mats = SV.mats; M = SV.M; stlpy(u);
  if (u) {
    if (!geo.plny) { const F = p => [0, 1, 2, 3, 4, 5, 6].map(k => k === 2 ? p > 1 ? tuja() : p ? tuja(5, 5, 1.8) : tuja(4, 999) : STROM.urob(k, p)); geo.zblizka = F(3); geo.plny = F(2); geo.riedke = F(1); geo.tien = F(0); geo.krovie = [STROM.krovie(0), STROM.krovie(1)]; listy = STROM.listy(); listyN = ft1(128, 128, 255, 255); vetvy(); plotFotky(); travaFotka() } obrazky();
    if (!U.uLes.value) { const A = new Uint8Array(M.cw * M.cz); for (let j = 0; j < M.cz; j++) for (let i = 0; i < M.cw; i++) A[(M.cz - 1 - j) * M.cw + i] = SV.cls(i * 10 + 5, j * 10 + 5) === 5 ? 255 : 0; const t = U.uLes.value = new T.DataTexture(A, M.cw, M.cz, T.RedFormat); t.unpackAlignment = 1; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = t.needsUpdate = true } amb = mats.ground.envMapIntensity;
    for (const [k, d] of [['leafB', { LOD: 1, BL: 2 }], ['leafU', { LOD: 1, BL: 1 }], ['leafM', { LOD: 2, BL: 0 }]]) { const L = mats[k] = mats.leaf.clone(); L.onBeforeCompile = mats.leaf.onBeforeCompile; L.defines = { ...mats.leaf.defines, ...d, PRES: '.6' }; L.map = listy; L.normalMap = listyN; L.normalScale.setScalar(.75) } { const L = mats.leafZ = mats.leaf.clone(), f = mats.leaf.onBeforeCompile; L.defines = { ...mats.leaf.defines, LOD: 1, BL: 0, PRES: '1.3' }; L.map = listy; L.normalMap = listyN; L.normalScale.setScalar(.75); L.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('if(LOD==1?n<vLd.x:n>=vLd.x||n<vLd.y)discard;', ''); s.vertexShader = s.vertexShader.replace('LOD==1&&vLd.x>=1.||', '') }; for (const e of SV.kry) zelen(e) } blS = -1; mats.obrU = obrMat({}); mats.obrP = obrMat({ PRICH: 1 }); mats.obrO = obrMat({ ODCH: 1 }); mats.domyD = domMat();
    lamM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uNoc: U.uNoc, px: U.uPx }, vertexShader: 'uniform float px;varying float k;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float d=-p.z;k=smoothstep(40.,140.,d)*min(1.,420./d)*exp(-d*.00012);gl_PointSize=clamp(1100./d,2.2,7.)*px;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float uNoc;varying float k;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.66,.3)*4.5*uNoc*k*pow(max(0.,1.-r),1.6),0.);}' });
    oH = new Okno(HN, 2.5, 1, new Float32Array(HN * HN), { format: T.RedFormat, type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); oM = new Okno(MN, 1, 4, new Uint8Array(MN * MN * 4), { format: T.RGBAFormat, type: T.UnsignedByteType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping });
    U.uTm.value = oM.t; tg = [travaGeo(12, 3, 311, 1), travaGeo(9, 1, 17, 1), travaGeo(7, 1, 29)]; mats.travaU = travaMat(); for (const k of ['leafB', 'leafU', 'leafM', 'leafZ', 'obrU', 'obrP', 'obrO', 'domyD', 'travaU']) mats[k].envMapIntensity = amb;
    U.uDe.value ??= zrno(); for (const [m, k] of povrchy()) { (m.defines ??= {}).DET = k; m.needsUpdate = true }
    (mats.prop.defines ??= {}).DMAT = 1; mats.prop.defaultAttributeValues = { aV: [0, 0, 0] }; mats.prop.needsUpdate = true; for (const [m, k] of fotky()) foto(m, k); nacitajFotky();
    for (const m of fasady()) okna(m); for (const m of sklo()) { m.defines.ZRK = 1; m.needsUpdate = true }
    k2 = kaskada(2048, K2, 10, 1100, 500); k3 = kaskada(2048, K3, 10, 3200, 1500); k3b = kaskada(2048, K3, 10, 3200, 1500); k3n = -1; hot3 = 0; sl = null; kde = null;
  } else {
    DETAIL.zrus(); for (const c of SV.chunks.values()) if (c.plo) for (const e of c.plo) neplot(e, c); mats.plot?.dispose(); delete mats.plot; for (const e of SV.kry) nezelen(e); for (const c of SV.chunks.values()) if (c.kry) for (const e of c.kry) nezelen(e, c); for (const g of geo.krovie) g.dispose(); U.uTm.value = null;
    delete mats.prop.defines.DMAT; mats.prop.needsUpdate = true; for (const [m] of fotky()) { delete m.defines.FOTO; delete m.defines.FVR; delete m.defines.TEH; m.needsUpdate = true } zahodFotky();
    for (const [m] of povrchy()) { delete m.defines.DET; m.needsUpdate = true }
    for (const m of fasady()) { delete m.defines.ZRK; delete m.onBeforeCompile; m.needsUpdate = true } for (const m of sklo()) { delete m.defines.ZRK; m.needsUpdate = true } kA?.dispose(); kB?.dispose(); kub = null; U.uSon.value = U.uOb.value = null; U.uSonP.value.w = U.uObP.value.z = 0;
    for (const c of bun.values()) zmaz(c); bun.clear(); Q.length = 0; for (const c of kraj.values()) if (c.g) { scene.remove(c.g); c.g.geometry.dispose() } kraj.clear(); vym = rob = null; kde = null;
    for (const c of SV.chunks.values()) if (c.u) { for (const m of [...c.u.n, ...c.u.m]) if (m) { c.g.remove(m); m.dispose() } for (const m of [c.u.i, c.u.l]) if (m) { c.g.remove(m); m.geometry.dispose() } c.u = null }
    for (const m of dl) scene.remove(m); dl = []; for (const g of tg) g.dispose(); tg = []; for (const l of [k2, k3, k3b]) l.shadow.map?.dispose(); k2 = k3 = k3b = null; U.uK2.value = U.uK3.value = null; oH.t.dispose(); oM.t.dispose(); atlF.dispose(); atlN.dispose(); lamM.dispose(); for (const m of bliz) if (m) { scene.remove(m); m.dispose() } bliz = []; listy.dispose(); for (const F of [geo.zblizka, geo.plny, geo.riedke, geo.tien]) for (const g of F) g.dispose();
    for (const k of ['leafB', 'leafU', 'leafM', 'leafZ', 'obrU', 'obrP', 'obrO', 'domyD', 'travaU']) { mats[k].dispose(); delete mats[k] }
  }
}
let listy; U.uPx = { value: 1 };
// Keď počítač nestíha, uberá sa najprv z najdrahšieho a najmenej viditeľného; rozlíšenie až nakoniec
// prvý stupeň má navyše drobnosti pri ceste (de), tie sa uberú ako prvé
const STUP = [{ de: 1, lc: 1, mb: 1, bl: [58, 72], tr: 150, so: 1, k2: 3, ob: 1, ao: 1, l: [140, 185, 430, 540] }, { lc: 1, mb: 1, bl: [58, 72], tr: 150, so: 1, k2: 3, ob: 1, ao: 1, l: [140, 185, 430, 540] }, { lc: 1, bl: [58, 72], tr: 150, so: 1, k2: 3, ob: 1, ao: 1, l: [140, 185, 430, 540] }, { bl: [48, 60], tr: 120, so: 2, k2: 5, ob: 1, ao: 1, l: [125, 165, 380, 480] }, { bl: [36, 46], tr: 90, so: 2, k2: 6, ob: 1, ao: 1, l: [110, 150, 330, 420] }, { bl: [26, 34], tr: 80, so: 3, k2: 8, ob: 0, ao: 1, l: [95, 130, 270, 350] }, { bl: [0, .01], tr: 60, so: 4, k2: 10, ob: 0, ao: 0, l: [80, 110, 210, 280] }]; let ST = STUP[0], lv = 0;
function uroven(n) { lv = Math.max(0, Math.min(STUP.length - 1, n)); ST = STUP[lv]; TR.value = ST.tr; U.uLod.value.fromArray(ST.l); U.uBl.value.fromArray(ST.bl); blS = -1; return lv }
function svetlo(o, d) { U.uDf.value.fromArray(o.df || [0, 0, 0, 1]); U.uZs.value.copy(d); U.uZe.value.set(o.sun).multiply(new T.Color(.245, .228, .18)).multiplyScalar(o.si * Math.max(.05, d.y) * 1.15 / o.amb * (o.ve ? 3.1 : 1.85)) }
function nocne(n) { noc = U.uNoc.value = n; for (const c of bun.values()) if (c.l) c.l.visible = n > 0; for (const c of SV.chunks.values()) if (c.u?.l) c.u.l.visible = n > 0 }
function update(P, cam, dt, ms, cakaju) {
  if (!on) return 0; { const c = cam.position; U.uFc.value.copy(c); for (let i = 1; i < 4; i++) { const s = FOTKY[i - 1][1]; U.uFp.value[i].set(c.x / s % 1, -c.z / s % 1) } } Pz = { x: P.x, y: P.y, z: P.z, sx: 0, sz: 0 }; const e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; Pz.sx = -e[8] / l; Pz.sz = -e[10] / l; pocet = SV.chunks.size - cakaju;
  svet(P.x, P.z, ms * (cakaju ? .3 : .5)); stromy(P.x, P.z, cam, ms * .35); vymena(dt); blizke(cam.position.x, cam.position.z); trava(cam.position.x + Pz.sx * 8, cam.position.z + Pz.sz * 8, ms * .3); DETAIL.update(scene, P, ST.de, ms * .15); return Q.length;
}
return { zmena() { blS = -1 }, U, nebo, dazd, foto, cestaF, uroven, svetlo, get lv() { return lv }, get ST() { return ST }, init, zapni, stlpy, obnov, update, nocne, lakAuta, sonda, zostava: () => Q.length, get on() { return on } };
})();
