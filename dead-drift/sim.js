/* Dead Drift: river, line and trout. No drawing in here, so it can also run in Node for testing.
   World units: u runs downstream (0 to 1400), v runs across from the far bank (0) to the near bank (600). */
(function(root){
'use strict';
/* How long to draw something alive, in river units, from its real length in inches. Trout have to be drawn about twice life size to be seen, so everything
   shares this one curve: small things are helped along, big things less, and a longer animal is always drawn longer than a shorter one. */
function drawn(inches){return 6.57*Math.pow(inches,.58)}
var U=1400,V=600,C=10,NX=U/C,NY=V/C;

function rng(seed){var a=seed>>>0;return function(){a=(a+0x6D2B79F5)|0;var t=Math.imul(a^(a>>>15),1|a);
  t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
function hash(str){var h=2166136261;for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function clamp(x,a,b){return x<a?a:x>b?b:x}
function lerp(a,b,t){return a+(b-a)*t}

/* ---------- River ---------- */
/* Rivers first, then the creeks. They're named for real ones and built to fish like them, not mapped from them.
   speed: average current, rocks: how many, rockR: their size, far: how close the far bank is, tongue/flat: how strong and
   how wide the fast lane is, fish: how many, mix: species odds, big: length range of the best fish, max: longest of the rest,
   near: where the near bank is, creek: narrow enough to fish from the bank, land: which landscape and wildlife (scene.js, wildlife.js),
   fussy: added to how closely the fly must match, tol: added to how much drag they put up with, way: what kind of water it is and
   so how it has to be fished (WATERS below), deep: how many trout feed near the bottom, from: no trout upstream of here. */
/* What each kind of water asks of you. A river with no way set fishes like PLAIN: a few feet of lead and a reach upstream.
   head: how close to a trout a fly can land without scaring it, line: the same for the fly line, see: how far off it notices the fly,
   float: seconds before broken water drowns the fly (0 is never), stand: how far back you have to be when you cast,
   looks: how many times a trout will turn down one fly, or break off on it, before it's done with that fly (0 is no limit). Then it's easier to please with another.
   leader: the fly has to reach the trout ahead of the leader, so it has to come from upstream of it. from: how far down the run the trout start.
   tip is said the first time you fish that kind of water. */
var LOOKS=3,PLAIN={head:20,line:11,see:56,float:0,stand:0,leader:false,looks:0,from:420},WATERS={
  glass:{head:64,line:26,see:78,leader:true,from:640,tip:'Wade upstream of a trout. Here the fly has to get there before your leader.'},
  smooth:{head:56,line:20,tip:'Land the fly well upstream. On smooth water, a close landing scares them.'},
  shy:{head:52,line:18,stand:185,tip:'Stay well back. These trout bolt if you cast from close by.'},
  shycreek:{head:48,line:16,stand:120,tip:'Stay well back. These trout bolt if you cast from close by.'},
  pocket:{head:11,line:7,see:36,float:1.1,tip:'Make short casts. Land the fly just above the trout, before the rough water sinks it.'},
  steps:{head:11,line:7,see:44,float:1.4,tip:'Make short casts. Land the fly just above the trout, before the rough water sinks it.'},
  deep:{looks:LOOKS,tip:'Try a dropper here. Most of these trout feed near the bottom.'}};
function waterOf(o){var w=o&&WATERS[o.way],q={},k;for(k in PLAIN)q[k]=PLAIN[k];if(w)for(k in w)q[k]=w[k];return q}
/* Would a trout see the leader before the fly? Measured where the leader joins the line: it has to trail upstream of the fly. */
function leaderFirst(line){return line.p[N-9].u>line.p[N].u-8}
var RIVERS=[
  {id:'rapidan',way:'steps',land:'blueridge',name:'Rapidan River',place:'Virginia',level:'Easy',note:'A small mountain stream full of boulders. Eager little brook trout, on short casts.',
    speed:44,rocks:[8,10],rockR:[12,18],far:215,fish:[7,9],mix:{brook:1},big:[10,13],max:10,fussy:-.2,tol:3,water:[92,100,70],pic:[360,0,860],
    tone:[[0,[150,122,70],.10],[.30,[116,106,62],.32],[.55,[70,82,58],.55],[.78,[32,52,46],.77],[1,[12,28,30],.92]],first:{lay:'hollow'}},
  {id:'slough',land:'meadow',name:'Slough Creek',place:'Wyoming',level:'Easy',note:'Slow meadow water. Cutthroat that forgive a bit of drag, and now and then a cutbow.',
    speed:36,rocks:[2,3],rockR:[12,16],far:172,flat:1,fish:[5,7],mix:{cutthroat:.93,cutbow:.07},big:[16,20],max:16,fussy:-.1,tol:3,water:[88,106,88],pic:[300,0,860],
    tone:[[0,[158,140,102],.12],[.30,[112,116,86],.34],[.55,[68,92,80],.56],[.78,[36,64,66],.76],[1,[16,38,48],.92]],first:{lay:'lamar'}},
  {id:'northfork',land:'ozark',name:'North Fork of the White',place:'Missouri',level:'Medium',note:'Clear, spring-fed riffles and ledges. Wild rainbows, plus a few browns.',
    speed:52,rocks:[4,6],rockR:[14,26],far:158,fish:[6,7],mix:{rainbow:.75,brown:.25},big:[16,21],max:15,water:[26,138,150],clean:1,pic:[345,0,860],
    first:{lay:'pool'}},
  {id:'ausable',way:'smooth',land:'northwoods',name:'Au Sable River',place:'Michigan',level:'Medium',note:'Smooth, steady and tea-colored. Land the fly well upstream of its browns and brook trout.',
    speed:44,rocks:[1,2],rockR:[10,15],far:156,flat:.6,fish:[6,8],mix:{brown:.59,brook:.39,tiger:.02},big:[16,21],max:14,tame:1,water:[122,84,36],pic:[430,0,860],
    tone:[[0,[190,146,84],.16],[.30,[142,100,52],.42],[.55,[86,62,34],.66],[.78,[46,38,24],.84],[1,[20,22,18],.95]],first:{lay:'cedars'}},
  {id:'madison',way:'pocket',land:'montana',name:'Madison River',place:'Montana',level:'Medium',note:'Fast and bouldery from bank to bank. Fish short casts into the soft spots.',
    speed:63,rocks:[8,10],rockR:[15,30],far:140,fish:[7,8],mix:{brown:.5,rainbow:.5},big:[17,22],max:17,fussy:-.1,tol:4,water:[62,104,128],pic:[330,0,860],
    tone:[[0,[168,158,126],.12],[.30,[108,126,118],.34],[.55,[62,98,116],.56],[.78,[28,66,96],.75],[1,[10,32,58],.90]],riffle:1.5,first:{lay:'riffle'}},
  {id:'platte',way:'deep',deep:[6,8],land:'frontrange',name:'South Platte River',place:'Colorado',level:'Hard',note:'Trout that have seen every fly in the box. Most feed deep, so hang a nymph.',
    speed:48,rocks:[5,7],rockR:[13,24],far:164,fish:[2,3],mix:{rainbow:.38,brown:.47,cutbow:.15},big:[17,22],max:16,fussy:.2,tol:-1,water:[96,112,74],pic:[330,0,860],
    tone:[[0,[196,142,64],.12],[.30,[156,122,58],.34],[.55,[88,106,62],.56],[.78,[34,78,60],.77],[1,[12,44,42],.90]],first:{lay:'canyon'}},
  // The Taylor in its canyon, between the dam and Almont: a cold tailwater pushing through pink granite that came down off the walls. The green drakes in July are what people drive for
  {id:'taylor',way:'pocket',land:'taylor',name:'Taylor River',place:'Colorado',level:'Medium',note:'Quick canyon water over pink granite. Come in summer for the green drakes.',
    speed:58,rocks:[7,9],rockR:[15,32],far:162,fish:[6,8],mix:{brown:.54,rainbow:.36,cutbow:.1},big:[17,22],max:15.5,fussy:.05,tol:2,water:[92,92,56],pic:[500,0,860],
    tone:[[0,[186,138,82],.12],[.30,[140,114,64],.34],[.55,[82,90,54],.56],[.78,[34,64,52],.76],[1,[10,32,36],.91]],riffle:1.3,first:{lay:'chute'}},
  {id:'battenkill',way:'shy',land:'vermont',name:'Batten Kill',place:'Vermont',level:'Hard',note:'Few fish and wary ones. Stand well back and cast long.',
    speed:46,rocks:[2,4],rockR:[12,20],far:150,fish:[4,5],mix:{brown:.69,brook:.29,tiger:.02},big:[18,23],max:15,fussy:.15,tol:-2,tame:1,water:[112,106,50],pic:[560,0,840],
    first:{lay:'bridge'}},
  {id:'henrysfork',way:'glass',land:'plateau',name:'Henrys Fork',place:'Idaho',level:'Expert',note:'Wide, flat and glassy. Big rainbows that have to see the exact fly before your leader.',
    speed:38,rocks:[0,1],rockR:[12,16],far:146,flat:1,weeds:1,fish:[4,5],mix:{rainbow:.96,cutbow:.04},big:[20,25],max:18,min:12,fussy:.25,tol:-6,tame:1,water:[62,104,112],pic:[420,20,900],
    tone:[[0,[156,150,108],.14],[.30,[102,122,100],.36],[.55,[58,94,98],.58],[.78,[30,66,82],.78],[1,[14,38,56],.92]],first:{lay:'ranch',far:186}},
  {id:'kern',land:'sierra',name:'South Fork Kern River',place:'California',level:'Medium',note:'High Sierra meadow water, and home to wild golden trout. Small fish, unreal colors.',
    speed:42,rocks:[5,7],rockR:[10,17],far:205,fish:[7,9],mix:{golden:1},big:[10,12.5],max:10,min:6,fussy:.1,tol:1,water:[150,138,88],pic:[330,0,860],
    tone:[[0,[240,200,116],.20],[.30,[216,174,96],.34],[.55,[150,136,76],.50],[.78,[76,92,62],.70],[1,[30,54,50],.88]],first:{lay:'meadow'}},
  // The Firehole at Midway and Biscuit Basin: warm, weedy, and too hot by midsummer for many trout to be up. Best at both ends of the season
  {id:'firehole',way:'smooth',land:'geyser',name:'Firehole River',place:'Wyoming',level:'Medium',note:'Geysers on the bank and weed beds waving in warm water. Best in spring and fall.',
    speed:42,rocks:[2,3],rockR:[9,14],far:166,flat:.8,weeds:1,fish:[6,8],mix:{brown:.58,rainbow:.42},big:[14.5,18.5],max:13,fussy:.1,tol:0,water:[96,82,56],pic:[500,0,860],
    tone:[[0,[182,136,72],.14],[.30,[128,96,50],.36],[.55,[74,72,48],.57],[.78,[36,50,54],.77],[1,[14,28,40],.91]],first:{lay:'geysers'},by:{summer:{fish:[4,5]}}},
  // Thorofare Creek, thirty miles from a road. The cutthroat run up from Yellowstone Lake to spawn and drop back by late summer, so the big ones thin out in fall
  {id:'thorofare',land:'thorofare',name:'Thorofare Creek',place:'Wyoming',level:'Medium',note:'Thirty miles from the nearest road. Big cutthroat up from the lake, over bright gravel.',
    speed:57,rocks:[3,5],rockR:[10,18],far:160,fish:[5,7],mix:{cutthroat:1},big:[19,23.5],max:18,min:10,fussy:-.15,tol:3,water:[70,112,112],pic:[430,0,860],
    tone:[[0,[186,164,136],.08],[.30,[126,136,116],.27],[.55,[68,114,114],.50],[.78,[28,80,94],.73],[1,[10,44,62],.89]],riffle:1.2,first:{lay:'braid'},by:{fall:{big:[16.5,20.5],max:15},winter:{big:[15,18.5],max:14}}},
  /* The first run is Lane Spring itself, drawn from aerial photos: it rises on the near side, runs left, hooks around, and comes back to the
     right beside Little Piney Creek (north is to the right). The rest are the creek, below the bluff. */
  {id:'lane',creek:1,land:'ozark',name:'Lane Spring',place:'Missouri',level:'Medium',note:'The spring first, hooking around on itself, then Little Piney Creek under the bluff. Cold and clear.',
    scene:'littlepiney',speed:46,rocks:[2,4],rockR:[6,10],far:212,near:440,fish:[7,9],mix:{mccloud:1},big:[13,16.5],max:11,min:5,fussy:.05,tol:1,water:[84,110,78],
first:{scene:'lane',loop:1,speed:34,flat:.3,far:200,near:356,max:11,water:[104,108,58],pic:[70,40,800]}},
  {id:'crane',creek:1,way:'shycreek',land:'ozark',name:'Crane Creek',place:'Missouri',level:'Medium',note:'Skinny, clear and spooky. Keep your distance from the famous wild McCloud rainbows.',
    speed:40,rocks:[5,7],rockR:[7,12],far:262,near:452,fish:[6,8],mix:{mccloud:1},big:[12,15.5],max:11,min:6,fussy:.1,tol:1,water:[104,134,96],pic:[340,20,680],
    tone:[[0,[214,186,122],.10],[.30,[172,162,106],.28],[.55,[108,138,102],.48],[.78,[50,98,82],.68],[1,[16,56,56],.88]],first:{lay:'trestle'}},
  // Spring Creek, which runs into the Taylor above Almont. In spite of its name it's a freestone creek. Its river note, and the order of its first
  // three stretches, follow how it's best known: steep small water in the canyon, then open country with willows and deep slow pools. Then the beaver meadow.
  // dawn: mornings start clear, so the sun can come over the canyon walls (morning.js)
  {id:'springcreek',creek:1,way:'shycreek',land:'springcreek',name:'Spring Creek',place:'Colorado',level:'Easy',dawn:1,note:'Steep small water in the canyon, then willows, slow water and deep pools. It’s beautiful and peaceful there.',
    speed:41,rocks:[4,6],rockR:[7,12],far:256,near:452,fish:[8,10],mix:{brown:.94,cutthroat:.06},big:[13,16],max:12,min:6.5,fussy:-.12,tol:2,water:[112,106,70],pic:[160,60,640],
    tone:[[0,[206,172,116],.10],[.30,[156,138,88],.30],[.55,[98,108,74],.52],[.78,[46,76,62],.72],[1,[16,40,44],.90]],first:{lay:'box',way:'steps',speed:47,far:202,near:378,water:[118,110,82],tone:[[0,[198,176,132],.10],[.30,[146,132,96],.30],[.55,[104,102,72],.52],[.78,[58,72,56],.72],[1,[24,40,38],.90]],rocks:[7,9],fish:[7,9],max:10.5,pic:[430,20,640]}},
  {id:'timber',creek:1,land:'driftless',name:'Timber Coulee Creek',place:'Wisconsin',level:'Easy',note:'A cold spring creek winding through pasture. Rarely, a wild tiger trout.',
    speed:38,rocks:[2,4],rockR:[7,10],far:250,near:456,flat:.4,fish:[7,9],mix:{brown:.76,brook:.2,tiger:.04},big:[13,17],max:12,min:6.5,fussy:-.05,tol:2,tame:1,water:[96,108,80],pic:[330,60,640],
    tone:[[0,[158,136,92],.12],[.30,[118,112,76],.34],[.55,[78,88,66],.56],[.78,[40,60,50],.76],[1,[16,34,34],.92]],first:{lay:'coulee'}},
  {id:'black',creek:1,land:'whites',name:'West Fork Black River',place:'Arizona',level:'Medium',note:'Bends through high meadow and pines. These trout live here and nowhere else.',
    speed:38,rocks:[3,5],rockR:[7,11],far:254,near:454,flat:.3,fish:[6,8],mix:{apache:1},big:[11.5,14.5],max:11,min:6,fussy:.08,tol:1,water:[104,104,70],pic:[470,60,620],
    tone:[[0,[168,132,78],.12],[.30,[128,108,66],.36],[.55,[84,86,58],.58],[.78,[44,58,48],.78],[1,[18,32,34],.92]],first:{lay:'cienega'}},
  {id:'willow',creek:1,way:'steps',land:'gila',name:'Willow Creek',place:'New Mexico',level:'Easy',note:'A little stream high in the Gila. Copper-gold Gila trout that can’t afford to pass up a meal.',
    speed:43,rocks:[6,8],rockR:[7,12],far:266,near:448,fish:[6,8],mix:{gila:1},big:[11,14],max:10.5,min:6,fussy:-.1,tol:2,water:[126,108,72],pic:[430,90,640],
    tone:[[0,[204,160,98],.12],[.30,[166,128,76],.34],[.55,[112,98,60],.55],[.78,[58,68,52],.75],[1,[24,42,42],.90]],first:{lay:'burn'}},
  {id:'herman',creek:1,way:'steps',land:'alpine',name:'Herman Gulch',place:'Colorado',level:'Easy',note:'A tiny, steep creek near timberline. The state fish, back from the brink.',
    speed:46,rocks:[6,8],rockR:[7,12],far:276,near:442,fish:[6,7],mix:{greenback:1},big:[10,12.5],max:9.5,min:5.5,fussy:-.15,tol:2,water:[112,128,104],pic:[400,110,620],
    tone:[[0,[204,172,132],.08],[.30,[164,146,112],.26],[.55,[104,118,96],.48],[.78,[48,80,76],.70],[1,[16,44,52],.90]],first:{lay:'gulch'}},
  /* The outlet of Luck Lake: 2.8 km of tea-stained water, then the sea. Steelhead here averaged 31 inches at the state's 2006 weir (ADF&G
     Fishery Data Series 09-14), arriving mid-March to late May with a few in winter; sockeye come in July. */
  {id:'eagle',land:'tongass',name:'Eagle Creek',place:'Alaska',level:'Medium',note:'Dark, tea-colored water on Prince of Wales Island.',
    speed:46,rocks:[3,5],rockR:[9,17],far:222,near:506,fish:[6,8],mix:{coastal:.74,dolly:.26},also:'steelhead',big:[14.5,18.5],max:13,min:6.5,fussy:-.05,tol:2,rainy:1,water:[74,50,20],first:{keep:1,set:[[1010,408,27]]}, // the lake's outlet and the grass bank below it, painted from photos
    tone:[[0,[150,108,48],.16],[.30,[104,82,40],.44],[.55,[60,52,28],.68],[.78,[30,30,20],.84],[1,[13,17,15],.93]],
   
    by:{spring:{bigSp:'steelhead',big:[25,35]},winter:{bigSp:'steelhead',bigOdds:.45,big:[25,34]},fall:{mix:{coastal:.58,dolly:.42}}}}];
// A river as it is on one of its runs: some have a first run unlike the rest
function stretch(o,run){if(!o)return o;var q={},k,L=LATER[o.id],x=run?L&&L[(run-1)%L.length]:o.first;for(k in o)q[k]=o[k];for(k in x)q[k]=x[k];q.run=run;return q}
/* The stretches after the first, in order; past the last one they start over with new water. lay: one drawn by hand (LAYS). plan: how compose() should
   build it. scene.js has a list in the same order (LATER) for what grows and stands there, so one-off things like a cabin turn up once.
   as: the number its shape is drawn from, when that isn't its place in the list (the beaver meadow used to come first).
   tame:0 where nothing's built along the far bank, turf: grass on the island, not gravel, cut: the outside of the bend is undercut */
var LATER={
  northfork:[{lay:'spring'},{lay:'shelf'},{lay:'garden'},{lay:'slab'}],
  ausable:[{lay:'sweeper',tame:0},{lay:'tangle',tame:0},{lay:'mason',tame:0,riffle:.7},{lay:'highbank',tame:0}],
  battenkill:[{lay:'oakflat',tame:0,flat:.6,speed:38},{lay:'driftbar',tame:0,riffle:.8},{lay:'graniteledge',tame:0},{lay:'hemlockrun',tame:0,riffle:1,speed:54,rocks:[6,8]}],
  henrysfork:[{lay:'lavabox',way:'pocket',tame:0,flat:.1,weeds:0,speed:58,far:132,riffle:.9,rocks:[8,10]},{lay:'stock',tame:0,far:150},{lay:'sodflats',tame:0,far:120},
    {lay:'cardiac',way:'pocket',tame:0,flat:0,weeds:0,speed:62,far:150,near:480,riffle:1,rocks:[8,10]}],
  timber:[{lay:'lunkers',tame:0},{lay:'parsnip',tame:0},{lay:'countyroad',tame:0},{lay:'boxelder',tame:0}],
  rapidan:[{lay:'mossfalls'},{lay:'logbridge'},{lay:'strainer'},{lay:'oldplace',speed:40}],
  slough:[{lay:'peatbank'},{lay:'between',way:'steps',flat:0,speed:54,far:158,near:466,rocks:[8,10]},{lay:'secondmeadow'},{lay:'erratics'}],
  madison:[{lay:'steel'},{lay:'bench',riffle:.9},{lay:'channels',riffle:1},{lay:'beartrap'}],
  platte:[{lay:'whaleback'},{lay:'dream',far:176,near:452,flat:.35,speed:40,rocks:[2,3]},{lay:'piers'},{lay:'deckers',flat:.2,riffle:.4}],
  kern:[{lay:'sedgeslough',speed:32},{lay:'sandford'},{lay:'barrier'},{lay:'slabgorge',way:'pocket',speed:50}],
  lane:[{lay:'pineybluff'},{lay:'chunkrock',speed:36},{lay:'vida'},{lay:'cedarbar'}],
  crane:[{lay:'sycamores'},{lay:'cranebluff'},{lay:'ballpark'},{lay:'spit'}],
  black:[{lay:'daisies'},{lay:'sprucerun',speed:46},{lay:'blackcanyon',speed:43},{lay:'needleflat',speed:28}],
  willow:[{lay:'pineroots',way:'shycreek',speed:38},{lay:'springmeadow',way:'shycreek',speed:34},{lay:'floodwood'},{lay:'pinkbox'}],
  herman:[{lay:'rills',way:'shycreek',speed:36},{lay:'slidepath'},{lay:'stairs'},{lay:'timberline',way:'shycreek',speed:36}],
  eagle:[{lay:'bigwood'},{lay:'gravelbar'},{lay:'mossdrops',way:'pocket'},{lay:'tideflat',speed:36}],
  firehole:[{lay:'muleshoe'},{lay:'lavaledge',way:'pocket',flat:.1,speed:54,rocks:[4,6],riffle:.8},{lay:'broads',far:150},{lay:'firecanyon',way:'pocket',flat:0,weeds:0,speed:60,far:158,near:478,riffle:.9,rocks:[8,10]}],
  thorofare:[{lay:'lodges',way:'smooth',speed:40,flat:.5,riffle:.4,rocks:[1,2]},{lay:'oldburn'},{lay:'hawksrest'},{lay:'longmeadow',flat:.2,riffle:.8}],
  taylor:[{lay:'hole',way:'smooth',riffle:.25,flat:.45,speed:46,deep:[6,8],big:[18,24]},{lay:'crag'},{lay:'windfall'},{lay:'almont'}],
  springcreek:[{lay:'willows',speed:30,flat:.5,rocks:[2,3]},{lay:'beaver',from:575,as:0},{lay:'bends',speed:36,flat:.25,rocks:[2,3]},
    {lay:'shade',way:'steps',speed:46,far:212,near:392,water:[118,110,82],tone:[[0,[186,166,126],.12],[.30,[134,124,92],.32],[.55,[92,96,70],.54],[.78,[50,68,54],.74],[1,[20,38,36],.92]],max:11}]};
// A river as it is in one season
function inSeason(o,sea){if(!o||!o.by||!o.by[sea])return o;var q={},k;for(k in o)q[k]=o[k];for(k in o.by[sea])q[k]=o.by[sea][k];return q}
/* One old trout per river, on the first run unless run says another. It moves between the lies in at from day to day. They were picked by simulating thousands of casts: hard, but
   about half of good casts get a clean drift. If a river's shape ever changes, pick again. when: dawn, noon, dusk, gray (clouds or rain), peak (thick of a hatch)
   or night. It won't eat a fly it has already refused or broken off on. */
var LEGENDS={
  rapidan:{name:'The Deacon',sp:'brook',len:15.25,when:'dawn',at:[[800,294],[760,254],[820,264],[760,324],[720,224]]},
  slough:{name:'Old Marmalade',sp:'cutthroat',len:24.5,when:'noon',at:[[620,254],[580,274],[700,224],[760,204],[660,304]]},
  northfork:{name:'The Landlord',sp:'brown',len:27,when:'dusk',at:[[780,242],[760,254],[740,266],[820,230],[860,254]]},
  ausable:{name:'The Night Clerk',sp:'brown',len:26.5,when:'night',at:[[840,234],[900,214],[780,234],[880,254],[840,194]]},
  madison:{name:'Freight Train',sp:'rainbow',len:26,when:'peak',at:[[640,254],[720,294],[680,204],[620,284],[740,204]]},
  platte:{name:'The Professor',sp:'rainbow',len:25.25,when:'gray',at:[[660,304],[820,224],[760,284],[800,264],[800,304]]},
  battenkill:{name:'The Widow',sp:'brown',len:27.5,when:'dusk',at:[[800,234],[720,244],[860,234],[880,204],[820,204]]},
  henrysfork:{name:'The Duchess',sp:'rainbow',len:28.25,when:'peak',at:[[840,254],[900,254],[800,274],[820,224],[860,284]]},
  kern:{name:'Nugget',sp:'golden',len:15.5,when:'noon',at:[[760,214],[840,204],[900,204],[720,244],[780,184]]},
  firehole:{name:'Brimstone',sp:'brown',len:23.75,when:'dawn',at:[[660,244],[620,264],[840,254],[620,224],[560,334]]},
  taylor:{name:'Avalanche',sp:'rainbow',len:27.5,when:'peak',at:[[720,244],[780,334],[760,364],[820,314],[660,224]]},
  springcreek:{run:2,name:'The Engineer',sp:'brown',len:20.5,when:'night',at:[[720,304],[700,264],[800,264],[760,244],[840,284]]},
  thorofare:{name:'The Outfitter',sp:'cutthroat',len:26.25,when:'noon',at:[[760,274],[700,264],[720,294],[640,294],[640,194]]},
  lane:{name:'Old Piney',sp:'mccloud',len:21,when:'dawn',at:[[600,276],[760,234],[880,276],[500,248],[600,220]]},
  crane:{name:'The Ghost',sp:'mccloud',len:19.5,when:'gray',at:[[900,294],[840,314],[840,264],[640,354],[900,334]]},
  timber:{name:'Buttermilk',sp:'brown',len:23,when:'night',at:[[800,274],[900,274],[740,294],[880,234],[860,294]]},
  black:{name:'Old Brass',sp:'apache',len:18.75,when:'dusk',at:[[880,254],[820,274],[740,274],[780,254],[680,294]]},
  willow:{name:'Ember',sp:'gila',len:17.5,when:'dawn',at:[[720,314],[660,344],[820,284],[780,314],[690,374]]},
  herman:{name:'The Mayor',sp:'greenback',len:15.75,when:'peak',at:[[740,294],[640,304],[720,324],[780,314],[840,284]]},
  eagle:{name:'Old Luck',sp:'steelhead',len:36.25,when:'gray',at:[[520,264],[620,270]],not:['summer','night']}};
var WHEN={dawn:'Feeds only early, before the sun’s on the water',noon:'Feeds only around the middle of the day',dusk:'Feeds only in the last light',
  gray:'Feeds only under clouds or rain',peak:'Feeds only in the thick of a hatch',night:'Feeds only after dark, in summer'};
function legendUp(L,season,t,sky,level){var w=L.when;if(season==='night')return w==='night'||w==='dusk'&&t<.2;
  return w==='dawn'?t<.27:w==='noon'?t>.34&&t<.62:w==='dusk'?t>.74:w==='gray'?sky.cloud>.6:w==='peak'?level>.62:false}
/* Which river is today's water. The days go by in rounds of one visit to every river, each round in its own order, and a round never opens
   on the river that closed the last one. day is written 2026-12-28, so everyone who fishes that date gets the same river. */
function roundOf(n){var r=rng(hash('round'+n)),L=RIVERS.map(function(o){return o.id}),i,j,x;for(i=L.length-1;i>0;i--){j=r()*(i+1)|0;x=L[i];L[i]=L[j];L[j]=x}return L}
function riverOn(day){var p=day.split('-'),d=Math.round(Date.UTC(+p[0],p[1]-1,+p[2])/864e5),c=RIVERS.length,n=Math.floor(d/c),L=roundOf(n),was=roundOf(n-1);
  // swapping the first two leaves the end of a round as it was dealt, which the next round looks at
  if(L[0]===was[c-1]){L[0]=L[1];L[1]=was[c-1]}return L[d-n*c]}
function riverById(id){for(var i=0;i<RIVERS.length;i++)if(RIVERS[i].id===id)return RIVERS[i];return null}

/* ---------- A channel that doubles back ----------
   A center line with a width, turned into a distance field. The current is solved the same way as in a straight river, from the spring at one
   end to the edge of the map at the other. The bigger creek runs beside it along the top. far and near are the banks of the arm you fish. */
var HOOK=[[1150,522,24],[1080,528,38],[960,522,42],[820,530,37],[680,522,44],[540,531,39],[410,522,46],[305,502,55],[222,448,63],[194,374,64],[238,306,62],[340,272,68],[470,268,75],[620,281,78],[780,267,73],[940,277,79],[1100,262,72],[1250,271,70],[1450,262,72]];
function makeLoop(seed,o){
  var r=rng(seed),P=[],i,k,t,len=0,ph=[r()*6,r()*6,r()*6,r()*6],R={seed:seed,rocks:[],loop:1};
  function cat(a,b,c,d,t){return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)}
  for(i=0;i<HOOK.length-1;i++)for(k=0;k<6;k++){var q=[-1,0,1,2].map(function(z){return HOOK[clamp(i+z,0,HOOK.length-1)]}),a=[0,1,2].map(function(z){return cat(q[0][z],q[1][z],q[2][z],q[3][z],k/6)});
    if(P.length)len+=Math.hypot(a[0]-P[P.length-1].u,a[1]-P[P.length-1].v);P.push({u:a[0],v:a[1],h:a[2],len:len})}
  var total=len,n=P.length;
  P.forEach(function(p,i){var a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],d=Math.hypot(b.u-a.u,b.v-a.v);p.tu=(b.u-a.u)/d;p.tv=(b.v-a.v)/d;
    // hl is the bank on the left hand going downstream, hr on the right
    p.hl=p.h+4*Math.sin(p.len/47+ph[0])+3*Math.sin(p.len/19+ph[1]);p.hr=p.h+4*Math.sin(p.len/53+ph[2])+3*Math.sin(p.len/21+ph[3])});
  // nearest point on the center line: s inside the bank, len along it, lat from -1 (left bank) to 1 (right)
  function look(u,v,o,i0,i1){var b=1e9,j,e,f;for(j=i0;j<i1;j++){var p=P[j],w=P[j+1],du=w.u-p.u,dv=w.v-p.v,L2=du*du+dv*dv,f0=clamp(((u-p.u)*du+(v-p.v)*dv)/L2,0,1),x=p.u+du*f0-u,y=p.v+dv*f0-v,d=x*x+y*y;if(d<b){b=d;e=j;f=f0}}
    var p=P[e],w=P[e+1],sd=(w.u-p.u)*(v-p.v)-(w.v-p.v)*(u-p.u)>0?1:-1,h=sd<0?lerp(p.hl,w.hl,f):lerp(p.hr,w.hr,f);b=Math.sqrt(b);o.s=h-b;o.lat=sd*b/h;o.len=lerp(p.len,w.len,f);o.i=e;return o}
  var GX=NX*2+1,GY=NY*2+1,G=[],x,y,Q={};
  for(y=0;y<GY;y++)for(x=0;x<GX;x++){look(x*5,y*5,Q,0,n-1);G.push(Q.s,Q.i)}
  R.at=function(u,v,o){var g=(clamp(Math.round(v/5),0,GY-1)*GX+clamp(Math.round(u/5),0,GX-1))*2;return look(u,v,o,Math.max(0,G[g+1]-3),Math.min(n-1,G[g+1]+4))};
  function sd(u,v){var gx=clamp(u/5,0,GX-1.001),gy=clamp(v/5,0,GY-1.001),x=gx|0,y=gy|0,a=gx-x,b=gy-y,k=(y*GX+x)*2;return(G[k]*(1-a)+G[k+2]*a)*(1-b)+(G[k+GX*2]*(1-a)+G[k+GX*2+2]*a)*b}
  R.bank=sd;R.path=P;R.total=total;
  R.creek=function(u){return 90+9*Math.sin(u/170+ph[1])+5*Math.sin(u/61+ph[2])}; // the near edge of the Little Piney
  R.edges=[[],[]];var F=[],E=[];
  for(x=0;x<=280;x++){var u=x*5,f=-1,e=-1;for(y=130;y<598;y++){var z=sd(u,y);if(f<0){if(z>0)f=y}else if(z<=0){e=y;break}}F.push(f);E.push(e<0&&f>0?590:e)}
  for(x=280;x--;)if(F[x]<0){F[x]=F[x+1];E[x]=F[x]+2}
  function edge(A,u){var g=clamp(u/5,0,279.99),x=g|0;return lerp(A[x],A[x+1],g-x)}
  R.far=function(u){return edge(F,u)};R.near=function(u){return edge(E,u)};R.mid=function(){return .5};
  // tufts of cress for the current to split around
  [[560,.62],[770,.3],[905,.68],[660,.24]].forEach(function(q){var u=q[0]+(r()-.5)*50,v=lerp(R.far(u),R.near(u),q[1]);R.rocks.push({u:u,v:v,r:9+r()*5,s:r()*1000|0})});
  var v,e,m=NX*NY,K=new Float32Array(m),D=new Float32Array(m),h=new Float64Array(m),X=new Float64Array(m),Y=new Float64Array(m),pin=new Uint8Array(m),slow=new Float32Array(m);
  for(y=0;y<NY;y++)for(x=0;x<NX;x++){k=y*NX+x;u=(x+.5)*C;v=(y+.5)*C;var kk=1e-4,d=0,c=R.creek(u)-v;h[k]=1-(x+.5)/NX;slow[k]=1;
    R.at(u,v,Q);
    if(c>0){e=Math.min(1,c/26);d=e*.95;kk=e+.03;if(!x||x===NX-1)pin[k]=1}
    else if(Q.s>0){t=Q.len/total;var hw=Q.s/(1.0001-Math.abs(Q.lat)),turn=smooth(.44,.5,t)*(1-smooth(.58,.64,t)),g=(Q.lat-(turn*-.4+(1-turn)*.34*Math.sin(Q.len/105+ph[0])))/.34;
      e=Math.min(1,Q.s/(hw*.3));d=e*(.4+.6*Math.exp(-g*g*.6));kk=e*(.42+1*Math.exp(-g*g))+.03;h[k]=1-t;slow[k]=lerp(.46,1,smooth(.5,.7,t));
      if(Q.len<16||x===NX-1){pin[k]=1;h[k]=Q.len<16?1:0}
      for(i=0;i<R.rocks.length;i++){var b0=R.rocks[i],du=u-b0.u,dv=v-b0.v;if(Math.hypot(du,dv)<b0.r)kk=1e-4;else if(du>0){var L=b0.r*7,w=b0.r*(.9+du/L*.4),ws=Math.exp(-(dv*dv)/(w*w))*Math.max(0,1-du/L);kk*=1-.8*ws;d=Math.min(1,d+.35*ws)}}}
    K[k]=kk;D[k]=d}
  function hm(a,b){return 2*a*b/(a+b)}
  for(y=0;y<NY;y++)for(x=0;x<NX;x++){k=y*NX+x;X[k]=x<NX-1?hm(K[k],K[k+1]):0;Y[k]=y<NY-1?hm(K[k],K[k+NX]):0}
  for(var it=0;it<620;it++)for(k=0;k<m;k++){if(pin[k]||K[k]<.001)continue;x=k%NX;var e1=X[k],w1=x?X[k-1]:0,s1=Y[k],n1=k>=NX?Y[k-NX]:0,sum=e1+w1+s1+n1;
    h[k]+=1.88*(((e1?e1*h[k+1]:0)+(w1?w1*h[k-1]:0)+(s1?s1*h[k+NX]:0)+(n1?n1*h[k-NX]:0))/sum-h[k])}
  var fu=new Float32Array(m),fv=new Float32Array(m),tot=0,cnt=0,ct=0,cc=0;
  for(k=0;k<m;k++){x=k%NX;y=k/NX|0;if(K[k]<.001)continue;var xe=x<NX-1?X[k]*(h[k]-h[k+1]):null,xw=x?X[k-1]*(h[k-1]-h[k]):null;if(xe===null)xe=xw;if(xw===null)xw=xe;
    fu[k]=(xe+xw)/2*slow[k];fv[k]=((y<NY-1?Y[k]*(h[k]-h[k+NX]):0)+(y?Y[k-NX]*(h[k-NX]-h[k]):0))/2*slow[k];u=(x+.5)*C;v=(y+.5)*C;
    if(v<R.creek(u)){ct+=fu[k];cc++}else if(u>420&&u<980&&v<400){tot+=fu[k];cnt++}}
  var m1=(o.speed||40)/(tot/cnt),m2=40/(ct/cc);
  for(k=0;k<m;k++){u=((k%NX)+.5)*C;var mm=((k/NX|0)+.5)*C<R.creek(u)?m2:m1;fu[k]=clamp(fu[k]*mm,-80,110);fv[k]=clamp(fv[k]*mm,-70,70)}
  function samp(A,u,v){var gx=clamp(u/C-.5,0,NX-1.001),gy=clamp(v/C-.5,0,NY-1.001),x=gx|0,y=gy|0,a=gx-x,b=gy-y,k=y*NX+x;return(A[k]*(1-a)+A[k+1]*a)*(1-b)+(A[k+NX]*(1-a)+A[k+NX+1]*a)*b}
  R.flow=function(u,v,out){out.u=samp(fu,u,v);out.v=samp(fv,u,v);return out};
  R.speed=function(u,v){return Math.hypot(samp(fu,u,v),samp(fv,u,v))};
  R.depth=function(u,v){return samp(D,u,v)};
  R.wet=function(u,v,pad){pad=pad||0;if(sd(u,v)<=pad&&R.creek(u)-v<=pad)return false;for(var i=0;i<R.rocks.length;i++)if(Math.hypot(u-R.rocks[i].u,v-R.rocks[i].v)<R.rocks[i].r+pad)return false;return true};
  return R}
/* Every run is laid out on purpose, with one obvious place for the big fish. LAYS holds the ones done by hand; compose() works the rest out.
   Runs composed by hand. far and near are added to the banks, mid is where the fast water runs, rocks are [u, v, radius], and pool is
   [u, v, half length, half width, how much deeper]. scene.js sets the bluff, the gravel bars and the trees to match.
   pool: gravel pushes the river across, it speeds up over a riffle, then swings under a bluff and drops into one deep hole behind the
   ledge blocks that have fallen out of it. */
function hump(u,at,w){u=(u-at)/w;return Math.exp(-u*u)}
function isleBend(t){return 15*Math.sin(t*2.3+.5)-6} // islands aren't straight
var LAYS={
  // the Madison below Raynolds Pass, from photos: the "fifty-mile riffle", wide and quick, dark boulders from bank to bank, and a willow island that splits it.
  // isle: [u, v, half length, half width]. The two currents come back together at its tail and dig out the pool
  riffle:{
  far:function(u){return -22*hump(u,300,210)+20*hump(u,1240,150)},
  near:function(u){return 24*hump(u,280,230)-20*hump(u,800,210)+10*hump(u,1240,160)},
  mid:function(u){return .50-.12*hump(u,800,230)+.17*hump(u,300,230)},
  isle:[286,262,196,42],
  rocks:[[556,366,31],[606,184,21],[646,322,15],[742,352,24],[886,206,29],[934,338,37],[978,404,15],[1012,258,18],[1078,186,27],[1112,336,29],[1182,254,22],[1246,392,33],[1304,214,25],[1346,316,16],[62,392,27],[426,428,22],[232,426,29],[560,232,10],[838,416,10]],
  pool:[748,254,180,64,.56],bars:[[1,800,190,.13],[-1,1235,150,.13]],
  giants:[[-1,118,56,40,'round'],[1,1118,36,46,'round'],[-1,640,62,34,'round'],[-1,1006,40,50,'round'],[1,470,40,32,'round']],
  big:[[452,-1,64,1.25,'cottonwood']],path:812,grove:0,bluff:[0,0],willows:[[-1,150,560],[-1,680,960],[1,40,430],[1,1010,1390]],woods:function(){return .25}},
  // The Madison on down its valley, from photos and accounts. First, $3 Bridge: gray riveted steel over the quickest, rockiest water on the river, willow like a hedge across from you.
  // road with truss: a steel bridge instead of a concrete one
  steel:{
  far:function(u){return 12*hump(u,360,170)-30*hump(u,740,190)+30*hump(u,1130,140)},
  near:function(u){return -20*hump(u,420,150)+14*hump(u,800,200)-38*hump(u,1190,150)},
  mid:function(u){return .50+.09*hump(u,420,170)-.12*hump(u,760,200)+.09*hump(u,1150,150)},
  road:[128,64],truss:1,
  rocks:[[322,246,22],[356,372,30],[402,300,17],[388,414,13],[470,232,27],[506,344,35],[534,378,14],[572,262,19],[622,338,16],[650,362,9],[902,226,24],[938,352,32],[966,380,13],[1010,278,27],[1064,394,19],[1096,228,16],[1140,330,34],[1174,356,14],[1238,250,22],[1290,364,27],[1342,274,18]],
  pool:[742,250,150,60,.58],bars:[[1,800,170,.10]],
  giants:[[1,300,40,50,'round'],[1,372,66,34,'round'],[1,1130,34,46,'round'],[1,1206,58,36,'block'],[-1,1010,30,34,'round'],[1,470,30,28,'round']],
  big:[],path:812,grove:0,bluff:[0,0],willows:[[-1,250,900],[-1,900,1390],[-1,300,1380]],woods:function(){return 0}},
  // then the open valley: a bench of gold grass, red willow in clumps, a long low island with a back channel behind it, and pale round cobble underfoot
  bench:{
  far:function(u){return -46*hump(u,430,250)+14*hump(u,820,170)-26*hump(u,1220,190)},
  near:function(u){return 18*hump(u,300,200)-40*hump(u,860,230)+18*hump(u,1310,150)},
  mid:function(u){return .58+.10*hump(u,380,260)-.12*hump(u,840,220)+.04*hump(u,1240,160)},
  isle:[410,206,236,30],turf:1,
  rocks:[[676,372,15],[704,396,9],[980,336,18],[1008,356,10],[1120,250,16],[1250,372,20],[1282,392,11],[560,402,13]],
  pool:[806,254,170,62,.60],bars:[[1,850,250,.17],[-1,1180,150,.10]],under:[640,960],
  big:[[1090,-1,70,1.2,'cottonwood']],path:812,grove:0,bluff:[0,0],willows:[[1,60,190]],woods:function(){return 0}},
  // below Varney, where it quits being one river: islands of cottonwood and willow, cobble bars, whole trees left by high water, and a cut bank. isle2: a second island
  channels:{
  far:function(u){return -44*hump(u,270,210)+26*hump(u,600,110)-44*hump(u,830,170)-20*hump(u,1190,190)},
  near:function(u){return 34*hump(u,290,210)-22*hump(u,610,120)-10*hump(u,860,180)+34*hump(u,1200,190)},
  mid:function(u){return .50+.15*hump(u,280,210)-.14*hump(u,820,190)-.15*hump(u,1190,190)},
  isle:[262,280,206,52],isle2:[1196,322,178,46],
  rocks:[[536,250,13],[560,372,16],[588,392,9],[930,352,17],[956,372,9],[664,388,12]],
  pool:[770,240,170,62,.64],bars:[[1,800,190,.17],[-1,560,90,.14]],under:[690,960],
  big:[[1040,-1,46,1.4,'cottonwood'],[560,-1,84,1.25,'cottonwood'],[1190,1,64,1.3,'cottonwood'],[430,1,58,1.3,'cottonwood']],path:812,grove:0,bluff:[0,0],willows:[[-1,40,520],[-1,960,1390],[1,30,520],[1,1060,1390]],
  woods:function(u,far){return far?.75:u<540||u>1040?.8:0}},
  // and last, Bear Trap Canyon: gray rock coming down in pieces to the edge of the river, boulders that caught a drift log, and one island of willow. talus: [from u, to u] of the broken rock
  beartrap:{
  far:function(u){return -14*hump(u,240,190)+34*hump(u,560,120)-38*hump(u,830,190)+30*hump(u,1200,160)},
  near:function(u){return -26*hump(u,280,170)-14*hump(u,560,130)+10*hump(u,840,190)-30*hump(u,1230,150)},
  mid:function(u){return .50+.05*hump(u,300,180)-.13*hump(u,830,200)+.08*hump(u,1180,160)},
  isle:[1188,344,132,30],
  rocks:[[250,250,24],[286,368,31],[318,390,13],[420,286,20],[486,346,40],[532,372,28],[566,398,33],[604,420,16],[560,240,18],[914,212,17],[956,356,21],[1000,246,25],[1024,270,11],[96,300,20]],
  pool:[778,248,172,68,.66],bars:[[1,850,170,.10]],talus:[470,1460],
  giants:[[-1,520,46,54,'block'],[-1,628,84,78,'block'],[-1,742,40,52,'block'],[-1,856,92,84,'block'],[-1,934,30,44,'block'],[-1,1060,70,72,'block'],[-1,1180,34,48,'block'],[-1,1290,86,82,'block'],[-1,1384,36,54,'block'],[1,330,44,40,'block'],[1,1120,50,46,'block'],[1,1180,30,28,'block']],
  big:[[330,-1,64,1.3,'spruce'],[180,-1,84,1.25,'ponderosa'],[230,1,60,1.3,'juniper'],[1290,1,60,1.2,'ponderosa']],path:830,grove:0,bluff:[0,0],willows:[[-1,40,440],[1,60,280],[1,1190,1390]],
  woods:function(u,far){return far?u<440?1:.16:0},wood:function(u,far,q){return q<.6?'spruce':q<.85?'ponderosa':'juniper'}},
  // the Taylor in its canyon, from photos: willows shoulder to shoulder, tall spruce, blocks of pink granite as big as trucks with one split in two out in the
  // current, and the track of an avalanche coming down to the water. chute: [u where it reaches the river, half width there, u at the top, half width there]
  chute:{
  far:function(u){return 24*hump(u,250,150)-34*hump(u,770,170)+40*hump(u,1040,120)-14*hump(u,1300,120)},
  near:function(u){return -44*hump(u,215,150)+12*hump(u,740,190)-46*hump(u,1200,130)},
  mid:function(u){return .50-.12*hump(u,780,200)+.10*hump(u,1040,140)+.05*hump(u,250,150)},
  rocks:[[604,284,50],[667,316,31],[566,352,16],[454,392,25],[422,366,12],[318,250,28],[284,280,13],[968,330,30],[1004,352,15],[944,404,18],[1196,318,25],[1222,346,12],[846,412,11],[168,360,22]],
  pool:[786,264,165,76,.62],bars:[[1,770,170,.10],[-1,1040,120,.12]],chute:[1036,128,930,46],
  giants:[[-1,10,70,118,'block'],[-1,176,104,96,'block'],[-1,330,62,88,'block'],[-1,470,120,80,'block'],[-1,548,34,42,'block'],[-1,1290,84,116,'block'],[-1,1400,40,80,'block'],[1,60,54,92,'block'],[1,372,60,50,'block'],[1,1216,64,98,'block'],[1,1092,46,36,'block']],
  big:[[700,-1,66,1.35,'spruce'],[1160,-1,70,1.3,'spruce'],[250,1,74,1.3,'spruce'],[800,-1,92,1.15,'lodgepole']],path:800,grove:0,bluff:[0,0],willows:[[-1,560,900],[-1,1130,1230],[1,130,560],[1,1000,1180],[1,1290,1400]],
  woods:function(u,far){return far?1:u<520||u>1050?.85:.04},wood:function(u,far,q){return q<.62?'spruce':q<.84?'lodgepole':'aspen'}},
  // the Taylor where the road crosses it below the dam, from photos: one long slow pool, amber along the edges and black down the middle, broken granite
  // dumped along your side to hold the road up, red willows and dark spruce across from it. road: [u of its center line, half its width]
  hole:{
  far:function(u){return 34*hump(u,110,190)-34*hump(u,710,270)+30*hump(u,1290,150)},
  near:function(u){return -44*hump(u,110,180)+20*hump(u,660,240)-52*hump(u,1290,150)},
  mid:function(u){return .50-.13*hump(u,720,330)+.05*hump(u,1290,140)},
  rocks:[[964,440,35],[1002,462,13],[930,470,9],[462,192,19],[492,206,9],[1176,276,25],[1204,300,12],[1240,372,19],[1318,300,15],[352,356,16]],
  pool:[730,254,250,84,.60],bars:[[1,850,170,.11]],road:[104,150],
  giants:[[-1,1180,58,62,'block'],[-1,1262,110,54,'block'],[1,1170,50,48,'block']],riprap:[266,650],
  big:[[1090,-1,62,1.35,'spruce'],[378,-1,84,1.3,'spruce'],[640,-1,96,1.25,'spruce'],[1290,1,64,1.25,'spruce']],path:830,grove:0,bluff:[0,0],willows:[[-1,290,560],[-1,560,1080],[1,1060,1390]],
  woods:function(u,far){return far?1:u>1080?.7:0},wood:function(u,far,q){return q<.8?'spruce':q<.92?'lodgepole':'aspen'}},
  // farther down the canyon, from photos: a white rapid squeezed between brush and boulders, then it runs into the foot of a gold granite wall and goes deep.
  // rapid: [from u, to u] where waves stand across the current (water.js). wall: [where the wall starts, where it ends]. It goes on past the edge of the picture
  crag:{
  far:function(u){return 40*hump(u,300,170)+62*smooth(560,820,u)-10*hump(u,840,120)},
  near:function(u){return -62*hump(u,330,170)+26*smooth(560,760,u)-34*hump(u,1290,150)},
  mid:function(u){return .50+.05*hump(u,320,160)-.16*hump(u,840,210)+.08*hump(u,1260,150)},
  rocks:[[196,300,24],[222,322,11],[312,222,35],[352,238,15],[366,376,40],[408,394,17],[462,262,27],[530,372,30],[562,388,13],[604,250,17],[1066,238,37],[1108,258,19],[1040,272,12],[1172,372,24],[1200,390,11],[1300,300,20]],
  pool:[812,268,180,72,.66],bars:[[1,830,165,.13]],falls:[[268,250,352,.16],[446,292,372,-.18]],rapid:[170,610],wall:[566,1460],
  giants:[[-1,60,64,92,'block'],[-1,236,44,54,'block'],[-1,420,70,72,'block'],[1,392,46,58,'block'],[1,250,72,74,'block'],[1,1130,50,66,'block'],[1,1320,60,84,'block']],
  big:[[508,-1,70,1.3,'spruce'],[150,-1,70,1.2,'spruce'],[330,1,92,1.35,'spruce'],[1225,1,72,1.3,'spruce'],[60,1,64,1.2,'lodgepole']],path:830,grove:0,bluff:[0,0],willows:[[-1,90,520],[1,60,600],[1,1030,1290]],
  woods:function(u,far){return far?1:u<560||u>1090?.8:.03},wood:function(u,far,q){return q<.66?'spruce':q<.84?'lodgepole':'aspen'}},
  // below the canyon rapids the river flattens out through aspens, and wood stays where it falls: a big old fir, stripped and silver, down most of the way across,
  // with smaller stuff lodged on it. The current pours under and around it into a long dark run along a cut bank
  windfall:{
  far:function(u){return 30*hump(u,250,160)-44*hump(u,760,240)+34*hump(u,1240,150)},
  near:function(u){return -26*hump(u,170,150)+18*hump(u,430,170)-34*hump(u,860,210)+24*hump(u,1290,140)},
  mid:function(u){return .50+.16*hump(u,400,140)-.18*hump(u,780,240)+.12*hump(u,1230,160)},
  rocks:[[556,396,25],[582,414,12],[944,376,19],[1040,262,34],[1072,282,16],[1022,288,11],[1180,384,28],[1206,402,13],[1310,276,22],[150,398,21]],
  snags:[[290,222,16],[314,254,15],[338,287,14],[362,320,13],[385,352,11]],
  pool:[740,220,225,66,.64],bars:[[1,850,190,.15],[-1,1240,120,.12]],under:[560,930],
  giants:[[-1,1100,64,60,'block'],[-1,60,58,64,'block'],[1,1200,54,52,'block'],[1,60,60,58,'block']],
  big:[[470,-1,64,1.3,'aspen'],[1010,-1,56,1.25,'aspen'],[1160,-1,96,1.3,'spruce'],[380,1,66,1.25,'aspen']],path:830,grove:0,bluff:[0,0],willows:[[-1,930,1040],[1,1060,1390],[1,90,330]],
  woods:function(u,far){return far?1:u<540||u>1080?.9:.04},wood:function(u,far,q){return q<.74?'aspen':q<.92?'spruce':'lodgepole'}},
  // and last, Almont, where the East River comes in from your side and the two of them turn into the Gunnison. From a caption and accounts: a gravel point with cottonwoods between
  // them, and one river running clear beside the other for a long way down. isle: the point, which goes on past the left edge of the picture. meets: 1, the water below it is two colors
  almont:{
  far:function(u){return -40*hump(u,140,300)+16*hump(u,640,180)-24*hump(u,980,220)+14*hump(u,1320,130)},
  near:function(u){return 46*hump(u,120,280)-20*hump(u,560,160)+6*hump(u,860,200)-30*hump(u,1290,150)},
  mid:function(u){return .50+.02*hump(u,700,300)},
  isle:[60,312,350,58],meets:1,
  rocks:[[548,232,21],[572,250,10],[664,398,15],[930,226,26],[956,248,12],[1010,390,22],[1034,408,11],[1150,296,24],[1290,238,18],[210,176,15],[260,440,18]],
  pool:[720,300,200,58,.62],bars:[[1,800,190,.13],[-1,1230,150,.13]],giants:[[-1,1130,72,46,'round']],
  big:[[470,-1,62,1.35,'cottonwood'],[1060,-1,60,1.25,'cottonwood'],[1150,1,64,1.3,'cottonwood'],[420,1,60,1.2,'cottonwood']],path:820,grove:0,bluff:[0,0],willows:[[-1,40,430],[-1,560,900],[1,60,520],[1,1020,1390]],
  woods:function(u,far){return far?.8:u<520||u>1070?.8:.03},wood:function(u,far,q){return q<.72?'cottonwood':q<.88?'spruce':'aspen'}},
  // Spring Creek's canyon: a creek you could step across in places, coming down over one little ledge after another at the foot of a tall wall
  box:{
  far:function(u){return 24*hump(u,150,110)-20*hump(u,330,100)+30*hump(u,545,85)-32*hump(u,760,150)+34*hump(u,1010,95)-16*hump(u,1190,110)+22*hump(u,1370,90)},
  near:function(u){return 18*hump(u,140,110)-24*hump(u,352,95)+14*hump(u,545,100)-26*hump(u,770,150)+20*hump(u,1010,110)-28*hump(u,1210,110)},
  mid:function(u){return .50+.10*hump(u,340,110)-.10*hump(u,760,170)+.12*hump(u,1010,110)-.08*hump(u,1200,110)},
  rocks:[[206,250,19],[190,330,15],[226,364,8],[396,228,15],[380,324,20],[410,350,10],[566,256,21],[584,284,10],[548,360,17],[610,342,9],[930,238,12],[966,336,20],[990,360,9],[984,262,13],[1140,222,17],[1126,308,14],[1310,254,18],[1296,344,15]],
  pool:[748,240,128,46,.66],bars:[[1,772,120,.09]],
  falls:[[212,218,384,-.10],[396,200,356,-.14],[574,238,388,-.12],[978,240,392,.10],[1134,196,352,-.12],[1306,222,372,-.10]],
  lane:function(u){return 463+7*Math.sin(u*.0042+1.1)+4*Math.sin(u*.011)},slope:517,
  giants:[[1,452,20,30,'block'],[1,1086,4,27,'block'],[1,1352,20,30,'block'],[-1,300,26,38,'block'],[-1,905,24,34,'block']],
  big:[],path:800,grove:0,canyon:1,
  willows:[[1,180,330],[1,480,640],[1,930,1050],[1,1110,1300],[-1,60,180],[-1,640,800],[-1,1180,1290]],woods:function(){return 0},wood:function(u,far,q){return q<.72?'spruce':q<.9?'lodgepole':'aspen'}},
  // where the canyon lets go of it: open ground, willows on both sides, water that hardly seems to move, and two holes you can't see the bottom of
  willows:{
  far:function(u){return 34*hump(u,190,130)-58*hump(u,430,150)+44*hump(u,640,90)-64*hump(u,880,165)+42*hump(u,1150,120)-40*hump(u,1370,110)},
  near:function(u){return 30*hump(u,170,130)-18*hump(u,430,150)+30*hump(u,640,95)-34*hump(u,880,170)+34*hump(u,1150,120)-20*hump(u,1370,110)},
  mid:function(u){return .50-.11*hump(u,430,150)+.09*hump(u,640,90)-.13*hump(u,880,175)+.11*hump(u,1150,120)},
  rocks:[[640,372,11],[656,392,7],[1090,386,10]],
  pool:[880,282,165,60,.80],pool2:[430,290,130,54,.72],bars:[[1,880,140,.10],[-1,640,70,.10],[-1,1150,90,.10]],under:[740,1030],
  big:[[1060,-1,120,1.15,'spruce'],[560,-1,150,1.1,'lodgepole'],[1230,1,62,1.1,'spruce']],path:800,grove:0,bluff:[0,0],
  willows:[[-1,20,560],[-1,690,1090],[-1,1210,1390],[1,20,590],[1,1010,1390]],
  woods:function(u,far){return far?u<200||u>1240?.8:.12:u<110||u>1290?.6:0},wood:function(u,far,q){return q<.5?'spruce':q<.76?'lodgepole':'aspen'}},
  // Spring Creek below its reservoir, from photos: a beaver pond full of drowned willow, the dam, and the creek slipping out below it through brush and sage.
  // dam: [u at the banks, how far its middle bows downstream], and nothing gets through it but water. A fourth number on a rock marks the lodge
  beaver:{
  far:function(u){return -104*smooth(486,360,u)*(1-.45*smooth(150,-20,u))+16*hump(u,560,80)-42*hump(u,840,170)+40*hump(u,1240,150)},
  near:function(u){return 34*smooth(480,370,u)+10*hump(u,560,90)-50*hump(u,850,175)+36*hump(u,1240,150)},
  mid:function(u){return .50-.13*hump(u,840,190)+.11*hump(u,1240,150)},
  rocks:[[232,296,60,1],[640,300,13],[660,322,8],[606,384,11],[1040,330,14],[1062,350,8],[1010,372,9]],
  pool:[826,276,150,46,.62],bars:[[1,846,150,.14],[-1,1240,110,.12]],dam:[470,26],falls:[[538,274,362,.06],[542,362,452,-.08]],
  big:[[1010,-1,58,1.25,'lodgepole'],[664,-1,132,1.1,'lodgepole'],[1180,1,60,1.1,'spruce']],path:800,grove:0,bluff:[0,0],willows:[[-1,520,980],[-1,1060,1390],[1,500,600],[1,1000,1390],[1,20,420],[-1,20,440]],
  woods:function(u,far){return far?u>1090?1:u<120?.8:.1:u<60||u>1300?.6:0},wood:function(u,far,q){return q<.5?'lodgepole':q<.82?'spruce':'aspen'}},
  // the big meadow, miles of it: the creek winding back and forth in grass with hardly a willow, one old bend it has cut off and left, and the dark timber along the foot of the hill
  bends:{
  far:function(u){return -62*hump(u,170,120)+84*hump(u,480,118)-92*hump(u,800,150)+72*hump(u,1130,112)-40*hump(u,1370,90)},
  near:function(u){return -44*hump(u,170,120)+62*hump(u,472,125)-70*hump(u,812,150)+58*hump(u,1124,120)-26*hump(u,1370,90)},
  mid:function(u){return .50-.16*hump(u,180,110)+.17*hump(u,480,105)-.19*hump(u,800,150)+.17*hump(u,1130,105)},
  rocks:[[626,306,9],[642,322,6],[978,300,10],[320,330,8],[996,316,6]],
  pool:[800,234,138,48,.78],pool2:[490,430,120,44,.66],bars:[[1,812,150,.15],[-1,478,105,.10],[-1,1130,95,.12]],under:[690,930],old:[[482,1,118]],
  big:[[1010,-1,120,1.05,'lodgepole'],[1290,1,60,1.0,'lodgepole']],path:812,grove:0,bluff:[0,0],willows:[[-1,890,1010],[1,1000,1090],[1,180,290]],
  woods:function(){return 0},wood:function(u,far,q){return q<.6?'lodgepole':'spruce'}},
  // back in the canyon where it's tightest, from a photo and accounts: big spruces leaning over the creek from both sides, a gray wall with rust down it standing in
  // the deepest hole, and white water between one hole and the next. rib: [from u, to u] of the wall where it meets the creek
  shade:{
  far:function(u){return 20*hump(u,130,110)-24*hump(u,330,100)+30*hump(u,540,80)-14*hump(u,790,190)+34*hump(u,1060,90)-22*hump(u,1240,100)},
  near:function(u){return 14*hump(u,130,120)-26*hump(u,335,100)+18*hump(u,545,95)-34*hump(u,790,150)+16*hump(u,1060,100)-26*hump(u,1240,100)},
  mid:function(u){return .50+.12*hump(u,330,100)-.19*hump(u,800,170)+.13*hump(u,1060,100)-.10*hump(u,1240,100)},
  rocks:[[232,262,18],[222,336,14],[420,240,16],[410,322,19],[440,344,9],[584,270,20],[574,366,17],[600,292,9],[606,350,8],[952,322,17],[976,338,8],[1096,268,15],[1088,346,18],[1112,360,8],[1296,236,16],[1288,318,14]],
  pool:[786,234,150,46,.74],bars:[[1,794,118,.09]],falls:[[236,226,370,-.10],[424,204,344,.12],[590,254,384,-.12],[1094,262,382,.10],[1292,212,340,-.10]],
  rib:[672,948],giants:[[-1,640,18,34,'block'],[-1,968,16,30,'block'],[-1,1010,46,40,'block'],[1,470,22,30,'block'],[1,1170,18,32,'block'],[-1,250,30,38,'block']],
  big:[],path:800,grove:0,canyon:1,bluff:[0,0],willows:[[1,600,680],[-1,1130,1230],[1,900,980]],woods:function(){return 0},wood:function(u,far,q){return q<.84?'spruce':q<.93?'lodgepole':'aspen'}},
  // the Firehole, from photos: grass right down to dark water, dead lodgepoles standing in the meadow, then a white shelf of sinter with a blue spring on top
  // and its hot water running orange into the river. spring: [u, v, radius], vent: [u, v] of the geyser beside it
  geysers:{
  far:function(u){return 26*hump(u,300,170)-34*hump(u,690,210)+50*hump(u,1070,190)},
  near:function(u){return 16*hump(u,280,210)-24*hump(u,720,240)+14*hump(u,1190,170)},
  mid:function(u){return .50-.10*hump(u,710,240)+.10*hump(u,1070,190)},
  rocks:[[512,338,12],[532,352,7],[1206,372,13],[1228,388,8]],
  pool:[716,254,215,68,.50],bars:[],under:[430,820],spring:[1086,88,58],vent:[944,74],
  big:[[404,-1,48,1.3,'lodgepole'],[1330,-1,52,1.25,'lodgepole'],[1150,1,58,1.15,'lodgepole']],path:800,grove:0,bluff:[0,0],
  woods:function(u,far){return far?u<440?.9:u<880?.16:u>1270?.9:0:u<440||u>1080?.6:0},wood:function(u,far,q){return q<.62?'lodgepole':'snag'}},
  // Thorofare Creek, from photos: clear quick water that can't settle on one channel, acres of red and gray cobble, drift logs left on it by the snowmelt, and dark spruce behind
  braid:{
  far:function(u){return 20*hump(u,330,240)-42*hump(u,790,200)+22*hump(u,1240,150)},
  near:function(u){return 20*hump(u,330,220)-62*hump(u,850,250)+26*hump(u,1290,140)},
  mid:function(u){return .50+.12*hump(u,340,220)-.15*hump(u,790,220)},
  isle:[1104,300,168,31],turf:0,
  rocks:[[566,318,15],[588,338,9],[628,260,11],[352,380,14]],
  pool:[776,240,180,60,.60],bars:[[-1,330,230,.27],[1,850,230,.20]],under:[610,960],
  big:[[1010,-1,40,1.3,'spruce'],[616,-1,60,1.2,'spruce'],[1250,1,64,1.1,'spruce']],path:800,grove:0,bluff:[0,0],willows:[[-1,560,1010],[-1,1090,1330],[1,30,330],[1,1180,1400]],
  woods:function(u,far){return far?u<520?.7:1:u<330||u>1190?.7:0},wood:function(u,far,q){return q<.56?'spruce':q<.76?'lodgepole':'burnt'}},
  // the West Fork of the Black, from photos: a creek you could nearly jump, winding through a wet green meadow with spruce down to the bends, and one deep hole under a wall of basalt
  cienega:{
  far:function(u){return 50*hump(u,330,170)-60*hump(u,826,180)+46*hump(u,1270,150)},
  near:function(u){return 46*hump(u,330,170)-64*hump(u,826,185)+44*hump(u,1270,150)},
  mid:function(u){return .50-.14*hump(u,826,190)+.14*hump(u,330,170)+.12*hump(u,1270,150)},
  rocks:[[548,296,15],[566,350,11],[544,402,16],[474,372,9],[1084,292,16],[1096,366,13],[1040,328,8],[960,330,10]],
  pool:[822,240,150,46,.62],bars:[[1,826,150,.16],[-1,320,120,.14]],falls:[[572,262,440,.02],[1106,262,440,0]],
  giants:[[-1,744,26,54,'block'],[-1,836,40,74,'block'],[-1,932,26,50,'block'],[-1,790,112,48,'block'],[-1,892,122,56,'block'],[1,1330,36,40,'block'],[-1,120,60,36,'block']],
  big:[[1010,-1,40,1.25,'spruce'],[640,-1,58,1.2,'ponderosa'],[1130,1,58,1.05,'spruce']],path:800,grove:0,bluff:[0,0],
  woods:function(u,far){return far?u<430||u>990?1:.45:u<250||u>1190?.9:0},wood:function(u,far,q){return q<.66?'spruce':q<.88?'ponderosa':'aspen'}},
  // Crane Creek, from photos: skinny water over gold gravel, woods closing in from both sides, low limestone ledges over a jade pool, and the old wooden trestle.
  // The railroad is how these rainbows got here. trestle: [u, half width]
  trestle:{
  far:function(u){return -30*hump(u,330,160)+34*hump(u,560,120)-38*hump(u,850,190)+36*hump(u,1260,150)},
  near:function(u){return -26*hump(u,330,160)+30*hump(u,560,130)-34*hump(u,850,190)+34*hump(u,1260,150)},
  mid:function(u){return .50+.08*hump(u,560,130)-.13*hump(u,850,200)+.10*hump(u,1260,150)},
  rocks:[[610,300,13],[592,320,8],[690,250,10],[1050,330,14],[1072,350,8],[1030,372,9]],
  pool:[846,276,150,46,.62],bars:[[1,850,160,.17],[-1,560,95,.13]],falls:[[596,306,462,-.30]],trestle:[318,81],ledges:[[716,196],[884,226],[1000,170]],
  big:[[640,-1,20,1.35,'sycamore'],[1160,1,44,1.3,'sycamore'],[500,1,60,1.2,'oak']],path:800,grove:0,bluff:[0,0],
  woods:function(u,far){return far?1:u<600||u>1030?1:.05}},
  // the Henrys Fork on the old Railroad Ranch, from photos: as wide and flat as a lake, a grass island, dark stands of lodgepole standing apart in the meadow
  ranch:{
  far:function(u){return 70*hump(u,330,150)-58*hump(u,860,280)+44*hump(u,1380,140)},
  near:function(u){return 12*hump(u,300,240)-22*hump(u,860,260)},
  mid:function(u){return .48-.10*hump(u,860,300)+.16*hump(u,330,170)-.08*hump(u,1240,170)},
  isle:[1226,326,170,30],turf:1,
  rocks:[],pool:[800,254,270,80,.42],bars:[],
  big:[[1040,-1,96,1.25,'lodgepole']],path:800,grove:0,bluff:[0,0],willows:[[-1,250,400]],
  woods:function(u,far){return far?u<250||u>1010&&u<1290?1:0:0}},
  // the Au Sable's Holy Water, from photos: smooth and dark, bending through cedar, birch and spruce that crowd both banks and lean out over it
  cedars:{
  far:function(u){return 6*hump(u,300,240)-44*hump(u,900,190)+66*hump(u,1300,150)},
  near:function(u){return 18*hump(u,230,200)-78*hump(u,930,200)+20*hump(u,1330,130)},
  mid:function(u){return .52+.08*hump(u,300,220)-.16*hump(u,900,220)+.10*hump(u,1300,150)},
  rocks:[[1120,300,13],[1140,318,8]],
  pool:[850,236,210,70,.56],bars:[[1,930,170,.12]],lean:[[742,-1,1.05],[1000,-1,.8],[1180,-1,1.2],[448,1,-.7],[1080,1,-.8]],
  big:[[838,-1,46,1.3,'spruce'],[1240,-1,44,1.3,'cedar'],[470,1,50,1.25,'spruce'],[1120,1,48,1.25,'birch']],path:800,grove:0,bluff:[0,0],
  woods:function(u,far){return far?1:u<600||u>1010?1:.04}},
  // The Au Sable below that, from photos of its water and written accounts of the South Branch. First: the river shoves in against the cedars on the far side, and one
  // big one has gone over, still green, with the current running under it and slack water behind. sweep: [u, side, angle, length, dead?], snags: [u, v, radius]
  sweeper:{
  far:function(u){return 46*hump(u,270,190)+26*hump(u,560,90)-64*hump(u,830,190)+58*hump(u,1270,160)},
  near:function(u){return -20*hump(u,250,190)-70*hump(u,860,210)+22*hump(u,1300,150)},
  mid:function(u){return .50+.13*hump(u,250,200)-.17*hump(u,800,230)+.12*hump(u,1270,160)},
  rocks:[],snags:[[610,214,15],[634,236,14],[658,256,12]],
  pool:[826,226,190,72,.60],bars:[[1,880,190,.13],[-1,260,150,.08]],lean:[[1010,-1,.8],[1190,-1,1.1],[1120,1,-.8]],sweep:[[588,-1,.76,236,0],[372,1,-.62,150,1]],
  big:[[742,-1,50,1.2,'cedar'],[1090,-1,46,1.35,'cedar'],[450,-1,58,1.3,'spruce'],[330,1,62,1.25,'cedar']],path:820,grove:0,bluff:[0,0],
  woods:function(u,far){return far?1:u<540||u>1040?1:.04},wood:function(u,far,q){return q<.58?'cedar':q<.80?'spruce':q<.93?'birch':'maple'}},
  // then a little island of grass, and just below it a heap of old cedar logs lying on the bottom. sunk: [u, v, angle, length, width]
  tangle:{
  far:function(u){return -34*hump(u,350,200)+30*hump(u,640,110)-30*hump(u,870,170)+40*hump(u,1230,140)},
  near:function(u){return 24*hump(u,370,200)-16*hump(u,650,130)-34*hump(u,880,190)+28*hump(u,1290,150)},
  mid:function(u){return .50+.15*hump(u,380,190)-.06*hump(u,660,130)-.11*hump(u,880,190)+.10*hump(u,1240,150)},
  isle:[352,296,150,33],turf:1,rocks:[],
  pool:[806,274,190,72,.54],bars:[[1,900,150,.10]],lean:[[1030,-1,1],[1210,-1,.9]],
  sunk:[[596,282,.24,150,13],[640,322,-.30,168,15],[566,330,.62,120,10],[688,286,.92,112,11],[612,356,-.05,126,10],[716,334,-.72,104,9],[660,300,1.62,92,8]],
  big:[[560,-1,50,1.2,'cedar'],[1130,-1,44,1.3,'spruce'],[1180,1,54,1.25,'birch']],path:820,grove:0,bluff:[0,0],
  woods:function(u,far){return far?u>640&&u<1000?.55:1:u<330||u>1050?.8:.04},wood:function(u,far,q){return q<.5?'birch':q<.75?'cedar':q<.9?'spruce':'maple'}},
  // the Mason Tract: a big meadow coming down to the river where a fishing camp used to be, quick shallow water beside it, and what's left of the camp's seawall.
  // seawall: [from u, to u] of the mortared stone along the far bank
  mason:{
  far:function(u){return 44*hump(u,330,230)-40*hump(u,850,220)+30*hump(u,1300,130)},
  near:function(u){return -52*hump(u,360,220)+6*hump(u,840,200)-24*hump(u,1260,140)},
  mid:function(u){return .50+.05*hump(u,350,220)-.14*hump(u,840,250)+.08*hump(u,1280,150)},
  rocks:[[1052,344,9],[1070,358,6]],
  pool:[840,246,200,70,.60],bars:[[1,330,210,.17]],seawall:[770,1010],lean:[[1240,-1,1.1]],
  big:[[1130,-1,52,1.35,'ponderosa'],[470,-1,96,1.2,'birch'],[1150,1,60,1.2,'spruce']],path:830,grove:0,bluff:[0,0],
  woods:function(u,far){return far?u<230||u>1090?1:.03:u<470||u>1060?.8:.02},wood:function(u,far,q){return q<.4?'jackpine':q<.62?'ponderosa':q<.85?'birch':'spruce'}},
  // and into the pines: the river necks down past a logjam and drops into a hole at the foot of a high sand bank it's still eating. sand: [from u, to u] of the bank
  highbank:{
  far:function(u){return -20*hump(u,170,160)+66*hump(u,520,120)-44*hump(u,850,210)+44*hump(u,1310,140)},
  near:function(u){return 14*hump(u,190,170)-62*hump(u,500,130)-22*hump(u,870,180)+20*hump(u,1300,150)},
  mid:function(u){return .50+.04*hump(u,500,140)-.16*hump(u,840,220)+.10*hump(u,1290,150)},
  rocks:[],snags:[[566,404,15],[592,392,14],[620,396,12]],
  pool:[800,246,185,72,.68],bars:[[1,890,160,.12]],sand:[660,1470],lean:[],
  heap:[[548,430,-.50,158,15],[576,420,-.12,138,13],[602,424,-.86,130,12],[536,418,.10,120,10],[624,412,-.36,110,9],[590,396,.42,84,7]],
  big:[[470,-1,54,1.35,'ponderosa'],[300,-1,62,1.2,'jackpine'],[500,1,66,1.3,'ponderosa'],[1150,1,56,1.3,'jackpine']],path:820,grove:0,bluff:[0,0],
  woods:function(u,far){return far?u<640?1:0:u<660||u>1040?1:.04},wood:function(u,far,q){return q<.52?'jackpine':q<.86?'ponderosa':'birch'}},
  // Slough Creek, from photos: one long lazy bend across a wide-open meadow, gravel built up on the inside, and on the outside a cut bank that's coming down in chunks.
  // old: [u, which way it curves, half length] of the bends it has left behind
  lamar:{
  far:function(u){return 150*hump(u,330,205)-46*hump(u,900,250)+40*hump(u,1370,120)},
  near:function(u){return 34*hump(u,300,220)-104*hump(u,930,235)+16*hump(u,1370,130)},
  mid:function(u){return .50+.17*hump(u,330,210)-.16*hump(u,900,250)},
  rocks:[[566,322,17],[590,344,9],[1168,262,19],[1192,284,10]],
  pool:[850,214,250,66,.52],bars:[[-1,335,180,.30],[1,930,190,.15]],under:[660,1230],old:[[300,1,132]],
  big:[[1352,-1,84,1.5,'spruce'],[52,-1,120,1.35,'spruce']],path:800,grove:0,bluff:[0,0],
  woods:function(u,far){return far&&u>1240?1:0},wood:function(u,far,q){return q<.8?'spruce':'lodgepole'}},
  // Willow Creek after the 2012 fire, from photos of the creeks around it and what was done to mend it. weirs: [u where it points, v of the point, half width, how far it sweeps back],
  // logs pinned across the creek so the water digs a hole for the trout
  burn:{
  far:function(u){return -26*hump(u,250,150)+30*hump(u,520,130)-30*hump(u,800,190)+34*hump(u,1220,150)},
  near:function(u){return -24*hump(u,250,150)+26*hump(u,520,140)-26*hump(u,800,190)+30*hump(u,1220,150)},
  mid:function(u){return .50-.08*hump(u,250,160)+.08*hump(u,520,140)-.10*hump(u,800,200)+.10*hump(u,1220,150)},
  rocks:[[430,352,13],[404,402,16],[446,420,8],[930,300,14],[956,322,9],[1000,392,12],[1282,384,14],[200,300,12],[176,372,15]],
  pool:[716,312,140,50,.62],bars:[[1,790,140,.12],[-1,520,110,.14]],weirs:[[588,384,84,46],[1092,366,86,44]],
  falls:[[634,290,384,-.52],[590,384,478,.52],[1136,276,366,-.50],[1094,366,456,.50]],scree:[860,1070],
  big:[[1190,-1,64,1.3,'spruce'],[330,-1,70,1.25,'ponderosa'],[1300,1,56,1.15,'ponderosa']],path:800,grove:0,bluff:[0,0],
  willows:[[-1,60,300],[-1,640,850],[1,60,460],[1,1000,1330],[-1,1230,1390]],
  woods:function(u,far){return far?u>840&&u<1090?.15:.9:u<420||u>1080?.85:0}},
  // Timber Coulee, from photos of it and of Rullands Coulee next door: a clear creek looping through tall grass until it runs up against the hill,
  // where it has cut a wall of limestone and a deep hole under it. plank: [u, half width], an old farm footbridge
  coulee:{
  far:function(u){return -58*hump(u,300,170)+72*hump(u,540,120)-54*hump(u,850,190)+58*hump(u,1260,150)},
  near:function(u){return -62*hump(u,300,170)+44*hump(u,540,130)-66*hump(u,850,190)+42*hump(u,1260,150)},
  mid:function(u){return .50+.10*hump(u,300,170)+.10*hump(u,540,120)-.15*hump(u,850,200)+.10*hump(u,1260,150)},
  rocks:[[690,254,15],[716,238,9],[580,354,11],[548,410,9],[1062,300,13],[1086,312,8]],
  pool:[856,250,165,48,.62],bars:[[1,850,150,.14],[-1,545,95,.12]],falls:[[578,322,474,-.42]],plank:[318,30],
  big:[[116,1,64,1.2,'oak'],[470,-1,118,1.1,'maple'],[66,-1,60,1.15,'oak']],path:800,grove:0,bluff:[676,1470],woods:function(u,far){return far&&u<250?.9:0}},
  // Herman Gulch, from photos: quick little drops between tan granite boulders, a green hole under each one, round willows, spruce, and a meadow of yellow flowers
  gulch:{
  far:function(u){return 30*hump(u,250,130)-34*hump(u,700,190)+34*hump(u,1180,150)},
  near:function(u){return 34*hump(u,250,130)-22*hump(u,740,200)+36*hump(u,1180,150)},
  mid:function(u){return .50+.10*hump(u,250,140)-.10*hump(u,740,200)+.12*hump(u,1180,150)},
  rocks:[[338,330,22],[372,380,13],[404,434,18],[612,262,17],[584,316,26],[540,376,14],[522,410,20],[986,292,14],[1022,340,21],[1050,398,12],[1216,366,24],[1180,432,14],[902,390,10],[150,372,18],[186,428,11],[462,344,9]],
  pool:[742,316,132,50,.62],bars:[[1,760,130,.10],[-1,440,90,.10]],falls:[[340,298,478,.52],[622,238,424,-.60],[992,262,424,.42],[1232,304,484,-.34]],
  giants:[[-1,628,34,54,'round'],[-1,560,84,30,'block'],[1,486,30,40,'round'],[-1,318,20,28,'block'],[1,1078,26,44,'round'],[-1,884,58,62,'round'],[-1,952,32,30,'block'],[1,1160,60,28,'round'],[-1,1254,30,46,'round'],[-1,120,44,56,'round'],[1,236,40,34,'block']],
  big:[[1096,-1,56,1.2,'spruce'],[474,-1,92,1.25,'spruce'],[1128,1,48,1.1,'spruce']],path:800,grove:0,bluff:[0,0],
  willows:[[-1,190,330],[-1,400,560],[-1,900,1190],[1,30,330],[1,1040,1200],[1,1240,1400]],
  woods:function(u,far){return far?u<330||u>1040?1:u<520?.6:0:u<230||u>1180?.9:0}},
  // the Rapidan below Rapidan Camp, from photos: mossy bedrock steps with the river pouring over them, a long dark pool between, and slabs of pale rock off the ridge.
  // falls: [u, from v, to v, how much it slants], where the water goes white
  hollow:{
  far:function(u){return 26*hump(u,60,150)-34*hump(u,700,230)+30*hump(u,1110,120)},
  near:function(u){return -34*hump(u,300,120)+10*hump(u,760,190)-52*hump(u,1160,140)},
  mid:function(u){return .50-.12*hump(u,760,230)+.10*hump(u,330,130)+.04*hump(u,1100,150)},
  rocks:[[318,244,38],[344,322,27],[322,430,32],[612,252,46],[574,316,18],[660,302,15],[1072,250,34],[1048,334,22],[1086,414,30],[930,392,17],[958,374,9],[470,404,15]],
  pool:[800,290,180,82,.60],bars:[[1,800,175,.12]],falls:[[352,236,420,-.10],[1096,250,410,-.06]],
  giants:[[1,196,30,96,'slab'],[-1,470,54,74,'block'],[-1,905,40,62,'slab'],[-1,1190,60,98,'block'],[1,1230,40,112,'slab'],[-1,36,70,88,'slab'],[1,40,70,58,'block'],[-1,320,66,52,'slab']],
  jam:[[548,.34,152,9,2],[592,.12,128,7,30],[640,2.72,96,6,12]],
  big:[[1010,-1,54,1.35,'poplar'],[1012,1,76,1.25,'poplar'],[384,1,86,1.2,'hemlock'],[742,-1,64,1.15,'hemlock']],path:790,grove:0,bluff:[0,0],
  woods:function(u,far){return far?1:u>540&&u<985?.05:1}},
  // the South Fork of the Kern crossing its meadow, from photos and a trip report: undercut bends with short riffles between, willows along the edge, sage behind, white granite at the end
  meadow:{
  far:function(u){return 96*hump(u,215,170)-62*hump(u,735,215)+104*hump(u,1235,175)},
  near:function(u){return 30*hump(u,215,170)-92*hump(u,725,215)+28*hump(u,1235,170)},
  mid:function(u){return .50-.17*hump(u,735,210)+.14*hump(u,215,170)+.14*hump(u,1235,170)},
  rocks:[[478,300,19],[506,322,10],[452,336,12],[978,286,21],[1004,312,12],[960,330,9]],
  pool:[752,190,190,58,.62],bars:[[1,725,205,.24],[-1,205,150,.24],[-1,1225,130,.18]],
  giants:[[-1,1296,196,118],[-1,1158,214,82],[-1,1396,120,96],[-1,1070,150,44],[1,1330,70,66],[-1,1220,130,40]],
  big:[[372,-1,150,1.35,'ponderosa'],[54,-1,130,1.2,'ponderosa'],[1130,1,92,1.15,'ponderosa']],path:820,grove:0,bluff:[0,0],
  under:[520,1010],willows:[[-1,300,520],[-1,1000,1130],[1,60,420],[1,985,1300]],woods:function(u,far){return far&&(u<330||u>1100)?.8:0}},
  // the South Platte in Cheesman Canyon, from photos: the river squeezed between granite boulders the size of cars and sheds. giants: [side, u, how far back its middle is, radius]
  canyon:{
  far:function(u){return 34*hump(u,250,95)+58*hump(u,590,92)-22*hump(u,840,130)+52*hump(u,1120,112)},
  near:function(u){return -66*hump(u,205,125)+10*hump(u,740,210)-46*hump(u,1195,112)},
  mid:function(u){return .50+.10*hump(u,590,150)-.10*hump(u,840,200)+.06*hump(u,1120,150)-.05*hump(u,200,150)},
  rocks:[[462,318,42],[524,368,20],[418,272,14],[968,356,44],[1034,308,21],[1006,420,15],[288,406,25],[716,196,17],[1232,344,22]],
  pool:[770,284,175,80,.62],bars:[[1,560,170,.10]],
  giants:[[-1,-10,48,84],[-1,250,62,96],[-1,398,54,64],[-1,590,70,112],[-1,716,62,56],[-1,908,66,84],[-1,1120,78,122],[-1,1290,58,88],[-1,150,150,60],[-1,480,150,74],[-1,1010,158,78],[-1,800,146,58],
    [1,200,66,104],[1,46,58,72],[1,352,58,46],[1,1200,68,112],[1,1352,58,84],[1,1072,62,44]],
  big:[[1010,1,92,1.4,'ponderosa'],[336,-1,112,1.35,'ponderosa'],[1392,-1,120,1.3,'spruce'],[690,-1,128,1.2,'spruce']],path:800,grove:0,bluff:[0,0],
  woods:function(u,far){return far?.95:u>560&&u<960?.12:.8},wood:function(u,far,q){return far&&(u<360||u>1180)?(q<.75?'spruce':'ponderosa'):q<.86?'ponderosa':'spruce'}},
  // the Henrys Fork before it reaches the Ranch, in Box Canyon, from accounts: fast water over lava, boulders everywhere, deep slots between them, a low wall of
  // dark rock with lichen on it across from you and timber over the top of that. rim: [from u, to u] of the wall
  lavabox:{
  far:function(u){return 26*hump(u,160,150)-24*hump(u,440,150)+30*hump(u,640,110)-28*hump(u,860,170)+26*hump(u,1200,150)},
  near:function(u){return -28*hump(u,190,150)+12*hump(u,470,160)-22*hump(u,860,200)-18*hump(u,1240,150)},
  mid:function(u){return .50+.10*hump(u,430,140)-.14*hump(u,830,190)+.12*hump(u,1180,160)},
  rocks:[[150,268,26],[190,356,18],[318,236,22],[352,410,30],[392,436,14],[470,322,34],[506,346,16],[556,222,18],[598,398,24],[640,418,11],[980,232,24],[1012,254,12],[1020,376,33],[1062,398,15],[1130,292,20],[1216,400,26],[1290,250,30],[1330,276,13],[930,440,14]],
  pool:[790,248,180,70,.66],bars:[[1,820,150,.09]],rim:[-40,1460],rapid:[260,560],giants:[[1,1120,44,40,'block'],[1,330,48,46,'block'],[1,70,56,42,'block']],
  big:[[1210,1,66,1.3,'lodgepole'],[420,1,76,1.25,'spruce']],path:830,grove:0,bluff:[0,0],willows:[[1,470,620],[1,1230,1390]],
  woods:function(){return 0}},
  // the Ranch again, from a photo: the wooden bridge they trailed cattle over, sedge gone orange along both banks and nothing taller than a fence post for a mile.
  // plank: [u, half width], rails: 1
  stock:{
  far:function(u){return 34*hump(u,250,170)-46*hump(u,800,290)+40*hump(u,1330,150)},
  near:function(u){return -44*hump(u,250,150)+16*hump(u,760,300)-18*hump(u,1330,150)},
  mid:function(u){return .50-.12*hump(u,820,320)+.10*hump(u,1290,170)},
  rocks:[],pool:[800,236,260,78,.46],bars:[],plank:[246,25],rails:1,under:[560,1060],
  big:[],path:800,grove:0,bluff:[0,0],willows:[],woods:function(){return 0}},
  // and lower on the Ranch where it spreads out, from a photo: acres of knee-deep water over weed, a green point, little islands of sod and an edge that turns back into ponds
  sodflats:{
  far:function(u){return -20*hump(u,120,170)+66*hump(u,520,120)-34*hump(u,820,200)+20*hump(u,1300,170)},
  near:function(u){return 8*hump(u,300,260)-34*hump(u,560,150)+14*hump(u,900,220)},
  mid:function(u){return .46+.12*hump(u,520,150)-.08*hump(u,860,240)},
  isle:[1090,236,150,20],isle2:[262,318,112,17],turf:1,rocks:[],pool:[760,274,220,84,.44],bars:[],under:[620,900],ponds:[[960,58,82,17],[1236,84,60,13],[180,52,96,15]],
  big:[],path:800,grove:0,bluff:[0,0],willows:[],woods:function(){return 0}},
  // then it leaves the flat country in a hurry. Cardiac Canyon, below the falls, from a photo: one long white rapid, a slide of black lava rock on one side and firs
  // so thick on the other that you can't see the ground
  cardiac:{
  far:function(u){return 22*hump(u,140,140)-30*hump(u,420,140)+36*hump(u,650,110)-30*hump(u,870,160)+34*hump(u,1220,150)},
  near:function(u){return -24*hump(u,320,170)+20*hump(u,860,190)-34*hump(u,1190,160)},
  mid:function(u){return .50+.08*hump(u,430,150)-.15*hump(u,850,180)+.10*hump(u,1210,150)},
  rocks:[[120,300,30],[158,326,14],[256,232,26],[296,392,34],[336,414,16],[420,296,30],[452,322,15],[520,228,22],[566,384,30],[604,404,14],[1000,250,26],[1032,272,12],[1040,392,30],[1130,302,24],[1160,322,11],[1260,380,28],[1330,262,24]],
  pool:[790,268,170,66,.68],bars:[[1,850,150,.12]],rapid:[60,600],talus:[-200,560],falls:[[500,232,330,.12]],
  giants:[[-1,470,44,48,'block'],[-1,180,40,40,'block'],[-1,320,70,56,'block'],[1,1150,42,44,'block'],[1,420,44,42,'block']],
  big:[[980,-1,60,1.3,'spruce'],[1240,1,60,1.35,'spruce'],[360,1,84,1.3,'spruce']],path:830,grove:0,bluff:[0,0],willows:[[-1,600,740],[1,560,650],[1,1000,1100]],
  woods:function(u,far){return 0}},
  // the Batten Kill below the covered bridge, from an account and photos off canoes: a long glassy flat a hundred feet across, deep and dark along the far bank with dead timber
  // in it, a big oak leaning out until its branches nearly touch, alders in a tangle on both sides
  oakflat:{
  far:function(u){return 22*hump(u,190,190)-26*hump(u,760,320)+22*hump(u,1310,150)},
  near:function(u){return -18*hump(u,220,190)+18*hump(u,760,320)-18*hump(u,1300,150)},
  mid:function(u){return .48-.16*hump(u,760,380)+.08*hump(u,1290,160)},
  rocks:[],snags:[[566,204,14],[594,222,12],[1010,214,13]],
  pool:[790,218,270,66,.70],bars:[],
  big:[[330,1,84,1.35,'maple'],[1240,1,80,1.3,'sycamore'],[180,-1,66,1.3,'maple']],path:830,grove:0,bluff:[0,0],willows:[],woods:function(){return 0}},
  // where it splits up around what the floods leave, from a photo: silver driftwood heaped on both sides, a tongue of fast water between, a beach of gray gravel
  driftbar:{
  far:function(u){return -20*hump(u,160,160)+50*hump(u,490,120)-34*hump(u,810,190)+34*hump(u,1240,150)},
  near:function(u){return 20*hump(u,180,170)-48*hump(u,500,120)-26*hump(u,840,190)+20*hump(u,1240,150)},
  mid:function(u){return .50+.10*hump(u,180,160)-.14*hump(u,800,190)+.10*hump(u,1240,150)},
  rocks:[[390,330,15],[410,352,9],[1110,300,17]],snags:[[520,400,15],[548,386,14],[578,392,12],[462,214,14],[488,226,12]],
  pool:[780,238,180,64,.66],bars:[[1,870,200,.24],[-1,1240,130,.16]],
  heap:[[504,424,-.42,168,15],[534,410,-.08,140,13],[562,418,-.76,128,12],[492,410,.16,120,10],[584,404,-.28,108,9],[552,388,.40,86,7]],
  big:[[320,1,84,1.3,'sycamore'],[640,-1,70,1.25,'maple']],path:840,grove:0,bluff:[0,0],willows:[],woods:function(){return 0}},
  // down by the state line, from an account: it runs dark and deep along a ledge of granite with hemlocks hanging over it, and there's a hayfield at your back
  graniteledge:{
  far:function(u){return 30*hump(u,170,170)-16*hump(u,560,190)-34*hump(u,900,210)+30*hump(u,1330,130)},
  near:function(u){return 18*hump(u,190,180)-36*hump(u,860,230)+16*hump(u,1320,140)},
  mid:function(u){return .50+.12*hump(u,180,170)-.18*hump(u,820,280)+.10*hump(u,1320,130)},
  rocks:[[330,330,17],[352,352,10],[1150,296,20],[1174,318,11]],
  pool:[800,212,250,62,.78],bars:[[1,860,210,.14]],ledgewall:[420,1150],
  giants:[[-1,470,16,50,'slab'],[-1,1060,18,56,'slab']],
  big:[[1300,1,84,1.35,'maple']],path:830,grove:0,bluff:[0,0],willows:[],woods:function(){return 0}},
  // and where it speeds up, from a photo: standing waves over cobble, a dark steep bank of hemlock roots and mossy ledge, boulders the road crew rolled in
  hemlockrun:{
  far:function(u){return -22*hump(u,190,160)+30*hump(u,470,140)-28*hump(u,820,190)+36*hump(u,1190,140)},
  near:function(u){return 14*hump(u,190,170)-34*hump(u,480,140)+20*hump(u,830,190)-34*hump(u,1190,140)},
  mid:function(u){return .50+.08*hump(u,470,150)-.14*hump(u,800,190)+.10*hump(u,1190,150)},
  rocks:[[250,300,20],[276,322,12],[400,372,24],[440,270,18],[520,330,26],[552,356,13],[1080,360,24],[1130,286,20],[1156,306,11],[1270,340,18]],
  pool:[790,246,170,66,.66],bars:[[1,850,150,.12]],rapid:[330,600],
  big:[[1250,1,72,1.3,'birch'],[350,1,78,1.3,'hemlock']],path:830,grove:0,bluff:[0,0],willows:[],woods:function(){return 0}},
  // Timber Coulee in the pasture, from photos and the state's stream work: grass grazed down like a lawn, and along the outside of the bend a line of limestone laid over
  // timber shelves, built so trout have somewhere to be. lunker: [from u, to u]
  lunkers:{
  far:function(u){return 50*hump(u,210,150)-44*hump(u,520,140)+34*hump(u,740,90)-50*hump(u,960,180)+40*hump(u,1310,130)},
  near:function(u){return 40*hump(u,210,150)-46*hump(u,520,150)+16*hump(u,740,110)-56*hump(u,960,180)+36*hump(u,1310,130)},
  mid:function(u){return .50+.12*hump(u,210,140)-.12*hump(u,500,140)+.10*hump(u,730,100)-.16*hump(u,940,180)+.12*hump(u,1300,120)},
  rocks:[[700,316,13],[724,338,10],[690,372,9],[1180,330,12]],
  pool:[890,238,180,46,.66],pool2:[500,246,100,40,.52],bars:[[1,960,140,.13]],lunker:[800,1120],falls:[[712,300,404,-.20]],
  big:[[330,-1,96,1.2,'oak'],[1290,1,82,1.2,'oak']],path:820,grove:0,bluff:[0,0],willows:[],woods:function(){return 0}},
  // below that nobody mows. From photos: wild parsnip and grass over your head on both sides, and a spring full of watercress coming in cold on the far side. seep: [u, v] where it rises
  parsnip:{
  far:function(u){return -40*hump(u,170,140)+56*hump(u,430,120)-50*hump(u,690,140)+60*hump(u,960,120)-44*hump(u,1230,140)},
  near:function(u){return -52*hump(u,170,140)+44*hump(u,430,120)-56*hump(u,690,140)+46*hump(u,960,120)-50*hump(u,1230,140)},
  mid:function(u){return .50-.12*hump(u,170,130)+.13*hump(u,430,120)-.15*hump(u,690,140)+.14*hump(u,960,120)-.12*hump(u,1220,130)},
  rocks:[[560,300,10],[1090,330,11]],
  pool:[690,226,140,44,.68],pool2:[950,390,120,40,.58],bars:[[1,690,110,.12],[-1,960,90,.10]],seep:[508,70],
  big:[],path:850,grove:0,bluff:[0,0],willows:[[-1,1060,1180]],woods:function(){return 0}},
  // the county road, from a photo: a low concrete bridge with a pipe rail, the wide hole the water has dug below it, and a riffle past that
  countyroad:{
  far:function(u){return 12*hump(u,180,190)-42*hump(u,480,150)+48*hump(u,800,130)-34*hump(u,1080,150)+26*hump(u,1340,110)},
  near:function(u){return -16*hump(u,180,190)+34*hump(u,480,150)-34*hump(u,800,140)+24*hump(u,1080,150)-20*hump(u,1340,110)},
  mid:function(u){return .50-.10*hump(u,480,150)+.10*hump(u,800,130)-.12*hump(u,1080,150)},
  rocks:[[806,300,13],[830,326,10],[790,352,11],[1240,330,14]],
  pool:[510,290,180,68,.74],pool2:[1050,270,130,46,.58],bars:[[1,610,110,.10]],road:[205,58],falls:[[812,288,372,.16]],
  big:[[400,-1,100,1.25,'maple'],[1300,-1,86,1.15,'oak']],path:840,grove:0,bluff:[0,0],willows:[[-1,600,700]],woods:function(){return 0}},
  // and up against the hill, from accounts: box elders and oaks leaning in, limestone blocks as big as a stove that rolled off the bluff, deep little corners
  boxelder:{
  far:function(u){return 46*hump(u,150,130)-46*hump(u,420,140)+42*hump(u,660,100)-52*hump(u,900,160)+44*hump(u,1210,140)},
  near:function(u){return 34*hump(u,150,130)-40*hump(u,420,140)+30*hump(u,660,110)-52*hump(u,900,160)+34*hump(u,1210,140)},
  mid:function(u){return .50+.12*hump(u,150,130)-.12*hump(u,420,130)+.13*hump(u,660,100)-.16*hump(u,890,160)+.12*hump(u,1200,130)},
  rocks:[[330,300,17],[352,322,11],[586,330,20],[612,352,13],[602,300,10],[1050,290,18],[1074,312,11],[1300,350,14]],snags:[[1000,228,11]],
  pool:[860,232,170,46,.70],pool2:[430,240,100,40,.56],bars:[[1,900,130,.12]],falls:[[604,290,400,.24]],
  giants:[[-1,300,44,34,'block'],[-1,1130,50,38,'block'],[-1,720,40,30,'block'],[1,540,40,30,'block']],
  big:[],path:810,grove:0,bluff:[0,0],willows:[],woods:function(){return 0}},
  // the Rapidan a little way down, from photos: water folding over boulders furred with moss, a dead log wedged across the drop, slabs of pale rock leaning in from both sides
  mossfalls:{
  far:function(u){return 28*hump(u,150,140)-30*hump(u,380,130)+52*hump(u,590,100)-36*hump(u,820,170)+44*hump(u,1110,110)-18*hump(u,1320,110)},
  near:function(u){return -34*hump(u,160,130)+14*hump(u,390,130)-58*hump(u,590,105)+10*hump(u,810,180)-50*hump(u,1120,120)+10*hump(u,1330,110)},
  mid:function(u){return .50+.10*hump(u,380,130)-.13*hump(u,800,190)+.10*hump(u,1110,120)},
  rocks:[[180,290,30],[212,322,16],[196,384,34],[330,300,18],[556,290,34],[600,322,22],[566,366,32],[612,398,18],[640,352,13],[1080,300,30],[1116,334,20],[1086,384,28],[1240,330,24],[1262,358,13],[960,420,15]],
  pool:[800,284,168,72,.70],bars:[[1,810,150,.10]],falls:[[592,274,408,.08],[204,256,410,-.10],[1100,266,408,.06]],
  giants:[[-1,540,48,78,'slab'],[1,560,54,84,'slab'],[-1,1130,50,66,'block'],[1,1150,50,72,'slab'],[-1,190,52,64,'slab'],[1,250,48,54,'block'],[-1,940,40,48,'slab'],[-1,350,70,50,'block']],
  jam:[[576,.30,150,11,46]],
  big:[[700,-1,62,1.2,'hemlock'],[1010,1,74,1.25,'poplar'],[420,1,72,1.25,'poplar']],path:800,grove:0,bluff:[0,0],woods:function(u,far){return far?1:u>640&&u<970?.05:1}},
  // at the old summer camp, from a photo and the park's history: a footbridge with log rails between two shelves of rock, laurel and rhododendron right to the water
  logbridge:{
  far:function(u){return 34*hump(u,230,110)-26*hump(u,480,140)+20*hump(u,700,100)-32*hump(u,900,170)+36*hump(u,1240,130)},
  near:function(u){return -44*hump(u,230,120)+16*hump(u,500,150)-20*hump(u,700,110)+10*hump(u,900,180)-36*hump(u,1240,130)},
  mid:function(u){return .50-.10*hump(u,470,150)+.06*hump(u,690,100)-.12*hump(u,880,180)+.10*hump(u,1230,140)},
  rocks:[[360,290,26],[390,322,15],[376,396,30],[640,310,22],[668,338,28],[650,392,20],[694,370,13],[1090,300,20],[1180,340,30],[1212,316,17],[1196,392,24],[110,340,24]],
  pool:[880,284,170,66,.66],pool2:[500,280,100,54,.56],bars:[[1,880,150,.10]],falls:[[664,266,410,-.10],[1194,268,400,.08]],plank:[232,24],rails:1,
  giants:[[-1,150,30,60,'slab'],[1,158,34,54,'slab'],[-1,322,34,56,'slab'],[-1,1210,46,60,'block'],[1,1230,44,52,'slab'],[1,640,44,46,'block']],
  big:[[440,-1,70,1.3,'hemlock'],[60,1,70,1.25,'hemlock'],[1060,-1,60,1.25,'poplar'],[1060,1,76,1.2,'hemlock']],path:850,grove:0,bluff:[0,0],woods:function(u,far){return far?1:u>690&&u<1010?.05:1},wood:function(u,far,q){return q<.6?'hemlock':q<.85?'poplar':'oak'}},
  // below that, from a photo: a flood's worth of broken trees stacked against the bank, gray boulders pushed up in heaps, the river finding two ways through
  strainer:{
  far:function(u){return -20*hump(u,170,150)+44*hump(u,520,120)-32*hump(u,800,170)+36*hump(u,1180,130)},
  near:function(u){return 16*hump(u,180,160)-44*hump(u,520,130)+12*hump(u,820,180)-36*hump(u,1190,130)},
  mid:function(u){return .50+.10*hump(u,180,150)-.06*hump(u,520,130)-.13*hump(u,800,180)+.10*hump(u,1190,140)},
  isle:[1130,320,100,24],turf:0,
  rocks:[[250,290,22],[276,316,13],[300,392,28],[330,414,15],[440,300,24],[470,330,16],[640,292,18],[980,300,20],[1010,276,13],[1290,300,24],[1310,380,22]],snags:[[540,404,16],[570,390,15],[602,396,13]],
  pool:[780,276,170,68,.66],bars:[[1,850,150,.16]],falls:[[462,276,390,.12]],
  heap:[[522,430,-.48,190,14],[548,418,-.12,164,12],[580,428,-.84,150,11],[508,418,.12,140,10],[602,412,-.30,124,8],[566,392,.40,104,7],[620,424,.22,96,6],[540,396,-.62,110,6]],
  giants:[[-1,470,44,56,'block'],[-1,250,40,46,'block'],[1,330,50,46,'block'],[-1,1240,44,52,'block'],[1,1290,48,50,'block']],
  big:[[680,-1,60,1.3,'poplar'],[1040,-1,66,1.25,'poplar'],[1160,1,70,1.2,'oak']],path:830,grove:0,bluff:[0,0],woods:function(u,far){return far?1:u>650&&u<1000?.05:1},wood:function(u,far,q){return q<.6?'poplar':q<.85?'oak':'hemlock'}},
  // and lower, where families farmed before the park, from accounts: tall poplars grown up through their fields, a field wall still running down to the river, one long quiet pool
  oldplace:{
  far:function(u){return 24*hump(u,190,170)-34*hump(u,760,300)+34*hump(u,1270,140)},
  near:function(u){return -26*hump(u,210,160)+12*hump(u,740,290)-36*hump(u,1270,140)},
  mid:function(u){return .50+.10*hump(u,200,160)-.13*hump(u,740,320)+.10*hump(u,1260,150)},
  rocks:[[270,300,24],[300,328,14],[286,392,26],[380,350,16],[1130,310,22],[1160,336,13],[1240,350,26],[1262,300,18],[1220,410,16]],
  pool:[730,276,250,76,.68],bars:[[1,820,200,.13]],falls:[[288,268,412,-.10],[1238,272,396,.10]],wallrun:[1040],
  giants:[[-1,240,40,52,'slab'],[1,1260,44,50,'block'],[1,250,46,44,'block']],
  big:[[520,-1,70,1.4,'poplar'],[900,-1,66,1.35,'poplar'],[420,1,80,1.35,'poplar'],[1130,1,80,1.3,'poplar']],path:820,grove:0,bluff:[0,0],woods:function(u,far){return far?.85:u>560&&u<1010?.05:.85},wood:function(u,far,q){return q<.82?'poplar':q<.94?'birch':'oak'}},
  // Crane Creek in the woods by town, from photos: a quick chute along a cut bank of brown dirt all hung with sycamore roots, and a bank of pinkish gravel to kneel on
  sycamores:{
  far:function(u){return 40*hump(u,180,140)-40*hump(u,470,150)+40*hump(u,690,90)-52*hump(u,930,170)+44*hump(u,1270,130)},
  near:function(u){return 34*hump(u,180,140)-34*hump(u,470,150)+20*hump(u,690,100)-60*hump(u,930,180)+36*hump(u,1270,130)},
  mid:function(u){return .50+.12*hump(u,180,130)-.12*hump(u,460,140)+.11*hump(u,680,90)-.17*hump(u,910,170)+.12*hump(u,1260,120)},
  rocks:[[640,330,11],[664,350,9],[1130,340,12]],snags:[[1040,232,11]],
  pool:[880,240,170,44,.70],pool2:[460,262,90,38,.54],bars:[[1,910,190,.26],[-1,200,110,.16]],peat:[740,1120],falls:[[670,312,414,-.20]],
  big:[[760,-1,54,1.35,'sycamore'],[1000,-1,52,1.3,'sycamore'],[400,1,70,1.25,'sycamore']],path:830,grove:0,bluff:[0,0],woods:function(u,far){return far?1:u<600||u>1090?.9:.03},wood:function(u,far,q){return q<.6?'sycamore':q<.85?'oak':'maple'}},
  // under the bluff, from an account of a winter day: the creek bed drops away and turns dark blue against a wall of gray limestone, icicles on it, oaks and silver maples leaning in
  cranebluff:{
  far:function(u){return -44*hump(u,210,150)+48*hump(u,480,130)-46*hump(u,860,210)+34*hump(u,1300,130)},
  near:function(u){return -50*hump(u,210,150)+34*hump(u,480,130)-46*hump(u,860,210)+28*hump(u,1300,130)},
  mid:function(u){return .50-.12*hump(u,210,140)+.12*hump(u,480,120)-.17*hump(u,850,220)+.12*hump(u,1290,120)},
  rocks:[[520,320,12],[544,344,9],[1120,300,14],[1144,322,9]],
  pool:[850,242,210,46,.78],bars:[[1,870,170,.15],[-1,480,90,.12]],bluff:[620,1470],falls:[[532,306,404,.20]],
  big:[[330,-1,60,1.25,'oak'],[420,1,74,1.2,'maple'],[1180,1,72,1.25,'oak']],path:820,grove:0,woods:function(u,far){return far?u<600?1:0:u<560||u>1080?.8:.03},wood:function(u,far,q){return q<.5?'oak':q<.8?'maple':'cedar'}},
  // through town, from accounts: the park comes right down to it, mown grass and big shade trees on your side, a few deeper holes at the bends, brush on the other
  ballpark:{
  far:function(u){return 36*hump(u,210,160)-42*hump(u,560,160)+36*hump(u,820,100)-40*hump(u,1050,150)+36*hump(u,1340,110)},
  near:function(u){return 30*hump(u,210,160)-40*hump(u,560,170)+22*hump(u,820,110)-46*hump(u,1050,150)+28*hump(u,1340,110)},
  mid:function(u){return .50+.11*hump(u,210,150)-.15*hump(u,560,160)+.11*hump(u,810,100)-.14*hump(u,1040,150)},
  rocks:[[790,320,11],[812,342,9],[330,340,12]],
  pool:[590,248,150,44,.68],pool2:[1000,256,110,40,.56],bars:[[1,560,120,.10]],falls:[[806,304,404,-.18]],
  big:[[330,1,104,1.5,'oak'],[1150,1,96,1.5,'sycamore'],[700,1,122,1.35,'oak'],[470,-1,60,1.25,'sycamore']],path:850,grove:0,bluff:[0,0],woods:function(u,far){return far?.9:0},wood:function(u,far,q){return q<.5?'sycamore':q<.85?'oak':'cedar'}},
  // above Wire Road, from an account and photos: a spit of gravel with a run down each side, a downed oak for them to dive under, cress in the slack
  spit:{
  far:function(u){return -30*hump(u,180,150)+40*hump(u,430,110)-46*hump(u,800,230)+36*hump(u,1240,140)},
  near:function(u){return -36*hump(u,180,150)+32*hump(u,430,120)+10*hump(u,760,230)-40*hump(u,1240,140)},
  mid:function(u){return .50-.11*hump(u,180,140)+.11*hump(u,430,110)-.10*hump(u,800,240)-.06*hump(u,1240,130)},
  isle:[640,326,126,19],turf:0,rocks:[[400,330,12],[424,354,9],[1000,320,11],[1140,300,13]],snags:[[980,232,12],[1000,250,11]],
  pool:[850,262,150,50,.70],bars:[[-1,430,80,.10]],falls:[[414,306,410,.18]],
  big:[[320,-1,60,1.25,'oak'],[1180,-1,56,1.25,'sycamore'],[1160,1,72,1.25,'oak']],path:840,grove:0,bluff:[0,0],woods:function(u,far){return far?1:u<600||u>1060?.9:.03},wood:function(u,far,q){return q<.45?'sycamore':q<.8?'oak':'cedar'}},
  // Little Piney Creek under its bluff, from descriptions of it: tall gray dolomite with cedars on the ledges, the creek dark and deep along the foot, white gravel across from it
  pineybluff:{
  far:function(u){return 34*hump(u,170,150)-40*hump(u,820,280)+34*hump(u,1330,130)},
  near:function(u){return 24*hump(u,170,150)-66*hump(u,840,270)+26*hump(u,1330,130)},
  mid:function(u){return .50+.12*hump(u,170,150)-.18*hump(u,820,300)+.12*hump(u,1320,120)},
  rocks:[[420,310,16],[446,336,10],[1160,290,14]],
  pool:[790,210,250,56,.74],bars:[[1,850,260,.28]],bluff:[470,1470],
  big:[[330,1,70,1.3,'sycamore'],[260,-1,60,1.25,'oak']],path:830,grove:0,woods:function(u,far){return far?u<450?1:0:u<480||u>1180?.9:.02},wood:function(u,far,q){return q<.45?'sycamore':q<.85?'oak':'cedar'}},
  // where the banks have let go, from an angler's report: raw dirt, whole trees down in the water with trout stacked under them, blue-green runs over chunk rock
  chunkrock:{
  far:function(u){return -36*hump(u,200,150)+46*hump(u,480,120)-46*hump(u,820,200)+46*hump(u,1220,140)},
  near:function(u){return -40*hump(u,200,150)+34*hump(u,480,130)-46*hump(u,820,210)+36*hump(u,1220,140)},
  mid:function(u){return .50-.12*hump(u,200,140)+.12*hump(u,480,120)-.16*hump(u,810,210)+.13*hump(u,1210,130)},
  rocks:[[450,290,16],[476,314,12],[500,340,18],[526,318,10],[1120,290,15],[1150,316,20],[1176,290,11]],snags:[[640,232,13],[660,254,12],[1004,214,13]],
  pool:[830,218,180,54,.72],bars:[[1,860,190,.18]],peat:[590,1090],falls:[[482,262,370,.16]],
  big:[[330,-1,60,1.3,'sycamore'],[1190,-1,58,1.25,'oak'],[400,1,72,1.25,'oak']],path:820,grove:0,bluff:[0,0],woods:function(u,far){return far?1:u<560||u>1070?.9:.02},wood:function(u,far,q){return q<.5?'sycamore':q<.9?'oak':'poplar'}},
  // down at Vida Slab, a concrete ford you drive across when the creek lets you: a scoured hole below it and a gravel bar where people pull off
  vida:{
  far:function(u){return 10*hump(u,200,180)-40*hump(u,520,170)+34*hump(u,820,120)-30*hump(u,1080,160)+20*hump(u,1340,110)},
  near:function(u){return -12*hump(u,200,180)+30*hump(u,500,170)-46*hump(u,840,160)+20*hump(u,1090,160)-16*hump(u,1340,110)},
  mid:function(u){return .50-.12*hump(u,520,170)+.12*hump(u,810,120)-.12*hump(u,1080,160)},
  rocks:[[780,300,13],[804,324,10],[1230,320,15]],
  pool:[520,268,190,64,.74],pool2:[1040,250,120,46,.56],bars:[[1,860,170,.22]],road:[210,42],falls:[[792,268,376,-.18]],
  big:[[420,-1,64,1.3,'sycamore'],[1240,-1,58,1.25,'sycamore'],[400,1,96,1.3,'sycamore']],path:840,grove:0,bluff:[0,0],woods:function(u,far){return u<290?0:far?.95:u<560||u>1090?.8:.02},wood:function(u,far,q){return q<.55?'sycamore':q<.9?'oak':'cedar'}},
  // and the long riffle bends below, from descriptions: gravel bars swapping sides, cedars and a few pines on the dry side, a trickle of spring water greening up one bank
  cedarbar:{
  far:function(u){return 46*hump(u,150,130)-50*hump(u,420,150)+52*hump(u,690,110)-56*hump(u,940,160)+46*hump(u,1260,130)},
  near:function(u){return 36*hump(u,150,130)-56*hump(u,420,150)+40*hump(u,690,120)-60*hump(u,940,170)+36*hump(u,1260,130)},
  mid:function(u){return .50+.13*hump(u,150,120)-.15*hump(u,420,140)+.14*hump(u,690,110)-.17*hump(u,930,160)+.13*hump(u,1250,120)},
  rocks:[[560,300,13],[584,324,9],[1110,300,14]],
  pool:[910,210,160,50,.70],pool2:[440,220,100,42,.58],bars:[[1,940,160,.24],[-1,700,110,.20],[1,420,120,.18]],seep:[1150,60],falls:[[572,276,384,.16]],
  big:[[300,-1,60,1.25,'sycamore'],[1140,1,72,1.25,'oak']],path:850,grove:0,bluff:[0,0],woods:function(u,far){return far?u>1060&&u<1230?.2:.95:u<580||u>1110?.8:.02},wood:function(u,far,q){return q<.42?'cedar':q<.62?'pine':q<.85?'oak':'sycamore'}},
  // the South Fork Kern up in its meadows, from a photo: hardly wider than a cast, dark and slow, folded back and forth through rust-colored sedge with a granite dome behind
  sedgeslough:{
  far:function(u){return 46+60*hump(u,170,140)-74*hump(u,440,150)+66*hump(u,700,110)-78*hump(u,950,160)+60*hump(u,1240,130)},
  near:function(u){return -52+58*hump(u,170,140)-64*hump(u,440,150)+58*hump(u,700,120)-72*hump(u,950,170)+54*hump(u,1240,130)},
  mid:function(u){return .50+.13*hump(u,170,130)-.15*hump(u,440,140)+.13*hump(u,690,110)-.17*hump(u,940,160)+.13*hump(u,1230,120)},
  rocks:[],pool:[930,250,170,56,.72],pool2:[450,256,110,46,.60],bars:[[1,950,130,.12],[-1,700,90,.08]],under:[840,1080],ponds:[[640,62,74,15],[1180,70,54,12]],
  giants:[[-1,150,120,74,'round'],[-1,246,150,58,'round'],[-1,74,96,50,'round']],
  big:[],path:850,grove:0,bluff:[0,0],willows:[[1,60,330]],woods:function(){return 0}},
  // Monache Meadows, from photos: miles of dry grass and sage, a sandy two-track that goes down into the river on one side and comes out on the other. ford: [u, half width]
  sandford:{
  far:function(u){return 14*hump(u,250,120)-46*hump(u,800,290)+30*hump(u,1320,130)},
  near:function(u){return 22*hump(u,250,130)+34*hump(u,740,300)-52*hump(u,1270,170)},
  mid:function(u){return .50-.17*hump(u,800,310)+.09*hump(u,1290,150)},
  rocks:[[420,330,12],[446,350,8],[1140,290,15],[1166,312,10]],
  pool:[800,250,220,64,.62],bars:[[1,1270,200,.24],[-1,1330,90,.10]],ford:[232,38],under:[640,980],
  big:[],path:840,grove:0,bluff:[0,0],willows:[[-1,330,560],[1,1120,1390],[-1,1040,1260]],woods:function(){return 0}},
  // the wall that keeps the browns out of the goldens' water, from photos: rock and concrete bank to bank, the river sheeting over the low part of it into a pool of
  // tea-gold water with rust-colored boulders round it. barrier: [u, thickness, notch from v, to v]
  barrier:{
  far:function(u){return -8*hump(u,120,130)+44*hump(u,214,90)-34*hump(u,520,190)+44*hump(u,820,120)-30*hump(u,1060,160)+36*hump(u,1340,110)},
  near:function(u){return 10*hump(u,120,130)-56*hump(u,214,90)+20*hump(u,520,190)-40*hump(u,830,150)+16*hump(u,1070,160)-34*hump(u,1340,110)},
  mid:function(u){return .50+.04*hump(u,500,180)+.08*hump(u,820,120)-.12*hump(u,1060,160)},
  rocks:[[286,268,17],[300,420,20],[322,300,11],[760,280,24],[786,306,14],[806,392,20],[838,366,12],[1210,300,22],[1238,326,12],[1260,400,18]],
  pool:[500,300,200,84,.80],pool2:[1050,266,130,54,.58],bars:[[1,840,150,.14]],barrier:[214,46,286,404],falls:[[248,286,404,0],[770,318,382,.14]],
  giants:[[-1,300,40,50,'block'],[1,270,44,54,'block'],[-1,120,44,46,'slab'],[1,120,46,48,'slab'],[-1,770,40,48,'block'],[1,1260,46,52,'block'],[-1,1230,36,42,'slab']],
  big:[[410,-1,74,1.3,'ponderosa'],[1130,-1,70,1.25,'ponderosa'],[430,1,84,1.25,'ponderosa']],path:850,grove:0,bluff:[0,0],willows:[[-1,560,720],[1,1080,1200]],
  woods:function(u,far){return far?.8:u<560||u>1090?.7:.02},wood:function(u,far,q){return q<.8?'ponderosa':'juniper'}},
  // below the meadows it goes to work on the granite, from accounts: pale slabs worn smooth, boulders the size of cars, a green slot of a pool under each drop
  slabgorge:{
  far:function(u){return 40*hump(u,190,130)-30*hump(u,440,140)+48*hump(u,650,100)-36*hump(u,890,180)+46*hump(u,1210,130)},
  near:function(u){return -42*hump(u,190,130)+18*hump(u,440,140)-34*hump(u,650,110)+14*hump(u,900,180)-44*hump(u,1210,130)},
  mid:function(u){return .50-.11*hump(u,440,140)+.09*hump(u,650,100)-.13*hump(u,880,180)+.10*hump(u,1200,140)},
  rocks:[[180,290,24],[208,318,14],[216,384,28],[330,270,18],[600,304,26],[628,330,15],[640,390,30],[676,368,14],[1130,300,20],[1160,384,30],[1190,340,22],[1212,310,13]],
  pool:[880,276,176,64,.70],pool2:[440,284,100,54,.60],bars:[[1,870,150,.10]],rapid:[130,300],falls:[[634,274,412,-.10],[1176,280,404,.10]],
  giants:[[-1,190,50,84,'slab'],[1,200,56,78,'slab'],[-1,60,60,70,'slab'],[-1,640,54,90,'slab'],[-1,760,92,66,'round'],[1,640,44,60,'slab'],[-1,1200,60,96,'slab'],[1,1230,58,80,'slab'],[-1,1340,84,70,'round'],[-1,980,120,56,'round'],[1,400,80,44,'round']],
  big:[[340,-1,70,1.25,'ponderosa'],[1080,-1,66,1.2,'juniper'],[330,1,84,1.2,'ponderosa']],path:850,grove:0,bluff:[0,0],woods:function(u,far){return far?.55:u<560||u>1080?.5:0},wood:function(u,far,q){return q<.6?'ponderosa':'juniper'}},
  // the West Fork Black in its high meadow, from photos: grass right to the lip of the water, oxeye daisies by the acre, riffles, an old wire fence wandering through.
  // fence: where it runs, u by v
  daisies:{
  far:function(u){return -26*hump(u,190,160)+34*hump(u,470,130)-40*hump(u,780,200)+36*hump(u,1080,110)-24*hump(u,1310,120)},
  near:function(u){return -34*hump(u,190,160)+30*hump(u,470,130)-34*hump(u,780,210)+34*hump(u,1080,120)-22*hump(u,1310,120)},
  mid:function(u){return .50-.12*hump(u,190,150)+.11*hump(u,470,120)-.16*hump(u,780,200)+.12*hump(u,1070,110)},
  rocks:[[430,330,9],[452,350,7],[1020,316,10],[1046,340,8]],
  pool:[790,274,190,48,.62],bars:[],under:[640,930],falls:[[442,300,410,.18]],fence:[[-20,560],[200,540],[420,556],[660,524],[900,548],[1130,520],[1420,544]],
  big:[],path:830,grove:0,bluff:[0,0],willows:[[-1,40,330],[-1,980,1390]],woods:function(){return 0}},
  // where the meadow pinches out, from a photo: one long quick run flecked white, tall dark spruce, a steep green slope coming down to it
  sprucerun:{
  far:function(u){return 24*hump(u,200,180)-22*hump(u,560,160)+26*hump(u,790,110)-28*hump(u,1010,150)+26*hump(u,1320,120)},
  near:function(u){return 14*hump(u,200,180)-26*hump(u,560,170)+16*hump(u,790,120)-30*hump(u,1010,160)+18*hump(u,1320,120)},
  mid:function(u){return .50+.10*hump(u,200,170)-.12*hump(u,560,150)+.10*hump(u,780,100)-.14*hump(u,1000,150)},
  rocks:[[250,330,12],[280,360,9],[386,320,11],[470,376,13],[700,316,14],[724,340,9],[744,378,12],[900,372,10],[1130,316,13],[1156,340,9],[1240,366,12]],
  pool:[990,282,130,42,.60],pool2:[560,284,120,40,.54],bars:[[1,1000,130,.12]],falls:[[266,306,420,.14],[724,300,410,-.16],[1146,298,410,.14]],
  big:[[420,-1,56,1.35,'spruce'],[840,-1,60,1.4,'spruce'],[1240,-1,58,1.3,'spruce'],[380,1,74,1.3,'spruce'],[1190,1,70,1.3,'spruce']],path:840,grove:0,bluff:[0,0],
  woods:function(u,far){return far?.62:u<580||u>1090?.8:.02},wood:function(u,far,q){return q<.86?'spruce':'aspen'}},
  // the canyon the big fire went through, from a photo: gray poles standing up both sides, grass and young aspen coming in under them, dark lava rock
  blackcanyon:{
  far:function(u){return 34*hump(u,210,140)-36*hump(u,470,150)+38*hump(u,700,100)-42*hump(u,930,170)+36*hump(u,1250,130)},
  near:function(u){return 24*hump(u,210,140)-30*hump(u,470,150)+26*hump(u,700,110)-34*hump(u,930,180)+24*hump(u,1250,130)},
  mid:function(u){return .50+.11*hump(u,210,130)-.13*hump(u,470,140)+.11*hump(u,690,100)-.16*hump(u,920,170)+.11*hump(u,1240,120)},
  rocks:[[300,330,14],[326,356,9],[640,326,16],[668,350,12],[690,384,14],[1130,316,15],[1156,344,10]],snags:[[560,262,10],[584,276,9]],
  pool:[910,264,160,46,.70],pool2:[470,268,90,38,.54],bars:[[1,930,150,.14]],falls:[[656,306,420,-.18]],talus:[1080,1470],
  giants:[[-1,330,30,46,'block'],[-1,690,30,40,'block'],[1,250,36,44,'block'],[-1,1160,44,54,'block'],[-1,1290,60,62,'block'],[1,1210,38,40,'block']],
  big:[],path:850,grove:0,bluff:[0,0],woods:function(u,far){return far?1:u<580||u>1090?.8:.03},wood:function(u,far,q){return q<.72?'burnt':'aspen'}},
  // and the long slow pool below, from a survey and photos: a hundred yards without a riffle, ponderosas standing apart in dry grass, orange needles drifted under them
  needleflat:{
  far:function(u){return 26*hump(u,170,150)-34*hump(u,740,330)+34*hump(u,1310,120)},
  near:function(u){return 18*hump(u,170,150)+14*hump(u,720,330)-34*hump(u,1310,130)},
  mid:function(u){return .50+.10*hump(u,170,140)-.12*hump(u,740,340)+.11*hump(u,1300,120)},
  rocks:[[262,330,12],[288,352,9],[1190,320,13],[1216,346,9]],snags:[[1010,246,10]],
  pool:[730,292,290,62,.78],bars:[],under:[520,860],falls:[[274,304,412,.16]],
  big:[[470,-1,70,1.35,'ponderosa'],[930,-1,62,1.3,'ponderosa'],[1130,1,74,1.35,'ponderosa'],[430,1,80,1.3,'ponderosa']],path:830,grove:0,bluff:[0,0],willows:[[-1,1040,1240]],
  woods:function(u,far){return far?.55:u<570||u>1080?.5:.02},wood:function(u,far,q){return q<.9?'ponderosa':'aspen'}},
  // Willow Creek in the Gila, from photos: it has cut in under a big pine and left the roots hanging out of a red dirt bank, gold cobble in the shallows across from it
  pineroots:{
  far:function(u){return 34*hump(u,190,140)-34*hump(u,430,130)+38*hump(u,650,90)-46*hump(u,900,170)+36*hump(u,1240,130)},
  near:function(u){return 24*hump(u,190,140)-26*hump(u,430,140)+22*hump(u,650,100)-48*hump(u,900,180)+26*hump(u,1240,130)},
  mid:function(u){return .50+.12*hump(u,190,130)-.12*hump(u,430,130)+.12*hump(u,640,90)-.17*hump(u,890,170)+.12*hump(u,1230,120)},
  rocks:[[330,330,12],[352,352,8],[620,330,14],[642,356,10],[1100,316,12],[1128,338,9]],snags:[[1010,258,9]],
  pool:[880,264,160,40,.72],pool2:[430,272,80,34,.52],bars:[[1,900,190,.28]],peat:[720,1090],falls:[[612,308,412,-.18]],
  big:[[866,-1,46,1.45,'ponderosa'],[350,-1,58,1.3,'ponderosa'],[1180,-1,56,1.25,'ponderosa'],[400,1,72,1.3,'ponderosa']],path:850,grove:0,bluff:[0,0],woods:function(u,far){return far?.75:u<590||u>1090?.7:.02},wood:function(u,far,q){return q<.8?'ponderosa':'spruce'}},
  // the meadow above the cabin, from a survey of the creek: springs come up in the grass and run down to it, aspens round the edge, the trail stepping across on rocks
  springmeadow:{
  far:function(u){return -30*hump(u,200,150)+34*hump(u,470,120)-40*hump(u,740,170)+36*hump(u,1020,110)-28*hump(u,1270,130)},
  near:function(u){return -30*hump(u,200,150)+26*hump(u,470,130)-38*hump(u,740,180)+28*hump(u,1020,120)-24*hump(u,1270,130)},
  mid:function(u){return .50-.12*hump(u,200,140)+.12*hump(u,470,110)-.16*hump(u,740,170)+.13*hump(u,1010,110)-.10*hump(u,1270,120)},
  rocks:[[450,326,10],[470,348,8],[1000,320,10],[1024,344,8]],
  pool:[740,266,160,40,.66],bars:[],under:[620,880],seep:[1060,40],springs:[[330,70]],falls:[[460,300,404,.16]],
  big:[[180,-1,120,1.3,'aspen'],[1290,1,70,1.2,'ponderosa']],path:830,grove:0,bluff:[0,0],willows:[[-1,40,200],[1,60,300],[1,1090,1300]],woods:function(u,far){return far?u<230||u>1220?.8:0:u<330?.4:0},wood:function(u,far,q){return q<.65?'aspen':'ponderosa'}},
  // what the floods did after the fire, from photos: gray and pink gravel spread bank to bank, silver logs stacked where they stopped, black poles and young aspen above it
  floodwood:{
  far:function(u){return 30*hump(u,170,140)-34*hump(u,430,140)-20*hump(u,800,220)+40*hump(u,1150,130)},
  near:function(u){return 22*hump(u,170,140)-20*hump(u,430,140)+34*hump(u,800,230)-34*hump(u,1190,140)},
  mid:function(u){return .50+.11*hump(u,170,130)-.10*hump(u,430,130)-.10*hump(u,850,200)-.05*hump(u,1190,130)},
  isle:[590,366,120,18],turf:0,rocks:[[300,336,13],[324,360,9],[1080,320,13],[1106,346,10]],snags:[[484,356,12],[506,372,12]],
  pool:[850,290,150,46,.68],bars:[[-1,520,170,.22],[1,1190,170,.26],[1,360,110,.14]],falls:[[312,308,416,.16]],
  heap:[[494,356,.36,170,12],[504,378,-.10,150,11],[486,366,.92,120,9],[520,360,-.46,110,8],[532,384,.22,96,7],[476,350,.10,90,6]],
  big:[],path:850,grove:0,bluff:[0,0],woods:function(u,far){return far?u>360&&u<690?.25:.95:u<440||u>1080?.7:0},wood:function(u,far,q){return q<.7?'burnt':'aspen'}},
  // down where it squeezes through pink volcanic rock on its way to Gilita Creek, from accounts of the canyon: short walls, ledges across the bottom, a pool under each
  pinkbox:{
  far:function(u){return 34*hump(u,200,140)-24*hump(u,450,130)+40*hump(u,680,100)-32*hump(u,920,160)+38*hump(u,1240,130)},
  near:function(u){return -28*hump(u,200,140)+20*hump(u,450,130)-26*hump(u,680,110)+20*hump(u,920,170)-30*hump(u,1240,130)},
  mid:function(u){return .50-.10*hump(u,450,130)+.09*hump(u,670,100)-.13*hump(u,910,170)+.09*hump(u,1230,130)},
  rocks:[[250,330,13],[274,352,10],[266,390,13],[640,336,14],[664,360,10],[652,396,14],[1130,326,13],[1152,350,10],[1140,386,15]],
  pool:[900,290,150,48,.74],pool2:[450,296,90,40,.60],bars:[[1,890,110,.10]],wall:[380,1240],falls:[[262,304,410,.06],[656,312,410,-.06],[1142,304,410,.08]],
  giants:[[1,230,40,44,'block'],[1,650,36,40,'block'],[1,1180,42,46,'block'],[-1,1320,44,46,'block']],
  big:[[290,-1,64,1.3,'ponderosa'],[400,1,78,1.25,'ponderosa'],[1290,1,60,1.2,'spruce']],path:850,grove:0,bluff:[0,0],woods:function(u,far){return far?u<350||u>1270?.8:0:u<560||u>1070?.7:.02},wood:function(u,far,q){return q<.55?'ponderosa':q<.85?'spruce':'burnt'}},
  // Herman Gulch where it opens out, from accounts: little meadows between the trees and snowmelt running down through all of it in threads. springs: where they start
  rills:{
  far:function(u){return -26*hump(u,160,130)+36*hump(u,390,110)-40*hump(u,640,150)+38*hump(u,880,100)-38*hump(u,1110,140)+30*hump(u,1350,100)},
  near:function(u){return -24*hump(u,160,130)+30*hump(u,390,120)-36*hump(u,640,160)+30*hump(u,880,110)-36*hump(u,1110,150)+26*hump(u,1350,100)},
  mid:function(u){return .50-.12*hump(u,160,120)+.13*hump(u,390,100)-.16*hump(u,640,140)+.14*hump(u,870,100)-.15*hump(u,1100,130)},
  rocks:[[370,330,11],[392,352,8],[860,326,12],[884,350,9],[1290,330,11]],
  pool:[640,270,130,38,.66],pool2:[1100,268,110,36,.56],bars:[[1,640,110,.12],[-1,390,80,.12]],under:[540,760],springs:[[236,40],[500,90],[960,60],[1200,30]],falls:[[380,302,410,.18],[872,300,408,-.18]],
  giants:[[-1,820,50,34,'round'],[1,330,38,32,'round']],
  big:[[60,-1,80,1.2,'spruce'],[1330,1,56,1.15,'spruce']],path:830,grove:0,bluff:[0,0],willows:[[-1,300,420],[1,900,1060],[-1,1240,1390],[1,40,240]],woods:function(u,far){return far?u<140||u>1290?.7:.16:u<260||u>1240?.7:0}},
  // below an avalanche chute, from accounts of two of them a mile in: every spruce in its way snapped off and laid down pointing the same way, flowers where the shade was.
  // slide: [from u, to u]
  slidepath:{
  far:function(u){return 34*hump(u,190,140)-28*hump(u,440,130)+36*hump(u,680,100)-36*hump(u,930,160)+34*hump(u,1250,130)},
  near:function(u){return 26*hump(u,190,140)-24*hump(u,440,140)+22*hump(u,680,110)-32*hump(u,930,170)+24*hump(u,1250,130)},
  mid:function(u){return .50+.12*hump(u,190,130)-.12*hump(u,440,130)+.12*hump(u,670,90)-.15*hump(u,920,160)+.12*hump(u,1240,120)},
  rocks:[[300,330,15],[326,356,10],[640,326,16],[664,352,11],[654,386,14],[1120,324,16],[1146,350,11],[1156,384,13]],snags:[[800,262,9]],
  pool:[920,272,140,40,.64],pool2:[440,276,80,34,.50],bars:[[1,930,130,.13]],slide:[690,1080],falls:[[312,304,412,.16],[652,300,412,-.12],[1134,300,412,.12]],
  giants:[[-1,250,30,40,'round'],[-1,1200,36,44,'round'],[1,1190,36,36,'round'],[1,300,40,34,'round']],
  big:[[560,-1,54,1.25,'spruce'],[1240,-1,60,1.25,'spruce'],[420,1,60,1.2,'spruce']],path:850,grove:0,bluff:[0,0],woods:function(u,far){return u>660&&u<1110?0:far?1:u<570?.9:.8}},
  // the steep part beside the start of the trail, from accounts: it comes down in one little waterfall after another through dark trees and tan boulders
  stairs:{
  far:function(u){return 30*hump(u,180,110)-22*hump(u,380,100)+34*hump(u,560,80)-30*hump(u,770,120)+36*hump(u,980,80)-20*hump(u,1150,100)+30*hump(u,1330,90)},
  near:function(u){return -26*hump(u,180,110)+20*hump(u,380,110)-24*hump(u,560,90)+20*hump(u,770,130)-26*hump(u,980,90)+18*hump(u,1150,100)-22*hump(u,1330,90)},
  mid:function(u){return .50-.09*hump(u,380,100)+.08*hump(u,560,80)-.12*hump(u,770,130)+.08*hump(u,980,80)-.08*hump(u,1150,90)},
  rocks:[[190,336,16],[214,362,11],[204,392,16],[540,330,17],[566,358,12],[554,392,18],[950,330,17],[974,360,12],[962,394,18],[1290,334,16],[1312,362,12],[1300,394,16]],
  pool:[770,300,120,46,.70],pool2:[380,300,90,40,.58],bars:[],falls:[[206,306,408,.04],[558,310,408,-.04],[966,310,408,.04],[1304,306,408,-.04]],
  giants:[[-1,150,34,50,'round'],[-1,540,30,52,'round'],[1,560,36,48,'block'],[-1,960,34,56,'round'],[1,980,38,50,'round'],[1,190,40,46,'round'],[-1,1290,40,50,'block'],[1,1310,40,46,'round'],[-1,660,84,40,'round']],
  big:[[420,-1,50,1.3,'spruce'],[820,-1,52,1.35,'spruce'],[1130,-1,54,1.3,'spruce'],[400,1,58,1.3,'spruce'],[1120,1,60,1.3,'spruce']],path:820,grove:0,bluff:[0,0],woods:function(u,far){return far?1:u<600||u>1040?1:.03}},
  // up above the trees below Herman Lake, from accounts and a photo: tan rubble off the ridge, mats of willow, snow that hangs on into July
  timberline:{
  far:function(u){return -30*hump(u,200,150)+34*hump(u,460,110)-36*hump(u,760,190)+34*hump(u,1090,110)-22*hump(u,1320,110)},
  near:function(u){return -28*hump(u,200,150)+28*hump(u,460,120)-34*hump(u,760,200)+28*hump(u,1090,120)-20*hump(u,1320,110)},
  mid:function(u){return .50-.12*hump(u,200,140)+.12*hump(u,460,110)-.16*hump(u,760,190)+.12*hump(u,1080,110)},
  rocks:[[430,328,14],[456,352,10],[1060,322,14],[1084,348,10]],
  pool:[760,266,180,40,.62],bars:[[1,770,150,.13]],talus:[-200,560],melt:[[640,60,62],[900,34,48],[1230,70,56]],falls:[[442,300,410,.18],[1072,298,410,.16]],
  giants:[[-1,470,36,44,'round'],[-1,300,60,56,'block'],[1,1130,40,42,'round'],[-1,1050,44,40,'round'],[1,280,40,38,'block']],
  big:[],path:830,grove:0,bluff:[0,0],willows:[[-1,600,980],[-1,1130,1390],[1,40,420],[1,980,1390]],woods:function(){return 0}},
  // Eagle Creek below the lake, from descriptions of these streams: trees that came down before anyone was here to see it, moss a foot deep on them, tea-dark water sliding under
  bigwood:{
  far:function(u){return 36*hump(u,180,150)-40*hump(u,480,170)+40*hump(u,740,110)-36*hump(u,980,160)+36*hump(u,1290,120)},
  near:function(u){return 24*hump(u,180,150)-36*hump(u,480,170)+26*hump(u,740,120)-34*hump(u,980,170)+30*hump(u,1290,120)},
  mid:function(u){return .50+.10*hump(u,180,140)-.14*hump(u,480,160)+.11*hump(u,730,110)-.15*hump(u,970,160)+.10*hump(u,1280,120)},
  rocks:[[706,350,16],[730,376,11],[1180,330,14]],snags:[[330,262,14],[352,296,13],[372,326,12],[1074,250,12]],
  pool:[960,280,150,60,.80],pool2:[500,270,120,54,.72],bars:[[1,960,150,.14],[-1,740,90,.12]],falls:[[716,320,430,.14]],
  heap:[[330,250,1.02,250,22],[360,292,.20,150,12],[344,270,1.44,130,10],[384,322,-.30,120,9],[372,300,.62,110,8]],
  big:[[620,-1,60,1.35,'sitka'],[1160,-1,58,1.4,'sitka'],[410,1,80,1.35,'sitka']],path:850,grove:0,bluff:[0,0],woods:function(u,far){return far?1:u<600||u>1090?1:.04},wood:function(u,far,q){return q<.5?'sitka':q<.85?'whemlock':'cedar'}},
  // from a photo: a long bar of fine gravel on your side, thin brown water sliding off it, and the deep run tight against tall spruce with a skirt of bright grass
  gravelbar:{
  far:function(u){return -26*hump(u,260,190)+16*hump(u,560,140)-34*hump(u,900,250)+22*hump(u,1300,120)},
  near:function(u){return 18*hump(u,120,130)-58*hump(u,650,330)+14*hump(u,1240,170)},
  mid:function(u){return .40-.10*hump(u,300,190)+.05*hump(u,570,120)-.13*hump(u,900,230)+.07*hump(u,1290,120)},
  rocks:[[350,262,12],[1150,286,15],[1176,308,9]],
  pool:[890,252,210,54,.76],pool2:[300,262,120,44,.60],bars:[[1,660,380,.36]],
  big:[[470,-1,62,1.3,'sitka'],[1010,-1,64,1.35,'sitka']],path:820,grove:0,bluff:[0,0],woods:function(u,far){return far?1:u<230||u>1130?.9:.02},wood:function(u,far,q){return q<.72?'sitka':q<.92?'whemlock':'redalder'}},
  // a short steep reach in the old hemlocks: green boulders, dark drops between them, and from a photo, berry bushes down a steep bank to a block of rock furred with moss
  mossdrops:{
  far:function(u){return 34*hump(u,220,130)-26*hump(u,470,140)+42*hump(u,680,90)-34*hump(u,920,160)+40*hump(u,1220,120)},
  near:function(u){return -36*hump(u,220,130)+16*hump(u,470,140)-32*hump(u,680,100)+16*hump(u,920,170)-38*hump(u,1220,120)},
  mid:function(u){return .50-.10*hump(u,470,140)+.09*hump(u,670,90)-.13*hump(u,910,160)+.09*hump(u,1210,120)},
  rocks:[[210,300,24],[238,332,15],[226,396,26],[640,310,24],[668,340,15],[656,400,26],[320,300,14],[1150,306,22],[1178,338,14],[1166,396,26],[780,410,15]],
  pool:[910,296,160,62,.78],pool2:[470,300,100,54,.66],bars:[[1,880,130,.09]],falls:[[226,270,430,.06],[656,280,430,-.08],[1166,274,424,.08]],
  giants:[[-1,200,40,56,'round'],[-1,652,16,66,'block'],[1,660,42,54,'round'],[-1,1160,44,60,'round'],[1,1190,46,54,'round'],[1,240,44,50,'round']],
  big:[[420,-1,62,1.35,'whemlock'],[1010,-1,60,1.35,'cedar'],[420,1,82,1.35,'whemlock']],path:850,grove:0,bluff:[0,0],woods:function(u,far){return far?1:u<590||u>1090?1:.04},wood:function(u,far,q){return q<.6?'whemlock':'cedar'}},
  // and the last of it before the salt, from accounts of the island's streams: tide flats, sedge and rye grass, rockweed on the cobble, silver drift logs the storms left
  tideflat:{
  far:function(u){return -24*hump(u,210,190)+44*hump(u,520,150)-46*hump(u,860,230)+30*hump(u,1270,150)},
  near:function(u){return 24*hump(u,210,200)-40*hump(u,540,170)-20*hump(u,860,230)+34*hump(u,1280,160)},
  mid:function(u){return .50-.09*hump(u,210,180)+.10*hump(u,520,140)-.15*hump(u,850,230)+.10*hump(u,1260,150)},
  rocks:[[420,330,11],[1130,340,13],[1156,362,9]],
  pool:[840,290,220,66,.70],bars:[[1,860,230,.30],[-1,500,170,.24],[1,520,120,.12]],ponds:[[230,84,46,24],[1130,66,58,27]],
  big:[],path:850,grove:0,bluff:[0,0],woods:function(){return 0}},
  // the Firehole at Muleshoe Bend, from accounts: it swings hard against a bluff the color of chalk, where the old lake bed is still sliding into it, with weed beds
  // through the middle and grass on your side. sand: [from u, to u] of the bluff
  muleshoe:{
  far:function(u){return 72*hump(u,190,190)-52*hump(u,820,260)+44*hump(u,1340,130)},
  near:function(u){return 34*hump(u,200,180)-84*hump(u,820,250)+34*hump(u,1340,130)},
  mid:function(u){return .50+.15*hump(u,210,190)-.18*hump(u,820,270)+.12*hump(u,1320,130)},
  rocks:[[372,318,12],[396,336,8],[1150,272,13]],
  pool:[800,214,240,66,.58],bars:[],sand:[520,1470],
  big:[[1270,1,74,1.25,'lodgepole'],[330,1,84,1.2,'lodgepole']],path:830,grove:0,bluff:[0,0],willows:[],woods:function(){return 0}},
  // below the bridge at Ojo Caliente, from accounts: the lava comes up through the bottom in flat cracked shelves, and the river goes over and between them in slots
  lavaledge:{
  far:function(u){return -20*hump(u,170,170)+34*hump(u,560,110)-30*hump(u,820,180)+34*hump(u,1140,120)},
  near:function(u){return 12*hump(u,170,170)-34*hump(u,560,120)+18*hump(u,820,180)-30*hump(u,1150,130)},
  mid:function(u){return .50+.10*hump(u,560,130)-.14*hump(u,800,180)+.12*hump(u,1140,140)},
  rocks:[[486,262,24],[520,338,30],[556,372,17],[590,268,15],[1052,300,28],[1088,364,24],[1118,268,16],[250,300,20],[286,322,12]],
  pool:[790,250,190,66,.66],bars:[],falls:[[556,232,410,.16],[1092,246,420,-.12]],floors:[[150,410],[470,640],[970,1290]],
  big:[[380,-1,66,1.25,'lodgepole'],[1220,-1,56,1.25,'lodgepole'],[1200,1,70,1.2,'lodgepole']],path:830,grove:0,bluff:[0,0],willows:[],woods:function(){return 0}},
  // the Broads, from a photo of the meadow water: wide and even, bright grass to the edge, silver logs from the last fire lying every which way, timber behind
  broads:{
  far:function(u){return 24*hump(u,240,230)-30*hump(u,780,260)+18*hump(u,1300,180)},
  near:function(u){return -22*hump(u,250,210)+22*hump(u,800,280)-20*hump(u,1300,170)},
  mid:function(u){return .48-.10*hump(u,800,320)+.08*hump(u,1260,190)},
  snags:[[318,384,14],[344,374,13],[1062,214,12]],rocks:[[596,344,9]],
  pool:[790,250,260,76,.50],bars:[],under:[560,1010],
  big:[],path:810,grove:0,bluff:[0,0],willows:[],woods:function(){return 0}},
  // Firehole Canyon, from accounts: brown rhyolite walls, one drop after another, and an island about big enough for the one pine that lives on it
  firecanyon:{
  far:function(u){return 24*hump(u,120,140)-28*hump(u,400,150)+38*hump(u,640,110)-28*hump(u,850,160)+34*hump(u,1190,150)},
  near:function(u){return -28*hump(u,190,150)+14*hump(u,440,160)-30*hump(u,640,120)+18*hump(u,850,170)-32*hump(u,1190,160)},
  mid:function(u){return .50+.10*hump(u,420,150)-.14*hump(u,820,180)+.10*hump(u,1190,150)},
  isle:[1090,300,72,27],turf:1,
  rocks:[[180,300,28],[214,326,15],[300,250,24],[330,380,30],[366,400,14],[470,300,22],[590,260,28],[614,360,32],[646,384,14],[1010,320,17],[1270,300,26],[1300,372,22],[1330,392,11]],
  pool:[800,256,160,64,.70],bars:[[1,840,130,.12]],falls:[[610,232,390,.12],[250,236,400,-.10],[1230,240,380,.10]],rapid:[180,600],wall:[-60,1470],
  giants:[[1,560,44,50,'block'],[1,1230,50,56,'block'],[1,160,48,50,'block'],[1,360,60,38,'block']],
  big:[[430,1,82,1.3,'lodgepole']],path:830,grove:0,bluff:[0,0],willows:[],woods:function(){return 0}},
  // up the Thorofare from where it braids, beaver country: one dark slow channel through willows up to your hat, and ponds off both sides of it
  lodges:{
  far:function(u){return 40*hump(u,140,140)-44*hump(u,430,150)+44*hump(u,690,120)-46*hump(u,940,160)+36*hump(u,1290,140)},
  near:function(u){return 30*hump(u,140,140)-56*hump(u,430,150)+34*hump(u,690,130)-46*hump(u,940,160)+20*hump(u,1290,140)},
  mid:function(u){return .50+.12*hump(u,140,130)-.14*hump(u,430,140)+.14*hump(u,690,120)-.15*hump(u,930,150)},
  rocks:[],snags:[[596,404,12],[618,398,12]],
  pool:[900,232,170,60,.68],pool2:[660,396,130,46,.56],bars:[[1,960,130,.11]],under:[760,1060],ponds:[[270,58,112,25],[1010,44,96,17],[1260,92,72,20]],nearpond:[1180,560,130,20],
  big:[],path:840,grove:0,bluff:[0,0],willows:[[-1,20,340],[-1,560,800],[-1,1060,1390],[1,20,560],[1,1070,1390]],woods:function(){return 0}},
  // the old burn: it went through in 1988 and the trunks are still up, silver now, with young pines at their feet, fireweed, and a jam where the river has been collecting them
  oldburn:{
  far:function(u){return -26*hump(u,160,160)+52*hump(u,500,120)-40*hump(u,820,200)+36*hump(u,1250,150)},
  near:function(u){return 24*hump(u,180,170)-58*hump(u,520,130)+16*hump(u,830,200)-28*hump(u,1260,150)},
  mid:function(u){return .50+.10*hump(u,180,170)+.06*hump(u,520,130)-.15*hump(u,810,200)+.10*hump(u,1250,150)},
  rocks:[[1080,300,15],[1106,318,9],[262,330,14]],snags:[[560,408,15],[588,396,14],[616,400,12]],
  pool:[790,248,190,66,.66],bars:[[1,880,170,.18],[-1,200,150,.20]],
  heap:[[542,432,-.46,176,15],[572,420,-.10,150,13],[600,428,-.80,136,12],[530,420,.14,128,11],[622,414,-.30,116,9],[588,398,.38,92,7],[640,424,.20,80,6]],
  big:[],path:840,grove:0,bluff:[0,0],willows:[[1,60,360],[-1,960,1080]],woods:function(){return 0}},
  // under Hawks Rest, from accounts: a brown cliff dropping to a big deep run, and the packers' log bridge, wide enough for a string of mules
  hawksrest:{
  far:function(u){return 20*hump(u,170,170)+26*smooth(360,620,u)-22*hump(u,880,200)+18*hump(u,1300,140)},
  near:function(u){return -30*hump(u,200,150)+16*hump(u,560,180)-24*hump(u,900,200)+16*hump(u,1300,140)},
  mid:function(u){return .50-.15*hump(u,800,300)+.08*hump(u,1290,150)},
  rocks:[[420,352,18],[446,374,10],[498,248,24],[528,270,12],[1130,346,26],[1164,366,13],[1250,262,20]],
  pool:[770,258,240,72,.72],bars:[[1,880,200,.17]],wall:[400,1470],plank:[214,34],rails:1,
  giants:[[1,1190,46,42,'block'],[1,470,50,40,'block']],
  big:[[60,-1,64,1.3,'spruce'],[352,1,74,1.3,'spruce'],[1330,1,70,1.3,'spruce']],path:830,grove:0,bluff:[0,0],willows:[[1,30,160],[1,1230,1390],[-1,280,380]],woods:function(){return 0}},
  // and the big meadow, from photos: a blue-green bend you could lose a canoe in, half an acre of pale gravel on one side, and a raw bank on the other that keeps dropping spruces in
  longmeadow:{
  far:function(u){return 34*hump(u,220,190)-66*hump(u,800,270)+40*hump(u,1350,130)},
  near:function(u){return 26*hump(u,220,190)-84*hump(u,820,260)+30*hump(u,1350,130)},
  mid:function(u){return .50+.14*hump(u,220,180)-.20*hump(u,800,280)+.12*hump(u,1340,130)},
  rocks:[[1180,300,13]],snags:[[668,190,13],[694,210,12],[1010,194,12]],
  pool:[800,212,270,72,.74],bars:[[1,840,300,.34],[-1,190,140,.18]],peat:[440,1160],
  big:[],path:830,grove:0,bluff:[0,0],willows:[[1,30,330],[1,1200,1390],[-1,60,150]],woods:function(){return 0}},
  // Slough Creek's first meadow, from photos: glassy water against a tall bank of dark peat with the grass hanging over it, spruce in a solid wall behind, mud and
  // cobble on your side
  peatbank:{
  far:function(u){return -24*hump(u,240,190)+34*hump(u,520,140)-46*hump(u,840,230)+44*hump(u,1270,150)},
  near:function(u){return 26*hump(u,260,210)-42*hump(u,840,250)+22*hump(u,1300,150)},
  mid:function(u){return .50+.14*hump(u,240,200)-.19*hump(u,820,280)+.10*hump(u,1270,150)},
  rocks:[[480,372,14],[504,390,9],[1130,300,15]],
  pool:[800,236,230,66,.54],bars:[[1,850,240,.24],[-1,230,150,.12]],peat:[430,1180],
  big:[[400,1,84,1.25,'spruce']],path:830,grove:0,bluff:[0,0],willows:[[1,60,330],[1,1150,1390]],woods:function(){return 0}},
  // between the meadows it drops through short canyons, from an account: pocket water, gray boulders, lodgepoles down across the corners
  between:{
  far:function(u){return 30*hump(u,190,130)-30*hump(u,400,130)+50*hump(u,600,100)-34*hump(u,820,160)+44*hump(u,1080,110)-20*hump(u,1290,130)},
  near:function(u){return -30*hump(u,200,130)+20*hump(u,400,140)-40*hump(u,600,110)+18*hump(u,830,170)-40*hump(u,1090,120)+16*hump(u,1300,120)},
  mid:function(u){return .50+.10*hump(u,400,130)-.14*hump(u,800,180)+.12*hump(u,1080,120)-.08*hump(u,1290,120)},
  rocks:[[196,262,30],[232,290,14],[204,372,26],[330,330,22],[430,220,20],[560,268,33],[590,300,16],[574,352,28],[610,380,14],[1040,292,31],[1078,262,17],[1066,366,28],[1100,392,13],[1190,310,22],[1312,250,26],[1290,392,22]],
  pool:[800,246,160,62,.70],bars:[[1,820,120,.12]],falls:[[204,250,390,.10],[574,246,390,-.12],[1056,264,396,.10]],
  giants:[[-1,600,46,66,'round'],[-1,1090,56,72,'round'],[-1,210,54,60,'round'],[-1,960,34,40,'round'],[-1,480,30,36,'round'],[1,590,50,62,'round'],[1,1080,54,60,'round'],[1,180,50,56,'round'],[1,1370,50,58,'round']],
  big:[[390,-1,64,1.25,'spruce'],[1230,-1,60,1.2,'lodgepole'],[420,1,76,1.25,'spruce']],path:820,grove:0,bluff:[0,0],willows:[[-1,680,800],[1,650,720],[1,930,1000]],
  woods:function(){return 0}},
  // the second meadow, from photos: miles of willow with the creek wandering through it, low cut banks of brown dirt on the outsides and pale bars on the insides
  secondmeadow:{
  far:function(u){return 50*hump(u,150,140)-60*hump(u,440,150)+60*hump(u,730,130)-66*hump(u,1010,170)+40*hump(u,1360,120)},
  near:function(u){return 44*hump(u,150,140)-52*hump(u,440,150)+44*hump(u,730,140)-52*hump(u,1010,170)+30*hump(u,1360,120)},
  mid:function(u){return .50+.14*hump(u,150,130)-.17*hump(u,440,140)+.17*hump(u,720,130)-.18*hump(u,1000,170)},
  rocks:[],pool:[720,420,150,52,.60],pool2:[470,190,120,46,.56],bars:[[-1,720,140,.22],[1,1010,150,.18],[1,440,120,.18]],under:[320,560],
  big:[],path:860,grove:0,bluff:[0,0],willows:[[-1,20,330],[-1,900,1390],[1,560,650],[1,1130,1390],[1,20,330]],woods:function(){return 0}},
  // the lower meadow by the campground road, from accounts: big, slow and deep, sage and gold grass, and boulders the ice carried in and set down, each with a tree beside it
  erratics:{
  far:function(u){return 20*hump(u,170,210)-30*hump(u,640,330)+34*hump(u,1260,180)},
  near:function(u){return -26*hump(u,240,200)+18*hump(u,700,330)-30*hump(u,1290,160)},
  mid:function(u){return .48-.10*hump(u,680,360)+.10*hump(u,1260,180)},
  rocks:[[402,330,40],[446,356,17],[1090,392,22]],
  pool:[720,266,280,78,.50],bars:[[1,260,150,.18],[1,1290,140,.16]],
  boulders:[[-1,560,66,46],[-1,1000,84,54],[-1,250,60,34],[1,480,58,44],[1,1130,62,40],[-1,820,120,24]],
  big:[],path:800,grove:0,bluff:[0,0],willows:[[-1,1130,1260]],woods:function(){return 0}},
  // the South Platte lower in Cheesman Canyon, from photos: slabs of pink granite the size of a house sliding straight into the river, smooth enough to sit on, a white
  // ledge at the head of the hole and a tongue of orange sand on the inside. slabs: [side, u, how far back its middle is, radius], like giants but flat and worn
  whaleback:{
  far:function(u){return -26*hump(u,120,150)+44*hump(u,360,110)-40*hump(u,600,120)+62*hump(u,890,150)-30*hump(u,1190,150)},
  near:function(u){return -44*hump(u,330,130)+30*hump(u,640,170)-16*hump(u,900,140)+22*hump(u,1160,140)},
  mid:function(u){return .50-.13*hump(u,620,170)+.14*hump(u,890,150)-.10*hump(u,1180,150)},
  snags:[[818,250,40],[866,280,46],[924,282,46],[968,252,36]],rocks:[[330,252,30],[356,286,15],[352,404,34],[392,424,17],[338,336,22],[1010,330,26],[1036,352,13],[1150,250,20],[1290,380,24],[186,330,18]],
  pool:[640,292,190,74,.68],bars:[[1,700,150,.20]],falls:[[352,268,330,.10],[366,342,396,-.14]],
  slabs:[[-1,900,92,176],[-1,1075,34,96],[-1,690,30,70],[-1,360,56,92],[-1,470,96,72],[1,300,56,92],[1,1010,74,108],[1,1160,40,62]],
  giants:[[-1,220,70,62],[-1,1240,58,74],[-1,1370,80,82],[1,90,64,66],[1,1330,62,70],[-1,60,96,70]],
  big:[[560,-1,84,1.4,'ponderosa'],[430,1,84,1.35,'ponderosa'],[1240,1,86,1.3,'ponderosa'],[150,-1,64,1.2,'spruce']],path:790,grove:0,bluff:[0,0],willows:[[-1,520,610],[1,1180,1290]],
  woods:function(u,far){return far?.9:u<470||u>1060?.8:.06},wood:function(u,far,q){return q<.8?'ponderosa':'spruce'}},
  // the same river up in South Park, where they call it the Dream Stream, from a photo and accounts: gold grass to the horizon and nothing to hide behind, the river winding
  // through it between cut banks, with a long hump of sod it has left standing in the middle
  dream:{
  far:function(u){return 46*hump(u,150,130)-54*hump(u,430,150)+52*hump(u,700,120)-66*hump(u,960,160)+50*hump(u,1290,130)},
  near:function(u){return 40*hump(u,150,130)-34*hump(u,430,150)+52*hump(u,690,130)-56*hump(u,960,160)+36*hump(u,1290,130)},
  mid:function(u){return .50+.14*hump(u,150,130)-.15*hump(u,430,150)+.16*hump(u,690,120)-.19*hump(u,950,160)+.13*hump(u,1290,120)},
  isle:[410,322,128,19],turf:1,rocks:[[604,330,9],[622,346,6],[1130,300,10]],
  pool:[930,204,160,54,.74],pool2:[690,436,120,46,.60],bars:[[1,960,160,.17],[-1,700,100,.09]],under:[800,1100],
  big:[],path:880,grove:0,bluff:[0,0],willows:[],woods:function(){return 0}},
  // Eleven Mile Canyon, from photos: a slow dark run under a gray cliff all cracks and ledges with spruce growing out of it, and what's left of the bridge the railroad
  // took away when it pulled out: a pier of cut stone standing in the river and its two ends on the banks. piers: [u, half width, [v of each one in the water]]
  piers:{
  far:function(u){return 20*hump(u,60,140)+34*smooth(330,640,u)-26*hump(u,860,170)+20*hump(u,1300,140)},
  near:function(u){return -30*hump(u,190,120)+14*hump(u,520,170)-28*hump(u,900,190)+12*hump(u,1260,150)},
  mid:function(u){return .50-.14*hump(u,800,280)+.08*hump(u,1260,150)},
  snags:[[214,304,27],[214,334,27],[214,364,27]],rocks:[[330,404,18],[352,420,9],[486,246,22],[512,264,11],[1080,370,24],[1104,390,12],[1210,262,17],[424,372,12]],
  pool:[740,270,230,72,.66],bars:[[1,900,180,.15]],wall:[392,1460],piers:[214,34,[[306,362]]],
  giants:[[1,1180,56,58,'block'],[1,470,52,50,'block'],[-1,330,40,46,'block'],[1,60,58,54,'block']],
  big:[[1290,1,72,1.3,'spruce'],[400,1,78,1.3,'ponderosa'],[110,-1,64,1.25,'spruce']],path:830,grove:0,bluff:[0,0],willows:[[-1,250,390],[1,270,420],[1,1040,1160],[1,1220,1390]],
  woods:function(u,far){return far?1:u<450||u>1100?.7:.04},wood:function(u,far,q){return q<.6?'spruce':q<.92?'ponderosa':'aspen'}},
  // and down by Deckers, where the canyon lets go of it, from a photo and an account: wide, smooth and shallow between grass as high as your chest and willows, big
  // ponderosas standing by themselves, and the hillside the Hayman Fire burned in 2002 still full of black trunks
  deckers:{
  far:function(u){return -34*hump(u,260,210)+22*hump(u,560,130)-44*hump(u,850,200)+30*hump(u,1240,150)},
  near:function(u){return 22*hump(u,260,190)-34*hump(u,540,150)+16*hump(u,840,190)-24*hump(u,1230,160)},
  mid:function(u){return .50+.11*hump(u,300,190)-.14*hump(u,840,230)+.08*hump(u,1230,150)},
  isle:[262,300,150,34],
  rocks:[[520,356,16],[542,374,8],[640,250,14],[1040,330,18],[1062,348,9],[1180,410,14]],
  pool:[820,234,200,64,.62],bars:[[1,560,150,.17],[-1,1250,120,.12]],under:[690,980],giants:[[-1,470,70,58]],
  big:[[604,-1,64,1.45,'ponderosa'],[1090,1,70,1.4,'ponderosa'],[1010,-1,58,1.3,'ponderosa']],path:770,grove:0,bluff:[0,0],willows:[[-1,40,420],[-1,1090,1390],[1,60,330],[1,900,1050],[1,1160,1390]],
  woods:function(u,far){return far?.55:u<330||u>1100?.3:0},wood:function(u,far,q){return far?(q<.86?'burnt':'aspen'):'ponderosa'}},
  // the North Fork where a big spring comes in, from photos of Rainbow Spring: milky blue water out from under a ledge, more of it than most creeks carry,
  // with cress in mats at its mouth and weed combed out below. in: [from u, to u, how hard] where water enters from the top
  spring:{
  far:function(u){return -92*smooth(462,556,u)*(1-smooth(690,790,u))+20*hump(u,330,120)+16*hump(u,900,110)-14*hump(u,1180,160)},
  near:function(u){return -58*hump(u,300,210)+16*hump(u,760,200)-22*hump(u,1240,150)},
  mid:function(u){return .56-.12*hump(u,300,190)-.12*hump(u,800,200)},
  rocks:[[392,262,20],[418,284,10],[905,292,24],[938,274,11],[1120,352,16],[206,330,13]],
  pool:[745,246,165,66,.60],bars:[[1,300,190,.18]],vent:[620,96],in:[570,672,.55],
  big:[[404,-1,44,1.3,'sycamore'],[842,-1,40,1.25,'oak'],[1180,1,64,1.15,'sycamore']],path:820,grove:0,bluff:[0,0],
  woods:function(u,far){return far?1:u<190||u>1080?1:.04}},
  // a few miles down: the river runs thin over a shelf of bare bedrock, then all of it drops off the broken edge at once. shelf: [from u, to u, how much shallower]
  shelf:{
  far:function(u){return 34*hump(u,560,150)-26*hump(u,860,190)+30*hump(u,1300,130)},
  near:function(u){return -30*hump(u,540,130)+16*hump(u,820,170)-70*hump(u,1240,170)},
  mid:function(u){return .50+.10*hump(u,590,150)-.10*hump(u,840,200)},
  rocks:[[652,214,24],[688,232,12],[628,404,22],[662,420,11],[1010,302,19],[1034,318,9]],
  pool:[772,286,150,88,.66],bars:[[1,1240,180,.18]],falls:[[628,150,470,.0]],shelf:[130,622,.42],
  big:[[1080,-1,30,1.3,'sycamore'],[430,1,64,1.15,'oak']],path:800,grove:0,bluff:[0,0],
  woods:function(u,far){return far?1:u<470||u>1330?1:.04}},
  // below Blair Bridge: fast blue water breaking on the gravel head of an island with a stand of young sycamores on it (from a photo somewhere on this river). Where the two sides
  // come back together there's a long seam, then the rock garden the guides talk about, limestone blocks with a pocket behind each
  garden:{
  far:function(u){return -58*hump(u,300,220)+26*hump(u,760,190)-26*hump(u,1120,200)},
  near:function(u){return 46*hump(u,280,220)-26*hump(u,640,150)-6*hump(u,900,150)+34*hump(u,1230,170)},
  mid:function(u){return .50+.15*hump(u,300,210)-.12*hump(u,720,190)+.06*hump(u,1160,170)},
  isle:[292,286,172,50],falls:[[112,248,322,0]],
  rocks:[[884,226,14],[900,244,24],[922,262,12],[934,292,28],[952,318,13],[968,378,22],[984,398,30],[1008,416,14],[1120,218,20],[1138,236,11],[1146,286,30],[1168,310,17],[1186,330,10],[1206,388,26],[1228,408,16],[1310,262,22],[1328,280,12],[1300,420,18],[566,410,14],[590,424,8]],
  pool:[706,262,170,66,.62],bars:[[-1,760,180,.17],[1,640,140,.12]],giants:[[-1,1036,34,42,'slab'],[-1,1118,48,34,'slab'],[1,1150,42,38,'slab']],
  big:[[470,-1,40,1.3,'sycamore'],[1296,-1,46,1.25,'sycamore'],[1010,1,66,1.1,'sycamore']],path:790,grove:0,bluff:[0,0],
  woods:function(u,far){return far?u>600&&u<930?.7:1:u<430||u>1060?1:.04}},
  // and last, Patrick Bridge, from written accounts: a low slab of concrete a foot off the river, white water shooting out from under it into a green hole, and across from you a
  // limestone ledge that drips all year, hung with maidenhair fern (from a photo a few miles upstream). slab: 1, the road crosses on that and not on a real bridge. ferns: [from u, to u] of the ledge
  slab:{
  far:function(u){return 22*hump(u,170,170)-30*smooth(420,560,u)*(1-smooth(1110,1260,u))+44*hump(u,1340,130)},
  near:function(u){return -30*hump(u,160,170)+20*hump(u,480,170)-60*hump(u,1000,230)+10*hump(u,1340,120)},
  mid:function(u){return .50-.17*hump(u,760,330)+.04*hump(u,1300,150)},
  road:[152,56],slab:1,ferns:[548,1166],falls:[[222,196,232,0],[222,254,292,0],[222,314,352,0],[222,374,412,0]],
  rocks:[[330,392,20],[356,410,10],[476,206,17],[960,356,15],[1146,250,24],[1176,268,11],[1262,352,17]],
  pool:[690,226,210,66,.68],bars:[[1,1000,220,.21],[-1,1345,120,.17]],
  big:[[404,-1,60,1.3,'sycamore'],[1164,-1,30,1.2,'sycamore'],[1300,1,60,1.2,'sycamore'],[330,1,66,1.2,'sycamore']],path:830,grove:0,bluff:[0,0],
  woods:function(u,far){return far?1:u<520&&u>250||u>1210?1:.05}},
  pool:{
  far:function(u){return 128*hump(u,150,190)-6*hump(u,740,220)+22*hump(u,1290,130)},
  near:function(u){return 14*hump(u,330,170)-84*hump(u,1240,170)},
  mid:function(u){return lerp(.60,.44,hump(u,790,330))-.06*hump(u,1240,160)},
  rocks:[[596,236,34],[650,214,17],[566,282,13],[1010,366,17],[1040,342,10],[330,420,12],[368,398,9]],
  pool:[765,262,185,72,.62],
  // for scene.js. bars: [side, where, half width, how far back]. big: single large trees [u, side, distance from the water, size]. path: where the angler came down
  bars:[[-1,215,175,.21],[1,1190,165,.2]],big:[[1092,-1,26,1.28],[250,1,80,1.16]],path:800,grove:0,bluff:[430,1460]},
  // the Batten Kill at West Arlington, from photos: a slow bronze pool above the red covered bridge, hemlocks over a ledge upstream, shrubs down to the water
  bridge:{
  far:function(u){return 24*hump(u,60,170)-10*hump(u,620,260)+20*hump(u,1200,110)},
  near:function(u){return -46*hump(u,130,190)+8*hump(u,760,260)-26*hump(u,1200,110)},
  mid:function(u){return .56-.13*hump(u,800,330)-.06*hump(u,150,200)},
  rocks:[[548,212,24],[590,196,12],[1072,212,22],[1046,238,12],[1090,440,17],[1066,456,9],[300,396,13],[336,410,8]],
  pool:[830,262,235,76,.6],
  bars:[[1,130,165,.2]],big:[[655,-1,2,1.34,'oak'],[1010,1,74,1.1,'maple'],[205,1,78,1.1,'maple'],[318,-1,34,1.15,'hemlock'],[436,-1,30,1.25,'hemlock']],path:800,grove:0,bluff:[0,0],
  bridge:[1112,1374],woods:function(u,far){return far?(u<850?1:u>1396?1:.55):u<300||u>1396?1:.2},wood:function(u,far,q){return far&&u<440?(q<.72?'hemlock':q<.86?'birch':'maple'):null}}};
/* Lay out a run from its river's own numbers. Gravel builds up on one side and pushes the current across, it digs out the other side, and that's the
   pool. form 0: the bar upstream on the far side and downstream on yours. 1: the other way around. 2: one bend, with the pool on the outside.
   Boulder water gets stair-stepped groups with a pocket behind each. Flat water gets one long trough. tame: something is built along the far bank
   (a wall, a fence, a dock), so that bank stays nearly straight. */
function compose(seed,o){
  var r=rng(seed^0x2c1b3c6d),far0=o.far||118,near0=o.near||512,W=near0-far0,rk=o.rocks||[4,6],rr=o.rockR||[15,37],many=(rk[0]+rk[1])/2,flat=o.flat||0,small=W<260,
    kind=many>=5.5?'pocket':flat>=.6?'flat':'bend',plan=o.plan,form=o.form===undefined?r()*3|0:o.form,fk=o.tame?.22:1,pu=o.pu||690+r()*90,am=.85+r()*.25,F=[],B=[],bars=[],hero=Math.min(36,rr[1]*(kind==='flat'?1:1.12)),rocks=[];
  if(form===0){F=[[.33*am*fk,pu-585,190],[-.02,pu,220]];B=[[-.23*am,pu+470,175]];bars=[[-1,pu-530,175,.2],[1,pu+430,165,.2]]}
  else if(form===1){B=[[-.22*am,pu-470,175],[.03,pu,240]];F=[[.30*am*fk,pu+545,190]];bars=[[1,pu-430,165,.2],[-1,pu+495,175,.2]]}
  else{B=[[-.15*am,pu+30,270]];F=[[-.07*(o.tame?.3:1),pu,250],[.15*am*fk,pu-560,190],[.14*am*fk,pu+560,190]];bars=[[1,pu+30,235,.13],[-1,pu-560,150,.1]]}
  // the other plans. isle: split around an island, the pool at one end of it. bend: swung hard against the far bank. narrows: pinched between two points,
  // then it opens out. steps: down over two ledges with the pool between
  var isle=null,falls=null,under=null,up0=r()<.5,at;
  if(plan==='isle'){at=up0?300:1130;pu=up0?735:765;form=2;isle=[at,0,small?128:178,small?19:38];F=[[-.13*am,at,215],[-.03,pu,200]];B=[[.12*am,at,215],[-.08,pu,220]];bars=[[1,pu,190,.12]]}
  else if(plan==='bend'){pu=770+r()*50;form=2;F=[[-.24*am,pu,225],[.30*am,pu-520,200],[.28*am,pu+500,170]];B=[[-.32*am,pu+10,230],[.09,pu-500,190]];bars=[[1,pu+10,205,.24],[-1,pu-520,170,.2]];if(o.cut)under=[pu-215,pu+235]}
  else if(plan==='narrows'){var lop=(up0?1:-1)*(25+r()*50),hard=r();at=560+r()*70;pu=at+165+Math.max(0,lop)*.6;form=2;F=[[lerp(.14,.28,hard),at-lop,100+r()*70],[-.09,pu+40,170],[up0?.14:-.06,1290,140],[up0?-.05:.10,130,150]];B=[[-lerp(.28,.14,hard),at+lop,100+r()*70],[.05,pu,170],[-.05,150,160]];bars=[[1,1230,170,.16]]}
  else if(plan==='steps'){at=560+r()*30;pu=at+190;form=2;F=[[.10*am,at,120],[-.08,pu,190],[.13*am,at+500,120]];B=[[-.10*am,at,120],[.03,pu,190],[-.16*am,at+510,140]];bars=[[1,at+510,150,.13]]}
  if(o.tame)bars=bars.filter(function(b){return b[0]>0});
  function sum(A){return function(u){var s=0;for(var i=0;i<A.length;i++)s+=A[i][0]*W*hump(u,A[i][1],A[i][2]);return s}}
  var far=sum(F),near=sum(B),turn=.05+r()*.03;
  function mid(u){var m=.52;F.forEach(function(q){m+=q[0]>0?.12*hump(u,q[1],q[2]+40)*Math.max(fk,.5):0});B.forEach(function(q){m-=q[0]<0?.10*hump(u,q[1],q[2]+40):0});return m-(form===2?0:turn)*hump(u,pu,260)}
  // t: how far across, 0 at the far bank. n: how many stones in the group, the biggest first
  function group(u,t,q,n){var v=lerp(far0+far(u),near0+near(u),t),a=r()<.5?1:-1;[[0,0,1],[1.62,-.62*a,.5],[-.9,1.36*a,.37],[2.5,.35*a,.3]].slice(0,n).forEach(function(k){rocks.push([u+k[0]*q,v+k[1]*q,Math.max(small?5.5:8,q*k[2])])})}
  if(isle)isle[1]=lerp(far0+far(isle[0]),near0+near(isle[0]),.5);
  if(plan==='steps'){group(at-6,.17,hero,3);group(at+20,.84,hero*.9,3);group(at+500,.24,hero*.8,2);group(at+508,.70,hero*.9,2);falls=[at+8,at+504].map(function(u){var s=(r()-.5)*.24,a=far0+far(u)+4,b=near0+near(u)-4;return[u-s*(b-a)/2,a,b,s]})}
  else if(plan==='narrows'){group(at-lop,.13,hero*1.05,2);group(at+lop+16,.88,hero*.95,2);if(many>=3)group(pu+300,.36,hero*.7,many>=6?3:2);if(many>=6)group(pu-420,.55,hero*.7,2)}
  else if(plan==='isle'){group(up0?pu-140:pu-250,.32,hero*.9,many>=4?3:2);if(many>=3)group(up0?pu+330:pu-420,.6,hero*.7,many>=6?3:2);if(many>=6)group(pu+175,.66,hero*.7,2)}
  else if(plan==='bend'){if(kind!=='flat')group(pu-265,.5,hero*.8,2);if(many>=3)group(pu+290,.45,hero*.8,2);if(many>=6)group(pu-90,.72,hero*.6,2)}
  else if(kind==='pocket'){var up=form===1?-1:1;group(pu-150,.27,hero,3);group(pu+205,up>0?.60:.52,hero*.86,many>=8?3:2);group(pu-345,.62,hero*.78,many>=8?3:2);if(many>=8.5)group(pu+400,.3,hero*.6,1)}
  else if(kind==='flat'){if(rk[1]>=2)group(pu-250,.3,hero,2);else if(rk[1]>=1&&r()<.6)group(pu+290,.24,hero,1)}
  else{group(pu-168,form===2?.25:.3,hero,Math.min(3,Math.max(1,rk[0]>3?3:2)));if(many>=3.5||small)group(pu+262,.62,hero*.55,many>=4?2:1);if(many>=4.5)group(pu-405,.7,hero*.45,2)}
  var len=(kind==='flat'?265:kind==='pocket'?135:185)*(small?.82:1),wide=W*(kind==='flat'?.17:.19),pv=lerp(far0+far(pu),near0+near(pu),kind==='flat'?.4:.35);
  return{kind:kind,form:form,plan:plan,isle:isle,turf:o.turf,falls:falls,under:under,far:far,near:near,mid:mid,rocks:rocks,pool:[pu,pv,len,wide,kind==='flat'?.42:kind==='pocket'?.5:.6],bars:bars,
    big:(o.tame?[]:[[form===1||plan&&plan!=='bar'&&r()<.6?pu-300-r()*90:pu+290+r()*90,-1,26,1.2]]).concat([[form===1?1200:240,1,78,1.1]]),path:form===1?pu-60:pu+50,grove:form===1?1:0,bluff:form===1?[-60,pu+300]:[pu-(form===2?330:270),1460]}}
function makeRiver(seed,o,shapeOnly){
  o=o||{};if(o.loop)return makeLoop(seed,o);
  var r=rng(seed),p=[],i,lay=o.keep?null:LAYS[o.lay]||compose(seed,o);
  if(lay)lay.riffle=o.riffle||0; // how broken the shallows are
  for(i=0;i<8;i++)p.push(r()*6.283);
  var R={seed:seed,rocks:[],lay:lay};
  R.far=function(u){return (o.far||118)+16*Math.sin(u/190+p[0])+8*Math.sin(u/71+p[1])};
  R.near=function(u){return (o.near||512)+12*Math.sin(u/230+p[2])+6*Math.sin(u/83+p[3])};
  if(lay){var far0=R.far,near0=R.near;R.far=function(u){return far0(u)+lay.far(u)};R.near=function(u){return near0(u)+lay.near(u)}}
  var c0=.3+r()*.26,cw=.08+r()*.08;
  R.mid=function(u){return c0+cw*Math.sin(u/260+p[4])};      // where the fast tongue runs, 0 far to 1 near
  if(lay){R.mid=lay.mid;lay.rocks.forEach(function(q){R.rocks.push({u:q[0],v:q[1],r:q[2],s:r()*1000|0,lodge:q[3]||0})});
    (lay.snags||[]).forEach(function(q){R.rocks.push({u:q[0],v:q[1],r:q[2],s:1,snag:1})}); // timber the current has to go around, drawn by scene.js
    [lay.isle,lay.isle2].forEach(function(is){if(is)for(i=-7;i<8;i++){var it0=i/7.6;R.rocks.push({u:is[0]+it0*is[2],v:is[1]+isleBend(it0),r:is[3]*Math.pow(1-it0*it0,.42)*(1-.22*it0),s:i+20,isle:1})}})}
  var rk=o.rocks||[4,6],rr0=o.rockR||[15,37],n=rk[0]+Math.floor(r()*(rk[1]-rk[0]+1)),tries=0,gap=o.creek?92:rk[1]>7?112:150,span=o.creek?96:o.far>150?115:190;
  while(!lay&&R.rocks.length<n&&tries++<200){
    var u=230+r()*820,rad=rr0[0]+r()*(rr0[1]-rr0[0]),v=R.far(u)+45+r()*(R.near(u)-R.far(u)-span),ok=true;
    for(i=0;i<R.rocks.length;i++){var q=R.rocks[i];if(Math.hypot(q.u-u,(q.v-v)*1.6)<gap)ok=false}
    if(ok)R.rocks.push({u:u,v:v,r:rad,s:r()*1000|0});
  }
  (o.set||[]).forEach(function(q){R.rocks.push({u:q[0],v:q[1],r:q[2],s:417})}); // a rock everyone knows, put there by hand
  // a beaver dam, bowed downstream: where its crest is, straight across from v
  if(lay&&lay.dam){var da=R.far(lay.dam[0])-26,db=R.near(lay.dam[0])+26;R.dam=function(v){var q=clamp((v-da)/(db-da),0,1);return lay.dam[0]+lay.dam[1]*4*q*(1-q)}}
  if(shapeOnly)return R;var shelf=lay&&lay.shelf,inn=lay&&lay.in;
  var fl=o.flat||0,tw=.17*(1+fl*.9),base=.36+fl*.34,peak=1.05-fl*.55;
  // Conductance: how easily water moves through each cell. Rocks and banks block it, wakes slow it.
  var K=new Float32Array(NX*NY),D=new Float32Array(NX*NY),x,y,k;
  for(y=0;y<NY;y++)for(x=0;x<NX;x++){
    var cu=(x+.5)*C,cv=(y+.5)*C,a=R.far(cu),b=R.near(cu),t=(cv-a)/(b-a),kk=1e-4,d=0,pu=0,pv,pq;
    if(t>0&&t<1){
      var e=Math.min(1,Math.min(t,1-t)/.16),g=(t-R.mid(cu))/tw;
      d=e*(.42+.58*Math.exp(-g*g*.7));
      if(shelf)d*=1-shelf[2]*smooth(shelf[0],shelf[0]+260,cu)*(1-smooth(shelf[1]-8,shelf[1]+10,cu));
      if(lay&&lay.pool){pq=lay.pool;pu=(cu-pq[0])/pq[2];pv=(cv-pq[1])/pq[3];pu=Math.exp(-pu*pu-pv*pv);d=Math.min(1,d*.80+pq[4]*e*pu);
        if(lay.pool2){pq=lay.pool2;var p2=Math.pow((cu-pq[0])/pq[2],2)+Math.pow((cv-pq[1])/pq[3],2);p2=Math.exp(-p2);d=Math.min(1,d+pq[4]*e*p2);pu=Math.max(pu,p2)}} // a second hole
      kk=e*(base+peak*Math.exp(-g*g))*(1-.45*(pu||0))+.03; // deep holes run slow, with the fast water going by along the edge
      for(i=0;i<R.rocks.length;i++){
        var b0=R.rocks[i],du=cu-b0.u,dv=cv-b0.v,dd=Math.hypot(du,dv);
        if(b0.isle&&dd<b0.r+26)d*=.45+.55*Math.max(0,dd-b0.r)/26;
        if(dd<b0.r)kk=1e-4;
        else if(du>0){var L=b0.r*6.5,w=b0.r*(.85+du/L*.4),s=Math.exp(-(dv*dv)/(w*w))*Math.max(0,1-du/L);
          kk*=1-.8*s;d=Math.min(1,d+.35*s)}
      }
    }
    K[y*NX+x]=kk;D[y*NX+x]=d;
  }
  // Solve for the water surface, then read the current off its slope.
  var h=new Float64Array(NX*NY),E=new Float64Array(NX*NY),S=new Float64Array(NX*NY);
  // a spring: water welling up in the pool it comes out of
  var src=null;if(inn){src=new Float64Array(NX*NY);for(x=inn[0]/C|0;x<inn[1]/C;x++){y=Math.ceil(R.far((x+.5)*C)/C)+1;src[y*NX+x]=src[(y+1)*NX+x]=inn[2]/NX}}
  function hm(a,b){return 2*a*b/(a+b)}
  for(y=0;y<NY;y++)for(x=0;x<NX;x++){k=y*NX+x;h[k]=1-(x+.5)/NX;
    E[k]=x<NX-1?hm(K[k],K[k+1]):0;S[k]=y<NY-1?hm(K[k],K[k+NX]):0}
  for(var it=0;it<420;it++)for(y=0;y<NY;y++)for(x=1;x<NX-1;x++){
    k=y*NX+x;var e1=E[k],w1=E[k-1],s1=S[k],n1=y?S[k-NX]:0,sum=e1+w1+s1+n1;
    var nh=(e1*h[k+1]+w1*h[k-1]+(s1?s1*h[k+NX]:0)+(n1?n1*h[k-NX]:0)+(src?src[k]:0))/sum;
    h[k]+=1.86*(nh-h[k]);
  }
  var fu=new Float32Array(NX*NY),fv=new Float32Array(NX*NY),tot=0,cnt=0;
  for(y=0;y<NY;y++)for(x=0;x<NX;x++){
    k=y*NX+x;var xe=x<NX-1?E[k]*(h[k]-h[k+1]):null,xw=x?E[k-1]*(h[k-1]-h[k]):null;
    if(xe===null)xe=xw;if(xw===null)xw=xe;
    var ys=y<NY-1?S[k]*(h[k]-h[k+NX]):0,yn=y?S[k-NX]*(h[k-NX]-h[k]):0;
    fu[k]=(xe+xw)/2;fv[k]=(ys+yn)/2;if(K[k]>.01){tot+=fu[k];cnt++}
  }
  var m=(o.speed||48)/(tot/cnt);for(k=0;k<fu.length;k++){fu[k]=clamp(fu[k]*m,-20,118);fv[k]=clamp(fv[k]*m,-60,60)}
  function samp(A,u,v){
    var gx=clamp(u/C-.5,0,NX-1.001),gy=clamp(v/C-.5,0,NY-1.001),x=gx|0,y=gy|0,a=gx-x,b=gy-y,k=y*NX+x;
    return (A[k]*(1-a)+A[k+1]*a)*(1-b)+(A[k+NX]*(1-a)+A[k+NX+1]*a)*b}
  R.flow=function(u,v,out){out.u=samp(fu,u,v);out.v=samp(fv,u,v);return out};
  R.speed=function(u,v){return Math.hypot(samp(fu,u,v),samp(fv,u,v))};
  R.depth=function(u,v){return samp(D,u,v)};
  R.wet=function(u,v,pad){pad=pad||0;if(v<R.far(u)+pad||v>R.near(u)-pad)return false;if(R.dam){var w=u-R.dam(v);if(w>-16-pad&&w<42+pad)return false}
    for(var i=0;i<R.rocks.length;i++)if(Math.hypot(u-R.rocks[i].u,v-R.rocks[i].v)<R.rocks[i].r+pad)return false;return true};
  return R;
}

/* ---------- Trout ---------- */
var SPECIES=['brown','rainbow','brook','cutthroat'];
/* About one trout in 45 has lost some or all of its color */
function morphOf(seed){var x=hash('odd'+seed)/4294967296;return x<.0008?'albino':x<.0028?'piebald':''}
// and never two of them on the same water
function oneOdd(L,f){return L.some(function(q){return q.morph})?'':morphOf(f.seed)}
// nobody holds on top of a log weir
function onWeir(R,u,v){return !!(R.lay&&R.lay.weirs)&&R.lay.weirs.some(function(w){var b=v<w[1]?w[1]-R.far(u):R.near(u)-w[1],d=u-w[0]-w[3]*Math.abs(v-w[1])/Math.max(20,b);return d>-24&&d<30})}
function makeFish(R,seed,o,lg){
  o=o||{};
  var r=rng(seed^0x5bd1e995),c=[],u,v,k=(o.speed||48)/48,fl=o.flat||0;
  for(u=Math.max(waterOf(o).from,o.from||0);u<=980;u+=14)for(v=100;v<=470;v+=10){
    if(!R.wet(u,v,16)||onWeir(R,u,v))continue;
    var s=R.speed(u,v),f=Math.max(R.speed(u,v-28),R.speed(u,v+28));
    if(s<16*Math.min(1,k)||s>62*Math.max(1,k))continue;
    if(R.loop&&(v>R.near(u)||v<R.far(u)))continue;
    c.push({u:u,v:v,q:(f-s)/40*(1-fl*.75)+R.depth(u,v)*(.5+fl*.5)});
  }
  // Trout move around. Every decent lie is a possibility each day, and better ones only come up more often.
  c.sort(function(a,b){return b.q-a.q});c.length=Math.ceil(c.length*.62);
  c.forEach(function(p,i){p.k=-Math.log(1-r())/Math.pow(1.25-i/c.length,1.6)});c.sort(function(a,b){return a.k-b.k});
  var fc=o.fish||[5,7],out=[],n=fc[0]+Math.floor(r()*(fc[1]-fc[0]+1)),bg=o.big||[16.5,23],lo=o.min||7.5,hi=o.max||16.5;
  for(var i=0;i<c.length&&out.length<n;i++){
    var ok=true;for(var j=0;j<out.length;j++)if(Math.abs(out[j].u-c[i].u)<75&&Math.abs(out[j].v-c[i].v)<46)ok=false;
    if(!ok)continue;
    var big=out.length===0,x=r(),len=big?bg[0]+r()*(bg[1]-bg[0]):lo+Math.pow(x,1.5)*(hi-lo);
    var sp=big?(r()<.6?'brown':r()<.6?'rainbow':'cutthroat'):SPECIES[Math.floor(r()*4)];
    if(o.mix){var pick=r(),sum=0;for(var m in o.mix){sum+=o.mix[m];sp=m;if(pick<sum)break}}
    if(big&&o.bigSp){if(!o.bigOdds||r()<o.bigOdds)sp=o.bigSp;else len=hi+r()*4}
    if(sp==='brook')len=Math.min(len,13.5);if(sp==='tiger')len=Math.min(len,16);
    len=Math.round(len*4)/4;
    out.push({id:out.length,u:c[i].u,v:c[i].v,x:c[i].u,y:c[i].v,len:len,sp:sp,seed:(r()*1e6)|0,
      need:clamp((len<10.5?.3:len<14?.5:len<18?.65:.9)+(o.fussy||0),.2,.95),tol:(len<10.5?24:len<14?20:len<18?17:15)+(o.tol||0),
      state:'feed',t:0,down:0,refusals:0,ph:r()*6});
    var nw=out.pop();nw.morph=oneOdd(out,nw);out.push(nw);
  }
  // A few more trout that only show themselves in the thick of a hatch
  out.extra=[];
  for(i=0;i<c.length&&out.extra.length<4;i++){ok=true;out.concat(out.extra).forEach(function(q){if(Math.abs(q.u-c[i].u)<62&&Math.abs(q.v-c[i].v)<40)ok=false});
    if(ok){sp=out[Math.floor(r()*out.length)].sp;if(sp===o.bigSp)sp=out[out.length-1].sp;len=Math.round((lo+r()*(hi-lo)*.55)*4)/4;if(sp==='brook')len=Math.min(len,12);
      out.extra.push({id:100+out.extra.length,u:c[i].u,v:c[i].v,x:c[i].u,y:c[i].v,len:len,sp:sp,seed:(r()*1e6)|0,morph:'',need:clamp((len<10.5?.3:.5)+(o.fussy||0),.2,.95),tol:22+(o.tol||0),state:'gone',t:0,down:0,refusals:0,ph:r()*6,guest:1})}}
  if(lg){var q0=lg.at[Math.floor(rng(hash('lie'+seed))()*lg.at.length)],at={u:q0[0],v:q0[1]};if(at){for(i=out.length;i--;)if(Math.abs(out[i].u-at.u)<80&&Math.abs(out[i].v-at.v)<48)out.splice(i,1);
    out.extra=out.extra.filter(function(q){return Math.abs(q.u-at.u)>=70||Math.abs(q.v-at.v)>=44});
    out.push({id:200,u:at.u,v:at.v,x:at.u,y:at.v,len:lg.len,sp:lg.sp,seed:hash(lg.name)%1e6,morph:'',need:.5,tol:14.5+Math.max(0,o.tol||0)*.9,state:'lie',t:0,down:0,refusals:0,ph:2,legend:lg})}}
  return out;
}
/* Trout that feed near the bottom and won't come up for a dry. They have their own seed, so the risers and the legend are the same with or without them. */
function makeDeep(R,seed,o,others,lg){
  o=o||{};var r=rng(hash('deep'+seed)),c=[],out=[],u,v,i,dp=o.deep||[3,5],n=dp[0]+(r()*(dp[1]-dp[0]+1)|0),lo=o.min||7.5,hi=o.max||16.5,all=others.concat(others.extra||[]),at=lg?lg.at.map(function(q){return{u:q[0],v:q[1]}}):[];
  for(u=Math.max(440,o.from||0);u<=960;u+=12)for(v=100;v<=470;v+=10){if(!R.wet(u,v,16)||onWeir(R,u,v)||R.loop&&(v>R.near(u)||v<R.far(u)))continue;var s=R.speed(u,v),d=R.depth(u,v);if(d>.45&&s>14&&s<85)c.push({u:u,v:v,k:-Math.log(1-r())/(d*d)})}
  c.sort(function(a,b){return a.k-b.k});
  for(i=0;i<c.length&&out.length<n;i++){var p=c[i];
    if(all.concat(out,at).some(function(q){return Math.abs(q.u-p.u)<62&&Math.abs(q.v-p.v)<38}))continue;
    var sp='brown',x=r(),sum=0,m,len;if(o.mix){for(m in o.mix){sum+=o.mix[m];sp=m;if(x<sum)break}}else sp=SPECIES[Math.floor(x*4)];
    len=lo+(hi-lo)*(.25+.85*r());if(sp==='brook')len=Math.min(len,13.5);if(sp==='tiger')len=Math.min(len,16);len=Math.round(len*4)/4;
    var sd=(r()*1e6)|0;out.push({id:300+out.length,deep:1,u:p.u,v:p.v,x:p.u,y:p.v,len:len,sp:sp,seed:sd,morph:oneOdd(all.concat(out),{seed:sd}),need:clamp((len<10.5?.3:len<14?.5:len<18?.65:.9)+(o.fussy||0),.2,.95),
      tol:(len<10.5?24:len<14?20:len<18?17:15)+(o.tol||0),state:'lie',t:0,down:0,refusals:0,ph:r()*6})}
  return out}
/* Water depth in feet, for the dropper */
function feet(R,o,u,v){return .6+R.depth(u,v)*(o&&o.creek?2.2:3.8)}
/* ---------- Fly line ---------- */
var N=40,FLIP=.26,WIND=.14; // seconds a mend takes to flip over (after a short dip of the rod), and that he gathers himself before a cast
function makeLine(tip,target,reach,r){
  var pts=[],i,du=target.u-tip.u,dv=target.v-tip.v,D=Math.hypot(du,dv)||1,nx=-dv/D,ny=du/D;
  for(i=0;i<=N;i++){var s=i/N,b=Math.sin(Math.PI*Math.min(1,s/.95)),lead=s>.72?1:.35;
    var w=Math.sin(s*31+r()*.5)*(6*lead)*Math.min(1,(1-s)*9)*Math.min(1,s*6);
    pts.push({u:tip.u+du*s+nx*w+reach*b*Math.min(85,D*.28),v:tip.v+dv*s+ny*w})}
  var L=[];for(i=0;i<N;i++)L.push(Math.hypot(pts[i+1].u-pts[i].u,pts[i+1].v-pts[i].v)*(i>N*.7?1.45:1.1));
  return {p:pts,L:L,fed:1,drag:0,raw:0,mend:0,mt:0,mends:0};
}
var F={u:0,v:0};
function mend(line,dir){if(line.mt>0)return false;line.mend=dir;line.mt=FLIP+.09;line.mends++;
  if(line.fed<1.24){line.fed*=1.07;for(var i=0;i<N;i++)line.L[i]*=1.07}return true}
function stepLine(line,R,tip,dt){
  var p=line.p,i,k,f=p[N];
  p[0].u=tip.u;p[0].v=tip.v;
  var ou=f.u,ov=f.v;R.flow(ou,ov,F);var wu=F.u,wv=F.v;
  var m=0;if(line.mt>0){m=line.mend*Math.max(0,Math.min(FLIP,line.mt)-Math.max(0,line.mt-dt))/FLIP*66*(line.rod||1);line.mt-=dt}
  for(i=1;i<=N;i++){
    var q=p[i],air=i<4?i/4:1;R.flow(q.u,q.v,F);
    q.u+=F.u*dt*air;q.v+=F.v*dt*air;
    if(m){var s=i/N;q.u+=m*Math.pow(Math.max(0,Math.sin(Math.PI*Math.min(1,s/.86))),.8)}
  }
  for(k=0;k<34;k++)for(i=0;i<N;i++){
    var a=p[i],b=p[i+1],x=b.u-a.u,y=b.v-a.v,d=Math.sqrt(x*x+y*y),L=line.L[i];
    if(d>L){var c=(d-L)/d;if(i===0){b.u-=x*c;b.v-=y*c}else{c*=.5;a.u+=x*c;a.v+=y*c;b.u-=x*c;b.v-=y*c}}
  }
  var raw=Math.hypot((f.u-ou)/dt-wu,(f.v-ov)/dt-wv);
  line.raw=raw;line.drag+=(raw-line.drag)*Math.min(1,dt/.16);
}
function rodTip(ang,to){var du=to.u-ang.u,dv=to.v-ang.v,d=Math.hypot(du,dv)||1,l=Math.min(ang.tip||74,d*.57); // ang.tip: how long his rod is (rods.js)
  return{u:ang.u+du/d*l,v:ang.v+dv/d*l}}

/* ---------- Insects and flies ---------- */
var FLIES=[
  {id:'adams',name:'Parachute Adams',size:16,note:'Gray body, white post. Looks a bit like everything.'},
  {id:'gnat',name:"Griffith’s Gnat",size:20,note:'Tiny peacock body wrapped in grizzly hackle.'},
  {id:'bwo',name:'Blue-Winged Olive',size:18,note:'Small olive body, upright dun-gray wing.'},
  {id:'pmd',name:'Pale Morning Dun',size:16,note:'Pale yellow body, light upright wing.'},
  {id:'march',name:'March Brown',size:12,note:'Big tan mayfly with mottled brown wings.'},
  {id:'drake',name:'Drake Dun',size:10,note:'The biggest mayfly in the box. Long yellow-olive body, dark wings.'},
  {id:'stone',name:'Little Black Stone',size:16,note:'Thin black body, smoky wings folded flat.'},
  {id:'sally',name:'Yellow Sally',size:14,note:'Slim yellow stonefly with pale wings folded flat.'},
  {id:'trico',name:'Trico Spinner',size:22,note:'Tiny black body, clear wings lying flat.'},
  {id:'rusty',name:'Rusty Spinner',size:16,note:'Rust-colored body, clear wings lying flat.'},
  {id:'caddis',name:'Elk Hair Caddis',size:16,note:'Tan tent-shaped wing swept over the back.'},
  {id:'ocaddis',name:'October Caddis',size:10,note:'Large orange body under a tent wing.'},
  {id:'ant',name:'Flying Ant',size:16,note:'Two shiny black bumps, a thin waist and glassy wings.'},
  {id:'hopper',name:'Foam Hopper',size:8,note:'Big yellow foam body with kicking legs.'},
  {id:'mouse',name:'Deer Hair Mouse',size:4,night:1,note:'Fat, furry and dark. Let it swing and leave a wake.'}];
var BUGS={
  midge:{name:'Midges',size:22,look:'Tiny dark specks in little clumps. You have to squint.',m:{gnat:1,trico:.6,bwo:.5,stone:.45,adams:.4}},
  bwo:{name:'Small mayflies',size:18,look:'Little sailboats. Upright gray wings, olive bodies.',m:{bwo:1,adams:.7,pmd:.55,gnat:.5}},
  march:{name:'Large mayflies',size:12,look:'Big tan mayflies with speckled brown wings standing up.',m:{march:1,drake:.65,adams:.65,rusty:.4}},
  pmd:{name:'Pale mayflies',size:16,look:'Butter-yellow bodies with light upright wings.',m:{pmd:1,adams:.6,bwo:.6,rusty:.5}},
  trico:{name:'Tiny spent spinners',size:22,look:'Tiny black mayflies, dead on the water with clear wings out flat.',m:{trico:1,gnat:.65,rusty:.45}},
  rusty:{name:'Spent spinners',size:16,look:'Rust-brown bodies, clear wings flat on the surface.',m:{rusty:1,trico:.5,pmd:.5,adams:.4}},
  caddis:{name:'Caddis',size:16,look:'Tan and moth-like. Wings folded like a pup tent.',m:{caddis:1,sally:.6,ocaddis:.5,adams:.45}},
  ocaddis:{name:'Big orange caddis',size:10,look:'Huge, tent-winged and pumpkin orange underneath.',m:{ocaddis:1,caddis:.6,hopper:.55}},
  drake:{name:'Drakes',size:10,look:'The biggest mayflies of the year. Long olive-yellow bodies and tall dark wings.',m:{drake:1,march:.65,adams:.5,ocaddis:.4}},
  stone:{name:'Little black stoneflies',size:16,look:'Skinny black bugs, wings folded flat, skittering over the water.',m:{stone:1,gnat:.6,caddis:.5,bwo:.4,adams:.4}},
  sally:{name:'Little yellow stoneflies',size:14,look:'Slim and lemon yellow, with pale wings lying flat down the back.',m:{sally:1,caddis:.65,pmd:.55,adams:.4}},
  ant:{name:'Flying ants',size:16,look:'Shiny black, pinched at the waist, stuck fast in the surface.',m:{ant:1,gnat:.55,stone:.5,trico:.4,adams:.35}},
  hopper:{name:'Grasshoppers',size:8,look:'Wind is blowing hoppers in off the grass. Big, yellow, kicking.',m:{hopper:1,ocaddis:.6,caddis:.45}},
  mouse:{name:'Mice',size:4,look:'They slip off the bank and swim for it, dragging a V behind them.',m:{mouse:1,hopper:.5}}};
/* What hangs under the dry. The nymph to pick is the young stage of whatever is hatching. */
var NYMPHS=[
  {id:'zebra',name:'Zebra Midge',size:20,note:'Thin black thread, silver wire and a bead.'},
  {id:'ptail',name:'Pheasant Tail',size:16,note:'Slim, reddish brown and copper. Any small mayfly nymph.'},
  {id:'hare',name:'Hare’s Ear',size:12,note:'Shaggy tan fur with a gold rib. Big mayflies, or a bit of anything.'},
  {id:'pupa',name:'Caddis Pupa',size:14,note:'Plump green body with a dark, soft collar.'},
  {id:'stonen',name:'Stonefly Nymph',size:8,note:'Heavy and dark, with rubber legs and two tails.'},
  {id:'scud',name:'Gray Scud',size:16,note:'A curled little shrimp with a shiny back. Best on spring creeks.'}];
var DROPS=[1.5,2.5,3.5];
var UNDER={
  midge:{name:'Midge larvae',look:'Thin, dark and tiny.',m:{zebra:1,ptail:.55,scud:.5,hare:.35}},
  bwo:{name:'Small mayfly nymphs',look:'Slim, brown swimmers.',m:{ptail:1,zebra:.6,hare:.55}},
  march:{name:'Big mayfly nymphs',look:'Wide, tan and shaggy.',m:{hare:1,ptail:.65,stonen:.45}},
  pmd:{name:'Mayfly nymphs',look:'Slim and reddish brown.',m:{ptail:1,hare:.7,zebra:.35}},
  trico:{name:'Tiny mayfly nymphs',look:'Slim, brown and small.',m:{ptail:1,zebra:.8,hare:.35}},
  rusty:{name:'Mayfly nymphs',look:'Slim and reddish brown.',m:{ptail:1,hare:.65,zebra:.4}},
  caddis:{name:'Caddis pupae',look:'Plump and green.',m:{pupa:1,hare:.7,ptail:.4}},
  ocaddis:{name:'Big caddis pupae',look:'Fat bodies, dark heads.',m:{pupa:1,hare:.65,stonen:.5}},
  drake:{name:'Drake nymphs',look:'Large, tan and shaggy.',m:{hare:1,stonen:.65,ptail:.55}},
  stone:{name:'Stonefly nymphs',look:'Dark crawlers, two tails.',m:{stonen:1,hare:.65,ptail:.55}},
  sally:{name:'Stonefly nymphs',look:'Crawlers with two tails.',m:{stonen:1,hare:.7,ptail:.5}},
  ant:{name:'A bit of everything',look:'Mostly tan, shaggy bugs.',m:{hare:1,ptail:.8,scud:.65,pupa:.6,stonen:.5}},
  hopper:{name:'Stonefly nymphs',look:'Big, dark crawlers.',m:{stonen:1,hare:.75,ptail:.65}},
  scud:{name:'Scuds',look:'Small, gray and curled.',m:{scud:1,hare:.7,zebra:.5,ptail:.45}}};
/* Cold, weedy, spring-fed waters are full of scuds. When nothing is hatching from the bottom, that's what trout there eat. */
var SCUDS={lane:1,crane:1,northfork:1,timber:1,henrysfork:1,platte:1};
function under(bug,id){return SCUDS[id]&&(bug==='midge'||bug==='ant'||bug==='hopper')?UNDER.scud:UNDER[bug]||UNDER.ant}
/* box: the ten patterns packed for the season. fit: how likely each bug is early, late morning, afternoon and evening. */
var SEASONS={
  winter:{from:9,to:16.5,box:['adams','gnat','bwo','stone','pmd','march','caddis','rusty','trico','ocaddis'],
    fit:{midge:[1,.5,.6,1],bwo:[.4,1,1,.35],stone:[.5,1,1,.4],caddis:[0,.3,.4,.1]}},
  spring:{from:8,to:19,box:['adams','gnat','bwo','pmd','march','drake','stone','sally','caddis','rusty'],
    fit:{midge:[1,.4,.2,.4],bwo:[1,.9,.7,.4],march:[.25,1,1,.3],pmd:[.1,.7,.8,1],stone:[.4,.8,.6,.1],sally:[.05,.6,1,.6],caddis:[.35,.5,.9,1.2],drake:[0,.2,.6,1],rusty:[.3,.05,.1,1]}},
  summer:{from:6,to:21,box:['adams','bwo','pmd','drake','sally','trico','rusty','caddis','ant','hopper'],
    fit:{trico:[1.3,.4,0,0],bwo:[.6,.4,.2,.3],pmd:[.35,1.1,.4,.6],sally:[.2,.8,.8,.5],drake:[.1,.6,.2,1],caddis:[.7,.3,.3,1.1],ant:[.1,.8,1,.3],hopper:[0,.5,1.3,.4],rusty:[.7,.1,0,1]}},
  fall:{from:8.5,to:18,box:['adams','gnat','bwo','drake','trico','rusty','caddis','ocaddis','ant','hopper'],
    fit:{midge:[1,.4,.4,.9],bwo:[.5,1,1.1,.4],trico:[1,.4,0,0],caddis:[.3,.6,.9,.9],ocaddis:[.05,.2,.8,1.2],ant:[.05,1,.9,.1],hopper:[0,.6,1,.1],drake:[.05,.3,.7,.8],rusty:[.3,.1,.1,1]}},
  night:{from:21.5,to:26.5,box:['adams','bwo','pmd','drake','rusty','sally','caddis','ocaddis','hopper','mouse'],
    fit:{caddis:[1,.8,.6,.5],drake:[1,.4,0,0],rusty:[.7,.3,.1,0],mouse:[.5,1,1,1]}}};
/* Which bugs each water is known for, by season, and how much of each. Written as bug, weight. Anything not listed uses def. */
var HATCH={
  def:{winter:'midge 1 bwo 1 stone .6',spring:'bwo 1 march .9 caddis 1 midge .4 stone .4 pmd .5 rusty .3',summer:'trico .8 pmd 1 caddis .8 hopper 1 ant .7 rusty .7 sally .5 bwo .3',fall:'midge .7 bwo 1.2 ocaddis .8 caddis .5 ant .5 hopper .4 trico .4 rusty .3'},
  rapidan:{winter:'midge .8 bwo .5 stone 1.2',spring:'bwo 1 march 1.3 stone .5 caddis .7 pmd .6 sally .7',summer:'sally 1.1 pmd .6 ant 1.2 caddis .7 rusty .4 bwo .3',fall:'bwo 1 caddis .7 ant .9 midge .6 rusty .3'},
  slough:{spring:'bwo 1 midge .6 caddis .9 march .6',summer:'pmd 1.1 drake .9 caddis .7 hopper 1.2 ant .8 trico .3 rusty .6 sally .3',fall:'bwo 1.2 hopper .7 ant .5 midge .6 drake .5'},
  northfork:{winter:'midge 1 bwo .8 stone .7 caddis .3',spring:'caddis 1.3 march .9 bwo .8 pmd .7 stone .3 sally .3',summer:'caddis 1.1 pmd .7 hopper .9 ant .7 sally .5 trico .4 rusty .4',fall:'bwo 1 caddis 1 midge .7 ant .5 hopper .4'},
  ausable:{winter:'midge 1 stone 1 bwo .5',spring:'bwo 1 march 1.4 stone .5 caddis .8 pmd .7 drake .5',summer:'drake 1.2 trico 1.1 pmd .6 ant .8 hopper .9 caddis .5 rusty .8',fall:'bwo 1.3 trico .4 ant .6 caddis .6 midge .6 rusty .3'},
  madison:{winter:'midge 1.2 bwo .6 stone .4',spring:'bwo 1 caddis 1.6 midge .7 march .8',summer:'caddis 1.1 pmd 1.1 sally 1 hopper 1.2 ant .7 rusty .6',fall:'bwo 1.4 ocaddis .7 midge .6 hopper .6 ant .4'},
  platte:{winter:'midge 1.6 bwo .7 stone .3',spring:'bwo 1.5 midge .9 caddis .9 march .3',summer:'trico 1.4 pmd 1.2 sally .7 caddis .8 hopper .5 ant .5 drake .3 rusty .5',fall:'bwo 1.4 trico .7 midge 1 caddis .4'},
  battenkill:{winter:'midge 1 stone .9 bwo .5',spring:'march 1.5 bwo .9 caddis 1 pmd .8 stone .4 rusty .4',summer:'trico 1.1 pmd 1 ant 1 caddis .6 rusty .8 drake .4 bwo .4',fall:'bwo 1.3 ant .7 caddis .6 midge .7 trico .3'},
  henrysfork:{winter:'midge 1.5 bwo .5',spring:'bwo 1.2 caddis 1 midge .7 march .7',summer:'pmd 1.3 drake 1.3 ant .9 trico .8 caddis .7 rusty 1 hopper .5',fall:'bwo 1.4 trico .6 ant .5 hopper .4 midge .6 rusty .4'},
  kern:{winter:'midge 1 stone .6 bwo .5',spring:'bwo 1 caddis 1 midge .6 march .4 stone .3',summer:'caddis 1.1 ant 1 hopper 1 pmd .6 sally .9 rusty .4',fall:'caddis .7 ant .8 bwo 1 hopper .7 midge .6 ocaddis .3'},
  firehole:{winter:'midge 1.4 bwo 1',spring:'bwo 1.2 pmd 1.3 caddis 1.3 midge .6 stone .3',summer:'caddis 1.6 pmd 1 rusty .8 ant .7 hopper .6 sally .4 bwo .4',fall:'bwo 1.5 caddis 1.2 midge .9 ant .4 hopper .3'},
  taylor:{winter:'midge 1.6 bwo .8',spring:'bwo 1.4 caddis 1 midge .8 stone .7',summer:'drake 1.5 pmd 1.1 caddis 1.1 sally .8 rusty .5 ant .5 hopper .4',fall:'bwo 1.4 midge .9 caddis .5 ant .4 hopper .4'},
  springcreek:{winter:'midge 1.2 stone .7 bwo .4',spring:'caddis 1.3 bwo 1 stone .9 midge .5',summer:'caddis 1.1 hopper 1.1 sally 1 ant .9 pmd .8 drake .4',fall:'bwo 1 hopper .8 caddis .7 ant .7 midge .6'},
  thorofare:{winter:'midge 1 stone .7 bwo .4',spring:'bwo 1 caddis .9 stone .6 march .7 midge .6',summer:'sally 1.1 pmd 1 caddis 1.1 hopper 1.1 drake .8 ant .8',fall:'hopper .7 bwo 1.1 drake .6 ant .7 midge .6 caddis .5'},
  lane:{winter:'midge 1.2 bwo 1 stone .7 caddis .2',spring:'bwo 1.1 caddis 1.2 march .8 pmd .7 midge .5 stone .3',summer:'caddis 1 hopper 1.1 ant 1.1 pmd .6 bwo .4 trico .4 sally .4',fall:'drake .9 bwo 1.2 caddis .8 midge .8 hopper .6 ant .5'},
  crane:{winter:'midge 1.2 bwo 1 stone .7',spring:'bwo 1 caddis 1.2 pmd .7 march .6 midge .5',summer:'hopper 1.3 ant 1.1 caddis .8 trico .6 pmd .4 rusty .3',fall:'bwo 1.1 midge .9 caddis .7 hopper .7 ant .5'},
  timber:{winter:'midge 1.4 bwo .5 stone .6',spring:'bwo 1.3 caddis 1.3 march .9 pmd .6 midge .5',summer:'trico 1.2 pmd .9 hopper 1 ant 1 caddis .6 rusty .5',fall:'bwo 1.3 trico .5 midge .8 ant .6 hopper .5'},
  black:{winter:'midge 1 stone .8 bwo .5',spring:'caddis 1 bwo 1 march .4 midge .6',summer:'hopper 1.3 ant 1 caddis 1 sally .6 pmd .4',fall:'hopper .8 bwo 1 caddis .7 ant .6 midge .6'},
  willow:{winter:'midge 1 stone .9 bwo .4',spring:'caddis 1 bwo 1 stone .6 midge .5',summer:'ant 1.1 hopper .9 caddis 1.1 sally .8',fall:'caddis .8 ant .8 bwo .9 midge .6 hopper .5'},
  herman:{spring:'midge 1 bwo 1 stone .6 caddis .5',summer:'sally 1 caddis 1 pmd .7 drake .6 ant .9 hopper .4',fall:'bwo 1 caddis .7 ant .6 midge .8'},
  eagle:{winter:'midge 1 stone .8 bwo .4',spring:'bwo 1 midge .8 stone .6 caddis .8 march .4',summer:'caddis 1.2 sally .8 bwo .8 pmd .4 rusty .3',fall:'midge .9 bwo 1 ocaddis .7 caddis .7'}};
function pool(id,season){if(season==='night')return{caddis:1,drake:.5,rusty:.4,mouse:1};var w=((HATCH[id]||{})[season]||HATCH.def[season]).split(' '),o={};for(var i=0;i<w.length;i+=2)o[w[i]]=+w[i+1];return o}
/* The day's bugs, from its seed: three to five hatches, drawn from what that water has and what flies at that hour. Gray days favor olives. */
function makePlan(seed,season,id,kind){
  var S0=SEASONS[season],P=pool(id,season),r=rng(hash('bugs'+seed+season+(id||''))),n=season==='winter'?2+(r()*2.4|0):3+(r()*2|0),out=[],t=0,i,k,used={};
  for(i=0;i<n;i++){
    var end=i===n-1?1:(i+1)/n+(r()-.5)*.34/n,c=(t+end)/2*4-.5,a=clamp(Math.floor(c),0,3),b=Math.min(3,a+1),f=clamp(c-a,0,1),W=[],sum=0;
    for(k in P){var ft=S0.fit[k];if(!ft||i&&out[i-1][0]===k)continue;var w=P[k]*(ft[a]*(1-f)+ft[b]*f)*(used[k]?.2:1);
      if(kind==='gray')w*=k==='bwo'?2:k==='hopper'||k==='trico'?.35:1;W.push([k,w]);sum+=w}
    var x=r()*sum;for(k=0;k<W.length-1&&(x-=W[k][1])>0;k++);
    out.push([W[k][0],end]);used[W[k][0]]=1;t=end}
  // rain brings olives more often than not, but it also drowns ants and knocks caddis down
  var wet='bwo',q=r();if(q>.62&&P.ant&&season==='summer')wet='ant';else if(q>.8&&P.caddis)wet='caddis';
  /* What you happen to have tied on. Now and then it's right; mostly it's close, so it pays to look. */
  var first=BUGS[out[0][0]].m,L=S0.box.filter(function(f){return first[f]!==1&&f!=='mouse'&&(first[f]||f==='caddis')}),fly=r()<.22&&out[0][0]!=='mouse'?S0.box.filter(function(f){return first[f]===1})[0]:L[r()*L.length|0];
  return{list:out,wet:wet,fly:fly||'adams',mouse:season==='night'}}
function smooth(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}
/* How thick the hatch is, 0 to 1. Each one starts with a few bugs, builds, goes crazy for a while and tapers off. */
function hatchLevel(plan,t){var p=plan.list,a=0,i=0;while(i<p.length-1&&t>=p[i][1]){a=p[i][1];i++}
  if(p[i][0]==='mouse')return .2;var k=(t-a)/(p[i][1]-a);return .16+.84*smooth(.34,.6,k)*(1-smooth(.84,.97,k))}
/* The day's weather, from its seed, so today's water and a challenge look the same to everyone.
   Clear about half the time; otherwise gray all day, or a shower that moves in and out. */
// dawn: a river whose mornings start clear, and whose clouds build later
function makeSky(seed,season,rainy,dawn){var r=rng(hash('sky'+seed)),x=r(),at=.16+r()*.42,len=.2+r()*.14,wet=season==='winter'&&!rainy?0:1,kind=season==='night'||x<(rainy?.16:.46)?'clear':x<(rainy?.5:.68)?'gray':'shower',base=.12+r()*.25;if(dawn){if(kind==='gray')kind='shower';at=Math.max(at,.32)}
  return{kind:kind,at:at,now:function(t){if(kind==='clear')return{cloud:base,rain:0};if(kind==='gray')return{cloud:.72+.16*Math.sin(t*9+at*20),rain:0};
    var c=smooth(at-.09,at,t)*(1-smooth(at+len,at+len+.09,t)),q=smooth(at,at+.05,t)*(1-smooth(at+len-.05,at+len,t));return{cloud:base+(1-base)*c,rain:q*wet,snow:q*(1-wet)}}}}
/* Clouds, rain and low light make trout bolder; so does a blizzard hatch. */
function boldness(season,t,sky,level){if(season==='night')return 1;var low=Math.max(1-smooth(.08,.24,t),smooth(.78,.92,t));return clamp(Math.max(low*.7,sky.cloud>.5?sky.cloud:0,sky.rain)+(level>.62?.3:0),0,1.2)}
function match(bug,fly){var m=BUGS[bug].m[fly];return m===undefined?.2:m}
function hatchAt(plan,t,rain){if(rain>.4&&!plan.mouse)return plan.wet;var p=plan.list;for(var i=0;i<p.length;i++)if(t<p[i][1])return p[i][0];return p[p.length-1][0]}
function seasonOf(d){var m=d.getMonth();return m===11||m<2?'winter':m<5?'spring':m<8?'summer':'fall'}

/* A trout has had another look at a fly and said no. Returns true once it's done with that fly. */
function lookedAt(fish,fly,most){var L=fish.looks||(fish.looks={});L[fly]=(L[fly]||0)+1;if(L[fly]>=most)fish.burned=fly;return fish.burned===fly}
// Tired of one fly, it settles for the next best. No bug's next best is under .4, so there's always another fly that works
function eased(fish,need){return fish.burned?Math.min(need,.4):need}
/* What a trout thinks of the fly. Returns null for a take, or the reason it refused. */
function judge(fish,bug,fly,drag,bold){bold=bold||0;
  // a mouse is supposed to wake, so drag never hurts it, and any trout out after dark will look at one
  if(fly!=='mouse'&&drag>fish.tol+bold*4)return'drag';
  if(fish.burned===fly)return'again';
  if(match(bug,fly)<eased(fish,fish.need-(fish.legend?0:bold*.1)))return'fly';
  return null}

/* The same for a trout near the bottom and the nymph. It's less fussy, but not blind. */
function judgeNymph(fish,food,nymph,drag,bold){if(drag>fish.tol+5+(bold||0)*4)return'drag';if(fish.burned===nymph)return'again';var m=food.m[nymph]||.2;return m<eased(fish,fish.need-.15)?'fly':null}

var api={hump:hump,isleBend:isleBend,LAYS:LAYS,compose:compose,FLIP:FLIP,WIND:WIND,makeDeep:makeDeep,feet:feet,NYMPHS:NYMPHS,DROPS:DROPS,UNDER:UNDER,under:under,judgeNymph:judgeNymph,LOOKS:LOOKS,lookedAt:lookedAt,WATERS:WATERS,waterOf:waterOf,leaderFirst:leaderFirst,drawn:drawn,morphOf:morphOf,RIVERS:RIVERS,riverById:riverById,riverOn:riverOn,U:U,V:V,N:N,rng:rng,hash:hash,clamp:clamp,lerp:lerp,makeRiver:makeRiver,makeFish:makeFish,makeLine:makeLine,mend:mend,
  stepLine:stepLine,rodTip:rodTip,FLIES:FLIES,BUGS:BUGS,SEASONS:SEASONS,HATCH:HATCH,makePlan:makePlan,pool:pool,stretch:stretch,LEGENDS:LEGENDS,inSeason:inSeason,WHEN:WHEN,legendUp:legendUp,hatchLevel:hatchLevel,makeSky:makeSky,boldness:boldness,smooth:smooth,match:match,hatchAt:hatchAt,seasonOf:seasonOf,judge:judge};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Sim=api;
})(this);
