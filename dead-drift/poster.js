/* Dead Drift: the catch, as a screen-printed park poster. The river you're on in a handful of flat inks, a big sun, and your trout leaping across it.
   Then a ruler runs out under the fish and counts up its length. Nothing here tries to look real: no gradients, no shading, just shapes and few colors.
   Everything is drawn with paths, so it's sharp on any screen and needs nothing to download. game.js says when to start and what a press does. */
(function(root){
'use strict';
var S=root.Sim,P=root.Fish,clamp=S.clamp,lerp=S.lerp,smooth=S.smooth,PI=Math.PI;
function hex(h){return Array.isArray(h)?h:[1,3,5].map(function(i){return parseInt(h.substr(i,2),16)})}
function mix(a,b,t){a=hex(a);b=hex(b);return[0,1,2].map(function(i){return a[i]+(b[i]-a[i])*t})}
function ink(c,a){c=hex(c);return'rgba('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+','+(a===undefined?1:a)+')'}
function canvas(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c}
// settles a little past where it's going, then comes back
function back(t){t=clamp(t,0,1)-1;return 1+t*t*(2.3*t+1.3)}
function out(t){t=1-clamp(t,0,1);return 1-Math.pow(t,2.2)}

/* ---------- The land ----------
   far: what stands on the horizon, near: the trees in front of it, n: how many of them, snow: white on the tops */
var LAND={rapidan:['hills','round',1.2],slough:['peaks','pine',.25,1],northfork:['bluff','round',.9],ausable:['flat','pine',1.2],madison:['peaks','round',.12,1],platte:['domes','pine',.4],battenkill:['hills','round',.6],
  henrysfork:['peaks','pine',1.3,1],kern:['domes','pine',.22],lane:['hills','round',1],littlepiney:['bluff','round',1.1],crane:['flat','round',.4],timber:['hills','round',.3],black:['hills','pine',.7],willow:['mesa','pine',.5],
  herman:['peaks','pine',.35,1],eagle:['peaks','pine',1.5,1]};
// lowest band of sky first; then the sun and its rays
var SKY={dawn:['#f8e6bb','#f3cd93','#e9ab78','#d98a6a','#fff6da'],day:['#f3edd2','#d3e2cf','#a5cbc6','#7db3b8','#fff8e0'],dusk:['#f9d083','#f0a057','#dc7143','#b34e3e','#ffefbc'],gray:['#e6e5d5','#cbd3cb','#aab9b6','#8da2a3','#f4f2e4'],night:['#48699a','#325083','#223a66','#162a4d','#f3edd3']};
var INK='#14242a',PAPER='#f4ecd6';

function ridge(kind,r,W,base,h,snow){ // points along the top of a range, left to right
  var p=[[-20,base]],x,i,n;
  if(kind==='peaks'){n=Math.max(3,Math.round(W/(h*1.5)));p=[[-20,base-h*.3]];for(i=0;i<n;i++){var a=(i+.5+(r()-.5)*.5)/n*W,q=h*(.62+r()*.42),w=W/n*.5;p.push([a-w*(.55+r()*.2),base-q*(.42+r()*.12)],[a-w*.22,base-q*(.72+r()*.08)],[a,base-q],[a+w*.18,base-q*(.80+r()*.06)],[a+w*(.5+r()*.2),base-q*(.45+r()*.12)],[a+w*.95,base-h*(.22+r()*.12)])}p.push([W+20,base-h*.3])}
  else if(kind==='mesa'){x=-20;p=[];while(x<W+20){var mw=h*(1.2+r()*1.8),mh=h*(.55+r()*.45),v=h*(.15+r()*.15);p.push([x,base-v],[x+h*.22,base-mh*.7],[x+h*.26,base-mh],[x+h*.26+mw,base-mh],[x+h*.32+mw,base-mh*.66],[x+h*.58+mw,base-v]);x+=mw+h*(.9+r()*.8)}}
  else if(kind==='bluff'){p=[[-20,base-h*.95],[W*.16,base-h*.92],[W*.22,base-h*.82],[W*.25,base-h*.40]];for(i=0;i<=8;i++)p.push([W*lerp(.30,1.03,i/8),base-h*(.30+.22*Math.sin(i*.9+r()))])}
  else{n=kind==='flat'?1.2:kind==='domes'?3.4:2.3;var a1=r()*6,a2=r()*6,k=kind==='flat'?.35:1;for(i=0;i<=60;i++){x=i/60;var y=kind==='domes'?Math.pow(Math.abs(Math.sin(x*n*PI+a1)),.55)*.72+.2*Math.abs(Math.sin(x*7+a2)):.55+.3*Math.sin(x*n*PI+a1)+.15*Math.sin(x*n*6+a2);p.push([x*(W+40)-20,base-h*k*y])}}
  p.snow=snow;return p}
function under(g,p,floor){g.beginPath();g.moveTo(p[0][0],floor);p.forEach(function(q){g.lineTo(q[0],q[1])});g.lineTo(p[p.length-1][0],floor);g.closePath()}
function pine(g,x,y,h){var i,n=4;g.moveTo(x,y-h);for(i=1;i<=n;i++){g.lineTo(x+h*.27*(i/n),y-h*(1-i/n*.88));if(i<n)g.lineTo(x+h*.27*(i/n)*.55,y-h*(1-i/n*.88))}g.lineTo(x+h*.04,y-h*.12);g.lineTo(x+h*.04,y+4);g.lineTo(x-h*.04,y+4);g.lineTo(x-h*.04,y-h*.12);for(i=n;i>0;i--){if(i<n)g.lineTo(x-h*.27*(i/n)*.55,y-h*(1-i/n*.88));g.lineTo(x-h*.27*(i/n),y-h*(1-i/n*.88))}g.closePath()}
function round(g,x,y,h){function b(a,c,r){g.moveTo(x+a*h+r*h,y-c*h);g.arc(x+a*h,y-c*h,r*h,0,7)}b(0,.68,.31);b(-.24,.46,.24);b(.25,.48,.25);b(.02,.38,.26);g.rect(x-h*.035,y-h*.3,h*.07,h*.3+4)}

/* ---------- The trout ----------
   One outline from fishart.js, filled with five flat inks from back to belly, then its markings. It really bends: every point goes through at(). */
var FACE={brown:{spot:'#2e2210',n:46,r:.0085,dot:'#c8402c',ring:'#f2dfae'},rainbow:{spot:'#26312b',n:150,r:.0040,all:1,stripe:.95,red:'#d8566a',tail:1},brook:{spot:'#e9d58c',n:58,r:.0068,dot:'#d9452f',ring:'#7fb0c8',edge:1,squig:1},
  cutthroat:{spot:'#2f2814',n:80,r:.0062,back:1,slash:'#e2542a',tail:1},golden:{spot:'#2c2a16',n:46,r:.0060,back:1,far:1,stripe:.9,red:'#cf3f24',parr:1,tail:1}};
function trout(f){
  var r=S.rng((f.seed||1)^0x51ab),o=P.SP[f.sp]||P.SP.brown,base=FACE[o.like||f.sp]||FACE.brown,pale=f.morph==='albino',pie=f.morph==='piebald',m={},k,sh=P.shape(f.seed,f.len),R=o.ramp,i,j;
  for(k in base)m[k]=base[k];if(o.stripe!==undefined)m.stripe=o.stripe*1.1;if(o.red)m.red=o.red;if(o.slash)m.slash=typeof o.slash==='string'?o.slash:'#e2542a';if(o.parr!==undefined)m.parr=o.parr;if(o.plain){m.squig=0;m.dot='#e79a86';m.ring=null}if(f.sp==='tiger'){m.squig=2;m.n=0;m.dot=null}if(f.sp==='steelhead')m.n=110;
  function tone(s){for(var i=0;i<R.length-2&&R[i+1][0]<s;)i++;return mix(R[i][1],R[i+1][1],clamp((s-R[i][0])/(R[i+1][0]-R[i][0]),0,1))}
  // punchier than life: print inks
  function rich(c,k){var l=(c[0]+c[1]+c[2])/3;return c.map(function(v){return clamp(l+(v-l)*(k||1.28),0,255)})}
  var C=pale?['#eec98c','#f5dba6','#fae9c2','#fdf3dc','#fffaf0'].map(hex):[tone(-.88),tone(-.42),tone(.02),tone(.42),tone(.86)].map(function(c){return rich(c)});
  var fin=pale?hex('#f6cfa0'):rich(hex(o.fin2),1.35),dark=pale?hex('#c98a5a'):mix(C[0],'#0d1412',.45),spots=[],dots=[],sq=[];if(pale){m.spot=null;m.dot=m.dot?'#e08a6a':null;m.ring=null}
  // markings, scattered so none of them touch
  function clear(t,y,d,L){for(var q=0;q<L.length;q++)if(Math.hypot(L[q][0]-t,L[q][1]-y)<d+L[q][2])return false;return true}
  for(i=0;m.spot&&i<m.n*14&&spots.length<m.n;i++){var t=lerp(m.far?.52:.10,.86,m.back?Math.pow(r(),.6):r()),q=m.all?r()*1.15:Math.pow(r(),1.2)*(m.back?1.2:1.15),y=lerp(sh.top(t),sh.bot(t),(.07+q*.60)),z=m.r*(.7+r()*.65);if(t<.20&&q>.62)continue;if(clear(t,y,z+(m.all?.004:.008),spots))spots.push([t,y,z])}
  for(i=0;m.dot&&i<400&&dots.length<15;i++){t=.24+r()*.58;y=lerp(sh.top(t),sh.bot(t),.40+r()*.26);if(clear(t,y,.013,spots)&&clear(t,y,.03,dots))dots.push([t,y,.0058+r()*.0022])}
  if(m.squig)for(i=0;i<(m.squig>1?130:70);i++){t=.17+r()*.70;q=.05+r()*(m.squig>1?.62:.24);y=lerp(sh.top(t),sh.bot(t),q);var a0=r()*3.1;sq.push([t,y,a0,.010+r()*.010,(r()-.5)*2])}
  var patch=[];if(pie)for(i=0;i<9;i++)patch.push([.12+r()*.7,(r()-.45)*.13,.03+r()*.05,r()*6]);

  // L: length in px. bend: how far head and tail curl the same way. ph, amp: the wave of a tail beat
  return function(g,L,bend,ph,amp,fan){
    var N=48,X=[],Y=[],A=[],x=0,y=0,i;for(i=0;i<=N;i++){var t=i/N*1.02,a=bend*(t-.42)*1.9+amp*Math.pow(t,1.6)*Math.sin(ph-t*4.6);A.push(a);X.push(x);Y.push(y);x+=Math.cos(a)/N*1.02;y+=Math.sin(a)/N*1.02}
    var ci=Math.round(.42*N),cx=X[ci],cy=Y[ci];
    function at(t,v){var q=clamp(t/1.02*N,0,N-.001),i=q|0,k=q-i,a=lerp(A[i],A[i+1],k);return[(lerp(X[i],X[i+1],k)-cx+Math.sin(a)*v)*L,(lerp(Y[i],Y[i+1],k)-cy-Math.cos(a)*v)*L]}
    function poly(p,close){g.beginPath();p.forEach(function(q,i){var c=at(q[0],q[1]);i?g.lineTo(c[0],c[1]):g.moveTo(c[0],c[1])});if(close!==false)g.closePath()}
    // a fin: root line a to b, and its outer edge as points; rays fan from one to the other
    function fold(a,b,e,c,edge){var q=[],i,n=14;function rim(u){var s=u*(e.length-1),j=Math.min(e.length-2,s|0),k=s-j,p0=e[Math.max(0,j-1)],p1=e[j],p2=e[j+1],p3=e[Math.min(e.length-1,j+2)];return[0,1].map(function(m){return .5*(2*p1[m]+(p2[m]-p0[m])*k+(2*p0[m]-5*p1[m]+4*p2[m]-p3[m])*k*k+(3*p1[m]-p0[m]-3*p2[m]+p3[m])*k*k*k)})}
      q.push(a);for(i=0;i<=n;i++)q.push(rim(i/n));q.push(b);poly(q);g.fillStyle=ink(c);g.fill();
      g.strokeStyle=ink(mix(c,dark,.55));g.lineWidth=L*.0026;g.lineCap='round';for(i=1;i<8;i++){var u=i/8,o1=rim(u),i1=[lerp(a[0],b[0],u),lerp(a[1],b[1],u)];poly([[lerp(i1[0],o1[0],.25),lerp(i1[1],o1[1],.25)],[lerp(i1[0],o1[0],.86),lerp(i1[1],o1[1],.86)]],false);g.stroke()}
      if(edge){g.strokeStyle='#fff8e8';g.lineWidth=L*.0075;poly([[lerp(a[0],rim(0)[0],.35)+.003,lerp(a[1],rim(0)[1],.35)],[rim(0)[0]+.003,rim(0)[1]+.002],rim(.10)],false);g.stroke()}
      g.strokeStyle=ink(dark);g.lineWidth=L*.0042;g.lineJoin='round';poly(q);g.stroke()}
    var T=sh.top,B=sh.bot,e=m.edge,tf=m.squig||e?C[1]:C[2],fc=(o.like||f.sp)==='brook'||f.sp==='brown'||f.sp==='golden'?fin:mix(fin,C[2],.35),w=fan||0;
    // the far pair, then tail and the fins along the back
    fold([.225,B(.225)+.02],[.262,B(.262)+.01],[[.300,B(.26)-.050-w*.03],[.335,B(.26)-.050-w*.03],[.330,B(.26)-.02]],mix(fc,dark,.38));
    fold([.862,T(.862)*.9],[.862,B(.862)*.9],[[.985,.112],[1.006,.104],[.978,.045],[.966,0],[.978,-.045],[1.006,-.104],[.985,-.112]],e?mix(fc,C[1],.45):mix(tf,fc,.45));
    fold([.405,T(.405)-.012],[.535,T(.535)-.012],[[.432,T(.42)+.082],[.462,T(.44)+.086],[.530,T(.5)+.050],[.560,T(.535)+.014]],mix(C[1],fc,.30));
    fold([.735,T(.735)-.006],[.760,T(.760)-.006],[[.762,T(.745)+.030],[.786,T(.75)+.034],[.784,T(.76)+.014]],mix(C[1],fc,.45));
    fold([.490,B(.49)+.012],[.545,B(.545)+.012],[[.520,B(.5)-.056],[.556,B(.5)-.060],[.584,B(.545)-.018]],fc,e);
    fold([.672,B(.672)+.010],[.752,B(.752)+.010],[[.700,B(.68)-.064],[.735,B(.69)-.066],[.782,B(.752)-.012]],fc,e);
    // the body
    var out=[],n=70;for(i=0;i<=n;i++)out.push([i/n*.882,T(i/n*.882)]);for(i=n;i>=0;i--)out.push([i/n*.882,B(i/n*.882)]);
    g.save();poly(out);g.fillStyle=ink(C[4]);g.fill();g.clip();
    [[.82,C[3]],[.60,C[2]],[.40,C[1]],[.19,C[0]]].forEach(function(b,j){var p=[],k=pale?1:1;for(i=0;i<=n;i++){t=i/n*.9;p.push([t,.12])}for(i=n;i>=0;i--){t=i/n*.9;var v=b[0]+.028*Math.sin(t*17+j*2)+.014*Math.sin(t*41+j)-.05*smooth(.16,.02,t);p.push([t,lerp(T(t),B(t),v*k)])}poly(p);g.fillStyle=ink(b[1]);g.fill()});
    if(m.stripe){var st=[],v0=pale?.35:1;for(i=0;i<=n;i++){t=lerp(.10,.87,i/n);st.push([t,lerp(T(t),B(t),.455)+.019*Math.sin(i/n*PI)*(1+.25*Math.sin(t*37))])}for(i=n;i>=0;i--){t=lerp(.10,.87,i/n);st.push([t,lerp(T(t),B(t),.455)-.021*Math.sin(i/n*PI)*(1+.25*Math.sin(t*31+2))])}poly(st);g.fillStyle=ink(m.red||'#d8566a',clamp(m.stripe,0,1)*v0);g.fill()}
    if(m.parr&&!pale)for(i=0;i<9;i++){t=.27+i*.066;var pp=[];for(var j=0;j<14;j++){var u=j/14*6.283;pp.push([t+.013*Math.cos(u),lerp(T(t),B(t),.47)+.027*Math.sin(u)])}poly(pp);g.fillStyle=ink(mix(C[0],C[1],.6),.42);g.fill()}
    sq.forEach(function(s){var c=Math.cos(s[2]),d=Math.sin(s[2]);poly([[s[0]-c*s[3],s[1]-d*s[3]],[s[0]+d*s[3]*.5*s[4],s[1]-c*s[3]*.5*s[4]],[s[0]+c*s[3],s[1]+d*s[3]]],false);g.strokeStyle=ink(pale?C[1]:mix(C[3],'#f0dc9c',.55));g.lineWidth=L*.0052;g.lineCap=g.lineJoin='round';g.stroke()});
    function dab(s,c,k){var p=at(s[0],s[1]);g.fillStyle=ink(c);g.beginPath();g.arc(p[0],p[1],s[2]*L*(k||1),0,7);g.fill()}
    spots.forEach(function(s){dab(s,m.spot)});dots.forEach(function(s){if(m.ring)dab(s,m.ring,1.75);dab(s,m.dot)});
    patch.forEach(function(s){var q=[];for(var j=0;j<18;j++){var u=j/18*6.283,k=1+.22*Math.sin(u*3+s[3]);q.push([s[0]+Math.cos(u)*s[2]*1.4*k,s[1]+Math.sin(u)*s[2]*.8*k])}poly(q);g.fillStyle='#f7eeda';g.fill()});
    // head: a flat cap, the gill plate, the throat slash
    var hd=pale?C[1]:mix(rich(hex(o.head)),C[1],.25),cap=[],gc=pale?C[2]:mix(C[2],hd,.35);for(i=0;i<=20;i++){u=i/20;cap.push([.192+.016*Math.sin(u*PI)-.02*(1-u)*(1-u),lerp(T(.18),B(.19)*.80,u)])}cap.push([.13,B(.13)],[.0,-.06],[-.01,.0],[.0,.1],[.12,.12]);poly(cap);g.fillStyle=ink(gc);g.fill();
    cap=[[-.01,.12],[-.01,-.004]];for(i=0;i<=16;i++){u=i/16;cap.push([u*.186,lerp(-.006,T(.18)*.40,u*u)+.006*Math.sin(u*PI)])}cap.push([.18,.12]);poly(cap);g.fillStyle=ink(hd);g.fill();
    if(m.stripe&&!pale){poly([[.118,-.004],[.150,.016],[.188,.008],[.186,-.030],[.150,-.034],[.122,-.022]]);g.fillStyle=ink(m.red||'#d8566a',.75*clamp(m.stripe,0,1));g.fill()}
    if(m.slash){poly([[.060,B(.06)-.004],[.090,B(.09)+.013],[.176,B(.17)+.021],[.166,B(.16)-.004]]);g.fillStyle=ink(m.slash);g.fill()}
    if(m.all||f.sp==='brown'||m.back)for(i=0;i<7;i++)dab([.075+i*.016,T(.075+i*.016)*(.45+.30*((i*7)%3)/2),.0036],m.spot||C[1]);
    g.lineCap='round';g.strokeStyle=ink(dark);g.lineWidth=L*.0048;var gl=[];for(i=0;i<=18;i++){u=i/18;gl.push([.193+.016*Math.sin(u*PI)-.02*(1-u)*(1-u),lerp(T(.18)*.62,B(.19)*.80,u)])}poly(gl,false);g.stroke();
    g.lineWidth=L*.0034;gl=[];for(i=0;i<=12;i++){u=i/12;gl.push([.148+.010*Math.sin(u*PI),lerp(.018,-.044,u)])}poly(gl,false);g.stroke();
    g.lineWidth=L*.0052;poly([[-.004,-.0125],[.030,-.0205],[.062,-.0270],[.088,-.0310],[.094,-.0275]],false);g.stroke();g.restore();
    g.strokeStyle=ink(dark);g.lineWidth=L*.0056;g.lineJoin='round';poly(out);g.stroke();
    var ey=[.074,.0135];dab([ey[0],ey[1],.0148],dark);dab([ey[0],ey[1],.0118],pale?'#f0a090':o.iris);dab([ey[0]-.0006,ey[1],.0070],pale?'#b5202a':'#0a0d0c');dab([ey[0]-.0035,ey[1]+.0035,.0024],'#fffdf2');
    // the near front fin goes over everything
    fold([.214,B(.214)+.022],[.232,B(.232)+.006],[[.258,B(.24)-.062-w*.045],[.296,B(.24)-.074-w*.045],[.318,B(.24)-.040-w*.02],[.300,B(.24)-.012]],fc,e)}}

/* ---------- The poster ---------- */
var LOOK=1.35;
function make(o){ // o.calm
  var L=null,calm=o.calm;
  function start(e){ // f, id: the river's id, land: its colors (Scene.land), season, water, night, cloud, day: 0 dawn to 1 dusk, seed
    var sk=e.night?'night':e.cloud>.62?'gray':e.day<.2?'dawn':e.day>.76?'dusk':'day';
    L={e:e,f:e.f,sky:SKY[sk],sk:sk,t:0,held:false,armed:false,press:0,key:'',fish:trout(e.f),drops:[],shake:0,hit:0};var r=S.rng(e.f.seed||3);
    for(var i=0;i<22;i++)L.drops.push({a:-2.6+r()*1.9,v:.35+r()*.75,r:.006+r()*r()*.016,t:.20+r()*.22});return L}

  /* Each layer is printed once, then slid into place */
  function print(W,H,q){var e=L.e,r=S.rng(e.seed||5),K=LAND[e.id]||['hills','round',.7],sky=L.sky,G=e.land.g[e.season].map(hex),tall=H>W,hz=H*(tall?.60:.585),h=Math.min(H*.36,W*.42),nt=e.night,far=sky[1],i,x,lay=[];
    function layer(paint){var c=canvas(W*q,H*q),g=c.getContext('2d');g.scale(q,q);paint(g);lay.push(c)}
    function tint(c,k){c=mix(c,far,k);return nt?mix(c,'#132544',.62):c}
    var stone=hex(e.land.rock),winter=e.season==='winter'&&(e.land.snow||0)>.4;
    layer(function(g){var R=ridge(K[0],r,W,hz,h*(K[0]==='flat'?.8:1),K[3]),a=tint(mix(stone,sky[3],.45),.34),b=tint(mix(stone,sky[3],.25),.12);under(g,R,H);g.fillStyle=ink(a);g.fill();g.save();g.clip();
      // the side away from the sun, cut out in one darker ink
      if(K[0]==='peaks'){for(i=3;i<R.length-1;i+=6){var p=R[i];g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[0]+h*.05,p[1]+h*.24);g.lineTo(p[0]-h*.05,p[1]+h*.40);g.lineTo(p[0]+h*.09,p[1]+h*.62);g.lineTo(p[0]+h*.02,hz+9);g.lineTo(p[0]+h*1.5,hz+9);g.lineTo(R[i+2][0],R[i+2][1]);g.lineTo(R[i+1][0],R[i+1][1]);g.closePath();g.fillStyle=ink(b);g.fill()}
        if(K[3])for(i=3;i<R.length-1;i+=6){p=R[i];var s=h*(winter?.34:.20);g.beginPath();g.moveTo(p[0],p[1]-2);g.lineTo(p[0]+s*1.1,p[1]+s*1.0);g.lineTo(p[0]+s*.62,p[1]+s*.72);g.lineTo(p[0]+s*.34,p[1]+s*1.12);g.lineTo(p[0]+s*.02,p[1]+s*.70);g.lineTo(p[0]-s*.36,p[1]+s*1.05);g.lineTo(p[0]-s*.58,p[1]+s*.78);g.lineTo(p[0]-s*1.2,p[1]+s*1.12);g.closePath();g.fillStyle=ink(nt?'#b9c8e2':'#fbf6e6');g.fill()}}
      else if(K[0]==='mesa'||K[0]==='bluff'){g.fillStyle=ink(b,.75);for(i=0;i<3;i++)g.fillRect(-20,hz-h*(.72-i*.24),K[0]==='bluff'?W*.245+20:W+40,h*.07)}
      else{g.translate(W*.05,h*.20);under(g,R,H);g.fillStyle=ink(b);g.fill()}g.restore()});
    layer(function(g){var R=ridge('hills',r,W,hz,h*.42),c=winter?tint('#e9efee',.12):tint(G[1],.26);under(g,R,H);g.fillStyle=ink(c);g.fill();g.save();g.clip();g.translate(-W*.04,h*.13);under(g,R,H);g.fillStyle=ink(winter?tint('#cddbe0',.05):tint(G[0],.10));g.fill();g.restore()});
    layer(function(g){var n=Math.round(W/H*17*K[2]),base=hz+H*.02,T=[],d=tint(mix(K[1]==='pine'?hex('#22402f'):G[0],'#10211c',.28),.0);for(i=0;i<n;i++){x=(i+.2+r()*.6)/n*W;var side=Math.abs(x/W-.5)*2;T.push([x,H*(.09+r()*.07)*(.75+.65*side)])}
      if(K[2]<.5)T=T.map(function(p,i){return[i%2?W*(.80+r()*.2):W*r()*.2,p[1]*1.05]});g.fillStyle=ink(d);g.beginPath();T.forEach(function(p){(K[1]==='pine'?pine:round)(g,p[0],base,K[1]==='pine'?p[1]*1.35:p[1])});g.fill('nonzero');
      g.beginPath();g.moveTo(-5,H);g.lineTo(-5,base-4);for(i=0;i<=30;i++)g.lineTo(i/30*(W+10)-5,base-3+Math.sin(i*1.3)*H*.006);g.lineTo(W+5,H);g.fill()});
    // the river: five inks of its own water, each edge a different slow wave
    var wt=nt?mix(e.water,'#0f2348',.72):mix(e.water,'#1f6f7c',.30);L.wt=wt;L.hz=hz+H*.035;
    // a little tooth to the paper, over everything
    var gr=canvas(256,256),gg=gr.getContext('2d'),im=gg.createImageData(256,256);for(i=0;i<65536;i++){var v=r();im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=v>.5?255:0;im.data[i*4+3]=v>.985||v<.02?26:Math.abs(v-.5)*14}gg.putImageData(im,0,0);L.grain=gr;L.lay=lay}

  /* down is whether a thumb or key is on the glass at all. The one that was pulling the fish in is usually still there, so nothing counts until you've
     had a look at the fish, lifted it, and pressed again; and a stray tap isn't a hold.
     Returns '' or what just happened: 'splash' (it leaves the water), 'tick' (an inch goes by on the ruler), 'ready' (a press counts from now on) or 'held' */
  function step(dt,hold,down){var ev='';L.t+=dt;if(!L.hit&&L.t>.16){L.hit=1;ev='splash'}var n=Math.floor(run()*L.f.len);if(n>(L.n||0)){L.n=n;ev='tick'}
    if(!L.armed){hold=false;if(L.t>LOOK&&!down){L.armed=true;ev='ready'}}L.press=hold?L.press+dt:0;if(!L.held&&L.press>=.2){L.held=true;ev='held'}return ev}
  function run(){return calm?smooth(.2,.5,L.t):smooth(.80,1.30,L.t)}

  function draw(g,W,H,dpr){var e=L.e,t=L.t,q=Math.min(dpr,3),key=W+'x'+H,tall=H>W,i,j,n=L.f.len,sky=L.sky,nt=e.night,cx=W*.5,x;if(L.key!==key){L.key=key;print(W,H,q)}
    var w=(tall?Math.min(W*.86,H*.6):Math.min(W*.66,H*1.42))*lerp(.80,1,smooth(7,24,n)),fy=H*(tall?.515:.415),R=(tall?W*.40:H*.40),idle=calm?0:t;
    g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';
    // sky, rays and sun. When the trout breaks out, the sun swells
    var pop=calm?0:Math.exp(-Math.pow((t-.34)/.12,2))*.10,rise=calm?1:back(t/.55),sy=fy+H*.02+(1-rise)*H*.5,sr=R*(1+pop);
    g.fillStyle=ink(sky[3]);g.fillRect(0,0,W,H);[[1.95,sky[2]],[1.48,sky[1]]].forEach(function(b){g.fillStyle=ink(b[1]);g.beginPath();g.arc(cx,sy,R*b[0]*(1+pop*1.6),0,7);g.fill()});
    if(!nt){g.fillStyle=ink(sky[0],.34);var m=18,far=Math.hypot(W,H);g.beginPath();for(i=0;i<m;i++){var a=i/m*2*PI+idle*.035;g.moveTo(cx,sy);g.lineTo(cx+Math.cos(a)*far,sy+Math.sin(a)*far);g.lineTo(cx+Math.cos(a+PI/m)*far,sy+Math.sin(a+PI/m)*far)}g.fill()}
    else{g.fillStyle=ink(sky[4],.8);var sr0=S.rng(9);for(i=0;i<46;i++){var u=sr0()*W,v=sr0()*H*.5,z=.7+sr0()*1.3;g.beginPath();g.moveTo(u,v-z*2.2);g.lineTo(u+z*.6,v);g.lineTo(u,v+z*2.2);g.lineTo(u-z*.6,v);g.fill()}}
    g.fillStyle=ink(sky[4]);g.beginPath();g.arc(cx,sy,sr,0,7);g.fill();
    // the land comes up from behind the river, the far part last
    L.lay.forEach(function(c,i){var k=calm?1:back((t-.10+i*.05)/.42);g.drawImage(c,0,(1-k)*H*(.30+.05*i)+(calm?0:Math.sin(clamp((t-.17)/.3,0,1)*PI*2)*H*.004*i),W,H)});
    // the river, heaving as the trout leaves it
    var wt=L.wt,hz=L.hz+(calm?0:(1-back((t+.12)/.40))*H*.35),heave=calm?0:Math.sin(clamp((t-.06)/.5,0,1)*PI)*H*.035,lo=nt?'#0a1832':'#0f2f3a',hi=nt?'#5b7fb5':'#e6f0dc';
    [0,.20,.44,.72].forEach(function(b,i){var c=mix(wt,lo,[0,.26,.50,.72][i]),y0=lerp(hz,H,b);g.fillStyle=ink(c);g.beginPath();g.moveTo(-5,H+5);for(j=0;j<=48;j++){var x=j/48*W,dx=(x-cx)/(W*.22);g.lineTo(x,y0+Math.sin(x/W*(9+i*3)+idle*(.7+i*.25)+i*2)*H*.010*(1+i*.4)-heave*Math.exp(-dx*dx)*(1-i*.22))}g.lineTo(W+5,H+5);g.fill()});
    // light on it, as long slivers under the sun
    g.fillStyle=ink(nt?sky[4]:sky[0],nt?.55:.85);for(i=0;i<9;i++){var k0=i/8,y1=lerp(hz+H*.022,H*.80,k0),ww=R*(.95-.55*Math.abs(k0-.35))*(1+.12*Math.sin(idle*1.3+i*1.7)),x1=cx+Math.sin(i*2.4+idle*.6)*R*.16,th=H*(.0045+.004*k0);g.beginPath();g.moveTo(x1-ww,y1);g.quadraticCurveTo(x1,y1-th*2,x1+ww,y1);g.quadraticCurveTo(x1,y1+th*2,x1-ww,y1);g.fill()}
    // rings where it came out
    var ex=cx+w*.30,ey=lerp(hz,H,.30);if(!calm&&t>.14)for(i=0;i<3;i++){var rr=clamp((t-.14-i*.09)/.9,0,1);if(rr<=0||rr>=1)continue;g.strokeStyle=ink(hi,(1-rr)*.95);g.lineWidth=H*.012*(1-rr*.8);g.beginPath();g.ellipse(ex,ey,w*(.05+.42*out(rr)),w*(.012+.075*out(rr)),0,0,7);g.stroke()}
    // the trout: gathers under the water, bursts out curled, sails up, and unrolls to hang in front of the sun
    var p=calm?1:clamp((t-.10)/.80,0,1),b0=back(p),X=lerp(ex+w*.05,cx,out(p)),Y=lerp(ey+w*.30,fy,back(clamp(p*1.12,0,1))),ang=lerp(1.15,-.045,b0)+Math.sin(idle*1.1)*.012,bend=calm?.10:lerp(1.05,.13,out(p))-.42*Math.sin(p*PI)*Math.sin(p*PI)+.035*Math.sin(idle*1.4),amp=calm?0:.10+.55*(1-p);
    g.save();if(p<.5){g.beginPath();g.rect(-W,-H,W*3,H+lerp(hz,H,.44));g.clip()}
    g.translate(X,Y+Math.sin(idle*1.25)*H*.006);g.rotate(ang);if(calm)g.globalAlpha=smooth(0,.25,t);L.fish(g,w*(calm?1:lerp(.72,1,out(p))),bend,t*(p<1?26:4.2),amp,.35+.35*Math.sin(idle*2.1));g.restore();
    // drops thrown off it: flat, and gone once they fall
    if(!calm)L.drops.forEach(function(d,i){var s=t-d.t;if(s<0||s>.95)return;var u=ex-w*.10+Math.cos(d.a)*d.v*w*.72*s*1.7,v=ey-H*.02+Math.sin(d.a)*d.v*H*1.7*s+H*1.55*s*s,z=d.r*w*(1-smooth(.6,.95,s));if(v>lerp(hz,H,.5))return;var vy=Math.sin(d.a)*d.v*1.7+3.1*s,vx=Math.cos(d.a)*d.v*1.2,an=Math.atan2(vy,vx);g.save();g.translate(u,v);g.rotate(an);g.fillStyle=ink(i%3?hi:wt);g.beginPath();g.moveTo(-z*2.4,0);g.quadraticCurveTo(-z*.2,-z,z*.5,-z*.8);g.arc(z*.35,0,z*.85,-1.4,1.4);g.quadraticCurveTo(-z*.2,z,-z*2.4,0);g.fill();g.restore()});
    // the ruler
    var u0=run();if(u0>0){var rw=w,x0=cx-w*.42,k1=rw/n,ry=fy+w*(tall?.27:.205),rh=clamp(H*.052,17,26),x9=x0+rw*u0;g.save();g.beginPath();g.rect(x0-9,ry-2,rw*u0+18,rh+4);g.clip();g.fillStyle=PAPER;g.fillRect(x0-7,ry,rw+14,rh);g.fillStyle=INK;g.textAlign='center';g.textBaseline='alphabetic';var fs=clamp(rh*.56,10,15);g.font='800 '+fs+'px "National Park",system-ui,sans-serif';
        var ev=k1<fs*1.75?(k1<fs*.75?5:2):1;for(i=0;i<=n+.001;i++){x=x0+i*k1;g.fillRect(x-.75,ry,1.5,rh*(i%ev?.24:.36));if(i&&i%ev===0&&x<x0+rw-3)g.fillText(i,x,ry+rh*.90)}g.restore();
      // the end mark drops from the tail to the ruler
      g.fillStyle='#d8482f';g.fillRect(x9-1.5,ry-rh*.55*smooth(.1,1,u0),3,rh*1.55)}
    // the paper: its tooth, and a clean margin all round
    g.globalAlpha=.5;g.fillStyle=g.createPattern(L.grain,'repeat');g.fillRect(0,0,W,H);g.globalAlpha=1}
  return{start:start,step:step,draw:draw,end:function(){L=null},get on(){return L}}}
root.Poster={make:make,trout:trout};
})(this);
