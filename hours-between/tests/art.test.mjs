import test from "node:test";
import assert from "node:assert/strict";
import {viewFor} from "../js/painted-actors.js";
import {readFileSync,statSync} from "node:fs";
test("directional painted actors select front, profile, and rear views",()=>{
 assert.equal(viewFor(0,0),"front");
 assert.equal(viewFor(-Math.PI/2,0),"left");
 assert.equal(viewFor(Math.PI/2,0),"right");
 assert.equal(viewFor(Math.PI,0),"rear");
});
test("painted view selection respects different body heading",()=>{
 assert.equal(viewFor(-Math.PI/2,-Math.PI/2),"front");
 assert.equal(viewFor(0,-Math.PI/2),"right");
 assert.equal(viewFor(Math.PI/2,-Math.PI/2),"rear");
});
test("actor angular hysteresis prevents oscillating views at sector boundary",()=>{
 assert.equal(viewFor(1.06,0,"front"),"front");
 assert.equal(viewFor(1.06,0,"right"),"right");
 assert.equal(viewFor(-2.25,0,"rear"),"rear");
 assert.equal(viewFor(-2.25,0,"left"),"left");
});
test("all six original art assets are locally hosted valid WebP containers",()=>{
 for(const n of ["character-actors.webp","character-portraits.webp","character-directions.webp","material-atlas.webp","loading-dock.webp","supporting-cast.webp"]){
  const path=new URL("../assets/"+n,import.meta.url);
  assert.ok(statSync(path).size>20000);
  const b=readFileSync(path);
  assert.equal(b.toString("ascii",0,4),"RIFF");
  assert.equal(b.toString("ascii",8,12),"WEBP");
 }
});
