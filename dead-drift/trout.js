/* Dead Drift: trout seen through the water, and the marks they leave when they come up to eat.
   It only draws and moves the drawing. Where a fish lives and what it will eat is in sim.js and game.js. */
(function(root){
'use strict';
var S=root.Sim,P=root.Fish,PI=Math.PI;
function hex(h){return Array.isArray(h)?h:[1,3,5].map(function(i){return parseInt(h.substr(i,2),16)})}
function mix(a,b,t){return[0,1,2].map(function(i){return a[i]+(b[i]-a[i])*t})}
function rgba(c,a){return'rgba('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+','+S.clamp(a,0,1).toFixed(3)+')'}

/* ---------- Color ---------- */
var BACK={brown:[52,42,20],rainbow:[28,44,36],brook:[16,32,28],cutthroat:[64,54,22],golden:[112,84,24],mccloud:[34,52,26],cutbow:[46,50,26],tiger:[50,36,16],apache:[86,76,24],gila:[92,66,24],greenback:[50,56,24],coastal:[44,48,22],dolly:[30,42,36],steelhead:[46,62,70]};
var coats={};
// back: seen from above, side: the flank that shows when it rolls, top and lip: the head out of the water
function coat(f){var k=f.sp+(f.morph==='albino'?'!':'');if(coats[k])return coats[k];
  if(f.morph==='albino')return coats[k]={back:[246,220,150],side:[255,244,222],band:[244,170,140],top:[244,212,146],lip:[255,240,214],spot:null};
  var o=P.SP[f.sp],b=o.like?P.SP[o.like]:o,rk=o.like||f.sp,red=o.red||(rk==='rainbow'?'#c9606a':null);
  return coats[k]={back:BACK[f.sp],side:hex(o.ramp[4][1]),band:red?hex(red):hex(o.ramp[3][1]),top:mix(hex(o.head||b.head),hex(o.ramp[0][1]),.45),lip:hex(o.ramp[4][1]),spot:rk==='brook'?[214,206,150]:[10,14,10]}}

/* ---------- Movement ----------
   f.m is where the drawing is: it glides after the fish's real spot, leans into turns, and flashes its side when it swings hard. */
function motion(f,dt,rate,calm){var m=f.m,tx=f.x,ty=f.y;
  if(!m||Math.abs(m.x-tx)+Math.abs(m.y-ty)>90)m=f.m={x:tx,y:ty,a:0,ph:f.ph||0,fl:0,side:1,ox:0,next:2+Math.random()*7,hold:0,h:null};
  // Between bites it slides over to pick something off the bottom, then back to its lane
  if(!calm&&f.state==='feed'&&!(f.up>0)){if(m.hold>0){m.hold-=dt;if(m.hold<=0)m.ox=0}else if((m.next-=dt)<0){m.next=5+Math.random()*9;m.hold=.55+Math.random()*.4;m.ox=(Math.random()<.5?-1:1)*(4+Math.random()*4)}}else m.ox=m.hold=0;
  var quick=f.up>.5||f.state==='take',k=1-Math.exp(-dt*(quick?14:5)),dy=(ty+m.ox-m.y)*k,want=S.clamp(-dy/dt/60,-.62,.62),da=(want-m.a)*Math.min(1,dt*8);
  m.x+=(tx-m.x)*k;m.y+=dy;m.a+=da;m.ph+=dt*(calm?.4:1)*(rate+Math.min(7,Math.abs(dy/dt)*.2));flash(m,da/dt,dt,1.1)}
// A hooked fish: turn its head toward where it's going instead of snapping there
function swing(f,h,dt,rate,calm){var m=f.m||(f.m={x:0,y:0,a:0,ph:0,fl:0,side:1,ox:0,next:5,hold:0,h:null});if(m.h===null)m.h=h;var d=Math.atan2(Math.sin(h-m.h),Math.cos(h-m.h)),da=d*Math.min(1,dt*9);m.h+=da;m.ph+=dt*rate*(calm?.4:1);flash(m,da/dt,dt,3.2);return m}
function flash(m,w,dt,full){var q=S.smooth(.45,1,Math.abs(w)/full);m.fl=Math.max(m.fl-dt*2.6,0);if(q>m.fl){m.fl+=(q-m.fl)*Math.min(1,dt*16);m.side=w>0?1:-1}}

/* ---------- The fish ---------- */
var N=13,X=new Float32Array(N),Y=new Float32Array(N),NX=new Float32Array(N),NY=new Float32Array(N),HW=new Float32Array(N);
// Bend the spine: a wave that runs from a steady head to a loose tail. The head is at -.42 of the length, the tail fan starts at .36.
function bend(L,ph,amp){var i,t;for(i=0;i<N;i++){t=i/(N-1);X[i]=L*(-.42+.78*t);Y[i]=L*amp*(.010+.078*t*t)*Math.sin(ph-t*3.3);HW[i]=L*.9*P.girth(t)*(1-.18*S.smooth(.2,.6,t))}
  HW[0]=L*.012;for(i=0;i<N;i++){var a=Math.max(0,i-1),b=Math.min(N-1,i+1),dx=X[b]-X[a],dy=Y[b]-Y[a],d=Math.hypot(dx,dy)||1;NX[i]=-dy/d;NY[i]=dx/d}}
function edge(g,sd,from,to,k,add){var st=from<to?1:-1,i,x,y,px,py;for(i=from;i!==to+st;i+=st){x=X[i]+NX[i]*sd*(HW[i]*k+add);y=Y[i]+NY[i]*sd*(HW[i]*k+add);if(i!==from)g.quadraticCurveTo(px,py,(px+x)/2,(py+y)/2);px=x;py=y}g.lineTo(px,py)}
function body(g,k,add){g.beginPath();g.moveTo(X[0]-(add||0),Y[0]);edge(g,-1,0,N-1,k,add||0);edge(g,1,N-1,0,k,add||0);g.closePath()}
function tail(g,L,ph,amp,add){var e=N-1,dx=X[e]-X[e-1],dy=Y[e]-Y[e-1]+L*amp*.03*Math.sin(ph-4),d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;var w=-HW[e]*.8-add,l=L*.165+add,s=-L*.105-add,x=X[e]-dx*L*.02,y=Y[e]-dy*L*.02;
  g.moveTo(x-dy*w,y+dx*w);g.quadraticCurveTo(x+dx*l*.5-dy*s*.6,y+dy*l*.5+dx*s*.6,x+dx*l-dy*s,y+dy*l+dx*s);g.quadraticCurveTo(x+dx*l*.72,y+dy*l*.72,x+dx*l+dy*s,y+dy*l-dx*s);g.quadraticCurveTo(x+dx*l*.5+dy*s*.6,y+dy*l*.5-dx*s*.6,x+dy*w,y-dx*w)}
// a fin swept back from station i
function fin(g,L,i,sd,len,wide){var x=X[i]+NX[i]*sd*HW[i]*.7,y=Y[i]+NY[i]*sd*HW[i]*.7,tx=NY[i],ty=-NX[i];g.moveTo(x,y);g.quadraticCurveTo(x+NX[i]*sd*L*len,y+NY[i]*sd*L*len,x+NX[i]*sd*L*len+tx*L*len*.95,y+NY[i]*sd*L*len+ty*L*len*.95);g.quadraticCurveTo(x+tx*L*wide*1.3+NX[i]*sd*L*len*.3,y+ty*L*wide*1.3+NY[i]*sd*L*len*.3,x+tx*L*wide,y+ty*L*wide)}

/* A piebald's bare skin: the same ragged map as in its portrait, looked down on and bent along the swimming fish. It's skin and not paint, so it's the
   color of cream seen through the river, it darkens toward the sides as the back curves away, and it's only there where the pigment isn't. */
var pies={},PX=132,PY=26;
function pelt(f){var c=pies[f.seed];if(c)return c;var at=P.pied(f.seed),im,x,i,j,q,s,t,up;c=pies[f.seed]=document.createElement('canvas');c.width=PX;c.height=PY;x=c.getContext('2d',{willReadFrequently:true});im=x.createImageData(PX,PY);
  for(i=0;i<PX;i++)for(j=0;j<PY;j++){t=(i+.5)/PX;s=(j+.5)/PY*2-1;up=Math.sqrt(1-s*s);q=(j*PX+i)*4;var li=.60+.42*Math.pow(up,.8);
    im.data[q]=238*li;im.data[q+1]=219*li;im.data[q+2]=(188+8*up)*li;im.data[q+3]=255*at(.01+t*.86,-.095+(1-up)*.055*(s<0?-1:1)+s*.022)*S.smooth(.015,.07,t)}
  x.putImageData(im,0,0);return c}
// Laid out whole on a sheet of its own first, or the slices would show where they overlap
var sheet=null;
function patches(g,f,L,a,o){var c=pelt(f),n=(N-1)*3,i,k,q,z=Math.min(4,Math.max(1,o.px||1)),W=Math.ceil(L*1.1*z),H=Math.ceil(L*.5*z),h,sw=PX/n;
  if(!sheet)sheet=document.createElement('canvas');if(sheet.width<W||sheet.height<H){sheet.width=Math.max(W,sheet.width);sheet.height=Math.max(H,sheet.height)}
  h=sheet.getContext('2d');h.setTransform(1,0,0,1,0,0);h.clearRect(0,0,sheet.width,sheet.height);h.setTransform(z,0,0,z,W/2,H/2);
  function pt(e,A){q=Math.min(N-2,e|0);k=e-q;return A[q]+(A[q+1]-A[q])*k}
  for(i=n-1;i>=0;i--){var e=(i+.5)/3,w=pt(e,HW),dx=pt((i+1)/3,X)-pt(i/3,X),dy=pt((i+1)/3,Y)-pt(i/3,Y),l=Math.hypot(dx,dy),b=.18,s0=Math.max(0,i-b)*sw,s1=Math.min(n,i+1+b)*sw;h.save();h.translate(pt(e,X),pt(e,Y));h.rotate(Math.atan2(dy,dx));h.drawImage(c,s0,0,s1-s0,PY,(s0/sw-i-.5)*l,-w,(s1-s0)/sw*l,w*2);h.restore()}
  g.save();body(g,.97);g.clip();g.globalAlpha*=Math.min(1,a*(o.night?.5:.86));g.drawImage(sheet,0,0,W,H,-W/2/z,-H/2/z,W/z,H/z);g.restore()}
/* o: L drawn length, a how solid it looks, ang, ph and amp for the swim, fl and side for the flash, up 0-1 toward the surface,
   clear (glasses), lens and over (how well the glasses are working and how deep the water is, so it stands out from the bottom), lite, night, px screen pixels per river unit */
function draw(g,u,v,f,o){var L=o.L,c=coat(f),al=f.morph==='albino',a=al?Math.min(1,o.a*1.35):o.a,i,b=al?c.back:mix(c.back,[0,0,0],.35*o.clear),big=L*o.px>30,ln=al?0:o.lens||0,dp=S.smooth(.42,.78,o.over||0);
  // through the glasses: a dark back and a hard shadow over pale stones, a lit back and a pale edge over dark water
  if(ln)b=mix(mix(b,[14,16,10],.5*ln*(1-dp)),mix(c.back,c.side,.5),.8*ln*dp);
  bend(L,o.ph,o.amp);
  g.save();g.translate(u,v);
  if(!o.lite){ // its shadow on the streambed, soft at the edges, pulling away from the fish as it comes up
    // It stays close under the fish and has no hard edge or fins, or it reads as a second fish. Rising pulls the two apart, and the shadow spreads and fades.
    var far=(1.1+L*.05)*(1+1.1*o.up),sa=o.a*(o.night?.08:.13)*(1-.55*o.up)*(1+.8*ln*(1-dp)),sp=1+.7*o.up;g.save();g.translate(far*.85,far);g.rotate(o.ang);g.strokeStyle='rgba(2,14,20,'+sa.toFixed(3)+')';g.lineCap=g.lineJoin='round';
    for(i=0;i<5;i++){var i1=Math.round((N-1)*(.94-.12*i)),k;g.lineWidth=L*(.085+.026*(4-i)*sp);g.beginPath();for(k=Math.round((N-1)*.12);k<=i1;k++)k===Math.round((N-1)*.12)?g.moveTo(X[k],Y[k]):g.lineTo(X[k],Y[k]);g.stroke()}g.restore()}
  g.rotate(o.ang);
  // fins and tail, thinner than the body so the bottom shows through
  g.fillStyle=rgba(mix(b,c.side,.12),a*.72);g.beginPath();fin(g,L,3,-1,.075,.05);fin(g,L,3,1,.075,.05);fin(g,L,7,-1,.05,.045);fin(g,L,7,1,.05,.045);g.fill();
  g.beginPath();tail(g,L,o.ph,o.amp,0);g.fill();
  // flanks, then a darker back laid down the middle
  g.fillStyle=rgba(mix(b,c.side,.16+.12*o.clear),a);body(g,1);g.fill();
  g.strokeStyle='rgba(236,242,214,'+((.1+.24*o.clear)*(1-.4*ln)*Math.min(1,o.a*1.2)).toFixed(3)+')';g.lineWidth=.8+.4*o.clear;g.stroke();
  var dk=al?mix(b,[196,150,80],.5):mix(b,[2,12,16],.45);g.fillStyle=rgba(dk,a*.45*(1-.45*ln*dp));body(g,.78);g.fill();body(g,.5);g.fill();
  if(f.morph==='piebald')patches(g,f,L,a,o);
  if(big&&c.spot&&!o.lite){var r=f.seed%997+3,pi=f.morph==='piebald'?P.pied(f.seed):null;g.fillStyle=rgba(c.spot,a*.5*(.4+.6*o.clear));g.beginPath();for(i=0;i<16;i++){r=(r*131+17)%997;var n=2+r%9,s=(r%200)/100-1,q=L*(.0065+(r%5)*.0012),x=X[n]+NX[n]*s*HW[n]*.72+L*.05*((r%31)/31-.5),y=Y[n]+NY[n]*s*HW[n]*.72;if(pi&&pi((n/(N-1))*.86+.01+.05*((r%31)/31-.5),-.095+s*.03)>.3)continue;g.moveTo(x+q,y);g.arc(x,y,q,0,6.3)}g.fill()}
  // the flash: it rolls, and for a moment you see its bright side
  if(o.fl>.03){var fa=o.fl*(.5+.5*o.clear)*(o.night?.55:1),sd=o.side;g.fillStyle=rgba(mix(c.side,[255,255,255],.35),fa*.95);side(g,sd,.1,1.02);g.fill();g.fillStyle=rgba(c.band,fa*.75);side(g,sd,.34,.62);g.fill();
    if(!o.lite){g.strokeStyle='rgba(255,255,255,'+(fa*.8).toFixed(3)+')';g.lineWidth=Math.max(.8,L*.026);g.lineCap='round';g.beginPath();edge(g,sd,3,8,.8,0);g.stroke()}}
  g.restore()}
function side(g,sd,k0,k1){g.beginPath();g.moveTo(X[1]+NX[1]*sd*HW[1]*k0,Y[1]+NY[1]*sd*HW[1]*k0);edge(g,sd,1,N-1,k1,0);edge(g,sd,N-1,1,k0,0);g.closePath()}

/* ---------- Close enough to see its spots ----------
   When you let one go you're right over it, so it wears the skin from its own portrait, seen from above: the picture is wrapped over the
   back and looked down on. img is that picture. */
function wide(t){return t<.2?S.lerp(.80,.64,S.smooth(0,.2,t)):t<.6?.64-.05*S.smooth(.3,.6,t):S.lerp(.59,.22,S.smooth(.6,.89,t))}
var PW=720,PH=200,HALF=.10;
function plate(f,img){
  var c=document.createElement('canvas'),w=1024,h=Math.round(1024*img.height/img.width),x=c.getContext('2d',{willReadFrequently:true}),A,D,im,sp=P.shape(f.seed,f.len),i,j,k,al=f.morph==='albino',sum=[0,0,0],n=0;
  c.width=w;c.height=h;x.drawImage(img,0,0,w,h);A=x.getImageData(0,0,w,h).data;c.width=PW;c.height=PH;im=x.createImageData(PW,PH);D=im.data;
  for(i=0;i<PW;i++){var t=.002+.884*(i+.5)/PW,H=(sp.top(t)-sp.bot(t))/2,W=H*wide(t),m=(sp.top(t)+sp.bot(t))/2,d=H;
    for(j=0;j<PH;j++){var q=((j+.5)/PH*2-1)*HALF/W,a=Math.abs(q),o=(j*PW+i)*4;if(a>1.02)continue;
      var ph=Math.asin(Math.min(1,a)),r=ph<.55?.55+(.55-ph)*.8:ph,y=m+d*Math.cos(r),u=(.022+t*.955)*w,v=(.202-y*.955)/.8*h,x0=S.clamp(u|0,0,w-2),y0=S.clamp(v|0,0,h-2),fx=u-x0,fy=v-y0,C=[0,0,0],z=0;
      for(k=0;k<4;k++){var e=((y0+(k>>1))*w+x0+(k&1))*4,b=(k&1?fx:1-fx)*(k>>1?fy:1-fy)*A[e+3];z+=b;C[0]+=A[e]*b;C[1]+=A[e+1]*b;C[2]+=A[e+2]*b}
      if(!z)continue;var up=Math.sqrt(Math.max(0,1-a*a)),li=(.60+.86*Math.pow(up,.7))*(1-(al?.2:.24)*S.smooth(.55,.05,a))*(1+.16*Math.exp(-Math.pow((q+.34)/.16,2)));
      var g0=(C[0]+C[1]+C[2])/3;for(k=0;k<3;k++){D[o+k]=(al?C[k]:g0+(C[k]-g0)*1.18)/z*li;if(i>PW*.5&&a>.5&&a<.8)sum[k]+=C[k]/z}if(i>PW*.5&&a>.5&&a<.8)n++;D[o+3]=255*S.clamp((1-a)*W/HALF*PH*.5+.5,0,1)}}
  x.putImageData(im,0,0);
  // eyes, just showing at the edges of the head
  [-1,1].forEach(function(s){var t=.082,W=(sp.top(t)-sp.bot(t))/2*wide(t),ex=t/.884*PW,ey=PH/2+s*W*.86/HALF*PH/2;x.fillStyle=al?'#f0b0a0':'#a8894a';x.beginPath();x.ellipse(ex,ey,8,4.6,0,0,7);x.fill();x.fillStyle=al?'#c02a30':'#0a0c0a';x.beginPath();x.ellipse(ex,ey+s*.6,5,3.6,0,0,7);x.fill()});
  // that canvas lives with the processor, and drawing from it would send it to the graphics card again for every slice of every frame. This copy goes over once
  var b=document.createElement('canvas');b.width=PW;b.height=PH;b.getContext('2d').drawImage(c,0,0);c.width=c.height=0;c=b;
  return{c:c,fin:sum.map(function(q){return q/Math.max(1,n)})}}
var pad=null;
// o: as in draw, and deep 0-1 (how far down it is), water its color
function near(g,u,v,p,o){var L=o.L,q=Math.min(4,o.px),n=Math.ceil(L*1.25*q),m=Math.ceil(L*.62*q),x,i,k=o.night?.5:1,X0=n*.5,Y0=m*.5,sl=48,F=p.fin.map(function(c){return c*.8}),cu=o.curl||0;
  if(!pad)pad=document.createElement('canvas');if(pad.width<n||pad.height<m){pad.width=Math.max(pad.width,n);pad.height=Math.max(pad.height,m)}x=pad.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.clearRect(0,0,pad.width,pad.height);x.setTransform(q,0,0,q,X0,Y0);
  function at(t){var a=.0705*t*t+.009;return[L*(-.03+(-.39+.78*t)*(1-.35*cu*cu)),L*(o.amp*a*Math.sin(o.ph-t*3.3)+cu*(1.35*(t-.46)*(t-.46)-.13))]}
  function dir(t){var a=at(t-.02),b=at(t+.02);return Math.atan2(b[1]-a[1],b[0]-a[0])}
  // fins under the body: the front pair held out like wings when it's slow, folded back at speed
  function pair(t,out,len,w){var c=at(t),a=dir(t),s;for(s=-1;s<2;s+=2){x.save();x.translate(c[0],c[1]);x.rotate(a);x.scale(1,s);x.translate(0,L*out);x.rotate(S.lerp(.95,.28,o.fast)+Math.sin(o.ph*.5+s)*.06);var l=L*len,b=L*w;
    x.fillStyle=rgba(F,.86);x.beginPath();x.moveTo(-b*.3,0);x.quadraticCurveTo(l*.5,-b*.75,l,-b*.25);x.quadraticCurveTo(l*1.02,b*.5,l*.72,b*.8);x.quadraticCurveTo(l*.3,b*.75,-b*.3,0);x.fill();
    x.strokeStyle=rgba(mix(F,[0,0,0],.5),.4);x.lineWidth=L*.0028;x.beginPath();for(i=0;i<5;i++){x.moveTo(0,0);x.lineTo(l*(.96-i*.05),b*(-.18+i*.21))}x.stroke();x.restore()}}
  pair(.24,.050,.125,.052);pair(.60,.036,.075,.034);
  // the tail stands upright, so from up here it's thin, and opens as it twists through each sweep
  var e=at(.985),ta=dir(.97)+.30*o.amp*Math.cos(o.ph-3.9)*.35,tw=.42+.30*Math.abs(Math.sin(o.ph-3.4)),tl=L*.165,ts=L*.105*tw;x.save();x.translate(e[0],e[1]);x.rotate(ta);
  var tg=x.createLinearGradient(0,0,tl,0);tg.addColorStop(0,rgba(F,1));tg.addColorStop(1,rgba(mix(F,[20,18,10],.35),.80));x.fillStyle=tg;x.beginPath();x.moveTo(-L*.02,-L*.017);x.quadraticCurveTo(tl*.45,-ts*.5,tl,-ts);x.quadraticCurveTo(tl*.80,0,tl,ts);x.quadraticCurveTo(tl*.45,ts*.5,-L*.02,L*.017);x.fill();
  x.strokeStyle=rgba(mix(F,[0,0,0],.6),.35);x.lineWidth=L*.0028;x.beginPath();for(i=-3;i<4;i++){x.moveTo(0,i*L*.004);x.lineTo(tl*.88,i*ts*.27)}x.stroke();x.restore();
  for(i=sl-1;i>=0;i--){var t=(i+.5)/sl,c=at(t),a=dir(t),w=L*.78/sl,sw=PW/sl;x.save();x.translate(c[0],c[1]);x.rotate(a);var hh=L*.88*HALF;x.drawImage(p.c,Math.max(0,i*sw-1),0,Math.min(sw+2,PW-Math.max(0,i*sw-1)),PH,-w*.5-w*.2,-hh,w*1.4,hh*2);x.restore()}
  // the back fin, folded to one side by the water, and the little one behind it
  [[.47,.60,.030],[.83,.865,.014]].forEach(function(d,j){var A=at(d[0]),B=at(d[1]),a=dir((d[0]+d[1])/2),s=Math.sin(o.ph-1.8)*.5+.55,hx=-Math.sin(a)*L*d[2]*s,hy=Math.cos(a)*L*d[2]*s;x.fillStyle=rgba(mix(F,[16,14,8],.5),.82);x.beginPath();x.moveTo(A[0],A[1]);x.quadraticCurveTo((A[0]+B[0])/2+hx*1.2,(A[1]+B[1])/2+hy*1.2,B[0]+L*.03+hx,B[1]+hy);x.quadraticCurveTo(B[0],B[1]+hy*.3,B[0],B[1]);x.closePath();x.fill()});
  // the deeper it goes the more it takes on the color of the water
  var ha=S.clamp((o.night?.45:.08)+.62*o.deep,0,.85);x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-atop';x.fillStyle=rgba(o.night?[14,24,46]:mix(o.water,[20,34,30],.62),ha);x.fillRect(0,0,n,m);
  // its shadow on the bottom, then the fish
  bend(L,o.ph,o.amp);g.save();g.translate(u,v);var far=1+1.2*(1-o.deep);if(!o.curl){g.save();g.translate(L*.085*far,L*.10*far);g.rotate(o.ang);g.fillStyle='rgba(2,14,20,'+(o.a*(o.night?.08:.15)).toFixed(3)+')';for(i=0;i<4;i++){var ad=L*(.030-.017*i);body(g,1.1,ad);g.fill()}g.restore()}
  g.rotate(o.ang);g.globalAlpha=o.a;g.imageSmoothingQuality='high';if(o.curl){g.shadowColor='rgba(2,12,14,.85)';g.shadowBlur=1.6*o.px;g.shadowOffsetY=.5*o.px}g.drawImage(pad,0,0,n,m,-X0/q,-Y0/q,n/q,m/q);g.shadowColor='transparent';
  // it rolls as it kicks, and the sun catches a flank
  if(o.fl>.03&&!o.night&&!o.curl){g.globalCompositeOperation='screen';g.strokeStyle='rgba(255,250,225,'+(o.fl*.6*o.a).toFixed(3)+')';g.lineCap='round';g.lineWidth=L*.020;g.beginPath();edge(g,o.side,3,9,.72,0);g.stroke()}
  g.restore()}

/* ---------- Rises ----------
   Three ways to eat a bug, so you can read the fish before you cast:
   sip     a dimple and a few fine, slow rings. Small flies that can't get away.
   splash  a burst with ragged rings. Little trout, and anything chasing a bug that might leave.
   nose    a big trout. The snout comes up, then the back fin, then the tail, and heavy rings roll away. */
var LIVELY={caddis:1,ocaddis:1,hopper:1,sally:1,mouse:1};
function style(f,bug,big){if(big)return'nose';if(bug==='mouse'||f.len<8.5)return'splash';return(LIVELY[bug]?.8:.18)>Math.random()?'splash':'sip'}
var LIFE={sip:1.9,splash:1.5,nose:2.3},NOSE=1.15;
//            rings, gap, how much of the radius, line width, how uneven
var WAVE={plain:[2,.17,1,1.5,.018],sip:[3,.14,.85,1.25,.014],splash:[3,.13,1.2,1.7,.05],nose:[4,.13,1.2,1.9,.022]};
// One ripple: a low swell, thick on the side toward the light and thinning to a hair on the far side, with a soft dark trough inside it. Never quite round,
// and it fades out along part of its length, because the current is pulling it about.
function ripple(g,r,R,al,w,rough,j){var ph=r.n+j*.6,N0=R<14?28:52,i,a,q,c,x,y;w*=Math.min(1,.4+R/18);
  function loop(R0,ox,oy,back){for(i=0;i<=N0;i++){a=(back?N0-i:i)/N0*6.28319;q=R0*(1+rough*(Math.sin(a*2+ph)*.6+Math.sin(a*3-ph*1.7)*.4));x=r.u+ox+Math.cos(a)*q;y=r.v+oy+Math.sin(a)*q*.86;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath()}
  function band(R0,th,col){if(R0<th)return;g.fillStyle=col;g.beginPath();loop(R0,0,0,0);loop(Math.max(.1,R0-th*.62),th*.3,th*.36,1);g.fill()}
  if(R>4)band(R-w*.75,w*1.7,'rgba(4,30,40,'+(al*.26).toFixed(3)+')');
  if(R>5){var f=Math.sin(ph*2.3)*.7-2.2,k=.3+.3*Math.min(1,rough*16);c=g.createLinearGradient(r.u+Math.cos(f)*R,r.v+Math.sin(f)*R,r.u-Math.cos(f)*R,r.v-Math.sin(f)*R);c.addColorStop(0,'rgba(255,255,255,'+Math.min(1,al).toFixed(3)+')');c.addColorStop(.55,'rgba(244,251,252,'+(al*.72).toFixed(3)+')');c.addColorStop(1,'rgba(232,246,250,'+(al*(1-k*1.35)).toFixed(3)+')')}
  else c='rgba(255,255,255,'+(al*.8).toFixed(3)+')';
  band(R,w,c)}
function rings(g,list,o){g.lineCap=g.lineJoin='round';list.forEach(function(r){var W=WAVE[r.k]||WAVE.plain,life=r.l,j,t,al,n=o.lite()>1?Math.min(2,W[0]):W[0];
    if(r.k==='sip'&&r.t<.5){al=1-r.t/.5;g.fillStyle='rgba(3,24,32,'+(.5*al).toFixed(3)+')';g.beginPath();g.ellipse(r.u,r.v,3.4*o.k,2.4*o.k,0,0,7);g.fill()}
    if(r.k==='splash'&&r.t<.34)burst(g,r,r.t/.34,o);
    for(j=0;j<n;j++){t=r.t/life-j*W[1];if(t<=0||t>1)continue;al=(1-t)*r.s*(1-j*.14)*(r.k?.98:.85);ripple(g,r,3+r.r*W[2]*(1-Math.pow(1-t,1.35)),al,(W[3]*(1-t)+.55)*(r.k?o.k:1),W[4]*(1-t*.4),j)}});
  list.forEach(function(r){if(r.k==='nose'&&r.t<NOSE)nose(g,r,r.t/NOSE,o)})}
// Water thrown up in petals
function burst(g,r,t,o){var n=11,i,R=r.r*(.3+.62*Math.sqrt(t))*(o.calm?.7:1);g.fillStyle='rgba(255,255,255,'+(.85*(1-t)*r.s).toFixed(3)+')';g.beginPath();
  for(i=0;i<n;i++){var a=i/n*6.284+r.n,l=R*(.62+.38*Math.sin(i*2.4+r.n*3)),w=.17*(1-t*.5),b=R*(.12+.45*t);g.moveTo(r.u+Math.cos(a-w)*b,r.v+Math.sin(a-w)*b*.86);g.quadraticCurveTo(r.u+Math.cos(a)*l,r.v+Math.sin(a)*l*.86,r.u+Math.cos(a+.05)*l,r.v+Math.sin(a+.05)*l*.86);g.quadraticCurveTo(r.u+Math.cos(a)*l*.8,r.v+Math.sin(a)*l*.7,r.u+Math.cos(a+w)*b,r.v+Math.sin(a+w)*b*.86)}g.fill()}
function hump(t,a,b){return t<=a||t>=b?0:Math.min(1,Math.sin((t-a)/(b-a)*PI)*1.5)}
// Head, back, tail: the slow roll of a trout that knows it can take its time. It's the same fish you can see under the water, not another one laid over it:
// whatever part of its own back is out of the water shows dry, and that patch slides from its nose to its tail as it goes over.
function nose(g,r,t,o){var f=r.f,m=f.m;if(!m||f.state!=='feed'&&f.state!=='take'&&f.state!=='look')return;
  var L=r.L,c=coat(f),dim=o.night,k=hump(t,-.08,1),p=S.lerp(.10,.92,S.smooth(.2,.92,t)),h=S.lerp(.18,.30,S.smooth(.1,.5,t)),amp=(1+.7*(f.brew||0))*(o.calm?.4:1),U=[],V=[],n=12,i,s,w,st,a,x,y,e=1-S.smooth(.24,.46,t);
  function col(q,al){return rgba(dim?[q[0]*.42+16,q[1]*.5+24,q[2]*.62+44]:q,al)}
  bend(L,m.ph,amp);g.save();g.translate(m.x,m.y);g.rotate(m.a);g.lineCap=g.lineJoin='round';
  function spine(s){s=S.clamp(s,0,1)*(N-1);var i=Math.min(N-2,s|0),q=s-i;return[S.lerp(X[i],X[i+1],q),S.lerp(Y[i],Y[i+1],q),S.lerp(HW[i],HW[i+1],q),S.lerp(NX[i],NX[i+1],q),S.lerp(NY[i],NY[i+1],q)]}
  function patch(grow){g.beginPath();var A=[],B=[];for(i=0;i<=n;i++){s=p-h+i/n*h*2;if(s<0)s=0;if(s>1)s=1;st=spine(s);w=Math.min(st[2]*S.lerp(.84,.98,e),L*.1)*Math.sqrt(Math.max(0,1-Math.pow((s-p)/h,2)))*k;if(s<=0)w=st[2]*k;w+=grow;A.push([st[0]+st[3]*w,st[1]+st[4]*w]);B.push([st[0]-st[3]*w,st[1]-st[4]*w])}
    A=A.concat(B.reverse());g.moveTo((A[0][0]+A[A.length-1][0])/2,(A[0][1]+A[A.length-1][1])/2);for(i=0;i<A.length;i++){var q=A[(i+1)%A.length];g.quadraticCurveTo(A[i][0],A[i][1],(A[i][0]+q[0])/2,(A[i][1]+q[1])/2)}g.closePath()}
  // water humped up around it, then the wet line where it comes through
  g.fillStyle='rgba(210,234,238,'+(.16*k).toFixed(3)+')';patch(L*.05);g.fill();g.fillStyle='rgba(255,255,255,'+((dim?.2:.18+.4*e)*k).toFixed(3)+')';patch(L*.012);g.fill();
  g.fillStyle=col(mix(mix(c.back,c.side,.34),c.top,.25+.75*e),k*(.62+.38*e));patch(0);g.fill();g.save();patch(0);g.clip();
  st=spine(p);g.strokeStyle='rgba(255,255,255,'+((dim?.25:.42)*k).toFixed(3)+')';g.lineWidth=Math.max(.5,L*.016);g.beginPath();for(i=0;i<=6;i++){s=p-h*.6+i/6*h*1.2;st=spine(s);x=st[0]-st[3]*st[2]*.28;y=st[1]-st[4]*st[2]*.28;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();
  if(e>0)for(a=-1;a<2;a+=2){st=spine(.12);g.fillStyle='rgba(6,8,8,'+(e*k).toFixed(3)+')';g.beginPath();g.arc(st[0],st[1]+a*st[2]*.66,L*.012,0,7);g.fill()}g.restore();
  // the mouth, open for just a moment as the bug goes in
  if(t<.2){var mo=Math.sin(Math.min(1,t/.2)*PI);st=spine(0);g.fillStyle=col(c.lip,mo);g.beginPath();g.ellipse(st[0]+L*.014,st[1],L*.024*mo,L*.034,0,0,7);g.fill();g.fillStyle='rgba(20,12,10,'+mo.toFixed(3)+')';g.beginPath();g.ellipse(st[0]+L*.018,st[1],L*.013*mo,L*.021,0,0,7);g.fill()}
  // the back fin as its middle comes over, and the top of the tail last of all
  var d=hump(t,.34,.80);if(d>0){st=spine(.50);g.fillStyle=col(mix(c.top,[0,0,0],.35),d);g.beginPath();g.moveTo(st[0]-L*.045,st[1]);g.quadraticCurveTo(st[0]+L*.01,st[1]-L*.05*d,st[0]+L*.06,st[1]-L*.05*d);g.quadraticCurveTo(st[0]+L*.035,st[1]-L*.015,st[0]+L*.045,st[1]);g.fill()}
  d=hump(t,.66,1);if(d>0){g.fillStyle=col(mix(c.top,c.lip,.12),d*.85);g.beginPath();tail(g,L,m.ph,amp,0);g.fill()}
  // two threads of wake trailing off its shoulders
  g.strokeStyle='rgba(255,255,255,'+(.4*k).toFixed(3)+')';g.lineWidth=Math.max(.45,L*.012);st=spine(p);for(a=-1;a<2;a+=2){g.beginPath();g.moveTo(st[0],st[1]+a*(st[2]+L*.012));g.quadraticCurveTo(st[0]+L*.16,st[1]+a*(st[2]+L*.035),st[0]+L*.34,st[1]+a*(st[2]+L*.075));g.stroke()}
  g.restore()}
root.Trout={plate:plate,near:near,motion:motion,swing:swing,draw:draw,rings:rings,style:style,LIFE:LIFE};
})(this);
