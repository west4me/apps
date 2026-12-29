// Run with Node and @napi-rs/canvas installed (or available on NODE_PATH).
// node regression.cjs [old stones.js to compare, or -] [stones|trees|cats] [subjects for cats, comma separated]
// With no section it runs everything, which takes a few minutes; the sections can run side by side.
const assert=require('node:assert/strict');
const {createCanvas,Path2D}=require('@napi-rs/canvas');globalThis.Path2D=Path2D;
const {render,scene,W,H}=require('./stones.js');
const fs=require('node:fs');
const cv=createCanvas(W,H),ctx=cv.getContext('2d');
function draw(engine,seed,opts){const result=engine.render(ctx,seed,opts);return {result,pixels:Buffer.from(ctx.getImageData(0,0,W,H).data)};}
function count(pixels){let ink=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]<180||pixels[i+1]<180||pixels[i+2]<180)ink++;return ink;}
const current={render},baseline=process.argv[2]&&process.argv[2]!=='-'?require(process.argv[2]):null,only=process.argv[3],part=name=>!only||only===name;
const seeds=[74463998,2427493294,1,2,3,4,5,6,84587,23718,4294967295];
for(const seed of seeds){
 const s=scene(seed,'cluster');assert(s.rocks.length>=3&&s.rocks.length<=6);
 for(const rock of s.rocks){
  assert(rock.verts.flat().every(Number.isFinite));
  assert(rock.height>0&&rock.height/rock.width<.9);
  assert(rock.verts.filter(p=>Math.abs(p[2])<1e-6).length>=3);
 }
}
let rendered=0,unchanged=0;
if(part('stones'))for(const seed of [74463998,2427493294,7]){
 for(const detail of ['simple','detailed'])for(const color of ['blue','black','wine']){
  const opts={subject:'cluster',detail,color},a=draw(current,seed,opts),b=draw(current,seed,opts);
  assert.equal(a.result.count,scene(seed,'cluster').rocks.length);
  assert(a.pixels.equals(b.pixels),'non-deterministic render');
  assert(count(a.pixels)>3000);
  const outline=draw(current,seed,{...opts,outline:true});
  assert(count(outline.pixels)<count(a.pixels)*.65);
  rendered++;
 }
}
if(part('stones'))for(const seed of [2026,74463998,2427493294])for(const subject of ['single','pair','pile','formation','path']){
 const opts={subject,detail:seed===2026?'detailed':'simple',color:'blue'};
 const a=draw(current,seed,opts);
 assert(count(a.pixels)>3000);
 if(baseline){assert(a.pixels.equals(draw(baseline,seed,opts).pixels),subject+' changed: '+seed);unchanged++;}
 rendered++;
}
assert(!draw(current,74463998,{subject:'cluster'}).pixels.equals(draw(current,2427493294,{subject:'cluster'}).pixels));
// Trees, groups and the cat.
const Scene=require('./scene.js'),Trees=require('./trees.js');
let nature=0;
if(part('trees'))for(const [tree,{kind}] of Object.entries(Trees.SPECIES))for(const seed of [3,74463998]){
 const opts={subject:'tree',tree,detail:'detailed'},a=draw(Scene,seed,opts);
 assert.equal(a.result.kind,kind);assert.equal(a.result.count,1);assert(count(a.pixels)>3000,tree+' is blank');
 assert(a.pixels.equals(draw(Scene,seed,opts).pixels),tree+' is not deterministic');
 assert(count(draw(Scene,seed,{...opts,outline:true}).pixels)<count(a.pixels)*.65,tree+' outline is too heavy');nature++;
}
if(part('trees'))for(let seed=1;seed<=40;seed++){
 for(const kind of ['deciduous','evergreen']){const g=Trees.scene(seed,'grove',kind).trees;assert(g.length>=4&&g.length<=6);assert(g.every(t=>Trees.SPECIES[t.species].kind===kind));}
 assert.equal(new Set(Trees.scene(seed,'grove','any').trees.map(t=>Trees.SPECIES[t.species].kind)).size,2,'mixed group needs both kinds');
}
if(part('cats'))for(const subject of process.argv[4]?process.argv[4].split(','):Scene.SUBJECTS)for(const cat of Scene.CATS)for(const seed of [5,2026]){
 const a=draw(Scene,seed,{subject,cat,detail:'simple'});assert.equal(!!a.result.cat,cat!=='none');
 if(a.result.cat){const [x,y,x2,y2]=a.result.cat.box;assert(x>=0&&y>=0&&x2<=W&&y2<=H,[subject,cat,seed,'cat is cropped',x,y,x2,y2].join(' '));}
 else if(Scene.STONES.includes(subject))assert(a.pixels.equals(draw(current,seed,{subject,detail:'simple'}).pixels),'stones changed without a cat');
 nature++;
}
const html=fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8');
new Function(html.split('<script>')[1].split('</script>')[0]);
for(const f of ['stones','trees','cat','scene'])assert(html.includes(f+'.js?v=10'));
assert.match(html,/id="about-link" href="#about"/);
assert.match(html,/id="about" hidden/);
for(const credit of ['Relevantcreature','r/penandink','r/drawing','r/Illustration','r/Inktober','aphantasia'])assert(html.includes(credit));
console.log({nature,rendered,unchanged,geometrySeeds:seeds.length,deterministic:true,outline:true,syntax:true});
