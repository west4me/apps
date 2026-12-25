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
  // Lane Spring: the blue pool itself, watercress, shady bottomland, clean gravel
  lane:{dens:1.35,tr:[25,43],gap:50,trees:[['sycamore',.5],['oak',.35],['maple',.15]],bushes:[['alder',12],['fern',20]],dry:0,flowers:.3,fc:['#7fa8e8','#7fa8e8','#f7f3e8'],moss:.7,snow:.1,litter:1.1,tuft:.6,
    g:{spring:['#3f6a2c','#659442','#96b95e'],summer:['#264e22','#416e2e','#6b913e'],fall:['#6e4a22','#a06c30','#c9934a'],winter:['#5c4a34','#836d4d','#a89069']},rock:'#8f8d80',bar:'#cfc3a2',barw:1,bars:26,bed:'#b0ab8a',extras:['spring','cress']},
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
    g:{spring:['#5c6844','#85905c','#aaae78'],summer:['#2f6a48','#4f8e58','#80b06c'],fall:['#7a4a2c','#a8703a','#c99b50'],winter:['#6b6650','#8c8568','#a9a184']},rock:'#8b929a',bar:'#a9adb0',barw:1.2,bed:'#93a09c',logs:0,extras:['talus']}};
function landOf(pl){return pl&&LANDS[pl.id]||LANDS.def}

/* Leaf color by season: [shadow, middle, sunlit] */
var LEAF={
  spruce:['#14322b','#2a5546','#5b8a68'],hemlock:['#17372a','#2f5d44','#6a9668'],lodgepole:['#1b3a2c','#38604a','#7a9c68'],cedar:['#1c3a28','#3a5f3a','#7f9a58'],pine:['#1d3f30','#3f6a49','#8bab6c'],ponderosa:['#263d22','#52703a','#a3b364'],jackpine:['#2a3d28','#566a40','#98a062'],juniper:['#27433a','#4d7060','#8aa88c'],
  spring:{maple:[['#4a6a2a','#86a84a','#c6d987'],['#6b4a2e','#a9745a','#dba78e']],oak:[['#55692c','#8fa14b','#cdd18a']],poplar:[['#4c7a2c','#8bb84c','#cfe588'],['#5b7d2e','#9bbd50','#d9e890']],birch:[['#4f7a34','#93bd58','#d3e79a']],aspen:[['#4d7a36','#97c05c','#d6e9a0']],sycamore:[['#526f2f','#8daa50','#cbdb8d']],cottonwood:[['#4c7634','#8fb857','#cfe496']]},
  summer:{maple:[['#1f4a26','#3f7a3a','#82ac56']],oak:[['#24461f','#4a7434','#8ca552']],poplar:[['#1c4422','#38702f','#74a648'],['#234c22','#467a34','#86b252']],birch:[['#2c5a2c','#57904a','#9cc068']],aspen:[['#30602f','#5f9850','#a6c873']],sycamore:[['#2a5328','#578a45','#a0bd69']],cottonwood:[['#2b5a2e','#578f4a','#9cc06a']]},
  fall:{maple:[['#7a2413','#c4481f','#f08a3c'],['#7d1b18','#b9302a','#e8694a'],['#8a4a12','#dd8426','#f7bd58']],oak:[['#57290f','#975026','#c98848']],poplar:[['#8f6a12','#dcae30','#f7da70'],['#8a5410','#d58c26','#f3bd58']],birch:[['#8a6210','#dba62a','#f8d968']],aspen:[['#8f650c','#e3ae24','#fce070']],sycamore:[['#6b4714','#b07d30','#dcb160']],cottonwood:[['#87600f','#d8a42c','#f6d566']]}};
var BUSH={fern:{spring:['#4c7a2a','#8cbc48','#c8e480'],summer:['#2c5c22','#5a9238','#98c45c'],fall:['#7a5a1e','#b8903a','#dcb860'],winter:-1},
  juniper:{spring:['#27433a','#4d7060','#8aa88c'],summer:['#27433a','#4d7060','#8aa88c'],fall:['#27433a','#4d7060','#8aa88c'],winter:['#27433a','#4d7060','#8aa88c']},
  aspenling:{spring:['#4d7a36','#97c05c','#d6e9a0'],summer:['#30602f','#6aa050','#b4d07c'],fall:['#8f650c','#e3ae24','#fce070'],winter:0},
  alder:{spring:['#3f6a30','#7aa34c','#b4cf80'],summer:['#234f28','#47803f','#86ae5a'],fall:['#6b4a16','#a97c2e','#d4ae5c'],winter:0},
  willow:{spring:['#5a7434','#9bb45a','#d2de98'],summer:['#3f6338','#7a9a5c','#b7c98a'],fall:['#8a6414','#cf9f34','#f0cf74'],winter:0},
  sage:{spring:['#4f6250','#8a9b80','#bcc8ac'],summer:['#4d5f4e','#8b9a7e','#bfc8a8'],fall:['#56604a','#94997a','#c3c2a0'],winter:['#4d5c55','#8a978c','#c8d2ce']},
  rhodo:{spring:['#1c4030','#356348','#e39ac0'],summer:['#1a3e2a','#33613f','#6f9860'],fall:['#1c3c2a','#365c40','#728e5c'],winter:['#1e3d31','#3a5e4c','#87a294']}};

/* ---------- Sprites ---------- */
// Leafy crown: a heap of leaf clumps, each lit like a ball, roughened with leaf-sized noise
function crown(R,seed,pp,pal,o){
  o=o||{};var r=S.rng(seed),N=root.Fish.noise(seed+3),n=Math.round(2*R*1.16*pp),c=canvas(n,n),g=c.getContext('2d'),im=g.createImageData(n,n),d=im.data,C=[],i,k,m=o.clumps||26,lo=hex(pal[0]),mi=hex(pal[1]),hi=hex(pal[2]);
  for(i=0;i<m;i++){var a=i*2.399+r()*.5,q=Math.sqrt((i+.4)/m)*.78,cr=(.2+r()*.15)*(o.cr||1);C.push([Math.cos(a)*q,Math.sin(a)*q,cr,(1-q*q)*.55+r()*.12,(r()-.5)*.22])}
  var leaf=(o.leaf||1)*R*.42,x,y;
  for(y=0;y<n;y++)for(x=0;x<n;x++){
    var px=(x+.5)/pp/R-1.16,py=(y+.5)/pp/R-1.16;if(px*px+py*py>1.32)continue;
    var l1=N(px*leaf+20,py*leaf+20),l2=N(px*leaf*2.3+31,py*leaf*2.3+7),rough=(l1-.5)*.11+(l2-.5)*.09,best=-9,bi=-1,bd=0;
    for(k=0;k<m;k++){var q0=C[k],dx=px-q0[0],dy=py-q0[1],rr=q0[2]+rough,z=rr*rr-dx*dx-dy*dy;if(z>0){z=q0[3]+Math.sqrt(z);if(z>best){best=z;bi=k}}}
    if(bi<0)continue;q0=C[bi];var nx=(px-q0[0])/q0[2],ny=(py-q0[1])/q0[2],nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));
    var li=clamp(nx*LX+ny*LY+nz*LZ,-.3,1)*.62+(px*LX+py*LY)*.24+best*.26+(l2-.5)*.42+q0[4];
    var col=li<.42?mix(lo,mi,smooth(-.02,.42,li)):mix(mi,hi,smooth(.42,.95,li));
    if(o.bloom&&l1>.62&&li>.3)col=mix(col,o.bloom,.8);
    if(o.snow&&li+(l1-.5)*.9>.46)col=mix(col,[242,247,251],.92);
    i=(y*n+x)*4;d[i]=col[0];d[i+1]=col[1];d[i+2]=col[2];d[i+3]=255*clamp((best+.02)*9,0,1)}
  g.putImageData(im,0,0);return c}
// Evergreen: whorls of drooping branches, each layer shading the one below
function evergreen(R,seed,pp,pal,o){
  o=o||{};var r=S.rng(seed),N=root.Fish.noise(seed+5),n=Math.round(2*R*1.1*pp),c=canvas(n,n),g=c.getContext('2d'),im=g.createImageData(n,n),d=im.data,lo=hex(pal[0]),mi=hex(pal[1]),hi=hex(pal[2]),Ls=[],i,k,nl=o.layers||6,x,y;
  for(k=0;k<nl;k++){var br=23+Math.floor(r()*4)-k*2,ph=r()*6.28,len=[];for(i=0;i<br;i++)len.push(.80+r()*.27);Ls.push([1-k/nl*.93,br,ph,len])}
  for(y=0;y<n;y++)for(x=0;x<n;x++){
    var px=(x+.5)/pp/R-1.1,py=(y+.5)/pp/R-1.1,q=Math.hypot(px,py);if(q>1.1)continue;
    var a=Math.atan2(py,px)+3.1416,nd=N(px*R*.42+20,py*R*.42+20),nd2=N(px*R*1.05+9,py*R*1.05+30),hit=-1,inn=0,ang=0;
    for(k=nl-1;k>=0;k--){var L=Ls[k],f=((a+L[2])/6.2832*L[1])%L[1],b=Math.floor(f),w=Math.abs(f-b-.5)*2,reach=L[0]*L[3][b]*(1-.27*Math.pow(w,1.3))+(nd-.5)*.10+(nd2-.5)*.13;if(q<reach){hit=k;inn=q/Math.max(.05,L[0]);ang=w;break}}
    if(hit<0)continue;
    var li=.18+inn*.40-ang*.17+(px*LX+py*LY)/Math.max(.25,q)*.27+hit/nl*.2+(nd2-.5)*.42+(nd-.5)*.26,col=li<.45?mix(lo,mi,smooth(-.05,.45,li)):mix(mi,hi,smooth(.45,1.02,li));
    if(o.snow){var sn=smooth(.46,.6,inn-ang*.45+(nd-.5)*.7+(hit===nl-1?.4:0));col=mix(col,mix([205,220,234],[250,252,254],clamp(li,0,1)),sn*.94)}
    i=(y*n+x)*4;d[i]=col[0];d[i+1]=col[1];d[i+2]=col[2];d[i+3]=255}
  g.putImageData(im,0,0);return c}
// Leafless crown
function bare(R,seed,pp,o){
  o=o||{};var r=S.rng(seed),n=2*R*1.12*pp,c=canvas(n,n),g=c.getContext('2d'),col=o.col||'#6d5d50';g.scale(pp,pp);g.translate(R*1.12,R*1.12);g.lineCap='round';
  function limb(x,y,a,l,w,dp){var ex=x+Math.cos(a)*l,ey=y+Math.sin(a)*l,mx=(x+ex)/2+(r()-.5)*l*.22,my=(y+ey)/2+(r()-.5)*l*.22;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(mx,my,ex,ey);g.strokeStyle=dp>2?o.dk||'#5a4b40':dp>1?col:o.lt||'#8a7869';g.lineWidth=w;g.stroke();
    if(o.snow&&dp>1){g.beginPath();g.moveTo(x-w*.2,y-w*.25);g.quadraticCurveTo(mx-w*.2,my-w*.25,ex-w*.2,ey-w*.25);g.strokeStyle='rgba(248,251,253,.9)';g.lineWidth=w*.5;g.stroke()}
    if(dp>0){var k=2+(r()<.45?1:0);for(var i=0;i<k;i++)limb(ex,ey,a+(r()-.5)*1.5,l*(.55+r()*.25),w*.6,dp-1);if(dp>1)limb(mx,my,a+(r()<.5?-1:1)*(.6+r()*.5),l*.55,w*.5,dp-2)}}
  var m=5+Math.floor(r()*2);for(var i=0;i<m;i++)limb(0,0,i/m*6.28+r()*.7,R*.36*(.85+r()*.3),R*.085,3);return c}
// Boulder: a heap of flat faces, plus grain, lichen, moss, a wet line and snow
function rock(R,seed,pp,base,o){
  o=o||{};var r=S.rng(seed),N=root.Fish.noise(seed+9),n=Math.round(2*R*1.22*pp),c=canvas(n,n),g=c.getContext('2d'),im=g.createImageData(n,n),d=im.data,P=[],i,k,m=9+Math.floor(r()*3),x,y,sq=.86+r()*.12;
  for(i=0;i<m;i++){var a=i/m*6.283+(r()-.5)*.55,sl=.9+r()*1.3;P.push([Math.cos(a),Math.sin(a),.80+r()*.26,sl])}
  for(i=0;i<4;i++){a=r()*6.283;P.push([Math.cos(a),Math.sin(a),1.25+r()*.6,.28+r()*.3])}
  for(y=0;y<n;y++)for(x=0;x<n;x++){
    var px=(x+.5)/pp/R-1.22,py=((y+.5)/pp/R-1.22)/sq,g1=N(px*R*.2+20,py*R*.2+20),g2=N(px*R*.5+11,py*R*.5+31),g3=N(px*R*1.2+7,py*R*1.2+3),best=9,bi=0;
    var wx=px+(g2-.5)*.07,wy=py+(g3-.5)*.05;
    for(k=0;k<P.length;k++){var p=P[k],hh=(p[2]-wx*p[0]-wy*p[1])*p[3];if(hh<best){best=hh;bi=k}}
    var top=.62+(g1-.5)*.2,flat=best>top;if(flat)best=top;if(best<=0)continue;
    p=P[bi];var nl=1/Math.hypot(1,p[3]),nx=flat?0:p[0]*p[3]*nl,ny=flat?0:p[1]*p[3]*nl,nz=flat?1:nl,li=clamp(nx*LX+ny*LY+nz*LZ,0,1);
    var v=.62+.86*li+(g3-.5)*.15+(g2-.5)*.17,col=[base[0]*v,base[1]*v,base[2]*v];
    if(o.lichen!==0)col=mix(col,o.warm?[206,166,112]:[196,202,178],smooth(.56,.72,g1*.75+g2*.25)*.5);
    if(o.moss){var ms=smooth(.5,.62,g1*.55+g2*.35+best*.28)*o.moss;col=mix(col,mix([52,84,34],[134,158,72],li+(g3-.5)*.5),ms*.85)}
    if(o.snow&&best+(g2-.5)*.22>.30)col=mix([188,206,224],[251,253,255],clamp(li*1.25+(g3-.5)*.15,0,1));
    if(o.wet&&best<.17)col=mix(col,[22,36,42],.5*(1-best/.17));
    i=(y*n+x)*4;d[i]=col[0];d[i+1]=col[1];d[i+2]=col[2];d[i+3]=255*clamp(best*R*pp*.55,0,1)}
  g.putImageData(im,0,0);return c}
function shadowOf(sp){var k=3,c=canvas(sp.width/k+8,sp.height/k+8),g=c.getContext('2d');g.drawImage(sp,4,4,sp.width/k,sp.height/k);g.globalCompositeOperation='source-in';g.fillStyle='#0b1f22';g.fillRect(0,0,c.width,c.height);
  var b=canvas(c.width,c.height),h=b.getContext('2d');h.globalAlpha=.2;[[-1,0],[1,0],[0,-1],[0,1],[0,0]].forEach(function(o){h.drawImage(c,o[0]*1.1,o[1]*1.1)});free(c);b.k=k;return b}

/* Sprites are kept between runs, so only the first visit to a place pays for them */
var cache={},keys=[];
function get(key,make){if(!cache[key]){var s=make();cache[key]={s:s,sh:shadowOf(s)};keys.push(key);}return cache[key]}
var BR=30; // sprites are drawn for this radius, then scaled
function treeSprite(kind,season,v,pp,sn){return get(['t',kind,season,v,pp.toFixed(2),sn].join(),function(){
  var seed=S.hash(kind+v),win=season==='winter';
  if(kind==='snag')return bare(BR*.8,seed,pp,{snow:sn,col:'#b9b4aa',lt:'#d8d4ca',dk:'#8f897e'});
  if(kind==='spruce'||kind==='hemlock'||kind==='lodgepole')return evergreen(BR,seed,pp,LEAF[kind],{snow:sn,layers:kind==='lodgepole'?5:6});
  if(LEAF[kind])return crown(BR,seed,pp,LEAF[kind],{snow:sn,clumps:kind==='pine'||kind==='ponderosa'?32:kind==='jackpine'?22:44,cr:kind==='pine'?.74:kind==='ponderosa'?.66:.6,leaf:1.5});
  if(win)return bare(BR,seed,pp,kind==='sycamore'?{snow:sn,col:'#d8d2c2',lt:'#efeade',dk:'#a59a86'}:kind==='birch'||kind==='aspen'?{snow:sn,col:'#c9c3b4',lt:'#e6e1d4',dk:'#8d8474'}:sn?{snow:sn,col:'#6d5d50'}:{snow:0,col:'#93877a',lt:'#b3a899',dk:'#6b6056'});
  var P=LEAF[season][kind];return crown(BR,seed,pp,P[v%P.length],{clumps:kind==='oak'?22:kind==='poplar'?34:28,cr:kind==='birch'||kind==='aspen'?.8:1})})}
function bushSprite(kind,season,v,pp,sn){return get(['b',kind,season,v,pp.toFixed(2),sn].join(),function(){var p=BUSH[kind][season],seed=S.hash(kind+'b'+v);if(!p)return bare(14,seed,pp,{col:kind==='willow'?'#b0702f':'#75604e',snow:sn});
  if(kind==='fern')return evergreen(14,seed,pp,p,{layers:3});
  return crown(14,seed,pp,p,{clumps:15,cr:1.05,leaf:1.8,snow:sn,bloom:kind==='rhodo'&&season==='spring'?[226,150,190]:0})})}

/* ---------- The whole still picture ---------- */
function edgePath(c,fn,off,side,wob){c.beginPath();var end=side<0?-200:S.V+200;c.moveTo(-20,end);for(var u=-20;u<=S.U+20;u+=6)c.lineTo(u,fn(u)+off*side+(wob?Math.sin(u/17+off)*wob+Math.sin(u/7.3+off*2)*wob*.45+Math.sin(u/41+off)*wob*.8:0));c.lineTo(S.U+20,end);c.closePath()}
function stamp(c,sp,u,v,k){var w=sp.width/sp.pp*k,h=sp.height/sp.pp*k;c.drawImage(sp,u-w/2,v-h/2,w,h)}
function put(c,e,u,v,k,pp,sh,du,dv){ // sprite with its shadow
  var w=e.s.width/pp*k,h=e.s.height/pp*k;if(sh){c.globalAlpha=sh;var q=e.sh.k/pp*k,sw=e.sh.width*q*1.04,shh=e.sh.height*q*1.04;c.drawImage(e.sh,u-sw/2+du,v-shh/2+dv,sw,shh);c.globalAlpha=1}
  c.drawImage(e.s,u-w/2,v-h/2,w,h)}
function noiseImage(w,h,fn){var k=canvas(w,h),x=k.getContext('2d'),im=x.createImageData(w,h),d=im.data,o=[0,0,0];for(var j=0;j<h;j++)for(var i=0;i<w;i++){fn(i/w*S.U,j/h*S.V,o);var q=(j*w+i)*4;d[q]=o[0];d[q+1]=o[1];d[q+2]=o[2];d[q+3]=255}x.putImageData(im,0,0);return k}

function paint(c,a){ // c is already in river coordinates
  while(keys.length>130){var old=cache[keys[0]];free(old.s);free(old.sh);delete cache[keys.shift()]} // only between scenes, so nothing in use disappears
  var R=a.river,L=a.look,sea=a.season,pl=a.place||{},land=landOf(pl),pp=clamp(a.pp,.8,2.4),win=sea==='winter',r=S.rng(R.seed^77),N=root.Fish.noise(R.seed+21),i,j,u,v,
    cover=win?land.snow:land.snowBy&&land.snowBy[sea]||0,sn=cover>.4&&win?1:0,G=land.g[sea].map(hex),SN=SNOW.map(hex),dry=hex(land.dryc&&land.dryc[sea]||(win?land.g.winter[2]:'#c0a75c')),id=pl.id||'def';
  var stone=hex(land.rock),barc=hex(land.bar),bedc=hex(land.bed),barw=land.barw||1,tr=land.tr||[18,38];

  /* Water over its bed */
  var W=[L.deep,mix(L.mid,L.deep,.5),L.mid,mix(mix(L.lite,L.mid,.55),bedc,.16),mix(L.lite,bedc,.3)],bed=bedc.map(function(x){return x*1.12});
  var bed0=noiseImage(700,300,function(u,v,o){
    var n=N(u*.021+3,v*.036+3),n2=N(u*.075+9,v*.11+9),q=clamp(R.depth(u,v)*5.2-.4+(n-.5)*.55,0,4),b=q|0,f=smooth(.22,.78,q-b),c0=W[4-b],c1=W[Math.max(0,3-b)],sh=clamp(1-q/2.6,0,1)*.44,lt=1+(n2-.5)*.10*(.4+sh*2);
    for(var k=0;k<3;k++){var x=c0[k]+(c1[k]-c0[k])*f;x+=(bed[k]*(.72+n2*.5)-x)*sh*(.35+n*.6);o[k]=clamp(x*lt,0,255)}});c.drawImage(bed0,0,0,S.U,S.V);free(bed0);
  // stones on the bottom, clearer where it's shallow
  var peb=[0,1,2,3,4,5].map(function(k){return get(['p',k,id,pp.toFixed(2)].join(),function(){return rock(8,900+k*7,pp,mix(mix(barc,stone,[.1,.5,.25,.8,.4,0][k]),[[0,0,0],[255,255,255]][k%2],[.12,.05,.02,.1,.1,.12][k]),{lichen:0})})});
  for(i=0;i<620;i++){u=r()*S.U;v=R.far(u)+r()*(R.near(u)-R.far(u));var dp=R.depth(u,v);if(dp>.62||!R.wet(u,v,3))continue;put(c,peb[i%6],u,v,.22+r()*r()*.75,pp,0);}
  // a wash over them so they sit under water
  c.globalAlpha=.5;var wash=noiseImage(350,150,function(u,v,o){var q=clamp(R.depth(u,v)*5.2-.4,0,4),b=Math.min(3,q|0),f=q-b,c0=W[4-b],c1=W[3-b];for(var k=0;k<3;k++)o[k]=c0[k]+(c1[k]-c0[k])*f});c.drawImage(wash,0,0,S.U,S.V);free(wash);c.globalAlpha=1;
  if(pl.weeds||id==='slough'){c.lineCap='round';for(i=0;i<(pl.weeds?120:40);i++){u=r()*S.U;v=R.far(u)+24+r()*(R.near(u)-R.far(u)-50);if(!R.wet(u,v,16))continue;var n0=9+r()*9|0;
    for(j=0;j<n0;j++){var x0=u+(r()-.5)*38,y0=v+(r()-.5)*22,l0=26+r()*46,b1=(r()-.5)*8;c.strokeStyle=['rgba(38,84,52,.42)','rgba(84,128,66,.34)','rgba(24,66,50,.46)'][j%3];c.lineWidth=1.2+r()*2;c.beginPath();c.moveTo(x0,y0);c.bezierCurveTo(x0+l0*.35,y0+b1,x0+l0*.65,y0-b1,x0+l0,y0+b1*.6);c.stroke()}}}

  /* Ground, painted once for both banks. Snow lies in drifts, and only as deep as the place gets it. */
  var soil=mix(G[0],[92,74,50],.45),lush=hex(win?'#8d8358':sea==='fall'?'#9a9048':'#5c9344'),lim=.5+(.5-cover)*.62,ground=noiseImage(1050,450,function(u,v,o){
    var n=N(u*.016+40,v*.022+40)*.6+N(u*.06+7,v*.07+7)*.4,n2=N(u*.13+3+v*.05,v*.15+3-u*.04)*.6+N(u*.31+9-v*.1,v*.33+7+u*.1)*.4,n3=N(u*.012+80,v*.016+80)*.8+N(u*.05+30,v*.06+50)*.2,t=n*.8+n2*.3-.05,q=t<.5?mix(G[0],G[1],smooth(.05,.5,t)):mix(G[1],G[2],smooth(.5,.95,t)),k;
    q=mix(q,dry,smooth(.62-land.dry*.55,.95-land.dry*.4,n3+(n2-.5)*.10)*(.35+land.dry*.65));if(n3<.27)q=mix(q,soil,smooth(.27,.12,n3)*(land.dry>.7?.3:.6));
    if(land.strip){var dist=v<300?R.far(u)-v:v-R.near(u);q=mix(q,mix(lush,G[1],n2*.35),land.strip*(1-smooth(26,52,dist+(n-.5)*46))*(win?.5:1))}
    var wh=cover>=1?1:cover?smooth(lim-.035,lim+.045,n3*.8+n*.2+(n2-.5)*.10):0,tx=.20;
    if(wh>0){var gx=N(u*.026+40.4,v*.036+40.4)-N(u*.026+40,v*.036+40),li=.62+gx*2.3+(n2-.5)*.06,w=li<.6?mix(SN[0],SN[1],smooth(.1,.6,li)):mix(SN[1],SN[2],smooth(.6,.9,li));q=mix(q,w,wh);tx=.20-.17*wh}
    for(k=0;k<3;k++)o[k]=q[k]*(1+(n2-.5)*tx)});
  function barAt(u,side){return land.bars?land.bars*smooth(.42,.72,N(u*.0062+(side<0?4:27),7)):0} // wide gravel bars come and go along the bank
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

  /* A downed log or two, half in the water */
  var logs=[],tips=[],nl=land.logs===undefined?(land.dens>.6?2:1):land.logs;for(i=0;i<nl;i++){u=nl>2?200+(i+r()*.7)*1000/nl:170+r()*300+i*(430+r()*200);if(R.rocks.every(function(o){return Math.hypot(o.u-u,o.v-R.far(u)-14)>o.r+46}))log(u,R.far(u)-2,.28+r()*.5,70+r()*46,5+r()*3.4)}
  function log(u,v,an,len,w){logs.push(u);tips.push({u:u+Math.cos(an)*len*.42,v:v+Math.sin(an)*len*.42,r:w+5,log:1});c.save();c.translate(u,v);c.rotate(an);c.fillStyle='rgba(6,24,28,.3)';c.beginPath();c.ellipse(5,w+3,len*.52,w*.95,0,0,7);c.fill();
    var g=c.createLinearGradient(0,-w,0,w);g.addColorStop(0,sn?'#f2f6fa':'#b09a7e');g.addColorStop(sn?.42:.35,sn?'#dfe8f0':'#8b745a');g.addColorStop(sn?.5:.6,'#6e5a45');g.addColorStop(1,'#3b2f25');c.fillStyle=g;c.beginPath();c.moveTo(-len/2,-w);c.quadraticCurveTo(0,-w*1.12,len/2,-w*.72);c.lineTo(len/2,w*.7);c.quadraticCurveTo(0,w*1.1,-len/2,w);c.closePath();c.fill();
    c.fillStyle='#c6ab84';c.beginPath();c.ellipse(-len/2,0,w*.38,w,0,0,7);c.fill();c.strokeStyle='rgba(90,66,40,.7)';c.lineWidth=.7;c.beginPath();c.ellipse(-len/2,0,w*.22,w*.6,0,0,7);c.stroke();
    c.strokeStyle='rgba(50,38,26,.45)';c.lineWidth=.8;for(var q=0;q<9;q++){var y=(q/8-.5)*w*1.5,x=-len*.44+r()*len*.4;c.beginPath();c.moveTo(x,y);c.lineTo(x+len*(.15+r()*.3),y+(r()-.5));c.stroke()}
    c.strokeStyle='#6a5641';c.lineCap='round';for(q=0;q<3;q++){x=(r()-.2)*len*.5;y=r()<.5?-1:1;c.lineWidth=2.2;c.beginPath();c.moveTo(x,y*w*.7);c.lineTo(x+7+r()*7,y*(w+7+r()*8));c.stroke()}c.restore()}

  /* Boulders in the river */
  R.rocks.forEach(function(o){var e=get(['r',o.s,Math.round(o.r),sn,id,pp.toFixed(2)].join(),function(){return rock(o.r*1.1,o.s+31,pp,stone,{wet:1,snow:sn,moss:sn?0:land.moss,warm:land.warm})});put(c,e,o.u,o.v,1,pp,.42,o.r*.28,o.r*.24)});

  /* Bushes and trees. A strip beside the far bank stays open for the animals. */
  var spots=[],kinds=land.trees,farD=R.far(700),gap=land.gap||52;
  function shoreRock(u,v,rad,col,mossy){var ee=get(['l',(u*7|0)%6,id,sn,col?col.join('.'):'',pp.toFixed(2)].join(),function(){return rock(rad>22?34:12,500+((u*7|0)%6)*13,pp,col||stone,{snow:sn,moss:sn?0:(mossy===undefined?land.moss*.8:mossy),warm:land.warm})});put(c,ee,u,v,rad/(rad>22?34:12),pp,.36,rad*.3,rad*.26);spots.push({u:u,v:v,r:rad*.9,skip:1})}
  var EX=extras();(land.extras||[]).forEach(function(k){EX[k]()});
  function pick(q){var t=0;for(var k=0;k<kinds.length;k++){t+=kinds[k][1];if(q<=t)return kinds[k][0]}return kinds[0][0]}
  function clear(u,v,rad){return spots.every(function(p){return Math.hypot(p.u-u,p.v-v)>(p.r+rad)*(p.b||rad<16?.8:.7)})}
  var size=(tr[0]+tr[1])/56,nt=0,want=Math.round((58+Math.max(0,farD-90)*.42)*land.dens/Math.max(.55,size));
  for(i=0;i<want*8&&nt<want;i++){u=r()*S.U;var far=r()<(farD>150?.74:.6),rad=(tr[0]+r()*(tr[1]-tr[0]))*(pl.creek?.94:1);
    if(land.back)v=far?r()*Math.max(8,farD-gap):S.V-6+r()*20;
    else if(land.line)v=far?R.far(u)-gap-rad*.7-Math.pow(r(),3)*farD:R.near(u)+34+rad*.55+Math.pow(r(),2)*62;
    else v=far?R.far(u)-gap-rad*.72-barAt(u,-1)*.6-r()*Math.max(26,farD-20):R.near(u)+Math.max(34,gap-14)+barAt(u,1)*.7+rad*.45+r()*62;
    if(v<-rad||v>S.V+rad)continue;
    if((land.open||land.dens<.4&&!land.line)&&N(u*.0075+13,(far?0:9)+3)<.48)continue;if(clear(u,v,rad)){spots.push({u:u,v:v,r:rad,kind:pick(r()),k:r()*5|0});nt++}}
  land.bushes.forEach(function(B){for(i=0,j=0;i<B[1]*8&&j<B[1];i++){u=r()*S.U;far=r()<.62;rad=(B[0]==='sage'?5:B[0]==='fern'?5:7)+r()*7;v=far?R.far(u)-40-barAt(u,-1)-r()*Math.max(20,farD-30):R.near(u)+25+barAt(u,1)+r()*62;if(v<-10||v>S.V+10||!clear(u,v,rad))continue;if(BUSH[B[0]][sea]===-1){j++;continue}spots.push({u:u,v:v,r:rad,b:B[0],k:r()*4|0});j++}});
  // loose rock on shore
  for(i=0;i<(land.land||7);i++){u=r()*S.U;far=r()<.62;v=far?R.far(u)-40-barAt(u,-1)-r()*Math.max(16,farD-40):R.near(u)+30+barAt(u,1)+r()*50;rad=4+r()*r()*13;if(clear(u,v,rad))shoreRock(u,v,rad)}
  spots.sort(function(a,b){return a.v-b.v}).forEach(function(p){if(p.skip)return;
    if(p.b)put(c,bushSprite(p.b,sea,p.k,pp,sn),p.u,p.v,p.r/14,pp,win&&!BUSH[p.b].winter?.18:.36,p.r*.34,p.r*.3);
    else{var thin=p.kind==='snag'||win&&LEAF[p.kind]===undefined;put(c,treeSprite(p.kind,sea,p.k,pp,sn),p.u,p.v,p.r/BR,pp,thin?.22:.4,p.r*.5,p.r*.42)}});

  /* The things you'd know a place by */
  function extras(){
    function keep(u,v,rad){spots.push({u:u,v:v,r:rad,skip:1})}
    function wavy(y0,amp,w,col,al){c.strokeStyle=css(col,al);c.lineWidth=w;c.beginPath();for(var u=-10;u<=S.U+10;u+=14){var y=y0(u);u<0?c.moveTo(u,y):c.lineTo(u,y)}c.stroke()}
    function shade(fn,al){c.save();c.translate(3.5,4);c.globalAlpha=al||.28;c.fillStyle=c.strokeStyle='#0b1f22';fn(1);c.restore();c.globalAlpha=1;fn(0)}
    function quad(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
    return{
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
    // the spring itself: a blue pool in a ring of stone, running down to the creek
    spring:function(){var u=735+r()*60,v=Math.max(54,farD-86),e=u+62,w=[[40,mix(lush,[20,50,20],.3)],[34,[120,126,112]],[28,[38,128,134]]];
      w.forEach(function(p,n){c.strokeStyle=css(p[1],n?1:.5);c.lineWidth=[34,24,17][n];c.lineCap='round';c.beginPath();c.moveTo(u+10,v+14);c.bezierCurveTo(u+8,v+54,e+10,v+40,e,R.far(e)+7);c.stroke()});
      [[52,38,w[0][1],.5],[42,30,[60,140,140],1]].forEach(function(p){c.fillStyle=css(p[2],p[3]);c.beginPath();c.ellipse(u,v,p[0],p[1],0,0,7);c.fill()});
      var g=c.createRadialGradient(u-2,v-2,2,u,v,40);g.addColorStop(0,'#0c4f78');g.addColorStop(.42,'#1b86a4');g.addColorStop(.8,'#59b9b8');g.addColorStop(1,'#8fcbb6');c.fillStyle=g;c.beginPath();c.ellipse(u,v,39,27,0,0,7);c.fill();
      for(var k=0;k<26;k++){var a=k/26*6.283;if(a>1.15&&a<2)continue;shoreRock(u+Math.cos(a)*45,v+Math.sin(a)*32,5+r()*4)}for(k=0;k<34;k++){a=r()*6.283;cressAt(u+Math.cos(a)*(33+r()*5),v+Math.sin(a)*(22+r()*4))}keep(u,v,58);keep(u+36,v+50,26);keep(e,R.far(e)-24,26)},
    cress:function(){for(var k=0;k<58;k++){var u=r()*S.U,up=r()<.62;if(N(u*.014+3,up?2:8)<.47)continue;for(var q=0;q<9;q++)cressAt(u+(r()-.5)*34,up?R.far(u)+r()*11:R.near(u)-r()*8)}}};
    function ln(a,b,x,y){c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()}
    function blob(x,y,a,b,s){c.beginPath();for(var k=0;k<=20;k++){var t=k/20*6.283,q=1+Math.sin(t*3+s)*.16+Math.sin(t*5+s*2)*.08;k?c.lineTo(x+Math.cos(t)*a*q,y+Math.sin(t)*b*q):c.moveTo(x+Math.cos(t)*a*q,y+Math.sin(t)*b*q)}c.fill()}
    function cressAt(x,y){c.fillStyle='rgba(8,40,30,.3)';c.beginPath();c.arc(x+1,y+1.2,2.6,0,7);c.fill();c.fillStyle=win?['#4f8a3c','#6da04c','#3f7434'][r()*3|0]:['#5aa83c','#86c653','#3f8a34'][r()*3|0];c.beginPath();c.arc(x,y,1.6+r()*1.4,0,7);c.fill()}
    // a gabled roof from above: one slope in the light, one in shade
    function cabin(x,y,w,h,lit,dark,line){c.fillStyle='rgba(10,28,28,.36)';c.fillRect(x+8,y+9,w,h);quad(x,y,w,h/2,lit);quad(x,y+h/2,w,h/2,dark);c.strokeStyle=line;c.globalAlpha=sn?.14:.32;c.lineWidth=.8;for(var k=6;k<w;k+=6)ln(x+k,y,x+k,y+h);c.globalAlpha=1;c.lineWidth=1.4;ln(x,y+h/2,x+w,y+h/2);c.strokeStyle='rgba(20,20,18,.5)';c.lineWidth=1;c.strokeRect(x,y,w,h)}
  }
  return{logs:logs,tips:tips,trees:spots.filter(function(p){return p.kind}).map(function(p){return{u:p.u,v:p.v,r:p.r}})}}

root.Scene={paint:paint,land:landOf,LANDS:LANDS,rock:rock,crown:crown,css:css,mix:mix,hex:hex};
})(this);
