/* Dead Drift: the landscape. Everything here is seen from straight above with the light coming from the upper left.
   Trees, bushes and rocks are shaded pixel by pixel into small sprites once, then stamped along the banks. */
(function(root){
'use strict';
var S=root.Sim,clamp=S.clamp;
function hex(h){return[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)]}
function mix(a,b,t){return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
function css(c,a){return'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+(a===undefined?1:a)+')'}
function smooth(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}
// Hand a canvas's memory back right away; iPhones only allow so much and are slow to collect it
function free(c){c.width=c.height=0}
function canvas(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c}
var LX=-.52,LY=-.6,LZ=.61; // toward the light

/* One landscape per water, so no two feel like the same place.
   dens: how wooded, tr: tree size range, gap: how far trees keep from the far bank, open: trees only in groves, trees: [kind, share], bushes: [kind, how many]
   g: ground colors by season (winter is the bare ground under any snow), dry/dryc: how much is cured grass, and its color, strip: green belt along the water
   snow: how much of the ground is white in winter, litter: leaves and needles on the ground, tuft: how grassy, flowers/fc: amount and colors
   rock: boulder color, moss, bar: gravel or sand color, barw: width of the plain strip, bars: extra-wide gravel bars, bed: river bottom, land: loose rocks on shore
   wild: woods all along both banks, even over the gravel. extras: what makes the place itself, drawn by the functions of the same name */
var SNOW=['#b7c8d8','#dbe5ee','#f5f8fb'],FLOWERS=['#f7f3e8','#f4d24a','#b48ad6','#e9707a','#7fa8e8'];
var LANDS={
  def:{dens:1,trees:[['spruce',.5],['maple',.35],['birch',.15]],bushes:[['alder',26]],dry:.1,flowers:.6,moss:.5,snow:1,
    g:{spring:['#4f7236','#7b9f4c','#a5c069'],summer:['#3f6a34','#648f45','#93b25e'],fall:['#7d6a34','#a58f48','#c9b066'],winter:['#6d6244','#93855c','#b3a477']},dryc:{spring:'#a5a763',summer:'#c0a75c',fall:'#c4a257'},rock:'#686f70',bar:'#aaa695',bed:'#8e8c70'},
  // Blue Ridge hollow: big hardwoods closing over the water, ferns, leaf litter and mossy greenstone
  rapidan:{dens:1.75,wild:1,tr:[27,50],gap:40,trees:[['poplar',.45],['oak',.35],['hemlock',.2]],bushes:[['rhodo',22],['fern',46]],dry:0,flowers:.15,moss:1,snow:.36,litter:2.6,tuft:.16,land:46,
    g:{spring:['#45401f','#6a6334','#86914c'],summer:['#28381c','#41491f','#5d6a30'],fall:['#5a3417','#8c5324','#bd8038'],winter:['#4d3a28','#735840','#97795a']},rock:'#8f948a',bar:'#7d7762',barw:.8,bed:'#8a7446',extras:['hollow']},
  // Lamar country: a wide-open valley of grass, old river loops, hardly a tree
  slough:{dens:.42,tr:[18,34],gap:60,trees:[['lodgepole',.7],['spruce',.3]],bushes:[['sage',30],['willow',10]],dry:.62,flowers:1.1,fc:['#f4d24a','#f7f3e8','#8f86dd'],reeds:1.2,moss:0,snow:1,tuft:1.5,logs:0,
    g:{spring:['#6c8a3c','#94ab54','#bcc772'],summer:['#7d8f3e','#a9ad52','#cfc373'],fall:['#a3843c','#c8a552','#e3c87e'],winter:['#a38f58','#c4ae74','#dccb98']},dryc:{spring:'#c4bb74',summer:'#dcc67c',fall:'#e2bf72'},rock:'#77736c',bar:'#a3957a',barw:.6,bed:'#7f7658',extras:['oxbow','lamar']},
  // Ozark river: pale gravel bars, a gray limestone bluff, blue-green spring water, sycamores leaning in
  northfork:{dens:1.05,tr:[24,40],gap:62,trees:[['sycamore',.4],['oak',.4],['cedar',.2]],bushes:[['alder',22]],dry:.12,flowers:.35,moss:.25,snow:.1,litter:.7,
    g:{spring:['#4c7030','#7a9c44','#a9c063'],summer:['#335c28','#567f38','#82a24e'],fall:['#74552a','#a37a3c','#c79c55'],winter:['#6d5c3f','#97835a','#b8a67a']},rock:'#a39d8c',bar:'#d8cba8',barw:1.1,bars:58,bed:'#b9ae88',extras:['bluff']},
  // North woods: tannin-stained water over sand, cedars swept out over the river, jack pine, a cabin dock and a long wooden river boat
  ausable:{dens:1.8,tr:[21,42],gap:36,trees:[['cedar',.42],['spruce',.16],['jackpine',.18],['birch',.24]],bushes:[['alder',16],['fern',24]],dry:.15,flowers:.2,reeds:.3,moss:.3,snow:.96,litter:1.2,tuft:.5,
    g:{spring:['#4d5a30','#747c44','#9c9a5e'],summer:['#3b4c28','#61693a','#8d8752'],fall:['#64491f','#8f6c33','#b5924f'],winter:['#5f5136','#857450','#a8966c']},rock:'#6d6a62',bar:'#bfa574',barw:.6,bed:'#8a6a36',logs:4,extras:['sweepers','dock','cedars']},
  // Upper Madison: sagebrush benches and cured grass, black boulders, big blue riffles
  madison:{dens:.10,tr:[18,30],gap:66,open:1,trees:[['cottonwood',.7],['juniper',.3]],bushes:[['sage',120],['willow',5]],dry:.95,flowers:.25,fc:['#f4d24a','#f4d24a','#e8e2cf'],moss:0,snow:.62,tuft:.8,land:26,strip:.5,
    g:{spring:['#7c8350','#a3a268','#c4bb86'],summer:['#8f8353','#b8a26a','#d6c08c'],fall:['#95794a','#bd9a60','#dcbd86'],winter:['#8f7b55','#b49d72','#cfba90']},dryc:{spring:'#c7b984',summer:'#e0cb94',fall:'#dfbf86'},rock:'#4f5054',bar:'#a9a69c',barw:1.25,bed:'#8a8574',logs:0,extras:['fifty']},
  // Cheesman Canyon: rounded pink granite, ponderosas, orange gravelly soil
  platte:{dens:.72,tr:[26,44],gap:58,trees:[['ponderosa',.74],['spruce',.26]],bushes:[['willow',9],['juniper',12],['sage',7]],dry:.42,flowers:.34,fc:['#b872c4','#e9c84a','#d85a3a','#f3ecdc'],moss:.12,snow:.5,litter:1,tuft:.45,land:34,warm:1,rockform:'round',
    g:{spring:['#7f6844','#a88a5c','#cbb184'],summer:['#7d6440','#a88656','#cdb07e'],fall:['#815f38','#ab8350','#cfab74'],winter:['#806548','#a78a66','#c8ab86']},dryc:{spring:'#a3a05c',summer:'#b3a45e',fall:'#bf9c54'},rock:'#b39a86',bar:'#cfae88',barw:.8,bed:'#b88742',logs:0,extras:['canyon']},
  // Taylor Canyon: pink and gray granite with orange lichen, spruce right down to the river, a wall of willow and alder in front of it
  taylor:{dens:1.15,tr:[22,42],gap:60,trees:[['spruce',.6],['lodgepole',.24],['aspen',.16]],bushes:[['willow',12],['alder',18],['juniper',6]],dry:.22,flowers:.6,fc:['#f4d24a','#b872c4','#f3ecdc','#d8412a'],moss:.1,snow:1,litter:.7,tuft:.8,land:34,warm:1,strip:.5,rockform:'block',
    g:{spring:['#5f6538','#878b50','#afae74'],summer:['#46602e','#6e8842','#9fae62'],fall:['#7a6034','#a5854a','#cba96a'],winter:['#77694a','#998763','#b9a982']},dryc:{spring:'#b7a672',summer:'#bba86a',fall:'#cfa75c'},rock:'#b28f84',bar:'#b89a86',barw:.85,bed:'#a87a48',logs:1,extras:['taylor']},
  // Vermont valley, from photos of the river around West Arlington: alder, willow and red-twigged dogwood hanging right over bronze water, silver maples
  // behind them, dark hemlocks on the steep side. The first run has the red covered bridge; upstream it's hayfields and a sugarhouse
  battenkill:{dens:.95,tr:[22,40],gap:58,trees:[['maple',.56],['hemlock',.18],['birch',.12],['sycamore',.14]],bushes:[['osier',16],['fern',44]],dry:0,flowers:.9,fc:['#e58fc0','#f7f3e8','#c94f86','#f4d24a'],moss:.5,snow:1,litter:.5,tuft:.8,land:4,logs:1,
    g:{spring:['#4a7d32','#73a548','#a3cc6a'],summer:['#3a692c','#5c913c','#8fba58'],fall:['#6b7a34','#97984a','#c0b266'],winter:['#7a7a4c','#9f9b68','#beb588']},rock:'#7d7f7a',bar:'#8a7d5e',barw:.55,bed:'#94773e',extras:['green','hayfield','stonewall','sugarhouse','hedge']},
  // Harriman Ranch: flat, weedy and glassy, log fence, dark wall of lodgepole behind the meadow
  henrysfork:{dens:1.5,tr:[17,31],gap:70,trees:[['lodgepole',1]],bushes:[['sage',16],['willow',6]],dry:.5,flowers:1.2,fc:['#7a78d8','#7a78d8','#f4d24a','#f7f3e8'],reeds:1.6,moss:0,snow:1,tuft:1.2,
    g:{spring:['#5c7c44','#86a058','#afbc78'],summer:['#58784a','#829a60','#adb67e'],fall:['#8d7b46','#b39c5c','#d0ba80'],winter:['#8d8056','#ad9e72','#c8ba90']},dryc:{spring:'#b7b878',summer:'#c8bd80',fall:'#d8b974'},rock:'#5b5753',bar:'#5d5a44',barw:.35,bed:'#667044',logs:0,extras:['logfence','ranch']},
  // Kern Plateau: white granite sand and gray sage, with green only where the river keeps it wet
  kern:{dens:.2,tr:[20,36],gap:74,open:1,trees:[['ponderosa',1]],bushes:[['sage',64],['willow',10]],dry:.2,flowers:1,fc:['#e2502c','#f0913a','#b48ad6','#6f8fe0','#f4d24a'],moss:0,snow:.72,tuft:.2,strip:1,land:20,warm:1,
    g:{spring:['#b3a37a','#d3c39a','#ebdfbd'],summer:['#b8a478','#dac69a','#f0e2bd'],fall:['#b39a6c','#d3b98a','#eadaae'],winter:['#b0a07a','#cfc09a','#e6dabb']},dryc:{spring:'#c9b888',summer:'#d8c08a',fall:'#d2ac6a'},rock:'#bcb2a2',bar:'#e8d9b0',barw:1.3,bed:'#d8b36a',logs:0,extras:['meadow']},
  // The Firehole through the geyser basins: green meadow, dead lodgepoles gone silver standing and lying in it, dark lava under bright weed, white sinter
  firehole:{dens:.7,tr:[17,31],gap:58,trees:[['lodgepole',.68],['snag',.32]],bushes:[['sage',7]],dry:.22,flowers:.7,fc:['#f4d24a','#f7f3e8','#9a86dc'],reeds:1.5,moss:0,snow:.62,tuft:1.7,strip:.8,land:5,
    g:{spring:['#557f38','#82a94a','#b2c86c'],summer:['#4c7a34','#78a044','#abc266'],fall:['#8f7d3e','#b89c50','#d8be78'],winter:['#8a7b50','#ab9968','#c8b888']},dryc:{spring:'#b9b672',summer:'#cdbd76',fall:'#dcbb70'},rock:'#4e453e',bar:'#6a5f4b',barw:.35,bed:'#8c6638',logs:0,extras:['geysers']},
  // The Thorofare: cobble from every kind of volcanic rock in the Absarokas, willows, tall dark spruce with fire-killed trees among them
  thorofare:{dens:1.15,tr:[20,38],gap:56,trees:[['spruce',.56],['lodgepole',.2],['burnt',.24]],bushes:[['willow',12],['sage',8]],dry:.45,flowers:.8,fc:['#f1e8b8','#f4d24a','#e2502c','#7f86e0'],moss:0,snow:1,tuft:.8,land:44,peb:['#9a5f4c','#747f7a','#b3a48e','#8b7a80','#b98a62','#66706f'],
    g:{spring:['#66753e','#90995a','#b6b67e'],summer:['#58743a','#869650','#b2b472'],fall:['#8c7040','#b39454','#d2b67a'],winter:['#86754f','#a69268','#c3b084']},dryc:{spring:'#bfb67e',summer:'#cdbd80',fall:'#dab974'},rock:'#80756c',bar:'#b4a99a',barw:1.25,bed:'#92785f',logs:0,extras:['braid']},
  // Lane Spring: painted by paintHook, from aerial photos. Bare hardwoods, a dark undercut channel, and green that never dies back in 58-degree water
  lane:{dens:1.3,trees:[['oak',.42],['sycamore',.34],['poplar',.24]],bushes:[],dry:0,snow:.9,warm:0,
    g:{spring:['#3f6b28','#679740','#9cc25c'],summer:['#2a5422','#48782e','#769f42'],fall:['#5f431f','#8f662e','#ba9048'],winter:['#5a4a33','#7f6c4b','#a2906a']},rock:'#8f8d80',bar:'#8f7a52',bed:'#86784e'},
  // Little Piney Creek below it: pale gravel bars on your side, a steep wooded bluff with dolomite ledges on the other, deadfall in the water
  littlepiney:{dens:1.6,tr:[24,42],gap:46,trees:[['oak',.38],['sycamore',.24],['poplar',.16],['cedar',.17],['maple',.05]],bushes:[['alder',26],['fern',16]],dry:.1,flowers:.2,moss:.45,snow:.82,litter:1.5,tuft:.6,logs:4,bars:52,barSide:1,
    g:{spring:['#42622a','#6e8f40','#9fb95c'],summer:['#2c4c22','#4b6e2e','#789442'],fall:['#64441f','#946a30','#bf9248'],winter:['#5d4c34','#86704e','#ab946c']},rock:'#99958a',bar:'#cbbfa0',barw:1,bed:'#a59d7c',extras:['hillside']},
  // Crane Creek: a brushy ribbon through cow pasture and hay ground
  crane:{dens:1.35,tr:[24,48],gap:34,trees:[['oak',.42],['sycamore',.36],['cedar',.22]],bushes:[['alder',46],['fern',20]],dry:.2,flowers:.5,moss:.35,snow:.08,litter:.8,
    g:{spring:['#64833a','#8fa750','#b8c26e'],summer:['#557a34','#83a048','#b2bd62'],fall:['#8f7738','#b89a4e','#d6bc74'],winter:['#9a8354','#bba370','#d4c091']},dryc:{spring:'#b9b76c',summer:'#d2be70',fall:'#d6b364'},rock:'#96907c',bar:'#cdb482',barw:.8,bed:'#b39a62',extras:['bales','trestle','cress']},
  // Spring Creek's canyon: a tall wall, spruce in its shade, moss where it's always damp. The open country below it and the beaver meadow are in LATER
  // The meadow: gray sage and little yellow flowers on dry ground, bright willow wherever it's wet, lone lodgepoles, the forest starting all at once
  springcreek:{dens:1.1,tr:[17,32],gap:52,trees:[['spruce',.72],['lodgepole',.18],['aspen',.1]],bushes:[],dry:.12,flowers:.7,fc:['#f4d24a','#f4d24a','#efc13a','#f7f3e8','#8f86dd'],reeds:.4,moss:.35,snow:1,tuft:1,strip:.6,land:26,warm:1,beds:[206,190,170],
    g:{spring:['#78804a','#9ea268','#bfbb88'],summer:['#6a7a44','#929a60','#b7b47e'],fall:['#8c7646','#b0965c','#cfb67c'],winter:['#867653','#a5936c','#c2b18a']},dryc:{spring:'#bdb382',summer:'#c4b684',fall:'#d3b578'},rock:'#b79a76',bar:'#bda27c',barw:.6,bed:'#a88a58',logs:0,extras:['box']},
  // Driftless coulee: deep grass, limestone, contour strips on the slope, a wire fence
  timber:{dens:.13,tr:[20,34],gap:54,open:1,trees:[['oak',.75],['maple',.25]],bushes:[['willow',6]],dry:0,flowers:1,fc:['#f4d24a','#f7f3e8','#f4d24a'],reeds:1.2,moss:.1,snow:1,tuft:2,
    g:{spring:['#4a7f34','#76a848','#a2c866'],summer:['#3f7030','#6b9642','#a0b862'],fall:['#7a7a36','#a59a4a','#cbb768'],winter:['#8a8252','#aaa06c','#c6bb8a']},rock:'#a09a84',bar:'#8d7d5c',barw:.5,bed:'#857750',logs:0,beds:[196,182,150],extras:['strips','wirefence','coulee','cress']},
  // White Mountains of Arizona: a wet meadow gone green with the summer rains, spruce and orange-barked ponderosas, dark basalt
  black:{dens:.95,tr:[20,36],gap:46,trees:[['spruce',.62],['ponderosa',.24],['aspen',.14]],bushes:[['willow',7],['alder',8]],dry:.34,flowers:1.2,fc:['#7a62cf','#f4d24a','#e8713a','#f7f3e8'],reeds:1,moss:.35,snow:.55,tuft:1.7,land:18,strip:.7,
    g:{spring:['#6f7c3c','#98a350','#c0bd74'],summer:['#476f30','#769c42','#aabf62'],fall:['#a5813c','#cba04e','#e6c578'],winter:['#9c8550','#bfa56c','#d9c492']},dryc:{spring:'#cdbf78',summer:'#cfc878',fall:'#eac878'},rock:'#5f544d',bar:'#85735e',barw:.55,bed:'#7d6844',logs:0,extras:['cienega']},
  // Gila canyon after the 2012 fire: black trunks, new grass and lime-green willow, pink and gray volcanic rock
  willow:{dens:1.2,tr:[18,33],gap:48,trees:[['ponderosa',.34],['spruce',.24],['burnt',.42]],bushes:[['aspenling',30],['willow',12]],dry:.34,strip:.8,flowers:.7,fc:['#e2502c','#f4d24a','#c86ab0'],moss:0,snow:.42,litter:.6,tuft:1.2,land:44,warm:1,
    g:{spring:['#645534','#8d8148','#b0a266'],summer:['#5a5a30','#86853f','#adaa5e'],fall:['#6e4a2e','#966b42','#bb925f'],winter:['#6d4f3c','#927057','#b39678']},dryc:{spring:'#7f9450',summer:'#7c8c48',fall:'#b7984c'},rock:'#a08478',bar:'#bfa08a',barw:.85,bed:'#a8814f',logs:0,extras:['ledges','burn']},
  // Near timberline: tan granite, spruce in tight stands, round willows, yellow sunflowers all over the hillside
  herman:{dens:.95,tr:[13,30],gap:48,trees:[['spruce',1]],bushes:[['willow',22]],dry:.2,flowers:2.2,fc:['#f4d24a','#f4d24a','#7f86e0','#f7f3e8','#e2452f'],moss:.15,snow:1,snowBy:{spring:.52,summer:0},tuft:1.1,land:30,warm:1,strip:.5,
    g:{spring:['#66693c','#8f8f56','#b3ad74'],summer:['#47642c','#74903e','#a6b45e'],fall:['#84602f','#b38a44','#d6b468'],winter:['#6b6650','#8c8568','#a9a184']},dryc:{spring:'#c2b27a',summer:'#c9bd74',fall:'#dfba6c'},rock:'#b59c86',bar:'#bfa68c',barw:.85,bed:'#a98d6e',logs:0,extras:['talus','gulch']},
  // Tongass rainforest: spruce and hemlock over moss, red alder along the water, devil's club, skunk cabbage, old stumps and drifted logs
  eagle:{dens:1.7,tr:[19,44],gap:38,trees:[['sitka',.36],['whemlock',.33],['redalder',.2],['cedar',.11]],bushes:[['devil',30],['skunk',22],['fern',34],['salmonberry',18]],dry:0,flowers:0,moss:1,snow:.2,litter:1.1,tuft:.3,land:16,
    g:{spring:['#26361a','#45592a','#6f8640'],summer:['#22381a','#3d5a28','#688a3c'],fall:['#2f3519','#56592a','#87803e'],winter:['#2c3420','#4a5130','#747747']},rock:'#7a705c',bar:'#8d8878',barw:.95,bars:24,bed:'#8a6026',logs:4,extras:['rainforest'],
    first:{barw:.34,bars:0,land:12,gap:52}}};
/* What's different about each stretch after the first, in the same order as LATER in sim.js. Anything you'd only see in one place (a cabin, a bridge,
   a sugarhouse) belongs to one stretch and stays there; what changes on the rest is the woods, the banks and the rock */
var LATER={
  northfork:[{extras:['spring'],dens:1.5,wild:1,trees:[['sycamore',.42],['oak',.4],['poplar',.12],['cedar',.06]],bushes:[['alder',26],['fern',26]],litter:1.3},
    {extras:['shelf','hillside'],dens:1.4,trees:[['oak',.5],['cedar',.3],['sycamore',.2]],bushes:[['alder',12],['fern',18]],litter:1.2},
    {extras:['garden'],dens:1.3,wild:1,trees:[['sycamore',.5],['oak',.4],['poplar',.1]],bushes:[['alder',18],['willow',12]],flowers:.5,litter:1.1},
    {extras:['slab'],dens:1.25,trees:[['oak',.5],['sycamore',.28],['cedar',.22]],bushes:[['alder',14],['fern',20]],logs:0,flowers:.8,litter:1}],
  ausable:[{extras:['cedars','sweep'],wild:1,litter:1.5,reeds:.6,logs:0},
    {extras:['tangle','cedars'],dens:1.3,bushes:[['alder',30],['fern',26]],reeds:1.4,logs:0,flowers:.5},
    {extras:['mason'],dens:1.4,bushes:[['alder',10],['fern',12]],logs:0,flowers:1.2,litter:.4},
    {extras:['highbank'],beds:[214,184,136],dens:1.6,wild:1,bushes:[['fern',50]],dry:.5,logs:0,litter:2}],
  battenkill:[{extras:['oakflat'],dens:0,litter:.4,flowers:.7,reeds:.8,logs:0},
    {extras:['driftbar'],dens:0,litter:.4,barw:1,bar:'#9a9484',flowers:.6,logs:0,peb:['#8a8a84','#a39c8c','#74766f','#b0a898','#8d7f6c','#6d7370']},
    {extras:['graniteledge'],dens:0,flowers:1.2,logs:0,land:14,rock:'#8c8c88',rockform:'block',barw:.7},
    {extras:['hemlockrun'],dens:0,moss:.8,flowers:.3,litter:1.4,logs:0,land:24,barw:.8}],
  henrysfork:[{extras:['lavabox'],dens:1.2,strip:.5,reeds:0,flowers:.5,litter:1.2,barw:.8,bar:'#7d7468',bed:'#6c5f4a',rock:'#5f5852',rockform:'block',land:20},
    {extras:['stock'],dens:0,strip:.7,tuft:1.7,reeds:2,flowers:.6,dry:.8,g:{spring:['#66803c','#94a552','#bec474'],summer:['#86833a','#b39a48','#d2b668'],fall:['#96652c','#bf8438','#dba95a'],winter:['#8d8056','#ad9e72','#c8ba90']}},
    {extras:['sodflats'],dens:0,strip:1,tuft:1.7,reeds:2.2,flowers:1.4,dry:.35},
    {extras:['cardiac'],dens:1.8,trees:[['spruce',.8],['lodgepole',.2]],strip:.6,reeds:0,flowers:.4,litter:1.2,barw:.9,bar:'#8a8074',bed:'#6c6252',rock:'#575350',rockform:'block',beds:[92,88,86],land:20,moss:.2}],
  timber:[{extras:['lunkers'],dens:0,open:0,tuft:.5,strip:.5,flowers:.7,reeds:.4},
    {extras:['parsnip'],dens:0,open:0,strip:1.2,flowers:.6,reeds:1.6},
    {extras:['countyroad'],dens:0,open:0,flowers:.8},
    {extras:['boxelder'],dens:0,open:0,flowers:.7,moss:.35,litter:.8,land:18}],
  rapidan:[{extras:['mossfalls'],bushes:[['fern',40],['rhodo',14]],moss:1.2},{extras:['logbridge'],bushes:[['rhodo',52],['fern',18]],moss:1},
    {extras:['strainer'],bushes:[['fern',60],['rhodo',8]],moss:.7},{extras:['oldplace'],dens:1.3,tr:[32,56],bushes:[['fern',90],['rhodo',4]],moss:.7,land:16}],
  slough:[{extras:['peatbank'],dens:.8,strip:1.1,reeds:1.4,flowers:1.3,dry:.3,barw:.85,peb:['#8a5a48','#6f7470','#a3947a','#7a6c62','#b08a62','#5f6664']},
    {extras:['between'],dens:1.3,strip:.6,reeds:0,flowers:.7,litter:1,dry:.35,moss:.15,barw:.9,rockform:'round',rock:'#8b8882',land:12},
    {extras:['secondmeadow'],dens:.1,strip:1.1,reeds:1.4,flowers:1.2,dry:.3,barw:.9,peb:['#8a5a48','#6f7470','#a3947a','#7a6c62','#b08a62','#5f6664']},
    {extras:['erratics'],dens:.1,dry:.95,strip:.6,flowers:.8,rockform:'round',rock:'#928c84'}],
  madison:[{extras:['steel','fifty'],bushes:[['sage',70],['willow',20]],land:40},{extras:['bench'],dens:0,bushes:[['sage',26],['osier',16]],dry:.6,land:18,tuft:1.7},
    {extras:['channels'],dens:.55,open:0,tr:[20,38],trees:[['cottonwood',.9],['juniper',.1]],bushes:[['willow',40],['osier',14]],dry:.5,strip:.9,land:30},
    {extras:['beartrap'],dens:.7,open:0,tr:[18,38],trees:[['spruce',.6],['ponderosa',.3],['juniper',.1]],bushes:[['juniper',12],['sage',40]],dry:.8,land:44,beds:[150,146,138]}],
  platte:[{extras:['whaleback'],dens:.8,litter:1.4,land:20},
    {extras:['dream'],dens:0,trees:[['ponderosa',1]],bushes:[['sage',22]],dry:.95,strip:.9,tuft:1.6,reeds:1.6,litter:0,land:6,flowers:.5,barw:.8,g:{spring:['#8b8a4e','#b0a765','#cfc288'],summer:['#94853f','#bfa659','#dcc685'],fall:['#94743a','#bf954d','#dcb878'],winter:['#8f7b55','#b49d72','#cfba90']}},
    {extras:['crag','piers'],dens:1,trees:[['spruce',.6],['ponderosa',.4]],beds:[176,166,154],cragtone:[[172,164,154],[186,168,150],[150,146,140],[196,180,162]],bushes:[['willow',18],['juniper',8]],strip:.6,rock:'#a8998a',rockform:'block',land:26},
    {extras:['deckers'],dens:.6,trees:[['burnt',.8],['aspen',.2]],bushes:[['willow',18],['aspenling',14],['sage',8]],dry:.5,strip:1.1,tuft:1.5,reeds:1.4,flowers:1.1,land:16}],
  kern:[{extras:['sedgeslough'],dens:0,strip:1.2,tuft:1.4,flowers:.7,land:12,rockform:'round',barw:.7,g:{spring:['#7d8a4c','#a8a868','#ccc48a'],summer:['#8a7a3c','#b89c54','#d8bc7c'],fall:['#94682c','#c08a42','#dcb070'],winter:['#8f7b55','#b49d72','#cfba90']}},
    {extras:['sandford'],dens:0,bushes:[['sage',20],['willow',20]],strip:1,dry:.85,tuft:1,barw:1.1,land:10},
    {extras:['barrier'],dens:.7,trees:[['ponderosa',.8],['juniper',.2]],bushes:[['sage',18],['willow',16]],strip:.6,litter:1.1,rock:'#a07c66',bed:'#8a5f3e',barw:.8,rockform:'block',land:20},
    {extras:['slabgorge'],dens:.7,trees:[['ponderosa',.65],['juniper',.35]],bushes:[['sage',12],['juniper',10]],strip:.3,litter:1,rockform:'round',land:26}],
  littlepiney:[{extras:['pineybluff'],logs:1},{extras:['chunkrock'],logs:0},{extras:['vida'],logs:0,dens:1.3},{extras:['cedarbar'],logs:1,dens:1.3}],
  crane:[{extras:['sycamores'],wild:1,dens:1.6,bar:'#c0a184',peb:['#a5866c','#8f8478','#c2a88a','#9a7a66','#b79a7c','#857c72'],barw:1},{extras:['cranebluff'],wild:1,dens:1.5,wallMoss:.5},
    {extras:['ballpark'],dens:1.3,bushes:[['alder',26],['fern',10]]},{extras:['spit'],wild:1,dens:1.6,bar:'#c0a184',peb:['#a5866c','#8f8478','#c2a88a','#9a7a66','#b79a7c','#857c72']}],
  black:[{extras:['daisies'],dens:0,bushes:[['willow',16],['alder',6]],strip:1.1,tuft:1.9,flowers:.8,dry:.42,land:10},{extras:['sprucerun'],dens:1.5,wild:1,tr:[22,42],strip:.4,dry:.12,tuft:1.4,flowers:.8},
    {extras:['blackcanyon'],dens:1.3,trees:[['burnt',.74],['aspen',.26]],bushes:[['aspenling',34],['alder',8]],strip:.6,dry:.4,flowers:1.5,rock:'#6a625c',rockform:'block',beds:[98,90,84],land:28},{extras:['needleflat'],dens:.8,tr:[26,44],trees:[['ponderosa',.92],['aspen',.08]],bushes:[['willow',8]],strip:.8,dry:.7,litter:1.6,flowers:.6}],
  willow:[{extras:['pineroots'],dens:1.1,tr:[22,42],trees:[['ponderosa',.85],['spruce',.15]],bushes:[['willow',12],['alder',8]],litter:1.6,dry:.6,bar:'#c4a274',peb:['#c09a62','#a08468','#d0b080','#8f7c6c','#b88e6a','#a89a88'],barw:1.1,land:20},
    {extras:['springmeadow'],dens:.7,trees:[['aspen',.7],['ponderosa',.3]],bushes:[['willow',14],['aspenling',10]],strip:1.1,dry:.2,tuft:1.7,flowers:1.2,land:14},
    {extras:['floodwood'],dens:1.2,trees:[['burnt',.72],['aspen',.28]],bushes:[['aspenling',44],['willow',10]],strip:.4,bar:'#b8a49c',peb:['#a89c98','#8e8886','#c4a49a','#9a8a84','#b4aaa6','#a4847a'],barw:1.3,land:24},
    {extras:['pinkbox'],dens:1,trees:[['ponderosa',.6],['spruce',.3],['burnt',.1]],bushes:[['alder',8]],strip:.4,litter:1.2,rock:'#b08a7e',rockform:'block',land:24}],
  herman:[{extras:['rills'],dens:.7,flowers:3,strip:1,dry:.08,tuft:1.7,land:16,rockform:'round'},{extras:['slidepath'],dens:1.7,wild:1,flowers:2.4,tuft:1.3,land:24,rockform:'round'},
    {extras:['stairs'],dens:2,wild:1,flowers:.5,strip:.3,moss:.4,litter:1,land:26,rockform:'round'},{extras:['timberline'],dens:0,bushes:[['willow',34]],flowers:2.2,strip:.7,dry:.35,land:22,rockform:'block'}],
  eagle:[{extras:['bigwood'],rock:'#59605f',dens:2,tr:[24,48],trees:[['sitka',.55],['whemlock',.35],['cedar',.1]],bushes:[['devil',30],['fern',40],['skunk',16]],logs:0},
    {extras:['gravelbar'],dens:2,tr:[24,46],trees:[['sitka',.72],['whemlock',.2],['redalder',.08]],bushes:[['salmonberry',44],['fern',24]],moss:.5,logs:0,barw:1.1,bar:'#8a7d66',peb:['#80745f','#6a6254','#968a74','#5e5a50','#7a6450','#a69c86']},
    {extras:['mossdrops'],rock:'#59605f',dens:2,tr:[22,46],trees:[['whemlock',.65],['cedar',.35]],bushes:[['fern',46],['devil',16]],moss:1.3,logs:0,land:26,rockform:'round'},
    {extras:['tideflat'],dens:0,bushes:[],strip:1.2,tuft:1.5,flowers:.4,moss:.2,logs:0,barw:1.2,land:6,g:{spring:['#5f6a38','#8a9250','#b0b074'],summer:['#4d6a34','#7d9448','#aab464'],fall:['#7a6a34','#a58c48','#c8b070'],winter:['#6f6844','#958a5e','#b6aa80']},peb:['#6c6c66','#8b8a80','#5a5c58','#9c988a','#77705f','#4c504c']}],
  firehole:[{extras:['muleshoe'],sandtone:[226,218,198],dens:0,strip:1,flowers:.9,land:14},
    {extras:['lavaledge'],dens:.4,strip:.8,flowers:.8,litter:.7,land:10,rockform:'slab',barw:.6},
    {extras:['broads'],dens:0,strip:1.1,flowers:1.2,reeds:1.8},
    {extras:['firecanyon'],dens:.8,strip:.5,reeds:0,flowers:.4,litter:1.2,barw:.8,bar:'#8f7f6c',bed:'#806648',rock:'#7d6a5a',rockform:'block',land:24}],
  thorofare:[{extras:['lodges'],dens:0,strip:1.2,reeds:1.8,dry:.25,barw:.5,land:10,bed:'#7a6c4e'},
    {extras:['oldburn'],dens:.4,dry:.5,flowers:.9,litter:.8,land:26},
    {extras:['hawksrest'],dens:.8,dry:.4,land:24,rockform:'block',rock:'#7c6c60',litter:.7},
    {extras:['longmeadow'],dens:.1,dry:.55,flowers:1.2,strip:.9,land:20}],
  taylor:[{extras:['taylor','road'],dens:1.25,trees:[['spruce',.8],['lodgepole',.2]],land:26,barw:.95,litter:.5},{extras:['crag','taylor'],trees:[['spruce',.7],['lodgepole',.3]],beds:[214,164,128]},
    {extras:['windfall','taylor'],dens:1.5,wild:1,trees:[['aspen',.78],['spruce',.22]],bushes:[['alder',22],['willow',8]],logs:0,flowers:1.5,litter:1.2},
    {extras:['almont','taylor'],dens:.8,trees:[['cottonwood',.78],['spruce',.12],['aspen',.1]],bushes:[['willow',26],['alder',10],['osier',10]],logs:0,rockform:'round',flowers:.9}],
  springcreek:[{extras:['willows'],dens:.5,dry:.35,reeds:2,moss:0,tuft:1.4,strip:1,land:8,flowers:1.5},
    {extras:['beaver'],dens:.5,trees:[['lodgepole',.5],['spruce',.34],['aspen',.16]],dry:.6,flowers:1.3,reeds:1.2,moss:0,tuft:1.2,strip:.9,land:12},{extras:['oxbow','bends'],dens:.3,trees:[['lodgepole',.6],['spruce',.4]],dry:.3,flowers:1.8,reeds:2,moss:0,tuft:1.7,strip:1.2,land:6},
    {extras:['shade'],dens:1.7,wild:1,moss:.7,flowers:.4,reeds:0,tuft:.7,strip:.5,litter:1.6,land:26}]};
var mixed={};
function landOf(pl){var k=pl&&(LANDS[pl.scene]?pl.scene:pl.id),L=k&&LANDS[k]||LANDS.def,T=pl&&pl.run&&LATER[k],n,o,q;if(L.first&&!(pl&&pl.run)){T=[L.first];n=0}else if(!T)return L;else
  n=(pl.run-1)%T.length;var key=k+(L.first&&!pl.run?'first':n);if(T.length===1&&L.first&&!pl.run)n=0;if(!mixed[key]){o=mixed[key]={};for(q in L)o[q]=L[q];for(q in T[n])o[q]=T[n][q]}return mixed[key]}

/* Leaf color by season: [shadow, middle, sunlit] */
var LEAF={sitka:['#152f2c','#2c5650','#648f7e'],whemlock:['#1d3d24','#3d6a38','#7fa85c'],
  spruce:['#14322b','#2a5546','#5b8a68'],hemlock:['#17372a','#2f5d44','#6a9668'],lodgepole:['#1b3a2c','#38604a','#7a9c68'],cedar:['#1c3a28','#3a5f3a','#7f9a58'],pine:['#1d3f30','#3f6a49','#8bab6c'],ponderosa:['#263d22','#52703a','#a3b364'],jackpine:['#2a3d28','#566a40','#98a062'],juniper:['#27433a','#4d7060','#8aa88c'],
  spring:{cypress:[['#3f7a34','#7fb558','#c6e08c']],redalder:[['#3f6a2a','#7ba645','#bcd67c']],maple:[['#4a6a2a','#86a84a','#c6d987'],['#6b4a2e','#a9745a','#dba78e']],oak:[['#55692c','#8fa14b','#cdd18a']],poplar:[['#4c7a2c','#8bb84c','#cfe588'],['#5b7d2e','#9bbd50','#d9e890']],birch:[['#4f7a34','#93bd58','#d3e79a']],aspen:[['#4d7a36','#97c05c','#d6e9a0']],sycamore:[['#526f2f','#8daa50','#cbdb8d']],cottonwood:[['#4c7634','#8fb857','#cfe496']]},
  summer:{cypress:[['#2a5c30','#4f8e4a','#94c06c']],redalder:[['#25522a','#4b8240','#8fb860']],maple:[['#1f4a26','#3f7a3a','#82ac56']],oak:[['#24461f','#4a7434','#8ca552']],poplar:[['#1c4422','#38702f','#74a648'],['#234c22','#467a34','#86b252']],birch:[['#2c5a2c','#57904a','#9cc068']],aspen:[['#30602f','#5f9850','#a6c873']],sycamore:[['#2a5328','#578a45','#a0bd69']],cottonwood:[['#2b5a2e','#578f4a','#9cc06a']]},
  fall:{cypress:[['#6e3216','#b0602a','#dc9a54']],redalder:[['#4a5a20','#838a38','#b7ae58'],['#5c5420','#968436','#c4a854']],maple:[['#7a2413','#c4481f','#f08a3c'],['#7d1b18','#b9302a','#e8694a'],['#8a4a12','#dd8426','#f7bd58']],oak:[['#57290f','#975026','#c98848']],poplar:[['#8f6a12','#dcae30','#f7da70'],['#8a5410','#d58c26','#f3bd58']],birch:[['#8a6210','#dba62a','#f8d968']],aspen:[['#8f650c','#e3ae24','#fce070']],sycamore:[['#6b4714','#b07d30','#dcb160']],cottonwood:[['#87600f','#d8a42c','#f6d566']]}};
var BUSH={skunk:{spring:['#3a7a22','#7cc03c','#c4ee74'],summer:['#256a24','#58a838','#a4dc62'],fall:['#5c6a1c','#a09c34','#d2c45c'],winter:-1},
  devil:{spring:['#2f6a24','#69a83c','#aeda6c'],summer:['#1f5422','#478c36','#8cc45a'],fall:['#7c6414','#c8a42c','#ecd05e'],winter:0},
  salmonberry:{spring:['#3f6a30','#74a048','#b0cc7c'],summer:['#24522a','#4c8442','#8ab45e'],fall:['#6a5a1c','#a8903a','#d0b85e'],winter:0},
  fern:{spring:['#4c7a2a','#8cbc48','#c8e480'],summer:['#2c5c22','#5a9238','#98c45c'],fall:['#7a5a1e','#b8903a','#dcb860'],winter:-1},
  juniper:{spring:['#27433a','#4d7060','#8aa88c'],summer:['#27433a','#4d7060','#8aa88c'],fall:['#27433a','#4d7060','#8aa88c'],winter:['#27433a','#4d7060','#8aa88c']},
  aspenling:{spring:['#4d7a36','#97c05c','#d6e9a0'],summer:['#30602f','#6aa050','#b4d07c'],fall:['#8f650c','#e3ae24','#fce070'],winter:0},
  alder:{spring:['#3f6a30','#7aa34c','#b4cf80'],summer:['#234f28','#47803f','#86ae5a'],fall:['#6b4a16','#a97c2e','#d4ae5c'],winter:0},
  osier:{spring:['#5d6f34','#9ab25c','#d9d8a4'],summer:['#34602f','#6c9a4c','#c6d6a0'],fall:['#5c1c28','#a03a48','#dc8f78'],winter:0},
  willow:{spring:['#5a7434','#9bb45a','#d2de98'],summer:['#3f6338','#7a9a5c','#b7c98a'],fall:['#8a6414','#cf9f34','#f0cf74'],winter:0},
  sage:{spring:['#4f6250','#8a9b80','#bcc8ac'],summer:['#4d5f4e','#8b9a7e','#bfc8a8'],fall:['#56604a','#94997a','#c3c2a0'],winter:['#4d5c55','#8a978c','#c8d2ce']},
  rhodo:{spring:['#1c4030','#356348','#e39ac0'],summer:['#1a3e2a','#33613f','#6f9860'],fall:['#1c3c2a','#365c40','#728e5c'],winter:['#1e3d31','#3a5e4c','#87a294']}};

/* ---------- Sprites ---------- */
var crown=root.Nature.crown,conifer=root.Nature.conifer,pine=root.Nature.pine,bare=root.Nature.bare,rock=root.Nature.rock;
function shadowOf(sp){var k=3,c=canvas(sp.width/k+8,sp.height/k+8),g=c.getContext('2d');g.drawImage(sp,4,4,sp.width/k,sp.height/k);g.globalCompositeOperation='source-in';g.fillStyle='#0b1f22';g.fillRect(0,0,c.width,c.height);
  var b=canvas(c.width,c.height),h=b.getContext('2d');h.globalAlpha=.2;[[-1,0],[1,0],[0,-1],[0,1],[0,0]].forEach(function(o){h.drawImage(c,o[0]*1.1,o[1]*1.1)});free(c);b.k=k;return b}

/* Sprites are kept between runs, so only the first visit to a place pays for them */
var cache={},keys=[];
function get(key,make){if(!cache[key]){var s=make();cache[key]={s:s,sh:shadowOf(s)};keys.push(key);}return cache[key]}
/* Everything on the banks is sized against the angler, whose shoulders come to about 38 units: call it 19 units to the foot. A real riverbank is a lot
   longer than this one, so big things (trees, the cabin, the boat) are small ones of their kind, and what won't fit runs off the top of the picture. */
var TREE=1.8,BUSH_K=1.55,CABIN=2.8,DOCK=2.25,BOAT=2.2;
var BR=38,BB=20; // sprites are drawn for this radius (trees, bushes), then scaled
var VAR=7; // individuals painted of each kind; mirroring and stretching make many more
var FORM={ // how each kind grows (see crown and conifer in nature.js)
  oak:{m:9,reach:.6,sz:.36,open:.09},maple:{m:7,reach:.5,sz:.46,open:.04},sycamore:{m:9,reach:.58,sz:.37,open:.13,bark:[206,198,178]},poplar:{m:6,reach:.44,sz:.42,cl:.075,open:.08},
  birch:{m:6,reach:.5,sz:.32,cl:.066,open:.16,bark:[214,208,194]},aspen:{m:6,reach:.44,sz:.34,cl:.064,open:.12,bark:[214,210,190]},cottonwood:{m:10,reach:.64,sz:.38,open:.1},
  cedar:{m:7,reach:.42,sz:.36,cl:.052,open:.05,rag:.6},juniper:{m:6,reach:.42,sz:.36,cl:.06,open:.06,rag:.6},
  cypress:{m:6,reach:.4,sz:.34,cl:.05,open:.1,rag:.5},sitka:{br:17,w:.14,steep:1.35,lay:8},whemlock:{br:19,w:.17,steep:.95,lay:9},redalder:{m:7,reach:.52,sz:.38,cl:.078,open:.12,bark:[196,196,188]},spruce:{},hemlock:{br:19,w:.17,steep:1,lay:9},lodgepole:{br:15,w:.12,steep:1.5,lay:7}};
function treeSprite(kind,season,v,pp,sn){return get(['t',kind,season,v,pp.toFixed(2),sn].join(),function(){
  var seed=S.hash(kind+v*7+'k'),win=season==='winter',o={},F=FORM[kind]||{};for(var k in F)o[k]=F[k];o.snow=sn;
  if(kind==='burnt')return bare(BR*.8,seed,pp,{snow:sn,col:'#37312d',dead:1}); // left standing by a fire
  if(kind==='snag')return bare(BR*.8,seed,pp,{snow:sn,col:'#aaa498',dead:1});
  if(kind==='spruce'||kind==='hemlock'||kind==='lodgepole'||kind==='sitka'||kind==='whemlock')return conifer(BR,seed,pp,LEAF[kind],o);
  if(kind==='pine'||kind==='ponderosa'||kind==='jackpine')return pine(BR,seed,pp,LEAF[kind],{snow:sn,br:kind==='jackpine'?8:12,tf:kind==='jackpine'?.12:.14,bark:kind==='ponderosa'?[176,112,72]:[120,92,72]});
  if(LEAF[kind])return crown(BR,seed,pp,LEAF[kind],o);
  if(win)return bare(BR,seed,pp,{snow:sn,col:kind==='sycamore'||kind==='redalder'?'#c6c2b4':kind==='birch'||kind==='aspen'?'#c0baab':sn?'#6d5d50':'#887b6d'});
  var P=LEAF[season][kind];if(season==='fall')o.alt=P.length>1?P[(v+1)%P.length]:v%3?LEAF.summer[kind][0]:P[0]; // trees turn a bough at a time
  return crown(BR,seed,pp,P[v%P.length],o)})}
function bushSprite(kind,season,v,pp,sn){return get(['b',kind,season,v,pp.toFixed(2),sn].join(),function(){var p=BUSH[kind][season],seed=S.hash(kind+'b'+v*5);if(!p)return bare(BB,seed,pp,{col:kind==='osier'?'#b3252b':kind==='willow'?'#a8703a':'#75604e',snow:sn});
  if(kind==='fern')return conifer(BB,seed,pp,p,{lay:3,br:12,w:.13,steep:.4});
  if(kind==='skunk')return root.Nature.rosette(BB,seed,pp,p,{n:9,dot:season==='spring'});
  if(kind==='devil')return root.Nature.rosette(BB,seed,pp,p,{n:9,lobes:6});
  return crown(BB,seed,pp,p,{m:4,reach:.46,sz:.42,cl:kind==='sage'?.11:.15,open:.14,rag:.7,snow:sn,bloom:season!=='spring'?0:kind==='rhodo'?[226,150,190]:kind==='salmonberry'?[214,60,130]:0})})}

// Something from built.js, painted once and kept. Put it down with set()
function builtAt(pp,key,make){key='built'+key.join()+pp.toFixed(2);if(!cache[key]){cache[key]=make(root.Built,pp);keys.push(key)}return cache[key]}
function setDown(c,e,u,v,sh,k){k=k||1;var x=u+e.x*k,y=v+e.y*k,w=e.w*k,h=e.h*k;c.globalAlpha=sh===undefined?.4:sh;c.drawImage(e.sh,x,y,w,h);c.globalAlpha=1;c.drawImage(e.s,x,y,w,h);if(solid)solid.drawImage(e.s,x,y,w,h)} // k: how much bigger than it was drawn
// Worn ground with no hard edge, so things sit in the grass and not on it
function wornGround(c,N,x,y,a,b,col,al){var w=Math.ceil(a*2.6),h=Math.ceil(b*2.6),k=canvas(w,h),g=k.getContext('2d'),im=g.createImageData(w,h),d=im.data;for(var j=0;j<h;j++)for(var i=0;i<w;i++){var u=x+i-w/2,v=y+j-h/2,n=N(u*.045+5,v*.06+5)*.6+N(u*.17+2,v*.2+8)*.4,m=smooth(.05,.6,1-Math.hypot((i-w/2)/a,(j-h/2)/b)+(n-.5)*1.3),q=(j*w+i)*4,l=.86+N(u*.4+9,v*.4+9)*.28;d[q]=col[0]*l;d[q+1]=col[1]*l;d[q+2]=col[2]*l;d[q+3]=255*al*m*smooth(0,.2,1-Math.max(Math.abs(i/w-.5),Math.abs(j/h-.5))*2)}
  g.putImageData(im,0,0);c.drawImage(k,x-w/2,y-h/2);free(k)}
// A footpath, worn into the ground a pixel at a time: packed dirt that pinches and widens, bare patches breaking up into the grass on both sides, a little shade under
// the edge the sun comes over. P: [u, v, how worn (1 if left out)], points a few units apart, w: how wide. Roads (anything wide) are packed to the edges
function footpath(c,N,P,w,col,r){var snowy=Math.min(col[0],col[1],col[2])>196;var n=P.length,k,q,i,j,K=1.5,hw=w*.5,pad=w>26?hw*1.25+8:w*1.3+3,x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,wide=w>26;P.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])});
  x0=Math.max(-20,x0-pad);y0=Math.max(-20,y0-pad);x1=Math.min(S.U+20,x1+pad);y1=Math.min(S.V+20,y1+pad);var W=Math.ceil((x1-x0)*K),H=Math.ceil((y1-y0)*K);if(W<2||H<2)return;
  var D=new Float32Array(W*H).fill(1e6),A=new Float32Array(W*H),t=canvas(W,H),g=t.getContext('2d'),im=g.createImageData(W,H),d=im.data;
  // how far each spot is from the middle of the path, and how worn the path is there. Points go no further apart than a third of its width
  for(k=0;k<n-1;k++){var a=P[k],b=P[k+1],dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy||1,wa=a[2]===undefined?1:a[2],wb=b[2]===undefined?1:b[2],
      ia=Math.max(0,(Math.min(a[0],b[0])-pad-x0)*K|0),ib=Math.min(W-1,(Math.max(a[0],b[0])+pad-x0)*K|0),ja=Math.max(0,(Math.min(a[1],b[1])-pad-y0)*K|0),jb=Math.min(H-1,(Math.max(a[1],b[1])+pad-y0)*K|0);
    for(j=ja;j<=jb;j++)for(i=ia;i<=ib;i++){var x=i/K+x0-a[0],y=j/K+y0-a[1],m=S.clamp((x*dx+y*dy)/l2,0,1),e=Math.hypot(x-dx*m,y-dy*m);q=j*W+i;if(e<D[q]){D[q]=e;A[q]=wa+(wb-wa)*m}}}
  function worn(u,v,e,al){var big=N(u*.021+3,v*.021+8),mid=N(u*.07+30,v*.07+4),fine=N(u*.34+9,v*.34+60),h=wide?hw*(1+(mid-.5)*.12):hw*(.34+big*.62)*(.45+.55*al);return (h-e)/(wide?6:hw*.5)+(mid-.5)*(wide?.8:1.6)+(fine-.5)*(wide||snowy?.7:1.15)}
  for(j=0;j<H;j++)for(i=0;i<W;i++){q=j*W+i;if(D[q]>pad)continue;var u=i/K+x0,v=j/K+y0,al=A[q],z=worn(u,v,D[q],al),o=q*4,f=N(u*.8+5,v*.8+5),s=N(u*.05+70,v*.05+12);
    var core=smooth(-.15,.75,z),scuff=wide?0:smooth(-2.4,.2,z)*.34*smooth(.40,.62,N(u*.21+80,v*.21+3)),lit=.95+(f-.5)*(snowy?.05:.24)+(s-.5)*(snowy?.06:.24)+(wide||snowy?0:.13*smooth(.4,1.8,z));
    // the lip throws its shade inward from the upper left, and the far lip catches the sun
    if(!wide&&i>2&&j>2&&core>.02){var p=q-3*W-3,z2=D[p]>pad?-3:worn(u-2,v-2,D[p],A[p]);lit-=S.clamp((z-z2)*.10,-.05,.13)}
    d[o]=S.clamp(col[0]*lit,0,255);d[o+1]=S.clamp(col[1]*lit,0,255);d[o+2]=S.clamp(col[2]*lit*.985,0,255);d[o+3]=255*Math.max(core*.93,scuff)*smooth(0,.55,al)}
  g.putImageData(im,0,0);c.drawImage(t,x0,y0,W/K,H/K);free(t);
  // what's left lying on it: grit, and a few stones too set in to kick loose
  // in snow it's a line of boot prints, going and coming
  if(snowy&&!wide){for(k=2,q=0;k<n-1;k++){var p0=P[k-1],p1=P[k];q+=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);if(q<7||(p1[2]===undefined?1:p1[2])<.3)continue;q=0;var an=Math.atan2(p1[1]-p0[1],p1[0]-p0[0]),sd=k%2?-1:1;for(j=0;j<2;j++){var off=sd*2.6+(j?3.4:-3.2)+(r()-.5)*2,xx=p1[0]-Math.sin(an)*off,yy=p1[1]+Math.cos(an)*off;c.save();c.translate(xx,yy);c.rotate(an+(r()-.5)*.4);c.fillStyle='rgba(86,112,146,.42)';c.beginPath();c.ellipse(0,0,3.3,1.45,0,0,7);c.fill();c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.ellipse(.7,.9,3,1.1,0,0,3.14);c.fill();c.restore()}}return}
  for(k=0;k<n*(wide?1.6:.9);k++){q=P[r()*n|0];if((q[2]===undefined?1:q[2])<.6)continue;var rad=.25+r()*r()*(r()<.12?2.2:.8),xx=q[0]+(r()-.5)*w*(wide?.95:.7),yy=q[1]+(r()-.5)*w*(wide?.95:.7);c.fillStyle='rgba(50,40,26,.35)';c.beginPath();c.arc(xx+.5,yy+.6,rad*1.1,0,7);c.fill();c.fillStyle=css(mix(col,r()<.6?[236,228,208]:[90,78,60],.45),.9);c.beginPath();c.ellipse(xx,yy,rad*1.2,rad*.9,r()*3,0,7);c.fill()}}

/* ---------- The whole still picture ---------- */
function edgePath(c,fn,off,side,wob){c.beginPath();var end=side<0?-200:S.V+200;c.moveTo(-20,end);for(var u=-20;u<=S.U+20;u+=6)c.lineTo(u,fn(u)+off*side+(wob?Math.sin(u/17+off)*wob+Math.sin(u/7.3+off*2)*wob*.45+Math.sin(u/41+off)*wob*.8:0));c.lineTo(S.U+20,end);c.closePath()}
function stamp(c,sp,u,v,k){var w=sp.width/sp.pp*k,h=sp.height/sp.pp*k;c.drawImage(sp,u-w/2,v-h/2,w,h)}
// A small silhouette of everything that stands above the water, so the moving surface (water.js) can go around it
var solid=null;
function startSolid(){var k=canvas(700,300);solid=k.getContext('2d');solid.scale(.5,.5)}
function endSolid(){var k=solid.canvas;solid=null;return k}
function put(c,e,u,v,k,pp,sh,du,dv,flip,sx,sy){ // sprite with its shadow. flip mirrors it across the direction of the light, so the shading still holds
  if(flip||sx){(solid?[c,solid]:[c]).forEach(function(x){x.save();x.translate(u,v);if(flip)x.transform(0,1,1,0,0,0);x.scale(sx||1,sy||1)});put(c,e,0,0,k,pp,sh,flip?dv:du,flip?du:dv);c.restore();if(solid)solid.restore();return}
  var w=e.s.width/pp*k,h=e.s.height/pp*k;if(sh){c.globalAlpha=sh;var q=e.sh.k/pp*k,sw=e.sh.width*q*1.04,shh=e.sh.height*q*1.04;c.drawImage(e.sh,u-sw/2+du,v-shh/2+dv,sw,shh);c.globalAlpha=1}
  c.drawImage(e.s,u-w/2,v-h/2,w,h);if(solid)solid.drawImage(e.s,u-w/2,v-h/2,w,h)}
function noiseImage(w,h,fn){var k=canvas(w,h),x=k.getContext('2d'),im=x.createImageData(w,h),d=im.data,o=[0,0,0];for(var j=0;j<h;j++)for(var i=0;i<w;i++){fn(i/w*S.U,j/h*S.V,o);var q=(j*w+i)*4;d[q]=o[0];d[q+1]=o[1];d[q+2]=o[2];d[q+3]=255}x.putImageData(im,0,0);return k}

function paint(c,a){var A=a.look; // c is already in river coordinates
  while(keys.length>130){var old=cache[keys[0]];free(old.s);free(old.sh);delete cache[keys.shift()]} // only between scenes, so nothing in use disappears
  if(a.river.loop)return paintHook(c,a);
  var R=a.river,L=a.look,sea=a.season,pl=a.place||{},land=landOf(pl),pp=clamp(a.pp,.8,2.4),win=sea==='winter',r=S.rng(R.seed^77),N=root.Fish.noise(R.seed+21),i,j,u,v,
    cover=win?land.snow:land.snowBy&&land.snowBy[sea]||0,sn=cover>.4&&win?1:0,G=land.g[sea].map(hex),SN=SNOW.map(hex),dry=hex(land.dryc&&land.dryc[sea]||(win?land.g.winter[2]:'#c0a75c')),id=pl.scene||pl.id||'def';
  var stone=hex(land.rock),barc=hex(land.bar),bedc=hex(land.bed),barw=land.barw||1,tr=(land.tr||[18,38]).map(function(x){return x*TREE});

  /* Water over its bed */
  var W=[L.deep,mix(L.mid,L.deep,.5),L.mid,mix(mix(L.lite,L.mid,.55),bedc,.16),mix(L.lite,bedc,.3)],bed=bedc.map(function(x){return x*1.12});
  var bed0=noiseImage(700,300,function(u,v,o){
    var n=N(u*.021+3,v*.036+3),n2=N(u*.075+9,v*.11+9),q=clamp(R.depth(u,v)*5.2-.4+(n-.5)*.55,0,4),b=q|0,f=smooth(.22,.78,q-b),c0=W[4-b],c1=W[Math.max(0,3-b)],sh=clamp(1-q/2.6,0,1)*.44,lt=1+(n2-.5)*.10*(.4+sh*2);
    for(var k=0;k<3;k++){var x=c0[k]+(c1[k]-c0[k])*f;x+=(bed[k]*(.72+n2*.5)-x)*sh*(.35+n*.6);o[k]=clamp(x*lt,0,255)}});c.drawImage(bed0,0,0,S.U,S.V);free(bed0);
  // stones on the bottom, clearer where it's shallow
  var peb=[0,1,2,3,4,5].map(function(k){return get(['p',k,id,pp.toFixed(2)].join(),function(){return rock(8,900+k*7,pp,land.peb?hex(land.peb[k]):mix(mix(barc,stone,[.1,.5,.25,.8,.4,0][k]),[[0,0,0],[255,255,255]][k%2],[.12,.05,.02,.1,.1,.12][k]),{lichen:0,long:1,form:'round'})})});
  for(i=0;i<620;i++){u=r()*S.U;v=R.far(u)+r()*(R.near(u)-R.far(u));var dp=R.depth(u,v);if(dp>.62||!R.wet(u,v,3))continue;put(c,peb[i%6],u,v,.22+r()*r()*.75,pp,0);}
  // a wash over them so they sit under water
  c.globalAlpha=.5;var wash=noiseImage(350,150,function(u,v,o){var q=clamp(R.depth(u,v)*5.2-.4,0,4),b=Math.min(3,q|0),f=q-b,c0=W[4-b],c1=W[3-b];for(var k=0;k<3;k++)o[k]=c0[k]+(c1[k]-c0[k])*f});c.drawImage(wash,0,0,S.U,S.V);free(wash);c.globalAlpha=1;
  if(pl.weeds||id==='slough'&&!(R.lay&&R.lay.falls)){c.lineCap='round';for(i=0;i<(pl.weeds?230:80);i++){u=r()*S.U;v=R.far(u)+24+r()*(R.near(u)-R.far(u)-50);if(!R.wet(u,v,16)||lay&&N(u*.0045+70,v*.017+70)<.52)continue;weed(u,v,id==='lane'?[[70,100,34],[122,140,56],[38,66,24]]:id==='firehole'?[[92,140,30],[160,196,44],[44,74,22]]:[[38,84,52],[92,134,66],[22,60,48]])}}
  // one weed bed: strands from a few roots, combed downstream together, dark underneath and lit on top
  function weed(u,v,col){var roots=3+(r()*4|0),sway=(r()-.5)*9,long=34+r()*34,q,j,z;for(z=0;z<3;z++)for(q=0;q<roots;q++){var x=u+(q/roots-.5)*34+r()*6,y=v+Math.sin(q*2.4+u)*9;for(j=0;j<8;j++){var l=long*(.55+r()*.6)*(z===2?.8:1),fan=(j/7-.5)*(8+r()*5),y0=y+(r()-.5)*5,w=(z===0?1.7:1)*(.6+r()*.7),b1=sway+fan*.2+(r()-.5)*2.4,b2=-sway*.7+fan*.8+(r()-.5)*2.4;
      c.fillStyle=css(col[[2,0,1][z]],[.34,.34,.30][z]);c.beginPath();c.moveTo(x,y0);c.bezierCurveTo(x+l*.3,y0+b1-w,x+l*.65,y0+b2-w,x+l,y0+fan);c.bezierCurveTo(x+l*.65,y0+b2+w,x+l*.3,y0+b1+w,x,y0);c.fill()}}}

  startSolid();
  /* Ground, painted once for both banks. Snow lies in drifts, and only as deep as the place gets it. */
  var soil=mix(G[0],[92,74,50],.45),lush=hex(win?'#8d8358':sea==='fall'?'#9a9048':'#5c9344'),lim=.5+(.5-cover)*.62,ground=noiseImage(1050,450,function(u,v,o){
    var n=N(u*.016+40,v*.022+40)*.6+N(u*.06+7,v*.07+7)*.4,n2=N(u*.13+3+v*.05,v*.15+3-u*.04)*.6+N(u*.31+9-v*.1,v*.33+7+u*.1)*.4,n3=N(u*.012+80,v*.016+80)*.8+N(u*.05+30,v*.06+50)*.2,t=n*.8+n2*.3-.05,q=t<.5?mix(G[0],G[1],smooth(.05,.5,t)):mix(G[1],G[2],smooth(.5,.95,t)),k;
    q=mix(q,dry,smooth(.62-land.dry*.55,.95-land.dry*.4,n3+(n2-.5)*.10)*(.35+land.dry*.65));if(n3<.27)q=mix(q,soil,smooth(.27,.12,n3)*(land.dry>.7?.3:.6));
    if(land.strip){var dist=v<(R.far(u)+R.near(u))/2?R.far(u)-v:v-R.near(u);q=mix(q,mix(lush,G[1],n2*.35),land.strip*(1-smooth(26,52,dist+(n-.5)*46))*(win?.5:1))}
    var wh=cover>=1?1:cover?smooth(lim-.035,lim+.045,n3*.8+n*.2+(n2-.5)*.10):0,tx=.20;
    if(wh>0){var gx=N(u*.026+40.4,v*.036+40.4)-N(u*.026+40,v*.036+40),li=.62+gx*2.3+(n2-.5)*.06,w=li<.6?mix(SN[0],SN[1],smooth(.1,.6,li)):mix(SN[1],SN[2],smooth(.6,.9,li));q=mix(q,w,wh);tx=.20-.17*wh}
    for(k=0;k<3;k++)o[k]=q[k]*(1+(n2-.5)*tx)});
  var lay=R.lay,wide=R.near(700)-R.far(700); // how the run is laid out: LAYS and compose() in sim.js
  function barAt(u,side){if(lay){var w=0;if(barw>=.5)lay.bars.forEach(function(q){if(q[0]===side)w+=q[3]*(land.creekbar||1)*Math.max(wide,250)*Math.min(1,barw)*S.hump(u,q[1],q[2])});return w}return land.bars&&(!land.barSide||land.barSide===side)?land.bars*smooth(.42,.72,N(u*.0062+(side<0?4:27),7)):0} // wide gravel bars come and go along the bank
  [[R.far,-1],[R.near,1]].forEach(function(q){bank(q[0],q[1])});if(lay&&lay.isle)island(lay.isle);if(lay&&lay.isle2)island(lay.isle2);free(ground);
  // An island: cobble all round, heaviest at the head where floods pile it up, turf on top. The willows go on with the rest of the bushes
  function island(I){var F=S.rng(R.seed^0x3b1),k,q;
    function ring(x,off){x.beginPath();for(k=0;k<=90;k++){var t=k/90*6.2832,cx=Math.cos(t),sy=Math.sin(t),sq=1-clamp(off/8,0,1),px=(cx<0?-1:1)*Math.pow(Math.abs(cx),.8+.2*(1-sq))*(I[2]+off),py=(sy<0?-1:1)*Math.pow(Math.abs(sy),.75+.2*(1-sq))*(I[3]*(1-.22*cx)+off)+S.isleBend(cx),n=(N(cx*2.2+7,sy*2.2+7)-.5)*24+(N(cx*9+3,sy*9+3)-.5)*5;px+=cx*n;py+=sy*n;k?x.lineTo(I[0]+px,I[1]+py):x.moveTo(I[0]+px,I[1]+py)}x.closePath()}
    [[24,.12],[15,.16],[9,.2]].forEach(function(s){c.fillStyle=css(barc,s[1]);ring(c,s[0]);c.fill()});c.fillStyle='rgba(6,26,32,.28)';c.save();c.translate(3,5);ring(c,3);c.fill();c.restore();
    c.fillStyle=css(mix(barc,[40,46,46],.5));ring(c,2);c.fill();if(solid){solid.fillStyle='#000';ring(solid,0);solid.fill()}c.fillStyle=css(mix(barc,[60,60,54],.2));ring(c,-2);c.fill();c.fillStyle=css(barc);ring(c,-5);c.fill();
    if(!lay.turf){c.save();ring(c,3);c.clip();for(k=0;k<(lay.turf===0?2600:900);k++){var a=F()*6.28,d=1-Math.pow(F(),2)*.75;q=.08+Math.pow(F(),3)*.5;put(c,peb[k%6],I[0]+Math.cos(a)*I[2]*1.05*d-(F()<.35?I[2]*.3*F():0),I[1]+Math.sin(a)*I[3]*1.1*d+S.isleBend(Math.cos(a)*d),q,pp,q>.25?.3:0,1.6,1.4)}c.restore()}
    if(lay.turf===0)return; // new gravel, nothing growing on it yet
    var J=I;I=lay.turf?[J[0],J[1]-1,J[2]-7,J[3]-5]:[J[0]+20,J[1]-1,J[2]-46,J[3]-14];c.fillStyle=css(cover>.9?mix(SN[0],[90,110,130],.4):mix(soil,[40,30,18],.35),.9);ring(c,1.5);c.fill();c.save();c.translate(-.5,-1.5);ring(c,0);c.clip();c.drawImage(ground,0,0,S.U,S.V);
    for(k=0;k<420;k++){var x=I[0]+(F()*2-1)*I[2],y=I[1]+(F()*2-1)*I[3]+S.isleBend((x-I[0])/I[2]),l=4+F()*5;c.strokeStyle=css(cover>.9?mix([150,132,96],SN[1],F()):mix(mix(G[0],lush,.5),G[2],F()),.85);c.lineWidth=.8;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+l*.1,y-l*.6,x+(F()-.35)*l,y-l);c.stroke()}c.restore();I=J}
  function bank(fn,side){
    // shade on the water under the bank, wet stones, dry gravel, a cut edge, then turf
    c.fillStyle='rgba(6,26,32,.16)';edgePath(c,fn,side<0?-15:-6,side,2.2);c.fill();c.fillStyle='rgba(6,26,32,.2)';edgePath(c,fn,side<0?-8:-3,side,1.8);c.fill();
    var gr=barc,out=function(u){return fn(u)+side*barAt(u,side)};c.fillStyle=css(mix(gr,[40,46,46],.5));edgePath(c,fn,0,side,1.8);c.fill();c.fillStyle=css(mix(gr,[60,60,54],.2));edgePath(c,fn,4*barw,side,2);c.fill();c.fillStyle=css(gr);edgePath(c,fn,9*barw,side,2.4);c.fill();
    var n=760+(lay?1500*Math.min(1,barw):(land.bars||0)*16),k,turf=15.5*barw;for(k=0;k<n;k++){var u=r()*S.U,f=r(),v=fn(u)+side*(f*(turf+8+barAt(u,side))-3),z=.10+Math.pow(r(),3)*(barw<.5?.3:.62);
      // floods sort a bar: cobble in long drifts, sand between
      if(lay){var hi=smooth(.40,.66,N(u*.016+11,v*.03+4));if(barAt(u,side)>12){if(r()>.16+hi*.95)continue;z=.07+Math.pow(r(),2.2)*(.14+hi*.62)*(1.15-f*.55)}}
      put(c,peb[k%6],u,v,z,pp,z>.25?.3:0,1.6,1.4)}
    c.fillStyle=css(cover>.9?mix(SN[0],[90,110,130],.4):mix(soil,[40,30,18],.35),.9);edgePath(c,out,turf,side,3.6);c.fill();
    c.save();edgePath(c,out,turf+(barw<.5?4:2.5),side,3.9);c.clip();c.drawImage(ground,0,0,S.U,S.V);c.restore();
    grass(fn,side)}
  function grass(fn,side){
    var deep=side<0?Math.max(30,fn(700)+6):96,tone=[mix(G[0],win?[60,48,30]:[16,34,12],.3),mix(G[0],G[1],.55),mix(G[1],G[2],.5),mix(G[2],win?[236,222,180]:[230,236,160],.22),mix(dry,G[1],.3),mix(dry,[238,218,150],.35)],blade=(cover>.9&&win?[[150,132,96],[186,166,122],[128,112,82]]:tone).map(function(q){return css(q)}),paths=blade.map(function(){return new Path2D()}),
      allSnow=cover>.9&&win,tuft=land.tuft===undefined?1:land.tuft,n=allSnow?230:Math.round((land.dry>.3?46:40)*deep*tuft*(1-cover*.75)),k,b,cl,a,l;
    for(k=0;k<n;k++){var u=r()*S.U,near=k<Math.min(n*.4,1500),off=(near?15.5*barw-1+r()*7:15.5*barw+3+r()*deep)+barAt(u,side),v=fn(u)+side*off;if(v<-10||v>S.V+10)continue;cl=N(u*.035+60,v*.045+60);if(!near&&r()>cl*1.25)continue;
      var gold=!allSnow&&r()<land.dry*smooth(.35,.7,N(u*.012+80,v*.016+80)+.12),q=allSnow?r()*3|0:gold?4+(r()*2|0):r()*4|0,m=near?3:2+(r()*2|0);l=(near?4:2.8)+r()*(gold?4.2:2.6)*(win?1.2:1);
      for(b=0;b<m;b++){var x=u+(r()-.5)*3.4,lean=(r()-.42)*l*.8,dir=near&&side<0?.75:-.8;paths[q].moveTo(x,v);paths[q].quadraticCurveTo(x+lean*.25,v+dir*l*.6,x+lean,v+dir*l)}}
    c.lineCap='round';paths.forEach(function(p,q){c.strokeStyle=blade[q];c.lineWidth=q%3===0?.95:.75;c.globalAlpha=.8;c.stroke(p)});c.globalAlpha=1;
    if(!win&&land.reeds)for(k=0;k<70*land.reeds;k++){u=r()*S.U;v=fn(u)-side*(1+r()*7);if(N(u*.02+5,side*3+9)<.45)continue;c.strokeStyle=r()<.5?css(mix(G[0],[30,60,30],.3)):css(G[2]);c.lineWidth=.9;c.beginPath();for(b=0;b<11;b++){a=u+(r()-.5)*17;l=6+r()*7;var yy=v+(r()-.5)*5,le=(r()-.4)*5;c.moveTo(a,yy);c.quadraticCurveTo(a+le*.2,yy-l*.6,a+le,yy-l)}c.stroke()}
    if((sea==='spring'||sea==='summer')&&land.flowers){var fl=land.fc||FLOWERS;for(k=0;k<190*land.flowers;k++){u=r()*S.U;v=fn(u)+side*(20*barw+4+barAt(u,side)+r()*deep);cl=N(u*.03+90,v*.04+90);if(cl<(land.flowers>2?.44:.55))continue;var f=fl[(cl*31|0)%fl.length],fr=1.05+r()*.7;c.fillStyle='rgba(20,40,16,.3)';c.beginPath();c.arc(u+.8,v+.8,fr,0,7);c.fill();c.fillStyle=f;c.beginPath();c.arc(u,v,fr,0,7);c.fill()}}
    // leaves and needles on the ground
    var lc=sea==='fall'?['#c4481f','#dd9a2c','#8a4a1c','#e8b84a']:['#8a6238','#a67a48','#6b4a2a','#b99058'],ln=(sea==='fall'?300*Math.max(land.dens,.3):0)+(land.litter||0)*(sea==='summer'?420:900)*(1-cover*.8);
    for(k=0;k<ln;k++){u=r()*S.U;v=fn(u)+side*(15.5*barw+r()*(deep+10)+barAt(u,side)*r());c.fillStyle=lc[r()*4|0];c.globalAlpha=.55+r()*.45;c.beginPath();c.ellipse(u,v,1.7,.95,r()*3,0,7);c.fill()}c.globalAlpha=1;
    if(allSnow&&side<0){ // a line of tracks across the snow
      var u0=150+r()*500,vv=fn(u0)-34-r()*10;for(k=0;k<34;k++){u=u0+k*13;v=Math.min(vv+Math.sin(k*.3)*5,fn(u)-27);c.fillStyle='rgba(96,124,152,.5)';c.beginPath();c.ellipse(u,v+(k%2?2.2:-2.2),1.9,1.2,0,0,7);c.fill()}}}

  /* Luck Lake, where Eagle Creek leaves it: open water at the head of the first run, with a narrow sand beach around it */
  var lake=id==='eagle'&&R.seed===S.hash('eagle:0'),wall=0;
  function shoreU(v){return 452+(R.far(452)-v)*.62+(N(v*.022+8,3)-.5)*46+(N(v*.09+4,9)-.5)*9}
  if(lake){wall=Math.max(shoreU(R.far(480)-30),470);var LW=1040,LH=400,lk=canvas(LW,LH),lx=lk.getContext('2d'),li=lx.createImageData(LW,LH),sand=[190,172,138],top=R.far(300)+44;
    for(j=0;j<LH;j++){v=j/LH*top;var su=shoreU(v);for(i=0;i<LW;i++){u=i/LW*760;var d=su-u,nn=N(u*.03+2,v*.04+6),e=d+(nn-.5)*12,k=(j*LW+i)*4,al=smooth(-30,-22,e)*smooth(R.far(u)+36,R.far(u)+4,v),q;if(al<=0)continue;
      if(e<2){var g1=N(u*.35+9,v*.35+9)*.45+N(u*1.3+4,v*1.3+7)*.55+(e<-6?0:.1);q=mix(sand,mix(sand,[80,62,40],.45),smooth(-9,-1,e));q=q.map(function(c){return c*(.9+g1*.2)})}
      else{var z=clamp(Math.min(e/30+(nn-.5)*.9,(R.far(u)+12-v)/20+.35),0,4),b=Math.min(3,z|0);q=mix(W[4-b],W[3-b],z-b);q=q.map(function(c){return c*(.97+nn*.07)})}
      li.data[k]=q[0];li.data[k+1]=q[1];li.data[k+2]=q[2];li.data[k+3]=255*al}}
    lx.putImageData(li,0,0);c.drawImage(lk,0,0,760,top);free(lk)}

  // the things here that stand up, for the view from where he's wading (view.js)
  var props=[];
  /* A downed log or two, half in the water, clear of the dock if there is one */
  var dockU=(land.extras||[]).indexOf('dock')<0?-1e4:556;
  var logs=[],tips=[],nl=lay&&lay.bridge?0:land.logs===undefined?(land.dens>.6?2:1):land.logs,over=null,sunny=null,dipper=null,frogs=null,cliff=null,hue=null,vents=null,sinter=null;for(i=0;i<nl;i++){u=nl>2?200+(i+r()*.7)*1000/nl:170+r()*300+i*(430+r()*200);if((!lake||u>wall+20)&&(dockU<0||u>dockU+50)&&R.rocks.every(function(o){return Math.hypot(o.u-u,o.v-R.far(u)-14)>o.r+46}))log(u,R.far(u)-2,.28+r()*.5,92+r()*56,7+r()*4)}
  function log(u,v,an,len,w,silver){logs.push(u);props.push({k:'log',u:u,v:v,a:an,l:len,w:w,silver:!!silver});tips.push({u:u+Math.cos(an)*len*.42,v:v+Math.sin(an)*len*.42,r:w+5,log:1});var k=r()*1e4|0;
    var e=get(['log',id,Math.round(u),sn,pp.toFixed(2)].join(),function(){return root.Nature.log(len*1.12,w*.92,an,k,pp,{snow:sn,moss:sn?0:land.moss*.8,water:A.mid,wood:silver?[196,190,180]:land.warm?[178,150,122]:0,bark:silver?[170,162,150]:[[88,68,50],[72,62,54],[104,78,54]][k%3]})});put(c,e,u,v,1,pp,.4,5,w*.6+2)}

  /* Boulders in the river */
  function boulder(o){if(o.isle||o.lodge||o.snag)return;var q=S.rng(o.s+5);function stoneAt(u,v,rad,sd,wet){var e=get(['r',sd,Math.round(rad),sn,id,pp.toFixed(2)].join(),function(){return rock(rad,sd+31,pp,stone,{wet:1,snow:sn,moss:sn?0:land.moss,warm:land.warm,form:land.rockform})});
      c.globalAlpha=.2;stamp2(e.sh,u+rad*.08,v+rad*.1,1.34*e.sh.k/pp);c.globalAlpha=.36;stamp2(e.s,u+rad*.04,v+rad*.06,1.3/pp);c.globalAlpha=1;if(!wet)put(c,e,u,v,1,pp,.42,rad*.26,rad*.22)}
    function stamp2(sp,u,v,k){c.drawImage(sp,u-sp.width*k/2,v-sp.height*k/2,sp.width*k,sp.height*k)}
    for(var k=0,m=q()*3|0;k<m;k++){var a=q()*6.283,rr=o.r*(.22+q()*.26),d=o.r*1.02+rr*.6;stoneAt(o.u+Math.cos(a)*d,o.v+Math.sin(a)*d,rr,o.s+7+k,q()<.45)}
    stoneAt(o.u,o.v,o.r*1.12,o.s)}
  R.rocks.forEach(boulder);

  /* Bushes and trees. A strip beside the far bank stays open for the animals. */
  var spots=[];if(lake)for(v=-20;v<R.far(400);v+=34)for(u=-20;u<shoreU(v)+34;u+=40)spots.push({u:u,v:v,r:36,skip:1});var kinds=land.trees,farD=R.far(700),gap=land.gap||52;
  var stones=[];
  function shoreRock(u,v,rad,col,mossy){if(rad>9)stones.push({u:u,v:v,r:rad,c:col||stone});var ee=get(['l',(u*7|0)%9,id,sn,col?col.join('.'):'',pp.toFixed(2)].join(),function(){return rock(rad>22?34:12,500+((u*7|0)%9)*13,pp,col||stone,{long:1,form:land.rockform,snow:sn,moss:sn?0:(mossy===undefined?land.moss*.8:mossy),warm:land.warm})});put(c,ee,u,v,rad/(rad>22?34:12),pp,.36,rad*.3,rad*.26);spots.push({u:u,v:v,r:rad*.9,skip:1})}
  // a big tree or two, leaning out over the tail of the pool and closing off the near corner
  if(lay&&!land.back)lay.big.forEach(function(q,n){var z=Math.min(92,tr[1]*q[3])*(pl.creek?.9:1);if(land.dens<.2&&n)return;spots.push({u:q[0],v:q[1]<0?R.far(q[0])-q[2]:R.near(q[0])+q[2]+(pl.creek?26:0),r:z,kind:q[4]||kinds[0][0],k:2+n*3,f:false,x:1.06,y:.98})});
  var pt,q0,EX=extras(),fence=!(lay&&(lay.bridge||lay.plank||lay.isle))&&(land.extras||[]).some(function(k){return/wall|fence/.test(k)});(land.extras||[]).forEach(function(k){EX[k]()});
  if(lay)EX.way();
  // something growing on an island, if nothing above has planted it
  if(lay&&lay.isle&&lay.plan&&!/thickets|fifty|clearing/.test(land.extras)){var IF=S.rng(R.seed^0x7d3),IB=[land.bushes[0][0]].concat(['willow','alder']);for(i=0;i<9;i++){pt=-.55+IF()*1.2;var ib=IB[i%3];if(BUSH[ib][sea]!==-1)spots.push({u:lay.isle[0]+pt*lay.isle[2]*.9,v:lay.isle[1]+S.isleBend(pt)+(IF()-.5)*lay.isle[3]*.8,r:(pl.creek?6:10)+IF()*(pl.creek?6:11),b:ib,k:IF()*5|0,f:IF()<.5,x:.9+IF()*.3,y:.9+IF()*.25})}}
  function pick(q){if(land.dens>.3&&r()<.035)return'snag';var t=0;for(var k=0;k<kinds.length;k++){t+=kinds[k][1];if(q<=t)return kinds[k][0]}return kinds[0][0]}
  // where trees stand on a composed run: down the far side but off its gravel bar, one grove behind the angler, open ground between
  function wooded(u,far){var w=1;if(lay.woods)return lay.woods(u,far);if(far){lay.bars.forEach(function(q){if(q[0]<0)w*=1-smooth(1.25,.8,Math.abs(u-q[1])/q[2])});return land.wild?Math.max(w,.8):w}w=lay.grove?smooth(960,1090,u)+smooth(70,20,u):smooth(470,330,u)+smooth(1330,1380,u);return land.wild&&Math.abs(u-lay.path)>210?1:w}
  function clear(u,v,rad){return spots.every(function(p){return Math.hypot(p.u-u,p.v-v)>(p.r+rad)*(p.b||p.skip?.86:land.dens>.9?.56:.64)})}
  var size=(tr[0]+tr[1])/56,nt=0,want=Math.round((58+Math.max(0,farD-90)*.42)*land.dens/Math.max(.55,size)/Math.pow(TREE,.55));
  for(i=0;i<want*22&&nt<want;i++){u=r()*S.U;var far=r()<(farD>150?.74:.6),z=r(),rad=(z<.26?tr[0]*(.42+r()*.4):z<.92?tr[0]*.8+r()*(tr[1]*.98-tr[0]*.8):tr[1]*(1.02+r()*.24))*(pl.creek?.94:1);
    if(land.back)v=far?r()*Math.max(8,farD-gap):S.V-6+r()*20;
    else if(land.line)v=far?R.far(u)-gap-rad*.7-Math.pow(r(),3)*farD:R.near(u)+34+rad*.55+Math.pow(r(),2)*62;
    else v=far?R.far(u)-gap-rad*.72-barAt(u,-1)*.6-r()*Math.max(26,farD-20):R.near(u)+Math.max(34,gap-14)+barAt(u,1)*.7+rad*.45+r()*62;
    if(v<-rad||v>S.V+rad)continue;
    if(lay&&!land.line&&r()>wooded(u,far))continue;
    if((land.open||land.dens<.4&&!land.line)&&N(u*.0075+13,(far?0:9)+3)<.48)continue;if(clear(u,v,rad)){spots.push({u:u,v:v,r:rad,kind:lay&&lay.wood&&lay.wood(u,far,r())||pick(r()),k:r()*VAR|0,f:r()<.5,x:.88+r()*.24,y:.88+r()*.24});nt+=Math.min(1,Math.pow(rad/(tr[0]+tr[1])*2,2)*(land.dens>.9?.55:.8))}}
  land.bushes.forEach(function(B){var many=B[1]/BUSH_K;for(i=0,j=0;i<many*8&&j<many;i++){u=r()*S.U;far=r()<.62;rad=((B[0]==='sage'?5:B[0]==='fern'?5:7)+r()*7)*BUSH_K;v=far?R.far(u)-40-barAt(u,-1)-r()*Math.max(20,farD-30):R.near(u)+25+barAt(u,1)+r()*62;if(v<-10||v>S.V+10||!clear(u,v,rad))continue;if(lay&&land.dens>.5&&!spots.some(function(p){return p.kind&&Math.hypot(p.u-u,p.v-v)<p.r+46}))continue;if(BUSH[B[0]][sea]===-1){j++;continue}spots.push({u:u,v:v,r:rad*(.8+r()*.5),b:B[0],k:r()*5|0,f:r()<.5,x:.85+r()*.3,y:.85+r()*.3});j++}});
  // loose rock on shore
  for(i=0;i<(land.land||7);i++){u=r()*S.U;far=r()<.62;v=far?R.far(u)-40-barAt(u,-1)-r()*Math.max(16,farD-40):R.near(u)+30+barAt(u,1)+r()*50;rad=4+r()*r()*13;if(clear(u,v,rad))shoreRock(u,v,rad)}
  spots.sort(function(a,b){return a.v-b.v}).forEach(function(p){if(p.skip)return;
    if(p.b)put(c,bushSprite(p.b,sea,p.k,pp,sn),p.u,p.v,p.r/BB,pp,win&&!BUSH[p.b].winter?.18:.36,p.r*.34,p.r*.3,p.f,p.x,p.y);
    else{var thin=p.kind==='snag'||p.kind==='burnt'||win&&LEAF[p.kind]===undefined,fine=p.r>54&&pp<2?pp*1.8:pp; // the biggest trees are painted finer, or a wide screen shows their pixels
      put(c,treeSprite(p.kind,sea,p.k,fine,sn),p.u,p.v,p.r/BR,fine,thin?.22:.42,p.r*.5,p.r*.42,p.f,p.x,p.y)}});

  /* The things you'd know a place by */
  function extras(){
    function built(key,make){return builtAt(pp,key,make)}
    function set(e,u,v,sh,k){setDown(c,e,u,v,sh,k)}
    function dirt(x,y,a,b,col,al){wornGround(c,N,x,y,a,b,col,al)}
    function track(P,w,col){footpath(c,N,P,w,col,r)}
    function keep(u,v,rad){spots.push({u:u,v:v,r:rad,skip:1})}
    // a graded gravel road along the picture: pale, washboarded, two darker wheel tracks and a loose crown. half: half its width
    function gravel(P,half,col,F){var k,q,x,y,w=S.U+20,h,lo=1e9,hi=0;P.forEach(function(p){lo=Math.min(lo,p[1]);hi=Math.max(hi,p[1])});lo-=half+8;h=Math.ceil(hi+half+8-lo);var K=Math.min(pp,1.5),t=canvas(w*K|0,h*K|0),g=t.getContext('2d'),im=g.createImageData(t.width,t.height),d=im.data,i,j;
      for(i=0;i<t.width;i++){x=i/K-10;var mid=P[Math.min(P.length-1,Math.max(0,Math.round((x+10)/6)))],nx=P[Math.min(P.length-1,Math.max(0,Math.round((x+10)/6)+1))],m=mid[1]+(nx[1]-mid[1])*S.clamp((x-mid[0])/6,0,1),e1=half+(N(x*.06+3,4)-.5)*9+(N(x*.3+3,9)-.5)*4,e2=half+(N(x*.06+30,14)-.5)*9+(N(x*.3+30,19)-.5)*4;
        for(j=0;j<t.height;j++){y=j/K+lo-m;var a=smooth(0,5,(y<0?e1+y:e2-y)+(N(x*.7,y*.7+50)-.5)*5);if(a<=0)continue;var n=N(x*.03+7,y*.10+6),f=N(x*.9+5,y*.9+5),r0=Math.abs(Math.abs(y)-half*.42),l=.95+(n-.5)*.20+(f-.5)*.20-smooth(half*.24,half*.08,r0)*.09+smooth(half*.72,half,Math.abs(y))*-.10;q=(j*t.width+i)*4;d[q]=col[0]*l;d[q+1]=col[1]*l;d[q+2]=col[2]*l;d[q+3]=255*a}}
      g.putImageData(im,0,0);c.drawImage(t,-10,lo,w,h);free(t);for(k=0;k<420;k++){q=P[F()*P.length|0];y=(F()<.6?(F()<.5?-1:1)*half*(.75+F()*.3):(F()-.5)*half*.4);x=.4+F()*F()*1.3;dot(q[0]+F()*6+.5,q[1]+y+.6,x,'rgba(60,54,40,.35)');dot(q[0]+F()*6,q[1]+y,x,css(mix(col,F()<.5?[255,252,240]:[150,140,120],.5)))}}
    function wavy(y0,amp,w,col,al){c.strokeStyle=css(col,al);c.lineWidth=w;c.beginPath();for(var u=-10;u<=S.U+10;u+=14){var y=y0(u);u<0?c.moveTo(u,y):c.lineTo(u,y)}c.stroke()}
    function shade(fn,al){c.save();c.translate(3.5,4);c.globalAlpha=al||.28;c.fillStyle=c.strokeStyle='#0b1f22';fn(1);c.restore();c.globalAlpha=1;fn(0)}
    /* Parts used by more than one stretch */
    // a plank bridge, with the path to both ends of it. lay.plank: [u, half width], lay.rails: 1 puts a stockman's fence down both sides
    function boards(){var F=S.rng(R.seed^0x3a1),k,q,P,u=lay.plank[0],y0=R.far(u)-34,len=R.near(u)-R.far(u)+68,w=lay.plank[1],e=built(['plank',Math.round(len),w,sn],function(B,p){return B.plank(Math.min(p,2),7,len,w,sn)}),z=Math.min(pp,2),x0=u-w-24,wd=w*2+74,o=canvas(wd*z,(len+58)*z),g=o.getContext('2d');
      [[-20,y0+10],[y0+len-10,S.V+20]].forEach(function(e,i){P=[];for(q=0;q<=40;q++){var t=q/40;P.push([u+Math.sin(t*3+i)*(i?26*t:26*(1-t)),S.lerp(e[0],e[1],t)])}track(P,lay.rails?26:22,cover>.9?mix(SN[0],SN[1],.5):mix(G[0],[172,144,102],.8));for(q=0;q<41;q+=8)keep(P[q][0],P[q][1],16)});
      for(q=y0;q<y0+len;q+=24)keep(u,q,w+4);
      g.setTransform(z,0,0,z,-x0*z,-(y0-14)*z);g.globalAlpha=.42;g.drawImage(e.sh,u+e.x+9,y0+e.y+11,e.w,e.h);g.globalAlpha=1;g.drawImage(e.s,u+e.x,y0+e.y,e.w,e.h);
      if(lay.rails){var c0=c,s0=solid;c=g;solid=null;[-1,1].forEach(function(sd){var x=u+sd*(w+1);for(k=0;y0+6+k*62<y0+len;k++)[0,1].forEach(function(j){rail(x+(F()-.5)*2+j*sd*2.4,y0+4+k*62-3,x+(F()-.5)*2+j*sd*2.4,Math.min(y0+len-2,y0+4+k*62+66),4.4,9+j*4,F)});for(k=0;y0+4+k*62<y0+len;k++){dot(x+4,y0+7+k*62,4.4,'rgba(10,28,28,.3)');dot(x,y0+4+k*62,3.7,css(mix([150,132,104],[60,46,34],.5)));dot(x-.7,y0+3.3+k*62,2.7,css(sn?[238,244,250]:[186,168,136]))}});c=c0;solid=s0}
      over={c:o,u:x0,v:y0-14,w:wd,h:len+58,u0:u-w,u1:u+w}}
    // long grass hanging over both edges, thick in some places and gone in others. o.side: only that bank
    function offroad(u){return lay&&lay.road&&Math.abs(u-lay.road[0])<lay.road[1]+10}
    function fringe(F,n,k,o){o=o||{};for(var i=0;i<n;i++){var sd=o.side||(i%2?-1:1),u=F()*S.U;if(N(u*.012+sd*7,4)<(o.gap||.40)||sd>0&&Math.abs(u-lay.path)<80||offroad(u)||o.bars&&barAt(u,sd)>10||cliff&&sd<0&&u>cliff[0]-20&&u<cliff[1])continue;tuft(u,(sd<0?R.far(u):R.near(u))-sd*(F()*F()*(o.back||20)-4),F,k*(.8+F()*.5))}}
    // color lying in the grass: straw, needles, bare dirt
    function patches(F,n,cols,wd,ht,al){for(var i=0;i<n;i++){var u=F()*S.U,v=i%3?F()*(R.far(u)-40):R.near(u)+40+F()*140,col=cols[i%cols.length];if(cover>.9)col=SN[1];dirt(u,v,wd*(.6+F()*.8),ht*(.6+F()*.8),mix(col,G[1],F()*.5),al)}}
    // bunchgrass standing in the open, each clump with its own shade
    function bunch(F,n,k){for(var i=0;i<n;i++){var u=F()*S.U,v=F()<.62?F()*(R.far(u)-10):R.near(u)+26+barAt(u,1)+F()*130;if(N(u*.018+3,v*.03+20)<.44||stones.some(function(p){return p.r>20&&Math.hypot(p.u-u,p.v-v)<p.r})||Math.abs(u-lay.path-(v-R.near(u))*.4)<18&&v>R.near(u)||offroad(u)||cliff&&v<R.far(u)&&u>cliff[0]&&u<cliff[1])continue;if(cover<.9)dot(u+2,v+2.4,3.4,'rgba(40,34,10,.16)');tuft(u,v,F,(k||1)*(.5+F()*.7))}}
    // loose rock along the edge of the water. side 0: both banks. sz: the biggest. o.at, o.w: gathered around a spot. o.off: where not to
    function strew(F,n,tone,side,sz,o){o=o||{};for(var i=0;i<n;i++){var sd=side||(i%2?-1:1),u=o.at===undefined?F()*S.U:o.at+(F()+F()-1)*o.w,q=2.5+F()*F()*sz;if(sd>0&&Math.abs(u-lay.path)<66&&!o.on||o.off&&o.off(u,sd))continue;shoreRock(u,sd<0?R.far(u)-q*.15-F()*(o.back||20):R.near(u)+q*.15+F()*(o.back||20),q,mix(tone[i%tone.length],stone,F()*.35),sn?0:o.moss)}}
    // rock standing up in blocks, lowest first so each one looms over the one in front. inside(u,v): how far in, above 0 is rock. sz: [big, middle, small]
    function buttress(F,key,n,x0,x1,inside,tone,sz,o){o=o||{};var L=[],i,q,u,v;for(i=0;i<n*10&&L.length<n;i++){q=i<n?sz[0]*(.7+F()*.6):i<n*4?sz[1]*(.7+F()*.6):sz[2]*(.7+F()*.6);u=x0+F()*(x1-x0);v=F()*(R.far(u)+10)-14;if(o.near)v=R.near(u)-4+F()*(S.V+20-R.near(u));if(inside(u,v)<.2||L.some(function(p){return Math.hypot(p[0]-u,(p[1]-v)*1.2)<(p[2]+q)*(q<sz[1]?.5:.62)}))continue;L.push([u,v,q])}
      c.save();if(!o.near){c.beginPath();c.moveTo(-40,-40);for(u=-40;u<=S.U+40;u+=5)c.lineTo(u,R.far(u)+1+(N(u*.06,9)-.5)*7);c.lineTo(S.U+40,-40);c.clip()}
      L.sort(function(a,b){return b[1]-a[1]}).forEach(function(p,i){var m=p[2]>sz[1]*1.1?i%7:7+i%5,rad=m<7?60:34,fine=Math.min(pp,1.6);put(c,get([key,m,i%tone.length,sn,fine.toFixed(1)].join(),function(){return rock(rad,3300+m*37+(R.seed%7)*3,fine,tone[i%tone.length],{form:o.form||'block',snow:sn,moss:sn?0:o.moss||0,warm:o.warm||0,big:1})}),p[0],p[1],p[2]/rad,fine,.36,p[2]*.18,p[2]*.2,F()<.5,.8+F()*.25,1+F()*(o.tall===undefined?.35:o.tall));keep(p[0],p[1],p[2]*.8)});c.restore()}
    // the shade a wall throws on the water under it
    function gloom(a,b,deep){c.fillStyle='rgba(3,20,22,.20)';for(var q=0;q<4;q++){c.beginPath();c.moveTo(a,R.far(a)-2);for(var u=a;u<=b;u+=8)c.lineTo(u,R.far(u)+(8+q*deep)*smooth(a,a+90,u)*(b>S.U?1:1-smooth(b-90,b,u))+Math.sin(u*.06+q)*2+(N(u*.03,q*.3)-.5)*12);for(u=b;u>=a;u-=8)c.lineTo(u,R.far(u)-2);c.fill()}}
    // a hillside of broken rock coming down to the river. T: [from u, to u]. o: outcrop's look
    function rubble(F,T,tone,col,n,sz){function open(x,y){return Math.min(smooth(T[0]-20,T[0]+150,x+y*.5+(N(x*.03,y*.03)-.5)*70),T[1]>S.U?1:1-smooth(T[1]-130,T[1]+30,x-y*.3+(N(x*.03+9,y*.03)-.5)*70))*1.5-.55+(N(x*.012+4,y*.02+9)-.5)*1.1+(N(x*.05+13,y*.05+8)-.5)*.5}
      set(built(['rubble',R.seed,sn,sea],function(B,p){return B.outcrop(Math.min(p,1.4),R.seed%5000,S.U+20,250,col,{sn:sn,green:win?[128,116,78]:mix(G[0],G[1],.5),fall:.02,inside:function(x,y){return Math.min(open(x-10,y),(R.far(clamp(x-10,0,S.U))+4-y)/18)}})}),-10,-8);
      for(var k=0;k<n;k++){var u=T[0]-60+F()*(Math.min(T[1],S.U)-T[0]+100),v=F()*(R.far(u)+4);if(open(u,v)<-.3)continue;if(F()<.3)v=R.far(u)-10+F()*18;shoreRock(u,v,4+F()*F()*F()*sz,mix(tone[k%tone.length],stone,F()*.3),0)}return open}
    // loose rock run down off a ridge, stone by stone: fine stuff high up, the big ones rolled to the bottom, thinning into the grass. T: [from u, to u]
    function scree(F,T,tone,n){var k,u,v,L=[];function on(u,v){return Math.min(smooth(T[0]-30,T[0]+60,u),1-smooth(T[1]-190,T[1]+30,u+v*.35+(N(u*.02,v*.02+5)-.5)*150))}
      for(k=0;k<90;k++){u=S.lerp(Math.max(-20,T[0]),T[1],F());v=F()*R.far(u);if(on(u,v)>.3)dirt(u,v,50+F()*50,20+F()*20,cover>.9?SN[1]:mix(tone[k%tone.length],[120,104,88],.35+F()*.3),.55)}
      for(k=0;k<n;k++){u=S.lerp(Math.max(-20,T[0]),T[1]+30,F());v=F()*(R.far(u)+4);if(on(u,v)<F())continue;var t=v/R.far(u);L.push([u,v,2.4+Math.pow(F(),3)*(6+t*t*24)+F()*3])}
      L.sort(function(a,b){return a[2]-b[2]}).forEach(function(p,k){shoreRock(p[0],p[1],p[2],mix(tone[k%tone.length],stone,F()*.35),0)})}
    // bare bank too steep to hold grass, from lay.sand. o.tone recolors it, o.lip leaves out what's slid off the top
    function sandface(F){var A=lay.sand,a=A[0],b=A[1],k,q,u,v,hi=0;for(u=a;u<=S.U;u+=20)hi=Math.max(hi,R.far(u));cliff=A;
      set(built(['sand',R.seed,sn,sea],function(B,p){return B.sandbank(Math.min(p,1.5),R.seed%5000,b-a,hi+14,{sn:sn,tone:land.sandtone,green:win?[132,116,76]:mix(G[0],G[1],.5),line:function(x){return R.far(Math.min(a+x,S.U+20))-hi}})}),a,-12);
      c.fillStyle='rgba(20,18,8,.16)';for(q=0;q<3;q++){c.beginPath();c.moveTo(a+60,R.far(a+60)-1);for(u=a+60;u<=S.U+20;u+=8)c.lineTo(u,R.far(u)+(8+q*11)*smooth(a+60,a+260,u)+(N(u*.03,q*.3)-.5)*16);for(u=S.U+20;u>=a+60;u-=8)c.lineTo(u,R.far(u)-1);c.fill()}
      for(u=a+70;u<S.U+30;u+=26)for(v=R.far(u)-8;v>-20;v-=30)keep(u,v,24);
      for(k=0;k<8;k++){u=a+150+k*76+F()*40;v=R.far(u)*(.14+F()*.6);q=8+F()*9;dirt(u+2,v+4,q*1.5,q*.9,[66,46,26],.6);dirt(u,v,q*1.3,q*.75,cover>.9?SN[0]:mix(lush,G[0],.5),.95);for(var j=0;j<11;j++)tuft(u+(F()-.5)*q*2,v+(F()-.5)*q*.9,F)}}
    // the river running thin over bare rock. It's broken into long plates that sit at different heights, with slots between them. T: [from u, to u, plate length, plate width]
    function floor(T,pale,al){var x0=T[0]-60,w0=T[1]-T[0]+120,z=Math.min(pp,1.6),y0=1e9,y1=0,u,v,a,b,k,pl=T[2]||150,pw=T[3]||40,H=S.hash;for(u=x0;u<x0+w0;u+=10){y0=Math.min(y0,R.far(u));y1=Math.max(y1,R.near(u))}
      var o=canvas(w0*z,(y1-y0)*z),g=o.getContext('2d'),im=g.createImageData(o.width,o.height),d=im.data,wt=mix(L.mid,L.deep,.4),jit={};
      function cell(i,j){var q=i+','+j;return jit[q]||(jit[q]=[N(i*7.13+3,j*3.7+1),N(i*2.9+40,j*5.3+17),N(i*5.7+80,j*9.1+33),N(i*3.3+11,j*7.7+60)].map(function(n){return clamp((n-.5)*2.1+.5,0,1)}))}
      for(b=0;b<o.height;b++)for(a=0;a<o.width;a++){u=x0+a/z;v=y0+b/z;var f=R.far(u),n=R.near(u);if(v<f+1||v>n-1)continue;
        var n1=N(u*.018+5,v*.03+5),n2=N(u*.12+3,v*.16+9),n3=N(u*.42+1,v*.42+6),px=(u+(n1-.5)*50+(n2-.5)*7)/pl,py=(v-u*.10+(N(u*.012,8)-.5)*60+(n1-.5)*18+(n2-.5)*6)/pw,ci=Math.floor(px),cj=Math.floor(py),d1=9,d2=9,W=null,W2=null,wx=0,wy=0,p,q,C;
        for(p=-1;p<2;p++)for(q=-1;q<2;q++){C=cell(ci+p,cj+q);var dx=px-(ci+p+.15+C[0]*.7),dy=py-(cj+q+.15+C[1]*.7),dd=Math.hypot(dx,dy);if(dd<d1){d2=d1;W2=W;d1=dd;W=C;wx=dx;wy=dy}else if(dd<d2){d2=dd;W2=C}}
        var e=d2-d1+(n3-.5)*.05,in0=Math.min(u-T[0],T[1]-u)/90+(N(u*.02+30,v*.045+3)-.46)*3;in0+=(W[3]-.5)*1.1;var A=smooth(0,.55,in0)*al*smooth(0,56,Math.min(a,o.width-a)/z+(n2-.5)*30);if(A<=0)continue;
        // how high it stands, tipped a little one way, the lit side to the upper left; low ones go under
        var hi=clamp(W[2]*.8+(W[0]-.5)*wx*.5+(n1-.5)*.4+.1,0,1),bev=smooth(.20,.04,e),l=.66+hi*.42+(n2-.5)*.26+(n3-.5)*.24-bev*(wx*.4+wy)*.40,slot=smooth(.085,.01,e)*smooth(.10,.45,Math.abs(W[2]-W2[2])+(n2-.5)*.3);
        var t=.62-.44*hi+(n1-.5)*.2,s=mix(pale,[92,100,46],smooth(.50,.72,n1*.4+n2*.6)*.55),r0=(b*o.width+a)*4;for(k=0;k<3;k++)d[r0+k]=clamp((s[k]*l*(1-t)+wt[k]*t)*(1-slot*.5),0,255);d[r0+3]=255*A*(1-slot*.12)}
      g.putImageData(im,0,0);c.drawImage(o,x0,y0,w0,y1-y0);if(!hue)hue=canvas(S.U,S.V);g=hue.getContext('2d');g.globalAlpha=.8;g.drawImage(o,x0,y0,w0,y1-y0);free(o)}
    // brush standing right along the water. side, from u, to u, [[kind, share]], how much of it
    /* Sedge and wet meadow grass along a bank: a bright uneven band that thins out up the slope and stands in the water at its foot. deep: how far back it runs */
    function sedge(F,side,a,b,deep,much){var fn=side<0?R.far:R.near,P=win?[[112,100,64],[158,144,98],[196,182,134]]:sea==='fall'?[[94,98,40],[146,140,58],[190,176,92]]:sea==='spring'?[[62,100,38],[112,150,56],[166,192,96]]:[[56,94,34],[100,140,46],[156,182,84]],k,j,u,v,q,n=(b-a)*(much||1);
      function wide(u){return deep*(.45+1.1*N(u*.011+side*13,5))*(.8+.4*N(u*.05+side*5,9))}
      function off(u){return offroad(u)||side>0&&Math.abs(u-(lay?lay.path:702))<26||cliff&&side<0&&u>cliff[0]&&u<cliff[1]}
      if(cover<.9)for(k=0;k<n*.16;k++){u=a+F()*(b-a);if(off(u))continue;v=fn(u)+side*(barAt(u,side)+4+F()*wide(u)*.8);dirt(u,v,16+F()*20,7+F()*9,mix(P[F()*2|0],P[1],F()*.6),.62)}
      for(k=0;k<n*2.3;k++){u=a+F()*(b-a);if(off(u))continue;q=Math.pow(F(),1.25);v=fn(u)+side*(barAt(u,side)-(barAt(u,side)<8?6:0)+q*wide(u));if(N(u*.045+side*3,v*.06+22)<.27+q*.12)continue;
        if(stones.some(function(p){return p.r>12&&Math.hypot(p.u-u,p.v-v)<p.r*.9}))continue;var lean=(side<0?1.35:-1.05)+(N(u*.02+7,v*.03+2)-.5)*2.4,tone=N(u*.03+61,v*.04+61)*.7+F()*.3,wet=q<.05;
        if(k%3===0){c.fillStyle='rgba(12,28,10,.17)';c.beginPath();c.ellipse(u+2,v+2.4,5,2.6,0,0,7);c.fill()}
        for(j=0;j<6;j++){var an=lean+(F()-.5)*1.7,l=(6+F()*9)*(wet?.8:1),x=u+(F()-.5)*8,y=v+(F()-.5)*5,f=clamp(tone+(F()-.5)*.45,0,1);c.strokeStyle=css(f<.5?mix(P[0],P[1],f*2):mix(P[1],P[2],f*2-1),wet?.7:.92);c.lineWidth=.5+F()*.7;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(an)*l*.55,y+Math.sin(an)*l*.4,x+Math.cos(an)*l+1.5,y+Math.sin(an)*l*.85);c.stroke();if(solid&&wet&&j<2){solid.strokeStyle='#000';solid.lineWidth=c.lineWidth;solid.beginPath();solid.moveTo(x,y);solid.quadraticCurveTo(x+Math.cos(an)*l*.55,y+Math.sin(an)*l*.4,x+Math.cos(an)*l+1.5,y+Math.sin(an)*l*.85);solid.stroke()}}}}
    // moss a hand deep over the top of a rock, in cushions, leaving the steep faces bare
    function mossOn(u0,back,rad,F){if(sn)return;var v0=R.far(u0)-back,k,t,d,x,y;for(k=0;k<150;k++){t=F()*6.283;d=Math.sqrt(F())*rad*.80;x=u0+Math.cos(t)*d;y=v0-rad*.10+Math.sin(t)*d*.78;if(N(x*.035+5,y*.045+18)+(1-d/rad)*.22<.50)continue;
      put(c,get(['moss',k%5,pp.toFixed(2)].join(),function(){return crown(6,900+k%5,pp,['#3a5a1e','#6f9434','#b0cc5c'],{m:3,reach:.5,sz:.5,cl:.2,open:.05})}),x,y,.55+F()*.75,pp,.22,.8,1)}}
    // alders with their feet in the grass and their boughs out over the water: [u, side, size]
    function boughs(F,L){L.forEach(function(o,i){spots.push({u:o[0],v:(o[1]<0?R.far(o[0]):R.near(o[0]))+o[1]*(barAt(o[0],o[1])+o[2]*.42),r:o[2],kind:'redalder',k:i*3+1,f:i%2>0,x:1.06,y:.96})})}
    function brushline(F,side,a,b,list,much){var u,q,x,i,fn=side<0?R.far:R.near;for(u=a;u<b;u+=(9+F()*11)/(much||1)){if(side>0&&Math.abs(u-(lay?lay.path:702))<74||N(u*.014+side*9,6)<.34)continue;q=12+F()*13;x=F();i=0;while(i<list.length-1&&(x-=list[i][1])>0)i++;if(win&&BUSH[list[i][0]].winter===-1)continue;spots.push({u:u,v:fn(u)+side*(barAt(u,side)+3+q*.35+F()*22),r:q,b:list[i][0],k:F()*5|0,f:F()<.5,x:.9+F()*.3,y:.88+F()*.26})}}
    // a thread of clear water off the hill, stuffed with cress, from lay.seep: [u, v] where it rises
    function springrun(F,S0,plain){var Q=S0||lay.seep,P=[],k,q,u,v,a,b,sd=S.hash('run'+Q[0]+R.seed)%997,end=Q[0]+44,y0=Q[1]-46,y1=R.far(end)+10,wd=11*(plain||1),x0=Q[0]-130,w0=300,z=Math.min(pp,1.8),o=canvas(w0*z,(y1-y0)*z),g=o.getContext('2d'),im=g.createImageData(o.width,o.height),d=im.data,ice=win&&cover>.9;
      // it wanders, splits around a hummock and comes back, pools up where it's flat and thins to nothing where it isn't
      function mid(v){var t=clamp((v-y0)/(y1-y0),0,1);return S.lerp(Q[0]-60+(sd%5-2)*22,end,t)+(N(v*.017+sd,3)-.5)*86*(1-t*.55)+(N(v*.07+sd,8)-.5)*17}
      function hw(v){return wd*(.34+Math.pow(N(v*.035+sd,17),1.4)*1.5)*smooth(y0,y0+44,v)}
      for(b=0;b<o.height;b++){v=y0+b/z;var m=mid(v),h=hw(v),sp=smooth(.50,.66,N(v*.02+sd,40))*wd*1.7;for(a=0;a<o.width;a++){u=x0+a/z;var n1=N(u*.12+sd,v*.12),n2=N(u*.5,v*.5+sd),e1=Math.abs(u-m-sp)-h,e2=Math.abs(u-m+sp)-h*.7,e=Math.min(e1,sp>1?e2:e1)+(n1-.5)*7+(n2-.5)*2.4;if(e>wd*1.6)continue;
        var C,A;if(e<0){C=ice?mix([196,214,226],[232,240,246],n1):mix([84,104,92],[34,56,54],smooth(0,-wd*.7,e));if(!ice&&n2>.66&&n1>.52)C=mix(C,[176,196,196],.55);A=smooth(0,-1.6,e)*.94}else{C=win?[104,88,58]:mix([58,64,36],mix(lush,G[0],.4),smooth(0,wd,e));A=.62*smooth(wd*1.6,0,e)*(.6+n1*.6)}
        q=(b*o.width+a)*4;var l=.88+n2*.24;d[q]=clamp(C[0]*l,0,255);d[q+1]=clamp(C[1]*l,0,255);d[q+2]=clamp(C[2]*l,0,255);d[q+3]=255*clamp(A,0,1)}}
      g.putImageData(im,0,0);c.save();c.beginPath();c.moveTo(x0,y0-5);for(u=x0;u<=x0+w0;u+=6)c.lineTo(u,R.far(u)+3);c.lineTo(x0+w0,y0-5);c.clip();c.drawImage(o,x0,y0,w0,y1-y0);c.restore();free(o);
      for(k=0;k<=40;k++){v=S.lerp(y0+14,y1-8,k/40);P.push([mid(v),v,hw(v)])}
      if(!plain)for(k=0;k<120;k++){a=P[F()*40|0];cressAt(a[0]+(F()-.5)*a[2]*2.4,a[1]+(F()-.5)*9)}
      for(k=0;k<(plain?200:330);k++){a=P[F()*40|0];var s=F()<.5?-1:1;tuft(a[0]+s*(a[2]+3+F()*F()*12),a[1]+(F()-.5)*8,F,.4+F()*.55)}
      if(plain)for(k=0;k<16;k++){a=P[F()*40|0];shoreRock(a[0]+(F()-.5)*a[2]*2.6,a[1]+(F()-.5)*9,1.8+F()*F()*5,null,.2)}
      if(!plain)for(k=0;k<90;k++){u=Q[0]+40+F()*110;cressAt(u,R.far(u)+F()*F()*26)}for(k=0;k<41;k+=4)keep(P[k][0],P[k][1],12+P[k][2])}
    // a bank of bare dirt the current is still cutting, from lay.peat. cols: its layers, dark to light. roots: how many hang out of it
    function cutface(F,cols,roots,tall){var B=lay.peat,j,k,u,h,y,v;function up(u){return smooth(B[0],B[0]+110,u)*(1-smooth(B[1]-110,B[1],u))}
      // painted a spot at a time: damp and dark at the foot, dry and pale up top, cut by little gullies, clods sitting where they stopped
      var x0=B[0],w0=B[1]-B[0],y0=1e9,y1=0,z=Math.min(pp,1.6);for(u=x0;u<=B[1];u+=10){y0=Math.min(y0,R.far(u)-tall*1.5-6);y1=Math.max(y1,R.far(u)+5)}
      var o=canvas(w0*z,(y1-y0)*z),g=o.getContext('2d'),im=g.createImageData(o.width,o.height),d=im.data,a,b,q;
      for(b=0;b<o.height;b++)for(a=0;a<o.width;a++){u=x0+a/z;y=y0+b/z;h=up(u)*(tall+(N(u*.02,5)-.5)*tall*.9+(N(u*.11,8)-.5)*7);var t=(R.far(u)+2-y+(N(u*.3,y*.3)-.5)*1.6)/Math.max(1,h);if(t<0||t>1||h<4)continue;
        var gy=N(u*.16+(N(u*.03,y*.05)-.5)*3,y*.018+3),n1=N(u*.05,y*.09+7),f=N(u*.7,y*.7),cl=N(u*.24+9,y*.26+4),C=mix(cols[0],mix(cols[2],cols[3],smooth(.4,.9,t+(n1-.5)*.6)),smooth(.02,.5,t+(n1-.5)*.35)),l=.76+gy*.34+(f-.5)*.26+smooth(.60,.72,cl)*.18-smooth(.72,.80,cl)*.22-smooth(.86,1,t)*.34;if(cover>.9)C=mix(C,SN[1],smooth(.55,.7,n1)*.5);
        q=(b*o.width+a)*4;d[q]=clamp(C[0]*l,0,255);d[q+1]=clamp(C[1]*l,0,255);d[q+2]=clamp(C[2]*l,0,255);d[q+3]=255*smooth(0,.08,t)*smooth(1,.94,t)}
      g.putImageData(im,0,0);c.drawImage(o,x0,y0,w0,y1-y0);free(o);
      if(solid){solid.fillStyle='#000';for(u=B[0];u<=B[1];u+=6)solid.fillRect(u,R.far(u)-20,7,23)}
      
      for(k=0;k<roots;k++){u=B[0]+F()*(B[1]-B[0]);h=up(u)*tall;if(h<8||N(u*.012+60,2)<.44)continue;y=R.far(u)-h+1+F()*4;for(j=0;j<2;j++){c.strokeStyle=j?css([[150,126,94],[96,76,54],[178,158,126]][k%3],.95):'rgba(20,16,8,.4)';c.lineWidth=.7+(k%7===0?2.2:F()*1.2);c.beginPath();c.moveTo(u+(j?0:1.4),y+(j?0:1.6));c.quadraticCurveTo(u+(N(k*3,1)-.5)*14,y+h*.5,u+(N(k*5,2)-.5)*20,y+h*(.8+N(k*7,3)*.5));c.stroke()}}
      gloom(B[0],B[1],6);for(k=0;k<420;k++){u=B[0]-40+F()*(B[1]-B[0]+80);tuft(u,R.far(u)-up(u)*tall-F()*F()*18+1,F,.7+F()*.4)}}
    // a hardwood that has gone in roots and all, bare or nearly
    function downed(u,v,an,len,w,F){rootwad(u,v,an+3.14,w*2.3,F);log(u+Math.cos(an)*len*.5,v+Math.sin(an)*len*.5,an,len,w,1);log(u+Math.cos(an+.20)*len*.86,v+Math.sin(an+.20)*len*.86,an+.42,len*.44,w*.5,1);log(u+Math.cos(an-.16)*len*.80,v+Math.sin(an-.16)*len*.80,an-.36,len*.40,w*.45,1)}
    // leaves on the water in fall
    function leaves(F,n,cols){if(sea!=='fall')return;for(var k=0;k<n;k++){var u=F()*S.U,v=S.lerp(R.far(u)+6,R.near(u)-6,F()<.5?F()*.2:1-F()*.25);c.fillStyle=cols[k%cols.length];c.globalAlpha=.5+F()*.4;c.beginPath();c.ellipse(u,v,2.3,1.4,F()*3,0,7);c.fill()}c.globalAlpha=1}
    // a tree down so long it's half moss, with ferns and seedling hemlocks growing along it
    function nurse(u,v,a,l,w,k,F){var dx=Math.cos(a),dy=Math.sin(a),q,t,e=get(['nurse',id,k,R.seed,sn,pp.toFixed(2)].join(),function(){return root.Nature.log(l,w,a,R.seed%997+k*31,pp,{dry:1,snow:sn,moss:sn?0:1.15,wood:[120,100,80],bark:[74,58,42]})});put(c,e,u,v,1,pp,.42,6,6);for(q=-3;q<4;q++)keep(u+dx*l*.15*q,v+dy*l*.15*q,w+4);if(win)return;for(q=0;q<5;q++){t=(F()-.5)*l*.9;spots.push({u:u+dx*t+(F()-.5)*w,v:v+dy*t+(F()-.5)*w,r:7+F()*8,b:'fern',k:q,f:F()<.5,x:1,y:1})}}
    function oxeye(x,y){dot(x+1.2,y+1.6,1.9,'rgba(20,36,14,.28)');var r0=1.3+N(x*.7,y*.7)*1.1;dot(x,y,r0,'#f7f5ea');dot(x+.1,y+.1,r0*.32,'#dfb545')}
    // a two-track of loose sand that goes in one side of the river and out the other, from lay.ford: ruts worn a spot at a time, grass down the middle, wheel-churned edges
    function twotrack(T,F){var x0=T[0]-T[1]*3,w0=T[1]*6,z=Math.min(pp,1.5),o=canvas(w0*z,(S.V+20)*z),g=o.getContext('2d'),im=g.createImageData(o.width,o.height),d=im.data,a,b,q,sand=win&&cover>.9?[208,206,204]:[222,200,158],dk=win&&cover>.9?[150,140,130]:[176,146,104];
      function mid(v){return T[0]+Math.sin(v*.011+.6)*20+(N(v*.02,60)-.5)*18}
      for(b=0;b<o.height;b++){var v=b/z-10,m=mid(v);for(a=0;a<o.width;a++){var u=x0+a/z,f=R.far(u),n=R.near(u),wetd=Math.min(v-f,n-v),n1=N(u*.05+3,v*.04+3),n2=N(u*.22+7,v*.18+7),n3=N(u*.8,v*.8),off=u-m+(n1-.5)*16+(n2-.5)*5,lane=Math.abs(Math.abs(off)-T[1]*.42),al,C,edge=Math.exp(-Math.pow(wetd/40,2));
        var width=T[1]*(.24+.18*n1)+edge*T[1]*.62;al=smooth(width+5,width-4,lane+(n2-.5)*9);if(Math.abs(off)<T[1]*.3)al*=S.lerp(.35+.5*smooth(.4,.6,n2),1,edge);if(wetd>0)al=Math.max(al,.8*smooth(T[1]*1.1,T[1]*.4,Math.abs(off)+(n2-.5)*22))*(.55-smooth(10,110,wetd)*.33);
        if(al<.02)continue;var rut=Math.exp(-Math.pow(lane/(T[1]*.16),2)),tread=(N(u*.35,v*.9+4)-.5)*.22*rut;C=mix(sand,dk,clamp(rut*.75+(n1-.5)*.8+(n3-.5)*.3,0,1));if(wetd>-9)C=mix(C,[132,108,74],smooth(-9,2,wetd)*.6);
        var l=1+(n3-.5)*.16+tread;q=(b*o.width+a)*4;d[q]=clamp(C[0]*l,0,255);d[q+1]=clamp(C[1]*l,0,255);d[q+2]=clamp(C[2]*l,0,255);d[q+3]=255*al}}
      g.putImageData(im,0,0);c.drawImage(o,x0,-10,w0,S.V+20);if(hue){hue.save();hue.beginPath();for(u=x0;u<=x0+w0;u+=8)hue.lineTo(u,R.far(u));for(u=x0+w0;u>=x0;u-=8)hue.lineTo(u,R.near(u));hue.clip();hue.globalAlpha=.7;hue.drawImage(o,x0,-10,w0,S.V+20);hue.restore()}free(o);for(b=-10;b<S.V+10;b+=26)if(b<R.far(T[0])||b>R.near(T[0]))keep(mid(b),b,T[1]*1.05)}
    // rock laid in concrete from bank to bank, low in the middle where the river goes over, from lay.barrier
    function masonry(F){var B=lay.barrier,x=B[0],w=B[1],a=R.far(x)-34,b=R.near(x)+34,z=Math.min(pp,2),x0=x-w*1.6,w0=w*3.4,y0=a-10,h0=b-a+20,o=canvas(w0*z,h0*z),g=o.getContext('2d'),im=g.createImageData(o.width,o.height),d=im.data,i,j,q,k,cs=11.5,H=function(p,q,s){return clamp((N(p*7.3+s*31,q*5.1+s*17)-.5)*2+.5,0,1)};
      for(j=0;j<o.height;j++)for(i=0;i<o.width;i++){var u=x0+i/z,v=y0+j/z,e=Math.abs(u-x+(N(v*.03,4)-.5)*7)-w*.5+(N(u*.2,v*.12)-.5)*4,en=Math.min(v-a,b-v)+(N(u*.1,v*.1)-.5)*14;if(e>0||en<0)continue;
        var low=smooth(B[2]-6,B[2]+5,v+(N(u*.15,3)-.5)*6)*(1-smooth(B[3]-5,B[3]+6,v+(N(u*.15,9)-.5)*6)),px=(u+(N(u*.1,v*.1)-.5)*7)/cs,py=(v+(N(u*.1+9,v*.1)-.5)*7)/(cs*1.15),ci=Math.floor(px),cj=Math.floor(py),d1=9,d2=9,ck=0,dx1=0,dy1=0;
        for(var p=-1;p<2;p++)for(q=-1;q<2;q++){var dx=px-(ci+p+.12+H(ci+p,cj+q,1)*.76),dy=py-(cj+q+.12+H(ci+p,cj+q,2)*.76),dd=dx*dx+dy*dy;if(dd<d1){d2=d1;d1=dd;ck=H(ci+p,cj+q,3);dx1=dx;dy1=dy}else if(dd<d2)d2=dd}
        var seam=smooth(.05,.22,Math.sqrt(d2)-Math.sqrt(d1)),t3=N(u*.7,v*.7),C=mix([186,178,164],mix([158,128,108],mix([190,172,152],[148,138,130],ck),smooth(.2,.5,ck)),seam),l=1.02+(t3-.5)*.3+seam*(dx1*LX+dy1*LY)*.6+(N(u*.06,v*.06+3)-.5)*.24+smooth(-5,-1,e)*-.28;
        C=mix(C,[112,104,70],low*.5);if(cover>.9&&!low)C=mix(C,SN[1],smooth(.4,.55,N(u*.09,v*.09+20)));q=(j*o.width+i)*4;d[q]=clamp(C[0]*l,0,255);d[q+1]=clamp(C[1]*l,0,255);d[q+2]=clamp(C[2]*l,0,255);d[q+3]=255*smooth(0,-1.4,e)*smooth(0,3,en)*(1-low*.45)}
      g.putImageData(im,0,0);
      // it stands a few feet above the pool below, and its shade falls downstream
      c.fillStyle='rgba(8,18,16,.34)';for(q=0;q<3;q++){c.beginPath();c.moveTo(x,a+16);for(v=a+16;v<=b-10;v+=6)c.lineTo(x+(w*.5+4+q*4)*smooth(a+10,a+44,v)*(1-smooth(b-36,b-8,v))+(N(v*.06,q)-.5)*5,v);c.lineTo(x,b-10);c.fill()}
      c.drawImage(o,x0,y0,w0,h0);if(solid){solid.save();solid.beginPath();solid.rect(x0,y0,w0,B[2]-4-y0);solid.rect(x0,B[3]+4,w0,y0+h0-B[3]-4);solid.clip();solid.drawImage(o,x0,y0,w0,h0);solid.restore();solid.save();solid.globalAlpha=.8;solid.beginPath();solid.rect(x0,B[2]-4,w0,B[3]-B[2]+8);solid.clip();solid.drawImage(o,x0,y0,w0,h0);solid.restore()}if(hue){hue.save();hue.beginPath();hue.rect(x0,B[2]-4,w0,B[3]-B[2]+8);hue.clip();for(k=0;k<3;k++)hue.drawImage(o,x0,y0,w0,h0);hue.restore()}free(o);for(v=a;v<b;v+=20)keep(x,v,w)}
    // cedar posts and slack wire along lay.fence, some leaning, one or two gone
    function wirefence(F){var P=lay.fence,i,k,q,u,v,L=[];for(i=1;i<P.length;i++){var A=P[i-1],B=P[i],n=Math.round(Math.hypot(B[0]-A[0],B[1]-A[1])/46);for(k=0;k<n;k++){q=k/n;u=S.lerp(A[0],B[0],q)+(F()-.5)*5;v=S.lerp(A[1],B[1],q)+(F()-.5)*4;if(Math.abs(u-lay.path-(v-R.near(u))*.4)<30)L.push(null);else if(F()>.08)L.push([u,v,2.9+F()*1.2,(F()-.5)*6,-6-F()*4])}}
      for(i=1;i<L.length;i++){A=L[i-1];B=L[i];if(!A||!B)continue;for(k=0;k<3;k++){c.strokeStyle=k?'rgba(96,88,80,.8)':'rgba(20,28,14,.24)';c.lineWidth=k?.6:1.2;c.beginPath();q=k?k*1.3:-4;c.moveTo(A[0]+A[3]*.5,A[1]+A[4]*.5+(k?-q:5));c.quadraticCurveTo((A[0]+B[0])/2,(A[1]+B[1])/2+(k?2-q:7),B[0]+B[3]*.5,B[1]+B[4]*.5+(k?-q:5));c.stroke()}}
      L.forEach(function(p){if(!p)return;c.lineCap='round';c.strokeStyle='rgba(16,26,12,.32)';c.lineWidth=p[2]*1.7;ln(p[0],p[1],p[0]+8,p[1]+7);c.strokeStyle='#6b6156';c.lineWidth=p[2]*2;ln(p[0],p[1],p[0]+p[3],p[1]+p[4]);dot(p[0]+p[3],p[1]+p[4],p[2]*.98,cover>.9?'#eef2f6':'#b3a796');dot(p[0]+p[3]+.4,p[1]+p[4]+.4,p[2]*.42,'#857a6c');keep(p[0],p[1],7);for(q=0;q<4;q++)tuft(p[0]+(F()-.5)*8,p[1]+2+F()*3,F,.6)})}
    // trees at a set spacing wherever ok(u,v) says, thickest first. list: [kind, share]
    function wood(F,n,ok,lo,hi,list,near){for(var k=0;k<n;k++){var u=F()*(S.U+40)-20,v=near&&k%3===0?R.near(u)+34+F()*150:F()*(R.far(u)-20)-14,q=lo+F()*F()*(hi-lo),x=F(),i=0;if(!ok(u,v)||v>R.near(u)&&Math.abs(u-lay.path-(v-R.near(u))*.4)<44||spots.some(function(p){return p.kind&&Math.hypot(p.u-u,p.v-v)<(p.r+q)*.54||p.skip&&p.r>14&&Math.hypot(p.u-u,p.v-v)<p.r*.8}))continue;while(i<list.length-1&&(x-=list[i][1])>0)i++;spots.push({u:u,v:v,r:q,kind:list[i][0],k:k%5,f:F()<.5,x:.88+F()*.2,y:.9+F()*.2})}}
    // grass all over an island, shaggy at its edges
    function islegrass(F,I,n,k){for(var i=0;i<n;i++){var t=F()*6.283,a=i%3?.80+F()*.24:F();tuft(I[0]+Math.cos(t)*I[2]*a,I[1]+S.isleBend(Math.cos(t))+Math.sin(t)*I[3]*a,F,k)}}
    // still water left in the grass: dark, with weed at its edges, ice in winter
    function pondlet(x,y,a,b,s,F){var k,t,ice=win&&cover>.9;c.fillStyle='rgba(30,24,14,.5)';blob(x,y-1,a+3,b+3,s);c.fillStyle=css(ice?[206,222,234]:mix(A.deep,[30,44,40],.35));blob(x,y,a,b,s);c.save();blobPath(x,y,a,b,s);c.clip();for(k=0;k<9;k++){c.fillStyle=ice?'rgba(255,255,255,.35)':k%2?'rgba(120,140,70,.22)':'rgba(120,160,176,.14)';blob(x+(F()*2-1)*a*.8,y+(F()*2-1)*b*.7,a*(.12+F()*.25),b*(.14+F()*.2),k+s)}c.restore();
      for(k=0;k<a*1.5;k++){t=F()*6.283;var q=1+Math.sin(t*3+s)*.16+Math.sin(t*5+s*2)*.08;tuft(x+Math.cos(t)*a*q,y+Math.sin(t)*b*q-1,F,.5+F()*.4)}for(t=0;t<6.2;t+=.5)keep(x+Math.cos(t)*a*.7,y+Math.sin(t)*b*.6,a*.3)}
    // rock lies where it fell: most of it behind the pool, some at the far end, a little anywhere
    function heap(k,n){if(!lay||k%n===n-1)return r()*S.U;var at=k%3<2?lay.pool[0]-40:lay.grove?170:1240;return at+(r()+r()-1)*(k%3<2?250:170)}
    function quad(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
    return{
    // the footpath the angler came down
    way:function(){var P=[],q,x=lay.path,side=lay.grove?-1:1,from=lay.lane?lay.lane(x)-33:S.V+16,F=S.rng(R.seed^0x7a11),to=R.near(x)+6+barAt(x,1)*.35,sg=F()*6,col=cover>.9?mix(SN[0],SN[1],.5):land.dry>.4?mix(G[2],[216,196,158],.72):mix(G[0],[172,144,102],.84);if(lay.lane)side*=.35;if(cover<=.9)col=mix(col,mix(barc,[96,84,66],.18),smooth(18,60,barAt(x,1))*.8);
      function wob(t){return (Math.sin(t*4.2+sg)*11+Math.sin(t*9.7+sg*2)*4.5+(N(t*7+sg,3)-.5)*12)*Math.sin(t*3.1416)*(lay.lane?.5:1)}
      for(q=0;q<=90;q++){pt=q/90;P.push([S.lerp(x+92*side,x,Math.pow(pt,1.25))+wob(pt),S.lerp(from,to,pt),1-smooth(.86,1,pt)*.75])}
      // near the water people go their own ways, up or down, and it's hardly worn
      [-1,1].forEach(function(s){var a=P[s*side<0?66:73],B=[],l=70+F()*40;for(q=0;q<=40;q++){pt=q/40;var u=a[0]+s*l*pt,v=S.lerp(a[1],R.near(u)+12+barAt(u,1)*.5,Math.pow(pt,.8));B.push([u,v+(N(pt*5+s*9,sg)-.5)*8,(.62-.40*pt)])}track(B,13,col)});
      if(cover<.9&&!barAt(x,1))dirt(x,to+3,34,12,col,.4);track(P,23,col);
      // grass leans in over it from both sides
      if(cover<.9)for(q=0;q<150;q++){var i=F()*84|0,p=P[i],o=P[i+1];if(N(p[0]*.045+(q%2)*20,p[1]*.045+6)<.54)continue;var an=Math.atan2(o[1]-p[1],o[0]-p[0])+1.571,s=q%2?-1:1,e=(6+F()*8)*s;tuft(p[0]+Math.cos(an)*e,p[1]+Math.sin(an)*e,F,.4+F()*.35)}
      for(q=0;q<5;q++)keep(P[q*18][0],P[q*18][1],24)},
    // jammed drift logs, the stumps of the first cutting, lily pads on the lake and the gravel trail down to the creek
    rainforest:function(){var k,u,v,a,F=S.rng(R.seed^0x57cb);if(lake){sedge(F,-1,520,1410,40,1.1);sedge(F,1,-10,1410,44,1.1)}
      var jam=lake?1010:300+r()*620;for(k=0;k<4;k++){u=jam+(k-1.5)*30+r()*14;if(R.rocks.some(function(o){return Math.hypot(o.u-u-26,o.v-R.far(u)-22)<o.r+30}))continue;log(u,R.far(u)+2+r()*12,[.5,2.5,.12,1.1][k]+r()*.3,[104,84,92,66][k],[8,5.6,5,4.4][k])}
      [150,1130].forEach(function(x){u=x+r()*90;log(u,R.near(u)-3,-.45-r()*.5,84+r()*30,6+r()*2)});
      for(k=0;k<7;k++){u=90+k*200+r()*90;v=k%3?R.far(u)-52-r()*Math.max(20,farD-76):R.near(u)+46+r()*36;if(clear(u,v,26))stump(u,v,16+r()*11)}
      if(lake&&!win)for(k=0;k<34;k++){v=16+r()*(R.far(420)-60);u=shoreU(v)-34-r()*46;if(N(u*.03+50,v*.03+8)<.5)continue;a=r()*6.3;c.fillStyle='rgba(4,16,10,.3)';pad(u+1.2,v+1.4,5+r()*4,a);c.fillStyle=['#4f7f34','#6b9a42','#3f6c30'][k%3];pad(u,v,5+r()*4,a);if(sea==='summer'&&k%6===0){c.fillStyle='#f2c62e';c.beginPath();c.arc(u+5,v-2,2.8,0,7);c.fill()}}
      if(lake){var tp=[];for(k=0;k<=60;k++){a=k/60;var b=1-a;tp.push([b*b*b*640+3*b*b*a*690+3*b*a*a*650+a*a*a*702,b*b*b*(S.V+20)+3*b*b*a*(S.V-14)+3*b*a*a*(R.near(700)+40)+a*a*a*(R.near(704)+12)])}track(tp,32,[136,127,108]);for(k=0;k<90;k++){var t=r(),x=640*(1-t)+702*t+Math.sin(t*6)*8+(r()-.5)*11,y=S.V*(1-t)+(R.near(704)+12)*t;put(c,peb[k%6],x,y,.1+r()*.16,pp,0)}for(k=0;k<5;k++)keep(640+k*15,S.V-k*22,16)}
      // the grass below the lake: bright as paint, wet at the roots, right down into the water, with alder reaching out over it
      if(lake){boughs(F,[[620,-1,40],[985,-1,34],[1310,-1,46],[60,1,46],[1290,1,50]]);brushline(F,-1,540,1390,[['salmonberry',.6],['fern',.4]],.5)}
      function pad(x,y,q,a){c.beginPath();c.moveTo(x,y);c.arc(x,y,q,a+.3,a+6);c.closePath();c.fill()}
      // sawn a century ago or fifty years ago, soft with moss, hemlock seedlings growing out of the top
      function stump(x,y,q){var s=r()*9;c.fillStyle='rgba(6,20,14,.4)';blob(x+q*.4,y+q*.36,q*1.2,q*1.1,s);c.fillStyle=sn?'#cfdbe4':'#3f5a26';blob(x,y,q*1.18,q*1.12,s);c.fillStyle='#4b3a29';blob(x,y,q*.92,q*.88,s);c.fillStyle='#8b7355';blob(x-.4,y-.5,q*.8,q*.76,s);
        c.strokeStyle='rgba(60,42,24,.5)';c.lineWidth=.7;[.62,.46,.3,.15].forEach(function(f){c.beginPath();c.ellipse(x-q*.06,y-q*.04,q*f,q*f*.93,s,0,7);c.stroke()});for(var j=0;j<9;j++){var a=r()*6.3,d=q*(.45+r()*.6);put(c,get(['moss',j%5,pp.toFixed(2)].join(),function(){return crown(6,900+j,pp,['#3a5a1e','#6f9434','#b0cc5c'],{m:3,reach:.5,sz:.5,cl:.2,open:.05})}),x+Math.cos(a)*d,y+Math.sin(a)*d,.3+r()*.45,pp,.2,.6,.8)}
        if(q>19)put(c,treeSprite('whemlock',sea,(q*7|0)%9,pp,sn),x+q*.2,y-q*.1,q*.62/BR,pp,.4,3,3);keep(x,y,q+3)}},
    // mossy boulders shouldering right into the water
    boulderbank:function(){for(var k=0;k<62;k++){var up=k%2,u=heap(k,10),q=6+r()*r()*19*(k<8?1.5:1);shoreRock(u,(up?R.far(u)-4-r()*16:R.near(u)+7+r()*14),q)}},
    // the river's old bends, still holding water
    oxbow:function(){var ice=win&&cover>.9;(lay.old||[[460+r()*110,1,118],[960+r()*130,-1,140]]).forEach(function(o,n){var u=o[0],dn=o[1],w=o[2],v=(lay.old?R.far(u)-128:farD-74)-(dn>0?34:4),z=Math.min(2,pp),bw=w*2+80,bh=130,k=canvas(bw*z,bh*z),g=k.getContext('2d'),im=g.createImageData(k.width,k.height),d=im.data,i,j;
      function mid(x){var t=x/w;return dn*(1-t*t)*34+Math.sin(t*5+n)*4}
      function wide(x){var t=clamp(1-x*x/w/w,0,1);return(7+17*Math.pow(t,.55))*(.78+N(x*.045+30,n*9+2)*.5)*smooth(0,.16,t)}
      // how far from the water's edge a point is; inside is below zero
      function off(x,y){var a=Math.max(0,Math.abs(x)-w);return Math.hypot(Math.abs(y-mid(x))-wide(x)>0?Math.abs(y-mid(x))-wide(x):0,a)+(a?0:Math.min(0,Math.abs(y-mid(x))-wide(x)))+(N(x*.10+5,y*.12+n*7)-.5)*4+(N(x*.4,y*.4)-.5)*1.4}
      for(j=0;j<k.height;j++)for(i=0;i<k.width;i++){var x=i/z-bw/2,y=j/z-bh/2+dn*14,e=off(x,y),q=(j*k.width+i)*4,n1=N(x*.05+3,y*.07+3),n2=N(x*.3+3,y*.34+3),C,A=1;
        if(e<0){var dp=clamp(-e/10+(n1-.5)*.7,0,1);C=ice?mix([206,221,232],[142,176,200],dp):mix(mix(barc,L.mid,.45),mix(L.mid,L.deep,.75),smooth(0,.55,dp));
          if(ice){var ck=Math.abs(N(x*.045+50,y*.06+9)-.5);if(ck<.008)C=mix(C,[236,244,250],.8);C=mix(C,SN[2],smooth(.50,.62,N(x*.035+13,y*.05+41)*.7+N(x*.13+3,y*.17+1)*.2+n2*.1))}
          else{C=mix(C,[64,96,48],smooth(.56,.72,n1*.55+n2*.45)*.5*(1-dp*.5));if(e>-3.5&&y<mid(x))C=mix(C,[8,24,24],.45*smooth(-3.5,0,e))} // the near side of the bank shades it
          C=C.map(function(a){return a*(.94+n2*.12)})}
        else if(e<2.2){C=ice?mix(SN[0],[140,160,178],.4):mix([66,52,34],[104,86,56],n2);A=1}
        else{C=ice?SN[1]:mix(mix(lush,G[0],.35),mix(lush,G[1],.5),n2);A=(ice?.4:.85)*smooth(17,3,e+(n1-.5)*16)}
        d[q]=C[0];d[q+1]=C[1];d[q+2]=C[2];d[q+3]=255*A*smooth(0,.06,1-Math.max(Math.abs(i/k.width-.5),Math.abs(j/k.height-.5))*2)}
      g.putImageData(im,0,0);c.drawImage(k,u-bw/2,v-bh/2+dn*14,bw,bh);free(k);
      // sedges in clumps along the edge
      c.lineCap='round';for(k=0;k<130;k++){x=(r()*2-1)*(w+3);if(N(x*.06+9,n*5+3)<.42)continue;var sd=r()<.5?-1:1;y=v+mid(x)+sd*(wide(x)+r()*4);for(j=0;j<5;j++){var x0=u+x+(r()-.5)*5,l=4+r()*6;c.strokeStyle=css(win?mix([176,150,98],[120,98,60],r()):mix(mix(lush,G[0],.4),G[2],r()),.9);c.lineWidth=.6+r()*.5;c.beginPath();c.moveTo(x0,y+1);c.quadraticCurveTo(x0+(r()-.4)*2,y-l*.6,x0+(r()-.35)*6,y-l);c.stroke()}}
      for(k=-4;k<5;k++)keep(u+k*w/4,v+dn*34*(1-k*k/16),30)})},
    // willows and alders in the wet ground, on the island too if there is one
    thickets:function(){var F=S.rng(R.seed^0x51a7),I=lay.isle,k,t,q;thicket([[-1,40,520],[-1,880,1360],[1,30,400],[1,1080,1390]],F);
      if(I)for(k=0;k<I[2]/7;k++){t=-.62+F()*1.36;q=(pl.creek?8:12)+F()*(pl.creek?7:13);spots.push({u:I[0]+t*I[2]*.92,v:I[1]+S.isleBend(t)+(F()-.5)*I[3]*Math.sqrt(Math.max(.1,1-t*t)),r:q,b:F()<.7?'willow':'alder',k:F()*5|0,f:F()<.5,x:.9+F()*.3,y:.9+F()*.25})}
      clumps(F,90,7,8)},
    // an old field going back to birch and fern: hummocks gone, sedge along the edge
    clearing:function(){var F=S.rng(R.seed^0x51a7);EX.thickets();clumps(F,150,9,9);sward(F,700)},
    // a big Ozark spring coming in: a ring of low ledges, the water going from white to blue to green as it runs out, cress at the mouth and weed combed out below
    spring:function(){var F=S.rng(R.seed^0x51a7),V=lay.vent,k,q,j,u,v,g,x,y,a,d,f={u:0,v:0};
      c.save();edgePath(c,R.far,-1,-1,0);c.rect(-30,-210,S.U+60,S.V+420);c.clip('evenodd');
      function glow(x,y,a,b,col,al){c.save();c.translate(x,y);c.scale(1,b/a);g=c.createRadialGradient(0,0,0,0,0,a);g.addColorStop(0,css(col,al));g.addColorStop(.5,css(col,al*.62));g.addColorStop(1,css(col,0));c.fillStyle=g;c.fillRect(-a,-a,a*2,a*2);c.restore()}
      // its color, following the current down the far side until the river takes it in
      var T=[];x=V[0];y=V[1]+30;for(k=0;k<20;k++){T.push([x,y,92+k*5,62+k*2.4,.62*(1-k/20)]);for(q=0;q<3;q++){R.flow(x,y,f);d=Math.hypot(f.u,f.v)||1;x+=f.u/d*13;y+=f.v/d*13}}
      var pw=canvas(700,300),px=pw.getContext('2d'),pi=px.createImageData(700,300),pd=pi.data;for(j=0;j<300;j++)for(k=0;k<700;k++){u=k*2;v=j*2;a=1;for(q=0;q<20;q++){x=(u-T[q][0])/T[q][2];y=(v-T[q][1])/T[q][3];d=x*x+y*y;if(d<4)a*=1-T[q][4]*.42*Math.exp(-d*2.6)}a=1-a;if(a<.004)continue;q=(j*700+k)*4;d=N(u*.03+3,v*.05+8);
        g=mix([52,176,200],[124,224,228],clamp(a*1.2+(d-.5)*.5,0,1));pd[q]=g[0];pd[q+1]=g[1];pd[q+2]=g[2];pd[q+3]=255*clamp(a*(.95+(d-.5)*.4),0,.86)+F()}
      px.putImageData(pi,0,0);c.drawImage(pw,0,0,S.U,S.V);hue=pw;
      vent(c);px.setTransform(.5,0,0,.5,0,0);vent(px);function vent(to){var c0=c;c=to;glow(V[0],V[1]+16,62,44,[18,92,138],.85);glow(V[0],V[1]+12,30,20,[8,52,96],.8);c=c0}
      // sand kept rolling by the boil
      for(k=0;k<70;k++){a=F()*6.3;d=Math.sqrt(F());c.fillStyle='rgba(222,240,232,'+(.12+F()*.3).toFixed(2)+')';c.beginPath();c.arc(V[0]+Math.cos(a)*d*26,V[1]+14+Math.sin(a)*d*15,.6+F()*1.3,0,7);c.fill()}
      // weed, each strand let out along the current
      c.lineCap='round';for(k=0;k<150;k++){u=V[0]-80+F()*620;v=R.far(u)+16+F()*F()*150;if(!R.wet(u,v,8)||N(u*.011+4,v*.022+7)<.42||Math.hypot(u-V[0],v-V[1])<62)continue;
        for(q=0;q<8;q++){x=u+(F()-.5)*24;y=v+(F()-.5)*13;c.strokeStyle=css([[74,150,44],[40,104,40],[128,186,62],[26,78,44]][q%4],.5);c.lineWidth=.9+F()*1.5;c.beginPath();c.moveTo(x,y);for(j=0;j<5;j++){R.flow(x,y,f);d=Math.hypot(f.u,f.v)||1;x+=f.u/d*(5+F()*5);y+=f.v/d*(5+F()*5)+(F()-.5)*1.5;if(!R.wet(x,y,3))break;c.lineTo(x,y)}c.stroke()}}
      c.restore();R.rocks.forEach(boulder);
      // the ledge it comes out from under, stepping back into the hill
      [[-44,190],[-22,215],[0,176]].forEach(function(o,i){u=V[0]-o[1]*.5-14+i*9;ledge(u,R.far(V[0])+o[0],o[1])});
      [[528,16],[546,11],[700,17],[716,10],[566,8],[688,9]].forEach(function(o){shoreRock(o[0],R.far(o[0])-3,o[1],mix(stone,[190,186,170],.4),.8)});
      // cress: solid mats in the slack on both sides of the mouth, small ones out in the current
      [[500,30,46],[742,30,52],[790,14,60],[846,8,44],[470,16,30]].forEach(function(o){for(k=0;k<o[2]*2.6;k++){a=F()*6.3;d=Math.sqrt(F());u=o[0]+Math.cos(a)*d*o[2]*1.1;v=R.far(o[0])+o[1]*.4+Math.sin(a)*d*o[1]*.9;if(v<R.far(u)-2)v=R.far(u)+F()*6;mat(u,v,1)}});
      [[560,214,13],[704,206,11],[812,214,14],[664,232,8]].forEach(function(o){c.fillStyle='rgba(6,30,34,.28)';blob(o[0]+4,o[1]+4,o[2]*1.5,o[2]*.9,o[0]);for(k=0;k<o[2]*2;k++){a=F()*6.3;d=Math.sqrt(F());mat(o[0]+Math.cos(a)*d*o[2]*1.4,o[1]+Math.sin(a)*d*o[2]*.8,.8)}});
      function mat(x,y,z){put(c,get(['cress',k%6,sn,win,pp.toFixed(2)].join(),function(){return crown(6,S.hash('cress'+k%6),pp,win?['#24401f','#4f7a38','#86a65a']:['#235a22','#4d9636','#98cc5e'],{m:3,reach:.5,sz:.46,cl:.24,open:.1})}),x,y,z*(.55+F()*.7),pp,.25,1,1.2,F()<.5,.8+F()*.4,.8+F()*.4);
        if((sea==='spring'||sea==='summer')&&F()<.55)for(var i=0;i<3;i++)dot(x+(F()-.5)*8,y+(F()-.5)*7,.8+F()*.5,'rgba(248,250,244,.9)')}
      for(k=0;k<6;k++)keep(V[0]-90+k*36,R.far(V[0])-24,36);keep(V[0],V[1]+40,60);clumps(F,60,7,7)},
    // The Falls: a floor of bare bedrock with an inch or two of water sliding over it, cracked along its joints, broken off in a ragged edge
    shelf:function(){var F=S.rng(R.seed^0x51a7),P=lay.falls[0],s0=lay.shelf[0]+70,pale=[170,164,138],k,q,x,y,u,v;
      function edge(v){return P[0]+P[3]*(v-P[1])+6*Math.sin(v*.055+P[0])+2*Math.sin(v*.29)-4+(N(3,v*.035)-.5)*34+Math.round((N(7,v*.06)-.5)*5)*4}
      function n0(u,v){return N(u*.045+2,v*.05+6)}
      var w=Math.round((P[0]+30-s0)*pp),h=Math.round(400*pp),y0=R.far(500)-60,im0=canvas(w,h),x0=im0.getContext('2d'),im=x0.createImageData(w,h),d=im.data;
      for(var b=0;b<h;b++)for(var a=0;a<w;a++){u=s0+a/pp;v=y0+b/pp;var e=edge(v)-u,ins=Math.min(v-R.far(u),R.near(u)-v),al=smooth(0,190,u-s0+(N(u*.012,v*.016)-.5)*150+(n0(u,v)-.5)*50)*smooth(-1,1.5,e)*smooth(2,20,ins);if(al<=0)continue;
        var n1=N(u*.018+5,v*.03+5),n2=N(u*.12+3,v*.16+9),n3=N(u*.42+1,v*.42+6),lv=u*.0125+v*.0022+(n1-.5)*2.6+(n2-.5)*.35,st=lv-Math.floor(lv),
          // long joints running down the river, broken here and there by short cross cracks
          j2=(v-u*.13+(N(u*.012,8)-.5)*70+(n2-.5)*7)/67,i2=Math.floor(j2+.5),cr=N(u*.02+i2*9,i2*3)>.36?Math.abs(j2-i2)*67:9,j1=(u+v*.3+Math.floor(j2)*61+(n2-.5)*9)/138,i1=Math.floor(j1+.5),cq=Math.min(cr,N(i1*7.3,Math.floor(j2)*5.1)>.42?Math.abs(j1-i1)*138:9),l=.80+n1*.18+n2*.14+(n3-.5)*.12+smooth(.0,.10,st)*.08-(1-smooth(.0,.06,st))*.40;
        if(cq<3.4)l*=.42+cq*.17;l*=1+.22*smooth(12,2,e);var C=mix(pale,[96,116,84],smooth(.5,.74,n1*.6+n2*.4)*.55),wt=mix(L.lite,L.mid,.3),k0=(b*w+a)*4,t=.30+.25*smooth(60,170,e);
        for(k=0;k<3;k++)d[k0+k]=clamp(C[k]*l*(1-t)+wt[k]*t*(.85+n2*.2),0,255);d[k0+3]=255*al*.94}
      x0.putImageData(im,0,0);
      // the drop itself: its shadow in the plunge, then the lit lip
      c.save();c.lineCap='round';[[26,.10],[17,.14],[9,.24]].forEach(function(o){c.strokeStyle='rgba(3,24,32,'+o[1]+')';c.lineWidth=o[0];c.beginPath();for(v=R.far(630)+8;v<R.near(630)-6;v+=4)c.lineTo(edge(v)+o[0]*.5,v);c.stroke()});c.restore();
      c.drawImage(im0,s0,y0,w/pp,h/pp);free(im0);
      // slabs that have let go and lie where they landed
      for(k=0;k<9;k++){v=R.far(640)+30+F()*(R.near(640)-R.far(640)-60);u=edge(v)+14+F()*46;q=6+F()*13;c.globalAlpha=.5;put(c,get(['slabd',k,sn,pp.toFixed(2)].join(),function(){return rock(12,640+k*13,pp,mix(pale,[70,110,110],.45),{long:1,form:'slab'})}),u,v,q/12,pp,.3,3,4);c.globalAlpha=1}
      // the same bed coming out of both banks
      ledge(470,R.far(560)-8,150);ledge(520,R.far(580)-34,96);for(k=0;k<16;k++){u=500+F()*150;q=5+F()*F()*14;shoreRock(u,k%2?R.far(u)-2-F()*14:R.near(u)+4+F()*16,q,mix(stone,[190,186,166],.4),sn?0:.4)}
      clumps(F,60,7,7)},
    // stacked limestone, stepping down to the river
    bluff:function(){cliff=lay.bluff;var beds=land.beds||[214,205,184],a=lay.bluff[0],b=lay.bluff[1],goes=b>S.U?1:-1,k,q,u,hi=0,deep,x0=Math.max(a,0),x1=Math.min(b,S.U);for(u=x0;u<=x1;u+=20)hi=Math.max(hi,R.far(u));
      // a real bluff is bigger than the picture: it goes off the top and out one side, and only its low end shows
      var lo=1e9;for(u=x0;u<=x1;u+=20)lo=Math.min(lo,R.far(u));deep=Math.round(Math.max(hi,lo+40)+34);var at0=goes>0?a:b;
      set(built(['bluff',R.seed,sn,sea],function(B,p){return B.strata(Math.min(p,1.3),R.seed,b-a,deep,4,beds,{sn:sn,big:1,runs:goes,moss:land.wallMoss===undefined?.42:land.wallMoss,green:win?[138,128,84]:mix(G[0],G[1],.6),drop:21,line:function(x){return R.far(clamp(a+x,-20,S.U+20))-R.far(at0)}})}),a,R.far(at0)-1-deep);
      // its shade on the water, deepest under the middle
      var x2=a>0?x0+30:-20;c.fillStyle='rgba(3,26,34,.26)';for(q=0;q<4;q++){c.beginPath();c.moveTo(x2,R.far(x2)-2);for(u=x2;u<=x1;u+=8)c.lineTo(u,R.far(u)+(14+q*15)*(goes>0?smooth(a+20,a+260,u):smooth(b-20,b-260,u))+Math.sin(u*.05+q)*3);for(u=x1;u>=x2;u-=8)c.lineTo(u,R.far(u)+2);c.fill()}
      for(k=x0;k<=x1;k+=26)for(q=20;q<R.far(k)+10;q+=34)keep(k,R.far(k)-q,24);
      // cedars hanging on to the ledges and trees along its foot. They're full-grown, which is what tells you how high it is
      for(q=0;q<13;q++){u=S.lerp(goes>0?a+90:x0+20,goes>0?x1-10:b-90,(q+.2+r()*.6)/13);k=q%3;spots.push({u:u,v:k?R.far(u)*(k===1?.18:.50)+r()*14:R.far(u)-9,r:k?11+r()*7:13+r()*8,kind:k?'cedar':null,b:k?null:'alder',k:q%5,f:q%2>0,x:1,y:1})}
      for(q=0;q<7;q++){u=(goes>0?a+34:b-60)+(r()-.5)*110;spots.push({u:u,v:R.far(u)-30-(q+r())/7*(farD-30),r:28+r()*20,kind:q%2?'oak':'cedar',k:q,f:q%2>0,x:1,y:1})}},
    // cedars undercut by the current, lying out over the water
    sweepers:function(){for(var k=0;k<7;k++){var u=150+k*175+r()*90,near=k%3===2,fn=near?R.near:R.far,sd=near?-1:1;if(near?u>420&&u<1000:dockU>0&&u<dockU+90)continue;var tip={u:u+32+r()*20,v:fn(u)+sd*(24+r()*12)};
        c.strokeStyle='#5b4a38';c.lineWidth=9;c.lineCap='round';c.beginPath();c.moveTo(u-8,fn(u)-sd*16);c.lineTo(tip.u,tip.v);c.stroke();
        for(var q=0;q<4;q++){var f=.25+q*.25;put(c,treeSprite('cedar',sea,(k+q)%5,pp,sn),u-8+(tip.u-u+8)*f,fn(u)-sd*16+(tip.v-fn(u)+sd*16)*f,(27-q*4.2)/BR,pp,.36,5,6)}}},
    // a log cabin mostly out of the picture, its dock, and the long wooden guide boat of this river tied up just upstream
    dock:function(){var u=dockU,v=R.far(u),q,k,yard=v-26,top=yard-81*CABIN,bow=196,bv=R.far(340)+25;
      dirt(u+20,v-40,210,60,cover>.9?SN[0]:mix(soil,G[1],.35),cover>.9?.5:.75);
      c.globalAlpha=.3;c.fillStyle='#0a1a1c';c.beginPath();c.ellipse(bow+148,bv+9,146,27,0,0,7);c.fill();c.globalAlpha=1;
      set(built(['dock',sn],function(B,p){return B.dock(p*DOCK*.8,5,34,sn)}),u,yard,.4,DOCK);
      set(built(['boat',sn],function(B,p){return B.boat(p*BOAT*.7,5,sn)}),bow,bv,.4,BOAT);
      set(built(['cabin',sn,Math.round(top)],function(B,p){return B.cabin(p*CABIN*.72,5,sn,-top/CABIN-3)}),u-46*CABIN,top,.4,CABIN);props.push({k:'cabin',u:u,v:yard},{k:'dock',u:u,v:yard},{k:'boat',u:bow,v:bv});
      // stern line, slack, to the nearest post
      k=u-15.2*DOCK;q=yard+32*DOCK;[[4,'rgba(8,22,24,.35)',3],[3.2,'#6f5f48',0],[1.8,'#cdbb96',-.4]].forEach(function(l){c.strokeStyle=l[1];c.lineWidth=l[0];c.lineCap='round';c.beginPath();c.moveTo(bow+127*BOAT,bv+l[2]);c.quadraticCurveTo(bow+127*BOAT+16,bv+26+l[2],k,q+l[2]);c.stroke()});
      c.strokeStyle='#cdbb96';c.lineWidth=1.8;c.beginPath();c.arc(k,q,5.6,0,7);c.stroke();
      logs.push(bow+20,bow+140,bow+260,u);for(k=u-150;k<=u+190;k+=42){keep(k,20,46);keep(k,66,44);keep(k,yard-16,30)}keep(u,v-10,40)},
    // granite worn round as loaves
    domes:function(){for(var k=0;k<17;k++){var up=k%6!==5,u=heap(k,5),q=(k<7?34:18)+r()*24,v=up?R.far(u)-44-q*.7-r()*Math.max(10,farD-90):R.near(u)+42+q*.6+r()*30;shoreRock(u,v,q,mix(stone,[236,196,170],(k%3)*.16),0);for(var j=0;j<3;j++){var a=r()*6.3;shoreRock(u+Math.cos(a)*q*1.1,v+Math.sin(a)*q*.8,5+r()*8,stone,0)}}},
    // Cheesman Canyon: Pikes Peak granite, split off the walls and worn round, some of it as big as a shed. It sits in the river's edge and the river goes round it
    canyon:function(){var L=lay.giants,k,q,F=S.rng(R.seed^0x51a7),duff=win&&cover>.9?null:[176,104,52];
      if(!L){L=[];for(k=0;k<13;k++){var fr=k%4!==3,rd=44+F()*F()*62;L.push([fr?-1:1,(k+.2+F()*.6)/13*1400,k%5===2?120+F()*40:rd*.86,rd])}L=L.filter(function(p){return p[0]<0||p[1]<430||p[1]>1010})}
      // years of orange needles, drifted up against the rock
      if(duff)for(k=0;k<26;k++){var du=F()*S.U,up=F()<.7,dv=up?R.far(du)-34-F()*farD*.8:R.near(du)+34+F()*50;dirt(du,dv,34+F()*46,12+F()*20,mix(duff,[120,74,44],F()*.6),.34)}
      var tone=[[206,166,134],[178,156,138],[220,184,146],[196,158,136]];
      giants(L,tone,F,0,1);
      if(!lay.giants)return;
      // the old silver pine that came down in some flood and never left
      log(1084,R.near(1084)-26,3.62,280,21,1);
      dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}})},
    // lower Cheesman: granite worn smooth, lying where the river can slide along it
    whaleback:function(){var F=S.rng(R.seed^0x51c1),k,u,v,q,tone=[[214,172,142],[200,158,130],[222,184,154]],duff=cover>.9?null:[176,112,62];
      if(duff)for(k=0;k<44;k++){u=F()*S.U;v=F()<.7?R.far(u)-30-F()*farD*.85:R.near(u)+34+F()*56;dirt(u,v,40+F()*50,14+F()*20,mix(duff,[204,160,108],F()*.7),.38)}
      lay.slabs.slice().sort(function(a,b){return b[2]-a[2]}).forEach(function(p,i){var rad=p[3],u=p[1],v=p[0]<0?R.far(u)-p[2]:R.near(u)+p[2],fine=Math.min(pp,1.5,230/rad),e=get(['whale',i,Math.round(rad),sn,fine.toFixed(2)].join(),function(){return rock(rad,4100+i*53,fine,tone[i%3],{form:'slab',snow:sn,moss:0,warm:1,big:1,long:1})});
        // its foot goes on under the water, pale and then gone
        c.save();c.beginPath();c.rect(-20,R.far(u)-60,S.U+40,R.near(u)-R.far(u)+120);c.clip();for(var z=0;z<7;z++){c.globalAlpha=.075;var w=e.s.width/fine*(1.05+z*.03),h=e.s.height/fine*(1.05+z*.03);c.drawImage(e.s,u-w/2+Math.sin(z*2)*3,v-h/2-p[0]*rad*.022*z,w,h)}c.restore();c.globalAlpha=1;
        put(c,e,u,v,1,fine,.42,rad*.10,rad*.10);for(var a=0;a<6.2;a+=.7)keep(u+Math.cos(a)*rad*.55,v+Math.sin(a)*rad*.4,rad*.34);keep(u,v,rad*.4);stones.push({u:u,v:v,r:rad*.8,c:tone[i%3]})});
      giants(lay.giants,tone,F,0,1);
      for(k=0;k<90;k++){u=F()*S.U;var sd=k%2?-1:1;if(sd>0&&Math.abs(u-lay.path)<70)continue;q=3+F()*F()*15;v=sd<0?R.far(u)-q*.1-F()*22:R.near(u)+q*.1+F()*20;if(stones.some(function(p){return p.r>50&&Math.hypot(p.u-u,p.v-v)<p.r*1.1}))continue;shoreRock(u,v,q,mix(tone[k%3],stone,F()*.6),0)}
      // rabbitbrush, yellow at the end of summer
      if(!win&&sea!=='spring')drifts(F,16,9,goldenrod);clumps(F,130,9,8);sward(F,500);thicket(lay.willows,F);
      log(420,R.near(420)-10,3.5,150,12,1);dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}})},
    // South Park: nothing but grass
    dream:function(){var F=S.rng(R.seed^0x51c3),k,u,v,q,I=lay.isle,straw=win?[186,164,116]:sea==='spring'?[168,162,96]:sea==='fall'?[206,160,86]:[212,184,108],red=win?[150,110,70]:[178,116,62];
      for(k=0;k<54;k++){u=F()*S.U;v=k%3?F()*(R.far(u)-44):R.near(u)+44+F()*140;dirt(u,v,60+F()*110,9+F()*14,mix(straw,k%5?G[1]:red,F()*.5),.42)}
      undercut(lay.under[0],lay.under[1],F);
      for(k=0;k<230;k++){var t=F()*6.283,a=.70+F()*.32;tuft(I[0]+Math.cos(t)*I[2]*a,I[1]+S.isleBend(Math.cos(t))+Math.sin(t)*I[3]*a,F)}
      for(k=0;k<620;k++){var sd=k%2?-1:1;u=F()*S.U;if(N(u*.012+sd*7,4)<.36||sd>0&&Math.abs(u-lay.path)<70)continue;tuft(u,(sd<0?R.far(u):R.near(u))-sd*(F()*F()*16-4),F,.8+F()*.5)}
      // bunchgrass in the meadow, every clump with its own shadow
      for(k=0;k<900;k++){u=F()*S.U;v=F()<.62?F()*(R.far(u)-10):R.near(u)+26+F()*130;if(N(u*.018+3,v*.03+20)<.44||stones.some(function(p){return p.r>20&&Math.hypot(p.u-u,p.v-v)<p.r})||Math.abs(u-lay.path-(v-R.near(u))*.4)<18&&v>R.near(u))continue;if(cover<.9)dot(u+2,v+2.4,3.4,'rgba(40,34,10,.16)');tuft(u,v,F,.5+F()*.7)}
      clumps(F,300,10,10);sward(F,1500);
      for(k=0;k<40;k++){u=F()*S.U;v=k%4?F()*(R.far(u)-46):R.near(u)+70+F()*60;q=5+F()*8;if(v<4||!clear(u,v,q))continue;spots.push({u:u,v:v,r:q,b:'sage',k:F()*5|0,f:F()<.5,x:.9+F()*.3,y:.85+F()*.25})}
      for(k=0;k<70;k++){u=960+(F()+F()-1)*190;shoreRock(u,R.near(u)+2+F()*F()*34,2.5+F()*F()*7,[[198,178,150],[176,160,140],[210,196,172]][k%3],0)}
      if(!win&&sea!=='fall')drifts(F,20,9,function(x,y){dot(x+(F()-.5)*14,y+(F()-.5)*9,.9+F()*.8,F()<.6?'#f0d468':'#f4f1e6')})},
    // cut stone the railroad left behind in Eleven Mile Canyon, tops broken and weeds growing in them
    piers:function(){var F=S.rng(R.seed^0x51c5),P=lay.piers,u0=P[0],hw=P[1],tone=[[186,170,150],[170,156,140],[198,182,160],[158,148,136]],k;
      function block(x,y,w,h,i){var fine=Math.min(pp,1.8),e=get(['ashlar',i%6,w,h,sn,fine.toFixed(1)].join(),function(){var n=noise2(i),W=w+4,H=h+4,s=canvas(W*fine,H*fine),g=s.getContext('2d'),im=g.createImageData(s.width,s.height),d=im.data,col=tone[i%4];
          function hi(a,b){var ed=Math.min(a-2,w+2-a,b-2,h+2-b)+(n(a*.35+i,b*.35)-.5)*2.6;return ed<=0?-1:Math.min(1,ed/2.6)+(n(a*.16+7,b*.16+i*3)-.5)*.9+(n(a*.7,b*.7)-.5)*.35}
          for(var yy=0;yy<s.height;yy++)for(var xx=0;xx<s.width;xx++){var a=xx/fine,b=yy/fine,z=hi(a,b);if(z<=-1)continue;var z1=hi(a-1.1,b-1.1);if(z1<=-1)z1=-.5;var l=.86+S.clamp((z-z1)*.42,-.34,.30)+(n(a*1.6,b*1.6)-.5)*.22,q=(yy*s.width+xx)*4,li=n(a*.12+50,b*.12+i)>.66?.22:0,cc=mix(col,[150,150,110],li);if(sn&&n(a*.1+4,b*.1+i)>.28){cc=[240,245,250];l=.94+(z-z1)*.2}
            d[q]=cc[0]*l;d[q+1]=cc[1]*l;d[q+2]=cc[2]*l;d[q+3]=255}g.putImageData(im,0,0);return s});
        put(c,e,x,y,1,fine,0,0,0)}
      function noise2(i){return root.Fish.noise(R.seed%977+i*13)}
      // courses of stone laid to a line a long time ago: some have slid, some are gone, and the river's side comes to a point to split the ice
      function pile(x,y0,y1,half,nose,an){var i=F()*9|0,rows=Math.max(2,Math.round((y1-y0)/19)),bh=(y1-y0)/rows,cy=(y0+y1)/2,ca=Math.cos(an),sa=Math.sin(an),y,q,xx;
        function at(px,py){var dx=px-x,dy=py-cy;return[x+dx*ca-dy*sa,cy+dx*sa+dy*ca]}
        function face(g,off,k){var A=[[x-half*k,y0-off],[x+half*k,y0-off],[x+half*k,y1+off],[x-half*k,y1+off]];if(nose)A.push([x-half*k-nose,cy]);g.beginPath();A.forEach(function(p,j){var t=at(p[0],p[1]);j?g.lineTo(t[0],t[1]):g.moveTo(t[0],t[1])});g.closePath();g.fill()}
        for(q=1;q<=9;q++){c.save();c.translate(q*2.3,q*2.2);c.fillStyle='rgba(8,24,28,.065)';face(c,1,1);c.restore()}
        c.fillStyle=css([72,64,56]);face(c,-7,.86);
        // the course below, still whole and in shade
        for(q=0;q<rows;q++)for(xx=x-half+3;xx<x+half-4;xx+=22){var bb=Math.min(22,x+half-3-xx);if(bb>6)lay1(xx+bb/2,y0+bh*(q+.5),bb,bh-(q===0||q===rows-1?3:0),q*3+i++)}
        if(nose){lay1(x-half-nose*.25,cy-9,nose*.7,18,2);lay1(x-half-nose*.25,cy+9,nose*.7,18,5)}
        c.fillStyle='rgba(22,20,16,.52)';face(c,0,.98);if(solid){solid.fillStyle='#000';face(solid,0,1)}
        if(nose)[[-half-nose*.36,0,nose*.8,26],[-half-nose*.18,-15,nose*.5,15],[-half-nose*.18,15,nose*.5,15]].forEach(function(o){lay1(x+o[0],cy+o[1],o[2],o[3],i++)});
        function lay1(px,py,w,h,n){var t=at(px,py);c.save();c.translate(t[0],t[1]);c.rotate(an+(F()-.5)*.09);block(0,0,Math.round(w),Math.round(h),n);c.restore()}
        for(q=0;q<rows;q++){y=y0+bh*(q+.5);xx=x-half+(F()-.5)*5;while(xx<x+half-6){var bw=[19,27,34,23][(q*3+i)%4];if(x+half-xx-bw<11)bw=x+half-xx+(F()-.5)*4;i++;
          if((q===0||q===rows-1||xx+bw>x+half-3)&&F()<.24){for(var z=0;z<4;z++){var t=at(xx+F()*bw,y+(F()-.5)*bh);shoreRock(t[0],t[1],3+F()*4,mix(tone[z%4],[70,62,54],.35),0)}}
          else lay1(xx+bw/2+(F()<.2?(F()-.5)*7:0),y+(F()-.5)*2,bw,bh,i);xx+=bw}}
        if(!win)for(q=0;q<12;q++){var g0=at(x+(F()-.5)*half*1.7,y0+F()*(y1-y0));tuft(g0[0],g0[1],F,.35+F()*.3)}for(y=y0;y<=y1;y+=20)keep(x,y,half)}
      // the old grade it carried, grown over, still showing as a straight bench on both sides
      dirt(u0,R.far(u0)*.42,hw*1.7,R.far(u0)*.6,mix(G[2],[190,170,140],.5),.6);dirt(u0,R.near(u0)+72,hw*1.7,60,mix(G[2],[190,170,140],.5),.6);
      pile(u0+3,R.far(u0)-52,R.far(u0)+14,hw,0,.05);pile(u0-4,R.near(u0)-12,R.near(u0)+52,hw,0,-.04);P[2].forEach(function(b){pile(u0,b[0]-30,b[1]+30,23,20,.03)});
      // stones that have gone in
      [[256,292],[266,372],[250,404],[180,254],[262,226],[238,414]].forEach(function(o,i){shoreRock(o[0],o[1],7+F()*5,tone[i%4],sn?0:.3)});
      for(k=0;k<60;k++){var u=F()*S.U,q=3+F()*F()*14,sd=k%4?1:-1;if(sd<0&&u>370||sd>0&&Math.abs(u-lay.path)<70)continue;shoreRock(u,sd>0?R.near(u)+F()*20:R.far(u)-F()*18,q,mix(tone[k%4],stone,.3),0)}
      giants(lay.giants,tone,F,.1,0);thicket(lay.willows,F);clumps(F,170,9,9);sward(F,700)},
    // below the canyon: willows, tall grass, old pines by themselves and the burn up behind
    deckers:function(){var F=S.rng(R.seed^0x51c7),k,u,v,q,tone=[[206,150,126],[190,140,120],[216,168,142]];undercut(lay.under[0],lay.under[1],F);
      for(k=0;k<60;k++){u=F()*S.U;v=F()*(R.far(u)-40);dirt(u,v,50+F()*60,16+F()*20,cover>.9?SN[1]:mix(G[0],[112,92,64],F()*.6),.36)}
      EX.brush(lay.isle,F,17,['willow']);thicket(lay.willows,F);
      for(k=0;k<720;k++){var sd=k%2?-1:1;u=F()*S.U;if(N(u*.011+sd*7,4)<.40||sd>0&&Math.abs(u-lay.path)<90)continue;tuft(u,(sd<0?R.far(u):R.near(u))-sd*(F()*F()*24-4),F,.9+F()*.6)}
      clumps(F,380,11,11);sward(F,900);giants(lay.giants,tone,F,0,1);
      for(k=0;k<9;k++){u=60+k*155+F()*60;v=26+F()*Math.max(10,R.far(u)-100);if(!clear(u,v,14))continue;deadfall(u,v,(F()-.5)*1.4,70+F()*60,5+F()*3,60+k)}
      for(k=0;k<70;k++){u=560+(F()+F()-1)*190;shoreRock(u,R.near(u)+2+F()*F()*40,3+F()*F()*9,mix(tone[k%3],[200,186,164],F()*.7),0)}
      if(sea==='summer'){drifts(F,10,12,goldenrod);drifts(F,10,9,function(x,y){dot(x,y,1.2+F()*.8,'#b05aa8')})}},
    // Box Canyon: the lava rim and what has come off it
    lavabox:function(){var F=S.rng(R.seed^0x52a1),tone=[[96,90,86],[112,104,98],[84,80,80],[124,114,104]],k,u,v;
      patches(F,40,[[104,84,56],[92,96,54]],50,18,.4);
      buttress(F,'rim',90,-30,S.U+30,function(u,v){var d=R.far(u)-v,g=N(u*.009+3,7);return Math.min(d-6,52+g*46-d)/14+(N(u*.03,v*.05)-.5)*1.6-(g<.34?1.6:0)},tone,[34,21,12],{moss:.12,tall:.5});
      // lichen, in the colors that live on lava
      for(k=0;k<260;k++){u=F()*S.U;v=R.far(u)-8-F()*70;if(!stones||N(u*.05,v*.05)<.52)continue;c.globalAlpha=.5;dot(u,v,.7+F()*1.6,['#c9a13a','#b7bf8a','#cfcab8','#c46a34'][k%4])}c.globalAlpha=1;
      gloom(-20,S.U+20,8);strew(F,120,tone,-1,15,{back:14});strew(F,70,tone,1,16);giants(lay.giants,tone,F,.1,0);
      wood(F,900,function(u,v){return v>R.near(u)||R.far(u)-v>96+N(u*.02,3)*20},15,34,[['lodgepole',.7],['spruce',.3]],1);
      fringe(F,240,.9,{side:1});clumps(F,110,8,8);sward(F,300);thicket(lay.willows,F);log(1070,372,.5,150,10,1);
      dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}})},
    // the stock bridge
    stock:function(){var F=S.rng(R.seed^0x52a3),rust=win?[186,164,116]:sea==='fall'?[204,128,48]:sea==='spring'?[158,166,84]:[206,150,66],k,u,v;
      patches(F,70,[rust,[210,176,96],[150,120,60]],90,11,.42);undercut(lay.under[0],lay.under[1],F);
      fringe(F,900,1.25,{back:30,gap:.30});bunch(F,1100,1);clumps(F,330,12,10);sward(F,1700);boards();
      if(!win&&sea!=='fall')drifts(F,18,8,function(x,y){dot(x+(F()-.5)*14,y+(F()-.5)*9,1+F()*.8,F()<.6?'#f0d468':'#8f86dd')});
      for(k=0;k<14;k++){u=F()*S.U;v=F()*70;if(clear(u,v,9))spots.push({u:u,v:v,r:5+F()*6,b:'sage',k:k%5,f:F()<.5,x:1,y:1})}},
    // Bonefish Flats country
    sodflats:function(){var F=S.rng(R.seed^0x52a5),k,j,u,v;
      patches(F,50,[[200,190,104],[120,150,70]],90,12,.36);undercut(lay.under[0],lay.under[1],F);
      [lay.isle,lay.isle2].forEach(function(I){islegrass(F,I,330,.9)});
      fringe(F,900,1.15,{back:28,gap:.32});bunch(F,700,.9);clumps(F,300,11,10);sward(F,1700);lay.ponds.forEach(function(p,i){pondlet(p[0],p[1],p[2],p[3],i,F)});
      if(!win&&sea!=='fall')drifts(F,26,12,function(x,y){dot(x+(F()-.5)*14,y+(F()-.5)*9,1+F()*.8,F()<.7?'#6d6fd0':'#f0d468')})},
    // Cardiac Canyon
    cardiac:function(){var F=S.rng(R.seed^0x52a7),tone=[[84,80,80],[104,96,92],[72,70,72],[118,106,96]],T=lay.talus,k;cliff=[T[0],T[1]-60];
      patches(F,40,[[70,72,42],[96,80,50]],54,20,.5);var open=rubble(F,T,tone,[92,88,86],900,34);giants(lay.giants,tone,F,.1,0);
      strew(F,110,tone,0,16);wood(F,1700,function(u,v){return v>R.near(u)||open(u,v)<-.32},14,38,[['spruce',.86],['lodgepole',.14]],1);
      log(300,374,.2,190,12,1);log(1080,R.far(1080)+10,.4,130,10,1);fringe(F,160,.9,{side:1});clumps(F,90,8,8);thicket(lay.willows,F);
      dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}})},
    // the Rapidan: moss and falling water
    mossfalls:function(){var F=S.rng(R.seed^0x55a1);EX.hollow();strew(F,120,[[150,154,144],[130,136,130],[168,170,158]],0,17,{moss:.9,back:30});
      log(620,R.far(620)+30,1.30,120,10,0);clumps(F,60,7,7)},
    // the camp footbridge
    logbridge:function(){var F=S.rng(R.seed^0x55a3);EX.hollow();boards();strew(F,70,[[150,154,144],[130,136,130],[168,170,158]],0,14,{moss:.7,back:24});
      for(var sd=-1;sd<2;sd+=2)brushline(F,sd,20,1390,[['rhodo',.8],['fern',.2]],.9)},
    // what the flood left
    strainer:function(){var F=S.rng(R.seed^0x55a5),tone=[[150,152,146],[132,134,130],[168,168,158],[118,120,116]],k,I=lay.isle;if(cover<.9)patches(F,40,[[128,88,52],[84,58,36]],50,18,.5);
      giants(lay.giants,tone,F,.3,0);strew(F,170,tone,0,17,{moss:.3,back:34});EX.jam(F);log(660,R.near(660)-2,-.24,120,8,1);deadfall(430,R.near(430)+34,.5,130,9,131);deadfall(760,R.far(760)-40,.2,140,9,132);
      for(k=0;k<34;k++){var t=F()*6.283,a=F()<.5?.95:F();shoreRock(I[0]+Math.cos(t)*I[2]*a,I[1]+S.isleBend(Math.cos(t))+Math.sin(t)*I[3]*a,5+F()*12,tone[k%4],.2)}deadfall(I[0]-20,I[1]+S.isleBend(-.2)-2,.24,110,8,133);
      clumps(F,50,7,7);dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}});dipper.thrush=1},
    // an old field wall in the woods, down to the river and gone
    oldplace:function(){var F=S.rng(R.seed^0x55a7),tone=[[150,154,144],[130,136,130],[168,170,158]],k,j,x=lay.wallrun[0],v;if(cover<.9)patches(F,50,[[128,88,52],[150,110,62],[84,58,36]],54,20,.45);
      giants(lay.giants,tone,F,.6,0);strew(F,80,tone,0,14,{moss:.6,back:22});
      for(v=-14;v<R.far(x)-6;v+=5.5){var t=v/R.far(x),gap=N(v*.05,8);if(gap<.30)continue;for(j=0;j<3;j++){var y=v+(F()-.5)*5,u=x+70*Math.sin(t*1.5)+(j-1)*6.4+(F()-.5)*5;shoreRock(u,y,5+F()*4.6,tone[(k=(k|0)+1)%3],.75)}if(k%4===0)shoreRock(x+70*Math.sin(t*1.5)+(F()<.5?-1:1)*(14+F()*10),v,4+F()*4,tone[k%3],.8)}
      for(v=-14;v<R.far(x);v+=20)keep(x+70*Math.sin(v/R.far(x)*1.5),v,20);
      log(560,R.far(560)-4,.34,150,11,0);clumps(F,70,8,8);if(sea==='spring')drifts(F,22,9,function(x,y){dot(x,y,1.2+F()*.6,F()<.6?'#f7f3f4':'#e9b9d4')});leaves(F,190,['#e0b23c','#dcae30','#c9862c','#a8521f'])},
    // Crane Creek: roots and gravel
    sycamores:function(){var F=S.rng(R.seed^0x55b1),tone=[[165,134,108],[143,132,120],[194,168,138],[154,122,102]],B=[[92,70,48],[116,90,62],[104,80,54],[138,110,78]];if(cover<.9)patches(F,40,[[150,112,66],[110,84,52]],50,16,.42);
      cutface(F,B,190,25);strew(F,300,tone,1,5,{at:910,w:210,back:52,on:1});strew(F,110,tone,-1,5,{at:200,w:120,back:26});strew(F,40,tone,0,8);
      rootwad(1016,R.far(1016)-4,1.4,34,F);log(1030,R.far(1030)+8,.72,110,9,1);deadfall(1010,R.near(1010)+38,.22,120,8,134);
      brushline(F,-1,20,620,[['alder',.7],['osier',.3]],1);brushline(F,1,20,600,[['alder',.7],['osier',.3]],.9);brushline(F,1,1110,1390,[['alder',1]],.9);clumps(F,110,9,9);leaves(F,200,['#c9862c','#e0b23c','#a8521f','#8c5a2a'])},
    // and under the bluff
    cranebluff:function(){var F=S.rng(R.seed^0x55b3),k,u,L=lay.bluff,tone=[[196,190,168],[176,170,150],[208,202,182]];EX.bluff();if(cover<.9)patches(F,30,[[150,112,66],[110,84,52]],50,16,.4);
      for(k=0;k<34;k++){u=L[0]+40+F()*(S.U-L[0]-40);shoreRock(u,R.far(u)+(F()-.4)*9,4+F()*F()*17,tone[k%3],sn?0:F()*.6)}
      strew(F,120,tone,1,6,{at:870,w:190,back:30});strew(F,60,tone,-1,8,{at:470,w:110,back:22});
      // icicles off the ledges when it's cold enough
      if(win)for(k=0;k<90;k++){u=L[0]+120+F()*(S.U-L[0]-110);if(N(u*.02+5,3)<.46)continue;var y=R.far(u)-10-F()*F()*70,l=6+F()*16;c.strokeStyle='rgba(16,30,44,.3)';c.lineWidth=2.2;c.beginPath();c.moveTo(u+1.4,y+1);c.lineTo(u+1.4,y+l);c.stroke();c.fillStyle='rgba(226,240,250,.9)';c.beginPath();c.moveTo(u-1.6,y);c.lineTo(u+1.6,y);c.lineTo(u+.2,y+l);c.closePath();c.fill()}
      brushline(F,-1,20,580,[['alder',.7],['osier',.3]],.9);brushline(F,1,20,600,[['alder',.7],['osier',.3]],.8);brushline(F,1,1090,1390,[['alder',1]],.8);clumps(F,110,9,9);leaves(F,170,['#c9862c','#e0b23c','#a8521f','#8c5a2a'])},
    // the town park
    ballpark:function(){var F=S.rng(R.seed^0x55b5),tone=[[186,176,150],[160,152,134],[204,192,164]],k,u;
      // cut this week, back and forth along the creek, a little ragged where the deck went over a hump
      if(cover<.9){c.save();edgePath(c,function(u){return R.near(u)+15+5*Math.sin(u*.03)},S.V+30,1,0);c.clip();for(k=0;k<9;k++){c.fillStyle=css(k%2?mix(G[2],[190,214,110],.4):mix(G[0],[40,84,30],.3),win?.2:.42);c.beginPath();for(u=-20;u<=1420;u+=20)c.lineTo(u,R.near(u)*.55+225+k*21+(N(u*.02,k)-.5)*5);for(u=1420;u>=-20;u-=20)c.lineTo(u,R.near(u)*.55+246+k*21+(N(u*.02,k+1)-.5)*5);c.fill()}c.restore()}
      fringe(F,420,.95,{side:1,back:9,gap:.28});fringe(F,260,1,{side:-1});strew(F,50,tone,0,9);cressrun(560);cressrun(1040);
      function cressrun(x){for(var i=0;i<70;i++){u=x+(F()+F()-1)*90;cressAt(u,R.far(u)+F()*F()*18)}}
      brushline(F,-1,20,1390,[['alder',.6],['osier',.25],['willow',.15]],1.1);log(640,R.far(640)+6,.5,110,9,1);clumps(F,40,8,8);leaves(F,150,['#c9862c','#e0b23c','#a8521f','#8c5a2a'])},
    // a spit of gravel, a run on each side
    spit:function(){var F=S.rng(R.seed^0x55b7),tone=[[165,134,108],[143,132,120],[194,168,138],[154,122,102]],I=lay.isle,k,t,a,u;if(cover<.9)patches(F,40,[[150,112,66],[110,84,52]],50,16,.42);
      for(k=0;k<230;k++){t=F()*6.283;a=Math.sqrt(F())*1.02;put(c,peb[k%6],I[0]+Math.cos(t)*I[2]*a,I[1]+S.isleBend(Math.cos(t))+Math.sin(t)*I[3]*a,.14+F()*F()*.34,pp,.26,1.5,1.4)}
      for(k=0;k<5;k++)spots.push({u:I[0]+20+k*17,v:I[1]+S.isleBend(.2+k*.13)+(F()-.5)*8,r:7+F()*6,b:'willow',k:k,f:F()<.5,x:1,y:1});
      downed(950,R.far(950)-8,1.05,120,12,F);strew(F,70,tone,0,8);strew(F,70,tone,-1,5,{at:430,w:90,back:18});for(k=0;k<100;k++){u=1080+(F()+F()-1)*110;cressAt(u,R.near(u)-F()*F()*20)}
      brushline(F,-1,20,900,[['alder',.7],['osier',.3]],1);brushline(F,-1,1030,1390,[['alder',.7],['osier',.3]],1);brushline(F,1,20,610,[['alder',1]],.9);brushline(F,1,1070,1390,[['alder',1]],.9);fringe(F,200,.9);clumps(F,110,9,9);leaves(F,190,['#c9862c','#e0b23c','#a8521f','#8c5a2a'])},
    // Little Piney: the bluff
    pineybluff:function(){var F=S.rng(R.seed^0x55c1),k,u,L=lay.bluff,tone=[[190,186,174],[168,164,154],[206,200,186]];EX.bluff();if(cover<.9)patches(F,30,[[150,112,66],[110,84,52]],50,16,.4);
      for(k=0;k<40;k++){u=L[0]+40+F()*(S.U-L[0]-40);shoreRock(u,R.far(u)+(F()-.4)*10,4+F()*F()*20,tone[k%3],sn?0:F()*.6)}
      strew(F,260,tone,1,6,{at:850,w:290,back:62,on:1});log(620,R.far(620)+24,.16,150,11,1);deadfall(1010,R.near(1010)+44,.12,150,10,135);
      brushline(F,-1,20,430,[['alder',1]],.9);brushline(F,1,20,520,[['alder',.7],['willow',.3]],.9);brushline(F,1,1180,1390,[['alder',1]],.9);clumps(F,110,9,9);leaves(F,170,['#c9862c','#e0b23c','#a8521f','#8c5a2a'])},
    // raw banks and trees in the water
    chunkrock:function(){var F=S.rng(R.seed^0x55c3),tone=[[176,170,156],[152,148,138],[196,188,170],[134,130,120]],B=[[106,72,46],[136,94,60],[120,84,54],[158,116,78]];if(cover<.9)patches(F,30,[[150,112,66],[110,84,52]],50,16,.42);
      cutface(F,B,130,30);downed(630,R.far(630)-10,.72,150,14,F);downed(1010,R.far(1010)-8,1.24,120,12,F);log(690,R.far(690)+20,.24,120,9,1);rootwad(870,R.far(870)-6,1.5,36,F);
      strew(F,160,tone,0,15,{off:function(u,sd){return sd<0&&u>560&&u<1110}});strew(F,140,tone,1,7,{at:860,w:200,back:36});
      brushline(F,-1,20,560,[['alder',1]],1);brushline(F,1,20,560,[['alder',.8],['willow',.2]],.9);brushline(F,1,1080,1390,[['alder',1]],.9);clumps(F,100,9,9);leaves(F,170,['#c9862c','#e0b23c','#a8521f','#8c5a2a'])},
    // Vida Slab
    vida:function(){var F=S.rng(R.seed^0x55c5),T=lay.road,k,u,tone=[[190,186,174],[168,164,154],[206,200,186]];crossing(T,'slab');if(cover<.9)patches(F,26,[[150,112,66],[110,84,52]],50,16,.4);
      for(k=0;k<30;k++){u=T[0]+T[1]+4+F()*34;var v=S.lerp(R.far(u)+6,R.near(u)-6,F());shoreRock(u,v,4+F()*F()*13,tone[k%3],.2)}
      strew(F,220,tone,1,6,{at:850,w:200,back:50,on:1});strew(F,70,tone,0,10,{off:function(u){return u<T[0]+T[1]+40}});deadfall(980,R.near(980)+38,.2,130,9,136);log(700,R.far(700)+4,.6,120,10,1);
      brushline(F,-1,300,1390,[['alder',.8],['willow',.2]],.9);brushline(F,1,300,620,[['alder',.6],['willow',.4]],.9);brushline(F,1,1080,1390,[['alder',1]],.9);fringe(F,260,.95);clumps(F,110,9,9);leaves(F,150,['#c9862c','#e0b23c','#a8521f','#8c5a2a'])},
    // bars trading sides
    cedarbar:function(){var F=S.rng(R.seed^0x55c7),tone=[[190,186,174],[168,164,154],[206,200,186]];if(cover<.9)patches(F,30,[[150,112,66],[170,150,96]],50,16,.4);springrun(F);
      lay.bars.forEach(function(b){strew(F,150,tone,b[0],6,{at:b[1],w:b[2]*1.1,back:46,on:1})});strew(F,50,tone,0,10);deadfall(690,R.far(690)-26,-.12,130,9,137);log(1010,R.far(1010)+8,.66,130,10,1);
      brushline(F,-1,20,560,[['alder',.8],['willow',.2]],.9);brushline(F,-1,840,1080,[['alder',1]],.9);brushline(F,1,560,640,[['willow',1]],.9);brushline(F,1,1130,1390,[['alder',1]],.9);fringe(F,320,.95);clumps(F,120,9,9);if(sea==='summer')drifts(F,9,12,goldenrod);leaves(F,150,['#c9862c','#e0b23c','#a8521f','#8c5a2a'])},
    // South Fork Kern: sedge the color of rust, and the dome
    sedgeslough:function(){var F=S.rng(R.seed^0x56a1),tone=[[214,198,180],[196,184,170],[226,206,184]],rust=win?[186,158,108]:sea==='fall'?[186,104,40]:sea==='spring'?[150,152,76]:[190,128,54],k,u,v,j;
      patches(F,80,[rust,[206,166,92],[134,98,46]],90,12,.5);giants(lay.giants,tone,F,0,1);strew(F,16,tone,-1,10,{at:170,w:120,back:60});undercut(lay.under[0],lay.under[1],F);
      if(cover<.9){c.lineCap='round';for(k=0;k<2600;k++){var sd=k%2?-1:1;u=F()*S.U;v=(sd<0?R.far(u):R.near(u))-sd*(-3-F()*F()*46);if(sd<0?v<0:0)continue;if(sd>0&&Math.abs(u-lay.path)<20||N(u*.013+sd*4,v*.02+4)<.34)continue;var a=-1.57+(N(u*.02,v*.02)-.5)*3+(F()-.5)*.8,l=6+F()*9;c.strokeStyle=css(mix(mix(rust,[92,64,30],F()*.5),[232,190,110],F()*.55),.8);c.lineWidth=.6+F()*.6;c.beginPath();c.moveTo(u,v);c.quadraticCurveTo(u+Math.cos(a)*l*.5+1,v+Math.sin(a)*l*.5,u+Math.cos(a)*l+(F()-.3)*5,v+Math.sin(a)*l*.9+1);c.stroke()}}
      fringe(F,900,1.1,{back:26,gap:.26});bunch(F,1000,1);clumps(F,320,12,10);sward(F,1300);thicket(lay.willows,F);
      if(!win&&sea!=='fall')drifts(F,10,9,function(x,y){dot(x+(F()-.5)*14,y+(F()-.5)*9,1+F()*.8,F()<.5?'#e2502c':'#b48ad6')});lay.ponds.forEach(function(p,i){pondlet(p[0],p[1],p[2],p[3],i+4,F)})},
    // the two-track through the river at Monache
    sandford:function(){var F=S.rng(R.seed^0x56a3),T=lay.ford,tone=[[214,198,180],[186,170,154],[226,206,184],[168,150,136]],k,u,v;patches(F,60,[[214,186,130],[186,150,92],[150,136,84]],90,16,.42);undercut(lay.under[0],lay.under[1],F);
      twotrack(T,F);strew(F,120,tone,1,7,{at:1270,w:200,back:60});strew(F,60,tone,-1,7,{at:1330,w:90,back:26});strew(F,26,tone,0,9,{at:T[0],w:80,back:14});
      fringe(F,600,1,{gap:.36});bunch(F,1000,.95);clumps(F,170,9,9);thicket(lay.willows,F);deadfall(520,R.far(520)-58,.16,120,9,141);
      for(k=0;k<150;k++){u=F()*S.U;v=k%4?F()*(R.far(u)-44):R.near(u)+54+F()*70;var q=5+F()*9;if(v>2&&Math.abs(u-T[0])>T[1]+q&&N(u*.01+5,v*.014+5)>.42&&clear(u,v,q))spots.push({u:u,v:v,r:q,b:'sage',k:k%5,f:F()<.5,x:.9+F()*.3,y:.9+F()*.2})}
      if(!win&&sea!=='fall')drifts(F,16,9,function(x,y){dot(x+(F()-.5)*14,y+(F()-.5)*9,1+F()*.8,F()<.5?'#e2502c':'#6f8fe0')})},
    // the fish barrier
    barrier:function(){var F=S.rng(R.seed^0x56a5),tone=[[176,128,100],[150,112,92],[194,150,118],[130,102,88]],k;patches(F,50,[[176,112,60],[150,120,72],[206,170,112]],60,20,.36);
      giants(lay.giants,tone,F,0,1);strew(F,190,tone,0,18,{back:34});masonry(F);strew(F,34,tone,0,14,{at:214,w:60,back:30});strew(F,50,tone,0,15,{at:300,w:90,back:44});
      fringe(F,200,.9);clumps(F,80,8,8);bunch(F,300,.8);thicket(lay.willows,F);deadfall(640,R.far(640)-56,.3,150,10,142);dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}})},
    // granite
    slabgorge:function(){var F=S.rng(R.seed^0x56a7),tone=[[222,210,194],[204,192,178],[232,216,196],[188,178,168]];patches(F,60,[[214,190,150],[176,132,80],[196,170,126]],70,24,.42);
      giants(lay.giants,tone,F,0,1);strew(F,170,tone,0,20,{back:40});log(560,R.far(560)+6,.7,130,10,1);deadfall(300,R.far(300)-70,.4,140,10,143);bunch(F,200,.7);fringe(F,90,.8);clumps(F,40,7,7);dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}})},
    // West Fork Black: daisies and wire
    daisies:function(){var F=S.rng(R.seed^0x56b1),tone=[[104,94,86],[88,82,78],[126,110,96]],k;patches(F,60,[[206,184,112],[150,150,70],[176,150,84]],80,14,.4);undercut(lay.under[0],lay.under[1],F);
      strew(F,60,tone,0,8);fringe(F,900,1.25,{back:30,gap:.26});bunch(F,800,1.05);clumps(F,420,12,10);sward(F,1700);thicket(lay.willows,F);wirefence(F);
      if(sea==='summer')drifts(F,64,24,oxeye);else if(sea==='spring')drifts(F,14,12,function(x,y){dot(x,y,1.2+F()*.7,'#f4d24a')})},
    sprucerun:function(){var F=S.rng(R.seed^0x56b3),tone=[[112,102,94],[90,84,80],[134,118,104]];patches(F,40,[[110,140,60],[88,104,48]],70,18,.4);strew(F,150,tone,0,13,{moss:.4,back:24});
      log(610,R.far(610)+6,.5,110,9,1);deadfall(320,R.near(320)+40,.2,130,9,144);fringe(F,500,1.1);clumps(F,190,10,9);sward(F,900);brushline(F,-1,20,1390,[['alder',.7],['willow',.3]],.35);brushline(F,1,1100,1390,[['alder',1]],.6);if(sea==='summer')drifts(F,16,10,oxeye)},
    blackcanyon:function(){var F=S.rng(R.seed^0x56b5),tone=[[94,86,80],[78,73,71],[112,98,88],[70,66,66]],k,u,v;patches(F,60,[[74,66,60],[150,150,76],[112,96,66]],60,18,.42);
      rubble(F,lay.talus,tone,[98,90,84],420,26);giants(lay.giants,tone,F,.12,0);strew(F,170,tone,0,17,{moss:.15,back:30});
      for(k=0;k<9;k++){u=60+k*158+F()*70;v=k%3===2?R.near(u)+46+F()*30:R.far(u)-44-F()*Math.max(20,farD-90);if(v<8||v>R.near(u)&&Math.abs(u-lay.path)<100||u>1080&&v<R.far(u))continue;deadfall(u,v,(F()-.5)*1.4+(F()<.5?3.14:0),110+F()*60,7+F()*4,150+k)}
      log(556,R.far(556)+16,.42,150,10,1);log(596,R.far(596)+30,-.18,100,7,1);bunch(F,360,.9);fringe(F,320,1);clumps(F,160,9,9);sward(F,500);brushline(F,-1,20,1060,[['alder',.6],['aspenling',.4]],.6);brushline(F,1,20,560,[['aspenling',.6],['alder',.4]],.6);if(sea==='summer'){drifts(F,12,10,oxeye);sunflowers(F,16)}},
    needleflat:function(){var F=S.rng(R.seed^0x56b7),tone=[[112,102,94],[90,84,80],[134,118,104]];patches(F,110,[[182,104,52],[204,176,110],[164,120,66]],64,22,.42);undercut(lay.under[0],lay.under[1],F);strew(F,70,tone,0,11,{moss:.2});strew(F,34,tone,1,9,{at:1210,w:90,back:30});
      log(1010,R.far(1010)+8,.72,130,11,1);deadfall(330,R.far(330)-60,.24,170,12,145);deadfall(1190,R.near(1190)+44,-.3,130,10,146);fringe(F,560,1.1,{gap:.34});bunch(F,900,1);clumps(F,150,10,9);sward(F,600);thicket(lay.willows,F);if(sea==='summer')drifts(F,12,9,oxeye)},
    // Willow Creek: the pine the creek has got in under
    pineroots:function(){var F=S.rng(R.seed^0x57a1),tone=[[192,152,96],[160,132,104],[208,176,128],[184,142,106]],B=[[112,70,48],[146,98,66],[130,86,58],[176,132,92]],k;patches(F,90,[[182,104,52],[204,170,104],[164,120,66]],64,20,.42);
      cutface(F,B,90,30);for(k=0;k<4;k++)rootwad(806+k*42,R.far(806+k*42)-15+k%2*4,1.2+k*.22,22+F()*16,F);strew(F,340,tone,1,6,{at:900,w:230,back:56,on:1});strew(F,90,tone,-1,6,{off:function(u){return u>700&&u<1110}});
      log(1010,R.far(1010)+12,.62,130,11,1);deadfall(250,R.far(250)-60,.3,170,12,161);bunch(F,420,.9);fringe(F,260,.9,{gap:.44});clumps(F,110,9,9);brushline(F,1,20,560,[['willow',.6],['alder',.4]],.5)},
    springmeadow:function(){var F=S.rng(R.seed^0x57a3),tone=[[186,154,136],[164,136,122],[202,170,148]];patches(F,50,[[170,170,84],[190,160,90],[110,140,58]],80,16,.4);undercut(lay.under[0],lay.under[1],F);
      springrun(F);lay.springs.forEach(function(q){springrun(F,q,.5)});strew(F,90,tone,0,8);fringe(F,800,1.15,{back:28,gap:.28});bunch(F,600,1);clumps(F,330,11,10);sward(F,1400);thicket(lay.willows,F);if(sea==='summer'){drifts(F,14,10,paintbrush);sunflowers(F,18)}},
    floodwood:function(){var F=S.rng(R.seed^0x57a5),tone=[[176,164,158],[150,142,140],[198,170,158],[132,126,124]],k,I=lay.isle;patches(F,70,[[86,76,68],[176,150,108],[150,136,120]],70,20,.42);
      lay.bars.forEach(function(b){strew(F,190,tone,b[0],8,{at:b[1],w:b[2]*1.2,back:60,on:1})});for(k=0;k<30;k++){var t=F()*6.283;shoreRock(I[0]+Math.cos(t)*I[2]*F(),I[1]+S.isleBend(Math.cos(t))+Math.sin(t)*I[3]*.7,4+F()*8,tone[k%4],0)}
      EX.jam(F);[[560,-34,.10,170,13],[470,-52,-.24,130,10],[640,-26,.34,110,9]].forEach(function(o,i){deadfall(o[0],R.far(o[0])+o[1],o[2],o[3],o[4],165+i)});deadfall(1210,R.near(1210)+30,-.16,150,12,169);
      for(k=0;k<7;k++){var u=70+k*200+F()*60;if(u>400&&u<700)continue;deadfall(u,R.far(u)-60-F()*Math.max(10,farD-120),(F()-.5)*1.2,120+F()*50,8+F()*3,170+k)}
      bunch(F,260,.8);clumps(F,80,8,8);brushline(F,-1,700,1390,[['aspenling',.7],['willow',.3]],.6);if(sea==='summer')drifts(F,14,10,paintbrush)},
    // pink tuff, in blocks
    pinkbox:function(){var F=S.rng(R.seed^0x57a7),W=lay.wall,tone=[[190,146,132],[168,128,118],[208,168,148],[150,116,110]];cliff=W;patches(F,60,[[182,104,52],[196,160,110]],60,18,.4);
buttress(F,'pinkbox',150,W[0]-20,W[1]+20,function(u,v){var d=R.far(u)-v,g=N(u*.007+3,7),top=smooth(W[0]-20,W[0]+170,u)*(1-smooth(W[1]-190,W[1]+20,u))*(104+g*74);return Math.min(d-3,top-d,(d-14)*.9)/14+(N(u*.03,v*.05)-.5)*1.4},tone,[44,25,12],{tall:.6,moss:.10,warm:1});wood(F,260,function(u,v){return v<R.far(u)-168&&u>W[0]-30&&u<W[1]+30},14,34,[['ponderosa',.6],['spruce',.4]]);gloom(W[0]+40,W[1]-20,8);
      giants(lay.giants,tone,F,0,1);strew(F,190,tone,0,15,{back:26});log(700,R.far(700)+14,.5,110,9,1);bunch(F,140,.8);fringe(F,120,.9,{side:1});clumps(F,60,8,8);dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}})},
    // Herman Gulch: snowmelt
    rills:function(){var F=S.rng(R.seed^0x57b1),tone=[[210,180,156],[188,164,146],[218,192,166],[176,158,146]];patches(F,40,[[130,150,66],[178,166,96]],80,16,.36);undercut(lay.under[0],lay.under[1],F);
      if(!win)lay.springs.forEach(function(q,i){springrun(F,q,[.42,.58,.36,.5][i])});giants(lay.giants,tone,F,.1,1);strew(F,110,tone,0,11);fringe(F,700,1,{gap:.30});clumps(F,280,9,9);sward(F,1100);thicket(lay.willows,F);
      if(sea==='summer'){sunflowers(F,40);drifts(F,30,14,columbine);drifts(F,24,12,paintbrush)}dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}})},
    // the avalanche chute
    slidepath:function(){var F=S.rng(R.seed^0x57b3),T=lay.slide,tone=[[210,180,156],[188,164,146],[218,192,166],[176,158,146]],k,u,v,a;giants(lay.giants,tone,F,.1,1);patches(F,30,[[170,150,90],[120,140,60]],70,18,.4);
      for(k=0;k<30;k++){u=dirtAt();dirt(u,F()*R.far(u),40+F()*40,16+F()*14,mix([164,138,96],G[1],F()*.6),.36)}
      function dirtAt(){return S.lerp(T[0]+20,T[1]-20,F())}
      if(sea==='summer')for(k=0;k<420;k++){u=dirtAt();v=F()<.7?F()*(R.far(u)-14):R.near(u)+20+barAt(u,1)+F()*80;if(N(u*.03,v*.04+9)<.5||v>R.near(u)&&Math.abs(u-lay.path)<26)continue;(k%3?paintbrush:columbine)(u,v,F)}
      for(k=0;k<34;k++){u=dirtAt();v=k%5===4?R.near(u)+34+F()*50:12+F()*(R.far(u)-50);if(v>R.near(u)&&Math.abs(u-lay.path)<70)continue;a=1.52+(F()-.5)*.62;deadfall(u,v,a+(F()<.12?.8:0),54+F()*66,4+F()*5,180+k)}
      for(k=0;k<26;k++){u=dirtAt();v=8+F()*(R.far(u)-30);c.fillStyle='rgba(20,18,10,.3)';blob(u+2.5,v+3,4.4,4,k);c.fillStyle=cover>.9?'#e8edf2':'#8c7558';blob(u,v,3.6+F(),3.4,k);c.fillStyle=cover>.9?'#f8fafc':'#d8b98c';blob(u-.4,v-.4,2.4,2.2,k+3)}
      log(800,R.far(800)+14,1.2,100,9,1);log(842,R.far(842)+4,1.42,70,7,1);strew(F,150,tone,0,15,{back:26});strew(F,60,tone,0,12,{at:880,w:170,back:50});fringe(F,300,.95);clumps(F,130,8,8);sward(F,400);
      if(sea==='summer')sunflowers(F,20);
      dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}})},
    stairs:function(){var F=S.rng(R.seed^0x57b5),tone=[[210,180,156],[188,164,146],[218,192,166],[176,158,146]];patches(F,50,[[120,96,62],[96,104,56]],54,18,.42);giants(lay.giants,tone,F,.22,1);strew(F,260,tone,0,18,{moss:.2,back:28});
      log(620,R.far(620)+10,.34,120,10,1);log(1060,R.far(1060)+6,.9,100,9,1);deadfall(330,R.far(330)-50,.5,130,10,215);clumps(F,50,7,7);fringe(F,90,.8);if(sea==='summer')drifts(F,10,8,columbine);dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}})},
    // the last of the snow
    timberline:function(){var F=S.rng(R.seed^0x57b7),tone=[[206,184,160],[184,164,146],[220,200,176],[170,154,142]],k,u,v;patches(F,60,[[176,156,100],[140,146,70],[190,166,130]],70,16,.4);
      scree(F,lay.talus,tone,1500);giants(lay.giants,tone,F,.05,1);strew(F,170,tone,0,14,{back:34});for(k=0;k<70;k++){u=F()*S.U;v=F()<.6?F()*(R.far(u)-20):R.near(u)+30+F()*100;if(v>R.near(u)&&Math.abs(u-lay.path)<40)continue;shoreRock(u,v,3+F()*F()*13,tone[k%4],0)}
      fringe(F,340,.8);clumps(F,150,7,8);sward(F,500);thicket(lay.willows,F);if(sea==='summer'){sunflowers(F,26);drifts(F,20,11,paintbrush);drifts(F,14,10,columbine)}
      if(cover<.8&&(sea==='summer'||sea==='spring'))lay.melt.forEach(function(q,n){set(built(['drift',n],function(B,p){return B.drift(p,q[2],q[2]*.8,17+n*3)}),q[0],q[1]+(n%2?0:12),.22,1.7);keep(q[0],q[1],q[2]*1.2)});},
    // Eagle Creek: wood
    bigwood:function(){var F=S.rng(R.seed^0x57c1),tone=[[96,102,98],[78,86,82],[116,120,112]],k,u,v;patches(F,80,[[62,78,30],[84,66,38],[46,60,26]],70,24,.5);strew(F,110,tone,0,14,{moss:.9});EX.jam(F);log(620,R.far(620)+4,.40,170,15,1);log(1070,R.far(1070)+14,.86,170,15,1);log(1120,R.far(1120)+6,.22,110,8,1);
      for(k=0;k<8;k++){u=60+k*180+F()*60;v=k%3===2?R.near(u)+50+F()*24:R.far(u)-50-F()*Math.max(10,farD-80);if(v>R.near(u)&&Math.abs(u-lay.path)<120)continue;nurse(u,v,(F()-.5)*1.2,150+F()*80,14+F()*8,220+k,F)}
      brushline(F,-1,20,1390,[['fern',.45],['devil',.3],['salmonberry',.25]],.9);brushline(F,1,20,680,[['fern',.5],['salmonberry',.5]],.9);brushline(F,1,1030,1390,[['fern',.5],['devil',.5]],.9)},
    gravelbar:function(){var F=S.rng(R.seed^0x57c3),k,u,v,b=lay.bars[0],w,q,cols=[[128,116,96],[104,96,82],[150,138,116],[92,88,80],[120,98,76],[166,156,136]];patches(F,50,[[84,100,40],[92,74,44]],70,20,.45);
      // fine gravel, thumbnail to fist, sorted by the water: coarse where it's wet, sandy at the back, with old high-water lines across it
      for(k=0;k<9000;k++){u=b[1]+(F()+F()-1)*b[2]*1.15;w=barAt(u,1)+6;if(w<9)continue;q=F();v=R.near(u)-3+q*w;if(N(u*.05+40,v*.09+12)<.30)continue;var z=(.7+Math.pow(F(),4)*3.1)*(1.15-q*.45);c.fillStyle='rgba(30,26,18,.30)';c.beginPath();c.ellipse(u+z*.4,v+z*.45,z,z*.76,F()*3,0,7);c.fill();c.fillStyle=css(mix(cols[F()*6|0],cover>.4&&win?SN[1]:[70,60,44],cover>.4&&win?.5:q<.12?.45:F()*.16));c.beginPath();c.ellipse(u,v,z,z*.76,F()*3,0,7);c.fill()}
      for(k=0;k<3;k++)for(j=0;j<150;j++){u=b[1]+(F()+F()-1)*b[2];w=barAt(u,1);if(w<26)continue;v=R.near(u)+w*(.34+k*.23)+(N(u*.02+k*9,3)-.5)*16+(F()-.5)*3;var a=(F()-.5)*.9,l=2+F()*6;c.strokeStyle=css([[74,58,38],[120,100,72],[52,44,30]][j%3],.6);c.lineWidth=.5+F()*.7;c.beginPath();c.moveTo(u,v);c.lineTo(u+Math.cos(a)*l,v+Math.sin(a)*l);c.stroke()}
      strew(F,26,[[120,116,104],[98,96,88]],1,6,{at:b[1],w:b[2],back:40,on:1});
      deadfall(1120,R.near(1120)+40,-.12,130,9,233);sedge(F,-1,-10,1410,34,1);sedge(F,1,-10,290,30,1);sedge(F,1,1080,1410,30,1);sedge(F,1,290,1080,24,.9);boughs(F,[[180,-1,58],[690,-1,52],[1240,-1,60]]);
      brushline(F,-1,20,1390,[['salmonberry',.6],['fern',.4]],.42);brushline(F,1,20,250,[['salmonberry',.7],['fern',.3]],.8);brushline(F,1,1120,1390,[['salmonberry',.7],['fern',.3]],.8)},
    mossdrops:function(){var F=S.rng(R.seed^0x57c5),tone=[[96,102,98],[78,86,82],[116,120,112]],k,u;patches(F,80,[[62,78,30],[84,66,38],[46,60,26]],70,24,.5);giants(lay.giants.filter(function(p){return p[4]!=='block'}),tone,F,1,0);giants(lay.giants.filter(function(p){return p[4]==='block'}),[[92,88,66]],F,1.9,0);mossOn(652,16,66,F);strew(F,220,tone,0,19,{moss:1,back:30});
      log(590,R.far(590)+18,.7,150,13,1);log(1100,R.far(1100)+12,.36,130,11,1);for(k=0;k<6;k++){u=90+k*235+F()*60;nurse(u,k%3===2?R.near(u)+54+F()*20:R.far(u)-70-F()*Math.max(10,farD-110),(F()-.5)*1.4,130+F()*70,13+F()*6,240+k,F)}
      // berry bushes all the way up the slope, big ones and small ones, gone in places where it has slid
      for(k=0;k<210;k++){u=20+F()*1370;if(u>585&&u<725)continue;var up=Math.pow(F(),1.5),v=R.far(u)-up*78+2,q=7+F()*F()*19;if(N(u*.013+4,v*.022+9)<.36+up*.10)continue;spots.push({u:u,v:v-q*.35,r:q,b:F()<.60?'salmonberry':F()<.5?'willow':F()<.6?'devil':'fern',k:F()*5|0,f:F()<.5,x:.85+F()*.4,y:.85+F()*.3})}brushline(F,1,20,700,[['fern',1]],.9);leaves(F,120,['#b0a03a','#8c7a2c','#c8b04a']);brushline(F,1,1040,1390,[['fern',.8],['devil',.2]],.9);dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}})},
    // the tide's edge
    tideflat:function(){var F=S.rng(R.seed^0x57c7),tone=[[104,104,98],[78,80,76],[134,130,118],[64,68,64]],k,u,v,j;patches(F,70,[[150,150,80],[112,124,62],[128,112,72]],100,14,.42);
      lay.bars.forEach(function(b){strew(F,260,tone,b[0],7,{at:b[1],w:b[2]*1.15,back:78,on:1})});
      // rockweed, olive and brown, on everything the tide covers
      for(k=0;k<520;k++){var b=lay.bars[k%3],sd=b[0];u=b[1]+(F()+F()-1)*b[2]*1.1;v=sd<0?R.far(u)-2-F()*F()*36:R.near(u)+2+F()*F()*36;if(sd>0&&Math.abs(u-lay.path)<34||N(u*.03+4,v*.05+4)<.42)continue;for(j=0;j<4;j++){c.fillStyle=css([[92,84,34],[120,102,42],[66,64,30],[142,120,54]][(k+j)%4],.8);blob(u+(F()-.5)*8,v+(F()-.5)*5,1.4+F()*2.2,1+F()*1.4,k+j)}}
      fringe(F,1200,1.35,{back:34,gap:.28,bars:1});bunch(F,1300,1.15);sward(F,1700);clumps(F,260,12,11);
      [[330,-1,34,.06,190,15],[420,-1,60,-.12,150,12],[1080,-1,40,.10,210,16],[1190,-1,66,-.2,130,10],[640,1,58,.08,170,13],[1090,1,46,-.10,190,15],[1010,1,70,.22,120,9],[230,1,40,.05,160,12]].forEach(function(o,i){deadfall(o[0],o[1]<0?R.far(o[0])-o[2]-barAt(o[0],-1)*.7:R.near(o[0])+o[2],o[3],o[4],o[5],250+i)});lay.ponds.forEach(function(p,i){pondlet(p[0],p[1],p[2],p[3],i+7,F)})},
    // Batten Kill: the long flat under the oak
    oakflat:function(){var F=S.rng(R.seed^0x54a1),k,u,v,wild=[['alder',.62],['osier',.22],['willow',.16]];
      patches(F,40,[[92,110,48],[120,104,62]],60,18,.4);
      spots.push({u:905,v:R.far(905)-8,r:74,kind:'oak',k:2,f:0,x:1.05,y:1.05});rootwad(700,R.far(700)-2,1.2,34,F);log(716,R.far(716)+10,.52,140,11,1);log(546,R.far(546)+2,.46,150,13,1);log(604,R.far(604)+16,.10,120,9,1);log(1024,R.far(1024)+2,1.15,90,8,1);rootwad(1110,R.far(1110)-4,1.35,30,F);
      brushline(F,-1,20,900,wild,1.1);brushline(F,-1,985,1390,wild,1.1);brushline(F,1,20,690,wild,1);brushline(F,1,940,1390,wild,1);
      wood(F,320,function(u,v){return v>R.near(u)?v>R.near(u)+54:v<R.far(u)-44},24,46,[['maple',.44],['sycamore',.18],['birch',.16],['hemlock',.12],['oak',.10]],1);
      fringe(F,420,1,{gap:.36});clumps(F,180,9,9);sward(F,700)},
    // driftwood and gray gravel
    driftbar:function(){var F=S.rng(R.seed^0x54a3),tone=[[154,152,146],[132,130,124],[172,164,150],[140,124,106]],k,u,wild=[['willow',.5],['alder',.38],['osier',.12]];
      patches(F,40,[[92,110,48],[120,104,62]],60,18,.4);
      strew(F,240,tone,1,7,{at:880,w:230,back:56,on:1});strew(F,90,tone,-1,7,{at:1240,w:140,back:34});strew(F,40,tone,0,9);
      EX.jam(F);log(438,R.far(438)+6,.30,150,13,1);log(462,R.far(462)-4,.74,110,10,1);log(470,R.far(470)+14,.06,90,7,1);
      for(k=0;k<34;k++){u=424+F()*96;var y=R.far(u)-8+F()*26,a=(F()-.3)*1.8,l=14+F()*24;c.lineCap='round';c.strokeStyle='rgba(20,18,8,.3)';c.lineWidth=2;c.beginPath();c.moveTo(u+2,y+3);c.lineTo(u+Math.cos(a)*l+2,y+Math.sin(a)*l+3);c.stroke();c.strokeStyle=css(mix([112,94,72],[196,186,168],F()));c.lineWidth=.9+F()*1.6;[c,solid].forEach(function(g){if(!g)return;g.lineCap='round';g.strokeStyle=c.strokeStyle;g.lineWidth=c.lineWidth;g.beginPath();g.moveTo(u,y);g.lineTo(u+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()})}
      deadfall(1000,R.near(1000)+34,.18,150,11,121);deadfall(706,R.near(706)+30,2.7,110,8,122);deadfall(1230,R.far(1230)-22,.1,120,9,123);
      brushline(F,-1,20,430,wild,1);brushline(F,-1,560,1100,wild,1);brushline(F,1,20,470,wild,1);brushline(F,1,1100,1390,wild,1);
      wood(F,300,function(u,v){return v>R.near(u)?v>R.near(u)+50+barAt(u,1):v<R.far(u)-48-barAt(u,-1)},22,44,[['maple',.40],['sycamore',.34],['birch',.14],['hemlock',.12]],1);
      fringe(F,320,.95);clumps(F,150,9,9);sward(F,600)},
    // the ledge: beds of granite tipped into the river, hemlocks over it, the hayfield behind you
    graniteledge:function(){var F=S.rng(R.seed^0x54a5),W=lay.ledgewall,tone=[[146,146,142],[128,130,128],[162,158,150],[118,116,112]],k,u,v,q;cliff=W;
      // needles under the hemlocks, and the field mown in stripes on this side
      if(cover<.9){for(k=0;k<40;k++){u=F()*S.U;dirt(u,F()*(R.far(u)-30),50+F()*50,16+F()*18,mix([112,84,54],[84,74,46],F()),.42)}
        c.save();edgePath(c,function(u){return R.near(u)+44},S.V+30,1,0);c.clip();for(k=0;k<16;k++){c.fillStyle=k%2?'rgba(222,236,140,.20)':'rgba(30,70,20,.12)';c.beginPath();c.moveTo(k*110-160,S.V+20);c.lineTo(k*110-50,S.V+20);c.lineTo(k*110+20,R.near(700)-60);c.lineTo(k*110-90,R.near(700)-60);c.fill()}c.restore()}
      buttress(F,'ledge',80,W[0]-10,W[1]+10,function(u,v){var d=R.far(u)-v,e=smooth(W[0]-20,W[0]+100,u)*(1-smooth(W[1]-110,W[1]+20,u));return Math.min(d-3,e*(64+N(u*.02,5)*26)-d)/12+(N(u*.03,v*.05)-.5)*1.3},tone,[40,23,12],{form:'slab',moss:.35,tall:.1});
      gloom(W[0]+10,W[1],15);giants(lay.giants,tone,F,.4,0);strew(F,40,tone,-1,13,{at:790,w:380,back:8,moss:.4});strew(F,60,tone,0,10,{moss:.3});
      for(k=0;k<11;k++){u=W[0]+50+k*62+F()*30;spots.push({u:u,v:R.far(u)-34-F()*36,r:26+F()*18,kind:'hemlock',k:k%5,f:F()<.5,x:1,y:1})}
      wood(F,300,function(u,v){return v<R.far(u)-60||u<W[0]-20&&v<R.far(u)-34},20,42,[['hemlock',.66],['birch',.18],['maple',.16]]);
      brushline(F,-1,20,400,[['alder',.7],['fern',.3]],1);brushline(F,-1,1180,1390,[['alder',.7],['fern',.3]],1);brushline(F,1,20,560,[['osier',.5],['alder',.5]],.7);brushline(F,1,1010,1390,[['osier',.5],['alder',.5]],.8);
      fringe(F,500,1.05,{side:1,gap:.3});clumps(F,150,9,9);sward(F,900);if(sea==='summer')drifts(F,16,12,function(x,y){dot(x,y,1.2+F()*.8,F()<.5?'#f7f3e8':'#f4d24a')});if(sea==='fall')drifts(F,16,14,goldenrod)},
    // fast water under the hemlocks
    hemlockrun:function(){var F=S.rng(R.seed^0x54a7),tone=[[136,138,134],[118,120,116],[156,150,140],[108,106,100]],k,u,v,j;
      if(cover<.9)for(k=0;k<46;k++){u=F()*S.U;v=F()<.75?F()*(R.far(u)-26):R.near(u)+40+F()*60;dirt(u,v,46+F()*50,14+F()*18,mix([112,80,50],[78,66,42],F()),.45)}
      buttress(F,'hrun',46,60,S.U-60,function(u,v){var d=R.far(u)-v;return (Math.min(d-3,40-d)/12)+(N(u*.012+3,4)-.52)*9+(N(u*.04,v*.05)-.5)*1.2},tone,[30,18,10],{moss:.7,tall:.2});
      strew(F,110,tone,-1,15,{back:26,moss:.6});strew(F,90,tone,1,16,{moss:.4});gloom(-20,S.U+20,8);
      // roots let down over the ledge
      for(k=0;k<120;k++){u=F()*S.U;if(N(u*.01+60,2)<.5)continue;v=R.far(u)-6-F()*18;var a=1.57+(F()-.5)*1.5;c.lineCap='round';for(j=0;j<2;j++){c.strokeStyle=j?css(mix([104,82,58],[70,54,38],F())):'rgba(14,16,8,.4)';c.lineWidth=1+F()*1.8;c.beginPath();c.moveTo(u+(j?0:1.5),v+(j?0:2));c.quadraticCurveTo(u+Math.cos(a)*9+(F()-.5)*8,v+8,u+Math.cos(a)*14,v+12+F()*12);c.stroke()}}
      wood(F,620,function(u,v){return v>R.near(u)?v>R.near(u)+46:v<R.far(u)-22},20,44,[['hemlock',.70],['birch',.16],['maple',.14]],1);
      log(612,R.far(612)+6,.62,140,11,0);brushline(F,1,20,640,[['fern',.6],['alder',.4]],.9);brushline(F,1,960,1390,[['fern',.6],['alder',.4]],.9);
      fringe(F,240,.85,{side:1});clumps(F,80,8,8);dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}});dipper.thrush=1},
    // Timber Coulee: the pasture and the stone laid along the bend
    lunkers:function(){var F=S.rng(R.seed^0x54b1),L=lay.lunker,tone=[[196,188,160],[178,172,148],[208,198,170],[164,158,136]],k,j,u,v,q;
      patches(F,60,[[150,168,80],[176,172,96],[96,132,58]],70,14,.36);
      // cow paths, never quite straight and always side by side
      for(j=0;j<3;j++){var P=[];for(k=0;k<=90;k++){u=-10+k*16;P.push([u,R.far(200+u*.86+j*90)*.5+R.far(u)*.5-46-j*17-(N(u*.0055+j*20,3)-.5)*88+(N(u*.03+j*9,7)-.5)*18,clamp((N(u*.011+j*31,9)-.36)*2.6,0,.95)])}track(P,11,cover>.9?SN[1]:[158,132,94])}
      // the shelf's shadow first, then two courses of flat rock over it, fitted by somebody in waders
      gloom(L[0],L[1],7);for(j=1;j>=0;j--)for(u=L[0]+(j?8:0);u<L[1];u+=q*1.55){q=9+F()*7;var e=smooth(L[0],L[0]+50,u)*(1-smooth(L[1]-50,L[1],u));if(F()>e+.25)continue;shoreRock(u,R.far(u)-2-j*11+(F()-.5)*3,q,mix(tone[k++%4],stone,F()*.4),sn?0:.1)}
      strew(F,40,tone,-1,11,{at:960,w:190,back:26});strew(F,36,tone,1,9,{at:712,w:60,back:14});strew(F,40,tone,0,7);
      fringe(F,520,.62,{gap:.30,back:14});bunch(F,240,.45);
      // thistle and burdock, which cows won't eat
      for(k=0;k<26;k++){u=F()*S.U;v=F()<.6?20+F()*(R.far(u)-60):R.near(u)+40+F()*70;if(!clear(u,v,9))continue;clump1(u,v)}
      function clump1(x,y){for(var i=0;i<4;i++)tuft(x+(F()-.5)*8,y+(F()-.5)*6,F,.8);if(sea==='summer'||sea==='fall')for(i=0;i<5;i++)dot(x+(F()-.5)*10,y-4+(F()-.5)*7,1.3,sea==='fall'?'#b9a27a':'#b660b0')}
      if(cover<.5)for(k=0;k<16;k++){u=F()*S.U;v=30+F()*(R.far(u)-80);dot(u+1,v+1.4,3.2,'rgba(20,24,8,.3)');c.fillStyle='#5a4a30';blob(u,v,3.4,2.8,k)}
      sward(F,260)},
    // over your head on both sides
    parsnip:function(){var F=S.rng(R.seed^0x54b3),k,j,u,v,Q=lay.seep,P=[],q,a;patches(F,50,[[150,160,70],[100,140,56]],80,16,.36);
      springrun(F);
      fringe(F,1100,1.5,{gap:.24,back:34});bunch(F,900,1.1);clumps(F,420,12,13);sward(F,1800);thicket(lay.willows,F);
      // parsnip in flower: flat yellow plates on tall stems, brown by fall
      if(!win)for(k=0;k<230;k++){u=F()*S.U;var sd=k%2?-1:1;if(N(u*.011+sd*5,8)<.45||sd>0&&Math.abs(u-lay.path)<50)continue;v=(sd<0?R.far(u):R.near(u))-0+sd*(16+F()*F()*70);dot(u+3,v+4,3.4,'rgba(16,30,10,.22)');for(j=0;j<11;j++){a=F()*6.283;q=Math.sqrt(F())*4.6;dot(u+Math.cos(a)*q,v+Math.sin(a)*q*.86,.8+F()*.5,sea==='fall'?['#8a6a3c','#a88450'][j%2]:sea==='spring'?['#8fb24a','#a8c45c'][j%2]:['#e6cf3a','#f3e268','#c9b42e'][j%3])}}
      if(sea==='fall')drifts(F,18,14,goldenrod)},
    // the county bridge
    countyroad:function(){var F=S.rng(R.seed^0x54b5),T=lay.road,tone=[[196,188,160],[178,172,148],[208,198,170],[164,158,136]],k,u,v;patches(F,50,[[150,160,70],[100,140,56]],80,16,.36);
      crossing(T,'road');for(k=0;k<54;k++){var sd=k%2?-1:1;u=T[0]+(F()<.5?-1:1)*(T[1]+8+F()*46);shoreRock(u,(sd<0?R.far(u):R.near(u))+sd*F()*24,7+F()*11,mix(tone[k%4],[150,150,146],.4),0)}
      strew(F,70,tone,0,10,{off:function(u){return u<T[0]+T[1]+50}});fringe(F,760,1.15,{gap:.30,back:26});bunch(F,420,.9);clumps(F,300,11,11);sward(F,1300);
      wood(F,90,function(u,v){return u>T[0]+T[1]+60&&v<R.far(u)-70&&N(u*.006,3)>.5},20,38,[['maple',.6],['oak',.4]]);thicket(lay.willows,F);
      brushline(F,-1,820,1000,[['willow',.6],['alder',.4]],.6);if(sea==='summer'){drifts(F,14,12,function(x,y){dot(x,y,1.2+F()*.8,F()<.6?'#b660b0':'#f4d24a')})}else if(sea==='fall')drifts(F,22,15,goldenrod)},
    // under the hill
    boxelder:function(){var F=S.rng(R.seed^0x54b7),tone=[[196,188,160],[178,172,148],[208,198,170],[164,158,136]],k,u;if(cover<.9)patches(F,50,[[116,96,58],[96,110,50]],56,18,.42);
      giants(lay.giants,tone,F,.35,1);strew(F,120,tone,-1,14,{back:34,moss:.4});strew(F,60,tone,1,11,{moss:.2});
      for(k=0;k<26;k++){u=F()*S.U;var v=14+F()*(R.far(u)-50);if(clear(u,v,14))shoreRock(u,v,8+F()*F()*18,tone[k%4],.5)}
      undercut(760,1040,F);downed(972,R.far(972)-8,1.05,96,10,F);log(400,R.far(400)+4,.5,100,8,1);
      wood(F,420,function(u,v){return v>R.near(u)?v>R.near(u)+66&&N(u*.008,9)>.42:v<R.far(u)-28},18,42,[['maple',.44],['oak',.40],['cedar',.16]],1);
      brushline(F,-1,20,1390,[['fern',.45],['alder',.35],['willow',.2]],.6);fringe(F,520,1.05,{gap:.34});clumps(F,200,10,10);sward(F,800);if(sea==='fall')drifts(F,12,12,goldenrod)},
    // Muleshoe Bend: chalky old lake bed over the river, weed below it
    muleshoe:function(){var F=S.rng(R.seed^0x53a1),k,u,v;sandface(F);
      patches(F,40,[[206,196,120],[230,222,200],[120,150,64]],70,13,.34);
      // two warm seeps down the face: broad thin stains, rust where they're wettest
      [[930,26,34],[1230,22,46]].forEach(function(o,m){var bot=R.far(o[0])+8,x0=o[0]-90,o2=canvas(180,bot-o[1]),g=o2.getContext('2d'),im=g.createImageData(o2.width,o2.height),d=im.data,a,b;
        for(b=0;b<o2.height;b++)for(a=0;a<180;a++){u=x0+a;v=o[1]+b;var t=b/o2.height,mid=o[0]+(N(v*.022+m*9,3)-.5)*34+t*8,w=(5+t*o[2])*(.6+N(v*.05,m*7+2)*.8),e=1-Math.abs(u-mid)/w,run=N(u*.22+(N(u*.05,v*.03)-.5)*3,v*.02+m*5),f=N(u*.6,v*.5),z=e*1.3+(run-.5)*1.9+(f-.5)*.5;if(e<-.4||v>R.far(u)+3)continue;
          var C=mix([222,196,136],mix([204,142,72],[128,92,58],smooth(.5,.8,run)),smooth(.2,1.1,z)),q=(b*180+a)*4,l=.92+(f-.5)*.22;d[q]=C[0]*l;d[q+1]=C[1]*l;d[q+2]=C[2]*l;d[q+3]=255*smooth(0,.9,z)*smooth(0,.12,t)*.62}
        g.putImageData(im,0,0);c.drawImage(o2,x0,o[1]);free(o2);(vents=vents||[]).push({u:o[0],v:o[1]+6,r:10})});
      strew(F,60,[[214,206,188],[190,178,158],[150,138,122]],-1,9,{at:980,w:420});
      wood(F,220,function(u,v){return u<430&&v<R.far(u)-90||v>R.near(u)+60},14,29,[['lodgepole',.76],['snag',.24]],1);
      deadfall(250,70,.3,140,9,81);deadfall(390,96,-.4,124,8,82);deadfall(480,R.near(480)+58,.2,130,9,83);deadfall(1130,R.near(1130)+50,2.8,120,8,84);
      fringe(F,900,1.15,{side:1,back:26,gap:.30});fringe(F,300,1.1);bunch(F,500,.8);clumps(F,260,10,9);sward(F,1500);if(!win&&sea!=='fall')drifts(F,14,9,function(x,y){dot(x,y,1.1+F()*.8,F()<.6?'#f0d468':'#9a86dc')})},
    // Ojo Caliente: lava shelves
    lavaledge:function(){var F=S.rng(R.seed^0x53a3),tone=[[92,80,70],[108,92,78],[80,72,66]],k,u,v;
      c.save();edgePath(c,R.far,-1,-1,0);c.rect(-30,-210,S.U+60,S.V+420);c.clip('evenodd');lay.floors.forEach(function(T){floor(T,[134,108,78],.94)});for(k=0;k<70;k++){u=60+F()*1290;v=S.lerp(R.far(u)+22,R.near(u)-22,F());if(R.wet(u,v,16))weed(u,v,[[92,140,30],[160,196,44],[44,74,22]])};c.restore();R.rocks.forEach(boulder);
      patches(F,40,[[206,196,120],[120,150,64],[214,204,184]],70,13,.34);
      lay.floors.forEach(function(T,i){for(k=0;k<9;k++){var sd=k%2?-1:1;u=T[0]+F()*(T[1]-T[0]);if(sd>0&&Math.abs(u-lay.path)<80)continue;shoreRock(u,(sd<0?R.far(u):R.near(u))-sd*(F()*8-5),12+F()*20,tone[k%3],0)}});
      strew(F,80,tone,0,12);wood(F,420,function(u,v){return N(u*.012+3,v*.02+7)>.47&&(v>R.near(u)||v<R.far(u)-46)},15,31,[['lodgepole',.8],['snag',.2]],1);
      deadfall(650,56,.24,140,9,81);deadfall(960,40,-.3,126,8,82);deadfall(300,R.near(300)+46,.4,126,8,83);
      fringe(F,560,1.05);bunch(F,360,.8);clumps(F,220,9,9);sward(F,1300);if(!win&&sea!=='fall')drifts(F,12,9,function(x,y){dot(x,y,1.1+F()*.8,'#f0d468')})},
    // the Broads: grass, silver logs, timber
    broads:function(){var F=S.rng(R.seed^0x53a5),k,u,v,q;undercut(lay.under[0],lay.under[1],F);patches(F,50,[[206,196,120],[120,160,60]],90,13,.34);
      log(330,R.near(330)-8,-.62,160,13,1);log(1050,R.far(1050)+4,.55,130,11,1);
      var D=[];for(k=0;k<400&&D.length<23;k++){u=F()*S.U;v=F()<.6?14+F()*(R.far(u)-44):R.near(u)+36+F()*90;q=80+F()*84;if(v>R.near(u)&&Math.abs(u-lay.path)<120||D.some(function(p){return Math.hypot(p[0]-u,(p[1]-v)*1.6)<56}))continue;D.push([u,v]);deadfall(u,v,(N(u*.004,v*.01+3)-.5)*3+(F()-.5)*.9,q,6+F()*5,90+k%9)}
      wood(F,560,function(u,v){return v<R.far(u)&&v<62*N(u*.006+3,4)+12||v>S.V-36||F()<.05},14,30,[['lodgepole',.72],['snag',.28]],1);
      fringe(F,1000,1.2,{back:28,gap:.28});bunch(F,600,.8);clumps(F,340,11,10);sward(F,1700);if(!win&&sea!=='fall')drifts(F,22,11,function(x,y){dot(x+(F()-.5)*12,y+(F()-.5)*8,1.1+F()*.8,F()<.6?'#f0d468':'#f4f1e6')})},
    // Firehole Canyon
    firecanyon:function(){var F=S.rng(R.seed^0x53a7),tone=[[138,112,94],[156,130,108],[120,98,86],[170,140,110]],I=lay.isle,k,u,v;
      patches(F,40,[[120,92,60],[92,98,52]],54,18,.42);
      buttress(F,'rhyo',120,-30,S.U+30,function(u,v){var d=R.far(u)-v,g=N(u*.007+3,7);return Math.min(d-4,(74+g*54-d))/14+(N(u*.03,v*.05)-.5)*1.8-(g<.30?1.8:0)},tone,[38,22,12],{warm:1,tall:.55});
      gloom(-20,S.U+20,11);giants(lay.giants,tone,F,.05,1);strew(F,130,tone,0,15,{back:14});
      islegrass(F,I,150,.8);for(k=0;k<16;k++){var t=F()*6.283;shoreRock(I[0]+Math.cos(t)*I[2]*.96,I[1]+S.isleBend(Math.cos(t))+Math.sin(t)*I[3]*.95,6+F()*9,tone[k%4],0)}
      spots.push({u:I[0]+4,v:I[1]+S.isleBend(.05)-4,r:36,kind:'lodgepole',k:2,f:0,x:1,y:1});
      wood(F,700,function(u,v){return v>R.near(u)||R.far(u)-v>104+N(u*.02,3)*24||F()<.03},14,33,[['lodgepole',.84],['snag',.16]],1);
      log(460,388,.35,150,11,1);fringe(F,200,.85,{side:1});clumps(F,90,8,8);sward(F,300);dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}})},
    // beaver country up the Thorofare
    lodges:function(){var F=S.rng(R.seed^0x53b1),k,u,v,t,Q=lay.ponds.concat([lay.nearpond]);undercut(lay.under[0],lay.under[1],F);patches(F,50,[[196,186,104],[120,144,60]],80,13,.36);
      function away(u,v){return Q.every(function(p){var a=(u-p[0])/(p[2]+16),b=(v-p[1])/(p[3]+17);return a*a+b*b>1})}
      for(k=0;k<1700;k++){u=F()*S.U;v=F()<.6?F()*(R.far(u)-14):R.near(u)+30+F()*120;if(!away(u,v)||Math.abs(N(u*.007+13,v*.014+5)-.5)>.12||v>R.near(u)&&Math.abs(u-lay.path)<80)continue;spots.push({u:u,v:v,r:8+F()*14,b:F()<.94?'willow':'osier',k:k%5,f:F()<.5,x:1,y:1})}
      fringe(F,700,1.15,{gap:.34});clumps(F,280,10,10);bunch(F,420,.8);sward(F,1300);
      Q.forEach(function(p,i){pondlet(p[0],p[1],p[2],p[3],i+3,F);keep(p[0],p[1],p[3]+6);keep(p[0]-p[2]*.6,p[1],p[3]);keep(p[0]+p[2]*.6,p[1],p[3])});
      // a lodge in the biggest one: sticks and mud
      u=262;v=56;c.fillStyle='rgba(14,16,10,.4)';blob(u+5,v+6,25,17,3);c.fillStyle=cover>.9?'#dfe7ee':'#54442f';blob(u,v,23,15,3);for(k=0;k<130;k++){t=F()*6.283;var q=Math.sqrt(F()),x=u+Math.cos(t)*q*22,y=v+Math.sin(t)*q*14,an=t+1.57+(F()-.5)*1.4,l=5+F()*11;c.strokeStyle=css(mix([92,74,52],[196,184,164],F()));c.lineWidth=.9+F()*1.3;c.lineCap='round';c.beginPath();c.moveTo(x-Math.cos(an)*l/2,y-Math.sin(an)*l/2);c.lineTo(x+Math.cos(an)*l/2,y+Math.sin(an)*l/2);c.stroke()}
      log(604,R.near(604)-14,-.4,130,8,1);thicket(lay.willows,F);if(sea==='summer')drifts(F,10,10,function(x,y){dot(x,y,1.2+F()*.8,F()<.5?'#d8463a':'#f1e8b8')})},
    // the burn of 1988
    oldburn:function(){var F=S.rng(R.seed^0x53b3),k,u,v,tone=[[154,95,76],[116,127,122],[179,164,142],[139,122,128]];patches(F,50,[[196,176,112],[120,104,64]],70,14,.4);
      EX.jam(F);strew(F,170,tone,1,9,{at:890,w:210,back:44});strew(F,110,tone,-1,9,{at:200,w:180,back:44});strew(F,50,tone,0,11);
      for(k=0;k<26;k++){u=F()*S.U;v=F()<.65?14+F()*(R.far(u)-46):R.near(u)+44+F()*80;if(v>R.near(u)&&Math.abs(u-lay.path)<120)continue;deadfall(u,v,(F()-.5)*2.6,80+F()*80,6+F()*5,100+k%9)}
      wood(F,900,function(u,v){return v>R.near(u)+30||v<R.far(u)-22},12,28,[['snag',.52],['lodgepole',.36],['spruce',.12]],1);
      fringe(F,420,1);clumps(F,200,9,9);bunch(F,260,.8);sward(F,800);thicket(lay.willows,F);
      if(sea==='summer')drifts(F,34,12,function(x,y){dot(x+1.6,y+1.8,1.8,'rgba(16,34,14,.24)');dot(x,y,1.2+F()*.9,F()<.5?'#c8519a':'#dd7fb8')});if(sea==='fall')drifts(F,30,11,function(x,y){dot(x,y,1.4+F(),F()<.5?'#a5342a':'#c65a34')})},
    // logs the river has stacked, from lay.heap, and the sticks caught in them
    jam:function(F){var H=lay.heap,k,u,v;H.forEach(function(o,i){log(o[0],o[1],o[2],o[3],o[4],i%3!==1)});rootwad(H[0][0]-46,H[0][1]+20,-2.5,30,F);
      for(k=0;k<30;k++){u=H[0][0]-24+F()*130;v=H[0][1]-28+F()*34;var a=(F()-.5)*2.2,l=16+F()*30,w=1+F()*1.8,co=css(mix([112,94,72],[190,180,164],F()));c.lineCap='round';c.strokeStyle='rgba(20,18,8,.3)';c.lineWidth=w*1.2;c.beginPath();c.moveTo(u+2,v+3);c.lineTo(u+Math.cos(a)*l+2,v+Math.sin(a)*l+3);c.stroke();[c,solid].forEach(function(g){if(!g)return;g.lineCap='round';g.strokeStyle=co;g.lineWidth=w;g.beginPath();g.moveTo(u,v);g.lineTo(u+Math.cos(a)*l,v+Math.sin(a)*l);g.stroke()})}},
    // Hawks Rest
    hawksrest:function(){var F=S.rng(R.seed^0x53b5),W=lay.wall,tone=[[124,106,92],[108,94,86],[142,122,102],[98,88,84]],k;cliff=W;patches(F,40,[[196,176,112],[112,92,60]],60,16,.4);
      buttress(F,'hawk',170,W[0]-20,S.U+30,function(u,v){var d=R.far(u)-v,g=N(u*.006+3,7);return Math.min(d-3,smooth(W[0]-20,W[0]+260,u)*(150+g*50)-d,(d-18)*.9)/14+(N(u*.03,v*.05)-.5)*1.6},tone,[46,26,13],{tall:.6});
      gloom(W[0]+30,S.U+20,14);giants(lay.giants,tone,F,0,0);strew(F,60,tone,-1,15,{at:900,w:480,back:12});strew(F,150,[[154,95,76],[116,127,122],[179,164,142],[139,122,128]],1,8,{at:890,w:240,back:42});strew(F,50,tone,0,10);
      wood(F,700,function(u,v){return v>R.near(u)||u<W[0]+40?Math.abs(u-lay.plank[0])>64:v<R.far(u)-60&&F()<.16},14,36,[['spruce',.7],['lodgepole',.22],['snag',.08]],1);
      fringe(F,340,.95);clumps(F,150,9,9);bunch(F,200,.8);sward(F,700);thicket(lay.willows,F);boards()},
    // the big meadow
    longmeadow:function(){EX.peatbank();var F=S.rng(R.seed^0x53b7),k,u,v,tone=[[154,95,76],[116,127,122],[179,164,142],[139,122,128],[185,138,98]];
      for(k=0;k<30;k++){u=840+(F()+F()-1)*300;dirt(u,R.near(u)+10+F()*barAt(u,1)*.6,40+F()*50,5+F()*6,cover>.9?SN[1]:mix(barc,[214,204,186],F()*.6),.4)}
      strew(F,260,tone,1,7,{at:860,w:330,back:78,on:1});strew(F,60,tone,-1,8,{at:200,w:160,back:40});
      fallen(674,R.far(674)-30,1.02,170,1,F);fallen(1004,R.far(1004)-26,1.3,140,0,F);rootwad(560,R.far(560)-2,1.3,40,F);deadfall(980,R.near(980)+48,.14,150,10,111);deadfall(690,R.near(690)+40,-.2,120,8,112)},
    // Slough Creek's first meadow: the peat bank
    peatbank:function(){var F=S.rng(R.seed^0x52b1),k,u,v,B=lay.peat,j,wet=cover>.9?.6:1;
      patches(F,40,[[196,186,104],[120,144,66]],80,14,.36);
      function up(u){return smooth(B[0],B[0]+110,u)*(1-smooth(B[1]-110,B[1],u))}
      // the face of it: layers of dark peat, slumped here and there, with roots showing
      c.save();for(j=0;j<11;j++){c.beginPath();for(u=B[0];u<=B[1];u+=5){var h=up(u)*(21+(N(u*.02,5)-.5)*14),y=R.far(u)+3-h*j/11+(N(u*.07+j*3,j)-.5)*3.6*up(u);u===B[0]?c.moveTo(u,y):c.lineTo(u,y)}c.strokeStyle=css(mix([[44,34,26],[62,48,34],[52,40,30],[78,60,42]][j%4],[24,22,18],j<2?.6:0));c.lineWidth=2.9;c.stroke()}c.restore();
      if(solid){solid.fillStyle='#000';for(u=B[0];u<=B[1];u+=6)solid.fillRect(u,R.far(u)-20,7,23)}
      for(k=0;k<170;k++){u=B[0]+F()*(B[1]-B[0]);h=up(u)*20;if(h<8)continue;y=R.far(u)-h+2+F()*4;c.strokeStyle=css([[120,96,66],[30,24,18],[150,124,86]][k%3],.7);c.lineWidth=.5+F()*.5;c.beginPath();c.moveTo(u,y);c.quadraticCurveTo(u+(F()-.5)*6,y+5,u+(F()-.5)*8,y+7+F()*9);c.stroke()}
      gloom(B[0],B[1],6);
      for(k=0;k<9;k++){u=B[0]+90+k*70+F()*30;if(u>B[1]-60)break;v=R.far(u)+7+F()*9;c.fillStyle='rgba(4,16,18,.4)';blob(u+3,v+4,10,6,k);c.fillStyle=css([58,44,32]);blob(u,v,7+F()*6,4+F()*3,k);for(j=0;j<7;j++)tuft(u+(F()-.5)*9,v-2+(F()-.5)*4,F,.4)}
      // and the grass bent over the top of it
      for(k=0;k<620;k++){u=B[0]-40+F()*(B[1]-B[0]+80);tuft(u,R.far(u)-up(u)*20-F()*F()*22+2,F,.9+F()*.5)}
      wood(F,1500,function(u,v){return v<R.far(u)-62-26*N(u*.012,2)-(u>300&&u<520?26:0)},13,30,[['spruce',.62],['lodgepole',.38]]);
      fringe(F,420,1,{gap:.44});clumps(F,280,10,9);sward(F,1100);thicket(lay.willows,F);strew(F,110,[[112,88,76],[104,106,102],[150,136,114],[86,82,78]],1,9,{at:850,w:290,back:46,on:1});
      if(sea==='summer')drifts(F,10,12,function(x,y){dot(x,y,1.2+F()*.8,F()<.5?'#c77fb4':'#f3efe2')})},
    // the short canyon between two meadows
    between:function(){var F=S.rng(R.seed^0x52b3),tone=[[150,146,140],[134,132,130],[166,158,148],[122,118,116]];
      patches(F,46,[[112,92,60],[88,100,54]],54,20,.42);giants(lay.giants,tone,F,.25,0);
      for(var k=0;k<34;k++){var u=F()*S.U,q=9+F()*F()*22;shoreRock(u,F()<.7?R.far(u)-30-F()*farD*.7:R.near(u)+40+F()*50,q,tone[k%4],sn?0:.25)}
      strew(F,130,tone,0,17);wood(F,1000,function(){return 1},14,32,[['lodgepole',.6],['spruce',.4]],1);
      log(1010,R.far(1010)+16,.5,170,10,1);log(500,R.near(500)-10,-.45,150,9,1);deadfall(300,50,.4,130,8,71);deadfall(880,40,-.3,120,7,72);
      fringe(F,200,.85);clumps(F,120,8,8);sward(F,300);thicket(lay.willows,F);if(sea==='summer')drifts(F,8,9,function(x,y){dot(x,y,1.3+F(),'#d8463a')});
      dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}})},
    // the second meadow
    secondmeadow:function(){var F=S.rng(R.seed^0x52b5),k,u,v,t,I=[[560,40],[660,70],[250,96],[1120,60],[900,30],[380,30]];
      patches(F,50,[[196,186,104],[130,150,66]],80,13,.36);undercut(lay.under[0],lay.under[1],F);
      // willow in islands and long crooked lines, following water that isn't there any more
      for(k=0;k<1500;k++){u=F()*S.U;v=F()<.7?F()*(R.far(u)-14):R.near(u)+34+F()*120;t=Math.abs(N(u*.008+3,v*.016+5)-.5);if(t>.07||lay.bars.some(function(b){return Math.abs(u-b[1])<b[2]*.8&&(b[0]<0)===(v<R.far(u))&&(v<R.far(u)?R.far(u)-v:v-R.near(u))<70})||v>R.near(u)&&Math.abs(u-lay.path)<70)continue;spots.push({u:u,v:v,r:8+F()*13,b:F()<.93?'willow':'osier',k:k%5,f:F()<.5,x:1,y:1})}
      fringe(F,700,1.1,{gap:.36});clumps(F,300,10,10);bunch(F,500,.8);sward(F,1300);thicket(lay.willows,F);
      strew(F,130,[[112,88,76],[104,106,102],[150,136,114],[86,82,78]],-1,8,{at:720,w:170,back:44});strew(F,80,[[112,88,76],[104,106,102],[150,136,114]],1,8,{at:1010,w:170,back:36});
      deadfall(690,R.far(690)-34,.25,110,9,73);
      if(!win&&sea!=='fall')drifts(F,18,10,function(x,y){dot(x+(F()-.5)*14,y+(F()-.5)*9,1+F()*.8,F()<.5?'#f0d468':'#8f86dd')})},
    // the lower meadow and the ice's boulders
    erratics:function(){var F=S.rng(R.seed^0x52b7),tone=[[158,152,144],[142,138,134],[172,160,150]],k;
      patches(F,60,[[212,184,110],[170,140,84],[190,176,104]],90,13,.42);
      lay.boulders.forEach(function(b,i){giants([[b[0],b[1],b[2],b[3],'round']],tone,F,.05,0);var v=b[0]<0?R.far(b[1])-b[2]:R.near(b[1])+b[2];strew(F,4,tone,b[0],6,{at:b[1],w:50,back:40});if(i<5)spots.push({u:b[1]+(i%2?-1:1)*b[3]*.95,v:v-b[3]*.55,r:b[3]*(.62+F()*.25),kind:i%2?'spruce':'lodgepole',k:i%5,f:i%2>0,x:1,y:1})});
      bunch(F,1000,.9);fringe(F,520,1,{gap:.42});clumps(F,260,9,9);sward(F,1300);thicket(lay.willows,F);strew(F,90,tone,1,8,{at:270,w:170,back:40});strew(F,60,tone,1,8,{at:1290,w:150,back:36});
      for(k=0;k<70;k++){var u=F()*S.U,v=k%4?F()*(R.far(u)-40):R.near(u)+60+F()*60,q=6+F()*9;if(v>4&&clear(u,v,q))spots.push({u:u,v:v,r:q,b:'sage',k:k%5,f:F()<.5,x:.9+F()*.3,y:.9+F()*.2})}
      if(sea==='summer')drifts(F,14,9,function(x,y){dot(x,y,1.2+F()*.8,F()<.5?'#c77fb4':'#f0d468')})},
    // a Blue Ridge hollow: slabs of pale rock down off the ridge, moss on everything the river doesn't scrub, and a flood's worth of logs caught in it
    hollow:function(){var L=lay.giants,k,F=S.rng(R.seed^0x51a7),fall=sea==='fall',lit=win&&cover>.9?null:fall?[176,98,38]:[128,88,52];
      if(!L){L=[];for(k=0;k<7;k++){var fr=k%3!==2,rd=38+F()*48;L.push([fr?-1:1,(k+.2+F()*.6)/7*1400,rd*.7,rd,F()<.6?'slab':'block'])}L=L.filter(function(p){return p[0]<0||p[1]<430||p[1]>1010})}
      if(lit)for(k=0;k<30;k++){var du=F()*S.U,up=F()<.7,dv=up?R.far(du)-26-F()*farD*.9:R.near(du)+32+F()*50;dirt(du,dv,40+F()*50,14+F()*20,mix(lit,[84,58,36],F()*.7),.5)} // years of leaves
      giants(L,[[176,180,170],[162,168,164],[186,184,168],[152,160,152]],F,sn?0:.9);
      for(k=0;k<54;k++){var u=heap(k,10),q=6+F()*F()*17,v=k%2?R.far(u)-3-F()*16:R.near(u)+7+F()*14;if(stones.some(function(p){return p.r>32&&Math.hypot(p.u-u,p.v-v)<p.r*1.05+q*.5}))continue;shoreRock(u,v,q,mix(stone,[190,192,180],F()*.5),sn?0:.35+F()*.5)}
      if(lay.jam)lay.jam.forEach(function(j,i){log(j[0],R.far(j[0])+j[4],j[1],j[2],j[3],i<2)});
      else log(420+F()*500,R.far(600)+4,.4,120,8,1);
      dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}});dipper.thrush=1},
    // the Kern Plateau: a meadow the river has wandered back and forth across, cutting under the sod on one side and leaving sand on the other
    meadow:function(){var F=S.rng(R.seed^0x51a7),k,q,u,v,wet=win?[150,136,92]:fallish()?[178,150,78]:[104,136,66];
      function fallish(){return sea==='fall'}
      // where the river used to run: old bends, dry now, still a little greener than the sage around them
      if(cover<.9)[[farD-96,34,430,.9],[farD-150,-30,980,2.2]].forEach(function(o){for(k=0;k<34;k++){u=o[2]+(k-17)*19;v=o[0]+Math.sin(k*.22+o[3])*o[1];if(v>R.far(u)-26)continue;dirt(u,v,30+F()*10,13+F()*7,mix(wet,G[1],F()*.35),.5)}});
      if(lay.giants)giants(lay.giants,[[228,218,200],[214,204,188],[236,222,198],[222,204,180]],F,0,1);
      else for(k=0;k<7;k++){u=heap(k,4);q=18+F()*30;shoreRock(u,Math.max(12,R.far(u)-64-F()*110),q,mix(stone,[246,240,226],.35),0)}
      if(lay.under)undercut(lay.under[0],lay.under[1],F);
      thicket(lay.willows||[[-1,60,330],[-1,1050,1330],[1,40,330]],F)},
    // the upper Madison: glacial boulders left lying about like something dropped them, and willows standing in every wet place
    fifty:function(){var F=S.rng(R.seed^0x51a7),k,u,q,v,I=lay.isle;
      giants(lay.giants||[[-1,120+F()*200,56,38,'round'],[-1,900+F()*300,48,48,'round'],[1,F()<.5?90+F()*330:1080+F()*280,40,34+F()*14,'round']],[[104,104,104],[122,118,112],[92,96,100]],F,0,0);
      for(k=0;k<34;k++){u=heap(k,3);if(lay.road&&u<lay.road[0]+lay.road[1]+26)continue;q=5+F()*F()*20;v=k%2?R.far(u)-4-F()*46:R.near(u)+8+F()*40;if(stones.some(function(p){return p.r>28&&Math.hypot(p.u-u,p.v-v)<p.r*1.05+q*.5}))continue;shoreRock(u,v,q,mix(stone,[150,146,138],F()*.5),0)}
      if(I){for(k=0;k<9;k++)shoreRock(I[0]-I[2]*(.99-F()*.16),I[1]+S.isleBend(-.92)+(F()-.5)*34,6+F()*9,mix(stone,[150,146,138],F()*.5),0);
        for(k=0;k<34;k++){var t=-.62+F()*1.42;q=12+F()*13;spots.push({u:I[0]+t*I[2]*.92,v:I[1]+S.isleBend(t)+(F()-.5)*I[3]*1.1*Math.sqrt(Math.max(.1,1-t*t)),r:q,b:F()<.8?'willow':'osier',k:F()*5|0,f:F()<.5,x:.9+F()*.3,y:.9+F()*.25})}}
      thicket(lay.willows||[[-1,80,520],[-1,900,1330],[1,40,330]],F)},
    // Crane Creek under the tracks. Boxcars of McCloud rainbows were let go from the railroad over a century ago, and they never left
    trestle:function(){var F=S.rng(R.seed^0x51a7),k,q,u,v,T=lay.trestle;
      (lay.ledges||[[lay.pool[0]-120,210],[lay.pool[0]+70,190]]).forEach(function(l,i){ledge(l[0],R.far(l[0]+l[1]/2)-12-(i%2)*7,l[1]);if(i<2)ledge(l[0]+24,R.far(l[0]+l[1]/2)-46,l[1]*.8)});
      if(T)crossing(T,'trestle');
      for(k=0;k<44;k++){u=heap(k,3);if(T&&Math.abs(u-T[0])<T[1]+34)continue;q=4+F()*F()*12;v=k%2?R.far(u)-2-F()*12:R.near(u)+4+F()*12;shoreRock(u,v,q,mix(stone,[198,190,164],F()*.6),sn?0:F()*.5)}
      clumps(F,170,9,9);
      // brush right down to the edge, except where you stand
      for(k=0;k<74;k++){var sd=k%5<3?-1:1;u=F()*S.U;if(T&&Math.abs(u-T[0])<T[1]+44||sd>0&&u>540&&u<1050||sd<0&&N(u*.012+3,8)<.42)continue;q=11+F()*13;spots.push({u:u,v:sd<0?R.far(u)-10-barAt(u,-1)-F()*22:R.near(u)+12+barAt(u,1)+F()*26,r:q,b:F()<.75?'alder':'osier',k:F()*5|0,f:F()<.5,x:.9+F()*.3,y:.9+F()*.25})}
      if(sea==='summer')drifts(F,9,14,goldenrod);
      if(sea==='fall')for(k=0;k<170;k++){u=F()*S.U;v=S.lerp(R.far(u)+6,R.near(u)-6,F()<.5?F()*.2:1-F()*.25);c.fillStyle=['#c9862c','#e0b23c','#a8521f','#8c5a2a'][k%4];c.globalAlpha=.5+F()*.4;c.beginPath();c.ellipse(u,v,2.3,1.4,F()*3,0,7);c.fill()}c.globalAlpha=1},
    // the Railroad Ranch: cattle fence, sage and lupine, sedge standing in the shallows, and an awful lot of sky
    ranch:function(){var F=S.rng(R.seed^0x51a7),k,j,q,u,v,I=lay.isle;
      if(I&&!lay.plan){ // posts older than the park, two strands of wire, running back from the river
        var a=[470,R.far(470)-22],b=[1010,-14],n=11,P=[];for(k=0;k<=n;k++)P.push([S.lerp(a[0],b[0],k/n)+(F()-.5)*7,S.lerp(a[1],b[1],k/n)+(F()-.5)*5]);
        [[5,6,'rgba(12,30,30,.18)',1.1],[0,-1.6,'rgba(84,84,80,.85)',.7],[0,1.8,'rgba(84,84,80,.85)',.7]].forEach(function(w){c.strokeStyle=w[2];c.lineWidth=w[3];c.beginPath();P.forEach(function(p,i){i?c.quadraticCurveTo((P[i-1][0]+p[0])/2+w[0],(P[i-1][1]+p[1])/2+w[1]+1.6,p[0]+w[0],p[1]+w[1]):c.moveTo(p[0]+w[0],p[1]+w[1])});c.stroke()});
        P.forEach(function(p,k){set(built(['post',k%5,sn],function(B,q){return B.post(q*1.6,k%5+3,sn)}),p[0],p[1],.4,2);keep(p[0],p[1],10)});
        for(k=0;k<260;k++){var t=F()*6.283,m=.86+F()*.22;u=I[0]+Math.cos(t)*I[2]*m;v=I[1]+S.isleBend(Math.cos(t))+Math.sin(t)*I[3]*m;blades(u,v,5,7+F()*8,F()*6.3)}
        for(k=0;k<8;k++){t=[-.55,-.44,-.4,-.05,.22,.3,.38,.66][k]+F()*.05;spots.push({u:I[0]+t*I[2],v:I[1]+S.isleBend(t)+(F()-.5)*30,r:8+F()*10,b:F()<.6?'willow':'osier',k:F()*5|0,f:F()<.5,x:1,y:1})}}
      // sedge standing in the shallows, thick in some places and gone in others
      for(k=0;k<520;k++){var sd=k%5<3?-1:1;u=F()*S.U;if(N(u*.011+sd*7,4)<.46||sd>0&&Math.abs(u-lay.path)<120)continue;blades(u,(sd<0?R.far(u):R.near(u))-sd*(F()*F()*26-3),6,8+F()*9,sd<0?1.2:-1.4)}
      sward(F,900);if(sea==='summer'||sea==='spring')drifts(F,22,12,lupine);thicket(lay.willows||[[-1,80,240],[1,40,200]],F);
      function blades(u,v,n,l,dir){for(j=0;j<n;j++){var a=dir+(F()-.5)*1.7,x=u+(F()-.5)*7,y=v+(F()-.5)*4;c.strokeStyle=css(win?mix([176,150,98],[222,204,160],F()):mix(mix(lush,G[0],.4),mix(G[2],[220,220,140],.3),F()),.9);c.lineWidth=.6+F()*.6;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a)*l*.5,y+Math.sin(a)*l*.4-1,x+Math.cos(a)*l+2,y+Math.sin(a)*l*.8);c.stroke()}}
      function lupine(x,y,F){dot(x+1.8,y+2,2.6,'rgba(16,34,14,.28)');dot(x,y,2.3,'#4d49a8');dot(x-.2,y-.3,1.5,'#7d78dc');dot(x-.4,y-.6,.6,'#d6d2f6')}},
    // the Holy Water: cedar swamp to the edge of the river, and half of it falling in
    cedars:function(){var F=S.rng(R.seed^0x51a7),k,j,q,u,v;
      (lay.lean||[[730,-1,1],[980,-1,.9],[1210,-1,1.2]]).forEach(function(l,i){var fn=l[1]<0?R.far:R.near;u=l[0];rootwad(u-Math.cos(l[2])*8,fn(u)+l[1]*16,l[2]+3.14,26,F);log(u+Math.cos(l[2])*36,fn(u)+Math.sin(l[2])*36+l[1]*8,l[2],104+F()*44,7+F()*4,i%3===1);
        if(i%3!==1)for(q=0;q<5;q++){var f=.2+q*.2;put(c,treeSprite(i%3?'birch':'cedar',sea,(i+q)%5,pp,sn),u+Math.cos(l[2])*92*f+(F()-.5)*9,fn(u)+l[1]*8+Math.sin(l[2])*92*f+(F()-.5)*9,(25-q*3.4)/BR,pp,.34,5,6)}});
      // hummocks of moss and root, ferns on top
      if(cover<.9&&!lay.seawall)for(k=0;k<46;k++){var sd=k%3?-1:1;u=F()*S.U;if(sd>0&&u>560&&u<1010||dockU>0&&sd<0&&u<700)continue;v=sd<0?R.far(u)-4-F()*20:R.near(u)+6+F()*18;q=8+F()*11;c.fillStyle='rgba(6,18,12,.34)';blob(u+3,v+3.5,q*1.05,q*.8,k);c.fillStyle='#33401d';blob(u,v,q,q*.76,k);for(j=0;j<7;j++){var a=F()*6.3,d=F()*q*.7;put(c,get(['moss',j%5,pp.toFixed(2)].join(),function(){return crown(6,900+j,pp,['#3a5a1e','#6f9434','#b0cc5c'],{m:3,reach:.5,sz:.5,cl:.2,open:.05})}),u+Math.cos(a)*d,v+Math.sin(a)*d*.74,.45+F()*.6,pp,.2,.8,1)}}
      clumps(F,90,8,8);if(sea==='summer')drifts(F,10,9,cardinal);
      function cardinal(x,y,F){dot(x+1.8,y+2,2.6,'rgba(12,26,12,.3)');dot(x,y,2.4,'#3f5a26');for(var q=0;q<5;q++){var a=F()*6.3,d=F()*2.6;dot(x+Math.cos(a)*d,y+Math.sin(a)*d,.9,q%2?'#c81f2c':'#ec4a44')}}},
    // $3 Bridge
    // the island below Blair Bridge: floods stack gravel and whole trees against its head, and young sycamores come up in a stand behind that
    garden:function(){var F=S.rng(R.seed^0x51ab),I=lay.isle,k,t,q;
      for(k=0;k<34;k++){q=F();shoreRock(I[0]-I[2]*(1.0-q*q*.8),I[1]+S.isleBend(-.95+q*.6)+(F()-.5)*I[3]*1.4,3+F()*F()*8,[[190,180,160],[158,152,140],[206,198,178]][k%3],0)}
      deadfall(I[0]-I[2]*.70,I[1]-6,.5,150,11,20);deadfall(I[0]-I[2]*.60,I[1]+16,2.6,104,8,22);rootwad(I[0]-I[2]*.90,I[1]+S.isleBend(-.95)+2,3.1,32,F);
      EX.brush(I,F,8,['willow','alder']);giants(lay.giants,[[186,180,162],[158,154,140],[204,196,176]],F,.35,.2);
      for(k=0;k<9;k++){t=-.30+k*.125;q=1-Math.pow(Math.abs(t-.15)*1.5,2);spots.push({u:I[0]+t*I[2],v:I[1]+S.isleBend(t)+(k%3-1)*15+(F()-.5)*8,r:20+q*13+F()*7,kind:'sycamore',k:k%5,f:k%2>0,x:.92+F()*.16,y:.92+F()*.16})}
      for(k=0;k<90;k++){t=-.5+F()*1.3;tuft(I[0]+t*I[2]*.95,I[1]+S.isleBend(t)+(F()<.5?-1:1)*I[3]*(.62+F()*.2)*Math.sqrt(Math.max(.1,1-t*t)),F)}
      clumps(F,110,8,8);drifts(F,26,5,function(x,y){dot(x+(F()-.5)*9,y+(F()-.5)*7,1+F()*.9,sea==='fall'?'#e2b93a':'#f0ead8')})},
    slab:function(){var F=S.rng(R.seed^0x51ad),T=lay.road,A=lay.ferns,x0=T[0]-T[1],x1=T[0]+T[1],k,q,j,u,v,deep=62,at0=R.far(A[0]);crossing(T,'slab');
      // what the last flood left against it
      log(x0-15,268,1.50,120,10,1);log(x0-24,300,1.86,84,7,1);log(x0-12,392,1.42,70,6,1);
      for(k=0;k<30;k++){q=k%2;u=(k%4<2?x0-10-F()*20:x1+10+F()*22);v=q?R.near(u)+2+F()*26:R.far(u)-3-F()*30;shoreRock(u,v,5+F()*9,mix(stone,[190,184,166],F()*.6),sn?0:.3)}
      // the ledge that drips: low courses of limestone, dark where they're wet, with fern hanging off every crack
      set(built(['ferns',R.seed,sn,sea],function(B,p){return B.strata(Math.min(p,1.6),R.seed%997+5,A[1]-A[0],deep,4,[196,190,170],{sn:sn,moss:.7,green:win?[112,108,70]:mix(G[0],G[1],.7),drop:9,line:function(x){return R.far(A[0]+x)-at0+Math.sin(x/37)*2.5}})}),A[0],at0+2-deep);
      for(k=0;k<34;k++){u=A[0]+30+F()*(A[1]-A[0]-60);v=R.far(u);q=c.createLinearGradient(0,v-40,0,v+2);q.addColorStop(0,'rgba(20,30,24,0)');q.addColorStop(1,'rgba(20,30,24,.34)');c.fillStyle=q;c.fillRect(u,v-40,3+F()*9,42)}
      c.fillStyle='rgba(3,26,34,.22)';for(q=0;q<3;q++){c.beginPath();c.moveTo(A[0]+20,R.far(A[0]+20));for(u=A[0]+20;u<=A[1]-20;u+=8)c.lineTo(u,R.far(u)+(8+q*9)*smooth(A[0]+10,A[0]+120,u)*(1-smooth(A[1]-120,A[1]-10,u))+Math.sin(u*.06+q)*2);c.lineTo(A[1]-20,R.far(A[1]-20));for(u=A[1]-20;u>=A[0]+20;u-=8)c.lineTo(u,R.far(u)+2);c.fill()}
      var fern=win?[[104,84,48],[150,122,72],[184,158,104]]:sea==='fall'?[[56,80,32],[106,128,54],[164,164,84]]:[[36,74,30],[74,122,46],[128,166,78]];
      for(j=0;j<4;j++)for(k=0;k<74;k++){u=A[0]+14+F()*(A[1]-A[0]-28);if(N(u*.021+j*7,j*3+2)<(win?.58:.5)||j>2&&F()<.35)continue;hang(c,u,R.far(u)-j*15+1+(F()-.5)*5,k)}
      function hang(to,u,v,k){for(var i=0;i<9;i++){var a=1.57+(F()-.5)*1.5,l=5+F()*F()*13,x=u+(F()-.5)*15,y=v+(F()-.5)*4,ca=Math.cos(a),sa=Math.sin(a),t,dk=.7+F()*.45;to.strokeStyle='rgba(8,20,12,.26)';to.lineWidth=1.8;to.beginPath();to.moveTo(x+1.2,y+1.5);to.lineTo(x+ca*l+1.2,y+sa*l+1.5);to.stroke();
          for(t=.2;t<=1.01;t+=2.1/l)for(var s=-1;s<2;s+=2){q=(1.2-t)*2.6;var px=x+ca*l*t-sa*s*q,py=y+sa*l*t+ca*s*q,z=.55+F()*.55;if(solid){solid.fillStyle='#000';solid.beginPath();solid.arc(px,py,z+.5,0,7);solid.fill()}to.fillStyle=css(mix([20,34,18],mix(fern[(i+k)%3],fern[1],.4*F()),dk*(.62+.38*t)));to.beginPath();to.ellipse(px,py,z*1.25,z*.85,a+s*.8,0,7);to.fill()}}}
      for(u=A[0]+8;u<A[1];u+=24)for(q=12;q<deep;q+=20)keep(u,R.far(u)-q,15);
      clumps(F,90,7,7);drifts(F,30,5,function(x,y){dot(x+(F()-.5)*9,y+(F()-.5)*7,1+F()*.9,sea==='fall'?'#e2b93a':'#c98ad0')})},
    steel:function(){crossing(lay.road,'truss')},
    // brush on an island, thickest down its middle
    brush:function(I,F,n,kinds){for(var k=0;k<n;k++){var t=-.70+F()*1.46,q=11+F()*13;spots.push({u:I[0]+t*I[2]*.9,v:I[1]+S.isleBend(t)+(F()-.5)*I[3]*1.1*Math.sqrt(Math.max(.1,1-t*t)),r:q,b:kinds[F()*F()*kinds.length|0],k:F()*5|0,f:F()<.5,x:.9+F()*.3,y:.9+F()*.25})}},
    // Eight Mile: gold grass, red willow, and the wind
    bench:function(){var F=S.rng(R.seed^0x51ab),k,u,v,q,I=lay.isle,straw=win?[176,156,110]:sea==='spring'?[150,150,86]:[190,164,96];
      for(k=0;k<34;k++){u=F()*S.U;v=k%3?R.far(u)-26-F()*farD*.8:R.near(u)+44+F()*50;dirt(u,v,50+F()*70,12+F()*16,mix(straw,G[1],F()*.5),.40)}
      undercut(lay.under[0],lay.under[1],F);
      for(k=0;k<260;k++){var t=F()*6.283,a=.80+F()*.24;tuft(I[0]+Math.cos(t)*I[2]*a,I[1]+S.isleBend(Math.cos(t))+Math.sin(t)*I[3]*a,F)}
      EX.brush(I,F,13,['osier','willow']);
      // the red willow stands in clumps, each with its own few stems, not in a hedge
      [[-1,120],[-1,300],[-1,540],[-1,720],[-1,1040],[-1,1270],[1,150],[1,330],[1,1130],[1,1330]].forEach(function(o){var n=4+F()*5|0;for(q=0;q<n;q++){u=o[1]+(F()-.5)*86;v=o[0]<0?R.far(u)-20-F()*54:R.near(u)+30+F()*44;spots.push({u:u,v:v,r:12+F()*15,b:q%5?'osier':'willow',k:F()*5|0,f:F()<.5,x:1,y:1})}});
      for(k=0;k<86;k++){u=812+(F()+F()-1)*290;v=R.near(u)+2+F()*F()*46;shoreRock(u,v,4+F()*F()*11,[[196,190,178],[176,168,154],[208,196,184],[150,146,142]][k%4],0)}
      sward(F,1500);clumps(F,170,10,9);if(sea==='summer')drifts(F,9,12,goldenrod)},
    // the Ennis channels: every high water moves the islands around and leaves its lumber behind
    channels:function(){var F=S.rng(R.seed^0x51ab),k,u,v,q,I=lay.isle,J=lay.isle2;undercut(lay.under[0],lay.under[1],F);
      [I,J].forEach(function(I,n){for(k=0;k<26;k++){q=F();shoreRock(I[0]-I[2]*(1.0-q*q*.7),I[1]+S.isleBend(-.95+q*.6)+(F()-.5)*I[3]*1.3,4+F()*8,[[178,170,158],[150,146,140],[196,186,170]][k%3],0)}
        deadfall(I[0]-I[2]*.74,I[1]-8,.34+n*2.3,146,11,20+n);deadfall(I[0]-I[2]*.62,I[1]+10,2.72-n*2.2,104,8,22+n);rootwad(I[0]-I[2]*.95,I[1]+S.isleBend(-.95)-4,3.0,30,F);
        EX.brush([I[0]+I[2]*.16,I[1],I[2]*.80,I[3]],F,24,['willow','willow','osier']);
        [[.02,-6,30],[.36,4,37],[.62,-2,26]].forEach(function(o,i){spots.push({u:I[0]+o[0]*I[2],v:I[1]+S.isleBend(o[0])+o[1],r:o[2],kind:'cottonwood',k:i+n*3,f:i%2>0,x:1,y:1})})});
      log(662,R.far(662)+16,.5,190,14,1);rootwad(584,R.far(600)+2,3.5,34,F);
      for(k=0;k<70;k++){u=800+(F()+F()-1)*240;shoreRock(u,R.near(u)+2+F()*F()*44,4+F()*F()*10,[[178,170,158],[150,146,140],[196,186,170]][k%3],0)}
      sward(F,700);clumps(F,120,9,9);thicket(lay.willows,F);if(sea==='summer')drifts(F,10,12,goldenrod)},
    // Bear Trap: a hillside of gray gneiss that has been falling in the river a long time
    beartrap:function(){var F=S.rng(R.seed^0x51ab),k,u,v,q,t,T=lay.talus,I=lay.isle,tone=[[158,154,146],[136,134,130],[176,164,150],[146,136,126]],green=win?[128,116,78]:mix(G[0],G[1],.5);cliff=T;
      function open(x,y){return smooth(T[0]-20,T[0]+150,x+y*.5+(N(x*.03,y*.03)-.5)*70)*1.5-.55+(N(x*.012+4,y*.02+9)-.5)*1.1+(N(x*.05+13,y*.05+8)-.5)*.5}
      set(built(['talus',R.seed,sn,sea],function(B,p){return B.outcrop(Math.min(p,1.4),R.seed%5000,S.U+20,236,[166,160,150],{sn:sn,green:green,fall:.02,inside:function(x,y){return Math.min(open(x-10,y),(R.far(clamp(x-10,0,S.U))+4-y)/18)}})}),-10,-8);
      for(k=0;k<230;k++){u=T[0]-60+F()*(S.U-T[0]+80);v=F()*(R.far(u)+4);t=open(u,v);if(t<-.3)continue;q=4+F()*F()*F()*26;if(F()<.3)v=R.far(u)-10+F()*18;shoreRock(u,v,q,mix(tone[k%4],stone,F()*.3),0)}
      giants(lay.giants,tone,F,0,0);
      // what the boulders have caught
      log(610,372,.12,214,12,1);log(570,356,-.42,120,8,1);
      EX.brush(I,F,20,['willow']);thicket(lay.willows,F);
      for(k=0;k<30;k++){u=F()*S.U;v=k%4?R.near(u)+16+F()*70:R.far(u)-10-F()*20;if(k%4===0&&u>T[0]-20)continue;shoreRock(u,v,5+F()*F()*17,tone[k%4],0)}
      sward(F,900);clumps(F,110,9,8)},
    // a cedar the river has undercut and pulled over: still alive on top, and wide enough to hide any trout under it
    sweep:function(){var F=S.rng(R.seed^0x51ab);lay.sweep.forEach(function(q){var fn=q[1]<0?R.far:R.near;fallen(q[0],fn(q[0])+q[1]*10,q[2],q[3],q[4],F)})},
    // old logs on the bottom, half buried, with the light that gets down to them gone the color of tea
    tangle:function(){var F=S.rng(R.seed^0x51ab);var z=.8,o=canvas(330*z,240*z),g=o.getContext('2d'),s0=solid;solid=null;g.setTransform(z,0,0,z,-490*z,-200*z);
      lay.sunk.forEach(function(q,i){var e=get(['sunk',i,pp.toFixed(2)].join(),function(){return root.Nature.log(q[3],q[4],q[2],310+i*37,pp,{dry:1,moss:.5,wood:[132,112,66],bark:[88,74,42]})});put(g,e,q[0],q[1],1,pp,.5,5,7)});
      g.globalCompositeOperation='source-atop';g.fillStyle='rgba(62,56,34,.42)';g.fillRect(480,190,350,260);
      c.globalAlpha=.17;[[-1.1,0],[1.1,0],[0,-1.1],[0,1.1],[0,0]].forEach(function(d){c.drawImage(o,490+d[0],200+d[1],330,240)});c.globalAlpha=1;hue=canvas(1400,600);g=hue.getContext('2d');g.globalAlpha=1;g.drawImage(o,490,200,330,240);free(o);solid=s0; // the river runs over these, so they're in its color too
      // one butt end sticks up out of the water, bleached
      log(604,268,-.52,74,9,1);
      var I=lay.isle,k,t,a;for(k=0;k<240;k++){t=F()*6.283;a=.80+F()*.24;tuft(I[0]+Math.cos(t)*I[2]*a,I[1]+S.isleBend(Math.cos(t))+Math.sin(t)*I[3]*a,F)}
      for(k=0;k<5;k++){t=-.5+k*.24+F()*.08;spots.push({u:I[0]+t*I[2],v:I[1]+S.isleBend(t)+(F()-.5)*22,r:11+F()*9,b:'alder',k:k,f:F()<.5,x:1,y:1})}
      // sedge out in the shallows, on the inside of things
      for(k=0;k<300;k++){var sd=k%3?-1:1,u=F()*S.U;if(N(u*.012+sd*9,4)<.5||sd>0&&Math.abs(u-lay.path)<130)continue;tuft(u,(sd<0?R.far(u):R.near(u))-sd*(F()*F()*24-4),F)}
      sward(F,300)},
    // the meadow: long grass, goldenrod, a few young pines moving in, and the seawall the camp left behind
    mason:function(){var F=S.rng(R.seed^0x51ab),k,u,v,q,W=lay.seawall;
      for(k=0;k<20;k++){u=240+F()*820;dirt(u,R.far(u)-20-F()*farD*.7,50+F()*60,16+F()*20,win?[150,132,88]:sea==='fall'?[172,140,72]:F()<.5?[128,136,62]:[86,112,44],.42)}
      sward(F,1500);clumps(F,170,9,9);
      if(sea==='summer'){drifts(F,20,16,goldenrod);drifts(F,16,9,daisy)}else if(sea==='fall')drifts(F,22,15,goldenrod);
      for(k=0;k<5;k++){u=300+k*160+F()*70;q=8+F()*9;spots.push({u:u,v:R.far(u)-44-F()*(farD-60),r:q,kind:k%3?'jackpine':'spruce',k:k,f:k%2>0,x:1,y:1})}
      // stone and cement, tipped and split by eighty winters of ice
      set(built(['seawall',R.seed,sn],function(B,p){return B.seawall(p,R.seed%900,W[1]-W[0],{sn:sn,line:function(x){return R.far(W[0]+x)-2}})}),W[0],0);
      for(u=W[0];u<W[1];u+=18)keep(u,R.far(u)-3,17);
      for(k=0;k<14;k++){u=W[0]+F()*(W[1]-W[0]);shoreRock(u,R.far(u)+11+F()*F()*22,3.5+F()*6,mix([158,150,136],[96,90,66],.35),0)}
      if(lay.lean)EX.cedars();
      function daisy(x,y){dot(x+1.5,y+1.8,2,'rgba(16,34,14,.26)');dot(x,y,1.9,'#f2f0e4');dot(x,y,.8,'#e0ad2c')}},
    // a high bank of glacial sand that the river keeps cutting back, pines at the top of it coming down one at a time, and the jam they make
    highbank:function(){var F=S.rng(R.seed^0x51ab),A=lay.sand,a=A[0],b=A[1],k,q,u,v,lo=1e9,hi=0;for(u=a;u<=S.U;u+=20){lo=Math.min(lo,R.far(u));hi=Math.max(hi,R.far(u))}cliff=A;
      set(built(['sand',R.seed,sn,sea],function(B,p){return B.sandbank(Math.min(p,1.5),R.seed%5000,b-a,hi+14,{sn:sn,green:win?[132,116,76]:mix(G[0],G[1],.5),line:function(x){return R.far(Math.min(a+x,S.U+20))-hi}})}),a,-12);
      c.fillStyle='rgba(20,18,8,.16)';for(q=0;q<3;q++){c.beginPath();c.moveTo(a+60,R.far(a+60)-1);for(u=a+60;u<=S.U+20;u+=8)c.lineTo(u,R.far(u)+(8+q*11)*smooth(a+60,a+260,u)+(N(u*.03,q*.3)-.5)*16);for(u=S.U+20;u>=a+60;u-=8)c.lineTo(u,R.far(u)-1);c.fill()}
      for(u=a+70;u<S.U+30;u+=26)for(v=R.far(u)-8;v>-20;v-=30)keep(u,v,24);
      // sod and roots that have let go of the top and slid
      for(k=0;k<8;k++){u=a+150+k*76+F()*40;v=R.far(u)*(.14+F()*.6);q=8+F()*9;dirt(u+2,v+4,q*1.5,q*.9,[66,46,26],.8);dirt(u,v,q*1.3,q*.75,cover>.9?SN[0]:mix(lush,G[0],.5),.95);for(var j=0;j<11;j++)tuft(u+(F()-.5)*q*2,v+(F()-.5)*q*.9,F)}
      [[1010,40,1.32,34],[790,26,1.7,28],[1230,46,1.2,36]].forEach(function(o){rootwad(o[0],o[1],o[2],o[3],F)});
      fallen(1062,34,1.16,190,1,F);
      // the jam: whole trees, stripped and silver, stacked against the neck
      lay.heap.forEach(function(o,i){log(o[0],o[1],o[2],o[3],o[4],i%3!==1)});rootwad(500,452,-2.5,30,F);
      for(k=0;k<26;k++){u=520+F()*130;v=404+F()*34;stickAt(u,v,(F()-.5)*2.2,16+F()*30,1+F()*1.8)}
      for(k=0;k<60;k++){u=F()*S.U;if(u>a-20&&F()<.6)continue;v=R.far(u)-20-F()*farD*.9;dirt(u,v,24+F()*30,10+F()*12,win?[140,108,72]:[132,92,52],.34)}
      clumps(F,60,7,7);
      function stickAt(x,y,an,l,w){c.lineCap='round';c.strokeStyle='rgba(20,18,8,.3)';c.lineWidth=w*1.2;c.beginPath();c.moveTo(x+2,y+3);c.lineTo(x+Math.cos(an)*l+2,y+Math.sin(an)*l+3);c.stroke();c.strokeStyle=css(mix([112,94,72],[190,180,164],F()));c.lineWidth=w;[c,solid].forEach(function(g,i){if(!g)return;g.lineCap='round';g.strokeStyle=c.strokeStyle;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(an)*l,y+Math.sin(an)*l);g.stroke()})}},
    // the upper Lamar country: bison have the run of it. Dust wallows, their trails, sage, and driftwood gone silver in a bank that keeps falling in
    lamar:function(){var F=S.rng(R.seed^0x51a7),k,q,u,v,P,dust=cover>.9?mix(SN[0],[120,110,96],.35):[172,146,106],W=lay.old?[[560,-62,40],[640,-92,30],[1130,-66,34]]:[[230,-74,36]];
      function trail(a,b,off,w){P=[];for(q=0;q<=240;q++){var x=S.lerp(a,b,q/240);P.push([x,R.far(x)+off+Math.sin(x/88+off)*15])}track(P,w,mix(dust,G[1],.25))}
      if(lay.old){trail(520,1420,-74,12);trail(470,1420,-96,8)}
      W.forEach(function(o){v=R.far(o[0])+o[1];if(v<16)v=16;dirt(o[0],v,o[2]*1.5,o[2],dust,.95);dirt(o[0]+3,v-2,o[2]*.95,o[2]*.62,mix(dust,[70,52,34],.34),.8);keep(o[0],v,o[2]*1.1)});
      if(lay.under){undercut(lay.under[0],lay.under[1],F);
        [[742,.95,74],[930,.5,96],[1096,1.15,66]].forEach(function(o){rootwad(o[0],R.far(o[0])+3,o[1],o[2],F)})}
      for(k=0;k<5;k++){u=[1210,1290,150,420,1060][k];q=[26,17,20,13,15][k];shoreRock(u,Math.max(14,R.far(u)-[92,60,150,70,84][k]),q,mix(stone,[150,146,140],F()*.5),0)} // left by the ice
      sward(F,1300);clumps(F,190,8,9);thicket([[-1,60,170],[1,60,420],[1,1200,1390]],F)},
    // the geyser basins. The hot water leaves white sinter where it cools and grows mats of color where it runs: yellow in the hottest, then orange, then rust
    geysers:function(){var F=S.rng(R.seed^0x51a7),k,q,u,v,big=!!lay.spring,P=lay.spring||[lay.pool[0]+(lay.form===1?-185:185),0,25],su=P[0],sv=P[1]||Math.max(34,R.far(su)-74),sr=P[2],V=lay.vent||null,wd=big?250:96,x0=su-wd-(V?60:0),x1=su+wd*.82,z=Math.min(1.6,pp),top=-6,bot=R.far(su)+34;
      for(u=x0;u<=x1;u+=20)bot=Math.max(bot,R.far(u)+8);var w=Math.ceil((x1-x0)*z),h=Math.ceil((bot-top)*z),o=canvas(w,h),g=o.getContext('2d'),im=g.createImageData(w,h),d=im.data,i,j,
        run=[],SI=[232,226,212],SD=[196,184,164],C0=[14,74,122],C1=[40,146,170],C2=[134,190,150],C3=[226,190,74],C4=[218,128,40],C5=[150,76,36];
      // where the overflow goes: down the shelf in a few wandering threads that split before they reach the river
      for(k=0;k<(big?7:2);k++){var a=big?(k/6-.5)*2:(k-.5),s=su+a*sr*.7,e=su+a*wd*.62+(F()-.5)*20;run.push([s,e,F()*9,(big?3.4:2.6)+F()*(big?4.4:2)])}
      for(j=0;j<h;j++)for(i=0;i<w;i++){u=x0+i/z;v=top+j/z;var f=R.far(u)+Math.sin(u/17)*1.6+1,n=N(u*.03+3,v*.036+3),n2=N(u*.11+9,v*.13+9),n3=N(u*.42+5,v*.44+7);if(v>f+2)continue;
        var dx=(u-su)/1.18,dy=v-sv,r0=Math.hypot(dx,dy)+(n-.5)*sr*.42+(n2-.5)*7,r1=r0/sr,ex=Math.abs(u-(x0+x1)/2)/((x1-x0)/2),A=smooth(1,.62,ex+(n-.5)*.5+(n2-.5)*.16)*(big?1:smooth(2.9,1.9,r1)),C,hot=0,wet=0;
        if(A<=.01)continue;
        // the shelf: scalloped steps, each lip catching the light
        var st=(v+(n-.5)*46+(n2-.5)*10)/13,lip=st-Math.floor(st);C=mix(SD,SI,clamp(.35+n2*.55+(lip<.16?.35:lip>.86?-.34:0),0,1));if(n>.60)C=mix(C,[176,160,130],smooth(.60,.74,n)*.5);
        // the threads
        for(q=0;q<run.length;q++){var T=run[q],t=clamp((v-sv)/(f-sv),0,1);if(v<sv)continue;var cx=S.lerp(T[0],T[1],t*t*(3-2*t))+Math.sin(v*.055+T[2])*7*t+Math.sin(v*.13+T[2]*2)*2.4,wt=T[3]*(.8+2.1*t*t)*(.75+n*.5),y=Math.abs(u-cx)/wt;if(y<2.4){var m=smooth(2.4,1.3,y+(n3-.5)*.7);if(m>hot){hot=m;wet=smooth(.62,.2,y)}}}
        if(hot>0){C=mix(C,mix(mix(C3,C4,smooth(.0,.45,(v-sv)/(f-sv)+(n2-.5)*.4)),C5,smooth(.35,.95,n3*.6+n*.7)),hot*.92);C=mix(C,[112,120,116],wet*.34)}
        // the pool, blue where it's too hot for anything to grow
        if(r1<1.72){var B=r1<.62?mix(C0,C1,smooth(.1,.62,r1)):r1<.86?mix(C1,C2,smooth(.62,.86,r1)):r1<1.02?mix(C2,C3,smooth(.86,1.02,r1)):r1<1.26?mix(C3,C4,smooth(1.02,1.26,r1)):mix(C4,C5,smooth(1.26,1.6,r1));C=mix(B,C,smooth(1.42,1.72,r1+(n3-.5)*.18))}
        var L=.93+n3*.14;if(win&&cover>.4&&r1>1.9&&!hot)C=mix(C,SN[1],smooth(.46,.6,n)*.8);
        if(v>f-3)C=mix(C,[60,44,30],.5*smooth(f-3,f+1,v));q=(j*w+i)*4;d[q]=clamp(C[0]*L,0,255);d[q+1]=clamp(C[1]*L,0,255);d[q+2]=clamp(C[2]*L,0,255);d[q+3]=255*A*smooth(f+2,f,v)}
      g.putImageData(im,0,0);c.drawImage(o,x0,top,w/z,h/z);if(solid)solid.drawImage(o,x0,top,w/z,h/z);free(o);
      // the color carries on a little way under the river
      for(k=0;k<run.length;k++)for(q=0;q<5;q++){u=run[k][1]+(F()-.3)*16+q*7;v=R.far(u)+3+q*2.4;c.fillStyle=css(q<2?C4:C5,.26-q*.04);blob(u,v,run[k][3]*(1.7+q*.4),3.4+q*.8,k+q)}
      vents=[{u:su,v:sv,r:sr}];sinter=[x0+wd*.12,x1-wd*.12];
      if(V){ // the geyser's own cone, built up a splash at a time
        for(k=0;k<16;k++){q=1-k/16;c.fillStyle=css(mix([170,158,138],[240,235,224],k/15),k<3?.35:.9);blob(V[0]-k*.25,V[1]-k*.3,8+q*24+Math.sin(k*2.1)*1.5,7+q*20+Math.cos(k*1.7)*1.3,k*.7)}
        c.fillStyle='#8a6a44';blob(V[0]-4,V[1]-4.5,7.4,6,2);c.fillStyle='#1c3440';blob(V[0]-4,V[1]-4.5,5,4,2);vents.push({u:V[0]-4,v:V[1]-4.5,r:12,geyser:1});keep(V[0],V[1],34)}
      for(u=x0+20;u<x1-10;u+=34)for(v=8;v<R.far(u)-4;v+=34)keep(u,v,big?24:17);
      EX.lavabed()},
    // Taylor Canyon: granite off the walls, brush to the water's edge, and the place where the snow comes down
    taylor:function(){var F=S.rng(R.seed^0x51a7),k,q,u,v,t,P=lay.chute,L=lay.giants,tone=[[196,146,130],[166,140,134],[208,154,134],[154,140,136]],rust=[206,120,56];
      if(!L){L=[];for(k=0;k<9;k++){var fr=k%4!==3,rd=40+F()*F()*58;L.push([fr?-1:1,(k+.2+F()*.6)/9*1400,k%4===2?116+F()*40:rd*.86,rd,'block'])}L=L.filter(function(p){return p[0]<0||p[1]<430||p[1]>1010})}
      if(P){ // everything in its way is gone. What grows back is green and no higher than your knee
        for(k=0;k<34;k++){t=F();u=mid(t)+(F()*2-1)*wide(t)*.8;v=S.lerp(-6,R.far(u)-24,t);dirt(u,v,36+F()*30,18+F()*16,cover>.9?SN[1]:mix(lush,G[1],F()*.5),.75)}
        // the rubble it brought, down the middle and out into the river
        for(k=0;k<190;k++){t=Math.pow(F(),.8);u=mid(t)+(F()+F()-1)*(15+62*t*t)+Math.sin(t*7)*9;v=S.lerp(-4,R.far(u)+9,t);q=3.5+F()*F()*(8+t*13);shoreRock(u,v,q,mix(tone[k%4],stone,F()*.5),0)}
        for(k=0;k<5;k++){t=.34+k*.14;u=mid(t)+[-.62,.6,-.5,.66,-.7][k]*wide(t);deadfall(u,S.lerp(0,R.far(u)-10,t),[1.25,1.9,.9,2.2,1.5][k]+(F()-.5)*.3,74+F()*40,6.5+F()*3,60+k)}
        for(k=0;k<90;k++){t=.04+F()*.93;q=F()<.5?-1:1;u=mid(t)+q*(.34+F()*.6)*wide(t);v=S.lerp(0,R.far(u)-14,t);if(stones.some(function(p){return Math.hypot(p.u-u,p.v-v)<p.r+5}))continue;spots.push({u:u,v:v,r:7+F()*8,b:F()<.5?'aspenling':F()<.6?'alder':'willow',k:F()*5|0,f:F()<.5,x:.9+F()*.3,y:.9+F()*.25})}
        for(t=0;t<=1;t+=.1)for(q=-1;q<=1;q+=.4)keep(mid(t)+q*wide(t),S.lerp(0,R.far(mid(t))-6,t),24)}
      function mid(t){return S.lerp(P[2],P[0],t*t*(3-2*t))}
      function wide(t){return S.lerp(P[3],P[1],t)}
      giants(L,tone,F,0,1);
      // lichen, orange as a road cone, on the sides that stay dry
      if(!sn)stones.filter(function(p){return p.r>30}).concat(R.rocks.filter(function(o){return o.r>27&&!o.isle})).forEach(function(p){for(k=0;k<p.r*.5;k++){var a=F()*6.3,d=Math.sqrt(F())*p.r*.62;c.fillStyle=css(k%4?mix(rust,[120,116,110],F()*.8):[70,66,62],.34);blob(p.u+Math.cos(a)*d,p.v+Math.sin(a)*d,1+F()*3,.8+F()*2.2,k)}});
      for(k=0;k<58;k++){u=heap(k,4);q=5+F()*F()*18;v=k%2?R.far(u)-3-F()*16:R.near(u)+6+F()*16;if(stones.some(function(p){return p.r>28&&Math.hypot(p.u-u,p.v-v)<p.r*1.05+q*.5}))continue;shoreRock(u,v,q,mix(stone,tone[k%4],F()*.8),0)}
      clumps(F,110,7,8);sward(F,260);thicket(lay.willows||[[-1,60,560],[-1,900,1390],[1,30,420],[1,1060,1390]],F);
      if(sea==='summer')drifts(F,10,9,columbine);
      dipper=R.rocks.filter(function(o){return!o.isle}).map(function(o){return{u:o.u,v:o.v,r:o.r}})},
    // an old fir down across the river, its bark long gone, and what has come down since and lodged against it
    windfall:function(){var F=S.rng(R.seed^0x51af),k,q,u,v;undercut(lay.under[0],lay.under[1],F);
      log(322,268,.94,330,21,1);rootwad(222,130,-2.2,46,F);rootwad(226,136,-1.5,34,F);
      log(286,300,1.45,130,8,1);log(330,338,.42,104,7,1);log(268,262,2.3,92,6,1);
      deadfall(1160,R.far(1160)-40,.3,150,10,31);deadfall(500,R.near(500)+44,-.2,130,9,32);
      if(sea==='summer'||sea==='spring')drifts(F,16,7,function(x,y){dot(x+(F()-.5)*9,y+(F()-.5)*7,1+F()*1.1,F()<.6?'#b79ad6':'#f2efe6')})},
    // Almont: the East River along the near side, the Taylor along the far, and a line down the middle where neither has given in yet
    almont:function(){var F=S.rng(R.seed^0x51b1),I=lay.isle,k,j,q,u,v,t,f={u:0,v:0},line=new Float32Array(701),x=I[0]+I[2]-12,y=I[1]+S.isleBend(.96);
      for(k=0;k<701;k++){u=k*2;if(u<=x)line[k]=I[1]+S.isleBend((u-I[0])/I[2]);else{R.flow(u,y,f);y+=2*clamp(f.v/Math.max(12,f.u),-.6,.6);line[k]=y}}
      var E={spring:[[150,128,88],.80],summer:[[98,146,124],.62],fall:[[92,140,130],.50],winter:[[104,140,142],.46],night:[[70,104,100],.5]}[sea]||[[98,146,124],.6],pw=canvas(1400,600),px=pw.getContext('2d'),im=px.createImageData(1400,600),d=im.data;
      for(j=0;j<600;j++)for(k=0;k<1400;k++){u=k;v=j;if(v<R.far(u)+1||v>R.near(u)-1)continue;var past=Math.max(0,u-x),wob=(N(u*.013+4,7)-.5)*2*Math.min(28,past*.08)+(N(u*.034+4,v*.05+7)-.5)*2*Math.min(20,past*.06)+(N(u*.08+2,v*.11+5)-.5)*2*Math.min(6,past*.03),e=v-line[k>>1]+wob,w=3+past*.045,a=smooth(-w,w,e);if(past<1&&e<0||a<.004)continue;
        var n=N(u*.018+3,v*.05+8);q=(j*1400+k)*4;d[q]=E[0][0]*(.86+n*.28);d[q+1]=E[0][1]*(.86+n*.28);d[q+2]=E[0][2]*(.86+n*.28);d[q+3]=255*a*E[1]*(1-.38*smooth(300,1000,past))*(.86+n*.22)*smooth(1,16,R.near(u)-v)}
      R.rocks.forEach(function(o){if(o.isle)return;for(j=Math.max(0,o.v-o.r*1.3|0);j<o.v+o.r*1.3;j++)for(k=Math.max(0,o.u-o.r*1.3|0);k<o.u+o.r*1.3&&k<1400;k++){q=Math.hypot(k-o.u,j-o.v)/o.r;if(q<1.25)d[(j*1400+k)*4+3]*=smooth(1,1.25,q)}});
      px.putImageData(im,0,0);if(solid){var g0=pw.getContext('2d');g0.globalCompositeOperation='destination-out';g0.drawImage(solid.canvas,0,0,S.U,S.V)}c.globalAlpha=.8;c.drawImage(pw,0,0,S.U,S.V);c.globalAlpha=1;hue=pw;
      // the point: gravel out to the tip, willow behind that, then cottonwoods
      for(k=0;k<46;k++){q=F();shoreRock(I[0]+I[2]*(.99-q*q*.55),I[1]+S.isleBend(.95-q*.5)+(F()-.5)*I[3]*(.5+q*1.5),3+F()*F()*8,[[176,158,144],[150,140,130],[194,178,160]][k%3],0)}
      deadfall(I[0]+I[2]*.62,I[1]+8,-.24,124,9,33);
      for(k=0;k<22;k++){t=-.1+k*.034;spots.push({u:I[0]+t*I[2],v:I[1]+S.isleBend(t)+(k%2?1:-1)*(18+F()*16)*(1-t*.5),r:11+F()*9,b:k%4===3?'osier':'willow',k:k%5,f:F()<.5,x:.9+F()*.3,y:.9+F()*.25})}
      [[-.02,-4,42],[.17,6,38],[.33,-3,33],[.47,3,25]].forEach(function(o,i){spots.push({u:I[0]+o[0]*I[2],v:I[1]+S.isleBend(o[0])+o[1],r:o[2],kind:'cottonwood',k:i+1,f:i%2>0,x:1,y:1})});
      for(k=0;k<150;k++){t=-.15+F()*.9;tuft(I[0]+t*I[2],I[1]+S.isleBend(t)+(F()<.5?-1:1)*I[3]*(.6+F()*.2)*Math.sqrt(Math.max(.1,1-t*t)),F)}},
    // the county road over the Taylor, and the broken rock that keeps the river from taking it
    road:function(){var F=S.rng(R.seed^0x51a9),k,q,u,v,row,rp=lay.riprap,tone=[[176,152,142],[150,134,128],[196,168,152],[132,124,122],[186,146,130]];if(!lay.road)return;crossing(lay.road,'road');
      for(row=3;row>=0;row--)for(u=rp[0]+F()*14;u<rp[1];u+=17+F()*15){q=(11+F()*F()*15)*(1-.35*smooth(rp[1]-110,rp[1],u));v=R.near(u)+2+row*17+F()*9;shoreRock(u,v,q,mix(tone[F()*5|0],stone,F()*.35),0)}
      for(k=0;k<26;k++){u=rp[0]+F()*(rp[1]-rp[0]);shoreRock(u,R.near(u)-4-F()*F()*22,5+F()*8,mix(tone[k%5],[70,84,76],.35),0)}
      for(k=0;k<22;k++){u=lay.road[0]+lay.road[1]+16+F()*26;v=R.far(u)-4-F()*70;shoreRock(u,v,7+F()*11,tone[k%5],0)}},
    // the wall: gold granite off the top of the picture and out one side, spruce hanging on where there's a crack to stand in, and what has come down at its foot
    crag:function(){var F=S.rng(R.seed^0x51a9),W=lay.wall,k,q,u,v,e,a,b,lo=1e9,hi=0,deep;if(!W)return;a=W[0];b=W[1];cliff=W;for(u=a;u<=S.U;u+=10){lo=Math.min(lo,R.far(u));hi=Math.max(hi,R.far(u))}
      function back(x){return hi*Math.pow(1-smooth(-30,250,x),1.5)+(N(x*.02+5,2)-.5)*16}
      function face(u){return R.far(u)-back(u-a)}
      set(built(['crag',R.seed,sn,sea],function(B,p){return B.crag(Math.min(p,1.4),R.seed%5000,b-a,hi+12,land.beds,{sn:sn,green:win?[128,116,78]:mix(G[0],G[1],.5),back:back,line:function(x){return R.far(Math.min(a+x,S.U+20))-hi}})}),a,-12);
      // its shade on the water, deepest under the middle
      c.fillStyle='rgba(3,26,34,.24)';for(q=0;q<4;q++){c.beginPath();c.moveTo(a+70,R.far(a+70)-2);for(u=a+70;u<=S.U+20;u+=8)c.lineTo(u,R.far(u)+(14+q*15)*smooth(a+60,a+300,u)+Math.sin(u*.05+q)*3+(N(u*.03,q*.3)-.5)*22);for(u=S.U+20;u>=a+70;u-=8)c.lineTo(u,R.far(u)+2);c.fill()}
      for(u=a;u<S.U+30;u+=26)for(v=face(u)-10;v>-20;v-=30)keep(u,v,24);
      // the buttresses, lowest first, so each one stands over the one in front of it
      var BL=[];for(k=0;k<420&&BL.length<96;k++){q=k<30?56+F()*42:k<150?28+F()*22:14+F()*12;u=a+30+F()*(S.U+40-a);e=F()*(face(u)+40);v=face(u)-e-q*.35;if(face(u)<20||v<-50)continue;if(BL.some(function(p){return Math.hypot(p[0]-u,(p[1]-v)*1.25)<(p[2]+q)*(q<28?.5:.60)}))continue;BL.push([u,v,q,e])}
      BL.sort(function(x,y){return x[3]-y[3]}).forEach(function(p,i){var n=p[2]>57?i%7:7+i%5,rad=n<7?86:44,fine=Math.min(pp*Math.min(1,p[2]/rad*1.1),1.6),col=mix(land.beds,(land.cragtone||[[186,146,122],[236,168,104],[206,156,122],[160,132,120]])[i%4],.55);
        put(c,get(['crag',n,i%4,sn,fine.toFixed(1)].join(),function(){return rock(rad,3100+n*37,fine,col,{form:'block',snow:sn,moss:0,warm:1,big:1})}),p[0],p[1],p[2]/rad,fine,.55,p[2]*.34,p[2]*.34,F()<.5,.9+F()*.2,.95+F()*.3)});
      // spruce and juniper on the ledges
      for(k=0;k<24;k++){u=a+90+F()*(S.U-a-90);e=20+F()*(face(u)-24);v=face(u)-e;if(v<-6||face(u)<40)continue;q=k%3?17+F()*F()*32:9+F()*8;if(spots.some(function(p){return p.kind&&Math.hypot(p.u-u,p.v-v)<p.r+q}))continue;spots.push(k%3?{u:u,v:v,r:q,kind:'spruce',k:F()*VAR|0,f:F()<.5,x:1,y:1}:{u:u,v:v,r:q,b:'juniper',k:F()*5|0,f:F()<.5,x:1,y:1})}
      // what has let go of it
      for(k=0;k<64;k++){u=a+30+F()*(S.U-a-20);q=5+F()*F()*19;v=R.far(u)+(F()-.55)*20-back(u-a)*F()*.8;shoreRock(u,v,q,mix(land.beds,[168,140,126],F()),0)}},
    // Spring Creek's canyon, from the air: pale broken rock on both sides, thick narrow conifers up the far one, open slope behind you with the road along the
    // foot of it, and a strip of bright grass down each bank. The far side is the one the sun comes over
    box:function(){var F=S.rng(R.seed^0x51a7),k,q,u,v,t,P=[],tone=[[214,199,180],[196,182,162],[224,210,190],[184,168,148]],snowy=cover>.9,duff=snowy?SN[1]:win?[128,118,92]:mix(G[1],[70,74,48],.55),green=win?[128,116,78]:mix(G[0],G[1],.5);
      // the floor under the trees
      for(k=0;k<90;k++){u=F()*S.U;v=F()*(R.far(u)-44);dirt(u,v,46+F()*40,22+F()*16,duff,.55)}
      function open(x,y){return (N(x*.0125+y*.004+3,y*.0045+8)-.5)*2.6+(N(x*.03+13,y*.03+8)-.5)*.5-.22+.95*S.hump(x+y*.25,505,50)-smooth(R.far(x)-74,R.far(x)-30,y)*1.6}
      set(built(['east',R.seed,sn,sea],function(B,p){return B.outcrop(Math.min(p,1.4),R.seed%5000,S.U+20,210,tone[0],{sn:sn,green:green,fall:.02,inside:open})}),-10,-8);
      // what's come off it, down into the grass
      for(k=0;k<150;k++){u=F()*S.U;v=F()*(R.far(u)-12);t=open(u,v);if(t<-.45||t>.12&&F()<.75)continue;shoreRock(u,v,3+F()*F()*9,mix(tone[k%4],stone,F()*.25),0)}
      giants(lay.giants,tone,F,sn?0:.15,1);
      // conifers as thick as they'll stand, thin only where there's nothing but rock
      for(k=0;k<2600;k++){u=F()*(S.U+40)-20;v=F()*(R.far(u)-26)-12;t=open(u,v);q=9+F()*F()*17;if(F()<smooth(.02,.34,t)*.93||spots.some(function(p){return p.kind&&Math.hypot(p.u-u,p.v-v)<(p.r+q)*.52}))continue;spots.push({u:u,v:v,r:q,kind:F()<.78?'spruce':F()<.88?'lodgepole':'aspen',k:k%5,f:F()<.5,x:.86+F()*.2,y:.9+F()*.2})}
      // your side: the slope, the ditch below it and the road
      set(built(['west',R.seed,sn,sea],function(B,p){return B.outcrop(Math.min(p,1.4),R.seed%5000+77,S.U+20,126,tone[0],{sn:sn,green:green,fall:-.03,inside:function(x,y){return (y+lay.slope-30-lay.lane(x)-48)/32+(N(x*.013+30,y*.012+8)-.5)*1.9*smooth(4,26,y)-.05}})}),-10,lay.slope-30);
      for(k=-10;k<=S.U+10;k+=6)P.push([k,lay.lane(k)]);
      gravel(P,31,snowy?mix(SN[0],[150,150,150],.18):[214,206,176],F);for(u=0;u<=S.U;u+=30)keep(u,lay.lane(u),30);
      for(k=0;k<230;k++){u=F()*S.U;v=lay.lane(u)+36+F()*F()*84;shoreRock(u,v,2.5+F()*F()*15,mix(tone[k%4],stone,F()*.25),0)}
      for(k=0;k<60;k++){u=F()*S.U;v=lay.lane(u)+62+F()*76;q=13+F()*F()*17;if(N(u*.009+5,7)<.42||spots.some(function(p){return p.kind&&Math.hypot(p.u-u,p.v-v)<(p.r+q)*.8}))continue;spots.push({u:u,v:v,r:q,kind:F()<.8?'spruce':'lodgepole',k:k%5,f:F()<.5,x:.9+F()*.2,y:.9+F()*.2})}
      // a few white boulders that made it all the way to the creek
      for(k=0;k<34;k++){u=F()*S.U;t=k%2?1:-1;if(N(u*.012+t*8,5)<.42||Math.abs(u-lay.path)<70)continue;q=4+F()*F()*15;v=t>0?R.near(u)+q*.2+F()*8:R.far(u)-q*.2-F()*8;shoreRock(u,v,q,mix(tone[k%4],stone,F()*.3),sn?0:F()*.2)}
      clumps(F,170,8,10);sward(F,520);thicket(lay.willows,F);if(sea==='summer')drifts(F,8,8,columbine);
      dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}})},
    // the meadow above: grass to the edge of the water, a path along it worn by everybody who ever fished here, and the timber stopping in a line at the foot of the hill
    bends:function(){var F=S.rng(R.seed^0x51b3),k,q,u,v,P=[];undercut(lay.under[0],lay.under[1],F);
      if(cover<.9){for(k=-10;k<=S.U+10;k+=2)P.push([k,565+9*Math.sin(k*.0046+.6)+4*Math.sin(k*.017)+(N(k*.03,4)-.5)*7]);track(P,12,mix(G[0],[172,144,102],.7))}
      for(k=0;k<420;k++){var sd=k%2?-1:1;u=F()*S.U;if(N(u*.012+sd*7,4)<.40||sd>0&&Math.abs(u-lay.path)<90)continue;tuft(u,(sd<0?R.far(u):R.near(u))-sd*(F()*F()*12-4),F)}
      clumps(F,330,10,11);sward(F,1300);thicket(lay.willows,F);
      // the timber, thick and dark, its front edge ragged and a few young ones out ahead of it
      function edge(u){return 44+30*(N(u*.006+3,8)-.5)*2+13*Math.sin(u*.021)}
      for(k=0;k<620;k++){u=F()*(S.U+40)-20;v=F()*(edge(u)+14)-14;q=11+F()*F()*17;if(spots.some(function(p){return p.kind&&Math.hypot(p.u-u,p.v-v)<(p.r+q)*.52}))continue;spots.push({u:u,v:v,r:q,kind:F()<.55?'lodgepole':'spruce',k:k%5,f:F()<.5,x:.86+F()*.2,y:.9+F()*.2})}
      for(k=0;k<22;k++){u=F()*S.U;v=edge(u)+16+F()*F()*70;q=7+F()*8;if(v>R.far(u)-34||!clear(u,v,q)||lay.old.some(function(o){return Math.abs(u-o[0])<o[2]+30&&v>90}))continue;spots.push({u:u,v:v,r:q,kind:'lodgepole',k:k%5,f:F()<.5,x:1,y:1})}
      for(k=0;k<46;k++){u=F()*S.U;v=F()<.6?R.far(u)-60-F()*70:588+F()*20;q=5+F()*7;if(v<60||!clear(u,v,q))continue;spots.push({u:u,v:v,r:q,b:'sage',k:F()*5|0,f:F()<.5,x:.9+F()*.3,y:.85+F()*.25})}
      if(sea==='summer')drifts(F,16,11,columbine);if(!win&&sea!=='fall')drifts(F,34,8,function(x,y){dot(x+(F()-.5)*16,y+(F()-.5)*11,1+F()*.9,'#f2cc3e')})},
    // the tight part of the canyon: shade, spruce, and the wall
    shade:function(){var F=S.rng(R.seed^0x51b5),k,j,q,u,v,t,B=lay.rib,tone=[[178,172,164],[156,152,148],[196,186,172],[142,140,138]],snowy=cover>.9,duff=snowy?SN[1]:win?[112,100,76]:mix(G[0],[62,58,36],.6),green=win?[128,116,78]:mix(G[0],G[1],.4);
      for(k=0;k<150;k++){u=F()*S.U;v=k%3?F()*(R.far(u)-30):R.near(u)+34+F()*150;dirt(u,v,50+F()*40,24+F()*18,duff,.62)}
      // widest at the top of the picture and standing right in the creek at the bottom
      function open(x,y){var r0=clamp(y/R.far(clamp(x,0,S.U)),0,1),w=S.lerp(70,0,r0);return Math.min((x-(B[0]+w*.7))/34,((B[1]+w*1.5)-x)/34,2.2)+(N(x*.016+3,y*.02+8)-.5)*3.2+(N(x*.07+13,y*.06+8)-.5)*.6-.3}
      set(built(['rib',R.seed,sn,sea],function(P,p){return P.outcrop(Math.min(p,1.6),R.seed%5000+31,S.U+20,250,[172,168,162],{sn:sn,green:green,fall:.05,inside:function(x,y){return Math.min(open(x-10,y),(R.far(clamp(x-10,0,S.U))+5-y)/7)}})}),-10,-8);
      c.fillStyle='rgba(3,20,22,.20)';for(q=0;q<4;q++){c.beginPath();c.moveTo(B[0],R.far(B[0]));for(u=B[0];u<=B[1];u+=8)c.lineTo(u,R.far(u)+(8+q*9)*smooth(B[0],B[0]+70,u)*(1-smooth(B[1]-70,B[1],u))+Math.sin(u*.06+q)*2);for(u=B[1];u>=B[0];u-=8)c.lineTo(u,R.far(u)+2);c.fill()}
      // it stands up in buttresses, each one over the one in front of it
      var BL=[];for(k=0;k<700&&BL.length<70;k++){q=k<60?32+F()*26:k<260?18+F()*15:10+F()*9;u=B[0]-40+F()*(B[1]-B[0]+130);v=R.far(u)-q*.5-F()*(R.far(u)+20);if(open(u,v)<.25||BL.some(function(p){return Math.hypot(p[0]-u,(p[1]-v)*1.2)<(p[2]+q)*(q<18?.5:.62)}))continue;BL.push([u,v,q,R.far(u)-v])}
      BL.sort(function(x,y){return x[3]-y[3]}).forEach(function(p,i){var n=p[2]>32?i%7:7+i%5,rad=n<7?60:34,fine=Math.min(pp,1.6);put(c,get(['ribs',n,i%4,sn,fine.toFixed(1)].join(),function(){return rock(rad,3300+n*37,fine,tone[i%4],{form:'block',snow:sn,moss:sn?0:.15,warm:.35,big:1})}),p[0],p[1],p[2]/rad,fine,.55,p[2]*.36,p[2]*.38,F()<.5,.8+F()*.2,1.05+F()*.35)});
      // rust down the face of it where water gets out, and black where it still is
      {c.save();edgePath(c,R.far,2,-1,1);c.clip();for(k=0;k<46;k++){u=B[0]-20+F()*(B[1]-B[0]+40);v=F()*R.far(u)*.7;if(open(u,v)<.4)continue;var l=30+F()*80,w=2+F()*9,g=c.createLinearGradient(0,v,0,v+l),col=k%3?[186,112,58]:[52,50,46];g.addColorStop(0,css(col,0));g.addColorStop(.3,css(col,.30));g.addColorStop(1,css(col,0));c.fillStyle=g;c.beginPath();c.moveTo(u,v);c.quadraticCurveTo(u+w,v+l*.5,u+w*.6,v+l);c.lineTo(u-w*.5,v+l);c.quadraticCurveTo(u-w*.4,v+l*.4,u,v);c.fill()}c.restore()}
      for(k=0;k<70;k++){u=B[0]-70+F()*(B[1]-B[0]+140);t=open(u,R.far(u)-10);if(t>.5&&F()<.75)continue;q=3+F()*F()*12;shoreRock(u,R.far(u)-q*.2-F()*20,q,mix(tone[k%4],stone,F()*.2),sn?0:.2)}
      giants(lay.giants,tone,F,sn?0:.5,0);
      for(u=B[0];u<=B[1];u+=24)for(v=8;v<R.far(u);v+=24)if(open(u,v)>.15)keep(u,v,20);
      // the big ones first, leaning out over the creek
      [[70,1,14,40],[300,1,6,46],[516,-1,20,44],[1052,-1,24,42],[1190,1,8,47],[1360,-1,12,43],[166,-1,14,45],[1384,1,20,40],[366,-1,40,36]].forEach(function(o,i){spots.push({u:o[0],v:o[1]<0?R.far(o[0])-o[2]:R.near(o[0])+o[2],r:o[3]*1.22,kind:'spruce',k:i%5,f:i%2>0,x:1,y:1})});
      for(k=0;k<1500;k++){var nr=k%4===0;u=F()*(S.U+40)-20;v=nr?R.near(u)+34+F()*150:F()*(R.far(u)-22)-12;q=12+F()*F()*24;if(nr&&Math.abs(u-lay.path-(v-R.near(u))*.25)<60||open(u,v)>-.1&&!nr&&F()<.96||spots.some(function(p){return p.kind&&Math.hypot(p.u-u,p.v-v)<(p.r+q)*.56}))continue;spots.push({u:u,v:v,r:q,kind:F()<.86?'spruce':F()<.6?'lodgepole':'aspen',k:k%5,f:F()<.5,x:.86+F()*.2,y:.9+F()*.2})}
      deadfall(356,R.near(356)-12,-.5,120,8,41);deadfall(1010,R.near(1010)+30,.2,110,7,42);log(520,R.far(520)+14,.7,96,8,1);
      for(k=0;k<44;k++){u=F()*S.U;t=k%2?1:-1;if(Math.abs(u-lay.path)<60||t<0&&u>B[0]-10&&u<B[1]+10)continue;q=4+F()*F()*15;v=t>0?R.near(u)+q*.2+F()*9:R.far(u)-q*.2-F()*9;shoreRock(u,v,q,mix(tone[k%4],stone,F()*.3),sn?0:.4)}
      clumps(F,110,7,8);sward(F,240);thicket(lay.willows,F);if(sea==='summer')drifts(F,9,7,function(x,y,i){if(y>300||open(x,y)<-.4)columbine(x,y,i)});
      dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}})},
    // the open country below it
    willows:function(){var F=S.rng(R.seed^0x51a7),k,j,q,u,v;if(lay.under)undercut(lay.under[0],lay.under[1],F);
      for(k=0;k<360;k++){var sd=k%2?-1:1;u=F()*S.U;if(N(u*.012+sd*7,4)<.47||sd>0&&Math.abs(u-lay.path)<130)continue;v=(sd<0?R.far(u):R.near(u))-sd*(F()*F()*20-3);
        for(j=0;j<5;j++){var a=(sd<0?1.2:-1.4)+(F()-.5)*1.6,l=6+F()*8,x=u+(F()-.5)*7,y=v+(F()-.5)*4;c.strokeStyle=css(win?mix([176,150,98],[222,204,160],F()):mix(mix(lush,G[0],.4),mix(G[2],[220,220,140],.3),F()),.9);c.lineWidth=.6+F()*.6;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a)*l*.5,y+Math.sin(a)*l*.4-1,x+Math.cos(a)*l+2,y+Math.sin(a)*l*.8);c.stroke()}}
      for(k=0;k<16;k++){u=heap(k,3);q=4+F()*F()*10;v=k%2?R.far(u)-2-F()*10:R.near(u)+5+F()*10;shoreRock(u,v,q,mix(stone,[206,178,136],F()*.7),0)}
      for(k=0;k<60;k++){u=F()*S.U;v=R.far(u)-90-F()*Math.max(20,farD-90);q=6+F()*7;if(v<4||!clear(u,v,q))continue;spots.push({u:u,v:v,r:q,b:'sage',k:F()*5|0,f:F()<.5,x:.9+F()*.3,y:.85+F()*.25})}
      clumps(F,260,9,10);sward(F,900);thicket(lay.willows,F);
      // a second row behind the first, taller and ragged: more willow than anything else out here
      for(k=0;k<70;k++){u=F()*S.U;if(N(u*.009+3,11)<.42)continue;v=k%3?R.far(u)-44-F()*70:R.near(u)+56+F()*40;if(k%3===0&&u>600&&u<1000)continue;q=13+F()*15;spots.push({u:u,v:v,r:q,b:F()<.85?'willow':'osier',k:F()*5|0,f:F()<.5,x:.9+F()*.3,y:.9+F()*.25})}
      if(sea==='summer')drifts(F,14,11,columbine)},
    // Spring Creek: what beavers do to a mountain meadow
    beaver:function(){var F=S.rng(R.seed^0x51a7),k,q,u,v,D=lay.dam,I=lay.isle;
      if(lay.under)undercut(lay.under[0],lay.under[1],F);
      if(D){var a=R.far(D[0])-26,b=R.near(D[0])+26,z=Math.min(2,pp),x0=D[0]-60,w=150+D[1],o=canvas(w*z,(b-a+40)*z),g=o.getContext('2d'),big=c,lodge=R.rocks.filter(function(o){return o.lodge})[0];
        // drowned willows, gray and still standing in the pond
        var dw=canvas(480*z,360*z);g=dw.getContext('2d');g.setTransform(z,0,0,z,0,-140*z);c=g;
        for(k=0;k<30;k++){u=30+F()*400;v=S.lerp(R.far(u),R.near(u),F()<.5?.04+F()*.2:.8+F()*.17);if(lodge&&Math.hypot(u-lodge.u,v-lodge.v)<lodge.r+34)continue;drowned(u,v,15+F()*15);if(k%3===0&&!win)spots.push({u:u+5,v:v-4,r:7+F()*7,b:'willow',k:k%5,f:F()<.5,x:1,y:1})}
        c=big;c.drawImage(dw,0,140,480,360);if(solid)solid.drawImage(dw,0,140,480,360);free(dw);g=o.getContext('2d');
        // the dam: mud on the pond side, then every stick they could drag, most of them pointing downstream
        g.setTransform(z,0,0,z,-x0*z,-(a-20)*z);c=g;
        for(k=0;k<70;k++){q=k/69;c.fillStyle=css(k%2?[74,58,40]:[92,74,50]);blob(bow(q)-7+F()*4,S.lerp(a,b,q),11+F()*4,7+F()*3,k)}
        for(k=0;k<430;k++){q=F();var side=F(),an=(F()+F()-1)*(k%4?1.0:1.7),l=15+F()*27;stick(bow(q)-9+side*24,S.lerp(a,b,q),an,l,1.5+F()*F()*3.6,F()<.32)}
        for(k=0;k<9;k++)stick(bow(k/8+.02)+4,S.lerp(a,b,k/8+.02),1.57+(F()-.5)*.5,46+F()*24,3.6+F()*1.8,k%3===0);
        if(sn)for(k=0;k<90;k++){q=F();c.fillStyle='rgba(244,248,251,.9)';blob(bow(q)+(F()-.5)*20,S.lerp(a,b,q),3+F()*6,2+F()*3,k)}
        c=big;lay_(o,x0,a-20,w,b-a+40);for(k=0;k<14;k++)props.push({k:'log',u:bow(k/13)+(k%3)*9,v:S.lerp(a,b,k/13),a:1.4+(k%5-2)*.3,l:62+k%4*12,w:6,silver:k%3===0});
        for(q=0;q<=1;q+=.08)keep(bow(q),S.lerp(a,b,q),22);
        if(lodge){ // and the lodge, a heap of the same with a smoke hole of bare sticks on top
          var s=lodge.r*1.5,o2=canvas(s*2*z+8,s*2*z+8);g=o2.getContext('2d');g.setTransform(z,0,0,z,-(lodge.u-s)*z,-(lodge.v-s)*z);c=g;c.fillStyle='#4a3a28';blob(lodge.u,lodge.v,lodge.r*1.05,lodge.r*.98,3);c.fillStyle='#6b5539';blob(lodge.u-3,lodge.v-4,lodge.r*.8,lodge.r*.74,5);
          for(k=0;k<460;k++){var th=F()*6.3,d=Math.sqrt(1-k/460)*lodge.r*(.75+F()*.38),r1=th+(F()-.5)*1.5;stick(lodge.u+Math.cos(th)*d-Math.cos(r1)*8,lodge.v+Math.sin(th)*d-Math.sin(r1)*8,r1,16+F()*30,1.6+F()*F()*3.4,F()<.3)}
          if(sn)for(k=0;k<60;k++){th=F()*6.3;d=F()*lodge.r*.8;c.fillStyle='rgba(244,248,251,.92)';blob(lodge.u+Math.cos(th)*d,lodge.v+Math.sin(th)*d,4+F()*7,3+F()*4,k)}
          c=big;lay_(o2,lodge.u-s,lodge.v-s,o2.width/z,o2.height/z);keep(lodge.u,lodge.v,lodge.r)}
        // aspens they've cut: pale chewed points, and the tops dragged off
        [[540,-1,58,.2],[600,-1,86,2.8],[440,1,52,-.3]].forEach(function(p,i){u=p[0];v=p[1]<0?R.far(u)-p[2]:R.near(u)+p[2];deadfall(u,v,p[3],70+F()*34,7,70+i);c.fillStyle='rgba(10,26,20,.3)';blob(u-51,v+11,10,8,i);c.fillStyle='#6f5a41';blob(u-54,v+6,9.4,8.4,i);c.fillStyle='#cdab74';blob(u-54.4,v+5.4,7.4,6.6,i);c.fillStyle='#efdcae';blob(u-55,v+4.6,4,3.4,i);keep(u-54,v+6,12)})}
      function bow(q){return R.dam(S.lerp(R.far(D[0])-26,R.near(D[0])+26,q))+Math.sin(q*17)*3}
      // something painted off to the side: its shadow first, then itself, and the moving water knows to go around it
      function lay_(k,x,y,w,h){var s=canvas(k.width/2,k.height/2),e=s.getContext('2d');e.drawImage(k,0,0,s.width,s.height);e.globalCompositeOperation='source-in';e.fillStyle='#0b1f22';e.fillRect(0,0,s.width,s.height);c.globalAlpha=.42;c.drawImage(s,x+6,y+7,w,h);c.globalAlpha=1;c.drawImage(k,x,y,w,h);if(solid)solid.drawImage(k,x,y,w,h);free(s);free(k)}
      function stick(x,y,a,l,w,pale){var dx=Math.cos(a)*l,dy=Math.sin(a)*l,t=.75+F()*.4,col=pale?[206*t,188*t,154*t]:[142*t,122*t,98*t];c.lineCap='round';[[1.2,1.5,'rgba(16,14,10,.5)',w],[0,0,css(mix(col,[40,30,22],.45)),w],[-w*.16,-w*.2,css(col),w*.62],[-w*.26,-w*.32,css(mix(col,[255,246,224],.45),.8),w*.22]].forEach(function(s){c.strokeStyle=s[2];c.lineWidth=s[3];c.beginPath();c.moveTo(x+s[0],y+s[1]);c.lineTo(x+dx+s[0],y+dy+s[1]);c.stroke()})}
      function drowned(x,y,l){var j,i;c.lineCap='round';for(i=0;i<2;i++)for(j=0;j<9;j++){var a=-1.57+(j-4)*.42+Math.sin(j*5+x)*.3,m=l*(.6+((j*7+(x|0))%5)*.12),ex=x+Math.cos(a)*m,ey=y+Math.sin(a)*m*.8;c.strokeStyle=i?css(mix([150,138,124],[204,196,182],(j%3)/2)):'rgba(6,22,24,.3)';c.lineWidth=i?1.1:1.8;var ox=i?0:4,oy=i?0:5;c.beginPath();c.moveTo(x+ox,y+oy);c.quadraticCurveTo(x+Math.cos(a)*m*.5+3+ox,y+Math.sin(a)*m*.3+oy,ex+ox,ey+oy);c.moveTo(x+Math.cos(a)*m*.6+1+ox,y+Math.sin(a)*m*.45+oy);c.lineTo(ex+5+ox,ey-6+oy);c.stroke()}}
      // sage on the dry ground, thinner toward the creek
      if(land.dry>.4)for(k=0;k<150;k++){var sd=k%5<3?-1:1;u=F()*S.U;v=sd<0?R.far(u)-44-barAt(u,-1)-F()*Math.max(20,farD-40):R.near(u)+44+barAt(u,1)+F()*70;q=6+F()*8;if(v<4||!clear(u,v,q)||sd>0&&Math.abs(u-lay.path)<34)continue;spots.push({u:u,v:v,r:q,b:'sage',k:F()*5|0,f:F()<.5,x:.9+F()*.3,y:.85+F()*.25})}
      for(k=0;k<30;k++){u=heap(k,3);q=4+F()*F()*11;v=k%2?R.far(u)-2-F()*12:R.near(u)+5+F()*12;if(D&&u<520)continue;shoreRock(u,v,q,mix(stone,[206,178,136],F()*.7),0)}
      clumps(F,210,8,9);sward(F,600);
      // brush along both banks, close enough to eat a back cast. It stays off your side where you stand
      thicket(lay.willows||[[-1,40,620],[-1,860,1390],[1,30,430],[1,1040,1390]],F);
      if(land.dry>.4&&sea==='summer')drifts(F,16,12,cinquefoil);
      function cinquefoil(x,y,F){dot(x+1.5,y+1.8,2.1,'rgba(16,34,14,.28)');dot(x,y,1.7,'#f3c626');dot(x-.3,y-.3,.7,'#fdf0a0')}},
    // the Firehole between its hot springs
    lavabed:function(){var F=S.rng(R.seed^0x51a8),k,q,u,v,big=!!lay.spring;
      // slabs of old lava on the bottom, with weed streaming off the back of each
      for(k=0;k<15;k++){u=60+k*92+F()*40;v=S.lerp(R.far(u)+34,R.near(u)-40,F());if(!R.wet(u,v,26))continue;var lw=24+F()*34,lh=9+F()*10;c.fillStyle='rgba(28,22,18,.42)';blob(u,v,lw,lh,k);c.fillStyle='rgba(112,82,44,.35)';blob(u-lw*.12,v-lh*.2,lw*.72,lh*.55,k+2);for(q=0;q<3;q++)weed(u+lw*.6+F()*12,v+(F()-.5)*lh*1.6,[[104,152,30],[176,208,48],[48,80,22]])}
      if(lay.under)undercut(lay.under[0],lay.under[1],F);
      // lodgepoles from the last fire, down in the grass and bleached
      var D=big?[[300,-1,62,.24,150],[472,-1,54,2.7,126],[586,-1,74,.12,142],[770,-1,66,-.35,120],[338,1,40,.3,136],[424,1,64,-.22,118],[1040,1,46,.18,140],[1262,1,58,2.9,128]]:[[180,-1,60,.3,140],[520,-1,58,-.2,130],[330,1,50,.25,130],[1130,1,54,2.8,120]];
      D.forEach(function(p,i){u=p[0]+(big?0:(F()-.5)*240);v=p[1]<0?Math.max(20,R.far(u)-p[2]):R.near(u)+p[2];deadfall(u,v,p[3]+(big?0:(F()-.5)*.7),p[4],8.5+F()*3,i)});
      sward(F,1200);clumps(F,300,9,9)},
    // the Thorofare: the creek moves its own bed every June and leaves the lumber where it stops
    braid:function(){var F=S.rng(R.seed^0x51a7),k,q,u,v,I=lay.isle;
      // sand and fine gravel in tongues down the bars
      lay.bars.forEach(function(b){for(k=0;k<9;k++){u=b[1]+(F()+F()-1)*b[2];q=barAt(u,b[0]);if(q<20)continue;v=(b[0]<0?R.far(u):R.near(u))+b[0]*(8+q*F()*.8);dirt(u,v,34+F()*42,6+F()*8,cover>.9?SN[1]:[196,180,154],.5)}});
      // and cobble in drifts over the rest, coarse at the water and finer up the bar
      lay.bars.forEach(function(b){for(k=0;k<2300;k++){u=b[1]+(F()+F()-1)*b[2]*1.25;var f=F();q=barAt(u,b[0]);if(q<14||N(u*.014+20,f*q*.05+8)<.40)continue;put(c,peb[F()*6|0],u,(b[0]<0?R.far(u):R.near(u))+b[0]*(f*(q+9)+2),.12+Math.pow(F(),2.6)*.5*(1.2-f*.5),pp,.26,1.5,1.4)}});
      if(lay.under){undercut(lay.under[0],lay.under[1],F);[[676,1.1,58],[858,.8,76],[912,1.4,44]].forEach(function(o){rootwad(o[0],R.far(o[0])+2,o[1],o[2],F)})}
      if(I){for(k=0;k<26;k++){q=F();shoreRock(I[0]-I[2]*(1.02-q*q*.9),I[1]+S.isleBend(-.95+q*.7)+(F()-.5)*I[3]*1.2,4+F()*8,hex(land.peb[k%6]),0)}
        deadfall(I[0]-I[2]*.55,I[1]-6,.36,150,11,20);deadfall(I[0]-I[2]*.62,I[1]+7,2.72,108,8,21);rootwad(I[0]-I[2]*.92,I[1]+S.isleBend(-.9)-4,3.5,34,F);deadfall(I[0]+I[2]*.34,I[1]+S.isleBend(.3),.1,92,7,22);
        for(k=0;k<9;k++)spots.push({u:I[0]+I[2]*(.02+F()*.72),v:I[1]+S.isleBend(.4)+(F()-.5)*24,r:7+F()*9,b:'willow',k:k%5,f:F()<.5,x:1,y:1})}
      lay.bars.forEach(function(b,i){for(k=0;k<2;k++){u=b[1]+(k?b[2]*.62:-b[2]*.66)+(F()-.5)*24;q=barAt(u,b[0]);if(q<18||b[0]>0&&Math.abs(u-lay.path)<120)continue;v=(b[0]<0?R.far(u):R.near(u))+b[0]*(q*(.45+F()*.35)+8);if(v>S.V-16)continue;deadfall(u,v,(F()-.5)*.8+(F()<.4?3.14:0),96+F()*76,8+F()*4,30+i*4+k)}});
      for(k=0;k<70;k++){u=heap(k,2);v=k%2?R.far(u)-3-F()*(14+barAt(u,-1)):R.near(u)+5+F()*(14+barAt(u,1));q=3.5+F()*F()*12;shoreRock(u,v,q,mix(hex(land.peb[k%6]),stone,F()*.4),0)}
      // a grizzly came down to the water and went back up
      var bar=lay.bars.filter(function(b){return b[0]<0})[0];if(bar&&!(win&&cover<.5)){var g0=bar[1]-6;for(k=0;k<15;k++){v=R.far(g0)-10-k*13;u=g0+k*7+Math.sin(k*.5)*5;if(v<8)break;print(u+(k%2?6:-6),v,-1.08)}}
      clumps(F,90,7,8);sward(F,420);if(sea==='summer')drifts(F,20,11,buckwheat);thicket(lay.willows||[[-1,80,420],[-1,960,1330],[1,40,330]],F);
      function print(x,y,a){c.save();c.translate(x,y);c.rotate(a);c.fillStyle='rgba(44,34,26,.46)';c.beginPath();c.ellipse(-1,0,4.6,4,0,0,7);c.fill();for(var j=0;j<5;j++){var s=(j-2)*1.9;c.beginPath();c.arc(5.4-Math.abs(j-2)*.45,s,1.05,0,7);c.fill();c.fillRect(8.4-Math.abs(j-2)*.45,s-.25,2.2,.5)}c.restore()}
      function buckwheat(x,y,F){dot(x+1.8,y+2,2.8,'rgba(16,34,14,.28)');dot(x,y,2.2,'#7d8c58');for(var j=0;j<6;j++){var a=F()*6.3,d=F()*2.8;dot(x+Math.cos(a)*d,y+Math.sin(a)*d,1.05,j%2?'#f3ebbb':'#e2d08a')}}},
    // Willow Creek: burned over, seeded, planted and shored up with logs
    burn:function(){var F=S.rng(R.seed^0x51a7),k,q,u,v,ash=win&&cover>.9?null:[74,66,60],W=lay.weirs||[];
      if(ash)for(k=0;k<22;k++){u=F()*S.U;v=k%3?R.far(u)-50-F()*farD*.8:R.near(u)+44+F()*46;dirt(u,v,28+F()*40,11+F()*16,ash,.32)}
      if(lay.scree)for(k=0;k<150;k++){var t=Math.pow(F(),.7),x=S.lerp(lay.scree[0],lay.scree[1],.5+(F()-.5)*(.45+t*.55));v=S.lerp(6,R.far(x)-2,t);shoreRock(x,v,4+F()*F()*15,mix([128,122,122],[186,146,132],F()*F()),0)}
      // trunks the fire dropped, lying where they fell
      for(k=0;k<6;k++){u=90+k*235+F()*40;v=k%4===3?R.near(u)+52+F()*24:R.far(u)-60-F()*Math.max(20,farD-120);if(lay.scree&&u>lay.scree[0]-50&&u<lay.scree[1]+50||Math.abs(u-lay.path)<80&&v>400)continue;var a=(F()-.5)*1.1+(F()<.5?3.14:0),l=130+F()*70,dx=Math.cos(a)*l*.5,dy=Math.sin(a)*l*.5,w=8+F()*4,e=get(['dead',id,k,R.seed,sn,pp.toFixed(2)].join(),function(){return root.Nature.log(l,w,a,R.seed%997+k*31,pp,{dry:1,snow:sn,wood:[176,166,152],bark:[42,36,33]})});put(c,e,u,v,1,pp,.36,5,5);
        for(q=-3;q<4;q++)keep(u+dx*q*.32,v+dy*q*.32,12)}
      W.forEach(function(w){[-1,1].forEach(function(s){var sd=s<0?R.far:R.near,u1=w[0]+w[3],e=sd(u1)+s*20;
          // whole trunks, butt end dug into the bank under the rocks, the other end down where the creek pours over
          [[-9,-2,4.6,5,0],[2,2,6.6,11,1]].forEach(function(o){var x0=u1+o[0],y0=e-s*3,x1=w[0]+o[0]+2,y1=w[1]+s*o[1],an=Math.atan2(y1-y0,x1-x0),l=Math.hypot(x1-x0,y1-y0),z=o[2],n=R.seed%997+(u1|0)*3+s*7+o[4],
              g=get(['weir',id,u1|0,s,o[4],sn,pp.toFixed(2)].join(),function(){return root.Nature.log(l,z,an,n,pp,{cut:1,snow:sn*.8,water:[52,58,44],wood:[186,158,124],bark:[74,56,42],moss:sn?0:.25})});
            // the moving surface parts around the dry end and slides over the low one
            var so=solid;solid=null;put(c,g,(x0+x1)/2,(y0+y1)/2,1,pp,.5,o[3]*.6,5);solid=so;if(!so)return;
            var k=canvas(700,300),x=k.getContext('2d'),m=x.createLinearGradient(x0/2,y0/2,x1/2,y1/2),gw=g.s.width/pp,gh=g.s.height/pp;x.drawImage(g.s,((x0+x1)-gw)/4,((y0+y1)-gh)/4,gw/2,gh/2);
            m.addColorStop(0,'#000');m.addColorStop(.5,'rgba(0,0,0,.94)');m.addColorStop(.74,'rgba(0,0,0,.5)');m.addColorStop(.95,'rgba(0,0,0,.2)');x.globalCompositeOperation='destination-in';x.fillStyle=m;x.fillRect(0,0,700,300);so.drawImage(k,0,0,S.U,S.V);free(k)});
          for(q=0;q<6;q++)shoreRock(u1-16+F()*44,sd(u1)+s*(F()*20-5),7+F()*9,mix([150,140,134],[196,150,132],F()),0)})});
      // where a flood took the dirt and left the roots
      if(lay.weirs)[[690,1.2,44],[724,1.75,52],[752,1.4,38]].forEach(function(o){rootwad(o[0],R.far(o[0])-2,o[1],o[2],F)});
      for(k=0;k<60;k++){u=heap(k,2);q=4+F()*F()*13;v=k%2?R.far(u)-2-F()*18:R.near(u)+5+F()*18;shoreRock(u,v,q,mix(stone,F()<.5?[150,146,146]:[214,160,140],F()*.7),0)}
      clumps(F,170,8,9);sward(F,420);thicket(lay.willows||[[-1,80,420],[-1,960,1330],[1,40,330]],F)},
    // a Wisconsin coulee: grass to your waist, goldenrod and thistles, limestone that has come down off the hill, and the farmer's plank footbridge
    coulee:function(){var F=S.rng(R.seed^0x51a7),k,q,u,P;
      if(lay.plank){EX.bluff();
        for(k=0;k<30;k++){u=cliff[0]-20+Math.pow(F(),1.3)*480;q=5+F()*F()*17;shoreRock(u,R.far(u)+(F()-.35)*9,q,mix(land.beds,[150,146,128],F()*.6),sn?0:F()*.5)}
        boards()}
      clumps(F,330,11,13);sward(F,1500);
      if(sea==='summer'){drifts(F,16,7,thistle);drifts(F,8,16,goldenrod)}else if(sea==='fall')drifts(F,30,17,goldenrod)},
    // Herman Gulch: a creek coming downstairs
    gulch:function(){var F=S.rng(R.seed^0x51a7),k,q,u,v,P=[],L=lay.giants||[[-1,150+F()*480,32,38+F()*16,'round'],[1,F()<.5?120+F()*300:1090+F()*250,34,38,'round'],[-1,900+F()*420,40,30+F()*22,'round']];
      // the trail to the lake, worn red-brown into the hillside
      if(lay.giants){for(q=0;q<=360;q++){u=-20+q*4;P.push([u,Math.max(26,R.far(u)-150+Math.sin(u/120)*22)])}track(P,20,cover>.9?SN[0]:[178,126,88]);for(q=0;q<360;q+=8)keep(P[q][0],P[q][1],13)}
      giants(L,[[210,180,156],[188,164,146],[218,192,166],[176,158,146]],F,sn?0:.12,1);
      for(k=0;k<64;k++){u=heap(k,3);q=5+F()*F()*19;v=k%2?R.far(u)-2-F()*24:R.near(u)+5+F()*20;if(stones.some(function(p){return p.r>26&&Math.hypot(p.u-u,p.v-v)<p.r*1.05+q*.5}))continue;shoreRock(u,v,q,mix(stone,[216,190,166],F()*.7),sn?0:F()*.2)}
      clumps(F,120,6,7);thicket(lay.willows||[[-1,60,420],[-1,960,1330],[1,40,330]],F);
      if(sea==='summer'){sunflowers(F,46);drifts(F,20,10,columbine);drifts(F,16,9,paintbrush)}
      dipper=R.rocks.map(function(o){return{u:o.u,v:o.v,r:o.r}})},
    // a mountain meadow after the summer rains: bunchgrass hanging over the edge, sunflowers, and the one place the creek has run up against rock
    cienega:function(){var F=S.rng(R.seed^0x51a7),k,u,v,sd,L=lay.giants;
      if(!L)L=lay.plan==='steps'?[[-1,lay.pool[0],34,44,'block'],[-1,lay.pool[0]+70,26,32,'block']]:[[F()<.5?-1:1,110+F()*230,34,30+F()*16,'block'],[-1,1020+F()*330,44,26+F()*16,'block']];
      giants(L,[[94,86,80],[82,77,75],[104,93,83],[78,74,74]],F,sn?0:.55,0);
      for(k=0;k<26;k++){u=heap(k,4);v=k%2?R.far(u)-3-F()*12:R.near(u)+5+F()*10;var q=4+F()*F()*13;if(stones.some(function(p){return p.r>28&&Math.hypot(p.u-u,p.v-v)<p.r*1.05+q*.5}))continue;shoreRock(u,v,q,mix(stone,[142,122,104],F()*.6),sn?0:F()*.6)}
      clumps(F,210,8,10);if(sea==='summer'||sea==='fall')sunflowers(F,20);
      frogs=[];for(k=0;k<9;k++){u=430+k*68+F()*40;sd=k%2?-1:1;frogs.push({u:u,v:(sd<0?R.far(u):R.near(u))+sd*3,d:-sd})}},
    slabs:function(){for(var k=0;k<11;k++){var u=heap(k,4),q=14+r()*24;shoreRock(u,Math.max(12,R.far(u)-64-r()*110),q,mix(stone,[246,240,226],.35),0);if(k%3===0)shoreRock(u+30,R.near(u)+44+r()*20,q*.7,mix(stone,[246,240,226],.35),0)}},
    ledges:function(){if(lay.weirs)return;for(var k=0;k<28;k++){var u=heap(k,6),up=k%4,q=9+r()*r()*30;shoreRock(u,up?R.far(u)-36-q*.6-r()*farD*.75:R.near(u)+30+q*.5+r()*30,q,mix(stone,[k%2?214:120,k%2?140:66,k%2?108:54],.3),0)}},
    talus:function(){if(lay.giants&&sea!=='spring')return;for(var n=lay.giants?3:0;n<3;n++){var cu=[230,720,1180][n]+r()*90,wd=120+r()*70;for(var k=0;k<74;k++){var t=r(),v=6+t*(farD-78),u=cu+(r()-.5)*wd*(.5+t);shoreRock(u,v,3+r()*r()*13,mix(stone,[k%2?200:96,k%2?204:102,k%2?208:110],.22),0)}}
      if(cover<.8&&sea==='spring')for(n=0;n<4;n++){var x=[430,560,960,1060][n]+r()*50,y=20+r()*Math.max(10,farD-130);set(built(['drift',n],function(B,p){return B.drift(p,40+n*7,48-n%2*9,17+n%3*3)}),x,y,.22,1.7);keep(x,y,68)}},
    // West Arlington: the road through the bridge, the ledge under the hemlocks, and a sunny log for the turtle
    green:function(){if(!lay.bridge)return;var a=lay.bridge[0],b=lay.bridge[1],cu=(a+b)/2+12,q,k,P,road=cover>.9?mix(SN[0],[150,150,150],.25):[158,146,124],f0=R.far(cu),n0=R.near(cu);
      [[-20,f0+4],[n0-4,S.V+20]].forEach(function(e){P=[];for(q=0;q<=44;q++)P.push([cu+Math.sin(q*.12)*3,S.lerp(e[0],e[1],q/44)]);track(P,150,road)});
      for(q=-10;q<f0;q+=30)keep(cu,q,92);for(q=n0;q<S.V+20;q+=30)keep(cu,q,92);
      // granite boulders tumbled at its feet, where everyone jumps in
      for(q=0;q<9;q++)shoreRock([a-24,a-6,a-40,b+16,b+34,a-18,a-34,b+20,b+40][q],[f0+2,f0+14,f0-4,f0+2,f0-6,n0+2,n0+12,n0+3,n0+10][q],[17,11,10,14,9,16,10,13,9][q],null,.2);
      set(built(['abut',sn],function(B,p){return B.abutment(p,9,280,34,sn)}),a-10,f0-10);set(built(['abut2',sn],function(B,p){return B.abutment(p,31,280,30,sn)}),a-10,n0-20);
      ledge(232,R.far(330)-17,196);
      log(906,R.far(906)+7,.34,132,8.5);sunny={u:906+Math.cos(.34)*30,v:R.far(906)+7+Math.sin(.34)*30,h:.34};
      // the bridge itself is lifted off, so fish and line can go underneath it
      var y0=f0-34,len=n0-f0+62,e=built(['bridge',Math.round(len),sn],function(B,p){return B.bridge(Math.min(p,1.7),5,len,sn)}),z=Math.min(pp,2),x0=a-46,o=canvas((b-a+130)*z,(len+60)*z),g=o.getContext('2d');g.setTransform(z,0,0,z,-x0*z,-(y0-20)*z);
      // its red side in the water
      for(q=0;q<90;q++){var ry=f0+30+r()*(n0-f0-56),rw=8+r()*30;g.fillStyle='rgba(168,44,34,'+(.05+r()*.13).toFixed(3)+')';g.beginPath();g.ellipse(a-1-r()*rw*.5,ry,rw*.6,1+r()*1.6,0,0,7);g.fill()}
      g.globalAlpha=.46;g.drawImage(e.sh,a+e.x,y0+e.y,e.w,e.h);g.globalAlpha=1;g.drawImage(e.s,a+e.x,y0+e.y,e.w,e.h);
      over={c:o,u:x0,v:y0-20,w:b-a+130,h:len+60,u0:a,u1:b}},
    // shrubs shoulder to shoulder along the edge, leaning out over the water
    hedge:function(){
      // drifts of phlox, bee balm and daisies in the long grass
      if(sea==='spring'||sea==='summer')for(var m=0;m<26;m++){var fu=r()*S.U,sd=m%3?1:-1,e=sd>0?R.near(fu)+20+r()*46:R.far(fu)-22-r()*50,col=land.fc[m%3];if(sd<0&&fu>1050&&fu<1440)continue;for(var j=0;j<34;j++){var an=r()*6.3,rr=Math.sqrt(r()),x=fu+Math.cos(an)*rr*30,y=e+Math.sin(an)*rr*13,s=1.3+r()*1.2;c.fillStyle='rgba(16,40,18,.36)';c.beginPath();c.arc(x+1.1,y+1.3,s,0,7);c.fill();c.fillStyle=css(mix(hex(col),[70,20,60],r()*.22));c.beginPath();c.arc(x,y,s,0,7);c.fill();c.fillStyle='rgba(255,250,235,.5)';c.beginPath();c.arc(x-.4,y-.5,s*.4,0,7);c.fill()}}
      for(var n=0;n<2;n++)for(var u=-10;u<S.U+20;u+=15+r()*13){var far=!n,gapy=far?lay.bridge&&u>850:u>(lay.bridge?330:300)&&u<1010;if(lay.bridge&&u>1040&&u<1390||barAt(u,far?-1:1)>14||far&&lay.bridge&&u>226&&u<500||N(u*.012+n*30,7)<(gapy?.47:.26))continue;
      var q=13+r()*12,k=r();spots.push({u:u,v:far?R.far(u)-q*.35-r()*9:R.near(u)+q*.45+r()*9,r:q*(gapy?.85:1.25),b:k<.40?'alder':k<.72?'osier':'willow',k:r()*5|0,f:r()<.5,x:.9+r()*.3,y:.9+r()*.25})}},
    // mower stripes
    hayfield:function(){if(cover>.9||lay.bridge)return;c.save();edgePath(c,function(u){return R.far(u)-52},0,-1,0);c.clip();for(var k=0;k<11;k++){c.fillStyle=k%2?'rgba(214,236,130,.20)':'rgba(24,70,20,.13)';c.beginPath();c.moveTo(k*140-150,-20);c.lineTo(k*140-10,-20);c.lineTo(k*140+90,220);c.lineTo(k*140-50,220);c.fill()}c.restore()},
    stonewall:function(){if(lay.bridge)return;props.push({k:'wall'});var y=function(u){return R.far(u)-50-6*Math.sin(u/160)},k;for(k=0;k<1400;k+=6.6){if(k>560&&k<668)continue;var q=7+r()*5;put(c,get(['w',k%6|0,id,sn].join(),function(){return rock(8,700+(k%6|0)*11,pp,mix(stone,[190,188,178],.2),{snow:sn,moss:sn?0:.3})}),k,y(k)+(r()-.5)*17,q/8,pp,.34,3.4,4)}for(k=0;k<1400;k+=40)keep(k,y(k),19)},
    sugarhouse:function(){if(lay.bridge)return;var u=790+r()*90,k=1.45,v=farD-76-60*k;dirt(u+130,v+76,200,56,cover>.9?SN[0]:mix(soil,[150,128,88],.35),cover>.9?.5:.8);
      set(built(['sugar',sn],function(B,p){return B.sugarhouse(p*1.2,5,sn)}),u,v,.42,k);props.push({k:'sugar',u:u+120,v:v+60});for(var x=u;x<u+280;x+=44){keep(x,v+30,44);keep(x,v+70,34)}},
    // split rails laid zigzag, crossed stakes at every corner
    logfence:function(){if(lay.isle||lay.plan!=='bar')return;props.push({k:'rails'});var F=S.rng(R.seed^51),x;function P(k){return{u:k*84-20,v:R.far(k*84)-60+(k%2?12:-12)}}
      for(x=0;x<17;x++){var a=P(x),b=P(x+1);[-6.4,.3,7].forEach(function(o,n){rail(a.u-10,a.v+o+(F()-.5)*2.4,b.u+10,b.v+o+(F()-.5)*2.4,5.6+F()*1.6,5+n*3.4,F)})}
      for(x=0;x<18;x++){a=P(x);rail(a.u-11,a.v-16,a.u+9,a.v+16,4.8,14,F);rail(a.u+11,a.v-16,a.u-9,a.v+16,4.8,16,F)}
      for(var k=0;k<1400;k+=40)keep(k,R.far(k)-60,22)},
    wirefence:function(){if(lay.plank)return;props.push({k:'wire'});var y=function(u){return R.far(u)-50},k;
      [[7,1.1,'rgba(12,30,30,.20)'],[-2.6,.8,'rgba(74,76,74,.9)'],[2.6,.8,'rgba(74,76,74,.9)'],[-2.9,.35,'rgba(214,216,210,.8)']].forEach(function(q){wavy(function(u){return y(u)+q[0]},0,q[1],hex('#000000'),0);c.strokeStyle=q[2];c.stroke()});
      for(k=10;k<1400;k+=92)set(built(['post',k%5,sn],function(B,p){return B.post(p*1.6,k%5+3,sn)}),k,y(k),.4,1.9);for(k=0;k<1400;k+=40)keep(k,y(k),8);
      var path=[];for(k=-10;k<1420;k+=3)path.push([k,R.far(k)-31+Math.sin(k/70)*6]);track(path,13,cover>.9?SN[0]:mix(G[0],[158,128,88],.8))},
    // contour strips: hay, corn, oats, following the hill
    strips:function(){if(lay.plank)return;var kind=[0,1,2,3],top=farD-76,k,y,F=S.rng(R.seed^63), // corn, small grain, alfalfa, hay cut and raked
        pal={spring:[[122,92,62],[148,190,92],[142,112,78],[104,162,66]],summer:[[52,108,44],[202,186,98],[86,150,62],[156,190,88]],fall:[[196,158,88],[142,108,68],[140,162,76],[206,180,104]],winter:[[206,190,156],[232,238,244],[200,186,156],[242,246,250]]}[sea],w=Math.round(S.U*Math.min(1.5,pp)),h=Math.max(1,Math.round(top*Math.min(1.5,pp))),k0=canvas(w,h),x0=k0.getContext('2d'),im=x0.createImageData(w,h),d=im.data,wave=new Float32Array(w),i,j,B=root.Built;
      for(i=0;i<w;i++){var u=i/w*S.U;wave[i]=Math.sin(u/210+1)*17+Math.sin(u/95)*4-17}
      for(j=0;j<h;j++)for(i=0;i<w;i++){u=i/w*S.U;var v=j/h*top,q=(top+wave[i]-v)/92;if(q<0)continue;var s=q|0,f=q-s,t=kind[s%4],e=Math.min(f,1-f)*92+(N(u*.07,s*9)-.5)*6,row=f*31,n=N(u*.02+7,q*1.1+3),n2=N(u*.33+3,v*.36+9),p=pal[t],l=.86+n*.28,g=0,z=(j*w+i)*4,C;
        if(t===0){var c0=row/5.17,ph=Math.abs(c0-Math.floor(c0)-.5)*2,cl=B.hash(u*.9+B.hash(c0|0,s,3)*3|0,c0|0,s);g=smooth(.25,.85,ph+(cl-.5)*.5);l*=(.66+g*.54)*(.84+N(u*.17+(c0|0)*7,s)*.20+N(u*.5+3,v*.5+(c0|0)*7)*.22)}               // rows with dark ground between
        else if(t===1)l*=.88+N(u*.05+row*.02,row*1.5+s*7)*.24+(n2-.5)*.16+(Math.abs(row%9-4.5)<.35?-.16:0)                                              // drilled grain, sprayer tracks
        else if(t===2)l*=.80+n2*.26+B.hash(u*1.3|0,v*1.3|0,s)*.14                                                                                       // a rough low crop
        else{var wr=Math.abs(row%10.3-5.1+(N(u*.09,s*4+(row/10.3|0))-.5)*1.8);l*=wr<1.7?(row%10.3<5.1?.92:1.24)+(n2-.5)*.3:.94+(n2-.5)*.16;if(row%10.3>6.7&&row%10.3<7.6)l*=.82} // windrows and their shadows
        C=[p[0]*l,p[1]*l,p[2]*l];if(win)C=mix(C,t%2?[236,242,248]:C,.5);
        if(e<7)C=mix(win?[190,196,196]:mix(G[0],G[1],n2),C,smooth(3,7,e)); // a grass edge between strips
        d[z]=C[0];d[z+1]=C[1];d[z+2]=C[2];d[z+3]=255*(s?1:smooth(0,1.6,row+(n2-.5)*2))}
      x0.putImageData(im,0,0);c.drawImage(k0,0,0,S.U,top);free(k0);
      for(k=0;k<1400;k+=46)for(y=0;y<farD-90;y+=46)if(r()<.94)keep(k,y,24)},
    bales:function(){if(lay.trestle)return;for(var k=0;k<7;k++){var u=70+k*196+r()*70,v=46+r()*Math.max(10,farD-170);if(k===3)v=R.near(u)+84+r()*20;var a=(k%6)*.52+.2;dirt(u,v,64,52,[206,180,112],win?.25:.42);
      set(built(['bale',k%6,sea],function(B,p){return B.bale(p*1.9,30+k%6,a,cover>.4&&win?1:0,win?[178,154,106]:[210,176,104])}),u,v,.42,2.7);props.push({k:'bale',u:u,v:v});keep(u,v,58)}},
    // the bluff across the creek: a steep wooded slope, broken by gray ledges
    hillside:function(){var k,j,u,v,G1=c.createLinearGradient(0,0,0,farD-30);G1.addColorStop(0,'rgba(12,22,12,.55)');G1.addColorStop(.7,'rgba(12,22,12,.25)');G1.addColorStop(1,'rgba(12,22,12,0)');c.save();edgePath(c,R.far,34,-1,3);c.clip();c.fillStyle=G1;c.fillRect(0,0,S.U,farD+20);c.restore();
      for(k=0;k<3;k++){var y0=farD-66-k*46,off=r()*200;for(j=0;j<5;j++){var a=off+j*300-90,len=90+r()*120;ledge(a,y0+Math.sin(a/130+k)*12,len)}}
      for(k=0;k<9;k++){u=r()*S.U;shoreRock(u,R.far(u)-26-r()*30,7+r()*13)}},
    cress:function(){for(var k=0;k<58;k++){var u=r()*S.U,up=r()<.62;if(N(u*.014+3,up?2:8)<.47)continue;for(var q=0;q<9;q++)cressAt(u+(r()-.5)*34,up?R.far(u)+r()*11:R.near(u)-r()*8)}}};
    // grass in clumps along both edges, leaning out so the tips trail in the current. lo and more: how long the blades are
    // a few blades of long grass
    function tuft(x,y,F,k){for(var j=0;j<6;j++){var a=(F()-.5)*2.2,l=(7+F()*9)*(k||1),u=x+(F()-.5)*7,v=y+(F()-.5)*4;c.strokeStyle=css(win?mix([176,150,98],[222,204,160],F()):mix(mix(lush,G[0],.4),mix(G[2],[214,212,130],.3),F()),.9);c.lineWidth=.6+F()*.6;c.beginPath();c.moveTo(u,v);c.quadraticCurveTo(u+Math.cos(a)*l*.5,v+Math.sin(a)*l*.4-1,u+Math.cos(a)*l,v+Math.sin(a)*l*.8);c.stroke()}}
    /* A whole tree lying out over the water, roots at u, v. Cedar throws flat ferny sprays off both sides of the trunk. dead: what's left has gone rust brown */
    function fallen(u,v,an,len,dead,F){var B=[],P=[],i,j,k,ca=Math.cos(an),sa=Math.sin(an),n=dead?17:25,pal=dead?[[70,48,34],[118,80,54],[164,120,82]]:win?[[34,46,30],[70,82,46],[118,124,76]]:[[22,44,28],[48,80,42],[104,128,70]];
      rootwad(u-ca*4,v-sa*4,an+3.14,34,F);log(u+ca*len*.48,v+sa*len*.48,an,len,dead?9:11,0);props[props.length-1].fol=dead?2:1;
      for(i=0;i<n;i++){var f=.20+.78*(i+F()*.9)/n,sd=F()<.12?(F()<.5?1:-1):i%2?1:-1,L=(dead?.22:.34)*len*Math.pow(1-f,.6)*(.45+F()*.85)+9,a=an+sd*(1.25-.5*f)+(F()-.5)*.45,x=u+ca*len*f,y=v+sa*len*f,pts=[[x,y]],bare=F()<(dead?.45:.14),sag=(F()-.45)*.12;
        for(j=1;j<7;j++){a-=sd*(.05+sag)+(F()-.5)*.2;x+=Math.cos(a)*L/6;y+=Math.sin(a)*L/6;pts.push([x,y]);if(!bare&&j>1&&F()<.86)for(k=-1;k<2;k+=2){if(F()<.18)continue;P.push([x,y,a+k*(.55+F()*.35),L*.30*(1-j*.09)*(.5+F()*.7)+3,i])}}if(!bare)P.push([x,y,a,8+F()*8,i]);B.push(pts)}
      // everything above the water goes on its own sheet, so the river can be kept from running over it
      var c0=c,z=Math.min(pp,2),X0=Math.min(u,u+ca*len)-110,Y0=Math.min(v,v+sa*len)-110,w0=Math.abs(ca)*len+220,h0=Math.abs(sa)*len+220,top=canvas(w0*z,h0*z),t0=top.getContext('2d');t0.setTransform(z,0,0,z,-X0*z,-Y0*z);
      c.lineCap=t0.lineCap='round';c.strokeStyle='rgba(8,20,14,.12)';P.forEach(function(q){c.lineWidth=8;c.beginPath();c.moveTo(q[0]+8,q[1]+10);c.lineTo(q[0]+8+Math.cos(q[2])*q[3],q[1]+10+Math.sin(q[2])*q[3]);c.stroke()});c=t0;
      B.forEach(function(p){[['#33291e',2.6,.5],[dead?'#9a8b78':'#6b5743',1.5,0]].forEach(function(z){c.strokeStyle=z[0];c.lineWidth=z[1];c.beginPath();p.forEach(function(q,i){c[i?'lineTo':'moveTo'](q[0]+z[2],q[1]+z[2])});c.stroke()})});
      // one bough at a time, tip boughs first, so each lies over the next with its own dark underside
      for(i=n-1;i>=0;i--){var tint=F();[[2.5,0,1.1,.95],[1.7,1,.95,.92],[.95,2,.8,.8]].forEach(function(z,ly){P.forEach(function(q){if(q[4]!==i)return;var m=Math.max(2,q[3]/3.6|0),s,k;for(s=0;s<=m;s++)for(k=-1;k<2;k+=2){if(dead&&F()<.5||ly===2&&F()<.42)continue;var t=s/m,x=q[0]+Math.cos(q[2])*q[3]*t-ly*.5,y=q[1]+Math.sin(q[2])*q[3]*t-ly*.7,a=q[2]+k*(.5+F()*.4),l=(5.6-t*2.8)*z[2]*(.6+F()*.7);
        c.strokeStyle=css(mix(mix(pal[z[1]],pal[Math.max(0,z[1]-1)],F()*.6),dead?[146,120,92]:[112,96,52],tint*(dead?.5:.24)),z[3]);c.lineWidth=z[0]*(.8+F()*.4);c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()}})})}
      if(sn)P.forEach(function(q){for(var t=0;t<1;t+=.16)if(F()<.55){c.fillStyle='rgba(240,246,252,'+(.55+F()*.4).toFixed(2)+')';blob(q[0]+Math.cos(q[2])*q[3]*t+(F()-.5)*4-1,q[1]+Math.sin(q[2])*q[3]*t+(F()-.5)*4-1.5,.9+F()*1.9,.8+F()*1.3,q[0]+t)}});
      c=c0;c.drawImage(top,X0,Y0,w0,h0);if(solid)solid.drawImage(top,X0,Y0,w0,h0);free(top)}
    function clumps(F,n,lo,more){var k,j,u,v,sd;
      for(k=0;k<n;k++){u=F()*S.U;sd=k%2?-1:1;if(N(u*.017+sd*20,6)<.40||sinter&&sd<0&&u>sinter[0]&&u<sinter[1]||stones.some(function(p){return p.r>28&&Math.abs(p.u-u)<p.r}))continue;v=(sd<0?R.far(u):R.near(u))+sd*(4+F()*4+barAt(u,sd));c.fillStyle='rgba(10,26,20,.22)';c.beginPath();c.ellipse(u+3,v-sd*4+3,9,5,0,0,7);c.fill();
        for(j=0;j<17;j++){var a=(sd<0?1.57:-1.57)+(F()-.5)*2.7,l=lo+F()*more;c.strokeStyle=css(cover>.4&&win?mix([176,150,98],[232,214,170],F()):mix(mix(G[0],lush,.35),mix(G[2],dry,.3),F()),.92);c.lineWidth=.7+F()*.5;c.beginPath();c.moveTo(u+(F()-.5)*7,v+(F()-.5)*4);c.quadraticCurveTo(u+Math.cos(a)*l*.6,v+Math.sin(a)*l*.35,u+Math.cos(a)*l+3,v+Math.sin(a)*l*.9);c.stroke()}}}
    // a crossing seen from above. What's over the water is lifted off, so trout and line go underneath. T: [u of its middle, half its width], make: which one (built.js)
    function crossing(T,make){var low=make==='slab'?.42:1,k,q,x0=T[0],a=R.far(x0)-6,b=R.near(x0)+6,e=built([make,a|0,b|0,sn],function(B,p){return B[make](Math.min(p,2),11,S.V+30,T[1],a+15,b+15,sn)}),z=Math.min(pp,2),w=T[1]*2+120,L=x0-T[1]-34,o=canvas(w*z,(b-a+70)*z),g=o.getContext('2d');
        c.globalAlpha=.34;c.drawImage(e.sh,x0+e.x+5,-15+e.y+5,e.w,e.h);c.globalAlpha=1;c.drawImage(e.s,x0+e.x,-15+e.y,e.w,e.h);
        for(q=-10;q<S.V+20;q+=30)for(k=-(T[1]/62|0);k<=(T[1]/62|0);k++)keep(x0+k*62,q,40);
        g.setTransform(z,0,0,z,-L*z,-(a-4)*z);g.save();g.beginPath();g.rect(L,a,w,b-a);g.clip();g.globalAlpha=.40;g.drawImage(e.sh,x0+e.x+24*low,-15+e.y+20*low,e.w,e.h);g.globalAlpha=1;g.drawImage(e.s,x0+e.x,-15+e.y,e.w,e.h);g.restore();
        over={c:o,u:L,v:a-4,w:w,h:b-a+70,u0:x0-T[1],u1:x0+T[1]}}
    // the same grass back from the water, waist deep and combed over by the wind
    function sward(F,n){if(cover>.9)return;for(var k=0;k<n;k++){var sd=F()<.6?-1:1,u=F()*S.U,v=sd<0?R.far(u)-16-barAt(u,-1)-F()*farD:R.near(u)+16+barAt(u,1)+F()*90,g=N(u*.02+31,v*.03+31);if(lay&&lay.lane&&sd>0&&v>lay.lane(u)-36||v<-14||F()>g*1.7||stones.some(function(p){return Math.hypot(p.u-u,p.v-v)<p.r+8}))continue;
      if(sinter&&sd<0&&u>sinter[0]&&u<sinter[1]||cliff&&sd<0&&u>cliff[0]-10||lay&&Math.abs(u-lay.path)<18&&sd>0||lay.plank&&Math.abs(u-lay.plank[0])<26||lay.road&&u<lay.road[0]+lay.road[1]+40||lay.riprap&&sd>0&&u<lay.riprap[1])continue;
      c.strokeStyle='rgba(12,34,16,.22)';c.lineWidth=2.6;c.beginPath();c.moveTo(u,v+1.5);c.lineTo(u+8,v+4);c.stroke();
      for(var j=0;j<7;j++){var l=7+F()*8,a=-.2+(F()-.5)*1.5+(g-.5)*2,x=u+(F()-.5)*6,y=v+(F()-.5)*5;c.strokeStyle=css(mix(mix(G[0],lush,.3),mix(G[2],[236,226,160],.3),F()),.8);c.lineWidth=.6+F()*.5;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a)*l*.5,y+Math.sin(a)*l*.5-1.5,x+Math.cos(a)*l,y+Math.sin(a)*l+1);c.stroke()}}}
    function sunflowers(F,n){var k,j,u,v,sd;
      for(k=0;k<n;k++){sd=k%3?1:-1;u=F()*S.U;if(sd>0&&Math.abs(u-lay.path)<40)continue;v=sd>0?R.near(u)+30+barAt(u,1)+F()*44:R.far(u)-26-F()*60;if(stones.some(function(p){return Math.hypot(p.u-u,p.v-v)<p.r+24}))continue;
        for(j=0;j<11;j++){var x=u+(F()-.5)*52,y=v+(F()-.5)*24,s=2.5+F()*1.5,i,t0=F()*6;c.fillStyle='rgba(16,34,14,.32)';c.beginPath();c.arc(x+2.4,y+2.8,s*1.1,0,7);c.fill();c.fillStyle=css(mix([52,92,36],[120,150,62],F()));for(i=0;i<3;i++){c.beginPath();c.ellipse(x+Math.cos(t0+i*2)*s*1.3,y+Math.sin(t0+i*2)*s*1.3,s*.9,s*.5,t0+i*2,0,7);c.fill()}
          c.fillStyle=j%3?'#f3c21c':'#e2a512';c.beginPath();for(i=0;i<11;i++){var b=t0+i*.571;c.moveTo(x,y);c.lineTo(x+Math.cos(b-.22)*s*.8,y+Math.sin(b-.22)*s*.8);c.lineTo(x+Math.cos(b)*s*1.35,y+Math.sin(b)*s*1.35);c.lineTo(x+Math.cos(b+.22)*s*.8,y+Math.sin(b+.22)*s*.8)}c.fill();c.fillStyle='#3a2212';c.beginPath();c.arc(x,y,s*.42,0,7);c.fill()}}}
    // flowers in drifts, n of them, many to a drift. fn draws one
    function drifts(F,n,many,fn){for(var k=0;k<n;k++){var sd=k%3?1:-1,u=F()*S.U,v=sd>0?R.near(u)+26+barAt(u,1)+F()*52:R.far(u)-24-F()*Math.max(20,farD-70);if(sd>0&&(Math.abs(u-lay.path)<36||lay.lane&&v>lay.lane(u)-54)||cliff&&sd<0&&u>cliff[0]-20||lay.plank&&Math.abs(u-lay.plank[0])<54||(lay.trestle||lay.road)&&Math.abs(u-(lay.trestle||lay.road)[0])<(lay.trestle||lay.road)[1]+56||stones.some(function(p){return Math.hypot(p.u-u,p.v-v)<p.r+22}))continue;
      for(var j=0;j<many;j++)fn(u+(F()+F()-1)*40,v+(F()+F()-1)*20,F)}}
    function dot(x,y,q,col){c.fillStyle=col;c.beginPath();c.arc(x,y,q,0,7);c.fill()}
    function goldenrod(x,y,F){var a=F()*6.3,q;dot(x+2.4,y+2.8,3.4,'rgba(16,34,14,.3)');dot(x,y,3,'#5d7a2e');for(q=0;q<11;q++){var t=F(),b=a+(F()-.5)*1.5;dot(x+Math.cos(b)*t*5.4,y+Math.sin(b)*t*5.4,.75+F()*.6,q%3?'#e6b21e':'#f6d356')}}
    function thistle(x,y,F){var q,a=F()*6.3;dot(x+2.4,y+2.8,3.6,'rgba(16,34,14,.32)');c.strokeStyle='#5f7d4a';c.lineWidth=1.1;c.beginPath();for(q=0;q<8;q++){var b=a+q*.785;c.moveTo(x,y);c.lineTo(x+Math.cos(b)*5,y+Math.sin(b)*5)}c.stroke();dot(x,y,2.5,'#8d2f78');dot(x-.3,y-.4,1.7,'#c552a6');dot(x-.6,y-.8,.7,'#eba6d8')}
    function columbine(x,y,F){var q,a=F()*6.3;dot(x+2,y+2.3,3.2,'rgba(16,34,14,.3)');c.fillStyle='#5a63c4';c.beginPath();for(q=0;q<5;q++){var b=a+q*1.257;c.moveTo(x,y);c.ellipse(x+Math.cos(b)*2.3,y+Math.sin(b)*2.3,2,1,b,0,7)}c.fill();dot(x,y,1.9,'#f4f3f7');dot(x,y,.8,'#f0c63a')}
    function paintbrush(x,y,F){var q,a=F()*6.3;dot(x+1.8,y+2,2.6,'rgba(16,34,14,.3)');c.strokeStyle='#d8412a';c.lineWidth=1.1;c.beginPath();for(q=0;q<7;q++){var b=a+q*.9;c.moveTo(x,y);c.lineTo(x+Math.cos(b)*2.8,y+Math.sin(b)*2.8)}c.stroke();dot(x,y,1,'#f59a4c')}
    // willows along the water. W: [side, from, to]
    function thicket(W,F){W.forEach(function(w){var u,q;for(u=w[1];u<w[2];u+=13+F()*13){if(N(u*.013+w[0]*9,4)<.36)continue;q=15+F()*13;var side=w[0],fn=side<0?R.far:R.near;spots.push({u:u,v:fn(u)+side*(barAt(u,side)*.8+6+q*.3+F()*16),r:q,b:'willow',k:F()*5|0,f:F()<.5,x:.9+F()*.3,y:.9+F()*.25})}})}
    // L: [side, u, how far back its middle is, radius, form]. A skirt of broken pieces first, then the great thing itself
    function giants(L,tone,F,moss,warm){L.slice().sort(function(a,b){return b[2]-a[2]}).forEach(function(p,i){var q,rad=p[3],u=p[1],v=p[0]<0?R.far(u)-p[2]:R.near(u)+p[2],fine=Math.min(pp,1.5,210/rad),sd=900+(u|0)%97+i*13,col=tone[(sd+i)%tone.length];
      for(q=0;q<4;q++){var a=F()*6.3,rr=7+F()*rad*.20;shoreRock(u+Math.cos(a)*rad*1.02,v+Math.sin(a)*rad*.86,rr,mix(col,stone,.4),moss)}
      put(c,get(['giant',id,sd,Math.round(rad),sn,fine.toFixed(2)].join(),function(){return rock(rad,sd,fine,col,{form:p[4]||(i%5===4?'block':'round'),long:p[4]==='slab',snow:sn,moss:moss,warm:warm,big:1})}),u,v,1,fine,.5,rad*.30,rad*.26);
      stones.push({u:u,v:v,r:rad*.9,c:col,slab:p[4]==='slab'});keep(u,v,rad*.86)})}
    // a bleached trunk lying on dry ground
    function deadfall(u,v,a,l,w,k){var dx=Math.cos(a)*l*.5,dy=Math.sin(a)*l*.5,q,e=get(['fell',id,k,R.seed,sn,pp.toFixed(2)].join(),function(){return root.Nature.log(l,w,a,R.seed%997+k*31,pp,{dry:1,snow:sn,wood:[250,242,228],bark:[214,204,188]})});put(c,e,u,v,1,pp,.4,5,5);for(q=-3;q<4;q++)keep(u+dx*q*.32,v+dy*q*.32,13)}
    // a dead tree let go by the bank: silver roots reaching out over the water, thinning and forking. an: which way, l: how far
    function rootwad(x,y,an,l,F){var B=[],k;function grow(x,y,a,l,w,d){var P=[[x,y]],n=7,i;for(i=1;i<=n;i++){a+=(F()-.5)*.42;x+=Math.cos(a)*l/n;y+=Math.sin(a)*l/n;P.push([x,y]);if(d&&i>1&&F()<.42)grow(x,y,a+(F()<.5?-1:1)*(.5+F()*.6),l*(.34+F()*.3),w*(1-i/n*.6)*.6,d-1)}B.push([P,w])}
      for(k=0;k<5;k++)grow(x+(k-2)*5,y-3,an+(k-2)*.24,l*(k===2?1:.4+F()*.35),k===2?7.5:3+F()*2,2);
      function all(ox,oy,f,g){B.forEach(function(b){var P=b[0],n=P.length;for(var i=1;i<n;i++){c.strokeStyle=f;c.lineWidth=Math.max(.5,b[1]*(1-.78*(i-1)/(n-1))*g);c.beginPath();c.moveTo(P[i-1][0]+ox,P[i-1][1]+oy);c.lineTo(P[i][0]+ox,P[i][1]+oy);c.stroke()}})}
      c.lineCap='round';all(5,7,'rgba(6,22,24,.26)',1.1);all(.5,.8,'#4b4238',1.14);all(0,0,'#97897a',.86);all(-.7,-.9,'#cfc5b5',.36);if(sn)all(-.4,-1,'#f2f6fa',.42)}
    // the outside of a bend, where the current has eaten the dirt out from under the grass: deep shade, a lip of sod hanging over it, and pieces that have let go
    function undercut(a,b,F){var u,k,q,sod=cover>.9?SN[1]:mix(lush,G[0],.3),w=function(u){return smooth(a,a+90,u)*(1-smooth(b-90,b,u))},lip=function(u){return R.far(u)+(3+N(u*.045+7,3)*9+Math.max(0,N(u*.02+50,9)-.55)*34)*w(u)};
      [[20,.20],[13,.26],[7,.34]].forEach(function(s){c.fillStyle='rgba(4,20,20,'+s[1]+')';c.beginPath();c.moveTo(a,R.far(a)-3);for(u=a;u<=b;u+=6)c.lineTo(u,lip(u)+s[0]*w(u));for(u=b;u>=a;u-=6)c.lineTo(u,R.far(u)-3);c.fill()});
      function turf(P,x,y,rx,ry){c.save();P();c.fillStyle='#4a3520';c.fill();c.translate(-.6,-2.2);P();c.fillStyle=css(sod);c.fill();c.clip();for(k=0;k<rx*ry*.10;k++){var gx=x+(F()*2-1)*rx,gy=(rx>40?R.far(gx)-14+(F()*2-1)*ry:y+(F()*2-1)*ry),l=3+F()*4;c.strokeStyle=css(cover>.9?mix(SN[1],SN[2],F()):mix(mix(lush,G[0],.5),mix(lush,[214,214,130],.5),F()),.85);c.lineWidth=.8;c.beginPath();c.moveTo(gx,gy);c.quadraticCurveTo(gx+(F()-.5)*2,gy+l*.5,gx+(F()-.35)*4,gy+l);c.stroke()}c.restore()}
      // the grass above it is the greenest there is, and it thins out into the meadow
      for(u=a-30;u<b+30;u+=13){var gw=w(clamp(u,a+40,b-40));dirt(u,R.far(u)-22-F()*16,26+F()*16,13+F()*12*gw,mix(sod,G[1],.15+F()*.3),.85)}
      turf(function(){c.beginPath();c.moveTo(a,R.far(a)+1);for(u=a;u<=b;u+=5)c.lineTo(u,lip(u));for(u=b;u>=a;u-=5)c.lineTo(u,R.far(u)+1-(11+N(u*.06+3,5)*24)*w(u));c.closePath()},(a+b)/2,R.far((a+b)/2)-4,(b-a)/2,30);
      // bunchgrass and a few flowers along the lip
      for(k=0;k<230;k++){u=a+20+F()*(b-a-40);var ty=R.far(u)+4-F()*F()*52,bl=cover>.9?SN[2]:mix(mix(lush,G[0],F()*.7),[222,220,140],F()*.45);if(cover<.9&&!win&&!fallTime()&&k%9===0){c.fillStyle=land.fc[k%5];c.beginPath();c.arc(u,ty,1.5,0,7);c.fill();continue}c.strokeStyle=css(bl,.9);c.lineWidth=.9;c.beginPath();for(q=0;q<6;q++){var le=(F()-.5)*9;c.moveTo(u+(F()-.5)*3,ty);c.quadraticCurveTo(u+le*.3,ty-4,u+le,ty-4-F()*5)}c.stroke()}
      function fallTime(){return sea==='fall'}
      for(var lumps=clamp((b-a-60)/75|0,1,6),q=0;q<lumps;q++){u=a+50+(q+.2+F()*.6)*(b-a-100)/lumps;var x=u,y=R.far(u)+17+F()*7,rx=7+F()*7,ry=4.5+F()*3,s=F()*9;c.fillStyle='rgba(4,20,20,.3)';blob(x+3,y+4,rx+2,ry+2,s);turf(function(){blobPath(x,y,rx,ry,s)},x,y,rx,ry);
        // a lump of bank that slid in with its grass still growing: shaggy all over, hanging off the edges
        for(var z=0;z<16;z++){var za=F()*6.3,zr=Math.sqrt(F());tuft(x+Math.cos(za)*rx*zr,y+Math.sin(za)*ry*zr-1,F,.35+F()*.25)}}}
    function ledge(u0,y0,len){var h=S.hash('ledge'+Math.round(u0)+R.seed),n=2+h%2;dirt(u0+len/2,y0+4,len*.55,20,mix(soil,[60,52,36],.4),.55);
      set(built(['ledge',Math.round(u0),R.seed,sea],function(B,p){return B.strata(p,h,len,n*8.5,n,mix(stone,[190,184,166],.4),{sn:sn,moss:.85,green:win?[112,108,70]:mix(G[0],G[1],.7),drop:6,line:function(x){return Math.sin(x/len*5+u0)*5}})}),u0,y0-n*6);for(var k=0;k<len/26;k++)keep(u0+k*26+10,y0,9)}
    // a split rail or pole: round, tapered, silvered by weather, up off the ground by h
    function rail(x0,y0,x1,y1,w,h,F){var dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l,k,t,s=(nx*LX+ny*LY)>0?1:-1,tn=.82+F()*.34,wood=[158*tn,143*tn,120*tn],w2=w*(.72+F()*.2);nx*=s;ny*=s;c.lineCap='butt';
      function body(a,b,col,ox,oy){c.fillStyle=col;c.beginPath();c.moveTo(x0+nx*w*a+ox,y0+ny*w*a+oy);c.lineTo(x1+nx*w2*a+ox,y1+ny*w2*a+oy);c.lineTo(x1+nx*w2*b+ox,y1+ny*w2*b+oy);c.lineTo(x0+nx*w*b+ox,y0+ny*w*b+oy);c.fill()} // a and b: across the rail, the lit side is positive
      body(-.5,.5,'rgba(10,28,28,.30)',h*.55+.8,h*.6+.8);body(-.5,.5,css(mix(wood,[44,36,30],.62)),0,0);body(-.24,.5,css(mix(wood,[70,58,46],.26)),0,0);body(.02,.46,css(wood),0,0);body(.2,.4,css(mix(wood,[255,246,224],.42)),0,0);
      for(k=0;k<7;k++){t=F()*.8;var q=F()*.8-.4,z=t+.06+F()*.14;c.strokeStyle=css([52,42,34],.35+F()*.25);c.lineWidth=.35;ln(x0+dx*t+nx*w*q,y0+dy*t+ny*w*q,x0+dx*z+nx*w*q,y0+dy*z+ny*w*q)}
      if(sn){c.strokeStyle='#f3f7fa';c.lineWidth=w*.52;c.lineCap='round';for(t=.02;t<.96;t+=z){z=.10+F()*.2;if(F()<.84)ln(x0+dx*t+nx*w*.14,y0+dy*t+ny*w*.14,x0+dx*Math.min(.98,t+z*.92)+nx*w*.14,y0+dy*Math.min(.98,t+z*.92)+ny*w*.14)}}}
    function ln(a,b,x,y){c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()}
    function blob(x,y,a,b,s){blobPath(x,y,a,b,s);c.fill()}
    function blobPath(x,y,a,b,s){c.beginPath();for(var k=0;k<=20;k++){var t=k/20*6.283,q=1+Math.sin(t*3+s)*.16+Math.sin(t*5+s*2)*.08;k?c.lineTo(x+Math.cos(t)*a*q,y+Math.sin(t)*b*q):c.moveTo(x+Math.cos(t)*a*q,y+Math.sin(t)*b*q)}}
    function cressAt(x,y){if(r()<.62)return;var k=r()*6|0;put(c,get(['cress',k,sn,win,pp.toFixed(2)].join(),function(){return crown(6,S.hash('cress'+k),pp,win?['#24401f','#4f7a38','#86a65a']:['#235a22','#4d9636','#98cc5e'],{m:3,reach:.5,sz:.46,cl:.24,open:.1})}),x,y,.45+r()*.75,pp,.25,1,1.2,r()<.5,.8+r()*.4,.8+r()*.4)}
  }
  if(a.all&&over)c.drawImage(over.c,over.u,over.v,over.w,over.h);
  return{solid:endSolid(),logs:logs,tips:tips,wall:wall||(lay&&(lay.trestle||lay.road)?(lay.trestle||lay.road)[0]+(lay.trestle||lay.road)[1]+40:0)||(cliff&&cliff[0]<200?cliff[1]:0),wallR:cliff&&cliff[0]>200?cliff[0]+20:lay&&lay.bridge?lay.bridge[0]-34:0,over:over,hue:hue,vents:vents,sunny:sunny,dipper:dipper,frogs:frogs,fence:fence,trees:spots.filter(function(p){return p.kind}).map(function(p){return{u:p.u,v:p.v,r:p.r,kind:p.kind,k:p.k,f:p.f}}),bushes:spots.filter(function(p){return p.b&&p.r>11}).map(function(p){return{u:p.u,v:p.v,r:p.r,b:p.b,k:p.k,f:p.f}}),blocks:spots.filter(function(p){return p.skip&&p.r>15}).map(function(p){return{u:p.u,v:p.v,r:p.r*.8}}).concat(stones),stones:stones,cliff:cliff,props:props}}

/* ---------- Lane Spring ----------
   A channel that hooks back on itself can't use the two-bank painter, so it gets its own. Everything is placed by R.bank (how far inside the
   water a point is) and R.at (how far along the channel, and how far across). */
function paintHook(c,a){
  while(keys.length>130){var old=cache[keys[0]];free(old.s);free(old.sh);delete cache[keys.shift()]}
  var R=a.river,sea=a.season,land=LANDS.lane,pp=clamp(a.pp,.8,2.4),win=sea==='winter',r=S.rng(R.seed^77),N=root.Fish.noise(R.seed+21),G=land.g[sea].map(hex),SN=SNOW.map(hex),Q={},P=R.path,n=P.length,i,j,k,u,v,trees=[],sn=win?1:0;
  function creek(u,v){return R.creek(u)-v}
  function dry(u,v){return Math.min(-R.bank(u,v),-creek(u,v))} // how far from any water
  function side(p,s,off){var h=(s<0?p.hl:p.hr)+off;return[p.u-s*p.tv*h,p.v+s*p.tu*h]} // a point on (or off) a bank. s: -1 left, 1 right
  function outline(off,wild){c.beginPath();var q,i;function o1(i,s){return wild?off*(.1+1.9*smooth(.25,.8,N(i*.45+s*7+9,s*5+3))):off}for(i=0;i<n;i++){q=side(P[i],-1,o1(i,-1));i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])}for(i=n-1;i>=0;i--){q=side(P[i],1,o1(i,1));c.lineTo(q[0],q[1])}var a=P[0],w=Math.atan2(-a.tv,-a.tu);c.arc(a.u,a.v,a.h+off,w-1.5,w+1.5);c.closePath()}
  function shore(off){c.beginPath();c.moveTo(-20,-20);for(var u=-20;u<=S.U+20;u+=7)c.lineTo(u,R.creek(u)+off+Math.sin(u/13)*1.2+Math.sin(u/5.3)*.8);c.lineTo(S.U+20,-20);c.closePath()}
  function rr(m,q){return m+r()*(q-m)}

  /* Ground: snow over leaf litter in winter, forest floor the rest of the year, bare and brown right along the banks */
  var soil=[74,56,36],lit=sea==='fall'?[150,98,44]:[112,84,52],gr=noiseImage(1050,450,function(u,v,o){
    var n1=N(u*.016+40,v*.022+40)*.6+N(u*.06+7,v*.07+7)*.4,n2=N(u*.13+3+v*.05,v*.15+3-u*.04)*.6+N(u*.33+9,v*.33+7)*.4,t=n1*.8+n2*.3-.05,q=t<.5?mix(G[0],G[1],smooth(.05,.5,t)):mix(G[1],G[2],smooth(.5,.95,t)),d=dry(u,v),k;
    if(!win)q=mix(q,lit,.45*smooth(.5,.75,N(u*.05+20,v*.05+11)));
    q=mix(q,mix(soil,lit,n2),smooth(20,3,d+(n1-.5)*22)*(win?.9:.6));
    if(win){var wh=smooth(3,13,d+(n1-.5)*20+(n2-.5)*8)*(1-.75*smooth(.62,.82,N(u*.03+70,v*.036+33)*.6+N(u*.09+11,v*.1+3)*.25+n2*.15)),gx=N(u*.026+40.5,v*.036+40.5)-N(u*.026+40,v*.036+40),li=.62+gx*2.4+(n2-.5)*.10,w=li<.6?mix(SN[0],SN[1],smooth(.1,.6,li)):mix(SN[1],SN[2],smooth(.6,.9,li));q=mix(q,w,wh)}
    for(k=0;k<3;k++)o[k]=q[k]*(1+(n2-.5)*(win?.09:.22))});c.drawImage(gr,0,0,S.U,S.V);free(gr);

  /* Trail from the picnic ground, tables, and the stone patio over the bend */
  var tp=[];[[[92,S.V+20],[130,560],[62,520],[46,430]],[[46,430],[32,350],[86,280],[72,180]],[[72,180],[62,150],[40,130],[-20,128]]].forEach(function(b){for(var k=0;k<90;k++){var t=k/90,q=1-t;tp.push([0,1].map(function(i){return q*q*q*b[0][i]+3*q*q*t*b[1][i]+3*q*t*t*b[2][i]+t*t*t*b[3][i]}))}});
  footpath(c,N,tp,30,win?[206,214,222]:[166,146,110],r);
  if(win)for(k=0;k<tp.length;k+=7){c.fillStyle='rgba(112,124,138,.55)';c.beginPath();c.ellipse(tp[k][0]+(k%2?4.6:-4.6),tp[k][1],2.6,5,0,0,7);c.fill()} // boot prints
  [[158,196,.15]].forEach(function(q,i){wornGround(c,N,q[0],q[1],66,58,win?[176,164,142]:soil,.5);setDown(c,builtAt(pp,['table',i,sn],function(B,p){return B.table(p*1.9,5+i,q[2],sn)}),q[0],q[1],.4,2.8)});
  // the stone patio
  setDown(c,builtAt(pp,['patio',sn],function(B,p){return B.flags(p*1.3,5,42,function(x,y){var a=x*.878+y*.479,b=-x*.479+y*.878;return Math.min(30-Math.abs(a)-b*b*.004,29-Math.abs(b)-a*a*.004)},sn)}),150,556,.4,1.5);

  /* The Little Piney, running off the top: deep and dark upstream, tan and shallow below, with a gravel edge */
  c.fillStyle='rgba(46,32,18,.55)';shore(9);c.fill();var pg=c.createLinearGradient(0,0,S.U,0);pg.addColorStop(0,'#6b563a');pg.addColorStop(.3,'#a98a5a');pg.addColorStop(.42,'#b89a68');pg.addColorStop(.6,'#8a6f48');pg.addColorStop(1,'#a08458');c.fillStyle=pg;shore(5);c.fill();
  var green=win?[92,134,34]:sea==='fall'?[96,136,40]:[78,132,38],lime=win?[138,186,48]:sea==='fall'?[142,182,58]:[128,190,62],lush=win?0:sea==='fall'?.25:.6;
  c.save();shore(0);c.clip();var cw=noiseImage(700,300,function(u,v,o){if(v>125)return;var d=creek(u,v),n1=N(u*.008+3,v*.03+2),n2=N(u*.05+5,v*.12+5),x=u/S.U+(n1-.5)*.5,z=clamp(d/34+(n1-.5)*.8,0,2),dp=mix([24,50,64],[52,62,50],smooth(.2,.75,x)),md=mix([42,76,86],[88,84,58],smooth(.2,.75,x)),sh=[132,112,72],q=z<1?mix(sh,md,z):mix(md,dp,z-1);
    if(lush)q=mix(q,[46,80,56],lush*.35);for(var k=0;k<3;k++)o[k]=q[k]*(.92+n2*.16)});c.drawImage(cw,0,0,S.U,S.V);free(cw);c.restore();

  /* The spring's own channel: cut deep into dark dirt, steel-green in the bend, tan silt on the way out */
  function bankFill(off,col){c.fillStyle=col;outline(off,1);c.fill()}
  bankFill(9,'rgba(92,68,42,.35)');bankFill(6,'rgba(74,54,34,.6)');bankFill(3,'rgba(40,29,19,.85)');c.fillStyle='rgba(34,26,18,.6)';outline(.9);c.fill();
  function mat(len,lat,u,v){var e=Math.abs(lat),t=len/R.total;return N(u*.026+9,v*.034+5)*.46+N(u*.075+4,v*.085+8)*.32+N(u*.21+14,v*.23+2)*.22+smooth(.3,.95,e)*.15+.03-.105*smooth(.52,.72,t)+(lush?.045:0)}
  c.save();outline(0);c.clip();var wt=noiseImage(1050,450,function(u,v,o){if(R.bank(u,v)<-8)return;R.at(u,v,Q);var t=Q.len/R.total,lat=Q.lat,n1=N(Q.len*.012+3,lat*1.8+4),n2=N(Q.len*.05+u*.02,lat*4+9),g=N(u*.28+5,v*.28+5),out=smooth(.58,.72,t+(n1-.5)*.12),z=clamp((1-Math.abs(lat))*2.5+(n1-.5)*1.0,0,2),
      A0=[118,120,88],A1=[78,98,86],A2=[46,70,70],B0=[146,122,78],B1=[116,104,68],B2=[84,84,56],a=mix(A0,B0,out),b=mix(A1,B1,out),d=mix(A2,B2,out),q=z<1?mix(a,b,z):mix(b,d,z-1);
    if(lush)q=mix(q,z>1?[50,74,34]:[104,120,56],lush*(.75-out*.15));
    q=mix(q,mix(q,[70,56,36],.5),smooth(.6,.75,n2)*.5*out);
    var m=smooth(.56,.72,mat(Q.len,lat,u,v)+(g-.5)*.05);if(m>0)q=mix(q,mix(green,lime,clamp((N(u*.12+31,v*.13+17)-.3)*1.3+(g-.5)*.4,0,1)),m*(.82-.22*out));
    for(var k=0;k<3;k++)o[k]=clamp(q[k]*(.93+g*.14),0,255)});c.drawImage(wt,0,0,S.U,S.V);free(wt);
  // stones, then weed combed out by the current
  var peb=[0,1,2,3].map(function(k){return get(['hp',k,pp.toFixed(2)].join(),function(){return rock(8,900+k*7,pp,mix([150,134,98],[108,96,72],k/3),{lichen:0,long:1,form:'round'})})});
  function along(lo,hi){var L=(lo+r()*(hi-lo))*R.total,i=1;while(i<n-1&&P[i].len<L)i++;var a=P[i-1],b=P[i],f=(L-a.len)/(b.len-a.len),o={};for(var k in b)o[k]=a[k]+(b[k]-a[k])*f;return o}
  c.globalAlpha=.6;for(i=0;i<150;i++){var p=along(.5,1),s0=r()<.5?-1:1,q=side(p,s0,-rr(3,p.h*1.1));put(c,peb[i%4],q[0],q[1],rr(.18,.6),pp,0)}c.globalAlpha=1;
  var F={u:0,v:0};c.lineCap='round';for(i=0;i<(lush?150:95);i++){p=along(.03,1);s0=r()<.5?-1:1;q=side(p,s0,-rr(6,p.h*1.3));for(j=0;j<7;j++){u=q[0]+rr(-12,12);v=q[1]+rr(-8,8);c.strokeStyle=css([[96,140,40],[58,92,32],[130,168,60]][j%3],.42);c.lineWidth=rr(.9,2.3);c.beginPath();c.moveTo(u,v);for(k=0;k<5;k++){R.flow(u,v,F);var sp=Math.hypot(F.u,F.v)||1;u+=F.u/sp*rr(4,7);v+=F.v/sp*rr(4,7)+Math.sin(k*1.3+j)*.6;c.lineTo(u,v)}c.stroke()}}
  // sand boiling up where the spring rises
  [[1096,524],[1050,532],[965,518],[640,524],[360,512],[300,498],[262,472],[220,428],[206,376]].forEach(function(b,i){var w=rr(6,11),x=b[0]+rr(-8,8),y=b[1]+rr(-6,6),g=c.createRadialGradient(x,y,0,x,y,w);g.addColorStop(0,'rgba(226,226,198,.8)');g.addColorStop(.55,'rgba(176,186,152,.30)');g.addColorStop(1,'rgba(150,166,130,0)');c.fillStyle=g;c.beginPath();c.ellipse(x,y,w*1.2,w*.85,0,0,7);c.fill();for(k=0;k<9;k++){c.fillStyle='rgba(240,238,216,'+rr(.25,.6)+')';c.beginPath();c.arc(x+rr(-w,w)*.6,y+rr(-w,w)*.45,rr(.4,1.1),0,7);c.fill()}});
  // the bank's own shadow on the water, deepest under the lit side
  c.strokeStyle='rgba(10,14,12,.20)';[20,12,6].forEach(function(w){c.lineWidth=w;c.save();c.translate(1.5,2);outline(0);c.stroke();c.restore()});c.restore();
  c.save();shore(0);c.clip();c.strokeStyle='rgba(8,14,16,.14)';[18,9].forEach(function(w){c.lineWidth=w;shore(0);c.stroke()});c.restore();

  startSolid();
  /* A trickle in from below, and leaning grass and roots along the cut banks */
  c.strokeStyle='#33281b';c.lineWidth=7;c.beginPath();c.moveTo(556,S.V+10);c.quadraticCurveTo(540,588,552,566);c.stroke();c.strokeStyle='#5d6d5c';c.lineWidth=3;c.stroke();
  var tones=win?['#8f7650','#b59a68','#5d4830','#d0b888']:sea==='fall'?['#8a6428','#c0933e','#5f4420','#d8b25c']:['#3c6a26','#6f9f3e','#2c4c1e','#9cc45a'];
  function blade(x,y,l,a,col){c.strokeStyle=col;c.lineWidth=rr(.6,1.1);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a)*l*.5+rr(-1,1),y+Math.sin(a)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()}
  for(i=0;i<(win?1500:3400);i++){p=along(0,1);s0=r()<.5?-1:1;q=side(p,s0,rr(0,win?9:13));if(N(q[0]*.03+3,q[1]*.03+6)<.4)continue;blade(q[0],q[1],rr(3,7.5),Math.atan2(-s0*p.tu,s0*p.tv)+rr(-1,1)+(r()<.3?3:0),tones[r()*4|0])}
  for(i=0;i<(win?420:900);i++){u=r()*S.U;blade(u,R.creek(u)+rr(3,12),rr(3,7),rr(-2.4,-.7),tones[r()*4|0])}
  // what's on the forest floor: stems and leaves through the snow, or plain litter and green
  for(i=0;i<(win?2300:5200);i++){u=r()*S.U;v=r()*S.V;var d=dry(u,v);if(d<9)continue;if(win&&r()<.62){c.fillStyle=['rgba(112,84,54,.75)','rgba(84,62,42,.6)','rgba(150,116,74,.7)'][i%3];c.beginPath();c.ellipse(u,v,rr(.7,1.7),rr(.4,.9),r()*3,0,7);c.fill()}else if(win)blade(u,v,rr(2,6),rr(-2.3,-.8),['rgba(92,72,54,.75)','rgba(134,108,76,.7)'][i%2]);
    else if(r()<.45){c.fillStyle=sea==='fall'?['#c4481f','#dd9a2c','#8a4a1c','#e8b84a'][i%4]:['#8a6238','#a67a48','#6b4a2a','#b99058'][i%4];c.globalAlpha=.7;c.beginPath();c.ellipse(u,v,1.6,.9,r()*3,0,7);c.fill();c.globalAlpha=1}else blade(u,v,rr(3,6),rr(-2.3,-.8),tones[r()*4|0])}

  /* Watercress, small round leaves riding on the greenest edges */
  var LV=win?['#26401a','#3f661f','#608c2a','#86b03e','#a9cc66']:sea==='fall'?['#234019','#3b6026','#567f36','#769c4a','#a0bb6c']:['#214219','#3a6828','#578a3a','#7aab4e','#a9cf78'];
  function leaves(L){var W=LV.map(function(){return new Path2D()});L.forEach(function(q){var t=clamp((N(q[0]*.13+20,q[1]*.15+20)-.24)*4.2+q[2]+(r()-.5)*3,0,4)|0,z=rr(.8,1.8);W[t].moveTo(q[0]+z,q[1]);W[t].ellipse(q[0],q[1],z,z*.82,0,0,7)});c.save();c.translate(2,2.6);c.fillStyle='rgba(4,20,10,.28)';W.forEach(function(p){c.fill(p)});c.restore();W.forEach(function(p,k){c.fillStyle=LV[k];c.fill(p)})}
  var A=[],thr=win?.73:sea==='fall'?.72:.70;for(i=0;i<(win?16000:26000);i++){p=along(0,1);s0=r()<.5?-1:1;q=side(p,s0,1-Math.pow(r(),1.6)*p.h*.8);R.at(q[0],q[1],Q);if(mat(Q.len,Q.lat,q[0],q[1])>thr+(p.len/R.total>.62?.02:0))A.push([q[0],q[1],Math.abs(Q.lat)>.9?-.8:.2])}
  R.rocks.forEach(function(o){var p1=r()*6;for(i=0;i<o.r*o.r*4+50;i++){var a0=r()*6.283,d0=Math.sqrt(r())*o.r*(1+.2*Math.sin(a0*3+p1));A.push([o.u+Math.cos(a0)*d0*(Math.cos(a0)>0?1.5:1.1),o.v+Math.sin(a0)*d0*.95,.1])}});leaves(A);

  /* Deadfall */
  var tips=[],logs=[];function log(u,v,an,len,w,tip){var e=get(['hl',u|0,v|0,sn,pp.toFixed(2)].join(),function(){return root.Nature.log(len*1.12,w*.92,an,(u*7+v)|0,pp,{snow:sn,moss:sn?0:.4,water:[70,84,62],bark:[[88,68,50],[104,84,62],[72,60,50]][(u|0)%3]})});put(c,e,u,v,1,pp,.4,5,w*.6+2);if(tip){logs.push(u);tips.push({u:u+Math.cos(an)*len*.42,v:v+Math.sin(an)*len*.42,r:w+5,log:1})}}
  log(1030,R.far(1030)+2,.75,84,7.5,1);log(395,R.far(395)+4,1.1,66,6.4,1);log(760,488,.9,96,7);log(148,402,-.35,110,7.6);log(330,62,.22,140,9);log(1190,470,2.7,92,5);log(1010,440,.15,60,3.6);log(620,452,2.9,54,3.2);

  /* Trees, thick everywhere but the ground you walk, a path for the animals, and the picnic spot */
  var spots=[{u:150,v:556,r:62},{u:158,v:196,r:70}],K=land.trees;function clear(u,v,q){return spots.every(function(p){return Math.hypot(p.u-u,p.v-v)>(p.r+q)*(win?.4:.54)})}
  for(i=0;i<14000&&trees.length<(win?260:190);i++){u=r()*S.U;v=rr(-10,S.V+14);d=dry(u,v);if(d<7)continue;var big=Math.min(rr(15,win?74:64),d*(win?1.9:1.3)+3);if(big<8)continue;
    if(u>300&&v>R.far(u)-40&&v<R.far(u)&&big>13)continue; // the animals' way through
    if(u>480&&u<1020&&v>R.near(u)&&v<R.near(u)+42)continue; // yours
    if(u>480&&u<1020&&v>R.near(u)&&v<500)big=Math.min(big,(v-R.near(u))*.42);if(big<8)continue;
    if(u<110&&v>150&&Math.abs(u-58)<34)continue;if(!clear(u,v,big))continue;var z=r(),kind=r()<.05?'snag':z<K[0][1]?K[0][0]:z<K[0][1]+K[1][1]?K[1][0]:K[2][0];spots.push({u:u,v:v,r:big});trees.push({u:u,v:v,r:big,kind:kind,k:r()*VAR|0,f:r()<.5,x:rr(.88,1.12),y:rr(.88,1.12)})}
  trees.sort(function(a,b){return a.v-b.v}).forEach(function(p){var thin=win||p.kind==='snag';put(c,treeSprite(p.kind,sea,p.k,pp,0),p.u,p.v,p.r/BR,pp,win?.34:thin?.26:.42,p.r*.5,p.r*.42,p.f,p.x,p.y)});
  if(!win)for(i=0;i<220;i++){u=r()*S.U;v=r()*S.V;d=dry(u,v);var br=rr(6,15);if(d<br*.6||u>480&&u<1020&&v>R.near(u)&&v<R.near(u)+34||u>300&&v>R.far(u)-36&&v<R.far(u)-6||!clear(u,v,br))continue;put(c,bushSprite(i%3?'alder':'fern',sea,i%5,pp,0),u,v,br/BB,pp,.34,br*.34,br*.3,i%2)}
  return{solid:endSolid(),logs:logs,tips:tips,wall:300,noSwim:1,trees:trees}}

root.Scene={paint:paint,land:landOf,LANDS:LANDS,LEAF:LEAF,BUSH:BUSH,rock:rock,crown:crown,css:css,mix:mix,hex:hex};
})(this);
