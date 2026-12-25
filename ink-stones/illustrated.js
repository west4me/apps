// Original illustrated reference library. Images are independently generated
// practice studies, not copies of the supplied reference artwork.
(function(root){
'use strict';
const manifest=[{"id":"granite-spire","title":"Granite spire","subject":"single","detail":"detailed","pack":"single","slot":0,"light":"Upper left"},{"id":"weathered-river-rock","title":"Weathered river rock","subject":"single","detail":"simple","pack":"single","slot":1,"light":"Upper left"},{"id":"chipped-slate","title":"Chipped slate","subject":"single","detail":"simple","pack":"single","slot":2,"light":"Upper left"},{"id":"pitted-sandstone","title":"Pitted sandstone","subject":"single","detail":"detailed","pack":"single","slot":3,"light":"Upper left"},{"id":"glacial-erratic","title":"Glacial erratic","subject":"single","detail":"simple","pack":"single2","slot":0,"light":"Upper left"},{"id":"angular-wedge","title":"Angular wedge","subject":"single","detail":"simple","pack":"single2","slot":1,"light":"Upper left"},{"id":"layered-shale","title":"Layered shale","subject":"single","detail":"detailed","pack":"single2","slot":2,"light":"Upper left"},{"id":"broken-limestone","title":"Broken limestone","subject":"single","detail":"detailed","pack":"single2","slot":3,"light":"Upper left"},{"id":"leaning-pair","title":"Leaning boulders","subject":"pair","detail":"detailed","pack":"pairs","slot":0,"light":"Upper left"},{"id":"tall-rock-and-slab","title":"Standing stone and slab","subject":"pair","detail":"detailed","pack":"pairs","slot":1,"light":"Upper left"},{"id":"grounded-trio","title":"Three embedded rocks","subject":"cluster","detail":"detailed","pack":"pairs","slot":2,"light":"Upper left"},{"id":"large-and-small","title":"Boulder and stone chip","subject":"pair","detail":"simple","pack":"pairs","slot":3,"light":"Upper left"},{"id":"rounded-pile","title":"Rounded boulder pile","subject":"pile","detail":"simple","pack":"piles","slot":0,"light":"Upper left"},{"id":"sloping-talus","title":"Sloping talus","subject":"pile","detail":"detailed","pack":"piles","slot":1,"light":"Upper left"},{"id":"river-stone-scatter","title":"River-stone scatter","subject":"cluster","detail":"simple","pack":"piles","slot":2,"light":"Upper left"},{"id":"fractured-talus","title":"Fractured talus","subject":"pile","detail":"detailed","pack":"piles","slot":3,"light":"Upper left"},{"id":"stepped-outcrop","title":"Stepped rocky outcrop","subject":"formation","detail":"detailed","pack":"formations","slot":0,"light":"Upper left"},{"id":"fractured-monolith","title":"Fractured monolith","subject":"single","detail":"detailed","pack":"formations","slot":1,"light":"Upper left"},{"id":"layered-rock-shelf","title":"Layered rock shelf","subject":"formation","detail":"simple","pack":"formations","slot":2,"light":"Upper left"},{"id":"broken-rock-face","title":"Broken rock face","subject":"formation","detail":"detailed","pack":"formations","slot":3,"light":"Upper left"},{"id":"nestled-boulders","title":"Nestled boulders","subject":"cluster","detail":"simple","pack":"piles2","slot":0,"light":"Upper left"},{"id":"interlocking-granite","title":"Interlocking granite","subject":"pile","detail":"detailed","pack":"piles2","slot":1,"light":"Upper left"},{"id":"rubble-and-chips","title":"Rubble and stone chips","subject":"cluster","detail":"detailed","pack":"piles2","slot":2,"light":"Upper left"},{"id":"stacked-slabs","title":"Stacked stone slabs","subject":"pile","detail":"simple","pack":"piles2","slot":3,"light":"Upper left"},{"id":"squared-boulder","title":"Squared boulder","subject":"single","detail":"simple","pack":"easy1","slot":0,"light":"Upper left"},{"id":"rounded-study","title":"Rounded stone","subject":"single","detail":"simple","pack":"easy1","slot":1,"light":"Upper left"},{"id":"touching-river-stones","title":"Touching river stones","subject":"pair","detail":"simple","pack":"easy1","slot":2,"light":"Upper left"},{"id":"wedge-pair","title":"Two fractured wedges","subject":"pair","detail":"simple","pack":"easy1","slot":3,"light":"Upper left"},{"id":"three-stone-study","title":"Three stone study","subject":"cluster","detail":"simple","pack":"easy2","slot":0,"light":"Upper left"},{"id":"low-boulder-pile","title":"Low boulder pile","subject":"pile","detail":"simple","pack":"easy2","slot":1,"light":"Upper left"},{"id":"rocky-ledge","title":"Rocky ledge","subject":"formation","detail":"simple","pack":"easy2","slot":2,"light":"Upper left"},{"id":"fractured-trio","title":"Fractured trio","subject":"cluster","detail":"simple","pack":"easy2","slot":3,"light":"Upper left"}];
const byId=new Map(manifest.map(s=>[s.id,s]));
const packs=new Map();
const W=1200,H=900,PAPER='#fffefa',colors={black:[37,35,32],blue:[33,54,125],wine:[125,57,81]};
function pool(subject,detail){
 const matches=manifest.filter(s=>subject==='mix'||s.subject===subject);
 const selected=detail==='any'?matches:matches.filter(s=>s.detail===detail);
 return selected.length?selected:matches.length?matches:manifest;
}
function select(subject,detail,seed,excluded=[]){
 const all=pool(subject,detail),blocked=new Set(excluded),fresh=all.filter(s=>!blocked.has(s.id)),choice=fresh.length?fresh:all;
 return choice.length?choice[(seed>>>0)%choice.length]:null;
}
async function load(id){
 const record=byId.get(id);if(!record)throw Error('Unknown study.');
 if(!packs.has(record.pack)){
  const promise=fetch('studies/'+record.pack+'.json?v=3').then(r=>{if(!r.ok)throw Error('Study pack unavailable.');return r.json();}).catch(error=>{packs.delete(record.pack);throw error;});
  packs.set(record.pack,promise);
 }
 const pack=await packs.get(record.pack),src=pack[record.slot];
 if(typeof src!=='string'||!src.startsWith('data:image/webp;base64,'))throw Error('Missing study image.');
 return await new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Could not decode study.'));image.src=src;});
}
function render(ctx,source,color='black'){
 const image=document.createElement('canvas');
 image.width=source.naturalWidth||source.width;image.height=source.naturalHeight||source.height;
 const x=image.getContext('2d',{willReadFrequently:true});x.drawImage(source,0,0);
 const pixels=x.getImageData(0,0,image.width,image.height),d=pixels.data,ink=colors[color]||colors.black;
 // Treat luminance as the ink coverage; tint only the marks, retain the white paper.
 for(let i=0;i<d.length;i+=4){
  const lum=d[i]*.2126+d[i+1]*.7152+d[i+2]*.0722;
  const strength=Math.max(0,Math.min(1,(248-lum)/235));
  d[i]=ink[0];d[i+1]=ink[1];d[i+2]=ink[2];d[i+3]=Math.round(Math.pow(strength,.90)*255*d[i+3]/255);
 }
 x.putImageData(pixels,0,0);
 const scale=Math.min(1050/image.width,745/image.height),w=image.width*scale,h=image.height*scale;
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);ctx.fillStyle=PAPER;ctx.fillRect(0,0,W,H);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(image,(W-w)/2,(H-h)/2,w,h);ctx.restore();
}
const api={manifest,pool,select,get:id=>byId.get(id),load,render};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.InkIllustrated=api;
})(typeof globalThis!=='undefined'?globalThis:this);
