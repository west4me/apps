/* Dead Drift: trout portraits, painted pixel by pixel on a canvas.
   Every fish is built from its seed, so the one in the logbook is the one you caught. */
(function(root){
'use strict';
var S=root.Sim;
function hex(h){return[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)]}
function clamp(x,a,b){return x<a?a:x>b?b:x}
function smooth(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}

/* Value noise, 0 to 1 */
function noiseMaker(seed){var r=S.rng(seed),T=new Float32Array(4096),i;for(i=0;i<4096;i++)T[i]=r();
  return function(x,y){var xi=Math.floor(x),yi=Math.floor(y),a=x-xi,b=y-yi;a=a*a*(3-2*a);b=b*b*(3-2*b);
    var p=(yi&63)*64,q=((yi+1)&63)*64,l=xi&63,m=(xi+1)&63;return (T[p+l]*(1-a)+T[p+m]*a)*(1-b)+(T[q+l]*(1-a)+T[q+m]*a)*b}}

/* Body outline, as half-depths above and below the midline in body lengths, snout to tail */
var KX=[0,.012,.04,.08,.14,.22,.32,.43,.55,.67,.78,.88,.95,1],
    KT=[.004,.020,.040,.058,.078,.097,.111,.115,.106,.086,.063,.047,.043,.046],
    KB=[.004,.018,.034,.050,.072,.095,.113,.118,.110,.086,.058,.043,.040,.044];
function prof(K,t){var i=0;while(i<KX.length-2&&KX[i+1]<t)i++;var a=clamp((t-KX[i])/(KX[i+1]-KX[i]),0,1),
  p0=K[Math.max(0,i-1)],p1=K[i],p2=K[i+1],p3=K[Math.min(K.length-1,i+2)];
  if(i===0)return p1+(p2-p1)*Math.sqrt(a);
  return .5*((2*p1)+(-p0+p2)*a+(2*p0-5*p1+4*p2-p3)*a*a+(-p0+3*p1-3*p2+p3)*a*a*a)}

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

/* One portrait. w is the width in pixels; the height is 0.4 of it. */
function paint(w,sp,seed,morph,len){
  var o=SP[sp],kind=sp,tiger=sp==='tiger';sp=o.like||sp;var h=Math.round(w*.4),cv=document.createElement('canvas');cv.width=w;cv.height=h;
  var g=cv.getContext('2d'),r=S.rng(seed^0x9e37),N=noiseMaker(seed+11),BL=w*.815,X0=w*.022,CY=h*.5;
  len=len||12;
  var fat=(.93+r()*.12)*(.9+.2*smooth(8,20,len)),old=smooth(15,22,len),rich=.75+r()*.5,albino=morph==='albino',pie=morph==='piebald',R=albino?PALE:o.ramp,i,k;
  var T=function(t){return prof(KT,t)*fat*BL},B=function(t){return prof(KB,t)*fat*BL},mid=function(t){return CY-Math.sin(t*3.1)*BL*.006+BL*.004};
  function P(t,s){var m=mid(t);return[X0+t*BL,m+(s<0?s*T(t):s*B(t))]}
  // Where a piebald has lost its pigment
  function bare(px,py){if(!pie)return 0;var q=N(px/BL*5.2+9,py/BL*7+4)*.7+N(px/BL*13+2,py/BL*17+8)*.3;return smooth(.484,.508,q+(px-X0)/BL*.05)}

  /* ----- Fins ----- */
  // base from a to b, tips are points the outer edge runs through; rays fan from base to edge
  function fin(a,b,tips,f){
    var n=f.rays||13,E=[],m=24,j,t;
    for(j=0;j<=m;j++){t=j/m*(tips.length-1);var q=Math.min(tips.length-2,Math.floor(t)),u=t-q,p0=tips[Math.max(0,q-1)],p1=tips[q],p2=tips[q+1],p3=tips[Math.min(tips.length-1,q+2)];
      E.push([0,1].map(function(d){return .5*((2*p1[d])+(-p0[d]+p2[d])*u+(2*p0[d]-5*p1[d]+4*p2[d]-p3[d])*u*u+(-p0[d]+3*p1[d]-3*p2[d]+p3[d])*u*u*u)}))}
    function at(x,y){var e=E[Math.round(x*m)],bx=a[0]+(b[0]-a[0])*x,by=a[1]+(b[1]-a[1])*x,c=(f.bow||0)*Math.sin(y*3.14)*Math.hypot(e[0]-bx,e[1]-by);return[bx+(e[0]-bx)*y+(f.nx||0)*c,by+(e[1]-by)*y+(f.ny||0)*c]}
    g.save();g.beginPath();g.moveTo(a[0],a[1]);for(j=1;j<=6;j++){var z=at(0,j/6);g.lineTo(z[0],z[1])}E.forEach(function(e){g.lineTo(e[0],e[1])});for(j=6;j>=0;j--){z=at(1,j/6);g.lineTo(z[0],z[1])}g.closePath();
    var c0=albino?hex('#f3d2a0'):f.c0,c1=albino?hex('#fbe6cf'):f.c1,mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,ex=E[m/2],gr=g.createLinearGradient(mx,my,ex[0],ex[1]);
    if(pie&&bare(ex[0],ex[1])>.5){c0=hex('#efe6da');c1=hex('#f8f3ec')}
    gr.addColorStop(0,rgb(c0,f.a0||.98));gr.addColorStop(1,rgb(c1,f.a1||.88));g.fillStyle=gr;g.fill();g.clip();
    // membrane shadows, then rays that fork near the edge
    for(j=0;j<=n;j++){t=j/n;g.beginPath();for(k=0;k<=8;k++){z=at(t,k/8);k?g.lineTo(z[0],z[1]):g.moveTo(z[0],z[1])}
      g.strokeStyle=albino?'rgba(196,140,90,.35)':'rgba(40,26,10,.34)';g.lineWidth=Math.max(.6,w*.0021);g.stroke();
      if(j<n&&w>400){g.beginPath();for(k=4;k<=8;k++){z=at(Math.min(1,t+.5/n*(k-3)/5),k/8);k>4?g.lineTo(z[0],z[1]):g.moveTo(z[0],z[1])}g.strokeStyle=albino?'rgba(196,140,90,.2)':'rgba(40,26,10,.2)';g.lineWidth=w*.0012;g.stroke()}
      g.beginPath();for(k=0;k<=8;k++){z=at(Math.min(1,t+.25/n),k/8);k?g.lineTo(z[0],z[1]):g.moveTo(z[0],z[1])}g.strokeStyle='rgba(255,240,205,.16)';g.lineWidth=w*.0018;g.stroke()}
    if(f.spots&&!albino)for(j=0;j<f.spots;j++){var sx=.06+r()*.9,sy=.12+r()*.8;z=at(sx,sy);if(bare(z[0],z[1])>.5)continue;g.fillStyle=f.sc||'rgba(24,20,12,.82)';g.beginPath();g.ellipse(z[0],z[1],w*(.0032+r()*.0022)*(f.ss||1),w*(.0026+r()*.0016)*(f.ss||1),r()*3,0,7);g.fill()}
    if(f.worm&&!albino)for(j=0;j<6;j++)for(var bt0=r()*.05;bt0<.97;){var bl0=.06+r()*.16,b9=0;g.beginPath();for(k=0;k<=6;k++){b9=Math.min(1,bt0+bl0*k/6);z=at(b9,.16+j*.145+Math.sin(b9*19+j*2.1)*.028);k?g.lineTo(z[0],z[1]):g.moveTo(z[0],z[1])}g.strokeStyle='rgba(20,24,14,.72)';g.lineWidth=w*(.0034+r()*.002);g.stroke();bt0+=bl0+.025+r()*.05}
    if(f.edge&&!albino){var to=Math.round(m*(f.edgeTo||.5));[['rgba(20,15,10,.8)',.0165],[f.edge,.0095]].forEach(function(q){g.beginPath();g.moveTo(a[0],a[1]);for(j=0;j<=to;j++)g.lineTo(E[j][0],E[j][1]);g.strokeStyle=q[0];g.lineWidth=w*q[1]*(f.ew||1);g.stroke()})}
    if(f.tip&&!albino){g.beginPath();E.slice(0,Math.round(m*(f.tipTo||.4))).forEach(function(e,ii){ii?g.lineTo(e[0],e[1]):g.moveTo(e[0],e[1])});g.strokeStyle=f.tip;g.lineWidth=w*.011;g.stroke()}
    g.restore();
    g.beginPath();E.forEach(function(e,ii){ii?g.lineTo(e[0],e[1]):g.moveTo(e[0],e[1])});g.strokeStyle=albino?'rgba(190,140,95,.5)':'rgba(45,32,14,.42)';g.lineWidth=Math.max(.6,w*.0016);g.stroke()}
  function Q(t,s,dx,dy){var p=P(t,s);return[p[0]+dx*BL,p[1]+dy*BL]}
  var F0=hex(o.fin),F1=hex(o.fin2),bk=o.ramp[1][1],dors=mixc(bk,F0,.35),spotty=sp==='rainbow'||sp==='cutthroat'||sp==='golden',white='rgba(255,252,244,.96)';
  // tail
  var fk=sp==='brook'?.006:sp==='brown'?.004+.0*old:.024;
  fin(P(.95,-.98),P(.95,.98),[Q(1,-1,.030,-.012),Q(1,-1,.094,-.048),Q(1,-1,.146,-.070),Q(1,-1,.158,-.058),Q(1,0,.150-fk*.6,-.036),Q(1,0,.144-fk,0),Q(1,0,.150-fk*.6,.038),Q(1,1,.156,.060),Q(1,1,.144,.071),Q(1,1,.092,.048),Q(1,1,.030,.011)],
    {rays:21,c0:mixc(bk,F0,.45),c1:mixc(F0,F1,.6),a1:.94,spots:spotty?70:sp==='brown'?9:0,ss:spotty?1.05:1.2,worm:sp==='brook'&&!o.plain});
  // dorsal, adipose
  fin(Q(.405,-.94,0,0),Q(.555,-.93,0,0),[Q(.405,-1,.016,-.022),Q(.41,-1,.036,-.074),Q(.41,-1,.062,-.094),Q(.45,-1,.078,-.078),Q(.50,-1,.078,-.045),Q(.555,-1,.036,-.010)],
    {rays:12,c0:dors,c1:mixc(dors,F1,.4),spots:spotty?34:sp==='brown'?20:0,ss:1.05,worm:sp==='brook'&&!o.plain,tip:o.edge||(sp==='golden'?'rgba(252,238,190,.95)':0),tipTo:.5});
  fin(Q(.80,-.9,0,0),Q(.835,-.9,0,0),[Q(.80,-1,.012,-.018),Q(.81,-1,.028,-.036),Q(.82,-1,.046,-.034),Q(.835,-1,.030,-.010)],{rays:3,c0:dors,c1:sp==='brown'?hex('#c2542a'):mixc(dors,F1,.3),spots:spotty?3:0});
  // anal and far pelvic
  fin(Q(.715,.9,0,0),Q(.80,.9,0,0),[Q(.715,1,.010,.022),Q(.72,1,.036,.070),Q(.73,1,.058,.074),Q(.76,1,.058,.046),Q(.80,1,.026,.010)],{rays:10,c0:F0,c1:F1,edge:o.edge||(sp==='brook'?white:sp==='golden'||sp==='brown'?'rgba(250,240,214,.85)':0)});
  fin(Q(.525,.86,0,0),Q(.56,.86,0,0),[Q(.525,1,.010,.024),Q(.53,1,.036,.060),Q(.54,1,.060,.056),Q(.56,1,.040,.016)],{rays:8,c0:mixc(F0,[60,40,20],.25),c1:mixc(F1,[60,40,20],.2),edge:sp==='brook'?'rgba(235,228,214,.8)':0});

  /* ----- Body, pixel by pixel ----- */
  var im=g.getImageData(0,0,w,h),d=im.data,c=[0,0,0],x,y,sc=w/1000,grain=clamp(w/700,.25,1);
  var red=hex(o.red?o.red:sp==='golden'?'#c9341f':sp==='rainbow'?'#c4455f':'#b9543c'),cream=hex('#f7efe4'),pinkish=hex('#f3cdbb');
  var stripe=o.stripe!==undefined?o.stripe*(.8+.2*rich):sp==='rainbow'?.72*rich:sp==='golden'?.8:sp==='cutthroat'?.22*rich:0,sw=sp==='golden'?.17:.25;
  var parr=[];if(sp==='golden'||o.parr||(len<9&&sp!=='brook'))for(i=0;i<10;i++)parr.push([.245+i*.073+(r()-.5)*.012,.02+(r()-.5)*.08,.019+r()*.006,.34+r()*.1]);
  var parrA=sp==='golden'?.62:o.parr?o.parr*(1-.5*smooth(10,16,len)):.3;
  for(x=Math.floor(X0);x<X0+BL+1;x++){
    var t=clamp((x+.5-X0)/BL,0,1),tp=T(t),bt=B(t),m=mid(t);
    for(y=Math.floor(m-tp-1);y<=m+bt+1;y++){
      if(y<0||y>=h)continue;var dy=y+.5-m,edge=dy<0?tp+dy:bt-dy;if(edge<=-.5)continue;
      var s=dy<0?dy/tp:dy/bt,al=clamp(edge+.5,0,1),nx=t*.94+dy/BL*.34,ny=dy/BL*.94-t*.34,n1=N(nx*24,ny*30+20)*.65+N(nx*57+5,ny*61+30)*.35,n2=N(nx*120+7,ny*130+40),n3=N(t*7+3,s*1.6+5);
      if(t>.92)al*=1-smooth(.925,1.0,t-.018*(1-s*s)+(N(3,dy/BL*260+9)-.5)*.022);
      ramp(R,s+(n1-.5)*.13+(n3-.5)*.15,c);
      var body=smooth(.19,.23,t),b0=pie?bare(x,y):0;
      // lateral stripe and blush
      if(stripe&&!albino){var ss=Math.abs(s-(-.02+.05*Math.sin(t*5)))/sw,st=stripe*Math.exp(-ss*ss)*(.55+.6*n1)*smooth(.02,.2,t)*(1-.5*smooth(.86,1,t));c[0]+=(red[0]-c[0])*st;c[1]+=(red[1]-c[1])*st;c[2]+=(red[2]-c[2])*st}
      if(albino){var pk=.34*Math.exp(-Math.pow((s-.02)/.26,2))*(.5+n1*.7);c[0]+=(238-c[0])*pk;c[1]+=(128-c[1])*pk;c[2]+=(120-c[2])*pk}
      if((sp==='cutthroat'||sp==='rainbow'||sp==='golden')&&t<.215&&!albino){var ck=Math.exp(-Math.pow((t-.165)/.04,2)-Math.pow((s-.22)/.42,2))*(sp==='golden'?.75:.55)*rich;c[0]+=(red[0]-c[0])*ck;c[1]+=(red[1]-c[1])*ck;c[2]+=(red[2]-c[2])*ck}
      // parr marks
      for(k=0;k<parr.length;k++){var pm=parr[k],e=Math.pow((t-pm[0])/pm[2],2)+Math.pow((s-pm[1])/pm[3],2);if(e<1.7&&!albino){var pa=parrA*(1-smooth(.55,1.6,e+(n2-.5)*.35));c[0]+=(74-c[0])*pa;c[1]+=(70-c[1])*pa;c[2]+=(84-c[2])*pa}}
      // brook trout worm tracks on the back
      if(tiger&&!albino&&t>.1){var tw=Math.abs(N(t*52+N(t*22,s*4)*2,s*7.5+N(t*25+9,s*5)*1.7)-.5),ta=(1-smooth(.07,.16,tw))*(1-smooth(.42,.8,s))*.7*smooth(.1,.2,t);c[0]+=(222-c[0])*ta;c[1]+=(190-c[1])*ta;c[2]+=(118-c[2])*ta;
        var tk=smooth(.2,.3,tw)*(1-smooth(.35,.7,s))*.45;c[0]*=1-tk;c[1]*=1-tk;c[2]*=1-tk}
      else if(sp==='brook'&&!o.plain&&!albino&&t>.13&&s<-.12){var wv=Math.abs(N(t*62+N(t*26,s*5)*2.2,s*9+N(t*30+9,s*6)*1.8)-.5),wa=(1-smooth(.07,.15,wv))*smooth(-.1,-.34,s)*.72*smooth(.13,.2,t);c[0]+=(176-c[0])*wa;c[1]+=(178-c[1])*wa;c[2]+=(118-c[2])*wa}
      if(b0){var bc=mixc(cream,pinkish,.25+.4*n1*(1-Math.abs(s)));c[0]+=(bc[0]-c[0])*b0;c[1]+=(bc[1]-c[1])*b0;c[2]+=(bc[2]-c[2])*b0}
      // scales: a fine slanted lattice, strongest on the flank
      if(body>0){var a1=(t*BL+dy*.8)/(5.2*sc),a2=(t*BL-dy*.8)/(5.2*sc),sl=(Math.sin(a1*3.14)*Math.sin(a2*3.14))*.034*body*grain*(1-Math.pow(Math.abs(s),3));c[0]*=1+sl;c[1]*=1+sl;c[2]*=1+sl}
      // light: rounded flank, wet highlight along the shoulder, darker underside
      var lit=1.05-.24*Math.pow(Math.abs(s+.12),3.4)-.022*(n2-.5)*2*grain+(s<-.86?-.1:0),sh=Math.exp(-Math.pow((s+.52+.06*Math.sin(t*9))/.085,2))*.34*(.35+n1)*smooth(.03,.12,t)*(1-smooth(.9,1,t));
      if(s>.8)lit-=.07*(s-.8)/.2;
      // lateral line
      if(t>.21&&t<.985){var ll=Math.abs(dy-(-tp*.10*(1-t)))/(1.15*sc+.35);if(ll<1)lit-=.13*(1-ll)}
      // gill cover: a raised plate with a shadow behind it
      var ge=.212-.036*Math.pow(s-.08,2)*1.6+.006*Math.sin(s*3),gd=(t-ge)*BL/sc;
      if(gd>0&&gd<13)lit-=.34*Math.pow(1-gd/13,1.6);else if(gd<=0&&gd>-9)lit+=.10*(1+gd/9);
      var pe=.158-.03*Math.pow(s-.1,2)*2,pd=Math.abs(t-pe)*BL/sc;if(s>-.35&&pd<4)lit-=.13*(1-pd/4);
      if(t<.2&&!albino&&!b0){var hc=hex(o.head),ha=.36*(1-smooth(.1,.2,t))*(s<.35?1:.35);c[0]+=(hc[0]-c[0])*ha;c[1]+=(hc[1]-c[1])*ha;c[2]+=(hc[2]-c[2])*ha}
      for(k=0;k<3;k++)c[k]=clamp(c[k]*lit+(255-c[k])*sh,0,255);
      i=(y*w+x)*4;var ia=1-al,A=d[i+3]/255;d[i]=c[0]*al+d[i]*ia;d[i+1]=c[1]*al+d[i+1]*ia;d[i+2]=c[2]*al+d[i+2]*ia;d[i+3]=255*(al+A*ia)}}

  /* ----- Spots, each a little irregular ----- */
  function spot(t,s,rad,core,halo,ha,soft){var p=P(t,s),q=rad*(halo?2.05:1.25)+1.5,ph=r()*6,wob=.05+r()*.11,sq=.82+r()*.22,X,Y;if(bare(p[0],p[1])>.4)return;
    for(Y=Math.floor(p[1]-q);Y<=p[1]+q;Y++)for(X=Math.floor(p[0]-q);X<=p[0]+q;X++){if(X<0||Y<0||X>=w||Y>=h)continue;var j=(Y*w+X)*4;if(d[j+3]<250)continue;
      var dx=X+.5-p[0],dy=(Y+.5-p[1])/sq,di=Math.hypot(dx,dy),an=Math.atan2(dy,dx),e=di/(rad*(1+wob*Math.sin(an*2+ph)+wob*.45*Math.sin(an*3+ph*2)+wob*.3*Math.sin(an*5+ph))),f=.75/Math.max(rad,.8)+(soft||.12),ca=1-smooth(1-f,1+f,e),hb=halo?(1-smooth(1.35,1.95,e))*ha*(1-ca):0;
      if(hb>0)for(k=0;k<3;k++)d[j+k]+=(halo[k]-d[j+k])*hb;if(ca>0){ca*=.93;for(k=0;k<3;k++)d[j+k]+=(core[k]-d[j+k])*ca}}}
  // scatter without overlaps
  var used=[];function scatter(n,gap,where,put){for(var a=0,b=0;a<n&&b<n*14;b++){var t=.05+r()*.93,s=-.93+r()*1.7;if(r()>where(t,s))continue;var p=P(t,s),ok=used.every(function(q){return Math.hypot(q[0]-p[0],q[1]-p[1])>(gap+q[2])*sc});if(!ok)continue;used.push([p[0],p[1],gap*.5]);put(t,s);a++}}
  var ink=[30,23,14],eyeZone=function(t,s){return t<.115||(t<.2&&s>.2)?0:1};
  if(!albino){
    if(sp==='brown'){
      scatter(Math.round(10+r()*9),15,function(t,s){return t>.23&&Math.abs(s-.12)<.34?.9:0},function(t,s){spot(t,s,sc*(3.6+r()*1.8),[190,52,28],[238,220,176],.8,.2)});
      scatter(Math.round(46+r()*34),11,function(t,s){return eyeZone(t,s)*(s<.42?1:.08)*(t<.22?.5:1-.45*t)},function(t,s){spot(t,s,sc*(3.8+r()*3.6)*(1-.25*t),ink,[232,206,146],.62,.14)})}
    if(sp==='rainbow')scatter(210,4.2,function(t,s){return eyeZone(t,s)*(s<.05?1:s<.4?.35:.02)*(t<.2?.55:1)},function(t,s){spot(t,s,sc*(1.7+r()*1.5),ink,0,0,.3)});
    if(o.dense)scatter(170,6,function(t,s){return eyeZone(t,s)*(s<.7?1:.2)*(t<.2?.8:1)},function(t,s){spot(t,s,sc*(2.3+r()*1.9),ink,0,0,.18)});
    else if(o.even)scatter(84,11,function(t,s){return eyeZone(t,s)*(s<.62?1:.1)*(t<.2?.6:1)},function(t,s){spot(t,s,sc*(3+r()*1.6),ink,0,0,.16)});
    else if(o.fine)scatter(230,4,function(t,s){return eyeZone(t,s)*(s<-.05?1:s<.15?.25:0)*(t<.2?.7:1)},function(t,s){spot(t,s,sc*(1.6+r()*1.2),ink,0,0,.28)});
    else if(o.bigspot)scatter(54,9,function(t,s){return eyeZone(t,s)*Math.pow(t,2)*(s<.5?1.3:.2)},function(t,s){spot(t,s,sc*(4.4+r()*2.6),ink,0,0,.13)});
    else if(sp==='cutthroat')scatter(96,7,function(t,s){return eyeZone(t,s)*Math.pow(t,1.7)*(s<.5?1.25:.25)},function(t,s){spot(t,s,sc*(2.9+r()*2.1),ink,0,0,.16)});
    if(sp==='golden')scatter(44,6,function(t,s){return t>.42&&s<-.08?Math.pow(t,3.2)*1.5:0},function(t,s){spot(t,s,sc*(2.5+r()*1.7),ink,0,0,.18)});
    if(o.plain)scatter(62,9,function(t,s){return t>.22&&s>-.72&&s<.42?1:0},function(t,s){spot(t,s,sc*(2.2+r()*2.1),r()<.45?[226,140,112]:[228,214,176],0,0,.45)});
    else if(sp==='brook'&&!tiger){
      scatter(40,9,function(t,s){return t>.23&&s>-.42&&s<.42?1:0},function(t,s){spot(t,s,sc*(2.8+r()*2.1),[202,190,116],0,0,.5)});
      scatter(13,12,function(t,s){return t>.23&&Math.abs(s-.05)<.32?1:0},function(t,s){spot(t,s,sc*(2.4+r()*1),[206,44,40],[112,134,168],.8,.25)})}}
  g.putImageData(im,0,0);

  /* ----- Face ----- */
  var dark=albino?'rgba(176,112,78,.9)':'rgba(32,24,12,.88)',jaw=.092+.022*old+(sp==='cutthroat'?.01:0);
  g.lineCap='round';g.lineJoin='round';
  // upper jaw bone and mouth line
  var m0=Q(0,0,.001,.007),m1=Q(.05,0,0,.0215),m2=Q(jaw,0,0,.0315);
  g.beginPath();g.moveTo(Q(.018,0,0,.004)[0],Q(.018,0,0,.004)[1]);g.quadraticCurveTo(Q(.06,0,0,.006)[0],Q(.06,0,0,.006)[1],m2[0]+BL*.004,m2[1]-BL*.006);g.quadraticCurveTo(m2[0]+BL*.007,m2[1]+BL*.003,m2[0]-BL*.004,m2[1]+BL*.002);g.quadraticCurveTo(m1[0],m1[1],m0[0],m0[1]);g.closePath();
  g.fillStyle=albino?'rgba(246,214,170,.75)':rgb(mixc(hex(o.head),[235,215,165],.38),.62);g.fill();
  g.beginPath();g.moveTo(m0[0],m0[1]);g.quadraticCurveTo(m1[0],m1[1],m2[0],m2[1]);g.strokeStyle=dark;g.lineWidth=w*.0032;g.stroke();
  g.beginPath();g.moveTo(Q(.03,0,0,.0)[0],Q(.03,0,0,.0)[1]);g.quadraticCurveTo(Q(.062,0,0,.004)[0],Q(.062,0,0,.004)[1],m2[0]+BL*.005,m2[1]-BL*.005);g.strokeStyle=albino?'rgba(176,112,78,.4)':'rgba(32,24,12,.4)';g.lineWidth=w*.0016;g.stroke();
  // nostril
  g.fillStyle=dark;g.beginPath();var no=Q(.03,0,0,-.016);g.ellipse(no[0],no[1],w*.0028,w*.0018,-.6,0,7);g.fill();
  // cutthroat slash
  var slash=o.slash||(sp==='cutthroat'?'rgba(214,52,28,.92)':0);if(slash&&!albino){g.beginPath();var c1=Q(.066,0,0,.037),c2=Q(.105,0,0,.050),c3=Q(.140,0,0,.060);g.globalCompositeOperation='source-atop';g.moveTo(c1[0],c1[1]);g.quadraticCurveTo(c2[0],c2[1],c3[0],c3[1]);g.strokeStyle=slash;g.lineWidth=w*.0085;g.stroke();g.strokeStyle='rgba(255,170,110,.4)';g.lineWidth=w*.0025;g.stroke();g.globalCompositeOperation='source-over'}
  // eye
  var ey=Q(.071,0,0,-.0185),er=BL*.0165*(1.12-.12*smooth(8,20,len)),ig=g.createRadialGradient(ey[0],ey[1],er*.3,ey[0],ey[1],er);
  g.fillStyle=albino?'rgba(214,150,110,.55)':'rgba(24,18,10,.55)';g.beginPath();g.arc(ey[0],ey[1],er*1.2,0,7);g.fill();
  var ir=albino?hex('#f0a9a0'):hex(o.iris);ig.addColorStop(0,rgb(mixc(ir,[70,45,15],.35)));ig.addColorStop(.65,rgb(ir));ig.addColorStop(1,rgb(mixc(ir,[60,42,18],.5)));g.fillStyle=ig;g.beginPath();g.arc(ey[0],ey[1],er,0,7);g.fill();
  g.fillStyle=albino?'#b3202a':'#0d0c0a';g.beginPath();g.ellipse(ey[0]-er*.06,ey[1],er*.62,er*.56,0,0,7);g.fill();
  g.fillStyle='rgba(255,255,255,.92)';g.beginPath();g.arc(ey[0]-er*.24,ey[1]-er*.28,er*.17,0,7);g.fill();g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.arc(ey[0]+er*.25,ey[1]+er*.26,er*.12,0,7);g.fill();
  if(o.mask&&!albino){g.fillStyle='#0d0c0a';[-1,1].forEach(function(k){g.beginPath();g.ellipse(ey[0]+k*er*.86,ey[1],er*.27,er*.3,0,0,7);g.fill()})} // the black band through an Apache trout's eye
  // near pelvic and pectoral, in front of the body
  fin(Q(.535,.80,0,0),Q(.578,.80,0,0),[Q(.535,1,.010,.022),Q(.542,1,.036,.066),Q(.552,1,.066,.064),Q(.578,1,.044,.014)],{rays:9,c0:F0,c1:F1,edge:o.edge||(sp==='brook'?white:sp==='golden'?'rgba(252,240,205,.95)':0)});
  fin(Q(.224,.50,0,0),Q(.236,.74,0,0),[Q(.224,.5,.034,.002),Q(.224,.5,.094,.020),Q(.224,.5,.132,.048),Q(.236,.74,.104,.046),Q(.236,.74,.034,.020)],{rays:12,c0:mixc(F0,o.ramp[4][1],.2),c1:F1,a0:.96,a1:.8,edge:sp==='brook'?white:0});
  return cv}

/* Same fish, same size: paint once */
var cache={},order=[];
function skin(sp,seed,morph,len){var w=420,p=paint(w,sp,seed,morph,len),c=document.createElement('canvas'),g,i;c.width=160;c.height=64;g=c.getContext('2d');
  for(i=0;i<160;i++){var t=.012+i/160*.965,x=w*.022+t*w*.815,a=prof(KT,t)*w*.815*.95,b=prof(KB,t)*w*.815*.93,y=w*.2;g.drawImage(p,x,y-a,1.5,a+b,i,32,1.2,32);g.save();g.translate(0,32);g.scale(1,-1);g.drawImage(p,x,y-a,1.5,a+b,i,0,1.2,32);g.restore()}p.width=p.height=0;return c}
function girth(t){return prof(KT,clamp(t,0,1))}
function url(w,sp,seed,morph,len){var k=[w,sp,seed,morph||'',len].join();if(!cache[k]){cache[k]=paint(w,sp,seed,morph,len).toDataURL();order.push(k);if(order.length>90)delete cache[order.shift()]}return cache[k]}
function trout(sp,seed,opts){opts=opts||{};var w=opts.w||300;return'<img class="tr" src="'+url(w,sp,seed,opts.morph,opts.len)+'" width="'+w+'" height="'+Math.round(w*.4)+'" alt="'+(opts.morph?opts.morph.charAt(0).toUpperCase()+opts.morph.slice(1)+' ':'')+(opts.morph?low(sp):SP[sp].name)+'">'}
function low(sp){return SP[sp].low||SP[sp].name.toLowerCase()}
root.Fish={skin:skin,girth:girth,low:low,paint:paint,trout:trout,SP:SP,noise:noiseMaker};
})(this);
