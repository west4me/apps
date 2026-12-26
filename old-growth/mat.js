/* Old Growth: one lighting model shared by everything in the forest.
   Low moon or sun behind the trees, light falling through canopy gaps, glow through leaves, wet shine, and layered mist. */
import * as T from './three.module.min.js?v=3';
const v3 = (x, y, z) => new T.Vector3(x, y, z);
export const U = {
  uTime: { value: 0 }, uSun: { value: v3(.25, .5, -.83).normalize() }, uSunC: { value: v3(1, 1, 1) }, uSky: { value: v3(1, 1, 1) }, uGnd: { value: v3(1, 1, 1) },
  uFogA: { value: v3(1, 1, 1) }, uFogB: { value: v3(1, 1, 1) }, uFogD: { value: .02 }, uWind: { value: 1 }, uPl: { value: v3(0, 0, 0) },
  uLP: { value: [v3(0, -99, 0), v3(0, -99, 0), v3(0, -99, 0)] }, uLC: { value: [v3(0, 0, 0), v3(0, 0, 0), v3(0, 0, 0)] }, uGobo: { value: null }, uFill: { value: 1 }, uWet: { value: 1 }
};
export const COMMON = `
uniform float uTime,uFogD,uWind,uFill,uWet;uniform vec3 uSun,uSunC,uSky,uGnd,uFogA,uFogB,uPl;uniform vec3 uLP[3];uniform vec3 uLC[3];uniform sampler2D uGobo;
vec3 fogCol(vec3 v){float s=max(dot(v,uSun),0.);float up=smoothstep(-.25,.75,v.y);return uFogA*(.42+1.05*up)+uFogB*(.22*pow(s,3.)+.75*pow(s,14.)+1.6*pow(s,90.));}
vec3 fogged(vec3 c,vec3 w){vec3 d=w-cameraPosition;float L=length(d);d/=L;float lo=exp(-max(w.y+1.,0.)*.075);float dens=uFogD*(.72+1.1*lo);float f=1.-exp(-pow(L*dens,1.35));return mix(c,fogCol(d),f);}
float gobo(vec3 w){vec2 p=w.xz-uSun.xz*(w.y/uSun.y);float a=texture2D(uGobo,p*.021+vec2(sin(uTime*.21),cos(uTime*.17))*.0016*uWind).r;return mix(a,1.,smoothstep(20.,44.,w.y));}
vec3 lit(vec3 alb,vec3 n,vec3 w,float ao,float trans,float gloss){
  vec3 V=normalize(cameraPosition-w);float g=gobo(w);float nl=dot(n,uSun);
  vec3 c=alb*mix(uGnd,uSky,n.y*.5+.5)*ao;
  c+=alb*uSunC*g*(max(nl,0.)*(1.-trans*.4)+trans*(max(-nl,0.)*.5+.22+1.1*pow(max(dot(-V,uSun),0.),3.)));
  float fr=pow(1.-max(dot(n,V),0.),4.);vec3 H=normalize(V+uSun);
  c+=gloss*uWet*(uSunC*g*pow(max(dot(n,H),0.),28.)*.34+fogCol(reflect(-V,n))*fr*.26*ao);
  for(int i=0;i<3;i++){vec3 d=uLP[i]-w;float l2=dot(d,d);c+=(alb+gloss*.03)*uLC[i]*(max(dot(n,d)/sqrt(l2),0.)*.8+.2)/(1.+l2*.16)*smoothstep(400.,100.,l2);}
  vec3 pd=cameraPosition+vec3(0.,.5,0.)-w;c+=alb*uFill*uSky*(max(dot(n,normalize(pd)),0.)*.8+.2)*exp(-dot(pd,pd)*.11);
  return c;}
float shade(vec3 w){vec3 d=w-uPl;float q=dot(d.xz,d.xz);return 1.-.55*exp(-dot(d,d)*70.)-.35*exp(-q*26.)*smoothstep(-7.,-.1,d.y)*step(d.y,.06);}
vec3 bump(vec3 n,vec3 w,vec2 uv,vec3 t){vec3 q0=dFdx(w),q1=dFdy(w);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 a=cross(q1,n),b=cross(n,q0);vec3 Tn=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y;float m=max(dot(Tn,Tn),dot(B,B));if(m<1e-14)return n;float k=inversesqrt(m);t=t*2.-1.;return normalize(Tn*t.x*k+B*t.y*k+n*t.z);}
`;
const VERT = `
uniform float uTime,uWind;uniform vec3 uPl;varying vec3 vW,vN;varying vec2 vUv;varying vec4 vC;varying float vR;attribute vec4 aC;
#ifdef GROW
uniform float uFar;
#endif
void main(){
  mat4 M=modelMatrix;
  #ifdef USE_INSTANCING
  M=modelMatrix*instanceMatrix;
  #endif
  vec3 ip=M[3].xyz;vR=fract(sin(dot(ip.xz,vec2(12.98,78.23)))*43758.5);vec3 p=position;
  #ifdef GROW
  p*=smoothstep(uFar,uFar*.7,distance(ip,cameraPosition));
  #endif
  vec4 w=M*vec4(p,1.);
  #ifdef SWAY
  float s=aC.a*uWind;float a=uTime*1.1+ip.x*.7+ip.z*.4;
  w.xyz+=vec3(sin(a+w.y*.18)+.45*sin(a*2.7+w.x*1.3),.35*sin(a*1.9+w.z*1.1),.7*cos(a*.8+w.y*.2)+.4*sin(a*3.1+w.z*1.7))*s*.05;
  #endif
  #ifdef PUSH
  vec2 d=w.xz-uPl.xz;float l=length(d);float k=smoothstep(.42,.05,l)*smoothstep(.5,.0,abs(ip.y-uPl.y))*max(w.y-ip.y,0.);w.xz+=d/max(l,.01)*k*.7;w.y-=k*.45;
  #endif
  vW=w.xyz;mat3 m3=mat3(M);vec3 s2=vec3(dot(m3[0],m3[0]),dot(m3[1],m3[1]),dot(m3[2],m3[2]));vN=normalize(m3*(normal/s2));vUv=uv;vC=aC;
  gl_Position=projectionMatrix*viewMatrix*w;}`;
const HEAD = COMMON + 'varying vec3 vW,vN;varying vec2 vUv;varying vec4 vC;varying float vR;uniform sampler2D tA,tAn,tB,tBn,tC,tCn;';
const BODY = {
  // Trunks, limbs and logs. vC.r = darkness, vC.g = how much moss, vC.b = 1 for cedar bark
  wood: `void main(){vec3 n=normalize(vN);vec3 an=abs(n);
    vec4 t=texture2D(tA,vUv);vec3 nn=bump(n,vW,vUv,texture2D(tAn,vUv).xyz);
    vec2 mu=an.y>.6?vW.xz*1.5:(an.x>an.z?vW.zy:vW.xy)*1.5;vec4 m=mix(texture2D(tB,mu),texture2D(tB,mu.yx*.61+.3),.45);vec3 mn=bump(n,vW,mu,texture2D(tBn,mu).xyz);
    float pat=texture2D(uGobo,vW.xz*.11+vW.y*.043).g+texture2D(uGobo,vW.zy*.31).b*.5;
    float k=smoothstep(.0,.35,vC.g*1.5+n.y*.95+(pat-.75)*1.5+(m.a-t.a)*.35-.62);
    vec3 alb=mix(t.rgb*t.rgb*(.8+vR*.5),m.rgb*m.rgb*1.15,k);nn=normalize(mix(nn,mn,k));
    float dt=texture2D(tB,mu*3.7).a;alb*=mix(1.,.45+1.1*dt,k);float ao=shade(vW)*vC.r*mix(.45+.75*t.a,.5+.7*m.a,k);
    gl_FragColor=vec4(fogged(lit(alb,nn,vW,ao,k*.25,mix(.9,.25,k)*(.3+t.a)),vW),1.);}`,
  leaf: `void main(){vec4 t=texture2D(tA,vUv);vec2 sz=vec2(textureSize(tA,0));vec2 dx=dFdx(vUv*sz),dy=dFdy(vUv*sz);float mip=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));
    float a=t.a*(1.+mip*.13);a=clamp((a-.42)/max(fwidth(a),.02)+.5,0.,1.)*smoothstep(.3,1.1+NEARF,distance(vW,cameraPosition));{vec3 ab=uPl-cameraPosition;float h=clamp(dot(vW-cameraPosition,ab)/dot(ab,ab),0.,1.);if(h<.93)a*=smoothstep(.06,.34,distance(vW,cameraPosition+ab*h));}if(a<.08)discard;
    vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;n=normalize(n+vec3(0.,.35,0.));
    vec3 alb=t.rgb*t.rgb*vC.rgb*(.75+vR*.5);alb=mix(vec3(dot(alb,vec3(.33))),alb,.88);alb*=mix(vec3(1.),vec3(1.12,.99,.82),step(.7,vR)*.6);
    gl_FragColor=vec4(fogged(lit(alb,n,vW,TAO,TTR,TGL),vW),a);}`,
  // Forest floor: feather moss over needle duff, darker and barer near trunks. vC = duff, wet, dark, bog
  ground: `void main(){vec3 n=normalize(vN);vec2 u=vW.xz;vec4 m=mix(texture2D(tA,u*.55),texture2D(tA,mat2(.8,.6,-.6,.8)*u*1.65),.62),m2=texture2D(tA,u*.13+.3),d=texture2D(tB,u*.62);
    vec3 mn=bump(n,vW,u*1.3,mix(texture2D(tAn,u*1.3).xyz,texture2D(tAn,u*.42).xyz,.4)),dn=bump(n,vW,u*.62,texture2D(tBn,u*.62).xyz);
    float pat=texture2D(uGobo,u*.043).g*.65+texture2D(uGobo,u*.17+.4).b*.45;
    float k=smoothstep(-.10,.18,pat-.80+vC.r*.85+(d.a-m.a)*.45);
    vec3 ma=m.rgb*m.rgb*(.66+m2.a*.62);ma=mix(vec3(dot(ma,vec3(.33))),ma,.86);ma*=mix(vec3(.84,.94,.92),vec3(1.16,1.04,.86),texture2D(uGobo,u*.031+.2).g);ma=mix(ma,mix(vec3(.2,.075,.03),vec3(.22,.19,.05),m2.a)*(.4+m.a),vC.a*smoothstep(.35,.75,pat)*.9);
    vec3 alb=mix(ma,d.rgb*d.rgb,k);n=normalize(mix(mn,dn,k));
    vec4 r=texture2D(tC,u*.7);alb=mix(alb,r.rgb*r.rgb*.42,vC.g);n=normalize(mix(n,bump(normalize(vN),vW,u*.7,texture2D(tCn,u*.7).xyz),vC.g));alb*=1.-vC.g*.35;
    {float dt=texture2D(tA,u*2.7).a;alb*=mix(1.,.42+1.15*dt,(1.-k)*(1.-vC.g));}float ao=shade(vW)*(1.-vC.b*.72)*(.45+.75*mix(mix(m.a,d.a,k),r.a,vC.g));
    gl_FragColor=vec4(fogged(lit(alb,n,vW,ao,.2*(1.-k),mix(.35,1.1,max(k*.6,vC.g))),vW),1.);}`,
  rock: `void main(){vec3 n=normalize(vN);vec3 an=abs(n);vec2 u=an.y>.6?vW.xz:(an.x>an.z?vW.zy:vW.xy);vec4 r=texture2D(tC,u*.6),m=texture2D(tB,u*.9);
    float pat=texture2D(uGobo,vW.xz*.13+vW.y*.05).g;float k=smoothstep(.0,.3,n.y*.9+(pat-.5)*1.7+(m.a-r.a)*.4-.42+vC.g);
    float dt=texture2D(tC,u*2.9).a;r.rgb*=.62+.72*dt;vec3 alb=mix(r.rgb*r.rgb*vC.r,m.rgb*m.rgb*1.1,k);vec3 nn=mix(bump(n,vW,u*.6,texture2D(tCn,u*.6).xyz),bump(n,vW,u*.9,texture2D(tBn,u*.9).xyz),k);
    gl_FragColor=vec4(fogged(lit(alb,normalize(nn),vW,.4+.7*mix(r.a,m.a,k),.1,.8),vW),1.);}`,
  // Plain painted things: cabin, mushrooms, owl, lantern. aC.a over 1 means it glows
  plain: `void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float g=texture2D(uGobo,vUv*vec2(.35,2.6)).b;vec3 alb=vC.rgb*(vC.a>1.?1.:.55+.9*g);vec3 c=vC.a>1.?vC.rgb*(vC.a-1.):lit(alb,n,vW,.85,TTR,vC.a);
    gl_FragColor=vec4(fogged(c,vW),1.);}`
};
export function mat(kind, tex, o = {}) {
  const u = Object.assign({}, U); for (const k in tex) u[k] = { value: tex[k] }; if (o.far) u.uFar = { value: o.far };
  const d = {}; if (o.sway) d.SWAY = 1; if (o.push) d.PUSH = 1; if (o.far) d.GROW = 1;
  const f = v => Number(v).toFixed(3);
  d.TAO = f(o.ao ?? .85); d.TTR = f(o.trans ?? 0); d.TGL = f(o.gloss ?? .3); d.NEARF = f(o.far ? -.75 : .5);
  return new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: HEAD + BODY[kind], uniforms: u, defines: d, side: o.side ?? (kind === 'leaf' ? T.DoubleSide : T.FrontSide), alphaToCoverage: kind === 'leaf' });
}
export const custom = (vs, fs, u, o) => new T.ShaderMaterial(Object.assign({ vertexShader: vs, fragmentShader: COMMON + fs, uniforms: Object.assign({}, U, u) }, o || {}));

/* ---------- The hour. Dusk, then the moon, then dawn. ---------- */
const S = (sun, az, el, sky, gnd, fa, fb, d, exp, warm, tint) => ({ sun, az, el, sky, gnd, fa, fb, d, exp, warm, tint });
export const LIGHT = [
  S([4.3, 3.55, 2.05], 2.66, .74, [.60, .72, .56], [.150, .175, .075], [.175, .245, .130], [.95, .98, .46], .0125, .98, .55, [1.02, 1.0, .95]),   // long June evening, sun still getting in
  S([2.5, 1.95, 1.05], 2.74, .56, [.50, .64, .55], [.115, .135, .075], [.150, .215, .150], [.72, .66, .34], .0140, 1.10, .9, [1.0, 1.0, .97]),     // sun going, clouds coming
  S([.72, .88, .84], 2.60, .62, [.34, .46, .42], [.065, .085, .065], [.078, .125, .112], [.26, .35, .31], .0165, 1.42, 1.7, [.95, 1.0, 1.0]),       // storm dusk
  S([3.4, 2.35, 1.25], 2.90, .40, [.72, .80, .72], [.150, .160, .090], [.300, .350, .260], [1.25, .85, .42], .0125, 1.0, .6, [1.04, 1.0, .93])      // morning after
];
export function setHour(h, out) {
  h = Math.max(0, Math.min(LIGHT.length - 1, h)); const i = Math.min(LIGHT.length - 2, h | 0), f = h - i, a = LIGHT[i], b = LIGHT[i + 1], m = (x, y) => x + (y - x) * f, mv = (t, x, y) => t.set(m(x[0], y[0]), m(x[1], y[1]), m(x[2], y[2]));
  mv(U.uSunC.value, a.sun, b.sun); mv(U.uSky.value, a.sky, b.sky); mv(U.uGnd.value, a.gnd, b.gnd); mv(U.uFogA.value, a.fa, b.fa); mv(U.uFogB.value, a.fb, b.fb);
  const az = m(a.az, b.az), el = m(a.el, b.el); U.uSun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
  U.uFogD.value = m(a.d, b.d); out.exp = m(a.exp, b.exp); out.warm = m(a.warm, b.warm); mv(out.tint, a.tint, b.tint);
}
