// Hra: obraz, fyzika auta, kamery, zvuk, ovládanie a ponuka.
{
const T = THREE, $ = i => document.getElementById(i), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), V3 = (x, y, z) => new T.Vector3(x, y, z);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('rajec-' + k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem('rajec-' + k, JSON.stringify(v)) } catch { } } };

// ---------- hmla sfarbená slnkom (near = hustota, far = azimut slnka + 10 × sila) ----------
Object.assign(T.ShaderChunk, {
  fog_pars_vertex: '#ifdef USE_FOG\nvarying vec3 vFogD;\n#endif', fog_vertex: '#ifdef USE_FOG\nvFogD=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;\n#endif',
  fog_pars_fragment: '#ifdef USE_FOG\nuniform vec3 fogColor;varying vec3 vFogD;uniform float fogNear;uniform float fogFar;\n#ifdef SHADOWMAP_TYPE_PCF\nuniform vec4 uHz;uniform float uSb,uVe;' + UL.nebo.HO + '\n#endif\n#endif',
  fog_fragment: `#ifdef USE_FOG
  float fl=length(vFogD),fk=floor(fogFar/10.),fa=fogFar-10.*fk,ft=vFogD.y*.0022;
  float fv=fl*exp(-max(0.,cameraPosition.y-380.)*.0022)*(abs(ft)<.001?1.:(1.-exp(-ft))/ft);
  float fs=pow(max(0.,dot(normalize(vFogD.xz+1e-5),vec2(sin(fa),cos(fa)))),5.)*fk*.1;
  vec3 fc=mix(fogColor,fogColor*vec3(1.6,1.2,.8),fs);
  #ifdef SHADOWMAP_TYPE_PCF
  fc=obzor(vFogD.x,vFogD.z);
  // Ultra: vzduch rozptyľuje modrú viac ako červenú, kopce v diaľke jemne modrejú
  vec3 fp=exp(-fv*(uHz.rgb+uHz.a));gl_FragColor.rgb=gl_FragColor.rgb*fp+fc*(1.-fp);if(uSb>0.)gl_FragColor.a=fl;
  #else
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,clamp(1.-exp(-fv*fogNear),0.,1.));
  #endif
#endif` });
// ---------- mäkké tiene slnka ----------
// Tieň je ostrý pri dotyku a mäkne so vzdialenosťou od predmetu. radius svetla nesie dve čísla: celá časť = sila v desatinách, zvyšok = mäkkosť (metre rozmazania na meter).
// Malá mapa (Rýchla) ide pôvodným lacným filtrom.
const TS = 62, TN = 10, TF = 420; // polovica šírky mapy tieňov v metroch, blízka a ďaleká hranica
// Mäkké tiene má len Ultra (typ PCFShadowMap); Krásna a Rýchla ostávajú pri pôvodnom filtri three.js.
{
  const o = T.ShaderChunk.shadowmap_pars_fragment; T.ShaderChunk.shadowmap_pars_fragment = '#ifdef SHADOWMAP_TYPE_PCF\n' + o.replace('float getShadow(', 'float tienPCF(').replace(/#endif\s*$/, `
  #ifndef SN
  #define SN
  uniform float uSn;
  #endif
  #define TIEN(o) unpackRGBAToDepth(textureLod(m,c.xy+(o),0.))
  // vzdialené mapy tieňov (ultra.js): poloha sa prepočíta z blízkej mapy, hrany vyhladí vážený priemer 3 × 3 bodov
  uniform vec4 uK[4];uniform sampler2D uK2,uK3;
  float dalej(sampler2D m,vec3 c,vec2 g,float n,float bi){vec2 p=c.xy*n-.5,b=floor(p),f=p-b;float s=0.;for(int j=-1;j<3;j++)for(int i=-1;i<3;i++){vec2 o=vec2(i,j),w=vec2(i<0?1.-f.x:i>1?f.x:1.,j<0?1.-f.y:j>1?f.y:1.),q=(b+o+.5)/n;s+=w.x*w.y*step(c.z+dot(q-c.xy,g)-bi,unpackRGBAToDepth(textureLod(m,q,0.)));}return s/9.;}
  float getShadow(sampler2D m,vec2 ms,float bias,float rad,vec4 co){
    vec3 c=co.xyz/co.w,dx=dFdx(c),dy=dFdy(c);float s=1.,D=dx.x*dy.y-dx.y*dy.x,ok=1.,sil=floor(rad)*.1;
    // sklon plochy voči svetlu, aby široký filter nerobil pásy
    vec2 g=abs(D)>1e-13?clamp(vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/D,-3.,3.):vec2(0.);
    {
      vec2 e=abs(c.xy-.5)*2.;
      ok=smoothstep(1.,.84,max(e.x,e.y))*step(c.z,1.);
      if(ok>0.){
        float W=min(.9,fract(rad)*20.)/${TS * 2}.,z=c.z+bias,a=fract(52.9829189*fract(dot(gl_FragCoord.xy+uSn,vec2(.06711056,.00583715))))*6.28318,n=0.,b=0.;mat2 M=mat2(cos(a),sin(a),-sin(a),cos(a));
        for(int i=0;i<6;i++){float w=float(i)*2.39996;vec2 o=M*(vec2(cos(w),sin(w))*sqrt(float(i)/6.)*W);float d=TIEN(o)-dot(o,g),h=step(d,z);b+=d*h;n+=h;}
        if(n>5.5)s=0.;else if(n>0.){float R=clamp((z-b/n)*${TF - TN}.*fract(rad)/${TS * 2}.,1.1/ms.x,W);s=0.;
          for(int i=0;i<10;i++){float w=float(i)*2.39996;vec2 o=M*(vec2(cos(w),sin(w))*sqrt((float(i)+.5)/10.)*R);s+=step(z+dot(o,g),TIEN(o));}s/=10.;}
      }
    }
    // priemer cez štvoricu bodov uberie zrno
    vec2 q=mod(floor(gl_FragCoord.xy),2.)-.5;float t=s-dFdx(s)*q.x;t-=dFdy(t)*q.y;
    float v=1.;
    if(ok<1.&&uK[1].w>0.){
      vec3 a=vec3(c.xy*uK[0].x+uK[0].yz,c.z*uK[1].x+uK[1].y);vec2 e=abs(a.xy-.5)*2.;float q=smoothstep(1.,.9,max(e.x,e.y)),y=1.;
      if(q<1.&&uK[3].w>0.){vec3 b=vec3(c.xy*uK[2].x+uK[2].yz,c.z*uK[3].x+uK[3].y);e=abs(b.xy-.5)*2.;float h=smoothstep(1.,.8,max(e.x,e.y));if(h>0.)y=mix(1.,dalej(uK3,b,g*uK[3].x/uK[2].x,uK[2].w,uK[3].z),h);}
      v=q>0.?mix(y,dalej(uK2,a,g*uK[1].x/uK[0].x,uK[0].w,uK[1].z),q):y;
    }
    return 1.-sil*(1.-mix(v,clamp(t,0.,1.),ok));
  }
#endif`) + '\n#else\n' + o + '\n#endif\n';
}
// derivácie vyššie nesmú byť vo vetve, preto sa tieň počíta vždy a príznak ho len zapne
T.ShaderChunk.lights_fragment_begin = T.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= all\( bvec2\( directLight\.visible, receiveShadow \) \) \? (getShadow\( directionalShadowMap.*?vDirectionalShadowCoord\[ i \] \)) : 1\.0;/, '\n#ifdef SHADOWMAP_TYPE_PCF\ndirectLight.color*=mix(1.,$1,float(receiveShadow));\n#else\n$&\n#endif\n');
// Ultra: stretávacie svetlá podľa vzorca. Blízko auta široké a mäkké, hore ostrá hranica, ktorá vpravo stúpa a svieti ďalej; nad ňou ostane len slabý závoj, aby bolo vidno značky
T.ShaderChunk.lights_pars_begin = T.ShaderChunk.lights_pars_begin.replace('#if NUM_SPOT_LIGHTS > 0', `#if NUM_SPOT_LIGHTS > 0
#ifdef SHADOWMAP_TYPE_PCF
float stret(vec3 l,vec3 o){vec3 f=-o,r=normalize(cross(f,(viewMatrix*vec4(0.,1.,0.,0.)).xyz)),s=-l;float z=dot(s,f);if(z<.05)return 0.;
  float x=atan(dot(s,r),z),y=asin(clamp(dot(s,cross(r,f)),-1.,1.)),e=.054+clamp(x-.01,0.,.17)*.26-y,w=exp(-x*x*5.),k=x-.04;
  return smoothstep(-.006,.014,e)*(w*1.9*exp(-max(e,0.)*2.2)+5.5*exp(-e*e*420.-k*k*22.))+.05*w*smoothstep(.35,.1,y);}
#endif`).replace('float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );', `
#ifdef SHADOWMAP_TYPE_PCF
float spotAttenuation=stret(light.direction,spotLight.direction);
#else
$&
#endif
`);
// Zmena druhu tieňov mení shadery: každý materiál sa obnoví pri najbližšom kreslení, aj keď práve nie je v scéne.
let tv = 0; T.Material.prototype.onBeforeRender = function () { if ((this.tv | 0) !== tv) { this.tv = tv; this.needsUpdate = true } };
// kvalita: 0 = Rýchla, 1 = Krásna, 2 = Ultra. Zatienenie kútov, mäkké tiene, svetlo vo vzduchu, odrazy a mihotanie vody má len Ultra.
const ultra = () => qual === 2;
// Dážď (len Ultra): sivá obloha, hmla na kopcoch, mäkké svetlo zhora takmer bez tieňov. ja = jas a farba oblohy pre dennú dobu, da = farba kvapiek
let prsi = store.get('dazd', 0);
const DAZD = { neb: 'dazd', el: 1.3, k: 0, kot: '#000', lu: 0, ka: 0, ts: 8.07, dz: 1, sv: [1, 1, 1],
  den: { ja: [.95, 1, 1.07], hor: '#9aa3a9', sun: '#e8eef4', si: .5, amb: 1.6, exp: .92, gr: '#3c4038', ti: [.95, 1, 1.04], ko: .24, sy: .9, hz: [2.4e-4, 2.5e-4, 2.6e-4, 7.5e-4], lz: [.2, .21, .22], ls: [.05, .055, .06], en: .8, da: [.62, .66, .7] },
  vecer: { ja: [.33, .345, .41], hor: '#59626f', sun: '#b4c0d6', si: .13, amb: 1.6, exp: 1.12, gr: '#20242a', ti: [.92, .99, 1.08], ko: .2, sy: .92, hz: [2.4e-4, 2.5e-4, 2.6e-4, 7.5e-4], lz: [.05, .052, .06], ls: [.012, .013, .016], en: .85, da: [.23, .245, .28] },
  noc: { ja: [.017, .021, .03], hor: '#0d121c', sun: '#9fb0d0', si: .1, hz: [2e-4, 2.1e-4, 2.2e-4, 5e-4], en: .9, da: [.022, .025, .032], df: [.05, .078, .135, 1] } };
// nastavenie dennej doby; Ultra môže mať niektoré hodnoty vlastné
const doba = k => !ultra() ? TOD[k] : prsi ? { ...TOD[k], ...DAZD, ...DAZD[k] } : TOD[k].u ? { ...TOD[k], ...TOD[k].u } : TOD[k];
const lije = () => ultra() && UL.U.uDz.value > 0;
function tienMapa() { const u = ultra(), t = u ? T.PCFShadowMap : T.PCFSoftShadowMap; sun.shadow.mapSize.setScalar(qual ? 3072 : 1024); sun.shadow.bias = u ? -.0002 : -.0005; sun.shadow.radius = u ? doba(tod).ts : 1; if (R.shadowMap.type !== t) { R.shadowMap.type = t; tv++ } SV.ultra(u); UL.zapni(u) }
// ladenie farieb: ti = nádych tieňov, sv = nádych svetiel, ko = kontrast, sy = sýtosť; ts = tiene: sila v desatinách + mäkkosť; lu = slnečné lúče; ka = mihotanie od vody pod mostmi; en = sila okolitého svetla zo skutočnej oblohy (len Ultra)
const TOD = {
  den: { el: .72, az: 3.9, zen: '#2c68b4', hor: '#b4cde0', sun: '#fff0d8', si: 3.2, fog: .00026, k: 2, amb: 1.85, exp: .86, night: 0, cl: '#ffffff', cd: '#8fa0b4', gr: '#6d7448', ti: [.95, .99, 1.04], sv: [1, .99, .96], ko: .3, sy: 1.14, ts: 10.01, hz: [9e-6, 2e-5, 4.2e-5, 6e-5], lu: .24, lc: .35, lz: [.3, .3, .31], ls: [.13, .17, .1], ka: .5, en: .66,
    // Ultra: jasná modrá obloha
    u: { ja: [.95, 1.02, 1.1] } },
  vecer: { el: .17, az: 4.45, zen: '#3a5f9c', hor: '#e6bd9c', sun: '#ffc08a', si: 3.3, fog: .00036, k: 6, amb: 1.2, exp: .99, night: 0, cl: '#ffd0aa', cd: '#8480a0', gr: '#5a5a48', ti: [.82, 1, 1.12], sv: [1, .965, .83], ko: .2, sy: 1.2, ts: 10.014, hz: [1e-5, 2.2e-5, 4.4e-5, 9e-5], lu: .8, lc: 1.2, lz: [.1, .085, .08], ls: [.045, .043, .035], ka: .3, en: .95,
    // Ultra: slnko tesne nad kopcami, tam, kde žiari na oblohe; kot = farba kotúča slnka; ve = večerné svetlo v tráve, zemi a listoch
    u: { el: .13, sun: '#ffa869', si: 3.5, exp: 1, ti: [.94, 1, 1.05], ko: .1, sy: 1.14, lu: .95, lz: [.13, .085, .085], amb: 1.5, kot: '#ff8f3c', ve: 1, df: [.014, .018, .03, 1.25] } },
  noc: { el: .62, az: 2.4, zen: '#060a18', hor: '#182238', sun: '#9fb8f0', si: .75, fog: .0004, k: 1, amb: 1.5, exp: 1.35, night: 1, cl: '#2a3347', cd: '#0b0f1c', gr: '#0c1010', ti: [.78, .95, 1.18], sv: [1, .968, .89], ko: .12, sy: 1.12, ts: 7.07, hz: [1.2e-5, 2.4e-5, 4.4e-5, 1.1e-4], lu: 0, lz: [.016, .017, .022], ls: [.004, .005, .008], ka: 0, en: .9 } };

let R, scene, cam, sun, sky, skyEnv, skyM, skyE, pmrem, envRT, rt, comp, glows, car, tod = 'den', mode = 'load', view = store.get('view', 0), qual = store.get('q', 1), scale = 1, W = 1, H = 1;
const skyMat = env => new T.ShaderMaterial({ depthTest: false, depthWrite: false, side: T.DoubleSide, uniforms: { zen: { value: new T.Color() }, hor: { value: new T.Color() }, gr: { value: new T.Color() }, sc: { value: new T.Color() }, ca: { value: new T.Color() }, cb: { value: new T.Color() }, sd: { value: V3(0, 1, 0) }, k: { value: 0 }, nt: { value: 0 }, t: { value: 0 }, lim: { value: env ? 3 : 60 }, uSb: UL.U.uSb },
  vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader: `varying vec3 vD;uniform vec3 zen,hor,gr,sc,ca,cb,sd;uniform float k,nt,t,lim,uSb;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
  void main(){vec3 d=normalize(vD);float y=max(d.y,0.);float s=pow(max(0.,dot(normalize(d.xz+1e-5),normalize(sd.xz))),5.)*k;
  vec3 c=mix(mix(hor,hor*vec3(1.6,1.2,.8),s*(1.-y)),zen,1.-exp(-y*3.6));float m=max(0.,dot(d,sd));
  c+=sc*(smoothstep(.99985,.99995,m)*lim+pow(m,700.)*1.6+pow(m,40.)*.22+pow(m,6.)*.08)*(1.-nt*.75);
  if(nt>.5){vec3 q=d*170.;float r=h(floor(q.xy)+floor(q.z)*7.);c+=vec3(.8,.9,1.)*step(.9965,r)*smoothstep(.55,.1,length(fract(q)-.5))*smoothstep(0.,.25,d.y)*1.3;}
  if(d.y>.015){vec2 p=d.xz/(d.y+.14)*1.25+t*.003;float a=fb(p),b=fb(p+normalize(sd.xz)*.13),v=smoothstep(.47,.74,a)*smoothstep(.015,.2,d.y);c=mix(c,mix(cb,ca,clamp(.55+(a-b)*3.4,0.,1.))+sc*pow(m,14.)*.5*(1.-v),v*.88);}
  if(d.y<0.)c=mix(c,gr,smoothstep(0.,-.12,d.y));gl_FragColor=vec4(c,1.+uSb*999.);}` });

let poRoz = store.get('pohyb', calm ? 0 : 1); // rozmazanie pohybom (len Ultra)
let skyU = null; // skutočná obloha: viditeľná a tá, z ktorej sa počíta okolité svetlo
let nearK = 1; // stlmenie vlastných svetiel tesne za iným autom
function setTod(k) {
  // v Ultra ostane doterajšia obloha, kým sa nestiahne nová; potom sa vymení všetko naraz
  tod = k; const o = doba(k), nb = o.neb || k, hot = q => { if (ultra() && (doba(tod).neb || tod) === q) setTod(tod) }; if (ultra() && UL.nebo.kto && UL.nebo.kto !== nb) { UL.nebo.daj(nb, hot); return }
  const d = V3(Math.sin(o.az) * Math.cos(o.el), Math.sin(o.el), Math.cos(o.az) * Math.cos(o.el)); sun.d = d;
  for (const m of [skyM, skyE]) { const u = m.uniforms; u.zen.value.set(o.zen); u.hor.value.set(o.hor); u.gr.value.set(o.gr); u.sc.value.set(o.sun); u.ca.value.set(o.cl); u.cb.value.set(o.cd); u.sd.value.copy(d); u.k.value = o.k / 10; u.nt.value = o.night; if (m === skyE && !o.night) { const q = u.zen.value, g = (q.r + q.g + q.b) / 3; q.lerp(new T.Color(g * 1.12, g * 1.06, g), k === 'den' ? .55 : .3) } }
  // Ultra má skutočnú oblohu; kým sa stiahne, ostáva nakreslená
  { const N = UL.nebo, u = ultra(); if (!u) N.zahod(); const h = u && N.daj(nb, hot); if (h) { skyU ??= [N.mat(0), N.mat(1)]; for (const m of skyU) N.nastav(m, o, d); skyU[1].uniforms.env.value = o.en } sky.material = h ? skyU[0] : skyM; skyEnv.material = h ? skyU[1] : skyE; N.obzor(o, d) }
  sun.color.set(o.sun); sun.intensity = o.si; sun.shadow.radius = ultra() ? o.ts : 1; scene.fog = new T.Fog(o.hor, o.fog, o.az + 10 * o.k); envRT?.dispose(); const es = new T.Scene(); es.add(skyEnv); envRT = pmrem.fromScene(es, 0, .1, 100); scene.environment = envRT.texture;
  scene.traverse(q => { if (q.isMesh && q.material.isMeshStandardMaterial) q.material.envMapIntensity = o.amb * (q.material === AUTA.m.glass ? 1.5 : 1) }); for (const k in SV.mats) if (SV.mats[k].isMeshStandardMaterial) SV.mats[k].envMapIntensity = o.amb; SV.mats.water.envMapIntensity = o.amb * .6; AUTA.okolie(o.amb); AUTA.LAKU.lz.value.fromArray(o.lz); AUTA.LAKU.ls.value.fromArray(o.ls); { const u = comp.mat.uniforms; u.ex.value = o.exp; u.ti.value.fromArray(o.ti); u.sv.value.fromArray(o.sv); u.ko.value = o.ko; u.sy.value = o.sy } SV.setNight(o.night); UL.U.uHz.value.fromArray(o.hz); UL.svetlo(o, d); UL.U.uVe.value = o.ve || 0; UL.U.uDz.value = o.dz || 0; UL.dazd.farba(o.da); UL.nocne(o.night); ZN.night(o.night, o.amb); lights = o.night === 1; AUTA.m.headN.emissiveIntensity = o.night ? 5 : 3; AUTA.m.tail.emissiveIntensity = o.night ? 1.5 : .8;
}
let lights = false;
// najbližšie lampy k autu: svietia na lak a odrážajú sa v ňom
let lpk = 0; function lampyLak() { const u = AUTA.LAKU, L = u.lp.value; u.lq.value = qual ? 1 : 0; if (!TOD[tod].night || !qual) { for (const q of L) q.w = 0; return } if (lpk++ % 10) return; const A = []; for (const h of SV.chunks.values()) if (h.lmp && Math.abs(h.x - P.x) < 330 && Math.abs(h.z - P.z) < 330) for (const q of h.lmp) { const d = Math.hypot(q[0] - P.x, q[1] - P.z); if (d < 60) A.push([d, q]) } A.sort((a, b) => a[0] - b[0]); L.forEach((v, i) => { const a = A[i]; if (!a) { v.w = 0; return } const q = a[1]; v.set(q[0] + Math.cos(q[2]) * 1.7, SV.hAt(q[0], q[1]) + 7.4, q[1] - Math.sin(q[2]) * 1.7, cl((60 - a[0]) / 25)) }) }

// ---------- obraz: HDR, zatienenie kútov, žiara, tónovanie ----------
const AOM = 80; // po koľko metrov sa počíta zatienenie kútov
function makeComp() {
  const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', sm = (f, un, o = {}) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 u;\n' + f, uniforms: un, depthTest: false, depthWrite: false, ...o });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2)), s = new T.Scene(), c = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); q.frustumCulled = false; s.add(q);
  const down = sm('uniform sampler2D t,d;uniform vec2 p,ps;uniform float th;void main(){vec3 c=(texture2D(t,u+p).rgb+texture2D(t,u-p).rgb+texture2D(t,u+vec2(p.x,-p.y)).rgb+texture2D(t,u+vec2(-p.x,p.y)).rgb)*.25;if(th>0.){c=min(c,vec3(24.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*2.6,l);if(ps.x>0.&&l>th&&textureLod(d,u,0.).x<1.){float s=0.;for(int i=0;i<8;i++){float a=float(i)*.785;vec2 o=vec2(cos(a),sin(a))*ps;vec3 q=textureLod(t,u+o*11.,0.).rgb,w=textureLod(t,u+o*26.,0.).rgb;s+=min(1.,max(q.r,max(q.g,q.b))/th)+min(1.,max(w.r,max(w.g,w.b))/th);}c*=1.-smoothstep(.2,.55,s/16.);}}gl_FragColor=vec4(c,1.);}', { t: { value: null }, p: { value: new T.Vector2() }, ps: { value: new T.Vector2() }, d: { value: null }, th: { value: 0 } });   // ps: v Ultra žiari len slnko a drobné iskry; keď svieti aj okolie bodu, je to plocha
  const up = sm('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=(texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb)*2.;c+=texture2D(t,u+p).rgb+texture2D(t,u-p).rgb+texture2D(t,u+vec2(p.x,-p.y)).rgb+texture2D(t,u+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(c/16.,1.);}', { t: { value: null }, p: { value: new T.Vector2() } }, { blending: T.AdditiveBlending, transparent: true });
  // zatienenie v kútoch: z hĺbky obrazu, v polovičnom rozlíšení, rozmazané len v rámci jednej plochy; výsledok je (jas, vzdialenosť)
  const HL = `uniform sampler2D d;uniform vec4 pj;uniform vec2 pz;float Z(vec2 q){return pz.y/(textureLod(d,q,0.).x*2.-1.+pz.x);}`, uH = { d: { value: null }, pj: { value: new T.Vector4() }, pz: { value: new T.Vector2() } }; down.uniforms.d = uH.d;
  const kut = sm(HL + `uniform vec2 px;
  vec3 V(vec2 q){q=(floor(q/px+.25)+.5)*px;float z=Z(q);return vec3((q*2.-1.+pj.zw)*pj.xy*z,-z);}
  void main(){vec3 p=V(u);float z=-p.z;if(z>${AOM}.){gl_FragColor=vec4(1.,min(z,6e4),0.,1.);return;}
  vec3 a=V(u+vec2(px.x,0.))-p,b=p-V(u-vec2(px.x,0.)),c=V(u+vec2(0.,px.y))-p,e=p-V(u-vec2(0.,px.y));
  vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
  float R=min(2.1,z*.3),s=min(R/(z*pj.y*2.),.16),o=0.,bi=.012+z*.0025;if(s<px.y*2.){gl_FragColor=vec4(1.,z,0.,1.);return;}
  vec2 m=mod(floor(gl_FragCoord.xy),4.);float k=m.x+m.y*4.,f=(mod(k*7.,16.)+.5)/16.,g=(mod(k*11.+5.,16.)+.5)/16.;
  for(int i=0;i<10;i++){float h=(float(i)+g)*.1,w=float(i)*2.39996+f*6.28318;h=h*sqrt(h)*s;vec3 v=V(u+vec2(cos(w)*h*px.x/px.y,sin(w)*h))-p;float vv=dot(v,v),q=max(0.,1.-vv/(R*R));o+=q*q*max(0.,dot(v,n)-bi)/(vv+.004)*sqrt(vv);}
  o=max(0.,1.-o*.6);gl_FragColor=vec4(mix(o,1.,smoothstep(${AOM / 2}.,${AOM}.,z)),z,0.,1.);}`, { ...uH, px: { value: new T.Vector2() } });
  const roz = sm(`uniform sampler2D t;uniform vec2 p;void main(){vec2 c=texture2D(t,u).rg;float w=1.,s=c.r,e=1./(c.g*.03+c.g*c.g*.0012+.01);for(int i=-2;i<=2;i++){if(i==0)continue;vec2 q=textureLod(t,u+p*float(i),0.).rg;float k=max(0.,1.-abs(q.g-c.g)*e);s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`, { t: { value: null }, p: { value: new T.Vector2() } });
  // svetlo vo vzduchu, štvrtinové rozlíšenie: cez deň lúče od slnka (jasná obloha rozmazaná smerom od slnka), v noci kužeľ svetlometov a lámp počítaný po vzdialenosť, kde lúč pohľadu narazí na predmet
  const uS = { sl: { value: new T.Vector2() } }, luc = sm(HL + `uniform sampler2D t;uniform vec2 sl,px;uniform float as;void main(){vec2 q=(u-sl)*vec2(as,1.);float f=exp(-dot(q,q)*4.5);vec3 c=vec3(0.);if(f>.01)for(int i=0;i<4;i++){vec2 o=u+px*(vec2(mod(float(i),2.),float(i/2))*2.-1.);c+=min(textureLod(t,o,0.).rgb,vec3(2.2))*step(9300.,Z(o));}gl_FragColor=vec4(c*.25*f,1.);}`, { ...uH, ...uS, t: { value: null }, px: { value: new T.Vector2() }, as: { value: 1 } });
  const luv = sm('uniform sampler2D t;uniform vec2 sl;uniform float k,z;void main(){vec2 d=(sl-u)*k;vec3 c=vec3(0.);for(int i=0;i<8;i++){vec2 q=u+d*float(i),e=step(abs(q-.5),vec2(.5));c+=textureLod(t,q,0.).rgb*e.x*e.y*(1.-float(i)*z);}gl_FragColor=vec4(c*.125,1.);}', { ...uS, t: { value: null }, k: { value: 0 }, z: { value: 0 } });
  // Lúče medzi stromami: od kamery vzduchom 14 krokov, každý sa v mapách tieňov pozrie, či naň svieti slnko. Výsledok je (svetlo, vzdialenosť).
  const uL = { sm: { value: null }, vm: { value: new T.Matrix4() }, sd: { value: V3() }, uK: UL.U.uK, uK2: UL.U.uK2, uSn: UL.U.uSn }, lup = sm('#include <packing>\n' + HL + `uniform sampler2D sm,uK2;uniform mat4 vm;uniform vec3 sd;uniform vec4 uK[4];uniform float uSn;
  float sv(vec3 p){vec3 c=(vm*vec4(p,1.)).xyz;vec2 e=abs(c.xy-.5)*2.;if(max(e.x,e.y)<.97)e.x=step(c.z-.0006,unpackRGBAToDepth(textureLod(sm,c.xy,0.)));else{
    vec3 a=vec3(c.xy*uK[0].x+uK[0].yz,c.z*uK[1].x+uK[1].y);e=abs(a.xy-.5)*2.;e.x=max(e.x,e.y)<1.&&uK[1].w>0.?step(a.z-.0006,unpackRGBAToDepth(textureLod(uK2,a.xy,0.))):0.;}return e.x;}
  void main(){float z=min(Z(u),6e4);vec3 p=vec3((u*2.-1.+pj.zw)*pj.xy,-1.);float l=length(p),D=min(z*l,110.);vec3 d=p/l;
    // najsilnejšie proti slnku, so slnkom za chrbtom skoro nič
    float f=pow(max(0.,.5+.5*dot(d,sd)),6.),s=0.,h=0.;if(f<.004||D<2.){gl_FragColor=vec4(0.,0.,0.,z);return;}
    float n=fract(52.9829189*fract(dot(gl_FragCoord.xy+uSn,vec2(.06711056,.00583715)))),a=0.;
    for(int i=0;i<14;i++){float b=(float(i)+1.)/14.;b=D*b*sqrt(b);float t=mix(a,b,n),l=sv(d*t),g=(b-a)*smoothstep(1.5,9.,t)*exp(-t*.012);s+=l*g;h+=(1.-l)*g;a=b;}
    // g = koľko vzduchu je v tieni: bez stromov okolo žiadne lúče nevzniknú
    gl_FragColor=vec4(s*.045*f,h/max(s+h,.01),0.,z);}`, { ...uH, ...uL });
  // zrno sa rozmaže len pozdĺž lúčov (všetky mieria k slnku), preto ostanú ostré; body v inej vzdialenosti sa nemiešajú
  const lur = sm(`uniform sampler2D t;uniform vec3 sl;uniform vec2 px;uniform float uSn;void main(){vec4 c=textureLod(t,u,0.);vec2 e=(sl.xy-u*sl.z)/px;float l=length(e);e*=px/max(l,1e-4);float n=fract(52.9829189*fract(dot(gl_FragCoord.xy+uSn,vec2(.06711056,.00583715))))-.5,w=1.;vec2 s=c.rg;
    for(int i=-5;i<6;i++){vec4 q=textureLod(t,u+e*(float(i)+n)*2.4,0.);float k=max(.0,1.-abs(q.a-c.a)/(min(q.a,c.a)*.35+1.));if(min(q.a,c.a)>110.)k=1.;s+=q.rg*k;w+=k;}gl_FragColor=vec4(s/w,0.,c.a);}`, { t: { value: null }, sl: { value: V3() }, px: { value: new T.Vector2() }, uSn: UL.U.uSn });
  // zmenšený obraz so vzdialenosťou pre odrazy vo vode, v oknách a na ceste v ďalšej snímke
  const kop = sm(HL + 'uniform sampler2D t;void main(){gl_FragColor=vec4(min(textureLod(t,u,0.).rgb,vec3(6.)),min(Z(u),6e4));}', { ...uH, t: { value: null } }), C = [], pm = new T.Matrix4(); let rk = 0;
  function odraz() {
    const v = SV.VODA, o = UL.U; v.t.value = calm ? 0 : performance.now() / 1000 % 3600; if (!ultra()) return; if (!UL.ST.ob) { v.on.value = o.uObP.value.z = 0; return } if (rk++ % 20 === 0) SV.rieka(cam.position.x, cam.position.z); v.ka.value = TOD[tod].ka;
    kop.uniforms.t.value = rt.texture; pass(kop, C[0]); v.px.value = o.uOb.value = C[0].texture; v.pm.value.copy(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); o.uObM.value.copy(pm); v.on.value = 1; o.uObP.value.set(C[0].width, C[0].height, 1, 0);
  }
  const NL = 6, LP = Array.from({ length: NL }, () => new T.Vector4()), kuz = sm(HL + `uniform vec4 lp[${NL}];uniform vec3 dn,hp,hd;uniform float hs;void main(){float z=min(Z(u),160.);vec3 p=vec3((u*2.-1.+pj.zw)*pj.xy*z,-z),c=vec3(0.);float D=length(p);vec3 d=p/D;
    for(int i=0;i<${NL};i++){vec3 L=lp[i].xyz;if(lp[i].w<=0.)continue;float b=dot(L,d),h=sqrt(max(dot(L,L)-b*b,0.)+.2);vec3 q=d*clamp(b,0.,D)-L;float l=length(q);c+=vec3(1.,.66,.3)*lp[i].w*(atan((D-b)/h)+atan(b/h))/h*smoothstep(.5,.98,dot(q+dn*.25,dn)/length(q+dn*.25))*exp(-l*.3);}
    if(hs>0.){float e=max(.15,dot(d,hd)),a=max(0.,dot(hp,hd)/e),b=min(D,a+28.),n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.;if(b>a){for(int i=0;i<12;i++){vec3 r=d*mix(a,b,(float(i)+n)/12.)-hp;float x=dot(r,hd),R=.45+x*.2;s+=step(0.,x)*smoothstep(1.,7.,mix(a,b,(float(i)+n)/12.))*max(0.,1.-dot(r-hd*x,r-hd*x)/(R*R))*exp(-x*.11);}c+=vec3(1.,.93,.78)*hs*s*(b-a)/12.;}}
    gl_FragColor=vec4(c,1.);}`, { ...uH, lp: { value: LP }, dn: { value: V3() }, hp: { value: V3() }, hd: { value: V3() }, hs: { value: 0 } });
  const mak = sm(up.fragmentShader.replace('varying vec2 u;\n', ''), { t: { value: null }, p: { value: new T.Vector2() } }), B = [], v1 = V3(), v2 = V3(); let lmp = [], lk = 0;
  // priemer širokého okolia: odčíta sa, aby ostali len samotné lúče a nie mliečny závoj
  function priemer(t) { for (const i of [2, 3, 4]) { mak.uniforms.t.value = t.texture; mak.uniforms.p.value.set(1.5 / t.width, 1.5 / t.height); pass(mak, L[i]); t = L[i] } mak.uniforms.t.value = t.texture; mak.uniforms.p.value.set(1 / t.width, 1 / t.height); pass(mak, L[3]); spoj.uniforms.vn.value = L[3].texture }
  function vzduch() {
    const o = doba(tod), um = spoj.uniforms, a = B[0], b = B[1]; if (!ultra()) return; um.vs.value = 0;
    if (o.lu) {
      v1.copy(sun.d).transformDirection(cam.matrixWorldInverse); const e = cam.projectionMatrix.elements, w = -v1.z;
      if (UL.ST.lc && sun.shadow.map) {
        const s = lur.uniforms; if (w < -.45) return; uL.sd.value.copy(v1); uL.sm.value = sun.shadow.map.texture; uL.vm.value.multiplyMatrices(sun.shadow.matrix, cam.matrixWorld); pass(lup, a);
        s.t.value = a.texture; s.sl.value.set((v1.x * e[0] - w * e[8]) * .5 + w * .5, (v1.y * e[5] - w * e[9]) * .5 + w * .5, w); s.px.value.set(1 / a.width, 1 / a.height); pass(lur, b); priemer(b); um.vt.value = b.texture; um.vz.value = 2; um.vp.value.set(1 / b.width, 1 / b.height); um.vk.value.copy(sun.color).multiplyScalar(o.lc); um.vs.value = 1; return;
      }
      if (w < .12) return; const x = (v1.x * e[0] / w - e[8]) * .5 + .5, y = (v1.y * e[5] / w - e[9]) * .5 + .5, m = Math.max(Math.abs(x - .5), Math.abs(y - .5)), k = o.lu * cl((w - .12) * 4) * cl((1.05 - m) * 3); if (k < .01) return;
      uS.sl.value.set(x, y); luc.uniforms.t.value = rt.texture; luc.uniforms.px.value.set(1.2 / rt.width, 1.2 / rt.height); luc.uniforms.as.value = rt.width / rt.height; pass(luc, a);
      luv.uniforms.t.value = a.texture; luv.uniforms.k.value = .095; luv.uniforms.z.value = .1; pass(luv, b); luv.uniforms.t.value = b.texture; luv.uniforms.k.value = .012; luv.uniforms.z.value = 0; pass(luv, a);
      priemer(a); um.vk.value.setRGB(1, 1, 1); um.vs.value = k * .5; um.vz.value = 1; um.vt.value = a.texture; return;
    }
    if (!o.night || mode === 'load') { for (const w of UL.U.uLa.value) w.w = 0; return } const c = cam.position, u = kuz.uniforms;
    if (lk++ % 12 === 0) { lmp = []; for (const h of SV.chunks.values()) if (h.lmp && Math.abs(h.x - c.x) < 330 && Math.abs(h.z - c.z) < 330) for (const q of h.lmp) { const d = Math.hypot(q[0] - c.x, q[1] - c.z); if (d < 75) lmp.push([d, q[0] + Math.cos(q[2]) * 1.7, SV.hAt(q[0], q[1]) + 7.4, q[1] - Math.sin(q[2]) * 1.7]) } lmp.sort((a, b) => a[0] - b[0]); lmp.length = Math.min(lmp.length, NL) }
    for (let i = 0; i < NL; i++) { const q = lmp[i], w = UL.U.uLa.value[i]; if (!q) { LP[i].w = w.w = 0; continue } v1.set(q[1], q[2], q[3]); const d = v1.distanceTo(c); v1.applyMatrix4(cam.matrixWorldInverse); LP[i].set(v1.x, v1.y, v1.z, .095 * cl((68 - d) / 25)); w.set(q[1], q[2], q[3], cl((68 - d) / 25)) }
    u.dn.value.set(0, -1, 0).transformDirection(cam.matrixWorldInverse); const hs = car && lije() ? car.sp.intensity / 4.5 * (view === 1 && mode === 'drive' ? .003 : .006) : 0;      /* lúč vo vzduchu vidno len v daždi, a aj to slabo */ u.hs.value = hs; if (hs) { car.sp.getWorldPosition(v1); car.sp.target.getWorldPosition(v2); u.hd.value.copy(v2).sub(v1).normalize().transformDirection(cam.matrixWorldInverse); u.hp.value.copy(v1).applyMatrix4(cam.matrixWorldInverse) }
    if (!hs && !lmp.length) return; pass(kuz, a); mak.uniforms.t.value = a.texture; mak.uniforms.p.value.set(1 / a.width, 1 / a.height); pass(mak, b); um.vs.value = 1; um.vz.value = 0; um.vt.value = b.texture;
  }
  // Ultra: zatienenie kútov a svetlo vo vzduchu sa pridajú ešte pred vyhladením, aby sa vyhladili tiež
  const spoj = sm(`uniform sampler2D t,vt,vn;uniform float vs,vz;uniform vec2 vp;uniform vec3 vk;
  ${HL}
  // lúče do plného rozlíšenia: každý list dostane len svetlo zo svojej vzdialenosti, preto mu ostane kontrast
  vec3 luce(){float z=Z(u);vec3 v=vec3(0.);if(vz<1.5)v=max(texture2D(vt,u).rgb-texture2D(vn,u).rgb*.9,0.)*smoothstep(8.,60.,z);else{
    vec2 g=u/vp-.5,f=fract(g),o=(floor(g)+.5)*vp;float s=0.,w=0.;z=min(z,110.);for(int i=0;i<4;i++){vec2 j=vec2(mod(float(i),2.),float(i/2)),h=mix(1.-f,f,j);vec4 q=textureLod(vt,o+j*vp,0.);float k=h.x*h.y*max(.002,1.-abs(min(q.a,110.)-z)/(z*.12+.5))+1e-5;s+=q.r*k;w+=k;}
    vec2 m=texture2D(vn,u).rg;s=max(0.,s/w-m.r*.72)*smoothstep(.06,.3,m.g);v=vk*s*1.25/(1.+s);}return v;}
uniform sampler2D ao;uniform vec2 ap;
  // do plného rozlíšenia: zo štyroch susedov platia len tí v rovnakej vzdialenosti
  float zat(vec3 c,float al){float z=Z(u);if(z>${AOM}.||ap.x<=0.)return 1.;vec2 g=u/ap-.5,f=fract(g),o=(floor(g)+.5)*ap;float e=1./(z*.03+z*z*.0012+.01),s=0.,w=0.;
  for(int i=0;i<4;i++){vec2 j=vec2(mod(float(i),2.),float(i/2)),q=textureLod(ao,o+j*ap,0.).rg,h=mix(1.-f,f,j);float k=h.x*h.y*max(.002,1.-abs(q.g-z)*e);s+=q.r*k;w+=k;}
  // svetlé plochy, dym a žiara (alfa nad 1) sa nestmavujú
  return mix(1.,s/w,(1.-.6*smoothstep(.35,1.6,dot(c,vec3(.33))))*clamp(2.-al,0.,1.));}
  void main(){vec4 c=textureLod(t,u,0.);c.rgb*=zat(c.rgb,c.a);if(vs>0.)c.rgb+=(vz>.5?luce():texture2D(vt,u).rgb)*vs;
  // neplatný bod (NaN, Inf) bude čierny; test bitov prekladač nevynechá
  if(any(equal(floatBitsToUint(c.rgb)&uvec3(0x7f800000u),uvec3(0x7f800000u))))c.rgb=vec3(0.);gl_FragColor=vec4(min(c.rgb,vec3(200.)),1.);}`, { ...uH, t: { value: null }, ao: { value: null }, ap: { value: new T.Vector2() }, vt: { value: null }, vs: { value: 0 }, vz: { value: 0 }, vn: { value: null }, vp: { value: new T.Vector2() }, vk: { value: new T.Color(1, 1, 1) } });
  // Vyhladenie v čase: obraz sa každú snímku posunie o zlomok bodu a pripočíta k predošlému, prenesenému na nové miesto. Autá sa prenášajú podľa vlastného pohybu.
  const NA = 8, M8 = () => Array.from({ length: NA }, () => new T.Matrix4()), D = [], uV = { t: { value: null }, h: { value: null }, mr: { value: new T.Matrix4() }, ma: { value: M8() }, mb: { value: M8() }, nb: { value: 0 }, hs: { value: 0 }, px: { value: new T.Vector2() }, jt: { value: new T.Vector2() } };
  const taa = sm(HL + `uniform sampler2D t,h;uniform mat4 mr,ma[${NA}],mb[${NA}];uniform int nb;uniform float hs;uniform vec2 px,jt;
  vec3 K(vec3 c){c/=1.+max(c.r,max(c.g,c.b));return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}
  vec3 N(vec3 y){vec3 c=max(vec3(y.x+y.y-y.z,y.x+y.z,y.x-y.y-y.z),0.);return c/max(.004,1.-max(c.r,max(c.g,c.b)));}
  vec3 H(vec2 q){vec2 s=q/px-.5,f=fract(s),c=(floor(s)+.5)*px,a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),d=f*(.5+f*(2.-1.5*f)),e=f*f*(-.5+.5*f),m=b+d,o=c+px*d/m,l=c-px,r=c+px*2.;
    vec4 z=vec4(textureLod(h,o,0.).rgb,1.)*m.x*m.y+vec4(textureLod(h,vec2(o.x,l.y),0.).rgb,1.)*m.x*a.y+vec4(textureLod(h,vec2(l.x,o.y),0.).rgb,1.)*a.x*m.y+vec4(textureLod(h,vec2(r.x,o.y),0.).rgb,1.)*e.x*m.y+vec4(textureLod(h,vec2(o.x,r.y),0.).rgb,1.)*m.x*e.y;return max(z.rgb/z.a,0.);}
  void main(){ivec2 I=ivec2(gl_FragCoord.xy);vec3 c0=texelFetch(t,I,0).rgb;if(hs<=0.){gl_FragColor=vec4(c0,1.);return;}
    vec3 c=K(c0),m=c,v=c*c,mn=c,mx=c;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){if(x==0&&y==0)continue;vec3 q=K(texelFetch(t,clamp(I+ivec2(x,y),ivec2(0),textureSize(t,0)-1),0).rgb);m+=q;v+=q*q;mn=min(mn,q);mx=max(mx,q);}m/=9.;v=sqrt(max(v/9.-m*m,0.));
    vec2 q0=u;float z0=textureLod(d,u,0.).x;for(int i=0;i<4;i++){vec2 q=u+px*(vec2(i&1,i>>1)*2.-1.);float z=textureLod(d,q,0.).x;if(z<z0){z0=z;q0=q;}}
    vec4 p=mr*vec4(vec3(q0,z0)*2.-1.,1.);float z=pz.y/(z0*2.-1.+pz.x);
    if(z<120.){vec4 w=vec4((q0*2.-1.+pj.zw)*pj.xy*z,-z,1.);for(int i=0;i<${NA};i++){if(i>=nb)break;vec3 l=abs((mb[i]*w).xyz);if(max(l.x,max(l.y,l.z))<1.){p=ma[i]*w;break;}}}
    vec2 q=p.xy/p.w*.5+.5+u-q0+jt;if(p.w<=0.||q.x<0.||q.y<0.||q.x>1.||q.y>1.){gl_FragColor=vec4(N(mix(c,m,.5)),1.);return;}
    vec3 lo=max(mn,m-v*1.2),hi=min(mx,m+v*1.2),ce=(lo+hi)*.5,ex=(hi-lo)*.5+.0006,g=K(H(q)),e=abs((g-ce)/ex);float k=max(e.x,max(e.y,e.z));if(k>1.)g=ce+(g-ce)/k;
    float sp=length((q-u-jt)/px);gl_FragColor=vec4(N(mix(g,c,mix(.06,.42,clamp(sp*.04,0.,1.)))),1.);}`, { ...uH, ...uV });
  // Rozmazanie pohybom: každý bod sa rozmaže po dráhe, ktorú prejde za čas otvorenej uzávierky filmovej kamery (24 obrázkov, 180 stupňov = 1/48 s), preto je rovnaké pri každej rýchlosti kreslenia.
  // po = pohyb (polovica dráhy) a vzdialenosť v polovičnom rozlíšení, naj = najväčší pohyb v štvorci obrazu, oko = najväčší aj zo susedných štvorcov. Vlastné auto ostáva ostré.
  const uP = { ...uV, ek: { value: 1 }, li: { value: 40 }, vl: { value: 0 } }, POH = HL + `uniform mat4 mr,ma[${NA}],mb[${NA}];uniform int nb;uniform vec2 px,jt;uniform float ek,li,vl;
  vec4 poh(vec2 q){float s=0.,ce=0.,z0=textureLod(d,q,0.).x,z=pz.y/(z0*2.-1.+pz.x);vec4 p=mr*vec4(vec3(q,z0)*2.-1.,1.);
    if(z<120.){vec4 w=vec4((q*2.-1.+pj.zw)*pj.xy*z,-z,1.);for(int i=0;i<${NA};i++){if(i>=nb)break;vec3 l=abs((mb[i]*w).xyz);if(max(l.x,max(l.y,l.z))<1.){if(i==0)s=vl;p=ma[i]*w;ce=0.;break;}
      // cesta (výška kolies vlastného auta) sa rozmazáva len napoly, aby v nej ostala kresba
      if(i==0)ce=vl*smoothstep(.6,.3,abs((mb[0]*w).y+1.)/(1.+z*.05));}}
    vec2 v=(q-p.xy/max(p.w,1e-4)*.5-.5-jt)*ek*step(1e-4,p.w)*(1.-s)*(1.-.5*ce);float l=length(v/px);return vec4(v*min(1.,li/max(l,1e-4)),min(z,6e4),s);}`;
  const po = sm(POH + 'void main(){gl_FragColor=poh(u);}', { ...uH, ...uP });
  const naj = sm('uniform sampler2D t;uniform vec2 p,as;void main(){vec2 m=vec2(0.);float k=0.;for(int j=0;j<8;j++)for(int i=0;i<8;i++){vec2 v=textureLod(t,u+((vec2(i,j)+.5)/8.-.5)*p,0.).xy,a=v*as;float l=dot(a,a);if(l>k){k=l;m=v;}}gl_FragColor=vec4(m,0.,1.);}', { t: { value: null }, p: { value: new T.Vector2() }, as: { value: new T.Vector2(1, 1) } });
  const oko = sm('uniform sampler2D t;uniform vec2 p,as;void main(){vec2 m=vec2(0.);float k=0.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 v=textureLod(t,u+vec2(i,j)*p,0.).xy,a=v*as;float l=dot(a,a);if(l>k){k=l;m=v;}}gl_FragColor=vec4(m,0.,1.);}', naj.uniforms);
  // dva prechody: prvý 8 bodov po celej dráhe, druhý 4 body vyplnia medzery medzi nimi, preto nevzniká zrno; vlastné auto si druhý prechod prečíta z alfy
  const pohyb = sm(POH + `uniform sampler2D t,vt,nt;uniform vec2 tx;uniform int po;
  void main(){vec4 c4=texelFetch(t,ivec2(gl_FragCoord.xy),0);vec3 c=c4.rgb,s=c;gl_FragColor=c4;if(po<4&&c4.a<.5)return;float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec2 o=textureLod(nt,u+(vec2(n,fract(n*17.3))-.5)*tx*.8,0.).xy;if(length(o/px)<.7)return;vec4 m=po<4?textureLod(vt,u,0.):poh(u);if(po>3&&m.w>.5){gl_FragColor.a=0.;return;}float lc=length(m.xy/px),w=1.;
    for(int i=0;i<8;i++){if(i>=po*2)break;float k=float(i<po?i-po:i-po+1)*(po<4?.0625:.25);vec2 e=((i&1)==0&&lc>.7?m.xy:o)*k,q=u+e;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;vec4 g=textureLod(vt,q,0.);if(g.w>.5)continue;
      float D=length(e/px),f=.3+.06*min(m.z,g.z),a=clamp(1.-(g.z-m.z)/f,0.,1.)*clamp(length(g.xy/px)-D+1.,0.,1.),b=clamp(1.-(m.z-g.z)/f,0.,1.)*clamp(lc-D+1.,0.,1.);s+=mix(c,textureLod(t,q,0.).rgb,max(a,b));w+=1.;}
    gl_FragColor=vec4(s/w,1.);}`, { ...uH, ...uP, t: { value: null }, vt: { value: null }, nt: { value: null }, tx: { value: new T.Vector2() }, po: { value: 4 } }), G = [], v3 = V3(), v4 = V3(); let strih = -1;
  function rozmaz(src, dt) {
    // strih (iný pohľad, presun auta) nie je pohyb
    cam.getWorldDirection(v4); const skok = strih !== view || v3.dot(v4) < .9 || pohC > Math.abs(P.vx) * dt * 1.6 + 1.2; v3.copy(v4); strih = view; if (!G.length || !UL.ST.mb || mode !== 'drive' || skok || !uV.nb.value || !dt) return src;
    uP.ek.value = .5 / 48 / dt; uP.li.value = rt.height / 22; uP.vl.value = vlast; pass(po, G[2]); const u = naj.uniforms; u.as.value.set(rt.width / rt.height, 1); u.t.value = G[2].texture; u.p.value.set(1 / G[3].width, 1 / G[3].height); pass(naj, G[3]); u.t.value = G[3].texture; pass(oko, G[4]);
    const q = pohyb.uniforms; q.vt.value = G[2].texture; q.nt.value = G[4].texture; q.tx.value.set(1 / G[4].width, 1 / G[4].height); q.t.value = src.texture; q.po.value = 4; pass(pohyb, G[0]); q.t.value = G[0].texture; q.po.value = 2; pass(pohyb, G[1]); return G[1];
  }
  const mat = sm(`  uniform sampler2D t,b;uniform float ex,sp,tm,ko,sy;uniform vec2 ap;uniform vec3 ti,sv;
  vec3 ac(vec3 x){
  // ACES podľa S. Hilla (RRT + ODT); násobok 2 drží stredný jas pôvodnej krivky
  x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x*2.;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);
  return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);}
  void main(){vec2 d=u-vec2(.5,.52);float r=dot(d,d);vec3 c=texture2D(t,u).rgb;
  #ifdef KUT
  {vec3 a=textureLod(t,u+vec2(ap.x,0.),0.).rgb,b=textureLod(t,u-vec2(ap.x,0.),0.).rgb,e=textureLod(t,u+vec2(0.,ap.y),0.).rgb,f=textureLod(t,u-vec2(0.,ap.y),0.).rgb;c=clamp(c+(c-(a+b+e+f)*.25)*.9,min(c,min(min(a,b),min(e,f))),max(c,max(max(a,b),max(e,f))));}
  #endif
  if(sp>.01){float w=1.;for(int i=1;i<6;i++){vec2 q=u-d*r*sp*float(i)*.03;c+=texture2D(t,q).rgb;w+=1.;}c/=w;}
  #ifdef KUT
  c+=texture2D(b,u).rgb*.085;c*=1.1;
  #else
  c+=texture2D(b,u).rgb*.12;
  #endif
  c*=ex;c=ac(c);float l=dot(c,vec3(.2126,.7152,.0722));c=clamp(mix(vec3(l),c,sy),0.,1.);c=pow(c,vec3(1./2.2));l=pow(l,1./2.2);c*=mix(ti,vec3(1.),smoothstep(0.,.55,l))*mix(vec3(1.),sv,smoothstep(.35,.95,l));c=min(c,1.);c=mix(c,c*c*(3.-2.*c),ko);
  #ifdef KUT
  // film: chladnejšie tiene, teplé svetlá (modrá obloha ostane modrá), tiene nikdy celkom čierne, len jemne tmavšie rohy
  c*=mix(vec3(.965,1.,1.05),vec3(1.),smoothstep(0.,.42,l))*mix(vec3(1.),vec3(1.02,1.,.945),smoothstep(.5,1.,l)*(1.-smoothstep(0.,.12,c.b-c.r)));c=mix(vec3(.016,.019,.024),vec3(.995),min(c,1.))*(1.-r*.26);
  #else
  c*=1.-r*.55;
  #endif
  
  #ifdef KUT
  c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
  #else
  c+=(fract(sin(dot(gl_FragCoord.xy+tm,vec2(12.9898,78.233)))*43758.5453)-.5)*.016;
  #endif
  gl_FragColor=vec4(c,1.);}`, { t: { value: null }, b: { value: null }, ex: { value: 1 }, sp: { value: 0 }, tm: { value: 0 }, ko: { value: 0 }, sy: { value: 1 }, ap: { value: new T.Vector2() }, ti: { value: V3(1, 1, 1) }, sv: { value: V3(1, 1, 1) } });
  // posun obrazu o zlomok bodu; po vykreslení sa kamera vráti
  let sni = 0, pov = null, pohC = 0, vlast = 0; const pP = new T.Matrix4(), pC = V3(), PM = new T.Matrix4(), m1 = new T.Matrix4(), m2 = new T.Matrix4(), hal = (i, b) => { let f = 1, r = 0; for (; i > 0; i = i / b | 0) { f /= b; r += f * (i % b) } return r }, minule = new WeakMap();
  function chvenie() {
    const e = cam.projectionMatrix.elements, i = ++sni % 16 + 1, x = hal(i, 2) - .5, y = hal(i, 3) - .5; PM.copy(cam.projectionMatrix); UL.U.uSn.value = sni % 64 * 5.588238; e[8] -= 2 * x / rt.width; e[9] -= 2 * y / rt.height; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); uV.jt.value.set(x / rt.width, y / rt.height);
    uH.d.value = rt.depthTexture; uH.pj.value.set(1 / e[0], 1 / e[5], e[8], e[9]); uH.pz.value.set(e[10], e[14]);
  }
  function vyhlad() {
    const u = spoj.uniforms, w = cam.matrixWorld; u.t.value = rt.texture; pass(spoj, D[0]); pohC = pC.distanceTo(cam.position); if (pohC > 12) uV.hs.value = 0;
    uV.mr.value.multiplyMatrices(pP, w).multiply(cam.projectionMatrixInverse); let n = 0; vlast = 0; const K = [{ o: car.root, s: car.s, k: car }, ...vsetky().filter(c => c.on && Math.abs(c.x - P.x) < 90 && Math.abs(c.z - P.z) < 90).map(c => ({ o: c.g, s: c.spec, k: c, d: Math.hypot(c.x - cam.position.x, c.z - cam.position.z) })).sort((a, b) => a.d - b.d)];
    for (const { o, s, k } of K) { const h = (s.H || 1.6) + .1, t = o.matrixWorld, q = minule.get(k); if (q && n < NA && q.n === sni - 1 && Math.abs(q.m.elements[12] - t.elements[12]) + Math.abs(q.m.elements[14] - t.elements[14]) < 6) { if (k === car) vlast = 1; m1.copy(t).invert().multiply(w); uV.ma.value[n].multiplyMatrices(pP, q.m).multiply(m1); uV.mb.value[n++].makeScale(2 / (s.W + .4), 2 / h, 2 / (s.L + .3)).multiply(m2.makeTranslation(0, -h / 2 - .03, 0)).multiply(m1) } if (q) { q.m.copy(t); q.n = sni } else minule.set(k, { m: t.clone(), n: sni }) }
    uV.nb.value = n; uV.t.value = D[0].texture; uV.h.value = D[1 + (sni & 1)].texture; const f = D[2 - (sni & 1)]; pass(taa, f); uV.hs.value = 1; cam.projectionMatrix.copy(PM); cam.projectionMatrixInverse.copy(PM).invert(); pP.multiplyMatrices(PM, cam.matrixWorldInverse); pC.copy(cam.position); return f;
  }
  const kopia = sm('uniform sampler2D t;void main(){gl_FragColor=texture2D(t,u);}', { t: { value: null } });
  const L = [], A = []; const pass = (m, to, clr = true) => { q.material = m; R.autoClear = clr; R.setRenderTarget(to); R.render(s, c); R.autoClear = true };
  comp = { mat, size() { UL.U.uFb.value = Math.log2(scale) - .3; rt?.depthTexture?.dispose(); rt?.dispose(); L.splice(0).forEach(r => r.dispose()); A.splice(0).forEach(r => r.dispose()); G.splice(0).forEach(r => r.dispose()); B.splice(0).forEach(r => r.dispose()); C.splice(0).forEach(r => r.dispose()); SV.VODA.on.value = UL.U.uObP.value.z = 0; UL.U.uOb.value = SV.VODA.px.value = uH.d.value = spoj.uniforms.ao.value = spoj.uniforms.vt.value = null; D.splice(0).forEach(r => r.dispose()); uV.hs.value = 0; const w = Math.max(2, W * scale | 0), h = Math.max(2, H * scale | 0); rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: qual === 1 ? 4 : 0, stencilBuffer: true });
      const u2 = ultra(); if (u2) { for (let i = 0; i < 3; i++) D.push(new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthBuffer: false })); mat.uniforms.ap.value.set(1 / w, 1 / h); uV.px.value.set(1 / w, 1 / h); rt.depthTexture = new T.DepthTexture(w, h, T.UnsignedInt248Type); rt.depthTexture.format = T.DepthStencilFormat; for (let i = 0; i < 2; i++) A.push(new T.WebGLRenderTarget(w + 1 >> 1, h + 1 >> 1, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter })); C.push(new T.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), { type: T.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter })); for (let i = 0; i < 2; i++) B.push(new T.WebGLRenderTarget(Math.max(1, w >> 2), Math.max(1, h >> 2), { type: T.HalfFloatType, depthBuffer: false })) } if (u2 && poRoz) { const g = (a, b, o) => G.push(new T.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: T.HalfFloatType, depthBuffer: false, ...o })), N = { minFilter: T.NearestFilter, magFilter: T.NearestFilter }; g(w, h); g(w, h); g((w + 1) / 2, (h + 1) / 2, N); g(32 * w / h, 32, N); g(32 * w / h, 32, N) } if (!!mat.defines.KUT !== u2) { if (u2) mat.defines.KUT = 1; else delete mat.defines.KUT; mat.needsUpdate = true }
      for (let i = 1; i < 6; i++) L.push(new T.WebGLRenderTarget(Math.max(1, w >> i), Math.max(1, h >> i), { type: T.HalfFloatType, depthBuffer: false })) },
    // shadery, ktoré by sa inak pripravovali až počas jazdy (domy, strechy, kríky, odrazy, lúče) a obraz by pri tom zastal
    priprav() {
      const g = new T.BoxGeometry(), k = new T.InstancedMesh(g, SV.mats.veg, 1), o = [new T.Mesh(g, SV.mats.w0), new T.Mesh(g, SV.mats.roof), k]; k.setColorAt(0, new T.Color(1, 1, 1)); scene.add(...o); R.setRenderTarget(rt); R.compile(scene, cam); scene.remove(...o);
      R.setRenderTarget(L[0]); for (const m of ultra() ? [kut, roz, kop, luc, luv, lup, lur, kuz, mak, spoj, taa, ...(poRoz ? [po, naj, oko, pohyb] : [])] : []) { q.material = m; R.compile(s, c) } R.setRenderTarget(null); g.dispose(); k.dispose();
    },
    render(speed, dt) { const u2 = ultra(); if (u2) chvenie(); R.setRenderTarget(rt); R.render(scene, cam);
      if (u2) { if (UL.ST.ao) { const a = A[0], b = A[1]; kut.uniforms.px.value.set(1 / rt.width, 1 / rt.height); pass(kut, a); roz.uniforms.t.value = a.texture; roz.uniforms.p.value.set(1 / a.width, 0); pass(roz, b); roz.uniforms.t.value = b.texture; roz.uniforms.p.value.set(0, 1 / a.height); pass(roz, a); spoj.uniforms.ao.value = a.texture; spoj.uniforms.ap.value.set(1 / a.width, 1 / a.height) } else spoj.uniforms.ap.value.set(0, 0) } vzduch(); odraz();
      let fin = u2 ? rozmaz(vyhlad(), dt) : rt;
      // dážď sa kreslí až do hotového obrazu, aby ho vyhladenie v čase nezmazalo
      if (lije()) { if (fin !== G[1]) { kopia.uniforms.t.value = fin.texture; pass(kopia, D[0]); fin = D[0] } UL.dazd.kresli(R, fin, cam, dt, uH, sun, car, lights ? car.sp.intensity * .0145 : 0) } let src = fin; for (let i = 0; i < L.length; i++) { down.uniforms.t.value = src.texture; down.uniforms.p.value.set(.5 / src.width * 2, .5 / src.height * 2); down.uniforms.ps.value.set(!i && u2 ? src.height / src.width / 1080 : 0, 1 / 1080); down.uniforms.th.value = i ? 0 : u2 ? 2.3 : 1.15; pass(down, L[i]); src = L[i] } for (let i = L.length - 1; i > 0; i--) { up.uniforms.t.value = L[i].texture; up.uniforms.p.value.set(1 / L[i].width, 1 / L[i].height); pass(up, L[i - 1], false) } mat.uniforms.t.value = fin.texture; mat.uniforms.b.value = L[0].texture; mat.uniforms.sp.value = calm || u2 ? 0 : speed; mat.uniforms.tm.value = performance.now() % 1e3; pass(mat, null) } };
}
function resize() { const pr = Math.min(devicePixelRatio, ultra() ? 2 : qual ? 1.5 : 1); UL.U.uPx.value = pr; W = innerWidth * pr | 0; H = innerHeight * pr | 0; R.setSize(W, H, false); comp.size(); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix() }

// ---------- auto hráča ----------
const P = { on: true, pl: true, x: 0, z: 0, y: 0, yaw: 0, vx: 0, vy: 0, r: 0, ax: 0, ay: 0, steer: 0, gear: 1, sh: 0, x01: .15, n: .13, fuel: 30, rev: false, fx: 0, fz: 1, v: 0, L: 4, W: 1.8, road: true, slip: 0, km: 0, bp: 0, br: 0, pt: 0, rl: 0, spin: 0, dirt: 0 };
// uložené je id auta; číslo je staré poradie v zozname
const vyber = v => { const i = AUTA.SPEC.findIndex(s => s.id === (typeof v === 'number' ? 'yaris octRS gti sportage m3 p911 lc120 rs6 r8 gtr lexus policia tajna'.split(' ')[v] : v)); return i < 0 ? 1 : i };
let ci = vyber(store.get('car', 'octRS')), col = store.get('col', null), passed = 0;
function setCar(i, c) {
  ci = (i + AUTA.SPEC.length) % AUTA.SPEC.length; col = AUTA.SPEC[ci].farby.some(q => q[0] === c) ? c : AUTA.SPEC[ci].col; const s = AUTA.SPEC[ci]; if (car) { P.fuel *= s.tank / car.s.tank; scene.remove(car.root); car.root.traverse(o => { if (o.geometry) o.geometry.dispose() }) } else P.fuel = s.tank * .6;
  if (!s.maj) majak(false); $('tmaj').hidden = !s.maj; car = AUTA.player(s, col, $('map'), !qual); car.wb = s.wx[0] - s.wx[1]; car.fw = s.j.fw; car.hc = s.j.hc; P.tb = 0; AUTA.nadSvetlo(car.root); UL.lakAuta(car); scene.add(car.root); P.L = s.L; P.W = s.W; P.gear = 1; P.zhas = false; car.pt.envMapIntensity = doba(tod).amb; store.set('car', s.id); if (typeof ZVUK !== 'undefined') ZVUK.vyber(s.id, s.red); store.set('col', col); showView(); if (car.lod && qual) { const c0 = car; AUTA.cakaj(s)?.then(M => { if (M && car === c0) { const f = P.fuel, g = P.gear; setCar(ci, col); P.fuel = f; P.gear = g; pose(0) } }) }
}
const paintCar = c => { col = c; AUTA.lak(car.pt, car.s, c); store.set('col', c) };
// Prevodovka: 'a' automat, 'm' manuál. P.n = otáčky motora ako podiel červeného poľa, P.gear 0 = neutrál, P.rev = spiatočka
let prevod = store.get('prevod', 'a'); document.body.dataset.prevod = prevod;
const volnobeh = s => (typeof ZVUK === 'undefined' ? 800 : (ZVUK.NAHR[s.id] || ZVUK.AUTO[s.id] || ZVUK.OBYC).v) / s.red;
// výkon motora pri otáčkach r: od J.pk hore je stály, v nízkych otáčkach motor nemá silu
const vykon = (J, r, q0) => { const k = cl((r - q0 * .8) / (.42 - q0 * .8)); return Math.min(1, (r / J.pk) ** 1.15) * (.15 + .85 * k * k * (3 - 2 * k)) };
function setPrevod(v) { prevod = v; store.set('prevod', v); document.body.dataset.prevod = v; P.gear = 1; P.rev = P.zhas = false; P.sta = P.dus = 0 }
// ručné radenie: 1 až 7, 0 = neutrál, -1 = spiatočka; spojka pracuje sama
function zarad(g) {
  if (prevod !== 'm' || mode !== 'drive') return; const s = car.s, km = P.vx * 3.6;
  if (g > s.g.length) return note('Toto auto má len ' + s.g.length + ' prevodov');
  if (P.zhas) { if (g !== 0 && g !== 1) return note(ZHAS); P.zhas = false; P.sta = 1; P.dus = 0; P.rev = false; P.gear = g; snd.nastartuj(); return }
  if (g < 0 ? P.rev : !P.rev && g === P.gear) return;
  if (g < 0 && km > 3) return note('Spiatočka až keď auto zastaví'); if (g > 0 && km > s.g[g - 1] * 1.08) return note(g + '. stupeň nejde: priveľa otáčok, najprv spomaľ');
  P.rev = g < 0; P.gear = g < 0 ? 1 : g; P.sh = s.sh; P.slp = false; P.dus = 0;
}
const ZHAS = touch ? 'Motor zhasol. Ťukni na N alebo 1' : 'Motor zhasol. Stlač 0 alebo 1';
const G = 9.81, tyre = (a, k) => Math.sin(1.4 * Math.atan(k * a));
// skutočná rýchlosť pohybu: v drifte ide auto aj bokom, P.vx je len zložka v smere nosa
const ryc = () => P.dr ? Math.hypot(P.vx, P.vy) : Math.abs(P.vx);
// Drift ručnou brzdou. P.dr: 1 = ručná drží, 2 = pustená a auto sa vyrovnáva. be = uhol medzi nosom a smerom jazdy.
// Šípka uhol zväčšuje alebo zmenšuje, bez šípky ostáva; bez obmedzenia, aj dokola. Dráha sa stáča tam, kam ukazuje nos.
// Po pustení ručnej (P.dr 2) rátajú sily na kolesách: predné poslúchajú volant, zadné chytajú priľnavosť postupne. Volant sa v šmyku sám trochu natáča do protismeru
// ako v skutočnom aute, šípkou ho pritiahneš alebo povolíš, a tým meníš uhol aj dráhu. Plyn na zadných kolesách im berie priľnavosť, na predných auto vytiahne.
function drift(dt, I, F, thr, brk, mu) {
  const s = car.s, J = s.j, L = car.wb, a = L * (1 - car.fw), b = L * car.fw, u = Math.hypot(P.vx, P.vy), be = Math.atan2(P.vy, P.vx), sb = Math.sin(be), cb = Math.cos(be), mg = mu * G;
  if (I.h) { P.dr = 1; P.dt = 0 } else { P.dr = 2; P.dt += dt }
  const T = cl(F / s.kg, -.3 * mg, .3 * mg) - G * Math.sin(P.pt), vz = .6 * s.cda * u * u / s.kg, ot = s.big ? 1.1 : s.H > 2.2 ? 1.7 : 2.3, vpred = Math.abs(be) < (thr > .5 ? 2.4 : 1.75), ga = vpred ? be : be - Math.sign(be) * Math.PI;
  let A, N, ch; P.hs = 0;
  if (P.dr === 1 || !vpred) {
    A = T * cb - mg * (.2 + .16 * Math.abs(sb) + .6 * brk) - vz; ch = cl(-sb * (T + .8 * mg * J.bo) / Math.max(u, 3), -.35 * ot, .35 * ot); N = ch * u;
    P.r += (ch + (P.dr === 1 ? -I.s * ot * cl(u / 4) : ga * 1.5 - I.s * .5) - P.r) * Math.min(1, dt * 6); P.steer += (cl(ga * .8 - I.s * .15, -.55, .55) - P.steer) * Math.min(1, dt * 8);
  } else {
    const w = Math.max(u, 4), id = cl(ga + a * P.r / w, -.6, .6), pl = cl(F / s.kg / (.3 * mg)), zp = s.drv === 'R' || s.zad ? 1 : s.drv === 'A' ? .5 : 0;
    P.steer += cl(cl(id * .9 - I.s * .42, -.9, .9) - P.steer, -3.2 * dt, 3.2 * dt);
    const chyt = (.75 + .25 * cl(P.dt / 1.2)) * (1 - .45 * zp * pl), bo = mg * J.bo * (1 - .5 * brk), Yf = bo * car.fw * Math.tanh((P.steer - id) * 2.5), Yr = -bo * (1 - car.fw) * chyt * Math.tanh((ga - b * P.r / w) * 4), Tf = (1 - zp) * T, cd = Math.cos(P.steer), sd = Math.sin(P.steer);
    const tx = T - Tf + Tf * cd, ty = Tf * sd, yx = -Yf * sd, yy = Yf * cd + Yr; A = tx * cb + ty * sb + .5 * (yx * cb + yy * sb) - mg * (.06 + .6 * brk) - vz; N = (ty + yy) * cb - (tx + yx) * sb; ch = N / Math.max(u, 3);
    // pomoc hráčovi: volant do šmyku pri veľkom uhle auto už neroztočí a rast uhla sa tlmí viac než vyrovnávanie
    const vm = Yf * ga < 0 ? cl((1.35 - Math.abs(ga)) / .5) : 1; P.r += ((a * (Yf * vm * cd + Tf * sd) - b * Yr) / ((a * b + .35) * J.iz * 1.25) - (P.r - ch) * ((P.r - ch) * ga < 0 ? 5 : 2.5)) * dt;
  }
  const u1 = Math.max(0, u + A * dt), ya = P.yaw + be + ch * dt; P.yaw += P.r * dt; P.vx = u1 * Math.cos(ya - P.yaw); P.vy = u1 * Math.sin(ya - P.yaw); P.x += Math.sin(ya) * u1 * dt; P.z += Math.cos(ya) * u1 * dt;
  P.ax += (A * cb - N * sb - P.ax) * Math.min(1, dt * 12); P.ay += (A * sb + N * cb - P.ay) * Math.min(1, dt * 12); P.Yf = P.Yr = P.burn = 0; P.ws = Math.abs(P.vx) + (s.drv === 'F' ? 0 : thr * 5);
  const k = cl(u / 4) * (P.dr === 1 ? 1 : cl(Math.abs(ga) / .3)); P.slip = k * (.3 + .25 * Math.abs(sb)); P.sR = .85 * k; P.sF = .6 * Math.abs(sb) * k; P.thr = thr; P.brk = brk; P.km += u * dt / 1e3;
  if (u1 < 1 || P.dr === 2 && Math.abs(ga) < .1 && Math.abs(P.r - ch) < 1.1) P.dr = 0;
}
function step(dt, I) {
  const s = car.s, J = s.j, L = car.wb, a = L * (1 - car.fw), b = L * car.fw, m = s.kg, v = Math.abs(P.vx), vr = ryc(), kmh = vr * 3.6, mu = s.mu * (P.road ? 1 : J.tr), mb = mu * J.bo, Nf = Math.max(.1 * m * G, m * G * car.fw - m * P.ax * car.hc / L), Nr = Math.max(.1 * m * G, m * G * (1 - car.fw) + m * P.ax * car.hc / L);
  const man = prevod === 'm', q0 = volnobeh(s); let thr = I.t, brk = I.b; if (man) { } else if (P.rev) { if (I.t > .1 && P.vx > -.6) P.rev = false; else { thr = I.b; brk = P.vx < -.4 ? I.t : 0 } } else if (I.b > .1 && P.vx < .4 && P.vx > -3 && I.t < .1 && !P.dr) P.rev = true;
  // motor a prevodovka
  const empty = P.fuel <= 0, N = man && !P.gear && !P.rev, w0 = P.dr ? kmh : Math.max(0, P.rev ? -P.vx : P.vx) * 3.6; P.sh = Math.max(0, P.sh - dt); P.gt = (P.gt || 0) + dt; P.sta = Math.max(0, (P.sta || 0) - dt);
  // automat: pod plynom točí, pri plnom plyne podradí naraz na správny stupeň, po pustení plynu chvíľu počká, aby neskákal sem a tam
  if (!man && !P.rev && P.sh <= 0) {
    P.bez = thr > .05 ? 0 : (P.bez || 0) + dt; const n = s.g.length, d = thr > .8 ? .84 : .36 + .3 * thr, x = kmh / s.g[P.gear - 1]; let g = P.gear;
    if (x > .5 + .47 * thr && g < n && (thr > .05 ? P.gt > .3 || x > .95 : P.bez > 1)) { g++; if (thr <= .05) while (g < n && kmh / s.g[g - 1] > .5) g++ } else while (g > 1 && kmh / s.g[g - 2] < d) g--;
    if (g !== P.gear) { P.sh = g > P.gear ? s.sh : s.sh * .6; P.gear = g; P.gt = 0 }
  }
  // otáčky: wk dáva koleso cez prevod, r motor. Kým je koleso pomalšie než voľnobeh, spojka preklzuje a prenesie len časť sily (k)
  const top = P.rev ? 34 : s.g[Math.max(0, P.gear - 1)], wk = N ? 0 : w0 / top, bezi = !P.zhas && !(P.sta > 0); let r = Math.max(wk, q0), k = 1, rych = 14;
  if (!bezi) { r = P.zhas ? 0 : q0 * .5; k = 0 }
  else if (!man) { if (thr > .05 && (P.rev || P.gear < 3)) r = Math.max(wk, .42) } // automat má menič, ktorý pri rozjazde drží motor v otáčkach
  else if (N) { k = 0; P.cut = Math.max(0, (P.cut || 0) - dt); if (P.n >= 1) P.cut = .07; r = P.cut > 0 ? .5 : q0 + (1.04 - q0) * thr; rych = 0; P.n += cl(r - P.n, -(P.cut > 0 ? 1.2 : .75) * dt, 2.6 * dt) }
  else {
    if (wk < q0) P.slp = true; const dusi = P.slp && thr > .05 && !P.rev && P.gear > 2; if (!dusi) P.dus = Math.max(0, (P.dus || 0) - dt * 2);
    if (P.slp) {
      if (thr <= .05) { r = q0; k = 0 } else if (P.rev || P.gear === 1) r = Math.max(wk, q0 + (.42 - q0) * thr); else if (P.gear === 2) { r = Math.max(wk, q0 + (.3 - q0) * thr); k = .55 }
      else { const c = Math.sin((P.bt = (P.bt || 0) + dt) * 46); shake = Math.max(shake, .22); rych = 40; if (wk > q0 * .7) { r = q0 * (.9 + .12 * c); k = .6 } else { P.dus += dt; r = q0 * (.95 - .3 * P.dus + .4 * c); k = .1; if (P.dus > 1) { P.zhas = true; P.dus = 0; note(ZHAS) } } }
      if (wk >= r - .004) P.slp = false;
    }
    // obmedzovač otáčok
    P.cut = Math.max(0, (P.cut || 0) - dt); if (wk >= .995 && thr > .05 && P.cut <= 0) P.cut = .09; if (P.cut > .045 && wk > .95) r = .965;
  }
  if (rych) P.n += (Math.min(1.04, r) - P.n) * Math.min(1, dt * rych); P.x01 = .15 + .85 * Math.max(0, (P.n - q0) / (1 - q0));
  P.tb = (P.tb || 0) + ((thr > .1 && !P.sh ? thr : P.sh ? P.tb * .9 : .12) - (P.tb || 0)) * Math.min(1, dt / (thr > .1 ? J.lag + .001 : .25));
  // sila na kolesách = krútiaci moment pri daných otáčkach × prevod; pri zaradení a na obmedzovači motor neťahá
  let F = 0; if (thr > 0 && k > 0 && P.sh <= 0 && wk < 1.02 && kmh < (empty ? 22 : s.lim || 999)) {
    const Pw = thr * s.kw * 880 * J.kf * (J.lag > .04 ? .4 + .6 * P.tb : 1); F = man && !P.rev ? k * Pw * vykon(J, r, q0) / (Math.max(r, .05) * top / 3.6) * cl((1 - wk) / .012) : Pw * vykon(J, Math.max(wk, r), q0) / Math.max(vr, 3) * (man ? cl((1 - wk) / .012) : 1); if (man && P.slp && P.gear === 2 && !P.rev) F = Math.min(F, 2 * m); if (empty) F *= .25; if (P.rev) F = -F * .55
  }
  // plyn aj brzda naraz pri malej rýchlosti: brzda má prednosť, motor cez ňu auto neťahá
  const obe = I.t > .5 && I.b > .5 && !P.rev && v < 5.5; if (obe) F = 0;
  // brzdenie motorom: silnejšie na nižšom stupni a vo vyšších otáčkach; v neutráli žiadne
  const bm = thr >= .05 || N || man && (P.slp || P.sh > 0) || !man && P.rev ? 0 : cl((.5 + 1.4 * wk) * s.g[2] / top, man ? .3 : .95, man ? 5 : 1.3), volne = N && brk < .05 && !I.h && Math.abs(Math.sin(P.pt)) > .014;
  if (!empty) P.fuel = Math.max(0, P.fuel - (Math.abs(F) * v / 1e3 * .000085 + .0006) * dt * 5);
  const tc = .97, sg = Math.sign(P.vx) || 1, sp = J.sp; let Xf = cl(F * sp, -tc * mu * Nf, tc * mu * Nf), Xr = cl(F * (1 - sp), -tc * mu * Nr, tc * mu * Nr);
  if (F > 0 && sp > 0) { const u = cl(Math.abs(P.steer) / (Math.atan(L * mb * G / Math.max(v * v, 1)) + .01)); Xf = Math.min(Xf, tc * mu * Nf * Math.sqrt(1 - (.9 * u) ** 2)) } // pri natočenom volante elektronika uberie predným kolesám výkon, aby auto zatočilo
  // ABS so stabilizáciou: pri natočenom volante brzda povolí toľko, aby predným kolesám ostala priľnavosť na zatáčanie
  const bz = brk > 0 && v > 3 && !I.h ? brk * cl(Math.abs(P.steer) / (Math.atan(L * mb * G * .8 / Math.max(v * v, 1)) + .008)) : 0;
  if (brk > 0 && v > .1) { const f = brk * mu * m * G * .97 * (1 + (J.br - 1) * (1 - Math.min(1, bz * 2))) * sg * Math.sqrt(1 - (.82 * bz) ** 2); Xf -= f * Nf / (m * G); Xr -= f * Nr / (m * G) } let rg = 1; if (I.h && v > .3) { Xr = -sg * mu * Nr * .72; rg = .42 }
  // vo vzduchu nemá pneumatika o čo zabrať
  if (P.air > 0) { P.ws = (P.ws || v) + ((thr > .1 && bezi && !N ? Math.max(v, top / 3.6 * .9) : v) - (P.ws || v)) * Math.min(1, dt * 4); if (thr > .1 && bezi && !N) P.n += (.97 - P.n) * Math.min(1, dt * 9); const vx = P.vx, q = P.r * dt; P.vx += P.vy * q - .6 * s.cda * v * vx / m * dt; P.vy -= vx * q; P.yaw += q; const S = Math.sin(P.yaw), C = Math.cos(P.yaw); P.x += (S * P.vx + C * P.vy) * dt; P.z += (C * P.vx - S * P.vy) * dt; P.ax *= 1 - Math.min(1, dt * 6); P.ay *= 1 - Math.min(1, dt * 6); P.Yf = P.Yr = 0; P.slip = P.sF = P.sR = 0; P.thr = thr; P.brk = brk; P.km += v * dt / 1e3; return }
  if (P.dr || I.h && Math.hypot(P.vx, P.vy) > 4 && (Math.abs(I.s) > .1 || Math.abs(P.vy) > .15 * v)) return drift(dt, I, F, thr, brk, mu);
  // plyn aj brzda naraz v stoji: zadné kolesá sa pretáčajú a volantom sa auto točí na mieste. Len zadný náhon a štvorkolky, ktoré vedia prepnúť pohon iba na zadné (zad); ostatné brzda udrží
  const bn = obe && (s.drv === 'R' || s.zad) && !empty && !s.big && (!man || bezi && (P.gear === 1 || P.gear === 2)); P.burn = cl((P.burn || 0) + (bn ? dt * 3.2 : -dt * 4)); if (!bn && P.burn < .02) P.burn = 0;
  if (bn) {
    const k = P.burn, [tq, pv] = s.zad ? [1.9, -.8] : [1.75, -.9]; if (!man) P.gear = 1; P.sh = 0; P.n += (.86 + .12 * Math.abs(Math.sin((P.bt = (P.bt || 0) + dt) * 17)) - P.n) * Math.min(1, dt * 12); P.ws = (P.ws || 0) + (12 * (.4 + .6 * k) - (P.ws || 0)) * Math.min(1, dt * 5);
    const lm = .6, tg = -I.s * lm; P.steer += cl(tg - P.steer, -2.2 * dt, 2.2 * dt); P.hs = 0; const tr = P.steer / lm, vt = Math.abs(tr) * 1.3 * k; P.vx += cl(vt - P.vx, -mu * G * .55 * dt, 1.6 * dt); P.r += (tr * tq * k - P.r) * Math.min(1, dt * 2.6); P.vy += (a * pv * P.r - P.vy) * Math.min(1, dt * 7);
    P.yaw += P.r * dt; const S = Math.sin(P.yaw), C = Math.cos(P.yaw); P.x += (S * P.vx + C * P.vy) * dt; P.z += (C * P.vx - S * P.vy) * dt; P.ax += (k * 1.6 - P.ax) * Math.min(1, dt * 6); P.ay += (P.r * 1.4 - P.ay) * Math.min(1, dt * 6); P.Yf = P.Yr = 0; P.sF = 0; P.sR = k; P.slip = .25 + .3 * k; P.thr = 1; P.brk = 1; P.fuel = Math.max(0, P.fuel - .002 * dt); return
  }
  const lon = Xf + Xr - .6 * s.cda * v * P.vx - (v > .05 ? sg * m * G * (P.road ? .013 : s.off ? .035 : .06) + sg * m * J.eb * bm : 0) - m * G * Math.sin(P.pt) * (v > .2 || thr > 0 || volne ? 1 : 0);
  // volant: kláves ním otáča postupne. Krátke ťuknutie je jemná oprava, držaním sa zákruta uťahuje; po pustení sa v jazde vracia sám
  const an = I.a, kin = q => Math.atan(L * q / Math.max(v * v, 1)), lk = .6; P.hs = I.s && Math.sign(I.s) === Math.sign(P.hs || I.s) ? cl((P.hs || 0) + Math.sign(I.s) * dt, -.55, .55) : 0;
  const ho = cl(Math.abs(P.hs) / .4), k01 = ho * ho * (3 - 2 * ho), lm = an ? Math.min(lk, kin(mb * G) + .055) : Math.min(lk, kin(mb * G * (.66 + .5 * k01)) + .012 + .045 * k01), back = I.s === 0 || Math.sign(I.s) !== Math.sign(-P.steer), tg = -I.s * lm;
  const rate = J.sr * (an ? (back ? 3.2 : 1.9) / (1 + v * .035) : back ? Math.max(lm * 5, .25) * cl(.25 + v * .3) + .15 : Math.min(2.3, lm * 4.6 + .1)); P.steer += cl((tg - P.steer) * (an ? 60 : 11) * dt, -rate * dt, rate * dt); const bt = v > 4 ? Math.atan2(P.vy, v) : 0, d = cl(P.steer + bt * (P.vx > 0 ? .7 : 0), -.62, .62);
  const af = Math.atan2(P.vy + a * P.r, Math.max(v, 1)) - d * sg, ar = Math.atan2(P.vy - b * P.r, Math.max(v, 1)), cf = Math.sqrt(Math.max(.3 + .3 * bz, 1 - (Xf / (mu * Nf)) ** 2)), cr = Math.sqrt(Math.max(.5 + .3 * brk, 1 - (Xr / (mu * Nr)) ** 2)) * rg;
  // pneumatika potrebuje kúsok dráhy, kým sa oprie
  const zl = J.zl, rx = Math.min(1, v * dt / J.rel); P.Yf = (P.Yf || 0) + (-mb * J.us * Nf * cf * tyre(af, J.ks) - (P.Yf || 0)) * rx; P.Yr = (P.Yr || 0) + (-mb * Nr * cr * 1.06 * tyre(ar, J.ks) * (1 - zl * cl((v - 11) / 16)) - (P.Yr || 0)) * rx; const Yf = P.Yf, Yr = P.Yr, ax = (lon - Yf * Math.sin(d)) / m, ay = (Yf * Math.cos(d) + Yr) / m, Iz = m * (a * b + .35) * J.iz;
  const w = cl((v - 1.6) / 2.6); let nr = P.r + (a * Yf * Math.cos(d) - b * Yr) / Iz * dt, ny = P.vy + (ay - P.vx * P.r) * dt; if (!I.h) nr *= 1 - dt * (J.esc * Math.max(cl((Math.abs(bt) - .15) / .14), cl((Math.abs(ar) - .09) / .1)) + 6 * brk * cl((Math.abs(bt) - .06) / .1)); const kr = P.vx * Math.tan(d) / L;
  P.r = kr + (nr - kr) * w; P.vy = kr * b + (ny - kr * b) * w; P.vx += (ax + P.vy * P.r * w) * dt; if (v < .25 && (thr < .05 || obe) && !volne) P.vx *= 1 - Math.min(1, dt * 8); P.ax += (ax - P.ax) * Math.min(1, dt * 12); P.ay += ((w ? ay : 0) - P.ay) * Math.min(1, dt * 12);
  P.yaw += P.r * dt; const S = Math.sin(P.yaw), C = Math.cos(P.yaw); P.x += (S * P.vx + C * P.vy) * dt; P.z += (C * P.vx - S * P.vy) * dt; P.slip = Math.max(Math.abs(ar) * w, Math.abs(af) * w * .8, I.h && v > 2 ? .3 : 0, brk > .8 && v > 6 ? .1 : 0, Math.abs(F) > mu * m * G * .9 ? .14 : 0); const drv = tc * mu * (s.drv === 'F' ? Nf : s.drv === 'R' ? Nr : m * G), ov = thr > .5 && !P.rev && !obe ? cl(F / drv - 1.05, 0, 1.2) * cl(1 - v / 16) : 0; P.ws = (P.ws || v) + (v + ov * 5 - (P.ws || v)) * Math.min(1, dt * (thr > .5 ? 1.7 : 6)); const spn = cl((P.ws - v - 1) / 5); P.sF = Math.max(cl((Math.abs(af) - .15) / .22) * w * (v > 5), s.drv !== 'R' ? spn : 0, brk > .9 && v > 8 ? .25 : 0); P.sR = Math.max(cl((Math.abs(ar) - .13) / .2) * w * (v > 4), s.drv !== 'F' ? spn : 0, I.h && v > 2 ? .7 : 0, brk > .9 && v > 8 ? .2 : 0); if (spn > .2) P.slip = Math.max(P.slip, .12 + spn * .25); P.thr = thr; P.brk = brk; P.km += v * dt / 1e3;
}
// Impulz v bode (rx, rz od ťažiska) smerom n
function hitP(nx, nz, rx, rz, dep, other) {
  const S = Math.sin(P.yaw), C = Math.cos(P.yaw), m = car.s.kg, Iz = m * (car.s.big ? 9 : 1.9); let vx = S * P.vx + C * P.vy, vz = C * P.vx - S * P.vy; const px = vx + P.r * rz, pz = vz - P.r * rx, ov = other ? other.v : 0, ox = other ? other.fx * ov + other.kvx : 0, oz = other ? other.fz * ov + other.kvz : 0, vn = (px - ox) * nx + (pz - oz) * nz;
  P.x += nx * dep; P.z += nz * dep; if (vn >= 0) return 0; const rn = rz * nx - rx * nz, im = 1 / m + rn * rn / Iz + (other ? 1 / other.kg : 0), j = -(1.22) * vn / im, tx = -nz, tz = nx, vt = (px - ox) * tx + (pz - oz) * tz, jt = cl(-vt / im, -.32 * j, .32 * j), jx = j * nx + jt * tx, jz = j * nz + jt * tz;
  vx += jx / m; vz += jz / m; P.r = cl(P.r + (rz * jx - rx * jz) / Iz, -4, 4); P.vx = S * vx + C * vz; P.vy = C * vx - S * vz;
  if (other) { const k = 1 / other.kg; other.kvx -= jx * k; other.kvz -= jz * k; other.kvy += cl((Math.random() - .5) * -vn * .12, -1.4, 1.4); const along = other.kvx * other.fx + other.kvz * other.fz; other.v = Math.max(0, other.v + along * .7); other.kvx -= other.fx * along * .7; other.kvz -= other.fz * along * .7; if (-vn > 2) other.stun = 5 }
  return -vn;
}
function collide() {
  const s = car.s, S = Math.sin(P.yaw), C = Math.cos(P.yaw), rad = s.W * .46, up = P.y - SV.hAt(P.x, P.z) > 2.2; let big = 0, zl = 0, ub = 0, ze = 0;
  for (const o of [s.L / 2 - rad, 0, -s.L / 2 + rad]) { const X = P.x + S * o, Z = P.z + C * o, b = up ? null : SV.naraz(X, Z, rad, P.y, ryc(), S * P.vx + C * P.vy, C * P.vx - S * P.vy); if (b && b.n) { zl += b.n; ub += b.ub; ze += b.zel; if (b.zel) fx.listie(X, P.y + .7, Z, S * P.vx, C * P.vx) } const h = (up ? null : SV.solid(X, Z, rad, P.y, 1) || b.h) || SV.railing(X, Z, P.y, rad); if (h) big = Math.max(big, hitP(h.nx, h.nz, S * o - h.nx * rad, C * o - h.nz * rad, Math.min(h.d, .6), null)) }
  for (const c of vsetky()) if (c.on && !c.duch && Math.abs(c.y - P.y) < 3 && !(c.dodge > 0 && Math.abs(P.vx) < 2) && Math.abs(c.x - P.x) + Math.abs(c.z - P.z) < c.L / 2 + 6) { const cr = c.W * .46, n = c.L > 7 ? 7 : 3; out: for (const o of [s.L / 2 - rad, 0, -s.L / 2 + rad]) for (let i = 0; i < n; i++) { const q = (i / (n - 1) - .5) * (c.L - 2 * cr), dx = P.x + S * o - c.x - c.fx * q, dz = P.z + C * o - c.z - c.fz * q, d = Math.hypot(dx, dz); if (d < rad + cr && d > .01) { big = Math.max(big, hitP(dx / d, dz / d, S * o - dx / d * rad, C * o - dz / d * rad, (rad + cr - d) * .8, c)); break out } } }
  for (const o of [s.L / 2 - rad, 0, -s.L / 2 + rad]) { const X = P.x + S * o, Z = P.z + C * o, h = VLAK.hit(X, Z, rad, P.y); if (h) { big = Math.max(big, hitP(h.nx, h.nz, S * o - h.nx * rad, C * o - h.nz * rad, h.d, h.o)); VLAK.after() } if (Math.abs(P.vx) > .5 && VLAK.boom(X, Z, rad)) { P.vx *= .96; snd.crash(4); note('Prelomená závora') } }
  if (zl) { const v = Math.abs(P.vx); P.vx *= 1 - Math.min(.45, ub * cl(1500 / (s.kg || 1500), .15, 1.4)); if (ze) snd.thud(cl(.8 + v * .08, .9, 3)); snd.crash(zl > ze ? 3 + Math.min(4, v * .2) : 1.4); shake = Math.min(1, shake + (zl > ze ? .15 : .08)) }      // plot, ker alebo malý strom
  P.x = cl(P.x, 30, SV.M.wx - 30); P.z = cl(P.z, 30, SV.M.wz - 30); if (big > 1.2) { snd.crash(big); shake = Math.min(1, shake + big * .05) }
}
let shake = 0; const vsetky = () => MP.cars.length ? PREM.cars.concat(MP.cars) : PREM.cars; // premávka a autá kamošov
const ground = (x, z) => { const g0 = SV.hAt(x, z), lim = Math.abs(g0 - P.y) < .5 ? 1.15 - Math.min(.35, (P.ld || 0) * .12) : .8, nr = SV.near(x, z), nk = cl((nr.d - .15) / .7), nl = P.lf || .15, y = SV.surf(x, z, P.y - lim) + ZN.hrb(x, z) + nl - (nl - .02) * nk, q = SV.nearP(x, z); if (q.d > .1) return y; const t = SV.hAt(x, z) + q.lf; return t > y && P.y < t + 1.5 ? y + (t - y) * cl((.1 - q.d) / .22) : y }; // obrubník: koleso naň vybehne, auto drcne
function pose(dt) {
  P.ld = Math.abs(P.vx) * dt; const s = car.s, S = Math.sin(P.yaw), C = Math.cos(P.yaw), t = s.W * .43, h = car.wh.map(w => ground(P.x + S * w.x - C * w.z * t, P.z + C * w.x + S * w.z * t)), f = (h[0] + h[1]) / 2, r = (h[2] + h[3]) / 2, ri = (h[0] + h[2]) / 2, le = (h[1] + h[3]) / 2, k = dt ? 1 - Math.exp(-dt * 13) : 1;
  const gy = (f * -s.wx[1] + r * s.wx[0]) / car.wb, gs = cl((f - r) / car.wb, -.9, .9), gv = P.vx * gs; let na = 0;
  if (!dt) { P.y = gy; P.air = P.vh = P.sy = P.sv = P.pv = 0; P.gv = gv }
  else if (P.air > 0) {
    P.air += dt; P.vh -= G * 1.2 * dt; P.y += P.vh * dt; P.pv = cl(P.pv - .35 * dt, -.7, .7); P.pt += P.pv * dt; na = 1;
    if (P.y <= gy) { const hit = Math.max(0, gv - P.vh); P.y = gy; if (P.air > .1) { P.sv -= hit * .32; if (hit > .9) { snd.thud(hit); shake = Math.min(1, shake + hit * .055) } if (P.vx > 8) P.vy += P.r * .4 } P.jump = P.air; P.air = 0; na = 0; P.gv = gv }
  } else {
    const up = P.vx * Math.tan(P.pt), sep = up - gv; if (Math.abs(P.vx) > 7 && sep > 1.1) { P.air = dt; P.vh = Math.min(gv + sep * .7, 4.5); P.pv = cl((Math.atan(gs) - P.pt) * 1.5, -.22, .22); P.y = Math.max(P.y, gy) + P.vh * dt; na = 1; P.sv += .25 }
    else { P.y += gv * dt; P.y += (gy - P.y) * k; P.sv -= cl(gv - P.gv, -1.2, 1.2) * .27; P.gv = gv }
  }
  P.sv += (-s.j.sk * (P.sy - (na ? .05 : 0)) - s.j.sd * P.sv) * dt; P.sy = cl(P.sy + P.sv * dt, -.1, .08); if (!na) P.pt += (Math.atan(gs) - P.pt) * k; if (!na) P.rl += (Math.atan2(le - ri, 2 * t) - P.rl) * k; car.root.position.set(P.x, P.y, P.z); car.root.rotation.set(-P.pt, P.yaw, P.rl);
  P.bp += (cl(-P.ax * s.j.pit, -.085, .085) - P.bp) * (dt ? 1 - Math.exp(-dt * s.j.sk * .06) : 1); P.br += (cl(P.ay * s.j.rol, -.115, .115) - P.br) * (dt ? 1 - Math.exp(-dt * s.j.sk * .053) : 1); const j = P.road ? .0015 : .012, vv = cl(P.v / 25); car.body.rotation.set(P.bp + (Math.random() - .5) * j * vv, 0, P.br + (Math.random() - .5) * j * vv); car.body.position.y = P.sy + (Math.random() - .5) * (j * vv + (P.burn || 0) * .012);
  P.spin += P.vx * dt / s.wr; P.spd = (P.spd || 0) + (P.ws > Math.abs(P.vx) + .3 ? (P.ws - Math.abs(P.vx)) * dt / s.wr : 0); for (const w of car.wh) { w.w.rotation.z = -P.spin - ((P.burn > 0 && s.zad ? !w.front : s.drv === 'A' || (s.drv === 'F') === w.front) ? P.spd : 0); if (w.front) { const st = cl(P.steer, -.62, .62); w.st.rotation.y = Math.abs(st) < .004 ? st : Math.atan(car.wb / (car.wb / Math.tan(st) + w.z * s.W * .42)) } } car.sw.rotation.z = P.steer * 14; P.fx = S; P.fz = C; P.v = Math.abs(P.vx) * Math.sign(P.vx || 1);
}
// Dym spod kolies, prach mimo cesty a čierne stopy po pneumatikách
const fx = (() => {
  const N = 260, M = 900, pa = []; let pts, geo, mk, mg, mi = 0, ni = 0, pw = [null, null, null, null], ac = [0, 0, 0, 0];
  function init() {
    geo = new T.BufferGeometry(); for (const [n, k] of [['position', 3], ['q', 3], ['c', 3]]) geo.setAttribute(n, new T.BufferAttribute(new Float32Array(N * k), k)); for (let i = 0; i < N; i++) pa.push({ l: 0 });
    const tx = SV.tex(128, 128, g => { g.clearRect(0, 0, 128, 128); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 34, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, q = g.createRadialGradient(x, y, 0, x, y, 28); q.addColorStop(0, 'rgba(255,255,255,.17)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128) } }, { lin: 1 });
    pts = new T.Points(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor, uniforms: { t: { value: tx }, h: { value: 800 } }, vertexShader: 'attribute vec3 q;attribute vec3 c;varying vec3 vc;varying vec2 vq;uniform float h;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(900.,q.x*h/max(.4,-p.z));vc=c;vq=vec2(q.y*smoothstep(.5,2.,-p.z),q.z);}', fragmentShader: 'uniform sampler2D t;varying vec3 vc;varying vec2 vq;void main(){vec2 p=gl_PointCoord-.5;float a=cos(vq.y),b=sin(vq.y);p=mat2(a,b,-b,a)*p;float k=smoothstep(.5,.36,length(p))*texture2D(t,p+.5).a*vq.x;if(k<.004)discard;gl_FragColor=vec4(vc,k);}' })); pts.frustumCulled = false; pts.renderOrder = 6; scene.add(pts);
    mg = new T.BufferGeometry(); mg.setAttribute('position', new T.BufferAttribute(new Float32Array(M * 18), 3)); mg.setAttribute('color', new T.BufferAttribute(new Float32Array(M * 24), 4)); mk = new T.Mesh(mg, new T.MeshBasicMaterial({ color: '#0c0c0e', vertexColors: true, side: T.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -9, polygonOffsetUnits: -20 })); mk.frustumCulled = false; mk.renderOrder = 2; scene.add(mk);
  }
  const puff = (x, y, z, vx, vz, o) => { const p = pa[ni = (ni + 1) % N]; Object.assign(p, { x, y, z, vx, vz, vy: .5 + Math.random() * .8, l: o.l, L: o.l, s: o.s, g: o.g, a: o.a, c: o.c, r: Math.random() * 6.28, w: (Math.random() - .5) * 1.4 }) };
  function mark(i, x, y, z, k) {
    const o = pw[i]; if (k < .12) { pw[i] = null; return } if (!o) { pw[i] = { x, y, z, k, e: null }; return } const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz); if (d < .16) return; if (d > 4) { pw[i] = null; return }
    const hw = car.s.W * .055 + .03, nx = -dz / d * hw, nz = dx / d * hw, e = [x + nx, y, z + nz, x - nx, y, z - nz], s = o.e || [o.x + nx, o.y, o.z + nz, o.x - nx, o.y, o.z - nz], P3 = mg.attributes.position.array, C4 = mg.attributes.color.array, b = mi * 18, c = mi * 24, V = [s[0], s[1], s[2], e[0], e[1], e[2], s[3], s[4], s[5], s[3], s[4], s[5], e[0], e[1], e[2], e[3], e[4], e[5]], A = [o.k, k, o.k, o.k, k, k]; for (let j = 0; j < 18; j++) P3[b + j] = V[j]; for (let j = 0; j < 6; j++) { C4[c + j * 4] = C4[c + j * 4 + 1] = C4[c + j * 4 + 2] = 1; C4[c + j * 4 + 3] = A[j] * .62 }
    mi = (mi + 1) % M; mg.attributes.position.needsUpdate = mg.attributes.color.needsUpdate = true; pw[i] = { x, y, z, k, e };
  }
  // Dážď: vodná hmla za zadnými kolesami hráča a blízkych áut
  function spr(dt) {
    const l = tod === 'noc' ? .035 : tod === 'vecer' ? .16 : .6, j = () => Math.random() - .5;
    for (const c of [P, ...vsetky()]) {
      const hr = c === P, v = hr ? P.vx : c.v; if (!(v > 7) || hr && (!P.road || P.air > 0) || !hr && (!c.on || Math.abs(c.x - P.x) > 70 || Math.abs(c.z - P.z) > 70)) continue;
      const k = cl((v - 7) / 22); c.spr = Math.min(4, (c.spr || 0) + dt * (hr ? 26 + 34 * k : 9 + 13 * k)); while (c.spr > 1) { c.spr--; const s = c.L * -.36, t = c.W * .4 * (Math.random() < .5 ? -1 : 1), w = v * .42; puff(c.x + c.fx * s - c.fz * t + j() * .2, c.y + .16, c.z + c.fz * s + c.fx * t + j() * .2, c.fx * w + j() * 1.4, c.fz * w + j() * 1.4, { l: .45 + Math.random() * .45, s: .4, g: 1.3 + 1.5 * k, a: .16 + .26 * k, c: [l, l * 1.03, l * 1.07] }) }
    }
  }
  function tick(dt) {
    if (!pts) { if (!scene) return; init() } const s = car.s, S = P.fx, C = P.fz, v = ryc(), t = s.W * .43, on = mode === 'drive' && !(P.air > 0), li = TOD[tod].night ? .13 : tod === 'vecer' ? .5 : .72; if (lije()) spr(dt);
    car.wh.forEach((w, i) => {
      const k = on ? (w.front ? P.sF : P.sR) || 0 : 0, x = P.x + S * w.x - C * w.z * t, z = P.z + C * w.x + S * w.z * t, y = P.y - Math.sin(-P.pt) * w.x + .02; mark(i, x, y, z, P.road ? k : 0);
      const du = !P.road && on && v > 5 ? cl((v - 4) / 14) : 0; ac[i] += dt * (P.road ? (k > .3 ? k * (P.burn > 0 ? 34 : 24) : 0) : du * (w.front ? 5 : 13)); while (ac[i] > 1) { ac[i]--; const wx = (S * P.vx + C * P.vy) * .22, wz = (C * P.vx - S * P.vy) * .22, bk = P.burn > 0 ? -1.6 : 0, j = () => (Math.random() - .5); P.road ? puff(x + j() * .2 - S * .15, P.y + .18, z + j() * .2 - C * .15, wx + S * bk + j() * .9, wz + C * bk + j() * .9, { l: 1.1 + Math.random() * .9, s: .5, g: 1.9 + (P.burn || 0) * .9, a: .32 + .3 * k, c: [li, li, li * 1.02] }) : puff(x + j() * .3, P.y + .15, z + j() * .3, wx + j(), wz + j(), { l: .9 + Math.random() * .6, s: .45, g: 1.7, a: .28 * du, c: [li * .58, li * .47, li * .33] }) }
    });
    const A = geo.attributes, p3 = A.position.array, q3 = A.q.array, c3 = A.c.array; for (let i = 0; i < N; i++) { const p = pa[i]; if (p.l > 0) { p.l -= dt; const f = Math.exp(-dt * 1.3); p.vx *= f; p.vz *= f; p.x += (p.vx + .35) * dt; p.y += p.vy * dt; p.z += p.vz * dt; const u = 1 - Math.max(0, p.l) / p.L; p3[i * 3] = p.x; p3[i * 3 + 1] = p.y + u * .3; p3[i * 3 + 2] = p.z; q3[i * 3] = p.s + p.g * Math.sqrt(u); q3[i * 3 + 1] = p.l > 0 ? p.a * Math.min(1, u * 8) * (1 - u) ** 1.3 : 0; q3[i * 3 + 2] = p.r + p.w * u; c3[i * 3] = p.c[0]; c3[i * 3 + 1] = p.c[1]; c3[i * 3 + 2] = p.c[2] } else q3[i * 3 + 1] = q3[i * 3] = 0 } A.position.needsUpdate = A.q.needsUpdate = A.c.needsUpdate = true; pts.material.uniforms.h.value = H * scale / (2 * Math.tan(cam.fov * Math.PI / 360));
  }
  return { tick, listie(x, y, z, vx, vz) { if (pts) for (let i = 0; i < 7; i++) puff(x + (Math.random() - .5) * 1.4, y + Math.random() * .8, z + (Math.random() - .5) * 1.4, vx * .3 + (Math.random() - .5) * 3, vz * .3 + (Math.random() - .5) * 3, { l: .7 + Math.random() * .5, s: .14, g: .5, a: .75, c: [.13, .2, .06] }) }, cut() { pw = [null, null, null, null] } };
})();
const toRoad = () => { let bd = 1e9, B; for (const w of SV.ways) if (w.b !== 4) for (let i = 0; i < w.x.length - 1; i++) { const d = Math.hypot(w.x[i] - P.x, w.z[i] - P.z) + (Math.abs(w.y[i] - P.y) > 4 ? 60 : 0); if (d < bd) { bd = d; B = [w, i] } } const [w, i] = B, dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], l = Math.hypot(dx, dz) || 1, o = w.one || dx * P.fx + dz * P.fz >= 0 ? 1 : -1; put((w.x[i] + w.x[i + 1]) / 2, (w.z[i] + w.z[i + 1]) / 2, Math.atan2(dx * o, dz * o), PREM.laneOff(w, 0), (w.y[i] + w.y[i + 1]) / 2) };
function put(x, z, yaw, off, y) { P.y = y ?? SV.surf(x, z, SV.hAt(x, z)); P.x = x - Math.cos(yaw) * off; P.z = z + Math.sin(yaw) * off; P.yaw = yaw; P.vx = P.vy = P.r = P.steer = P.ax = P.ay = P.Yf = P.Yr = P.hs = P.burn = P.ws = P.sF = P.sR = P.slip = P.dr = 0; fx.cut(); P.rev = P.zhas = P.slp = false; P.gear = 1; P.sta = P.dus = 0; P.n = volnobeh(car.s); pose(0); cy = P.yaw; update3(60) }
// štarty mimo hlavnej cesty: x, z, smer, popis v ponuke; ZRUS = obce, z ktorých sa nevyráža
const STARTY = { 'Rajec': [2761, 15838, 0, 'Tesco'], 'Lietavská Lúčka': [8989.51, 8000.06, -2.865, 'pumpa'], 'Žilina': [9520, 1489.5, .228, 'Mostná'] }, ZRUS = ['Zbyňov'];
function goStop(k, trasa) {      // štart v obci na trase, v pravom pruhu
  const V = !trasa && STARTY[SV.M.stopNames[k]]; if (V) { PREM.reset(); put(V[0], V[1], V[2], 0); return }
  const A = SV.M.starts?.[k], B = SV.M.route[SV.M.stops[k]]; if (A && Math.hypot(A[0] - B[0], A[1] - B[1]) > 150) { const h = SV.near(A[0], A[1], 1), w = h.w; if (w) { const i = h.i, dx = w.x[i + 1] - w.x[i], dz = w.z[i + 1] - w.z[i], o = w.one || dx * (B[0] - A[0]) + dz * (B[1] - A[1]) >= 0 ? 1 : -1; PREM.reset(); put((w.x[i] + w.x[i + 1]) / 2, (w.z[i] + w.z[i + 1]) / 2, Math.atan2(dx * o, dz * o), PREM.laneOff(w, 0)); return } }  const L = SV.M.rl, n = L.length - 1, i0 = SV.M.stops[k], last = k === SV.M.stops.length - 1; let d = L[i0] + (last ? -60 : 45), q = SV.M.pt(cl(d, 5, L[n] - 5)); const s = last ? -1 : 1; let yaw = Math.atan2(q[2] * s, q[3] * s); const h = SV.near(q[0], q[1], 1), w = h.w; if (w && w.one) { const i = h.i; yaw = Math.atan2(w.x[i + 1] - w.x[i], w.z[i + 1] - w.z[i]) } PREM.reset(); put(q[0], q[1], yaw, w ? PREM.laneOff(w, 0) : 2);
}
// je kamera vnútri karosérie cudzieho auta? Len vtedy sa auto nekreslí; popri aute kamera pri obiehaní prechádza tesne a musí ho vidieť
const vnutri = (o, dx, dz) => { const r = o.g.rotation.y, S = Math.sin(r), C = Math.cos(r); return Math.abs(dx * S + dz * C) < o.L / 2 + .3 && Math.abs(dx * C - dz * S) < o.W / 2 + .3 && cam.position.y < o.y + o.spec.H + .3 };
const update3 = (ms, dt = 0) => { const q = SV.update(P.x, P.z, cam, ultra() ? ms * .7 : ms); if (ultra()) UL.update(P, cam, dt, ms * .7, q); AUTA.parkovane(scene, P.x, P.z, qual); NIZKA.update(P.x, P.z); return q };

// ---------- kamery ----------
let cy = 0, orb = 0, orbP = 0, orbT = 0, dragging = false, menuA = 0, menuT = 0, menuK = '', menuU = .68;
const qF = new T.Quaternion().setFromAxisAngle(V3(0, 1, 0), Math.PI), qT = new T.Quaternion(), eu = new T.Euler(0, 0, 0, 'YXZ');
function showView() { const in1 = view === 1 && mode === 'drive'; for (const c of car.cab) c.visible = !in1; car.co.visible = in1; cam.near = in1 ? .07 : .3; cam.updateProjectionMatrix(); document.body.classList.toggle('in', in1); $('bview').textContent = view ? 'Za auto' : 'Do auta' }
let kv = 0, ky = 0; // Ultra: vyhladená rýchlosť a výška kamery
function camera(dt) {
  shake *= Math.exp(-dt * 4); const u = ultra() && !calm, sh = calm || u ? 0 : shake, v = ryc(), rf = u ? cl((v - 20) / 50) : 0; kv += (v - kv) * (1 - Math.exp(-dt * 1.6));
  if (mode !== 'drive') {
    menuT += dt * (calm ? 0 : .22); const na = freeA < .9, sw = na ? .14 : .34, uh = na ? .42 : .68, da = q => Math.max(car.s.L * 1.2 + .4, (car.s.L * .5 * Math.abs(Math.sin(q)) + car.s.W * .5 * Math.abs(Math.cos(q))) * 1.16 / (.384 * freeA) + car.s.L * .42 * Math.abs(Math.cos(q)) + .3);
    // strana, z ktorej na auto nezacláňa dom ani strom pri kamere
    const kl = [car.s.id, P.x | 0, P.z | 0, na].join(); if (menuK !== kl) { menuK = kl; let bn = 1e9; for (const u of [uh, -uh, uh * .6, -uh * .6, uh * 1.5, -uh * 1.5, uh * 2.6, -uh * 2.6]) { let n = 0; for (const e of [-1, 0, 1]) { const q = P.yaw + menuA + u + e * sw, d = da(menuA + u + e * sw); for (let t = car.s.W; t < d + .5; t += 1) { const X = P.x + Math.sin(q) * t, Z = P.z + Math.cos(q) * t; if (SV.solid(X, Z, .4, P.y)) n += 3; else if (t > d * .55 && SV.solid(X, Z, 3, P.y)) n++ } } if (n < bn) { bn = n; menuU = u } if (!n) break } }
    const q = menuA + menuU + sw * Math.sin(menuT), a = P.yaw + q, d = da(q), x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; cam.position.set(x, Math.max(P.y + 1.35, SV.hAt(x, z) + .7), z); cam.fov = 42; cam.lookAt(P.x, P.y + (car.s.H > 1.7 ? car.s.H * .4 : .62), P.z); cam.updateProjectionMatrix(); return }
  if (!dragging && (orbT -= dt) < 0) { orb *= Math.exp(-dt * 4); orbP *= Math.exp(-dt * 4) }
  if (view === 1) { car.root.updateMatrixWorld(); cam.position.copy(car.body.localToWorld(car.eye.clone())); cam.position.y += (Math.random() - .5) * sh * .08; eu.set(-.035 + (car.s.vnu?.sk || 0) + orbP, orb + P.steer * .22, 0); cam.quaternion.setFromRotationMatrix(car.body.matrixWorld).multiply(qF).multiply(qT.setFromEuler(eu)); cam.fov = cam.aspect < 1 ? 84 : 66 + cl(v / 70) * 6 + rf * 3 }
  else {
    const be = Math.atan2(P.vy, P.vx), vyaw = P.dr || v > 5 && P.vx > 0 ? P.yaw + be * (.55 + (P.dr ? .45 * cl((Math.abs(be) - .6) / 1.2) : 0)) : P.yaw; let d = Math.atan2(Math.sin(vyaw - cy), Math.cos(vyaw - cy)); cy += d * (1 - Math.exp(-dt * (u ? 2.4 + v * .09 : 3 + v * .12))); const D = car.s.L * .5 + (car.s.big ? 7.5 : car.s.H > 2.2 ? 5.6 : 4.5) + cl(v / 60) * 1.1 + (u ? cl((v - kv) * .16, -.5, 1.1) : 0) + (cam.aspect < 1 ? 1.6 : 0), a = cy + orb + (keys.KeyV ? Math.PI : 0), h = (car.s.H > 2.2 ? car.s.H + 1.1 : car.s.H * .55 + 1.3) + orbP * 5, x = P.x - Math.sin(a) * D, z = P.z - Math.cos(a) * D;
    const vy = P.y + h - Math.sin(P.pt) * D * .8; ky = !u || Math.abs(vy - ky) > 2.5 ? vy : ky + (vy - ky) * (1 - Math.exp(-dt * 9));
    cam.position.set(x + (Math.random() - .5) * sh * .3, Math.max(ky, SV.hAt(x, z) + .7) + (Math.random() - .5) * sh * .3, z); cam.lookAt(P.x + Math.sin(a) * 2, P.y + car.s.H * .72 + Math.sin(P.pt) * 2, P.z + Math.cos(a) * 2); cam.fov = 56 + cl(v / 75) * 17 + rf * 5;
  }
  cam.updateProjectionMatrix();
}

// ---------- zvuk ----------
const snd = (() => {
  // motor je v zvuk.js; keď sa nenačíta, hra ide ďalej bez neho
  let c, mot, cakaS = false, ng, nf, wg, tg, out, hg, zg, horn; const nz = () => { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; s.loop = true; return s }, gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g }, flt = (t, f, q, to) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.connect(to); return b };
  const tone = (f, t, vol, type, to) => { const o = c.createOscillator(), g = gain(0, to || out); o.type = type; o.frequency.value = f; o.connect(g); g.gain.setTargetAtTime(vol, c.currentTime, .01); g.gain.setTargetAtTime(0, c.currentTime + t, .04); o.start(); o.stop(c.currentTime + t + .4) };
  return {
    start() { try { if (c) { c.resume(); return } c = new (window.AudioContext || webkitAudioContext)(); out = gain(store.get('mute', 0) ? 0 : .8, c.destination); const co = c.createDynamicsCompressor(); co.connect(out); if (typeof ZVUK !== 'undefined') mot = ZVUK.motor(c, out); if (cakaS) mot?.start(); cakaS = false; const n = nz(); n.start(); wg = gain(0, co); n.connect(flt('lowpass', 520, .4, wg)); tg = gain(0, co); n.connect(flt('bandpass', 1250, 3.2, tg)); ng = gain(0, co); nf = flt('bandpass', 260, .8, ng); n.connect(nf); hg = gain(0, co); horn = [415, 522].map(f => { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(flt('lowpass', 2400, 1, hg)); o.start(); return o }); { zg = gain(0, co); const f = flt('bandpass', 1250, .7, zg), l = c.createOscillator(), h = c.createGain(); l.type = 'triangle'; l.frequency.value = .3; h.gain.value = 420; l.connect(h); for (const [d, y] of [[0, 'square'], [6, 'sawtooth']]) { const o = c.createOscillator(); o.type = y; o.frequency.value = 1020 + d; h.connect(o.frequency); o.connect(f); o.start() } l.start() } } catch { c = null } },
    tick(near) { if (!c) return; const t = c.currentTime, on = mode === 'drive', set = (p, v, k = .05) => Number.isFinite(v) && p.setTargetAtTime(v, t, k); mot?.tick({ on: on && !P.zhas, x: P.x01, thr: P.thr || 0, sh: P.sh > 0, tb: P.tb, view }); const v = ryc(); set(wg.gain, on ? cl(v / 60) ** 1.5 * .3 + (P.road ? 0 : cl(v / 15) * .22) : 0); set(tg.gain, on && (v > 3 || P.burn > .1) && P.road && !(P.air > 0) ? cl((P.slip - .1) * 2.2) * .24 : 0); set(ng.gain, on && near ? cl(1 - near.d / 45) ** 2 * cl(near.v / 22) * .4 : 0); if (near) set(nf.frequency, 200 + near.v * 9 - near.c * 5) },
    nastartuj() { if (mot) mot.start(); else cakaS = true }, siren(o, v) { if (c) zg.gain.setTargetAtTime(o ? v ? .035 : .07 : 0, c.currentTime, .05) }, horn(o) { if (c) hg.gain.setTargetAtTime(o ? .1 : 0, c.currentTime, .012) }, trainHorn(d) { if (c && d < 520) ZVUK.pistala(c, out, .0545 * cl(1 - d / 520) ** 1.5) }, bell(d) { if (c) for (const f of [1046, 2093]) tone(f, .03, .05 * cl(1 - d / 110), 'triangle') }, npcHorn(d, pan = 0, f0 = 370, vz = [[0, .35]]) {
      if (!c) return; const v = .085 * cl(1 - d / 95) ** 1.3, p = c.createStereoPanner ? c.createStereoPanner() : null, to = p || out; if (p) { p.pan.value = cl(pan, -1, 1) * .8; p.connect(out) } const l = flt('lowpass', 2600 - Math.min(1700, d * 22), .7, to);
      for (const [t0, len] of vz) for (const [m, k] of [[1, 1], [1.26, .85]]) { const o = c.createOscillator(), g = gain(0, l), t = c.currentTime + t0; o.type = 'square'; o.frequency.value = f0 * m; o.connect(g); g.gain.setTargetAtTime(v * k, t, .012); g.gain.setTargetAtTime(0, t + len, .03); o.start(t); o.stop(t + len + .3) } }, tick2() { if (c) tone(1500, .015, .05, 'square') }, tick3(o) { if (c) tone(o ? 1150 : 820, .006, .035, 'square') }, thud(v) { if (!c) return; tone(58, .07, cl(v / 4, .08, .5), 'sine') }, crash(v) { if (!c) return; const n = nz(), g = gain(cl(v / 14, .1, 1) * .8, out), f = flt('lowpass', 900 + v * 90, .6, g); n.connect(f); n.start(); g.gain.setTargetAtTime(0, c.currentTime + .04, .09 + v * .004); n.stop(c.currentTime + 1); tone(70, .08, .4, 'sine') }, mute(m) { if (c) out.gain.value = m ? 0 : .8 } };
})();

// ---------- ovládanie ----------
const keys = {}, tb = {}; let hornOn = false, flash = 0, sigT = 0, blink = 0, fueling = false, mapOn = false;
const KEY = { KeyC: () => setView(1 - view), KeyF: () => doFlash(), KeyL: () => { lights = !lights; note(lights ? 'Svetlá zapnuté' : 'Svetlá vypnuté') }, KeyR: () => { toRoad(); note('Späť na ceste') }, KeyM: () => bigMap(!mapOn), KeyQ: () => setBlink(1), KeyE: () => setBlink(2), KeyB: () => car.s.maj && majak(!P.sir) };
for (let i = 0; i < 10; i++) if (i !== 8) KEY['Digit' + i] = KEY['Numpad' + i] = () => zarad(i === 9 ? -1 : i);
// skryté majáky so sirénou má len policajný Superb
function majak(o) { if (!!P.sir === !!o) return; P.sir = !!o; snd.siren(P.sir && mode === 'drive', view); if (mode === 'drive') note(o ? 'Majáky a siréna zapnuté' : 'Majáky vypnuté'); $('tmaj').setAttribute('aria-pressed', P.sir) }
// smerovka sa po odbočení vypne sama
let blY = 0, blO = false; function setBlink(k) { blink = blink === k ? 0 : k; blY = P.yaw; blO = false }
function blinkTick(on) { if (!blink) return; const t = Math.atan2(Math.sin(P.yaw - blY), Math.cos(P.yaw - blY)) * (blink === 1 ? 1 : -1); if (t > .45 && Math.abs(P.steer) < .06) { blink = 0; return } if (on !== blO) { blO = on; snd.tick3(on) } }
function setView(v) { view = v; if (P.sir) snd.siren(mode === 'drive', v); store.set('view', v); showView(); sync() }
function doFlash() { flash = .62; sigT = 2.2; PREM.signalAt('flash') }
function doHorn(o) { if (o && !hornOn) { sigT = 2.2; PREM.signalAt('horn') } hornOn = o; snd.horn(o && mode === 'drive') }
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Escape' && mode !== 'load') { if (mapOn) bigMap(false); else menu(mode === 'drive'); return } if (mode === 'menu' && /^Arrow(Left|Right)$/.test(e.code)) { e.preventDefault(); dalsie(e.code === 'ArrowLeft' ? -1 : 1) } if (mode !== 'drive') return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = true; if (e.code === 'KeyH') doHorn(true); KEY[e.code]?.() });
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyH') doHorn(false) }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; for (const k in tb) tb[k] = false; doHorn(false) });
for (const [id, k] of [['tl', 'l'], ['tr', 'r'], ['tg', 'g'], ['tb', 'b'], ['thb', 'h'], ['thorn', 'horn'], ['tfuel', 'f']]) { const el = $(id), f = v => e => { e.preventDefault(); tb[k] = v; if (k === 'horn') doHorn(v) }; el.addEventListener('pointerdown', e => { try { el.setPointerCapture(e.pointerId) } catch { } f(true)(e) }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, f(false)); el.addEventListener('contextmenu', e => e.preventDefault()) }
for (const [g, t] of [[-1, 'R'], [0, 'N'], ...[1, 2, 3, 4, 5, 6, 7].map(i => [i, i])]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.g = g; b.addEventListener('pointerdown', e => { e.preventDefault(); zarad(g) }); b.addEventListener('contextmenu', e => e.preventDefault()); $('tgears').append(b) }
$('tflash').onclick = doFlash; $('tmaj').onclick = () => majak(!P.sir); $('bview').onclick = () => setView(1 - view); $('bmenu').onclick = () => menu(true); $('map').onclick = () => bigMap(!mapOn); $('big').onclick = () => bigMap(false); $('breset').onclick = KEY.KeyR;
const cv = $('c'); let px = 0, py = 0; cv.addEventListener('pointerdown', e => { dragging = true; px = e.clientX; py = e.clientY; cv.setPointerCapture(e.pointerId) }); cv.addEventListener('pointermove', e => { if (!dragging) return; const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY; if (mode === 'drive') { orb -= dx * .005; orbP = cl(orbP + dy * .003, -.25, .5); orbT = 1.4 } else menuA -= dx * .008 }); for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => dragging = false);
const inp = { s: 0, t: 0, b: 0, h: false };
function input() {
  const k = (...a) => a.some(c => keys[c]); inp.a = false; inp.s = (k('ArrowRight', 'KeyD') || tb.r ? 1 : 0) - (k('ArrowLeft', 'KeyA') || tb.l ? 1 : 0); inp.t = k('ArrowUp', 'KeyW') || tb.g ? 1 : 0; inp.b = k('ArrowDown', 'KeyS') || tb.b ? 1 : 0; inp.h = !!(k('Space') || tb.h); let g; try { g = [...navigator.getGamepads()].find(q => q) } catch { }
  if (g) { const x = g.axes[0] || 0, B = i => g.buttons[i]?.value || 0; if (Math.abs(x) > .1) inp.a = true, inp.s = Math.sign(x) * ((Math.abs(x) - .1) / .9) ** 1.4; inp.t = Math.max(inp.t, B(7)); inp.b = Math.max(inp.b, B(6)); if (B(0)) inp.h = true; if (B(3) && !input.y) setView(1 - view); input.y = B(3); for (const [i, q] of [[14, 1], [15, 2]]) { if (B(i) && !input['d' + q]) setBlink(q); input['d' + q] = B(i) } if (B(2) && !input.x) doFlash(); input.x = B(2); const h = !!B(1); if (h !== !!input.b) doHorn(h); input.b = h }
}

// ---------- prístroje ----------
let msgT = 0; const note = t => { $('msg').textContent = t; $('msg').className = 'on'; msgT = 2.6 };
PREM.listen.passed = c => { passed++; note('Predbehnuté: ' + c.spec.name) }; PREM.listen.passedBy = c => note('Predbehol ťa: ' + c.spec.name); 
const TRUB = { protismer: ['Trúbia na teba: ideš v protismere!', [[0, 1.1]]], 'prednosť': ['Trúbia na teba: nedal si prednosť!', [[0, .8]]], vbehol: ['Trúbia na teba: vošiel si im do cesty!', [[0, .7]]], 'stojíš': ['Trúbia na teba: stojíš v ceste!', [[0, .18], [.32, .4]]], pomaly: ['Trúbia na teba: ideš príliš pomaly', [[0, .16], [.3, .16]]], 'lepíš': ['Trúbia na teba: ideš príliš blízko', [[0, .3]]], 'červená': ['Trúbia na teba: išiel si na červenú!', [[0, .9]]], naraz: ['Trúbia na teba: nabúral si!', [[0, .5], [.65, 1]]] }; let trubT = 0;
// zrážka s chodcom a prejdenie po ňom: úder, trhnutie a poskočenie auta
LUDIA.listen.naraz = sp => { P.vx *= 1 - Math.min(.09, 75 / (car.s.kg || 1450)); snd.thud(cl(sp * .16, .9, 4)); snd.crash(cl(sp * .12, 1.2, 4)); shake = Math.min(1, shake + cl(sp * .02, .08, .4)) }; LUDIA.listen.prejdenie = sp => { P.sv += cl(.35 + sp * .04, .35, .9); snd.thud(1.6); shake = Math.min(1, shake + .14) };
PREM.listen.honk = (c, k) => { if (mode !== 'drive') return; const dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz) || 1, q = TRUB[k]; c.ton = c.ton || (c.big ? 185 + Math.random() * 40 : 340 + Math.random() * 130); snd.npcHorn(d, (dz * P.fx - dx * P.fz) / d, c.ton, q ? q[1] : undefined); if (q && performance.now() - trubT > 3500) { trubT = performance.now(); note(q[0]) } }; VLAK.listen.horn = d => mode === 'drive' && snd.trainHorn(d); VLAK.listen.bell = d => mode === 'drive' && snd.bell(d);
const mm = document.createElement('canvas'), MS = .42, MR = 640; mm.width = mm.height = MR; let mx = -1e9, mz = 0;
function drawWays(g, x0, z0, sc, w, h, thin) { const X = x => (x - x0) * sc, C = ['#ffb13d', '#ffd200', '#ffffff', '#c9d6e6', '#7f98b5', '#ffe27a']; for (const b of thin ? [3, 2, 1, 0] : [4, 3, 5, 2, 1, 0]) { g.strokeStyle = C[b]; g.lineWidth = thin ? [2.4, 2.2, 1.2, .5][b] : [7, 6, 5, 3.4, 1.6, 4][b]; g.beginPath(); for (const y of SV.ways) { if (y.b !== b) continue; let v = false; for (let i = 0; i < y.x.length; i++) { const p = X(y.x[i]), q = (y.z[i] - z0) * sc; if (p > -60 && p < w + 60 && q > -60 && q < h + 60) { v = true; break } } if (!v) continue; y.x.forEach((x, i) => i ? g.lineTo(X(x), (y.z[i] - z0) * sc) : g.moveTo(X(x), (y.z[i] - z0) * sc)) } g.stroke() } }
function miniBase() { const g = mm.getContext('2d'), r = MR / MS / 2; mx = P.x; mz = P.z; g.fillStyle = '#123a6b'; g.fillRect(0, 0, MR, MR); g.lineCap = g.lineJoin = 'round'; drawWays(g, mx - r, mz - r, MS, MR, MR); g.strokeStyle = '#ff5a36'; g.lineWidth = 3; g.beginPath(); SV.M.route.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo']((x - mx + r) * MS, (z - mz + r) * MS)); g.stroke() }
function pumpIcon(g, x, y, s) { g.fillStyle = '#17803d'; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.font = `800 ${s * 1.3}px Overpass,Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('P', x, y + 1) }
const mc = $('map').getContext('2d'), gc = $('dial').getContext('2d');
function hud(dt) {
  if (Math.hypot(P.x - mx, P.z - mz) > 320) miniBase(); const n = 320, h = n / 2, z = 1.15; mc.save(); mc.fillStyle = '#123a6b'; mc.fillRect(0, 0, n, n); mc.translate(h, h * 1.3); mc.rotate(P.yaw + Math.PI); mc.scale(z, z); mc.drawImage(mm, -(P.x - mx) * MS - MR / 2, -(P.z - mz) * MS - MR / 2);
  mc.fillStyle = '#8fd0ff'; for (const c of PREM.cars) if (c.on) { mc.beginPath(); mc.arc((c.x - P.x) * MS, (c.z - P.z) * MS, 3.2, 0, 7); mc.fill() } mc.fillStyle = '#5dff9b'; for (const c of MP.cars) if (c.on) { mc.beginPath(); mc.arc((c.x - P.x) * MS, (c.z - P.z) * MS, 6, 0, 7); mc.fill() } if (VLAK.on) { mc.strokeStyle = '#ff4a3a'; mc.lineWidth = 5; mc.lineCap = 'butt'; for (const g of VLAK.cars) { const x = (g.position.x - P.x) * MS, y = (g.position.z - P.z) * MS; mc.beginPath(); mc.moveTo(x - g.fx * 4, y - g.fz * 4); mc.lineTo(x + g.fx * 4, y + g.fz * 4); mc.stroke() } } mc.restore();
  for (const f of SV.M.fuel) { if (f.v) continue; let dx = (f[1] - P.x) * MS * z, dz = (f[2] - P.z) * MS * z; const a = P.yaw + Math.PI, x = dx * Math.cos(a) - dz * Math.sin(a), y = dx * Math.sin(a) + dz * Math.cos(a); if (Math.hypot(x, y) < h * 1.6) pumpIcon(mc, h + cl(x, -h + 22, h - 22), cl(h * 1.3 + y, 22, n - 22), 15) }
  mc.fillStyle = '#fff'; mc.strokeStyle = '#0a2342'; mc.lineWidth = 3; mc.beginPath(); mc.moveTo(h, h * 1.3 - 15); mc.lineTo(h + 11, h * 1.3 + 12); mc.lineTo(h, h * 1.3 + 6); mc.lineTo(h - 11, h * 1.3 + 12); mc.closePath(); mc.stroke(); mc.fill();
  dial(gc, 360, false); if (view === 1) { AUTA.pristroje(car.s, car.sg, { k: ryc() * 3.6, x: cl((P.n * car.s.red / 1000 - .8) / (car.s.red / 1000 - .8)), gear: P.gear || 'N', rev: P.rev, fuel: P.fuel / car.s.tank, nav: car.nav, hb: inp.h }); car.stx.needsUpdate = true; car.ntx.needsUpdate = true }
  let bd = 1e9, bn = ''; for (const [q, x, y] of SV.M.places) { const d = Math.hypot(x - P.x, y - P.z) * (q === 'Žilina' ? .6 : 1); if (d < bd) { bd = d; bn = q } } if ($('place').textContent !== bn) $('place').textContent = bn;
  let ri = 0, rd = 1e9; const RT = SV.M.route; for (let i = 0; i < RT.length; i += 3) { const d = Math.hypot(RT[i][0] - P.x, RT[i][1] - P.z); if (d < rd) { rd = d; ri = i } } $('dot').style.left = SV.M.rl[ri] / SV.M.rl[RT.length - 1] * 100 + '%';
  if ((msgT -= dt) < 0) $('msg').className = '';
  // tankovanie
  const f = SV.M.fuel.find(q => Math.hypot(q[1] - P.x, q[2] - P.z) < 13), full = P.fuel > car.s.tank - .2, box = $('pump'); box.hidden = !f; $('tfuel').hidden = !f; fueling = false; if (f) { const go = Math.abs(P.vx) < .8; if (go && (keys.KeyT || tb.f) && !full) { const a = Math.min(car.s.tank - P.fuel, dt * 9); P.fuel += a; paid += a; fueling = true; if ((hud.t = (hud.t || 0) + dt) > .11) { hud.t = 0; snd.tick2() } } $('ptxt').textContent = f[0] + ': ' + (full ? 'plná nádrž, dobrú cestu!' : !go ? 'zastav pri stojane' : fueling ? 'tankujem…' : 'drž T a tankuj'); $('plit').textContent = paid.toFixed(1).replace('.', ',') + ' l  ·  ' + (paid * 1.549).toFixed(2).replace('.', ',') + ' €' } else paid = 0;
  if (P.fuel / car.s.tank < .12 && !hud.low) { hud.low = 1; note('Dochádza benzín, pumpy máš na mape') } if (P.fuel / car.s.tank > .2) hud.low = 0; $('count').textContent = passed;
}
let paid = 0;
// otáčkomer s červeným poľom, uprostred zaradený stupeň a rýchlosť; v manuáli sa celý rozsvieti, keď treba radiť hore
function dial(g, n) {
  const s = car.s, man = prevod === 'm', red = s.red / 1000, mx = Math.ceil(red + .6), h = n / 2, A = v => (.75 + v / mx * 1.5) * Math.PI, st = P.rev ? 'R' : P.gear || 'N', rad = man && !P.rev && P.gear > 0 && P.gear < s.g.length && P.n > .88; g.clearRect(0, 0, n, n); g.fillStyle = rad ? '#b3261ee6' : '#0a2342d9'; g.beginPath(); g.arc(h, h, h - 4, 0, 7); g.fill();
  const obl = (a, b, c, w, r = h - 18) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(h, h, r, A(a), A(b)); g.stroke() }; g.lineCap = 'butt'; obl(0, mx, '#ffffff30', 14); obl(red * .93, mx, '#ff3b1f', 14); if (P.n > .01) obl(0, Math.min(mx, P.n * red), P.n > .93 ? '#ff8a5c' : '#ffd200', 14);
  g.fillStyle = '#dce9f7'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 24px Overpass,Arial'; for (let v = 0; v <= mx; v += .5) { const a = A(v), c = Math.cos(a), q = Math.sin(a), M = v % 1 === 0; g.lineWidth = M ? 4 : 2; g.strokeStyle = v >= red * .93 ? '#ff6a4d' : '#dce9f7'; g.beginPath(); g.moveTo(h + c * (h - 28), h + q * (h - 28)); g.lineTo(h + c * (h - (M ? 42 : 36)), h + q * (h - (M ? 42 : 36))); g.stroke(); if (M) { g.fillStyle = v >= red * .93 ? '#ff8a70' : '#dce9f7'; g.fillText(v, h + c * (h - 60), h + q * (h - 60)) } }
  g.lineCap = 'round'; const a = A(Math.min(mx, P.n * red)); g.strokeStyle = rad ? '#fff' : '#ff5a36'; g.lineWidth = 7; g.beginPath(); g.moveTo(h + Math.cos(a) * 84, h + Math.sin(a) * 84); g.lineTo(h + Math.cos(a) * (h - 30), h + Math.sin(a) * (h - 30)); g.stroke();
  g.fillStyle = P.zhas ? '#ff8a70' : '#ffd200'; if (rad) g.fillStyle = '#fff'; g.font = '800 118px Overpass,Arial'; g.fillText(st, h, h - 16); g.fillStyle = '#fff'; g.font = '800 50px Overpass,Arial'; g.fillText(Math.round(ryc() * 3.6), h, h + 66); g.font = '700 18px Overpass,Arial'; g.fillText('km/h', h, h + 98);
  if (rad) { g.beginPath(); g.moveTo(h, h - 106); g.lineTo(h + 20, h - 82); g.lineTo(h - 20, h - 82); g.fill() }
  if (man && touch) for (const b of $('tgears').children) { const q = +b.dataset.g, z = q < 0 ? P.rev : !P.rev && q === P.gear; b.hidden = q > s.g.length; if (b.ariaPressed !== String(z)) b.setAttribute('aria-pressed', z) }
  const f = P.fuel / car.s.tank; g.lineWidth = 9; g.strokeStyle = '#ffffff26'; g.beginPath(); g.moveTo(h - 56, n - 46); g.lineTo(h + 56, n - 46); g.stroke(); g.strokeStyle = f < .15 ? '#ff5a36' : '#6fd08c'; g.beginPath(); g.moveTo(h - 56, n - 46); g.lineTo(h - 56 + 112 * cl(f, .001, 1), n - 46); g.stroke(); g.font = '700 17px Overpass,Arial'; g.fillText(Math.round(P.fuel) + ' l', h, n - 26);
  if (blink && performance.now() % 760 < 400) { g.fillStyle = '#4fe07a'; const q = blink === 1 ? -1 : 1; g.beginPath(); g.moveTo(h + q * 84, h - 20); g.lineTo(h + q * 58, h - 36); g.lineTo(h + q * 58, h - 4); g.fill() }
}
function bigMap(o) { mapOn = o; $('big').hidden = !o; if (!o) return; const c = $('bigc'), M = SV.M, r = Math.min(2, devicePixelRatio), hh = innerHeight * .92, ww = Math.min(innerWidth * .94, hh * M.wx / M.wz), h2 = ww * M.wz / M.wx; c.width = ww * r; c.height = h2 * r; c.style.width = ww + 'px'; const g = c.getContext('2d'), s = c.width / M.wx; g.fillStyle = '#123a6b'; g.fillRect(0, 0, c.width, c.height); g.lineJoin = 'round'; drawWays(g, 0, 0, s, c.width, c.height, true); g.strokeStyle = '#ff5a36'; g.lineWidth = 3 * r; g.beginPath(); M.route.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](x * s, z * s)); g.stroke(); g.font = `700 ${14 * r}px Overpass,Arial`; g.textAlign = 'center'; const bx = M.fuel.filter(f => !f.v).map(f => [f[1] * s - 9 * r, f[2] * s - 9 * r, f[1] * s + 9 * r, f[2] * s + 9 * r]), main = n => SV.M.stopNames.includes(n) ? 0 : 1; for (const [n, x, z] of [...M.places].sort((a, b) => main(a[0]) - main(b[0]))) { if (/^(Hliny|Vlčince|Staré|Malá|Solinky|Bôrik|Závodie|Hájik)/.test(n)) continue; const tw = g.measureText(n).width / 2 + 3 * r, tx = cl(x * s, 40 * r, c.width - 40 * r), q = [tx - tw, z * s - 21 * r, tx + tw, z * s - 3 * r]; if (main(n) && bx.some(b => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1])) continue; bx.push(q); g.lineWidth = 4 * r; g.strokeStyle = '#0a2342'; g.strokeText(n, cl(x * s, 40 * r, c.width - 40 * r), z * s - 8 * r); g.fillStyle = '#fff'; g.fillText(n, cl(x * s, 40 * r, c.width - 40 * r), z * s - 8 * r) } for (const f of M.fuel) if (!f.v) pumpIcon(g, f[1] * s, f[2] * s, 9 * r); g.fillStyle = '#fff'; g.strokeStyle = '#ff5a36'; g.lineWidth = 4 * r; g.beginPath(); g.arc(P.x * s, P.z * s, 7 * r, 0, 7); g.fill(); g.stroke(); MP.mapa(g, s, r) }

// ---------- ponuka ----------
let startK = 0, started = false, naposl = '';
function chips(id, list, cur, pick) { const el = $(id), fo = el.contains(document.activeElement); el.replaceChildren(...list.map(([v, t, c]) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', v === cur); if (c) { b.className = 'sw'; b.style.background = c; b.setAttribute('aria-label', t) } else b.textContent = t; b.onclick = () => { pick(v); sync() }; return b })); if (fo) el.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }) }
// vybraný prvok do stredu vodorovného pásu
const doStredu = (el, b) => { if (b) el.scrollLeft = b.offsetLeft - el.offsetLeft - (el.clientWidth - b.offsetWidth) / 2 };
// garáž: kartičky všetkých áut s obrázkom, postavia sa raz
function karty() { const el = $('karty'); if (!el.children.length) el.append(...[...znacky().values()].flat().map(i => { const s = AUTA.SPEC[i], b = document.createElement('button'), m = document.createElement('img'), t = document.createElement('span'); b.type = 'button'; b.dataset.i = i; b.title = s.name; m.src = 'obr/a-' + s.id + '.webp'; m.alt = ''; t.textContent = s.typ; b.append(m, t); b.onclick = () => { if (i !== ci) { zober(i); sync() } }; return b })); for (const b of el.children) { const o = +b.dataset.i === ci; b.setAttribute('aria-pressed', o); if (o) doStredu(el, b) } }
const CN = ['Červená', 'Tmavomodrá', 'Modrá', 'Zelená', 'Žltá', 'Biela', 'Čierna', 'Strieborná', 'Vínová'];
// autá podľa značky: abecedne, veľké vozidlá na konci; šípky idú v tom istom poradí
const ZN_AUTA = new Map(), poslZn = {};
function znacky() { if (!ZN_AUTA.size) { const Z = [...new Set(AUTA.SPEC.map(s => s.zn))].sort((a, b) => a.startsWith('Autobus') - b.startsWith('Autobus') || a.localeCompare(b, 'sk')); for (const z of Z) ZN_AUTA.set(z, AUTA.SPEC.map((s, i) => i).filter(i => AUTA.SPEC[i].zn === z).sort((a, b) => AUTA.SPEC[a].typ.localeCompare(AUTA.SPEC[b].typ, 'sk'))) } return ZN_AUTA }
const zober = i => { setCar(i); pose(0); offs() }, dalsie = o => { const L = [...znacky().values()].flat(); zober(L[(L.indexOf(ci) + o + L.length) % L.length]); sync() };
function sync() {
  const s = AUTA.SPEC[ci]; $('cname').textContent = s.name; $('cinfo').textContent = s.info; const bar = (i, v) => $(i).style.width = cl(v) * 100 + '%'; const cis = (i, v, j) => { const e = document.createElement('small'); e.textContent = j; $(i).replaceChildren(v, e) }; cis('n1', s.kw, ' kW'); cis('n2', s.lim || s.g[s.g.length - 1], ' km/h'); $('n3').textContent = { F: 'predný', R: 'zadný', A: '4×4' }[s.drv]; bar('b2', Math.sqrt(s.kw / s.kg / .28)); bar('b3', (s.mu - .6) / .64); bar('b4', s.off ? .9 : s.drv === 'A' ? .5 : s.big ? .15 : .3); poslZn[s.zn] = ci; const zn = znacky(); chips('znacky', [...zn.keys()].map(z => [z, z]), s.zn, z => { if (z !== AUTA.SPEC[ci].zn) zober(poslZn[z] ?? zn.get(z)[0]) }); doStredu($('znacky'), $('znacky').querySelector('[aria-pressed=true]')); karty();
  chips('cols', s.farby.map(q => [q[0], q[1], q[0]]), col, c => { paintCar(c); $('fname').textContent = s.farby.find(q => q[0] === c)[1] }); $('fname').textContent = (s.farby.find(q => q[0] === col) || ['', ''])[1]; const pl = SV.M.stopNames.map((n, i) => [i, STARTY[n] ? n + ', ' + STARTY[n][3] : n]).filter(q => !ZRUS.includes(SV.M.stopNames[q[0]])); if (started) pl.unshift([-1, 'Tu, kde stojím']); chips('places', pl, startK, k => { startK = k; if (k >= 0) goStop(k) }); [...$('places').children].forEach((b, i) => { const k = pl[i][0], t = document.createElement('span'); t.textContent = b.textContent; b.replaceChildren(t); if (k >= 0) b.style.backgroundImage = `url(obr/${['rajec', 'dolina', 'aphrodite', 'lucka', 'zilina'][k]}.webp)` }); chips('tods', [['den', 'Deň'], ['vecer', 'Podvečer'], ['noc', 'Noc']], tod, k => { setTod(k); store.set('tod', k) }); chips('views', [[0, 'Za autom'], [1, 'Z auta']], view, v => setView(v)); chips('quals', [[0, 'Nízka'], [1, 'Stredná'], [2, 'Vysoká']], qual, setQual); $('fpocasie').hidden = $('fpohyb').hidden = !ultra(); chips('pocasie', [[0, 'Normálne'], [1, 'S dažďom']], prsi, v => { prsi = v; store.set('dazd', v); setTod(tod) }); chips('pohyb', [[1, 'Zapnuté'], [0, 'Vypnuté']], poRoz, v => { poRoz = v; store.set('pohyb', v); comp.size() }); chips('prevs', [['a', 'Automat'], ['m', 'Manuál']], prevod, setPrevod); chips('snds', [[0, 'Zapnutý'], [1, 'Vypnutý']], store.get('mute', 0), v => { store.set('mute', v); snd.mute(v) }); $('go').textContent = started && startK === -1 ? 'Pokračovať' : 'Jazdiť';
}
// presné modely áut sa sťahujú na pozadí; Nízka ich nepotrebuje
let dotiah = 0; const dotiahni = () => { if (qual && !dotiah) { dotiah = 1; AUTA.dotiahni() } };
function setQual(q) { const u = ultra(), n = !qual; qual = q; NIZKA.zapni(!q); if (n !== !q) { const f = P.fuel, g = P.gear, z = P.zhas; setCar(ci, col); P.fuel = f; P.gear = g; P.zhas = z; pose(0); setTimeout(dotiahni, 1500) } store.set('q', q); tienMapa(); sun.shadow.map?.dispose(); sun.shadow.map = null; SV.dohlad(q); if (ultra()) scale = Math.max(.8, scale); resize(); if (u !== ultra()) setTod(tod); if (ultra()) { UL.lakAuta(car); comp.priprav() } }
function menu(o) { mode = o ? 'menu' : 'drive'; document.body.className = mode; snd.siren(P.sir && !o, view); if (o) { if (started) startK = -1; doHorn(false); for (const k in keys) keys[k] = false; cam.setViewOffset; sync(); $('go').focus({ preventScroll: true }) } else { if (!started || startK !== -1 || naposl !== car.s.id) snd.nastartuj(); naposl = car.s.id; started = true; snd.start(); snd.mute(store.get('mute', 0)); document.activeElement?.blur?.(); cy = P.yaw; orb = orbP = 0 } showView(); offs() }
// auto v ponuke stojí v strede voľného miesta medzi panelmi
let freeA = 1.5; function offs() { const w = innerWidth, h = innerHeight; if (mode === 'drive') { cam.clearViewOffset(); return } const q = i => $(i).getBoundingClientRect(), m = q('menu'); let x0 = 0, x1 = w, y1 = h; if (m.width > w * .95 && m.height > h * .95) { x0 = q('auto').right - 20; x1 = q('jazda').left; y1 = q('garaz').top + 30 } else if (m.width < w * .95) x1 = m.left; else y1 = m.top; freeA = Math.max(.42, (x1 - x0) / h); cam.setViewOffset(w, h, w / 2 - (x0 + x1) / 2, h / 2 - y1 / 2, w, h) }
$('go').onclick = () => menu(false); $('prev').onclick = () => dalsie(-1); $('next').onclick = () => dalsie(1);

// ---------- hra s kamošmi (mp.js) ----------
function mpInit() {
  MP.init({ P, scene, store, note, auto: () => car.s, farba: () => col,
    znaky: () => (mode === 'drive' && P.brk > .05 ? 1 : 0) | (mode === 'drive' ? blink : 0) << 1 | (flash > 0 ? 8 : 0) | (hornOn && mode === 'drive' ? 16 : 0),
    presun(c) { PREM.reset(); put(c.x - c.fx * 12, c.z - c.fz * 12, c.yaw, 0, c.y); toRoad(); update3(700); startK = -1; started = true; sync(); note('Si pri hráčovi ' + c.meno) } });
}

// ---------- slučka ----------
let mir, mcam, last = 0, acc = 0, ft = 16, fc = 0; const sr = V3(), su = V3(), one = V3(1, 1, 1), gp = [];
// Ultra uberá najprv z efektov, až potom z rozlíšenia; pridáva opatrne, po neúspechu čaká dvojnásobne dlho
let cak = 4, cakD = 8, hore = 0; function narocnost() {
  if (ft > 19.5 && UL.lv < 6) { if (hore) { cakD = Math.min(400, cakD * 2); hore = 0 } cak = cakD } else if (ft < 17.4 && UL.lv && scale >= 1) { if (--cak > 0) return 1; hore = 1; cak = cakD } else { hore = 0; return 0 }
  UL.uroven(UL.lv + (ft > 19.5 ? 1 : -1)); return 1;
}
// Keď prehliadač stratí a obnoví grafiku, všetko, čo sa nahralo alebo nakreslilo len raz, treba pripraviť znova
function obnova() { if (mode === 'load') { setTimeout(obnova, 500); return } UL.obnov(); NIZKA.obnov(); sun.shadow.map?.dispose(); sun.shadow.map = null; comp.size(); setTod(tod); ft = 16; fc = 0 }
// Poloha predných a zadných lámp druhu auta [dopredu, výška, od osi], odmeraná z jeho modelu; kým sa model nenačíta, platí odhad z rozmerov
const LMP = new Map(), gv = V3();
function lampy(o) {
  let r = LMP.get(o.id); if (r) return r; const s = o.spec, w = o.W * .37, M = [1, 0, 2, 3].map(l => AUTA.BM[o.id + l]).find(m => m); r = s.big === 'truck' ? [[o.L / 2, .79, .92], [-o.L / 2, 1.22, o.W / 2 - .14]] : [[o.L / 2, s.hl ? s.hl[0] : .7, w], [-o.L / 2, s.tail ? s.tail - .06 : .95, w]]; if (!M) return r;
  [['svetlo', 'drl'], ['cervene', 'brzda']].forEach((mt, j) => { const e = j ? -1 : 1, k = M.mier; let S = 0, x = 0, y = 0, z = 0; for (const c of M.casti) if (mt.includes(c.mt) && c.k !== 'koleso' && c.k !== 'strmen') for (let i = 0; i < c.I.length; i += 3) { const [a, b, d] = [0, 1, 2].map(n => { const v = c.I[i + n] * 3; return [c.q[v] * k * e, c.q[v + 1] * k, Math.abs(c.q[v + 2] * k)] }), Y = (a[1] + b[1] + d[1]) / 3, Z = (a[2] + b[2] + d[2]) / 3;
    if (a[0] < o.L * .3 || Z < o.W * .2 || Y < .5 || Y > 1.6) continue;      // hmlovky a tretie brzdové svetlo sa nerátajú
    const u = b.map((q, n) => q - a[n]), v = d.map((q, n) => q - a[n]), A = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); S += A; x = Math.max(x, a[0]); y += A * Y; z += A * Z } if (S > 1e-4) r[j] = [x * e, y / S, z / S] });
  LMP.set(o.id, r); return r;
}
function tick(now) {
  requestAnimationFrame(tick); const raw = now - last; last = now; const dt = cl(raw / 1000, .001, .05); if (raw < 200) ft += (raw - ft) * .04;
  if (fc > 149 && ultra() && document.hasFocus() && narocnost()) fc = 0;
  if (++fc > 150 && document.hasFocus()) { fc = 0; const s = ft > 27 ? Math.max(ultra() ? .8 : .55, scale - .12) : ft < 17.5 && scale < 1 ? Math.min(1, scale + .06) : scale; if (s !== scale) { scale = s; comp.size() } }
  if (mode === 'drive' && !mapOn) { input(); const nr = SV.near(P.x, P.z); if (nr.w && nr.d < .4) P.lf = (P.lf || .15) + (SV.LIFT[nr.w.b] - .005 - (P.lf || .15)) * Math.min(1, dt * 3); P.road = nr.d < .4 || SV.nearP(P.x, P.z).d < 0; const n = Math.max(1, Math.ceil(dt * 120)); for (let i = 0; i < n; i++) step(dt / n, inp); collide() } else { P.vx *= 1 - dt * 4; if (mode !== 'drive') { P.vx = P.vy = P.r = 0; P.ax = P.ay = 0; P.thr = 0 } }
  pose(dt); fx.tick(mapOn ? 0 : dt); sigT = Math.max(0, sigT - dt); camera(dt); AUTA.kamera(cam); lampyLak(); MP.update(dt, now); MP.mena(cam, mode === 'drive' && !mapOn); PREM.update(mapOn ? 0 : dt, P, mode === 'drive' ? P.yaw : P.yaw + menuA + .6 + Math.PI, sigT, true); P.H = car.s.H; LUDIA.update(mapOn ? 0 : dt, P, cam, TOD[tod].night, qual); const vl = VLAK.update(mapOn ? 0 : dt, P, PREM.cars); update3(mode === 'drive' ? 4 : 9, dt); if (qual || tick.g++ % 3 === 0) SV.grassAt(P.x + P.fx * 14, P.z + P.fz * 14);
  // svetlá
  flash = Math.max(0, flash - dt); const fl = flash > 0 && (flash * 1000 | 0) % 210 < 125, n1 = TOD[tod].night; if (lights || fl) { let g = 16; for (const c of vsetky()) { if (!c.on) continue; const dx = c.x - P.x, dz = c.z - P.z, f = dx * P.fx + dz * P.fz; if (f > 0 && f < 24 && Math.abs(dx * P.fz - dz * P.fx) < 2.2) g = Math.min(g, Math.max(0, f - c.L / 2 - P.L / 2)) } nearK += (Math.max(.05, Math.min(1, (g / 15) ** 1.5)) - nearK) * Math.min(1, dt * 5) } car.sp.intensity = (fl ? 9 : lights ? (n1 ? 4.5 : 1) : 0) * nearK; AUTA.m.head.emissiveIntensity = fl ? 14 : lights ? 6 : 3; AUTA.m.brake.emissiveIntensity = mode === 'drive' && P.brk > .05 ? 4 : lights ? 1.5 : .8; const bo = now % 760 < 400; if (mode === 'drive') blinkTick(bo); for (const o of car.bl) o.visible = blink === 1 && bo; for (const o of car.br) o.visible = blink === 2 && bo;
  // slnko s tieňom okolo auta, bez chvenia hrán
  const d = sun.d, q = TS, tx = 2 * q / sun.shadow.mapSize.x; sr.set(d.z, 0, -d.x).normalize(); su.crossVectors(d, sr); const f = V3(P.x + Math.sin(cy) * (mode === 'drive' ? 34 : 0), P.y, P.z + Math.cos(cy) * (mode === 'drive' ? 34 : 0)), a = Math.round(f.dot(sr) / tx) * tx, b = Math.round(f.dot(su) / tx) * tx, c = f.dot(d); sun.target.position.set(0, 0, 0).addScaledVector(sr, a).addScaledVector(su, b).addScaledVector(d, c); sun.position.copy(sun.target.position).addScaledVector(d, 180); sun.target.updateMatrixWorld();
  // žiara svetiel premávky
  const gpos = glows.geometry.attributes.position, gcol = glows.geometry.attributes.color; let k = 0; const mk = lije() ? UL.dazd.svetla(P) : null; if (mk && n1) for (const h of [-1, 1]) mk(P.x - P.fx * P.L * .5 - P.fz * h * P.W * .37, P.y + car.s.tail, P.z - P.fz * P.L * .5 + P.fx * h * P.W * .37, P.brk > .05 ? 1 : .4, .015, .015); const hm = ultra() ? UL.U.uHz.value.y + UL.U.uHz.value.w : scene.fog.near;      /* hmla by rozsvietila aj čierne rohy obrázka, preto žiara slabne so vzdialenosťou sama */ const put4 = (x, y, z, r, g, b2) => { mk?.(x, y, z, r, g, b2); if (k < gpos.count) { x -= cam.position.x; y -= cam.position.y; z -= cam.position.z; const f = Math.exp(-Math.hypot(x, y, z) * hm); gpos.setXYZ(k, x, y, z); gcol.setXYZ(k++, r * f, g * f, b2 * f) } };
  // bod na aute podľa jeho náklonu, posunutý kúsok ku kamere, aby ho kapota nezakryla a na obraze ostal presne na lampe
  const naAute = (o, q, h, ...c) => { const v = gv.set(h * q[2], q[1], q[0]).applyQuaternion(o.g.quaternion).add(o.g.position), t = .4 / (v.distanceTo(cam.position) || 1); v.lerp(cam.position, Math.min(.5, t)); put4(v.x, v.y, v.z, ...c) };
  let nr = null; for (const o of vsetky()) { if (!o.on) continue; const dx = cam.position.x - o.x, dz = cam.position.z - o.z, dd = Math.hypot(dx, dz) || 1; o.g.visible = !vnutri(o, dx, dz); const cs = (dx * o.fx + dz * o.fz) / dd, pd = Math.hypot(o.x - P.x, o.z - P.z); if (!nr || pd < nr.d) nr = { d: pd, v: o.v, c: cs > 0 ? -5 : 5 }; if (o.blk && bo && dd < 160) { const e = cs > 0 ? 1 : -1, q2 = lampy(o)[e > 0 ? 0 : 1], i = (n1 ? .8 : .5) * Math.max(.25, Math.abs(cs)); for (const q of [1, 2]) if (o.blk & q) naAute(o, q2, q === 1 ? 1 : -1, i * 1.5, i * .55, .01) } const F = o.flash > 0 && (o.flash * 1000 | 0) % 240 < 140; if (dd < 9 || !n1 && !F && (dd < 15 || dd > 420 || cs < .1 && !o.brOn)) continue; const e = cs > .1 ? 1 : cs < -.1 ? -1 : 0; if (!e) continue; const q = lampy(o)[e > 0 ? 0 : 1], i = Math.abs(cs) ** 3 * (F ? 2.6 : n1 ? 1.2 : 2.1 * Math.min(1, (dd - 15) / 45));      /* cez deň svieti predpísané denné svetlo, inak by z diaľky zaniklo */ for (const h of [-1, 1]) e > 0 ? naAute(o, q, h, i, i * .92, i * .74) : naAute(o, q, h, n1 ? o.brOn ? 1.2 : .45 : i * .45, .02, .02) }
  VLAK.glow(put4, n1); if (vl && (!nr || vl.d < nr.d + 12)) nr = vl;
  if (blink && bo && view !== 1) { const h = (blink === 1 ? -1 : 1) * P.W * .37, cs = (cam.position.x - P.x) * P.fx + (cam.position.z - P.z) * P.fz > 0 ? 1 : -1, s = cs * (P.L / 2 + .02), i = n1 ? .8 : .5; put4(P.x + P.fx * s - P.fz * h, P.y + (cs > 0 ? car.s.hl[0] : car.s.tail - .06), P.z + P.fz * s + P.fx * h, i * 1.5, i * .55, .01) }
  // skryté majáky: strany sa striedajú dvojitým zábleskom
  if (car.s.maj) { const f = now % 520, a = f < 260, z = f % 260, on = P.sir && (z < 70 || z > 110 && z < 180); AUTA.m.majA.emissiveIntensity = on && a ? 14 : 0; AUTA.m.majB.emissiveIntensity = on && !a ? 14 : 0; if (on && view !== 1) { const cs = (cam.position.x - P.x) * P.fx + (cam.position.z - P.z) * P.fz, i = n1 ? 1.5 : 1.15, b = (s, h, y, k = 1) => { for (const q of [-h, h]) put4(P.x + P.fx * s - P.fz * q, P.y + y, P.z + P.fz * s + P.fx * q, .05 * i * k, .16 * i * k, 1.5 * i * k) }; if (cs > 0) { b(P.L / 2 + .05, a ? .19 : .33, .61, .8); b(.66, a ? .29 : .17, 1.33) } else b(-1.5, a ? .34 : .22, 1.27) } }
  glows.position.copy(cam.position); glows.geometry.setDrawRange(0, k); gpos.needsUpdate = gcol.needsUpdate = true; snd.tick(nr);
  // spätné zrkadlo
  if (view === 1 && mode === 'drive' && qual && tick.g2++ % 2 === 0) { if (!mir) { mir = new T.WebGLRenderTarget(512, 128, { type: T.HalfFloatType, samples: 4 }); mcam = new T.PerspectiveCamera(11, 4, .5, 2500) } const L = car.s.L * .5 + .2; mcam.position.set(P.x - P.fx * L, P.y + car.s.H * .85, P.z - P.fz * L); mcam.lookAt(P.x - P.fx * 60, P.y + car.s.H * .6 - Math.sin(P.pt) * 60, P.z - P.fz * 60); const mm2 = car.mi.material; if (mm2.map !== mir.texture) { mm2.map = mir.texture; mm2.color.set('#dfe6ea'); mm2.needsUpdate = true } R.shadowMap.autoUpdate = false; car.root.visible = false; const vo = SV.VODA.on.value, oz = UL.U.uObP.value; SV.VODA.on.value = 0; const zo = oz.z; oz.z = 0; R.setRenderTarget(mir); R.render(scene, mcam); SV.VODA.on.value = vo; oz.z = zo; car.root.visible = true; R.shadowMap.autoUpdate = true }
  skyM.uniforms.t.value = now / 1000; if (ultra()) UL.sonda(P, car); if (mode === 'drive') hud(dt); const sb = cl((ryc() - 22) / 45); comp.render(mode === 'drive' && !view ? sb : 0, dt);
}
tick.g = 0; tick.g2 = 0;

// ---------- štart ----------
const say = (t, p) => { $('ltxt').textContent = t; if (p !== undefined) $('lbar').style.width = p * 100 + '%' };
async function boot(st) {
  try {
    const r = await fetch('mapa.json'); if (!r.ok) throw new Error('mapa ' + r.status); const rd = r.body.getReader(), ch = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); n += value.length; say(`Sťahujem mapu: ${(n / 1048576).toFixed(1).replace('.', ',')} MB`, Math.min(.6, n / 2234835 * .6)) }
    const data = JSON.parse(await new Blob(ch).text()); try { await Promise.all([document.fonts.load('800 20px Overpass', 'Žilina'), document.fonts.load('700 20px Overpass', 'Žilina')]) } catch { }
    R = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); cv.addEventListener('webglcontextrestored', obnova); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.info.autoReset = true; scene = new T.Scene(); cam = new T.PerspectiveCamera(56, 1, .3, 9500);
    sun = new T.DirectionalLight('#fff', 3); sun.castShadow = true; const sc = sun.shadow.camera; sc.left = sc.bottom = -TS; sc.right = sc.top = TS; sc.near = TN; sc.far = TF; tienMapa(); sun.shadow.normalBias = .05; scene.add(sun, sun.target);
    const sg = new T.SphereGeometry(1, 32, 24); sky = new T.Mesh(sg, skyMat(false)); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky); skyEnv = new T.Mesh(sg, skyMat(true)); skyEnv.frustumCulled = false; skyM = sky.material; skyE = skyEnv.material; pmrem = new T.PMREMGenerator(R); makeComp();
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(new Float32Array(720), 3)); gg.setAttribute('color', new T.BufferAttribute(new Float32Array(720), 3)); glows = new T.Points(gg, new T.PointsMaterial({ size: 1.15, vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, map: SV.tex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.18, '#aaa'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64) }) })); glows.frustumCulled = false; scene.add(glows);
    await SV.load(scene, data, t => say(t, .68)); UL.init(R, scene, sun); if (touch) UL.uroven(5); SV.ultra(ultra()); UL.zapni(ultra()); Object.assign(SV.mats.pool, { blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }); say('Staviam križovatky', .74); await new Promise(q => setTimeout(q, 20)); VLAK.init(scene); ZN.init(scene, !qual); NIZKA.init(R, scene, cam); NIZKA.zapni(!qual); SV.dohlad(qual); AUTA.init(); say('Leštím autá', .76); await AUTA.nacitaj(cl(ci, 0, AUTA.SPEC.length - 1), k => say('Leštím autá', .76 + .1 * k), !qual); PREM.init(qual ? 42 : 20, scene); say('Budím ľudí', .87); await new Promise(q => setTimeout(q, 20)); LUDIA.init(scene); ci = cl(ci, 0, AUTA.SPEC.length - 1); setCar(ci, col); P.fuel = car.s.tank * .6;
    say('Staviam dediny', .9); await new Promise(q => setTimeout(q, 20)); resize(); addEventListener('resize', () => { resize(); offs(); if (mode === 'menu') for (const k of ['znacky', 'karty']) doStredu($(k), $(k).querySelector('[aria-pressed=true]')) }); setTod(st.tod || store.get('tod', 'den')); goStop(0);
    if (st.x) { setCar(vyber(st.ci), st.col); passed = st.passed | 0; P.fuel = st.fuel; put(st.x, st.z, st.yaw, 0, st.y) } window.claude?.hot?.snapshot(() => ({ x: P.x, y: P.y, z: P.z, yaw: P.yaw, fuel: P.fuel, ci: car.s.id, col, tod, passed })); const t0 = performance.now(); while (update3(40) && performance.now() - t0 < 2500) { say('Staviam dediny', .9 + .1 * (performance.now() - t0) / 2500); await new Promise(q => setTimeout(q, 0)) }
    say('Pripravujem obraz', 1); await new Promise(q => setTimeout(q, 20)); comp.priprav();
    mode = 'menu'; document.body.className = 'menu'; sync(); offs(); last = performance.now(); requestAnimationFrame(tick); setTimeout(dotiahni, 6000); mpInit(); window.HRA = { tick, P, step, pose, put, goStop, setTod, setCar, setView, menu, inp, get car() { return car }, get R() { return R }, get ft() { return ft }, get scale() { return scale }, get qual() { return qual }, setQual, get comp() { return comp }, TOD, cam };
  } catch (e) { console.error(e); say(/WebGL/i.test(String(e)) ? 'Tento prehliadač nevie spustiť 3D grafiku. Skús Chrome alebo Edge s grafickou akceleráciou.' : 'Hru sa nepodarilo načítať. Obnov stránku a skús to znova.', 0) }
}
window.claude?.hot?.ready ? window.claude.hot.ready(d => boot(d || {})) : boot(window.claude?.hot?.data ?? {});
}
