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
   extras: what makes the place itself, drawn by the functions of the same name */
var SNOW=['#b7c8d8','#dbe5ee','#f5f8fb'],FLOWERS=['#f7f3e8','#f4d24a','#b48ad6','#e9707a','#7fa8e8'];
var LANDS={
  def:{dens:1,trees:[['spruce',.5],['maple',.35],['birch',.15]],bushes:[['alder',26]],dry:.1,flowers:.6,moss:.5,snow:1,
    g:{spring:['#4f7236','#7b9f4c','#a5c069'],summer:['#3f6a34','#648f45','#93b25e'],fall:['#7d6a34','#a58f48','#c9b066'],winter:['#6d6244','#93855c','#b3a477']},dryc:{spring:'#a5a763',summer:'#c0a75c',fall:'#c4a257'},rock:'#686f70',bar:'#aaa695',bed:'#8e8c70'},
  // Blue Ridge hollow: big hardwoods closing over the water, ferns, leaf litter and mossy greenstone
  rapidan:{dens:1.75,tr:[27,50],gap:40,trees:[['poplar',.45],['oak',.35],['hemlock',.2]],bushes:[['rhodo',22],['fern',46]],dry:0,flowers:.15,moss:1,snow:.36,litter:2.6,tuft:.16,land:46,
    g:{spring:['#45401f','#6a6334','#86914c'],summer:['#28381c','#41491f','#5d6a30'],fall:['#5a3417','#8c5324','#bd8038'],winter:['#4d3a28','#735840','#97795a']},rock:'#59635a',bar:'#5d5f50',barw:.8,bed:'#6d6444',extras:['boulderbank']},
  // Lamar country: a wide-open valley of grass, old river loops, hardly a tree
  slough:{dens:.10,tr:[14,22],gap:78,open:1,trees:[['lodgepole',.75],['aspen',.25]],bushes:[['willow',9],['sage',8]],dry:.75,flowers:1.1,fc:['#f4d24a','#f7f3e8','#8f86dd'],reeds:1.2,moss:0,snow:1,tuft:1.5,logs:0,
    g:{spring:['#6c8a3c','#94ab54','#bcc772'],summer:['#7d8f3e','#a9ad52','#cfc373'],fall:['#a3843c','#c8a552','#e3c87e'],winter:['#a38f58','#c4ae74','#dccb98']},dryc:{spring:'#c4bb74',summer:'#dcc67c',fall:'#e2bf72'},rock:'#77736c',bar:'#6b5b41',barw:.38,bed:'#7b7a58',extras:['oxbow']},
  // Ozark river: pale gravel bars, a gray limestone bluff, blue-green spring water, sycamores leaning in
  northfork:{dens:1.05,tr:[24,40],gap:62,trees:[['sycamore',.4],['oak',.4],['cedar',.2]],bushes:[['alder',22]],dry:.12,flowers:.35,moss:.25,snow:.1,litter:.7,
    g:{spring:['#4c7030','#7a9c44','#a9c063'],summer:['#335c28','#567f38','#82a24e'],fall:['#74552a','#a37a3c','#c79c55'],winter:['#6d5c3f','#97835a','#b8a67a']},rock:'#a39d8c',bar:'#d8cba8',barw:1.1,bars:58,bed:'#b9ae88',extras:['bluff']},
  // North woods: tannin-stained water over sand, cedars swept out over the river, jack pine, a cabin dock and a long wooden river boat
  ausable:{dens:1.3,tr:[17,32],gap:48,trees:[['cedar',.5],['jackpine',.28],['birch',.22]],bushes:[['alder',16],['fern',24]],dry:.15,flowers:.2,reeds:.3,moss:.3,snow:.96,litter:1.2,tuft:.5,
    g:{spring:['#4d5a30','#747c44','#9c9a5e'],summer:['#3b4c28','#61693a','#8d8752'],fall:['#64491f','#8f6c33','#b5924f'],winter:['#5f5136','#857450','#a8966c']},rock:'#6d6a62',bar:'#cbb383',barw:.95,bed:'#8a6a36',logs:4,extras:['sweepers','dock']},
  // Upper Madison: sagebrush benches and cured grass, black boulders, big blue riffles
  madison:{dens:.10,tr:[18,30],gap:66,open:1,trees:[['cottonwood',.7],['juniper',.3]],bushes:[['sage',120],['willow',5]],dry:.95,flowers:.25,fc:['#f4d24a','#f4d24a','#e8e2cf'],moss:0,snow:.62,tuft:.8,land:26,strip:.5,
    g:{spring:['#7c8350','#a3a268','#c4bb86'],summer:['#8f8353','#b8a26a','#d6c08c'],fall:['#95794a','#bd9a60','#dcbd86'],winter:['#8f7b55','#b49d72','#cfba90']},dryc:{spring:'#c7b984',summer:'#e0cb94',fall:'#dfbf86'},rock:'#4f5054',bar:'#a7a093',barw:1.25,bed:'#7f8078',logs:0},
  // Cheesman Canyon: rounded pink granite, ponderosas, orange gravelly soil
  platte:{dens:.5,tr:[22,36],gap:62,trees:[['ponderosa',.85],['spruce',.15]],bushes:[['sage',14],['willow',7],['juniper',8]],dry:.55,flowers:.12,moss:0,snow:.46,litter:.7,tuft:.35,land:30,warm:1,
    g:{spring:['#93704c','#ba9068','#d8b38a'],summer:['#94694a','#bf8e66','#dcb48c'],fall:['#8f6442','#b98659','#d7ac7e'],winter:['#8d6a4c','#b38c69','#d0ad8a']},dryc:{spring:'#b0a868',summer:'#bba866',fall:'#c6a058'},rock:'#c08f76',bar:'#dcb893',barw:1.15,bed:'#b48a68',logs:1,extras:['domes']},
  // Vermont valley: mown hay, stone walls, a red barn, sugar maples
  battenkill:{dens:.42,tr:[22,38],gap:56,trees:[['maple',.8],['birch',.2]],bushes:[['alder',14]],dry:0,flowers:.35,fc:['#f7f3e8','#f4d24a','#f7f3e8'],moss:.5,snow:1,
    g:{spring:['#4d8a34','#76ae48','#a2ce68'],summer:['#437f30','#6aa642','#98c860'],fall:['#5f8436','#8ba348','#b4bb62'],winter:['#7a7a4c','#9f9b68','#beb588']},rock:'#74797a',bar:'#8d8a7b',barw:.8,bed:'#6f7650',extras:['hayfield','stonewall','barn']},
  // Harriman Ranch: flat, weedy and glassy, log fence, dark wall of lodgepole behind the meadow
  henrysfork:{dens:1.5,tr:[11,19],gap:92,back:1,trees:[['lodgepole',1]],bushes:[['sage',16],['willow',6]],dry:.5,flowers:1.2,fc:['#7a78d8','#7a78d8','#f4d24a','#f7f3e8'],reeds:1.6,moss:0,snow:1,tuft:1.2,
    g:{spring:['#5c7c44','#86a058','#afbc78'],summer:['#58784a','#829a60','#adb67e'],fall:['#8d7b46','#b39c5c','#d0ba80'],winter:['#8d8056','#ad9e72','#c8ba90']},dryc:{spring:'#b7b878',summer:'#c8bd80',fall:'#d8b974'},rock:'#5b5753',bar:'#5d5a44',barw:.35,bed:'#667044',logs:0,extras:['logfence']},
  // Kern Plateau: white granite sand and gray sage, with green only where the river keeps it wet
  kern:{dens:.2,tr:[20,36],gap:74,open:1,trees:[['ponderosa',1]],bushes:[['sage',64],['willow',10]],dry:.2,flowers:.4,fc:['#e9707a','#b48ad6','#f4d24a'],moss:0,snow:.72,tuft:.2,strip:1,land:20,warm:1,
    g:{spring:['#b3a37a','#d3c39a','#ebdfbd'],summer:['#b8a478','#dac69a','#f0e2bd'],fall:['#b39a6c','#d3b98a','#eadaae'],winter:['#b0a07a','#cfc09a','#e6dabb']},dryc:{spring:'#c9b888',summer:'#d8c08a',fall:'#d2ac6a'},rock:'#bcb2a2',bar:'#e8d9b0',barw:1.3,bed:'#d0b67c',logs:1,extras:['slabs']},
  // Lane Spring's own branch: slow olive water, rafts of watercress, everything green and leaning in, and a picnic lawn on your side
  lane:{dens:1.55,tr:[23,44],gap:40,trees:[['poplar',.4],['oak',.24],['sycamore',.24],['cypress',.12]],bushes:[['alder',44],['fern',30]],dry:0,flowers:.25,fc:['#7fa8e8','#f7f3e8','#e9b7d0'],moss:.6,snow:.08,litter:1,tuft:.9,islands:1,lush:74,logs:1,
    g:{spring:['#3f7026','#6c9e3c','#a2c95a'],summer:['#2a5722','#4a7c2e','#78a440'],fall:['#66481f','#987030','#c49a4c'],winter:['#5c5034','#847350','#a8976c']},rock:'#8f8d80',bar:'#6f6646',barw:.42,bed:'#7f7a48',extras:['lanebranch']},
  // Little Piney Creek below it: pale gravel bars on your side, a steep wooded bluff with dolomite ledges on the other, deadfall in the water
  littlepiney:{dens:1.6,tr:[24,42],gap:46,trees:[['oak',.38],['sycamore',.24],['poplar',.16],['cedar',.17],['maple',.05]],bushes:[['alder',26],['fern',16]],dry:.1,flowers:.2,moss:.45,snow:.1,litter:1.5,tuft:.6,logs:4,bars:52,barSide:1,
    g:{spring:['#42622a','#6e8f40','#9fb95c'],summer:['#2c4c22','#4b6e2e','#789442'],fall:['#64441f','#946a30','#bf9248'],winter:['#5d4c34','#86704e','#ab946c']},rock:'#99958a',bar:'#cbbfa0',barw:1,bed:'#a59d7c',extras:['hillside']},
  // Crane Creek: a brushy ribbon through cow pasture and hay ground
  crane:{dens:.42,tr:[18,30],gap:36,line:1,trees:[['oak',.4],['sycamore',.35],['cedar',.25]],bushes:[['alder',46]],dry:.42,flowers:.5,moss:.2,snow:.08,litter:.2,
    g:{spring:['#64833a','#8fa750','#b8c26e'],summer:['#557a34','#83a048','#b2bd62'],fall:['#8f7738','#b89a4e','#d6bc74'],winter:['#9a8354','#bba370','#d4c091']},dryc:{spring:'#b9b76c',summer:'#d2be70',fall:'#d6b364'},rock:'#8f8b7c',bar:'#b9ac86',barw:.7,bed:'#9f9670',extras:['bales','cress']},
  // Driftless coulee: grazed-short pasture, contour strips on the slope, a wire fence
  timber:{dens:.13,tr:[20,34],gap:54,open:1,trees:[['oak',.75],['maple',.25]],bushes:[['willow',6]],dry:0,flowers:1,fc:['#f4d24a','#f7f3e8','#f4d24a'],reeds:.6,moss:.1,snow:1,tuft:.7,
    g:{spring:['#4f9434','#7dbb4a','#abdb6c'],summer:['#4d8c30','#7ab344','#a8d264'],fall:['#7f8f3a','#a8ac4c','#c8c268'],winter:['#8a8252','#aaa06c','#c6bb8a']},rock:'#a09a84',bar:'#7a6a4a',barw:.45,bed:'#807a50',logs:0,extras:['strips','wirefence','cress']},
  // White Mountains: straw-colored high meadow, black basalt, tall ponderosas, aspens
  black:{dens:.36,tr:[22,38],gap:70,open:1,trees:[['ponderosa',.7],['aspen',.3]],bushes:[['willow',5]],dry:1,flowers:.7,fc:['#7a62cf','#f4d24a','#7a62cf'],reeds:.5,moss:0,snow:.55,tuft:1.5,land:26,strip:.55,
    g:{spring:['#8c8446','#b0a35a','#cfc07c'],summer:['#9a8842','#c2a954','#e0cb7e'],fall:['#a5813c','#cba04e','#e6c578'],winter:['#9c8550','#bfa56c','#d9c492']},dryc:{spring:'#cdbf78',summer:'#ead58a',fall:'#eac878'},rock:'#403c3e',bar:'#6a5c4e',barw:.6,bed:'#6b5f42',logs:0},
  // Gila canyon: red volcanic rock, conifers right down to the water, silver snags from the big fire
  willow:{dens:1.2,tr:[18,33],gap:48,trees:[['ponderosa',.4],['spruce',.25],['snag',.35]],bushes:[['aspenling',26],['willow',8]],dry:.62,flowers:.3,fc:['#e2502c','#e2502c','#f4d24a'],moss:0,snow:.42,litter:1,tuft:.3,land:44,warm:1,
    g:{spring:['#6f5136','#93714c','#b39870'],summer:['#6a4b32','#906a47','#b38f66'],fall:['#6e4a2e','#966b42','#bb925f'],winter:['#6d4f3c','#927057','#b39678']},dryc:{spring:'#7f9450',summer:'#7c8c48',fall:'#b7984c'},rock:'#9c6350',bar:'#bf9a82',barw:1,bed:'#a5805f',logs:3,extras:['ledges']},
  // Near timberline: gray talus, snow that never quite melts, stunted spruce, flowers everywhere
  herman:{dens:.62,tr:[8,17],gap:58,open:1,trees:[['spruce',1]],bushes:[['willow',36]],dry:0,flowers:3.4,fc:['#7fa0ec','#e2452f','#f4d24a','#f7f3e8','#d86ab4'],moss:.25,snow:1,snowBy:{spring:.52,summer:.05},tuft:.9,land:40,
    g:{spring:['#5c6844','#85905c','#aaae78'],summer:['#2f6a48','#4f8e58','#80b06c'],fall:['#7a4a2c','#a8703a','#c99b50'],winter:['#6b6650','#8c8568','#a9a184']},rock:'#8b929a',bar:'#a9adb0',barw:1.2,bed:'#93a09c',logs:0,extras:['talus']},
  // Tongass rainforest: spruce and hemlock over moss, red alder along the water, devil's club, skunk cabbage, old stumps and drifted logs
  eagle:{dens:1.7,tr:[19,44],gap:38,trees:[['sitka',.36],['whemlock',.33],['redalder',.2],['cedar',.11]],bushes:[['devil',30],['skunk',22],['fern',34],['salmonberry',18]],dry:0,flowers:0,moss:1,snow:.2,litter:1.1,tuft:.3,land:16,
    g:{spring:['#26361a','#45592a','#6f8640'],summer:['#22381a','#3d5a28','#688a3c'],fall:['#2f3519','#56592a','#87803e'],winter:['#2c3420','#4a5130','#747747']},rock:'#59605f',bar:'#8d8878',barw:.95,bars:24,bed:'#8a6026',logs:4,extras:['rainforest']}};
function landOf(pl){return pl&&(LANDS[pl.scene]||LANDS[pl.id])||LANDS.def}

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
var BR=30; // sprites are drawn for this radius, then scaled
var VAR=9; // individuals painted of each kind; mirroring and stretching make many more
var FORM={ // how each kind grows (see crown and conifer in nature.js)
  oak:{m:9,reach:.6,sz:.36,open:.09},maple:{m:7,reach:.5,sz:.46,open:.04},sycamore:{m:9,reach:.58,sz:.37,open:.13,bark:[206,198,178]},poplar:{m:6,reach:.44,sz:.42,cl:.075,open:.08},
  birch:{m:6,reach:.5,sz:.32,cl:.066,open:.16,bark:[214,208,194]},aspen:{m:6,reach:.44,sz:.34,cl:.064,open:.12,bark:[214,210,190]},cottonwood:{m:10,reach:.64,sz:.38,open:.1},
  cedar:{m:7,reach:.42,sz:.36,cl:.052,open:.05,rag:.6},juniper:{m:6,reach:.42,sz:.36,cl:.06,open:.06,rag:.6},
  cypress:{m:6,reach:.4,sz:.34,cl:.05,open:.1,rag:.5},sitka:{br:17,w:.14,steep:1.35,lay:8},whemlock:{br:19,w:.17,steep:.95,lay:9},redalder:{m:7,reach:.52,sz:.38,cl:.078,open:.12,bark:[196,196,188]},spruce:{},hemlock:{br:19,w:.17,steep:1,lay:9},lodgepole:{br:15,w:.12,steep:1.5,lay:7}};
function treeSprite(kind,season,v,pp,sn){return get(['t',kind,season,v,pp.toFixed(2),sn].join(),function(){
  var seed=S.hash(kind+v*7+'k'),win=season==='winter',o={},F=FORM[kind]||{};for(var k in F)o[k]=F[k];o.snow=sn;
  if(kind==='snag')return bare(BR*.8,seed,pp,{snow:sn,col:'#aaa498',dead:1});
  if(kind==='spruce'||kind==='hemlock'||kind==='lodgepole'||kind==='sitka'||kind==='whemlock')return conifer(BR,seed,pp,LEAF[kind],o);
  if(kind==='pine'||kind==='ponderosa'||kind==='jackpine')return pine(BR,seed,pp,LEAF[kind],{snow:sn,br:kind==='jackpine'?8:12,tf:kind==='jackpine'?.12:.14,bark:kind==='ponderosa'?[176,112,72]:[120,92,72]});
  if(LEAF[kind])return crown(BR,seed,pp,LEAF[kind],o);
  if(win)return bare(BR,seed,pp,{snow:sn,col:kind==='sycamore'||kind==='redalder'?'#c6c2b4':kind==='birch'||kind==='aspen'?'#c0baab':sn?'#6d5d50':'#887b6d'});
  var P=LEAF[season][kind];if(season==='fall')o.alt=P.length>1?P[(v+1)%P.length]:v%3?LEAF.summer[kind][0]:P[0]; // trees turn a bough at a time
  return crown(BR,seed,pp,P[v%P.length],o)})}
function bushSprite(kind,season,v,pp,sn){return get(['b',kind,season,v,pp.toFixed(2),sn].join(),function(){var p=BUSH[kind][season],seed=S.hash(kind+'b'+v*5);if(!p)return bare(14,seed,pp,{col:kind==='willow'?'#a8703a':'#75604e',snow:sn});
  if(kind==='fern')return conifer(14,seed,pp,p,{lay:3,br:12,w:.13,steep:.4});
  if(kind==='skunk')return root.Nature.rosette(14,seed,pp,p,{n:9,dot:season==='spring'});
  if(kind==='devil')return root.Nature.rosette(14,seed,pp,p,{n:9,lobes:6});
  return crown(14,seed,pp,p,{m:4,reach:.46,sz:.42,cl:kind==='sage'?.11:.15,open:.14,rag:.7,snow:sn,bloom:season!=='spring'?0:kind==='rhodo'?[226,150,190]:kind==='salmonberry'?[214,60,130]:0})})}

/* ---------- The whole still picture ---------- */
function edgePath(c,fn,off,side,wob){c.beginPath();var end=side<0?-200:S.V+200;c.moveTo(-20,end);for(var u=-20;u<=S.U+20;u+=6)c.lineTo(u,fn(u)+off*side+(wob?Math.sin(u/17+off)*wob+Math.sin(u/7.3+off*2)*wob*.45+Math.sin(u/41+off)*wob*.8:0));c.lineTo(S.U+20,end);c.closePath()}
function stamp(c,sp,u,v,k){var w=sp.width/sp.pp*k,h=sp.height/sp.pp*k;c.drawImage(sp,u-w/2,v-h/2,w,h)}
function put(c,e,u,v,k,pp,sh,du,dv,flip,sx,sy){ // sprite with its shadow. flip mirrors it across the direction of the light, so the shading still holds
  if(flip||sx){c.save();c.translate(u,v);if(flip)c.transform(0,1,1,0,0,0);c.scale(sx||1,sy||1);put(c,e,0,0,k,pp,sh,flip?dv:du,flip?du:dv);c.restore();return}
  var w=e.s.width/pp*k,h=e.s.height/pp*k;if(sh){c.globalAlpha=sh;var q=e.sh.k/pp*k,sw=e.sh.width*q*1.04,shh=e.sh.height*q*1.04;c.drawImage(e.sh,u-sw/2+du,v-shh/2+dv,sw,shh);c.globalAlpha=1}
  c.drawImage(e.s,u-w/2,v-h/2,w,h)}
function noiseImage(w,h,fn){var k=canvas(w,h),x=k.getContext('2d'),im=x.createImageData(w,h),d=im.data,o=[0,0,0];for(var j=0;j<h;j++)for(var i=0;i<w;i++){fn(i/w*S.U,j/h*S.V,o);var q=(j*w+i)*4;d[q]=o[0];d[q+1]=o[1];d[q+2]=o[2];d[q+3]=255}x.putImageData(im,0,0);return k}

function paint(c,a){var A=a.look; // c is already in river coordinates
  while(keys.length>130){var old=cache[keys[0]];free(old.s);free(old.sh);delete cache[keys.shift()]} // only between scenes, so nothing in use disappears
  var R=a.river,L=a.look,sea=a.season,pl=a.place||{},land=landOf(pl),pp=clamp(a.pp,.8,2.4),win=sea==='winter',r=S.rng(R.seed^77),N=root.Fish.noise(R.seed+21),i,j,u,v,
    cover=win?land.snow:land.snowBy&&land.snowBy[sea]||0,sn=cover>.4&&win?1:0,G=land.g[sea].map(hex),SN=SNOW.map(hex),dry=hex(land.dryc&&land.dryc[sea]||(win?land.g.winter[2]:'#c0a75c')),id=pl.scene||pl.id||'def';
  var stone=hex(land.rock),barc=hex(land.bar),bedc=hex(land.bed),barw=land.barw||1,tr=land.tr||[18,38];

  /* Water over its bed */
  var W=[L.deep,mix(L.mid,L.deep,.5),L.mid,mix(mix(L.lite,L.mid,.55),bedc,.16),mix(L.lite,bedc,.3)],bed=bedc.map(function(x){return x*1.12});
  var bed0=noiseImage(700,300,function(u,v,o){
    var n=N(u*.021+3,v*.036+3),n2=N(u*.075+9,v*.11+9),q=clamp(R.depth(u,v)*5.2-.4+(n-.5)*.55,0,4),b=q|0,f=smooth(.22,.78,q-b),c0=W[4-b],c1=W[Math.max(0,3-b)],sh=clamp(1-q/2.6,0,1)*.44,lt=1+(n2-.5)*.10*(.4+sh*2);
    for(var k=0;k<3;k++){var x=c0[k]+(c1[k]-c0[k])*f;x+=(bed[k]*(.72+n2*.5)-x)*sh*(.35+n*.6);o[k]=clamp(x*lt,0,255)}});c.drawImage(bed0,0,0,S.U,S.V);free(bed0);
  // stones on the bottom, clearer where it's shallow
  var peb=[0,1,2,3,4,5].map(function(k){return get(['p',k,id,pp.toFixed(2)].join(),function(){return rock(8,900+k*7,pp,mix(mix(barc,stone,[.1,.5,.25,.8,.4,0][k]),[[0,0,0],[255,255,255]][k%2],[.12,.05,.02,.1,.1,.12][k]),{lichen:0,long:1,form:'round'})})});
  for(i=0;i<620;i++){u=r()*S.U;v=R.far(u)+r()*(R.near(u)-R.far(u));var dp=R.depth(u,v);if(dp>.62||!R.wet(u,v,3))continue;put(c,peb[i%6],u,v,.22+r()*r()*.75,pp,0);}
  // a wash over them so they sit under water
  c.globalAlpha=.5;var wash=noiseImage(350,150,function(u,v,o){var q=clamp(R.depth(u,v)*5.2-.4,0,4),b=Math.min(3,q|0),f=q-b,c0=W[4-b],c1=W[3-b];for(var k=0;k<3;k++)o[k]=c0[k]+(c1[k]-c0[k])*f});c.drawImage(wash,0,0,S.U,S.V);free(wash);c.globalAlpha=1;
  if(pl.weeds||id==='slough'){c.lineCap='round';for(i=0;i<(pl.weeds?120:40);i++){u=r()*S.U;v=R.far(u)+24+r()*(R.near(u)-R.far(u)-50);if(!R.wet(u,v,16))continue;var n0=9+r()*9|0;
    for(j=0;j<n0;j++){var x0=u+(r()-.5)*38,y0=v+(r()-.5)*22,l0=26+r()*46,b1=(r()-.5)*8;c.strokeStyle=(id==='lane'?['rgba(70,100,34,.26)','rgba(122,140,56,.20)','rgba(38,66,24,.34)']:['rgba(38,84,52,.42)','rgba(84,128,66,.34)','rgba(24,66,50,.46)'])[j%3];c.lineWidth=1.2+r()*2;c.beginPath();c.moveTo(x0,y0);c.bezierCurveTo(x0+l0*.35,y0+b1,x0+l0*.65,y0-b1,x0+l0,y0+b1*.6);c.stroke()}}}

  /* Ground, painted once for both banks. Snow lies in drifts, and only as deep as the place gets it. */
  var soil=mix(G[0],[92,74,50],.45),lush=hex(win?'#8d8358':sea==='fall'?'#9a9048':'#5c9344'),lim=.5+(.5-cover)*.62,ground=noiseImage(1050,450,function(u,v,o){
    var n=N(u*.016+40,v*.022+40)*.6+N(u*.06+7,v*.07+7)*.4,n2=N(u*.13+3+v*.05,v*.15+3-u*.04)*.6+N(u*.31+9-v*.1,v*.33+7+u*.1)*.4,n3=N(u*.012+80,v*.016+80)*.8+N(u*.05+30,v*.06+50)*.2,t=n*.8+n2*.3-.05,q=t<.5?mix(G[0],G[1],smooth(.05,.5,t)):mix(G[1],G[2],smooth(.5,.95,t)),k;
    q=mix(q,dry,smooth(.62-land.dry*.55,.95-land.dry*.4,n3+(n2-.5)*.10)*(.35+land.dry*.65));if(n3<.27)q=mix(q,soil,smooth(.27,.12,n3)*(land.dry>.7?.3:.6));
    if(land.strip){var dist=v<300?R.far(u)-v:v-R.near(u);q=mix(q,mix(lush,G[1],n2*.35),land.strip*(1-smooth(26,52,dist+(n-.5)*46))*(win?.5:1))}
    var wh=cover>=1?1:cover?smooth(lim-.035,lim+.045,n3*.8+n*.2+(n2-.5)*.10):0,tx=.20;
    if(wh>0){var gx=N(u*.026+40.4,v*.036+40.4)-N(u*.026+40,v*.036+40),li=.62+gx*2.3+(n2-.5)*.06,w=li<.6?mix(SN[0],SN[1],smooth(.1,.6,li)):mix(SN[1],SN[2],smooth(.6,.9,li));q=mix(q,w,wh);tx=.20-.17*wh}
    for(k=0;k<3;k++)o[k]=q[k]*(1+(n2-.5)*tx)});
  function barAt(u,side){return land.bars&&(!land.barSide||land.barSide===side)?land.bars*smooth(.42,.72,N(u*.0062+(side<0?4:27),7)):0} // wide gravel bars come and go along the bank
  [[R.far,-1],[R.near,1]].forEach(function(q){bank(q[0],q[1])});free(ground);
  function bank(fn,side){
    // shade on the water under the bank, wet stones, dry gravel, a cut edge, then turf
    c.fillStyle='rgba(6,26,32,.16)';edgePath(c,fn,side<0?-15:-6,side,2.2);c.fill();c.fillStyle='rgba(6,26,32,.2)';edgePath(c,fn,side<0?-8:-3,side,1.8);c.fill();
    var gr=barc,out=function(u){return fn(u)+side*barAt(u,side)};c.fillStyle=css(mix(gr,[40,46,46],.5));edgePath(c,fn,0,side,1.8);c.fill();c.fillStyle=css(mix(gr,[60,60,54],.2));edgePath(c,fn,4*barw,side,2);c.fill();c.fillStyle=css(gr);edgePath(c,fn,9*barw,side,2.4);c.fill();
    var n=760+(land.bars||0)*16,k,turf=15.5*barw;for(k=0;k<n;k++){var u=r()*S.U,f=r(),v=fn(u)+side*(f*(turf+8+barAt(u,side))-3),z=.10+Math.pow(r(),3)*(barw<.5?.3:.62);put(c,peb[k%6],u,v,z,pp,z>.25?.3:0,1.6,1.4)}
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
  if(lake){wall=Math.max(shoreU(R.far(480)-30),470);var LW=520,LH=200,lk=canvas(LW,LH),lx=lk.getContext('2d'),li=lx.createImageData(LW,LH),sand=[190,172,138],top=R.far(300)+44;
    for(j=0;j<LH;j++){v=j/LH*top;var su=shoreU(v);for(i=0;i<LW;i++){u=i/LW*760;var d=su-u,nn=N(u*.03+2,v*.04+6),e=d+(nn-.5)*12,k=(j*LW+i)*4,al=smooth(-30,-22,e)*smooth(R.far(u)+36,R.far(u)+4,v),q;if(al<=0)continue;
      if(e<2){var g1=N(u*.35+9,v*.35+9);q=mix(sand,mix(sand,[80,62,40],.45),smooth(-9,-1,e));q=q.map(function(c){return c*(.9+g1*.2)})}
      else{var z=clamp(Math.min(e/30+(nn-.5)*.9,(R.far(u)+12-v)/20+.35),0,4),b=Math.min(3,z|0);q=mix(W[4-b],W[3-b],z-b);q=q.map(function(c){return c*(.97+nn*.07)})}
      li.data[k]=q[0];li.data[k+1]=q[1];li.data[k+2]=q[2];li.data[k+3]=255*al}}
    lx.putImageData(li,0,0);c.drawImage(lk,0,0,760,top);free(lk)}

  /* The Little Piney, wider and paler, meets the end of the spring branch. A brushy point lies between them, a gravel bar beyond. */
  var home0=id==='lane'&&R.seed===S.hash('lane:0'),wallR=0;
  function ptEdge(v){return 1010+v/R.far(1180)*165+(N(v*.03+3,5)-.5)*26}
  function barEdge(v){return 1160+v*1.2+(N(v*.03+8,2)-.5)*34}
  if(home0){wallR=1130;var CW=440,CH=280,ck=canvas(CW,CH),kx=ck.getContext('2d'),ki=kx.createImageData(CW,CH),cb=[206,194,162],cw=[[46,62,44],[74,92,62],[114,128,88],[158,158,118]];
    for(j=0;j<CH;j++){v=j;for(i=0;i<CW;i++){u=960+i;var m1=N(u*.04+2,v*.04+6),e1=(u-ptEdge(v))*.7,e2=(barEdge(v)-u)*.72,below=v-R.far(u),g2=N(u*.3+9,v*.3+9),q2,al2=smooth(-11,-3,e1)*smooth(30,2,below);if(al2<=0)continue;
      if(e2<0&&below<4)q2=mix(cb,mix(cb,[96,80,54],.5),smooth(.6,.8,g2)*.6).map(function(x){return x*(.86+g2*.24)*(e2>-7?.78:1)});
      else if(e1<0&&below<0)q2=mix([92,82,52],[70,92,40],m1);
      else{var z2=clamp(Math.min(e1/16,e2/22,3)+(m1-.5)*.8,0,2.99),b2=2-Math.min(2,z2|0),f2=z2-(z2|0);q2=mix(cw[b2+1],cw[b2],f2).map(function(x){return x*(.95+g2*.1)})}
      k=(j*CW+i)*4;ki.data[k]=q2[0];ki.data[k+1]=q2[1];ki.data[k+2]=q2[2];ki.data[k+3]=255*al2}}
    kx.putImageData(ki,0,0);c.drawImage(ck,960,0);free(ck);
    for(i=0;i<150;i++){v=r()*230;u=barEdge(v)+4+r()*120;if(v<R.far(u)-4)put(c,peb[i%6],u,v,.14+r()*r()*.6,pp,.3,1.4,1.4)}}

  /* A downed log or two, half in the water */
  var logs=[],tips=[],nl=land.logs===undefined?(land.dens>.6?2:1):land.logs;for(i=0;i<nl;i++){u=nl>2?200+(i+r()*.7)*1000/nl:170+r()*300+i*(430+r()*200);if((!lake||u>wall+20)&&(!home0||u<960)&&R.rocks.every(function(o){return Math.hypot(o.u-u,o.v-R.far(u)-14)>o.r+46}))log(u,R.far(u)-2,.28+r()*.5,70+r()*46,5+r()*3.4)}
  function log(u,v,an,len,w){logs.push(u);tips.push({u:u+Math.cos(an)*len*.42,v:v+Math.sin(an)*len*.42,r:w+5,log:1});var k=r()*1e4|0;
    var e=get(['log',id,Math.round(u),sn,pp.toFixed(2)].join(),function(){return root.Nature.log(len*1.12,w*.92,an,k,pp,{snow:sn,moss:sn?0:land.moss*.8,water:A.mid,wood:land.warm?[178,150,122]:0,bark:[[88,68,50],[72,62,54],[104,78,54]][k%3]})});put(c,e,u,v,1,pp,.4,5,w*.6+2)}

  /* Watercress: low mats of small round leaves, sunlit on top and dark at the ragged edge */
  var LEAFY=win?['#20361b','#354f24','#4c6a32','#668244','#86a05c']:sea==='fall'?['#234019','#3b6026','#567f36','#769c4a','#a0bb6c']:['#214219','#3a6828','#578a3a','#7aab4e','#a9cf78'];
  function leaves(list){var P=LEAFY.map(function(){return new Path2D()}),k;for(k=0;k<list.length;k++){var L=list[k],n=N(L[0]*.13+20,L[1]*.15+20),t=clamp((n-.24)*4.2+L[3]+(r()-.5)*3,0,4)|0,z=L[2];P[t].moveTo(L[0]+z,L[1]);P[t].ellipse(L[0],L[1],z,z*.82,0,0,7)}
    c.fillStyle='rgba(4,20,10,.30)';c.save();c.translate(2.4,3);P.forEach(function(p){c.fill(p)});c.restore();P.forEach(function(p,q){c.fillStyle=LEAFY[q];c.fill(p)})}
  function raft(x,y,q,sd){var o=S.rng(sd*31+7),p1=o()*6,p2=o()*6,A=[],k,n=Math.round(q*q*3.6+60);
    for(k=0;k<n;k++){var a=o()*6.283,rim=1+.2*Math.sin(a*2+p1)+.14*Math.sin(a*5+p2)+.07*Math.sin(a*9+p1),d=Math.sqrt(o())*(k%14?1:1.18),C1=Math.cos(a),X=C1*d*q*rim*(C1>0?1.55:1.2),Y=Math.sin(a)*d*q*rim*.9*(C1>0?1-C1*d*.3:1);A.push([x+X,y+Y,.8+o()*1,(d>.8?-1.3:.2)-(Y/q)*.5])}leaves(A)}
  function margin(fn,side,amt){var A=[],k,n=1400*15*1.25*amt;for(k=0;k<n;k++){var u=r()*S.U,w=clamp((N(u*.016+side*9+50,3)-.4)*70*amt,0,19)*(.75+N(u*.09+7,side*4+9)*.6);if(w<2)continue;var f=r(),v=fn(u)-side*(f*w-3);if(home0&&side<0&&u>1150)continue;A.push([u,v,.8+r()*1,f>.75?-1.2:.1])}leaves(A)}

  /* Boulders in the river */
  if(land.islands)R.rocks.forEach(function(o){raft(o.u-o.r*.1,o.v,o.r*1.04,o.s)}),margin(R.far,-1,1),margin(R.near,1,.55);
  else R.rocks.forEach(function(o){var q=S.rng(o.s+5);function stoneAt(u,v,rad,sd,wet){var e=get(['r',sd,Math.round(rad),sn,id,pp.toFixed(2)].join(),function(){return rock(rad,sd+31,pp,stone,{wet:1,snow:sn,moss:sn?0:land.moss,warm:land.warm,form:land.rockform})});
      c.globalAlpha=.2;stamp2(e.sh,u+rad*.08,v+rad*.1,1.34*e.sh.k/pp);c.globalAlpha=.36;stamp2(e.s,u+rad*.04,v+rad*.06,1.3/pp);c.globalAlpha=1;if(!wet)put(c,e,u,v,1,pp,.42,rad*.26,rad*.22)}
    function stamp2(sp,u,v,k){c.drawImage(sp,u-sp.width*k/2,v-sp.height*k/2,sp.width*k,sp.height*k)}
    for(var k=0,m=q()*3|0;k<m;k++){var a=q()*6.283,rr=o.r*(.22+q()*.26),d=o.r*1.02+rr*.6;stoneAt(o.u+Math.cos(a)*d,o.v+Math.sin(a)*d,rr,o.s+7+k,q()<.45)}
    stoneAt(o.u,o.v,o.r*1.12,o.s)});

  /* Bushes and trees. A strip beside the far bank stays open for the animals. */
  var spots=[];if(home0)for(v=-20;v<262;v+=30)for(u=ptEdge(Math.max(0,v))-2;u<S.U+30;u+=34)spots.push({u:u+8,v:v,r:24,skip:1});if(lake)for(v=-20;v<R.far(400);v+=34)for(u=-20;u<shoreU(v)+34;u+=40)spots.push({u:u,v:v,r:36,skip:1});var kinds=land.trees,farD=R.far(700),gap=land.gap||52;
  function shoreRock(u,v,rad,col,mossy){var ee=get(['l',(u*7|0)%9,id,sn,col?col.join('.'):'',pp.toFixed(2)].join(),function(){return rock(rad>22?34:12,500+((u*7|0)%9)*13,pp,col||stone,{long:1,form:land.rockform,snow:sn,moss:sn?0:(mossy===undefined?land.moss*.8:mossy),warm:land.warm})});put(c,ee,u,v,rad/(rad>22?34:12),pp,.36,rad*.3,rad*.26);spots.push({u:u,v:v,r:rad*.9,skip:1})}
  var EX=extras();(land.extras||[]).forEach(function(k){EX[k]()});
  function pick(q){if(land.dens>.3&&r()<.035)return'snag';var t=0;for(var k=0;k<kinds.length;k++){t+=kinds[k][1];if(q<=t)return kinds[k][0]}return kinds[0][0]}
  function clear(u,v,rad){return spots.every(function(p){return Math.hypot(p.u-u,p.v-v)>(p.r+rad)*(p.b||p.skip?.86:land.dens>.9?.56:.64)})}
  var size=(tr[0]+tr[1])/56,nt=0,want=Math.round((58+Math.max(0,farD-90)*.42)*land.dens/Math.max(.55,size));
  for(i=0;i<want*22&&nt<want;i++){u=r()*S.U;var far=r()<(farD>150?.74:.6),z=r(),rad=(z<.26?tr[0]*(.42+r()*.4):z<.92?tr[0]*.8+r()*(tr[1]*.98-tr[0]*.8):tr[1]*(1.02+r()*.24))*(pl.creek?.94:1);
    if(land.back)v=far?r()*Math.max(8,farD-gap):S.V-6+r()*20;
    else if(land.line)v=far?R.far(u)-gap-rad*.7-Math.pow(r(),3)*farD:R.near(u)+34+rad*.55+Math.pow(r(),2)*62;
    else v=far?R.far(u)-gap-rad*.72-barAt(u,-1)*.6-r()*Math.max(26,farD-20):R.near(u)+Math.max(34,gap-14)+barAt(u,1)*.7+rad*.45+r()*62;
    if(v<-rad||v>S.V+rad)continue;
    if((land.open||land.dens<.4&&!land.line)&&N(u*.0075+13,(far?0:9)+3)<.48)continue;if(clear(u,v,rad)){spots.push({u:u,v:v,r:rad,kind:pick(r()),k:r()*VAR|0,f:r()<.5,x:.88+r()*.24,y:.88+r()*.24});nt+=Math.min(1,Math.pow(rad/(tr[0]+tr[1])*2,2)*(land.dens>.9?.55:.8))}}
  land.bushes.forEach(function(B){for(i=0,j=0;i<B[1]*8&&j<B[1];i++){u=r()*S.U;far=r()<.62;rad=(B[0]==='sage'?5:B[0]==='fern'?5:7)+r()*7;v=far?R.far(u)-40-barAt(u,-1)-r()*Math.max(20,farD-30):R.near(u)+25+barAt(u,1)+r()*62;if(v<-10||v>S.V+10||!clear(u,v,rad))continue;if(BUSH[B[0]][sea]===-1){j++;continue}spots.push({u:u,v:v,r:rad*(.8+r()*.5),b:B[0],k:r()*7|0,f:r()<.5,x:.85+r()*.3,y:.85+r()*.3});j++}});
  // brush crowding the water
  if(land.lush)for(i=0;i<land.lush;i++){u=r()*S.U;if(home0&&u>1140||N(u*.012+70,4)<.42)continue;rad=6+r()*7;spots.push({u:u,v:R.far(u)-6-r()*8,r:rad,b:r()<.75||win?'alder':'fern',k:r()*7|0,f:r()<.5,x:.85+r()*.3,y:.85+r()*.3})}
  // loose rock on shore
  for(i=0;i<(land.land||7);i++){u=r()*S.U;far=r()<.62;v=far?R.far(u)-40-barAt(u,-1)-r()*Math.max(16,farD-40):R.near(u)+30+barAt(u,1)+r()*50;rad=4+r()*r()*13;if(clear(u,v,rad))shoreRock(u,v,rad)}
  spots.sort(function(a,b){return a.v-b.v}).forEach(function(p){if(p.skip)return;
    if(p.b)put(c,bushSprite(p.b,sea,p.k,pp,sn),p.u,p.v,p.r/14,pp,win&&!BUSH[p.b].winter?.18:.36,p.r*.34,p.r*.3,p.f,p.x,p.y);
    else{var thin=p.kind==='snag'||win&&LEAF[p.kind]===undefined;put(c,treeSprite(p.kind,sea,p.k,pp,sn),p.u,p.v,p.r/BR,pp,thin?.22:.42,p.r*.5,p.r*.42,p.f,p.x,p.y)}});

  /* The things you'd know a place by */
  function extras(){
    function keep(u,v,rad){spots.push({u:u,v:v,r:rad,skip:1})}
    function wavy(y0,amp,w,col,al){c.strokeStyle=css(col,al);c.lineWidth=w;c.beginPath();for(var u=-10;u<=S.U+10;u+=14){var y=y0(u);u<0?c.moveTo(u,y):c.lineTo(u,y)}c.stroke()}
    function shade(fn,al){c.save();c.translate(3.5,4);c.globalAlpha=al||.28;c.fillStyle=c.strokeStyle='#0b1f22';fn(1);c.restore();c.globalAlpha=1;fn(0)}
    function quad(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
    return{
    // jammed drift logs, the stumps of the first cutting, lily pads on the lake and the gravel trail down to the creek
    rainforest:function(){var k,u,v,a;
      var jam=lake?1010:300+r()*620;for(k=0;k<4;k++){u=jam+(k-1.5)*30+r()*14;if(R.rocks.some(function(o){return Math.hypot(o.u-u-26,o.v-R.far(u)-22)<o.r+30}))continue;log(u,R.far(u)+2+r()*12,[.5,2.5,.12,1.1][k]+r()*.3,[104,84,92,66][k],[8,5.6,5,4.4][k])}
      [150,1130].forEach(function(x){u=x+r()*90;log(u,R.near(u)-3,-.45-r()*.5,84+r()*30,6+r()*2)});
      for(k=0;k<9;k++){u=90+k*150+r()*90;v=k%3?R.far(u)-52-r()*Math.max(20,farD-76):R.near(u)+46+r()*36;if(clear(u,v,15))stump(u,v,9+r()*7)}
      if(lake&&!win)for(k=0;k<60;k++){v=16+r()*(R.far(420)-60);u=shoreU(v)-34-r()*46;if(N(u*.03+50,v*.03+8)<.5)continue;a=r()*6.3;c.fillStyle='rgba(4,16,10,.3)';pad(u+1.2,v+1.4,2.6+r()*2,a);c.fillStyle=['#4f7f34','#6b9a42','#3f6c30'][k%3];pad(u,v,2.6+r()*2,a);if(sea==='summer'&&k%6===0){c.fillStyle='#f2c62e';c.beginPath();c.arc(u+3,v-1,1.5,0,7);c.fill()}}
      function trail(w,col,al){c.strokeStyle=css(col,al);c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(640,S.V+20);c.bezierCurveTo(690,S.V-14,650,R.near(700)+40,702,R.near(704)+12);c.stroke()}
      if(lake){trail(19,[30,34,18],.45);trail(14,[128,120,104],1);trail(8,[158,150,132],.8);for(k=0;k<90;k++){var t=r(),x=640*(1-t)+702*t+Math.sin(t*6)*8+(r()-.5)*11,y=S.V*(1-t)+(R.near(704)+12)*t;put(c,peb[k%6],x,y,.1+r()*.16,pp,0)}for(k=0;k<5;k++)keep(640+k*15,S.V-k*22,16)}
      function pad(x,y,q,a){c.beginPath();c.moveTo(x,y);c.arc(x,y,q,a+.3,a+6);c.closePath();c.fill()}
      // sawn a century ago or fifty years ago, soft with moss, hemlock seedlings growing out of the top
      function stump(x,y,q){var s=r()*9;c.fillStyle='rgba(6,20,14,.4)';blob(x+q*.4,y+q*.36,q*1.2,q*1.1,s);c.fillStyle=sn?'#cfdbe4':'#3f5a26';blob(x,y,q*1.18,q*1.12,s);c.fillStyle='#4b3a29';blob(x,y,q*.92,q*.88,s);c.fillStyle='#8b7355';blob(x-.4,y-.5,q*.8,q*.76,s);
        c.strokeStyle='rgba(60,42,24,.5)';c.lineWidth=.7;[.62,.46,.3,.15].forEach(function(f){c.beginPath();c.ellipse(x-q*.06,y-q*.04,q*f,q*f*.93,s,0,7);c.stroke()});for(var j=0;j<9;j++){var a=r()*6.3,d=q*(.45+r()*.6);put(c,get(['moss',j%5,pp.toFixed(2)].join(),function(){return crown(6,900+j,pp,['#3a5a1e','#6f9434','#b0cc5c'],{m:3,reach:.5,sz:.5,cl:.2,open:.05})}),x+Math.cos(a)*d,y+Math.sin(a)*d,.3+r()*.45,pp,.2,.6,.8)}
        if(q>11)put(c,treeSprite('whemlock',sea,(q*7|0)%9,pp,sn),x+q*.2,y-q*.1,q*.62/BR,pp,.4,3,3);keep(x,y,q+3)}},
    // mossy boulders shouldering right into the water
    boulderbank:function(){for(var k=0;k<58;k++){var up=k%2,u=r()*S.U,q=6+r()*r()*19;shoreRock(u,(up?R.far(u)-4-r()*16:R.near(u)+7+r()*14),q)}},
    // the river's old bends, still holding water
    oxbow:function(){var ice=win&&cover>.9;[[460+r()*110,1,118],[960+r()*130,-1,140]].forEach(function(o,n){var u=o[0],dn=o[1],w=o[2],v=farD-74-(dn>0?34:4);
      function loop(grow){var A=[],B=[],k,m=26;for(k=0;k<=m;k++){var t=k/m*2-1,cx=u+t*w,cy=v+dn*(1-t*t)*34+Math.sin(t*5+n)*4,wd=(4+11*Math.pow(1-t*t,.6))*(1+.22*Math.sin(t*9+n*2))+grow;A.push([cx,cy-wd]);B.unshift([cx+dn*t*wd*.5,cy+wd])}c.beginPath();A.concat(B).forEach(function(p,q){q?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])});c.closePath()}
      [[13,mix(lush,G[1],.35),.35],[8,mix(lush,G[0],.2),.55],[2.6,ice?SN[0]:mix(barc,[40,40,24],.3),1],[0,ice?[150,180,202]:mix(L.mid,L.deep,.25),1],[-4,ice?[176,202,220]:L.deep,.8]].forEach(function(p){c.fillStyle=css(p[1],p[2]*(ice&&p[0]>3?.25:1));loop(p[0]);c.fill()});
      c.lineCap='round';for(var k=0;k<150;k++){var t=r()*2-1,sd=r()<.5?-1:1,x=u+t*w,y=v+dn*(1-t*t)*34+sd*(4+11*Math.pow(1-t*t,.6)+1);c.strokeStyle=css(win?[170,146,96]:r()<.5?G[2]:lush);c.lineWidth=.9;ln(x,y+2,x+(r()-.4)*4,y-4-r()*4)}
      for(k=-4;k<5;k++)keep(u+k*w/4,v+dn*34*(1-k*k/16),30)})},
    // stacked limestone, seen from above as pale ledges with the drop facing the river
    bluff:function(){var a=300+r()*60,b=a+600+r()*120,m=5,k,q,u;function E(u){return smooth(0,1,Math.min(u-a,b-u)/130)}
      function base(u,k){return R.far(u)-35-k*17*E(u)-(N(u*.022+k*7,k*3+2)-.5)*13-(N(u*.11+k*5,k+9)-.5)*5}
      function shape(k,dy,deep){c.beginPath();for(var u=a;u<=b;u+=6)u===a?c.moveTo(u,base(u,k)+dy):c.lineTo(u,base(u,k)+dy);for(u=b;u>=a;u-=12)c.lineTo(u,base(u,k)-deep*E(u)-2);c.closePath()}
      for(k=0;k<m;k++){var lit=mix(stone,[244,238,220],.22+k*.09),face=mix(stone,[92,84,68],.5);
        c.fillStyle='rgba(16,26,26,.30)';shape(k,8,20);c.fill();c.fillStyle=css(face);shape(k,4.5,20);c.fill(); // the drop
        c.save();shape(k,4.5,2);c.clip();for(q=0;q<70;q++){u=a+r()*(b-a);c.strokeStyle='rgba(50,46,38,.5)';c.lineWidth=.6+r()*.8;ln(u,base(u,k)-2,u+1,base(u,k)+6)}c.restore();
        c.fillStyle=css(sn?mix(SN[1],SN[2],k/m):lit);shape(k,0,24);c.fill();
        c.save();shape(k,0,24);c.clip();for(q=0;q<46;q++){u=a+r()*(b-a);var y=base(u,k)-3-r()*16;c.fillStyle=r()<.5?'rgba(255,252,238,.35)':'rgba(96,90,74,.20)';c.beginPath();c.ellipse(u,y,5+r()*17,1.4+r()*2.6,0,0,7);c.fill()}
        for(q=0;q<16;q++){u=a+r()*(b-a);c.fillStyle=win?'rgba(120,112,70,.6)':'rgba(74,112,48,.7)';c.beginPath();c.ellipse(u,base(u,k)-15-r()*4,4+r()*9,2+r()*2,0,0,7);c.fill()}c.restore()}
      for(k=a+30;k<b-20;k+=28){keep(k,R.far(k)-60,26);keep(k,R.far(k)-92,24)}for(q=0;q<14;q++){u=a+40+r()*(b-a-80);shoreRock(u,R.far(u)-20+r()*14,4+r()*r()*13,null,0)}},
    // cedars undercut by the current, lying out over the water
    sweepers:function(){for(var k=0;k<7;k++){var u=150+k*175+r()*90,near=k%3===2,fn=near?R.near:R.far,sd=near?-1:1;if(near&&u>420&&u<1000)continue;var tip={u:u+22+r()*14,v:fn(u)+sd*(20+r()*10)};
        c.strokeStyle='#5b4a38';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(u-8,fn(u)-sd*16);c.lineTo(tip.u,tip.v);c.stroke();
        for(var q=0;q<4;q++){var f=.25+q*.25;put(c,treeSprite('cedar',sea,(k+q)%5,pp,sn),u-8+(tip.u-u+8)*f,fn(u)-sd*16+(tip.v-fn(u)+sd*16)*f,(17-q*2.6)/BR,pp,.36,5,6)}}},
    dock:function(){var u=600+r()*160,v=R.far(u);shade(function(sh){for(var k=0;k<11;k++){if(!sh)c.fillStyle=k%2?'#a98f6c':'#9c8261';c.fillRect(u-9,v-34+k*5.6,18,5)}});if(cover>.9)quad(u-9,v-34,18,30,'rgba(244,248,251,.92)');
      var x=u+15,y=v+13,l=74;shade(function(sh){if(!sh)c.fillStyle='#6d4a2c';c.beginPath();c.moveTo(x,y+6);c.quadraticCurveTo(x+12,y-1,x+l*.5,y-1);c.lineTo(x+l,y+1.5);c.lineTo(x+l,y+10.5);c.lineTo(x+l*.5,y+13);c.quadraticCurveTo(x+12,y+13,x,y+6);c.fill()},.34);
      c.fillStyle=sn?'#eef3f7':'#b98d5a';c.beginPath();c.moveTo(x+7,y+6);c.quadraticCurveTo(x+16,y+1.5,x+l*.5,y+1.5);c.lineTo(x+l-3,y+3.5);c.lineTo(x+l-3,y+8.6);c.lineTo(x+l*.5,y+10.6);c.quadraticCurveTo(x+16,y+10.6,x+7,y+6);c.fill();[.36,.62,.84].forEach(function(f){quad(x+l*f,y+.8,4,11,'#5a3c24')});
      cabin(u-26,Math.max(20,v-92),58,38,sn?'#eaf0f5':'#4d5a46',sn?'#d3dee8':'#3c4738','#2f382c');keep(u+3,v-72,46);keep(u,v-30,26)},
    // granite worn round as loaves
    domes:function(){for(var k=0;k<15;k++){var up=k%5!==4,u=60+(k*97+r()*70)%1300,q=22+r()*30,v=up?R.far(u)-44-q*.7-r()*Math.max(10,farD-90):R.near(u)+42+q*.6+r()*30;shoreRock(u,v,q,mix(stone,[236,196,170],(k%3)*.16),0);for(var j=0;j<3;j++){var a=r()*6.3;shoreRock(u+Math.cos(a)*q*1.1,v+Math.sin(a)*q*.8,5+r()*8,stone,0)}}},
    slabs:function(){for(var k=0;k<9;k++){var u=90+k*150+r()*70,q=16+r()*20;shoreRock(u,Math.max(12,R.far(u)-64-r()*110),q,mix(stone,[246,240,226],.35),0);if(k%3===0)shoreRock(u+30,R.near(u)+44+r()*20,q*.7,mix(stone,[246,240,226],.35),0)}},
    ledges:function(){for(var k=0;k<24;k++){var u=r()*S.U,up=k%4,q=9+r()*r()*24;shoreRock(u,up?R.far(u)-36-q*.6-r()*farD*.75:R.near(u)+30+q*.5+r()*30,q,mix(stone,[k%2?214:120,k%2?140:66,k%2?108:54],.3),0)}},
    talus:function(){for(var n=0;n<3;n++){var cu=[230,720,1180][n]+r()*90,wd=120+r()*70;for(var k=0;k<74;k++){var t=r(),v=6+t*(farD-78),u=cu+(r()-.5)*wd*(.5+t);shoreRock(u,v,3+r()*r()*13,mix(stone,[k%2?200:96,k%2?204:102,k%2?208:110],.22),0)}}
      if(cover<.5)for(n=0;n<4;n++){var x=[430,560,960,1060][n]+r()*50,y=20+r()*Math.max(10,farD-130);c.fillStyle='rgba(90,110,120,.35)';blob(x+2,y+3,46,17,n);c.fillStyle='#e4ecf2';blob(x,y,46,17,n);c.fillStyle='#f8fbfd';blob(x-3,y-3,37,11,n+3);keep(x,y,36)}},
    // mower stripes
    hayfield:function(){if(cover>.9)return;c.save();edgePath(c,function(u){return R.far(u)-52},0,-1,0);c.clip();for(var k=0;k<22;k++){c.fillStyle=k%2?'rgba(214,236,130,.20)':'rgba(24,70,20,.13)';c.beginPath();c.moveTo(k*66-150,-20);c.lineTo(k*66-84,-20);c.lineTo(k*66+16,220);c.lineTo(k*66-50,220);c.fill()}c.restore()},
    stonewall:function(){var y=function(u){return R.far(u)-50-6*Math.sin(u/160)},k;for(k=0;k<1400;k+=8.5){if(k>610&&k<668)continue;var q=4+r()*2.6;put(c,get(['w',k%6|0,id,sn].join(),function(){return rock(8,700+(k%6|0)*11,pp,mix(stone,[190,188,178],.2),{snow:sn,moss:sn?0:.3})}),k,y(k)+(r()-.5)*3.4,q/8,pp,.34,2,2.4)}for(k=0;k<1400;k+=40)keep(k,y(k),10)},
    barn:function(){var u=800+r()*110,v=Math.max(4,farD-130);cabin(u,v,92,52,sn?'#eef3f7':'#b23a2c',sn?'#a03527':'#8a2a20','#6b1e17');cabin(u+98,v+14,30,30,sn?'#e8eef4':'#8f9698',sn?'#ccd8e2':'#6f7678','#50575a');keep(u+30,v+26,46);keep(u+82,v+26,46)},
    logfence:function(){[[-1,R.far,-58]].forEach(function(q){var x;function P(k){return{u:k*46-20,v:q[1](k*46)+q[2]+(k%2?7:-7)}}for(x=0;x<31;x++){var a=P(x),b=P(x+1);[-2.6,.4,3.2].forEach(function(o,n){c.strokeStyle='rgba(12,30,30,.28)';c.lineWidth=2.4;ln(a.u+3,a.v+o+4,b.u+3,b.v+o+4);c.strokeStyle=sn&&n===0?'#eef3f7':['#a89880','#8f7f68','#7a6b56'][n];c.lineWidth=2;ln(a.u,a.v+o,b.u,b.v+o)});c.strokeStyle='#6a5b48';c.lineWidth=2.6;ln(a.u-4,a.v-7,a.u+4,a.v+8);ln(a.u+4,a.v-7,a.u-4,a.v+8)}});for(var k=0;k<1400;k+=40)keep(k,R.far(k)-58,12)},
    wirefence:function(){var y=function(u){return R.far(u)-50},k;wavy(function(u){return y(u)-1},0,.7,[70,70,66],.75);wavy(function(u){return y(u)+2},0,.7,[70,70,66],.75);for(k=10;k<1400;k+=38){quad(k+2,y(k)-1,7,2.4,'rgba(12,30,30,.3)');quad(k-1.5,y(k)-4,3.4,7,sn?'#e8eef3':'#7d6a52')}for(k=0;k<1400;k+=40)keep(k,y(k),8);
      c.strokeStyle=css(cover>.9?SN[0]:mix(G[0],[150,122,84],.75),.75);c.lineWidth=4.5;c.lineCap='round';c.beginPath();for(k=-10;k<1410;k+=20){var v=R.far(k)-31+Math.sin(k/70)*6;k<0?c.moveTo(k,v):c.lineTo(k,v)}c.stroke()},
    // contour strips: hay, corn, oats, following the hill
    strips:function(){var cols={spring:['#8a6a48','#94c45c','#a78558','#6da844'],summer:['#3f7a34','#c8c46a','#5f9e40','#a9cc62'],fall:['#c9a052','#8a6a42','#a3b254','#dcc074'],winter:['#cdbb95','#e6edf4','#b9a887','#f3f7fa']}[sea];for(var k=0;k<7;k++){var y0=farD-78-k*31;c.save();c.beginPath();for(var u=-20;u<=S.U+20;u+=20){var y=y0+Math.sin(u/210+1)*17+Math.sin(u/95)*4;u<0?c.moveTo(u,y):c.lineTo(u,y)}for(u=S.U+20;u>=-20;u-=20)c.lineTo(u,y0-31+Math.sin(u/210+1)*17+Math.sin(u/95)*4);c.closePath();c.fillStyle=cols[k%4];c.globalAlpha=.86;c.fill();c.clip();c.globalAlpha=.3;for(var q=0;q<7;q++){wavy(function(u){return y0-3-q*4.4+Math.sin(u/210+1)*17+Math.sin(u/95)*4},0,k%2?.8:1.6,k%2?[255,250,210]:[20,50,20],.5)}c.restore()}c.globalAlpha=1;for(k=0;k<1400;k+=46)for(var y=0;y<farD-90;y+=46)if(r()<.94)keep(k,y,24)},
    bales:function(){for(var k=0;k<13;k++){var u=70+k*104+r()*50,v=20+r()*Math.max(10,farD-116);if(k%4===3){v=R.near(u)+84+r()*20}(function(u,v){shade(function(sh){if(!sh)c.fillStyle=sn?'#e8e2cc':win?'#b8a06c':'#d9bd72';c.beginPath();c.ellipse(u,v,11.5,8.5,.3,0,7);c.fill()},.34);c.strokeStyle='rgba(122,92,40,.6)';c.lineWidth=.9;[.82,.56,.3].forEach(function(f){c.beginPath();c.ellipse(u,v,11.5*f,8.5*f,.3,0,7);c.stroke()});keep(u,v,15)})(u,v)}},
    // Lane Spring: a clear pool about 25 feet across with sand boiling in the bottom, a stone patio over it, and the Little Piney coming in at the end
    lanebranch:function(){var k,a,u,v,q;if(!home0){for(k=0;k<3;k++)leaner(260+k*380+r()*120,k%2);return}
      lawn();
      // the pool: a bay in the bank, the same clear water, shallow at the rim and deepest where the sand boils
      var pu=390,e1=R.near(pu),pv=e1+60,PC=canvas(320,230),px=PC.getContext('2d'),im=px.createImageData(320,230),x,y;
      function inside(u,v){var w1=N(u*.035+4,v*.035+8)-.5,a1=1-Math.hypot((u-pu)/84,(v-pv)/52),a2=1-Math.hypot((u-pu+34)/52,(v-pv-10)/40),th=v<pv?1-Math.abs(u-pu-10)/(58+(pv-v)*.35):-1;return Math.max(a1,a2,th*.62)+w1*.3}
      for(y=0;y<230;y++)for(x=0;x<320;x++){u=pu-150+x;v=e1-46+y;var d=inside(u,v);if(d<0)continue;var g1=N(u*.12+3,v*.12+5),z=clamp(d*4.6+(g1-.5)*.7,0,3.4),b0=3-Math.min(3,z|0),fz=z-(z|0),q1=mix(W[b0+1],W[b0],fz);q=(y*320+x)*4;for(k=0;k<3;k++)im.data[q+k]=q1[k]*(.95+g1*.1);im.data[q+3]=255*smooth(0,.05,d)*smooth(e1-44,e1-4,v)}
      px.putImageData(im,0,0);c.save();c.globalAlpha=.4;c.translate(-4,-5);c.filter='brightness(.25)';c.drawImage(PC,pu-150,e1-46);c.filter='none';c.restore();c.drawImage(PC,pu-150,e1-46);free(PC);
      for(k=0;k<10;k++){a=r()*6.283;q=Math.sqrt(r())*.6;u=pu-6+Math.cos(a)*58*q;v=pv+6+Math.sin(a)*32*q;var sz=5+r()*8,bo=c.createRadialGradient(u,v,0,u,v,sz);bo.addColorStop(0,'rgba(226,220,176,.62)');bo.addColorStop(.5,'rgba(196,192,140,.34)');bo.addColorStop(1,'rgba(170,176,110,0)');c.fillStyle=bo;c.beginPath();c.ellipse(u,v,sz,sz*.8,0,0,7);c.fill();for(var g0=0;g0<9;g0++){c.fillStyle='rgba(244,240,214,'+(.25+r()*.4)+')';c.beginPath();c.arc(u+(r()-.5)*sz,v+(r()-.5)*sz*.8,.5+r()*.7,0,7);c.fill()}}
      // cress crowding its rim
      var rim=[];for(k=0;k<14000;k++){u=pu-130+r()*270;v=e1-6+r()*138;d=inside(u,v);if(d>-.06&&d<.05+.22*N(u*.05+30,v*.05+12)*(u>pu+40&&v>pv-20?.15:1)&&N(u*.03+2,v*.03+5)>.36)rim.push([u,v,.8+r()*1,d>.12?-1:.1])}leaves(rim);
      patio(pu+112,pv+2);keep(pu,pv,86);keep(pu+112,pv+2,30);spots.push({u:pu+138,v:pv+48,r:33,kind:'sycamore',k:3,f:0,x:1,y:1});
      table(615,R.near(615)+92,.2);table(760,R.near(760)+118,-.3);table(905,R.near(905)+88,.1);bench(520,R.near(520)+74);
      leaner(1010,0);leaner(250,0);leaner(1105,1)},
    // the bluff across the creek: a steep wooded slope, broken by gray ledges
    hillside:function(){var k,j,u,v,G1=c.createLinearGradient(0,0,0,farD-30);G1.addColorStop(0,'rgba(12,22,12,.55)');G1.addColorStop(.7,'rgba(12,22,12,.25)');G1.addColorStop(1,'rgba(12,22,12,0)');c.save();edgePath(c,R.far,34,-1,3);c.clip();c.fillStyle=G1;c.fillRect(0,0,S.U,farD+20);c.restore();
      for(k=0;k<3;k++){var y0=farD-66-k*46,off=r()*200;for(j=0;j<5;j++){var a=off+j*300-90,len=90+r()*120;ledge(a,y0+Math.sin(a/130+k)*12,len)}}
      for(k=0;k<9;k++){u=r()*S.U;shoreRock(u,R.far(u)-26-r()*30,7+r()*13)}},
    cress:function(){for(var k=0;k<58;k++){var u=r()*S.U,up=r()<.62;if(N(u*.014+3,up?2:8)<.47)continue;for(var q=0;q<9;q++)cressAt(u+(r()-.5)*34,up?R.far(u)+r()*11:R.near(u)-r()*8)}}};
    function ledge(u0,y0,len){var k,m=8;function top(t){return y0+Math.sin(t*5+u0)*5+(N(u0*.1+t*9,y0*.1)-.5)*12}[[7,'rgba(8,16,10,.45)',0],[4.5,css(mix(stone,[52,50,44],.55)),0],[0,css(mix(stone,[226,222,206],.3)),1]].forEach(function(L){c.fillStyle=L[1];c.beginPath();for(k=0;k<=m*3;k++){var t=k/(m*3),x=u0+t*len;k?c.lineTo(x,top(t)+L[0]):c.moveTo(x,top(t)+L[0])}for(k=m*3;k>=0;k--){t=k/(m*3);c.lineTo(u0+t*len,top(t)-3-Math.sin(t*3.14)*(7+N(t*8+u0,3)*7))}c.closePath();c.fill()});
      for(k=0;k<len/9;k++){var t=r();c.strokeStyle='rgba(40,38,32,.5)';c.lineWidth=.8;ln(u0+t*len,top(t)-1,u0+t*len+1,top(t)+5)}for(k=0;k<len/26;k++)keep(u0+k*26+10,y0,9)}
    function lawn(){if(win&&cover>.5)return;var g0=win?[142,134,92]:sea==='fall'?[134,132,60]:sea==='spring'?[116,166,62]:[88,138,50],W0=350,H0=100,m=canvas(W0,H0),mx=m.getContext('2d'),im=mx.createImageData(W0,H0),x,y,k;for(y=0;y<H0;y++)for(x=0;x<W0;x++){var u=(x+.5)*4,v=400+y*2,n=N(u*.05+9,v*.05+3),a=smooth(470,600,u+(n-.5)*90)*smooth(1080,940,u+(n-.5)*90)*smooth(20,46,v-R.near(u)+(n-.5)*24),q=(y*W0+x)*4;for(k=0;k<3;k++)im.data[q+k]=g0[k]*(.86+n*.28);im.data[q+3]=215*a}mx.putImageData(im,0,0);c.drawImage(m,0,400,S.U,H0*2);free(m);
      for(var u=560;u<1000;u+=30)for(k=0;k<3;k++)keep(u,R.near(u)+46+k*30,24)}
    function table(x,y,a){c.save();c.translate(x,y);c.rotate(a);c.fillStyle='rgba(10,28,14,.35)';c.fillRect(-11,-8,30,26);[[-14,-13,28,4],[-14,9,28,4],[-14,-6,28,12]].forEach(function(q,i){quad(q[0],q[1],q[2],q[3],sn?'#e6ecf0':i<2?'#7d6a52':'#96826a')});c.strokeStyle='rgba(50,38,24,.5)';c.lineWidth=.7;ln(-14,-2,14,-2);ln(-14,2,14,2);c.restore();keep(x,y,20)}
    function bench(x,y){c.fillStyle='rgba(10,28,14,.35)';c.fillRect(x-9,y+2,24,7);quad(x-12,y-3,24,7,sn?'#e6ecf0':'#8a765c');keep(x,y,16)}
    function patio(x,y){c.save();function sh(){c.beginPath();c.moveTo(x-26,y-26);c.quadraticCurveTo(x-2,y-36,x+24,y-28);c.quadraticCurveTo(x+34,y,x+26,y+30);c.quadraticCurveTo(x,y+38,x-24,y+30);c.quadraticCurveTo(x-34,y+2,x-26,y-26);c.closePath()}
      c.translate(2.5,3);c.fillStyle='rgba(12,28,14,.4)';sh();c.fill();c.translate(-2.5,-3);c.fillStyle='#6f6b58';sh();c.fill();c.clip();for(var j=-4;j<5;j++)for(var i=-4;i<5;i++){var X=x+i*10.5+(j%2)*4.5+(r()-.5)*3,Yy=y+j*9.5+(r()-.5)*3,z=.85+r()*.35,q=5+(r()*2|0),p0=r()*6;c.fillStyle=css(mix([150,145,128],[[178,170,148],[136,134,122],[166,154,130]][r()*3|0],.7));c.beginPath();for(var k=0;k<q;k++){var a=p0+k/q*6.283;c.lineTo(X+Math.cos(a)*5.6*z,Yy+Math.sin(a)*5*z)}c.closePath();c.fill()}
      if(!win)for(j=0;j<26;j++){c.fillStyle='rgba(86,120,46,.5)';c.beginPath();c.arc(x+(r()-.5)*56,y+(r()-.5)*64,.8+r()*1.6,0,7);c.fill()}c.restore();keep(x,y,34)}
    // a big dark tree leaning out over the water, its boughs thin enough to see through
    function leaner(u,near){var fn=near?R.near:R.far,sd=near?-1:1,y=fn(u),tx=u+34*(near?1:-1),ty=y+sd*46,k;c.lineCap='round';c.strokeStyle='rgba(6,20,18,.35)';c.lineWidth=9;c.beginPath();c.moveTo(u+7,y-sd*12+8);c.quadraticCurveTo(u+10,y+sd*18+8,tx+9,ty+10);c.stroke();
      c.strokeStyle='#33291f';c.lineWidth=9;c.beginPath();c.moveTo(u,y-sd*14);c.quadraticCurveTo(u+2,y+sd*16,tx,ty);c.stroke();c.strokeStyle='#5a4a38';c.lineWidth=2.4;c.beginPath();c.moveTo(u-2,y-sd*14);c.quadraticCurveTo(u,y+sd*16,tx-2,ty);c.stroke();
      var tips=[];for(k=0;k<7;k++){var a=(near?-1.57:1.57)+(k/6-.5)*2.7,l=20+r()*20,X=tx+Math.cos(a)*l*1.25,Yy=ty+Math.sin(a)*l*.6-sd*6;tips.push([X,Yy]);c.strokeStyle='#3d3226';c.lineWidth=2.6;c.beginPath();c.moveTo(tx-(tx-u)*.35,ty-(ty-y)*.35);c.quadraticCurveTo(tx,ty-sd*4,X,Yy);c.stroke()}
      tips.push([tx,ty-sd*8],[(tx+u)/2+9,(ty+y)/2]);tips.forEach(function(t,k){put(c,win?treeSprite('oak',sea,(k+(u|0))%9,pp,sn):bushSprite('alder',sea,(k+(u|0))%7,pp,sn),t[0],t[1],win?.4+r()*.2:(9+r()*6)/14,pp,.28,7,8,k%2)});keep(u,y-sd*14,14)}
    function ln(a,b,x,y){c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()}
    function blob(x,y,a,b,s){c.beginPath();for(var k=0;k<=20;k++){var t=k/20*6.283,q=1+Math.sin(t*3+s)*.16+Math.sin(t*5+s*2)*.08;k?c.lineTo(x+Math.cos(t)*a*q,y+Math.sin(t)*b*q):c.moveTo(x+Math.cos(t)*a*q,y+Math.sin(t)*b*q)}c.fill()}
    function cressAt(x,y){if(r()<.62)return;var k=r()*6|0;put(c,get(['cress',k,sn,win,pp.toFixed(2)].join(),function(){return crown(6,S.hash('cress'+k),pp,win?['#24401f','#4f7a38','#86a65a']:['#235a22','#4d9636','#98cc5e'],{m:3,reach:.5,sz:.46,cl:.24,open:.1})}),x,y,.45+r()*.75,pp,.25,1,1.2,r()<.5,.8+r()*.4,.8+r()*.4)}
    // a gabled roof from above: one slope in the light, one in shade
    function cabin(x,y,w,h,lit,dark,line){c.fillStyle='rgba(10,28,28,.36)';c.fillRect(x+8,y+9,w,h);quad(x,y,w,h/2,lit);quad(x,y+h/2,w,h/2,dark);c.strokeStyle=line;c.globalAlpha=sn?.14:.32;c.lineWidth=.8;for(var k=6;k<w;k+=6)ln(x+k,y,x+k,y+h);c.globalAlpha=1;c.lineWidth=1.4;ln(x,y+h/2,x+w,y+h/2);c.strokeStyle='rgba(20,20,18,.5)';c.lineWidth=1;c.strokeRect(x,y,w,h)}
  }
  return{logs:logs,tips:tips,wall:wall,wallR:wallR,trees:spots.filter(function(p){return p.kind}).map(function(p){return{u:p.u,v:p.v,r:p.r}})}}

root.Scene={paint:paint,land:landOf,LANDS:LANDS,rock:rock,crown:crown,css:css,mix:mix,hex:hex};
})(this);
