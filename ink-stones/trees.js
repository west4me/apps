/* Ink & Stone: trees. Every tree is grown from its seed as a set of limbs and
   foliage masses with real depth, then inked back to front so nearer leaves
   cover the ones behind them. The strokes come from the same pen as the stones. */
(function(root){
'use strict';
const base=typeof module!=='undefined'&&module.exports?require('./stones.js'):root.InkStones;
const {pen,hatch,noise,rng,rnd,clamp,mix,unit,dot,contours}=base.ink,W=base.W,H=base.H,TAU=Math.PI*2,PAPER=base.ink.PAPER;
const G=3,GW=Math.ceil(W/G),GH=Math.ceil(H/G);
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
// A crown is a spread of foliage masses inside an envelope, each fed by its own limb.
function crownTree(r,spec,h){
 const limbs=[],clumps=[],rad=h*spec.trunk*rnd(r,.88,1.12),lean=rnd(r,-.05,.05),
  trunk=trunkOf(r,h*spec.trunkTop,rad,lean,spec.bend||.03);
 limbs.push({pts:trunk,bark:spec.bark,main:true});
 const cy=h*spec.cy,rx=h*spec.rx*rnd(r,.9,1.1),ry=h*spec.ry,cx=lean*h*.8;
 const n=Math.round(spec.n*rnd(r,.88,1.12)),phase=rnd(r,0,TAU);
 for(let i=0;i<n;i++){
  // An even spiral, jittered, so masses never pile up on one side.
  const v=1-2*(i+.5)/n,a=phase+i*2.39996+rnd(r,-.35,.35),q=Math.sqrt(1-v*v),k=rnd(r,.60,.86);
  let y=v*k,x=Math.cos(a)*q*k,z=Math.sin(a)*q*k;
  const px=spec.shape?spec.shape(y):1,size=h*spec.size*rnd(r,.80,1.24)*(spec.sizeAt?spec.sizeAt(y):1);
  const c=[cx+x*rx*px,cy+y*ry,z*rx*px*.85];
  clumps.push({c,rx:size*(spec.wide||1),ry:size*(spec.tall||.82),seed:Math.floor(r()*1e9)});
 }
 if(spec.core)clumps.push({c:[cx,cy,-rx*.25],rx:rx*spec.core,ry:ry*spec.core,seed:Math.floor(r()*1e9),core:true});
 for(const m of clumps){
  if(m.core||r()<(spec.skipLimb||.15))continue;
  const low=clamp((m.c[1]-h*spec.fork)/(h*spec.trunkTop)*.55+spec.fork/spec.trunkTop,.1,.97),from=at(trunk,low),
   ctrl=[mix(from.p[0],m.c[0],.55),mix(from.p[1],m.c[1],spec.rise??.35),mix(from.p[2],m.c[2],.5)];
  limbs.push({pts:curve(from.p,m.c,ctrl,from.r*rnd(r,.42,.62),h*.0028,10,r,h*.03),bark:spec.bark});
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
function spruceTree(r,h){
 const rad=h*.018*rnd(r,.9,1.15),trunk=trunkOf(r,h*.985,rad,rnd(r,-.012,.012),.006,1.6);for(let i=0;i<trunk.length;i++)trunk[i].r=Math.max(.8,rad*(1-i/(trunk.length-1)*.95)*(i?1:1.5));
 const boughs=[],start=h*rnd(r,.15,.19),wide=h*rnd(r,.225,.27),tiers=Math.round(rnd(r,14,17));
 for(let i=0;i<tiers;i++){
  const t=i/(tiers-1),y=mix(start,h*.955,Math.pow(t,.90)),reach=wide*Math.pow(1-t,.86)*rnd(r,.88,1.1)+h*.014,n=Math.round(mix(12,5,t)),ph=rnd(r,0,TAU);
  for(let j=0;j<n;j++){
   const a=ph+j*TAU/n+rnd(r,-.2,.2),len=reach*rnd(r,.80,1.12),q=at(trunk,y/(h*.985));
   if(Math.sin(a)<-.55)continue; // hidden behind the tree
   boughs.push({y:y+rnd(r,-.008,.008)*h,a,len,x:q.p[0],t,seed:Math.floor(r()*1e9)});
  }
 }
 return {limbs:[{pts:trunk,bark:'scale',main:true}],clumps:[],boughs,spread:wide,crown:{x:0,y:h*.5,rx:wide,ry:h*.5}};
}
function willowTree(r,h){
 const t=crownTree(r,{trunk:.034,trunkTop:.60,bend:.07,bark:'furrow',cy:.74,rx:.27,ry:.15,n:12,size:.085,wide:1.15,tall:.75,fork:.30,rise:.80,skipLimb:0},h),strands=[];
 const w=t.spread+h*.13,locks=30;t.clumps=[];
 // Strands fall in locks from arching boughs, with paper left between them.
 for(let j=0;j<locks;j++){
 const la=j*2.39996,lq=Math.sqrt((j+.5)/locks)*.97,drop=rnd(r,.62,1),n=Math.round(rnd(r,4,7));
 for(let i=0;i<n;i++){
  const lx=Math.cos(la)*lq+rnd(r,-.085,.085),lz=Math.sin(la)*lq+rnd(r,-.05,.05),q=Math.min(1,Math.hypot(lx,lz)),x=lx*w,z=lz*w,dome=Math.sqrt(Math.max(0,1-q*q)),
   y=h*(.60+.35*dome)+rnd(r,-.02,.02)*h,len=(y-h*mix(.34,.10,q))*drop*rnd(r,.80,1.05);
  strands.push({x:t.crown.x+x,y,z,len,out:x/w,seed:Math.floor(r()*1e9)});
 }}
 return {...t,strands,spread:w};
}
const FORMS={
 oak:(r,h)=>({...crownTree(r,{trunk:.050,trunkTop:.60,bend:.05,bark:'furrow',cy:.615,rx:.43,ry:.27,n:27,size:.112,wide:1.18,fork:.20,rise:.42,skipLimb:.1},h),glyph:'leaf',leaf:.0155}),
 maple:(r,h)=>({...crownTree(r,{trunk:.028,trunkTop:.70,bark:'furrow',cy:.565,rx:.265,ry:.350,n:29,size:.098,tall:.92,fork:.24,rise:.30,core:.55,shape:y=>1.08-.30*Math.max(0,y)-.12*Math.max(0,-y)},h),glyph:'leaf',leaf:.0135}),
 birch:(r,h)=>({...crownTree(r,{trunk:.0175,trunkTop:.88,bend:.05,bark:'birch',cy:.60,rx:.185,ry:.345,n:21,size:.066,wide:1.1,tall:.9,fork:.30,rise:.20,skipLimb:.05,shape:y=>1.05-.42*Math.max(0,y)},h),glyph:'leaf',leaf:.0108,airy:true}),
 willow:(r,h)=>({...willowTree(r,h),glyph:'leaf',leaf:.0105,airy:true}),
 bare:bareTree,spruce:spruceTree,
 pine:(r,h)=>({...crownTree(r,{trunk:.025,trunkTop:.80,bend:.08,bark:'plate',cy:.655,rx:.285,ry:.30,n:17,size:.070,wide:1.75,tall:.55,fork:.30,rise:.62,skipLimb:0,shape:y=>.98-.55*Math.max(0,y)},h),glyph:'needle',leaf:.021}),
 cedar:(r,h)=>({...crownTree(r,{trunk:.019,trunkTop:.80,bark:'string',cy:.50,rx:.165,ry:.46,n:44,size:.056,tall:1.55,wide:1.0,fork:.08,rise:.2,core:.60,skipLimb:.8,shape:y=>1-.88*Math.max(0,y)+1.5*Math.pow(Math.max(0,-y),2.2),sizeAt:y=>1-.33*Math.max(0,y)},h),glyph:'sprig',leaf:.0165})
};
// ---- Composing ----
function scene(seed,subject,choice){
 const r=rng((seed^0x7ee5a1)>>>0),flip=r()<.5,trees=[];
 choice=CHOICES.includes(choice)?choice:'any';
 const plant=(species,x,y,h,far)=>{const tr=rng(Math.floor(r()*4294967296));trees.push({species,x,y,h,far,seed:Math.floor(tr()*4294967296),...FORMS[species](tr,h)});};
 if(subject==='grove'){
  const n=4+Math.floor(r()*3),dir=r()<.5?-1:1;
  let kinds=[];for(let i=0;i<n;i++)kinds.push(chooseSpecies(r,choice==='any'?(i%2?'deciduous':'evergreen'):choice));
  if(choice==='any'&&r()<.5)kinds.reverse();
  // Leading tree off-center, a companion opposite, and smaller trees set back between them.
  const slots=[[0,1],[.36,.84],[.80,.70],[.62,.74],[.97,.62],[1,.56]],xs=[600+dir*rnd(r,110,170),600-dir*rnd(r,190,250),600-dir*rnd(r,10,60),600+dir*rnd(r,330,380),600-dir*rnd(r,370,410),600+dir*rnd(r,215,265)];
  for(let i=0;i<n;i++){const far=slots[i][0],h=720*slots[i][1]*rnd(r,.94,1.04)*(kinds[i]==='willow'||kinds[i]==='oak'?.90:1);plant(kinds[i],xs[i],mix(806,672,far)+rnd(r,-6,6),h,far);}
  trees.sort((a,b)=>a.y-b.y);
 }else{
  const sp=chooseSpecies(r,choice),h={oak:735,maple:735,birch:765,willow:705,bare:745,spruce:765,pine:765,cedar:735}[sp];
  plant(sp,600+(flip?25:-25),815,h,0);
 }
 return {trees,flip,light:unit([flip?.66:-.66,.62,.44]),subject};
}
// ---- Inking ----
function shape(c,pts){c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath();}
function drawTree(c,t,s,o){
 const {ink,detail,outline}=o,r=rng(t.seed),L=s.light,h=t.h,fade=t.far*.30,S=(x,y)=>[t.x+x,t.y-y],
  tone=new Float32Array(GW*GH).fill(-1),k=clamp(h/700,.62,1.1);
 const setTone=(x,y,v)=>{const i=Math.floor(x/G),j=Math.floor(y/G);if(i>=0&&j>=0&&i<GW&&j<GH)tone[j*GW+i]=v;};
 const mark=(a,b,w,rough=.5)=>pen(c,a,b,r,w*(1-fade*.6),rough);
 function limb(l){
  if(outline&&!l.main&&t.species!=='bare')return; // inside the crown, so not part of the outline
  const pts=l.pts,left=[],right=[],s0=Math.floor(r()*1e9);
  for(let i=0;i<pts.length;i++){
   const a=pts[Math.max(0,i-1)].p,b=pts[Math.min(pts.length-1,i+1)].p,dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,q=pts[i],
    rough=l.main?1+.10*noise(i*1.3,2,s0):1,n=[-dy/d*q.r*rough,dx/d*q.r*rough],p=S(q.p[0],q.p[1]);
   left.push([p[0]+n[0],p[1]-n[1]]);right.push([p[0]-n[0],p[1]+n[1]]);
  }
  const big=pts[0].r;
  if(big<(outline?1.6:2.1)*k){c.fillStyle=ink;for(let i=1;i<pts.length;i++){const a=S(pts[i-1].p[0],pts[i-1].p[1]),b=S(pts[i].p[0],pts[i].p[1]);pen(c,a,b,r,Math.max(outline?.9:.8,(pts[i-1].r+pts[i].r)*(outline?.8:1.0)),.3);}return;}
  c.fillStyle=PAPER;shape(c,left.concat(right.slice().reverse()));c.fill();c.fillStyle=ink;
  const P=(u,v)=>{const f=clamp(v)*(pts.length-1),i=Math.min(pts.length-2,Math.floor(f)),g=f-i,a=mix(left[i][0],left[i+1][0],g),b=mix(left[i][1],left[i+1][1],g),x=mix(right[i][0],right[i+1][0],g),y=mix(right[i][1],right[i+1][1],g),m=(u+1)/2;return [mix(a,x,m),mix(b,y,m)];};
  // Which edge turns away from the light?
  const mid=pts[Math.floor(pts.length/2)].p,e=P(1,.5),f=P(-1,.5),nx=e[0]-f[0],ny=-(e[1]-f[1]),side=nx*L[0]+ny*L[1]>0?-1:1;
  if(!outline)for(let i=0;i<pts.length;i++){const q=S(pts[i].p[0],pts[i].p[1]);for(let a=-pts[i].r;a<=pts[i].r;a+=G)setTone(q[0]+a,q[1],-1);}
  let length=0;for(let i=1;i<pts.length;i++)length+=Math.hypot(pts[i].p[0]-pts[i-1].p[0],pts[i].p[1]-pts[i-1].p[1]);
  const under=v=>{ // the crown throws the upper trunk into shade
   if(!t.clumps.length&&!t.boughs)return 0;const y=mix(pts[0].p[1],pts[pts.length-1].p[1],v),b=t.boughs?h*.10:t.crown.y-t.crown.ry*.70;return clamp((y-b+h*.10)/(h*.13))*.55;};
  const shadeAt=(u,v)=>{const a=clamp(.50+.62*u*side+under(v)+.16*noise(u*2.3,v*length*.02,s0),0,1);return a*(1-fade);};
  // Contours, broken on the lit side.
  for(const [edge,sg] of [[left,-1],[right,1]])for(let i=1;i<edge.length;i++){
   const dark=sg===side;if(!dark&&!outline&&!l.main&&r()<.10)continue;
   mark(edge[i-1],edge[i],outline?2.0:(dark?2.3:1.35)*clamp(big/7,.6,1.1),1);
  }
  if(outline||big<3)return outline?undefined:(()=>{for(let i=0;i<length/7;i++){const v=r();mark(P(side*.9,v),P(side*.05,v+.02),1,.3);}})();
  const birch=l.bark==='birch',W2=big*2;
  // Bark running with the limb.
  const lanes=Math.max(3,Math.round(W2/(detail?2.9:4.6)));
  if(!birch)for(let i=0;i<lanes;i++){
   const u0=-1+2*(i+.5)/lanes;let v=rnd(r,0,.04);
   while(v<1){
    const dash=rnd(r,8,l.bark==='plate'?22:l.bark==='string'?62:36)*k/length,u=u0+rnd(r,-.8,.8)/lanes+.10*noise(v*length*.03,i,s0),d=shadeAt(u,v);
    if(r()<d*1.18){const w=mix(.9,2.3,d);mark(P(clamp(u,-1,1),v),P(clamp(u+rnd(r,-.12,.12),-1,1),v+dash),w,1.6);}
    v+=dash+rnd(r,1,9)/length*(1.5-d);
   }
  }
  // Curved strokes across the limb turn it into a cylinder.
  const rings=length/(detail?3.4:5.2);
  for(let i=0;i<rings;i++){
   const v=(i+r())/rings,d=shadeAt(side*.65,v);if(d<.35||r()>d+.25)continue;
   const from=side*rnd(r,.90,1),to=side*mix(.72,birch?.15:-.30,clamp((d-.35)*1.4))*rnd(r,.7,1.2),a=P(from,v),b=P(to,v+W2*.10/length);mark(a,b,mix(1,1.7,d),1.8);
  }
  if(l.bark==='plate')for(let i=0;i<length*W2/(detail?190:420);i++){const u=rnd(r,-.95,.8),v=r(),w=rnd(r,.2,.5),a=P(u,v),b=P(Math.min(1,u+w),v+rnd(r,-5,5)/length);mark(a,b,rnd(r,1,1.9),2.4);}
  if(birch){
   for(let i=0;i<length/(detail?6:10);i++){const v=r(),u=rnd(r,-1,.7),w=rnd(r,.18,.85),n=r()<.22?3:1;for(let j=0;j<n;j++)mark(P(u,v+j*1.5/length),P(Math.min(1,u+w),v+j*1.5/length),rnd(r,1.1,2.4),.6);}
  }
  if(l.main&&!birch){ // roots gripping the soil
   for(let i=0;i<5;i++){const u=rnd(r,-1,1),a=P(u,.0),b=[a[0]+u*big*rnd(r,.7,1.5),a[1]+rnd(r,1,7)];mark(P(u*.8,.05),a,1.6,1);mark(a,b,1.8,1.5);}
  }
 }
 const crown=t.crown;
 // Light on a leaf: its own mass, its place in the whole crown, and the gloom inside.
 function leafTone(m,x,y,u,v){
  const w=Math.sqrt(Math.max(0,1-u*u-v*v)),a=u*L[0]+v*L[1]+w*L[2],gx=clamp((x-crown.x)/crown.rx,-1,1),gy=clamp((y-crown.y)/crown.ry,-1,1),
   g=gx*L[0]+gy*L[1]+Math.sqrt(Math.max(0,1-gx*gx-gy*gy))*L[2]*.6,back=clamp(-m.c[2]/(crown.rx||1));
  return clamp((.60-.50*a-.34*g+back*.30+(m.core?.30:0)+.15*noise(x*.035,y*.035,m.seed))*(1-fade));
 }
 function glyph(x,y,d,size,dir){
  const p=S(x,y),kind=t.glyph;
  if(kind==='needle'){
   const n=d>.6?7:5;for(let i=0;i<n;i++){const a=dir+(i/(n-1)-.5)*2.0+rnd(r,-.1,.1),l=size*rnd(r,.65,1.1);mark(p,[p[0]+Math.cos(a)*l,p[1]-Math.sin(a)*l],mix(.95,2.0,d),.8);}
  }else if(kind==='sprig'){
   const n=d>.55?5:3;for(let i=0;i<n;i++){const a=dir*.35+Math.PI/2*.65+rnd(r,-.36,.36),l=size*rnd(r,.6,1.25),q=[p[0]+rnd(r,-.4,.4)*size,p[1]+rnd(r,-.3,.3)*size];mark(q,[q[0]+Math.cos(a)*l,q[1]-Math.sin(a)*l],mix(1.0,2.4,d),1.2);}
  }else{
   const a=dir+rnd(r,-.9,.9),l=size*rnd(r,.75,1.2),w=l*rnd(r,.30,.46),ex=p[0]+Math.cos(a)*l,ey=p[1]-Math.sin(a)*l,nx=Math.sin(a)*w,ny=Math.cos(a)*w,mx=(p[0]+ex)/2,my=(p[1]+ey)/2;
   if(d<.26){mark(p,[mx+nx*.6,my+ny*.6],1.0,1);if(r()<.6)mark([mx+nx*.6,my+ny*.6],[ex,ey],1.0,1);return;}
   c.beginPath();c.moveTo(...p);c.quadraticCurveTo(mx+nx*1.5,my+ny*1.5,ex,ey);c.quadraticCurveTo(mx-nx*1.5,my-ny*1.5,...p);
   if(d>.70&&r()<(d-.55)*2.0){c.fillStyle=ink;c.fill();return;}
   c.fillStyle=PAPER;c.fill();c.strokeStyle=ink;c.lineWidth=mix(.8,1.35,d)*(1-fade*.4)*k;c.stroke();c.fillStyle=ink;
   if(d>.46)mark(p,[mix(p[0],ex,.8),mix(p[1],ey,.8)],1.2,.4);
  }
 }
 function clump(m){
  const lobes=[],n=34,p0=rnd(r,0,TAU);
  const R=a=>1+.13*Math.sin(a*3+p0)+.09*Math.sin(a*5+p0*2)+.07*noise(a*3.1,3,m.seed);
  for(let i=0;i<n;i++){const a=i/n*TAU;lobes.push(S(m.c[0]+Math.cos(a)*m.rx*R(a)*.96,m.c[1]+Math.sin(a)*m.ry*R(a)*.96));}
  if(!t.airy||outline){c.fillStyle=PAPER;shape(c,lobes);c.fill();c.fillStyle=ink;}
  for(let y=-m.ry*1.2;y<m.ry*1.2;y+=G)for(let x=-m.rx*1.2;x<m.rx*1.2;x+=G){
   const u=x/m.rx,v=y/m.ry,q=Math.hypot(u,v),a=Math.atan2(v,u);if(q>R(a)*.97)continue;
   const e=S(m.c[0]+x,m.c[1]+y);if(t.airy&&!outline&&noise(e[0]*.05,e[1]*.05,m.seed)<-.28)continue;
   if(t.airy&&!outline){c.fillStyle=PAPER;c.fillRect(e[0]-G/2,e[1]-G/2,G+1,G+1);}
   setTone(e[0],e[1],outline?1:leafTone(m,m.c[0]+x,m.c[1]+y,clamp(u,-1,1),clamp(v,-1,1)));
  }
  c.fillStyle=ink;if(outline)return;
  const size=Math.max(6.2,h*t.leaf)*(detail?1:1.28),count=Math.round(Math.PI*m.rx*m.ry/(size*size)*(t.glyph==='needle'?1.0:t.glyph==='sprig'?1.05:t.airy?1.35:1.75)*(detail?1:.72));
  for(let i=0;i<count;i++){
   const a=rnd(r,0,TAU),q=Math.sqrt((i+.5)/count),u=Math.cos(a)*q,v=Math.sin(a)*q,x=m.c[0]+u*m.rx*R(a),y=m.c[1]+v*m.ry*R(a),d=leafTone(m,x,y,u,v);
   const rim=q>.86;
   // Lit leaves are mostly left to the paper; the rim always earns a mark.
   if(!rim&&r()>.10+d*1.5)continue;
   if(rim&&d<.3&&r()<.08)continue;
   glyph(x,y,d,size,t.glyph==='needle'?Math.atan2(v+.75,u):Math.atan2(v-.15,u));
  }
 }
 function strand(q){
  const n=Math.ceil(q.len/(9*k)),sway=q.out*h*.05+rnd(r,-6,6),back=q.z<0,base=clamp((.30-.42*(q.out*Math.sign(L[0]))+(back?.30:-.06)+.2*noise(q.x*.02,q.z*.02,q.seed))*(1-fade));
  let prev=null;
  if(outline||!back){c.strokeStyle=PAPER;c.lineWidth=(outline?22:9)*k;c.beginPath();for(let i=0;i<=n;i++){const f=i/n,e=S(q.x*(.80+.20*Math.sqrt(f))+sway*Math.sqrt(f)+noise(f*3,1,q.seed)*6,q.y-q.len*f);if(i)c.lineTo(...e);else c.moveTo(...e);}c.stroke();c.strokeStyle=ink;}
  for(let i=0;i<=n;i++){
   const f=i/n,p=[q.x*(.80+.20*Math.sqrt(f))+sway*Math.sqrt(f)+noise(f*3,1,q.seed)*6,q.y-q.len*f];
   if(prev){
    const a=S(...prev),b=S(...p),d=clamp(base+.16*Math.sin(f*Math.PI));
    if(!outline&&r()<.55+d)mark(a,b,mix(.8,1.35,d),.7);
    if(!outline&&(detail||i%2))for(const sd of [-1,1]){if(r()>.25+d*.95)continue;const l=h*.0145*rnd(r,.7,1.2),an=-Math.PI/2+sd*rnd(r,.25,.6);mark(b,[b[0]+Math.cos(an)*l,b[1]-Math.sin(an)*l],mix(1.0,2.3,d),.9);}
   }
   prev=p;
   if(outline||i%2===0){const e=S(...p);if(outline)for(let g=-4;g<=4;g++)for(let j=-2;j<=2;j++)setTone(e[0]+g*G,e[1]+j*G,1);}
  }
 }
 function bough(b){
  const cs=Math.cos(b.a),sn=Math.sin(b.a),front=Math.max(0,sn),n=Math.max(5,Math.ceil(b.len/(detail?4.6:7))),pts=[];
  const droop=mix(.42,.10,b.t)+rnd(r,-.05,.05);
  for(let i=0;i<=n;i++){const f=i/n;pts.push([b.x+cs*b.len*f,b.y-b.len*droop*f*(1.35-.55*f)-front*b.len*.20*f]);}
  const width=f=>h*.034*(1-.68*b.t)*(.55+.9*Math.sin(Math.PI*Math.min(1,f*.86+.08))),lit=cs*Math.sign(L[0]);
  // Paper under the bough hides what lies behind it.
  const up=[],down=[];for(let i=0;i<=n;i++){const f=i/n,w=width(f);up.push(S(pts[i][0],pts[i][1]+w*.32));down.push(S(pts[i][0]+cs*w*.4,pts[i][1]-w*rnd(r,.75,1.25)));}
  const poly=up.concat(down.reverse());c.fillStyle=PAPER;shape(c,poly);c.fill();c.fillStyle=ink;
  if(outline){const x=poly.map(p=>p[0]),y=poly.map(p=>p[1]);for(let j=Math.min(...y);j<=Math.max(...y);j+=G)for(let i=Math.min(...x);i<=Math.max(...x);i+=G)if(base.ink.inPoly([i,j],poly))setTone(i,j,1);return;}
  const br=clamp((.34-.32*lit-.10*front+.14*noise(b.y*.03,b.a,b.seed))*(1-fade));
  for(let i=0;i<=n;i++){
   const f=i/n,p=pts[i],w=width(f),inner=clamp(1-f*1.25);
   for(let j=0;j<(detail?4:3);j++){
    const off=j/(detail?3:2),d=clamp(br+inner*(.10+.22*(1-front))+off*.46-.14);if(r()>.10+d*1.05)continue;
    const a=-Math.PI/2+cs*rnd(r,.35,.95),l=w*rnd(r,.45,.85),q=S(p[0]+rnd(r,-3,3),p[1]+w*(.28-off*.95));
    mark(q,[q[0]+Math.cos(a)*l,q[1]-Math.sin(a)*l],mix(1.0,2.5,d)*k,1.1);
   }
   if(r()<.42){const q=S(p[0],p[1]+w*.12),a=Math.PI/2-cs*rnd(r,.9,1.4);mark(q,[q[0]+Math.cos(a)*w*.42,q[1]-Math.sin(a)*w*.42],1.05,.5);}
  }
  for(let j=0;j<4;j++){const p=pts[n],a=(cs>=0?0:Math.PI)+rnd(r,-.6,.6)-cs*.35,q=S(...p),l=h*.012;mark(q,[q[0]+Math.cos(a)*l,q[1]-Math.sin(a)*l*.9],1.3,.4);}
 }
 // Back to front.
 const jobs=[];
 for(const l of t.limbs){const z=l.main?0:l.pts[Math.floor(l.pts.length*.6)].p[2];jobs.push([z-(l.main?0:3),()=>limb(l),t.species!=='bare']);}
 for(const m of t.clumps)jobs.push([m.c[2]+m.ry*.35,()=>clump(m)]);
 if(t.strands)for(const q of t.strands)jobs.push([q.z,()=>strand(q)]);
 if(t.boughs){for(const b of t.boughs)jobs.push([1+b.y*.5+Math.sin(b.a)*8,()=>bough(b)]);}
 if(outline&&t.boughs)jobs.push([1e6,()=>{ // close the middle of the tree so the outline is one clean shape
  const low=Math.min(...t.boughs.map(b=>b.y));c.fillStyle=PAPER;for(let y=low-h*.02;y<h*.96;y+=G){const w=t.spread*.42*(1-y/h)+2,q=S(0,y);c.fillRect(q[0]-w,q[1],w*2,G+1);for(let x=-w;x<=w;x+=G)setTone(q[0]+x,q[1],1);}c.fillStyle=ink;}]);
 if(outline)for(const j of jobs)if(j[2])j[0]-=1e5;
 jobs.sort((a,b)=>a[0]-b[0]);for(const j of jobs)j[1]();
 if(t.boughs){const p=S(t.limbs[0].pts.at(-1).p[0],h);mark(S(t.limbs[0].pts.at(-1).p[0],h*.95),p,2.2,.4);}
 if(outline){
  if(t.clumps.length||t.boughs||t.strands)contours(c,(i,j)=>i>=0&&j>=0&&i<GW&&j<GH&&tone[j*GW+i]>0,GW,GH,G,r,2.1,t.boughs?2.2:2.8);
  return;
 }
 // The same diagonal hatching as the stones pulls each leafy mass together.
 if(t.clumps.length){
  const test=(x,y)=>{const i=Math.floor(x/G),j=Math.floor(y/G);return i<0||j<0||i>=GW||j>=GH?-1:tone[j*GW+i];},
   box=[t.x+crown.x-crown.rx*1.25,Math.max(0,t.y-crown.y-crown.ry*1.35),t.x+crown.x+crown.rx*1.25,t.y-crown.y+crown.ry*1.35],a=s.flip?48:-48,lift=t.airy?.10:t.glyph==='sprig'?.06:0;
  c.fillStyle=ink;
  hatch(c,box,test,r,{angle:a,gap:detail?5.0:7.2,width:1.35,threshold:.47+lift,min:6,flow:true});
  hatch(c,box,test,r,{angle:a+7,gap:detail?4.1:6.4,width:1.7,threshold:.66+lift,min:5,flow:true});
  if(!t.airy)hatch(c,box,test,r,{angle:a+66,gap:detail?4.4:6.6,width:1.6,threshold:.84,min:4,flow:true});
 }
}
function ground(c,s,o,seed){
 const r=rng(seed^0x6a55),{ink,detail,outline}=o;c.fillStyle=ink;
 const tuft=(x,y,z)=>{const n=Math.floor(rnd(r,4,9));for(let i=0;i<n;i++){const k=i/(n-1)-.5,a=Math.PI/2-k*1.1+rnd(r,-.2,.2),l=z*rnd(r,.6,1.45)*(1.15-Math.abs(k)),x0=x+k*z*1.3;pen(c,[x0,y+rnd(r,-1,1.5)],[x0+Math.cos(a)*l,y-Math.sin(a)*l],r,outline?1.1:1.4,3);}};
 if(!outline){
  // Each crown lays an uneven, dappled shadow away from the light.
  const cast=s.trees.map(t=>{const w=Math.min(300,t.spread*.98),sd=-Math.sign(s.light[0]);return {x:t.x+sd*w*.55,y:t.y+5,rx:w*1.08,ry:Math.max(17,w*.125),k:1-t.far*.35,foot:t.x,fw:t.limbs[0].pts[0].r*2.1,ty:t.y};});
  const value=(x,y)=>{let v=0;for(const q of cast){const d=Math.hypot((x-q.x)/q.rx,(y-q.y)/q.ry);if(d<1.15)v=Math.max(v,(.62*clamp((1.15-d)*2)+.30*noise(x*.022,y*.075,seed))*q.k);
    const f=Math.hypot((x-q.foot)/(q.fw*1.5),(y-q.ty-2)/(q.fw*.34));if(f<1.4)v=Math.max(v,(1.35-f)*q.k);}return clamp(v);},
   xs=cast.map(q=>[q.x-q.rx*1.2,q.x+q.rx*1.2]).flat(),ys=cast.map(q=>[q.y-q.ry*1.3,q.y+q.ry*1.3]).flat(),box=[Math.max(24,Math.min(...xs)),Math.min(...ys),Math.min(W-24,Math.max(...xs)),Math.min(H-12,Math.max(...ys))];
  const inside=(x,y)=>x<24||x>W-24?-1:value(x,y);
  hatch(c,box,inside,r,{angle:-5,gap:detail?4.8:7,width:1.6,threshold:.24,min:4,step:2.5,flow:false});
  hatch(c,box,inside,r,{angle:9,gap:detail?4.4:6.6,width:1.7,threshold:.50,min:4,step:2.5});
  hatch(c,box,inside,r,{angle:-32,gap:detail?3.8:5.6,width:1.7,threshold:.74,min:3,step:2.5});
 }
 return ()=>{ // grass in front of the trunks
  c.fillStyle=ink;
  for(const t of s.trees){const w=t.limbs[0].pts[0].r,z=mix(17,9,t.far);for(let i=0;i<(outline?4:9);i++){const q=rnd(r,-1,1);tuft(t.x+q*(w*1.9+z*2.0),t.y+rnd(r,3,9)+Math.abs(q)*5,z*rnd(r,.8,1.4));}}
  for(let i=0;i<(outline?3:6);i++){ // a few loose clumps away from the trees
   const x=600+rnd(r,-1,1)*440,y=rnd(r,822,856),n=Math.floor(rnd(r,2,5));for(let j=0;j<n;j++)tuft(x+(j-n/2)*rnd(r,15,24),y+rnd(r,-3,3),rnd(r,13,24));
   if(!outline)for(let j=0;j<4;j++)pen(c,[x-rnd(r,20,60),y+j*3+3],[x+rnd(r,20,70),y+j*3+2],r,1.1,1.5);
  }
 };
}
function render(c,seed,options={}){
 const subject=options.subject==='grove'?'grove':'tree',s=scene(seed,subject,options.tree),ink=base.ink.INK[options.color]||base.ink.INK.black,o={ink,detail:options.detail==='detailed',outline:!!options.outline};
 c.save();c.setTransform(1,0,0,1,0,0);c.fillStyle=PAPER;c.fillRect(0,0,W,H);c.lineCap='round';c.lineJoin='round';c.strokeStyle=ink;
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
