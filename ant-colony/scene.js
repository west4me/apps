// Everything you see except the ants: soil, ground, gardens, forest, sky, rain, leaves and loose bits.
import * as THREE from '../timewalk/three.module.min.js';
import { COMMON } from './light.js?v=1';
import * as W from './world.js?v=1';
const { rng, clamp, G } = W, V4 = (n, d) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * d), d); a.setUsage(THREE.DynamicDrawUsage); return a; };

export const U = { uTime: { value: 0 }, uWet: { value: .3 }, uWind: { value: 1 }, uFlash: { value: 0 }, uShade: { value: .4 }, uHaze: { value: 0 }, uSunDir: { value: new THREE.Vector3(.3, .8, .5).normalize() }, uSunCol: { value: new THREE.Vector3(2, 1.9, 1.7) }, uSkyCol: { value: new THREE.Vector3(.5, .6, .7) }, uLamp: { value: new THREE.Vector3(-.42, .62, .66).normalize() }, uLampCol: { value: new THREE.Vector3(1, .95, .86) } };
const loader = new THREE.TextureLoader();
const load = (n, rep = true) => new Promise((ok, no) => loader.load('tex/' + n + '.webp?v=1', t => { if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; ok(t); }, undefined, () => no(Error('Could not load ' + n))));
const mat = (vs, fs, u = {}, o = {}) => new THREE.ShaderMaterial({ vertexShader: 'uniform float uTime, uWind;' + vs, fragmentShader: COMMON + fs, uniforms: { ...U, ...u }, ...o });

export async function buildScene(scene) {
  const [clay, laterite, litter, dirt, heights, leaves, forest, plants] = await Promise.all(['clay', 'laterite', 'litter', 'dirt', 'heights', 'leaves', 'forest', 'plants'].map((n, i) => load(n, i < 5)));
  forest.wrapS = THREE.MirroredRepeatWrapping;
  const R = rng(5);

  // ---------- carved depth, as a texture: R depth, G blurred depth (for shading) ----------
  const fd = new Uint16Array(W.FW * W.FH * 2), ft = new THREE.DataTexture(fd, W.FW, W.FH, THREE.RGFormat, THREE.HalfFloatType); ft.minFilter = ft.magFilter = THREE.LinearFilter;
  const half = THREE.DataUtils.toHalfFloat, blur = new Float32Array(W.D.length), tmp = new Float32Array(W.D.length);
  function upload() {
    const r = 9, k = 1 / (2 * r + 1), w = W.FW, h = W.FH;
    for (let j = 0; j < h; j++) { let s = 0; for (let i = -r; i < w; i++) { if (i + r < w) s += W.D[j * w + i + r]; if (i - r - 1 >= 0) s -= W.D[j * w + i - r - 1]; if (i >= 0) tmp[j * w + i] = s * k; } }
    for (let i = 0; i < w; i++) { let s = 0; for (let j = -r; j < h; j++) { if (j + r < h) s += tmp[(j + r) * w + i]; if (j - r - 1 >= 0) s -= tmp[(j - r - 1) * w + i]; if (j >= 0) blur[j * w + i] = s * k; } }
    for (let i = 0; i < W.D.length; i++) { fd[i * 2] = half(W.D[i]); fd[i * 2 + 1] = half(blur[i]); } ft.needsUpdate = true;
  }
  upload();
  const FU = { tField: { value: ft }, uFO: { value: new THREE.Vector4(W.FX, W.FY, 1 / (W.FW * W.CELL), 1 / (W.FH * W.CELL)) }, tClay: { value: clay }, tLat: { value: laterite }, tDirt: { value: dirt }, tH: { value: heights }, tLit: { value: litter } };

  // ---------- the cut soil face ----------
  { const nx = 460, ny = 270, x0 = -47, x1 = 47, P = new Float32Array((nx + 1) * (ny + 1) * 3), T = new Float32Array((nx + 1) * (ny + 1)), I = new Uint32Array(nx * ny * 6); let q = 0;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, t = G(x, 0), k = j * (nx + 1) + i; P[k * 3] = x; P[k * 3 + 1] = t + (W.BOT + 1 - t) * j / ny; T[k] = t; }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; I.set([a, b, a + 1, a + 1, b, b + 1], q); q += 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aT', new THREE.BufferAttribute(T, 1)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const m = new THREE.Mesh(g, mat(`uniform sampler2D tField; uniform vec4 uFO; attribute float aT; varying vec3 vW; varying float vT;
      void main(){ vec3 p=position; vec2 uv=(p.xy-uFO.xy)*uFO.zw; p.z=-texture2D(tField,uv).r; vW=p; vT=aT; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, `
      uniform sampler2D tField,tClay,tLat,tDirt,tH; uniform vec4 uFO; uniform vec3 uDay; varying vec3 vW; varying float vT;
      float D(vec2 p){return texture2D(tField,(p-uFO.xy)*uFO.zw).r;}
      void main(){
        vec2 p=vW.xy; vec2 f=texture2D(tField,(p-uFO.xy)*uFO.zw).rg; float d=f.r, e=.09, dn=vT-p.y;
        vec2 gr=vec2(D(p+vec2(e,0.))-D(p-vec2(e,0.)),D(p+vec2(0.,e))-D(p-vec2(0.,e)))/(2.*e);
        vec2 uv=p/15., u2=p/3.6+.37, pd=p; float n1=fbm(p*.16+3.), n2=fbm(p*.5+9.);
        float top=1.-smoothstep(1.5,6.,dn+(n1-.5)*4.), deep=smoothstep(20.,40.,dn+(n1-.5)*22.);
        vec3 w3=pow(normalize(vec3(abs(gr),1.)),vec3(3.)); w3/=w3.x+w3.y+w3.z; vec2 px=vec2(d,p.y), py=vec2(p.x,d+p.y*.2); vec3 cl=lin(texture2D(tClay,p/15.).rgb*w3.z+texture2D(tClay,px/15.+.4).rgb*w3.x+texture2D(tClay,py/15.+.7).rgb*w3.y), la=lin(texture2D(tLat,uv*1.3).rgb), dr=lin(texture2D(tDirt,uv*1.1).rgb); cl=mix(cl,vec3(.2,.085,.035),smoothstep(.2,.42,dot(cl,vec3(.333)))*.6);
        vec3 c=mix(cl*vec3(1.12,1.2,1.2),la*vec3(1.75,1.5,1.25),clamp(.3+deep*.8+(n2-.5)*.7,0.,1.)); c=mix(c,dr*vec3(.56,.46,.32),clamp((n2-.42)*1.6,0.,.55)*(1.-deep)); c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.84); c=mix(c,dr*vec3(.1,.075,.055),top*.95);
        float d2=dot(texture2D(tClay,u2).rgb*w3.z+texture2D(tClay,px/3.6+.1).rgb*w3.x+texture2D(tClay,py/3.6+.6).rgb*w3.y,vec3(.333)); c*=.55+1.45*d2/.34*.62; c*=.8+.45*n2;
        vec3 hv=texture2D(tH,uv).rgb; float w=.5/1024.*3.; vec2 bh=vec2(texture2D(tH,uv+vec2(w,0.)).r-texture2D(tH,uv-vec2(w,0.)).r,texture2D(tH,uv+vec2(0.,w)).r-texture2D(tH,uv-vec2(0.,w)).r);
        vec2 b2=vec2(texture2D(tH,u2+vec2(w,0.)).g-texture2D(tH,u2-vec2(w,0.)).g,texture2D(tH,u2+vec2(0.,w)).g-texture2D(tH,u2-vec2(0.,w)).g);
        float fine=(noise(p*14.)+.6*noise(p*31.))*w3.z+(noise(px*14.)+.6*noise(px*31.))*w3.x+(noise(py*14.)+.6*noise(py*31.))*w3.y; vec2 fg=vec2(noise((pd+vec2(.03,0.))*14.)-noise((pd-vec2(.03,0.))*14.),noise((pd+vec2(0.,.03))*14.)-noise((pd-vec2(0.,.03))*14.));
        float cav=smoothstep(.02,.25,d); vec3 N=normalize(vec3(gr*.95-(bh*2.2*(1.-.4*cav)+b2*1.5+fg*.45)*w3.z,1.)); c*=.82+.2*fine;
        // light reaching into the hollows: march the depth map toward the lamp
        float sh=1.; vec3 L=uLamp; for(int i=1;i<7;i++){ float s=float(i)*.34; float zr=-d+L.z/length(L.xy)*s; float zs=-D(p+normalize(L.xy)*s); sh=min(sh,1.-clamp((zs-zr)*2.2,0.,1.)*.72); if(zr>0.)break; }
        float ao=exp(-max(f.g*.16+d*.17-.0,0.))*(1.-.35*smoothstep(0.,1.2,f.g-d)*cav);
        float wet=clamp(uWet*1.25-dn*.055+(n1-.5)*.5,0.,1.); c*=1.-.45*wet; c=mix(c,c*vec3(.82,.76,.7),cav);
        float nl=max(dot(N,L),0.); vec3 V=normalize(cameraPosition-vW), H=normalize(L+V);
        vec3 col=c*uLampCol*(nl*1.25*sh+.42*ao)+uLampCol*pow(max(dot(N,H),0.),30.)*.07*wet*sh;
        float lit=exp(-dn*.28); col+=c*(uDay*.9*lit)*ao; col*=.86*mix(.72,1.,smoothstep(44.,8.,dn)); col=mix(col,vec3(.35,.24,.15)*uLampCol,uHaze*.0);
        gl_FragColor=vec4(tone(col),1.);
      }`, { ...FU, uDay: (U.uDay = { value: new THREE.Vector3() }) })); m.frustumCulled = false; scene.add(m); }

  // ---------- the ground going back from the cut ----------
  { const nx = 300, nz = 90, P = [], N = [], I = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = -56 + 112 * i / nx, z = -34 * (j / nz) ** 1.35, e = .12; P.push(x, G(x, z), z); const a = (G(x + e, z) - G(x - e, z)) / (2 * e), b = (G(x, z + e) - G(x, z - e)) / (2 * e), l = Math.hypot(a, 1, b); N.push(-a / l, 1 / l, -b / l); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, mat(`varying vec3 vW,vN; void main(){vW=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, `
      uniform sampler2D tClay,tLit,tH,tDirt; uniform vec3 uEnt[3]; varying vec3 vW,vN;
      float trail(float x){return -2.5+.7*sin(x*.19)+.25*sin(x*.6);}
      void main(){
        float hole=9.; for(int i=0;i<3;i++){hole=min(hole,length(vec2(vW.x-uEnt[i].x,vW.z))-uEnt[i].y);} if(hole<0.)discard;
        vec2 p=vW.xz, uv=p/17.; float n=fbm(p*.5), n2=noise(p*3.);
        vec3 li=lin(texture2D(tLit,uv).rgb)*vec3(.85,.76,.66), cl=lin(texture2D(tClay,p/11.).rgb)*vec3(.95,.98,.95), dr=lin(texture2D(tDirt,p/9.).rgb)*vec3(.26,.19,.125);
        float mound=exp(-pow((vW.x-1.)/13.,2.)-pow((vW.z+1.)/7.5,2.)); float bare=smoothstep(.34,.6,mound+(n-.5)*.5); for(int i=0;i<3;i++){bare=max(bare,1.-smoothstep(1.8,3.6,length(vec2(vW.x-uEnt[i].x,vW.z))+(n-.5)*2.));}
        float tr=(1.-smoothstep(.75,1.35,abs(vW.z-trail(vW.x))+(n-.5)*.9));
        vec3 c=mix(li,cl,bare); c=mix(c,dr*1.25,tr*(1.-bare*.6)); float pile=exp(-pow((vW.x+25.)/3.4,2.)-pow((vW.z+5.)/2.9,2.)); c=mix(c,vec3(.12,.1,.075)*(.5+n2),smoothstep(.2,.45,pile+(n-.5)*.3));
        float lit=(1.-bare)*(1.-tr), w=.0016; vec2 b=vec2(texture2D(tH,uv+vec2(w,0.)).b-texture2D(tH,uv-vec2(w,0.)).b,texture2D(tH,uv+vec2(0.,w)).b-texture2D(tH,uv-vec2(0.,w)).b)*lit*1.3; vec2 b2=vec2(noise((p+vec2(.06,0.))*5.)-noise((p-vec2(.06,0.))*5.),noise((p+vec2(0.,.06))*5.)-noise((p-vec2(0.,.06))*5.))*(1.-lit)*.8;
        vec3 N=normalize(vN-vec3(b.x+b2.x,0.,b.y+b2.y)); c*=.75+.5*n2*n; c*=1.-.42*uWet*(.6+.4*n);
        float ns=max(dot(N,uSunDir),0.), ao=smoothstep(-.1,.7,hole)*(.7+.3*N.y); vec3 V=normalize(cameraPosition-vW);
        vec3 col=c*(uSunCol*ns*dapple(vW)+uSkyCol*ao); col+=(uSkyCol*.5+uSunCol*dapple(vW)*.3)*pow(max(dot(N,normalize(V+vec3(0.,1.,0.))),0.),40.)*.16*uWet*uWet;
        gl_FragColor=vec4(tone(mix(col,uSkyCol*.5,uHaze*smoothstep(0.,-34.,vW.z)*.4)),1.);
      }`, { ...FU, uEnt: { value: W.ENT.map(e => new THREE.Vector3(e.x, e.r + .12, 0)) } }, { side: THREE.DoubleSide })); m.frustumCulled = false; scene.add(m); }

  // the far wall of each entrance, so the holes look into earth
  { const P = [], N = [], I = []; W.ENT.forEach(e => { const b = P.length / 3, n = 20, R0 = e.r + .16; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n, x = e.x + Math.cos(a) * R0, z = -Math.sin(a) * R0; for (const t of [1, 0]) { P.push(t ? x : e.x + (x - e.x) * .97, t ? G(x, z) + .03 : G(x, z) + .02 - (.3 + G(x, z) - G(e.x)) * Math.sin(a), t ? z : z * 1.25); N.push(-Math.cos(a), t, Math.sin(a)); } if (i) I.push(b + i * 2 - 2, b + i * 2 - 1, b + i * 2, b + i * 2, b + i * 2 - 1, b + i * 2 + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, mat(`varying vec3 vW,vN; void main(){vW=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, `varying vec3 vW,vN; void main(){ float n=noise(vW.xy*6.)*.5+noise(vW.xy*19.)*.5; vec3 c=vec3(.2,.085,.035)*(.5+n); gl_FragColor=vec4(tone(c*(uSkyCol*.7+uSunCol*.25*max(vN.y,0.)+uLampCol*.12)*(.1+.25*vN.y)),1.); }`, {}, { side: THREE.DoubleSide })); m.frustumCulled = false; scene.add(m); }

  // ---------- sky and forest edge ----------
  const SK = { tForest: { value: forest }, uMoon: { value: new THREE.Vector4(0, -1, 0, .5) }, uCloud: { value: .5 }, uRain: { value: 0 }, uZen: { value: new THREE.Vector3() }, uHor: { value: new THREE.Vector3() }, uNight: { value: 0 }, uCloudT: { value: 0 }, uWax: { value: 1 } };
  { const g = new THREE.PlaneGeometry(420, 260); const m = new THREE.Mesh(g, mat(`varying vec2 vP; void main(){vP=position.xy+vec2(0.,70.);gl_Position=projectionMatrix*viewMatrix*vec4(position.x,position.y+70.,-72.,1.);}`, `
      uniform sampler2D tForest; uniform vec4 uMoon; uniform float uCloud,uRain,uNight,uCloudT,uWax; uniform vec3 uZen,uHor; varying vec2 vP;
      void main(){
        float h=clamp((vP.y-9.)/60.,0.,1.); vec3 s=mix(uHor,uZen,pow(h,.55));
        vec2 cp=vec2(vP.x*.022+uCloudT,vP.y*.05); float cn=fbm(cp+fbm(cp*2.1)*.55), cv=uCloud; float cm=smoothstep(1.02-cv*.95,1.22-cv*.72,cn*1.35+.1);
        vec2 si=floor(vP*1.5); float st=step(.985,hash(si))*(1.-smoothstep(.05,.14,length(fract(vP*1.5)-.5-.3*vec2(hash(si+3.)-.5,hash(si+8.)-.5))))*smoothstep(0.,.5,uNight)*(.6+.4*sin(uTime*2.+vP.x*9.)); s+=vec3(.5,.55,.65)*st*(1.-smoothstep(.2,.7,cv));
        vec2 mp=vec2(uMoon.x*52.,9.+uMoon.y*62.); vec2 md=(vP-mp)/2.1; float mr=length(md); if(uMoon.y>0.){ float ph=sqrt(max(0.,1.-md.y*md.y))*(1.-2.*uMoon.w), side=md.x*uWax; float on=smoothstep(-.06,.06,side-ph); s+=vec3(.85,.86,.8)*(1.-smoothstep(.95,1.,mr))*on*(.7+.3*noise(md*3.))*(.25+.75*uNight); s+=vec3(.05,.06,.08)*exp(-mr*.25)*uMoon.w*uNight; }
        vec3 cc=mix(uHor*1.25+.03*(1.-uNight),uZen*.6+uHor*.45,clamp(cn*1.1-.15+uRain*.3,0.,1.)); cc*=1.-.35*clamp(uRain,0.,1.); s=mix(s,cc,cm*.94); s+=uFlash*vec3(.8,.85,1.)*(.4+.6*cn);
        float sway=uWind*.0011; vec2 q=vec2(vP.x/92.+.505,(vP.y-7.5)/31.); q+=vec2(sin(uTime*1.1+q.y*9.+q.x*13.),cos(uTime*.9+q.x*21.)*.5)*sway*smoothstep(0.,1.,q.y);
        vec4 f=texture2D(tForest,clamp(q,vec2(-9.,.004),vec2(9.,1.))); float a=q.y>1.?0.:f.a; a*=1.-smoothstep(.93,1.,q.y);
        vec3 fc=lin(f.rgb)*vec3(.62,.66,.5); float sun=dapple(vec3(vP.x*.35,vP.y*.35,0.)); fc*=uSkyCol*1.15+uSunCol*.62*(.4+.6*sun)*smoothstep(.0,.3,uSunDir.y+.12); fc+=uFlash*fc*3.;
        float mist=clamp(uHaze*(1.1-q.y*.5),0.,.85); fc=mix(fc,uHor*.8,mist); vec3 col=mix(s,fc,a); gl_FragColor=vec4(tone(col),1.);
      }`, SK, { depthWrite: false })); m.frustumCulled = false; m.renderOrder = -5; scene.add(m); }

  // ---------- undergrowth ----------
  const spots = [[-38, -12, 13, 0], [-31, -19, 15, 3], [-20, -23, 14, 1], [-11, -27, 15, 2], [-5, -19, 6, 6], [5, -26, 13, 4], [12, -21, 9, 5], [20, -24, 16, 3], [29, -17, 13, 1], [37, -13, 12, 2], [43, -20, 15, 0], [-45, -21, 15, 2], [25.5, -11.5, 6.5, 6], [-14, -14, 5, 6], [33.5, -9, 5, 6], [-33, -9, 7, 7], [9, -13, 5.5, 7], [-50, -14, 12, 4], [50, -12, 12, 1]].sort((a, b) => a[1] - b[1]);
  spots.forEach(([x, z, s, k], i) => { const g = new THREE.PlaneGeometry(s, s, 6, 6), u = k % 4, v = 1 - (k >> 2); const m = new THREE.Mesh(g, mat(`uniform vec4 uS; uniform vec3 uO; varying vec2 vU; varying vec3 vW; void main(){vec3 p=position; float h=uv.y; p.x+=sin(uTime*1.3+uO.x+h*1.5)*h*h*uWind*.045*uS.w*${k === 7 ? '0.' : '1.'}; p.y+=uS.w*.5-.1; vec3 w=p+uO; vU=(vec2(${i % 2 ? '1.-uv.x' : 'uv.x'},uv.y)*.99+.005+uS.xy)*vec2(.25,.5); vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, `
      uniform sampler2D tP; uniform vec3 uO; varying vec2 vU; varying vec3 vW; void main(){ vec4 t=texture2D(tP,vU,uO.z<-16.?2.2:.4); if(t.a<.04)discard; vec3 c=lin(t.rgb)*vec3(.72,.74,.6); c*=uSkyCol*1.1+uSunCol*.6*dapple(vW)*(.35+.65*smoothstep(0.,.5,uSunDir.y)); c=mix(c,c*.8+uSkyCol*.07,uWet); c*=.45+.55*smoothstep(uO.y,uO.y+3.,vW.y); gl_FragColor=vec4(tone(mix(c,uSkyCol*.4,uHaze*.35)),t.a); }`, { tP: { value: plants }, uS: { value: new THREE.Vector4(u, v, 0, s) }, uO: { value: new THREE.Vector3(x, G(x, z) - .25, z) } }, { transparent: true, depthWrite: false })); m.renderOrder = -2 + i * .01; m.frustumCulled = false; scene.add(m); });

  // ---------- gardens ----------
  const gardens = W.GARDENS.map(g => {
    const nr = 46, na = 128, n = (nr + 1) * na, P = new Float32Array(n * 3), K = new Float32Array(n * 2), I = []; for (let r = 0; r < nr; r++) for (let a = 0; a < na; a++) { const b = (a + 1) % na, A = r * na; I.push(A + a, A + na + a, A + b, A + b, A + na + a, A + na + b); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('aK', new THREE.BufferAttribute(K, 2)); geo.setIndex(I);
    const u = { uG: { value: new THREE.Vector4(g.c.x, g.c.y, g.c.rx, g.c.ry) }, uFresh: { value: .3 }, uSick: { value: new THREE.Vector3() } };
    const m = new THREE.Mesh(geo, mat(`attribute vec2 aK; varying vec3 vW,vN; varying vec2 vK; void main(){vW=position;vN=normal;vK=aK;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, `
      uniform vec4 uG; uniform float uFresh; uniform vec3 uSick; varying vec3 vW,vN; varying vec2 vK;
      float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
      float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1)),f.x),f.y),f.z);}
      float fz(vec3 p){ return n3(p*7.)*.45+n3(p*17.)*.33+n3(p*38.)*.22; }
      void main(){
        vec2 p=vW.xy; vec3 q=vW+40.; float e=.025, h=fz(q); vec3 g=vec3(fz(q+vec3(e,0.,0.)),fz(q+vec3(0.,e,0.)),fz(q+vec3(0.,0.,e)))-h; vec3 N=normalize(normalize(vN)-g/e*.07);
        float y=(vW.y-uG.y)/uG.w, n=fbm(p*.9), ridge=1.-vK.x; vec3 old=vec3(.17,.1,.05), mid=vec3(.25,.2,.13), nw=vec3(.12,.135,.05);
        vec3 c=mix(old,mid*.9,smoothstep(-.9,-.1,y+(n-.5)*.9)); c=mix(c,nw,smoothstep(.0,.6,y+(n-.5)*1.3)*clamp(uFresh,0.,1.)*.75);
        c=mix(c,vec3(.43,.39,.29),smoothstep(.35,.95,ridge+(h-.5)*1.5)*.7); c*=.5+1.*h; float cave=smoothstep(.0,.6,ridge); c*=.22+.78*cave;
        float sk=uSick.z*(1.-smoothstep(.45,1.,length(vW.xy-uSick.xy)*.85+(n-.5)*.9)); c=mix(c,vec3(.075,.045,.02)*(.5+h),sk);
        vec3 V=normalize(cameraPosition-vW); float nl=max(dot(N,uLamp)*.7+.3,0.), f=pow(1.-max(dot(normalize(vN),V),0.),2.);
        vec3 col=c*uLampCol*(nl*1.3*(.45+.55*cave)+.26)+vec3(.4,.37,.3)*f*.1*uLampCol*cave; col*=.45+.55*smoothstep(0.,.7,vK.y); gl_FragColor=vec4(tone(col),1.);
      }`, u, { side: THREE.DoubleSide })); m.frustumCulled = false; scene.add(m);
    const shape = () => { let k = 0, o = [0, 0]; for (let r = 0; r <= nr; r++) for (let a = 0; a < na; a++) { const q = Math.min(.998, Math.pow(r / nr, .8)), [x, y] = W.gardenAt(g, a / na * Math.PI * 2, q); P[k * 3] = x; P[k * 3 + 1] = y; const z = W.gardenZ(g, x, y, o); P[k * 3 + 2] = Math.max(-g.c.dm - .3, z); K[k * 2] = o[0]; K[k * 2 + 1] = o[1]; k++; } geo.attributes.position.needsUpdate = geo.attributes.aK.needsUpdate = true; geo.computeVertexNormals(); };
    shape(); let was = g.size; return { g, m, u, update() { u.uFresh.value = g.fresh; u.uSick.value.set(g.sx, g.sy, g.sick); if (Math.abs(g.size - was) > .006) { was = g.size; shape(); } } };
  });

  // ---------- roots hanging through the topsoil ----------
  { const P = [], N = [], I = []; const tube = (pts, r0) => { const b = P.length / 3, S = 6; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1, r = r0 * (1 - i / pts.length * .88); for (let k = 0; k < S; k++) { const t = k / S * Math.PI * 2, nx = -dy / l * Math.cos(t), ny = dx / l * Math.cos(t), nz = Math.sin(t); P.push(p[0] + nx * r, p[1] + ny * r, p[2] + nz * r); N.push(nx, ny, nz); } if (i) for (let k = 0; k < S; k++) { const q = (k + 1) % S, A = b + (i - 1) * S; I.push(A + k, A + q, A + S + k, A + q, A + S + q, A + S + k); } }); };
    const grow = (x, y, dir, L, r, lvl) => { const pts = []; let a = dir; for (let d = 0; d < L; d += .22) { if (W.depth(x, y) > .06) break; pts.push([x, y, r * .25 + .03 * Math.sin(d * 3)]); a += (R() - .5) * .38 + (-Math.PI / 2 - a) * .03; x += Math.cos(a) * .22; y += Math.sin(a) * .22; if (lvl && R() < .1) grow(x, y, a + (R() < .5 ? -1 : 1) * (.5 + R() * .7), L * (.25 + R() * .3), r * .5, lvl - 1); } if (pts.length > 3) tube(pts, r); };
    for (let i = 0; i < 130; i++) { const x = -46 + R() * 92; grow(x, G(x) - .05, -Math.PI / 2 + (R() - .5), 1 + R() * 4, .02 + R() * .035, 1); }
    for (const [x, r, L, a] of [[-10.5, .3, 13, -1.9], [8.8, .24, 9, -1.3], [22.5, .36, 15, -1.2], [-22.5, .34, 16, -1.35], [-32, .28, 12, -1.9], [33, .3, 13, -1.9], [41.5, .34, 15, -1.6], [-42, .3, 16, -1.3]]) grow(x, G(x) - .1, a, L, r, 2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, mat(`varying vec3 vW,vN; void main(){vW=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, `varying vec3 vW,vN; void main(){ vec3 N=normalize(vN); float n=noise(vW.xy*vec2(9.,5.)); vec3 c=mix(vec3(.13,.07,.035),vec3(.21,.13,.07),n); gl_FragColor=vec4(tone(c*uLampCol*(max(dot(N,uLamp),0.)*1.1+.28)),1.); }`, {}, { side: THREE.DoubleSide })); m.frustumCulled = false; scene.add(m); }

  // ---------- leaves: whole ones on the ground, and the cut pieces ants carry ----------
  const leafSystem = (n, whole) => {
    const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(2, 2, whole ? 6 : 4, whole ? 8 : 4); g.index = b.index; g.setAttribute('position', b.attributes.position); const at = { P: V4(n, 4), F: V4(n, 4), U: V4(n, 4), L: V4(n, 4) }; for (const k in at) g.setAttribute('i' + k, at[k]); g.instanceCount = 0;
    const m = new THREE.Mesh(g, mat(`attribute vec4 iP,iF,iU,iL; varying vec2 vQ; varying vec3 vW,vN; varying vec4 vF,vL; void main(){ vec3 p=position; vQ=p.xy; float k=iF.w, s=iU.w; ${whole ? 'p.x*=.46; p.z=.22*p.x*p.x*6.*sin(s*40.)+.16*sin(p.y*2.4+s*60.);' : 'p.z=.13*p.x*p.x*(s*3.-1.)+.08*p.y*p.y; if(k>4.5)p.x*=sin(uTime*90.+s*50.)*.75+.25;'}
      vec3 f=iF.xyz,u=iU.xyz,r=normalize(cross(f,u)); vec3 w=iP.xyz+(f*p.x+u*(p.y${whole ? '' : '+.8'})+r*p.z)*iP.w; vW=w; vN=normalize(r-f*${whole ? '.9*p.x*sin(s*40.)' : '.3*p.x'}); vF=vec4(k,s,0.,0.); vL=iL; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`, `
      uniform sampler2D tL; varying vec2 vQ; varying vec3 vW,vN; varying vec4 vF,vL;
      void main(){ float s=vF.y,k=vF.x; vec2 c=vec2(floor(fract(s*13.7)*3.),floor(fract(s*7.3)*2.)); vec2 m=vec2(c.x<.5?.178:(c.x<1.5?.497:.817),c.y<.5?.255:.755); vec3 col; float a=1.;
        ${whole ? `vec4 t=texture2D(tL,m+vQ*vec2(.105,.222)); if(t.a<.5)discard; col=lin(t.rgb)*vec3(.55,.68,.5); float cut=vL.z; if(cut>0.){ for(int i=0;i<9;i++){ float f=float(i); if(f>=cut)break; vec2 q=vec2(f<4.5?.62:-.62,.82-mod(f,5.)*.42)+vec2(0.,-.1*step(4.5,f)); if(length((vQ-q)*vec2(1.,.72))<.34)discard; } }`
        : `float w=.07*noise(vQ*3.+s*40.)+.05*noise(vQ*9.+s*9.); if(k<.5){ if(length(vQ*vec2(.95,.9)+vec2(0.,.35))+w>1.08||vQ.y<-.82+.2*vQ.x*vQ.x)discard; float an=s*6.28; vec2 q=mat2(cos(an),-sin(an),sin(an),cos(an))*vQ; col=lin(texture2D(tL,m+q*vec2(.03,.045)).rgb)*vec3(.5,.68,.42); }
          else if(k<1.5){ if(length(vQ*vec2(1.15,.85))+w>.98)discard; col=mix(vec3(.55,.28,.02),vec3(.7,.5,.08),vQ.y*.5+.5); col*=.85+.25*noise(vec2(vQ.x*22.,vQ.y*3.)); }
          else if(k<2.5){ if(length(vQ*vec2(1.5,1.))+w>.9)discard; col=mix(vec3(.5,.3,.14),vec3(.62,.5,.24),noise(vQ*5.+s*9.)); }
          else if(k<3.5){ if(length(vQ*vec2(1.1,.8))+w>.98)discard; col=mix(vec3(.62,.16,.26),vec3(.85,.55,.6),vQ.y*.5+.5); }
          else { if(length(vQ*vec2(1.6,1.))>1.)discard; col=vec3(.62,.64,.66); a=.5; }`}
        if(vL.y<1.5) col=mix(col,(${whole ? 'dot(col,vec3(.4,.6,.1))*mix(vec3(1.25,.66,.29),vec3(.62,.41,.26),fract(s*31.))' : 'col'}),clamp(vL.y,0.,1.));
        vec3 N=normalize(vN),V=normalize(cameraPosition-vW); if(dot(N,V)<0.)N=-N; float sh=dapple(vW);
        vec3 o=col*(uSunCol*sh*(max(dot(N,uSunDir),0.)+.45*max(-dot(N,uSunDir),0.))+uSkyCol*(.75+.3*N.y)); o+=(uSkyCol*.3+uSunCol*sh*.5)*pow(max(dot(N,normalize(uSunDir+V)),0.),18.)*(.04+.18*uWet);
        vec3 i=col*uLampCol*(max(dot(N,uLamp),0.)*1.2+.3*max(-dot(N,uLamp),0.)+.4)*vL.w; gl_FragColor=vec4(tone(mix(i,o,vL.x)),a); }`, { tL: { value: leaves } }, { side: THREE.DoubleSide, transparent: !whole })); m.frustumCulled = false; scene.add(m);
    let c = 0; return { at, max: n, begin() { c = 0; }, add(x, y, z, size, f, u, kind, seed, day, brown, cut, occ) { if (c >= n) return; at.P.setXYZW(c, x, y, z, size); at.F.setXYZW(c, f[0], f[1], f[2], kind); at.U.setXYZW(c, u[0], u[1], u[2], seed); at.L.setXYZW(c, day, brown, cut, occ); c++; }, end() { g.instanceCount = c; for (const k in at) { at[k].clearUpdateRanges(); at[k].addUpdateRange(0, c * 4); at[k].needsUpdate = true; } } };
  };
  const ground = leafSystem(420, true); ground.begin();
  for (let i = 0; i < 400; i++) { const x = -54 + R() * 108, z = -.6 - 27 * R() ** 1.2; if (Math.abs(z - W.trailZ(x)) < 1.9 || Math.hypot((x - 1) / 12, (z + 1) / 6.5) < 1 + R() * .3 || Math.hypot(x - W.DUMP.x, z - W.DUMP.z) < 3.5 || W.ENT.some(e => Math.hypot(x - e.x, z) < 3)) continue; const a = R() * 6.28, t = (R() - .5) * .7, s = 1 + R() * 1.5; ground.add(x, G(x, z) + .1 + R() * .12 + Math.abs(t) * s * .3, z, s, [Math.cos(a), Math.sin(t) * .5, Math.sin(a)], norm([-Math.sin(a), .25 + t * .5, Math.cos(a)]), 0, R(), 1, R() < .09 ? .15 : .8 + R() * .2, 0, 1); }
  ground.end();
  const bigLeaf = leafSystem(6, true), pieces = leafSystem(420, false);

  // ---------- small lumps: soil pellets, spent fungus, larvae, eggs, stones, clods ----------
  const blobs = (n, fine = 1) => {
    const s = new THREE.IcosahedronGeometry(1, fine), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', s.attributes.position); const at = { P: V4(n, 4), A: V4(n, 4), C: V4(n, 4), E: V4(n, 4) }; for (const k in at) g.setAttribute('i' + k, at[k]); g.instanceCount = 0;
    const m = new THREE.Mesh(g, mat(`attribute vec4 iP,iA,iC,iE; varying vec3 vN,vW,vO; varying vec4 vC,vE; void main(){ vec3 p=position; float s=iE.x, rough=iE.y; float d=1.+rough*(.28*sin(p.x*3.+s*40.)*sin(p.y*3.3+s*17.)+.2*sin(p.z*5.+s*70.+p.x*4.)+.1*sin(p.y*11.+p.x*7.+s*30.)); vec3 a=normalize(iA.xyz+vec3(.0001,0.,0.)); p*=d; if(iE.w>.5)p.y-=.28*p.x*p.x*(.35); float al=dot(p,a); p+=a*al*(iA.w-1.); vW=iP.xyz+p*iP.w; vec3 n=position; n=normalize(n-a*dot(n,a)*(1.-1./iA.w)); vN=n; vO=position*(1.+s); vC=iC; vE=iE; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`, `
      varying vec3 vN,vW,vO; varying vec4 vC,vE; void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); float g=noise(vO.xy*7.+vO.z*5.+vE.x*50.); vec3 c=vC.rgb*(1.-vE.y*.3+vE.y*g*.6); N=normalize(N+(g-.5)*.8*vE.y); float wax=1.-vE.y;
      float nl=max(mix(dot(N,uLamp),dot(N,uLamp)*.6+.4,wax),0.); vec3 i=c*uLampCol*(nl*1.15+.3)+uLampCol*pow(max(dot(N,normalize(uLamp+V)),0.),40.)*.35*wax; i*=vE.z; vec3 o=c*(uSunCol*max(dot(N,uSunDir),0.)*dapple(vW)+uSkyCol*(.7+.35*N.y)); gl_FragColor=vec4(tone(mix(i,o,vC.w)),1.); }`)); m.frustumCulled = false; scene.add(m);
    let c = 0; return { m, begin() { c = 0; }, get n() { return c; }, set n(v) { c = v; }, add(x, y, z, r, ax, ay, az, el, col, day, seed, rough, occ = 1, bend = 0) { if (c >= n) return; at.P.setXYZW(c, x, y, z, r); at.A.setXYZW(c, ax, ay, az, el); at.C.setXYZW(c, col[0], col[1], col[2], day); at.E.setXYZW(c, seed, rough, occ, bend); c++; }, end() { g.instanceCount = c; for (const k in at) { at[k].clearUpdateRanges(); at[k].addUpdateRange(0, c * 4); at[k].needsUpdate = true; } } };
  };
  const still = blobs(2600), loose = blobs(900, 2);
  still.begin();
  for (let i = 0; i < 150; i++) { const x = -46 + R() * 92, y = -3 - R() * 45; if (W.depth(x, y) > .01) continue; const r = .08 + R() ** 4 * .75, v = R(); still.add(x, y, -r * .45, r, R() - .5, (R() - .5) * .4, 0, 1 + R() * .6, [[.16, .125, .095], [.22, .165, .11], [.14, .08, .05]][v * 3 | 0], 0, R(), .55); }
  const RED = () => { const v = .7 + R() * .6; return [.15 * v, .068 * v, .03 * v]; }, OLD = () => { const v = .6 + R() * .8; return [.17 * v, .135 * v, .09 * v]; };
  for (let i = 0; i < 800; i++) { const e = W.ENT[R() * 3 | 0], a = R() * 6.28, q = e.r + .25 + R() ** 1.4 * 3.2, x = e.x + Math.cos(a) * q, z = -Math.abs(Math.sin(a) * q); still.add(x, G(x, z) + .03, z, .05 + R() * .07, 1, 0, 0, 1, RED(), 1, R(), .8); }
  for (let i = 0; i < 700; i++) { const a = R() * 6.28, q = Math.sqrt(R()) * 3.9, x = W.DUMP.x + Math.cos(a) * q, z = W.DUMP.z + Math.sin(a) * q * .9; still.add(x, G(x, z) + .04, z, .07 + R() * .09, 1, 0, 0, 1, OLD(), 1, R(), .9); }
  const base = still.n; still.end(); let ring = 0;
  const settle = (x, y, z, r, kind) => { still.n = base + ring++ % (2590 - base); const keep = Math.min(2590, base + ring); still.add(x, y, z, r, 1, 0, 0, 1, kind === 'waste' ? OLD() : RED(), 1, R(), .85); still.n = Math.max(keep, still.n); still.end(); };

  // ---------- rain, splashes, drifting dust ----------
  const rain = (() => { const n = 620, g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([R(), R(), R(), R()], i * 4); g.setAttribute('iR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = 0; const u = { uC: { value: new THREE.Vector3() } };
    const m = new THREE.Mesh(g, mat(`attribute vec4 iR; uniform vec3 uC; varying float vA; varying vec2 vQ; void main(){ float z=-28.*iR.z+1.; float sp=mix(1.9,2.8,iR.w); float t=fract(iR.y+uTime*sp); float x=uC.x+(iR.x-.5)*uC.y*1.7; vec3 p=vec3(x+position.x*.035-(t*6.+position.y*3.)*uWind*.06,0.,z); float y0=.3-z*.24; p.y=y0+(1.-t)*40.+(position.y+.5)*3.4; vA=.34*smoothstep(0.,.08,1.-t); vQ=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, `varying float vA; varying vec2 vQ; void main(){ gl_FragColor=vec4(tone(uSkyCol*1.5+uSunCol*.1+.02+uFlash),vA*(1.-abs(vQ.x)*2.)*smoothstep(-.5,0.,vQ.y)*smoothstep(.5,.3,vQ.y)); }`, u, { transparent: true, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 6; scene.add(m);
    const g2 = new THREE.InstancedBufferGeometry(), b2 = new THREE.PlaneGeometry(1, 1), n2 = 900, q = new Float32Array(n2 * 4); g2.index = b2.index; g2.setAttribute('position', b2.attributes.position); for (let i = 0; i < n2; i++) { const x = -50 + R() * 100, z = -.2 - R() ** 1.5 * 24; q.set([x, G(x, z), z, R()], i * 4); } g2.setAttribute('iR', new THREE.InstancedBufferAttribute(q, 4)); g2.instanceCount = 0;
    const m2 = new THREE.Mesh(g2, mat(`attribute vec4 iR; varying vec2 vQ; varying float vT; void main(){ float t=fract(uTime*2.1+iR.w*7.); vT=t; vQ=position.xy*2.; float s=.35+t*.95; vec3 p=iR.xyz+vec3(position.x*s*1.3,(position.y+.45)*s*.8,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, `varying vec2 vQ; varying float vT; void main(){ vec2 q=vQ; float y=q.y+.9, a=0.; for(int i=0;i<5;i++){ float f=float(i)-2.; vec2 c=vec2(f*.38*vT,1.7*vT*(1.-vT)*(1.6-abs(f)*.3)); a+=1.-smoothstep(.04,.13,length(vec2(q.x,y)-c)); } a+=(1.-smoothstep(.0,.07,abs(length(vec2(q.x,y*3.))-vT*.9)))*.6; gl_FragColor=vec4(tone(uSkyCol*1.8+.03+uFlash),clamp(a,0.,1.)*(1.-vT)*.6); }`, {}, { transparent: true, depthWrite: false })); m2.frustumCulled = false; m2.renderOrder = 5; scene.add(m2);
    return { set(k, cx, w) { g.instanceCount = Math.round(n * clamp(k, 0, 1)); g2.instanceCount = Math.round(n2 * clamp(k, 0, 1)); u.uC.value.set(cx, w, 0); } }; })();
  const puffs = (() => { const N = 24, list = [], at = V4(N, 4), at2 = V4(N, 4), g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(2, 2); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('iP', at); g.setAttribute('iQ', at2); g.instanceCount = 0; const m = new THREE.Mesh(g, mat(`attribute vec4 iP,iQ; varying vec2 vQ; varying vec4 vA; void main(){vQ=position.xy;vA=iQ;gl_Position=projectionMatrix*viewMatrix*vec4(iP.xyz+vec3(position.xy*iP.w,0.),1.);}`, `varying vec2 vQ; varying vec4 vA; void main(){ float n=fbm(vQ*1.6+vA.y*9.+uTime*.1); float a=smoothstep(1.,.1,length(vQ)+(n-.5)*.9)*vA.x; gl_FragColor=vec4(tone(vec3(.34,.2,.1)*mix(uLampCol,uSkyCol+uSunCol*.5,vA.z)),a); }`, {}, { transparent: true, depthWrite: false, depthTest: false })); m.frustumCulled = false; m.renderOrder = 8; scene.add(m);
    return { add(x, y, z, s, a, day = 0) { if (list.length < N) list.push({ x, y, z, s, a, t: 0, seed: R(), day }); }, step(dt) { let c = 0; for (let i = list.length; i--;) { const p = list[i]; p.t += dt; if (p.t > 6) { list.splice(i, 1); continue; } const k = p.t / 6; at.setXYZW(c, p.x, p.y + k * .5, p.z, p.s * (.4 + 1.1 * (1 - (1 - k) ** 3))); at2.setXYZW(c, p.a * Math.min(1, p.t * 5) * (1 - k) ** 1.5, p.seed, p.day, 0); c++; } g.instanceCount = c; at.needsUpdate = at2.needsUpdate = true; } }; })();

  return { SK, gardens, upload, pieces, bigLeaf, loose, settle, rain, puffs };
}
export const norm = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
