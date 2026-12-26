import * as T from "../../timewalk/three.module.min.js";
import {human} from "./figures.js?v=3";
import {ArtPass} from "./art-pass.js?v=4";
const V=(x,y,z)=>new T.Vector3(x,y,z);
const palette={night:0x142427,wall:0xc4bb8f,cream:0xe5d6a0,green:0x36524b,dark:0x263b39,red:0x923e37,wood:0x75513b,brass:0xb6a06b};
let seed=842;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const textures=new Map();
function painted(kind="plain"){
 if(textures.has(kind))return textures.get(kind);
 const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d");
 x.fillStyle="#eeeae0";x.fillRect(0,0,256,256);
 // Layer broad brush marks, transitions and fine pigment tooth. Texture is
 // grayscale so the base material and warm or cool scene light set the hue.
 for(let i=0;i<520;i++){const n=192+rnd()*59,px=rnd()*264-4,py=rnd()*264-4;x.strokeStyle="rgba("+n+","+n+","+Math.max(0,n-4)+","+(0.07+rnd()*.16)+")";x.lineCap="round";x.lineWidth=1+rnd()*16;x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+4+rnd()*12,py+(rnd()-.5)*5,px+10+rnd()*39,py+(rnd()-.5)*9);x.stroke()}
 for(let i=0;i<2800;i++){const n=175+rnd()*80;x.fillStyle="rgba("+n+","+n+","+n+",.11)";x.fillRect(rnd()*256,rnd()*256,.4+rnd()*1.4,.4+rnd()*1.4)}
 if(kind==="wood"){for(let i=0;i<65;i++){let y=rnd()*256;x.strokeStyle="rgba(72,53,45,"+(.025+rnd()*.045)+")";x.lineWidth=.5+rnd()*1.25;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(96,y+(rnd()-.5)*7,175,y+(rnd()-.5)*7,256,y+1);x.stroke()}}
 if(kind==="brick"){for(let row=0;row<16;row++){for(let col=-1;col<9;col++){let px=col*32+(row%2)*16,py=row*16,n=218+rnd()*22;x.fillStyle="rgba("+n+","+n+","+n+",.23)";x.fillRect(px+1,py+1,30,14)}}x.strokeStyle="#999c9580";x.lineWidth=.7;for(let y=0;y<=256;y+=16){x.beginPath();x.moveTo(0,y);x.lineTo(256,y);x.stroke();for(let z=(y/16%2)*16;z<256;z+=32){x.beginPath();x.moveTo(z,y);x.lineTo(z,y+16);x.stroke()}}}
 if(kind==="tile"){x.strokeStyle="#777f7966";x.lineWidth=1.15;for(let z=0;z<=256;z+=64){x.beginPath();x.moveTo(z,0);x.lineTo(z,256);x.stroke();x.beginPath();x.moveTo(0,z);x.lineTo(256,z);x.stroke()}}
 if(kind==="metal"){for(let i=0;i<200;i++){let n=185+rnd()*55;x.strokeStyle="rgba("+n+","+n+","+n+",.10)";x.lineWidth=.5+rnd();x.beginPath();x.moveTo(rnd()*256,0);x.lineTo(rnd()*256,256);x.stroke()}}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;textures.set(kind,tex);return tex
}
const mats={};
function mat(color,kind="plain",emissive=0){
 const key=[color,kind,emissive].join();if(!mats[key])mats[key]=new T.MeshStandardMaterial({color,roughness:kind==="wood"?.86:kind==="metal"?.58:.95,metalness:kind==="metal"?.33:0,flatShading:false,map:painted(kind),emissive:color,emissiveIntensity:emissive});return mats[key]
}
function basic(color,opacity=1){return new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide})}
function mesh(g,geo,m,x,y,z){let o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;o.castShadow=!m.transparent&&!m.isMeshBasicMaterial;g.add(o);return o}
function box(g,x,y,z,w,h,d,m){return mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z)}
function cyl(g,x,y,z,r1,r2,h,m,seg=20){return mesh(g,new T.CylinderGeometry(r1,r2,h,seg),m,x,y,z)}
function ell(g,x,y,z,rx,ry,rz,m,seg=16){let o=mesh(g,new T.SphereGeometry(1,seg,12),m,x,y,z);o.scale.set(rx,ry,rz);return o}
function beam(g,a,b,r,m,r2=r){let p=V(...a),q=V(...b),dir=q.clone().sub(p);let o=cyl(g,...p.clone().add(q).multiplyScalar(.5).toArray(),r2,r,dir.length(),m,10);o.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return o}
function group(g,x=0,y=0,z=0){let q=new T.Group();q.position.set(x,y,z);g.add(q);return q}
function rectShape(w,d,r=.3){const s=new T.Shape();s.moveTo(-w/2+r,-d/2);s.lineTo(w/2-r,-d/2);s.quadraticCurveTo(w/2,-d/2,w/2,-d/2+r);s.lineTo(w/2,d/2-r);s.quadraticCurveTo(w/2,d/2,w/2-r,d/2);s.lineTo(-w/2+r,d/2);s.quadraticCurveTo(-w/2,d/2,-w/2,d/2-r);s.lineTo(-w/2,-d/2+r);s.quadraticCurveTo(-w/2,-d/2,-w/2+r,-d/2);return s}
function rounded(g,x,y,z,w,d,h,r,m){let geo=new T.ExtrudeGeometry(rectShape(w,d,r),{depth:h,bevelEnabled:false,curveSegments:8});geo.rotateX(-Math.PI/2);return mesh(g,geo,m,x,y,z)}
function footprint(g,points,y,height,m){const s=new T.Shape();points.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();const geo=new T.ExtrudeGeometry(s,{depth:height,bevelEnabled:false});geo.rotateX(-Math.PI/2);return mesh(g,geo,m,0,y,0)}
function panel(g,a,b,y,h,depth,m){let dx=b[0]-a[0],dz=b[1]-a[1];let o=box(g,(a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.hypot(dx,dz)+.014,h,depth,m);o.rotation.y=-Math.atan2(dz,dx);return o}
function glazing(g,points,y0,y1,material){
 const pos=[],uv=[],indices=[];
 for(let i=0;i<points.length;i++){const [x,z]=points[i];pos.push(x,y0,z,x,y1,z);uv.push(i/(points.length-1),0,i/(points.length-1),1)}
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
function clock(g,x,y,z,angle=0){const q=group(g,x,y,z);q.rotation.y=angle;let rim=cyl(q,0,0,0,.26,.26,.055,mat(0x69533b));rim.rotation.x=Math.PI/2;let face=cyl(q,0,0,.032,.229,.229,.018,mat(0xeee0b1,"plain",.15));face.rotation.x=Math.PI/2;for(let i=0;i<12;i++){const a=i*Math.PI/6;let p=box(q,Math.sin(a)*.19,Math.cos(a)*.19,.046,.013,.032,.008,mat(0x443d2c));p.rotation.z=-a}beam(q,[0,0,.055],[.06,.10,.055],.012,mat(0x443d2c));beam(q,[0,0,.056],[.17,-.03,.056],.008,mat(0x443d2c))}
function cup(g,x,y,z,tint=0xc8d7bd){
 const q=group(g,x,y,z),porcelain=mat(tint,"plain",.035),inside=mat(0xc5cdb1);
 sculpt(q,[[.001,.006],[.065,.008],[.101,.015],[.115,.024],[.109,.036],[.073,.030],[.001,.029]],0,0,0,1,1,porcelain);
 sculpt(q,[[.032,.03],[.050,.036],[.057,.053],[.066,.119],[.069,.139],[.063,.142],[.058,.137],[.053,.072],[.034,.047]],0,0,0,1,1,porcelain);
 cyl(q,0,.111,0,.054,.052,.006,mat(0x3e3027,"plain",.015),32);
 let handle=mesh(q,new T.TorusGeometry(.036,.0095,10,24),porcelain,.074,.090,0);handle.scale.y=.94;
 return q
}
function paper(g,x,y,z,w=.27,d=.19,rot=.12){const o=box(g,x,y,z,w,.012,d,mat(0xddce9d));o.rotation.y=rot;for(let i=0;i<5;i++){let p=box(g,x,y+.008,z+(i-2)*d/7,w*.64,.002,.006,mat(0x6b6350));p.rotation.y=rot}return o}
function telephone(g,x,y,z){const q=group(g,x,y,z),m=mat(0x262b27);box(q,0,.055,0,.25,.10,.21,m);cyl(q,0,.11,0,.078,.084,.025,mat(0x867f61));cyl(q,0,.125,0,.034,.034,.01,m);box(q,0,.15,-.06,.22,.045,.058,m);ell(q,-.108,.15,-.06,.04,.055,.05,m);ell(q,.108,.15,-.06,.04,.055,.05,m);return q}
function stool(g,x,z){
 const metal=mat(0x778e8d,"metal"),seat=mat(0x794332,"wood");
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
function modelWindow(g,x,y,z,w,h,lit=false){box(g,x,y,z,w+.13,h+.12,.10,mat(0x514f43));box(g,x,y,z+.064,w,h,.045,lit?basic(0xb6a879):mat(0x18292c));box(g,x,y,z+.096,.035,h,.04,mat(0x5e6556));box(g,x,y+.08,z+.096,w,.036,.04,mat(0x5e6556));box(g,x,y-h/2-.06,z+.07,w+.25,.085,.20,mat(0x625c4b))}
function building(g,x,z,w,h,d,clr,sign){box(g,x,h/2,z,w,h,d,mat(clr,"brick"));for(let y=3.6;y<h-.45;y+=2.1){for(let col=-w/2+.85;col<w/2-.3;col+=1.7)modelWindow(g,x+col,y,z+d/2,.86,1.25,rnd()<.12)}box(g,x,2.57,z+d/2+.03,w,.2,.19,mat(0x4d4b3d));box(g,x,h-.1,z,w+.23,.17,d+.25,mat(0x3c463e));for(let i=0;i<Math.floor(w/2);i++){let dx=x-w/2+1+2*i;box(g,dx,1.27,z+d/2+.061,1.55,2.08,.11,mat(0x15292b));box(g,dx,1.27,z+d/2+.132,.045,2.08,.075,mat(0x3c463d));box(g,dx,1.82,z+d/2+.132,1.55,.045,.075,mat(0x3c463d))}if(sign)label(g,sign,x,2.71,z+d/2+.15,w-.4,.48,{bg:"#27352e",fg:"#c4b282",size:56,border:true})}
function lamp(g,x,z){cyl(g,x,1.65,z,.035,.053,3.3,mat(0x303d38));box(g,x,3.36,z,.27,.15,.28,mat(0x3c473d));cyl(g,x,3.24,z,.15,.13,.22,basic(0xd8c68a));cyl(g,x,3.42,z,.08,.19,.14,mat(0x3f463c));let l=new T.PointLight(0xffda8c,8,7,1.6);l.position.set(x,3.1,z);g.add(l)}
function pavement(g){box(g,0,-.11,5,80,.2,60,mat(0x303e3d,"plain"));box(g,-1,.01,-1,45,.19,11,mat(0x68706a,"tile"));box(g,-1,.055,4.49,45,.12,.24,mat(0x8a8b71));for(let i=-24;i<21;i+=2)box(g,i,.13,4.49,.025,.003,.24,mat(0x414941));box(g,14,.08,12,1.1,.17,8,mat(0x555d53));for(let i=0;i<85;i++){let x=rnd()*50-25,z=rnd()*14+5;box(g,x,.001,z,.3+rnd()*1.9,.006,.015+rnd()*.022,mat(rnd()>.5?0x414a44:0x253837))}}
function door(g,x,z,w=1.05,h=2.28,angle=0,signText){const q=group(g,x,0,z);q.rotation.y=angle;box(q,0,h/2,0,w+.13,h+.16,.17,mat(0x5a5a42));box(q,0,h/2,.1,w,h,.095,mat(0x43372b,"wood"));box(q,0,h*.65,.158,w*.77,h*.56,.016,mat(0x293b38));for(let i=-1;i<2;i++)box(q,i*w*.245,h*.65,.17,.028,h*.56,.035,mat(0x6b6148));box(q,w*.36,h*.45,.19,.039,.048,.065,mat(0xba9d59));if(signText)label(q,signText,0,h*.92,.18,w*.8,.2,{size:50,fg:"#cfbb83"});return q}
function baseInterior(g,w,d,{wall=0x9c9271,floor=0x594839}={}){box(g,0,-.09,0,w,.18,d,mat(floor,"wood"));box(g,0,1.5,-d/2,w,3,.17,mat(wall));box(g,-w/2,1.5,0,.17,3,d,mat(wall));box(g,w/2,1.5,0,.17,3,d,mat(wall));box(g,0,1.5,d/2,w,3,.17,mat(wall));box(g,0,3.07,0,w,.14,d,mat(0xa49a77));for(let side of [-1,1]){box(g,side*(w/2-.12),.13,0,.09,.26,d,mat(0x4e4836,"wood"));box(g,0,.13,side*(d/2-.12),w,.26,.09,mat(0x4e4836,"wood"))}}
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
 for(let i=0;i<a.count;i++){let u=a.getX(i)/(w+.19),v=a.getY(i)/d;let drape=Math.max(0,(Math.abs(u)-.43)/.07);a.setZ(i,.032*Math.sin(v*15+u*5)+.012*Math.sin(u*42)-.19*drape); }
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
  this.el=el;this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:"high-performance",alpha:false});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.3));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.08;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;el.appendChild(this.renderer.domElement);this.camera=new T.PerspectiveCamera(57,1,.05,100);this.scene=new T.Scene();this.scene.background=new T.Color(0x101f28);this.scene.fog=new T.FogExp2(0x13252c,.011);this.hemi=new T.HemisphereLight(0x91bac0,0x514f3d,.86);this.scene.add(this.hemi);this.fill=new T.DirectionalLight(0x8cbdc2,.61);this.fill.position.set(-5,7,12);this.scene.add(this.fill);this.groups={};this.hotspots={};this.actors={};this.steams=[];this.buildStreet();this.buildHotel();this.buildRoom();this.buildOffice();const dynamic=new Set([...Object.values(this.actors),...this.steams]);for(const g of Object.values(this.groups))batchStatic(g,dynamic);this.select("diner");this.art=new ArtPass(this.renderer);this.resize();window.addEventListener("resize",()=>this.resize())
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
  box(storefront,0,5.1,-1.65,2.64,10.2,3.36,mat(0x734a38,"brick",.018));
  box(storefront,0,1.38,.048,2.64,2.76,.21,mat(0x2e4945,"plain",.055));
  box(storefront,0,1.53,.178,2.30,1.89,.065,mat(0x142b32,"plain",.025));
  box(storefront,0,.50,.19,2.36,.61,.07,mat(0x39574e,"wood",.035));
  for(const xx of [-1.17,0,1.17])box(storefront,xx,1.52,.225,.075,1.96,.08,mat(0x446458,"wood",.04));
  box(storefront,0,2.60,.24,2.71,.23,.22,mat(0x263e3c,"wood",.045));
  box(storefront,0,.91,.22,2.35,.075,.10,mat(0x456055,"wood",.045));
  // Boxed goods silhouetted in the display, catching reflected diner light.
  for(let i=0;i<4;i++){let h=.18+rnd()*.24;box(storefront,-.86+i*.29,.96+h/2,.216,.25,h,.06,mat(0x746049,"wood",.035))}
  for(let y=3.9;y<9.6;y+=2.45){modelWindow(storefront,-.63,y,.08,.57,1.42,false);modelWindow(storefront,.60,y,.08,.57,1.42,false)}
  box(storefront,0,3.02,.17,2.75,.10,.17,mat(0x705a42,"plain",.045));

  building(g,11,-4.8,8.8,10.6,6,0x3b4c48);
  building(g,19,-5.4,6,12,7,0x394345);
  building(g,0,-5.9,13.0,11.5,4.5,0x55483e);
  for(let x=-24;x<32;x+=8)building(g,x,28,7.8,9+rnd()*5,6,0x253b43);
  door(g,-13.7,-.79,1.3,2.35,0,"MARLOWE");door(g,-22,-.89,1.15,2.25,0,"HALE");
  lamp(g,-17.9,3.8);lamp(g,11.5,3.8);
  // The narrow corner is curved, with uninterrupted expanses of glazing.
  const d=group(g);this.diner=d;
  const facade=[[-5.86,-3.65],[-5.86,1.15]];
  const corner=[-4.20,1.15],r=1.66;
  for(let i=1;i<=16;i++){let a=Math.PI-(Math.PI/2)*i/16;facade.push([corner[0]+r*Math.cos(a),corner[1]+r*Math.sin(a)])}
  facade.push([6.0,2.81],[6.0,-3.65]);
  footprint(d,facade,.015,.13,mat(0xaaa06d,"tile",.055));
  // A yellow ivory ceiling and a dark blue-green fascia, with a small faded period sign.
  footprint(d,facade,2.94,.19,mat(0xe3d5a0,"plain",.19));
  footprint(d,facade,3.13,.46,mat(0x32494a,"plain",.085));
  footprint(d,facade,3.59,.27,mat(0x5d4134,"plain",.085));
  const glass=basic(0x8bbeb0,.011);glazing(d,facade,.78,2.925,glass);
  for(let i=0;i<facade.length-1;i++){
   const a=facade[i],b=facade[i+1];
   panel(d,a,b,.413,.655,.135,mat(0x284a49,"tile",.085));
   panel(d,a,b,.753,.065,.21,mat(0x356e61,"plain",.11));
   panel(d,a,b,.792,.029,.225,mat(0x5c9d85,"plain",.10));
   panel(d,a,b,2.94,.10,.18,mat(0x46746a,"plain",.12));
   panel(d,a,b,3.20,.058,.21,mat(0x314a50,"plain",.085));
   panel(d,a,b,3.57,.07,.18,mat(0x314a50,"plain",.085));
  }
  // Just three prominent seams; glazing is otherwise nearly invisible.
  const mullion=mat(0x4b8a78,"plain",.10);
  for(const x of [-4.20,1.25,5.86])box(d,x,1.875,2.82,.056,2.14,.074,mullion);
  for(const z of [-2.8,.53])box(d,-5.86,1.875,z,.082,2.14,.047,mullion);
  box(d,6.0,1.875,1.3,.079,2.14,.052,mullion);
  label(d,"P H I L L I E S",.15,3.725,2.885,5.1,.26,{bg:"#50382b",fg:"#b6a26b",size:48,glow:.20});
  label(d,"COFFEE   ·   CIGARS",4.75,3.725,2.885,2.2,.26,{bg:"#50382b",fg:"#9c895a",size:32,glow:.095});
  // Diner entrance around the far right edge; it doesn't interrupt the curved window.
  const entrance=door(d,5.99,.18,.95,2.34,Math.PI/2,"OPEN");entrance.rotation.y=Math.PI/2;
  // Back wall: deep shadow and street reflections on the large rear windows, with
  // a sharply illuminated cream service section. This is the major composition contrast.
  box(d,0,1.54,-3.57,11.68,2.79,.16,mat(0x384744));
  box(d,-1.55,1.72,-3.455,8.50,2.29,.040,mat(0x1b3545,"plain",.065));
  box(d,-1.55,.54,-3.39,8.54,.11,.080,mat(0x37594f,"metal"));
  box(d,-1.55,2.87,-3.39,8.54,.065,.075,mat(0x54796b));
  for(const xx of [-5.68,-3.54,-.92,2.70]){
   box(d,xx,1.71,-3.40,.045,2.28,.055,mat(0x35574f,"metal"));
  }
  // Broad, barely legible reflected shapes on the back glass.
  const reflection=group(d,-1.55,1.73,-3.423);
  for(let k=0;k<5;k++){
   const px=-3.32+k*1.47;box(reflection,px,.18,.0,.59,1.50,.008,basic(k%2?0x6d8277:0x385e68,.018));
   box(reflection,px,-.55,.001,.84,.09,.008,basic(0x7c9982,.025))
  }
  box(d,4.40,1.54,-3.40,3.10,2.79,.15,mat(0xe0d4a0,"plain",.20));
  box(d,5.90,1.54,-1.73,.17,2.79,3.6,mat(0xdad29e,"plain",.15));
  box(d,4.41,.65,-3.30,3.10,1.0,.10,mat(0xd3c997,"plain",.10));
  box(d,3.0,1.3,-3.25,.055,2.60,.07,mat(0xb8b785));
  // Light catches the window's curved frame, and the ceiling reads as one quiet plane.
  box(d,-.15,2.905,.07,8.8,.026,.12,basic(0xf0e8bb));
  box(d,3.85,2.90,-2.3,2.8,.025,.13,basic(0xf4eabf));
  const keyLight=new T.SpotLight(0xffe3b4,32,10,1.20,.57,1.60);
  keyLight.position.set(.40,2.87,.28);keyLight.target.position.set(.1,.9,-.05);keyLight.castShadow=true;
  keyLight.shadow.mapSize.set(1024,1024);keyLight.shadow.bias=-.0004;keyLight.shadow.normalBias=.015;keyLight.shadow.camera.near=.10;keyLight.shadow.camera.far=9;keyLight.shadow.radius=3;
  d.add(keyLight,keyLight.target);this.keyLight=keyLight;
  for(const [xx,zz,power] of [[-3.8,.2,8.4],[3.65,-1.4,13.0],[.8,-1.5,6]]){const l=new T.PointLight(0xffe8bc,power,7,1.65);l.position.set(xx,2.65,zz);d.add(l)}
  for(const xx of [-2.0,2.65]){const bounce=new T.PointLight(0xffc18f,2.6,5.3,1.4);bounce.position.set(xx,1.88,2.47);d.add(bounce)}
  const soft=new T.PointLight(0xffe3b4,2.4,4.5,1.6);soft.position.set(2.1,2.0,.13);d.add(soft);
  // Horseshoe counter with a hollow service aisle. Rich red/brown varnished wood;
  // subtle plinth, raised panels and a narrow lighter beveled edge.
  const bar=[ [4.65,.99],[-3.34,.99] ];
  for(let i=1;i<=20;i++){let a=Math.PI/2+i*Math.PI/20;bar.push([-3.34+1.00*Math.cos(a),-.12+1.11*Math.sin(a)])}
  bar.push([4.65,-1.23],[4.65,-.61],[-3.19,-.61]);
  for(let i=1;i<=16;i++){let a=3*Math.PI/2-i*Math.PI/16;bar.push([-3.19+.51*Math.cos(a),-.10+.51*Math.sin(a)])}
  bar.push([4.65,.41]);
  footprint(d,bar,.15,.83,mat(0x87452f,"wood",.085));
  footprint(d,bar,.98,.105,mat(0x9a4f34,"wood",.025));
  footprint(d,bar,1.085,.026,mat(0xa96641,"wood",.018));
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
  for(let xx=-3.04;xx<4.55;xx+=1.12){stool(d,xx,1.57);contact(d,xx,1.57,.31,.29,.22,.151)}
  stool(d,1.03,-1.76);stool(d,1.80,-1.76);
  for(const xx of [-3.04,-.08,2.27]){cup(d,xx,1.111,.73);this.steams.push(steam(d,xx,1.25,.73))}
  cup(d,.96,1.111,-.97);cup(d,1.97,1.111,-.97);
  paper(d,1.26,1.119,-.86,.34,.25,.04);paper(d,-2.73,1.119,.72,.24,.16,-.19);
  // Condiment holders, napkins, glass sugar shakers.
  for(let xx of [-3.00,-.67,2.85]){
   const q=group(d,xx,1.111,.64);sculpt(q,[[.04,0],[.057,.02],[.054,.107],[.045,.136],[.035,.14]],0,0,0,1,1,mat(0xb8cdc0,"metal",.015));cyl(q,0,.15,0,.048,.048,.023,mat(0x889b95,"metal"),24);
   box(q,.16,.054,-.06,.105,.108,.13,mat(0xb6bdab,"metal"));box(q,.16,.113,-.06,.071,.018,.097,mat(0xe0dfc3))
  }
  const till=group(d,4.18,1.111,.66);box(till,0,.065,0,.36,.13,.31,mat(0x394d47,"metal"));box(till,0,.185,-.045,.34,.14,.18,mat(0x6c8376,"metal"));for(let yy=0;yy<3;yy++)for(let xx=0;xx<6;xx++)cyl(till,-.123+xx*.049,.142,.105-yy*.036,.012,.012,.015,mat(0xc0b69a),10);
  const key=group(d,1.98,1.13,-.86);cyl(key,0,0,0,.045,.045,.012,mat(0xbda76c,"metal"));box(key,.068,0,0,.11,.013,.020,mat(0xbda76c,"metal"));box(key,.117,0,.019,.025,.015,.045,mat(0xbda76c,"metal"));this.actors.key=key;
  // Cream wall, polished service cabinet, and gleaming coffee urns.
  box(d,4.22,.67,-2.95,3.12,1.05,.82,mat(0x738774,"wood"));
  box(d,4.22,1.24,-2.95,3.21,.10,.87,mat(0xb5b49a,"metal"));
  urn(d,3.50,1.29,-2.95);urn(d,4.45,1.29,-2.95);
  for(let i=0;i<4;i++){cup(d,5.05+i*.16,1.29,-2.95,0xbecbb6)}
  telephone(d,5.30,1.30,-2.81);clock(d,5.0,2.57,-3.303);
  label(d,"COFFEE  5¢\nPIE  10¢",3.52,2.61,-3.308,1.05,.43,{bg:"#b8b08a",fg:"#546052",size:26,border:true});
  // Characters each have a deliberate, distinct pose, not a stock model.
  this.actors.thomas=human(d,-3.04,1.57,{coat:0x233d4a,hair:0x403326,skin:0xc09975,hat:true,hatColor:0x445b60,turn:.09,headTurn:-.08});
  this.actors.arthur=human(d,1.03,-1.76,{coat:0x203649,skin:0xc39c79,hair:0x413b2e,hatColor:0x50646b,turn:Math.PI-.08,headTurn:-.10});
  this.actors.eleanor=human(d,1.80,-1.76,{coat:0xa64638,hair:0x733d27,skin:0xcf9d7b,hat:false,woman:true,turn:Math.PI+.09,pose:"thoughtful",headTurn:.13});
  this.actors.frank=human(d,3.30,-.10,{coat:0xd9d8bf,skin:0xc69b78,hair:0x857b63,hat:false,standing:true,apron:true,pose:"lean",turn:Math.PI/2,headTurn:-.11});
  this.actors.endThomas=human(d,6.75,1.90,{coat:0x233d4a,hair:0x403326,standing:true,turn:Math.PI/2});
  this.actors.endEleanor=human(d,4.92,2.02,{coat:0xa64638,hair:0x733d27,skin:0xcf9d7b,hat:false,woman:true,standing:true,turn:-Math.PI/2});
  this.actors.endArthur=human(d,4.12,2.02,{coat:0x203649,standing:true,turn:-Math.PI/2});
  // Painted light on the street. Asymmetric translucent polygons, not a visible
  // rectangular decal: pale jade near the curved window, warm ochre farther out.
  const lc=document.createElement("canvas");lc.width=1024;lc.height=640;const ctx=lc.getContext("2d");
  const grad=ctx.createLinearGradient(0,0,150,640);grad.addColorStop(0,"rgba(156,187,160,.47)");grad.addColorStop(.32,"rgba(145,177,144,.34)");grad.addColorStop(.66,"rgba(94,142,121,.16)");grad.addColorStop(1,"rgba(46,91,85,0)");
  ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(210,0);ctx.lineTo(830,0);ctx.lineTo(998,508);ctx.lineTo(650,625);ctx.lineTo(85,471);ctx.lineTo(21,270);ctx.closePath();ctx.fill();
  let g2=ctx.createLinearGradient(140,25,470,480);g2.addColorStop(0,"rgba(197,194,146,.23)");g2.addColorStop(1,"rgba(150,174,140,0)");ctx.fillStyle=g2;ctx.beginPath();ctx.moveTo(255,0);ctx.lineTo(480,0);ctx.lineTo(340,425);ctx.lineTo(65,370);ctx.closePath();ctx.fill();
  const tex=new T.CanvasTexture(lc);tex.colorSpace=T.SRGBColorSpace;let spill=mesh(g,new T.PlaneGeometry(23,10.8),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),.8,.119,7.90);spill.rotation.x=-Math.PI/2;
  // Near the camera, darkness has very little competing detail.
  [["letter","Letter in your pocket",-2.73,1.15,.72],["coffee","Your coffee",-3.04,1.25,.73],["frank","Frank, the night attendant",3.30,1.59,-.1],["eleanor","Woman in red",1.80,1.59,-1.76],["arthur","Man with the newspaper",1.03,1.59,-1.76],["phone","Ringing telephone",5.30,1.48,-2.81],["key","Brass key",1.98,1.18,-.86],["dinerExit","Diner door",5.91,1.40,.18],["finish","Consider the notice",-2.73,1.21,.72]].forEach(a=>this.addHot("diner",...a));
  [["dinerDoor","Phillies diner",6.16,1.40,.18],["hotelDoor","The Marlowe Hotel",-13.7,1.5,-.72],["officeDoor","Hale Printing",-22,1.5,-.82],["streetlamp","Streetlamp",-17.9,2,3.8]].forEach(a=>this.addHot("street",...a));
 }
 buildHotel(){
  const g=this.groups.hotel=group(this.scene);baseInterior(g,8,7,{wall:0x95835e,floor:0x67533d});const rug=box(g,0,.012,0,3,.025,4.8,mat(0x665044));box(g,0,.025,0,2.8,.01,4.6,mat(0x7c6750));panelling(g,8,7);wovenRug(g,0,0,3,4.8);
  box(g,-1, .59,-1.8,4.5,1.18,.9,mat(0x644630,"wood"));box(g,-1,1.21,-1.8,4.62,.10,1.03,mat(0x9a7652,"wood"));lampDesk(g,-2.2,1.28,-1.8);paper(g,-.5,1.278,-1.64,.42,.28);telephone(g,-2.9,1.28,-1.8);human(g,-1.1,-2.76,{coat:0x4e5144,skin:0xbc9a74,standing:true,hat:false,turn:Math.PI});label(g,"THE MARLOWE",-.9,2.4,-3.4,3.3,.42,{bg:"#63543a",fg:"#dfce9a",border:true});clock(g,1.6,2.35,-3.39);door(g,2.7,-3.38,1.02,2.36,0,"12");door(g,0,3.38,1.15,2.4,Math.PI,"STREET");
  // Hotel desk in dark stained timber, brass edges and room-key pigeonholes.
  for(let xx=-3.1;xx<1.1;xx+=.79){box(g,xx,.59,-1.33,.69,.79,.035,mat(0x916846,"wood",.035));box(g,xx,.965,-1.30,.72,.035,.06,mat(0xba9360,"wood"));box(g,xx,.22,-1.31,.72,.035,.06,mat(0x48392e,"wood"))}
  const mail=group(g,-1.01,1.74,-3.28);box(mail,0,0,0,2.2,.88,.23,mat(0x604c37,"wood"));for(let i=0;i<8;i++)for(let j=0;j<2;j++){box(mail,-.96+i*.275,-.20+j*.40,.126,.24,.35,.025,mat(0x312e27));box(mail,-.96+i*.275,-.365+j*.40,.153,.22,.04,.05,mat(0x9e8050,"metal"))}
  for(let x of [-2.95,-1.82,1.82,2.95]){rounded(g,x,.22,3.17,.93,.48,.31,.06,mat(0x5c6651,"wood"));rounded(g,x,.53,3.30,.94,.24,.36,.06,mat(0x69715a));for(let side of [-1,1])box(g,x+side*.43,.19,3.17,.055,.37,.47,mat(0x604b34,"wood"))}
  shade(g,0,2.9,.4);
  [["register","Hotel register",-.5,1.35,-1.64],["clerk","Night clerk",-1.1,1.75,-2.76],["roomDoor","Room 12",2.7,1.42,-3.30],["hotelExit","Hotel entrance",0,1.42,3.29]].forEach(a=>this.addHot("hotel",...a))
 }
 buildRoom(){
  const g=this.groups.room=group(this.scene);baseInterior(g,6.5,6.5,{wall:0xa39b77,floor:0x6c5c45});panelling(g,6.5,6.5,0x75674b);door(g,0,3.11,1,2.34,Math.PI,"HALL");modelWindow(g,-1.0,1.8,-3.12,1.8,1.65,true);fabricCurtain(g,-1.86,1.78,-2.99,.60,1.85,0x81715a);fabricCurtain(g,-.14,1.78,-2.99,.59,1.85,0x81715a);beam(g,[-2.24,2.75,-2.96],[.24,2.75,-2.96],.026,mat(0x8d7750,"metal"));desk(g,1.73,-2.55,2.2,1);lampDesk(g,2.40,.82,-2.7);paper(g,1.4,.828,-2.38,.36,.26);paper(g,1.87,.829,-2.37,.27,.21,-.18);box(g,-1.67,.33,-.45,1.75,.40,2.75,mat(0x604e36,"wood"));box(g,-1.67,.61,-.45,1.75,.18,2.72,mat(0xcbc2a0));box(g,-1.67,.70,.10,1.73,.12,1.75,mat(0x65745e));bedLinen(g,-1.67,.768,.10,1.73,1.75);box(g,-1.67,.89,-1.90,1.90,.90,.18,mat(0x655139,"wood"));ell(g,-1.67,.76,-1.51,.72,.16,.38,mat(0xd7ceb2));paper(g,-1.5,.77,.55,.25,.18);box(g,2.84,1.1,.72,.70,2.2,1.3,mat(0x67523a,"wood"));box(g,2.47,1.09,.72,.035,2.0,1.16,mat(0x796147,"wood"));shade(g,.3,2.97,.1);wovenRug(g,.3,.45,1.04,3.11,"#765343");
  [["receipt","Receipt on the writing desk",1.4,.90,-2.38],["photo","Photograph on the desk",1.87,.90,-2.37],["notebook","Torn page on the bed",-1.5,.83,.55],["window","Hotel window",-1,1.8,-3.07],["roomExit","Door to the hallway",0,1.4,3.07]].forEach(a=>this.addHot("room",...a))
 }
 buildOffice(){
  const g=this.groups.office=group(this.scene);baseInterior(g,7.5,7.5,{wall:0x7f856e,floor:0x5d5d4d});panelling(g,7.5,7.5,0x51503f);door(g,0,3.61,1.12,2.35,Math.PI,"STREET");modelWindow(g,1.9,2,-3.62,1.5,1.55,false);desk(g,-1.9,-2.8,2.1,.82);lampDesk(g,-2.65,.82,-2.9);paper(g,-1.9,.83,-2.64,.39,.3);
  for(let x=-3;x<.7;x+=.8){box(g,x,1.07,-3.28,.72,2.12,.46,mat(0x675c41,"wood"));for(let y=.28;y<2.05;y+=.38){box(g,x,y,-3.03,.65,.29,.065,mat(0x827358,"wood"));box(g,x,y,-2.98,.15,.038,.03,mat(0xb1a170));label(g,"1931",x+.19,y+.06,-2.986,.19,.09,{bg:"#a99f7d",fg:"#453e32",size:50})}}
  // Letterpress with heavy flywheel, stacked paper, and an ink roller.
  const press=group(g,1.90,0,-.4);const iron=mat(0x34453e);box(press,0,.12,0,1.7,.24,1.65,iron);box(press,-.55,.79,0,.32,1.3,1.3,iron);box(press,.55,.79,0,.32,1.3,1.3,iron);box(press,0,1.18,0,1.4,.18,1.47,iron);box(press,0,.69,.10,1.35,.11,1.23,mat(0x76806a));for(let i=0;i<3;i++) {let r=cyl(press,0,.94,-.4+i*.38,.12,.12,1.2,mat(0x313c34));r.rotation.z=Math.PI/2}let wheel=mesh(press,new T.TorusGeometry(.58,.075,9,24),iron,.91,.74,0);wheel.rotation.y=Math.PI/2;for(let i=0;i<6;i++){let a=i*Math.PI/3;beam(press,[.91,.74,0],[.91,.74+Math.cos(a)*.54,Math.sin(a)*.54],.034,iron)}cyl(press,.91,.74,0,.155,.155,.23,mat(0x657465,"metal")).rotation.z=Math.PI/2;
  for(let j=0;j<12;j++){let a=j*Math.PI/6;box(press,.93,.74+.58*Math.cos(a),.58*Math.sin(a),.11,.05,.05,mat(0x4e6257,"metal"))}
  box(press,0,1.27,-.13,1.18,.035,.91,mat(0x8e987f,"metal"));paper(press,0,1.30,-.12,.60,.44);
  for(let j=0;j<4;j++){box(g,2.94,1.0+j*.39,-2.7,1.2,.08,.62,mat(0x635b42,"wood"));for(let k=0;k<5;k++)box(g,2.48+k*.18,1.16+j*.39,-2.7,.13,.23,.44,mat([0x81765a,0x695948,0xa09878][(j+k)%3],"wood"))}
  desk(g,-2.9,1.3,1.2,1);paper(g,-2.9,.83,1.22,.35,.25);for(let j=0;j<5;j++)box(g,2.8,.05+j*.11,2.4,1.05,.11,.72,mat(0xb9ad86));shade(g,-.7,2.92,0);shade(g,1.7,2.95,-.9);
  [["notice","Original telegram / Job 413",-1.9,.9,-2.64],["negative","Film sleeve",-2.9,.9,1.22],["press","Letterpress",1.9,1.2,-.4],["officeExit","Print shop door",0,1.42,3.56]].forEach(a=>this.addHot("office",...a))
 }
 select(place){this.place=place;for(const [k,g] of Object.entries(this.groups))g.visible=k===(place==="diner"?"street":place);this.scene.fog.density=place==="street"||place==="diner"?.010:.003;this.hemi.intensity=place==="street"||place==="diner"?.86:1.05;this.fill.intensity=place==="street"||place==="diner"?.61:.35}
 setActors(state,cinematic=false){
  const ending=cinematic?state.ending:null;this.actors.thomas.visible=cinematic&&(!ending||ending==="silence");
  this.actors.eleanor.visible=(!state.clues.includes("call")||state.clues.includes("notice"))&&!ending;
  this.actors.arthur.visible=ending!=="together";this.actors.endThomas.visible=ending==="alone"||ending==="together";this.actors.endEleanor.visible=ending==="together";this.actors.endArthur.visible=ending==="together";this.actors.key.visible=state.clues.includes("call")&&!state.clues.includes("key")
 }
 render(t=0){for(const [i,s] of this.steams.entries()){s.position.y=1.25+Math.sin(t*.001+i)*.026;s.rotation.z=Math.sin(t*.0007+i)*.12}
  for(const [i,q] of Object.values(this.actors).entries())if(Number.isFinite(q.userData.turn)&&q.visible)q.rotation.y=q.userData.turn+.014*Math.sin(t*.0006+i*1.7);
  this.art.render(this.scene,this.camera)
 }
 introPose(progress){
  const t=progress<.19?0:Math.min(1,(progress-.19)/.81),e=t*t*(3-2*t);const aspect=this.camera.aspect;
  const scale=aspect<1?Math.min(1.70,1/aspect):1;
  const start=V(-2.75+(-7.65+2.75)*scale,1.99,9.15*scale);const mid=V(-3.45,1.91,5.30);const end=V(-3.04,1.58,2.12);
  this.camera.position.copy(new T.CatmullRomCurve3([start,mid,end]).getPoint(e));let target=V(-2.75,1.77,.44).lerp(V(.38,1.49,-1.36),e);this.camera.lookAt(target);
  const initial=aspect<1?Math.min(74,49+25*(1-aspect)):Math.max(29,Math.min(48,2*Math.atan(Math.tan(30*Math.PI/180)/aspect)*180/Math.PI));this.camera.fov=initial+e*((aspect<1?70:57)-initial);this.camera.updateProjectionMatrix()
 }
 getHotspots(){return this.hotspots[this.place]||[]}
 project(h){const v=h.position.clone().project(this.camera);return{x:(v.x*.5+.5)*this.el.clientWidth,y:(-.5*v.y+.5)*this.el.clientHeight,visible:v.z>=-1&&v.z<=1&&Math.abs(v.x)<1.05&&Math.abs(v.y)<1.05&&h.position.clone().sub(this.camera.position).dot(this.camera.getWorldDirection(V(0,0,0)))>0}}
}
export const SPAWNS={diner:{p:[-3.04,1.58,2.12],yaw:-.74},street:{p:[6.62,1.67,.42],yaw:Math.PI/2},hotel:{p:[0,1.65,2.4],yaw:0},room:{p:[0,1.65,2.4],yaw:0},office:{p:[0,1.65,2.65],yaw:0}};
export function spawnFor(place,from){if(place==="street"){if(from==="hotel")return{p:[-13.7,1.67,1.3],yaw:Math.PI};if(from==="office")return{p:[-22,1.67,1.3],yaw:Math.PI}}if(place==="hotel"&&from==="room")return{p:[2.6,1.65,-2.4],yaw:Math.PI};return SPAWNS[place]}
export function allowed(place,x,z){
 if(place==="diner")return x>-5.55&&x<5.72&&z>-2.15&&z<2.63&&(z>1.29||x>4.92||x< -4.63)&&!(x< -4.20&&z>1.15&&Math.hypot(x+4.20,z-1.15)>1.42);
 if(place==="street")return x>-24&&x<16&&z>-.35&&z<12&&!(x>-6.08&&x<6.24&&z<3.10)&&!(x>-10.3&&x< -7.55&&z<.15);
 if(place==="hotel")return x>-3.68&&x<3.68&&z>-3.1&&z<3.08&&!(x>-3.45&&x<1.40&&z>-2.4&&z< -1.2);
 if(place==="room")return x>-2.92&&x<2.92&&z>-2.92&&z<2.92&&!(x>-2.72&&x<-.65&&z>-1.95&&z<1.03)&&!(x>.55&&x<2.92&&z<-1.79)&&!(x>2.2&&z>-.1&&z<1.55);
 if(place==="office")return x>-3.4&&x<3.4&&z>-3.4&&z<3.4&&!(x>.88&&x<3.1&&z>-1.4&&z<.6)&&!(x<-1&&z<-2.25)&&!(x<-2.18&&z>.7&&z<1.9);
 return false
}
