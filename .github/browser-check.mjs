import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const base='https://williamcunningham.me/apps/';
await fs.mkdir('browser-results',{recursive:true});
const browser=await chromium.launch();
const results=[];
try {
for(const [device,viewport] of Object.entries({desktop:{width:1920,height:1080},mobile:{width:390,height:844}})){
 const context=await browser.newContext({viewport});
 for(const path of ['', 'como-eats/', 'subaru-finder/', 'timewalk/', 'deployment-test/', 'obor-2/']){
 const page=await context.newPage();const errors=[];const name=device+'-'+(path.replace('/','')||'apps');
 page.on('pageerror',e=>errors.push(e.message));
 try{
 const response=await page.goto(base+path+'?qa='+Date.now(),{waitUntil:'domcontentloaded',timeout:45000});
 assert(response?.ok(),'HTTP '+response?.status());
 await page.locator('body').waitFor({state:'visible'});
 await page.evaluate(()=>document.fonts.ready);
 await page.screenshot({path:'browser-results/'+name+'.png',fullPage:true,timeout:30000});
 if(path==='obor-2/'){
 await page.evaluate(()=>{localStorage.removeItem('obor-v2-game');});await page.reload();
 await page.evaluate(()=>{Math.random=()=>0.5});
 await page.locator('#setupForm button').click();
 await page.locator('#factors button').filter({hasText:/^2$/}).click();
 await page.locator('#draw').click();
 await page.waitForFunction(()=>document.querySelector('#equation').getAttribute('aria-label')==='2 × 6');
 assert(await page.locator('#game .scoreboard').evaluate(board=>{
   const bounds=board.getBoundingClientRect();
   return ['.scores','.turnline','#bank'].every(selector=>{
     const row=board.querySelector(selector).getBoundingClientRect();
     return Math.abs(row.width-bounds.width)<1 && row.bottom<=bounds.bottom+1;
   });
 }),'Scoreboard rows must span the board without clipping');
 await page.locator('#answer').fill('12');await page.locator('#check').click();
 assert.equal(await page.locator('#pending').textContent(),'1');
 assert(await page.locator('#check').isDisabled());
 await page.locator('#feedback.celebrate.arrived').waitFor({state:'visible'}); const motion=await page.evaluate(()=>{const f=document.querySelector('#feedback');return {reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,star:getComputedStyle(f.querySelector('.feedbackart > svg')).animationName,particles:f.querySelectorAll('.confetti').length,animations:f.getAnimations({subtree:true}).map(a=>({state:a.playState,name:a.animationName}))}});console.log('Victory motion',JSON.stringify(motion));assert.equal(motion.reduced,false);assert.equal(motion.star,'starArrival');assert.equal(motion.particles,24);assert(motion.animations.some(a=>a.name==='burst'&&a.state==='running'),'Confetti not running');await page.waitForTimeout(1400);await page.screenshot({path:'browser-results/'+name+'-victory.png'}); assert(await page.evaluate(()=>{const r=document.querySelector('#decision').getBoundingClientRect();return r.bottom<=innerHeight&&document.documentElement.scrollHeight<=innerHeight+1}),'Game does not fit viewport'); assert(await page.locator('.identity img').evaluate(img=>img.complete&&img.naturalWidth>0),'Persistent mascot missing'); await page.screenshot({path:'browser-results/'+name+'-game.png',fullPage:true,animations:'disabled'});
 await page.locator('.winchoices button').first().click();await page.locator('#saveScene').waitFor({state:'visible'});assert.equal(await page.locator('#newScore').textContent(),'1');await page.locator('#saveScene').waitFor({state:'hidden'});assert.equal(await page.locator('#total1').textContent(),'1');
 await page.reload();assert.equal(await page.locator('#total1').textContent(),'1');
 const expectPracticeFactor=async()=>{
   await page.locator('#draw').waitFor({state:'visible'});
   assert(await page.locator('#factors').isHidden());
   assert.equal(await page.locator('#equation').getAttribute('aria-label'),'2 × ?');
 };
 await expectPracticeFactor();
 await page.evaluate(()=>{Math.random=()=>0.5});
 await page.locator('#draw').click();
 await page.locator('#answer').fill('13');
 await page.locator('#check').click();
 await page.locator('#feedback.bummer').waitFor({state:'visible'});
 await expectPracticeFactor();
 await page.evaluate(()=>{Math.random=()=>0});
 await page.locator('#draw').click();
 await page.locator('#answer').fill('0');
 await page.locator('#check').click();
 await page.locator('.winchoices button').last().click();
 await page.locator('#shock').waitFor({state:'visible'});
 assert.equal(await page.locator('#lost').textContent(),'Team 2 lost 1 turn point.');
 assert.equal(await page.locator('#nextTeam').textContent(),'Team 1, you’re up!');
 assert.equal(await page.locator('#pending').textContent(),'0');
 await page.screenshot({path:'browser-results/'+name+'-monster.png',fullPage:true});
 assert(await page.locator('#shock img').evaluate(img=>img.complete&&img.naturalWidth>0),'Obor artwork missing');
 await expectPracticeFactor();
 assert.equal(await page.locator('#stepheading').textContent(),'Team 1, you’re up!');
 }
 assert.equal(errors.length,0,errors.join('; '));
 results.push({name,pass:true,errors});
 }catch(e){results.push({name,pass:false,error:String(e),errors});await page.screenshot({path:'browser-results/'+name+'-failure.png',fullPage:true,timeout:10000}).catch(()=>{});}
 finally{await page.close();}
 }
 await context.close();
}
}finally{await browser.close();await fs.writeFile('browser-results/results.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));}
if(results.some(r=>!r.pass))process.exitCode=1;
