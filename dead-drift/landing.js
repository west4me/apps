/* Dead Drift: the landing. Once a trout is in the net you look down at it resting in the bag. Press and hold, and game.js takes you
   back up over the river to let it go.
   closeup.js draws all of it on phones that can. The rest get the simpler side view painted here, which is also what the logbook's pictures use. */
(function(root){
'use strict';
var S=root.Sim,P=root.Fish,clamp=S.clamp,lerp=S.lerp,smooth=S.smooth,PI=Math.PI;
function canvas(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}
function hex(h){return Array.isArray(h)?h:[1,3,5].map(function(i){return parseInt(h.substr(i,2),16)})}
function mix(a,b,t){return[0,1,2].map(function(i){return a[i]+(b[i]-a[i])*t})}
function rgb(c,a){return'rgba('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+','+(a===undefined?1:clamp(a,0,1).toFixed(3))+')'}

/* ---------- The portrait ----------
   Painting it takes a while, so a worker does it during the fight. Without one, it's painted when it's needed. */
var worker=null,jobs={},n0=0;
function src(name){var s=document.querySelector('script[src^="'+name+'"]');return s?s.src:''}
function startWorker(){if(worker!==null)return;worker=false;
  try{if(!root.OffscreenCanvas||!root.Worker||!new OffscreenCanvas(1,1).getContext('2d'))return;
    var code='self.document={createElement:function(){return new OffscreenCanvas(1,1)}};importScripts('+JSON.stringify(src('sim.js'))+','+JSON.stringify(src('fishart.js'))+');onmessage=function(e){var a=e.data;var c=Fish.paint.apply(null,a.a),b=c.transferToImageBitmap();postMessage({id:a.id,b:b},[b])}';
    var w=new Worker(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));w.onmessage=function(e){var j=jobs[e.data.id];if(j)j.img=e.data.b;delete jobs[e.data.id]};w.onerror=function(){worker=false};worker=w}catch(e){worker=false}}
var solid=null;function deep(){if(solid===null)solid=root.CloseUp?root.CloseUp.make():false;return solid&&solid.ok()?solid:null}
function portrait(f,w){startWorker();var d=deep(),j={img:null,skin:!!d,a:[Math.round(w),f.sp,f.seed,f.morph||'',f.len,!!d]};if(d){d.load();if(!f.morph)d.coat(f.sp)}if(worker){var id=++n0;jobs[id]=j;worker.postMessage({id:id,a:j.a})}return j}
function need(j){if(!j.img){j.a[0]=Math.min(j.a[0],800);j.img=P.paint.apply(null,j.a)}return j.img}

/* ---------- The scene ---------- */
function make(o){ // o.calm, o.lite(), o.left(): is the picture mirrored for a left-hander
  var L=null,calm=o.calm,LOOK=1.1,sharp=2;
  if(o.warm)setTimeout(function(){var d=deep();if(d)d.load()},3000); // get the 3D ready before the first fish, not during it

  /* Everything that stays put: far water, stones, gravel. Painted once. */
  function backdrop(W,H,q,e,tp,zm){var c=canvas(W*q,H*q),g=c.getContext('2d'),r=S.rng(e.seed),N=P.noise(e.seed%997+3),i,j,wt=mix(e.water,[70,130,130],.25),night=e.night,dim=night?.3:lerp(1,.8,e.cloud),top=H*tp,bedY=H*.7;zm=zm||1;
    g.scale(q,q);function lit(c,k){return rgb(night?[c[0]*.16*k,c[1]*.27*k,c[2]*.5*k+10]:[c[0]*dim*k,c[1]*dim*k,c[2]*dim*k])}
    var far=mix(wt,[150,190,180],.22),y=g.createLinearGradient(0,top,0,H);y.addColorStop(0,lit(mix(far,[235,248,232],.42),1));y.addColorStop(.3,lit(far,.98));y.addColorStop(.62,lit(wt,.8));y.addColorStop(1,lit(wt,.55));g.fillStyle=y;g.fillRect(0,0,W,H);
    // above the water: the far bank, out of focus
    y=g.createLinearGradient(0,0,0,top);var gr=e.green.map(hex);y.addColorStop(0,lit(mix(gr[0],[20,30,20],.2),1));y.addColorStop(.55,lit(gr[1],1));y.addColorStop(1,lit(mix(gr[2],far,.3),1.05));g.fillStyle=y;g.fillRect(0,0,W,top);
    var x;for(i=0;i<(top?60:0);i++){x=r()*W;var z=(.12+r()*.3)*top+6,yy=r()*top*.9,u=g.createRadialGradient(x,yy,0,x,yy,z);j=gr[r()*3|0];j=mix(j,r()<.3?[250,244,200]:[16,28,16],r()*.4);u.addColorStop(0,rgb(night?mix(j,[14,24,48],.82):j,.5));u.addColorStop(1,rgb(night?mix(j,[14,24,48],.82):j,0));g.fillStyle=u;g.save();g.beginPath();g.rect(0,0,W,top);g.clip();g.fillRect(x-z,yy-z,z*2,z*2);g.restore()}
    // stones, from the hazy far ones to the sharp ones at your feet
    var cols=[hex(e.bed),hex(e.rock),hex(e.bar),mix(hex(e.bed),[120,84,50],.4),mix(hex(e.rock),[210,200,180],.35)];
    y=g.createLinearGradient(0,bedY-H*.05,0,H);y.addColorStop(0,rgb(night?mix(hex(e.bed),[10,18,40],.8):mix(hex(e.bed),wt,.55),0));y.addColorStop(.35,lit(mix(hex(e.bed),wt,.3),.74));y.addColorStop(1,lit(hex(e.bed),.6));g.fillStyle=y;g.fillRect(0,bedY-H*.05,W,H);
    function tinted(c){var k=.78+r()*.34,w=(r()-.5)*14;return[c[0]*k+w,c[1]*k,c[2]*k-w]}
    function stone(x,y,a,b,col,haze,sharp){var n=22,p=[],i,ph=r()*6,w1=.05+r()*.07;for(i=0;i<n;i++){var t=i/n*6.2832,k=1+w1*Math.sin(t*2+ph)+w1*.6*Math.sin(t*3+ph*2);p.push([x+Math.cos(t)*a*k,y+Math.sin(t)*b*k*(Math.sin(t)>0?.8:1)])}
      function path(){g.beginPath();for(i=0;i<=n;i++){var a0=p[i%n],b0=p[(i+1)%n],mx=(a0[0]+b0[0])/2,my=(a0[1]+b0[1])/2;i?g.quadraticCurveTo(a0[0],a0[1],mx,my):g.moveTo(mx,my)}}
      g.fillStyle='rgba(6,16,20,'+(.3*(1-haze))+')';g.beginPath();g.ellipse(x+a*.08,y+b*.62,a*1.06,b*.42,0,0,7);g.fill();
      var c0=mix(col,wt,haze),q0=g.createLinearGradient(0,y-b,0,y+b);q0.addColorStop(0,lit(mix(c0,[255,255,240],.3),1.05));q0.addColorStop(.35,lit(c0,.95));q0.addColorStop(1,lit(mix(c0,[14,26,30],.55),.8));path();g.fillStyle=q0;g.fill();if(haze<.5){g.strokeStyle='rgba(8,18,22,'+(.42*(1-haze*2)).toFixed(3)+')';g.lineWidth=Math.max(.5,b*.05);g.stroke()}
      if(!sharp)return;g.save();path();g.clip();for(i=0;i<a*b*.05&&i<240;i++){var sx=x+(r()*2-1)*a,sy=y+(r()*2-1)*b,s=.5+r()*r()*Math.min(3,a*.05);g.fillStyle=r()<.5?'rgba(20,24,20,.2)':'rgba(255,252,232,.13)';g.beginPath();g.ellipse(sx,sy,s*1.4,s,r()*3,0,7);g.fill()}g.restore()}
    // boulders from the same quarry as the ones in the river, going blue with distance: [across, half width, how far down it's buried, haze]
    [[.30,.15,.30,.84],[.70,.19,.34,.80],[.93,.25,.40,.60],[.05,.29,.42,.50]].forEach(function(k,n){var R=H*k[1]*(.85+r()*.3)*Math.min(zm,1.3),b=root.Nature.rock(R,e.seed*7+n*31,q,cols[1],{long:1,moss:k[3]<.7?e.moss*.7:0,lichen:0}),bw=b.width/q,bh=b.height/q*.86,x=W*(k[0]+(r()-.5)*.08)-bw/2,y=bedY+H*.05-bh*(1-k[2]),b2=b.getContext('2d');
      b2.globalCompositeOperation='source-atop';b2.setTransform(1,0,0,1,0,0);var h0=b2.createLinearGradient(0,0,0,b.height),hc=mix(far,[225,245,235],.10);h0.addColorStop(0,lit(hc,1).replace(/[^,]+\)$/,k[3]+')'));h0.addColorStop(1,lit(wt,.62).replace(/[^,]+\)$/,Math.min(1,k[3]+.22)+')'));b2.fillStyle=h0;b2.fillRect(0,0,b.width,b.height);g.drawImage(b,x,y,bw,bh)});
    for(j=0;j<11;j++){var f=j/10,sz=lerp(H*.011,H*.062,f*f)*zm,ry=lerp(bedY-H*.01,H*1.0,Math.pow(f,1.25)),hz=lerp(.68,.06,Math.sqrt(f));for(x=-sz;x<W+sz;x+=sz*(1.25+r()*1.1)){var a=sz*(.55+r()*.95);stone(x,ry+(r()-.5)*sz*1.1,a,a*(.5+r()*.22),tinted(cols[r()*5|0]),hz,j>5&&q>.6)}}
    return c}
  // Net of light on the bottom: thin bright lines where noise crosses its middle
  var lace=null;function caustic(){var n=220,c=canvas(n,n),g=c.getContext('2d'),im=g.createImageData(n,n),N=P.noise(5),x,y;
    for(y=0;y<n;y++)for(x=0;x<n;x++){var u=x/n,v=y/n,a=0;[[8,0],[15,20]].forEach(function(k){var f=k[0],o=k[1];function q(u,v){return N(u*f+o,v*f+o)}var t=lerp(lerp(q(u,v),q(u+1,v),1-u),lerp(q(u,v+1),q(u+1,v+1),1-u),1-v);a+=Math.pow(1-Math.min(1,Math.abs(t-.5)*7),3)*.6});var o0=(y*n+x)*4;im.data[o0]=im.data[o0+1]=255;im.data[o0+2]=228;im.data[o0+3]=Math.min(1,a)*255}
    g.putImageData(im,0,0);return c}

  // the same net of light, fading in from the top, for the gravel
  var floor=null;function gravelLace(){if(!floor){floor=canvas(220,220);var g=floor.getContext('2d'),q=g.createLinearGradient(0,0,0,220);g.drawImage(lace,0,0);g.globalCompositeOperation='destination-in';q.addColorStop(.02,'rgba(0,0,0,0)');q.addColorStop(.42,'#000');g.fillStyle=q;g.fillRect(0,0,220,220)}return floor}
  function start(e){ // e: f, art (from portrait), W, H, dpr, water, bed, rock, bar, green, night, cloud, sun, seed
    L={deep:null,cut:false,dt:.016,f:e.f,art:e.art,env:e,t:0,held:false,armed:false,press:0,bg:null,key:'',swim:0,bits:[],bub:[],top:.13};
    for(var i=0;i<70;i++)L.bits.push({x:Math.random(),y:Math.random(),z:.3+Math.random()*.9,p:Math.random()*9});bubbles(34,.5,.42,.32);if(L.art.skin&&deep()&&deep().ready())L.deep=deep();else flatten();need(L.art);return L}
  function flatten(){L.deep=null;if(L.art.skin){L.art={img:null,a:L.art.a.slice(0,5)};need(L.art)}}
  function bubbles(n,x,y,w){if(calm)n=Math.round(n*.3);for(var i=0;i<n;i++)L.bub.push({x:x+(Math.random()-.5)*w,y:y+(Math.random()-.5)*.36,r:.0025+Math.random()*Math.random()*.011,v:.16+Math.random()*.3,p:Math.random()*6,t:-Math.random()*.25})}

  /* down is whether a thumb or key is on the glass at all. The one that was pulling the fish in is usually still there, so nothing counts until you've
     had a look at the fish, lifted it, and pressed again; and a stray tap isn't a hold.
     Returns '' or what just happened: 'ready' (a press counts from now on) or 'held' */
  function step(dt,hold,down){var ev='',i,b;L.t+=dt;L.dt=dt;if(!L.armed){hold=false;if(L.t>LOOK&&!down){L.armed=true;ev='ready'}}
    L.press=hold?L.press+dt:0;if(!L.held&&L.press>=.2){L.held=true;ev='held'}
    L.swim+=dt*2.6*(calm?.4:1);
    L.bits.forEach(function(b){b.x+=dt*.075*b.z*(calm?.3:1);if(b.x>1.03){b.x=-.03;b.y=Math.random()}});
    for(i=L.bub.length;i--;){b=L.bub[i];b.t+=dt;if(b.t<0)continue;b.y-=b.v*dt*(.6+b.r*40);b.x+=dt*.07+Math.sin(b.t*8+b.p)*.0008;if(b.y<L.top)L.bub.splice(i,1)}
    return ev}

  // it lies on its side in the bag, breathing, with a slow wag
  function swimmer(D){var F=D.at(),m=calm?.35:1;
    return{x:F.x0,y:F.y0-.30+Math.sin(L.t*1.3)*.07*m,z:-.068*L.f.len,yaw:(Math.sin(L.t*1.1)*.045+Math.sin(L.t*.47+2)*.035)*m+.07,pitch:Math.sin(L.t*1.1)*.012*m,
      roll:D.roll+Math.sin(L.t*.83+1)*.03*m,bend:.05*Math.sin(L.t*.6)*m+.12,amp:.030*m,ph:L.swim,gill:.5+.5*Math.sin(L.t*3.6),fan:.75+.20*Math.sin(L.t*1.7)*m,fold:.45+.08*Math.sin(L.t*.9)}}
  function lin(c){return c.map(function(v){return Math.pow(v/255,2.2)})}
  // the whole picture, from closeup.js
  function real(g,W,H,dpr){var e=L.env,D=L.deep,tall=H>W,n=L.f.len,w=Math.min(W*(tall?.92:.80),H*(tall?9:1.52))*lerp(tall?.88:.78,1,smooth(9,22,n)),k=w/Math.max(n,10),key=W+'x'+H,c=L.key2;
    if(!c){var bd=lin(hex(e.bed)),l=bd[0]*.3+bd[1]*.55+bd[2]*.15,gr=lin(hex(e.green[1]));c=L.key2={tint:bd.map(function(v,i){return lerp(1,v/l*[.80,1.0,1.42][i],.5)*lerp(1,clamp(l/.16,.6,1.4),.5)}),water:lin(mix(e.water,[1,1,1].map(function(){return(e.water[0]+e.water[1]+e.water[2])/3}),.35)),green:gr.map(function(v){return Math.max(.02,v)})}}
    if(L.cut!==true){L.cut=D.start({art:L.art.img,shape:P.shape(L.f.seed,n),plan:P.shape(0,0,1),sp:L.f.morph?'':L.f.sp,fseed:L.f.seed,L:n,sil:P.shine(L.f.sp),seed:e.seed,left:o.left&&o.left()});if(!L.cut)return false}
    if(!D.at())return false; // the phone took its graphics back
    // the wag of its tail stirs the surface
    var T=D.mid(.88),stir=L.beat?[[T[0],T[2],1.0,Math.sin(L.swim)*.004*(calm?.4:1),0]]:[];L.beat=1;
    // a phone that can't keep up gets a softer picture instead of a jerky one
    if(L.t>.6&&L.dt>0){L.slow=lerp(L.slow||.016,L.dt,.06);if(L.slow>.037&&sharp>1.1){sharp-=.45;L.slow=.016}}
    var night=e.night?1:0,pic=D.draw({W:W,H:H,dpr:Math.min(dpr,o.lite()?1.1:sharp),k:k,cy:tall?.46:.47,t:calm?L.t*.3:L.t,dt:L.dt,fish:swimmer(D),light:{sun:e.sun,cloud:e.cloud,night:night},
      water:c.water,green:c.green,tint:c.tint,depth:11.5,flow:5.5,rough:calm?.16:.27,stir:stir});
    if(!pic)return false;g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1;g.imageSmoothingQuality='high';g.drawImage(pic,0,0,W,H);
    var wash=1-L.t/.4;if(wash>0){g.fillStyle=e.night?'rgba(16,24,44,'+wash+')':'rgba(226,242,240,'+wash+')';g.fillRect(0,0,W,H)}return true}

  /* The trout, bent a slice at a time: the tail swings toward you and away, so from the side it shortens, swells and changes brightness */
  var buf=null,rays=null;
  function fish(g,x,y,w,q){var A=L.art.img,h=w*.4,n=o.lite()?30:56,i,W=Math.ceil(w*q*1.04),H=Math.ceil(h*q*1.1),amp=calm?.05:.035,pad=H*.045;
    if(!buf)buf=canvas(W,H);if(buf.width!==W||buf.height!==H){buf.width=W;buf.height=H}var b=buf.getContext('2d');b.globalCompositeOperation='source-over';b.clearRect(0,0,W,H);
    var X=0,s=A.width/n,sl=[],tot=w*q/n;
    for(i=0;i<n;i++){var t=(i+.5)/n,e=amp*Math.pow(t,1.7),ph=t*4.4-L.swim,sw=Math.sin(ph)*e,tilt=Math.cos(ph)*e*3.2,k=Math.sqrt(1/(1+tilt*tilt));var x1=Math.round(X+tot*k),x0=Math.round(X);sl.push([x0,x1-x0,1+sw*.42,tilt]);X+=tot*k}
    var gill=calm?0:Math.sin(L.t*3.6)*.012;
    for(i=0;i<n;i++){var a=sl[i],t2=(i+.5)/n,k2=a[2]*(1+gill*Math.exp(-Math.pow((t2-.16)/.06,2))),hh=h*q*k2;b.drawImage(A,i*s,0,Math.min(s+.6,A.width-i*s),A.height,a[0],pad+(h*q-hh)/2,a[1],hh)}
    // light: a flank turned up to the sky brightens, one turned away dims; then the glow and shade of the water around it
    b.globalCompositeOperation='source-atop';var lg=b.createLinearGradient(0,0,X,0);for(i=0;i<n;i+=2){a=sl[i];var v=clamp(a[3]*.5,-.35,.3);lg.addColorStop(clamp((a[0]+a[1]/2)/X,0,1),v>0?'rgba(255,255,244,'+(v*.7).toFixed(3)+')':'rgba(4,24,30,'+(-v).toFixed(3)+')')}b.fillStyle=lg;b.fillRect(0,0,W,H);
    var e0=L.env,wt=e0.water,q0=b.createLinearGradient(0,0,0,H);q0.addColorStop(.2,e0.night?'rgba(12,24,60,.42)':rgb(mix(wt,[225,250,235],.6),.16));q0.addColorStop(.5,e0.night?'rgba(12,24,60,.3)':rgb(wt,.1));q0.addColorStop(.85,e0.night?'rgba(8,14,40,.66)':rgb(mix(wt,[6,30,36],.5),.42));b.fillStyle=q0;b.fillRect(0,0,W,H);
    if(!e0.night&&e0.sun>.2){b.globalAlpha=.32*e0.sun;var cw=H*1.5,sh=calm?0:L.t*H*.1;for(var cx=-(sh%cw)-0;cx<W;cx+=cw)b.drawImage(lace,cx,-H*.2,cw,H*.9);b.globalAlpha=1}
    b.globalCompositeOperation='source-over';g.drawImage(buf,x,y-h*.55,W/q,H/q);return X/q}

  /* The bag: two sets of cords winding down opposite ways, the far side first */
  function net(g,cx,y0,rx,dp,front,al){var ry=rx*.11,i,j,m=26,n=18;
    function pt(a,t){var k=Math.pow(1-Math.pow(t,8),.45)*(1-.12*t);return[cx+Math.cos(a)*rx*k,y0+Math.sin(a)*ry*(1-t)*(1-t*.5)+dp*Math.pow(t,.9)]}
    g.lineCap='round';g.lineJoin='round';[['rgba(14,26,22,',2.1,0],['rgba(120,136,108,',1,-.6]].forEach(function(c){g.strokeStyle=c[0]+((front?.5:.42)*al).toFixed(3)+')';g.lineWidth=c[1]*L.u*(front?1:.8);g.beginPath();
      for(var d=-1;d<2;d+=2)for(i=0;i<m;i++){var on=0;for(j=0;j<=n;j++){var t=j/n,a=i/m*6.2832+d*t*1.5,s=Math.sin(a)*(front?1:-1)>-.16;if(!s){on=0;continue}var p=pt(a,t);on?g.lineTo(p[0],p[1]+c[2]):g.moveTo(p[0],p[1]+c[2]);on=1}}g.stroke()});
    // bent-wood hoop
    [['#4a2811',6.4],['#9a5e2c',4.6],['#d9a05e',1.5]].forEach(function(c,k){g.globalAlpha=al;g.strokeStyle=L.env.night?rgb(mix(hex(c[0]),[14,22,50],.6)):c[0];g.lineWidth=c[1]*L.u;g.beginPath();front?g.ellipse(cx,y0-(k===2?1.4*L.u:0),rx,ry,0,0,PI):g.ellipse(cx,y0-(k===2?1.4*L.u:0),rx,ry,0,PI,2*PI);g.stroke()});g.globalAlpha=1}
  function ribbon(g,x,y,w,len,al){ // inches, printed on a strip of cloth sewn into the bottom of the bag, so it sags with it
    var k=w*.955/len,x0=x+w*.022,h=17*L.u,n=Math.ceil(len),i,a=x0-9*L.u,b=x0+n*k+9*L.u,m=(a+b)/2,sg=9*L.u,X;function at(X){var t=(X-m)/(b-a)*2;return y-sg*t*t}
    function strip(t0,t1){g.beginPath();for(i=0;i<=20;i++){X=a+(b-a)*i/20;i?g.lineTo(X,at(X)+h*t0):g.moveTo(X,at(X)+h*t0)}for(i=20;i>=0;i--){X=a+(b-a)*i/20;g.lineTo(X,at(X)+h*t1)}g.closePath()}
    var night=L.env.night,wt=L.env.water,c=night?[92,104,140]:mix([236,224,190],wt,.16),q=g.createLinearGradient(a,0,b,0);q.addColorStop(0,rgb(mix(c,[20,34,36],.45)));q.addColorStop(.16,rgb(c));q.addColorStop(.6,rgb(mix(c,[255,250,230],.25)));q.addColorStop(1,rgb(mix(c,[20,34,36],.5)));
    g.save();g.globalAlpha=al;g.fillStyle=q;strip(0,1);g.fill();g.fillStyle='rgba(8,34,38,.2)';strip(.76,1);g.fill();g.strokeStyle='rgba(20,28,24,.7)';g.lineWidth=1.1*L.u;strip(0,1);g.stroke();
    g.fillStyle='#14242a';g.textAlign='center';g.textBaseline='middle';g.font='700 '+(10*L.u).toFixed(1)+'px "National Park",system-ui,sans-serif';
    for(i=0;i<=n;i++){X=x0+i*k;var Y=at(X);g.fillRect(X-.6,Y,1.2,h*(i%5?.26:.42));if(i&&i%(k<26?5:len>14?2:1)===0)g.fillText(i,X,Y+h*.66)}g.restore()}

  function draw(g,W,H,dpr){if(L.deep){if(real(g,W,H,dpr))return;flatten()}var e=L.env,q=Math.min(dpr,o.lite()?1:2),t=calm?0:L.t,key=W+'x'+H,i,sun=e.night?0:e.sun,a;L.u=clamp(Math.min(W/900,H/480),.75,1.5);
    L.top=H>W?.26:.13;if(L.key!==key){L.key=key;L.bg=backdrop(W,H,Math.min(dpr,1.5),e,L.top)}if(!lace)lace=caustic();
    var tall=H>W,sz=lerp(.5,.84,smooth(7,24,L.f.len)),w=Math.min(W*(tall?.94:.9),Math.min(W,H*1.95)*(tall?Math.max(sz,.7):sz)),cx=W*.5,cy=H*(tall?.42:.435),top=H*L.top,dp=cy+w*.165-top,bob=calm?0:Math.sin(L.t*1.3)*H*.006;
    g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1;g.drawImage(L.bg,0,0,W,H);
    // light: shafts from the surface, and the net of it moving over the stones
    if(sun>.15){if(!rays)rays=canvas(96,54);var rg=rays.getContext('2d');rg.clearRect(0,0,96,54);for(i=0;i<6;i++){var sx,sw,gr;a=(.12+.1*Math.sin(t*.5+i*2.1))*sun;sx=96*(-.1+i*.21)+Math.sin(t*.23+i)*3,sw=4+3*(i%3),gr=rg.createLinearGradient(0,54*L.top,0,52);gr.addColorStop(0,'rgba(255,250,214,'+a.toFixed(3)+')');gr.addColorStop(1,'rgba(255,250,214,0)');rg.fillStyle=gr;for(var m=0;m<3;m++){var ex=m*1.6;rg.globalAlpha=.4;rg.beginPath();rg.moveTo(sx-ex,54*L.top);rg.lineTo(sx+sw+ex,54*L.top);rg.lineTo(sx+sw*2.1+12+ex,54);rg.lineTo(sx+12-sw*.6-ex,54);rg.fill()}rg.globalAlpha=1}
      g.globalCompositeOperation='lighter';g.drawImage(rays,0,0,W,H);
      g.save();g.globalAlpha=.24*sun;for(var pass=0;pass<2;pass++){var pw=H*.75,ph=H*.32,dx=(t*(pass?9:14))%pw;for(var x=-pw-(pass?dx-pw:-dx+pw);x<W+pw;x+=pw)g.drawImage(gravelLace(),x,H*.69,pw,ph)}g.restore();g.globalCompositeOperation='source-over';g.globalAlpha=1}
    bits(g,W,H,0);
    var y=cy+bob+H*.019,k=w/Math.max(L.f.len,12.5)*lerp(1,1.12,smooth(20,34,L.f.len));
    // its shadow on the bottom
    var fx=cx-w*.5,shx=fx+w*.56,shy=H*.86;
    var sha=g.createRadialGradient(0,0,0,0,0,1);sha.addColorStop(0,'rgba(4,18,22,.42)');sha.addColorStop(1,'rgba(4,18,22,0)');g.save();g.translate(shx,shy);g.scale(w*.5,H*.05);g.fillStyle=sha;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore();
    net(g,cx,top+H*.015,w*.62,dp,false,1);
    ribbon(g,cx-w*.5,y+w*.125,w,L.f.len,1);
    g.save();g.translate(cx,y);g.rotate(-.035+(calm?0:Math.sin(L.t*1.1)*.008));g.translate(-cx,-y);fish(g,fx,y,w,q);g.restore();
    net(g,cx,top+H*.015,w*.62,dp,true,.8);
    bits(g,W,H,1);surface(g,W,H,top,t);
    L.bub.forEach(function(b){if(b.t<0)return;var r=b.r*Math.min(W,H*1.6),x=b.x*W,y=b.y*H;g.fillStyle='rgba(225,246,244,.2)';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.strokeStyle='rgba(255,255,255,.62)';g.lineWidth=Math.max(.7,r*.16);g.stroke();g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.arc(x-r*.34,y-r*.36,r*.2,0,7);g.fill()});
    if(e.night){var lamp=g.createRadialGradient(cx,cy-H*.1,H*.05,cx,cy,H*.95);lamp.addColorStop(0,'rgba(255,222,150,.17)');lamp.addColorStop(.5,'rgba(120,150,210,.04)');lamp.addColorStop(1,'rgba(3,6,24,.6)');g.fillStyle=lamp;g.fillRect(0,0,W,H)}
    // in through a wash of white water
    var wash=1-L.t/.4;if(wash>0){g.fillStyle=e.night?'rgba(30,44,80,'+clamp(wash,0,1)+')':'rgba(226,242,240,'+clamp(wash,0,1)+')';g.fillRect(0,0,W,H)}}
  function bits(g,W,H,near){g.fillStyle=L.env.night?'rgba(200,214,240,.3)':'rgba(255,252,228,.5)';g.beginPath();L.bits.forEach(function(b){if((b.z>.95?1:0)!==near)return;var x=b.x*W,y=H*(L.top+.02)+b.y*H*.8+Math.sin(L.t*.7+b.p)*4*(calm?0:1),r=b.z*(near?1.5:.9)*L.u;g.moveTo(x+r,y);g.arc(x,y,r,0,7)});g.fill()}
  // The underside of the surface: a bright, rolling skin of light
  function surface(g,W,H,top,t){var i,n=40,a=L.env.night?.35:1,lay=[[H*.075,.0,.26],[H*.034,1.7,.45],[H*.012,3.1,.85]];
    lay.forEach(function(l,k){g.fillStyle='rgba('+(L.env.night?'150,180,240,':'240,253,246,')+(l[2]*a).toFixed(3)+')';g.beginPath();for(i=0;i<=n;i++){var x=i/n*W,y=top+wave(x,W,t,H);i?g.lineTo(x,y):g.moveTo(x,y)}for(i=n;i>=0;i--){x=i/n*W;y=top+wave(x,W,t,H)+l[0]*Math.max(.06,.5+.5*Math.sin(x/W*(17+k*9)-t*(1.6+k*.5)+l[1])*Math.cos(x/W*7+t*.6+k));g.lineTo(x,y)}g.fill()})}
  function wave(x,W,t,H){return Math.sin(x/W*11-t*1.9)*H*.006+Math.sin(x/W*23-t*2.6+1)*H*.003}

  /* A still for the logbook: the trout hanging in the water it came from. hid: not caught yet, so only its shape shows. */
  var beds={};
  function plate(fc,w,h,id,hid){var e=beds[id];if(!e){var pl=S.RIVERS.filter(function(o){return o.id===id})[0],la=root.Scene.land(pl);e=beds[id]={water:pl&&pl.water||[62,124,132],bed:la.bed,rock:la.rock,bar:la.bar,green:la.g.summer,moss:la.moss||0,night:false,cloud:.1,sun:1,seed:pl?pl.seed:5}}
    var wt=e.water;if(!e.bg){e.bg=backdrop(w,h,1.3,e,0,1.9)}
    var c=canvas(w,h),g=c.getContext('2d'),fw=fc.width,fh=fc.height,x=(w-fw)/2,y=h*.45-fh*.5,q,i;g.imageSmoothingQuality='high';g.drawImage(e.bg,0,0,w,h);
    if(!lace)lace=caustic();
    if(!hid){g.globalCompositeOperation='lighter';q=g.createLinearGradient(0,0,0,h*.95);q.addColorStop(0,'rgba(255,250,214,.03)');q.addColorStop(1,'rgba(255,250,214,0)');g.fillStyle=q;for(i=0;i<3;i++)for(var m=0;m<6;m++){var sx=w*(.06+i*.33),ex=w*.012*m;g.beginPath();g.moveTo(sx-ex,0);g.lineTo(sx+w*.05+ex,0);g.lineTo(sx+w*.17+ex*2,h);g.lineTo(sx+w*.09-ex,h);g.fill()}g.globalAlpha=.2;for(i=0;i<3;i++)g.drawImage(lace,i*h*.9,h*.74,h*.9,h*.36);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
    q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'rgba(4,18,22,.5)');q.addColorStop(1,'rgba(4,18,22,0)');g.save();g.translate(w*.53,h*.9);g.scale(w*.42,h*.09);g.fillStyle=q;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore();
    var b=fc.getContext('2d');b.globalCompositeOperation='source-atop';
    if(hid){b.fillStyle=rgb(mix(wt,[4,20,28],.80));b.fillRect(0,0,fw,fh)}
    else{q=b.createLinearGradient(0,0,0,fh);q.addColorStop(.15,rgb(mix(wt,[225,250,235],.6),.14));q.addColorStop(.5,rgb(wt,.06));q.addColorStop(.9,rgb(mix(wt,[6,30,36],.5),.36));b.fillStyle=q;b.fillRect(0,0,fw,fh);b.globalAlpha=.2;for(i=0;i<3;i++)b.drawImage(lace,i*fh*1.1,-fh*.1,fh*1.1,fh*.75);b.globalAlpha=1}
    if(hid){g.fillStyle=rgb(mix(wt,[8,40,50],.72),.66);g.fillRect(0,0,w,h);g.globalAlpha=.8}g.drawImage(fc,x,y);g.globalAlpha=1;fc.width=fc.height=0;return c}
  // the picture this trout wears, for drawing it from above once it's back in the river
  function skin(){if(!L||!L.deep)return null;var c=!L.f.morph&&L.deep.skin(L.f.sp);return c?{img:c,photo:1}:L.art.img?{img:L.art.img,photo:0}:null}
  return{skin:skin,plate:plate,start:start,step:step,draw:draw,end:function(){if(L&&L.deep)L.deep.end();L=null;if(buf)buf.width=buf.height=1},get on(){return L},warm:function(){if(!lace)lace=caustic()}}}
var still=null;root.Landing={make:make,portrait:portrait,plate:function(){still=still||make({calm:true,lite:function(){return false}});return still.plate.apply(0,arguments)}};
})(this);
