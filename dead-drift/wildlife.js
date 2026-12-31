/* Dead Drift: everything alive that isn't a trout. All seen from above, like the river.
   REGION says who can turn up where; each animal lists the seasons it's around. */
(function(root){
'use strict';
var S=root.Sim,R=Math.random,TAU=6.2832;
function rnd(a,b){return a+R()*(b-a)}
function pick(a){return a[Math.floor(R()*a.length)]}

/* in: real length in inches, nose to rump (nose to tail tip if it has a long tail, wingtip to wingtip in the air). S.drawn turns that into size on screen;
   bodies.js holds the proportions. */
/* herd: how many come together; not: the seasons it stays away; late: out early and late, not in the middle of the day; day: never at night */
var LAND={
  whitetail:{in:62,name:'White-tailed deer',rack:'deer',herd:[1,2]},
  muledeer:{in:64,name:'Mule deer',rack:'deer',herd:[1,2]},
  elk:{in:92,name:'Elk',rack:'elk',herd:[1,2]},
  moose:{in:108,name:'Moose',rack:'moose',herd:[1,1]},
  bison:{in:115,name:'Bison',rack:'horn',herd:[1,3]},
  pronghorn:{in:54,name:'Pronghorn',rack:'prong',herd:[1,3]},
  bighorn:{in:60,name:'Bighorn sheep',rack:'curl',herd:[1,3]},
  blackbear:{in:60,name:'Black bear',rack:0,herd:[1,1],not:['winter']},
  grizzly:{in:78,name:'Grizzly bear',rack:0,herd:[1,1],not:['winter']},
  cow:{in:96,name:'Holstein cow',rack:0,herd:[1,3],not:['winter']},
  wolf:{in:64,name:'Mexican gray wolf',rack:0,herd:[1,2]},
  sitkadeer:{in:54,name:'Sitka black-tailed deer',rack:'deer',herd:[1,2]},
  islandwolf:{in:62,name:'Alexander Archipelago wolf',rack:0,herd:[1,2]},
  coyote:{in:50,name:'Coyote',rack:0,herd:[1,2]},
  fox:{in:41,name:'Red fox',rack:0,herd:[1,1]},
  raccoon:{in:34,late:1,name:'Raccoon',rack:0,herd:[1,2],not:['winter']},
  armadillo:{in:28,late:1,name:'Armadillo',rack:0,herd:[1,1],not:['winter']},
  marmot:{in:24,day:1,name:'Yellow-bellied marmot',rack:0,herd:[1,2],not:['winter','fall']},
  /* birds on foot */
  turkey:{in:40,day:1,name:'Wild turkeys',bird:'turkey',herd:[2,4]},
  crane:{in:40,day:1,name:'Sandhill cranes',bird:'crane',herd:[2,2],not:['winter']},
  heron:{in:34,name:'Great blue heron',bird:'heron',herd:[1,1],wade:1,not:['winter']}};
var SWIM={
  mallard:{in:23,name:'Mallards',kind:'duck',n:[1,3]},
  merganser:{in:25,name:'Common mergansers',kind:'duck',n:[1,2]},
  goose:{in:38,name:'Canada geese',kind:'duck',n:[2,3]},
  swan:{in:56,name:'Trumpeter swans',kind:'duck',n:[2,2]},
  otter:{in:42,name:'River otter',kind:'otter',n:[1,2],not:[]},
  sockeye:{in:24,name:'Sockeye salmon',kind:'salmon',n:[4,6],c:'#b8321f',hd:'#5f7040',not:['winter','spring','fall']},
  coho:{in:26,name:'Coho salmon',kind:'salmon',n:[3,5],c:'#93343a',hd:'#39443a',not:['winter','spring','summer']},
  // from photos of Eagle Creek: pinks in gray-green with big dark spots, and chum with purple bars down olive sides
  pink:{in:20,name:'Pink salmon',kind:'salmon',n:[5,8],c:'#75796a',hd:'#565b4c',spot:1,not:['winter','spring','fall']},
  chum:{in:27,name:'Chum salmon',kind:'salmon',n:[3,5],c:'#7d7a48',hd:'#4c4c34',bars:'#6b2f49',not:['winter','spring']},
  beaver:{in:40,name:'Beaver',kind:'beaver',n:[1,1],late:1,not:['winter']}};
/* in: wingtip to wingtip, flap: beats a second, soar: circles on still wings, alt: how high, sp: how fast */
var AIR={
  eagle:{in:82,day:1,name:'Bald eagle',flap:1.5,soar:1,alt:62,sp:58},
  goldeneagle:{in:80,day:1,name:'Golden eagle',flap:1.5,soar:1,alt:62,sp:58},
  osprey:{in:66,day:1,name:'Osprey',flap:2,soar:1,alt:52,sp:62,not:['winter']},
  redtail:{in:50,day:1,name:'Red-tailed hawk',flap:2.3,soar:1,alt:56,sp:55},
  vulture:{in:69,day:1,name:'Turkey vulture',flap:1.2,soar:1,alt:60,sp:48,not:['winter']},
  heronfly:{in:72,name:'Great blue heron',see:'heron',flap:1.5,alt:34,sp:62,not:['winter']},
  cranefly:{in:74,name:'Sandhill cranes',see:'crane',flap:2,neck:1,flock:[2,2],alt:44,sp:74,not:['winter']},
  geese:{in:62,name:'Canada geese',see:'goose',flap:3.2,neck:1,flock:[3,5],vee:1,alt:58,sp:112,say:'geese'},
  swanfly:{in:84,name:'Trumpeter swans',see:'swan',flap:2.2,neck:1,flock:[2,2],alt:48,sp:92},
  pelican:{in:104,day:1,name:'White pelicans',flap:1.7,flock:[1,3],vee:1,alt:58,sp:76,not:['winter']},
  raven:{in:47,day:1,name:'Common raven',flap:2.6,flock:[1,2],alt:40,sp:78},
  crow:{in:36,day:1,name:'American crows',flap:3.4,flock:[1,2],alt:36,sp:84},
  magpie:{in:24,day:1,name:'Black-billed magpie',flap:5,flock:[1,2],alt:22,sp:88},
  kingfisher:{in:22,day:1,name:'Belted kingfisher',flap:7,low:1,alt:12,sp:150},
  swallow:{in:13,day:1,name:'Swallows',flap:7,dart:1,flock:[1,3],alt:18,sp:140,not:['winter','fall']},
  mallardfly:{in:35,name:'Mallards',see:'mallard',flap:6.4,alt:34,sp:165},
  merganserfly:{in:34,name:'Common mergansers',see:'merganser',flap:6.6,alt:26,sp:170},
  songbirds:{in:10,day:1,name:'Songbirds',quiet:1,flap:9,flock:[2,4],bob:1,alt:16,sp:105}};
var REGION={
  def:{land:['whitetail','whitetail','fox','raccoon','blackbear','turkey','heron'],swim:['mallard','goose','otter','beaver'],air:['redtail','eagle','crow','geese','heronfly','kingfisher','swallow','songbirds']},
  blueridge:{land:['whitetail','whitetail','blackbear','turkey','raccoon','fox'],swim:['mallard','otter'],air:['redtail','vulture','crow','raven','kingfisher','songbirds','songbirds']},
  meadow:{land:['bison','bison','elk','pronghorn','grizzly','coyote','crane','moose'],swim:['merganser','goose','otter'],air:['osprey','eagle','raven','cranefly','swallow','geese']},
  ozark:{land:['whitetail','whitetail','turkey','raccoon','armadillo','fox','heron'],swim:['mallard','otter','beaver'],air:['eagle','vulture','redtail','heronfly','kingfisher','crow','songbirds']},
  northwoods:{land:['whitetail','whitetail','blackbear','raccoon','fox','heron','turkey'],swim:['merganser','mallard','otter','beaver'],air:['eagle','heronfly','geese','kingfisher','crow','cranefly','swallow']},
  montana:{land:['elk','muledeer','moose','pronghorn','pronghorn','grizzly','coyote','fox'],swim:['merganser','goose','otter','beaver'],air:['osprey','eagle','pelican','magpie','raven','geese','swallow']},
  frontrange:{land:['bighorn','bighorn','bighorn','muledeer','muledeer','blackbear','raccoon','fox','elk'],swim:['mallard','merganser','goose','beaver'],air:['eagle','redtail','goldeneagle','magpie','raven','geese','swallow','songbirds']},
  vermont:{land:['whitetail','whitetail','turkey','turkey','heron','fox','raccoon','blackbear','moose'],swim:['merganser','merganser','merganser','mallard','otter','beaver'],air:['kingfisher','swallow','swallow','osprey','heronfly','redtail','geese','crow','songbirds']},
  plateau:{land:['moose','moose','elk','muledeer','crane','fox','coyote'],swim:['swan','swan','goose','merganser','otter'],air:['osprey','eagle','swanfly','cranefly','pelican','swallow','geese']},
  sierra:{land:['muledeer','muledeer','muledeer','blackbear','coyote','marmot','marmot'],swim:['mallard'],air:['goldeneagle','redtail','raven','swallow','songbirds']},
  driftless:{land:['cow','cow','whitetail','turkey','fox','raccoon','crane'],swim:['mallard','goose'],air:['redtail','eagle','cranefly','vulture','geese','swallow','songbirds','crow']},
  whites:{land:['elk','elk','elk','muledeer','turkey','blackbear','coyote','wolf','wolf'],swim:['mallard'],air:['redtail','goldeneagle','raven','vulture','swallow','songbirds']},
  gila:{land:['elk','muledeer','turkey','blackbear','coyote','wolf'],swim:['mallard'],air:['redtail','goldeneagle','raven','vulture','swallow','songbirds']},
  tongass:{land:['blackbear','blackbear','sitkadeer','sitkadeer','islandwolf','heron'],swim:['sockeye','pink','pink','pink','chum','chum','coho','coho','merganser','otter'],air:['eagle','eagle','eagle','raven','raven','kingfisher','heronfly','songbirds']},
  geyser:{land:['bison','bison','bison','elk','elk','coyote','grizzly','crane'],swim:['goose','goose','merganser','swan'],air:['osprey','eagle','raven','cranefly','swallow','geese']},
  taylor:{land:['muledeer','muledeer','bighorn','bighorn','elk','blackbear','fox','marmot'],swim:['mallard','merganser','merganser','beaver'],air:['eagle','osprey','kingfisher','raven','magpie','goldeneagle','swallow','songbirds']},
  springcreek:{land:['muledeer','muledeer','elk','elk','moose','moose','coyote','fox','marmot'],swim:['beaver','beaver','beaver','mallard'],air:['redtail','goldeneagle','raven','magpie','swallow','swallow','songbirds']},
  thorofare:{land:['grizzly','grizzly','moose','moose','elk','elk','wolf','muledeer','crane'],swim:['merganser','merganser','goose','otter'],air:['eagle','eagle','osprey','raven','goldeneagle','cranefly','geese']},
  alpine:{land:['muledeer','elk','moose','marmot','bighorn','fox'],swim:['mallard'],air:['goldeneagle','redtail','raven','songbirds']}};
var EAST={def:1,blueridge:1,ozark:1,northwoods:1,vermont:1,driftless:1};

/* The bodies are in bodies.js, measured in real inches; k is how many river units an inch is drawn as. front and back: how far it reaches from its middle,
   w: half width, len: the length of its trunk, sp: its walking pace, from how long its legs are (bigger animals take longer steps, less often) */
var B=root.Beast;
(function(){Object.keys(LAND).forEach(function(id){var A=LAND[id],G;A.id=id;G=A.g=B.FOUR[id]||B.WALK[id];A.k=S.drawn(A.in)/A.in;if(A.bird){A.front=G.nk[0]+G.nl*.5+G.hd[0]+G.bk[0]*.6;A.back=-G.b[0][0]+(A.bird==='turkey'?12:4);A.w=G.b[2][2];A.len=G.hip[2]*1.25}
    else{A.front=G.T*.5+G.NL*.72+G.HL*.8;A.back=G.T*.5+(G.tl||2)*.85;A.w=G.W;A.len=G.T}var T0=A.len*A.k;A.sp=T0*1.02*.80*Math.pow(43/T0,.35)});
  Object.keys(SWIM).forEach(function(id){var A=SWIM[id];A.id=id;A.g=B.SWIM[id];A.k=S.drawn(A.in)/A.in;A.len=A.in*(A.kind==='salmon'?1:.82);A.front=A.in*.45;A.back=A.in*.5});
  Object.keys(AIR).forEach(function(id){var A=AIR[id];A.id=id;A.g=B.FLY[id];A.k=S.drawn(A.in)/A.in;A.span=S.drawn(A.in)})})();
// A walking bird's head stays where it is while the body catches up, then jabs forward
function ell(g,x,y,a,b,r){g.beginPath();g.ellipse(x,y,a,b,r||0,0,TAU);g.fill()}
function smooth(x){return x*x*(3-2*x)}
function headBob(p){p-=Math.floor(p);return p<.72?.5-p/.72:-.5+smooth((p-.72)/.28)}
// The heron's stab, over 1.1 seconds: the neck folds back and holds, shoots out, then comes home with a gulp. -1 is folded, 1 is at full reach
function stab(j){var t=1.1-j;return t<.42?-smooth(Math.min(1,t/.3)):t<.52?-1+2*(t-.42)/.1:t<.66?1:t<.95?1-smooth((t-.66)/.29):0}

/* ---------- How they behave ----------
   Nothing here follows a track. Each animal wants something for a while (to graze, to look around, to get a drink), turns and walks to get it,
   and then wants something else. do: what it might want next and how often; shy: how easily it bolts; gait: how fast it likes to travel */
var WAYS={
  deer:{do:{graze:5,watch:3,drink:2,wander:2,itch:.6,bed:.7},shy:.95,run:4.6},
  slow:{do:{graze:5,watch:1.6,drink:2.4,wander:1.4,bed:1.2},shy:.18,run:3.6},
  bear:{do:{sniff:5,wander:2,drink:2,itch:1.2,watch:1},shy:.55,run:3.9},
  dog:{do:{sniff:4,wander:3,watch:2,drink:1,pounce:1.6,itch:.5},shy:.8,run:4.4},
  small:{do:{sniff:5,wander:2,drink:3,watch:1},shy:.7,run:3},
  den:{do:{watch:4,graze:4,dash:2},shy:.9,run:4},
  peck:{do:{graze:6,watch:2,wander:2,scrape:1.6},shy:.8,run:3.4},
  crane:{do:{graze:6,watch:2.6,wander:2,preen:1.4},shy:.8,run:2.6},
  wader:{do:{stalk:5,still:4,preen:1.2},shy:.7,run:2}};
Object.keys(LAND).forEach(function(id){var A=LAND[id];A.way=WAYS[A.bird==='heron'?'wader':A.bird==='crane'?'crane':A.bird?'peck':id==='moose'||id==='bison'||id==='cow'?'slow':id==='marmot'?'den':id==='raccoon'||id==='armadillo'?'small':A.g.trunk==='bear'?'bear':A.g.trunk==='dog'?'dog':'deer']});
function want(o){var o1=o.A.way.do,s=0,k,q;for(k in o1)if(k!==o.mood)s+=o1[k];q=R()*s;for(k in o1)if(k!==o.mood&&(q-=o1[k])<0)return k==='bed'&&(o.acts<1||o.A.id==='bighorn')?'graze':k;return'watch'}
function near0(a,b,k){return a+(b-a)*Math.min(1,k)}
function turnBy(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a))}
// slow, smooth wandering that never repeats: t in seconds, s a seed
function drift(t,s){return Math.sin(t*.73+s*7.1)*.5+Math.sin(t*1.31+s*3.7)*.3+Math.sin(t*.29+s*11.3)*.4}

/* Feet. A foot that's down stays where it was put, in the river's own coordinates, while the body passes over it; then it lifts, swings and is put down ahead of where
   the leg hangs. STEP is when in the stride each foot lifts: left hind, left fore, right hind, right fore. A walk goes hind then fore on one side and then the other,
   a trot in diagonal pairs, and at a run the hind feet push off together. down: how much of the stride a foot spends on the ground */
var STEP=[{at:[0,.25,.5,.75],down:.63,len:1.02},{at:[0,.5,.5,0],down:.50,len:1.55},{at:[0,.42,.10,.54],down:.30,len:2.7}],TWO=[{at:[0,.5],down:.60,len:1.25},{at:[0,.5],down:.42,len:2.2}];
function tread(o,k,dt,ou,ov){var A=o.A,G=A.g,two=!!A.bird,p=o.pace,g=two?TWO[p>1.9?1:0]:STEP[p>2.7?2:p>1.5?1:0],T=A.len*k,len=T*(g.len*(p<1.5?.72+.28*Math.min(1,p):1)),vu=(o.u-ou)/dt,vv=(o.v-ov)/dt,sp=Math.hypot(vu,vv),rate=sp/len,c=Math.cos(o.h),s=Math.sin(o.h),H=two?[[G.hip[0]+G.toe*.1,-G.hip[1]*.85],[G.hip[0]+G.toe*.1,G.hip[1]*.85]]:B.homes(G),i,f,hu,hv,d,air1=0;
  var fresh=!o.f||Math.hypot(o.f[0].u-o.u,o.f[0].v-o.v)>T*4;if(fresh)o.f=H.map(function(){return{sw:-1,z:0,ph:0}});if(o.f[0].u===undefined)fresh=true;
  o.step+=rate*dt;o.rate=rate;for(i=0;i<H.length;i++)if(o.f[i].sw>=0)air1++;
  var Ts=Math.max(.09,Math.min(two?.34:.30+T*.004,rate>.05?(1-g.down)/rate:9)),lead=rate>.05?g.down*.5/rate:0;
  for(i=0;i<H.length;i++){f=o.f[i];hu=o.u+(H[i][0]*c-H[i][1]*s)*k;hv=o.v+(H[i][0]*s+H[i][1]*c)*k;if(fresh){f.u=hu;f.v=hv;f.ph=o.step+g.at[i];continue}
    if(f.sw<0){d=Math.hypot(f.u-hu,f.v-hv);var ph=o.step-g.at[i]+4,now=Math.floor(ph-g.down)>Math.floor(f.ph-g.down);f.ph=ph;
      // time to step; or left too far behind; or, standing still, set down somewhere awkward
      if(rate>.05&&now||d>len*g.down*.72+T*.05||sp<2&&!air1&&d>T*(two?.16:.12)&&o.t>(o.shuf||0)){f.sw=0;f.lu=f.u;f.lv=f.v;air1++;if(sp<2)o.shuf=o.t+rnd(.1,.5)}}
    else f.ph=o.step-g.at[i]+4;
    if(f.sw>=0){f.sw+=dt/Ts;var q=Math.min(1,f.sw),e=smooth(q),tu=hu+vu*(lead+(1-q)*Ts),tv=hv+vv*(lead+(1-q)*Ts);f.u=f.lu+(tu-f.lu)*e;f.v=f.lv+(tv-f.lv)*e;f.z=Math.sin(q*Math.PI)*(two?A.len*.22:A.g.H*(.07+.05*Math.min(2,p)));if(f.sw>=1){f.sw=-1;f.z=0}}}
  o.stride=len/k}
// the same feet as the body sees them, in inches
function footing(o,k){var c=Math.cos(o.h),s=Math.sin(o.h),m=o.A.len*.62;if(!o.f||o.f[0].u===undefined)return null;return o.f.map(function(f){var x=((f.u-o.u)*c+(f.v-o.v)*s)/k,y=((f.v-o.v)*c-(f.u-o.u)*s)/k;return[Math.max(-m,Math.min(m,x)),Math.max(-m,Math.min(m,y)),f.z]})}

var DIP={dipper:{in:7.5,walk:{g:B.WALK.dipper,in:7.5},fly:{g:B.FLY.dipper,in:11,id:'dipper'}},thrush:{in:6.5,walk:{g:B.WALK.thrush,in:6.5},fly:{g:B.FLY.thrush,in:10.5,id:'thrush'}}};

/* ---------- Comings and goings ---------- */
function make(cb){ // cb.seen(id,name,u,v), cb.say(call)
  var bank=[],swim=[],air=[],small=[],env=null,T=0,next=0,PX=1,LITE=false,COST=0,LOAD=0,RES=1,Z=1; // Z: everything alive is drawn a bit larger on small screens, trout included
  function K(A){return A.k*Z}
  var WINGS={mallard:'mallardfly',merganser:'merganserfly',goose:'geese',swan:'swanfly'}; // who a duck is once it's in the air
  function around(A){return(!A.not||A.not.indexOf(env.season)<0)&&!(A.day&&env.t>.93)&&!(A.late&&env.t>.1&&env.t<.6)}
  function reset(e){env=e;bank=[];swim=[];air=[];small=[];T=0;next=rnd(20,50);
    var w=env.season==='winter',i;
    if(!w){for(i=0;i<(env.season==='fall'?1:3);i++)small.push({k:'butterfly',far:R()<.65,u:rnd(300,1100),off:rnd(16,60),t:R()*50,c:env.land==='frontrange'&&R()<.7?['#c98a3c','#5c3a1c']:env.land==='blueridge'&&R()<.8?pick([['#f0c13a','#1f1a12'],['#2d3f5c','#0f141c']]):pick([['#f0c13a','#3a2a12'],['#e8782a','#1f1610'],['#f7f5ec','#6a6a60'],['#7aa6e0','#28405f']]),s:rnd(.8,1.15)});}
    if(env.season==='summer')for(i=0;i<2;i++)small.push({k:'dragonfly',u:rnd(300,1100),q:R(),t:R()*20,hu:0,hv:0,c:pick(['#2f8fb5','#3aa06a','#b5452f'])});
    for(i=0;i<3;i++)small.push({k:'swarm',n:i,u:rnd(330,1080),q:rnd(.2,.75),t:R()*30,d:Array.from({length:i?(w?5:8):(w?4:6)},function(){return[R()*TAU,R()*TAU,rnd(6,24),rnd(.7,1.6)]})});
    if(e.dipper&&env.t<.9&&!(e.dipper.thrush&&(w||env.season==='fall'))){var d0=pick(e.dipper);small.push({k:'dipper',rock:d0,u:d0.u,v:d0.v-d0.r*.2,h:R()*6,t:R()*9,st:'stand',w:rnd(2,6),bob:0,sunk:0,alt:0,look:0})}
    if(!w&&e.frogs)e.frogs.forEach(function(f){if(R()<.45)small.push({k:'frog',spot:f,u:f.u,v:f.v,h:f.d*1.57+rnd(-.5,.5),t:R()*9,st:'sit',w:rnd(8,40),x:0,al:1,up:0})});
    if(!w&&e.sunny&&env.t<.9)small.push({k:'turtle',u:e.sunny.u,v:e.sunny.v,h0:e.sunny.h,t:R()*20,x:0,st:'sun',w:rnd(30,60),nk:0});
    if(EAST[env.land]&&env.season==='summer')for(i=0;i<18;i++)small.push({k:'firefly',far:R()<.7,u:rnd(200,1200),off:rnd(6,90),t:R()*20,p:rnd(2.4,5)});
    env.snow=w&&R()<.5;if(env.snow)for(i=0;i<130;i++)small.push({k:'flake',u:R()*S.U,v:R()*S.V,z:rnd(.6,1.9),t:R()*9});
    if(env.season==='fall'&&env.wooded)for(i=0;i<6;i++)small.push({k:'leaf',u:R()*S.U,v:R()*S.V,t:R()*20,wait:R()*20,c:pick(['#c4481f','#dd9a2c','#e8b84a','#a8431c'])})}
  function region(){return REGION[env.land]||REGION.def}
  // somewhere open to drink, away from downed logs
  function spotFor(){for(var i=0,x;i<9;i++){x=rnd(Math.max(env.u0+190,(env.wall||0)+80),env.wallR?env.wallR-90:env.u1-240);if((!env.ang||i>6||Math.abs(x-env.ang.u)>190)&&(env.logs||[]).every(function(l){return Math.abs(l-x)>110}))return x}return x}
  /* Where the land animals can go. Along most rivers they come and go through the trees; a cliff, a bridge or a fence hems them in */
  function edge(u){return env.river.far(u)}
  function lo(){return env.wall?env.wall+70:env.u0-150}
  function hi(){return env.wallR?env.wallR-60:env.u1+150}
  function deep(){return env.fence||env.shut}
  function size(A){return(A.front+A.back)*K(A)*.5}
  function addBank(id){var A=LAND[id];if(!A||!around(A))return false;var n=A.herd[0]+Math.floor(R()*(A.herd[1]-A.herd[0]+1)),woods=!deep()&&!A.wade&&R()<.55,left=env.wall?false:env.wallR?true:R()<.5,sd=R()*1e6|0,z=size(A),u0=woods?spotFor()+rnd(-160,160):left?env.u0-z-20:env.u1+z+20,boss=null,i;
    if(A.wade&&R()<.45&&AIR.heronfly)return flyIn(id);
    for(i=0;i<n;i++){var o={A:A,id:id,t:R()*40,seed:sd+i*77,step:R(),pace:0,gait:0,run:0,look:0,lookTo:0,lookT:0,up:0,low:0,bend:0,z:0,flag:0,lead:boss,k:R(),
        male:i===0&&(A.rack!=='deer'||R()<.65)||id==='bison',sp:A.sp*Z*rnd(.86,1.14),mood:'come',mt:9,left:woods?null:left,wait:i*rnd(.8,2.6),acts:2+Math.floor(R()*R()*6),q:rnd(1,9)};
      o.u=u0+(woods?i*rnd(-1,1)*z*1.6:(left?-1:1)*i*z*2.3);o.v=woods?env.v0-z-i*z*1.1:A.wade?edge(o.u)+o.q:Math.min(edge(o.u)-inset(A),edge(o.u)-inset(A)-(deep()?0:rnd(0,60)));
      o.h=woods?1.57+rnd(-.4,.4):left?rnd(-.2,.2):Math.PI+rnd(-.2,.2);if(A.wade){o.gu=spotFor();o.gv=0}else{var gu=woods?o.u+rnd(-90,90):spotFor();goTo(o,gu,edge(gu)-inset(A)-(deep()?rnd(0,8):rnd(4,70)))}if(!boss)boss=o;bank.push(o)}
    return true}
  // how far from the water its middle has to be, walking along it
  function inset(A){return A.w*K(A)+(A.bird?9:8)}
  function airborne(id,A,o){var q={A:A,id:id,h:0,u:0,v:0,ph:R()*6,t:0,glide:false,gt:rnd(.6,2.4),seed:R()*90,alt:A.alt,altTo:A.alt,sp:A.sp,v1:A.sp,vh:0,roll:0,tuck:0,life:rnd(16,38),beat:rnd(.88,1.14)};for(var k in o)q[k]=o[k];q.h0=q.h;air.push(q);return q}
  // A heron comes in low, puts its feet down and folds up
  function flyIn(id){var A=AIR.heronfly;if(!A||!around(A))return false;var u=spotFor(),s=env.wall?-1:env.wallR?1:R()<.5?1:-1;airborne('heronfly',A,{u:s>0?env.u0-90:env.u1+90,v:edge(u)+rnd(60,190),h:s>0?-.1:3.24,mode:'land',tu:u,tv:edge(u)+rnd(2,8),into:id});return true}
  function takeOff(o){var A=o.A.bird==='heron'?AIR.heronfly:o.A.bird==='crane'?AIR.cranefly:null;if(!A||!around(A))return false;airborne(o.A.bird==='heron'?'heronfly':'cranefly',A,{u:o.u,v:o.v,h:o.h,h0:R()<.5?rnd(-.5,.4):Math.PI+rnd(-.4,.5),alt:2,sp:14,mode:'go',life:0,told:1});if(cb.ring&&o.A.wade)cb.ring(o.u,o.v);return true}

  function addAir(id){var A=AIR[id];if(!A||!around(A))return false;var fl=A.flock?A.flock[0]+Math.floor(R()*(A.flock[1]-A.flock[0]+1)):1,s=R()<.5?1:-1,h=(s>0?0:Math.PI)+rnd(-.45,.45),boss=null,i,o,u0=s>0?env.u0-130:env.u1+130,v0=A.low?mid(700)+rnd(-60,60):rnd(60,420),
      mode=id==='swallow'?'hawk':id==='songbirds'?'hop':id==='kingfisher'?'fish':id==='osprey'&&R()<.6?'fish':A.soar&&env.t>.1&&env.t<.88&&R()<.75?'soar':A.vee||A.flock&&A.neck?'vee':'go';
    if(mode==='hop'&&!perches().length)mode='go';if(id==='songbirds')fl=2+Math.floor(R()*4);
    for(i=0;i<fl;i++){var k=Math.ceil(i/2),sd=i%2?1:-1;
      o=airborne(id,A,{u:u0-s*i*rnd(16,46),v:v0+(i?rnd(-50,50):0),h:h+(i?rnd(-.12,.12):0),mode:mode,lead:boss,lag:-k*A.span*rnd(.55,.75),side:sd*k*A.span*rnd(.5,.68),cu:rnd(env.u0+240,env.u1-240),cv:rnd(90,380),turn:R()<.5?1:-1,rad:rnd(70,135)});
      if(mode==='vee'){o.life=0;if(boss){o.h=boss.h;o.u=boss.u+Math.cos(h)*o.lag-Math.sin(h)*o.side;o.v=boss.v+Math.sin(h)*o.lag+Math.cos(h)*o.side}}
      if(mode==='hawk')o.life+=rnd(0,14);if(mode==='fish')o.tries=1+Math.floor(R()*3);if(mode==='hop'){o.trees=1+Math.floor(R()*4);nextTree(o)}
      if(!boss)boss=o}
    if(A.say&&cb.say)cb.say(A.say);return true}
  function mid(u){return(env.river.far(u)+env.river.near(u))/2}
  function perches(){return(env.trees||[]).filter(function(t){return t.r>20&&t.u>env.u0+20&&t.u<env.u1-20&&t.v>-10&&t.v<S.V+10})}
  function nextTree(o){var L=perches().filter(function(t){var d=Math.hypot(t.u-o.u,t.v-o.v);return t!==o.tree&&d>70});if(o.lead&&o.lead.tree&&R()<.7)L=L.filter(function(t){return Math.hypot(t.u-o.lead.tree.u,t.v-o.lead.tree.v)<150});if(!L.length)L=perches();o.tree=pick(L);o.tu=o.tree.u+rnd(-.4,.4)*o.tree.r;o.tv=o.tree.v+rnd(-.4,.4)*o.tree.r;o.alt=o.alt||8}

  function addSwim(id){var A=SWIM[id];if(!A||!around(A))return false;
    var fishy=A.kind==='salmon',duck=A.kind==='duck',brood=id==='merganser'&&env.land==='vermont'&&env.season!=='winter'&&env.season!=='fall',n=brood?6+Math.floor(R()*3):A.n[0]+Math.floor(R()*(A.n[1]-A.n[0]+1)),up=fishy||!!env.river.dam||(brood?false:R()<(duck?.35:.5)),gap=(A.front+A.back)*K(A),boss=null,i,mates=[],fly=duck&&!brood&&!env.river.dam&&R()<.38,
      q=brood?rnd(.18,.36):fishy?rnd(.35,.6):R()<.7?rnd(.12,.34):rnd(.6,.76);
    for(i=0;i<n;i++){var o={A:A,id:id,up:up,t:R()*30,look:0,lookTo:0,male:!brood&&(i===0||i>2&&R()<.4),s:brood&&i?.42:1,seed:R()*90,mood:'go',mt:rnd(1,5),pace:1,pad:0,dip:0,sunk:0,h:up?Math.PI:0,vu:0,vv:0,acts:fishy?0:3+Math.floor(R()*7),
        lead:brood?mates[i-1]||null:boss,back:brood?(i>1?gap*.42:gap*.74):gap*rnd(.7,1.5),side:brood?0:(i%2?1:-1)*rnd(16,40),chick:brood&&i>0};
      o.u=(up?env.u1+70:env.u0-80)+(up?1:-1)*i*(brood?gap*.42:fishy?gap*.6+rnd(0,9):gap*1.05+rnd(2,16));o.q=q+(i&&!brood?rnd(-.08,.08):0);o.v=S.lerp(env.river.far(o.u),env.river.near(o.u),o.q);o.gu=o.u;o.gq=o.q;if(env.river.dam){o.gu=env.u1-rnd(220,480);o.mt=rnd(9,14)}if(!boss)boss=o;mates.push(o)}
    if(fly)comeDown(mates);else swim=swim.concat(mates);return true}
  // Ducks come in on set wings, against the current, and plow to a stop on their feet
  function comeDown(L){var up=R()<.8,u0=rnd(env.u0+260,env.u1-260),b0=null;if(env.ang&&Math.abs(u0-env.ang.u)<230)u0=env.ang.u+(u0<env.ang.u?-1:1)*rnd(240,330);L.forEach(function(o,i){var id=WINGS[o.id],A=AIR[id];o.u=u0+i*rnd(24,60)*(up?1:-1);o.gq=o.q=Math.max(.12,Math.min(.75,L[0].q+(i?rnd(-.12,.12):0)));o.v=S.lerp(env.river.far(o.u),env.river.near(o.u),o.gq);o.h=up?Math.PI:0;o.mt=rnd(1.5,4);o.mood='rest';
      var f=airborne(id,A,{u:up?env.u1+120+i*70:env.u0-120-i*70,v:o.v+rnd(-150,40),h:o.h,mode:'land',tu:o.u,tv:o.v,sit:o,told:0});b0=b0||f})}
  /* Up and off: heads up, then a run along the top of the water, wings slapping, and away together */
  function flush(o,u){var boss=o.lead||o;swim.forEach(function(q){if((q===boss||q.lead===boss)&&!q.chick&&q.mood!=='flush'){q.mood='flush';q.mt=q===o?rnd(.18,.4):rnd(.3,.9);q.fu=u}})}
  function liftOff(o){var id=WINGS[o.id],A=AIR[id],b=o.lead&&o.lead.wing||null,s=o.fu===undefined?(R()<.5?1:-1):o.u<o.fu?-1:1;if(b&&air.indexOf(b)<0)b=null;o.wing=airborne(id,A,{u:o.u,v:o.v,h:o.h,h0:b?b.h0:(s>0?0:Math.PI)+rnd(-.22,.22),alt:.5,sp:A.sp,mode:'go',life:0,told:1,lead:b,run:rnd(.7,1.1)*(o.id==='mallard'?.25:1)});o.wing.sp=30;if(cb.splash)cb.splash(o.u,o.v,o.id==='mallard'?.5:.35)}
  function choose(list,f){for(var i=0;i<12;i++)if(f(pick(list)))return}
  function see(o,A){if(o.told||!cb.seen||A.quiet)return;o.told=1;cb.seen(A.see||o.id,A.name,o.u,o.v)}

  /* ---------- On the bank ---------- */
  function mood(o,m,t){o.mood=m;o.mt=t===undefined?rnd(2,5):t;o.sub=0}
  // out from under the trees, where you can see it
  function open(u,v){return!(env.trees||[]).concat(env.bushes||[]).some(function(t){return Math.hypot(t.u-u,t.v-v)<t.r*.95})&&!(env.blocks||[]).some(function(b){return Math.hypot(b.u-u,b.v-v)<b.r+8})}
  function goTo(o,u,v){for(var i=0;i<7;i++){aimAt(o,u+(i?rnd(-1,1)*i*30:0),v+(i?rnd(-.6,1)*i*18:0));if(open(o.gu,o.gv))return}}
  function aimAt(o,u,v){var z=inset(o.A);o.gu=Math.max(lo()+20,Math.min(hi()-20,u));var e=edge(o.gu)-z;o.gv=deep()?Math.max(e-10,Math.min(e,v)):Math.max(env.v0+30,Math.min(e,v))}
  // what it does next
  function decide(o){var A=o.A,m,b=o.lead,z=size(A);
    if(b&&bank.indexOf(b)<0)o.lead=b=null;
    if(o.next){o.next=0;leave(o);return}if(b&&(b.mood==='leave'||b.mood==='bolt')){mood(o,'watch',rnd(.3,2.2));o.next=1;return}
    if(!b&&(--o.acts<0||o.t-o.t0>o.life)){leave(o);return}
    // somebody standing in the river close by: a long look, then it feeds off the other way
    if(!b&&env.ang&&!A.wade){var ax=o.u-env.ang.u,ad=Math.hypot(ax,o.v-env.ang.v);if(ad<120+150*A.way.shy){if(o.mood!=='watch'){mood(o,'watch',rnd(1.4,3.2));o.eye=1;return}if(R()<.8){goTo(o,o.u+(ax<0?-1:1)*rnd(120,260),o.v-rnd(0,70));mood(o,'wander',14);o.hurry=R()<.3*A.way.shy?1:0;return}}}o.eye=0;
    if(b&&Math.hypot(b.u-o.u,b.v-o.v)>z*4.4){goTo(o,b.u+rnd(-1,1)*z*2.2,b.v+rnd(-.6,1)*z*1.4);mood(o,'wander',12);o.hurry=R()<.4?1:0;return}
    m=o.mood==='drink'&&R()<.6?'watch':want(o);if(b&&R()<.35&&b.mood!=='itch'&&A.way.do[b.mood])m=b.mood;
    mood(o,m);o.hurry=0;
    if(m==='wander'){o.mt=16;goTo(o,o.u+(R()<.5?-1:1)*rnd(50,260),o.v+rnd(-70,70));o.hurry=A.g.trunk==='dog'?R()<.7:R()<.12}
    if(m==='dash'){o.mt=3;goTo(o,o.u+(R()<.5?-1:1)*rnd(30,110),o.v+rnd(-30,30));o.hurry=1}
    if((m==='graze'||m==='sniff'||m==='itch'||m==='watch')&&!A.wade&&!open(o.u,o.v)&&R()<.85){mood(o,'wander',10);goTo(o,o.u+rnd(-90,90),o.v+rnd(-20,60));return}
    if(m==='graze'){o.mt=rnd(4,13);o.sub=rnd(.8,3)}
    if(m==='sniff'){o.mt=rnd(4,11);o.sub=0}
    if(m==='watch')o.mt=rnd(1.2,5);
    if(m==='itch'){o.mt=rnd(1.4,3.4);o.side=R()<.5?-1:1}
    if(m==='pounce'){o.mt=2.7;o.sub=0}
    if(m==='bed'){o.mt=rnd(14,32);o.life+=o.mt;o.sub=rnd(2,5)}
    if(m==='scrape')o.mt=rnd(1.4,3);
    if(m==='stalk')o.mt=rnd(6,16);if(m==='still')o.mt=rnd(4,13);if(m==='preen')o.mt=rnd(3,7);
    if(m==='drink'){var u=Math.max(lo()+30,Math.min(hi()-30,o.u+rnd(-90,90)));if((env.logs||[]).some(function(l){return Math.abs(l-u)<70})){mood(o,'watch');return}
      o.gh=1.57+rnd(-.75,.75);if(deep())o.gh=R()<.5?.4:2.74;o.gu=u;var rc=A.front*K(A)*(A.bird?.9:1);o.gv=edge(u+Math.cos(o.gh)*rc)-Math.sin(o.gh)*rc+(A.bird?2:4);o.mt=26;o.sub=0}}
  function leave(o){var A=o.A;if(A.bird&&A.bird!=='turkey'&&R()<.75&&takeOff(o)){o.gone=1;return}mood(o,'leave',60);
    if(!deep()&&!A.wade&&R()<.55&&!o.lead){o.gu=o.u+rnd(-140,140);o.gv=env.v0-size(A)*2-20;o.out='up'}
    else{if(A.id==='marmot')o.hurry=1;var L=env.wall?1:env.wallR?-1:o.lead&&o.lead.out==='L'?-1:o.lead&&o.lead.out==='R'?1:R()<.5?-1:1;if(o.lead&&o.lead.out==='up'){o.gu=o.lead.gu+rnd(-40,40);o.gv=o.lead.gv;o.out='up'}else{o.out=L<0?'L':'R';o.gu=L<0?env.u0-size(A)*2-60:env.u1+size(A)*2+60;o.gv=null}}}
  // Something splashed. Heads come up first; then the shy ones go
  function alarm(o,u,v,k){if(o.mood==='bolt'||o.scare>0)return;var d=Math.hypot(o.u-u,o.v-v);if(d>260*k)return;o.lookTo=Math.max(-1.2,Math.min(1.2,turnBy(o.h,Math.atan2(v-o.v,u-o.u))));o.lookT=1.6;
    if(R()<o.A.way.shy*k*(d<130?.6:.22)){mood(o,'freeze',rnd(.35,.9));o.fu=u}else if(o.mood!=='leave'&&o.mood!=='come')mood(o,'watch',rnd(1.5,3.5))}
  function stepLand(o,dt){var A=o.A,W=A.way,want=0,going=o.mood==='leave'||o.mood==='bolt',wantH=null,z=size(A),up=0,low=0,run=0,bendTo=0,du,dv,d,slowTurn=0;o.t+=dt;o.mt-=dt;o.scare=Math.max(0,(o.scare||0)-dt);
    if(o.wait>0){o.wait-=dt;return false}
    if(o.t0===undefined){o.t0=o.t;o.gone1=0;o.life=rnd(35,95)}o.gone1=going?(o.gone1||0)+dt:0;var m=o.mood,e;
    if(m==='leave'&&A.wade&&o.gone1>14&&takeOff(o))return true; // a wading bird with a boulder in its way flies
    if(m==='come'||m==='wander'||m==='leave'||m==='dash'||m==='bolt'){
      if(A.wade){e=edge(o.gu)+o.q;o.gv=e}else if(o.gv===null||o.gv===undefined)o.gv=null;
      var tu=o.gu,tv=o.gv===null?edge(o.u+(o.gu>o.u?60:-60))-inset(A)-6-14*(1+drift(o.t*.2,o.k*9)):o.gv;du=tu-o.u;dv=tv-o.v;if(o.gv===null||A.wade){du=du>0?Math.min(du,70):Math.max(du,-70)}if(A.wade)dv=edge(o.u+du*.6)+o.q-o.v;d=Math.hypot(tu-o.u,o.gv===null?0:tv-o.v);wantH=Math.atan2(dv,du)+drift(o.t*.5,o.k*13)*.32;
      want=m==='bolt'?W.run:o.hurry||m==='dash'?2.1:1;if(m!=='bolt'&&m!=='dash')want*=.86+.3*drift(o.t*.35,o.k*5);
      // it stops along the way to look and listen, more often the shyer it is
      if(m!=='bolt'&&!o.hurry&&o.gone1<16&&(o.hold=(o.hold===undefined?rnd(2,7):o.hold)-dt)<0){want=0;up=1;wantH=null;if(o.hold<-o.pause){o.hold=rnd(2.5,9)/(.5+W.shy);o.pause=rnd(.5,2.6)}}if(o.pause===undefined)o.pause=rnd(.6,2.2);
      if(d<Math.max(14,z*.4)&&m!=='leave'&&m!=='bolt')decide(o);else if(m==='come'?o.t-o.t0>30:o.mt<0&&m!=='leave'&&m!=='bolt')decide(o);
      if(m==='bolt'){run=1;up=.3}else if(want>1.7)run=.35;if(W===WAYS.bear||W===WAYS.dog)low=.35}
    else if(m==='freeze'){up=1;if(o.mt<0){if(A.bird&&A.bird!=='turkey'&&takeOff(o))return true;
        mood(o,'bolt',60);o.scare=20;if(!deep()&&!A.wade&&R()<.6){o.gu=o.u+(o.u<o.fu?-1:1)*rnd(30,190);o.gv=env.v0-z*2-20}else{o.gu=(env.wall?1:env.wallR?-1:o.u<o.fu?-1:1)>0?env.u1+z*2+60:env.u0-z*2-60;o.gv=null}}}
    else if(m==='watch'){up=1;if(o.eye&&env.ang){o.lookTo=Math.max(-1.3,Math.min(1.3,turnBy(o.h,Math.atan2(env.ang.v-o.v,env.ang.u-o.u))));o.lookT=.5}if(o.mt<0)decide(o)}
    else if(m==='bed'){o.sub-=dt;if(o.sub<0)o.sub=rnd(4,9);up=o.sub<1.6?.8:.15;if(o.mt<0)decide(o)}
    else if(m==='graze'){low=1;o.sub-=dt;if(o.sub<0){o.sub=rnd(1.2,4.2);o.gs=rnd(.6,1.5);o.gh=o.h+rnd(-.9,.9)}if((o.gs=(o.gs||0)-dt)>0){want=A.bird?.8:.45;wantH=o.gh}if(R()<dt*.10){up=1;low=0;o.nod=rnd(.6,1.8)}if((o.nod=(o.nod||0)-dt)>0){up=.8;low=0}if(o.mt<0)decide(o)}
    else if(m==='sniff'){low=.9;o.sub-=dt;if(o.sub<0){o.sub=rnd(.7,2.6);o.gh=o.h+rnd(-1.3,1.3);o.gs=R()<.72?1:0}want=o.gs?.62:0;wantH=o.gh;if(o.mt<0)decide(o)}
    else if(m==='itch'){o.lookTo=o.side*1.5;o.lookT=.4;bendTo=o.side*.16;if(o.mt<0)decide(o)}
    else if(m==='scrape'){low=.8;o.dig=1;if(o.mt<0)decide(o)}
    else if(m==='pounce'){var p=2.7-o.mt; // creeps up and holds, goes up and over, then noses about for it
      if(p<1.2){low=.5;want=p<.5?.35:0;up=p>.7?.6:0}else if(p<1.75){var j=(p-1.2)/.55;o.z=Math.sin(j*Math.PI)*A.g.H*K(A)*.8;o.u+=Math.cos(o.h)*62*dt;o.v+=Math.sin(o.h)*62*dt;run=1;o.gait=1}else{o.z=0;low=1;o.lookTo=Math.sin(o.t*13)*.35;o.lookT=.2}if(o.mt<0){o.z=0;decide(o)}}
    else if(m==='drink'){du=o.gu-o.u;dv=o.gv-o.v;d=Math.hypot(du,dv);if(!o.sub){if(d>9){wantH=Math.atan2(dv,du);want=Math.min(1,.35+d/60);if(o.mt<8)decide(o)}else{o.sub=1;o.mt=rnd(6,14);o.sip=rnd(2,4)}}
      else{wantH=o.gh;slowTurn=1;if(Math.abs(turnBy(o.h,o.gh))<.2){o.sip-=dt;if(o.sip<-o.rest){o.sip=rnd(1.6,4.6);o.rest=rnd(.5,2)}if(o.rest===undefined)o.rest=1;if(o.sip>0){low=1;if(cb.ring&&R()<dt*.5&&!A.bird)cb.ring(o.u+Math.cos(o.h)*(A.front*K(A)+3),o.v+Math.sin(o.h)*(A.front*K(A)+3),.5)}else up=.9}
        if(o.mt<0){decide(o)}}}
    else if(m==='stalk'){ // a heron fishing: one slow step, wait, another
      o.sub-=dt;if(o.sub<-(o.rest||1)){o.sub=rnd(.5,1.1);o.rest=rnd(.7,4);if(R()<.18)o.way=-(o.way||1);if(R()<.3)o.q=Math.max(0,Math.min(20,o.q+rnd(-7,8)))}if(!o.way)o.way=Math.cos(o.h)>0?1:-1;if(o.u<lo()+90)o.way=1;if(o.u>hi()-90)o.way=-1;
      wantH=Math.atan2(edge(o.u+o.way*26)+o.q-o.v,o.way*26)+.22*o.way;if(o.sub>0)want=1.5;if(o.jab>0)want=0;else if(o.sub<-.6&&R()<dt*.13)o.jab=1.1;if(o.mt<0&&!(o.jab>0))decide(o)}
    else if(m==='still'){if(!(o.jab>0)&&R()<dt*.12)o.jab=1.1;if(o.mt<0&&!(o.jab>0))decide(o)}
    else if(m==='preen'){o.lookTo=1.3*Math.sin(o.t*.9+o.k*9)+.2*Math.sin(o.t*11);o.lookT=.3;if(o.mt<0)decide(o)}
    if(m!=='scrape')o.dig=0;if(o.gone)return true;
    if(o.jab>0){var j0=o.jab;o.jab-=dt;if(j0>.62&&o.jab<=.62&&cb.ring)cb.ring(o.u+Math.cos(o.h)*A.front*K(A),o.v+Math.sin(o.h)*A.front*K(A),.8)}
    // keep clear of buildings, boulders and each other
    var down=m==='bed'?1:0;o.bed=o.bed||0;if(down?o.pace<.05:o.bed>0)o.bed=Math.max(0,Math.min(1,o.bed+(down?dt/2.2:-dt/(m==='bolt'||m==='freeze'?.45:1.5))));if(o.bed>.12&&!down)want=0; // it has to get its legs under it first
    if(want&&wantH!==null){var px=0,py=0;(o.id==='bighorn'?[]:env.blocks||[]).forEach(function(b){var x=o.u-b.u,y=o.v-b.v,q=Math.hypot(x,y),k=b.r+A.w*K(A)+6;if(q<k+18&&q>.1&&o.gone1<16){px+=x/q*(k+18-q)/18;py+=y/q*(k+18-q)/18}});
      bank.forEach(function(b){if(b===o)return;var x=o.u-b.u,y=o.v-b.v,q=Math.hypot(x,y),k=z*(A.bird?1.15:1.9);if(q<k&&q>.1&&o.gone1<16){px+=x/q*(k-q)/k*1.4;py+=y/q*(k-q)/k*1.4}});if(px||py)wantH=Math.atan2(Math.sin(wantH)+py*1.2,Math.cos(wantH)+px*1.2)}
    // legs take time to get going and to stop; it can't turn on a dime, and it leans its whole body into a turn
    var dh=wantH===null?0:turnBy(o.h,wantH);if(want&&Math.abs(dh)>1&&m!=='bolt')want*=.45;if(slowTurn&&Math.abs(dh)>.12)slowTurn=.4;else slowTurn=0;
    o.pace+=(want-o.pace)*Math.min(1,dt*(want>o.pace?m==='bolt'?6:1.9:3.2));if(o.pace<.02&&!want)o.pace=0;
    var tr=Math.max(-1,Math.min(1,dh*2))*(o.pace>.05?(1.15+.5*Math.min(2,o.pace))*Math.min(1,.4+o.pace):slowTurn*1.4)*(A.in>80?.65:A.in<42?1.7:1);o.vh=near0(o.vh||0,tr,dt*5);o.h+=o.vh*dt;
    var sp=o.sp*o.pace,ou=o.u,ov=o.v,piv=A.len*K(A)*.2*o.vh*dt;o.u+=Math.cos(o.h)*sp*dt-Math.sin(o.h)*piv;o.v+=Math.sin(o.h)*sp*dt+Math.cos(o.h)*piv; // the front end swings round, the hindquarters follow
    // shoulder to shoulder is close enough: whoever crowds a neighbor shuffles over
    bank.forEach(function(b){if(b===o||b.wait>0)return;var x=o.u-b.u,y=o.v-b.v,q=Math.hypot(x,y)||1,near1=z*(A.bird?1.05:.85);if(q<near1){var pu=Math.min(26,(near1-q)*1.6)*dt;o.u+=x/q*pu;o.v+=y/q*pu}
      // shoulder to shoulder at the closest, never through each other: nose, middle and rump each keep their own room
      if(q<z*3&&!A.bird&&o.v>env.v0-z){var m1=9e9,i1,j1,zz=z*2;for(i1=-1;i1<2;i1++)for(j1=-1;j1<2;j1++)m1=Math.min(m1,Math.hypot(x+(Math.cos(o.h)*i1-Math.cos(b.h)*j1)*zz*.33,y+(Math.sin(o.h)*i1-Math.sin(b.h)*j1)*zz*.33));
        if(m1<zz*.31&&o.bed<.4){pu=Math.min(55*dt,(zz*.31-m1)*.3);o.u+=x/q*pu;o.v+=y/q*pu}
        if(m1<zz*.42&&m!=='bolt'&&x*Math.cos(o.h)+y*Math.sin(o.h)<-z*.5)o.pace=Math.min(o.pace,Math.max(0,(m1/zz-.26)*6))}}); // the one behind waits its turn
    if(!A.wade&&m!=='drink'){var nose=Math.max(0,Math.sin(o.h))*A.front*K(A)*.8;e=edge(o.u+Math.cos(o.h)*A.front*K(A)*.5)-Math.max(inset(A),nose+5);e=Math.min(e,edge(o.u)-inset(A));if(o.v>e)o.v+=(e-o.v)*Math.min(1,dt*3);if(deep()&&o.v<e-16)o.v+=(e-16-o.v)*Math.min(1,dt*2)}else if(A.wade){e=edge(o.u)+o.q;o.v+=(e-o.v)*Math.min(1,dt*(o.pace>.1?1.5:.0))}
    tread(o,K(A),dt,ou,ov);o.gait=near0(o.gait,Math.min(1,o.pace*1.3),dt*7);o.hl=near0(o.hl||0,o.pace>.05||Math.abs(o.vh)>.1?Math.max(-.65,Math.min(.65,dh*.7)):0,dt*4); // it looks where it's going before it gets there
    o.moving=o.gait>.08;
    if(m==='bolt'&&A.g.trunk==='deer')o.z=near0(o.z,Math.max(0,Math.sin(o.step*TAU))*A.g.H*K(A)*.24,dt*18);else if(m!=='pounce')o.z=near0(o.z,0,dt*6);
    o.flag=near0(o.flag,m==='bolt'||m==='freeze'&&o.mt<.25?1:0,dt*6);o.sit=near0(o.sit||0,A.id==='marmot'&&m==='watch'&&o.pace<.05?1:0,dt*5);o.run=near0(o.run,run,dt*5);o.up=near0(o.up,up,dt*(A.bird?9:4));o.low=near0(o.low,low,dt*(A.bird?11:3));o.bend=near0(o.bend,bendTo+Math.max(-.2,Math.min(.2,o.vh*.2)),dt*5);
    // eyes and ears: birds snap their heads round, the rest swing them
    o.lookT-=dt;if(o.lookT<0){o.lookT=up>.5?rnd(.5,2.2):rnd(.8,3.4);o.lookTo=up>.5?rnd(-1.05,1.05):low>.5?rnd(-.4,.4):rnd(-.35,.35)}o.look=near0(o.look,o.lookTo,dt*(A.bird?14:up>.5?6:3.4));
    if(o.u>env.u0+120&&o.u<env.u1-120&&o.v>env.v0+10)see(o,A);
    return(m==='leave'||m==='bolt')&&(o.u<env.u0-z-30||o.u>env.u1+z+30||o.v<env.v0-z-14)}

  /* ---------- On the water ---------- */
  function hide(o,t){o.mood='under';o.mt=t;o.dipT=0;if(cb.ring)cb.ring(o.u,o.v,.9)}
  function stepSwim(o,dt,F){var A=o.A,a=env.river.far(o.u),b=env.river.near(o.u),L=A.len*K(A)*o.s,fishy=A.kind==='salmon',duck=A.kind==='duck',b0=o.lead,sp=0,wantH=o.h,du,dv,d;o.t+=dt;o.mt-=dt;env.river.flow(o.u,o.v,F);if(b0&&swim.indexOf(b0)<0)b0=o.lead=null;if(o.chick&&!b0){o.mood='away';o.mt=99}
    if(fishy){ // it holds in the current, surges, and falls back a little
      if(o.mt<0){o.mt=R()<.45?rnd(.5,1.4):rnd(1.4,5);o.surge=R()<.45?rnd(30,62):rnd(-4,22);o.gq=Math.max(.2,Math.min(.72,o.gq+rnd(-.1,.1)))}
      o.pace=near0(o.pace,o.surge||14,dt*2.4);dv=S.lerp(a,b,o.gq)-o.v+drift(o.t,o.seed)*10;o.vv=near0(o.vv,dv*.9,dt*2);o.vv=Math.max(-26,Math.min(26,o.vv));o.u-=o.pace*dt;o.v+=o.vv*dt;o.h=near0(o.h,Math.PI-Math.atan2(o.vv,30+Math.abs(o.pace)),dt*4);if(o.u>env.u0+120&&o.u<env.u1-120)see(o,A);return o.u<env.u0-120}
    // what it's up to
    if(o.mt<0&&!o.chick){var q=R();if(o.mood==='under'){if(cb.ring)cb.ring(o.u,o.v,.8);o.mood='up';o.mt=rnd(.6,1.4)}
      else if(o.mood==='flush'){liftOff(o);return true}
      else if(o.acts<=0){if(duck&&!o.lead&&!swim.some(function(q){return q.chick})&&!env.shut&&R()<.45)flush(o);else{o.mood='away';o.mt=60}}
      else{o.acts--;o.gq=Math.max(.08,Math.min(.8,(o.lead?o.lead.gq:o.gq)+rnd(-.16,.16)));o.gu=o.u+rnd(-150,230)*(o.up?-1:1);
        if(duck)o.mood=o.id==='merganser'?(q<.30?'dive':q<.62?'go':q<.78?'rest':q<.9?'preen':'flap'):(q<.30?'dabble':q<.42&&o.id!=='goose'?'tip':q<.68?'go':q<.84?'rest':q<.94?'preen':'flap');
        else if(A.kind==='otter')o.mood=q<.45?'dive':q<.85?'go':'rest';else o.mood=q<.62?'go':q<.88?'rest':'dive';
        o.mt=o.mood==='go'?rnd(3,8):o.mood==='flap'?1.5:o.mood==='tip'?rnd(1.6,3.4):rnd(2,6);if(o.mood==='dive'){o.mt=.45}}}
    if(o.mood==='dive'&&o.mt<.02&&!o.chick){o.gu=o.u+rnd(-1,1)*110;o.gq=Math.max(.08,Math.min(.8,o.gq+rnd(-.2,.2)));hide(o,rnd(2.2,A.kind==='beaver'?7:5.4))}
    var m=o.mood;o.sunk=near0(o.sunk,m==='under'?1:0,dt*(m==='under'?9:5));o.dip=near0(o.dip,m==='dive'?.7:m==='tip'?1:0,dt*(m==='tip'?4:7));o.dab=near0(o.dab||0,m==='dabble'?Math.max(0,Math.min(1,.55+.9*Math.sin(o.t*1.7+o.seed))):0,dt*8);o.alert=near0(o.alert||0,m==='hurry'||m==='flush'?1:0,dt*7);o.slap=Math.max(0,(o.slap||0)-dt*2.4);o.flap=m==='flap'?Math.min(1,(1.5-o.mt)*3,o.mt*3):0;
    if(m==='flush'){sp=F.u*.5;wantH=o.fu===undefined?o.h:Math.atan2(0,o.u-o.fu)}
    else if(m==='hurry'){sp=92;wantH=o.fh+drift(o.t*2,o.seed)*.4}
    else if(m==='away'){sp=26+(o.up?F.u*.75:0);wantH=(o.up?Math.PI:0)+drift(o.t*.5,o.seed)*.25;var aim=S.lerp(a,b,o.gq)-o.v;wantH+=Math.max(-.7,Math.min(.7,aim*.02))*(o.up?-1:1)}
    else if(m==='go'||m==='under'){du=o.gu-o.u;dv=S.lerp(env.river.far(o.gu),env.river.near(o.gu),o.gq)-o.v;d=Math.hypot(du,dv);sp=d<14?0:(m==='under'?38:A.kind==='otter'?40:25)*Math.min(1,d/40+.3)+F.u*(du<0?.8:0);wantH=Math.atan2(dv-F.v,du-F.u*.3)+drift(o.t*.6,o.seed)*.35}
    else if(m==='dabble'){sp=9+F.u*.6;wantH=Math.PI+drift(o.t*.4,o.seed)*1.4}
    else{sp=F.u*.55;wantH=Math.PI+drift(o.t*.22,o.seed)*1.6} // nose upstream, paddling just enough
    // stay with whoever's leading
    if(b0&&m!=='under'&&m!=='dive'&&m!=='hurry'){var bx=b0.u-Math.cos(b0.h)*o.back-Math.sin(b0.h)*o.side,by=b0.v-Math.sin(b0.h)*o.back+Math.cos(b0.h)*o.side;du=bx-o.u;dv=by-o.v;d=Math.hypot(du,dv);
      if(o.chick){o.mood=b0.mood==='hurry'?'go':'go';o.late=near0(o.late||0,Math.max(0,drift(o.t*.8,o.seed)),dt*2);sp=b0.sunk>.5?6:Math.min(74,Math.max(5,d*(1.6-o.late*1.1)+Math.hypot(b0.vu,b0.vv)*.8));wantH=d>5?Math.atan2(dv,du):b0.h}
      else if(d>L*2.4){sp=Math.max(sp,Math.min(58,16+d*.35));wantH=Math.atan2(dv,du)}}
    // around rocks, off the banks, and well clear of the angler
    o.off=m==='away'?(o.off||0)+dt:o.off||0;if(o.off>14)o.up=false;var px=0,py=0;if(o.off<28)env.river.rocks.forEach(function(r){var x=o.u-r.u,y=o.v-r.v,q=Math.hypot(x,y),k=r.r+L*.6+10;if(q<k+16){px+=x/q*(k+16-q)/12;py+=y/q*(k+16-q)/12}});
    if(env.ang){var ax=o.u-env.ang.u,ay=o.v-env.ang.v,aq=Math.hypot(ax,ay);if(aq<125){px+=ax/aq*(125-aq)/30;py+=ay/aq*(125-aq)/30}}
    var lo1=a+L*.5+5,hi1=b-L*.5-(o.u>430&&o.u<1040?70:22);if(o.v<lo1+14)py+=(lo1+14-o.v)/12;if(o.v>hi1-14)py-=(o.v-hi1+14)/12;
    if(px||py){wantH=Math.atan2(Math.sin(wantH)+py,Math.cos(wantH)+px);sp=Math.max(sp,16)}
    var dh=turnBy(o.h,wantH);o.vh=near0(o.vh||0,Math.max(-2.2,Math.min(2.2,dh*1.8))*(o.chick?1.7:1),dt*4);o.h+=o.vh*dt;
    // each stroke of the feet gives a small push
    o.pad+=dt*(1.2+sp*.05);var push=1+.22*Math.sin(o.pad*TAU);o.vu=near0(o.vu,Math.cos(o.h)*sp*push+F.u*.62,dt*2.4);o.vv=near0(o.vv,Math.sin(o.h)*sp*push+F.v*.5,dt*2.4);o.u+=o.vu*dt;o.v+=o.vv*dt;o.v=Math.max(lo1-4,Math.min(hi1+4,o.v));
    // and it never rides up over a rock or an island, it slides along the side
    env.river.rocks.forEach(function(r){var x=o.u-r.u,y=o.v-r.v,q=Math.hypot(x,y)||1,k=r.r+L*(r.isle?.42:.3);if(q<k&&o.off<50){o.u+=x/q*(k-q)*.5;o.v+=y/q*(k-q)*.5;var w=o.vu*x/q+o.vv*y/q;if(w<0){o.vu-=w*x/q;o.vv-=w*y/q}o.u+=(Math.cos(o.h)<0?-1:1)*(14+Math.min(40,o.off*2))*dt}});
    if(duck&&!o.lead&&o.off>20&&!env.shut&&m!=='flush'&&!swim.some(function(q){return q.chick}))flush(o);
    // the water it has just parted, carried off by the current
    o.trail=o.trail||[];o.trail.forEach(function(p){p.u+=F.u*dt*.6;p.v+=F.v*dt*.5});if(!o.trail.length||T-o.trail[o.trail.length-1].t>.08){o.trail.push({u:o.u+Math.cos(o.h)*L*.3,v:o.v+Math.sin(o.h)*L*.3,h:o.h,t:T,w:o.sunk>.4?0:Math.max(0,Math.min(1,((o.sp||0)-6)/24))});if(o.trail.length>24)o.trail.shift()}
    if(env.river.dam){var dl=env.river.dam(o.v)+54+L*.5;if(o.u<dl){o.u=dl;o.up=false;o.gu=Math.max(o.gu,dl+80)}} // up to the beaver dam, then back down
    o.sp=Math.hypot(o.vu-F.u*.62,o.vv-F.v*.5);
    if(R()<dt*(m==='rest'?.9:.5))o.lookTo=rnd(-.9,.9);if(m==='preen')o.lookTo=2.2*Math.sin(o.t*.7+o.seed)+.3*Math.sin(o.t*10);o.look=near0(o.look,o.lookTo,dt*(duck?8:4));
    if(o.u>env.u0+120&&o.u<env.u1-120&&o.sunk<.5)see(o,A);return o.u<env.u0-140||o.u>env.u1+140}

  /* ---------- In the air ---------- */
  function stepAir(o,dt){var A=o.A,wantH=null,rate=1.2,sp=A.sp,flapK=1,b=o.lead,du,dv,d,m=o.mode,still=0;o.t+=dt;o.life-=dt;if(b&&air.indexOf(b)<0)b=o.lead=null;
    if(m==='sit'){o.rest-=dt;if(o.rest<0){o.trees--;if(o.trees<0){o.mode='go';o.h0=R()<.5?rnd(-.7,.7):Math.PI+rnd(-.7,.7)}else{nextTree(o);o.mode='hop'}o.t0=o.t;o.h=Math.atan2(o.tv-o.v,o.tu-o.u)+rnd(-.5,.5)}return false}
    if(m==='soar'){ // round and round on the rising air, never quite the same circle, sliding downwind
      o.cu+=(6+8*drift(o.t*.1,o.seed))*dt;o.cv+=5*drift(o.t*.13,o.seed+4)*dt;du=o.cu-o.u;dv=o.cv-o.v;d=Math.hypot(du,dv);var rad=o.rad*(1+.32*drift(o.t*.21,o.seed+2)),c=Math.atan2(dv,du);wantH=d>rad*1.7?c:c-o.turn*1.5708+o.turn*Math.max(-.8,Math.min(.8,(d-rad)/50));rate=.95;
      o.gt-=dt;if(o.gt<0){o.glide=!o.glide;o.gt=o.glide?rnd(3,11):rnd(.7,2.2)}if(R()<dt*.02)o.turn=-o.turn;sp*=.82+.12*drift(o.t*.4,o.seed);if(o.life<0){o.mode='go';o.h0=o.h+rnd(-.6,.6)}}
    else if(m==='hawk'){ // swallows after insects: long swoops, sharp turns, a sip off the water
      if(!o.tu||Math.hypot(o.tu-o.u,o.tv-o.v)<34||(o.leg-=dt)<0){o.tu=rnd(env.u0+80,env.u1-80);if(R()<.6)o.tu=o.u+rnd(-300,300);o.tu=Math.max(env.u0+60,Math.min(env.u1-60,o.tu));o.tv=S.lerp(env.river.far(o.tu),env.river.near(o.tu),rnd(-.1,.9));o.leg=rnd(1.2,3);o.skim=R()<.25}
      wantH=Math.atan2(o.tv-o.v,o.tu-o.u)+drift(o.t*1.6,o.seed)*.7;rate=3.6;sp*=.85+.4*Math.min(1,Math.abs(o.vh)*.2)+.15*drift(o.t,o.seed);d=Math.hypot(o.tu-o.u,o.tv-o.v);o.altTo=o.skim&&d<120?1.5:A.alt*(1+.5*drift(o.t*.6,o.seed+3));if(o.skim&&d<38){o.skim=0;if(cb.ring)cb.ring(o.u,o.v,.5)}
      o.gt-=dt;if(o.gt<0){o.glide=!o.glide;o.gt=o.glide?rnd(.2,.9):rnd(.25,1.1)}if(o.life<0){o.mode='go';o.h0=o.h}}
    else if(m==='hop'){ // a burst of wingbeats up, wings shut, down, another burst: from tree to tree
      du=o.tu-o.u;dv=o.tv-o.v;d=Math.hypot(du,dv);wantH=Math.atan2(dv,du)+drift(o.t*1.3,o.seed)*Math.min(.6,d/200);rate=4;o.gt-=dt;if(o.gt<0){o.glide=!o.glide;o.gt=o.glide?rnd(.18,.36):rnd(.22,.5)}o.tuck=o.glide?.9:0;o.altTo=A.alt*(o.glide?.7:1.35);sp*=Math.min(1,.4+d/70);if(d<9){o.mode='sit';o.rest=rnd(1.2,9);o.vh=0;return false}if(o.t-(o.t0||0)>14)o.mode='go'}
    else if(m==='fish'){ // beats its way along, stops dead over something, and drops on it
      if(!o.st){if((o.seek=(o.seek||0)+dt)>14){o.mode='go';o.h0=o.h}if(!o.tu){o.tu=rnd(env.u0+200,env.u1-200);for(var j=0;j<6&&env.ang&&Math.abs(o.tu-env.ang.u)<130;j++)o.tu=rnd(env.u0+200,env.u1-200);o.tv=S.lerp(env.river.far(o.tu),env.river.near(o.tu),rnd(.15,.62));o.altTo=A.alt}
        du=o.tu-o.u;dv=o.tv-o.v;d=Math.hypot(du,dv);wantH=Math.atan2(dv,du);rate=id0(o)?2.6:1.5;sp*=Math.min(1,.25+d/90);if(d<16){o.seek=0;o.st='hover';o.ht=rnd(.8,2.6)}}
      else if(o.st==='hover'){still=1;flapK=1.5;o.u+=drift(o.t*2,o.seed)*5*dt;o.v+=drift(o.t*2,o.seed+5)*5*dt;wantH=Math.PI+drift(o.t,o.seed)*.4;o.ht-=dt;if(o.ht<0){if(R()<.32){o.st=0;o.tu=0;if(--o.tries<0){o.mode='go';o.h0=R()<.5?0:Math.PI}}else{o.st='drop';o.ht=0}}}
      else if(o.st==='drop'){still=1;o.ht+=dt;o.tuck=Math.min(1,o.ht*6);o.glide=true;o.alt=Math.max(0,o.alt-dt*(30+o.ht*260));o.altTo=0;if(o.alt<=0){o.st='wet';o.ht=id0(o)?.35:1;o.got=R()<.55;if(cb.splash)cb.splash(o.u,o.v,id0(o)?.35:1)}}
      else if(o.st==='wet'){still=1;o.tuck=.5;o.ht-=dt;flapK=1.2;o.glide=false;if(o.ht<0){o.st='rise';o.tuck=0;o.alt=1;o.h0=R()<.5?rnd(-.4,.4):Math.PI+rnd(-.4,.4)}}
      else{o.altTo=A.alt;wantH=o.h0;rate=1.6;flapK=1.35;sp*=.3+.7*Math.min(1,o.alt/A.alt);if(o.alt>A.alt*.8){o.st=0;o.tu=0;if(o.got||--o.tries<=0){o.mode='go'}}}
      if(o.st!=='drop'&&o.st!=='wet')o.glide=false}
    else if(m==='land'){du=o.tu-o.u;dv=o.tv-o.v;d=Math.hypot(du,dv);wantH=Math.atan2(dv,du);rate=1.5;sp*=o.sit?Math.max(.34,Math.min(1,d/330)):Math.max(.2,Math.min(1,d/170));o.altTo=Math.min(A.alt,d*(o.sit?.16:.22));o.glide=d<(o.sit?300:190)&&d>50;flapK=d<50?1.5:1;o.flare=Math.max(0,1-d/90);if(o.sit&&(o.seek=(o.seek||0)+dt)>25){o.u=o.tu;o.v=o.tv}if(d<(o.sit?14:9)){if(o.sit){var w=o.sit;w.u=o.u;w.v=o.v;w.h=o.h;w.vu=Math.cos(o.h)*o.sp*.8;w.vv=Math.sin(o.h)*o.sp*.8;w.told=o.told;if(cb.splash)cb.splash(o.u,o.v,.45);swim.push(w);return true}if(cb.ring)cb.ring(o.u,o.v);bank.push({A:LAND[o.into],id:o.into,t:0,seed:7,step:0,pace:0,gait:0,run:0,look:0,lookTo:0,lookT:1,up:1,low:0,bend:0,z:0,flag:0,lead:null,k:R(),male:true,sp:LAND[o.into].sp*Z,mood:'watch',mt:rnd(2,4),acts:3+Math.floor(R()*4),q:Math.max(1,o.v-edge(o.u)),u:o.u,v:o.v,h:o.h,told:o.told});return true}}
    else if(m==='vee'&&b){ // hold a place off the bird in front, drifting in and out of it
      var g1=o.lag+drift(o.t*.33,o.seed)*A.span*.16,s1=o.side+drift(o.t*.27,o.seed+6)*A.span*.13,bu=b.u+Math.cos(b.h)*g1-Math.sin(b.h)*s1,bv=b.v+Math.sin(b.h)*g1+Math.cos(b.h)*s1,al=(bu-o.u)*Math.cos(b.h)+(bv-o.v)*Math.sin(b.h),ac=-(bu-o.u)*Math.sin(b.h)+(bv-o.v)*Math.cos(b.h);wantH=b.h+Math.max(-.5,Math.min(.5,ac*.016));sp=(b.v1||A.sp)+Math.max(-22,Math.min(22,al*.8));rate=1.6}
    else{ // going somewhere, though not in a ruler-straight line
      if(o.run>0){o.run-=dt;o.altTo=1;flapK=1.25;o.slapT=(o.slapT||0)-dt;if(o.slapT<0){o.slapT=.13;if(cb.ring)cb.ring(o.u+rnd(-3,3),o.v+rnd(-3,3),.7)}}
      wantH=o.h0+drift(o.t*(A.vee?.12:.4),o.seed)*(A.vee?.16:A.bob||A.dart?.8:.34);rate=A.span<40?2.4:.9;sp*=1+.08*drift(o.t*.5,o.seed);if(!(o.run>0))o.altTo=A.alt;
      if(b&&!A.vee){du=b.u-o.u;dv=b.v-o.v;d=Math.hypot(du,dv);if(d>A.span*2.4)wantH=Math.atan2(dv,du);sp*=d>A.span*3?1.16:1}
      if(A.bob){o.gt-=dt;if(o.gt<0){o.glide=!o.glide;o.gt=o.glide?rnd(.18,.36):rnd(.22,.5)}o.tuck=o.glide?.9:0}
      else if(!A.vee||A.soar){o.gt-=dt;if(o.gt<0){o.glide=!o.glide&&R()<(A.soar?1:A.span<40?.45:.6);o.gt=o.glide?(A.soar?rnd(2,8):rnd(.4,1.5)):rnd(1.2,5)}}
      if(o.sp<sp-4){flapK=1.35;o.glide=false}}
    if(m!=='hop'&&m!=='fish'&&!A.bob)o.tuck=0;
    var dh=wantH===null?0:turnBy(o.h,wantH);o.vh=near0(o.vh,Math.max(-rate,Math.min(rate,dh*(rate>2?3:1.5))),dt*(rate>2?7:2.4));o.h+=o.vh*dt;o.roll=near0(o.roll,Math.max(-1,Math.min(1,o.vh/rate*1.1)),dt*4);
    o.sp=near0(o.sp,still?0:sp,dt*(still?5:o.sp<sp*.6?1.1:2.5));o.v1=o.sp;o.alt=o.st==='drop'?o.alt:near0(o.alt,o.altTo*(1+.05*Math.sin(o.t*.7+o.seed)),dt*(A.span<40?2.6:.9));
    o.gl=near0(o.gl===undefined?(o.glide?1:0):o.gl,o.glide?1:0,dt*(A.span<40?14:5));if(!o.glide||o.gl<.9){flapK*=o.beat*(1+.12*drift(o.t*.9,o.seed));o.ph+=dt*A.flap*TAU*flapK*(1-.18*Math.sin(o.ph))} // the downstroke takes longer than the up
    o.amp=near0(o.amp||1,o.alt<o.altTo*.75?1.25:o.st==='hover'?1.15:.9,dt*3);o.spread=near0(o.spread||0,m==='soar'||still||o.flare>.2?1:m==='hawk'?.5:Math.abs(o.roll)*.6,dt*3);o.eye=near0(o.eye||0,m==='fish'||m==='soar'?1:0,dt*2);o.lkT=(o.lkT||0)-dt;if(o.lkT<0){o.lkT=rnd(.8,3);o.lk=A.neck?0:rnd(-.5,.5)}o.look=near0(o.look||0,(o.lk||0)+Math.max(-.5,Math.min(.5,dh*.5)),dt*6);
    if(o.id==='vulture'&&o.glide)o.roll+=Math.sin(o.t*2.1+o.seed)*Math.max(0,drift(o.t*.5,o.seed))*dt*2.6; // it never does hold steady
    o.u+=Math.cos(o.h)*o.sp*dt;o.v+=Math.sin(o.h)*o.sp*dt;
    if(o.u>env.u0+130&&o.u<env.u1-130&&o.v>env.v0+20&&o.v<env.v1-20)see(o,A);
    return o.t>5&&(o.mode==='go'||o.mode==='vee')&&(o.u<env.u0-190||o.u>env.u1+190||o.v<env.v0-190||o.v>env.v1+190)}
  function id0(o){return o.id==='kingfisher'}

  function step(dt,t){if(!env)return;T+=dt;env.t=t;var i,o,A,far=env.river.far,near=env.river.near,F={u:0,v:0};
    // Now and then somebody turns up. Sometimes nobody does for a good while, and sometimes two come at once
    next-=dt;if(next<0){var busy=(bank.length?1:0)+(air.length?1:0)+(swim.length?1:0),q=R();next=Math.min(105,12-Math.log(1-R())*34);
      if(!busy||busy<2&&R()<.35){if(q<.46){if(!air.length)choose(region().air,addAir)}else if(q<.66&&env.width>150&&!env.noSwim){if(!swim.length)choose(region().swim,addSwim)}else if(!bank.length)choose(region().land,addBank)}}
    for(i=bank.length;i--;)if(stepLand(bank[i],dt))bank.splice(i,1);
    for(i=swim.length;i--;)if(stepSwim(swim[i],dt,F))swim.splice(i,1);
    for(i=air.length;i--;)if(stepAir(air[i],dt))air.splice(i,1);
    small.forEach(function(s){s.t+=dt;if(s.k==='flake'){s.v+=(14+s.z*13)*dt;s.u+=(8+Math.sin(s.t*1.4)*12)*dt;if(s.v>S.V){s.v=-5;s.u=R()*S.U}if(s.u>S.U)s.u-=S.U}
      else if(s.k==='dipper')stepDipper(s,dt);else if(s.k==='frog')stepFrog(s,dt);
      else if(s.k==='turtle'){s.w-=dt;var nk=s.st==='look'?1:s.st==='sun'?.25+.25*Math.sin(s.t*.3):.6;s.nk+=(nk-s.nk)*Math.min(1,dt*5);
        if(s.st==='sun'&&s.w<0){s.st='look';s.w=.8}else if(s.st==='look'&&s.w<0){s.st='slide'}else if(s.st==='slide'){s.x+=(16+s.x*1.6)*dt;if(s.x>38&&!s.wet){s.wet=1;if(cb.ring)cb.ring(s.u+Math.cos(s.h0)*44,s.v+Math.sin(s.h0)*44)}if(s.x>58){s.st='gone';s.w=rnd(26,44)}}
        else if(s.st==='gone'&&s.w<0){s.st='climb';if(cb.ring)cb.ring(s.u+Math.cos(s.h0)*46,s.v+Math.sin(s.h0)*46)}else if(s.st==='climb'){s.x-=7*dt;if(s.x<=0){s.x=0;s.wet=0;s.st='sun';s.w=rnd(40,90)}}}
      else if(s.k==='butterfly'){s.w=(s.w||0)-dt;if(s.sit>0){s.sit-=dt;return}if(s.w<0){s.w=rnd(.25,.9);if(R()<.09){s.sit=rnd(2,7);return}s.hd=(s.hd||R()*6)+rnd(-1.5,1.5);if(s.u<240)s.hd=0;if(s.u>1160)s.hd=3.1;s.go=rnd(14,42)}s.dir=near0(s.dir||0,s.hd||0,dt*4);s.u+=Math.cos(s.dir)*(s.go||20)*dt;s.off=Math.max(8,Math.min(84,s.off+Math.sin(s.dir)*(s.go||20)*.7*dt+Math.sin(s.t*9)*9*dt))}
      else if(s.k==='dragonfly'){s.w=(s.w||0)-dt;s.hang=Math.max(0,(s.hang||0)-dt);if(s.w<0){s.w=rnd(.7,2.1);s.hang=.16;s.tu=Math.max(280,Math.min(1120,s.u+rnd(-90,90)));s.tq=Math.max(.04,Math.min(.9,s.q+rnd(-.2,.2)))}var ou=s.u;if(s.hang>0){s.u-=(s.tu-s.u)*dt*.45;s.vu=s.vq=0}else{s.vu=(s.vu||0)+((s.tu-s.u)*90-(s.vu||0)*11)*dt;s.vq=(s.vq||0)+((s.tq-s.q)*90-(s.vq||0)*11)*dt;s.u+=s.vu*dt;s.q+=s.vq*dt}if(Math.abs(s.tu-s.u)>6&&(s.hang>0||Math.abs(s.u-ou)>.2))s.h=Math.atan2((s.tq-s.q)*300,s.tu-s.u)}
      else if(s.k==='leaf'){if(s.wait>0){s.wait-=dt;return}if(!s.fall&&!s.on){s.fall=2.4;s.u=rnd(200,1100);s.v=far(s.u)+rnd(-20,60)}if(s.fall>0){s.fall-=dt;s.u+=(10+Math.sin(s.t*3)*16)*dt;s.v+=13*dt;if(s.fall<=0){if(env.river.wet(s.u,s.v,3))s.on=1;else{s.wait=rnd(5,14);s.fall=0}}}
        else if(s.on){env.river.flow(s.u,s.v,F);s.u+=F.u*dt;s.v+=F.v*dt;if(s.u>env.u1+30||!env.river.wet(s.u,s.v,1)){s.on=0;s.fall=0;s.wait=rnd(2,12)}}}
      else if(s.k==='swarm')s.u+=Math.sin(s.t*.21)*5*dt})}
  /* The dipper: a gray bird the size of a fist that lives on river rocks. It bobs, wades in, walks along the bottom against the current, pops up like a cork
     and whirs off low to the next rock */
  function rim(s){var a=rnd(0,TAU),q=s.rock.r*rnd(.1,.62);return[s.rock.u+Math.cos(a)*q,s.rock.v+Math.sin(a)*q]}
  function flit(s,away){var L=env.dipper.filter(function(r){return r!==s.rock&&(!env.ang||Math.hypot(r.u-env.ang.u,r.v-env.ang.v)>70)});if(!L.length)return;
    if(away!==undefined)L.sort(function(a,b){return Math.abs(b.u-away)-Math.abs(a.u-away)});s.rock=away!==undefined?L[0]:pick(L);var p=rim(s);s.gu=p[0];s.gv=p[1];s.st='crouch';s.w=.22}
  function stepDipper(s,dt){var d,q;s.w-=dt;s.bob=Math.max(0,s.bob-dt*4.2);s.look=near0(s.look,s.lk||0,dt*13);if(R()<dt*.9)s.lk=rnd(-1,1);
    if(s.st==='stand'){if(s.bob<=0&&(s.next=(s.next||0)-dt)<0){s.bob=1;s.next=R()<.55?rnd(.28,.5):rnd(.8,2.6)}
      if(s.w<0){q=R();if(q<.42){d=rim(s);s.gu=d[0];s.gv=d[1];s.st='hop';s.w=1.2}else if(q<.78&&!env.dipper.thrush){d=R()*TAU;s.gu=s.rock.u+Math.cos(d)*(s.rock.r+13);s.gv=s.rock.v+Math.sin(d)*(s.rock.r+11);s.st='wade';s.w=4}else{s.w=1;flit(s)}}}
    else if(s.st==='hop'||s.st==='wade'){d=Math.hypot(s.gu-s.u,s.gv-s.v);s.h+=turnBy(s.h,Math.atan2(s.gv-s.v,s.gu-s.u))*Math.min(1,dt*9);var go=Math.max(0,Math.sin(s.t*13));s.u+=Math.cos(s.h)*go*46*dt;s.v+=Math.sin(s.h)*go*46*dt;s.alt=go*1.6;
      if(d<4||s.w<0){s.alt=0;if(s.st==='wade'){s.st='under';s.w=rnd(2.2,6.5);s.h=Math.PI+rnd(-.5,.5);if(cb.ring)cb.ring(s.u,s.v,.7)}else{s.st='stand';s.w=rnd(1.5,7)}}}
    else if(s.st==='under'){s.sunk=Math.min(1,s.sunk+dt*4);s.h+=drift(s.t,3)*dt*1.6;d=11*(1+.6*Math.sin(s.t*5));if(env.river.wet(s.u+Math.cos(s.h)*16,s.v+Math.sin(s.h)*16,2)){s.u+=Math.cos(s.h)*d*dt;s.v+=Math.sin(s.h)*d*dt}else s.h+=dt*3;
      if(s.w<0){if(cb.ring)cb.ring(s.u,s.v,.8);s.sunk=0;env.dipper.forEach(function(r){if(Math.hypot(r.u-s.u,r.v-s.v)<Math.hypot(s.rock.u-s.u,s.rock.v-s.v))s.rock=r});d=rim(s);s.gu=d[0];s.gv=d[1];s.st='fly';s.sp=30}}
    else if(s.st==='crouch'){if(s.w<0){s.st='fly';s.sp=40}}
    else{d=Math.hypot(s.gu-s.u,s.gv-s.v);s.sp=near0(s.sp,Math.min(165,50+d*1.5),dt*4);q=turnBy(s.h,Math.atan2(s.gv-s.v,s.gu-s.u)+drift(s.t*1.4,2)*Math.min(.35,d/500));s.h+=q*Math.min(1,dt*(d<40?14:7));s.u+=Math.cos(s.h)*s.sp*dt;s.v+=Math.sin(s.h)*s.sp*dt;s.alt=near0(s.alt,Math.min(7,d*.12),dt*7);
      if(d<5){s.u=s.gu;s.v=s.gv;s.alt=0;s.st='stand';s.bob=1;s.next=.3;s.w=rnd(2,7)}}}
  function drawDipper(g,s){var id=env.dipper.thrush?'thrush':'dipper',fly=s.st==='fly',D=DIP[id],k=S.drawn(D.in)/D.in*Z,b=Math.sin(s.bob*Math.PI),pc;
    if(fly){s.ph=T*(s.st==='fly'?58:0);pc=body(s,B.build.fly,D.fly,{ph:s.ph,t:s.t,glide:false,roll:0,spread:s.alt<3?.8:.2},k,0,.02)}
    else pc=body(s,B.build.walk,D.walk,{t:s.t,look:s.look,lean:b*.5,crouch:b*.9+(s.st==='crouch'?1:0),z:s.st==='hop'?s.alt*.5:0,sink:s.sunk*5},k,4,.03);
    B.cast(g,pc,s.u+(fly?s.alt*.9:0),s.v+(fly?s.alt*.9:0),k,.34*(1-s.sunk));B.show(g,pc,s.u,s.v,k,1);
    if(s.sunk>.4){g.fillStyle='rgba(214,240,236,.5)';for(var i=0;i<4;i++)ell(g,s.u-4+Math.sin(s.t*7+i*2)*4,s.v-3+Math.cos(s.t*5+i*3)*4,.9,.9)}} // the silver of the air it carries down
  /* A leopard frog on the bank. It gathers itself, goes long, and three kicks later it's under. A while after that, two eyes come up somewhere else */
  function stepFrog(s,dt){var c=Math.cos(s.h),q=Math.sin(s.h),k;s.w-=dt;
    if(s.st==='sit'){if(env.ang&&s.w>.4&&Math.hypot(env.ang.u-s.u,env.ang.v-s.v)<62)s.w=rnd(.05,.4);if(s.w<0){s.st='crouch';s.w=.16;s.h+=turnBy(s.h,s.spot.d*1.57)*.8+rnd(-.3,.3)}}
    else if(s.st==='crouch'){if(s.w<0){s.st='leap';s.x=0}}
    else if(s.st==='leap'){s.x+=dt/.42;s.u+=c*92*dt;s.v+=q*92*dt;s.up=Math.sin(Math.min(1,s.x)*Math.PI);if(s.x>=1){s.up=0;s.st='swim';s.x=0;s.w=rnd(1.5,2.3);if(cb.ring)cb.ring(s.u,s.v,1.1)}}
    else if(s.st==='swim'){s.x+=dt*2.1;k=Math.max(0,Math.sin(s.x*6.283));s.h+=drift(s.t,4)*dt;c=Math.cos(s.h);q=Math.sin(s.h);if(env.river.wet(s.u+c*9,s.v+q*9,2)){s.u+=c*(8+58*k)*dt;s.v+=q*(8+58*k)*dt}s.al=Math.min(1,s.w/1.1);if(s.w<0){s.st='gone';s.w=rnd(12,34)}}
    else if(s.st==='gone'){if(s.w<0){var L=env.frogs.filter(function(f){return Math.hypot(f.u-(env.ang?env.ang.u:-999),f.v-(env.ang?env.ang.v:0))>150});if(!L.length){s.w=8;return}s.spot=pick(L);s.u=s.spot.u;s.v=s.spot.v+s.spot.d*13;s.h=-s.spot.d*1.57+rnd(-.4,.4);s.st='float';s.w=rnd(3,9);s.al=0;if(cb.ring)cb.ring(s.u,s.v,.5)}}
    else if(s.st==='float'){s.al=Math.min(.8,s.al+dt);if(s.w<0){s.st='climb';s.x=0}}
    else{s.x+=dt/.3;s.v-=s.spot.d*13*dt/.3;s.al=1;s.up=Math.sin(Math.min(1,s.x)*Math.PI)*.4;if(s.x>=1){s.up=0;s.v=s.spot.v;s.st='sit';s.w=rnd(14,50)}}}
  function drawFrog(g,s){if(s.st==='gone')return;var k=S.drawn(3.4)/3.4*Z,wet=s.st==='swim'||s.st==='float',kick=s.st==='leap'?1-Math.pow(1-Math.min(1,s.x*2.4),2):s.st==='swim'?.5-.5*Math.cos(s.x*6.283):s.st==='float'?.55:0,
    pc=body(s,B.build.frog,null,{kick:kick,z:(s.up||0)*4+(wet?-.75:s.st==='crouch'?-.12:0),br:s.st==='sit'?1+.04*Math.sin(s.t*7):1},k,wet?1.6:0,.03);B.cast(g,pc,s.u,s.v,k,.4*s.al);B.show(g,pc,s.u,s.v,k,s.al)}
  // Off the log and under: it stretches up for a look, slides in, and climbs back out when things are quiet
  function startle(u,v,k){if(!env)return;k=k||1;bank.forEach(function(o){alarm(o,u,v,k)});swim.forEach(function(o){if(o.A.kind==='salmon'||o.chick||o.mood==='under'||o.mood==='hurry')return;var d=Math.hypot(o.u-u,o.v-v);if(d>170*k||R()<.25)return;if(o.A.kind==='duck'){if(o.mood==='flush')return;if(!swim.some(function(q){return q.chick})&&!env.shut&&R()<(d<90*k?.7:.3)){flush(o,u);return}o.mood='hurry';o.mt=rnd(.9,2.2);o.fh=Math.atan2(o.v-v,o.u-u)}else{if(o.A.kind==='beaver')o.slap=1;if(o.A.kind==='beaver'&&cb.splash)cb.splash(o.u-Math.cos(o.h)*20,o.v-Math.sin(o.h)*20,.6);hide(o,rnd(4,8));o.gu=o.u+(o.u<u?-1:1)*rnd(90,190)}});
    small.forEach(function(s){if(s.k==='dipper'&&(s.st==='stand'||s.st==='hop')&&Math.hypot(s.u-u,s.v-v)<130*k)flit(s,u);if(s.k==='frog'&&s.st==='sit'&&Math.hypot(s.u-u,s.v-v)<95*k)s.w=Math.min(s.w,rnd(0,.35));if(s.k==='turtle'&&s.st==='sun'&&Math.hypot(s.u-u,s.v-v)<120*k)s.w=rnd(0,.5)})}
  function turtle(g,s){if(s.st==='gone'||env.t>.93)return;var u=s.u+Math.cos(s.h0)*s.x,v=s.v+Math.sin(s.h0)*s.x,al=s.x>40?Math.max(0,1-(s.x-40)/16):1,k=S.drawn(9)/9*Z,pc;if(al<=0)return;s.h=s.h0;
    pc=body(s,B.build.turtle,null,{paddle:s.st==='sun'?0:Math.sin(s.t*13),nk:s.nk,look:Math.sin(s.t*.4)},k,0,s.st==='sun'?.07:.03);B.cast(g,pc,u,v,k,.4*al);B.show(g,pc,u,v,k,al)}
  /* Each animal keeps a picture of itself, painted afresh as it moves: often for a wingbeat, seldom for something standing still. sink: how far under it is, in inches */
  // A slow phone redraws a crowded herd a little less often, taking turns, and a touch softer, so the river never stutters for it
  function body(o,make,A,a,k,wet,every){var kp=Math.min(k*PX,(LITE?150:230)*RES/((A&&A.in)||9)),t0;every*=Math.max(1,Math.min(2.6,LOAD/4));if(o.pic&&(T-o.at<every||COST>6&&T-o.at<every+.09)&&T>=o.at&&Math.abs(o.pic.k/kp-1)<.05)return o.pic;t0=performance.now();var L=make(A,a,env.season);if(a.sink)L.forEach(function(q){q.p.forEach(function(p){p[2]-=a.sink})});o.at=T;B.render(o,L,o.h,kp,wet);COST+=performance.now()-t0;return o.pic}
  function at(g,u,v,h,k,fn){g.save();g.translate(u,v);g.rotate(h);if(k!==1)g.scale(k,k);fn();g.restore()}
  // Leaves and branches go back on top of whoever has walked under them: env.grab copies that bit of the picture beforehand, env.put paints it back inside the clip
  function crowns(o,z){return env.grab&&env.trees?env.trees.concat(o.A.in<45&&env.bushes||[]).filter(function(t){return Math.hypot(t.u-o.u,t.v-o.v)<t.r*.95+z}):[]}
  function under(g,L){g.save();g.beginPath();L.forEach(function(t){for(var i=0;i<9;i++){var a=i*.698+t.u,q=t.r*(.50+.1*Math.sin(i*5.3+t.v)),x=t.u+Math.cos(a)*q,y=t.v+Math.sin(a)*q,w=t.r*.34;g.moveTo(x+w,y);g.arc(x,y,w,0,TAU)}g.moveTo(t.u+t.r*.6,t.v);g.arc(t.u,t.v,t.r*.6,0,TAU)});g.clip();env.put(g);g.restore()}
  /* Under the birds: things on the bank and on the water */
  function drawLow(g,lite){if(!env)return;var m=g.getTransform();PX=Math.hypot(m.a,m.b);LITE=!!lite;LOAD+=(COST-LOAD)*.08;COST=0;if(LOAD>6&&RES>.72)RES-=.002;
    small.forEach(function(s){if(s.k==='leaf'&&(s.on||s.fall>0)){g.fillStyle=s.c;g.save();g.translate(s.u,s.v);g.rotate(s.t*(s.on?.3:3));g.beginPath();g.ellipse(0,0,3,1.7*(s.on?1:Math.abs(Math.cos(s.t*4))+.2),0,0,TAU);g.fill();g.restore()}});
    swim.forEach(function(o){var A=o.A,fishy=A.kind==='salmon',q=K(A)*o.s,seen=1-o.sunk;
      if(!fishy&&seen>.3){var tr=o.trail||[],w=Math.max(0,Math.min(1,(o.sp-6)/24)),n;for(n=tr.length-1;n>0;n--){var p=tr[n],p1=tr[n-1],e0=T-p.t,e1=T-p1.t;if(e0>1.7)continue;var f0=A.in*q*.10+e0*13*o.s,f1=A.in*q*.10+e1*13*o.s;g.strokeStyle='rgba(255,255,255,'+(.42*p.w*seen*(1-e0/1.7)).toFixed(3)+')';g.lineWidth=1.5-.5*e0;[-1,1].forEach(function(k){g.beginPath();g.moveTo(p.u-Math.sin(p.h)*k*f0,p.v+Math.cos(p.h)*k*f0);g.lineTo(p1.u-Math.sin(p1.h)*k*f1,p1.v+Math.cos(p1.h)*k*f1);g.stroke()})}
        if(w<.03){g.strokeStyle='rgba(255,255,255,'+(.16*seen).toFixed(3)+')';g.lineWidth=1;g.beginPath();g.ellipse(o.u,o.v,A.in*q*(.50+.05*Math.sin(o.t*2)),A.in*q*(.30+.04*Math.sin(o.t*2)),o.h,0,TAU);g.stroke()}}
      if(seen<.04)return;var duck=A.kind==='duck',busy=o.flap>0||o.dab>.05||o.dip>.05||Math.abs(o.vh)>.2||o.sp>14,pc=body(o,B.build.swim,A,{t:duck?o.t:o.t*(fishy?1:1),male:o.male,seed:o.seed,look:o.look,dip:duck?o.dip:0,dive:duck?0:o.dip,dab:o.dab,flap:o.flap,alert:o.alert,slap:o.slap,rock:Math.sin(o.t*2.3+(o.seed||0))*.04,bob:duck?Math.sin(o.pad*TAU)*.25*Math.min(1,o.sp/20):0,wag:duck&&Math.sin(o.t*.7+o.seed)>.93?Math.sin(o.t*30):0,push:fishy?Math.max(0,(o.pace||0)-14)/40:0,sp1:Math.min(1.2,.25+o.sp/30),bend:-Math.max(-.5,Math.min(.5,(o.vh||0)*.35)),sink:o.sunk*A.in*(duck?.42:.22)},q,fishy?7:A.kind==='duck'?3.4:5,o.flap>0?.02:busy||fishy?.033:.06);
      B.cast(g,pc,o.u,o.v,q,(fishy?.16:.30)*seen);B.show(g,pc,o.u,o.v,q,Math.min(1,seen*1.3))});
    small.forEach(function(s){if(s.k==='turtle')turtle(g,s);else if(s.k==='dipper'&&env.t<.93)drawDipper(g,s);else if(s.k==='frog')drawFrog(g,s)});
    bank.slice().sort(function(a,b){return a.v-b.v}).forEach(function(o){var A=o.A,q=K(A),z=(o.z||0)/q;if(o.wait>0)return;var L=A.wade?[]:crowns(o,size(A)*1.2);if(L.length)env.grab(o.u,o.v,size(A)*2.2+(A.bird?20:A.g.H*q*.9));
      if(A.wade&&!o.gone){g.strokeStyle='rgba(255,255,255,'+(.22+.2*o.gait)+')';g.lineWidth=1;(o.f||[]).forEach(function(f){if(f.sw>=0||f.u===undefined)return;g.beginPath();g.ellipse(f.u,f.v,(2.6+.5*Math.sin(o.t*2)+o.gait*1.4)*q,(1.8+o.gait)*q,o.h,0,TAU);g.stroke()})}
      var still=o.gait<.05&&o.bed!==undefined&&(o.bed<.01||o.bed>.99)&&!o.f.some(function(f){return f.sw>=0}),jb=o.jab>0?stab(o.jab):0,tw=function(n){return Math.max(0,drift(o.t*1.9+n*20,(o.seed||1)%11)-.62)*Math.sin(o.t*21)*1.6},
        a={t:o.t,look:Math.max(-1.55,Math.min(1.55,o.look+(o.hl||0))),up:o.up,low:o.low,bend:-0+o.bend,run:o.run,step:o.step,z:z,feet:footing(o,q),male:o.male,flag:o.flag,sit:o.sit,bed:o.bed||0,sway:Math.sin(o.step*TAU)*o.gait*(1-o.run),ears:[tw(-1),tw(1)],chew:o.up>.4&&A.way===WAYS.slow?1:0,nose:o.low>.5?Math.sin(o.t*5.3)*.05:0,
          wag:A.g.tail==='rope'?Math.sin(o.t*2.6)*Math.max(.12,drift(o.t*.8,o.seed%9)):A.g.tail==='flag'||A.g.tail==='short'||A.g.tail==='stub'?(o.flag>.4?Math.sin(o.t*9):Math.max(0,drift(o.t*2,(o.seed||1)%9)-.5)*Math.sin(o.t*24)*2):drift(o.t*1.6,(o.seed||1)%7)*.5};
      if(A.bird){a.bob=o.id==='heron'?headBob(o.step*2)*.36*(o.stride||0)*o.gait*(1-o.low)*.6:headBob(o.step*2)*.36*(o.stride||0)*o.gait*(1-o.low)*(1-o.run);a.jab=jb;if(o.dig){var fk=Math.sin(o.t*3)>0?1:0;if(a.feet)a.feet[fk]=[a.feet[fk][0]-2+Math.sin(o.t*17)*3.4,a.feet[fk][1],Math.max(0,Math.cos(o.t*17))*1.4]}}
      var pc=body(o,A.bird?B.build.walk:B.build.four,A,a,q,A.wade?5:0,still&&!(o.jab>0)&&o.mood!=='itch'?.05:.03);
      B.cast(g,pc,o.u,o.v,q,.40);B.show(g,pc,o.u,o.v,q,1);if(L.length)under(g,L)})}
  /* Over everything: insects, birds and their shadows, snow */
  function drawHigh(g,scale,zoom){if(!env)return;var k0=Math.max(1,scale||1),dusk=env.t;
    var m=g.getTransform();PX=Math.hypot(m.a,m.b);
    air.forEach(function(o){if(o.mode==='sit')return;var A=o.A,q=A.k*Z;body(o,B.build.fly,A,{t:o.t,ph:o.ph,gl:o.gl,tuck:o.tuck,roll:o.roll,amp:o.amp,spread:o.spread,look:o.look,eye:o.eye,fish:o.got&&(o.st==='rise'||o.mode==='go')?A.in*(o.id==='osprey'?.17:.13):0},q,0,A.flap>4?.018:.03);
      B.cast(g,o.pic,o.u+o.alt*.86,o.v+o.alt*.95,q*.97,.22+.14*Math.max(0,1-o.alt/14))});
    small.forEach(function(s){var v,i;
      if(s.k==='butterfly'){if(env.t>.88)return;v=s.far?env.river.far(s.u)-s.off:env.river.near(s.u)+s.off;var f=s.sit>0?.55+.42*Math.sin(s.t*1.4):Math.abs(Math.sin(s.t*11+Math.sin(s.t*3)))*.8+.2,z=s.s*k0;g.fillStyle='rgba(8,24,18,.22)';g.beginPath();g.ellipse(s.u+4,v+5,3*f*z,2.2*z,0,0,TAU);g.fill();at(g,s.u,v,s.far?-(s.dir||0):(s.dir||0),z,function(){[-1,1].forEach(function(k){g.save();g.scale(1,k*f);g.fillStyle=s.c[1];g.beginPath();g.ellipse(1.2,2.7,2.5,2.7,.5,0,TAU);g.ellipse(-1.6,2.2,2,2.1,-.4,0,TAU);g.fill();g.fillStyle=s.c[0];g.beginPath();g.ellipse(1.1,2.5,1.8,2,.5,0,TAU);g.fill();g.beginPath();g.ellipse(-1.5,2,1.4,1.5,-.4,0,TAU);g.fill();g.restore()});g.fillStyle='#1d1712';ell(g,0,0,2.6,.6)})}
      else if(s.k==='dragonfly'){if(env.t>.9)return;var a=env.river.far(s.u),b=env.river.near(s.u);v=a+s.q*(b-a);g.fillStyle='rgba(4,22,28,.2)';ell(g,s.u+5,v+6,4.5,1);at(g,s.u,v,s.h||0,k0,function(){g.globalAlpha=.55+.25*Math.sin(s.t*60);g.fillStyle='#e6f2f6';[-1,1].forEach(function(k){ell(g,1.4,k*4,1,3.9,k*-.16);ell(g,-.8,k*3.7,1,3.6,k*.18)});g.globalAlpha=1;g.fillStyle=s.c;ell(g,-3.6,0,4.4,.6);ell(g,1.2,0,1.8,1.05);g.fillStyle='#1d2a2e';ell(g,3,0,1,1.2)})}
      else if(s.k==='swarm'){a=env.river.far(s.u);b=env.river.near(s.u);v=a+s.q*(b-a);var al=.72*(s.n?Math.max(0,Math.min(1,((env.hatch||0)-.3)*9-s.n)):Math.min(1,.4+(env.hatch||0)));if(al<.03)return;g.fillStyle='rgba(250,246,226,'+al+')';for(i=0;i<s.d.length;i++){var d=s.d[i],x=s.u+Math.cos(d[0]+s.t*d[3]*.6)*d[2]*1.5+Math.sin(s.t*3.1+d[1])*2,y=v+Math.sin(d[1]+s.t*d[3])*d[2]*.8+Math.abs(Math.sin(s.t*2.4*d[3]+d[0]))*-7;var z=(.65+.25*(env.hatch||0))*k0/(zoom||1);// a mayfly from above: a blur of pale wing either side of a thin body
          var h=d[1]+Math.sin(s.t*d[3]*.8+d[0])*.9,bt=.62+.38*Math.sin(s.t*23+d[0]*7);g.save();g.translate(x,y);g.rotate(h);g.beginPath();g.ellipse(-z*.1,-z*.95*bt,z*.62,z*1.05*bt,.32,0,7);g.ellipse(-z*.1,z*.95*bt,z*.62,z*1.05*bt,-.32,0,7);g.fill();g.fillStyle='rgba(74,62,40,'+al+')';g.beginPath();g.ellipse(z*.25,0,z*1.35,z*.3,0,0,7);g.fill();g.fillStyle='rgba(250,246,226,'+al+')';g.restore()}}
      else if(s.k==='flake'){g.fillStyle='rgba(255,255,255,.85)';ell(g,s.u,s.v,s.z,s.z)}});
    air.forEach(function(o){if(o.mode!=='sit')B.show(g,o.pic,o.u,o.v,o.A.k*Z*(.94+.12*Math.min(1,o.alt/o.A.alt)),1)})}
  /* Fireflies glow, so they go on after the evening light */
  function drawGlow(g){if(!env||env.t<.84)return;var up=Math.min(1,(env.t-.84)/.07);small.forEach(function(s){if(s.k!=='firefly')return;var p=(s.t%s.p)/s.p;if(p>.3)return;var a=Math.sin(p/.3*3.14)*up,u=s.u+Math.sin(s.t*.4)*12,v=(s.far?env.river.far(u)-s.off:env.river.near(u)+s.off)-p*18;g.fillStyle='rgba(216,255,110,'+a*.16+')';ell(g,u,v,8,8);g.fillStyle='rgba(226,255,130,'+a*.34+')';ell(g,u,v,4,4);g.fillStyle='rgba(248,255,205,'+a+')';ell(g,u,v,1.5,1.5)})}
  return{startle:startle,hatch:function(k){if(env)env.hatch=k},scale:function(z){Z=z},reset:reset,step:step,drawLow:drawLow,drawHigh:drawHigh,drawGlow:drawGlow,addBank:addBank,addAir:addAir,addSwim:addSwim,get s(){return{bank:bank,air:air,swim:swim,small:small,env:env}}}}
// one swimmer on its own, side on to the picture, for the logbook's camera
function still(g,id,u,v,k){var A=SWIM[id],o={noShade:1};B.show(g,B.render(o,B.build.swim(A,{t:.13,look:0,male:true}),0,k,60),u,v,k,1)}
root.Wild={make:make,still:still,LAND:LAND,SWIM:SWIM,AIR:AIR,REGION:REGION,
  name:function(id){return(LAND[id]||SWIM[id]||AIR[id]||{}).name}};
})(this);
