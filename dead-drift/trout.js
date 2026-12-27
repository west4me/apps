/* Dead Drift: trout seen through the water, and the marks they leave when they come up to eat.
   It only draws and moves the drawing. Where a fish lives and what it will eat is in sim.js and game.js. */
(function(root){
'use strict';
var S=root.Sim,P=root.Fish,PI=Math.PI;
function hex(h){return Array.isArray(h)?h:[1,3,5].map(function(i){return parseInt(h.substr(i,2),16)})}
function mix(a,b,t){return[0,1,2].map(function(i){return a[i]+(b[i]-a[i])*t})}
function rgba(c,a){return'rgba('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+','+S.clamp(a,0,1).toFixed(3)+')'}

/* ---------- Color ---------- */
var BACK={brown:[52,42,20],rainbow:[28,44,36],brook:[16,32,28],cutthroat:[64,54,22],golden:[112,84,24],mccloud:[34,52,26],cutbow:[46,50,26],tiger:[50,36,16],apache:[86,76,24],gila:[92,66,24],greenback:[50,56,24],coastal:[44,48,22],dolly:[30,42,36],steelhead:[46,62,70]};
var coats={};
// back: seen from above, side: the flank that shows when it rolls, top and lip: the head out of the water
function coat(f){var k=f.sp+(f.morph==='albino'?'!':'');if(coats[k])return coats[k];
  if(f.morph==='albino')return coats[k]={back:[246,220,150],side:[255,244,222],band:[244,170,140],top:[244,212,146],lip:[255,240,214],spot:null};
  var o=P.SP[f.sp],b=o.like?P.SP[o.like]:o,rk=o.like||f.sp,red=o.red||(rk==='rainbow'?'#c9606a':null);
  return coats[k]={back:BACK[f.sp],side:hex(o.ramp[4][1]),band:red?hex(red):hex(o.ramp[3][1]),top:mix(hex(o.head||b.head),hex(o.ramp[0][1]),.45),lip:hex(o.ramp[4][1]),spot:rk==='brook'?[214,206,150]:[10,14,10]}}

/* ---------- Movement ----------
   f.m is where the drawing is: it glides after the fish's real spot, leans into turns, and flashes its side when it swings hard. */
function motion(f,dt,rate,calm){var m=f.m,tx=f.x,ty=f.y;
  if(!m||Math.abs(m.x-tx)+Math.abs(m.y-ty)>90)m=f.m={x:tx,y:ty,a:0,ph:f.ph||0,fl:0,side:1,ox:0,next:2+Math.random()*7,hold:0,h:null};
  // Between bites it slides over to pick something off the bottom, then back to its lane
  if(!calm&&f.state==='feed'&&!(f.up>0)){if(m.hold>0){m.hold-=dt;if(m.hold<=0)m.ox=0}else if((m.next-=dt)<0){m.next=5+Math.random()*9;m.hold=.55+Math.random()*.4;m.ox=(Math.random()<.5?-1:1)*(4+Math.random()*4)}}else m.ox=m.hold=0;
  var quick=f.up>.5||f.state==='take',k=1-Math.exp(-dt*(quick?14:5)),dy=(ty+m.ox-m.y)*k,want=S.clamp(-dy/dt/60,-.62,.62),da=(want-m.a)*Math.min(1,dt*8);
  m.x+=(tx-m.x)*k;m.y+=dy;m.a+=da;m.ph+=dt*(calm?.4:1)*(rate+Math.min(7,Math.abs(dy/dt)*.2));flash(m,da/dt,dt,1.1)}
// A hooked fish: turn its head toward where it's going instead of snapping there
function swing(f,h,dt,rate,calm){var m=f.m||(f.m={x:0,y:0,a:0,ph:0,fl:0,side:1,ox:0,next:5,hold:0,h:null});if(m.h===null)m.h=h;var d=Math.atan2(Math.sin(h-m.h),Math.cos(h-m.h)),da=d*Math.min(1,dt*9);m.h+=da;m.ph+=dt*rate*(calm?.4:1);flash(m,da/dt,dt,3.2);return m}
function flash(m,w,dt,full){var q=S.smooth(.45,1,Math.abs(w)/full);m.fl=Math.max(m.fl-dt*2.6,0);if(q>m.fl){m.fl+=(q-m.fl)*Math.min(1,dt*16);m.side=w>0?1:-1}}

/* ---------- The fish ---------- */
var N=13,X=new Float32Array(N),Y=new Float32Array(N),NX=new Float32Array(N),NY=new Float32Array(N),HW=new Float32Array(N);
// Bend the spine: a wave that runs from a steady head to a loose tail. The head is at -.42 of the length, the tail fan starts at .36.
function bend(L,ph,amp){var i,t;for(i=0;i<N;i++){t=i/(N-1);X[i]=L*(-.42+.78*t);Y[i]=L*amp*(.010+.078*t*t)*Math.sin(ph-t*3.3);HW[i]=L*.9*P.girth(t)*(1-.18*S.smooth(.2,.6,t))}
  HW[0]=L*.012;for(i=0;i<N;i++){var a=Math.max(0,i-1),b=Math.min(N-1,i+1),dx=X[b]-X[a],dy=Y[b]-Y[a],d=Math.hypot(dx,dy)||1;NX[i]=-dy/d;NY[i]=dx/d}}
function edge(g,sd,from,to,k,add){var st=from<to?1:-1,i,x,y,px,py;for(i=from;i!==to+st;i+=st){x=X[i]+NX[i]*sd*(HW[i]*k+add);y=Y[i]+NY[i]*sd*(HW[i]*k+add);if(i!==from)g.quadraticCurveTo(px,py,(px+x)/2,(py+y)/2);px=x;py=y}g.lineTo(px,py)}
function body(g,k,add){g.beginPath();g.moveTo(X[0]-(add||0),Y[0]);edge(g,-1,0,N-1,k,add||0);edge(g,1,N-1,0,k,add||0);g.closePath()}
function tail(g,L,ph,amp,add){var e=N-1,dx=X[e]-X[e-1],dy=Y[e]-Y[e-1]+L*amp*.03*Math.sin(ph-4),d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;var w=-HW[e]*.8-add,l=L*.165+add,s=-L*.105-add,x=X[e]-dx*L*.02,y=Y[e]-dy*L*.02;
  g.moveTo(x-dy*w,y+dx*w);g.quadraticCurveTo(x+dx*l*.5-dy*s*.6,y+dy*l*.5+dx*s*.6,x+dx*l-dy*s,y+dy*l+dx*s);g.quadraticCurveTo(x+dx*l*.72,y+dy*l*.72,x+dx*l+dy*s,y+dy*l-dx*s);g.quadraticCurveTo(x+dx*l*.5+dy*s*.6,y+dy*l*.5-dx*s*.6,x+dy*w,y-dx*w)}
// a fin swept back from station i
function fin(g,L,i,sd,len,wide){var x=X[i]+NX[i]*sd*HW[i]*.7,y=Y[i]+NY[i]*sd*HW[i]*.7,tx=NY[i],ty=-NX[i];g.moveTo(x,y);g.quadraticCurveTo(x+NX[i]*sd*L*len,y+NY[i]*sd*L*len,x+NX[i]*sd*L*len+tx*L*len*.95,y+NY[i]*sd*L*len+ty*L*len*.95);g.quadraticCurveTo(x+tx*L*wide*1.3+NX[i]*sd*L*len*.3,y+ty*L*wide*1.3+NY[i]*sd*L*len*.3,x+tx*L*wide,y+ty*L*wide)}

/* o: L drawn length, a how solid it looks, ang, ph and amp for the swim, fl and side for the flash, up 0-1 toward the surface,
   clear (glasses), lite, night, px screen pixels per river unit */
function draw(g,u,v,f,o){var L=o.L,c=coat(f),al=f.morph==='albino',a=al?Math.min(1,o.a*1.35):o.a,i,b=al?c.back:mix(c.back,[0,0,0],.35*o.clear),big=L*o.px>30;
  bend(L,o.ph,o.amp);
  g.save();g.translate(u,v);
  if(!o.lite){ // its shadow on the streambed, soft at the edges, pulling away from the fish as it comes up
    var h=1+.55*o.up;g.save();g.translate((2.6+L*.15)*h,(3+L*.17)*h);g.rotate(o.ang);var sa=o.a*(o.night?.1:.17)*(1-.25*o.up);g.fillStyle='rgba(2,14,20,'+sa.toFixed(3)+')';
    for(i=0;i<3;i++){var ad=L*(.024-.022*i);body(g,1,ad);tail(g,L,o.ph,o.amp,ad*.7);g.fill()}g.restore()}
  g.rotate(o.ang);
  // fins and tail, thinner than the body so the bottom shows through
  g.fillStyle=rgba(mix(b,c.side,.12),a*.72);g.beginPath();fin(g,L,3,-1,.075,.05);fin(g,L,3,1,.075,.05);fin(g,L,7,-1,.05,.045);fin(g,L,7,1,.05,.045);g.fill();
  g.beginPath();tail(g,L,o.ph,o.amp,0);g.fill();
  // flanks, then a darker back laid down the middle
  g.fillStyle=rgba(mix(b,c.side,.16+.12*o.clear),a);body(g,1);g.fill();
  g.strokeStyle='rgba(236,242,214,'+((.1+.24*o.clear)*Math.min(1,o.a*1.2)).toFixed(3)+')';g.lineWidth=.8+.4*o.clear;g.stroke();
  var dk=al?mix(b,[196,150,80],.5):mix(b,[2,12,16],.45);g.fillStyle=rgba(dk,a*.45);body(g,.78);g.fill();body(g,.5);g.fill();
  if(f.morph==='piebald'){g.save();body(g,1);g.clip();g.fillStyle='rgba(248,238,222,'+Math.min(1,a*1.3).toFixed(3)+')';for(i=1;i<6;i++){g.beginPath();g.ellipse(X[i*2],Y[i*2]+(i%2?1:-1)*L*.04,L*.065,L*.086,i,0,7);g.fill()}g.restore()}
  if(big&&c.spot&&!o.lite){var r=f.seed%997+3;g.fillStyle=rgba(c.spot,a*.5*(.4+.6*o.clear));g.beginPath();for(i=0;i<16;i++){r=(r*131+17)%997;var n=2+r%9,s=(r%200)/100-1,q=L*(.0065+(r%5)*.0012),x=X[n]+NX[n]*s*HW[n]*.72+L*.05*((r%31)/31-.5),y=Y[n]+NY[n]*s*HW[n]*.72;g.moveTo(x+q,y);g.arc(x,y,q,0,6.3)}g.fill()}
  // the flash: it rolls, and for a moment you see its bright side
  if(o.fl>.03){var fa=o.fl*(.5+.5*o.clear)*(o.night?.55:1),sd=o.side;g.fillStyle=rgba(mix(c.side,[255,255,255],.35),fa*.95);side(g,sd,.1,1.02);g.fill();g.fillStyle=rgba(c.band,fa*.75);side(g,sd,.34,.62);g.fill();
    if(!o.lite){g.strokeStyle='rgba(255,255,255,'+(fa*.8).toFixed(3)+')';g.lineWidth=Math.max(.8,L*.026);g.lineCap='round';g.beginPath();edge(g,sd,3,8,.8,0);g.stroke()}}
  g.restore()}
function side(g,sd,k0,k1){g.beginPath();g.moveTo(X[1]+NX[1]*sd*HW[1]*k0,Y[1]+NY[1]*sd*HW[1]*k0);edge(g,sd,1,N-1,k1,0);edge(g,sd,N-1,1,k0,0);g.closePath()}

/* ---------- Rises ----------
   Three ways to eat a bug, so you can read the fish before you cast:
   sip     a dimple and a few fine, slow rings. Small flies that can't get away.
   splash  a burst with ragged rings. Little trout, and anything chasing a bug that might leave.
   nose    a big trout. The snout comes up, then the back fin, then the tail, and heavy rings roll away. */
var LIVELY={caddis:1,ocaddis:1,hopper:1,sally:1,mouse:1};
function style(f,bug,big){if(big)return'nose';if(bug==='mouse'||f.len<8.5)return'splash';return(LIVELY[bug]?.8:.18)>Math.random()?'splash':'sip'}
var LIFE={sip:1.9,splash:1.5,nose:2.3},NOSE=1.15;
//            rings, gap, how much of the radius, line width, ragged edge
var WAVE={plain:[2,.16,1,2.2,0],sip:[3,.13,.85,1.7,0],splash:[3,.13,1.2,2.6,.1],nose:[4,.12,1.2,3,0]};
// One ripple: a bright crest, lit from the top left, with a dark trough just inside it so it reads on pale water too
function ripple(g,r,R,al,w,rough,j){var ph=r.n;w*=Math.min(1,.35+R/16);
  function path(R0){g.beginPath();if(!rough){g.ellipse(r.u,r.v,R0,R0*.86,0,0,6.284);return}
    for(var i=0;i<=48;i++){var a=i/48*6.2832,q=R0*(1+rough*(Math.sin(a*3+ph)*.3+Math.sin(a*5-ph)*.35+Math.sin(a*8+ph*2)*.4));g.lineTo(r.u+Math.cos(a)*q,r.v+Math.sin(a)*q*.86)}}
  if(R>5&&!rough){g.strokeStyle='rgba(4,30,40,'+(al*.36).toFixed(3)+')';g.lineWidth=w*1.1;path(R-w*1.05);g.stroke()}
  var c='rgba(255,255,255,'+Math.min(1,al*.98).toFixed(3)+')';if(R>5){var q=g.createLinearGradient(r.u-R*.6,r.v-R*.7,r.u+R*.6,r.v+R*.7);q.addColorStop(0,c);q.addColorStop(1,'rgba(255,255,255,'+(al*.55).toFixed(3)+')');c=q}
  if(rough&&R>7)g.setLineDash([R*1.3,R*.3,R*.7,R*.22,R*1.05,R*.36]),g.lineDashOffset=(ph+j*1.7)*R;
  g.strokeStyle=c;g.lineWidth=w;path(R);g.stroke();if(rough)g.setLineDash([])}
function rings(g,list,o){g.lineCap=g.lineJoin='round';list.forEach(function(r){var W=WAVE[r.k]||WAVE.plain,life=r.l,j,t,al,n=o.lite()>1?Math.min(2,W[0]):W[0];
    if(r.k==='sip'&&r.t<.5){al=1-r.t/.5;g.fillStyle='rgba(3,24,32,'+(.5*al).toFixed(3)+')';g.beginPath();g.ellipse(r.u,r.v,3.4*o.k,2.4*o.k,0,0,7);g.fill()}
    if(r.k==='splash'&&r.t<.34)burst(g,r,r.t/.34,o);
    for(j=0;j<n;j++){t=r.t/life-j*W[1];if(t<=0||t>1)continue;al=(1-t)*r.s*(1-j*.14)*(r.k?.98:.85);ripple(g,r,3+r.r*W[2]*(1-Math.pow(1-t,1.35)),al,(W[3]*(1-t)+.55)*(r.k?o.k:1),W[4]*(1-t*.4),j)}});
  list.forEach(function(r){if(r.k==='nose'&&r.t<NOSE)nose(g,r,r.t/NOSE,o)})}
// Water thrown up in petals
function burst(g,r,t,o){var n=11,i,R=r.r*(.3+.62*Math.sqrt(t))*(o.calm?.7:1);g.fillStyle='rgba(255,255,255,'+(.85*(1-t)*r.s).toFixed(3)+')';g.beginPath();
  for(i=0;i<n;i++){var a=i/n*6.284+r.n,l=R*(.62+.38*Math.sin(i*2.4+r.n*3)),w=.17*(1-t*.5),b=R*(.12+.45*t);g.moveTo(r.u+Math.cos(a-w)*b,r.v+Math.sin(a-w)*b*.86);g.quadraticCurveTo(r.u+Math.cos(a)*l,r.v+Math.sin(a)*l*.86,r.u+Math.cos(a+.05)*l,r.v+Math.sin(a+.05)*l*.86);g.quadraticCurveTo(r.u+Math.cos(a)*l*.8,r.v+Math.sin(a)*l*.7,r.u+Math.cos(a+w)*b,r.v+Math.sin(a+w)*b*.86)}g.fill()}
function hump(t,a,b){return t<=a||t>=b?0:Math.min(1,Math.sin((t-a)/(b-a)*PI)*1.5)}
// Head, back, tail: the slow roll of a trout that knows it can take its time. Upstream is to the left (-u).
function nose(g,r,t,o){var L=r.L,c=coat(r.f),dim=o.night,H=L*.38,w=L*.145,e=hump(t,-.06,.62),d=hump(t,.36,.86),q=hump(t,.6,1),x,y;
  function col(k,a){return rgba(dim?[k[0]*.42+16,k[1]*.5+24,k[2]*.62+44]:k,a)}
  g.save();g.translate(r.u0,r.v0);g.lineCap='round';
  if(e>0){var up=o.calm?1:e,h=H*(.45+.55*up),W=w*(.6+.4*up),a=Math.min(1,e*1.6);x=-H*.16;
    // water bulging around the head, and its shadow
    g.fillStyle='rgba(2,20,28,'+(.34*a).toFixed(3)+')';g.beginPath();g.ellipse(x+h*.62,W*.45,h*.8,W*1.25,0,0,7);g.fill();
    var q0=g.createLinearGradient(x,0,x+h*1.1,0);q0.addColorStop(0,col(mix(c.top,c.lip,.3),a));q0.addColorStop(.3,col(c.top,a));q0.addColorStop(.72,col(c.top,a));q0.addColorStop(1,col(c.top,0)); // it slides back under the water
    g.fillStyle=q0;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+h*.02,-W*.62,x+h*.42,-W*.94,x+h,-W);g.quadraticCurveTo(x+h*1.16,0,x+h,W);g.bezierCurveTo(x+h*.42,W*.94,x+h*.02,W*.62,x,0);g.fill();
    // pale lips, wet shine, eyes
    g.strokeStyle=col(c.lip,a*.95);g.lineWidth=Math.max(.7,L*.02);g.beginPath();g.moveTo(x+h*.3,-W*.74);g.bezierCurveTo(x+h*.02,-W*.5,x+h*.02,W*.5,x+h*.3,W*.74);g.stroke();
    g.strokeStyle='rgba(255,255,255,'+((dim?.45:.6)*a).toFixed(3)+')';g.lineWidth=Math.max(.6,W*.2);g.beginPath();g.moveTo(x+h*.3,-W*.22);g.lineTo(x+h*.8,-W*.32);g.stroke();
    for(y=-1;y<2;y+=2){g.fillStyle=col(c.lip,a);g.beginPath();g.arc(x+h*.52,y*W*.72,L*.021,0,7);g.fill();g.fillStyle='rgba(6,8,8,'+a.toFixed(3)+')';g.beginPath();g.arc(x+h*.52,y*W*.74,L*.0135,0,7);g.fill()}
    // the collar of water it pushes, open downstream
    g.fillStyle='rgba(255,255,255,'+(.88*a).toFixed(3)+')';g.beginPath();
    for(y=-1;y<2;y+=2){g.moveTo(x+h*.16,y*W*.72);g.quadraticCurveTo(x+h*.5,y*W*1.42,x+h*1.5,y*W*1.75);g.quadraticCurveTo(x+h*.75,y*W*1.18,x+h*.16,y*W*.72)}g.fill()}
  if(d>0){x=L*(.36-(o.calm?0:.1*(t-.6)));g.fillStyle=col(c.top,d*.9);g.beginPath();g.ellipse(x,0,L*.15,L*.045*(.5+.5*d),0,0,7);g.fill();g.fillStyle=col(mix(c.top,[0,0,0],.4),d);g.beginPath();g.moveTo(x-L*.06,0);g.quadraticCurveTo(x+L*.02,-L*.12*d,x+L*.085,-L*.115*d);g.quadraticCurveTo(x+L*.05,-L*.04,x+L*.06,0);g.fill();
    g.strokeStyle='rgba(255,255,255,'+(.8*d).toFixed(3)+')';g.lineWidth=Math.max(.8,L*.02);g.beginPath();g.moveTo(x+L*.19,-L*.075);g.quadraticCurveTo(x-L*.12,-L*.085,x-L*.17,0);g.quadraticCurveTo(x-L*.12,L*.085,x+L*.19,L*.075);g.stroke()}
  if(q>0){x=L*.86;var lean=o.calm?0:Math.sin(t*26)*L*.02;g.fillStyle=col(mix(c.top,c.lip,.15),q*.92);g.beginPath();g.moveTo(x-L*.07,0);g.quadraticCurveTo(x+L*.02,-L*.04,x+L*.08,-L*.1*q+lean);g.quadraticCurveTo(x+L*.045,lean*.5,x+L*.08,L*.1*q+lean);g.quadraticCurveTo(x+L*.02,L*.04,x-L*.07,0);g.fill()}
  g.restore()}
root.Trout={motion:motion,swing:swing,draw:draw,rings:rings,style:style,LIFE:LIFE};
})(this);
