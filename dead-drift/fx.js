/* Dead Drift: what big moments leave behind. A hook set, a leap, a break-off and a fish in the net each mark three things:
     the subject   the trout or the angler himself, which game.js, trout.js and angler.js draw
     the light     the river dims a little while something's about to happen, blooms when it does, and glitters on the broken water after
     the ground    silt kicked up off the bottom drifts away on the current, and splashed rock and bank stay dark until they dry
   Only drawing. Sizes are river units; k is how big a moment it is, about .4 for a small trout to 1.5 for a giant. */
(function(root){
'use strict';
var S=root.Sim,R=Math.random;
function canvas(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c}
function rgba(c,a){return'rgba('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+','+a+')'}

function make(o){ // o.calm, o.lite()
  var lights=[],sparks=[],silt=[],wet=[],hush={k:0,to:0,u:0,v:0,dip:0},soft={},shade=null,F={u:0,v:0};
  function glow(c){var key=c.join();if(soft[key])return soft[key];var s=canvas(64,64),x=s.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,rgba(c,1));g.addColorStop(.3,rgba(c,.52));g.addColorStop(.65,rgba(c,.14));g.addColorStop(1,rgba(c,0));x.fillStyle=g;x.fillRect(0,0,64,64);return soft[key]=s}
  function cloud(c){var key='s'+c.join();if(soft[key])return soft[key];var s=canvas(96,96),x=s.getContext('2d'),q=S.rng(12),i;
    for(i=0;i<30;i++){var a=q()*6.283,d=Math.sqrt(q())*27,r=9+q()*13,u=48+Math.cos(a)*d,v=48+Math.sin(a)*d,g=x.createRadialGradient(u,v,0,u,v,r);g.addColorStop(0,rgba(c,.24));g.addColorStop(1,rgba(c,0));x.fillStyle=g;x.fillRect(0,0,96,96)}return soft[key]=s}

  /* ---- The light ---- */
  // held down while something's about to happen: call every step with how far (0 lets it back up)
  function hold(k,u,v){hush.to=o.calm?0:k;if(k&&u!==undefined){hush.u=u;hush.v=v}}
  function dim(k,u,v){if(o.calm)return;hush.dip=Math.max(hush.dip,k);hush.u=u;hush.v=v} // a shadow that passes by itself
  // col: the light there is to catch, strong: how much of it (sun, cloud, moon)
  function bloom(u,v,k,col,strong){if(o.lite()>1)return;var i,n=o.calm?0:Math.round((o.lite()?5:12)*Math.min(1.3,k));if(lights.length>4)lights.shift();lights.push({u:u,v:v,k:k,c:col,s:strong*(o.calm?.4:1),t:0,l:.75+.35*k});
    for(i=0;i<n;i++){var a=R()*6.283,d=Math.sqrt(R())*(22+44*k);sparks.push({u:u+Math.cos(a)*d,v:v+Math.sin(a)*d*.86,t:-.08-R()*1.5,l:.3+R()*.4,r:(2+R()*2.6)*Math.sqrt(k),c:col,s:strong})}}

  /* ---- The ground ---- */
  function kick(u,v,r,col){if(o.lite()>1)return;var n=o.lite()||o.calm?2:5,i;for(i=0;i<n;i++){var a=R()*6.283,d=i?r*(.25+R()*.5):0;silt.push({u:u,v:v,x:Math.cos(a)*d,y:Math.sin(a)*d*.8,r:r*(i?.35+R()*.4:.7),a:a,c:col,t:0,l:3.4+R()*2.6})}while(silt.length>40)silt.shift()}
  function drop(u,v,r){if(wet.length>220)wet.shift();wet.push({u:u,v:v,r:r,a:R()*3,t:0,l:9+R()*7})}
  // a sheet of water thrown over whatever's dry nearby: the near face of boulders, and the bank
  function soak(u,v,k,river){var reach=34+62*k,i,j,a,d;
    river.rocks.forEach(function(q){d=Math.hypot(q.u-u,q.v-v);if(d>q.r+reach)return;a=Math.atan2(v-q.v,u-q.u);var n=Math.round((5+q.r*.3)*k*(1.25-(d-q.r)/reach));for(j=0;j<n;j++){var b=a+(R()-.5)*1.9,e=q.r*(.95-R()*R()*.75);drop(q.u+Math.cos(b)*e,q.v+Math.sin(b)*e*.92,1.6+R()*3.4*Math.sqrt(k))}});
    for(i=0;i<40*k;i++){a=R()*6.283;d=reach*(.4+R()*.7);var x=u+Math.cos(a)*d,y=v+Math.sin(a)*d;if(!river.wet(x,y,0)&&river.wet(x,y,-22))drop(x,y,.8+R()*2.2)}}

  function step(dt,river){var i,q;hush.k+=(hush.to-hush.k)*Math.min(1,dt*(hush.to>hush.k?9:3.5));hush.dip=Math.max(0,hush.dip-dt*.62);
    for(i=lights.length;i--;)if((lights[i].t+=dt)>lights[i].l)lights.splice(i,1);
    for(i=sparks.length;i--;){q=sparks[i];q.t+=dt;river.flow(q.u,q.v,F);q.u+=F.u*dt*.85;q.v+=F.v*dt*.85;if(q.t>q.l)sparks.splice(i,1)}
    for(i=silt.length;i--;){q=silt[i];q.t+=dt;river.flow(q.u,q.v,F);q.u+=F.u*dt*.42;q.v+=F.v*dt*.42;if(q.t>q.l)silt.splice(i,1)} // slower than the surface: it's down on the bottom
    for(i=wet.length;i--;)if((wet[i].t+=dt)>wet[i].l)wet.splice(i,1)}

  /* Under the water and the trout. clear: how well the glasses see the bottom */
  function under(g,clear,night){var i,q,f;
    for(i=0;i<silt.length;i++){q=silt[i];f=q.t/q.l;var out=1-Math.pow(1-Math.min(1,q.t/1.1),3),r=q.r*(.35+.95*out+.5*f);g.globalAlpha=Math.min(1,q.t*9)*Math.pow(1-f,1.3)*(night?.4:.62+.38*clear);g.save();g.translate(q.u+q.x*out*1.5,q.v+q.y*out*1.5);g.rotate(q.a);g.drawImage(cloud(q.c),-r,-r,r*2,r*2);g.restore()}
    if(wet.length){g.fillStyle=night?'#050a14':'#141c1e';for(i=0;i<wet.length;i++){q=wet[i];f=q.t/q.l;g.globalAlpha=.42*Math.min(1,q.t*12)*(1-f*f);g.beginPath();g.ellipse(q.u,q.v,q.r*(1-.35*f),q.r*(.78-.2*f),q.a,0,7);g.fill()}}
    g.globalAlpha=1}
  /* Over everything on the river, still in river coordinates */
  function over(g,vs){var k=Math.min(.42,hush.k+hush.dip),i,q,a,r;
    if(k>.01&&o.lite()<2){if(!shade){shade=canvas(128,128);var x=shade.getContext('2d'),d=x.createRadialGradient(64,64,0,64,64,64);d.addColorStop(0,'rgba(5,18,34,0)');d.addColorStop(.06,'rgba(5,18,34,.06)');d.addColorStop(.26,'rgba(5,18,34,.8)');d.addColorStop(1,'rgba(5,18,34,1)');x.fillStyle=d;x.fillRect(0,0,128,128)}
      g.globalAlpha=k;g.drawImage(shade,hush.u-1500,hush.v-1100,3000,2200)}
    if(lights.length||sparks.length){g.globalCompositeOperation='lighter';
      lights.forEach(function(q){a=q.t<.07?q.t/.07:Math.pow(1-(q.t-.07)/(q.l-.07),2.2);r=(62+120*q.k)*(.72+.5*q.t/q.l);g.globalAlpha=Math.min(.6,.40*q.s*a*Math.sqrt(q.k));g.drawImage(glow(q.c),q.u-r,q.v-r*.86,r*2,r*1.72)});
      for(i=0;i<sparks.length;i++){q=sparks[i];if(q.t<0)continue;a=Math.sin(q.t/q.l*3.1416);r=q.r*a*vs;g.globalAlpha=a*Math.min(1,q.s);g.fillStyle=rgba(q.c,1);var m=r*.16;g.beginPath();g.moveTo(q.u-r,q.v);g.lineTo(q.u-m,q.v-m);g.lineTo(q.u,q.v-r*.8);g.lineTo(q.u+m,q.v-m);g.lineTo(q.u+r,q.v);g.lineTo(q.u+m,q.v+m);g.lineTo(q.u,q.v+r*.8);g.lineTo(q.u-m,q.v+m);g.fill()}
      g.globalCompositeOperation='source-over'}
    g.globalAlpha=1}
  return{hold:hold,dim:dim,bloom:bloom,kick:kick,drop:drop,soak:soak,step:step,under:under,over:over,clear:function(){lights=[];sparks=[];silt=[];wet=[];hush.k=hush.to=hush.dip=0},get s(){return{lights:lights,sparks:sparks,silt:silt,wet:wet,hush:hush}}}}
root.Fx={make:make};
})(this);
