import * as T from "../../timewalk/three.module.min.js";
const V=(x,y,z)=>new T.Vector3(x,y,z);
const palette={night:0x142427,wall:0xc4bb8f,cream:0xe5d6a0,green:0x36524b,dark:0x263b39,red:0x923e37,wood:0x75513b,brass:0xb6a06b};
let seed=842;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
function painted(color,amount=12,kind="plain"){
 const c=document.createElement("canvas");c.width=c.height=128;const ctx=c.getContext("2d");const col=new T.Color(color);const rgb=[Math.round(col.r*255),Math.round(col.g*255),Math.round(col.b*255)]; // actual base color is supplied by material
 ctx.fillStyle="#ded9cd";ctx.fillRect(0,0,128,128);
 for(let i=0;i<900;i++){let n=Math.floor(226+(rnd()-.5)*amount*2);ctx.strokeStyle="rgba("+n+","+n+","+Math.max(0,n-7)+",.25)";ctx.lineWidth=.5+rnd()*2;let x=rnd()*128,y=rnd()*128;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2+rnd()*13,y+(rnd()-.5)*4);ctx.stroke()}
 if(kind==="wood"){for(let i=0;i<35;i++){ctx.strokeStyle="rgba(83,59,40,.10)";ctx.beginPath();let y=rnd()*128;ctx.moveTo(0,y);ctx.bezierCurveTo(32,y+4,90,y-4,128,y+1);ctx.stroke()}}
 if(kind==="brick"){ctx.strokeStyle="#b4b2a698";ctx.lineWidth=2;for(let y=0;y<128;y+=16){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(128,y);ctx.stroke();for(let x=(y/16%2)*16;x<128;x+=32){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+16);ctx.stroke()}}}
 if(kind==="tile"){ctx.strokeStyle="#ada99c";ctx.lineWidth=1.5;for(let x=0;x<128;x+=32){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,128);ctx.stroke()}for(let y=0;y<128;y+=32){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(128,y);ctx.stroke()}}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;return tex;
}
const mats={};function mat(color,kind="plain",emissive=0){let k=[color,kind,emissive].join();if(!mats[k])mats[k]=new T.MeshStandardMaterial({color,roughness:.96,flatShading:true,map:painted(color,19,kind),emissive:color,emissiveIntensity:emissive});return mats[k]}
function basic(color,opacity=1){return new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide})}
function mesh(g,geo,m,x,y,z){let o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o}
function box(g,x,y,z,w,h,d,m){return mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z)}
function cyl(g,x,y,z,r1,r2,h,m,seg=20){return mesh(g,new T.CylinderGeometry(r1,r2,h,seg),m,x,y,z)}
function ell(g,x,y,z,rx,ry,rz,m,seg=16){let o=mesh(g,new T.SphereGeometry(1,seg,12),m,x,y,z);o.scale.set(rx,ry,rz);return o}
function beam(g,a,b,r,m,r2=r){let p=V(...a),q=V(...b),dir=q.clone().sub(p);let o=cyl(g,...p.clone().add(q).multiplyScalar(.5).toArray(),r2,r,dir.length(),m,10);o.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return o}
function group(g,x=0,y=0,z=0){let q=new T.Group();q.position.set(x,y,z);g.add(q);return q}
function rectShape(w,d,r=.3){const s=new T.Shape();s.moveTo(-w/2+r,-d/2);s.lineTo(w/2-r,-d/2);s.quadraticCurveTo(w/2,-d/2,w/2,-d/2+r);s.lineTo(w/2,d/2-r);s.quadraticCurveTo(w/2,d/2,w/2-r,d/2);s.lineTo(-w/2+r,d/2);s.quadraticCurveTo(-w/2,d/2,-w/2,d/2-r);s.lineTo(-w/2,-d/2+r);s.quadraticCurveTo(-w/2,-d/2,-w/2+r,-d/2);return s}
function rounded(g,x,y,z,w,d,h,r,m){let geo=new T.ExtrudeGeometry(rectShape(w,d,r),{depth:h,bevelEnabled:false,curveSegments:8});geo.rotateX(-Math.PI/2);return mesh(g,geo,m,x,y,z)}
function footprint(g,points,y,height,m){const s=new T.Shape();points.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();const geo=new T.ExtrudeGeometry(s,{depth:height,bevelEnabled:false});geo.rotateX(-Math.PI/2);return mesh(g,geo,m,0,y,0)}
function panel(g,a,b,y,h,depth,m){let dx=b[0]-a[0],dz=b[1]-a[1];let o=box(g,(a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.hypot(dx,dz)+.014,h,depth,m);o.rotation.y=-Math.atan2(dz,dx);return o}
function figureMat(color){const key="figure"+color;if(!mats[key]){mats[key]=mat(color).clone();mats[key].flatShading=false}return mats[key]}
function sculpt(g,profile,x,y,z,sx,sz,m){const o=mesh(g,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),24),m,x,y,z);o.scale.set(sx,1,sz);return o}
function label(g,text,x,y,z,w,h,{bg="#26332e",fg="#e8d8aa",size=48,font="Georgia",border=false,angle=0}={}){
 const c=document.createElement("canvas");c.width=512;c.height=Math.max(64,Math.round(512*h/w));let ctx=c.getContext("2d");ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);if(border){ctx.strokeStyle=fg;ctx.lineWidth=4;ctx.strokeRect(8,8,c.width-16,c.height-16)}ctx.fillStyle=fg;ctx.font="bold "+size+"px "+font;ctx.textAlign="center";ctx.textBaseline="middle";text.split("\n").forEach((s,i,a)=>ctx.fillText(s,c.width/2,c.height/2+(i-(a.length-1)/2)*size*1.1,c.width-24));
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const o=mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,side:T.DoubleSide}),x,y,z);o.rotation.y=angle;return o
}
function clock(g,x,y,z,angle=0){const q=group(g,x,y,z);q.rotation.y=angle;let rim=cyl(q,0,0,0,.26,.26,.055,mat(0x69533b));rim.rotation.x=Math.PI/2;let face=cyl(q,0,0,.032,.229,.229,.018,mat(0xeee0b1,"plain",.15));face.rotation.x=Math.PI/2;for(let i=0;i<12;i++){const a=i*Math.PI/6;let p=box(q,Math.sin(a)*.19,Math.cos(a)*.19,.046,.013,.032,.008,mat(0x443d2c));p.rotation.z=-a}beam(q,[0,0,.055],[.06,.10,.055],.012,mat(0x443d2c));beam(q,[0,0,.056],[.17,-.03,.056],.008,mat(0x443d2c))}
function cup(g,x,y,z){const q=group(g,x,y,z);cyl(q,0,.012,0,.105,.112,.024,mat(0xeadfbc));cyl(q,0,.067,0,.067,.053,.106,mat(0xeee0b9));cyl(q,0,.123,0,.056,.055,.007,mat(0x4b3327));const r=mesh(q,new T.TorusGeometry(.032,.009,7,12),mat(0xe8dbb3),.075,.075,0);return q}
function paper(g,x,y,z,w=.27,d=.19,rot=.12){const o=box(g,x,y,z,w,.012,d,mat(0xddce9d));o.rotation.y=rot;for(let i=0;i<5;i++){let p=box(g,x,y+.008,z+(i-2)*d/7,w*.64,.002,.006,mat(0x6b6350));p.rotation.y=rot}return o}
function telephone(g,x,y,z){const q=group(g,x,y,z),m=mat(0x262b27);box(q,0,.055,0,.25,.10,.21,m);cyl(q,0,.11,0,.078,.084,.025,mat(0x867f61));cyl(q,0,.125,0,.034,.034,.01,m);box(q,0,.15,-.06,.22,.045,.058,m);ell(q,-.108,.15,-.06,.04,.055,.05,m);ell(q,.108,.15,-.06,.04,.055,.05,m);return q}
function stool(g,x,z){const m=mat(0x715848);cyl(g,x,.045,z,.19,.23,.09,mat(0x666e64));cyl(g,x,.43,z,.046,.065,.8,mat(0x777d6d));cyl(g,x,.87,z,.24,.23,.12,mat(0x924f3e));const ring=mesh(g,new T.TorusGeometry(.14,.015,7,24),m,x,.35,z);ring.rotation.x=Math.PI/2}
function human(g,x,z,{coat=0x33403f,skin=0xc7a27d,hair=0x553b2c,hat=true,standing=false,turn=0,woman=false,apron=false}={}){
 const q=group(g,x,0,z);q.rotation.y=turn;q.userData.turn=turn;const c=figureMat(coat),shade=figureMat(new T.Color(coat).multiplyScalar(.77).getHex()),face=figureMat(skin),shirt=figureMat(0xe1d3b1),shoe=figureMat(0x242b28),hairM=figureMat(hair);
 const hip=standing?.81:.9,shoulder=standing?1.43:1.37,headY=shoulder+.29;
 sculpt(q,[[.01,-.10],[.17,-.06],[.22,.035],[woman?.165:.20,.18],[woman?.185:.215,.32],[woman?.20:.238,.43],[.19,.50],[.10,.54],[.035,.55]],0,hip,0,1,.62,c);
 ell(q,0,hip,.018,.205,.11,.137,shade,20);
 // Trousers and shoes follow seated or standing pose.
 for(const side of [-1,1]){const xx=side*.125;if(standing){beam(q,[xx,hip,0],[xx,.43,.01],.098,shade,.075);beam(q,[xx,.43,.01],[xx,.10,.01],.075,shade,.052)}else{beam(q,[xx,hip,0],[xx,.84,-.31],.105,shade,.08);beam(q,[xx,.84,-.31],[xx,.16,-.31],.075,shade,.053)}ell(q,xx,.075,standing?-.06:-.39,.082,.065,.15,shoe)}
 // Shirt and lapels with angular cloth folds.
 if(!woman){box(q,0,shoulder-.05,-.125,.092,.22,.024,shirt);for(const s of [-1,1]){const lap=box(q,s*.092,shoulder-.09,-.14,.075,.20,.032,shade);lap.rotation.z=s*.27}box(q,0,shoulder-.10,-.15,.035,.12,.014,mat(0x654438))}
 if(apron){box(q,0,hip+.15,-.15,.31,.40,.04,shirt)}
 // Shoulders, arms and hands resting naturally at counter.
 for(const side of [-1,1]){ell(q,side*.192,shoulder-.04,0,.074,.081,.084,c,20);const elbow=[side*.24,shoulder-.25,-.03],wrist=[side*.16,standing?1.04:1.18,-.37];beam(q,[side*.18,shoulder-.035,0],elbow,.084,c,.067);ell(q,...elbow,.068,.067,.067,c,16);beam(q,elbow,wrist,.069,c,.045);ell(q,wrist[0],wrist[1],wrist[2]-.036,.040,.027,.064,face,20)}
 cyl(q,0,shoulder+.085,0,.045,.055,.145,face);
 sculpt(q,[[.012,-.15],[.055,-.13],[.088,-.095],[.103,-.05],[.11,.025],[.112,.075],[.092,.12],[.055,.143],[.007,.15]],0,headY,0,1,.89,face);
 ell(q,0,headY-.085,-.022,.078,.055,.077,face,20);
 ell(q,0,headY+.002,-.100,.021,.035,.033,face,20);ell(q,0,headY-.067,-.096,.036,.004,.007,figureMat(0x865d4c),20);
 for(const side of [-1,1]){ell(q,side*.107,headY-.012,.003,.017,.032,.024,face,16);ell(q,side*.043,headY+.027,-.094,.018,.005,.007,figureMat(0x5c5144),16);ell(q,side*.043,headY+.026,-.10,.007,.006,.004,figureMat(0x302c28),12);let brow=box(q,side*.043,headY+.044,-.095,.035,.006,.009,hairM);brow.rotation.z=side*.08}
 ell(q,0,headY+.078,.021,.113,.087,.103,hairM,24);
 if(hat){const brim=cyl(q,0,headY+.102,0,.185,.185,.019,figureMat(0x3c4540),32);brim.scale.z=1.12;brim.rotation.z=.045;
 let crown=sculpt(q,[[.137,0],[.132,.035],[.12,.096],[.099,.115],[.066,.111],[.011,.105]],0,headY+.107,0,1,.88,figureMat(0x3d4542));crown.rotation.z=.045;
 const band=cyl(q,0,headY+.116,0,.132,.138,.021,figureMat(0x202d2c),32);band.scale.z=.89}
 else if(woman){ell(q,0,headY+.042,.065,.133,.129,.11,hairM,16);ell(q,.075,headY+.071,-.034,.07,.08,.077,hairM);ell(q,-.09,headY-.06,.04,.059,.10,.08,hairM);ell(q,.095,headY-.065,.039,.06,.103,.08,hairM)}else{cyl(q,0,headY+.12,0,.12,.12,.06,shirt);cyl(q,0,headY+.086,0,.124,.124,.02,shirt)}
 return q
}
function modelWindow(g,x,y,z,w,h,lit=false){box(g,x,y,z,w+.13,h+.12,.10,mat(0x514f43));box(g,x,y,z+.064,w,h,.045,lit?basic(0xb6a879):mat(0x18292c));box(g,x,y,z+.096,.035,h,.04,mat(0x5e6556));box(g,x,y+.08,z+.096,w,.036,.04,mat(0x5e6556));box(g,x,y-h/2-.06,z+.07,w+.25,.085,.20,mat(0x625c4b))}
function building(g,x,z,w,h,d,clr,sign){box(g,x,h/2,z,w,h,d,mat(clr,"brick"));for(let y=3.6;y<h-.45;y+=2.1){for(let col=-w/2+.85;col<w/2-.3;col+=1.7)modelWindow(g,x+col,y,z+d/2,.86,1.25,rnd()<.12)}box(g,x,2.57,z+d/2+.03,w,.2,.19,mat(0x4d4b3d));box(g,x,h-.1,z,w+.23,.17,d+.25,mat(0x3c463e));for(let i=0;i<Math.floor(w/2);i++){let dx=x-w/2+1+2*i;box(g,dx,1.27,z+d/2+.061,1.55,2.08,.11,mat(0x15292b));box(g,dx,1.27,z+d/2+.132,.045,2.08,.075,mat(0x3c463d));box(g,dx,1.82,z+d/2+.132,1.55,.045,.075,mat(0x3c463d))}if(sign)label(g,sign,x,2.71,z+d/2+.15,w-.4,.48,{bg:"#27352e",fg:"#c4b282",size:56,border:true})}
function lamp(g,x,z){cyl(g,x,1.65,z,.035,.053,3.3,mat(0x303d38));box(g,x,3.36,z,.27,.15,.28,mat(0x3c473d));cyl(g,x,3.24,z,.15,.13,.22,basic(0xd8c68a));cyl(g,x,3.42,z,.08,.19,.14,mat(0x3f463c));let l=new T.PointLight(0xffda8c,8,7,1.6);l.position.set(x,3.1,z);g.add(l)}
function pavement(g){box(g,0,-.11,5,80,.2,60,mat(0x303e3d,"plain"));box(g,-1,.01,-1,45,.19,11,mat(0x68706a,"tile"));box(g,-1,.055,4.49,45,.12,.24,mat(0x8a8b71));for(let i=-24;i<21;i+=2)box(g,i,.13,4.49,.025,.003,.24,mat(0x414941));box(g,14,.08,12,1.1,.17,8,mat(0x555d53));for(let i=0;i<85;i++){let x=rnd()*50-25,z=rnd()*14+5;box(g,x,.001,z,.3+rnd()*1.9,.006,.015+rnd()*.022,mat(rnd()>.5?0x414a44:0x253837))}}
function door(g,x,z,w=1.05,h=2.28,angle=0,signText){const q=group(g,x,0,z);q.rotation.y=angle;box(q,0,h/2,0,w+.13,h+.16,.17,mat(0x5a5a42));box(q,0,h/2,.1,w,h,.095,mat(0x43372b,"wood"));box(q,0,h*.65,.158,w*.77,h*.56,.016,mat(0x293b38));for(let i=-1;i<2;i++)box(q,i*w*.245,h*.65,.17,.028,h*.56,.035,mat(0x6b6148));box(q,w*.36,h*.45,.19,.039,.048,.065,mat(0xba9d59));if(signText)label(q,signText,0,h*.92,.18,w*.8,.2,{size:50,fg:"#cfbb83"});return q}
function baseInterior(g,w,d,{wall=0x9c9271,floor=0x594839}={}){box(g,0,-.09,0,w,.18,d,mat(floor,"wood"));box(g,0,1.5,-d/2,w,3,.17,mat(wall));box(g,-w/2,1.5,0,.17,3,d,mat(wall));box(g,w/2,1.5,0,.17,3,d,mat(wall));box(g,0,1.5,d/2,w,3,.17,mat(wall));box(g,0,3.07,0,w,.14,d,mat(0xa49a77));for(let side of [-1,1]){box(g,side*(w/2-.12),.13,0,.09,.26,d,mat(0x4e4836,"wood"));box(g,0,.13,side*(d/2-.12),w,.26,.09,mat(0x4e4836,"wood"))}}
function shade(g,x,y,z){cyl(g,x,y-.15,z,.10,.23,.23,mat(0x9b8b55,"plain",.12));cyl(g,x,y-.28,z,.185,.185,.018,basic(0xf1d991));let light=new T.PointLight(0xffd28a,9,5,1.5);light.position.set(x,y-.35,z);g.add(light)}
function desk(g,x,z,w=1.7,d=.65){const q=group(g,x,0,z);box(q,0,.75,0,w,.12,d,mat(0x72513a,"wood"));for(const a of [-1,1])for(const b of [-1,1])box(q,a*(w/2-.11),.36,b*(d/2-.10),.1,.72,.1,mat(0x574230,"wood"));box(q,0,.59,0,w*.6,.17,d*.95,mat(0x694a34,"wood"));return q}
function lampDesk(g,x,y,z){cyl(g,x,y+.03,z,.105,.12,.06,mat(0x958653));cyl(g,x,y+.22,z,.025,.025,.35,mat(0xb7a16b));cyl(g,x,y+.38,z,.09,.19,.18,mat(0x47634f));let l=new T.PointLight(0xffd8a0,2.2,3,1.5);l.position.set(x,y+.30,z);g.add(l)}
// Batch static geometry by material to keep draw calls low even on mobile GPUs.
function batchStatic(root,dynamic){
 root.updateMatrixWorld(true);const batches=new Map();const rootInverse=root.matrixWorld.clone().invert();
 function traverse(o){if(dynamic.has(o))return;if(o.isMesh&&!o.material.transparent&&!Array.isArray(o.material)){const a=batches.get(o.material)||[];a.push(o);batches.set(o.material,a)}for(const child of [...o.children])traverse(child)}
 traverse(root);
 for(const [material,list] of batches){if(list.length<3)continue;const positions=[],normals=[],uvs=[];
  for(const item of list){let geo=item.geometry.index?item.geometry.toNonIndexed():item.geometry.clone();geo.applyMatrix4(rootInverse.clone().multiply(item.matrixWorld));const a=geo.getAttribute("position"),n=geo.getAttribute("normal"),u=geo.getAttribute("uv");for(let j=0;j<a.count;j++){positions.push(a.getX(j),a.getY(j),a.getZ(j));normals.push(n?n.getX(j):0,n?n.getY(j):1,n?n.getZ(j):0);uvs.push(u?u.getX(j):0,u?u.getY(j):0)}geo.dispose();item.removeFromParent();item.geometry.dispose()}
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));geo.setAttribute("normal",new T.Float32BufferAttribute(normals,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));geo.computeBoundingSphere();root.add(new T.Mesh(geo,material));
 }
}
export class World{
 constructor(el){
  this.el=el;this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:"high-performance",alpha:false});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.3));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.06;el.appendChild(this.renderer.domElement);this.camera=new T.PerspectiveCamera(57,1,.05,100);this.scene=new T.Scene();this.scene.background=new T.Color(0x14272d);this.scene.fog=new T.FogExp2(0x14272b,.018);this.scene.add(new T.HemisphereLight(0xb0c6c4,0x756d5c,1.25));const fill=new T.DirectionalLight(0x9bb4bc,.95);fill.position.set(8,8,14);this.scene.add(fill);this.groups={};this.hotspots={};this.actors={};this.steams=[];this.buildStreet();this.buildHotel();this.buildRoom();this.buildOffice();const dynamic=new Set([...Object.values(this.actors),...this.steams]);for(const g of Object.values(this.groups))batchStatic(g,dynamic);this.select("diner");this.resize();window.addEventListener("resize",()=>this.resize())
 }
 resize(){const w=this.el.clientWidth,h=this.el.clientHeight;this.renderer.setPixelRatio(Math.max(.78,Math.min(devicePixelRatio,1.35,Math.sqrt(1050000/(w*h)))));this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix()}
 addHot(place,id,label,x,y,z){(this.hotspots[place]??=[]).push({id,label,position:V(x,y,z)})}
 buildStreet(){
  const g=this.groups.street=group(this.scene);pavement(g);
  building(g,-13.7,-3.7,10.2,9,5.6,0x4a514a,"THE  MARLOWE");
  building(g,-22,-3.5,6,7.1,5,0x464a42,"HALE PRINTING");
  building(g,11.6,-4.6,8.8,8,6,0x40504b,"DRUGS · TOBACCO");
  building(g,19,-5.4,6,10,7,0x3b4b49);
  building(g,0,-7.2,13,9.4,3.6,0x404b46);
  for(let x=-24;x<32;x+=8){building(g,x,28,7.8,7+rnd()*5,6,0x314440)}
  door(g,-13.7,-.79,1.3,2.35,0,"MARLOWE");door(g,-22,-.89,1.15,2.25,0,"HALE");
  lamp(g,-17.9,3.8);lamp(g,9.6,3.8);lamp(g,-8.6,3.9);
  // Corner diner, arranged from scratch with broad window panes and a curved counter.
  const d=group(g);
  const facade=[[-6.43,-4.25],[-6.43,1.92]];
  for(let i=1;i<=10;i++){let a=Math.PI-(Math.PI/2)*i/10;facade.push([-4.55+1.88*Math.cos(a),1.92+1.88*Math.sin(a)])}
  facade.push([6.43,3.8],[6.43,-4.25]);
  const fp=[...facade];
  footprint(d,fp,0,.22,mat(0xa7a180,"tile"));
  box(d,0,1.92,-4.25,12.8,3.8,.18,mat(0xbcb287,"plain",.07));
  footprint(d,fp,3.73,.34,mat(0x827b59,"plain",.12));
  footprint(d,fp,4.07,.55,mat(0x695a41));
  // Ribbons of curved green tile, clear panes and the rounded copper fascia.
  const glass=basic(0xb0c6a7,.035);
  for(let i=0;i<facade.length-1;i++){
   const a=facade[i],b=facade[i+1];
   panel(d,a,b,.46,.70,.18,mat(0x496f5e,"tile"));
   panel(d,a,b,.84,.10,.23,mat(0x95a084));
   panel(d,a,b,2.27,2.76,.010,glass);
   panel(d,a,b,3.69,.12,.21,mat(0x828365));
   panel(d,a,b,4.18,.47,.20,mat(0x7c6340));
   panel(d,a,b,4.45,.085,.28,mat(0x65583f));
  }
  // Only structural mullions, keeping the large expanse of glass open.
  for(const x of [-4.55,-1.34,1.75,4.45,6.43])box(d,x,2.30,3.8,.065,2.83,.11,mat(0x75856a));
  for(const k of [1,4,8,11]){const [x,z]=facade[k];box(d,x,2.30,z,.079,2.83,.079,mat(0x75856a))}
  for(let z=-3.95;z<1.7;z+=2.65){box(d,6.43,2.3,z,.12,2.83,.065,mat(0x75856a));box(d,-6.43,2.3,z,.12,2.83,.065,mat(0x75856a))}
  label(d,"P H I L L I E S   ·   C O F F E E",1.0,4.19,3.92,10.3,.43,{bg:"#7b6844",fg:"#e4ce95",size:41});
  label(d,"PHILLIES",-6.55,4.16,-1.12,5.75,.40,{bg:"#796542",fg:"#e5ce9b",size:52,angle:-Math.PI/2});
  door(d,5.45,3.91,.84,2.60,0,"OPEN");
  // Warm continuous ceiling strips and interior wall surfaces.
  box(d,0,3.65,-.8,10.7,.065,.18,basic(0xffe5a1));box(d,0,3.65,2.15,10.2,.065,.14,basic(0xffe8a4));
  for(let x=-4;x<6;x+=3.3){const l=new T.PointLight(0xffe5b4,14,10,1.65);l.position.set(x,3.3,-.1);d.add(l)}
  box(d,0,.62,-4.11,12.7,1.15,.1,mat(0x66735a));box(d,0,1.2,-4.04,12.7,.085,.13,mat(0xa8a17c));box(d,0,3.25,-4.10,12.7,.105,.085,mat(0xa59d76));
  // Long wrap-around polished mahogany counter.
  rounded(d,.15,.19,-.25,9.85,2.58,.98,.77,mat(0x765338,"wood"));rounded(d,.15,1.17,-.25,10.2,2.76,.11,.83,mat(0xad8454,"wood",.04));rounded(d,.15,1.285,-.25,10.18,2.74,.035,.8,mat(0xb8915e,"wood",.04));
  for(let x=-4.1;x<4.7;x+=1.18)stool(d,x,1.9);
  stool(d,1.78,-1.92);stool(d,2.99,-1.92);stool(d,5.55,-.15);stool(d,5.55,-1.3);
  cup(d,1.57,1.32,-1.19);cup(d,3.27,1.32,-1.19);for(const x of [-2.94,-.75]){cup(d,x,1.32,.82);const steam=group(d,x,1.48,.82);for(let i=0;i<4;i++){let p=ell(steam,(rnd()-.5)*.03,i*.075,0,.028+i*.009,.055,.028+i*.009,basic(0xe7dfbe,.035));p.userData.i=i}this.steams.push(steam)}
  paper(d,2.8,1.332,-1.19,.39,.23);paper(d,-2.5,1.332,.73,.24,.15);
  for(let i of [-3.9,.5,4.1]){const s=group(d,i,1.32,-.13);cyl(s,0,.074,0,.051,.064,.146,mat(0xc9c2a3));cyl(s,0,.155,0,.055,.055,.023,mat(0x9ba698));box(s,.16,.06,0,.15,.12,.10,mat(0xa49b7d));box(s,.16,.14,0,.11,.058,.06,mat(0xcfccac))}
  const till=group(d,4.8,1.32,-.15);box(till,0,.09,0,.38,.18,.31,mat(0x35483c));box(till,0,.24,-.04,.37,.18,.19,mat(0x778069));for(let y=0;y<3;y++)for(let x=0;x<6;x++)cyl(till,-.125+x*.05,.198,.11-y*.04,.015,.015,.02,mat(0xc6b690),10);
  box(d,0,1.51,-4.0,11.9,.08,.19,mat(0x8d8968));
  const key=group(d,1.64,1.34,-1.14);cyl(key,0,0,0,.055,.055,.016,mat(0xb7a069));box(key,.09,0,0,.15,.017,.027,mat(0xc7a96d));box(key,.155,0,.024,.035,.018,.06,mat(0xc7a96d));this.actors.key=key;
  // Service area and coffee urns.
  box(d,0,.92,-3.3,11.4,.96,.91,mat(0x53614e));box(d,0,1.43,-3.3,11.6,.11,1,mat(0x9a9c7e));
  for(const x of [-3.2,-2.2]){cyl(d,x,1.70,-3.35,.23,.225,.52,mat(0x859087));cyl(d,x,1.98,-3.35,.25,.25,.055,mat(0x909a8b));cyl(d,x,2.04,-3.35,.055,.055,.08,mat(0x3d463b));beam(d,[x,1.55,-3.12],[x,1.55,-2.93],.037,mat(0x7a8171))}
  for(let i=0;i<5;i++){cyl(d,.5+i*.35,1.5,-3.36,.1,.10,.17,mat(0xccbc94));cyl(d,.5+i*.35,1.60,-3.36,.105,.105,.021,mat(0x876d4b))}
  telephone(d,4.65,1.49,-3.28);
  label(d,"COFFEE     PIE     SANDWICHES\n5¢          10¢          15¢",.2,2.74,-4.13,4.8,.85,{bg:"#b4aa7d",fg:"#514936",size:30,border:true});
  clock(d,4.65,2.82,-4.13);
  this.actors.thomas=human(d,-2.93,1.91,{coat:0x263f47,hair:0x39352c,hat:true,turn:.05});
  this.actors.eleanor=human(d,1.78,-1.92,{coat:0xa63d34,hair:0x96552c,skin:0xd0a17c,hat:false,woman:true,turn:Math.PI+.15});
  this.actors.arthur=human(d,2.99,-1.92,{coat:0x3a4340,skin:0xbd9874,turn:Math.PI-.32});
  this.actors.frank=human(d,-.25,-2.23,{coat:0xded3aa,skin:0xbc9570,hair:0x5b4b3c,hat:false,standing:true,apron:true,turn:Math.PI});
  this.actors.endThomas=human(d,5.5,4.95,{coat:0x263f47,hair:0x39352c,standing:true,turn:Math.PI/2});
  this.actors.endEleanor=human(d,4.1,2.78,{coat:0xa63d34,hair:0x96552c,skin:0xd0a17c,hat:false,woman:true,standing:true,turn:-Math.PI/2});
  this.actors.endArthur=human(d,3.27,2.78,{coat:0x3a4340,skin:0xbd9874,standing:true,turn:-Math.PI/2});

  // Broad light from the diner on the sidewalk; subtle transparent amber geometry.
  const lightCanvas=document.createElement("canvas");lightCanvas.width=256;lightCanvas.height=128;const lc=lightCanvas.getContext("2d"),gradient=lc.createRadialGradient(128,12,6,128,12,150);gradient.addColorStop(0,"rgba(236,208,134,.29)");gradient.addColorStop(.48,"rgba(208,179,110,.13)");gradient.addColorStop(1,"rgba(190,159,93,0)");lc.fillStyle=gradient;lc.fillRect(0,0,256,128);const lt=new T.CanvasTexture(lightCanvas);lt.colorSpace=T.SRGBColorSpace;const spill=new T.Mesh(new T.PlaneGeometry(15,7),new T.MeshBasicMaterial({map:lt,transparent:true,depthWrite:false}));spill.rotation.x=-Math.PI/2;spill.position.set(.25,.116,7.1);g.add(spill);
  // Hotspots use world coordinates and labels; no invisible walls are tied to narrative.
  [["letter","Letter in your pocket",-2.5,1.36,.72],["coffee","Your coffee",-2.94,1.42,.82],["frank","Frank, the night attendant",-.25,1.68,-2.23],["eleanor","Woman in red",1.78,1.65,-1.92],["arthur","Man with the newspaper",2.99,1.65,-1.92],["phone","Ringing telephone",4.65,1.66,-3.28],["key","Brass key",1.64,1.40,-1.14],["dinerExit","Diner door",5.45,1.4,3.79],["finish","Consider the notice",-2.4,1.42,.85]].forEach(a=>this.addHot("diner",...a));
  [["dinerDoor","Phillies diner",5.45,1.5,3.95],["hotelDoor","The Marlowe Hotel",-13.7,1.5,-.72],["officeDoor","Hale Printing",-22,1.5,-.82],["streetlamp","Streetlamp",-17.9,2,3.8]].forEach(a=>this.addHot("street",...a));
 }
 buildHotel(){
  const g=this.groups.hotel=group(this.scene);baseInterior(g,8,7,{wall:0x95835e,floor:0x67533d});const rug=box(g,0,.012,0,3,.025,4.8,mat(0x665044));box(g,0,.025,0,2.8,.01,4.6,mat(0x7c6750));
  box(g,-1, .59,-1.8,4.5,1.18,.9,mat(0x644630,"wood"));box(g,-1,1.21,-1.8,4.62,.10,1.03,mat(0x9a7652,"wood"));lampDesk(g,-2.2,1.28,-1.8);paper(g,-.5,1.278,-1.64,.42,.28);telephone(g,-2.9,1.28,-1.8);human(g,-1.1,-2.76,{coat:0x4e5144,skin:0xbc9a74,standing:true,hat:false,turn:Math.PI});label(g,"THE MARLOWE",-.9,2.4,-3.4,3.3,.42,{bg:"#63543a",fg:"#dfce9a",border:true});clock(g,1.6,2.35,-3.39);door(g,2.7,-3.38,1.02,2.36,0,"12");door(g,0,3.38,1.15,2.4,Math.PI,"STREET");
  for(let x=-3.4;x<3.8;x+=1.2)box(g,x,.45,3.24,.7,.8,.40,mat(0x485e50));shade(g,0,2.9,.4);
  [["register","Hotel register",-.5,1.35,-1.64],["clerk","Night clerk",-1.1,1.75,-2.76],["roomDoor","Room 12",2.7,1.42,-3.30],["hotelExit","Hotel entrance",0,1.42,3.29]].forEach(a=>this.addHot("hotel",...a))
 }
 buildRoom(){
  const g=this.groups.room=group(this.scene);baseInterior(g,6.5,6.5,{wall:0xa39b77,floor:0x6c5c45});door(g,0,3.11,1,2.34,Math.PI,"HALL");modelWindow(g,-1.0,1.8,-3.12,1.8,1.65,true);box(g,-1.98,1.8,-3.0,.28,1.85,.14,mat(0x75614b));box(g,-.03,1.8,-3.0,.28,1.85,.14,mat(0x75614b));desk(g,1.73,-2.55,2.2,1);lampDesk(g,2.40,.82,-2.7);paper(g,1.4,.828,-2.38,.36,.26);paper(g,1.87,.829,-2.37,.27,.21,-.18);box(g,-1.67,.33,-.45,1.75,.40,2.75,mat(0x604e36,"wood"));box(g,-1.67,.61,-.45,1.75,.18,2.72,mat(0xcbc2a0));box(g,-1.67,.70,.10,1.73,.12,1.75,mat(0x65745e));box(g,-1.67,.89,-1.90,1.90,.90,.18,mat(0x655139,"wood"));ell(g,-1.67,.76,-1.51,.72,.16,.38,mat(0xd7ceb2));paper(g,-1.5,.77,.55,.25,.18);box(g,2.84,1.1,.72,.70,2.2,1.3,mat(0x67523a,"wood"));box(g,2.47,1.09,.72,.035,2.0,1.16,mat(0x796147,"wood"));shade(g,.3,2.97,.1);const rug=box(g,.3,.014,.45,1.0,.018,3.1,mat(0x875a48));
  [["receipt","Receipt on the writing desk",1.4,.90,-2.38],["photo","Photograph on the desk",1.87,.90,-2.37],["notebook","Torn page on the bed",-1.5,.83,.55],["window","Hotel window",-1,1.8,-3.07],["roomExit","Door to the hallway",0,1.4,3.07]].forEach(a=>this.addHot("room",...a))
 }
 buildOffice(){
  const g=this.groups.office=group(this.scene);baseInterior(g,7.5,7.5,{wall:0x7f856e,floor:0x5d5d4d});door(g,0,3.61,1.12,2.35,Math.PI,"STREET");modelWindow(g,1.9,2,-3.62,1.5,1.55,false);desk(g,-1.9,-2.8,2.1,.82);lampDesk(g,-2.65,.82,-2.9);paper(g,-1.9,.83,-2.64,.39,.3);
  for(let x=-3;x<.7;x+=.8){box(g,x,1.07,-3.28,.72,2.12,.46,mat(0x675c41,"wood"));for(let y=.28;y<2.05;y+=.38){box(g,x,y,-3.03,.65,.29,.065,mat(0x827358,"wood"));box(g,x,y,-2.98,.15,.038,.03,mat(0xb1a170));label(g,"1931",x+.19,y+.06,-2.986,.19,.09,{bg:"#a99f7d",fg:"#453e32",size:50})}}
  // Letterpress with heavy flywheel, stacked paper, and an ink roller.
  const press=group(g,1.90,0,-.4);const iron=mat(0x34453e);box(press,0,.12,0,1.7,.24,1.65,iron);box(press,-.55,.79,0,.32,1.3,1.3,iron);box(press,.55,.79,0,.32,1.3,1.3,iron);box(press,0,1.18,0,1.4,.18,1.47,iron);box(press,0,.69,.10,1.35,.11,1.23,mat(0x76806a));for(let i=0;i<3;i++) {let r=cyl(press,0,.94,-.4+i*.38,.12,.12,1.2,mat(0x313c34));r.rotation.z=Math.PI/2}let wheel=mesh(press,new T.TorusGeometry(.58,.075,9,24),iron,.91,.74,0);wheel.rotation.y=Math.PI/2;for(let i=0;i<6;i++){let a=i*Math.PI/3;beam(press,[.91,.74,0],[.91,.74+Math.cos(a)*.54,Math.sin(a)*.54],.034,iron)}desk(g,-2.9,1.3,1.2,1);paper(g,-2.9,.83,1.22,.35,.25);for(let j=0;j<5;j++)box(g,2.8,.05+j*.11,2.4,1.05,.11,.72,mat(0xb9ad86));shade(g,-.7,2.92,0);shade(g,1.7,2.95,-.9);
  [["notice","Original telegram / Job 413",-1.9,.9,-2.64],["negative","Film sleeve",-2.9,.9,1.22],["press","Letterpress",1.9,1.2,-.4],["officeExit","Print shop door",0,1.42,3.56]].forEach(a=>this.addHot("office",...a))
 }
 select(place){this.place=place;for(const [k,g] of Object.entries(this.groups))g.visible=k===(place==="diner"?"street":place);this.scene.fog.density=place==="street"||place==="diner"?.014:.003}
 setActors(state,cinematic=false){
  const ending=cinematic?state.ending:null;this.actors.thomas.visible=cinematic&&(!ending||ending==="silence");
  this.actors.eleanor.visible=(!state.clues.includes("call")||state.clues.includes("notice"))&&!ending;
  this.actors.arthur.visible=ending!=="together";this.actors.endThomas.visible=ending==="alone"||ending==="together";this.actors.endEleanor.visible=ending==="together";this.actors.endArthur.visible=ending==="together";this.actors.key.visible=state.clues.includes("call")&&!state.clues.includes("key")
 }
 render(t=0){for(const [i,s] of this.steams.entries()){s.position.y=1.47+Math.sin(t*.001+i)*.035;s.rotation.z=Math.sin(t*.0007+i)*.12}
  for(const [i,q] of Object.values(this.actors).entries())if(Number.isFinite(q.userData.turn)&&q.visible)q.rotation.y=q.userData.turn+.014*Math.sin(t*.0006+i*1.7);
  this.renderer.render(this.scene,this.camera)
 }
 introPose(progress){const t=progress<.19?0:Math.min(1,(progress-.19)/.81);const e=t*t*(3-2*t);
  const aspect=this.camera.aspect;const scale=aspect<1?Math.min(1.62,1/aspect):1;
  const start=V(-1.9+(-9.6+1.9)*scale,2.65,12.9*scale);const mid=V(-3.9,2.25,7.0);const end=V(-2.93,1.60,2.45);
  this.camera.position.copy(new T.CatmullRomCurve3([start,mid,end]).getPoint(e));
  let target=V(-1.9,2.10,.20).lerp(V(-1.15,1.49,-1.65),e);this.camera.lookAt(target);this.camera.fov=50+e*11+(aspect<1?9:0);this.camera.updateProjectionMatrix()
 }
 getHotspots(){return this.hotspots[this.place]||[]}
 project(h){const v=h.position.clone().project(this.camera);return{x:(v.x*.5+.5)*this.el.clientWidth,y:(-.5*v.y+.5)*this.el.clientHeight,visible:v.z>=-1&&v.z<=1&&Math.abs(v.x)<1.05&&Math.abs(v.y)<1.05&&h.position.clone().sub(this.camera.position).dot(this.camera.getWorldDirection(V(0,0,0)))>0}}
}
export const SPAWNS={diner:{p:[-2.93,1.6,2.45],yaw:-.42},street:{p:[5.4,1.67,5.8],yaw:Math.PI/2},hotel:{p:[0,1.65,2.4],yaw:0},room:{p:[0,1.65,2.4],yaw:0},office:{p:[0,1.65,2.65],yaw:0}};
export function spawnFor(place,from){if(place==="street"){if(from==="hotel")return{p:[-13.7,1.67,1.3],yaw:Math.PI};if(from==="office")return{p:[-22,1.67,1.3],yaw:Math.PI}}if(place==="hotel"&&from==="room")return{p:[2.6,1.65,-2.4],yaw:Math.PI};return SPAWNS[place]}
export function allowed(place,x,z){
 if(place==="diner")return x>-5.85&&x<5.9&&z>1.40&&z<3.45&&!(x< -4.55&&z>1.92&&Math.hypot(x+4.55,z-1.92)>1.63);
 if(place==="street")return x>-24&&x<16&&z>-.35&&z<12&&!(x>-6.65&&x<6.65&&z<4.14);
 if(place==="hotel")return x>-3.68&&x<3.68&&z>-3.1&&z<3.08&&!(x>-3.45&&x<1.40&&z>-2.4&&z< -1.2);
 if(place==="room")return x>-2.92&&x<2.92&&z>-2.92&&z<2.92&&!(x>-2.72&&x<-.65&&z>-1.95&&z<1.03)&&!(x>.55&&x<2.92&&z<-1.79)&&!(x>2.2&&z>-.1&&z<1.55);
 if(place==="office")return x>-3.4&&x<3.4&&z>-3.4&&z<3.4&&!(x>.88&&x<3.1&&z>-1.4&&z<.6)&&!(x<-1&&z<-2.25)&&!(x<-2.18&&z>.7&&z<1.9);
 return false
}
