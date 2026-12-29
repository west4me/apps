/* Ink & Stone: puts a study together. Picks stones or trees, then finds the cat
   somewhere sensible to be. The same seed and settings always give the same drawing. */
(function(root){
'use strict';
const node=typeof module!=='undefined'&&module.exports,Stones=node?require('./stones.js'):root.InkStones,Trees=node?require('./trees.js'):root.InkTrees,Cat=node?require('./cat.js'):root.InkCat;
const {rng,rnd,clamp}=Stones.ink,{W}=Stones;
const STONES=['single','pair','cluster','pile','formation','path','mix'],TREES=['tree','grove'],SUBJECTS=[...STONES,...TREES,'any'];
function resolve(seed,subject){
 if(!SUBJECTS.includes(subject))return 'single';
 if(subject!=='any')return subject;
 const r=rng((seed^0xa11)>>>0);return r()<.5?TREES[Math.floor(r()*2)]:STONES[Math.floor(r()*6)];
}
const POSE_KEYS=Object.keys(Cat.POSES);
function render(c,seed,options={}){
 const subject=resolve(seed,options.subject),isTree=TREES.includes(subject),wanted=Cat.CHOICES.includes(options.cat)?options.cat:'none',r=rng((seed^0x5ca7)>>>0);
 const pick=POSE_KEYS[Math.floor(r()*POSE_KEYS.length)];let pose=wanted==='any'?pick:wanted;
 // With a cat, step back a little so there is room on top of and beside the stones.
 const opts={...options,subject,frame:pose!=='none'?{zoom:.80,x:0,y:42}:undefined},data=(isTree?Trees:Stones).render(c,seed,opts);
 const result={...data,subject,isTree,cat:null};
 if(pose==='none')return result;
 const common={scale:options.scale,color:options.color,detail:options.detail,outline:options.outline,flip:data.flip},shadowSide=data.flip?-1:1;
 let spot;
 if(isTree){
  // In front of the nearest trunk, off to the sunny side, big enough to draw.
  const main=data.trees.reduce((a,b)=>a.y>b.y?a:b),size=(subject==='grove'?205:235)*(pose==='walk'?.94:1),side=main.x>W*.62?-1:main.x<W*.38?1:-shadowSide
  // Try a few places and keep the one clearest of every trunk, so the cat never lines up with one.
  let x=0,gap=-1;for(let i=0;i<9;i++){const at=clamp(main.x+side*(main.limbs[0].pts[0].r*1.4+rnd(r,125,250)),190,W-190),d=Math.min(...data.trees.map(t=>Math.abs(t.x-at)-t.limbs[0].pts[0].r));if(d>gap){gap=d;x=at;}}
  spot={x,y:rnd(r,838,852),size,pitch:.20,face:r()<.65?-side:side};
 }else{
  const cv={sit:[.26,1.16],loaf:[.36,.84],sleep:[.40,.62],walk:[.36,1.16]}[pose],steep=data.title==='Rocky path';
  const sizes=steep?[245]:[235,205,175,150],pad=6;
  // Look for the highest level ledge that carries the cat's whole footprint.
  if(pose!=='walk'||steep)for(const size of sizes){
   let best=null;for(let y=Math.ceil(size*cv[1])+14;y<820;y+=pad)for(let x=150;x<=W-150;x+=pad*2){
    const s=data.surface(x,y);if(!s||s.up<.62)continue;let sum=s.up,ok=true;
    for(const [dx,dy] of [[-.95,0],[.95,0],[-.5,.10],[.5,.10],[0,.13],[-.5,-.12],[.5,-.12]]){const q=data.surface(x+dx*cv[0]*size,y+dy*size);if(!q||q.stone!==s.stone||q.up<.48){ok=false;break;}sum+=q.up;}
    if(!ok)continue;const score=steep?sum*20-Math.hypot(x-W/2,y-520)*.3:sum*14-y*.32;if(!best||score>best.score)best={x,y,score};
   }
   if(best){spot={x:best.x,y:best.y+size*.03,size,pitch:steep?.82:Math.min(.50,data.pitch*.85),face:best.x>W/2?-1:1,perched:true,on:(x,y)=>!!data.surface(x,y)};break;}
  }
  if(!spot){ // on the ground, in front of the stones on the lit side
   const size=225;spot={x:W/2-shadowSide*rnd(r,250,330),y:812,size,pitch:.42,face:shadowSide};
  }
 }
 result.cat={...Cat.render(c,seed,{...common,...spot,pose}),perched:!!spot.perched};
 return result;
}
const api={render,resolve,SUBJECTS,STONES,TREES,CATS:Cat.CHOICES,TREE_CHOICES:Trees.CHOICES};
if(node)module.exports=api;else root.InkScene=api;
})(typeof globalThis!=='undefined'?globalThis:this);
