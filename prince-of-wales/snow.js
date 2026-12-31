// Snow you can see: flakes in the air and prints on the ground. How much snow there is gets decided in winter.js.
import * as THREE from './three.module.min.js';
import { U } from './gfx.js?v=18';

// big slow flakes that drift with the wind, kept out from under roofs
export function flakes(n, at) {
  const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([at[i * 6], at[i * 6 + 1], at[i * 6 + 2]], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    vertexShader: 'uniform float uTime,uBlow,uGust;uniform vec4 uCab;uniform vec3 uRoof;varying float a;void main(){vec3 p=position;float k=fract(p.x*7.3);p.y-=uTime*(1.05+k*.7);p.x+=uBlow*.55+sin(uTime*.9+p.z*3.)*.35;p.z+=cos(uTime*.7+p.x*2.)*.3;p=mod(p-cameraPosition,vec3(30.,20.,30.))-vec3(15.,8.,15.);a=.85*(1.-smoothstep(9.,15.,length(p.xz)))*smoothstep(.4,1.4,length(p));{vec2 q=p.xz+cameraPosition.xz-uCab.xy;q=vec2(q.x*uCab.z-q.y*uCab.w,q.x*uCab.w+q.y*uCab.z);if(abs(q.x)<uRoof.x&&q.y>uRoof.y&&q.y<uRoof.z&&p.y<3.)a=0.;}gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);gl_PointSize=clamp((26.+k*22.)*projectionMatrix[1][1]/gl_Position.w,1.5,14.);}',
    fragmentShader: 'varying float a;uniform vec3 uFogC,uAmb;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(uFogC*1.25+uAmb*.4,a*smoothstep(.5,.15,r));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  m.frustumCulled = false; m.renderOrder = 6; m.layers.set(1); m.visible = false; return m;
}

// Prints: kind 0 is a boot, 1 a hoof, 2 a paw, 3 a hole in the ice. Each one is a flat patch of shadow, drawn a little toward the eye so the ground never hides it.
export class Prints {
  constructor(scene, n) {
    this.n = n; this.i = 0; this.L = []; const g = new THREE.PlaneGeometry(2.7, 2.7).rotateX(-Math.PI / 2); g.setAttribute('aK', this.k = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2));
    const m = this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
      vertexShader: 'attribute vec2 aK;varying vec2 q,k;void main(){q=position.xz;k=aK;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);float l=length(p.xyz);p.xyz*=1.-min(.5,.09*l)/l;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec2 q,k;uniform vec3 uAmb,uSunCol,uSun;float e(vec2 p,vec2 c,vec2 r){return length((p-c)/r);}void main(){float d;if(k.x<.5)d=min(e(q,vec2(0.,.42),vec2(.42,.52)),e(q,vec2(0.,-.52),vec2(.34,.38)));else if(k.x<1.5)d=min(e(q,vec2(-.3,0.),vec2(.27,.85)),e(q,vec2(.3,0.),vec2(.27,.85)));else if(k.x<2.5){d=e(q,vec2(0.,-.25),vec2(.55,.5));for(float i=-1.5;i<2.;i++)d=min(d,e(q,vec2(i*.36,.62-abs(i)*.16),vec2(.17,.24)));}else{d=0.;for(float i=0.;i<7.;i++){float w=i*.8976+.35*sin(i*4.1);d=max(d,dot(q,vec2(cos(w),sin(w)))/(.86+.16*sin(i*2.7)));}d=d*.93+.07*length(q);}float a=smoothstep(1.,.78,d),rim=k.x>2.5?0.:smoothstep(1.45,1.1,d)*(1.-a);vec3 L=uAmb+uSunCol*max(uSun.y,0.)*.3;vec3 c=k.x>2.5?vec3(.02,.03,.035):vec3(.2,.25,.35);if(k.x<2.5)c=mix(vec3(.74,.78,.84),c*mix(1.,.72,smoothstep(.9,.3,d)),a);else{a=smoothstep(1.,.96,d);c=mix(vec3(.3,.36,.39),c,smoothstep(.97,.88,d));}a=max(a,rim*.7);if(a<.01)discard;gl_FragColor=vec4(c*L,a*k.y);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }), n);
    m.count = 0; m.frustumCulled = false; m.renderOrder = 3; m.layers.set(1); scene.add(m); this.M = new THREE.Matrix4(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.Q = new THREE.Quaternion(); this.P = new THREE.Vector3(); this.S = new THREE.Vector3();
  }
  add(x, y, z, yaw, k, s, a = .8, tilt = 0) { const i = this.i; this.i = (i + 1) % this.n; this.L[i] = { x, y, z, yaw, k, s, a, tilt }; this.m.count = this.L.length; this.put(i); }
  put(i) { const p = this.L[i], o = U.uOrg.value; this.m.setMatrixAt(i, this.M.compose(this.P.set(p.x - o.x, p.y + .035, p.z - o.y), this.Q.setFromEuler(this.e.set(p.tilt, p.yaw, 0)), this.S.set(p.k === 0 ? p.s * .62 : p.s, 1, p.s))); this.k.setXY(i, p.k, p.a); this.m.instanceMatrix.needsUpdate = this.k.needsUpdate = true; }
  clear() { this.L = []; this.i = 0; this.m.count = 0; }
  // new snow fills them in, and a thaw takes them away
  fade(d) { const o = U.uOrg.value; if (this.ox !== o.x || this.oz !== o.y) { this.ox = o.x; this.oz = o.y; this.L.forEach((p, i) => this.put(i)); } if (!d || !this.L.length) return; for (let i = 0; i < this.L.length; i++) { const p = this.L[i]; if (p.a > 0) { p.a = Math.max(0, p.a - d); this.k.setXY(i, p.k, p.a); } } this.k.needsUpdate = true; }
}
