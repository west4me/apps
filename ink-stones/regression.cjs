// Run with Node and @napi-rs/canvas installed (or available on NODE_PATH).
const assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
const {render,scene,W,H}=require('./stones.js');
const fs=require('node:fs');
const cv=createCanvas(W,H),ctx=cv.getContext('2d');
function draw(engine,seed,opts){const result=engine.render(ctx,seed,opts);return {result,pixels:Buffer.from(ctx.getImageData(0,0,W,H).data)};}
function count(pixels){let ink=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]<180||pixels[i+1]<180||pixels[i+2]<180)ink++;return ink;}
const current={render},baseline=process.argv[2]?require(process.argv[2]):null;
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
for(const seed of [74463998,2427493294,7]){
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
for(const seed of [2026,74463998,2427493294])for(const subject of ['single','pair','pile','formation','path']){
 const opts={subject,detail:seed===2026?'detailed':'simple',color:'blue'};
 const a=draw(current,seed,opts);
 assert(count(a.pixels)>3000);
 if(baseline){assert(a.pixels.equals(draw(baseline,seed,opts).pixels),subject+' changed: '+seed);unchanged++;}
 rendered++;
}
assert(!draw(current,74463998,{subject:'cluster'}).pixels.equals(draw(current,2427493294,{subject:'cluster'}).pixels));
const html=fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8');
new Function(html.split('<script>')[1].split('</script>')[0]);
assert(html.includes('stones.js?v=8'));
assert.match(html,/id="about-link" href="#about"/);
assert.match(html,/id="about" hidden/);
for(const credit of ['Relevantcreature','r/penandink','r/drawing','r/Illustration','r/Inktober','aphantasia'])assert(html.includes(credit));
console.log({rendered,unchanged,geometrySeeds:seeds.length,deterministic:true,outline:true,syntax:true});
