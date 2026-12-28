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
  montana:{land:['elk','muledeer','moose','pronghorn','grizzly','coyote','fox'],swim:['merganser','goose','otter','beaver'],air:['osprey','eagle','pelican','magpie','raven','geese','swallow']},
  frontrange:{land:['muledeer','bighorn','bighorn','elk','fox','blackbear','coyote'],swim:['mallard','merganser','beaver'],air:['redtail','goldeneagle','magpie','raven','geese','swallow','songbirds']},
  vermont:{land:['whitetail','whitetail','turkey','turkey','heron','fox','raccoon','blackbear','moose'],swim:['merganser','merganser','merganser','mallard','otter','beaver'],air:['kingfisher','swallow','swallow','osprey','heronfly','redtail','geese','crow','songbirds']},
  plateau:{land:['moose','moose','elk','muledeer','crane','fox','coyote'],swim:['swan','swan','goose','merganser','otter'],air:['osprey','eagle','swanfly','cranefly','pelican','swallow','geese']},
  sierra:{land:['muledeer','muledeer','blackbear','coyote','marmot'],swim:['mallard'],air:['goldeneagle','redtail','raven','swallow','songbirds']},
  driftless:{land:['cow','cow','whitetail','turkey','fox','raccoon','crane'],swim:['mallard','goose'],air:['redtail','eagle','cranefly','vulture','geese','swallow','songbirds','crow']},
  whites:{land:['elk','elk','muledeer','turkey','blackbear','coyote','wolf'],swim:['mallard'],air:['redtail','goldeneagle','raven','vulture','swallow','songbirds']},
  gila:{land:['elk','muledeer','turkey','blackbear','coyote','wolf'],swim:['mallard'],air:['redtail','goldeneagle','raven','vulture','swallow','songbirds']},
  tongass:{land:['blackbear','blackbear','sitkadeer','sitkadeer','islandwolf','heron'],swim:['sockeye','sockeye','coho','coho','merganser','otter'],air:['eagle','eagle','eagle','raven','raven','kingfisher','heronfly','songbirds']},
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
  var L=A.len,w=A.w,ph=a.step,mv=a.moving?1:0,c=flat||(season==='winter'&&A.cw)||A.c,d=flat||A.d,l=flat||A.l,sway=Math.sin(ph)*mv*.05,hx=L*.44+A.neck,hy=Math.sin(a.look)*(A.neck+3)*.7,i;
  // legs: from above you see little more than the feet, until it walks
  g.lineCap='round';g.strokeStyle=d;[[.30,1,0],[.30,-1,Math.PI],[-.36,1,Math.PI],[-.36,-1,0]].forEach(function(q){var s=Math.sin(ph+q[2])*mv*L*.15+L*.02;g.lineWidth=A.round?w*.36:w*.22;g.beginPath();g.moveTo(L*q[0],q[1]*w*.5);g.lineTo(L*q[0]+s,q[1]*w*(A.round?.80:.70));g.stroke();if(A.round){g.fillStyle=d;ell(g,L*q[0]+s+w*.1,q[1]*(w*.86),w*.26,w*.19)}});
  // tail
  if(A.tail==='flag'){g.fillStyle=d;ell(g,-L*.55,0,4,1.7);g.fillStyle=l;ell(g,-L*.56,0,3,.8)}
  if(A.tail==='rope'){g.strokeStyle=d;g.lineWidth=1.3;g.beginPath();g.moveTo(-L*.5,0);g.quadraticCurveTo(-L*.58,Math.sin(a.t*2.1)*3,-L*.66,Math.sin(a.t*2.1)*5);g.stroke();g.fillStyle=d;ell(g,-L*.67,Math.sin(a.t*2.1)*5.2,1.9,1.2)}
  if(A.tail==='short'){g.fillStyle=l;ell(g,-L*.55,0,L*.06,w*.17);g.fillStyle='#1c1512';ell(g,-L*.60,0,L*.035,w*.15)}
  if(A.tail==='brush'||A.tail==='fox'){var tw=Math.sin(a.t*3)*.12+.1;g.save();g.translate(-L*.48,0);g.rotate(tw);g.fillStyle=flat||(A.tail==='fox'?c:c);ell(g,-L*.36,0,L*.36,w*.78);g.fillStyle=A.tail==='fox'?l:d;ell(g,-L*.64,0,L*.09,w*.44);if(!flat){g.fillStyle='rgba(255,240,212,.16)';ell(g,-L*.32,a.ly*w*.32,L*.26,w*.26);g.fillStyle='rgba(14,8,4,.20)';ell(g,-L*.34,-a.ly*w*.42,L*.28,w*.24)}g.restore()}
  if(A.tail==='ring'){g.save();g.translate(-L*.46,0);g.rotate(Math.sin(a.t*2)*.2);for(i=0;i<6;i++){g.fillStyle=i%2?c:d;ell(g,-1-i*1.9,0,1.8,1.9-i*.1)}g.restore()}
  if(A.tail==='thin'){g.strokeStyle=d;g.lineWidth=1.5;g.beginPath();g.moveTo(-L*.45,0);g.quadraticCurveTo(-L*.8,2,-L*1.05,Math.sin(a.t*2)*2);g.stroke()}
  // body and neck in one outline, sampled from tail to nape
  var B=BUILD[A.build],nk=A.neck,x0=L*.44,pts=[],lx=a.lx,ly=a.ly;
  B.p.forEach(function(p){pts.push([p[0]*L,0,p[1]*w])});[.35,.7,1].forEach(function(t,j){pts.push([x0+nk*t,hy*t*t,B.n[j]*w])});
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
  var H=A.head,ha=a.look*.8+Math.atan2(hy,A.neck+6)*.5;g.save();g.translate(hx,hy);g.rotate(ha);if(A.hump>1)g.scale(.86,1.55);
  g.fillStyle=flat||(A.mane||A.hump>1?A.d:c);
  if(A.ear){[-1,1].forEach(function(k){g.save();g.translate(-H*.08,k*H*.26);g.rotate(k*(1.05+Math.sin(a.t*1.3+k)*.12));if(A.round)ell(g,A.ear*.5,0,A.ear*.62,A.ear*.6);else{ell(g,A.ear*.7,0,A.ear*.8,A.ear*.34);if(!flat){g.fillStyle=l;g.globalAlpha=.4;ell(g,A.ear*.7,0,A.ear*.45,A.ear*.16);g.globalAlpha=1;g.fillStyle=A.mane||A.hump>1?A.d:c}}g.restore()})}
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
function walker(g,A,a,flat){ // turkey, crane, heron on foot
  var L=A.len,b=A.bird,m=a.moving?1:0,bob=Math.sin(a.step*2)*m*1.4,c=b==='turkey'?'#4b3728':b==='crane'?'#a8a59c':'#7f92a1',i;if(flat)c=flat;
  g.strokeStyle=flat||(b==='turkey'?'#a0604a':'#3d3a34');g.lineWidth=1;g.lineCap='round';[-1,1].forEach(function(k){var s=Math.sin(a.step+(k>0?0:3.14))*m*4;g.beginPath();g.moveTo(0,k*1.6);g.lineTo(s+1,k*2.6);g.lineTo(s+3.4,k*3.4);g.moveTo(s+1,k*2.6);g.lineTo(s+3.8,k*2);g.stroke()});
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
    if(!flat){g.save();g.clip();g.fillStyle='rgba(28,8,8,.42)';for(i=0;i<34;i++){var sx=(i*.618%1-.62)*L*.8;ell(g,sx,(i*.755%1-.5)*L*.15+(sx<0?y(sx/L):0),L*.008,L*.006)}g.strokeStyle='rgba(255,214,190,.16)';g.lineWidth=.5;for(i=0;i<22;i++){g.beginPath();g.arc(L*(.2-i*.028),(i%3-1)*L*.05,L*.03,2,4.3);g.stroke()}var sg=g.createLinearGradient(0,a.ly*L*.12,0,-a.ly*L*.12);sg.addColorStop(0,'rgba(255,226,200,.32)');sg.addColorStop(.4,'rgba(255,226,200,0)');sg.addColorStop(1,'rgba(20,4,8,.5)');g.fillStyle=sg;g.fillRect(-L*.7,-L*.2,L*1.3,L*.4);g.strokeStyle='rgba(40,10,10,.5)';g.lineWidth=.6;[-.07,-.04,-.015,.015,.04,.07].forEach(function(k){g.beginPath();g.moveTo(-L*.47,y(-.47));g.lineTo(-L*.61,y(-.62)+L*k*1.3);g.stroke()});g.restore();g.fillStyle=A.hd;g.beginPath();g.moveTo(L*.52,0);g.quadraticCurveTo(L*.4,-L*.115,L*.24,-L*.118);g.quadraticCurveTo(L*.29,0,L*.24,L*.118);g.quadraticCurveTo(L*.4,L*.115,L*.52,0);g.fill();g.fillStyle='rgba(255,250,226,.22)';ell(g,L*.38,a.ly*L*.035,L*.07,L*.02);g.fillStyle='#14120c';ell(g,L*.41,-L*.052,L*.009,L*.008);ell(g,L*.41,L*.052,L*.009,L*.008);g.strokeStyle='rgba(20,24,14,.5)';g.lineWidth=.6;[-1,1].forEach(function(k){g.beginPath();g.moveTo(L*.27,k*L*.105);g.quadraticCurveTo(L*.31,k*L*.06,L*.29,k*L*.02);g.stroke()});g.fillStyle='rgba(30,6,4,.30)';ell(g,-L*.06,0,L*.32,L*.026);g.fillStyle=A.c;ell(g,L*.1,-L*.14,L*.07,L*.025,.7);ell(g,L*.1,L*.14,L*.07,L*.025,-.7)}return}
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
  var hs=A.span/2,f=b.glide?1:.5+.5*Math.cos(b.ph),ex=b.glide?.98:.52+.48*f,ch=A.span*(A.point?.13:A.f?.215:.185),bl=A.span*(A.neck?.2:.17),bw=A.span*.052,sw=b.glide?0:(1-f)*.22,i,k;
  if(A.legs){g.strokeStyle=flat||'#3b3a34';g.lineWidth=1.3;g.beginPath();g.moveTo(-bl,-1);g.lineTo(-bl*2.5,-1.3);g.moveTo(-bl,1);g.lineTo(-bl*2.5,1.3);g.stroke()}
  // tail fan
  g.fillStyle=flat||A.tail;var tl=A.ltail?bl*2.3:bl*(A.point?1:.95),tw=A.ltail?bw*1.1:bw*(A.f?2.1:1.4);g.beginPath();g.moveTo(-bl*.6,-bw*.7);g.lineTo(-bl*.8-tl,-tw);if(A.point)g.lineTo(-bl*.8-tl*.6,0);else g.quadraticCurveTo(-bl*.8-tl*1.12,0,-bl*.8-tl,tw);g.lineTo(-bl*.8-tl,tw);g.lineTo(-bl*.6,bw*.7);g.fill();
  if(A.rump){g.fillStyle=flat||A.rump;ell(g,-bl*.86,0,bl*.24,bw*1.05)}
  for(k=-1;k<2;k+=2){g.save();g.scale(1,k);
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

/* ---------- Comings and goings ---------- */
function make(cb){ // cb.seen(id,name,u,v), cb.say(call)
  var bank=[],swim=[],air=[],small=[],env=null,T=0,next=0,Z=1; // Z: everything alive is drawn a bit larger on small screens, trout included
  function K(A){return A.k*Z}
  function around(A){return!A.not||A.not.indexOf(env.season)<0}
  function reset(e){env=e;bank=[];swim=[];air=[];small=[];T=0;next=rnd(20,50);
    var w=env.season==='winter',i;
    if(!w){for(i=0;i<(env.season==='fall'?1:3);i++)small.push({k:'butterfly',far:R()<.65,u:rnd(300,1100),off:rnd(16,60),t:R()*50,c:pick([['#f0c13a','#3a2a12'],['#e8782a','#1f1610'],['#f7f5ec','#6a6a60'],['#7aa6e0','#28405f']]),s:rnd(.8,1.15)});}
    if(env.season==='summer')for(i=0;i<2;i++)small.push({k:'dragonfly',u:rnd(300,1100),q:R(),t:R()*20,hu:0,hv:0,c:pick(['#2f8fb5','#3aa06a','#b5452f'])});
    for(i=0;i<3;i++)small.push({k:'swarm',n:i,u:rnd(330,1080),q:rnd(.2,.75),t:R()*30,d:Array.from({length:i?(w?5:8):(w?4:6)},function(){return[R()*TAU,R()*TAU,rnd(6,24),rnd(.7,1.6)]})});
    if(!w&&e.sunny&&env.t<.9)small.push({k:'turtle',u:e.sunny.u,v:e.sunny.v,h0:e.sunny.h,t:R()*20,x:0,st:'sun',w:rnd(30,60),nk:0});
    if(EAST[env.land]&&env.season==='summer')for(i=0;i<18;i++)small.push({k:'firefly',far:R()<.7,u:rnd(200,1200),off:rnd(6,90),t:R()*20,p:rnd(2.4,5)});
    env.snow=w&&R()<.5;if(env.snow)for(i=0;i<130;i++)small.push({k:'flake',u:R()*S.U,v:R()*S.V,z:rnd(.6,1.9),t:R()*9});
    if(env.season==='fall'&&env.wooded)for(i=0;i<6;i++)small.push({k:'leaf',u:R()*S.U,v:R()*S.V,t:R()*20,wait:R()*20,c:pick(['#c4481f','#dd9a2c','#e8b84a','#a8431c'])})}
  function region(){return REGION[env.land]||REGION.def}
  function light(o,h){var c=Math.cos(-h),s=Math.sin(-h);o.lx=-.62*c+.72*s;o.ly=-.62*s-.72*c} // sun direction in the animal's own frame
  // somewhere open to drink, away from downed logs
  function spotFor(){for(var i=0,x;i<9;i++){x=rnd(Math.max(env.u0+190,(env.wall||0)+80),env.wallR?env.wallR-90:env.u1-240);if((env.logs||[]).every(function(l){return Math.abs(l-x)>110}))return x}return x}
  function addBank(id){var A=LAND[id];if(!A||!around(A))return false;var n=A.herd[0]+Math.floor(R()*(A.herd[1]-A.herd[0]+1)),dir=env.wall?-1:env.wallR?1:R()<.5?1:-1,u0=dir>0?env.u0-100:env.u1+100,stop=spotFor(),sd=R()*1e6|0,off=A.wade?-5*K(A):A.w*K(A)+(A.bird?9:7),gap=(A.front+A.back)*K(A);
    for(var i=0;i<n;i++)bank.push({A:A,id:id,dir:dir,u:u0-dir*i*(gap*1.12+8),off:off+(i?rnd(0,A.bird?16:12):0),stop:stop-dir*i*(gap*(env.fence?1.12:.95)+8)+rnd(-6,6),stay:rnd(7,14)*(A.wade?1.8:1),phase:'in',step:R()*6,look:0,lookTo:0,t:R()*9,h:dir>0?0:Math.PI,male:i===0&&(A.rack!=='deer'||R()<.65)||id==='bison',seed:sd+i*77,sp:A.sp*Math.sqrt(K(A))*rnd(.94,1.06),ddl:0});return true}
  function addAir(id){var A=AIR[id];if(!A||!around(A))return false;var fl=A.flock?A.flock[0]+Math.floor(R()*(A.flock[1]-A.flock[0]+1)):1,dir=R()<.5?1:-1,h=(dir>0?0:Math.PI)+rnd(-.32,.32),soar=A.soar&&R()<.6,cu=rnd(env.u0+240,env.u1-240),cv=rnd(110,330),lead={u:dir>0?env.u0-120:env.u1+120,v:A.low?env.river.near(700)*.5+env.river.far(700)*.5+rnd(-60,60):rnd(80,380)},ph=R()*6;
    for(var i=0;i<fl;i++){var k=A.vee?Math.ceil(i/2):0,sd=i%2?1:-1,bx=A.vee?-k*A.span*.62:-(i?rnd(8,40)*i*.7:0),by=A.vee?sd*k*A.span*.58:(i?rnd(-1,1)*(A.span+14)*1.1:0),c=Math.cos(h),s=Math.sin(h);
      air.push({A:A,id:id,h:h,h0:h,u:lead.u+bx*c-by*s,v:lead.v+bx*s+by*c,ph:ph-i*.55,t:0,glide:false,gt:rnd(1,3),soar:soar,cu:cu,cv:cv,turn:R()<.5?1:-1,laps:rnd(.9,1.9),done:0,seed:R()*9,lead:i===0})}
    if(A.say&&cb.say)cb.say(A.say);return true}
  function addSwim(id){var A=SWIM[id];if(!A||(A.not&&A.not.indexOf(env.season)>=0)||(A.late&&env.t<.6))return false;var n=A.n[0]+Math.floor(R()*(A.n[1]-A.n[0]+1)),brood=id==='merganser'&&env.land==='vermont'&&env.season!=='winter'&&env.season!=='fall',fishy=A.kind==='salmon',up=fishy||A.kind!=='duck'&&R()<.5,q=fishy?rnd(.35,.6):R()<.7?rnd(.12,.3):rnd(.62,.76),u0=up?env.u1+70:env.u0-80,gap=(A.front+A.back)*K(A);
    if(brood){ // a hen with her string of ducklings
      n=6+Math.floor(R()*3);up=false;u0=env.u0-60;for(var j=0;j<n;j++)swim.push({A:A,id:id,u:u0-(j?gap*.55+j*gap*.40:0),q:.24+(j?rnd(-.012,.012):0),up:false,t:R()*9,look:0,male:false,s:j?.42:1,lead:j?swim[swim.length-1]:null,back:j>1?gap*.40:gap*.72,h:0,v:null});return true}
    for(var i=0;i<n;i++)swim.push({A:A,id:id,u:u0+(up?1:-1)*i*(fishy?gap*.6+rnd(0,9):gap*1.05+rnd(2,12)),q:q+(i?fishy?rnd(-.13,.13):rnd(-.07,.07):0),up:up,t:R()*9,look:0,male:i===0||(i>2&&R()<.4),h:up?Math.PI:0,v:null});return true}
  function choose(list,f){for(var i=0;i<8;i++)if(f(pick(list)))return}
  function see(o,A){if(o.told||!cb.seen||A.quiet)return;o.told=1;cb.seen(A.see||o.id,A.name,o.u,o.v)}

  function step(dt,t){if(!env)return;T+=dt;env.t=t;var i,o,A,far=env.river.far,near=env.river.near,F={u:0,v:0};
    // One visitor (or small group) at a time, then a quiet stretch with nobody around
    if(!bank.length&&!air.length&&!swim.length){next-=dt;if(next<0){next=rnd(58,110);var q=R();
      if(q<.48)choose(region().air,addAir);else if(q<.64&&env.width>150&&!env.noSwim)choose(region().swim,addSwim);else choose(region().land,addBank)}}
    for(i=bank.length;i--;){o=bank[i];A=o.A;o.t+=dt;var to=null;
      if(o.phase==='in'){to=o.stop;if((o.stop-o.u)*o.dir<2)o.phase='down'}
      else if(o.phase==='down'){o.stay-=dt;o.ddl=Math.min(1,o.ddl+dt*1.1);if(o.stay<0)o.phase='up'}
      else if(o.phase==='up'){o.ddl=Math.max(0,o.ddl-dt*1.1);if(!o.ddl){o.phase='out';if(env.wall)o.dir=1;else if(env.wallR)o.dir=-1}}
      else to=o.dir>0?env.u1+160:env.u0-160;
      // it rocks back before the first step, works up to a walk, and slows into a stop with a last shift of its weight
      if(o.phase!==o.was){if(o.phase==='out')o.lag=.45;if(o.phase==='down')o.sag=1;o.was=o.phase}o.lag=Math.max(0,(o.lag||0)-dt);o.sag=Math.max(0,(o.sag||0)-dt*1.5);
      var full=to===null||o.lag>0?0:o.phase==='in'?Math.max(.22,Math.min(1,Math.abs(o.stop-o.u)/(o.sp*1.3))):1;o.pace=o.pace===undefined?full:o.pace+(full-o.pace)*Math.min(1,dt*2.6);
      o.moving=to!==null&&o.pace>.04;var wantH=o.dir>0?0:Math.PI,turn=A.wade?.2:env.fence?.36:.95; // where a wall or fence runs along the bank there's only room to stand sideways
      // turn toward the water to drink
      var th=(o.dir>0?0:Math.PI)+(o.dir>0?1:-1)*turn*o.ddl,dh=Math.atan2(Math.sin(th-o.h),Math.cos(th-o.h));o.h+=dh*Math.min(1,dt*4);
      if(o.lag>0)o.u-=o.dir*o.sp*.16*dt;if(o.sag>0)o.u+=o.dir*Math.sin(o.sag*6.28)*o.sp*.12*dt;if(o.moving){o.u+=o.dir*o.sp*o.pace*dt;o.step+=dt*o.pace*o.sp*(A.bird?.62:5.4/Math.sqrt(A.len))*(A.len<20?1.5:1)*.62/K(A)}
      if(R()<dt*.7)o.lookTo=o.moving?rnd(-.25,.25):rnd(-.6,.6);o.look+=(o.lookTo-o.look)*Math.min(1,dt*3);
      if(A.wade&&!o.moving){if(o.jab>0)o.jab-=dt;else if(R()<dt*.16)o.jab=1.1}
      var e=far(o.u),sl=(far(o.u+8)-far(o.u-8))/16;// it backs round to stand with just its nose at the water
      var dr=A.wade?o.off:Math.max(4,A.front*K(A)*Math.sin(env.fence?.36:.95)-(A.bird?2:5));o.v=e-o.off+o.ddl*(o.off-dr);o.sl=Math.atan(sl)*(o.dir>0?1:-1)*(1-o.ddl);
      if(o.u>env.u0+120&&o.u<env.u1-120)see(o,A);
      if(o.phase==='out'&&(o.dir>0?o.u>env.u1+155:o.u<env.u0-155))bank.splice(i,1)}
    for(i=swim.length;i--;){o=swim[i];A=o.A;o.t+=dt;var a=far(o.u),b=near(o.u),v=a+o.q*(b-a);env.river.flow(o.u,v,F);var pv=o.v===null?v:o.v;
      env.river.rocks.forEach(function(r){var du=o.u-r.u,dv=pv-r.v,d=Math.hypot(du,dv),k=r.r+A.front*K(A)*.55;if(d<k*1.6)v+=(dv<0?-1:1)*(k*1.6-d)*.8});
      v=Math.max(a+A.back*K(A)*.45+4,Math.min(b-100,v));o.v=pv+(v-pv)*Math.min(1,dt*1.6);var su=A.kind==='salmon'?-17-8*Math.sin(o.t*.6):o.up?-30:F.u*.72+9;if(o.lead)su=Math.max(4,su+(o.lead.u-o.back-o.u)*1.4);o.u+=su*dt;var hh=Math.atan2((o.v-pv)/dt,su);o.h=hh;
      if(R()<dt*.8)o.look=rnd(-.8,.8);if(o.u>env.u0+120&&o.u<env.u1-120)see(o,A);if(o.up?o.u<env.u0-120:o.u>env.u1+120)swim.splice(i,1)}
    for(i=air.length;i--;){o=air[i];A=o.A;o.t+=dt;var sp=A.sp;
      if(o.soar&&!o.done){ // ride a circle for a while, then move on
        var du=o.cu-o.u,dv=o.cv-o.v,d=Math.hypot(du,dv),rad=95,des=d>rad*1.35?Math.atan2(dv,du):Math.atan2(dv,du)-o.turn*1.5708+o.turn*Math.max(-.7,Math.min(.7,(d-rad)/60)),df=Math.atan2(Math.sin(des-o.h),Math.cos(des-o.h));o.h+=Math.max(-1,Math.min(1,df*1.6))*dt*.9;if(d<rad*1.4){o.laps-=dt*sp/(TAU*rad);o.bank=o.turn}if(o.laps<0){o.done=1;o.h0=o.dirOut=R()<.5?0:Math.PI}}
      else if(A.dart){o.h+=Math.sin(o.t*2.1+o.seed*7)*dt*2.6;var back=Math.atan2(Math.sin(o.h0-o.h),Math.cos(o.h0-o.h));o.h+=back*dt*.9}
      else{var b2=Math.atan2(Math.sin(o.h0-o.h),Math.cos(o.h0-o.h));o.h+=(b2*.8+Math.sin(o.t*.7+(A.vee?0:o.seed))*.05)*dt}
      if(A.soar||A.dart||A.bob){o.gt-=dt;if(o.gt<0){o.glide=!o.glide;o.gt=o.glide?(A.soar?rnd(2.5,6):rnd(.25,.6)):(A.soar?rnd(.8,1.7):rnd(.3,.7))}}
      if(!o.glide)o.ph+=dt*A.flap*TAU;o.u+=Math.cos(o.h)*sp*dt;o.v+=Math.sin(o.h)*sp*dt;
      if(o.u>env.u0+130&&o.u<env.u1-130&&o.v>env.v0+20&&o.v<env.v1-20)see(o,A);
      if(o.t>4&&(o.u<env.u0-190||o.u>env.u1+190||o.v<-190||o.v>S.V+190))air.splice(i,1)}
    small.forEach(function(s){s.t+=dt;if(s.k==='flake'){s.v+=(14+s.z*13)*dt;s.u+=(8+Math.sin(s.t*1.4)*12)*dt;if(s.v>S.V){s.v=-5;s.u=R()*S.U}if(s.u>S.U)s.u-=S.U}
      else if(s.k==='turtle'){s.w-=dt;var nk=s.st==='look'?1:s.st==='sun'?.25+.25*Math.sin(s.t*.3):.6;s.nk+=(nk-s.nk)*Math.min(1,dt*5);
        if(s.st==='sun'&&s.w<0){s.st='look';s.w=.8}else if(s.st==='look'&&s.w<0){s.st='slide'}else if(s.st==='slide'){s.x+=(16+s.x*1.6)*dt;if(s.x>38&&!s.wet){s.wet=1;if(cb.ring)cb.ring(s.u+Math.cos(s.h0)*44,s.v+Math.sin(s.h0)*44)}if(s.x>58){s.st='gone';s.w=rnd(26,44)}}
        else if(s.st==='gone'&&s.w<0){s.st='climb';if(cb.ring)cb.ring(s.u+Math.cos(s.h0)*46,s.v+Math.sin(s.h0)*46)}else if(s.st==='climb'){s.x-=7*dt;if(s.x<=0){s.x=0;s.wet=0;s.st='sun';s.w=rnd(40,90)}}}
      else if(s.k==='butterfly'){s.u+=(Math.sin(s.t*.5)*10+Math.sin(s.t*2.7)*16)*dt;s.off=Math.max(8,Math.min(76,s.off+Math.cos(s.t*1.1)*11*dt))}
      else if(s.k==='dragonfly'){s.w=(s.w||0)-dt;s.hang=Math.max(0,(s.hang||0)-dt);if(s.w<0){s.w=rnd(.7,2.1);s.hang=.16;s.tu=Math.max(280,Math.min(1120,s.u+rnd(-90,90)));s.tq=Math.max(.04,Math.min(.9,s.q+rnd(-.2,.2)))}var ou=s.u;if(s.hang>0){s.u-=(s.tu-s.u)*dt*.45;s.vu=s.vq=0}else{s.vu=(s.vu||0)+((s.tu-s.u)*90-(s.vu||0)*11)*dt;s.vq=(s.vq||0)+((s.tq-s.q)*90-(s.vq||0)*11)*dt;s.u+=s.vu*dt;s.q+=s.vq*dt}if(Math.abs(s.tu-s.u)>6&&(s.hang>0||Math.abs(s.u-ou)>.2))s.h=Math.atan2((s.tq-s.q)*300,s.tu-s.u)}
      else if(s.k==='leaf'){if(s.wait>0){s.wait-=dt;return}if(!s.fall&&!s.on){s.fall=2.4;s.u=rnd(200,1100);s.v=far(s.u)+rnd(-20,60)}if(s.fall>0){s.fall-=dt;s.u+=(10+Math.sin(s.t*3)*16)*dt;s.v+=13*dt;if(s.fall<=0){if(env.river.wet(s.u,s.v,3))s.on=1;else{s.wait=rnd(5,14);s.fall=0}}}
        else if(s.on){env.river.flow(s.u,s.v,F);s.u+=F.u*dt;s.v+=F.v*dt;if(s.u>env.u1+30||!env.river.wet(s.u,s.v,1)){s.on=0;s.fall=0;s.wait=rnd(2,12)}}}
      else if(s.k==='swarm')s.u+=Math.sin(s.t*.21)*5*dt})}
  // Off the log and under: it stretches up for a look, slides in, and climbs back out when things are quiet
  function startle(u,v){small.forEach(function(s){if(s.k==='turtle'&&s.st==='sun'&&Math.hypot(s.u-u,s.v-v)<120)s.w=0})}
  function turtle(g,s){if(s.st==='gone'||env.t>.93)return;var c=Math.cos(s.h0),q=Math.sin(s.h0),u=s.u+c*s.x,v=s.v+q*s.x,al=s.x>40?Math.max(0,1-(s.x-40)/16):1,i,a,p=s.st==='sun'?0:Math.sin(s.t*13);if(al<=0)return;light(s,s.h0);
    function legs(col){g.fillStyle=col;[[5,5.4,.7],[5,-5.4,-.7],[-5.6,5,2.4],[-5.6,-5,-2.4]].forEach(function(l,i){ell(g,l[0]+p*(i%2?1:-1)*1.3,l[1],2.9,1.35,l[2])});ell(g,-9,0,2.6,.7);ell(g,9.4+s.nk*2.6,Math.sin(s.t*.4)*s.nk*1.4,2.7,1.9)}
    g.globalAlpha=.3*al;at(g,u+2.4,v+2.8,s.h0,Z*.86,function(){legs('#04161c');g.fillStyle='#04161c';ell(g,0,0,9,7)});g.globalAlpha=al;
    at(g,u,v,s.h0,Z*.86,function(){legs('#c4622a');g.fillStyle='#2b211a';ell(g,9.9+s.nk*2.6,Math.sin(s.t*.4)*s.nk*1.4,1.9,1.5);g.fillStyle='#3a2a1a';ell(g,0,0,9,7);
      // each plate of the shell is ridged, like a stack of little trays
      [[0,0],[5,0],[-5,0],[2.6,3.7],[-2.6,3.8],[2.6,-3.7],[-2.6,-3.8]].forEach(function(b){for(i=0;i<3;i++){g.fillStyle=['#5e4527','#7d5e34','#9c7a45'][i];ell(g,b[0]+s.lx*i*.25,b[1]+s.ly*i*.25,2.45-i*.72,2.05-i*.6)}});
      g.fillStyle='rgba(255,240,205,.20)';ell(g,s.lx*3,s.ly*2.6,4.4,2.8)});g.globalAlpha=1}
  function at(g,u,v,h,k,fn){g.save();g.translate(u,v);g.rotate(h);if(k!==1)g.scale(k,k);fn();g.restore()}
  /* Under the birds: things on the bank and on the water */
  function drawLow(g){if(!env)return;
    small.forEach(function(s){if(s.k==='leaf'&&(s.on||s.fall>0)){g.fillStyle=s.c;g.save();g.translate(s.u,s.v);g.rotate(s.t*(s.on?.3:3));g.beginPath();g.ellipse(0,0,3,1.7*(s.on?1:Math.abs(Math.cos(s.t*4))+.2),0,0,TAU);g.fill();g.restore()}});
    swim.forEach(function(o){var A=o.A;light(o,o.h);g.strokeStyle='rgba(255,255,255,.42)';g.lineWidth=1.2;if(A.kind!=='salmon')at(g,o.u,o.v,o.h,K(A)*(o.s||1),function(){var L=A.len;g.lineWidth=1.3/K(A);[-1,1].forEach(function(k){g.beginPath();g.moveTo(L*.45,k*2);g.quadraticCurveTo(-L*.3,k*L*.34,-L*1.5,k*L*.72);g.stroke()});g.strokeStyle='rgba(255,255,255,.2)';[-1,1].forEach(function(k){g.beginPath();g.moveTo(L*.1,k*L*.2);g.quadraticCurveTo(-L*.7,k*L*.44,-L*2,k*L*.95);g.stroke()})});
      var deep=A.kind==='salmon';g.globalAlpha=.25;at(g,o.u+(deep?6:4),o.v+(deep?7:5),o.h,K(A)*(o.s||1),function(){swimmer(g,A,o,'#04161c')});g.globalAlpha=deep?.74:1;at(g,o.u,o.v,o.h,K(A)*(o.s||1),function(){swimmer(g,A,o)});g.globalAlpha=1});
    small.forEach(function(s){if(s.k==='turtle')turtle(g,s)});
    bank.slice().sort(function(a,b){return a.v-b.v}).forEach(function(o){var A=o.A,h=o.h+(o.sl||0),q=K(A),k=(A.len*.17+3)*q*.8,f=A.bird?walker:function(g,A,o,fl){quad(g,A,o,env.season,fl)};light(o,h);
      if(A.wade){g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=1;g.beginPath();g.ellipse(o.u,o.v,(7+Math.sin(o.t*2))*q,4.6*q,0,0,TAU);g.stroke()}
      g.globalAlpha=.32;at(g,o.u+k,o.v+k*.86,h,q*1.02,function(){f(g,A,o,'#0a1a16')});g.globalAlpha=1;at(g,o.u,o.v,h,q,function(){f(g,A,o)})})}
  /* Over everything: insects, birds and their shadows, snow */
  function drawHigh(g,scale,zoom){if(!env)return;var k0=Math.max(1,scale||1),dusk=env.t;
    air.forEach(function(o){g.globalAlpha=.17;at(g,o.u+o.A.alt*.86,o.v+o.A.alt*.8,o.h,.96*Z,function(){flyer(g,o.A,o,'#04161c')})});g.globalAlpha=1;
    small.forEach(function(s){var v,i;
      if(s.k==='butterfly'){if(env.t>.88)return;v=s.far?env.river.far(s.u)-s.off:env.river.near(s.u)+s.off;var f=Math.abs(Math.sin(s.t*11))*.8+.2,z=s.s*k0;g.fillStyle='rgba(8,24,18,.22)';g.beginPath();g.ellipse(s.u+4,v+5,3*f*z,2.2*z,0,0,TAU);g.fill();at(g,s.u,v,Math.sin(s.t*.8)*.9-1.57,z,function(){[-1,1].forEach(function(k){g.save();g.scale(1,k*f);g.fillStyle=s.c[1];g.beginPath();g.ellipse(1.2,2.7,2.5,2.7,.5,0,TAU);g.ellipse(-1.6,2.2,2,2.1,-.4,0,TAU);g.fill();g.fillStyle=s.c[0];g.beginPath();g.ellipse(1.1,2.5,1.8,2,.5,0,TAU);g.fill();g.beginPath();g.ellipse(-1.5,2,1.4,1.5,-.4,0,TAU);g.fill();g.restore()});g.fillStyle='#1d1712';ell(g,0,0,2.6,.6)})}
      else if(s.k==='dragonfly'){if(env.t>.9)return;var a=env.river.far(s.u),b=env.river.near(s.u);v=a+s.q*(b-a);g.fillStyle='rgba(4,22,28,.2)';ell(g,s.u+5,v+6,4.5,1);at(g,s.u,v,s.h||0,k0,function(){g.globalAlpha=.55+.25*Math.sin(s.t*60);g.fillStyle='#e6f2f6';[-1,1].forEach(function(k){ell(g,1.4,k*4,1,3.9,k*-.16);ell(g,-.8,k*3.7,1,3.6,k*.18)});g.globalAlpha=1;g.fillStyle=s.c;ell(g,-3.6,0,4.4,.6);ell(g,1.2,0,1.8,1.05);g.fillStyle='#1d2a2e';ell(g,3,0,1,1.2)})}
      else if(s.k==='swarm'){a=env.river.far(s.u);b=env.river.near(s.u);v=a+s.q*(b-a);var al=.72*(s.n?Math.max(0,Math.min(1,((env.hatch||0)-.3)*9-s.n)):Math.min(1,.4+(env.hatch||0)));if(al<.03)return;g.fillStyle='rgba(250,246,226,'+al+')';for(i=0;i<s.d.length;i++){var d=s.d[i],x=s.u+Math.cos(d[0]+s.t*d[3]*.6)*d[2]*1.5+Math.sin(s.t*3.1+d[1])*2,y=v+Math.sin(d[1]+s.t*d[3])*d[2]*.8+Math.abs(Math.sin(s.t*2.4*d[3]+d[0]))*-7;var z=(.65+.25*(env.hatch||0))*k0/(zoom||1);g.fillRect(x-z,y-z,z*2,z*2)}}
      else if(s.k==='flake'){g.fillStyle='rgba(255,255,255,.85)';ell(g,s.u,s.v,s.z,s.z)}});
    air.forEach(function(o){light(o,o.h);at(g,o.u,o.v,o.h,1.06*Z,function(){flyer(g,o.A,o)})})}
  /* Fireflies glow, so they go on after the evening light */
  function drawGlow(g){if(!env||env.t<.84)return;var up=Math.min(1,(env.t-.84)/.07);small.forEach(function(s){if(s.k!=='firefly')return;var p=(s.t%s.p)/s.p;if(p>.3)return;var a=Math.sin(p/.3*3.14)*up,u=s.u+Math.sin(s.t*.4)*12,v=(s.far?env.river.far(u)-s.off:env.river.near(u)+s.off)-p*18;g.fillStyle='rgba(216,255,110,'+a*.16+')';ell(g,u,v,8,8);g.fillStyle='rgba(226,255,130,'+a*.34+')';ell(g,u,v,4,4);g.fillStyle='rgba(248,255,205,'+a+')';ell(g,u,v,1.5,1.5)})}
  return{startle:startle,hatch:function(k){if(env)env.hatch=k},scale:function(z){Z=z},reset:reset,step:step,drawLow:drawLow,drawHigh:drawHigh,drawGlow:drawGlow,addBank:addBank,addAir:addAir,addSwim:addSwim,get s(){return{bank:bank,air:air,swim:swim,env:env}}}}
root.Wild={make:make,_draw:{quad:quad,walker:walker,swimmer:swimmer,flyer:flyer},LAND:LAND,SWIM:SWIM,AIR:AIR,REGION:REGION,
  name:function(id){return(LAND[id]||SWIM[id]||AIR[id]||{}).name}};
})(this);
