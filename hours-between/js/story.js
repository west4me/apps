/* All narrative and progression live here, independent of rendering. */
export const VERSION=1;
export const PLACES={diner:"Phillies · Night counter",street:"West Greenwich · Outside",hotel:"The Marlowe · Lobby",room:"The Marlowe · Room 12",office:"Hale Printing · Back office"};
export const CLUES={
 letter:{title:"The unsigned letter",body:"Thursday night. Phillies. One in the morning.\nDon't bring anyone.\nThere's something you should know.\n\nThe handwriting is Daniel's. I haven't seen it in eleven years.",source:"Thomas's coat pocket"},
 ticket:{title:"Eleanor's ticket",body:"Grand Central, northbound, October 15, 11:48 p.m. Unpunched. She missed the train on purpose.",source:"Eleanor Vale"},
 call:{title:"The telephone call",body:"A voice that sounded like Daniel said, ‘Tommy, whatever they tell you, don't go home.’ Then silence.",source:"Phillies, 1:23 a.m."},
 key:{title:"Room 12",body:"A tarnished brass key on a diamond-shaped tag: MARLOWE HOTEL · 12. Eleanor left it beneath her saucer.",source:"Diner counter"},
 ledger:{title:"The hotel register",body:"Room 12: D. Marsh, paid in cash. The signature is remarkably like Daniel Mercer's.",source:"Marlowe reception"},
 receipt:{title:"A receipt from Hale Printing",body:"HALE PRINTING, 18 WEST STREET. Three dozen duplicate notices, job 413, November 1931. In the margin, Daniel wrote: ‘Ask who received them.’",source:"Room 12, writing desk"},
 photo:{title:"The loading dock photograph",body:"A row of workers waiting outside a shuttered warehouse. On the back, in Daniel's hand: ‘They had names.’ One of the men is wearing my brother's coat.",source:"Inside the hotel room"},
 notebook:{title:"Daniel's note",body:"Tommy, I let you believe the worst because I knew you wouldn't ask questions. I didn't know how to tell you. I owe you more than a letter. Find the original notice.",source:"Room 12, bed"},
 notice:{title:"The original telegram",body:"TO: superintendent, Warehouse 6. Cancel night shift. Report personnel to temporary office, Pier 16. NOV 19 1931. OPERATOR: T. MERCER.\n\nA forwarding address in pencil was crossed out before the duplicate was sent.",source:"Hale Printing, job 413"},
 negative:{title:"The missing negative",body:"The photograph's uncropped frame includes a man watching from the doorway. I recognize him: Mr. Whitlock, the former Western Union district supervisor. Daniel is looking straight at the lens.",source:"Hale Printing, darkroom envelope"},
 bell:{title:"Bell's testimony",body:"Arthur was at the warehouse that night. The notices brought the men there. He took the photograph but his editor refused the story. He kept the negative hidden for eleven years.",source:"Arthur Bell"},
 pier:{title:"Pier 16, before dawn",body:"Eleanor says Daniel will be waiting at the old ferry landing before sunrise. He needs the original notice, not a promise.",source:"Eleanor Vale"}
};
const INITIAL={version:VERSION,place:"diner",minute:77,clues:["letter"],flags:{},trust:{eleanor:0,bell:0},visits:{diner:1},ending:null};
export function newGame(){return JSON.parse(JSON.stringify(INITIAL))}
export function loadGame(raw){try{const s=typeof raw==="string"?JSON.parse(raw):raw;if(!s||s.version!==VERSION||!PLACES[s.place]||!Array.isArray(s.clues)||!s.clues.every(c=>Object.hasOwn(CLUES,c))||!s.flags||!s.visits||!s.trust||!Number.isFinite(s.minute)||s.minute<77||s.minute>360||![null,"together","alone","silence"].includes(s.ending))return null;return JSON.parse(JSON.stringify(s))}catch{return null}}
export const has=(s,id)=>s.clues.includes(id);
export function objective(s){if(s.ending)return"Chapter I complete.";if(!has(s,"call"))return s.minute>=83?"The telephone is ringing.":"Wait for Daniel. Read the letter or speak to the others.";if(!has(s,"key"))return"Find what Eleanor left behind.";if(!has(s,"receipt"))return"Follow the key to Room 12 at the Marlowe.";if(!has(s,"notice"))return"Find Hale Printing and the original notice.";if(!has(s,"bell"))return"Return to Phillies. Ask Arthur about the notice.";return"Decide what to do with the evidence."}
export function clock(s){let h=Math.floor(s.minute/60)%12||12;return h+":"+String(s.minute%60).padStart(2,"0")}
export const ringing=s=>s.place==="diner"&&s.minute>=83&&!has(s,"call")&&!s.ending;
const opt=(id,label)=>({id,label});
const close=opt("close","Put it down");
const dlg=(speaker,text,choices=[close])=>({speaker,text,choices});
export const LOCATION_ACTIONS={
 diner:["letter","coffee","frank","eleanor","arthur","phone","key","dinerExit","finish"],
 street:["dinerDoor","hotelDoor","officeDoor","streetlamp"],
 hotel:["register","clerk","roomDoor","hotelExit"],
 room:["receipt","photo","notebook","window","roomExit"],
 office:["notice","negative","press","officeExit"]
};
export function visible(s,id){
 if(!LOCATION_ACTIONS[s.place]?.includes(id))return false;
 switch(id){
 case "phone":return s.place==="diner"&&s.minute>=83&&!has(s,"call");
 case "eleanor":return s.place==="diner"&&(!has(s,"call")||has(s,"notice"));
 case "key":return s.place==="diner"&&has(s,"call")&&!has(s,"key");
 case "officeDoor":return s.place==="street"&&has(s,"receipt");
 case "roomDoor":return s.place==="hotel";
 case "finish":return s.place==="diner"&&has(s,"bell")&&!s.ending;
 default:return true;
 }
}
export function inspect(s,id){
 if(!visible(s,id))return null;
 switch(id){
 case "letter":return dlg("The letter",CLUES.letter.body,[opt("read","Fold the letter"),opt("wait","Wait until 1:23")]);
 case "coffee":return dlg("Thomas","The coffee has gone bitter. Daniel always put three sugars in his. You still remember that.",[opt("drink","Take a sip and wait"),opt("close","Leave the coffee")]);
 case "frank":return has(s,"call")?dlg("Frank","She was gone before you got off the telephone. Left something under her cup. I don't ask what people do after they leave here.",[opt("askkey","Look at the saucer"),opt("close","Thank him")]):dlg("Frank","You want a fresh cup, Mr. Mercer? Nights like this, a man can drink coffee until morning.",[opt("name","How do you know my name?"),opt("wait","Another cup, please"),opt("close","Not yet")]);
 case "eleanor":return has(s,"notice")?dlg("Eleanor Vale","You found it. He was sure you would. Daniel is waiting at Pier 16, but there's something Arthur needs to tell you first.",[opt("pier","Where exactly is Daniel?"),opt("close","Let her sit")]):dlg("Eleanor Vale","She looks past you at the empty street. A train ticket protrudes from the clasp of her handbag. ‘Are you waiting for somebody?’",[opt("honest","My brother. I haven't seen him in years."),opt("evasive","Just killing time."),opt("ticket","You missed your train?")]);
 case "arthur":return has(s,"notice")?dlg("Arthur Bell","He looks at the telegram. For a moment he seems much older. ‘I took the picture. It was never published. I told myself it was better that way.’",[opt("testimony","Tell me what happened at the warehouse."),opt("accuse","Why did you keep it from everyone?")]):dlg("Arthur Bell","He folds a newspaper into quarters. ‘A quiet night. That's the good thing about this place. Nobody asks you where you've been.’",[opt("photoask","You're a photographer, aren't you?"),opt("wait","Sit in silence a while"),opt("close","Leave him alone")]);
 case "phone":return dlg("The telephone","Frank holds out the receiver. ‘It's for you, Mr. Mercer.’ You haven't given him your name.",[opt("answer","Take the receiver")]);
 case "key":return dlg("A brass key","There is a brass key beneath the abandoned saucer. The worn tag reads MARLOWE HOTEL · 12.",[opt("take","Pocket the key")]);
 case "dinerExit":return dlg("The door",has(s,"key")?"The lamps on the hotel sign are still on. The Marlowe is just down the block.":"The night is cold. You're not sure you ought to leave yet.",[opt("leave","Step outside"),opt("close","Stay inside")]);
 case "dinerDoor":return dlg("Phillies","The windows burn yellow against the darkness. Frank is still at the counter.",[opt("enter","Go inside"),opt("close","Keep walking")]);
 case "hotelDoor":return dlg("The Marlowe Hotel","The brass door handle is cold. Behind the glass, a desk lamp is burning.",[opt("enter","Enter the hotel"),opt("close","Keep walking")]);
 case "officeDoor":return dlg("Hale Printing","A narrow light shows beneath the door. Someone has left it unlatched.",[opt("enter","Go into the print shop"),opt("close","Keep walking")]);
 case "streetlamp":return dlg("The street","A newspaper flutters against an empty gutter. Somewhere beyond the roofs, a train rattles across iron tracks.");
 case "register":return dlg("Hotel register","The last line is written in a familiar hand. D. MARSH. Room 12. Paid through Saturday.",[opt("read","Make a note of the signature")]);
 case "clerk":return dlg("Night clerk",has(s,"key")?"The clerk barely looks up. ‘Twelve? Through that hall. Don't wake the other guests.’":"‘Rooms are full. If you're looking for somebody, try the desk register.’",[opt("close","Thank him")]);
 case "roomDoor":return dlg("Room 12",has(s,"key")?"The key fits. Behind the door, there is no sound.":"The door is locked.",has(s,"key")?[opt("enter","Unlock Room 12"),opt("close","Leave it")]:[opt("close","Step back")]);
 case "hotelExit":return dlg("Hotel entrance","The street is deserted.",[opt("leave","Return to the street"),opt("close","Stay")]);
 case "roomExit":return dlg("Room 12","The hall is dimly lit.",[opt("leave","Return to the lobby"),opt("close","Stay")]);
 case "receipt":return dlg("The writing desk",CLUES.receipt.body,[opt("take","Keep the receipt")]);
 case "photo":return dlg("The photograph",CLUES.photo.body,[opt("take","Keep the photograph")]);
 case "notebook":return dlg("A torn page",CLUES.notebook.body,[opt("take","Fold the page into your pocket")]);
 case "window":return dlg("The hotel window","You can see the yellow triangle of Phillies at the end of the block. The city looks almost peaceful from here.");
 case "notice":return dlg("Job 413",CLUES.notice.body,[opt("take","Take the original notice")]);
 case "negative":return dlg("A film sleeve",CLUES.negative.body,[opt("take","Keep the negative")]);
 case "press":return dlg("The printing press","The rollers have stopped. A smell of ink and old paper hangs in the air. Someone has been through the job files recently.");
 case "officeExit":return dlg("Print shop door","The street is still quiet.",[opt("leave","Return to the street"),opt("close","Stay")]);
 case "finish":return dlg("Thomas","You sent that notice. You remember the shift, not the men. Daniel has been living with its consequences while you spent eleven years waiting for him.",[opt("together","Ask Eleanor and Arthur to come with you."),opt("alone","Take the notice. Go to Pier 16 alone."),opt("silence","Leave the notice with Arthur. Stay until morning.")]);
 default:return null;
 }
}
const add=(s,id)=>{if(!has(s,id))s.clues.push(id)};
const tick=(s,n)=>s.minute=Math.min(360,s.minute+n);
const travel=(s,place)=>{s.place=place;s.visits[place]=(s.visits[place]||0)+1;tick(s,1)};
export function choose(previous,id,choice){
 const menu=inspect(previous,id);
 if(previous.ending||!menu?.choices.some(o=>o.id===choice))return{state:previous,response:null,accepted:false};
 const s=JSON.parse(JSON.stringify(previous));let response=null;
 const before=s.clues.length;
 if(choice==="close")return{state:s,response:null,accepted:true};
 if(choice==="wait"){s.minute=Math.max(s.minute+1,83);return{state:s,response:has(s,"call")?"You let a little more time pass.":"The clock advances. A telephone starts ringing behind the counter.",accepted:true}}
 if(id==="letter"&&choice==="read"){tick(s,1);response="You slip the letter back into your coat."}
 if(id==="coffee"&&choice==="drink"){tick(s,3);response="The cup warms your hands. You watch the street."}
 if(id==="frank"&&choice==="name"){tick(s,2);response="‘A lady came in early. Said a Mr. Mercer would be waiting. I remember names.’"}
 if(id==="frank"&&choice==="askkey"){add(s,"key");tick(s,1);response="He slides the key across the counter. ‘Marlowe's a little ways west.’"}
 if(id==="eleanor"&&choice==="honest"){s.trust.eleanor++;tick(s,3);response="She studies you. ‘Eleven years is a long time. Perhaps he had a reason.’"}
 if(id==="eleanor"&&choice==="evasive"){s.trust.eleanor--;tick(s,2);response="‘Of course.’ She turns her ticket over and looks toward the telephone."}
 if(id==="eleanor"&&choice==="ticket"){add(s,"ticket");tick(s,2);response="‘I decided to wait. Some journeys can wait a little longer.’"}
 if(id==="eleanor"&&choice==="pier"){add(s,"pier");tick(s,2);response="‘The old ferry landing. Pier 16. Before dawn. He needs to hear it from you.’"}
 if(id==="arthur"&&choice==="photoask"){s.trust.bell++;tick(s,2);response="‘Used to be. The trouble with a photograph is that it leaves out everything beyond the edges.’"}
 if(id==="phone"&&choice==="answer"){add(s,"call");tick(s,1);response="‘Tommy, whatever they tell you, don't go home.’\nThe line goes dead. You know that voice. When you turn around, Eleanor's seat is empty."}
 if(id==="key"&&choice==="take"){add(s,"key");tick(s,1);response="The key is heavier than you expected."}
 if(id==="register"&&choice==="read"){add(s,"ledger");tick(s,1);response="Daniel used to sign his name with the same long downward stroke."}
 if(["receipt","photo","notebook","notice","negative"].includes(id)&&choice==="take"){add(s,id);if(!has(previous,id))tick(s,2);response=has(previous,id)?"You've already recorded it.":"You place it carefully in your coat."}
 if(id==="arthur"&&["testimony","accuse"].includes(choice)){add(s,"bell");add(s,"pier");s.trust.bell+=choice==="testimony"?1:-1;tick(s,4);response="‘The workers were told to report somewhere else. Whitlock had the address changed. Daniel found the duplicate and tried to get the story printed. When they came looking for him, he ran. Eleanor kept him safe. He wanted you to know what was done in your name. He's waiting at the old ferry landing tonight.’"}
 const destinations={dinerExit:"street",dinerDoor:"diner",hotelDoor:"hotel",hotelExit:"street",roomDoor:"room",roomExit:"hotel",officeDoor:"office",officeExit:"street"};
 if(["enter","leave"].includes(choice)&&destinations[id])travel(s,destinations[id]);
 if(id==="finish"&&["together","alone","silence"].includes(choice)){s.ending=choice;tick(s,3);s.flags.chapterOneComplete=true}
 return{state:s,response,accepted:true,newClues:s.clues.slice(before)}
}
export const ENDINGS={
 together:{title:"Not alone",text:"Eleanor stands. Arthur reaches for his hat. You fold the original notice into your coat. Outside, the street is still dark. For the first time in eleven years, you are no longer waiting alone. The ferry landing is a few blocks away."},
 alone:{title:"The unfinished journey",text:"You leave the money beside your coffee, tuck the notice into your coat and step into the cold. There is a brother to meet, and a question that only you can ask. Somewhere toward the river, a light flickers."},
 silence:{title:"One more cup",text:"You put the notice in Arthur's hands. Frank fills your cup. You tell yourself there will be another morning, another chance to ask Daniel why he left. The window reflects your face. For now, you remain."}
};
