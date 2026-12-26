import test from "node:test";
import assert from "node:assert/strict";
import {newGame,loadGame,choose,inspect,visible,ringing,objective,clock,has,ENDINGS,LOCATION_ACTIONS,CLUES} from "../js/story.js";
function act(s,id,choice){const r=choose(s,id,choice);assert.equal(r.accepted,true,id+"/"+choice);return r.state}
function toKey(){let s=newGame();s=act(s,"letter","wait");s=act(s,"phone","answer");return act(s,"key","take")}
function toRoom(){let s=toKey();s=act(s,"dinerExit","leave");s=act(s,"hotelDoor","enter");return act(s,"roomDoor","enter")}
function toOffice(){let s=toRoom();s=act(s,"receipt","take");s=act(s,"roomExit","leave");s=act(s,"hotelExit","leave");return act(s,"officeDoor","enter")}
function toEnd(){let s=toOffice();s=act(s,"notice","take");s=act(s,"negative","take");s=act(s,"officeExit","leave");s=act(s,"dinerDoor","enter");return act(s,"arthur","testimony")}
test("opening location, clock, and letter",()=>{const s=newGame();assert.equal(s.place,"diner");assert.equal(clock(s),"1:17");assert.deepEqual(s.clues,["letter"]);assert.match(objective(s),/Wait for Daniel/);assert.equal(ringing(s),false)});
test("phone and key are not accessible before call",()=>{const s=newGame();assert.equal(inspect(s,"phone"),null);assert.equal(inspect(s,"key"),null);assert.equal(choose(s,"phone","answer").accepted,false)});
test("interactive conversation advances time, triggers phone",()=>{let s=act(newGame(),"eleanor","honest");s=act(s,"coffee","drink");assert.equal(s.minute,83);assert.equal(ringing(s),true);assert.equal(s.trust.eleanor,1)});
test("wait always makes telephone available",()=>{const s=act(newGame(),"letter","wait");assert.equal(ringing(s),true);assert.equal(clock(s),"1:23")});
test("phone call changes available people and objects",()=>{let s=act(newGame(),"letter","wait");s=act(s,"phone","answer");assert.ok(has(s,"call"));assert.equal(ringing(s),false);assert.equal(visible(s,"eleanor"),false);assert.equal(visible(s,"key"),true)});
test("Frank provides alternative key route",()=>{let s=act(newGame(),"letter","wait");s=act(s,"phone","answer");s=act(s,"frank","askkey");assert.ok(has(s,"key"));assert.equal(visible(s,"key"),false)});
test("room lock cannot be bypassed without key",()=>{let s=act(newGame(),"dinerExit","leave");s=act(s,"hotelDoor","enter");assert.equal(choose(s,"roomDoor","enter").accepted,false);assert.equal(s.place,"hotel")});
test("print shop is gated by receipt",()=>{let s=act(toKey(),"dinerExit","leave");assert.equal(visible(s,"officeDoor"),false);assert.equal(choose(s,"officeDoor","enter").accepted,false)});
test("cannot collect evidence remotely",()=>{let s=newGame();for(const id of ["notice","photo","receipt","negative"])assert.equal(choose(s,id,"take").accepted,false)});
test("hotel path permits evidence in any order",()=>{let s=toRoom();s=act(s,"photo","take");s=act(s,"notebook","take");s=act(s,"receipt","take");assert.deepEqual(s.clues.slice(-3),["photo","notebook","receipt"]);assert.match(objective(s),/Hale Printing/)});
test("repeat evidence is idempotent",()=>{let s=act(toRoom(),"receipt","take");const prior=s.minute;s=act(s,"receipt","take");assert.equal(s.clues.filter(c=>c==="receipt").length,1);assert.equal(s.minute,prior)});
test("original notice reopens Eleanor conversation",()=>{let s=act(toOffice(),"notice","take");s=act(s,"officeExit","leave");s=act(s,"dinerDoor","enter");assert.equal(visible(s,"eleanor"),true);assert.match(inspect(s,"arthur").text,/photograph|picture/);assert.equal(visible(s,"finish"),false)});
test("final testimony enables chapter ending",()=>{const s=toEnd();assert.ok(has(s,"bell"));assert.ok(has(s,"pier"));assert.equal(visible(s,"finish"),true)});
for(const ending of Object.keys(ENDINGS))test("complete chapter: "+ending,()=>{const s=act(toEnd(),"finish",ending);assert.equal(s.ending,ending);assert.equal(s.flags.chapterOneComplete,true);assert.equal(choose(s,"finish",ending).accepted,false);assert.deepEqual(loadGame(JSON.stringify(s)),s)});
test("save round-trip preserves independent state",()=>{const s=toRoom(),restored=loadGame(JSON.stringify(s));assert.deepEqual(restored,s);restored.clues.push("photo");assert.ok(!has(s,"photo"))});
test("malformed saves are rejected",()=>{for(const x of [null,"broken","{}",{...newGame(),version:2},{...newGame(),place:"nowhere"},{...newGame(),clues:["invalid"]},{...newGame(),minute:-1}])assert.equal(loadGame(x),null)});
test("initial save and new game do not share arrays",()=>{let a=newGame(),b=newGame();a.clues.push("photo");assert.equal(b.clues.length,1)});
test("valid interaction ids map to known places",()=>{let s=newGame();for(const [place,ids] of Object.entries(LOCATION_ACTIONS)){for(const id of ids){for(const other of Object.keys(LOCATION_ACTIONS))if(place!==other)assert.equal(visible({...s,place:other},id),false)}}});
test("all clue IDs found by full walkthrough have display content",()=>{let s=toEnd();for(const c of s.clues){assert.ok(CLUES[c].title);assert.ok(CLUES[c].body);assert.ok(CLUES[c].source)}});
test("invalid choices cannot change the state",()=>{const s=newGame(),r=choose(s,"letter","teleport");assert.equal(r.accepted,false);assert.deepEqual(r.state,s)});
