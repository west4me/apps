import { defaults, validate, webUrl, newWidget, STORAGE_KEY, FONTS, searchUrl } from "./model.mjs?v=1.3.3";
import { conditionFromNws, conditionFromWmo, pickCondition, previewWeather, PREVIEWS, skyTime, weatherIcon } from "./weather-data.mjs?v=1.3.3";
import { createWeatherScene } from "./weather-scene.mjs?v=1.3.3";

const $ = selector => document.querySelector(selector);
const extensionStorage = globalThis.chrome?.storage?.local;
let state;
let draft;
let renderId = 0;
let noticeTimer;
let saving = false;
let draftBase = "";
let selectedWidgetId = null;
let backgroundAnimation = 0;
let pendingMutations = Promise.resolve();
const weatherRequests = new Map();
const widgetHosts = new Map();
let liveWeather = null;
let weatherPreview = null;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function report(error) {
  console.error(error);
  $("#notice").textContent = error.message;
  $("#notice").hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $("#notice").hidden = true; }, 12000);
}
async function load() {
  if (extensionStorage) return (await extensionStorage.get(STORAGE_KEY))[STORAGE_KEY];
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored ? JSON.parse(stored) : undefined;
}
async function store(next) {
  validate(next);
  if (extensionStorage) await extensionStorage.set({ [STORAGE_KEY]: next });
  else localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}
function mutate(change) {
  pendingMutations = pendingMutations.then(async () => {
    const next = structuredClone(state);
    change(next);
    await store(next);
    state = next;
    renderWidgets();
  }).catch(error => {
    report(error);
    renderWidgets();
  });
  return pendingMutations;
}
function setVisibility() {
  $("#widgets").hidden = !state.appearance.visible;
  $("#toggle-widgets").setAttribute("aria-label", state.appearance.visible ? "Hide widgets" : "Show widgets");
}

function svgNode(tag, attrs = {}, text = "") {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (text) node.textContent = text;
  return node;
}

const CLOCK_FONT_CANDIDATES = ["Segoe UI", "Aptos", "Arial", "Arial Black", "Bahnschrift", "Calibri", "Cambria", "Candara", "Century Gothic", "Consolas", "Corbel", "Courier New", "Franklin Gothic Medium", "Georgia", "Impact", "Lucida Console", "Palatino Linotype", "Tahoma", "Times New Roman", "Trebuchet MS", "Verdana"];
function fontCssName(name) { return `"${String(name).replace(/["\\]/g, "")}", sans-serif`; }
function fontIsAvailable(name) {
  const family = String(name).trim();
  return Boolean(family) && document.fonts.check(`16px ${fontCssName(family)}`);
}
function populateClockFonts(selected) {
  const names = CLOCK_FONT_CANDIDATES.filter(fontIsAvailable);
  if (selected && !names.includes(selected)) names.unshift(selected);
  const select = $("#clock-font");
  select.replaceChildren(...names.map(name => { const option = element("option", name); option.value = name; return option; }));
  select.value = selected || names[0] || "Segoe UI";
}
async function scanInstalledClockFonts() {
  const status = $("#clock-font-status");
  try {
    if (typeof globalThis.queryLocalFonts !== "function") throw new Error("Installed-font scanning is unavailable in this Edge context. Enter the font family name manually.");
    const fonts = await globalThis.queryLocalFonts();
    const names = [...new Set(fonts.map(font => font.family).filter(Boolean))].sort((a,b) => a.localeCompare(b));
    const select = $("#clock-font");
    select.replaceChildren(...names.map(name => { const option = element("option", name); option.value = name; return option; }));
    const current = $("#clock-font-custom").value.trim();
    if (current && names.includes(current)) select.value = current;
    status.textContent = `Found ${names.length} installed font families.`;
  } catch (error) { status.textContent = error.message; }
}
const DIGITAL_CLOCKS = new Set(["flip", "splitflap", "digital", "led", "dotmatrix", "nixie", "neon", "terminal"]);
const CREATIVE_CLOCKS = new Set(["world", "word", "text", "tape", "cute", "cat", "dog", "daynight"]);
function timeParts(now = new Date()) {
  const h24 = now.getHours(), h = h24 % 12 || 12;
  return { h24, h, m: now.getMinutes(), s: now.getSeconds(), hh: String(h).padStart(2, "0"), h24s: String(h24).padStart(2, "0"), mm: String(now.getMinutes()).padStart(2, "0"), ss: String(now.getSeconds()).padStart(2, "0"), am: h24 < 12 ? "AM" : "PM" };
}
function numberWords(n) { return ["twelve","one","two","three","four","five","six","seven","eight","nine","ten","eleven"][n % 12]; }
function minuteWords(m) {
  const ones=["","one","two","three","four","five","six","seven","eight","nine"], teens=["ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen"], tens=["","","twenty","thirty","forty","fifty"];
  if (!m) return "o'clock"; if (m < 10) return `oh ${ones[m]}`; if (m < 20) return teens[m-10]; return `${tens[Math.floor(m/10)]}${m%10 ? `-${ones[m%10]}` : ""}`;
}
function renderSpecialClock(host, b) {
  const c=b.clock, face=c.style;
  if (![...DIGITAL_CLOCKS, ...CREATIVE_CLOCKS, "ring"].includes(face)) return false;
  const wrap=element("div", undefined, `special-clock face-${face}`); wrap.style.setProperty("--dial",c.dialColor); wrap.style.setProperty("--ink",c.handColor); wrap.style.setProperty("--accent",c.secondColor); wrap.style.setProperty("--clock-font", fontCssName(c.fontFamily || "Segoe UI")); wrap.style.width=`${c.size}vmin`;
  const main=element("div",undefined,"special-main"), sub=element("div",undefined,"special-sub"); wrap.append(main,sub); host.append(wrap);
  const zones=[["Chicago",0],["New York",1],["London",6],["Tokyo",15]];
  let shown = "";
  const update=()=>{
    if(!wrap.isConnected)return; const now=new Date(),t=timeParts(now);
    // These faces only change once a second, so don't rebuild them on every frame.
    if(shown===`${t.h24}:${t.m}:${t.s}`){backgroundAnimation=requestAnimationFrame(update);return;} shown=`${t.h24}:${t.m}:${t.s}`;
    const colon=t.s%2?" ":":";
    if(face==="world"){ main.innerHTML=`<div class="world-grid">${zones.map(([name,off])=>{const d=new Date(now.getTime()+off*3600000),p=timeParts(d);const angH=((p.h%12)+p.m/60)*30,angM=(p.m+p.s/60)*6,angS=p.s*6;return `<div class="world-item"><div class="world-dial"><i class="wh" style="transform:rotate(${angH}deg)"></i><i class="wm" style="transform:rotate(${angM}deg)"></i><i class="ws" style="transform:rotate(${angS}deg)"></i><b>12</b><b>3</b><b>6</b><b>9</b></div><label><strong>${name}</strong> ${d.toLocaleDateString(undefined,{weekday:"short"})} · ${p.h}:${p.mm} ${p.am}</label></div>`}).join("")}</div>`; }
    else if(face==="word"){const rows=["ITLISASAMPM","ACQUARTERDC","TWENTYFIVEX","HALFSTENFTO","PASTERUNINE","ONESIXTHREE","FOURFIVETWO","EIGHTELEVEN","SEVENTWELVE","TENSEOCLOCK"];main.innerHTML=`<div class="word-grid">${rows.map(r=>`<div>${[...r].map(ch=>`<span>${ch}</span>`).join("")}</div>`).join("")}</div>`;const set=new Set();const light=(row,a,b)=>{for(let i=a;i<=b;i++)set.add(`${row}-${i}`)};light(0,0,1);light(0,3,4);const m=t.m,h=t.h;if(m>=23&&m<=27){light(2,0,5);light(2,6,9);light(4,0,3)}else if(m>=28&&m<=32){light(3,0,3);light(4,0,3)}else if(m<3||m>57){light(9,3,8)};const names={1:[5,4,6],2:[6,7,9],3:[5,6,10],4:[6,0,3],5:[6,4,7],6:[5,3,5],7:[8,0,4],8:[7,0,4],9:[4,7,10],10:[9,0,2],11:[7,5,10],12:[8,5,10]};const hh=m>32?(h%12)+1:h;const z=names[hh>12?1:hh];if(z)light(z[0],z[1],z[2]);main.querySelectorAll("span").forEach((el,i)=>{const row=Math.floor(i/11),col=i%11;if(set.has(`${row}-${col}`))el.classList.add("on")});} else if(face==="text"){const d=now.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"});main.innerHTML=`<div class="text-ref"><small>It's</small><strong>${minuteWords(t.m)} past ${numberWords(t.h)}<i>.</i></strong><em>in the ${t.h24<12?"morning":t.h24<18?"afternoon":"evening"}, on ${d}</em></div>`;}
    else if(face==="tape"){const hourNums=Array.from({length:7},(_,i)=>(t.h+i-3+11)%12+1),mins=Array.from({length:9},(_,i)=>(t.m+i-4+60)%60),secs=Array.from({length:9},(_,i)=>(t.s+i-4+60)%60);main.innerHTML=`<div class="tape-ref"><div><label>HRS</label>${hourNums.map(n=>`<span>${n}</span>`).join("")}</div><div><label>MIN</label>${mins.map(n=>`<span>${n}</span>`).join("")}</div><div><label>SEC</label>${secs.map(n=>`<span>${n}</span>`).join("")}</div><i></i></div>`;}
    else if(face==="cute"){const nums=Array.from({length:12},(_,i)=>{const a=i*30*Math.PI/180;return `<b style="left:${50+Math.sin(a)*39}%;top:${50-Math.cos(a)*39}%">${i||12}</b>`}).join("");main.innerHTML=`<div class="cute-ref"><div class="petal-ring"></div><div class="cute-face">${nums}<i>●</i><i>●</i><em>⌣</em><span class="cute-h" style="transform:rotate(${(t.h%12+t.m/60)*30}deg)"></span><span class="cute-m" style="transform:rotate(${(t.m+t.s/60)*6}deg)"></span><span class="cute-s" style="transform:rotate(${t.s*6}deg)"></span></div></div>`;}else if(face==="cat"||face==="dog"){const nums=Array.from({length:12},(_,i)=>{const a=i*30*Math.PI/180;return `<b style="left:${50+Math.sin(a)*40}%;top:${50-Math.cos(a)*40}%">${i||12}</b>`}).join("");main.innerHTML=`<div class="${face}-ref"><div class="animal-dial">${nums}<i></i><i></i><em>${face==="cat"?"⌣":"●"}</em><span class="ah" style="transform:rotate(${(t.h%12+t.m/60)*30}deg)"></span><span class="am" style="transform:rotate(${(t.m+t.s/60)*6}deg)"></span><span class="as" style="transform:rotate(${t.s*6}deg)"></span></div></div>`;}
    else if(face==="daynight"){const night=t.h24<7||t.h24>=19;main.innerHTML=`<div class="daylight-ref ${night?"night":"day"}"><div class="orb">${night?"☾":"☀"}</div><strong>${t.hh}:${t.mm}:${t.ss}</strong><small>${t.am} · ${now.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"})}</small><div class="hill h1"></div><div class="hill h2"></div></div>`;}
    else if(face==="ring"){const hp=(t.h%12+t.m/60)/12*360,mp=(t.m+t.s/60)/60*360,sp=t.s/60*360;main.innerHTML=`<div class="rings-ref" style="--h:${hp}deg;--m:${mp}deg;--s:${sp}deg"><div class="ring-labels"><b>H</b><b>M</b><b>S</b></div><div class="ring-center"><strong>${t.hh}:${t.mm}</strong><small>${t.ss} · ${t.am} · ${now.toLocaleDateString(undefined,{weekday:"short"}).toUpperCase()} ${now.getDate()}</small></div></div>`;}
    else if(face==="splitflap") {
      const top = `${t.hh}:${t.mm}:${t.ss} ${t.am}`.padEnd(10," ").slice(0,10).split("");
      const bottom = `${now.toLocaleDateString(undefined,{weekday:"short"}).toUpperCase()} ${String(now.getDate()).padStart(2,"0")} ${now.toLocaleDateString(undefined,{month:"short"}).toUpperCase()}`.padEnd(10," ").slice(0,10).split("");
      main.innerHTML = `<div class="split-board">${[top,bottom].map((row,ri)=>`<div class="split-row">${row.map(ch=>`<span class="split-cell ${ri?"amber":""}">${ch||"&nbsp;"}</span>`).join("")}</div>`).join("")}</div>`;
    }
    else if(face==="digital") { main.innerHTML=`<div class="big-type"><strong>${t.hh}:${t.mm}</strong><aside><b>${t.ss}</b><b>${t.am}</b></aside></div>`; sub.textContent=now.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}); }
    else if(face==="led") { main.innerHTML=`<div class="led-ref"><strong>${t.hh}:${t.mm}:${t.ss}</strong><aside>${t.am}</aside></div>`; sub.textContent=`${now.toLocaleDateString(undefined,{weekday:"short"}).toUpperCase()} ${now.getDate()}`; }
    else if(face==="dotmatrix") { main.innerHTML=`<div class="dot-ref">${`${t.hh}:${t.mm}:${t.ss}`.split("").map(ch=>`<span data-char="${ch}">${ch}</span>`).join("")}</div>`; }
    else if(face==="flip") {
      const hourText = t.hh, minuteText = t.mm, secondText = t.ss;
      main.innerHTML = `<div class="flip-board"><div class="flip-card hour-card"><span>${hourText}</span><small>${t.am}</small></div><div class="flip-card minute-card"><span>${minuteText}</span></div>${c.showSeconds?`<div class="flip-card second-card"><span>${secondText}</span></div>`:""}</div>`;
    }
    else if(face==="nixie"){main.innerHTML=`<div class="nixie-ref">${[...t.hh,...t.mm,...t.ss].map((d,i)=>`<span class="tube">${d}</span>${i===1||i===3?`<b>:</b>`:""}`).join("")}</div>`;}else if(face==="neon"){main.innerHTML=`<div class="neon-ref"><strong>${t.hh}:${t.mm}</strong><aside>${t.ss}<br>${t.am}</aside></div>`;sub.textContent=now.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"});}else if(face==="terminal"){main.innerHTML=`<div class="terminal-ref"><small>guest@clockfaces:~$ date +"%I:%M:%S %p"</small><strong>${t.hh}:${t.mm}:${t.ss} ${t.am}</strong><small>${now.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"})}<br>guest@clockfaces:~$</small></div>`;}else { main.innerHTML=`<span class="digit">${t.hh}</span><b>${colon}</b><span class="digit">${t.mm}</span>${c.showSeconds?`<small>${t.ss}</small>`:""}`; }
    sub.textContent=c.showDate?now.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}):"";
    backgroundAnimation=requestAnimationFrame(update);
  }; update(); return true;
}


function renderDiveWatch(host, b) {
  const c = b.clock;
  const wrap = element("div", undefined, "native-clock native-clock-dive dive-watch-ref");
  wrap.style.width = `${c.size}vmin`;
  wrap.style.height = `${c.size}vmin`;
  const svg = svgNode("svg", { viewBox: "0 0 1000 1000", role: "img", "aria-label": "Dive watch showing the current local time" });
  const defs = svgNode("defs");
  const shadow = svgNode("filter", { id:"dive-shadow", x:"-30%", y:"-30%", width:"160%", height:"160%" });
  shadow.append(svgNode("feDropShadow", { dx:6, dy:8, stdDeviation:7, "flood-opacity":.48 }));
  defs.append(shadow); svg.append(defs);
  svg.append(svgNode("circle", { cx:500, cy:500, r:485, fill:"#121316", stroke:"#aab0b8", "stroke-width":20 }));
  svg.append(svgNode("circle", { cx:500, cy:500, r:435, fill:"#0f1114", stroke:"#b7bcc4", "stroke-width":7 }));
  const bezel = svgNode("g", { fill:"#f2f2ef", stroke:"#f2f2ef", "font-family":"Arial, sans-serif", "font-weight":700, "text-anchor":"middle" });
  for (let i=0;i<60;i++) {
    const a=i*6*Math.PI/180, major=i%5===0, x1=500+Math.sin(a)*(major?436:447), y1=500-Math.cos(a)*(major?436:447), x2=500+Math.sin(a)*465, y2=500-Math.cos(a)*465;
    if (i===0) continue;
    bezel.append(svgNode("line", { x1,y1,x2,y2,"stroke-width":major?12:5,"stroke-linecap":"butt" }));
  }
  for (const [minute,label] of [[10,"10"],[20,"20"],[30,"30"],[40,"40"],[50,"50"]]) {
    const a=minute*6*Math.PI/180, x=500+Math.sin(a)*402, y=500-Math.cos(a)*402;
    bezel.append(svgNode("text", { x,y,"font-size":48,"dominant-baseline":"middle", transform:`rotate(${minute*6} ${x} ${y})` }, label));
  }
  bezel.append(svgNode("path", { d:"M500 55 L468 108 L532 108 Z", fill:"#eef4db", stroke:"#aeb4bc", "stroke-width":7 }));
  bezel.append(svgNode("circle", { cx:500,cy:82,r:9,fill:"#eef4db",stroke:"none" }));
  svg.append(bezel);
  const dialTicks=svgNode("g",{stroke:"#d6dbe0","stroke-linecap":"butt"});
  for(let i=0;i<60;i++){const a=i*6*Math.PI/180, major=i%5===0;dialTicks.append(svgNode("line",{x1:500+Math.sin(a)*(major?359:375),y1:500-Math.cos(a)*(major?359:375),x2:500+Math.sin(a)*394,y2:500-Math.cos(a)*394,"stroke-width":major?6:3}));}
  svg.append(dialTicks);
  const markers=svgNode("g");
  for(let i=0;i<12;i++){
    const a=i*30*Math.PI/180,x=500+Math.sin(a)*315,y=500-Math.cos(a)*315;
    if(i===0){markers.append(svgNode("path",{d:`M500 137 L458 209 L542 209 Z`,fill:"#eef4db",stroke:"#aeb4bc","stroke-width":7}));}
    else if(i%3===0){markers.append(svgNode("rect",{x:x-29,y:y-14,width:58,height:28,rx:5,fill:"#eef4db",stroke:"#aeb4bc","stroke-width":6}));}
    else markers.append(svgNode("circle",{cx:x,cy:y,r:27,fill:"#eef4db",stroke:"#aeb4bc","stroke-width":6}));
  }
  svg.append(markers);
  const dateX=755,dateY=500;
  svg.append(svgNode("rect",{x:dateX-46,y:dateY-37,width:92,height:74,rx:7,fill:"#f3f3ef",stroke:"#aeb4bc","stroke-width":7}));
  const dateText=svgNode("text",{x:dateX,y:dateY+4,fill:"#111","text-anchor":"middle","dominant-baseline":"middle","font-family":"Arial, sans-serif","font-size":49,"font-weight":700},"");
  svg.append(dateText);
  svg.append(svgNode("text",{x:500,y:655,fill:"#d8dbe0","text-anchor":"middle","font-family":"Arial, sans-serif","font-size":30,"font-weight":600,"letter-spacing":8},"AUTOMATIC"));
  svg.append(svgNode("text",{x:500,y:700,fill:"#ff681d","text-anchor":"middle","font-family":"Arial, sans-serif","font-size":28,"font-weight":700,"letter-spacing":7},"300 m"));
  const hands=svgNode("g",{filter:"url(#dive-shadow)"});
  const hour=svgNode("path",{d:"M485 520 L424 435 L366 342 L405 360 L472 415 L515 480 L485 520 Z",fill:"#eef4db",stroke:"#aeb4bc","stroke-width":8});
  const minute=svgNode("path",{d:"M485 525 L472 470 L478 246 L500 188 L522 246 L528 470 L515 525 Z",fill:"#eef4db",stroke:"#aeb4bc","stroke-width":8});
  const second=svgNode("g");
  second.append(svgNode("line",{x1:500,y1:570,x2:500,y2:145,stroke:"#ff681d","stroke-width":7}));
  second.append(svgNode("circle",{cx:500,cy:320,r:25,fill:"#eef4db",stroke:"#ff681d","stroke-width":7}));
  hands.append(hour,minute,second); svg.append(hands);
  svg.append(svgNode("circle",{cx:500,cy:500,r:20,fill:"#ff681d"}));
  wrap.append(svg); host.append(wrap);
  const update=()=>{
    if(!wrap.isConnected)return;
    const now=new Date(),ms=c.motion==="smooth"?now.getMilliseconds()/1000:0,sec=now.getSeconds()+ms,min=now.getMinutes()+sec/60,hr=now.getHours()%12+min/60;
    hour.setAttribute("transform",`rotate(${hr*30} 500 500)`); minute.setAttribute("transform",`rotate(${min*6} 500 500)`); second.setAttribute("transform",`rotate(${sec*6} 500 500)`); dateText.textContent=String(now.getDate());
    backgroundAnimation=requestAnimationFrame(update);
  }; update();
}




function renderModernClock(host,b){
  const c=b.clock,wrap=element("div",undefined,"native-clock modern-ref");wrap.style.width=`${c.size}vmin`;wrap.style.height=`${c.size}vmin`;
  const svg=svgNode("svg",{viewBox:"0 0 1000 1000",role:"img","aria-label":"Modern analog clock"});
  const defs=svgNode("defs");const filter=svgNode("filter",{id:"modern-shadow",x:"-25%",y:"-25%",width:"150%",height:"150%"});filter.append(svgNode("feDropShadow",{dx:5,dy:7,stdDeviation:5,"flood-opacity":.22}));defs.append(filter);svg.append(defs);
  svg.append(svgNode("circle",{cx:500,cy:500,r:470,fill:c.dialColor||"#f8f7f2"}));
  const marks=svgNode("g",{stroke:c.markColor||"#202024","stroke-linecap":"round"});
  for(let i=0;i<60;i++){const a=i*6*Math.PI/180,major=i%5===0;marks.append(svgNode("line",{x1:500+Math.sin(a)*(major?418:438),y1:500-Math.cos(a)*(major?418:438),x2:500+Math.sin(a)*452,y2:500-Math.cos(a)*452,"stroke-width":major?6:3}));}svg.append(marks);
  if(c.numerals!=="quarters"){
    const nums=svgNode("g",{fill:c.markColor||"#202024","text-anchor":"middle","dominant-baseline":"middle","font-family":c.fontFamily || "Segoe UI","font-size":62,"font-weight":300});
    for(let i=0;i<12;i++){const a=i*30*Math.PI/180;nums.append(svgNode("text",{x:500+Math.sin(a)*345,y:500-Math.cos(a)*345},String(i||12)));}svg.append(nums);
  }
  const handAttrs=c.handShadow?{filter:"url(#modern-shadow)"}:{};const hands=svgNode("g",handAttrs);
  const hour=svgNode("rect",{x:488,y:285,width:24,height:235,rx:11,fill:c.handColor||"#171719"});
  const minute=svgNode("rect",{x:491,y:165,width:18,height:360,rx:9,fill:c.handColor||"#171719"});
  const second=svgNode("line",{x1:500,y1:570,x2:500,y2:120,stroke:c.secondColor||"#f3b000","stroke-width":6,"stroke-linecap":"round",opacity:c.showSeconds?1:0});hands.append(hour,minute,second);svg.append(hands);svg.append(svgNode("circle",{cx:500,cy:500,r:17,fill:c.secondColor||"#f3b000"}));
  const date=svgNode("text",{x:500,y:665,fill:c.markColor||"#202024","text-anchor":"middle","font-family":c.fontFamily || "Segoe UI","font-size":28,"letter-spacing":5,opacity:c.showDate?1:0},"");svg.append(date);wrap.append(svg);host.append(wrap);
  const update=()=>{if(!wrap.isConnected)return;const now=new Date(),fraction=c.motion==="smooth"?now.getMilliseconds()/1000:0,sec=now.getSeconds()+fraction,min=now.getMinutes()+sec/60,hr=now.getHours()%12+min/60;hour.setAttribute("transform",`rotate(${hr*30} 500 500)`);minute.setAttribute("transform",`rotate(${min*6} 500 500)`);second.setAttribute("transform",`rotate(${sec*6} 500 500)`);if(c.showDate)date.textContent=`${now.toLocaleDateString(undefined,{weekday:"short"}).toUpperCase()} ${now.getDate()}`;backgroundAnimation=requestAnimationFrame(update)};update();
}

function renderPilotWatch(host,b){
 const c=b.clock,wrap=element("div",undefined,"native-clock pilot-ref");wrap.style.width=`${c.size}vmin`;wrap.style.height=`${c.size}vmin`;const svg=svgNode("svg",{viewBox:"0 0 1000 1000",role:"img","aria-label":"Pilot watch"});
 svg.append(svgNode("circle",{cx:500,cy:500,r:482,fill:"#121315",stroke:"#aeb3ba","stroke-width":20}));
 const ticks=svgNode("g",{stroke:"#f3f1e9"});for(let i=0;i<60;i++){const a=i*6*Math.PI/180,maj=i%5===0;ticks.append(svgNode("line",{x1:500+Math.sin(a)*(maj?420:445),y1:500-Math.cos(a)*(maj?420:445),x2:500+Math.sin(a)*465,y2:500-Math.cos(a)*465,"stroke-width":maj?13:5}));}svg.append(ticks);
 svg.append(svgNode("path",{d:"M500 55 L458 132 L542 132 Z",fill:"#f3f1e9"}));
 const nums=svgNode("g",{fill:"#f3f1e9","text-anchor":"middle","dominant-baseline":"middle","font-family":"Arial,sans-serif","font-size":78,"font-weight":700});for(let i=1;i<12;i++){const a=i*30*Math.PI/180;nums.append(svgNode("text",{x:500+Math.sin(a)*330,y:500-Math.cos(a)*330},String(i)));}svg.append(nums);
 const hour=svgNode("path",{d:"M487 522 L456 472 L350 330 L405 360 L500 456 L513 522 Z",fill:"#f5edcf",stroke:"#17264b","stroke-width":9});const minute=svgNode("path",{d:"M487 530 L468 470 L478 188 L500 145 L522 188 L532 470 L513 530 Z",fill:"#f5edcf",stroke:"#17264b","stroke-width":9});const second=svgNode("line",{x1:500,y1:555,x2:500,y2:120,stroke:"#f5f3ea","stroke-width":5});svg.append(hour,minute,second,svgNode("circle",{cx:500,cy:500,r:18,fill:"#dce4ef"}));wrap.append(svg);host.append(wrap);
 const update=()=>{if(!wrap.isConnected)return;const n=new Date(),q=n.getSeconds()+n.getMilliseconds()/1000,m=n.getMinutes()+q/60,h=n.getHours()%12+m/60;hour.setAttribute("transform",`rotate(${h*30} 500 500)`);minute.setAttribute("transform",`rotate(${m*6} 500 500)`);second.setAttribute("transform",`rotate(${q*6} 500 500)`);backgroundAnimation=requestAnimationFrame(update)};update();
}
function renderChronograph(host,b){
 const c=b.clock,wrap=element("div",undefined,"native-clock chrono-ref");wrap.style.width=`${c.size}vmin`;wrap.style.height=`${c.size}vmin`;const svg=svgNode("svg",{viewBox:"0 0 1000 1000",role:"img","aria-label":"Chronograph"});svg.append(svgNode("circle",{cx:500,cy:500,r:480,fill:"#f6f3eb",stroke:"#b7bcc4","stroke-width":19}));
 const ticks=svgNode("g",{stroke:"#17181b"});for(let i=0;i<120;i++){const a=i*3*Math.PI/180,maj=i%10===0;ticks.append(svgNode("line",{x1:500+Math.sin(a)*(maj?420:450),y1:500-Math.cos(a)*(maj?420:450),x2:500+Math.sin(a)*469,y2:500-Math.cos(a)*469,"stroke-width":maj?14:3}));}svg.append(ticks);
 for(const [x,y,title,marks] of [[315,520,"60",["45","15","30"]],[685,520,"30",["20","10",""]],[500,700,"60",["18","6","12"]]]){svg.append(svgNode("circle",{cx:x,cy:y,r:88,fill:"#17181b",stroke:"#67686b","stroke-width":5}));svg.append(svgNode("text",{x,y:y-42,fill:"#eee","text-anchor":"middle","font-size":24,"font-weight":700},title));for(let i=0;i<30;i++){const a=i*12*Math.PI/180;svg.append(svgNode("line",{x1:x+Math.sin(a)*72,y1:y-Math.cos(a)*72,x2:x+Math.sin(a)*82,y2:y-Math.cos(a)*82,stroke:"#eee","stroke-width":2}));}}
 const hour=svgNode("path",{d:"M485 520 L470 465 L480 290 L500 250 L520 290 L530 465 L515 520 Z",fill:"#16171a"});const minute=svgNode("path",{d:"M487 530 L475 470 L483 145 L500 110 L517 145 L525 470 L513 530 Z",fill:"#16171a"});const second=svgNode("line",{x1:500,y1:565,x2:500,y2:100,stroke:"#df3028","stroke-width":5});svg.append(hour,minute,second,svgNode("circle",{cx:500,cy:500,r:16,fill:"#df3028"}));wrap.append(svg);host.append(wrap);const u=()=>{if(!wrap.isConnected)return;const n=new Date(),q=n.getSeconds()+n.getMilliseconds()/1000,m=n.getMinutes()+q/60,h=n.getHours()%12+m/60;hour.setAttribute("transform",`rotate(${h*30} 500 500)`);minute.setAttribute("transform",`rotate(${m*6} 500 500)`);second.setAttribute("transform",`rotate(${q*6} 500 500)`);backgroundAnimation=requestAnimationFrame(u)};u();
}

function renderSpinningClock(host, b) {
  const c=b.clock,wrap=element("div",undefined,"native-clock spinning-ref");wrap.style.width=`${c.size}vmin`;wrap.style.height=`${c.size}vmin`;
  const svg=svgNode("svg",{viewBox:"0 0 1000 1000",role:"img","aria-label":"Spinning clock showing current time"});
  svg.append(svgNode("circle",{cx:500,cy:500,r:470,fill:"#252830"}));
  const dial=svgNode("g");dial.append(svgNode("circle",{cx:500,cy:500,r:365,fill:"#f5f0e4"}));
  for(let i=0;i<60;i++){const a=i*6*Math.PI/180;dial.append(svgNode("line",{x1:500+Math.sin(a)*(i%5?420:400),y1:500-Math.cos(a)*(i%5?420:400),x2:500+Math.sin(a)*450,y2:500-Math.cos(a)*450,stroke:"#f5f0e4","stroke-width":i%5?3:12}));if(i%5===0){const x=500+Math.sin(a)*410,y=500-Math.cos(a)*410;dial.append(svgNode("text",{x,y,fill:"#f5f0e4","text-anchor":"middle","dominant-baseline":"middle","font-size":34,transform:`rotate(${i*6} ${x} ${y})`},String(i).padStart(2,"0")));}}
  for(let i=0;i<12;i++){const a=i*30*Math.PI/180,x=500+Math.sin(a)*285,y=500-Math.cos(a)*285;dial.append(svgNode("text",{x,y,fill:"#202128","text-anchor":"middle","dominant-baseline":"middle","font-family":"Georgia,serif","font-size":72,transform:`rotate(${i*30} ${x} ${y})`},String(i||12)));}
  const date=svgNode("text",{x:500,y:690,fill:"#555","text-anchor":"middle","font-family":"Georgia,serif","font-size":31,"letter-spacing":7},"");dial.append(date);svg.append(dial);
  svg.append(svgNode("path",{d:"M500 20 L476 82 L524 82 Z",fill:"#ef4d32"}));
  const hour=svgNode("path",{d:"M490 515 L475 475 L480 260 L500 220 L520 260 L525 475 L510 515 Z",fill:"#202128"});
  const minute=svgNode("path",{d:"M490 525 L482 470 L487 145 L500 112 L513 145 L518 470 L510 525 Z",fill:"#202128"});
  svg.append(hour,minute,svgNode("circle",{cx:500,cy:500,r:15,fill:"#ef4d32"}));wrap.append(svg);host.append(wrap);
  const update=()=>{if(!wrap.isConnected)return;const now=new Date(),sec=now.getSeconds()+now.getMilliseconds()/1000,min=now.getMinutes()+sec/60,hr=now.getHours()%12+min/60;dial.setAttribute("transform",`rotate(${-sec*6} 500 500)`);hour.setAttribute("transform",`rotate(${hr*30} 500 500)`);minute.setAttribute("transform",`rotate(${min*6} 500 500)`);date.textContent=`${now.toLocaleDateString(undefined,{weekday:"short"}).toUpperCase()} ${now.getDate()}`;backgroundAnimation=requestAnimationFrame(update)};update();
}

function renderBuiltInClock(host, b) {
  const c = b.clock;
  if (c.style === "modern") { renderModernClock(host, b); return; }
  if (c.style === "dive") { renderDiveWatch(host, b); return; }
  if (c.style === "pilot") { renderPilotWatch(host, b); return; }
  if (c.style === "chronograph") { renderChronograph(host, b); return; }
  if (c.style === "spinning") { renderSpinningClock(host, b); return; }
  if (renderSpecialClock(host, b)) return;
  const wrap = element("div", undefined, `native-clock native-clock-${c.style}`);
  wrap.style.width = `${c.size}vmin`;
  wrap.style.height = `${c.size}vmin`;
  const svg = svgNode("svg", { viewBox: "0 0 1000 1000", role: "img", "aria-label": "Analog clock showing the current local time" });
  const supplied = {
    classic:{dial:"#f6f3e9",rim:"#30333a",mark:"#202124",hand:"#1d1d1f",second:"#e33126"},
    wall:{dial:"#ffffff",rim:"#171717",mark:"#080808",hand:"#050505",second:"#e3261b"},
    modern:{dial:"#f8f7f2",rim:"#f8f7f2",mark:"#202024",hand:"#171719",second:"#f3b000"},
    minimal:{dial:"#fbfaf7",rim:"#fbfaf7",mark:"#111113",hand:"#111113",second:"#ff5b22"},
    wooden:{dial:"#c8a174",rim:"#c8a174",mark:"#201b18",hand:"#201b18",second:"#d2a632"},
    shadow:{dial:"#f8f5ef",rim:"#f8f5ef",mark:"#202125",hand:"#202125",second:"#ef552c"},
    roman:{dial:"#f4ead3",rim:"#b58c3e",mark:"#172031",hand:"#172031",second:"#a32827"},
    "24hour":{dial:"#27395f",rim:"#27395f",mark:"#f2f0e9",hand:"#1d2029",second:"#ff762b"},
    station:{dial:"#ffffff",rim:"#969ba2",mark:"#080808",hand:"#050505",second:"#ff5b21"},
    dive:{dial:"#101215",rim:"#abb0b8",mark:"#edf4df",hand:"#eef5dd",second:"#ff5b16"},
    pilot:{dial:"#121315",rim:"#a8adb5",mark:"#f2f0e8",hand:"#f4ecd0",second:"#f2f0e8"},
    chronograph:{dial:"#f6f3eb",rim:"#b9bdc4",mark:"#18191d",hand:"#191a1e",second:"#df3028"},
    pocket:{dial:"#f5e9c8",rim:"#c99d3d",mark:"#2b231a",hand:"#1b337b",second:"#1b337b"},
    pendulum:{dial:"#f5edda",rim:"#b58a2f",mark:"#282116",hand:"#242019",second:"#a52922"},
    alarm:{dial:"#f8f0df",rim:"#e34132",mark:"#181818",hand:"#171717",second:"#d52b22"},
    gear:{dial:"#15110e",rim:"#e9dcaf",mark:"#e9dcaf",hand:"#c99d38",second:"#c76b36"},
    spinning:{dial:"#f5f0e4",rim:"#252830",mark:"#202128",hand:"#202128",second:"#ef4d32"}
  }[c.style];
  const face = supplied || {dial:c.dialColor,rim:c.rimColor,mark:c.markColor,hand:c.handColor,second:c.secondColor};
  const defs = svgNode("defs");
  const filter = svgNode("filter", { id: "clock-hand-shadow", x: "-20%", y: "-20%", width: "140%", height: "140%" });
  filter.append(svgNode("feDropShadow", { dx: "4", dy: "6", stdDeviation: "5", "flood-opacity": ".35" }));
  defs.append(filter); svg.append(defs);
  svg.append(svgNode("circle", { cx: 500, cy: 500, r: 475, fill: face.dial, stroke: face.rim, "stroke-width": c.rimWidth * 4 }));
  if (c.style === "dive") {
    svg.append(svgNode("circle",{cx:500,cy:500,r:445,fill:"none",stroke:"#c7ccd3","stroke-width":8}));
    for(let i=0;i<12;i++){const a=i*30*Math.PI/180, x=500+Math.sin(a)*350,y=500-Math.cos(a)*350;if(i===0)svg.append(svgNode("path",{d:"M500 120 L460 190 L540 190 Z",fill:"#edf4df",stroke:"#aab0b8","stroke-width":6}));else svg.append(svgNode(i%3===0?"rect":"circle",i%3===0?{x:x-26,y:y-13,width:52,height:26,rx:5,fill:"#edf4df",stroke:"#aab0b8","stroke-width":5}:{cx:x,cy:y,r:25,fill:"#edf4df",stroke:"#aab0b8","stroke-width":5}));}
    svg.append(svgNode("rect",{x:735,y:465,width:82,height:70,rx:7,fill:"#f2f2ed",stroke:"#abb0b8","stroke-width":7}));
  }
  if (c.style === "pilot") svg.append(svgNode("path",{d:"M500 92 L458 165 L542 165 Z",fill:"#f2f0e8"}));
  if (c.style === "pocket") { svg.append(svgNode("circle",{cx:500,cy:23,r:54,fill:"none",stroke:"#c99d3d","stroke-width":24})); svg.append(svgNode("rect",{x:472,y:68,width:56,height:55,rx:12,fill:"#d6ad51"})); }
  if (c.style === "pendulum") { svg.setAttribute("viewBox","0 0 1000 1450"); wrap.style.height=`${c.size*1.45}vmin`; svg.append(svgNode("rect",{x:230,y:420,width:540,height:960,rx:90,fill:"#613b24",stroke:"#3b2115","stroke-width":18})); svg.append(svgNode("rect",{x:310,y:930,width:380,height:400,rx:25,fill:"#24150e",stroke:"#d5a84b","stroke-width":12})); svg.append(svgNode("line",{x1:500,y1:935,x2:535,y2:1190,stroke:"#d5a84b","stroke-width":12})); svg.append(svgNode("circle",{cx:535,cy:1230,r:55,fill:"#d5a84b",stroke:"#805a20","stroke-width":8})); }
  if (c.style === "alarm") { svg.append(svgNode("path",{d:"M180 210 Q260 80 355 160 L245 280 Z",fill:"#cfd2d6"})); svg.append(svgNode("path",{d:"M820 210 Q740 80 645 160 L755 280 Z",fill:"#cfd2d6"})); svg.append(svgNode("path",{d:"M390 150 Q500 15 610 150",fill:"none",stroke:"#a6abb2","stroke-width":22})); svg.append(svgNode("line",{x1:300,y1:845,x2:250,y2:945,stroke:"#a6abb2","stroke-width":18})); svg.append(svgNode("line",{x1:700,y1:845,x2:750,y2:945,stroke:"#a6abb2","stroke-width":18})); }
  if (c.style === "gear") {
    const gears=[[500,480,165,"#c99d38"],[255,555,105,"#c86a38"],[705,275,85,"#c86a38"],[700,690,75,"#aeb6c2"],[385,780,80,"#c99d38"],[585,130,85,"#aeb6c2"]];
    for(const [x,y,r,col] of gears){const g=svgNode("g",{stroke:col,fill:"none","stroke-width":20});g.append(svgNode("circle",{cx:x,cy:y,r}));for(let i=0;i<12;i++){const a=i*Math.PI/6;g.append(svgNode("line",{x1:x+Math.sin(a)*(r-12),y1:y-Math.cos(a)*(r-12),x2:x+Math.sin(a)*(r+24),y2:y-Math.cos(a)*(r+24)}));}svg.append(g);}
  }

  if (c.style === "24hour") {
    svg.insertBefore(svgNode("path", { d:"M500 500 L925 630 A475 475 0 0 1 50 690 Z", fill:"#f4f1e8" }), svg.lastChild.nextSibling);
    svg.append(svgNode("text",{x:500,y:285,fill:"#f0efe8","text-anchor":"middle","font-size":64},"☾"));
    svg.append(svgNode("text",{x:520,y:760,fill:"#f3a51c","text-anchor":"middle","font-size":70},"☀"));
  }
  if (["wooden","pendulum","gear","pocket"].includes(c.style)) svg.classList.add("warm-face");
  if (["dive","pilot","chronograph"].includes(c.style)) svg.classList.add("watch-face");
  if (c.style === "pilot") svg.append(svgNode("path", { d:"M500 45 L470 100 L530 100 Z", fill:c.markColor }));
  if (c.style === "dive") for(let i=0;i<12;i++){const a=i*30*Math.PI/180;svg.append(svgNode("circle",{cx:500+Math.sin(a)*410,cy:500-Math.cos(a)*410,r:i===0?18:11,fill:c.secondColor}));}
  if (c.style === "gear") for(let i=0;i<6;i++) svg.append(svgNode("circle",{cx:310+(i%3)*190,cy:350+Math.floor(i/3)*280,r:70,fill:"none",stroke:i%2?face.rim:face.second,"stroke-width":14,opacity:.45,"stroke-dasharray":"12 8"}));
  if (c.style === "chronograph") for(const [x,y,label] of [[300,510,"60"],[700,510,"30"],[500,700,"12"]]) {svg.append(svgNode("circle",{cx:x,cy:y,r:82,fill:"#17181b",stroke:"#555","stroke-width":5}));svg.append(svgNode("text",{x,y:y-35,fill:"#f4f4f0","text-anchor":"middle","font-size":24},label));}
  const markings = svgNode("g", { stroke: face.mark, "stroke-linecap": "butt" });
  for (let i = 0; i < 60; i++) {
    const major = i % 5 === 0;
    if (c.style === "minimal" && ![0,15,30,45].includes(i)) continue;
    if (c.style === "wooden" && !major) continue;
    const angle = i * 6 * Math.PI / 180;
    let outer = 442, inner = major ? 390 : 423, sw = major ? 15 : 4;
    if (c.style === "modern") { inner = major ? 410 : 428; sw = major ? 5 : 3; }
    if (c.style === "minimal") { inner = 405; sw = 18; }
    if (c.style === "wooden") { inner = 392; sw = i%15===0 ? 19 : 10; }
    if (c.style === "shadow") { inner = i%15===0 ? 385 : 402; sw = i%15===0 ? 25 : 18; }
    if (c.style === "station") { inner = major ? 370 : 418; sw = major ? 27 : 8; }
    if (c.style === "roman") { inner = major ? 398 : 415; sw = major ? 6 : 3; }
    if (c.style === "24hour") { inner = major ? 394 : 420; sw = major ? 12 : 4; }
    markings.append(svgNode("line", { x1: 500 + Math.sin(angle) * inner, y1: 500 - Math.cos(angle) * inner, x2: 500 + Math.sin(angle) * outer, y2: 500 - Math.cos(angle) * outer, "stroke-width": sw }));
  }
  svg.append(markings);
  if (c.style === "wooden") {
    const grain = svgNode("g", { fill:"none", stroke:"#8e6848", "stroke-width":4, opacity:.36 });
    for(let y=105;y<900;y+=38) grain.append(svgNode("path",{d:`M55 ${y} C230 ${y-34} 335 ${y+28} 505 ${y-6} S790 ${y-28} 945 ${y+4}`}));
    for(let r=18;r<54;r+=9) grain.append(svgNode("ellipse",{cx:250,cy:730,rx:r*1.3,ry:r*.65}));
    svg.insertBefore(grain, markings);
  }
  const romans = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  const faceNumerals = ["roman","pocket","pendulum"].includes(c.style) ? "roman" : ["minimal","wooden","shadow","spinning","dive","gear"].includes(c.style) ? "none" : c.style === "24hour" ? "24hour" : c.numerals;
  if (faceNumerals !== "none") {
    const nums = svgNode("g", { fill: face.mark, "text-anchor": "middle", "dominant-baseline": "middle", "font-family": c.style === "roman" ? "Georgia, serif" : "Arial, Segoe UI, sans-serif", "font-size": c.style === "wall" ? 84 : c.style === "roman" ? 82 : c.style === "24hour" ? 54 : c.style === "station" ? 63 : 66, "font-weight": ["wall","station","24hour"].includes(c.style) ? 700 : 400 });
    for (let i = 0; i < 12; i++) {
      if (c.numerals === "quarters" && ![0, 3, 6, 9].includes(i)) continue;
      const a = i * 30 * Math.PI / 180, radius = c.style === "roman" ? 342 : c.style === "24hour" ? 350 : c.style === "station" ? 320 : 330;
      const label = faceNumerals === "roman" ? romans[i] : faceNumerals === "24hour" ? String(i ? i*2 : 24) : String(i || 12);
      nums.append(svgNode("text", { x: 500 + Math.sin(a) * radius, y: 500 - Math.cos(a) * radius }, label));
    }
    svg.append(nums);
  }
  const date = svgNode("text", { x: 500, y: 665, fill: face.mark, "text-anchor": "middle", "font-family": c.style === "roman" ? "Georgia, serif" : "Segoe UI, Arial, sans-serif", "font-size": 34, "letter-spacing": c.style === "roman" ? 7 : 5, opacity: c.showDate ? 1 : 0 });
  svg.append(date);
  const useShadow = c.style === "shadow" || (c.handShadow && !["minimal","modern","wooden","roman","24hour","station"].includes(c.style));
  const hands = svgNode("g", useShadow ? { filter: "url(#clock-hand-shadow)" } : {});
  const hour = svgNode("line", { x1: 500, y1: 535, x2: 500, y2: c.style === "minimal" ? 275 : 255, stroke: face.hand, "stroke-width": ["station","shadow"].includes(c.style) ? 38 : c.style === "minimal" ? 34 : 28, "stroke-linecap": "round" });
  const minute = svgNode("line", { x1: 500, y1: 550, x2: 500, y2: 130, stroke: face.hand, "stroke-width": ["station","shadow"].includes(c.style) ? 31 : c.style === "minimal" ? 27 : 20, "stroke-linecap": "round" });
  const second = svgNode("line", { x1: 500, y1: c.style === "station" ? 555 : 625, x2: 500, y2: 95, stroke: face.second, "stroke-width": c.style === "classic" ? 7 : 6, "stroke-linecap": "round", opacity: c.showSeconds ? 1 : 0 });
  hands.append(hour, minute, second); svg.append(hands);
  svg.append(svgNode("circle", { cx: 500, cy: 500, r: c.style === "24hour" ? 17 : 19, fill: c.style === "24hour" ? face.dial : face.second, stroke: c.style === "24hour" ? "#f2f0e9" : "none", "stroke-width": c.style === "24hour" ? 8 : 0 }));
  wrap.append(svg); host.append(wrap);
  const update = () => {
    if (!wrap.isConnected) return;
    const now = new Date();
    const fraction = c.motion === "smooth" ? now.getMilliseconds() / 1000 : 0;
    const seconds = now.getSeconds() + fraction;
    const minutes = now.getMinutes() + seconds / 60;
    const hours = (now.getHours() % 12) + minutes / 60;
    hour.setAttribute("transform", `rotate(${c.style === "24hour" ? (now.getHours()+minutes/60)*15 : hours*30} 500 500)`);
    minute.setAttribute("transform", `rotate(${minutes * 6} 500 500)`);
    second.setAttribute("transform", `rotate(${seconds * 6} 500 500)`);
    if (c.showDate) date.textContent = `${now.toLocaleDateString(undefined,{weekday:"short"}).toUpperCase()}  ${now.getDate()}`;
    backgroundAnimation = requestAnimationFrame(update);
  };
  update();
}

function renderBackground() {
  const host = $("#background");
  const clockHost = $("#clock-layer");
  cancelAnimationFrame(backgroundAnimation);
  host.replaceChildren();
  clockHost.replaceChildren();
  const b = state.background;
  host.style.background = b.type === "gradient" ? `linear-gradient(135deg, ${b.color}, ${b.color2})` : b.color;
  host.style.backgroundSize = b.fit;
  $("#shade").style.opacity = b.dim / 100;
  if (b.type === "clock") {
    renderBuiltInClock(clockHost, b);
  } else if (b.type === "webpage") {
    const frame = document.createElement("iframe");
    frame.title = "Website background";
    frame.tabIndex = -1;
    // Parent CSS cannot hide scrollbars inside a cross-origin document.
    frame.setAttribute("scrolling", "no");
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
    frame.referrerPolicy = "no-referrer";
    frame.src = webUrl(b.url);
    frame.addEventListener("error", () => report(new Error("The background could not load. Check its URL or use another site in Settings.")));
    host.append(frame);
  } else if (b.type === "image") {
    const src = b.imageData || webUrl(b.url);
    const image = new Image();
    image.onerror = () => report(new Error("The background image could not load. Check the URL or upload another image."));
    image.src = src;
    host.style.backgroundImage = `url(${JSON.stringify(src)})`;
  }
}
function applyAppearance() {
  document.documentElement.style.setProperty("--text", state.appearance.color);
  document.documentElement.style.setProperty("--shadow", state.appearance.shadow ? "0 1px 5px #000b" : "none");
  $("#widgets").style.fontFamily = FONTS[state.appearance.font];
  setVisibility();
}
function workspaceRect() {
  // Widget coordinates always belong to the full new-tab viewport. The Settings
  // drawer is an overlay and must never change the coordinate system, otherwise
  // right-aligned widgets shift when the drawer closes.
  return { left: 0, top: 0, width: innerWidth, height: innerHeight };
}
function position(host, widget) {
  const area = workspaceRect();
  const width = host.offsetWidth;
  const height = host.offsetHeight;
  const edge = 8;
  const topEdge = 36;
  const desiredX = area.left + area.width * widget.x / 100;
  const desiredY = area.top + area.height * widget.y / 100;
  const x = Math.max(area.left + edge, Math.min(desiredX - width / 2, area.left + area.width - width - edge));
  const y = Math.max(area.top + topEdge, Math.min(desiredY - height / 2, area.top + area.height - height - edge));
  host.style.left = `${x}px`;
  host.style.top = `${y}px`;
}
function positionAll() {
  for (const w of state.widgets) {
    const host = widgetHosts.get(w.id);
    if (host) position(host, w);
  }
}
const resizeObserver = new ResizeObserver(positionAll);
function renderWidgets() {
  renderId++;
  resizeObserver.disconnect();
  widgetHosts.clear();
  const root = $("#widgets");
  root.replaceChildren();
  for (const w of state.widgets) {
    const host = element("section", undefined, `widget widget-${w.type}`);
    host.style.fontSize = `${w.size}px`;
    host.dataset.widgetId = w.id;
    host.setAttribute("aria-label", w.title || w.type);
    if (w.title) host.append(element("h2", w.title));
    const content = element("div");
    host.append(content);
    root.append(host);
    widgetHosts.set(w.id, host);
    if (w.type === "links") renderLinks(content, w);
    if (w.type === "weather") void renderWeather(content, w, renderId);
    if (w.type === "clock" || w.type === "greeting") updateClock(content, w);
    if (w.type === "text") content.append(element("div", w.text || "Add your own words in Settings.", "custom-text"));
    if (w.type === "todo") renderTodo(content, w);
    if (w.type === "search") renderSearch(content, w);
    resizeObserver.observe(host);
  }
  applyAppearance();
  positionAll();
  updateWeatherScene();
}
function renderLinks(host, w) {
  host.className = "quick-links";
  host.style.gridTemplateColumns = `repeat(${w.columns}, minmax(0, auto))`;
  for (const link of w.links) {
    const node = element(link.url ? "a" : "button", link.label || "Unnamed link");
    if (link.url) {
      node.href = webUrl(link.url);
      if (state.appearance.newTab) node.target = "_blank";
      node.rel = "noopener noreferrer";
    } else {
      node.type = "button";
      node.title = "Set this link's destination in Settings";
      node.addEventListener("click", () => openSettings(w.id));
    }
    host.append(node);
  }
  if (!w.links.length) {
    const button = element("button", "Add quick links");
    button.addEventListener("click", () => openSettings(w.id));
    host.append(button);
  }
}
function updateClock(host, w) {
  const now = new Date();
  host.replaceChildren();
  if (w.type === "greeting") {
    const hour = now.getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    host.append(element("div", `${greeting}${w.name ? `, ${w.name}` : ""}.`));
  } else {
    host.append(element("div", now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", ...(w.seconds ? { second: "2-digit" } : {}), hour12: w.hour12 }), "clock-time"));
    if (w.showDate) host.append(element("div", now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" }), "clock-date"));
  }
}

// ---- Weather scene ----
/** Shapes that rain can splash on and snow can settle on: the built-in clocks. */
function weatherSurfaces() {
  const dial = $("#clock-layer .modern-ref svg");
  if (dial) {
    const box = dial.getBoundingClientRect();
    return [{ type: "circle", x: box.left + box.width / 2, y: box.top + box.height / 2, r: box.width * 0.47 }];
  }
  return [...document.querySelectorAll("#clock-layer .flip-card")].map(card => {
    const box = card.getBoundingClientRect();
    return { type: "rect", x: box.left, y: box.top, w: box.width, h: box.height, radius: Math.min(parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0, box.height / 2) };
  });
}
const weatherScene = createWeatherScene({ skyCanvas: $("#weather-sky"), backCanvas: $("#weather-back"), frontCanvas: $("#weather-front"), surfaces: weatherSurfaces });
function updateWeatherScene() {
  const a = state.appearance;
  const hasWidget = state.widgets.some(w => w.type === "weather" && w.city.trim());
  const weather = weatherPreview || (hasWidget && liveWeather && { ...liveWeather, sky: currentSky(liveWeather) });
  const show = weather && (weatherPreview || a.weatherEffects !== false);
  weatherScene.set(show ? weather : null, { strong: a.weatherStrength === "noticeable", overlay: ["webpage", "image"].includes(state.background.type) });
}
function currentSky(result) { return skyTime(result.sun, Date.now(), result.isDay); }

// ---- Weather data ----
const WEATHER_CACHE_KEY = "vista-tab-weather-v1";
const WEATHER_FRESH = 10 * 60000;
const WEATHER_USABLE = 90 * 60000;
function readWeatherCache() {
  try { return JSON.parse(localStorage.getItem(WEATHER_CACHE_KEY)) || {}; } catch { return {}; }
}
function writeWeatherCache(group, key, value) {
  try {
    const cache = readWeatherCache();
    const entries = Object.entries({ ...cache[group], [key]: value }).slice(-6);
    localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({ ...cache, [group]: Object.fromEntries(entries) }));
  } catch (error) { console.warn("Weather could not be cached.", error); }
}
const weatherKey = (city, unit) => `${city.toLowerCase()}|${unit}`;
function cachedWeather(city, unit) {
  const result = readWeatherCache().results?.[weatherKey(city, unit)];
  return result && Date.now() - result.time < WEATHER_USABLE ? result : null;
}
async function jsonFetch(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000), credentials: "omit" });
  if (!response.ok) throw new Error(`Weather provider returned HTTP ${response.status}.`);
  return response.json();
}
async function findPlace(city) {
  const saved = readWeatherCache().places?.[city.toLowerCase()];
  if (saved && Date.now() - saved.time < 30 * 86400000) return saved;
  const locations = await jsonFetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
  if (!locations.results?.length) throw new Error(`No weather location found for "${city}". Try a nearby city.`);
  const { name, admin1, country, country_code, latitude, longitude } = locations.results[0];
  const place = { time: Date.now(), label: [name, admin1 || country].filter(Boolean).join(", "), latitude, longitude, us: country_code === "US", stations: [] };
  if (place.us) {
    try {
      const point = await jsonFetch(`https://api.weather.gov/points/${latitude.toFixed(4)},${longitude.toFixed(4)}`);
      const url = new URL(point.properties.observationStations);
      if (url.origin !== "https://api.weather.gov") throw new Error("Unexpected station address.");
      place.stations = (await jsonFetch(url.href)).features.slice(0, 3).map(item => item.properties.stationIdentifier).filter(Boolean);
    } catch (error) { console.warn("No NWS station found; using Open-Meteo.", error); return place; }
  }
  writeWeatherCache("places", city.toLowerCase(), place);
  return place;
}
/** The nearest station with a recent, complete report. */
async function getObservation(stations) {
  for (const station of stations) {
    try {
      const { properties } = await jsonFetch(`https://api.weather.gov/stations/${encodeURIComponent(station)}/observations/latest`);
      const at = Date.parse(properties.timestamp);
      if (Number.isFinite(properties.temperature?.value) && Date.now() - at < WEATHER_USABLE) return { station, at, temperatureC: properties.temperature.value, condition: conditionFromNws(properties) };
    } catch (error) { console.warn(`Station ${station} is unavailable.`, error); }
  }
  return null;
}
async function getWeather(city, unit) {
  const key = weatherKey(city, unit);
  const cached = cachedWeather(city, unit);
  if (cached && Date.now() - cached.time < WEATHER_FRESH) return cached;
  if (weatherRequests.has(key)) return weatherRequests.get(key);
  const request = (async () => {
    const place = await findPlace(city);
    const [forecast, observed] = await Promise.all([
      jsonFetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,is_day&daily=sunrise,sunset&past_days=1&forecast_days=2&timezone=auto&timeformat=unixtime&wind_speed_unit=mph&temperature_unit=${unit}`).catch(error => { console.warn("Open-Meteo is unavailable.", error); return null; }),
      getObservation(place.stations)
    ]);
    const now = forecast?.current;
    const modeled = Number.isFinite(now?.weather_code) ? conditionFromWmo(now.weather_code, now.cloud_cover) : null;
    if (!modeled && !observed?.condition) throw new Error("The weather providers didn't answer. Check your connection and retry.");
    const sky = modeled ? pickCondition(observed?.condition, observed?.at, modeled) : { ...observed.condition, source: "station" };
    const fahrenheit = unit === "fahrenheit";
    const temperature = observed ? (fahrenheit ? observed.temperatureC * 9 / 5 + 32 : observed.temperatureC) : now.temperature_2m;
    const seconds = list => (list || []).map(value => value * 1000);
    const hour = new Date().getHours();
    const result = {
      ...sky, time: Date.now(), place: place.label, temperature,
      windMph: now?.wind_speed_10m ?? 0, windFrom: now?.wind_direction_10m ?? null,
      isDay: now ? now.is_day !== 0 : hour >= 7 && hour < 19,
      sun: { sunrise: seconds(forecast?.daily?.sunrise), sunset: seconds(forecast?.daily?.sunset) },
      provider: sky.source === "station" ? `NWS station ${observed.station}` : "Open-Meteo"
    };
    writeWeatherCache("results", key, result);
    return result;
  })();
  weatherRequests.set(key, request);
  try { return await request; } finally { weatherRequests.delete(key); }
}
function showWeather(host, w, result) {
  const main = element("div", undefined, "weather-now");
  main.innerHTML = weatherIcon(result, currentSky(result).isDay); // Fixed artwork, no provider text.
  main.append(element("span", `${Math.round(result.temperature)}\u00b0`));
  host.replaceChildren(main, element("small", result.label));
  host.title = `${result.label} \u00b7 ${result.place} \u00b7 ${w.unit === "fahrenheit" ? "\u00b0F" : "\u00b0C"} \u00b7 wind ${Math.round(result.windMph)} mph \u00b7 ${result.provider}`;
  liveWeather = result;
  const place = document.querySelector(`[data-weather-place="${CSS.escape(w.id)}"]`);
  if (place) place.textContent = `Showing ${result.place}.`;
  updateWeatherScene();
}
async function renderWeather(host, w, generation) {
  host.className = "weather";
  if (!w.city.trim()) {
    const button = element("button", "\u2600 Set weather");
    button.addEventListener("click", () => openSettings(w.id));
    host.append(button);
    return;
  }
  const city = w.city.trim();
  const saved = cachedWeather(city, w.unit);
  // Show the last reading right away, then refresh it if it's getting old.
  if (saved) showWeather(host, w, saved); else host.textContent = "Weather\u2026";
  if (saved && Date.now() - saved.time < WEATHER_FRESH) return;
  try {
    // While a city is being typed, wait for a pause instead of looking up every letter.
    if (!saved && $("#settings").open) await new Promise(resolve => setTimeout(resolve, 700));
    if (generation !== renderId) return;
    const result = await getWeather(city, w.unit);
    if (generation !== renderId) return;
    showWeather(host, w, result);
  } catch (error) {
    if (generation !== renderId) return;
    console.error(error);
    if (saved) return; // Keep the last good reading on screen.
    host.replaceChildren();
    const retry = element("button", "Weather unavailable \u2014 retry");
    retry.title = error.message;
    retry.addEventListener("click", () => void renderWeather(host, w, renderId));
    host.append(retry, element("small", error.message));
  }
}
function renderTodo(host, w) {
  const list = element("ul", undefined, "todo-list");
  for (const task of w.tasks) {
    const item = element("li");
    const label = element("label");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = task.done;
    check.addEventListener("change", () => mutate(next => {
      next.widgets.find(v => v.id === w.id).tasks.find(v => v.id === task.id).done = check.checked;
    }));
    label.append(check, element("span", task.text, task.done ? "completed" : ""));
    const remove = element("button", "\u00d7");
    remove.type = "button";
    remove.setAttribute("aria-label", `Delete ${task.text}`);
    remove.addEventListener("click", () => mutate(next => {
      const widget = next.widgets.find(v => v.id === w.id);
      widget.tasks = widget.tasks.filter(v => v.id !== task.id);
    }));
    item.append(label, remove);
    list.append(item);
  }
  const form = element("form", undefined, "todo-form");
  const input = document.createElement("input");
  input.placeholder = "Add a task";
  input.setAttribute("aria-label", "New task");
  input.maxLength = 500;
  input.required = true;
  const add = element("button", "+");
  add.setAttribute("aria-label", "Add task");
  form.append(input, add);
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!input.value.trim()) { input.setCustomValidity("Enter a task."); input.reportValidity(); return; }
    const text = input.value.trim();
    void mutate(next => next.widgets.find(v => v.id === w.id).tasks.push({ id: crypto.randomUUID(), text, done: false }));
  });
  input.addEventListener("input", () => input.setCustomValidity(""));
  host.append(list, form);
}
function renderSearch(host, w) {
  const form = element("form", undefined, "search-form");
  const input = document.createElement("input");
  input.type = "search";
  input.placeholder = `Search ${w.engine}`;
  input.setAttribute("aria-label", "Search query");
  input.required = true;
  const button = element("button", "Search");
  form.append(input, button);
  form.addEventListener("submit", event => {
    event.preventDefault();
    location.href = searchUrl(w.engine, input.value);
  });
  host.append(form);
}


function widgetEditorLabel(w) {
  const names = { links: "Quick links", weather: "Weather", clock: "Clock & date", greeting: "Greeting", text: "Custom text", todo: "To-do list", search: "Search" };
  return w.title || names[w.type] || w.type;
}
function snapPercent(value, cells) {
  const step = 100 / cells;
  return Math.max(0, Math.min(100, Math.round(value / step) * step));
}
function selectLayoutWidget(id, expand = false) {
  selectedWidgetId = id;
  document.querySelectorAll(".layout-widget").forEach(card => {
    const selected = card.dataset.widgetId === id;
    card.classList.toggle("selected", selected);
    card.setAttribute("aria-selected", selected ? "true" : "false");
  });
  const w = draft.widgets.find(item => item.id === id);
  $("#layout-selection").textContent = w ? widgetEditorLabel(w) : "Select a widget";
  if (expand) {
    const editor = document.querySelector(`.widget-editor[data-widget-id="${CSS.escape(id)}"]`);
    if (editor) editor.open = true;
  }
}
function positionLayoutCard(card, widget, canvas) {
  const canvasWidth = canvas.clientWidth;
  const canvasHeight = canvas.clientHeight;
  const pageArea = workspaceRect();
  const scaleX = canvasWidth / pageArea.width;
  const scaleY = canvasHeight / pageArea.height;
  const live = widgetHosts.get(widget.id);
  if (live) {
    // Keep the preview footprint proportional to the live widget, but enforce
    // a readable card chrome so narrow widgets do not collapse into tiny pills.
    const scaledWidth = live.offsetWidth * scaleX;
    const scaledHeight = live.offsetHeight * scaleY;
    const readableWidth = Math.max(54, scaledWidth + 18);
    const readableHeight = Math.max(24, scaledHeight + 10);
    card.style.width = `${readableWidth}px`;
    card.style.height = `${readableHeight}px`;
    card.dataset.scaledWidth = String(scaledWidth);
    card.dataset.scaledHeight = String(scaledHeight);
  }
  const leftEdge = 8 * scaleX;
  const rightEdge = 8 * scaleX;
  const topEdge = 36 * scaleY;
  const bottomEdge = 8 * scaleY;
  const width = card.offsetWidth;
  const height = card.offsetHeight;
  const desiredX = canvasWidth * widget.x / 100;
  const desiredY = canvasHeight * widget.y / 100;
  const left = Math.max(leftEdge, Math.min(desiredX - width / 2, canvasWidth - width - rightEdge));
  const top = Math.max(topEdge, Math.min(desiredY - height / 2, canvasHeight - height - bottomEdge));
  card.style.left = `${left}px`;
  card.style.top = `${top}px`;
}
function renderLayoutEditor() {
  const canvas = $("#layout-canvas");
  if (!canvas || !draft) return;
  canvas.replaceChildren();
  if (!draft.widgets.some(w => w.id === selectedWidgetId)) selectedWidgetId = draft.widgets[0]?.id || null;
  for (const w of draft.widgets) {
    const card = element("button", widgetEditorLabel(w), `layout-widget layout-${w.type}`);
    card.type = "button";
    card.dataset.widgetId = w.id;
    card.style.setProperty("--widget-size", `${w.size}px`);
    card.setAttribute("aria-label", `${widgetEditorLabel(w)}. Drag to move.`);
    card.addEventListener("click", () => selectLayoutWidget(w.id, true));
    card.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      selectLayoutWidget(w.id);
      card.setPointerCapture(event.pointerId);
      card.classList.add("dragging");
      const move = e => {
        const rect = canvas.getBoundingClientRect();
        w.x = Math.max(0, Math.min(100, (e.clientX - rect.left) / rect.width * 100));
        w.y = Math.max(0, Math.min(100, (e.clientY - rect.top) / rect.height * 100));
        positionLayoutCard(card, w, canvas);
        previewDraft({ background: false });
      };
      const up = e => {
        card.classList.remove("dragging");
        card.removeEventListener("pointermove", move);
        card.removeEventListener("pointerup", up);
        card.removeEventListener("pointercancel", up);
        try { card.releasePointerCapture(e.pointerId); } catch {}
      };
      card.addEventListener("pointermove", move);
      card.addEventListener("pointerup", up);
      card.addEventListener("pointercancel", up);
    });
    canvas.append(card);
    positionLayoutCard(card, w, canvas);
  }
  selectLayoutWidget(selectedWidgetId);
}
function moveSelected(dx, dy) {
  const w = draft.widgets.find(item => item.id === selectedWidgetId);
  if (!w) return;
  w.x = Math.max(0, Math.min(100, w.x + dx));
  w.y = Math.max(0, Math.min(100, w.y + dy));
  renderLayoutEditor();
}

function inputField(parent, labelText, value, onChange, options = {}) {
  const label = element("label", labelText);
  const input = document.createElement(options.multiline ? "textarea" : "input");
  if (!options.multiline) input.type = options.type || "text";
  input.value = value;
  for (const key of ["min", "max", "step", "maxLength"]) if (options[key] !== undefined) input[key] = options[key];
  input.addEventListener("input", () => onChange(input.type === "number" ? input.valueAsNumber : input.value));
  label.append(input);
  parent.append(label);
  return input;
}
function selectField(parent, text, value, values, onChange) {
  const label = element("label", text);
  const select = document.createElement("select");
  for (const [key, title] of values) {
    const option = element("option", title);
    option.value = key;
    select.append(option);
  }
  select.value = value;
  select.addEventListener("change", () => onChange(select.value));
  label.append(select);
  parent.append(label);
}
function checkField(parent, text, value, onChange) {
  const label = element("label", undefined, "check");
  const input = document.createElement("input");
  input.type = "checkbox";
  input.checked = value;
  input.addEventListener("change", () => onChange(input.checked));
  label.append(input, document.createTextNode(text));
  parent.append(label);
}
function editLinks(body, w) {
  const links = element("div");
  function draw() {
    links.replaceChildren();
    w.links.forEach((link, index) => {
      const row = element("div", undefined, "link-row");
      inputField(row, "Label", link.label, value => { link.label = value; }, { maxLength: 200 });
      inputField(row, "URL", link.url, value => { link.url = value.trim(); }, { type: "url" });
      const controls = element("div", undefined, "row");
      for (const [text, offset] of [["Move up", -1], ["Move down", 1]]) {
        const button = element("button", text);
        button.type = "button";
        button.disabled = index + offset < 0 || index + offset >= w.links.length;
        button.addEventListener("click", () => {
          [w.links[index], w.links[index + offset]] = [w.links[index + offset], w.links[index]];
          draw();
        });
        controls.append(button);
      }
      const remove = element("button", "Remove link");
      remove.type = "button";
      remove.addEventListener("click", () => { w.links.splice(index, 1); draw(); });
      controls.append(remove);
      row.append(controls);
      links.append(row);
    });
  }
  inputField(body, "Columns", w.columns, value => { w.columns = value; }, { type: "number", min: 1, max: 6, step: 1 });
  const add = element("button", "Add link");
  add.type = "button";
  add.addEventListener("click", () => { w.links.push({ label: "", url: "" }); draw(); });
  body.append(links, add);
  draw();
}
function renderEditors(expandedId) {
  const root = $("#widget-editors");
  root.replaceChildren();
  renderLayoutEditor();
  for (const w of draft.widgets) {
    const details = element("details", undefined, "widget-editor");
    details.dataset.widgetId = w.id;
    details.open = w.id === expandedId;
    details.append(element("summary", `${w.title || w.type}${w.type === "links" && w.links[0] ? ` \u00b7 ${w.links[0].label}` : ""}`));
    const body = element("div", undefined, "editor-body");
    inputField(body, "Title (optional)", w.title, value => { w.title = value; }, { maxLength: 200 });
    inputField(body, "Text size (px)", w.size, value => { w.size = value; }, { type: "number", min: 12, max: 72 });
    if (w.type === "links") editLinks(body, w);
    if (w.type === "weather") {
      inputField(body, "Weather city", w.city, value => { w.city = value; }, { maxLength: 200 });
      selectField(body, "Temperature unit", w.unit, [["fahrenheit", "Fahrenheit"], ["celsius", "Celsius"]], value => { w.unit = value; });
      const place = element("p", "", "hint");
      place.dataset.weatherPlace = w.id;
      const saved = cachedWeather(w.city.trim(), w.unit);
      if (saved) place.textContent = `Showing ${saved.place}.`;
      body.append(place, element("p", "Add the state if the wrong city shows up, like \u201cSpringfield, IL\u201d. No location tracking or API key.", "hint"));
    }
    if (w.type === "clock") {
      checkField(body, "12-hour time", w.hour12, value => { w.hour12 = value; });
      checkField(body, "Show seconds", w.seconds, value => { w.seconds = value; });
      checkField(body, "Show date", w.showDate, value => { w.showDate = value; });
    }
    if (w.type === "greeting") inputField(body, "Your name (optional)", w.name, value => { w.name = value; }, { maxLength: 100 });
    if (w.type === "text") inputField(body, "Text or quote", w.text, value => { w.text = value; }, { multiline: true, maxLength: 10000 });
    if (w.type === "search") selectField(body, "Search provider", w.engine, [["google", "Google"], ["bing", "Bing"], ["duckduckgo", "DuckDuckGo"]], value => { w.engine = value; });
    if (w.type === "todo") body.append(element("p", "Add, complete, or remove tasks directly on the new-tab page.", "hint"));
    const remove = element("button", "Remove widget", "delete-widget");
    remove.type = "button";
    remove.addEventListener("click", () => {
      if (w.tasks.length && !confirm("Remove this widget and its tasks?")) return;
      draft.widgets = draft.widgets.filter(v => v.id !== w.id);
      renderEditors();
      previewDraft({ background: false });
    });
    body.append(remove);
    details.append(body);
    root.append(details);
  }
}
function backgroundFields() {
  const type = $("#background-type").value;
  const style = $("#clock-style").value;
  $("#clock-markers-field").hidden = style === "flip";
  $("#background-url").disabled = !["webpage", "image"].includes(type);
  $("#url-field").hidden = !["webpage", "image"].includes(type);
  $("#clock-fields").hidden = type !== "clock";
  $("#image-fields").hidden = type !== "image";
  $("#color2-field").hidden = type !== "gradient";
  $("#webpage-help").hidden = type !== "webpage";
  $("#open-background").hidden = !["webpage", "image"].includes(type) || !$("#background-url").value;
  const url = $("#background-url").value;
  $("#open-background").removeAttribute("href");
  if (url) {
    try { $("#open-background").href = webUrl(url); }
    catch (error) { $("#open-background").hidden = true; $("#background-url").setCustomValidity(error.message); return; }
  }
  $("#background-url").setCustomValidity("");
}
async function openSettings(expandedId) {
  const persisted = await load();
  state = persisted ? validate(persisted) : state;
  draft = structuredClone(state);
  draftBase = JSON.stringify(state);
  const b = draft.background;
  for (const key of ["type", "url", "color", "color2", "dim"]) $(`#background-${key}`).value = b[key];
  $("#image-fit").value = b.fit;
  const c = b.clock;
  populateClockFonts(c.fontFamily || "Segoe UI");
  $("#clock-font-custom").value = c.fontFamily || "Segoe UI";
  $("#clock-font-status").textContent = fontIsAvailable(c.fontFamily || "Segoe UI") ? "Font is available on this device." : "Font was not detected. Vista Tab will use a fallback until the font is installed.";
  for (const key of ["style", "numerals", "motion"]) $(`#clock-${key}`).value = c[key];
  for (const [id, key] of [["dial-color", "dialColor"], ["rim-color", "rimColor"], ["mark-color", "markColor"], ["hand-color", "handColor"], ["second-color", "secondColor"]]) $(`#clock-${id}`).value = c[key];
  $("#clock-size").value = c.size;
  $("#clock-rim-width").value = c.rimWidth;
  $("#clock-size-value").value = `${c.size}%`;
  $("#clock-rim-value").value = c.rimWidth;
  $("#clock-show-seconds").checked = c.showSeconds;
  $("#clock-show-date").checked = c.showDate;
  $("#clock-hand-shadow").checked = c.handShadow;
  $("#image-upload").value = "";
  $("#dim-value").value = `${b.dim}%`;
  $("#text-color").value = draft.appearance.color;
  $("#font").value = draft.appearance.font;
  $("#text-shadow").checked = draft.appearance.shadow;
  $("#widgets-visible").checked = draft.appearance.visible;
  $("#links-new-tab").checked = draft.appearance.newTab;
  $("#weather-effects-enabled").checked = draft.appearance.weatherEffects !== false;
  $("#weather-effects-strength").value = draft.appearance.weatherStrength === "noticeable" ? "noticeable" : "subtle";
  $("#form-error").hidden = true;
  $("#save-status").textContent = "Changes preview live. Save to keep them.";
  backgroundFields();
  if (!$("#settings").open) $("#settings").showModal();
  state = draft;
  renderWidgets();
  if (expandedId) $('[data-section="widgets"]').open = true;
  renderEditors(expandedId);
  requestAnimationFrame(() => { positionAll(); renderLayoutEditor(); });
  if (expandedId) $("#widget-editors").querySelector(`[data-widget-id="${CSS.escape(expandedId)}"]`)?.scrollIntoView();
}
function collectSettingsFromForm() {
  if (!draft) return;
  for (const key of ["type", "url", "color", "color2"]) draft.background[key] = $(`#background-${key}`).value.trim();
  const c = draft.background.clock;
  c.fontFamily = $("#clock-font-custom").value.trim() || $("#clock-font").value || "Segoe UI";
  for (const key of ["style", "numerals", "motion"]) c[key] = $(`#clock-${key}`).value;
  for (const [id, key] of [["dial-color", "dialColor"], ["rim-color", "rimColor"], ["mark-color", "markColor"], ["hand-color", "handColor"], ["second-color", "secondColor"]]) c[key] = $(`#clock-${id}`).value;
  c.size = Number($("#clock-size").value);
  c.rimWidth = Number($("#clock-rim-width").value);
  c.showSeconds = $("#clock-show-seconds").checked;
  c.showDate = $("#clock-show-date").checked;
  c.handShadow = $("#clock-hand-shadow").checked;
  draft.background.dim = Number($("#background-dim").value);
  draft.background.fit = $("#image-fit").value;
  draft.appearance = { color: $("#text-color").value, font: $("#font").value, shadow: $("#text-shadow").checked, visible: $("#widgets-visible").checked, newTab: $("#links-new-tab").checked, weatherEffects: $("#weather-effects-enabled").checked, weatherStrength: $("#weather-effects-strength").value };
}
function previewDraft({ background = true, widgets = true } = {}) {
  if (!draft) return;
  try {
    collectSettingsFromForm();
    state = draft;
    if (background) renderBackground();
    if (widgets) renderWidgets();
    $("#save-status").textContent = "Live preview · not saved";
    $("#form-error").hidden = true;
  } catch (error) {
    $("#form-error").textContent = error.message;
    $("#form-error").hidden = false;
  }
}

async function saveSettings(event) {
  event.preventDefault();
  if (saving) return;
  saving = true;
  const button = $("#settings-form button[type=submit]");
  button.disabled = true;
  try {
    await pendingMutations;
    // Live preview changes the in-memory state while Settings is open. Compare
    // against the last genuinely external storage update, not against our preview.
    collectSettingsFromForm();
    validate(draft);
    await store(draft);
    const backgroundChanged = JSON.stringify(state.background) !== JSON.stringify(draft.background);
    state = structuredClone(draft);
    draftBase = JSON.stringify(state);
    if (backgroundChanged) renderBackground();
    renderWidgets();
    $("#form-error").hidden = true;
    $("#save-status").textContent = "Saved on this device.";
  } catch (error) {
    console.error(error);
    $("#form-error").textContent = error.message;
    $("#form-error").hidden = false;
    $("#form-error").scrollIntoView({ block: "nearest" });
    $("#save-status").textContent = "Not saved.";
  } finally { saving = false; button.disabled = false; }
}
$("#weather-preview").append(...Object.entries(PREVIEWS).map(([key, [label]]) => { const option = element("option", label); option.value = key; return option; }));
function previewWeatherScene() {
  const key = $("#weather-preview").value;
  weatherPreview = key ? previewWeather(key, $("#weather-preview-night").checked) : null;
  $("#weather-preview-night").disabled = !key;
  updateWeatherScene();
}
$("#weather-preview").addEventListener("change", previewWeatherScene);
$("#weather-preview-night").addEventListener("change", previewWeatherScene);
$("#settings").addEventListener("close", () => { $("#weather-preview").value = ""; previewWeatherScene(); });
// ---- Collapsible settings sections, remembered on this device ----
const SECTIONS_KEY = "vista-tab-closed-sections";
const settingsSections = [...document.querySelectorAll("#settings .section")];
let closedSections = [];
try { closedSections = JSON.parse(localStorage.getItem(SECTIONS_KEY)) || []; } catch { /* Start with everything open. */ }
for (const section of settingsSections) {
  section.open = !closedSections.includes(section.dataset.section);
  section.addEventListener("toggle", () => {
    // The layout preview can only be measured while it's visible.
    if (section.open && section.dataset.section === "widgets") renderLayoutEditor();
    try { localStorage.setItem(SECTIONS_KEY, JSON.stringify(settingsSections.filter(item => !item.open).map(item => item.dataset.section))); } catch { /* Still works, just isn't remembered. */ }
  });
}
// A field that needs fixing opens its section, so Save never fails without showing why.
$("#settings-form").addEventListener("invalid", event => {
  for (let box = event.target.closest("details"); box; box = box.parentElement.closest("details")) box.open = true;
}, true);
$("#open-settings").addEventListener("click", () => openSettings());
$("#close-settings").addEventListener("click", async () => {
  $("#settings").close();
  const persisted = await load();
  if (persisted) state = validate(persisted);
  renderBackground();
  renderWidgets();
});
$("#settings-form").addEventListener("submit", saveSettings);
$("#background-type").addEventListener("change", () => { backgroundFields(); previewDraft(); });
$("#clock-style").addEventListener("change", () => { backgroundFields(); previewDraft(); });
$("#clock-font").addEventListener("change", event => {
  $("#clock-font-custom").value = event.target.value;
  $("#clock-font-status").textContent = "Font is available on this device.";
  previewDraft({ widgets: false });
});
$("#clock-font-custom").addEventListener("input", event => {
  const name = event.target.value.trim();
  $("#clock-font-status").textContent = name && fontIsAvailable(name) ? "Font is available on this device." : "Font was not detected. Check the installed font name.";
});
$("#scan-clock-fonts").addEventListener("click", () => void scanInstalledClockFonts());
$("#clock-size").addEventListener("input", event => { $("#clock-size-value").value = `${event.target.value}%`; previewDraft({ widgets: false }); });
$("#clock-rim-width").addEventListener("input", event => { $("#clock-rim-value").value = event.target.value; previewDraft({ widgets: false }); });
$("#background-url").addEventListener("input", () => {
  draft.background.imageData = "";
  backgroundFields();
});
$("#background-dim").addEventListener("input", () => { $("#dim-value").value = `${$("#background-dim").value}%`; previewDraft({ widgets: false }); });
$("#reload-background").addEventListener("click", () => previewDraft({ widgets: false }));
$("#settings-form").addEventListener("input", event => {
  if (event.target.matches("#weather-preview, #weather-preview-night, #background-url, #background-dim, #clock-size, #clock-rim-width")) return;
  previewDraft();
});
$("#settings-form").addEventListener("change", event => {
  if (["background-type", "weather-preview", "weather-preview-night"].includes(event.target.id)) return;
  previewDraft();
});

$("#add-widget").addEventListener("click", () => {
  const widget = newWidget($("#new-widget-type").value);
  draft.widgets.push(widget);
  selectedWidgetId = widget.id;
  renderEditors(widget.id);
  previewDraft({ background: false });
});
$("#layout-editor").addEventListener("click", event => {
  const align = event.target.closest("button[data-align]")?.dataset.align;
  const w = draft?.widgets.find(item => item.id === selectedWidgetId);
  if (!align || !w) return;
  if (align === "left") w.x = 0;
  if (align === "center") w.x = 50;
  if (align === "right") w.x = 100;
  if (align === "top") w.y = 0;
  if (align === "middle") w.y = 50;
  if (align === "bottom") w.y = 100;
  renderLayoutEditor();
  previewDraft({ background: false });
});
$("#layout-canvas").addEventListener("keydown", event => {
  const step = event.shiftKey ? 5 : 1;
  const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  if (!moves[event.key]) return;
  event.preventDefault();
  moveSelected(...moves[event.key]);
  previewDraft({ background: false });
});
$("#image-upload").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 4 * 1024 * 1024 || !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) throw new Error("Choose a PNG, JPEG, WebP, or GIF image up to 4 MB.");
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("The image could not be read."));
      reader.readAsDataURL(file);
    });
    draft.background.imageData = data;
    $("#background-url").value = "";
    $("#background-url").setCustomValidity("");
    $("#form-error").hidden = true;
  } catch (error) {
    console.error(error);
    $("#form-error").textContent = error.message;
    $("#form-error").hidden = false;
  }
});
function toggleWidgets() {
  void mutate(next => { next.appearance.visible = !next.appearance.visible; });
}
$("#toggle-widgets").addEventListener("click", toggleWidgets);
document.addEventListener("keydown", event => {
  if ($("#settings").open || event.ctrlKey || event.altKey || event.metaKey || event.target.closest("input, textarea, select, [contenteditable]")) return;
  if (event.key.toLowerCase() === "w") toggleWidgets();
});
$("#export-settings").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `vista-tab-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$("#import-settings").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 8 * 1024 * 1024) throw new Error("Settings file must be smaller than 8 MB.");
    const imported = validate(JSON.parse(await file.text()));
    if (!confirm("Replace your saved Vista settings and tasks with this backup?")) return;
    await store(imported);
    state = structuredClone(imported);
    renderBackground();
    renderWidgets();
    openSettings();
    $("#save-status").textContent = "Backup imported and saved.";
  } catch (error) {
    console.error(error);
    $("#form-error").textContent = `Import failed: ${error.message}`;
    $("#form-error").hidden = false;
    $("#form-error").scrollIntoView({ block: "nearest" });
  } finally { event.target.value = ""; }
});
addEventListener("resize", () => {
  positionAll();
  if ($("#settings").open) renderLayoutEditor();
});
setInterval(() => {
  if (!state) return;
  for (const w of state.widgets) {
    const host = widgetHosts.get(w.id)?.lastElementChild;
    if (host && ["clock", "greeting"].includes(w.type)) updateClock(host, w);
  }
}, 1000);
function refreshWeather() {
  if (!state || document.hidden) return;
  for (const w of state.widgets) {
    const host = widgetHosts.get(w.id)?.lastElementChild;
    if (host && w.type === "weather" && w.city.trim()) void renderWeather(host, w, renderId);
  }
}
// Checked every minute so dusk and dawn keep moving; the network is only used once a reading is 10 minutes old.
setInterval(refreshWeather, 60000);
document.addEventListener("visibilitychange", refreshWeather);
if (globalThis.chrome?.storage?.onChanged) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes[STORAGE_KEY] || saving) return;
    void (async () => {
      try {
        const next = validate(changes[STORAGE_KEY].newValue);
        if (JSON.stringify(state) === JSON.stringify(next)) return;
        const changed = JSON.stringify(state.background) !== JSON.stringify(next.background);
        state = next;
        if (changed) renderBackground();
        renderWidgets();
        if ($("#settings").open) {
          $("#save-status").textContent = "Another tab changed saved settings. Your open draft remains active.";
        }
      } catch (error) { report(error); }
    })();
  });
}
try {
  const saved = await load();
  state = saved ? validate(saved) : defaults();
  if (!saved) await store(state);
  renderBackground();
  renderWidgets();
} catch (error) {
  state = defaults();
  renderBackground();
  renderWidgets();
  report(new Error(`Saved settings could not be loaded: ${error.message} Your stored data has not been overwritten. Import a valid backup or save new settings.`));
}
