/*
 * Original, sculpted figures for The Hours Between.
 * All surfaces are geometry; no copied portraits or billboard people.
 * Coordinates in metres. Local forward is negative Z.
 */
import * as T from "../../timewalk/three.module.min.js";
import {headPositions,headTriangles} from "./anatomy.js?v=1";
const v=(x,y,z)=>new T.Vector3(x,y,z);
const materials=new Map();
let fabric;
function clothTexture(){
 if(fabric)return fabric;
 const c=document.createElement("canvas");c.width=c.height=192;const x=c.getContext("2d");x.fillStyle="#f0ece4";x.fillRect(0,0,192,192);
 let seed=71;const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<2600;i++){const px=r()*192,py=r()*192;const n=190+r()*60;x.strokeStyle="rgba("+n+","+n+","+n+",.09)";x.lineWidth=.4+r()*.5;x.beginPath();x.moveTo(px,py);x.lineTo(px+(r()-.5)*1.7,py+1+r()*6);x.stroke()}
 fabric=new T.CanvasTexture(c);fabric.colorSpace=T.SRGBColorSpace;return fabric
}
function m(color,{cloth=false,rough=.91,side=T.FrontSide}={}){let key=[color,cloth,rough,side].join("|");if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color,roughness:rough,metalness:0,side,map:cloth?clothTexture():null,bumpMap:cloth?clothTexture():null,bumpScale:cloth?.0022:0}));return materials.get(key)}
function mesh(g,geo,material,x=0,y=0,z=0){const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o}
function part(g,x=0,y=0,z=0){const q=new T.Group();q.position.set(x,y,z);g.add(q);return q}
function orb(g,x,y,z,rx,ry,rz,material){let o=mesh(g,new T.SphereGeometry(1,20,14),material,x,y,z);o.scale.set(rx,ry,rz);return o}
function triangle(g,vertices,material){const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(vertices.flat(),3));geo.computeVertexNormals();return mesh(g,geo,material)}
function ribbon(g,points,radius,material){return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>v(...p))),Math.max(6,points.length*3),radius,7,false),material)}
// Smooth both longitudinal and radial normals, including the duplicated UV seam.
function joinedNormals(geo,seg,rings){
 geo.computeVertexNormals();const n=geo.getAttribute("normal");
 for(let i=0;i<rings;i++){const a=i*(seg+1),b=a+seg;const avg=v(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();for(const j of [a,b])n.setXYZ(j,avg.x,avg.y,avg.z)}
}
function surface(g,rings,material,transform=null,seg=36){
 const pos=[],uv=[],indices=[];
 for(let i=0;i<rings.length;i++){const [y,cx,cz,rx,rz]=rings[i];for(let j=0;j<=seg;j++){let a=j/seg*Math.PI*2,point=[cx+Math.sin(a)*rx,y,cz+Math.cos(a)*rz];if(transform)point=transform(point,a,i);pos.push(...point);uv.push(j/seg,i/(rings.length-1))}}
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+1,c=a+seg+1,d=c+1;indices.push(a,b,c,b,d,c)}
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);joinedNormals(geo,seg,rings.length);return mesh(g,geo,material)
}
// The garment is a continuous tubular mesh around a spline, with gently
// varying cross-sections. Radius samples are interpolated independently so
// elbows and knees bend smoothly without forming elbows made of cones.
function limb(g,points,material,seg=24){
 const pos=[],uv=[],indices=[],centers=points.map(p=>v(p[0],p[1],p[2]));
 const curve=new T.CatmullRomCurve3(centers,false,"centripetal"),steps=Math.max(9,(points.length-1)*5);
 for(let i=0;i<=steps;i++){
  const t0=i/steps,t=t0*(points.length-1),j0=Math.min(points.length-2,Math.floor(t)),f=t-j0;
  const c=curve.getPoint(t0),dir=curve.getTangent(t0).normalize();
  let u=v(1,0,0).addScaledVector(dir,-dir.x);if(u.lengthSq()<.01)u=v(0,0,1).addScaledVector(dir,-dir.z);u.normalize();
  const w=new T.Vector3().crossVectors(dir,u).normalize();
  const r=T.MathUtils.lerp(points[j0][3],points[j0+1][3],f),rz=T.MathUtils.lerp(points[j0][4]??points[j0][3],points[j0+1][4]??points[j0+1][3],f);
  for(let j=0;j<=seg;j++){
   const a=j/seg*Math.PI*2;
   const fold=material.map?1+.027*Math.sin(a*5+t0*14)+.038*Math.sin(t0*57+a*2)*Math.exp(-Math.pow((t0-.52)/.16,2))+.023*Math.cos(t0*86+a*3)*Math.exp(-Math.pow((t0-.92)/.10,2)):1;
   const p=c.clone().addScaledVector(u,Math.cos(a)*r*fold).addScaledVector(w,Math.sin(a)*rz*fold);pos.push(...p.toArray());uv.push(j/seg,t0)
  }
 }
 for(let i=0;i<steps;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+1,c=a+seg+1,d=c+1;indices.push(a,b,c,b,d,c)}
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);joinedNormals(geo,seg,steps+1);return mesh(g,geo,material)
}
function hand(g,x,y,z,skin,raised=false,side=1){
 const q=part(g,x,y,z);if(raised){q.rotation.x=1.44;q.rotation.z=-side*.36}
 // Palm, knuckles and individual tapered, bent phalanges, rather than mitten-like balls.
 orb(q,0,-.006,-.028,.035,.018,.047,skin);
 for(let i=0;i<4;i++){
  const xx=(i-1.5)*.015,ln=[.047,.058,.055,.044][i];
  const curl=raised?.020:.009;
  limb(q,[[xx,-.004,-.061,.009],[xx,-.002,-.061-ln*.45,.0084],[xx,-curl*.65,-.061-ln*.83,.0072],[xx,-curl,-.061-ln,.0048],[xx,-curl-.001,-.062-ln,.001]],skin,10);
 }
 limb(q,[[side*.024,-.004,-.017,.014],[side*.041,-.004,-.030,.012],[side*.046,-.01,-.055,.009],[side*.042,-.014,-.071,.005],[side*.040,-.014,-.072,.001]],skin,10);
 return q
}
function fedora(g,color=0x43555d,tilt=0){
 const q=part(g,0,.104,.01);q.rotation.z=tilt;q.rotation.x=-.07;const felt=m(color,{cloth:true});const band=m(new T.Color(color).multiplyScalar(.43).getHex(),{cloth:true});
 // Flared, asymmetric brim with the familiar dipped front and raised back.
 surface(q,[[0,0,0,.002,.002],[-.008,0,0,.106,.099],[-.011,0,0,.157,.181],[-.005,0,0,.180,.215],[.006,0,0,.180,.215],[.015,0,0,.153,.177],[.011,0,0,.106,.098],[.011,0,0,.002,.002]],felt,([x,y,z],a,i)=>[x,y+.016*Math.cos(a)+.009*Math.sin(a*2),z],48);
 surface(q,[[-.008,0,0,.137,.135],[.012,0,0,.129,.125],[.046,0,0,.122,.119],[.091,0,0,.111,.106],[.137,0,0,.098,.092],[.151,0,0,.067,.065],[.137,0,0,.017,.038],[.133,0,0,.002,.002]],felt,([x,y,z],a,i)=>[x*(1-.13*Math.max(0,-Math.cos(a))*Math.sin(a)**2),y-.022*Math.exp(-x*x/.0011)*Math.max(0,(i-3)/3),z],40);
 surface(q,[[.006,0,0,.134,.131],[.024,0,0,.129,.124],[.048,0,0,.124,.122]],band,null,48);
 const bow=orb(q,-.116,.036,-.005,.016,.018,.041,band);bow.rotation.z=-.15
}
function cap(g,white){const q=part(g,0,.105,.006);surface(q,[[0,0,0,.113,.094],[.022,0,0,.111,.095],[.053,0,0,.103,.088],[.060,0,0,.015,.010]],white,([x,y,z],a)=>[x,y+.024*Math.sin(a)**2,z],32);ribbon(q,[[-.105,.021,0],[-.061,.026,-.079],[0,.026,-.094],[.061,.026,-.079],[.105,.021,0]],.003,m(0xbfc8b8))}
function hairstyle(g,hair,woman,positions){
 const dark=m(hair,{cloth:true}),highlight=m(new T.Color(hair).multiplyScalar(1.22).getHex(),{cloth:true});
 // Build a scalp surface from the anatomical head itself; never a second,
 // intersecting "helmet". Hairline moves lower at the temples and the nape.
 const ids=[],pos=[],col=[],allowed=new Set();
 for(let i=0;i<positions.length;i+=3){
  const [x,y,z]=positions.slice(i,i+3),front=T.MathUtils.smoothstep(-z,.015,.075);
  const hairline=-.026+front*(woman?.071:.078)+.006*Math.sin(x*36);
  if(y>=hairline){
   allowed.add(i/3);
  }
 }
 const map=new Map(),base=new T.Color(hair);
 for(let i=0;i<headTriangles.length;i+=3){
  const face=[headTriangles[i],headTriangles[i+1],headTriangles[i+2]];
  if(!face.every(j=>allowed.has(j)))continue;
  for(const j of face){
   if(!map.has(j)){
    const [x,y,z]=positions.slice(j*3,j*3+3),n=v(x,y-.023,z-.008).normalize();
    const thickness=woman?.010+.005*Math.sin(x*21+y*17):.004+.003*Math.sin(x*24+y*16);
    map.set(j,pos.length/3);pos.push(x+n.x*thickness,y+n.y*thickness,z+n.z*thickness);
    const c=base.clone().multiplyScalar(1+.12*Math.sin(Math.atan2(x,z+.01)*35+y*22)+.04*Math.sin(x*92+y*49));col.push(c.r,c.g,c.b);
   }ids.push(map.get(j))
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setAttribute("color",new T.Float32BufferAttribute(col,3));geo.setIndex(ids);geo.computeVertexNormals();mesh(g,geo,new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,roughness:.83,side:T.DoubleSide}));
 if(woman){
  // The back and sides of the set are one flowing shell, open at the face.
  const rings=[[.074,.092,.077,.004],[.036,.110,.101,.010],[-.015,.117,.108,.013],[-.061,.112,.100,.021],[-.104,.105,.085,.027],[-.122,.080,.055,.034],[-.113,.049,.035,.037]];
  const p=[],ix=[],colors=[],seg=56;
  for(let i=0;i<rings.length;i++)for(let j=0;j<=seg;j++){
   const [y,rx,rz,cz]=rings[i],a=(j/seg*2-1)*2.28,b=.009*Math.sin(a*7+i*.9);
   const x=Math.sin(a)*(rx+b),z=cz+Math.cos(a)*(rz+b*.65);p.push(x,y+.005*Math.sin(a*5+i),z);
   const c=base.clone().multiplyScalar(.95+.13*Math.cos(a*17+i*.65)+.06*Math.cos(a*5));colors.push(c.r,c.g,c.b)
  }
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+1,c=a+seg+1,d=c+1;ix.push(a,c,b,b,c,d)}
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(p,3));geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.setIndex(ix);geo.computeVertexNormals();mesh(g,geo,new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,roughness:.87,side:T.DoubleSide}));
  // Swept 1940s side-part, long directional locks instead of round "ear muffs".
  for(const side of [-1,1])for(let k=0;k<4;k++){
   const shift=k*.008;const q=[[side*(.018+shift),.114,.030],[side*(.048+shift),.091,-.019],[side*(.078+shift),.051,-.044],[side*(.096+shift*.5),.005,-.046],[side*(.100+shift*.4),-.049,-.028],[side*(.084+shift*.4),-.096,.014]];
   ribbon(g,q,.0032,k%2?highlight:dark)
  }
 }
}
// Model facial planes, eye sockets, lips, individual noses, necks and ears.
// Face color is intrinsic to the mesh: thin cool half-tones across the jaw,
// warm cheeks, and subtle age variation. It holds up in a moving camera.
const gauss=(x,w)=>Math.exp(-x*x/(w*w));
function head(parent,x,y,z,{skin,hair,hat=true,woman=false,capOn=false,hatColor,turn=0,tilt=0,pitch=0,identity="thomas"}){
 const g=part(parent,x,y,z);g.rotation.set(pitch,turn,tilt);
 const older=identity==="arthur",broad=identity==="frank"||identity==="clerk";
 const sx=woman?.101:broad?.113:older?.103:.108,sy=woman?.105:older?.112:.110,sz=.110;
 const positions=[],colors=[],base=new T.Color(skin);
 // The anatomical mesh has actual eyelids, lips, ears, nostrils and a neck.
 // Vary its proportions and pigments rather than putting a portrait on a plane.
 for(let i=0;i<headPositions.length;i+=3){
  const X=headPositions[i]/10000,Y=headPositions[i+1]/10000,Z=headPositions[i+2]/10000;
  const face=Math.max(0,Math.min(1,(Z-.65)/.65)),jaw=gauss(Y-6.68,.29),cheek=gauss(Math.abs(X)-.51,.24)*gauss(Y-7.02,.28)*face;
  const xx=X*sx*(1+(broad?.07:woman?-.09:older?-.04:0)*jaw);
  const cheekPlane=gauss(Math.abs(X)-.48,.20)*gauss(Y-7.03,.20)*face;
  const yy=(Y-7.30)*sy+(older?-.005:0)*gauss(Math.abs(X)-.30,.18)*gauss(Y-6.65,.12)*face;
  const zz=-(Z-.54)*sz-(older?.008:woman?-.003:0)*gauss(X,.21)*gauss(Y-6.99,.30)*face+(older?.006:broad?-.002:0)*cheekPlane;
  positions.push(xx,yy,zz);
  const c=base.clone(),lip=gauss(X,.30)*gauss(Y-6.625,.093)*Math.max(0,Math.min(1,(Z-1.37)/.22));
  const eye=gauss(Math.abs(X)-.31,.21)*gauss(Y-7.27,.081)*face;
  c.lerp(new T.Color(woman?0x98503e:0x986752),Math.min(.74,lip*(woman?1.08:.74)+cheek*.31));
  c.lerp(new T.Color(0x847968),eye*(older?.39:.16)+jaw*face*(woman?.015:.18));
  if(older){const fold=gauss(Math.abs(X)-(.20+(7-Y)*.47),.026)*gauss(Y-6.82,.24)*face;
   const brow=gauss(Y-7.62,.018)*gauss(X,.49)*face+gauss(Y-7.71,.019)*gauss(X,.44)*face;
   c.multiplyScalar(1-.16*fold-.09*brow);
  }
  c.multiplyScalar(1+.021*Math.sin(X*26+Y*31)*Math.sin(Z*21-Y*8));
  colors.push(c.r,c.g,c.b)
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));geometry.setIndex(Array.from(headTriangles));geometry.computeVertexNormals();
 const flesh=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.84,side:T.DoubleSide});mesh(g,geometry,flesh);
 // Small spherical eyeballs sit behind the actual sculpted eyelid geometry.
 for(const side of [-1,1]){
  const ex=side*.311*sx,ey=(7.285-7.30)*sy,ez=-(1.245-.54)*sz;
  const q=part(g,ex,ey,ez);q.rotation.y=side*-.10;
  orb(q,0,0,0,.0155,.0155,.0172,m(0xb6ac95,{rough:.59}));
  orb(q,0,0,-.0165,.0058,.0058,.002,m(older?0x514d40:woman?0x5d6955:0x4e605c,{rough:.55}));
  orb(q,0,0,-.0182,.0029,.0029,.0008,m(0x202621,{rough:.35}));
  // Sculptural eyebrows follow the brow ridge, not detached ink strokes.
  const col=m(older?0x736b5e:hair),browY=.026;
  ribbon(g,[[side*.014,browY-.004,-.091],[side*.031,browY+.003,-.094],[side*.047,browY+.004,-.088],[side*.061,browY-.005,-.076]],woman?.0021:.0028,col);
 }
 // Shaped hair caps are fitted to this smaller, anatomical skull.
 hairstyle(g,hair,woman,positions);
 if(hat){const hg=part(g,0,-.012,-.008);hg.scale.set(.89,.89,1.055);fedora(hg,hatColor??0x43535a,tilt*.6)}
 else if(capOn){const hg=part(g,0,-.003,0);hg.scale.setScalar(.88);cap(hg,m(0xe6e4cd,{cloth:true}))}
 g.userData.rest=[turn,tilt,pitch];parent.userData.head=g;return g
}
function footwear(g,x,base,z,material,side,woman){
 // Closed, shaped leather uppers and separate sole. The lowest point is the floor.
 const q=part(g,x,base,z);q.rotation.y=side*.085;
 const wide=woman?.047:.059,heel=woman?.060:.070,toe=woman?.139:.163;
 surface(q,[[.006,0,-.038,wide*.85,(heel+toe)*.46],[.013,0,-.037,wide,(heel+toe)*.48],[.022,0,-.037,wide,(heel+toe)*.48]],m(0x20221f),null,32);
 surface(q,[[.020,0,-.037,wide,(heel+toe)*.46],[.040,0,-.037,wide,(heel+toe)*.46],[.065,0,-.018,wide*.91,(heel+toe)*.34],[.087,0,.006,wide*.72,.052],[.100,0,.012,wide*.63,.041],[.102,0,.012,.003,.003]],material,([xx,yy,zz],a,i)=>[xx,yy-(i===2?.010*Math.max(0,-Math.cos(a)):0),zz],36);
 if(!woman)for(let i=0;i<3;i++)ribbon(q,[[-wide*.48,.072-i*.004,-.021-i*.015],[0,.076-i*.004,-.023-i*.015],[wide*.48,.072-i*.004,-.021-i*.015]],.0018,m(0x343733));
 return q
}
export function human(parent,x,z,{coat=0x293940,skin=0xb68e6e,hair=0x42352b,hat=true,standing=false,turn=0,woman=false,apron=false,pose="normal",hatColor,headTurn=0,identity="thomas",floor=.145}={}){
 const g=part(parent,x,0,z);g.rotation.y=turn;g.userData.turn=turn;g.userData.identity=identity;
 const cloth=m(coat,{cloth:true}),shadow=m(new T.Color(coat).multiplyScalar(.68).getHex(),{cloth:true}),light=m(new T.Color(coat).multiplyScalar(1.34).getHex(),{cloth:true});
 const line=m(new T.Color(coat).multiplyScalar(.44).getHex(),{cloth:true}),skinM=m(skin,{rough:.83}),shirt=m(0xdad6b9,{cloth:true}),shoe=m(0x292b28,{rough:.58});
 const open=woman||apron,hip=standing?floor+.91:.994,shoulder=standing?floor+1.43:1.48,lean=pose==="lean"?.18:standing?.035:.085,headY=shoulder+.167-(pose==="lean"?.045:0);
 // Single shaped jacket/dress volume. The shoulders are part of the garment,
 // not separate balls. The body bends forward toward the counter.
 let width=woman?.83:1;
 const torsoRings=[[standing?hip-.13:.886,0,.018,.007,.008],[standing?hip-.12:.891,0,.016,.151*width,.101],[hip-.059,0,.005,.192*width,.116],[hip+.015,0,-.012,.205*width,.126],[hip+.145,0,-lean*.40,.180*width,.132],[shoulder-.21,0,-lean*.70,.185*width,.124],[shoulder-.12,0,-lean*.91,.209*width,.123],[shoulder-.07,0,-lean,.227*width,.113],[shoulder-.018,0,-lean,.220*width,.101],[shoulder+.025,0,-lean,.188*width,.089],[shoulder+.054,0,-lean,.090,.073],[shoulder+.058,0,-lean,.049,.044]];
 surface(g,torsoRings,cloth,([x,y,z],a,i)=>[x*(1+.012*Math.sin(a*5+i)),y,z+.004*Math.sin(a*6+i*.9)],48);
 // Project tailoring panels onto the curved front of this exact jacket.
 function frontPoint(x,y,off=.006){
  let i=torsoRings.findIndex(r=>r[0]>=y);i=Math.max(1,i===-1?torsoRings.length-1:i);
  const a=torsoRings[i-1],b=torsoRings[i],f=T.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1);
  const rx=T.MathUtils.lerp(a[3],b[3],f),rz=T.MathUtils.lerp(a[4],b[4],f),cz=T.MathUtils.lerp(a[2],b[2],f);
  return [x,y,cz-rz*Math.sqrt(Math.max(.03,1-(x/rx)**2))-off]
 }
 // Tessellated, curved fabric patch with an offset above the jacket.
 function tailoring(corners,material,off=.006){
  const [a,b,c]=corners,pts=[],idx=[],sub=10;
  for(let i=0;i<=sub;i++)for(let j=0;j<=sub-i;j++){
   const u=i/sub,v=j/sub,w=1-u-v;pts.push(...frontPoint(a[0]*w+b[0]*u+c[0]*v,a[1]*w+b[1]*u+c[1]*v,off))
  }
  const at=(i,j)=>i*(sub+1)-i*(i-1)/2+j;
  for(let i=0;i<sub;i++)for(let j=0;j<sub-i;j++){idx.push(at(i,j),at(i+1,j),at(i,j+1));if(j<sub-i-1)idx.push(at(i+1,j),at(i+1,j+1),at(i,j+1))}
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pts,3));geo.setAttribute("uv",new T.Float32BufferAttribute(pts.flatMap((p,i)=>i%3===0?[(p+.25)*2,(pts[i+1]-hip)*2]:[]),2));geo.setIndex(idx);geo.computeVertexNormals();return mesh(g,geo,material)
 }

 // Two continuous trouser legs or a narrow seated skirt with visible stockings.
 const firstLeg=g.children.length;for(let side of [-1,1]){
  const footBase=standing?floor:.407,xx=side*(woman?.091:.105),kneeZ=standing?-.026:-.355+side*.022,ankleZ=standing?-.025:-.122+side*.016,ankleX=standing?xx+side*.016:xx*.97;
  const trouser=woman?m(0xb69a79):cloth;
  // Pelvis rests on the top of the stool; the bent thigh flows into a calf and cuff.
  const points=standing?[[xx,hip+.025,.005,.095],[xx,hip-.18,-.004,.085],[xx,floor+.495,kneeZ,.071],[ankleX,floor+.31,-.018,.061],[ankleX,floor+.125,ankleZ,.052],[ankleX,floor+.071,ankleZ,.048]]:
    [[xx,hip,.018,.105],[xx,hip-.046,-.113,.103],[xx,hip-.105,-.246,.090],[xx,hip-.146,kneeZ,.080],[xx,hip-.20,kneeZ-.010,.071],[ankleX,footBase+.255,ankleZ-.085,.060],[ankleX,footBase+.143,ankleZ,.052],[ankleX,footBase+.072,ankleZ,.048]];
  if(woman){
   const stocking=standing?[[xx,floor+.59,-.01,.059],[xx,floor+.36,-.022,.045],[ankleX,floor+.125,ankleZ,.032],[ankleX,floor+.072,ankleZ,.030]]:
     [[xx,hip-.116,-.258,.067],[xx,hip-.165,kneeZ,.064],[xx,hip-.205,kneeZ,.057],[ankleX,footBase+.245,ankleZ-.082,.042],[ankleX,footBase+.13,ankleZ,.032],[ankleX,footBase+.071,ankleZ,.029]];
   limb(g,stocking,trouser,24)
  }else{
   limb(g,points,cloth,28);
   // Trouser seam follows the bent knee and continues down the front of the shin.
   if(!standing)ribbon(g,[[xx,hip+.083,-.065],[xx,hip-.017,-.235],[xx,hip-.117,kneeZ-.075],[ankleX,footBase+.25,ankleZ-.13],[ankleX,footBase+.135,ankleZ-.050]],.0022,light);
   ribbon(g,[[ankleX-.045,footBase+.105,ankleZ],[ankleX,footBase+.105,ankleZ-.049],[ankleX+.045,footBase+.105,ankleZ]],.003,shadow)
  }
  const foot=footwear(g,ankleX,footBase,ankleZ,shoe,side,woman);foot.name="shoe-"+side;foot.userData.contactY=footBase;
 }
 g.userData.lowerBody=g.children.slice(firstLeg);
 g.userData.floor=floor;g.userData.seated=!standing;g.userData.hip=hip;g.userData.footSupport=standing?floor:.407;
 if(woman){
  // Continuous skirt draped from pelvis over both thighs. Hem is a deliberate
  // closed elliptical ring just above the knees, not intersecting colored cones.
  const skirtPoints=standing?[[0,hip+.12,.006,.163,.115],[0,hip-.03,0,.193,.126],[0,floor+.61,-.008,.176,.095]]:
    [[0,hip+.095,.004,.169,.116],[0,hip-.018,-.043,.194,.133],[0,hip-.086,-.169,.195,.113],[0,hip-.137,-.294,.174,.084],[0,hip-.163,-.348,.178,.079]];
  limb(g,skirtPoints,cloth,44);
 }
 // Neck and actual garment opening.
 limb(g,[[0,shoulder-.015,-lean,.048],[0,shoulder+.074,-lean-.025,.043]],skinM);
 const front=-lean-.106,collarY=shoulder+.024;
 const patchMat=color=>m(color,{cloth:true,side:T.DoubleSide});
 if(woman){
  tailoring([[-.062,collarY],[.062,collarY],[0,shoulder-.14]],m(skin,{side:T.DoubleSide}),.010);
  for(const side of [-1,1])ribbon(g,[frontPoint(side*.062,collarY,.013),frontPoint(side*.030,shoulder-.055,.012),frontPoint(0,shoulder-.14,.012)],.0035,light)
 }else if(apron){
  tailoring([[-.063,collarY],[.063,collarY],[0,shoulder-.11]],m(skin,{side:T.DoubleSide}),.013);
  for(const side of [-1,1])tailoring([[side*.045,collarY],[side*.094,shoulder-.012],[side*.032,shoulder-.112]],patchMat(0xe4dcc1),.021);
 }else{
  const shirtMat=patchMat(0xc6c6ad),lap=patchMat(new T.Color(coat).multiplyScalar(1.17).getHex());
  tailoring([[-.073,collarY],[.073,collarY],[0,shoulder-.26]],shirtMat,.012);
  for(const side of [-1,1]){
   tailoring([[side*.052,collarY],[side*.143,shoulder-.081],[side*.073,shoulder-.13]],lap,.017);
   tailoring([[side*.143,shoulder-.081],[side*.073,shoulder-.13],[0,shoulder-.27]],lap,.017);
   ribbon(g,[frontPoint(side*.055,collarY,.018),frontPoint(side*.143,shoulder-.081,.020),frontPoint(side*.073,shoulder-.13,.020),frontPoint(0,shoulder-.27,.018)],.0023,shadow)
  }
  if(!apron){surface(g,[[shoulder+.014,0,-lean-.010,.070,.064],[shoulder+.050,0,-lean-.019,.058,.052],[shoulder+.065,0,-lean-.025,.050,.046]],shirtMat,null,36);const tie=patchMat(0x584436);tailoring([[-.019,shoulder+.004],[.019,shoulder+.004],[0,shoulder-.035]],tie,.021);tailoring([[0,shoulder-.025],[-.022,shoulder-.185],[0,shoulder-.23]],tie,.020);tailoring([[0,shoulder-.025],[0,shoulder-.23],[.022,shoulder-.185]],tie,.020)}
  for(let i=0;i<2;i++){const p=frontPoint(.008,shoulder-.30-i*.105,.010);orb(g,...p,.007,.007,.004,line)}
 }
 if(!woman&&!apron){
  ribbon(g,[[0,shoulder+.04,-lean+.075],[0,shoulder-.10,-lean+.117],[0,shoulder-.28,-lean*.6+.135],[0,hip+.035,.127]],.0032,line);
  for(const side of [-1,1]){
   ribbon(g,[[side*.135,shoulder-.063,-lean+.09],[side*.180,shoulder-.125,-lean+.10],[side*.130,shoulder-.242,-lean*.66+.119]],.004,shadow);
   ribbon(g,[[side*.165,hip+.016,.115],[side*.145,hip+.092,.129],[side*.112,hip+.13,.138]],.003,light);
  }
 }
 if(apron){const apronM=patchMat(0xd6d0b5);tailoring([[-.163,hip+.072],[.163,hip+.072],[.125,shoulder-.14]],apronM,.016);tailoring([[-.163,hip+.072],[.125,shoulder-.14],[-.125,shoulder-.14]],apronM,.016);
  // A long waist apron is a continuous front garment with a wraparound tie.
  surface(g,[[floor+.61,0,-.095,.177,.025],[hip-.08,0,-.098,.196,.033],[hip+.055,0,-.105,.183,.038]],apronM,([x,y,z],a)=>[x,y,z-.024*Math.cos(a)],36);
  ribbon(g,[[-.176,hip+.08,-.086],[0,hip+.084,-.147],[.176,hip+.08,-.086]],.008,shirt)
 }
 // Natural forearm and hand placement, tailored cuff seam, subtle elbow folds.
 for(let side of [-1,1]){
  const raised=pose==="thoughtful"&&side===-1,isStanding=standing&&pose!=="lean";
  const sx=side*.175*width,sy=shoulder-.043,sz=-lean;
  const ex=side*.245*width,ey=isStanding?floor+1.08:pose==="lean"?1.22:1.165,ez=isStanding?-.015:pose==="lean"?-.39:-.30;
  const wx=side*(raised?.075:.172),wy=raised?1.49:isStanding?floor+.94:pose==="lean"?1.16:1.15,wz=raised?-lean-.115:isStanding?-.08:pose==="lean"?-.64:-.49;
  if(woman||apron){limb(g,[[sx*.87,sy+.015,sz,.045,.046],[sx,sy-.025,sz-.010,.080,.074],[side*.225,sy-.079,sz-.035,.070],[side*.231,sy-.145,sz-.078,.061]],cloth);limb(g,[[side*.231,sy-.14,sz-.078,.054],[side*.235,sy-.197,sz-.135,.050],[ex,ey,ez,.044],[ex*.94,ey-.004,ez-.018,.046],[wx,wy,wz,.027]],skinM);if(apron)limb(g,[[side*.23,sy-.129,sz-.069,.066],[side*.231,sy-.148,sz-.079,.064]],shirt,28)}
  else{limb(g,[[sx*.84,sy+.026,sz+.005,.045,.044],[sx,sy-.015,sz-.007,.083,.077],[side*.228,sy-.09,sz-.04,.077],[ex,ey,ez,.064],[ex*.94,ey-.010,ez-.04,.060],[wx,wy,wz,.037]],cloth);limb(g,[[wx,wy,wz+.023,.038],[wx,wy,wz-.010,.034]],shirt)}
  hand(g,wx,wy-.006,wz-.013,skinM,raised,side);
  // Subtle seams run with the cloth tension, mostly along the inside elbow.
  const fold=m(new T.Color(coat).multiplyScalar(.88).getHex(),{cloth:true});
  if(!woman&&!apron){
   ribbon(g,[[sx*.98,sy-.03,sz+.06],[side*.235*width,sy-.10,sz-.012],[ex,ey+.065,ez+.024]],.0031,fold);
   ribbon(g,[[ex*.91,ey+.007,ez-.045],[ex*.83,ey+.018,ez-.095],[ex*.72,ey+.018,ez-.13]],.0028,fold);
  }
 }
 head(g,0,headY,-lean-.037,{skin,hair,hat:hat&&!apron,woman,capOn:apron,hatColor,identity,turn:headTurn,tilt:woman?-.035:pose==="lean"?.04:0,pitch:pose==="lean"?-.15:pose==="thoughtful"?-.04:.025});
 return g
}
