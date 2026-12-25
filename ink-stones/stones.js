/* Ink & Stone — original generative pen studies, v2.
   Silhouettes and shadow fields are independent of ink density and colour.
   A ballpoint-like mark engine uses directional shading rather than filled polygons. */
(function(root){
'use strict';
const W=1200,H=900,PAPER='#fffefa',TAU=Math.PI*2;
const INKS={black:'#292725',blue:'#233f89',wine:'#83465e'};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
function rng(seed){let t=seed>>>0;return ()=>{t+=0x6D2B79F5;let n=t;n=Math.imul(n^n>>>15,n|1);n^=n+Math.imul(n^n>>>7,n|61);return ((n^n>>>14)>>>0)/4294967296;};}
const range=(r,a,b)=>mix(a,b,r());
function hash(x,y,s){let n=Math.imul(x+931,73856093)^Math.imul(y+147,19349663)^s;n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967295;}
function noise(x,y,s){let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return mix(mix(hash(i,j,s),hash(i+1,j,s),u),mix(hash(i,j+1,s),hash(i+1,j+1,s),u),v)*2-1;}
const shapes=[
 {name:'Rounded boulder',aspect:[1.12,1.46],power:[2.05,2.7],rough:.08},
 {name:'River stone',aspect:[1.48,2.07],power:[2,2.5],rough:.055},
 {name:'Fractured granite',aspect:[.99,1.36],power:[2.7,4.4],rough:.13,fracture:true},
 {name:'Weathered slab',aspect:[1.8,2.55],power:[2.7,4.4],rough:.11,fracture:true},
 {name:'Standing stone',aspect:[.72,.97],power:[2.2,3.2],rough:.12,fracture:true}
];
function makeRock(r,cx,base,w,type,flip){
 const shape=shapes[type===undefined?Math.floor(r()*shapes.length):type];
 const h=w/range(r,...shape.aspect),seed=Math.floor(r()*4294967295),rx=w/2,ry=h/2;
 const roll=range(r,-.16,.16),power=range(r,...shape.power),phase=range(r,0,TAU),phase2=range(r,0,TAU),N=shape.fracture?26:64,radii=[];
 for(let k=0;k<N;k++){
  const t=k/N*TAU,rot=t+roll;
  const baseR=Math.pow(Math.pow(Math.abs(Math.cos(rot)),power)+Math.pow(Math.abs(Math.sin(rot)),power),-1/power);
  const lobe=.09*Math.sin(3*t+phase)+.055*Math.cos(2*t+phase2)+shape.rough*.50*Math.sin(5*t-phase2);
  const small=shape.rough*((shape.fracture?.18:.30)*Math.sin(t*(shape.fracture?7:11)+phase)+.17*Math.sin(t*(shape.fracture?11:19)+phase2)+range(r,-.12,.12));
  radii.push(baseR*(1+lobe+small));
 }
 const radius=t=>{const x=((t%TAU+TAU)%TAU)/TAU*N,k=Math.floor(x);return mix(radii[k%N],radii[(k+1)%N],x-k);};
 const points=radii.map((rho,k)=>{const t=k/N*TAU;return [cx+rx*Math.cos(t)*rho,ry*Math.sin(t)*rho];});
 const bottom=Math.max(...points.map(p=>p[1])),foot=bottom-h*range(r,.085,.13),cy=base-foot;
 // Cut a broad irregular resting plane into the shape. A rock should not balance
 // on a lone low vertex unless deliberately posed that way.
 points.forEach(p=>p[1]=Math.min(p[1],foot)+cy);
 const bounds=[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
 return {shape,seed,cx,cy,base,w,h,rx,ry,points,bounds,radius,flip,phase,phase2};
}
function scene(seed,subject){
 const r=rng(seed),allowed=['single','pair','cluster','pile','mix'];
 subject=allowed.includes(subject)?subject:'single';
 const pick=subject==='mix'?['single','single','pair','cluster','pile'][Math.floor(r()*5)]:subject;
 const flip=r()<.5,rocks=[];
 const add=(cx,base,w,t)=>rocks.push(makeRock(r,flip?W-cx:cx,base,w,t,flip));
 if(pick==='single'){
  const type=Math.floor(r()*shapes.length),minAspect=shapes[type].aspect[0],w=Math.min(range(r,620,755),530*minAspect);
  add(600,680,w,type);
 }else if(pick==='pair'){
  add(470,650,range(r,475,550),Math.floor(r()*5));
  add(755,705,range(r,280,375),r()<.6?1:0);
 }else if(pick==='cluster'){
  add(640,610,range(r,390,465),r()<.5?2:0);
  add(400,690,range(r,410,505),Math.floor(r()*3));
  add(780,700,range(r,250,350),r()<.6?1:2);
 }else{
  // A loose, asymmetrical group, seen at eye level. Back stones first.
  const lean=range(r,-65,65);
  add(590+lean,435,range(r,315,390),r()<.6?0:2);
  add(760+lean*.65,505,range(r,245,295),0);
  add(415,575,range(r,315,365),2);
  add(650,625,range(r,315,395),0);
  add(850,662,range(r,230,290),1);
  add(365,708,range(r,270,345),0);
  add(614,735,range(r,300,350),r()<.7?0:2);
  add(824,736,range(r,200,260),1);
  add(190,736,range(r,90,140),1);
  if(r()<.65)add(470,760,range(r,65,110),1);
 }
 // Fit the composition without distortion, with generous margins; retain shape fields.
 const minX=Math.min(...rocks.map(o=>o.bounds[0])),maxX=Math.max(...rocks.map(o=>o.bounds[2]));
 const minY=Math.min(...rocks.map(o=>o.bounds[1])),maxY=Math.max(...rocks.map(o=>o.bounds[3]));
 const scale=Math.min(1,1000/(maxX-minX),660/(maxY-minY));
 const dx=W/2-(maxX+minX)/2*scale,dy=H*.52-(maxY+minY)/2*scale;
 for(const o of rocks){o.cx=o.cx*scale+dx;o.cy=o.cy*scale+dy;o.base=o.base*scale+dy;o.w*=scale;o.h*=scale;o.rx*=scale;o.ry*=scale;o.points=o.points.map(([x,y])=>[x*scale+dx,y*scale+dy]);o.bounds=o.bounds.map((n,i)=>n*scale+(i%2?dy:dx));}
 return {rocks,pick,flip};
}
function path(c,points){c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.closePath();}
function mark(c,x,y,x2,y2,r,width,wiggle=.6){
 const d=Math.hypot(x2-x,y2-y);if(d<.9)return;
 c.lineWidth=width*range(r,.77,1.22);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+x2)/2+range(r,-wiggle,wiggle),(y+y2)/2+range(r,-wiggle,wiggle),x2,y2);c.stroke();
}
// Evaluate the varying surface normal and irregular transition from light into shadow.
function shade(rock,x,y){
 const u=(x-rock.cx)/rock.rx,v=(y-rock.cy)/rock.ry,t=Math.atan2(v,u),raw=Math.hypot(u,v);
 const rho=raw/rock.radius(t);if(rho>1.015)return -1;
 const s=rock.seed,coarse=noise(u*2.9+2,v*3+1,s),fine=noise(u*7.2,v*7.2,s^4527),grain=noise(u*22,v*22,s^1931);
 const rr=clamp(rho,0,1),normalR=Math.pow(rr,1.13),nx=Math.cos(t)*normalR,ny=Math.sin(t)*normalR,nz=Math.sqrt(Math.max(0,1-normalR*normalR));
 const lx=rock.flip?.57:-.57,ly=-.65,lz=.54;
 const light=nx*lx+ny*ly+nz*lz;
 let tone=.64-.82*light+.075*v+.13*coarse+.057*fine+.021*grain;
 if(rock.shape.fracture){
   const ridge=v-.36*u-.15*noise(u*3,v*2,s^0xfa234);
   // An offset face, like a chip in the surface, without drawing a polygon around it.
   tone+=ridge>0?.065:-.045;
   tone+=.055*Math.sign(noise(u*2+7,v*4,s^77));
 }
 const leeward=clamp(.52+.42*(v+(rock.flip?-u:u)*.55));
 tone+=Math.pow(rr,8)*.12*leeward;
 if(v>.62)tone+=clamp((v-.62)*.55+rr*.055);
 return clamp(tone);
}
function field(rock,neighbors){
 const [x,y,x2,y2]=rock.bounds,step=2.7,left=x-3,top=y-3,nx=Math.ceil((x2-left+3)/step)+1,ny=Math.ceil((y2-top+3)/step)+1,data=new Float32Array(nx*ny);
 const near=neighbors.filter(o=>o.bounds[0]<x2+30&&o.bounds[2]>x-30&&o.bounds[1]<y2+30&&o.bounds[3]>y-30);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const px=left+i*step,py=top+j*step;let a=shade(rock,px,py);
  if(a>=0&&near.length)for(const other of near){
   if(px<other.bounds[0]-25||px>other.bounds[2]+25||py<other.bounds[1]-25||py>other.bounds[3]+25)continue;
   const u=(px-other.cx)/other.rx,v=(py-other.cy)/other.ry,rr=Math.hypot(u,v)/other.radius(Math.atan2(v,u));
   const d=(rr-1)*Math.min(other.rx,other.ry);
   // The narrow crevice between overlapping stones catches less light.
   if(d>=-4&&d<25)a=clamp(a+.40*(1-clamp(d/25))*(.73+.27*noise(px*.06,py*.06,rock.seed)));
  }
  data[j*nx+i]=a;
 }
 return (a,b)=>{
  const i=Math.round((a-left)/step),j=Math.round((b-top)/step);
  if(i<0||j<0||i>=nx||j>=ny)return -1;
  return data[j*nx+i];
 };
}
// Sweep hand-spaced, nearly parallel strokes through irregular tonal patches.
function hatch(c,bounds,tone,r,style){
 const [x,y,x2,y2]=bounds,angle=style.angle*Math.PI/180,dx=Math.cos(angle),dy=Math.sin(angle),vx=-dy,vy=dx,verts=[[x,y],[x2,y],[x2,y2],[x,y2]];
 const u=verts.map(p=>p[0]*dx+p[1]*dy),v=verts.map(p=>p[0]*vx+p[1]*vy);
 const ulo=Math.min(...u),uhi=Math.max(...u),vlo=Math.min(...v),vhi=Math.max(...v);
 for(let k=vlo+range(r,0,style.gap);k<=vhi;k+=style.gap*range(r,.76,1.24)){
  const k2=k+range(r,-.4,.4),threshold=style.threshold+range(r,-.03,.03),inc=2.7;
  let start=null;
  for(let h=ulo;h<=uhi+inc;h+=inc){
   const px=h*dx+k2*vx,py=h*dy+k2*vy;
   const ok=h<=uhi&&tone(px,py)>=threshold;
   if(ok){if(start===null)start=h;}
   else if(start!==null){
    let end=h-inc,len=end-start;
    if(len>=style.min&&r()>(len<12?.27:.035)){
     const pad=range(r,0,Math.min(5,len*.24)),p=start+pad,q=end-range(r,0,Math.min(5,len*.22));
     if(q>p)mark(c,p*dx+k2*vx,p*dy+k2*vy,q*dx+k2*vx,q*dy+k2*vy,r,style.width,range(r,.25,1.8));
    }
    start=null;
   }
  }
 }
}
function ground(c,rock,r,detail){
 const sign=rock.flip?-1:1,cy=rock.base-2;
 const feet=rock.points.filter(p=>p[1]>rock.base-rock.h*.043),left=Math.min(...feet.map(p=>p[0])),right=Math.max(...feet.map(p=>p[0]));
 const contact=(left+right)/2,footRx=Math.max(rock.w*.14,(right-left)*.62),footRy=Math.max(15,rock.h*.06);
 const cx=contact+sign*rock.w*.16,rx=rock.w*.43,ry=Math.max(25,rock.h*.10);
 const bounds=[Math.min(contact-footRx,cx-rx),cy-Math.max(footRy,ry),Math.max(contact+footRx,cx+rx),cy+Math.max(footRy,ry)];
 const tone=(x,y)=>{const a=(x-cx)/rx,b=(y-cy)/ry,u=(x-contact)/footRx,v=(y-cy)/footRy;return Math.max(.8-a*a-b*b,1.25-u*u-v*v)+.11*noise(a*10,b*5,rock.seed);};
 hatch(c,bounds,tone,r,{angle:-42,gap:detail?3.2:4.6,width:1.65,threshold:.12,min:3});
 hatch(c,bounds,tone,r,{angle:40,gap:detail?3.7:5.8,width:1.55,threshold:.44,min:3});
 hatch(c,bounds,tone,r,{angle:5,gap:4.8,width:1.5,threshold:.92,min:3});
}
function texture(c,rock,r,getTone,detail){
 // Tiny discontinuous marks, sparingly placed on illuminated surfaces.
 const [x,y,x2,y2]=rock.bounds,area=(x2-x)*(y2-y),count=Math.max(5,Math.floor(area/(detail?2900:5800)));
 for(let i=0;i<count;i++){
  const px=range(r,x,x2),py=range(r,y,y2),t=getTone(px,py);
  if(t<0||t>.39)continue;
  const ang=range(r,-1.5,.5),n=detail?Math.floor(range(r,3,10)):Math.floor(range(r,2,7));let a=px,b=py;
  for(let j=0;j<n;j++){
   const length=range(r,1.0,5.5),angle=ang+range(r,-.55,.55);
   if(getTone(a,b)>=0&&getTone(a,b)<.5)mark(c,a,b,a+Math.cos(angle)*length,b+Math.sin(angle)*length,r,range(r,1.0,1.6),.9);
   a+=Math.cos(ang)*range(r,5,11);b+=Math.sin(ang)*range(r,5,10);
  }
 }
 // Irregular lines that describe chips and tiny weathered cracks rather than outlines of facets.
 const fissures=rock.shape.fracture?(detail?4:2):(detail?2:1);
 for(let i=0;i<fissures;i++){
  const px=range(r,x+(x2-x)*.18,x2-(x2-x)*.18),py=range(r,y+(y2-y)*.13,y2-(y2-y)*.2),t=getTone(px,py);
  if(t<0||t>.65)continue;
  const direction=range(r,-1.6,.6),length=rock.w*range(r,.03,.10);
  let a=px,b=py;
  for(let j=0;j<4;j++){
   let angle=direction+range(r,-.8,.8),d=length*range(r,.18,.33),p=a+Math.cos(angle)*d,q=b+Math.sin(angle)*d;
   if(r()>.25&&getTone(p,q)>=0)mark(c,a,b,p,q,r,range(r,1,1.6),1);
   a=p;b=q;
  }
 }
}
function drawRock(c,rock,detail,outline,color,neighbors){
 const r=rng(rock.seed^0x7127a45c),edge=rng(rock.seed^0xfe13932a),points=rock.points;
 c.save();c.fillStyle=PAPER;c.strokeStyle=color;path(c,points);c.fill();c.save();c.clip();
 if(!outline){
  const getTone=field(rock,neighbors),b=rock.bounds,angle=-48+range(r,-4,4);
  // Deliberately preserve the large paper highlights; dark values build in overlapping layers.
  const patch=(x,y)=>noise((x-rock.cx)/rock.rx*1.5,(y-rock.cy)/rock.ry*1.65,rock.seed^0x5566);
  const main=(x,y)=>patch(x,y)<.31?getTone(x,y):-1;
  const alternate=(x,y)=>patch(x,y)>=.25?getTone(x,y):-1;
  hatch(c,b,main,r,{angle,gap:detail?3.8:5.35,width:detail?1.65:1.95,threshold:.385,min:5});
  hatch(c,b,alternate,r,{angle:angle+range(r,27,65),gap:detail?4.4:6,width:detail?1.6:1.9,threshold:.37,min:4});
  hatch(c,b,getTone,r,{angle:angle+82,gap:detail?5:7,width:detail?1.5:1.8,threshold:.71,min:5});
  hatch(c,b,getTone,r,{angle:angle+34,gap:detail?4.4:6.9,width:detail?1.25:1.65,threshold:.91,min:4});
  // Shorter, sparse hatches along the broken edge of the midtone.
  hatch(c,b,(x,y)=>{const a=getTone(x,y);return a>=.33&&a<.385&&noise(x*.045,y*.045,rock.seed^98)>.05?a:-1;},r,{angle,gap:detail?7:9,width:1.2,threshold:.32,min:3});
  texture(c,rock,r,getTone,detail);
 }
 c.restore();
 // A natural, imperfect silhouette with heaviness toward the underside.
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],u=(a[0]-rock.cx)/rock.rx,v=(a[1]-rock.cy)/rock.ry;
  const away=(rock.flip?-u:u),dark=clamp(.42+v*.38+away*.29),width=outline?2.6:mix(2.3,4.2,dark);
  if(!outline&&dark<.23&&edge()<.035)continue;
  mark(c,...a,...b,edge,width,1.35);
  if(!outline&&dark>.82&&edge()<.42)mark(c,a[0]+range(edge,-1.5,1.5),a[1]-1,b[0]+range(edge,-1.5,1.5),b[1]-1,edge,1.5,1);
 }
 c.restore();
}
function render(c,seed,options={}){
 const detail=options.detail==='detailed',outline=!!options.outline,color=INKS[options.color]||INKS.black;
 const s=scene(seed,options.subject||'single'),r=rng((seed^0x8a51cc7)>>>0);
 c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.fillStyle=PAPER;c.fillRect(0,0,W,H);c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;
 const floor=Math.max(...s.rocks.map(o=>o.base));
 if(!outline)for(const rock of s.rocks)if(rock.base>floor-115)ground(c,rock,r,detail);
 for(let i=0;i<s.rocks.length;i++)drawRock(c,s.rocks[i],detail,outline,color,s.rocks.slice(i+1));
 c.restore();return {title:s.pick==='single'?s.rocks[0].shape.name:s.pick==='pair'?'Two stones':s.pick==='pile'?'Boulder pile':'Boulder group',light:s.flip?'Upper right':'Upper left',count:s.rocks.length};
}
const api={render,scene,rng,W,H};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.InkStones=api;
})(typeof globalThis!=='undefined'?globalThis:this);
