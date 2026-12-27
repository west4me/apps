/* Dead Drift: letting a trout go, the way you see it: standing in the river, looking down through the moving surface at the trout you're holding by the tail.
   Everything is lit by one sun and one sky. What's underwater is drawn first, bent toward the surface the way water bends it; then the surface goes
   over the top, rippling, with the sky in it; then whatever sticks out into the air: arms, the net's hoop, the trout's wet back and fin.
   landing.js says what happens when. This draws the whole picture, or says it can't (ok() is false) and landing.js paints a simpler one.
   Units are inches at the size the fish is drawn: x to the right (the tail, and downstream), y up from the surface, z toward you.
   The hand's shape comes from MakeHuman, and its skin from photographs of real hands; the trout wear skins made from photographs of real trout,
   models/trout, one a species (all public domain, models/LICENSE.txt). The river bottom was built stone by
   stone in Blender and photographed from above (bed.webp, and bedn.webp for its slopes and heights); water.webp holds ripples and the net of
   light that ripples throw. */
(function(root){
'use strict';
var S=root.Sim,clamp=S.clamp,lerp=S.lerp,smooth=S.smooth,PI=Math.PI;

/* ---------- Shaders ---------- */
var HEAD='#version 300 es\nprecision highp float;precision highp sampler2DShadow;\n',
 VIEW=['uniform vec2 scale,at;uniform float D,mode;uniform vec3 eye,aim,up,fw,sunD;uniform vec4 lx,ly,lz;',
 // where a point shows on screen. mode 0: underwater, seen through a flat surface; 1: straight; 2: from the sun, for shadows
 'vec4 straight(vec3 p){vec3 q=p-aim;float w=D+dot(q,fw);return vec4(vec2(q.x,dot(q,up))*D*scale+at*w,(w-D)/90.*w,w);}',
 'vec4 place(vec3 p){if(mode>1.5)return vec4(dot(lx,vec4(p,1.)),dot(ly,vec4(p,1.)),dot(lz,vec4(p,1.)),1.);if(mode>.5)return straight(p);if(p.y>=0.){vec4 c=straight(p);c.z=-.98*c.w;return c;}',
 ' vec2 d=p.xz-eye.xz;float R=length(d),h=eye.y,e=-p.y,r=R*h/(h+e/1.33);for(int i=0;i<4;i++){float a=sqrt(r*r+h*h),b=sqrt((R-r)*(R-r)+e*e),f=r/a-1.33*(R-r)/b,g=h*h/(a*a*a)+1.33*e*e/(b*b*b);r=clamp(r-f/g,R*h/(h+e),R);}',
 ' vec4 c=straight(vec3(eye.x+d.x*r/max(R,1e-4),0.,eye.z+d.y*r/max(R,1e-4)));c.z=(e/24.-.98)*c.w;return c;}'].join('\n'),
 // light, shared by everything
 LIGHT=['uniform float t,mode,sun,night,cloud,soft;uniform sampler2D wat;uniform highp sampler2DShadow shad;uniform vec4 lx,ly,lz,oc[16];uniform vec3 sunD,sunC,skyC,eye,ext,fog,green,aim;uniform float bedY;',
 'float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
 'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}',
 'float fbm(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*8.7)*.08;}',
 'vec3 film(vec3 c){c*=mix(1.05+.75*cloud,1.25,night);c=max(vec3(0.),c-.006);c=pow(c/.32,vec3(1.12))*.32;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}',
 // how much sun gets here past the fish, the hands and the net
 'float shade(vec3 P,vec3 n){vec4 q=vec4(P+n*.10,1.);vec3 c=vec3(dot(lx,q),dot(ly,q),dot(lz,q))*.5+.5;if(any(lessThan(c.xy,vec2(.01)))||any(greaterThan(c.xy,vec2(.99))))return 1.;c.z-=.0016;float s=0.,r=(.35+clamp(-P.y,0.,14.)*.10)*length(lx.xyz)*.5;for(int i=0;i<12;i++){float a=float(i)*2.4+h2(gl_FragCoord.xy)*6.28,d=sqrt((float(i)+.5)/12.);s+=texture(shad,vec3(c.xy+vec2(cos(a),sin(a))*d*r,c.z));}return s/12.;}',
 // the net of light: sharp on the bottom, soft just under the surface
 'vec3 caus(vec3 P){vec2 q=(P.xz-sunD.xz/sunD.y*P.y)/13.5;float l=clamp(3.8+P.y*.42,.2,3.8);vec2 w=(textureLod(wat,q*.45+vec2(-t*.05,t*.02),2.).rg-.5)*.17;vec2 a=q*vec2(.80,1.)+w+vec2(-t*.075,t*.012),b=q*vec2(.57,.74)-w.yx*1.2+vec2(.37-t*.050,.61-t*.021);vec2 e=vec2(.0011,.0005);',
 ' vec3 m=vec3(textureLod(wat,a-e,l).b,textureLod(wat,a,l).b,textureLod(wat,a+e,l).b),k=vec3(textureLod(wat,b-e,l).b,textureLod(wat,b,l).b,textureLod(wat,b+e,l).b);m=(m*m*4.6+k*k*3.4)*1.02+m*k*1.5;return mix(vec3(1.),m,smoothstep(.0,-2.6,P.y));}',
 // stand-in balls darken what's tucked in close to them
 'float hid(vec3 P,vec3 n){float o=1.;for(int i=0;i<16;i++){if(oc[i].w<=0.)continue;vec3 d=oc[i].xyz-P;float r=oc[i].w,q=dot(d,d);o*=1.-.60*clamp(r*r/max(q,r*r*.6),0.,1.)*smoothstep(-.3,.8,dot(n,d)/sqrt(q))*smoothstep(r*3.2,r*.9,sqrt(q));}return o;}',
 'vec3 lamp(vec3 P,vec3 n,float w){if(night<.5)return vec3(0.);vec3 d=eye+vec3(0.,3.,0.)-P;float r=length((P-aim).xz*vec2(.72,1.));return vec3(1.,.93,.80)*1.5*exp(-pow(r/11.,2.))*max(0.,(dot(n,normalize(d))+w)/(1.+w));}',
 // light through the water on the way down, and on the way back up
 'vec3 down(vec3 P){return exp(-ext*max(0.,-P.y)*1.25);}',
 'vec3 back(vec3 c,vec3 P){float d=max(0.,-P.y)*1.2;vec3 e=exp(-ext*d);return c*e+fog*(1.-exp(-d*.030));}',
 'vec3 amb(vec3 P,vec3 n){vec3 g=P.y<0.?vec3(.26,.22,.15)*(sunC*.30+skyC*.5):green*.5*skyC+vec3(.02);return mix(g,skyC,smoothstep(-.9,.9,n.y));}',
 // what a mirror would see: sky with soft cloud, and the far bank's trees standing up into it
 'vec3 envir(vec3 r){r=normalize(r);float e=r.y,a=r.x/max(.15,abs(r.z)+.25);float tr=.60+.24*vn(vec2(a*2.2+3.,3.))+.12*vn(vec2(a*6.,9.));',
 ' vec3 s=mix(vec3(.95,1.02,1.06),vec3(.34,.56,.92),smoothstep(.35,1.,e));float c=smoothstep(.42,.75,fbm(vec2(a*1.3+4.,e*3.4)));s=mix(s,vec3(1.25),max(c*.75,cloud));s=mix(s,vec3(.02,.035,.075),night);',
 ' vec3 g=green*(.10+.45*fbm(vec2(a*9.,e*15.)))*mix(1.,.06,night);return mix(g,s,smoothstep(tr-.16,tr+.16,e));}',
 'out vec4 O;void put(vec3 c,vec3 P,float a){if(mode<.5)O=vec4(sqrt(clamp(back(c,P)*.4,0.,1.))*a,soft>.5?a:clamp(-P.y/24.,0.,1.));else O=vec4(film(c)*a,a);}',
 'float tide(vec2 p){return .02+(vn(p*vec2(.8,1.5)-vec2(t*2.2,0.))-.5)*.26+(vn(p*vec2(2.6,4.)-vec2(t*4.,t))-.5)*.10;}',
 // the thin bright line where water climbs whatever stands in it
 'vec3 brim(vec3 c,vec3 P){float y=P.y-tide(P.xz)+.02;return mix(c,c*.55+vec3(.34,.38,.38)*(skyC+.0)*.6,smoothstep(.055,.02,y)*.6);}'].join('\n');

// the river bottom: painted once, as lit by the sky and as lit by the sun, then only read
var BV='in vec2 a;uniform vec4 box,bcam;uniform vec3 beye,baim;uniform float topY;out vec3 P,Q;out vec4 W;void main(){P=vec3(mix(box.x,box.y,a.x),topY,mix(box.z,box.w,a.y));vec4 c=place(P);gl_Position=c;vec2 d=P.xz-eye.xz;float R=length(d),h=eye.y,e=-P.y,r=R*h/(h+e/1.33);for(int i=0;i<4;i++){float A=sqrt(r*r+h*h),B=sqrt((R-r)*(R-r)+e*e);r-=(r/A-1.33*(R-r)/B)/(h*h/(A*A*A)+1.33*e*e/(B*B*B));}Q=vec3(eye.x+d.x*r/R,0.,eye.z+d.y*r/R);d=P.xz-beye.xz;R=length(d);r=R*h/(h+e/1.33);for(int i=0;i<4;i++){float A=sqrt(r*r+h*h),B=sqrt((R-r)*(R-r)+e*e);r-=(r/A-1.33*(R-r)/B)/(h*h/(A*A*A)+1.33*e*e/(B*B*B));}vec3 q=vec3(beye.x+d.x*r/R,0.,beye.z+d.y*r/R)-baim;float w=D+dot(q,fw);W=vec4(vec2(q.x,dot(q,up))*D*bcam.xy+bcam.zw*w,0.,w);}',
 BF=[LIGHT,'in vec3 P,Q;uniform float topY,sel,seed;uniform sampler2D bed,bedn;uniform vec3 tint;const float HM=2.6;vec2 U(vec3 p){return p.xz/40.+seed;}',
 'float H(vec3 p){return bedY+textureLod(bedn,U(p),1.2).b*HM;}',
 'void main(){vec3 d=normalize(P-Q);d/=-d.y;float st=(topY-bedY)/64.;vec3 p=P;for(int i=0;i<64;i++){if(p.y<H(p))break;p+=d*st;}vec3 a=p-d*st;for(int i=0;i<6;i++){vec3 m=(a+p)*.5;if(m.y<H(m))p=m;else a=m;}',
 ' vec3 c=pow(textureLod(bed,U(p),0.).rgb,vec3(2.2))/1.25;float l=dot(c,vec3(.3,.55,.15));c=mix(vec3(l),c,.80)*tint;c=mix(c,l*vec3(1.12,.86,.40),.30);c*=.62*(.55+2.4*l);',
 ' vec2 s=textureLod(bedn,U(p),0.).rg*2.-1.;vec3 n=normalize(vec3(-s.x,sqrt(max(.05,1.-dot(s,s))),-s.y));',
 ' float sh=1.;vec3 q=p+n*.05;vec3 sd=sunD/sunD.y*.22;for(int i=0;i<14;i++){q+=sd;sh=min(sh,1.-clamp((H(q)-q.y)*3.5,0.,1.));}',
 ' float dp=clamp((p.y-bedY)/HM,0.,1.);c*=mix(.62,1.12,smoothstep(.05,.6,dp));O=vec4(sqrt(clamp((sel<.5?c*1.5:c*max(0.,dot(n,sunD))*sh*2.),0.,1.)),dp);}'].join('\n'),
 BR=[LIGHT,'in vec3 P,Q;in vec4 W;uniform sampler2D bedA,bedS;uniform vec2 res;uniform float topY;uniform vec4 silt[3];uniform vec3 mud;',
 'void main(){vec2 uv=W.xy/W.w*.5+.5;vec4 A=texture(bedA,uv),B=texture(bedS,uv);vec3 d=normalize(P-Q);d/=-d.y;vec3 p=P+d*(topY-(bedY+A.a*2.6));vec3 a=A.rgb*A.rgb/1.5,s=B.rgb*B.rgb/2.;',
 ' float sh=shade(p,vec3(0,1,0));float big=smoothstep(1.,.35,length((p.xz-vec2(1.,-2.))/vec2(15.,8.)))*.16;',
 ' vec3 c=(s*sunC*caus(p)*sh+a*skyC*(.92-.46*(1.-sh)-big))*down(p)+a*lamp(p,vec3(0,1,0),0.)*down(p);',
 ' for(int i=0;i<3;i++)if(silt[i].w>0.){vec2 q=(p.xz-silt[i].xy)/silt[i].z;float r=length(q);float k=silt[i].w*smoothstep(1.,.1,r+(fbm(p.xz*.55+float(i)*9.-t*.5)-.5)*1.3);c=mix(c,mud*(sunC*.5*sh+skyC)*down(p),clamp(k,0.,.85));}',
 ' put(c,p,1.);}'].join('\n');

// the surface
var WV='in vec2 a;uniform vec4 box;out vec3 P;void main(){P=vec3(mix(box.x,box.y,a.x),0.,mix(box.z,box.w,a.y));gl_Position=straight(P);}',
 WF=[LIGHT,'in vec3 P;uniform sampler2D below,rip;uniform vec2 res,scale;uniform vec4 rbox;uniform vec3 up;uniform float D,rough;',
 'vec2 lean(vec2 p){vec2 f=vec2(-t,0.);vec2 s=(texture(wat,p*vec2(.022,.034)+f*.16*vec2(.022)*20.*.35).rg-.5)*.9+(texture(wat,p.yx*vec2(.066,.046)+vec2(.3,-t*.21)).gr-.5)*.62+(texture(wat,p*vec2(.105,.17)+vec2(-t*.55,t*.03)).rg-.5)*.20;return s*rough;}',
 // bubbles riding on it: bright round the rim, with one glint, and near clear in the middle
 'float bub(vec2 q,float den){vec2 i=floor(q),f=fract(q);float o=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),k=i+g;if(h2(k+41.)>den)continue;float r=.17+.36*h2(k+5.);vec2 c=(g+.5+(vec2(h2(k),h2(k+17.))-.5)*.7-f)/r;float d=length(c);o=max(o,max(smoothstep(1.,.86,d)*(.22+.78*smoothstep(.5,.95,d)),smoothstep(.30,.12,length(c-vec2(.32,.36)))));}return o;}',
 'void main(){vec2 uv=gl_FragCoord.xy/res;vec2 rq=(P.xz-rbox.xy)/rbox.zw;vec4 rt=texture(rip,rq);vec2 rs=(rt.rg-128./255.)*2.4*step(0.,rq.x)*step(rq.x,1.)*step(0.,rq.y)*step(rq.y,1.);vec2 s=lean(P.xz)+rs;',
 ' vec3 N=normalize(vec3(-s.x,1.,-s.y)),V=normalize(P-eye);float w=D+dot(P-aim,cross(vec3(1,0,0),up)*-1.);',
 // look through it: the deeper a thing is, the further a ripple moves it
 ' vec2 k=scale*D/w*.5*.27*vec2(1.,up.z);float d0=texture(below,uv).a*24.;float d1=texture(below,uv+s*d0*k).a*24.;float d=min(d0,d1);vec2 o=s*d*k;vec3 c=vec3(texture(below,uv+o*1.03).r,texture(below,uv+o).g,texture(below,uv+o*.97).b);c=c*c/.4;',
 ' float f=.02+.98*pow(1.-clamp(dot(-V,N),0.,1.),5.);vec3 r=reflect(V,N);r.y=abs(r.y);vec3 sk=envir(r);c=c*(1.-f)+max(sk-.05,0.)*min(1.,f*mix(2.0,1.5,cloud));',
 ' c+=sunC*pow(max(0.,dot(normalize(r),normalize(sunD*vec3(1.,1.,1.2)))),1800.)*.20*(1.-cloud);', // sparks off the steepest faces
 // white water: a skin of small bubbles, torn into threads
 ' float fo=rt.b;',
 ' if(fo>.01){vec2 p=P.xz+s*.25-vec2(t*5.5,0.),wp=p+(vec2(vn(p*.8),vn(p*.8+7.))-.5)*1.6;float b=fbm(wp*.8),k=min(fo,1.),veil=smoothstep(.80-k*.62,1.16-k*.44,b);vec3 wh=(sunC*.24*shade(P,vec3(0,1,0))+skyC*.62);',
 '  float big=bub(p*2.3,veil*1.1-.18),mid=bub(p*5.2+3.,veil*1.35-.1),fine=bub(p*11.+8.,veil*1.6);c=mix(c,wh*.70,veil*veil*.50);c=mix(c,wh*(.55+.65*fine),fine*.55*smoothstep(.02,.3,veil));c=mix(c,wh*(.5+.75*mid),mid*.62);c=mix(c,wh*(.45+.85*big),big*.62);}',
 ' c*=1.-.30*dot(uv-.5,uv-.5)*1.6;O=vec4(film(c),1.);}'].join('\n');

// the trout. T: along the body, and round it from the ridge of the back; M: the middle and half depth there
var FV='in vec3 p,n;in vec2 u;in float k;in vec2 m;out vec3 P,N;out vec2 T,M;out float K;void main(){P=p;N=n;T=u;K=k;M=m;gl_Position=place(p);}',
 FF=[LIGHT,'in vec3 P,N;in vec2 T,M;in float K;uniform sampler2D tex;uniform float gone,len,sil,real,seed;uniform vec4 eyeb;uniform vec3 axis;',
 // a trout photographed on its side, wrapped round the body. The photo already holds the scales and spots; its fine light and dark give them relief here
 'vec2 lay(float t,float ph){float R=.55,q=ph<R?R+(R-ph)*.8:ph>2.72?5.44-ph:ph;return vec2(.022+t*.955,.2525-(M.x+M.y*cos(q))*1.19375);}',
 'void skin(){vec3 n=normalize(N),V=normalize(eye-P);float t0=T.x,ph=abs(T.y),on=smoothstep(.22,.30,t0)*(1.-smoothstep(.78,.86,t0));',
 ' vec2 w=(vec2(vn(vec2(t0*9.+seed,ph*1.3)),vn(vec2(t0*9.+seed+40.,ph*1.3)))-.5)*vec2(.030,.30)*on;float tt=t0+w.x,pp=ph+w.y*smoothstep(0.,.5,ph)*smoothstep(3.1,2.4,ph);vec2 uv=lay(tt,pp);',
 ' vec4 c=texture(tex,uv,.55);c.rgb/=max(c.a,.3);float l0=dot(c.rgb,vec3(.3,.55,.15));vec2 px=vec2(1./2048.,1./1638.)*1.3;',
 ' float a=dot(texture(tex,uv+vec2(px.x,0.)).rgb,vec3(.3,.55,.15))-dot(texture(tex,uv-vec2(px.x,0.)).rgb,vec3(.3,.55,.15)),b=dot(texture(tex,uv-vec2(0.,px.y)).rgb,vec3(.3,.55,.15))-dot(texture(tex,uv+vec2(0.,px.y)).rgb,vec3(.3,.55,.15));',
 ' vec3 ax=normalize(axis-n*dot(axis,n)),rd=cross(n,ax)*sign(T.y);vec3 g=n;n=normalize(n-(ax*a-rd*b)*.75*smoothstep(.02,.10,ph));',
 ' vec3 m=pow(max(c.rgb,0.),vec3(2.2));float rid=smoothstep(.6,.0,ph);m*=mix(vec3(1.),vec3(.62,.64,.60),rid);float bl=dot(m,vec3(.3,.55,.15));m=mix(vec3(bl),m,1.)*.56;',
 // the eye: a black pupil, a bright thread of gold round it, then a darker flecked iris set into the lid
 ' vec2 ed=(vec2(uv.x,uv.y*.8)-vec2(eyeb.x,eyeb.y*.8))/eyeb.z;float er=length(ed);if(er<1.05&&T.y>0.){float pu=er*(1.+.10*smoothstep(0.,-.5,ed.x)*-1.),fk=vn(vec2(atan(ed.y,ed.x)*7.,er*5.));vec3 ir=mix(vec3(.30,.19,.065),vec3(.070,.045,.020),smoothstep(.58,.92,er))*(.40+.65*fk);ir=mix(ir,vec3(.36,.24,.085),smoothstep(.08,.0,abs(pu-.55)));ir=mix(vec3(.003),ir,smoothstep(.48,.54,pu));m=mix(m,ir,smoothstep(1.05,.84,er));}',
 ' float o=hid(P,g),sh=shade(P,g),d=dot(n,sunD),ndv=max(0.,dot(n,V));vec3 ca=P.y<0.?mix(vec3(1.),caus(P),.85):vec3(1.);',
 ' vec3 x=m*(sunC*ca*sh*pow(max(0.,(d+.12)/1.12),1.15)*1.08+amb(P,n)*mix(vec3(.45,.36,.28),vec3(1.),o)*1.0)*down(P)+m*lamp(P,n,.1);',
 // silver plates under a clear skin: bright scales flash, dark spots don't
 ' vec3 r=reflect(-V,n);vec3 hue=.5+.5*cos(6.28*(vec3(0.,.33,.67)+ndv*.9+l0*.7+t0*1.3));vec3 si=mix(vec3(1.),hue*1.5,.20)*mix(m*1.5+.06,vec3(.9),sil*.45)*smoothstep(.10,.62,l0);',
 ' float fl=pow(max(0.,dot(normalize(r+vec3(0.,.15,0.)),sunD)),9.);x+=si*(sunC*ca*sh*fl*(.13+.34*sil)+skyC*smoothstep(-.1,.9,r.y)*(.05+.10*sil)*o)*down(P);',
 // the body thins into the tail: the light on it turns into the light on the fin, so the two meet without a line
 ' float tl=smoothstep(.79,.885,t0);if(tl>0.){vec3 fc=pow(max(c.rgb,0.),vec3(2.2));fc*=.56*mix(2.3,1.,smoothstep(.01,.20,dot(fc,vec3(.3,.5,.2))));x=mix(x,fc*(sunC*ca*sh*(.30+.50*max(0.,dot(normalize(cross(ax,rd)+vec3(0.,.4,0.)),sunD)))+amb(P,g)*.9)*down(P)+fc*lamp(P,n,.6),tl*.8);}',
 // the eye is a wet dome
 ' if(er<1.&&T.y>0.){vec3 dn=normalize(g+(ax*ed.x-rd*ed.y)*.75);vec3 q=reflect(-V,dn);x=x*.92+envir(q)*(.03+.5*pow(1.-max(0.,dot(dn,V)),4.))+sunC*sh*pow(max(0.,dot(q,sunD)),220.)*3.;}',
 ' if(mode>.5){float f=.025+.75*pow(1.-ndv,5.);vec3 wn=normalize(g+(n-g)*.35+(vec3(vn(P.xz*3.+t*.6),vn(P.xz*3.+9.),vn(P.zx*3.+4.))-.5)*.16);r=reflect(-V,wn);x=x*.84+envir(r)*f+sunC*sh*(pow(max(0.,dot(r,sunD)),260.)*4.+pow(max(0.,dot(r,sunD)),30.)*.20);x=brim(x,P);}',
 ' put(x,P,1.-gone);}',
 'void main(){vec4 c;vec3 n=normalize(N),V=normalize(eye-P);if(mode>.5&&mode<1.5&&P.y<tide(P.xz))discard;if(mode<.5&&P.y>.3)discard;',
 ' if(K>.5){c=texture(tex,T);if(c.a<.04||(K>1.01&&K<1.259))discard;if(mode>1.5){O=vec4(1.);return;}c.rgb=pow(c.rgb/c.a,vec3(2.2));float l=dot(c.rgb,vec3(.3,.5,.2));if(real>.5)c.rgb*=.58*mix(2.3,1.,smoothstep(.01,.20,l));else{c.rgb=mix(vec3(l),c.rgb,.62);c.rgb=pow(c.rgb,vec3(1.18))*.62;}',
 '  if(dot(n,V)<0.)n=-n;float o=hid(P,n),sh=shade(P,vec3(0.));vec3 ca=P.y<0.?caus(P):vec3(1.);float d=dot(n,sunD);',
 // a wet sheet you can partly see through: lit from the front, and glowing when lit from behind
 '  vec3 x=c.rgb*(sunC*ca*sh*(.26+.52*max(0.,d)+.42*max(0.,-d))+amb(P,n)*(.55+.45*o))*down(P)+c.rgb*lamp(P,n,.6);float a=c.a*mix(.95,mix(.62,.80,real),smoothstep(.05,.45,l));if(real>.5&&K>1.01&&K<1.6&&T.x>.8){float rt=1.-smoothstep(.885,.955,(T.x-.022)/.955);x*=1.+.12*rt;a=mix(a,c.a,rt);}if(real<.5&&abs(T.x-.755)<.03&&K>1.01&&K<1.6&&T.y<.25)x*=.55;',
 '  if(mode>.5){vec3 r=reflect(-V,n);float f=.04+.6*pow(1.-max(0.,dot(n,V)),4.);x+=envir(r)*f*.45+sunC*pow(max(0.,dot(r,sunD)),60.)*.10*sh;a=min(1.,a+.12);x=brim(x,P);}put(x,P,a*(1.-gone));return;}',
 ' if(mode>1.5){O=vec4(1.);return;}',
 ' if(real>.5){skin();return;}',
 ' float ph=abs(T.y),t0=T.x,sd=sign(T.y);const float R0=.66;float q=ph<R0?R0+(R0-ph)*.85:ph;float uo=ph<R0?(R0-ph)*sd*.016*smoothstep(.18,.3,t0):0.;float y=M.x+M.y*cos(q);c=texture(tex,vec2(.022+(t0+uo)*.955,(.202-y*.955)/.8));c.rgb=pow(c.rgb/max(c.a,.3),vec3(2.2));',
 ' float rid=smoothstep(R0,.05,ph);c.rgb*=mix(vec3(1.),vec3(.50,.53,.52),rid);float bl=dot(c.rgb,vec3(.3,.5,.2));c.rgb=mix(vec3(bl),c.rgb,.68-.24*sil);c.rgb=pow(max(c.rgb,1e-4),vec3(1.22))*.80;',
 // scales: small overlapping plates, each tipped a little its own way
 ' float ss=.0050,row=ph*M.y*.88/(ss*.60),ri=floor(row),cu=t0/ss+mod(ri,2.)*.5+vn(vec2(t0*24.,row*.12))*.6,ci=floor(cu),px=max(fwidth(t0/ss),1e-4),body=smoothstep(.205,.235,t0)*(1.-smoothstep(.84,.875,t0)),fine=body*smoothstep(.62,.22,px);',
 ' vec2 sf=vec2(cu-ci,row-ri);float r1=h2(vec2(ci,ri)),r2=h2(vec2(ci+31.,ri+7.)),e=sf.x+1.6*(sf.y-.5)*(sf.y-.5),rim=smoothstep(.62,.95,e)*(1.-smoothstep(1.02,1.3,e));',
 ' vec3 ax=normalize(axis-n*dot(axis,n)),rd=cross(n,ax);n=normalize(n+(ax*((sf.x-.5)*.20-rim*.26+(r1-.5)*.22)+rd*((r2-.5)*.24+(sf.y-.5)*.10))*fine);',
 ' float mot=fbm(vec2(t0*60.,ph*9.)),hd=1.-body;n=normalize(n+(ax*(vn(vec2(t0*150.,ph*26.))-.5)+rd*(vn(vec2(t0*150.+9.,ph*26.))-.5))*.16*hd);c.rgb*=(.86+.28*mot)*(1.+(r1-.5)*.42*fine)*(1.-rim*.42*fine)*(1.+.22*fine*smoothstep(.5,.15,abs(e-.35)));',
 ' float o=hid(P,n),sh=shade(P,normalize(N)),d=dot(n,sunD),fl=smoothstep(.75,1.25,ph);vec3 ca=P.y<0.?caus(P):vec3(1.);',
 ' vec3 x=c.rgb*(sunC*ca*sh*pow(max(0.,(d+.10)/1.10),1.25)*1.12+amb(P,n)*o*1.0)*down(P)+c.rgb*lamp(P,n,.1);',
 // silver under the skin: it flashes back whatever is bright, scale by scale
 ' vec3 r=reflect(-V,n);float ndv=max(0.,dot(n,V));vec3 hue=.5+.5*cos(6.28*(vec3(0.,.33,.67)+ndv*.9+r1*.18+t0*1.3));vec3 si=mix(vec3(1.),hue*1.5,.22)*mix(c.rgb*1.6+.10,vec3(1.),sil*.5);',
 ' float flash=pow(max(0.,dot(normalize(r+vec3(0.,.15,0.)),sunD)),7.);x+=si*(sunC*ca*sh*flash*(.16+.26*sil)*(.55+.9*r2*fine)+skyC*smoothstep(-.1,.9,r.y)*(.030+.10*sil)*o)*mix(.35,1.,fl)*down(P);',
 ' if(mode>.5){float f=.025+.75*pow(1.-ndv,5.);n=normalize(N+(vec3(vn(P.xz*3.+t*.6),vn(P.xz*3.+9.),vn(P.zx*3.+4.))-.5)*.16);r=reflect(-V,n);x=x*.86+envir(r)*f*1.0+sunC*sh*(pow(max(0.,dot(r,sunD)),260.)*5.+pow(max(0.,dot(r,sunD)),30.)*.22);x=brim(x,P);}',
 ' put(x,P,1.-gone);}'].join('\n');

// hands
var HV=['in vec4 p,n,j,w;in vec2 u;uniform vec4 B[78];uniform vec3 off;out vec3 P,N;out vec2 T;out float A;',
 'vec3 go(vec4 v,float i){int k=int(i+.5)*3;return vec3(dot(B[k],v),dot(B[k+1],v),dot(B[k+2],v));}',
 'void main(){vec4 q=vec4(p.xyz/3200.,1.),m=vec4(n.xyz,0.);A=q.y;P=go(q,j.x)*w.x+go(q,j.y)*w.y+go(q,j.z)*w.z+go(q,j.w)*w.w+off;N=go(m,j.x)*w.x+go(m,j.y)*w.y+go(m,j.z)*w.z+go(m,j.w)*w.w;T=u;gl_Position=place(P);}'].join('\n'),
 HF=[LIGHT,'in vec3 P,N;in vec2 T;in float A;uniform sampler2D tex;void main(){if(A>5.55)discard;if(mode>.5&&mode<1.5&&P.y<tide(P.xz))discard;if(mode<.5&&P.y>.3)discard;if(mode>1.5){O=vec4(1.);return;}',
 ' vec3 m=pow(texture(tex,T).rgb,vec3(2.2)),V=normalize(eye-P),n=normalize(N),g=n;float ml=dot(m,vec3(.3,.55,.15));m=mix(vec3(ml),m,.90)*vec3(.62,.555,.50);',
 // creases, knuckles and pores stand up from the photo's own light and dark
 ' vec3 dx=dFdx(P),dy=dFdy(P);float hi=dot(texture(tex,T,-.5).rgb,vec3(.4)),hx=clamp(dFdx(hi),-.06,.06),hy=clamp(dFdy(hi),-.06,.06);vec3 r1=cross(dy,n),r2=cross(n,dx);float e=dot(dx,r1);vec2 fw2=abs(dFdx(T))+abs(dFdy(T));if(max(fw2.x,fw2.y)<.010)n=normalize(abs(e)*n-sign(e)*(hx*r1+hy*r2)*mix(.17,.03,smoothstep(.3,1.1,A)));',
 ' float o=hid(P,g),sh=shade(P,g),d=dot(n,sunD),f=max(0.,dot(n,V));vec3 ca=P.y<0.?mix(vec3(1.),caus(P),.85):vec3(1.);',
 // light sinks into skin and comes back redder, most where it turns away from the sun
 ' vec3 w=pow(max(vec3(0.),(vec3(d)+vec3(.32,.13,.08))/vec3(1.32,1.13,1.08)),vec3(1.1));vec3 x=m*(sunC*ca*mix(vec3(sh)*w,vec3(sh)*w+vec3(.05,.008,.0)*(1.-sh),.8)*.92+amb(P,n)*mix(vec3(.38,.20,.16),vec3(1.),o)*.95)*down(P)+m*lamp(P,n,.2);',
 ' if(mode>.5){float rg=vn(P.xy*26.+P.z*19.);vec3 wn=normalize(mix(n,g,.35)+(vec3(vn(P.xz*8.),vn(P.zy*8.+3.),vn(P.xy*8.+5.))-.5)*.16),r=reflect(-V,wn);float F=.028+.55*pow(1.-f,5.);x+=envir(normalize(r+vec3(0.,.1,0.)))*F*(.5+.6*rg)*.8+sunC*sh*(pow(max(0.,dot(r,sunD)),90.)*1.1*rg+pow(max(0.,dot(r,sunD)),14.)*.09);x=brim(x,P);}',
 ' put(x,P,1.);}'].join('\n');
// a shirt sleeve pushed up the forearm
var SV='in vec3 p,n;in vec2 u;in float k;uniform vec3 off;out vec3 P,N;out vec2 T;out float K;void main(){P=p+off;N=n;T=u;K=k;gl_Position=place(P);}',
 SF=[LIGHT,'in vec3 P,N;in vec2 T;in float K;uniform vec3 shirt;void main(){if(mode>.5&&mode<1.5&&P.y<tide(P.xz))discard;if(mode<.5&&P.y>.3)discard;if(mode>1.5){O=vec4(1.);return;}vec3 V=normalize(eye-P),n=normalize(N);if(dot(n,V)<0.)n=-n;',
 ' vec2 q=T*vec2(1.,1.);float a=fbm(vec2(T.x*.9+T.y*.35,T.y*1.5)),b=fbm(vec2(T.x*.9+.05+T.y*.35,T.y*1.5)),c=fbm(vec2(T.x*.9+T.y*.35,T.y*1.5+.07));vec3 ax=normalize(cross(n,vec3(1,0,0))),bx=cross(ax,n);n=normalize(n+ax*(c-a)*5.2+bx*(b-a)*5.2);',
 ' float we=.90+.10*sin(T.y*95.)*sin(T.x*95.),wet=smoothstep(3.2,.4,T.y+(a-.5)*2.);vec3 m=pow(shirt,vec3(2.2))*we*(.85+.3*fbm(T*4.))*mix(1.,.52,wet);float hem=smoothstep(.05,.0,abs(T.y-.86))+smoothstep(.03,.0,abs(T.y-.12))*step(.45,fract(T.x*9.))*.6;m*=1.-.4*hem;if(K>.5)m*=.25;',
 ' float sh=shade(P,n);vec3 x=m*(sunC*sh*max(0.,(dot(n,sunD)+.15)/1.15)+amb(P,n)*(.55+.45*a))+m*lamp(P,n,.2);put(x+skyC*.02*wet*pow(1.-max(0.,dot(n,V)),3.),P,1.);}'].join('\n');
// the net: bent wood, and a clear rubber bag you can see the river through. K 0 wood, 1 bag, 2 the tape
var NV='in vec3 p,n;in vec2 u;in float k;uniform vec3 off;out vec3 P,N;out vec2 T;out float K;void main(){P=p+off;N=n;T=u;K=k;gl_Position=place(P);}',
 NF=[LIGHT,'in vec3 P,N;in vec2 T;in float K;uniform sampler2D tape;uniform float al;void main(){if(mode>.5&&mode<1.5&&P.y<tide(P.xz))discard;if(mode<.5&&P.y>.3)discard;vec3 V=normalize(eye-P),n=normalize(N);if(dot(n,V)<0.)n=-n;float sh=1.;vec3 ca=P.y<0.?caus(P):vec3(1.);',
 ' if(K<.5){if(mode>1.5){O=vec4(1.);return;}sh=shade(P,n);float g=fbm(vec2(T.x*2.6,T.y*26.)),g2=vn(vec2(T.x*7.,T.y*90.));vec3 m=mix(vec3(.050,.024,.012),vec3(.165,.085,.038),g*.8+g2*.25);float la=smoothstep(.05,.0,abs(fract(T.y*3.)-.5));m*=1.-.35*la;vec3 x=m*(sunC*ca*sh*max(0.,dot(n,sunD))+amb(P,n))*down(P)+m*lamp(P,n,.1);if(mode>.5){vec3 r=reflect(-V,n);float f=.04+.8*pow(1.-max(0.,dot(n,V)),5.);x+=envir(r)*f+sunC*sh*pow(max(0.,dot(r,sunD)),140.)*2.6;x=brim(x,P);}put(x,P,al);return;}',
 // six-sided holes in black rubber
 ' if(K<1.5){vec2 p=T,q=vec2(1.,1.7320508),a=mod(p,q)-q*.5,b=mod(p-q*.5,q)-q*.5,g=dot(a,a)<dot(b,b)?a:b;g=abs(g);float e=.5-max(g.x,dot(g,vec2(.5,.8660254))),w=fwidth(p.x)+fwidth(p.y);float m=smoothstep(.085+w*.35,.085-w*.35,e);if(mode>1.5){if(m<.5)discard;O=vec4(1.);return;}if(m<.02)discard;float ro=e/.085;n=normalize(n+vec3(0.,.5-ro,0.)*.8);sh=shade(P,n);vec3 k=vec3(.012,.014,.017);vec3 r=reflect(-V,n);vec3 x=k*(sunC*ca*sh+amb(P,n)*1.5)+(sunC*ca*sh*pow(max(0.,dot(r,sunD)),24.)*.10+skyC*.012)*down(P);put(x,P,m*.96*al);return;}',
 ' if(mode>1.5){O=vec4(1.);return;}vec3 m=T.y<-.01?vec3(.16,.11,.045):pow(texture(tape,vec2(T.x,clamp(T.y,.004,.996))).rgb,vec3(2.2))*vec3(.86,.77,.72);float wv=vn(vec2(T.x*260.,T.y*9.));n=normalize(n+vec3(wv-.5,0.,vn(vec2(T.x*90.,T.y*30.))-.5)*.10);sh=shade(P,n);vec3 r=reflect(-V,n);vec3 x=m*(sunC*ca*sh*max(0.,dot(n,sunD))*.78+amb(P,n)*.85)*down(P)+(sunC*ca*sh*pow(max(0.,dot(normalize(r+vec3(0.,.12,0.)),sunD)),18.)*.13+skyC*.018)*down(P)+m*lamp(P,n,.1);put(x,P,al);}'].join('\n');
// drops in the air, and bubbles under the surface
var DV='in vec4 d;in vec4 e;uniform float px;out float A,Y;out vec2 E;out vec3 P;void main(){P=d.xyz;A=e.x;E=e.yz;Y=e.w;gl_Position=place(d.xyz);gl_PointSize=max(1.5,d.w*px*D/gl_Position.w);}',
 DF=[LIGHT,'in float A,Y;in vec2 E;in vec3 P;void main(){vec2 q=gl_PointCoord*2.-1.;q.y=-q.y;float s=length(E);if(s>.001){vec2 v=E/s;q=vec2(dot(q,v),dot(q,vec2(-v.y,v.x))*(1.+s*2.2));}float r=length(q);if(r>1.)discard;float z=sqrt(1.-r*r);vec3 n=vec3(q,z);',
 ' if(Y<.5){float f=pow(1.-z,2.);vec3 c=mix(vec3(.10,.12,.11)*skyC,skyC*1.1,f*.7+.35*smoothstep(.1,-.8,q.y))+sunC*.9*smoothstep(.30,.12,length(q-vec2(-.35,.42)));float a=A*smoothstep(1.,.8,r)*(.35+.6*f+.5*smoothstep(.3,.12,length(q-vec2(-.35,.42))));put(c,P,clamp(a,0.,1.));}',
 ' else{float f=smoothstep(.45,.95,r)*smoothstep(1.,.93,r);vec3 c=(skyC*.9+sunC*.25);put(c,P,A*clamp(f*.65+.7*smoothstep(.34,.1,length(q-vec2(-.3,.4)))+.03,0.,1.));}}'].join('\n');

/* ---------- The hand's joints, at rest: fingers along -y, back of the hand toward +x, thumb toward -z, forearm up +y from the wrist at zero ---------- */
var J=[[0,0,0],[-.545,-1.31,-.861],[-.881,-2.01,-1.552],[-1.435,-3.124,-2.224],[-1.814,-3.867,-2.6],[-.48,-1.121,-.069],[.024,-3.814,-.97],[-.073,-4.788,-1.132],[-.328,-5.637,-1.222],[-.617,-6.497,-1.311],[-.48,-1.121,-.069],[0,-3.796,0],[-.051,-5.041,.143],[-.281,-5.995,.205],[-.506,-6.937,.292],[-.514,-1.326,.721],[.078,-3.544,.744],[.052,-4.61,1.048],[-.166,-5.496,1.241],[-.383,-6.401,1.492],[-.514,-1.326,.721],[.024,-3.197,1.456],[-.14,-3.979,1.739],[-.322,-4.476,1.918],[-.574,-5.103,2.165]],ELBOW=[-1.87,8,-.8];
function sub(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function unit(a){var m=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/m,a[1]/m,a[2]/m]}
// 3 by 4 matrices, rows first
function mul(a,b){var o=new Array(12),i,j;for(i=0;i<3;i++)for(j=0;j<4;j++)o[i*4+j]=a[i*4]*b[j]+a[i*4+1]*b[4+j]+a[i*4+2]*b[8+j]+(j===3?a[i*4+3]:0);return o}
function app(m,v){return[m[0]*v[0]+m[1]*v[1]+m[2]*v[2]+m[3],m[4]*v[0]+m[5]*v[1]+m[6]*v[2]+m[7],m[8]*v[0]+m[9]*v[1]+m[10]*v[2]+m[11]]}
function turn(k,a,c){var s=Math.sin(a),q=Math.cos(a),u=1-q,x=k[0],y=k[1],z=k[2],m=[q+x*x*u,x*y*u-z*s,x*z*u+y*s,0,y*x*u+z*s,q+y*y*u,y*z*u-x*s,0,z*x*u-y*s,z*y*u+x*s,q+z*z*u,0],p=app(m,c);m[3]=c[0]-p[0];m[7]=c[1]-p[1];m[11]=c[2]-p[2];return m} // about the line through c
var FING=[6,11,16,21],AX=FING.map(function(b){return unit(cross(sub(J[b+2],J[b]),[-1,0,0]))}),PAD=[.33,.33,.31,.26],FAN=FING.map(function(b){return Math.atan2(J[b+3][2]-J[b][2],J[b][1]-J[b+3][1])});
/* curl: [[first joint, middle, last] for each finger], spread: 0 fingers together, 1 as they fan at rest, thumb: [swing across the palm, bend, tip bend] */
function pose(base,h){var M=[],i;M[0]=M[5]=M[10]=M[15]=M[20]=base;
  FING.forEach(function(b,i){var c=h.curl[i],m=mul(mul(base,turn([1,0,0],FAN[i]*(1-h.spread)+(i-1.2)*.045,J[b])),turn(AX[i],c[0],J[b]));M[b]=m;M[b+1]=m=mul(m,turn(AX[i],c[1],J[b+1]));M[b+2]=M[b+3]=mul(m,turn(AX[i],c[2],J[b+2]))});
  var t=h.thumb,td=unit(sub(J[3],J[1])),tx=unit(cross(td,[-.35,-.3,.85]));M[1]=mul(base,mul(turn([0,1,0],t[0],J[1]),turn(tx,t[1]*.4,J[1])));M[2]=mul(M[1],turn(tx,t[1],J[2]));M[3]=M[4]=mul(M[2],turn(tx,t[2],J[3]));M[25]=mul(base,wrist(base,h.arm));return M}
// the forearm swings at the wrist to run along to, as far as a wrist goes
function wrist(b,to){var e=unit(ELBOW),d=unit([0,1,2].map(function(j){return b[j]*to[0]+b[4+j]*to[1]+b[8+j]*to[2]})),k=cross(e,d);return Math.hypot(k[0],k[1],k[2])<1e-4?turn([0,1,0],0,J[0]):turn(unit(k),Math.min(1.25,Math.acos(clamp(dot(e,d),-1,1))),J[0])}
// close each finger, one joint after the next, until it touches
function grip(base,h,near){FING.forEach(function(b,i){var c=h.curl[i],r=PAD[i],lim=h.max||[1.5,1.75,1.1],k,s;
    function hits(from){var M=pose(base,h),q,n;for(q=from;q<3;q++)for(n=1;n<=4;n++){var a=J[b+q],e=J[b+q+1],f=n/4;if(near(app(M[b+q],[lerp(a[0],e[0],f),lerp(a[1],e[1],f),lerp(a[2],e[2],f)]))<r*(q===2?.80:.95))return true}return false}
    for(k=0;k<3;k++)for(s=0;s<46&&c[k]<lim[k];s++){c[k]+=.04;if(hits(k)){c[k]-=.04;break}}});
  var T=h.thumb,TL=[1.25,.95,.95],k,s;function laid(from){var M=pose(base,h),q,n;for(q=from;q<4;q++)for(n=1;n<=4;n++){var a=J[q],e=J[q+1],f=n/4;if(near(app(M[q],[lerp(a[0],e[0],f),lerp(a[1],e[1],f),lerp(a[2],e[2],f)]))<.34)return true}return false}
  for(k=0;k<3;k++)for(s=0;s<40&&T[k]<TL[k];s++){T[k]+=.04;if(laid(k?k+1:2)){T[k]-=.04;break}}}

var EL=.90; // how steeply you look down, in radians
var ATTR=['p','n','u','k','m'];
function make(){
  var cv=null,gl=null,pr={},hand=null,ims={},T={},buf={},F=null,dead=false,asked=false,fb={},R={W:0,H:0},rip=null;
  function shader(k,s){var q=gl.createShader(k);gl.shaderSource(q,HEAD+s);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS)&&root.console)console.warn(gl.getShaderInfoLog(q));return q}
  function program(v,f,names){var p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,VIEW+'\n'+v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));names.forEach(function(n,i){gl.bindAttribLocation(p,i,n)});gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)){if(root.console)console.warn(gl.getProgramInfoLog(p));throw 0}
    var u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS),i;for(i=0;i<n;i++){var a=gl.getActiveUniform(p,i).name.replace('[0]','');u[a]=gl.getUniformLocation(p,a)}return{p:p,u:u}}
  function texture(src,rep,pre){var t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!pre);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);var w=rep?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);return t}
  function flat(w,h,data){var t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data||null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
  var SH=1024,GW=160,GH=64;
  function build(){
    pr={bed:program(BV,BF,['a']),floor:program(BV,BR,['a']),water:program(WV,WF,['a']),fish:program(FV,FF,ATTR),hand:program(HV,HF,['p','n','u','j','w']),cloth:program(SV,SF,ATTR),net:program(NV,NF,ATTR),drops:program(DV,DF,['d','e'])};
    ['fishV','fishI','sleeve','sleeveI','net','netI','grid','gridI','drops'].forEach(function(k){buf[k]=gl.createBuffer()});T={};fb={};R={W:0,H:0};
    var g=[],I=[],n=44,i,j;for(i=0;i<=n;i++)for(j=0;j<=n;j++){g.push(i/n,j/n);if(i<n&&j<n){var a=i*(n+1)+j;I.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1)}}gl.bindBuffer(gl.ARRAY_BUFFER,buf.grid);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf.gridI);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);buf.gridN=I.length;
    // the shadow map
    fb.sh=gl.createFramebuffer();T.sh=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,T.sh);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SH,SH);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb.sh);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,T.sh,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw 0;gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    if(hand)upload()}
  function upload(){var n=hand.n,m=hand.m;buf.hand=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf.hand);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(hand.b,8,n*24),gl.STATIC_DRAW);buf.handI=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf.handI);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(hand.b,8+n*24,m*2),gl.STATIC_DRAW);
    T.hand=texture(ims.arm);T.bed=texture(ims.bed,true);T.bedn=texture(ims.bedn,true);T.wat=texture(ims.water,true)}
  // the pictures and the hand are fetched before the first fish
  function load(){if(asked||!gl)return;asked=true;var v='?v=6',b=null,ready=0,names=['arm','bed','bedn','water'];function fail(){asked=false}
    function got(){if(++ready<5)return;var d=new DataView(b);hand={b:b,n:d.getUint32(0,true),m:d.getUint32(4,true)};if(!dead)upload()}
    names.forEach(function(k){var im=new Image();im.onload=function(){ims[k]=im;got()};im.onerror=fail;im.src='models/'+k+'.webp'+v});
    fetch('models/arm.bin'+v).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()}).then(function(a){b=a;got()}).catch(fail)}
  // the trout's own photo, fetched while it's still fighting. Until it's here, and for the odd ones, the painted portrait does
  var EYE={brown:[163,379,29],rainbow:[187,406,27],brook:[194,387,31],cutthroat:[184,389,28],golden:[184,389,28],greenback:[184,389,28],coastal:[184,389,28],apache:[171,389,30],gila:[171,389,30],mccloud:[187,406,27],cutbow:[187,406,27],steelhead:[187,406,27],tiger:[194,387,31],dolly:[194,387,31]},coats={};
  function coat(sp){if(!EYE[sp]||coats[sp])return;var im=coats[sp]=new Image();im.onload=function(){im.ok=true};im.onerror=function(){delete coats[sp]};im.src='models/trout/'+sp+'.webp?v=1'}
  function dress(){var c=coats[F.sp],on=!!(c&&c.ok);if(T.fish&&on===!!F.photo)return;if(T.fish)gl.deleteTexture(T.fish);F.photo=on?1:0;T.fish=texture(on?c:F.art,false,true)}
  try{cv=document.createElement('canvas');gl=cv.getContext('webgl2',{alpha:false,antialias:true,depth:true,failIfMajorPerformanceCaveat:true});if(gl)build()}catch(e){gl=null}
  if(gl){cv.addEventListener('webglcontextlost',function(e){e.preventDefault();dead=true});cv.addEventListener('webglcontextrestored',function(){try{build();dead=false;F=null}catch(e){dead=true}})}

  /* ---------- The trout ---------- */
  var NR=64,NS=36,GX=76,GY=16,PX=9,PY=7,VN=NR*NS+(GX+1)*(GY+1)+4*(PX+1)*(PY+1),Q=11,V=new Float32Array(VN*Q),bodyN=0,allN=0,SPN=81,sx=new Float32Array(SPN),sz=new Float32Array(SPN),sh=new Float32Array(SPN);
  function index(){var I=[],i,j,b=0;for(i=0;i<NR-1;i++)for(j=0;j<NS-1;j++){var a=i*NS+j;I.push(a,a+1,a+NS,a+1,a+NS+1,a+NS)}bodyN=I.length;b=NR*NS;
    function grid(nx,ny){for(i=0;i<nx;i++)for(j=0;j<ny;j++){var a=b+i*(ny+1)+j;I.push(a,a+1,a+ny+1,a+1,a+ny+2,a+ny+1)}b+=(nx+1)*(ny+1)}
    grid(PX,PY);grid(PX,PY);grid(GX,GY);grid(PX,PY);grid(PX,PY);allN=I.length;return new Uint16Array(I)} // far fins, then the ones down the middle, then the near ones
  // how thick the fish is side to side, as a share of how deep
  function wide(t){return t<.2?lerp(.80,.64,smooth(0,.2,t)):t<.6?.64-.05*smooth(.3,.6,t):lerp(.59,.22,smooth(.6,.89,t))}
  /* q: x,y,z of the shoulder, yaw, pitch, roll, bend (a C shape), amp and ph of the swimming wave, gill 0-1, fan: how far the side fins stand out,
     path: how far the body has yet to turn at each point along it, so it follows its head round a bend */
  function spine(q){var i,n=SPN-1;for(i=0;i<=n;i++){var t=lerp(-.04,1.04,i/n);sh[i]=(q.path?q.path(t):0)+q.bend*smooth(.12,1,t)*1.25-q.bend*.25+q.amp*(.10+1.05*Math.pow(clamp(t,0,1),1.5))*Math.sin(t*5.4-q.ph)}
    var k0=Math.round((.32+.04)/1.08*n),ds=1.08/n;sx[k0]=sz[k0]=0;for(i=k0+1;i<=n;i++){sx[i]=sx[i-1]+Math.cos(sh[i-1])*ds;sz[i]=sz[i-1]+Math.sin(sh[i-1])*ds}for(i=k0-1;i>=0;i--){sx[i]=sx[i+1]-Math.cos(sh[i])*ds;sz[i]=sz[i+1]-Math.sin(sh[i])*ds}}
  var o3=[0,0,0];function along(t){var u=clamp((t+.04)/1.08,0,1)*(SPN-1),i=Math.min(SPN-2,u|0),f=u-i;o3[0]=lerp(sx[i],sx[i+1],f);o3[1]=lerp(sz[i],sz[i+1],f);o3[2]=lerp(sh[i],sh[i+1],f);return o3}
  function solid(q){var sp=F.shape,pl=F.plan,L=F.L,i,j,o=0,cy=Math.cos(q.yaw),sy=Math.sin(q.yaw),cp=Math.cos(q.pitch),spi=Math.sin(q.pitch),cr=Math.cos(q.roll),sr=Math.sin(q.roll);spine(q);
    // along the body, up, and out to the side -> the world
    function put(t,y,side,u,v,k,m0,m1){var a=along(t),x=a[0]-Math.sin(a[2])*side,z=a[1]+Math.cos(a[2])*side,y1=y*cr-z*sr,z1=y*sr+z*cr,x2=x*cp-y1*spi,y2=x*spi+y1*cp;V[o]=q.x+(x2*cy+z1*sy)*L;V[o+1]=q.y+y2*L;V[o+2]=q.z+(z1*cy-x2*sy)*L;V[o+6]=u;V[o+7]=v;V[o+8]=k;V[o+9]=m0||0;V[o+10]=m1||0;o+=Q}
    function vv(y){return(.202-y*.955)/.8}function uu(t){return .022+t*.955}
    for(i=0;i<NR;i++){var g=i/(NR-1),t=.002+.886*(g*.72+g*g*.28),tp=sp.top(t),bt=sp.bot(t),c=(tp+bt)/2,H=(tp-bt)/2,W=H*wide(t)*(1+.18*q.gill*Math.exp(-Math.pow((t-.180)/.03,2)));if(t>.85)W*=1-.6*smooth(.85,.889,t);
      for(j=0;j<NS;j++){var an=(j/(NS-1)*2-1)*PI,ca=Math.cos(an),sa=Math.sin(an);put(t,c+H*ca,W*(sa<0?-1:1)*Math.pow(Math.abs(sa),.92),t,an,0,F.photo?(pl.top(t)+pl.bot(t))/2:c,F.photo?(pl.top(t)-pl.bot(t))/2:H)}}
    normals(0,NR,NS,true);
    function flank(t,y){var tp=sp.top(t),bt=sp.bot(t),c=(tp+bt)/2,H=(tp-bt)/2,e=clamp((y-c)/H,-1,1);return H*wide(t)*Math.sqrt(1-e*e)}
    // a side fin hinges where it's rooted and trails back and out from there. b: along0, along1, down0, down1; r0, r1: its two ends
    function paddle(b,r0,r1,open,side){var s=o/Q;for(i=0;i<=PX;i++)for(j=0;j<=PY;j++){var t=lerp(b[0],b[1],i/PX),y=lerp(b[2],b[3],j/PY),m=clamp((y-r0[1])/(r1[1]-r0[1]),0,1),rt=lerp(r0[0],r1[0],m),ry=lerp(r0[1],r1[1],m),d=Math.max(0,Math.hypot((t-rt),(y-ry)*.8)*(t>rt||y<ry?1:0)),w=flank(rt,ry),fl=open+.14*Math.sin(q.ph*.55+side+t*9);
        put(rt+(t-rt)*Math.cos(fl*.8),ry+(y-ry)*Math.cos(fl*.5),side*(w*.96+d*Math.sin(fl)+.002),uu(t),.5+vv(y),side<0?2:1)}normals(s,PX+1,PY+1,false)}
    var pec=[[.206,.345,-.028,-.098],[.2145,-.034],[.2235,-.056]],pel=[[.462,.560,-.066,-.172],[.474,-.088],[.500,-.088]],y0=sp.bot(.487)+.014;pel[1][1]=pel[2][1]=y0;pel[2][1]-=.004;
    paddle(pec[0],pec[1],pec[2],q.fan,-1);paddle(pel[0],pel[1],pel[2],q.fan*.5,-1);
    var s0=o/Q,fold=q.fold||0;for(i=0;i<=GX;i++)for(j=0;j<=GY;j++){var u=i/GX,v=j/GY;var y;t=(u-.022)/.955;y=(.202-v*.4)/.955;var tt=clamp(t,0,.88);if(F.photo){var y1=pl.top(tt),y2=pl.bot(tt),z1=sp.top(tt),z2=sp.bot(tt);y=y>y1?z1+y-y1:y<y2?z2+y-y2:lerp(z2,z1,(y-y2)/(y1-y2))}var oT=Math.max(0,y-sp.top(tt)),ov=Math.max(oT,sp.bot(tt)-y);if(oT&&t<.6){y=sp.top(tt)+oT*(1-fold*.55)}put(t+(oT&&t<.6?oT*fold*.8:0),y,ov*.20*Math.sin(q.ph*.8+t*16)*(t<.86?1:.4)-(oT&&t<.6?oT*(.16+fold*.45):0),u,v*.5,1.25+(t>.84?.2:clamp(ov*7,-.2,.2)))}
    normals(s0,GX+1,GY+1,false);paddle(pec[0],pec[1],pec[2],q.fan,1);paddle(pel[0],pel[1],pel[2],q.fan*.5,1)}
  function normals(s,n,m,wrap,A,q){A=A||V;q=q||Q;for(var i=0;i<n;i++)for(var j=0;j<m;j++){var a=(s+Math.max(0,i-1)*m+j)*q,b=(s+Math.min(n-1,i+1)*m+j)*q,c=(s+i*m+(wrap?(j?j-1:m-2):Math.max(0,j-1)))*q,d=(s+i*m+(wrap?(j<m-1?j+1:1):Math.min(m-1,j+1)))*q,ax=A[b]-A[a],ay=A[b+1]-A[a+1],az=A[b+2]-A[a+2],bx=A[d]-A[c],by=A[d+1]-A[c+1],bz=A[d+2]-A[c+2],x=by*az-bz*ay,y=bz*ax-bx*az,z=bx*ay-by*ax,l=Math.hypot(x,y,z)||1,o=(s+i*m+j)*q;A[o+3]=x/l;A[o+4]=y/l;A[o+5]=z/l}}

  /* ---------- Holding it ---------- */
  function sleeve(M,to,len,w0){ // a wet shirt sleeve, pushed up the forearm, along to (a direction): the cuff, turned under, then folds
    var a=app(M,[-1.44,5.2,-.3]),d0=unit(sub(app(M,ELBOW),app(M,J[0]))),u0=unit(sub(app(M,[1,0,0]),app(M,J[0]))),n=40,m=31,O=[],I=[],i,j,p=a,q=d0,pts=[];
    for(i=0;i<n;i++){var s=i/(n-1),st=i<9?.13:len/(n-9);q=unit([lerp(d0[0],to[0],smooth(.14,.5,s)),lerp(d0[1],to[1],smooth(.14,.5,s)),lerp(d0[2],to[2],smooth(.14,.5,s))]);pts.push([p,q]);p=[p[0]+q[0]*st,p[1]+q[1]*st,p[2]+q[2]*st]}
    var at=0;for(i=0;i<n;i++){var c=pts[i][0],ax=pts[i][1],sd=unit(cross(ax,u0)),up=cross(sd,ax);if(i)at+=i<10?.13:len/(n-9);
      for(j=0;j<m;j++){var g=j/(m-1)*2*PI,cuff=smooth(1.12,1.0,at),f=i<1?.80:1,R=w0*(1.02+.16*cuff+.03*Math.max(0,at-1)+(at>1.05?.085*(1+Math.sin(at*2.3+Math.sin(g*2+at)*2.1))*smooth(1.05,2,at):0)+.03*Math.sin(g*3+at*1.7))*f;
        O.push(c[0]+(sd[0]*Math.cos(g)*1.14+up[0]*Math.sin(g)*.92)*R,c[1]+(sd[1]*Math.cos(g)*1.14+up[1]*Math.sin(g)*.92)*R,c[2]+(sd[2]*Math.cos(g)*1.14+up[2]*Math.sin(g)*.92)*R,0,0,0,(j<m-1?j:0)/m*7,at,i<1?1:0);if(i<n-1&&j<m-1){var e=i*m+j;I.push(e,e+1,e+m,e+1,e+m+1,e+m)}}}
    var r=new Float32Array(O);normals(0,n,m,true,r,9);return{v:r,i:new Uint16Array(I)}}
  function place(s,F0,B0,at,pc){var b=unit(B0),f=unit(sub(F0,b.map(function(x){return x*dot(F0,b)}))),c=cross(f,b).map(function(x){return x*s}),m=[b[0],-f[0],c[0],0,b[1],-f[1],c[1],0,b[2],-f[2],c[2],0],p=app(m,pc);m[3]=at[0]-p[0];m[7]=at[1]-p[1];m[11]=at[2]-p[2];return m}
  var ROLL=-.38,WR=[];
  /* Where the hand goes on this fish, as it lies when it's taken hold of: round the wrist of the tail the way you'd shake hands with it: palm in, thumb up and
     over the near side, fingers down the far side and under. The rest of the trout hangs free in the current. */
  function hold(){var sp=F.shape,L=F.L,cr=Math.cos(ROLL),sr=Math.sin(ROLL);
    function nearFish(p){var t=(p[0]-F.x0)/L+.32,tt=clamp(t,.01,.88),c=(sp.top(tt)+sp.bot(tt))/2*L,H=(sp.top(tt)-sp.bot(tt))/2*L,W=H*wide(tt),y0=p[1]-F.y0,z0=p[2],y=y0*cr+z0*sr-c,z=-y0*sr+z0*cr,e=Math.hypot(y/H,z/W)||.01,g=Math.hypot(y/H/H,z/W/W)||.01;return(e-1)*e/g}
    function on(t,a,out){var c=(sp.top(t)+sp.bot(t))/2*L,H=(sp.top(t)-sp.bot(t))/2*L,W=H*wide(t),y=c+(H+out)*Math.cos(a),z=(W+out)*Math.sin(a);return[F.x0+(t-.32)*L,F.y0+y*cr-z*sr,y*sr+z*cr]} // a point on its skin, a round from the ridge of the back
    var G=HOLD(L),H=[G.tail];
    H.forEach(function(h){h.at=on(h.t,h.a,h.out);h.base=place(h.s,h.f,h.b,h.at,h.pc);grip(h.base,h,nearFish);h.shut=h.curl.map(function(c){return c.slice()});h.sl=sleeve(pose(h.base,h)[25],h.arm,F.reach,1.50)});return H}
  // the hand at ease: each finger bent a little more than the one before
  var REST=[[.22,.30,.16],[.30,.38,.20],[.36,.44,.24],[.40,.48,.26]];
  function HOLD(L){return{
    tail:{s:1,t:.80,a:-1.45,out:.02,f:[-.46,-.86,-.20],b:[.22,.10,-.98],pc:[-.49,-2.75,-.25],curl:[[.3,.3,.2],[.3,.3,.2],[.3,.3,.2],[.3,.3,.2]],spread:.05,thumb:[.2,.2,.2],arm:unit([.70,.42,.80]),max:[1.5,1.75,1.1]}}}

  /* ---------- The net ---------- */
  function dice(a){a=(a|0)+77;return function(){a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  function hoop(){var L=F.L,a=L*.56+1.2,b=clamp(L*.33,5.2,7.6),O=[],I=[],i,j,n=72,m=11,base=0,yy=.10;F.net={a:a,b:b};
    function ring(t){var c=Math.cos(t),s=Math.sin(t),k=1+.06*c;return[a*c,yy+.10*Math.sin(t*2),b*s*k*(1-.10*smooth(.6,1,c))+.5]}
    for(i=0;i<=n;i++){var t=i/n*2*PI,p=ring(t),q=ring(t+.01),d=unit(sub(q,p)),sd=unit(cross([0,1,0],d));for(j=0;j<m;j++){var g=j/(m-1)*2*PI,c=Math.cos(g),s=Math.sin(g),nx=[sd[0]*c,s,sd[2]*c];O.push(p[0]+nx[0]*.34,p[1]+nx[1]*.30,p[2]+nx[2]*.34,nx[0],nx[1],nx[2],t*a*.8,j/(m-1),0);if(i<n&&j<m-1){var e=base+i*m+j;I.push(e,e+1,e+m,e+1,e+m+1,e+m)}}}base=O.length/9;
    // the handle, back toward your hip
    var h0=[a-.15,yy,.5],hd=unit([1,.16,.24]),hs=unit(cross([0,1,0],hd)),hu=cross(hd,hs);for(i=0;i<=14;i++){t=i/14;var r=lerp(.36,.92,smooth(0,.10,t))-.42*smooth(.12,.34,t)+.16*smooth(.3,.7,t),len=t*20;for(j=0;j<m;j++){g=j/(m-1)*2*PI;c=Math.cos(g);s=Math.sin(g);nx=[0,1,2].map(function(k){return hs[k]*c+hu[k]*s});O.push(h0[0]+hd[0]*len+nx[0]*r,h0[1]+hd[1]*len+nx[1]*r*.6,h0[2]+hd[2]*len+nx[2]*r,nx[0],nx[1],nx[2],len+40,j/(m-1),0);if(i<14&&j<m-1){e=base+i*m+j;I.push(e,e+1,e+m,e+1,e+m+1,e+m)}}}
    F.net.wood=I.length;base=O.length/9;
    var K=16,dp=Math.min(8.5,b*1.25),st=base,AR=[];(function(){function kk(v){return Math.pow(1-Math.pow(v,2.6),.5)}for(var q=0,m=(a+b)/2,j=K;j>=0;j--){for(var z=0;z<8&&j<K;z++){var v0=(j+z/8)/K,v1=(j+(z+1)/8)/K;q+=Math.hypot((kk(v0)-kk(v1))*m,dp*(Math.pow(v1,1.25)-Math.pow(v0,1.25)))}AR[j]=q}})();for(i=0;i<=n;i++)for(j=0;j<=K;j++){t=i/n*2*PI;p=ring(t);var v=j/K,k=Math.pow(1-Math.pow(v,2.6),.5)*(1-.05*Math.sin(v*PI)),wob=.12*Math.sin(t*7+v*5);O.push(p[0]*k,yy-dp*Math.pow(v,1.25)*(1+.03*Math.sin(t*3))+wob*v,(p[2]-.5)*k+.5,0,1,0,Math.cos(t)*AR[j]*a/((a+b)/2)*1.05,Math.sin(t)*AR[j]*b/((a+b)/2)*1.05,1);if(i<n&&j<K){e=base+i*(K+1)+j;I.push(e,e+1,e+K+1,e+1,e+K+2,e+K+1)}}base=O.length/9;
    F.net.bag=I.length-F.net.wood;
    // a cloth-backed measuring tape laced along the near side of the bag, its zero at the nose. It hangs with the bag, cups across its width, and has an edge you can see
    var N=Math.ceil(L),x0=F.x0-.32*L-.55,x1=x0+.55+N+.55,TN=Math.max(40,Math.ceil(N*4)),SEC=[[0,0],[.012,.035],[.25,-.03],[.5,-.05],[.75,-.03],[.988,.035],[1,0],[.988,-.06],[.012,-.06]],z0=F.net.tz=b*.58+.3;
    function lie(t){var c=Math.sin(t*PI),w=.030*Math.sin(t*N*1.9+1)+.022*Math.sin(t*N*4.3);return[lerp(x0,x1,t),-1.5-1.5*c-.35+w,z0*(.30+.70*c)+.05*Math.sin(t*N*.9)]}
    for(i=0;i<=TN;i++){t=i/TN;p=lie(t);var tw=.10+.10*Math.sin(t*N*.8+2);for(j=0;j<SEC.length;j++){var ac=SEC[j][0]*1.02,up=SEC[j][1];O.push(p[0],p[1]+up+ac*(.24+tw),p[2]+ac*.95,0,1,.1,t,j<7?SEC[j][0]:-1,2);if(i<TN){e=base+i*SEC.length+j;var e2=base+i*SEC.length+(j+1)%SEC.length,mm=SEC.length;I.push(e,e2,e+mm,e2,e2+mm,e+mm)}}}
    F.net.tape=I.length-F.net.wood-F.net.bag;var r9=new Float32Array(O);normals(st,n+1,K+1,false,r9,9);normals(base,TN+1,SEC.length,false,r9,9);
    gl.bindBuffer(gl.ARRAY_BUFFER,buf.net);gl.bufferData(gl.ARRAY_BUFFER,r9,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf.netI);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);
    var c2=document.createElement('canvas'),x,y,sc=Math.min(96,2048/(N+1.1)),TW=Math.round((N+1.1)*sc);c2.width=TW;c2.height=Math.round(sc*1.02);var g2=c2.getContext('2d'),rd=dice(F.seed);g2.scale(sc/100,sc/100);var W1=(N+1.1)*100;
    // yellowed vinyl over a woven cloth, worn and river-stained
    g2.fillStyle='#d8bd6a';g2.fillRect(0,0,W1,104);for(x=0;x<W1;x+=3){g2.fillStyle='rgba('+(rd()<.5?'90,60,20,':'255,240,190,')+(.03+rd()*.05)+')';g2.fillRect(x,0,1.6,104)}for(y=0;y<104;y+=3){g2.fillStyle='rgba(80,55,20,.05)';g2.fillRect(0,y,W1,1.3)}
    for(i=0;i<N*5;i++){x=rd()*W1;y=rd()*104;var rr=8+rd()*46,gg=g2.createRadialGradient(x,y,0,x,y,rr);gg.addColorStop(0,'rgba(82,66,30,'+(.05+rd()*.13)+')');gg.addColorStop(1,'rgba(82,66,30,0)');g2.fillStyle=gg;g2.fillRect(x-rr,y-rr,rr*2,rr*2)}
    g2.fillStyle='rgba(70,48,18,.38)';g2.fillRect(0,0,W1,3);g2.fillRect(0,99,W1,5);
    var ink='rgba(24,22,20,.88)',red='rgba(158,34,24,.88)';g2.textAlign='center';g2.textBaseline='alphabetic';
    function mark(v,f){g2.save();g2.translate(55+v*100,0);if(F.left)g2.scale(-1,1);f();g2.restore()}
    for(i=0;i<=N*8;i++){x=55+i*12.5;g2.fillStyle=i%8?ink:red;var ln=i%8?i%4?i%2?13:20:30:42;g2.fillRect(x-(i%8?1.1:1.7),3,i%8?2.2:3.4,ln)}
    for(i=1;i<=N;i++)mark(i,function(){g2.font='800 '+(i>9?40:46)+'px "Arial Narrow","Roboto Condensed","National Park",system-ui,sans-serif';g2.fillStyle=i%6?ink:red;g2.fillText(i,0,89)});
    // where the print has rubbed off
    for(i=0;i<N*26;i++){x=rd()*W1;y=rd()*100;g2.strokeStyle='rgba(222,198,124,'+(.25+rd()*.45)+')';g2.lineWidth=.5+rd()*1.3;g2.beginPath();g2.moveTo(x,y);g2.lineTo(x+(rd()-.5)*26,y+(rd()-.5)*7);g2.stroke()}
    // a brass eyelet at each end, and dark thread every couple of inches
    [22,W1-22].forEach(function(x){g2.lineWidth=7;g2.strokeStyle='#8a6a2c';g2.beginPath();g2.arc(x,52,11,0,7);g2.fillStyle='#14130f';g2.fill();g2.stroke();g2.lineWidth=2;g2.strokeStyle='#e8cf8c';g2.beginPath();g2.arc(x,52,12,3.6,5.4);g2.stroke()});
    if(T.tape)gl.deleteTexture(T.tape);T.tape=texture(c2)}

  /* art: the flat portrait (skin above, side fins below), shape: Fish.shape, L: drawn length, sil: how silvery, reach: how much arm is needed to leave the picture */
  function start(o){if(!gl||dead||!hand)return false;F={shape:o.shape,plan:o.plan,photo:0,sp:o.sp,L:o.L,sil:o.sil||0,fseed:o.fseed||1,reach:o.reach,seed:o.seed||1,left:o.left,hands:null,x0:-.17*o.L};F.y0=-(.62+.016*o.L)-(o.shape.top(.4)*Math.cos(ROLL))*o.L;if(T.fish)gl.deleteTexture(T.fish);T.fish=null;F.art=o.art;dress();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf.fishI);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index(),gl.STATIC_DRAW);hoop();R.W=0;rip={h:new Float32Array(GW*GH),v:new Float32Array(GW*GH),f:new Float32Array(GW*GH),n:new Float32Array(GW*GH),px:new Uint8Array(GW*GH*4),t:-1};return true}
  // how far the middle of the fish has moved, at one point along it, from where it was when the hands took hold
  function mids(t){var g=(-.72+Math.sqrt(.5184+1.12*(t-.002)/.886))/.56,i=Math.round(clamp(g,0,1)*(NR-1)),a=(i*NS+Math.round((NS-1)/2))*Q,b=i*NS*Q;return[(V[a]+V[b])/2,(V[a+1]+V[b+1])/2,(V[a+2]+V[b+2])/2]}

  /* ---------- Ripples ----------
     A small sheet of water that remembers what touched it. The current carries it off to the right, so wrists and fins trail wakes. */
  function ripples(o,box,dt){var h=rip.h,v=rip.v,f=rip.f,n=rip.n,i,j,k,s,dx=(box[1]-box[0])/GW,dz=(box[3]-box[2])/GH,steps=Math.min(4,Math.max(1,Math.round(dt*90))),d=Math.min(dt,.05)/steps,c2=Math.pow(15/dx,2),fl=o.flow*d/dx;
    function push(x,z,r,a,foam){var gx=(x-box[0])/dx,gz=(z-box[2])/dz,q=Math.max(1.1,r/dx),qz=Math.max(1.1,r/dz),x0=Math.max(1,Math.floor(gx-q*2)),x1=Math.min(GW-2,Math.ceil(gx+q*2)),z0=Math.max(1,Math.floor(gz-qz*2)),z1=Math.min(GH-2,Math.ceil(gz+qz*2));for(var j=z0;j<=z1;j++)for(var i=x0;i<=x1;i++){var e=Math.exp(-(Math.pow((i-gx)/q,2)+Math.pow((j-gz)/qz,2))*1.3);h[j*GW+i]+=a*e;if(foam)f[j*GW+i]=Math.min(1.3,f[j*GW+i]+foam*e)}}
    for(s=0;s<steps;s++){o.stir.forEach(function(p){push(p[0],p[1],p[2],p[3]*d*60,p[4]*d*60)});
      for(j=1;j<GH-1;j++)for(i=1;i<GW-1;i++){k=j*GW+i;v[k]+=(h[k-1]+h[k+1]-2*h[k])*c2*d+(h[k-GW]+h[k+GW]-2*h[k])*Math.pow(15/dz,2)*d-v[k]*1.5*d-h[k]*2.2*d}
      for(k=0;k<h.length;k++)h[k]+=v[k]*d;
      for(j=0;j<GH;j++)for(i=GW-1;i>0;i--){k=j*GW+i;h[k]+=(h[k-1]-h[k])*fl;v[k]+=(v[k-1]-v[k])*fl;f[k]+=(f[k-1]-f[k])*fl}}
    var px=rip.px,fd=Math.exp(-dt*2.4);for(j=0;j<GH;j++)for(i=0;i<GW;i++){k=j*GW+i;f[k]*=fd;var e=Math.min(1,Math.min(i,GW-1-i,j,GH-1-j)/6),a=i&&i<GW-1?(h[k+1]-h[k-1])/(2*dx)*e:0,b=j&&j<GH-1?(h[k+GW]-h[k-GW])/(2*dz)*e:0;px[k*4]=clamp(128+a/2.4*255,0,255);px[k*4+1]=clamp(128+b/2.4*255,0,255);px[k*4+2]=clamp(f[k]*200,0,255);px[k*4+3]=255}
    gl.activeTexture(gl.TEXTURE0);if(!T.rip)T.rip=flat(GW,GH);gl.bindTexture(gl.TEXTURE_2D,T.rip);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,GW,GH,gl.RGBA,gl.UNSIGNED_BYTE,px)}

  /* ---------- A frame ---------- */
  function target(k,w,h,ms){var q=fb[k]={};q.t=flat(w,h);q.f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,q.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,q.t,0);
    if(ms){q.m=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,q.m);q.c=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,q.c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ms,gl.RGBA8,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,q.c);q.d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,q.d);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ms,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,q.d)}}
  function drop(k){var q=fb[k];if(!q)return;gl.deleteTexture(q.t);gl.deleteFramebuffer(q.f);if(q.m){gl.deleteFramebuffer(q.m);gl.deleteRenderbuffer(q.c);gl.deleteRenderbuffer(q.d)}delete fb[k]}
  var balls=new Float32Array(64),fists=new Float32Array(64),none=new Float32Array(64);
  /* o: W,H,dpr,k px an inch,cy: how far down the picture the fish lies (0-1), t,dt, fish: see spine(), gone, grip 0-1 (how far in the arms are), open 0-1, net 1-0,
     light: {sun,cloud,night}, water,green,shirt,tint (linear, 0-1), depth, flow, stir: [[x,z,r,push,foam]], silt, drops,
     cam: [x,z] how far you've turned to follow the fish, pin: 1 while the hand has its tail, sway: how the hand itself drifts, kicked: it has let go */
  function draw(o){if(!gl||dead||!F||!hand||gl.isContextLost())return null;
    var cam=o.cam||[0,0],w=Math.round(o.W*o.dpr),h=Math.round(o.H*o.dpr),i,e,fresh=R.W!==w||R.H!==h||R.k!==o.k,wi=o.W/o.k,hi=o.H/o.k,D=1.75*Math.max(wi*.8,hi*1.25),se=Math.sin(EL),ce=Math.cos(EL),aim=[cam[0],-1,cam[1]],eye=[cam[0],aim[1]+D*se,D*ce+cam[1]],bedY=-o.depth;
    var sunny=o.light.sun*(1-o.light.night),S0=unit([-.40,.84,-.30]),nt=o.light.night,gr=[1,1,1];
    var sunC=nt?[.05,.07,.12]:[2.35,2.12,1.72].map(function(v){return v*(.10+.90*sunny)}),skyC=nt?[.030,.042,.075]:[.50,.60,.70].map(function(v,i){return lerp(v,[.86,.91,.95][i],1-sunny)*(1-.16*o.light.cloud)});
    var wl=o.water,mx=Math.max(wl[0],wl[1],wl[2]),ext=wl.map(function(v){return .006+.018*(1-v/mx)+.010*(1-mx)}),lum=nt?.03:.42*(.5+.5*sunny)+.08,fog=wl.map(function(v){return v*lum*.55});
    // room around the picture: what the far and near edges see on the surface and on the bottom
    var zf=-(hi*(o.cy)/se)*1.55-3,zn=hi*(1-o.cy)/se*1.15+3,xe=wi*.5*1.45+3,box=[cam[0]-xe,cam[0]+xe,cam[1]+zf,cam[1]+zn],pan=[wi*(wi<hi?1.95:1.3),hi*.95/se],rbox=[-xe-pan[0]*.5,xe,zf,zn],beye=[-pan[0]/2,-1+D*se,D*ce-pan[1]/2],baim=[-pan[0]/2,-1,-pan[1]/2],deep=o.depth*.75,bbox=[box[0]-3,box[1]+3,box[2]-deep*2.0-6,box[3]+3],scale=[2*o.k/o.W,2*o.k/o.H],at=[0,1-2*o.cy];
    // the patch of river bottom the picture can ever show, from where the camera starts to as far as it follows: found from the corners, through the bend at the surface
    var u0=1e9,u1=-1e9,v0=1e9,v1=-1e9,pbox=[1e9,-1e9,1e9,-1e9],hE=-1+D*se,eB=-(bedY+2.6);
    [0,1].forEach(function(i){[0,1].forEach(function(j){[-1.04,1.04].forEach(function(nx){[-1.04,0,1.04].forEach(function(ny){
      var a=(nx-at[0])/scale[0],b=(ny-at[1])/scale[1],dy=b*ce-D*se,dz=-b*se-D*ce,dh=Math.hypot(a,dz),sn=dh/Math.hypot(dh,dy)/1.33,go=dh/-dy*hE+eB*sn/Math.sqrt(1-sn*sn);
      var X=-i*pan[0]+a/dh*go,Z=D*ce-j*pan[1]+dz/dh*go;pbox=[Math.min(pbox[0],X),Math.max(pbox[1],X),Math.min(pbox[2],Z),Math.max(pbox[3],Z)];
      var ex=X-beye[0],ez=Z-beye[2],R=Math.hypot(ex,ez)||1e-6,q=R*hE/(hE+eB/1.33);for(var n=0;n<6;n++){var A=Math.hypot(q,hE),B=Math.hypot(R-q,eB);q-=(q/A-1.33*(R-q)/B)/(hE*hE/(A*A*A)+1.33*eB*eB/(B*B*B))}
      var qx=beye[0]+ex*q/R-baim[0],qy=-baim[1],qz=beye[2]+ez*q/R-baim[2],wq=D-qy*se-qz*ce,U=qx*D/wq,V=(qy*ce-qz*se)*D/wq;u0=Math.min(u0,U);u1=Math.max(u1,U);v0=Math.min(v0,V);v1=Math.max(v1,V)})})})});
    pbox=[pbox[0]-3,pbox[1]+3,pbox[2]-3,pbox[3]+3];
    var bcam=[2/(u1-u0),2/(v1-v0),-(u1+u0)/(u1-u0),-(v1+v0)/(v1-v0)],fx=bcam[0]*o.W/(2*o.k),fy=bcam[1]*o.H/(2*o.k);
    var lr=Math.max(wi*.62,15),lc=[cam[0],-5,cam[1]],lx0=unit(cross([0,0,-1],S0)),ly0=cross(S0,lx0),LX=[lx0[0]/lr,lx0[1]/lr,lx0[2]/lr,-dot(lx0,lc)/lr],LY=[ly0[0]/lr,ly0[1]/lr,ly0[2]/lr,-dot(ly0,lc)/lr],LZ=[-S0[0]/40,-S0[1]/40,-S0[2]/40,dot(S0,lc)/40];
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    function tex(n,t){gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t)}
    function use(p,mode,oc){gl.useProgram(p.p);var u=p.u;function f1(n,v){if(u[n])gl.uniform1f(u[n],v)}function f2(n,v){if(u[n])gl.uniform2fv(u[n],v)}function f3(n,v){if(u[n])gl.uniform3fv(u[n],v)}function f4(n,v){if(u[n])gl.uniform4fv(u[n],v)}
      f2('scale',scale);f2('at',at);f1('D',D);f1('mode',mode);f3('eye',eye);f3('aim',aim);f3('up',[0,ce,-se]);f3('fw',[0,-se,-ce]);f3('sunD',S0);f4('lx',LX);f4('ly',LY);f4('lz',LZ);f1('t',o.t);f1('sun',sunny);f1('night',nt);f1('cloud',1-sunny);f3('sunC',sunC);f3('skyC',skyC);f3('ext',ext);f3('fog',fog);f3('green',o.green);f1('bedY',bedY);f4('oc',oc||none);f2('res',[w,h]);
      if(u.wat){tex(1,T.wat);gl.uniform1i(u.wat,1)}if(u.shad){tex(2,mode>1.5?null:T.sh);gl.uniform1i(u.shad,2)}p.f1=f1;p.f3=f3;p.f4=f4;return u}
    function attrs(n){for(var i=0;i<5;i++)i<n?gl.enableVertexAttribArray(i):gl.disableVertexAttribArray(i)}
    function grid(){gl.bindBuffer(gl.ARRAY_BUFFER,buf.grid);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf.gridI);attrs(1);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);gl.drawElements(gl.TRIANGLES,buf.gridN,gl.UNSIGNED_SHORT,0)}
    gl.disable(gl.CULL_FACE);gl.depthFunc(gl.LEQUAL);
    if(fresh){['a','s','below'].forEach(drop);var bw=Math.min(4096,Math.round(w/fx*.74)),bh=Math.min(4096,Math.round(h/fy*.80));target('a',bw,bh);target('s',bw,bh);target('below',w,h,Math.min(4,gl.getParameter(gl.MAX_SAMPLES)));R={W:w,H:h,k:o.k};
      gl.viewport(0,0,bw,bh);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);['a','s'].forEach(function(k,n){gl.bindFramebuffer(gl.FRAMEBUFFER,fb[k].f);var u=use(pr.bed,0);gl.uniform2f(u.scale,bcam[0],bcam[1]);gl.uniform2f(u.at,bcam[2],bcam[3]);pr.bed.f3('eye',beye);pr.bed.f3('aim',baim);pr.bed.f4('box',pbox);pr.bed.f1('topY',bedY+2.6);pr.bed.f1('sel',n);pr.bed.f1('seed',(F.seed%97)/97);pr.bed.f3('tint',o.tint);tex(3,T.bed);gl.uniform1i(u.bed,3);tex(4,T.bedn);gl.uniform1i(u.bedn,4);grid()})}
    // move everything
    dress();solid(o.fish);var GT=.80;if(!F.off){F.off=[0,0,0]}{var m0=mids(GT),h0=home(GT),pw=o.pin||0,sway=o.sway||[0,0,0];for(i=0;i<3;i++){var want=h0[i]+sway[i]-m0[i];F.off[i]=o.kicked?lerp(F.off[i],want,pw):want*pw}for(i=0;i<V.length;i+=Q){V[i]+=F.off[0];V[i+1]+=F.off[1];V[i+2]+=F.off[2]}}balls.fill(0);fists.fill(0);for(i=0;i<14;i++){var a=mids(.05+i/13*.80),b=.05+i/13*.80,r=(F.shape.top(b)-F.shape.bot(b))*F.L*.36;balls[i*4]=a[0];balls[i*4+1]=a[1];balls[i*4+2]=a[2];balls[i*4+3]=r*(1-o.gone)}
    var arms=[],wrists=[],a1=mids(.70),a2=mids(.86),lean=Math.atan2(-(a2[2]-a1[2]),a2[0]-a1[0]);if(o.reach>.004){if(!F.hands)F.hands=hold();
      F.hands.forEach(function(q,n){var g=ease(clamp(o.reach,0,1)),op=1-ease(clamp(o.grip,0,1)),aw=(1-g)*F.reach*1.15,
          off=[q.arm[0]*aw+op*.9,q.arm[1]*aw+op*.9,q.arm[2]*aw-op*.1],
          // the fingers don't move as one: the first finger leads and the little one trails
          curl=q.shut.map(function(c,i){var u=clamp(op*1.36-(o.kicked?i:3-i)*.12,0,1);u=u*u*(3-2*u);return[lerp(c[0],REST[i][0],u),lerp(c[1],REST[i][1],u),lerp(c[2],REST[i][2],u)]}),
          // and the wrist turns over as it opens, back of the hand up
          mix3=function(a,b){return a.map(function(v,i){return lerp(v,b[i],op)})},base=place(q.s,mix3(q.f,[-.92,-.34,-.42]),mix3(q.b,[-.10,.80,-.62]),q.at,q.pc),M=pose(mul(turn([0,1,0],(o.kicked?q.turn||0:q.turn=clamp(lean*.75,-.4,.4))*(1-op),home(q.t)),base),{curl:curl,spread:lerp(q.spread,.75,op),thumb:q.thumb.map(function(v,i){return lerp(v,[-.25,.05,.12][i],op)}),arm:q.arm}),B=new Float32Array(312),md=mids(q.t);
        if(!q.home){var keep=V;q.home=home(q.t)}if(!o.kicked||!q.ride)q.ride=[md[0]-q.home[0],md[1]-q.home[1],md[2]-q.home[2]];for(i=0;i<3;i++)off[i]+=q.ride[i]*(1-op);
        for(i=0;i<26;i++)for(e=0;e<12;e++)B[i*12+e]=M[i][e];
        [6,11,16,1].forEach(function(b,i){for(e=0;e<2;e++){var p=app(M[b+1+e],J[b+1+e].map(function(x,z){return(x+J[b+2+e][z])/2})),k=(n*8+i*2+e)*4;fists[k]=p[0]+off[0];fists[k+1]=p[1]+off[1];fists[k+2]=p[2]+off[2];fists[k+3]=.42*g*(1-op)}});
        // where this arm goes through the surface
        var p0=app(M[25],J[0]),p1=app(M[25],ELBOW),y0=p0[1]+off[1],y1=p1[1]+off[1],c=y0<0&&y1>0?-y0/(y1-y0):y0>=0?null:1;if(c!==null)wrists.push([lerp(p0[0],p1[0],c)+off[0],lerp(p0[2],p1[2],c)+off[2]]);
        arms.push({B:B,off:off,sl:q.sl})})}
    WR=wrists;
    ripples(o,rbox,o.dt);
    gl.bindBuffer(gl.ARRAY_BUFFER,buf.fishV);gl.bufferData(gl.ARRAY_BUFFER,V,gl.DYNAMIC_DRAW);var ax=sub(mids(.6),mids(.3));
    function floats(n){attrs(n);var st=n===5?44:36;gl.vertexAttribPointer(0,3,gl.FLOAT,false,st,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,st,12);gl.vertexAttribPointer(2,2,gl.FLOAT,false,st,24);gl.vertexAttribPointer(3,1,gl.FLOAT,false,st,32);if(n===5)gl.vertexAttribPointer(4,2,gl.FLOAT,false,st,36)}
    function blend(on,p,keep){if(on){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.colorMask(true,true,true,false);if(!keep)gl.depthMask(false)}else{gl.disable(gl.BLEND);gl.colorMask(true,true,true,true);gl.depthMask(true)}p.f1('soft',on?1:0)}
    function things(mode){var u;
      arms.forEach(function(q){u=use(pr.hand,mode,balls);tex(0,T.hand);gl.uniform1i(u.tex,0);gl.uniform4fv(u.B,q.B);gl.uniform3fv(u.off,q.off);gl.bindBuffer(gl.ARRAY_BUFFER,buf.hand);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf.handI);attrs(5);
        gl.vertexAttribPointer(0,4,gl.SHORT,false,24,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,24,8);gl.vertexAttribPointer(2,2,gl.UNSIGNED_SHORT,true,24,12);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,false,24,16);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,24,20);gl.drawElements(gl.TRIANGLES,hand.m,gl.UNSIGNED_SHORT,0);
        u=use(pr.cloth,mode,none);pr.cloth.f3('shirt',o.shirt);gl.uniform3fv(u.off,q.off);gl.bindBuffer(gl.ARRAY_BUFFER,buf.sleeve);gl.bufferData(gl.ARRAY_BUFFER,q.sl.v,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf.sleeveI);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,q.sl.i,gl.DYNAMIC_DRAW);floats(4);gl.drawElements(gl.TRIANGLES,q.sl.i.length,gl.UNSIGNED_SHORT,0)});
      function net(from,n,al,see){u=use(pr.net,mode,none);if(see)blend(true,pr.net);tex(0,T.tape);if(u.tape)gl.uniform1i(u.tape,0);pr.net.f1('al',al);var d=1-o.net,dn=ease(clamp(d/.5,0,1)),d=ease(clamp((d-.28)/.72,0,1));gl.uniform3fv(u.off,[d*5,-dn*3.6,d*32]);gl.bindBuffer(gl.ARRAY_BUFFER,buf.net);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf.netI);floats(4);gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_SHORT,from*2)}
      if(o.net>.01){net(0,F.net.wood,1);if(mode<.5){net(F.net.wood,F.net.bag,1,true);blend(false,pr.net);net(F.net.wood+F.net.bag,F.net.tape,1)}}
      if(o.gone<1){u=use(pr.fish,mode,fists);tex(0,T.fish);gl.uniform1i(u.tex,0);pr.fish.f1('gone',o.gone);pr.fish.f1('sil',F.sil);pr.fish.f1('real',F.photo);pr.fish.f1('seed',F.fseed%83);var ey=EYE[F.sp]||[0,0,1];pr.fish.f4('eyeb',[ey[0]/2048,ey[1]/1638.4,ey[2]/2048,0]);pr.fish.f3('axis',ax);gl.bindBuffer(gl.ARRAY_BUFFER,buf.fishV);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf.fishI);floats(5);
        if(o.gone>0&&mode<1.5)blend(true,pr.fish,true);gl.drawElements(gl.TRIANGLES,bodyN,gl.UNSIGNED_SHORT,0);if(mode<1.5)blend(true,pr.fish);gl.drawElements(gl.TRIANGLES,allN-bodyN,gl.UNSIGNED_SHORT,bodyN*2);blend(false,pr.fish)}}
    function drops(mode,kind){var L=o.drops.filter(function(d){return kind?d.kind===1:d.kind!==1});if(!L.length)return;var A=new Float32Array(L.length*8);L.forEach(function(d,i){A.set([d.x,d.y,d.z,d.r,d.a,d.ex||0,d.ey||0,kind],i*8)});var u=use(pr.drops,mode,none);gl.uniform1f(u.px,2*o.k*o.dpr);gl.bindBuffer(gl.ARRAY_BUFFER,buf.drops);gl.bufferData(gl.ARRAY_BUFFER,A,gl.DYNAMIC_DRAW);attrs(2);gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16);blend(true,pr.drops);gl.drawArrays(gl.POINTS,0,L.length);blend(false,pr.drops)}
    // what the sun sees
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.bindFramebuffer(gl.FRAMEBUFFER,fb.sh);gl.viewport(0,0,SH,SH);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);things(2);gl.disable(gl.POLYGON_OFFSET_FILL);
    // under the surface
    var q=fb.below;gl.bindFramebuffer(gl.FRAMEBUFFER,q.m);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.depthMask(false);
    var u=use(pr.floor,0);pr.floor.f4('box',bbox);pr.floor.f4('bcam',bcam);pr.floor.f3('beye',beye);pr.floor.f3('baim',baim);pr.floor.f1('topY',bedY+2.6);tex(3,fb.a.t);gl.uniform1i(u.bedA,3);tex(4,fb.s.t);gl.uniform1i(u.bedS,4);var si=new Float32Array(12);o.silt.slice(0,3).forEach(function(s,i){si.set([s.x,s.z,s.r,s.a],i*4)});pr.floor.f4('silt',si);pr.floor.f3('mud',o.mud);grid();gl.depthMask(true);
    things(0);drops(0,1);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,q.m);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,q.f);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    // the surface, then what stands out of it
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.depthMask(false);
    u=use(pr.water,1);pr.water.f4('box',box);pr.water.f4('rbox',[rbox[0],rbox[2],rbox[1]-rbox[0],rbox[3]-rbox[2]]);pr.water.f1('rough',o.rough);tex(3,q.t);gl.uniform1i(u.below,3);tex(4,T.rip);gl.uniform1i(u.rip,4);grid();gl.depthMask(true);
    things(1);drops(1,0);return cv}
  // the middle of the body where the hands expect it
  function home(t){var c=(F.shape.top(t)+F.shape.bot(t))/2*F.L;return[F.x0+(t-.32)*F.L,F.y0+c*Math.cos(ROLL),c*Math.sin(ROLL)]}
  function ease(t){t=clamp(t,0,1);return t*t*(3-2*t)}
  return{ok:function(){return!!gl&&!dead},load:load,coat:coat,ready:function(){return!!T.hand},start:start,draw:draw,roll:ROLL,wrists:function(){return WR},at:function(){return F},mid:mids,end:function(){F=null;if(cv&&gl){['a','s','below'].forEach(drop);R.W=0;cv.width=cv.height=1}}}}
root.CloseUp={make:make};
})(this);
