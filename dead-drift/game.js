/* Dead Drift: drawing, input, sound and the day on the water. Physics lives in sim.js. */
(function(){
'use strict';
var S=window.Sim,B=window.Fight,A=window.Art,P=window.Fish,Tr=window.Trout,Q=window.Goals,Rk=window.Rods,$=function(i){return document.getElementById(i)};
var cv=$('cv'),g=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
var DAY=330,RANGE=480,NET=80;            // seconds in a fishing day, longest cast, distance to net a fish
var KEY='deaddrift.v1';

// Rounded boxes for browsers that don't have canvas roundRect
function rbox(x,y,w,h,r){if(g.roundRect){g.roundRect(x,y,w,h,r);return}
  g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}

/* ---------- Saved data ---------- */
var save={log:[],best:{},daily:{},tips:{},sound:true,days:0,noInstall:0,sideways:0,seen:{},glass:'',buzz:true,legends:{},fights:0,goals:null,rod:'',rods:{},left:false};
try{var raw=JSON.parse(localStorage.getItem(KEY));if(raw&&raw.log)for(var k0 in save)if(raw[k0]!==undefined)save[k0]=raw[k0]}catch(e){}
function store(){try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}}

/* ---------- State ---------- */
var W=0,H=0,DPR=1,tall=false,short=false,side90=false,turn=false,VS=1,sc=1,ox=0,oy=0;
var rod=Rk.get(save.rod),game=null,river,fish=[],bugs=[],rings=[],foam=[],floats=[],still=null,season='winter',look,place=null;
var plan=S.makePlan(1,S.seasonOf(new Date())),st='home',ang={u:760,v:496},tip={u:760,v:430},line=null,aim=null,reach=0,fly='adams',nymph='',drop=1,dip=0,tickAt=-9,snag=null,cast=null,fight=null,driftT=0,T=0,idle=0;
var touchy=matchMedia('(pointer:coarse)').matches;document.body.classList.toggle('touch',touchy);
var cam={z:1,x:0,y:0,fx:0,fy:0},slow=1,spray=[],foamy=[],air={cloud:.2,rain:0},sky=null,level=0,bold=0,wasPeak=false,wasRain=false;
var lite=0,mainDown=false,spawnT=0,fxr=S.rng(99),keyAim=null,passed={};

var LOOK={
  winter:{deep:[17,58,71],mid:[42,95,107],lite:[108,151,158],bank:'#e8eef3',bank2:'#cfdbe5',shade:'rgba(70,105,140,.34)',bar:'#8d959b',bar2:'#747d84',rock:'#5f6a72',rockTop:'#f4f8fb',con:['#1f4440','#2b5a50','#e8f1f4'],dec:null,tuft:'#a8946a'},
  spring:{deep:[22,72,70],mid:[54,113,102],lite:[132,172,146],bank:'#86ab5c',bank2:'#749a4e',shade:'rgba(30,60,30,.34)',bar:'#a5a294',bar2:'#8b887b',rock:'#6a706c',rockTop:'#8b918b',con:['#254d3a','#33664a','#438059'],dec:['#a9c96a','#bcd982','#f0c3cf'],tuft:'#5f8a3e'},
  summer:{deep:[14,72,84],mid:[40,112,116],lite:[124,172,156],bank:'#6b9a50',bank2:'#5a8743',shade:'rgba(18,50,28,.38)',bar:'#aba999',bar2:'#918f80',rock:'#686f70',rockTop:'#8d9594',con:['#1f4a38','#2b6148','#3a7857'],dec:['#3f7d45','#549352','#6aa75c'],tuft:'#c9b45a'},
  fall:{deep:[21,62,76],mid:[52,101,110],lite:[132,162,152],bank:'#b7974e',bank2:'#a3843f',shade:'rgba(60,42,18,.36)',bar:'#a09c90',bar2:'#868277',rock:'#666b6c',rockTop:'#8a908e',con:['#274a3b','#345f4a','#457558'],dec:['#d8702a','#e39a2f','#bf4329'],tuft:'#8a6a2c'}};

/* ---------- View ---------- */
function layout(later){
  DPR=Math.min(window.devicePixelRatio||1,lite>1?1.25:2);W=innerWidth;H=innerHeight;
  // An upright phone gets the "turn your phone" screen. Only if its rotation is locked do we turn the stage ourselves:
  // doing it for everyone made the picture spin twice when the phone rotated too.
  var up=phone()&&H>W;if(!up&&save.sideways&&phone()){save.sideways=0;store()}
  setTurn(up&&!save.sideways);side90=up&&!turn;if(side90){W=innerHeight;H=innerWidth}
  cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);
  tall=H>W;short=!tall&&(H<=480||phone());
  var bc=document.body.classList,rs=document.documentElement.style;bc.toggle('tall',tall);bc.toggle('short',short);bc.toggle('slim',short&&W<640);bc.toggle('sideways',side90);
  rs.setProperty('--w',W+'px');rs.setProperty('--h',H+'px');
  var along=tall?H:W,across=tall?W:H;
  sc=Math.max(across/S.V,along/S.U);
  if((short||turn)&&game)sc=Math.max(Math.min(across/535,along/900),along/S.U);   // crop the banks so the river fills a phone
  if(turn&&game)sc*=1.12;                                                // closer, so the angler stands above the words
  var small=place&&place.creek&&!place.loop&&game;if(small)sc*=short?1.16:1.22;       // step in closer on a creek
  VS=S.clamp(.92/sc,1,1.5);                                              // keep flies and line readable when zoomed out
  var u0=clampView(turn&&game?ang.u-along/sc*.34:715-along/sc/2,along),v0=small?S.clamp((place.far+place.near)/2-(short?20:6)-across/sc/2,0,S.V-across/sc):short&&game?S.clamp(280-across/sc/2,0,S.V-across/sc):(S.V-across/sc)*.8;
  if(tall){ox=-v0*sc;oy=-u0*sc}else{ox=-u0*sc;oy=-v0*sc}
  view={u0:u0,u1:u0+along/sc,v0:v0,v1:v0+across/sc};if(river&&later!==true)paintStill();
}
var view={u0:0,u1:1400,v0:0,v1:600};
function setTurn(on){
  var n=game?game.caught.length:0;$('turnTitle').textContent=game?'Turn your phone sideways':'Dead Drift';
  $('turnSub').textContent=!game?'Turn your phone sideways to fish.':st==='over'?'Your day’s done. Turn it to see how you did.':(place?place.name+', paused':'Paused')+' at '+clock()+'. '+(n?n+' fish so far.':'No fish yet.');
  if(on===turn)return;turn=on;document.body.classList.toggle('turn',on);$('stage').inert=on;last=0;mainDown=false;aim=null;held={};cam.z=1;cam.x=cam.y=0;if(game)snd.pause(on)}
// Held upright, the river still runs behind the words. On the start screen trout keep rising; mid-day the fishing waits and only the water moves.
function stepTurn(dt){
  if(landing&&landing.up)shore.draw(g,W,H,DPR);
  else{if(!game){acc+=dt;while(acc>=1/60){step(1/60);acc-=1/60}}else if(!calm){T+=dt;stepFoam(dt)}draw(game?0:dt)}
  drawTurnPhone()}
// The little phone shows this same water, lying the way it will once you turn
function drawTurnPhone(){var c=$('turnPic'),x=c.getContext('2d'),w=c.width,h=c.height;x.setTransform(1,0,0,1,0,0);x.imageSmoothingQuality='high';
  if(landing&&landing.up){var b=cv.width*h/w;x.drawImage(cv,0,S.clamp(cv.height*.42-b/2,0,cv.height-b),cv.width,b,0,0,w,h);return}
  var k=Math.max(w/cv.height,h/cv.width);x.setTransform(0,k,k,0,(w-cv.height*k)/2,(h-cv.width*k)/2);x.drawImage(cv,0,0)}
function phone(){return matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<600}
function loc(e){var q=side90?{x:e.clientY,y:innerWidth-e.clientX}:{x:e.clientX,y:e.clientY};if(save.left)q.x=W-q.x;return q}
/* Left-handed: the page mirrors the whole canvas (.lefty #cv in style.css), so upstream is to the right and the casting thumb comes in from the
   lower left without covering it. Everything in here still works in unmirrored screen coordinates: loc() turns touches around on the way in, and
   fillText turns words back so they read. Anything that says left or right to the player has to ask save.left. */
var write=g.fillText;g.fillText=function(t,x,y){if(!save.left||g!==this){write.call(this,t,x,y);return}this.save();this.translate(x,y);this.scale(-1,1);if(this.textAlign==='left')this.textAlign='right';else if(this.textAlign==='right')this.textAlign='left';write.call(this,t,0,0);this.restore()};
function setHand(left){save.left=!!left;store();document.body.classList.toggle('lefty',save.left);$('upSide').textContent=save.left?'right':'left'}
function clampView(u,along){return S.clamp(u,0,Math.max(0,S.U-along/sc))}
function world(base){var z=base?1:cam.z,k=sc*DPR*z,x=(base?ox:ox*z+cam.x)*DPR,y=(base?oy:oy*z+cam.y)*DPR;if(tall)g.setTransform(0,k,k,0,x,y);else g.setTransform(k,0,0,k,x,y)}
function toS(u,v){var x=tall?v*sc+ox:u*sc+ox,y=tall?u*sc+oy:v*sc+oy;return{x:x*cam.z+cam.x,y:y*cam.z+cam.y}}
function toW(x,y){x=(x-cam.x)/cam.z;y=(y-cam.y)/cam.z;return tall?{u:(y-oy)/sc,v:(x-ox)/sc}:{u:(x-ox)/sc,v:(y-oy)/sc}}

/* ---------- Things that don't move (scene.js) ---------- */
var wat=window.Water.make();
var scenery={logs:[]};
var runs=0;
function paintStill(){if(!still)still=document.createElement('canvas');still.run=++runs;still.width=cv.width;still.height=cv.height;var main=g,c=still.getContext('2d');g=c;world(true);g=main;
  scenery=window.Scene.paint(c,{river:river,look:look,season:scn(season),place:place,pp:sc*DPR});
  wat.reset(river,scenery.solid,river.loop?0:scenery.wall,still,ox*DPR,oy*DPR,sc*DPR,tall);}
function mix(a,b,t){return[0,1,2].map(function(i){return Math.round(a[i]+(b[i]-a[i])*t)})}

/* ---------- Light, weather and the hatch ---------- */
var sk=window.Sky.make({calm:calm,lite:function(){return lite}});
function scn(s){return s==='night'?'summer':s}                     // night is a summer night, on summer scenery
function night(){return season==='night'}
function sun(){return 1-S.smooth(.42,.75,air.cloud)}
function hour(){return game?game.t/DAY:.12}
function stepSky(dt){var t=hour();air=sky.now(t);level=game?S.hatchLevel(plan,t):.3;bold=S.boldness(season,t,air,level);sk.step(dt,t,air);wild.hatch(night()?level*.6:level);
  if(!game||st==='over')return;snd.rain(air.rain);
  var wet=air.rain>.3||air.snow>.3;if(wet!==wasRain){wasRain=wet;if(game.t>1){lastBug=bugId();coach(!wet?(scn(season)==='winter'?'The snow’s letting up.':'The rain’s moving off. Check what’s hatching now.'):season==='winter'?'Snow’s moving in. Trout get bolder under it.':'Rain’s moving in. Little olives hatch in it, and trout get bolder.',7)}}
  var peak=level>.62;if(peak!==wasPeak){wasPeak=peak;
    if(peak){(fish.extra||[]).forEach(function(f){f.state='feed';f.wait=Math.random()*1.5;if(fish.indexOf(f)<0)fish.push(f)});
      var b=bugId();if(st!=='fight'&&st!=='land')coach(b==='hopper'?'A gust just knocked some hoppers in. Cast now!':b==='rusty'||b==='trico'?'Spinner fall! They’re all coming up.':'They’re all coming up. Cast now!',5)}
    else fish.forEach(function(f){if(f.guest&&f.state!=='hooked'&&f.state!=='take'&&f.state!=='look'&&f.state!=='caught')f.state='gone'})}}
/* The camera eases in, and time slows, when a river's best trout tips up to look at the fly */
function starFish(f){return f.legend||!f.guest&&f.len>=(place?place.big[0]:16.5)}
function stepCam(dt){var q=st==='drift'&&!calm&&lite<2&&fish.filter(function(f){return(f.state==='look'||f.state==='take')&&starFish(f)})[0],jz=!q&&!calm&&lite<2&&st==='fight'&&(fight.air||fight.kind==='jump'&&fight.warn>0)?fight:null,far=1.75;
  if(jz){q={x:jz.u,y:jz.v,state:jz.air?'leap':''};far=starFish(jz.f)?2.2:2}
  if(st==='land'&&landing&&!landing.up&&!calm&&lite<2){q={x:landing.u,y:landing.v,state:''};far=2.3}
  if(q){var bx=tall?q.y*sc+ox:q.x*sc+ox,by=tall?q.x*sc+oy:q.y*sc+oy;cam.fx=cam.z<1.01?bx:cam.fx+(bx-cam.fx)*Math.min(1,dt*4);cam.fy=cam.z<1.01?by:cam.fy+(by-cam.fy)*Math.min(1,dt*4)}
  slow+=((q&&q.state==='look'?.42:q&&q.state==='leap'?.55:1)-slow)*Math.min(1,dt*7);
  cam.z+=((q?far:1)-cam.z)*Math.min(1,dt*(jz?6:q?3.4:fight?2.6:5));if(!q&&cam.z<1.004){cam.z=1;cam.x=cam.y=0;return}
  var h=Math.min(1,(cam.z-1)/.75);cam.x=S.clamp(S.lerp(cam.fx,W/2,.65*h)-cam.fx*cam.z,W-W*cam.z,0);cam.y=S.clamp(S.lerp(cam.fy,H*.55,.65*h)-cam.fy*cam.z,H-H*cam.z,0)}

/* ---------- Water that moves ---------- */
var F={u:0,v:0};
function seedFoam(){foam=[];for(var i=0;i<420;i++)foam.push(newFoam({},true))}
function newFoam(p,any){
  // some foam starts at a boulder's shoulders and peels off downstream, which is what marks the seams behind it
  if(river.rocks.length&&fxr()<.045*river.rocks.length){var o=river.rocks[fxr()*river.rocks.length|0],k=fxr()<.5?-1:1,a=k*(1.3+fxr()*.9),d=o.r*1.12+4+fxr()*fxr()*16;p.u=o.u+Math.cos(a)*d;p.v=o.v+Math.sin(a)*d;
    if(river.wet(p.u,p.v,2)){p.life=1.2+fxr()*2.4;p.age=any?fxr()*p.life:0;p.w=1;p.rock=1;return p}}
  p.rock=0;for(var i=0;i<20;i++){p.u=any?fxr()*S.U:fxr()*S.U*.9;p.v=50+fxr()*490;if(river.wet(p.u,p.v,4))break}
  p.life=2+fxr()*5;p.age=any?fxr()*p.life:0;p.w=.8+fxr()*1.3;return p}
function stepFoam(dt){for(var i=0;i<foam.length;i++){var p=foam[i];river.flow(p.u,p.v,F);p.u+=F.u*dt;p.v+=F.v*dt;p.age+=dt;p.fu=F.u;p.fv=F.v;
  if(p.age>p.life||p.u>S.U||!river.wet(p.u,p.v,1))newFoam(p)}}
// Each line is traced back along the current, so it bends around boulders the way the water does
function traceFoam(p){
  var s=Math.hypot(p.fu||0,p.fv||0),span=.16+s*.0052,n=s<30?3:7,dt=span/n,u=p.u,v=p.v,q=p.q||(p.q=new Float32Array(16)),k=1;q[0]=u;q[1]=v;
  for(var i=0;i<n;i++){river.flow(u,v,F);var mu=u-F.u*dt*.5,mv=v-F.v*dt*.5;river.flow(mu,mv,F);u-=F.u*dt;v-=F.v*dt;if(!river.wet(u,v,2.5))break;q[k*2]=u;q[k*2+1]=v;k++}
  p.n=k;p.sp=s}
function curve(q,k){g.moveTo(q[0],q[1]);if(k===2){g.lineTo(q[2],q[3]);return}
  for(var i=1;i<k-1;i++){var x=(q[i*2]+q[i*2+2])/2,y=(q[i*2+1]+q[i*2+3])/2;if(i===k-2){x=q[i*2+2];y=q[i*2+3]}g.quadraticCurveTo(q[i*2],q[i*2+1],x,y)}}
// The moving surface (water.js), over whatever part of the river the camera sees. False if this device can't, or is struggling.
function drawWater(){if(lite>1||!wat.ok())return false;var a=toW(0,0),b=toW(W,H),L=sk.look(),k=Math.min(lite?.8:1.5,DPR,Math.sqrt(1.2e6/(W*H))),along=tall?H:W,across=tall?W:H;
  var c=wat.paint({t:T,box:[a.u,a.v,b.u,b.v],w:along*k,h:across*k,sun:L.sun,low:L.low,am:L.am,night:L.night,mist:L.mist,glare:S.clamp((1-clear)/.8,0,1),tip:tiltOn?pitch:0,still:calm?0:1});
  g.drawImage(c,a.u,a.v,b.u-a.u,b.v-a.v);drawFlecks();
  // a rise smooths the surface under it, which keeps its rings easy to see over foam
  rings.forEach(function(r){if(r.r<9||r.t>r.l)return;var q=4+r.r*Math.min(1,.35+r.t/r.l),y=g.createRadialGradient(r.u,r.v,q*.55,r.u,r.v,q*1.25),e=.5*Math.min(1,r.t*8)*(1-r.t/r.l)*(r.s||1);y.addColorStop(0,'rgba(8,38,48,'+e.toFixed(3)+')');y.addColorStop(1,'rgba(8,38,48,0)');g.fillStyle=y;g.beginPath();g.arc(r.u,r.v,q*1.25,0,7);g.fill()});return true}
// Flecks of foam riding the current, so you can read its speed in the smooth water too
function drawFlecks(){for(var b=0;b<2;b++){g.fillStyle=sk.night?'rgba(200,218,255,'+[.2,.38][b]+')':'rgba(250,252,250,'+[.34,.66][b]+')';g.beginPath();for(var i=0;i<foam.length;i+=3){var p=foam[i],e=Math.min(1,p.age*1.6,(p.life-p.age)*1.6);if((e<.5?0:1)!==b||e<.1)continue;
    for(var k=0;k<1+i%4;k++){var r=(.55+(i*7+k*5)%5*.13)*VS,u=p.u+((i*13+k*31)%9-4)*.8*(k?1:0),v=p.v+((i*5+k*17)%7-3)*.55*(k?1:0);g.moveTo(u+r,v);g.arc(u,v,r,0,7)}}g.fill()}}
function drawFoam(){g.lineCap=g.lineJoin='round';var i,p,b;
  for(i=0;i<foam.length;i++)traceFoam(foam[i]);
  for(b=0;b<3;b++){
    for(var pass=0;pass<2;pass++){ // a faint full-length tail, then a brighter front, so lines taper instead of ending square
      g.strokeStyle='rgba(255,255,255,'+[[.08,.13],[.14,.2],[.2,.32]][b][pass]+')';g.lineWidth=[[1,1.2],[1.1,1.6],[1.2,2]][b][pass];g.beginPath();
      for(i=0;i<foam.length;i++){p=foam[i];if(p.n<2)continue;var e=Math.min(1,p.age*1.6,(p.life-p.age)*1.6),q=e<.35?0:p.sp<34?(p.rock?1:0):p.sp<62?1:2;if(q!==b||e<.1)continue;
        curve(p.q,pass?Math.max(2,Math.ceil(p.n*.55)):p.n)}
      g.stroke()}}
  drawRockWater()}
// Water piles up in a soft crescent on the front of each boulder
function drawRockWater(){var t=calm?0:T;river.rocks.forEach(function(o){river.flow(o.u-o.r-16,o.v,F);var push=S.clamp(F.u/60,.2,1.1),R=o.r*1.1+1,i,n=14,w=1.15,th=(2.2+o.r*.1)*(.7+.4*push);
  g.fillStyle='rgba(255,255,255,'+(.34*push).toFixed(3)+')';g.beginPath();
  for(i=0;i<=n;i++){var x=i/n*2-1,a=Math.PI+x*w,r=R+Math.pow(1-x*x,.8)*(th+Math.sin(t*2.2+i*1.3+o.s)*.9);i?g.lineTo(o.u+Math.cos(a)*r*1.04,o.v+Math.sin(a)*r*.97):g.moveTo(o.u+Math.cos(a)*r*1.04,o.v+Math.sin(a)*r*.97)}
  for(i=n;i>=0;i--){a=Math.PI+(i/n*2-1)*w;g.lineTo(o.u+Math.cos(a)*(R-.5)*1.04,o.v+Math.sin(a)*(R-.5)*.97)}g.fill()})}
function ring(u,v,r,s){rings.push({u:u,v:v,r:r||20,t:0,s:s||1,l:1.7,n:Math.random()*6})}
/* ---------- Big moments ----------
   Each leaves a mark in three places: on the trout or the angler, on the light, and on the ground (fx.js). k: how big, from the size of the trout. */
var fx=window.Fx.make({calm:calm,lite:function(){return lite}}),bedCol=null;
function weight(f){return S.clamp(f.len/15,.4,1.45)*(f.legend?1.1:1)}
function lightNow(){var L=sk.look();return night()?{c:[150,184,255],s:.8}:{c:mix([232,240,244],L.low>.35?[255,206,138]:[255,246,218],L.sun),s:.5+.5*L.sun}}
function bed(){return bedCol||(bedCol=mix(window.Scene.hex(window.Scene.land(place).bed),[214,196,158],.35))}
function mark(u,v,k){var L=lightNow();fx.bloom(u,v,k,L.c,L.s);fx.kick(u,v,16+26*k,bed());fx.soak(u,v,k,river);
  rings.push({u:u,v:v,r:60+70*k,t:0,s:.55,l:2.6,n:Math.random()*6});for(var i=0;i<(lite?1:3);i++){var a=Math.random()*6.283;froth(u+Math.cos(a)*(10+16*k),v+Math.sin(a)*(8+12*k),1,5+7*k,3)}} // a last wide swell, and foam that hangs around after
// The light holds its breath while a good trout has the fly, or a hooked one's about to leave the water
function stepMark(dt){var q=st==='drift'&&fish.filter(function(f){return f.state==='take'||f.state==='look'&&starFish(f)})[0],z=st==='fight'?fight:null;
  if(q)fx.hold(q.state==='take'?.10+.07*weight(q):.10,q.x,q.y);else if(z&&(z.air?z.air/z.airD<.5:z.kind==='jump'&&z.warn>0))fx.hold(.10+.08*weight(z.f),z.u,z.v);else fx.hold(0);
  fx.step(dt,river)}
/* A trout leaving in a hurry: it bends into a C, bolts, then coasts and fades into the deep. how: 'lost' if it was on the line. */
var bolts=[];
function bolt(f,u,v,how){var i,j,best=0,bs=-1e9,L=bodyLen(f);
  for(i=0;i<16;i++){var a=i/16*6.283,c=Math.cos(a),s=Math.sin(a),n=0;for(j=1;j<5;j++){if(!river.wet(u+c*j*36,v+s*j*36,6))break;n+=.6+river.depth(u+c*j*36,v+s*j*36)}var q=n+Math.cos(a-Math.atan2(v-ang.v,u-ang.u))*.9-c*.5+Math.random()*.4;if(q>bs){bs=q;best=a}}
  bolts.push({f:f,u:u,v:v,a:best,from:how==='lost'&&f.m&&f.m.h!==null?f.m.h:Math.PI,t:calm?.12:0,go:0,ph:0,L:L,lost:how==='lost',far:Math.min(190,70+L*2.4)})}
var BEND=.12,DASH=.42;
function stepBolts(dt){for(var i=bolts.length;i--;){var b=bolts[i],p;b.t+=dt;if(b.t<BEND)continue;
  if(!b.go){b.go=1;var k=weight(b.f);rise(b.u,b.v,b.f,1,'splash');snd.splash(panOf(b.u,b.v),b.f.len);fx.kick(b.u,b.v,12+20*k,bed())}
  p=(b.t-BEND)/DASH;var s=b.far*(p<1?2.1*(1-p*.75):.52*Math.exp(-(p-1)*1.6)),nu=b.u+Math.cos(b.a)*s*dt/DASH*.8,nv=b.v+Math.sin(b.a)*s*dt/DASH*.8;b.ph+=dt*(p<1?44:44*Math.exp(-(p-1)*1.4)+6);
  if(river.wet(nu,nv,5)){b.u=nu;b.v=nv}else b.a+=(b.turn||(b.turn=Math.random()<.5?-1:1))*dt*9;if(b.t>1.5)bolts.splice(i,1)}}
function drawBolts(){bolts.forEach(function(b){var w=Math.min(1,b.t/BEND),p=(b.t-BEND)/DASH,d=Math.atan2(Math.sin(b.a-b.from),Math.cos(b.a-b.from)),h=b.from+d*(p<0?.35*w:Math.min(1,.35+p*3.2)),a=(.4+.45*clear)*Math.min(1,(1.5-b.t)/.7);
  if(p>0&&p<1.5)wake(b.u+Math.cos(h)*b.L*.4,b.v+Math.sin(h)*b.L*.4,h,b.L*(.6+p*.35),.42*(1-p/1.5));
  Tr.draw(g,b.u,b.v,b.f,{L:b.L,a:a,ang:h+Math.PI,ph:p<0?1.2+w:b.ph,amp:calm?.6:p<0?1+3.4*w:p<1?2.5:1.2,fl:p<0?w*.8:Math.max(0,.8-p),side:d>0?1:-1,up:p<0?.4:0,clear:clear,lite:lite,night:sk.night,px:sc*cam.z})})}
// The V a trout pushes when it's moving fast near the top
function wake(u,v,h,len,k){if(k<.03)return;g.save();g.translate(u,v);g.rotate(h);g.lineCap='round';for(var j=0;j<2;j++){g.strokeStyle='rgba(255,255,255,'+(k*(j?.3:.7)).toFixed(3)+')';g.lineWidth=(j?3.2:1.4)*Math.sqrt(VS);g.beginPath();[-1,1].forEach(function(s){g.moveTo(2,s*1.5);g.quadraticCurveTo(-len*.3,s*len*.24,-len,s*len*.33)});g.stroke()}g.restore()}
// Water humping up over a trout before it breaks the surface
function bulge(u,v,r,k){if(k<.04)return;var q=g.createRadialGradient(u-r*.25,v-r*.3,0,u,v,r);q.addColorStop(0,'rgba(255,255,255,'+(.34*k).toFixed(3)+')');q.addColorStop(.45,'rgba(200,226,230,'+(.07*k).toFixed(3)+')');q.addColorStop(.8,'rgba(4,30,40,'+(.15*k).toFixed(3)+')');q.addColorStop(1,'rgba(4,30,40,0)');g.fillStyle=q;g.beginPath();g.ellipse(u,v,r,r*.8,0,0,7);g.fill()}
// A trout coming up. How it looks tells you about the fish (trout.js): a sip, a splash, or a big nose
function bigFish(f){return f.len>=15||starFish(f)}
function rise(u,v,f,k,how){how=how||Tr.style(f,bugId(),bigFish(f));var L=bodyLen(f),nose=how==='nose';
  rings.push({u:u,v:v,u0:u,v0:v,r:(10+f.len*1.15)*(k||1),t:0,s:1,l:Tr.LIFE[how],n:Math.random()*6,k:how,f:f,L:L});
  if(how==='splash'){if(LACE)froth(u,v,lite?1:3,L*.42*(k||1));throwDrops(u,v,lite?4:9+f.len*.6|0,L*.3,L*1.15)}else if(nose&&LACE&&!lite)froth(u+L*.2,v,1,L*.36)}
function stepRings(dt){for(var i=rings.length;i--;){var r=rings[i];r.t+=dt;river.flow(r.u,r.v,F);r.u+=F.u*dt*.8;r.v+=F.v*dt*.8;if(r.t>r.l)rings.splice(i,1)}}
function drawRings(){Tr.rings(g,rings,{calm:calm,night:sk.night,k:grow(),lite:function(){return lite}})}

/* ---------- Insects and trout ---------- */
function bugId(){return S.hatchAt(plan,game?game.t/DAY:.2,air.rain)}
/* Trout see far more bugs than you do. Only a few are drawn, well apart, so there's always one to match your fly to and the water stays clear.
   The rest drift by undrawn, which keeps the trout rising as often as a real hatch would. */
function shown(u,v){var n=0,i,b;for(i=0;i<bugs.length;i++){b=bugs[i];if(!b.show)continue;n++;if(Math.abs(b.u-u)<110&&Math.abs(b.v-v)<50)return false}return n<Math.round(S.lerp(3,7,level))}
function drawBugs(){bugs.forEach(function(b){if(!b.show)return;g.globalAlpha=Math.max(0,Math.min(1,(b.t-b.on)*2,(9-b.t)*2));tinyBug(b.u,b.v,b.id,bugScale(b.id))});g.globalAlpha=1}
function spawnBug(pre){
  var f=null,c=fish.filter(function(x){return x.state==='feed'}),q;
  if(c.length&&fxr()<.8){f=c[Math.floor(fxr()*c.length)];q={u:f.u,v:f.v+(fxr()-.5)*8};var back=pre?fxr()*3:2+fxr()*2.2;
    for(var i=0;i<back*30;i++){river.flow(q.u,q.v,F);var nu=q.u-F.u/30,nv=q.v-F.v/30;if(!river.wet(nu,nv,2))break;q.u=nu;q.v=nv}}
  else q={u:250+fxr()*500,v:110+fxr()*370};
  if(river.wet(q.u,q.v,3)){var id=bugId();bugs.push({u:q.u,v:q.v,id:id==='mouse'?'caddis':id,t:0,on:0,a:fxr()*6,show:shown(q.u,q.v)})}
}
function stepBugs(dt){
  spawnT-=dt;if(spawnT<0){spawnT=(.7+fxr()*.7)*S.lerp(1.15,.2,level);if(bugs.length<S.lerp(14,46,level))spawnBug()}
  for(var i=bugs.length;i--;){var b=bugs[i];river.flow(b.u,b.v,F);b.u+=F.u*dt;b.v+=F.v*dt;b.t+=dt;
    var gone=b.t>9||!river.wet(b.u,b.v,2);
    if(!gone)for(var j=0;j<fish.length;j++){var f=fish[j];if(f.state!=='feed'||f.wait>0)continue;
      if(b.u<f.u-5&&b.u>f.u-5-Math.max(12,F.u*.42)&&Math.abs(b.v-f.v)<12)f.see=.12; // it's seen this one, and tips up to meet it
      if(Math.abs(b.u-f.u+5)<6&&Math.abs(b.v-f.v)<12){gone=true;f.wait=S.lerp(2.9,1.1,level);f.up=1;f.x=b.u+bodyLen(f)*.42;f.y=b.v;rise(b.u,b.v,f);snd.rise(f.len,panOf(b.u,b.v));break}}
    if(gone)bugs.splice(i,1)}
  // never leave the water bare while something's hatching
  if(!bugs.some(function(b){return b.show})){var h=bugs.filter(function(b){return b.t<6})[0];if(h){h.show=true;h.on=h.t}}
}
function stepFish(dt){
  fish.forEach(function(f){f.t+=dt;if(f.legend)stepLegend(f);if(f.wait>0)f.wait-=dt;var up0=f.up||0;f.up=Math.max(0,up0-dt*1.4);if(up0>.45&&f.up<=.45&&f.m&&!calm){f.m.fl=.55;f.m.side=Math.random()<.5?-1:1} // and turns back down with a flash
    f.see=Math.max(0,(f.see||0)-dt);f.brew=(f.brew||0)+((f.see>0||f.state==='look'?1:0)-(f.brew||0))*Math.min(1,dt*(f.see>0?11:6));
    if(f.state==='down'){f.down-=dt;if(f.down<=0){f.state=calmState(f);f.x=f.u;f.y=f.v}}
    if(f.deep&&f.state==='lie'){f.x+=(f.u-f.x)*Math.min(1,dt*2);f.y+=(f.v-f.y)*Math.min(1,dt*2);f.wink=(f.wink===undefined?Math.random()*4:f.wink)-dt;if(f.wink<-.55)f.wink=2.5+Math.random()*4}
    if(f.state==='feed'){f.x+=(f.u-f.x)*Math.min(1,dt*2);f.y+=(f.v-f.y)*Math.min(1,dt*2)}
    Tr.motion(f,dt,f.state==='look'?9:f.state==='lie'?3:5,calm)});
}
/* ---------- Polarized glasses ----------
   Tilting the phone works like tipping your head in polarized sunglasses: the glare drops away, the bottom comes up and the
   trout stand out. clear runs 0 (full glare) to 1. Computers have no tilt, so they get a fixed, fairly clear view. */
var TILT=window.DeviceOrientationEvent&&matchMedia('(pointer:coarse)').matches,ASK=TILT&&typeof DeviceOrientationEvent.requestPermission==='function';
var clear=.55,tiltOn=false,pitch=0,rest=null,film=null,listening=false;
// Angle of the screen from lying flat (0) to upright (90), whichever way the phone is turned. Worked out from gravity so it never jumps.
function onTilt(e){if(e.beta===null||e.gamma===null)return;var b=e.beta*Math.PI/180,c=e.gamma*Math.PI/180,ux=-Math.cos(b)*Math.sin(c),uy=Math.sin(b),uz=Math.cos(b)*Math.cos(c),
  a=side90?90:(screen.orientation&&screen.orientation.angle!==undefined?screen.orientation.angle:window.orientation||0);a=(a%360+360)%360;
  tilted(Math.atan2(a===90?ux:a===270?-ux:a===180?-uy:uy,uz)*180/Math.PI)}
function tilted(p){pitch=p;if(rest===null)rest=p;tiltOn=true}
function stepClear(dt){var want=.55;
  if(tiltOn){var d=pitch-rest;if(Math.abs(d)>180)d-=Math.sign(d)*360;var k=Math.abs(d);
    // how you usually hold it is the starting point; it follows you when you shift around, slowly enough to leave time for a good look
    rest+=d*Math.min(1,dt/(k<5?2.5:22));want=S.clamp((k-4)/11,0,1);want=.2+.8*want*want*(3-2*want);if(want>.8&&!save.tips.tilt){save.tips.tilt=1;store()}}
  clear+=(want-clear)*Math.min(1,dt*7)}
function listen(){if(listening)return;listening=true;addEventListener('deviceorientation',onTilt)}
function unlisten(){removeEventListener('deviceorientation',onTilt);listening=tiltOn=false;rest=null}
// iPhones only let a page read tilt after a tap and a yes, and may ask again on another visit
function askTilt(done){if(!ASK){listen();if(done)done(true);return}
  try{DeviceOrientationEvent.requestPermission().then(function(r){if(r==='granted')listen();if(done)done(r==='granted')},function(){if(done)done(false)})}catch(e){if(done)done(false)}}
function glasses(){if(!TILT||listening||save.glass==='off')return;if(ASK&&save.glass==='on'){askTilt();return}
  // Many phones just send it. Only bring up the question if this one doesn't, and never mid-cast.
  listen();var n=0;(function look(){setTimeout(function(){if(tiltOn||!ASK||!game||save.glass)return;if(st!=='ready'||ptr||turn||document.querySelector('dialog[open]')){if(++n<60)look();return}unlisten();$('dGlass').showModal()},900)})()}
// Two sheets of sky glare that trade places as you tilt (only for phones that can't run water.js, which does its own), the color of the riverbed, and its cobble
function paintFilm(){var W0=300,H0=128,N=P.noise(river.seed+5),bed=window.Scene.hex(window.Scene.land(place).bed),L=[0,1,2].map(function(){var c=document.createElement('canvas');c.width=W0;c.height=H0;return c}),D=L.map(function(c){return c.getContext('2d').createImageData(W0,H0)}),x,y,k;
  for(y=0;y<H0;y++)for(x=0;x<W0;x++){var u=(x+.5)*S.U/W0,v=(y+.5)*S.V/H0,i=(y*W0+x)*4,m=S.clamp(river.depth(u,v)*7,0,1);if(!m)continue;
    if(TILT)for(k=0;k<2;k++){var n=N(u*.006+k*40,v*.017+k*17)*.7+N(u*.017+k*9,v*.055+k*31)*.3,g0=S.clamp((n-.38)/.34,0,1);D[k].data[i]=226;D[k].data[i+1]=238;D[k].data[i+2]=246;D[k].data[i+3]=m*(34+128*g0*g0*(3-2*g0))}
    var q=N(u*.09+70,v*.11+70)*.6+N(u*.3+3,v*.33+3)*.4;for(k=0;k<3;k++)D[2].data[i+k]=S.clamp(bed[k]*(.78+q*.62),0,255);D[2].data[i+3]=m*(150+60*(1-river.depth(u,v)))}
  film=film||{};if(film.L)film.L.forEach(function(c){c.width=0});L.forEach(function(c,j){c.getContext('2d').putImageData(D[j],0,0)});film.L=L;paintBed(N)}
var stones=null;
function paintBed(N){stones=stones||window.Water.cobble();var c=film.bed||(film.bed=document.createElement('canvas')),b=c.getContext('2d'),W0=175,H0=75,m=document.createElement('canvas'),q=m.getContext('2d'),D,x,y,i;c.width=S.U;c.height=S.V;
  function tile(k,turn){var p=b.createPattern(stones,'repeat');b.save();b.rotate(turn);b.scale(k,k);b.fillStyle=p;b.fillRect(-S.U/k,-S.U/k,S.U*3/k,S.U*3/k);b.restore()}
  function mask(f){m.width=W0;m.height=H0;D=q.createImageData(W0,H0);for(y=0;y<H0;y++)for(x=0;x<W0;x++){i=(y*W0+x)*4;D.data[i+3]=255*S.clamp(f((x+.5)*S.U/W0,(y+.5)*S.V/H0),0,1)}q.putImageData(D,0,0);b.globalCompositeOperation='destination-in';b.drawImage(m,0,0,S.U,S.V);b.globalCompositeOperation='source-over'}
  // bigger stones lie in drifts among the small ones
  tile(1.15,.5);mask(function(u,v){return (N(u*.011+5,v*.02+5)-.44)*7});b.globalCompositeOperation='destination-over';tile(.72,0);
  mask(function(u,v){var d=river.depth(u,v);return river.wet(u,v,1)?Math.min(1,d*9)*(1-.45*S.smooth(.35,.95,d)):0});
  if(scenery.solid){b.globalCompositeOperation='destination-out';b.drawImage(scenery.solid,0,0,S.U,S.V);b.globalCompositeOperation='source-over'}m.width=0}
// The river as seen through the glasses, kept ready-mixed. It's only mixed again when the tilt changes, so holding still costs nothing.
var seen={c:null,at:-1,p:0,run:null};
function riverView(){if(!film)return still;if(!seen.c)seen.c=document.createElement('canvas');var c=seen.c,wg=lite<=1&&wat.ok(),gl=wg?2:tiltOn,fresh=seen.run!==still.run||seen.sky!==sk.bakeKey()||c.width!==still.width||c.height!==still.height;
  if(!fresh&&Math.abs(clear-seen.at)<.015&&(wg||clear>.95||Math.abs(pitch-seen.p)<1.2)&&seen.gl===gl)return c;
  if(c.width!==still.width||c.height!==still.height){c.width=still.width;c.height=still.height}
  var main=g,k=(1-clear)*.5,w=.5+.5*Math.sin(pitch*.16);g=c.getContext('2d');g.globalAlpha=1;g.setTransform(1,0,0,1,0,0);g.drawImage(still,0,0);world(true);
  function lay(n,a){if(a<.02)return;g.globalAlpha=a;g.drawImage(film.L[n],0,0,S.U,S.V)}lay(2,.10+.54*clear);g.globalCompositeOperation='overlay';g.globalAlpha=.30+.60*clear;g.drawImage(film.bed,0,0,S.U,S.V);g.globalCompositeOperation='source-over';g.globalAlpha=.26*clear*(night()?.3:1);g.drawImage(film.bed,0,0,S.U,S.V);if(gl===true){var gk=night()?.25:.55+.6*sun();lay(0,k*w*gk);lay(1,k*(1-w)*gk)}g.globalAlpha=1;sk.bake(g,view);g=main;seen.sky=sk.bakeKey();seen.at=clear;seen.p=pitch;seen.run=still.run;seen.gl=gl;return c}
function drawTrout(u,v,ang0,alpha,f,amp){var m=f.m;Tr.draw(g,u,v,f,{L:bodyLen(f),a:alpha,ang:ang0,ph:m.ph,amp:amp*(calm?.4:1),fl:m.fl,side:m.side,up:Math.max(f.up||0,(f.brew||0)*.6),clear:clear,lite:lite,night:sk.night,px:sc*cam.z})}
// A trout turning on a nymph flashes its side. That's how you find the ones that never come up.
function drawWink(f){if(!f.deep||f.state!=='lie'||f.wink>0||!f.m)return;var k=Math.sin(Math.min(1,-f.wink/.55)*3.1416),L=bodyLen(f);g.save();g.translate(f.m.x,f.m.y);g.rotate(f.m.a);g.globalAlpha=k*(sk.night?.3:.62);g.fillStyle='#f4ecd0';g.beginPath();g.ellipse(0,0,L*.3,L*.055+k*L*.03,0,0,7);g.fill();g.restore()}
function drawFish(){fish.forEach(function(f){if(f.state==='caught'||f.state==='gone'||f.state==='down'||!f.m||fight&&fight.f===f)return;
  var a=f.state==='lie'?.24+.34*clear:f.state==='look'?.66:f.state==='take'?.74:.55+.25*Math.max(f.up||0,(f.brew||0)*.6);if(f.state!=='lie')a+=(.97-a)*clear;drawTrout(f.m.x,f.m.y,f.m.a,a,f,f.state==='lie'?.6:1+.7*(f.brew||0));drawWink(f)});drawBolts()}
function drawBulges(){if(lite>1)return;fish.forEach(function(f){if(f.m&&!f.deep&&(f.state==='feed'||f.state==='look')&&f.brew>.15)bulge(f.m.x-bodyLen(f)*.36,f.m.y,bodyLen(f)*.42+3,f.brew*(1-(f.up||0))*(sk.night?.5:1))})}
// The hooked fish, headed where it's running or toward the pull of the line. The line has it by the mouth, so it can never point its
// tail straight at the rod: it runs quartering away, head held a little to one side, and the leader stays clear of its flank.
function swimHooked(dt){var z=fight,m=z.f.m,pull=Math.atan2(ang.v-z.v,ang.u-z.u),h=z.air?z.hd:z.run>0?z.h||0:z.way!==null?z.way:z.kind==='dig'&&z.mt>0?pull+Math.sin(z.pulse*6.28)*.7:pull;
  function off(a){return Math.atan2(Math.sin(a-pull),Math.cos(a-pull))}
  if(!z.swim){z.swim=1;if(m)m.h=m.a+Math.PI}
  if(z.run>0&&!z.air){var o=off(h);if(!z.lean)z.lean=off(m&&m.h!==null?m.h:h)<0?-1:1;if(Math.abs(o)>2.1||o*z.lean<-1.2)h=pull+z.lean*2.1}else z.lean=0; // it keeps to one side for the whole run
  Tr.swing(z.f,h||0,dt,z.run>0?22:z.mt>0?17:11,calm);z.low=(z.low||0)+((z.kind==='dig'&&z.mt>0?1:0)-(z.low||0))*Math.min(1,dt*4);
  // it gathers itself (slows, sinks, bends), goes, then glides while it gets its breath
  var wind=z.warn>0&&!z.air?1:0;z.coil=(z.coil||0)+(wind-(z.coil||0))*Math.min(1,dt*(wind?13:9));z.wk=(z.wk||0)+((z.run>0||z.kind==='charge'&&z.mt>0?1:0)-(z.wk||0))*Math.min(1,dt*(z.run>0?9:2.6));
  z.jolt=Math.max(0,(z.jolt||0)-dt*2.4);var to=wind?.45:z.run>0?1.6:z.mt>0?1.35:.9;z.amp=(z.amp||1.2)+(to-(z.amp||1.2))*Math.min(1,dt*(wind?10:4));if(z.kind==='jump'&&wind)z.low=Math.min(1.3,(z.low||0)+dt*6);
  if(z.kind==='thrash'&&z.mt>0&&m){m.fl=.5+.5*Math.sin(z.t*15);m.side=Math.sin(z.t*7)<0?-1:1}else if(z.stam<.25&&z.run<=0&&m)m.fl=Math.max(m.fl,.35*(1-z.stam*4))} // rolling on top, or over on its side, worn out
function drawHooked(z){var h=z.f.m.h||0,L=bodyLen(z.f),j=z.jolt||0;if(z.wk>.05)wake(z.u+Math.cos(h)*L*.4,z.v+Math.sin(h)*L*.4,h,L*1.5,z.wk*.6);
  if(z.kind==='jump'&&z.warn>0)bulge(z.u,z.v,L*.62,Math.min(1,(z.coil||0)*1.2));
  drawTrout(z.u,z.v,h+Math.PI+(calm?0:Math.sin(z.t*46)*.16*j),Math.max(.3,.78-.34*(z.low||0)-.12*(z.coil||0)),z.f,(z.amp||1.15)+j*1.1)}
// The corner of its mouth on the side the line pulls from, matching the head drawn by trout.js
function mouth(z){var m=z.f.m,L=bodyLen(z.f),h=m&&m.h!==null?m.h:0,c=Math.cos(h),s=Math.sin(h),sd=c*(ang.v-z.v)-s*(ang.u-z.u)<0?-1:1;return{u:z.u+(c*.395-s*sd*.024)*L,v:z.v+(s*.395+c*sd*.024)*L}}
function tinyMouse(u,v,k){k*=VS;g.save();g.translate(u,v);if(tall)g.rotate(Math.PI/2),g.scale(1,-1);g.scale(k,k);g.strokeStyle='#b98a72';g.lineWidth=1.1;g.lineCap='round';g.beginPath();g.moveTo(6,0);g.quadraticCurveTo(11,calm?1:Math.sin(T*9)*3,16,0);g.stroke();
  g.fillStyle='#4a3828';g.beginPath();g.ellipse(0,0,7.5,4.2,0,0,7);g.fill();g.fillStyle='#8a6b4d';g.beginPath();g.ellipse(-.5,-.8,5.6,2.6,0,0,7);g.fill();g.fillStyle='#c79a80';g.beginPath();g.arc(-4.6,-2.6,1.5,0,7);g.arc(-4.6,2.2,1.5,0,7);g.fill();g.restore()}
function tinyBug(u,v,id,s){if(id==='mouse'){tinyMouse(u,v,1.25);return}s*=VS;var o=A.B[id];g.save();g.translate(u,v);if(tall)g.rotate(Math.PI/2),g.scale(1,-1);g.scale(s,s);
  g.fillStyle='rgba(6,24,32,.25)';g.beginPath();g.ellipse(1.5,2,5,2.4,0,0,7);g.fill();
  if(o.spent){g.fillStyle='rgba(225,236,243,.8)';g.beginPath();g.ellipse(-1,-3.4,1.7,3.4,.3,0,7);g.ellipse(-1,3.4,1.7,3.4,-.3,0,7);g.fill()}
  g.fillStyle=o.b;g.beginPath();g.ellipse(0,0,4.4,1.5,0,0,7);g.fill();
  if(o.ant){g.beginPath();g.ellipse(-2.6,0,1.9,1.7,0,0,7);g.ellipse(2.4,0,2.8,2.1,0,0,7);g.fill();g.fillStyle='rgba(225,236,243,.75)';g.beginPath();g.ellipse(1.6,-2.8,1.2,3.4,-.7,0,7);g.ellipse(1.6,2.8,1.2,3.4,.7,0,7);g.fill()}
  if(o.wing||o.post){g.fillStyle=o.post||o.wing;g.beginPath();g.moveTo(-2,0);g.lineTo(0,-6.5);g.lineTo(2.4,-5);g.lineTo(1.6,0);g.fill()}
  if(o.tent){g.fillStyle=o.tent;g.beginPath();g.moveTo(-3,0);g.lineTo(5.5,-2.6);g.lineTo(5.5,2.6);g.fill()}
  g.restore()}
function bugScale(id){return S.lerp(1.5,.72,S.clamp((S.BUGS[id].size-8)/14,0,1))}

/* ---------- Messages ---------- */
function say(t){$('live').textContent=t}
/* ---------- Messages ----------
   One spot, top center, away from the thumbs, and one message at a time. Three kinds, most urgent first:
     act      yellow, up for as long as it's true: "Set the hook!"
     result   what just happened. float() also rings the fish it's about, so nothing has to be read down by a thumb
     tip      coach(). If it comes with a result it goes under it as the why; otherwise it waits its turn
   The first sentence is the big line, so write the thing to do first. In a fight the tension box does all the talking. */
var msg=null,later=null,coachT=0,barKey='',fightSay=null;
function float(u,v,txt,kind){say(txt);if(st==='fight'){fightSay={txt:txt,t:1.2};return}if(kind!=='self')floats.push({u:u,v:v,t:0,kind:kind});msg={head:txt,sub:'',res:true,age:0};coachT=2.6;bar()}
function coach(txt,sec){if(!txt){msg=null;coachT=0;bar();return}
  say(txt);if(msg&&msg.res&&msg.age<1.2&&!msg.sub){msg.sub=txt;coachT=Math.max(coachT,sec||6);bar();return}
  var m=/^(.{4,62}?[.?!]) (.+)$/.exec(txt),n={head:m?m[1]:txt,sub:m?m[2]:'',res:false,age:0,sec:sec||6};
  if(msg&&msg.res||st==='fight'||st==='land'||taking()){later=n;later.wait=14;return}msg=n;coachT=n.sec;bar()}
// By the fourth nymph you can read the dry yourself, so it stops telling you
function taking(){return st==='drift'&&fish.filter(function(f){return f.state==='take'&&!(f.deep&&save.tips.nymphs>2)})[0]}
function bar(){var q=taking(),c=$('coach'),h=q?'Set the hook!':msg?msg.head:'',b=q||!msg?'':msg.sub,k=h+'|'+b,was=barKey.split('|')[0];if(st==='fight'||st==='land'||st==='home'||st==='over')h=k='';
  if(k===barKey)return;barKey=k;c.hidden=!h;c.classList.toggle('act',!!q);c.firstElementChild.textContent=h;c.lastElementChild.textContent=b;c.lastElementChild.hidden=!b;
  if(h&&was&&h!==was){c.style.animation='none';void c.offsetWidth;c.style.animation=''}}
function stepBar(dt){if(msg){msg.age+=dt;if(!taking()){coachT-=dt;if(coachT<=0){msg=null;coachT=0}}}
  if(later&&(later.wait-=dt)<0)later=null;if(!msg&&later&&(st==='ready'||st==='drift')&&!taking()){msg=later;later=null;coachT=msg.sec}bar()}
function tipOnce(id,txt,sec){if(save.tips[id])return false;save.tips[id]=1;store();coach(txt,sec||8);return true}

/* ---------- Sound ---------- */
var snd=window.DriftAudio(window.AudioContext||window.webkitAudioContext,function(){return save.sound});
function panOf(u,v){return S.clamp(toS(u,v).x/W*2-1,-1,1)*(save.left?-.75:.75)}
function ic(n){return'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-'+n+'"/></svg>'}
function showSound(){document.querySelectorAll('.snd').forEach(function(b){b.setAttribute('aria-pressed',!!save.sound);b.innerHTML=ic(save.sound?'snd':'mute')+(save.sound?'Sound on':'Sound off')})}
function toggleSound(){save.sound=!save.sound;store();snd.changed();showSound();say(save.sound?'Sound on':'Sound off')}
/* ---------- The day ---------- */
function today(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
var wild=window.Wild.make({say:function(c){snd.call(c)},seen:function(id,name,u,v){if(!game)return;won(Q.see(goalBook(),id,today()));if(save.seen[id]&&typeof save.seen[id]!=='string'){store();return}
  // the first good look gets a photograph (snap.js), so keep what the river was like just then. A sighting from before the camera is only a name: it gets one now.
  var q=wild.s,many=q.bank.concat(q.swim,q.air).filter(function(o){return(o.A.see||o.id)===id}).length,two=function(x){return Math.round((x||0)*100)/100};
  save.seen[id]={at:place?place.name:'today’s water',p:place?place.id:'',s:season,t:two(hour()),c:two(air.cloud),r:two(air.rain),n:two(air.snow),k:many,v:Math.random()*99991|0,day:today()};store();float(u,Math.max(v,view.v0+70),name)}});
/* ---------- Season goals ----------
   The goals and the counting are in goals.js. Finishing one is announced once the trout is on its way, and again at the end of the day. */
var news=[];
function goalBook(){return save.goals=Q.open(save.goals,today(),save.log)}
function won(L){if(!L.length)return;var n=Q.finished(save.goals),s=Q.seasonIn(save.goals.k),of=Q.GOALS[s].length;
  L.forEach(function(q){game.goals.push(q.t);news.push('Goal done: '+q.t+'.')});
  if(n>=of&&n-L.length<of)news.push('All '+of+' '+s+' goals. Your patch has a gold edge now.');else if(n>=Q.PATCH&&n-L.length<Q.PATCH)news.push('You earned the '+s+' patch. It’s in your logbook.')}
function goalCatch(c,f){var e={night:night(),rain:air.rain>.1,snow:air.snow>.1,gray:air.cloud>.6,thick:level>.62,daily:game.daily,creek:!!(place&&place.creek),deep:!!f.deep},b=goalBook();for(var k in c)e[k]=c[k];game.trip.push(e);won(Q.land(b,e,game.trip))}
function goalLine(){var b=goalBook(),q=Q.next(b,today()),n=Q.finished(b),s=Q.seasonIn(b.k),of=Q.GOALS[s].length;
  return(game.goals.length?'Goal'+(game.goals.length>1?'s':'')+' done: '+game.goals.join('. ')+'. ':'')+(q?(game.goals.length?'That’s '+n+' of '+of+' this '+s+'. ':'')+'Next '+s+' goal: '+q.t+(q.of>1?', '+q.n+' of '+q.of:'')+'.':'You’ve finished every '+s+' goal.')}
function tint(L,w){if(!w)return L;var o={};for(var k in L)o[k]=L[k];o.deep=mix(L.deep,w.map(function(x){return x*.5}),.62);o.mid=mix(L.mid,w,.62);o.lite=mix(L.lite,w.map(function(x){return Math.min(255,x*1.35)}),.55);return o}
// He wades well out from the bank: truer to the sport, and clear of the phone's own swipe area at the bottom of the screen
var WADE=66;
function wadeAt(u){var n=river.near(u);if(place&&place.creek)return n+15;var v=n-WADE;river.rocks.forEach(function(o){var d=Math.abs(u-o.u),k=o.r+20;if(d<k&&o.v>v-k)v=Math.max(v,o.v+Math.sqrt(k*k-d*d))});return Math.min(v,n-14)}
function startSpot(){var best=760,far=-1;[760,710,810,660,860,610,910].some(function(u){var v=wadeAt(u),m=1e9;fish.forEach(function(f){m=Math.min(m,Math.hypot(f.u-u,f.v-v))});if(m>far){far=m;best=u}return m>(place&&place.creek?70:95)});return best}
function openRun(seed,sea,fishSeed){stWas='ready';readyAt=-9;season=sea;look=tint(LOOK[scn(sea)],place&&place.water);river=S.makeRiver(seed,place);var o=S.inSeason(place,sea),big=o?o.big:[16.5,23];
  if(sea==='night'){o={};for(var k in place)o[k]=place[k];o.max=Math.min(big[0]+1,(o.max||16.5)+3);o.min=(o.min||7.5)+1.5;o.tol=(o.tol||0)+4} // the big ones come out after dark
  var lg=game&&place&&game.run===0?S.LEGENDS[place.id]:null;if(lg&&lg.not&&lg.not.indexOf(sea)>=0)lg=null;fish=S.makeFish(river,fishSeed===undefined?seed:fishSeed,o,lg);cam.z=1;cam.x=cam.y=0;slow=1;spray=[];foamy=[];
  if(sea!=='night')S.makeDeep(river,fishSeed===undefined?seed:fishSeed,o,fish,place&&!(game&&game.run)?S.LEGENDS[place.id]:null).forEach(function(f){fish.push(f)});
  fish.forEach(function(f){if(f.legend){var m=save.legends[place.id]||{};f.burned=m.burn;if(game.done[place.id])f.state='gone'}});
  sky=S.makeSky(game?game.seed:seed,sea,place&&place.rainy);if(game)plan=S.makePlan(game.seed,sea,place&&place.id,sky.kind);air=sky.now(hour());level=0;wasPeak=false;wasRain=air.rain>.3;lastBug='';bugs=[];rings=[];floats=[];passed={};layout(true);
  ang.u=startSpot();ang.v=wadeAt(ang.u);line=null;cast=null;fight=null;leaving=null;bolts=[];bedCol=null;fx.clear();aim=null;keyAim=null;seedFoam();paintStill();paintFilm();sk.reset({river:river,trees:scenery.trees,night:sea==='night'});sk.step(0,hour(),air);wild.scale(grow());wild.reset({noSwim:scenery.noSwim,wall:scenery.wall,wallR:scenery.wallR,logs:scenery.logs,fence:scenery.fence,river:river,season:scn(season),land:place&&place.land||'def',u0:view.u0,u1:view.u1,v0:view.v0,v1:view.v1,t:sea==='night'?.97:hour(),hatch:.3,width:river.near(700)-river.far(700),wooded:!place||window.Scene.land(place).dens>.5});snd.scene(sea,hour(),place?place.speed||48:48,place&&place.land);for(var i=0;i<6;i++)spawnBug(true);tip=S.rodTip(ang,{u:ang.u-60,v:200})}
// Named rivers keep the same water every visit; the fish in it come from the day's seed, so a challenge finds the same ones
function openPlace(sea){place=S.stretch(S.riverById(place.id),game.run);openRun(S.hash(place.id+':'+game.run),sea,S.hash(game.seed+':'+place.id+':'+game.run))}
// A new day at random, but never one that opens on the same bug or with the same fly as the last one
function freshSeed(sea){var s,p,q=save.last||[];for(var i=0;i<30;i++){s=(Math.random()*1e9)|0;p=S.makePlan(s,sea,place&&place.id,S.makeSky(s,sea,place&&place.rainy).kind);if(p.list[0][0]!==q[0]&&p.fly!==q[1])break}return s}
function startDay(daily,id,sea0,o){
  o=o||{};
  snd.init();snd.pause(false);news=[];
  var key=today(),sea=daily?S.seasonOf(new Date()):sea0;
  place=daily||!id?null:S.riverById(id);
  var day=daily?S.hash('drift'+key):o.seed!==undefined?o.seed:freshSeed(sea);game={daily:daily,key:key,seed:day,run:0,t:0,caught:[],trip:[],goals:[],casts:0,done:{},from:place?place.id:'t',sea:sea,duel:o.duel||null};takeRod(o.duel?o.duel.rod:save.rod);
  goFull();if(place)openPlace(sea);else openRun(game.seed,sea);fly=plan.fly;nymph='';save.last=[plan.list[0][0],fly];reach=0;st='ready';$('home').hidden=true;$('hud').hidden=false;document.body.classList.remove('home');
  save.days++;store();if(!save.tips.drag)hint=5.5;ui();cv.focus({preventScroll:true});
  if(!save.tips.cast)coach(touchy?'Press the water just upstream of some rings. Slide the target into place, then let go to cast.':'Press the water just upstream of some rings. Let go to cast.',30);
  else if(night())coach('It’s dark. Listen for them, and watch for rings.',6);
  else if(!save.tips.dropper)tipOnce('dropper','See a flash down deep? Tap your fly, then Dropper, and hang a nymph under it.',10);
  else coach((place?place.name+'. ':'')+S.BUGS[bugId()].name+' on the water.'+(sky.kind==='gray'?' Gray skies today, so they’re feeling bold.':''),5);
  glasses();
}
function nextRun(){if(!game||st==='fight'||st==='land')return;game.run++;game.t=Math.min(DAY-20,game.t+14);if(place)openPlace(season);else openRun(S.hash(game.seed+':'+game.run),season);st='ready';reach=0;ui();coach('New run. Give it a minute and see who’s rising.',5)}
// Drive to another river without ending the day. Costs time, and today's-water scoring stops where you left it.
function travel(id){if(!game||st==='fight'||st==='land')return;if(game.daily){keepDaily();game.daily=false}
  place=S.riverById(id);game.run=0;game.t=Math.min(DAY-20,game.t+28);openPlace(season);st='ready';reach=0;ui();coach(place.name+', '+clock()+'. '+S.BUGS[bugId()].name+' on the water.',5)}
function keepDaily(){var tot=total(),old=save.daily[game.key]||0;if(!game.daily||tot<=old)return false;save.daily[game.key]=tot;var ks=Object.keys(save.daily).sort();while(ks.length>60)delete save.daily[ks.shift()];store();return old>0}
function clock(){var s=S.SEASONS[season],h=S.lerp(s.from,s.to,Math.min(1,game.t/DAY)),hh=Math.floor(h),m=Math.floor((h-hh)*60);hh%=24;return((hh+11)%12+1)+':'+String(m).padStart(2,'0')+(hh<12?' am':' pm')}
function total(){return game.caught.reduce(function(a,c){return a+c.len},0)}
function inch(n){var w=Math.floor(n),q=Math.round((n-w)*4);return w+(q?['','¼','½','¾'][q]:'')}
function endDay(){
  var n=game.caught.length,tot=total(),big=game.caught.reduce(function(a,c){return!a||c.len>a.len?c:a},null),isBest=keepDaily();
  st='over';line=null;fight=null;leaving=null;shutNet();ui();coach('');
  $('eTitle').textContent=n?inch(tot)+' inches of trout':'Skunked';$('eList').hidden=!n;
  $('eSub').textContent=n?n+' fish on '+game.casts+(game.casts===1?' cast.':' casts.')+' Best was '+(big.lg?big.lg+', '+inch(big.len)+' inches':'a '+inch(big.len)+' inch '+P.low(big.sp))+'.'+(isBest?' That beats your last try on today’s water.':'')
    :game.casts?game.casts+(game.casts===1?' cast':' casts')+', no fish. Happens to everyone. Small trout in slower water are the easy ones.':'You never made a cast.';
  $('eList').innerHTML=game.caught.map(row).join('');$('eCopy').hidden=!n;$('eCopy').textContent='Challenge a friend';
  $('eNight').hidden=scn(season)!=='summer'||night();var d=game.duel;$('eDuel').hidden=!d;
  if(d){var df=tot-d.len;$('eDuel').textContent=df>0?'You win! You beat your friend by '+inch(df)+(df===1?' inch.':' inches.'):df===0?'Dead even with your friend, at '+inch(tot)+' inches.':'Your friend still leads by '+inch(-df)+(df===-1?' inch.':' inches.')}
  $('eGoals').textContent=goalLine();
  if(!$('dEnd').open)$('dEnd').showModal();
}
function shortDay(d){var p=d.split('-');return['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][p[1]-1]+' '+ +p[2]}
// which river's water to paint a logged fish in
function homeOf(c){var o=S.RIVERS.filter(function(o){return o.name===c.at})[0];return o?o.id:'any'}
function row(c){return'<div class="cat">'+P.trout(c.sp,c.seed,{at:homeOf(c),lazy:1,w:300,morph:c.m,len:c.len})+'<div>'+(c.lg?'<em>'+c.lg+'</em>':c.m?'<em>'+(c.m==='albino'?'Albino ':'Piebald ')+'</em>'+P.low(c.sp):P.SP[c.sp].name)+'<small>'+(c.lg?P.SP[c.sp].name+', ':'')+flyBy(c.fly).name+' #'+flyBy(c.fly).size+(c.at?', '+c.at:'')+(c.day?', '+shortDay(c.day):'')+'</small></div><b>'+inch(c.len)+' in</b></div>'}
function goHome(){snd.pause(true);st='home';game=null;takeRod(save.rod);place=null;$('hud').hidden=$('tension').hidden=true;$('home').hidden=false;document.body.classList.add('home');coach('');openRun(S.hash('drift'+today()),S.seasonOf(new Date()));homeNote()}
function homeNote(){var gb=goalBook(),gs=Q.seasonIn(gb.k);$('hGoalsT').textContent=gs.charAt(0).toUpperCase()+gs.slice(1)+' goals: '+Q.finished(gb)+' of '+Q.GOALS[gs].length;var b=save.daily[today()],s=S.seasonOf(new Date());$('todayNote').textContent=b?'Your best on today’s water: '+inch(b)+' inches.':'New '+s+' water every day. A day takes about six minutes.'}
function flyBy(id){return S.FLIES.concat(S.NYMPHS).filter(function(f){return f.id===id})[0]}

/* ---------- Casting and drifting ---------- */
function fixTarget(p){
  var du=p.u-ang.u,dv=p.v-ang.v,d=Math.hypot(du,dv);
  var far=RANGE*rod.reach;if(d>far){if(d>far+40&&rod.reach<1&&game)tipOnce('farT','Wade closer to reach it. That’s as far as this rod throws.',6);p={u:ang.u+du/d*far,v:ang.v+dv/d*far}}
  var near0=place&&place.creek?52:95;if(d<near0&&d>0){p={u:ang.u+du/d*near0,v:ang.v+dv/d*near0}}
  p.v=S.clamp(p.v,river.far(p.u)+9,river.near(p.u)-9);
  river.rocks.forEach(function(o){var x=p.u-o.u,y=p.v-o.v,q=Math.hypot(x,y)||1;if(q<o.r+6){p.u=o.u+x/q*(o.r+7);p.v=o.v+y/q*(o.r+7)}});
  return p}
function doCast(p){
  if(st!=='ready')return;p=fixTarget({u:p.u,v:p.v});var d=Math.hypot(p.u-ang.u,p.v-ang.v),e=(2+d*.012)*rod.miss;
  p.u+=(Math.random()-.5)*2*e;p.v+=(Math.random()-.5)*1.4*e;
  cast={to:p,from:{u:tip.u,v:tip.v},t:calm?0:-S.WIND,d:1.15};st='cast';game.casts++;save.tips.cast=1;store();snd.cast();coach('');ui()}
function upWord(){return tall?'up':save.left?'right':'left'}
function touchDown(){
  tip=S.rodTip(ang,cast.to);line=S.makeLine(tip,cast.to,reach*rod.mend,Math.random);line.rod=rod.mend;cast=null;reach=0;st='drift';driftT=0;passed={};dip=0;tickAt=-9;snag=null;
  var f=line.p[S.N];ring(f.u,f.v,9*Math.sqrt(rod.hush),.7);snd.plip(panOf(f.u,f.v));if(!calm)for(var j=5;j<S.N;j+=6)ring(line.p[j].u,line.p[j].v,3.5,.4);  // the line settling behind it
  fish.forEach(function(q){if(q.deep&&q.state==='lie'&&Math.hypot(q.u-f.u,q.v-f.v)<13*rod.hush)spook(q,'Landed on its head');if(q.state!=='feed')return;
    if(Math.hypot(q.u-f.u,q.v-f.v)<(20-6*bold)*rod.hush)spook(q,'Landed on its head');
    else if(q.len>13)for(var i=4;i<S.N*.68;i++)if(Math.hypot(q.u-line.p[i].u,q.v-line.p[i].v)<11*rod.hush){spook(q,'Line spooked it');break}});
  if(game.casts<3&&!save.tips.mended)tipOnce('mendT',(touchy?'Swipe ':'Drag ')+upWord()+' to mend. That keeps the fly from dragging.',8);ui()}
function spook(f,why){f.state='down';f.down=20+Math.random()*10;f.brew=0;bolt(f,f.m?f.m.x:f.x,f.m?f.m.y:f.y);float(f.x,f.y,why,'bad')}
function doMend(dir){if(st!=='drift'||!line)return;if(S.mend(line,dir))snd.swish()}
function lift(msg){if(st!=='drift')return;var f=line.p[S.N];
  fish.forEach(function(q){if(q.state==='look')spook(q,'Pulled it away')});
  line=null;st='ready';ui();if(msg)coach(msg,3);else if(game.casts===2&&!save.tips.reachT)tipOnce('reachT','Try a reach next cast. '+(touchy?'Swipe ':'Drag ')+upWord()+' while the line’s still in the air.',8);
  else if(game.casts===3&&!save.tips.drag)hint=5.5;
  else if(touchy&&game.casts===5)tipOnce('cancelT','Want to cancel a cast? Slide back onto the angler and let go.',7)}
/* ---------- Feel ----------
   Android vibrates. iPhones have no vibration for web pages; the one thing they allow is the little tick a switch makes. Up to iOS 26.4
   a page could flip a switch itself, so buzz() tries that. From 26.5 only a real tap counts, so while a trout has the fly the whole
   screen is the label of a hidden switch (#tick) and setting the hook ticks. Everyone also gets a small jolt of the picture. */
var iph=/iPhone|iPod/.test(navigator.userAgent),jolt=0;
function buzz(p){if(!save.buzz)return;if(navigator.vibrate){try{navigator.vibrate(p)}catch(e){}}else if(iph&&p)$('hap').click()}
function shake(){if(calm){jolt=0;return}if(jolt<.15){if(jolt){jolt=0;cv.style.transform=''}return}cv.style.transform='translate('+((Math.random()-.5)*2*jolt).toFixed(1)+'px,'+((Math.random()-.5)*2*jolt).toFixed(1)+'px) scale(1.012)';jolt*=.86}
function strike(){
  if(st!=='drift')return;var f=fish.filter(function(q){return q.state==='take'})[0];
  if(!f){if(snag){float(line.p[S.N].u,line.p[S.N].v,'Snagged bottom','bad');lift('Try a shorter dropper here. You popped it free.')}
    else if(T-tickAt<.7){float(line.p[S.N].u,line.p[S.N].v,'Just the bottom');lift()}else lift();return}
  if(f.deep){save.tips.nymphs=(save.tips.nymphs||0)+1;store()}
  f.state='hooked';fight=B.start(f);fight.fly=f.deep?nymph:fly;makeSkin(fight);if(!calm&&!lite)for(var i=6;i<S.N;i+=3)throwDrops(line.p[i].u,line.p[i].v,1,4,13);lost='';line=null;st='fight';mainDown=false;ring(f.x,f.y,36);if(LACE)froth(f.x,f.y,lite?1:3,bodyLen(f)*.5);throwDrops(f.x,f.y,lite?6:18,bodyLen(f)*.32,bodyLen(f)*1.5);snd.splash(panOf(f.x,f.y),f.len*1.3);
  mark(f.x,f.y,weight(f)*.8);fight.jolt=calm?0:1;if(f.m&&!calm){f.m.fl=1}if(!calm&&bigFish(f))slow=.4;jolt=Math.max(jolt,2+2*weight(f));
  save.fights=Math.min(99,(save.fights||0)+1);msg=later=null;coachT=0;floats=[];bar();fightSay={txt:learning()?'Fish on! Hold to pull':'Fish on!',t:learning()?1.8:1};say(fightSay.txt);save.tips.fight=1;store();ui()}
var WHY={drag:'Refused: your fly dragged',fly:'Refused: wrong fly',again:'It’s seen that fly before',mood:'It looked, then sank back down'};
/* ---------- Legends ----------
   save.legends[river]: seen (day first met), burn (the fly it won't touch), tries, len and day once landed */
function myth(){var id=place.id;return save.legends[id]||(save.legends[id]={tries:0})}
function meet(f){var m=myth();if(!m.seen){m.seen=today();store();return true}return false}
function stepLegend(f){if(!game||f.state==='gone'||game.t<7)return;var up=S.legendUp(f.legend,season,hour(),air,level);
  if(up&&f.state==='lie'){f.state='feed';f.wait=1.2;var first=meet(f);if(!f.told&&st!=='fight'&&st!=='land'&&save.tips.cast){f.told=1;coach(first?'That’s '+f.legend.name+', the biggest trout in this river. It’s feeding.':f.legend.name+' is up and feeding.',7)}}
  else if(!up&&f.state==='feed')f.state='lie'}
function burn(f,how){var m=myth();m.burn=f.burned=fly;m.tries++;store();f.wary=(f.wary||0)+1;if(f.wary>2||how==='lost'){game.done[place.id]=1;f.state='gone'}}
/* ---------- The dropper ----------
   A nymph on a length of tippet under the dry. It takes a while to sink, and a dragging line lifts it back up. Trout near the bottom
   only eat it within about a foot of where they lie, and the dry is all you have to go on: it ticks on the bottom, sticks on a snag, or dives. */
function calmState(f){return f.deep?'lie':'feed'}
function rig(){return!!nymph&&!night()&&fly!=='mouse'}
function dropWord(){return['1½ ft','2½ ft','3½ ft'][drop]}
function sunk(){return S.DROPS[drop]*(1-Math.exp(-driftT/.85))*(1-S.clamp((line.drag-9)/40,0,.6))}
function nymphAt(){var f=line.p[S.N];return{u:f.u-3-sunk()*3,v:f.v}}
function dipTo(x,dt){dip+=(x-dip)*Math.min(1,dt*(x>dip?16:6))}
function stepDeep(q,dt,f){var n=nymphAt();
  if(q.state==='look'){q.lt+=dt;q.maxDrag=Math.max(q.maxDrag,line.drag);q.x+=(n.u+bodyLen(q)*.42-q.x)*Math.min(1,dt*5);q.y+=(n.v-q.y)*Math.min(1,dt*5);
    if(q.lt<.5)return;var why=S.judgeNymph(q,bugId(),nymph,q.maxDrag,bold);
    if(why){q.state='lie';refuse(q,why==='fly'?'Refused: wrong nymph':WHY[why],why);return}
    q.state='take';q.tt=0;q.hu=f.u;q.hv=f.v;ring(f.u,f.v,15,.9);say('The dry went under! Set the hook');buzz([45,35,70]);jolt=3;if(iph)$('tick').hidden=false;snd.plip(panOf(f.u,f.v));ui();return}
  // it has it: the dry stops, then dives and gets towed off
  q.tt+=dt;dipTo(1,dt);f.u+=(q.hu-Math.min(1,q.tt)*9-f.u)*.3;f.v+=(q.hv+(q.id%2?5:-5)*Math.min(1,q.tt*1.5)-f.v)*.3;q.x+=(f.u+bodyLen(q)*.3-q.x)*Math.min(1,dt*4);
  if(q.tt>1.1){q.state='lie';refuse(q,'Too slow, it spit the nymph')}}
function stepNymph(dt,f){
  if(snag){snag.t+=dt;dipTo(.75,dt);f.u=snag.u;f.v=snag.v;
    if(snag.t>2.6){float(f.u,f.v,'Broke off the nymph','bad');snd.snap();game.t+=6;snag=null;lift('Use a shorter dropper in shallow water.')}return}
  dipTo(T-tickAt<.22?.4:0,dt);var n=nymphAt(),w=S.feet(river,place,n.u,n.v),d=sunk(),over=d-w;
  if(over>-.08){if(T-tickAt>.55&&Math.random()<dt*2.2){tickAt=T;ring(f.u,f.v,7,.45);tipOnce('tickT','That twitch was the bottom. When a trout takes, the dry goes all the way under.',8)}
    if(over>.12&&Math.random()<dt*Math.min(1.2,over*.8)){snag={u:f.u,v:f.v,t:0};ring(f.u,f.v,10,.6);return}}
  for(var i=0;i<fish.length;i++){var q=fish[i];if(!q.deep||q.state!=='lie'||passed[q.id])continue;var du=q.u-n.u,dv=Math.abs(q.v-n.v);
    if(du<30&&du>-4&&dv<24){var gap=S.feet(river,place,q.u,q.v)-d;
      if(gap<-.7){if(du<4){passed[q.id]=1;float(q.x,q.y,'Nymph was dragging the rocks');tipOnce('lowT','Set a shorter dropper in the fly box.',8);return}continue}
      if(gap<=1.05){if(q.wait>0)continue;passed[q.id]=1;q.state='look';q.lt=0;q.maxDrag=line.drag;return}
      if(du<4){passed[q.id]=1;float(q.x,q.y,'Nymph rode over its head');tipOnce('highT',S.DROPS[drop]-d>.6?'Cast farther upstream so it has time to sink. Drag pulls it back up, so mend.':'Set a longer dropper in the fly box.',8);return}}}}
function stepDrift(dt){
  driftT+=dt;var f=line.p[S.N];tip=S.rodTip(ang,f);var mending=line.mt>0;S.stepLine(line,river,tip,dt);f=line.p[S.N];if(mending&&line.mt<=0&&!calm){for(var j=8;j<30;j+=7)ring(line.p[j].u,line.p[j].v,5,.4);throwDrops(line.p[16].u,line.p[16].v,lite?2:5,7,9)}
  var busy=null;
  fish.forEach(function(q){
    if(q.deep){if(q.state==='take'||q.state==='look'){busy=q;stepDeep(q,dt,f)}return}
    if(q.state==='take'){busy=q;q.tt+=dt;f.u+=(q.x-f.u)*.2;f.v+=(q.y-f.v)*.2;if(q.tt>1.05){q.state='feed';q.wait=4;refuse(q,'Too slow, it spit the fly')}}
    if(q.state==='look'){busy=q;q.lt+=dt;q.maxDrag=Math.max(q.maxDrag,line.drag);
      q.x+=(Math.max(q.u-22,f.u+9+bodyLen(q)*.4)-q.x)*Math.min(1,dt*5);q.y+=(f.v-q.y)*Math.min(1,dt*4.5);
      var wide=fly==='mouse'?64:34;if(f.u>q.u-7||q.lt>2.6||Math.abs(f.v-q.v)>wide){
        var why=q.lt>2.6&&f.u<q.u-30&&fly!=='mouse'||Math.abs(f.v-q.v)>wide?'drag':S.judge(q,bugId(),fly,q.maxDrag+(rig()?2.5:0),bold);if(!why&&q.legend&&Math.random()>.32)why='mood'; // even a perfect drift gets a long look and a no, most of the time
        if(!why){q.state='take';q.tt=0;rise(f.u,f.v,q,1.3,fly==='mouse'?'splash':'');q.x=f.u+bodyLen(q)*.42;q.y=f.v;say('Take! Set the hook');buzz([45,35,70]);jolt=4.5;if(iph)$('tick').hidden=false;snd.take(panOf(f.u,f.v),q.len);ui()}
        else{q.state='feed';q.wait=3;refuse(q,WHY[why],why)}}}
  });
  if(!busy)for(var i=0;i<fish.length;i++){var q=fish[i];
    if(q.deep){if(!rig()&&q.state==='lie'&&!passed[q.id]&&Math.abs(q.u-f.u)<14&&Math.abs(q.v-f.v)<20){passed[q.id]=1;float(q.x,q.y,'Feeding down deep');if(!night())tipOnce('deepT','Tap your fly, then Dropper, and hang a nymph under the dry.',8)}continue}
    if(q.state==='lie'&&!passed[q.id]&&Math.abs(q.u-f.u)<14&&Math.abs(q.v-f.v)<20){passed[q.id]=1;meet(q);float(q.x,q.y,'Not feeding right now')}if(q.state!=='feed'||passed[q.id])continue;var du=q.u-f.u,dv=Math.abs(q.v-f.v);
    if(q.state==='feed'&&du<56&&du>8&&dv<(fly==='mouse'?34:18)&&driftT>.25){q.state='look';q.lt=0;q.maxDrag=line.drag;passed[q.id]=1;break}
    if(du<=0&&du>-10){passed[q.id]=1;if(dv<48&&dv>=18){float(q.x,q.y,'Out of its lane');if(!save.tips.lane)tipOnce('lane','Line the drift up with the rings. Trout won’t move far for a dry fly.',7)}}}
  if(st==='drift'&&rig()&&!fish.some(function(q){return q.state==='look'||q.state==='take'}))stepNymph(dt,f);
  if(st==='drift'&&!busy&&!snag&&(driftT>17||f.u>Math.min(ang.u+330,1130)||(driftT>4&&line.drag>24&&f.u>ang.u+120&&fly!=='mouse')))lift();
}
function refuse(q,txt,why){q.refusals++;float(q.x,q.y,txt,'bad');ring(q.x,q.y,16,.5);q.see=0;if(q.m&&!calm){q.m.fl=.85;q.m.side=q.y>line.p[S.N].v?1:-1;q.m.ph+=1.2}ui();
  if(q.legend){if(why==='again')return;
    if(why==='fly')burn(q);else{q.wary=(q.wary||0)+1;if(q.wary>2){game.done[place.id]=1;q.state='gone'}}
    q.wait=9;coach(q.wary>2?q.legend.name+' has gone down for the day.':why==='fly'?q.legend.name+' won’t look at that '+flyBy(fly).name+' again. Try the next best match.':why==='drag'?q.legend.name+' won’t stand for any drag. Try it from another spot, or mend sooner.':'So close. '+q.legend.name+' looked it right in the eye. Rest it, then try again.',6);return}
  if(why==='drag')tipOnce('dragT',(touchy?'Swipe ':'Drag ')+upWord()+' mid-cast to give it slack.',8);
  if(why==='fly'&&q.deep)tipOnce('nymphT','Check the Dropper side of your fly box to see what’s down there.',8);
  else if(why==='fly')tipOnce('fly','Tap your fly to see what they’re eating.',8);
  if(q.refusals%3===0){q.state='down';q.down=30;coach('It quit feeding for now.',4)}}
/* What the fish does is in fight.js. This is how it looks, sounds and feels.
   For the first few trout the label says what to do about it. After that it only says what the fish is up to, and the answer is yours. */
var LEARN=4,MOVES={dig:1,charge:1,circle:1,thrash:1};
function todo(z){var on=z.mt>0?z.kind:'';if(z.cover)return swipeWord()+'!';if(z.run>0||z.warn>0&&z.kind==='run')return'Running. Let go!';if(z.T>.82&&mainDown)return'Too tight. Let go!';if(z.slack>.8)return'Slack line. Pull!';
  return on==='dig'?'Digging. '+swipeWord(-1)+', then '+dirWord(1):on==='charge'?'Coming at you. Keep pulling':on==='circle'?'Circling. '+swipeWord(z.a<0?1:-1):on==='thrash'?'Thrashing. Go easy':'Hold to pull'}
function learning(){return save.fights<=LEARN}
var fightFx={
  warn:function(z){if(z.kind==='jump')ring(z.u,z.v,16,.7);else if(z.kind==='run'||z.kind==='cover')buzz([14,50,14])},
  move:function(z){var m=z.kind;z.bz=.16;if(m!=='jump'&&!calm)z.jolt=1;if(m==='run'||m==='cover')fx.kick(z.u,z.v,10+16*weight(z.f),bed());if(MOVES[m]&&fight===z&&!learning()&&!save.tips['m_'+m]){save.tips['m_'+m]=1;store();z.show=m}if(m==='jump')return;buzz(m==='run'||m==='cover'?110:45);jolt=m==='run'||m==='cover'?3:1.5;ring(z.u,z.v,m==='run'||m==='cover'?30:20)},
  leap:function(z){leap(z)},
  line:function(z,dt,rate){snd.reel(dt,rate);jolt=Math.max(jolt,1.1);z.bz-=dt;if(z.bz<=0){buzz(z.T>.8?75:Math.round(30+28*z.stam));z.bz=z.T>.8?.1:.15}},
  reel:function(z,dt,rate){snd.reel(dt,rate)},
  thump:function(z,th){if(th>.5&&!z.th){z.th=1;buzz(28);if(mainDown){jolt=Math.max(jolt,1.2+z.size);ring(z.u,z.v,10+z.f.len*.4,.5)}}else if(th<.2)z.th=0},
  thrash:function(z,dt){z.bz-=dt;if(z.bz>0)return;z.bz=.13+Math.random()*.1;var L=bodyLen(z.f);if(LACE&&!lite)froth(z.u,z.v,1,L*.34);throwDrops(z.u,z.v,lite?3:8,L*.3,L*.9);ring(z.u,z.v,12+z.f.len*.6,.7);if(Math.random()<.5){snd.splash(panOf(z.u,z.v),z.f.len*.9);buzz(22)}}};
function stepFight(dt){
  var z=fight,f=z.f;tip=S.rodTip(ang,{u:z.u,v:z.v});if(z.air){z.t+=dt;stepJump(dt);return}
  var end=B.step(z,{rod:rod,river:river,ang:ang,hold:mainDown,net:NET,taught:save.tips.cover,findCover:function(z){return f.legend||f.len>=(place?place.big[0]*.74:13)?coverFor(z):null},fx:fightFx},dt);
  var running=z.run>0;if(z.air)return;
  if(Math.random()<dt*(running?7:2)){ring(z.u,z.v,14+f.len*.5,.7);if(Math.random()<.45)snd.splash(panOf(z.u,z.v),f.len*(running?1:.55))}
  if(end==='snap')return lose('Snapped the tippet',z.kind==='run'?'Too much pull on a running fish. Give it line.':z.kind==='thrash'?'It broke you off thrashing. Ease up when it rolls.':z.kind==='dig'?'One head shake too many on a tight line.':'Too much pull. Watch the line tension.');
  if(end==='slack')return lose('It threw the hook',z.kind==='charge'?'It ran at you and the line went slack. Keep pulling when it does that.':'Too much slack. Keep some pressure on between runs.');
  if(end==='cover')return lose(z.cover.log?'It got under the log':'It wrapped you around the boulder','When it heads for cover, '+(touchy?'swipe':'drag')+' the other way to turn it.');
  if(end==='land')return land();
  var tf=$('tfill');tf.style.width=Math.min(100,z.T*100)+'%';tf.className=z.T>.8?'hot':z.T>.62?'warm':'';
  var teach=learning()||z.cover&&!save.tips.cover||z.show&&z.show===z.kind&&z.mt>0,lb=teach?todo(z):B.word(z);if(fightSay&&(fightSay.t-=dt)<=0)fightSay=null;if(fightSay&&!z.cover)lb=fightSay.txt;
  var hot=z.cover||teach&&/!$/.test(lb)&&!fightSay;
  if($('tlabel').textContent!==lb){$('tlabel').textContent=lb;if(teach)say(lb)}$('tension').classList.toggle('run',!!hot)}
function makeSkin(z){if(!LACE)setTimeout(lace,420);var f=z.f;setTimeout(function(){z.skin=P.skin(f.sp,f.seed,f.morph,f.len)},220);z.art=window.Landing.portrait(f,Math.min(1300,Math.min(W,H*1.95)*.84*Math.min(DPR,2)))}
function grow(){return 1+(VS-1)*.5}
function bodyLen(f){return S.drawn(f.len)*grow()}
// Whitewater: froth that spreads and drifts off with the current, and drops thrown up and out
function froth(u,v,n,k,l){for(var i=0;i<n;i++){var a=Math.random()*6.283,q=i?Math.random()*k*.55:0;foamy.push({u:u+Math.cos(a)*q,v:v+Math.sin(a)*q,a:a,r:k*(i?.35+Math.random()*.35:.8),t:0,l:(l||1.1)+Math.random()*1.3,n:Math.random()*4|0})}}
function throwDrops(u,v,n,k,h){if(calm)return;for(var i=0;i<n;i++){var a=Math.random()*6.283,q=(.25+Math.random())*k;spray.push({u:u,v:v,e:1,x:Math.cos(a)*q*2.2,y:Math.sin(a)*q*2.2,z:h*(.25+Math.random()*.85),r:.22+Math.random()*Math.random()*1})}}
function leap(z){floats=[];var L=bodyLen(z.f)*1.3;z.air=.001;z.airD=.78+z.f.len*.012;z.hd=(Math.random()<.5?0:3.1416)+(Math.random()-.5)*1.1;z.roll=Math.random()<.5?-1:1;z.L=L;z.go=L*1.55;
  var eu=z.u+Math.cos(z.hd)*z.go,ev=z.v+Math.sin(z.hd)*z.go;if(eu<320||eu>1070||!river.wet(eu,ev,10)){z.hd=3.1416-z.hd;eu=z.u+Math.cos(z.hd)*z.go;ev=z.v+Math.sin(z.hd)*z.go}if(!river.wet(eu,ev,8))z.go=L*.5;z.su=z.u;z.sv=z.v;
  ring(z.u,z.v,24+z.f.len);var li=lightNow();fx.bloom(z.u,z.v,weight(z.f)*.6,li.c,li.s);froth(z.u,z.v,4,L*.5);throwDrops(z.u,z.v,46,L*.42,L*2.7);snd.splash(panOf(z.u,z.v),z.f.len*1.5);buzz(70);jolt=2.5}
function stepJump(dt){var z=fight,f=z.f,lab=$('tlabel');z.air+=dt;var p=Math.min(1,z.air/z.airD);z.T+=(.3-z.T)*Math.min(1,dt*5);z.u=z.su+Math.cos(z.hd)*z.go*p;z.v=z.sv+Math.sin(z.hd)*z.go*p;z.h=z.hd;
  $('tfill').style.width=z.T*100+'%';if(lab.textContent!=='Jump!'){lab.textContent='Jump!';$('tension').classList.remove('run')}
  if(Math.random()<dt*90&&p<.85&&!calm)spray.push({u:z.u+(Math.random()-.5)*z.L*.6,v:z.v+(Math.random()-.5)*z.L*.3,e:leapE(z,p)+2,x:(Math.random()-.5)*16,y:(Math.random()-.5)*16,z:-5,r:.25+Math.random()*.45});
  if(p>=1){B.landed(z);var hu=z.u+Math.cos(z.hd)*z.L*.2,hv=z.v+Math.sin(z.hd)*z.L*.2;ring(hu,hv,36+f.len*1.5);ring(hu,hv,18,.7);froth(hu,hv,7,z.L*.72);throwDrops(hu,hv,90,z.L*.6,z.L*2.3);snd.take(panOf(z.u,z.v),f.len);buzz(90);jolt=4;mark(hu,hv,weight(f)*1.15);z.jolt=calm?0:1;if(f.m)f.m.fl=1}}
// height of the middle of the fish above the water, in river units
function leapE(z,p){return z.L*(4*1.02*p*(1-p)-.26)}
/* Cover: a good trout bolts for a boulder or a log. Swipe the other way before it gets there. */
function coverFor(z){var L=river.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}}).concat(scenery.tips||[]),best=null,bd=1e9;L.forEach(function(o){var d=Math.hypot(o.u-z.u,o.v-z.v);if(d<85||d>330||Math.abs(o.u-z.u)<45||o.u<340||o.u>1050)return;d+=Math.random()*60;if(d<bd){bd=d;best=o}});return best}
function awayDir(){return fight.u<fight.cover.u?-1:1}
function dirWord(d){return tall?d<0?'up':'down':d<0===!save.left?'left':'right'}
function swipeWord(d){return(touchy?'Swipe ':'Drag ')+dirWord(d||awayDir())}
function steer(d){var z=fight;if(!z||z.air)return;var r=B.steer(z,d);if(!r)return;snd.swish();ring(z.u,z.v,r==='dig'?18:28);buzz(r==='dig'?25:40);if(r==='dig')return;if(r==='cover'||learning())float(z.u,z.v,'Turned it!');if(r==='cover'){save.tips.cover=1;store()}}
var lost='';
function lose(a,b){var z=fight,f=z.f,k=weight(f);lost=/hook/.test(a)?'slack':'snap';fx.dim(lost==='slack'?.14:.3,ang.u,ang.v);fx.kick(z.u,z.v,14+22*k,bed());if(lost==='snap')fx.soak(z.u,z.v,k*.5,river);bolt(f,z.u,z.v,'lost');f.state=f.guest||f.legend?'gone':'down';if(f.legend){burn(f,'lost');b=f.legend.name+' got away, and it’ll know that '+flyBy(fly).name+' next time.'}f.down=45;f.x=f.u;f.y=f.v;ring(z.u,z.v,30);snd.snap();buzz(160);jolt=4;fight=null;st='ready';letGo();ui();float(z.u,z.v,a,'bad');coach(b,6)}
/* ---------- The landing ----------
   First he reaches out and the trout slides into the net (here, on the river), then the close-up in landing.js until it swims off. */
var shore=window.Landing.make({warm:true,calm:calm,lite:function(){return lite}}),landing=null,leaving=null,SLIDE=1.4,SCOOP=.98;
function land(){
  var z=fight,f=z.f,used=z.fly||fly,tie=flyBy(used),nm=P.SP[f.sp].low||f.sp,c={sp:f.sp,len:f.len,fly:used,seed:f.seed,day:today(),at:place?place.name:'',m:f.morph||'',rod:rod.id},pb=save.best[f.sp]||0,lg=f.legend,first=false;
  if(lg){c.lg=lg.name;var my=myth();first=!my.day;my.seen=my.seen||today();if(!my.len||f.len>=my.len)my.len=f.len;my.day=my.day||today();my.fly=used;my.burn=used;game.done[place.id]=1;store()}
  f.state='caught';st='land';letGo();floats=[];
  goalCatch(c,f);
  game.caught.push({sp:c.sp,len:c.len,fly:c.fly,seed:c.seed,at:c.at,m:c.m,lg:c.lg});save.log.unshift(c);if(save.log.length>200)save.log.length=200;if(c.len>pb)save.best[f.sp]=c.len;var rs=save.rods[rod.id]||(save.rods[rod.id]={n:0,best:0});rs.n++;rs.best=Math.max(rs.best,c.len);store();
  var title=inch(f.len)+' inch '+(f.morph?f.morph+' ':'')+nm,about=P.SP[f.sp].about,rare=!f.morph?(about&&(!pb||f.sp==='tiger')?about:''):f.morph==='albino'?'Albino. A true rarity: no dark pigment at all.':'Piebald. Rare: born missing color in patches.';
  if(lg){title=lg.name+', '+inch(f.len)+' inches';rare=first?'You landed the legend of '+place.name+'.':'The legend of '+place.name+', again.'}
  $('fTitle').textContent=title;$('fRare').textContent=rare;$('fRare').hidden=!rare;
  $('fSub').textContent='Took a #'+tie.size+' '+tie.name+(f.deep?' under the dry':'')+'. '+(c.len>pb?(pb?'Your biggest '+nm+' yet, up from '+inch(pb)+'.':'Your first '+nm+'.'):'Your best '+nm+' is '+inch(pb)+'.');
  // the net goes out toward the fish, an arm's length and a handle away
  var a=Math.atan2(z.v-ang.v,z.u-ang.u),d=36*(.88+(VS-1)*.5)+bodyLen(f)*.3;z.run=z.mt=z.warn=0;z.kind='';z.way=null;z.cover=null;
  landing={z:z,t:0,su:z.u,sv:z.v,u:ang.u+Math.cos(a)*d,v:ang.v+Math.sin(a)*d,r:Math.max(13,bodyLen(f)*.6)};coach('');ui();buzz(40);say(title)}
function stepNet(dt){var L=landing,z=L.z,p=Math.min(1,L.t/SCOOP),e=S.smooth(.08,.96,p),f=z.f;L.t+=dt;tip=S.rodTip(ang,{u:z.u,v:z.v});
  // he draws the net back, reaches, and lifts; then a beat with the trout in the bag and the water running out
  if(L.t>=SCOOP&&!L.up1){L.up1=1;snd.land();buzz([30,40,60]);jolt=2.5;mark(L.u,L.v,weight(f)*.9);froth(L.u,L.v,3,bodyLen(f)*.6);throwDrops(L.u,L.v,lite?6:24,bodyLen(f)*.35,bodyLen(f)*1.1)}
  if(L.up1&&!calm){var w=(L.t-SCOOP)/(SLIDE-SCOOP);L.lift=S.smooth(0,.4,w)*(1+.22*Math.sin(w*9)*(1-w));if(Math.random()<dt*50)throwDrops(L.u+(Math.random()-.5)*L.r,L.v,1,6,2)}
  z.u=S.lerp(L.su,L.u,e);z.v=S.lerp(L.sv,L.v,e);if(L.lift){if(tall)z.u-=L.lift*7;else z.v-=L.lift*7}z.T+=(.34*(1-p)-z.T)*Math.min(1,dt*6);if(f.m){f.m.fl=Math.max(f.m.fl,.55);f.m.side=1}
  if(p<1&&Math.random()<dt*9){ring(z.u,z.v,12+f.len*.5,.6);if(Math.random()<.4)snd.splash(panOf(z.u,z.v),f.len*.5)}
  if(L.t<SLIDE)return;
  var la=window.Scene.land(place),wt=place&&place.water||look.mid,sea=scn(season);
  shore.start({f:f,art:z.art,need:calm?1:S.clamp(1.5+z.t*.06,1.8,3.6),shirt:window.Angler.WEAR[sea][0],water:wt,bed:la.bed,rock:la.rock,bar:la.bar,moss:la.moss||0,green:la.g[sea],night:night(),cloud:air.cloud,sun:sun(),seed:river.seed});
  L.up=1;fight=null;mainDown=false;spray=[];foamy=[];cam.z=1;cam.x=cam.y=0;$('hold').textContent='In the net!';$('hold').style.setProperty('--k',0);$('catch').hidden=false;document.body.classList.add('landing')}
function HOLD(){return'Hold until it kicks'}
function stepLanding(dt){var down=touching()||mainDown,ev=shore.step(dt,mainDown,down),L=shore.on,h=$('hold');
  h.style.setProperty('--k',L.life.toFixed(3));
  if(!L.armed&&L.t>1.5&&down)h.textContent='Lift your '+(touchy?'thumb':'finger')+' first';
  if(ev==='ready'){h.textContent=HOLD();say(h.textContent)}else if(ev==='held'){snd.swish();buzz(25)}else if(ev==='early'){h.textContent='Keep holding. It’s still tired';say(h.textContent)}
  else if(ev==='kick'){h.textContent='There it goes';say('It swam off');snd.take(0,L.f.len);buzz([60,30,40])}
  else if(ev==='done')released()}
function released(){var f=landing.z.f,L=landing;shutNet();st='ready';leaving={f:f,u:L.u,v:L.v,t:0};ring(L.u,L.v,20);snd.splash(panOf(L.u,L.v),f.len);ui();
  if(!fish.some(function(f){return f.state!=='caught'}))coach('You’ve caught everything here. The next run is in the Menu.',8);cv.focus({preventScroll:true})}
function shutNet(){landing=null;shore.end();mainDown=false;$('catch').hidden=true;document.body.classList.remove('landing')}
// The one you let go, heading back up the river
function drawLeaving(dt){var q=leaving;if(!q)return;q.t+=dt;if(q.t>1.7){leaving=null;return}var s=(60+70*q.t)*dt,f=q.f;river.flow(q.u,q.v,F);if(river.wet(q.u-14,q.v-s*.45,6)){q.u-=s;q.v-=s*.45}else q.v-=s;
  f.m.ph+=dt*24;f.m.fl=0;drawTrout(q.u,q.v,.42,.8*Math.min(1,(1.7-q.t)*1.3),f,1.4)}

/* ---------- Controls ---------- */
var uiKey='';
function ui(){
  var key=st+fly+(rig()?nymph+drop:'');
  if(game){var n=game.caught.length;$('tally').textContent=game.duel?inch(total())+' of '+inch(game.duel.len)+' in':n?n+' fish, '+inch(total())+' in':'No fish yet'}
  if(key===uiKey)return;uiKey=key;
  // The only controls on the river are the fly and the menu, and the fly steps aside the moment you cast
  if(st!=='drift')tickOff();
  if(st!==stWas){readyAt=T;fromFight=stWas==='fight'||stWas==='land';stWas=st}
  $('tension').hidden=st!=='fight';document.body.classList.toggle('fighting',st==='fight');
  var b=$('bFly'),f=flyBy(fly);b.classList.toggle('away',st!=='ready');b.innerHTML=A.fly(fly)+(rig()?'<span class="dp">'+A.fly(nymph)+dropWord()+'</span>':'');b.title=f.name+', size '+f.size;b.setAttribute('aria-label','Fly box. '+f.name+', size '+f.size+' is tied on'+(rig()?', with a '+flyBy(nymph).name+' '+dropWord()+' under it':''));
}
var stWas='',readyAt=0,fromFight=false;
// A press meant for a fish that just got away shouldn't start a cast or open the box
function settled(){return T-readyAt>(fromFight?.7:.35)||T<readyAt}
function setReach(d){reach=reach===d?0:d;float(ang.u,ang.v-70,reach<0?'Reach upstream':reach>0?'Reach downstream':'No reach','self')}
function flip(d){return save.left&&!tall?-d:d}
function side(d){if(st==='fight')steer(d);else if(st==='drift'||st==='cast')swipe(d);else if(st==='ready')setReach(d)}
$('bFly').onclick=function(){if(st==='ready'&&settled())openBox()};
['pointerup','pointercancel','blur'].forEach(function(n){window.addEventListener(n,function(e){if(n==='blur')touches={};else delete touches[e.pointerId];mainDown=pulling()})});
document.addEventListener('contextmenu',function(e){if(e.target===cv)e.preventDefault()});

/* Thumbs. A phone held in two hands usually has a thumb resting on the glass, so every touch is kept in touches and the newest one that means
   something is ptr. A thumb that's only resting never casts, pulls the fly off the water, or blocks the other one. */
var ptr=null,touches={};
function touching(){for(var k in touches)return true;return false}
function pulling(){for(var k in touches)if(touches[k].mode==='pull')return true;return false}
function letGo(){mainDown=false;for(var k in touches)touches[k].mode='done'}
function resting(p,t){return p.touch&&p.still&&t-p.t>900&&(tall?Math.min(p.sy,H-p.sy):Math.min(p.sx,W-p.sx))<90}
// The fly lands above the thumb, clear of it. Down at the bottom edge the gap closes up, or the water under your own bank would be out of reach.
function pt(e){var q=loc(e);return toW(q.x,q.y-(e.pointerType==='touch'?72-42*S.clamp((q.y-H+90)/82,0,1):0))}
// Back on the angler means never mind
function onMan(q){var p=toS(ang.u,ang.v);return Math.hypot(q.x-p.x,q.y-p.y)<34}
function ptrDown(e){
  if(e.button>0)return;if(e.isPrimary)touches={},ptr=null;
  var q0=loc(e),old=ptr,now=touches[e.pointerId]={id:e.pointerId,x:q0.x,y:q0.y,sx:q0.x,sy:q0.y,qx:q0.x,qy:q0.y,t:e.timeStamp,mt:e.timeStamp,touch:e.pointerType==='touch',still:true,mode:'done'};
  if(e.currentTarget===cv)try{cv.setPointerCapture(e.pointerId)}catch(x){}
  if(old&&st==='ready'&&(old.mode==='aim'||old.mode==='walk')&&!resting(old,e.timeStamp))return; // busy: a second thumb brushing the glass changes nothing
  if(old&&old.mode!=='pull')old.mode='done';
  ptr=now;aim=null;
  var w=toW(q0.x,q0.y);keyAim=null;
  if(st==='ready'){if(!settled())return;var by=Math.hypot(w.u-ang.u,w.v-ang.v)<(now.touch?72:44);if(by||w.v>river.near(w.u)+4){ptr.mode='walk';ptr.slop=!now.touch?4:by?10:24}else{ptr.mode='aim';aim=fixTarget(pt(e))}}
  else if(st==='drift'){if(fish.some(function(q){return q.state==='take'})){strike();if(st==='fight'){mainDown=true;ptr.mode='pull'}}else ptr.mode='line'} // set the hook and keep holding, and you're already pulling
  else if(st==='cast')ptr.mode='air';
  else if(st==='fight'||st==='land'){mainDown=true;ptr.mode='pull'}
}
function ptrMove(e){
  var p=touches[e.pointerId];if(!p)return;var q=loc(e),d;if(Math.hypot(q.x-p.sx,q.y-p.sy)>12)p.still=false;
  if(p===ptr&&p.mode==='aim'){p.off=p.touch&&onMan(q);aim=p.off?null:fixTarget(pt(e))}
  else if(p===ptr&&p.mode==='walk'){if(!p.go&&Math.abs(tall?q.y-p.y:q.x-p.x)>p.slop){p.go=true;p.du=toW(q.x,q.y).u-ang.u}if(p.go){walk(toW(q.x,q.y).u-p.du);dragged()}}
  else if(p.mode==='line'||p.mode==='air'||p.mode==='pull'){
    // Only a swipe counts. The starting point trails after a thumb that's creeping or rolling, so that never adds up to one.
    var k=1-Math.exp(-(e.timeStamp-p.mt)/300);p.x+=(p.qx-p.x)*k;p.y+=(p.qy-p.y)*k;p.mt=e.timeStamp;p.qx=q.x;p.qy=q.y;
    d=tall?q.y-p.y:q.x-p.x;if(Math.abs(d)<(tall?Math.abs(q.x-p.x):Math.abs(q.y-p.y))*.7)return;
    if(p.mode==='pull'){if(Math.abs(d)>30){steer(d<0?-1:1);p.x=q.x;p.y=q.y}}
    else if(Math.abs(d)>26){swipe(d<0?-1:1);p.mode='done'}}
}
function swipe(dir){
  if(st==='cast'){reach=dir;snd.swish();float((cast.from.u+cast.to.u)/2,(cast.from.v+cast.to.v)/2,dir<0?'Reach upstream':'Reach downstream','self');save.tips.reachT=1;store()}
  else if(st==='drift'){doMend(dir);if(!save.tips.mended){save.tips.mended=1;store();if(/mend/i.test(barKey))coach('')}}}
function ptrEnd(e){var p=touches[e.pointerId];if(!p)return;delete touches[e.pointerId];if(p!==ptr)return;var m=p.mode,up=e.type==='pointerup';ptr=null;
  if(m==='aim'){var a=aim;aim=null;if(up&&a&&st==='ready'&&!resting(p,e.timeStamp))doCast(a)}
  else if(m==='line'&&up&&(p.still&&e.timeStamp-p.t<600||fish.some(function(q){return q.state==='take'})))strike()}
addEventListener('pointerup',function(){snd.wake()});[cv,$('tick')].forEach(function(c){c.addEventListener('pointerdown',ptrDown);c.addEventListener('pointermove',ptrMove);c.addEventListener('pointerup',ptrEnd);c.addEventListener('pointercancel',ptrEnd)});
function tickOff(){setTimeout(function(){if(!ptr&&!fish.some(function(q){return q.state==='take'}))$('tick').hidden=true},90)}
['pointerup','pointercancel'].forEach(function(n){addEventListener(n,tickOff)});
function walk(u){ang.u=S.clamp(u,540,960);ang.v=wadeAt(ang.u);tip=S.rodTip(ang,{u:ang.u-60,v:200});
  fish.forEach(function(f){if(f.state==='feed'&&Math.hypot(f.u-ang.u,f.v-ang.v)<48-10*bold)spook(f,place&&place.creek?'It saw you':'Waded too close')})}

// Safari pinch and double-tap zoom would knock the river off screen mid-cast
['gesturestart','dblclick'].forEach(function(n){document.addEventListener(n,function(e){if(game&&!e.target.closest('dialog'))e.preventDefault()})});
var held={};
// Drag hint beside the angler: shows for a few seconds, fades, and stops coming back once you've dragged him
var hint=0;
function dragged(){if(save.tips.drag)return;save.tips.drag=1;store();hint=Math.min(hint,.5)}
function drawHint(dt){
  if(hint<=0||!game)return;if(st!=='ready'||aim||keyAim)return;hint-=dt;
  var a=Math.min(1,hint/.9,(5.5-hint)/.5);if(a<=0)return;
  var p=toS(ang.u,ang.v),sway=calm?0:Math.sin((5.5-hint)*3.4)*5,k,j;
  g.setTransform(DPR,0,0,DPR,0,0);g.globalAlpha=a;g.lineCap=g.lineJoin='round';
  for(k=-1;k<2;k+=2)for(j=0;j<2;j++){var o=k*(38+j*13+sway*k),x=tall?p.x:p.x+o,y=tall?p.y+o:p.y;
    [['rgba(8,26,32,.55)',8],['#fff',4]].forEach(function(s){g.strokeStyle=s[0];g.lineWidth=s[1];g.beginPath();
      if(tall){g.moveTo(x-9,y-k*7);g.lineTo(x,y);g.lineTo(x+9,y-k*7)}else{g.moveTo(x-k*7,y-9);g.lineTo(x,y);g.lineTo(x-k*7,y+9)}g.stroke()})}
  g.font='700 15px "National Park",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  var t=place&&place.creek?'Drag to walk':'Drag to wade',w=g.measureText(t).width+16,tx=tall?p.x-w/2-26:p.x+68+w/2,ty=p.y;if(!tall&&tx+w/2>W-6)tx=p.x-68-w/2;g.fillStyle='#14242a';g.beginPath();rbox(tx-w/2,ty-13,w,26,4);g.fill();g.fillStyle='#fff';g.fillText(t,tx,ty+1);g.globalAlpha=1}
document.addEventListener('keydown',function(e){
  if(!game||document.querySelector('dialog[open]')||e.metaKey||e.ctrlKey||e.altKey)return;var k=e.key.toLowerCase(),onBtn=e.target.closest&&e.target.closest('button');
  if(k===' '||k==='enter'){if(onBtn)return;e.preventDefault();if(e.repeat)return;
    if(st==='ready'){if(!keyAim)keyAim=fixTarget({u:ang.u-150,v:ang.v-160});else{var a=keyAim;doCast(a)}}
    else if(st==='drift')strike();else if(st==='fight'||st==='land')mainDown=true;return}
  if(k.indexOf('arrow')===0){e.preventDefault();if(st==='fight'){if(k===(tall?'arrowup':'arrowleft'))steer(flip(-1));else if(k===(tall?'arrowdown':'arrowright'))steer(flip(1));return}held[k]=1;if(st==='ready'&&!keyAim)keyAim=fixTarget({u:ang.u-150,v:ang.v-160})}
  else if(k==='a'||k==='d')held[k]=1;
  else if(k==='z'&&!e.repeat)side(-1);else if(k==='x'&&!e.repeat)side(1);else if((k==='f'||k==='h')&&st==='ready')openBox();else if(k==='m'&&!e.repeat)toggleSound()});
document.addEventListener('keyup',function(e){delete held[e.key.toLowerCase()];if(e.key===' '||e.key==='Enter'){mainDown=false}});
function stepKeys(dt){if(st!=='ready')return;if(held.a||held.d){walk(ang.u+flip(held.d?130:-130)*dt);dragged()}
  if(!keyAim)return;var x=((held.arrowright?1:0)-(held.arrowleft?1:0))*(save.left?-1:1),y=(held.arrowdown?1:0)-(held.arrowup?1:0);if(!x&&!y)return;
  var s=190*dt;keyAim=fixTarget(tall?{u:keyAim.u+y*s,v:keyAim.v+x*s}:{u:keyAim.u+x*s,v:keyAim.v+y*s})}

/* ---------- Full screen ---------- */
var root=document.documentElement,fsOn=root.requestFullscreen||root.webkitRequestFullscreen,
  ios=/iPhone|iPod/.test(navigator.userAgent),standalone=navigator.standalone===true||matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches;
function isFull(){return!!(document.fullscreenElement||document.webkitFullscreenElement)}
function lockWide(){try{if(phone()&&screen.orientation&&screen.orientation.lock)screen.orientation.lock('landscape').catch(function(){})}catch(e){}}
function full(on){try{if(on){var p=fsOn&&fsOn.call(root,{navigationUI:'hide'});if(p&&p.then)p.then(lockWide,function(){});else lockWide()}
  else(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch(e){}}
// Rotation locked: Android can switch the screen to landscape for real, iPhones get the stage turned
$('bForce').onclick=function(){function force(){if(turn){save.sideways=1;store();relayout()}}
  if(fsOn&&!standalone){full(true);setTimeout(force,900)}else force()};
function goFull(){if(phone()&&!standalone&&!isFull()&&fsOn)full(true)}
$('mFull').onclick=function(){full(!isFull());$('dMenu').close()};
/* ---------- Add to Home Screen (phones) ----------
   Chromium on Android hands us a real install prompt. iPhones have no way for a page to add itself, so they get steps. */
var ask=null,added=false,ua=navigator.userAgent,
  iosV=ios?+(/Version\/(\d+)/.exec(ua)||/OS (\d+)_/.exec(ua)||[])[1]||0:0,
  iosOther=ios&&/CriOS|FxiOS|EdgiOS|OPT\/|DuckDuckGo/.test(ua),samsung=/SamsungBrowser/.test(ua),
  inApp=/FBAN|FBAV|Instagram|Reddit|Snapchat|Twitter|LinkedInApp|Pinterest|TikTok|musical_ly|GSA\//i.test(ua)||(ios&&!/Safari\//.test(ua)&&!standalone)||/; wv\)/.test(ua);
// Small drawings of the buttons to look for, each with the target circled
var PIC=(function(){
  function hit(x,y,r){return'<circle cx="'+x+'" cy="'+y+'" r="'+(r||13)+'" fill="#ffd23f" stroke="#14242a" stroke-width="2.5"/>'}
  function share(x,y,s){return'<path transform="translate('+x+' '+y+') scale('+(s||.8)+')" d="M0 4V-9M-4.5 -5 0 -9.5 4.5 -5M-4-2H-7V10H7V-2H4" fill="none" stroke="#14242a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'}
  function dots(x,y,v){return[-5,0,5].map(function(d){return'<circle cx="'+(v?x:x+d)+'" cy="'+(v?y+d:y)+'" r="1.9" fill="#14242a"/>'}).join('')}
  function ln(d,c){return'<path d="'+d+'" fill="none" stroke="'+(c||'#14242a')+'" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'}
  function bar(x,w){return'<rect x="'+x+'" y="17" width="'+w+'" height="26" rx="5" fill="#cfdade"/>'}
  function row(y,w){return ln('M14 '+y+'h'+w,'#9db0b7')}
  var back='<circle cx="17" cy="30" r="12" fill="#cfdade"/>'+ln('M19 25l-5 5 5 5'),plus='<rect x="112" y="23" width="14" height="14" rx="3" fill="none" stroke="#14242a" stroke-width="2"/>'+ln('M119 27v6M116 30h6');
  return{
    menu27:back+bar(34,80)+hit(47,30)+ln('M42 25.5h10M42 30h10M42 34.5h10')+row(30,0)+ln('M66 30h24','#8a999f')+ln('M106 27a5 5 0 1 0 1 4M107 24v4h-4','#8a999f')+'<circle cx="131" cy="30" r="12" fill="#cfdade"/>'+dots(131,30),
    dots26:back+bar(34,80)+ln('M46 30h40','#8a999f')+ln('M106 27a5 5 0 1 0 1 4M107 24v4h-4','#8a999f')+hit(131,30)+dots(131,30),
    tool:ln('M20 24l-6 6 6 6M42 24l6 6-6 6','#8a999f')+hit(74,30)+share(74,30)+ln('M97 25c4-1 6 0 7 1 1-1 3-2 7-1v11c-4-1-6 0-7 1-1-1-3-2-7-1zM104 26v11','#8a999f')+'<rect x="125" y="25" width="10" height="10" rx="2" fill="none" stroke="#8a999f" stroke-width="2"/>',
    chrome:bar(10,128)+ln('M22 30h62','#8a999f')+hit(121,30)+share(121,30),
    list:'<rect x="6" y="6" width="136" height="24" rx="4" fill="#ffd23f" stroke="#14242a" stroke-width="2.5"/>'+share(22,18,.62)+'<text x="38" y="23" font-size="14" font-weight="700" fill="#14242a" font-family="National Park,system-ui,sans-serif">Share</text>'+row(42,96)+row(53,74),
    more:[20,56,92].map(function(x){return'<circle cx="'+x+'" cy="25" r="11" fill="#cfdade"/>'+ln('M'+(x-9)+' 46h18','#9db0b7')}).join('')+hit(127,25)+ln('M121.5 22.5l5.5 5.5 5.5-5.5')+ln('M118 46h18','#9db0b7'),
    add:row(9,84)+'<rect x="6" y="18" width="136" height="24" rx="4" fill="#ffd23f" stroke="#14242a" stroke-width="2.5"/><text x="12" y="34" font-size="10.4" font-weight="700" fill="#14242a" font-family="National Park,system-ui,sans-serif">Add to Home Screen</text>'+plus.replace(/^/,'<g transform="translate(9 0)">')+'</g>'+row(52,70),
    done:'<rect x="96" y="6" width="46" height="24" rx="4" fill="#ffd23f" stroke="#14242a" stroke-width="2.5"/><text x="119" y="23" text-anchor="middle" font-size="14" font-weight="700" fill="#14242a" font-family="National Park,system-ui,sans-serif">Add</text><image href="icon-192.png?v=3" x="10" y="7" width="22" height="22"/>'+row(47,72)+'<rect x="112" y="39" width="28" height="16" rx="5" fill="#0e6b57"/><circle cx="131" cy="47" r="6" fill="#fff"/>',
    kebab:bar(10,104)+ln('M22 30h62','#8a999f')+hit(131,30)+dots(131,30,1),
    bars:ln('M14 30h8M40 30h8M66 30h8M92 30h8','#9db0b7')+hit(128,30)+ln('M122 25h12M122 30h12M122 35h12'),
    link:'<g transform="translate(74 30)">'+hit(0,0,18)+ln('M-2 3a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M2-3a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1')+'</g>',
    globe:'<circle cx="74" cy="30" r="16" fill="none" stroke="#14242a" stroke-width="2.2"/>'+ln('M58 30h32M74 14c9 9 9 23 0 32M74 14c-9 9-9 23 0 32')}
})();
function steps(){
  var add=['add','Tap Add to Home Screen',''],more=['more','Tap View More','Round button, far right'],done=['done','Tap Add','Leave Open as Web App on'];
  if(inApp)return[['link','Copy the link','Yellow button below'],['globe','Open '+(ios?'Safari':'Chrome')+' and paste it','This app’s own browser can’t add icons'],['add','Add it from there','You’ll see the steps again']];
  if(/CriOS/.test(ua))return[['chrome','Tap Share','Right end of the address bar'],more,add,done];
  if(iosOther)return[['tool','Tap Share','In the address bar or the browser’s menu'],more,add,done];
  if(iosV>=27)return[['menu27','Tap the three lines','Left end of the address bar'],['list','Tap Share','Near the top of the menu'],more,add,done];
  if(iosV===26)return[['dots26','Tap the three dots','Right of the address bar'],['list','Tap Share',''],more,add,done];
  if(ios)return[['tool','Tap Share','In the bar at the bottom'],['add','Scroll down, tap Add to Home Screen',''],['done','Tap Add','Top right corner']];
  if(samsung)return[['bars','Tap the menu','Bottom right'],['add','Tap Add page to, then Home screen','']];
  return[['kebab','Tap the three dots','Right of the address bar'],['add','Tap Install or Add to Home screen','Chrome calls it Install and create shortcut']]}
function stepTip(){if(added||ask||inApp)return'';
  if(iosOther)return'Already see Add to Home Screen? Skip View More.';
  if(iosV>=26)return'Already see a Share button instead? Tap it, then go to step 3.';
  return''}
function fillInstall(){
  var go=$('iGo'),list=$('iSteps'),st0=added||ask?[]:steps();
  $('iTitle').textContent=added?'It’s on your Home Screen':'Put Dead Drift on your Home Screen';
  $('iSub').textContent=added?'Close the browser and open it from the new icon.':'It opens full screen, with no address bar in the way.'+(ios&&!inApp&&save.log.length?' The icon starts its own logbook, so fish you’ve caught here stay here.':'');
  list.innerHTML=st0.map(function(s,i){return'<li><svg viewBox="0 0 148 60" aria-hidden="true">'+PIC[s[0]]+'</svg><span>'+(i+1)+'. '+s[1]+(s[2]?'<small>'+s[2]+'</small>':'')+'</span></li>'}).join('');$('iTip').textContent=stepTip();list.hidden=!st0.length;
  $('dInstall').classList.toggle('plain',!st0.length);go.hidden=added||!(ask||inApp);go.textContent=ask?'Add to Home Screen':'Copy link'}
function openInstall(){fillInstall();if(!$('dInstall').open){$('dInstall').showModal();$('iTitle').focus()}}
function installNow(){if(!ask){openInstall();return}var a=ask;ask=null;offer();
  try{a.prompt();a.userChoice.then(function(r){if(r&&r.outcome==='accepted')return;if($('dInstall').open)fillInstall()},function(){})}catch(e){if($('dInstall').open)fillInstall()}}
function offer(){$('hInstall').hidden=!phone()||standalone||added;$('eInstall').hidden=!phone()||standalone||added||!ask}
addEventListener('beforeinstallprompt',function(e){if(!phone())return;e.preventDefault();ask=e;offer();if($('dInstall').open)fillInstall()});
addEventListener('appinstalled',function(){added=true;ask=null;save.noInstall=2;store();offer();if($('dInstall').open)fillInstall()});
$('hInstall').onclick=$('eInstall').onclick=installNow;
$('iGo').onclick=function(){if(ask){installNow();return}var b=this;function no(){b.textContent='Couldn’t copy. Use the app’s menu'}
  if(navigator.clipboard)navigator.clipboard.writeText(location.href.split(/[?#]/)[0]).then(function(){b.textContent='Link copied'},no);else no()};
$('iSkip').onclick=function(){$('dInstall').close()};
$('dInstall').addEventListener('close',function(){save.noInstall=2;store()});
offer();

/* ---------- Panels ---------- */
var BOX='dry';
// The nymph side of the box: what's living down there, how long the tippet is, and what to hang on it
function fillDrop(){var u=S.UNDER[bugId()]||S.UNDER.ant,on=nymph&&fly!=='mouse'?nymph:'';
  $('boxBody').innerHTML='<div class="now dn"><p class="tag">Near the bottom</p><h3>'+u.name+'</h3><p>'+u.look+'</p><fieldset class="seg len"><legend>Dropper length</legend>'+S.DROPS.map(function(x,i){return'<label><input type="radio" name="drop" value="'+i+'"'+(i===drop?' checked':'')+'><span>'+['1½','2½','3½'][i]+' ft</span></label>'}).join('')+'</fieldset><p class="why">Get it within a foot of the bottom. Too long and it snags.</p></div><div class="flies ny">'+
    [{id:'',name:'No dropper',note:'Just the dry fly'}].concat(S.NYMPHS).map(function(f){var me=f.id===on;return'<button type="button" data-ny="'+f.id+'" aria-pressed="'+me+'" title="'+f.note+'"><span class="art">'+(f.id?A.fly(f.id):A.fly(fly))+'</span><span class="cap"><b>'+f.name+'</b><small>'+(me&&f.id?ic('check')+'On your line':f.id?'Size '+f.size:'Just the dry')+'</small></span></button>'}).join('')+'</div>'}
function showBox(){$('boxTabs').hidden=night();if(night())BOX='dry';document.querySelector('#boxTabs input[value='+BOX+']').checked=true;if(BOX==='drop')fillDrop();else fillDry();$('dBox').scrollTop=0}
$('boxTabs').addEventListener('change',function(e){BOX=e.target.value;showBox()});
$('boxBody').addEventListener('change',function(e){if(e.target.name==='drop'){drop=+e.target.value;ui()}});
function openBox(){if(!game)return;openAt=performance.now();showBox();$('dBox').showModal();var c=$('dBox').querySelector('[aria-pressed=true]');if(c)c.focus({preventScroll:true});$('dBox').scrollTop=0}
function fillDry(){var id=bugId(),bug=S.BUGS[id];
  $('boxBody').innerHTML='<div class="now"><p class="tag">On the water now</p>'+A.fly(id,true)+'<h3>'+bug.name+'</h3><p>'+bug.look+' About a size '+bug.size+'.'+(id==='mouse'?' Let yours swing. Drag is good here.':'')+'</p></div><div class="flies">'+S.FLIES.filter(function(f){return S.SEASONS[season].box.indexOf(f.id)>=0}).map(function(f){var on=f.id===fly;return'<button type="button" data-fly="'+f.id+'" aria-pressed="'+on+'" title="'+f.note+'"><span class="art">'+A.fly(f.id)+'</span><span class="cap"><b>'+f.name+'</b><small>'+(on?ic('check')+'On your line':'Size '+f.size)+'</small></span></button>'}).join('')+'</div>'}
$('boxBody').addEventListener('click',function(e){var b=e.target.closest('[data-fly],[data-ny]');if(!b)return;if(b.dataset.ny!==undefined){nymph=b.dataset.ny;if(nymph&&fly==='mouse')fly='adams'}else fly=b.dataset.fly;$('dBox').close();ui()});
function pickSea(){var c=document.querySelector('#seas input:checked');return game?season:c?c.value:S.seasonOf(new Date())}
// Pictures of the real scenery, one per river and season, made by make-thumbs.py
function thumb(o,sea){return'<img src="thumbs/'+o.id+'-'+scn(sea)+'.webp?v=7"'+(sea==='night'?' class="dk"':'')+' width="320" height="222" loading="lazy" decoding="async" alt="">'}
function fillRivers(){var sea=pickSea();
  function trouts(o){var L=Object.keys(o.mix).concat(o.also||[]).map(P.low);return L.length>1?L.map(function(t){return t.replace(' trout','')}).join(', '):L[0]}
  function card(o){var here=!!place&&o.id===place.id;return'<button type="button" data-r="'+o.id+'"'+(here?' aria-current="true"':'')+'>'+thumb(o,sea)+'<b>'+o.name+'</b><small>'+o.place+(o.creek?' creek':'')+' <span class="lv">'+(here?'You’re here':o.level)+'</span></small><small class="sp">'+trouts(o)+'</small><small class="nt">'+o.note+'</small></button>'}
  $('rList').innerHTML=S.RIVERS.filter(function(o){return!o.creek}).concat(S.RIVERS.filter(function(o){return o.creek})).map(card).join('')+
    '<button type="button" data-r="any" class="any"><svg class="art" viewBox="0 0 104 72" aria-hidden="true"><rect width="104" height="72" fill="#eef2f4"/><path d="M18 26h14c14 0 22 22 36 22h12M18 48h14c5 0 9-3 13-7M57 32c4-4 8-6 12-6h11M74 18l8 8-8 8M74 40l8 8-8 8" fill="none" stroke="#14242a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><b>Surprise me</b><small>Any river on the list</small></button>'}
function openRivers(){$('seas').hidden=!!game;$('tRiver').textContent=game?'Go to another river':'Choose a river';
  $('rNote').textContent=game?'The drive costs you some daylight. You keep the fish you’ve caught.':'';
  if(!document.querySelector('#seas input:checked'))document.querySelector('#seas input[value='+S.seasonOf(new Date())+']').checked=true;
  fillRivers();$('dRiver').showModal();$('dRiver').scrollTop=0}
function openLog(tab){if(tab)LOGTAB=tab;fillLog();$('dLog').showModal();$('dLog').scrollTop=0}
var LOGTAB='trout';
function goalPage(){var b=goalBook(),s=Q.seasonIn(b.k),L=Q.list(b,today()),n=Q.finished(b),left=Q.PATCH-n;
  return'<div class="gtop">'+Q.patch(b.k,n>=L.length?'gold':left<=0?'got':'')+'<div><h3>'+Q.name(b.k)+': '+n+' of '+L.length+'</h3><p>'+(n>=L.length?'Every one of them. The patch and its gold edge are yours.':left>0?'Finish '+(n?left+' more':left)+' to earn the '+s+' patch, or all '+L.length+' for a gold edge.':'The patch is yours. Finish the last '+(L.length-n===1?'one':L.length-n)+' for a gold edge.')+' They run through '+Q.last(b.k)+'. Any river counts, in any season you fish it.</p></div></div><ul class="goals">'+
    L.map(function(q){return'<li'+(q.day?' class="did"':'')+'><span class="gn">'+(q.day?ic('check')+'<span class="sr">Done</span>':q.n+'<i>/'+q.of+'</i>')+'</span><div><b>'+q.t+'</b><small>'+(q.day?'Done '+shortDay(q.day):q.h)+'</small></div></li>'}).join('')+'</ul>'+
    (b.past.length?'<h3 class="sec">Past seasons</h3><ul class="pasts">'+b.past.slice().reverse().map(function(p){var of=Q.GOALS[Q.seasonIn(p[0])].length;return'<li>'+Q.patch(p[0],p[1]>=of?'gold':p[1]>=Q.PATCH?'got':'')+'<b>'+Q.name(p[0])+'</b><small>'+p[1]+' of '+of+'</small></li>'}).join('')+'</ul>':'')}
function fillLog(){var h='',tab=LOGTAB;document.querySelector('#tabs input[value='+tab+']').checked=true;
  if(tab==='trout')h='<div class="book">'+Object.keys(P.SP).map(function(s){var best=save.best[s],c=save.log.filter(function(c){return c.sp===s&&c.len===best})[0]||{seed:7,m:''},o=S.RIVERS.filter(function(o){return o.mix[s]||o.also===s})[0];
    return'<div class="'+(best?'got':'todo')+'">'+P.trout(s,c.seed,{at:!best?'!'+o.id:c.at?homeOf(c):o.id,lazy:1,w:300,morph:c.m,len:best||11})+'<b>'+P.SP[s].name+'</b><small>'+(best?'Best '+inch(best)+' inches':o.name)+'</small></div>'}).join('')+'</div>';
  if(tab==='goals')h=goalPage();
  if(tab==='recent'){var odd=save.log.filter(function(c){return c.m||c.sp==='tiger'});h=save.log.length?(odd.length?'<h3 class="sec">Rare ones</h3><div class="cats">'+odd.map(row).join('')+'</div>':'')+'<h3 class="sec">Latest</h3><div class="cats">'+save.log.slice(0,24).map(row).join('')+'</div>':'<p class="none">Nothing yet. Every trout you land gets written down here, on this device.</p>'}
  if(tab==='legends')h='<p class="lgn">Every named river holds one old trout with a name. It’s always somewhere on the first run you come to, but it moves around, and it won’t eat a fly it’s already been fooled by.</p><div class="book">'+S.RIVERS.map(function(o){var L=S.LEGENDS[o.id],m=save.legends[o.id]||{},got=!!m.day;
    return'<div class="'+(got?'got':'todo')+'">'+P.trout(L.sp,S.hash(L.name)%1e6,{at:(got?'':'!')+o.id,lazy:1,w:300,len:L.len})+'<b>'+L.name+'</b><small>'+o.name+'</small><small class="wh">'+(got?inch(m.len)+' inches, '+shortDay(m.day):S.WHEN[L.when]+(L.not?'. Away in summer.':'.'))+'</small>'+(m.burn&&!got?'<small>Won’t touch: '+flyBy(m.burn).name+'</small>':'')+'</div>'}).join('')+'</div>';
  if(tab==='wild'){var Sn=window.Snap,seen=Object.keys(save.seen).filter(window.Wild.name).sort(function(a,b){return window.Wild.name(a)<window.Wild.name(b)?-1:1});h=seen.length?'<ul class="snaps">'+seen.map(function(k){var o=Sn.sighting(k,save.seen[k]);return'<li><button type="button" data-id="'+k+'">'+Sn.img(k,save.seen[k])+'<b>'+window.Wild.name(k)+'</b><small>'+snapAt(o)+'</small><small>'+(o.old?'':Sn.when(o))+'</small></button></li>'}).join('')+'</ul>':'<p class="none">Nothing yet. Keep an eye on the far bank and the sky while you fish. You’ll get a photo of everything you see.</p>'}
  $('logBody').innerHTML=h}
function snapAt(o){return o.at.charAt(0).toUpperCase()+o.at.slice(1)}
// One snapshot, as big as the screen allows
$('logBody').addEventListener('click',function(e){var b=e.target.closest('.snaps button');if(!b)return;var id=b.dataset.id,o=window.Snap.sighting(id,save.seen[id]),r=S.riverById(o.p);
  $('nPic').innerHTML=window.Snap.img(id,save.seen[id]);$('nName').textContent=window.Wild.name(id);$('nAt').textContent=snapAt(o)+(r?', '+r.place:'')+(o.old?'':'. '+window.Snap.when(o)+', '+shortDay(o.day))+'.';$('dSnap').showModal()});
// Tabs open on the press, not the release: a thumb that slides a little would turn the tap into a scroll and lose it
document.querySelectorAll('.dh .seg').forEach(function(s){s.addEventListener('pointerdown',function(e){var l=e.target.closest('label'),r=l&&l.querySelector('input');if(!r||e.button>0||r.checked)return;r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}))})});
$('tabs').addEventListener('change',function(e){LOGTAB=e.target.value;fillLog();$('dLog').scrollTop=0});
function soundLabel(){$('mSound').innerHTML=ic(save.sound?'snd':'mute')+'<span>'+(save.sound?'Turn sound off':'Turn sound on')+'</span>'}
$('mNext').onclick=function(){$('dMenu').close();nextRun()};
$('bMenu').onclick=function(){openAt=performance.now();endSure(false);handLabel();soundLabel();rodLabel();glassLabel();buzzLabel();$('mNext').disabled=$('mRiver').disabled=st==='fight'||st==='land';$('tMenu').textContent=place?place.name:'Today’s water';$('mAt').textContent=(place?place.place+(place.creek?' creek':'')+'. ':'')+clock()+', '+(game.caught.length?game.caught.length+' fish, '+inch(total())+' inches.':'no fish yet.')+(st==='fight'||st==='land'?' Land this one before you move.':'');$('mFull').hidden=!fsOn||standalone;$('mFull').lastElementChild.textContent=isFull()?'Leave full screen':'Full screen';var B=[].filter.call(document.querySelectorAll('.menu button'),function(b){b.classList.remove('wide');return!b.hidden});$('dMenu').classList.toggle('many',B.length>8);if(B.length%2)B[B.length-1].classList.add('wide');$('dMenu').showModal()};
$('mSound').onclick=function(){toggleSound();soundLabel()};
function buzzLabel(){var b=$('mBuzz');b.hidden=!(navigator.vibrate&&touchy);b.innerHTML=ic('buzz')+'<span>'+(save.buzz?'Turn vibration off':'Turn vibration on')+'</span>'}
$('mBuzz').onclick=function(){save.buzz=!save.buzz;store();buzzLabel();buzz(60)};
function glassLabel(){var b=$('mGlass');b.hidden=!TILT;b.innerHTML=ic('glass')+'<span>'+(listening?'Take off polarized glasses':'Put on polarized glasses')+'</span>'}
$('mGlass').onclick=function(){if(listening){unlisten();save.glass='off';store();glassLabel();return}
  askTilt(function(ok){save.glass=ok?'on':'off';store();glassLabel();if(!ok)$('mAt').textContent='Your phone said no to motion access. Close this page completely, open it again, and allow it when asked.'})};
$('gYes').onclick=function(){askTilt(function(ok){save.glass=ok?'on':'';store();if(ok)$('dGlass').close();else $('gNote').textContent='Your phone said no. You can try again later from the Menu.'})};
$('gNo').onclick=function(){save.glass='off';store();$('dGlass').close()};
document.querySelectorAll('.snd').forEach(function(b){b.onclick=toggleSound});showSound();
$('mHow').onclick=$('hHow').onclick=function(){$('dMenu').close();$('dHow').showModal()};
$('mLog').onclick=$('hLog').onclick=function(){$('dMenu').close();openLog()};
$('hGoals').onclick=function(){openLog('goals')};
// One stray tap shouldn't end the day
function endSure(on){$('mEnd').classList.toggle('sure',on);$('mEnd').textContent=on?'Tap again to end the day':'Call it a day'}
$('mEnd').onclick=function(){if(!this.classList.contains('sure')){endSure(true);return}$('dMenu').close();endDay()};
function handLabel(){$('mHand').innerHTML=ic('flip')+'<span>'+(save.left?'Fish right-handed':'Fish left-handed')+'</span>'}
$('mHand').onclick=function(){setHand(!save.left);handLabel();draw(0);say(save.left?'Left-handed':'Right-handed')};setHand(save.left);
// The second half of a double tap lands on whatever just opened
var openAt=-999;['dBox','dMenu'].forEach(function(i){$(i).addEventListener('click',function(e){if(e.detail&&performance.now()-openAt<300){e.stopPropagation();e.preventDefault()}},true)});
$('goToday').onclick=function(){startDay(true)};$('goPick').onclick=function(){openRivers()};
$('mRiver').onclick=function(){$('dMenu').close();openRivers()};
$('rList').addEventListener('click',function(e){var b=e.target.closest('[data-r]');if(!b)return;var id=b.dataset.r,sea=pickSea();
  if(id==='any'){var o=S.RIVERS.filter(function(x){return!place||x.id!==place.id});id=o[Math.random()*o.length|0].id}
  $('dRiver').close();if(game)travel(id);else startDay(false,id,sea)});
$('seas').addEventListener('change',fillRivers);
document.querySelectorAll('[data-close]').forEach(function(b){b.onclick=function(){b.closest('dialog').close()}});
document.querySelectorAll('dialog').forEach(function(d){
  d.addEventListener('close',function(){last=0;touches={};ptr=aim=null;mainDown=false;if(st==='ready')readyAt=T; // and the tap that closed it isn't a cast
    if(d.id==='dEnd'){var nn=nightNext;nightNext=null;goHome();if(nn)startDay(false,nn.id,'night');else freshen();return}
    freshen();
    if(game)cv.focus({preventScroll:true})});
  if(d.id!=='dEnd'&&d.id!=='dInstall')d.addEventListener('click',function(e){if(e.target===d)d.close()})});
$('eHome').onclick=function(){$('dEnd').close()};
/* ---------- The rod rack ----------
   You pick a rod for the day (rods.js) and can swap it until your first cast. A challenge always uses the rod your friend fished. */
function rodName(r){return r.name+' '+(/bamboo/.test(r.kind)?'bamboo':/glass/.test(r.kind)?'glass':'graphite')}
function takeRod(id){rod=Rk.get(id);ang.tip=rod.tip;$('hRod').innerHTML=Rk.art(rod)+'<span><small>Your rod</small><b>'+rod.name+'</b></span>'}
function openRack(){$('rackBody').innerHTML=Rk.list.map(function(r){var on=r===rod,c=save.rods[r.id];
    return'<button type="button" data-rod="'+r.id+'" aria-pressed="'+on+'">'+Rk.art(r)+'<span class="rt"><b>'+r.name+'</b><small>'+r.kind+'</small><small>'+r.tag+'</small><span class="nt">'+r.note+'</span>'+(on||c?'<small class="had">'+(on?ic('check')+'In your hand':'')+(on&&c?'. ':'')+(c?c.n+' landed, best '+inch(c.best)+' in':'')+'</small>':'')+'</span><span class="bars">'+
      Rk.BARS.map(function(n,i){return'<span><small>'+n+'</small><i role="img" aria-label="'+r.bars[i]+' of 5">'+[1,2,3,4,5].map(function(k){return'<s'+(k<=r.bars[i]?' class="on"':'')+'></s>'}).join('')+'</i></span>'}).join('')+'</span></button>'}).join('');
  $('dRack').showModal();var c=$('rackBody').querySelector('[aria-pressed=true]');c.focus({preventScroll:true});$('dRack').scrollTop=0}
$('rackBody').addEventListener('click',function(e){var b=e.target.closest('[data-rod]');if(!b)return;save.rod=b.dataset.rod;store();takeRod(save.rod);tip=S.rodTip(ang,{u:ang.u-60,v:200});$('dRack').close();say(rodName(rod)+' in hand')});
$('hRod').onclick=openRack;$('mRod').onclick=function(){$('dMenu').close();openRack()};takeRod(save.rod);
function rodLabel(){var b=$('mRod'),set=game.duel?'Your friend’s rod: ':game.casts?'Today’s rod: ':'';b.disabled=!!set;b.innerHTML=ic('rod')+'<span>'+(set?set+rod.name:'Change rods')+'</span>'}
/* ---------- Challenge a friend ----------
   The link carries the river, season, day's seed, score and rod, so they get the same water, weather and trout, and nobody wins on tackle.
   Links from before the rod rack carry no rod, and get the 5 weight, which fishes the way the game did then. */
function duelLink(){return location.href.split(/[?#]/)[0]+'?c='+[game.from,game.sea,game.seed.toString(36),Math.round(total()*4),game.caught.length,rod.id].join('.')}
function readDuel(){var m=/[?&]c=([a-z]+)\.(winter|spring|summer|fall|night)\.([0-9a-z]{1,7})\.(\d{1,5})\.(\d{1,3})(?:\.([a-z0-9]{1,9}))?(?:&|$)/.exec(location.search);if(!m||m[1]!=='t'&&!S.riverById(m[1]))return null;var len=+m[4]/4;return len?{id:m[1]==='t'?null:m[1],sea:m[2],seed:parseInt(m[3],36)>>>0,len:len,n:+m[5],rod:Rk.get(m[6]).id}:null}
$('eCopy').onclick=function(){var b=this,n=game.caught.length,where=game.from==='t'?'today’s water':S.riverById(game.from).name,
  t='I caught '+n+(n===1?' trout':' trout')+', '+inch(total())+' inches, on '+where+' in Dead Drift. Same river, same fish, same rod. Beat that:',url=duelLink();
  function no(){b.textContent='Couldn’t copy'}
  function copy(){if(navigator.clipboard)navigator.clipboard.writeText(t+'\n'+url).then(function(){b.textContent='Link copied. Send it!'},no);else no()}
  if(touchy&&navigator.share)navigator.share({title:'Dead Drift',text:t,url:url}).catch(function(e){if(!e||e.name!=='AbortError')copy()});else copy()};
var duel=readDuel();
if(duel){var dr=duel.id&&S.riverById(duel.id);$('uPic').hidden=!dr;if(dr){$('uPic').src='thumbs/'+dr.id+'-'+scn(duel.sea)+'.webp?v=7';$('uPic').classList.toggle('dk',duel.sea==='night')}
  $('uTitle').textContent='Beat '+inch(duel.len)+' inches';$('uText').textContent='A friend landed '+duel.n+' trout'+(dr?' on '+dr.name+', '+dr.place:'')+(duel.sea==='night'?', after dark in summer':', in '+duel.sea)+'. You get the same water, weather and fish, and the same rod: '+rodName(Rk.get(duel.rod))+'.';
  try{history.replaceState(null,'',location.pathname+(/[?&]debug\b/.test(location.search)?'?debug':''))}catch(e){}}
$('uGo').onclick=function(){$('dDuel').close();startDay(duel.seed===S.hash('drift'+today())&&!duel.id,duel.id,duel.sea,{seed:duel.seed,duel:duel})};
var nightNext=null;
$('eNight').onclick=function(){nightNext={id:place&&place.id};$('dEnd').close()};

/* ---------- Drawing ---------- */
// The angler, rod, line and tippet are drawn in angler.js; this hands it the state of play
var man=window.Angler.make({calm:calm,lite:function(){return lite}});
function drawAngler(dt){
  var to=fight?{u:fight.u,v:fight.v}:cast?cast.to:aim||keyAim||(line?line.p[S.N]:{u:ang.u-60,v:200}),head=null;
  if(fight){head=mouth(fight);if(fight.air){var hd=spine(fight)[0];head=toW(hd.x,hd.y)}}
  man.draw(g,{rod:rod,ang:ang,st:st,to:to,line:line,cast:cast,fight:fight,fish:head,mouse:fly==='mouse',hold:mainDown,away:fight?fight.cover?awayDir():fight.side:0,net:st==='land'&&landing&&!landing.up?landing:null,eye:line?fish.reduce(function(a,q){return Math.max(a,q.state==='take'?1:q.state==='look'?.7:0)},0):0,lost:lost,reach:reach,river:river,VS:VS,cam:cam.z,px:sc*DPR*cam.z,tall:tall,wade:!(place&&place.creek),
    night:night(),sun:sun(),season:scn(season),T:T,dt:dt,fly:function(u,v,k){
      // a trout on the nymph wears that one, with the dry a little way up the tippet
      if(fight&&fight.f.deep){var a=Math.atan2(ang.v-v,ang.u-u),q=12+drop*5;tinyNymph(u,v,k*1.5,fight.fly);u+=Math.cos(a)*q;v+=Math.sin(a)*q}
      else if(rig()&&!fight){var h=st==='cast'?7:4;hang(u,v,u+h,v+h*1.3,.8);tinyNymph(u+h,v+h*1.3,k)}
      tinyBug(u,v,fly,bugScale(flyLook())*k)}});
  if(line)drawFly()}
function flyLook(){return{adams:'pmd',gnat:'midge'}[fly]||fly}
// The fly on the water, with a wake behind it when it drags
function drawFly(){
  var p=line.p,f=p[S.N];if(fish.some(function(x){return x.state==='take'&&!x.deep}))return;
  if(rig()){var n=nymphAt(),d=sunk();g.globalAlpha=S.clamp(.85-d*.16,.3,.85);hang(f.u,f.v,n.u,n.v+d*1.5,.7);tinyNymph(n.u,n.v+d*1.5,1.05-d*.06);g.globalAlpha=1}
  if(line.drag>9&&dip<.3){var k=Math.min(1,(line.drag-9)/16),pv=p[S.N-3],a=Math.atan2(pv.v-f.v,pv.u-f.u);
    g.lineCap='round';g.strokeStyle='rgba(255,255,255,'+(.35+.6*k)+')';g.lineWidth=1.8;g.beginPath();[-.42,.42].forEach(function(s){g.moveTo(f.u,f.v);g.lineTo(f.u-Math.cos(a+s)*(12+22*k),f.v-Math.sin(a+s)*(12+22*k))});g.stroke()}
  // going under: it shrinks, darkens and leaves a dimple
  if(dip>.03){g.fillStyle='rgba(6,30,40,'+(.5*dip).toFixed(2)+')';g.beginPath();g.ellipse(f.u,f.v,(5+7*dip)*VS,(3.5+5*dip)*VS,0,0,7);g.fill()}
  g.strokeStyle='rgba(255,255,255,'+(.55+.4*dip).toFixed(2)+')';g.lineWidth=1+dip;g.beginPath();g.arc(f.u,f.v,(9+4*dip)*VS,0,7);g.stroke();g.globalAlpha=1-.72*dip;tinyBug(f.u,f.v,fly,bugScale(flyLook())*1.15*(1-.35*dip));g.globalAlpha=1}
function hang(u,v,x,y,w){g.strokeStyle='rgba(235,246,248,.7)';g.lineWidth=w;g.beginPath();g.moveTo(u,v);g.lineTo(x,y);g.stroke()}
function tinyNymph(u,v,k,id){var o=A.B[id||nymph],s=VS*k*(.72+o.th*.045);g.save();g.translate(u,v);g.scale(s,s);g.fillStyle=o.b;g.beginPath();g.ellipse(1,0,3.8,1.5,0,0,7);g.fill();g.fillStyle=o.bead;g.beginPath();g.arc(-2.8,0,1.5,0,7);g.fill();g.restore()}
function tag(t,x,y){g.save();g.setTransform(DPR,0,0,DPR,0,0);g.font='700 15px "National Park",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';var m=g.measureText(t).width+16;x=S.clamp(x,m/2+8,W-m/2-8);g.fillStyle='#14242a';g.beginPath();rbox(x-m/2,y-12.5,m,25,4);g.fill();g.fillStyle='#fff';g.fillText(t,x,y+.5);g.restore()}
function drawAim(){var a=st==='ready'&&(aim||keyAim);if(st==='ready'&&ptr&&ptr.mode==='aim'&&ptr.off){var o=toS(ang.u,ang.v);tag('Let go to cancel',o.x,o.y-84);return}
  if(!a||aim&&ptr&&resting(ptr,performance.now()))return;var t=S.rodTip(ang,a),mu=(t.u+a.u)/2+reach*Math.min(85,Math.hypot(a.u-t.u,a.v-t.v)*.28)*2*.9,mv=(t.v+a.v)/2;
  g.setLineDash([7,7]);g.lineCap='butt';g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=2;g.beginPath();g.moveTo(t.u,t.v);g.quadraticCurveTo(mu,mv,a.u,a.v);g.stroke();g.setLineDash([]);
  // Where the current would carry the fly from here
  var q={u:a.u,v:a.v};g.fillStyle='rgba(255,255,255,.75)';for(var i=0;i<70;i++){river.flow(q.u,q.v,F);q.u+=F.u/25;q.v+=F.v/25;if(i%12===11){g.beginPath();g.arc(q.u,q.v,1.9,0,7);g.fill()}}
  g.strokeStyle='#fff';g.lineWidth=2.4;g.beginPath();g.arc(a.u,a.v,11,0,7);g.stroke();g.fillStyle='#ffd23f';g.beginPath();g.arc(a.u,a.v,3.4,0,7);g.fill();
  // with a dropper on, how deep it is where the fly will land
  if(rig()){var w=S.feet(river,place,a.u,a.v),q=toS(a.u,a.v),h=Math.round(w*2)/2,t=(h%1?(h|0||'')+'½':h)+' ft deep';tag(t,q.x,q.y-33.5)}}
// Which fish the message is about
function drawFloats(dt){
  for(var i=floats.length;i--;){var f=floats[i];f.t+=dt;if(f.t>1.9){floats.splice(i,1);continue}
    var p=toS(f.u,f.v),r=calm?24:24+14*Math.exp(-f.t*9);g.setTransform(DPR,0,0,DPR,0,0);g.globalAlpha=Math.min(1,(1.9-f.t)*2);
    [['rgba(8,26,32,.6)',5.5],['#fff',2.6]].forEach(function(s){g.strokeStyle=s[0];g.lineWidth=s[1];g.beginPath();g.arc(p.x,p.y,r,0,7);g.stroke()});g.globalAlpha=1}}
// Labels squeeze, spring out a touch too big, and settle
function pop(t){return t<.05?.9-t*1.6:t>.6?1:1-Math.exp(-(t-.05)*11)*Math.cos((t-.05)*19)*.18}
// The moment to act: the words are at the top, and this closes in on the fish you're watching
function drawCue(){var q=taking();if(!q)return;var p=q.deep&&line?toS(line.p[S.N].u,line.p[S.N].v):toS(q.x,q.y),r=(calm?30:30+34*Math.exp(-q.tt*8))*Math.sqrt(cam.z);g.setTransform(DPR,0,0,DPR,0,0);
  [['rgba(8,26,32,.6)',9],['#ffd23f',5]].forEach(function(s){g.strokeStyle=s[0];g.lineWidth=s[1];g.beginPath();g.arc(p.x,p.y,r,0,7);g.stroke()})}
// Soft cloud shadows sliding over everything
var cloud=null;
function drawClouds(){if(lite)return;if(!cloud){cloud=document.createElement('canvas');cloud.width=160;cloud.height=100;var c=cloud.getContext('2d'),q=S.rng(4),i;for(i=0;i<26;i++){var x=40+q()*80,y=32+q()*36,rr=12+q()*20,gr=c.createRadialGradient(x,y,0,x,y,rr);gr.addColorStop(0,'rgba(8,24,40,.16)');gr.addColorStop(1,'rgba(8,24,40,0)');c.fillStyle=gr;c.fillRect(0,0,160,100)}}
  var t=calm?20:T,n=air.cloud<.6?2:4;for(var i=0;i<n;i++){var u=((t*(9+i%2*3)+i*[0,980,470,1500][i]/Math.max(1,i))%2300)-600;g.globalAlpha=.35+.55*air.cloud;g.drawImage(cloud,u,[-90,120,40,-150][i],620,390)}g.globalAlpha=1}
function draw(dt){
  var rv=riverView();g.setTransform(cam.z,0,0,cam.z,cam.x*DPR,cam.y*DPR);g.drawImage(rv,0,0);world();fx.under(g,clear,sk.night);
  shake();if(iph&&!$('tick').hidden)tickOff();
  var home=st==='home',ink=sk.night;drawFish();var gl=drawWater();if(!gl){if(ink)g.globalAlpha=.5;drawFoam();g.globalAlpha=1}sk.surface(g,VS,gl);drawBulges();if(!ink)drawRings();drawBugs();if(!ink)drawClouds();wild.scale(grow());wild.drawLow(g);if(!gl)sk.fog(g);
  function people(){drawFroth();if(fight){if(fight.cover)drawCover(fight.cover);if(!fight.air&&fight.f.m)drawHooked(fight)}
    drawLeaving(dt*slow);if(!home){drawAngler(dt*slow);drawAim()}}
  function dark(){var p=toS(ang.u,ang.v);sk.light(g,cv.width,cv.height,p.x*DPR,p.y*DPR,DPR)}
  // After dark the angler's lamp, his line and the rings are drawn on top of the dark, so they're what you see
  if(ink){world();wild.drawHigh(g,VS,cam.z);dark();world();wild.drawGlow(g);if(!home)drawLamp();drawRings();people()}
  else{people();world();sk.snow(g);wild.drawHigh(g,VS,cam.z);dark();world();wild.drawGlow(g)}
  drawJump();drawSpray();world();fx.over(g,VS);if(turn)return;drawFloats(dt);drawCue();drawHint(dt)}
function drawLamp(){var q=g.createRadialGradient(ang.u,ang.v,4,ang.u,ang.v,74);q.addColorStop(0,'rgba(255,226,160,.34)');q.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=q;g.beginPath();g.arc(ang.u,ang.v,74,0,7);g.fill()}
// Where it's headed, circled, with the line it's taking
function drawCover(o){var k=calm?.8:.65+.35*Math.sin(T*9);g.strokeStyle='rgba(255,210,63,'+k.toFixed(2)+')';g.lineWidth=3;g.setLineDash([9,7]);g.lineDashOffset=calm?0:-T*30;g.beginPath();g.arc(o.u,o.v,o.r+13,0,7);g.stroke();g.setLineDash([])}
/* ---------- The leap ----------
   A trout in three dimensions, seen from above. Its spine flexes and pitches along the arc, so the nose breaks the surface first and goes back in
   first; each slice of skin is drawn where it is, bigger as it comes up toward you, and rolls to flash its side. */
var SL=44,shadeC=null,wrap=null;
function spine(z){var p=z.air/z.airD,L=z.L,E=leapE(z,p),ph=Math.atan2(4*1.02*(1-2*p)*L,z.go||L)*.86,c=Math.cos(ph),s=Math.sin(ph),ch=Math.cos(z.hd),sh=Math.sin(z.hd),k=sc*cam.z,out=[],bow=Math.sin(p*7+.6)*.16,i;
  for(i=0;i<=SL;i++){var t=i/SL,fw=(.44-t)*L,sway=(calm?0:Math.sin(t*3.6-z.air*19)*(.018+t*.062)*L)+bow*(t-.44)*(t-.44)*4*L,gx=fw*c,e=E+fw*s,u=z.u+ch*gx-sh*sway,v=z.v+sh*gx+ch*sway,q=toS(u,v),up=Math.max(0,e);
    out.push({x:q.x,y:q.y-up*k*.42,e:e,k:1+up/L*.42,gx:q.x+up*k*.34,gy:q.y+up*k*.30})}
  return out}
function drawJump(){var z=fight;if(!z||!z.air)return;var P0=spine(z),p=z.air/z.airD,k=sc*cam.z,L=z.L*k,roll=z.roll*(.25+1.0*Math.sin(Math.min(1,p*1.1)*3.1416)),side=Math.abs(Math.sin(roll)),i,a,b;
  function hw(t){return P.girth(t)*L*(.64+.36*side)*1.06}
  g.setTransform(DPR,0,0,DPR,0,0);
  // its shadow on the water, sliding away as it rises
  var A=[],B=[];for(i=0;i<=SL;i++){a=P0[i];if(a.e<0)continue;b=P0[Math.min(SL,i+1)];var c=P0[Math.max(0,i-1)],an=Math.atan2(b.gy-c.gy,b.gx-c.gx)+1.5708,w=hw(i/SL)*.95;A.push([a.gx+Math.cos(an)*w,a.gy+Math.sin(an)*w]);B.unshift([a.gx-Math.cos(an)*w,a.gy-Math.sin(an)*w])}
  if(A.length>2){g.fillStyle='rgba(3,16,24,'+(sk.night?.5:.34)+')';g.beginPath();A.concat(B).forEach(function(q,n){n?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.fill()}
  if(!z.skin)z.skin=P.skin(z.f.sp,z.f.seed,z.f.morph,z.f.len);
  if(!shadeC){shadeC=document.createElement('canvas');shadeC.width=4;shadeC.height=32;var x=shadeC.getContext('2d'),q=x.createLinearGradient(0,0,0,32);q.addColorStop(0,'rgba(4,14,18,.62)');q.addColorStop(.2,'rgba(4,14,18,.12)');q.addColorStop(.34,'rgba(255,255,255,.34)');q.addColorStop(.46,'rgba(255,255,255,.04)');q.addColorStop(.72,'rgba(4,14,18,.16)');q.addColorStop(1,'rgba(4,14,18,.7)');x.fillStyle=q;x.fillRect(0,0,4,32)}
  var o=P.SP[z.f.sp],o2=o.like?P.SP[o.like]:o,alb=z.f.morph==='albino',f1=alb?'#f3d2a0':o.fin||o2.fin,f2=alb?'#fbe6cf':o.fin2||o2.fin2;
  function dir(i){var a=P0[Math.max(0,i-1)],b=P0[Math.min(SL,i+1)];return Math.atan2(b.y-a.y,b.x-a.x)}
  function fin(i,sd,len,sweep,wide,col,al){var a=P0[i];if(a.e<0)return;var d=dir(i),n=d+sd*1.5708,w=hw(i/SL)*a.k*.8,x=a.x+Math.cos(n)*w,y=a.y+Math.sin(n)*w,l=len*L*a.k;g.globalAlpha=al;g.fillStyle=col;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(n)*l*.7,y+Math.sin(n)*l*.7,x+Math.cos(n)*l+Math.cos(d)*l*sweep,y+Math.sin(n)*l+Math.sin(d)*l*sweep);g.quadraticCurveTo(x+Math.cos(n)*l*.35+Math.cos(d)*l*sweep,y+Math.sin(n)*l*.35+Math.sin(d)*l*sweep,x+Math.cos(d)*wide*L*a.k,y+Math.sin(d)*wide*L*a.k);g.fill();g.globalAlpha=1}
  // tail: a blade on edge from above, a fan once it rolls
  a=P0[SL];if(a.e>-L*.02/k){var d=dir(SL),sp=L*(.028+.115*side)*a.k,bx=P0[SL-2],tl=L*.13*a.k;g.fillStyle=f1;g.beginPath();var nx=-Math.sin(d),ny=Math.cos(d),cx=Math.cos(d),cy=Math.sin(d),r0=hw(.97)*a.k*.8;g.moveTo(bx.x+nx*r0,bx.y+ny*r0);g.quadraticCurveTo(a.x+cx*tl*.4+nx*sp*.7,a.y+cy*tl*.4+ny*sp*.7,a.x+cx*tl+nx*sp,a.y+cy*tl+ny*sp);g.quadraticCurveTo(a.x+cx*tl*.72,a.y+cy*tl*.72,a.x+cx*tl-nx*sp,a.y+cy*tl-ny*sp);g.quadraticCurveTo(a.x+cx*tl*.4-nx*sp*.7,a.y+cy*tl*.4-ny*sp*.7,bx.x-nx*r0,bx.y-ny*r0);g.fill();g.strokeStyle='rgba(40,26,10,.4)';g.lineWidth=Math.max(.5,L*.006);g.beginPath();for(i=-3;i<4;i++){g.moveTo(a.x+cx*tl*.1+nx*sp*i*.07,a.y+cy*tl*.1+ny*sp*i*.07);g.lineTo(a.x+cx*tl*(.7+Math.abs(i)*.06)+nx*sp*i*.27,a.y+cy*tl*(.7+Math.abs(i)*.06)+ny*sp*i*.27)}g.stroke()}
  fin(9,1,.12,1.1,.05,f2,.92);fin(9,-1,.12,1.1,.05,f2,.92);fin(23,z.roll,.07*side,1,.05,f2,.9);
  var up=P0[0].e>P0[SL].e,mid=32+roll/6.2832*64,src=160/SL,mean=dir(SL>>1);
  // light the visible half of the skin once, then bend it along the spine
  if(!wrap){wrap=document.createElement('canvas');wrap.width=160;wrap.height=32}var wx=wrap.getContext('2d');wx.setTransform(1,0,0,1,0,0);wx.clearRect(0,0,160,32);wx.drawImage(z.skin,0,mid-16,160,32,0,0,160,32);if(Math.cos(mean)<0){wx.translate(0,32);wx.scale(1,-1)}wx.drawImage(shadeC,0,0,4,32,0,0,160,32);
  for(var n=0;n<SL;n++){i=up?SL-1-n:n;a=P0[i];b=P0[i+1];if((a.e+b.e)/2<0)continue;var ang=Math.atan2(b.y-a.y,b.x-a.x),len=Math.hypot(b.x-a.x,b.y-a.y),h=Math.max(.6,hw((i+.5)/SL)*(a.k+b.k)/2),pv=P0[Math.max(0,i-1)],lap=.5+h*Math.min(.5,Math.abs(Math.sin(ang-Math.atan2(a.y-pv.y,a.x-pv.x))))*1.1;len+=lap;g.save();g.translate(a.x,a.y);g.rotate(ang);g.drawImage(wrap,i*src,0,src,32,-lap,-h,len+lap,h*2);g.restore()}
  // one smooth line around the body hides the joints between slices
  g.strokeStyle=alb?'rgba(150,110,70,.55)':'rgba(24,22,12,.6)';g.lineWidth=Math.max(1,L*.014);g.lineJoin='round';[1,-1].forEach(function(sd){g.beginPath();var on=0;for(i=0;i<=SL;i++){a=P0[i];if(a.e<0){on=0;continue}var q=dir(i)+sd*1.5708,w=hw(i/SL)*a.k-.3,x=a.x+Math.cos(q)*w,y=a.y+Math.sin(q)*w;on?g.lineTo(x,y):g.moveTo(x,y);on=1}g.stroke()});
  fin(19,-z.roll||1,.075*(.35+side),.8,.09,f1,.95)}
function stepSpray(dt){var i,q;for(i=spray.length;i--;){q=spray[i];q.z-=190*dt;q.e+=q.z*dt;q.u+=q.x*dt;q.v+=q.y*dt;if(q.e<0){if(!river.wet(q.u,q.v,0))fx.drop(q.u,q.v,.7+q.r*1.7);else if(Math.random()<.12)ring(q.u,q.v,3,.5);spray.splice(i,1)}}
  for(i=foamy.length;i--;){q=foamy[i];q.t+=dt;if(q.t>q.l){foamy.splice(i,1);continue}river.flow(q.u,q.v,F);q.u+=F.u*dt*.85;q.v+=F.v*dt*.85}}
// Lacy foam: bubbles merging into strands and holes, painted once in four versions that break up as they fade
var LACE=null;
function lace(){LACE=[0,1,2,3].map(function(k){return[.40,.49,.58].map(function(cut){var n=112,c=document.createElement('canvas'),x,y,g0,im,N=P.noise(k*71+5);c.width=c.height=n;g0=c.getContext('2d');im=g0.createImageData(n,n);
    for(y=0;y<n;y++)for(x=0;x<n;x++){var u=x/n*2-1,v=y/n*2-1,d=Math.hypot(u,v)+(N(u*2.4+9,v*2.4+9)-.5)*.7;if(d>1)continue;var a=N(u*5+20,v*5+20),b=N(u*11+7,v*11+31),e=N(u*26+3,v*26+14),w=1-Math.abs(a*.6+b*.4-.5)*3.4,q=w*.55+b*.2+e*.25+(1-d)*.32-(cut-.4)*1.5,al=S.smooth(.52,.74,q)*S.clamp((1-d)*4,0,1);
      var o=(y*n+x)*4;im.data[o]=im.data[o+1]=im.data[o+2]=236+e*19;im.data[o+3]=al*255}g0.putImageData(im,0,0);return c})})}
function drawFroth(){if(!foamy.length)return;if(!LACE)lace();foamy.forEach(function(q){var f=q.t/q.l,r=q.r*(.62+.75*Math.pow(f,.45)),x=f*2.99,k=x|0;g.save();g.translate(q.u,q.v);g.rotate(q.a);var al=(sk.night?.6:.95)*Math.min(1,(1-f)*1.7)*Math.min(1,.35+q.t*8);g.globalAlpha=al*(1-(x-k)*.6);g.drawImage(LACE[q.n][Math.min(2,k)],-r,-r,r*2,r*2);if(k<2){g.globalAlpha=al*(x-k);g.drawImage(LACE[q.n][k+1],-r,-r,r*2,r*2)}g.restore()});g.globalAlpha=1}
function drawSpray(){if(!spray.length)return;g.setTransform(DPR,0,0,DPR,0,0);var k=sc*cam.z;g.fillStyle='rgba(3,16,24,.22)';g.beginPath();spray.forEach(function(q){if(q.e<6)return;var s=toS(q.u,q.v),r=q.r*k*VS;s.x+=q.e*k*.34;s.y+=q.e*k*.3;g.moveTo(s.x+r,s.y);g.arc(s.x,s.y,r,0,7)});g.fill();
  g.fillStyle=sk.night?'rgba(205,222,255,.9)':'rgba(255,255,255,.92)';g.beginPath();spray.forEach(function(q){var s=toS(q.u,q.v),r=q.r*k*VS*(1+q.e*.012);s.y-=q.e*k*.42;g.moveTo(s.x+r,s.y);g.arc(s.x,s.y,r,0,7)});g.fill()}

/* ---------- Staying current ----------
   A phone can keep this page open for days, so an update never shows up. When you come back to it, ask the server which version is live, and
   load that one, but only between days on the water. */
var VER=(/game\.js\?v=(\d+)/.exec((document.querySelector('script[src^="game.js"]')||{}).src)||[])[1],newer=0,askedAt=0;$('ver').textContent='Version '+VER;
function freshen(){if(!newer||duel||game&&st!=='over'||document.querySelector('dialog[open]'))return;try{if(sessionStorage.ddv===String(newer))return;sessionStorage.ddv=newer}catch(e){return}location.reload()}
function checkVersion(){if(!window.fetch||document.hidden||Date.now()-askedAt<60000)return;askedAt=Date.now();
  fetch(location.pathname,{cache:'reload'}).then(function(r){return r.ok?r.text():''}).then(function(t){var m=/game\.js\?v=(\d+)/.exec(t);if(m&&+m[1]>+VER){newer=+m[1];freshen()}}).catch(function(){})}
document.addEventListener('visibilitychange',checkVersion);addEventListener('pageshow',checkVersion);

/* ---------- Loop ---------- */
var last=0,acc=0,lastBug='';
// If the device can't keep up, drop soft shadows first, then sharpness
var slowT=0,slowN=0;
function watchSpeed(dt){if(lite>1||!game||dt<=0||dt>.09)return;slowT+=dt;if(++slowN<150)return;var a=slowT/slowN;slowT=slowN=0;if(a>.027){lite++;if(lite>1)layout()}}
function step(dt){
  T+=dt;stepClear(dt);stepSky(dt);stepSpray(dt);stepMark(dt);stepBolts(dt);stepFoam(dt);stepRings(dt);stepBugs(dt);stepFish(dt);wild.step(dt,night()?.97:game?game.t/DAY:.2);
  if(!game||st==='over')return;
  game.t+=dt;stepKeys(dt);if(tiltOn&&!save.tips.tilt&&game.t>30&&st==='ready'&&coachT<=0&&!aim)tipOnce('tilt','Hard to see fish? Tilt your phone forward or back to cut the glare.',9);snd.tick(dt,night()?.95:game.t/DAY);
  if(cast){cast.t+=dt*rod.pace;tip=S.rodTip(ang,cast.to);if(cast.t>=cast.d)touchDown()}
  else if(st==='drift')stepDrift(dt);else if(st==='fight'){stepFight(dt);if(fight)swimHooked(dt)}
  else if(st==='land'&&landing&&!landing.up){stepNet(dt);if(fight)swimHooked(dt)}
  if(news.length&&coachT<=0&&(st==='ready'||st==='drift')&&!aim)coach(news.shift(),5);
  var b=bugId();if(b!==lastBug){if(lastBug&&game.t>1)coach(b==='mouse'?'Tie on the mouse. Let it swing, and don’t mend.':'Check your fly box. The hatch is changing.',b==='mouse'?8:5);lastBug=b}
  if(game.t>=DAY&&st!=='fight'&&st!=='land')endDay()}
function frame(now){
  requestAnimationFrame(frame);var dt=last?Math.min(.1,(now-last)/1000):0;last=now;
  if(turn){stepTurn(dt);return}
  if(document.querySelector('dialog[open]'))return;
  if(landing&&landing.up){acc=0;stepLanding(dt);if(landing){shake();shore.draw(g,W,H,DPR);return}}
  stepCam(dt);acc+=dt*slow;while(acc>=1/60){step(1/60);acc-=1/60;if(document.querySelector('dialog[open]')){acc=0;break}}
  stepBar(dt);
  if(game){var c=clock();if($('clock').textContent!==c){$('clock').textContent=c;$('day').style.transform='scaleX('+(1-Math.min(1,game.t/DAY)).toFixed(3)+')'}}
  watchSpeed(dt);draw(dt)}
var rz=0;function relayout(){aim=ptr=null;touches={};layout();clearTimeout(rz);rz=setTimeout(function(){scrollTo(0,0);layout()},250)}
addEventListener('resize',relayout);addEventListener('orientationchange',relayout);
document.addEventListener('visibilitychange',function(){last=0;mainDown=false;snd.pause(document.hidden||turn||!game)});
if(standalone)root.classList.add('app');
if(window.visualViewport)visualViewport.addEventListener('resize',function(){if(cv.width!==Math.round(W*DPR)||(side90?innerHeight!==W||innerWidth!==H:innerWidth!==W||innerHeight!==H))relayout()});
addEventListener('pageshow',function(){[60,500,1200].forEach(function(t){setTimeout(function(){if(side90?innerHeight!==W||innerWidth!==H:innerWidth!==W||innerHeight!==H)relayout()},t)})});
$('hFly').innerHTML=A.fly('adams');
layout();openRun(S.hash('drift'+today()),S.seasonOf(new Date()));homeNote();draw(0);if(duel)$('dDuel').showModal();else if(phone()&&!standalone&&save.noInstall!==2)openInstall();requestAnimationFrame(frame);
// Tie the flies while nobody's waiting, so the box opens at once
(function warm(L){if(!L.length){if(!LACE)setTimeout(lace,200);return}setTimeout(function(){var k=L.shift();A.fly(k[0],k[1]);warm(L)},140)})(S.FLIES.concat(S.NYMPHS).map(function(f){return[f.id]}).concat(Object.keys(S.BUGS).map(function(k){return[k,true]})));
if(document.fonts)document.fonts.load('700 16px "National Park"');
if(/[?&]debug\b/.test(location.search))window.__dd={get bugs(){return bugs},fx:fx,get bolts(){return bolts},get lost(){return lost},lose:lose,land:land,refuse:refuse,spook:spook,bed:bed,hand:setHand,walk:walk,get aim(){return aim},get held(){return mainDown},get landing(){return landing},shore:shore,frame:function(dt){if(landing&&landing.up){stepLanding(dt);if(landing){shore.draw(g,W,H,DPR);return}}stepCam(dt);step(dt);draw(dt)},hook:function(o){var f=o.id!==undefined?fish.filter(function(q){return q.id===o.id})[0]:fish[0];for(var k in o)f[k]=o[k];line=line||S.makeLine(tip,{u:f.x,v:f.y},0,Math.random);st='drift';f.state='take';f.tt=0;strike();return fight},bug:bugId,get plan(){return plan},camstep:stepCam,at:function(x){game.t=x*DAY;stepSky(0)},weather:function(k){var n=sky.now;sky.now=function(){return k}},cam:cam,get level(){return level},get bold(){return bold},get air(){return air},steer:steer,away:awayDir,get slow(){return slow},night:function(id){startDay(false,id,'night')},duel:duelLink,save:save,get s(){return{st:st,fish:fish,river:river,ang:ang,line:line,fight:fight,game:game,season:season}},toS:toS,step:step,cast:doCast,rise:rise,start:function(id,sea){startDay(false,id,sea)},reach:function(r){reach=r;ui()},rod:takeRod,rack:openRack,fly:function(f){fly=f;ui()},nymph:function(n,d){nymph=n;if(d!==undefined)drop=d;ui()},get rig(){return{on:rig(),dip:dip,snag:snag,sunk:line?sunk():0,tick:T-tickAt}},box:openBox,strike:strike,mend:doMend,hold:function(h){mainDown=h},open:openRun,draw:draw,ui:ui,snd:snd,wild:wild,get hint(){return hint},tilt:tilted,get clear(){return clear},get listening(){return listening},
  // for make-thumbs.py: the scenery alone, cropped the way the game frames it
  thumb:function(id,sea){var o=S.stretch(S.riverById(id),0),R=S.makeRiver(S.hash(id+':0'),o),w=o.creek?540:620,h=w*222/320,k=960/w,c=document.createElement('canvas'),x;c.width=960;c.height=666;x=c.getContext('2d');if(o.pic)k=960/(w=o.pic[2]);x.setTransform(k,0,0,k,-(o.pic?o.pic[0]:o.creek?500:440)*k,-(o.pic?o.pic[1]:o.creek?o.far-190:Math.max(0,o.far-185))*k);window.Scene.paint(x,{river:R,look:tint(LOOK[sea],o.water),season:sea,place:o,pp:k});return c.toDataURL('image/png')}};
})();
