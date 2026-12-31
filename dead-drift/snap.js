/* Dead Drift: the snapshots in the logbook's Wildlife tab. Each one is what the angler's camera saw: the animal as it looks from the near bank, with the
   river it was on behind it, in the season, weather and light of the moment it turned up. The animals are cut from public domain photographs (see
   animals/CREDITS.txt); everything around them is painted here, from the same colors scene.js uses, far things softer than near ones as a long lens has it. */
(function(root){
'use strict';
var S=root.Sim,C=root.Scene,clamp=S.clamp,smooth=S.smooth,mix=C.mix,css=C.css,hex=C.hex,W=900,H=600,Q=3; // Q: how much smaller the soft background is painted
function canvas(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}
function free(c){c.width=c.height=0}

/* How each animal is framed. at: bank (standing on the far bank), swim (cut off at the waterline), wade (legs in the water), air, or under (in the river,
   seen from above). coat: puts back color that its photograph lost. w: how much of the picture's width it takes. in: its length, which sets how tall the grass around it looks. */
var SHOTS={
  whitetail:{at:'bank',w:.5,in:62,coat:[.95,.82,.68]},muledeer:{at:'bank',w:.5,in:64},elk:{at:'bank',w:.6,in:92},moose:{at:'bank',w:.62,in:108},bison:{at:'bank',w:.6,in:115},pronghorn:{at:'bank',w:.5,in:54},
  bighorn:{at:'bank',w:.5,in:60},blackbear:{at:'bank',w:.5,in:60},grizzly:{at:'bank',w:.54,in:78},cow:{at:'bank',w:.62,in:96},wolf:{at:'bank',w:.52,in:64},sitkadeer:{at:'bank',w:.46,in:54},islandwolf:{at:'bank',w:.5,in:50},
  coyote:{at:'bank',w:.48,in:46},fox:{at:'bank',w:.5,in:41},raccoon:{at:'bank',w:.46,in:34},armadillo:{at:'bank',w:.42,in:26},marmot:{at:'bank',w:.42,in:22},turkey:{at:'bank',w:.5,in:40},crane:{at:'bank',w:.5,in:40},
  heron:{at:'wade',w:.5,in:34,sink:.07},mallard:{at:'swim',w:.44,in:23,sink:.03},merganser:{at:'swim',w:.46,in:25,sink:.05},goose:{at:'swim',w:.5,in:38,sink:.02},swan:{at:'swim',w:.52,in:56,sink:.03},
  otter:{at:'swim',w:.4,in:30,sink:.05},beaver:{at:'swim',w:.44,in:34,sink:.06},sockeye:{at:'under',w:.58,in:24,draw:1},coho:{at:'under',w:.58,in:26,draw:1},pink:{at:'under',w:.56,in:20,draw:1},chum:{at:'under',w:.58,in:27,draw:1},
  eagle:{at:'air',w:.58,in:82},goldeneagle:{at:'air',w:.5,in:80},osprey:{at:'air',w:.5,in:66},redtail:{at:'air',w:.5,in:50},vulture:{at:'air',w:.52,in:69},pelican:{at:'air',w:.54,in:90},raven:{at:'air',w:.46,in:47},
  crow:{at:'bank',w:.34,in:18},magpie:{at:'bank',w:.42,in:18},kingfisher:{at:'air',w:.42,in:18},swallow:{at:'air',w:.34,in:10}},TALLEST={bank:405,wade:430,swim:330,air:420,under:400};

/* What stands behind the river at each place. hills: [kind, height, color, haze], farthest first. wood: how thick the trees are. made: things people built, and rock. */
var WHITE='#eef3f7',VIEW={
  def:{hills:[['ridge',210,'#5d7a62',.5],['ridge',130,'#48683f',.2]],wood:.9},
  rapidan:{hills:[['ridge',330,'#4f6e4e',.35]],wood:1.7,stones:9},
  slough:{hills:[['peaks',330,'#77797c',.42],['ridge',120,'#8f9660',.25]],wood:.16,far:1},
  northfork:{hills:[['ridge',300,'#54704a',.3]],wood:1,made:['bluff']},
  ausable:{hills:[],wood:1.8,made:['deadfall']},
  madison:{hills:[['peaks',250,'#7d8089',.5],['ridge',130,'#a8966a',.25]],wood:.14,far:1,stones:5},
  platte:{hills:[['peaks',300,'#a58672',.3],['domes',210,'#c79a80',.1]],wood:.55,stones:5},
  battenkill:{hills:[['ridge',250,'#5f7f78',.5],['ridge',150,'#527248',.2]],wood:.5,made:['sugarhouse','wall']},
  henrysfork:{hills:[['peaks',290,'#7a828e',.55]],wood:1.4,far:1,made:['rails']},
  kern:{hills:[['peaks',250,'#b8ad9c',.35],['domes',150,'#cfc5b2',.12]],wood:.28,stones:4},
  lane:{hills:[['ridge',380,'#4e6a40',.12]],wood:1.6,made:['ledges']},
  crane:{hills:[['ridge',130,'#71844e',.35]],wood:.5,made:['bales']},
  timber:{hills:[['strips',250,'#6f9a4c',.15]],wood:.22,made:['wire']},
  black:{hills:[['ridge',210,'#4b6248',.35]],wood:.6,stones:4},
  willow:{hills:[['bluffs',370,'#a5684f',.12]],wood:.8,stones:6},
  herman:{hills:[['peaks',400,'#858c96',.22]],wood:.45,small:1,stones:7},
  firehole:{hills:[['ridge',170,'#55704e',.35]],wood:.7,far:1,fog:.3},
  taylor:{hills:[['domes',390,'#a98a7c',.25],['ridge',200,'#3f5b45',.2]],wood:1.2,stones:8},
  springcreek:{hills:[['ridge',300,'#3f5f4c',.35]],wood:.3,far:1,stones:2},
  thorofare:{hills:[['peaks',390,'#857a6e',.3],['ridge',170,'#46604a',.25]],wood:.9,stones:7},
  eagle:{hills:[['ridge',320,'#39564c',.5]],wood:2,made:['deadfall'],fog:.35}};

/* The sky by time of day: [time, top, bottom] */
var SKY=[[0,[122,142,186],[250,204,176]],[.12,[104,152,204],[242,222,198]],[.3,[74,136,204],[190,216,232]],[.7,[78,138,202],[196,216,226]],[.86,[98,132,184],[250,204,146]],[1,[84,88,142],[238,142,112]]];
function skyAt(t){var i=1;while(i<SKY.length-1&&SKY[i][0]<t)i++;var a=SKY[i-1],b=SKY[i],f=clamp((t-a[0])/(b[0]-a[0]),0,1);return[mix(a[1],b[1],f),mix(a[2],b[2],f)]}

/* ---------- One picture ----------
   o: id (animal), p (river id, or '' for today's water), s (season), t (time of day, 0 to 1), c (cloud), r (rain), n (snow), k (how many there were),
   v (a number that makes this picture its own). cut: the animal, already loaded. */
function paint(o,cut){
  var A=SHOTS[o.id];if(A.draw)cut=fromAbove(o.id);var night=o.s==='night',sea=night?'summer':o.s,pl=S.riverById(o.p),land=C.land(pl),V=VIEW[o.p]||VIEW.def,r=S.rng(o.v||7),N=root.Fish.noise((o.v||7)%9973+3),win=sea==='winter',
    cloud=clamp(o.c||0,0,1),rain=o.r||0,snow=o.n||0,t=night?.5:o.t,G=land.g[sea].map(hex),dry=hex(land.dryc&&land.dryc[sea]||(win?land.g.winter[2]:'#c0a75c')),cover=win?land.snow:land.snowBy&&land.snowBy[sea]||0,sn=win&&cover>.4,
    deepSnow=win&&cover>.55,water=pl&&pl.water||[62,124,132],sky=skyAt(t),gray=smooth(.4,.85,cloud),low=Math.max(1-smooth(.04,.26,t),smooth(.7,.93,t))*(night?0:1-gray),flip=r()<.5;
  sky=[mix(sky[0],[158,170,182],gray*.92),mix(sky[1],[206,212,216],gray*.92)];if(snow>.2)sky=[mix(sky[0],[190,198,206],.7),mix(sky[1],[222,227,231],.7)];
  var haze=mix(sky[1],[226,232,236],.25),air=A.at==='air',swim=A.at==='swim'||A.at==='wade',aw=Math.min(A.w*W,TALLEST[A.at]*cut.width/cut.height)*(A.at==='bank'?.9:1),ah=aw*cut.height/cut.width,px=aw/A.in; // px: picture units to the inch, at the animal
  // where the far trees meet the ground, and where the ground meets the water
  var base=air?H+70:swim?122+r()*20:300,edge=air?H*2:swim?base+46:H-88,feet=edge-26,zoom=clamp(px/6.5,.85,1.7),soft=clamp(px/5,air?2:1.4,2.6);

  /* ----- Things people made ----- */
  function box(){return base+4}
  var MADE={
    sugarhouse:function(){var s=zoom*.95,u=W*(x>W/2?.13:.87)+(r()-.5)*40;u=W*(r()<.5?.14:.86);var y=box()+6,w=190*s,h=74*s;b.fillStyle='#6a5138';b.fillRect(u-w/2,y-h,w,h);b.fillStyle='#8a6c4a';for(var i=0;i<12;i++)b.fillRect(u-w/2+i*w/12,y-h,w/26,h);b.fillStyle='#2e241c';b.fillRect(u-w*.1,y-h*.72,w*.2,h*.72);b.fillStyle=sn?'#eef3f8':'#a23a2c';b.beginPath();b.moveTo(u-w*.58,y-h*.94);b.lineTo(u-w*.46,y-h*1.85);b.lineTo(u+w*.46,y-h*1.85);b.lineTo(u+w*.58,y-h*.94);b.fill();b.fillStyle='#6a5138';b.fillRect(u-w*.13,y-h*2.1,w*.26,h*.3);b.fillStyle=sn?'#eef3f8':'#a23a2c';b.beginPath();b.moveTo(u-w*.18,y-h*2.08);b.lineTo(u,y-h*2.4);b.lineTo(u+w*.18,y-h*2.08);b.fill()},
    wall:function(){for(var k=0;k<2;k++)for(var u=-10;u<W+10;u+=13)dab(u+r()*6,box()+34-k*13+(r()-.5)*5,9+r()*5,7+r()*3,mix([120,122,118],r()<.5?[186,184,172]:[70,72,70],r()*.6));if(sn){b.strokeStyle='#f1f5f9';b.lineWidth=9;b.beginPath();b.moveTo(0,box()+14);b.lineTo(W,box()+14);b.stroke()}},
    rails:function(){var y=box()+30,s=96*zoom,k;for(k=-1;k<W/s+1;k++){var a=k*s,z=k%2?11:-11;[0,16,32].forEach(function(e){line(a-8,y-e*zoom+z*.3,a+s+8,y-e*zoom-z*.3,8*zoom,[112,98,82]);line(a-8,y-e*zoom+z*.3-2,a+s+8,y-e*zoom-z*.3-2,3*zoom,sn?[240,244,248]:[184,170,148])});line(a-13,y+9,a+13,y-46*zoom,7*zoom,[126,112,94]);line(a+13,y+9,a-13,y-46*zoom,7*zoom,[104,90,74])}},
    wire:function(){var y=box()+36,s=150*zoom;for(var k=0;k<W/s+1;k++)line(k*s-40,y+6,k*s-38,y-48*zoom,8*zoom,[136,120,98]);[14,30,43].forEach(function(e){line(-9,y-e*zoom,W+9,y-e*zoom,1.6,[92,92,88])})},
    bales:function(){for(var k=0;k<4;k++){var u=(k+.2+r()*.6)/4*W,s=(30+r()*8)*zoom,y=box()+10+r()*18;dab(u+6,y,s*1.1,s*.2,[70,64,40]);b.fillStyle=win?'#a8925f':'#cdaa66';b.beginPath();b.ellipse(u,y-s*.72,s,s*.76,0,0,7);b.fill();b.fillStyle=win?'#8c784e':'#a98a4e';b.beginPath();b.ellipse(u+s*.3,y-s*.7,s*.56,s*.7,0,0,7);b.fill();b.strokeStyle='rgba(90,70,36,.6)';b.lineWidth=2;b.beginPath();b.ellipse(u+s*.3,y-s*.7,s*.3,s*.4,0,0,7);b.stroke()}},
    bluff:function(){face([206,198,176],210*zoom)},
    ledges:function(){face([176,170,150],120*zoom);face([150,146,130],230*zoom)},
    deadfall:function(){for(var k=0;k<3;k++){var u=r()*W,l=(150+r()*160)*zoom,y=box()+30+r()*26,a=(r()-.5)*.22;line(u,y,u+l,y+Math.sin(a)*l,15*zoom,[74,60,48]);line(u,y-4,u+l,y+Math.sin(a)*l-4,5*zoom,sn?[238,243,248]:land.moss>.6?[110,134,62]:[142,122,98])}}};

  /* ----- Everything out of focus, painted small ----- */
  var bk=canvas(W/Q,H/Q),b=bk.getContext('2d');b.scale(1/Q,1/Q);
  var g=b.createLinearGradient(0,0,0,Math.min(H,base+20));g.addColorStop(0,css(sky[0]));g.addColorStop(1,css(sky[1]));b.fillStyle=g;b.fillRect(0,0,W,H);clouds();
  V.hills.forEach(function(q,i){hill(q,i)});
  var rock0=/bluff|ledges/;if(!air)(V.made||[]).forEach(function(k){if(rock0.test(k))MADE[k]()}); // rock faces stand behind the trees
  if(!air||V.wood>.3)trees();
  if(!air){lay(b,Q,base-4,Math.min(H,edge+8),1);(V.made||[]).forEach(function(k){if(!rock0.test(k))MADE[k]()});bushes(b,base+2,base+(edge-base)*.42,.9)}
  if(V.fog||o.t<.2&&!night&&cloud<.7&&!win){g=b.createLinearGradient(0,base-190,0,base+60);g.addColorStop(0,css(haze,0));g.addColorStop(.75,css(mix(haze,[255,255,255],.3),(V.fog||0)+(o.t<.2?.42:0)));g.addColorStop(1,css(haze,0));b.fillStyle=g;b.fillRect(0,base-190,W,250)}
  blur(bk,Math.max(1,Math.round(soft)));

  /* ----- The picture itself ----- */
  var cv=canvas(W,H),c=cv.getContext('2d');c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.lineCap='round';
  if(A.at==='under')riverbed();else c.drawImage(bk,0,0,W,H);
  var x=W*(.5+(flip?-1:1)*(.03+r()*.05)),y=air?H*(.40+r()*.07):A.at==='under'?H*.5:swim?A.at==='wade'?H*.86:clamp(H*.63+ah*.30,0,H*.84):feet;
  var beast=grade(cut,aw,ah);
  if(air){others();wrap(beast,x-aw/2,y-ah/2,aw,ah);stamp(beast,x-aw/2,y-ah/2,aw,ah)}
  else if(A.at==='under'){others();deep();ripples(0,1.1)}
  else if(swim){others();surface(edge-4);afloat(beast,x,y,aw,ah)}
  else{
    // the strip of bank that's in focus fades in toward the animal's feet
    var gd=canvas(W/2,H/2),q=gd.getContext('2d');q.scale(.5,.5);lay(q,2,feet-90,H,2);q.globalCompositeOperation='destination-in';g=q.createLinearGradient(0,feet-86,0,feet-26);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'#000');q.fillStyle=g;q.fillRect(0,0,W,H);c.drawImage(gd,0,0,W,H);free(gd);
    var X0=x-aw/2,Y0=feet-ah+9,F=soles(beast,X0,Y0,aw,ah);
    others();grass(feet-70,feet-3);shadow(X0,Y0,F);wrap(beast,X0,Y0,aw,ah);stamp(beast,X0,Y0,aw,ah);bury(F);grass(feet+1,edge+2,1);clump();rim();surface(edge)}
  free(beast);
  if(!air&&A.at!=='under')near();
  light();weather();finish();free(bk);return cv;

  function stamp(im,x,y,w,h){c.drawImage(im,x,y,w,h)}

  /* ----- Sky and land ----- */
  function clouds(){if(night)return;var w=W/6|0,h=Math.max(20,Math.min(H,base)/6|0),k=canvas(w,h),q=k.getContext('2d'),im=q.createImageData(w,h),d=im.data,i,j,am=.62-cloud*.34;
    for(j=0;j<h;j++)for(i=0;i<w;i++){var pf=1+(1-j/h)*1.4,n=N(i*.036*pf+3,j*.12+3)*.6+N(i*.10*pf+30,j*.26+9)*.28+N(i*.27+7,j*.6+3)*.12,a=smooth(am,am+.2,n),z=(j*w+i)*4,l=gray>.5?mix([170,180,190],[226,231,234],n):mix(mix(sky[1],[176,188,202],.6),[255,252,246],smooth(am+.03,am+.26,n));d[z]=l[0];d[z+1]=l[1];d[z+2]=l[2];d[z+3]=255*a*(gray>.5?.7:.9)}
    q.putImageData(im,0,0);b.imageSmoothingEnabled=true;b.drawImage(k,0,0,W,Math.min(H,base)+10);free(k)}
  function hill(q,i){var kind=q[0],top=q[1]*(air?.75:1),col=hex(q[2]),hz=q[3]*(1+(gray+rain)*.35),w=W/Q|0,y1=Math.min(H,base+6)/Q|0,y0=Math.max(0,(base-top*1.15)/Q|0),h=y1-y0;if(h<2)return;
    var k=canvas(w,h),x0=k.getContext('2d'),im=x0.createImageData(w,h),d=im.data,sd=i*50+o.v%40,u,v,lx=low>.2&&t>.5?-1:1;
    if(kind!=='peaks'&&kind!=='domes'&&kind!=='bluffs'){col=win?mix(col,deepSnow?[206,214,222]:[128,112,92],deepSnow?.62:.6):sea==='fall'?mix(col,[186,122,54],land.trees.some(function(a){return C.LEAF.fall[a[0]]})?.5:.12):sea==='spring'?mix(col,[150,178,96],.3):col}
    function line(u){var a=u*Q/W; // how high the skyline stands, 0 to 1
      if(kind==='peaks'){var s=0,am=1,f=1.5,tt=0;for(var j=0;j<4;j++){s+=(1-Math.abs(N(a*f*2.2+sd+j*9,j*7+i)*2-1))*am;tt+=am;am*=.48;f*=2.1}return .36+.64*Math.pow(s/tt,1.45)}
      if(kind==='domes'){var m=0;for(j=0;j<6;j++){var cx=(j+N(j*3.3+sd,5)*1.2-.2)/5.2,rr=.13+N(j*2.7,sd)*.13,z=(a-cx)/rr;if(Math.abs(z)<1)m=Math.max(m,Math.pow(1-z*z,.42)*(.55+.45*N(j*5.1+sd,9)))}return m}
      if(kind==='bluffs')return .72+N(a*3+sd,3)*.22+N(a*14+sd,7)*.08;
      return .52+N(a*2.4+sd,3)*.42+N(a*9+sd,8)*.07+(kind==='ridge'?N(a*90+sd,4)*.05:0)}
    for(u=0;u<w;u++){var ln=line(u),sl=line(u+2)-line(u-2),yt=base-top*ln;for(v=0;v<h;v++){var y=(v+y0+.5)*Q,e=y-yt;if(e<0)continue;var l,cc,n=N(u*.09+sd,v*.12+9),n2=N(u*.33+sd,v*.4+2),z=(v*w+u)*4;
      if(kind==='peaks'){var rg=1-Math.abs(N(u*.045+v*.05*(n>.5?1:-1)+sd,v*.02+3)*2-1),lt=clamp(.5+sl*lx*5+(rg-.55)*.9+(n2-.5)*.4,0,1);cc=mix(mix(col,[34,40,56],.5),mix(col,[255,244,226],.4),lt);var hi=1-e/(top*ln+1);if((win?1:sea==='spring'?.8:sea==='fall'?.35:.18)*1.25*hi+(n2-.5)*.6+(rg-.5)*.3>.52)cc=mix(cc,mix([150,172,204],[252,253,255],lt),.9)}
      else if(kind==='domes'){lt=clamp(.55+sl*lx*4+(N(u*.02,v*.12+3)-.5)*.5+(n2-.5)*.2-e/top*.35,0,1);cc=mix(mix(col,[70,56,60],.45),mix(col,[255,242,226],.45),lt);if(sn&&e<12+n*14)cc=mix(cc,[240,245,250],.8)}
      else if(kind==='bluffs'){var st=N(u*.012+3,(y*.055)+sd);lt=clamp(.35+st*.7+(N(u*.22+sd,v*.02)-.5)*.6,0,1);cc=mix(mix(col,[66,36,34],.5),mix(col,[246,206,168],.45),lt);if(N(u*.05+9,v*.10+31)>.6)cc=mix(cc,[62,80,50],.7);if(sn&&st>.6)cc=mix(cc,[240,244,250],.75)}
      else if(kind==='strips'){var f=(e+N(u*.012+4,6)*50)/30,s0=f|0,P=win?[[232,238,244],[206,196,166]]:sea==='fall'?[[196,158,88],[146,160,80],[206,182,104]]:[[92,150,62],[202,188,104],[66,120,52],[160,194,92]];cc=mix(P[s0%P.length],[255,250,220],(n-.5)*.2+.05);if(f-s0<.12)cc=mix(cc,G[0],.4);if(ln*top-e>top*.62&&n>.42)cc=mix(LEAFY(),[30,44,24],n2*.6)}
      else{lt=clamp(.42+(n2-.5)*1.3+(n-.5)*.7+sl*lx*3,0,1);cc=mix(mix(col,[16,28,26],.42),mix(col,[240,232,190],.26),lt)}
      cc=mix(cc,haze,clamp(hz+e/top*.12,0,.85));d[z]=cc[0];d[z+1]=cc[1];d[z+2]=cc[2];d[z+3]=255*Math.min(1,e/Q)}}
    x0.putImageData(im,0,0);b.imageSmoothingEnabled=false;b.drawImage(k,0,y0*Q,W,h*Q);b.imageSmoothingEnabled=true;free(k)}
  function LEAFY(){var L=C.LEAF[sea];return win?deepSnow?[150,146,144]:[120,104,88]:hex((L.oak||L.maple)[0][1])}

  /* ----- Trees, from the side ----- */
  function pickTree(){if(land.dens>.3&&r()<.04)return'snag';var q=r(),s=0;for(var k=0;k<land.trees.length;k++){s+=land.trees[k][1];if(q<=s)return land.trees[k][0]}return land.trees[0][0]}
  function trees(){var n=Math.round((air?13:22)*V.wood/Math.pow(zoom,.5)),L=[],k;for(k=0;k<n;k++){var u=(k+r())/n*(W+160)-80,z=r();if(V.wood<.35&&N(u*.006+3,9)<.42)continue;L.push([u,z,pickTree()])}
    // a dark backing of more trees where the woods are thick
    if(V.wood>.85&&!air)for(k=0;k<34;k++){u=k*28+r()*20-20;var hh=(150+r()*130);tree(pickTree(),u,base+2,hh,mix(haze,[40,56,44],.62),.55)}
    L.sort(function(a,b){return a[1]-b[1]}).forEach(function(q){tree(q[2],q[0],base+q[1]*16*(air?0:1),(V.small?120:V.far?170:290)*zoom*(.7+r()*.55)*(.72+q[1]*.4),haze,(1-q[1])*.3+(V.far?.14:.04)+rain*.12)})}
  function tone(P,hz,a){return P.map(function(q){return mix(typeof q==='string'?hex(q):q,a,hz)})}
  function dab(x,y,a,q,col){b.fillStyle=css(col);b.beginPath();b.ellipse(x,y,a,q,(r()-.5)*.8,0,7);b.fill()}
  function line(x0,y0,x1,y1,w,col){b.strokeStyle=css(col);b.lineWidth=w;b.lineCap='round';b.beginPath();b.moveTo(x0,y0);b.lineTo(x1,y1);b.stroke()}
  function tree(kind,x,y,h,far,hz){var P=C.LEAF[kind],k,i,q,w,yy,m;
    if(kind==='ponderosa'||kind==='jackpine'||kind==='lodgepole'&&h>150){P=tone(P,hz,far);w=h*(kind==='ponderosa'?.17:.11);m=mix(kind==='ponderosa'?[164,102,64]:[104,82,66],far,hz);line(x,y,x+(r()-.5)*h*.04,y-h*.94,h*.032,mix(m,[30,20,16],.35));line(x-h*.006,y,x,y-h*.9,h*.014,m);
      for(k=0;k<46;k++){q=Math.pow(r(),.8);yy=y-h*(.36+q*.64);var ww=w*(1.05-q*.8)*(.5+r()*.6);i=(r()-.5)*2;dab(x+i*ww,yy,h*(.026+r()*.03),h*(.014+r()*.013),k<16?P[0]:i<0&&r()<.6?P[2]:P[1]);if(sn&&r()<.3)dab(x+i*ww,yy-h*.012,h*.028,h*.009,mix([240,245,250],far,hz))}return}
    if(P){P=tone(P,hz,far);w=h*({cedar:.17,juniper:.3,hemlock:.24,whemlock:.22,sitka:.2,lodgepole:.12}[kind]||.19);var n=Math.max(8,h/17|0);line(x,y,x,y-h*.5,h*.03,mix([66,50,40],far,hz));
      for(i=0;i<n;i++){q=(i+.4)/n;yy=y-h+h*.93*q;ww=w*Math.pow(q,kind==='cedar'||kind==='juniper'?.55:.85)*(.78+r()*.36);
        for(k=0;k<9;k++){m=(k/8-.5)*2;dab(x+m*ww,yy+Math.abs(m)*h*.035+(r()-.5)*h*.02,ww*.2+h*.008,h*.021,r()<.45?P[0]:m<.15&&r()<.55?P[2]:P[1]);if(sn&&r()<.42)dab(x+m*ww,yy+Math.abs(m)*h*.03-h*.012,ww*.17+3,h*.011,mix([238,244,250],far,hz))}}return}
    var white=kind==='birch'||kind==='aspen'||kind==='sycamore',bark=mix(kind==='snag'?[160,156,146]:white?[212,208,196]:win&&deepSnow?[104,90,80]:[92,76,62],far,hz);
    if(kind==='snag'||win){(function limb(x,y,a,l,w,n){var x1=x+Math.cos(a)*l,y1=y+Math.sin(a)*l;line(x,y,x1,y1,w,bark);if(sn&&w>3&&Math.abs(Math.cos(a))>.3)line(x,y-w*.4,x1,y1-w*.3,w*.5,[240,245,250]);if(n)for(var j=0;j<(kind==='snag'?1:2)+(r()<.4);j++)limb(x+(x1-x)*(.55+r()*.45),y+(y1-y)*(.55+r()*.45),a+(r()-.5)*(n>4?.7:1.5),l*(.6+r()*.22),w*.62,n-1);if(n)limb(x1,y1,a+(r()-.5)*.35,l*.76,w*.7,n-1)})(x,y,-1.57+(r()-.5)*.1,h*.27,h*.03,kind==='snag'?4:5);return}
    var set=C.LEAF[sea][kind]||C.LEAF[sea].maple;P=tone(set[r()*set.length|0],hz,far);w=h*(kind==='poplar'||kind==='aspen'||kind==='birch'?.2:.31);line(x,y,x+(r()-.5)*h*.05,y-h*.62,h*.034,bark);
    for(k=0;k<150;k++){q=r()*6.283;i=Math.sqrt(r());m=y-h*.64+Math.sin(q)*i*h*.35;var xx=x+Math.cos(q)*i*w*(1.02-Math.max(0,(y-h*.6-m)/h)*.7),sz=k<40?1.5:.8;dab(xx,m,h*(.020+r()*.024)*sz,h*(.015+r()*.016)*sz,k<40?P[0]:Math.cos(q)*i+Math.sin(q)*i<-.12&&r()<.7?P[2]:r()<.25?P[0]:P[1])}}

  /* ----- The bank ----- */
  function groundAt(u,v,fine){var d=clamp((v-base)/Math.max(60,edge-base),0,1.4),s=.034,n=N(u*s*.5+40,v*.045)*.6+N(u*s*2.2+7,v*.12+7)*.4,n2=fine?N(u*s*7+3,v*.33+3)*.55+N(u*.21,v*.35)*.45:.5,q=n*.85+n2*.2;
    q=q<.5?mix(G[0],G[1],smooth(.05,.5,q)):mix(G[1],G[2],smooth(.5,.95,q));q=mix(q,dry,smooth(.62-land.dry*.5,.95-land.dry*.4,N(u*s*.7+80,v*.03+80)+(n2-.5)*.1)*(.3+land.dry*.6));
    if(cover>0){var wh=cover>=.9?1:smooth(.5+(.5-cover)*.62-.04,.5+(.5-cover)*.62+.06,N(u*s*.8+20,v*.05+20)*.7+n*.3+(n2-.5)*.1),li=.72+(N(u*.011+44,v*.045+40)-N(u*.011+44.4,v*.045+39.5))*1.5+(n2-.5)*.08;q=mix(q,mix([164,184,210],[250,252,254],smooth(.3,.95,li)),wh)}
    var l=.84+d*.2+(n2-.5)*(cover>.9?.05:.34);return q.map(function(a){return clamp(a*l,0,255)})}
  function lay(g,k,y0,y1,fine){var w=W/k|0,h=(y1-y0)/k|0,c0=canvas(w,h),x0=c0.getContext('2d'),im=x0.createImageData(w,h),d=im.data;for(var j=0;j<h;j++)for(var i=0;i<w;i++){var q=groundAt(i*k,y0+j*k,fine>1),z=(j*w+i)*4;d[z]=q[0];d[z+1]=q[1];d[z+2]=q[2];d[z+3]=255*Math.min(1,(j+1)/3)}x0.putImageData(im,0,0);g.drawImage(c0,0,y0,W,y1-y0);free(c0)}
  // sage, willow and the rest: mounds of leaf at the back of the bank
  function bushes(g,y0,y1,k){land.bushes.forEach(function(B){var P=C.BUSH[B[0]]&&C.BUSH[B[0]][sea];if(P===-1)return;P=P?P.map(hex):[[96,74,58],[134,106,82],[170,142,112]];var n=Math.min(11,Math.round(B[1]/5*k)+1);for(var i=0;i<n;i++){var u=r()*W,y=y0+Math.pow(r(),1.3)*(y1-y0),s=(B[0]==='sage'?26:B[0]==='fern'||B[0]==='skunk'?18:34)*zoom*(.6+r()*.6);
      for(var j=0;j<42;j++){var a=r()*3.1416,m=Math.sqrt(r());g.fillStyle=css(j<14?P[0]:r()<.35?P[2]:P[1],.95);g.beginPath();g.ellipse(u+Math.cos(a)*m*s,y-Math.sin(a)*m*s*.72,s*.15,s*.11,r()*3,0,7);g.fill()}
      if(sn&&cover>.6){g.fillStyle='rgba(244,248,252,.85)';for(j=0;j<7;j++){a=.6+r()*2;g.beginPath();g.ellipse(u+Math.cos(a)*s*.7,y-Math.sin(a)*s*.68,s*.24,s*.09,0,0,7);g.fill()}}}})}
  // grass blades between two heights, back to front. over: the ones that hide the animal's feet
  function grass(y0,y1,over){var bare=cover>.9&&win,tuft=land.tuft===undefined?1:land.tuft,n=Math.round((over?1100:900)*(bare?.07:tuft*(1-cover*.7)+.12)),L=clamp(7*px*(.45+tuft*.35),12,58)*(sea==='spring'?.8:1),T=[mix(G[0],[16,30,12],.35),G[0],mix(G[0],G[1],.6),G[1],mix(G[2],[250,246,200],.15),mix(dry,G[1],.25),mix(dry,[246,228,170],.35)],R=[],i;if(bare)T=[[150,128,92],[186,164,120],[118,100,74]];
    for(i=0;i<n;i++){var u=r()*W,y=y0+r()*(y1-y0);if(N(u*.012+60,y*.03+60)<(over?.30:.2))continue;R.push([u,y])}
    R.sort(function(a,b){return a[1]-b[1]}).forEach(function(p){var gold=r()<land.dry*.75,q=bare?r()*3|0:gold?5+(r()*2|0):r()*5|0,l=L*(.35+r()*.75),e=(r()-.45)*l*.7;if(over){var dx=Math.abs(p[0]-x)/aw;if(dx<.55)l*=.62}c.strokeStyle=css(T[q],.92);c.lineWidth=clamp(px*.17,1,2.5)*(.7+r()*.6);c.beginPath();c.moveTo(p[0],p[1]);c.quadraticCurveTo(p[0]+e*.2,p[1]-l*.6,p[0]+e,p[1]-l);c.stroke()});
    if(over&&deepSnow)for(i=0;i<26;i++){u=x+(r()-.5)*aw*1.1;c.fillStyle='rgba(244,248,252,.5)';c.beginPath();c.ellipse(u,feet+2+r()*7,20+r()*26,4+r()*4,0,0,7);c.fill()}
    if(over&&!win&&land.flowers&&sea!=='fall'){var F=land.fc||['#f7f3e8','#f4d24a','#b48ad6'];for(i=0;i<16*land.flowers;i++){u=r()*W;y=y0+r()*(y1-y0)-L*.55;q=clamp(px*.28,2,4.2);c.fillStyle=F[r()*F.length|0];for(var j=0;j<4;j++){c.beginPath();c.ellipse(u+(r()-.5)*q*1.6,y+(r()-.5)*q*1.4,q*.6,q*.5,0,0,7);c.fill()}}}}
  // the cut edge of the bank, its gravel, and boulders along the water
  function rim(){var bar=hex(land.bar),st=hex(land.rock),i,h=9+8*(land.barw||1);c.fillStyle=css(mix(mix(bar,[50,42,32],.62),[60,60,54],.2));c.beginPath();c.moveTo(-5,H);for(i=-5;i<=W+6;i+=9)c.lineTo(i,edge-h+(N(i*.02+4,3)-.5)*12);c.lineTo(W+5,H);c.fill();
    for(i=0;i<230;i++){var s=1.5+r()*r()*9*zoom,u=r()*W,y=edge-h+4+r()*(h+4);c.fillStyle=css(mix(mix(bar,st,r()*.7),[20,20,20],r()*.35));c.beginPath();c.ellipse(u,y,s,s*.6,0,0,7);c.fill();c.fillStyle='rgba(255,250,236,.22)';c.beginPath();c.ellipse(u-s*.2,y-s*.22,s*.55,s*.22,0,0,7);c.fill()}
    for(i=0;i<(V.stones||2);i++){u=(i+r())/(V.stones||2)*W;if(Math.abs(u-x)<aw*.3)continue;boulder(u,edge+4,(24+r()*34)*zoom)}}
  function boulder(u,y,s){var im=C.rock(Math.min(40,s),(o.v+u*7|0)%997,1,hex(land.rock),{snow:sn?1:0,moss:sn?0:land.moss,warm:land.warm,form:land.rockform,wet:1}),w=s*2.5;c.fillStyle='rgba(8,18,22,.4)';c.beginPath();c.ellipse(u,y,s*1.05,s*.2,0,0,7);c.fill();c.save();c.beginPath();c.rect(u-w,y-w*2,w*2,w*2);c.clip();c.drawImage(im,u-w/2,y-w*.44,w,w*.8);c.restore();free(im)}
  // down in the water: a little soft, and the river's color over it
  function deep(){var k=canvas(aw/2+12,ah/2+12),q=k.getContext('2d');q.drawImage(beast,6,6,aw/2,ah/2);blur(k,1);q.globalCompositeOperation='source-atop';q.fillStyle=css(mix(water,[14,22,20],.45),.42);q.fillRect(0,0,k.width,k.height);c.globalAlpha=.4;c.fillStyle='rgba(4,10,10,.55)';c.beginPath();c.ellipse(x+16,y+30,aw*.42,ah*.24,0,0,7);c.fill();c.globalAlpha=.88;c.drawImage(k,x-aw/2-12,y-ah/2-12,aw+24,ah+24);c.globalAlpha=1;free(k)}
// the animal's own shape thrown on the ground, away from the sun, and the dark right under its feet
  function shadow(x0,y0,F){var k=canvas(aw/3+40,ah/3+40),q=k.getContext('2d'),dk=win&&deepSnow?[62,84,122]:mix(G[0],[8,14,16],.72),a=(night?.2:.62-gray*.40),dir=t<.5?1:-1,run=.35+low*.75;
    q.drawImage(beast,20,20,k.width-40,k.height-40);q.globalCompositeOperation='source-in';q.fillStyle=css(dk);q.fillRect(0,0,k.width,k.height);q.globalCompositeOperation='destination-in';var fd=q.createLinearGradient(0,0,0,k.height);fd.addColorStop(0,'rgba(0,0,0,'+(.75-low*.6)+')');fd.addColorStop(.75,'#000');q.fillStyle=fd;q.fillRect(0,0,k.width,k.height);blur(k,low>.3?3:2);
    c.save();c.globalAlpha=a;c.transform(1,0,-dir*run,.20,0,0);var by=(feet+4)/.20;c.drawImage(k,x0-60+dir*run*by,by-ah-60,aw+120,ah+120);c.restore();free(k);
    c.save();c.translate(x,feet-4);c.scale(1,.11);var g=c.createRadialGradient(0,0,0,0,0,aw*.52);g.addColorStop(0,css(dk,.50-gray*.08));g.addColorStop(.55,css(dk,.28));g.addColorStop(1,css(dk,0));c.fillStyle=g;c.fillRect(-aw,-aw,aw*2,aw*2);c.restore();
    F.forEach(function(f){var w=f[2]*1.5+7;c.save();c.translate(f[0]+dir*3,f[1]-1);c.scale(1,.34);g=c.createRadialGradient(0,0,0,0,0,w);g.addColorStop(0,css(dk,.85));g.addColorStop(.5,css(dk,.5));g.addColorStop(1,css(dk,0));c.fillStyle=g;c.fillRect(-w,-w,w*2,w*2);c.restore()})}
  // what's growing round each foot stands in front of it, or the snow it has sunk into
  function bury(F){var bare=cover>.9&&win,tuft=land.tuft===undefined?1:land.tuft,T=[mix(G[0],[16,30,12],.45),G[0],mix(G[0],G[1],.6),G[1],mix(G[2],[250,246,200],.1),mix(dry,G[1],.25),mix(dry,[246,228,170],.3)];if(win)T=[[112,94,68],[150,128,92],[186,164,120],[118,100,74],[166,142,100],[140,118,84],[196,176,134]];
    F.forEach(function(f){var w=f[2]+5,i,u,l,e,hh=clamp(ah*.055,9,24);
      if(sn){for(i=0;i<9;i++){u=f[0]+(r()-.5)*w*2.6;c.fillStyle=css(mix([190,206,228],[250,252,254],r()),.8);c.beginPath();c.ellipse(u,f[1]+1+r()*4,w*(.35+r()*.4),3+r()*3.5,0,0,7);c.fill()}if(bare&&r()<.5)return}
      var n=Math.round((sn?7:34)*(.5+tuft*.5)*(1+w/22));for(i=0;i<n;i++){u=f[0]+(r()+r()-1)*w*2.1;l=hh*(.55+r()*.95)*(sn?1.2:1);e=(r()-.45)*l*.8;var yy=f[1]+2+r()*7;c.strokeStyle=css(T[r()<land.dry*.6?5+(r()*2|0):r()*5|0],.94);c.lineWidth=clamp(px*.17,1.1,2.5)*(.7+r()*.6);c.beginPath();c.moveTo(u,yy);c.quadraticCurveTo(u+e*.2,yy-l*.6,u+e,yy-l);c.stroke()}})}
  // a clump of something between the camera and one end of the animal, so that it stands in the picture and not on it
  function clump(){if(ah<120)return;var s=r()<.5?-1:1,B=land.bushes.filter(function(b){return C.BUSH[b[0]]&&C.BUSH[b[0]][sea]&&C.BUSH[b[0]][sea]!==-1})[0],P=B?C.BUSH[B[0]][sea].map(hex):[G[0],G[1],G[2]],cx=x+s*aw*(.40+r()*.14),y0=edge-8,tall=ah*(.17+r()*.10),wide=aw*(.09+r()*.06),i,k=canvas(W*.7,H*.7),q=k.getContext('2d');q.scale(.7,.7);q.lineCap='round';if(win)P=[[82,64,50],[124,102,76],[172,150,112]];
    for(i=0;i<58;i++){var a=(r()+r()-1)*1.25,l=tall*(.25+r()*r()*1.0)*(1-a*a*.45),u=cx+a*wide*.6,e=a*wide*.8+(r()-.5)*16,z=r();q.strokeStyle=css(mix(P[z<.35?0:z<.8?1:2],[20,28,18],z<.35?.25:0),.96);q.lineWidth=(win?1.4:2)+r()*2;q.beginPath();q.moveTo(u,y0+r()*8);q.quadraticCurveTo(u+e*.25,y0-l*.6,u+e,y0-l);q.stroke();
      if(!win||r()<.25)for(var j=0;j<5;j++){var f=.35+j*.15;q.fillStyle=css(P[r()<.4?0:r()<.7?1:2],.95);q.beginPath();q.ellipse(u+e*f*f+(r()-.5)*12,y0-l*f,(3+r()*4)*zoom,(1.2+r()*1.3)*zoom,-1.2+(r()-.5)*1.6,0,7);q.fill()}
      if(sn&&r()<.4){q.fillStyle='rgba(244,248,252,.9)';q.beginPath();q.ellipse(u+e*.8,y0-l*.86,4+r()*4,2+r()*2,0,0,7);q.fill()}}
    c.drawImage(k,0,0,W,H);free(k)}

  /* ----- The animal ----- */
  /* A cutout gives itself away by its hard bright outline, by carrying the light of some other day, and by being sharper than the paint around it. So the outline
     is taken in and roughened into fur, the old light is evened out and this day's put on (sun on its side, sky from above, the ground's color thrown up under
     the belly), and the fine detail is brushed over a little, like everything else in the picture. */
  function grade(im,w,h){var k=canvas(w,h),q=k.getContext('2d',{willReadFrequently:true});w=k.width;h=k.height;q.imageSmoothingQuality='high';if(flip&&!A.fix){q.translate(w,0);q.scale(-1,1)}q.drawImage(im,0,0,w,h);q.setTransform(1,0,0,1,0,0);
    var px0=q.getImageData(0,0,w,h),d=px0.data,n=w*h,i,j,z,al=new Float32Array(n),core=new Float32Array(n),R3=[0,1,2].map(function(){return new Float32Array(n)}),l0=new Float32Array(n),e;
    for(i=0;i<n;i++){al[i]=d[i*4+3]/255;}var near1=al.slice();spread(near1,w,h,2,2);
    // colors from well inside the outline, spread outward to take the place of the ones that caught the old background
    for(i=0;i<n;i++){core[i]=near1[i]>.93?1:near1[i]>.7?.02:1e-5*al[i];for(j=0;j<3;j++)R3[j][i]=d[i*4+j]*core[i]}
    var fill=R3.map(function(a){a=a.slice();spread(a,w,h,3,2);return a}),fw=core.slice();spread(fw,w,h,3,2);
    var C3=[0,1,2].map(function(j){var a=new Float32Array(n);for(var i=0;i<n;i++){var u=smooth(.72,.98,near1[i]),f=fw[i]>1e-9?fill[j][i]/fw[i]:d[i*4+j];a[i]=f+(d[i*4+j]-f)*u}return a});
    brush(C3,w,h,A.at==='air'?1:2,.62);
    // the old light, evened out
    for(i=0;i<n;i++)l0[i]=(C3[0][i]*.3+C3[1][i]*.59+C3[2][i]*.11)*al[i];var big=Math.max(3,Math.round(Math.min(w,h)*.10)),lo=l0.slice(),aw1=al.slice(),sum=0,cnt=0;spread(lo,w,h,big,2);spread(aw1,w,h,big,2);for(i=0;i<n;i++)if(al[i]>.5){sum+=l0[i];cnt++}var mean=sum/Math.max(1,cnt);
    // gx, gy lean out of the body. How round it is: the outline swelled into a body, with a finer one for legs and neck
    var fat=al.slice(),fine=al.slice();spread(fat,w,h,Math.max(3,Math.round(Math.min(w,h)*.085)),3);spread(fine,w,h,Math.max(2,Math.round(Math.min(w,h)*.022)),2);
    var sun=(t<.5?-1:1),sx=sun*(.45+.45*low),sy=-(.85-.55*low),sl=Math.hypot(sx,sy),str=night?.12:(1-gray*.72)*(1-rain*.5);sx/=sl;sy/=sl;
    var Lc=mix(root.Sky.light(night?.4:t),[255,250,240],.3+low*.2),shade=mix(mix(sky[0],[158,156,158],.72),[164,164,164],gray*.6),under=mix(win&&deepSnow?[214,224,236]:G[1],dry,win?0:.25),amb=mix(mix(sky[1],G[1],.45),[150,150,150],.35),al1=(amb[0]+amb[1]+amb[2])/3,air0=night||air?.10:.30,flat=night?1:.94-gray*.10-rain*.08;
    if(swim)under=mix(water,sky[1],.25);if(air)under=mix(sky[1],shade,.4);
    for(i=0;i<n;i++){z=i*4;if(near1[i]<.01){d[z+3]=0;continue}var u=i%w,v=i/w|0,m=u>0&&u<w-1&&v>0&&v<h-1;
      var gx=m?(fat[i-1]-fat[i+1])*w*.10+(fine[i-1]-fine[i+1])*w*.018:0,gy=m?(fat[i-w]-fat[i+w])*w*.10+(fine[i-w]-fine[i+w])*w*.018:0,gl=Math.hypot(gx,gy);if(gl>1){gx/=gl;gy/=gl}
      var lit=(gx*sx+gy*sy)*str,k1=Math.pow(clamp(mean/Math.max(12,lo[i]/Math.max(.05,aw1[i])),.5,2),.42);
      var a=clamp(.5+lit*.62,0,1),depth=v/h,occ=A.at==='bank'?1-.30*smooth(.62,1,depth):1,belly=Math.max(0,gy);
      var gr=(C3[0][i]*.3+C3[1][i]*.59+C3[2][i]*.11)*k1;for(j=0;j<3;j++){var cl=C3[j][i]*k1;cl=(cl+(cl-gr)*.05)*(A.coat?1+(A.coat[j]-1)*(1-smooth(140,195,gr)):1)*(1+(amb[j]/al1-1)*air0);var li=(shade[j]/255*.80)*(1-a)+(Lc[j]/255*1.22)*a;li=li*(.55+.45*str)+flat*Lc[j]/255*(.45-.45*str);var out=cl*li*occ;out+=belly*(under[j]*.30)*(.35+.65*cl/160)*(night?.2:1);out=out+(under[j]*.55-out)*(A.at==='bank'?.20*smooth(.72,1,depth):swim?.16*smooth(.6,1,depth):0);d[z+j]=out>255?255:out<0?0:out}
      // fur: the edge comes in by about a pixel and is frayed
      var fr=(N(u*.55+3,v*.55+9)-.5)*(A.at==='air'?.20:.46)+(N(u*.16+40,v*.16+5)-.5)*.16;d[z+3]=255*smooth(.40,.86,near1[i]+fr*(1-near1[i])*1.6)}
    q.putImageData(px0,0,0);q.globalCompositeOperation='source-atop';q.fillStyle=css(haze,.03+gray*.06+rain*.08+snow*.06);q.fillRect(0,0,w,h);return k}
  // the background's light creeping round the outline, the way it does through a lens
  function wrap(im,x0,y0,w,h){if(night)return;var s=6,k=canvas(w/s,h/s),q=k.getContext('2d');q.drawImage(cv,x0,y0,w,h,0,0,k.width,k.height);blur(k,1);
    var m=canvas(w/2,h/2),e=m.getContext('2d'),R=Math.max(2,Math.round(w*.007));e.drawImage(im,0,0,m.width,m.height);var md=e.getImageData(0,0,m.width,m.height),a=md.data,n=m.width*m.height,b0=new Float32Array(n),i;for(i=0;i<n;i++)b0[i]=a[i*4+3]/255;var b1=b0.slice();spread(b1,m.width,m.height,R,2);for(i=0;i<n;i++)a[i*4+3]=255*b0[i]*clamp((1-b1[i])*.7-.12,0,.26);
    e.putImageData(md,0,0);e.globalCompositeOperation='source-in';e.imageSmoothingQuality='high';e.drawImage(k,0,0,m.width,m.height);free(k);var g=im.getContext('2d');g.globalCompositeOperation='source-atop';g.drawImage(m,0,0,im.width,im.height);g.globalCompositeOperation='source-over';free(m)}
  // where it touches the ground: [x, y, half width] of each foot, in picture units
  function soles(im,x0,y0,w,h){var q=im.getContext('2d'),iw=im.width,ih=im.height,top=Math.floor(ih*.74),a=q.getImageData(0,top,iw,ih-top).data,rows=ih-top,L=[],cur=null,sx=w/iw,sy=h/ih;for(var u=0;u<iw;u++){var b0=-1;for(var v=rows-1;v>=0;v--)if(a[(v*iw+u)*4+3]>130){b0=v;break}
      if(b0<0){cur=null;continue}if(!cur||Math.abs(b0-cur.last)>ih*.035){cur={u0:u,u1:u,v:b0,last:b0};L.push(cur)}cur.u1=u;cur.last=b0;if(b0>cur.v)cur.v=b0}
    return L.filter(function(f){return f.u1-f.u0>iw*.008&&f.v+top>ih*.84}).map(function(f){return[x0+(f.u0+f.u1)/2*sx,y0+(f.v+top)*sy,Math.min((f.u1-f.u0)/2*sx,w*.12)]})}
  // the rest of the herd or flock, farther off and out of focus
  function others(){var n=Math.min(air?4:3,(o.k||1)-1);for(var i=0;i<n;i++){var s=A.at==='under'?.8+r()*.15:(air?.42:.56)-i*.07+r()*.06,w=aw*s,h=ah*s,side=(i%2?-1:1)*(flip?-1:1),k=canvas(w/Q,h/Q),q=k.getContext('2d');q.imageSmoothingQuality='high';if(r()<.4&&!A.fix){q.translate(k.width,0);q.scale(-1,1)}q.drawImage(beast,0,0,k.width,k.height);
      var u=x+side*(aw*.5+w*.24+r()*30+(i>1?w*.5:0)),v=A.at==='under'?H*(.2+i*.32)+r()*20:air?y-ah*.22-r()*H*.16+(i%2)*H*.2:swim?edge+(y-edge)*.42:feet-34-r()*14;u=clamp(u,w*.3,W-w*.3);var pad=canvas(k.width+8,k.height+8);pad.getContext('2d').drawImage(k,4,4);blur(pad,1);c.save();if(!air)c.globalAlpha=A.at==='under'?.6:.94;
      if(swim){c.beginPath();c.rect(0,0,W,v);c.clip();c.drawImage(pad,u-w/2-4*Q,v-h*(1-(A.sink||.1))-4*Q,w+8*Q,h+8*Q)}else c.drawImage(pad,u-w/2-4*Q,(air||A.at==='under'?v-h/2:v-h)-4*Q,w+8*Q,h+8*Q);c.restore();free(k);free(pad)}}
  function afloat(im,x,y,w,h){var sink=h*(A.sink||.08),top=y-h+sink,i;wrap(im,x-w/2,top,w,h);
    // its reflection, broken up by the ripples
    var rf=canvas(w,h),q=rf.getContext('2d');q.translate(0,h);q.scale(1,-1);q.drawImage(im,0,0,w,h);q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='source-atop';q.fillStyle=css(mix(water,[10,26,34],.5),.45);q.fillRect(0,0,w,h);
    for(i=0;i<h;i+=3){var a=.55*(1-i/h/.9);if(a<=0||y+i>H)break;c.globalAlpha=a;c.drawImage(rf,0,Math.min(h-3,i+sink),w,3,x-w/2+Math.sin(i*.31+N(i*.1,4)*7)*(1.5+i*.045),y+i,w,3.4)}c.globalAlpha=1;free(rf);
    c.save();c.beginPath();c.rect(0,0,W,y+1);c.clip();c.drawImage(im,x-w/2,top,w,h);c.restore();
    c.fillStyle=css(mix(water,[8,20,28],.75),.45);c.beginPath();c.ellipse(x,y+2,w*(A.at==='wade'?.12:.42),3.5,0,0,7);c.fill();
    // rings, or a wake
    for(i=0;i<9;i++){var e=(A.at==='wade'?.10:.46)+i*(A.at==='wade'?.05:.075);c.strokeStyle=i%2?css(mix(sky[1],[255,255,255],.4),.42-i*.04):css(mix(water,[8,20,28],.7),.34-i*.03);c.lineWidth=2.6-i*.16;for(var j=0;j<5;j++){var a0=r()*6.28;c.beginPath();c.ellipse(x,y+3+i*2.6,w*e,w*e*.13,0,a0,a0+.5+r()*.8);c.stroke()}}}

  /* ----- Water ----- */
  function surface(y0){var h=H-y0,k=canvas(W/2,h/2),q=k.getContext('2d'),dk=mix(water,[8,24,32],.55),i;q.scale(.5,.5);q.translate(0,h);q.scale(1,-1);
    // what stands above the water, upside down in it
    var rh=Math.min(y0,h*1.25);q.drawImage(cv,0,y0-rh,W,rh,0,0,W,h);q.setTransform(.5,0,0,.5,0,0);
    var g=q.createLinearGradient(0,0,0,h);g.addColorStop(0,css(dk,.5));g.addColorStop(.35,css(mix(water,dk,.45),.62));g.addColorStop(1,css(mix(water,dk,.7),.86));q.fillStyle=g;q.fillRect(0,0,W,h);
    c.fillStyle=css(dk);c.fillRect(0,y0,W,h);for(i=0;i<h;i+=2){var d=i/h,s=Math.sin(i*.55/(.4+d*2)+N(i*.09,8)*9)*(1+d*13);c.drawImage(k,0,Math.min(h/2-1,i/2),W/2,1,s-16,y0+i,W+32,2.6)}free(k);
    c.fillStyle='rgba(6,20,24,.34)';c.beginPath();c.moveTo(-5,y0-2);for(i=-5;i<=W+6;i+=12)c.lineTo(i,y0+5+(N(i*.03+8,5)-.5)*5);c.lineTo(W+5,y0-2);c.fill();ripples(y0,1)}
  function ripples(y0,k){var h=H-y0,lite=mix(sky[1],[255,255,255],.35),dk=mix(water,[6,18,26],.7),fast=clamp(((pl&&pl.speed||48)-30)/34,.15,1);for(var i=0;i<330;i++){var d=Math.pow(r(),1.5),y=y0+4+d*h,l=(9+d*66)*(.5+r()*.9)*k,z=(.7+d*3.2)*(.5+r()*.6)*(.7+fast*.5);if(y>H+4)continue;c.fillStyle=r()<.52?css(lite,(.12+r()*.24)*(.6+fast*.5)):css(dk,.14+r()*.2);c.beginPath();var u=r()*W;c.moveTo(u-l,y);c.quadraticCurveTo(u,y-z*1.7,u+l,y+(r()-.5)*2);c.quadraticCurveTo(u,y+z*.9,u-l,y);c.fill()}
    if(low>.1||cloud<.45&&!night){c.fillStyle=low>.3?'rgba(255,226,170,.85)':'rgba(255,255,255,.8)';for(i=0;i<46;i++){d=r();u=W*(low>.1?(t<.5?.15:.85):.6)+(r()-.5)*W*.7*r()*1.6;y=y0+8+d*h;c.beginPath();c.ellipse(u,y,2+d*7*r(),.7+d*1.3,0,0,7);c.fill()}}}
  // straight down through the water: cobble, then the river's own color over it
  function riverbed(){var bed=hex(land.bed),st=hex(land.rock),i;c.fillStyle=css(mix(bed,[20,24,20],.45));c.fillRect(0,0,W,H);for(i=0;i<900;i++){var s=7+Math.pow(r(),3)*44,u=r()*W,y=r()*H,q=mix(mix(bed,st,r()*.7),[255,246,220],r()*.18);c.fillStyle='rgba(6,12,12,.35)';c.beginPath();c.ellipse(u+s*.12,y+s*.16,s,s*.74,r()*3,0,7);c.fill();var a=r()*3;c.fillStyle=css(mix(q,[20,22,20],r()*.4));c.beginPath();c.ellipse(u,y,s,s*.7,a,0,7);c.fill();c.fillStyle='rgba(255,248,226,.10)';c.beginPath();c.ellipse(u-s*.2,y-s*.2,s*.6,s*.34,a,0,7);c.fill()}
    var k=canvas(W/Q,H/Q);k.getContext('2d').drawImage(cv,0,0,W/Q,H/Q);blur(k,1);c.drawImage(k,0,0,W,H);free(k);c.fillStyle=css(mix(water,[10,24,26],.35),.6);c.fillRect(0,0,W,H)}

  // a rock face standing up out of the trees, in level beds
  function face(col,h){var w=W/Q|0,hh=h*1.3/Q|0,k=canvas(w,hh),q=k.getContext('2d'),im=q.createImageData(w,hh),d=im.data,off=r()<.5?0:.45;for(var i=0;i<w;i++){var a=i/w,m=smooth(off-.05,off+.08,a+(N(i*.05,3)-.5)*.06)*(1-smooth(off+.50,off+.62,a+(N(i*.05,9)-.5)*.06)),top=hh*(1-m*(.42+N(i*.035+3,7)*.4+N(i*.17+3,2)*.16));for(var j=0;j<hh;j++){if(j<top||m<.05)continue;var st=N(i*.01+2,j*.32+5),cr=N(i*.38,j*.05+2),l=.55+st*.5+(cr<.32?-.22:0)+(N(i*.5,j*.5)-.5)*.14,z=(j*w+i)*4,cc=col.map(function(v){return v*l});if(j-top<3+N(i*.2,6)*3)cc=sn?[238,243,248]:mix(G[1],[40,60,30],.3);d[z]=cc[0];d[z+1]=cc[1];d[z+2]=cc[2];d[z+3]=255}}
    q.putImageData(im,0,0);b.drawImage(k,0,box()+8-hh*Q,W,hh*Q);free(k)}

  /* ----- In front, much too close to be sharp: bank grass, and sometimes the rod ----- */
  function near(){var k=canvas(W/6,H/6),q=k.getContext('2d'),s=r()<.5?-1:1,i;q.scale(1/6,1/6);q.lineCap='round';
    for(i=0;i<15;i++){var u=(s<0?0:W)+(r()*r()*230)*-s,l=50+r()*130*(1-Math.abs(u-(s<0?0:W))/300);q.strokeStyle=css(win?mix([150,128,90],[214,194,150],r()):mix(G[0],r()<land.dry?dry:G[2],r()),.9);q.lineWidth=5+r()*6;q.beginPath();q.moveTo(u,H+12);q.quadraticCurveTo(u+(r()-.5)*20,H-l*.6,u+(r()-.4)*70,H-l);q.stroke()}
    if(r()<.4){u=s<0?W:0;var x1=W/2-s*-1*W*.02;q.strokeStyle='#20382c';q.lineWidth=17;q.beginPath();q.moveTo(u-s*-40,H+40);q.lineTo(u+s*W*.24,H-128);q.stroke();q.strokeStyle='#5f8f70';q.lineWidth=5;q.beginPath();q.moveTo(u-s*-40,H+34);q.lineTo(u+s*W*.24,H-133);q.stroke()}
    blur(k,1);c.globalAlpha=.8;c.drawImage(k,0,0,W,H);c.globalAlpha=1;free(k)}

  /* ----- Light, weather, and what a camera does ----- */
  function light(){var L,g;
    if(night){ // a flash: bright on the animal, and the dark comes back quickly behind it
      var k=canvas(W/6,H/6),q=k.getContext('2d'),cx=x/6,cy=(A.at==='bank'?y-ah*.45:swim?y-ah*.3:y)/6,R=Math.max(aw,ah)/6;g=q.createRadialGradient(cx,cy,R*.3,cx,cy,R*1.05);g.addColorStop(0,'rgb(255,250,240)');g.addColorStop(.42,'rgb(150,152,160)');g.addColorStop(1,'rgb(16,22,38)');q.fillStyle=g;q.fillRect(0,0,W,H);c.globalCompositeOperation='multiply';c.drawImage(k,0,0,W,H);c.globalCompositeOperation='source-over';free(k);
      if(air){c.save();c.globalCompositeOperation='multiply';c.fillStyle='rgba(20,28,52,.55)';c.fillRect(0,0,W,H);c.restore();stamp(beast=grade(cut,aw,ah),x-aw/2,y-ah/2,aw,ah)}return}
    L=mix(root.Sky.light(t),[255,255,255],.45);L=mix(L,[222,228,234],gray*.7);L=mix(L,[190,202,214],rain*.6);c.globalCompositeOperation='multiply';c.fillStyle=css(L);c.fillRect(0,0,W,H);
    if(low>.05){c.globalCompositeOperation='screen';g=c.createRadialGradient(t<.5?0:W,H*.12,0,t<.5?0:W,H*.12,W*.85);g.addColorStop(0,t<.5?'rgba(255,190,112,'+.34*low+')':'rgba(255,150,86,'+.36*low+')');g.addColorStop(1,'rgba(255,160,90,0)');c.fillStyle=g;c.fillRect(0,0,W,H)}
    c.globalCompositeOperation='source-over'}
  function weather(){var i,l;
    if(rain>.05){c.fillStyle='rgba(196,208,216,'+.15*rain+')';c.fillRect(0,0,W,H);for(i=0;i<260*rain;i++){l=14+r()*34;var u=r()*(W+40),y=r()*H-10;c.strokeStyle='rgba(236,243,248,'+(.12+r()*.26).toFixed(2)+')';c.lineWidth=.8+r()*1.2;c.beginPath();c.moveTo(u,y);c.lineTo(u-l*.2,y+l);c.stroke()}}
    if(snow>.05){c.fillStyle='rgba(232,238,243,'+.14*snow+')';c.fillRect(0,0,W,H);for(i=0;i<330*snow;i++){l=1+r()*2.6;c.fillStyle='rgba(255,255,255,'+(.55+r()*.4).toFixed(2)+')';c.beginPath();c.ellipse(r()*W,r()*H,l,l*(1.1+r()*.5),.2,0,7);c.fill()}
      for(i=0;i<20*snow;i++){l=7+r()*13;u=r()*W;y=r()*H;var g=c.createRadialGradient(u,y,0,u,y,l);g.addColorStop(0,'rgba(255,255,255,.5)');g.addColorStop(.6,'rgba(255,255,255,.34)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(u-l,y-l,l*2,l*2)}}}
  function finish(){var g=c.createRadialGradient(W/2,H/2,H*.45,W/2,H/2,H*1.02),k=canvas(160,160),q=k.getContext('2d'),im=q.createImageData(160,160),d=im.data,i;g.addColorStop(0,'rgba(8,12,20,0)');g.addColorStop(1,'rgba(8,12,20,.34)');c.fillStyle=g;c.fillRect(0,0,W,H);
    for(i=0;i<d.length;i+=4){d[i]=d[i+1]=d[i+2]=r()<.5?0:255;d[i+3]=r()*(night?20:12)}q.putImageData(im,0,0);c.fillStyle=c.createPattern(k,'repeat');c.fillRect(0,0,W,H);free(k);
    if(o.clock){c.font='700 25px ui-monospace,Menlo,Consolas,monospace';c.textAlign='right';c.shadowColor='rgba(255,96,20,.8)';c.shadowBlur=7;c.fillStyle='#ffb35c';c.fillText(o.clock,W-26,H-24);c.shadowBlur=0}}
}
// Salmon are only ever seen from above, holding in the current, so they're the game's own (wildlife.js) and not a photograph
function fromAbove(id){var k=canvas(640,190),q=k.getContext('2d'),A=root.Wild.SWIM[id],z=640/A.in/1.18;root.Wild.still(q,id,350,95,z);return k}
// The same blur for a single layer of numbers
function spread(a,w,h,R,times){var z=new Float32Array(Math.max(w,h)),d=1/(2*R+1),i,j,s,q;for(var p=0;p<times;p++){for(i=0;i<h;i++){q=i*w;s=a[q]*(R+1);for(j=1;j<=R;j++)s+=a[q+Math.min(w-1,j)];for(j=0;j<w;j++){z[j]=s*d;s+=a[q+Math.min(w-1,j+R+1)]-a[q+Math.max(0,j-R)]}for(j=0;j<w;j++)a[q+j]=z[j]}
  for(i=0;i<w;i++){s=a[i]*(R+1);for(j=1;j<=R;j++)s+=a[i+Math.min(h-1,j)*w];for(j=0;j<h;j++){z[j]=s*d;s+=a[i+Math.min(h-1,j+R+1)*w]-a[i+Math.max(0,j-R)*w]}for(j=0;j<h;j++)a[i+j*w]=z[j]}}}
// A brush over it: each spot takes the evenest of the four patches it's the corner of, so soft detail flattens into strokes and edges hold
function brush(C3,w,h,R,k){var W1=w+1,n=W1*(h+1),S=[0,1,2,3].map(function(){return new Float64Array(n)}),i,j,q,c,p;for(j=0;j<h;j++){var s=[0,0,0,0];for(i=0;i<w;i++){p=j*w+i;var l=0;for(c=0;c<3;c++){var v=C3[c][p];s[c]+=v;l+=v}l/=3;s[3]+=l*l;q=(j+1)*W1+i+1;for(c=0;c<4;c++)S[c][q]=S[c][q-W1]+s[c]}}
  function sum(a,x0,y0,x1,y1){return a[y1*W1+x1]-a[y0*W1+x1]-a[y1*W1+x0]+a[y0*W1+x0]}
  var O=[0,1,2].map(function(c){return C3[c].slice()});for(j=0;j<h;j++)for(i=0;i<w;i++){var best=1e18,m0=0,m1=0,m2=0;for(q=0;q<4;q++){var x0=Math.max(0,q&1?i:i-R),x1=Math.min(w,(q&1?i+R:i)+1),y0=Math.max(0,q&2?j:j-R),y1=Math.min(h,(q&2?j+R:j)+1),a=1/((x1-x0)*(y1-y0)),r0=sum(S[0],x0,y0,x1,y1)*a,r1=sum(S[1],x0,y0,x1,y1)*a,r2=sum(S[2],x0,y0,x1,y1)*a,lm=(r0+r1+r2)/3,vr=sum(S[3],x0,y0,x1,y1)*a-lm*lm;if(vr<best){best=vr;m0=r0;m1=r1;m2=r2}}
    p=j*w+i;O[0][p]+=(m0-O[0][p])*k;O[1][p]+=(m1-O[1][p])*k;O[2][p]+=(m2-O[2][p])*k}for(c=0;c<3;c++)C3[c].set(O[c])}
// Three quick box blurs, near enough to a lens
function blur(k,R){var w=k.width,h=k.height,x=k.getContext('2d');x.setTransform(1,0,0,1,0,0);var im=x.getImageData(0,0,w,h),a=new Float32Array(w*h*4),d=im.data,i,p,n=w*h*4;for(i=0;i<n;i+=4){var al=d[i+3]/255;a[i]=d[i]*al;a[i+1]=d[i+1]*al;a[i+2]=d[i+2]*al;a[i+3]=d[i+3]}
  var z=new Float32Array(Math.max(w,h)*4);function run(st,len,gap){for(var c=0;c<4;c++){var s=0,j,q=st+c;for(j=-R;j<=R;j++)s+=a[q+clamp(j,0,len-1)*gap];for(j=0;j<len;j++){z[j]=s/(2*R+1);s+=a[q+Math.min(len-1,j+R+1)*gap]-a[q+Math.max(0,j-R)*gap]}for(j=0;j<len;j++)a[q+j*gap]=z[j]}}
  for(p=0;p<3;p++){for(i=0;i<h;i++)run(i*w*4,w,4);for(i=0;i<w;i++)run(i*4,h,w*4)}
  for(i=0;i<n;i+=4){al=a[i+3]/255||1;d[i]=a[i]/al;d[i+1]=a[i+1]/al;d[i+2]=a[i+2]/al;d[i+3]=a[i+3]}x.putImageData(im,0,0)}

/* ---------- What goes in the logbook ----------
   A sighting is kept as {at (the river's name), p, s, t, c, r, n, k, v, day}. Before the camera came along it was only the river's name, so the rest of those is
   filled in here, the same way every time: a season the animal is around in, and a fair day. The caption says nothing about weather nobody wrote down. */
function sighting(id,e){if(typeof e==='object')return e;var v=S.hash('snap'+id),o=S.RIVERS.filter(function(o){return o.name===e})[0],W0=root.Wild,A=W0.LAND[id]||W0.SWIM[id]||W0.AIR[id],ok=['summer','fall','spring','winter'].filter(function(s){return(A.not||[]).indexOf(s)<0});
  return{at:e,p:o?o.id:'',s:ok[v%ok.length],t:.32+v%30/100,c:.2,r:0,n:0,k:1,v:v%99991,old:1}}
function hours(o){var s=S.SEASONS[o.s];return S.lerp(s.from,s.to,Math.min(1,o.t))}
function clock(o){var h=hours(o),m=Math.floor(h%1*60);h=Math.floor(h)%24;return((h+11)%12+1)+':'+String(m).padStart(2,'0')+(h<12?' AM':' PM')}
function when(o){var h=hours(o),sky=o.n>.2?'Snowy ':o.r>.2?'Rainy ':o.c>.6?'Gray ':'Clear ',d=o.s==='night'?'summer night':o.s+(h<12?' morning':h<17?' afternoon':' evening');return sky+d}
var BLANK='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',cache={},todo=[],busy=0,painter=null,waiting=null;
function src(id){return SHOTS[id].draw?'':new URL('animals/'+id+'.webp?v=1',document.baseURI).href}
// The picture as an img tag. It's developed in the background and filled in when it's ready.
function img(id,e){var o=sighting(id,e),k=id+'|'+[o.p,o.s,o.t,o.c,o.r,o.n,o.k,o.v].join();if(!SHOTS[id])return'';
  if(!cache[k]){todo.push([k,{id:id,p:o.p,s:o.s,t:o.t,c:o.c,r:o.r,n:o.n,k:o.k,v:o.v,clock:o.old?'':clock(o)}]);if(!busy){busy=1;setTimeout(next,30)}}
  return'<img class="snap"'+(cache[k]?'':' data-snap="'+k+'"')+' src="'+(cache[k]||BLANK)+'" width="'+W+'" height="'+H+'" alt="'+root.Wild.name(id)+(o.at?', '+o.at:'')+'">'}
function start(){if(painter!==null)return;painter=false;
  try{if(!root.OffscreenCanvas||!root.Worker||!root.createImageBitmap||!OffscreenCanvas.prototype.convertToBlob||!new OffscreenCanvas(1,1).getContext('2d'))return;
    var files=['sim','fishart','nature','scene','sky','beast','bodies','wildlife','snap'].map(function(n){return document.querySelector('script[src^="'+n+'.js"]').src});
    // these are painted by the processor, off to the side, so a fish hitting never asks the graphics card for a pile of big pictures at once
    var code='var gc=OffscreenCanvas.prototype.getContext;OffscreenCanvas.prototype.getContext=function(t,o){return gc.call(this,t,Object.assign({willReadFrequently:true},o))};self.window=self;self.document={createElement:function(){return new OffscreenCanvas(1,1)}};importScripts.apply(self,'+JSON.stringify(files)+');onmessage=function(e){var a=e.data;(a[1]?fetch(a[1]).then(function(r){if(!r.ok)throw 0;return r.blob()}).then(createImageBitmap):Promise.resolve()).then(function(m){return Snap.paint(a[0],m).convertToBlob({type:"image/jpeg",quality:.88})}).then(function(b){postMessage(b)},function(){postMessage(null)})}';
    painter=new Worker(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));
    painter.onmessage=function(e){var f=waiting;waiting=null;if(f)f(e.data)};
    painter.onerror=function(){painter=false;var f=waiting;waiting=null;if(f)f(null)}}catch(e){painter=false}}
function next(){var a=todo.shift();function gone(){return!document.querySelector('[data-snap="'+a[0]+'"]')}while(a&&(cache[a[0]]||gone()))a=todo.shift();if(!a){busy=0;return}
  function show(u){if(u)cache[a[0]]=u;document.querySelectorAll('[data-snap="'+a[0]+'"]').forEach(function(e){if(u)e.src=u;e.removeAttribute('data-snap')});setTimeout(next,8)}
  function here(){var m=new Image(),f=src(a[1].id);m.onload=function(){var u=null;try{u=paint(a[1],m).toDataURL('image/jpeg',.88)}catch(e){}show(u)};m.onerror=function(){show(null)};if(f)m.src=f;else m.onload()}
  start();if(!painter){here();return}
  waiting=function(b){if(b)show(URL.createObjectURL(b));else here()};painter.postMessage([a[1],src(a[1].id)])}

root.Snap={VIEW:VIEW,skyAt:skyAt,paint:paint,SHOTS:SHOTS,W:W,H:H,img:img,sighting:sighting,when:when};
})(typeof self!=='undefined'?self:this);
