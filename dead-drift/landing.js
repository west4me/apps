/* Dead Drift: painting your trout. A worker paints its skin during the fight, and plate() shows it hanging in the river it came from, for the logbook. */
(function(root){
'use strict';
var S=root.Sim,P=root.Fish,clamp=S.clamp,lerp=S.lerp;
function canvas(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}
function hex(h){return Array.isArray(h)?h:[1,3,5].map(function(i){return parseInt(h.substr(i,2),16)})}
function mix(a,b,t){return[0,1,2].map(function(i){return a[i]+(b[i]-a[i])*t})}
function rgb(c,a){return'rgba('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+','+(a===undefined?1:clamp(a,0,1).toFixed(3))+')'}

/* ---------- The portrait ----------
   Painting it takes a while, so a worker does it during the fight. Without one, it's painted when it's needed. */
var worker=null,jobs={},n0=0;
function src(name){var s=document.querySelector('script[src^="'+name+'"]');return s?s.src:''}
function startWorker(){if(worker!==null)return;worker=false;
  try{if(!root.OffscreenCanvas||!root.Worker||!new OffscreenCanvas(1,1).getContext('2d'))return;
    var code='self.document={createElement:function(){return new OffscreenCanvas(1,1)}};importScripts('+JSON.stringify(src('sim.js'))+','+JSON.stringify(src('fishart.js'))+');onmessage=function(e){var a=e.data;var c=Fish.paint.apply(null,a.a),b=c.transferToImageBitmap();postMessage({id:a.id,b:b},[b])}';
    var w=new Worker(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));w.onmessage=function(e){var j=jobs[e.data.id];if(j)j.img=e.data.b;delete jobs[e.data.id]};w.onerror=function(){worker=false};worker=w}catch(e){worker=false}}
// lit: finished, with light on it, for the catch poster. Otherwise it's a plain skin for the 3D jump
function portrait(f,w,lit){startWorker();var j={img:null,a:[Math.round(w),f.sp,f.seed,f.morph||'',f.len,!lit]};if(worker){var id=++n0;jobs[id]=j;worker.postMessage({id:id,a:j.a})}return j}

/* ---------- The logbook's water ---------- */
/* Everything that stays put: far water, stones, gravel. Painted once. */
function backdrop(W,H,q,e,tp,zm){var c=canvas(W*q,H*q),g=c.getContext('2d'),r=S.rng(e.seed),N=P.noise(e.seed%997+3),i,j,wt=mix(e.water,[70,130,130],.25),night=e.night,dim=night?.3:lerp(1,.8,e.cloud),top=H*tp,bedY=H*.7;zm=zm||1;
  g.scale(q,q);function lit(c,k){return rgb(night?[c[0]*.16*k,c[1]*.27*k,c[2]*.5*k+10]:[c[0]*dim*k,c[1]*dim*k,c[2]*dim*k])}
  var far=mix(wt,[150,190,180],.22),y=g.createLinearGradient(0,top,0,H);y.addColorStop(0,lit(mix(far,[235,248,232],.42),1));y.addColorStop(.3,lit(far,.98));y.addColorStop(.62,lit(wt,.8));y.addColorStop(1,lit(wt,.55));g.fillStyle=y;g.fillRect(0,0,W,H);
  // above the water: the far bank, out of focus
  y=g.createLinearGradient(0,0,0,top);var gr=e.green.map(hex);y.addColorStop(0,lit(mix(gr[0],[20,30,20],.2),1));y.addColorStop(.55,lit(gr[1],1));y.addColorStop(1,lit(mix(gr[2],far,.3),1.05));g.fillStyle=y;g.fillRect(0,0,W,top);
  var x;for(i=0;i<(top?60:0);i++){x=r()*W;var z=(.12+r()*.3)*top+6,yy=r()*top*.9,u=g.createRadialGradient(x,yy,0,x,yy,z);j=gr[r()*3|0];j=mix(j,r()<.3?[250,244,200]:[16,28,16],r()*.4);u.addColorStop(0,rgb(night?mix(j,[14,24,48],.82):j,.5));u.addColorStop(1,rgb(night?mix(j,[14,24,48],.82):j,0));g.fillStyle=u;g.save();g.beginPath();g.rect(0,0,W,top);g.clip();g.fillRect(x-z,yy-z,z*2,z*2);g.restore()}
  // stones, from the hazy far ones to the sharp ones at your feet
  var cols=[hex(e.bed),hex(e.rock),hex(e.bar),mix(hex(e.bed),[120,84,50],.4),mix(hex(e.rock),[210,200,180],.35)];
  y=g.createLinearGradient(0,bedY-H*.05,0,H);y.addColorStop(0,rgb(night?mix(hex(e.bed),[10,18,40],.8):mix(hex(e.bed),wt,.55),0));y.addColorStop(.35,lit(mix(hex(e.bed),wt,.3),.74));y.addColorStop(1,lit(hex(e.bed),.6));g.fillStyle=y;g.fillRect(0,bedY-H*.05,W,H);
  function tinted(c){var k=.78+r()*.34,w=(r()-.5)*14;return[c[0]*k+w,c[1]*k,c[2]*k-w]}
  function stone(x,y,a,b,col,haze,sharp){var n=22,p=[],i,ph=r()*6,w1=.05+r()*.07;for(i=0;i<n;i++){var t=i/n*6.2832,k=1+w1*Math.sin(t*2+ph)+w1*.6*Math.sin(t*3+ph*2);p.push([x+Math.cos(t)*a*k,y+Math.sin(t)*b*k*(Math.sin(t)>0?.8:1)])}
    function path(){g.beginPath();for(i=0;i<=n;i++){var a0=p[i%n],b0=p[(i+1)%n],mx=(a0[0]+b0[0])/2,my=(a0[1]+b0[1])/2;i?g.quadraticCurveTo(a0[0],a0[1],mx,my):g.moveTo(mx,my)}}
    g.fillStyle='rgba(6,16,20,'+(.3*(1-haze))+')';g.beginPath();g.ellipse(x+a*.08,y+b*.62,a*1.06,b*.42,0,0,7);g.fill();
    var c0=mix(col,wt,haze),q0=g.createLinearGradient(0,y-b,0,y+b);q0.addColorStop(0,lit(mix(c0,[255,255,240],.3),1.05));q0.addColorStop(.35,lit(c0,.95));q0.addColorStop(1,lit(mix(c0,[14,26,30],.55),.8));path();g.fillStyle=q0;g.fill();if(haze<.5){g.strokeStyle='rgba(8,18,22,'+(.42*(1-haze*2)).toFixed(3)+')';g.lineWidth=Math.max(.5,b*.05);g.stroke()}
    if(!sharp)return;g.save();path();g.clip();for(i=0;i<a*b*.05&&i<240;i++){var sx=x+(r()*2-1)*a,sy=y+(r()*2-1)*b,s=.5+r()*r()*Math.min(3,a*.05);g.fillStyle=r()<.5?'rgba(20,24,20,.2)':'rgba(255,252,232,.13)';g.beginPath();g.ellipse(sx,sy,s*1.4,s,r()*3,0,7);g.fill()}g.restore()}
  // boulders from the same quarry as the ones in the river, going blue with distance: [across, half width, how far down it's buried, haze]
  [[.30,.15,.30,.84],[.70,.19,.34,.80],[.93,.25,.40,.60],[.05,.29,.42,.50]].forEach(function(k,n){var R=H*k[1]*(.85+r()*.3)*Math.min(zm,1.3),b=root.Nature.rock(R,e.seed*7+n*31,q,cols[1],{long:1,moss:k[3]<.7?e.moss*.7:0,lichen:0}),bw=b.width/q,bh=b.height/q*.86,x=W*(k[0]+(r()-.5)*.08)-bw/2,y=bedY+H*.05-bh*(1-k[2]),b2=b.getContext('2d');
    b2.globalCompositeOperation='source-atop';b2.setTransform(1,0,0,1,0,0);var h0=b2.createLinearGradient(0,0,0,b.height),hc=mix(far,[225,245,235],.10);h0.addColorStop(0,lit(hc,1).replace(/[^,]+\)$/,k[3]+')'));h0.addColorStop(1,lit(wt,.62).replace(/[^,]+\)$/,Math.min(1,k[3]+.22)+')'));b2.fillStyle=h0;b2.fillRect(0,0,b.width,b.height);g.drawImage(b,x,y,bw,bh)});
  for(j=0;j<11;j++){var f=j/10,sz=lerp(H*.011,H*.062,f*f)*zm,ry=lerp(bedY-H*.01,H*1.0,Math.pow(f,1.25)),hz=lerp(.68,.06,Math.sqrt(f));for(x=-sz;x<W+sz;x+=sz*(1.25+r()*1.1)){var a=sz*(.55+r()*.95);stone(x,ry+(r()-.5)*sz*1.1,a,a*(.5+r()*.22),tinted(cols[r()*5|0]),hz,j>5&&q>.6)}}
  return c}
// Net of light on the bottom: thin bright lines where noise crosses its middle
var lace=null;function caustic(){var n=220,c=canvas(n,n),g=c.getContext('2d'),im=g.createImageData(n,n),N=P.noise(5),x,y;
  for(y=0;y<n;y++)for(x=0;x<n;x++){var u=x/n,v=y/n,a=0;[[8,0],[15,20]].forEach(function(k){var f=k[0],o=k[1];function q(u,v){return N(u*f+o,v*f+o)}var t=lerp(lerp(q(u,v),q(u+1,v),1-u),lerp(q(u,v+1),q(u+1,v+1),1-u),1-v);a+=Math.pow(1-Math.min(1,Math.abs(t-.5)*7),3)*.6});var o0=(y*n+x)*4;im.data[o0]=im.data[o0+1]=255;im.data[o0+2]=228;im.data[o0+3]=Math.min(1,a)*255}
  g.putImageData(im,0,0);return c}

/* A still for the logbook: the trout hanging in the water it came from. hid: not caught yet, so only its shape shows. */
var beds={};
function plate(fc,w,h,id,hid){var e=beds[id];if(!e){var pl=S.RIVERS.filter(function(o){return o.id===id})[0],la=root.Scene.land(pl);e=beds[id]={water:pl&&pl.water||[62,124,132],bed:la.bed,rock:la.rock,bar:la.bar,green:la.g.summer,moss:la.moss||0,night:false,cloud:.1,sun:1,seed:pl?pl.seed:5}}
  var wt=e.water;if(!e.bg){e.bg=backdrop(w,h,1.3,e,0,1.9)}
  var c=canvas(w,h),g=c.getContext('2d'),fw=fc.width,fh=fc.height,x=(w-fw)/2,y=h*.45-fh*.5,q,i;g.imageSmoothingQuality='high';g.drawImage(e.bg,0,0,w,h);
  if(!lace)lace=caustic();
  if(!hid){g.globalCompositeOperation='lighter';q=g.createLinearGradient(0,0,0,h*.95);q.addColorStop(0,'rgba(255,250,214,.03)');q.addColorStop(1,'rgba(255,250,214,0)');g.fillStyle=q;for(i=0;i<3;i++)for(var m=0;m<6;m++){var sx=w*(.06+i*.33),ex=w*.012*m;g.beginPath();g.moveTo(sx-ex,0);g.lineTo(sx+w*.05+ex,0);g.lineTo(sx+w*.17+ex*2,h);g.lineTo(sx+w*.09-ex,h);g.fill()}g.globalAlpha=.2;for(i=0;i<3;i++)g.drawImage(lace,i*h*.9,h*.74,h*.9,h*.36);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
  q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'rgba(4,18,22,.5)');q.addColorStop(1,'rgba(4,18,22,0)');g.save();g.translate(w*.53,h*.9);g.scale(w*.42,h*.09);g.fillStyle=q;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore();
  var b=fc.getContext('2d');b.globalCompositeOperation='source-atop';
  if(hid){b.fillStyle=rgb(mix(wt,[4,20,28],.80),.86);b.fillRect(0,0,fw,fh)}
  else{q=b.createLinearGradient(0,0,0,fh);q.addColorStop(.15,rgb(mix(wt,[225,250,235],.6),.14));q.addColorStop(.5,rgb(wt,.06));q.addColorStop(.9,rgb(mix(wt,[6,30,36],.5),.36));b.fillStyle=q;b.fillRect(0,0,fw,fh);b.globalAlpha=.2;for(i=0;i<3;i++)b.drawImage(lace,i*fh*1.1,-fh*.1,fh*1.1,fh*.75);b.globalAlpha=1}
  if(hid){g.fillStyle=rgb(mix(wt,[8,40,50],.72),.66);g.fillRect(0,0,w,h);g.globalAlpha=.8}g.drawImage(fc,x,y);g.globalAlpha=1;fc.width=fc.height=0;return c}
root.Landing={portrait:portrait,plate:plate};
})(this);
