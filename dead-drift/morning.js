/* Dead Drift: first sun in a deep canyon. The creek starts the day in the shade of its own walls. Then the sun finds the low places in the rim and
   comes through in shafts, the line of light climbs back across the water to the foot of the cliff, and it's just morning.
   Only drawing, in river units. Three parts: blue shade and mist, the shafts, then full sun with the dew drying off. It leaves a mark on the light,
   on the ground (dew that glitters where the sun first touches it), and on whoever's standing there, when a broad-tailed hummingbird comes down the shaft
   to have a look at him. */
(function(root){
'use strict';
var S=root.Sim,R=Math.random,MW=200,MH=86,SL=.78,FROM=.022,TO=.175; // SL: how far downstream the sun leans for each unit across. FROM, TO: share of the day
function rnd(a,b){return a+R()*(b-a)}
function canvas(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c}
function ease(t){t=S.clamp(t,0,1);return t*t*(3-2*t)}

function make(o){ // o.calm: hold still, o.lite(): how much to leave out, o.say(u,v): its wings, o.glow(u,v): the light when it arrives
  var on=false,river=null,rim=null,shade=null,haze=null,key='',lit=1,p=1,strong=1,dew=[],bird=null,came=false,summer=false,T=0,who=null;
  function reset(e){on=!!e.on;river=e.river;key='';dew=[];bird=null;came=false;who=e.ang;summer=e.season==='summer'||e.season==='spring';T=0;p=1;lit=1;if(!on)return;
    var r=S.rng(river.seed^0x3a71),N=root.Fish.noise(river.seed+61),i,j,s,at=e.ang.u-SL*e.ang.v;
    // how high the rim stands along the canyon. The lowest notch lets the first shaft down where you're standing
    var low=[[at+4,40,.74],[at-205,26,.52],[at-330,17,.40],[at+176,22,.55],[at+300,34,.44],[at+470,24,.5],[at-520,30,.5],[at+640,26,.45]];
    rim=new Float32Array(2000);for(i=0;i<2000;i++){s=i-520;var h=.86+(N(s*.012+9,3)-.5)*.34+(N(s*.075+2,7)-.5)*.16+(N(s*.26+5,1)-.5)*.10;low.forEach(function(q){var d=(s-q[0])/q[1];h-=q[2]*Math.exp(-d*d*d*d)});rim[i]=Math.max(.13,h)}
    shade=canvas(MW,MH);haze=canvas(MW,MH);
    for(i=0;i<150;i++){var u=r()*S.U,sd=r()<.3?-1:1,v=sd<0?river.far(u)-3-r()*14:river.near(u)+8+Math.pow(r(),.8)*(S.V-river.near(u)-10);dew.push({u:u,v:v,r:1.5+r()*2.2,p:r()*6.3,t:-1})}}
  function height(s){return rim[S.clamp(Math.round(s+520),0,1999)]}
  // 0 in the wall's shade, 1 in the sun
  function sunAt(u,v){return S.smooth(-.055,.055,lit*(v+150)/640-height(u-SL*v))}
  function step(dt,t,sun,calmly){if(!on)return;T+=dt;var q=S.clamp((t-FROM)/(TO-FROM),0,1);p=q;lit=.12+2.2*Math.pow(q,1.2)+5*Math.pow(q,5);strong=sun;
    if(q<1)paint();
    if(q>0)dew.forEach(function(d){if(d.t<0){if(sunAt(d.u,d.v)>.5)d.t=0}else d.t+=dt});
    if(!came&&summer&&q>.22&&q<.8&&sun>.5&&calmly&&sunAt(who.u,who.v)>.6){came=true;arrive()}
    if(bird)fly(dt,calmly)}
  function paint(){var k=Math.round(lit*180)+','+Math.round(strong*20);if(k===key)return;key=k;
    var a=shade.getContext('2d'),b=haze.getContext('2d'),A=a.createImageData(MW,MH),B=b.createImageData(MW,MH),x,y,i=0,left=0;
    for(y=0;y<MH;y++){var v=(y+.5)*S.V/MH,m=lit*(v+150)/640,s0=-SL*v;for(x=0;x<MW;x++,i+=4){var s=(x+.5)*S.U/MW+s0,h=height(s),l=S.smooth(-.055,.055,m-h);left+=l;
      A.data[i]=66;A.data[i+1]=92;A.data[i+2]=146;A.data[i+3]=255*(1-l*strong);
      // the shaft itself hangs in the damp air, brightest up by the rim where it comes in
      B.data[i]=255;B.data[i+1]=226;B.data[i+2]=164;B.data[i+3]=l*(150+105*(1-v/S.V))*(.72+.28*Math.sin(s*.21)*Math.sin(s*.083+1))}}
    a.putImageData(A,0,0);b.putImageData(B,0,0);haze.full=left/(MW*MH)}

  /* ---- The bird ---- */
  function arrive(){var u=who.u,v=who.v;bird={st:'wait',t:0,u:u-SL*330-60,v:v-390,z:120,h:.9,k:0,n:0,hold:0,fan:0,fl:0,a:0,sx:0,sy:0,px:0,py:0};o.say(u,v)}
  // the places it stops to look, around his hat: [across, up the picture, how long]
  var STOPS=[[-38,-24,1.6],[-27,-45,1.1],[27,-37,1.7],[42,-3,1.1],[20,29,1.4],[36,-24,1.0],[-40,-14,1.7]];
  function go(st){bird.st=st;bird.t=0;bird.px=bird.u;bird.py=bird.v;bird.pz=bird.z}
  function fly(dt,calmly){var b=bird,q,f,tu,tv;b.t+=dt;b.a+=dt;b.fl=Math.max(0,b.fl-dt*1.5);
    if(!calmly&&(b.st==='look'||b.st==='dart'||b.st==='in')){go('up')}
    if(b.st==='wait'){if(b.t>.9)go('in')}
    else if(b.st==='in'){f=ease(b.t/1.25);q=STOPS[0];tu=who.u+q[0];tv=who.v+q[1];b.u=S.lerp(b.px,tu,f)+Math.sin(f*3.14)*26;b.v=S.lerp(b.py,tv,f);b.z=S.lerp(b.pz,13,f);b.h=Math.atan2(tv-b.py,tu-b.px);b.fan=S.smooth(.62,.95,f); // it brakes with its tail spread
      if(b.t>=1.25){b.n=0;b.hold=q[2];go('look');b.fl=1;o.glow(b.u,b.v);o.say(b.u,b.v)}}
    else if(b.st==='look'){q=STOPS[b.n];tu=who.u+q[0]+(o.calm?0:Math.sin(b.a*2.3)*2.2);tv=who.v+q[1]+(o.calm?0:Math.sin(b.a*3.1+1)*1.8);b.u+=(tu-b.u)*Math.min(1,dt*7);b.v+=(tv-b.v)*Math.min(1,dt*7);b.z=13+(o.calm?0:Math.sin(b.a*1.7)*2);turn(Math.atan2(who.v-b.v,who.u-b.u),dt*8);b.fan+=(0-b.fan)*Math.min(1,dt*3);
      if(b.t>b.hold){if(++b.n>=STOPS.length||p>=1){b.n=0;go('up')}else{b.hold=STOPS[b.n][2];go('dart')}}}
    else if(b.st==='dart'){ // a small lean back, then it's somewhere else
      q=STOPS[b.n];tu=who.u+q[0];tv=who.v+q[1];f=o.calm?ease(b.t/.9):ease((b.t-.10)/.30);var back=o.calm?0:Math.sin(Math.min(1,b.t/.10)*3.14)*2.5,an=Math.atan2(tv-b.py,tu-b.px),bow=Math.sin(f*3.14)*9;b.u=S.lerp(b.px,tu,f)-Math.cos(an)*back+Math.sin(an)*bow;b.v=S.lerp(b.py,tv,f)-Math.sin(an)*back-Math.cos(an)*bow;turn(Math.atan2(who.v-b.v,who.u-b.u),dt*10);b.fan=Math.sin(f*3.14)*.8;
      if(b.t>=(o.calm?.9:.42)){go('look');if(b.n===2||b.n===4||b.n===6)b.fl=1}}
    else if(b.st==='up'){ // it rises, hangs there a second, and it's gone back up the light
      f=ease(b.t/.8);b.z=S.lerp(b.pz,34,f);b.v=b.py-8*f;turn(-2.3,dt*5);if(b.t>1.35){go('gone');o.say(b.u,b.v)}}
    else{f=b.t/1.3;f=f*f;b.u=b.px-(SL*420+90)*f;b.v=b.py-520*f;b.z=b.pz+90*f;b.h=Math.atan2(-520,-(SL*420+90));if(b.t>1.3)bird=null}}
  function turn(to,k){var d=Math.atan2(Math.sin(to-bird.h),Math.cos(to-bird.h));bird.h+=d*Math.min(1,k)}
  function drawBird(g){var b=bird,k=1.18+b.z*.006,j,s,i;if(b.st==='wait')return;
    g.save();g.translate(b.u+b.z*.62,b.v+b.z*.72);g.rotate(b.h);g.scale(k,k);g.globalAlpha=.30/(1+b.z*.02);g.fillStyle='#0a1a24';g.beginPath();g.ellipse(-.5,0,5.6,2,0,0,7);g.fill();g.beginPath();g.ellipse(.6,0,2.2,7.6,0,0,7);g.globalAlpha*=.6;g.fill();g.restore();
    g.save();g.translate(b.u,b.v);g.rotate(b.h);g.scale(k,k);g.lineCap='round';
    // tail, spread when it brakes
    var w=.16+.5*b.fan;for(j=-2;j<=2;j++){g.save();g.translate(-3.2,0);g.rotate(j*w*.5);g.globalAlpha=1;g.fillStyle=j%2?'#23413a':'#33564a';g.beginPath();g.ellipse(-2.7,0,3,.75,0,0,7);g.fill();g.restore()}
    // body, bronze-green and lit from the upper left
    g.fillStyle='#26452f';g.beginPath();g.ellipse(-.4,0,4,1.95,0,0,7);g.fill();g.fillStyle='#4c8152';g.beginPath();g.ellipse(-.3,-.25,3.1,1.3,0,0,7);g.fill();g.fillStyle='rgba(206,236,150,.75)';g.beginPath();g.ellipse(-.2,-.55,1.9,.5,0,0,7);g.fill();
    // throat: dull rose until the sun catches it
    var f=ease(b.fl);g.fillStyle='rgb('+Math.round(168+87*f)+','+Math.round(24+40*f)+','+Math.round(74+46*f)+')';g.beginPath();g.ellipse(3.7,0,1.35,1.75,0,0,7);g.fill();
    g.fillStyle='#2c6646';g.beginPath();g.arc(3.3,0,1.45,0,7);g.fill();g.fillStyle='#7cc07c';g.beginPath();g.arc(3.1,-.4,.7,0,7);g.fill();g.strokeStyle='#17211f';g.lineWidth=.42;g.beginPath();g.moveTo(4.6,0);g.lineTo(8.6,0);g.stroke();
    // wings: nothing but a blur, with an edge in it now and then
    for(s=-1;s<2;s+=2){for(i=0;i<4;i++){var a=(o.calm?i*.28-.42:Math.sin(T*47+i*1.7)*.62);g.save();g.translate(1.1,s*1.2);g.rotate(s*(1.45+a));g.globalAlpha=i?.30:.6;g.fillStyle=i?'#eef0e4':'#59645c';g.beginPath();g.ellipse(4.9,0,5.2,1.35,0,0,7);g.fill();g.restore()}}
    if(f>.02){g.globalCompositeOperation='lighter';g.globalAlpha=.55*f;var q=g.createRadialGradient(4,0,0,4,0,6);q.addColorStop(0,'rgba(255,90,130,.9)');q.addColorStop(1,'rgba(255,60,110,0)');g.fillStyle=q;g.fillRect(-2,-6,12,12)}
    g.restore();g.globalAlpha=1}

  function draw(g){if(!on||!shade)return;var L=o.lite();
    if(p<1){g.imageSmoothingEnabled=true;g.globalCompositeOperation='multiply';g.globalAlpha=.74;g.drawImage(shade,0,0,S.U,S.V);g.globalCompositeOperation='source-over';
      // shafts only show against the shade, so they go as it does
      var k=strong*S.smooth(0,.12,p)*(1-S.smooth(.3,.85,haze.full||0))*.40;if(k>.01&&L<2){g.globalCompositeOperation='screen';g.globalAlpha=k;g.drawImage(haze,0,0,S.U,S.V);g.globalCompositeOperation='source-over'}}
    if(!L&&strong>.3){g.globalCompositeOperation='lighter';g.fillStyle='#fff0c4';g.beginPath();var any=0;dew.forEach(function(d){if(d.t<0||d.t>13)return;var a=Math.pow(Math.max(0,o.calm?.5:Math.sin(d.t*2.1+d.p)),5)*Math.min(1,d.t*2)*(1-d.t/13),r=d.r*(1+a)*Math.sqrt(a),m=r*.2;if(r<.4)return;any=1;g.moveTo(d.u-r,d.v);g.lineTo(d.u-m,d.v-m);g.lineTo(d.u,d.v-r);g.lineTo(d.u+m,d.v-m);g.lineTo(d.u+r,d.v);g.lineTo(d.u+m,d.v+m);g.lineTo(d.u,d.v+r);g.lineTo(d.u-m,d.v+m);g.closePath()});if(any){g.globalAlpha=.9*strong;g.fill()}g.globalCompositeOperation='source-over'}
    g.globalAlpha=1;if(bird)drawBird(g)}
  return{reset:reset,step:step,draw:draw,get bird(){return bird&&bird.st!=='wait'?bird:null},get s(){return{on:on,p:p,full:haze&&haze.full,bird:bird,came:came}}}}
root.Morning={make:make};
})(this);
