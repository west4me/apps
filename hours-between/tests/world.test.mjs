import test from "node:test";
import assert from "node:assert/strict";
import {allowed,spawnFor,SPAWNS} from "../js/world.js";
test("each scene has a valid spawn location",()=>{for(const [place,{p}] of Object.entries(SPAWNS))assert.equal(allowed(place,p[0],p[2]),true,place)});
test("reverse travel uses valid hotel and street spawns",()=>{for(const [place,from] of [["street","hotel"],["street","office"],["hotel","room"]]){const {p}=spawnFor(place,from);assert.ok(allowed(place,p[0],p[2]))}});
test("diner counter and exterior are outside player walk area",()=>{assert.equal(allowed("diner",0,0),false);assert.equal(allowed("diner",0,4),false);assert.equal(allowed("diner",0,2.2),true)});
test("rounded diner corner keeps character inside",()=>{assert.equal(allowed("diner",-5.5,2.55),false);assert.equal(allowed("diner",-4.4,2.4),true)});
test("street movement prevents walking into the diner shell",()=>{assert.equal(allowed("street",0,2),false);assert.equal(allowed("street",0,5),true)});
test("furniture collisions preserve a walkable route",()=>{assert.equal(allowed("room",-1.6,0),false);assert.equal(allowed("room",0,0),true);assert.equal(allowed("office",1.9,-.4),false);assert.equal(allowed("office",0,0),true);assert.equal(allowed("hotel",-1,-1.8),false);assert.equal(allowed("hotel",2.5,-1.8),true)});

test("side entrance remains reachable and counter does not become walkable",()=>{assert.ok(allowed("diner",5.3,.3));assert.equal(allowed("diner",3.4,.3),false)});
