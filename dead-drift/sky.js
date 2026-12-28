/* Dead Drift: light and weather. Sun and moon, long shadows, mist, clouds' effect on color, rain and snow.
   It only draws. What the weather is, and what trout make of it, is in sim.js (makeSky, boldness). */
(function(root){
'use strict';
var S=root.Sim,R=Math.random,MW=300,MH=128,SW=350,SH=150;
function rnd(a,b){return a+R()*(b-a)}
function mix(a,b,t){return[0,1,2].map(function(i){return a[i]+(b[i]-a[i])*t})}
function rgb(c,a){return'rgba('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+','+(a===undefined?1:+a.toFixed(3))+')'}
function canvas(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c}
// Color of the light by time of day (multiplied over everything), and of the sky on the water
var LIGHT=[[0,212,206,230],[.07,255,236,212],[.17,255,248,234],[.3,255,255,255],[.68,255,255,250],[.8,255,240,214],[.9,255,216,196],[1,160,152,208]],
  SKY=[[0,238,190,190,.24],[.1,255,216,166,.17],[.22,226,236,236,.04],[.35,226,236,236,0],[.7,255,226,170,0],[.84,255,196,136,.16],[.93,255,150,150,.25],[1,176,128,196,.26]];
function at(K,t){var i=1;while(i<K.length-1&&K[i][0]<t)i++;var a=K[i-1],b=K[i],f=S.clamp((t-a[0])/(b[0]-a[0]),0,1);return a.slice(1).map(function(x,j){return x+(b[j+1]-x)*f})}

function make(o){ // o.calm: hold still, o.lite(): how much to leave out on a slow device
  var river=null,clean=false,trees=[], // clean: clear water, where low sun colors the surface less
    night=false,t=0,now={cloud:0,rain:0,snow:0},T=0,mask=null,tint=canvas(MW,MH),tintKey='',moon=null,shade=canvas(SW,SH),shadeKey='',puff=null,glints=[],drops=[],flakes=[],mist=0;
  function wetSpot(q){for(var i=0;i<12;i++){q.u=rnd(230,1150);q.v=rnd(100,560);if(river.wet(q.u,q.v,5))return q}return q}

  function reset(e){river=e.river;clean=!!e.clean;trees=e.trees||[];night=!!e.night;tintKey=shadeKey='';glints=[];drops=[];flakes=[];var x,y,i;
    // the shape of the water, soft at the edges
    mask=canvas(MW,MH);var c=mask.getContext('2d'),D=c.createImageData(MW,MH);
    for(y=0;y<MH;y++)for(x=0;x<MW;x++){i=(y*MW+x)*4;D.data[i]=D.data[i+1]=D.data[i+2]=255;D.data[i+3]=255*S.clamp(river.depth((x+.5)*S.U/MW,(y+.5)*S.V/MH)*6,0,1)}c.putImageData(D,0,0);
    if(night){moon=canvas(MW,MH);c=moon.getContext('2d');c.drawImage(mask,0,0);c.globalCompositeOperation='source-in';c.save();c.translate(MW*.47,MH*.47);c.scale(1.5,1);var g=c.createRadialGradient(0,0,0,0,0,62);g.addColorStop(0,'rgba(190,214,255,.62)');g.addColorStop(.4,'rgba(130,166,230,.34)');g.addColorStop(1,'rgba(60,90,160,0)');c.fillStyle=g;c.fillRect(-MW,-MH,MW*2,MH*2);c.restore()}
    for(i=0;i<34;i++)glints.push(glint({},1))}
  function glint(q,any){if(night){for(var i=0;i<20;i++){wetSpot(q);if(R()<Math.exp(-Math.pow((q.u-658)/130,2)))break}}else wetSpot(q);q.l=rnd(.3,.8);q.t=any?-R()*2:-R()*1.2;q.s=rnd(3,6.5);return q}

  function step(dt,tt,w){t=tt;now=w;if(!river)return;T+=dt;var F={u:0,v:0};
    glints.forEach(function(q){q.t+=dt;if(q.t>q.l)glint(q)});
    var want=Math.round(120*(now.rain||0)/(o.lite()?2:1));while(drops.length<want)drops.push(wetSpot({t:-R()*.5}));if(drops.length>want)drops.length=want;
    drops.forEach(function(q){q.t+=dt;if(q.t>.42){wetSpot(q);q.t=-R()*.12}});
    want=Math.round(150*(now.snow||0));while(flakes.length<want)flakes.push({u:R()*S.U,v:R()*S.V,z:rnd(.7,2.1),p:R()*9});if(flakes.length>want)flakes.length=want;
    flakes.forEach(function(q){q.v+=(18+q.z*16)*dt;q.u+=(14+Math.sin(T*1.4+q.p)*14)*dt;if(q.v>S.V){q.v=-5;q.u=R()*S.U}if(q.u>S.U)q.u-=S.U});
    mist=night?.34:Math.max((1-S.smooth(.05,.23,t))*(1-.5*now.cloud),0)}
  function sun(){return night?0:1-S.smooth(.42,.75,now.cloud)}                                    // 1 in full sun
  function low(){return night?0:Math.max(1-S.smooth(.04,.26,t),S.smooth(.7,.93,t))}                // 1 when the sun's on the horizon

  /* On the water, under the fish: the sky's color */
  function reflect(g,glare){if(night){g.globalAlpha=.9;g.drawImage(moon,0,0,S.U,S.V);g.globalAlpha=1;return}
    var k=at(SKY,t),c=k.slice(0,3),a=k[3]*(1-now.cloud*.8),gr=S.smooth(.4,.8,now.cloud)*.2;if(gr>a*.6){c=mix(c,[186,200,208],gr/(gr+a+.001));a=Math.max(a,gr)}a*=.12+.95*glare; // polarized glasses cut it
    if(a<.02)return;
    var key=c.map(function(x){return x>>2}).join();if(key!==tintKey){tintKey=key;var x=tint.getContext('2d');x.globalCompositeOperation='copy';x.drawImage(mask,0,0);x.globalCompositeOperation='source-in';var am=t<.5,L=x.createLinearGradient(am?0:MW,0,am?MW:0,0);L.addColorStop(0,rgb(c));L.addColorStop(1,rgb(c,.4));x.fillStyle=L;x.fillRect(0,0,MW,MH)}
    g.globalAlpha=Math.min(1,a*1.35);g.drawImage(tint,0,0,S.U,S.V);g.globalAlpha=1}

  /* On the surface: sun glints or moonlight (unless water.js already drew them), and raindrops */
  function surface(g,vs,gl){var k=night?1:sun()*(.45+.55*low()),i,q,a;
    if(k>.05&&!o.calm&&!gl){g.lineCap='round';g.lineWidth=1.1*vs;g.strokeStyle=night?'#dbe8ff':low()>.4?'#ffe2a8':'#fff';glints.forEach(function(q){if(q.t<0)return;a=Math.sin(q.t/q.l*3.1416);var s=q.s*a*vs;g.globalAlpha=a*k*.85;g.beginPath();g.moveTo(q.u-s,q.v);g.lineTo(q.u+s,q.v);g.moveTo(q.u,q.v-s*.6);g.lineTo(q.u,q.v+s*.6);g.stroke()});g.globalAlpha=1}
    if(drops.length){g.lineWidth=1;for(var b=0;b<3;b++){g.strokeStyle='rgba(235,245,250,'+[.62,.4,.18][b]+')';g.beginPath();for(i=0;i<drops.length;i++){q=drops[i];if(q.t<0||(q.t/.421*3|0)!==b)continue;a=(1.2+q.t*15)*(.8+vs*.2);g.moveTo(q.u+a,q.v);g.ellipse(q.u,q.v,a,a*.82,0,0,6.29)}g.stroke()}}}

  /* Long shadows off the trees when the sun is low */
  function shadows(g){var k=low()*sun();if(k<.06||!trees.length)return;var am=t<.5,L=Math.round(k*12);
    if(shadeKey!==L+(am?'a':'p')){shadeKey=L+(am?'a':'p');var c=shade.getContext('2d'),q=SW/S.U,d=am?.8:-.8;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,SW,SH);c.setTransform(q,0,0,q,0,0);c.strokeStyle='#0a1c34';c.lineCap='round';
      c.fillStyle='#0a1c34';trees.forEach(function(p){var len=p.r*(.8+L/12*5.2),an=Math.atan2(.6,d);c.beginPath();c.ellipse(p.u+d*len*.62,p.v+.6*len*.62,len*.62,p.r*.62,an,0,7);c.fill();c.lineWidth=p.r*.2;c.beginPath();c.moveTo(p.u,p.v);c.lineTo(p.u+d*len*.5,p.v+.3*len);c.stroke()})}
    g.globalAlpha=.36*k;g.drawImage(shade,0,0,S.U,S.V);g.globalAlpha=1}

  /* Mist lying on the river at dawn and through the night */
  function fog(g){if(mist<.03||o.lite())return;
    if(!puff){puff=canvas(200,90);var c=puff.getContext('2d'),r=S.rng(8);for(var i=0;i<44;i++){var x=34+r()*132,y=26+r()*38,z=12+r()*18,gr=c.createRadialGradient(x,y,0,x,y,z);gr.addColorStop(0,'rgba(255,255,255,.11)');gr.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=gr;c.fillRect(0,0,200,90)}}
    var tt=o.calm?30:T;for(var j=0;j<7;j++){var u=((tt*(5+j%3*2)+j*263)%1840)-420,m=u+260,v=S.lerp(river.far(m),river.near(m),[.12,.5,.86,.3,.68,.05,.95][j]);g.globalAlpha=mist*(.6+.3*Math.sin(tt*.13+j*2));g.drawImage(puff,u,v-88,520,176)}g.globalAlpha=1}

  /* Over everything, in screen pixels. (ax,ay) is the angler, whose headlamp lights the dark. */
  var glow=canvas(64,64),glowKey='';
  function light(g,w,h,ax,ay,px){var f=now.rain||0,c,x,q,k;g.setTransform(1,0,0,1,0,0);
    if(night){k='n'+(ax/w*60|0)+','+(ay/h*60|0);if(k!==glowKey){glowKey=k;x=glow.getContext('2d');x.setTransform(1,0,0,1,0,0);x.scale(64/w,64/h);var z=Math.max(w,h);q=x.createRadialGradient(ax,ay,0,ax,ay,z);q.addColorStop(0,'rgb(250,226,186)');q.addColorStop(.05,'rgb(222,200,168)');q.addColorStop(.14,'rgb(108,120,148)');q.addColorStop(.3,'rgb(70,92,142)');q.addColorStop(1,'rgb(44,60,108)');x.fillStyle=q;x.fillRect(0,0,w,h)}
      g.globalCompositeOperation='multiply';g.drawImage(glow,0,0,w,h);g.globalCompositeOperation='source-over';return}
    c=at(LIGHT,t);c=mix(c,mix([206,214,220],c,.25),S.smooth(.35,.85,now.cloud));c=mix(c,[166,182,198],f*.75);c=mix(c,[222,230,240],(now.snow||0)*.6);
    k=low()*sun();if(k>.05){var am=t<.5,key=(am?'a':'p')+c.map(function(v){return v>>1})+(k*40|0);
      if(key!==glowKey){glowKey=key;x=glow.getContext('2d');x.setTransform(1,0,0,1,0,0);var b=[0,1,2].map(function(i){return c[i]*(1-.05*k)});
        q=x.createRadialGradient(am?0:64,0,0,am?0:64,0,62);q.addColorStop(0,rgb(mix(b,[255,232,200],.5*k)));q.addColorStop(1,rgb(b));x.fillStyle=q;x.fillRect(0,0,64,64);
}
      g.globalCompositeOperation='multiply';g.drawImage(glow,0,0,w,h);g.globalCompositeOperation='source-over'}
    else if(c[0]+c[1]+c[2]<758){g.globalCompositeOperation='multiply';g.fillStyle=rgb(c);g.fillRect(0,0,w,h)}
    g.globalCompositeOperation='source-over';
    if(f>.05&&!o.calm){g.strokeStyle='rgba(225,238,246,.34)';g.lineWidth=1.1*px;g.beginPath();for(var i=0,n=Math.round(34*f);i<n;i++){var x=R()*w,y=R()*h,l=rnd(10,24)*px;g.moveTo(x,y);g.lineTo(x-l*.22,y+l)}g.stroke()}}
  /* The parts that change slowly, painted into the river picture itself (riverView in game.js) instead of every frame */
  function bake(g,vw,glare){reflect(g,glare);if(!night)shadows(g);var k=low()*sun();if(k<.05)return;var am=t<.5,hot=am?[255,190,110]:[255,150,96],x=am?vw.u0:vw.u1,q=g.createRadialGradient(x,vw.v0,0,x,vw.v0,(vw.u1-vw.u0)*.85);q.addColorStop(0,rgb(hot,(clean?.12:.2)*k));q.addColorStop(1,rgb(hot,0));g.fillStyle=q;g.fillRect(vw.u0,vw.v0,vw.u1-vw.u0,vw.v1-vw.v0)}
  function bakeKey(){return night?'n':[Math.round(t*90),Math.round(now.cloud*16)].join()}
  function look(){return{sun:sun(),low:low(),am:t<.5?1:0,night:night?1:0,mist:mist}} // the light, for water.js
  function snow(g){if(!flakes.length)return;g.fillStyle='rgba(255,255,255,.88)';g.beginPath();flakes.forEach(function(q){g.moveTo(q.u+q.z,q.v);g.arc(q.u,q.v,q.z,0,6.29)});g.fill()}
  return{reset:reset,step:step,bake:bake,bakeKey:bakeKey,surface:surface,fog:fog,snow:snow,look:look,light:light,sun:sun,get night(){return night},get now(){return now}}}
root.Sky={make:make,light:function(t){return at(LIGHT,t)}};
})(this);
