/* Dead Drift: the trout and the hands in the landing close-up, in three dimensions.
   The trout is a solid body wrapped in its own portrait, with a spine that bends and fins that stand off it. The hands have real joints: the
   fingers close until they touch whatever fish is there, and open when it kicks. landing.js paints the water and says what happens when.
   Units are inches at the size the fish is drawn: x to the right (the tail), y up, z toward you.
   The hand and forearm come from MakeHuman's body and skin photographs (public domain, models/LICENSE.txt), smoothed and given finer creases. */
(function(root){
'use strict';
var S=root.Sim,clamp=S.clamp,lerp=S.lerp,smooth=S.smooth,PI=Math.PI;

/* ---------- Shaders ---------- */
var LIGHT=['precision highp float;varying vec3 P,N;varying vec2 T;varying float K;uniform sampler2D tex,lace;uniform vec3 water,grade;uniform float t,sun,D,haze;uniform vec4 oc[16];uniform vec3 eyeOff;',
 'const vec3 L=vec3(-.36,.80,.48);',
 'float hid(vec3 n){float o=1.;for(int i=0;i<16;i++){if(oc[i].w<=0.)continue;vec3 d=oc[i].xyz-P;float r=oc[i].w,q=dot(d,d);o*=1.-.62*clamp(r*r/max(q,r*r*.6),0.,1.)*smoothstep(-.25,.75,dot(n,d)/sqrt(q))*smoothstep(r*3.4,r*.9,sqrt(q));}return o;}',
 // the moving net of light that ripples throw on whatever is under them
 'float net(vec3 n){vec2 q=P.xz*.055+vec2(P.y*.02,0.);float a=texture2D(lace,q+vec2(t*.022,t*.013)).a,b=texture2D(lace,q*1.4+vec2(-t*.017,t*.02)).a;return (a+b)*smoothstep(-.1,.8,n.y);}',
 'vec3 under(vec3 c){float z=max(0.,-P.z);float h=1.-exp(-z*haze);c=mix(c,c*mix(vec3(1.),water*1.5,.16),.6);c*=grade;return mix(c,water*mix(vec3(1.),grade,.8),h);}'].join('\n');
var FV='attribute vec3 p,n;attribute vec2 u;attribute float k;uniform vec2 scale,at;uniform float D;varying vec3 P,N;varying vec2 T;varying float K;void main(){P=p;N=n;T=u;K=k;float w=(D-p.z)/D;gl_Position=vec4(p.xy*scale+at*w,-p.z*.008*w,w);}';
var FF=[LIGHT,'void main(){vec4 c=texture2D(tex,T);if(K>.5){if(c.a<.03||(K>1.01&&K<1.259))discard;c.rgb/=c.a;}else c.rgb/=max(c.a,.3);',
 'vec3 V=normalize(vec3(-P.xy*.25,D-P.z)),n=normalize(N);if(K>.5&&dot(n,V)<0.)n=-n;float o=hid(n),d=dot(n,L),f=max(0.,dot(n,V));',
 'vec3 am=mix(vec3(.47,.49,.46),vec3(.58,.63,.63),.5+.5*n.y);float w=max(0.,(d+.30)/1.30);',
 'float ca=net(n)*sun;vec3 H=normalize(L+V);float lum=dot(c.rgb,vec3(.3,.5,.2)),s=pow(max(0.,dot(n,H)),64.)*.55*(.6+lum)+pow(max(0.,dot(n,H)),12.)*.16;',
 'vec3 x;if(K>.5){x=c.rgb*(am+vec3(.62,.60,.54)*(.45+.35*w)+ca*.22)*mix(.45,1.,o)*(K>1.5?.62:1.);x+=c.rgb*.10;}',
 'else{x=c.rgb*(am*.92+vec3(.80,.77,.68)*w*(.72+.28*sun)+ca*.42)*mix(.30,1.,o)+s*vec3(.86,.95,.98)*o;x+=water*.35*pow(1.-f,3.)*(.5+.5*n.y);x*=mix(.26,1.,smoothstep(.05,.44,f));}',
 'x=under(x);float a=K>.5?c.a:1.;a*=fade(P.z);gl_FragColor=vec4(x*a,a);}'].join('\n').replace('void main','uniform float gone;float fade(float z){return 1.-gone;}\nvoid main');
var HV=['attribute vec4 p,n,j,w;attribute vec2 u;uniform vec4 B[78];uniform vec2 scale,at;uniform float D;uniform vec3 off;varying vec3 P,N;varying vec2 T;varying float K;',
 'vec3 go(vec4 v,float i){int k=int(i+.5)*3;return vec3(dot(B[k],v),dot(B[k+1],v),dot(B[k+2],v));}',
 'void main(){vec4 q=vec4(p.xyz/3200.,1.),m=vec4(n.xyz,0.);P=go(q,j.x)*w.x+go(q,j.y)*w.y+go(q,j.z)*w.z+go(q,j.w)*w.w+off;N=go(m,j.x)*w.x+go(m,j.y)*w.y+go(m,j.z)*w.z+go(m,j.w)*w.w;T=u;K=0.;float z=(D-P.z)/D;gl_Position=vec4(P.xy*scale+at*z,-P.z*.008*z,z);}'].join('\n');
var HF=['#extension GL_OES_standard_derivatives:enable',LIGHT,'void main(){vec3 m=texture2D(tex,T).rgb,V=normalize(vec3(-P.xy*.25,D-P.z)),n=normalize(N);',
 // skin relief, from how its height changes across the screen
 'vec3 dx=dFdx(P),dy=dFdy(P);float hi=texture2D(tex,T+vec2(0.,.5)).g,hx=clamp(dFdx(hi),-.05,.05),hy=clamp(dFdy(hi),-.05,.05);vec3 r1=cross(dy,n),r2=cross(n,dx);float e=dot(dx,r1);vec2 fw=abs(dFdx(T))+abs(dFdy(T));if(max(fw.x,fw.y)<.03)n=normalize(abs(e)*n-sign(e)*(hx*r1+hy*r2)*.055);',
 'float o=hid(n),d=dot(n,L),f=max(0.,dot(n,V));vec3 w=max(vec3(0.),(vec3(d)+vec3(.55,.36,.30))/vec3(1.55,1.36,1.30));',
 'vec3 b=m*1.04;vec3 am=mix(vec3(.36,.34,.32),vec3(.45,.48,.47),.5+.5*n.y);',
 'vec3 H=normalize(L+V);float s=pow(max(0.,dot(n,H)),38.)*.17+pow(max(0.,dot(n,H)),9.)*.05;',
 'vec3 x=b*(am+vec3(.60,.57,.50)*w*(.76+.24*sun)+net(n)*sun*.20)*mix(vec3(.42,.27,.24),vec3(1.),o)+s*vec3(.9,.96,.98)*o;x+=vec3(.16,.04,.02)*pow(1.-f,2.)*w;x*=mix(vec3(.58,.46,.44),vec3(1.),smoothstep(.0,.36,f));',
 'gl_FragColor=vec4(under(x),1.);}'].join('\n');
var SV='attribute vec3 p,n;attribute vec2 u;attribute float k;uniform vec2 scale,at;uniform float D;uniform vec3 off;varying vec3 P,N;varying vec2 T;varying float K;void main(){P=p+off;N=n;T=u;K=k;float w=(D-P.z)/D;gl_Position=vec4(P.xy*scale+at*w,-P.z*.008*w,w);}';
var SF=[LIGHT,'uniform vec3 shirt;float r2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(r2(i),r2(i+vec2(1,0)),f.x),mix(r2(i+vec2(0,1)),r2(i+vec2(1,1)),f.x),f.y);}',
 'void main(){vec3 V=normalize(vec3(-P.xy*.25,D-P.z)),n=normalize(N);if(dot(n,V)<0.)n=-n;float o=hid(n),d=dot(n,L),f=max(0.,dot(n,V));',
 'float we=.97+.03*sin(T.y*30.+T.x*30.),gr=.86+.22*vn(T*vec2(9.,5.))+.08*vn(T*vec2(40.,24.));vec3 b=shirt*we*gr;',
 'float hem=smoothstep(.035,.0,abs(T.y-.86))+smoothstep(.02,.0,abs(T.y-.12))*step(.45,fract(T.x*9.))*.6;b*=1.-.42*hem;if(K>.5)b*=.32;', // K: the inside of the cuff
 'vec3 am=mix(vec3(.20,.22,.24),vec3(.38,.43,.45),.5+.5*n.y);float w=max(0.,(d+.25)/1.25);vec3 x=b*(am+vec3(.56,.54,.48)*w+net(n)*sun*.12)*mix(.35,1.,o);x*=mix(.42,1.,smoothstep(.0,.40,f));gl_FragColor=vec4(under(x),1.);}'].join('\n');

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
    for(k=0;k<3;k++)for(s=0;s<46&&c[k]<lim[k];s++){c[k]+=.04;if(hits(k)){c[k]-=.04;break}}})}

function make(){
  var cv=null,gl=null,pr={},hand=null,handT=null,laceT=null,fishT=null,buf={},F=null,dead=false,asked=false;
  function shader(k,s){var q=gl.createShader(k);gl.shaderSource(q,s);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS)&&root.console)console.warn(gl.getShaderInfoLog(q));return q}
  function program(v,f,names){var p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));names.forEach(function(n,i){gl.bindAttribLocation(p,i,n)});gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw 0;
    var u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS),i;for(i=0;i<n;i++){var a=gl.getActiveUniform(p,i).name.replace('[0]','');u[a]=gl.getUniformLocation(p,a)}return{p:p,u:u}}
  function texture(src,rep){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);var w=rep?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);return t}
  // textures need sides that are powers of two
  function square(im,w,h){var c=document.createElement('canvas');c.width=w;c.height=h;var g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,w,h);return c}
  function build(){if(!gl.getExtension('OES_standard_derivatives')||gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS)<96)throw 0;
    pr.fish=program(FV,FF,['p','n','u','k']);pr.hand=program(HV,HF,['p','n','u','j','w']);pr.cloth=program(SV,SF,['p','n','u','k']);
    ['fishV','fishI','sleeve','sleeveI'].forEach(function(k){buf[k]=gl.createBuffer()});handT=laceT=fishT=null;if(hand)upHand()}
  function upHand(){var n=hand.n,m=hand.m;buf.hand=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf.hand);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(hand.b,8,n*24),gl.STATIC_DRAW);buf.handI=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf.handI);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(hand.b,8+n*24,m*2),gl.STATIC_DRAW);handT=texture(square(hand.im,1024,2048))}
  // the model is fetched the first time a fish is hooked
  function load(){if(asked||!gl)return;asked=true;var v='?v=2',im=new Image(),b=null,ready=0;function got(){if(++ready<2)return;var d=new DataView(b);hand={b:b,im:im,n:d.getUint32(0,true),m:d.getUint32(4,true)};if(!dead)upHand()}
    im.onload=got;im.onerror=function(){asked=false};im.src='models/arm.webp'+v;fetch('models/arm.bin'+v).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()}).then(function(a){b=a;got()}).catch(function(){asked=false})}
  try{cv=document.createElement('canvas');gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,depth:true,failIfMajorPerformanceCaveat:true});if(gl)build()}catch(e){gl=null}
  if(gl){cv.addEventListener('webglcontextlost',function(e){e.preventDefault();dead=true});cv.addEventListener('webglcontextrestored',function(){try{build();dead=false}catch(e){dead=true}})}

  /* ---------- The trout ---------- */
  var NR=58,NS=30,GX=76,GY=16,PX=9,PY=7,VN=NR*NS+(GX+1)*(GY+1)+4*(PX+1)*(PY+1),V=new Float32Array(VN*9),bodyN=0,allN=0,SPN=81,sx=new Float32Array(SPN),sz=new Float32Array(SPN),sh=new Float32Array(SPN);
  function index(){var I=[],i,j,b=0;for(i=0;i<NR-1;i++)for(j=0;j<NS;j++){var a=i*NS+j,c=i*NS+(j+1)%NS;I.push(a,c,a+NS,c,c+NS,a+NS)}bodyN=I.length;b=NR*NS;
    function grid(nx,ny){for(i=0;i<nx;i++)for(j=0;j<ny;j++){var a=b+i*(ny+1)+j;I.push(a,a+1,a+ny+1,a+1,a+ny+2,a+ny+1)}b+=(nx+1)*(ny+1)}
    grid(PX,PY);grid(PX,PY);grid(GX,GY);grid(PX,PY);grid(PX,PY);allN=I.length;return new Uint16Array(I)} // far fins, then the ones down the middle, then the near ones
  // how thick the fish is side to side, as a share of how deep
  function wide(t){return t<.2?lerp(.74,.60,smooth(0,.2,t)):t<.6?.60-.04*smooth(.3,.6,t):lerp(.56,.20,smooth(.6,.89,t))}
  /* q: x,y,z of the shoulder, yaw, pitch, roll, bend (a C shape), amp and ph of the swimming wave, gill 0-1, fan: how far the side fins stand out */
  function spine(q){var i,n=SPN-1;for(i=0;i<=n;i++){var t=lerp(-.04,1.04,i/n);sh[i]=q.bend*smooth(.12,1,t)*1.25-q.bend*.25+q.amp*(.10+1.05*Math.pow(clamp(t,0,1),1.5))*Math.sin(t*5.4-q.ph)}
    var k0=Math.round((.32+.04)/1.08*n),ds=1.08/n;sx[k0]=sz[k0]=0;for(i=k0+1;i<=n;i++){sx[i]=sx[i-1]+Math.cos(sh[i-1])*ds;sz[i]=sz[i-1]+Math.sin(sh[i-1])*ds}for(i=k0-1;i>=0;i--){sx[i]=sx[i+1]-Math.cos(sh[i])*ds;sz[i]=sz[i+1]-Math.sin(sh[i])*ds}}
  var o3=[0,0,0,0];function along(t){var u=clamp((t+.04)/1.08,0,1)*(SPN-1),i=Math.min(SPN-2,u|0),f=u-i;o3[0]=lerp(sx[i],sx[i+1],f);o3[1]=lerp(sz[i],sz[i+1],f);o3[2]=lerp(sh[i],sh[i+1],f);return o3}
  function solid(q){var f=F,sp=f.shape,L=f.L,i,j,o=0,cy=Math.cos(q.yaw),sy=Math.sin(q.yaw),cp=Math.cos(q.pitch),spi=Math.sin(q.pitch),cr=Math.cos(q.roll),sr=Math.sin(q.roll);spine(q);
    // along the body, up, and out to the side -> the world
    function put(t,y,side,u,v,k){var a=along(t),x=a[0]-Math.sin(a[2])*side,z=a[1]+Math.cos(a[2])*side,y1=y*cr-z*sr,z1=y*sr+z*cr,x2=x*cp-y1*spi,y2=x*spi+y1*cp;V[o]=q.x+(x2*cy+z1*sy)*L;V[o+1]=q.y+y2*L;V[o+2]=q.z+(z1*cy-x2*sy)*L;V[o+6]=u;V[o+7]=v;V[o+8]=k;o+=9}
    function vv(y){return(.202-y*.955)/.8}function uu(t){return .022+t*.955}
    var out=[];
    for(i=0;i<NR;i++){var g=i/(NR-1),t=.002+.886*(g*.72+g*g*.28),tp=sp.top(t),bt=sp.bot(t),c=(tp+bt)/2,H=(tp-bt)/2,W=H*wide(t)*(1+.16*q.gill*Math.exp(-Math.pow((t-.172)/.03,2)));if(t>.85)W*=1-.6*smooth(.85,.889,t);
      for(j=0;j<NS;j++){var an=j/NS*2*PI,ca=Math.cos(an),sa=Math.sin(an);put(t,c+H*ca,W*(sa<0?-1:1)*Math.pow(Math.abs(sa),.92),uu(t),vv(c+H*ca*.955),0)}}
    normals(0,NR,NS,true);
    function flank(t,y){var tp=sp.top(t),bt=sp.bot(t),c=(tp+bt)/2,H=(tp-bt)/2,e=clamp((y-c)/H,-1,1);return H*wide(t)*Math.sqrt(1-e*e)}
    // a side fin hinges where it's rooted and trails back and out from there. box: along0, along1, down0, down1; root: its two ends
    function paddle(b,r0,r1,open,side){var s=o/9;for(i=0;i<=PX;i++)for(j=0;j<=PY;j++){var t=lerp(b[0],b[1],i/PX),y=lerp(b[2],b[3],j/PY),m=clamp((y-r0[1])/(r1[1]-r0[1]),0,1),rt=lerp(r0[0],r1[0],m),ry=lerp(r0[1],r1[1],m),d=Math.max(0,Math.hypot((t-rt),(y-ry)*.8)*(t>rt||y<ry?1:0)),w=flank(rt,ry),fl=open+.12*Math.sin(q.ph*.55+side+t*9);
        put(rt+(t-rt)*Math.cos(fl*.8),ry+(y-ry)*Math.cos(fl*.5),side*(w*.96+d*Math.sin(fl)+.002),uu(t),.5+vv(y),side<0?2:1)}normals(s,PX+1,PY+1,false)}
    var pec=[[.206,.345,-.028,-.098],[.2145,-.034],[.2235,-.056]],pel=[[.462,.560,-.066,-.172],[.474,-.088],[.500,-.088]],y0=sp.bot(.487)+.014;pel[1][1]=pel[2][1]=y0;pel[2][1]-=.004;
    paddle(pec[0],pec[1],pec[2],q.fan,-1);paddle(pel[0],pel[1],pel[2],q.fan*.5,-1);
    var s0=o/9;for(i=0;i<=GX;i++)for(j=0;j<=GY;j++){var u=i/GX,v=j/GY;var y;t=(u-.022)/.955;y=(.202-v*.4)/.955;var tt=clamp(t,0,.88),ov=Math.max(0,y-sp.top(tt),sp.bot(tt)-y);put(t,y,ov*.20*Math.sin(q.ph*.8+t*16)*(t<.86?1:.4),u,v*.5,1.25+(t>.84?.2:clamp(Math.max(y-sp.top(tt),sp.bot(tt)-y)*7,-.2,.2)))}
    normals(s0,GX+1,GY+1,false);paddle(pec[0],pec[1],pec[2],q.fan,1);paddle(pel[0],pel[1],pel[2],q.fan*.5,1)}
  function normals(s,n,m,wrap){for(var i=0;i<n;i++)for(var j=0;j<m;j++){var a=(s+Math.max(0,i-1)*m+j)*9,b=(s+Math.min(n-1,i+1)*m+j)*9,c=(s+i*m+(wrap?(j+m-1)%m:Math.max(0,j-1)))*9,d=(s+i*m+(wrap?(j+1)%m:Math.min(m-1,j+1)))*9,ax=V[b]-V[a],ay=V[b+1]-V[a+1],az=V[b+2]-V[a+2],bx=V[d]-V[c],by=V[d+1]-V[c+1],bz=V[d+2]-V[c+2],x=by*az-bz*ay,y=bz*ax-bx*az,z=bx*ay-by*ax,l=Math.hypot(x,y,z)||1,o=(s+i*m+j)*9;V[o+3]=x/l;V[o+4]=y/l;V[o+5]=z/l}}

  /* ---------- Holding it ---------- */
  function sleeve(M,to,len,w0){ // a wet shirt sleeve, pushed up the forearm, along to (a direction): the cuff, turned under, then folds
    var a=app(M,[-1.44,5.2,-.3]),d0=unit(sub(app(M,ELBOW),app(M,J[0]))),u0=unit(sub(app(M,[1,0,0]),app(M,J[0]))),n=34,m=26,O=[],I=[],i,j,p=a,q=d0,pts=[];
    for(i=0;i<n;i++){var s=i/(n-1),st=i<9?.13:len/(n-9);q=unit([lerp(d0[0],to[0],smooth(.14,.5,s)),lerp(d0[1],to[1],smooth(.14,.5,s)),lerp(d0[2],to[2],smooth(.14,.5,s))]);pts.push([p,q]);p=[p[0]+q[0]*st,p[1]+q[1]*st,p[2]+q[2]*st]}
    var at=0;for(i=0;i<n;i++){var c=pts[i][0],ax=pts[i][1],sd=unit(cross(ax,u0)),up=cross(sd,ax);if(i)at+=i<10?.13:len/(n-9);
      for(j=0;j<m;j++){var g=j/m*2*PI,cuff=smooth(1.12,1.0,at),f=i<1?.80:1,R=w0*(1.02+.20*cuff+.035*Math.max(0,at-1)+(at>1.05?.055*Math.sin(at*2.6+Math.sin(g*2+at)*1.7)*smooth(1.05,2,at):0)+.02*Math.sin(g*3+at*1.7))*f;
        O.push(c[0]+(sd[0]*Math.cos(g)*1.14+up[0]*Math.sin(g)*.92)*R,c[1]+(sd[1]*Math.cos(g)*1.14+up[1]*Math.sin(g)*.92)*R,c[2]+(sd[2]*Math.cos(g)*1.14+up[2]*Math.sin(g)*.92)*R,0,0,0,j/m*7,at,i<1?1:0);if(i<n-1){var e=i*m+j,h=i*m+(j+1)%m;I.push(e,h,e+m,h,h+m,e+m)}}}
    var keep=V;V=new Float32Array(O);normals(0,n,m,true);var r=V;V=keep;return{v:r,i:new Uint16Array(I)}}
  function place(s,F0,B0,at,pc){var b=unit(B0),f=unit(sub(F0,b.map(function(x){return x*dot(F0,b)}))),c=cross(f,b).map(function(x){return x*s}),m=[b[0],-f[0],c[0],0,b[1],-f[1],c[1],0,b[2],-f[2],c[2],0],p=app(m,pc);m[3]=at[0]-p[0];m[7]=at[1]-p[1];m[11]=at[2]-p[2];return m}
  function hold(){ // where the hands go on this fish
    var sp=F.shape,L=F.L;function nearFish(p){var t=p[0]/L+.32,tt=clamp(t,.01,.88),c=(sp.top(tt)+sp.bot(tt))/2*L,H=(sp.top(tt)-sp.bot(tt))/2*L,W=H*wide(tt),y=p[1]-c,z=p[2],e=Math.hypot(y/H,z/W)||.01,g=Math.hypot(y/H/H,z/W/W)||.01;return(e-1)*e/g}
    var t1=.40,t2=.80,x1=(t1-.32)*L,x2=(t2-.32)*L,H=[
      {s:1,at:[x1,sp.bot(t1)*L-.02,0],f:[.10,-.10,1],b:[.05,-1,-.16],pc:[-.49,lerp(-5.2,-4.3,smooth(9,18,L)),.2],curl:[[.15,.12,.1],[.15,.12,.1],[.15,.12,.1],[.15,.12,.1]],spread:0,thumb:[.9,.3,.3],arm:unit([-.20,.95,-.95]),max:[1.35,1.0,.6]},
      {s:-1,at:[x2,sp.top(t2)*L*.9+.05,.05],f:[-.16,-.62,.78],b:[.10,.80,.62],pc:[-.49,-3.3,.2],curl:[[.1,.2,.1],[.1,.2,.1],[.1,.2,.1],[.1,.2,.1]],spread:.05,thumb:[.35,.35,.35],arm:unit([.46,1.05,-.55]),max:[1.4,1.75,1.05]}];
    H.forEach(function(h){h.base=place(h.s,h.f,h.b,h.at,h.pc);grip(h.base,h,nearFish);h.shut=h.curl.map(function(c){return c.slice()});h.sl=sleeve(pose(h.base,h)[25],h.arm,F.reach,1.42)});return H}

  /* art: the flat portrait (skin above, side fins below), shape: Fish.shape, L: drawn length, reach: how much arm is needed to leave the picture */
  function start(o){if(!gl||dead)return false;F={shape:o.shape,L:o.L,reach:o.reach,hands:null};if(fishT)gl.deleteTexture(fishT);gl.activeTexture(gl.TEXTURE0);fishT=texture(square(o.art,o.art.width>1100?2048:1024,1024));if(!laceT)laceT=texture(square(o.lace,256,256),true);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf.fishI);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index(),gl.STATIC_DRAW);return true}
  // how far the middle of the fish has moved, at one point along it, from where it was when the hands took hold
  function moved(t){var g=(-.72+Math.sqrt(.5184+1.12*(t-.002)/.886))/.56,i=Math.round(clamp(g,0,1)*(NR-1)),e=i/(NR-1),tr=.002+.886*(e*.72+e*e*.28),a=i*NS*9,b=a+NS/2*9;return[(V[a]+V[b])/2-(tr-.32)*F.L,(V[a+1]+V[b+1])/2-(F.shape.top(tr)+F.shape.bot(tr))/2*F.L,(V[a+2]+V[b+2])/2]}
  var fishBalls=new Float32Array(64),handBalls=new Float32Array(64);
  /* o: W,H,dpr, cx,cy (where the shoulder rests, px), k px an inch, t, water, grade, sun, haze, fish: see spine(), gone: faded out, grip 0-1 (how far in the arms are), open 0-1 */
  function draw(o){if(!gl||dead||!F||gl.isContextLost())return null;var w=Math.round(o.W*o.dpr),h=Math.round(o.H*o.dpr),D=o.D,i;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.CULL_FACE);
    function use(p,tex,balls){gl.useProgram(p.p);var u=p.u;gl.uniform2f(u.scale,2*o.k/o.W,2*o.k/o.H);gl.uniform2f(u.at,o.cx/o.W*2-1,1-o.cy/o.H*2);gl.uniform1f(u.D,D);gl.uniform1f(u.t,o.t);gl.uniform1f(u.sun,o.sun);gl.uniform1f(u.haze,o.haze);gl.uniform3fv(u.water,o.water);gl.uniform3fv(u.grade,o.grade);gl.uniform4fv(u.oc,balls);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);if(u.tex)gl.uniform1i(u.tex,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,laceT);gl.uniform1i(u.lace,1)}
    function attrs(n){for(var i=0;i<5;i++)i<n?gl.enableVertexAttribArray(i):gl.disableVertexAttribArray(i)}
    solid(o.fish);
    // both shade each other: stand-in balls down the fish, and at the finger joints
    fishBalls.fill(0);handBalls.fill(0);for(i=0;i<14;i++){var r=Math.round((.04+i/13*.80)*(NR-1)),a=r*NS*9,b=(r*NS+NS/2)*9;fishBalls[i*4]=(V[a]+V[b])/2;fishBalls[i*4+1]=(V[a+1]+V[b+1])/2;fishBalls[i*4+2]=(V[a+2]+V[b+2])/2;fishBalls[i*4+3]=Math.hypot(V[a]-V[b],V[a+1]-V[b+1],V[a+2]-V[b+2])*.34*(1-o.gone)}
    if(o.grip>.005&&hand&&handT){if(!F.hands)F.hands=hold();
      F.hands.forEach(function(q,n){var op=ease(o.open),off=[0,(1-ease(o.grip))*F.reach*.95,-(1-ease(o.grip))*2-op*(n?.5:.1)],curl=q.shut.map(function(c,i){return[lerp(c[0],.16+i*.05,op),lerp(c[1],.32+i*.05,op*.85),lerp(c[2],.2,op*.85)]}),M=pose(q.base,{curl:curl,spread:lerp(q.spread,.35,op),thumb:q.thumb.map(function(v,i){return lerp(v,[n?.2:.1,.25,.2][i],op)}),arm:q.arm}),B=new Float32Array(312);if(!n)off[1]-=op*.7;else{off[1]+=op*1.1;off[2]-=op*.6}
        if(!op||!q.ride)q.ride=moved(n?.80:.40);for(i=0;i<3;i++)off[i]+=q.ride[i]*ease(o.grip);
        for(i=0;i<26;i++)for(var e=0;e<12;e++)B[i*12+e]=M[i][e];
        FING.forEach(function(b,i){for(e=0;e<2;e++){var p=app(M[b+1+e],J[b+1+e].map(function(x,z){return(x+J[b+2+e][z])/2})),k=(n*8+i*2+e)*4;handBalls[k]=p[0]+off[0];handBalls[k+1]=p[1]+off[1];handBalls[k+2]=p[2]+off[2];handBalls[k+3]=PAD[i]*1.15}});
        use(pr.hand,handT,fishBalls);gl.uniform4fv(pr.hand.u.B,B);gl.uniform3fv(pr.hand.u.off,off);gl.bindBuffer(gl.ARRAY_BUFFER,buf.hand);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf.handI);attrs(5);
        gl.vertexAttribPointer(0,4,gl.SHORT,false,24,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,24,8);gl.vertexAttribPointer(2,2,gl.UNSIGNED_SHORT,true,24,12);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,false,24,16);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,24,20);gl.drawElements(gl.TRIANGLES,hand.m,gl.UNSIGNED_SHORT,0);
        use(pr.cloth,handT,fishBalls);gl.uniform3fv(pr.cloth.u.shirt,o.shirt);gl.uniform3fv(pr.cloth.u.off,off);gl.bindBuffer(gl.ARRAY_BUFFER,buf.sleeve);gl.bufferData(gl.ARRAY_BUFFER,q.sl.v,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf.sleeveI);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,q.sl.i,gl.DYNAMIC_DRAW);floats();gl.drawElements(gl.TRIANGLES,q.sl.i.length,gl.UNSIGNED_SHORT,0)})}
    function floats(){attrs(4);gl.vertexAttribPointer(0,3,gl.FLOAT,false,36,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,36,12);gl.vertexAttribPointer(2,2,gl.FLOAT,false,36,24);gl.vertexAttribPointer(3,1,gl.FLOAT,false,36,32)}
    if(o.gone<1){use(pr.fish,fishT,handBalls);gl.uniform1f(pr.fish.u.gone,o.gone);gl.bindBuffer(gl.ARRAY_BUFFER,buf.fishV);gl.bufferData(gl.ARRAY_BUFFER,V,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf.fishI);floats();
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawElements(gl.TRIANGLES,bodyN,gl.UNSIGNED_SHORT,0);gl.depthMask(false);gl.drawElements(gl.TRIANGLES,allN-bodyN,gl.UNSIGNED_SHORT,bodyN*2);gl.depthMask(true);gl.disable(gl.BLEND)}
    return cv}
  function ease(t){t=clamp(t,0,1);return t*t*(3-2*t)}
  return{ok:function(){return!!gl&&!dead},load:load,ready:function(){return!!handT},start:start,draw:draw,end:function(){F=null;if(cv&&gl){cv.width=cv.height=1}}}}
root.CloseUp={make:make};
})(this);
