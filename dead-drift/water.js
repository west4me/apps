/* Dead Drift: the surface of the water, drawn from overhead photos of real trout streams. Mostly you look through it: fine silver glints where
   it's quick, whitewater only where a boulder makes it, and a sheen of sky that falls away through polarized glasses.
   It's a small WebGL shader that carries its pattern along on the same current that carries the fly (river.flow in sim.js), so what you
   see is what you'll get. Where WebGL is missing or slow, ok() is false and game.js draws its simpler lines instead.
   It draws to its own canvas in river coordinates; game.js lays that over the river, on top of the fish. */
(function(root){
'use strict';
var S=root.Sim,GW=560,GH=240,U=S.U,V=S.V,TILE=256;
var VERT='attribute vec2 a;varying vec2 w;uniform vec4 box;void main(){w=mix(box.xy,box.zw,vec2(a.x,-a.y)*.5+.5);gl_Position=vec4(a,0.,1.);}';
var FRAG=[
'precision highp float;varying vec2 w;',
'uniform sampler2D flowT,featT,noiseT,bankT;',
'uniform float t,sun,low,am,cloud,night,mist,glare,still,lake,tip;uniform vec4 box;',
'const vec2 WORLD=vec2('+U+'.,'+V+'.);',
'vec4 o;void over(vec3 c,float a){a=clamp(a,0.,1.);o=vec4(c*a,a)+o*(1.-a);}',
'vec4 N(vec2 p){return texture2D(noiseT,p);}',
// one snapshot of the surface, carried downstream: x foam strands, y bubbles, z lean of the little waves, w how thick they come
'vec4 snap(vec2 p,vec2 F){vec2 h=F*.05;',
' float s=(N((p-h)/vec2(190.,120.)).r+N(p/vec2(190.,120.)).r+N((p+h)/vec2(190.,120.)).r)/3.;',
' return vec4(s,N(p/58.+.61).g,N(p/134.).b*.6+N(p/91.+.37).b*.4,N(p/vec2(420.,300.)+.2).g);}',
'void main(){o=vec4(0.);vec2 q=w/WORLD;vec4 A=texture2D(flowT,q),B=texture2D(featT,q);',
' vec2 F=vec2(A.r*220.-95.,A.g*180.-90.);float edge=A.b*68.-8.,dep=A.a,sp=length(F),front=B.r,slick=B.g,seam=B.b;',
' float wet=smoothstep(-1.,2.5,edge),on=wet*(1.-smoothstep(.25,.7,B.a));',
' if(wet>.0){',
// two snapshots trade places, so the pattern travels without ever stretching out
'  float j=t/1.1+N(w/1400.).g*.3,a=fract(j),b=fract(j+.5),ma=1.-abs(2.*a-1.);vec2 ka=floor(j)*vec2(.37,.71)*150.,kb=floor(j+.5)*vec2(.53,.29)*150.+61.;',
'  vec4 m=mix(snap(w-F*(b-.5)*1.1+kb,F),snap(w-F*(a-.5)*1.1+ka,F),ma);float con=1./sqrt(ma*ma+(1.-ma)*(1.-ma));',
'  float s=(m.x-.5)*con,bub=(m.y-.5)*con,l=(m.z-.5)*con*2.,gust=(m.w-.5)*con;',
'  float fast=smoothstep(24.,84.,sp),shal=1.-smoothstep(.2,.7,dep),day=1.-night;',
// riffles stay put over the shallow, stony places while the glints run through them
'  float bar=N(w/vec2(760.,430.)+.13).g*.65+N(w/vec2(300.,190.)+.7).g*.35,rif=clamp(smoothstep(.40,.66,bar+gust*.34)*(.35+.65*fast)*(.55+.6*shal)+.16*fast,0.,1.)*(1.-.9*slick)*smoothstep(3.,26.,edge);',
'  vec3 sky=mix(mix(vec3(.80,.90,.95),am>.5?vec3(1.,.83,.62):vec3(1.,.72,.55),low*sun*.85),vec3(.62,.75,1.),night);',
// the far bank, faint and broken, in the quiet water along the edge
'  vec2 e=vec2(8.,0.)/WORLD.x;float gx=texture2D(flowT,q+vec2(e.x,0.)).b-texture2D(flowT,q-vec2(e.x,0.)).b,gy=texture2D(flowT,q+vec2(0.,8./WORLD.y)).b-texture2D(flowT,q-vec2(0.,8./WORLD.y)).b;',
'  float gl=length(vec2(gx,gy));if(gl>.03&&edge<44.&&glare>.02){vec2 d=vec2(gx,gy)/gl;vec2 at=w-d*(edge*1.5+34.)+vec2(l*7.,bub*9.);vec4 R=texture2D(bankT,at/WORLD);if(R.a>.01)over(R.rgb*.6,R.a*smoothstep(lake,lake+80.,w.x+step(300.,w.y)*2000.)*(1.-smoothstep(4.,42.,edge))*(.24+.2*low)*glare*(1.-.6*fast));}',
// sky glare: soft sheets lying along the current. They slide as you tip the glasses, and then they're gone
'  float sh=N(w/vec2(1900.,900.)+vec2(tip*.0011+t*.0016*still,tip*.0032)).a*.62+N(w/vec2(900.,380.)+vec2(.31-t*.004*still,tip*.0055)).a*.38+l*.07+gust*.06;',
'  over(sky,(.07+.46*smoothstep(.36,.76,sh))*glare*glare*(.5+.35*sun+.25*cloud)*mix(1.,.34,night)*(1.-.45*slick)*mix(smoothstep(0.,58.,edge),1.,smoothstep(lake,lake+80.,w.x+step(300.,w.y)*2000.)));', // and thin out toward open lake
// little waves: each has a dark side you can see down into and a bright side that shows the sky
'  over(vec3(.02,.07,.08),smoothstep(.12,.75,-l)*(.03+.24*rif)*(.45+.55*glare));',
'  float cut=mix(.74,.02,rif),gs=smoothstep(cut,cut+.30,l+bub*.22);over(sky,gs*(.14+.62*rif)*(.30+.70*glare)*mix(1.,.5,night));',
'  over(mix(vec3(1.),sky,.35),smoothstep(cut+.24,cut+.40,l+bub*.5)*rif*(.35+.65*glare)*(.55+.45*sun)*mix(1.,.55,night));',
'  over(vec3(.02,.09,.10),slick*.12*glare);',
// sun through the ripples, dancing on the bottom where it's thin
'  float ca=abs(N(w/vec2(118.,150.)+vec2(t*.021,t*.013)*still).g+N(w/vec2(150.,104.)+vec2(.4-t*.017,t*.019)*still+.3).g-1.);',
'  over(vec3(1.,.97,.78),(1.-smoothstep(.0,.085,ca))*(1.-smoothstep(.12,.55,dep))*smoothstep(2.,16.,edge)*sun*day*(1.-.7*low)*(1.-glare*.75)*.26);',
// foam: only what a boulder makes, stood up white in front and torn into threads behind, with a few bubble lines down the seams
'  float D=seam*(1.-.35*slick),st=smoothstep(.40-D*.34,.62-D*.22,s*1.7+bub*.6)*smoothstep(.10,.42,D),lace=smoothstep(-.16,.24,bub+D*.10+l*.12);',
'  float churn=(N(w/36.+vec2(-t*.9*still,sin(t*1.7)*.03*still)).g-.5)*1.5+(N(w/17.+vec2(-t*1.3*still,t*.21*still)).g-.5)*.8,pile=smoothstep(.40,.80,front+churn*.62*smoothstep(0.,.3,front));',
'  vec3 white=mix(mix(vec3(.93,.97,.98),vec3(1.,.93,.84),low*sun),vec3(.72,.82,1.),night);',
'  over(white,st*lace*(.25+.75*D)*(.62+.38*glare)*mix(1.,.62,night));over(vec3(.80,.90,.92),smoothstep(.10,.6,front)*.18);over(white,pile*(.42+.5*lace)*(.75+.25*glare)*mix(1.,.6,night));',
// sun: a few sparks at midday, a broad golden road when it's low. After dark, the moon's
'  vec2 sunAt=vec2(am>.5?box.x:box.z,box.y);float road=night>.5?exp(-pow((w.x-658.)/150.,2.))*.9:low*(1.-smoothstep(.12,.85,distance(w,sunAt)/(box.z-box.x)));',
'  float tw=N(w/vec2(210.,72.)+vec2(-t*.03,t*.04)*still).g,k=(night>.5?.75:sun)*(.12+.88*glare),gg=l*(.42+.3*fast)+(tw-.5)*1.1+bub*.35;',
'  over(mix(mix(vec3(1.),am>.5?vec3(1.,.95,.78):vec3(1.,.90,.74),low),vec3(.80,.89,1.),night),smoothstep(.52-road*.34,.72-road*.20,gg)*k*(.45+.5*road)*still);',
'  o*=on;}',
// mist rides over everything on the water, boulders too, and thins out at the banks
' if(mist>.02){vec2 m=w+vec2(-t*9.,t*1.5);float x=N(m/vec2(2300.,1500.)).g*.62+N(m/vec2(1050.,640.)+.4+t*.002).g*.38;x=x*.72+N((w+vec2(-t*15.,0.)+(x-.5)*70.)/vec2(700.,400.)+.7).g*.28;',
'  over(mix(mix(vec3(.90,.93,.95),vec3(1.,.90,.78),low*sun),vec3(.70,.78,.92),night),smoothstep(.41,.70,x)*smoothstep(-8.,18.,edge)*mist*.55);}',
' gl_FragColor=o;}'].join('\n');

/* A seamless square of noise. r: broad, g: bubbly, b: which way the little waves lean, a: soft sheets of glare */
function noiseTile(){var r=S.rng(4242),n=TILE,A=new Float32Array(n*n),B=new Float32Array(n*n),H=new Float32Array(n*n),E=new Float32Array(n*n),D=new Uint8Array(n*n*4),x,y,i;
  function add(T,f,k,fy){fy=fy||f;var G=[],i;for(i=0;i<f*fy;i++)G.push(r()); // fy: more rows than columns makes streaks
    for(var y=0;y<n;y++)for(var x=0;x<n;x++){var a=x/n*f,b=y/n*fy,X=a|0,Y=b|0,p=a-X,q=b-Y,X1=(X+1)%f,Y1=(Y+1)%fy;p=p*p*(3-2*p);q=q*q*(3-2*q);
    T[y*n+x]+=k*((G[Y*f+X]*(1-p)+G[Y*f+X1]*p)*(1-q)+(G[Y1*f+X]*(1-p)+G[Y1*f+X1]*p)*q)}}
  function even(T){var s=0,q=0,i;for(i=0;i<n*n;i++)s+=T[i];s/=n*n;for(i=0;i<n*n;i++)q+=(T[i]-s)*(T[i]-s);q=Math.sqrt(q/n/n);for(i=0;i<n*n;i++)T[i]=S.clamp(.5+(T[i]-s)/q*.17,0,1)}
  add(A,3,.7,9);add(A,5,1,21);add(A,9,.7,43);add(A,21,.3,64);even(A);add(B,14,.7);add(B,29,1);add(B,59,.6);even(B);add(H,17,.7,11);add(H,37,1,21);add(H,71,.8,37);even(H);add(E,3,1,7);add(E,7,.6,15);add(E,15,.16,31);even(E); // crests lie across the current, as they do in a riffle
  for(y=0;y<n;y++)for(x=0;x<n;x++){i=y*n+x;var gx=(H[y*n+(x+1)%n]-H[y*n+(x+n-1)%n])*.8+(H[(y+1)%n*n+x]-H[(y+n-1)%n*n+x])*.6;D[i*4]=A[i]*255;D[i*4+1]=B[i]*255;D[i*4+2]=S.clamp(127.5+gx*640,0,255);D[i*4+3]=E[i]*255}
  return D}

/* What the current does everywhere on this river, as two small pictures the shader can look things up in */
function survey(R,solid){var m=GW*GH,A=new Uint8Array(m*4),B=new Uint8Array(m*4),F={u:0,v:0},x,y,i,k,u,v,W=280,H=120,Q=new Float32Array(W*H),Z=new Float32Array(W*H),X=new Float32Array(W*H),Y=new Float32Array(W*H),P=new Float32Array(W*H);
  function inside(u,v){return R.bank?Math.max(R.bank(u,v),R.creek(u)-v):Math.min(v-R.far(u),R.near(u)-v)}
  var rocks=R.rocks.filter(function(o){return !o.snag&&(!o.isle||o.s===13)}).map(function(o){R.flow(o.u-o.r-16,o.v,F);if(R.loop)R.flow(o.u,o.v-o.r-14,F);var s=Math.hypot(F.u,F.v)||1;return{u:o.u,v:o.v,r:o.r*1.1,c:F.u/s,s:F.v/s,push:S.clamp(s/58,.25,1.15)}});
  for(y=0;y<H;y++)for(x=0;x<W;x++){k=y*W+x;R.flow((x+.5)*5,(y+.5)*5,F);X[k]=F.u;Y[k]=F.v;P[k]=Math.hypot(F.u,F.v)}
  // a rapid: waves that stand in one place across the current, breaking here and there along their tops. rapid: [from u, to u]
  var rap=R.lay&&R.lay.rapid,RN=rap&&root.Fish.noise(R.seed%997+3);function rapid(u,v){var t=S.clamp((v-R.far(u))/(R.near(u)-R.far(u)),0,1),w=RN(u*.012+5,v*.02+5)*60,a=RN((u+w)*.052,v*.017+9),b=RN((u-w*.6)*.11+30,v*.036+3),m=RN(u*.017+60,v*.028+2);
    return S.smooth(rap[0]-20,rap[0]+70,u)*(1-S.smooth(rap[1]-150,rap[1],u))*S.smooth(.05,.26,t)*(1-S.smooth(.74,.95,t))*S.clamp(S.smooth(.50,.74,a*.62+b*.38+(m-.5)*.30)*1.1+.16,0,1)}
  // where foam is made: along the edges between fast and slow water, and at the shoulders of boulders
  for(y=0;y<H;y++)for(x=0;x<W;x++){k=y*W+x;u=(x+.5)*5;v=(y+.5)*5;if(inside(u,v)<4)continue;var s=P[k]||1,nx=-Y[k]/s,ny=X[k]/s,sh=Math.abs(R.speed(u+nx*9,v+ny*9)-R.speed(u-nx*9,v-ny*9))/18,q=S.clamp((sh-1)/4,0,.24)*S.smooth(16,46,s)*S.smooth(8,34,inside(u,v));
    rocks.forEach(function(o){var a=u-o.u,b=v-o.v,d=Math.hypot(a,b);if(d>o.r+16)return;var al=(a*o.c+b*o.s)/d;q=Math.max(q,o.push*.8*(1-S.smooth(.4,.8,Math.abs(al-.05)))*(1-S.smooth(o.r+2,o.r+9,d)))});if(R.lay&&R.lay.riffle)q=Math.max(q,R.lay.riffle*S.clamp((Math.sin(u*.083+v*.21)+Math.sin(v*.13-u*.047+2)+Math.sin(u*.19+v*.071+4)-1.15)*.8,0,1)*S.smooth(26,60,s)*S.smooth(6,40,inside(u,v))*(1-S.smooth(.62,.86,R.depth(u,v)))); // standing waves over the cobble
    if(R.lay&&R.lay.falls)R.lay.falls.forEach(function(p){if(v>p[1]&&v<p[2])q=Math.max(q,.95*Math.exp(-Math.pow((u-p[0]-p[3]*(v-p[1])-6*Math.sin(v*.055+p[0])-2*Math.sin(v*.29))/15,2))*S.smooth(4,14,inside(u,v)))}); // where it pours over a ledge
    if(rap)q=Math.max(q,.95*rapid(u,v));
    Q[k]=q;Z[k]=q}
  // then it drifts away downstream, thinning as it goes
  for(var it=0;it<34;it++){var O=new Float32Array(W*H);for(y=1;y<H-1;y++)for(x=1;x<W-1;x++){k=y*W+x;s=P[k];if(s<2)continue;var gx=S.clamp(x-X[k]/s*1.4,0,W-1.01),gy=S.clamp(y-Y[k]/s*1.4,0,H-1.01),X0=gx|0,Y0=gy|0,p=gx-X0,w=gy-Y0,j=Y0*W+X0;
      O[k]=Math.max(Q[k],.962*((Z[j]*(1-p)+Z[j+1]*p)*(1-w)+(Z[j+W]*(1-p)+Z[j+W+1]*p)*w))}Z=O}
  for(y=0;y<GH;y++)for(x=0;x<GW;x++){i=(y*GW+x)*4;u=(x+.5)*U/GW;v=(y+.5)*V/GH;var e=inside(u,v);R.flow(u,v,F);var fu=F.u,fv=F.v,front=0,slick=0,seam=0;
    if(e>-8){gx=S.clamp(u/5-.5,0,W-1.01);gy=S.clamp(v/5-.5,0,H-1.01);X0=gx|0;Y0=gy|0;p=gx-X0;w=gy-Y0;j=Y0*W+X0;seam=(Z[j]*(1-p)+Z[j+1]*p)*(1-w)+(Z[j+W]*(1-p)+Z[j+W+1]*p)*w;
      for(k=0;k<rocks.length;k++){var o=rocks[k],a=u-o.u,b=v-o.v;if(Math.abs(a)>o.r*8+20||Math.abs(b)>o.r*8+20)continue;var al=a*o.c+b*o.s,ac=b*o.c-a*o.s,d=Math.hypot(a,b)||1,r=o.r;
        if(d<r*2.4+12){var face=S.smooth(-.25,.75,-al/d),reach=(3.5+r*.22)*(.5+.6*o.push);front=Math.max(front,o.push*face*(1-S.smooth(r*.9,r+reach*1.25,d)))}
        if(al>0){var wd=r*(.95-.07*al/r);if(wd>0)slick=Math.max(slick,Math.exp(-Math.pow(ac/wd,2)*1.4)*(1-S.smooth(r*2.6,r*6,al))*S.smooth(r*.3,r*.9,al));
          // two slow eddies turning in the pocket
          for(var sd=-1;sd<2;sd+=2){var ea=al-r*1.75,eb=ac-sd*r*.55,ed=Math.hypot(ea,eb),er=r*.62;if(ed<er*2.2){var vt=sd*14*o.push*(ed/er)*Math.exp(1-ed/er),ta=eb/(ed||1)*vt,tb=-ea/(ed||1)*vt; // fast side runs downstream, inside runs back up
            fu+=ta*o.c-tb*o.s;fv+=ta*o.s+tb*o.c;seam=Math.max(seam,.34*o.push*S.smooth(er*1.9,er*.6,ed)*S.smooth(0,er*.5,ed))}}}}
      if(R.lay&&R.lay.falls)R.lay.falls.forEach(function(p){if(v>p[1]&&v<p[2])front=Math.max(front,.85*Math.exp(-Math.pow((u-p[0]-p[3]*(v-p[1])-6*Math.sin(v*.055+p[0])-2*Math.sin(v*.29))/(10+4*Math.sin(v*.17+1)),2))*S.smooth(4,14,e)*S.smooth(20,60,P[j]))});if(rap)front=Math.max(front,1.05*rapid(u,v)-.12)}
    A[i]=S.clamp((fu+95)/220*255,0,255);A[i+1]=S.clamp((fv+90)/180*255,0,255);A[i+2]=S.clamp((e+8)/68*255,0,255);A[i+3]=R.depth(u,v)*255;
    B[i]=Math.min(1,front)*255;B[i+1]=Math.min(1,slick)*255;B[i+2]=Math.min(1,seam)*255}
  // logs, boulders and branches stay dry
  if(solid){var c=document.createElement('canvas');c.width=GW;c.height=GH;var g=c.getContext('2d');g.drawImage(solid,0,0,GW,GH);var D=g.getImageData(0,0,GW,GH).data;for(i=3;i<D.length;i+=4)B[i]=D[i];c.width=0}
  if(R.loop)R.rocks.forEach(function(o){for(y=0;y<GH;y++)for(x=0;x<GW;x++)if(Math.hypot((x+.5)*U/GW-o.u,(y+.5)*V/GH-o.v)<o.r*1.08)B[(y*GW+x)*4+3]=255});
  return{A:A,B:B}}

function make(){
  var cv=null,gl=null,un={},tex={},data=null,noise=null,bankC=null,dead=false,river=null,lake=-200,tell=null;
  function shader(k,src){var s=gl.createShader(k);gl.shaderSource(s,src);gl.compileShader(s);return s}
  function build(){var p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,VERT));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))return false;gl.useProgram(p);
    var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);var a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    ['t','sun','low','am','cloud','night','mist','glare','still','lake','tip','box'].forEach(function(n){un[n]=gl.getUniformLocation(p,n)});
    ['flowT','featT','noiseT','bankT'].forEach(function(n,i){tex[n]=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[n]);gl.uniform1i(gl.getUniformLocation(p,n),i);var rep=n==='noiseT'?gl.REPEAT:gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,rep);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,rep);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)});
    noise=noise||noiseTile();put(2,TILE,TILE,noise);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);upload();return true}
  function put(i,w,h,d){gl.activeTexture(gl.TEXTURE0+i);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,d)}
  function upload(){if(!gl||gl.isContextLost())return;if(data){put(0,GW,GH,data.A);put(1,GW,GH,data.B)}if(bankC){gl.activeTexture(gl.TEXTURE3);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bankC)}}
  try{cv=document.createElement('canvas');gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,failIfMajorPerformanceCaveat:true});if(gl&&!build())gl=null}catch(e){gl=null}
  if(gl){cv.addEventListener('webglcontextlost',function(e){e.preventDefault();dead=true;if(tell)tell()});cv.addEventListener('webglcontextrestored',function(){dead=!build()})}
  return{
    onlost:function(f){tell=f},
    ok:function(){return!!gl&&!dead&&!!data},
    /* Call whenever the scenery is repainted. solid: what stands above the water (scene.js). pic: the painted river, and where river (0,0) sits in it and its scale, in pixels */
    reset:function(R,solid,shoreU,pic,x0,y0,k,tall){if(!gl)return;if(river!==R){river=R;data=survey(R,solid)}
      lake=shoreU||-200; // upstream of here the far side is open lake, with no bank to reflect
      if(!bankC){bankC=document.createElement('canvas');bankC.width=350;bankC.height=150}var c=bankC.getContext('2d'),s=.25/k;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,350,150);if(tall)c.setTransform(0,s,s,0,-y0*s,-x0*s);else c.setTransform(s,0,0,s,-x0*s,-y0*s);c.drawImage(pic,0,0);
      // fade where the painting stops, so reflections don't end in a line
      var a=-(tall?y0:x0)*s,b=-(tall?x0:y0)*s,w=(tall?pic.height:pic.width)*s,h=(tall?pic.width:pic.height)*s;c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='destination-out';
      [[a,0,1,0],[a+w,0,-1,0],[0,b,0,1],[0,b+h,0,-1]].forEach(function(e){var q=c.createLinearGradient(e[0],e[1],e[0]+e[2]*9,e[1]+e[3]*9);q.addColorStop(0,'#000');q.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=q;c.fillRect(0,0,350,150)});c.globalCompositeOperation='source-over';if(!dead)upload()},
    /* o: t seconds, box [u0,v0,u1,v1], w and h in pixels, and the light */
    paint:function(o){var w=Math.max(1,Math.round(o.w)),h=Math.max(1,Math.round(o.h));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
      gl.viewport(0,0,w,h);['t','sun','low','am','cloud','night','mist','glare','still','tip'].forEach(function(n){gl.uniform1f(un[n],+o[n]||0)});gl.uniform1f(un.lake,lake);gl.uniform4f(un.box,o.box[0],o.box[1],o.box[2],o.box[3]);gl.drawArrays(gl.TRIANGLES,0,3);return cv}}}

/* The streambed: a seamless square of cobble, every stone its own size, tone and tint. It's laid over the painted river as light and shade,
   so mid gray changes nothing */
function cobble(){var n=512,c=document.createElement('canvas'),r=S.rng(77),i,k,x,y,tint=[[1,1,.95],[1.07,.99,.86],[.95,1,1.03],[1.14,.98,.82],[.98,1.02,.92]];c.width=c.height=n;var g=c.getContext('2d'),I=g.createImageData(n,n),D=I.data;
  for(i=0;i<n*n;i++){var z=84+r()*34;D[i*4]=z*1.03;D[i*4+1]=z;D[i*4+2]=z*.9;D[i*4+3]=255}g.putImageData(I,0,0);
  // the big ones settle first and the rest fill in around them
  function gap(a,b){a=Math.abs(a-b);return a>n/2?n-a:a}
  var P=[];for(i=0;i<9000;i++){var R0=i<26?15+r()*7:i<330?8.5+r()*4.5:i<2600?5+r()*3:2.6+r()*1.8,X0=r()*n,Y0=r()*n;for(k=0;k<P.length;k++)if(Math.hypot(gap(P[k].x,X0),gap(P[k].y,Y0))<(P[k].r+R0)*.84)break;if(k===P.length)P.push({x:X0,y:Y0,r:R0})}
  P.forEach(function(p){var o=[],m=6+(r()*3|0),a0=r()*6.3,sq=.72+r()*.26,sp=r()*3.1,t=(94+r()*52+(r()<.05?38:0)),q=tint[Math.floor(r()*5)];for(i=0;i<m;i++){var a=a0+i/m*6.283,R=p.r*(.9+r()*.2),X=Math.cos(a)*R,Y=Math.sin(a)*R*sq;o.push([X*Math.cos(sp)-Y*Math.sin(sp),X*Math.sin(sp)+Y*Math.cos(sp)])}
    function col(f,al){return 'rgba('+[0,1,2].map(function(k){return Math.min(255,t*q[k]*f)|0})+','+al+')'}
    function path(cx,cy){g.beginPath();for(var i=0;i<=m;i++){var A=o[i%m],B=o[(i+1)%m],ex=cx+(A[0]+B[0])/2,ey=cy+(A[1]+B[1])/2;i?g.quadraticCurveTo(cx+A[0],cy+A[1],ex,ey):g.moveTo(ex,ey)}}
    for(var u=-1;u<2;u++)for(var v=-1;v<2;v++){x=p.x+u*n;y=p.y+v*n;if(x<-26||y<-26||x>n+26||y>n+26)continue;
      g.fillStyle='rgba(34,32,26,.42)';path(x+p.r*.10+.8,y+p.r*.13+1);g.fill();
      var h=g.createRadialGradient(x-p.r*.35,y-p.r*.4,0,x,y,p.r*1.05);h.addColorStop(0,col(1.09,1));h.addColorStop(.7,col(1,1));h.addColorStop(1,col(.80,1));g.fillStyle=h;path(x,y);g.fill()}});
  return c}
root.Water={make:make,survey:survey,cobble:cobble};
})(this);
