/* Dead Drift: the landing. Once a trout is in the net we drop to water level: you see it resting in the bag, then hold it facing into the current
   until it has its breath back and kicks off. Nothing here can hurt the fish; let go too soon and it just rests in your hands. */
(function(root){
'use strict';
var S=root.Sim,P=root.Fish,clamp=S.clamp,lerp=S.lerp,smooth=S.smooth,PI=Math.PI;
function canvas(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}
function hex(h){return Array.isArray(h)?h:[1,3,5].map(function(i){return parseInt(h.substr(i,2),16)})}
function mix(a,b,t){return[0,1,2].map(function(i){return a[i]+(b[i]-a[i])*t})}
function rgb(c,a){return'rgba('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+','+(a===undefined?1:clamp(a,0,1).toFixed(3))+')'}
function ease(t){t=clamp(t,0,1);return t*t*(3-2*t)}

/* ---------- The portrait ----------
   Painting it takes a while, so a worker does it during the fight. Without one, it's painted when it's needed. */
var worker=null,jobs={},n0=0;
function src(name){var s=document.querySelector('script[src^="'+name+'"]');return s?s.src:''}
function startWorker(){if(worker!==null)return;worker=false;
  try{if(!root.OffscreenCanvas||!root.Worker||!new OffscreenCanvas(1,1).getContext('2d'))return;
    var code='self.document={createElement:function(){return new OffscreenCanvas(1,1)}};importScripts('+JSON.stringify(src('sim.js'))+','+JSON.stringify(src('fishart.js'))+');onmessage=function(e){var a=e.data;var c=Fish.paint.apply(null,a.a),b=c.transferToImageBitmap();postMessage({id:a.id,b:b},[b])}';
    var w=new Worker(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));w.onmessage=function(e){var j=jobs[e.data.id];if(j)j.img=e.data.b;delete jobs[e.data.id]};w.onerror=function(){worker=false};worker=w}catch(e){worker=false}}
// closeup.js draws the trout and hands in three dimensions where the phone can; otherwise the portrait is bent in flat slices, with painted hands
var solid=null;function deep(){if(solid===null)solid=root.CloseUp?root.CloseUp.make():false;return solid&&solid.ok()?solid:null}
function portrait(f,w){startWorker();var d=deep(),j={img:null,skin:!!d,a:[Math.round(w),f.sp,f.seed,f.morph||'',f.len,!!d]};if(d)d.load();if(worker){var id=++n0;jobs[id]=j;worker.postMessage({id:id,a:j.a})}return j}
function need(j){if(!j.img){j.a[0]=Math.min(j.a[0],800);j.img=P.paint.apply(null,j.a)}return j.img}

/* ---------- Hands ----------
   Round limbs merged into one surface, then lit from above through the water. p: limbs [part, x, y, r, height, x, y, r, height, ...], one chain of
   joints each; part 0 is skin, 1 a sleeve, which ends in a square cuff. Units are inches. */
// a chain of joints, rounded off into one smooth curve so fingers bend instead of looking like beads
function limber(L){var J=[],o=[L[0]],i,k,n;for(i=1;i<L.length;i+=4)J.push(L.slice(i,i+4));if(J.length<3)return L;
  for(i=0;i<J.length-1;i++)for(k=0;k<5;k++){var t=k/5,a=J[Math.max(0,i-1)],b=J[i],c=J[i+1],d=J[Math.min(J.length-1,i+2)];for(n=0;n<4;n++)o.push(.5*(2*b[n]+(c[n]-a[n])*t+(2*a[n]-5*b[n]+4*c[n]-d[n])*t*t+(3*b[n]-a[n]-3*c[n]+d[n])*t*t*t))}
  return o.concat(J[J.length-1])}
function sculpt(p,box,q,shirt,nails,wt){p=p.map(limber);
  var w=Math.ceil(box[2]*q),h=Math.ceil(box[3]*q),c=canvas(w,h),x2=c.getContext('2d'),im=x2.createImageData(w,h),D=im.data,Z=new Float32Array(w*h),A=new Float32Array(w*h),M=new Uint8Array(w*h),N=P.noise(31),i,j,k,o;
  for(j=0;j<h;j++)for(i=0;i<w;i++){var x=box[0]+(i+.5)/q,y=box[1]+(j+.5)/q,al=0,sum=0,cz=-9,ca0=0;
    for(k=0;k<p.length;k++){var L=p[k],b=-9,ba=0,n;for(n=1;n+7<L.length;n+=4){var dx=L[n+4]-L[n],dy=L[n+5]-L[n+1],l2=dx*dx+dy*dy||1e-6,l1=Math.sqrt(l2),t0=((x-L[n])*dx+(y-L[n+1])*dy)/l2,t=clamp(t0,0,1),d=Math.hypot(x-L[n]-dx*t,y-L[n+1]-dy*t),r=lerp(L[n+2],L[n+6],t);if(d>r+.1)continue;
        var a=clamp((r-d)*q+.5,0,1),z=lerp(L[n+3],L[n+7],t)+Math.sqrt(Math.max(0,r*r-d*d));
        if(L[0]){var v=((x-L[n])*dy-(y-L[n+1])*dx)/l1,end=(1-t0)*l1-.16+v*v*.12;a*=clamp(end*q+.5,0,1);z+=Math.sin(t*l1*4.2+Math.sin(v*2.2+t*6)*1.3)*.05*Math.min(1,(r-d)*3)*smooth(.35,.9,end)+(end<.42?.07:0)-(Math.abs(end-.42)<.04?.06:0)}
        if(z>b)b=z;ba=Math.max(ba,a)}
      if(!ba)continue;if(L[0]){cz=Math.max(cz,b);ca0=Math.max(ca0,ba)}else{sum+=Math.exp(b*20)*ba;al=Math.max(al,ba)}}
    o=j*w+i;z=al?Math.log(sum)/20:-9;if(ca0>.02&&cz>z-.2){Z[o]=cz;M[o]=1;A[o]=Math.max(al,ca0)}else if(al){Z[o]=z;A[o]=al}}
  // smooth the skin over the joins between limbs, but not across onto the sleeve
  var sr=Math.max(1,Math.round(q*.075)),T=new Float32Array(w*h);for(var pass=0;pass<4;pass++){var dn=pass&1?w:1;for(j=0;j<h;j++)for(i=0;i<w;i++){o=j*w+i;if(!A[o]||M[o]){T[o]=Z[o];continue}var zs=0,zn=0,at=pass&1?j:i,mx=pass&1?h:w;for(k=-sr;k<=sr;k++){if(at+k<0||at+k>=mx)continue;var o2=o+k*dn;if(A[o2]&&!M[o2]&&Math.abs(Z[o2]-Z[o])<.35){zs+=Z[o2];zn++}}T[o]=zs/zn}var sw=Z;Z=T;T=sw}
  var skin=[224,176,146],red=[204,128,106],tw=mix([255,255,255],mix(wt,[210,240,235],wt.dark?0:.35),wt.dark?.62:.3);
  for(j=0;j<h;j++)for(i=0;i<w;i++){o=j*w+i;if(!A[o])continue;x=box[0]+(i+.5)/q;y=box[1]+(j+.5)/q;
    var gx=i&&i<w-1&&A[o-1]&&A[o+1]?clamp((Z[o+1]-Z[o-1])*q*.5,-1.7,1.7):0,gy=j&&j<h-1&&A[o-w]&&A[o+w]?clamp((Z[o+w]-Z[o-w])*q*.5,-1.7,1.7):0,m=Math.sqrt(gx*gx+gy*gy+1),nl=Math.max(0,(gx*.3+gy*.72+.62)/m),
      fine=N(x*3+3,y*3+7)*.6+N(x*12,y*12)*.4,occ=0;
    for(k=1;k<6;k++){var st=Math.round(k*q*.06),up=o-st*w-(i>st>>1?st>>1:0);if(up>=0&&A[up])occ=Math.max(occ,clamp((Z[up]-Z[o]-.05*k)*2.6,0,1))}
    var li=(.42+.68*nl)*(1-.38*occ),cl=M[o],b0=cl?shirt.map(function(v){return v*(.84+.16*fine)}):mix(skin,red,clamp((fine-.5)*.45+.34*(1-nl),0,.55));
    if(!cl)for(k=0;k<nails.length;k++){var n0=nails[k],ca=Math.cos(n0[4]),sa=Math.sin(n0[4]),nx=((x-n0[0])*ca+(y-n0[1])*sa)/n0[2],ny=(-(x-n0[0])*sa+(y-n0[1])*ca)/n0[3],nr=Math.pow(Math.abs(nx),2.6)+Math.pow(Math.abs(ny),2.6);
      if(nr<1.4){var na=smooth(1.4,1,nr);b0=mix(b0,nr>1?[176,112,92]:nx>.7?[246,234,220]:[234,190,170],na*.8);li=lerp(li,.74+.4*nl,na*.5)}}
    var spec=Math.pow(clamp((gx*.25+gy*.62+.8)/m/1.05,0,1),18)*(cl?0:.13);for(k=0;k<3;k++)D[o*4+k]=clamp((b0[k]*li+spec*255)*tw[k]/255,0,255);D[o*4+3]=A[o]*255}
  x2.putImageData(im,0,0);return{c:c,box:box}}
var NIGHT=[60,84,150];NIGHT.dark=1;
var HANDS=null,handKey='';
function hands(shirt,q,wt,up){up=Math.ceil(up);var key=[shirt,q.toFixed(1),wt,up].join();if(HANDS&&handKey===key)return HANDS;handKey=key;var s=hex(shirt),F=[],xt=3.3+(up-7.4)*.38,xb=-2.5-(up-9.6)*.2,nails=[],i,x;
  // the tail hand: comes down over the wrist of the tail, fingers wrapped across the near side. (0,0) is the middle of the wrist
  var T=[[1,xt,-up,1.35,-.1,1.62,-2.95,1.02,0],[0,1.9,-3.7,.82,0,1.35,-2.3,.8,.05,.75,-1.55,.98,.12],[0,.9,-1.6,.9,.15,-.62,-1.12,.5,.3],[0,.9,-1.6,.9,.15,1.05,-1.02,.5,.3]];
  [[-.98,.36,-.12],[-.3,.62,-.03],[.4,.56,.05],[1.06,.22,.16]].forEach(function(f,i){var x=f[0],r=[.34,.36,.35,.3][i];T.push([0,x+.12,-1.12,r*1.08,.46,x+.02,-.55,r*1.02,.6,x-.04,-.1,r*.96,.58,x+f[2],f[1],r*.8,.42])});
  // the belly hand: the arm goes down behind the fish, and the fingers come up under it. (0,0) is the lowest point of the belly
  var B=[[1,xb,-up,1.4,-.2,-1.3,-3.6,1.06,-.1],[0,-1.5,-4.6,.84,-.1,-1,-2.8,.86,0,-.5,-1,1.1,0,-.1,-.3,1.08,0]];
  [[-1.2,-.04,-.16],[-.46,-.3,-.05],[.27,-.26,.05],[.95,.06,.16]].forEach(function(f,i){var x=f[0],r=[.34,.36,.35,.3][i];F.push([0,x*.86,.78,r*1.1,0,x*.95,.42,r*1.04,.22,x,f[1]+.24,r*.94,.3,x+f[2]*.6,f[1],r*.8,.26]);nails.push([x+f[2]*.55,f[1]-.02,.17,r*.5,-PI/2+f[2]*1.4])});
  F.push([0,-.75,.62,.42,-.3,.6,.66,.4,-.3]);
  return HANDS={tail:sculpt(T,[-1.7,-up,xt+3,up+1.2],q,s,[],wt),arm:sculpt(B,[xb-1.6,-up,3.2-xb,up+1.3],q,s,[],wt),tips:sculpt(F,[-1.9,-.8,3.7,2.1],q,s,nails,wt)}}

/* ---------- The scene ---------- */
function make(o){ // o.calm, o.lite()
  var L=null,calm=o.calm,LOOK=1.5;
  if(o.warm)setTimeout(function(){var d=deep();if(d)d.load()},3000); // get the 3D ready before the first fish, not during it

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

  // the same net of light, fading in from the top, for the gravel
  var floor=null;function gravelLace(){if(!floor){floor=canvas(220,220);var g=floor.getContext('2d'),q=g.createLinearGradient(0,0,0,220);g.drawImage(lace,0,0);g.globalCompositeOperation='destination-in';q.addColorStop(.02,'rgba(0,0,0,0)');q.addColorStop(.42,'#000');g.fillStyle=q;g.fillRect(0,0,220,220)}return floor}
  function start(e){ // e: f, art (from portrait), need (seconds of holding), W, H, dpr, shirt, water, bed, rock, bar, green, night, cloud, sun, seed
    L={deep:null,cut:false,px:0,py:0,pz:0,yaw:0,go:0,f:e.f,art:e.art,env:e,t:0,look:0,life:0,need:e.need,held:0,hold:false,net:1,grip:0,kick:0,off:0,early:0,armed:false,press:0,bg:null,key:'',swim:0,bits:[],bub:[],puff:[],top:.13,done:false};
    for(var i=0;i<70;i++)L.bits.push({x:Math.random(),y:Math.random(),z:.3+Math.random()*.9,p:Math.random()*9});bubbles(34,.5,.42,.32);if(L.art.skin&&deep())L.deep=deep();else flatten();need(L.art);return L}
  function flatten(){L.deep=null;if(L.art.skin){L.art={img:null,a:L.art.a.slice(0,5)};need(L.art)}}
  function bubbles(n,x,y,w){if(calm)n=Math.round(n*.3);for(var i=0;i<n;i++)L.bub.push({x:x+(Math.random()-.5)*w,y:y+(Math.random()-.5)*.36,r:.0025+Math.random()*Math.random()*.011,v:.16+Math.random()*.3,p:Math.random()*6,t:-Math.random()*.25})}

  /* down is whether a thumb or key is on the glass at all. The one that was pulling the fish in is usually still there, so nothing counts until you've
     had a look at the fish, lifted it, and pressed again; and a stray tap isn't a hold.
     Returns '' or what just happened: 'ready', 'held' (first grip), 'early' (let go too soon), 'kick', 'done' */
  function step(dt,hold,down){var ev='';L.t+=dt;if(!L.armed){hold=false;if(L.t>LOOK&&!down){L.armed=true;ev='ready'}}L.press=hold?L.press+dt:0;if(!L.held&&L.press<.2)hold=false;
    if(!L.kick){
      if(hold){if(!L.held){L.held=1;ev='held'}L.life=Math.min(1,L.life+dt/L.need)}
      else{if(L.hold&&L.life<1&&L.life>.05)ev='early';L.life=Math.max(L.life>.25?.25:0,L.life-dt*.22)}
      L.hold=hold;if(L.life>=1){L.kick=.001;ev='kick';bubbles(26,.5+L.fx*.3,.46,.2);for(var i=0;i<16;i++)L.puff.push({x:.5+L.fx*(.1+Math.random()*.45),y:.74+Math.random()*.08,r:.02+Math.random()*.03,t:-Math.random()*.3})}}
    else{L.kick+=dt;var k=Math.max(0,L.kick-.16);L.off=calm?k*.9:1.7*k*k+.25*k;if(L.deep)away(dt);if(L.kick>(L.deep?GONE:1.35)&&!L.done){L.done=true;ev='done'}}
    if(L.held)L.net=Math.max(0,L.net-dt/.7);L.grip+=((L.kick>(L.deep?.7:.42)?0:L.held?1:0)-L.grip)*Math.min(1,dt*(L.kick?(L.deep?1.9:4):7));
    L.swim+=dt*(L.kick?19:2.6+L.life*7.5)*(calm?.4:1);
    L.bits.forEach(function(b){b.x+=dt*.075*b.z*(calm?.3:1);if(b.x>1.03){b.x=-.03;b.y=Math.random()}});
    for(i=L.bub.length;i--;){var b=L.bub[i];b.t+=dt;if(b.t<0)continue;b.y-=b.v*dt*(.6+b.r*40);b.x+=dt*.07+Math.sin(b.t*8+b.p)*.0008;if(b.y<L.top)L.bub.splice(i,1)}
    for(i=L.puff.length;i--;){b=L.puff[i];b.t+=dt;if(b.t<0)continue;b.x+=dt*.09;b.y-=dt*.03;b.r+=dt*.05;if(b.t>1.3)L.puff.splice(i,1)}
    return ev}

  // It bends hard, then drives off upstream, turning away from you and fading into the river
  var GONE=2.5;
  function away(dt){var k=L.kick,n=L.f.len;L.yaw=-1.34*smooth(.05,.58,k)+.62*smooth(.85,1.7,k);L.go+=((k<.12?0:k<.45?7+n*.35:k<1.2?26+n*.6:15+n*.4)*(calm?.7:1)-L.go)*Math.min(1,dt*7);var s=L.go*dt;L.px-=Math.cos(L.yaw)*s;L.pz+=Math.sin(L.yaw)*s;L.py-=s*.045*smooth(.5,1.2,k)}
  function swimmer(){var k=L.kick,m=calm?.35:1,q=L.life*L.life,c=k?Math.sin(clamp(k/.30,0,1)*PI):0,beat=k?lerp(.34,.15,smooth(.3,1.3,k)):L.held?.03+.045*q:.03,
      sway=k?0:Math.sin(L.t*1.1);
    return{x:L.px,y:L.py+(k?0:(1-L.grip)*-.25),z:L.pz,yaw:L.yaw+(k?0:sway*.05*m+(L.held?0:.10)),pitch:(k?-.07*smooth(.5,1.1,k):sway*.012*m+(L.held?0:-.03)),roll:k?.12*Math.sin(k*5)*m:(L.held?.05:.20)+Math.sin(L.t*.83+1)*.035*m,
      bend:(k?-.62*c*m:.05*Math.sin(L.t*.6)*m+(L.held?0:.10)),amp:beat*m*(k?smooth(.08,.3,k)*.9+.1:1),ph:L.swim,gill:k?.3:.5+.5*Math.sin(L.t*(L.held?4.6:3.6)),fan:k?lerp(.7,.18,smooth(0,.5,k)):.55+.16*Math.sin(L.t*1.7)*m}}

  /* The trout, bent a slice at a time: the tail swings toward you and away, so from the side it shortens, swells and changes brightness */
  var buf=null,rays=null;
  function fish(g,x,y,w,q,shade){var A=L.art.img,h=w*.4,n=o.lite()?30:56,i,W=Math.ceil(w*q*1.04),H=Math.ceil(h*q*1.1),amp=calm?.05:L.kick?.34:L.held?.06+.2*L.life*L.life:.035,pad=H*.045;
    if(!buf)buf=canvas(W,H);if(buf.width!==W||buf.height!==H){buf.width=W;buf.height=H}var b=buf.getContext('2d');b.globalCompositeOperation='source-over';b.clearRect(0,0,W,H);
    var X=0,s=A.width/n,sl=[],tot=w*q/n;
    for(i=0;i<n;i++){var t=(i+.5)/n,e=amp*Math.pow(t,1.7),ph=t*4.4-L.swim,sw=Math.sin(ph)*e,tilt=Math.cos(ph)*e*3.2,k=Math.sqrt(1/(1+tilt*tilt));var x1=Math.round(X+tot*k),x0=Math.round(X);sl.push([x0,x1-x0,1+sw*.42,tilt]);X+=tot*k}
    var gill=calm?0:Math.sin(L.t*(L.held?4.6:3.6))*.012*(1-(L.kick?1:0));
    for(i=0;i<n;i++){var a=sl[i],t2=(i+.5)/n,k2=a[2]*(1+gill*Math.exp(-Math.pow((t2-.16)/.06,2))),hh=h*q*k2;b.drawImage(A,i*s,0,Math.min(s+.6,A.width-i*s),A.height,a[0],pad+(h*q-hh)/2,a[1],hh)}
    // light: a flank turned up to the sky brightens, one turned away dims; then the glow and shade of the water around it
    b.globalCompositeOperation='source-atop';var lg=b.createLinearGradient(0,0,X,0);for(i=0;i<n;i+=2){a=sl[i];var v=clamp(a[3]*.5,-.35,.3);lg.addColorStop(clamp((a[0]+a[1]/2)/X,0,1),v>0?'rgba(255,255,244,'+(v*.7).toFixed(3)+')':'rgba(4,24,30,'+(-v).toFixed(3)+')')}b.fillStyle=lg;b.fillRect(0,0,W,H);
    var e0=L.env,wt=e0.water,q0=b.createLinearGradient(0,0,0,H);q0.addColorStop(.2,e0.night?'rgba(12,24,60,.42)':rgb(mix(wt,[225,250,235],.6),.16));q0.addColorStop(.5,e0.night?'rgba(12,24,60,.3)':rgb(wt,.1));q0.addColorStop(.85,e0.night?'rgba(8,14,40,.66)':rgb(mix(wt,[6,30,36],.5),.42));b.fillStyle=q0;b.fillRect(0,0,W,H);
    if(!e0.night&&e0.sun>.2){b.globalAlpha=.32*e0.sun;var cw=H*1.5,sh=calm?0:L.t*H*.1;for(var cx=-(sh%cw)-0;cx<W;cx+=cw)b.drawImage(lace,cx,-H*.2,cw,H*.9);b.globalAlpha=1}
    if(shade){b.setTransform(q,0,0,q,-x*q,-(y-h*.55)*q);shade(b);b.setTransform(1,0,0,1,0,0);b.globalAlpha=1}
    b.globalCompositeOperation='source-over';g.drawImage(buf,x,y-h*.55,W/q,H/q);return X/q}
  // a sprite's soft shadow: its shape, shrunk to a few pixels and blown back up
  function dusk(g,s,x,y,k,a){if(!s.sh){var c=canvas(s.box[2]*7,s.box[3]*7),z=c.getContext('2d');z.imageSmoothingQuality='high';z.drawImage(s.c,0,0,c.width,c.height);z.globalCompositeOperation='source-in';z.fillStyle='#0b1a1c';z.fillRect(0,0,c.width,c.height);s.sh=c}
    g.globalAlpha=a;for(var i=0;i<3;i++)g.drawImage(s.sh,x+(s.box[0]+.16+i*.05)*k,y+(s.box[1]+.10+i*.09)*k,s.box[2]*k,s.box[3]*k)}
  function put(g,s,x,y,k){g.drawImage(s.c,x+s.box[0]*k,y+s.box[1]*k,s.box[2]*k,s.box[3]*k)}

  /* The bag: two sets of cords winding down opposite ways, the far side first */
  function net(g,cx,y0,rx,dp,front,al){var ry=rx*.11,i,j,m=26,n=18;
    function pt(a,t){var k=Math.pow(1-Math.pow(t,8),.45)*(1-.12*t);return[cx+Math.cos(a)*rx*k,y0+Math.sin(a)*ry*(1-t)*(1-t*.5)+dp*Math.pow(t,.9)]}
    g.lineCap='round';g.lineJoin='round';[['rgba(14,26,22,',2.1,0],['rgba(120,136,108,',1,-.6]].forEach(function(c){g.strokeStyle=c[0]+((front?.5:.42)*al).toFixed(3)+')';g.lineWidth=c[1]*L.u*(front?1:.8);g.beginPath();
      for(var d=-1;d<2;d+=2)for(i=0;i<m;i++){var on=0;for(j=0;j<=n;j++){var t=j/n,a=i/m*6.2832+d*t*1.5,s=Math.sin(a)*(front?1:-1)>-.16;if(!s){on=0;continue}var p=pt(a,t);on?g.lineTo(p[0],p[1]+c[2]):g.moveTo(p[0],p[1]+c[2]);on=1}}g.stroke()});
    // bent-wood hoop
    [['#4a2811',6.4],['#9a5e2c',4.6],['#d9a05e',1.5]].forEach(function(c,k){g.globalAlpha=al;g.strokeStyle=L.env.night?rgb(mix(hex(c[0]),[14,22,50],.6)):c[0];g.lineWidth=c[1]*L.u;g.beginPath();front?g.ellipse(cx,y0-(k===2?1.4*L.u:0),rx,ry,0,0,PI):g.ellipse(cx,y0-(k===2?1.4*L.u:0),rx,ry,0,PI,2*PI);g.stroke()});g.globalAlpha=1}
  function ribbon(g,x,y,w,len,al){ // inches, printed on a strip of cloth sewn into the bottom of the bag, so it sags with it
    var k=w*.955/len,x0=x+w*.022,h=17*L.u,n=Math.ceil(len),i,a=x0-9*L.u,b=x0+n*k+9*L.u,m=(a+b)/2,sg=9*L.u,X;function at(X){var t=(X-m)/(b-a)*2;return y-sg*t*t}
    function strip(t0,t1){g.beginPath();for(i=0;i<=20;i++){X=a+(b-a)*i/20;i?g.lineTo(X,at(X)+h*t0):g.moveTo(X,at(X)+h*t0)}for(i=20;i>=0;i--){X=a+(b-a)*i/20;g.lineTo(X,at(X)+h*t1)}g.closePath()}
    var night=L.env.night,wt=L.env.water,c=night?[92,104,140]:mix([236,224,190],wt,.16),q=g.createLinearGradient(a,0,b,0);q.addColorStop(0,rgb(mix(c,[20,34,36],.45)));q.addColorStop(.16,rgb(c));q.addColorStop(.6,rgb(mix(c,[255,250,230],.25)));q.addColorStop(1,rgb(mix(c,[20,34,36],.5)));
    g.save();g.globalAlpha=al;g.fillStyle=q;strip(0,1);g.fill();g.fillStyle='rgba(8,34,38,.2)';strip(.76,1);g.fill();g.strokeStyle='rgba(20,28,24,.7)';g.lineWidth=1.1*L.u;strip(0,1);g.stroke();
    g.fillStyle='#14242a';g.textAlign='center';g.textBaseline='middle';g.font='700 '+(10*L.u).toFixed(1)+'px "National Park",system-ui,sans-serif';
    for(i=0;i<=n;i++){X=x0+i*k;var Y=at(X);g.fillRect(X-.6,Y,1.2,h*(i%5?.26:.42));if(i&&i%(k<26?5:len>14?2:1)===0)g.fillText(i,X,Y+h*.66)}g.restore()}

  // without WebGL
  function paper(g,W,H,q,e,wt0,cx,y,w,k,gy,fx){
    var B=null,roll=(L.held?0:-.035)+(calm?0:Math.sin(L.t*1.1)*.008)*(L.kick?0:1);if(L.grip>.01){B=hands(e.shirt,clamp(k*q,14,90),wt0,Math.max(9.6,(y+w*.1)/k+.6));var bx=cx-w*.115,by=y+w*.098,tx=cx+w*.268,ty=y-w*.004;tone(g,function(){put(g,B.arm,bx,by+gy,k)})}
    g.save();g.translate(cx,y);g.rotate(roll);g.translate(-cx,-y);fish(g,fx,y,w,q,B&&function(b){dusk(b,B.tips,bx,by-k*.16+(L.kick?gy:(1-ease(L.grip))*k*1.6),k,.2*L.grip);dusk(b,B.tail,tx,ty+gy,k,.22*L.grip)});g.restore();
    if(B){g.globalAlpha=L.kick?1:smooth(.55,.9,L.grip);put(g,B.tips,bx,by+(L.kick?gy:(1-ease(L.grip))*k*1.6),k);g.globalAlpha=1;put(g,B.tail,tx,ty+gy,k)}}
  function draw(g,W,H,dpr){var e=L.env,wt0=e.night?NIGHT:e.water,q=Math.min(dpr,o.lite()?1:2),t=calm?0:L.t,key=W+'x'+H,i,sun=e.night?0:e.sun,a;L.u=clamp(Math.min(W/900,H/480),.75,1.5);
    L.top=H>W?.26:.13;if(L.key!==key){L.key=key;L.bg=backdrop(W,H,Math.min(dpr,1.5),e,L.top)}if(!lace)lace=caustic();
    var tall=H>W,sz=lerp(.5,.84,smooth(7,24,L.f.len)),w=Math.min(W*(tall?.94:.9),Math.min(W,H*1.95)*(tall?Math.max(sz,.7):sz)),cx=W*.5,cy=H*(tall?.42:.435),top=H*L.top,dp=cy+w*.165-top,bob=calm?0:Math.sin(L.t*1.3)*H*.006;
    L.fx=w/W;g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1;g.drawImage(L.bg,0,0,W,H);
    // light: shafts from the surface, and the net of it moving over the stones
    if(sun>.15){if(!rays)rays=canvas(96,54);var rg=rays.getContext('2d');rg.clearRect(0,0,96,54);for(i=0;i<6;i++){var sx,sw,gr;a=(.12+.1*Math.sin(t*.5+i*2.1))*sun;sx=96*(-.1+i*.21)+Math.sin(t*.23+i)*3,sw=4+3*(i%3),gr=rg.createLinearGradient(0,54*L.top,0,52);gr.addColorStop(0,'rgba(255,250,214,'+a.toFixed(3)+')');gr.addColorStop(1,'rgba(255,250,214,0)');rg.fillStyle=gr;for(var m=0;m<3;m++){var ex=m*1.6;rg.globalAlpha=.4;rg.beginPath();rg.moveTo(sx-ex,54*L.top);rg.lineTo(sx+sw+ex,54*L.top);rg.lineTo(sx+sw*2.1+12+ex,54);rg.lineTo(sx+12-sw*.6-ex,54);rg.fill()}rg.globalAlpha=1}
      g.globalCompositeOperation='lighter';g.drawImage(rays,0,0,W,H);
      g.save();g.globalAlpha=.24*sun;for(var pass=0;pass<2;pass++){var pw=H*.75,ph=H*.32,dx=(t*(pass?9:14))%pw;for(var x=-pw-(pass?dx-pw:-dx+pw);x<W+pw;x+=pw)g.drawImage(gravelLace(),x,H*.69,pw,ph)}g.restore();g.globalCompositeOperation='source-over';g.globalAlpha=1}
    bits(g,W,H,0);
    var ny=(1-ease(L.net))*H*.5,al=ease(L.net*1.4),y=cy+bob+(1-L.grip)*H*.012*(L.held?1:1.6),k=w/Math.max(L.f.len,12.5)*lerp(1,1.12,smooth(20,34,L.f.len)),gy=(1-ease(L.grip))*-H*.75,wt1=wt0.map(function(v){return v/255}),deepPic=null;
    if(L.deep){var D=1.5*Math.max(W,H*1.6)/k,len=w*.955/k;if(L.cut!==key){L.cut=L.deep.start({art:L.art.img,shape:P.shape(L.f.seed,L.f.len),L:len,reach:(cy/k+4)*2.1,lace:lace})?key:'no'}
      deepPic=L.cut===key?L.deep.draw({W:W,H:H,dpr:Math.min(dpr,o.lite()?1.25:2),k:k,cx:cx-w*.1724,cy:y,D:D,t:t,water:wt1,grade:e.night?[.44,.52,.86]:[1,1,1].map(function(v){return v*lerp(1.04,.9,e.cloud)}),sun:sun,haze:.021,shirt:hex(e.shirt).map(function(v){return v/255}),
        fish:swimmer(),gone:L.kick?smooth(GONE-.75,GONE-.1,L.kick):0,grip:L.grip,open:smooth(.0,.24,L.kick)}):null;if(!deepPic)flatten()}
    // its shadow on the bottom
    var fx=cx-w*.5-L.off*W*.9,near=1,shx=fx+w*.56,shy=H*.86;if(deepPic){near=D/(D-L.pz);shx=cx-w*.1724+(L.px+len*.2)*k*near;shy=lerp(H*.715,H*.86,near*near)}
    var sha=g.createRadialGradient(0,0,0,0,0,1);sha.addColorStop(0,'rgba(4,18,22,'+(.42*near*(deepPic&&L.kick?1-smooth(1.2,GONE-.2,L.kick):1)).toFixed(3)+')');sha.addColorStop(1,'rgba(4,18,22,0)');g.save();g.translate(shx,shy);g.scale(w*.5*near*(deepPic?Math.max(.45,Math.cos(L.yaw)):1),H*.05*near);g.fillStyle=sha;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore();
    if(L.net>0)net(g,cx,top+H*.015+ny,w*.62,dp,false,al);
    if(L.net>0)ribbon(g,cx-w*.5,y+w*.125+ny,w,L.f.len,al);
    if(deepPic)g.drawImage(deepPic,0,0,W,H);else paper(g,W,H,q,e,wt0,cx,y,w,k,gy,fx);
    if(L.net>0)net(g,cx,top+H*.015+ny,w*.62,dp,true,al*.8);
    L.puff.forEach(function(b){if(b.t<0)return;var r=b.r*W*.9,x=b.x*W,yy=b.y*H,a=.3*(1-b.t/1.3),c=hex(e.bed),p=g.createRadialGradient(x,yy,0,x,yy,r);p.addColorStop(0,rgb(e.night?mix(c,[10,18,40],.7):c,a));p.addColorStop(1,rgb(c,0));g.fillStyle=p;g.fillRect(x-r,yy-r,r*2,r*2)});
    bits(g,W,H,1);surface(g,W,H,top,t);
    L.bub.forEach(function(b){if(b.t<0)return;var r=b.r*Math.min(W,H*1.6),x=b.x*W,y=b.y*H;g.fillStyle='rgba(225,246,244,.2)';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.strokeStyle='rgba(255,255,255,.62)';g.lineWidth=Math.max(.7,r*.16);g.stroke();g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.arc(x-r*.34,y-r*.36,r*.2,0,7);g.fill()});
    if(e.night){var lamp=g.createRadialGradient(cx,cy-H*.1,H*.05,cx,cy,H*.95);lamp.addColorStop(0,'rgba(255,222,150,.17)');lamp.addColorStop(.5,'rgba(120,150,210,.04)');lamp.addColorStop(1,'rgba(3,6,24,.6)');g.fillStyle=lamp;g.fillRect(0,0,W,H)}
    // in through a wash of white water, out the same way
    var wash=Math.max(1-L.t/.4,L.kick&&!deepPic?(L.kick-1.05)/.3:0);if(wash>0){g.fillStyle=e.night?'rgba(30,44,80,'+clamp(wash,0,1)+')':'rgba(226,242,240,'+clamp(wash,0,1)+')';g.fillRect(0,0,W,H)}}
  function tone(g,f){g.save();if(!calm||1)g.globalAlpha=.96;f();g.restore()}
  function bits(g,W,H,near){g.fillStyle=L.env.night?'rgba(200,214,240,.3)':'rgba(255,252,228,.5)';g.beginPath();L.bits.forEach(function(b){if((b.z>.95?1:0)!==near)return;var x=b.x*W,y=H*(L.top+.02)+b.y*H*.8+Math.sin(L.t*.7+b.p)*4*(calm?0:1),r=b.z*(near?1.5:.9)*L.u;g.moveTo(x+r,y);g.arc(x,y,r,0,7)});g.fill()}
  // The underside of the surface: a bright, rolling skin of light
  function surface(g,W,H,top,t){var i,n=40,a=L.env.night?.35:1,lay=[[H*.075,.0,.26],[H*.034,1.7,.45],[H*.012,3.1,.85]];
    lay.forEach(function(l,k){g.fillStyle='rgba('+(L.env.night?'150,180,240,':'240,253,246,')+(l[2]*a).toFixed(3)+')';g.beginPath();for(i=0;i<=n;i++){var x=i/n*W,y=top+wave(x,W,t,H);i?g.lineTo(x,y):g.moveTo(x,y)}for(i=n;i>=0;i--){x=i/n*W;y=top+wave(x,W,t,H)+l[0]*Math.max(.06,.5+.5*Math.sin(x/W*(17+k*9)-t*(1.6+k*.5)+l[1])*Math.cos(x/W*7+t*.6+k));g.lineTo(x,y)}g.fill()})}
  function wave(x,W,t,H){return Math.sin(x/W*11-t*1.9)*H*.006+Math.sin(x/W*23-t*2.6+1)*H*.003}

  /* A still for the logbook: the trout hanging in the water it came from. hid: not caught yet, so only its shape shows. */
  var beds={};
  function plate(fc,w,h,id,hid){var e=beds[id];if(!e){var pl=S.RIVERS.filter(function(o){return o.id===id})[0],la=root.Scene.land(pl);e=beds[id]={water:pl&&pl.water||[62,124,132],bed:la.bed,rock:la.rock,bar:la.bar,green:la.g.summer,moss:la.moss||0,night:false,cloud:.1,sun:1,seed:pl?pl.seed:5}}
    var wt=e.water;if(!e.bg){e.bg=backdrop(w,h,1.3,e,0,1.9)}
    var c=canvas(w,h),g=c.getContext('2d'),fw=fc.width,fh=fc.height,x=(w-fw)/2,y=h*.45-fh*.5,q,i;g.imageSmoothingQuality='high';g.drawImage(e.bg,0,0,w,h);
    if(!lace)lace=caustic();
    if(!hid){g.globalCompositeOperation='lighter';q=g.createLinearGradient(0,0,0,h*.95);q.addColorStop(0,'rgba(255,250,214,.03)');q.addColorStop(1,'rgba(255,250,214,0)');g.fillStyle=q;for(i=0;i<3;i++)for(var m=0;m<6;m++){var sx=w*(.06+i*.33),ex=w*.012*m;g.beginPath();g.moveTo(sx-ex,0);g.lineTo(sx+w*.05+ex,0);g.lineTo(sx+w*.17+ex*2,h);g.lineTo(sx+w*.09-ex,h);g.fill()}g.globalAlpha=.2;for(i=0;i<3;i++)g.drawImage(lace,i*h*.9,h*.74,h*.9,h*.36);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
    q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'rgba(4,18,22,.5)');q.addColorStop(1,'rgba(4,18,22,0)');g.save();g.translate(w*.53,h*.9);g.scale(w*.42,h*.09);g.fillStyle=q;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore();
    var b=fc.getContext('2d');b.globalCompositeOperation='source-atop';
    if(hid){b.fillStyle=rgb(mix(wt,[4,20,28],.80));b.fillRect(0,0,fw,fh)}
    else{q=b.createLinearGradient(0,0,0,fh);q.addColorStop(.15,rgb(mix(wt,[225,250,235],.6),.14));q.addColorStop(.5,rgb(wt,.06));q.addColorStop(.9,rgb(mix(wt,[6,30,36],.5),.36));b.fillStyle=q;b.fillRect(0,0,fw,fh);b.globalAlpha=.2;for(i=0;i<3;i++)b.drawImage(lace,i*fh*1.1,-fh*.1,fh*1.1,fh*.75);b.globalAlpha=1}
    if(hid){g.fillStyle=rgb(mix(wt,[8,40,50],.72),.66);g.fillRect(0,0,w,h);g.globalAlpha=.8}g.drawImage(fc,x,y);g.globalAlpha=1;fc.width=fc.height=0;return c}
  return{plate:plate,start:start,step:step,draw:draw,end:function(){if(L&&L.deep)L.deep.end();L=null;if(buf)buf.width=buf.height=1},get on(){return L},warm:function(){if(!lace)lace=caustic()}}}
var still=null;root.Landing={make:make,portrait:portrait,plate:function(){still=still||make({calm:true,lite:function(){return false}});return still.plate.apply(0,arguments)}};
})(this);
