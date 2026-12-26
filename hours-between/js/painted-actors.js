/* Directional painted sprites, anchored in a fully 3D scene. Original
 * custom artwork gives the characters their period faces and clothing;
 * the sculpted 3D mesh supplies legs and a robust fallback at close range
 * or before textures load. The counter, glass, and geometry occlude the art. */
import * as T from "../../timewalk/three.module.min.js";
const TAU=Math.PI*2;
const angle=a=>((a+Math.PI)%TAU+TAU)%TAU-Math.PI;
const specifications={
 thomas:{cell:[0,1],base:.855,h:1.06,w:1.00,yaw:-.55,arc:1.15,near:.72,offset:[.015,-.055]},
 eleanor:{cell:[1,1],base:1.03,h:.88,w:.88,yaw:-.55,front:0,directionCol:1,near:.68,offset:[0,.04]},
 arthur:{cell:[0,0],base:1.015,h:.94,w:.94,yaw:-.60,front:0,directionCol:0,near:.68,offset:[0,.04]},
 frank:{cell:[1,0],base:1.01,h:1.03,w:1.03,yaw:-.81,front:-Math.PI/2,directionCol:2,near:.68,offset:[0,0]},
};
const supporting={
 clerk:{cell:[0,1],base:.94,h:.92,w:.92,yaw:0,arc:1.40,near:.68,offset:[0,.03]},
 endThomas:{cell:[1,1],base:.87,h:1.06,w:1.03,yaw:-1.0,arc:1.52,near:.68,offset:[0,0]},
 endEleanor:{cell:[0,0],base:.86,h:.96,w:.93,yaw:-1.0,arc:1.52,near:.68,offset:[0,0]},
 endArthur:{cell:[1,0],base:.87,h:1.06,w:1.00,yaw:-1.0,arc:1.52,near:.68,offset:[0,0]}
};
function tile(tex,col,row,cols,rows,mirror=false){
 const t=tex.clone();t.colorSpace=T.SRGBColorSpace;
 const ex=1/tex.image.width,ey=1/tex.image.height,u=1/cols-ex*2,v=1/rows-ey*2;
 t.repeat.set(mirror?-u:u,v);t.offset.set(col/cols+ex+(mirror?u:0),row/rows+ey);
 t.anisotropy=4;t.needsUpdate=true;return t
}
function actorMaterial(texture){
 return new T.MeshBasicMaterial({map:texture,alphaTest:.13,side:T.DoubleSide,depthWrite:true,transparent:false,color:0xffffff})
}
/** Return nearest painted view, with an intentional deadband at sector edges. */
export function viewFor(heading,front,previous="front"){
 const a=angle(heading-front),m=Math.abs(a);
 if(previous==="front"&&m<1.11)return "front";
 if(previous==="rear"&&m>2.19)return "rear";
 if(previous==="left"&&a<0&&m>.90&&m<2.42)return "left";
 if(previous==="right"&&a>0&&m>.90&&m<2.42)return "right";
 if(m<=1.02)return "front";
 if(m>=2.31)return "rear";
 return a<0?"left":"right"
}
export class PaintedActors{
 constructor(actors){
  this.actors=actors;this.cast=[];this.ready=false;this.directions=null;
  const url=name=>new URL("../assets/"+name,import.meta.url).href;
  const loader=new T.TextureLoader();
  this.readyPromise=new Promise(resolve=>{
   loader.load(url("character-actors.webp"),texture=>{
    this.install(specifications,texture);this.ready=true;this.installDirections();resolve(true)
   },undefined,()=>{this.ready=false;console.warn("Painted actor atlas unavailable; using 3D figures.");resolve(false)})
  });
  loader.load(url("character-directions.webp"),texture=>{
   texture.colorSpace=T.SRGBColorSpace;this.directions=texture;this.installDirections()
  },undefined,()=>console.warn("Directional artwork unavailable; front artwork and 3D figures remain."));
  loader.load(url("supporting-cast.webp"),texture=>this.install(supporting,texture),undefined,()=>console.warn("Supporting character artwork unavailable; using 3D figures."));
 }
 install(specs,texture){
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  for(const [id,spec] of Object.entries(specs)){
   const root=this.actors[id];if(!root)continue;
   const front=tile(texture,...spec.cell,2,2),maps={front};
   const geom=new T.PlaneGeometry(spec.w,spec.h);
   const sprite=new T.Mesh(geom,actorMaterial(front));
   const next=new T.Mesh(geom,actorMaterial(front));next.material.transparent=true;next.material.depthWrite=false;
   for(const o of [sprite,next]){o.position.set(spec.offset[0],spec.base+spec.h/2,spec.offset[1]);o.visible=false;}
   sprite.name="painted-"+id;next.name="painted-next-"+id;next.renderOrder=2;
   const model=root.children.slice(),lower=new Set(root.userData.lowerBody||[]);
   root.add(sprite,next);this.cast.push({root,id,spec,sprite,next,model,lower,maps,view:"front",target:"front",active:false,at:0});
  }
 }
 installDirections(){
  if(!this.ready||!this.directions)return;
  for(const c of this.cast){
   const col=c.spec.directionCol;if(col===undefined||c.maps.rear)continue;
   c.maps.left=tile(this.directions,col,1,3,2);
   c.maps.right=tile(this.directions,col,1,3,2,true);
   c.maps.rear=tile(this.directions,col,0,3,2)
  }
 }
 direction(spec,view){
  if(spec.front===undefined)return spec.yaw;
  if(view==="left")return spec.front-Math.PI/2;
  if(view==="right")return spec.front+Math.PI/2;
  if(view==="rear")return spec.front+Math.PI;
  return spec.front
 }
 applyView(c,view){
  c.sprite.material.map=c.maps[view];c.sprite.material.needsUpdate=true;
  c.sprite.material.transparent=false;c.sprite.material.depthWrite=true;c.sprite.material.opacity=1;
  c.view=c.target=view;c.next.visible=false;c.at=0
 }
 update(camera){
  if(!this.ready)return;
  const now=performance.now();
  for(const c of this.cast){
    const {root,spec,sprite,next,model,lower,maps}=c;
    if(!root.visible)continue;
    const dx=camera.position.x-root.position.x,dz=camera.position.z-root.position.z;
    const dist=Math.hypot(dx,dz),heading=Math.atan2(dx,dz),delta=angle(heading-spec.yaw);
    const allAngles=!!maps.rear;
    const available=allAngles||Math.abs(delta)<(spec.arc||1.18)+(c.active?.08:-.08);
    const active=dist>spec.near+(c.active?-.10:.10)&&available;
    if(active!==c.active){
      for(const child of model)child.visible=!active||lower.has(child);
      sprite.visible=active;next.visible=false;c.active=active;
      if(active)this.applyView(c,allAngles?viewFor(heading,spec.front,c.view):"front");
    }
    if(!active)continue;
    const desired=allAngles?viewFor(heading,spec.front,c.target):"front";
    // Cross-dissolve the two painted views for a fraction of a second. Retain
    // depth testing so both are still correctly hidden by the furniture.
    if(desired!==c.target){
     if(c.at)this.applyView(c,c.target);
     c.target=desired;c.at=now;next.material.map=maps[desired];next.material.needsUpdate=true;next.material.opacity=0;next.visible=true;
     sprite.material.transparent=true;sprite.material.depthWrite=false;sprite.material.needsUpdate=true;
    }
    const headingFor=view=>{
     const ref=this.direction(spec,view),a=angle(heading-ref);
     return ref+T.MathUtils.clamp(a,-.55,.55)-root.rotation.y
    };
    sprite.rotation.y=headingFor(c.view);
    if(c.at){
     const p=Math.min(1,(now-c.at)/240),fade=p*p*(3-2*p);
     sprite.material.opacity=1-fade;next.material.opacity=fade;next.rotation.y=headingFor(c.target);
     if(p===1){this.applyView(c,c.target);sprite.rotation.y=headingFor(c.view)}
    }
  }
 }
}
