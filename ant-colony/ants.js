// The ants: a body sculpted from smooth-blended shapes, six jointed legs whose feet stay planted, and elbowed antennae.
import * as THREE from '../timewalk/three.module.min.js';
import { COMMON } from './light.js?v=1';

const len = Math.hypot;
const ell = (p, c, r) => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k = len(x, y, z), g = len(x / r[0], y / r[1], z / r[2]) || 1e-6; return k * (k - 1) / g; };
const cap = (p, a, b, ra, rb) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2], t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))); return len(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t); };
const su = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * .25; };
function body(p) { // model is 1 unit long, x forward, y up; symmetric in z
  const q = [p[0], p[1], Math.abs(p[2])];
  let h = su(ell(q, [.285, .232, .05], [.1, .083, .07]), ell(q, [.372, .2, .018], [.085, .062, .075]), .05);
  h = su(h, cap(q, [.43, .178, .05], [.49, .165, .035], .02, .015), .015); h = Math.min(h, cap(q, [.49, .165, .035], [.515, .163, .004], .014, .005));
  h = su(h, cap(q, [.225, .275, .07], [.185, .325, .088], .013, .003), .015); h = su(h, cap(q, [.3, .3, .055], [.285, .335, .062], .01, .004), .012);
  let t = su(ell(q, [.115, .213, 0], [.07, .058, .055]), ell(q, [.03, .208, 0], [.06, .05, .04]), .04);
  t = su(t, ell(q, [-.06, .198, 0], [.068, .046, .04]), .04); t = su(t, cap(q, [.13, .215, 0], [.23, .215, 0], .028, .024), .02);
  for (const [a, b] of [[[.115, .25, .035], [.13, .322, .075]], [[.035, .245, .025], [.025, .305, .055]], [[-.09, .232, .024], [-.15, .295, .05]]]) t = su(t, cap(q, a, b, .013, .003), .015);
  t = su(t, cap(q, [.11, .18, .03], [.11, .17, .045], .022, .018), .015); t = su(t, cap(q, [.03, .18, .025], [.03, .17, .04], .022, .018), .015); t = su(t, cap(q, [-.05, .175, .025], [-.05, .17, .04], .022, .018), .015);
  let w = su(ell(q, [-.155, .188, 0], [.034, .034, .026]), ell(q, [-.205, .19, 0], [.034, .037, .04]), .02); w = su(w, cap(q, [-.1, .185, 0], [-.24, .188, 0], .015, .018), .015);
  let g = ell(q, [-.325, .195, 0], [.122, .088, .088]);
  const d = su(su(h, t, .012), su(w, g, .015), .015);
  return [d, h < t && h < w ? 1 : g < w && g < t ? 2 : 0];
}
// surface nets: turn the sculpt into triangles
function mesh(f, lo, hi, h) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), V = new Float32Array(n[0] * n[1] * n[2]), at = (i, j, k) => i + n[0] * (j + n[1] * k);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) V[at(i, j, k)] = f([lo[0] + i * h, lo[1] + j * h, lo[2] + k * h])[0];
  const id = new Int32Array(V.length).fill(-1), P = [], I = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let m = 0, x = 0, y = 0, z = 0, c = 0; const v = []; for (let q = 0; q < 8; q++) { v[q] = V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) m |= 1 << q; } if (!m || m === 255) continue;
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b) && (v[a] < 0) !== (v[a | b] < 0)) { const t = v[a] / (v[a] - v[a | b]); x += (a & 1) + (b === 1 ? t : 0); y += (a >> 1 & 1) + (b === 2 ? t : 0); z += (a >> 2) + (b === 4 ? t : 0); c++; }
    id[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / c) * h, lo[1] + (j + y / c) * h, lo[2] + (k + z / c) * h);
  }
  const quad = (a, b, c, d, f) => f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c);
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const s = V[at(i, j, k)] < 0;
    if (s !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s);
    if (s !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s);
    if (s !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s);
  }
  return { P, I };
}
export function antGeometry(h, rings, sides) {
  const { P, I } = mesh(body, [-.48, .08, -.14], [.55, .36, .14], h), pos = [], nor = [], k = [], idx = [], e = .004;
  for (let i = 0; i < P.length; i += 3) { const p = [P[i], P[i + 1], P[i + 2]], g = [0, 1, 2].map(a => { const q = [...p], r = [...p]; q[a] += e; r[a] -= e; return body(q)[0] - body(r)[0]; }), L = len(...g) || 1; pos.push(...p); nor.push(...g.map(v => v / L)); k.push(body(p)[1], 0, 0, 0); }
  for (const i of I) idx.push(i);
  const tube = (kind, leg, segs) => { for (let s = 0; s < segs; s++) { const b = pos.length / 3; for (let r = 0; r <= rings; r++) for (let a = 0; a < sides; a++) { pos.push(0, 0, 0); nor.push(0, 1, 0); k.push(kind, leg, s + r / rings * .9999, a / sides * Math.PI * 2); } for (let r = 0; r < rings; r++) for (let a = 0; a < sides; a++) { const c = (a + 1) % sides, A = b + r * sides; idx.push(A + a, A + sides + a, A + c, A + c, A + sides + a, A + sides + c); } } };
  for (let l = 0; l < 6; l++) tube(3, l, 3); for (let l = 0; l < 2; l++) tube(4, l, 2);
  for (const s of [-1, 1]) { const b = pos.length / 3; for (let i = 0; i <= 4; i++) for (let j = 0; j < 6; j++) { const a = i / 4 * Math.PI, c = j / 6 * Math.PI * 2, n = [Math.sin(a) * Math.cos(c), Math.cos(a), Math.sin(a) * Math.sin(c)]; pos.push(.352 + n[0] * .019, .225 + n[1] * .019, s * .083 + n[2] * .014); nor.push(...n); k.push(5, 0, 0, 0); } for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const A = b + i * 6 + j, B = b + i * 6 + (j + 1) % 6; idx.push(A, B, A + 6, B, B + 6, A + 6); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 4)); g.setIndex(idx); return g;
}

const VERT = `
attribute vec4 aK, iP, iF, iU, iM; attribute vec2 iL;
uniform float uTime, uShadow; uniform vec3 uLamp, uSunDir;
varying vec3 vN, vW; varying vec4 vC; varying vec2 vL; varying vec3 vO;
void main(){
  float kind=aK.x, hs=iU.w, move=iM.x, gs=iM.w, dead=step(1.5,iM.y); vec3 p=position, n=normal; float tip=0.;
  vec3 neck=vec3(.2,.215,0.);
  if(kind>2.5&&kind<3.5){
    float j=floor(aK.y*.5+.01), sd=mod(aK.y,2.)*2.-1.;
    vec3 H=vec3(j<.5?.11:(j<1.5?.03:-.05),.172,sd*.042), F0=j<.5?vec3(.335,0.,sd*.25):(j<1.5?vec3(.03,0.,sd*.36):vec3(-.31,0.,sd*.3));
    float ph=fract(iF.w+mod(j+step(0.,sd),2.)*.5), fx, lift=0.;
    if(ph<.62) fx=mix(.11,-.11,ph/.62); else {float u=(ph-.62)/.38; fx=mix(-.11,.11,u*u*(3.-2.*u)); lift=.085*sin(3.1416*u);}
    vec3 F=F0+vec3(fx,lift,0.)*move; F=mix(F,vec3(H.x+.02,.05,sd*.1),dead);
    vec3 o=vec3(H.x-F.x,0.,H.z-F.z); o/=max(length(o),.01);
    vec3 A=F+o*.07+vec3(0.,.065,0.), HA=A-H; float d=min(length(HA),.395); vec3 t=HA/max(length(HA),.001); A=H+t*d;
    vec3 up=normalize(vec3(0.,1.,0.)-t*t.y); vec3 K=H+t*d*.5+up*sqrt(max(.0001,.04-d*d*.25));
    float s=aK.z, sg=floor(s), f=fract(s); vec3 a=sg<.5?H:(sg<1.5?K:A), b=sg<.5?K:(sg<1.5?A:F);
    float r=sg<.5?mix(.013,.011,f)+.008*sin(3.1416*f):(sg<1.5?mix(.0095,.0085,f)+.003*sin(3.1416*f):mix(.006,.003,f));
    vec3 T=normalize(b-a), N=normalize(cross(T,vec3(.01,.3,1.))), B=cross(T,N); n=cos(aK.w)*N+sin(aK.w)*B; p=mix(a,b,f)+n*r; tip=sg*.4;
  } else if(kind>3.5&&kind<4.5){
    float sd=aK.y*2.-1., q=uTime*(5.+iM.z*6.)+iU.w*20.+iP.w*90.+sd, am=.35+iM.z;
    vec3 a=vec3(.395,.235,sd*.04), b=a+vec3(.06+.02*sin(q*.7)*am,.085,sd*(.085+.015*sin(q*.5)*am)), c=b+vec3(.15,-.075+.06*sin(q)*am,sd*(.01+.05*sin(q*.8+1.)*am));
    float sg=floor(aK.z), f=fract(aK.z); vec3 s=sg<.5?a:b, e=sg<.5?b:c, T=normalize(e-s), N=normalize(cross(T,vec3(.01,1.,.2))), B=cross(T,N);
    n=cos(aK.w)*N+sin(aK.w)*B; p=mix(s,e,f)+n*(sg<.5?.0055:mix(.005,.009,f)); p=neck+(p-neck)*hs; tip=.5;
  } else if(kind>.5&&kind<1.5||kind>4.5){ p=neck+(p-neck)*hs; if(iM.y<1.5) p.y+=.012*sin(uTime*3.+iP.w*50.)*(1.-move)*(p.x-.2)*4.; }
  else if(kind>1.5) { vec3 g=vec3(-.225,.19,0.); p=g+(p-g)*gs; }
  vec3 f=iF.xyz,u=iU.xyz,r=cross(f,u); p.y+=(1.-dead)*.004*sin(iF.w*12.566)*move;
  if(dead>.5) {p.y=.3-p.y; n.y=-n.y;}
  vec3 L=iL.x>.5?uSunDir:uLamp; 
  if(uShadow>.5){ vec3 l=vec3(dot(L,f),max(dot(L,u),.5),dot(L,r)); p-=l*(p.y/l.y); p.y=.012; }
  vec3 w=iP.xyz+(f*p.x+u*p.y+r*p.z)*iP.w; vW=w; vN=normalize(f*n.x+u*n.y+r*n.z); vC=vec4(kind,iM.y,tip,hs); vL=iL; vO=p;
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`;
const FRAG = COMMON + `
varying vec3 vN, vW, vO; varying vec4 vC; varying vec2 vL;
void main(){
  vec3 N=normalize(vN), V=normalize(cameraPosition-vW); float t=vC.y;
  vec3 c=mix(vec3(.056,.0135,.0065),vec3(.1,.03,.013),clamp(t,0.,1.)); if(t>1.5) c=vec3(.032,.014,.009); if(t<0.) c=vec3(.011,.006,.006);
  if(vC.x>1.5&&vC.x<2.5){ c*=.72; float b=abs(fract((vO.x+.2)*16.)-.5); c*=.8+.4*smoothstep(.02,.12,b); }
  if(vC.x>4.5) c=vec3(.008); c*=1.+.5*vC.z; float g=noise(vO.xz*55.+vO.y*40.); c*=.72+.56*g; N=normalize(N+(g-.5)*.22);
  float under=1.-vL.x; vec3 L=uLamp, H; float ao=.55+.45*clamp(N.y*.5+.5,0.,1.), occ=vL.y;
  float nl=max(dot(N,L),0.), fr=pow(1.-max(dot(N,V),0.),3.);
  vec3 col=c*(uLampCol*(nl*1.5+.55*ao))*occ; H=normalize(L+V); col+=uLampCol*(pow(max(dot(N,H),0.),26.)*.085+fr*.05)*occ;
  float ns=max(dot(N,uSunDir),0.), dp=dapple(vW); vec3 o=c*(uSunCol*ns*dp+mix(uSkyCol,vec3(dot(uSkyCol,vec3(.33))),.7)*ao*1.25); H=normalize(uSunDir+V); o+=uSunCol*dp*pow(max(dot(N,H),0.),26.)*.05+uSkyCol*fr*.022;
  col=col*under+o*vL.x; gl_FragColor=vec4(tone(col),1.);
}`;
export const MAXA = 620;
export function antSystem(scene, U) {
  const A = { P: 4, F: 4, U: 4, M: 4, L: 2 }, buf = {}; for (const k in A) { buf[k] = new THREE.InstancedBufferAttribute(new Float32Array(MAXA * A[k]), A[k]); buf[k].setUsage(THREE.DynamicDrawUsage); }
  const inst = g => { const q = new THREE.InstancedBufferGeometry(); q.index = g.index; for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); for (const k in buf) q.setAttribute('i' + k, buf[k]); q.instanceCount = 0; return q; };
  const hi = inst(antGeometry(.0115, 5, 7)), mid = inst(antGeometry(.022, 2, 4)), lo = inst(antGeometry(.034, 1, 3));
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, uShadow: { value: 0 } } });
  const sh = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: COMMON + 'varying vec2 vL; void main(){gl_FragColor=vec4(.03,.014,.008,mix(.5,uShade,vL.x));}', uniforms: { ...U, uShadow: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -60, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp });
  const m = new THREE.Mesh(lo, mat), s = new THREE.Mesh(lo, sh); m.frustumCulled = s.frustumCulled = false; s.renderOrder = 2; scene.add(s, m);
  return { buf, tris: [hi, mid, lo].map(g => g.index.count / 3), draw(n, px) { // px: screen pixels per centimetre; far-off ants get a simpler body
    const g = px > 105 ? hi : px > 58 ? mid : lo, q = g === hi ? mid : lo; g.instanceCount = q.instanceCount = n; m.geometry = g; s.geometry = q; for (const k in buf) { buf[k].clearUpdateRanges(); buf[k].addUpdateRange(0, n * A[k]); buf[k].needsUpdate = true; } } };
}
