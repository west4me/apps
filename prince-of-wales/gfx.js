// Light, fog, sky and every surface material.
import * as THREE from './three.module.min.js';
export const U = {
  uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() },
  uFogC: { value: new THREE.Color() }, uFogS: { value: new THREE.Color() }, uZen: { value: new THREE.Color() }, uFogD: { value: 6e-5 }, uFogH: { value: 420 }, uEyeY: { value: 0 },
  uOrg: { value: new THREE.Vector2() }, uSat: { value: null }, uNoise: { value: null }, uWave: { value: null }, uCloud: { value: .5 }, uNearR: { value: 70 }, uFarR: { value: 800 }, uWet: { value: 0 }, uWind: { value: 1 },
  uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uReflY: { value: -999 }, uBoat: { value: new THREE.Vector4() }, uHull: { value: 0 }, uCab: { value: new THREE.Vector4(1e6, 1e6, 1, 0) }, uRoof: { value: new THREE.Vector3(3.2, -2.75, 3.4) }, uFlat: { value: new THREE.Vector3(0, 0, 0) },
  uFall: { value: 0 }, uSnow: { value: 1500 }, uTide: { value: 0 }, uBlow: { value: 0 }, uGust: { value: 1.2 }, uFresh: { value: 0 }, uIce: { value: 0 }, uPack: { value: 0 }   // new leaves, lake ice and snow at the cabin, each 0 to 1; fall colour 0 to 1, snow line and sea level in metres, wind
};
const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogW;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\nvFogW=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;\n#endif';
export const FOG = `uniform vec3 uSun,uFogC,uFogS,uZen;uniform float uFogD,uFogH,uEyeY;
float fogAmt(vec3 v){float d=length(v),k=v.y/uFogH;float f=abs(k)<1e-3?1.:(1.-exp(-k))/k;return 1.-exp(-uFogD*d*exp(-max(uEyeY,0.)/uFogH)*f-d*uFogD*.12);}
vec3 fogCol(vec3 dir){float s=max(dot(dir,uSun),0.);return mix(uFogC,uFogS,.25*s*s+.6*pow(s,12.));}
`;
C.fog_pars_fragment = '#ifdef USE_FOG\nvarying vec3 vFogW;\n' + FOG + '\n#endif';
C.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb=mix(gl_FragColor.rgb,fogCol(normalize(vFogW)),fogAmt(vFogW));\n#endif';
// Give a built-in material our shared values, plus optional edits to its shader
export function patch(mat, fn, key) {
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U); if (fn) fn(s); }; mat.customProgramCacheKey = () => key || 'plain'; return mat;
}
const rep = (s, a, b) => { if (!s.includes(a)) throw new Error('shader hook missing: ' + a); return s.replace(a, b); };
export const SKY = `uniform float uCloud,uTime;uniform sampler2D uNoise;uniform vec3 uSunCol;
float cloudAt(vec2 p){vec2 w=vec2(uTime*.0006,uTime*.0002);float a=texture2D(uNoise,p*.09+w).r*.55+texture2D(uNoise,p*.23+w*1.7+.3).g*.3+texture2D(uNoise,p*.71+w*2.2).r*.15;float e=.72-uCloud*.5;return smoothstep(e,e+.24,a);}
vec3 skyBase(vec3 d){float y=max(d.y,0.);vec3 c=mix(uFogC,uZen,1.-exp(-y*3.6));float s=max(dot(d,uSun),0.);return c+uFogS*(.22*pow(s,6.)+.5*pow(s,48.));}
vec3 skyCol(vec3 d,bool disk){vec3 c=skyBase(d);float s=max(dot(d,uSun),0.);if(disk)c+=uSunCol*smoothstep(.99985,.99996,s)*30.*(1.-uCloud*.7);
if(d.y>.005){vec2 p=d.xz/(d.y+.09);float a=cloudAt(p);if(a>0.){float b=cloudAt(p+uSun.xz*.22);vec3 lit=uFogC*.75+uSunCol*(.36*(1.-b*.75))+uFogS*.7*pow(s,8.)*(1.-a*.6);c=mix(c,lit,a*smoothstep(.005,.16,d.y)*(.72+.28*uCloud));}}return c;}
`;
export function sky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader: FOG + SKY + 'varying vec3 vD;void main(){vec3 d=normalize(vD);gl_FragColor=vec4(skyCol(d,true),1.);if(d.y<.0)gl_FragColor.rgb=fogCol(d);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
  }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}
// ---- small generated textures
export function makeNoise() {
  const n = 256, d = new Uint8Array(n * n * 4); let s = 9; const rnd = () => (s = Math.imul(s, 1664525) + 1013904223 | 0, (s >>> 0) / 4294967296);
  for (let c = 0; c < 4; c++) {
    const f = new Float32Array(n * n); let amp = 1;
    for (let p = c === 3 ? 32 : 8; p <= 128; p *= 2, amp *= .52) { const g = Float32Array.from({ length: p * p }, rnd); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * p, v = y / n * p, i = u | 0, j = v | 0; let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const G = (q, w) => g[(w % p) * p + q % p]; f[y * n + x] += amp * ((G(i, j) * (1 - a) + G(i + 1, j) * a) * (1 - b) + (G(i, j + 1) * (1 - a) + G(i + 1, j + 1) * a) * b); } }
    let lo = 1e9, hi = -1e9; for (const v of f) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < f.length; i++) d[i * 4 + c] = (f[i] - lo) / (hi - lo) * 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export function makeWaves() {
  const n = 256, X = new Float32Array(n * n), Y = new Float32Array(n * n), d = new Uint8Array(n * n * 4); let s = 4; const rnd = () => (s = Math.imul(s, 1664525) + 1013904223 | 0, (s >>> 0) / 4294967296);
  for (let w = 0; w < 46; w++) { const a = rnd() * 6.283, f = 2 + rnd() ** 1.6 * 26, kx = Math.round(Math.cos(a) * f), ky = Math.round(Math.sin(a) * f), l = Math.hypot(kx, ky) || 1, A = 1 / Math.pow(l, .35), ph = rnd() * 6.283; for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const c = Math.cos((kx * x + ky * y) / n * 6.28318 + ph) * A; X[i] += c * kx / l; Y[i] += c * ky / l; } }
  let m = 0; for (let i = 0; i < X.length; i++) m = Math.max(m, Math.abs(X[i]), Math.abs(Y[i])); for (let i = 0; i < X.length; i++) { d[i * 4] = 127.5 + X[i] / m * 127; d[i * 4 + 1] = 127.5 + Y[i] / m * 127; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Could not load ' + u)); i.src = u; });
async function stack(u, srgb, an) {
  const i = await img(u), n = i.width, l = i.height / n, c = document.createElement('canvas'); c.width = n; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0);
  const t = new THREE.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, n, i.height).data.buffer), n, n, l); t.format = THREE.RGBAFormat; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = an; t.needsUpdate = true; return t;
}
export async function tex(u, srgb = true, an = 4) { const t = await new THREE.TextureLoader().loadAsync(u); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; return t; }
export async function loadGround(v, an) {
  [U.uGC, U.uGN] = (await Promise.all([stack('tex/ground_c.webp' + v, true, an), stack('tex/ground_n.webp' + v, false, an)])).map(value => ({ value }));
  U.uSat.value = await tex('data/sat.webp' + v); U.uSat.value.wrapS = U.uSat.value.wrapT = THREE.ClampToEdgeWrapping; U.uNoise.value = makeNoise(); U.uWave.value = makeWaves();
}
const GP = `precision highp sampler2DArray;uniform sampler2DArray uGC,uGN;uniform sampler2D uSat,uNoise;uniform vec2 uOrg;uniform float uWet,uTime,uFall,uSnow,uTide,uFresh;
vec3 G(vec2 p,float l){return texture(uGC,vec3(p,l)).rgb;}vec3 GN(vec2 p,float l){return texture(uGN,vec3(p,l)).rgb*2.-1.;}
vec4 satAt(vec2 w){vec2 q=(w+uOrg-vec2(-69632.,-98304.))/vec2(139264.,196608.);return texture2D(uSat,vec2(q.x,1.-q.y));}
`;
export function groundMat() {
  return patch(new THREE.MeshLambertMaterial({ color: 0xffffff }), s => {
    s.vertexShader = rep(s.vertexShader, '#include <common>', '#include <common>\nattribute vec4 aC;varying vec4 vC;varying vec3 vP,vWN;');
    s.vertexShader = rep(s.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvC=aC;vWN=normal;vP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = rep(s.fragmentShader, '#include <common>', '#include <common>\nvarying vec4 vC;varying vec3 vP,vWN;vec3 gN;float gPool;\n' + GP);
    s.fragmentShader = rep(s.fragmentShader, '#include <map_fragment>', `
      vec2 w=vP.xz;float dist=length(vP-cameraPosition),near=1.-smoothstep(60.,420.,dist);vec3 N0=normalize(vWN);
      vec4 n1=texture2D(uNoise,w/64.),n2=texture2D(uNoise,w/512.),n3=texture2D(uNoise,w/8.);float forest=smoothstep(.12,.45,vC.r+(n1.r-.5)*.2),steep=1.-smoothstep(.62,.83,N0.y+(n1.g-.5)*.22);
      vec2 u1=w/2.,u2=w.yx/5.33+.37;vec3 moss=mix(G(u1,0.),G(u2,0.),.45),duff=mix(G(u1,1.),G(u2,1.),.45);
      moss=mix(vec3(dot(moss,vec3(.33))),moss,.62)*vec3(.52,.56,.42);duff=mix(vec3(dot(duff,vec3(.33))),duff,.7)*vec3(.60,.62,.55);
      vec3 fl=mix(duff,moss,smoothstep(.32,.62,n1.b+.25*n3.r-.1));
      vec3 bogc=mix(vec3(.145,.12,.05),vec3(.08,.098,.036),smoothstep(.3,.7,n1.r))*(.6+n3.g*.7)+moss*.22;bogc=mix(bogc,vec3(.15,.05,.035)*(.6+n3.r*.7),smoothstep(.58,.72,n1.a)*.55);bogc=mix(bogc,vec3(.30,.235,.07)*(.6+n3.b*.6),smoothstep(.6,.8,n2.g)*.5);float pool=smoothstep(.735,.75,n1.b*.8+n3.r*.2)*vC.g*(1.-forest)*smoothstep(.985,.995,N0.y)*(1.-smoothstep(200.,500.,dist));bogc=mix(bogc,vec3(.05,.035,.018),smoothstep(.69,.735,n1.b*.8+n3.r*.2)*.7);
      vec3 open_=mix(vec3(.042,.062,.022),vec3(.066,.078,.032),n1.g)*(.35+1.1*n3.r)+moss*.16;
      float fa=smoothstep(.1,.5,uFall);bogc=mix(bogc,mix(vec3(.24,.135,.035),vec3(.19,.065,.028),smoothstep(.45,.65,n1.g))*(.5+n3.r),fa*.72);bogc=mix(bogc,vec3(.075,.12,.026)*(.5+n3.g),uFresh*(1.-fa)*.4);open_=mix(open_,vec3(.06,.105,.022)*(.4+n3.g),uFresh*(1.-fa)*.45);open_=mix(open_,vec3(.115,.078,.034)*(.4+1.1*n3.g),fa*.6);
      bogc*=.72+.5*smoothstep(.35,.65,n3.g);vec3 col=mix(mix(open_,bogc,vC.g),fl,forest);
      vec3 rk=mix(G(w/4.,2.),G(vec2(w.x+w.y,vP.y)/6.,2.),steep*.8)*vec3(.36,.36,.35);
      vec3 heath=mix(mix(vec3(.10,.095,.04),vec3(.17,.075,.026),fa),rk,smoothstep(.45,.7,n1.r));col=mix(col,heath,smoothstep(.2,.55,vC.a));
      col=mix(col,mix(rk,moss,.35*n1.g),steep*(1.-forest*.55));
      float sh=smoothstep(.35,.65,vC.b+(n3.g-.5)*.25);vec3 peb=mix(G(w/.64,4.),G(w/4.,3.),smoothstep(.45,.75,n1.g)*.7)*vec3(.5,.49,.47);peb=mix(vec3(dot(peb,vec3(.33))),peb,.55);
      float ty=vP.y+(n3.r-.5)*.5,salt=step(vP.y,.9)*step(-60.,vP.y);vec3 zone=mix(peb,peb*.42,smoothstep(1.3,.5,ty));                                  // the shore in bands: dark lichen,
      zone=mix(zone,mix(peb*.6,vec3(.25,.24,.21),smoothstep(.45,.6,n3.b)*.8),smoothstep(.25,-.15,ty));zone=mix(zone,mix(peb*.5,vec3(.085,.066,.018),smoothstep(.34,.5,n1.r*.5+n3.g*.5)),smoothstep(-.75,-1.15,ty)); // barnacles, rockweed,
      zone=mix(zone,mix(vec3(.03,.045,.014),vec3(.055,.03,.018),n3.r)*(.5+n3.g),smoothstep(-2.1,-2.6,ty));zone*=1.-.35*smoothstep(uTide+.5,uTide+.05,vP.y);col=mix(col,mix(peb,zone,salt),max(sh,salt*smoothstep(.1,-.3,vP.y)*smoothstep(.02,.12,vC.b)));          // and kelp
      float bush=texture2D(uNoise,w/19.).g*.5+texture2D(uNoise,w.yx/33.+.2).r*.5;col*=mix(1.,mix(.42,1.12,smoothstep(.38,.6,bush)),(1.-forest)*(1.-steep)*(1.-sh)*(1.-.6*smoothstep(.2,.55,vC.a))*(1.-smoothstep(500.,1200.,dist)));vec4 st=satAt(w);vec3 sc=mix(vec3(dot(st.rgb,vec3(.3,.6,.1))),st.rgb,.8)*vec3(.56,.52,.46);float lum=dot(sc,vec3(.3,.6,.1));
      float cano=smoothstep(.25,.6,vC.r)*smoothstep(500.,1100.,dist);float tuft=texture2D(uNoise,w/128.).a*.45+texture2D(uNoise,w.yx/210.+.3).a*.55;
      sc*=mix(vec3(1.),vec3(1.32,.95,.62),fa*(1.-smoothstep(.15,.4,vC.r))*max(vC.g,.35)*step(.9,vP.y));sc=mix(sc,sc*vec3(.8,.92,.85)*(.05+1.95*smoothstep(.25,.75,tuft)),cano*(1.-smoothstep(3000.,9000.,dist)));
      col=mix(mix(col,sc*(dot(col,vec3(.3,.6,.1))/max(lum,.01)),.4*(1.-forest)*(1.-steep))*mix(1.,clamp(lum/.07,.7,1.4),.35),sc,smoothstep(220.,1300.,dist)*.92);
      col*=1.-uWet*.35*(1.-smoothstep(200.,900.,dist));float sno=smoothstep(uSnow-50.,uSnow+70.,vP.y+(n2.r-.5)*150.+(n1.g-.5)*40.)*(1.-.6*steep)*mix(1.,.55+.35*smoothstep(uSnow+60.,uSnow+260.,vP.y),forest);sno*=1.-step(vP.y,uTide+.25)*step(-60.,vP.y)*step(vP.y,3.);col=mix(col,vec3(.62,.66,.72)*(.88+.2*n3.g),sno*.94);gPool=pool*(1.-sno);col=mix(col,vec3(.012,.009,.005),pool);diffuseColor.rgb=col;
      vec3 t=mix(mix(GN(u1,1.),GN(u1,0.),smoothstep(.32,.62,n1.b)),GN(w/.64,4.),sh);t=mix(t,GN(w/4.,2.),steep);
      vec2 cb=vec2(texture2D(uNoise,(w+vec2(5.,0.))/128.).a-texture2D(uNoise,w/128.).a,texture2D(uNoise,(w+vec2(0.,5.))/128.).a-texture2D(uNoise,w/128.).a)*cano*1.6;
      gN=normalize(mix(N0+vec3(t.x,0.,-t.y)*near*.9*(1.-.82*sno)-vec3(cb.x,0.,cb.y),vec3(0.,1.,0.),pool));`);
    s.fragmentShader = rep(s.fragmentShader, '#include <opaque_fragment>', `vec3 vd=normalize(vP-cameraPosition);outgoingLight+=gPool*mix(uFogC,uZen,.45)*(.03+.97*pow(1.-max(-vd.y,0.),5.));\n#include <opaque_fragment>`);
    s.fragmentShader = rep(s.fragmentShader, '#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);');
  }, 'ground');
}
export function stripMat() {
  return patch(new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, side: THREE.DoubleSide }), s => {
    s.vertexShader = rep(s.vertexShader, '#include <common>', '#include <common>\nattribute vec4 aA;varying vec4 vA;varying vec3 vP;');
    s.vertexShader = rep(s.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvA=aA;vP=(modelMatrix*vec4(position,1.)).xyz;float cd=distance(vP,cameraPosition);transformed.y+=max(0.,cd-60.)*.0035;');
    s.fragmentShader = rep(s.fragmentShader, '#include <common>', '#include <common>\nvarying vec4 vA;varying vec3 vP;vec3 gN;float pud;\n' + GP);
    s.fragmentShader = rep(s.fragmentShader, '#include <map_fragment>', `
      vec2 w=vP.xz;float dist=length(vP-cameraPosition),near=1.-smoothstep(25.,160.,dist),lat=vA.x,al=vA.y,k=floor(vA.z+.5);vec4 n1=texture2D(uNoise,w/32.),n3=texture2D(uNoise,w/5.33);
      vec3 col;gN=vec3(0.,1.,0.);float a=vA.w;pud=0.;vec3 grav=mix(mix(G(w/.4,4.),G(w.yx/.64+.3,4.),.45),G(w/2.,3.),.4);grav=mix(vec3(dot(grav,vec3(.33))),grav,.6);
      if(k<.5){col=vec3(.075,.077,.08)*(.72+.35*n3.r+.35*n1.r);col*=.82+.36*G(w/.5,3.).r;float wt=exp(-pow((abs(abs(lat)-1.7)-.8)/.38,2.));col*=1.-.16*wt;
        float cr=smoothstep(.505,.5,abs(texture2D(uNoise,w/21.33).b-.5)+.4925);col*=1.-.4*cr*near;float fw=fwidth(lat)*.7+.001;
        float y=smoothstep(.055+fw,.055,abs(abs(lat)-.12)),e=smoothstep(.055+fw,.055,abs(abs(lat)-3.05));col=mix(col,vec3(.42,.27,.035),y*.8*smoothstep(.12,.4,n3.g));col=mix(col,vec3(.42),e*.75*smoothstep(.15,.42,n3.r));
        float sh=smoothstep(3.3,3.55,abs(lat)+n3.b*.15);col=mix(col,grav*.42,sh);a=smoothstep(4.3,3.7,abs(lat)+(n3.r-.5)*.8);
      }else if(k<1.5){col=grav*vec3(.56,.52,.46);float wt=exp(-pow((abs(lat)-.95)/.42,2.));col=mix(col,vec3(.215,.19,.155)*(.7+.5*n3.r),wt*.65);col*=.75+.5*n1.g;a=smoothstep(3.45,2.5,abs(lat)+(n3.r-.5)*1.1);pud=smoothstep(.74,.8,n1.b+wt*.05);
        gN=normalize(vec3(0.,1.,0.)+(GN(w/.4,4.)*vec3(1.,0.,0.)+vec3(0.,0.,-1.)*GN(w/.4,4.).y)*.45*near);
      }else if(k<2.5){col=mix(grav*vec3(.5,.46,.4),G(w/2.,1.)*.5,.4);float rut=exp(-pow((abs(lat)-.85)/.34,2.));vec3 gr=mix(G(w/2.,0.)*vec3(.36,.43,.28),vec3(.12,.12,.045)*(.5+n3.g),.5);col=mix(gr,col,clamp(rut*1.15+smoothstep(.55,.75,n1.r)*.5,0.,1.));a=smoothstep(2.6,1.7,abs(lat)+(n3.r-.5)*1.3);pud=smoothstep(.72,.78,n1.b+rut*.1)*rut;
      }else if(k<3.5){col=mix(G(w/2.,1.)*vec3(.62,.54,.46),grav*.4,.3*n1.r)*(.7+.5*n3.r);a*=smoothstep(.9,.45,abs(lat)+(n3.r-.5)*.5);
      }else{float pl=al/.15,id=floor(pl),f=fract(pl);col=G(vec2(lat*.35+id*.37,al*.9),5.)*vec3(.62,.58,.52)*(.75+.5*fract(sin(id*12.9)*43758.5));col*=mix(1.,smoothstep(0.,.1,f)*smoothstep(1.,.9,f),near)*.92;a=vA.w*step(abs(lat),.53);}
      pud*=near*(.35+uWet);col=mix(col,vec3(.03,.028,.024),pud);col*=1.-uWet*.38;a*=1.-smoothstep(1300.,1700.,dist);float sno=smoothstep(uSnow-50.,uSnow+70.,vP.y+(n1.g-.5)*40.)*(k>4.5?0.:1.);if(k<2.5){float rt=exp(-pow((abs(lat)-.92)/.34,2.));sno*=1.-(k<.5?.8:.55)*rt*(.6+.6*n3.r);}pud*=1.-sno;col=mix(col,vec3(.6,.64,.7)*(.84+.24*n3.g),sno*.93);if(a<.01)discard;diffuseColor=vec4(col,a);`);
    s.fragmentShader = rep(s.fragmentShader, '#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);');
    s.fragmentShader = rep(s.fragmentShader, '#include <opaque_fragment>', `vec3 vd=normalize(vP-cameraPosition);outgoingLight+=(pud*.6+uWet*.1)*mix(uFogC,uZen,.4)*pow(1.-max(-vd.y,0.),4.);\n#include <opaque_fragment>`);
    s.fragmentShader = rep(s.fragmentShader, '#include <fog_pars_fragment>', '#include <fog_pars_fragment>');
  }, 'strip');
}
const WAVE = `uniform sampler2D uWave;vec2 wv(vec2 p){return texture2D(uWave,p).xy*2.-1.;}
vec2 waves(vec2 w,float a){float t=uTime;return (wv(w/8.+t*vec2(.021,.013))*.5+wv(w.yx/21.33+t*vec2(-.012,.016))*.6+wv(w/64.+t*vec2(.006,-.004))*.7+wv(w/2.67+t*vec2(-.05,.04))*.25)*a;}
`;
export function waterMat() {
  return new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    vertexShader: 'attribute vec4 aW;varying float vD;varying vec3 vP,vFogW;varying vec4 vR;uniform mat4 uReflM;uniform float uTide;void main(){float td=aW.y<.35?uTide:0.;vD=aW.w+td;vec4 p=modelMatrix*vec4(aW.x,aW.y+td,aW.z,1.);vP=p.xyz;vR=uReflM*p;vFogW=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: FOG + SKY + WAVE + `varying float vD;varying vec3 vP,vFogW;varying vec4 vR;uniform sampler2D uRefl;uniform float uReflY,uWet,uWind;uniform vec4 uBoat;uniform float uHull,uIce,uPack;uniform vec3 uAmb;
    void main(){vec3 V=normalize(vFogW);float dist=length(vFogW);if(vD<-1.5)discard;if(uBoat.z>0.||uBoat.x!=0.){vec2 h=vP.xz-uBoat.xy;vec2 f=vec2(sin(uBoat.w),cos(uBoat.w));float lz=abs(dot(h,f))/2.38,lx=abs(dot(h,vec2(f.y,-f.x)));if(uHull>.5&&lz<1.&&lx<.41*pow(1.-pow(lz,2.5),.62))discard;}bool sea=vP.y<.6;float amp=(sea?.26:.11)*uWind/(1.+dist*.0011);vec2 g=waves(vP.xz,amp);
      vec2 b=vP.xz-uBoat.xy;float bl=length(b);if(bl<40.&&uBoat.z>.05){vec2 bd=normalize(b+1e-4),fw=vec2(sin(uBoat.w),cos(uBoat.w));float ast=-dot(b,fw),sd=abs(dot(b,vec2(fw.y,-fw.x)));float arm=exp(-pow((sd-ast*.34)/(.25+ast*.06),2.))*step(0.,ast)*exp(-ast*.09);float ring=sin(bl*5.-uTime*7.)*exp(-bl*.32);g+=bd*(ring*.10+arm*sin(ast*4.+uTime*3.)*.28)*min(uBoat.z,1.4);}
      if(uWet>.2&&dist<60.){vec2 c=vP.xz*2.5,ci=floor(c);float h=fract(sin(dot(ci,vec2(127.1,311.7)))*43758.5),t=fract(uTime*1.3+h);vec2 q=fract(c)-.5;float r=length(q);g+=q/(r+.01)*sin((r-t*.5)*40.)*smoothstep(.1,0.,abs(r-t*.5))*(1.-t)*.5*uWet;}
      vec3 N=normalize(vec3(-g.x,1.,-g.y));vec3 R=reflect(V,N);R.y=abs(R.y);float c=max(dot(-V,N),0.);float F=.02+.98*pow(1.-c,5.);F=mix(F,F*.75,smoothstep(100.,3000.,dist));
      vec3 rc=skyCol(R,false);if(!sea)rc=mix(rc,vec3(.018,.026,.018)+uFogC*.05,smoothstep(.2,.06,R.y)*.8);
      if(abs(vP.y-uReflY)<.7){vec2 q=vR.xy/vR.w+g*vec2(.35,.55)*(.06+.5/(1.+dist*.12));rc=texture2D(uRefl,clamp(q,.002,.998)).rgb;}
      float sp=pow(max(dot(reflect(V,N),uSun),0.),sea?420.:900.);rc+=uSunCol*sp*7.*(1.-uCloud*.75);
      float d=max(vD,0.);vec3 body=(sea?vec3(.007,.03,.034):vec3(.022,.016,.007))*(uAmb+uSunCol*max(uSun.y,0.)*.35)*2.2;float vis=1.-exp(-d*(sea?.55:.95)/max(.25,c));
      float foam=sea?smoothstep(.32,.05,d+(texture2D(uNoise,vP.xz/6.+uTime*.01).r-.5)*.5+.08*sin(uTime*.7+vP.x*.05))*.55*smoothstep(-.2,.02,vD):0.;
      float A=mix(vis,1.,F);A=mix(A,1.,smoothstep(400.,1500.,dist));vec3 col=mix(body*vis,rc,F)/max(A,.02);col=mix(col,(uAmb+uSunCol*.4)*.6,foam);A=max(A,foam);A*=smoothstep(-.25,.0,vD+.04);
      if(!sea&&uIce>0.){vec4 i1=texture2D(uNoise,vP.xz/64.),i2=texture2D(uNoise,vP.xz/9.);float k=smoothstep(.0,.12,uIce*1.5-.32*min(max(vD,0.)*.3,1.)-i1.r*.5+.02*i2.g);float cr=smoothstep(.018,.0,abs(i1.b-.5+.05*(i2.r-.5)))*.5,sn=smoothstep(.62-uPack*.62,.8-uPack*.45,i1.g*.6+i2.b*.4)*min(1.,uPack*2.);vec3 L=uAmb+uSunCol*max(uSun.y,0.)*.35;vec3 ic=mix(mix(vec3(.10,.125,.13),vec3(.2,.235,.25),i2.g)+cr*.12,vec3(.6,.64,.7),sn);vec3 icl=mix(ic*L*1.35,rc,F*(1.-sn)*.55);col=mix(col,icl,k);A=mix(A,1.,k*smoothstep(-.12,.02,vD+.04));}
      gl_FragColor=vec4(mix(col,fogCol(V),fogAmt(vFogW)),A);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
}
export function streamMat() {
  return new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 aA;varying vec4 vA;varying vec3 vP,vFogW;void main(){vA=aA;vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;vFogW=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: FOG + SKY + WAVE + `varying vec4 vA;varying vec3 vP,vFogW;uniform vec3 uAmb;void main(){float dist=length(vFogW);if(dist>1400.)discard;vec3 V=vFogW/dist;float e=1.-abs(vA.x)/(vA.z+.7),sl=vA.w,sp=.7+sl*2.2;vec2 q=vec2(vA.x,vA.y-uTime*sp);
      vec2 g=(wv(q/vec2(3.,5.))*.4+wv(q/vec2(1.3,2.7)+.4)*.35)*(.25+sl*.9);vec3 N=normalize(vec3(-g.x,1.,-g.y));float c=max(dot(-V,N),0.),F=.02+.98*pow(1.-c,5.);vec3 R=reflect(V,N);R.y=abs(R.y);
      vec3 rc=mix(skyBase(R)*.85,vec3(.02,.03,.018)+uFogC*.06,smoothstep(.45,.1,R.y)*.5);float r=texture2D(uNoise,q/vec2(2.2,5.)).r*.6+texture2D(uNoise,q/vec2(.9,1.7)).g*.4;
      float foam=smoothstep(.74-sl*.42,.95-sl*.35,r)*smoothstep(.03,.2,sl+.03);vec3 L=uAmb+uSunCol*max(uSun.y,0.)*.35;vec3 body=vec3(.03,.024,.012)*L*2.;float dp=smoothstep(0.,.55,e),vis=dp*(.5+.42*min(vA.z*.25,1.));
      vec3 col=mix(body,rc,F);col=mix(col,L*.62,foam);float A=max(max(vis,F),foam*.85)*smoothstep(0.,.18,e)*(1.-smoothstep(1000.,1400.,dist));
      gl_FragColor=vec4(mix(col,fogCol(V),fogAmt(vFogW)),A);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
}
// ---- sun, sky colour and haze for a time of day and a kind of weather
const mix = (a, b, t) => a + (b - a) * t, S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const WEATHER = { clear: { c: .28, f: .9, w: 0, s: 1, v: 0 }, broken: { c: .62, f: 1.5, w: 0, s: .82, v: .08 }, overcast: { c: 1.15, f: 3.2, w: .25, s: .16, v: .12 }, rain: { c: 1.35, f: 7, w: 1, s: .05, v: .25 }, storm: { c: 1.5, f: 9.5, w: 1, s: .02, v: 1 } };
export const now = { c: .62, f: 1.5, w: 0, s: .82, v: .08 };
export function setLight(hour, sun, hemi, dt = 1, dec = .24, noon = 12.94) {
  const a = (hour - noon) / 24 * Math.PI * 2, lat = 55.6 * Math.PI / 180, y = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(a), x = -Math.cos(dec) * Math.sin(a), z = Math.cos(lat) * -Math.sin(dec) + Math.sin(lat) * Math.cos(dec) * Math.cos(a);
  const d = U.uSun.value.set(x, y, z).normalize(), day = S(-.1, .18, d.y), low = 1 - S(.02, .4, d.y), gold = low * S(-.12, .05, d.y), gray = S(.6, 1.15, now.c);
  const sc = U.uSunCol.value.setRGB(1, mix(.94, .55, low), mix(.84, .25, low)).multiplyScalar(3.1 * S(-.03, .14, d.y) * now.s);
  const night = [.006, .009, .018], C3 = (u, r, g, b, k) => u.value.setRGB(mix(night[0], mix(r, k, gray), day), mix(night[1], mix(g, k * 1.03, gray), day), mix(night[2], mix(b, k * 1.07, gray), day));
  C3(U.uZen, mix(.085, .11, low), mix(.21, .17, low), mix(.46, .34, low), .36); C3(U.uFogC, mix(.47, .56, gold), mix(.57, .47, gold), mix(.68, .46, gold), .47);
  U.uFogS.value.setRGB(1, mix(.86, .5, low), mix(.66, .2, low)).multiplyScalar((.75 + .5 * gold) * S(-.12, .1, d.y) * (1 - gray * .85));
  U.uAmb.value.copy(U.uZen.value).lerp(U.uFogC.value, .6); U.uCloud.value = now.c; U.uFogD.value = 1.9e-5 * now.f * (1 + gold * .5); U.uWet.value = now.w; U.uWind.value = .75 + now.w * .6 + gray * .3 + now.v * 2.1; U.uGust.value = 1.2 + now.v * 7; U.uBlow.value = (U.uBlow.value + dt * U.uGust.value) % 3000;
  // the moon takes over as the key light at night
  if (d.y < -.03) { sun.color.setRGB(.2, .26, .4); sun.intensity = 1; sun.userData.dir.set(.4, .7, .3).normalize(); } else { sun.color.copy(sc).multiplyScalar(1.75); sun.intensity = 1; sun.userData.dir.copy(d); if (d.y < .05) sun.userData.dir.y = .05; }
  hemi.color.copy(U.uZen.value).lerp(U.uFogC.value, .65).multiplyScalar(2.1); hemi.groundColor.setRGB(.075, .075, .05).multiplyScalar(.5 + 2.4 * day); hemi.intensity = 1.5 + gray * 1.1 + (1 - day) * 1.5; return { day, gold, dark: 1 - S(-.02, .16, d.y) };
}
