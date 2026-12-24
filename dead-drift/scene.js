/* Dead Drift: the landscape. Everything here is seen from straight above with the light coming from the upper left.
   Trees, bushes and rocks are shaded pixel by pixel into small sprites once, then stamped along the banks. */
(function(root){
'use strict';
var S=root.Sim,clamp=S.clamp;
function hex(h){return[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)]}
function mix(a,b,t){return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
function css(c,a){return'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+(a===undefined?1:a)+')'}
function smooth(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}
function canvas(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c}
var LX=-.52,LY=-.6,LZ=.61; // toward the light

/* What grows where. dens: how wooded, trees: [kind, share], bush, dry: how golden the grass is, flowers, moss on rocks */
var LANDS={
  def:{dens:1,trees:[['spruce',.5],['maple',.35],['birch',.15]],bush:'alder',dry:.1,flowers:.6,moss:.5},
  blueridge:{dens:1.15,trees:[['maple',.5],['oak',.3],['hemlock',.2]],bush:'rhodo',dry:0,flowers:.4,moss:1},
  meadow:{dens:.28,trees:[['lodgepole',.8],['aspen',.2]],bush:'willow',dry:.35,flowers:1,reeds:1,moss:0},
  ozark:{dens:1.05,trees:[['oak',.45],['sycamore',.35],['cedar',.2]],bush:'alder',dry:.08,flowers:.5,moss:.6},
  northwoods:{dens:1.1,trees:[['cedar',.35],['pine',.3],['birch',.35]],bush:'alder',dry:.05,flowers:.5,reeds:.5,moss:.6},
  montana:{dens:.45,trees:[['lodgepole',.55],['cottonwood',.45]],bush:'sage',dry:.65,flowers:.6,moss:0},
  frontrange:{dens:.7,trees:[['pine',.75],['cottonwood',.25]],bush:'sage',dry:.55,flowers:.4,moss:0,warm:1},
  vermont:{dens:1.05,trees:[['maple',.6],['birch',.15],['spruce',.25]],bush:'alder',dry:.05,flowers:.6,moss:.8},
  plateau:{dens:.34,trees:[['lodgepole',.9],['aspen',.1]],bush:'sage',dry:.4,flowers:.8,reeds:.8,moss:0},
  sierra:{dens:.42,trees:[['pine',1]],bush:'willow',dry:.6,flowers:.9,moss:0,warm:1},
  driftless:{dens:.38,trees:[['oak',.6],['maple',.4]],bush:'willow',dry:.1,flowers:1,reeds:.6,moss:.2},
  whites:{dens:.55,trees:[['pine',.5],['spruce',.25],['aspen',.25]],bush:'willow',dry:.45,flowers:.8,reeds:.3,moss:0,warm:1},
  gila:{dens:.8,trees:[['pine',.65],['spruce',.2],['aspen',.15]],bush:'willow',dry:.4,flowers:.5,moss:.1,warm:1},
  alpine:{dens:.6,trees:[['spruce',.85],['aspen',.15]],bush:'willow',dry:.15,flowers:1,moss:.2}};

/* Leaf color by season: [shadow, middle, sunlit] */
var LEAF={
  spruce:['#14322b','#2a5546','#5b8a68'],hemlock:['#17372a','#2f5d44','#6a9668'],lodgepole:['#1b3a2c','#38604a','#7a9c68'],cedar:['#1c3a28','#3a5f3a','#7f9a58'],pine:['#1d3f30','#3f6a49','#8bab6c'],
  spring:{maple:[['#4a6a2a','#86a84a','#c6d987'],['#6b4a2e','#a9745a','#dba78e']],oak:[['#55692c','#8fa14b','#cdd18a']],birch:[['#4f7a34','#93bd58','#d3e79a']],aspen:[['#4d7a36','#97c05c','#d6e9a0']],sycamore:[['#526f2f','#8daa50','#cbdb8d']],cottonwood:[['#4c7634','#8fb857','#cfe496']]},
  summer:{maple:[['#1f4a26','#3f7a3a','#82ac56']],oak:[['#24461f','#4a7434','#8ca552']],birch:[['#2c5a2c','#57904a','#9cc068']],aspen:[['#30602f','#5f9850','#a6c873']],sycamore:[['#2a5328','#578a45','#a0bd69']],cottonwood:[['#2b5a2e','#578f4a','#9cc06a']]},
  fall:{maple:[['#7a2413','#c4481f','#f08a3c'],['#7d1b18','#b9302a','#e8694a'],['#8a4a12','#dd8426','#f7bd58']],oak:[['#57290f','#975026','#c98848']],birch:[['#8a6210','#dba62a','#f8d968']],aspen:[['#8f650c','#e3ae24','#fce070']],sycamore:[['#6b4714','#b07d30','#dcb160']],cottonwood:[['#87600f','#d8a42c','#f6d566']]}};
var BUSH={alder:{spring:['#3f6a30','#7aa34c','#b4cf80'],summer:['#234f28','#47803f','#86ae5a'],fall:['#6b4a16','#a97c2e','#d4ae5c'],winter:0},
  willow:{spring:['#5a7434','#9bb45a','#d2de98'],summer:['#3f6338','#7a9a5c','#b7c98a'],fall:['#8a6414','#cf9f34','#f0cf74'],winter:0},
  sage:{spring:['#4f6250','#8a9b80','#bcc8ac'],summer:['#4d5f4e','#8b9a7e','#bfc8a8'],fall:['#56604a','#94997a','#c3c2a0'],winter:['#4d5c55','#8a978c','#c8d2ce']},
  rhodo:{spring:['#1c4030','#356348','#e39ac0'],summer:['#1a3e2a','#33613f','#6f9860'],fall:['#1c3c2a','#365c40','#728e5c'],winter:['#1e3d31','#3a5e4c','#87a294']}};
var GROUND={spring:['#4f7236','#7b9f4c','#a5c069'],summer:['#3f6a34','#648f45','#93b25e'],fall:['#7d6a34','#a58f48','#c9b066'],winter:['#b7c8d8','#dbe5ee','#f5f8fb']},DRY={spring:'#a5a763',summer:'#c0a75c',fall:'#c4a257',winter:'#dbe5ee'};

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
  function limb(x,y,a,l,w,dp){var ex=x+Math.cos(a)*l,ey=y+Math.sin(a)*l,mx=(x+ex)/2+(r()-.5)*l*.22,my=(y+ey)/2+(r()-.5)*l*.22;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(mx,my,ex,ey);g.strokeStyle=o.shadow?col:dp>2?'#5a4b40':dp>1?col:'#8a7869';g.lineWidth=w;g.stroke();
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
  var b=canvas(c.width,c.height),h=b.getContext('2d');h.globalAlpha=.2;[[-1,0],[1,0],[0,-1],[0,1],[0,0]].forEach(function(o){h.drawImage(c,o[0]*1.1,o[1]*1.1)});b.k=k;return b}

/* Sprites are kept between runs, so only the first visit to a place pays for them */
var cache={},keys=[];
function get(key,make){if(!cache[key]){var s=make();cache[key]={s:s,sh:shadowOf(s)};keys.push(key);while(keys.length>170)delete cache[keys.shift()]}return cache[key]}
var BR=30; // sprites are drawn for this radius, then scaled
function treeSprite(kind,season,v,pp){return get(['t',kind,season,v,pp.toFixed(2)].join(),function(){
  var seed=S.hash(kind+v),win=season==='winter';
  if(kind==='spruce'||kind==='hemlock'||kind==='lodgepole')return evergreen(BR,seed,pp,LEAF[kind],{snow:win,layers:kind==='lodgepole'?5:6});
  if(kind==='pine'||kind==='cedar')return crown(BR,seed,pp,LEAF[kind],{snow:win,clumps:kind==='pine'?32:44,cr:kind==='pine'?.74:.6,leaf:1.5});
  if(win)return bare(BR,seed,pp,{snow:1,col:kind==='birch'||kind==='aspen'||kind==='sycamore'?'#a79d90':'#6d5d50'});
  var P=LEAF[season][kind];return crown(BR,seed,pp,P[v%P.length],{clumps:kind==='oak'?22:28,cr:kind==='birch'||kind==='aspen'?.8:1})})}
function bushSprite(kind,season,v,pp){return get(['b',kind,season,v,pp.toFixed(2)].join(),function(){var p=BUSH[kind][season],seed=S.hash(kind+'b'+v);if(!p)return bare(14,seed,pp,{col:kind==='willow'?'#a8743c':'#75604e',snow:1});
  return crown(14,seed,pp,p,{clumps:15,cr:1.05,leaf:1.8,snow:season==='winter',bloom:kind==='rhodo'&&season==='spring'?[226,150,190]:0})})}

/* ---------- The whole still picture ---------- */
function edgePath(c,fn,off,side,wob){c.beginPath();var end=side<0?-200:S.V+200;c.moveTo(-20,end);for(var u=-20;u<=S.U+20;u+=6)c.lineTo(u,fn(u)+off*side+(wob?Math.sin(u/17+off)*wob+Math.sin(u/7.3+off*2)*wob*.45+Math.sin(u/41+off)*wob*.8:0));c.lineTo(S.U+20,end);c.closePath()}
function stamp(c,sp,u,v,k){var w=sp.width/sp.pp*k,h=sp.height/sp.pp*k;c.drawImage(sp,u-w/2,v-h/2,w,h)}
function put(c,e,u,v,k,pp,sh,du,dv){ // sprite with its shadow
  var w=e.s.width/pp*k,h=e.s.height/pp*k;if(sh){c.globalAlpha=sh;var q=e.sh.k/pp*k,sw=e.sh.width*q*1.04,shh=e.sh.height*q*1.04;c.drawImage(e.sh,u-sw/2+du,v-shh/2+dv,sw,shh);c.globalAlpha=1}
  c.drawImage(e.s,u-w/2,v-h/2,w,h)}
function noiseImage(w,h,fn){var k=canvas(w,h),x=k.getContext('2d'),im=x.createImageData(w,h),d=im.data,o=[0,0,0];for(var j=0;j<h;j++)for(var i=0;i<w;i++){fn(i/w*S.U,j/h*S.V,o);var q=(j*w+i)*4;d[q]=o[0];d[q+1]=o[1];d[q+2]=o[2];d[q+3]=255}x.putImageData(im,0,0);return k}

function paint(c,a){ // c is already in river coordinates
  var R=a.river,L=a.look,sea=a.season,pl=a.place||{},land=LANDS[pl.land]||LANDS.def,pp=clamp(a.pp,.8,2.4),win=sea==='winter',r=S.rng(R.seed^77),N=root.Fish.noise(R.seed+21),i,j,u,v,G=GROUND[sea].map(hex),dry=hex(DRY[sea]);
  var stone=land.warm?mix(hex(L.rock),[164,132,104],.42):hex(L.rock);

  /* Water over its bed */
  var W=[L.deep,mix(L.mid,L.deep,.5),L.mid,mix(L.lite,L.mid,.55),L.lite],bed=land.warm?[176,150,104]:[142,140,112];
  c.drawImage(noiseImage(700,300,function(u,v,o){
    var n=N(u*.021+3,v*.036+3),n2=N(u*.075+9,v*.11+9),q=clamp(R.depth(u,v)*5.2-.4+(n-.5)*.55,0,4),b=q|0,f=smooth(.22,.78,q-b),c0=W[4-b],c1=W[Math.max(0,3-b)],sh=clamp(1-q/2.6,0,1)*.34,lt=1+(n2-.5)*.10*(.4+sh*2);
    for(var k=0;k<3;k++){var x=c0[k]+(c1[k]-c0[k])*f;x+=(bed[k]*(.72+n2*.5)-x)*sh*(.35+n*.6);o[k]=clamp(x*lt,0,255)}}),0,0,S.U,S.V);
  // stones on the bottom, clearer where it's shallow
  var peb=[0,1,2,3,4,5].map(function(k){return get(['p',k,land.warm?1:0,pp.toFixed(2)].join(),function(){return rock(8,900+k*7,pp,[[158,152,140],[134,131,124],[170,157,134],[114,115,114],[154,134,114],[172,168,158]][k],{lichen:0})})});
  for(i=0;i<620;i++){u=r()*S.U;v=R.far(u)+r()*(R.near(u)-R.far(u));var dp=R.depth(u,v);if(dp>.62||!R.wet(u,v,3))continue;put(c,peb[i%6],u,v,.22+r()*r()*.75,pp,0);}
  c.fillStyle=css(L.mid,.42);c.fillRect(0,0,S.U,0);
  // a wash over them so they sit under water
  c.globalAlpha=.5;c.drawImage(noiseImage(350,150,function(u,v,o){var q=clamp(R.depth(u,v)*5.2-.4,0,4),b=Math.min(3,q|0),f=q-b,c0=W[4-b],c1=W[3-b];for(var k=0;k<3;k++)o[k]=c0[k]+(c1[k]-c0[k])*f}),0,0,S.U,S.V);c.globalAlpha=1;
  if(pl.weeds||pl.id==='slough'){c.lineCap='round';for(i=0;i<(pl.weeds?120:40);i++){u=r()*S.U;v=R.far(u)+24+r()*(R.near(u)-R.far(u)-50);if(!R.wet(u,v,16))continue;var n0=9+r()*9|0;
    for(j=0;j<n0;j++){var x0=u+(r()-.5)*38,y0=v+(r()-.5)*22,l0=26+r()*46,b1=(r()-.5)*8;c.strokeStyle=['rgba(38,84,52,.42)','rgba(84,128,66,.34)','rgba(24,66,50,.46)'][j%3];c.lineWidth=1.2+r()*2;c.beginPath();c.moveTo(x0,y0);c.bezierCurveTo(x0+l0*.35,y0+b1,x0+l0*.65,y0-b1,x0+l0,y0+b1*.6);c.stroke()}}}

  /* Ground, painted once for both banks */
  var soil=mix(G[0],[92,74,50],.45),ground=noiseImage(1050,450,function(u,v,o){
    var n=N(u*.016+40,v*.022+40)*.6+N(u*.06+7,v*.07+7)*.4,n2=N(u*.13+3+v*.05,v*.15+3-u*.04)*.6+N(u*.31+9-v*.1,v*.33+7+u*.1)*.4,n3=N(u*.012+80,v*.016+80)*.8+N(u*.05+30,v*.06+50)*.2,t=n*.8+n2*.3-.05,q=t<.5?mix(G[0],G[1],smooth(.05,.5,t)):mix(G[1],G[2],smooth(.5,.95,t)),k;
    if(win){var gx=N(u*.026+40.4,v*.036+40.4)-N(u*.026+40,v*.036+40),li=.62+gx*2.3+(n2-.5)*.06;q=li<.6?mix(G[0],G[1],smooth(.1,.6,li)):mix(G[1],G[2],smooth(.6,.9,li))}
    else{q=mix(q,dry,smooth(.62-land.dry*.55,.95-land.dry*.4,n3+(n2-.5)*.10)*(.35+land.dry*.65));if(n3<.27)q=mix(q,soil,smooth(.27,.12,n3)*.6)}
    for(k=0;k<3;k++)o[k]=q[k]*(1+(n2-.5)*(win?.03:.20))});
  [[R.far,-1],[R.near,1]].forEach(function(q){bank(q[0],q[1])});
  function bank(fn,side){
    // shade on the water under the bank, wet stones, dry gravel, a cut edge, then turf
    c.fillStyle='rgba(6,26,32,.16)';edgePath(c,fn,side<0?-15:-6,side,2.2);c.fill();c.fillStyle='rgba(6,26,32,.2)';edgePath(c,fn,side<0?-8:-3,side,1.8);c.fill();
    var gr=mix(stone,[204,194,170],land.warm?.7:.58);c.fillStyle=css(mix(gr,[40,46,46],.52));edgePath(c,fn,0,side,1.8);c.fill();c.fillStyle=css(mix(gr,[60,60,54],.2));edgePath(c,fn,4,side,2);c.fill();c.fillStyle=css(gr);edgePath(c,fn,9,side,2.4);c.fill();
    var n=760,k;for(k=0;k<n;k++){var u=r()*S.U,f=r(),v=fn(u)+side*(f*24-3),z=.10+Math.pow(r(),3)*.62;put(c,peb[k%6],u,v,z,pp,z>.25?.3:0,1.6,1.4)}
    c.fillStyle='rgba(18,34,38,.24)';c.save();edgePath(c,fn,-1,side,1.8);c.clip();edgePath(c,fn,4,side,2);c.globalCompositeOperation='source-over';c.beginPath();for(u=-20;u<=S.U;u+=8)c.lineTo(u,fn(u)-side*2);for(u=S.U;u>=-20;u-=8)c.lineTo(u,fn(u)+side*5);c.fill();c.restore();
    c.fillStyle=css(win?mix(G[0],[90,110,130],.4):mix(soil,[40,30,18],.35),.9);edgePath(c,fn,15.5,side,3.6);c.fill();
    c.save();edgePath(c,fn,18,side,3.9);c.clip();c.drawImage(ground,0,0,S.U,S.V);if(side>0){}
    c.restore();
    grass(fn,side)}
  function grass(fn,side){
    var deep=side<0?Math.max(30,fn(700)+6):96,tone=[mix(G[0],[16,34,12],.3),mix(G[0],G[1],.55),mix(G[1],G[2],.5),mix(G[2],[230,236,160],.22),mix(dry,G[1],.3),mix(dry,[238,218,150],.35)],blade=(win?[[150,132,96],[186,166,122],[128,112,82]]:tone).map(function(q){return css(q)}),paths=blade.map(function(){return new Path2D()}),
      n=win?230:Math.round((land.dry>.3?46:40)*deep),k,b,cl,a,l;
    for(k=0;k<n;k++){var u=r()*S.U,near=k<Math.min(n*.4,1500),off=near?14+r()*7:18+r()*deep,v=fn(u)+side*off;if(v<-10||v>S.V+10)continue;cl=N(u*.035+60,v*.045+60);if(!near&&r()>cl*1.25)continue;
      var gold=!win&&r()<land.dry*smooth(.35,.7,N(u*.012+80,v*.016+80)+.12),q=win?r()*3|0:gold?4+(r()*2|0):r()*4|0,m=near?3:2+(r()*2|0);l=(near?4:2.8)+r()*(gold?4.2:2.6)*(win?1.3:1);
      for(b=0;b<m;b++){var x=u+(r()-.5)*3.4,lean=(r()-.42)*l*.8,dir=near&&side<0?.75:-.8;paths[q].moveTo(x,v);paths[q].quadraticCurveTo(x+lean*.25,v+dir*l*.6,x+lean,v+dir*l)}}
    c.lineCap='round';paths.forEach(function(p,q){c.strokeStyle=blade[q];c.lineWidth=q%3===0?.95:.75;c.globalAlpha=.8;c.stroke(p)});c.globalAlpha=1;
    if(!win&&land.reeds)for(k=0;k<70*land.reeds;k++){u=r()*S.U;v=fn(u)-side*(1+r()*7);if(N(u*.02+5,side*3+9)<.45)continue;c.strokeStyle=r()<.5?css(mix(G[0],[30,60,30],.3)):css(G[2]);c.lineWidth=.9;c.beginPath();for(b=0;b<11;b++){a=u+(r()-.5)*17;l=6+r()*7;var yy=v+(r()-.5)*5,le=(r()-.4)*5;c.moveTo(a,yy);c.quadraticCurveTo(a+le*.2,yy-l*.6,a+le,yy-l)}c.stroke()}
    if((sea==='spring'||sea==='summer')&&land.flowers){var fl=[['#f7f3e8',1.3],['#f4d24a',1.4],['#b48ad6',1.4],['#e9707a',1.3],['#7fa8e8',1.2]];for(k=0;k<150*land.flowers;k++){u=r()*S.U;v=fn(u)+side*(22+r()*deep);cl=N(u*.03+90,v*.04+90);if(cl<.55)continue;var f=fl[Math.min(4,(cl*31|0)%5)];c.fillStyle='rgba(20,40,16,.3)';c.beginPath();c.arc(u+.8,v+.8,f[1],0,7);c.fill();c.fillStyle=f[0];c.beginPath();c.arc(u,v,f[1]*(.8+r()*.5),0,7);c.fill()}}
    if(sea==='fall')for(k=0;k<300*land.dens;k++){u=r()*S.U;v=fn(u)+side*(8+r()*deep);c.fillStyle=['#c4481f','#dd9a2c','#8a4a1c','#e8b84a'][r()*4|0];c.beginPath();c.ellipse(u,v,1.7,1,r()*3,0,7);c.fill()}
    if(win&&side<0){ // a line of tracks across the snow
      var u0=150+r()*500,vv=fn(u0)-34-r()*10;for(k=0;k<34;k++){u=u0+k*13;v=Math.min(vv+Math.sin(k*.3)*5,fn(u)-27);c.fillStyle='rgba(96,124,152,.5)';c.beginPath();c.ellipse(u,v+(k%2?2.2:-2.2),1.9,1.2,0,0,7);c.fill()}}}

  /* A downed log or two, half in the water */
  var logs=[],nl=land.dens>.6?2:1;for(i=0;i<nl;i++){u=170+r()*300+i*(430+r()*200);if(R.rocks.every(function(o){return Math.hypot(o.u-u,o.v-R.far(u)-14)>o.r+46}))log(u,R.far(u)-2,.28+r()*.5,70+r()*46,5+r()*3.4)}
  function log(u,v,an,len,w){logs.push(u);c.save();c.translate(u,v);c.rotate(an);c.fillStyle='rgba(6,24,28,.3)';c.beginPath();c.ellipse(5,w+3,len*.52,w*.95,0,0,7);c.fill();
    var g=c.createLinearGradient(0,-w,0,w);g.addColorStop(0,win?'#f2f6fa':'#b09a7e');g.addColorStop(win?.42:.35,win?'#dfe8f0':'#8b745a');g.addColorStop(win?.5:.6,'#6e5a45');g.addColorStop(1,'#3b2f25');c.fillStyle=g;c.beginPath();c.moveTo(-len/2,-w);c.quadraticCurveTo(0,-w*1.12,len/2,-w*.72);c.lineTo(len/2,w*.7);c.quadraticCurveTo(0,w*1.1,-len/2,w);c.closePath();c.fill();
    c.fillStyle='#c6ab84';c.beginPath();c.ellipse(-len/2,0,w*.38,w,0,0,7);c.fill();c.strokeStyle='rgba(90,66,40,.7)';c.lineWidth=.7;c.beginPath();c.ellipse(-len/2,0,w*.22,w*.6,0,0,7);c.stroke();
    c.strokeStyle='rgba(50,38,26,.45)';c.lineWidth=.8;for(var q=0;q<9;q++){var y=(q/8-.5)*w*1.5,x=-len*.44+r()*len*.4;c.beginPath();c.moveTo(x,y);c.lineTo(x+len*(.15+r()*.3),y+(r()-.5));c.stroke()}
    c.strokeStyle='#6a5641';c.lineCap='round';for(q=0;q<3;q++){x=(r()-.2)*len*.5;y=r()<.5?-1:1;c.lineWidth=2.2;c.beginPath();c.moveTo(x,y*w*.7);c.lineTo(x+7+r()*7,y*(w+7+r()*8));c.stroke()}c.restore()}

  /* Boulders in the river */
  R.rocks.forEach(function(o){var e=get(['r',o.s,Math.round(o.r),sea==='winter'?1:0,land.warm?1:0,land.moss,pp.toFixed(2)].join(),function(){return rock(o.r*1.1,o.s+31,pp,stone,{wet:1,snow:win,moss:win?0:land.moss,warm:land.warm})});put(c,e,o.u,o.v,1,pp,.42,o.r*.28,o.r*.24)});

  /* Bushes and trees. A strip beside the far bank stays open for the animals. */
  var spots=[],kinds=land.trees,farD=R.far(700);
  function pick(q){var t=0;for(var k=0;k<kinds.length;k++){t+=kinds[k][1];if(q<=t)return kinds[k][0]}return kinds[0][0]}
  function clear(u,v,rad){return spots.every(function(p){return Math.hypot(p.u-u,p.v-v)>(p.r+rad)*(p.b||rad<16?.8:.7)})}
  var want=Math.round((58+Math.max(0,farD-90)*.42)*land.dens);
  for(i=0;i<want*7&&spots.length<want;i++){u=r()*S.U;var far=r()<(farD>150?.74:.6),rad=(18+r()*20)*(pl.creek?.92:1);
    v=far?R.far(u)-52-rad*.72-r()*Math.max(26,farD-20):R.near(u)+40+rad*.55+r()*62;if(v<-rad||v>S.V+rad)continue;
    if(land.dens<.6&&N(u*.0075+13,(far?0:9)+3)<.42)continue;if(clear(u,v,rad))spots.push({u:u,v:v,r:rad,kind:pick(r()),k:r()*5|0})}
  var bushes=Math.round(26+(1-land.dens)*46);for(i=0,j=0;i<bushes*8&&j<bushes;i++){u=r()*S.U;far=r()<.58;rad=(land.bush==='sage'?6:8)+r()*7;v=far?R.far(u)-50-r()*Math.max(20,farD-40):R.near(u)+27+r()*56;if(v<-10||v>S.V+10||!clear(u,v,rad))continue;spots.push({u:u,v:v,r:rad,b:1,k:r()*4|0});j++}
  // a few boulders on land too
  for(i=0;i<(land.warm||land.dry>.4?13:7);i++){u=r()*S.U;far=r()<.6;v=far?R.far(u)-48-r()*Math.max(16,farD-40):R.near(u)+30+r()*50;rad=6+r()*9;if(clear(u,v,rad)){var ee=get(['l',i%5,win?1:0,land.warm?1:0,land.moss,pp.toFixed(2)].join(),function(){return rock(12,500+i*13,pp,stone,{snow:win,moss:win?0:land.moss*.8,warm:land.warm})});put(c,ee,u,v,rad/12,pp,.34,rad*.3,rad*.26);spots.push({u:u,v:v,r:rad,skip:1})}}
  spots.sort(function(a,b){return a.v-b.v}).forEach(function(p){if(p.skip)return;
    if(p.b)put(c,bushSprite(land.bush,sea,p.k,pp),p.u,p.v,p.r/14,pp,win&&!BUSH[land.bush].winter?.18:.36,p.r*.34,p.r*.3);
    else{var bareT=win&&LEAF[p.kind]===undefined;put(c,treeSprite(p.kind,sea,p.k,pp),p.u,p.v,p.r/BR,pp,bareT?.2:.4,p.r*.5,p.r*.42)}});
  return{logs:logs}}

root.Scene={paint:paint,LANDS:LANDS,rock:rock,crown:crown,css:css,mix:mix,hex:hex};
})(this);
