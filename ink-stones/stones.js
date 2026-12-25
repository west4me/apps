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
 const rings=typeIndex===0?[10,10,7]:[Math.floor(t.cuts*.48),Math.floor(t.cuts*.34),Math.max(3,Math.floor(t.cuts*.25))];
 for(let j=0;j<rings.length;j++){
  const phase=rnd(rr,0,TAU),n=rings[j];
  for(let i=0;i<n;i++){
   const a=phase+(i+rnd(rr,-.25,.25))/n*TAU,z=j===0?rnd(rr,-.31,.25):j===1?rnd(rr,.37,.90):rnd(rr,-.75,-.3);
   const f=Math.sqrt(1-z*z),normal=[Math.cos(a)*f,Math.sin(a)*f,z];
   faces=clipSolid(faces,normal,rnd(rr,.76,1.05)+(typeIndex===0?.015:0));
  }
 }
 // Uneven small corner breaks instead of a regular polyhedron.
 for(let i=0;i<t.chip;i++){
  const n=randomNormal(rr,-.5,1),verts=faces.flat(),d=Math.max(...verts.map(v=>dot(v,n)))-rnd(rr,.045,.17);
  if(d>.34)faces=clipSolid(faces,n,d);
 }
 const sx=scale*rnd(rr,...t.width)/2,sy=scale*rnd(rr,...t.depth)/2,sz=scale*rnd(rr,...t.height)/1.65,co=Math.cos(yaw),si=Math.sin(yaw);
 const tr=([x,y,z])=>[(x*co-y*si)*sx,(x*si+y*co)*sy,z*sz];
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
function scene(seed,subject='single'){
 const r=rng(seed),flip=r()<.5,light=unit([flip?.68:-.68,-.21,1.15]),valid=['single','pair','cluster','pile','formation','mix'];
 subject=valid.includes(subject)?subject:'single';
 if(subject==='mix')subject=['single','single','pair','cluster','pile','formation'][Math.floor(r()*6)];
 const rocks=[],addRock=(x,y,scale,type,z=0)=>{const o=buildRock(r,type===undefined?Math.floor(r()*TYPES.length):type,scale);rocks.push(place(o,x,y,z));return o;};
 if(subject==='single')addRock(0,0,1,Math.floor(r()*TYPES.length));
 else if(subject==='pair'){
  const a=addRock(-.63,.12,1,Math.floor(r()*4)),b=buildRock(r,Math.floor(r()*4),rnd(r,.52,.79));place(b,a.x+a.width*.44+b.width*.43,-.12,0);rocks.push(b);
 }else if(subject==='cluster'){
  addRock(-.55,.36,1,Math.floor(r()*3));addRock(.76,.12,rnd(r,.68,.87),Math.floor(r()*4));addRock(-.2,-.65,rnd(r,.53,.74),Math.floor(r()*4));
  if(r()<.65)addRock(.48,-.8,.27,1);
 }else if(subject==='pile'){
  addRock(-.86,.2,.9,Math.floor(r()*3));addRock(.77,.29,.89,Math.floor(r()*3));addRock(-.17,-.55,.72,Math.floor(r()*3));addRock(.2,.91,.65,Math.floor(r()*3));
  const upper=buildRock(r,Math.floor(r()*3),rnd(r,.67,.84)),ux=rnd(r,-.30,.24),uy=rnd(r,.12,.34);
  let support=-Infinity;for(const dx of [-.21,0,.21])for(const dy of [-.19,0,.19])for(const o of rocks)support=Math.max(support,surfaceHeight(o,ux+dx,uy+dy));
  // Slightly nest the resting solid into its supports; it cannot hang in space.
  place(upper,ux,uy,Math.max(0,support-upper.height*.22));rocks.push(upper);
  addRock(.88,-.58,.44,Math.floor(r()*3));addRock(-1.16,-.47,.32,0);addRock(.34,-1.02,.22,1);
 }else{
  // Weathered ledges and layered slabs, each firmly supported by the one beneath.
  const base=addRock(-.35,.19,1.15,3),b=addRock(.83,-.05,.9,3),lower=addRock(-.63,-.65,.67,2);
  const shelf=buildRock(r,3,rnd(r,.80,.98)),sx=-.37,sy=rnd(r,.1,.43),top=Math.max(surfaceHeight(base,sx,sy),surfaceHeight(base,sx+.25,sy),0);
  rocks.push(place(shelf,sx,sy,Math.max(0,top-shelf.height*.20)));
  const cap=buildRock(r,2,.73),cx=-.46,cy=.25,z=Math.max(surfaceHeight(shelf,cx,cy),0);
  rocks.push(place(cap,cx,cy,Math.max(0,z-cap.height*.2)));addRock(.74,-.73,.33,3);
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
// Draw rows of variable-length hand spaced marks through arbitrary visible tonal regions.
function hatch(c,box,test,r,opt){
 const [x,y,x2,y2]=box,a=opt.angle*Math.PI/180,u=[Math.cos(a),Math.sin(a)],v=[-u[1],u[0]],ps=[[x,y],[x2,y],[x2,y2],[x,y2]],
  us=ps.map(p=>dot(p,u)),vs=ps.map(p=>dot(p,v)),lo=Math.min(...us),hi=Math.max(...us),v0=Math.min(...vs),v1=Math.max(...vs);
 for(let t=v0+rnd(r,0,opt.gap);t<v1;t+=opt.gap*rnd(r,.72,1.27)){
  const tt=t+rnd(r,-.45,.45),threshold=opt.threshold+rnd(r,-.025,.025);let start=null;const step=opt.step||2.3;
  for(let q=lo;q<=hi+step;q+=step){
   const px=q*u[0]+tt*v[0],py=q*u[1]+tt*v[1],ok=q<=hi&&test(px,py)>=threshold;
   if(ok){if(start===null)start=q;}
   else if(start!==null){const n=q-step-start;
    if(n>=opt.min&&r()>(n<8?.22:.02)){
     let a=start+rnd(r,.25,Math.min(3,n*.22)),b=q-step-rnd(r,.3,Math.min(3,n*.22));
     if(b>a){
      // Occasionally lift the pen and resume on a long stroke.
      const p=k=>[k*u[0]+tt*v[0],k*u[1]+tt*v[1]];
      if(b-a>50&&r()<.18){let k=mix(a,b,rnd(r,.3,.7));wire(c,p(a),p(k-1),r,opt.width,1.2);wire(c,p(k+2+rnd(r,0,3)),p(b),r,opt.width,1.2);}
      else wire(c,p(a),p(b),r,opt.width,rnd(r,.35,1.5));
     }
    }
    start=null;
   }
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
// Erode the original planes into irregular rock faces without losing the solid.
// Adjacent faces share the same chipped edge samples, so the mesh stays closed.
// Large faces are sometimes divided into a few uneven surface plates, with
// small recesses along the joints, rather than a uniform triangle grid.
function weatheredMesh(rock){
 const edgeCache=new Map(),key=p=>p.map(v=>v.toFixed(5)).join(','),r=rng(rock.seed^0xc3d2e1);
 function edge(a,b){
  const ka=key(a),kb=key(b),forward=ka<kb,k=forward?ka+'|'+kb:kb+'|'+ka;
  if(!edgeCache.has(k)){
   const p=forward?a:b,q=forward?b:a,d=len(sub(p,q)),out=[p];
   if(d>rock.scale*.20){
    const count=d>rock.scale*.65?3:d>rock.scale*.35?2:1;
    for(let i=1;i<=count;i++){
     const f=i/(count+1),m=add(p,mul(sub(q,p),f)),direction=unit(sub(m,rock.c));
     const offset=rnd(r,-rock.rough,rock.rough)*rock.scale*.22;
     const point=add(m,mul(direction,offset));
     // The cut underside is a genuine support surface.
     if(Math.abs(p[2]-rock.z)<.001&&Math.abs(q[2]-rock.z)<.001)point[2]=rock.z;
     out.push(point);
    }
   }
   out.push(q);edgeCache.set(k,out);
  }
  const result=edgeCache.get(k);return forward?result:result.slice().reverse();
 }
 const area2=poly=>Math.abs(poly.reduce((a,p,i)=>a+p[0]*poly[(i+1)%poly.length][1]-p[1]*poly[(i+1)%poly.length][0],0))*.5;
 const clip2=(poly,n,d)=>{const out=[];for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],da=a[0]*n[0]+a[1]*n[1]-d,db=b[0]*n[0]+b[1]*n[1]-d;
   if(da<=1e-9)out.push(a);
   if((da>1e-9)!==(db>1e-9)){const t=da/(da-db);out.push([mix(a[0],b[0],t),mix(a[1],b[1],t)]);}
  }return out;};
 const result=[];
 for(let fi=0;fi<rock.faces.length;fi++){
  const original=rock.faces[fi],normal=rock.planes[fi].n;
  const perimeter=[];for(let i=0;i<original.length;i++)perimeter.push(...edge(original[i],original[(i+1)%original.length]).slice(0,-1));
  if(normal[2]<-.9){result.push({p:perimeter,n:normal,kind:0});continue;}
  const origin=original[0],u=unit(sub(original[1],origin)),v=unit(cross(normal,u)),
   coords=perimeter.map(p=>{const d=sub(p,origin);return[dot(d,u),dot(d,v),dot(d,normal)];}),poly=coords.map(p=>p.slice(0,2)),area=area2(poly);
  if(area<rock.scale*rock.scale*.13||r()<.27){result.push({p:perimeter,n:normal,kind:0});continue;}
  // Deliberately use a few unequal plates and retain the larger natural plane.
  const bb=bounds(poly),sites=[],count=area>rock.scale*rock.scale*.48?Math.floor(rnd(r,3,5)):2;
  for(let i=0;i<100&&sites.length<count;i++){
   const p=[rnd(r,bb[0],bb[2]),rnd(r,bb[1],bb[3])];
   if(inPoly(p,poly)&&!sites.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<rock.scale*.12))sites.push(p);
  }
  if(sites.length<2){result.push({p:perimeter,n:normal,kind:0});continue;}
  const amp=rock.scale*(rock.type===0?.047:.085),seed=rock.seed^Math.imul(fi+1,0x4b1a);
  const convert=p=>{
   let distance=Infinity,z=0;for(let i=0;i<coords.length;i++){
    const a=coords[i],b=coords[(i+1)%coords.length],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)),d=Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t);
    if(d<distance){distance=d;z=mix(a[2],b[2],t);}
   }
   const f=clamp(distance/(rock.scale*.14));z*=1-f;
   z+=(noise(p[0]/rock.scale*4,p[1]/rock.scale*4,seed)*amp+noise(p[0]/rock.scale*10,p[1]/rock.scale*10,seed^771)*amp*.27)*f;
   return add(origin,add(mul(u,p[0]),add(mul(v,p[1]),mul(normal,z))));
  };
  for(let i=0;i<sites.length;i++){
   let cell=poly;const p=sites[i];for(let j=0;j<sites.length;j++)if(j!==i&&cell.length){const q=sites[j],n=[q[0]-p[0],q[1]-p[1]],d=(q[0]*q[0]+q[1]*q[1]-p[0]*p[0]-p[1]*p[1])*.5;cell=clip2(cell,n,d);}
   if(cell.length<3||area2(cell)<.00001)continue;
   const points=cell.map(convert);let n=normalOf(points,rock.c);if(dot(n,normal)<0)n=mul(n,-1);
   // Smooth the tiny differences on worn stones, retain sharp cleavage on slate.
   n=unit(add(mul(normal,rock.type===0?.55:.3),mul(n,rock.type===0?.45:.7)));
   result.push({p:points,n,kind:1});
  }
 }
 return result;
}
function traceRay(p,light,rock){
 // Ray against convex clipping planes, used for local shadowing between separate rocks.
 let lo=.025,hi=12;
 for(const plane of rock.planes){let a=dot(plane.n,light),b=plane.d-dot(plane.n,p);
  if(Math.abs(a)<1e-7){if(b<0)return false;continue;}
  const t=b/a;if(a>0)hi=Math.min(hi,t);else lo=Math.max(lo,t);
  if(hi<lo)return false;
 }return hi>=lo&&hi>.03;
}
function render(c,seed,options={}){
 const s=scene(seed,options.subject),detail=options.detail==='detailed',outline=!!options.outline,ink=INK[options.color]||INK.black,r=rng((seed^0x8ab3f1)>>>0);
 const shadowWorld=p=>[p[0]-s.light[0]*p[2]/s.light[2],p[1]-s.light[1]*p[2]/s.light[2],0];
 const all=s.rocks.flatMap(o=>o.verts.map(project0).concat(outline?[]:o.verts.map(p=>project0(shadowWorld(p))))),b=bounds(all),sc=Math.min(986/(b[2]-b[0]),675/(b[3]-b[1])),ox=W/2-sc*(b[0]+b[2])/2,oy=H*.52-sc*(b[1]+b[3])/2;
 const project=p=>{const q=project0(p);return [ox+q[0]*sc,oy+q[1]*sc,q[2]];};
 const faces=[],ids=new Int32Array(W*H),zbuf=new Float32Array(W*H);zbuf.fill(-Infinity);
 const silhouettes=[];
 for(const rock of s.rocks){
  const mesh=weatheredMesh(rock);silhouettes.push(hull(mesh.flatMap(f=>f.p).map(project)));
  mesh.forEach(({p,n:normal,kind},i)=>{
   // Rasterize even back-facing plates; the closest surface wins. Local
   // erosion normals must never cull a piece of the closed stone.
   const screen=p.map(project),box=bounds(screen),q=center(p),faceId=faces.length+1;
   // Rotate a direction onto the local face plane, then project its 3D tangent.
   let tangent=unit(sub([.7,.18,.95],mul(normal,dot([.7,.18,.95],normal))));
   if(len(tangent)<.1)tangent=unit(cross(normal,[0,1,0]));
   let d=project0(tangent),angle=Math.atan2(d[1],d[0])*180/Math.PI+rnd(r,-14,14);
   let light=dot(normal,s.light),tone=clamp(.76-.88*light+rnd(r,-.07,.060)+.12*(1-clamp((q[2]-rock.z)/rock.height)));
   if(s.rocks.some(o=>o!==rock&&traceRay(add(q,mul(normal,.025)),s.light,o)))tone=clamp(tone+.27);
   faces.push({id:faceId,rock,p,normal,screen,box,angle,tone,kind,seed:(rock.seed+Math.imul(i+1,0x9e3779b1))>>>0});
   for(let j=1;j+1<screen.length;j++)rasterTriangle(screen[0],screen[j],screen[j+1],faceId,zbuf,ids);
  });
 }
 const visible=new Uint32Array(faces.length+1);for(const id of ids)visible[id]++;
 c.save();c.setTransform(1,0,0,1,0,0);c.fillStyle=PAPER;c.fillRect(0,0,W,H);c.strokeStyle=ink;c.lineCap='round';c.lineJoin='round';
 if(!outline){
  // Geometric projection of each solid onto z=0; footprint shadows share the
  // actual cut base, so the contact marks cannot float away from the rock.
  const cast=s.rocks.map(o=>hull(o.verts.map(p=>project(shadowWorld(p))))),
    feet=s.rocks.filter(o=>o.z<.001).map(o=>hull(o.verts.filter(p=>p[2]<o.z+.025).map(project))).filter(p=>p.length>=3);
  const polys=cast.concat(feet),raw=bounds(polys.flat()),box=[raw[0]-8,raw[1]-8,raw[2]+8,raw[3]+8],shadow=(x,y)=>{
   let v=0;const p=[x,y];for(const a of cast)if(inPoly(p,a))v=Math.max(v,clamp(distEdge(p,a)/46)*.44+.12);
   for(const a of feet){const d=distEdge(p,a);if(inPoly(p,a)||d<8)v=Math.max(v,.98-d*.019);}
   return v+(v>.05?.025*noise(x*.05,y*.05,seed):0);
  };
  hatch(c,box,shadow,r,{angle:-28,gap:detail?5.1:7.1,width:1.5,threshold:.19,min:3,step:3});
  hatch(c,box,shadow,r,{angle:38,gap:detail?5.2:7.3,width:1.5,threshold:.50,min:4,step:3});
  hatch(c,box,shadow,r,{angle:-7,gap:4.8,width:1.35,threshold:.77,min:3,step:3});
 }
 // Opaque paper silhouettes occlude the ground strokes. Face/edge ink is
 // subsequently depth tested with the same geometry, even in a pile.
 c.fillStyle=PAPER;for(const f of faces){if(!visible[f.id])continue;for(let j=1;j+1<f.screen.length;j++){path(c,[f.screen[0],f.screen[j],f.screen[j+1]]);c.fill();}}
 function lookup(x,y){const i=Math.floor(x),j=Math.floor(y);return i>=0&&i<W&&j>=0&&j<H?ids[j*W+i]:0;}
 for(const f of faces){
  if(visible[f.id]<3)continue;
  const fr=rng(f.seed),tone=(x,y)=>{
   if(lookup(x,y)!==f.id)return -1;
   const nx=x/sc,ny=y/sc,coarse=noise(nx*2.6,ny*2.6,f.seed),fine=noise(nx*7.5,ny*7.5,f.rock.seed^7);
   let v=f.tone+.19*coarse+.081*fine;
   // Vary the coverage along the face: a few tiny chips and erosion streaks.
   v+=.035*noise(nx*22,ny*16,f.seed^77);return clamp(v);
  };
  const faceArea=(f.box[2]-f.box[0])*(f.box[3]-f.box[1]);
  if(!outline){
   if(f.tone>.13){
    const gap=(detail?3.9:5.6)+(1-f.tone)*(detail?3.5:4.5);
    hatch(c,f.box,tone,fr,{angle:f.angle,gap,width:detail?1.64:1.93,threshold:.235,min:4});
   }
   if(f.tone>.43)hatch(c,f.box,tone,fr,{angle:f.angle+rnd(fr,60,90),gap:(detail?4.3:6.3)+(1-f.tone)*3.5,width:detail?1.5:1.67,threshold:.57,min:4});
   if(f.tone>.69)hatch(c,f.box,tone,fr,{angle:f.angle-rnd(fr,30,48),gap:detail?4.5:6.7,width:1.42,threshold:.79,min:3});
   // Sparse fractured marks and grain on bright planes, and short accent
   // hatches where a face changes tone, without tracing every polygon.
   let count=Math.min(39,Math.floor(faceArea/(detail?1500:3000)));
   for(let i=0;i<count;i++){
    let x=rnd(fr,f.box[0],f.box[2]),y=rnd(fr,f.box[1],f.box[3]),t=tone(x,y);
    if(t<0||t>.59)continue;
    const angle=(f.angle+rnd(fr,-85,85))*Math.PI/180,dx=Math.cos(angle),dy=Math.sin(angle),n=Math.floor(rnd(fr,2,6));
    for(let k=0;k<n;k++){const l=rnd(fr,1.5,7),xx=x+dx*l,yy=y+dy*l;if(lookup(x,y)===f.id&&lookup(xx,yy)===f.id)wire(c,[x,y],[xx,yy],fr,rnd(fr,.8,1.35),.6);x+=dx*rnd(fr,4,9)+rnd(fr,-2,2);y+=dy*rnd(fr,4,9)+rnd(fr,-2,2);}
   }
   // A few natural broken seams and small branching fractures on the broad faces.
   if(faceArea>8000&&f.tone<.76&&fr()<.72){
    const direction=rnd(fr,-1.25,1.25),d=Math.min(125,Math.sqrt(faceArea)*rnd(fr,.30,.57));let x=rnd(fr,f.box[0],f.box[2]),y=rnd(fr,f.box[1],f.box[3]);
    for(let n=0;n<6;n++){const a=direction+rnd(fr,-.85,.85),l=d*rnd(fr,.1,.22),xx=x+Math.cos(a)*l,yy=y+Math.sin(a)*l;
      if(lookup(x,y)===f.id&&lookup(xx,yy)===f.id&&fr()>.15){wire(c,[x,y],[xx,yy],fr,rnd(fr,.9,1.7),1.4);if(n===2){const bx=x+Math.cos(a+1.1)*l*.7,by=y+Math.sin(a+1.1)*l*.7;if(lookup(bx,by)===f.id)wire(c,[x,y],[bx,by],fr,1.1,1);}}
      x=xx;y=yy;
    }
   }
  }
 }
 // Unique edges: strong outlines, subtle discontinuous ridges. Visibility is
 // checked on both sides of each segment to suppress hidden edges.
 const edges=new Map(),key=p=>p.map(v=>v.toFixed(5)).join(',');
 for(const f of faces)if(visible[f.id]>2)for(let i=0;i<f.p.length;i++){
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
   if(!outer&&!outline&&ar()<Math.max(e.f[0].rock.type===0?.78:0,norm>.85?.5:norm>.6?.28:.08))continue;
   wire(c,[a[0]+dx*start,a[1]+dy*start],[a[0]+dx*end,a[1]+dy*end],ar,outer?thick:Math.min(thick,1.8),1.0);
  }
 }
 c.restore();return {title:s.subject==='single'?s.rocks[0].name:s.subject==='pair'?'Two stones':s.subject==='cluster'?'Boulder group':s.subject==='pile'?'Boulder pile':'Rock formation',light:s.flip?'Upper right':'Upper left',count:s.rocks.length};
}
const api={render,scene,rng,W,H};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.InkStones=api;
})(typeof globalThis!=='undefined'?globalThis:this);
