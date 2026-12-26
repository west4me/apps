import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../../timewalk/three.module.min.js";
import {human} from "../js/figures.js";
import {headPositions,headTriangles} from "../js/anatomy.js";
import {DINER,STOOLS,dinerWalkable,clockAngles} from "../js/diner-layout.js";
import {readFileSync,statSync} from "node:fs";
// The texture canvas isn't needed to inspect geometry in Node.
const ctx={fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
test("anatomical head is an indexed 3D surface with real depth",()=>{
 assert.equal(headPositions.length,4202*3);assert.equal(headTriangles.length,8356*3);
 assert.ok(Math.max(...headTriangles)<headPositions.length/3);
 const a=new T.Box3();for(let i=0;i<headPositions.length;i+=3)a.expandByPoint(new T.Vector3(headPositions[i],headPositions[i+1],headPositions[i+2]));
 assert.ok(a.max.x-a.min.x>17000&&a.max.y-a.min.y>22000&&a.max.z-a.min.z>20000);
});
test("all characters are actual volumetric meshes, never flat actor layers",()=>{
 for(const [identity,opts] of [["thomas",{}],["arthur",{}],["eleanor",{woman:true,hat:false,pose:"thoughtful"}],["frank",{standing:true,apron:true,pose:"lean"}],["clerk",{standing:true,hat:false,floor:0}]]){
  const root=new T.Group(),actor=human(root,0,0,{identity,...opts});
  const bounds=new T.Box3().setFromObject(actor);let meshes=0;
  actor.traverse(o=>{assert.ok(!o.isSprite,identity);if(o.isMesh){meshes++;assert.ok(!o.material.transparent,identity)}});
  assert.ok(meshes>25,identity);assert.ok(bounds.max.z-bounds.min.z>.25,identity);
  assert.ok(actor.userData.head.children.some(o=>o.isMesh&&o.geometry.index?.count===headTriangles.length),identity);
  assert.equal(actor.userData.lowerBody.filter(o=>o.name.startsWith("shoe-")).length,2,identity);
 }
});
test("seated and standing shoes make physical contact with their supports",()=>{
 for(const opts of [{},{woman:true,hat:false},{standing:true},{standing:true,floor:0}]){
  const root=new T.Group(),actor=human(root,0,0,opts);
  for(const shoe of actor.userData.lowerBody.filter(o=>o.name.startsWith("shoe-"))){
   const bounds=new T.Box3().setFromObject(shoe),support=actor.userData.footSupport;
   assert.ok(bounds.min.y>=support-.001&&bounds.min.y<=support+.012,`shoe base ${bounds.min.y}, support ${support}`);
   assert.equal(support,opts.standing?(opts.floor??DINER.floor):.407);
   if(!opts.standing){assert.ok(Math.hypot(shoe.position.x,shoe.position.z)<.19,"shoe is above the stool footring");assert.ok(actor.userData.hip-DINER.seat>.08)}
  }
 }
});
test("clock hands follow story time, including the minute and hour sweep",()=>{
 const a=clockAngles(78);assert.ok(Math.abs(a.minute+18*Math.PI/30)<1e-10);assert.ok(Math.abs(a.hour+78*Math.PI/360)<1e-10);assert.ok(Math.abs(clockAngles(120).minute)<1e-10);
});
test("clock and doorway clear the ceiling and floor",()=>{
 assert.ok(DINER.clock.y+DINER.clock.radius<DINER.ceiling-.10);
 assert.ok(DINER.floor+DINER.door.height<DINER.ceiling-.20);
 assert.ok(DINER.door.width>1);assert.ok(dinerWalkable(5.4,DINER.door.z));
});
test("neither stools nor sink/cabinets are walkable, while both aisles and exit are connected",()=>{
 for(const [x,z] of STOOLS)assert.equal(dinerWalkable(x,z),false);
 assert.equal(dinerWalkable(5.50,-1.39),false);assert.equal(dinerWalkable(4.25,-2.65),false);
 // Breadth-first sample of the real floor collision, from player's seat
 // around either end of counter to the door and rear service aisle.
 const step=.10,grid=(x,z)=>[Math.round(x/step),Math.round(z/step)];
 const first=grid(-3.04,2.12),queue=[first],seen=new Set([first.join(",")]);
 for(let i=0;i<queue.length;i++){const [x,z]=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz,k=nx+","+nz;if(!seen.has(k)&&dinerWalkable(nx*step,nz*step)){seen.add(k);queue.push([nx,nz])}}}
 for(const [x,z] of [[5.4,1.25],[1.2,-2.65],[-4.9,-2.6],[5.0,-2.0]])assert.ok(seen.has(grid(x,z).join(",")),`unreachable ${x},${z}`);
});
test("original art assets remain locally hosted valid WebP containers",()=>{
 for(const n of ["character-actors.webp","character-portraits.webp","character-directions.webp","material-atlas.webp","loading-dock.webp","supporting-cast.webp"]){
  const path=new URL("../assets/"+n,import.meta.url);assert.ok(statSync(path).size>20000);
  const b=readFileSync(path);assert.equal(b.toString("ascii",0,4),"RIFF");assert.equal(b.toString("ascii",8,12),"WEBP");
 }
});
