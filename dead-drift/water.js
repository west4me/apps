/* Dead Drift: the surface of the water. Seams, riffles, whitewater and slicks around boulders, sun on the water, bank reflections and mist.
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
'uniform float t,sun,low,am,cloud,night,mist,glare,still,lake;uniform vec4 box;',
'const vec2 WORLD=vec2('+U+'.,'+V+'.);',
'vec4 o;void over(vec3 c,float a){a=clamp(a,0.,1.);o=vec4(c*a,a)+o*(1.-a);}',
'vec4 N(vec2 p){return texture2D(noiseT,p);}',
// one snapshot of the surface, carried downstream: x foam strands, y bubbles, zw slope of the ripples
'vec4 snap(vec2 p,vec2 F){vec2 h=F*.05;',
' float s=(N((p-h)/vec2(190.,120.)).r+N(p/vec2(190.,120.)).r+N((p+h)/vec2(190.,120.)).r)/3.;',
' vec2 k=F*.05,r=(N((p-k)/83.).ba+N(p/83.).ba+N((p+k)/83.).ba-1.5)*.62+(N((p-k*.4)/37.+.37).ba+N((p+k*.4)/37.+.37).ba-1.)*.38;',
' return vec4(s,N(p/58.+.61).g,r);}',
'void main(){o=vec4(0.);vec2 q=w/WORLD;vec4 A=texture2D(flowT,q),B=texture2D(featT,q);',
' vec2 F=vec2(A.r*220.-95.,A.g*180.-90.);float edge=A.b*68.-8.,dep=A.a,sp=length(F),front=B.r,slick=B.g,seam=B.b;',
' float wet=smoothstep(-1.,2.5,edge),on=wet*(1.-smoothstep(.25,.7,B.a));',
' if(wet>.0){',
// two snapshots trade places, so the pattern travels without ever stretching out
'  float j=t/1.1+N(w/1400.).g*.3,a=fract(j),b=fract(j+.5),ma=1.-abs(2.*a-1.);vec2 ka=floor(j)*vec2(.37,.71)*150.,kb=floor(j+.5)*vec2(.53,.29)*150.+61.;',
'  vec4 m=mix(snap(w-F*(b-.5)*1.1+kb,F),snap(w-F*(a-.5)*1.1+ka,F),ma);float con=1./sqrt(ma*ma+(1.-ma)*(1.-ma));',
'  float s=(m.x-.5)*con,bub=(m.y-.5)*con;vec2 n=m.zw*con;',
'  float fast=smoothstep(20.,78.,sp),shal=1.-smoothstep(.25,.75,dep),amp=(.10+.8*fast+.3*shal*smoothstep(22.,45.,sp))*(1.-.85*slick);n*=amp;',
// bank and trees, upside down in the quiet water along the edge
'  vec2 e=vec2(8.,0.)/WORLD.x;float gx=texture2D(flowT,q+vec2(e.x,0.)).b-texture2D(flowT,q-vec2(e.x,0.)).b,gy=texture2D(flowT,q+vec2(0.,8./WORLD.y)).b-texture2D(flowT,q-vec2(0.,8./WORLD.y)).b;',
'  float gl=length(vec2(gx,gy));if(gl>.03&&edge<58.){vec2 d=vec2(gx,gy)/gl;vec2 at=w-d*(edge*1.5+34.)+n*vec2(9.,15.);vec4 R=texture2D(bankT,at/WORLD);if(R.a>.01)over(R.rgb*mix(.42,.6,low),R.a*smoothstep(lake,lake+80.,w.x+step(300.,w.y)*2000.)*(1.-smoothstep(6.,56.,edge))*(.62+.2*low)*(.4+.6*glare)*(1.-.6*fast));}',
// ripples: a sky-colored side and a dark side
'  vec3 sky=mix(mix(vec3(.80,.90,.95),am>.5?vec3(1.,.83,.62):vec3(1.,.72,.55),low*sun*.85),vec3(.62,.75,1.),night);',
'  float l=dot(n,vec2(-.62,-.78));over(vec3(.01,.07,.10),smoothstep(.02,.6,-l)*.34);over(sky,smoothstep(.03,.62,l)*(.24+.30*glare)*mix(1.,.6,night));',
'  over(vec3(.02,.09,.11),slick*.16);',
// foam: gathers in the seams, trails off boulders, and stands up white in front of them
'  float D=seam*(1.-.45*slick),st=smoothstep(.30-D*.30,.60-D*.24,s*1.9+bub*.42)*smoothstep(.03,.22,D);float lace=smoothstep(-.24,.26,bub+D*.12);',
'  float churn=(N(w/36.+vec2(-t*.9*still,sin(t*1.7)*.03*still)).g-.5)*1.5+(N(w/17.+vec2(-t*1.3*still,t*.21*still)).g-.5)*.8,pile=smoothstep(.36,.78,front+churn*.62*smoothstep(0.,.3,front));',
'  vec3 white=mix(mix(vec3(.93,.97,.98),vec3(1.,.93,.84),low*sun),vec3(.72,.82,1.),night);',
'  over(white,st*(.16+.84*lace)*(.44+.5*D)*mix(1.,.62,night));over(vec3(.80,.90,.92),smoothstep(.06,.5,front)*.26);over(white,pile*(.5+.42*lace)*mix(1.,.6,night));',
// sun: scattered sparks at midday, a broad golden road when it's low. After dark, the moon's
'  vec2 sunAt=vec2(am>.5?box.x:box.z,box.y);float road=night>.5?exp(-pow((w.x-658.)/150.,2.))*.9:low*(1.-smoothstep(.12,.85,distance(w,sunAt)/(box.z-box.x)));',
'  vec2 g=n*1.1+(N(w/vec2(130.,50.)+vec2(t*.03,-t*.02)*still).ba-.5)*.7;float tw=N(w/vec2(210.,72.)+vec2(-t*.03,t*.04)*still).g,k=(night>.5?.75:sun)*(.35+.65*glare);',
'  float gg=dot(g,vec2(am>.5?-.8:.8,-.6))+(tw-.5)*1.1;over(mix(mix(vec3(1.),am>.5?vec3(1.,.95,.78):vec3(1.,.90,.74),low),vec3(.80,.89,1.),night),smoothstep(.60-road*.34,.80-road*.20,gg)*k*(.55+.45*road)*still);',
'  o*=on;}',
// mist rides over everything on the water, boulders too, and thins out at the banks
' if(mist>.02){vec2 m=w+vec2(-t*9.,t*1.5);float x=N(m/vec2(2300.,1500.)).g*.62+N(m/vec2(1050.,640.)+.4+t*.002).g*.38;x=x*.72+N((w+vec2(-t*15.,0.)+(x-.5)*70.)/vec2(700.,400.)+.7).g*.28;',
'  over(mix(mix(vec3(.90,.93,.95),vec3(1.,.90,.78),low*sun),vec3(.70,.78,.92),night),smoothstep(.41,.70,x)*smoothstep(-8.,18.,edge)*mist*.55);}',
' gl_FragColor=o;}'].join('\n');

/* A seamless square of noise. r: broad, g: bubbly, b and a: which way the ripples lean */
function noiseTile(){var r=S.rng(4242),n=TILE,A=new Float32Array(n*n),B=new Float32Array(n*n),H=new Float32Array(n*n),D=new Uint8Array(n*n*4),x,y,i;
  function add(T,f,k,fy){fy=fy||f;var G=[],i;for(i=0;i<f*fy;i++)G.push(r()); // fy: more rows than columns makes streaks
    for(var y=0;y<n;y++)for(var x=0;x<n;x++){var a=x/n*f,b=y/n*fy,X=a|0,Y=b|0,p=a-X,q=b-Y,X1=(X+1)%f,Y1=(Y+1)%fy;p=p*p*(3-2*p);q=q*q*(3-2*q);
    T[y*n+x]+=k*((G[Y*f+X]*(1-p)+G[Y*f+X1]*p)*(1-q)+(G[Y1*f+X]*(1-p)+G[Y1*f+X1]*p)*q)}}
  function even(T){var s=0,q=0,i;for(i=0;i<n*n;i++)s+=T[i];s/=n*n;for(i=0;i<n*n;i++)q+=(T[i]-s)*(T[i]-s);q=Math.sqrt(q/n/n);for(i=0;i<n*n;i++)T[i]=S.clamp(.5+(T[i]-s)/q*.17,0,1)}
  add(A,3,.7,9);add(A,5,1,21);add(A,9,.7,43);add(A,21,.3,64);even(A);add(B,14,.7);add(B,29,1);add(B,59,.6);even(B);add(H,11,1);add(H,23,.6);add(H,47,.3);even(H);
  for(y=0;y<n;y++)for(x=0;x<n;x++){i=y*n+x;var gx=H[y*n+(x+1)%n]-H[y*n+(x+n-1)%n],gy=H[(y+1)%n*n+x]-H[(y+n-1)%n*n+x];D[i*4]=A[i]*255;D[i*4+1]=B[i]*255;D[i*4+2]=S.clamp(127.5+gx*760,0,255);D[i*4+3]=S.clamp(127.5+gy*1000,0,255)}
  return D}

/* What the current does everywhere on this river, as two small pictures the shader can look things up in */
function survey(R,solid){var m=GW*GH,A=new Uint8Array(m*4),B=new Uint8Array(m*4),F={u:0,v:0},x,y,i,k,u,v,W=280,H=120,Q=new Float32Array(W*H),Z=new Float32Array(W*H),X=new Float32Array(W*H),Y=new Float32Array(W*H),P=new Float32Array(W*H);
  function inside(u,v){return R.bank?Math.max(R.bank(u,v),R.creek(u)-v):Math.min(v-R.far(u),R.near(u)-v)}
  var rocks=R.rocks.map(function(o){R.flow(o.u-o.r-16,o.v,F);if(R.loop)R.flow(o.u,o.v-o.r-14,F);var s=Math.hypot(F.u,F.v)||1;return{u:o.u,v:o.v,r:o.r*1.1,c:F.u/s,s:F.v/s,push:S.clamp(s/58,.25,1.15)}});
  for(y=0;y<H;y++)for(x=0;x<W;x++){k=y*W+x;R.flow((x+.5)*5,(y+.5)*5,F);X[k]=F.u;Y[k]=F.v;P[k]=Math.hypot(F.u,F.v)}
  // where foam is made: along the edges between fast and slow water, and at the shoulders of boulders
  for(y=0;y<H;y++)for(x=0;x<W;x++){k=y*W+x;u=(x+.5)*5;v=(y+.5)*5;if(inside(u,v)<4)continue;var s=P[k]||1,nx=-Y[k]/s,ny=X[k]/s,sh=Math.abs(R.speed(u+nx*9,v+ny*9)-R.speed(u-nx*9,v-ny*9))/18,q=(S.clamp((sh-.6)/3.2,0,.36)*S.smooth(12,42,s)+.22*S.smooth(56,108,s))*S.smooth(8,34,inside(u,v));
    rocks.forEach(function(o){var a=u-o.u,b=v-o.v,d=Math.hypot(a,b);if(d>o.r+16)return;var al=(a*o.c+b*o.s)/d;q=Math.max(q,o.push*.8*(1-S.smooth(.4,.8,Math.abs(al-.05)))*(1-S.smooth(o.r+2,o.r+9,d)))});Q[k]=q;Z[k]=q}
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
            fu+=ta*o.c-tb*o.s;fv+=ta*o.s+tb*o.c;seam=Math.max(seam,.34*o.push*S.smooth(er*1.9,er*.6,ed)*S.smooth(0,er*.5,ed))}}}}}
    A[i]=S.clamp((fu+95)/220*255,0,255);A[i+1]=S.clamp((fv+90)/180*255,0,255);A[i+2]=S.clamp((e+8)/68*255,0,255);A[i+3]=R.depth(u,v)*255;
    B[i]=Math.min(1,front)*255;B[i+1]=Math.min(1,slick)*255;B[i+2]=Math.min(1,seam)*255}
  // logs, boulders and branches stay dry
  if(solid){var c=document.createElement('canvas');c.width=GW;c.height=GH;var g=c.getContext('2d');g.drawImage(solid,0,0,GW,GH);var D=g.getImageData(0,0,GW,GH).data;for(i=3;i<D.length;i+=4)B[i]=D[i];c.width=0}
  if(R.loop)R.rocks.forEach(function(o){for(y=0;y<GH;y++)for(x=0;x<GW;x++)if(Math.hypot((x+.5)*U/GW-o.u,(y+.5)*V/GH-o.v)<o.r*1.08)B[(y*GW+x)*4+3]=255});
  return{A:A,B:B}}

function make(){
  var cv=null,gl=null,un={},tex={},data=null,noise=null,bankC=null,dead=false,river=null,lake=-200;
  function shader(k,src){var s=gl.createShader(k);gl.shaderSource(s,src);gl.compileShader(s);return s}
  function build(){var p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,VERT));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))return false;gl.useProgram(p);
    var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);var a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    ['t','sun','low','am','cloud','night','mist','glare','still','lake','box'].forEach(function(n){un[n]=gl.getUniformLocation(p,n)});
    ['flowT','featT','noiseT','bankT'].forEach(function(n,i){tex[n]=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[n]);gl.uniform1i(gl.getUniformLocation(p,n),i);var rep=n==='noiseT'?gl.REPEAT:gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,rep);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,rep);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)});
    noise=noise||noiseTile();put(2,TILE,TILE,noise);upload();return true}
  function put(i,w,h,d){gl.activeTexture(gl.TEXTURE0+i);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,d)}
  function upload(){if(!gl||gl.isContextLost())return;if(data){put(0,GW,GH,data.A);put(1,GW,GH,data.B)}if(bankC){gl.activeTexture(gl.TEXTURE3);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bankC)}}
  try{cv=document.createElement('canvas');gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,failIfMajorPerformanceCaveat:true});if(gl&&!build())gl=null}catch(e){gl=null}
  if(gl){cv.addEventListener('webglcontextlost',function(e){e.preventDefault();dead=true});cv.addEventListener('webglcontextrestored',function(){dead=!build()})}
  return{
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
      gl.viewport(0,0,w,h);['t','sun','low','am','cloud','night','mist','glare','still'].forEach(function(n){gl.uniform1f(un[n],+o[n]||0)});gl.uniform1f(un.lake,lake);gl.uniform4f(un.box,o.box[0],o.box[1],o.box[2],o.box[3]);gl.drawArrays(gl.TRIANGLES,0,3);return cv}}}
root.Water={make:make,survey:survey};
})(this);
