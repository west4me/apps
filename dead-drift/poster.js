/* Dead Drift: the catch. Your trout comes up out of the water in front of the very bank you've been casting at (view.js paints it), hangs there dripping while a
   ruler counts its inches, and waits for you to let it go. The trout is the same painting the logbook shows. game.js says when to start and what a press does. */
(function(root){
'use strict';
var S=root.Sim,P=root.Fish,clamp=S.clamp,lerp=S.lerp,smooth=S.smooth,PI=Math.PI;
function mix(a,b,t){return[0,1,2].map(function(i){return a[i]+(b[i]-a[i])*t})}
function ink(c,a){return'rgba('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+','+(a===undefined?1:clamp(a,0,1).toFixed(3))+')'}
function canvas(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c}
// settles a little past where it's going, then comes back
function back(t){t=clamp(t,0,1)-1;return 1+t*t*(2.3*t+1.3)}
function out(t){t=1-clamp(t,0,1);return 1-Math.pow(t,2.2)}
var DIM='brightness(.82) saturate(.85)',LOOK=1.35,INK='#14242a',PAPER='#f4ecd6',SKIM=.70; // SKIM: from here down the picture is all river, and it moves

// A picture from the worker, handed to the graphics card once. dim: how things look after dark, worked out here and not again for every slice of every frame
function own(im,dim){var c=canvas(im.width,im.height),g=c.getContext('2d');if(dim)g.filter=dim;g.drawImage(im,0,0);g.filter='none';if(im.close)im.close();return c}

function make(o){ // o.calm
  var L=null,calm=o.calm;
  function start(e){ // f, art: the trout's portrait, view: the job from Landing.view (both may still be on their way), water, night, seed
    L={e:e,f:e.f,t:e.from?-.16:0,held:false,armed:false,press:0,drops:[],drip:[],nd:.9,hit:0,img:null,soft:null,seen:0};var r=S.rng(e.f.seed||3);
    for(var i=0;i<46;i++)L.drops.push({a:-2.75+r()*2.3,v:.30+r()*.85,r:.0022+r()*r()*.0085,t:.15+r()*.22,x:(r()-.5)*.24});return L}

  /* down is whether a thumb or key is on the glass at all. The one that was pulling the fish in is usually still there, so nothing counts until you've
     had a look at the fish, lifted it, and pressed again; and a stray tap isn't a hold.
     Returns '' or what just happened: 'splash' (it leaves the water), 'tick' (an inch goes by on the ruler), 'ready' (a press counts from now on) or 'held' */
  function step(dt,hold,down){var ev='';L.t+=dt;if(!L.hit&&L.t>.16){L.hit=1;ev='splash'}var n=Math.floor(run()*L.f.len);if(n>(L.n||0)){L.n=n;ev='tick'}
    if(L.img)L.seen+=dt;
    // it keeps dripping, slower and slower
    if(!calm){if(L.t>L.nd){L.nd=L.t+.10+L.t*.05;L.drip.push({s:Math.random(),t:0})}L.drip.forEach(function(q){q.t+=dt});if(L.drip.length&&L.drip[0].t>1.5)L.drip.shift()}
    if(!L.armed){hold=false;if(L.t>LOOK&&!down){L.armed=true;ev='ready'}}L.press=hold?L.press+dt:0;if(!L.held&&L.press>=.2){L.held=true;ev='held'}return ev}
  function run(){return calm?smooth(.2,.5,L.t):smooth(.80,1.30,L.t)}

  // The view, once it's painted; if the worker couldn't, it's painted here. soft: the same out of focus, for a moment behind the fish
  function scene(){var v=L.e.view;if(L.img||!v)return;if(!v.img&&v.lost&&v.p){try{var c=root.View.paint(v.p);v.img=c}catch(x){}v.p=null}
    if(v.img){L.img=own(v.img);v.img=null;var s=canvas(L.img.width/7,L.img.height/7),g=s.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(L.img,0,0,s.width,s.height);L.soft=s;if(L.t<.06)L.seen=1}}
  function cover(g,im,W,H,z,dy){var k=Math.max(W/im.width,H/im.height)*z,w=im.width*k,h=im.height*k;g.drawImage(im,(W-w)/2,(H-h)/2+dy,w,h)}

  function draw(g,W,H,dpr){var e=L.e,t=L.t,tall=H>W,i,n=L.f.len,nt=e.night,cx=W*.5,x,y,wt=nt?mix(e.water,[12,28,64],.72):mix(e.water,[24,72,84],.45),hi=nt?[150,180,226]:[238,248,244],idle=calm?0:t;scene();if(!L.trout&&e.art&&e.art.img){L.trout=own(e.art.img,nt&&DIM);e.art.img=null;e.art.lost=true}if(!L.trout&&(!e.art||e.art.lost||t>.05))L.trout=own(P.paint(1000,L.f.sp,L.f.seed,L.f.morph||'',n),nt&&DIM);
    var w=(tall?Math.min(W*.86,H*.6):Math.min(W*.66,H*1.42))*lerp(.80,1,smooth(7,24,n)),fy=H*(tall?.50:.405),wy=H*(tall?.80:.80); // wy: where it comes out of the water
    g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    // you straighten up with it: the river drops away a little and settles
    var up=calm?1:back((t+.05)/.5),z=1.02+(1-up)*.05,dy=(1-up)*-H*.03,q=g.createLinearGradient(0,0,0,H);
    if(!L.img||L.seen<.3){q.addColorStop(0,ink(nt?[30,46,86]:[176,204,212]));q.addColorStop(.6,ink(nt?[18,34,60]:mix(wt,[120,150,130],.5)));q.addColorStop(.68,ink(wt));q.addColorStop(1,ink(mix(wt,[6,24,30],.5)));g.fillStyle=q;g.fillRect(0,0,W,H)}
    if(L.img){g.imageSmoothingQuality='medium';
      // once the focus has settled, sharp and soft are the same mix from then on, so they're mixed once
      var fo=(calm?.35:.75*smooth(.12,.5,t)-.42*smooth(1.0,2.2,t)),still=L.seen>.3&&(calm||t>2.2);if(still&&!L.set){L.set=canvas(L.img.width,L.img.height);var gs=L.set.getContext('2d');gs.imageSmoothingQuality='high';gs.drawImage(L.img,0,0);gs.globalAlpha=fo;gs.drawImage(L.soft,0,0,L.set.width,L.set.height)}
      var bg=still?L.set:L.img;g.globalAlpha=calm?1:clamp(L.seen/.25,0,1);cover(g,bg,W,H,z,dy);
      if(!calm){ // the river keeps moving: strips of it slide, more the nearer they are
        var k=Math.max(W/L.img.width,H/L.img.height)*z,iw=L.img.width*k,ih=L.img.height*k,x0=(W-iw)/2,y0=(H-ih)/2+dy,m=34,sh=(H-H*SKIM)/m;
        for(i=0;i<m;i++){y=H*SKIM+i*sh;var a=smooth(0,9,i),s=(Math.sin(i*.9-idle*2.1)*1.2+Math.sin(i*2.3+idle*1.5)*.8)*a*W/860*(.6+i/m);g.drawImage(bg,0,(y-y0)/k,L.img.width,sh/k+1/k,x0+s,y,iw,sh+1)}}
      // focus pulls to the trout as it comes up, and eases back once you've seen it
      if(!still&&fo>0){g.globalAlpha=fo;cover(g,L.soft,W,H,z,dy);g.globalAlpha=1}g.imageSmoothingQuality='high'}
    g.globalAlpha=1;
    // light behind it, brightest as it breaks out
    var pop=calm?0:Math.exp(-Math.pow((t-.30)/.13,2));q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,ink(nt?[120,156,220]:[255,250,226],.34+.4*pop));q.addColorStop(.55,ink(nt?[120,156,220]:[255,250,226],.16+.2*pop));q.addColorStop(1,'rgba(255,250,226,0)');g.save();g.translate(cx,fy);g.scale(w*.72,H*.42);g.fillStyle=q;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore();

    var p=calm?1:clamp((t-.10)/.80,0,1),b0=back(p),ex=cx+w*.20,ey=wy,X=lerp(ex+w*.05,cx-w*.035,out(p)),Y=lerp(ey+w*.34,fy,back(clamp(p*1.12,0,1)))+Math.sin(idle*1.25)*H*.006,ang=lerp(1.15,P.TIP,b0)+Math.sin(idle*1.1)*.012,bend=calm?P.CURL:lerp(1.05,P.CURL,out(p))-.42*Math.sin(p*PI)*Math.sin(p*PI)+.035*Math.sin(idle*1.4),amp=calm?0:.10+.55*(1-p),len=w*(calm?1:lerp(.72,1,out(p))),beat=t*(p<1?26:4.2);
    // before anything shows, the water humps up over it
    if(!calm&&t<.34){var hu=Math.sin(clamp((t+.06)/.40,0,1)*PI);q=g.createRadialGradient(0,-.35,0,0,0,1);q.addColorStop(0,ink(hi,.55*hu));q.addColorStop(.5,ink(wt,.55*hu));q.addColorStop(1,ink(wt,0));g.save();g.translate(ex,ey);g.scale(w*.34,H*.085);g.fillStyle=q;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore()}
    // rings running out from the hole it left, flat on the water
    if(!calm&&t>.14)for(i=0;i<5;i++){var rr=clamp((t-.14-i*.10)/1.15,0,1);if(rr<=0||rr>=1)continue;var rx=w*(.05+.50*out(rr)),ry=rx*.17;[[1.5,mix(wt,[4,20,26],.6),.5,H*.004],[1,hi,.85,0]].forEach(function(l){g.strokeStyle=ink(l[1],(1-rr)*l[2]);g.lineWidth=H*.0075*l[0]*(1-rr*.75);g.beginPath();g.ellipse(ex,ey+l[3],rx,ry,0,0,7);g.stroke()})}
    // foam where it broke through, thinning as it spreads
    if(!calm&&t>.14&&t<2.6){var fr=S.rng(L.f.seed+9),fa=smooth(.14,.22,t)*(1-smooth(.7,2.6,t));for(i=0;i<70;i++){var fa0=fr()*6.283,fd=Math.sqrt(fr())*(.07+.17*out((t-.14)/1.6)),fs=w*(.004+fr()*.013);g.fillStyle=ink(hi,fa*(.25+fr()*.5));g.beginPath();g.ellipse(ex+Math.cos(fa0)*fd*w,ey+Math.sin(fa0)*fd*w*.19,fs,fs*.42,0,0,7);g.fill()}}
    if(L.trout){
      // its reflection, broken by the ripples
      if(p>.55){var ra=(nt?.10:.17)*smooth(.55,1,p);g.save();g.beginPath();g.rect(0,H*.79,W,H);g.clip();var mq=.35,mw=w*1.3*mq,mh=w*.7*mq;if(!L.glass)L.glass=canvas(mw,mh);var gc=L.glass.getContext('2d');gc.setTransform(1,0,0,1,0,0);gc.clearRect(0,0,L.glass.width,L.glass.height);gc.translate(mw*.44,mh*.5);gc.scale(mq,-mq);gc.rotate(ang);P.bent(gc,L.trout,len,bend,beat,amp);g.globalAlpha=ra;
        for(i=0;i<14;i++)g.drawImage(L.glass,0,i/14*L.glass.height,L.glass.width,L.glass.height/14,X-w*1.3*.44+Math.sin(i*1.1+idle*2.6)*w*.008,H*.80+i*w*.7*.42/14,w*1.3,w*.7*.42/14+1);g.restore()}
      // the trout: gathers under the water, bursts out curled, sails up, and unrolls to hang there
      g.save();if(p<.5){g.beginPath();g.rect(-W,-H,W*3,H+ey+H*.02);g.clip()}
      if(calm)g.globalAlpha=smooth(0,.25,t);g.translate(X,Y);g.rotate(ang);P.bent(g,L.trout,len,bend,beat,amp);g.restore()}
    // water thrown up by it: beads that catch the light, streaked while they're quick
    if(!calm){L.drops.forEach(function(d,i){var s=t-d.t;if(s<0||s>1.05)return;var u=ex+d.x*w+Math.cos(d.a)*d.v*w*.72*s*1.7,v=ey-H*.02+Math.sin(d.a)*d.v*H*1.75*s+H*1.62*s*s;if(v>ey+H*.03)return;bead(u,v,Math.cos(d.a)*d.v*1.2*w,(Math.sin(d.a)*d.v*1.75+3.24*s)*H,d.r*w*(1-.3*s),1)});
      // and what runs off its belly afterward, each with a small ring where it lands
      L.drip.forEach(function(d){var bx=X+(d.s-.42)*w*.70,by=Y+w*(.10-.05*Math.abs(d.s-.4)),v=by+H*1.5*d.t*d.t,land=Math.sqrt(Math.max(0,(wy+H*.03-by)/(H*1.5)));if(d.t<land)bead(bx,v,0,H*3*d.t,w*.0034,.9);else{var a=(d.t-land)/.6;if(a<1){g.strokeStyle=ink(hi,(1-a)*.7);g.lineWidth=H*.003;g.beginPath();g.ellipse(bx,wy+H*.03,w*.05*out(a),w*.05*out(a)*.2,0,0,7);g.stroke()}}})}
    function bead(u,v,vx,vy,r,al){var sp=Math.hypot(vx,vy)/H,l=r*(1+Math.min(3.2,sp*1.5));g.save();g.translate(u,v);g.rotate(Math.atan2(vy,vx));g.fillStyle=ink(mix(wt,hi,.72),al*.92);g.beginPath();g.moveTo(-l*1.5,0);g.quadraticCurveTo(-r*.3,-r,r*.35,-r*.9);g.arc(r*.35,0,r*.9,-PI/2,PI/2);g.quadraticCurveTo(-r*.3,r,-l*1.5,0);g.fill();g.restore();g.fillStyle='rgba(255,255,255,'+(al*(nt?.6:.95))+')';g.beginPath();g.arc(u-r*.25,v-r*.3,r*.36,0,7);g.fill()}
    // the ruler
    var u0=run();if(u0>0){var rw=w,x0=cx-w*.455,k1=rw/n,ry0=fy+w*(tall?.27:.205),rh=clamp(H*.052,17,26),x9=x0+rw*u0;g.save();g.beginPath();g.rect(x0-9,ry0-2,rw*u0+18,rh+4);g.clip();g.fillStyle=PAPER;g.fillRect(x0-7,ry0,rw+14,rh);g.fillStyle=INK;g.textAlign='center';g.textBaseline='alphabetic';var fz=clamp(rh*.56,10,15);g.font='700 '+fz+'px "Hanken Grotesk",system-ui,sans-serif';
        var ev=k1<fz*1.75?(k1<fz*.75?5:2):1;for(i=0;i<=n+.001;i++){x=x0+i*k1;g.fillRect(x-.75,ry0,1.5,rh*(i%ev?.24:.36));if(i&&i%ev===0&&x<x0+rw-3)g.fillText(i,x,ry0+rh*.90)}g.restore();
      // the end mark drops from the tail to the ruler
      g.fillStyle='#d8482f';g.fillRect(x9-1.5,ry0-rh*.55*smooth(.1,1,u0),3,rh*1.55)}
    // darker at the foot, where the words are
    q=g.createLinearGradient(0,H*.72,0,H);q.addColorStop(0,'rgba(5,22,28,0)');q.addColorStop(1,'rgba(5,22,28,.55)');g.fillStyle=q;g.fillRect(0,H*.72,W,H*.28);
    // you lean in over the net, and that melts into this
    if(e.from){var fa9=1-smooth(-.12,.20,t);if(fa9<=0)e.from=null;else{var fz9=1+.55*Math.pow(clamp((t+.16)/.36,0,1),1.6),ax=e.from.at.x,ay=e.from.at.y;g.globalAlpha=fa9;g.drawImage(e.from,ax-ax*fz9,ay-ay*fz9,W*fz9,H*fz9);g.globalAlpha=1}}}
  return{start:start,step:step,draw:draw,end:function(){if(L)[L.img,L.soft,L.set,L.trout,L.glass].forEach(function(c){if(c)c.width=c.height=0});L=null},get on(){return L}}}
root.Poster={make:make};
})(this);
