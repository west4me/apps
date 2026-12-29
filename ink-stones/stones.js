/* Ink & Stone — entirely procedural pen-and-ink studies.
   Every reference starts as a three-dimensional cut and weathered solid. A
   software depth buffer resolves overlapping stones; pen strokes follow the
   visible surfaces, and projected cast shadows connect each rock to the earth.
   No pictures, textures, image bank, or network requests. */
(function(root){
'use strict';
const W=1200,H=900,TAU=Math.PI*2,PAPER='#fffefa',INK={black:'#282521',blue:'#263e88',wine:'#86435a'};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
function rng(seed){let t=seed>>>0;return ()=>{t+=0x6D2B79F5;let n=t;n=Math.imul(n^n>>>15,n|1);n^=n+Math.imul(n^n>>>7,n|61);return ((n^n>>>14)>>>0)/4294967296;};}
const rnd=(r,a,b)=>mix(a,b,r()),add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,t)=>a.map(v=>v*t),dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const center=ps=>mul(ps.reduce((a,b)=>add(a,b),[0,0,0]),1/ps.length);
function hash(x,y,s){let n=Math.imul(x+931,73856093)^Math.imul(y+147,19349663)^s;n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967295;}
function noise(x,y,s){let i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return mix(mix(hash(i,j,s),hash(i+1,j,s),a),mix(hash(i,j+1,s),hash(i+1,j+1,s),a),b)*2-1;}
function unique(ps){const out=[];for(const p of ps)if(!out.some(q=>len(sub(p,q))<1e-6))out.push(p);return out;}
function makeBox(){
 const a=[-1,-1,-1],b=[1,-1,-1],c=[1,1,-1],d=[-1,1,-1],e=[-1,-1,1],f=[1,-1,1],g=[1,1,1],h=[-1,1,1];
 return [[a,d,c,b],[e,f,g,h],[a,b,f,e],[b,c,g,f],[c,d,h,g],[d,a,e,h]];
}
// Cut a solid by a plane and construct its new exposed face in 3D.
function clipSolid(faces,n,d){
 let result=[],cut=[];
 for(const face of faces){
  let p=[];for(let i=0;i<face.length;i++){
   const a=face[i],b=face[(i+1)%face.length],da=dot(n,a)-d,db=dot(n,b)-d;
   if(da<=1e-8)p.push(a);
   if((da>1e-8)!==(db>1e-8)){const t=da/(da-db),q=add(a,mul(sub(b,a),t));p.push(q);cut.push(q);}
  }
  p=unique(p);if(p.length>=3)result.push(p);
 }
 cut=unique(cut);if(cut.length>=3){
  const c=center(cut),u=unit(cross(Math.abs(n[2])<.9?[0,0,1]:[1,0,0],n)),v=cross(n,u);
  cut.sort((a,b)=>Math.atan2(dot(sub(a,c),v),dot(sub(a,c),u))-Math.atan2(dot(sub(b,c),v),dot(sub(b,c),u)));
  result.push(cut);
 }
 return result;
}
const TYPES=[
 {name:'River boulder',width:[1.95,2.3],depth:[1.45,1.85],height:[1.30,1.72],cuts:27,chip:12,rough:.085},
 {name:'Weathered granite',width:[1.8,2.28],depth:[1.42,1.75],height:[1.56,1.94],cuts:16,chip:11,rough:.13},
 {name:'Fractured rock',width:[1.70,2.16],depth:[1.40,1.86],height:[1.65,2.15],cuts:10,chip:9,rough:.18},
 {name:'Layered slab',width:[2.10,2.55],depth:[1.48,1.96],height:[.73,1.11],cuts:10,chip:8,rough:.15},
 {name:'Standing stone',width:[1.05,1.43],depth:[1.05,1.45],height:[2.18,2.72],cuts:12,chip:9,rough:.14}
];
function randomNormal(r,zlo=-1,zhi=1){const z=rnd(r,zlo,zhi),a=rnd(r,0,TAU),q=Math.sqrt(1-z*z);return [Math.cos(a)*q,Math.sin(a)*q,z];}
function buildRock(r,typeIndex,scale=1){
 const t=TYPES[typeIndex],seed=Math.floor(r()*4294967296),rr=rng(seed),yaw=rnd(rr,0,TAU);
 let faces=makeBox();faces=clipSolid(faces,[0,0,-1],rnd(rr,.59,.73));
 // Broad asymmetrical planes; different directions for each new stone.
 const rings=typeIndex===0?[13,12,10]:[Math.floor(t.cuts*.48),Math.floor(t.cuts*.34),Math.max(3,Math.floor(t.cuts*.25))];
 for(let j=0;j<rings.length;j++){
  const phase=rnd(rr,0,TAU),n=rings[j];
  for(let i=0;i<n;i++){
   const a=phase+(i+rnd(rr,-.25,.25))/n*TAU,z=j===0?rnd(rr,-.31,.25):j===1?rnd(rr,.37,.90):rnd(rr,-.75,-.3);
   const f=Math.sqrt(1-z*z),normal=[Math.cos(a)*f,Math.sin(a)*f,z];
   faces=clipSolid(faces,normal,(typeIndex===0?rnd(rr,.79,.96):rnd(rr,.70,1.05)));
  }
 }
 // Uneven small corner breaks instead of a regular polyhedron.
 for(let i=0;i<t.chip;i++){
  const n=randomNormal(rr,-.5,1),verts=faces.flat(),d=Math.max(...verts.map(v=>dot(v,n)))-rnd(rr,.045,typeIndex===2?.28:typeIndex===4?.23:.17);
  if(d>.34)faces=clipSolid(faces,n,d);
 }
 const sx=scale*rnd(rr,...t.width)/2,sy=scale*rnd(rr,...t.depth)/2,sz=scale*rnd(rr,...t.height)/1.65,co=Math.cos(yaw),si=Math.sin(yaw);
 const leanX=typeIndex===2||typeIndex===4?rnd(rr,-.22,.22):rnd(rr,-.08,.08),leanY=typeIndex===2?rnd(rr,-.14,.14):0;
 const tr=([x,y,z])=>[(x*co-y*si+leanX*z)*sx,(x*si+y*co+leanY*z)*sy,z*sz];
 faces=faces.map(f=>f.map(tr));let verts=faces.flat(),bottom=Math.min(...verts.map(p=>p[2]));
 faces=faces.map(f=>f.map(p=>[p[0],p[1],p[2]-bottom]));verts=faces.flat();
 const height=Math.max(...verts.map(p=>p[2])),width=Math.max(...verts.map(p=>p[0]))-Math.min(...verts.map(p=>p[0])),depth=Math.max(...verts.map(p=>p[1]))-Math.min(...verts.map(p=>p[1]));
 return {name:t.name,seed,faces,verts,height,width,depth,scale,rough:t.rough,type:typeIndex,x:0,y:0,z:0};
}
function normalOf(face,c){
 let n=[0,0,0];for(let i=1;i+1<face.length;i++){n=cross(sub(face[i],face[0]),sub(face[i+1],face[0]));if(len(n)>1e-9)break;}
 n=unit(n);if(dot(n,sub(center(face),c))<0)n=mul(n,-1);return n;
}
function place(rock,x,y,z=0){
 rock.x=x;rock.y=y;rock.z=z;rock.faces=rock.faces.map(f=>f.map(p=>add(p,[x,y,z])));rock.verts=rock.faces.flat();rock.c=center(rock.verts);
 rock.planes=rock.faces.map(f=>{const n=normalOf(f,rock.c);return{n,d:dot(n,f[0])};});
 rock.box=[Math.min(...rock.verts.map(p=>p[0])),Math.min(...rock.verts.map(p=>p[1])),Math.max(...rock.verts.map(p=>p[0])),Math.max(...rock.verts.map(p=>p[1]))];
 return rock;
}
function surfaceHeight(rock,x,y){
 let low=-Infinity,high=Infinity;
 for(const {n,d} of rock.planes){
  const rem=d-n[0]*x-n[1]*y;
  if(Math.abs(n[2])<1e-7){if(rem<-1e-6)return -Infinity;}
  else if(n[2]>0)high=Math.min(high,rem/n[2]);else low=Math.max(low,rem/n[2]);
 }
 return high>=low?high:-Infinity;
}
// A field of separate, irregular, raised slabs. Voronoi joints provide a
// coherent cracked ground surface rather than overlapping rectangles.
function pathStones(r){
 const domain=[[-3.35,-3.35],[3.35,-3.35],[3.35,3.35],[-3.35,3.35]],sites=[],rocks=[],cols=5,rows=6;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)sites.push([-3.35+(i+.5+rnd(r,-.34,.34))*6.7/cols,-3.35+(j+.5+rnd(r,-.35,.35))*6.7/rows]);
 function cut(poly,n,d){
  let out=[];for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],da=dot(a,n)-d,db=dot(b,n)-d;
   if(da<=1e-9)out.push(a);if((da>1e-9)!==(db>1e-9)){const t=da/(da-db);out.push([mix(a[0],b[0],t),mix(a[1],b[1],t)]);}
  }
  return out;
 }
 for(let i=0;i<sites.length;i++){
  const site=sites[i];let poly=domain.map(p=>p.slice());
  for(let j=0;j<sites.length&&poly.length;j++)if(i!==j){const q=sites[j];poly=cut(poly,sub(q,site),(dot(q,q)-dot(site,site))*.5);}
  if(poly.length<3)continue;
  const origin=mul(poly.reduce((a,b)=>add(a,b),[0,0]),1/poly.length),shrink=rnd(r,.945,.976);
  poly=poly.map(p=>mul(sub(p,origin),shrink));
  // Chip off the occasional corner. Neighboring cells retain real gaps.
  const bevel=[];for(let i=0;i<poly.length;i++){
   const a=poly[(i+poly.length-1)%poly.length],b=poly[i],c=poly[(i+1)%poly.length],q=rnd(r,.025,.14);
   bevel.push(add(b,mul(sub(a,b),q)),add(b,mul(sub(c,b),q*rnd(r,.8,1.45))));
  }
  const height=rnd(r,.12,.78),tx=rnd(r,-.07,.07),ty=rnd(r,-.09,.09),top=bevel.map(([x,y])=>[x,y,Math.max(.08,height+tx*x+ty*y)]),bottom=bevel.map(([x,y])=>[x,y,0]);
  const faces=[top,bottom.slice().reverse()];for(let j=0;j<bevel.length;j++){const k=(j+1)%bevel.length;faces.push([bottom[j],bottom[k],top[k],top[j]]);}
  const vertices=faces.flat(),bbox=bounds(vertices),rock={name:'Fractured paving stone',seed:Math.floor(r()*4294967296),faces,verts:vertices,height:Math.max(...top.map(p=>p[2])),width:bbox[2]-bbox[0],depth:bbox[3]-bbox[1],scale:Math.sqrt((bbox[2]-bbox[0])*(bbox[3]-bbox[1])),rough:.13,type:3,pathTile:true,x:0,y:0,z:0};
  rocks.push(place(rock,origin[0],origin[1],0));
 }
 return rocks;
}
// A group is an arrangement of weathered boulders, not three unrelated
// upright solids. Broad, asymmetric proportions are chosen together.
function groupRock(r,scale,type,profile='main'){
 const o=buildRock(r,type,scale),soft=type!==2,ry=rnd(r,.91,1.19);
 const ratio=profile==='small'?rnd(r,.41,.65):type===0?rnd(r,.46,.70):type===1?rnd(r,.53,.77):rnd(r,.54,.79);
 const target=o.width*ratio,sz=target/o.height,sx=rnd(r,.97,1.13);
 const skewX=rnd(r,-.22,.22),skewY=rnd(r,-.13,.13);
 const tr=([x,y,z])=>[sx*x+z*sz*skewX,y*ry+z*sz*skewY,z*sz];
 o.faces=o.faces.map(f=>f.map(tr));
 // The shoulders of granite and broken rock often have a knocked-off
 // plane; a cut adds a real uneven slope, not a drawn fake facet.
 if(type!==0){const n=randomNormal(r,.30,.88),vs=o.faces.flat(),d=Math.max(...vs.map(v=>dot(v,n)))-scale*rnd(r,.10,.23); const clipped=clipSolid(o.faces,n,d);if(clipped.length>=5)o.faces=clipped;}
 o.verts=o.faces.flat();
 const x=o.verts.map(p=>p[0]),y=o.verts.map(p=>p[1]);
 o.width=Math.max(...x)-Math.min(...x);o.depth=Math.max(...y)-Math.min(...y);o.height=Math.max(...o.verts.map(p=>p[2]));
 o.groupStone=true;o.groupSoft=soft;return o;
}
// Convex separating axes for a contact calculation. Each rock is still
// defined by its full three-dimensional solid, including the flat underside.
// We solve for the first contact along a horizontal approach, rather than
// placing unrelated widths into fixed x/y slots.
function contactData(o){
 const vertices=unique(o.verts),cen=center(vertices),normals=[],edges=[],nk=new Set(),ek=new Set();
 const direction=(p)=>{let a=unit(p);for(const v of a)if(Math.abs(v)>1e-5){if(v<0)a=mul(a,-1);break;}return a;};
 const remember=(list,set,p)=>{if(len(p)<1e-6)return;const a=direction(p),k=a.map(v=>Math.round(v*160)).join(',');if(!set.has(k)){set.add(k);list.push(a);}};
 for(const f of o.faces){remember(normals,nk,normalOf(f,cen));for(let i=0;i<f.length;i++)remember(edges,ek,sub(f[(i+1)%f.length],f[i]));}
 return {vertices,normals,edges,soft:!!o.groupSoft};
}
function contactLimit(a,b,base,direction){
 let lo=-Infinity,hi=Infinity;
 const seen=new Set(),axes=a.normals.concat(b.normals);
 if(!a.soft||!b.soft)for(const ea of a.edges)for(const eb of b.edges){const axis=cross(ea,eb);if(len(axis)>.065)axes.push(unit(axis));}
 for(let n of axes){
  for(const v of n)if(Math.abs(v)>1e-5){if(v<0)n=mul(n,-1);break;}
  const key=n.map(v=>Math.round(v*120)).join(',');if(seen.has(key))continue;seen.add(key);
  let amin=Infinity,amax=-Infinity,bmin=Infinity,bmax=-Infinity;
  for(const p of a.vertices){let q=dot(p,n);if(q<amin)amin=q;if(q>amax)amax=q;}
  const offset=dot(base,n);
  for(const p of b.vertices){let q=dot(p,n)+offset;if(q<bmin)bmin=q;if(q>bmax)bmax=q;}
  const speed=dot(direction,n);
  if(Math.abs(speed)<1e-7){if(bmin>amax+1e-7||bmax<amin-1e-7)return -Infinity;continue;}
  const t0=(amin-bmax)/speed,t1=(amax-bmin)/speed;
  lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
  if(lo>hi+1e-8)return -Infinity;
 }
 return hi>=0&&Number.isFinite(hi)?hi:-Infinity;
}
function boulderGroup(r){
 const rocks=[],colliders=[],rounded=r()<.67,type=()=>rounded?(r()<.78?0:1):(r()<.72?2:1);
 const addAt=(o,x,y)=>{place(o,x,y,0);rocks.push(o);colliders.push(contactData(o));return o;};
 const initialType=type(),mainType=rounded?(r()<.69?1:initialType):2,primary=addAt(groupRock(r,1,mainType,'main'),0,.12);
 // Approach the group from a variety of directions. Front and side stones
 // nest against the anchor, avoiding both unphysical interpenetration and
 // a repetitive, widely-spaced triangle.
 function settle(o,anchor,angle,nesting=.045){
  const dir=[Math.cos(angle),Math.sin(angle),0],base=[anchor.x,anchor.y,0],body=contactData(o);
  let reach=-Infinity;for(const c of colliders)reach=Math.max(reach,contactLimit(c,body,base,dir));
  if(!Number.isFinite(reach))reach=(anchor.width+o.width)*.40;
  const t=Math.max(.05,reach-o.scale*nesting);
  return addAt(o,base[0]+t*dir[0],base[1]+t*dir[1]);
 }
 const side=r()<.5?-1:1,sideAngle=side===1?rnd(r,.56,.99):Math.PI-rnd(r,.56,.99);
 const secondType=rounded?(mainType===0?1:0):(mainType===2?1:2);
 const secondary=settle(groupRock(r,rnd(r,.56,.76),secondType,'secondary'),primary,sideAngle,rnd(r,.045,.080));
 // A smaller, lower stone in front, offset toward one side, not a ball
 // planted directly in front of the two bigger rocks.
 const frontAngle=side===1?rnd(r,-2.65,-2.03):rnd(r,-1.11,-.49);
 const third=settle(groupRock(r,rnd(r,.54,.71),type(),'small'),r()<.83?primary:secondary,frontAngle,rnd(r,.045,.078));
 // Occasionally include a fourth mid-size rock or a pair of small fragments.
 if(r()<.48){
  const angle=side===1?rnd(r,2.50,3.55):rnd(r,-.40,.60);
  settle(groupRock(r,rnd(r,.32,.52),type(),'small'),primary,angle,rnd(r,.035,.068));
 }
 const fragments=r()<.78?1+(r()<.42?1:0):0;
 for(let i=0;i<fragments;i++){
  const anchor=r()<.55?third:secondary,angle=rnd(r,-2.76,-.38);
  settle(groupRock(r,rnd(r,.14,.25),rounded?0:2,'small'),anchor,angle,rnd(r,.014,.040));
 }
 return rocks;
}
function scene(seed,subject='single'){
 const r=rng(seed),flip=r()<.5,light=unit([flip?.83:-.83,.22,1.48]),valid=['single','pair','cluster','pile','formation','path','mix'];
 subject=valid.includes(subject)?subject:'single';
 if(subject==='mix')subject=['single','single','pair','cluster','pile','formation','path'][Math.floor(r()*7)];
 const rocks=[],addRock=(x,y,scale,type,z=0)=>{const o=buildRock(r,type===undefined?Math.floor(r()*TYPES.length):type,scale);rocks.push(place(o,x,y,z));return o;};
 if(subject==='path')return {rocks:pathStones(r),light:unit([flip?1.27:-1.27,.42,.68]),flip,subject};
 if(subject==='single')addRock(0,0,1,Math.floor(r()*TYPES.length));
 else if(subject==='pair'){
  const a=addRock(-.63,.12,1,Math.floor(r()*4)),b=buildRock(r,Math.floor(r()*4),rnd(r,.52,.79));place(b,a.x+a.width*.44+b.width*.43,-.12,0);rocks.push(b);
 }else if(subject==='cluster'){
  return {rocks:boulderGroup(r),light:unit([flip?.90:-.90,.23,1.24]),flip,subject};
 }else if(subject==='pile'){
  const rounded=r()<.72,stoneType=()=>rounded?(r()<.88?0:1):(r()<.72?2:1),j=(a,b)=>rnd(r,a,b);
  // Tiered piles have variable base sizes, several middle stones, a crown,
  // and small loose stones nestled against the feet.
  addRock(-1.02,.26,j(.88,1.05),stoneType());addRock(.90,.22,j(.86,1.04),stoneType());addRock(-.05,-.63,j(.69,.87),stoneType());addRock(.15,.92,j(.68,.88),stoneType());
  addRock(-1.15,-.54,j(.43,.57),stoneType());addRock(.96,-.55,j(.48,.71),stoneType());
  const settle=(x,y,scale,type,nesting=.26)=>{
   const upper=buildRock(r,type,scale);let support=-Infinity;
   // Include several footprint samples so an irregular boulder can settle
   // against the surface of another, instead of hovering above it.
   for(const dx of [-.19,0,.19])for(const dy of [-.18,0,.18])for(const o of rocks)support=Math.max(support,surfaceHeight(o,x+dx*scale,y+dy*scale));
   rocks.push(place(upper,x,y,Math.max(0,support-upper.height*nesting)));return upper;
  };
  settle(-.58,j(.08,.23),j(.63,.84),stoneType(),.30);settle(.59,j(.12,.35),j(.58,.77),stoneType(),.30);
  settle(j(-.37,.17),j(.28,.50),j(.68,.84),stoneType(),.28);
  addRock(-1.43,-.59,j(.22,.35),0);addRock(.30,-1.05,j(.19,.31),0);addRock(-.64,-.99,j(.16,.26),0);addRock(1.36,-.47,j(.20,.33),stoneType());
  if(r()<.55)addRock(j(-.12,.10),-1.14,j(.12,.18),0);
 }else{
  // A fractured natural outcrop, with a high shoulder descending through
  // several smaller exposed blocks and connected ledges. This is different
  // from the loose-stone pile.
  const j=(a,b)=>rnd(r,a,b);
  addRock(-1.03,.55,j(1.02,1.22),4);addRock(-.47,.32,j(.82,.98),4);addRock(.12,.47,j(.79,.97),2);addRock(.94,.34,j(.58,.83),2);
  addRock(-.91,-.42,j(.94,1.14),3);addRock(.06,-.54,j(.72,.92),2);addRock(.90,-.43,j(.58,.78),3);
  // A lower jutting ledge is buried against the cliff face and supported by
  // the rock foot, rather than balanced high on a narrow column.
  addRock(-.68,-.12,j(.75,.92),2); 
  addRock(-1.44,-.61,j(.24,.38),2);addRock(.48,-.86,j(.23,.36),3);addRock(1.35,-.33,j(.26,.42),2);
 }
 return {rocks,light,flip,subject};
}
// Orthographic camera sits above and in front of the rocks.
const CY=.53,CZ=Math.sqrt(1-CY*CY),VIEW=[0,-CZ,CY];
const project0=p=>[p[0],-CY*p[1]-CZ*p[2],-CZ*p[1]+CY*p[2]];
function hull(ps){const a=ps.map(p=>[p[0],p[1]]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),l=[],u=[];for(const p of a){while(l.length>=2&&cr(l[l.length-2],l[l.length-1],p)<=0)l.pop();l.push(p);}for(let i=a.length-1;i>=0;i--){const p=a[i];while(u.length>=2&&cr(u[u.length-2],u[u.length-1],p)<=0)u.pop();u.push(p);}return l.slice(0,-1).concat(u.slice(0,-1));}
function bounds(ps){return [Math.min(...ps.map(p=>p[0])),Math.min(...ps.map(p=>p[1])),Math.max(...ps.map(p=>p[0])),Math.max(...ps.map(p=>p[1]))];}
function path(c,p){c.beginPath();c.moveTo(...p[0].slice(0,2));for(let i=1;i<p.length;i++)c.lineTo(...p[i].slice(0,2));c.closePath();}
function inPoly(p,poly){let b=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],q=poly[j];if((a[1]>p[1])!==(q[1]>p[1])&&p[0]<(q[0]-a[0])*(p[1]-a[1])/(q[1]-a[1])+a[0])b=!b;}return b;}
function distEdge(p,poly){let best=Infinity;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],x=b[0]-a[0],y=b[1]-a[1],f=clamp(((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1)),dx=p[0]-a[0]-f*x,dy=p[1]-a[1]-f*y;best=Math.min(best,Math.hypot(dx,dy));}return best;}
function wire(c,a,b,r,w,rough=.7){
 const d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<1)return;
 c.lineWidth=w*rnd(r,.70,1.30);c.beginPath();c.moveTo(...a);c.quadraticCurveTo((a[0]+b[0])/2+rnd(r,-rough,rough),(a[1]+b[1])/2+rnd(r,-rough,rough),...b);c.stroke();
}
// A ballpoint mark is a little tapered ribbon of ink, not a uniform-width
// computer line. Long marks may gain weight in the middle and lift at the end.
function pen(c,a,b,r,w,rough=.65){
 const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);if(d<.7)return;
 const nx=-dy/d,ny=dx/d,mid=rnd(r,.35,.67),bend=rnd(r,-rough,rough),
  start=w*rnd(r,.35,.68),middle=w*rnd(r,.8,1.24),end=w*rnd(r,.25,.72),
  x=a[0]+dx*mid+nx*bend,y=a[1]+dy*mid+ny*bend;
 c.beginPath();c.moveTo(a[0]+nx*start*.5,a[1]+ny*start*.5);
 c.quadraticCurveTo(x+nx*middle*.64,y+ny*middle*.64,b[0]+nx*end*.5,b[1]+ny*end*.5);
 c.lineTo(b[0]-nx*end*.5,b[1]-ny*end*.5);
 c.quadraticCurveTo(x-nx*middle*.64,y-ny*middle*.64,a[0]-nx*start*.5,a[1]-ny*start*.5);c.closePath();c.fill();
}
// Hatch as a succession of modest groups of pen strokes. Each package has
// a coherent direction, but its lean, gaps, rhythm and lifted ends differ.
// The light/shadow boundary forms organic patches instead of a grid of lines.
function hatch(c,box,test,r,opt){
 const [x,y,x2,y2]=box,a=opt.angle*Math.PI/180,u=[Math.cos(a),Math.sin(a)],v=[-u[1],u[0]],
 ps=[[x,y],[x2,y],[x2,y2],[x,y2]],us=ps.map(p=>dot(p,u)),vs=ps.map(p=>dot(p,v)),
 lo=Math.min(...us),hi=Math.max(...us),v0=Math.min(...vs),v1=Math.max(...vs),step=opt.step||2.1,seed=Math.floor(r()*4294967296);
 let row=0;
 for(let t=v0+rnd(r,0,opt.gap);t<v1;t+=opt.gap*rnd(r,.78,1.22)*(1+.16*noise(row*.18,1,seed)),row++){
  const tt=t+rnd(r,-.45,.45),threshold=opt.threshold+rnd(r,-.020,.020)+.028*noise(row*.17,0,seed);
  const lean=.044*noise(row*.11,3,seed)+rnd(r,-.007,.007),bow=rnd(r,-1.15,1.15),p=q=>{
   const k=(q-lo)/(hi-lo||1),offset=tt+(q-(lo+hi)/2)*lean+Math.sin(k*Math.PI)*bow+
    (opt.flow?19*noise(q*.007,tt*.007,seed)+6*noise(q*.019,tt*.013,seed^0x58a):0);
   return [q*u[0]+offset*v[0],q*u[1]+offset*v[1]];
  };
  let start=null,sum=0,count=0;
  const drawRun=end=>{
   if(start===null)return;
   const length=end-start,mean=sum/(count||1);
   if(length>=opt.min&&r()>(length<8?.21:.018)){
    // Do not have all strokes hit the same tidy termination line: the nib
    // starts and stops irregularly, with occasional longer unbroken strokes.
    let from=start+rnd(r,.1,Math.min(8,length*.22)),to=end-rnd(r,.1,Math.min(8,length*.22));
    if(to>from){
     const maxLen=opt.flow?(r()<.19?rnd(r,55,112):rnd(r,14,65)):opt.short?rnd(r,14,42):length>48&&r()<.58?rnd(r,30,145):Infinity;
     while(from<to-1){
      const finish=Math.min(to,from+maxLen*rnd(r,.62,1.4));
      const weight=opt.width*rnd(r,.80,1.22)*mix(.77,1.30,clamp(mean));
      if(!opt.flow||[0,.15,.3,.45,.6,.75,.9,1].every(f=>{const a=p(from),b=p(finish),x=mix(a[0],b[0],f),y=mix(a[1],b[1],f),v=test(x,y);return v>=Math.max(.015,threshold-.06);}))
       pen(c,p(from),p(finish),r,weight,rnd(r,.25,1.1));
      from=finish+(opt.flow?rnd(r,2.5,10):rnd(r,1.0,4.7));
     }
    }
   }
   start=null;sum=0;count=0;
  };
  for(let q=lo;q<=hi+step;q+=step){
   const pnt=p(q),value=q<=hi?test(pnt[0],pnt[1]):-1,
    tone=opt.flow&&value>=0?value+noise(pnt[0]*.024,pnt[1]*.024,seed^0x91)*.085:value;
   if(tone>=threshold){if(start===null)start=q;sum+=tone;count++;}
   else drawRun(q-step);
  }
 }
}
function rasterTriangle(a,b,c,id,zbuf,ids){
 const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(W-1,Math.ceil(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1])));
 const den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(den)<1e-7)return;
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const s=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/den,t=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/den,k=1-s-t;
  if(s>=-.001&&t>=-.001&&k>=-.001){const d=s*a[2]+t*b[2]+k*c[2],i=y*W+x;if(d>zbuf[i]){zbuf[i]=d;ids[i]=id;}}
 }
}
// Subdivide a sphere in a way that does not leave a latitude/longitude grid.
// Every sample is sculpted against the same closed rock volume. Smooth
// normals on worn boulders and stronger cleavage on angular ones give
// different geological forms without putting a line on every triangle.
const icoCache=new Map();
function geosphere(level){
 if(icoCache.has(level))return icoCache.get(level);
 const g=(1+Math.sqrt(5))/2,vertices=[[-1,g,0],[1,g,0],[-1,-g,0],[1,-g,0],[0,-1,g],[0,1,g],[0,-1,-g],[0,1,-g],[g,0,-1],[g,0,1],[-g,0,-1],[-g,0,1]].map(unit);
 let triangles=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
 for(let i=0;i<level;i++){
  const edges=new Map(),mid=(a,b)=>{const key=a<b?a+','+b:b+','+a;if(edges.has(key))return edges.get(key);const index=vertices.push(unit(add(vertices[a],vertices[b])))-1;edges.set(key,index);return index;};
  const next=[];for(const [a,b,c] of triangles){const x=mid(a,b),y=mid(b,c),z=mid(c,a);next.push([a,x,z],[b,y,x],[c,z,y],[x,y,z]);}triangles=next;
 }
 const result={vertices,triangles};icoCache.set(level,result);return result;
}
// A coherent, seed-specific 3D erosion field, not a random texture on paper.
function mineral(x,y,z,seed,f){
 return (noise((x+.42*z)*f,(y-.33*z)*f,seed)+noise((z-.43*y)*f,(x+.17*y)*f,seed^0x1841))*.5;
}
function faultsFor(rock){
 const r=rng(rock.seed^0xc1ea5e),c=[(rock.c[0]-rock.x)/rock.scale,(rock.c[1]-rock.y)/rock.scale,(rock.c[2]-rock.z)/rock.scale],count=rock.type===0||rock.groupSoft?2:rock.type===1?3:4,out=[];
 for(let i=0;i<count;i++){
  const az=rnd(r,0,TAU),axis=unit([Math.cos(az),Math.sin(az),rnd(r,-.92,.92)]),
   offset=dot(c,axis)+rnd(r,-.39,.38),strength=rock.type===0?.27:rock.groupSoft?.43:rock.type===1?.64:1;
  out.push({axis,offset,strength,seed:Math.floor(r()*4294967296)});
 }
 return out;
}
function faultField(f,x,y,z){
 return f.axis[0]*x+f.axis[1]*y+f.axis[2]*z-f.offset+mineral(x,y,z,f.seed,4.5)*.072+mineral(x,y,z,f.seed^0x7a51,12)*.025;
}
function faultGate(f,x,y,z){return mineral(x,y,z,f.seed^0xa332,2.4);}
function weatheredMesh(rock){
 if(rock.pathTile){
  const result=[];
  for(let parent=0;parent<rock.faces.length;parent++){
   const poly=rock.faces[parent],n=rock.planes[parent].n;
   for(let j=1;j+1<poly.length;j++)result.push({p:[poly[0],poly[j],poly[j+1]],n,parent,kind:0,vertexNormals:[n,n,n]});
  }
  return result;
 }
 const round=rock.type===0,granite=rock.type===1,level=rock.scale>.58?3:2,{vertices,triangles}=geosphere(level),
  seed=rock.seed,rr=rng(seed^0x773951),az=rnd(rr,0,TAU),cs=Math.cos(az),sn=Math.sin(az),tAxis=unit([cs,sn,rnd(rr,-.42,.55)]),
  origin=rock.c,rx=rock.width*.52,ry=rock.depth*.52,rz=rock.height*.53,exp=round?2.45:2.8;
 const support=rock.planes.map(({n,d})=>[n,d-dot(n,origin)]);
 function intersect(dir){
  let t=Infinity,parent=0;
  for(let j=0;j<support.length;j++){const [n,d]=support[j],den=dot(n,dir);if(den>1e-8&&d/den<t){t=d/den;parent=j;}}
  return {t,parent};
 }
 const points=[],parents=[];
 for(const dir of vertices){
  const {t,parent}=intersect(dir);parents.push(parent);
  const root=add(origin,mul(dir,t)),x=(root[0]-rock.x)/rock.scale,y=(root[1]-rock.y)/rock.scale,z=(root[2]-rock.z)/rock.scale;
  const ell=1/Math.pow(Math.pow(Math.abs(dir[0])/rx,exp)+Math.pow(Math.abs(dir[1])/ry,exp)+Math.pow(Math.abs(dir[2])/rz,exp),1/exp);
  const nearBase=clamp((root[2]-rock.z)/(rock.height*.20));
  // Rounded river stones retain broad, soft shoulders. Fractured stone has
  // recessed geological bands and small chips, cut into one closed surface.
  const blend=(round?(rock.groupStone?.51:.64):granite?(rock.groupStone?.31:.24):0)*nearBase,rad=mix(t,ell,blend);
  const block=mineral(x,y,z,seed,2.35),fine=mineral(x,y,z,seed^0x15d9,6.7),micro=mineral(x,y,z,seed^0x1e2b,15);
  const strata=(z*.78+(x*tAxis[0]+y*tAxis[1])*.47)*4.3+block*.55;
  const groove=Math.pow(Math.max(0,1-Math.abs(Math.sin(strata*Math.PI))),4);
  const amp=round?(rock.groupStone?.19:.085):granite?(rock.groupStone?.22:.12):.15;
  let offset=(block*amp+fine*amp*.34+micro*amp*.14-(round?.003:granite?.021:.046)*groove)*rock.scale*nearBase;
  // Weathered hollows break up a broad face, without adding arbitrary cracks.
  if(rock.groupStone){
   const hollow=mineral(x,y,z,seed^0x2f8d,3.1);
   offset-=rock.scale*(round?.07:.11)*Math.pow(clamp((-hollow-.12)*1.8),1.6)*nearBase;
  }
  if(!round)for(const fault of rock.faults){const dist=Math.abs(faultField(fault,x,y,z));if(dist<.075&&faultGate(fault,x,y,z)>-.12)offset-=rock.scale*.042*fault.strength*Math.pow(1-dist/.075,2)*nearBase;}
  // Avoid altering the genuine planar bottom while weathering the rest.
  let p=add(origin,mul(dir,Math.max(rad*.7,rad+offset)));p[2]=Math.max(rock.z,p[2]);
  if(rock.planes[parent].n[2]<-.95&&root[2]<rock.z+.001)p[2]=rock.z;
  points.push(p);
 }
 // Area-weighted vertex normals are important here. The smooth shading is
 // a property of the rock's surface, not the tessellation.
 const normals=points.map(()=>[0,0,0]),raw=[];
 for(const tri of triangles){
  const p=tri.map(i=>points[i]),a=sub(p[1],p[0]),b=sub(p[2],p[0]);let n=cross(a,b);
  if(dot(n,sub(center(p),origin))<0)n=mul(n,-1);
  if(len(n)<1e-8)continue;
  for(const i of tri)normals[i]=add(normals[i],n);
  const parent=intersect(unit(sub(center(p),origin))).parent;
  raw.push({tri,p,n:unit(n),parent});
 }
 const smooth=normals.map(unit);
 return raw.map(({tri,p,n,parent})=>({p,n,parent,kind:1,vertexNormals:tri.map(i=>smooth[i])}));
}
function render(c,seed,options={}){
 const s=scene(seed,options.subject),detail=options.detail==='detailed',outline=!!options.outline,ink=INK[options.color]||INK.black,r=rng((seed^0x8ab3f1)>>>0);
 const pathStudy=s.subject==='path',cy=pathStudy?.82:s.subject==='cluster'?.55:CY,cz=Math.sqrt(1-cy*cy),projectHere=p=>[p[0],-cy*p[1]-cz*p[2],-cz*p[1]+cy*p[2]];
 const shadowWorld=p=>[p[0]-s.light[0]*p[2]/s.light[2],p[1]-s.light[1]*p[2]/s.light[2],0];
 const all=s.rocks.flatMap(o=>o.verts.map(projectHere).concat(o.verts.map(p=>projectHere(shadowWorld(p))))),b=bounds(all),frame=!pathStudy&&options.frame||{zoom:1,x:0,y:0},sc=pathStudy?237:Math.min(986/(b[2]-b[0]),675/(b[3]-b[1]))*frame.zoom,ox=pathStudy?W/2:W/2+frame.x-sc*(b[0]+b[2])/2,oy=pathStudy?H*.52:H*.52+frame.y-sc*(b[1]+b[3])/2;
 const project=p=>{const q=projectHere(p);return [ox+q[0]*sc,oy+q[1]*sc,q[2]];};
 const faces=[],groups=[],groupMap=new Map(),ids=new Int32Array(W*H),zbuf=new Float32Array(W*H);zbuf.fill(-Infinity);
 // A dominant diagonal describes the stone rather than treating every
 // model facet as a new ink pattern. Only truly different planes turn the
 // direction of the nib.
 function family(rock,n){
  if(rock.groupSoft){
   // Broad surface families: crown, shoulder and the turning side wall.
   if(n[2]>.58)return 2;
   if(Math.abs(n[0])>.63&&n[2]<.42)return 1;
   return 0;
  }
  if(rock.type===0)return 0;
  if(rock.pathTile)return n[2]>.60?2:1;
  if(rock.type===3&&n[2]>.58)return 2;
  if(n[2]<.26&&Math.abs(n[0])>.70)return 1;
  if(rock.type===3&&n[2]<.30)return 1;
  return 0;
 }
 for(const rock of s.rocks){
  rock.faults=faultsFor(rock);const mesh=weatheredMesh(rock);
  mesh.forEach(({p,n:normal,kind,parent,vertexNormals},i)=>{
   const screen=p.map(project),box=bounds(screen),faceId=faces.length+1,parentNormal=rock.planes[parent].n,band=family(rock,parentNormal);
   const angular=rock.type>=2&&!rock.pathTile;const key=angular?parent+3:band;const k=rock.seed+':'+key;let group=groupMap.get(k);
   if(!group){
    const gr=rng(rock.seed^Math.imul(key+1,0x27d4eb2d));
    group={id:groups.length+1,rock,normal:parentNormal,angle:(rock.pathTile?(band===2?(s.flip?21:-21):-85):[-48,-77,-24][band])+rnd(gr,-3,3),
      seed:Math.floor(gr()*4294967296),box:[Infinity,Infinity,-Infinity,-Infinity],faces:[],pixels:0};
    groupMap.set(k,group);groups.push(group);
   }
   const [a,b,c]=screen,den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
   const f={id:faceId,rock,p,normal,parentNormal,parent,screen,box,kind,group,vertexNormals,den,seed:(rock.seed+Math.imul(i+1,0x9e3779b1))>>>0};
   group.faces.push(f);faces.push(f);
   rasterTriangle(screen[0],screen[1],screen[2],faceId,zbuf,ids);
  });
 }
 const visible=new Uint32Array(faces.length+1);for(const id of ids)visible[id]++;
 for(const f of faces)if(visible[f.id]){
  const a=f.group.box,b=f.box;a[0]=Math.min(a[0],b[0]);a[1]=Math.min(a[1],b[1]);a[2]=Math.max(a[2],b[2]);a[3]=Math.max(a[3],b[3]);f.group.pixels+=visible[f.id];
 }
 function lookup(x,y){const i=Math.floor(x),j=Math.floor(y);return i>=0&&i<W&&j>=0&&j<H?ids[j*W+i]:0;}
 function pointAt(x,y,depth){
  const v=(y+.5-oy)/sc;
  return [(x+.5-ox)/sc,-cy*v-cz*depth,-cz*v+cy*depth];
 }
 // Light-space bounds make exact directional shadow rays cheap. These rays
 // are evaluated at surface points, not once per face. Nearby bodies also
 // reduce reflected light where they meet.
 const occluders=s.rocks.map(rock=>{
  return {rock,shadowBox:bounds(rock.verts.map(shadowWorld)),coeff:rock.planes.map(p=>[...p.n,p.d,dot(p.n,s.light)])};
 });
 function blocked(x,y,z,oc){
  const cx=x-z*s.light[0]/s.light[2],cy=y-z*s.light[1]/s.light[2],b=oc.shadowBox;
  if(cx<b[0]||cx>b[2]||cy<b[1]||cy>b[3]||z>oc.rock.z+oc.rock.height)return false;
  let lo=.027,hi=12;
  for(const p of oc.coeff){
   let a=p[4],b=p[3]-p[0]*x-p[1]*y-p[2]*z;
   if(Math.abs(a)<1e-7){if(b<0)return false;continue;}
   const t=b/a;if(a>0)hi=Math.min(hi,t);else lo=Math.max(lo,t);
   if(hi<lo)return false;
  }
  return hi>=lo&&hi>.03;
 }
 function irradiance(x,y,id){
  const f=faces[id-1],o=f.rock,p=pointAt(x,y,zbuf[y*W+x]),n=f.normal;
  const [a,b,c]=f.screen,den=f.den;
  const fa=Math.abs(den)>1e-7?clamp(((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/den):.33;
  const fb=Math.abs(den)>1e-7?clamp(((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/den):.33,fc=clamp(1-fa-fb);
  const smooth=unit(add(add(mul(f.vertexNormals[0],fa),mul(f.vertexNormals[1],fb)),mul(f.vertexNormals[2],fc)));
  const blend=o.groupSoft?(o.type===0?.82:.48):o.type===0?.94:o.type===1?.68:.13;
  const planeWeight=o.type>=2?.81:o.groupSoft?.59:.49;const base=unit(add(mul(f.parentNormal,planeWeight),mul(n,1-planeWeight))),norm=unit(add(mul(base,1-blend),mul(smooth,blend)));
  const nx=(p[0]-o.x)/o.scale,ny=(p[2]-o.z)/o.scale,pz=(p[1]-o.y)/o.scale;
  // Irregular patches of light flow across the surface. Domain-warped
  // multi-scale texture interrupts the terminator, but cannot turn a whole
  // bright upward-facing surface arbitrarily dark.
  const warp=mineral(nx,ny,pz,o.seed^0x936b,2.1),
   broad=mineral(nx+warp*.32,ny-warp*.23,pz,o.seed,3.6),
   fine=mineral(nx,ny,pz,o.seed^0x1d57,10.6),
   weather=mineral(nx,ny,pz,o.seed^0x1234,24);
  const formPatch=o.groupStone?mineral(nx,ny,pz,o.seed^0x33cf,2.0)*.20:0;
  const rawLight=dot(norm,s.light)+broad*(o.groupStone?.24:.17)+fine*.052+formPatch,direct=clamp(rawLight);
  let shade=.61-.79*Math.pow(direct,.90)+Math.max(0,-rawLight)*(o.type>=2?.39:o.type===1?.25:.13);
  if(o.groupStone){
   // Reflected light lifts the outer shadow face a little; the crease and
   // the cast shadow stay dark. Fine relief on the lit side receives only
   // enough tone for sparse nib marks.
   const pocket=mineral(nx,pz,ny,o.seed^0x2f8d,3.1);
   shade+=.13*(1-direct)*Math.pow(clamp((-pocket-.06)*1.9),1.3);
   shade+=.055*(1-direct)-.075*clamp(-rawLight)*clamp((p[2]-o.z)/o.height);
  }
  if(o.pathTile&&norm[2]>.67)shade=.045+Math.max(0,.22-direct)*.4; // sunlit flat tops stay paper-white
  shade+=broad*(o.groupStone?.25:.13)+fine*(o.groupStone?.09:.045)+weather*.018;
  // Narrow dark lips adjacent to actual fracture paths, especially where
  // the plane turns away from the key light.
  if(o.type!==0)for(const fault of o.faults){const value=faultField(fault,nx,pz,ny),d=Math.abs(value);if(d<.055&&faultGate(fault,nx,pz,ny)>-.10){shade+=.21*fault.strength*(1-d/.055);if(value>.015&&rawLight>.25)shade-=.08*fault.strength;}}
  const foot=clamp(1-(p[2]-o.z)/(o.height*(o.groupStone?.27:.15)));shade+=(o.groupStone?.35:.22)*foot*foot;
  let inShadow=false,contact=0;
  for(const oc of occluders){
   const other=oc.rock;if(o===other)continue;
   if(direct>.07&&!inShadow&&blocked(p[0]+norm[0]*.012,p[1]+norm[1]*.012,p[2]+norm[2]*.012,oc))inShadow=true;
   const range=(o.groupStone?.16:.105)*o.scale,b=other.box;
   if(p[0]<b[0]-range||p[0]>b[2]+range||p[1]<b[1]-range||p[1]>b[3]+range||p[2]<other.z-range||p[2]>other.z+other.height+range)continue;
   let dist=-Infinity;
   for(const q of oc.coeff)dist=Math.max(dist,q[0]*p[0]+q[1]*p[1]+q[2]*p[2]-q[3]);
   contact=Math.max(contact,clamp(1-dist/range));
  }
  if(inShadow)shade=Math.max(shade,(o.pathTile&&norm[2]>.55?.57:.72)+broad*.075+fine*.025);
  shade+=contact*(o.groupStone?.48:.43);
  return clamp(shade);
 }
 // Half-resolution-independent light field. The geometry ID is still sampled
 // at full resolution, which keeps a thin exposed face from borrowing another
 // rock's lighting values along a silhouette.
 const STEP=3,gw=Math.ceil(W/STEP),gh=Math.ceil(H/STEP),tones=new Uint8Array(gw*gh),gids=new Uint16Array(gw*gh);
 if(!outline){
  for(let gy=0;gy<gh;gy++)for(let gx=0;gx<gw;gx++){
   const x=Math.min(W-1,gx*STEP+1),y=Math.min(H-1,gy*STEP+1),id=ids[y*W+x];
   if(id){const i=gy*gw+gx;gids[i]=faces[id-1].group.id;tones[i]=Math.round(irradiance(x,y,id)*255);}
  }
 }
 function toneAt(x,y,id){
  const group=faces[id-1].group.id,ix=Math.floor(x/STEP),iy=Math.floor(y/STEP),i=iy*gw+ix;
  if(gids[i]===group)return tones[i]/255;
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[-1,1],[1,-1]]){
   const xx=ix+dx,yy=iy+dy;if(xx<0||xx>=gw||yy<0||yy>=gh)continue;
   const j=yy*gw+xx;if(gids[j]===group)return tones[j]/255;
  }
  return irradiance(Math.floor(x),Math.floor(y),id);
 }
 const px=options.scale||1;c.save();c.setTransform(px,0,0,px,0,0);c.fillStyle=PAPER;c.fillRect(0,0,W,H);c.strokeStyle=ink;c.fillStyle=ink;c.lineCap='round';c.lineJoin='round';
 if(pathStudy){c.beginPath();c.rect(134,78,932,744);c.clip();}
 if(!outline){
  // Actual light projection gives the shadow's outer shape. A separate
  // compact contact zone around each ground-facing surface darkens the
  // junction, making it visibly load-bearing.
  const cast=s.rocks.map(o=>hull(o.verts.map(p=>project(shadowWorld(p))))),
    feet=s.rocks.filter(o=>o.z<.001).map(o=>hull(o.verts.filter(p=>p[2]<o.z+(o.groupStone?o.height*.20:.025)).map(p=>project(o.groupStone?[p[0],p[1],0]:p)))).filter(p=>p.length>=3);
  const raw=bounds(cast.concat(feet).flat()),box=[raw[0]-18,raw[1]-13,raw[2]+18,raw[3]+13],
    castBounds=cast.map(a=>({a,b:bounds(a)})),footBounds=feet.map(a=>({a,b:bounds(a)})),
    near=(x,y,b,d)=>x>=b[0]-d&&x<=b[2]+d&&y>=b[1]-d&&y<=b[3]+d,
    shadowValue=(x,y)=>{
     let v=0;const p=[x,y],edgeNoise=noise(x*.05,y*.07,seed);
     for(const {a,b} of castBounds){if(!near(x,y,b,14))continue;const d=distEdge(p,a);if(inPoly(p,a))v=Math.max(v,.16+clamp(d/32)*(s.subject==='cluster'?.38:.29)+edgeNoise*.09);
       else if(d<13)v=Math.max(v,.15*(1-d/13)+edgeNoise*.07);}
     for(const {a,b} of footBounds){const fall=s.subject==='cluster'?35:28;if(!near(x,y,b,fall))continue;const d=distEdge(p,a);if(inPoly(p,a))v=Math.max(v,.99);else if(d<fall)v=Math.max(v,.99*Math.pow(1-d/fall,1.45));}
     return clamp(v);
    };
  // Cache the continuous ground tone at pen-tip resolution rather than
  // repeating expensive polygon tests during every crossing hatch pass.
  const gs=3,sw=Math.ceil((box[2]-box[0])/gs)+1,sh=Math.ceil((box[3]-box[1])/gs)+1,shadowMap=new Uint8Array(sw*sh);
  for(let j=0;j<sh;j++)for(let i=0;i<sw;i++)shadowMap[j*sw+i]=Math.round(255*shadowValue(box[0]+i*gs,box[1]+j*gs));
  const shadow=(x,y)=>{const i=Math.round((x-box[0])/gs),j=Math.round((y-box[1])/gs);return i<0||j<0||i>=sw||j>=sh?0:shadowMap[j*sw+i]/255;};
  hatch(c,box,shadow,r,{angle:-16,gap:detail?5.0:7.0,width:s.subject==='cluster'?1.65:1.95,threshold:s.subject==='cluster'?.30:.25,min:3,step:2.5,short:s.subject==='cluster',flow:s.subject==='cluster'});
  hatch(c,box,shadow,r,{angle:31,gap:detail?4.7:7.2,width:1.9,threshold:.52,min:3,step:2.5,short:s.subject==='cluster',flow:s.subject==='cluster'});
  hatch(c,box,shadow,r,{angle:-37,gap:detail?3.6:5.4,width:1.8,threshold:.74,min:2.5,step:2.5});
  hatch(c,box,shadow,r,{angle:78,gap:detail?3.9:5.8,width:1.7,threshold:.90,min:2.5,step:2.5});
 }
 // White paper on visible stone surfaces occludes the ink on the ground.
 c.fillStyle=PAPER;
 for(let y=0;y<H;y++){let run=-1;for(let x=0;x<=W;x++){const here=x<W&&ids[y*W+x]>0;if(here&&run<0)run=x;else if(!here&&run>=0){c.fillRect(run,y,x-run,1);run=-1;}}}
 c.fillStyle=ink;
 for(const g of groups){
  if(outline||g.pixels<10)continue;
  const gr=rng(g.seed),test=(x,y)=>{
   const id=lookup(x,y);if(!id||faces[id-1].group!==g)return -1;
   return toneAt(x,y,id);
  };
  // Light and midtone are intentionally almost all one-directional
  // marks. The second family is reserved for real shade and occlusion, and
  // tight third-pass strokes only for the deepest darks.
  const cluster=g.rock.groupStone,gap=cluster?(detail?4.0:5.4):detail?4.15:6.5,
   gangle=cluster?g.angle+18*g.normal[0]+rnd(gr,-12,12):g.angle;
  if(cluster){
   // Layer shorter, irregularly lifted marks along the stone's plane.
   // Broad highlights are left as paper; dark recesses acquire genuinely
   // crossing marks rather than a screen-wide black diagonal pattern.
   hatch(c,g.box,test,gr,{angle:gangle,gap:gap*1.65,width:1.05,threshold:.065,min:5,flow:true});
   hatch(c,g.box,test,gr,{angle:gangle+rnd(gr,-9,9),gap:gap*.92,width:detail?1.55:1.7,threshold:.25,min:4,flow:true});
   hatch(c,g.box,test,gr,{angle:gangle+69+rnd(gr,-13,13),gap:detail?4.6:6.0,width:1.6,threshold:.50,min:4,flow:true});
   hatch(c,g.box,test,gr,{angle:gangle-35+rnd(gr,-9,9),gap:detail?3.5:4.7,width:1.85,threshold:.73,min:3,flow:true});
   hatch(c,g.box,test,gr,{angle:gangle+12,gap:detail?2.6:3.3,width:2.2,threshold:.90,min:2.5,flow:true});
  }else{
  hatch(c,g.box,test,gr,{angle:gangle,gap,width:g.rock.groupStone?(detail?1.82:1.95):detail?1.92:2.25,threshold:.202,min:3.4});
  hatch(c,g.box,test,gr,{angle:gangle+69+rnd(gr,-7,7),gap:detail?5.0:7.0,width:2.1,threshold:g.rock.groupStone?.668:.708,min:3.2});
  hatch(c,g.box,test,gr,{angle:gangle-30+rnd(gr,-6,6),gap:detail?3.6:5.4,width:2.2,threshold:.86,min:2.8});
  hatch(c,g.box,test,gr,{angle:gangle+9,gap:detail?2.5:4.0,width:2.4,threshold:.94,min:2.2});
  }
  if(cluster){
   // A pen lifts off the page between small groups. Place these extra
   // accents only in partial shade, especially at local recesses. This
   // preserves paper-white highlights and avoids an even mesh of lines.
   const pr=rng(g.seed^0x57c4ae),attempts=Math.ceil(g.pixels/(detail?245:480));
   for(let i=0;i<attempts;i++){
    const x=rnd(pr,g.box[0],g.box[2]),y=rnd(pr,g.box[1],g.box[3]),t=test(x,y);
    if(t<.12||t>.86||pr()>t*.82+.08)continue;
    const theta=(gangle+noise(x*.012,y*.012,g.seed)*27+rnd(pr,-13,13)+(t>.48&&pr()<.45?64:0))*Math.PI/180;
    const sameRock=(x,y)=>{const id=lookup(x,y);return id&&faces[id-1].rock===g.rock?toneAt(x,y,id):-1;};
    const u=[Math.cos(theta),Math.sin(theta)],v=[-u[1],u[0]],count=Math.floor(rnd(pr,3,7));
    for(let j=0;j<count;j++){
     const skew=(j-(count-1)/2)*rnd(pr,3.3,5.1),slide=rnd(pr,-6,6),
       a=[x+v[0]*skew+u[0]*slide,y+v[1]*skew+u[1]*slide],
       l=rnd(pr,4,t>.55?28:18),b=[a[0]+u[0]*l,a[1]+u[1]*l];
     if([0,.25,.5,.75,1].every(k=>sameRock(mix(a[0],b[0],k),mix(a[1],b[1],k))>Math.max(.075,t-.22)))
       pen(c,a,b,pr,rnd(pr,.75,1.45)*(t>.6?1.15:1),.7);
    }
   }
  }
  // Small grouped pen marks, chiefly near the light/shadow boundary and on
  // weathered highlights. The surrounding unmarked paper is deliberate.
  const count=Math.min(210,Math.floor(g.pixels/(detail?740:1680)));
  for(let i=0;i<count;i++){
   let x=rnd(gr,g.box[0],g.box[2]),y=rnd(gr,g.box[1],g.box[3]),t=test(x,y);
   if(t<0||t>.66||t<.09&&noise(x*.025,y*.032,g.seed)<-.12)continue;
   const a=(gangle+rnd(gr,-39,39))*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a);
   const n=Math.floor(rnd(gr,2,7));
   for(let k=0;k<n;k++){
    const l=rnd(gr,.8,5.8),xx=x+dx*l,yy=y+dy*l;
    if(test(x,y)>=0&&test(xx,yy)>=0)pen(c,[x,y],[xx,yy],gr,rnd(gr,1.2,2.0),.45);
    x+=dx*rnd(gr,4,9)+rnd(gr,-2,2);y+=dy*rnd(gr,4,9)+rnd(gr,-2,2);
   }
  }
  // Tiny fan-shaped edge strokes describe surface texture, rather than
  // peppering the white planes with equally random dots.
  for(let i=0;i<Math.min(45,g.pixels/(detail?2300:4700));i++){
   const x=rnd(gr,g.box[0],g.box[2]),y=rnd(gr,g.box[1],g.box[3]),t=test(x,y);
   if(t<.075||t>.30)continue;
   const a=(gangle+rnd(gr,-14,14))*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a);
   for(let j=0;j<Math.floor(rnd(gr,2,6));j++){
    const sx=x-j*dy*4.2,sy=y+j*dx*4.2,l=rnd(gr,4,21),xx=sx+l*dx,yy=sy+l*dy;
    if(test(sx,sy)>=0&&test(xx,yy)>=0&&test((sx+xx)/2,(sy+yy)/2)>=0)pen(c,[sx,sy],[xx,yy],gr,1.7,.8);
   }
  }
  // Broken cleavage lines on select broad planes. Deliberately asymmetric,
  // with small branches and a taper, not a polygonal cage.
  if(g.pixels>11000){
   const n=Math.min(g.rock.type===0||g.rock.groupSoft?2:3,Math.ceil(g.pixels/(g.rock.type===0||g.rock.groupSoft?85000:59000)));
   for(let i=0;i<n;i++){
    const angle=rnd(gr,-1.9,1.9),l=Math.min(130,Math.sqrt(g.pixels)*rnd(gr,.25,.43));
    let x,y;for(let attempt=0;attempt<10;attempt++){x=rnd(gr,g.box[0],g.box[2]);y=rnd(gr,g.box[1],g.box[3]);if(test(x,y)>=0&&test(x,y)<.52)break;}
    if(test(x,y)<0||test(x,y)>.52)continue;
    for(let j=0;j<7;j++){
     const a=angle+rnd(gr,-.85,.85),d=l*rnd(gr,.07,.23),xx=x+Math.cos(a)*d,yy=y+Math.sin(a)*d;
     if(test(x,y)>=0&&test(xx,yy)>=0&&test((x+xx)/2,(y+yy)/2)>=0&&gr()>.16){
      wire(c,[x,y],[xx,yy],gr,rnd(gr,1.15,2.1)*(1-j*.065),1);
      if(j===2||j===4&&g.rock.type!==0){const bx=x+Math.cos(a+1.3)*d*.7,by=y+Math.sin(a+1.3)*d*.7;if(test(bx,by)>=0)wire(c,[x,y],[bx,by],gr,1.15,.8);}
      // A few tiny nib strokes on the lower lip of a fissure suggest depth.
      if(g.rock.type!==0&&j<4&&gr()<.6)for(let k=0;k<3;k++){
       const q=rnd(gr,.10,.85),sx=mix(x,xx,q),sy=mix(y,yy,q),len=rnd(gr,2.4,8.0),ex=sx+Math.cos(a+.9)*len,ey=sy+Math.sin(a+.9)*len;
       if(test(ex,ey)>=0)wire(c,[sx,sy],[ex,ey],gr,rnd(gr,.85,1.3),.5);
      }
     }
     x=xx;y=yy;
    }
   }
  }
 }
 // Trace broken geological seams on the visible surfaces. Their planes are
 // defined in world space and curl over a stone's silhouette and ledges,
 // rather than being arbitrary pencil lines drawn across the screen.
 if(!outline){
  const FS=5,fw=Math.floor(W/FS),fh=Math.floor(H/FS),count=fw*fh;
  const rid=new Uint16Array(count),fields=[new Float32Array(count),new Float32Array(count),new Float32Array(count),new Float32Array(count)],gates=fields.map(()=>new Float32Array(count)),lightness=new Float32Array(count);
  const rockIndex=new Map(s.rocks.map((o,i)=>[o,i+1]));
  for(let gy=0;gy<fh;gy++)for(let gx=0;gx<fw;gx++){
   const x=gx*FS,y=gy*FS,id=ids[y*W+x];if(!id)continue;
   const o=faces[id-1].rock,p=pointAt(x,y,zbuf[y*W+x]),i=gy*fw+gx,px=(p[0]-o.x)/o.scale,py=(p[1]-o.y)/o.scale,pz=(p[2]-o.z)/o.scale;
   rid[i]=rockIndex.get(o);lightness[i]=toneAt(x,y,id);
   for(let fi=0;fi<o.faults.length;fi++){
    const f=o.faults[fi];fields[fi][i]=faultField(f,px,py,pz);gates[fi][i]=faultGate(f,px,py,pz);
   }
  }
  const fr=rng(seed^0x675fef);
  for(let gy=0;gy<fh-1;gy++)for(let gx=0;gx<fw-1;gx++){
   const i=gy*fw+gx,k=rid[i];if(!k||rid[i+1]!==k||rid[i+fw]!==k||rid[i+fw+1]!==k)continue;
   const o=s.rocks[k-1],isRound=o.type===0||o.groupSoft,indices=[i,i+1,i+fw+1,i+fw],points=[[gx*FS,gy*FS],[(gx+1)*FS,gy*FS],[(gx+1)*FS,(gy+1)*FS],[gx*FS,(gy+1)*FS]];
   for(let fi=0;fi<o.faults.length;fi++){
    const f=o.faults[fi],gate=(gates[fi][i]+gates[fi][i+fw+1])*.5,shade=(lightness[i]+lightness[i+fw+1])*.5;
    if(gate<(isRound?.22:-.16)||shade>(isRound?.47:.70)||fr()<(isRound?.42:.12))continue;
    const xs=[];
    for(let j=0;j<4;j++){
     const q=(j+1)%4,a=fields[fi][indices[j]],b=fields[fi][indices[q]];
     if((a<=0)!==(b<=0)){const t=a/(a-b);xs.push([mix(points[j][0],points[q][0],t),mix(points[j][1],points[q][1],t)]);}
    }
    if(xs.length>=2){
     const a=xs[0],b=xs[1],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d<1)continue;
     const w=(isRound?1.05:1.4+shade*.65)*rnd(fr,.72,1.4);
     // A few geological seam sections lift off the paper as a dotted mark,
     // but the darker lip is more substantial in the fractured rock.
     if(fr()<.24){const t=rnd(fr,.37,.77);pen(c,a,[mix(a[0],b[0],t),mix(a[1],b[1],t)],fr,w,.35);}
     else wire(c,a,b,fr,w,.35);
    }
   }
  }
 }
 // Trace the actually visible silhouette of each solid from the depth buffer.
 // Unlike the sub-face edges, this is continuous even over a worn rounded
 // shoulder or where a nearer stone obscures a distant one.
 const CS=2,CW=Math.ceil(W/CS),CH=Math.ceil(H/CS),stride=CW+1,mask=new Uint16Array(CW*CH);
 const rockIds=new Map(s.rocks.map((o,i)=>[o,i+1]));
 for(let gy=0;gy<CH;gy++)for(let gx=0;gx<CW;gx++){
  const id=ids[Math.min(H-1,gy*CS+1)*W+Math.min(W-1,gx*CS+1)];
  if(id)mask[gy*CW+gx]=rockIds.get(faces[id-1].rock);
 }
 const contours=s.rocks.map(()=>new Map());
 function mark(map,a,b){if(!map.has(a))map.set(a,[]);map.get(a).push(b);}
 for(let y=0;y<CH;y++)for(let x=0;x<CW;x++){
  const i=y*CW+x,id=mask[i];if(!id)continue;
  const map=contours[id-1],a=y*stride+x,b=a+1,d=a+stride,e=d+1;
  if(y===0||mask[i-CW]!==id)mark(map,a,b);
  if(x===CW-1||mask[i+1]!==id)mark(map,b,e);
  if(y===CH-1||mask[i+CW]!==id)mark(map,e,d);
  if(x===0||mask[i-1]!==id)mark(map,d,a);
 }
 function simplifyLine(points,eps){
  if(points.length<3)return points;
  const a=points[0],b=points[points.length-1],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;
  let far=eps*eps,idx=0;
  for(let i=1;i<points.length-1;i++){
   const p=points[i],t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(l||1)),d=(p[0]-a[0]-t*dx)**2+(p[1]-a[1]-t*dy)**2;
   if(d>far){far=d;idx=i;}
  }
  if(!idx)return[a,b];
  return simplifyLine(points.slice(0,idx+1),eps).slice(0,-1).concat(simplifyLine(points.slice(idx),eps));
 }
 for(let ri=0;ri<contours.length;ri++){
  const map=contours[ri],o=s.rocks[ri],cr=rng(o.seed^0xbabae);
  while(map.size){
   const start=map.keys().next().value;let k=start,seq=[start],guard=0;
   while(map.has(k)&&guard++<CW*CH){
    const a=map.get(k),next=a.pop();if(!a.length)map.delete(k);seq.push(next);k=next;if(k===start)break;
   }
   if(seq.length<6)continue;
   const points=seq.map(k=>[(k%stride)*CS,Math.floor(k/stride)*CS]);
   // Split the closed loop before simplification; preserve the natural turns
   // along a silhouette rather than the stair steps of the raster grid.
   let mid=Math.floor(points.length/2);
   const tolerance=o.type===0||o.groupSoft?1.7:2.5;let reduced=simplifyLine(points.slice(0,mid+1),tolerance).slice(0,-1).concat(simplifyLine(points.slice(mid),tolerance));
   if((o.type===0||o.groupSoft)&&reduced.length>4){const closed=reduced.slice(0,-1),smooth=[];for(let j=0;j<closed.length;j++){const a=closed[j],b=closed[(j+1)%closed.length];smooth.push([mix(a[0],b[0],.19),mix(a[1],b[1],.19)],[mix(a[0],b[0],.81),mix(a[1],b[1],.81)]);}reduced=smooth.concat([smooth[0]]);}
   for(let i=0;i<reduced.length-1;i++){
    const a=reduced[i],b=reduced[i+1],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);if(d<2)continue;
    const l=d<14?1:Math.ceil(d/rnd(cr,16,36));
    for(let j=0;j<l;j++){
     const t=j/l,end=(j+1)/l,x=a[0]+dx*(t+end)/2,y=a[1]+dy*(t+end)/2;
     const ix=x-dy/d*3,iy=y+dx/d*3,one=lookup(ix,iy);
     const alt=lookup(x+dy/d*3,y-dx/d*3),id=one&&faces[one-1].rock===o?one:alt&&faces[alt-1].rock===o?alt:0;
     const tx=id===one?ix:x+dy/d*3,ty=id===one?iy:y-dx/d*3;
     let shade=outline?.35:id?toneAt(tx,ty,id):.45;
     const weight=(outline?2.15:o.groupStone?1.18+2.55*Math.pow(shade,.75):2.05+1.70*shade)*rnd(cr,.86,1.14);
     wire(c,[a[0]+dx*t,a[1]+dy*t],[a[0]+dx*end,a[1]+dy*end],cr,weight,.38);
    }
   }
  }
 }
 // Unique edges: strong outlines, subtle discontinuous ridges. Visibility is
 // checked on both sides of each segment to suppress hidden edges.
 const edges=new Map(),key=p=>p.map(v=>v.toFixed(5)).join(',');
 for(const f of faces)if(visible[f.id]>2&&f.rock.type!==0&&!f.rock.groupSoft)for(let i=0;i<f.p.length;i++){
  const j=(i+1)%f.p.length,pa=f.p[i],pb=f.p[j],k=[key(pa),key(pb)].sort().join('|');
  if(!edges.has(k))edges.set(k,{a:f.screen[i],b:f.screen[j],f:[]});edges.get(k).f.push(f);
 }
 for(const e of edges.values()){
  const [a,b]=[e.a,e.b],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<4)continue;
  const ar=rng((seed^Math.floor(a[0]*127+a[1]*512))>>>0),dx=(b[0]-a[0])/d,dy=(b[1]-a[1])/d,adj=e.f.map(f=>f.id),sil=e.f.length===1,norm=e.f.length===2?dot(e.f[0].normal,e.f[1].normal):0;
  if(!outline&&!sil&&norm>.94&&ar()<.88)continue;
  const thick=sil?(outline?2.6:rnd(ar,2.3,3.4)):outline?1.55:mix(1.05,2.2,1-norm);
  for(let k=0;k<d;){
   const end=Math.min(d,k+rnd(ar,8,18)),start=k,mid=(start+end)/2,x=a[0]+dx*mid,y=a[1]+dy*mid,one=lookup(x-dy*2,y+dx*2),two=lookup(x+dy*2,y-dx*2);
   k=end;
   const own=id=>id>0&&faces[id-1]?.rock===e.f[0].rock;
   if(!adj.includes(one)&&!adj.includes(two))continue;
   // An apparent boundary between two plates on the same stone should be
   // treated as a light ridge, not as an outside silhouette.
   const outer=(one===0||two===0||!own(one)||!own(two));
   if(outer)continue; // already drawn by the silhouette trace
   const n1=faces[one-1],n2=faces[two-1],alignment=dot(n1.parentNormal,n2.parentNormal);
   if(n1.parent===n2.parent||alignment>.91)continue;
   if(!outline){
    const rounded=e.f[0].rock.type===0;
    const diff=Math.abs(toneAt(x-dy*2,y+dx*2,one)-toneAt(x+dy*2,y-dx*2,two));
    if(rounded||alignment>.83&&ar()<.82||diff<.11&&ar()<.72)continue;
   }
   wire(c,[a[0]+dx*start,a[1]+dy*start],[a[0]+dx*end,a[1]+dy*end],ar,Math.min(thick,1.8),.8);
  }
 }
 c.restore();if(pathStudy){c.save();c.setTransform(px,0,0,px,0,0);c.strokeStyle=ink;c.lineCap='round';const pr=rng(seed^0xf33a);const p=[[134,78],[1066,78],[1066,822],[134,822]];for(let i=0;i<4;i++)wire(c,p[i],p[(i+1)%4],pr,2.3,.9);c.restore();}
 return {title:s.subject==='single'?s.rocks[0].name:s.subject==='pair'?'Two stones':s.subject==='cluster'?'Boulder group':s.subject==='pile'?'Boulder pile':s.subject==='path'?'Rocky path':'Rock formation',light:s.flip?'Upper right':'Upper left',count:s.rocks.length,flip:s.flip,pitch:Math.asin(cy),
  // Which stone is at a pixel, and how level it is there. The cat uses this to find a perch.
  surface:(x,y)=>{const id=lookup(x,y);return id?{stone:faces[id-1].rock.seed,up:faces[id-1].normal[2]}:null;}};
}
// Trace the edges of any raster mask as pen lines. The trees and the cat use this.
function contours(c,inside,cols,rows,cell,r,width,eps=2,holes=false){
 const next=new Map(),stride=cols+1,put=(a,b)=>{if(!next.has(a))next.set(a,[]);next.get(a).push(b);};
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(inside(x,y)){
  const a=y*stride+x,b=a+1,d=a+stride,e=d+1;
  if(!inside(x,y-1))put(a,b);if(!inside(x+1,y))put(b,e);if(!inside(x,y+1))put(e,d);if(!inside(x-1,y))put(d,a);
 }
 const simplify=pts=>{
  if(pts.length<3)return pts;
  const a=pts[0],b=pts[pts.length-1],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy||1;let far=eps*eps,k=0;
  for(let i=1;i<pts.length-1;i++){const p=pts[i],t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l),d=(p[0]-a[0]-t*dx)**2+(p[1]-a[1]-t*dy)**2;if(d>far){far=d;k=i;}}
  return k?simplify(pts.slice(0,k+1)).slice(0,-1).concat(simplify(pts.slice(k))):[a,b];
 };
 while(next.size){
  const start=next.keys().next().value,seq=[start];let k=start;
  while(next.has(k)){const q=next.get(k),n=q.pop();if(!q.length)next.delete(k);seq.push(n);k=n;if(k===start)break;}
  if(seq.length<14)continue;
  const pts=seq.map(k=>[(k%stride)*cell,Math.floor(k/stride)*cell]);
  if(!holes){let area=0;for(let i=1;i<pts.length;i++)area+=pts[i-1][0]*pts[i][1]-pts[i][0]*pts[i-1][1];if(area<0)continue;}
  const mid=pts.length>>1,line=simplify(pts.slice(0,mid+1)).slice(0,-1).concat(simplify(pts.slice(mid)));
  // Round the corners so the line reads as a drawn curve.
  const loop=line.slice(0,-1),n=loop.length,m=loop.map((p,i)=>{const q=loop[(i+1)%n];return [(p[0]+q[0])/2,(p[1]+q[1])/2];});
  for(let i=0;i<n;i++){
   const a=m[(i+n-1)%n],b=loop[i],d=m[i];c.lineWidth=(typeof width==='function'?width(b[0],b[1]):width)*rnd(r,.85,1.15);
   c.beginPath();c.moveTo(a[0],a[1]);c.quadraticCurveTo(b[0],b[1],d[0],d[1]);c.stroke();
  }
 }
}
const ink={pen,wire,hatch,contours,noise,rng,rnd,clamp,mix,unit,dot,inPoly,PAPER,INK};
const api={render,scene,rng,W,H,ink};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.InkStones=api;
})(typeof globalThis!=='undefined'?globalThis:this);
