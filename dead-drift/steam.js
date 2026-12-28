/* Dead Drift: steam off the hot springs, and the one small geyser beside the Firehole. Only drawing, in river units, seen from straight above.
   A geyser is a big moment, so it leaves a mark in three places: the geyser itself, the light (a dimming while it gathers, a glow off the white water)
   and the ground (wet sinter that dries). It has three parts too: the pool swells and spits, it goes up in surges, and it drains back in its own steam. */
(function(root){
'use strict';
var S=root.Sim,R=Math.random,puffs=[];
function rnd(a,b){return a+R()*(b-a)}
// Three soft, lopsided puffs, painted once
function puff(k){if(puffs[k])return puffs[k];var c=document.createElement('canvas'),x=c.getContext('2d'),q=S.rng(90+k*7),i;c.width=c.height=96;
  for(i=0;i<34;i++){var a=q()*6.283,d=Math.sqrt(q())*28,r=8+q()*14,u=48+Math.cos(a)*d,v=48+Math.sin(a)*d,g=x.createRadialGradient(u,v,0,u,v,r);g.addColorStop(0,'rgba(255,255,255,.20)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,96,96)}return puffs[k]=c}
function blot(g,q,a){g.globalAlpha=a;g.save();g.translate(q.u,q.v);g.rotate(q.a);g.drawImage(puff(q.k),-q.r,-q.r,q.r*2,q.r*2);g.restore()}

function make(o){ // o.calm, o.lite(), o.fx (fx.js), o.busy(): a trout is on, so it waits, o.say(k, u, v): the sound of it, o.stir(u, v): what's nearby looks up
  var vents=[],P=[],drops=[],wet=[],ge=null,T=0,wind=0,cold=0;
  function reset(L,season){vents=(L||[]).map(function(q){return{u:q.u,v:q.v,r:q.r,geyser:q.geyser,due:0}});P=[];drops=[];wet=[];T=rnd(0,60);cold=season==='winter'?1:season==='summer'||season==='night'?0:.45;ge=null;
    vents.forEach(function(q){if(q.geyser)ge={q:q,st:'rest',t:rnd(35,80),d:0,k:0,surge:0};if(o.calm)for(var i=0;i<3;i++){waft(q,1);var z=P[P.length-1];z.t=z.l*.4;z.r=z.r1*.6}});if(!o.calm)for(var j=0;j<240;j++)step(1/30,1)}
  function waft(q,k){var a=R()*6.283,d=Math.sqrt(R())*q.r*.6,big=(q.geyser?9:q.r*.46)*k;P.push({u:q.u+Math.cos(a)*d,v:q.v+Math.sin(a)*d,r:big*.5,r1:big*rnd(1.5,2.4),a:R()*6,s:rnd(-.2,.2),t:0,l:rnd(3.4,6),al:rnd(.5,1)*(q.geyser&&k<1.2?.5:1),k:R()*3|0,w:rnd(.7,1.2)})}
  function step(dt,quiet){var i,q;if(!vents.length||o.calm)return;T+=dt;wind=Math.sin(T*.11)*.8+Math.sin(T*.037+2)*.7; // the wind leans it upstream, then down
    if(o.lite()<2)vents.forEach(function(v){v.due-=dt*(1+cold*.7);if(v.due<0){v.due+=v.geyser?.9:20/v.r*(o.lite()?1.8:1);waft(v,1)}});
    for(i=P.length;i--;){q=P[i];q.t+=dt;if(q.t>q.l){P.splice(i,1);continue}q.r+=(q.r1-q.r)*dt*.55;q.u+=(11*wind+5)*q.w*dt*Math.min(1,.3+q.t*.4);q.v+=(-2+3*Math.sin(T*.07+1))*q.w*dt;q.a+=q.s*dt}
    for(i=drops.length;i--;){q=drops[i];q.t+=dt;q.u+=q.x*dt;q.v+=q.y*dt;q.z+=q.vz*dt;q.vz-=150*dt;if(q.z<0){if(R()<.6)soak(q.u,q.v,rnd(1,2.6));drops.splice(i,1)}}
    for(i=wet.length;i--;)if((wet[i].t+=dt)>wet[i].l)wet.splice(i,1);
    if(ge&&!quiet)stepGeyser(dt)}
  function stepGeyser(dt){var q=ge.q,i;ge.t-=dt;ge.k+=((ge.st==='blow'?1:0)-ge.k)*Math.min(1,dt*(ge.st==='blow'?7:1.3));
    if(ge.st==='rest'){if(ge.t<0){if(o.busy()){ge.t=6;return}ge.st='warn';ge.t=ge.d=2.6;o.say('warn',q.u,q.v)}}
    else if(ge.st==='warn'){o.fx.dim(.12*(1-ge.t/ge.d),q.u,q.v);if(R()<dt*(3+9*(1-ge.t/ge.d)))spit(1,14,26);if(ge.t<0){ge.st='blow';ge.t=ge.d=rnd(5,8);ge.surge=0;o.say('blow',q.u,q.v);o.stir(q.u,q.v)}}
    else if(ge.st==='blow'){ge.surge-=dt;if(ge.surge<0){var k=Math.min(1,.45+ge.t/ge.d*.75);ge.surge=rnd(.45,.85);ge.hit=k;o.fx.bloom(q.u,q.v,.55*k,[244,250,252],.8);spit(o.lite()?9:26*k|0,34+44*k,64+36*k);waft(q,3.6*k);waft(q,2.8*k);for(i=0;i<4;i++)soak(q.u+rnd(-40,46),q.v+rnd(-34,40),rnd(9,20))}ge.hit*=1-dt*1.7;if(ge.t<0){ge.st='drain';ge.t=ge.d=3.4}}
    else{if(R()<dt*4*(ge.t/ge.d))spit(1,10,22);if(R()<dt*3)waft(q,1.5);if(ge.t<0){ge.st='rest';ge.t=rnd(90,190)}}}
  function soak(u,v,r){if(wet.length>150)wet.shift();wet.push({u:u,v:v,r:r,a:R()*6,k:R()*3|0,t:0,l:rnd(11,20)})}
  function spit(n,far,up){for(var i=0;i<n;i++){var a=R()*6.283,s=far*Math.sqrt(R());drops.push({u:ge.q.u,v:ge.q.v,x:Math.cos(a)*s+7*wind,y:Math.sin(a)*s*.9,z:1,vz:up*rnd(.6,1.1),t:0,r:rnd(.8,2)})}}
  // look: sky.js's light. Everything floats above the ground, so its shadow falls down and to the right
  function draw(g,look){var i,q,night=look.night;if(!vents.length)return;
    if(wet.length){g.fillStyle=night?'#2a3038':'#7d6c52';for(i=0;i<wet.length;i++){q=wet[i];g.globalAlpha=(q.r>5?.16:.34)*Math.min(1,q.t*5)*(1-q.t/q.l);g.beginPath();g.ellipse(q.u,q.v,q.r,q.r*.74,q.a,0,7);g.fill()}} // damp sinter goes tan, then dries white
    if(ge&&(ge.st!=='rest'||ge.k>.02)){var v=ge.q,w=ge.st==='warn'?1-ge.t/ge.d:0,h=ge.k*(.55+.6*(ge.hit||0));
      if(w>0||ge.st==='drain'){var b=ge.st==='drain'?ge.t/ge.d*.6:w;g.globalAlpha=.75*b;g.fillStyle=night?'#8fa6c4':'#cfe6ea';g.beginPath();g.ellipse(v.u,v.v,v.r*(.32+.34*b+.07*Math.sin(T*17)*b),v.r*(.27+.28*b+.06*Math.sin(T*21+1)*b),0,0,7);g.fill()}
      if(h>.03){ // looking down the throat of it: a ragged white head that swells with every surge
        g.globalAlpha=.2*h;g.fillStyle='#10242a';g.beginPath();g.ellipse(v.u+16*h,v.v+18*h,44*h,38*h,0,0,7);g.fill();
        for(i=0;i<26;i++){var f1=i/26,a=i*2.4+Math.sin(T*3+i)*.35,d=v.r*2.9*h*Math.sqrt(1-f1)*(.8+.3*Math.sin(T*8+i*1.9));blot(g,{u:v.u+Math.cos(a)*d-f1*4,v:v.v+Math.sin(a)*d*.92-f1*4,a:a+T*.6,k:i%3,r:v.r*h*(1.5+.35*Math.sin(T*11+i*2.7))},night?.42:.9)}
        g.fillStyle=night?'#d5e0f2':'#ffffff';for(i=0;i<34;i++){a=i*2.4+T*.5;f1=(T*1.7+i*.31)%1;d=v.r*h*(.4+3*f1);g.globalAlpha=.95*(1-f1)*Math.min(1,h*1.5);g.beginPath();g.arc(v.u+Math.cos(a)*d-3,v.v+Math.sin(a)*d*.92-3,(3.6-2.2*f1)*(.7+.3*Math.sin(i*3)),0,7);g.fill()}}}
    if(drops.length){g.fillStyle='#13262b';g.globalAlpha=.2;for(i=0;i<drops.length;i++){q=drops[i];g.beginPath();g.arc(q.u+q.z*.42,q.v+q.z*.48,q.r,0,7);g.fill()}
      g.fillStyle=night?'#b9c8e2':'#f7fcfd';g.globalAlpha=.9;for(i=0;i<drops.length;i++){q=drops[i];g.beginPath();g.arc(q.u,q.v,q.r*(1+q.z/60),0,7);g.fill()}}
    var most=(night?.30:.62)*(1+.35*cold+.3*(look.low||0));for(i=0;i<P.length;i++){q=P[i];var f=q.t/q.l;blot(g,q,most*q.al*Math.min(1,q.t*1.3)*Math.pow(1-f,1.2))}g.globalAlpha=1}
  return{reset:reset,step:step,draw:draw,blow:function(){if(ge){ge.st='rest';ge.t=0}},get s(){return{puffs:P,drops:drops,geyser:ge,vents:vents}}}}
// for the river-picker pictures: a breath of steam that doesn't move
function still(g,vents){var r=S.rng(31);(vents||[]).forEach(function(v){for(var i=0;i<(v.geyser?3:7);i++)blot(g,{u:v.u+(r()-.2)*v.r*1.5,v:v.v+(r()-.6)*v.r,a:r()*6,k:i%3,r:Math.max(16,v.r*.5)*(.7+r()*.7)},.42)});g.globalAlpha=1}
root.Steam={make:make,still:still};
})(this);
