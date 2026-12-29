/* Ink & Stone: the cat. A small solid model (rounded limbs blended together) is
   posed, turned and lit, then inked with short strokes that follow the fur. */
(function(root){
'use strict';
const base=typeof module!=='undefined'&&module.exports?require('./stones.js'):root.InkStones;
const {pen,hatch,contours,noise,rng,rnd,clamp,mix,unit,dot,PAPER,INK}=base.ink,W=base.W,H=base.H;
const POSES={sit:'sitting',loaf:'loafing',sleep:'sleeping',walk:'walking'},CHOICES=['none','any',...Object.keys(POSES)];
const COATS=['tabby','tabby','tabby','gray','tuxedo','black','calico'];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
// Cat space: x is the way it faces, y is up, z is toward its left side. A sitting cat is about 1 tall.
const ell=(part,c,r,k=.05,dir=[-1,-.35,0])=>({t:0,part,c,r,k,dir:unit(dir),R:Math.max(...r)});
const cap=(part,a,b,ra,rb,k=.05)=>({t:1,part,a,b,ra,rb,k,dir:unit(sub(b,a)),R:Math.hypot(...sub(b,a))+Math.max(ra,rb),c:a});
function tube(part,pts,r0,r1,k=.03){const out=[];for(let i=1;i<pts.length;i++){const t=(i-1)/(pts.length-1),u=i/(pts.length-1),q=cap(part,pts[i-1],pts[i],mix(r0,r1,t),mix(r0,r1,u),i===1?k:.012);q.t0=t;q.t1=u;out.push(q);}return out;}
function legs(part,pts,r,k=.05){return tube(part,pts,r[0],r[1],k);}
// Kitten proportions: a big round head, large ears, a short muzzle.
const HS=1.52,HEAD=[ell('head',[0,0,0],[.120,.114,.150],.0,[-1,.25,0]),ell('muzzle',[.092,-.054,0],[.048,.040,.052],.04,[-1,-.3,0]),
 ell('head',[.026,-.038,.078],[.068,.066,.066],.04,[-.6,-.25,.8]),ell('head',[.026,-.038,-.078],[.068,.066,.066],.04,[-.6,-.25,-.8]),
 {...cap('ear',[-.010,.046,.094],[-.026,.180,.170],.080,.005,.02),flat:[1,0,-.18]},{...cap('ear',[-.010,.046,-.094],[-.026,.180,-.170],.080,.005,.02),flat:[1,0,.18]}];
function pose(name,r){
 const j=()=>rnd(r,-.015,.015),side=r()<.5?-1:1;
 if(name==='loaf')return {height:.62,length:.95,head:[.31,.48+j(),0],pitch:rnd(r,-.06,.04),eyes:r()<.5?'shut':'half',body:[
  ell('body',[-.10,.20,0],[.38,.215,.225],.06),ell('body',[-.27,.19,0],[.22,.20,.235],.08),ell('chest',[.17,.22,0],[.17,.19,.165],.08),cap('chest',[.15,.27,0],[.28,.38,0],.14,.10,.07),
  cap('paw',[.25,.045,.075],[.36,.040,.055],.050,.042,.03),cap('paw',[.25,.045,-.075],[.36,.040,-.055],.050,.042,.03),
  ...tube('tail',[[-.44,.09,.05*side],[-.40,.055,.22*side],[-.20,.05,.285*side],[.02,.05,.27*side],[.13,.048,.225*side]],.052,.034)]};
 if(name==='sleep'){ // curled round, nose tucked against the tail
  const body=[],n=9;for(let i=0;i<n;i++){const t=i/(n-1),a=mix(.55,4.25,t),R=.225;body.push(ell('body',[Math.cos(a)*R,.155+.035*Math.sin(t*Math.PI),Math.sin(a)*R],[.165+.03*Math.sin(t*Math.PI),.155+.05*Math.sin(t*Math.PI),.165+.03*Math.sin(t*Math.PI)],.09,[-Math.sin(a),-.25,Math.cos(a)]));}
  body.push(ell('haunch',[-.05,.17,-.27],[.18,.155,.15],.03,[1,-.4,0]));
  return {height:.42,length:.95,head:[.31,.185,-.07],headYaw:-1.15,pitch:-.22,roll:.12,eyes:'shut',curl:true,body:[...body,
   ...tube('tail',[[-.10,.075,-.38],[.08,.062,-.43],[.26,.058,-.38],[.39,.055,-.25],[.43,.052,-.10]],.056,.036),cap('paw',[.17,.045,-.20],[.24,.042,-.29],.046,.040,.02)]};
 }
 if(name==='walk'){
  const up=r()<.72,tail=up?[[-.42,.50,0],[-.53,.60,.01],[-.575,.76,.02],[-.56,.92,.03],[-.49,1.02,.03],[-.42,1.03,.03]]:[[-.42,.49,0],[-.54,.45,0],[-.66,.36,.02],[-.78,.33,.03],[-.88,.38,.04]];
  return {height:up?1.06:.86,length:1.25,head:[.54,.73+j(),0],pitch:rnd(r,-.12,.02),eyes:'open',body:[
   ell('body',[.0,.445,0],[.36,.140,.120],.05),ell('body',[-.27,.445,0],[.18,.150,.125],.08),ell('chest',[.24,.44,0],[.17,.155,.120],.08),cap('chest',[.28,.50,0],[.46,.63,0],.115,.085,.07),
   ...legs('leg',[[.25,.37,.070],[.33,.20,.072],[.42,.045,.070]],[.070,.040]),ell('paw',[.450,.032,.070],[.052,.032,.040],.02),
   ...legs('leg',[[.23,.37,-.070],[.17,.21,-.072],[.10,.05,-.070]],[.070,.040]),ell('paw',[.130,.032,-.070],[.052,.032,.040],.02),
   ell('haunch',[-.29,.38,.075],[.125,.140,.070],.05,[.1,-1,0]),ell('haunch',[-.29,.38,-.075],[.125,.140,.070],.05,[.1,-1,0]),
   ...legs('leg',[[-.28,.33,.082],[-.33,.215,.080],[-.47,.150,.078],[-.50,.045,.075]],[.082,.036]),ell('paw',[-.465,.032,.075],[.052,.032,.040],.02),
   ...legs('leg',[[-.25,.33,-.082],[-.17,.215,-.080],[-.23,.130,-.078],[-.19,.045,-.075]],[.082,.036]),ell('paw',[-.155,.032,-.075],[.052,.032,.040],.02),
   ...tube('tail',tail,.046,.030,.05)]};
 }
 return {height:1.0,length:.72,head:[.13,.755+j(),0],pitch:rnd(r,.0,.16),roll:rnd(r,-.24,.24),eyes:'open',body:[
  ell('body',[-.13,.24,0],[.215,.225,.190],.05,[-.3,-1,0]),cap('body',[-.10,.30,0],[.045,.56,0],.195,.145,.09),ell('chest',[.075,.44,0],[.125,.185,.125],.08,[.1,-1,0]),cap('chest',[.05,.54,0],[.10,.68,0],.135,.120,.06),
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
  dir=o.face||1,turn=name==='walk'?rnd(r,-.32,.62):name==='sleep'?rnd(r,-.30,.30):name==='sit'?rnd(r,.80,1.28):rnd(r,.35,.95),yaw=dir>0?turn:Math.PI-turn;
 // The cat turns its body one way and its face a little more toward the viewer.
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 // x' right, y' up, z' toward the viewer.
 const R=[cy,0,-sy],U=[-sy*sp,cp,-cy*sp],F=[sy*cp,sp,cy*cp];
 const wantView=clamp(Math.PI/2-turn,-.2,1.25)*rnd(r,.55,.95),hy=P.curl?P.headYaw:(dir>0?1:-1)*wantView,hc=Math.cos(hy),hs=Math.sin(hy),hp=P.pitch||0,pc=Math.cos(hp),ps=Math.sin(hp);
 const HX=[hc*pc,ps,hs*pc],H0=[-hs,0,hc],V0=cross(H0,HX),ro=P.roll||0,HZ=[0,1,2].map(i=>H0[i]*Math.cos(ro)+V0[i]*Math.sin(ro)),HY=cross(HZ,HX);
 const toHead=p=>{const d=sub(p,P.head);return [dot(d,HX)/HS,dot(d,HY)/HS,dot(d,HZ)/HS];},fromHead=q=>[0,1,2].map(i=>P.head[i]+(HX[i]*q[0]+HY[i]*q[1]+HZ[i]*q[2])*HS),
  headDir=q=>[0,1,2].map(i=>HX[i]*q[0]+HY[i]*q[1]+HZ[i]*q[2]);
 let hit=null;
 function dist(p){
  let d=1e3,best=1e3;hit=null;
  for(const q of P.body){const e=sdf(q,p),k=q.k;if(e<best){best=e;hit=q;}if(k>0){const h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*.25;}else d=Math.min(d,e);}
  const hd=Math.hypot(p[0]-P.head[0],p[1]-P.head[1],p[2]-P.head[2]);
  if(hd<.56){const ph=toHead(p);let g=1e3,gb=1e3,gh=null;for(const q of HEAD){const e=sdf(q,ph)*HS,k=q.k;if(e<gb){gb=e;gh=q;}if(k>0){const h=Math.max(k-Math.abs(g-e),0)/k;g=Math.min(g,e)-h*h*k*.25;}else g=Math.min(g,e);}
   if(gb<best)hit=gh;const k=P.curl?.012:.035,h=Math.max(k-Math.abs(d-g),0)/k;d=Math.min(d,g)-h*h*k*.25;}
  else d=Math.min(d,hd-.38);
  return d;
 }
 // ---- Trace the solid into a small raster. ----
 const cell=1.5,ext=1.15*size,cols=Math.ceil(ext*2/cell),rows=Math.ceil(1.85*size/cell),x0=Math.round(o.x-ext),y0=Math.round(o.y-1.42*size),n=cols*rows,
  part=new Array(n).fill(null),depth=new Float32Array(n).fill(-9),norm=new Array(n),tone=new Float32Array(n).fill(-1),fur=new Float32Array(n);
 const L=o.flip?[.62,.62,.48]:[-.62,.62,.48],sgn=o.flip?-1:1,at=(x,y)=>{const i=Math.floor((x-x0)/cell),j=Math.floor((y-y0)/cell);return i<0||j<0||i>=cols||j>=rows?-1:j*cols+i;};
 const PNT=(vx,vy,z)=>[R[0]*vx+U[0]*vy+F[0]*z,U[1]*vy+F[1]*z,R[2]*vx+U[2]*vy+F[2]*z];
 const patch=rnd(r,0,99);
 function coatAt(q,p){
  const h=HEAD.includes(q),e=h?toHead(p):p,wave=noise(p[0]*9+patch,p[1]*9+p[2]*5,seed);
  if(coat==='black')return q.part==='muzzle'?.42:.56;
  if(coat==='tuxedo'){if(q.part==='paw'||q.part==='muzzle')return -.1;if(q.part==='chest'&&(P.curl||e[0]>(name==='sit'?.10:.25))&&Math.abs(p[2])<.085)return -.1;if(h&&Math.abs(e[2])<.028&&e[0]>.05)return -.1;return .52;}
  if(coat==='calico'){const v=noise(p[0]*4.2+patch,p[1]*4.2+p[2]*3.1,seed);return q.part==='paw'||q.part==='muzzle'?-.05:v>.16?.52:v<-.26?.24:-.03;}
  if(coat==='gray'&&!h)return .22+wave*.06;
  // Tabby with a pale bib: ribs across the back, rings on tail and legs, bars on the brow.
  if(q.part==='chest'&&(P.curl||e[0]>(name==='sit'?.06:.22))&&Math.abs(p[2])<.10)return -.16;
  if(h&&coat!=='calico'){ // the face: pale spectacles and muzzle, dark temples, bars running up the brow
   const z=Math.abs(e[2]),y=e[1],near=Math.hypot(z-.064,y-.016);
   if(q.part==='muzzle'||y<-.062&&z<.075)return -.10;if(q.part==='ear')return .20;if(near<.054)return -.12;
   if(y>.052)return z<.010?-.05:.12+.44*clamp(Math.cos((z-.034)*96)*1.6);
   if(z>.088)return .20+.34*clamp(Math.sin(y*66+z*30+wave)*1.5);
   return z<.022?.14:.10;}
  let s=0;if(h)s=q.part==='muzzle'?-.5:q.part==='ear'?.25:e[1]>.058?Math.cos(e[2]*92+wave*.6)*1.1:Math.abs(e[2])>.092?.55*Math.cos(e[1]*82+Math.abs(e[2])*26):-.25;
  else if(q.part==='tail'){const b=sub(q.b,q.a),t=clamp(dot(sub(p,q.a),b)/dot(b,b));s=Math.sin(mix(q.t0,q.t1,t)*46);}
  else if(q.part==='leg')s=Math.sin(p[1]*62+wave);else if(q.part==='paw'||q.part==='chest')s=-.2;
  else if(P.curl){const a=Math.atan2(p[2],p[0]);s=Math.sin(a*11+wave*1.8);}else if(name==='sit')s=Math.sin(p[1]*36+p[0]*14+wave*1.7);else s=Math.sin(p[0]*36+p[1]*7+wave*1.7);
  return s<-.2&&h?-.08:.13+.42*clamp((s-.05)*1.8);
 }
 const N=p=>{const e=.006,d=dist(p);return unit([dist([p[0]+e,p[1],p[2]])-d,dist([p[0],p[1]+e,p[2]])-d,dist([p[0],p[1],p[2]+e])-d]);};
 let top=1e9,left=1e9,right=-1e9,bottom=-1e9;
 // A coarse pass finds which small blocks the cat can touch, and how near, so empty paper costs nothing.
 const BL=6,bc=Math.ceil(cols/BL),starts=new Float32Array(bc*Math.ceil(rows/BL)).fill(-9),slack=BL*cell/size*.72+.012;
 for(let j=0;j*BL<rows;j++)for(let i=0;i<bc;i++){const vx=(x0+(i+.5)*BL*cell-o.x)/size,vy=(o.y-y0-(j+.5)*BL*cell)/size;for(let z=1.1,n=0;n<70&&z>-1.1;n++){const d=dist(PNT(vx,vy,z));if(d<slack){starts[j*bc+i]=z+slack;break;}z-=Math.max(.01,(d-slack)*.86+.004);}}
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const from=starts[Math.floor(j/BL)*bc+Math.floor(i/BL)];if(from<-2)continue;
  const vx=(x0+(i+.5)*cell-o.x)/size,vy=(o.y-y0-(j+.5)*cell)/size;let z=from,ok=false;
  for(let k=0;k<54&&z>-1.1;k++){const d=dist(PNT(vx,vy,z));if(d<.0035){ok=true;break;}z-=Math.max(.003,d*.86);}
  if(!ok)continue;
  const p=PNT(vx,vy,z);if(p[1]<-.012)continue;dist(p);const q=hit;if(!q)continue;
  const m=N(p),w=j*cols+i,nx=dot(m,R),ny=dot(m,U),nz=dot(m,F),lit=nx*L[0]+ny*L[1]+nz*L[2];
  part[w]=q;depth[w]=z;norm[w]=m;top=Math.min(top,y0+j*cell);bottom=Math.max(bottom,y0+j*cell);left=Math.min(left,x0+i*cell);right=Math.max(right,x0+i*cell);
  tone[w]=outline?.3:clamp(.38-.52*lit+coatAt(q,p)+.10*clamp(1-p[1]/.10)+.07*noise(vx*16,vy*16,seed));
  // Lie of the coat: along each limb, flattened onto the surface.
  const isHead=HEAD.includes(q);let f=isHead?headDir(q.part==='ear'?q.dir:unit(sub(toHead(p),[.15,-.015,0]))):q.dir;const l=dot(f,m);f=[f[0]-m[0]*l,f[1]-m[1]*l-.12,f[2]-m[2]*l];fur[w]=Math.atan2(-dot(f,U),dot(f,R));
 }
 c.save();const px=o.scale||1;c.setTransform(mirror?-px:px,0,0,px,mirror?2*o.x*px:0,0);c.lineCap='round';c.lineJoin='round';c.strokeStyle=ink;c.fillStyle=ink;
 // ---- Ground shadow, before the cat covers it. ----
 if(!outline){
  const w=(right-left)/2,mx=(left+right)/2+sgn*w*.42,my=o.y+size*(name==='sleep'?.06:.02),rx=w*1.12,ry=size*(.08+.34*sp);
  const shade=(x,y)=>{if(o.on&&!o.on(mirror?2*o.x-x:x,y))return -1;const d=Math.hypot((x-mx)/rx,(y-my)/ry);return clamp((1.12-d)*1.7)*.9+.12*noise(x*.05,y*.08,seed);};
  const box=[mx-rx*1.15,my-ry*1.2,mx+rx*1.15,Math.min(H-8,my+ry*1.2)];
  hatch(c,box,shade,r,{angle:-14*sgn,gap:detail?3.4:5.4,width:1.0,threshold:.22,min:5,step:2.5,flow:true});
  hatch(c,box,shade,r,{angle:33*sgn,gap:detail?3.6:5.4,width:1.05,threshold:.80,min:4,step:2.5,flow:true});
 }
 c.fillStyle=PAPER;for(let j=0;j<rows;j++){let s=-1;for(let i=0;i<=cols;i++){const on=i<cols&&part[j*cols+i];if(on&&s<0)s=i;else if(!on&&s>=0){c.fillRect(x0+s*cell-1,y0+j*cell-1,(i-s)*cell+2,cell+2);s=-1;}}}
 c.fillStyle=ink;
 const proj=q=>{const p=fromHead(q),v=[dot(p,R),dot(p,U),dot(p,F)];return [o.x+v[0]*size,o.y-v[1]*size,v[2]];},facing=m=>dot(headDir(unit(m)),F),k=clamp(size/190,.6,1.4);
 const eyeAt=s=>[.107,.016,.0640*s],eyes=[-1,1].filter(s=>facing([.86,.05,.42*s])>.22);
 const keep=(x,y)=>{for(const s of eyes){const p=proj(eyeAt(s));if(Math.hypot(x-p[0],y-p[1])<size*(P.eyes==='shut'?.020:.056))return false;}return true;};
 if(!outline){
  const test=(x,y)=>{const w=at(x,y);return w<0||!part[w]?-1:keep(x,y)?tone[w]:0;};
  // Fur in layers of fine tapered hairs: a soft undercoat, then the markings, then the deepest shade.
  const area=part.reduce((a,b)=>a+(b?1:0),0)*cell*cell,hair=(x,y,l,w,spread)=>{
   const v=at(x,y);if(v<0||!part[v])return;let a=fur[v]+rnd(r,-spread,spread),bend=rnd(r,-.35,.35),q=[x,y];const e=[x+Math.cos(a+bend)*l,y+Math.sin(a+bend)*l],z=at(...e);
   if(z<0||!part[z]||!keep(...e)||Math.abs(depth[z]-depth[v])>.07)return;pen(c,q,e,r,w,l*.13);};
  for(let i=0,n=Math.round(area/(detail?2.6:6));i<n;i++){const x=rnd(r,left,right),y=rnd(r,top,bottom),t=test(x,y);if(t<.05||r()>t*1.25+.02)continue;hair(x,y,rnd(r,4,HEAD.includes(part[at(x,y)])?8.5:14)*k,rnd(r,.4,.72)*Math.sqrt(k),.26);}
  for(let i=0,n=Math.round(area/(detail?3.4:6));i<n;i++){const x=rnd(r,left,right),y=rnd(r,top,bottom),t=test(x,y);if(t<.40||r()>(t-.34)*1.9)continue;hair(x,y,rnd(r,4,10)*k,rnd(r,.7,1.45)*Math.sqrt(k),.22);}
  // Fur breaks the edge: hairs spill past the silhouette instead of a drawn outline.
  for(let j=1;j<rows-1;j++)for(let i=1;i<cols-1;i++){
   const w=j*cols+i;if(!part[w])continue;const open=!part[w-1]||!part[w+1]||!part[w-cols]||!part[w+cols];if(!open)continue;
   const q=part[w].part,m=norm[w],ox=dot(m,R),oy=-dot(m,U),d=Math.hypot(ox,oy)||1,smooth=q==='paw'||q==='ear'||q==='muzzle',x=x0+(i+.5)*cell,y=y0+(j+.5)*cell,dark=clamp(tone[w]);
   if(r()>(smooth?.10:.30))continue;
   const out=Math.atan2(oy/d,ox/d);let da=out-fur[w];da=Math.atan2(Math.sin(da),Math.cos(da));const a=fur[w]+da*rnd(r,.12,.42),l=(smooth?rnd(r,2,4):q==='leg'?rnd(r,3,6):rnd(r,5,13))*k;
   pen(c,[x-Math.cos(a)*l*.4,y-Math.sin(a)*l*.4],[x+Math.cos(a)*l*.6,y+Math.sin(a)*l*.6],r,mix(.6,1.5,dark)*Math.sqrt(k),l*.12);
  }
 }
 // ---- Contours: a full line in outline view; in ink only paws, ears and muzzle are drawn firmly. ----
 c.save();c.translate(x0,y0);contours(c,(i,j)=>i>=0&&j>=0&&i<cols&&j<rows&&!!part[j*cols+i],cols,rows,cell,r,(x,y)=>{
  if(outline)return 1.8*Math.sqrt(k);let firm=false,shade=.3;for(const [a,b] of [[0,0],[2,0],[-2,0],[0,2],[0,-2]]){const w=at(x+x0+a,y+y0+b);if(w>=0&&part[w]){shade=tone[w];if(['paw','ear','muzzle'].includes(part[w].part))firm=true;}}
  return (firm?1.25+shade*.9:.35+shade*.7)*Math.sqrt(k);},1.3,true);c.restore();
 const line=(outline?1.7:1.25)*Math.sqrt(k),folds=[],near=new Map(),keyOf=(x,y)=>Math.floor(x/6)+','+Math.floor(y/6);
 for(let j=2;j<rows-2;j++)for(let i=2;i<cols-2;i++){
  const w=j*cols+i;if(!part[w])continue;
  for(const g of [1,cols]){const v=w+g;if(!part[v])continue;
   if(Math.abs(depth[w]-depth[v])<(outline?.045:.062)&&dot(norm[w],norm[v+g]||norm[v])>(outline?.72:.45))continue;
   const q=[x0+(i+.5)*cell+(g===1?cell/2:0),y0+(j+.5)*cell+(g===1?0:cell/2)];folds.push(q);const key=keyOf(...q);if(!near.has(key))near.set(key,[]);near.get(key).push(q);}
 }
 // Averaging neighbors turns the raster steps into a line.
 for(const q of folds){
  let sx=0,sy2=0,m=0;for(let a=-6;a<=6;a+=6)for(let b=-6;b<=6;b+=6)for(const e of near.get(keyOf(q[0]+a,q[1]+b))||[])if(Math.hypot(e[0]-q[0],e[1]-q[1])<6){sx+=e[0];sy2+=e[1];m++;}
  if(m<4||!keep(q[0],q[1])||!outline&&noise(q[0]*.09,q[1]*.09,seed)<.05)continue;c.beginPath();c.arc(sx/m,sy2/m,line*.55,0,7);c.fill();
 }
 // ---- Face. ----
 const at0=m=>{const w=at(m[0],m[1]);return w<0||!part[w]||part[w].part!=='paw';};
 const poly=(pts,close=true)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));if(close)c.closePath();},line3=(pts,w)=>{c.lineWidth=w;poly(pts.map(proj),false);c.stroke();};
 const dark=coat==='black'||coat==='tuxedo',er=.0345,PB=p=>[o.x+dot(p,R)*size,o.y-dot(p,U)*size],nib=Math.sqrt(k);
 for(const s of eyes){
  const e=eyeAt(s),half=P.eyes==='half',at3=(z,y)=>proj([e[0]+.016-(z*s>0?z*s*.42:Math.abs(z)*.05)-Math.abs(y)*.12,e[1]+y+z*s*(half?.03:.16),e[2]+z]);
  // The eye is a little pointed at the inner corner and rounder outside.
  const ring=(a,b,oy=0)=>{const q=[];for(let i=0;i<24;i++){const t=i/24*Math.PI*2,z=Math.cos(t),y=Math.sin(t);q.push(at3(z*a*(z*s<0?1.10:1),y*b*(half&&y>0?.38:1)*(z*s<0?1-.25*z*z:1)+oy));}return q;};
  if(P.eyes==='shut'){const q=[];for(let i=0;i<=10;i++){const t=i/10*2-1;q.push(at3(t*.036,-.012+.015*t*t));}c.strokeStyle=PAPER;c.lineWidth=5*nib;poly(q,false);c.stroke();c.strokeStyle=ink;c.lineWidth=1.9*nib;poly(q,false);c.stroke();
   for(let i=1;i<5;i++){const t=i/5*2-1,a=at3(t*.036,-.012+.015*t*t),b=at3(t*.050,-.028+.012*t*t);pen(c,a,b,r,.8*nib,.6);}continue;}
  c.fillStyle=PAPER;poly(ring(er*1.24,er*1.22));c.fill();
  c.fillStyle=outline?PAPER:ink;const globe=ring(er,er);poly(globe);c.fill();
  c.save();poly(globe);c.clip();
  if(!outline){ // iris: dark under the lid, opening to pale spokes below a wide pupil
   c.fillStyle=PAPER;for(let i=0;i<70;i++){const t=rnd(r,-Math.PI*1.06,.06*Math.PI),low=-Math.sin(t),a=at3(Math.cos(t)*er*.90,Math.sin(t)*er*.88),b=at3(Math.cos(t)*er*.56,Math.sin(t)*er*.62);if(r()<.42+.6*low)pen(c,a,b,r,rnd(r,.7,1.5)*nib,.3);}
  }
  c.fillStyle=ink;poly(ring(er*.54,er*.62,er*.04));c.fill();c.restore();
  // Two catchlights make it look wet.
  c.fillStyle=PAPER;const across=dot(HZ,R)>0?1:-1,g=at3(-sgn*across*er*.30,er*.40),g2=at3(sgn*across*er*.26,-er*.44);c.beginPath();c.arc(g[0],g[1],size*er*HS*.27,0,7);c.fill();if(!outline){c.beginPath();c.arc(g2[0],g2[1],size*er*HS*.10,0,7);c.fill();}
  c.strokeStyle=ink;c.lineWidth=(outline?1.6:1.5)*nib;poly(globe);c.stroke();
  // Heavy upper lid, and a stroke running from each corner.
  c.lineWidth=2.1*nib;const lid=[];for(let i=0;i<=10;i++){const t=Math.PI*(.04+.92*i/10),z=Math.cos(t),y=Math.sin(t);lid.push(at3(z*er*(z*s<0?1.10:1),y*er*(half?.38:1)*(z*s<0?1-.25*z*z:1)));}poly(lid,false);c.stroke();
  c.fillStyle=ink;pen(c,at3(-s*er*1.02,-er*.10),at3(-s*er*1.36,-er*.55),r,1.5*nib,.6);pen(c,at3(s*er*.98,er*.16),at3(s*er*1.36,er*.34),r,1.3*nib,.6);
 }
 c.fillStyle=ink;c.strokeStyle=ink;
 if(facing([1,-.1,0])>.05){
  const nose=[[.146,-.020,-.019],[.150,-.017,0],[.146,-.020,.019],[.152,-.034,.008],[.153,-.038,0],[.152,-.034,-.008]].map(proj);
  if(dark&&!outline){c.strokeStyle=PAPER;c.lineWidth=3.4*nib;poly(nose);c.stroke();c.strokeStyle=ink;}poly(nose);c.fill();c.lineWidth=1.2*nib;c.stroke();
  if(!outline){c.strokeStyle=PAPER;line3([[.151,-.0225,-.009],[.153,-.0215,.002]],1.1*nib);c.strokeStyle=ink;}
  if(dark&&!outline)c.strokeStyle=PAPER;const w=(dark?1.5:1.45)*nib;line3([[.152,-.038,0],[.148,-.051,0]],w);
  for(const s of [-1,1])if(facing([.8,-.1,.6*s])>.05)line3([[.148,-.051,0],[.146,-.060,.007*s],[.138,-.063,.018*s],[.128,-.058,.030*s]],w);
  c.strokeStyle=ink;
  if(!outline)for(const s of [-1,1])for(let i=0;i<6;i++){const q=proj([.134-.006*(i%3),-.040-.006*(i%2),(.018+.008*(i%3))*s]);c.beginPath();c.arc(q[0],q[1],.75*nib,0,7);c.fill();}
 }
 // Inner ears: a pale rim, then loose hatching into the hollow.
 for(const s of [-1,1])if(facing([1,.1,s*.25])>.12){
  const A=[.050,.084,.050*s],B=[-.004,.166,.160*s],D=[.020,.040,.150*s],pt=(u,v)=>proj([0,1,2].map(i=>mix(mix(A[i],D[i],u),B[i],v)));
  if(outline){c.lineWidth=1.3*nib;poly([pt(.12,.06),pt(.5,.86),pt(.9,.06)],false);c.stroke();continue;}
  if(!P.curl){c.fillStyle=PAPER;poly([pt(.02,.0),pt(.5,.94),pt(.98,.0)]);c.fill();}c.fillStyle=ink;
  for(let i=0;i<46;i++){const u=Math.pow(r(),1.0),v=rnd(r,.0,.62);if(Math.abs(u-.5)>.42)continue;const a=pt(u,v),b=pt(clamp(u+rnd(r,-.10,.26)),Math.min(.86,v+rnd(r,.12,.30)));pen(c,a,b,r,rnd(r,.6,1.3)*nib,1.2);}
  for(let i=0;i<9;i++){const a=pt(rnd(r,.0,.30),rnd(r,0,.18)),b=pt(rnd(r,.35,.75),rnd(r,.22,.50));c.fillStyle=i%2?PAPER:ink;pen(c,a,b,r,(i%2?1.6:.8)*nib,2.5);}c.fillStyle=ink;
 }
 // Toes.
 for(const q of P.body){if(q.part!=='paw'||q.t!==0||dot([1,0,0],F)<.12)continue;
  for(const z of [-.36,.06,.46]){const at=(a,y)=>PB([q.c[0]+q.r[0]*a,q.c[1]+q.r[1]*y,q.c[2]+q.r[2]*z]),a=at(.72,.62),m=at(.98,.10),b=at(.96,-.62),w=at0(m);if(w)continue;c.strokeStyle=dark&&!outline&&coat==='black'?PAPER:ink;c.lineWidth=1.15*nib;poly([a,m,b],false);c.stroke();}}
 c.strokeStyle=ink;
 // Whiskers: long, fine and slightly unruly.
 for(const s of [-1,1]){
  if(facing([.55,0,s])<-.25)continue;
  for(let i=0;i<4;i++){
   const a=proj([.126,-.038-.006*i,.036*s]),b=proj([.10+rnd(r,-.02,.05),-.005-.026*i+rnd(r,-.010,.010),rnd(r,.20,.28)*s]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2-size*rnd(r,.010,.034)];
   if(dark&&!outline){c.strokeStyle=PAPER;c.lineWidth=1.8*nib;c.beginPath();c.moveTo(...a);c.quadraticCurveTo(...m,...b);c.stroke();}c.strokeStyle=ink;c.lineWidth=.55*nib;c.beginPath();c.moveTo(...a);c.quadraticCurveTo(...m,...b);c.stroke();}
  if(!outline&&facing([1,.3,.2*s])>.15)for(let i=0;i<3;i++){const a=proj([.095,.058,(.045+.010*i)*s]),b=proj([.10,.150+.012*i,(.070+.045*i)*s]);c.lineWidth=.6*nib;c.beginPath();c.moveTo(...a);c.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2-3,b[0],b[1]);c.stroke();}
 }
 c.restore();
 return {pose:name,label:'a '+POSES[name]+' '+({tabby:'tabby cat',black:'black cat',tuxedo:'tuxedo cat',gray:'gray cat',calico:'calico cat'})[coat],coat,box:mirror?[2*o.x-right,top,2*o.x-left,bottom]:[left,top,right,bottom]};
}
const api={render,POSES,CHOICES};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.InkCat=api;
})(typeof globalThis!=='undefined'?globalThis:this);
