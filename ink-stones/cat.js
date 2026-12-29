/* Ink & Stone: the cat. A small solid model (rounded limbs blended together) is
   posed, turned and lit, then inked with short strokes that follow the fur. */
(function(root){
'use strict';
const base=typeof module!=='undefined'&&module.exports?require('./stones.js'):root.InkStones;
const {pen,hatch,contours,noise,rng,rnd,clamp,mix,unit,dot,PAPER,INK}=base.ink,W=base.W,H=base.H;
const POSES={sit:'sitting',loaf:'loafing',sleep:'sleeping',walk:'walking'},CHOICES=['none','any',...Object.keys(POSES)];
const COATS=['tabby','tabby','black','tuxedo','gray','calico'];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
// Cat space: x is the way it faces, y is up, z is toward its left side. A sitting cat is about 1 tall.
const ell=(part,c,r,k=.05,dir=[-1,-.35,0])=>({t:0,part,c,r,k,dir:unit(dir),R:Math.max(...r)});
const cap=(part,a,b,ra,rb,k=.05)=>({t:1,part,a,b,ra,rb,k,dir:unit(sub(b,a)),R:Math.hypot(...sub(b,a))+Math.max(ra,rb),c:a});
function tube(part,pts,r0,r1,k=.03){const out=[];for(let i=1;i<pts.length;i++){const t=(i-1)/(pts.length-1),u=i/(pts.length-1),q=cap(part,pts[i-1],pts[i],mix(r0,r1,t),mix(r0,r1,u),i===1?k:.012);q.t0=t;q.t1=u;out.push(q);}return out;}
function legs(part,pts,r,k=.05){return tube(part,pts,r[0],r[1],k);}
const HEAD=[ell('head',[0,0,0],[.128,.118,.132],.0,[-1,.1,0]),ell('muzzle',[.098,-.043,0],[.055,.040,.056],.045,[-1,-.2,0]),
 ell('head',[.035,-.045,.066],[.066,.056,.05],.04,[-1,-.2,.5]),ell('head',[.035,-.045,-.066],[.066,.056,.05],.04,[-1,-.2,-.5]),
 {...cap('ear',[-.012,.070,.078],[-.030,.205,.104],.064,.006,.02),flat:[1,0,-.12]},{...cap('ear',[-.012,.070,-.078],[-.030,.205,-.104],.064,.006,.02),flat:[1,0,.12]}];
function pose(name,r){
 const j=()=>rnd(r,-.015,.015),side=r()<.5?-1:1;
 if(name==='loaf')return {height:.62,length:.95,head:[.30,.42+j(),0],pitch:rnd(r,-.06,.04),eyes:r()<.5?'shut':'half',body:[
  ell('body',[-.10,.20,0],[.38,.215,.225],.06),ell('body',[-.27,.19,0],[.22,.20,.235],.08),ell('chest',[.17,.22,0],[.17,.19,.165],.08),cap('chest',[.15,.27,0],[.28,.38,0],.14,.10,.07),
  cap('paw',[.25,.045,.075],[.36,.040,.055],.050,.042,.03),cap('paw',[.25,.045,-.075],[.36,.040,-.055],.050,.042,.03),
  ...tube('tail',[[-.44,.09,.05*side],[-.40,.055,.22*side],[-.20,.05,.285*side],[.02,.05,.27*side],[.13,.048,.225*side]],.052,.034)]};
 if(name==='sleep'){ // curled round, nose tucked against the tail
  const body=[],n=9;for(let i=0;i<n;i++){const t=i/(n-1),a=mix(.55,4.25,t),R=.225;body.push(ell('body',[Math.cos(a)*R,.155+.035*Math.sin(t*Math.PI),Math.sin(a)*R],[.165+.03*Math.sin(t*Math.PI),.155+.05*Math.sin(t*Math.PI),.165+.03*Math.sin(t*Math.PI)],.09,[-Math.sin(a),-.25,Math.cos(a)]));}
  body.push(ell('haunch',[-.05,.17,-.27],[.18,.155,.15],.03,[1,-.4,0]));
  return {height:.42,length:.95,head:[.285,.125,-.045],headYaw:-1.15,pitch:-.22,roll:.12,eyes:'shut',curl:true,body:[...body,
   ...tube('tail',[[-.10,.075,-.38],[.08,.062,-.43],[.26,.058,-.38],[.39,.055,-.25],[.43,.052,-.10]],.056,.036),cap('paw',[.17,.045,-.20],[.24,.042,-.29],.046,.040,.02)]};
 }
 if(name==='walk'){
  const up=r()<.72,tail=up?[[-.42,.50,0],[-.53,.60,.01],[-.575,.76,.02],[-.56,.92,.03],[-.49,1.02,.03],[-.42,1.03,.03]]:[[-.42,.49,0],[-.54,.45,0],[-.66,.36,.02],[-.78,.33,.03],[-.88,.38,.04]];
  return {height:up?1.06:.86,length:1.25,head:[.50,.67+j(),0],pitch:rnd(r,-.12,.02),eyes:'open',body:[
   ell('body',[.0,.445,0],[.36,.140,.120],.05),ell('body',[-.27,.445,0],[.18,.150,.125],.08),ell('chest',[.24,.44,0],[.17,.155,.120],.08),cap('chest',[.28,.50,0],[.46,.63,0],.115,.085,.07),
   ...legs('leg',[[.25,.37,.070],[.33,.20,.072],[.42,.045,.070]],[.070,.040]),ell('paw',[.450,.032,.070],[.052,.032,.040],.02),
   ...legs('leg',[[.23,.37,-.070],[.17,.21,-.072],[.10,.05,-.070]],[.070,.040]),ell('paw',[.130,.032,-.070],[.052,.032,.040],.02),
   ell('haunch',[-.29,.38,.075],[.125,.140,.070],.05,[.1,-1,0]),ell('haunch',[-.29,.38,-.075],[.125,.140,.070],.05,[.1,-1,0]),
   ...legs('leg',[[-.28,.33,.082],[-.33,.215,.080],[-.47,.150,.078],[-.50,.045,.075]],[.082,.036]),ell('paw',[-.465,.032,.075],[.052,.032,.040],.02),
   ...legs('leg',[[-.25,.33,-.082],[-.17,.215,-.080],[-.23,.130,-.078],[-.19,.045,-.075]],[.082,.036]),ell('paw',[-.155,.032,-.075],[.052,.032,.040],.02),
   ...tube('tail',tail,.046,.030,.05)]};
 }
 return {height:1.0,length:.72,head:[.13,.775+j(),0],pitch:rnd(r,-.05,.10),eyes:'open',body:[
  ell('body',[-.13,.24,0],[.215,.225,.190],.05,[-.3,-1,0]),cap('body',[-.10,.30,0],[.055,.575,0],.185,.118,.09),ell('chest',[.075,.44,0],[.125,.185,.125],.08,[.1,-1,0]),cap('chest',[.05,.56,0],[.10,.70,0],.115,.088,.06),
  ell('haunch',[-.075,.17,.150],[.185,.170,.085],.035,[.2,-1,0]),ell('haunch',[-.075,.17,-.150],[.185,.170,.085],.035,[.2,-1,0]),
  cap('paw',[.02,.040,.185],[.155,.036,.180],.040,.036,.03),cap('paw',[.02,.040,-.185],[.155,.036,-.180],.040,.036,.03),
  ...legs('leg',[[.115,.42,.068],[.150,.22,.066],[.165,.045,.062]],[.070,.041],.05),...legs('leg',[[.115,.42,-.068],[.150,.22,-.066],[.165,.045,-.062]],[.070,.041],.05),
  ell('paw',[.195,.032,.062],[.056,.033,.043],.02),ell('paw',[.195,.032,-.062],[.056,.033,.043],.02),
  ...tube('tail',[[-.31,.075,0],[-.37,.050,.13*side],[-.27,.044,.27*side],[-.08,.042,.315*side],[.09,.040,.295*side],[.17,.040,.24*side]],.050,.032)]};
}
function sdf(o,p){
 let q=p;if(o.flat){const n=o.flat,d=dot(sub(p,o.c),n)*1.9;q=[p[0]+n[0]*d,p[1]+n[1]*d,p[2]+n[2]*d];}
 if(o.t===0){const x=(q[0]-o.c[0])/o.r[0],y=(q[1]-o.c[1])/o.r[1],z=(q[2]-o.c[2])/o.r[2],k0=Math.sqrt(x*x+y*y+z*z);if(k0<1e-6)return -Math.min(...o.r);const a=x/o.r[0],b=y/o.r[1],d=z/o.r[2];return k0*(k0-1)/Math.sqrt(a*a+b*b+d*d);}
 const b=sub(o.b,o.a),v=sub(q,o.a),t=clamp(dot(v,b)/dot(b,b));return (Math.hypot(v[0]-b[0]*t,v[1]-b[1]*t,v[2]-b[2]*t)-mix(o.ra,o.rb,t))*(o.flat?.5:1);
}
// Draw a cat whose feet rest at (x,y). `size` is the pixel height of a sitting cat.
function render(c,seed,o){
 // The curled pose is modeled facing left; turned around, it is drawn through a mirror.
 const mirror=o.pose==='sleep'&&(o.face||1)>0;if(mirror)o={...o,face:-1,flip:!o.flip};
 const r=rng((seed^0xca7)>>>0),ink=INK[o.color]||INK.black,detail=o.detail==='detailed',outline=!!o.outline,
  name=o.pose,P=pose(name,r),coat=COATS[Math.floor(r()*COATS.length)],size=o.size,pitch=o.pitch??.22,
  dir=o.face||1,turn=name==='walk'?rnd(r,-.32,.62):name==='sleep'?rnd(r,-.35,.35):rnd(r,.30,1.05),yaw=dir>0?turn:Math.PI-turn;
 // The cat turns its body one way and its face a little more toward the viewer.
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 // x' right, y' up, z' toward the viewer.
 const R=[cy,0,-sy],U=[-sy*sp,cp,-cy*sp],F=[sy*cp,sp,cy*cp];
 const wantView=clamp(Math.PI/2-turn,-.2,1.25)*rnd(r,.25,.8),hy=P.curl?P.headYaw:(dir>0?1:-1)*wantView,hc=Math.cos(hy),hs=Math.sin(hy),hp=P.pitch||0,pc=Math.cos(hp),ps=Math.sin(hp);
 const HX=[hc*pc,ps,hs*pc],HZ=[-hs,0,hc],HY=cross(HZ,HX);
 const toHead=p=>{const d=sub(p,P.head);return [dot(d,HX),dot(d,HY),dot(d,HZ)];},fromHead=q=>[0,1,2].map(i=>P.head[i]+HX[i]*q[0]+HY[i]*q[1]+HZ[i]*q[2]),
  headDir=q=>[0,1,2].map(i=>HX[i]*q[0]+HY[i]*q[1]+HZ[i]*q[2]);
 let hit=null;
 function dist(p){
  let d=1e3,best=1e3;hit=null;
  for(const q of P.body){const e=sdf(q,p),k=q.k;if(e<best){best=e;hit=q;}if(k>0){const h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*.25;}else d=Math.min(d,e);}
  const hd=Math.hypot(p[0]-P.head[0],p[1]-P.head[1],p[2]-P.head[2]);
  if(hd<.42){const ph=toHead(p);let g=1e3,gb=1e3,gh=null;for(const q of HEAD){const e=sdf(q,ph),k=q.k;if(e<gb){gb=e;gh=q;}if(k>0){const h=Math.max(k-Math.abs(g-e),0)/k;g=Math.min(g,e)-h*h*k*.25;}else g=Math.min(g,e);}
   if(gb<best)hit=gh;const k=P.curl?.012:.035,h=Math.max(k-Math.abs(d-g),0)/k;d=Math.min(d,g)-h*h*k*.25;}
  else d=Math.min(d,hd-.24);
  return d;
 }
 // ---- Trace the solid into a small raster. ----
 const cell=2,ext=1.15*size,cols=Math.ceil(ext*2/cell),rows=Math.ceil(1.75*size/cell),x0=Math.round(o.x-ext),y0=Math.round(o.y-1.32*size),n=cols*rows,
  part=new Array(n).fill(null),depth=new Float32Array(n).fill(-9),norm=new Array(n),tone=new Float32Array(n).fill(-1),fur=new Float32Array(n);
 const L=o.flip?[.62,.62,.48]:[-.62,.62,.48],sgn=o.flip?-1:1,at=(x,y)=>{const i=Math.floor((x-x0)/cell),j=Math.floor((y-y0)/cell);return i<0||j<0||i>=cols||j>=rows?-1:j*cols+i;};
 const PNT=(vx,vy,z)=>[R[0]*vx+U[0]*vy+F[0]*z,U[1]*vy+F[1]*z,R[2]*vx+U[2]*vy+F[2]*z];
 const patch=rnd(r,0,99);
 function coatAt(q,p){
  const h=HEAD.includes(q),e=h?toHead(p):p,wave=noise(p[0]*9+patch,p[1]*9+p[2]*5,seed);
  if(coat==='black')return q.part==='muzzle'?.42:.56;
  if(coat==='gray')return .20+wave*.06;
  if(coat==='tuxedo'){if(q.part==='paw'||q.part==='muzzle')return -.1;if(q.part==='chest'&&(P.curl||e[0]>(name==='sit'?.10:.25))&&Math.abs(p[2])<.085)return -.1;if(h&&Math.abs(e[2])<.028&&e[0]>.05)return -.1;return .52;}
  if(coat==='calico'){const v=noise(p[0]*4.2+patch,p[1]*4.2+p[2]*3.1,seed);return q.part==='paw'||q.part==='muzzle'?-.05:v>.16?.52:v<-.26?.24:-.03;}
  // Tabby: ribs of dark across the back, rings on tail and legs, bars on the brow.
  let s=0;if(h)s=q.part==='muzzle'?-.3:e[1]>.045?Math.cos(e[2]*88):Math.cos(e[1]*78+Math.abs(e[2])*20)*(Math.abs(e[2])>.06?1:0);
  else if(q.part==='tail'){const b=sub(q.b,q.a),t=clamp(dot(sub(p,q.a),b)/dot(b,b));s=Math.sin(mix(q.t0,q.t1,t)*46);}
  else if(q.part==='leg')s=Math.sin(p[1]*62+wave);else if(q.part==='paw'||q.part==='chest')s=-.2;
  else if(P.curl){const a=Math.atan2(p[2],p[0]);s=Math.sin(a*11+wave*1.8);}else if(name==='sit')s=Math.sin(p[1]*36+p[0]*14+wave*1.7);else s=Math.sin(p[0]*36+p[1]*7+wave*1.7);
  return .09+.36*clamp((s-.05)*1.8);
 }
 const N=p=>{const e=.006,d=dist(p);return unit([dist([p[0]+e,p[1],p[2]])-d,dist([p[0],p[1]+e,p[2]])-d,dist([p[0],p[1],p[2]+e])-d]);};
 let top=1e9,left=1e9,right=-1e9,bottom=-1e9;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const vx=(x0+(i+.5)*cell-o.x)/size,vy=(o.y-y0-(j+.5)*cell)/size;let z=1.1,ok=false;
  for(let k=0;k<54&&z>-1.1;k++){const d=dist(PNT(vx,vy,z));if(d<.0035){ok=true;break;}z-=Math.max(.003,d*.86);}
  if(!ok)continue;
  const p=PNT(vx,vy,z);if(p[1]<-.012)continue;dist(p);const q=hit;if(!q)continue;
  const m=N(p),w=j*cols+i,nx=dot(m,R),ny=dot(m,U),nz=dot(m,F),lit=nx*L[0]+ny*L[1]+nz*L[2];
  part[w]=q;depth[w]=z;norm[w]=m;top=Math.min(top,y0+j*cell);bottom=Math.max(bottom,y0+j*cell);left=Math.min(left,x0+i*cell);right=Math.max(right,x0+i*cell);
  tone[w]=outline?.3:clamp(.38-.52*lit+coatAt(q,p)+.10*clamp(1-p[1]/.10)+.07*noise(vx*16,vy*16,seed));
  // Lie of the coat: along each limb, flattened onto the surface.
  const isHead=HEAD.includes(q);let f=isHead?headDir(q.dir):q.dir;const l=dot(f,m);f=[f[0]-m[0]*l,f[1]-m[1]*l-.12,f[2]-m[2]*l];fur[w]=Math.atan2(-dot(f,U),dot(f,R));
 }
 c.save();c.setTransform(mirror?-1:1,0,0,1,mirror?2*o.x:0,0);c.lineCap='round';c.lineJoin='round';c.strokeStyle=ink;c.fillStyle=ink;
 // ---- Ground shadow, before the cat covers it. ----
 if(!outline){
  const w=(right-left)/2,mx=(left+right)/2+sgn*w*.42,my=o.y+size*(name==='sleep'?.06:.02),rx=w*1.12,ry=size*(.08+.34*sp);
  const shade=(x,y)=>{if(o.on&&!o.on(mirror?2*o.x-x:x,y))return -1;const d=Math.hypot((x-mx)/rx,(y-my)/ry);return clamp((1.12-d)*1.7)*.9+.12*noise(x*.05,y*.08,seed);};
  const box=[mx-rx*1.15,my-ry*1.2,mx+rx*1.15,Math.min(H-8,my+ry*1.2)];
  hatch(c,box,shade,r,{angle:-14*sgn,gap:detail?4.3:6.2,width:1.6,threshold:.28,min:4,step:2.5});
  hatch(c,box,shade,r,{angle:33*sgn,gap:detail?4.2:6.2,width:1.6,threshold:.58,min:3,step:2.5});
 }
 c.fillStyle=PAPER;for(let j=0;j<rows;j++){let s=-1;for(let i=0;i<=cols;i++){const on=i<cols&&part[j*cols+i];if(on&&s<0)s=i;else if(!on&&s>=0){c.fillRect(x0+s*cell-1,y0+j*cell-1,(i-s)*cell+2,cell+2);s=-1;}}}
 c.fillStyle=ink;
 const proj=q=>{const p=fromHead(q),v=[dot(p,R),dot(p,U),dot(p,F)];return [o.x+v[0]*size,o.y-v[1]*size,v[2]];},facing=m=>dot(headDir(unit(m)),F),k=clamp(size/190,.6,1.4);
 const eyeAt=s=>[.112,.022,.056*s],eyes=[-1,1].filter(s=>facing([.86,.05,.42*s])>.18);
 const keep=(x,y)=>{for(const s of eyes){const p=proj(eyeAt(s));if(Math.hypot(x-p[0],y-p[1])<size*.034)return false;}return true;};
 if(!outline){
  const test=(x,y)=>{const w=at(x,y);return w<0||!part[w]?-1:keep(x,y)?tone[w]:0;};
  // Fur: short tapered strokes, thickening into the dark of the coat.
  const area=part.reduce((a,b)=>a+(b?1:0),0)*cell*cell,count=Math.round(area/(detail?8.2:14));
  for(let i=0;i<count;i++){
   const x=rnd(r,left,right),y=rnd(r,top,bottom),t=test(x,y);if(t<.10||r()>Math.pow(t,1.25)*1.35)continue;
   const w=at(x,y),a=fur[w]+rnd(r,-.22,.22),l=(HEAD.includes(part[w])?rnd(r,3,6.5):rnd(r,5,12.5))*k,e=[x+Math.cos(a)*l,y+Math.sin(a)*l];
   if(test(...e)<.05||Math.abs(depth[at(...e)]-depth[w])>.09)continue;pen(c,[x,y],e,r,mix(.75,1.9,t)*Math.sqrt(k),1);
  }
  const box=[left,top,right,bottom],a=48*-sgn;
  hatch(c,box,test,r,{angle:a,gap:detail?3.8:5.6,width:1.25,threshold:.60,min:4,step:2,short:true});
  hatch(c,box,test,r,{angle:a+72,gap:detail?3.8:5.6,width:1.35,threshold:.80,min:3,step:2,short:true});
 }
 // ---- Contours: the silhouette, then the folds where one form passes another. ----
 c.save();c.translate(x0,y0);contours(c,(i,j)=>i>=0&&j>=0&&i<cols&&j<rows&&!!part[j*cols+i],cols,rows,cell,r,(x,y)=>{const w=at(x+x0+3*sgn,y+y0+3);return (outline?2.1:1.6+(w>=0&&tone[w]>.5?1.1:.2))*Math.sqrt(k);},1.6,true);c.restore();
 const line=(outline?2.0:1.75)*Math.sqrt(k),folds=[],near=new Map(),keyOf=(x,y)=>Math.floor(x/6)+','+Math.floor(y/6);
 for(let j=2;j<rows-2;j++)for(let i=2;i<cols-2;i++){
  const w=j*cols+i;if(!part[w])continue;
  for(const g of [1,cols]){const v=w+g;if(!part[v])continue;
   if(Math.abs(depth[w]-depth[v])<(outline?.045:.062)&&dot(norm[w],norm[v+g]||norm[v])>(outline?.72:.45))continue;
   const q=[x0+(i+.5)*cell+(g===1?cell/2:0),y0+(j+.5)*cell+(g===1?0:cell/2)];folds.push(q);const key=keyOf(...q);if(!near.has(key))near.set(key,[]);near.get(key).push(q);}
 }
 // Averaging neighbors turns the raster steps into a line.
 for(const q of folds){
  let sx=0,sy2=0,m=0;for(let a=-6;a<=6;a+=6)for(let b=-6;b<=6;b+=6)for(const e of near.get(keyOf(q[0]+a,q[1]+b))||[])if(Math.hypot(e[0]-q[0],e[1]-q[1])<6){sx+=e[0];sy2+=e[1];m++;}
  if(m<4||!keep(q[0],q[1]))continue;c.beginPath();c.arc(sx/m,sy2/m,line*.55,0,7);c.fill();
 }
 // ---- Face. ----
 const poly=(pts,close=true)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));if(close)c.closePath();},line3=(pts,w)=>{c.lineWidth=w;poly(pts.map(proj),false);c.stroke();};
 const dark=coat==='black'||coat==='tuxedo';
 for(const s of eyes){
  const e=eyeAt(s),ring=(a,b,oy=0)=>{const q=[];for(let i=0;i<14;i++){const t=i/14*Math.PI*2,z=Math.cos(t)*a,y=Math.sin(t)*b+oy;q.push(proj([e[0]+.012-Math.abs(z)*.25-(z*s>0?z*s*.6:0),e[1]+y+z*s*.22,e[2]+z]));}return q;};
  if(P.eyes==='shut'){const q=[];for(let i=0;i<=8;i++){const t=i/8*2-1;q.push([e[0]+.012-(t*s>0?t*s*.02:0),e[1]-.012+.013*t*t+t*s*.006,e[2]+t*.030]);}if(dark&&!outline){c.strokeStyle=PAPER;line3(q,4.2*k);c.strokeStyle=ink;}line3(q,1.9*k);continue;}
  const open=P.eyes==='half'?.012:.0205;c.fillStyle=PAPER;poly(ring(.034,open+.008));c.fill();c.fillStyle=ink;poly(ring(.029,open));c.fillStyle=PAPER;c.fill();c.lineWidth=1.7*k;c.stroke();c.fillStyle=ink;
  poly(ring(.0095,open*.95));c.fill();
 }
 if(facing([1,-.1,0])>.05){
  const ns=[[.155,-.022,-.015],[.155,-.022,.015],[.158,-.040,0]].map(proj);if(dark&&!outline){c.fillStyle=PAPER;c.strokeStyle=PAPER;c.lineWidth=3*k;poly(ns);c.stroke();c.strokeStyle=ink;c.fillStyle=ink;}poly(ns);c.fill();
  const mouth=s=>line3([[.158,-.040,0],[.155,-.056,.001*s],[.150,-.064,.012*s],[.138,-.062,.026*s]],1.3*k);if(facing([.8,-.1,.6])>.1)mouth(1);if(facing([.8,-.1,-.6])>.1)mouth(-1);
 }
 for(const s of [-1,1]){
  if(facing([.55,0,s])<-.25)continue;
  for(let i=0;i<3;i++){const a=proj([.125,-.045-.008*i,.040*s]),b=proj([.10+.02*i,-.025-.035*i,(.215)*s]);c.lineWidth=.95*k;for(const [col,w] of dark&&!outline?[[PAPER,2.1],[ink,.8]]:[[ink,.95]]){c.strokeStyle=col;c.lineWidth=w*k;c.beginPath();c.moveTo(a[0],a[1]);c.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2-size*.012,b[0],b[1]);c.stroke();}c.strokeStyle=ink;}
  if(facing([1,.2,.1*s])>.1&&facing([1,.1,s*.2])>.12){const q=[[.030,.105,.064*s],[.018,.176,.099*s],[.012,.100,.112*s]];line3(q,1.2*k);if(!outline)for(let i=0;i<5;i++){const t=i/5;line3([[.028,.106,mix(.066,.106,t)*s],[.022,mix(.150,.135,t),mix(.086,.108,t)*s]],1.1*k);}}
 }
 c.restore();
 return {pose:name,label:'a '+POSES[name]+' '+({tabby:'tabby cat',black:'black cat',tuxedo:'tuxedo cat',gray:'gray cat',calico:'calico cat'})[coat],coat,box:mirror?[2*o.x-right,top,2*o.x-left,bottom]:[left,top,right,bottom]};
}
const api={render,POSES,CHOICES};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.InkCat=api;
})(typeof globalThis!=='undefined'?globalThis:this);
