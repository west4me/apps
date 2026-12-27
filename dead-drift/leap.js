/* Dead Drift: a trout in the air. A solid body wrapped in its own skin, with fins that stand off it, lit by the sky and by light coming back up off
   the river. It's worked out pixel by pixel in plain JavaScript, which is quick enough for one small fish and needs nothing from the phone's graphics.
   The rest of the river is seen from overhead, but a jump is seen from a little downstream-bank side, so you get the flank and not just the back.
   A trout hardly bends up and down, only side to side, so every curve here is a sideways one; it looks like an arch when the fish is lying over.
   Lengths are shares of the fish unless they say px. x: toward its nose, y: toward its back, z: out its side. t runs 0 at the nose to 1 at the tail. */
(function(root){
'use strict';
var S=root.Sim,P=root.Fish,clamp=S.clamp,lerp=S.lerp,smooth=S.smooth,PI=Math.PI;
var LIFT=.78,FLAT=.626,MID=.4;          // how far height moves things up the screen, how much depth squashes, and the point it turns about
var NR=40,NS=22,SP=61;

/* ---------- How it jumps ----------
   Three ways, all of them with a run-up under the water (game.js), a launch, a middle, and a way back in.
     arc   up nose first, over on its side at the top, and back in nose first
     walk  stands on its tail and shakes its head, trying to throw the hook, then topples on its side
     cart  goes over the top and comes down flat on its back or side, tail in the air */
var KIND={arc:{high:1.18,go:1.55,time:1},walk:{high:.92,go:.62,time:1.16},cart:{high:1.12,go:1.05,time:1.06}};
var WILD={rainbow:[.4,.35,.25],steelhead:[.35,.3,.35],coastal:[.45,.3,.25],mccloud:[.4,.35,.25],brown:[.55,.35,.1],golden:[.6,.2,.2]};
function choose(f,r){var w=WILD[f.sp]||[.6,.25,.15],x=r();return x<w[0]?'arc':x<w[0]+w[1]?'walk':'cart'}
// p: 0 as the nose breaks the surface, 1 back at the same height. It runs a little past 1 while the fish sinks out of sight.
function height(kind,p){return KIND[kind].high*4*p*(1-p)-.30}
// m: which way is toward us. s: seconds in the air. Everything it does with its body at one moment.
function pose(kind,p,s,m,calm){var q={pitch:0,roll:0,twist:0,bend:0,amp:0,ph:s*30,fan:.75},up=1-smooth(.12,.42,p),top=Math.exp(-Math.pow((p-.5)/.2,2)),k=calm?0:1;
  if(kind==='arc'){q.pitch=lerp(1.08,-1.12,smooth(.10,.92,p)*.55+p*.45);q.roll=-m*lerp(.05,.80,smooth(.10,.5,p))+m*.45*smooth(.62,1,p);q.bend=m*(1.55*Math.sin(clamp((p-.10)/.8,0,1)*PI)+k*.42*top*Math.sin(s*17));q.twist=k*.35*Math.sin(p*PI*2)}
  else if(kind==='walk'){var shake=smooth(.10,.26,p)*(1-smooth(.70,.86,p));q.pitch=lerp(1.12,1.38,smooth(0,.3,p))-1.55*smooth(.56,1,p);q.roll=m*.45-m*1.40*smooth(.55,.95,p)+k*shake*.75*Math.sin(s*15+.5);q.bend=k*shake*1.9*Math.sin(s*15)+m*.45*smooth(.62,.9,p);q.twist=k*shake*.55*Math.cos(s*15);q.ph=s*34}
  else{q.pitch=1.06-3.05*smooth(.16,1.02,p);q.roll=-m*(.05+.80*smooth(.1,.5,p));q.bend=m*1.95*Math.sin(clamp((p-.08)/.86,0,1)*PI)-k*m*.4*Math.sin(s*14)*top;q.twist=k*.5*Math.sin(p*PI)}
  q.amp=(calm?.12:.42)*up+.10*(1-up)+.2*smooth(.86,1,p)*k;return q}

function make(o){ // o.calm
  var cv=null,g=null,im=null,Z=null,D32=null,W=0,H=0,tex=null,TW=0,TH=0,shp=null,own=null,
    X=new Float32Array(SP),Y=new Float32Array(SP),A=new Float32Array(SP),cur=null,out=[0,0,0,0];
  // how thick the fish is side to side, as a share of how deep
  function wide(t){return t<.2?lerp(.74,.62,smooth(0,.2,t)):t<.6?.62-.04*smooth(.3,.6,t):lerp(.58,.22,smooth(.6,.89,t))}

  /* ---- Getting ready: its skin, shrunk to about the size it'll be drawn so it doesn't shimmer ---- */
  function skin(z,px){var w=clamp(Math.round(px*1.15),150,640),h=Math.round(w*.8),c;if(tex&&own===z&&Math.abs(TW-w)<w*.2)return;
    var a=z.pelt&&z.pelt.img||z.art&&z.art.skin&&z.art.img||(z.hide||(z.hide=P.paint(360,z.f.sp,z.f.seed,z.f.morph||'',z.f.len,true)));
    c=document.createElement('canvas');c.width=w;c.height=h;var x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(a,0,0,w,h);tex=x.getImageData(0,0,w,h).data;TW=w;TH=h;c.width=c.height=0;if(own!==z)shp=P.shape(z.f.seed,z.f.len);own=z}

  /* ---- Where every part of it is ---- */
  function bend(q){var i,n=SP-1,k0=Math.round(MID*n),ds=1/n;for(i=0;i<=n;i++){var t=i/n;A[i]=q.bend*(t-MID)*(t<MID?.75:1.25)+q.amp*(.10+1.0*Math.pow(t,1.5))*Math.sin(t*5.2-q.ph)}
    X[k0]=Y[k0]=0;for(i=k0+1;i<=n;i++){X[i]=X[i-1]-Math.cos(A[i-1])*ds;Y[i]=Y[i-1]-Math.sin(A[i-1])*ds}for(i=k0-1;i>=0;i--){X[i]=X[i+1]+Math.cos(A[i])*ds;Y[i]=Y[i+1]+Math.sin(A[i])*ds}}
  // a point on the fish -> out: px across, px down, nearness, height over the water (in fish lengths)
  function at(t,y,side){var c=cur,q=c.q,n=SP-1,u=t*n,i=clamp(u|0,0,n-1),f=u-i,a=lerp(A[i],A[i+1],f),x=lerp(X[i],X[i+1],f)-Math.sin(a)*side,z=lerp(Y[i],Y[i+1],f)+Math.cos(a)*side,r=q.roll+q.twist*(t-MID),cr=Math.cos(r),sr=Math.sin(r),y1=y*cr-z*sr,z1=y*sr+z*cr,
      fw=x*c.cp-y1*c.sp,e=x*c.sp+y1*c.cp,gx=fw*c.ch-z1*c.sh,gy=fw*c.sh+z1*c.ch;out[0]=gx*c.k;out[1]=(gy*FLAT-e*LIFT)*c.k;out[2]=(gy*LIFT+e*FLAT)*c.k;out[3]=e+c.e;return out}

  /* z: the fight (f, air, airD, roll, hd, kind of leap), sa: heading on the screen, L: fish length in screen px */
  function set(z,sa,L){var p=z.air/z.airD,q=pose(z.leap,p,z.air,Math.cos(sa)<0?-1:1,o.calm),e=height(z.leap,p);cur={z:z,p:p,q:q,e:e,L:L,k:L*(1+.2*Math.max(0,e)),ch:Math.cos(sa),sh:Math.sin(sa),cp:Math.cos(q.pitch),sp:Math.sin(q.pitch)};bend(q);return cur}

  /* ---- Triangles ---- */
  var VX=new Float32Array(2400),VY=new Float32Array(2400),VZ=new Float32Array(2400),VE=new Float32Array(2400),VU=new Float32Array(2400),VV=new Float32Array(2400),NX=new Float32Array(2400),NY=new Float32Array(2400),NZ=new Float32Array(2400),nv=0;
  function vert(t,y,side,u,v,ox,oy,q){at(t,y,side);VX[nv]=out[0]*q+ox;VY[nv]=out[1]*q+oy;VZ[nv]=out[2]*q;VE[nv]=out[3];VU[nv]=u*TW-.5;VV[nv]=v*TH-.5;nv++}
  function normals(s,n,m,wrap){for(var i=0;i<n;i++)for(var j=0;j<m;j++){var a=s+Math.max(0,i-1)*m+j,b=s+Math.min(n-1,i+1)*m+j,c=s+i*m+(wrap?(j+m-1)%m:Math.max(0,j-1)),d=s+i*m+(wrap?(j+1)%m:Math.min(m-1,j+1)),
      ax=VX[b]-VX[a],ay=VY[b]-VY[a],az=VZ[b]-VZ[a],bx=VX[d]-VX[c],by=VY[d]-VY[c],bz=VZ[d]-VZ[c],x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,l=Math.hypot(x,y,z)||1,o0=s+i*m+j;NX[o0]=x/l;NY[o0]=y/l;NZ[o0]=z/l}}
  /* Light, in screen terms: x right, y down, z toward us. Up is (0,-LIFT,FLAT). The sun's high and to the left; the river throws some back from below. */
  var SUN=(function(){var a=[-.52,-.30,.80],m=Math.hypot(a[0],a[1],a[2]);return a.map(function(v){return v/m})})(),HALF=(function(){var a=[SUN[0],SUN[1],SUN[2]+1],m=Math.hypot(a[0],a[1],a[2]);return a.map(function(v){return v/m})})();
  var lit={sun:1,night:false,water:[60,110,120]};
  function tri(a,b,c,fin){var x0=VX[a],y0=VY[a],x1=VX[b],y1=VY[b],x2=VX[c],y2=VY[c],ar=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(Math.abs(ar)<1e-4)return;
    var ia=1/ar,l=Math.max(0,Math.ceil(Math.min(x0,x1,x2)-.5)),r=Math.min(W-1,Math.floor(Math.max(x0,x1,x2)-.5)),t=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),d=Math.min(H-1,Math.floor(Math.max(y0,y1,y2)-.5)),px,py,D=im.data,sl=lit.sun,nt=lit.night,wt=lit.water;
    for(py=t;py<=d;py++)for(px=l;px<=r;px++){var X0=px+.5,Y0=py+.5,w1=((X0-x0)*(y2-y0)-(x2-x0)*(Y0-y0))*ia,w2=((x1-x0)*(Y0-y0)-(X0-x0)*(y1-y0))*ia,w0=1-w1-w2;if(w0<-1e-4||w1<-1e-4||w2<-1e-4)continue;
      var o0=py*W+px,z=w0*VZ[a]+w1*VZ[b]+w2*VZ[c];if(z<=Z[o0])continue;
      // its skin at this spot, blended from the four nearest dots
      var u=w0*VU[a]+w1*VU[b]+w2*VU[c],v=w0*VV[a]+w1*VV[b]+w2*VV[c],ui=u|0,vi=v|0;if(ui<0)ui=0;else if(ui>TW-2)ui=TW-2;if(vi<0)vi=0;else if(vi>TH-2)vi=TH-2;var fu=u-ui,fv=v-vi,i0=(vi*TW+ui)*4,i1=i0+TW*4,
        f0=(1-fu)*(1-fv)*tex[i0+3],f1=fu*(1-fv)*tex[i0+7],f2=(1-fu)*fv*tex[i1+3],f3=fu*fv*tex[i1+7],al=f0+f1+f2+f3;if(al<(fin?18:1))continue;
      var cr=(f0*tex[i0]+f1*tex[i0+4]+f2*tex[i1]+f3*tex[i1+4])/al,cg=(f0*tex[i0+1]+f1*tex[i0+5]+f2*tex[i1+1]+f3*tex[i1+5])/al,cb=(f0*tex[i0+2]+f1*tex[i0+6]+f2*tex[i1+2]+f3*tex[i1+6])/al;al=fin?al/255:1;
      var nx=w0*NX[a]+w1*NX[b]+w2*NX[c],ny=w0*NY[a]+w1*NY[b]+w2*NY[c],nz=w0*NZ[a]+w1*NZ[b]+w2*NZ[c],nl=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);nx*=nl;ny*=nl;nz*=nl;if(nz<0){nx=-nx;ny=-ny;nz=-nz}
      var up=-ny*LIFT+nz*FLAT,df=nx*SUN[0]+ny*SUN[1]+nz*SUN[2],w=Math.max(0,(df+.30)/1.30),h=Math.max(0,nx*HALF[0]+ny*HALF[1]+nz*HALF[2]),h2=h*h,h4=h2*h2,h8=h4*h4,h32=h8*h8*h8*h8,rim=1-nz;rim=rim*rim*rim;
      var sk=.5+.5*up,bn=1-sk,R,G,B,e=w0*VE[a]+w1*VE[b]+w2*VE[c],a1=al;
      if(fin){var th=.55+.45*w;R=cr*(.42+.66*th*sl+.2*(1-sl));G=cg*(.44+.62*th*sl+.2*(1-sl));B=cb*(.46+.52*th*sl+.22*(1-sl));al*=.93}
      else{var gl=(h32*h8*230+h8*h2*30)*(.35+.65*sl)+rim*46,ed=nz<.34?.52+nz*1.41:1; // wet shine, sky along the edges, and a darker outline so it reads against pale water
        R=(cr*(.30*sk+.17*bn+.84*w*(.45+.55*sl)))*ed+gl;G=(cg*(.33*sk+.24*bn+.80*w*(.47+.53*sl)))*ed+gl*1.0+bn*wt[1]*.05;B=(cb*(.36*sk+.25*bn+.70*w*(.52+.48*sl)))*ed+gl*.97+bn*wt[2]*.06}
      if(nt){R=R*.44+8;G=G*.54+12;B=B*.80+24}
      // the waterline: what's under it goes the color of the river and fades out within a hand's depth
      if(e<.012){var dp=clamp(-e/.20,0,1),wl=e>-.008?.45:0;R=lerp(lerp(R,wt[0],.45+.4*dp),nt?170:240,wl);G=lerp(lerp(G,wt[1],.45+.4*dp),nt?192:248,wl);B=lerp(lerp(B,wt[2],.45+.4*dp),nt?235:248,wl);a1*=wl?.85:.62*(1-dp)*(1-dp);if(a1<.02)continue}
      var q=o0*4,b0=D[q+3]/255*(1-a1),an=a1+b0;D[q]=(R*a1+D[q]*b0)/an;D[q+1]=(G*a1+D[q+1]*b0)/an;D[q+2]=(B*a1+D[q+2]*b0)/an;D[q+3]=an*255;if(al>.5)Z[o0]=z}}
  function mesh(s,n,m,wrap,fin){for(var i=0;i<n-1;i++)for(var j=0;j<(wrap?m:m-1);j++){var a=s+i*m+j,b=s+i*m+(j+1)%m,c=a+m,d=b+m;tri(a,b,c,fin);tri(b,d,c,fin)}}

  function solid(ox,oy,s){var i,j,t,b0;nv=0;function uu(t){return .022+t*.955}function vv(y){return(.202-y*.955)/.8}
    for(i=0;i<NR;i++){var gI=i/(NR-1);t=.003+.885*(gI*.72+gI*gI*.28);var tp=shp.top(t),bt=shp.bot(t),c=(tp+bt)/2,hh=(tp-bt)/2,w=hh*wide(t);if(t>.85)w*=1-.6*smooth(.85,.888,t);
      for(j=0;j<NS;j++){var an=j/NS*2*PI,ca=Math.cos(an),sa=Math.sin(an);vert(t,c+hh*ca,w*(sa<0?-1:1)*Math.pow(Math.abs(sa),.92),uu(t),vv(c+hh*ca*.94),ox,oy,s)}}
    normals(0,NR,NS,true);
    // back fin, tail and the rest down the middle: one sheet cut to what stands clear of the body
    var fans=[];function sheet(n,m,f){b0=nv;for(i=0;i<n;i++)for(j=0;j<m;j++)f(i/(n-1),j/(m-1));normals(b0,n,m,false);fans.push([b0,n,m])}
    var q=cur.q;function edge(t0,t1,sd){sheet(9,3,function(a,b){t=lerp(t0,t1,a);var tt=Math.min(t,.888),y0=sd>0?shp.top(tt)*.93:shp.bot(tt)*.93,y=y0+sd*b*.115;vert(t,y,b*.018*Math.sin(q.ph*.7+t*18),uu(t),clamp(vv(y),0,.499),ox,oy,s)})}
    edge(.36,.62,1);edge(.70,.80,1);edge(.62,.80,-1);sheet(8,9,function(a,b){t=lerp(.862,1,a);var y=lerp(.150,-.150,b);vert(t,y,0,uu(t),clamp(vv(y),.002,.498),ox,oy,s)});
    // chest and belly fins: hinged at the root, held out like a hand from a car window
    function paddle(x0,x1,y0,y1,rt,rb,open,sd){sheet(5,4,function(a,b){t=lerp(x0,x1,a);var y=lerp(y0,y1,b),ry=lerp(rb,rb-.02,a),tt=clamp(t,.01,.88),tp=shp.top(rt),bt=shp.bot(rt),c=(tp+bt)/2,hh=(tp-bt)/2,k=clamp((ry-c)/hh,-1,1),w=hh*wide(rt)*Math.sqrt(1-k*k),d=Math.hypot(Math.max(0,t-rt),Math.max(0,ry-y));
      vert(rt+(t-rt)*.86,ry+(y-ry)*Math.cos(open),sd*(w+d*Math.sin(open)),uu(t),.5+vv(y),ox,oy,s)})}
    var fl=q.fan+(o.calm?0:.18*Math.sin(cur.z.air*22)),pb=shp.bot(.487)+.014;[-1,1].forEach(function(sd){paddle(.206,.345,-.028,-.098,.214,-.040,fl,sd);paddle(.462,.560,-.066,-.172,.474,pb,fl*.7,sd)});
    mesh(0,NR,NS,true,0);fans.forEach(function(f){mesh(f[0],f[1],f[2],false,1)})}

  /* Draws it. x,y: the screen px it's over, c: the light (sun 0-1, night, water color), dpr: device pixels per px */
  function draw(g2,x,y,dpr,c){lit=c;var L=cur.k,s=dpr*(c.lite?1:dpr<1.5?2:1.4);s=Math.min(s,(c.lite?260:420)/L);skin(cur.z,L*s);var R=L*.74,n=Math.ceil(R*2*s);
    if(!cv){cv=document.createElement('canvas');g=cv.getContext('2d')}if(n!==W){cv.width=cv.height=W=H=n;im=g.createImageData(n,n);D32=new Uint32Array(im.data.buffer);Z=new Float32Array(n*n)}
    D32.fill(0);Z.fill(-1e9);solid(R*s,R*s,s);g.putImageData(im,0,0);var up=cur.e*LIFT*cur.L;g2.imageSmoothingQuality='high';g2.drawImage(cv,x-R,y-up-R,n/s,n/s)}
  // Its shadow slides away over the water as it goes up, and softens
  function shadow(g2,x,y,night){var i,j,T=[],B=[],soft=Math.max(0,cur.e);for(j=0;j<3;j++){T=[];B=[];for(i=0;i<=20;i++){var t=i/20,w=shp?(shp.top(Math.min(t,.88))-shp.bot(Math.min(t,.88)))*.42*(t>.88?.7+(t-.88)*7:1):.06;w+=(.022*j-.012)*(.5+soft);at(t,0,0);var e=out[3];if(e<-.02)continue;var gx=out[0]/cur.k,gy=(out[1]/cur.k+(e-cur.e)*LIFT)/FLAT;T.push([gx+e*.36,gy+e*.32-w]);B.unshift([gx+e*.36,gy+e*.32+w])}
      if(T.length<3)return;g2.fillStyle='rgba(3,16,24,'+((night?.17:.13)*(1-.35*soft))+')';g2.beginPath();T.concat(B).forEach(function(q,n){var a=x+q[0]*cur.L,b=y+q[1]*cur.L;n?g2.lineTo(a,b):g2.moveTo(a,b)});g2.fill()}}
  // One spot along it, on the screen: where the line's tied, and where water runs off it. e: how high, in fish lengths
  function spot(t,y){at(t,y||0,0);return{x:out[0],y:out[1]-cur.e*LIFT*cur.L,e:out[3],gx:out[0],gy:(out[1]+(out[3]-cur.e)*LIFT*cur.k)}}
  return{set:set,draw:draw,shadow:shadow,spot:spot,ready:function(z,px){skin(z,px)},end:function(){tex=own=null;if(cv){cv.width=cv.height=1;W=0}}}}
root.Leap={make:make,choose:choose,height:height,KIND:KIND,LIFT:LIFT};
})(this);
