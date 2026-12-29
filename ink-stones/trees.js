/* Ink & Stone: trees. Every tree is grown from its seed as limbs and foliage with
   real depth. Leafy crowns become a map of light and dark that is filled with
   thousands of small leaf scribbles, up to solid black in the deep shade.
   Evergreens are built bough by bough from needle strokes. */
(function(root){
'use strict';
const base=typeof module!=='undefined'&&module.exports?require('./stones.js'):root.InkStones;
const {pen,hatch,noise,rng,rnd,clamp,mix,unit,dot,contours}=base.ink,W=base.W,H=base.H,TAU=Math.PI*2,PAPER=base.ink.PAPER;
const G=2,GW=Math.ceil(W/G),GH=Math.ceil(H/G);
const SPECIES={
 oak:{name:'Oak',kind:'deciduous'},maple:{name:'Maple',kind:'deciduous'},birch:{name:'Birch',kind:'deciduous'},
 willow:{name:'Weeping willow',kind:'deciduous'},bare:{name:'Bare winter tree',kind:'deciduous'},
 spruce:{name:'Spruce',kind:'evergreen'},pine:{name:'Pine',kind:'evergreen'},cedar:{name:'Red cedar',kind:'evergreen'}
};
const ofKind=k=>Object.keys(SPECIES).filter(s=>SPECIES[s].kind===k),pick=(r,a)=>a[Math.floor(r()*a.length)];
const CHOICES=['any','deciduous','evergreen',...Object.keys(SPECIES)];
function chooseSpecies(r,choice){
 if(SPECIES[choice])return choice;
 const kind=choice==='deciduous'||choice==='evergreen'?choice:r()<.5?'deciduous':'evergreen';
 return pick(r,ofKind(kind));
}
// ---- Growing. Units are pixels at the tree's own scale: x right, y up, z toward the viewer. ----
const lerp3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
function curve(a,b,ctrl,r0,r1,n,r,wob){
 const pts=[],s=Math.floor(r()*1e9);
 for(let i=0;i<=n;i++){
  const t=i/n,p=lerp3(lerp3(a,ctrl,t),lerp3(ctrl,b,t),t),w=wob*Math.sin(t*Math.PI);
  pts.push({p:[p[0]+noise(t*4,1,s)*w,p[1]+noise(t*4,9,s)*w*.5,p[2]],r:mix(r0,r1,Math.pow(t,.8))});
 }
 return pts;
}
const at=(limb,t)=>{const k=clamp(t)*(limb.length-1),i=Math.min(limb.length-2,Math.floor(k)),f=k-i;return {p:lerp3(limb[i].p,limb[i+1].p,f),r:mix(limb[i].r,limb[i+1].r,f)};};
function trunkOf(r,h,rad,lean,bend,flare=1.7){
 const top=[lean*h,h,0],limb=curve([0,0,0],top,[lean*h*.3+rnd(r,-bend,bend)*h,h*.5,0],rad,rad*.16,16,r,h*.02);
 for(let i=0;i<limb.length;i++){const y=limb[i].p[1]/(rad*2.6);limb[i].r*=1+(flare-1)*Math.exp(-y*1.9);}
 return limb;
}
// A crown is a few big masses around the limbs, each covered in smaller tufts.
function crownTree(r,spec,h){
 const limbs=[],masses=[],clumps=[],rad=h*spec.trunk*rnd(r,.88,1.12),lean=rnd(r,-.05,.05),
  trunk=trunkOf(r,h*spec.trunkTop,rad,lean,spec.bend||.03);
 limbs.push({pts:trunk,bark:spec.bark,main:true});
 const cy=h*spec.cy,rx=h*spec.rx*rnd(r,.9,1.1),ry=h*spec.ry,cx=lean*h*.8,n=Math.round(spec.n*rnd(r,.88,1.12)),phase=rnd(r,0,TAU);
 for(let i=0;i<n;i++){
  const v=1-2*(i+.5)/n,a=phase+i*2.39996+rnd(r,-.4,.4),q=Math.sqrt(1-v*v),k=i%4===0?rnd(r,.86,1.06):rnd(r,.46,.84),y=v*k*1.04,px=spec.shape?spec.shape(y):1;
  const R=h*spec.size*rnd(r,.62,1.30)*(k>.86?.74:1)*(spec.sizeAt?spec.sizeAt(y):1);
  masses.push({c:[cx+Math.cos(a)*q*k*rx*px,cy+y*ry,Math.sin(a)*q*k*rx*px*.85],rx:R*(spec.wide||1),ry:R*(spec.tall||.85)});
 }
 if(spec.core)for(let i=0;i<4;i++)masses.push({c:[cx,cy+(i/3-.5)*ry*1.35,-rx*.2],rx:rx*spec.core*(1-.18*i),ry:ry*.45,core:true});
 for(const m of masses){
  const area=m.rx*m.ry,tuft=h*(spec.tuft||.034),count=Math.min(46,Math.round(area*3.4/(tuft*tuft)));
  for(let i=0;i<count;i++){
   const z=rnd(r,-.35,1),a=rnd(r,0,TAU),q=Math.sqrt(1-z*z)*.94,u=Math.cos(a)*q,v=Math.sin(a)*q,s=tuft*rnd(r,.65,1.45);
   clumps.push({m,u,v,w:z,c:[m.c[0]+u*m.rx,m.c[1]+v*m.ry,m.c[2]+z*m.rx],rx:s*1.15,ry:s*.88,seed:Math.floor(r()*1e9)});
  }
  if(m.core||r()<(spec.skipLimb||.1))continue;
  const low=clamp((m.c[1]-h*spec.fork)/(h*spec.trunkTop)*.55+spec.fork/spec.trunkTop,.1,.97),from=at(trunk,low),
   ctrl=[mix(from.p[0],m.c[0],.55),mix(from.p[1],m.c[1],spec.rise??.35),mix(from.p[2],m.c[2],.5)];
  limbs.push({pts:curve(from.p,m.c,ctrl,from.r*rnd(r,.42,.62),h*.0022,12,r,h*.04),bark:spec.bark});
 }
 return {limbs,clumps,crown:{x:cx,y:cy,rx:rx+h*spec.size*.6,ry:ry+h*spec.size*.5},spread:rx};
}
function bareTree(r,h){
 const limbs=[],rad=h*.034*rnd(r,.9,1.15),trunk=trunkOf(r,h*.36,rad,rnd(r,-.05,.05),.03);
 for(const q of trunk)q.r=Math.max(q.r,rad*.80);
 limbs.push({pts:trunk,bark:'furrow',main:true});
 let spread=0;
 (function grow(p,dir,len,rd,level){
  const end=[p[0]+dir[0]*len,p[1]+dir[1]*len,p[2]+dir[2]*len],kink=len*.16,
   pts=curve(p,end,[(p[0]+end[0])/2+rnd(r,-kink,kink),(p[1]+end[1])/2+rnd(r,-kink,kink)*.6,(p[2]+end[2])/2],rd,rd*.64,level<3?8:5,r,len*.10);
  limbs.push({pts,bark:'furrow'});spread=Math.max(spread,Math.abs(end[0]));
  if(level>=6||rd<.42)return;
  const n=level===0?2:r()<.28?3:2,tw=rnd(r,0,TAU);
  for(let i=0;i<n;i++){
   const a=tw+i*TAU/n+rnd(r,-.5,.5),open=rnd(r,.34,.72)*(i===0?.70:1.15);
   let d=unit([dir[0]*Math.cos(open)+Math.cos(a)*Math.sin(open),dir[1]*Math.cos(open)+Math.sin(a)*Math.sin(open)*.55+.10,dir[2]*Math.cos(open)+Math.sin(a+1)*Math.sin(open)*.7]);
   grow(pts[pts.length-1].p,d,len*rnd(r,.70,.92)*(i===0?1:.88),rd*(i===0?.69:.53),level+1);
  }
  // Fine side shoots along the limb.
  if(level>0)for(let i=0;i<2;i++){const q=at(pts,rnd(r,.3,.85)),s=r()<.5?-1:1,d=unit([dir[0]+s*rnd(r,.5,1.1)*dir[1],dir[1]+rnd(r,0,.5),dir[2]]);
   grow(q.p,d,len*rnd(r,.35,.55),Math.min(q.r*.42,h*.0045),Math.max(level+2,4));}
 })(trunk[trunk.length-1].p,unit([rnd(r,-.12,.12),1,0]),h*.165,rad*.80,0);
 // Two strong side limbs give the winter silhouette its spread.
 for(const s of [-1,1]){
  const q=at(trunk,rnd(r,.80,.96)),n0=limbs.length;
  (function arm(p,dir,len,rd,level){
   const end=[p[0]+dir[0]*len,p[1]+dir[1]*len,p[2]+dir[2]*len],pts=curve(p,end,[(p[0]+end[0])/2,(p[1]+end[1])/2-len*.06,(p[2]+end[2])/2],rd,rd*.62,8,r,len*.12);
   limbs.push({pts,bark:'furrow'});spread=Math.max(spread,Math.abs(end[0]));
   if(level>=6||rd<.42)return;
   for(let i=0;i<(r()<.4?3:2);i++){const o=rnd(r,.22,.62)*(i%2?1:-1),c=Math.cos(o),sn=Math.sin(o);
    arm(end,unit([dir[0]*c-dir[1]*sn,dir[0]*sn+dir[1]*c+.10,dir[2]+rnd(r,-.3,.3)]),len*rnd(r,.68,.88),rd*(i===0?.70:.54),level+1);}
   if(level>0){const q=at(pts,rnd(r,.35,.8));arm(q.p,unit([dir[0]*.6,Math.abs(dir[1])+.7,dir[2]]),len*.45,Math.min(q.r*.4,h*.004),Math.max(level+2,4));}
  })(q.p,unit([s*rnd(r,.75,1.05),rnd(r,.55,.85),rnd(r,-.4,.5)]),h*rnd(r,.13,.16),rad*.52,1);
  if(limbs.length===n0)break;
 }
 return {limbs,clumps:[],spread:spread*.7,crown:{x:0,y:h*.65,rx:spread,ry:h*.35}};
}
// A spruce: a straight dark trunk, uneven tiers of boughs that dip and then lift at the tip.
function spruceTree(r,h){
 const rad=h*.0115*rnd(r,.9,1.2),lean=rnd(r,-.012,.012),trunk=trunkOf(r,h*.985,rad,lean,.006,1.7);
 for(let i=0;i<trunk.length;i++)trunk[i].r=Math.max(.7,rad*(1-i/(trunk.length-1)*.93)*(i?1:1.55));
 const boughs=[],twigs=[],start=h*rnd(r,.17,.36),wide=h*rnd(r,.195,.245),uneven=Math.floor(r()*1e9);
 let y=start,row=0;
 while(y<h*.965){
  const t=(y-start)/(h*.965-start),env=wide*(Math.pow(1-t,.80)*mix(.80,1,Math.min(1,t*5)))+h*.012;
  for(const sd of [-1,1]){
   const len=env*(1+.55*noise(row*.55,sd*7,uneven))*rnd(r,.55,1.18);
   boughs.push({x:at(trunk,y/(h*.985)).p[0],y:y+rnd(r,-.006,.006)*h,sd,len,front:0,t,seed:Math.floor(r()*1e9)});
  }
  if(r()<.95)boughs.push({x:at(trunk,y/(h*.985)).p[0],y:y+rnd(r,-.01,.004)*h,sd:r()<.5?-1:1,len:env*rnd(r,.30,.62),front:1,t,seed:Math.floor(r()*1e9)});
  y+=h*mix(.0245,.0160,t)*rnd(r,.60,1.5);row++;
 }
 for(let i=0,n=Math.round((start/h)*46);i<n;i++){const ty=mix(h*.10,start*1.12,Math.sqrt(r()));twigs.push({x:at(trunk,ty/(h*.985)).p[0],y:ty,sd:r()<.5?-1:1,len:h*rnd(r,.02,.095)});}
 return {limbs:[{pts:trunk,bark:'dark',main:true}],clumps:[],boughs,twigs,spread:wide*1.1,crown:{x:0,y:h*.6,rx:wide,ry:h*.4}};
}
// A wind-shaped pine: a crooked trunk, a few long broken limbs, and flat pads of needles.
function pineTree(r,h){
 const rad=h*.021*rnd(r,.9,1.15),lean=rnd(r,-.09,.09),trunk=trunkOf(r,h*.93,rad,lean,.07,1.8),limbs=[{pts:trunk,bark:'plate',main:true}],pads=[],twigs=[],s0=Math.floor(r()*1e9);
 for(let i=2;i<trunk.length;i++)trunk[i].p[0]+=noise(i*.5,3,s0)*h*.022;
 const n=Math.round(rnd(r,17,22));let sd=r()<.5?-1:1;
 for(let i=0;i<n;i++){
  const t=i/(n-1),v=mix(.36,.985,Math.pow(t,.88)),q=at(trunk,v),len=h*(mix(.25,.055,Math.pow(t,1.25)))*rnd(r,.62,1.2);sd=r()<.82?-sd:sd;
  const end=[q.p[0]+sd*len,q.p[1]+len*rnd(r,-.12,.34),rnd(r,-1,1)*h*.05],pts=curve(q.p,end,[q.p[0]+sd*len*.45,q.p[1]+len*rnd(r,-.20,.12),0],Math.max(1.3,q.r*rnd(r,.34,.5)),h*.0014,12,r,h*.045);
  limbs.push({pts,bark:'plate'});
  const k=Math.max(1,Math.round(len/(h*.055)));
  for(let j=0;j<k;j++){
   const f=clamp(1-j*.27+rnd(r,-.06,.04)),e=at(pts,f),up=rnd(r,.008,.040)*h,px=e.p[0]+rnd(r,-.012,.012)*h,py=e.p[1]+up;
   if(j)limbs.push({pts:curve(e.p,[px+sd*h*.012,py,0],[e.p[0]+sd*h*.012,e.p[1]+up*.3,0],h*.0022,h*.0010,5,r,h*.012),bark:'plate'});
   for(let m=0,q=2+Math.floor(r()*3);m<q;m++)pads.push({x:px+(m?rnd(r,-.05,.05)*h:0),y:py+(m?rnd(r,-.020,.028)*h:0),z:end[2]+j,rx:h*rnd(r,.018,.044)*mix(1.1,.75,t),ry:h*rnd(r,.010,.022),seed:Math.floor(r()*1e9)});
  }
 }
 const tip=trunk[trunk.length-1].p;for(let i=0;i<3;i++)pads.push({x:tip[0]+rnd(r,-.02,.02)*h,y:tip[1]+rnd(r,-.012,.022)*h,z:1,rx:h*rnd(r,.026,.042),ry:h*.016,seed:Math.floor(r()*1e9)});
 for(let i=0;i<9;i++){const v=rnd(r,.14,.55),q=at(trunk,v);twigs.push({x:q.p[0],y:q.p[1],sd:r()<.5?-1:1,len:h*rnd(r,.03,.10)});}
 return {limbs,clumps:[],pads,twigs,spread:h*.24,crown:{x:lean*h,y:h*.66,rx:h*.26,ry:h*.3}};
}
function willowTree(r,h){
 const t=crownTree(r,{trunk:.036,trunkTop:.60,bend:.08,bark:'furrow',cy:.74,rx:.27,ry:.15,n:12,size:.08,wide:1.15,tall:.75,fork:.30,rise:.80,skipLimb:0},h),strands=[],w=t.spread+h*.14,locks=64;t.clumps=[];
 // Strands fall in locks from arching boughs, with paper and shade left between them.
 for(let j=0;j<locks;j++){
  const la=j*2.39996,lq=Math.sqrt((j+.5)/locks)*.97,drop=rnd(r,.55,1),n=Math.round(rnd(r,5,9)),dark=rnd(r,-.10,.16);
  for(let i=0;i<n;i++){
   const lx=Math.cos(la)*lq+rnd(r,-.05,.05),lz=Math.sin(la)*lq+rnd(r,-.05,.05),q=Math.min(1,Math.hypot(lx,lz)),x=lx*w,dome=Math.sqrt(Math.max(0,1-q*q)),
    y=h*(.60+.35*dome)+rnd(r,-.02,.02)*h+h*.02*noise(lx*4,lz*4,7),len=(y-h*mix(.34,.10,q))*drop*rnd(r,.80,1.05);
   strands.push({x:t.crown.x+x,y,z:lz*w,len,out:x/w,dark,seed:Math.floor(r()*1e9)});
  }
 }
 return {...t,strands,spread:w};
}
const FORMS={
 oak:(r,h)=>({...crownTree(r,{trunk:.046,trunkTop:.60,bend:.06,bark:'furrow',cy:.625,rx:.41,ry:.265,n:22,size:.112,wide:1.2,tall:.80,fork:.18,rise:.42},h),leaf:1.1}),
 maple:(r,h)=>({...crownTree(r,{trunk:.027,trunkTop:.74,bark:'furrow',cy:.56,rx:.245,ry:.355,n:25,size:.100,tall:.95,fork:.20,rise:.30,core:.55,shape:y=>1.10-.42*Math.max(0,y)-.10*Math.max(0,-y)},h),leaf:1}),
 birch:(r,h)=>({...crownTree(r,{trunk:.0185,trunkTop:.90,bend:.06,bark:'birch',cy:.62,rx:.175,ry:.325,n:24,size:.052,wide:1.2,tall:.85,tuft:.024,fork:.26,rise:.12,skipLimb:0,shape:y=>1.08-.45*Math.max(0,y)},h),leaf:.85,airy:true}),
 willow:willowTree,bare:bareTree,spruce:spruceTree,pine:pineTree,
 cedar:(r,h)=>({...crownTree(r,{trunk:.018,trunkTop:.80,bark:'string',cy:.53,rx:.150,ry:.430,n:36,size:.056,tall:1.5,wide:1.0,tuft:.027,fork:.08,rise:.2,core:.62,skipLimb:.85,shape:y=>1-.90*Math.max(0,y)+1.5*Math.pow(Math.max(0,-y),2.2)},h),leaf:1,flame:true})
};
// ---- Composing ----
function scene(seed,subject,choice){
 const r=rng((seed^0x7ee5a1)>>>0),flip=r()<.5,trees=[];
 choice=CHOICES.includes(choice)?choice:'any';
 const slope=subject==='grove'?rnd(r,-.16,.16):0;
 const plant=(species,x,y,h,far)=>{const tr=rng(Math.floor(r()*4294967296));trees.push({species,x,y,h,far,seed:Math.floor(tr()*4294967296),...FORMS[species](tr,h)});};
 if(subject==='grove'){
  const n=4+Math.floor(r()*3),dir=r()<.5?-1:1;
  let kinds=[];for(let i=0;i<n;i++)kinds.push(chooseSpecies(r,choice==='any'?(i%2?'deciduous':'evergreen'):choice));
  if(choice==='any'&&r()<.5)kinds.reverse();
  // Leading tree off-center, a companion opposite, and smaller trees set back between them.
  const slots=[[0,1],[.36,.84],[.80,.70],[.62,.74],[.97,.62],[1,.56]],xs=[600+dir*rnd(r,110,170),600-dir*rnd(r,190,250),600-dir*rnd(r,10,60),600+dir*rnd(r,330,380),600-dir*rnd(r,370,410),600+dir*rnd(r,215,265)];
  for(let i=0;i<n;i++){const far=slots[i][0],h=720*slots[i][1]*rnd(r,.94,1.04)*(kinds[i]==='willow'||kinds[i]==='oak'?.90:1);plant(kinds[i],xs[i],mix(806,694,far)+(xs[i]-600)*slope*mix(1,.6,far)+rnd(r,-5,5)-Math.abs(slope)*90,h,far);}
  trees.sort((a,b)=>a.y-b.y);
 }else{
  const sp=chooseSpecies(r,choice),h={oak:735,maple:735,birch:765,willow:705,bare:745,spruce:765,pine:765,cedar:735}[sp];
  plant(sp,600+(flip?25:-25),815,h,0);
 }
 return {trees,flip,slope,light:unit([flip?.74:-.74,.55,.38]),subject};
}
// ---- Inking ----
const hex=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),t)).toString(16).padStart(2,'0')).join('');
function shape(c,pts){c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath();}
// Loose little leaf scribbles, gathered by nib width so thousands stay quick.
function scribbler(c,r){
 const bins=[.62,.85,1.1,1.4].map(w=>({w,p:new Path2D()}));
 return {leaf(x,y,size,a,weight){
   const p=bins[Math.max(0,Math.min(3,Math.round(weight*3)))].p,n=r()<.45?3:2;p.moveTo(x,y);
   for(let i=0;i<n;i++){const b=a+rnd(r,.5,1.5)*(i%2?-1:1),l=size*rnd(r,.7,1.25),mx=x+Math.cos(b)*l*.8,my=y+Math.sin(b)*l*.8;a+=rnd(r,-1.5,1.5);x+=Math.cos(a)*l;y+=Math.sin(a)*l;p.quadraticCurveTo(mx,my,x,y);}
  },
  stroke(x,y,x2,y2,bow,weight){const p=bins[Math.max(0,Math.min(3,Math.round(weight*3)))].p;p.moveTo(x,y);p.quadraticCurveTo((x+x2)/2+(y2-y)*bow,(y+y2)/2-(x2-x)*bow,x2,y2);},
  flush(color,k=1){c.strokeStyle=color;for(const b of bins){c.lineWidth=b.w*k;c.stroke(b.p);b.p=new Path2D();}}};
}
function drawTree(c,t,s,o){
 const {detail,outline}=o,ink=hex(o.ink,PAPER,outline?0:t.far*.46),r=rng(t.seed),L=s.light,sun=Math.sign(L[0]),h=t.h,S=(x,y)=>[t.x+x,t.y-y],k=clamp(h/700,.62,1.1),
  tone=new Float32Array(GW*GH).fill(-1),pencil=scribbler(c,r);
 const idx=(x,y)=>{const i=Math.floor(x/G),j=Math.floor(y/G);return i<0||j<0||i>=GW||j>=GH?-1:j*GW+i;},setTone=(x,y,v)=>{const i=idx(x,y);if(i>=0)tone[i]=v;},toneAt=(x,y)=>{const i=idx(x,y);return i<0?-1:tone[i];};
 const mark=(a,b,w,rough=.5)=>pen(c,a,b,r,w,rough);
 c.fillStyle=ink;c.strokeStyle=ink;
 function limb(l){
  if(outline&&!l.main&&t.species!=='bare')return; // inside the crown, so not part of the outline
  const pts=l.pts,left=[],right=[],s0=Math.floor(r()*1e9);
  for(let i=0;i<pts.length;i++){
   const a=pts[Math.max(0,i-1)].p,b=pts[Math.min(pts.length-1,i+1)].p,dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,q=pts[i],
    f=side=>q.r*(1+(l.main?.14:.10)*noise(i*1.3,side,s0)),p=S(q.p[0],q.p[1]);
   left.push([p[0]-dy/d*f(2),p[1]-dx/d*f(2)]);right.push([p[0]+dy/d*f(8),p[1]+dx/d*f(8)]);
  }
  const big=pts[0].r;
  if(big<1.5*k){for(let i=1;i<pts.length;i++){const a=S(...pts[i-1].p),b=S(...pts[i].p);mark(a,b,Math.max(.7,(pts[i-1].r+pts[i].r)*1.05),.7);}return;}
  c.fillStyle=PAPER;shape(c,left.concat(right.slice().reverse()));c.fill();c.fillStyle=ink;
  const P=(u,v)=>{const f=clamp(v)*(pts.length-1),i=Math.min(pts.length-2,Math.floor(f)),g=f-i,a=mix(left[i][0],left[i+1][0],g),b=mix(left[i][1],left[i+1][1],g),x=mix(right[i][0],right[i+1][0],g),y=mix(right[i][1],right[i+1][1],g),m=(u+1)/2;return [mix(a,x,m),mix(b,y,m)];};
  const e=P(1,.5),f=P(-1,.5),side=(e[0]-f[0])*L[0]-(e[1]-f[1])*L[1]>0?-1:1;
  let length=0;for(let i=1;i<pts.length;i++)length+=Math.hypot(pts[i].p[0]-pts[i-1].p[0],pts[i].p[1]-pts[i-1].p[1]);
  const under=v=>{if(!t.clumps.length&&!t.strands)return 0;return clamp((mix(pts[0].p[1],pts[pts.length-1].p[1],v)-t.crown.y+t.crown.ry*.80+h*.07)/(h*.12))*.6;};
  const dusk=l.bark==='dark'?.50:0,shadeAt=(u,v)=>clamp(.34+dusk+.62*u*side+under(v)+.20*noise(u*2.3,v*length*.025,s0)+(l.main?.25*Math.exp(-v*length/(big*3)):0));
  for(const [edge,sg] of [[left,-1],[right,1]])for(let i=1;i<edge.length;i++)mark(edge[i-1],edge[i],outline?1.7:sg===side?2.0:1.05,1);
  if(outline)return;
  const birch=l.bark==='birch',width=big*2;
  // Bark: fine broken strokes along the limb, crowding together into black on the shaded side.
  const strokes=Math.round(length*width/(detail?5.2:9));
  for(let i=0;i<strokes;i++){
   const u=rnd(r,-.98,.98),v=r(),d=shadeAt(u,v);
   if(r()>(birch?clamp((d-.45)*1.9):Math.pow(d,1.25)*1.25+.03))continue;
   const len=rnd(r,4,l.bark==='plate'?11:17)*k/length,w=.10*noise(v*length*.05,u*4,s0),a=P(clamp(u+w,-1,1),v),b=P(clamp(u+w+rnd(r,-.10,.10),-1,1),v+len);
   pencil.stroke(a[0],a[1],b[0],b[1],rnd(r,-.12,.12),d*1.05-.05);
  }
  // Deep furrows give the bark its relief.
  if(!birch&&big>4)for(let i=0;i<length*width/(l.bark==='plate'?110:190);i++){
   let u=rnd(r,-.8,.9),v=r();if(shadeAt(u,v)<.22)continue;
   for(let j=0;j<3;j++){const u2=clamp(u+rnd(r,-.20,.20),-1,1),v2=v+rnd(r,3,9)*k/length;mark(P(u,v),P(u2,v2),rnd(r,1,2.1),1);if(l.bark==='plate'&&r()<.5)mark(P(u2,v2),P(clamp(u2+rnd(r,.15,.4),-1,1),v2+rnd(r,-3,3)/length),1.2,1);u=u2;v=v2;}
  }
  if(birch){ // white bark: curved bands of short ticks, dark scars, shade down one side
   const bands=length/(rnd(r,15,21)*k);
   for(let i=0;i<bands;i++){const v=(i+r())/bands,from=rnd(r,-1,.2),to=from+rnd(r,.45,1.5),tall=(r()<.25?rnd(r,3,5.5):rnd(r,1.2,2.6))/length;
    for(let u=from;u<Math.min(1,to);u+=1.5/big){const bow=(1-u*u)*-2.2/length;const a=P(u,v+bow),b=P(u,v+bow+tall*rnd(r,.6,1.2));pencil.stroke(a[0],a[1],b[0],b[1],0,.55);}}
   for(let i=0;i<length/(60*k);i++){const v=r(),u=rnd(r,-.5,.5);for(let j=0;j<9;j++){const a=P(u+rnd(r,-.25,.25),v+rnd(r,-3,3)/length);mark(a,[a[0]+rnd(r,-3,3),a[1]+rnd(r,-1,1)],1.7,.6);}}
  }
  if(l.main&&t.species!=='spruce'){ // roots gripping the soil, with dark hollows between them
   for(let i=0;i<7;i++){const u=mix(-1.05,1.05,(i+r()*.7)/7),a=P(clamp(u,-1,1)*.8,rnd(r,.05,.10)),b=P(clamp(u,-1,1),0),e=[b[0]+u*big*rnd(r,.35,1.0),b[1]+rnd(r,1,6)];
    for(let j=0;j<4;j++){const g=rnd(r,-1.6,1.6);mark([a[0]+g*.6,a[1]+g],[b[0]+g,b[1]+g*.4],rnd(r,.9,2),1.5);}mark(b,e,2.1,2);}
  }
  pencil.flush(ink);
 }
 // ---- Leafy crowns ----
 const crown=t.crown,owner=[];
 function crownMap(){
  for(const m of t.clumps.slice().sort((a,b)=>a.c[2]-b.c[2])){
   const p0=rnd(r,0,TAU),R=a=>1+.20*Math.sin(a*3+p0)+.12*Math.sin(a*5+p0*2),M=m.m,
    gx=clamp((m.c[0]-crown.x)/crown.rx,-1,1),gy=clamp((m.c[1]-crown.y)/crown.ry,-1,1),
    whole=gx*L[0]+gy*L[1]+Math.sqrt(Math.max(0,1-gx*gx-gy*gy))*L[2],mass=m.u*L[0]+m.v*L[1]+Math.max(0,m.w)*L[2],deep=clamp(-m.c[2]/crown.rx*.9+(M.core?.25:0));
   const [ex,ey]=S(m.c[0],m.c[1]),bx=m.rx*1.5,by=m.ry*1.5;
   for(let y=-by;y<by;y+=G)for(let x=-bx;x<bx;x+=G){
    const a=Math.atan2(y,x),reach=R(a);
    // The tuft drops a little shade on whatever is behind and below it.
    if(!outline){const sx=(x+sun*m.rx*.24)/m.rx,sy=(y+m.ry*.30)/m.ry;if(sx*sx+sy*sy<1.15){const i=idx(ex+x,ey-y);if(i>=0&&tone[i]>=0)tone[i]=Math.min(1,tone[i]+.13);}}
    const u=x/m.rx,v=y/m.ry,q=Math.hypot(u,v);if(q>reach)continue;
    const px=ex+x,py=ey-y;if(!outline&&noise(px*.045,py*.045,t.seed)<(t.airy?-.36:-.66))continue; // sky showing through
    const small=u*L[0]+v*L[1]+Math.sqrt(Math.max(0,1-Math.min(1,q*q)))*L[2];
    setTone(px,py,outline?1:clamp((t.airy?.56:.68)-.50*whole-.50*mass-.22*small+.42*deep+.24*noise(px*.017,py*.017,t.seed)+.12*noise(px*.05,py*.05,t.seed^4),0,t.airy?.84:mix(1,.80,t.far)));
   }
  }
 }
 function crownInk(){
  const x0=Math.max(0,Math.floor((t.x+crown.x-crown.rx*1.5)/G)),x1=Math.min(GW,Math.ceil((t.x+crown.x+crown.rx*1.5)/G)),y0=Math.max(0,Math.floor((t.y-crown.y-crown.ry*1.5)/G)),y1=Math.min(GH,Math.ceil((t.y-crown.y+crown.ry*1.5)/G));
  c.fillStyle=PAPER;for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++)if(tone[j*GW+i]>=0)c.fillRect(i*G-.3,j*G-.3,G+.6,G+.6);
  if(outline)return;
  // The darkest shade goes in as solid ink with a ragged edge.
  c.fillStyle=ink;const solid=(i,j)=>{const v=tone[j*GW+i];return v>.84+.17*noise(i*.42,j*.42,t.seed^5)+.12*noise(i*.13,j*.13,t.seed^9);};
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++)if(solid(i,j))c.fillRect(i*G-.2,j*G-.2,G+.4,G+.4);
  const size=(detail?2.5:3.4)*t.leaf*k,cell=G*G,mk=size*2.3*1.05,flame=t.flame;
  const put=(x,y,w)=>{if(flame){const a=-Math.PI/2+clamp((x-t.x-crown.x)/crown.rx,-1,1)*.45+rnd(r,-.5,.5),l=size*rnd(r,1.6,3.6);pencil.stroke(x,y,x+Math.cos(a)*l,y+Math.sin(a)*l,rnd(r,-.25,.25),w);}else pencil.leaf(x,y,size,rnd(r,0,TAU),w);};
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
   const v=tone[j*GW+i];if(v<0)continue;
   let edge=0;for(const [a,b] of [[2,0],[-2,0],[0,2],[0,-2]])if((tone[(j+b)*GW+i+a]??-1)<0)edge++;
   // Light leaves the paper alone; coverage climbs steeply through the midtones.
   const cover=clamp(.085+Math.pow(clamp((v-.06)/.76),1.35)*.80+(edge?.24:0),0,.93),n=-Math.log(1-cover)*cell/mk;
   if(r()<n)put((i+r())*G,(j+r())*G,clamp(.25+v*.75));
   if(edge&&r()<.26){const a=Math.atan2((j*G)-(t.y-crown.y),(i*G)-(t.x+crown.x)),q=rnd(r,1,size*3.6);put(i*G+Math.cos(a)*q,j*G+Math.sin(a)*q,clamp(.45+v*.6));}
  }
  pencil.flush(ink);
  // A few leaves catch the light inside the black.
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++)if(tone[j*GW+i]>.72&&r()<(detail?.052:.034)*(1.35-tone[j*GW+i]))put((i+r())*G,(j+r())*G,.45);
  pencil.flush(PAPER,.9);
  const box=[x0*G,y0*G,x1*G,y1*G],a=s.flip?50:-50,mid=(x,y)=>{const v=toneAt(x,y);return v<0?-1:v>.86?0:v;};
  c.fillStyle=ink;if(!flame)hatch(c,box,mid,r,{angle:a,gap:detail?4.2:6,width:.85,threshold:.36,min:7,step:2.5,flow:true});
 }
 // ---- Needles ----
 function bough(b){
  const n=Math.max(6,Math.ceil(b.len/2.3)),dip=b.front?rnd(r,.55,.95):mix(.50,.12,b.t)*rnd(r,.6,1.3),lift=b.front?.05:mix(.42,.28,b.t)*rnd(r,.7,1.3),pts=[],lit=b.sd===sun&&!b.front;
  for(let i=0;i<=n;i++){const f=i/n;pts.push(S(b.x+b.sd*b.len*f,b.y-b.len*(dip*f-lift*f*f*f)+noise(f*4,1,b.seed)*h*.004));}
  if(outline){for(let i=0;i<=n;i++){const w=h*.0125*Math.sin(Math.PI*clamp(i/n*.85+.12));for(let y=-w*.6;y<=w*1.2;y+=G)for(let x=-3;x<=3;x+=G)setTone(pts[i][0]+x,pts[i][1]+y,1);}return;}
  for(let i=1;i<=n;i++)if(i%2===0||i<n*.5)mark(pts[i-1],pts[i],mix(2.2,.8,i/n)*k,.4);
  const reach=Math.min(h*.0215*mix(1,.62,b.t),b.len*.30+2),dir=(i)=>{const a=pts[Math.max(0,i-1)],e=pts[Math.min(n,i+1)];return Math.atan2(e[1]-a[1],e[0]-a[0]);};
  for(let i=Math.floor(n*(b.front?0:.07));i<=n;i++){
   const f=i/n,a=dir(i),full=Math.sin(Math.PI*clamp(f*.80+.17)),gap=noise(f*5,3,b.seed)>.42;if(gap&&!b.front&&f<.8)continue;
   const m=(detail?4:3)-(lit&&r()<.45?1:0);
   for(let j=0;j<m;j++){
    const down=j===0?-1:1,turn=down*b.sd*rnd(r,.30,down>0?1.15:.75),l=reach*full*rnd(r,.40,1.12)*(down<0?.55:1),q=[pts[i][0]+rnd(r,-1.5,1.5),pts[i][1]+rnd(r,-1,1.5)],g=a+turn,x=q[0]+Math.cos(g)*l,y=q[1]+Math.sin(g)*l;
    mark(q,[x,y],rnd(r,1.0,2.3)*k*(lit?.85:1.08),1.6);
   }
  }
  // Side twigs fan off the bough and carry the ragged outer edge.
  for(let i=Math.floor(n*.18);i<n*.96;i+=Math.max(2,Math.round(h*.0125/2.3))){
   const f=i/n,down=r()<.68?1:-1,g=dir(i)+down*b.sd*rnd(r,.25,.72),l=Math.min(b.len*.42,h*.052*mix(1,.5,b.t))*(1.1-f*.6)*rnd(r,.5,1.2);let q=pts[i];const m=Math.ceil(l/3.2);
   for(let j=1;j<=m;j++){const g2=g-b.sd*j/m*.30,e=[q[0]+Math.cos(g2)*l/m,q[1]+Math.sin(g2)*l/m];mark(q,e,1.3*k,.4);for(const w of [-1,1]){const a=g2+w*rnd(r,.35,.95),z=reach*rnd(r,.28,.62)*(1.15-j/m*.6);mark(e,[e[0]+Math.cos(a)*z,e[1]+Math.sin(a)*z],rnd(r,.9,1.8)*k,1);}q=e;}
  }
  for(let j=0;j<4;j++){const e=pts[n],g=dir(n)+rnd(r,-.5,.5),l=reach*rnd(r,.4,.9);mark(e,[e[0]+Math.cos(g)*l,e[1]+Math.sin(g)*l],1.1*k,.8);}
  // Light along the upper side of a bough separates it from the one behind.
  c.fillStyle=PAPER;const flecks=Math.round(b.len*(lit?.20:.09)*(b.front?1.6:1));
  for(let j=0;j<flecks;j++){const i=Math.floor(rnd(r,.1,.92)*n),q=pts[i],g=dir(i)+b.sd*rnd(r,-.35,.75),l=reach*rnd(r,.25,.62),y=q[1]+rnd(r,-3,3)*k;mark([q[0],y],[q[0]+Math.cos(g)*l,y+Math.sin(g)*l],rnd(r,.6,1.25)*k,.8);}
  c.fillStyle=ink;
 }
 function pad(b){
  if(outline){for(let y=-b.ry*1.3;y<b.ry*2.1;y+=G)for(let x=-b.rx*1.1;x<b.rx*1.1;x+=G)if((x/b.rx/1.1)**2+(y/b.ry/(y<0?1.3:2.1))**2<1+.3*noise(x*.15,y*.15,b.seed)){const q=S(b.x+x,b.y+y);setTone(q[0],q[1],1);}return;}
  const n=Math.round(b.rx*b.ry*(detail?.42:.26)),l0=h*.0185;
  const burst=(u,v,m,w)=>{const p=S(b.x+u*b.rx,b.y+v*b.ry);for(let i=0;i<m;i++){const a=-Math.PI/2+u*.75+rnd(r,-1.25,1.25),l=l0*rnd(r,.55,1.15);pencil.stroke(p[0],p[1],p[0]+Math.cos(a)*l,p[1]+Math.sin(a)*l,rnd(r,-.12,.12),w);}};
  // Dense and dark underneath, open and spiky on top, lighter toward the sun.
  for(let i=0;i<n;i++){const a=rnd(r,0,TAU),q=Math.sqrt(r()),u=Math.cos(a)*q,v=Math.sin(a)*q,d=clamp(.44-.48*v-.30*u*sun-.12*((b.x-crown.x)/crown.rx)*sun);if(r()<.10+d*1.05&&noise((b.x+u*b.rx)*.06,(b.y+v*b.ry)*.09,t.seed)>-.42)burst(u*1.15,v*1.2,5,d*1.1);}
  pencil.flush(ink);
  for(let i=0;i<b.rx*.35;i++){const u=rnd(r,-.8,.8);burst(u,rnd(r,-.1,.9),2,.2);}pencil.flush(PAPER,.8);
  for(let i=0;i<b.rx*.7;i++){const u=rnd(r,-1,1),p=S(b.x+u*b.rx,b.y-b.ry*rnd(r,.5,1.0));mark(p,[p[0]+rnd(r,-1,1)*7*k,p[1]+rnd(r,-1,3)],rnd(r,1,2)*k,1);}
 }
 function twig(q){ // dead lower branches
  let p=S(q.x,q.y),a=q.sd>0?rnd(r,-.25,.35):Math.PI-rnd(r,-.25,.35);const n=5,w=t.species==='pine'?1.9:1.15;
  for(let i=0;i<n;i++){const e=[p[0]+Math.cos(a)*q.len/n,p[1]+Math.sin(a)*q.len/n];mark(p,e,w*(1-i*.16)*k,1);if(i&&r()<.42){const g=a+(r()<.5?-1:1)*rnd(r,.4,.9);mark(e,[e[0]+Math.cos(g)*q.len*.2,e[1]+Math.sin(g)*q.len*.2],.8*k,.6);}p=e;a+=rnd(r,-.28,.28);}
 }
 function strand(q){
  const n=Math.ceil(q.len/(4.6*k)),sway=q.out*h*.05+rnd(r,-6,6),back=q.z<0,at=f=>S(q.x*(.80+.20*Math.sqrt(f))+sway*Math.sqrt(f)+noise(f*3,1,q.seed)*6,q.y-q.len*f);
  const base=clamp(.34-.46*q.out*sun+(back?.36:-.10)+q.dark+.2*noise(q.x*.02,q.z*.02,q.seed));let prev=at(0);
  if(!back&&!outline){c.strokeStyle=PAPER;c.lineWidth=4.6*k;c.beginPath();for(let i=0;i<=8;i++){const p=at(i/8);if(i)c.lineTo(...p);else c.moveTo(...p);}c.stroke();}
  for(let i=1;i<=n;i++){
   const f=i/n,p=at(f),d=clamp(base+.20*Math.sin(f*Math.PI)-.10*f);
   if(outline){for(let x=-9;x<=9;x+=G)for(let y=-6;y<=2;y+=G)setTone(p[0]+x*k,p[1]+y,1);continue;}
   if(r()<.45+d)pencil.stroke(prev[0],prev[1],p[0],p[1],0,d*.7);
   for(const sd of [-1,1])if(r()<.16+d*1.0){const a=Math.PI/2+sd*rnd(r,.18,.55),l=h*.0118*rnd(r,.65,1.3);pencil.stroke(p[0],p[1],p[0]+Math.cos(a)*l,p[1]+Math.sin(a)*l,sd*.14,.15+d);}
   prev=p;
  }
  if(!outline)pencil.flush(ink);
 }
 // ---- Back to front ----
 if(t.clumps.length){
  crownMap();
  for(const l of t.limbs.filter(l=>!l.main).sort((a,b)=>a.pts.at(-1).p[2]-b.pts.at(-1).p[2]))limb(l);
  limb(t.limbs[0]);
  // Leave some limbs showing through the shaded, open middle of the crown.
  if(!outline&&!t.flame)for(const l of t.limbs){if(!l.main&&r()<.45)continue;const to=l.main?.80:rnd(r,.45,.72);for(const q of l.pts.filter((_,i)=>i/(l.pts.length-1)<to)){const p=S(q.p[0],q.p[1]);if(q.p[1]>crown.y+crown.ry*.15||noise(p[0]*.02,p[1]*.02,t.seed^77)<-.05)continue;for(let y=-G*2;y<=G*2;y+=G)for(let x=-q.r-1;x<=q.r+1;x+=G)if(noise((p[0]+x)*.09,(p[1]+y)*.09,t.seed^3)>-.30)setTone(p[0]+x,p[1]+y,-1);}}
  crownInk();
 }else if(t.boughs){
  for(const q of t.twigs)twig(q);limb(t.limbs[0]);
  if(outline){c.fillStyle=PAPER;const low=t.boughs[0].y;for(let y=low;y<h*.965;y+=G){const w=t.spread*.40*Math.pow(1-(y-low)/(h-low),.9)+2,q=S(0,y);c.fillRect(q[0]-w,q[1],w*2,G+1);for(let x=-w;x<=w;x+=G)setTone(q[0]+x,q[1],1);}c.fillStyle=ink;}
  for(const b of t.boughs.filter(b=>!b.front))bough(b);
  for(const b of t.boughs.filter(b=>b.front))bough(b);
  const tip=t.limbs[0].pts.at(-1).p;mark(S(tip[0],h*.93),S(tip[0],h),2*k,.3);
 }else if(t.pads){
  for(const q of t.twigs)twig(q);
  for(const l of t.limbs.slice(1))limb(l);limb(t.limbs[0]);
  if(outline){for(const b of t.pads)pad(b);c.fillStyle=PAPER;for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)if(tone[j*GW+i]>0)c.fillRect(i*G,j*G,G+.4,G+.4);c.fillStyle=ink;}
  else for(const b of t.pads.slice().sort((a,b)=>a.z-b.z))pad(b);
 }else{
  const jobs=t.limbs.map(l=>[l.main?0:l.pts[Math.floor(l.pts.length*.6)].p[2]-3,()=>limb(l)]);
  if(t.strands)for(const q of t.strands)jobs.push([q.z,()=>strand(q)]);
  if(outline&&t.strands){limb(t.limbs[0]);for(const q of t.strands)strand(q);c.fillStyle=PAPER;for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)if(tone[j*GW+i]>0)c.fillRect(i*G,j*G,G+.4,G+.4);c.fillStyle=ink;}
  else{jobs.sort((a,b)=>a[0]-b[0]);for(const j of jobs)j[1]();}
 }
 if(outline&&t.species!=='bare'){c.strokeStyle=ink;contours(c,(i,j)=>i>=0&&j>=0&&i<GW&&j<GH&&tone[j*GW+i]>0,GW,GH,G,r,1.8,t.boughs?1.8:2.2);}
}
function ground(c,s,o,seed){
 const r=rng(seed^0x6a55),{ink,detail,outline}=o,sd=-Math.sign(s.light[0]),grove=s.subject==='grove',pencil=scribbler(c,r);
 const lie=(x,far=0)=>(x-600)*s.slope*mix(1,.6,far);
 const blade=(x,y,l,w,lean=0)=>{const a=-Math.PI/2+lean+rnd(r,-.55,.55),e=[x+Math.cos(a)*l,y+Math.sin(a)*l];pen(c,[x,y],e,r,w,l*.16);};
 if(!outline){
  c.fillStyle=ink;
  // Long broken lines describe the lie of the land.
  for(let i=0;i<(grove?12:7);i++){const y=rnd(r,grove?700:806,858),far=clamp((806-y)/112),x=rnd(r,110,860),l=rnd(r,40,190);if(x+l>1120)continue;const yy=y-Math.abs(s.slope)*90;for(let q=x;q<x+l;){const z=rnd(r,14,70);pen(c,[q,yy+lie(q,far)+rnd(r,-1,1)],[q+z,yy+lie(q+z,far)+rnd(r,-1,1)],r,.75,2.2);q+=z+rnd(r,2,22);}}
  // Shade under each crown is worked as a mat of grass ticks and level strokes.
  for(const t of s.trees){
   const col=hex(ink,PAPER,t.far*.46),w=Math.min(290,t.spread*.92),cx=t.x+sd*w*.62,rx=w*1.0,ry=Math.max(9,w*.075),slope=s.slope*mix(1,.6,t.far),n=Math.round(rx*ry*(detail?.40:.24));
   for(let i=0;i<n;i++){const a=rnd(r,0,TAU),q=Math.pow(r(),.62),x=cx+Math.cos(a)*q*rx,y=t.y+4+Math.sin(a)*q*ry+(x-t.x)*slope;if(noise(x*.03,y*.12,seed)<-.22)continue;const l=rnd(r,2.2,6.5);if(r()<.55)pencil.stroke(x,y,x+rnd(r,-2.5,2.5),y-l,rnd(r,-.2,.2),r());else{const z=rnd(r,5,17);pencil.stroke(x,y,x+z,y+z*slope+rnd(r,-1,1),rnd(r,-.06,.06),r());}}
   pencil.flush(col);
  }
 }
 return ()=>{ // grass and brush in front of the trunks
  for(const t of s.trees){
   const col=outline?ink:hex(ink,PAPER,t.far*.46),z=mix(20,11,t.far),w=t.limbs[0].pts[0].r,wild=!outline&&(t.species==='spruce'||t.species==='pine'),reach=w*2+z*(wild?4.2:2.4),slope=s.slope*mix(1,.6,t.far);c.fillStyle=col;
   const n=outline?16:Math.round(reach*(wild?3.0:1.5));
   for(let i=0;i<n;i++){const u=rnd(r,-1,1)*Math.sqrt(r()),x=t.x+u*reach,edge=1-Math.abs(u);blade(x,t.y+rnd(r,1,8)+(x-t.x)*slope,z*rnd(r,.35,1.15)*(.45+edge*(wild?1.1:.7)),rnd(r,.8,1.9),u*.5);}
   if(wild){ // brush crowding the foot of the trunk
    for(let i=0;i<reach*7;i++){const u=rnd(r,-1,1),x=t.x+u*reach*.95,top=z*1.5*(1-u*u)*(.75+.5*noise(x*.07,2,seed));pencil.leaf(x,t.y+4+(x-t.x)*slope-Math.pow(r(),1.6)*top,2.1,rnd(r,0,TAU),rnd(r,.3,1));}
    pencil.flush(col);
   }
  }
  c.fillStyle=ink;
  for(let i=0;i<(outline?3:11);i++){const x=600+rnd(r,-1,1)*450,y=rnd(r,822,858)-Math.abs(s.slope)*90+lie(x),m=rnd(r,14,40);for(let j=0;j<(outline?7:m*.6);j++){const u=rnd(r,-1,1);blade(x+u*m,y+rnd(r,-2,2)+u*m*s.slope,rnd(r,5,14)*(1.1-Math.abs(u)),rnd(r,.7,1.3),u*.35);}}
 };
}
function render(c,seed,options={}){
 const subject=options.subject==='grove'?'grove':'tree',s=scene(seed,subject,options.tree),ink=base.ink.INK[options.color]||base.ink.INK.black,o={ink,detail:options.detail==='detailed',outline:!!options.outline};
 const px=options.scale||1;c.save();c.setTransform(px,0,0,px,0,0);c.fillStyle=PAPER;c.fillRect(0,0,W,H);c.lineCap='round';c.lineJoin='round';c.strokeStyle=ink;
 const finish=ground(c,s,o,seed);
 for(const t of s.trees)drawTree(c,t,s,o);
 finish();c.restore();
 const kinds=new Set(s.trees.map(t=>SPECIES[t.species].kind)),names=new Set(s.trees.map(t=>t.species)),
  title=subject==='tree'?SPECIES[s.trees[0].species].name:names.size===1?{oak:'Oaks',maple:'Maples',birch:'Birches',willow:'Weeping willows',bare:'Bare winter trees',spruce:'Spruces',pine:'Pines',cedar:'Red cedars'}[s.trees[0].species]:kinds.size>1?'Mixed trees':kinds.has('evergreen')?'Evergreens':'Deciduous trees';
 return {title,kind:kinds.size>1?'mixed':[...kinds][0],light:s.flip?'Upper right':'Upper left',flip:s.flip,count:s.trees.length,trees:s.trees};
}
const api={render,scene,SPECIES,CHOICES};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.InkTrees=api;
})(typeof globalThis!=='undefined'?globalThis:this);
