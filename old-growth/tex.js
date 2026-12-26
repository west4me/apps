/* Old Growth: every texture is made here when the game loads. No image files.
   Bark, moss, duff and rock are drawn by the graphics chip; leaves, fronds and boughs are painted on a canvas atlas. */
import * as T from './three.module.min.js?v=2';

const NOISE = `
precision highp float; varying vec2 vUv;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+7.1));}
float vn(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  float a=h21(mod(i,per)),b=h21(mod(i+vec2(1,0),per)),c=h21(mod(i+vec2(0,1),per)),d=h21(mod(i+vec2(1,1),per));
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fbm(vec2 p,vec2 per){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p,per);p*=2.;per*=2.;a*=.5;}return s;}
vec3 wor(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h22(mod(i+g,per)+.5);float d=length(g+o-f);
    if(d<a){b=a;a=d;id=h21(mod(i+g,per)+3.3);}else if(d<b)b=d;}return vec3(a,b,id);}
`;
const FRAG = {
  // Sitka spruce and hemlock: loose plates with dark cracks, gray crust lichen
  scaly: `void main(){vec2 u=vUv;vec2 wp=vec2(fbm(u*6.,vec2(6.)),fbm(u*6.+3.,vec2(6.)))-.5;vec2 w=u*vec2(9.,4.)+wp*vec2(2.6,2.2);
    vec3 c=wor(w,vec2(9.,4.)),c2=wor(u*vec2(26.,13.)+wp*3.,vec2(26.,13.));float e=c.y-c.x,plate=smoothstep(.0,.42,e);float chip=smoothstep(.0,.3,c2.y-c2.x);float f=fbm(u*vec2(24.,12.),vec2(24.,12.)),g=fbm(u*vec2(80.,30.),vec2(80.,30.));
    float h=plate*(.34+.34*c.z)+chip*.20*(.5+c2.z)+f*.3+g*.16;
    vec3 col=mix(vec3(.05,.037,.03),mix(vec3(.115,.088,.07),vec3(.165,.14,.12),c2.z*.6+c.z*.4),smoothstep(.25,.75,h));col*=.5+f*1.;
    float l=smoothstep(.54,.7,fbm(u*5.+9.,vec2(5.))*.75+g*.25);col=mix(col,vec3(.2,.225,.195)*(.5+g*.9),l*.7);
    gl_FragColor=vec4(sqrt(col),h);}`,
  // Redcedar: long stringy strips
  cedar: `void main(){vec2 u=vUv;float wv=(vn(u*vec2(4.,3.),vec2(4.,3.))-.5)*.10;float s=vn(vec2((u.x+wv)*18.,u.y*4.),vec2(18.,4.)),s2=vn(vec2((u.x+wv)*52.,u.y*11.),vec2(52.,11.)),s3=vn(vec2((u.x+wv)*150.,u.y*34.),vec2(150.,34.));
    float r=1.-abs(s*2.-1.);float h=smoothstep(.0,.55,r)*.6+s2*.3+s3*.14;
    vec3 col=mix(vec3(.03,.017,.012),vec3(.155,.088,.06),h);col=mix(col,vec3(.125,.112,.1)*(.5+h*.7),smoothstep(.42,.7,fbm(u*5.,vec2(5.)))*.7);
    gl_FragColor=vec4(sqrt(col),h);}`,
  // Feather moss: little starry clumps over soft cushions
  moss: `void main(){vec2 u=vUv;vec3 a=wor(u*22.,vec2(22.)),b=wor(u*46.+vec2(.3),vec2(46.));float big=fbm(u*5.,vec2(5.)),fine=vn(u*150.,vec2(150.));
    float ang=atan(fract(u.y*46.)-.5,fract(u.x*46.)-.5);
    float h=(1.-a.x)*.5+(1.-b.x)*.34+fine*.16;h*=.6+big*.8;
    vec3 col=mix(vec3(.014,.021,.007),vec3(.112,.112,.042),smoothstep(.2,.85,h));col=mix(col,vec3(.17,.165,.05),smoothstep(.62,.95,h)*.8);
    col=mix(col,col*vec3(.55,.85,.6),smoothstep(.45,.65,vn(u*7.+2.,vec2(7.))));col*=.75+a.z*.5;
    gl_FragColor=vec4(sqrt(col),h);}`,
  // Forest floor: needles, twigs, rot-red wood crumbs
  duff: `float nd(vec2 u,float n,float a,float sd){vec2 p=u*n;float m=0.;vec2 i=floor(p),f=fract(p);
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 id=mod(i+g,vec2(n));vec2 o=h22(id+sd);float an=h21(id+sd+5.)*6.283;vec2 d=g+o-f;vec2 dr=vec2(cos(an),sin(an));
        float al=clamp(dot(-d,dr),-.62,.62);float ds=length(-d-dr*al);m=max(m,smoothstep(.075,.02,ds)*(.45+.55*h21(id+sd+8.)));}return m;}
    void main(){vec2 u=vUv;float a=nd(u,26.,0.,0.),b=nd(u,19.,0.,17.),c=nd(u,9.,0.,31.),f=fbm(u*9.,vec2(9.)),g=vn(u*90.,vec2(90.));
    float h=f*.45+a*.25+b*.25+c*.2;vec3 col=mix(vec3(.018,.012,.008),vec3(.085,.052,.03),f+g*.25);col=mix(col,vec3(.21,.13,.066),a*.7);col=mix(col,vec3(.15,.082,.04),b*.65);col=mix(col,vec3(.19,.155,.12),c*.6);
    gl_FragColor=vec4(sqrt(col),h);}`,
  // Limestone and creek rock
  rock: `void main(){vec2 u=vUv;float f=fbm(u*6.,vec2(6.)),g=fbm(u*24.,vec2(24.));vec2 wp=vec2(f,fbm(u*6.+3.,vec2(6.)))-.5;vec3 c=wor(u*4.+wp*2.2,vec2(4.));float cr=smoothstep(.0,.05,c.y-c.x);cr=mix(1.,cr,smoothstep(.4,.62,fbm(u*3.+7.,vec2(3.))));float pit=vn(u*60.,vec2(60.));
    float h=f*.62+g*.42+cr*.10+pit*.08;vec3 col=mix(vec3(.06,.068,.066),vec3(.225,.235,.22),f*.75+g*.5-.05)*(.62+.38*cr);col=mix(col,vec3(.03,.035,.03),smoothstep(.55,.75,fbm(u*9.+5.,vec2(9.)))*.6);gl_FragColor=vec4(sqrt(col),h);}`,
  // Creek bed: rounded stones of a few sizes over grit
  gravel: `vec4 st(vec2 u,float n,float sd){vec2 p=u*n;vec3 c=wor(p+sd,vec2(n));float r=smoothstep(.50,.08,c.x);return vec4(vec3(c.z),r);}
    void main(){vec2 u=vUv;float f=fbm(u*8.,vec2(8.)),g=vn(u*140.,vec2(140.));vec3 col=vec3(.05,.045,.036)*(.5+g);float h=.12*g;
    for(int i=0;i<3;i++){float n=i==0?34.:i==1?17.:8.;vec4 s=st(u+(vec2(vn(u*n*2.,vec2(n*2.)),vn(u*n*2.+5.,vec2(n*2.)))-.5)*.35/n,n,float(i)*.0);float on=i==2?step(.55,s.x):i==1?step(.3,s.x):1.;float hh=(sqrt(s.w)*(.35+.25*float(i)))*on;if(hh>h){h=hh;float t=fract(s.x*7.3);col=mix(mix(vec3(.05,.055,.055),vec3(.16,.15,.13),t),vec3(.115,.07,.05),step(.86,t))*(.45+.7*s.w)*(.7+f*.6);}}
    gl_FragColor=vec4(sqrt(col),h*.8+f*.1);}`,
  // Light coming through the canopy: big soft gaps with a few hard-edged ones
  gobo: `void main(){vec2 u=vUv;float f=fbm(u*4.,vec2(4.)),g=fbm(u*14.+4.,vec2(14.)),k=vn(u*44.,vec2(44.));
    float v=smoothstep(.44,.66,f*.68+g*.32+(k-.5)*.10);gl_FragColor=vec4(v,f,g,1.);}`
};
const NORM = `uniform sampler2D t;uniform float px,st;varying vec2 vUv;void main(){float l=texture2D(t,vUv-vec2(px,0)).a,r=texture2D(t,vUv+vec2(px,0)).a,d=texture2D(t,vUv-vec2(0,px)).a,u=texture2D(t,vUv+vec2(0,px)).a;
  gl_FragColor=vec4(normalize(vec3((l-r)*st,(d-u)*st,1.))*.5+.5,texture2D(t,vUv).a);}`;

export function gpuTextures(renderer, small) {
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2));
  sc.add(quad);
  const V = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  function pass(frag, uniforms, size) {
    const rt = new T.WebGLRenderTarget(size, size, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
    rt.texture.anisotropy = 4;
    quad.material = new T.ShaderMaterial({ vertexShader: V, fragmentShader: frag, uniforms: uniforms || {}, depthTest: false, blending: T.NoBlending });
    renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(null); quad.material.dispose();
    return rt.texture;
  }
  const S = small ? 512 : 1024, out = {};
  for (const k of ['scaly', 'cedar', 'moss', 'duff', 'rock', 'gravel']) {
    out[k] = pass(NOISE + FRAG[k], null, S);
    out[k + 'N'] = pass(NORM, { t: { value: out[k] }, px: { value: 1 / 512 }, st: { value: { scaly: 3.2, cedar: 3.4, moss: 2.6, duff: 2.2, rock: 2.2, gravel: 3 }[k] } }, S);
  }
  out.gobo = pass(NOISE + FRAG.gobo, null, 512);
  quad.geometry.dispose();
  return out;
}

/* ---------- Painted leaves. Each cell has its stem at the bottom middle. ---------- */
export const CELL = { hemlock: 0, spruce: 1, cedar: 2, fern: 3, club: 4, skunk: 5, berry: 6, beard: 7, bunch: 8, moss: 9, sedge: 10, cotton: 11, dead: 12, salmon: 13 };
export function atlas(small) {
  const C = small ? 256 : 512, N = 4, cv = document.createElement('canvas'); cv.width = cv.height = C * N;
  const g = cv.getContext('2d', { willReadFrequently: true }); let seed = 7;
  const R = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
  const hsl = (h, s, l) => `hsl(${h},${s}%,${l}%)`;
  const line = (x, y, x2, y2, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); };
  const leaf = (x, y, a, len, wid, c, rib) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(wid, -len * .25, wid * .9, -len * .7, 0, -len); g.bezierCurveTo(-wid * .9, -len * .7, -wid, -len * .25, 0, 0); g.fill(); if (rib) { line(0, 0, 0, -len * .94, Math.max(1, wid * .08), rib); } g.restore(); };
  const D = {
    hemlock() { needles(2.6, 8.5, [118, 22, 17], [96, 27, 30], .95, 15); },
    spruce() { needles(2.6, 11, [140, 16, 17], [128, 18, 28], .8, 12); },
    cedar() {
      const twig = (x, y, a, len, d) => { let px = x, py = y; const n = Math.max(3, len / [19, 13, 9][d] | 0); for (let i = 0; i < n; i++) { const q = i / n, s = len / n; a += .012 * (a > 0 ? 1 : -1) + R(-.05, .05); const nx = px + Math.sin(a) * s, ny = py - Math.cos(a) * s; line(px, py, nx, ny, d ? 4.6 * (1 - q * .5) : 6, hsl(92 + R(16), 26, 18 + 13 * q + R(6))); if (d < 2) for (const sd of [-1, 1]) if (R() < .88) twig(nx, ny, a + sd * R(.45, .85), len * (d ? .2 : .42) * (1 - q * .7) * R(.5, 1.1), d + 1); px = nx; py = ny; } };
      twig(256, 508, 0, 470, 0);
    },
    fern() {
      line(256, 512, 256, 20, 5, hsl(70, 35, 28));
      for (let i = 0; i < 34; i++) { const q = i / 34, y = 480 - 460 * q, len = 215 * Math.pow(Math.sin(Math.PI * Math.min(1, .16 + q * .84)), .8) + 6; for (const s of [-1, 1]) { const a = s * (1.42 - q * .5); const n = Math.max(3, len / 9 | 0); for (let k = 0; k < n; k++) { const t = k / n, x = 256 + Math.sin(a) * len * t, yy = y - Math.cos(a) * len * t; for (const z of [-1, 1]) leaf(x, yy, a + z * 1.05, 17 * (1 - t * .75) * (1 - q * .45) + 3, 5.5, hsl(92 + R(16), 34, 19 + R(10) + 9 * t)); } line(256, y, 256 + Math.sin(a) * len, y - Math.cos(a) * len, 1.6, hsl(74, 40, 34)); } }
    },
    club() {
      g.save(); g.translate(256, 300); const lobes = [[0, 225], [.72, 215], [-.72, 215], [1.42, 190], [-1.42, 190], [2.15, 150], [-2.15, 150]];
      for (const [a, l] of lobes) { g.save(); g.rotate(a); g.fillStyle = hsl(76 + R(8), 38, 27 + R(5)); g.beginPath(); g.moveTo(0, 30); const st = 14; for (let i = 0; i <= st; i++) { const t = i / st, w = 82 * Math.sin(Math.PI * Math.min(1, .22 + t * .78)); g.lineTo(w + (i % 2 ? 9 : -3), -l * t); } g.lineTo(0, -l - 14); for (let i = st; i >= 0; i--) { const t = i / st, w = 82 * Math.sin(Math.PI * Math.min(1, .22 + t * .78)); g.lineTo(-w - (i % 2 ? 9 : -3), -l * t); } g.closePath(); g.fill(); g.restore(); }
      for (const [a, l] of lobes) { g.save(); g.rotate(a); line(0, 0, 0, -l, 5, hsl(64, 46, 52)); for (let i = 1; i < 7; i++) for (const s of [-1, 1]) line(0, -l * i / 8, s * 46, -l * i / 8 - 38, 2, hsl(66, 42, 45)); g.restore(); }
      for (let i = 0; i < 900; i++) { const a = R(6.28), r = R(210); g.fillStyle = `hsla(${50 + R(30)},50%,${R() < .5 ? 22 : 50}%,.22)`; g.beginPath(); g.arc(Math.sin(a) * r, Math.cos(a) * r, R(2, 7), 0, 7); g.globalCompositeOperation = 'source-atop'; g.fill(); } g.globalCompositeOperation = 'source-over'; g.restore();
    },
    skunk() {
      const gr = g.createLinearGradient(120, 0, 400, 0); gr.addColorStop(0, hsl(94, 36, 20)); gr.addColorStop(.48, hsl(86, 38, 31)); gr.addColorStop(.52, hsl(90, 38, 23)); gr.addColorStop(1, hsl(94, 36, 27));
      g.fillStyle = gr; g.beginPath(); g.moveTo(244, 510); g.bezierCurveTo(236, 400, 70, 330, 90, 190); g.bezierCurveTo(105, 90, 210, 30, 256, 8); g.bezierCurveTo(302, 30, 407, 90, 422, 190); g.bezierCurveTo(442, 330, 276, 400, 268, 510); g.fill();
      line(256, 510, 256, 20, 9, hsl(76, 45, 56)); for (let i = 0; i < 11; i++) for (const s of [-1, 1]) { g.strokeStyle = hsl(80, 44, 46); g.lineWidth = 2.2; g.beginPath(); const y = 400 - i * 32; g.moveTo(256, y); g.quadraticCurveTo(256 + s * 90, y - 20, 256 + s * (130 - Math.abs(i - 5) * 9), y - 84); g.stroke(); }
    },
    berry() {
      const br = (x, y, a, len, d) => { const n = 7; let px = x, py = y; for (let i = 0; i < n; i++) { a += R(-.16, .16); const nx = px + Math.sin(a) * len / n, ny = py - Math.cos(a) * len / n; line(px, py, nx, ny, d ? 3 : 6, hsl(24, 32, 24)); if (d || i > 1) for (const s of [-1, 1]) { const red = R() < .08; leaf(nx, ny, a + s * R(.6, 1.25), R(30, 46), 13, red ? hsl(18, 46, 30) : hsl(92 + R(20), 30, 21 + R(13)), 'rgba(200,215,140,.35)'); } if (!d && i > 0 && i < 6) br(nx, ny, a + (i % 2 ? 1 : -1) * R(.55, .9), len * .45, 1); if (d && R() < .06) { g.fillStyle = hsl(232, 34, 26); g.beginPath(); g.arc(nx, ny + 7, 6, 0, 7); g.fill(); } px = nx; py = ny; } };
      br(256, 510, 0, 440, 0);
    },
    beard() {   // hangs: top of the drape is the stem end
      for (let i = 0; i < 46; i++) { let x = 256 + R(-150, 150), y = 510 - Math.pow(Math.abs(x - 256) / 150, 2) * 120 - R(50), a = R(-.1, .1); const len = Math.min(y - 8, R(110, 490) * (1 - Math.abs(x - 256) / 230)), n = 16, c = hsl(78 + R(16), 13, 38 + R(18)); for (let k = 0; k < n; k++) { a += R(-.24, .24); a *= .85; const nx = x + Math.sin(a) * len / n, ny = y - Math.cos(a) * len / n; line(x, y, nx, ny, 2.6 * (1 - k / n) + .8, c); if (k % 2) line(nx, ny, nx + R(-16, 16), ny - R(10, 24), 1.1, c); x = nx; y = ny; } }
    },
    bunch() {
      g.translate(256, 256); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + R(-.1, .1), c = hsl(94 + R(14), 42, 29 + R(8)); g.save(); g.rotate(a); leaf(0, 0, 0, 225, 86, c, hsl(80, 40, 50)); for (const s of [-1, 1]) for (const k of [22, 44]) { g.strokeStyle = 'rgba(190,210,130,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -16); g.bezierCurveTo(s * k * 1.4, -70, s * k * 1.2, -150, 0, -212); g.stroke(); } g.restore(); }
      for (let i = 0; i < 9; i++) { const a = R(6.28), r = R(24); g.fillStyle = hsl(6, 78, 40 + R(12)); g.beginPath(); g.arc(Math.sin(a) * r, Math.cos(a) * r, 15, 0, 7); g.fill(); g.fillStyle = 'rgba(255,220,200,.6)'; g.beginPath(); g.arc(Math.sin(a) * r - 4, Math.cos(a) * r - 5, 3.5, 0, 7); g.fill(); }
    },
    moss() {
      for (let i = 0; i < 30; i++) { const x = R(40, 472), h = R(190, 460) * (1 - Math.abs(x - 256) / 520); let a = R(-.3, .3), px = x, py = 512; const n = h / 13 | 0; for (let k = 0; k < n; k++) { const q = k / n; const nx = px + Math.sin(a) * 13, ny = py - Math.cos(a) * 13; const c = hsl(68 + R(18), 40, 13 + 20 * q + R(6)); line(px, py, nx, ny, 5, c); for (const s of [-1, 1]) leaf(nx, ny, a + s * R(.7, 1.1), 30 * (1 - q * .6), 6, c); a += R(-.09, .09); px = nx; py = ny; } }
    },
    sedge() { for (let i = 0; i < 46; i++) { const x = 256 + R(-70, 70), a = R(-.55, .55), l = R(240, 500); g.strokeStyle = hsl(54 + R(34), 30, 24 + R(17)); g.lineWidth = R(3, 6); g.beginPath(); g.moveTo(x, 512); g.quadraticCurveTo(x + a * 60, 512 - l * .6, x + a * 330, 512 - l * (1 - Math.abs(a) * .35)); g.stroke(); } },
    cotton() { for (let i = 0; i < 7; i++) { const x = 256 + R(-60, 60), a = R(-.4, .4), l = R(330, 440), ex = x + a * 220, ey = 512 - l; line(x, 512, ex, ey, 3, hsl(58, 32, 34)); for (let k = 0; k < 60; k++) { const b = R(6.28), r = R(12, 40); line(ex, ey, ex + Math.sin(b) * r, ey + Math.cos(b) * r * .8 + 8, 2.4, `hsla(48,30%,${80 + R(14)}%,.75)`); } } D.sedge0(); },
    sedge0() { for (let i = 0; i < 14; i++) { const x = 256 + R(-50, 50), a = R(-.6, .6); line(x, 512, x + a * 160, 512 - R(120, 240), 4, hsl(46 + R(20), 40, 30 + R(10))); } },
    dead() { const br = (x, y, a, len, w) => { let px = x, py = y; const n = 6; for (let i = 0; i < n; i++) { a += R(-.2, .2); const nx = px + Math.sin(a) * len / n, ny = py - Math.cos(a) * len / n; line(px, py, nx, ny, w * (1 - i / n * .7), hsl(40, 12, 36 + R(10))); if (w > 1.6) br(nx, ny, a + (i % 2 ? 1 : -1) * R(.5, 1), len * .42, w * .5); px = nx; py = ny; } }; br(256, 512, 0, 470, 11); },
    salmon() { // salmonberry and foamflower: three-part leaves on an arching cane
      line(256, 512, 256, 90, 6, hsl(28, 34, 30)); for (let i = 0; i < 9; i++) { const y = 470 - i * 46, s = i % 2 ? 1 : -1; const cx = 256 + s * 66, cy = y - 34; line(256, y, cx, cy, 3, hsl(60, 30, 34)); const c = hsl(88 + R(18), 34, 23 + R(11)); for (const a of [0, 1.05, -1.05]) leaf(cx, cy, s * .9 + a, 78, 26, c, 'rgba(200,220,150,.5)'); } leaf(256, 92, 0, 84, 28, hsl(86, 42, 36), 'rgba(200,220,150,.5)'); }
  };
  function needles(w, len, a, b, flat, nt) {
    const twig = (x, y, an, L, d) => {
      const n = Math.max(4, L / 5 | 0); let px = x, py = y;
      line(x, y, x + Math.sin(an) * L, y - Math.cos(an) * L, d ? 2.4 : 7, hsl(26, 24, 22));
      for (let i = 0; i < n; i++) {
        const q = i / n; px = x + Math.sin(an) * L * q; py = y - Math.cos(an) * L * q;
        for (const s of [-1, 1]) { const t = Math.min(1, q * .75 + R(.35)), an2 = an + s * R(.7, 1.2), l = len * (1 - q * .35) * R(.75, 1.15); line(px, py, px + Math.sin(an2) * l, py - Math.cos(an2) * l, w, hsl(a[0] + (b[0] - a[0]) * t + R(-5, 5), a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + R(-4, 4))); }
      }
    };
    for (let i = 0; i < nt; i++) { const q = i / nt; for (const s of [-1, 1]) { const y = 488 - 430 * (q + R(.03)), an = s * R(.72, 1.12) * flat, L = 232 * (1 - q * .8) * Math.min(1, .5 + q * 4) * R(.62, 1.08); twig(256, y, an, L, 1); for (let k = 1; k < 4; k++) { const t = k / 4; if (L * (1 - t) > 30) { const z = k % 2 ? 1 : -1; twig(256 + Math.sin(an) * L * t, y - Math.cos(an) * L * t, an + z * R(.5, .8), L * .3 * R(.6, 1.1), 1); } } } }
    twig(256, 512, 0, 495, 0);
  }
  for (const k in CELL) { const i = CELL[k]; g.save(); g.beginPath(); g.rect(i % N * C, (i / N | 0) * C, C, C); g.clip(); g.translate(i % N * C, (i / N | 0) * C); g.scale(C / 512, C / 512); g.translate(256, 256); g.scale(.96, .96); g.translate(-256, -256); g.lineCap = 'round'; D[k](); g.restore(); }
  // Clear pixels get the leaf's own average color, so edges don't go dark in the distance
  const im = g.getImageData(0, 0, C * N, C * N), d = im.data;
  for (let cy = 0; cy < N; cy++) for (let cx = 0; cx < N; cx++) {
    let r = 0, gg = 0, b = 0, n = 0; for (let y = 0; y < C; y += 3) for (let x = 0; x < C; x += 3) { const i = ((cy * C + y) * C * N + cx * C + x) * 4; if (d[i + 3] > 200) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; } }
    if (!n) continue; r /= n; gg /= n; b /= n;
    for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const i = ((cy * C + y) * C * N + cx * C + x) * 4; if (d[i + 3] < 40) { d[i] = r; d[i + 1] = gg; d[i + 2] = b; } }
  }
  const t = new T.DataTexture(new Uint8Array(d.buffer), C * N, C * N, T.RGBAFormat); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  return { tex: t, canvas: cv };
}
