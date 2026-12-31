/* Dead Drift: trout portraits, painted pixel by pixel on a canvas.
   Every fish is built from its seed, so the one in the logbook is the one you caught. */
(function(root){
'use strict';
var S=root.Sim;
function hex(h){return[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)]}
function clamp(x,a,b){return x<a?a:x>b?b:x}
var PI=Math.PI;function lerp1(a,b,t){return a+(b-a)*t}
function smooth(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}

/* Value noise, 0 to 1 */
function noiseMaker(seed){var r=S.rng(seed),T=new Float32Array(4096),i;for(i=0;i<4096;i++)T[i]=r();
  return function(x,y){var xi=Math.floor(x),yi=Math.floor(y),a=x-xi,b=y-yi;a=a*a*(3-2*a);b=b*b*(3-2*b);
    var p=(yi&63)*64,q=((yi+1)&63)*64,l=xi&63,m=(xi+1)&63;return (T[p+l]*(1-a)+T[p+m]*a)*(1-b)+(T[q+l]*(1-a)+T[q+m]*a)*b}}

/* Body outline, as half-depths above and below the midline. Lengths here are shares of the whole fish, snout to tail tip; the body ends at BE */
var BE=.875,KX=[0,.006,.018,.042,.078,.120,.165,.215,.285,.360,.425,.500,.580,.660,.740,.800,.850,.900],
    KT=[.005,.0210,.0315,.0440,.0575,.0690,.0790,.0895,.1005,.1065,.1070,.1005,.0880,.0715,.0550,.0462,.0450,.0480],
    KB=[.005,.0200,.0330,.0480,.0610,.0705,.0780,.0870,.0990,.1070,.1090,.1050,.0935,.0715,.0505,.0425,.0420,.0450],
    KW=[.004,.0185,.0282,.0400,.0532,.0642,.0733,.0840,.0965,.1040,.1050,.0985,.0860,.0705,.0545,.0460,.0450,.0480]; // how wide it is from above, in the water (trout.js)
// a smooth curve through the table, with slopes that allow for its uneven steps; the snout rounds off like the end of an egg
function prof(K,t){var n=KX.length,i=0;while(i<n-2&&KX[i+1]<t)i++;var h=KX[i+1]-KX[i],a=clamp((t-KX[i])/h,0,1);
  function sl(j){if(j>=n-1)return(K[n-1]-K[n-2])/(KX[n-1]-KX[n-2]);if(j<=NOSE)return K[NOSE]*.5/KX[NOSE];var u=KX[j]-KX[j-1],v=KX[j+1]-KX[j];return((K[j]-K[j-1])/u*v+(K[j+1]-K[j])/v*u)/(u+v)}
  if(i<NOSE)return K[NOSE]*Math.sqrt(clamp(t,0,1)/KX[NOSE]); // a parabola, whose slope where it meets the rest is known
  var p=K[i],q=K[i+1],a2=a*a,a3=a2*a;return p*(2*a3-3*a2+1)+q*(3*a2-2*a3)+h*(sl(i)*(a3-2*a2+a)+sl(i+1)*(a3-a2))}
var NOSE=2;

/* Color from back (-1) to belly (1) */
var SP={
  brown:{name:'Brown trout',ramp:[[-1,'#3a2f17'],[-.72,'#5d4a20'],[-.35,'#8f6f2c'],[.05,'#bd943f'],[.42,'#d9b660'],[.72,'#ecd694'],[1,'#f3e8c6']],head:'#6b5526',fin:'#a37a38',fin2:'#c98f3e',iris:'#c99a3a'},
  rainbow:{name:'Rainbow trout',ramp:[[-1,'#33412f'],[-.72,'#52644c'],[-.38,'#879680'],[-.02,'#b9c0b6'],[.35,'#d5d9d3'],[.7,'#e9ebe6'],[1,'#f5f4ef']],head:'#5d6c57',fin:'#8b927c',fin2:'#b3a58d',iris:'#cbb769'},
  brook:{name:'Brook trout',ramp:[[-1,'#1f2c22'],[-.7,'#2f4234'],[-.3,'#475b4a'],[.05,'#66705c'],[.35,'#94754b'],[.6,'#d2752f'],[.86,'#df6b25'],[1,'#e9d3b6']],head:'#34463a',fin:'#d5642a',fin2:'#e4702c',iris:'#a98a4a'},
  cutthroat:{name:'Cutthroat trout',ramp:[[-1,'#463f1f'],[-.7,'#6d6330'],[-.32,'#9d8a46'],[.05,'#c4a75c'],[.42,'#d9bd7c'],[.75,'#e8d3a0'],[1,'#f1e5c8']],head:'#7d7138',fin:'#b98242',fin2:'#cf8d44',iris:'#d0a748'},
  golden:{name:'Golden trout',ramp:[[-1,'#454a22'],[-.74,'#6f7030'],[-.42,'#b09233'],[-.05,'#e0ae35'],[.3,'#efb231'],[.56,'#ec8a2c'],[.78,'#d94e25'],[1,'#c23a20']],head:'#94842f',fin:'#d98a35',fin2:'#e27a30',iris:'#e2b84a'},
  /* Strains and crosses borrow a base (like) and change what's different.
     low: name inside a sentence, about: what to say the first time one is caught, stripe/red: lateral band, slash: throat mark, parr: keeps parr marks, edge: pale fin edges */
  mccloud:{like:'rainbow',name:'McCloud rainbow',low:'McCloud rainbow',about:'Wild fish whose ancestors came from California’s McCloud River in the 1800s.',ramp:[[-1,'#2f4526'],[-.72,'#4f6e3c'],[-.38,'#8a9d62'],[-.02,'#c3bd86'],[.35,'#dcd8b4'],[.7,'#efe6cb'],[1,'#f7f1e4']],head:'#5a6b40',fin:'#a08a5a',fin2:'#d0925a',iris:'#d8b04e',stripe:.98,red:'#cf3b3f',parr:.4,edge:'rgba(252,246,232,.95)'},
  cutbow:{like:'rainbow',name:'Cutbow',low:'cutbow',about:'Part rainbow, part cutthroat. Look for the orange slash under the jaw.',ramp:[[-1,'#3a4125'],[-.72,'#5f6a3c'],[-.36,'#949761'],[0,'#c2ba8a'],[.36,'#d9d0a8'],[.72,'#ebe2c8'],[1,'#f4eedd']],head:'#6b6f40',fin:'#a58451',fin2:'#c88d52',iris:'#d0ad55',stripe:.62,red:'#c5484c',slash:'rgba(226,92,34,.9)'},
  tiger:{like:'brook',name:'Tiger trout',low:'tiger trout',about:'A wild cross between a brown and a brook trout. Very few anglers ever see one.',ramp:[[-1,'#33291a'],[-.7,'#4d3d22'],[-.3,'#6b5229'],[.08,'#86632d'],[.4,'#a8772f'],[.66,'#cf8a38'],[.88,'#dd9147'],[1,'#ecd9b4']],head:'#5a4826',fin:'#b9652c',fin2:'#d5762f',iris:'#c0964a'},
  apache:{like:'cutthroat',name:'Apache trout',low:'Apache trout',about:'Arizona’s state fish, native to the White Mountains and nowhere else.',ramp:[[-1,'#4a4a1c'],[-.7,'#74702a'],[-.32,'#a5963a'],[.05,'#cfae43'],[.42,'#e4bf4d'],[.75,'#efcd63'],[1,'#f5dc8d']],head:'#84782f',fin:'#c08d3c',fin2:'#dca048',iris:'#e0b84e',stripe:0,slash:'rgba(236,190,54,.9)',edge:'rgba(255,246,226,.96)',even:1,mask:1},
  gila:{like:'cutthroat',name:'Gila trout',low:'Gila trout',about:'One of the rarest trout in the country, native to New Mexico and Arizona.',ramp:[[-1,'#55441d'],[-.7,'#86682a'],[-.32,'#b88b38'],[.05,'#d9a545'],[.42,'#e6b75c'],[.75,'#f0cd86'],[1,'#f7e4bd']],head:'#a56b2c',fin:'#b98443',fin2:'#d29a50',iris:'#dcae4c',stripe:.34,red:'#d9705c',slash:'rgba(238,196,70,.85)',edge:'rgba(253,242,216,.92)',fine:1,parr:.24},
  greenback:{like:'cutthroat',name:'Greenback cutthroat',low:'greenback cutthroat',about:'Colorado’s state fish, back from the brink and spawning on its own again.',ramp:[[-1,'#37431f'],[-.7,'#5b6a2f'],[-.32,'#929044'],[.05,'#c0a04c'],[.36,'#d1944a'],[.62,'#cf6538'],[.84,'#c6432d'],[1,'#c84a35']],head:'#6d6c34',fin:'#b86a35',fin2:'#cf6f3a',iris:'#d6a848',stripe:.3,red:'#c8402e',bigspot:1},
  coastal:{like:'cutthroat',name:'Coastal cutthroat',low:'coastal cutthroat',about:'The cutthroat of the rainforest coast. Some never leave the lake, and some go to sea and come back.',ramp:[[-1,'#2f3a24'],[-.7,'#50603a'],[-.32,'#868c5c'],[.05,'#b3ab7c'],[.42,'#cfc6a0'],[.75,'#e3dcc4'],[1,'#f0ece0']],head:'#5b6440',fin:'#94804f',fin2:'#b98a4e',iris:'#cda84a',stripe:.1,red:'#c98468',slash:'rgba(222,84,34,.92)',even:1,dense:1},
  dolly:{like:'brook',plain:1,name:'Dolly Varden',low:'Dolly Varden',about:'Really a char, like a brook trout: pale spots on a dark side, and white edges on its fins.',ramp:[[-1,'#27342f'],[-.7,'#3c4d45'],[-.3,'#5c6d61'],[.05,'#7f8a78'],[.35,'#a7a68c'],[.6,'#d0c3a2'],[.86,'#e6dcc6'],[1,'#f3eee2']],head:'#43544a',fin:'#8a7350',fin2:'#c0714a',iris:'#b59a58'},
  steelhead:{like:'rainbow',name:'Steelhead',low:'steelhead',about:'A rainbow trout that went to sea and came home to spawn.',ramp:[[-1,'#27343d'],[-.72,'#465863'],[-.4,'#7f919a'],[-.05,'#bcc7cb'],[.35,'#dfe5e6'],[.7,'#f0f3f2'],[1,'#fafaf8']],head:'#51636b',fin:'#7d8a8c',fin2:'#a7aea8',iris:'#c9c08a',stripe:.34,red:'#cf8088'}};
Object.keys(SP).forEach(function(k){SP[k].ramp=SP[k].ramp.map(function(a){return[a[0],hex(a[1])]})});
var PALE=[[-1,hex('#e7c27a')],[-.5,hex('#f0d596')],[0,hex('#f8e6bd')],[.5,hex('#fcf2dc')],[1,hex('#fffaf0')]];
function ramp(R,s,o){var i=0;while(i<R.length-2&&R[i+1][0]<s)i++;var a=clamp((s-R[i][0])/(R[i+1][0]-R[i][0]),0,1),p=R[i][1],q=R[i+1][1];o[0]=p[0]+(q[0]-p[0])*a;o[1]=p[1]+(q[1]-p[1])*a;o[2]=p[2]+(q[2]-p[2])*a}
function rgb(c,a){return'rgba('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+','+(a===undefined?1:a)+')'}
function mixc(a,b,t){return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}

/* ---------- One portrait ----------
   w is the width in pixels; the height is 0.4 of it. The fish is built in three passes: what color every bit of skin is, how the surface is
   shaped (flank, scales, jaw and gill bones), and then light on wet skin. Fins are thin sheets of branching rays you can partly see through. */
function hash2(a,b){var x=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)|0;x=Math.imul(x^(x>>>13),1274126177);return((x^(x>>>16))>>>0)/4294967296}
var SIL={rainbow:.62,brown:.2,brook:.16,cutthroat:.3,golden:.22},KEY=(function(){var a=[-.30,-.70,.65],m=Math.hypot(a[0],a[1],a[2]);return a.map(function(x){return x/m})})(),
  HALF=(function(){var a=[KEY[0],KEY[1],KEY[2]+1],m=Math.hypot(a[0],a[1],a[2]);return a.map(function(x){return x/m})})();
/* skin: paint it for closeup.js instead, with no light or shade from its roundness (that's added there), and the near side fins on a second
   picture underneath, so they can stand off the body */
function paint(w0,sp,seed,morph,len,skin){
  if(skin)return draw(w0,sp,seed,morph,len,true);
  if(w0<560){var big=draw(Math.round(w0*1.6),sp,seed,morph,len),c=document.createElement('canvas'),q;c.width=w0;c.height=Math.round(w0*.4);q=c.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(big,0,0,c.width,c.height);big.width=big.height=0;return c}
  return draw(w0,sp,seed,morph,len)}
// Where a piebald has lost its pigment, x and y as shares of its length. trout.js asks too, so it's the same fish under the water as in the net
function pied(N,x,y){var a=N(x*9+20,y*13+30),b=N(x*21+7,y*27+11),c=N(x*60+3,y*70+40),q=N(x*9+a*1.4+3,y*12+b*1.2+9)*.62+b*.24+c*.14;return smooth(.478,.500,q)}
function draw(w,sp,seed,morph,len,flat){
  var o=SP[sp],kind=sp,tiger=sp==='tiger';sp=o.like||sp;len=len||12;
  var h=Math.round(w*.4),cv=document.createElement('canvas');cv.width=w;cv.height=flat?h*2:h;var g=cv.getContext('2d'),r=S.rng(seed^0x9e37),N=noiseMaker(seed+11),TL=w*.955,X0=w*.022,CY=h*.505,
    fat=(.94+r()*.11)*(.90+.19*smooth(8,20,len)),old=smooth(14,23,len),rich=.8+r()*.4,albino=morph==='albino',pie=morph==='piebald',R=albino?PALE:o.ramp,sil=o.sil===undefined?SIL[sp]:o.sil,i,j,k,
    im=g.createImageData(w,h),d=im.data;
  function mouthY(t){for(var q=1;q<mo.length;q++)if(mo[q][0]>=t)break;q=Math.min(q,mo.length-1);var a=mo[q-1],b=mo[q];return a[1]+(b[1]-a[1])*clamp((t-a[0])/(b[0]-a[0]),0,1)}
  function T(t){return prof(KT,t)*(.65+.35*fat+(fat-1)*.65*smooth(.10,.34,t))}function B(t){return prof(KB,t)*(.65+.35*fat+(fat-1)*.65*smooth(.10,.34,t))}
  function mid(t){return .004-.0075*Math.sin(t*3.3)}
  function px(t){return X0+t*TL}function py(y){return CY+y*TL}
  function top(t){return mid(t)-T(t)}function bot(t){return mid(t)+B(t)}
  function bare(x,y){return pie?pied(N,x,y):0}
  // lay color c with coverage a over what's there
  function over(i,c0,c1,c2,a){if(a<=0)return;var A=d[i+3]/255,n=a+A*(1-a);d[i]=(c0*a+d[i]*A*(1-a))/n;d[i+1]=(c1*a+d[i+1]*A*(1-a))/n;d[i+2]=(c2*a+d[i+2]*A*(1-a))/n;d[i+3]=n*255}

  /* ----- Fins -----
     a and b are the ends of the base, tips the outer edge from the leading ray to the last one. x runs across the rays, y from base to tip. */
  function curve(P,t){t*=P.length-1;var q=Math.min(P.length-2,Math.floor(t)),u=t-q,a=P[Math.max(0,q-1)],b=P[q],c=P[q+1],e=P[Math.min(P.length-1,q+2)];return[0,1].map(function(n){return .5*(2*b[n]+(c[n]-a[n])*u+(2*a[n]-5*b[n]+4*c[n]-e[n])*u*u+(3*b[n]-a[n]-3*c[n]+e[n])*u*u*u)})}
  function fin(a,b,tips,f){
    var GX=f.gx||34,GY=16,V=[],x,y,n=f.rays,sd=(r()*1e4)|0,bow=f.bow||0,wl=0,prev=null,bl=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(x=0;x<=GX;x++){var e=curve(tips,x/GX),bx=a[0]+(b[0]-a[0])*x/GX,by=a[1]+(b[1]-a[1])*x/GX;if(prev)wl+=Math.hypot(e[0]-prev[0],e[1]-prev[1]);prev=e;
      for(y=0;y<=GY;y++){var q=y/GY,cc=bow*(1-(f.twist||0)*x/GX)*q*(1-q)*4,dx=e[0]-bx,dy=e[1]-by;V.push(px(bx+dx*q-dy*cc),py(by+dy*q+dx*cc))}}
    var c0=albino?hex('#efc99a'):f.c0,c1=albino?hex('#f8e2c8'):f.c1,Lr=Math.hypot(tips[1][0]-a[0],tips[1][1]-a[1])*TL,fa=f.alpha||1,sp0=[];
    for(j=0;j<(albino?0:f.spots||0);j++){var sx=.05+r()*.9,sy=.10+r()*.82;sp0.push([sx,sy,(f.ss||1)*(.0030+r()*.0022)])}
    if(f.skip)return; // its dice still get rolled, so the spots land in the same places
    function shade(x,y,ix,iy){
      var wd=(bl+(wl-bl)*y)*TL,ed=Math.min(x,1-x)*wd,lead=x*wd,fr=x*n,rid=hash2(Math.floor(fr),sd),al,k;
      // rays split in two, then in four, toward the edge
      var sp1=smooth(.34+rid*.08,.50+rid*.08,y),sp2=smooth(.66,.80,y),l1=Math.abs(fr-Math.floor(fr)-.5)*2,f2=fr*2,l2=Math.abs(f2-Math.floor(f2)-.5)*2,f4=fr*4,l4=Math.abs(f4-Math.floor(f4)-.5)*2,
        ray=1-smooth(.30,.86,l1),ray2=1-smooth(.28,.86,l2),ray4=1-smooth(.3,.9,l4),fine=clamp(wd/n/9,0,1);ray=ray*(1-sp1)+sp1*(ray2*(1-sp2)+ray4*sp2*fine+.4*sp2*(1-fine));
      var side=fr*(1+sp1)-Math.floor(fr*(1+sp1))-.5,tone=1+(ray-.45)*(.26-.10*smooth(.5,.9,y))-side*.10*ray*(1-.5*y)+(N(fr*.8+sd%50,y*3)-.5)*.10;
      if(f.fleshy){ray=1;tone=1+(N(x*3,y*3+sd%40)-.5)*.2-(y-.5)*.16}
      // little joints along each ray
      else if(TL*.0021>1.3)tone+=Math.sin(y*Lr/(TL*.0021)*1.1)*.045*ray*smooth(.2,.5,y);
      var edgeY=.985-.018*N(fr*.5+sd%30,2)-(1-ray)*.004;
      al=smooth(0,1.8,ed)*(1-smooth(edgeY-2.2/Lr,edgeY,y))*(f.fleshy?1:(.96-(1-ray)*(.06+.26*smooth(.15,.95,y))-.10*smooth(.3,.9,y)))*fa;if(al<=0)return;
      var cy=clamp(y*1.05+(N(x*4+sd%30,y*3)-.5)*.35,0,1),c=mixc(c0,c1,cy),t=(ix-X0)/TL,yy=(iy-CY)/TL,b0=bare(t,yy);
      if(b0)c=mixc(c,[244,236,226],b0);
      if(f.dark&&!albino)c=mixc(c,f.dark,f.darkA*smooth(.45,1,y)*(.7+.6*N(x*5,y*4+7)));
      if(f.worm&&!albino&&!b0){var wv=N(x*(f.wx||9)*.9+3+N(x*9,y*8)*2.4,y*(f.wy||17)+N(x*8+4,y*9)*1.6);k=smooth(.52,.62,wv)*.60*smooth(.05,.2,y);c=mixc(c,[24,26,16],k)}
      for(k=0;k<sp0.length;k++){var S0=sp0[k],du=(x-S0[0])*wd,dv=(y-S0[1])*Lr,rr=S0[2]*TL;if(Math.abs(du)<rr*2&&Math.abs(dv)<rr*2){var m=1-smooth(.62,1.2,Math.hypot(du,dv*.8)/rr+(ray-.5)*.18);if(m>0&&!b0)c=mixc(c,[22,19,13],m*.86)}}
      if(f.edge&&!albino){var e1=lead/TL,ew=(f.ew||1)*(.6+.5*Math.sin(clamp(y,0,1)*2.6));if(e1<.0135*ew)c=mixc(c,[24,18,12],(1-smooth(.0105*ew,.0135*ew,e1))*.85);if(e1<.0078*ew){c=mixc(c,f.edge,1-smooth(.0060*ew,.0078*ew,e1));al=Math.max(al,.97*smooth(0,1.2,ed)*(1-smooth(.985,1,y)))}}
      if(f.tip&&!albino){var tp=smooth(.86,.93,y)*(1-smooth(f.tipTo||.45,(f.tipTo||.45)+.15,x));c=mixc(c,f.tip,tp*.9)}
      tone*=1.05-.26*(1-smooth(0,.20,y))+(f.lift||0);if(!f.fleshy)tone*=1-.30*Math.exp(-lead/TL/.0028)-.16*smooth(edgeY-.09,edgeY,y);var gl=Math.pow(clamp(ray*.6+.5-Math.abs(y-.42)*1.1-Math.abs(Math.cos(x*7.5+sd))*.45,0,1),4)*34;
      over((iy*w+ix)*4,clamp(c[0]*tone+gl,0,255),clamp(c[1]*tone+gl,0,255),clamp(c[2]*tone+gl,0,255),al)}
    // each little cell of the sheet as two triangles
    function tri(p,q,s){var x0=V[p*2],y0=V[p*2+1],x1=V[q*2],y1=V[q*2+1],x2=V[s*2],y2=V[s*2+1],D=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);if(Math.abs(D)<1e-6)return;
      var ux=[p,q,s].map(function(i){return Math.floor(i/(GY+1))/GX}),uy=[p,q,s].map(function(i){return(i%(GY+1))/GY}),X,Y,xa=Math.max(0,Math.ceil(Math.min(x0,x1,x2)-.5)),xb=Math.min(w-1,Math.floor(Math.max(x0,x1,x2)-.5)),ya=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),yb=Math.min(h-1,Math.floor(Math.max(y0,y1,y2)-.5));
      for(Y=ya;Y<=yb;Y++)for(X=xa;X<=xb;X++){var A=((y1-y2)*(X+.5-x2)+(x2-x1)*(Y+.5-y2))/D,C=((y2-y0)*(X+.5-x2)+(x0-x2)*(Y+.5-y2))/D,E=1-A-C;if(A<0||C<0||E<0)continue;var id=Y*w+X;if(done[id]===stampN)continue;done[id]=stampN;shade(A*ux[0]+C*ux[1]+E*ux[2],A*uy[0]+C*uy[1]+E*uy[2],X,Y)}}
    stampN++;for(x=0;x<GX;x++)for(y=0;y<GY;y++){var v=x*(GY+1)+y;tri(v,v+1,v+GY+1);tri(v+1,v+GY+2,v+GY+1)}}
  var done=new Uint16Array(w*h),stampN=0;
  function off(t,dt,dy,under){return[t+dt,(under?bot(t):top(t))+dy]}
  var F0=hex(o.fin),F1=hex(o.fin2),bk=o.ramp[1][1],dors=mixc(bk,F0,.42),spotty=sp==='rainbow'||sp==='cutthroat'||sp==='golden',char=sp==='brook',white=[250,247,240],pale=o.edge?white:char?white:sp==='golden'?[250,238,206]:0,
    fk=(char?.006:sp==='brown'?.008*(1-old):.026)*(1.2-.4*old),dusk=[52,42,24];
  // tail
  fin([.856,mid(.86)-T(.86)*.96],[.856,mid(.86)+B(.86)*.96],[[.976,-.101],[.994,-.098],[.998,-.078],[.990-fk*.5,-.040],[.984-fk,.002],[.990-fk*.5,.044],[.998,.082],[.994,.101],[.976,.104]],
    {rays:19,gx:46,bow:.03,twist:2,c0:mixc(o.ramp[2][1],F0,.35),c1:mixc(F0,F1,.6),dark:dusk,darkA:sp==='brown'||char?.18:.34,spots:o.nospot?0:spotty?(o.like==='rainbow'||sp==='rainbow'||o.dense?64:46):sp==='brown'?8:0,ss:1.1,worm:char&&!o.plain,wx:11,wy:15});
  // dorsal and adipose
  fin(off(.392,0,.012),off(.522,0,.012),[off(.392,.047,-.082),off(.392,.062,-.093),off(.45,.036,-.083),off(.48,.040,-.062),off(.50,.046,-.040),off(.522,.034,-.014)],
    {rays:12,bow:.05,c0:dors,c1:mixc(dors,F1,.5),dark:dusk,darkA:.25,spots:o.nospot?0:spotty?34:sp==='brown'?20:0,ss:1.15,worm:char&&!o.plain,wx:9,wy:17,tip:o.edge?white:sp==='golden'?[250,236,190]:0,tipTo:.42});
  fin(off(.742,0,.008),off(.766,0,.008),[off(.742,.012,-.018),off(.742,.026,-.031),off(.75,.036,-.031),off(.766,.024,-.016)],{rays:4,fleshy:1,bow:.12,c0:dors,c1:sp==='brown'?hex('#c4552c'):mixc(dors,F1,.35),spots:spotty&&!o.nospot?3:0,ss:.9});
  // the fins on the far side, in shade
  fin(off(.462,0,-.012,1),off(.486,0,-.012,1),[off(.462,.026,.050,1),off(.462,.044,.056,1),off(.48,.046,.046,1),off(.486,.042,.026,1)],{skip:flat,rays:9,bow:-.05,c0:mixc(F0,[50,36,20],.42),c1:mixc(F1,[50,36,20],.38),lift:-.08});
  // anal
  fin(off(.655,0,-.012,1),off(.742,0,-.010,1),[off(.655,.026,.066,1),off(.655,.043,.077,1),off(.69,.034,.066,1),off(.72,.030,.046,1),off(.742,.026,.016,1)],{rays:11,bow:-.04,c0:mixc(F0,o.ramp[4][1],.15),c1:F1,dark:dusk,darkA:.12,edge:pale||(sp==='brown'?[246,236,212]:0),ew:sp==='brown'?.7:1});

  /* ----- The bones of the head, measured off photos of real trout. Points are [along, down from the midline]. The mouth starts level, then drops and
     runs back under the eye, and the flat upper jaw bone (up) lies over its corner ----- */
  function bend(P){var q=[],i,n=P.length*4;for(i=0;i<=n;i++)q.push(curve(P,i/n));return q}
  var jw=.0905+.020*old+(sp==='cutthroat'?.007:0),jy=.0385+.0045*old,mo=bend([[.0010,.0070],[.014,.0100],[.032,.0162],[.056,.0252],[jw,jy]]),up=bend([[.020,.0050],[.040,.0098],[.064,.0190],[jw-.004,jy-.0102],[jw+.0035,jy-.0045],[jw+.0030,jy+.0018],[jw-.004,jy+.0022]]),
    pre=bend([[.143,-.026],[.1535,-.008],[.1585,.014],[.1545,.034],[.139,.0475],[.114,.0545]]),sub=bend([[.160,.036],[.178,.0405],[.200,.0425]]),jawline=bend([[.020,.0245],[.055,.0425],[.100,.0555],[.150,.0610]]),cutline=bend([[.036,.0390],[.064,.0500],[.098,.0585],[.140,.0635]]),
    rays=[0,1,2].map(function(q){return[[.108+q*.018,.0585+q*.0028],[.134+q*.018,.0620+q*.0032],[.166+q*.013,.0625+q*.0050]]});
  /* ----- Skin, first pass: color ----- */
  var x,y,t,s,c=[0,0,0],W=w*h,al=new Float32Array(W*3),sh=new Float32Array(W),mark=new Float32Array(W),TT=new Float32Array(w),BB=new Float32Array(w),MM=new Float32Array(w),x0=Math.floor(X0),x1=Math.min(w-1,Math.ceil(px(BE+.03))),
    ss=.0046*(len<10?1.15:1),sx=ss*TL,grain=.42*clamp((sx-1.5)/2.6,0,1),red=hex(o.red?o.red:sp==='golden'?'#c9341f':sp==='rainbow'?'#c2415c':'#b9543c'),
    stripe=o.stripe!==undefined?o.stripe*(.8+.2*rich):sp==='rainbow'?.70*rich:sp==='golden'?.8:sp==='cutthroat'?.22*rich:0,sw=sp==='golden'?.16:.235,parr=[];
  for(x=x0;x<=x1;x++){t=clamp((x+.5-X0)/TL,0,.9);TT[x]=T(t)*TL;BB[x]=B(t)*TL;MM[x]=py(mid(t))}
  if(sp==='golden'||o.parr||(len<9&&!char))for(i=0;i<10;i++)parr.push([.225+i*.0655+(r()-.5)*.010,.02+(r()-.5)*.08,.0165+r()*.005,.36+r()*.1]);
  var parrA=sp==='golden'?.60:o.parr?o.parr*(1-.5*smooth(10,16,len)):.34,hd=hex(o.head);
  // where the gill cover ends, by how far down the side you are
  function gill(s){return .2085+.010*old-.040*Math.pow(s-.12,2)*(s<.12?1.25:1.5)+.0018*Math.sin(s*7)}
  // scales: which one, and where in it. Arc length round the flank keeps them from stretching near the edges
  var SC={r:0,f:0,g:0,q:0};function scale(t,s,half){var arc=Math.asin(clamp(s,-1,1))*half*.80/TL,row=arc/(ss*.60),ri=Math.floor(row),u=t/ss+(ri&1)*.5+N(t*20,arc*30)*.5,ci=Math.floor(u);SC.r=hash2(ri,ci);SC.q=hash2(ci+77,ri);SC.f=u-ci;SC.g=row-ri;return SC}
  for(x=x0;x<=x1;x++){var tp=TT[x],bt=BB[x],m=MM[x];t=clamp((x+.5-X0)/TL,0,.9);
    for(y=Math.max(0,Math.floor(m-tp-1));y<=Math.min(h-1,m+bt+1);y++){
      var dy=y+.5-m,edge=dy<0?tp+dy:bt-dy;if(edge<=-.5)continue;s=clamp(dy<0?dy/tp:dy/bt,-1,1);i=y*w+x;var yy=dy/TL,cov=clamp(edge+.5,0,1);
      // the scaled flesh runs out onto the tail in a soft, uneven curve
      if(t>.84)cov*=1-smooth(.862,.892,t+.014*s*s+(N(yy*300,3)-.5)*.014);if(cov<=0)continue;sh[i]=cov;
      var body=smooth(-.006,.006,t-gill(s)),n1=N(t*22+3,yy*30+20)*.62+N(t*54+5,yy*62+30)*.38,n3=N(t*6.5+3,s*1.6+5),Q=scale(t,s,dy<0?tp:bt),rs=(Q.r-.5)*body*grain;
      ramp(R,s+(n1-.5)*.16+(n3-.5)*.17+rs*.10,c);
      if(stripe&&!albino){var z=Math.abs(s-(-.03+.05*Math.sin(t*6)))/sw,st=stripe*Math.exp(-z*z)*(.45+.75*n1+rs*.35)*smooth(.02,.19,t)*(1-.55*smooth(.72,.86,t));c[0]+=(red[0]-c[0])*st;c[1]+=(red[1]-c[1])*st;c[2]+=(red[2]-c[2])*st}
      if(albino){var pk=.34*Math.exp(-Math.pow((s-.02)/.26,2))*(.5+n1*.7);c[0]+=(238-c[0])*pk;c[1]+=(128-c[1])*pk;c[2]+=(120-c[2])*pk}
      else if(t<.215){ // head: darker crown, warm or rosy cheek
        var ha=.55*(1-smooth(.13,.215,t))*(1-smooth(.05,.75,s))+.18*(1-smooth(.02,.09,t));c[0]+=(hd[0]-c[0])*ha;c[1]+=(hd[1]-c[1])*ha;c[2]+=(hd[2]-c[2])*ha;
        if(sp==='cutthroat'||sp==='rainbow'||sp==='golden'){var ck=Math.exp(-Math.pow((t-.168)/.042,4)-Math.pow((s-.10)/.40,4))*(sp==='golden'?.75:.58)*rich*(stripe||.35)*1.45;ck=Math.min(ck,.74)*(.30+.70*smooth(.30,.66,N(t*44+60,yy*40+8)*.45+n1*.3+N(t*120+6,yy*130+18)*.25));c[0]+=(red[0]-c[0])*ck;c[1]+=(red[1]-c[1])*ck;c[2]+=(red[2]-c[2])*ck}
        else if(sp==='brown'){var cb=.35*Math.exp(-Math.pow((t-.165)/.03,2)-Math.pow((s-.25)/.4,2));c[0]+=(206-c[0])*cb;c[1]+=(160-c[1])*cb;c[2]+=(70-c[2])*cb}
        // the lower jaw is pale, whitest at the edge of the mouth
        if(t<jw+.03){var ym=mouthY(t),jp=smooth(-.001,.0025,yy-ym)*(1-smooth(jw-.012,jw+.028,t))*(char?.80:.34)*(.72+.5*N(t*60+2,yy*70+9)),jd=.55*Math.exp(-Math.max(0,yy-ym)/.0045)*(char?1:.35);c[0]+=((char?206:224)-c[0])*jp;c[1]+=((char?200:216)-c[1])*jp;c[2]+=((char?184:198)-c[2])*jp;if(yy>ym-.001){jd*=smooth(.004,.03,t)*(1-smooth(jw-.006,jw+.006,t));c[0]*=1-jd*.7;c[1]*=1-jd*.7;c[2]*=1-jd*.68}}}
      if(!albino)for(k=0;k<parr.length;k++){var pm=parr[k],e=Math.pow((t-pm[0])/pm[2],2)+Math.pow((s-pm[1])/pm[3],2);if(e<1.8){var pa=parrA*(1-smooth(.4,1.7,e+(n1-.5)*.7));c[0]+=(72-c[0])*pa;c[1]+=(72-c[1])*pa;c[2]+=(84-c[2])*pa}}
      if(tiger&&!albino&&t>.05){var ty=yy*150,tw=N(t*128+N(t*74,ty*.7)*3,ty+N(t*84+9,ty*.7)*3),ta=smooth(.46,.60,tw)*(1-smooth(.35,.80,s))*.50*smooth(.05,.2,t),tk=(1-smooth(.34,.50,tw))*(1-smooth(.4,.8,s))*.36*smooth(.05,.13,t);c[0]+=(226-c[0])*ta;c[1]+=(192-c[1])*ta;c[2]+=(120-c[2])*ta;c[0]*=1-tk;c[1]*=1-tk;c[2]*=1-tk;mark[i]=Math.min(1,(ta+tk)*1.8)}
      else if(char&&!o.plain&&!albino&&t>.03){var wy=yy*150,wv=N(t*190+N(t*110,wy*.8)*3,wy*1.7+N(t*120+9,wy*.8)*3),wa=smooth(.50,.60,wv)*smooth(-.10,-.36,s)*.60*smooth(.11,.25,t);c[0]+=(158-c[0])*wa;c[1]+=(160-c[1])*wa;c[2]+=(94-c[2])*wa;mark[i]=Math.min(1,wa*1.7)}
      var b0=pie?bare(t,yy):0;if(b0){c[0]+=(246-c[0])*b0;c[1]+=(234-14*n1-c[1])*b0;c[2]+=(224-20*n1-c[2])*b0}
      // every scale a slightly different shade
      var v=1+rs*.11+(n1-.5)*.10;al[i*3]=c[0]*v;al[i*3+1]=c[1]*v;al[i*3+2]=c[2]*v*(1+(Q.q-.5)*.07*body*grain)}}

  /* ----- Spots: ragged where they cross scales, and squeezed where the body curves away ----- */
  function P(t,s){return[px(t),py(mid(t))+(s<0?s*T(t):s*B(t))*TL]}
  function spot(t,s,rad,core,halo,ha,soft){var p=P(t,s),sq=Math.max(.42,Math.sqrt(1-s*s*.92)),q=rad*(halo?2.2:1.35)+1.5,ph=r()*6,wob=.07+r()*.13,el=.86+r()*.3,X,Y;if(bare((p[0]-X0)/TL,(p[1]-CY)/TL)>.4)return;
    for(Y=Math.floor(p[1]-q*sq);Y<=p[1]+q*sq;Y++)for(X=Math.floor(p[0]-q);X<=p[0]+q;X++){if(X<0||Y<0||X>=w||Y>=h)continue;var j=Y*w+X;if(sh[j]<=0)continue;
      var dx=(X+.5-p[0])/el,dy=(Y+.5-p[1])/sq,di=Math.hypot(dx,dy),an=Math.atan2(dy,dx),e=di/(rad*(1+wob*Math.sin(an*2+ph)+wob*.6*Math.sin(an*3+ph*2)+wob*.4*Math.sin(an*5+ph)))+(N(X/sx*(flat?.95:1.7)+5,Y/sx*(flat?.95:1.7))-.5)*(flat?.62:.34)*Math.max(grain,.4),f=.7/Math.max(rad,.8)+(soft||.14),ca=1-smooth(1-f,1+f*.8,e),hb=halo?(1-smooth(flat?.9:1.25,flat?2.3:2.0,e))*ha*(flat?.62:1)*(1-ca):0;j*=3;
      mark[j/3]=Math.max(mark[j/3],ca,Math.min(1,hb*1.6));if(hb>0)for(k=0;k<3;k++)al[j+k]+=(halo[k]-al[j+k])*hb;if(ca>0){ca*=.94-.16*N(X*.7/sx+9,Y*.7/sx);for(k=0;k<3;k++)al[j+k]+=(core[k]-al[j+k])*ca}}}
  var used=[],sc=TL/960;function scatter(n,gap,where,put){for(var a=0,b=0;a<n&&b<n*16;b++){var t=.03+r()*.83,s=-.95+r()*1.75;if(r()>where(t,s))continue;var p=P(t,s),ok=used.every(function(q){return Math.hypot(q[0]-p[0],q[1]-p[1])>(gap+q[2])*sc});if(!ok)continue;used.push([p[0],p[1],gap*.5]);put(t,s);a++}}
  var ink=[27,21,14],face=function(t,s){return t<.095?(s<-.45?.35:0):t<.205&&s>.3?0:1};
  if(!albino){
    if(sp==='brown'){
      scatter(Math.round(9+r()*9),17,function(t,s){return t>.23&&Math.abs(s-.10)<.36?.9:0},function(t,s){spot(t,s,sc*(3.6+r()*2),[186,50,28],[228,214,178],.75,.24)});
      scatter(Math.round(54+r()*40),11,function(t,s){return face(t,s)*(s<.40?1:.10)*(t<.21?.8:1-.55*t)},function(t,s){spot(t,s,sc*(3.6+r()*r()*5)*(1-.3*t)*(t<.2?.8:1),ink,[222,198,142],.55,.2)})}
    if(sp==='rainbow')scatter(o.sil===1?170:250,3.6,function(t,s){return face(t,s)*(s<-.02?1:s<.35?.30:.02)*(t<.2?.5:.7+.5*t)},function(t,s){spot(t,s,sc*(1.5+r()*r()*2.4),ink,0,0,.34)});
    if(o.dense)scatter(200,5.4,function(t,s){return face(t,s)*(s<.7?1:.2)*(t<.2?.8:1)},function(t,s){spot(t,s,sc*(2+r()*2),ink,0,0,.24)});
    else if(o.even)scatter(92,10,function(t,s){return face(t,s)*(s<.62?1:.1)*(t<.2?.6:1)},function(t,s){spot(t,s,sc*(2.7+r()*1.8),ink,0,0,.2)});
    else if(o.fine)scatter(260,3.6,function(t,s){return face(t,s)*(s<-.05?1:s<.15?.25:0)*(t<.2?.7:1)},function(t,s){spot(t,s,sc*(1.4+r()*1.4),ink,0,0,.32)});
    else if(o.bigspot)scatter(58,8,function(t,s){return face(t,s)*Math.pow(t*1.15,2)*(s<.5?1.3:.2)},function(t,s){spot(t,s,sc*(4+r()*3),ink,0,0,.17)});
    else if(sp==='cutthroat')scatter(112,6,function(t,s){return face(t,s)*Math.pow(t*1.15,1.8)*(s<.5?1.25:.25)},function(t,s){spot(t,s,sc*(2.5+r()*2.5),ink,0,0,.2)});
    if(sp==='golden')scatter(48,5.5,function(t,s){return t>.38&&s<-.08?Math.pow(t*1.15,3.2)*1.5:0},function(t,s){spot(t,s,sc*(2.3+r()*1.9),ink,0,0,.22)});
    if(o.plain)scatter(80,8,function(t,s){return t>.21&&s>-.80&&s<.40?1:0},function(t,s){spot(t,s,sc*(2+r()*2.3),r()<.45?[224,142,116]:[226,212,176],0,0,.5)});
    else if(char&&!tiger){
      scatter(58,8,function(t,s){return t>.21&&s>-.46&&s<.42?1:0},function(t,s){spot(t,s,sc*(2.3+r()*2.7),[196,184,112],0,0,.55)});
      scatter(14,13,function(t,s){return t>.23&&Math.abs(s-.05)<.34?1:0},function(t,s){spot(t,s,sc*(2.1+r()*1.2),[204,42,40],[106,130,170],.85,.3)})}}

  if(!albino)scatter(char?54:sp==='brown'?14:22,char?2.4:7,function(t,s){return t<.2&&t>.018&&s<.1?1-smooth(-.5,.1,s)*.85:0},function(t,s){spot(t,s,sc*(char?.9+r()*1.2:1.5+r()*1.3),char?[24,34,26]:ink,0,0,char?.6:.26)});

  function dl(L,t,y){var b=1e9,sg=0,i,f,at=0;for(i=0;i<L.length-1;i++){var ax=L[i][0],ay=L[i][1],bx=L[i+1][0]-ax,by=L[i+1][1]-ay,q=clamp(((t-ax)*bx+(y-ay)*by)/(bx*bx+by*by),0,1),dx=t-ax-bx*q,dy=y-ay-by*q,e=dx*dx+dy*dy;if(e<b){b=e;sg=bx*dy-by*dx;at=(i+q)/(L.length-1)}}DL.d=Math.sqrt(b);DL.s=sg;DL.at=at;return DL}
  var DL={d:0,s:0,at:0},lw=Math.max(.0011,.55/TL);
  // eye
  var ex=.0770+.004*old,ey=mid(.074)-.0118-.002*old,er=.0138*(1.30-.30*smooth(6,20,len));

  /* ----- Second and third pass: shape, then light ----- */
  var specC=albino?[255,246,236]:sil>.5?[240,248,255]:[255,248,230],slash=o.slash?o.slash.match(/[\d.]+/g).map(Number):sp==='cutthroat'?[206,48,28,.92]:0;
  for(x=x0;x<=x1;x++){tp=TT[x];bt=BB[x];m=MM[x];t=clamp((x+.5-X0)/TL,0,.9);var slope=(T(t+.012)-T(Math.max(0,t-.006)))/.018,slopeB=(B(t+.012)-B(Math.max(0,t-.006)))/.018;
    for(y=Math.max(0,Math.floor(m-tp-1));y<=Math.min(h-1,m+bt+1);y++){i=y*w+x;if(sh[i]<=0)continue;dy=y+.5-m;s=clamp(dy<0?dy/tp:dy/bt,-1,1);yy=dy/TL;var ge=gill(s),on=t-ge,body=smooth(-.002,.004,on),a0=al[i*3],a1=al[i*3+1],a2=al[i*3+2],
        pw=1.32+.75*(1-smooth(.1,.24,t)),ny=(s<0?-1:1)*Math.pow(Math.abs(s),pw)*.985,nx=-(s<0?slope:slopeB)*.55*(.35+Math.abs(s)),nx0=nx,ny0=ny,occ=1,gloss=1,f1=N(t*130+7,yy*140+40),add=0;
      if(body>0){Q=scale(t,s,dy<0?tp:bt);var fd=grain*body*(1-.5*smooth(.80,.88,t)),rim=smooth(.50,.95,Q.f+2.0*Math.pow(Q.g-.5,2))*(1-smooth(.96,1.35,Q.f+2.0*Math.pow(Q.g-.5,2))); // each scale tips up toward its back edge, then drops off into shadow
        var fl=.55+.45*N(t*13+44,yy*22+13);nx+=((Q.f-.45)*.34-rim*.40+(Q.r-.5)*.20)*fd*fl;ny+=((Q.g-.5)*.10*rim+(Q.q-.5)*.12)*fd*fl;occ*=1-rim*.13*fd*fl;
        var ll=Math.abs(yy+T(t)*.09*(1-t))/lw*.5;if(t<.86&&ll<1.6)occ*=1-.24*(1-ll/1.6)*(.6+.4*Math.cos(t/ss*3.14))}
      else{var hn=N(t*70+3,yy*80+9),h2=N(t*34+15,yy*38+7);nx+=(f1-.5)*.17;ny+=(hn-.5)*.26;var h3=N(t*330+3,yy*360+11);nx+=(h3-.5)*.10;ny+=(N(t*300+31,yy*330+5)-.5)*.10;gloss=.42+.25*h2;var mo2=1+(h2-.5)*.34*(1-smooth(.1,.7,s)*.6)+(f1-.5)*.16+(h3-.5)*.14,qx=t*.8+yy*.6,qy=yy*.8-t*.6,fr=smooth(.52,.78,N(qx*170+90+h2*1.6,qy*170+12+hn*1.4)*.5+N(qx*390+7,qy*390+31)*.25+h2*.25)*(1-smooth(-.1,.5,s))*(albino?0:.24);mo2*=1-fr;a0*=mo2;a1*=mo2;a2*=mo2*(1+(hn-.5)*.10);}
      // gill cover: thick rounded edge, its thin pale skirt, and the dark gap behind
      if(on>-lw&&on<.022&&s>-.62)occ*=1-.62*Math.exp(-Math.max(0,on)/.0042)*smooth(-lw,lw*.8,on)*smooth(-.62,-.35,s);
      if(on<=0&&on>-.016&&s>-.62){var ge1=smooth(-.62,-.3,s);nx+=.55*Math.exp(on/.0045)*ge1;add+=9*Math.exp(-Math.pow((on+.0022)/.0016,2))*ge1}
      if(t<.225){
        dl(pre,t,yy);if(DL.d<.014){var ez=smooth(0,lw*1.3,DL.d);if(DL.s<0)nx+=.42*Math.exp(-DL.d/.0040)*ez;else occ*=1-.30*Math.exp(-DL.d/.0032)*ez}
        dl(sub,t,yy);if(DL.d<.007&&on<0)occ*=1-.26*Math.exp(-DL.d/.0014);
        // the socket: a soft dip in front of and above the eye, a low ridge of bone behind and under it
        var od=Math.hypot(t-ex,yy-ey)/er;if(od<2.6){var oa=Math.atan2(yy-ey,t-ex),oz=smooth(.95,1.15,od);occ*=1-.20*Math.exp(-Math.pow((od-1.12)/.22,2))*(yy<ey?1:.55);nx+=Math.cos(oa)*.20*oz*Math.exp(-Math.pow((od-1.55)/.35,2));ny+=Math.sin(oa)*.26*oz*Math.exp(-Math.pow((od-1.55)/.35,2))}
        if(s>.45)for(k=0;k<3;k++){dl(rays[k],t,yy);if(DL.d<.005){occ*=1-.24*Math.exp(-DL.d/.0010);ny+=.12*Math.exp(-DL.d/.0018)*(DL.s>0?-1:1)}}
        dl(jawline,t,yy);if(DL.d<.009)occ*=1-.26*Math.exp(-DL.d/.0018);
          // the cut that names a cutthroat: a bright stroke in the fold under the jaw, thickest in the middle
          if(slash&&!albino){dl(cutline,t,yy);var sw0=.0078*Math.pow(Math.sin(clamp(DL.at,0,1)*PI),.6)*(.88+.24*N(t*90,yy*60)),sl=1-smooth(sw0*.45,sw0*1.12,DL.d);if(DL.at>0&&DL.at<1&&sl>0){sl*=Math.min(1,slash[3]*1.06);a0+=(slash[0]-a0)*sl;a1+=(slash[1]-a1)*sl;a2+=(slash[2]-a2)*sl;occ=lerp1(occ,1.06,sl*.8)}}
        if(t<jw+.02){dl(up,t,yy);var inP=DL.s>0,ud=DL.d,ut=DL.at;dl(mo,t,yy);var md=DL.d,ms=DL.s,ma=DL.at;
          // the jaw bone: a thin flat plate, lit along its top edge, its own shade falling just behind it
          if(ud<.012){ez=smooth(0,lw*1.5,ud)*smooth(0,.30,ut)*(1-smooth(.80,.92,ut));if(inP){var pl=Math.exp(-ud/.0045)*ez;ny-=.16*pl;nx-=.05*pl;var li=.13*pl;a0+=(228-a0)*li;a1+=(222-a1)*li;a2+=(204-a2)*li}else occ*=1-.30*ez*Math.exp(-ud/.0022)}
          // the mouth itself is a shadow, hairline at the snout and deeper toward the corner, not a drawn line
          if(md<.012){var mg=lw*.55+.0014*smooth(.25,.85,ma)*(1-smooth(.95,1,ma)*.6),gap=(1-smooth(mg*.45,mg*1.5,md))*(.72+.18*smooth(.1,.7,ma))*(1-.75*smooth(.90,1,ma));a0+=(34-a0)*gap;a1+=(24-a1)*gap;a2+=(19-a2)*gap;if(gap>.4)gloss=.15;
            if(ms>0){occ*=1-.26*Math.exp(-md/.0035)*(1-smooth(.96,1,ma)*.6);ny-=.30*Math.exp(-Math.pow((md-.0050)/.0028,2))}else occ*=1-.10*Math.exp(-md/.0016)}}
        // nostril: one small dark slot with a pale flap of skin across it
        var nt=(t-.0400)/.0040,nn=(yy+.0165+.0010*old)/.0027,nd=Math.hypot(nt,nn);if(nd<2.4){occ*=1-.62*(1-smooth(.45,1.15,nd))*(1-.35*smooth(.1,.6,nt));add+=9*Math.exp(-Math.pow((nd-1.45)/.32,2))*(nn<0?1:.4)}
        if(t<.2&&s<.2&&f1>.80&&!albino)occ*=1-.10*smooth(.80,.88,f1)}
      // shade under each near fin, where it meets the flank
      if(flat){var fl2=(.97+clamp((nx-nx0)*KEY[0]+(ny-ny0)*KEY[1],-.28,.28)*.95)*occ;over(i*4,clamp(a0*fl2+add*.6,0,255),clamp(a1*fl2+add*.6,0,255),clamp(a2*fl2+add*.5,0,255),sh[i]);continue}
      var pe=Math.hypot((t-.222)/1.6,yy-.046)/.020;if(pe<1&&on>0)occ*=1-.34*(1-pe);var pv=Math.hypot((t-.484)/1.5,yy-B(.484)*.9)/.018;if(pv<1)occ*=1-.25*(1-pv);
      if(t>.225&&t<.34){var under=yy-(.052+(t-.225)*.34);if(under>0&&under<.018)occ*=1-.24*(1-under/.018)*smooth(.225,.25,t)*(1-smooth(.30,.34,t))}
      var nz=1-nx*nx*.6-ny*ny;nz=Math.sqrt(Math.max(.02,nz));var nl=1/Math.hypot(nx,ny,nz);nx*=nl;ny*=nl;nz*=nl;
      var dif=nx*KEY[0]+ny*KEY[1]+nz*KEY[2],wrap=Math.max(0,(dif+.32)/1.32),sky=.5-.5*ny,bounce=Math.max(0,ny)*.50,lit=(.34+.30*sky+.62*wrap+bounce)*occ;
      lit*=1-.26*smooth(.86,1,Math.abs(s))*(s>0?.9:.8);
      var hv=Math.max(0,nx*HALF[0]+ny*HALF[1]+nz*HALF[2]),wet=.80+.4*N(t*9+30,yy*14+60),spc=(Math.pow(hv,70)*.50*wet+Math.pow(hv,16)*.13)*(gloss*(.75+.55*sil))*occ,
        // the sky, mirrored along the shoulder
        sk=Math.exp(-Math.pow((ny+.80)/.10,2))*.13*(.4+sil)*(.5+wet*.5)*smooth(.10,.24,t)*occ,flash=body*grain*sil*(Q.q>.86?(Q.q-.86)*2.6:0)*wrap*(1-Math.pow(Math.abs(s),3));
      spc=Math.min(.9,(spc+sk+flash*.5)*(1-.6*mark[i]));var lum=(a0+a1+a2)/3,sat=1.05;a0=Math.max(0,lum+(a0-lum)*sat);a1=Math.max(0,lum+(a1-lum)*sat);a2=Math.max(0,lum+(a2-lum)*sat);lit=lit<.9?lit*(.80+.222*lit):lit;
      // laid on in planes with a loaded brush, like the boulders, then drawn round with a dark line that's heaviest underneath
      var pq=lit*6+(N(t*16+9,yy*44+3)-.5)*1.5,pf=Math.floor(pq);lit+=((pf+smooth(.3,.7,pq-pf))/6-lit)*.22;lit=.80+(lit-.80)*1.14;
      var ink0=1-smooth(.0008,.0050+.0022*Math.max(0,s),(dy<0?tp+dy:bt-dy)/TL);lit*=1-ink0*(albino?.28:.52)*(1-smooth(.84,.87,t));spc*=1-ink0;if(sil>.5&&!albino){var ir=(N(t*11+80,yy*24+9)-.5)*body*(sil-.3)*.16;a0*=1+ir;a2*=1-ir*.9}
      j=i*4;over(j,clamp(a0*lit*(1-spc)+specC[0]*spc+add,0,255),clamp(a1*lit*(1-spc)+specC[1]*spc+add,0,255),clamp(a2*lit*(1-spc)+specC[2]*spc+add*.8,0,255),sh[i])}}

  if(!flat)brush(d,w,h,Math.max(1,Math.round(w/520)),sh,mark); // up close it's skin, not paint

  /* ----- Eye: flat, set flush in the skull. A dull, smoky iris, a thin bright ring round a pupil that comes to a slight point in front ----- */
  var ir0=albino?hex('#eaa49b'):mixc(hex(o.iris),[128,124,98],.42),R1=er*1.3*TL,cx=px(ex),cy=py(ey);
  for(y=Math.floor(cy-R1);y<=cy+R1;y++)for(x=Math.floor(cx-R1);x<=cx+R1;x++){var ux=(x+.5-cx)/(er*TL),uy=(y+.5-cy)/(er*TL),q=Math.hypot(ux,uy*1.04),aa=1.1/(er*TL);if(q>1.3)continue;j=(y*w+x)*4;
    if(q>.96)over(j,albino?150:20,albino?96:17,albino?74:12,Math.exp(-Math.pow((q-1.02)/.075,2))*(uy<.1?.62:.30));
    if(q<1+aa){var an=Math.atan2(uy,ux),mot=N(an*5+20,q*4)*.6+N(an*13+50,q*7)*.4,crown=smooth(-.05,-.85,uy),shade2=(.78+.42*mot)*(1-.52*crown)*(1-.34*smooth(.70,1,q)),c2=ir0.map(function(z){return z*shade2});
      if(!albino)c2=mixc(c2,mixc(hd,[20,18,12],.35),.34*smooth(.45,.70,mot)+.30*crown); // dark flecks spread down from the top of the iris
      var pd=Math.hypot(ux/(ux<0?.50+.09*Math.exp(-uy*uy*26):.49),uy/.49),ring=Math.exp(-Math.pow((pd-1.12)/.085,2))*.62,pu=1-smooth(1-aa*2,1+aa*2,pd);
      c2=mixc(c2,mixc(hex(o.iris),[244,226,168],.55),albino?0:ring);c2=mixc(c2,albino?[168,26,38]:[10,11,13],pu);
      // a wet surface over all of it: a dim sheet of sky and one small glint
      var glow=.15*smooth(.0,.9,-uy)*(1-smooth(.75,1,q))*(1+pu*.5),win=(1-smooth(.55,1.25,Math.hypot((ux+.20)/.13,(uy+.30)/.085)))*.80;
      c2=mixc(c2,[176,196,206],glow);c2=mixc(c2,[238,244,246],win);over(j,c2[0],c2[1],c2[2],1-smooth(1-aa,1+aa,q))}}
  // the dark band through an Apache trout's eye
  if(o.mask&&!albino)[-1,1].forEach(function(q){var mx=cx+q*er*TL*.80,rr=er*TL*.26;for(y=Math.floor(cy-rr*2);y<=cy+rr*2;y++)for(x=Math.floor(mx-rr*2);x<=mx+rr*2;x++)over((y*w+x)*4,10,9,9,1-smooth(.75,1.25,Math.hypot(x+.5-mx,y+.5-cy)/rr))});

  /* ----- Near fins, over the body ----- */
  if(flat){g.putImageData(im,0,0);d.fill(0)}
  fin(off(.474,0,-.016,1),off(.500,0,-.014,1),[off(.474,.026,.055,1),off(.474,.045,.064,1),off(.494,.048,.054,1),off(.50,.046,.030,1)],{rays:9,bow:-.05,c0:mixc(F0,o.ramp[4][1],.2),c1:F1,dark:dusk,darkA:.10,edge:pale});
  fin([.2145,.034],[.2235,.056],[[.316,.0600],[.338,.0745],[.335,.0865],[.312,.0915],[.276,.0855]],{rays:13,bow:.05,c0:mixc(F0,o.ramp[4][1],.28),c1:F1,dark:dusk,darkA:.12,alpha:.96,edge:char||o.edge?white:0,ew:char?.75:.5});
  g.putImageData(im,0,flat?h:0);return cv}
// The outline of one fish: how far the back and belly are above the middle at each point along it, as shares of its length
function shape(seed,len,fat){var r=S.rng(seed^0x9e37);fat=fat||(.94+r()*.11)*(.90+.19*smooth(8,20,len||12));function f(K,t){return prof(K,t)*(.65+.35*fat+(fat-1)*.65*smooth(.10,.34,t))}function mid(t){return .004-.0075*Math.sin(t*3.3)}
  return{top:function(t){return f(KT,t)-mid(t)},bot:function(t){return-f(KB,t)-mid(t)}}}

/* Brushwork. Each pixel looks at the four squares it's a corner of and takes most of its color from the calmest one, which gathers fine grain
   into dabs but leaves edges sharp. Runs once, in place; see-through pixels count for less. */
function brush(d,w,h,R,body,mark){ // body: where to paint, mark: spots and squiggles to leave crisp
  var W=w+1,n=W*(h+1),A=new Float64Array(n),L=new Float64Array(n),Q=new Float64Array(n),C=[new Float64Array(n),new Float64Array(n),new Float64Array(n)],x,y,k;
  for(y=0;y<h;y++){var sa=0,sl=0,sq=0,s0=0,s1=0,s2=0;for(x=0;x<w;x++){var i=(y*w+x)*4,a=d[i+3]/255;if(a){var l=(d[i]*3+d[i+1]*5+d[i+2]*2)/10;sa+=a;sl+=l*a;sq+=l*l*a;s0+=d[i]*a;s1+=d[i+1]*a;s2+=d[i+2]*a}
    var o=(y+1)*W+x+1,u=o-W;A[o]=A[u]+sa;L[o]=L[u]+sl;Q[o]=Q[u]+sq;C[0][o]=C[0][u]+s0;C[1][o]=C[1][u]+s1;C[2][o]=C[2][u]+s2}}
  for(y=0;y<h;y++)for(x=0;x<w;x++){i=(y*w+x)*4;var keep=1-mark[y*w+x];if(body[y*w+x]<=0||keep<=0)continue;var tw=0,r=0,g=0,b=0;
    for(k=0;k<4;k++){var x0=Math.max(0,k&1?x:x-R),x1=Math.min(w,(k&1?x+R:x)+1),y0=Math.max(0,k&2?y:y-R),y1=Math.min(h,(k&2?y+R:y)+1),p=y0*W+x0,q=y0*W+x1,m=y1*W+x0,e=y1*W+x1,S0=A[e]-A[q]-A[m]+A[p];if(S0<.01)continue;
      var mu=(L[e]-L[q]-L[m]+L[p])/S0,v=Math.max(0,(Q[e]-Q[q]-Q[m]+Q[p])/S0-mu*mu),wt=1/Math.pow(6+v,2.5);tw+=wt;wt/=S0;r+=(C[0][e]-C[0][q]-C[0][m]+C[0][p])*wt;g+=(C[1][e]-C[1][q]-C[1][m]+C[1][p])*wt;b+=(C[2][e]-C[2][q]-C[2][m]+C[2][p])*wt}
    if(tw){keep*=.9;d[i]+=(r/tw-d[i])*keep;d[i+1]+=(g/tw-d[i+1])*keep;d[i+2]+=(b/tw-d[i+2])*keep}}}

/* Same fish, same size: paint once */
var cache={},order=[];
function skin(sp,seed,morph,len){var w=400,p=draw(w,sp,seed,morph,len),c=document.createElement('canvas'),g,i,TL=w*.955;c.width=160;c.height=64;g=c.getContext('2d');
  for(i=0;i<160;i++){var t=(.012+i/160*.965)*BE,x=w*.022+t*TL,a=prof(KT,t)*TL*.93,b=prof(KB,t)*TL*.91,y=w*.4*.505-Math.sin(t*3.3)*TL*.0075+TL*.004;g.drawImage(p,x,y-a,1.5,a+b,i,32,1.2,32);g.save();g.translate(0,32);g.scale(1,-1);g.drawImage(p,x,y-a,1.5,a+b,i,0,1.2,32);g.restore()}p.width=p.height=0;return c}
function girth(t){return prof(KW,clamp(t,0,1)*BE)/BE}
/* Bend a painted trout along its spine, so it curls like something alive. The picture is cut into thin upright slices, laid along a curve and drawn into g around
   the middle of the fish. L: its length, bend: how far head and tail curl the same way, ph and amp: the wave of a tail beat. The landing and the logbook both use this. */
function bent(g,img,L,bend,ph,amp){var w=img.width,h=img.height,TL=w*.955,X0=w*.022,CY=h*.505,N=72,i,t,a,x=0,y=0,X=[],Y=[],A=[],t0=-.023,t1=1.024,d=(t1-t0)/N,k=L/TL,ci=Math.round((.42-t0)/d),sw=d*TL;
  for(i=0;i<=N;i++){t=t0+i*d;a=bend*(t-.42)*1.9+amp*Math.pow(Math.max(0,t),1.6)*Math.sin(ph-t*4.6);A.push(a);X.push(x);Y.push(y);x+=Math.cos(a)*d;y+=Math.sin(a)*d}
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  for(i=0;i<N;i++){a=(A[i]+A[i+1])/2;var sx=X0+(t0+i*d)*TL,o=Math.min(1.2/k,sw*.3),l=Math.max(0,sx-o*.5),r=Math.min(w,sx+sw+o);if(r<=l)continue;
    g.save();g.translate((X[i]-X[ci])*L,(Y[i]-Y[ci])*L);g.rotate(a);g.drawImage(img,l,0,r-l,h,(l-sx)*k,-CY*k,(r-l)*k,h*k);g.restore()}}
var CURL=.13,TIP=-.045; // how it hangs, on the landing screen and in the logbook
/* For the logbook. at: the id of a river to show it on (views/, set behind the picture by trout()); a ! in front means it's not caught yet, so only its shape shows */
var TALL=.56;
function plated(w,sp,seed,morph,len,at){if(!at)return paint(w,sp,seed,morph,len);
  var p=paint(Math.max(620,w),sp,seed,morph,len),c=document.createElement('canvas'),g,h=Math.round(w*TALL);c.width=w;c.height=h;g=c.getContext('2d');g.translate(w*.431,h*.50);g.rotate(TIP);bent(g,p,w*.86,CURL,1,.05);
  if(at.charAt(0)==='!'){g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-in';g.fillStyle='rgba(8,24,30,.88)';g.fillRect(0,0,w,h)}p.width=p.height=0;return c}
function keep(k,u){if(!cache[k]){cache[k]=u;order.push(k);if(order.length>90)delete cache[order.shift()]}return cache[k]}
function url(w,sp,seed,morph,len,at){var k=[w,sp,seed,morph||'',len,at||''].join();return cache[k]||keep(k,plated(w,sp,seed,morph,len,at).toDataURL())}
var BLANK='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',todo=[],busy=0;
function trout(sp,seed,opts){opts=opts||{};var w=opts.w||300,a=[w,sp,seed,opts.morph||'',opts.len,opts.at||''],wait=opts.lazy&&!cache[a.join()];if(wait){todo.push(a);if(!busy){busy=1;setTimeout(paintNext,30)}}
  var id=(opts.at||'').replace('!',''),dim=id&&opts.at!==id?'linear-gradient(rgba(18,52,62,.62),rgba(18,52,62,.62)),':'';
  return'<img class="tr"'+(id?' style="background-image:'+dim+'url(views/'+id+'.webp?v=3)"':'')+(wait?' data-tr="'+a.join()+'"':'')+' src="'+(wait?BLANK:url.apply(0,a))+'" width="'+w+'" height="'+Math.round(w*(opts.at?TALL:.4))+'" alt="'+(opts.morph?opts.morph.charAt(0).toUpperCase()+opts.morph.slice(1)+' ':'')+(opts.morph?low(sp):SP[sp].name)+'">'}
/* The logbook's pictures are painted one at a time in a worker, so the tabs answer right away while they fill in. If a phone can't do that, or the
   worker trips on something, they're painted here instead. */
var painter=null,onDone=null;
function startPainter(){if(painter!==null)return;painter=false;
  try{if(!root.OffscreenCanvas||!root.Worker||!OffscreenCanvas.prototype.convertToBlob||!new OffscreenCanvas(1,1).getContext('2d'))return;
    var files=['sim','fishart'].map(function(n){return document.querySelector('script[src^="'+n+'.js"]').src});
    var code='self.window=self;self.document={createElement:function(){return new OffscreenCanvas(1,1)}};importScripts.apply(self,'+JSON.stringify(files)+');onmessage=function(e){var a=e.data;new Promise(function(ok){ok(Fish.plated.apply(null,a).convertToBlob({type:"image/png"}))}).then(function(b){postMessage(b)},function(){postMessage(null)})}';
    painter=new Worker(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));
    painter.onmessage=function(e){var f=onDone;onDone=null;if(f)f(e.data)};
    painter.onerror=function(){painter=false;var f=onDone;onDone=null;if(f)f(null)}}catch(e){painter=false}}
function paintNext(){var a=todo.shift();while(a&&!document.querySelector('[data-tr="'+a.join()+'"]'))a=todo.shift();if(!a){busy=0;return}
  var k=a.join();function show(u){document.querySelectorAll('[data-tr="'+k+'"]').forEach(function(e){e.src=u;e.removeAttribute('data-tr')});setTimeout(paintNext,8)}
  startPainter();if(cache[k]||!painter){show(url.apply(0,a));return}
  onDone=function(b){show(b?keep(k,URL.createObjectURL(b)):url.apply(0,a))};painter.postMessage(a)}
function low(sp){return SP[sp].low||SP[sp].name.toLowerCase()}
root.Fish={pied:function(seed){var N=noiseMaker(seed+11);return function(x,y){return pied(N,x,y)}},shape:shape,shine:function(sp){var o=SP[sp];return o.sil!==undefined?o.sil:SIL[o.like||sp]},skin:skin,girth:girth,low:low,paint:paint,plated:plated,trout:trout,bent:bent,CURL:CURL,TIP:TIP,SP:SP,noise:noiseMaker};
})(this);
