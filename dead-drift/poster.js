/* Dead Drift: the catch, as a screen-printed park poster. The river you're on in a handful of flat inks, a big sun, and your trout leaping across it.
   Then a ruler runs out under the fish and counts up its length. The river is flat shapes; the trout is the same painting the logbook shows, bent as it jumps. game.js says when to start and what a press does. */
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
  else{n=kind==='flat'?1.2:kind==='domes'?3.4:2.3;var a1=r()*6,a2=r()*6,k=kind==='flat'?.35:1;for(i=-6;i<=66;i++){x=i/60;var y=kind==='domes'?Math.pow(Math.abs(Math.sin(x*n*PI+a1)),.55)*.72+.2*Math.abs(Math.sin(x*7+a2)):.55+.3*Math.sin(x*n*PI+a1)+.15*Math.sin(x*n*6+a2);p.push([x*(W+40)-20,base-h*k*y])}}
  p.snow=snow;return p}
function under(g,p,floor){g.beginPath();g.moveTo(p[0][0],floor);p.forEach(function(q){g.lineTo(q[0],q[1])});g.lineTo(p[p.length-1][0],floor);g.closePath()}
function pine(g,x,y,h){var i,n=4;g.moveTo(x,y-h);for(i=1;i<=n;i++){g.lineTo(x+h*.27*(i/n),y-h*(1-i/n*.88));if(i<n)g.lineTo(x+h*.27*(i/n)*.55,y-h*(1-i/n*.88))}g.lineTo(x+h*.04,y-h*.12);g.lineTo(x+h*.04,y+4);g.lineTo(x-h*.04,y+4);g.lineTo(x-h*.04,y-h*.12);for(i=n;i>0;i--){if(i<n)g.lineTo(x-h*.27*(i/n)*.55,y-h*(1-i/n*.88));g.lineTo(x-h*.27*(i/n),y-h*(1-i/n*.88))}g.closePath()}
function round(g,x,y,h){function b(a,c,r){g.moveTo(x+a*h+r*h,y-c*h);g.arc(x+a*h,y-c*h,r*h,0,7)}b(0,.68,.31);b(-.24,.46,.24);b(.25,.48,.25);b(.02,.38,.26);g.rect(x-h*.035,y-h*.3,h*.07,h*.3+4)}

/* ---------- The trout ----------
   The same painting as in the logbook (fishart.js), so a catch looks like itself everywhere. It's cut into thin upright slices that are laid along
   a bent spine, so it can really curl. art: the job from Landing.portrait, painted during the fight; if it isn't done yet, it's painted here. */
function trout(f,art){var img=null,box=null,bx=null;
  // L: length in px. bend: how far head and tail curl the same way. ph, amp: the wave of a tail beat
  return function(g,L,bend,ph,amp){if(!img)img=art&&art.img||P.paint(1100,f.sp,f.seed,f.morph||'',f.len);
    var w=img.width,h=img.height,TL=w*.955,X0=w*.022,CY=h*.505,N=64,i,t,a,x=0,y=0,X=[],Y=[],A=[],t0=-.023,t1=1.024,d=(t1-t0)/N,k=L/TL,ci=Math.round((.42-t0)/d),sw=d*TL;
    for(i=0;i<=N;i++){t=t0+i*d;a=bend*(t-.42)*1.9+amp*Math.pow(Math.max(0,t),1.6)*Math.sin(ph-t*4.6);A.push(a);X.push(x);Y.push(y);x+=Math.cos(a)*d;y+=Math.sin(a)*d}
    g.imageSmoothingQuality='high';
    for(i=0;i<N;i++){a=(A[i]+A[i+1])/2;var sx=X0+(t0+i*d)*TL,o=Math.min(1.2/k,sw*.3),l=Math.max(0,sx-o*.5),r=Math.min(w,sx+sw+o);if(r<=l)continue;
      g.save();g.translate((X[i]-X[ci])*L,(Y[i]-Y[ci])*L);g.rotate(a);g.drawImage(img,l,0,r-l,h,(l-sx)*k,-CY*k,(r-l)*k,h*k);g.restore()}}}

/* ---------- The poster ---------- */
var LOOK=1.35;
function make(o){ // o.calm
  var L=null,calm=o.calm;
  function start(e){ // f, id: the river's id, land: its colors (Scene.land), season, water, night, cloud, day: 0 dawn to 1 dusk, seed
    var sk=e.night?'night':e.cloud>.62?'gray':e.day<.2?'dawn':e.day>.76?'dusk':'day';
    L={e:e,f:e.f,sky:SKY[sk],sk:sk,t:0,held:false,armed:false,press:0,key:'',fish:trout(e.f,e.art),drops:[],shake:0,hit:0};var r=S.rng(e.f.seed||3);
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
    g.fillStyle=ink(nt?sky[4]:sky[0],nt?.55:.85);for(i=0;i<9;i++){var k0=i/8,y1=lerp(hz+H*.022,H*.745,k0),ww=R*(.95-.55*Math.abs(k0-.35))*(1+.12*Math.sin(idle*1.3+i*1.7)),x1=cx+Math.sin(i*2.4+idle*.6)*R*.16,th=H*(.0045+.004*k0);g.beginPath();g.moveTo(x1-ww,y1);g.quadraticCurveTo(x1,y1-th*2,x1+ww,y1);g.quadraticCurveTo(x1,y1+th*2,x1-ww,y1);g.fill()}
    // rings where it came out
    var ex=cx+w*.30,ey=lerp(hz,H,.30);if(!calm&&t>.14)for(i=0;i<3;i++){var rr=clamp((t-.14-i*.09)/.9,0,1);if(rr<=0||rr>=1)continue;g.strokeStyle=ink(hi,(1-rr)*.95);g.lineWidth=H*.012*(1-rr*.8);g.beginPath();g.ellipse(ex,ey,w*(.05+.42*out(rr)),w*(.012+.075*out(rr)),0,0,7);g.stroke()}
    // the trout: gathers under the water, bursts out curled, sails up, and unrolls to hang in front of the sun
    var p=calm?1:clamp((t-.10)/.80,0,1),b0=back(p),X=lerp(ex+w*.05,cx,out(p)),Y=lerp(ey+w*.30,fy,back(clamp(p*1.12,0,1))),ang=lerp(1.15,-.045,b0)+Math.sin(idle*1.1)*.012,bend=calm?.10:lerp(1.05,.13,out(p))-.42*Math.sin(p*PI)*Math.sin(p*PI)+.035*Math.sin(idle*1.4),amp=calm?0:.10+.55*(1-p);
    g.save();if(p<.5){g.beginPath();g.rect(-W,-H,W*3,H+lerp(hz,H,.44));g.clip()}
    g.translate(X,Y+Math.sin(idle*1.25)*H*.006);g.rotate(ang);if(calm)g.globalAlpha=smooth(0,.25,t);L.fish(g,w*(calm?1:lerp(.72,1,out(p))),bend,t*(p<1?26:4.2),amp,.35+.35*Math.sin(idle*2.1));g.restore();
    // drops thrown off it: flat, and gone once they fall
    if(!calm)L.drops.forEach(function(d,i){var s=t-d.t;if(s<0||s>.95)return;var u=ex-w*.10+Math.cos(d.a)*d.v*w*.72*s*1.7,v=ey-H*.02+Math.sin(d.a)*d.v*H*1.7*s+H*1.55*s*s,z=d.r*w*(1-smooth(.6,.95,s));if(v>lerp(hz,H,.5))return;var vy=Math.sin(d.a)*d.v*1.7+3.1*s,vx=Math.cos(d.a)*d.v*1.2,an=Math.atan2(vy,vx);g.save();g.translate(u,v);g.rotate(an);g.fillStyle=ink(i%3?hi:wt);g.beginPath();g.moveTo(-z*2.4,0);g.quadraticCurveTo(-z*.2,-z,z*.5,-z*.8);g.arc(z*.35,0,z*.85,-1.4,1.4);g.quadraticCurveTo(-z*.2,z,-z*2.4,0);g.fill();g.restore()});
    // the ruler
    var u0=run();if(u0>0){var rw=w,x0=cx-w*.42,k1=rw/n,ry=fy+w*(tall?.27:.205),rh=clamp(H*.052,17,26),x9=x0+rw*u0;g.save();g.beginPath();g.rect(x0-9,ry-2,rw*u0+18,rh+4);g.clip();g.fillStyle=PAPER;g.fillRect(x0-7,ry,rw+14,rh);g.fillStyle=INK;g.textAlign='center';g.textBaseline='alphabetic';var fs=clamp(rh*.56,10,15);g.font='700 '+fs+'px "Hanken Grotesk",system-ui,sans-serif';
        var ev=k1<fs*1.75?(k1<fs*.75?5:2):1;for(i=0;i<=n+.001;i++){x=x0+i*k1;g.fillRect(x-.75,ry,1.5,rh*(i%ev?.24:.36));if(i&&i%ev===0&&x<x0+rw-3)g.fillText(i,x,ry+rh*.90)}g.restore();
      // the end mark drops from the tail to the ruler
      g.fillStyle='#d8482f';g.fillRect(x9-1.5,ry-rh*.55*smooth(.1,1,u0),3,rh*1.55)}
    // the paper: its tooth, and a clean margin all round
    g.globalAlpha=.5;g.fillStyle=g.createPattern(L.grain,'repeat');g.fillRect(0,0,W,H);g.globalAlpha=1}
  return{start:start,step:step,draw:draw,end:function(){L=null},get on(){return L}}}
root.Poster={make:make,trout:trout};
})(this);
