/* Ink & Stone: seeded, original pen-and-ink drawings. No network or assets. */
(function(root){
'use strict';
const W=1200,H=900,INK='#24231f',PAPER='#fffefa';
function rng(seed){let t=seed>>>0;return ()=>{t+=0x6D2B79F5;let n=t;n=Math.imul(n^n>>>15,n|1);n^=n+Math.imul(n^n>>>7,n|61);return ((n^n>>>14)>>>0)/4294967296;};}
const mix=(a,b,t)=>a+(b-a)*t;
const pt=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
const range=(r,a,b)=>mix(a,b,r());
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function path(c,p){c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.closePath();}
function stroke(c,a,b,r,width,bend=1){if(dist(a,b)<1.2)return;c.lineWidth=width;c.beginPath();c.moveTo(...a);c.quadraticCurveTo((a[0]+b[0])/2+range(r,-bend,bend),(a[1]+b[1])/2+range(r,-bend,bend),...b);c.stroke();}
function pointIn(p,poly){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){let a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
function hatch(c,poly,r,{angle=45,gap=9,width=1.1,coverage=.8,offset=0,grain=1.5,fade=0}){
 const a=angle*Math.PI/180,u=[Math.cos(a),Math.sin(a)],v=[-u[1],u[0]],dot=(p,d)=>p[0]*d[0]+p[1]*d[1],
 vs=poly.map(p=>dot(p,v)),lo=Math.min(...vs),hi=Math.max(...vs);
 c.save();path(c,poly);c.clip();
 for(let k=lo+range(r,0,gap);k<hi;k+=range(r,gap*.76,gap*1.23)){
   let k2=k+range(r,-gap*.12,gap*.12),xs=[];
   for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length],vp=dot(p,v),vq=dot(q,v);
    if((vp<=k2&&vq>k2)||(vq<=k2&&vp>k2)){const f=(k2-vp)/(vq-vp);xs.push(dot(pt(p,q,f),u));}
   }
   xs.sort((a,b)=>a-b);
   for(let i=0;i+1<xs.length;i+=2){
    const span=xs[i+1]-xs[i];if(span<4)continue;
    let cov=Math.max(.12,Math.min(1,coverage+range(r,-.18,.18)-fade*(1-(k2-lo)/(hi-lo))));
    if(r()<.035)continue;
    let start=Math.max(0,Math.min(1-cov,(1-cov)*range(r,.1,.92)+offset)),end=start+cov;
    let x1=xs[i]+Math.max(1.2,span*start),x2=xs[i+1]-Math.max(1.2,span*(1-end));
    if(x2-x1<3)continue;
    const p=[x1*u[0]+k2*v[0],x1*u[1]+k2*v[1]],q=[x2*u[0]+k2*v[0],x2*u[1]+k2*v[1]];
    stroke(c,p,q,r,width*range(r,.7,1.38),grain);
   }
 }
 c.restore();
}
// Each template is an irregular silhouette and a connected set of planes.
const templates=[
 {name:'Granite boulder',aspect:1.36,p:[[0,.75],[.06,.49],[.20,.20],[.39,.08],[.62,.03],[.83,.17],[.96,.42],[1,.73],[.86,.94],[.59,1],[.29,.98],[.08,.91],[.26,.46],[.56,.30],[.79,.48],[.43,.72],[.73,.74]]},
 {name:'River stone',rounded:true,aspect:1.65,p:[[0,.64],[.065,.37],[.20,.16],[.39,.05],[.60,.03],[.82,.13],[.96,.35],[1,.61],[.89,.86],[.62,.98],[.30,.99],[.09,.87],[.23,.46],[.52,.36],[.80,.49],[.42,.78],[.75,.77]]},
 {name:'Fractured rock',aspect:1.15,p:[[0,.82],[.08,.41],[.19,.13],[.36,.04],[.55,.09],[.79,.02],[.91,.29],[1,.69],[.86,.95],[.59,1],[.29,.94],[.07,.98],[.24,.44],[.50,.29],[.81,.43],[.37,.68],[.71,.72]]},
 {name:'Weathered slab',slab:true,aspect:2.15,p:[[0,.76],[.07,.43],[.20,.17],[.37,.10],[.64,.04],[.85,.16],[.96,.35],[1,.60],[.88,.88],[.60,.96],[.30,1],[.06,.91],[.24,.46],[.55,.34],[.80,.43],[.41,.74],[.72,.67]]},
 {name:'Standing stone',aspect:.91,p:[[0,.82],[.035,.52],[.19,.24],[.29,.04],[.55,.01],[.75,.14],[.88,.33],[1,.72],[.84,.96],[.57,1],[.30,.98],[.08,.92],[.27,.42],[.51,.25],[.76,.44],[.40,.71],[.70,.75]]}
];
const faces=[
 {i:[0,1,2,3,12],tone:.07,a:67},
 {i:[3,4,5,13,12],tone:.06,a:25},
 {i:[5,6,14,13],tone:.29,a:58},
 {i:[6,7,8,16,14],tone:.86,a:63},
 {i:[8,9,16],tone:1,a:38},
 {i:[9,10,15,16],tone:.72,a:23},
 {i:[10,11,0,12,15],tone:.30,a:43},
 {i:[12,13,15],tone:.17,a:40},
 {i:[13,14,16,15],tone:.53,a:55}
];
const roundedFaces=[
 {i:[0,1,2,3,4,5,13,12],tone:.08,a:45},
 {i:[5,6,14,13],tone:.29,a:66},
 {i:[6,7,8,16,14],tone:.78,a:72},
 {i:[8,9,10,15,16],tone:.92,a:28},
 {i:[10,11,0,12,15],tone:.34,a:35},
 {i:[12,13,14,16,15],tone:.48,a:52}
];
const slabFaces=[
 {i:[0,1,2,3,4,5,13,12],tone:.06,a:29},
 {i:[5,6,14,13],tone:.34,a:58},
 {i:[6,7,8,16,14],tone:.82,a:66},
 {i:[13,14,16,15,12],tone:.36,a:13},
 {i:[8,9,10,15,16],tone:.9,a:26},
 {i:[10,11,0,12,15],tone:.41,a:17}
];
function shapePath(c,p,round){
 if(!round){path(c,p);return;}
 c.beginPath();c.moveTo(...pt(p[p.length-1],p[0],.8));
 for(let i=0;i<p.length;i++){let a=p[i],b=p[(i+1)%p.length];c.quadraticCurveTo(...a,...pt(a,b,.22));c.lineTo(...pt(a,b,.8));}c.closePath();
}
function shadow(c,x,y,w,h,r,detail,flip){
 let sign=flip?-1:1,poly=[];
 for(let i=0;i<22;i++){let a=i/22*Math.PI*2,m=range(r,.9,1.08);poly.push([x+sign*w*.13+Math.cos(a)*w*.49*m,y+Math.sin(a)*h*.043*m]);}
 hatch(c,poly,r,{angle:flip?153:27,gap:detail?4.6:7,width:1.05,coverage:.83,grain:1});
 hatch(c,poly,r,{angle:flip?32:148,gap:detail?5.5:10,width:.9,coverage:.61,grain:.8});
}
function drawRock(c,rock,r,detail,outline){
 const {x,y,w,h,template,flip}=rock;
 const points=template.p.map(([a,b],i)=>{
  let j=i<12?.022:.035;return [x+(flip?1-a:a)*w+range(r,-j,j)*w+rock.shear*(1-b)*w,y+(b-1)*h+range(r,-j,j)*h];
 });
 const outer=points.slice(0,12),planes=template.rounded?roundedFaces:template.slab?slabFaces:faces; const edgeR=rng(Math.floor(r()*4294967296));
 c.save();c.fillStyle=PAPER;c.strokeStyle=INK;
 shapePath(c,outer,template.rounded);c.fill();
 c.save();shapePath(c,outer,template.rounded);c.clip();
 const tones=planes.map(f=>Math.max(0,Math.min(1,f.tone+range(r,-.075,.075))));
 const aof=a=>flip?180-a:a;
 if(!outline){
  planes.forEach((face,j)=>{
   const poly=face.i.map(i=>points[i]),t=tones[j],a=aof(face.a+range(r,-8,8));
   // Leave the lit planes mostly unmarked. Shadows are built with actual ink lines.
   if(t>.1){
    const spacing=(detail?4.5:8.4)+(1-t)*(detail?8.5:13.2);
    hatch(c,poly,r,{angle:a,gap:spacing,width:detail?1.3:1.75,coverage:.29+t*.64,grain:2.5,fade:.11});
   }
   if(t>.45){
    hatch(c,poly,r,{angle:aof(face.a-77+range(r,-7,7)),gap:(detail?5.9:10)+(1-t)*10,width:detail?1.18:1.55,coverage:.37+t*.49,grain:1.7,fade:.12});
   }
   if(t>.82&&detail){hatch(c,poly,r,{angle:aof(face.a+39),gap:10,width:.85,coverage:.59,grain:1.0});}
   // Fine, broken surface fissures; intentionally off the regular plane seams.
   if(detail&&t<.65&&r()<.76){
    let center=poly.reduce((p,q)=>[p[0]+q[0]/poly.length,p[1]+q[1]/poly.length],[0,0]);
    c.save();path(c,poly);c.clip();
    for(let n=0;n<1+Math.floor(r()*3);n++){
     let p=pt(center,poly[Math.floor(r()*poly.length)],range(r,.19,.65)),ang=range(r,-1.2,1),len=range(r,9,Math.min(w,h)*.09);
     c.lineWidth=range(r,.8,1.5);c.beginPath();c.moveTo(...p);let q=[p[0]+Math.cos(ang)*len*.6,p[1]+Math.sin(ang)*len*.6];c.lineTo(...q);c.lineTo(q[0]+len*.43,q[1]+range(r,-7,7));c.stroke();
    }
    c.restore();
   }
  });
 }
 // Broken plane edges, with varying weight and a few chipped angles.
 const seen=new Set();
 planes.forEach(f=>{for(let i=0;i<f.i.length;i++){
  let a=f.i[i],b=f.i[(i+1)%f.i.length],key=[a,b].sort((a,b)=>a-b).join(',');
  if(seen.has(key)||a<12&&b<12)continue;seen.add(key);
  let p=points[a],q=points[b],n=range(edgeR,.80,1),start=range(edgeR,0,.12);
  if(template.rounded&&!outline&&edgeR()<.6)continue;
  if(!outline&&edgeR()<.55)n*=range(edgeR,.51,.88);
  stroke(c,pt(p,q,start),pt(p,q,n),edgeR,outline?1.6:range(edgeR,1.2,2.0),3.5);
 }});
 c.restore();
 // Ink the silhouette in sections, slightly rough and heavier along the foot.
 if(template.rounded){shapePath(c,outer,true);c.lineWidth=2.9;c.stroke();}
 else for(let i=0;i<outer.length;i++){
   let a=outer[i],b=outer[(i+1)%outer.length],bottom=i>=7,shade=bottom||i===6||i===5;
   const weight=outline?2.6:range(edgeR,shade?3.0:2.1,shade?4.6:3.1);
   const mid=pt(a,b,.48);mid[0]+=range(edgeR,-5,5);mid[1]+=range(edgeR,-4,4);
   stroke(c,a,mid,edgeR,weight,2.2);stroke(c,mid,b,edgeR,weight*range(edgeR,.83,1.08),2.2);
 }
 c.restore();
}
function scene(seed,subject){
 let r=rng(seed),pick=subject==='mix'?['single','single','pair','cluster'][Math.floor(r()*4)]:subject;
 let n=pick==='pair'?2:pick==='cluster'?3:1,flip=r()<.5,rocks=[];
 const make=(x,y,w,ti)=>{const template=templates[ti===undefined?Math.floor(r()*templates.length):ti],h=w/template.aspect*range(r,.89,1.08);return{x,y,w,h,template,flip,shear:range(r,-.07,.07)};};
 if(n===1){let ti=Math.floor(r()*templates.length),t=templates[ti],w=Math.min(range(r,560,780),470*t.aspect);rocks.push(make(600-w/2,range(r,640,680),w,ti));}
 else if(n===2){let w=range(r,485,570),main=make(210,650,w),small=make(210+w*.69,690,range(r,260,360));rocks.push(main,small);}
 else {let a=make(470,590,range(r,365,445)),b=make(180,670,range(r,400,480)),d=make(630,710,range(r,270,370));rocks.push(a,b,d);}
 const top=Math.min(...rocks.map(o=>o.y-o.h)),bottom=Math.max(...rocks.map(o=>o.y));const dy=H*.53-(top+bottom)/2;rocks.forEach(o=>o.y+=dy);
 if(flip)rocks.forEach(o=>{o.x=W-o.x-o.w;});
 return {rocks,pick,flip};
}
function render(c,seed,options={}){
 const detail=options.detail==='detailed',outline=!!options.outline;
 const s=scene(seed,options.subject||'mix'),r=rng((seed^0x8a51cc7)>>>0);
 c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.fillStyle=PAPER;c.fillRect(0,0,W,H);
 c.lineCap='round';c.lineJoin='round';c.strokeStyle=INK;
 if(!outline)for(const rock of s.rocks)shadow(c,rock.x+rock.w*.52,rock.y-2,rock.w,rock.h,r,detail,s.flip);
 // Separate random streams keep the outline and the ink study geometrically identical.
 for(let i=0;i<s.rocks.length;i++)drawRock(c,s.rocks[i],rng((seed+Math.imul(i+1,0x9e3779b1))>>>0),detail,outline);
 c.restore();
 return {title:s.rocks.length===1?s.rocks[0].template.name:s.rocks.length===2?'Two stones':'Boulder group',light:s.flip?'Upper right':'Upper left',count:s.rocks.length};
}
const api={render,scene,rng,W,H};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.InkStones=api;
})(typeof globalThis!=='undefined'?globalThis:this);
