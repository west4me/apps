/* Dead Drift: flies and the insects they copy, painted hair by hair on a canvas. Everything faces left, hook eye first.
   B holds the colors; the tiny versions drifting on the river (game.js) use the same ones. */
(function(root){
'use strict';
var S=root.Sim;
var B={
  adams:{b:'#8b9096',rib:'#6d7278',tail:'#7a5a3c',post:'#ffffff',hk:'#8a6a48',th:9},
  gnat:{b:'#3f5a45',rib:'#2b3f31',hk:'#6b7076',palmer:1,th:9},
  bwo:{b:'#7f8a4a',rib:'#5f6a35',tail:'#8a9199',wing:'#8e98a3',hk:'#8a9199',th:7},
  pmd:{b:'#e8d071',rib:'#c9ac48',tail:'#cbb98a',wing:'#d5dade',hk:'#cdb97e',th:8},
  march:{b:'#b08a5a',rib:'#7d5c36',tail:'#6b4a2b',wing:'#a98d6a',mott:1,hk:'#7d5c36',th:11},
  trico:{b:'#22252a',rib:'#45494f',tail:'#c9ced4',spent:1,th:7},
  rusty:{b:'#a4512c',rib:'#7a3518',tail:'#c9ced4',spent:1,th:8},
  caddis:{b:'#a88b5c',rib:'#83693f',tent:'#c8a878',hk:'#8a5f34',palmer:1,th:9},
  ocaddis:{b:'#e07a2a',rib:'#b3561a',tent:'#a87645',hk:'#8a4d22',palmer:1,th:13},
  hopper:{b:'#e3bd3f',rib:'#c0962a',tent:'#c98f4a',legs:1,th:15},
  midge:{b:'#2b2f35',rib:'#4b5058',spent:1,th:5}};
function hex(h){return[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)]}
function mix(a,b,t){return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
function css(c,a){return'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+(a===undefined?1:a)+')'}
var WHITE=[255,255,255],BLACK=[14,16,18],Y=98; // Y: the hook shank

function paint(id,natural,K){
  var c=document.createElement('canvas');c.width=320*K;c.height=192*K;var g=c.getContext('2d'),r=S.rng(S.hash(id+(natural?'n':'f'))),o=B[id],i;
  g.scale(K,K);g.lineCap=g.lineJoin='round';
  function v(col,n){var t=(r()-.5)*(n||.3);return t<0?mix(col,BLACK,-t):mix(col,WHITE,t)}
  // one hair: root, tip, sideways bow; drawn thick then thin so it tapers
  function hair(x,y,X,Yy,bow,w,col,a){var mx=(x+X)/2+(Yy-y)*bow,my=(y+Yy)/2-(X-x)*bow,hx=(x+2*mx+X)/4,hy=(y+2*my+Yy)/4;g.strokeStyle=css(col,a);g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+mx)/2,(y+my)/2,hx,hy);g.stroke();g.lineWidth=w*.55;g.beginPath();g.moveTo(hx,hy);g.quadraticCurveTo((mx+X)/2,(my+Yy)/2,X,Yy);g.stroke()}
  // grizzly: dark and light bars along the barb
  function barred(x,y,X,Yy,w,a){for(var k=0;k<5;k++){g.strokeStyle=k%2?'rgba(214,217,218,'+a+')':'rgba(58,61,66,'+a+')';g.lineWidth=w*(1-k*.13);g.beginPath();g.moveTo(x+(X-x)*k/5,y+(Yy-y)*k/5);g.lineTo(x+(X-x)*(k+1)/5,y+(Yy-y)*(k+1)/5);g.stroke()}}
  function hook(len){var e=62+len,R=25,P=new Path2D();P.moveTo(56,Y);P.lineTo(e,Y);P.bezierCurveTo(e+R*1.35,Y,e+R*1.35,Y+R*2.05,e-2,Y+R*2.05);P.bezierCurveTo(e-13,Y+R*2.05,e-21,Y+R*1.75,e-27,Y+R*1.35);
    g.lineWidth=5;g.strokeStyle='#2e3338';g.stroke(P);g.lineWidth=2.8;g.strokeStyle='#6d757c';g.stroke(P);g.save();g.translate(-.5,-1.1);g.lineWidth=1.1;g.strokeStyle='#d3dade';g.stroke(P);g.restore();
    g.fillStyle='#4a5157';g.beginPath();g.moveTo(e-25,Y+R*1.52);g.lineTo(e-34,Y+R*1.12);g.lineTo(e-21,Y+R*1.42);g.fill();g.beginPath();g.moveTo(e-17,Y+R*1.75);g.lineTo(e-19,Y+R*1.42);g.lineTo(e-12,Y+R*1.86);g.fill(); // point and barb
    [[4.4,'#2e3338'],[2.4,'#79828a'],[.9,'#dfe5e8']].forEach(function(q){g.lineWidth=q[0];g.strokeStyle=q[1];g.beginPath();g.ellipse(48,Y+1.5,7,5.4,.3,0,7);g.stroke()})}
  function head(x,col){var h=g.createLinearGradient(0,Y-7,0,Y+7);h.addColorStop(0,css(mix(col,WHITE,.45)));h.addColorStop(.45,css(col));h.addColorStop(1,css(mix(col,BLACK,.5)));g.fillStyle=h;g.beginPath();g.moveTo(56,Y-3);g.quadraticCurveTo(x-6,Y-7.5,x+3,Y-7);g.lineTo(x+3,Y+7);g.quadraticCurveTo(x-6,Y+7.5,56,Y+3.5);g.fill();g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=.7;for(i=60;i<x+2;i+=2.4){g.beginPath();g.moveTo(i,Y-5.5);g.lineTo(i+1,Y+5.5);g.stroke()}}
  // dubbed fur body: shaded cylinder, wound rib, then loose fibers
  function dub(x0,x1,h0,h1,col,rib,fuzz,arch){function H(t){return(h0+(h1-h0)*t)*Math.pow(Math.sin(Math.min(1,t*5+.25)*1.5708),.6)}function C(t){return Y-(arch||0)*Math.sin(t*1.9)}
    function shape(){g.beginPath();for(var t=0;t<=1.001;t+=.05)t?g.lineTo(x0+(x1-x0)*t,C(t)-H(t)):g.moveTo(x0,C(0)-H(0));for(t=1;t>=-.001;t-=.05)g.lineTo(x0+(x1-x0)*t,C(t)+H(t)*.92);g.closePath()}
    var hm=Math.max(h0,h1),G=g.createLinearGradient(0,Y-hm-(arch||0),0,Y+hm);G.addColorStop(0,css(mix(col,WHITE,.42)));G.addColorStop(.38,css(col));G.addColorStop(1,css(mix(col,BLACK,.52)));shape();g.fillStyle=G;g.fill();
    g.save();shape();g.clip();for(var x=x0+5;x<x1;x+=7.2-(x-x0)/(x1-x0)*2){var t=(x-x0)/(x1-x0),h=H(t)+1;g.strokeStyle=css(mix(rib,BLACK,.15),.85);g.lineWidth=2;g.beginPath();g.moveTo(x-2.5,C(t)-h);g.quadraticCurveTo(x+2.6,C(t),x+1,C(t)+h);g.stroke();g.strokeStyle=css(mix(col,WHITE,.5),.4);g.lineWidth=1;g.beginPath();g.moveTo(x+.2,C(t)-h);g.quadraticCurveTo(x+4.6,C(t),x+3,C(t)+h);g.stroke()}g.restore();
    for(var k=0;k<(fuzz||0);k++){t=r();var q=r()*2-1,X=x0+(x1-x0)*t,yy=C(t)+q*H(t),out=q<0?-1:1;hair(X,yy,X+3+r()*6,yy+out*(1.5+r()*4.4)*Math.abs(q),.1,.8,v(mix(col,WHITE,q<0?.25:-.0),.5),.6)}}
  function tail(x,n,len,col,sp,up){for(i=0;i<n;i++){var a=-(up||.14)+(i/(n-1)-.5)*sp;hair(x-6,Y-1,x+Math.cos(a)*len*(.9+r()*.12),Y+Math.sin(a)*len,.03*(r()-.3),1.3,v(col,.4),.95)}}
  // dry-fly collar, wound round the shank and seen edge-on
  function collar(x0,x1,n,len,col,bar){for(i=0;i<n;i++){var x=x0+(x1-x0)*r(),th=r()*6.283,L=len*(.84+r()*.2),lean=(r()+r()-1)*L*.52,X=x+3+lean,Yy=Y-Math.cos(th)*Math.sqrt(Math.max(0,L*L-lean*lean));if(bar&&r()<bar)barred(x,Y,X,Yy,1.15,.85);else hair(x,Y-Math.cos(th)*4,X,Yy,(r()-.5)*.05,1.15,v(col,.55),.82)}
    g.strokeStyle=css(mix(col,BLACK,.55),.8);g.lineWidth=1.5;for(i=x0;i<=x1;i+=2.6){g.beginPath();g.moveTo(i,Y-7);g.lineTo(i+1.4,Y+7);g.stroke()}}
  // a wing: outline given as points from base, up the front edge, round the tip and back
  function wing(P,col,al,o2){o2=o2||{};function shape(){g.beginPath();g.moveTo(P[0][0],P[0][1]);g.bezierCurveTo(P[1][0],P[1][1],P[2][0],P[2][1],P[3][0],P[3][1]);g.bezierCurveTo(P[4][0],P[4][1],P[5][0],P[5][1],P[0][0]+(o2.b||7),P[0][1]);g.closePath()}
    var b=P[0],t=P[3],G=g.createLinearGradient(b[0],b[1],t[0],t[1]);G.addColorStop(0,css(mix(col,BLACK,.3),al));G.addColorStop(.5,css(col,al));G.addColorStop(1,css(mix(col,WHITE,.35),al*.92));shape();g.fillStyle=G;g.fill();g.save();shape();g.clip();
    var n=o2.n||46,dx=t[0]-b[0],dy=t[1]-b[1],L=Math.hypot(dx,dy),A=Math.atan2(dy,dx);
    for(var k=0;k<n;k++){var a=A+(k/(n-1)-.5)*(o2.fan||1.15),l=L*1.25;hair(b[0]+(o2.b||7)*k/n,b[1],b[0]+Math.cos(a)*l,b[1]+Math.sin(a)*l,(k/(n-1)-.5)*-.22,o2.vein?1:.9,o2.vein?mix(col,BLACK,.55):v(col,.6),o2.vein?.55:.5)}
    if(o2.vein)for(k=1;k<9;k++){g.strokeStyle=css(mix(col,BLACK,.5),.28);g.lineWidth=.8;g.beginPath();g.arc(b[0],b[1],L*k/9,A-1,A+1);g.stroke()}
    if(o2.mott)for(k=0;k<34;k++){a=A+(r()-.5)*1;l=L*(.25+r()*.75);g.fillStyle=css(o2.mott,.5+r()*.3);g.beginPath();g.ellipse(b[0]+Math.cos(a)*l,b[1]+Math.sin(a)*l,2+r()*3,1.3+r()*1.6,a+1.5,0,7);g.fill()}
    g.restore();shape();g.strokeStyle=css(mix(col,BLACK,.45),.6);g.lineWidth=1.2;g.stroke()}
  // hair wing swept back over the body like a tent
  function hairwing(x,n,len,base,tip,drop){for(i=0;i<n;i++){var q=i/(n-1),f=r(),X=x+len*(.84+r()*.2),y0=Y-9+r()*4,Yy=Y-44+f*(drop||42)-(r()*3),col=v(mix(base,tip,.12),.42),mx=x+len*.42,my=Y-33+f*22;g.strokeStyle=css(col,.9);g.lineWidth=1.7;g.beginPath();g.moveTo(x+r()*5,y0);g.quadraticCurveTo(mx,my,X-9,Yy+1);g.stroke();g.strokeStyle=css(v(tip,.3),.95);g.lineWidth=1.1;g.beginPath();g.moveTo(X-10,Yy+1);g.lineTo(X,Yy);g.stroke()}
    for(i=0;i<46;i++){var a=-2.55+r()*1.05;hair(x+2,Y-7,x+2+Math.cos(a)*(15+r()*6),Y-7+Math.sin(a)*(15+r()*6),0,2,v(base,.4),1)}g.strokeStyle='#3b2c1c';g.lineWidth=2;for(i=0;i<4;i++){g.beginPath();g.moveTo(x-1+i*1.7,Y-14);g.lineTo(x+i*1.7,Y+6);g.stroke()}}
  function palmer(x0,x1,col,len,bar){for(i=0;i<210;i++){var t=r(),x=x0+(x1-x0)*t,th=r()*6.283,L=len*(1-t*.25)*(.85+r()*.25),X=x+4+(r()-.4)*16,Yy=Y-Math.cos(th)*L;if(bar)barred(x,Y-Math.cos(th)*5,X,Yy,1.05,.9);else hair(x,Y-Math.cos(th)*5,X,Yy,.03,1.05,v(col,.5),.85)}}

  var b=hex(o.b),rb=hex(o.rib);
  if(natural)insect();else({
    adams:function(){hook(130);tail(196,16,66,hex('#6e4c30'),.2);for(i=0;i<9;i++)barred(192,Y-1,256,Y-17+i*2.7,1.2,.85);dub(66,196,11,5,hex('#8d9298'),hex('#5f646a'),240);
      var pg=g.createLinearGradient(84,0,114,0);pg.addColorStop(0,'#fff');pg.addColorStop(.5,'#eef1f3');pg.addColorStop(1,'#a9b3ba');g.fillStyle=pg;g.beginPath();g.moveTo(91,Y-8);g.bezierCurveTo(88,Y-34,84,Y-58,85,Y-76);g.quadraticCurveTo(99,Y-86,114,Y-76);g.bezierCurveTo(112,Y-56,106,Y-32,103,Y-8);g.fill();g.strokeStyle='rgba(112,124,132,.75)';g.lineWidth=1.1;g.stroke();
      for(i=0;i<46;i++){var q=i/45;hair(92+q*10,Y-10,86+q*27,Y-76-r()*7,(q-.5)*-.08,1.1,i%3?[255,255,255]:[150,160,168],.75)}
      for(i=0;i<210;i++){var a=r()*6.283,L=56*(.82+r()*.2),X=97+Math.cos(a)*L,Yy=Y-21+Math.sin(a)*L*.24-Math.abs(Math.cos(a))*5;if(i%2)barred(97,Y-19-r()*6,X,Yy,1.15,.85);else hair(97,Y-19-r()*6,X,Yy,-.04,1.2,v(hex('#8a5b34'),.5),.9)}
      g.strokeStyle='#8b9298';g.lineWidth=1.4;for(i=0;i<4;i++){g.beginPath();g.moveTo(92,Y-14-i*3);g.lineTo(102,Y-15-i*3);g.stroke()}head(68,hex('#33373b'))},
    gnat:function(){hook(112);dub(68,178,12,10,hex('#3c5a40'),hex('#1f3124'),0);for(i=0;i<330;i++){var t=r(),q=r()*2-1,x=68+t*110,y=Y+q*11;hair(x,y,x+(r()-.3)*6,y+(q<0?-1:1)*(2+r()*5),.1,1,[hex('#4f8a58'),hex('#8a7a34'),hex('#2f6a60'),hex('#24382a')][r()*4|0],.75)}g.strokeStyle='rgba(222,190,96,.9)';g.lineWidth=1.3;for(i=78;i<176;i+=13){g.beginPath();g.moveTo(i,Y-12);g.quadraticCurveTo(i+5,Y,i+3,Y+11);g.stroke()}palmer(70,176,0,36,1);head(67,hex('#2a2d30'))},
    bwo:function(){hook(118);tail(182,12,62,hex('#878f97'),.24);dub(94,184,9,4.6,hex('#7f8b46'),hex('#525c2c'),170);wing([[92,Y-6],[78,Y-40],[88,Y-80],[116,Y-84],[132,Y-62],[116,Y-24]],hex('#79848f'),.78,{fan:.95});wing([[90,Y-6],[70,Y-38],[76,Y-76],[103,Y-82],[118,Y-60],[106,Y-24]],hex('#94a0ab'),.9,{fan:.95});collar(78,97,150,40,hex('#7f8890'),0);head(74,hex('#5a6430'))},
    pmd:function(){hook(124);tail(188,12,64,hex('#cdb884'),.24);dub(94,190,10,4.8,hex('#e6cf72'),hex('#c08f3c'),180);wing([[92,Y-6],[78,Y-42],[88,Y-84],[118,Y-88],[134,Y-64],[116,Y-24]],hex('#bcc4ca'),.74,{fan:.95});wing([[90,Y-6],[70,Y-40],[76,Y-80],[104,Y-86],[119,Y-62],[106,Y-24]],hex('#d5dbdf'),.92,{fan:.95});collar(78,97,150,41,hex('#cfb473'),0);head(74,hex('#d1a94c'))},
    march:function(){hook(138);tail(202,14,66,hex('#6b4a2b'),.26);dub(98,204,13,6.5,hex('#b28c5a'),hex('#6d4c2a'),260);wing([[96,Y-7],[78,Y-46],[86,Y-90],[122,Y-92],[142,Y-66],[122,Y-26]],hex('#a08158'),.84,{fan:1,mott:[74,48,26]});wing([[93,Y-7],[68,Y-44],[72,Y-86],[107,Y-91],[126,Y-64],[112,Y-26]],hex('#bd9c70'),.96,{fan:1,mott:[82,54,30]});collar(78,102,190,45,hex('#7b5733'),.3);head(74,hex('#54381f'))},
    trico:function(){hook(96);[0,1,2].forEach(function(k){hair(156,Y-1,236,Y-20+k*15,.03*(k-1),1.3,hex('#b9c2c9'),1)});spentWings(92,.9);dub(104,158,5.4,3.6,hex('#24272c'),hex('#555b63'),50);dub(70,108,12,11,hex('#25282d'),hex('#1a1c20'),120);head(70,hex('#191b1e'))},
    rusty:function(){hook(122);[0,1].forEach(function(k){hair(184,Y-1,268,Y-24+k*30,.04*(k?1:-1),1.4,hex('#cfd6db'),1)});spentWings(98,1.08);dub(108,186,7.4,4,hex('#a9522b'),hex('#6e2c12'),90);dub(70,112,13,11,hex('#a24e29'),hex('#7e3a1b'),190);head(70,hex('#6b2f18'))},
    caddis:function(){hook(118);dub(72,182,11,8,hex('#a58a5c'),hex('#6f5836'),200);palmer(80,180,hex('#8d5a2c'),24);hairwing(88,190,128,hex('#dcc198'),hex('#76512f'));collar(72,84,110,33,hex('#94602f'),0);head(67,hex('#6a4c2c'))},
    ocaddis:function(){hook(146);dub(72,210,16,12,hex('#e27b2b'),hex('#a3480f'),320);palmer(84,206,hex('#7a4120'),29);g.save();g.translate(0,-3);hairwing(92,210,150,hex('#bd8f5a'),hex('#54361d'),46);g.restore();collar(73,88,130,40,hex('#7a4120'),0);head(67,hex('#4b2d18'))},
    hopper:function(){hook(156);var F=[hex('#e8c03c'),hex('#c08c3e')];
      function foam(x0,x1,y0,y1,col,n){var G=g.createLinearGradient(0,y0,0,y1);G.addColorStop(0,css(mix(col,WHITE,.4)));G.addColorStop(.4,css(col));G.addColorStop(1,css(mix(col,BLACK,.4)));g.fillStyle=G;g.beginPath();g.moveTo(x0+9,y0);var w=(x1-x0)/n,k;for(k=0;k<n;k++){var a=x0+k*w;g.quadraticCurveTo(a+w*.5,y0-4,a+w-1,y0+1.4+k*.7)}g.quadraticCurveTo(x1+8,(y0+y1)/2,x1-3,y1-4);for(k=n-1;k>=0;k--){a=x0+k*w;g.quadraticCurveTo(a+w*.5,y1+3-k*.6,a+1,y1-2)}g.quadraticCurveTo(x0-5,(y0+y1)/2,x0+9,y0);g.fill();
        for(k=1;k<n;k++){g.strokeStyle=css(mix(col,BLACK,.5),.6);g.lineWidth=1.6;g.beginPath();g.moveTo(x0+k*w,y0+1);g.quadraticCurveTo(x0+k*w+4,(y0+y1)/2,x0+k*w,y1-1);g.stroke()}for(k=0;k<90;k++){g.fillStyle=css(k%2?mix(col,WHITE,.6):mix(col,BLACK,.4),.35);g.beginPath();g.arc(x0+4+r()*(x1-x0-8),y0+3+r()*(y1-y0-6),.5+r()*.6,0,7);g.fill()}}
      foam(66,232,Y-13,Y+17,F[0],7);for(i=0;i<70;i++){var f=r();hair(110+r()*6,Y-13,222+r()*16,Y-34+f*20,.05,1.5,v(hex('#c9a26c'),.4),.95)}foam(62,184,Y-31,Y-10,F[1],4);
      g.strokeStyle='#8f2f1c';g.lineWidth=2.6;[104,109].forEach(function(x){g.beginPath();g.moveTo(x,Y-31);g.lineTo(x+1,Y+16);g.stroke()});
      function leg(P,w){g.strokeStyle='#6b3a14';g.lineWidth=w+1.4;g.beginPath();P.forEach(function(p,q){q?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])});g.stroke();g.strokeStyle='#d98a2c';g.lineWidth=w-.4;g.stroke();for(var k=0;k<P.length-1;k++)for(var q=.15;q<1;q+=.22){var x=P[k][0]+(P[k+1][0]-P[k][0])*q,y=P[k][1]+(P[k+1][1]-P[k][1])*q;g.fillStyle='#4e260c';g.beginPath();g.arc(x,y,w*.42,0,7);g.fill()}}
      leg([[142,Y-4],[196,Y-52],[240,Y+42]],4.4);g.fillStyle='#6b3a14';g.beginPath();g.arc(196,Y-52,3.8,0,7);g.fill();leg([[108,Y+6],[92,Y+36],[78,Y+58]],3);leg([[108,Y+8],[126,Y+38],[124,Y+62]],3);
      g.fillStyle='#1b1512';g.beginPath();g.arc(76,Y-16,4.2,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(74.6,Y-17.4,1.2,0,7);g.fill()}
  })[id]();
  function spentWings(x,k){wing([[x-2,Y-5],[x-34*k,Y-30*k],[x-34*k,Y-78*k],[x-4*k,Y-84*k],[x+24*k,Y-72*k],[x+22*k,Y-26*k]],hex('#dbe5ec'),.62,{b:12,n:40,fan:1.1});wing([[x-2,Y+5],[x-40*k,Y+22*k],[x-46*k,Y+58*k],[x-16*k,Y+68*k],[x+16*k,Y+62*k],[x+22*k,Y+24*k]],hex('#e6eef3'),.74,{b:12,n:40,fan:1.1})}

  /* The real thing */
  function insect(){
    function legs(L,col,w){L.forEach(function(P){g.strokeStyle=css(mix(col,BLACK,.35));g.lineWidth=w;g.beginPath();P.forEach(function(p,q){q?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])});g.stroke();g.strokeStyle=css(mix(col,WHITE,.25),.6);g.lineWidth=w*.4;g.stroke()})}
    // smooth, ringed abdomen that curves up at the tail
    function abdomen(x0,x1,h0,h1,col,rib,lift,n){for(var k=n-1;k>=0;k--){var t=k/n,x=x0+(x1-x0)*(t+.5/n),h=h0+(h1-h0)*t,y=Y-lift*t*t,G=g.createLinearGradient(0,y-h,0,y+h);G.addColorStop(0,css(mix(col,WHITE,.45)));G.addColorStop(.4,css(col));G.addColorStop(1,css(mix(col,BLACK,.5)));g.fillStyle=G;g.beginPath();g.ellipse(x,y,(x1-x0)/n*.72,h,-lift*t/90,0,7);g.fill();g.strokeStyle=css(mix(rib,BLACK,.2),.8);g.lineWidth=1.5;g.beginPath();g.ellipse(x,y,(x1-x0)/n*.62,h*.96,-lift*t/90,-1.3,1.3);g.stroke()}}
    function thorax(x,rx,ry,col){var G=g.createRadialGradient(x-rx*.3,Y-ry*.6,1,x,Y,rx*1.2);G.addColorStop(0,css(mix(col,WHITE,.5)));G.addColorStop(.45,css(col));G.addColorStop(1,css(mix(col,BLACK,.55)));g.fillStyle=G;g.beginPath();g.ellipse(x,Y-2,rx,ry,0,0,7);g.fill()}
    function face(x,q,col,eye){thorax(x,q,q*.92,col);g.fillStyle=eye;g.beginPath();g.ellipse(x-q*.15,Y-3-q*.2,q*.56,q*.62,0,0,7);g.fill();g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.arc(x-q*.35,Y-3-q*.5,q*.15,0,7);g.fill()}
    var W={bwo:['#7d8893',84],pmd:['#cfd8d3',86],march:['#a98a5e',86]}[id];
    if(W){var big=id==='march'?1.18:1,h=W[1];[-1,0,1].forEach(function(k){if(k||id==='march')hair(196*big,Y-26,196*big+74,Y-52+k*17,.06*k-.04,1.5,mix(b,BLACK,.45),.95)});
      wing([[104,Y-9],[92,Y-h*.6],[116,Y-h*1.03],[148,Y-h],[172,Y-h*.72],[146,Y-18]],mix(hex(W[0]),BLACK,.12),.6,{b:20,n:15,vein:1,fan:1.25,mott:id==='march'?[84,56,32]:0});
      abdomen(112,200*big,9.5*big,3.6,b,rb,26,10);wing([[98,Y-9],[80,Y-h*.58],[98,Y-h*1.02],[132,Y-h*1.02],[160,Y-h*.72],[138,Y-18]],hex(W[0]),.8,{b:22,n:16,vein:1,fan:1.25,mott:id==='march'?[84,56,32]:0});
      legs([[[92,Y+6],[72,Y+24],[52,Y+22],[42,Y+36]],[[98,Y+8],[92,Y+34],[80,Y+58],[72,Y+61]],[[112,Y+7],[128,Y+32],[126,Y+60],[134,Y+63]]],mix(b,hex('#8a6a3c'),.4),2.4);thorax(101,20*big,13.5*big,mix(b,BLACK,.12));face(75,9.5*big,mix(b,BLACK,.1),id==='pmd'?'#8a4a24':'#3a2a20')}
    else if(id==='trico'||id==='rusty'){[0,1,2].forEach(function(k){if(k<2||id==='trico')hair(190,Y-3,272,Y-24+k*20,.05*(k-1),1.4,hex('#aeb8c0'),.95)});
      function sw(P,a){wing(P,hex('#dfe9ef'),a,{b:18,n:15,vein:1,fan:1.1})}sw([[98,Y-6],[66,Y-34],[70,Y-84],[104,Y-88],[136,Y-78],[128,Y-28]],.62);abdomen(114,194,8,3.8,b,rb,4,10);legs([[[92,Y+7],[74,Y+24],[58,Y+24]],[[108,Y+8],[122,Y+30],[138,Y+36]]],mix(b,BLACK,.1),2);sw([[96,Y+5],[56,Y+20],[50,Y+60],[82,Y+72],[118,Y+70],[126,Y+26]],.72);thorax(102,20,13,mix(b,BLACK,.25));face(77,9,mix(b,BLACK,.2),id==='rusty'?'#6b2414':'#15171a')}
    else if(id==='midge'){[[-1,86],[1,84]].forEach(function(q){for(i=0;i<20;i++){var t=i/20,x=78-t*34,y=Y-8-t*16+q[0]*4;hair(x,y,x-5-r()*7,y-8+r()*16,0,.8,hex('#6d747c'),.8)}hair(80,Y-7,44,Y-26+q[0]*4,.05,1.4,hex('#3d434a'),1)});
      legs([[[92,Y+5],[70,Y-24],[34,Y+42]],[[98,Y+6],[96,Y+34],[82,Y+64]],[[108,Y+6],[140,Y+22],[164,Y+62]],[[106,Y+4],[134,Y-18],[196,Y+44]]],hex('#4a5058'),1.8);abdomen(110,214,6,4,b,rb,-4,11);wing([[108,Y-7],[126,Y-34],[176,Y-34],[204,Y-20],[190,Y-6],[150,Y-3]],hex('#d5dee5'),.72,{b:8,n:12,vein:1,fan:.7});thorax(98,17,14,hex('#33383f'));face(80,7.5,hex('#23272c'),'#0e1012')}
    else if(id==='hopper'){var gr=hex('#c6b23e');[-1,1].forEach(function(k){hair(66,Y-16,26,Y-46+k*7,.12*k,2,hex('#6a5320'),1)});abdomen(112,240,15,7,hex('#d6c04a'),hex('#8a7422'),8,11);
      legs([[[92,Y+8],[72,Y+34],[58,Y+52],[46,Y+54]],[[108,Y+10],[116,Y+40],[104,Y+62]]],hex('#a88b34'),4);
      var G=g.createLinearGradient(0,Y-26,0,Y+4);G.addColorStop(0,'#c9a466');G.addColorStop(1,'#7d5c30');g.fillStyle=G;g.beginPath();g.moveTo(100,Y-16);g.bezierCurveTo(140,Y-30,220,Y-26,262,Y-8);g.bezierCurveTo(220,Y+2,150,Y+3,104,Y+1);g.closePath();g.fill();for(i=0;i<24;i++){g.fillStyle='rgba(70,46,22,.5)';g.beginPath();g.ellipse(125+r()*118,Y-16+r()*14,2+r()*3.4,1+r()*1.5,.1,0,7);g.fill()}
      g.strokeStyle='#6b5420';g.lineWidth=5;g.beginPath();g.moveTo(204,Y-64);g.lineTo(256,Y+46);g.lineTo(268,Y+48);g.stroke();g.fillStyle='#8f8030';g.beginPath();g.moveTo(134,Y+6);g.bezierCurveTo(144,Y-20,182,Y-60,204,Y-68);g.bezierCurveTo(210,Y-62,184,Y-22,146,Y+12);g.closePath();g.fill();g.strokeStyle='#55491a';g.lineWidth=1.4;for(i=0;i<8;i++){g.beginPath();g.moveTo(148+i*6.5,Y-4-i*7.4);g.lineTo(157+i*6,Y-1-i*7.4);g.stroke()}for(i=0;i<9;i++){g.lineWidth=1.3;g.beginPath();g.moveTo(218+i*4,Y-34+i*8.4);g.lineTo(225+i*4,Y-36+i*8.4);g.stroke()}
      thorax(98,25,19,hex('#b7a23a'));g.fillStyle=css(gr);g.beginPath();g.moveTo(60,Y-22);g.quadraticCurveTo(80,Y-28,86,Y-16);g.lineTo(86,Y+12);g.quadraticCurveTo(66,Y+18,58,Y+6);g.closePath();g.fill();g.fillStyle='#3a2a16';g.beginPath();g.ellipse(71,Y-12,5,7,.1,0,7);g.fill();g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.arc(69,Y-15,1.5,0,7);g.fill()}
    else{var k=id==='ocaddis'?1.16:1;[-1,1].forEach(function(q){hair(72,Y-10,20-k*8,Y-58+q*12,.1*q,1.7,mix(hex('#6b5030'),BLACK,.1),1)});abdomen(104,186*k,11*k,6,b,rb,-2,9);
      legs([[[90,Y+7],[70,Y+28],[52,Y+30],[42,Y+40]],[[98,Y+9],[94,Y+38],[80,Y+60]],[[112,Y+9],[134,Y+34],[136,Y+62],[146,Y+64]]],hex(id==='ocaddis'?'#a5642c':'#9a7c4c'),2.6);thorax(94,18*k,13*k,mix(b,BLACK,.3));face(74,9*k,mix(b,BLACK,.35),'#1d1712');
      wing([[88,Y-12],[120,Y-46*k],[190*k,Y-44*k],[236*k,Y-6],[214*k,Y+10],[140,Y+8]],hex(id==='ocaddis'?'#a3703c':'#b9986a'),.97,{b:-2,n:20,vein:1,fan:.75,mott:id==='ocaddis'?[84,48,22]:[104,78,46]})}}
  return c}

// Trim the empty edges so every pattern fills its frame, big or small
function framed(id,natural,w,h){var K=3,c=paint(id,natural,K),W=c.width,H=c.height,d=c.getContext('2d').getImageData(0,0,W,H).data,x,y,a=W,b=H,e=0,f=0;
  for(y=0;y<H;y+=2)for(x=0;x<W;x+=2)if(d[(y*W+x)*4+3]>40){if(x<a)a=x;if(x>e)e=x;if(y<b)b=y;if(y>f)f=y}
  a-=3;b-=3;e+=5;f+=5;var k=Math.min((w-8)/(e-a),(h-8)/(f-b),w/320/K*1.42),o=document.createElement('canvas'),g=o.getContext('2d');o.width=w;o.height=h;g.imageSmoothingQuality='high';g.drawImage(c,a,b,e-a,f-b,(w-(e-a)*k)/2,natural?(h-(f-b)*k)/2:h-(f-b)*k-2,(e-a)*k,(f-b)*k);c.width=c.height=0;return o}

/* As an <img>. Painted once at twice its size and kept. */
var cache={};
function url(id,natural){var k=id+(natural?'n':'');if(!cache[k]){var c=framed(id,natural,natural?640:400,natural?384:240);cache[k]=c.toDataURL();c.width=c.height=0}return cache[k]}
function fly(id,natural){return'<img class="fly" src="'+url(id,natural)+'" width="160" height="96" alt="" draggable="false">'}
root.Art={fly:fly,B:B,paint:paint,framed:framed};
})(this);
