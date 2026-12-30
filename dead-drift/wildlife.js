/* Dead Drift: everything alive that isn't a trout. All seen from above, like the river.
   REGION says who can turn up where; each animal lists the seasons it's around. */
(function(root){
'use strict';
var S=root.Sim,R=Math.random,TAU=6.2832;
function rnd(a,b){return a+R()*(b-a)}
function pick(a){return a[Math.floor(R()*a.length)]}

/* in: real length in inches, nose to rump (nose to tail tip if it has a long tail, wingtip to wingtip in the air). S.drawn turns that into size on screen;
   the other numbers only set proportions. */
/* ----- Four-legged animals. len: body length, w: half width, c: coat, d: dark parts, l: light parts ----- */
var LAND={
  whitetail:{in:62,name:'White-tailed deer',len:31,w:5.4,c:'#9a6b40',cw:'#7c6a58',d:'#5f4027',l:'#f3ebdc',head:8,neck:9,ear:4.4,rack:'deer',tail:'flag',herd:[1,2],sp:15},
  muledeer:{in:64,name:'Mule deer',len:32,w:5.7,c:'#97785a',cw:'#80705f',d:'#574634',l:'#ece2d0',head:8.4,neck:9,ear:6.2,rack:'deer',tail:'short',rump:1,herd:[1,2],sp:14},
  elk:{in:92,name:'Elk',len:44,w:8,c:'#a88257',cw:'#a08a6c',d:'#4c3423',l:'#e6d2aa',head:11,neck:12,ear:5,mane:1,rack:'elk',tail:'none',rump:1,herd:[1,2],sp:13},
  moose:{in:108,name:'Moose',len:49,w:9.4,c:'#4a3526',d:'#2b1e16',l:'#8b7763',head:15,neck:8,ear:5.4,hump:1,rack:'moose',tail:'none',herd:[1,1],sp:11},
  bison:{in:115,name:'Bison',len:47,w:9.4,c:'#6d4a2e',d:'#33221a',l:'#8d6a47',head:11,neck:3,ear:2.6,hump:2,rack:'horn',tail:'rope',herd:[1,3],sp:9},
  pronghorn:{in:54,name:'Pronghorn',len:27,w:5,c:'#b8824c',d:'#3a2a1e',l:'#f5eedf',head:7.4,neck:8,ear:3.4,rack:'prong',tail:'none',rump:1,band:1,herd:[1,3],sp:19},
  bighorn:{in:60,name:'Bighorn sheep',len:30,w:6.4,c:'#97806a',d:'#5d4c3c',l:'#efe7da',head:8,neck:5,ear:2.6,rack:'curl',tail:'none',rump:1,herd:[1,3],sp:12},
  blackbear:{in:60,name:'Black bear',len:35,w:8.6,c:'#26221f',d:'#141210',l:'#8a6545',head:9.5,neck:3,ear:3,round:1,muzzle:1,rack:0,tail:'none',herd:[1,1],sp:12,not:['winter']},
  grizzly:{in:78,name:'Grizzly bear',len:41,w:10,c:'#7a5a3a',d:'#4a3423',l:'#b99365',head:11,neck:3,ear:3,round:1,muzzle:1,hump:1,frost:1,rack:0,tail:'none',herd:[1,1],sp:12,not:['winter']},
  cow:{in:96,name:'Holstein cow',len:43,w:9,c:'#f1eee8',d:'#23211f',l:'#e2b7a6',head:11,neck:7,ear:4.4,patch:1,rack:0,tail:'rope',herd:[1,3],sp:8,not:['winter']},
  wolf:{in:64,name:'Mexican gray wolf',len:26,w:4.6,c:'#8d7c68',d:'#3f362d',l:'#d8c6a8',head:7.8,neck:5,ear:3.2,rack:0,tail:'brush',herd:[1,2],sp:21},
  sitkadeer:{in:54,name:'Sitka black-tailed deer',len:26,w:5.2,c:'#9c6236',cw:'#75614f',d:'#4a3222',l:'#eee3d2',head:7.4,neck:7,ear:4.2,rack:'deer',tail:'short',herd:[1,2],sp:14},
  islandwolf:{in:62,name:'Alexander Archipelago wolf',len:26,w:4.6,c:'#4e4740',cw:'#4e4740',d:'#211d1a',l:'#9a8a74',head:7.8,neck:5,ear:3.2,rack:0,tail:'brush',herd:[1,2],sp:21},
  coyote:{in:50,name:'Coyote',len:20,w:3.5,c:'#a08a6e',d:'#5d4e3e',l:'#e4d8c2',head:6.4,neck:4,ear:3,rack:0,tail:'brush',herd:[1,2],sp:24},
  fox:{in:41,name:'Red fox',len:15,w:2.8,c:'#c8642a',d:'#2b1d15',l:'#fbf6ee',head:5.2,neck:3,ear:2.7,rack:0,tail:'fox',herd:[1,1],sp:25},
  raccoon:{in:34,name:'Raccoon',len:13,w:4,c:'#7d776d',d:'#2c2925',l:'#dcd6ca',head:5.2,neck:1,ear:1.9,round:1,rack:0,tail:'ring',herd:[1,2],sp:13,not:['winter']},
  armadillo:{in:28,name:'Armadillo',len:12,w:4,c:'#a8957f',d:'#6e5f50',l:'#cdbca6',head:4.4,neck:1,ear:1.7,round:1,rack:0,tail:'thin',bands:1,herd:[1,1],sp:10,not:['winter']},
  marmot:{in:24,name:'Yellow-bellied marmot',len:12,w:4,c:'#9a7a4c',d:'#4f3d28',l:'#d9b060',head:4.6,neck:1,ear:1.4,round:1,rack:0,tail:'brush',herd:[1,2],sp:12,not:['winter','fall']},
  /* birds on foot */
  turkey:{in:40,name:'Wild turkeys',bird:'turkey',len:15,herd:[2,4],sp:13},
  crane:{in:40,name:'Sandhill cranes',bird:'crane',len:17,herd:[2,2],sp:9,not:['winter']},
  heron:{in:34,name:'Great blue heron',bird:'heron',len:16,herd:[1,1],sp:5,wade:1,not:['winter']}};
var SWIM={
  mallard:{in:23,name:'Mallards',kind:'duck',len:13,n:[1,3],male:['#8f9396','#1f6b4a','#5b3a26'],female:['#9b7a50','#7d5f3e','#6d5235']},
  merganser:{in:25,name:'Common mergansers',kind:'duck',len:15,n:[1,2],male:['#eef0ee','#143c31','#23282a'],female:['#9aa0a2','#a5542c','#7e8486']},
  goose:{in:38,name:'Canada geese',kind:'duck',len:19,n:[2,3],male:['#8c7a63','#191715','#5f5142'],female:['#8c7a63','#191715','#5f5142'],long:1},
  swan:{in:56,name:'Trumpeter swans',kind:'duck',len:24,n:[2,2],male:['#fbfbf9','#fbfbf9','#e8ebea'],female:['#fbfbf9','#fbfbf9','#e8ebea'],long:1},
  otter:{in:42,name:'River otter',kind:'otter',len:24,n:[1,2],not:[]},
  sockeye:{in:24,name:'Sockeye salmon',kind:'salmon',len:55,n:[4,6],c:'#b8321f',hd:'#5f7040',not:['winter','spring','fall']},
  coho:{in:26,name:'Coho salmon',kind:'salmon',len:60,n:[3,5],c:'#93343a',hd:'#39443a',not:['winter','spring','summer']},
  // from photos of Eagle Creek: pinks in gray-green with big dark spots, and chum with purple bars down olive sides
  pink:{in:20,name:'Pink salmon',kind:'salmon',len:44,n:[5,8],c:'#75796a',hd:'#565b4c',spot:1,not:['winter','spring','fall']},
  chum:{in:27,name:'Chum salmon',kind:'salmon',len:62,n:[3,5],c:'#7d7a48',hd:'#4c4c34',bars:'#6b2f49',not:['winter','spring']},
  beaver:{in:40,name:'Beaver',kind:'beaver',len:21,n:[1,1],late:1,not:['winter']}};
/* span: wingtip to wingtip, flap: beats a second, soar: circles on still wings, f: fingered wingtips */
var AIR={
  eagle:{in:82,name:'Bald eagle',span:84,flap:1.5,soar:1,f:1,wing:'#3d2b1f',tipc:'#271b14',body:'#3d2b1f',head:'#f7f5ee',tail:'#f7f5ee',beak:'#f0b63c',alt:62,sp:58},
  goldeneagle:{in:80,name:'Golden eagle',span:82,flap:1.5,soar:1,f:1,wing:'#4f3824',tipc:'#2d2018',body:'#4f3824',head:'#a97c43',tail:'#40301f',beak:'#46433e',alt:62,sp:58},
  osprey:{in:66,name:'Osprey',span:70,flap:2,soar:1,f:1,bent:1,wing:'#55422f',tipc:'#2e241b',body:'#5a4632',head:'#f5f2ea',tail:'#8d7a63',beak:'#2b2a28',alt:52,sp:62,not:['winter']},
  redtail:{in:50,name:'Red-tailed hawk',span:54,flap:2.3,soar:1,f:1,wing:'#6b4d34',tipc:'#3a2a1e',body:'#6b4d34',head:'#5a3f2b',tail:'#bb5f34',beak:'#3b3b38',alt:56,sp:55},
  vulture:{in:69,name:'Turkey vulture',span:74,flap:1.2,soar:1,f:1,wing:'#2c2520',tipc:'#4b443d',body:'#231d19',head:'#b9473a',tail:'#2c2520',beak:'#e9dcc4',alt:60,sp:48,not:['winter']},
  heronfly:{in:72,name:'Great blue heron',see:'heron',span:74,flap:1.5,wing:'#8496a4',tipc:'#3d4a55',body:'#8496a4',head:'#dfe5e8',tail:'#8496a4',beak:'#d9a53c',legs:1,alt:34,sp:62,not:['winter']},
  cranefly:{in:74,name:'Sandhill cranes',see:'crane',span:72,flap:2,wing:'#a3a099',tipc:'#45433f',body:'#a3a099',head:'#b9b6ae',cap:'#b8332c',tail:'#a3a099',beak:'#4a4844',legs:1,neck:1,flock:[2,2],alt:44,sp:74,not:['winter']},
  geese:{in:62,name:'Canada geese',see:'goose',span:56,flap:3.2,wing:'#7d6a55',tipc:'#4d4033',body:'#8a7761',head:'#181614',cheek:1,tail:'#191715',rump:'#f4f1ea',beak:'#181614',neck:1,flock:[3,5],vee:1,alt:58,sp:112,say:'geese'},
  swanfly:{in:84,name:'Trumpeter swans',see:'swan',span:78,flap:2.2,wing:'#f8f9f8',tipc:'#e2e7e8',body:'#fbfbfa',head:'#fbfbfa',tail:'#f1f3f3',beak:'#1c1b1a',neck:1,flock:[2,2],alt:48,sp:92},
  pelican:{in:104,name:'White pelicans',span:88,flap:1.7,f:1,wing:'#f6f5f1',tipc:'#23211f',body:'#f8f7f3',head:'#f8f7f3',tail:'#f1f0ea',beak:'#eda440',long:1,flock:[1,3],vee:1,alt:58,sp:76,not:['winter']},
  raven:{in:47,name:'Common raven',span:46,flap:2.6,f:1,wing:'#1c1d21',tipc:'#121316',body:'#1b1c20',head:'#1b1c20',tail:'#1b1c20',beak:'#0e0e10',flock:[1,2],alt:40,sp:78},
  crow:{in:36,name:'American crows',span:36,flap:3.4,f:1,wing:'#1b1c20',tipc:'#101114',body:'#191a1e',head:'#191a1e',tail:'#191a1e',beak:'#0e0e10',flock:[1,2],alt:36,sp:84},
  magpie:{in:24,name:'Black-billed magpie',span:27,flap:5,wing:'#1c3a4c',tipc:'#f2f2ee',body:'#15171b',head:'#111215',tail:'#1d4a52',beak:'#0e0e10',rump:'#f5f5f1',ltail:1,flock:[1,2],alt:22,sp:88},
  kingfisher:{in:22,name:'Belted kingfisher',span:23,flap:7,wing:'#54768f',tipc:'#26323b',body:'#5b7d96',head:'#4c6d86',tail:'#4c6d86',beak:'#22252a',collar:1,long:1,low:1,alt:12,sp:150},
  swallow:{in:13,name:'Swallows',span:19,flap:7,point:1,wing:'#26466b',tipc:'#17273c',body:'#2b4d74',head:'#2b4d74',tail:'#1d3552',beak:'#15181c',dart:1,flock:[1,3],alt:18,sp:140,not:['winter','fall']},
  songbirds:{in:10,name:'Songbirds',quiet:1,span:14,flap:9,wing:'#7a6d5c',tipc:'#4d443a',body:'#8a7b67',head:'#6d604f',tail:'#5d5244',beak:'#33302b',flock:[2,4],bob:1,alt:16,sp:105}};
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

// front and back: how far the drawing reaches from its middle, before scaling by k
(function(){Object.keys(LAND).forEach(function(id){var A=LAND[id],L=A.len;if(A.bird){A.front=L*.34+(A.bird==='turkey'?10:A.bird==='crane'?16:17);A.back=L*(A.bird==='turkey'?.98:.58);A.w=L*.27}
    else{A.front=L*.44+A.neck+A.head*.9;A.back=L*(A.tail==='brush'||A.tail==='fox'?1.2:A.tail==='thin'?1.05:A.tail==='ring'?1.4:.54)}});
  Object.keys(SWIM).forEach(function(id){var A=SWIM[id],L=A.len;A.front=A.kind==='duck'?L*(A.long?1.16:1.07):A.kind==='salmon'?L*.52:L*.42+4.6;A.back=L*(A.kind==='duck'||A.kind==='salmon'?.62:A.kind==='otter'?1.02:.94)});
  [LAND,SWIM].forEach(function(M){Object.keys(M).forEach(function(id){var A=M[id];A.k=S.drawn(A.in)/(A.front+A.back)})});
  Object.keys(AIR).forEach(function(id){AIR[id].span=S.drawn(AIR[id].in)})})();

/* ---------- Drawing ---------- */
/* Outlines from above, tail to shoulder, as [along the body, half width]; n: the neck, sh/ha: where the shoulders and haunches sit, shag: a rough edge */
var BUILD={
  deer:{p:[[-.545,.16],[-.52,.44],[-.44,.76],[-.33,.88],[-.20,.78],[-.04,.92],[.10,.93],[.22,.80],[.33,.72],[.42,.58]],n:[.46,.42,.44],sh:.26,ha:-.35},
  ox:{p:[[-.545,.24],[-.52,.60],[-.44,.80],[-.32,.80],[-.16,.96],[.04,1.03],[.18,.88],[.30,.80],[.42,.64]],n:[.52,.47,.46],sh:.27,ha:-.38},
  bison:{p:[[-.545,.18],[-.51,.42],[-.42,.62],[-.28,.68],[-.10,.80],[.08,1.0],[.22,1.08],[.34,1.0],[.44,.86]],n:[.80,.74,.66],sh:.22,ha:-.38,shag:1},
  bear:{p:[[-.53,.30],[-.49,.64],[-.38,.94],[-.22,1.0],[-.04,.92],[.14,.90],[.28,.90],[.38,.78]],n:[.68,.60,.54],sh:.24,ha:-.30,shag:1},
  dog:{p:[[-.53,.20],[-.48,.52],[-.36,.78],[-.20,.70],[-.04,.74],[.14,.90],[.28,.90],[.38,.78]],n:[.72,.64,.54],sh:.24,ha:-.36,shag:1}};
Object.keys(LAND).forEach(function(id){var A=LAND[id];if(!A.bird)A.build=id==='cow'?'ox':id==='bison'?'bison':A.round?'bear':A.tail==='brush'||A.tail==='fox'?'dog':'deer'});
LAND.moose.build='ox';
/* Hairs, placed once per animal: [which stretch of the outline, how far along it, side to side, length] */
function coat(A,B){var q=S.rng(S.hash(A.name)),n=B.p.length+2,o={a:[],b:[],edge:[]},i;for(i=0;i<260;i++)o[i%2?'a':'b'].push([Math.floor(q()*n),q(),(q()-.5)*1.86,A.w*(.16+q()*.24)]);for(o.tip=[],i=0;i<420;i++)o[i%3?'edge':'tip'].push([Math.floor(q()*n),q(),(i%2?1:-1)*(.93+q()*.07),A.w*(.07+q()*.13)]);return o}
function rgba(h,a){var n=parseInt(h.substr(1),16);return'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')'}
function shade(h,k){var n=parseInt(h.substr(1),16),f=function(x){return Math.max(0,Math.min(255,x*k|0))};return'rgb('+f(n>>16)+','+f(n>>8&255)+','+f(n&255)+')'}
function ell(g,x,y,a,b,r){g.beginPath();g.ellipse(x,y,a,b,r||0,0,TAU);g.fill()}
function quad(g,A,a,season,flat){
  var L=A.len,w=A.w,ph=a.step,mv=a.gait===undefined?a.moving?1:0:a.gait,up=a.up||0,low=a.low||0,run=a.run||0,bd=a.bend||0,c=flat||(season==='winter'&&A.cw)||A.c,d=flat||A.d,l=flat||A.l,NK=A.neck*(1-.42*up+.12*low),hx=L*.44+NK,hy=Math.sin(a.look)*(NK+3)*(.7+.25*Math.min(1,Math.abs(a.look)))+bd*L*.42,i;if(Math.abs(a.look)>.8)hx-=(Math.abs(a.look)-.8)*NK*1.1;
  // legs: from above you see little more than the feet, until it walks
  g.lineCap='round';g.strokeStyle=d;// left hind, left fore, right hind, right fore, a quarter beat apart; at a run both hinds push off together
  [[.30,1,.25,.55],[.30,-1,.75,.62],[-.36,1,0,.05],[-.36,-1,.5,.12]].forEach(function(q){var s=foot(ph+q[2]*(1-run)+q[3]*run)*mv*L*(.20+.12*run)+L*.02;g.lineWidth=A.round?w*.36:w*.22;g.beginPath();g.moveTo(L*q[0],q[1]*w*.5);g.lineTo(L*q[0]+s,q[1]*w*(A.round?.80:.70+.34*mv));g.stroke();if(A.round){g.fillStyle=d;ell(g,L*q[0]+s+w*.1,q[1]*(w*.86),w*.26,w*.19)}});
  // tail
  if(A.tail==='flag'){var fl=a.flag||0,tk=Math.sin(a.t*(fl?9:1.7))*(fl?1.6:Math.max(0,drift(a.t*2,a.seed%9)-.5)*3);g.fillStyle=d;ell(g,-L*.55,tk*.4,4,1.7+fl*.6);g.fillStyle=l;ell(g,-L*(.56+fl*.03),tk,3+fl*2.4,.8+fl*2.2)}
  if(A.tail==='rope'){g.strokeStyle=d;g.lineWidth=1.3;g.beginPath();g.moveTo(-L*.5,0);g.quadraticCurveTo(-L*.58,Math.sin(a.t*2.1)*3,-L*.66,Math.sin(a.t*2.1)*5);g.stroke();g.fillStyle=d;ell(g,-L*.67,Math.sin(a.t*2.1)*5.2,1.9,1.2)}
  if(A.tail==='short'){g.fillStyle=l;ell(g,-L*.55,0,L*.06,w*.17);g.fillStyle='#1c1512';ell(g,-L*.60,0,L*.035,w*.15)}
  if(A.tail==='brush'||A.tail==='fox'){var tw=drift(a.t*1.6,(a.seed||1)%7)*.22-bd*1.4;g.save();g.translate(-L*.48,0);g.rotate(tw);g.fillStyle=flat||(A.tail==='fox'?c:c);ell(g,-L*.36,0,L*.36,w*.78);g.fillStyle=A.tail==='fox'?l:d;ell(g,-L*.64,0,L*.09,w*.44);if(!flat){g.fillStyle='rgba(255,240,212,.16)';ell(g,-L*.32,a.ly*w*.32,L*.26,w*.26);g.fillStyle='rgba(14,8,4,.20)';ell(g,-L*.34,-a.ly*w*.42,L*.28,w*.24)}g.restore()}
  if(A.tail==='ring'){g.save();g.translate(-L*.46,0);g.rotate(Math.sin(a.t*2)*.2);for(i=0;i<6;i++){g.fillStyle=i%2?c:d;ell(g,-1-i*1.9,0,1.8,1.9-i*.1)}g.restore()}
  if(A.tail==='thin'){g.strokeStyle=d;g.lineWidth=1.5;g.beginPath();g.moveTo(-L*.45,0);g.quadraticCurveTo(-L*.8,2,-L*1.05,Math.sin(a.t*2)*2);g.stroke()}
  // body and neck in one outline, sampled from tail to nape
  var B=BUILD[A.build],nk=NK,x0=L*.44,wv=Math.sin(ph*TAU)*mv*w*.07,pts=[],lx=a.lx,ly=a.ly;
  B.p.forEach(function(p){pts.push([p[0]*L,bd*L*p[0]*Math.abs(p[0])*(p[0]<0?-1.5:1.2)+wv*Math.sin(p[0]*5),p[1]*w])});[.35,.7,1].forEach(function(t,j){pts.push([x0+nk*t,bd*L*.24*(1-t)+hy*t*t,B.n[j]*w])});
  function side(k,i){var p=pts[i],q=pts[Math.min(pts.length-1,i+1)],o=pts[Math.max(0,i-1)],e=Math.atan2(q[1]-o[1],q[0]-o[0]);return[p[0]-Math.sin(e)*p[2]*k,p[1]+Math.cos(e)*p[2]*k]}
  function outline(){var P=[],n=pts.length,i;for(i=0;i<n;i++)P.push(side(-1,i));for(i=n;i--;)P.push(side(1,i));g.beginPath();n=P.length;g.moveTo((P[n-1][0]+P[0][0])/2,(P[n-1][1]+P[0][1])/2);for(i=0;i<n;i++){var q=P[(i+1)%n];g.quadraticCurveTo(P[i][0],P[i][1],(P[i][0]+q[0])/2,(P[i][1]+q[1])/2)}}
  function fur(set,col,al,lw){g.strokeStyle=col;g.globalAlpha=al;g.lineWidth=lw;g.beginPath();set.forEach(function(q){var i=q[0],p=pts[i],z=pts[i+1],x=p[0]+(z[0]-p[0])*q[1],y=p[1]+(z[1]-p[1])*q[1]+(p[2]+(z[2]-p[2])*q[1])*q[2];g.moveTo(x,y);g.lineTo(x-q[3],y+q[2]*q[3]*.35)});g.stroke();g.globalAlpha=1}
  var F=A.fur||(A.fur=coat(A,B));
  if(flat){g.fillStyle=c;outline();g.fill()}
  else{
    if(B.shag){fur(F.edge,shade(A.hump>1?d:c,A.hump>1?1.25:.72),.95,w*.055);fur(F.tip,shade(c,1.02),.9,w*.045)}
    var sd=ly<0?-1:1,am=.35+.65*Math.min(1,Math.abs(ly)*1.25),gr=g.createLinearGradient(0,sd*w,0,-sd*w);gr.addColorStop(0,shade(c,1+.05*am));gr.addColorStop(.28,shade(c,1+(A.patch?0:.24)*am));gr.addColorStop(.58,c);gr.addColorStop(1,shade(c,1-(A.patch?.26:.46)*am));g.fillStyle=gr;outline();g.fill();
    g.save();outline();g.clip();
    if(A.rump){g.fillStyle=l;ell(g,-L*.53,0,L*.11,w*.62)}
    if(A.band){g.fillStyle=l;g.beginPath();[-1,1].forEach(function(k){g.moveTo(L*.30,k*w*1.1);g.quadraticCurveTo(L*.05,k*w*.5,-L*.24,k*w*1.1)});g.fill()}
    if(A.patch){g.fillStyle=d;var q=S.rng(a.seed);for(i=0;i<6;i++){var ax=(q()-.5)*L*.95,ay=(q()-.5)*w*1.9,j;for(j=0;j<3;j++)ell(g,ax+(q()-.5)*L*.12,ay+(q()-.5)*w*.5,L*(.05+q()*.07),w*(.2+q()*.32),q()*3)}}
    // darker cape or mane, fading back along the body
    if(A.mane||A.hump){var bk=A.hump>1?-.10:A.mane?.24:.02,fr=A.hump>1?.14:A.mane?.42:.26,mg=g.createLinearGradient(L*bk,0,L*fr,0);mg.addColorStop(0,rgba(d,0));mg.addColorStop(1,rgba(d,A.frost?.38:.94));g.fillStyle=mg;g.fillRect(L*bk,-w*2-Math.abs(hy),L*2,w*4+Math.abs(hy)*2)}
    if(A.bands){g.strokeStyle=d;g.lineWidth=.55;for(i=-4;i<5;i++){g.beginPath();g.moveTo(i*1.05,-w);g.quadraticCurveTo(i*1.05-1.1,0,i*1.05,w);g.stroke()}}
    // shoulders and haunches: rounded, lit on the sun's side, with a crease behind
    [[B.sh,.17,.50],[B.ha,.17,.52]].forEach(function(m){[-1,1].forEach(function(k){var x=m[0]*L,y=k*w*m[2],rr=w*.72,rg=g.createRadialGradient(x+lx*rr*.4,y+ly*rr*.4,0,x,y,rr);rg.addColorStop(0,'rgba(255,240,212,'+(k*ly>0?.24:.10)+')');rg.addColorStop(.62,'rgba(255,240,212,0)');rg.addColorStop(1,'rgba(255,240,212,0)');g.fillStyle=rg;g.fillRect(x-rr,y-rr,rr*2,rr*2);
      g.strokeStyle='rgba(20,12,6,.20)';g.lineWidth=w*.13;g.beginPath();g.moveTo(x-rr*.55,y-k*rr*.42);g.quadraticCurveTo(x-rr*.95,y+k*rr*.1,x-rr*.6,y+k*rr*.6);g.stroke()})});
    // the ridge of the back
    if(!A.patch){g.lineCap='round';[[.34,.07],[.15,.13]].forEach(function(z){g.strokeStyle=d;g.globalAlpha=z[1];g.lineWidth=w*z[0];g.beginPath();g.moveTo(-L*.46,0);g.lineTo(x0*.8,0);g.quadraticCurveTo(x0+nk*.5,0,x0+nk,hy);g.stroke()});g.globalAlpha=1}
    if(A.frost)fur(F.b,l,.42,w*.045);
    if(!A.patch&&!A.bands){fur(F.a,d,.30,w*.036);fur(F.b,'#ffeccb',.17,w*.034)}
    g.restore()}
  // head
  var H=A.head,ha=a.look*.8+Math.atan2(hy,A.neck+6)*.5;g.save();g.translate(hx,hy);g.rotate(ha+(low>.5?Math.sin(a.t*5.3)*.05*low:0));g.scale(1-.30*low+.04*up,1);if(A.hump>1)g.scale(.86,1.55);
  g.fillStyle=flat||(A.mane||A.hump>1?A.d:c);
  if(A.ear){[-1,1].forEach(function(k){g.save();g.translate(-H*.08,k*H*.26);g.rotate(k*(1.05-.32*up+.3*run+Math.max(0,drift(a.t*1.9+k*20,(a.seed||1)%11)-.62)*Math.sin(a.t*21)*1.5));if(A.round)ell(g,A.ear*.5,0,A.ear*.62,A.ear*.6);else{ell(g,A.ear*.7,0,A.ear*.8,A.ear*.34);if(!flat){g.fillStyle=l;g.globalAlpha=.4;ell(g,A.ear*.7,0,A.ear*.45,A.ear*.16);g.globalAlpha=1;g.fillStyle=A.mane||A.hump>1?A.d:c}}g.restore()})}
  if(A.round)ell(g,H*.22,0,H*.5,H*.44);else{g.beginPath();g.moveTo(-H*.14,-H*.27);g.quadraticCurveTo(H*.4,-H*.3,H*.86,-H*.15);g.quadraticCurveTo(H*1.02,0,H*.86,H*.15);g.quadraticCurveTo(H*.4,H*.3,-H*.14,H*.27);g.closePath();g.fill()}
  if(!flat){var hh=A.mane||A.hump>1?A.d:c,hg=g.createLinearGradient(0,-H*.3*(ly<0?1:-1),0,H*.3*(ly<0?1:-1));hg.addColorStop(0,'rgba(255,240,212,.20)');hg.addColorStop(.5,'rgba(255,240,212,0)');hg.addColorStop(1,'rgba(12,6,2,.32)');g.fillStyle=hg;if(A.round)ell(g,H*.22,0,H*.5,H*.44);else{g.beginPath();g.moveTo(-H*.14,-H*.27);g.quadraticCurveTo(H*.4,-H*.3,H*.86,-H*.15);g.quadraticCurveTo(H*1.02,0,H*.86,H*.15);g.quadraticCurveTo(H*.4,H*.3,-H*.14,H*.27);g.fill()}
    if(!A.muzzle&&!A.round&&!A.patch){g.fillStyle='rgba(20,12,8,.28)';ell(g,H*.62,0,H*.26,H*.10)}
    if(A.muzzle){g.fillStyle=l;ell(g,H*.66,0,H*.25,H*.2)}g.fillStyle=A.patch?'#e8cfc4':d;ell(g,A.round?H*.84:H*.9,0,H*.1,H*.11);
    g.fillStyle='#0f0b09';[-1,1].forEach(function(k){ell(g,A.round?H*.42:H*.34,k*H*(A.round?.27:.235),H*.055,H*.045)});
    if(A===LAND.fox||A===LAND.coyote){g.fillStyle=l;ell(g,H*.5,-H*.2,H*.22,H*.07);ell(g,H*.5,H*.2,H*.22,H*.07)}
    if(A===LAND.raccoon){g.fillStyle=l;ell(g,H*.38,0,H*.2,H*.36);g.fillStyle=d;ell(g,H*.42,-H*.2,H*.14,H*.12);ell(g,H*.42,H*.2,H*.14,H*.12);ell(g,H*.2,0,H*.2,H*.08)}
    if(A.patch){g.fillStyle=d;ell(g,H*.14,-H*.2,H*.26,H*.15);ell(g,H*.14,H*.2,H*.26,H*.15)}}
  if(A.rack&&a.male&&(A.rack==='horn'||A.rack==='curl'||A.rack==='prong'||season!=='spring'))antlers(g,A,H,flat);
  g.restore()}
function antlers(g,A,H,flat){var k,i;g.lineCap='round';g.strokeStyle=flat||(A.rack==='horn'||A.rack==='prong'?'#1f1a17':A.rack==='curl'?'#a88f68':'#c9ad80');
  for(k=-1;k<2;k+=2){
    if(A.rack==='deer'){g.lineWidth=.85;g.beginPath();g.moveTo(0,k*1.6);g.quadraticCurveTo(-3,k*8,5,k*10);g.moveTo(-1.4,k*5);g.lineTo(4,k*5.4);g.moveTo(.2,k*8.4);g.lineTo(5,k*7.6);g.moveTo(3,k*9.7);g.lineTo(7,k*8);g.stroke()}
    if(A.rack==='elk'){g.lineWidth=1.35;g.beginPath();g.moveTo(0,k*2);g.bezierCurveTo(-6,k*8,-16,k*13,-25,k*11);g.stroke();g.lineWidth=.9;g.beginPath();[[0,3,7,5],[-4,7,3,12],[-10,10.4,-5,17],[-16,12,-12,19],[-21,12,-20,18]].forEach(function(p){g.moveTo(p[0],k*p[1]);g.lineTo(p[2],k*p[3])});g.stroke()}
    if(A.rack==='moose'){g.lineWidth=2.4;g.beginPath();g.moveTo(1,k*2);g.lineTo(-1,k*8);g.stroke();g.fillStyle=flat||'#b89a6c';g.beginPath();g.moveTo(-2,k*7);g.quadraticCurveTo(-12,k*10,-13,k*19);for(i=0;i<5;i++){g.lineTo(-11.5+i*4.4,k*(22.5-Math.abs(i-1.5)*.9));g.lineTo(-9+i*4.4,k*18.4)}g.lineTo(8,k*13);g.quadraticCurveTo(3,k*12,2,k*7);g.closePath();g.fill()}
    if(A.rack==='horn'){g.lineWidth=2;g.beginPath();g.moveTo(1,k*3.4);g.quadraticCurveTo(-1,k*8,4,k*8.4);g.stroke()}
    if(A.rack==='prong'){g.lineWidth=1.5;g.beginPath();g.moveTo(0,k*1.4);g.quadraticCurveTo(-3,k*4.5,-5,k*3);g.moveTo(-1,k*3);g.lineTo(2,k*4.4);g.stroke()}
    if(A.rack==='curl'){g.lineWidth=2.9;g.beginPath();g.moveTo(-1,k*1.8);g.bezierCurveTo(-7,k*4,-7,k*9,0,k*8.4);g.quadraticCurveTo(4,k*8,4.4,k*5);g.stroke();if(!flat){g.strokeStyle='rgba(70,50,26,.5)';g.lineWidth=.4;g.beginPath();[[-3.4,2.8],[-5.2,4.4],[-5.6,6.4],[-4,8],[-1.6,8.5],[1,8.2]].forEach(function(p,j){var e=j*-.75+.6;g.moveTo(p[0]-Math.cos(e)*1.3,k*(p[1]-Math.sin(e)*1.3));g.lineTo(p[0]+Math.cos(e)*1.3,k*(p[1]+Math.sin(e)*1.3))});g.stroke()}}}}
/* Feathers, fur and the roundness of a body. The outline is the current path: everything here stays inside it.
   how: 'feather' (rows of overlapping tips), 'fur' (fine hairs) or 'slick' (wet). edge: color along each feather or hair */
function plump(g,a,L,w,how,edge,sd){var x,y,n=0,q;g.save();g.clip();g.lineCap='round';
  if(how==='feather'){var st=L*.085,fw=w*.36;for(x=L*.44;x>-L*.62;x-=st,n++)for(y=-w-(n%2?fw*.5:0);y<=w+fw;y+=fw){g.beginPath();g.moveTo(x,y-fw*.5);g.quadraticCurveTo(x-st*1.5,y,x,y+fw*.5);g.strokeStyle=edge;g.lineWidth=.42;g.stroke();g.beginPath();g.moveTo(x-st*.05,y);g.lineTo(x-st*.55,y);g.strokeStyle='rgba(255,246,226,.20)';g.lineWidth=.35;g.stroke()}}
  else if(how==='fur'){for(n=0;n<150;n++){x=((n*.618034+sd)%1-.5)*L*1.05;y=((n*.754878)%1-.5)*2*w;q=1.4+(n*.37%1)*1.8;g.beginPath();g.moveTo(x,y);g.lineTo(x-q,y+y/w*.8);g.strokeStyle=n%3?edge:'rgba(236,206,164,.42)';g.lineWidth=.38;g.stroke()}}
  var G=g.createRadialGradient(a.lx*L*.12,a.ly*w*.5,0,a.lx*L*.12,a.ly*w*.5,L*.62);G.addColorStop(0,'rgba(255,248,226,'+(how==='slick'?.42:.30)+')');G.addColorStop(.28,'rgba(255,248,226,.06)');G.addColorStop(.55,'rgba(8,16,26,.08)');G.addColorStop(1,'rgba(8,16,26,.38)');
  g.save();g.scale(1,Math.max(.45,w/L*1.9));g.fillStyle=G;g.fillRect(-L*1.2,-L*1.2,L*2.4,L*2.4);g.restore();
  // the side away from the sun
  G=g.createLinearGradient(0,a.ly*w,0,-a.ly*w);G.addColorStop(.45,'rgba(6,12,22,0)');G.addColorStop(1,'rgba(6,12,22,.40)');g.fillStyle=G;g.fillRect(-L*1.2,-w*1.5,L*2.4,w*3);g.restore()}
// A neck, bill or other thin round thing: the path again, thinner and lighter, nudged toward the sun
function gleam(g,a,w,col){g.save();g.translate(a.lx*w*.2,a.ly*w*.24);g.strokeStyle=col||'rgba(255,246,226,.30)';g.lineWidth=w*.34;g.stroke();g.restore()}
// The heron's stab, over 1.1 seconds: the neck folds back and holds, shoots out, then comes home with a gulp
function stab(j){var t=1.1-j;return t<.42?-5*Math.min(1,t/.3):t<.52?-5+12*(t-.42)/.1:t<.66?7:t<.95?7*(1-(t-.66)/.29):Math.sin((t-.95)/.15*3.14)*-1.2}
// A foot: planted and sliding back under the body for most of the step, then swung forward. p in steps, back as -1 to 1
function foot(p){p-=Math.floor(p);return p<.64?1-2*p/.64:-1+2*smooth((p-.64)/.36)}
function smooth(x){return x*x*(3-2*x)}
// A walking bird's head stays where it is while the body catches up, then jabs forward
function headBob(p){p-=Math.floor(p);return p<.72?.5-p/.72:-.5+smooth((p-.72)/.28)}
function walker(g,A,a,flat){ // turkey, crane, heron on foot
  var L=A.len,b=A.bird,m=a.gait===undefined?a.moving?1:0:Math.min(1,a.gait*1.4),bob=headBob(a.step*2)*m*2.2-(a.low||0)*-3.2-(a.up||0)*1.6,c=b==='turkey'?'#4b3728':b==='crane'?'#a8a59c':'#7f92a1',i;if(flat)c=flat;
  g.strokeStyle=flat||(b==='turkey'?'#a0604a':'#3d3a34');g.lineWidth=1;g.lineCap='round';[-1,1].forEach(function(k){var s=foot(a.step+(k>0?0:.5))*m*4.6+(a.dig?Math.sin(a.t*17)*3*(k*Math.sin(a.t*3)>0?1:0):0);g.beginPath();g.moveTo(0,k*1.6);g.lineTo(s+1,k*2.6);g.lineTo(s+3.4,k*3.4);g.moveTo(s+1,k*2.6);g.lineTo(s+3.8,k*2);g.stroke()});
  if(b==='turkey'){g.fillStyle=flat||'#6b4e36';g.beginPath();g.moveTo(-L*.3,-3);g.lineTo(-L*.95,-4.4);g.lineTo(-L*.98,4.4);g.lineTo(-L*.3,3);g.fill();if(!flat){g.strokeStyle='#d6b184';g.lineWidth=.9;g.beginPath();g.moveTo(-L*.93,-4.2);g.lineTo(-L*.96,4.2);g.stroke()}}
  g.fillStyle=c;g.beginPath();g.moveTo(L*.42,0);g.bezierCurveTo(L*.3,-L*.36,-L*.2,-L*.36,-L*.58,-1);g.lineTo(-L*.58,1);g.bezierCurveTo(-L*.2,L*.36,L*.3,L*.36,L*.42,0);g.fill();
  if(!flat){plump(g,a,L*1.05,L*.28,'feather',b==='turkey'?'rgba(24,14,10,.62)':b==='crane'?'rgba(78,72,64,.5)':'rgba(38,52,66,.5)',1);
    // folded wings: long flight feathers lying back along each side
    [-1,1].forEach(function(k){for(i=0;i<6;i++){g.strokeStyle=b==='turkey'?(i%2?'#cbb692':'#3a2a20'):b==='crane'?(i<2?'#5b554e':'#8f8a80'):(i<3?'#2f3b46':'#5d7080');g.lineWidth=1.15;g.beginPath();g.moveTo(L*(.10-i*.05),k*L*(.235-i*.006));g.quadraticCurveTo(-L*(.16+i*.03),k*L*(.235-i*.016),-L*(.50-i*.018),k*L*(.10-i*.014));g.stroke()}});
    if(b==='turkey'){g.lineWidth=.5;for(i=-3;i<4;i++){g.strokeStyle='rgba(28,16,10,.6)';g.beginPath();g.moveTo(-L*.45,i*.8);g.lineTo(-L*.94,i*1.3);g.stroke()}g.strokeStyle='rgba(24,14,10,.7)';g.lineWidth=1.1;g.beginPath();g.moveTo(-L*.87,-4);g.lineTo(-L*.89,4);g.stroke();g.strokeStyle='rgba(196,130,70,.32)';g.lineWidth=.6;for(i=0;i<5;i++){g.beginPath();g.moveTo(L*(.22-i*.08),-L*.2);g.quadraticCurveTo(L*(.13-i*.08),0,L*(.22-i*.08),L*.2);g.stroke()}}
    if(b==='crane'){g.strokeStyle='rgba(150,96,56,.4)';g.lineWidth=.9;for(i=0;i<4;i++){g.beginPath();g.moveTo(-L*(.05+i*.09),-L*.1+i);g.lineTo(-L*(.16+i*.09),-L*.09+i);g.stroke()}}}
  var nl=(b==='turkey'?6:b==='crane'?9:8+(a.jab>0?stab(a.jab):0))+bob,ny=Math.sin(a.look)*5;g.strokeStyle=flat||(b==='turkey'?'#6d6f78':b==='crane'?'#b3b0a7':'#c4cdd3');g.lineWidth=b==='turkey'?1.9:1.7;g.beginPath();g.moveTo(L*.32,0);g.quadraticCurveTo(L*.4+nl*.4,ny*.2+(b==='heron'?2.4-Math.min(2.4,Math.max(-3.4,a.jab>0?stab(a.jab):0)):0),L*.34+nl,ny);g.stroke();if(!flat)gleam(g,a,1.9);
  g.save();g.translate(L*.34+nl,ny);g.rotate(a.look*.7);g.fillStyle=flat||(b==='turkey'?'#b9483f':b==='crane'?'#b8332c':'#eef1f2');ell(g,.8,0,2.3,1.6);if(!flat){g.fillStyle='rgba(255,246,230,.35)';ell(g,.8+a.lx*.5,a.ly*.6,1.2,.6);g.fillStyle='#14110f';ell(g,1.7,-1.2,.36,.3);ell(g,1.7,1.2,.36,.3)}if(b==='heron'&&!flat){g.strokeStyle='#20272d';g.lineWidth=1;g.beginPath();g.moveTo(1.6,-1);g.lineTo(-4,-1.2);g.moveTo(1.6,1);g.lineTo(-4,1.2);g.stroke()}
  g.strokeStyle=flat||(b==='heron'?'#dba63c':b==='crane'?'#4a4844':'#d8bd8c');g.lineWidth=1.2;g.beginPath();g.moveTo(2.4,0);g.lineTo(b==='turkey'?4.4:b==='heron'?9:7.4,0);g.stroke();g.restore()}
function swimmer(g,A,a,flat){
  var L=A.len,i;
  if(A.kind==='salmon'){var q=Math.sin(a.t*7),y=function(x){return q*.11*L*Math.pow(.5-x,2)};g.fillStyle=flat||A.c;g.beginPath();g.moveTo(L*.5,0);g.quadraticCurveTo(L*.3,-L*.14,-L*.05,-L*.11+y(-.05));g.quadraticCurveTo(-L*.3,-L*.06,-L*.44,y(-.44)-L*.025);g.lineTo(-L*.62,y(-.62)-L*.1);g.lineTo(-L*.55,y(-.55));g.lineTo(-L*.62,y(-.62)+L*.1);g.lineTo(-L*.44,y(-.44)+L*.025);g.quadraticCurveTo(-L*.3,L*.06,-L*.05,L*.11+y(-.05));g.quadraticCurveTo(L*.3,L*.14,L*.5,0);g.fill();
    if(!flat){g.save();g.clip();g.fillStyle='rgba(28,8,8,.42)';for(i=0;i<34;i++){var sx=(i*.618%1-.62)*L*.8;ell(g,sx,(i*.755%1-.5)*L*.15+(sx<0?y(sx/L):0),L*.008,L*.006)}if(A.bars){for(i=0;i<9;i++)[-1,1].forEach(function(k){var bx=L*(.17-i*.066)+Math.sin(i*5.3+k)*L*.010,by=bx<0?y(bx/L):0,bw=L*(.010+.009*(i*.618%1));g.globalAlpha=.75;g.fillStyle=A.bars;g.beginPath();g.moveTo(bx-bw,by+k*L*.030);g.quadraticCurveTo(bx+bw*1.4,by+k*L*.07,bx-bw*1.6,by+k*L*.13);g.lineTo(bx+bw*1.5,by+k*L*.13);g.quadraticCurveTo(bx+bw*3.2,by+k*L*.07,bx+bw,by+k*L*.030);g.fill()});g.globalAlpha=1}if(A.spot){g.fillStyle='rgba(18,20,16,.62)';for(i=0;i<30;i++){var px=(i*.618%1-.58)*L*.78;ell(g,px,(i*.381%1-.5)*L*.13+(px<0?y(px/L):0),L*(.010+.007*(i*.27%1)),L*.007,.3)}}g.strokeStyle='rgba(255,214,190,.16)';g.lineWidth=.5;for(i=0;i<22;i++){g.beginPath();g.arc(L*(.2-i*.028),(i%3-1)*L*.05,L*.03,2,4.3);g.stroke()}var sg=g.createLinearGradient(0,a.ly*L*.12,0,-a.ly*L*.12);sg.addColorStop(0,'rgba(255,226,200,.32)');sg.addColorStop(.4,'rgba(255,226,200,0)');sg.addColorStop(1,'rgba(20,4,8,.5)');g.fillStyle=sg;g.fillRect(-L*.7,-L*.2,L*1.3,L*.4);g.strokeStyle='rgba(40,10,10,.5)';g.lineWidth=.6;[-.07,-.04,-.015,.015,.04,.07].forEach(function(k){g.beginPath();g.moveTo(-L*.47,y(-.47));g.lineTo(-L*.61,y(-.62)+L*k*1.3);g.stroke()});g.restore();g.fillStyle=A.hd;g.beginPath();g.moveTo(L*.52,0);g.quadraticCurveTo(L*.4,-L*.115,L*.24,-L*.118);g.quadraticCurveTo(L*.29,0,L*.24,L*.118);g.quadraticCurveTo(L*.4,L*.115,L*.52,0);g.fill();g.fillStyle='rgba(255,250,226,.22)';ell(g,L*.38,a.ly*L*.035,L*.07,L*.02);g.fillStyle='#14120c';ell(g,L*.41,-L*.052,L*.009,L*.008);ell(g,L*.41,L*.052,L*.009,L*.008);g.strokeStyle='rgba(20,24,14,.5)';g.lineWidth=.6;[-1,1].forEach(function(k){g.beginPath();g.moveTo(L*.27,k*L*.105);g.quadraticCurveTo(L*.31,k*L*.06,L*.29,k*L*.02);g.stroke()});g.fillStyle='rgba(30,6,4,.30)';ell(g,-L*.06,0,L*.32,L*.026);g.fillStyle=A.c;ell(g,L*.1,-L*.14,L*.07,L*.025,.7);ell(g,L*.1,L*.14,L*.07,L*.025,-.7)}return}
  if(A.kind==='duck'){var p=a.male?A.male:A.female,nk=A.long?L*.42:L*.2,hd=L*(A.long?.12:.17);g.fillStyle=flat||p[2];g.beginPath();g.moveTo(-L*.36,-L*.12);g.lineTo(-L*.62,0);g.lineTo(-L*.36,L*.12);g.fill();
    g.fillStyle=flat||p[0];ell(g,0,0,L*.46,L*.24);if(!flat){var pale=A===SWIM.swan,mal=A===SWIM.mallard&&a.male,mer=A===SWIM.merganser&&a.male;
      if(mal||mer){g.save();g.beginPath();g.ellipse(0,0,L*.46,L*.24,0,0,TAU);g.clip();g.fillStyle=mal?'#1d2322':'#7d8688';ell(g,-L*.42,0,L*.16,L*.2);g.restore()}
      g.beginPath();g.ellipse(0,0,L*.46,L*.24,0,0,TAU);plump(g,a,L*.95,L*.24,'feather',pale?'rgba(120,136,150,.30)':'rgba(24,18,14,.42)',1);
      // folded wings, tips crossed over the rump
      [-1,1].forEach(function(k){g.fillStyle=pale?'#f4f6f6':mer?'#dfe4e2':p[2];g.beginPath();g.moveTo(L*.20,k*L*.10);g.quadraticCurveTo(L*.08,k*L*.235,-L*.16,k*L*.19);g.quadraticCurveTo(-L*.36,k*L*.12,-L*.50,k*L*.012);g.quadraticCurveTo(-L*.22,k*L*.05,L*.20,k*L*.10);g.fill();
        for(i=0;i<6;i++){g.strokeStyle=pale?'rgba(128,144,158,.45)':i%2?'rgba(18,14,12,.6)':'rgba(236,222,200,.34)';g.lineWidth=.45;g.beginPath();g.moveTo(L*(.12-i*.055),k*L*(.115+i*.012));g.quadraticCurveTo(-L*(.1+i*.03),k*L*(.17-i*.012),-L*(.46-i*.03),k*L*(.03+i*.008));g.stroke()}
        g.strokeStyle=a.ly*k>0?'rgba(255,248,230,.40)':'rgba(10,16,24,.34)';g.lineWidth=.6;g.beginPath();g.moveTo(L*.18,k*L*.105);g.quadraticCurveTo(L*.07,k*L*.23,-L*.16,k*L*.188);g.stroke();
        if(mer){g.fillStyle='#1c2226';g.beginPath();g.moveTo(L*.36,0);g.quadraticCurveTo(L*.1,k*L*.13,-L*.34,k*L*.035);g.lineTo(-L*.34,0);g.fill()}
        if(A===SWIM.mallard){g.fillStyle='#f0f0ea';ell(g,-L*.14,k*L*.165,L*.075,L*.026,k*.35);g.fillStyle='#3f5fae';ell(g,-L*.14,k*L*.162,L*.06,L*.017,k*.35)}});
      if(a.male&&A===SWIM.mallard){g.fillStyle=p[2];ell(g,L*.34,0,L*.12,L*.16);g.fillStyle='#fff';ell(g,L*.42+nk*.2,0,1,L*.1)}}
    g.strokeStyle=flat||p[1];g.lineWidth=hd*1.25;g.lineCap='round';g.beginPath();g.moveTo(L*.4,0);g.lineTo(L*.4+nk,Math.sin(a.look)*2);g.stroke();if(!flat)gleam(g,a,hd*1.25,A===SWIM.swan?'rgba(255,255,255,.7)':'rgba(255,246,226,.16)');g.fillStyle=flat||p[1];ell(g,L*.44+nk,Math.sin(a.look)*2.2,hd*1.25,hd);if(!flat){var hy=Math.sin(a.look)*2.2,hg=g.createRadialGradient(L*.44+nk+a.lx*hd*.4,hy+a.ly*hd*.5,0,L*.44+nk,hy,hd*1.35);hg.addColorStop(0,A===SWIM.mallard&&a.male?'rgba(110,220,150,.55)':'rgba(255,246,226,.30)');hg.addColorStop(.55,'rgba(255,246,226,0)');hg.addColorStop(1,'rgba(4,10,18,.42)');g.fillStyle=hg;ell(g,L*.44+nk,hy,hd*1.25,hd);if(A===SWIM.merganser){g.strokeStyle=p[1];g.lineWidth=.5;for(i=-2;i<3;i++){g.beginPath();g.moveTo(L*.44+nk-hd*.8,hy+i*.5);g.lineTo(L*.44+nk-hd*2,hy+i*1.1);g.stroke()}}g.fillStyle='#0c0b0a';ell(g,L*.44+nk+hd*.45,hy-hd*.72,.42,.34);ell(g,L*.44+nk+hd*.45,hy+hd*.72,.42,.34)}
    if(!flat&&A===SWIM.goose){g.fillStyle='#f4f1ea';ell(g,L*.42+nk,Math.sin(a.look)*2.2,hd*.45,hd*1.05)}
    g.fillStyle=flat||(A===SWIM.mallard?'#d9b23e':A===SWIM.merganser?'#c8402c':'#161514');ell(g,L*.44+nk+hd*1.7,Math.sin(a.look)*2.6,hd*.85,hd*.36);return}
  var sw=Math.sin(a.t*5);g.fillStyle=flat||(A.kind==='otter'?'#4a3526':'#5a3d26');
  if(A.kind==='otter'){g.beginPath();g.moveTo(-L*.3,-2.4);g.quadraticCurveTo(-L*.7,sw*3,-L*1.02,sw*5);g.quadraticCurveTo(-L*.7,sw*3+2.4,-L*.3,2.4);g.fill()}
  else{g.save();g.translate(-L*.44,0);g.rotate(sw*.16);g.fillStyle=flat||'#2f2824';ell(g,-L*.24,0,L*.26,L*.13);if(!flat){g.strokeStyle='rgba(120,104,90,.6)';g.lineWidth=.5;for(i=-3;i<4;i++){g.beginPath();g.moveTo(-L*.45,i*.8);g.lineTo(-L*.05,i*.8);g.stroke()}}g.restore();g.fillStyle=flat||'#5a3d26'}
  var bh=A.kind==='otter'?3.6:5.4,hw=A.kind==='otter'?4.4:4.8,hh=A.kind==='otter'?3.2:3.8;ell(g,-L*.04,0,L*.42,bh);if(!flat){g.save();g.translate(-L*.04,0);g.beginPath();g.ellipse(0,0,L*.42,bh,0,0,TAU);plump(g,a,L*.84,bh,'fur','rgba(22,12,6,.5)',.3);g.restore();g.fillStyle=A.kind==='otter'?'#523c2c':'#644630'}ell(g,L*.42,sw*.5,hw,hh);if(!flat){g.save();g.translate(L*.42,sw*.5);g.beginPath();g.ellipse(0,0,hw,hh,0,0,TAU);plump(g,a,hw*2,hh,'fur','rgba(22,12,6,.45)',.7);g.restore()}
  if(!flat){g.strokeStyle='rgba(255,240,214,.45)';g.lineWidth=.3;[-1,1].forEach(function(k){for(i=0;i<3;i++){g.beginPath();g.moveTo(L*.42+hw*.7,sw*.5+k);g.lineTo(L*.42+hw*.9-i,sw*.5+k*(hh+1.2-i*.2));g.stroke()}});g.fillStyle='#0d0a08';ell(g,L*.42+hw*.35,sw*.5-1.6,.5,.42);ell(g,L*.42+hw*.35,sw*.5+1.6,.5,.42);g.fillStyle='#2a1d15';ell(g,L*.36,-3.1,1.2,1);ell(g,L*.36,3.1,1.2,1);ell(g,L*.42+4,sw*.5,1.1,1.1)}}
/* Wings are drawn feather by feather, folding and stretching with each beat */
function flyer(g,A,b,flat){
  var hs=A.span/2,f=b.glide?1:.5+.5*Math.cos(b.ph),tuck=b.tuck||0,roll=b.roll||0,ex=(b.glide?.98+.02*Math.sin(b.t*1.7):.52+.48*f)*(1-tuck*.62),ch=A.span*(A.point?.13:A.f?.215:.185),bl=A.span*(A.neck?.2:.17),bw=A.span*.052,sw=(b.glide?0:(1-f)*.22)+tuck*.5,i,k;
  if(A.legs){g.strokeStyle=flat||'#3b3a34';g.lineWidth=1.3;g.beginPath();g.moveTo(-bl,-1);g.lineTo(-bl*2.5,-1.3);g.moveTo(-bl,1);g.lineTo(-bl*2.5,1.3);g.stroke()}
  // tail fan
  g.fillStyle=flat||A.tail;var tl=A.ltail?bl*2.3:bl*(A.point?1:.95),tw=A.ltail?bw*1.1:bw*(A.f?2.1:1.4);g.beginPath();g.moveTo(-bl*.6,-bw*.7);g.lineTo(-bl*.8-tl,-tw);if(A.point)g.lineTo(-bl*.8-tl*.6,0);else g.quadraticCurveTo(-bl*.8-tl*1.12,0,-bl*.8-tl,tw);g.lineTo(-bl*.8-tl,tw);g.lineTo(-bl*.6,bw*.7);g.fill();
  if(A.rump){g.fillStyle=flat||A.rump;ell(g,-bl*.86,0,bl*.24,bw*1.05)}
  for(k=-1;k<2;k+=2){g.save();g.scale(1,k*(1-Math.max(-.32,Math.min(.32,k*roll*.3))));
    var wr=hs*.46*ex,tp=hs*ex,fw=ch*(A.bent?.5:.3),bk=-ch*(.1+sw*2.2)-(A.point?ch*1.1:0);
    // flight feathers behind, then the covering feathers in front
    g.fillStyle=flat||A.tipc;var V=new Path2D();V.moveTo(ch*.42,bw*.4);V.quadraticCurveTo(ch*.5+fw*.5,wr*.6,ch*.36+fw,wr);
    if(A.f){for(i=0;i<5;i++){var q=i/4,fx=ch*(.42-.30*q)+fw*(.7-.8*q)+bk*(.6+q*.6),fy=tp*(1-.13*q*q-.02*q);V.lineTo(fx,fy);V.lineTo(fx-ch*.13,fy-hs*.17*ex)}}
    else V.quadraticCurveTo(ch*.32+fw*.6+bk*.4,(wr+tp)*.55,bk,tp);
    V.quadraticCurveTo(-ch*.42+bk*.5,(wr+tp)*.48,-ch*.6,wr*.8);V.quadraticCurveTo(-ch*.66,wr*.3,-ch*.46,bw*.4);V.closePath();g.fill(V);
    g.fillStyle=flat||A.wing;g.beginPath();g.moveTo(ch*.42,bw*.4);g.quadraticCurveTo(ch*.5+fw*.5,wr*.6,ch*.36+fw,wr);g.quadraticCurveTo(ch*.32+fw*.6+bk*.3,(wr+tp)*.5,ch*.1+bk*.5,tp*.86);g.quadraticCurveTo(-ch*.1+bk*.3,(wr+tp)*.44,-ch*.28,wr*.8);g.quadraticCurveTo(-ch*.34,wr*.3,-ch*.24,bw*.4);g.closePath();g.fill();
    if(!flat&&A.span>22){var pale2=parseInt(A.wing.substr(1,2),16)>200,dk=pale2?'rgba(96,112,126,.34)':'rgba(0,0,0,.34)',lt=pale2?'rgba(255,255,255,.5)':'rgba(255,238,210,.15)',ends=tp*.80;g.clip(V);
      for(i=0;i<15;i++){var t=i/14,y=bw+(ends-bw)*t,x1=-ch*(.20-.1*t)+bk*.35*t+fw*.35*t,x0=x1+ch*.20,xe=-ch*(.56-.22*t*t)+bk*.6*t;g.strokeStyle=dk;g.lineWidth=.45;g.beginPath();g.moveTo(x1,y);g.lineTo(xe,y+hs*.03*t);g.stroke();
        g.beginPath();g.moveTo(x1,y-ends*.034);g.quadraticCurveTo(x1-ch*.09,y,x1,y+ends*.034);g.moveTo(x0,y-ends*.034);g.quadraticCurveTo(x0-ch*.08,y,x0,y+ends*.034);g.stroke();g.strokeStyle=lt;g.beginPath();g.moveTo(x1+ch*.02,y);g.lineTo(x0-ch*.05,y);g.stroke()}
      g.fillStyle='rgba(255,240,214,'+(b.ly*k<0?.17:.04)+')';g.beginPath();g.moveTo(ch*.4,bw);g.quadraticCurveTo(ch*.46+fw*.5,wr*.6,ch*.3+fw,wr);g.lineTo(-ch*.02,wr*.9);g.lineTo(ch*.02,bw);g.fill()}
    g.restore()}
  g.fillStyle=flat||A.body;ell(g,-bl*.05,0,bl,bw);if(!flat){g.beginPath();g.ellipse(-bl*.05,0,bl,bw,0,0,TAU);if(A.span>22)plump(g,b,bl*2,bw,'feather',parseInt(A.body.substr(1,2),16)>200?'rgba(110,126,140,.3)':'rgba(0,0,0,.36)',1);else{g.globalAlpha=.22;g.fillStyle='#fff2d8';ell(g,b.lx*1.2,b.ly*bw*.4,bl*.7,bw*.4);g.globalAlpha=1}}
  var hx=bl*.98;if(A.neck){g.strokeStyle=flat||A.head;g.lineWidth=bw*.95;g.lineCap='round';g.beginPath();g.moveTo(bl*.7,0);g.lineTo(bl*2.1,0);g.stroke();hx=bl*2.15}
  if(A.collar&&!flat){g.fillStyle='#f6f6f2';ell(g,bl*.72,0,bw*.5,bw*1.1)}
  g.fillStyle=flat||A.beak;g.beginPath();var bk2=bw*(A.long?2.9:1.5);g.moveTo(hx+bw*.4,-bw*.4);g.lineTo(hx+bw*.4+bk2,0);g.lineTo(hx+bw*.4,bw*.4);g.fill();
  g.fillStyle=flat||A.head;ell(g,hx,0,bw*(A.neck?.86:1.05),bw*(A.neck?.66:.86));if(!flat){g.fillStyle='rgba(255,246,226,.24)';ell(g,hx+b.lx*bw*.2,b.ly*bw*.3,bw*.5,bw*.3);g.fillStyle='rgba(6,12,20,.13)';ell(g,hx-b.lx*bw*.2,-b.ly*bw*.45,bw*.7,bw*.26)}if(!flat&&A.cheek){g.fillStyle='#f4f1ea';ell(g,hx-bw*.1,0,bw*.24,bw*.7)}if(!flat&&A.cap){g.fillStyle=A.cap;ell(g,hx+bw*.3,0,bw*.4,bw*.34)}}

/* ---------- How they behave ----------
   Nothing here follows a track. Each animal wants something for a while (to graze, to look around, to get a drink), turns and walks to get it,
   and then wants something else. do: what it might want next and how often; shy: how easily it bolts; gait: how fast it likes to travel */
var WAYS={
  deer:{do:{graze:5,watch:3,drink:2,wander:2,itch:.6},shy:.95,run:6.4},
  slow:{do:{graze:5,watch:1.6,drink:2.4,wander:1.4},shy:.18,run:3},
  bear:{do:{sniff:5,wander:2,drink:2,itch:1.2,watch:1},shy:.55,run:4.6},
  dog:{do:{sniff:4,wander:3,watch:2,drink:1,pounce:1.6,itch:.5},shy:.8,run:4},
  small:{do:{sniff:5,wander:2,drink:3,watch:1},shy:.7,run:3},
  den:{do:{watch:4,graze:4,dash:2},shy:.9,run:4},
  peck:{do:{graze:6,watch:2,wander:2,scrape:1.6},shy:.8,run:4.2},
  wader:{do:{stalk:5,still:4,preen:1.2},shy:.7,run:2}};
Object.keys(LAND).forEach(function(id){var A=LAND[id];A.way=WAYS[A.bird==='heron'?'wader':A.bird?'peck':id==='moose'||id==='bison'||id==='cow'?'slow':id==='marmot'?'den':id==='raccoon'||id==='armadillo'?'small':A.build==='bear'?'bear':A.build==='dog'?'dog':'deer']});
function want(o){var o1=o.A.way.do,s=0,k,q;for(k in o1)if(k!==o.mood)s+=o1[k];q=R()*s;for(k in o1)if(k!==o.mood&&(q-=o1[k])<0)return k;return'watch'}
function near0(a,b,k){return a+(b-a)*Math.min(1,k)}
function turnBy(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a))}
// slow, smooth wandering that never repeats: t in seconds, s a seed
function drift(t,s){return Math.sin(t*.73+s*7.1)*.5+Math.sin(t*1.31+s*3.7)*.3+Math.sin(t*.29+s*11.3)*.4}

/* ---------- Comings and goings ---------- */
function make(cb){ // cb.seen(id,name,u,v), cb.say(call)
  var bank=[],swim=[],air=[],small=[],env=null,T=0,next=0,Z=1; // Z: everything alive is drawn a bit larger on small screens, trout included
  function K(A){return A.k*Z}
  function around(A){return!A.not||A.not.indexOf(env.season)<0}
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
  function light(o,h){var c=Math.cos(-h),s=Math.sin(-h);o.lx=-.62*c+.72*s;o.ly=-.62*s-.72*c} // sun direction in the animal's own frame
  // somewhere open to drink, away from downed logs
  function spotFor(){for(var i=0,x;i<9;i++){x=rnd(Math.max(env.u0+190,(env.wall||0)+80),env.wallR?env.wallR-90:env.u1-240);if((env.logs||[]).every(function(l){return Math.abs(l-x)>110}))return x}return x}
  /* Where the land animals can go. Along most rivers they come and go through the trees; a cliff, a bridge or a fence hems them in */
  function edge(u){return env.river.far(u)}
  function lo(){return env.wall?env.wall+70:env.u0-150}
  function hi(){return env.wallR?env.wallR-60:env.u1+150}
  function deep(){return env.fence||env.shut}
  function size(A){return(A.front+A.back)*K(A)*.5}
  function addBank(id){var A=LAND[id];if(!A||!around(A))return false;var n=A.herd[0]+Math.floor(R()*(A.herd[1]-A.herd[0]+1)),woods=!deep()&&!A.wade&&R()<.55,left=env.wall?false:env.wallR?true:R()<.5,sd=R()*1e6|0,z=size(A),u0=woods?spotFor()+rnd(-160,160):left?env.u0-z-20:env.u1+z+20,boss=null,i;
    if(A.wade&&R()<.45&&AIR.heronfly)return flyIn(id);
    for(i=0;i<n;i++){var o={A:A,id:id,t:R()*40,seed:sd+i*77,step:R(),pace:0,gait:0,run:0,look:0,lookTo:0,lookT:0,up:0,low:0,bend:0,z:0,flag:0,lead:boss,k:R(),
        male:i===0&&(A.rack!=='deer'||R()<.65)||id==='bison',sp:A.sp*Math.sqrt(K(A))*rnd(.86,1.14),mood:'come',mt:9,left:woods?null:left,wait:i*rnd(.8,2.6),acts:2+Math.floor(R()*R()*6),q:rnd(1,9)};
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
      mode=id==='swallow'?'hawk':id==='songbirds'?'hop':id==='kingfisher'?'fish':id==='osprey'&&R()<.6?'fish':A.soar&&R()<.75?'soar':A.vee||A.flock&&A.neck?'vee':'go';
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

  function addSwim(id){var A=SWIM[id];if(!A||(A.not&&A.not.indexOf(env.season)>=0)||(A.late&&env.t<.6))return false;
    var fishy=A.kind==='salmon',duck=A.kind==='duck',brood=id==='merganser'&&env.land==='vermont'&&env.season!=='winter'&&env.season!=='fall',n=brood?6+Math.floor(R()*3):A.n[0]+Math.floor(R()*(A.n[1]-A.n[0]+1)),up=fishy||!!env.river.dam||(brood?false:R()<(duck?.35:.5)),gap=(A.front+A.back)*K(A),boss=null,i,
      q=brood?rnd(.18,.36):fishy?rnd(.35,.6):R()<.7?rnd(.12,.34):rnd(.6,.76);
    for(i=0;i<n;i++){var o={A:A,id:id,up:up,t:R()*30,look:0,lookTo:0,male:!brood&&(i===0||i>2&&R()<.4),s:brood&&i?.42:1,seed:R()*90,mood:'go',mt:rnd(1,5),pace:1,pad:0,dip:0,sunk:0,h:up?Math.PI:0,vu:0,vv:0,acts:fishy?0:3+Math.floor(R()*7),
        lead:brood?swim[swim.length-1]&&i?swim[swim.length-1]:null:boss,back:brood?(i>1?gap*.42:gap*.74):gap*rnd(.7,1.5),side:brood?0:(i%2?1:-1)*rnd(16,40),chick:brood&&i>0};
      o.u=(up?env.u1+70:env.u0-80)+(up?1:-1)*i*(brood?gap*.42:fishy?gap*.6+rnd(0,9):gap*1.05+rnd(2,16));o.q=q+(i&&!brood?rnd(-.08,.08):0);o.v=S.lerp(env.river.far(o.u),env.river.near(o.u),o.q);o.gu=o.u;o.gq=o.q;if(env.river.dam){o.gu=env.u1-rnd(220,480);o.mt=rnd(9,14)}if(!boss)boss=o;swim.push(o)}
    return true}
  function choose(list,f){for(var i=0;i<8;i++)if(f(pick(list)))return}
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
    if(b&&Math.hypot(b.u-o.u,b.v-o.v)>z*4.4){goTo(o,b.u+rnd(-1,1)*z*2.2,b.v+rnd(-.6,1)*z*1.4);mood(o,'wander',12);o.hurry=R()<.4?1:0;return}
    m=o.mood==='drink'&&R()<.6?'watch':want(o);if(b&&R()<.35&&b.mood!=='itch'&&A.way.do[b.mood])m=b.mood;
    mood(o,m);o.hurry=0;
    if(m==='wander'){o.mt=16;goTo(o,o.u+(R()<.5?-1:1)*rnd(50,260),o.v+rnd(-70,70));o.hurry=A.build==='dog'?R()<.7:R()<.12}
    if(m==='dash'){o.mt=3;goTo(o,o.u+(R()<.5?-1:1)*rnd(30,110),o.v+rnd(-30,30));o.hurry=1}
    if((m==='graze'||m==='sniff'||m==='itch'||m==='watch')&&!A.wade&&!open(o.u,o.v)&&R()<.85){mood(o,'wander',10);goTo(o,o.u+rnd(-90,90),o.v+rnd(-20,60));return}
    if(m==='graze'){o.mt=rnd(4,13);o.sub=rnd(.8,3)}
    if(m==='sniff'){o.mt=rnd(4,11);o.sub=0}
    if(m==='watch')o.mt=rnd(1.2,5);
    if(m==='itch'){o.mt=rnd(1.4,3.4);o.side=R()<.5?-1:1}
    if(m==='pounce'){o.mt=2.7;o.sub=0}
    if(m==='scrape')o.mt=rnd(1.4,3);
    if(m==='stalk')o.mt=rnd(6,16);if(m==='still')o.mt=rnd(4,13);if(m==='preen')o.mt=rnd(3,7);
    if(m==='drink'){var u=Math.max(lo()+30,Math.min(hi()-30,o.u+rnd(-90,90)));if((env.logs||[]).some(function(l){return Math.abs(l-u)<70})){mood(o,'watch');return}
      o.gh=1.57+rnd(-.75,.75);if(deep())o.gh=R()<.5?.4:2.74;o.gu=u;var rc=A.front*K(A)*(A.bird?.9:1);o.gv=edge(u+Math.cos(o.gh)*rc)-Math.sin(o.gh)*rc+(A.bird?2:4);o.mt=26;o.sub=0}}
  function leave(o){var A=o.A;if(A.bird&&A.bird!=='turkey'&&R()<.75&&takeOff(o)){o.gone=1;return}mood(o,'leave',60);
    if(!deep()&&!A.wade&&R()<.55&&!o.lead){o.gu=o.u+rnd(-140,140);o.gv=env.v0-size(A)*2-20;o.out='up'}
    else{var L=env.wall?1:env.wallR?-1:o.lead&&o.lead.out==='L'?-1:o.lead&&o.lead.out==='R'?1:R()<.5?-1:1;if(o.lead&&o.lead.out==='up'){o.gu=o.lead.gu+rnd(-40,40);o.gv=o.lead.gv;o.out='up'}else{o.out=L<0?'L':'R';o.gu=L<0?env.u0-size(A)*2-60:env.u1+size(A)*2+60;o.gv=null}}}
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
    else if(m==='watch'){up=1;if(o.mt<0)decide(o)}
    else if(m==='graze'){low=1;o.sub-=dt;if(o.sub<0){o.sub=rnd(1.2,4.2);o.gs=rnd(.6,1.5);o.gh=o.h+rnd(-.9,.9)}if((o.gs=(o.gs||0)-dt)>0){want=A.bird?.8:.45;wantH=o.gh}if(R()<dt*.10){up=1;low=0;o.nod=rnd(.6,1.8)}if((o.nod=(o.nod||0)-dt)>0){up=.8;low=0}if(o.mt<0)decide(o)}
    else if(m==='sniff'){low=.9;o.sub-=dt;if(o.sub<0){o.sub=rnd(.7,2.6);o.gh=o.h+rnd(-1.3,1.3);o.gs=R()<.72?1:0}want=o.gs?.62:0;wantH=o.gh;if(o.mt<0)decide(o)}
    else if(m==='itch'){o.lookTo=o.side*1.5;o.lookT=.4;bendTo=o.side*.16;if(o.mt<0)decide(o)}
    else if(m==='scrape'){low=.8;o.dig=1;if(o.mt<0)decide(o)}
    else if(m==='pounce'){var p=2.7-o.mt; // creeps up and holds, goes up and over, then noses about for it
      if(p<1.2){low=.5;want=p<.5?.35:0;up=p>.7?.6:0}else if(p<1.75){var j=(p-1.2)/.55;o.z=Math.sin(j*Math.PI)*15;o.u+=Math.cos(o.h)*62*dt;o.v+=Math.sin(o.h)*62*dt;run=1;o.gait=1;o.step=.3+j*.4}else{o.z=0;low=1;o.lookTo=Math.sin(o.t*13)*.35;o.lookT=.2}if(o.mt<0){o.z=0;decide(o)}}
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
    if(want&&wantH!==null){var px=0,py=0;(o.id==='bighorn'?[]:env.blocks||[]).forEach(function(b){var x=o.u-b.u,y=o.v-b.v,q=Math.hypot(x,y),k=b.r+A.w*K(A)+6;if(q<k+18&&q>.1&&o.gone1<16){px+=x/q*(k+18-q)/18;py+=y/q*(k+18-q)/18}});
      bank.forEach(function(b){if(b===o)return;var x=o.u-b.u,y=o.v-b.v,q=Math.hypot(x,y),k=z*1.15;if(q<k&&q>.1&&o.gone1<16){px+=x/q*(k-q)/k*1.4;py+=y/q*(k-q)/k*1.4}});if(px||py)wantH=Math.atan2(Math.sin(wantH)+py*1.2,Math.cos(wantH)+px*1.2)}
    // legs take time to get going and to stop; it can't turn on a dime, and it leans its whole body into a turn
    var dh=wantH===null?0:turnBy(o.h,wantH);if(want&&Math.abs(dh)>1&&m!=='bolt')want*=.45;if(slowTurn&&Math.abs(dh)>.12)slowTurn=.4;else slowTurn=0;
    o.pace+=(want-o.pace)*Math.min(1,dt*(want>o.pace?m==='bolt'?6:1.9:3.2));if(o.pace<.02&&!want)o.pace=0;
    var tr=Math.max(-1,Math.min(1,dh*2))*(o.pace>.05?(1.15+.5*Math.min(2,o.pace))*Math.min(1,.4+o.pace):slowTurn*1.4)*(A.len>40?.65:A.len<18?1.7:1);o.vh=near0(o.vh||0,tr,dt*5);o.h+=o.vh*dt;
    var sp=o.sp*o.pace;o.u+=Math.cos(o.h)*sp*dt;o.v+=Math.sin(o.h)*sp*dt;
    if(!A.wade&&m!=='drink'){e=edge(o.u)-inset(A);if(o.v>e)o.v+=(e-o.v)*Math.min(1,dt*3);if(deep()&&o.v<e-16)o.v+=(e-16-o.v)*Math.min(1,dt*2)}else if(A.wade){e=edge(o.u)+o.q;o.v+=(e-o.v)*Math.min(1,dt*(o.pace>.1?1.5:.0))}
    var rate=Math.max(sp,Math.abs(o.vh)*A.len*K(A)*.3)/(K(A)*A.len*(A.bird?.5:.62)*(1+run*1.6));o.step+=rate*dt;o.gait=near0(o.gait,Math.min(1,o.pace*1.5+Math.abs(o.vh)*.8),dt*7);o.moving=o.gait>.08;
    if(m==='bolt'&&A.build==='deer')o.z=near0(o.z,Math.max(0,Math.sin(o.step*TAU))*9,dt*18);else if(m!=='pounce')o.z=near0(o.z,0,dt*6);
    o.flag=near0(o.flag,m==='bolt'?1:0,dt*5);o.run=near0(o.run,run,dt*5);o.up=near0(o.up,up,dt*(A.bird?9:4));o.low=near0(o.low,low,dt*(A.bird?11:3));o.bend=near0(o.bend,bendTo+Math.max(-.2,Math.min(.2,o.vh*.2)),dt*5);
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
      else if(o.acts<=0){o.mood='away';o.mt=60}
      else{o.acts--;o.gq=Math.max(.08,Math.min(.8,(o.lead?o.lead.gq:o.gq)+rnd(-.16,.16)));o.gu=o.u+rnd(-150,230)*(o.up?-1:1);
        if(duck)o.mood=o.id==='merganser'?(q<.30?'dive':q<.62?'go':q<.78?'rest':q<.9?'preen':'flap'):(q<.30?'dabble':q<.42&&o.id!=='goose'?'tip':q<.68?'go':q<.84?'rest':q<.94?'preen':'flap');
        else if(A.kind==='otter')o.mood=q<.45?'dive':q<.85?'go':'rest';else o.mood=q<.62?'go':q<.88?'rest':'dive';
        o.mt=o.mood==='go'?rnd(3,8):o.mood==='flap'?1.5:o.mood==='tip'?rnd(1.6,3.4):rnd(2,6);if(o.mood==='dive'){o.mt=.45}}}
    if(o.mood==='dive'&&o.mt<.02&&!o.chick){o.gu=o.u+rnd(-1,1)*110;o.gq=Math.max(.08,Math.min(.8,o.gq+rnd(-.2,.2)));hide(o,rnd(2.2,A.kind==='beaver'?7:5.4))}
    var m=o.mood;o.sunk=near0(o.sunk,m==='under'?1:0,dt*(m==='under'?9:5));o.dip=near0(o.dip,m==='dive'?.7:m==='tip'?1:m==='dabble'?.35+.35*Math.sin(o.t*4+o.seed):0,dt*7);o.flap=m==='flap'?Math.min(1,(1.5-o.mt)*3,o.mt*3):0;
    if(m==='hurry'){sp=92;wantH=o.fh+drift(o.t*2,o.seed)*.4}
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
    else if(m==='land'){du=o.tu-o.u;dv=o.tv-o.v;d=Math.hypot(du,dv);wantH=Math.atan2(dv,du);rate=1.5;sp*=Math.max(.2,Math.min(1,d/170));o.altTo=Math.min(A.alt,d*.22);o.glide=d<190&&d>50;flapK=d<50?1.5:1;if(d<9){if(cb.ring)cb.ring(o.u,o.v);bank.push({A:LAND[o.into],id:o.into,t:0,seed:7,step:0,pace:0,gait:0,run:0,look:0,lookTo:0,lookT:1,up:1,low:0,bend:0,z:0,flag:0,lead:null,k:R(),male:true,sp:LAND[o.into].sp*Math.sqrt(K(LAND[o.into])),mood:'watch',mt:rnd(2,4),acts:3+Math.floor(R()*4),q:Math.max(1,o.v-edge(o.u)),u:o.u,v:o.v,h:o.h,told:o.told});return true}}
    else if(m==='vee'&&b){ // hold a place off the bird in front, drifting in and out of it
      var g1=o.lag+drift(o.t*.33,o.seed)*A.span*.16,s1=o.side+drift(o.t*.27,o.seed+6)*A.span*.13,bu=b.u+Math.cos(b.h)*g1-Math.sin(b.h)*s1,bv=b.v+Math.sin(b.h)*g1+Math.cos(b.h)*s1,al=(bu-o.u)*Math.cos(b.h)+(bv-o.v)*Math.sin(b.h),ac=-(bu-o.u)*Math.sin(b.h)+(bv-o.v)*Math.cos(b.h);wantH=b.h+Math.max(-.5,Math.min(.5,ac*.016));sp=(b.v1||A.sp)+Math.max(-22,Math.min(22,al*.8));rate=1.6}
    else{ // going somewhere, though not in a ruler-straight line
      wantH=o.h0+drift(o.t*(A.vee?.12:.4),o.seed)*(A.vee?.16:A.bob||A.dart?.8:.34);rate=A.span<40?2.4:.9;sp*=1+.08*drift(o.t*.5,o.seed);o.altTo=A.alt;
      if(b&&!A.vee){du=b.u-o.u;dv=b.v-o.v;d=Math.hypot(du,dv);if(d>A.span*2.4)wantH=Math.atan2(dv,du);sp*=d>A.span*3?1.16:1}
      if(A.bob){o.gt-=dt;if(o.gt<0){o.glide=!o.glide;o.gt=o.glide?rnd(.18,.36):rnd(.22,.5)}o.tuck=o.glide?.9:0}
      else if(!A.vee||A.soar){o.gt-=dt;if(o.gt<0){o.glide=!o.glide&&R()<(A.soar?1:A.span<40?.45:.6);o.gt=o.glide?(A.soar?rnd(2,8):rnd(.4,1.5)):rnd(1.2,5)}}
      if(o.sp<sp-4){flapK=1.35;o.glide=false}}
    if(m!=='hop'&&m!=='fish'&&!A.bob)o.tuck=0;
    var dh=wantH===null?0:turnBy(o.h,wantH);o.vh=near0(o.vh,Math.max(-rate,Math.min(rate,dh*(rate>2?3:1.5))),dt*(rate>2?7:2.4));o.h+=o.vh*dt;o.roll=near0(o.roll,Math.max(-1,Math.min(1,o.vh/rate*1.1)),dt*4);
    o.sp=near0(o.sp,still?0:sp,dt*(still?5:o.sp<sp*.6?1.1:2.5));o.v1=o.sp;o.alt=o.st==='drop'?o.alt:near0(o.alt,o.altTo*(1+.05*Math.sin(o.t*.7+o.seed)),dt*(A.span<40?2.6:.9));
    if(!o.glide){flapK*=o.beat*(1+.12*drift(o.t*.9,o.seed));o.ph+=dt*A.flap*TAU*flapK}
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
  function drawDipper(g,s){var th=env.dipper.thrush,L=S.drawn(th?6:7.5)/14*Z,fly=s.st==='fly',c=1-.16*Math.sin(s.bob*Math.PI)-(s.st==='crouch'?.18:0),al=1-s.sunk*.72,wg=.5+.5*Math.sin(s.t*62);light(s,s.h);
    function body(f){if(fly){g.fillStyle=f||(th?'#5d4c38':'#4a4f55');[-1,1].forEach(function(k){g.beginPath();g.moveTo(3,k*2);g.quadraticCurveTo(4,k*(5+5*wg),-1,k*(6+6*wg));g.quadraticCurveTo(-4,k*(4+3*wg),-3.4,k*1.6);g.fill()})}
      g.fillStyle=f||(th?'#4b3d2d':'#3f444a');g.beginPath();g.moveTo(-4,-1.7);g.lineTo(th?-10:-8,-1.5);g.lineTo(th?-10:-8,1.5);g.lineTo(-4,1.7);g.fill();g.fillStyle=f||(th?'#665540':'#555b61');ell(g,-.6,0,5,th?3.2:3.9);
      if(!f){g.fillStyle='rgba(235,240,240,.22)';ell(g,-.4+s.lx,s.ly*1.4,3.2,1.9);g.strokeStyle='rgba(20,24,28,.4)';g.lineWidth=.5;[-1,1].forEach(function(k){g.beginPath();g.moveTo(2.4,k*2.4);g.quadraticCurveTo(-2,k*3.1,-5.6,k*.7);g.stroke()})}
      var y=s.look*1.3;g.fillStyle=f||'#2c2d2f';g.beginPath();g.moveTo(6.6,y-.6);g.lineTo(9,y*1.3);g.lineTo(6.6,y+.6);g.fill();g.fillStyle=f||(th?'#5b4a37':'#50504e');ell(g,4.7,y*.8,2.6,th?2.1:2.4);if(!f){if(th){g.strokeStyle='#f1ead8';g.lineWidth=.6;[-1,1].forEach(function(k){g.beginPath();g.moveTo(6.4,y+k*.9);g.quadraticCurveTo(4.6,y+k*2,2,y*.8+k*1.8);g.stroke()})}g.fillStyle=s.t%3.1<.13?'#f2f2ee':'#141210';ell(g,5.7,y-1.5,.5,.42);ell(g,5.7,y+1.5,.5,.42)}}
    g.globalAlpha=.32*al;at(g,s.u+1.4+s.alt*.9,s.v+1.7+s.alt*.8,s.h,L,function(){g.scale(c,1);body('#0a1a1c')});g.globalAlpha=al;at(g,s.u,s.v,s.h,L*(1+s.alt*.012),function(){g.scale(c,1);body()});
    if(s.sunk>.4){g.fillStyle='rgba(214,240,236,.5)';for(var i=0;i<4;i++)ell(g,s.u-4+Math.sin(s.t*7+i*2)*4,s.v-3+Math.cos(s.t*5+i*3)*4,.9,.9)}g.globalAlpha=1} // the silver of the air it carries down
  /* A leopard frog on the bank. It gathers itself, goes long, and three kicks later it's under. A while after that, two eyes come up somewhere else */
  function stepFrog(s,dt){var c=Math.cos(s.h),q=Math.sin(s.h),k;s.w-=dt;
    if(s.st==='sit'){if(env.ang&&s.w>.4&&Math.hypot(env.ang.u-s.u,env.ang.v-s.v)<62)s.w=rnd(.05,.4);if(s.w<0){s.st='crouch';s.w=.16;s.h+=turnBy(s.h,s.spot.d*1.57)*.8+rnd(-.3,.3)}}
    else if(s.st==='crouch'){if(s.w<0){s.st='leap';s.x=0}}
    else if(s.st==='leap'){s.x+=dt/.42;s.u+=c*92*dt;s.v+=q*92*dt;s.up=Math.sin(Math.min(1,s.x)*Math.PI);if(s.x>=1){s.up=0;s.st='swim';s.x=0;s.w=rnd(1.5,2.3);if(cb.ring)cb.ring(s.u,s.v,1.1)}}
    else if(s.st==='swim'){s.x+=dt*2.1;k=Math.max(0,Math.sin(s.x*6.283));s.h+=drift(s.t,4)*dt;c=Math.cos(s.h);q=Math.sin(s.h);if(env.river.wet(s.u+c*9,s.v+q*9,2)){s.u+=c*(8+58*k)*dt;s.v+=q*(8+58*k)*dt}s.al=Math.min(1,s.w/1.1);if(s.w<0){s.st='gone';s.w=rnd(12,34)}}
    else if(s.st==='gone'){if(s.w<0){var L=env.frogs.filter(function(f){return Math.hypot(f.u-(env.ang?env.ang.u:-999),f.v-(env.ang?env.ang.v:0))>150});if(!L.length){s.w=8;return}s.spot=pick(L);s.u=s.spot.u;s.v=s.spot.v+s.spot.d*13;s.h=-s.spot.d*1.57+rnd(-.4,.4);s.st='float';s.w=rnd(3,9);s.al=0;if(cb.ring)cb.ring(s.u,s.v,.5)}}
    else if(s.st==='float'){s.al=Math.min(.8,s.al+dt);if(s.w<0){s.st='climb';s.x=0}}
    else{s.x+=dt/.3;s.v-=s.spot.d*13*dt/.3;s.al=1;s.up=Math.sin(Math.min(1,s.x)*Math.PI)*.4;if(s.x>=1){s.up=0;s.v=s.spot.v;s.st='sit';s.w=rnd(14,50)}}}
  function drawFrog(g,s){if(s.st==='gone')return;var L=S.drawn(3.4)/9*Z,wet=s.st==='swim'||s.st==='float',kick=s.st==='leap'?1-Math.pow(1-Math.min(1,s.x*2.4),2):s.st==='swim'?.5-.5*Math.cos(s.x*6.283):s.st==='float'?.55:0,sq=s.st==='crouch'?.86:1,p=s.st==='sit'?1+.05*Math.sin(s.t*7):1;light(s,s.h);
    function legs(col,w){g.strokeStyle=col;g.lineCap='round';g.lineJoin='round';[-1,1].forEach(function(k){g.lineWidth=w;g.beginPath();g.moveTo(-2.6,k*1.5);g.lineTo(-2.2-kick*3.4,k*(4.1-kick*2));g.lineTo(-4.4-kick*4.6,k*(2.6-kick*.8));g.lineTo(-3.3-kick*8,k*(4.4-kick*2.4));g.stroke();g.lineWidth=w*.72;g.beginPath();g.moveTo(1.6,k*1.9);g.lineTo(2.6-kick*3,k*3.7);g.lineTo(3.9-kick*5.4,k*(3.9-kick));g.stroke()})}
    function trunk(f){g.fillStyle=f;g.beginPath();g.moveTo(5,0);g.bezierCurveTo(4.6,2.2,2.4,3*p,0,2.9*p);g.bezierCurveTo(-2.6,2.7,-4,1.6,-4.2,0);g.bezierCurveTo(-4,-1.6,-2.6,-2.7,0,-2.9*p);g.bezierCurveTo(2.4,-3*p,4.6,-2.2,5,0);g.fill()}
    g.globalAlpha=.34*s.al;at(g,s.u+1.2+s.up*7,s.v+1.5+s.up*7,s.h,L,function(){legs('#0a1a14',1.5);trunk('#0a1a14')});g.globalAlpha=s.al*(wet?.72:1);
    at(g,s.u,s.v,s.h,L*(1+s.up*.22),function(){g.scale(sq,1);legs('#6d7a3a',1.5);legs('#8c9a4c',.8);trunk('#7f8f40');g.fillStyle='rgba(236,240,190,.28)';ell(g,.4+s.lx,s.ly,2.6,1.5);g.strokeStyle='#d9cf94';g.lineWidth=.45;[-1,1].forEach(function(k){g.beginPath();g.moveTo(3,k*1.7);g.quadraticCurveTo(0,k*2.3,-3.4,k*1.1);g.stroke()});
      g.fillStyle='#39421c';[[1.6,.7],[.2,-.8],[-1.3,.6],[-2.6,-.5],[.7,1.7],[-1,-1.8],[2.4,-.6]].forEach(function(d){ell(g,d[0],d[1],.62,.5)});[-1,1].forEach(function(k){g.fillStyle='#b9a24a';ell(g,3,k*1.7,.8,.68);g.fillStyle='#14130c';ell(g,3.1,k*1.8,.42,.36)})});g.globalAlpha=1}
  // Off the log and under: it stretches up for a look, slides in, and climbs back out when things are quiet
  function startle(u,v,k){if(!env)return;k=k||1;bank.forEach(function(o){alarm(o,u,v,k)});swim.forEach(function(o){if(o.A.kind==='salmon'||o.chick||o.mood==='under'||o.mood==='hurry')return;var d=Math.hypot(o.u-u,o.v-v);if(d>170*k||R()<.25)return;if(o.A.kind==='duck'){o.mood='hurry';o.mt=rnd(.9,2.2);o.fh=Math.atan2(o.v-v,o.u-u)}else{if(o.A.kind==='beaver'&&cb.splash)cb.splash(o.u-Math.cos(o.h)*20,o.v-Math.sin(o.h)*20,.6);hide(o,rnd(4,8));o.gu=o.u+(o.u<u?-1:1)*rnd(90,190)}});
    small.forEach(function(s){if(s.k==='dipper'&&(s.st==='stand'||s.st==='hop')&&Math.hypot(s.u-u,s.v-v)<130*k)flit(s,u);if(s.k==='frog'&&s.st==='sit'&&Math.hypot(s.u-u,s.v-v)<95*k)s.w=Math.min(s.w,rnd(0,.35));if(s.k==='turtle'&&s.st==='sun'&&Math.hypot(s.u-u,s.v-v)<120*k)s.w=rnd(0,.5)})}
  function turtle(g,s){if(s.st==='gone'||env.t>.93)return;var c=Math.cos(s.h0),q=Math.sin(s.h0),u=s.u+c*s.x,v=s.v+q*s.x,al=s.x>40?Math.max(0,1-(s.x-40)/16):1,i,a,p=s.st==='sun'?0:Math.sin(s.t*13);if(al<=0)return;light(s,s.h0);
    function legs(col){g.fillStyle=col;[[5,5.4,.7],[5,-5.4,-.7],[-5.6,5,2.4],[-5.6,-5,-2.4]].forEach(function(l,i){ell(g,l[0]+p*(i%2?1:-1)*1.3,l[1],2.9,1.35,l[2])});ell(g,-9,0,2.6,.7);ell(g,9.4+s.nk*2.6,Math.sin(s.t*.4)*s.nk*1.4,2.7,1.9)}
    g.globalAlpha=.3*al;at(g,u+2.4,v+2.8,s.h0,Z*.86,function(){legs('#04161c');g.fillStyle='#04161c';ell(g,0,0,9,7)});g.globalAlpha=al;
    at(g,u,v,s.h0,Z*.86,function(){legs('#c4622a');g.fillStyle='#2b211a';ell(g,9.9+s.nk*2.6,Math.sin(s.t*.4)*s.nk*1.4,1.9,1.5);g.fillStyle='#3a2a1a';ell(g,0,0,9,7);
      // each plate of the shell is ridged, like a stack of little trays
      [[0,0],[5,0],[-5,0],[2.6,3.7],[-2.6,3.8],[2.6,-3.7],[-2.6,-3.8]].forEach(function(b){for(i=0;i<3;i++){g.fillStyle=['#5e4527','#7d5e34','#9c7a45'][i];ell(g,b[0]+s.lx*i*.25,b[1]+s.ly*i*.25,2.45-i*.72,2.05-i*.6)}});
      g.fillStyle='rgba(255,240,205,.20)';ell(g,s.lx*3,s.ly*2.6,4.4,2.8)});g.globalAlpha=1}
  function at(g,u,v,h,k,fn){g.save();g.translate(u,v);g.rotate(h);if(k!==1)g.scale(k,k);fn();g.restore()}
  // A duck standing up on the water to beat its wings dry
  function wings(g,A,o){var p=A[o.male?'male':'female'],b=(.55+.45*Math.sin(o.t*24))*o.flap,L=A.len;[-1,1].forEach(function(k){g.fillStyle=p[2];g.beginPath();g.moveTo(L*.22,k*L*.1);g.quadraticCurveTo(L*.30,k*L*(.2+.6*b),L*.04,k*L*(.24+.78*b));g.quadraticCurveTo(-L*.22,k*L*(.2+.45*b),-L*.2,k*L*.1);g.fill();g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=.8;g.beginPath();g.moveTo(L*.0,k*L*(.2+.62*b));g.lineTo(-L*.16,k*L*(.18+.36*b));g.stroke()})}
  // Leaves and branches go back on top of whoever has walked under them: env.grab copies that bit of the picture beforehand, env.put paints it back inside the clip
  function crowns(o,z){return env.grab&&env.trees?env.trees.concat(o.A.in<45&&env.bushes||[]).filter(function(t){return Math.hypot(t.u-o.u,t.v-o.v)<t.r*.95+z}):[]}
  function under(g,L){g.save();g.beginPath();L.forEach(function(t){for(var i=0;i<9;i++){var a=i*.698+t.u,q=t.r*(.50+.1*Math.sin(i*5.3+t.v)),x=t.u+Math.cos(a)*q,y=t.v+Math.sin(a)*q,w=t.r*.34;g.moveTo(x+w,y);g.arc(x,y,w,0,TAU)}g.moveTo(t.u+t.r*.6,t.v);g.arc(t.u,t.v,t.r*.6,0,TAU)});g.clip();env.put(g);g.restore()}
  /* Under the birds: things on the bank and on the water */
  function drawLow(g){if(!env)return;
    small.forEach(function(s){if(s.k==='leaf'&&(s.on||s.fall>0)){g.fillStyle=s.c;g.save();g.translate(s.u,s.v);g.rotate(s.t*(s.on?.3:3));g.beginPath();g.ellipse(0,0,3,1.7*(s.on?1:Math.abs(Math.cos(s.t*4))+.2),0,0,TAU);g.fill();g.restore()}});
    swim.forEach(function(o){var A=o.A,fishy=A.kind==='salmon',q=K(A)*o.s,seen=1-o.sunk;light(o,o.h);
      if(!fishy&&seen>.3){var w=Math.max(0,Math.min(1,(o.sp-7)/26)),far=Math.min(1.5,.4+o.sp/40);if(w>.03)at(g,o.u,o.v,Math.atan2(Math.sin(o.h),Math.cos(o.h)),q,function(){var L=A.len;[[.45,2,1.5,.72,.42],[.1,L*.2,2,.95,.2]].forEach(function(p){g.strokeStyle='rgba(255,255,255,'+(p[4]*w*seen).toFixed(3)+')';g.lineWidth=1.3/K(A);[-1,1].forEach(function(k){g.beginPath();g.moveTo(L*p[0],k*p[1]);g.quadraticCurveTo(-L*.4*far,k*L*.36-o.vh*L*.1,-L*p[2]*far,k*L*p[3]*far-o.vh*L*.5);g.stroke()})})});
        else if(!w||w<.03){g.strokeStyle='rgba(255,255,255,'+(.16*seen).toFixed(3)+')';g.lineWidth=1;g.beginPath();g.ellipse(o.u,o.v,A.len*q*(.62+.06*Math.sin(o.t*2)),A.len*q*(.42+.05*Math.sin(o.t*2)),o.h,0,TAU);g.stroke()}}
      if(seen<.04)return;var tip=1-.42*(o.dip||0),rock=1+.03*Math.sin(o.t*2.3+(o.seed||0));
      g.globalAlpha=.25*seen;at(g,o.u+(fishy?6:4),o.v+(fishy?7:5),o.h,q,function(){g.scale(tip,1);swimmer(g,A,o,'#04161c')});g.globalAlpha=(fishy?.74:1)*(o.sunk>.02?Math.max(.0,1-o.sunk*1.1):1);
      at(g,o.u,o.v,o.h,q*(1-.12*o.sunk),function(){g.scale(tip,rock);if(o.flap>0)wings(g,A,o);swimmer(g,A,o)});g.globalAlpha=1});
    small.forEach(function(s){if(s.k==='turtle')turtle(g,s);else if(s.k==='dipper'&&env.t<.93)drawDipper(g,s);else if(s.k==='frog')drawFrog(g,s)});
    bank.slice().sort(function(a,b){return a.v-b.v}).forEach(function(o){var A=o.A,q=K(A),z=o.z||0,k=(A.len*.17+3)*q*.8+z*.7,f=A.bird?walker:function(g,A,o,fl){quad(g,A,o,env.season,fl)},sx=1+(o.run||0)*.07*Math.sin(o.step*TAU);if(o.wait>0)return;light(o,o.h);var L=A.wade?[]:crowns(o,size(A)*1.2);if(L.length)env.grab(o.u,o.v,size(A)*2.2+k);
      if(A.wade){g.strokeStyle='rgba(255,255,255,'+(.22+.2*o.gait)+')';g.lineWidth=1;g.beginPath();g.ellipse(o.u,o.v,(6.4+Math.sin(o.t*2)+o.gait*2)*q,(4.2+o.gait*1.4)*q,o.h,0,TAU);g.stroke()}
      g.globalAlpha=.32-Math.min(.14,z*.01);at(g,o.u+k,o.v+k*.86,o.h,q*1.02,function(){g.scale(sx,1);f(g,A,o,'#0a1a16')});g.globalAlpha=1;at(g,o.u,o.v,o.h,q*(1+z*.004),function(){g.scale(sx,1);f(g,A,o)});if(L.length)under(g,L)})}
  /* Over everything: insects, birds and their shadows, snow */
  function drawHigh(g,scale,zoom){if(!env)return;var k0=Math.max(1,scale||1),dusk=env.t;
    air.forEach(function(o){if(o.mode==='sit')return;g.globalAlpha=.17+.12*Math.max(0,1-o.alt/14);at(g,o.u+o.alt*.86,o.v+o.alt*.8,o.h,.96*Z,function(){flyer(g,o.A,o,'#04161c')})});g.globalAlpha=1;
    small.forEach(function(s){var v,i;
      if(s.k==='butterfly'){if(env.t>.88)return;v=s.far?env.river.far(s.u)-s.off:env.river.near(s.u)+s.off;var f=s.sit>0?.55+.42*Math.sin(s.t*1.4):Math.abs(Math.sin(s.t*11+Math.sin(s.t*3)))*.8+.2,z=s.s*k0;g.fillStyle='rgba(8,24,18,.22)';g.beginPath();g.ellipse(s.u+4,v+5,3*f*z,2.2*z,0,0,TAU);g.fill();at(g,s.u,v,s.far?-(s.dir||0):(s.dir||0),z,function(){[-1,1].forEach(function(k){g.save();g.scale(1,k*f);g.fillStyle=s.c[1];g.beginPath();g.ellipse(1.2,2.7,2.5,2.7,.5,0,TAU);g.ellipse(-1.6,2.2,2,2.1,-.4,0,TAU);g.fill();g.fillStyle=s.c[0];g.beginPath();g.ellipse(1.1,2.5,1.8,2,.5,0,TAU);g.fill();g.beginPath();g.ellipse(-1.5,2,1.4,1.5,-.4,0,TAU);g.fill();g.restore()});g.fillStyle='#1d1712';ell(g,0,0,2.6,.6)})}
      else if(s.k==='dragonfly'){if(env.t>.9)return;var a=env.river.far(s.u),b=env.river.near(s.u);v=a+s.q*(b-a);g.fillStyle='rgba(4,22,28,.2)';ell(g,s.u+5,v+6,4.5,1);at(g,s.u,v,s.h||0,k0,function(){g.globalAlpha=.55+.25*Math.sin(s.t*60);g.fillStyle='#e6f2f6';[-1,1].forEach(function(k){ell(g,1.4,k*4,1,3.9,k*-.16);ell(g,-.8,k*3.7,1,3.6,k*.18)});g.globalAlpha=1;g.fillStyle=s.c;ell(g,-3.6,0,4.4,.6);ell(g,1.2,0,1.8,1.05);g.fillStyle='#1d2a2e';ell(g,3,0,1,1.2)})}
      else if(s.k==='swarm'){a=env.river.far(s.u);b=env.river.near(s.u);v=a+s.q*(b-a);var al=.72*(s.n?Math.max(0,Math.min(1,((env.hatch||0)-.3)*9-s.n)):Math.min(1,.4+(env.hatch||0)));if(al<.03)return;g.fillStyle='rgba(250,246,226,'+al+')';for(i=0;i<s.d.length;i++){var d=s.d[i],x=s.u+Math.cos(d[0]+s.t*d[3]*.6)*d[2]*1.5+Math.sin(s.t*3.1+d[1])*2,y=v+Math.sin(d[1]+s.t*d[3])*d[2]*.8+Math.abs(Math.sin(s.t*2.4*d[3]+d[0]))*-7;var z=(.65+.25*(env.hatch||0))*k0/(zoom||1);// a mayfly from above: a blur of pale wing either side of a thin body
          var h=d[1]+Math.sin(s.t*d[3]*.8+d[0])*.9,bt=.62+.38*Math.sin(s.t*23+d[0]*7);g.save();g.translate(x,y);g.rotate(h);g.beginPath();g.ellipse(-z*.1,-z*.95*bt,z*.62,z*1.05*bt,.32,0,7);g.ellipse(-z*.1,z*.95*bt,z*.62,z*1.05*bt,-.32,0,7);g.fill();g.fillStyle='rgba(74,62,40,'+al+')';g.beginPath();g.ellipse(z*.25,0,z*1.35,z*.3,0,0,7);g.fill();g.fillStyle='rgba(250,246,226,'+al+')';g.restore()}}
      else if(s.k==='flake'){g.fillStyle='rgba(255,255,255,.85)';ell(g,s.u,s.v,s.z,s.z)}});
    air.forEach(function(o){if(o.mode==='sit')return;light(o,o.h);var up=.94+.12*Math.min(1,o.alt/o.A.alt);at(g,o.u,o.v,o.h,up*Z,function(){if(o.got&&o.st==='rise'||o.got&&o.mode==='go'){g.fillStyle='#8f7a4e';ell(g,o.A.span*.02,0,o.A.span*.11,o.A.span*.022);g.fillStyle='#5e5236';ell(g,-o.A.span*.09,0,o.A.span*.03,o.A.span*.03)}flyer(g,o.A,o)})})}
  /* Fireflies glow, so they go on after the evening light */
  function drawGlow(g){if(!env||env.t<.84)return;var up=Math.min(1,(env.t-.84)/.07);small.forEach(function(s){if(s.k!=='firefly')return;var p=(s.t%s.p)/s.p;if(p>.3)return;var a=Math.sin(p/.3*3.14)*up,u=s.u+Math.sin(s.t*.4)*12,v=(s.far?env.river.far(u)-s.off:env.river.near(u)+s.off)-p*18;g.fillStyle='rgba(216,255,110,'+a*.16+')';ell(g,u,v,8,8);g.fillStyle='rgba(226,255,130,'+a*.34+')';ell(g,u,v,4,4);g.fillStyle='rgba(248,255,205,'+a+')';ell(g,u,v,1.5,1.5)})}
  return{startle:startle,hatch:function(k){if(env)env.hatch=k},scale:function(z){Z=z},reset:reset,step:step,drawLow:drawLow,drawHigh:drawHigh,drawGlow:drawGlow,addBank:addBank,addAir:addAir,addSwim:addSwim,get s(){return{bank:bank,air:air,swim:swim,small:small,env:env}}}}
root.Wild={make:make,_draw:{quad:quad,walker:walker,swimmer:swimmer,flyer:flyer},LAND:LAND,SWIM:SWIM,AIR:AIR,REGION:REGION,
  name:function(id){return(LAND[id]||SWIM[id]||AIR[id]||{}).name}};
})(this);
