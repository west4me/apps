/* Shared light, fog and the final picture. Light in every place is worked out ahead of time and stored on the geometry as three numbers:
   how much open sky a point sees, how much of the cold main light, how much of the warm one. The shaders only have to color them. */
import * as T from './three.module.min.js?v=4';
export const V3 = T.Vector3, clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, damp = (k, dt) => 1 - Math.exp(-k * dt);
const c3 = () => ({ value: new T.Color() }), v3 = () => ({ value: new V3() });
export const U = { uT: { value: 0 }, uSky: c3(), uGnd: c3(), uKeyC: c3(), uKeyD: { value: new V3(0, 1, 0) }, uWarmC: c3(), uWarmP: v3(), uWarmDir: { value: 0 }, uFogA: c3(), uFogB: c3(), uFogT: c3(), uFog: { value: new T.Vector4(.03, .1, 0, 3) }, uWet: { value: .6 }, uWind: { value: 1 }, uSq: v3(), uSqR: { value: .16 }, uFlash: { value: 0 }, uEnv: { value: null }, uGlow: { value: 0 }, uFill: c3() };
export const COMMON = `precision highp float;
uniform vec3 uSky,uGnd,uKeyC,uKeyD,uWarmC,uWarmP,uFogA,uFogB,uFogT,uSq;uniform vec4 uFog;uniform float uT,uWarmDir,uWet,uFlash,uSqR,uGlow;
vec3 warmDir(vec3 p){return uWarmDir>.5?normalize(uWarmP):normalize(uWarmP-p);}
// air: cold near you, lit from inside by the warm light and by the sky overhead
vec3 airCol(vec3 rd){vec3 wd=normalize(uWarmP-(uWarmDir>.5?vec3(0.):cameraPosition));float w=max(dot(rd,wd),0.);vec3 c=mix(uFogA,uFogT,smoothstep(-.05,.75,rd.y));c+=uFogB*(pow(w,4.)*.07+pow(w,18.)*.30+pow(w,120.)*.75);c+=uKeyC*.05*pow(max(dot(rd,uKeyD),0.),6.);return c*(1.+uFlash*3.);}
vec3 fogged(vec3 c,vec3 p){vec3 d=p-cameraPosition;float L=length(d);vec3 rd=d/L;float h=uFog.y;float a=exp(-max(cameraPosition.y-uFog.z,-3.)*h),dy=rd.y*L*h;float I=abs(dy)>.001?(1.-exp(-dy))/dy:1.;float f=1.-exp(-uFog.x*L*(.35+a*I)*smoothstep(0.,uFog.w,L));return mix(c,airCol(rd),clamp(f,0.,1.));}
`;
export const custom = (vs, fs, uni = {}, o = {}) => new T.ShaderMaterial({ uniforms: { ...U, ...uni }, vertexShader: 'precision highp float;\n' + vs, fragmentShader: COMMON + fs, ...o });
/* packs: one gzipped file, a JSON head and typed arrays */
const AT = { float32: Float32Array, int8: Int8Array, uint8: Uint8Array, int16: Int16Array, uint16: Uint16Array, uint32: Uint32Array };
export async function loadPack(url, prog) {
  const r = await fetch(url + '?v=4'); if (!r.ok) throw new Error(url + ' ' + r.status); let b = await r.arrayBuffer(); const h = new Uint8Array(b, 0, 2);
  if (h[0] === 31 && h[1] === 139) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new Uint32Array(b, 0, 1)[0], head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), out = { meta: head.meta }; for (const k in head.a) { const [t, o, len, w] = head.a[k]; out[k] = new AT[t](b, 4 + n + o, len); out[k].w = w; } prog && prog(); return out;
}
export const tex = (url, o = {}) => new Promise((ok, no) => new T.TextureLoader().load(url + '?v=4', t => { t.wrapS = t.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.anisotropy = o.aniso || 4; t.colorSpace = T.NoColorSpace; t.flipY = false; ok(t); }, undefined, no));

/* ---------- the picture: bloom, haze glow, speed blur, grade, grain ---------- */
export function makePost(R) {
  const q = new T.Mesh(new T.PlaneGeometry(2, 2)), sc = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); q.frustumCulled = false; sc.add(q);
  const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', mk = (fs, u) => new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'precision highp float;varying vec2 v;\n' + fs, depthTest: false, depthWrite: false });
  const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...o }), main = rt({ depthBuffer: true, samples: 4 }), lv = [0, 1, 2, 3].map(() => rt()), up = [0, 1, 2].map(() => rt());
  const t = v => ({ value: v }), down = mk('uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1),float(i>>1))*2.-1.;vec3 s=min(texture2D(t,v+o*px).rgb,vec3(12.));c+=s;}c*=.25;float l=max(c.r,max(c.g,c.b));c*=mix(1.,smoothstep(.35,1.6,l),th);gl_FragColor=vec4(c,1.);}', { t: t(null), px: t(new T.Vector2()), th: t(0) });
  const upm = mk('uniform sampler2D a,b;uniform vec2 px;void main(){vec3 c=texture2D(b,v).rgb*.0;c+=texture2D(b,v+px*vec2(1.,1.)).rgb+texture2D(b,v+px*vec2(-1.,1.)).rgb+texture2D(b,v+px*vec2(1.,-1.)).rgb+texture2D(b,v+px*vec2(-1.,-1.)).rgb+2.*(texture2D(b,v+px*vec2(1.4,0.)).rgb+texture2D(b,v-px*vec2(1.4,0.)).rgb+texture2D(b,v+px*vec2(0.,1.4)).rgb+texture2D(b,v-px*vec2(0.,1.4)).rgb);gl_FragColor=vec4(texture2D(a,v).rgb+c/12.*.9,1.);}', { a: t(null), b: t(null), px: t(new T.Vector2()) });
  const fin = mk(`uniform sampler2D a,b;uniform vec2 asp;uniform float uTi,rush,fade,vig,expo,grain;uniform vec3 lift,gain;uniform vec2 ctr;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 tone(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 d=v-ctr;float r=length(d*asp);vec3 c;
 if(rush>.01){c=vec3(0.);float k=rush*.085*smoothstep(.16,.85,r);float j=h(v*917.+uTi)*.125;for(int i=0;i<8;i++)c+=texture2D(a,v-d*k*(float(i)/8.+j)).rgb;c*=.125;}else c=texture2D(a,v).rgb;
 c+=texture2D(b,v).rgb*.17;c*=expo*(1.-vig*smoothstep(.30,1.08,length((v-.5)*asp)));c=tone(c);
 float l=dot(c,vec3(.25,.6,.15));c=mix(vec3(l),c,1.10);c=c*gain+lift*(1.-c)*(1.-l);c+=(h(v*vec2(1931.,1217.)+fract(uTi))-.5)*grain*(1.-l*.6);
 gl_FragColor=vec4(pow(max(c,0.),vec3(1./2.2))*fade,1.);}`, { a: t(null), b: t(null), asp: t(new T.Vector2(1, 1)), uTi: t(0), rush: t(0), fade: t(1), vig: t(.62), expo: t(1), grain: t(.011), lift: t(new T.Color(.004, .012, .016)), gain: t(new T.Color(1, 1, 1)), ctr: t(new T.Vector2(.5, .46)) });
  const go = (m, to) => { q.material = m; R.setRenderTarget(to); R.render(sc, oc); }; let W = 4, H = 4;
  return { main, u: fin.uniforms, size(w, h, s) { W = w; H = h; if (main.samples !== s) { main.dispose(); main.samples = s; } main.setSize(w, h); let a = w >> 1, b = h >> 1; lv.forEach((r, i) => { r.setSize(Math.max(2, a), Math.max(2, b)); if (up[i]) up[i].setSize(Math.max(2, a), Math.max(2, b)); a >>= 1; b >>= 1; }); fin.uniforms.asp.value.set(w > h ? 1 : w / h, w > h ? h / w : 1).multiplyScalar(1.25); },
    draw(scene, cam) { R.setRenderTarget(main); R.clear(); R.render(scene, cam); let src = main; for (let i = 0; i < 4; i++) { down.uniforms.t.value = src.texture; down.uniforms.px.value.set(.5 / src.width * 2, .5 / src.height * 2); down.uniforms.th.value = i ? 0 : 1; go(down, lv[i]); src = lv[i]; } for (let i = 2; i >= 0; i--) { upm.uniforms.a.value = lv[i].texture; upm.uniforms.b.value = src.texture; upm.uniforms.px.value.set(1 / src.width, 1 / src.height); go(upm, up[i]); src = up[i]; } fin.uniforms.a.value = main.texture; fin.uniforms.b.value = up[0].texture; go(fin, null); } };
}
