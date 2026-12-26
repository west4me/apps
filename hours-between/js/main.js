import {World,spawnFor,allowed} from "./world.js?v=13";
import {newGame,loadGame,inspect,choose,visible,clock,objective,ringing,CLUES,PLACES,ENDINGS} from "./story.js";
import {Atmosphere} from "./audio.js";
const $=id=>document.getElementById(id), show=(id,yes=true)=>$(id).hidden=!yes;
const STORAGE="hours-between.save.v1";
const reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let world;
try{world=new World($("viewport"))}catch(error){console.error("3D renderer unavailable; using accessible story mode",error);$("viewport").replaceChildren();$("viewport").classList.add("fallback");}
const audio=new Atmosphere();
let state=newGame(),phase="intro",modal=null,dialogue=null,yaw=0,pitch=0,keys=new Set(),last=performance.now(),introStart=last,stepAt=0,toastTimer,lookOpen=false,transitioning=false,closest=null,drag=null,ended=false;
let renderAt=0;
let stored=null;try{stored=loadGame(localStorage.getItem(STORAGE))}catch{}
const fallbackHotspots={
 diner:[["letter","Letter in your pocket"],["coffee","Your coffee"],["frank","Frank"],["eleanor","Woman in red"],["arthur","Man with the newspaper"],["phone","Ringing telephone"],["key","Brass key"],["dinerExit","Diner door"],["finish","Consider the notice"]],
 street:[["dinerDoor","Phillies diner"],["hotelDoor","The Marlowe Hotel"],["officeDoor","Hale Printing"],["streetlamp","Streetlamp"]],
 hotel:[["register","Hotel register"],["clerk","Night clerk"],["roomDoor","Room 12"],["hotelExit","Hotel entrance"]],
 room:[["receipt","Receipt on the writing desk"],["photo","Photograph on the desk"],["notebook","Torn page on the bed"],["window","Hotel window"],["roomExit","Door to the hallway"]],
 office:[["notice","Original telegram"],["negative","Film sleeve"],["press","Letterpress"],["officeExit","Print shop door"]]
};
function save(){try{localStorage.setItem(STORAGE,JSON.stringify(state))}catch{}}
function clearSave(){try{localStorage.removeItem(STORAGE)}catch{}}
function setCamera(place,from){if(!world)return;world.select(place);world.setActors(state);const sp=spawnFor(place,from);world.camera.position.set(...sp.p);world.camera.fov=world.camera.aspect<1?70:57;world.camera.updateProjectionMatrix();yaw=sp.yaw;pitch=0;look()}
function look(){if(!world)return;world.camera.rotation.order="YXZ";world.camera.rotation.set(pitch,yaw,0)}
function items(){let list=world?world.getHotspots():fallbackHotspots[state.place].map(([id,label])=>({id,label}));return list.filter(h=>visible(state,h.id))}
function updateHUD(){
 $("place").textContent=PLACES[state.place];$("clock").innerHTML=clock(state)+" <small>AM</small>";$("objective").textContent=objective(state);
 const list=$("lookList");list.replaceChildren();for(const h of items()){let b=document.createElement("button");b.textContent=h.label;b.dataset.hotspot=h.id;b.addEventListener("click",()=>{closeLook();focusHotspot(h);interact(h.id)});list.append(b)}
 if(world)world.setActors(state,phase==="intro"||phase==="ending");
 if(!world){$("viewport").dataset.place=state.place;lookOpen=true;$("lookButton").setAttribute("aria-expanded","true");show("lookList")}
 if(ringing(state))$("objective").classList.add("ringing");else $("objective").classList.remove("ringing");
}
function setPlayUI(on){for(const id of ["hud","clock","objective","hint","reticle","nearby"])show(id,on);show("touchControls",on&&matchMedia("(pointer: coarse)").matches);if(!on)show("interact",false)}
function begin(restored=null){
 $("cinemaFade").style.opacity=0;state=restored||newGame();ended=false;phase="play";modal=null;dialogue=null;show("overlay",false);show("intro",false);show("ending",false);show("dialogue",false);closeLook();setCamera(state.place);setPlayUI(true);updateHUD();save();if(state.ending){finish();return}
 if(restored){toast("Notebook restored");return}
 showDialogue("opening", {speaker:"Thomas Mercer · 1:17 a.m.",text:"Eleven years without a word. Then a letter arrives in handwriting you recognize immediately.\nYou have been waiting here for seventeen minutes.",choices:[{id:"continue",label:"Read the letter"}]});
}
function finishIntro(){if(phase!=="intro")return;begin()}
function closeLook(){lookOpen=false;$("lookButton").setAttribute("aria-expanded","false");show("lookList",false)}
function toast(text){clearTimeout(toastTimer);$("toast").textContent=text;show("toast");toastTimer=setTimeout(()=>show("toast",false),2800)}
function focusHotspot(h){if(!world||!h.position)return;const p=world.camera.position,d=h.position.clone().sub(p);if(d.length()<.12)return;yaw=Math.atan2(-d.x,-d.z);pitch=Math.max(-1.05,Math.min(1.05,Math.atan2(d.y,Math.hypot(d.x,d.z))));look()}
function interact(id){if(phase!=="play"||modal||dialogue||transitioning)return;const entry=inspect(state,id);if(entry)showDialogue(id,entry)}
const portraits={thomas:"thomas",eleanor:"eleanor",arthur:"arthur",frank:"frank"};
function portraitFor(id,speaker){
 const person=speaker.toLowerCase();
 if(id==="opening"||person.startsWith("thomas"))return portraits.thomas;
 if(person.startsWith("eleanor"))return portraits.eleanor;
 if(person.startsWith("arthur"))return portraits.arthur;
 if(person==="frank")return portraits.frank;
 if(person==="night clerk")return "clerk";
 return null
}
function showDialogue(id,entry){
 dialogue={id,entry};world?.focusActor(id);keys.clear();show("dialogue");show("interact",false);closeLook();$("speaker").textContent=entry.speaker;const portrait=portraitFor(id,entry.speaker);$("portrait").hidden=!portrait;$("portrait").dataset.person=portrait||"";$("dialogue").classList.toggle("has-portrait",!!portrait);const photograph=id==="photo"||id==="negative";const art=$("evidenceArt");art.hidden=!photograph;art.className=id==="photo"?"cropped-photo":"full-negative";$("dialogue").classList.toggle("has-artifact",photograph);if(photograph){const pic=art.querySelector("img");pic.src="assets/loading-dock.webp";pic.alt=id==="photo"?"Cropped sepia photograph of workers waiting outside a warehouse.":"Uncropped sepia photograph of the same workers and warehouse doorway."}$("dialogueText").textContent=entry.text;$("choices").replaceChildren();
 for(const choice of entry.choices){let b=document.createElement("button");b.textContent=choice.label;b.dataset.choice=choice.id;b.addEventListener("click",()=>onChoice(choice.id));$("choices").append(b)}
 $("choices").firstElementChild?.focus({preventScroll:true});
}
function closeDialogue(){dialogue=null;world?.focusActor(null);show("dialogue",false);if(!world){lookOpen=true;show("lookList");$("lookButton").setAttribute("aria-expanded","true")}else $("viewport").focus?.()}
function onChoice(choice){
 if(!dialogue)return;
 const id=dialogue.id;
 if(id==="opening"){closeDialogue();if(choice==="continue")interact("letter");return}
 if(id==="response"){closeDialogue();return}
 const before=state.place;const result=choose(state,id,choice);if(!result.accepted)return;
 state=result.state;save();updateHUD();closeDialogue();
 if(result.newClues?.length)toast("Notebook updated · "+CLUES[result.newClues.at(-1)].title);
 if(state.ending){finish();return}
 if(before!==state.place){travel(before);return}
 if(result.response)showDialogue("response",{speaker:id==="phone"?"The voice on the line":id==="arthur"?"Arthur Bell":id==="eleanor"?"Eleanor Vale":id==="frank"?"Frank":"Thomas",text:result.response,choices:[{id:"continue",label:"Continue"}]});
}
function travel(from){
 transitioning=true;show("nearby",false);show("interact",false);
 const dinerCrossing=(from==="diner"&&state.place==="street")||(from==="street"&&state.place==="diner");
 if(dinerCrossing&&!reduceMotion)world?.swingEntrance(true);
 const fade=()=>{$("fade").style.opacity=1;setTimeout(()=>{setCamera(state.place,from);updateHUD();world?.swingEntrance(false);$("fade").style.opacity=0;transitioning=false;show("nearby")},reduceMotion?0:460)};
 if(dinerCrossing&&!reduceMotion)setTimeout(fade,250);else fade();
}
function appMenu(kind){
 modal=kind;keys.clear();closeLook();show("overlay");const p=$("panel");p.replaceChildren();
 const add=(tag,text,cls)=>{let e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;p.append(e);return e};
 const close=add("button","×","close");close.setAttribute("aria-label","Close menu");close.onclick=closeMenu;
 function actions(buttons){const container=add("div","","actions");for(const [label,fn] of buttons){const b=document.createElement("button");b.textContent=label;b.onclick=fn;container.append(b)}}
 if(kind==="resume"){show("intro",false);setPlayUI(false);close.hidden=true;add("div","THE HOURS BETWEEN","eyebrow");add("h1","The letter");add("p","Your previous night is still waiting. Pick up where you left off, or return to the beginning.");actions([["Continue saved game",()=>begin(stored)],["Begin a new night",()=>confirmNew()]])}
 else if(kind==="new"){add("h2","Begin again?");add("p","Your current notebook and chapter progress will be replaced.");actions([["Start a new game",()=>{clearSave();state=newGame();modal=null;show("overlay",false);show("ending",false);setPlayUI(false);show("dialogue",false);dialogue=null;phase="intro";ended=false;introStart=performance.now();$("cinemaFade").style.opacity=0;if(world){world.select("diner");world.setActors(state,true);world.introPose(0)}show("intro");if(reduceMotion)finishIntro()}],["Cancel",()=>{if(phase==="resume")appMenu("resume");else closeMenu()}]])}
 else if(kind==="journal"){add("div","THOMAS MERCER","eyebrow");add("h1","Notebook");add("div",state.clues.length+" entries · "+clock(state)+" a.m.","progress");add("p",objective(state));for(const id of state.clues){let sec=add("article","","note"),h=document.createElement("h3"),body=document.createElement("p"),source=document.createElement("small");h.textContent=CLUES[id].title;body.textContent=CLUES[id].body;source.textContent=CLUES[id].source;sec.append(h);if(id==="photo"||id==="negative"){const fig=document.createElement("div");fig.className="notebook-image "+(id==="photo"?"cropped-photo":"full-negative");const img=document.createElement("img");img.src="assets/loading-dock.webp";img.alt=id==="photo"?"Cropped archival photograph, warehouse workers.":"Uncropped archival photograph, warehouse and doorway.";img.loading="lazy";fig.append(img);sec.append(fig)}sec.append(body,source)}actions([["Close notebook",closeMenu]])}
 else{add("div","THE HOURS BETWEEN","eyebrow");add("h1","A moment of quiet.");add("p","Chapter I · The letter. Your progress saves automatically in this browser.");add("h2","Controls");let ul=add("ul");for(const text of ["Drag across the scene or use the arrow keys to look.","WASD to walk; on touchscreens use the directional pad.","Aim and press E, click a nearby object, or choose Look around to interact.","J opens your notebook; Esc closes a conversation or pauses."]){let li=document.createElement("li");li.textContent=text;ul.append(li)}actions([["Resume",closeMenu],["Notebook",()=>appMenu("journal")],["Begin again",confirmNew]]);add("p","An original fictional mystery inspired by the light, stillness and isolation of American urban realism. No reproduced paintings, music, or photographs are used.")}
 close.focus({preventScroll:true});
}
function confirmNew(){appMenu("new")}
function closeMenu(){if(phase==="resume"){appMenu("resume");return}modal=null;show("overlay",false)}
function finish(){
 if(ended)return;ended=true;phase="ending";dialogue=null;setPlayUI(false);show("dialogue",false);closeLook();
 const end=ENDINGS[state.ending];$("endingTitle").textContent=end.title;$("endingText").textContent=end.text;
 if(world){world.select("diner");world.setActors(state,true)}
 introStart=performance.now();show("ending",false);if(reduceMotion||!world)show("ending");
}
$("skipIntro").onclick=finishIntro;$("journal").onclick=()=>appMenu("journal");$("pause").onclick=()=>appMenu("pause");$("endingJournal").onclick=()=>appMenu("journal");$("restart").onclick=confirmNew;
$("sound").onclick=async()=>{const v=await audio.toggle();$("sound").setAttribute("aria-pressed",String(v));$("sound").textContent=v?"Sound on":"Sound off"};
$("closeDialogue").onclick=closeDialogue;
$("lookButton").onclick=()=>{lookOpen=!lookOpen;show("lookList",lookOpen);$("lookButton").setAttribute("aria-expanded",String(lookOpen))};
$("interact").onclick=()=>{if(closest)interact(closest.id)};
const canMove=()=>phase==="play"&&!modal&&!dialogue&&!transitioning;
const keyMap={w:"forward",a:"left",s:"back",d:"right",arrowup:"up",arrowdown:"down",arrowleft:"turnleft",arrowright:"turnright"};
window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(k==="escape"){e.preventDefault();if(modal)closeMenu();else if(dialogue)closeDialogue();else if(lookOpen)closeLook();else if(phase==="play")appMenu("pause");else if(phase==="intro")finishIntro();return}if(k==="j"&&phase==="play"){e.preventDefault();if(modal==="journal")closeMenu();else if(!modal)appMenu("journal");return}if(k==="e"&&canMove()&&closest){e.preventDefault();interact(closest.id);return}if(canMove()&&keyMap[k]&&!(e.target instanceof HTMLButtonElement&&k.startsWith("arrow"))){e.preventDefault();keys.add(keyMap[k])}});
window.addEventListener("keyup",e=>keys.delete(keyMap[e.key.toLowerCase()]));window.addEventListener("blur",()=>{keys.clear();drag=null});document.addEventListener("visibilitychange",()=>{keys.clear();drag=null});
for(const b of document.querySelectorAll("[data-move]")){const k=b.dataset.move;b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(k)});for(const event of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(event,()=>keys.delete(k))}
$("viewport").tabIndex=0;$("viewport").addEventListener("pointerdown",e=>{if(!canMove())return;drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,id:e.pointerId};$("viewport").setPointerCapture(e.pointerId)});
$("viewport").addEventListener("pointermove",e=>{if(!drag||!canMove()||drag.id!==e.pointerId)return;yaw-=(e.clientX-drag.x)*.005;pitch=Math.max(-1.08,Math.min(1.08,pitch-(e.clientY-drag.y)*.005));drag.x=e.clientX;drag.y=e.clientY;look()});
$("viewport").addEventListener("pointerup",e=>{if(!drag)return;const isClick=Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<8;drag=null;if(isClick&&world&&canMove()){const r=$("viewport").getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let best=null,dist=75;for(const h of items()){const p=world.project(h),d=Math.hypot(p.x-x,p.y-y);if(p.visible&&d<dist&&world.camera.position.distanceTo(h.position)<7){best=h;dist=d}}if(best)interact(best.id)}});
$("viewport").addEventListener("pointercancel",()=>drag=null);
function move(dt){
 if(!world||!canMove())return;
 if(keys.has("turnleft"))yaw+=dt*1.6;if(keys.has("turnright"))yaw-=dt*1.6;if(keys.has("up"))pitch=Math.min(1.08,pitch+dt*1.2);if(keys.has("down"))pitch=Math.max(-1.08,pitch-dt*1.2);look();
 let f=Number(keys.has("forward"))-Number(keys.has("back")),r=Number(keys.has("right"))-Number(keys.has("left"));if(!f&&!r)return;
 const n=Math.hypot(f,r),speed=2.25*dt/n,dx=(-Math.sin(yaw)*f+Math.cos(yaw)*r)*speed,dz=(-Math.cos(yaw)*f-Math.sin(yaw)*r)*speed,p=world.camera.position;let moved=false;
 if(allowed(state.place,p.x+dx,p.z)){p.x+=dx;moved=true}if(allowed(state.place,p.x,p.z+dz)){p.z+=dz;moved=true}if(moved&&performance.now()-stepAt>450){audio.step();stepAt=performance.now()}
}
function target(){
 closest=null;if(!world||!canMove()){show("interact",false);return}
 let dist=120;for(const h of items()){const p=world.project(h),d=Math.hypot(p.x-$("viewport").clientWidth/2,p.y-$("viewport").clientHeight/2);if(p.visible&&d<dist&&world.camera.position.distanceTo(h.position)<6){closest=h;dist=d}}
 show("interact",!!closest);if(closest)$("interact").textContent=closest.label+"  ·  E";
}
function animate(now){
 const dt=Math.min(.06,(now-last)/1000);last=now;
 if(phase==="preview"||phase==="loading"){if(world)world.introPose(0)}else if(phase==="intro"){
   const progress=(now-introStart)/10500;if(world)world.introPose(Math.min(1,progress));
   // A brief cinematic blink as the camera reaches Thomas's eye-line,
   // hiding the painted rear-view actor before becoming his perspective.
   const blink=progress<.83?0:progress<.91?(progress-.83)/.08:Math.max(0,1-(progress-.91)/.09);
   $("cinemaFade").style.opacity=reduceMotion?0:Math.min(.95,blink);
   if(progress>.905&&world)world.actors.thomas.visible=false;
   if(progress>=1||reduceMotion)finishIntro();
 }else if(phase==="ending"){
   let p=reduceMotion?1:Math.min(1,(now-introStart)/6500);if(world)world.introPose(1-p);if(p>.75)show("ending");
 }else if(phase==="play"){move(dt);target();if(ringing(state))audio.ring()}
 if(world&&now-renderAt>(modal||dialogue?120:32)){world.render(now);renderAt=now}requestAnimationFrame(animate)
}
function readyToBegin(){
 show("artLoading",false);introStart=performance.now();
 if(new URLSearchParams(location.search).has("preview")&&world){phase="preview";show("intro",false);world.introPose(0);world.setActors(newGame(),true)}
 else if(stored){phase="resume";if(world){world.introPose(0);world.setActors(stored,true)}appMenu("resume")}
 else if(world){phase="intro";world.introPose(0);world.setActors(state,true);show("intro");if(reduceMotion)finishIntro()}
 else{phase="intro";finishIntro()}
}
if(world){phase="loading";show("intro",false);show("artLoading");world.introPose(0);world.setActors(state,true);
 Promise.race([world.artReady,new Promise(resolve=>setTimeout(resolve,6200))]).then(readyToBegin,readyToBegin)
}else readyToBegin();
requestAnimationFrame(animate);
