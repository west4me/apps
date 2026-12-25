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
function scene(seed,subject='single'){
 const r=rng(seed),flip=r()<.5,light=unit([flip?.93:-.93,-.08,1.20]),valid=['single','pair','cluster','pile','formation','mix'];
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
  const rounded=r()<.63,stoneType=()=>rounded?(r()<.79?0:1):(r()<.70?2:1);
  addRock(-.86,.2,.9,stoneType());addRock(.77,.29,.89,stoneType());addRock(-.17,-.55,.72,stoneType());addRock(.2,.91,.65,stoneType());
  const upper=buildRock(r,stoneType(),rnd(r,.67,.84)),ux=rnd(r,-.30,.24),uy=rnd(r,.12,.34);
  let support=-Infinity;for(const dx of [-.21,0,.21])for(const dy of [-.19,0,.19])for(const o of rocks)support=Math.max(support,surfaceHeight(o,ux+dx,uy+dy));
  // Slightly nest the resting solid into its supports; it cannot hang in space.
  place(upper,ux,uy,Math.max(0,support-upper.height*.22));rocks.push(upper);
  addRock(.88,-.58,.44,stoneType());addRock(-1.16,-.47,.32,0);addRock(.34,-1.02,.22,1);if(r()<.8)addRock(-.64,-.98,rnd(r,.13,.20),0);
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
 const [x,y,x2,y2]=box,a=opt.angle*Math.PI/180,u=[Math.cos(a),Math.sin(a)],v=[-u[1],u[0]],
 ps=[[x,y],[x2,y],[x2,y2],[x,y2]],us=ps.map(p=>dot(p,u)),vs=ps.map(p=>dot(p,v)),
 lo=Math.min(...us),hi=Math.max(...us),v0=Math.min(...vs),v1=Math.max(...vs),
 step=opt.step||2.3,seed=Math.floor(r()*4294967296);
 let row=0;
 for(let t=v0+rnd(r,0,opt.gap);t<v1;t+=opt.gap*rnd(r,.78,1.22)*(1+.15*noise(row*.17,1,seed)),row++){
  const tt=t+rnd(r,-.65,.65),threshold=opt.threshold+rnd(r,-.024,.024)+.025*noise(row*.20,0,seed);
  // Lines remain mostly straight but each has its own slight lean and bow.
  const lean=.033*noise(row*.14,3,seed)+rnd(r,-.005,.005),bow=rnd(r,-1.6,1.6),p=q=>{
   const k=(q-lo)/(hi-lo||1),offset=tt+(q-(lo+hi)/2)*lean+Math.sin(k*Math.PI)*bow;
   return [q*u[0]+offset*v[0],q*u[1]+offset*v[1]];
  };
  let start=null,sum=0,count=0;
  const drawRun=end=>{
   if(start===null)return;
   const length=end-start,mean=sum/(count||1);
   if(length>=opt.min&&r()>(length<8?.16:.014)){
    let from=start+rnd(r,.12,Math.min(3.4,length*.19)),to=end-rnd(r,.10,Math.min(3.3,length*.19));
    if(to>from){
     // A mark may be a single confident long line or several short lifted strokes.
     const maxLen=length>65&&r()<.55?rnd(r,32,112):Infinity;
     while(from<to-1){
      const finish=Math.min(to,from+maxLen*rnd(r,.75,1.4));
      const weight=opt.width*rnd(r,.84,1.13)*mix(.78,1.16,clamp(mean));
      wire(c,p(from),p(finish),r,weight,rnd(r,.22,.86));
      from=finish+rnd(r,1.6,5.2);
     }
    }
   }
   start=null;sum=0;count=0;
  };
  for(let q=lo;q<=hi+step;q+=step){
   let point=p(q),tone=q<=hi?test(point[0],point[1]):-1;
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
  if(normal[2]<-.9){result.push({p:perimeter,n:normal,kind:0,parent:fi});continue;}
  const origin=original[0],u=unit(sub(original[1],origin)),v=unit(cross(normal,u)),
   coords=perimeter.map(p=>{const d=sub(p,origin);return[dot(d,u),dot(d,v),dot(d,normal)];}),poly=coords.map(p=>p.slice(0,2)),area=area2(poly);
  if(rock.type===0||area<rock.scale*rock.scale*.16||r()<.40){result.push({p:perimeter,n:normal,kind:0,parent:fi});continue;}
  // Deliberately use a few unequal plates and retain the larger natural plane.
  const bb=bounds(poly),sites=[],count=area>rock.scale*rock.scale*.48?Math.floor(rnd(r,3,5)):2;
  for(let i=0;i<100&&sites.length<count;i++){
   const p=[rnd(r,bb[0],bb[2]),rnd(r,bb[1],bb[3])];
   if(inPoly(p,poly)&&!sites.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<rock.scale*.12))sites.push(p);
  }
  if(sites.length<2){result.push({p:perimeter,n:normal,kind:0,parent:fi});continue;}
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
   result.push({p:points,n,kind:1,parent:fi});
  }
 }
 return result;
}
function render(c,seed,options={}){
 const s=scene(seed,options.subject),detail=options.detail==='detailed',outline=!!options.outline,ink=INK[options.color]||INK.black,r=rng((seed^0x8ab3f1)>>>0);
 const shadowWorld=p=>[p[0]-s.light[0]*p[2]/s.light[2],p[1]-s.light[1]*p[2]/s.light[2],0];
 const all=s.rocks.flatMap(o=>o.verts.map(project0).concat(o.verts.map(p=>project0(shadowWorld(p))))),b=bounds(all),sc=Math.min(986/(b[2]-b[0]),675/(b[3]-b[1])),ox=W/2-sc*(b[0]+b[2])/2,oy=H*.52-sc*(b[1]+b[3])/2;
 const project=p=>{const q=project0(p);return [ox+q[0]*sc,oy+q[1]*sc,q[2]];};
 const faces=[],groups=[],groupMap=new Map(),ids=new Int32Array(W*H),zbuf=new Float32Array(W*H);zbuf.fill(-Infinity);
 function faceAngle(n,flip){
  // Start with a diagonal nib movement and let each geological plane turn it.
  // Avoid near-vertical, radically rotated strokes on gently rounded faces.
  const base=[flip?-.83:.83,.09,.92],tangent=unit(sub(base,mul(n,dot(base,n)))),d=project0(tangent);
  const a=Math.atan2(d[1],d[0])*180/Math.PI;
  return a;
 }
 for(const rock of s.rocks){
  const mesh=weatheredMesh(rock);
  mesh.forEach(({p,n:normal,kind,parent},i)=>{
   const screen=p.map(project),box=bounds(screen),q=center(p),faceId=faces.length+1,parentNormal=rock.planes[parent].n;
   // A worn boulder has a continuous curved tone field. Angular stones use
   // adjacent fracture planes as separate stroke families, not every chip.
   const k=rock.seed+':'+(rock.type===0?'round':parent);
   let group=groupMap.get(k);
   if(!group){
    const gr=rng(rock.seed^Math.imul(parent+1,0x27d4eb2d));
    group={id:groups.length+1,rock,normal:parentNormal,angle:rock.type===0?(s.flip?-128:-47)+rnd(gr,-4,4):faceAngle(parentNormal,s.flip)+rnd(gr,-5,5),
      seed:Math.floor(gr()*4294967296),box:[Infinity,Infinity,-Infinity,-Infinity],faces:[],pixels:0};
    groupMap.set(k,group);groups.push(group);
   }
   const f={id:faceId,rock,p,normal:unit(add(mul(parentNormal,.80),mul(normal,.20))),parentNormal,parent,screen,box,kind,group,seed:(rock.seed+Math.imul(i+1,0x9e3779b1))>>>0};
   group.faces.push(f);faces.push(f);
   for(let j=1;j+1<screen.length;j++)rasterTriangle(screen[0],screen[j],screen[j+1],faceId,zbuf,ids);
  });
 }
 const visible=new Uint32Array(faces.length+1);for(const id of ids)visible[id]++;
 for(const f of faces)if(visible[f.id]){
  const a=f.group.box,b=f.box;a[0]=Math.min(a[0],b[0]);a[1]=Math.min(a[1],b[1]);a[2]=Math.max(a[2],b[2]);a[3]=Math.max(a[3],b[3]);f.group.pixels+=visible[f.id];
 }
 function lookup(x,y){const i=Math.floor(x),j=Math.floor(y);return i>=0&&i<W&&j>=0&&j<H?ids[j*W+i]:0;}
 function pointAt(x,y,depth){
  const v=(y+.5-oy)/sc;
  return [(x+.5-ox)/sc,-CY*v-CZ*depth,-CZ*v+CY*depth];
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
  // Blend the broad plane with the actual radial surface direction on worn
  // stone. It removes hard polygons from a rounded boulder's terminator.
  const radial=unit([(p[0]-o.c[0])/(o.width*o.width*.25),
                     (p[1]-o.c[1])/(o.depth*o.depth*.25),
                     (p[2]-(o.z+o.height*.43))/(o.height*o.height*.25)]);
  const smooth=o.type===0?.91:o.type===1?.43:o.type===3?.12:.23;
  const nx=(p[0]-o.x)/o.scale,ny=(p[2]-o.z)/o.scale,pz=(p[1]-o.y)/o.scale;
  const broad=noise(nx*3.7+pz*.7,ny*3.3-pz*1.1,o.seed);
  const fine=noise(nx*12+pz*3,ny*10-pz*3,o.seed^0x1d57);
  const weather=noise(nx*22+pz*5,ny*19,o.seed^0x1234);
  const norm=unit(add(mul(n,1-smooth),mul(radial,smooth)));
  const direct=clamp(dot(norm,s.light)+broad*.09+fine*.035);
  let shade=.64-.83*Math.pow(direct,.85);
  // Broad irregular tone boundaries are more useful to copy than uniform
  // grayscale: keep the actual in-light planes mostly as untouched paper.
  shade+=broad*.09+fine*.038+weather*.012;
  const foot=clamp(1-(p[2]-o.z)/(o.height*.21));
  shade+=.23*foot*foot;
  let inShadow=false,contact=0;
  for(const oc of occluders){
   const other=oc.rock;if(o===other)continue;
   if(direct>.07&&!inShadow&&blocked(p[0]+norm[0]*.012,p[1]+norm[1]*.012,p[2]+norm[2]*.012,oc))inShadow=true;
   const range=.17*o.scale,b=other.box;
   if(p[0]<b[0]-range||p[0]>b[2]+range||p[1]<b[1]-range||p[1]>b[3]+range||p[2]<other.z-range||p[2]>other.z+other.height+range)continue;
   let dist=-Infinity;
   for(const q of oc.coeff)dist=Math.max(dist,q[0]*p[0]+q[1]*p[1]+q[2]*p[2]-q[3]);
   contact=Math.max(contact,clamp(1-dist/range));
  }
  if(inShadow)shade=Math.max(shade,.73+broad*.075+fine*.025);
  shade+=contact*.38;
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
 c.save();c.setTransform(1,0,0,1,0,0);c.fillStyle=PAPER;c.fillRect(0,0,W,H);c.strokeStyle=ink;c.lineCap='round';c.lineJoin='round';
 if(!outline){
  // Actual light projection gives the shadow's outer shape. A separate
  // compact contact zone around each ground-facing surface darkens the
  // junction, making it visibly load-bearing.
  const cast=s.rocks.map(o=>hull(o.verts.map(p=>project(shadowWorld(p))))),
    feet=s.rocks.filter(o=>o.z<.001).map(o=>hull(o.verts.filter(p=>p[2]<o.z+.025).map(project))).filter(p=>p.length>=3);
  const raw=bounds(cast.concat(feet).flat()),box=[raw[0]-18,raw[1]-13,raw[2]+18,raw[3]+13],
    castBounds=cast.map(a=>({a,b:bounds(a)})),footBounds=feet.map(a=>({a,b:bounds(a)})),
    near=(x,y,b,d)=>x>=b[0]-d&&x<=b[2]+d&&y>=b[1]-d&&y<=b[3]+d,
    shadowValue=(x,y)=>{
     let v=0;const p=[x,y],edgeNoise=noise(x*.05,y*.07,seed);
     for(const {a,b} of castBounds){if(!near(x,y,b,14))continue;const d=distEdge(p,a);if(inPoly(p,a))v=Math.max(v,.22+clamp(d/36)*.29+edgeNoise*.065);
       else if(d<13)v=Math.max(v,.19*(1-d/13)+edgeNoise*.07);}
     for(const {a,b} of footBounds){if(!near(x,y,b,42))continue;const d=distEdge(p,a);if(inPoly(p,a))v=Math.max(v,.99);else if(d<42)v=Math.max(v,.99*Math.pow(1-d/42,1.6));}
     return clamp(v);
    };
  // Cache the continuous ground tone at pen-tip resolution rather than
  // repeating expensive polygon tests during every crossing hatch pass.
  const gs=3,sw=Math.ceil((box[2]-box[0])/gs)+1,sh=Math.ceil((box[3]-box[1])/gs)+1,shadowMap=new Uint8Array(sw*sh);
  for(let j=0;j<sh;j++)for(let i=0;i<sw;i++)shadowMap[j*sw+i]=Math.round(255*shadowValue(box[0]+i*gs,box[1]+j*gs));
  const shadow=(x,y)=>{const i=Math.round((x-box[0])/gs),j=Math.round((y-box[1])/gs);return i<0||j<0||i>=sw||j>=sh?0:shadowMap[j*sw+i]/255;};
  hatch(c,box,shadow,r,{angle:s.flip?-18:-28,gap:detail?4.6:7.0,width:1.85,threshold:.205,min:3,step:2.5});
  hatch(c,box,shadow,r,{angle:39,gap:detail?5.2:7.7,width:1.7,threshold:.51,min:3,step:2.5});
  hatch(c,box,shadow,r,{angle:-7,gap:detail?3.5:5.4,width:1.65,threshold:.69,min:2.5,step:2.5});
  hatch(c,box,shadow,r,{angle:78,gap:detail?3.9:5.8,width:1.6,threshold:.87,min:2.5,step:2.5});
 }
 // White paper on visible stone surfaces occludes the ink on the ground.
 c.fillStyle=PAPER;for(const f of faces){if(!visible[f.id])continue;for(let j=1;j+1<f.screen.length;j++){path(c,[f.screen[0],f.screen[j],f.screen[j+1]]);c.fill();}}
 for(const g of groups){
  if(outline||g.pixels<10)continue;
  const gr=rng(g.seed),test=(x,y)=>{
   const id=lookup(x,y);if(!id||faces[id-1].group!==g)return -1;
   return toneAt(x,y,id);
  };
  // One open, parallel hatch family in the half tone. Another direction
  // appears only as the surface darkens, with closer strokes toward recesses,
  // and a fourth fine layer reserved for the deepest contacts.
  const gap=detail?5.3:8.0,gangle=g.angle;
  hatch(c,g.box,test,gr,{angle:gangle,gap,width:detail?1.79:2.02,threshold:.24,min:3.2});
  hatch(c,g.box,test,gr,{angle:gangle+rnd(gr,64,83),gap:detail?5.2:7.5,width:detail?1.62:1.9,threshold:.56,min:3.2});
  hatch(c,g.box,test,gr,{angle:gangle-rnd(gr,26,43),gap:detail?4.1:6.2,width:1.58,threshold:.77,min:3.2});
  hatch(c,g.box,test,gr,{angle:gangle+rnd(gr,12,19),gap:detail?3.6:5.6,width:1.6,threshold:.93,min:2.7});
  // Small grouped pen marks, chiefly near the light/shadow boundary and on
  // weathered highlights. The surrounding unmarked paper is deliberate.
  const count=Math.min(145,Math.floor(g.pixels/(detail?1350:2600)));
  for(let i=0;i<count;i++){
   let x=rnd(gr,g.box[0],g.box[2]),y=rnd(gr,g.box[1],g.box[3]),t=test(x,y);
   if(t<0||t>.69||t<.10&&gr()<.51)continue;
   const a=(gangle+rnd(gr,-60,60))*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a);
   const n=Math.floor(rnd(gr,2,6));
   for(let k=0;k<n;k++){
    const l=rnd(gr,1.5,8.2),xx=x+dx*l,yy=y+dy*l;
    if(test(x,y)>=0&&test(xx,yy)>=0)wire(c,[x,y],[xx,yy],gr,rnd(gr,.85,1.5),.55);
    x+=dx*rnd(gr,4,9)+rnd(gr,-2,2);y+=dy*rnd(gr,4,9)+rnd(gr,-2,2);
   }
  }
  // Tiny fan-shaped edge strokes describe surface texture, rather than
  // peppering the white planes with equally random dots.
  for(let i=0;i<Math.min(45,g.pixels/(detail?2300:4700));i++){
   const x=rnd(gr,g.box[0],g.box[2]),y=rnd(gr,g.box[1],g.box[3]),t=test(x,y);
   if(t<.10||t>.34)continue;
   const a=(gangle+rnd(gr,-14,14))*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a);
   for(let j=0;j<Math.floor(rnd(gr,2,6));j++){
    const sx=x-j*dy*4.2,sy=y+j*dx*4.2,l=rnd(gr,4,21),xx=sx+l*dx,yy=sy+l*dy;
    if(test(sx,sy)>=0&&test(xx,yy)>=0&&test((sx+xx)/2,(sy+yy)/2)>=0)wire(c,[sx,sy],[xx,yy],gr,1.35,.8);
   }
  }
  // Broken cleavage lines on select broad planes. Deliberately asymmetric,
  // with small branches and a taper, not a polygonal cage.
  if(g.pixels>11000){
   const n=Math.min(g.rock.type===0?3:6,Math.ceil(g.pixels/(g.rock.type===0?65000:29000)));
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
   const reduced=simplifyLine(points.slice(0,mid+1),2.8).slice(0,-1).concat(simplifyLine(points.slice(mid),2.8));
   for(let i=0;i<reduced.length-1;i++){
    const a=reduced[i],b=reduced[i+1],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);if(d<2)continue;
    const l=d<14?1:Math.ceil(d/rnd(cr,16,36));
    for(let j=0;j<l;j++){
     const t=j/l,end=(j+1)/l,x=a[0]+dx*(t+end)/2,y=a[1]+dy*(t+end)/2;
     const ix=x-dy/d*3,iy=y+dx/d*3,one=lookup(ix,iy);
     const alt=lookup(x+dy/d*3,y-dx/d*3),id=one&&faces[one-1].rock===o?one:alt&&faces[alt-1].rock===o?alt:0;
     const tx=id===one?ix:x+dy/d*3,ty=id===one?iy:y-dx/d*3;
     let shade=outline?.35:id?toneAt(tx,ty,id):.45;
     const weight=(outline?2.15:1.60+1.85*shade)*rnd(cr,.86,1.14);
     wire(c,[a[0]+dx*t,a[1]+dy*t],[a[0]+dx*end,a[1]+dy*end],cr,weight,.38);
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
   if(outer)continue; // already drawn by the silhouette trace
   const n1=faces[one-1],n2=faces[two-1],alignment=dot(n1.normal,n2.normal);
   if(n1.group===n2.group&&alignment>.90)continue;
   if(!outline){
    const rounded=e.f[0].rock.type===0;
    const diff=Math.abs(toneAt(x-dy*2,y+dx*2,one)-toneAt(x+dy*2,y-dx*2,two));
    if(rounded&&ar()<.90||alignment>.93&&ar()<.9||diff<.13&&ar()<.65)continue;
   }
   wire(c,[a[0]+dx*start,a[1]+dy*start],[a[0]+dx*end,a[1]+dy*end],ar,Math.min(thick,1.8),.8);
  }
 }
 c.restore();return {title:s.subject==='single'?s.rocks[0].name:s.subject==='pair'?'Two stones':s.subject==='cluster'?'Boulder group':s.subject==='pile'?'Boulder pile':'Rock formation',light:s.flip?'Upper right':'Upper left',count:s.rocks.length};
}
const api={render,scene,rng,W,H};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.InkStones=api;
})(typeof globalThis!=='undefined'?globalThis:this);
