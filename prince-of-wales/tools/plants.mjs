import {createRequire} from 'module';const {chromium}=createRequire('/')('playwright');import fs from 'fs';
const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.log(e.stack));await p.goto(new URL('plants.html',import.meta.url).href);
for(const [n,c,r] of [['trees',4,2],['plants',4,4]]){const d=await p.evaluate(a=>draw(...a),[n,c,r]);fs.writeFileSync(n+'.png',Buffer.from(d.split(',')[1],'base64'))}await b.close();
