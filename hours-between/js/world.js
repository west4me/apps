import * as T from "../../timewalk/three.module.min.js";
import {human} from "./figures.js?v=6";
import {ArtPass} from "./art-pass.js?v=6";
import {DINER,COUNTER,STOOLS,dinerWalkable,clockAngles} from "./diner-layout.js?v=1";
const V=(x,y,z)=>new T.Vector3(x,y,z);
const palette={night:0x142427,wall:0xc4bb8f,cream:0xe5d6a0,green:0x36524b,dark:0x263b39,red:0x923e37,wood:0x75513b,brass:0xb6a06b};
let seed=842;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const textures=new Map();
function painted(kind="plain"){
 if(textures.has(kind))return textures.get(kind);
 const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d");
 x.fillStyle="#e8e3d8";x.fillRect(0,0,256,256);
 for(let i=0;i<110;i++){let px=rnd()*276-10,py=rnd()*276-10;let n=168+rnd()*76;
 x.fillStyle="rgba("+n+","+Math.max(0,n-2)+","+Math.max(0,n-8)+","+(0.09+rnd()*.12)+")";x.fillRect(px,py,10+rnd()*56,3+rnd()*21)}
 
 // Layer broad brush marks, transitions and fine pigment tooth. Texture is
 // grayscale so the base material and warm or cool scene light set the hue.
 for(let i=0;i<520;i++){const n=192+rnd()*59,px=rnd()*264-4,py=rnd()*264-4;x.strokeStyle="rgba("+n+","+n+","+Math.max(0,n-4)+","+(0.09+rnd()*.20)+")";x.lineCap="round";x.lineWidth=1+rnd()*16;x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+4+rnd()*12,py+(rnd()-.5)*5,px+10+rnd()*39,py+(rnd()-.5)*9);x.stroke()}
 for(let i=0;i<2800;i++){const n=175+rnd()*80;x.fillStyle="rgba("+n+","+n+","+n+",.11)";x.fillRect(rnd()*256,rnd()*256,.4+rnd()*1.4,.4+rnd()*1.4)}
 if(kind==="wood"){for(let i=0;i<65;i++){let y=rnd()*256;x.strokeStyle="rgba(72,53,45,"+(.025+rnd()*.045)+")";x.lineWidth=.5+rnd()*1.25;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(96,y+(rnd()-.5)*7,175,y+(rnd()-.5)*7,256,y+1);x.stroke()}}
 if(kind==="brick"){for(let row=0;row<16;row++){for(let col=-1;col<9;col++){let px=col*32+(row%2)*16,py=row*16,n=218+rnd()*22;x.fillStyle="rgba("+n+","+n+","+n+",.23)";x.fillRect(px+1,py+1,30,14)}}x.strokeStyle="#999c9580";x.lineWidth=.7;for(let y=0;y<=256;y+=16){x.beginPath();x.moveTo(0,y);x.lineTo(256,y);x.stroke();for(let z=(y/16%2)*16;z<256;z+=32){x.beginPath();x.moveTo(z,y);x.lineTo(z,y+16);x.stroke()}}}
 if(kind==="tile"){x.strokeStyle="#777f7966";x.lineWidth=1.15;for(let z=0;z<=256;z+=64){x.beginPath();x.moveTo(z,0);x.lineTo(z,256);x.stroke();x.beginPath();x.moveTo(0,z);x.lineTo(256,z);x.stroke()}}
 if(kind==="metal"){for(let i=0;i<200;i++){let n=185+rnd()*55;x.strokeStyle="rgba("+n+","+n+","+n+",.10)";x.lineWidth=.5+rnd();x.beginPath();x.moveTo(rnd()*256,0);x.lineTo(rnd()*256,256);x.stroke()}}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;textures.set(kind,tex);return tex
}
const mats={};
const authoredKinds={
 brick:{cell:[0,0],tile:[1.58,1.02]},
 greenpaint:{cell:[1,0],tile:[1.65,1.65]},
 plaster:{cell:[0,1],tile:[2.65,2.40]},
 mahogany:{cell:[1,1],tile:[1.9,.87]}
};
function artKind(color,kind){
 if(authoredKinds[kind])return kind;
 const r=(color>>16)&255,g=(color>>8)&255,b=color&255;
 if(kind==="wood"&&r>g*1.09&&g>=b)return "mahogany";
 if(kind==="wood"&&g>r*1.10&&g>b*.98)return "greenpaint";
 return null;
}
function mat(color,kind="plain",emissive=0){
 const key=[color,kind,emissive].join();if(!mats[key]){
  const wood=kind==="wood"||kind==="mahogany",metal=kind==="metal";
  const m=new T.MeshStandardMaterial({color,roughness:wood?.57:metal?.38:.91,metalness:metal?.22:0,flatShading:false,map:painted(kind),bumpMap:kind==="brick"||wood?painted(kind):null,bumpScale:kind==="brick"?.022:.006,emissive:color,emissiveIntensity:emissive});
  m.userData.artKind=artKind(color,kind);m.userData.baseColor=m.color.clone();mats[key]=m
 }return mats[key]
}
// Load four original hand-painted material swatches. Extract the quadrants at
// runtime so each can tile independently. Preserve the intended lighting palette:
 // normalise the texture's average diffuse colour, leaving brush pigments intact.
function loadPaintedMaterials(){
 return new Promise(resolve=>{const image=new Image();image.decoding="async";
 image.onload=()=>{
  const maps={};
  for(const [kind,{cell}] of Object.entries(authoredKinds)){
   const c=document.createElement("canvas");c.width=c.height=512;
   const x=c.getContext("2d",{willReadFrequently:true}),half=image.width/2;
   x.drawImage(image,cell[0]*half+2,cell[1]*half+2,half-4,half-4,0,0,512,512);
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;tex.anisotropy=4;
   const bytes=x.getImageData(0,0,512,512).data,avg=[0,0,0];let n=0;
   const linear=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};
   for(let i=0;i<bytes.length;i+=96){avg[0]+=linear(bytes[i]);avg[1]+=linear(bytes[i+1]);avg[2]+=linear(bytes[i+2]);n++}
   if(kind==="brick"){
    const srgb=v=>Math.round(255*(v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055));
    x.globalAlpha=.18;x.fillStyle="rgb("+avg.map(v=>srgb(v/n)).join(",")+")";x.fillRect(0,0,512,512);x.globalAlpha=1;tex.needsUpdate=true;
   }
   maps[kind]={tex,avg:avg.map(v=>Math.max(.012,v/n))}
  }
  for(const m of Object.values(mats)){
   const kind=m.userData.artKind,source=maps[kind];if(!source)continue;
   const base=m.userData.baseColor;
   m.map=source.tex;
   m.color.setRGB(base.r/source.avg[0],base.g/source.avg[1],base.b/source.avg[2]);
   if(kind==="brick"||kind==="mahogany"){m.bumpMap=source.tex;m.bumpScale=kind==="brick"?.013:.008}
   m.needsUpdate=true
  }resolve(true)
 };
 image.onerror=()=>{console.warn("Painted material atlas unavailable; using procedural material");resolve(false)};
 image.src=new URL("../assets/material-atlas.webp",import.meta.url).href;
 });
}
function basic(color,opacity=1){return new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide})}
function mesh(g,geo,m,x,y,z){let o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;o.castShadow=!m.transparent&&!m.isMeshBasicMaterial;g.add(o);return o}
function box(g,x,y,z,w,h,d,m){
 const geo=new T.BoxGeometry(w,h,d),kind=m.userData.artKind;
 if(kind){
  const [tw,th]=authoredKinds[kind].tile,uv=geo.getAttribute("uv"),faces=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for(let side=0;side<6;side++)for(let i=side*4;i<side*4+4;i++)uv.setXY(i,uv.getX(i)*faces[side][0]/tw,uv.getY(i)*faces[side][1]/th);
 }
 return mesh(g,geo,m,x,y,z)
}
function cyl(g,x,y,z,r1,r2,h,m,seg=20){return mesh(g,new T.CylinderGeometry(r1,r2,h,seg),m,x,y,z)}
function ell(g,x,y,z,rx,ry,rz,m,seg=16){let o=mesh(g,new T.SphereGeometry(1,seg,12),m,x,y,z);o.scale.set(rx,ry,rz);return o}
function beam(g,a,b,r,m,r2=r){let p=V(...a),q=V(...b),dir=q.clone().sub(p);let o=cyl(g,...p.clone().add(q).multiplyScalar(.5).toArray(),r2,r,dir.length(),m,10);o.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return o}
function group(g,x=0,y=0,z=0){let q=new T.Group();q.position.set(x,y,z);g.add(q);return q}
function rectShape(w,d,r=.3){const s=new T.Shape();s.moveTo(-w/2+r,-d/2);s.lineTo(w/2-r,-d/2);s.quadraticCurveTo(w/2,-d/2,w/2,-d/2+r);s.lineTo(w/2,d/2-r);s.quadraticCurveTo(w/2,d/2,w/2-r,d/2);s.lineTo(-w/2+r,d/2);s.quadraticCurveTo(-w/2,d/2,-w/2,d/2-r);s.lineTo(-w/2,-d/2+r);s.quadraticCurveTo(-w/2,-d/2,-w/2+r,-d/2);return s}
function rounded(g,x,y,z,w,d,h,r,m){let geo=new T.ExtrudeGeometry(rectShape(w,d,r),{depth:h,bevelEnabled:false,curveSegments:8});geo.rotateX(-Math.PI/2);return mesh(g,geo,m,x,y,z)}
function footprint(g,points,y,height,m){const s=new T.Shape();points.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();const geo=new T.ExtrudeGeometry(s,{depth:height,bevelEnabled:false});geo.rotateX(-Math.PI/2);return mesh(g,geo,m,0,y,0)}
function panel(g,a,b,y,h,depth,m){let dx=b[0]-a[0],dz=b[1]-a[1];let o=box(g,(a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.hypot(dx,dz)+.014,h,depth,m);o.rotation.y=-Math.atan2(dz,dx);return o}
function dinerGlass(){
 return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`varying vec3 worldPosition;varying vec3 worldNormal;varying vec2 coords;void main(){coords=uv;worldPosition=(modelMatrix*vec4(position,1.0)).xyz;worldNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
 fragmentShader:`varying vec3 worldPosition;varying vec3 worldNormal;varying vec2 coords;
 void main(){vec3 v=normalize(cameraPosition-worldPosition);float rim=pow(1.0-abs(dot(v,worldNormal)),3.1);
 float band=exp(-pow((coords.y-.35+.12*sin(coords.x*5.0))*7.2,2.0));float streak=exp(-pow((coords.x-.21-.028*coords.y)*27.0,2.0));
 vec3 c=mix(vec3(.071,.18,.17),vec3(.38,.47,.37),band*.65+streak*.14);gl_FragColor=vec4(c,.012+.10*rim+.017*band);}
 `})
}
function glazing(g,points,y0,y1,material){
 const pos=[],uv=[],indices=[],lengths=[0];for(let i=1;i<points.length;i++)lengths.push(lengths.at(-1)+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
 for(let i=0;i<points.length;i++){const [x,z]=points[i],u=lengths[i]/lengths.at(-1);pos.push(x,y0,z,x,y1,z);uv.push(u,0,u,1)}
 for(let i=0;i<points.length-1;i++){const a=i*2;indices.push(a,a+2,a+1,a+1,a+2,a+3)}
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();return mesh(g,geo,material,0,0,0)
}
let steamMap;
function steam(g,x,y,z){
 if(!steamMap){const c=document.createElement("canvas");c.width=96;c.height=192;const ctx=c.getContext("2d");ctx.lineCap="round";
 for(let i=0;i<7;i++){ctx.strokeStyle="rgba(239,236,209,"+(.025+i*.011)+")";ctx.lineWidth=8+i*1.6;ctx.filter="blur("+(2+i*.5)+"px)";ctx.beginPath();ctx.moveTo(44+i*1.2,185);ctx.bezierCurveTo(80-i*3,142,11+i*2,103,45+i*2,60);ctx.bezierCurveTo(63-i*3,38,34+i*2,20,51+i*2,1);ctx.stroke()}
 steamMap=new T.CanvasTexture(c);steamMap.colorSpace=T.SRGBColorSpace}
 const q=group(g,x,y,z);const plume=new T.Sprite(new T.SpriteMaterial({map:steamMap,transparent:true,opacity:.52,depthWrite:false}));plume.position.set(0,.15,0);plume.scale.set(.22,.36,1);q.add(plume);return q
}
function figureMat(color){const key="figure"+color;if(!mats[key]){mats[key]=mat(color).clone();mats[key].flatShading=false}return mats[key]}
function sculpt(g,profile,x,y,z,sx,sz,m){const o=mesh(g,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),24),m,x,y,z);o.scale.set(sx,1,sz);return o}
function label(g,text,x,y,z,w,h,{bg="#26332e",fg="#e8d8aa",size=48,font="Georgia",border=false,angle=0,glow=0}={}){
 const c=document.createElement("canvas");c.width=768;c.height=Math.max(72,Math.round(768*h/w));let ctx=c.getContext("2d");
 if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height)}
 if(border){ctx.strokeStyle=fg;ctx.globalAlpha=.57;ctx.lineWidth=2;ctx.strokeRect(9,9,c.width-18,c.height-18);ctx.globalAlpha=1}
 ctx.fillStyle=fg;ctx.font="bold "+(size*1.45)+"px "+font;ctx.textAlign="center";ctx.textBaseline="middle";text.split("\n").forEach((s,i,a)=>ctx.fillText(s,c.width/2,c.height/2+(i-(a.length-1)/2)*size*1.48,c.width-30));
 // Faint wear and stippling break up the perfect computer lettering.
 for(let i=0;i<300;i++){const px=rnd()*c.width,py=rnd()*c.height;ctx.fillStyle=bg||"#3f4338";ctx.globalAlpha=.035+rnd()*.08;ctx.fillRect(px,py,.6+rnd()*4,.8+rnd()*2)}ctx.globalAlpha=1;
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 const material=new T.MeshStandardMaterial({map:t,roughness:.96,side:T.DoubleSide,transparent:!bg,emissive:0xbaa57d,emissiveIntensity:glow});
 const o=mesh(g,new T.PlaneGeometry(w,h),material,x,y,z);o.rotation.y=angle;return o
}
function clock(g,x,y,z,angle=0){
 const q=group(g,x,y,z);q.rotation.y=angle;
 const rim=cyl(q,0,0,0,.26,.26,.052,mat(0x5c5440,"metal"),64);rim.rotation.x=Math.PI/2;
 const c=document.createElement("canvas");c.width=c.height=512;const ctx=c.getContext("2d");ctx.fillStyle="#ebe1b9";ctx.fillRect(0,0,512,512);ctx.fillStyle="#3c3d30";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="500 43px Georgia";
 for(let i=1;i<=12;i++){const a=i*Math.PI/6;ctx.fillText(i,256+Math.sin(a)*180,256-Math.cos(a)*180)}
 for(let i=0;i<60;i++){const a=i*Math.PI/30;ctx.beginPath();ctx.moveTo(256+Math.sin(a)*213,256-Math.cos(a)*213);ctx.lineTo(256+Math.sin(a)*(i%5===0?229:221),256-Math.cos(a)*(i%5===0?229:221));ctx.strokeStyle="#5b5140";ctx.lineWidth=i%5===0?3:1.4;ctx.stroke()}
 ctx.font="17px Georgia";ctx.fillText("ELECTRIC",256,132);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 mesh(q,new T.CircleGeometry(.235,64),new T.MeshStandardMaterial({map:tex,roughness:.72,emissive:0xffe8b1,emissiveIntensity:.045}),0,0,.030);
 const hour=group(q,0,0,.044),minute=group(q,0,0,.047);
 beam(hour,[0,0,0],[0,.121,0],.009,mat(0x343a2b));beam(minute,[0,0,0],[0,.186,0],.005,mat(0x343a2b));ell(q,0,0,.055,.012,.012,.005,mat(0x584d35));
 q.userData.setMinute=value=>{const a=clockAngles(value);hour.rotation.z=a.hour;minute.rotation.z=a.minute};q.userData.setMinute(77);

 return q
}

function cup(g,x,y,z,tint=0xc8d7bd){
 const q=group(g,x,y,z),porcelain=mat(tint,"plain",.035),inside=mat(0xc5cdb1);
 sculpt(q,[[.001,.006],[.065,.008],[.101,.015],[.115,.024],[.109,.036],[.073,.030],[.001,.029]],0,0,0,1,1,porcelain);
 sculpt(q,[[.032,.03],[.050,.036],[.057,.053],[.066,.119],[.069,.139],[.063,.142],[.058,.137],[.053,.072],[.034,.047]],0,0,0,1,1,porcelain);
 cyl(q,0,.111,0,.054,.052,.006,mat(0x3e3027,"plain",.015),32);
 let handle=mesh(q,new T.TorusGeometry(.036,.0095,10,24),porcelain,.074,.090,0);handle.scale.y=.94;
 return q
}
function paper(g,x,y,z,w=.27,d=.19,rot=.12,kind="notes"){
 const q=group(g,x,y,z);q.rotation.y=rot;const o=box(q,0,0,0,w,.008,d,mat(0xcfc197,"plain",.025));
 const pc=document.createElement("canvas");pc.width=384;pc.height=256;const px=pc.getContext("2d");px.fillStyle="#e3d2a8";px.fillRect(0,0,384,256);
 px.strokeStyle="#96866a55";px.lineWidth=2;px.strokeRect(10,10,364,236);px.font="15px 'Courier New',monospace";px.fillStyle="#4f4738";
 const props={
 letter:["Thursday night.","Phillies. One in the morning.","Don't bring anyone.","There's something you","should know."],
 newspaper:["THE EVENING EDITION","------------------------","CITY & TRANSPORT","------------------------","Late edition"],
 register:["MARLOWE HOTEL","ROOM      NAME        PAID","  12      D. MARSH      CASH","------------------------",""],
 receipt:["HALE PRINTING","18 WEST STREET","JOB 413    NOV. 1931","36 duplicate notices","Ask who received them."],
 note:["Tommy,","Find the original notice.","I owe you more than","a letter.","Daniel"],
 telegram:["WESTERN UNION    NOV 19 1931","TO: SUPT. WAREHOUSE 6","CANCEL NIGHT SHIFT","REPORT TO PIER 16","OPERATOR: T. MERCER"],
 sleeve:["HALE PRINTING","JOB NO. 413","NEGATIVE","DO NOT BEND",""],
 notes:["","","","",""]
 };const lines=props[kind]||props.notes;
 lines.forEach((l,i)=>px.fillText(l,26,38+i*28));
 for(let i=0;i<140;i++){px.fillStyle=i%2?"#c0ad8325":"#fff0c926";px.fillRect(rnd()*384,rnd()*256,2+rnd()*18,1+rnd()*4)}
 const tex=new T.CanvasTexture(pc);tex.colorSpace=T.SRGBColorSpace;const m=new T.MeshStandardMaterial({map:tex,roughness:.96});
 let face=mesh(q,new T.PlaneGeometry(w*.99,d*.99),m,0,.006,0);face.rotation.x=-Math.PI/2;return o
}
function dockPhoto(g,x,y,z,w,d,rot){
 const q=group(g,x,y,z);q.rotation.y=rot;box(q,0,0,0,w,.009,d,mat(0xd1c09c,"plain",.02));
 const m=new T.MeshStandardMaterial({color:0xc5b899,roughness:.96});
 const img=new T.TextureLoader().load(new URL("../assets/loading-dock.webp",import.meta.url).href,t=>{t.colorSpace=T.SRGBColorSpace;t.repeat.set(.79,1);t.offset.set(0,0);m.color.setHex(0xffffff);m.map=t;m.needsUpdate=true});
 const o=mesh(q,new T.PlaneGeometry(w-.021,d-.021),m,0,.007,0);o.rotation.x=-Math.PI/2;
}
function telephone(g,x,y,z){const q=group(g,x,y,z),m=mat(0x262b27);box(q,0,.055,0,.25,.10,.21,m);cyl(q,0,.11,0,.078,.084,.025,mat(0x867f61));cyl(q,0,.125,0,.034,.034,.01,m);box(q,0,.15,-.06,.22,.045,.058,m);ell(q,-.108,.15,-.06,.04,.055,.05,m);ell(q,.108,.15,-.06,.04,.055,.05,m);return q}
function stool(g,x,z){
 const metal=mat(0x778e8d,"metal"),seat=mat(0x71382d,"plain");
 sculpt(g,[[.01,0],[.17,.015],[.19,.037],[.165,.064],[.065,.075],[.043,.18],[.042,.67],[.07,.75]],x,.12,z,1,1,metal);
 const ring=mesh(g,new T.TorusGeometry(.155,.017,9,32),metal,x,.39,z);ring.rotation.x=Math.PI/2;
 sculpt(g,[[.01,.0],[.195,.01],[.217,.026],[.222,.060],[.210,.091],[.175,.105],[.005,.106]],x,.78,z,1,1,seat);
}
function contact(g,x,z,rx,rz,alpha=.32,y=.133){
 const c=document.createElement("canvas");c.width=c.height=64;let ctx=c.getContext("2d"),grad=ctx.createRadialGradient(32,32,3,32,32,31);grad.addColorStop(0,"rgba(13,29,29,"+alpha+")");grad.addColorStop(.4,"rgba(13,29,29,"+(alpha*.62)+")");grad.addColorStop(1,"rgba(13,29,29,0)");ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;let o=mesh(g,new T.PlaneGeometry(rx*2,rz*2),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}),x,y,z);o.rotation.x=-Math.PI/2;return o
}
function urn(g,x,y,z){
 const q=group(g,x,y,z),steel=mat(0x9bada6,"metal",.055),dark=mat(0x526e6b,"metal"),brass=mat(0x8b8b69,"metal");
 sculpt(q,[[.01,0],[.22,.018],[.238,.052],[.225,.085],[.212,.14],[.205,.57],[.187,.66],[.174,.70]],0,0,0,1,1,steel);
 sculpt(q,[[.192,.691],[.203,.719],[.176,.758],[.120,.801],[.062,.839],[.005,.841]],0,0,0,1,1,steel);
 cyl(q,0,.861,0,.055,.036,.041,dark);cyl(q,0,.901,0,.021,.020,.05,brass);
 cyl(q,0,.052,0,.242,.235,.025,dark);cyl(q,0,.700,0,.205,.205,.023,dark);
 for(const side of [-1,1]){let h=mesh(q,new T.TorusGeometry(.071,.012,10,24),dark,side*.238,.48,0);h.rotation.y=Math.PI/2;h.scale.x=.67}
 // Glass sight tube, warm reflected brass valve and a downward spout.
 box(q,0,.35,.210,.032,.446,.031,dark);box(q,0,.35,.237,.013,.386,.009,mat(0xb7c6b7,"plain",.12));
 beam(q,[0,.11,.218],[0,.11,.297],.028,brass);beam(q,[0,.11,.297],[0,.044,.297],.022,brass);box(q,.04,.155,.275,.09,.022,.035,dark);
 return q
}
function modelWindow(g,x,y,z,w,h,lit=false){box(g,x,y,z,w+.13,h+.12,.10,mat(0x514f43));box(g,x,y,z+.064,w,h,.045,lit?basic(0x797d65):mat(0x20382f,"plain",.04));box(g,x,y,z+.096,.035,h,.04,mat(0x5e6556));box(g,x,y+.08,z+.096,w,.036,.04,mat(0x5e6556));box(g,x,y-h/2-.06,z+.07,w+.25,.085,.20,mat(0x625c4b))}
function building(g,x,z,w,h,d,clr,sign){box(g,x,h/2,z,w,h,d,mat(clr,"brick"));for(let y=3.6;y<h-.45;y+=2.1){for(let col=-w/2+.85;col<w/2-.3;col+=1.7)modelWindow(g,x+col,y,z+d/2,.86,1.25,rnd()<.055)}box(g,x,2.57,z+d/2+.03,w,.2,.19,mat(0x4d4b3d));box(g,x,h-.1,z,w+.23,.17,d+.25,mat(0x3c463e));for(let i=0;i<Math.floor(w/2);i++){let dx=x-w/2+1+2*i;box(g,dx,1.27,z+d/2+.061,1.55,2.08,.11,mat(0x15292b));box(g,dx,1.27,z+d/2+.132,.045,2.08,.075,mat(0x3c463d));box(g,dx,1.82,z+d/2+.132,1.55,.045,.075,mat(0x3c463d))}if(sign)label(g,sign,x,2.71,z+d/2+.15,w-.4,.48,{bg:"#27352e",fg:"#c4b282",size:56,border:true})}
function lamp(g,x,z,emit=true){cyl(g,x,1.65,z,.035,.053,3.3,mat(0x303d38));box(g,x,3.36,z,.27,.15,.28,mat(0x3c473d));cyl(g,x,3.24,z,.15,.13,.22,basic(0xd8c68a));cyl(g,x,3.42,z,.08,.19,.14,mat(0x3f463c));if(emit){let l=new T.PointLight(0xffda8c,8,7,1.6);l.position.set(x,3.1,z);g.add(l)}}
function pavement(g){
 box(g,0,-.115,5,80,.20,60,mat(0x343e37,"plain",.018));
 box(g,-1,.01,-1,45,.19,11,mat(0x656a55,"plain",.015));
 // Hand-laid sidewalk blocks and the edge of the kerb, visible only in borrowed light.
 const kerb=mat(0x77765c,"plain",.045);box(g,-1,.055,4.49,45,.12,.24,kerb);
 const joint=mat(0x404b3c,"plain",.035);
 for(let i=-24;i<21;i+=1.65){box(g,i,.130,4.49,.018,.004,.24,joint);box(g,i,.107,1.65,.018,.003,5.40,joint)}
 for(const z of [-1.0,1.5,3.55])box(g,-1,.108,z,45,.003,.014,joint);
 box(g,14,.08,12,1.1,.17,8,mat(0x555d53));
 // A single storm grate and a few subtle irregular street joins, no noisy markings.
 const grate=group(g,-7.8,0.005,4.78);box(grate,0,0,0,.48,.012,.25,mat(0x283a33,"metal"));for(let i=0;i<10;i++)box(grate,-.20+i*.045,.009,0,.019,.004,.205,mat(0x64705c,"metal"));
}
function door(g,x,z,w=1.05,h=2.28,angle=0,signText){const q=group(g,x,0,z);q.rotation.y=angle;box(q,0,h/2,0,w+.13,h+.16,.17,mat(0x5a5a42));box(q,0,h/2,.1,w,h,.095,mat(0x43372b,"wood"));box(q,0,h*.65,.158,w*.77,h*.56,.016,mat(0x293b38));for(let i=-1;i<2;i++)box(q,i*w*.245,h*.65,.17,.028,h*.56,.035,mat(0x6b6148));box(q,w*.36,h*.45,.19,.039,.048,.065,mat(0xba9d59));if(signText)label(q,signText,0,h*.92,.18,w*.8,.2,{size:50,fg:"#cfbb83"});return q}
function reflectedPracticalEnvironment(renderer){
 const c=document.createElement("canvas");c.width=512;c.height=256;const x=c.getContext("2d");
 const grd=x.createLinearGradient(0,0,0,256);grd.addColorStop(0,"#65796f");grd.addColorStop(.36,"#233738");grd.addColorStop(.68,"#182e31");grd.addColorStop(1,"#4e3527");x.fillStyle=grd;x.fillRect(0,0,512,256);
 x.fillStyle="#d8c99b";x.fillRect(19,35,112,15);x.fillRect(260,42,148,17);x.fillStyle="#a5ad86";x.fillRect(120,73,84,38);x.fillStyle="#977655";x.fillRect(407,111,87,64);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.mapping=T.EquirectangularReflectionMapping;
 const pmrem=new T.PMREMGenerator(renderer);const env=pmrem.fromEquirectangular(tex);pmrem.dispose();tex.dispose();
 for(const [key,m] of Object.entries(mats)){if(key.includes(",metal,")){m.envMap=env.texture;m.envMapIntensity=.57;m.needsUpdate=true}}
 return env
}
function baseInterior(g,w,d,{wall=0x9c9271,floor=0x594839}={}){box(g,0,-.09,0,w,.18,d,mat(floor,"wood"));box(g,0,1.5,-d/2,w,3,.17,mat(wall,"plaster"));box(g,-w/2,1.5,0,.17,3,d,mat(wall,"plaster"));box(g,w/2,1.5,0,.17,3,d,mat(wall,"plaster"));box(g,0,1.5,d/2,w,3,.17,mat(wall,"plaster"));box(g,0,3.07,0,w,.14,d,mat(0xa49a77,"plaster"));for(let side of [-1,1]){box(g,side*(w/2-.12),.13,0,.09,.26,d,mat(0x4e4836,"wood"));box(g,0,.13,side*(d/2-.12),w,.26,.09,mat(0x4e4836,"wood"))}}
function shade(g,x,y,z){cyl(g,x,y-.15,z,.10,.23,.23,mat(0x9b8b55,"plain",.12));cyl(g,x,y-.28,z,.185,.185,.018,basic(0xf1d991));let light=new T.PointLight(0xffd28a,9,5,1.5);light.position.set(x,y-.35,z);g.add(light)}
function desk(g,x,z,w=1.7,d=.65){const q=group(g,x,0,z);box(q,0,.75,0,w,.12,d,mat(0x72513a,"wood"));for(const a of [-1,1])for(const b of [-1,1])box(q,a*(w/2-.11),.36,b*(d/2-.10),.1,.72,.1,mat(0x574230,"wood"));box(q,0,.59,0,w*.6,.17,d*.95,mat(0x694a34,"wood"));return q}
function lampDesk(g,x,y,z){cyl(g,x,y+.03,z,.105,.12,.06,mat(0x958653));cyl(g,x,y+.22,z,.025,.025,.35,mat(0xb7a16b));cyl(g,x,y+.38,z,.09,.19,.18,mat(0x47634f));let l=new T.PointLight(0xffd8a0,2.2,3,1.5);l.position.set(x,y+.30,z);g.add(l)}
// Interior detailing remains against existing surfaces, preserving the navigation mesh.
function panelling(g,w,d,paletteColor=0x574938){
 const trim=mat(paletteColor,"wood"),inset=mat(0x6b5942,"wood"),light=mat(0x8d7654,"wood");
 for(const side of [-1,1]){
  box(g,side*(w/2-.11),.93,0,.095,.08,d-.2,trim);
  box(g,0,.93,side*(d/2-.11),w-.22,.08,.095,trim);
  box(g,side*(w/2-.10),.50,0,.055,.73,d-.2,inset);
  box(g,0,.50,side*(d/2-.10),w-.2,.73,.055,inset);
  for(let z=-d/2+.42;z<d/2-.25;z+=.72)box(g,side*(w/2-.15),.52,z,.038,.72,.036,trim);
  for(let x=-w/2+.42;x<w/2-.25;x+=.72)box(g,x,.52,side*(d/2-.15),.036,.72,.038,trim);
  box(g,side*(w/2-.17),.973,0,.035,.025,d-.2,light);
  box(g,0,.973,side*(d/2-.17),w-.2,.025,.035,light);
 }
}
function wovenRug(g,x,z,w,d,base="#55453c"){
 const c=document.createElement("canvas");c.width=384;c.height=512;let k=c.getContext("2d");k.fillStyle=base;k.fillRect(0,0,384,512);
 for(let i=0;i<9;i++){k.strokeStyle=i%3===0?"#a58d63":i%3===1?"#433c31":"#78694f";k.lineWidth=3;k.strokeRect(9+i*3,9+i*3,366-i*6,494-i*6)}
 k.strokeStyle="#b29b6f88";k.lineWidth=1.7;for(let yy=63;yy<489;yy+=38)for(let xx=56;xx<345;xx+=34){k.beginPath();k.moveTo(xx,yy-10);k.lineTo(xx+9,yy);k.lineTo(xx,yy+10);k.lineTo(xx-9,yy);k.closePath();k.stroke();k.fillStyle="#8c785355";k.fill()}
 for(let i=0;i<4400;i++){k.fillStyle=rnd()>.5?"#c5b08a16":"#251f1b22";k.fillRect(rnd()*384,rnd()*512,1+rnd()*2,1)}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;let o=mesh(g,new T.PlaneGeometry(w,d),new T.MeshStandardMaterial({map:tex,roughness:1}),x,.037,z);o.rotation.x=-Math.PI/2
}
function fabricCurtain(g,x,y,z,w,h,color){
 const cloth=mat(color,"plain"),geo=new T.PlaneGeometry(w,h,24,28),a=geo.attributes.position;
 for(let i=0;i<a.count;i++){let u=a.getX(i)/w+.5,v=a.getY(i)/h+.5;a.setZ(i,.038*Math.cos(u*Math.PI*12)*(1+.25*(1-v)));a.setX(i,a.getX(i)*(1+.15*(1-v)));}
 geo.computeVertexNormals();cloth.side=T.DoubleSide;mesh(g,geo,cloth,x,y,z)
}
function bedLinen(g,x,y,z,w,d){
 const cloth=mat(0x65705a,"plain"),geo=new T.PlaneGeometry(w+.19,d,32,32),a=geo.attributes.position;
 for(let i=0;i<a.count;i++){let u=a.getX(i)/(w+.19),v=a.getY(i)/d;let drape=Math.max(0,(Math.abs(a.getX(i))-w/2-.012)/.083);a.setZ(i,.012*Math.sin(v*15+u*5)+.007*Math.sin(u*42)-.17*drape); }
 geo.rotateX(-Math.PI/2);geo.computeVertexNormals();cloth.side=T.DoubleSide;mesh(g,geo,cloth,x,y,z)
}
// Batch static geometry by material to keep draw calls low even on mobile GPUs.
function batchStatic(root,dynamic){
 root.updateMatrixWorld(true);const batches=new Map();const rootInverse=root.matrixWorld.clone().invert();
 function traverse(o){if(dynamic.has(o))return;if(o.isMesh&&!o.material.transparent&&!Array.isArray(o.material)){const a=batches.get(o.material)||[];a.push(o);batches.set(o.material,a)}for(const child of [...o.children])traverse(child)}
 traverse(root);
 for(const [material,list] of batches){if(list.length<3)continue;const positions=[],normals=[],uvs=[];
  for(const item of list){let geo=item.geometry.index?item.geometry.toNonIndexed():item.geometry.clone();geo.applyMatrix4(rootInverse.clone().multiply(item.matrixWorld));const a=geo.getAttribute("position"),n=geo.getAttribute("normal"),u=geo.getAttribute("uv");for(let j=0;j<a.count;j++){positions.push(a.getX(j),a.getY(j),a.getZ(j));normals.push(n?n.getX(j):0,n?n.getY(j):1,n?n.getZ(j):0);uvs.push(u?u.getX(j):0,u?u.getY(j):0)}geo.dispose();item.removeFromParent();item.geometry.dispose()}
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));geo.setAttribute("normal",new T.Float32BufferAttribute(normals,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));geo.computeBoundingSphere();const combined=new T.Mesh(geo,material);combined.castShadow=list.some(o=>o.castShadow);combined.receiveShadow=true;root.add(combined);
 }
}
export class World{
 constructor(el){
  this.el=el;this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:"high-performance",alpha:false});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.3));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.08;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;el.appendChild(this.renderer.domElement);this.camera=new T.PerspectiveCamera(57,1,.05,100);this.scene=new T.Scene();this.scene.background=new T.Color(0x17292d);this.scene.fog=new T.FogExp2(0x162b2d,.009);this.hemi=new T.HemisphereLight(0x9aafb0,0x5b513c,.98);this.scene.add(this.hemi);this.fill=new T.DirectionalLight(0x99bbab,.76);this.fill.position.set(-5,7,12);this.scene.add(this.fill);this.groups={};this.hotspots={};this.actors={};this.steams=[];this.clocks=[];this.buildStreet();this.buildHotel();this.buildRoom();this.buildOffice();const dynamic=new Set([...Object.values(this.actors),...this.steams,...this.clocks,this.entranceLeaf]);for(const g of Object.values(this.groups))batchStatic(g,dynamic);this.artReady=loadPaintedMaterials();this.reflectance=reflectedPracticalEnvironment(this.renderer);this.select("diner");this.art=new ArtPass(this.renderer);this.resize();window.addEventListener("resize",()=>this.resize())
 }
 resize(){const w=this.el.clientWidth,h=this.el.clientHeight;this.renderer.setPixelRatio(Math.max(.78,Math.min(devicePixelRatio,1.35,Math.sqrt(1050000/(w*h)))));this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.art?.resize()}
 addHot(place,id,label,x,y,z){(this.hotspots[place]??=[]).push({id,label,position:V(x,y,z)})}
 buildStreet(){
  const g=this.groups.street=group(this.scene);pavement(g);
  // The dark masonry behind the diner is a backdrop, not a competing attraction.
  building(g,-13.7,-3.7,10.2,10.0,5.6,0x674737,"THE MARLOWE");
  building(g,-22,-3.5,6,8.1,5,0x635044,"HALE PRINTING");
  // Narrow, unlit shop abutting the hotel: visible historical street frontage.
  const storefront=group(g,-8.92,0,-.45);
  box(storefront,0,5.1,-1.65,2.64,10.2,3.36,mat(0x814b36,"brick",.065));
  box(storefront,0,1.38,.048,2.64,2.76,.21,mat(0x426252,"greenpaint",.075));
  box(storefront,0,1.53,.178,2.30,1.89,.065,mat(0x244142,"plain",.065));
  box(storefront,0,.50,.19,2.36,.61,.07,mat(0x526652,"greenpaint",.07));
  for(const xx of [-1.17,0,1.17])box(storefront,xx,1.52,.225,.075,1.96,.08,mat(0x446458,"wood",.04));
  box(storefront,0,2.60,.24,2.71,.23,.22,mat(0x263e3c,"wood",.045));
  box(storefront,0,.91,.22,2.35,.075,.10,mat(0x456055,"wood",.045));
  // Boxed goods silhouetted in the display, catching reflected diner light.
  for(let i=0;i<4;i++){let h=.18+rnd()*.24;box(storefront,-.86+i*.29,.96+h/2,.216,.25,h,.06,mat(0x746049,"wood",.035))}
  for(let y=3.9;y<9.6;y+=2.45){modelWindow(storefront,-.63,y,.08,.57,1.42,false);modelWindow(storefront,.60,y,.08,.57,1.42,false)}
  box(storefront,0,3.02,.17,2.75,.10,.17,mat(0x705a42,"plain",.045));
  // An unlit haberdashery with a real recessed display and restrained period typography.
  label(storefront,"W. H. F I N C H",0,2.75,.34,2.42,.22,{bg:"#2f433b",fg:"#ad9c76",size:39,glow:.07});
  for(const x of [-1.12,.08,1.14]){box(storefront,x,1.54,.264,.09,1.91,.10,mat(0x6e775b,"greenpaint",.07))}
  for(let i=0;i<4;i++){const x=-.79+i*.48;box(storefront,x,1.0,.25,.31,.15,.09,mat(i%2?0x776b50:0x8d704c,"wood",.10))}
  box(storefront,-.63,1.90,.255,.83,.06,.06,mat(0x5e6754,"wood",.06));
  // Low-intensity bounced streetlight, limited to the near brick frontage.
  const facadeBounce=new T.SpotLight(0xc5c59b,10,11,.58,.8,1.6);facadeBounce.position.set(-6.8,3.6,4.75);facadeBounce.target.position.set(-9.05,1.8,-.2);g.add(facadeBounce,facadeBounce.target);

  // Recessed alley / entrance between two masonry blocks.
  box(g,-7.07,4.6,-2.35,1.12,9.2,1.4,mat(0x634a38,"brick",.045));
  box(g,-7.05,1.29,-1.61,.79,2.32,.13,mat(0x223633,"wood",.055));
  box(g,-7.05,2.58,-1.54,.94,.13,.19,mat(0x716241,"wood",.055));
  for(const ht of [3.85,6.23,8.60])modelWindow(g,-7.04,ht,-1.59,.57,1.23,false);
  building(g,11,-4.8,8.8,10.6,6,0x3b4c48);
  building(g,19,-5.4,6,12,7,0x394345);
  building(g,0,-5.9,13.0,11.5,4.5,0x55483e);
  // Continue the actual street past the interactive block. All distant
  // frontages face the street; no blank back wall or empty horizon.
  for(let x=-43;x<=35;x+=7.8){
   const across=group(g,x,0,17.8);across.rotation.y=Math.PI;
   const height=8.1+rnd()*3.8,colors=[0x3a4d44,0x493e38,0x3b473d,0x495149];
   building(across,0,0,7.66,height,6.2,colors[Math.abs(Math.round(x))%colors.length]);
   // Muted store window framing gives the block a convincing street-side facade.
   for(let j=-1;j<=1;j++){const bx=j*2.15;box(across,bx,.53,3.21,1.82,.60,.06,mat(0x344638,"greenpaint",.038));box(across,bx,2.30,3.24,1.84,.12,.12,mat(0x52604b,"wood",.025))}
  }
  for(let x=-39;x<-25;x+=6.7)building(g,x,-3.9,6.55,8.8+rnd()*3,6.1,0x5f4836);
  for(let z of [5.9,13.1,20.3]){
   const block=group(g,-36.9,0,z);block.rotation.y=Math.PI/2;building(block,0,0,7.06,9.0+rnd()*3,6.0,0x415047);
  }
  box(g,-42.4,5.7,10,4.4,11.4,22,mat(0x283e3b,"brick",.035));
  // Opposite sidewalk and distant lamp pools; no modern cars or billboards.
  box(g,-1,.008,15.15,84,.184,3.42,mat(0x566050,"plain",.023));
  box(g,-1,.045,13.45,84,.13,.22,mat(0x78806a,"plain",.025));
  for(const xx of [-29, -9, 10, 28])lamp(g,xx,13.68,false);
  lamp(g,-30.5,4.0);
  // Slight warm reflected illumination against the frontages, never neon.
  const roadBounce=new T.SpotLight(0xa9b297,11,24,.75,.9,1.55);roadBounce.position.set(-2.1,4.4,7.6);roadBounce.target.position.set(-12,1.6,14.6);g.add(roadBounce,roadBounce.target);
  door(g,-13.7,-.79,1.3,2.35,0,"MARLOWE");door(g,-22,-.89,1.15,2.25,0,"HALE");
  lamp(g,-17.9,3.8);lamp(g,11.5,3.8);
  // The narrow corner is curved, with uninterrupted expanses of glazing.
  const d=group(g);this.diner=d;
  const facade=[[-5.86,-3.65],[-5.86,1.15]];
  const corner=[-4.20,1.15],r=1.66;
  for(let i=1;i<=16;i++){let a=Math.PI-(Math.PI/2)*i/16;facade.push([corner[0]+r*Math.cos(a),corner[1]+r*Math.sin(a)])}
  facade.push([6.0,2.81],[6.0,-3.65]);
  footprint(d,facade,.015,.13,mat(0xaaa06d,"tile",.025));
  // A narrow green linoleum border defines the open aisle on the cream floor.
  for(const [a,b] of [[[-4.12,2.58],[5.67,2.58]],[[-5.63,-2.9],[-5.63,1.08]],[[5.68,-3.18],[5.68,2.58]]])panel(d,a,b,.147,.004,.074,mat(0x627365,"plain",.015));
  // A yellow ivory ceiling and a dark blue-green fascia, with a small faded period sign.
  footprint(d,facade,2.77,.16,mat(0xe3d6a4,"plaster",.23));
  footprint(d,facade,2.93,.33,mat(0x375748,"greenpaint",.11));
  footprint(d,facade,3.26,.19,mat(0x754f37,"plain",.10));
  const glass=dinerGlass(),doorLow=DINER.door.z-DINER.door.width/2,doorHigh=DINER.door.z+DINER.door.width/2;
  // The opening is subtracted from the actual facade: no window, sill, or
  // wall spans the doorway. Its transom remains part of the structural shell.
  const facadeRuns=[[...facade.slice(0,-1),[6,doorHigh]],[[6,doorLow],[6,-3.65]]];
  for(const run of facadeRuns)glazing(d,run,.78,2.765,glass);
  for(const run of facadeRuns)for(let i=0;i<run.length-1;i++){
   const a=run[i],b=run[i+1];
   panel(d,a,b,.413,.655,.135,mat(0x36584b,"greenpaint",.11));
   panel(d,a,b,.753,.065,.21,mat(0x356e61,"greenpaint",.11));
   panel(d,a,b,.792,.029,.225,mat(0x5c9d85,"greenpaint",.10));
   panel(d,a,b,2.78,.09,.18,mat(0x578778,"greenpaint",.12));
   panel(d,a,b,2.99,.051,.21,mat(0x566f59,"greenpaint",.10));
   panel(d,a,b,3.24,.061,.18,mat(0x4f6752,"greenpaint",.10));
  }
  // Just three prominent seams; glazing is otherwise nearly invisible.
  const mullion=mat(0x4b8a78,"greenpaint",.10);
  for(const x of [-4.20,4.10,5.86])box(d,x,1.775,2.82,.041,1.98,.052,mullion);
  for(const z of [-2.8,.53])box(d,-5.86,1.775,z,.060,1.98,.041,mullion);

  label(d,"P H I L L I E S",.15,3.345,2.885,5.1,.26,{bg:"#50382b",fg:"#b6a26b",size:48,glow:.20});
  label(d,"COFFEE   ·   CIGARS",4.75,3.345,2.885,2.2,.26,{bg:"#50382b",fg:"#9c895a",size:32,glow:.095});
  // Recessed storefront entrance: physical glass, sill, two-sided hardware
  // and a transom. Local +Z faces the diner and the leaf can swing on a hinge.
  const entry=group(d,DINER.door.x,DINER.floor,DINER.door.z);entry.rotation.y=-Math.PI/2;
  const frame=mat(0x355b4c,"greenpaint"),leaf=mat(0x536d55,"greenpaint"),brass=mat(0xb6a26d,"metal"),w=DINER.door.width,h=DINER.door.height;
  for(const side of [-1,1])box(entry,side*w/2,h/2,0,.095,h+.07,.20,frame);
  box(entry,0,h+.03,0,w+.09,.095,.20,frame);box(entry,0,2.51,0,w+.09,.11,.20,frame);
  box(entry,0,.014,0,w,.034,.24,brass);
  box(entry,0,2.43,0,w-.10,.12,.015,glass);
  const hinge=group(entry,-w/2+.063,.035,0);const dw=w-.13,dh=h-.085;this.entranceLeaf=hinge;this.doorTarget=0;
  for(const x of [.045,dw-.045])box(hinge,x,dh/2,0,.090,dh,.065,leaf);
  for(const y of [.055,.68,1.65,dh-.045])box(hinge,dw/2,y,0,dw,.09,.065,leaf);
  box(hinge,dw/2,.345,0,dw-.17,.54,.042,leaf);
  box(hinge,dw/2,1.16,0,dw-.18,.88,.012,glass);
  box(hinge,dw/2,1.955,0,dw-.18,.51,.012,glass);
  box(hinge,dw/2,1.16,0,.033,.88,.041,leaf);
  box(hinge,dw/2,1.955,0,.033,.51,.041,leaf);
  for(const sign of [-1,1]){
   for(const yy of [1.06,1.26])box(hinge,dw-.137,yy,sign*.067,.040,.040,.070,brass);
   beam(hinge,[dw-.137,1.06,sign*.105],[dw-.137,1.26,sign*.105],.018,brass);
   box(hinge,dw/2,.125,sign*.032,dw-.16,.12,.020,brass);
  }
  label(entry,"EXIT",0,2.43,.114,.56,.16,{bg:"#4b5c48",fg:"#e5d0a0",size:61,border:true});
  label(hinge,"OPEN",dw/2,1.49,-.047,.31,.155,{bg:"#c2af7a",fg:"#344d3f",size:62,angle:Math.PI,border:true});
  label(hinge,"THANK YOU",dw/2,1.49,.047,.31,.155,{bg:"#c2af7a",fg:"#344d3f",size:43,border:true});
  // Right-side entrance casing is solid at its edges, never in the doorway.
  box(d,5.90,1.45,.35,.17,2.62,.62,mat(0xdad29e,"plaster",.12));
  // Back wall: deep shadow and street reflections on the large rear windows, with
  // a sharply illuminated cream service section. This is the major composition contrast.
  box(d,-2.15,1.45,-3.57,7.40,2.62,.16,mat(0x384744));
  box(d,4.33,1.45,-3.57,3.02,2.62,.16,mat(0x384744));
  box(d,-2.13,1.65,-3.455,7.20,2.12,.040,mat(0x263d42,"plain",.095));
  box(d,-2.13,.54,-3.39,7.24,.11,.080,mat(0x476950,"metal"));
  box(d,-2.13,2.708,-3.39,7.24,.065,.075,mat(0x54796b));
  for(const xx of [-5.68,-3.54,-.92,1.46]){
   box(d,xx,1.62,-3.40,.035,2.10,.055,mat(0x35574f,"metal"));
  }
  // Lower rear wall panelling, recessed casings and cast-iron radiator.
  box(d,-2.14,.345,-3.37,7.18,.385,.11,mat(0x455f50,"greenpaint"));
  box(d,-2.14,.179,-3.28,7.22,.068,.075,mat(0x34483d,"greenpaint"));
  for(let xx=-5.45;xx<1.25;xx+=.80){box(d,xx,.345,-3.298,.028,.303,.027,mat(0x526d5b,"greenpaint"))}
  const iron=mat(0x6b7766,"metal");
  for(let i=0;i<10;i++){const xx=-4.56+i*.106;box(d,xx,.42,-3.16,.071,.43,.15,iron);ell(d,xx,.635,-3.16,.037,.033,.076,iron)}
  beam(d,[-4.63,.28,-3.16],[-3.54,.28,-3.16],.040,iron);beam(d,[-4.63,.57,-3.16],[-3.54,.57,-3.16],.039,iron);
  for(const xx of [-4.47,-3.65])beam(d,[xx,.145,-3.16],[xx,.28,-3.16],.035,iron);
  // Night seen through the rear glazing: layered masonry reflections rather
  // than a repeated wall of opaque blue rectangles. The dark value stays quiet.
  const rc=document.createElement("canvas");rc.width=900;rc.height=272;const rx=rc.getContext("2d");
  let rg=rx.createLinearGradient(0,0,900,272);rg.addColorStop(0,"#1e3337");rg.addColorStop(.45,"#2b4242");rg.addColorStop(1,"#253a34");rx.fillStyle=rg;rx.fillRect(0,0,900,272);
  for(const [x,y,w,h,color] of [[8,0,175,272,"#203a3c"],[185,0,122,272,"#263e3d"],[320,0,188,272,"#33463f"],[517,0,198,272,"#203b3c"],[730,0,163,272,"#394941"]]){
    rx.globalAlpha=.74;rx.fillStyle=color;rx.fillRect(x,y,w,h);rx.globalAlpha=1;
    rx.fillStyle="#172d31";rx.fillRect(x+17,37,w-39,117);rx.fillStyle="#455d54";rx.globalAlpha=.35;rx.fillRect(x+15,153,w-35,5);rx.fillRect(x+17,37,3,115);rx.globalAlpha=1;
    rx.fillStyle="#233a39";rx.fillRect(x+25,169,w-48,103)
  }
  for(let i=0;i<260;i++){let x=rnd()*900,y=rnd()*272;rx.strokeStyle=i%2?"#7491840b":"#10272713";rx.lineWidth=2+rnd()*11;rx.beginPath();rx.moveTo(x,y);rx.lineTo(x+12+rnd()*45,y+rnd()*5-2);rx.stroke()}
  const rearTex=new T.CanvasTexture(rc);rearTex.colorSpace=T.SRGBColorSpace;
  const rearMat=new T.MeshBasicMaterial({map:rearTex,transparent:true,opacity:.49,depthWrite:false});
  mesh(d,new T.PlaneGeometry(7.16,2.08),rearMat,-2.13,1.65,-3.410);
  // A restrained reflected light edge over the outer glass, below the ceiling.
  box(d,1.58,1.45,-3.40,.28,2.62,.15,mat(0xdfd19a,"plaster",.13));
  box(d,4.34,1.45,-3.40,3.08,2.62,.15,mat(0xdfd19a,"plaster",.13));
  box(d,2.21,2.575,-3.40,1.05,.39,.15,mat(0xdfd19a,"plaster",.13));
  // A recessed service door with a real opening in the partition.
  const service=group(d,2.21,DINER.floor,-3.52),serviceWood=mat(0x637364,"greenpaint"),jamb=mat(0x52634e,"greenpaint");
  for(const side of [-1,1])box(service,side*.54,1.125,0,.103,2.25,.19,jamb);
  box(service,0,2.28,0,1.18,.11,.19,jamb);
  box(service,0,1.105,-.16,1.01,2.20,.075,serviceWood);
  box(service,0,.57,-.108,.78,.91,.030,mat(0x52685b,"greenpaint"));
  box(service,0,1.65,-.108,.68,.74,.026,mat(0x3f5450));
  box(service,0,1.65,-.087,.032,.74,.038,jamb);
  box(service,.36,1.06,-.075,.075,.20,.035,mat(0xb6a376,"metal"));
  label(service,"STAFF",0,2.10,.02,.52,.18,{bg:"#58694e",fg:"#e8d8ab",size:54,border:true});
  box(d,5.90,1.45,-1.73,.17,2.62,3.6,mat(0xdad29e,"plaster",.12));
  box(d,4.35,.65,-3.30,3.06,1.0,.10,mat(0xcfc592,"plaster",.09));
  box(d,4.35,1.13,-3.23,3.06,.09,.07,mat(0x738275,"greenpaint"));
  box(d,1.58,.65,-3.30,.25,1.0,.10,mat(0xcfc592,"plaster",.09));
  box(d,1.46,1.3,-3.25,.055,2.60,.07,mat(0xb8b785));
  // Light catches the window's curved frame, and the ceiling reads as one quiet plane.
  // Period milk-glass fittings tucked into the ceiling rather than glaring strips.
  for(const xx of [-3.1,.1,3.15]){
   cyl(d,xx,2.742,.20,.18,.20,.031,mat(0xb8b28e,"plain"));
   ell(d,xx,2.722,.20,.172,.020,.172,mat(0xf0dfaa,"plain",.6));
  }
  const keyLight=new T.SpotLight(0xffe3b4,24,10,1.15,.64,1.60);
  keyLight.position.set(.40,2.66,.28);keyLight.target.position.set(.1,.9,-.05);keyLight.castShadow=true;
  keyLight.shadow.mapSize.set(2048,2048);keyLight.shadow.bias=-.0004;keyLight.shadow.normalBias=.009;keyLight.shadow.camera.near=.10;keyLight.shadow.camera.far=9;keyLight.shadow.radius=3;
  d.add(keyLight,keyLight.target);this.keyLight=keyLight;
  const sideKey=new T.SpotLight(0xffd6a4,13,8,1.05,.68,1.55);sideKey.position.set(3.7,2.68,1.7);sideKey.target.position.set(1.45,1.02,-1.70);sideKey.castShadow=true;sideKey.shadow.mapSize.set(1024,1024);sideKey.shadow.bias=-.0007;sideKey.shadow.normalBias=.010;d.add(sideKey,sideKey.target);
  for(const [xx,zz,power] of [[-3.1,.2,3.0],[3.15,.2,3.0],[.1,.2,3.0]]){const l=new T.PointLight(0xffe8bc,power,7,1.65);l.position.set(xx,2.21,zz);d.add(l)}
  for(const xx of [-2.0,2.65]){const bounce=new T.PointLight(0xffc18f,2.2,5.3,1.4);bounce.position.set(xx,1.88,2.47);d.add(bounce)}
  const soft=new T.PointLight(0xffe3b4,2.4,4.5,1.6);soft.position.set(2.1,2.0,.13);d.add(soft);
  const rearBounce=new T.PointLight(0xc6d0b8,3.0,5.5,1.7);rearBounce.position.set(.7,1.8,-2.90);d.add(rearBounce);
  // Horseshoe counter with a hollow service aisle. Rich red/brown varnished wood;
  // subtle plinth, raised panels and a narrow lighter beveled edge.
  const bar=COUNTER;
  footprint(d,bar,.15,.83,mat(0x87452f,"wood",.085));
  footprint(d,bar,.98,.105,mat(0x8e5b3d,"wood",.025));
  footprint(d,bar,1.085,.026,mat(0x967249,"wood",.018));
  // Warm dark moldings follow shallow panels around the front face.
  for(let xx=-3.08;xx<4.55;xx+=1.03){
   box(d,xx,.67,1.001,.94,.49,.023,mat(0x814531,"wood",.075));
   box(d,xx,.846,1.022,.96,.032,.037,mat(0xa36140,"wood"));
   box(d,xx,.420,1.022,.96,.029,.035,mat(0x50302a,"wood",.055));
   box(d,xx-.455,.68,1.018,.023,.46,.030,mat(0x603529,"wood",.055));
   box(d,xx+.455,.68,1.018,.023,.46,.030,mat(0x9b5d3a,"wood"))
  }
  box(d,.60,.255,1.012,7.90,.105,.05,mat(0x52322b,"wood",.06));
  box(d,.60,1.002,1.018,7.92,.050,.061,mat(0xb77548,"wood"));
  for(const [xx,zz] of STOOLS){stool(d,xx,zz);contact(d,xx,zz,.31,.29,.28,.151)}
  for(const xx of [-3.04,-.08,2.27]){cup(d,xx,1.111,.73);this.steams.push(steam(d,xx,1.25,.73))}
  cup(d,.96,1.111,-.97);cup(d,1.97,1.111,-.97);
  paper(d,1.26,1.119,-.86,.34,.25,.04,"newspaper");paper(d,-2.73,1.119,.72,.24,.16,-.19,"letter");
  // Condiment holders, napkins, glass sugar shakers.
  for(let xx of [-3.00,-.67,2.85]){
   const q=group(d,xx,1.111,.64);sculpt(q,[[.04,0],[.057,.02],[.054,.107],[.045,.136],[.035,.14]],0,0,0,1,1,mat(0xb8cdc0,"metal",.015));cyl(q,0,.15,0,.048,.048,.023,mat(0x889b95,"metal"),24);
   box(q,.16,.054,-.06,.105,.108,.13,mat(0xb6bdab,"metal"));box(q,.16,.113,-.06,.071,.018,.097,mat(0xe0dfc3))
  }
  // Pressed-glass ashtrays, folded paper napkins, teaspoons and water
  // glasses add small believable evidence of everyday use instead of clutter.
  for(const [xx,zz] of [[-.96,.73],[1.38,-.93],[3.40,.76]]){
   sculpt(d,[[.001,.004],[.073,.004],[.091,.016],[.088,.037],[.072,.048],[.057,.041],[.052,.019],[.001,.019]],xx,1.111,zz,1,1,mat(0x9ab1a1,"metal",.015));
   const nap=box(d,xx+.21,1.116,zz+.032,.14,.009,.12,mat(0xd4c9a5));nap.rotation.y=.22;
   const handle=beam(d,[xx+.19,1.127,zz+.09],[xx+.30,1.127,zz+.09],.005,mat(0xb2b5a2,"metal"));ell(d,xx+.315,1.127,zz+.09,.024,.006,.011,mat(0xa5b2a5,"metal"));
  }
  // Compact enamel pie case at the far end of the staff's counter.
  const pie=group(d,3.15,1.111,-.93);
  cyl(pie,0,.018,0,.179,.185,.032,mat(0x85988e,"metal"));
  sculpt(pie,[[.001,.025],[.115,.025],[.129,.047],[.119,.105],[.103,.118],[.002,.124]],0,0,0,1,1,mat(0xc69b63,"plain"));
  for(let i=0;i<13;i++){const a=i*Math.PI*2/13;ell(pie,Math.sin(a)*.103,.106,Math.cos(a)*.103,.013,.011,.013,mat(0xe3bf83))}
  const dome=new T.SphereGeometry(.164,36,20,0,Math.PI*2,0,Math.PI/2),glassCover=new T.MeshPhysicalMaterial({color:0xb9cdc1,transparent:true,opacity:.15,roughness:.15,metalness:.04,side:T.DoubleSide,depthWrite:false});
  mesh(pie,dome,glassCover,0,.03,0);ell(pie,0,.201,0,.024,.016,.024,mat(0x798e81,"metal"));
  const till=group(d,4.18,1.111,.66);box(till,0,.065,0,.36,.13,.31,mat(0x394d47,"metal"));box(till,0,.185,-.045,.34,.14,.18,mat(0x6c8376,"metal"));for(let yy=0;yy<3;yy++)for(let xx=0;xx<6;xx++)cyl(till,-.123+xx*.049,.142,.105-yy*.036,.012,.012,.015,mat(0xc0b69a),10);
  const key=group(d,1.98,1.13,-.86);cyl(key,0,0,0,.045,.045,.012,mat(0xbda76c,"metal"));box(key,.068,0,0,.11,.013,.020,mat(0xbda76c,"metal"));box(key,.117,0,.019,.025,.015,.045,mat(0xbda76c,"metal"));this.actors.key=key;
  // Cream wall, polished service cabinet, and gleaming coffee urns.
  box(d,4.22,.67,-2.95,3.12,1.05,.82,mat(0x738774,"wood"));
  for(let xx=2.90;xx<5.7;xx+=.56){box(d,xx,.66,-2.525,.51,.62,.031,mat(0x657a6b,"wood"));box(d,xx,.864,-2.502,.13,.023,.041,mat(0xb4ad7c,"metal"))}
  box(d,4.22,.225,-2.515,3.11,.10,.04,mat(0x4d5f54,"wood"));
  box(d,4.22,1.24,-2.95,3.21,.10,.87,mat(0xb5b49a,"metal"));
  urn(d,3.50,1.29,-2.95);urn(d,4.45,1.29,-2.95);
  for(let i=0;i<4;i++){cup(d,5.05+i*.16,1.29,-2.95,0xbecbb6)}
  telephone(d,5.30,1.30,-2.81);this.clocks.push(clock(d,DINER.clock.x,DINER.clock.y,DINER.clock.z));
  // Diners need a working service station, not just coffee urns on a box.
  // Enamel backsplash, rail, deep cabinet drawers, sink and draining board.
  const enamel=mat(0xb9bba4,"tile"),steel=mat(0x899b92,"metal"),darkSteel=mat(0x4a605b,"metal");
  box(d,4.32,1.55,-3.235,2.96,.57,.035,enamel);
  for(let xx=3.04;xx<=5.57;xx+=.50){box(d,xx,1.10,-2.512,.45,.23,.029,mat(0x657a68,"greenpaint"));box(d,xx,1.14,-2.483,.15,.028,.040,mat(0xb1af8c,"metal"))}
  const sink=group(d,0,-.57,0);
  box(sink,5.60,1.767,-1.39,.46,.055,1.17,steel);box(sink,5.58,1.74,-1.39,.39,.028,.78,darkSteel);
  box(sink,5.80,1.76,-1.39,.047,.10,.80,steel);box(sink,5.36,1.76,-1.39,.045,.10,.80,steel);
  for(const zz of [-1.79,-.99])box(sink,5.58,1.76,zz,.46,.10,.045,steel);
  // Basin interior below the rim and plumbing under the sink.
  box(sink,5.60,1.62,-1.39,.37,.20,.73,steel);beam(sink,[5.59,1.51,-1.39],[5.59,.79,-1.39],.035,darkSteel);
  for(const zz of [-1.83,-.95])beam(sink,[5.74,.72,zz],[5.74,1.72,zz],.027,steel);
  beam(sink,[5.79,1.81,-1.39],[5.79,2.04,-1.39],.025,steel);beam(sink,[5.79,2.04,-1.39],[5.52,2.04,-1.39],.024,steel);beam(sink,[5.52,2.04,-1.39],[5.52,1.99,-1.39],.020,steel);
  for(const zz of [-1.60,-1.18]){cyl(sink,5.79,1.84,zz,.035,.045,.045,steel);beam(sink,[5.73,1.864,zz],[5.85,1.864,zz],.012,steel)}
  for(const zz of [-1.77,-1.01])beam(sink,[5.39,.72,zz],[5.39,1.68,zz],.028,steel);
  // Wall shelving with individual stacked dinner plates, saucers and cups.
  box(d,3.47,2.19,-3.23,1.12,.065,.29,mat(0x607460,"greenpaint"));
  for(const xx of [3.01,3.92]){box(d,xx,2.07,-3.26,.05,.22,.19,mat(0x607460,"greenpaint"))}
  for(let i=0;i<7;i++)cyl(d,3.10,2.232+i*.018,-3.21,.132,.105,.017,mat(0xd3d5bd,"plain"),36);
  for(let i=0;i<5;i++)cyl(d,3.44,2.232+i*.018,-3.21,.09,.07,.016,mat(0xcccdb5,"plain"),32);
  cup(d,3.80,2.225,-3.23);cup(d,4.01,2.225,-3.23);
  // Wall-mounted towel dispenser and coat hook beside the front entrance.
  box(d,5.78,2.23,-.55,.18,.33,.29,mat(0x9ca99a,"metal"));box(d,5.677,2.115,-.55,.008,.033,.22,mat(0x394a43));box(d,5.667,2.065,-.55,.013,.10,.15,mat(0xe1d6b8));
  for(const zz of [-.12,.14]){beam(d,[5.73,2.05,zz],[5.62,2.05,zz],.019,brass);beam(d,[5.62,2.05,zz],[5.62,2.13,zz],.017,brass)}
  // A modest tiled wastebasket and a wall-mounted fire extinguisher.
  cyl(d,5.48,.36,-.27,.15,.12,.41,mat(0x5d7163,"metal"));cyl(d,5.48,.575,-.27,.153,.153,.022,darkSteel);
  cyl(d,4.96,.69,-3.23,.082,.082,.39,mat(0x7e3c2f,"metal"));ell(d,4.96,.89,-3.23,.082,.047,.082,mat(0x7e3c2f,"metal"));beam(d,[4.96,.94,-3.23],[4.96,1.0,-3.23],.025,brass);
  label(d,"COFFEE  5¢\nPIE  10¢",3.68,2.52,-3.308,1.30,.30,{bg:"#b8b08a",fg:"#4c5749",size:46,border:true});
  // Characters each have a deliberate, distinct pose, not a stock model.
  this.actors.thomas=human(d,-3.04,1.57,{coat:0x233d4a,hair:0x403326,skin:0xc09975,identity:"thomas",hat:true,hatColor:0x445b60,turn:.09,headTurn:-.08});
  this.actors.arthur=human(d,1.03,-1.76,{coat:0x203649,skin:0xb89270,identity:"arthur",hair:0x736759,hatColor:0x50646b,turn:Math.PI-.08,headTurn:-.10});
  this.actors.eleanor=human(d,1.80,-1.76,{coat:0xa64638,hair:0x733d27,skin:0xcf9d7b,identity:"eleanor",hat:false,woman:true,turn:Math.PI+.09,pose:"thoughtful",headTurn:.13});
  this.actors.frank=human(d,3.30,-.10,{coat:0xd9d8bf,skin:0xc69b78,identity:"frank",hair:0x857b63,hat:false,standing:true,apron:true,pose:"lean",turn:Math.PI-.10,headTurn:-.11});
  this.actors.endThomas=human(d,6.75,1.90,{coat:0x233d4a,hair:0x403326,standing:true,floor:.12,turn:Math.PI/2});
  this.actors.endEleanor=human(d,4.92,2.02,{coat:0xa64638,hair:0x733d27,skin:0xcf9d7b,identity:"eleanor",hat:false,woman:true,standing:true,turn:-Math.PI/2});
  this.actors.endArthur=human(d,4.12,2.02,{coat:0x203649,standing:true,turn:-Math.PI/2});
  // Painted light on the street. Asymmetric translucent polygons, not a visible
  // rectangular decal: pale jade near the curved window, warm ochre farther out.
  const lc=document.createElement("canvas");lc.width=1024;lc.height=640;const ctx=lc.getContext("2d");
  const grad=ctx.createLinearGradient(0,0,150,640);grad.addColorStop(0,"rgba(166,181,139,.23)");grad.addColorStop(.32,"rgba(149,170,133,.17)");grad.addColorStop(.66,"rgba(96,134,103,.08)");grad.addColorStop(1,"rgba(46,91,85,0)");
  ctx.fillStyle=grad;ctx.filter="blur(5px)";ctx.beginPath();ctx.moveTo(210,0);ctx.lineTo(830,0);ctx.lineTo(998,508);ctx.lineTo(650,625);ctx.lineTo(85,471);ctx.lineTo(21,270);ctx.closePath();ctx.fill();
  let g2=ctx.createLinearGradient(140,25,470,480);g2.addColorStop(0,"rgba(197,194,146,.17)");g2.addColorStop(1,"rgba(150,174,140,0)");ctx.fillStyle=g2;ctx.beginPath();ctx.moveTo(255,0);ctx.lineTo(480,0);ctx.lineTo(340,425);ctx.lineTo(65,370);ctx.closePath();ctx.fill();
  ctx.filter="none";const tex=new T.CanvasTexture(lc);tex.colorSpace=T.SRGBColorSpace;let spill=mesh(g,new T.PlaneGeometry(23,10.8),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),.8,.119,7.90);spill.rotation.x=-Math.PI/2;
  // Near the camera, darkness has very little competing detail.
  [["letter","Letter in your pocket",-2.73,1.15,.72],["coffee","Your coffee",-3.04,1.25,.73],["frank","Frank, the night attendant",3.30,1.59,-.1],["eleanor","Woman in red",1.80,1.59,-1.76],["arthur","Man with the newspaper",1.03,1.59,-1.76],["phone","Ringing telephone",5.30,1.48,-2.81],["key","Brass key",1.98,1.18,-.86],["dinerExit","Diner door",5.91,1.40,DINER.door.z],["finish","Consider the notice",-2.73,1.21,.72]].forEach(a=>this.addHot("diner",...a));
  [["dinerDoor","Phillies diner",6.16,1.40,DINER.door.z],["hotelDoor","The Marlowe Hotel",-13.7,1.5,-.72],["officeDoor","Hale Printing",-22,1.5,-.82],["streetlamp","Streetlamp",-17.9,2,3.8]].forEach(a=>this.addHot("street",...a));
 }
 buildHotel(){
  const g=this.groups.hotel=group(this.scene);baseInterior(g,8,7,{wall:0x95835e,floor:0x67533d});panelling(g,8,7);wovenRug(g,0,0,3,4.8,"#765b46");
  box(g,-1, .59,-1.8,4.5,1.18,.9,mat(0x644630,"wood"));box(g,-1,1.21,-1.8,4.62,.10,1.03,mat(0x9a7652,"wood"));lampDesk(g,-2.2,1.28,-1.8);paper(g,-.5,1.278,-1.64,.42,.28,.12,"register");telephone(g,-2.9,1.28,-1.8);this.actors.clerk=human(g,-1.1,-2.76,{coat:0x4e5144,skin:0xbc9a74,identity:"clerk",standing:true,floor:0,hat:false,turn:Math.PI});label(g,"THE MARLOWE",-.9,2.4,-3.4,3.3,.42,{bg:"#63543a",fg:"#dfce9a",border:true});this.clocks.push(clock(g,1.6,2.35,-3.39));door(g,2.7,-3.38,1.02,2.36,0,"12");door(g,0,3.38,1.15,2.4,Math.PI,"STREET");
  // Hotel desk in dark stained timber, brass edges and room-key pigeonholes.
  for(let xx=-3.1;xx<1.1;xx+=.79){box(g,xx,.59,-1.33,.69,.79,.035,mat(0x916846,"wood",.035));box(g,xx,.965,-1.30,.72,.035,.06,mat(0xba9360,"wood"));box(g,xx,.22,-1.31,.72,.035,.06,mat(0x48392e,"wood"))}
  const mail=group(g,-1.01,1.74,-3.28);box(mail,0,0,0,2.2,.88,.23,mat(0x604c37,"wood"));for(let i=0;i<8;i++)for(let j=0;j<2;j++){box(mail,-.96+i*.275,-.20+j*.40,.126,.24,.35,.025,mat(0x312e27));box(mail,-.96+i*.275,-.365+j*.40,.153,.22,.04,.05,mat(0x9e8050,"metal"))}
  for(let x of [-2.95,-1.82,1.82,2.95]){rounded(g,x,.22,3.17,.93,.48,.31,.06,mat(0x5c6651,"wood"));rounded(g,x,.53,3.30,.94,.24,.36,.06,mat(0x69715a));for(let side of [-1,1])box(g,x+side*.43,.19,3.17,.055,.37,.47,mat(0x604b34,"wood"))}
  shade(g,0,2.9,.4);
  [["register","Hotel register",-.5,1.35,-1.64],["clerk","Night clerk",-1.1,1.75,-2.76],["roomDoor","Room 12",2.7,1.42,-3.30],["hotelExit","Hotel entrance",0,1.42,3.29]].forEach(a=>this.addHot("hotel",...a))
 }
 buildRoom(){
  const g=this.groups.room=group(this.scene);baseInterior(g,6.5,6.5,{wall:0xa39b77,floor:0x6c5c45});panelling(g,6.5,6.5,0x75674b);door(g,0,3.11,1,2.34,Math.PI,"HALL");modelWindow(g,-1.0,1.8,-3.12,1.8,1.65,false);
  // A brief, distant view of the diner through the hotel window.
  box(g,-1.18,1.56,-3.026,.62,.55,.012,basic(0x233b3c));box(g,-.67,1.51,-3.024,.33,.49,.014,basic(0x30423d));
  box(g,-.74,1.37,-3.012,.54,.19,.015,basic(0xc2b482));box(g,-.74,1.48,-3.001,.54,.025,.015,basic(0x57745d));fabricCurtain(g,-1.86,1.78,-2.99,.60,1.85,0x81715a);fabricCurtain(g,-.14,1.78,-2.99,.59,1.85,0x81715a);beam(g,[-2.24,2.75,-2.96],[.24,2.75,-2.96],.026,mat(0x8d7750,"metal"));desk(g,1.73,-2.55,2.2,1);lampDesk(g,2.40,.82,-2.7);const chair=group(g,2.13,0,-2.05);
  rounded(chair,0,.40,0,.40,.42,.065,.055,mat(0x715238,"wood"));for(const a of [-1,1])for(const b of [-1,1])box(chair,a*.17,.20,b*.15,.038,.40,.038,mat(0x553f2b,"wood"));
  for(const a of [-1,1])box(chair,a*.17,.73,.17,.044,.62,.051,mat(0x624b33,"wood"));box(chair,0,.96,.17,.37,.115,.045,mat(0x806041,"wood"));
  paper(g,1.4,.828,-2.38,.36,.26,.12,"receipt");dockPhoto(g,1.87,.829,-2.37,.27,.21,-.18);box(g,-1.67,.33,-.45,1.75,.40,2.75,mat(0x604e36,"wood"));box(g,-1.67,.61,-.45,1.75,.18,2.72,mat(0xcbc2a0));box(g,-1.67,.70,.10,1.73,.12,1.75,mat(0x65745e));bedLinen(g,-1.67,.802,.10,1.73,1.75);box(g,-1.67,.89,-1.90,1.90,.90,.18,mat(0x655139,"wood"));const pillowGroup=group(g,-1.67,.755,-1.51);
  const pg=new T.SphereGeometry(1,28,18),pp=pg.getAttribute("position");
  for(let i=0;i<pp.count;i++){let x=pp.getX(i),y=pp.getY(i),z=pp.getZ(i);pp.setXYZ(i,Math.sign(x)*Math.pow(Math.abs(x),.62)*.71,y*.116,Math.sign(z)*Math.pow(Math.abs(z),.69)*.35)}
  pg.computeVertexNormals();mesh(pillowGroup,pg,mat(0xd7ceb2,"plain"),0,.034,0);
  // Worn leather valise at the foot of the bed, resting on the blanket.
  const luggage=group(g,-2.02,.786,.79);rounded(luggage,0,0,0,.58,.37,.18,.055,mat(0x75543a,"wood"));
  for(const xx of [-.16,.16]){box(luggage,xx,.184,0,.052,.015,.35,mat(0x3c3829,"wood"));box(luggage,xx,.084,.19,.073,.07,.018,mat(0xb29b66,"metal"))}
  const handle=mesh(luggage,new T.TorusGeometry(.083,.014,9,22,Math.PI),mat(0x403529),0,.2,-.02);handle.rotation.x=-Math.PI/2;
  paper(g,-1.5,.77,.55,.25,.18,.12,"note");box(g,2.84,1.1,.72,.70,2.2,1.3,mat(0x67523a,"wood"));box(g,2.47,1.09,.72,.035,2.0,1.16,mat(0x796147,"wood"));shade(g,.3,2.97,.1);wovenRug(g,.3,.45,1.04,3.11,"#765343");
  [["receipt","Receipt on the writing desk",1.4,.90,-2.38],["photo","Photograph on the desk",1.87,.90,-2.37],["notebook","Torn page on the bed",-1.5,.83,.55],["window","Hotel window",-1,1.8,-3.07],["roomExit","Door to the hallway",0,1.4,3.07]].forEach(a=>this.addHot("room",...a))
 }
 buildOffice(){
  const g=this.groups.office=group(this.scene);baseInterior(g,7.5,7.5,{wall:0x7f856e,floor:0x5d5d4d});panelling(g,7.5,7.5,0x51503f);door(g,0,3.61,1.12,2.35,Math.PI,"STREET");modelWindow(g,1.9,2,-3.62,1.5,1.55,false);desk(g,-1.9,-2.8,2.1,.82);lampDesk(g,-2.65,.82,-2.9);paper(g,-1.9,.83,-2.64,.39,.3,.12,"telegram");
  for(let x=-3;x<.7;x+=.8){box(g,x,1.07,-3.28,.72,2.12,.46,mat(0x675c41,"wood"));for(let y=.28;y<2.05;y+=.38){box(g,x,y,-3.03,.65,.29,.065,mat(0x827358,"wood"));box(g,x,y,-2.98,.15,.038,.03,mat(0xb1a170));label(g,"1931",x+.19,y+.06,-2.986,.19,.09,{bg:"#a99f7d",fg:"#453e32",size:50})}}
  // Letterpress with heavy flywheel, stacked paper, and an ink roller.
  const press=group(g,1.90,0,-.4);const iron=mat(0x455a4e,"metal",.035);box(press,0,.12,0,1.7,.24,1.65,iron);box(press,-.55,.79,0,.32,1.3,1.3,iron);box(press,.55,.79,0,.32,1.3,1.3,iron);box(press,0,1.18,0,1.4,.18,1.47,iron);box(press,0,.69,.10,1.35,.11,1.23,mat(0x76806a));for(let i=0;i<3;i++) {let r=cyl(press,0,.94,-.4+i*.38,.12,.12,1.2,mat(0x313c34));r.rotation.z=Math.PI/2}let wheel=mesh(press,new T.TorusGeometry(.58,.075,9,24),iron,.91,.74,0);wheel.rotation.y=Math.PI/2;for(let i=0;i<6;i++){let a=i*Math.PI/3;beam(press,[.91,.74,0],[.91,.74+Math.cos(a)*.54,Math.sin(a)*.54],.034,iron)}cyl(press,.91,.74,0,.155,.155,.23,mat(0x657465,"metal")).rotation.z=Math.PI/2;
  const nearWheel=mesh(press,new T.TorusGeometry(.56,.052,10,32),mat(0x526358,"metal",.045),-.94,.74,0);nearWheel.rotation.y=Math.PI/2;
  const hub=cyl(press,-.94,.74,0,.115,.115,.18,mat(0x9a9e7d,"metal"));hub.rotation.z=Math.PI/2;
  for(let i=0;i<6;i++){const a=i*Math.PI/3;beam(press,[-.94,.74,0],[-.94,.74+Math.cos(a)*.53,Math.sin(a)*.53],.031,mat(0x647467,"metal"))}
  beam(press,[-.97,.74,0],[-1.04,1.08,.25],.043,mat(0x8b8d6c,"metal"));beam(press,[-1.04,1.08,.25],[-1.16,1.08,.25],.033,mat(0x483c2b,"wood"));
  label(press,"HALE",-.732,1.33,.0,.02,.09,{bg:"#565e4c",fg:"#b9ae85",size:30,angle:Math.PI/2});
  for(let j=0;j<12;j++){let a=j*Math.PI/6;box(press,.93,.74+.58*Math.cos(a),.58*Math.sin(a),.11,.05,.05,mat(0x4e6257,"metal"))}
  box(press,0,1.27,-.13,1.18,.035,.91,mat(0x8e987f,"metal"));paper(press,0,1.30,-.12,.60,.44);
  for(let j=0;j<4;j++){box(g,2.94,1.0+j*.39,-2.7,1.2,.08,.62,mat(0x635b42,"wood"));for(let k=0;k<4;k++)box(g,2.48+k*.18,1.16+j*.39,-2.7,.13,.23,.44,mat([0x81765a,0x695948,0xa09878][(j+k)%3],"wood"))}
  desk(g,-2.9,1.3,1.2,1);paper(g,-2.9,.83,1.22,.35,.25,.12,"sleeve");for(let j=0;j<5;j++)box(g,2.8,.05+j*.11,2.4,1.05,.11,.72,mat(0xb9ad86));shade(g,-.7,2.92,0);shade(g,1.7,2.95,-.9);
  [["notice","Original telegram / Job 413",-1.9,.9,-2.64],["negative","Film sleeve",-2.9,.9,1.22],["press","Letterpress",1.9,1.2,-.4],["officeExit","Print shop door",0,1.42,3.56]].forEach(a=>this.addHot("office",...a))
 }
 select(place){this.place=place;for(const [k,g] of Object.entries(this.groups))g.visible=k===(place==="diner"?"street":place);this.scene.fog.density=place==="street"||place==="diner"?.010:.003;this.hemi.intensity=place==="diner"?.64:place==="street"?.98:1.05;this.fill.intensity=place==="diner"?.36:place==="street"?.76:.35}
 setActors(state,cinematic=false){
  if(Number.isFinite(state.minute))for(const q of this.clocks)q.userData.setMinute(state.minute);
  const ending=cinematic?state.ending:null;this.actors.thomas.visible=cinematic&&(!ending||ending==="silence");
  this.actors.eleanor.visible=(!state.clues.includes("call")||state.clues.includes("notice"))&&!ending;
  this.actors.arthur.visible=ending!=="together";this.actors.endThomas.visible=ending==="alone"||ending==="together";this.actors.endEleanor.visible=ending==="together";this.actors.endArthur.visible=ending==="together";this.actors.key.visible=state.clues.includes("call")&&!state.clues.includes("key")
 }
 focusActor(id){this.conversationActor=this.actors[id]?.userData.head?id:null}
 swingEntrance(open){this.doorTarget=open?-1.12:0}
 render(t=0){if(this.entranceLeaf)this.entranceLeaf.rotation.y+=(this.doorTarget-this.entranceLeaf.rotation.y)*.22;for(const [i,s] of this.steams.entries()){s.position.y=1.25+Math.sin(t*.001+i)*.026;s.rotation.z=Math.sin(t*.0007+i)*.12}
  for(const [i,[id,q]] of Object.entries(this.actors).entries())if(Number.isFinite(q.userData.turn)&&q.visible){
   const h=q.userData.head;if(h){const [yaw,roll,pitch]=h.userData.rest;let aim=yaw;if(this.conversationActor===id){const dx=this.camera.position.x-q.position.x,dz=this.camera.position.z-q.position.z;const diff=Math.atan2(-dx,-dz)-q.rotation.y;aim=T.MathUtils.clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-.80,.80)}h.rotation.y+=(aim+.023*Math.sin(t*.00024+i*1.7)-h.rotation.y)*.12;h.rotation.z=roll+.006*Math.sin(t*.00037+i*.7);h.rotation.x=pitch+.009*Math.sin(t*.00042+i)}
  }
  this.art.render(this.scene,this.camera)
 }
 introPose(progress){
  const t=progress<.19?0:Math.min(1,(progress-.19)/.81),e=t*t*(3-2*t);const aspect=this.camera.aspect;
  const scale=aspect<1?Math.min(1.60,1+.67*(1-aspect)):1;
  const start=V(-3.00+(-9.4+3.00)*scale,1.94,13.15*scale);const mid=V(-3.45,1.91,5.30);const end=V(-3.04,1.58,2.12);
  this.camera.position.copy(new T.CatmullRomCurve3([start,mid,end]).getPoint(e));let target=V(aspect<1?-1.5:-1.75,1.68,.25).lerp(V(.38,1.49,-1.36),e);this.camera.lookAt(target);
  const initial=aspect<1?Math.min(91,56+64*(1-aspect)):Math.max(29,Math.min(48,2*Math.atan(Math.tan(33*Math.PI/180)/aspect)*180/Math.PI));this.camera.fov=initial+e*((aspect<1?70:57)-initial);this.camera.updateProjectionMatrix()
 }
 getHotspots(){return this.hotspots[this.place]||[]}
 project(h){const v=h.position.clone().project(this.camera);return{x:(v.x*.5+.5)*this.el.clientWidth,y:(-.5*v.y+.5)*this.el.clientHeight,visible:v.z>=-1&&v.z<=1&&Math.abs(v.x)<1.05&&Math.abs(v.y)<1.05&&h.position.clone().sub(this.camera.position).dot(this.camera.getWorldDirection(V(0,0,0)))>0}}
}
export const SPAWNS={diner:{p:[-3.04,1.58,2.12],yaw:-.74},street:{p:[6.82,1.67,3.75],yaw:1.67},hotel:{p:[0,1.65,2.4],yaw:0},room:{p:[0,1.65,2.4],yaw:0},office:{p:[0,1.65,2.65],yaw:0}};
export function spawnFor(place,from){if(place==="diner"&&from==="street")return {p:[5.39,1.58,1.25],yaw:Math.PI/2};if(place==="street"){if(from==="diner")return{p:[6.65,1.67,1.25],yaw:-Math.PI/2};if(from==="hotel")return{p:[-13.7,1.67,1.3],yaw:Math.PI};if(from==="office")return{p:[-22,1.67,1.3],yaw:Math.PI}}if(place==="hotel"&&from==="room")return{p:[2.6,1.65,-2.4],yaw:Math.PI};return SPAWNS[place]}
export function allowed(place,x,z){
 if(place==="diner")return dinerWalkable(x,z);
 if(place==="street")return x>-24&&x<16&&z>-.35&&z<12&&!(x>-6.08&&x<6.24&&z<3.10)&&!(x>-10.3&&x< -7.55&&z<.15);
 if(place==="hotel")return x>-3.68&&x<3.68&&z>-3.1&&z<3.08&&!(x>-3.45&&x<1.40&&z>-2.4&&z< -1.2);
 if(place==="room")return x>-2.92&&x<2.92&&z>-2.92&&z<2.92&&!(x>-2.72&&x<-.65&&z>-1.95&&z<1.03)&&!(x>.55&&x<2.92&&z<-1.79)&&!(x>2.2&&z>-.1&&z<1.55);
 if(place==="office")return x>-3.4&&x<3.4&&z>-3.4&&z<3.4&&!(x>.88&&x<3.1&&z>-1.4&&z<.6)&&!(x<-1&&z<-2.25)&&!(x<-2.18&&z>.7&&z<1.9);
 return false
}
