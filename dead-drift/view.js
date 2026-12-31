/* Dead Drift: the river as you see it standing in it. scene.js paints a place from straight above; this looks across the same water from the spot where the
   angler is, with every tree, rock, log and fence where that picture has it. It's the background when you land a trout, and one still of each river (views/)
   sits behind the trout in the logbook. plan() runs in the game and writes down what's there; paint() can then run in a worker. */
(function(root){
'use strict';
var S=root.Sim,C=root.Scene,A=root.Nature,V=root.Snap.VIEW,clamp=S.clamp,smooth=S.smooth,lerp=S.lerp,mix=C.mix,css=C.css,hex=C.hex,TAU=6.28318;
function canvas(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}
function free(c){c.width=c.height=0}
var FW=1050,FH=450,MW=350,MH=150; // the ground seen from above, and where on it is water

/* ---------- What's there ---------- */
// The overhead picture, shrunk on the graphics card first so only the small copy has to be read back from it
function floor(still,ox,oy,k,tall){var f=canvas(FW,FH),g=f.getContext('2d'),d;g.imageSmoothingQuality='high';if(tall)g.setTransform(0,FH/S.V/k,FW/S.U/k,0,-oy*FW/S.U/k,-ox*FH/S.V/k);else g.setTransform(FW/S.U/k,0,0,FH/S.V/k,-ox*FW/S.U/k,-oy*FH/S.V/k);g.drawImage(still,0,0);d=g.getImageData(0,0,FW,FH).data;free(f);return d}
// e: river, scenery, floor (from above, or left out), still (the overhead picture) and where the river lies on it (ox, oy, sc, tall), at {u,v}, id, place, season, water, W, H, day, cloud, snow, night
function plan(e){var R=e.river,L=R.lay||{},z=e.scenery,wet=new Uint8Array(MW*MH),far=[],i,j;
  for(j=0;j<MH;j++)for(i=0;i<MW;i++)wet[j*MW+i]=R.depth((i+.5)*S.U/MW,(j+.5)*S.V/MH)>.004?1:0;
  for(i=0;i<=70;i++)far.push(R.far?R.far(i*20):0);
  return{floor:e.floor||floor(e.still,e.ox,e.oy,e.sc,e.tall),wet:wet,far:far,at:{u:e.at.u,v:e.at.v},id:e.id,season:e.season,water:e.water,w:e.W,h:e.H,day:e.day,cloud:e.cloud||0,snow:e.snow||0,night:!!e.night,seed:R.seed,
    rocks:R.rocks.filter(function(o){return!o.isle&&!o.lodge&&!o.snag}).map(function(o){return{u:o.u,v:o.v,r:o.r,s:o.s}}),trees:z.trees||[],bushes:z.bushes||[],stones:z.stones||[],cliff:z.cliff||L.ferns||null,ferns:!!L.ferns,slab:!!L.slab,props:z.props||[],
    bridge:L.bridge||null,trestle:L.trestle||null,plank:L.plank||null,road:L.road||null,truss:!!L.truss,talus:!!L.talus,canyon:!!L.canyon,crag:!!(L.wall||L.talus),sand:!!L.sand,beds:e.place&&C.land(e.place).beds||null,isle:!!L.isle}}

/* ---------- Growing things, from the side ----------
   Built the same way as the ones from above (nature.js): a height map of leaves and limbs with the same light on it. n is the height in pixels. */
var FORM={ // w: half the crown's width as a share of the height, up: how far off the ground it starts, open: gaps
  oak:{w:.40,up:.24},maple:{w:.34,up:.20},sycamore:{w:.36,up:.28,bark:[206,198,178]},poplar:{w:.24,up:.26},birch:{w:.23,up:.24,open:.22,bark:[214,208,194]},aspen:{w:.20,up:.34,open:.18,bark:[214,210,190]},cottonwood:{w:.38,up:.24},redalder:{w:.27,up:.24,bark:[196,196,188]},
  cedar:{w:.20,up:.05,col:1},juniper:{w:.27,up:.03,col:1},cypress:{w:.15,up:.03,col:1}};
function broad(kind,seed,n,pal,o){var F=FORM[kind]||FORM.oak,r=S.rng(seed),f=A.field(n),c0=n/2,i,j,B=[],m=F.col?26:13,P,bark=F.bark||[96,80,66],top=n*.03,bot=n*(1-F.up),W=F.w*n,cy=(top+bot)/2,hh=(bot-top)/2,lean=(r()-.5)*.05*n;
  for(i=0;i<m;i++){var t=(i+.5)/m;if(F.col){var w0=W*Math.pow(t,.62)*(.9+r()*.2);B.push([c0+lean*(1-t)+(i%2?1:-1)*w0*(.30+r()*.30),lerp(top+hh*.10,bot-w0*.2,t),w0*.62+n*.012,(r()-.2)*w0*.6]);continue}var y=lerp(top+hh*.22,bot-hh*.12,t),half=W*(F.col?Math.pow(t,.55)*.95:Math.sqrt(Math.max(.05,1-Math.pow((t-.56)/.62,2)))),x=c0+lean*(1-t)+((i*.618)%1*2-1)*half*.72,s=W*(F.col?.34:.40)*(.75+r()*.5);B.push([x,y,s,(r()-.3)*W*.5])}
  if(!F.col)B.push([c0+lean,top+hh*.32,W*.42,W*.2],[c0,cy,W*.62,W*.35]);
  P=B.map(function(){return A.own(pal,r,.7)});
  A.limb(f,c0,n-1,c0+lean*.4,cy,n*.026,n*.013,0,0,200);B.forEach(function(b){A.limb(f,c0+lean*.2,lerp(b[1],n*.86,.45),b[0],b[1],n*.011,n*.004,b[3]*.2,b[3]*.4,200)});
  B.forEach(function(b,k){var cnt=F.col?40:86;for(j=0;j<cnt;j++){if(r()<(F.open||.10))continue;var a=j*2.4+r(),q=Math.sqrt((j+.4)/cnt)*(.95+r()*.24),s=n*.0145*(.6+r()*1.1);A.ball(f,b[0]+Math.cos(a)*q*b[2],b[1]+Math.sin(a)*q*b[2]*.80,s,b[3]+Math.sqrt(Math.max(0,1-q*q))*b[2]*.8,k+1,.75,seed+j,.7)}});
  return A.render(f,function(k,L,x,y){var m=f.M[k],e=A.speck(x,y,seed);if(m===200)return mix([bark[0]*.34,bark[1]*.34,bark[2]*.38],bark,clamp(L*1.3+(e-.5)*.2,0,1));L=L*1.16+(.42-(y-top)/(bot-top)*.40)*.42-(x-c0)/W*.10+(e-.5)*.12-.05;
    var p=A.tone(P[m-1],L);if(o.snow){var s=smooth(.46,.66,L);p=mix(p,mix([186,204,222],[250,252,254],clamp(L*1.2,0,1)),s*.9)}return p},{bump:.8,slope:.75})}
function fir(kind,seed,n,pal,o){var K={spruce:[.19,.9],hemlock:[.23,.8],whemlock:[.22,.8],sitka:[.21,.95],lodgepole:[.125,1.0]}[kind]||[.19,.9],r=S.rng(seed),f=A.field(n),c0=n/2,P=A.own(pal,r,.9),i,j,k,lay=Math.round(23*K[1]),W=K[0]*n;
  A.limb(f,c0,n-1,c0,n*.02,n*.017,n*.003,0,0,200);
  for(i=0;i<lay;i++){var t=(i+.6+r()*.5)/lay,y=n*(.03+t*.90),half=W*Math.pow(t,.82)*(.82+r()*.3),cnt=7+(t*6|0);
    for(j=0;j<cnt;j++){if(r()<.08)continue;var a=(j+r()*.7)/cnt*Math.PI,x=Math.cos(a),z=Math.sin(a),ln=half*(.72+r()*.4),ex=c0+x*ln,dr=(kind==='hemlock'||kind==='whemlock'?.42:.26)*ln*(.7+r()*.6)+n*.004,st=7;
      for(k=1;k<=st;k++){var q=k/st,px=lerp(c0,ex,q),py=y+dr*q*q-(1-q)*n*.004+(z>.6?q*n*.016:0),s=n*.0125*(1.25-q*.65);A.ball(f,px,py,s,z*ln*q+2,1+(j%3),.55,seed+k,.8);
        A.limb(f,px,py,px+(r()-.5)*n*.022+x*n*.008,py+n*(.013+r()*.017)*(1.1-q*.4),n*.0052,n*.0018,z*ln*q+1,z*ln*q,1+(j+k)%3)}}}
  return A.render(f,function(k,L,x,y){var m=f.M[k],e=A.speck(x,y,seed);if(m===200)return mix([40,30,24],[112,88,70],clamp(L,0,1));L=L*1.16-(x-c0)/W*.10+(e-.5)*.12-.02+(m-2)*.03;var p=A.tone(P,L);if(o.snow)p=mix(p,mix([178,198,220],[250,252,254],clamp(L*1.3,0,1)),smooth(.44,.62,L+(A.speck(x>>2,y>>2,seed)-.5)*.3)*.93);return p},{bump:.75,slope:.65,aok:1.4})}
var BN=root.Fish.noise(19);
function pineTree(kind,seed,n,pal,o){var pond=kind==='ponderosa',r=S.rng(seed),f=A.field(n),c0=n/2,P=A.own(pal,r,.9),W=n*(pond?.17:kind==='jackpine'?.17:.20),i,j,bark=pond?[186,118,74]:[128,98,76],lean=(r()-.5)*n*.05,lo=pond?.36:.24;
  function cx(y){return c0+lean*(1-y/n)}
  A.limb(f,c0,n-1,cx(n*.4),n*.4,n*.022,n*.016,0,0,200);A.limb(f,cx(n*.4),n*.4,cx(n*.04),n*.04,n*.016,n*.004,0,0,200);
  function tuft(x,y,s,z,m){for(var i=0;i<6;i++){var a=r()*TAU;A.ball(f,x+Math.cos(a)*s*.5,y+Math.sin(a)*s*.35,s*(.34+r()*.3),z+(1-i/6)*s*.4,m,.9,seed+m+i,.8)}for(i=0;i<10;i++){a=i/10*TAU+r()*.5;var l=s*(.9+r()*.4);A.limb(f,x+Math.cos(a)*s*.3,y+Math.sin(a)*s*.25,x+Math.cos(a)*l,y+Math.sin(a)*l*.75-s*.2,Math.max(.6,s*.09),.45,z+s*.2,z,m)}}
  for(i=0;i<30;i++){var t=(i+r()*.7)/30,y=n*lerp(.05,1-lo,Math.pow(t,.9)),half=W*(.24+.86*Math.pow(Math.sin(Math.min(1,.12+t*.95)*2.55),.8))*(.6+r()*.55),sd=i%2?1:-1,z=(r()-.35)*W,ex=cx(y)+sd*half,ey=y-half*(.10+r()*.2)+half*.1*t;
    A.limb(f,cx(y),y+half*.08,ex,ey,n*.0062,n*.0025,z*.3,z,200);for(j=0;j<4;j++){var q=1-j*.24;if(q*half<n*.02)break;tuft(lerp(cx(y),ex,q),lerp(y+half*.08,ey,q)-n*.004,n*.022*(.8+r()*.5),z+j,1+(i+j)%4)}}
  tuft(cx(0),n*.045,n*.026,4,2);
  return A.render(f,function(k,L,x,y){var m=f.M[k],e=A.speck(x,y,seed);if(m===200)return mix([54,34,24],bark,clamp(L*1.2+(BN(x/n*170,y/n*46)-.5)*.5,0,1));L=L*1.14-(x-c0)/W*.09+(e-.5)*.13+(m-2.5)*.03;var p=A.tone(P,L);if(o.snow)p=mix(p,mix([178,198,220],[250,252,254],clamp(L*1.3,0,1)),smooth(.44,.62,L)*.93);return p},{bump:.75,slope:.7,aok:1.4})}
function bare(kind,seed,n,o){var r=S.rng(seed),f=A.field(n),dead=kind==='snag'||kind==='burnt',col=kind==='burnt'?[58,50,46]:kind==='snag'?[172,166,154]:/sycamore|redalder/.test(kind)?[200,196,182]:/birch|aspen/.test(kind)?[196,190,176]:o.snow?[112,96,84]:[126,110,94];
  (function limb(x,y,a,l,w,d){var x1=x+Math.cos(a)*l,y1=y+Math.sin(a)*l;A.limb(f,x,y,x1,y1,w,Math.max(.5,w*.74),0,0,1);if(!d||y1<n*.03)return;var c=dead?1+(r()<.4):2+(r()<.4);for(var j=0;j<c;j++){var q=.5+r()*.5;limb(lerp(x,x1,q),lerp(y,y1,q),a+(j%2?1:-1)*(.35+r()*.65),l*(.52+r()*.24),w*.52,d-1)}limb(x1,y1,a+(r()-.5)*.34-(a+1.57)*.12,l*.76,w*.74,d-1)})(n/2,n-1,-1.57+(r()-.5)*.08,n*.25,n*(dead?.021:.018),dead?3:5);
  return A.render(f,function(k,L,x,y){var p=mix([col[0]*.36,col[1]*.36,col[2]*.4],mix(col,[255,250,240],.2),clamp(L*1.25+(A.speck(x,y,seed)-.5)*.12,0,1));if(o.snow&&L>.45)p=mix(p,[248,251,253],.8);return p},{steps:[1.5,3],ao:2,aok:3})}
function bush(kind,seed,n,pal,o){var r=S.rng(seed),f=A.field(n),i,j,P,B=[],stalk=kind==='willow'||kind==='osier'||kind==='alder'||kind==='fern';
  if(!pal){for(i=0;i<26;i++){var a=-1.57+(r()-.5)*1.7,l=n*(.42+r()*.42),x=n*.5+(r()-.5)*n*.3;A.limb(f,x,n-1,x+Math.cos(a)*l*.6,n-1+Math.sin(a)*l*.6,n*.007,n*.005,r()*4,3,1);A.limb(f,x+Math.cos(a)*l*.6,n-1+Math.sin(a)*l*.6,x+Math.cos(a)*l+(r()-.5)*n*.1,n-1+Math.sin(a)*l,n*.005,n*.002,3,2,1)}
    var c=kind==='osier'?[186,50,54]:kind==='willow'?[184,128,68]:[134,108,86];return A.render(f,function(k,L){var p=mix([c[0]*.4,c[1]*.4,c[2]*.4],c,clamp(L*1.3,0,1));return o.snow&&L>.5?mix(p,[248,251,253],.6):p},{steps:[1.5,3],ao:2,aok:3})}
  for(i=0;i<9;i++){a=(i+.5)/9*Math.PI;B.push([n*.5+Math.cos(a)*n*.30*(.6+r()*.6),n*.80-Math.sin(a)*n*.40*(.55+r()*.6),n*.17*(.75+r()*.5),r()*n*.12])}B.push([n*.5,n*.74,n*.26,n*.12]);P=B.map(function(){return A.own(pal,r,.6)});
  B.forEach(function(b,k){for(j=0;j<64;j++){if(r()<.1)continue;var a=j*2.4+r(),q=Math.sqrt((j+.4)/64)*(.95+r()*.25),s=n*.026*(.6+r());var x=b[0]+Math.cos(a)*q*b[2],y=b[1]+Math.sin(a)*q*b[2],z=b[3]+Math.sqrt(Math.max(0,1-q*q))*b[2]*.8;if(y>n-1)continue;if(stalk&&r()<.55)A.limb(f,x,y+s,x+(r()-.5)*s*2.4,y-s*2.2,s*.45,s*.12,z,z,k+1);else A.ball(f,x,y,s,z,k+1,.75,seed+j,.7)}});
  return A.render(f,function(k,L,x,y){L=L*1.14+.10-(y/n-.4)*.34+(A.speck(x,y,seed)-.5)*.12;var p=A.tone(P[f.M[k]-1],L);if(o.snow)p=mix(p,mix([186,204,222],[250,252,254],clamp(L*1.2,0,1)),smooth(.5,.68,L)*.9);return p},{bump:.8,slope:.75})}
// how tall it stands and how wide its picture is, from the size of its crown in the overhead view
function tall(kind){return/spruce|hemlock|sitka|lodgepole/.test(kind)?5.2:/pine|ponderosa/.test(kind)?5.0:/cedar|juniper|cypress/.test(kind)?3.7:/snag|burnt/.test(kind)?4.2:3.6}
function treePicture(kind,season,k,n,sn){var seed=S.hash(kind+k*7+'side'),L=C.LEAF[kind],o={snow:sn};if(kind==='snag'||kind==='burnt')return bare(kind,seed,n,o);
  if(/spruce|hemlock|sitka|lodgepole/.test(kind))return fir(kind,seed,n,L,o);if(/pine|ponderosa/.test(kind))return pineTree(kind,seed,n,L,o);if(L)return broad(kind,seed,n,L,o);if(season==='winter')return bare(kind,seed,n,o);
  var P=(C.LEAF[season]||C.LEAF.summer)[kind]||C.LEAF.summer.maple;return broad(kind,seed,n,P[k%P.length],o)}

/* ---------- The view ---------- */
function paint(p){
  var W=p.w,H=p.h,night=p.night,sea=p.season,pl=S.riverById(p.id),land=C.land(pl),K=V[p.id]||V.def,win=sea==='winter',cover=win?land.snow:land.snowBy&&land.snowBy[sea]||0,sn=win&&cover>.4?1:0,G=land.g[sea].map(hex),r=S.rng(p.seed^0x7e1),N=root.Fish.noise(p.seed%9973+5),
    u0=p.at.u,v0=p.at.v,gray=smooth(.4,.85,p.cloud),day=night?.5:p.day,low=night?0:Math.max(1-smooth(.04,.26,day),smooth(.7,.93,day))*(1-gray),sky=root.Snap.skyAt(day),i,j,k,x,y,u,v,
    f=Math.max(W*.60,H*.80),hz=H*(H>W?.44:.40),q;
  function farAt(u){var t=clamp(u/20,0,69.99),i=t|0;return lerp(p.far[i],p.far[i+1],t-i)}
  function wetAt(u,v){var i=u*MW/S.U|0,j=v*MH/S.V|0;return u<0||v<0||u>=S.U||v>=S.V?0:p.wet[j*MW+i]}
  // eyes higher over a wide river than a small one, so the far bank always sits in the same part of the picture
  var bank=v0;for(v=v0;v>0&&!(bank<v0&&!wetAt(u0,v));v-=4)if(wetAt(u0,v))bank=v-4;var dist=Math.max(90,v0-bank),cam=clamp(H*.255*dist/f,34,150);
  sky=[mix(sky[0],[158,170,182],gray*.92),mix(sky[1],[206,212,216],gray*.92)];if(p.snow>.2)sky=[mix(sky[0],[190,198,206],.7),mix(sky[1],[222,227,231],.7)];var haze=mix(sky[1],[226,232,236],.25);
  function X(u,d){return W/2+(u-u0)/d*f}
  function Y(d,e){return hz+(cam-(e||0))/d*f}
  var out=canvas(W,H),c=out.getContext('2d',{willReadFrequently:true}),mir=canvas(W,H),m=mir.getContext('2d',{willReadFrequently:true}),base=Y(dist+90); // mir: what the water mirrors

  /* ----- Sky and what's on the horizon ----- */
  q=c.createLinearGradient(0,0,0,hz);q.addColorStop(0,css(sky[0]));q.addColorStop(1,css(sky[1]));c.fillStyle=q;c.fillRect(0,0,W,H);clouds();
  if(low>.1){var sx=W*(day<.5?.80:.16),g=c.createRadialGradient(sx,hz-H*.05,0,sx,hz-H*.05,W*.45);g.addColorStop(0,'rgba(255,236,190,'+(.75*low).toFixed(3)+')');g.addColorStop(.25,'rgba(255,206,140,'+(.38*low).toFixed(3)+')');g.addColorStop(1,'rgba(255,190,130,0)');c.fillStyle=g;c.fillRect(0,0,W,H)}
  if(p.canyon)canyon();else K.hills.forEach(function(q,i){hill(q,i)});
  m.save();m.translate(0,hz*2);m.scale(1,-1);m.drawImage(out,0,0,W,hz,0,0,W,hz);m.restore();m.fillStyle=css(sky[1]);
  /* ----- Ground and water, the overhead picture laid down flat ----- */
  var g0=Math.floor(hz)+1,im=c.getImageData(0,g0,W,H-g0),D=im.data,wt=new Float32Array(W*(H-g0)),F=p.floor;
  for(y=0;y<H-g0;y++){var d=cam*f/(y+g0+.5-hz);v=v0-d;for(x=0;x<W;x++){u=u0+(x+.5-W/2)/f*d;var o=(y*W+x)*4,a=0,b=0,e=0,fx=clamp(u*FW/S.U,0,FW-1.01),fy=v*FH/S.V;
      if(fy>1&&u>0&&u<S.U){fy=clamp(fy,0,FH-1.01);var ix=fx|0,iy=fy|0,ax=fx-ix,ay=fy-iy,z=(iy*FW+ix)*4,w0=(1-ax)*(1-ay),w1=ax*(1-ay),w2=(1-ax)*ay,w3=ax*ay,z2=z+FW*4;a=F[z]*w0+F[z+4]*w1+F[z2]*w2+F[z2+4]*w3;b=F[z+1]*w0+F[z+5]*w1+F[z2+1]*w2+F[z2+5]*w3;e=F[z+2]*w0+F[z+6]*w1+F[z2+2]*w2+F[z2+6]*w3;
        var gx=clamp(u*MW/S.U-.5,0,MW-1.01),gy=clamp(v*MH/S.V-.5,0,MH-1.01),jx=gx|0,jy=gy|0;gx-=jx;gy-=jy;z=jy*MW+jx;wt[y*W+x]=smooth(.3,.7,(p.wet[z]*(1-gx)+p.wet[z+1]*gx)*(1-gy)+(p.wet[z+MW]*(1-gx)+p.wet[z+MW+1]*gx)*gy+(N(u*.3,v*.5)-.5)*.3)}
      // past the edge of the overhead picture, more of the same country
      var bk=smooth(26,-14,v)+(u<0||u>S.U?1:0);if(bk>0){bk=Math.min(1,bk);var n=N(u*.02+40,v*.03+90)*.6+N(u*.09+7,v*.1+97)*.4,C1=n<.5?mix(G[0],G[1],n*2):mix(G[1],G[2],n*2-1);if(cover>0)C1=mix(C1,[232,239,246],smooth(1-cover-.1,1-cover+.1,n*.7+.15));if(land.dens>.8)C1=mix(C1,[34,44,30],.4);C1=mix(C1,haze,clamp((d-400)/2600,0,.6));a+=(C1[0]-a)*bk;b+=(C1[1]-b)*bk;e+=(C1[2]-e)*bk;wt[y*W+x]*=1-bk}
      // grain that the overhead picture is too coarse to have, up close
      var gr=wt[y*W+x]<.5?.86+N(u*.45+3,v*.45+3)*.16+N(u*1.6+9,v*1.6+9)*.14:1;D[o]=a*gr;D[o+1]=b*gr;D[o+2]=e*gr;D[o+3]=255}}
  c.putImageData(im,0,g0);

  // the shade under the far bank, and a line of light where water meets land
  [[7,.20],[3.5,.28],[1.6,.3]].forEach(function(s){c.strokeStyle='rgba(6,22,22,'+s[1]*1.5+')';c.lineWidth=s[0]*W/1400;shoreline(1.5)});c.strokeStyle='rgba(236,246,240,.32)';c.lineWidth=1.1*W/1400;shoreline(6);
  function shoreline(o){var on=0;c.beginPath();for(x=-4;x<=W+4;x+=6){var d=dist,t;for(t=0;t<3;t++)d=Math.max(60,v0-farAt(u0+(x-W/2)/f*d));u=u0+(x-W/2)/f*d;if(p.id==='lane'||u<0||u>S.U||!wetAt(u,farAt(u)+8)){on=0;continue}y=Y(d)+o*W/1400;on?c.lineTo(x,y):c.moveTo(x,y);on=1}c.stroke()}
  var sky0=c.getImageData(0,0,W,g0).data; // before anything is stood on it
  /* ----- Everything that stands up, farthest first ----- */
  var things=[],pics={};
  function add(u,v,draw,near){var d=v0-v;if(d<(near||60))return;things.push([d,draw,u])}
  // stand a picture on the ground: h tall, w its width against its height, sink: how much of it is out of sight below
  function stand(im,u,d,h,flip,al,sink,e){var s=f/d,hh=h*s,ww=hh*im.width/im.height,x=X(u,d),y=Y(d)-(e||0)*s+hh*(sink||0);if(x+ww/2<0||x-ww/2>W)return;[c,m].forEach(function(g,n){g.save();if(al)g.globalAlpha=al;if(n&&sink){g.beginPath();g.rect(0,Y(d),W,H);g.clip()}else if(sink){g.beginPath();g.rect(0,-H,W,H+Y(d)+1);g.clip()}g.translate(x,n?2*Y(d)-y:y);g.scale(flip?-1:1,n?-1:1);g.drawImage(im,-ww/2,-hh,ww,hh);g.restore()})}
  function picture(key,px,make){var n=clamp(Math.ceil(px/90)*90,90,540),id=key+n;return pics[id]||(pics[id]=make(n))}
  function tree(q,v,h,hzy){var d=v0-v,s=f/d;if(Math.abs(X(q.u,d)-W/2)>W/2+h*s*.45)return;var im=picture(q.kind+q.k%3,h*s*1.05,function(n){return treePicture(q.kind,sea,q.k%3,n,sn)});shadow(q.u,d,h*.2);stand(hzy?hazy(q.kind+q.k%3,im,hzy):im,q.u,d,h,q.f)}
  function hazy(key,im,k){k=Math.round(k*8)/8;var id='hz'+key+im.width+k;if(pics[id])return pics[id];var a=canvas(im.width,im.height),g=a.getContext('2d');g.drawImage(im,0,0);g.globalCompositeOperation='source-atop';g.fillStyle=css(mix(haze,[70,92,84],.35),k);g.fillRect(0,0,a.width,a.height);return pics[id]=a}
  function shadow(u,d,w){var x=X(u,d),y=Y(d),s=f/d*w;c.fillStyle='rgba(8,18,16,.10)';for(var k=1;k<4;k++){c.beginPath();c.ellipse(x+s*.12*k,y,s*k*.42,s*k*.07,0,0,7);c.fill()}}
  if(p.canyon)things.push([v0+330,function(){var y=Y(v0+20)-hz,q=c.createLinearGradient(0,hz-2,0,hz+y);q.addColorStop(0,css(mix(mix(G[1],[34,54,42],.62),haze,.14)));q.addColorStop(1,css(mix(G[1],[30,46,36],.7)));if(sn)q=css([206,216,226]);c.fillStyle=q;c.fillRect(0,hz,W,y+2)},u0]); // the foot of the mountain, under the trees
  // the woods behind, or a few trees far off across open country
  function pick(z){var s=0,k;for(k=0;k<land.trees.length;k++){s+=land.trees[k][1];if(z<=s)return land.trees[k][0]}return land.trees[0][0]}
  {var deep=land.dens>.8,rows=p.canyon?2:deep?3:land.dens>.4?2:1;for(j=0;j<rows;j++)for(k=0;k<(deep?34:land.dens>.4?20:10);k++){v=-24-j*110-r()*90;var d0=v0-v;u=u0+(k+r()-.5-(deep?17:land.dens>.4?10:5))/(deep?34:land.dens>.4?20:10)*2.3*d0*W/f/2*1.05;q={u:u,kind:pick(r()),k:r()*3|0,f:r()<.5};if(!deep&&N(u*.004+3,j+9)<(land.dens>.4?.38:.5))continue;var hh=(p.canyon?108-j*14:deep?230:170)*(.7+r()*.6)*(land.tr?clamp((land.tr[0]+land.tr[1])/60,.6,1.25):1);add(u,v,function(q,v,hh,j){return function(){tree(q,v,hh,.22+j*.16+gray*.1)}}(q,v,hh,j))}}
  // a tree on the bluff stands on whichever ledge it has from above
  function onCliff(q){return p.cliff&&!p.ferns&&q.u>p.cliff[0]+30&&q.u<p.cliff[1]&&q.v<farAt(q.u)-26}
  p.trees.forEach(function(q){var h=q.r*tall(q.kind)*(p.canyon?.66:1);if(onCliff(q)){var e=(farAt(q.u)-q.v)/farAt(q.u)*CH*.95;things.push([v0-cliffV()-1,function(){var d=v0-cliffV(),hh=q.r*3.4;stand(picture(q.kind+q.k%3,hh*f/d,function(n){return treePicture(q.kind,sea,q.k%3,n,sn)}),q.u,d,hh,q.f,0,0,e)},q.u]);return}add(q.u,q.v,function(){tree(q,q.v,h,0)},110)});
  p.bushes.forEach(function(q){var P=C.BUSH[q.b]&&C.BUSH[q.b][sea];if(P===-1||onCliff(q))return;add(q.u,q.v+q.r*.4,function(){var d=v0-q.v-q.r*.4,h=q.r*1.75;shadow(q.u,d,q.r);stand(picture('b'+q.b+q.k%3,h*f/d,function(n){return bush(q.b,S.hash(q.b+q.k%3),n,P||null,{snow:sn})}),q.u,d,h,q.f)},80)});
  function rock(u,v,rad,col,s,wet){if(v0-v<dist*.5&&Math.abs(X(u,v0-v)-W/2)<W*.36)return;add(u,v,function(){var d=v0-v,px=rad*2*f/d,im=picture('r'+(s%7)+(wet?'w':'')+(col+''),px,function(n){return A.rock(n/2.48,s%7*31+500,1,col,{long:0,snow:sn,moss:sn?0:land.moss*.7,warm:land.warm,form:land.rockform,big:n>300?1:0})}),x=X(u,d),y=Y(d),w=px*1.24;
      shadow(u,d,rad*1.3);[c,m].forEach(function(g,n){g.save();g.beginPath();g.rect(0,n?y:-H,W,n?H:H+y+px*.02);g.clip();g.translate(x,y);if(n)g.scale(1,-1);g.drawImage(im,-w/2,-w*.52,w,w*.82);g.restore()});
      if(wet){c.strokeStyle='rgba(240,248,244,.5)';c.lineWidth=Math.max(1,px*.012);c.beginPath();c.ellipse(x,y+px*.01,px*.47,px*.035,0,.15,3);c.stroke()}},70)}
  p.rocks.forEach(function(o){rock(o.u,o.v+o.r*.4,o.r*1.05,hex(land.rock),o.s,1)});p.stones.forEach(function(o,i){rock(o.u,o.v+o.r*.4,o.r,o.c||hex(land.rock),i+3,0)});
  var CH=230,OUT={id:0,q:0};function cliffV(){return farAt(clamp(u0,Math.max(p.cliff[0],0)+40,Math.min(p.cliff[1],S.U)-40))-14}if(p.cliff)things.push([v0-cliffV(),cliff,u0]);
  props();if(p.bridge)covered();if(p.trestle)trestle();if(p.road)p.truss?truss():p.slab?lowslab():road();if(p.plank)plank();
  edgeGrass();
  // they go on a sheet of their own, so the water can be painted in behind them
  var ground=c,sheet=canvas(W,H);c=sheet.getContext('2d');c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';things.sort(function(a,b){return b[0]-a[0]}).forEach(function(t){t[1]()});c=ground;
  if(K.fog||p.day<.2&&!night&&p.cloud<.7&&!win){y=Y(dist+20);q=c.createLinearGradient(0,y-H*.30,0,y+H*.05);g=Math.max(K.fog||0,p.day<.2?.42:0);q.addColorStop(0,css(haze,0));q.addColorStop(.75,css(mix(haze,[255,255,255],.3),g));q.addColorStop(1,css(haze,0));c.fillStyle=q;c.fillRect(0,y-H*.3,W,H*.35)}

  /* ----- The river's surface: the far bank upside down, broken up by the current, over the bed you can see down through at your feet ----- */
  im=c.getImageData(0,g0,W,H-g0);D=im.data;var src=m.getImageData(0,0,W,H).data;
  var deepW=mix(p.water,[18,52,58],.45);
  for(y=0;y<H-g0;y++){d=cam*f/(y+g0+.5-hz);v=v0-d;var near=smooth(dist*1.02,dist*.42,d),sc=f/d;for(x=0;x<W;x++){var w=wt[y*W+x];if(w<=0)continue;o=(y*W+x)*4;u=u0+(x+.5-W/2)/f*d;
var n1=N(u*.055+3,v*.16+3)-.5,n2=N(u*.17+30,v*.62+9)-.5,n3=N(u*.5+7,v*1.7+40)-.5,sl=n1*.9+n2*.8+n3*.5*near,ry=clamp(Math.round(y+g0+sl*H*.10*(.25+near)),g0-20,H-1),rx=clamp(Math.round(x+n2*W*.012*(.3+near)+n1*W*.008),0,W-1),z0=(ry*W+rx)*4,has=src[z0+3]/255,re=[0,1,2].map(function(i){return lerp(sky[1][i],src[z0+i],has)});
      var see=.30+.42*near+(sl>0?sl*.18:0),bed=[D[o],D[o+1],D[o+2]],l;bed=mix(bed,deepW,.30-.14*near);
      for(i=0;i<3;i++){l=lerp(re[i]*.86,bed[i]*.98,see);l+=smooth(.20,.42,sl)*(sky[1][i]-l)*.42;l*=1-smooth(.18,.42,-sl)*.22;D[o+i]+=(l-D[o+i])*w}}}
  c.putImageData(im,0,g0);

  c.drawImage(sheet,0,0);free(sheet);finish();for(k in pics)free(pics[k]);free(mir);return out;

  /* ----- Sky ----- */
  function clouds(){if(night){c.fillStyle='#fff';for(k=0;k<150;k++){c.globalAlpha=.25+r()*.75;q=.5+r()*r()*1.4;c.fillRect(r()*W,r()*hz,q,q)}c.globalAlpha=1;return}
    var w=W/5|0,h=hz/5|0,k0=canvas(w,h),q0=k0.getContext('2d'),im=q0.createImageData(w,h),d=im.data,am=.60-p.cloud*.34;
    for(j=0;j<h;j++)for(i=0;i<w;i++){var pf=1+(1-j/h)*1.4,n=N(i*.030*pf+3,j*.10+3)*.6+N(i*.09*pf+30,j*.24+9)*.28+N(i*.25+7,j*.6+3)*.12,a=smooth(am,am+.22,n),z=(j*w+i)*4,l=gray>.5?mix([170,180,190],[226,231,234],n):mix(mix(sky[1],[176,188,202],.6),[255,252,246],smooth(am+.03,am+.26,n));d[z]=l[0];d[z+1]=l[1];d[z+2]=l[2];d[z+3]=255*a*(gray>.5?.7:.9)}
    q0.putImageData(im,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(k0,0,0,W,hz+4);free(k0)}
  // a canyon side: a steep mountain that fills most of the sky, ribs of pale broken rock running down it, gullies between them full of conifers
  function canyon(){var Q=1.5,top=H*(H>W?.36:.62),b=hz+4,y0=Math.max(0,(b-top*1.2)/Q|0),w=Math.ceil(W/Q),h=Math.ceil(b/Q)-y0,k0=canvas(w,h),g=k0.getContext('2d'),im=g.createImageData(w,h),D=im.data,off=u0*.05,s0=600/H,i,j,rock=land.beds,wood=win?[58,74,66]:[52,80,58],q=S.rng(p.seed^0x99),L=[],k,e,x;
    function rim(x){var a=x*Q*s0+off;return .54+.44*smooth(.25,.75,N(a*.0042+5,3))*.8+.12*N(a*.016+2,9)+.05*N(a*.07,4)-.26*Math.pow(1-Math.abs(N(a*.0055+40,6)*2-1),6)}
    function rib(a,e){return N((a+e*26*(N(a*.004,8)-.5))*.013+7,e*1.1+2)*.72+N(a*.045+20,e*3+6)*.28}
    for(i=0;i<w;i++){var a=i*Q*s0+off,rm=rim(i);for(j=0;j<h;j++){e=((h-j)*Q)/top;if(e>rm)continue;var t=rib(a,e),t2=rib(a+5,e),n=N(a*.16+4,e*46),n2=N(a*.5+9,e*130),l=clamp(.60-(t2-t)*7+(n-.5)*.55+(n2-.5)*.34,0,1.1),bare=smooth(.47,.58,t+(n-.5)*.24+(e-.4)*.12),cc=mix(mix(rock,[74,66,62],.62),mix(rock,[255,246,228],.35),l),gr=mix(mix(G[1],[34,54,42],.62),mix(G[1],[120,140,90],.35),l);if(N(a*.09+60,e*5+n*1.5)>.62)cc=mix(cc,[70,60,54],.35);cc=mix(gr,cc,bare);if(sn)cc=mix(cc,[238,244,250],smooth(.45,.7,l)*.8);cc=mix(cc,haze,.12+.16*e+gray*.2);x=(j*w+i)*4;D[x]=cc[0];D[x+1]=cc[1];D[x+2]=cc[2];D[x+3]=255*clamp((rm-e)*top/Q*.6,0,1)}}
    g.putImageData(im,0,0);
    // the conifers on it, one by one: far ones first and small
    for(k=0;k<W*4.2;k++){x=q()*w;e=Math.pow(q(),1.15)*.98;if(e>rim(x)-.005)continue;var a1=x*Q*s0+off,t1=rib(a1,e);if(q()<smooth(.44,.57,t1)*.93)continue;L.push([x,e,q(),q()])}
    L.sort(function(a,b){return b[1]-a[1]}).forEach(function(o){var z=(13+o[2]*13)*(1.15-o[1]*.75)/s0/Q,y=h-o[1]*top/Q,c1=mix(mix(wood,[24,42,40],.35+o[3]*.3),haze,.10+.18*o[1]+gray*.2),c2=mix(mix(wood,sn?[236,242,248]:[150,168,104],sn?.6:.28),haze,.10+.18*o[1]+gray*.2),n;
      [[c1,1,0],[c2,.52,-.16]].forEach(function(v){g.fillStyle=css(v[0]);g.beginPath();g.moveTo(o[0],y-z);for(n=1;n<=4;n++){g.lineTo(o[0]+z*.052*n*v[1]+v[2]*z*.06,y-z+z*n*.24);g.lineTo(o[0]+z*.030*n*v[1]+v[2]*z*.06,y-z+z*n*.225)}for(n=4;n>=1;n--){g.lineTo(o[0]-z*.030*n*(v[1]>.9?1:1),y-z+z*n*.225);g.lineTo(o[0]-z*.052*n,y-z+z*n*.24)}g.closePath();g.fill()})});
    c.imageSmoothingEnabled=true;c.drawImage(k0,0,y0*Q,w*Q,h*Q);free(k0)}
  // the country behind: the same hills the logbook's animal pictures have
  function hill(q,i){var kind=q[0],top=q[1]*H/600*(H>W?.7:.95),col=hex(q[2]),hzz=q[3]*(1+gray*.35),Q=2,w=W/Q|0,b=hz+3,y0=Math.max(0,(b-top*1.12)/Q|0),h=(b/Q|0)-y0,sd=i*50+p.seed%40,u,v,lx=low>.2&&day>.5?-1:1;if(h<2)return;var k0=canvas(w,h),x0=k0.getContext('2d'),im=x0.createImageData(w,h),d=im.data,S0=900/W,off=u0*.0006;
    if(kind==='ridge'||kind==='strips')col=win?mix(col,cover>.55?[206,214,222]:[128,112,92],.6):sea==='fall'?mix(col,[186,122,54],land.trees.some(function(a){return C.LEAF.fall[a[0]]})?.5:.12):sea==='spring'?mix(col,[150,178,96],.3):col;
    function line(u){var a=u*Q/W+off,s=0,am=1,ff=1.5,tt=0,j;if(kind==='peaks'){for(j=0;j<4;j++){s+=(1-Math.abs(N(a*ff*2.2+sd+j*9,j*7+i)*2-1))*am;tt+=am;am*=.48;ff*=2.1}return .36+.64*Math.pow(s/tt,1.45)}
      if(kind==='domes'){var m=0;for(j=0;j<7;j++){var cx=(j+N(j*3.3+sd,5)*1.2-.2)/5.2,rr=.13+N(j*2.7,sd)*.13,z=(a-cx)/rr;if(Math.abs(z)<1)m=Math.max(m,Math.pow(1-z*z,.42)*(.55+.45*N(j*5.1+sd,9)))}return m}
      if(kind==='bluffs')return .72+N(a*3+sd,3)*.22+N(a*14+sd,7)*.08;return .34+N(a*2.6+sd,3)*.60+N(a*8+sd,8)*.10+N(a*110+sd,4)*.05}
    for(u=0;u<w;u++){var ln=line(u),sl=line(u+2)-line(u-2),yt=b-top*ln;for(v=0;v<h;v++){var y=(v+y0+.5)*Q,e=y-yt;if(e<0)continue;var U=u*S0*Q/3,VV=v*S0*Q/3,l,cc,n=N(U*.09+sd,VV*.12+9),n2=N(U*.33+sd,VV*.4+2),n3=N(U*1.1+sd,VV*1.3+2),z=(v*w+u)*4;
      if(kind==='peaks'){var rg=1-Math.abs(N(U*.045+VV*.05*(n>.5?1:-1)+sd,VV*.02+3)*2-1);l=clamp(.5+sl*lx*9+(rg-.55)*.9+(n2-.5)*.4+(n3-.5)*.22,0,1);cc=mix(mix(col,[34,40,56],.5),mix(col,[255,244,226],.4),l);var hi=1-e/(top*ln+1);if((win?1:sea==='spring'?.8:sea==='fall'?.35:.18)*1.25*hi+(n2-.5)*.6+(rg-.5)*.3>.52)cc=mix(cc,mix([150,172,204],[252,253,255],l),.9)}
      else if(kind==='domes'){l=clamp(.55+sl*lx*6+(N(U*.02,VV*.12+3)-.5)*.5+(n2-.5)*.2+(n3-.5)*.14-e/top*.35,0,1);cc=mix(mix(col,[70,56,60],.45),mix(col,[255,242,226],.45),l);if(sn&&e<12+n*14)cc=mix(cc,[240,245,250],.8)}
      else if(kind==='bluffs'){var st=N(U*.012+3,y*S0*.055+sd);l=clamp(.35+st*.7+(N(U*.22+sd,VV*.02)-.5)*.6,0,1);cc=mix(mix(col,[66,36,34],.5),mix(col,[246,206,168],.45),l);if(N(U*.05+9,VV*.10+31)>.6)cc=mix(cc,[62,80,50],.7);if(sn&&st>.6)cc=mix(cc,[240,244,250],.75)}
      else if(kind==='strips'){var ff=(e*S0+N(U*.012+4,6)*50)/30,s0=ff|0,P=win?[[232,238,244],[206,196,166]]:sea==='fall'?[[196,158,88],[146,160,80],[206,182,104]]:[[92,150,62],[202,188,104],[66,120,52],[160,194,92]];cc=mix(P[s0%P.length],[255,250,220],(n-.5)*.2+.05);if(ff-s0<.12)cc=mix(cc,G[0],.4)}
      else{l=clamp(.44+(N(U*.018+sd,VV*.05+e*.004)-.5)*.7+(n2-.5)*.7+(n3-.5)*.8+(N(U*2.3,VV*2.6)-.5)*.5+sl*lx*9-e/top*.12,0,1);cc=mix(mix(col,[16,28,26],.42),mix(col,[240,232,190],.26),l)}
      cc=mix(cc,haze,clamp(hzz+e/top*.12,0,.85));d[z]=cc[0];d[z+1]=cc[1];d[z+2]=cc[2];d[z+3]=255*Math.min(1,e/Q)}}
    x0.putImageData(im,0,0);c.imageSmoothingEnabled=true;c.drawImage(k0,0,y0*Q,W,h*Q);free(k0)}

  /* ----- Grass along the far bank, a few blades at a time ----- */
  function edgeGrass(){if(cover>.9||p.id==='lane')return;var half=dist*W/f/2*1.25,many=Math.round(420*clamp(land.tuft===undefined?.8:land.tuft,.25,1.4)*(W>H?1:.7)),dry=hex(land.dryc&&land.dryc[sea]||'#c0a75c');for(k=0;k<many;k++){u=u0+(r()*2-1)*half;if(u<4||u>S.U-4||p.cliff&&u>p.cliff[0]+20&&u<p.cliff[1])continue;v=farAt(u)-3-Math.pow(r(),1.8)*70;if(!wetAt(u,farAt(u)+8))continue;
      add(u,v,function(u,v,h,s){return function(){var d=v0-v,z=f/d,x=X(u,d),y=Y(d),q=S.rng(s),t,a,col;for(t=0;t<9;t++){a=(q()-.5)*1.1;var l=h*z*(.6+q()*.6);col=mix(mix(G[0],G[2],q()),dry,q()*land.dry);[c,m].forEach(function(g,n){g.strokeStyle=css(col,.92);g.lineWidth=Math.max(.8,.55*z);g.beginPath();g.moveTo(x+(t-4)*z*.9,y);g.quadraticCurveTo(x+(t-4)*z*.9+a*l*.3,y-(n?-1:1)*l*.6,x+(t-4)*z*.9+a*l,y-(n?-1:1)*l);g.stroke()})}}}(u,v,5+r()*9,k*77+5))}}

  /* ----- Rock standing straight up out of the river ----- */
  // a slope of loose sand: pale, scored by little gullies that spread into fans at the foot, with a dark lip of sod and the pines standing along the top
  function sandhill(){var a=p.cliff[0],d=v0-cliffV(),s=f/d,xa=clamp(X(a-10,d),-20,W+20)|0,Q=1.5,w=Math.ceil((W+20-xa)/Q),top=150,yb=Y(d),h=Math.ceil(Math.min(yb,top*s)/Q),i,j,k,u,e;if(w<8)return;var k0=canvas(w,h),g=k0.getContext('2d'),im=g.createImageData(w,h),D=im.data;
    function crest(u){return top*.94*Math.pow(clamp((u-a)/300,0,1),.62)*(.86+N(u*.013,3)*.18)-N(u*.09,8)*5}
    for(k=0;k<9;k++){u=a+90+k*58+(k*37%23);if(u>S.U+40)break;(function(u,k){var kd=k%4===2?'birch':'jackpine',hh=74+(k*31%5)*13;stand(picture(kd+k%3,hh*s,function(n){return treePicture(kd,sea,k%3,n,sn)}),u,d,hh,k%2>0,0,0,crest(u)-3)})(u,k)}
    function hump1(u,e){return N(u*.05+(N(u*.02,e*.012)-.5)*1.4,e*.007+4)*9*smooth(0,40,e)+N(u*.021+9,e*.02+2)*10+N(u*.14+3,e*.03)*2.2*smooth(8,60,e)+N(u*.7,e*.8)*.5}
    for(i=0;i<w;i++){u=u0+(xa+i*Q-W/2)/s;var C0=crest(u);for(j=0;j<h;j++){e=(h-j)*Q/s;if(e>C0)continue;var z=(j*w+i)*4,H0=hump1(u,e),dx=H0-hump1(u+1.6,e),dy=hump1(u,e+1.6)-H0,n=N(u*.018+5,e*.03+7),n2=N(u*.9+4,e*1.1+8),l=clamp(.92-dx*.13+dy*.07+(n-.5)*.16,.62,1.16),cc=mix([222,190,140],[190,148,96],smooth(.55,.8,n)*.5+smooth(20,0,e)*.35);
      cc=mix(cc,[176,136,88],smooth(.12,.02,Math.abs(((e+N(u*.02,6)*18)/31)%1-.5))*.28);cc=cc.map(function(q){return q*(l+(n2-.5)*.07)});
      var gr=smooth(.60,.72,N(u*.037+e*.021+30,e*.05-u*.017+11)*.5+N(u*.12+e*.05+3,e*.15+5)*.32+n2*.18)*smooth(10,40,e);if(gr>0)cc=mix(cc,win?mix([132,116,76],[170,150,104],n2):mix(G[0],G[1],n2),gr*.8);if(sn)cc=mix(cc,[240,245,250],smooth(.56,.72,N(u*.05+e*.018+60,e*.022-u*.012+3)*.42+N(u*.17,e*.09+e*.03+3)*.34+(1-l)*.5+n2*.16)*.85);
      cc=mix(cc,[58,42,26],smooth(9,3,C0-e+n2*3)*.9);if(C0-e<3.4+n2*2)cc=sn?[238,243,248]:mix(G[0],G[1],n2);D[z]=cc[0];D[z+1]=cc[1];D[z+2]=cc[2];D[z+3]=255*clamp((C0-e)*s*.6,0,1)}}
    g.putImageData(im,0,0);c.imageSmoothingEnabled=true;c.drawImage(k0,xa,yb-h*Q,w*Q,h*Q);m.save();m.translate(0,2*yb);m.scale(1,-1);m.drawImage(k0,xa,yb-h*Q,w*Q,h*Q);m.restore();free(k0)}
  function cliff(){if(p.sand)return sandhill();if(p.talus)CH=150;if(p.ferns)CH=62;var a=p.cliff[0],b=p.cliff[1],d=v0-cliffV(),s=f/d,xa=clamp(X(a,d),-20,W+20),xb=clamp(X(b,d),-20,W+20),Q=1.5,w=Math.round((xb-xa)/Q),yb=Y(d),h=Math.ceil(Math.min(yb,CH*s)/Q);if(w<8)return;var k0=canvas(w,h),g=k0.getContext('2d'),im=g.createImageData(w,h),D=im.data,beds=p.beds||land.beds||[206,198,176],G1=p.crag,i,j,goes=b>S.U,Hh=new Float32Array((w+1)*(h+1)),T=new Float32Array(w);
      // how far each bit of it stands out: thick and thin beds, worn back at the seams, with buttresses and cracks
      function out(u,e){var wv=e+N(u*.008+3,8)*18+N(u*.05,5)*3,t=wv+N(wv*.045,60)*34,bd=t/26,id=Math.floor(bd),q=bd-id,jut=N(u*.022+id*7,id*3.3),js=54+(id*37%5)*17,jx=u/js+id*.37,ck=A.speck(Math.floor(jx+.5),id,5)<.45?9:Math.abs(jx-Math.floor(jx)-.5)*2;ck=ck>1?9:(1-ck)*js/2+(N(e*.12+id,3)-.5)*5;ck=Math.abs(ck);OUT.id=id;OUT.q=q;jut=lerp(jut,N(u*.022+id*7+7,(id+1)*3.3),smooth(.80,1,q));return jut*13+N(u*.018+40,e*.006)*22+N(u*.12+3,e*.16+3)*4+N(u*.4+9,e*.5+5)*1.6-9*(1-smooth(0,.16,q))-3*smooth(.86,1,q)-(ck<2.4?5*(1-ck/2.4):0)}
      for(i=0;i<=w;i++)for(j=0;j<=h;j++)Hh[j*(w+1)+i]=out(u0+(xa+i*Q-W/2)/s,(h-j)*Q/s);
      for(i=0;i<w;i++){u=u0+(xa+i*Q-W/2)/s;var end=p.ferns?Math.min(u-a,b-u):goes?u-a:b-u;T[i]=CH*(G1?1.25:1)*Math.pow(clamp(end/150,0,1),.55)*(.92+N(u*.02,3)*.16);for(j=0;j<h;j++){var e=(h-j)*Q/s;if(e>T[i])continue;var z=(j*w+i)*4,o=j*(w+1)+i,o0=out(u,e),q=OUT.q,id=OUT.id,dx=(Hh[o+1]-Hh[o])*s/Q*.20,dy=(Hh[o+w+1]-Hh[o])*s/Q*.22,n2=N(u*.6+9,e*.7+5),n=N(u*.05+id*3,e*.03),up=Hh[Math.max(0,j-Math.round(9*s/Q))*(w+1)+i]-Hh[o],l=clamp(.86+dx*.30+dy*.50,.42,1.22)*(1-.42*smooth(2,13,up)); // a ledge above throws its shade
          var cc=mix(beds,[132,122,104],smooth(.4,.75,n)*.55);cc=mix(cc,[92,90,84],smooth(.58,.78,N(u*.07+20,e*.012+9))*.42);if(G1)cc=mix(cc,p.talus?[62,60,56]:[70,54,46],.5);cc=mix(cc,[168,120,70],smooth(.62,.8,N(u*.06+70,e*.02+39))*.35);cc=cc.map(function(c){return c*(l*.92+(n2-.5)*.12)});
          if(!win)cc=mix(cc,mix(G[0],G[1],n2*l),smooth(.55,.66,N(u*.045+60,id*4+3)*.7+n2*.3)*smooth(.62,.9,q)*.9);if(sn)cc=mix(cc,[242,247,251],smooth(.70,.86,q+(n2-.5)*.2)*.9);if(e<8)cc=mix(cc,[34,40,34],.45*(1-e/8));D[z]=cc[0];D[z+1]=cc[1];D[z+2]=cc[2];D[z+3]=255*clamp((T[i]-e)*s*.4,0,1)}}
      g.putImageData(im,0,0);c.imageSmoothingEnabled=true;c.drawImage(k0,xa,yb-h*Q,w*Q,h*Q);m.save();m.translate(0,2*yb);m.scale(1,-1);m.drawImage(k0,xa,yb-h*Q,w*Q,h*Q);m.restore();free(k0);if(G1)blocks(a,d);if(p.ferns)maidenhair(a,b,d)}
  // fern hanging off the seams of a wet ledge, each frond a thin dark stem with small leaves down both sides, thickest where the water comes out
  function maidenhair(a,b,d){var s=f/d,q=S.rng(p.seed^0x6d),pal=win?[[104,84,48],[150,122,72],[184,158,104]]:sea==='fall'?[[56,80,32],[106,128,54],[164,164,84]]:[[36,74,30],[74,122,46],[128,166,78]],k,i,t,z,e,u,x,y;
    for(k=0;k<520;k++){u=a+20+q()*(b-a-40);e=[15,30,45,56][q()*4|0]+q()*6;var many=N(u*.021+e*.1,e*.2)>(win?.55:.46),lean=(q()-.5)*.7,l=9+q()*q()*22,kk=k%3;x=X(u,d);if(!many||x<-30||x>W+30||e>CH*Math.pow(clamp(Math.min(u-a,b-u)/150,0,1),.55)*.95)continue;
      for(i=0;i<5;i++){var x0=x+(q()-.5)*16*s,an=1.57+lean+(q()-.5)*1.2,ll=l*(.6+q()*.6)*s,n=Math.max(3,Math.min(9,ll/3|0)),col=mix([20,32,18],mix(pal[kk],pal[1],q()*.5),.72+q()*.28);y=Y(d,e);
        [c,m].forEach(function(g,o){if(o&&i%2)return;g.save();if(o){g.translate(0,2*Y(d));g.scale(1,-1)}g.beginPath();g.rect(-20,-H,W+40,H+Y(d)+3);g.clip();g.strokeStyle='rgba(16,22,14,.55)';g.lineWidth=Math.max(.5,.35*s);g.beginPath();g.moveTo(x0,y);g.lineTo(x0+Math.cos(an)*ll,y+Math.sin(an)*ll);g.stroke();g.fillStyle=css(col);
          for(t=1;t<=n;t++)for(z=-1;z<2;z+=2){var w=(1.25-t/n)*2.6*s+.4,px=x0+Math.cos(an)*ll*t/n-Math.sin(an)*z*w,py=y+Math.sin(an)*ll*t/n+Math.cos(an)*z*w;g.beginPath();g.ellipse(px,py,Math.max(.6,1.15*s),Math.max(.45,.8*s),an+z,0,7);g.fill()}g.restore()})}}}
  // a granite wall is great blocks standing on each other, the same ones you see from above. The highest go up first and the rest lean on them
  function blocks(a,d){var s=f/d,q=S.rng(p.seed^0x6b),L=[],e,u,k,half=W/s*.62,from=Math.max(a-10,u0-half),to=Math.min(S.U+260,u0+half);
    for(e=CH*1.3;e>-24;e-=26)for(u=a-20+q()*40;u<S.U+260;u+=26+q()*38){var z=22+q()*q()*36,x=q(),y=q(),k0=q()*6|0,t=CH*1.3*Math.pow(clamp((u-a)/170,0,1),.6),fl=q()<.5,tl=p.talus?.62+q()*.5:1.7+q()*1.3;if(e>t||u<from-60||u>to+60)continue;L.push([u,e+x*22,z,k0,fl,tl,y])}
    L.sort(function(a,b){return b[1]-a[1]}).forEach(function(o){var col=p.talus?[[150,146,138],[128,126,122],[170,160,146]][o[3]%3]:mix(p.beds||[214,164,128],[[176,150,138],[232,176,118],[202,158,132]][o[3]%3],.5),im=picture('crag'+o[3],o[2]*2*s,function(n){return A.rock(n/2.48,3100+o[3]*37,1,col,{form:'block',snow:0,moss:0,warm:1,big:1})}),w=o[2]*2.48*s,h=w*o[5],x=X(o[0],d),y=Y(d)-o[1]*s,al=o[1]<30?.2:0;
      [c,m].forEach(function(g,n){g.save();g.beginPath();g.rect(0,n?Y(d):-H,W,n?H:H+Y(d)+2);g.clip();if(n){g.translate(0,2*Y(d));g.scale(1,-1)}g.fillStyle='rgba(30,20,18,.16)';g.beginPath();g.ellipse(x+w*.06,y+h*.05,w*.42,h*.42,0,0,7);g.fill();g.translate(x,y);g.scale(o[4]?-1:1,1);g.drawImage(im,-w/2,-h/2,w,h);g.restore();})})}
  /* ----- Things people built. Corners are [along, across, up] in river units, and everything is drawn twice: as it stands, and upside down for the water ----- */
  // a cedar that fell and is still green: the same tree as any other, lying down from its roots to its tip
  function boughs(q){var ca=Math.cos(q.a)*q.l,sa=Math.sin(q.a)*q.l,v1=q.v-sa*.42,d0=Math.max(60,v0-v1),x0=X(q.u-ca*.42,d0),y0=Y(d0,q.w*.6),k=.62;while(k>.1&&v0-(q.v+sa*k)<90)k-=.06;var d1=v0-(q.v+sa*k),x1=X(q.u+ca*k,d1),y1=Y(d1,q.w*.5),l=Math.hypot(x1-x0,y1-y0);if(l<20)return;
    var im=picture('cedar1',Math.min(540,l),function(n){return treePicture('cedar',sea,1,n,sn)}),w=l*.62*im.width/im.height;
    [c,m].forEach(function(g,o){var yb=o?2*Y((d0+d1)/2):0,a=o?Math.atan2(-(y1-y0),x1-x0):Math.atan2(y1-y0,x1-x0);g.save();g.translate(x0,o?yb-y0:y0);g.rotate(a);g.scale(1,.8);g.rotate(Math.PI/2);g.globalAlpha=1;g.drawImage(im,-w/2,-l,w,l);g.restore()})}
  function quad(P,col,edge){[c,m].forEach(function(g,n){g.beginPath();P.forEach(function(q,i){var d=Math.max(34,v0-q[1]);x=X(q[0],d);y=Y(d,n?-q[2]:q[2]);i?g.lineTo(x,y):g.moveTo(x,y)});g.closePath();g.fillStyle=css(col);g.fill();if(edge){g.strokeStyle=css(edge,.6);g.lineWidth=W/1400;g.stroke()}})}
  function bar(a,b,w,col){[c,m].forEach(function(g,n){var d0=Math.max(34,v0-a[1]),d1=Math.max(34,v0-b[1]),x0=X(a[0],d0),y0=Y(d0,n?-a[2]:a[2]),x1=X(b[0],d1),y1=Y(d1,n?-b[2]:b[2]),l=Math.hypot(x1-x0,y1-y0)||1,nx=-(y1-y0)/l*w*f/2,ny=(x1-x0)/l*w*f/2;
      [[-1,1,mix(col,[26,20,18],.62)],[-.96,.62,mix(col,[34,28,24],.34)],[-.90,.26,col],[-.80,-.16,mix(col,[255,246,226],.22)],[-.62,-.38,mix(col,[255,250,236],.42)]].forEach(function(q){if(q[0]>-.95&&w*f/d0<2.2&&q[0]!==-.9)return;var a0=nx<0||nx===0&&ny<0?-1:1,s0=ny>0||Math.abs(ny)<.01&&nx>0?1:-1;g.fillStyle=css(q[2]);g.beginPath();g.moveTo(x0+s0*nx/d0*q[0],y0+s0*ny/d0*q[0]);g.lineTo(x1+s0*nx/d1*q[0],y1+s0*ny/d1*q[0]);g.lineTo(x1+s0*nx/d1*q[1],y1+s0*ny/d1*q[1]);g.lineTo(x0+s0*nx/d0*q[1],y0+s0*ny/d0*q[1]);g.fill()})})}
  function boards(P,n,col,dark){quad(P,mix(col,dark,.45));for(var i=0;i<n;i++){var a=i/n,b=(i+.93)/n;function at(t,q){return[0,1,2].map(function(k){return lerp(P[q[0]][k],P[q[1]][k],t)})}quad([at(a,[0,1]),at(b,[0,1]),at(b,[3,2]),at(a,[3,2])],mix(col,r()<.5?dark:[255,244,220],r()*.18))}}
  // a building with its long side toward you. h: wall, t: ridge
  function house(u,v,w,dp,h,t,wall,roof,o){var a=u-w/2,b=u+w/2,vn=v,vf=v-dp,dark=mix(wall,[24,18,14],.6),side=u>u0?a:b,ho=9;
    quad([[side,vf,0],[side,vn,0],[side,vn,h],[side,(vn+vf)/2,t],[side,vf,h]],mix(wall,[20,18,20],.38));for(var c1=1,cn=o.logs?o.logs+5:8;c1<cn;c1++){var hz=t*c1/cn,hv=dp/2*Math.min(1,(t-hz)/Math.max(1,t-h));quad([[side,(vn+vf)/2-hv,hz-1.2],[side,(vn+vf)/2+hv,hz-1.2],[side,(vn+vf)/2+hv,hz+1.2],[side,(vn+vf)/2-hv,hz+1.2]],mix(wall,[14,10,8],.68))}quad([[a,vn,0],[b,vn,0],[b,vn,h],[a,vn,h]],dark);
    if(o.logs)for(var i=0;i<o.logs;i++)bar([a-4,vn+1,(i+.5)*h/o.logs],[b+4,vn+1,(i+.5)*h/o.logs],h/o.logs*.96,mix(wall,[255,236,200],(i%2)*.08));else boards([[a,vn,0],[b,vn,0],[b,vn,h],[a,vn,h]],Math.round(w/7),wall,[30,22,18]);
    (o.holes||[]).forEach(function(q){quad([[a+w*q[0],vn+2,h*q[1]],[a+w*q[2],vn+2,h*q[1]],[a+w*q[2],vn+2,h*q[3]],[a+w*q[0],vn+2,h*q[3]]],[34,30,28],[230,222,204]);if(o.lamp&&night)quad([[a+w*q[0]+2,vn+3,h*q[1]+2],[a+w*q[2]-2,vn+3,h*q[1]+2],[a+w*q[2]-2,vn+3,h*q[3]-2],[a+w*q[0]+2,vn+3,h*q[3]-2]],[255,206,120])});
    var rf=sn?[238,244,250]:roof;boards([[a-ho,vn+ho,h-6],[b+ho,vn+ho,h-6],[b+ho,(vn+vf)/2,t],[a-ho,(vn+vf)/2,t]],Math.round(w/12),rf,sn?[190,204,220]:[30,26,24]);bar([a-ho,vn+ho,h-6],[b+ho,vn+ho,h-6],3,mix(rf,[40,34,30],.4))}
  function props(){var once={};p.props.forEach(function(q){
    if(q.k==='log')add(q.u,q.v+6,function(){var w=q.silver?[186,180,168]:[122,100,78];bar([q.u-Math.cos(q.a)*q.l/2,q.v-Math.sin(q.a)*q.l/2,q.w*.6],[q.u+Math.cos(q.a)*q.l/2,q.v+Math.sin(q.a)*q.l/2,q.w*.1],q.w*1.35,sn?mix(w,[240,245,250],.5):w);if(q.fol===1)boughs(q)},90);
    else if(q.k==='cabin')add(q.u,q.v-30,function(){house(q.u-20,q.v-30,218,100,80,142,[132,92,60],[78,92,82],{logs:9,lamp:1,holes:[[.16,.34,.30,.74],[.44,0,.56,.80],[.70,.34,.84,.74]]})});
    else if(q.k==='sugar')add(q.u,q.v,function(){house(q.u,q.v,150,90,74,130,[122,96,70],[150,58,44],{holes:[[.40,0,.58,.82],[.12,.36,.26,.72],[.74,.36,.88,.72]]});house(q.u,q.v-34,64,22,138,158,[122,96,70],[150,58,44],{})});
    else if(q.k==='dock')add(q.u,q.v+70,function(){for(var i=0;i<3;i++)[-24,24].forEach(function(s){bar([q.u+s,q.v+16+i*26,0],[q.u+s,q.v+16+i*26,22],6,[112,96,80])});boards([[q.u-28,q.v,14],[q.u-28,q.v+78,14],[q.u+28,q.v+78,14],[q.u+28,q.v,14]],13,sn?[236,242,248]:[164,144,116],[60,50,42]);quad([[q.u-28,q.v+78,14],[q.u+28,q.v+78,14],[q.u+28,q.v+78,9],[q.u-28,q.v+78,9]],[98,82,66])});
    else if(q.k==='boat')add(q.u+140,q.v+14,function(){var a=q.u+8,b=q.u+270,w=q.v+18;quad([[a+16,w,0],[b-10,w,0],[b,w,22],[a,w,25]],[64,86,70],[30,40,34]);quad([[a,w,25],[b,w,22],[b,w-26,22],[a+8,w-26,25]],[150,118,80]);bar([a,w,25],[b,w,22],4,[190,152,102])});
    else if(q.k==='bale')add(q.u,q.v,function(){var d=v0-q.v,s=f/d,x=X(q.u,d),y=Y(d),z=30*s,col=win?[178,154,106]:[210,176,104];if(q.v>v0-60)return;shadow(q.u,d,40);[c,m].forEach(function(g,n){g.save();g.translate(x,y);g.scale(1,n?-1:1);var q0=g.createLinearGradient(0,-z*2,0,0);q0.addColorStop(0,css(mix(col,[255,246,214],.4)));q0.addColorStop(1,css(mix(col,[70,54,30],.55)));g.fillStyle=q0;g.beginPath();g.moveTo(-z*.2,-z*2);g.lineTo(z*1.5,-z*1.9);g.quadraticCurveTo(z*1.9,-z,z*1.5,-z*.06);g.lineTo(-z*.2,0);g.fill();g.fillStyle=css(mix(col,[90,70,38],.22));g.beginPath();g.ellipse(-z*.2,-z,z*.86,z,0,0,7);g.fill();g.strokeStyle=css([112,86,46],.6);g.lineWidth=Math.max(.8,z*.04);g.beginPath();for(var t=0;t<TAU*4;t+=.3){var R0=t/TAU/4*.9;g.lineTo(-z*.2+Math.cos(t)*z*.86*R0,-z+Math.sin(t)*z*R0)}g.stroke();if(sn){g.fillStyle='#f0f5fa';g.beginPath();g.ellipse(z*.6,-z*1.93,z*1.05,z*.14,0,0,7);g.fill()}g.restore()})});
    else if(!once[q.k]){once[q.k]=1;for(var a=-20;a<S.U+40;a+=84)(function(a,odd){var v1=farAt(a)-54,v2=farAt(a+84)-54;if(q.k==='wall'){if(a<560||a>650)add(a+42,Math.max(v1,v2),function(){for(var e=0;e<4;e++)for(var t=0;t<84;t+=9){var U=a+t+(e%2)*4,d=v0-lerp(v1,v2,t/84),s=f/d,x=X(U,d);if(x<-20||x>W+20)continue;var g0=mix([128,130,124],r()<.5?[196,194,182]:[74,78,74],r()*.55),y=Y(d,3+e*6.4);[c,m].forEach(function(g,n){if(n)y=Y(d,-3-e*6.4);g.fillStyle=css(mix(g0,[24,28,26],.5));g.beginPath();g.ellipse(x,y+s*.7,s*5.6,s*3.7,0,0,7);g.fill();g.fillStyle=css(sn&&e===3?[238,244,250]:g0);g.beginPath();g.ellipse(x-s*.3,y-s*.5,s*4.8,s*2.8,0,0,7);g.fill()})}})}
        else if(q.k==='rails')add(a+42,Math.max(v1,v2),function(){var o=odd?10:-10,wood=[168,152,128];[10,22,34].forEach(function(e){bar([a-8,v1+o,e],[a+92,v2-o,e+(r()-.5)*2],5.5,sn?mix(wood,[244,248,252],.45):wood)});bar([a-7,v1+o+4,0],[a+7,v1+o-4,46],5,wood);bar([a+7,v1+o+4,0],[a-7,v1+o-4,46],5,wood)});
        else add(a+42,Math.max(v1,v2),function(){[14,25,36].forEach(function(e){bar([a,v1,e],[a+84,v2,e],.9,[104,106,102])});bar([a,v1,0],[a,v1,44],6,[142,124,100])})})(a,Math.round(a/84)&1)}})}
  // the red covered bridge, seen from the water beside it
  function covered(){var a=p.bridge[0],b=p.bridge[1]&&p.bridge[1]>a+40?p.bridge[1]:a+150,L=u0<a?a:b,vf=farAt(a)-24,vn=v0+60,red=[158,48,38],w=Math.abs(b-a),mid=(a+b)/2;add(L,vf+10,function(){var vN=v0-40,n=12,i;quad([[L,vf,34],[L,vN,34],[L,vN,150],[L,vf,150]],red);for(i=0;i<44;i++){var v1=lerp(vf,vN,i/44),v2=lerp(vf,vN,(i+.9)/44);quad([[L,v1,34],[L,v2,34],[L,v2,150],[L,v1,150]],mix(red,r()<.5?[70,18,16]:[226,120,96],r()*.22))}
      for(i=0;i<4;i++){v1=lerp(vf,vN,(i+.3)/4.4);quad([[L,v1,92],[L,v1+22,92],[L,v1+22,124],[L,v1,124]],[30,24,22])}quad([[L,vf,26],[L,vN,26],[L,vN,38],[L,vf,38]],[92,76,62]);var o=u0<a?-9:9;boards([[L+o,vf-6,146],[L+o,vN,146],[mid,vN,206],[mid,vf-6,206]],22,sn?[238,244,250]:[104,104,102],[60,60,62]);
      for(i=0;i<9;i++)quad([[Math.min(L,mid)-8,vf+12,i*4],[Math.max(L,mid),vf+12,i*4],[Math.max(L,mid),vf+12,i*4+3.6],[Math.min(L,mid)-8,vf+12,i*4+3.6]],mix([120,122,118],[190,188,178],r()))})}
  // the concrete road bridge, from beside it: one long beam on a pier, a curb, and a steel rail along the top
  function road(){var T=p.road,L=u0<T[0]?T[0]-T[1]:T[0]+T[1],o=L>T[0]?-1:1,vf=farAt(L)-20,vN=v0-42,con=[186,180,168],vm=lerp(farAt(L),v0+40,.42);add(L,vf+10,function(){var i,a,b;
      [[farAt(L)-16,farAt(L)+16],[vm-10,vm+10]].forEach(function(q){if(q[1]<vN)quad([[L+o*30,q[0],0],[L+o*30,q[1],0],[L+o*30,q[1],64],[L+o*30,q[0],64]],mix(con,[52,54,52],.45))});
      quad([[L,vf-150,40],[L,vf-60,88],[L,vf,88],[L,vf+10,0],[L,vf-150,0]],[92,84,74]);for(i=0;i<46;i++){a=i/45;var ev=vf-150+r()*158,et=84*(1-a)*Math.min(1,.45+(ev-vf+150)/110),rd=9+r()*9,dd=v0-ev,sz=rd*2.5*f/dd,rk=picture('rip'+i%4,sz,function(n){return A.rock(n/2.48,700+i*31,1,[[176,152,142],[150,134,128],[196,168,152],[132,124,122]][i%4],{form:'block',snow:sn,moss:0,warm:1})});c.drawImage(rk,X(L,dd)-sz/2,Y(dd,et)-sz/2,sz,sz)}quad([[L+o*60,vf,62],[L+o*60,vN,62],[L,vN,62],[L,vf,62]],[40,42,42]);quad([[L,vf,60],[L,vN,60],[L,vN,88],[L,vf,88]],mix(con,[96,92,84],.25));quad([[L,vf,88],[L,vN,88],[L,vN,96],[L,vf,96]],sn?[240,245,250]:mix(con,[255,250,238],.3));
      for(i=0;i<16;i++){a=lerp(vf,vN,i/16);b=lerp(vf,vN,(i+.35)/16);quad([[L,a,60],[L,b,60],[L,b,74+r()*12],[L,a,80]],mix(con,[88,82,74],.25+r()*.2));bar([L,a,94],[L,a,118],2.2,[120,112,100])}
      bar([L,vf,118],[L,vN,118],9,[176,182,184])})}
  // the low-water bridge, from down at the river: a slab you could step up onto, dark holes under it, a row of curb blocks
  function lowslab(){var T=p.road,L=u0<T[0]?T[0]-T[1]:T[0]+T[1],o=L>T[0]?-1:1,vf=farAt(L)-4,vN=v0-42,con=[186,180,162],z0=15,z1=29;add(L,vf+4,function(){var i,a,b,far=L+o*2*T[1];
      quad([[far,vf-120,z1+3],[L,vf-120,z1+3],[L,vf-6,z1],[far,vf-6,z1]],sn?[226,232,238]:[132,128,120]);quad([[L,vf-90,0],[L,vf-90,z1+2],[L,vf,z1],[L,vf+6,0]],[150,142,120]);
      quad([[far,vf,z1],[far,vN,z1],[L,vN,z1],[L,vf,z1]],sn?[230,236,242]:mix(con,[255,250,238],.18));
      for(i=0;i<34;i++){a=lerp(vf,vN,i/34);b=lerp(vf,vN,(i+.62)/34);if(i%9!==4){quad([[far,a,z1],[far,b,z1],[far,b,z1+8],[far,a,z1+8]],mix(con,[70,68,62],.35));}}
      quad([[L,vf,-1],[L,vN,-1],[L,vN,z0],[L,vf,z0]],[22,32,34]);
      for(i=0;i<=9;i++){a=lerp(vf,vN,i/9);quad([[L,a-7,-1],[L,a+7,-1],[L,a+7,z0],[L,a-7,z0]],mix(con,[74,78,66],.55))}
      quad([[L,vf,z0],[L,vN,z0],[L,vN,z1],[L,vf,z1]],mix(con,[96,92,78],.30));
      for(i=0;i<60;i++){a=lerp(vf,vN,r());b=1.5+r()*5;quad([[L,a,z0],[L,a+b,z0],[L,a+b*.7,z0+4+r()*10],[L,a+b*.2,z0+3+r()*9]],mix(con,r()<.4?[84,96,58]:[104,96,78],.45+r()*.2))}
      for(i=0;i<34;i++){a=lerp(vf,vN,i/34);b=lerp(vf,vN,(i+.62)/34);if(i%11===7)continue;quad([[L+o*7,a,z1+8],[L+o*7,b,z1+8],[L,b,z1+8],[L,a,z1+8]],sn?[242,246,250]:mix(con,[255,252,242],.45));quad([[L,a,z1],[L,b,z1],[L,b,z1+8],[L,a,z1+8]],mix(con,[120,116,102],.12))}})}
  // the steel bridge: a girder and floor beams, the latticed rail, and the truss standing over it in riveted panels
  function truss(){var T=p.road,L=u0<T[0]?T[0]-T[1]:T[0]+T[1],o=L>T[0]?-1:1,vf=farAt(L)-16,vN=v0-42,st=sn?[190,196,198]:[164,166,160],dk=mix(st,[44,48,50],.45),con=[176,170,156];add(L,vf+10,function(){var i,j,a,b,n=7,z0=58,z1=128;
      quad([[L,vf-150,40],[L,vf-60,z0],[L,vf,z0],[L,vf+8,0],[L,vf-150,0]],mix(con,[90,84,72],.4));quad([[L+o*50,vf-4,0],[L,vf-4,0],[L,vf-4,z0],[L+o*50,vf-4,z0]],con);
      quad([[L+o*2*T[1],vf,z0-3],[L+o*2*T[1],vN,z0-3],[L,vN,z0-3],[L,vf,z0-3]],[38,40,42]);
      for(i=0;i<=22;i++){a=lerp(vf,vN,i/22);bar([L,a,z0-4],[L+o*2*T[1],a,z0-4],5,[62,64,64])}
      [[L+o*2*T[1],1],[L,0]].forEach(function(s){var x=s[0],col=s[1]?mix(st,[70,80,86],.5):st;quad([[x,vf,z0-9],[x,vN,z0-9],[x,vN,z0+5],[x,vf,z0+5]],mix(col,dk,.4));
        if(!s[1])for(i=0;i<64;i++){a=lerp(vf,vN,i/64);b=lerp(vf,vN,(i+1.6)/64);bar([x,a,z0+8],[x,b,z0+30],1.5,dk);bar([x,b,z0+8],[x,a,z0+30],1.5,col)}
        bar([x,vf,z0+31],[x,vN,z0+31],3.4,col);
        for(i=0;i<=n;i++){a=lerp(vf,vN,i/n);if(i&&i<n)bar([x,a,z0],[x,a,z1],5,dk);if(i<n){b=lerp(vf,vN,(i+1)/n);if(!i)bar([x,a,z0],[x,b,z1],9,col);else if(i===n-1)bar([x,a,z1],[x,b,z0],9,col);else bar(i%2?[x,a,z1]:[x,a,z0],i%2?[x,b,z0]:[x,b,z1],4.4,col)}}
        bar([x,lerp(vf,vN,1/n),z1],[x,lerp(vf,vN,(n-1)/n),z1],10,sn?[236,241,247]:col)})})}
  function trestle(){var T=p.trestle,a=T[0]-T[1],b=T[0]+T[1],L=u0<T[0]?a:b,o=L===a?1:-1;add(L,20,function(){var wood=[112,94,78],i,t;for(i=0;i<9;i++){var v1=lerp(-30,v0-44,i/8);[0,.33,.66,1].forEach(function(t){bar([L+o*t*T[1]*2-o*16*(t<.5?1:-1),v1,0],[L+o*t*T[1]*2,v1,116],11,mix(wood,[40,34,30],t*.4))});bar([L-o*8,v1,30],[L+o*T[1]*2,v1,100],5,wood);bar([L-o*4,v1,112],[L+o*T[1]*2+o*4,v1,112],11,wood);if(i<8)bar([L,v1,20],[L,lerp(-30,v0-44,(i+1)/8),100],5,wood)}
      quad([[L,-30,118],[L,v0-40,118],[L,v0-40,134],[L,-30,134]],mix(wood,[30,26,24],.2));for(i=0;i<34;i++){t=lerp(-30,v0-44,i/33);bar([L-o*9,t,137],[L+o*4,t,137],7,sn?[232,238,246]:mix(wood,[176,160,140],.3))}bar([L+o*10,-30,143],[L+o*10,v0-44,143],4,[146,120,104])})}
  function plank(){var a=p.plank[0],hw=p.plank[1]||12;hw=Math.min(hw,20);add(a,farAt(a)+8,function(){var vf=farAt(a)-16,vN=v0-46,L=u0<a?a-hw:a+hw,wood=[168,146,114],i;for(i=0;i<5;i++){var t=lerp(vf+8,vN,i/4);bar([a-hw,t,0],[a-hw,t,24],6,wood);bar([a+hw,t,0],[a+hw,t,24],6,wood)}
      quad([[L,vf,20],[L,vN,20],[L,vN,28],[L,vf,28]],mix(wood,[50,40,30],.4));boards([[a-hw,vf,28],[a-hw,vN,28],[a+hw,vN,28],[a+hw,vf,28]],26,sn?[238,244,250]:wood,[60,48,36]);var S0=u0<a?a+hw:a-hw;for(i=0;i<5;i++){t=lerp(vf+8,vN,i/4);bar([S0,t,28],[S0,t,70],5,wood)}bar([S0,vf+8,68],[S0,vN,68],5,mix(wood,[255,244,220],.2))})}

  /* ----- The light of the hour over all of it ----- */
  function finish(){var K0=[[0,212,206,230],[.07,255,236,212],[.17,255,248,234],[.3,255,255,255],[.68,255,255,250],[.8,255,240,214],[.9,255,216,196],[1,190,172,208]],i=1,q,g;
    if(night){var c0now=c.getImageData(0,0,W,g0).data;c.globalCompositeOperation='multiply';c.fillStyle='rgb(92,116,172)';c.fillRect(0,0,W,H);c.globalCompositeOperation='screen';var mx=0,my=hz*.34,open=0,now=c0now;[.74,.80,.66,.86,.58,.24,.18,.32,.10,.92,.5,.4].some(function(q){mx=W*q;return open=[[0,0],[1,0],[-1,0],[0,1],[0,-1]].every(function(o){var z=((my+o[1]*H*.034|0)*W+(mx+o[0]*H*.034|0))*4;return Math.abs(now[z]-sky0[z])+Math.abs(now[z+1]-sky0[z+1])<9})});if(!open)mx=W*.74;g=c.createRadialGradient(mx,my,0,mx,my,W*.34);g.addColorStop(0,'rgba(150,180,230,.5)');g.addColorStop(1,'rgba(60,90,150,0)');c.fillStyle=g;c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over';if(open){c.fillStyle='#f2efdc';c.beginPath();c.arc(mx,my,H*.034,0,7);c.fill()}
      c.globalCompositeOperation='screen';for(i=0;i<46;i++){y=lerp(Y(dist-20),H,i/46);x=mx+(r()-.5)*W*.05*(1+i/20);c.fillStyle='rgba(190,212,250,'+(.10+r()*.4).toFixed(2)+')';c.beginPath();c.ellipse(x,y,W*(.008+r()*.026)*(1+i/30),1+i*.05,0,0,7);c.fill()}c.globalCompositeOperation='source-over';return}
    while(i<K0.length-1&&K0[i][0]<day)i++;q=clamp((day-K0[i-1][0])/(K0[i][0]-K0[i-1][0]),0,1);c.globalCompositeOperation='multiply';c.fillStyle=css([1,2,3].map(function(k){return lerp(K0[i-1][k],K0[i][k],q)*(1-gray*.12)}));c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over';
    // the near water is in the picture's own shade, so the fish in front of it stands out
    g=c.createLinearGradient(0,H*.62,0,H);g.addColorStop(0,'rgba(4,24,30,0)');g.addColorStop(1,'rgba(4,24,30,.30)');c.fillStyle=g;c.fillRect(0,H*.62,W,H*.38)}
  }
root.View={plan:plan,floor:floor,paint:paint,treePicture:treePicture};
})(typeof self!=='undefined'?self:this);
