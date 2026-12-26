/*
 * Original, sculpted figures for The Hours Between.
 * All surfaces are geometry; no copied portraits or billboard people.
 * Coordinates in metres. Local forward is negative Z.
 */
import * as T from "../../timewalk/three.module.min.js";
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
function m(color,{cloth=false,rough=.91,side=T.FrontSide}={}){let key=[color,cloth,rough,side].join("|");if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color,roughness:rough,metalness:0,side,map:cloth?clothTexture():null}));return materials.get(key)}
function mesh(g,geo,material,x=0,y=0,z=0){const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=false;g.add(o);return o}
function part(g,x=0,y=0,z=0){const q=new T.Group();q.position.set(x,y,z);g.add(q);return q}
function orb(g,x,y,z,rx,ry,rz,material){let o=mesh(g,new T.SphereGeometry(1,20,14),material,x,y,z);o.scale.set(rx,ry,rz);return o}
function triangle(g,vertices,material){const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(vertices.flat(),3));geo.computeVertexNormals();return mesh(g,geo,material)}
function ribbon(g,points,radius,material){return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>v(...p))),Math.max(6,points.length*3),radius,7,false),material)}
function surface(g,rings,material,transform=null,seg=32){
 const pos=[],uv=[],indices=[];
 for(let i=0;i<rings.length;i++){const [y,cx,cz,rx,rz]=rings[i];for(let j=0;j<=seg;j++){let a=j/seg*Math.PI*2,point=[cx+Math.sin(a)*rx,y,cz+Math.cos(a)*rz];if(transform)point=transform(point,a,i);pos.push(...point);uv.push(j/seg,i/(rings.length-1))}}
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+1,c=a+seg+1,d=c+1;indices.push(a,b,c,b,d,c)}
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();return mesh(g,geo,material)
}
// Smooth variable-radius limbs. Cross sections follow the local tangent instead of
// intersecting primitive spheres and cylinders at the elbows and knees.
function limb(g,points,material,seg=16){
 const pos=[],uv=[],indices=[];const centers=points.map(p=>v(p[0],p[1],p[2]));
 for(let i=0;i<points.length;i++){const c=centers[i],t=centers[Math.min(i+1,centers.length-1)].clone().sub(centers[Math.max(0,i-1)]).normalize();let u=v(1,0,0).addScaledVector(t,-t.x);if(u.lengthSq()<.01)u=v(0,0,1).addScaledVector(t,-t.z);u.normalize();const w=new T.Vector3().crossVectors(t,u).normalize();const r=points[i][3],rz=points[i][4]??r;for(let j=0;j<=seg;j++){let a=j/seg*Math.PI*2;const p=c.clone().addScaledVector(u,Math.cos(a)*r).addScaledVector(w,Math.sin(a)*rz);pos.push(...p.toArray());uv.push(j/seg,i/(points.length-1))}}
 for(let i=0;i<points.length-1;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+1,c=a+seg+1,d=c+1;indices.push(a,b,c,b,d,c)}
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();const materialDouble=material.clone();materialDouble.side=T.DoubleSide;return mesh(g,geo,materialDouble)
}
function hand(g,x,y,z,skin,raised=false,side=1){
 const q=part(g,x,y,z);if(raised){q.rotation.x=-.70;q.rotation.z=side*.18}
 orb(q,0,-.005,-.023,.036,.020,.052,skin);
 for(let i=0;i<4;i++){const xx=(i-1.5)*.015,ln=.038+(.020*(1-Math.abs(i-1.5)/2));orb(q,xx,-.007,-.066-ln*.36,.008,.010,ln*.60,skin)}
 const thumb=orb(q,side*.035,-.004,-.029,.013,.013,.032,skin);thumb.rotation.y=side*.38;return q
}
function fedora(g,color=0x43555d,tilt=0){
 const q=part(g,0,.104,.01);q.rotation.z=tilt;q.rotation.x=-.07;const felt=m(color,{cloth:true});const band=m(new T.Color(color).multiplyScalar(.43).getHex(),{cloth:true});
 // Flared, asymmetric brim with the familiar dipped front and raised back.
 surface(q,[[0,0,0,.106,.099],[-.011,0,0,.157,.181],[-.005,0,0,.180,.215],[.006,0,0,.180,.215],[.015,0,0,.153,.177],[.011,0,0,.106,.098]],felt,([x,y,z],a,i)=>[x,y+.016*Math.cos(a)+.009*Math.sin(a*2),z],48);
 surface(q,[[.009,0,0,.120,.110],[.046,0,0,.119,.109],[.091,0,0,.111,.106],[.137,0,0,.098,.092],[.151,0,0,.067,.065],[.137,0,0,.017,.038],[.133,0,0,.002,.002]],felt,([x,y,z],a,i)=>[x*(1-.13*Math.max(0,-Math.cos(a))*Math.sin(a)**2),y-.022*Math.exp(-x*x/.0011)*Math.max(0,(i-3)/3),z],40);
 surface(q,[[.021,0,0,.122,.112],[.049,0,0,.120,.112]],band,null,40);
 const bow=orb(q,-.116,.036,-.005,.016,.018,.041,band);bow.rotation.z=-.15
}
function cap(g,white){const q=part(g,0,.105,.006);surface(q,[[0,0,0,.113,.094],[.022,0,0,.111,.095],[.053,0,0,.103,.088],[.060,0,0,.015,.010]],white,([x,y,z],a)=>[x,y+.024*Math.sin(a)**2,z],32);ribbon(q,[[-.105,.021,0],[-.061,.026,-.079],[0,.026,-.094],[.061,.026,-.079],[.105,.021,0]],.003,m(0xbfc8b8))}
function hairstyle(g,hair,woman=false){
 const dark=m(hair,{cloth:true}),light=m(new T.Color(hair).multiplyScalar(1.3).getHex(),{cloth:true});
 if(woman){
  // Shoulder-length 1940s set; broad scalloped masses, then a few directional locks.
  surface(g,[[-.150,0,.046,.027,.045],[-.125,0,.046,.126,.085],[-.064,0,.032,.143,.106],[.021,0,.022,.131,.113],[.092,0,.010,.125,.113],[.139,0,.010,.092,.086],[.157,0,.012,.014,.022]],dark,([x,y,z],a)=>[x,y+.011*Math.sin(a*6),z+.005*Math.sin(a*5)],40);
  // Preserve the face opening by putting the face in front of the rear hair volume.
  for(let side of [-1,1]){const q=orb(g,side*.099,-.061,.013,.044,.095,.064,dark);q.rotation.z=side*.16;let w=orb(g,side*.074,.077,-.039,.057,.081,.058,light);w.rotation.z=side*.35;
   for(let k=0;k<3;k++)ribbon(g,[[side*(.065+k*.013),.114,-.052],[side*(.114+k*.003),.050,-.040],[side*(.119+k*.002),-.019,-.008],[side*(.125-k*.003),-.093,.021]],.0045,light)}
 }else{
  surface(g,[[.035,0,.035,.109,.067],[.074,0,.015,.112,.092],[.117,0,.005,.103,.100],[.148,0,0,.067,.075],[.155,0,0,.006,.009]],dark,null,36)
 }
}
// Model facial planes, eye sockets, lips, individual noses, necks and ears.
// Face color is intrinsic to the mesh: thin cool half-tones across the jaw,
// warm cheeks, and subtle age variation. It holds up in a moving camera.
const gauss=(x,w)=>Math.exp(-x*x/(w*w));
function head(parent,x,y,z,{skin,hair,hat=true,woman=false,capOn=false,hatColor,turn=0,tilt=0,pitch=0,identity="thomas"}){
 const g=part(parent,x,y,z);g.rotation.y=turn;g.rotation.z=tilt;g.rotation.x=pitch;
 const id=identity,older=id==="arthur",broad=id==="frank"||id==="clerk";
 const sex=woman?.93:1,faceWidth=(broad?1.06:older?.93:1)*sex;
 const flesh=m(skin,{rough:.83}),darker=m(new T.Color(skin).multiplyScalar(.49).getHex(),{rough:.91}),rim=m(new T.Color(skin).multiplyScalar(.77).getHex()),lip=m(woman?0x924e43:0x79504a),eye=m(0xb7b5a0),iris=m(0x495247);
 // The forehead, bridge, cheekbone, recessed orbit and tapered jaw have
 // different silhouettes. Rings are dense enough for a deliberately shaped face.
 let baseProfile=[[-.144,0,-.021,.010,.018],[-.135,0,-.021,.042,.047],[-.115,0,-.010,.065,.066],[-.090,0,.002,.083,.081],[-.067,0,.003,.097,.089],[-.037,0,.002,.105,.100],[-.012,0,.003,.108,.104],[.012,0,.005,.105,.107],[.034,0,.006,.106,.107],[.058,0,.008,.107,.110],[.079,0,.010,.103,.107],[.104,0,.011,.089,.091],[.126,0,.012,.060,.072],[.143,0,.013,.025,.035],[.149,0,.012,.003,.004]];
 const prof=baseProfile.map(([yy,cx,cz,rx,rz])=>[yy,cx,cz,rx*faceWidth,rz]);
 const faceMaterial=flesh.clone();faceMaterial.vertexColors=true;faceMaterial.color.setHex(0xffffff);
 const sculpted=surface(g,prof,faceMaterial,([xx,yy,zz],a)=>{
   const front=Math.max(0,-Math.cos(a));const ax=Math.abs(xx),noseWidth=woman?.016:broad?.022:.018;
   const socket=gauss(ax-.041,.025)*gauss(yy-.027,.018)*front**4;
   const brow=gauss(ax-.040,.038)*gauss(yy-.057,.019)*front**5;
   const cheek=gauss(ax-.065,.030)*gauss(yy+.022,.032)*front**4;
   const jaw=gauss(ax-.075,.026)*gauss(yy+.087,.035)*front**2;
   const bridge=gauss(xx,noseWidth)*gauss(yy-.025,.049)*front**8;
   const tip=gauss(xx,noseWidth*1.25)*gauss(yy+.012,.017)*front**9;
   const mouth=gauss(xx,.039)*gauss(yy+.061,.013)*front**6;
   return [xx,yy,zz+.011*socket-.0065*brow-.0085*cheek+.004*jaw-.026*bridge-(woman?.018:older?.026:.022)*tip-.006*mouth]
 },64);
 const P=sculpted.geometry.getAttribute("position"),col=[];
 const base=new T.Color(skin);
 for(let i=0;i<P.count;i++){
  const xx=P.getX(i),yy=P.getY(i),zz=P.getZ(i),ax=Math.abs(xx),front=T.MathUtils.clamp((-zz-.025)/.065,0,1);
  let c=base.clone();
  const cheek=gauss(ax-.062,.030)*gauss(yy+.025,.045)*front;
  const nose=gauss(xx,.025)*gauss(yy+.012,.047)*front;
  const underEye=gauss(ax-.044,.031)*gauss(yy-.009,.013)*front;
  const jaw=gauss(yy+.096,.047)*(woman?.10:.27)*front;
  const temple=gauss(ax-.093,.019)*gauss(yy-.045,.05)*front;
  const variation=.033*Math.sin(xx*101+yy*61)*Math.sin(zz*44+yy*34);
  c.lerp(new T.Color(woman?0xca896e:0xb78969),cheek*.44+nose*.18);
  c.lerp(new T.Color(older?0x776f60:0x777b69),underEye*(older?.32:.20)+jaw+temple*.12);
  c.multiplyScalar(1+variation+.045*gauss(yy-.072,.035)*front);
  col.push(c.r,c.g,c.b)
 }
 sculpted.geometry.setAttribute("color",new T.Float32BufferAttribute(col,3));
 // Almond-shaped eyes recessed into the sculpt. Upper and lower lids hide
 // the eyeball edges; pupils remain small and follow the conversational pose.
 for(const side of [-1,1]){
  const cx=side*.040*faceWidth,ey=.028,ez=-.092;
  const e=orb(g,side*.104*faceWidth,-.018,.008,.016,.030,.024,flesh);e.rotation.z=side*.16;
  orb(g,side*.113*faceWidth,-.020,.001,.0045,.016,.014,rim);
  ribbon(g,[[side*.111,-.044,-.002],[side*.117,-.027,-.006],[side*.115,-.004,.004],[side*.108,.004,.013]],.0023,darker);
  const eyeQ=part(g,cx,ey,ez);eyeQ.rotation.y=side*-.13;
  const eyeW=woman?.019:.0175,eyeH=older?.0037:.0046;
  orb(eyeQ,0,0,0,eyeW,eyeH,.009,eye);
  orb(eyeQ,woman?.001:-.001,0,-.0075,.006,eyeH*.92,.0027,iris);
  orb(eyeQ,0,0,-.0093,.0029,eyeH*.7,.0014,m(0x292b24));
  orb(eyeQ,-.0015,.0015,-.0104,.0013,.0010,.0009,m(0xd1c5a5));
  ribbon(eyeQ,[[-eyeW,.0,0],[-eyeW*.65,eyeH*.87,-.004],[0,eyeH*1.04,-.008],[eyeW*.66,eyeH*.70,-.004],[eyeW,0,0]],.0020,darker);
  ribbon(eyeQ,[[-eyeW,0,0],[-eyeW*.44,-eyeH*.68,-.003],[0,-eyeH*.85,-.007],[eyeW*.65,-eyeH*.52,-.003],[eyeW,0,0]],.0018,rim);
  const browY=older?.052:.056;const browM=m(older?0x6d6254:hair);
  ribbon(g,[[side*.020,browY,-.103],[side*.037,browY+.005,-.104],[side*.057,browY+.003,-.099],[side*.069,browY-.005,-.090]],woman?.003:.004,browM);
  orb(g,side*.017,-.023,-.118,.009,.007,.012,flesh);
  orb(g,side*.012,-.030,-.122,.0041,.0024,.0029,darker);
  if(older||broad){ribbon(g,[[side*.027,-.034,-.111],[side*.033,-.045,-.108],[side*.038,-.064,-.100]],.0018,rim)}
  if(older)ribbon(g,[[side*.027,.012,-.096],[side*.046,.008,-.097],[side*.064,.013,-.090]],.0016,rim);
 }
 const mw=woman?.030:broad?.034:.029,lipZ=-.100;
 // Two unequal curved lips around an occlusion line, mouth corners buried.
 ribbon(g,[[-mw,-.061,lipZ+.010],[-mw*.35,-.058,lipZ],[0,-.061,lipZ-.004],[mw*.35,-.058,lipZ],[mw,-.061,lipZ+.010]],.0025,lip);
 ribbon(g,[[-mw*.88,-.063,lipZ+.009],[0,-.066,lipZ-.005],[mw*.88,-.063,lipZ+.009]],.00165,darker);
 orb(g,0,-.070,lipZ+.001,.018,.0038,.004,rim);
 hairstyle(g,hair,woman);
 if(hat)fedora(g,hatColor??0x43535a,tilt*.6);else if(capOn)cap(g,m(0xe6e4cd,{cloth:true}));
 // Smaller adult head proportions than the previous figurine-like model.
 g.scale.setScalar(woman?.91:.92);
 g.userData.rest=[turn,tilt,pitch];parent.userData.head=g;
 return g
}
export function human(parent,x,z,{coat=0x293940,skin=0xb68e6e,hair=0x42352b,hat=true,standing=false,turn=0,woman=false,apron=false,pose="normal",hatColor,headTurn=0,identity="thomas"}={}){
 const g=part(parent,x,0,z);g.rotation.y=turn;g.userData.turn=turn;g.userData.identity=identity;
 const cloth=m(coat,{cloth:true}),shadow=m(new T.Color(coat).multiplyScalar(.68).getHex(),{cloth:true}),light=m(new T.Color(coat).multiplyScalar(1.34).getHex(),{cloth:true});
 const line=m(new T.Color(coat).multiplyScalar(.44).getHex(),{cloth:true}),skinM=m(skin,{rough:.83}),shirt=m(0xdad6b9,{cloth:true}),shoe=m(0x1b2527,{rough:.68});
 const open=woman||apron,hip=standing?.88:.86,shoulder=standing?1.47:1.40,lean=pose==="lean"?.22:standing?.035:.105,headY=shoulder+.24-(pose==="lean"?.08:0);
 // Single shaped jacket/dress volume. The shoulders are part of the garment,
 // not separate balls. The body bends forward toward the counter.
 let width=woman?.83:1;
 surface(g,[[hip-.11,0,.016,.055,.056],[hip-.059,0,.005,.196*width,.111],[hip+.015,0,-.012,.210*width,.132],[hip+.145,0,-lean*.40,.178*width,.135],[shoulder-.21,0,-lean*.70,.187*width,.125],[shoulder-.07,0,-lean,.235*width,.118],[shoulder+.025,0,-lean,.201*width,.092],[shoulder+.055,0,-lean,.085,.075],[shoulder+.061,0,-lean,.050,.046]],cloth,([x,y,z],a,i)=>[x*(1+.021*Math.sin(a*5+i)),y,z+.007*Math.sin(a*6+i*.9)],36);
 // Two continuous trouser legs or a narrow seated skirt with visible stockings.
 const firstLeg=g.children.length;for(let s of [-1,1]){
  const xx=s*(woman?.094:.112);
  if(!woman){if(standing)limb(g,[[xx,hip,.005,.100],[xx,.71,.005,.094],[xx,.47,.004,.082],[xx,.25,-.014,.067],[xx,.10,-.018,.061]],shadow);
   else limb(g,[[xx,hip,.005,.105],[xx,.835,-.14,.103],[xx,.785,-.30,.089],[xx,.70,-.36,.073],[xx,.39,-.303,.063],[xx,.12,-.29,.053]],shadow);
  }else{if(standing)limb(g,[[xx,.61,0,.068],[xx,.36,-.01,.050],[xx,.105,-.025,.032]],skinM);else limb(g,[[xx,.79,-.09,.079],[xx,.74,-.31,.067],[xx,.44,-.34,.045],[xx,.13,-.31,.031]],skinM)}
  const foot=orb(g,xx,.077,standing?-.073:-.382,woman?.055:.073,.052,woman?.141:.155,shoe);foot.rotation.y=s*.11;
 }
 g.userData.lowerBody=g.children.slice(firstLeg);
 if(woman){surface(g,[[standing?.57:.721,0,standing?0:-.24,.181,.104],[hip-.055,0,-.04,.207,.14],[hip+.06,0,0,.18,.129]],cloth,null,32)}
 // Neck and actual garment opening.
 limb(g,[[0,shoulder-.015,-lean,.057],[0,shoulder+.095,-lean-.018,.051],[0,headY-.12,-lean-.035,.049]],skinM);
 const front=-lean-.106;
 if(woman){
  triangle(g,[[-.077,shoulder+.037,front+.025],[.077,shoulder+.037,front+.025],[0,shoulder-.15,front-.030]],m(skin,{side:T.DoubleSide}));
  ribbon(g,[[-.078,shoulder+.035,front+.023],[0,shoulder-.15,front-.028],[.078,shoulder+.035,front+.023]],.006,light)
 }else{
  // Shirt, tie and two lapels cut into the suit silhouette.
  triangle(g,[[-.082,shoulder+.038,front+.03],[.082,shoulder+.038,front+.03],[0,shoulder-.26,front+.035]],m(apron?0xe0d9bc:0xc3c9bf,{side:T.DoubleSide}));
  const lap=m(apron?0xd3d4bd:new T.Color(coat).multiplyScalar(1.20).getHex(),{cloth:true,side:T.DoubleSide});
  for(let s of [-1,1]){
   triangle(g,[[s*.055,shoulder+.046,front+.021],[s*.152,shoulder-.055,front+.002],[s*.085,shoulder-.13,front-.031]],lap);
   triangle(g,[[s*.152,shoulder-.055,front+.004],[s*.085,shoulder-.13,front-.031],[0,shoulder-.26,front+.034]],lap)
  }
  if(!apron){const tie=m(0x544136,{side:T.DoubleSide});triangle(g,[[-.019,shoulder+.005,front-.006],[.019,shoulder+.005,front-.006],[0,shoulder-.033,front-.014]],tie);triangle(g,[[0,shoulder-.023,front-.014],[-.024,shoulder-.203,front+.023],[0,shoulder-.245,front+.027]],tie);triangle(g,[[0,shoulder-.023,front-.014],[0,shoulder-.245,front+.027],[.021,shoulder-.2,front+.025]],tie)}
  for(let i=0;i<2;i++)orb(g,.01,shoulder-.30-i*.105,-.142-lean*.27,.008,.008,.004,line)
 }
 if(!woman&&!apron){
  ribbon(g,[[0,shoulder+.04,-lean+.075],[0,shoulder-.10,-lean+.117],[0,shoulder-.28,-lean*.6+.135],[0,hip+.035,.127]],.0032,line);
  for(const side of [-1,1]){
   ribbon(g,[[side*.135,shoulder-.063,-lean+.09],[side*.180,shoulder-.125,-lean+.10],[side*.130,shoulder-.242,-lean*.66+.119]],.004,shadow);
   ribbon(g,[[side*.165,hip+.016,.115],[side*.145,hip+.092,.129],[side*.112,hip+.13,.138]],.003,light);
  }
 }
 if(apron){const apronM=m(0xd6d0b5,{cloth:true,side:T.DoubleSide});triangle(g,[[-.164,hip+.072,-.137],[.164,hip+.072,-.137],[.138,shoulder-.14,front+.009]],apronM);triangle(g,[[-.164,hip+.072,-.137],[.138,shoulder-.14,front+.009],[-.138,shoulder-.14,front+.009]],apronM)}
 // Natural forearm and hand placement, tailored cuff seam, subtle elbow folds.
 for(let side of [-1,1]){
  const raised=pose==="thoughtful"&&side===-1,isStanding=standing&&pose!=="lean";
  const sx=side*.20*width,sy=shoulder-.045,sz=-lean;
  const ex=side*.245*width,ey=isStanding?1.13:1.095,ez=isStanding?-.015:-.30;
  const wx=side*(raised?.102:.172),wy=raised?1.47:isStanding?1.01:1.117,wz=raised?-lean-.20:isStanding?-.08:-.53;
  if(woman){limb(g,[[sx,sy,sz,.081,.075],[side*.232,sy-.085,sz-.03,.069],[side*.240,sy-.143,sz-.08,.061]],cloth);limb(g,[[side*.240,sy-.139,sz-.08,.055],[ex,ey,ez,.050],[ex*.94,ey-.004,ez-.025,.050],[wx,wy,wz,.028]],skinM)}
  else{limb(g,[[sx,sy,sz,.083,.080],[side*.244,sy-.09,sz-.04,.078],[ex,ey,ez,.068],[ex*.94,ey-.010,ez-.04,.062],[wx,wy,wz,.043]],cloth);limb(g,[[wx,wy,wz+.025,.043],[wx,wy,wz-.016,.039]],shirt)}
  hand(g,wx,wy-.006,wz-.013,skinM,raised,side);
  // Subtle seams run with the cloth tension, mostly along the inside elbow.
  const fold=m(new T.Color(coat).multiplyScalar(.88).getHex(),{cloth:true});
  if(!woman){
   ribbon(g,[[sx*.98,sy-.03,sz+.06],[side*.235*width,sy-.10,sz-.012],[ex,ey+.065,ez+.024]],.0031,fold);
   ribbon(g,[[ex*.91,ey+.007,ez-.045],[ex*.83,ey+.018,ez-.095],[ex*.72,ey+.018,ez-.13]],.0028,fold);
  }
 }
 head(g,0,headY,-lean-.037,{skin,hair,hat:hat&&!apron,woman,capOn:apron,hatColor,identity,turn:headTurn,tilt:woman?-.035:pose==="lean"?.04:0,pitch:pose==="lean"?-.15:pose==="thoughtful"?-.04:.025});
 return g
}
