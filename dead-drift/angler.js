/* Dead Drift: the angler and his tackle, seen from straight above. Drawing only; the line's physics and the rod tip live in sim.js.
   The angler is a height map (hat, shoulders, vest, net) plus two jointed arms, lit from the upper left like the trees and rocks, and
   repainted when he turns or moves. The rod's colors, length and bend come from the one he picked (rods.js). */
(function(root){
'use strict';
var S=root.Sim,R=34,M=4,MS=R*2*M,          // half width of the angler's frame in river units, samples per unit, samples across
  WAIST=22,                                // height of his hands over the water; heights (e) are measured from there
  UP=.42,SU=.34,SV=.30;                    // how far height moves things up the screen, and their shadows away (same as a leaping trout)
var WEAR={ // shirt, vest, hat, hat band
  winter:['#46627c','#5d6048','#6f5b48','#2c2520'],spring:['#6f8f86','#8b805a','#a58c62','#3d3022'],
  summer:['#a5c0c8','#93865f','#d3b981','#4d3b28'],fall:['#a34d36','#77704e','#ab8f61','#3a2a1e']};
var LINE=['#e9f58a','#8f9b3c','#fbffd4'],HOT=['#ff8d70','#a8432c','#ffd9cc'];
function hex(h){return[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)]}
var clamp=S.clamp,lerp=S.lerp,smooth=S.smooth;
function ease(t){t=clamp(t,0,1);return t*t*(3-2*t)}
function lerpA(a,b,t){return a.map(function(v,i){return lerp(v,b[i],t)})}
function turnTo(a,b,k){var d=(b-a)%6.28319;if(d>3.14159)d-=6.28319;if(d<-3.14159)d+=6.28319;return a+d*k}

/* ---------- The body ----------
   Painted once per outfit, facing right (+x), his right hand toward +y. Whatever is highest wins. */
function bake(wear,bare){ // bare: with the net off his back, because it's in his hand
  var H=new Float32Array(MS*MS),C=new Float32Array(MS*MS*4),N=root.Fish.noise(77),w=wear.map(hex),i,j,o,x,y,h0,a0,c0;
  function put(h,a,c,k){if(a<=0||h<=h0&&a0>.5)return;a=Math.min(1,a);h0=a0?lerp(h0,h,a):h;for(var n=0;n<3;n++)c0[n]=lerp(c0[n],c[n]*k,a0?a:1);a0=Math.max(a0,a)}
  function edge(d){return clamp(.5-d*2.4,0,1)}                      // distance outside a shape, in units, to coverage
  for(j=0;j<MS;j++)for(i=0;i<MS;i++){x=(i+.5)/M-R;y=(j+.5)/M-R;h0=a0=0;c0=[0,0,0];
    var fine=N(x*2.1+40,y*2.1+40),soft=N(x*.33+9,y*.33+9),d,q,r,k;
    // landing net hanging off his back: bent wood hoop, thin mesh, handle
    if(!bare){var nx=(x+20)*.97+(y-3)*.24,ny=(y-3)*.97-(x+20)*.24;r=Math.hypot(nx/10.8,ny/(7.4+nx*.13));d=(r-1)*7;
    if(d<0){var mx=(nx+ny)*.72,my=(nx-ny)*.72,ms=Math.min(Math.abs(mx-Math.round(mx)),Math.abs(my-Math.round(my)));put(9+r*r*4,ms<.17?.8:.2,[46,52,44],1)}
    d=Math.abs(d)-.85;if(d<.4)put(15+Math.sqrt(Math.max(0,1-d*d*.3)),edge(d),[158,98,48],.85+fine*.3);
    if(nx>9.6&&nx<16){d=Math.abs(ny)-1.15;put(16.5-ny*ny*.5,edge(d),[126,74,36],.85+fine*.3)}}
    // shoulders in a shirt, vest over the top
    r=Math.pow(Math.pow(Math.abs(x+1.5+y*y*.006)/9.4,2.5)+Math.pow(Math.abs(y)/18.4,2.5),1/2.5);d=(r-1)*9;
    if(d<.5){var dome=22+8.5*Math.sqrt(Math.max(0,1-r*r)),fold=Math.sin(x*.8+soft*7)*.35;
      put(dome+fold,edge(d),w[0],.88+soft*.2+fine*.08);
      var arm=12.6-Math.pow(Math.abs(x+1)/9,2)*2.2;d=Math.abs(y)-arm;
      if(d<.3){k=.86+soft*.2+fine*.12;if(d>-1)k*=.72;if(Math.abs(y)<.22&&x<-8)k*=.7;put(dome+1.1,edge(d)*edge((r-1)*9),w[1],k);
        // big back pocket, stitched all round, with the net's ring
        d=Math.max(Math.abs(x+9.2)-3.1,Math.abs(y)-8.6);if(d<.2)put(dome+2.3+Math.min(0,-d)*.35,edge(d),w[1],(d>-.75&&d<-.35?.68:.98)+fine*.1);
        d=Math.hypot(x+12.4,y-1.6);if(Math.abs(d-1)<.4)put(dome+3.4,1,[214,220,222],1)}}
    // brimmed hat: sides curled up, dented crown, dark band with a fly stuck in it
    var hx=x-1.2,hy=y;r=Math.hypot(hx/(hx>0?12.4:11.2),hy/10);d=(r-1)*10;
    if(d<.5){var curl=Math.pow(Math.abs(hy)/10,2.4)*3.4-Math.pow(Math.abs(hx)/12,2)*1.6;put(35+curl,edge(d),w[2],(d>-.8?.8:.93)+fine*.13+soft*.06);
      var cr=Math.pow(Math.pow(Math.abs(hx+.3)/7,2.3)+Math.pow(Math.abs(hy)/(5.7-(hx>0?hx*.16:0)),2.3),1/2.3);
      if(cr<1.14){put(36.5+curl*.4,edge((cr-1.14)*6),w[3],1);
        if(cr<1){var dent=Math.exp(-hy*hy*.5)*3*smooth(1,.55,cr)*(.6+.4*(hx>0?1:.6)),pin=hx>1.5?Math.exp(-Math.pow(Math.abs(hy)-3.2,2)*.7)*1.5*smooth(1,.7,cr):0;
          put(37.5+6.5*Math.pow(1-Math.pow(cr,3.4),.55)-dent-pin,edge((cr-1)*6),w[2],1.02+fine*.12)}
        d=Math.hypot(hx+1,hy+5.9);if(d<1.1)put(39.5,edge(d-1),[232,104,46],1);d=Math.hypot(hx+2.6,(hy+6.3)*1.6);if(d<1.1)put(39.2,edge(d-1),[246,240,222],1)}}
    o=j*MS+i;H[o]=h0;C[o*4]=c0[0];C[o*4+1]=c0[1];C[o*4+2]=c0[2];C[o*4+3]=a0}
  return{H:H,C:C,shirt:w[0]}}

/* ---------- Shapes ---------- */
// Smooth an open path, then fill it as one tapering strip, so see-through line never doubles up at the joints
function bend(p){var o=[],i,k,n=p.length;if(n<3)return p;for(i=0;i<n-1;i++){var a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(n-1,i+2)];
  for(k=0;k<3;k++){var t=k/3,u=t*t,v=u*t;o.push({u:.5*(2*b.u+(c.u-a.u)*t+(2*a.u-5*b.u+4*c.u-d.u)*u+(3*b.u-a.u-3*c.u+d.u)*v),v:.5*(2*b.v+(c.v-a.v)*t+(2*a.v-5*b.v+4*c.v-d.v)*u+(3*b.v-a.v-3*c.v+d.v)*v),e:lerp(b.e||0,c.e||0,t)})}}
  o.push(p[n-1]);return o}
function strip(g,p,w0,w1,col,du,dv){var n=p.length,i,L=[],X=[];if(n<2)return;du=du||0;dv=dv||0;
  for(i=0;i<n;i++){var a=p[Math.max(0,i-1)],b=p[Math.min(n-1,i+1)],x=b.u-a.u,y=b.v-a.v,d=Math.hypot(x,y)||1,w=lerp(w0,w1,i/(n-1))/2;L.push(p[i].u-y/d*w+du,p[i].v+x/d*w+dv);X.push(p[i].u+y/d*w+du,p[i].v-x/d*w+dv)}
  g.fillStyle=col;g.beginPath();g.moveTo(L[0],L[1]);for(i=1;i<n;i++)g.lineTo(L[i*2],L[i*2+1]);for(i=n;i--;)g.lineTo(X[i*2],X[i*2+1]);g.closePath();g.fill('nonzero')}

function make(o){ // o.calm, o.lite()
  var calm=o.calm,skin=[222,176,142],body={},cv=document.createElement('canvas'),shade=document.createElement('canvas'),img=null,key='',buf=null,
    P={rs:0,a:-1.57,hr:[17,6],hl:[13,-6],load:0,side:1,coil:0,crank:0,walk:0,mend:0,land:9,last:null,river:null,u:0,rod:null,
      f:-1.57,st:'',set:9,eye:0,bow:0,back:null,wet:null,cut:0,loadv:0,lean:0,leanv:0,tw:0,twv:0,sway:0,swayv:0,wob:0,wobv:0,ou:0,ov:0},V=null;

  /* ---- Paint him: turn the body, pose the arms, then light it ---- */
  function paint(q,season,night){
    var bk=season+(V.net?'-':''),B=body[bk]||(body[bk]=bake(WEAR[season],!!V.net)),n=Math.ceil(R*2*q),c=Math.cos(P.a),s=Math.sin(P.a),i,j,k,m=n*n;
    if(cv.width!==n){cv.width=cv.height=n;img=cv.getContext('2d').createImageData(n,n);buf={h:new Float32Array(m),r:new Float32Array(m),g:new Float32Array(m),b:new Float32Array(m),a:new Float32Array(m)}}
    var h=buf.h,cr=buf.r,cg=buf.g,cb=buf.b,ca=buf.a,H=B.H,C=B.C,D=img.data;
    for(j=0;j<n;j++)for(i=0;i<n;i++){var wx=(i+.5)/q-R,wy=(j+.5)/q-R,x=(c*wx+s*wy+R)*M-.5,y=(-s*wx+c*wy+R)*M-.5,x0=Math.floor(x),y0=Math.floor(y),t=j*n+i;
      h[t]=ca[t]=cr[t]=cg[t]=cb[t]=0;if(x0<0||y0<0||x0>MS-2||y0>MS-2)continue;
      var fx=x-x0,fy=y-y0,p=y0*MS+x0,sa=0,sh=0,r0=0,g0=0,b0=0;
      for(k=0;k<4;k++){var z=p+(k&1)+(k>>1)*MS,f=C[z*4+3]*(k&1?fx:1-fx)*(k>>1?fy:1-fy);if(!f)continue;sa+=f;sh+=f*H[z];r0+=f*C[z*4];g0+=f*C[z*4+1];b0+=f*C[z*4+2]}
      if(sa>.004){h[t]=sh/sa;cr[t]=r0/sa;cg[t]=g0/sa;cb[t]=b0/sa;ca[t]=sa}}
    // a tapered round limb from one joint to the next
    function limb(A,B,ra,rb,col,cloth){var ax=c*A[0]-s*A[1],ay=s*A[0]+c*A[1],bx=c*B[0]-s*B[1],by=s*B[0]+c*B[1],dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy||1e-6,pad=Math.max(ra,rb)+1,
        i0=Math.max(0,(Math.min(ax,bx)-pad+R)*q|0),i1=Math.min(n-1,Math.ceil((Math.max(ax,bx)+pad+R)*q)),j0=Math.max(0,(Math.min(ay,by)-pad+R)*q|0),j1=Math.min(n-1,Math.ceil((Math.max(ay,by)+pad+R)*q));
      for(var j=j0;j<=j1;j++)for(var i=i0;i<=i1;i++){var x=(i+.5)/q-R-ax,y=(j+.5)/q-R-ay,t=clamp((x*dx+y*dy)/L,0,1),d=Math.hypot(x-dx*t,y-dy*t),r=lerp(ra,rb,t),al=clamp((r-d)*q+.5,0,1);if(!al)continue;
        var z=lerp(A[2],B[2],t)+Math.sqrt(Math.max(0,r*r-d*d)),o=j*n+i;if(z<h[o])continue;
        if(cloth){var L1=Math.sqrt(L),w=t*L1,v=(x*dy-y*dx)/L1;z+=Math.sin(w*1.25+Math.sin(v*.8+A[1])*1.9+v*.5)*.17*Math.min(1,(r-d)*.8)}  // wrinkles across the sleeve
        var f=ca[o]?al:1;h[o]=lerp(h[o],z,f);cr[o]=lerp(cr[o],col[0],f);cg[o]=lerp(cg[o],col[1],f);cb[o]=lerp(cb[o],col[2],f);ca[o]=Math.max(ca[o],al)}}
    [[1,P.hr],[-1,P.hl]].forEach(function(A){var sd=A[0],W=A[1],sx=0,sy=sd*15,dx=W[0]-sx,dy=W[1]-sy,d=Math.hypot(dx,dy)||1,l=13.2,m=Math.min(d/2,l),out=Math.sqrt(Math.max(0,l*l-m*m))*.62,
        E=[sx+dx/2+sd*-dy/d*out*(dx<0?-1:1)*(sd>0?1:1),sy+dy/2+sd*dx/d*out*(dx<0?-1:1),21];if(E[1]*sd<sy*sd-3)E[1]=sy-sd*3;
      var ux=W[0]-E[0],uy=W[1]-E[1],ul=Math.hypot(ux,uy)||1;ux/=ul;uy/=ul;
      limb([sx,sy,24],E,4.4,3.6,B.shirt,1);limb(E,[W[0]-ux*3.2,W[1]-uy*3.2,23],3.6,2.8,B.shirt,1);
      limb([W[0]-ux*3.4,W[1]-uy*3.4,23.3],[W[0]-ux*2.8,W[1]-uy*2.8,23.3],3.15,3.15,B.shirt.map(function(v){return v*.72}));   // cuff
      limb([W[0]-ux*2,W[1]-uy*2,23.4],[W[0]+ux*.9,W[1]+uy*.9,23.6],2.3,2.35,skin);limb([W[0],W[1],24],[W[0]+ux*2-sd*-uy*1.6,W[1]+uy*2-sd*ux*1.6,24],1.15,.9,skin)});
    // light from the upper left, with the shadows his hat and arms throw on the rest of him
    var st=Math.max(1,Math.round(1.45*q)),amb=night?.26:.46,dif=night?.32:.72;
    for(j=0;j<n;j++)for(i=0;i<n;i++){t=j*n+i;var al=ca[t],w=t*4;if(!al){D[w+3]=0;continue}
      var z=h[t],gx=i>0&&i<n-1&&ca[t+1]&&ca[t-1]?clamp((h[t+1]-h[t-1])*q*.5,-1.5,1.5):0,gy=j>0&&j<n-1&&ca[t+n]&&ca[t-n]?clamp((h[t+n]-h[t-n])*q*.5,-1.5,1.5):0,
        nl=Math.max(0,(gx*.5+gy*.54+.68)/Math.sqrt(gx*gx+gy*gy+1)),oc=0;
      for(k=1;k<6;k++){var ii=i-st*k,jj=j-st*k;if(ii<0||jj<0)break;oc=Math.max(oc,clamp((h[jj*n+ii]-z-1.9*k)*.4,0,1))}
      var li=amb+dif*nl*(1-.62*oc),cool=(1-li)*.1,lr=li*1.02,lg=li,lb=li+cool;
      if(night){wx=(i+.5)/q-R;wy=(j+.5)/q-R;var ahead=c*wx+s*wy,wide=-s*wx+c*wy,lamp=clamp((ahead-7)/7,0,1)*clamp(1.25-Math.abs(wide)/17,0,1);lr=li*.8+lamp*.72;lg=li*.92+lamp*.58;lb=li*1.25+lamp*.36}
      D[w]=cr[t]*lr;D[w+1]=cg[t]*lg;D[w+2]=cb[t]*lb;D[w+3]=al*255}
    cv.getContext('2d').putImageData(img,0,0);
    // his shadow: the outline smeared away from the light
    var sn=Math.ceil(n*.75);if(shade.width!==sn)shade.width=shade.height=sn;var x2=shade.getContext('2d');x2.globalCompositeOperation='source-over';x2.clearRect(0,0,sn,sn);
    for(k=0;k<14;k++)x2.drawImage(cv,k*.0105*sn,k*.0105*sn*SV/SU,sn*.86,sn*.86);x2.globalCompositeOperation='source-in';x2.fillStyle='#061820';x2.fillRect(0,0,sn,sn)}

  /* ---- Where everything is this frame ---- */
  // ou and ov: how far he's leaning off his feet, which stay put
  function local(p){var c=Math.cos(P.a),s=Math.sin(P.a),k=V.ms;return{u:V.ang.u+P.ou+(c*p[0]-s*p[1])*k,v:V.ang.v+P.ov+(s*p[0]+c*p[1])*k}}
  function lift(q,e){if(V.tall)q.u-=e*UP;else q.v-=e*UP;return q}
  function under(q){var e=q.e||0,h=Math.max(0,e+WAIST),b=Math.max(0,e)*UP;return{u:q.u+h*(V.tall?SV:SU)+(V.tall?b:0),v:q.v+h*(V.tall?SU:SV)+(V.tall?0:b)}}
  // Raising the rod also carries it out to his right. When he casts that's only enough to keep the line clear of his head: the rod goes straight back from the target and straight at it.
  // The rod: starts at the hand pointing az (across the river) and el (up), and bends by baz and bel, most of it near the tip
  function rodCurve(h,az,el,len,baz,bel,end,w,arm){var out=[],n=16,u=h.u,v=h.v,e=0,i,st=len/n,ow=arm===undefined?.66:arm;
    for(i=0;i<=n;i++){var t=i/n,k=t*t,A=az+baz*k,E=el+bel*k,q=lift({u:u,v:v,e:e},Math.max(0,e));out.push(q);var z=Math.sin(E)*st;u+=Math.cos(A)*Math.cos(E)*st-Math.sin(A)*z*ow;v+=Math.sin(A)*Math.cos(E)*st+Math.cos(A)*z*ow;e+=z*.75}
    if(end&&w){q=out[n];var du=end.u-q.u,dv=end.v-q.v,de=end.e-q.e;out.forEach(function(q,i){var k=Math.pow(i/n,1.15)*w;q.u+=du*k;q.v+=dv*k;q.e+=de*k})}
    return out}

  /* Every move has three moments: he gathers for it, does it, and recovers. The gathering and the doing are posed below; the recovery is mostly
     springs, which carry past the mark and settle. n: lean, twist, sway, load, or wob (the rod shaking itself still). w: how quick, z: how damped */
  function spring(n,goal,w,z,dt){if(calm){P[n]=goal;P[n+'v']=0;return}P[n+'v']+=((goal-P[n])*w*w-2*z*w*P[n+'v'])*dt;P[n]+=P[n+'v']*dt}
  function hump(t,a,b,c){return ease((t-a)/(b-a))*(1-ease((t-b)/(c-b)))} // up from a to b, down again by c
  function changed(st){var was=P.st;P.st=st;if(calm)return;
    if(was==='cast'&&st==='drift')P.wobv+=9;
    else if(st==='fight'){P.set=0;P.wobv-=7}
    else if(st==='ready'&&(was==='drift'||was==='fight')&&P.wet){var lost=was==='fight';P.back={L:P.wet,t:0,lost:lost?V.lost||'slack':'',cut:P.cut};P.wobv+=lost?17:5;if(lost)P.leanv-=V.lost==='slack'?45:95}}

  function pose(v){V=v;var dt=Math.min(.05,v.dt||0),st=v.st,c=v.cast,f=v.fight,k=function(r){return 1-Math.exp(-dt*r)},hr,hl,t=c?c.t:0,i,flex=Math.sqrt(v.rod.give);
    if(P.river!==v.river||Math.abs(P.u-v.ang.u)>40){P.river=v.river;P.f=P.a=-1.6;P.last=P.back=P.wet=null;P.st=st;P.set=9;P.lean=P.leanv=P.tw=P.twv=P.sway=P.swayv=P.wob=P.wobv=0;P.coil=0;P.land=9;P.side=1;P.load=0;P.hr=[17,6];P.hl=[13,-6];P.u=v.ang.u}
    if(P.st!==st)changed(st);P.set+=dt;if(P.back&&((P.back.t+=dt)>(P.back.lost?1.2:.46)||st!=='ready'))P.back=null;
    var pace=dt?clamp((v.ang.u-P.u)/dt,-160,160):0;P.walk+=Math.abs(v.ang.u-P.u);P.u=v.ang.u;
    var face=Math.atan2(v.to.v-v.ang.v,v.to.u-v.ang.u);if(v.free&&!v.free.kick)face-=1.24; // he's side on to it, so his casting hand has the trout and the rod is away on the other side
    P.f=turnTo(P.f,face,k(f?7:v.free?5:12));
    if(v.line&&v.line.mt>0){var wind=v.line.mt>S.FLIP;P.mend+=((wind?-.55:1.1)*v.line.mend-P.mend)*k(wind?24:34);P.flip=1}else{if(P.flip){P.flip=0;P.wobv-=P.mend*7}P.mend*=Math.exp(-dt*7)} // tip down and away first, then over
    P.land+=dt;var air=f&&f.air>0,gather=f&&f.warn>0&&!air?1:0;
    spring('load',f?clamp(f.T,0,1)*(air?.5:1)+gather*.16:0,15/flex,.36,dt);P.load=clamp(P.load,0,1.2);spring('wob',0,27/flex,.13,dt);
    P.eye+=((st==='drift'&&v.eye||0)-P.eye)*k(9);P.bow+=((air?1:0)-P.bow)*k(air?16:6);P.coil+=((st==='drift'||f&&!f.reel?1:0)-P.coil)*k(3);
    if(f){var want=v.away?v.away*(-Math.sin(P.a)<0?-1:1):P.side<0?-1:1;P.side+=(want-P.side)*k(5);P.crank+=dt*(f.air>0?0:f.run>0?-34:v.hold?clamp((f.gain||0)*.24,-12,13):0)}
    var back=0,el=.32,vel=0,wd=0,thru=0,set=calm||!f?0:hump(P.set,0,.08,.5),up=P.back&&!calm?hump(P.back.t,.04,P.back.lost?.12:.2,P.back.lost?.8:.46):0;
    if(c&&!calm){ // back cast, a beat while the line straightens behind, then the forward stroke
      // Each stroke starts slow, speeds up and stops dead: at 1 o'clock behind, then, once the line is straight, at 10 o'clock in front. The rod only drops after the loop has gone.
      var gun=function(x){return Math.pow(clamp(x,0,1),1.8)},b0=gun(t/.28),b1=gun((t-.56)/.24);back=b0*(1-b1);el=lerp(t<.4?.32:lerp(.52,.02,ease((t-.98)/.32)),2.09,back);wd=hump(t,-S.WIND,-.02,.1);thru=hump(t,.62,.82,1.26);el-=wd*.24;
      vel=t<0?0:t<.28?Math.sin(Math.pow(t/.28,1.7)*3.1416):t>.56&&t<.8?-Math.sin(Math.pow((t-.56)/.24,1.7)*3.1416)*1.2:0;
      var stop=t>=.8?2:t>=.28&&t<.56?1:0;if(stop&&stop!==P.stop)P.wobv+=stop===1?5:-6;P.stop=stop}
    hr=f?[20+2*P.load,5*P.side+5]:c?[lerp(lerp(17,21,ease((t-.56)/.24)),5,back),lerp(6,15,back)]:st==='drift'?[20,5]:[17,6];
    hl=f?(f.run>0?[15,-10]:v.hold?null:[18,-9]):c?[lerp(12,15,back),-8+2*back]:st==='drift'?[11,-7]:[13,-7];
    if(c&&!calm){hr[0]+=wd*4;hl[0]+=wd*3}
    // The casting hand lets the trout go. He brings both hands together on the grip, passes the rod to the other one and holds it up and out on that side,
    // reel hanging under his hand, to balance him while he reaches down for the tail. When it kicks the hand flicks open, he straightens up to watch, and the rod comes back across. tuck: 0 rod out front, 1 up and out to the side
    var fr=v.free,tuck=0;if(fr){var ft=calm?9:fr.t,fk=calm&&fr.kick?9:fr.kick,fd=[(fr.hu-v.ang.u-P.ou)/v.ms,(fr.hv-v.ang.v-P.ov)/v.ms],fc=Math.cos(P.a),fs=Math.sin(P.a),grip=[14,0],fl;
      hr=[fc*fd[0]+fs*fd[1],-fs*fd[0]+fc*fd[1]];fl=Math.hypot(hr[0],hr[1]-15);if(fl>26){hr[0]*=26/fl;hr[1]=(hr[1]-15)*26/fl+15}
      hr=lerpA(grip,hr,ease((ft-.16)/.3));hl=lerpA(grip,[6,-22],ease((ft-.12)/.36));tuck=ease((ft-.08)/.44);
      if(fr.kick){hr=lerpA([25,9],grip,ease((fk-.2)/.5));hl=lerpA(hl,grip,ease((fk-.4)/.32));tuck*=1-ease((fk-.44)/.6);if(fk>.8){hr=lerpA(grip,[17,6],ease((fk-.8)/.35));hl=lerpA(grip,[13,-7],ease((fk-.8)/.35))}}}
    if(set){hr=[lerp(hr[0],1,set),lerp(hr[1],15,set)];hl=[lerp((hl||[12,-4])[0],15,set),lerp((hl||[12,-4])[1],-11,set)]}
    if(P.bow>.02&&f){hr[0]+=P.bow*7}
    if(st==='drift'&&!calm){hr[0]+=P.eye*1.5;hl=[hl[0]+P.eye*5,hl[1]+P.eye*4]} // a trout's looking: he hunches over and gets ready to lift
    if(up){hr=[hr[0]-9*up,hr[1]+6*up]}
    spring('lean',fr?(fr.kick?-3.5*hump(fr.kick,0,.16,.7):5+Math.sin(v.T*17)*fr.life*fr.life*.5):c&&!calm?wd*4-back*5+thru*5:f?(v.net?5:-1.5-4.5*P.load+gather*2.5)+P.bow*9-set*6:P.eye*3.5-up*(P.back&&P.back.lost?1:3),14,.45,dt);
    spring('tw',c&&!calm?back*.34-thru*.24:f?set*.3:0,13,.5,dt);spring('sway',calm?0:-pace*.035,11,.38,dt);
    P.a=P.f+P.tw;P.ou=(Math.cos(P.a)*P.lean+P.sway)*v.ms;P.ov=Math.sin(P.a)*P.lean*v.ms;
    if(!hl){var w=calm?0:P.crank;if(f&&!f.reel){ // a smaller trout is brought in by hand: pinch the line behind the rod hand, draw it back past the hip, let the finger hold it, reach up for more
        if((f.gain||0)>4)P.strip=(P.strip||0)+dt*1.45;var sp=calm?.3:(P.strip||0)%1,pl=sp<.64?ease(sp/.64):1-ease((sp-.64)/.36);hl=lerpA([P.hr[0]-2,P.hr[1]-7],[3,-20],pl)}
      else{var ra=(.3+.62*P.load)*P.side,rc=Math.cos(ra),rs=Math.sin(ra),qx=-6+Math.cos(w)*1.7,qy=-4.4;hl=[P.hr[0]+rc*qx-rs*qy,P.hr[1]+rs*qx+rc*qy]}} // fingers on the reel handle, wherever the rod has swung it
    if(v.net){hl=[21,-4];var nl=calm?0:(v.net.lift||0)*5/v.ms,nx=v.tall?-nl:0,ny=v.tall?0:-nl;hl[0]+=Math.cos(P.a)*nx+Math.sin(P.a)*ny;hl[1]+=Math.cos(P.a)*ny-Math.sin(P.a)*nx} // his hand comes up with it
    if(fr&&!P.fr){P.f=P.a=face;P.lean=5;P.leanv=0;P.hr=hr.slice();P.hl=hl.slice();P.rs=1}P.fr=!!fr;P.rs+=((fr&&!(fr.kick>.76||calm&&fr.kick)?1:0)-P.rs)*(c||f?1:k(26)); // rs: which hand has the rod, 1 for the off hand
    for(i=0;i<2;i++){P.hr[i]+=(hr[i]-P.hr[i])*k(c||P.set<.5||up||fr?30:12);P.hl[i]+=(hl[i]-P.hl[i])*k(fr?30:v.hold?26:12)}
    if(c&&dt===0||v.dt===0&&!P.rod){P.hr=hr.slice();P.hl=hl.slice();P.f=P.a=face}
    var h=local(lerpA(P.hr,P.hl,P.rs)),D=Math.hypot(v.to.u-v.ang.u,v.to.v-v.ang.v),full=v.ang.tip||74,rl=full-8,len=Math.min(full,D*.57),l=Math.max(24,len-17*v.ms),tip,A;
    if(fr){var az=v.tall?2.5:-.5+.3*clamp(Math.atan2(Math.sin(P.a-1.9),Math.cos(P.a-1.9)),0,1),bal=calm?0:Math.sin(v.T*1.9)*.03+(fr.kick?0:Math.sin(v.T*17-1)*.05*fr.life*fr.life);P.rod=rodCurve(h,turnTo(P.a-.05,az,tuck)+P.wob*.2+bal,lerp(.3,.72,tuck),rl-2,0,lerp(-.22*flex,-.30*flex,tuck),null,0,lerp(.66,0,tuck));P.off=tuck}
    else if(f){// The butt stays up and off to one side. The rest gives way to the fish until the tip points down the line.
      var be=(.3+.62*P.load)*P.side,bz=-be*(1.1+1.1*P.load)*flex,tk=smooth(.12,.5,P.load)*(1-set),F0=v.fish||v.to,j;
      for(j=0;j<4;j++){P.rod=rodCurve(h,P.a+be,.32+set*.85-P.bow*.24,rl,bz+P.wob,-.18-set*.5,null,0);if(j===3||tk<.02)break;var r1=P.rod[P.rod.length-1],r0=P.rod[P.rod.length-3],df=Math.atan2(F0.v-r1.v,F0.u-r1.u)-Math.atan2(r1.v-r0.v,r1.u-r0.u);bz=clamp(bz+Math.atan2(Math.sin(df),Math.cos(df))*tk*.95,-2.7,2.7)}}
    else if(c){tip=S.rodTip(v.ang,c.to);tip.e=-8;P.rod=rodCurve(h,face+back*.14,el,lerp(rl,l,ease((t-.94)/.34)),P.wob*.25,(vel*.75+P.wob*.5)*flex,tip,calm?1:ease((t-.96)/.32),.26)}
    else if(st==='drift'&&v.line){tip={u:v.line.p[0].u,v:v.line.p[0].v,e:-8};A=Math.atan2(tip.v-h.v,tip.u-h.u);var m=P.mend*.5*(calm?0:1)*(Math.sin(P.a)<0?-1:1);P.rod=rodCurve(h,A+m,.12,Math.hypot(tip.u-h.u,tip.v-h.v),-m*1.6+P.wob*1.6,-.1,tip,1)}
    else P.rod=rodCurve(h,P.a-.05+up*.2,.3+up*.75,rl-2,P.wob,-.22*flex-up*.4,null,0);
    P.hand=h}

  /* ---- The line in the air: it unrolls behind him, straightens, then unrolls out over the water ---- */
  function airLine(){var c=V.cast,t=c.t,N=S.N,tip=P.rod[P.rod.length-1],e0=tip.e,du=c.to.u-V.ang.u,dv=c.to.v-V.ang.v,D=Math.hypot(du,dv)||1,out=[],i;du/=D;dv/=D;
    var base={u:tip.u,v:tip.v};lift(base,-Math.max(0,e0));
    var full=Math.hypot(c.to.u-base.u,c.to.v-base.v),carry=Math.min(full,150)*.8,fwd=calm||t>.64,p,L,dir,bdu=du,bdv=dv;
    if(fwd){p=calm?ease(t/1.26):clamp((t-.7)/.56,0,1);p=1-Math.pow(1-p,1.5);L=lerp(calm?full*.2:carry,full,smooth(0,.7,p));dir=1;var fl=Math.max(1,full);du=lerp(du,(c.to.u-base.u)/fl,p);dv=lerp(dv,(c.to.v-base.v)/fl,p)}
    else{p=ease((t-.14)/.4);L=carry*ease(t/.26);dir=-1}
    var n=L*p,r=Math.min(7,n*.5),W=15*(1-Math.pow(p,4))*Math.min(1,L/60),near=function(s){return Math.sqrt((s-n)*(s-n)+r*r)},down=fwd?smooth(.62,1,p):0,x0=n-near(0)+r,o0=r?.5-.5*n/near(0):0;
    for(i=0;i<=N;i++){var q=i/N,s=q*L,x=n-near(s)+r-x0*Math.max(0,1-s/24),of=r?.5+.5*(s-n)/near(s)-o0*Math.max(0,1-s/24):0;x*=dir;
      var b=Math.sin(Math.PI*Math.min(1,q/.95)),e=lerp(lerp(e0,e0*.75+4,Math.min(1,q*3))+of*W*.9,lerp(e0,-WAIST,Math.min(1,q*2.4)),down),side=of*W*.65;
      out.push(lift({u:base.u+du*x-bdv*side+(fwd?V.reach*b*Math.min(85,full*.28)*p*p:0),v:base.v+dv*x+bdu*side,e:e},Math.max(0,e)))}
    out[0]={u:tip.u,v:tip.v,e:e0};return out}
  // On the water: easing out of the cast for a moment, and lifted clear for a mend
  function wetLine(){var p=V.line.p,L=P.last,k=L&&!calm?1-ease(P.land/.16):0,m=V.line.mt>0&&!calm?Math.sin(Math.min(1,V.line.mt/S.FLIP)*3.1416)*17:0,N=S.N;
    return p.map(function(q,i){var s=i/N,e=-WAIST+(i<5?(1-i/5)*14:0)+m*Math.sin(3.1416*Math.min(1,s/.8)),o={u:q.u,v:q.v,e:e};if(m)lift(o,(e+WAIST)*.8);if(k){o.u=lerp(o.u,L[i].u,k);o.v=lerp(o.v,L[i].v,k)}return o})}
  // The fly pinched in his line hand, the leader hanging in a bow from the tip
  function hang(n){var tip=P.rod[P.rod.length-1],h=local([P.hl[0]+2.4,P.hl[1]]),B=[],s=calm?0:Math.sin(V.T*1.3)*1.6+P.wob*9,i,q,c;
    for(i=0;i<=n;i++){q=i/n;c=4*q*(1-q);B.push({u:lerp(tip.u,h.u,q)+Math.sin(P.a)*c*(7+s),v:lerp(tip.v,h.v,q)-Math.cos(P.a)*c*(7+s),e:lerp(tip.e,0,q)-c*8})}return B}
  // Getting the line back. Lifting it off: it slides up and swings to hand. Broken off: it springs back at him, curls, falls limp, and he gathers it in.
  function backLine(){var b=P.back,t=b.t,n=b.L.length-1,H=hang(n),tip=H[0],o=b.L[0],e=b.L[n],d=Math.hypot(e.u-o.u,e.v-o.v)||1,nu=-(e.v-o.v)/d,nv=(e.u-o.u)/d,lost=b.lost,
      k=lost?ease((t-.66)/.5):ease((t-.04)/.4),r=lost?1-Math.pow(1-Math.min(1,t/.24),3):0,limp=ease((t-.24)/.5),amp=lost==='slack'?9:24;
    return b.L.map(function(q,i){var s=i/n,x=tip.u+(q.u-o.u)*(1-r*.52*s),y=tip.v+(q.v-o.v)*(1-r*.52*s),w=lost?Math.sin(s*9-t*15)*amp*s*r*(1-limp*.8):Math.sin(s*5-t*9)*9*Math.sin(k*3.1416)*s,
        up=(lost?r*(1-limp)*26:Math.sin(k*3.1416)*20)*Math.sin(3.1416*Math.min(1,s/.9)),p={u:lerp(x+nu*w,H[i].u,k),v:lerp(y+nv*w,H[i].v,k),e:lerp(q.e+(tip.e-o.e)*(1-s),H[i].e,k)+up};return lift(p,up)})}
  function shadowOf(g,p,w,a){strip(g,p.map(under),w,w,'rgba(4,20,28,'+a.toFixed(3)+')')}
  // Fly line, then a clear leader tapering down to tippet. cut is where the leader is tied on.
  function drawTackle(g,p,cut,hot){
    var a=bend(p.slice(0,cut+1)),b=bend(p.slice(cut)),z=1/Math.sqrt(V.cam),w=(V.fight?1.55:2.35)*V.VS*z,c=hot?HOT:LINE,off=.2*w,A=V.night?.35:1;
    shadowOf(g,a,w*.95,.27*A);shadowOf(g,b,w*.36,.2*A);
    strip(g,a,w*.86,w,c[1]);strip(g,a,w*.62,w*.74,c[0],-off*.7,-off*.7);strip(g,a,w*.18,w*.22,c[2],-off*1.2,-off*1.2);
    strip(g,b,w*.5,w*.3,'rgba(20,48,56,.34)',off*.8,off*.8);strip(g,b,w*.46,w*.24,V.night?'rgba(214,230,255,.85)':'rgba(240,250,250,.78)');
    // the loop where line meets leader, and light running along the wet mono
    var k=p[cut];g.fillStyle=c[1];g.beginPath();g.arc(k.u,k.v,w*.62,0,7);g.fill();g.fillStyle=c[2];g.beginPath();g.arc(k.u-off,k.v-off,w*.32,0,7);g.fill();
    if(V.sun>.15||V.night){g.fillStyle='#fff';for(var i=3;i<b.length-1;i+=4){var q=b[i],r=b[i+1],an=Math.atan2(r.v-q.v,r.u-q.u),gl=Math.pow(Math.max(0,Math.sin(an*3+i*1.9+(calm?0:V.T*1.6))),10);if(gl<.12)continue;g.globalAlpha=gl*(V.night?.7:.95);g.beginPath();g.ellipse(q.u,q.v,w*.85,w*.3,an,0,7);g.fill()}g.globalAlpha=1}}

  /* ---- Rod and reel ---- */
  function at(f){var p=P.rod,x=f*(p.length-1),i=Math.min(p.length-2,Math.floor(x)),t=x-i,a=p[i],b=p[i+1];return{u:lerp(a.u,b.u,t),v:lerp(a.v,b.v,t),e:lerp(a.e,b.e,t),a:Math.atan2(b.v-a.v,b.u-a.u)}}
  var GUIDES=[.27,.42,.55,.66,.76,.85,.93];
  // The reel hangs straight down under the seat, so from above it's on edge: a sliver of rim either side of the wood, and the handle sticking out toward
  // the line hand, going round and round. All of it lies under his wrist, so it's drawn before he is.
  function nightly(){return V.night?function(c){return'rgb('+hex(c).map(function(v,i){return Math.round(v*[.72,.76,.88][i])})+')'}:function(c){return c}}
  function drawButt(g){var C=V.rod.look,k=V.ms,q0=at(0),dim=nightly(),w=calm?1:P.crank,ro=V.free&&!V.tall?P.off||0:0,s=ro>.5?1:-1,dn=.8*k;
    function box(x,y,w,h,c){g.fillStyle=dim(c);g.fillRect(x,y,w,h)}
    g.save();g.translate(q0.u+(V.tall?dn:0),q0.v+(V.tall?0:dn));g.rotate(q0.a);g.scale(k,k); // lower things sit a touch farther down the picture
    g.fillStyle=dim('#3d464b');g.beginPath();g.ellipse(-6,0,2.6,1.62,0,0,7);g.fill();g.fillStyle=dim('#9aa4a9');g.beginPath();g.ellipse(-6,-.1,2.45,1.3,0,0,7);g.fill();
    var hx=-6+Math.cos(w)*1.7;g.strokeStyle=dim('#59636a');g.lineWidth=.55;g.lineCap='round';g.beginPath();g.moveTo(-6,s*1.5);g.lineTo(hx,s*1.7);g.stroke();g.strokeStyle=dim('#23292d');g.lineWidth=.95;g.beginPath();g.moveTo(hx,s*1.8);g.lineTo(hx,s*2.9);g.stroke();
    g.restore();g.save();g.translate(q0.u,q0.v);g.rotate(q0.a);g.scale(k,k);
    box(-9.6,-1.15,7.8,2.3,C.seat[0]);box(-9.6,-1.15,7.8,.7,C.seat[1]);g.globalAlpha=.35;box(-7.6,-1.15,.5,2.3,'#1c0e04');box(-4.6,-1.15,.4,2.3,'#1c0e04');g.globalAlpha=1;
    box(-10.6,-1.35,1.3,2.7,'#aeb7bc');box(-10.6,-1.35,1.3,.9,'#f2f5f6');box(-3,-1.35,1.3,2.7,'#aeb7bc');box(-3,-1.35,1.3,.9,'#f2f5f6');g.restore()}
  function drawRod(g){var C=V.rod.look,fat=lerp(1,C.fat/9.5,.7),p=bend(P.rod),k=V.ms,n=p.length,night=V.night,q0=at(0),i,f,q;
    var dim=nightly(),dn=k*.55,du=V.tall?dn:0,dv=V.tall?0:dn,lp=[],hot=V.fight&&V.fight.T>.8;
    g.save();g.translate(q0.u,q0.v);g.rotate(q0.a);g.scale(k,k);
    // grip, fatter in the middle, with its rings
    g.beginPath();g.moveTo(-1.8,-1.25);g.quadraticCurveTo(2.5,-2.15,7.6,-.95);g.lineTo(7.6,.95);g.quadraticCurveTo(2.5,2.15,-1.8,1.25);g.closePath();g.fillStyle=dim(C.grip[0]);g.fill();
    g.beginPath();g.moveTo(-1.8,-1.05);g.quadraticCurveTo(2.5,-1.95,7.6,-.8);g.lineTo(7.6,0);g.quadraticCurveTo(2.5,.35,-1.8,.2);g.closePath();g.fillStyle=dim(C.grip[1]);g.fill();
    g.strokeStyle='rgba(96,58,24,.34)';g.lineWidth=.3;g.beginPath();for(i=0;i<6;i++){g.moveTo(-.6+i*1.4,-1.5);g.lineTo(-.6+i*1.4,1.5)}g.stroke();
    g.restore();
    // The guides hang under the rod and the line runs through them, so the blank covers most of both. The line comes off the spool,
    // or out from under the rod hand's first finger, which pins it to the cork
    var reel=V.free||V.fight&&V.fight.reel&&(V.hold||V.fight.run>0),fg=at(.05),hl=local([P.hl[0]+1,P.hl[1]]),hand=!reel&&!V.net;
    for(i=0;i<GUIDES.length;i++){f=GUIDES[i];q=at(f);var o=i?1-f*.4:1.5;lp.push({u:q.u+du*o,v:q.v+dv*o,r:i?1.25-f*.45:1.7,a:q.a})}
    q=at(1);lp.push({u:q.u,v:q.v,r:.6,a:q.a});fg={u:fg.u+du,v:fg.v+dv};
    if(V.st!=='over'){g.strokeStyle=hot?HOT[0]:LINE[0];g.lineWidth=V.VS*.62;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(fg.u,fg.v);lp.forEach(function(q){g.lineTo(q.u,q.v)});g.stroke()}
    g.lineWidth=.45*k;g.strokeStyle=dim('#e6ecef');lp.forEach(function(q){g.beginPath();g.ellipse(q.u,q.v,q.r*k*.4,q.r*k,q.a,0,7);g.stroke()});
    // blank: from just ahead of the cork, tapering all the way out
    var from=Math.ceil(n*.1),bl=p.slice(from),w0=2.3*k*fat,w1=.85*k*fat;
    strip(g,bl,w0,w1,dim(C.blank[0]));strip(g,bl,w0*.72,w1*.7,dim(C.blank[1]),-.14*k,-.14*k);strip(g,bl,w0*.2,w1*.3,C.blank[2],-.34*k,-.38*k);
    function wrap(f,len,c,w){q=at(f);g.save();g.translate(q.u,q.v);g.rotate(q.a);var h=lerp(2.3,.85,(f-.1)/.9)*k*fat*(w||1.18);g.fillStyle=dim(c);g.fillRect(-len*k/2,-h/2,len*k,h);g.fillStyle='rgba(255,255,255,.28)';g.fillRect(-len*k/2,-h/2,len*k,h*.3);g.restore()}
    wrap(.118,.7,C.check,1.3);wrap(.137,1.3,C.trim);wrap(.165,2,C.butt);if(C.cup)wrap(.2,.9,'#d6b45a',.7);     // winding check, tipping, signature wrap, cup decal
    wrap(.51,2.6,C.wrap,1.34);wrap(.531,.5,C.trim,1.3);                                                   // ferrule
    for(i=0;i<GUIDES.length;i++)wrap(GUIDES[i],i?1.7:2.5,C.wrap,1.24);
    if(hand&&V.st!=='over'){g.strokeStyle=hot?HOT[0]:LINE[0];g.lineWidth=V.VS*.62;g.beginPath();g.moveTo(fg.u,fg.v);g.quadraticCurveTo((hl.u+fg.u)/2+1.5*k,(hl.v+fg.v)/2+2*k,hl.u,hl.v);g.stroke()} // from under his finger to the other hand
    // A handshake grip: palm against the side of the cork, fingers curling round underneath so only their ends show on the far side, thumb lying along the top, pointing down the rod
    g.save();g.translate(q0.u,q0.v);g.rotate(q0.a);g.scale(k,V.free&&!V.tall&&P.off>.5?-k:k);g.lineCap=g.lineJoin='round';
    g.fillStyle=dim('#b98461');[[.1,.95],[1.55,1],[2.95,.95],[4.3,.85]].forEach(function(q){g.beginPath();g.ellipse(q[0],-1.45,q[1]*.72,.62,.25,0,7);g.fill()}); // fingertips
    g.fillStyle=dim('#8f5f43');g.beginPath();g.moveTo(-3.9,2.1);g.quadraticCurveTo(-3.7,-.3,-1.6,-.5);g.quadraticCurveTo(1.4,-.55,4.1,.55);g.quadraticCurveTo(5.4,1.1,4.9,1.95);g.quadraticCurveTo(4.3,2.75,3.5,2.35);g.quadraticCurveTo(2.9,3.15,2,2.6);g.quadraticCurveTo(1.3,3.25,.5,2.7);g.quadraticCurveTo(-.4,3.2,-1.1,2.75);g.quadraticCurveTo(-3.2,3.3,-3.9,2.1);g.fill();
    g.fillStyle=dim('#dcae8b');g.beginPath();g.moveTo(-3.6,1.9);g.quadraticCurveTo(-3.4,-.1,-1.5,-.25);g.quadraticCurveTo(1.4,-.3,3.9,.7);g.quadraticCurveTo(4.9,1.15,4.5,1.75);g.quadraticCurveTo(4.1,2.3,3.4,1.95);g.quadraticCurveTo(2.8,2.6,2,2.15);g.quadraticCurveTo(1.3,2.75,.5,2.25);g.quadraticCurveTo(-.4,2.75,-1.1,2.3);g.quadraticCurveTo(-3,2.8,-3.6,1.9);g.fill();
    g.strokeStyle=dim('#c08d6b');g.lineWidth=.28;g.beginPath();[[3.35,1.9],[1.95,2.1],[.45,2.2]].forEach(function(q){g.moveTo(q[0],q[1]);g.lineTo(q[0]-.35,q[1]-.95)});g.stroke(); // between the knuckles
    [['#8f5f43',1.85],['#e6bb98',1.4]].forEach(function(c){g.strokeStyle=dim(c[0]);g.lineWidth=c[1];g.beginPath();g.moveTo(-1.7,.55);g.quadraticCurveTo(1.4,.05,2.9,-.12);g.lineTo(5.2,-.08);g.stroke()});
    g.fillStyle=dim('#f5dcc6');g.beginPath();g.ellipse(5.35,-.1,.5,.4,0,0,7);g.fill();g.strokeStyle='rgba(150,96,66,.5)';g.lineWidth=.22;g.beginPath();g.moveTo(3.1,-.65);g.lineTo(3.2,.4);g.stroke();g.restore();}

  /* ---- His legs, and the river going around them ---- */
  function drawLegs(g){var c=Math.cos(P.a),s=Math.sin(P.a),st=Math.sin(P.walk*.13)*5,wet=V.wade,k=V.ms,w=calm||!wet?0:Math.sin(V.T*2.1)*.7;
    [[7,-7,st],[-5,8,-st]].forEach(function(f){var x=f[0]+(V.st==='ready'?f[2]:0),y=f[1],u=V.ang.u+(c*x-s*y)*k+w+(wet?4:0),v=V.ang.v+(s*x+c*y)*k+(wet?5:0);
      g.save();g.translate(u,v);g.rotate(P.a+f[1]*.03);g.scale(k,k);g.globalAlpha=wet?.42:1;
      g.fillStyle=wet?'#0c2428':'#4a3a2a';g.beginPath();g.ellipse(3,0,7.6,3.4,0,0,7);g.fill();if(!wet){g.fillStyle='#6d5940';g.beginPath();g.ellipse(3.4,-.5,5.8,2.2,0,0,7);g.fill()}
      g.fillStyle=wet?'#1a3a3c':'#7d7f6c';g.beginPath();g.ellipse(-2,0,5,4.4,0,0,7);g.fill();g.restore()});g.globalAlpha=1}
  function drawWake(g){var k=V.ms,t=calm?0:V.T,a=V.night?.5:1,i,j;g.save();g.translate(V.ang.u,V.ang.v);g.scale(k,k);
    // water heaped against the upstream side, then peeling off in two seams that wander and fade
    var B=[];for(i=0;i<=14;i++){var an=1.75+i/14*2.78,r=1+Math.sin(t*2.6+i*1.4)*.018;B.push({u:1+Math.cos(an)*23*r,v:Math.sin(an)*19.5*r})}
    B=bend(B);strip(g,B.slice(0,22),.2,2.6,'rgba(255,255,255,'+.5*a+')');strip(g,B.slice(21),2.6,.2,'rgba(255,255,255,'+.5*a+')');
    [-1,1].forEach(function(s){for(j=0;j<3;j++){var L=[],x0=-1+j*11,l=[44,36,26][j],y0=19.4+j*3.6;for(i=0;i<=7;i++){var f=i/7;L.push({u:x0+f*l,v:s*(y0-f*f*(5-j)+Math.sin(t*2.7-f*5+j*2+s)*1.3*f)})}strip(g,bend(L),1.7-j*.35,.15,'rgba(255,255,255,'+((.42-j*.12)*a).toFixed(3)+')')}
      });
    // slack water behind him
    for(i=0;i<3;i++){var q=(t*.32+i/3)%1;g.strokeStyle='rgba(255,255,255,'+(.26*a*Math.sin(q*3.1416)).toFixed(3)+')';g.lineWidth=1;g.beginPath();g.ellipse(26+q*26,(i-1)*6,4+q*5,1.6+q*1.4,0,3.4,6);g.stroke()}
    g.restore()}
  // Stripped line, trailing in loose loops below him
  function drawCoil(g){if(P.coil<.06)return;var L=[],h=local([P.hl[0]-2,P.hl[1]-1]),n=46,i,t=calm||!V.wade?0:V.T,k=V.ms,wet=V.wade,end={u:V.ang.u+(wet?24:-20)*k,v:V.ang.v+(wet?15:12)*k};
    for(i=0;i<=n;i++){var f=i/n,a=f*12.6+Math.sin(t*.9+f*4)*.25,r=ease(f*3)*(6.4-f*2)*k,x=Math.min(1,f*2.4);L.push({u:lerp(h.u,end.u,x)+f*(wet?21:9)*k+Math.cos(a)*r*1.35,v:lerp(h.v,end.v,x)+Math.sin(a)*r*.8+Math.sin(t*1.5+f*7)*1.1})}
    var m=L.slice(0,Math.max(4,Math.round(n*P.coil)));g.globalAlpha=Math.min(1,P.coil*2);strip(g,m,1.6*V.VS,1.6*V.VS,'rgba(4,20,28,.26)',1.6,1.9);strip(g,m,1.45*V.VS,1.45*V.VS,LINE[1]);strip(g,m,1*V.VS,1*V.VS,LINE[0],-.2,-.2);g.globalAlpha=1}

  /* ---- The net, held out low with the hoop just under the surface: a bent hoop of glued-up wood, a deep soft bag hanging from it, and the trout lying in the bag ----
     It's a real net's size against him, about 15 by 10 inches, so a good trout has to bend to fit and its tail hangs out over the end.
     n.t: seconds since he reached for it, n.lift: how far up out of the water, n.load: how much weight is in the bag, n.inside(g): draws the trout, once it's in */
  var NET=12;
  function drawNet(g,n){var h=local(P.hl),up5=calm?0:(n.lift||0)*5,a=Math.atan2(n.v-(V.tall?0:up5)-h.v,n.u-(V.tall?up5:0)-h.u),k=V.ms,r=NET*k,i,j,t,out=calm?1:ease((n.t-.2)/.42)-.16*hump(n.t,0,.16,.34),rise=calm?0:n.lift||0,load=n.load||0,nt=V.night,d=Math.hypot(n.u-(V.tall?up5:0)-h.u,n.v-(V.tall?0:up5)-h.v),cx=lerp(r+3*k,d,out),
      hi=V.tall?[-.6,-.52]:[-.52,-.6],ca=Math.cos(a),sa=Math.sin(a),M=36,O=[];
    function wood(c,al){c=nt?c.map(function(v,i){return v*[.42,.5,.68][i]}):c;return'rgba('+c.map(Math.round).join()+','+(al===undefined?1:al)+')'}
    // the hoop, from the throat out and round: an egg, blunt at the far end
    for(i=0;i<=M;i++){t=i/M*6.28319;var c=Math.cos(t);O.push([cx-c*r*1.10+r*.04,Math.sin(t)*r*.74*(1-.20*c)])}
    function ring(q,ox,oy){g.beginPath();O.forEach(function(p,i){var x=cx+(p[0]-cx)*q+ox,y=p[1]*q+oy;i?g.lineTo(x,y):g.moveTo(x,y)});g.closePath()}
    // straight down, in the net's own turned frame
    var sag=(.10+.16*load+.05*rise)*r,dx=(ca*.6+sa*.8)*sag,dy=(-sa*.6+ca*.8)*sag;
    g.save();g.translate(h.u,h.v);g.rotate(a);g.lineJoin=g.lineCap='round';
    var sx=(ca*.6+sa*.8)*(3+rise*8),sy=(-sa*.6+ca*.8)*(3+rise*8);g.fillStyle='rgba(3,20,26,'+(nt?.14:.24)+')';ring(1.04,sx,sy);g.fill();g.lineWidth=2*k;g.strokeStyle='rgba(3,20,26,'+(nt?.10:.18)+')';g.beginPath();g.moveTo(-4*k+sx,sy);g.lineTo(cx-r+sx,sy);g.stroke();
    // the bag: it's darkest at the bottom, where it's deepest
    g.fillStyle=nt?'rgba(8,16,30,.55)':'rgba(14,38,38,.50)';ring(1,0,0);g.fill();g.fillStyle=nt?'rgba(4,10,20,.35)':'rgba(6,24,26,.34)';ring(.62,dx,dy);g.fill();
    // its cord: strands run down from the hoop on the slant, both ways, so they cross in diamonds
    var L=6;function at(i,l){var q=1-.86*Math.pow(l/L,1.25),s=Math.sin(l/L*1.5708),p=O[((i%M)+M)%M];return[cx+(p[0]-cx)*q+dx*s,p[1]*q+dy*s]}
    [[.50,nt?'rgba(2,8,16,.7)':'rgba(6,20,20,.62)',.22],[.26,nt?'rgba(120,150,180,.55)':'rgba(158,182,156,.75)',-.06]].forEach(function(s){g.strokeStyle=s[1];g.lineWidth=s[0]*k;g.beginPath();for(i=0;i<M;i+=2)for(j=-1;j<2;j+=2)for(var l=0;l<=L;l++){var p=at(i+j*l,l);l?g.lineTo(p[0]+s[2]*k,p[1]+s[2]*k):g.moveTo(p[0]+s[2]*k,p[1]+s[2]*k)}g.stroke()});
    // the trout, in there
    if(n.inside){g.save();g.translate(cx+dx*.45,dy*.45);g.rotate(-a);g.fillStyle='rgba(2,14,16,.30)';g.beginPath();g.ellipse(1.2*k,1.5*k,r*.78,r*.30,a,0,7);g.fill();n.inside(g,a);g.restore()}
    // hoop: dark outside, cherry, a stripe of maple, and the light along the side toward the sun
    [[2.2,[52,28,14]],[1.65,[142,78,38]],[.95,[186,112,58]],[.36,[240,206,148]]].forEach(function(s){g.strokeStyle=wood(s[1]);g.lineWidth=s[0]*k;ring(1,0,0);g.stroke()});
    g.strokeStyle=nt?'rgba(180,200,240,.35)':'rgba(255,244,218,.85)';g.lineWidth=.4*k;g.beginPath();var lx=ca*hi[0]+sa*hi[1],ly=-sa*hi[0]+ca*hi[1],on=0;O.forEach(function(p,i){var q=O[(i+1)%M],nx=q[1]-p[1],ny=-(q[0]-p[0]),l=Math.hypot(nx,ny)||1,f=Math.abs(nx*lx+ny*ly)/l;if(f>.72){var x=p[0]+lx*.55*k,y=p[1]+ly*.55*k;on?g.lineTo(x,y):g.moveTo(x,y);on=1}else on=0});g.stroke();
    // its tail lies out over the far end
    if(n.inside){g.save();g.beginPath();g.rect(cx+r*.86,-r*2,r*3,r*4);g.clip();g.translate(cx+dx*.45,dy*.45);g.rotate(-a);n.inside(g,a);g.restore()}
    // handle: the hoop's two ends run together into it, then it narrows to the grip and swells at the butt
    var x0=cx-r*1.06,x1=-5*k,w=x0-x1;function grip(q){g.beginPath();g.moveTo(x0+r*.24,-r*.34*q);g.quadraticCurveTo(x0+r*.02,-1.7*k*q,x0-w*.16,-1.2*k*q);g.quadraticCurveTo(x0-w*.55,-1*k*q,x1+1.8*k,-1.55*k*q);g.quadraticCurveTo(x1-.8*k,0,x1+1.8*k,1.55*k*q);g.quadraticCurveTo(x0-w*.55,1*k*q,x0-w*.16,1.2*k*q);g.quadraticCurveTo(x0+r*.02,1.7*k*q,x0+r*.24,r*.34*q);g.quadraticCurveTo(x0+r*.03,0,x0+r*.24,-r*.34*q);g.closePath()}
    grip(1);g.fillStyle=wood([112,62,30]);g.fill();g.strokeStyle=wood([52,28,14]);g.lineWidth=.5*k;g.stroke();g.strokeStyle=wood([196,128,72]);g.lineWidth=.6*k;g.beginPath();g.moveTo(x1+2.4*k,-.35*k);g.quadraticCurveTo(x0-w*.5,-.2*k,x0-r*.02,-.4*k);g.stroke();g.strokeStyle=wood([240,206,148],.8);g.lineWidth=.28*k;g.beginPath();g.moveTo(x1+2.4*k,.6*k);g.quadraticCurveTo(x0-w*.5,.4*k,x0-r*.02,.7*k);g.stroke();
    g.restore()}

  /* ---- All of it ----
     v: rod (one of rods.js), ang, st, to, line, cast, fight, fish (mouth of a hooked trout), hold, away, eye (0-1, a trout is looking at the fly), lost (how the last one got off: snap, slack or cover), net (once a trout is coming to it: u, v, r, t, lift), reach, river, VS, cam, px (device pixels per unit), tall, wade, night, sun, season, T, dt.
     fly(u,v,k) draws the fly. The one on the water is left to game.js, which also shows its drag. */
  function draw(g,v){v.ms=.88+(v.VS-1)*.5;pose(v);g.save();
    var L=null,cut=Math.floor(S.N*.7),k=v.ms,tip=P.rod[P.rod.length-1],i,q;
    if(v.cast){L=airLine();P.last=L;P.land=0;q=calm?1:ease(v.cast.t/.15);if(q<1){var H0=hang(S.N);L=L.map(function(p,i){return{u:lerp(H0[i].u,p.u,q),v:lerp(H0[i].v,p.v,q),e:lerp(H0[i].e,p.e,q)}})}} // out of his fingers and into the air
    else if(v.line){P.wet=L=wetLine();P.cut=cut}else P.last=null;
    if(v.fight){var F=v.fish,sag=(1-clamp(v.fight.T*2.2,0,1))*46,d=Math.hypot(F.u-tip.u,F.v-tip.v),hum=calm||v.fight.T<.7?0:Math.sin(v.T*70)*(v.fight.T-.7)*2.4;L=[];cut=Math.round(24*(1-Math.min(62,d*.4)/Math.max(1,d)));
      for(i=0;i<=24;i++){q=i/24;var b=2*q*(1-q);L.push({u:lerp(tip.u,F.u,q)+b*sag+Math.sin(q*3.14)*hum,v:lerp(tip.v,F.v,q)+b*sag*.3,e:lerp(tip.e*.5,-WAIST,Math.min(1,q*(1.2+(1-v.fight.T)*2)))})}
      if(P.set<.17&&P.wet&&!calm){q=ease(P.set/.17);var W0=P.wet;L=L.map(function(p,i){var o=W0[Math.round(i/24*(W0.length-1))];return{u:lerp(o.u,p.u,q),v:lerp(o.v,p.v,q),e:lerp(o.e,p.e,q)+Math.sin(q*3.14)*14}})} // the line rips up off the water
      else{P.wet=L;P.cut=cut}}
    else if(P.back){L=backLine();cut=P.back.cut}
    if(v.net)drawNet(g,v.net);
    if(v.wade)drawWake(g);drawLegs(g);
    // repaint him only when something about him has changed
    var qx=clamp(v.px*k*(o.lite()?.75:1),.8,3.4);qx=Math.round(qx*5)/5;var step=o.lite()?.09:.035,K=[!!v.net,Math.round(P.a/step),qx,v.season,v.night].concat(P.hr.concat(P.hl).map(function(x){return Math.round(x*(o.lite()?1:2.5))})).join();
    if(K!==key){key=K;paint(qx,v.season,v.night)}
    var W=R*2*k;g.globalAlpha=v.night?.3:.2+.16*v.sun;g.drawImage(shade,v.ang.u+P.ou-W/2+3*k,v.ang.v+P.ov-W/2+2.6*k,W/.86,W/.86);g.globalAlpha=1;
    var bl=bend(P.rod);strip(g,bl.map(under),2.3*k,.9*k,'rgba(4,20,28,'+(v.night?.12:.25)+')');
    drawCoil(g);drawButt(g);g.drawImage(cv,v.ang.u+P.ou-W/2,v.ang.v+P.ov-W/2,W,W);drawRod(g);
    if(L){drawTackle(g,L,cut,v.fight&&v.fight.T>.8);if(v.cast){q=L[S.N];v.fly(q.u,q.v,.7)}else if(P.back&&(!P.back.lost||P.back.lost==='slack'||P.back.t>.8)){q=L[L.length-1];v.fly(q.u,q.v,.65)}
      if(v.fight&&!v.fight.air&&!v.mouse)v.fly(v.fish.u,v.fish.v,.4)}   // the fly in the corner of its jaw
    else if(v.st==='ready'){
      var B=hang(12),h=B[12],m=bend(B);shadowOf(g,m,.9*v.VS,v.night?.08:.18);strip(g,m,.95*v.VS,.6*v.VS,'rgba(240,250,250,.8)');v.fly(h.u,h.v,.62)}
    if(v.night){q=local([12.5,0]);var gl=g.createRadialGradient(q.u,q.v,0,q.u,q.v,9*k);gl.addColorStop(0,'rgba(255,246,214,.95)');gl.addColorStop(.18,'rgba(255,232,170,.5)');gl.addColorStop(1,'rgba(255,220,150,0)');g.fillStyle=gl;g.beginPath();g.arc(q.u,q.v,9*k,0,7);g.fill()}
    g.restore()}
  return{draw:draw}}
root.Angler={make:make,WEAR:WEAR};
})(this);
