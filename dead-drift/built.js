/* Dead Drift: things people made, and stone that lies in beds. Seen from straight above, light from the upper left.
   Each one is a small function that says how high the thing stands at a point and what color it is there. relief() turns that into a picture: the slopes
   catch the light, tall parts shade low ones, and the shadow on the ground is the real shape of the thing. Sizes are in river units, like the scene. */
(function(root){
'use strict';
var S=root.Sim,clamp=S.clamp,NONE=-1,LX=-.52,LY=-.6,LZ=.61;
function smooth(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}
function hash(i,j,s){var a=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(s|0,1442695041)|0;a=Math.imul(a^a>>>15,-2048144789);a=Math.imul(a^a>>>13,-1028477387);return((a^a>>>16)>>>0)/4294967296}
function canvas(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c}
function noise(s){return root.Fish.noise(s)}
function set(o,r,g,b,k){o[0]=r*k;o[1]=g*k;o[2]=b*k}
function blend(o,r,g,b,t){o[0]+=(r-o[0])*t;o[1]+=(g-o[1])*t;o[2]+=(b-o[2])*t}

/* box: [x, y, w, h] to look at. fn(x,y,o) returns the height there (below zero: nothing) and puts red, green, blue and, if it isn't solid, alpha in o.
   opt.top: the tallest point, which sets how far shadows reach. Gives back the picture, its shadow, and where they go. */
function relief(box,pp,fn,opt){
  opt=opt||{};var top=opt.top||8,k=pp*(opt.fine||1.5),X=box[0]-1,Y=box[1]-1,w=Math.ceil((box[2]+2+top)*k),h=Math.ceil((box[3]+2+top)*k),n=w*h,H=new Float32Array(n),C=new Uint8ClampedArray(n*4),o=[0,0,0,1],i,j,q,p;
  for(j=0;j<h;j++)for(i=0;i<w;i++){q=j*w+i;o[3]=1;var z=fn(X+(i+.5)/k,Y+(j+.5)/k,o);H[q]=z;if(z>=0){p=q*4;C[p]=o[0];C[p+1]=o[1];C[p+2]=o[2];C[p+3]=o[3]*255}}
  var s=canvas(w,h),g=s.getContext('2d'),im=g.createImageData(w,h),d=im.data,ks=.5,sw=Math.ceil(w*ks),shh=Math.ceil(h*ks),sh=canvas(sw,shh),sg=sh.getContext('2d'),sm=sg.createImageData(sw,shh),ux=LX/.794,uy=LY/.794,A=new Float32Array(sw*shh),fall=.92,st=[],t=.7;while(t<top/fall){st.push(t);t=t*1.28+.35}
  function lit(i,j,z){var m=0;for(var a=0;a<st.length;a++){var x=i+ux*st[a]*k|0,y=j+uy*st[a]*k|0;if(x<0||y<0||x>=w||y>=h)break;var e=H[y*w+x]-z-st[a]*fall;if(e>m)m=e}return m}
  var r=Math.max(1,Math.round(1.6*k)),bump=k*.5;
  for(j=0;j<h;j++)for(i=0;i<w;i++){q=j*w+i;z=H[q];if(z<0)continue;p=q*4;
    var l=i?H[q-1]:z,R=i<w-1?H[q+1]:z,u=j?H[q-w]:z,b=j<h-1?H[q+w]:z;if(l<0)l=z-.4;if(R<0)R=z-.4;if(u<0)u=z-.4;if(b<0)b=z-.4;
    var nx=clamp((l-R)*bump,-2,2),ny=clamp((u-b)*bump,-2,2),li=Math.max(0,(nx*LX+ny*LY+LZ)/Math.sqrt(1+nx*nx+ny*ny)),m=Math.min(1,lit(i,j,z)*1.6),ao=0;
    for(var a=0;a<8;a++){var x=i+[r,-r,0,0,r,-r,r,-r][a],y=j+[0,0,r,-r,r,r,-r,-r][a];if(x<0||y<0||x>=w||y>=h)continue;var e=H[y*w+x]-z;if(e>0)ao+=Math.min(3,e)}
    var L=(.40+.98*li*(1-m*.82))*(1-Math.min(.42,ao*.028)),dk=clamp(1-L,0,1); // shade is cool, sun is warm
    d[p]=C[p]*L*(1-dk*.16);d[p+1]=C[p+1]*L*(1-dk*.04);d[p+2]=C[p+2]*L*(1+dk*.14);d[p+3]=C[p+3]}
  g.putImageData(im,0,0);
  for(j=0;j<shh;j++)for(i=0;i<sw;i++){x=Math.min(w-1,i/ks|0);y=Math.min(h-1,j/ks|0);var c=Math.max(H[y*w+x]>=0&&C[(y*w+x)*4+3]>120?1:0,Math.min(1,lit(x,y,0)*.8)),e0=(j*sw+i)*4;sm.data[e0]=9;sm.data[e0+1]=26;sm.data[e0+2]=30;A[j*sw+i]=255*c}
  for(j=0;j<shh;j++)for(i=0;i<sw;i++){c=0;for(y=-1;y<2;y++)for(x=-1;x<2;x++)c+=A[Math.max(0,Math.min(shh-1,j+y))*sw+Math.max(0,Math.min(sw-1,i+x))];sm.data[(j*sw+i)*4+3]=c/9}
  sg.putImageData(sm,0,0);return{s:s,sh:sh,x:X,y:Y,w:w/k,h:h/k}}

/* ---------- What things are made of ---------- */
// Lay snow on whatever is already in o. a: how much is there (0 to 1). Returns the height it adds.
function snowOn(o,a,x,y,N){if(a<=0)return 0;var n=N(x*.16+9,y*.2+4);blend(o,238+n*14,244+n*10,250+n*5,smooth(.05,.5,a));return smooth(.1,.9,a)*(.7+n*1.1)}
// Rough noise for the edge of a patch of snow
function patchy(N,x,y,k){return N(x*k+20,y*k*1.3+8)*.62+N(x*k*3.1+5,y*k*3.7+3)*.23+N(x*k*9+2,y*k*10+6)*.15}
// Cedar shakes. x runs along the roof, d down the slope. col is their color when new to this light
function shakes(o,x,d,col,sd,N){var c=Math.floor(d/3.7),f=d/3.7-c,q=(x+hash(c,3,sd)*9)/3.1,i=Math.floor(q+(hash(Math.floor(q),c,sd)-.5)*.3),fx=q-i,t=hash(i,c,sd+5),k=.74+t*.42+(N(x*1.4,d*.25+i*7)-.5)*.3;
  if(fx<.09||fx>1.2)k*=.62;set(o,col[0]*(1+(t-.5)*.08),col[1],col[2]*(1-(t-.5)*.1),k*(.86+f*.2));return f*.55+t*.22-(fx<.09?.35:0)}
// Boards. a runs across them, b along them
function boards(o,a,b,wide,col,sd,N,gap){var i=Math.floor(a/wide),f=a/wide-i,t=hash(i,1,sd),g=N(a*1.7+i*5,b*.16+i*3),k=.78+t*.3+(g-.5)*.42;if(gap&&(f<gap||f>1-gap))return NONE;set(o,col[0],col[1]*(1-(t-.5)*.06),col[2]*(1-(t-.5)*.14),k);return(g-.5)*.18-Math.max(0,Math.abs(f-.5)-.36)*1.6+t*.12}
// A round pole lying from (ax,ay) to (bx,by); returns its height above z, or NONE
function pole(x,y,ax,ay,bx,by,r,z){var vx=bx-ax,vy=by-ay,t=clamp(((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy),0,1),q=r*r-Math.pow(x-ax-vx*t,2)-Math.pow(y-ay-vy*t,2);return q<0?NONE:z+Math.sqrt(q)}

/* ---------- The Au Sable: cabin, dock and river boat ---------- */
/* A log cabin under cedar shakes: a porch gable reaching for the river, a fieldstone chimney, a deck with two chairs, stacked firewood. x 0 to 104, y 0 to 68 */
function cabin(pp,seed,sn,from){from=from||-2; // from: skip the part of the roof that's off the top of the river
  var N=noise(seed),W=104,D=68,mid=34,px=46,col=[132,117,99];
  return relief([-2,from,120,84-from],pp,function(x,y,o){var z=NONE,h,n,s=0,d=Math.abs(y-mid);
    // porch deck and chairs
    if(x>8&&x<92&&y>D-4&&y<D+13){h=boards(o,x,y,4.2,[150,126,98],seed+3,N,.05);if(h>NONE){z=3+h;if(sn){n=smooth(.2,.55,N(x*.09+3,y*.12+7)+.18-smooth(9,3,Math.abs(x-px))*.4);z+=snowOn(o,n,x,y,N)}}else{z=.5;set(o,40,34,28,1)}
      [71,84].forEach(function(cx){var a=(x-cx)/1.5,b=(y-(D+6.6))/1.5;if(Math.abs(a)<3.6&&b>-3.4&&b<3.6){var back=b<-1.6;if(Math.abs((a+3.6)%1.45-.72)<.6||!back&&Math.abs(a)>2.6){set(o,sn&&!back?236:52,sn&&!back?242:98,sn&&!back?248:92,.92+N(a,b)*.3);z=back?8.5:Math.abs(a)>2.6?6.4:5}}})}
    // firewood against the end wall
    if(x>W+1&&x<W+10&&y>12&&y<56){var fy=(y-12)/2.75,fi=Math.floor(fy),ff=(fy-fi-.5)*2;z=6+Math.sqrt(Math.max(0,1-ff*ff))*1.3+hash(fi,2,seed)*.8;if(x>W+8.6+hash(fi,4,seed)*1.4)z=NONE;else{set(o,128,96,64,.75+hash(fi,1,seed)*.4+(N(x*.5,y*3)-.5)*.3);if(sn)z+=snowOn(o,smooth(.3,.5,N(x*.2,y*.15)+.15),x,y,N)}}
    // main roof, and the porch gable that runs into it
    var A=x>=0&&x<=W&&y>=0&&y<=D?21-d*.40:NONE,B=Math.abs(x-px)<=17&&y>mid&&y<=D+9?18.6-Math.abs(x-px)*.52:NONE;
    if(A>NONE||B>NONE){var por=B>A,dn=por?Math.abs(x-px):d,al=por?y:x;z=por?B:A;h=shakes(o,al,dn+(por?1:0),col,seed+(por?40:y>mid?20:0),N);
      if(dn<1.7){set(o,112,98,84,.85+N(al*.3,2)*.4);h+=.7} // ridge boards
      n=patchy(N,x,y,.055);if(!sn)blend(o,96,110,58,smooth(.56,.74,n+(y<mid?.06:-.03))*.6);
      else{var hot=Math.hypot((x-81)/11,(y-50)/12),eave=por?17-dn:mid-d;s=smooth(.29,.43,n+smooth(1,10,eave)*.2-.06)*smooth(.8,1.25,hot);if(dn<1.7)s*=.7;h=h*(1-s*.88)+snowOn(o,s,x,y,N)*1.25}z+=h}
    // chimney
    if(x>75&&x<87&&y>44&&y<55){var ex=Math.min(x-75,87-x,y-44,55-y);if(ex<3.1){var cx=Math.floor(x/3.1+hash(Math.floor(y/2.7),1,seed)),cy=Math.floor(y/2.7),t=hash(cx,cy,seed);set(o,146+t*26,140+t*18,128+t*8,.72+t*.4);z=30+t*.5;if(sn&&ex<2&&t>.35)z+=snowOn(o,.8,x,y,N)}else{set(o,26,22,20,1);z=22}}
    return z},{top:31})}

/* A plank dock on posts. y 0 is the cabin end; len runs out over the water. Snow lies deep by the cabin and thins toward the end, with a path tramped down it */
function dock(pp,seed,len,sn){var N=noise(seed+2);
  return relief([-17,0,34,len],pp,function(x,y,o){var z=NONE,i=Math.floor(y/5.2),f=y/5.2-i,half=14+(hash(i,7,seed)-.5)*1.5,p;
    if(Math.abs(x+(hash(i,8,seed)-.5)*.8)<half&&f>.055&&y<len-1){z=4.4+boards(o,y,x,5.2,[158,138,112],seed+1,N,0);var nail=Math.abs(Math.abs(x)-10.5);if(nail<.42&&Math.abs(f-.5)<.24&&Math.abs(f-.5)>.12)blend(o,50,44,40,.7);
      if(N(x*.09+4,y*.07+2)>.62)blend(o,104,100,74,.3);
      if(sn){var a=patchy(N,x,y,.065)+.62-y/len*.78+smooth(8,13,Math.abs(x))*.10-smooth(7,3,Math.abs(x-1))*.10;a=smooth(.38,.6,a);
        var st=Math.floor(y/6.4),fx=x-(st%2?3.1:-1.2)-(hash(st,3,seed)-.5)*1.6,fy=(y/6.4-st-.5)*6.4,foot=smooth(1.15,.7,Math.hypot(fx/1.5,fy/2.6));z+=snowOn(o,a,x,y,N)*(1.5-foot*1.3);blend(o,168,186,204,foot*a*.55)}}
    else if(Math.abs(Math.abs(x)-10.5)<1.5&&y<len-1){z=2.6;set(o,84,70,54,1)}
    for(i=0;i*25+7<len;i++){[-15.2,15.2].forEach(function(q){p=Math.hypot(x-q,y-(i*25+7));if(p<2.15){z=8.6-p*.12;set(o,132,112,88,.7+.35*N(p*2.4+i,3)+(p>1.6?-.14:0));if(sn&&p<1.9)z+=snowOn(o,.9,x,y,N)}})}
    return z},{top:11})}

/* The long, narrow guide boat of that river, about 24 feet: cedar inside, dark green out, flat floor over ribs, three seats, a live well and the push pole. Bow at x 0 */
function boat(pp,seed,sn){var N=noise(seed+7),L=130,B=11.4;
  function half(t){return t<.44?B*Math.pow(1-Math.pow(1-t/.44,1.75),.86):B*(1-.40*Math.pow((t-.44)/.56,1.7))}
  return relief([0,-13,L,26],pp,function(x,y,o){var t=x/L;if(t<0||t>1)return NONE;var b=half(t),a=Math.abs(y),e=Math.min(b-a,(L-x)*.9);if(e<0)return NONE;
    var up=smooth(.3,0,t)*2.2+smooth(.85,1,t)*.5,z,n=N(x*.12+5,y*1.5+8);
    if(e<1.15){set(o,44,72,58,.85+n*.4);return 6.2+up-(1.15-e)*1.4} // painted hull
    if(e<2.7){set(o,176,122,70,.82+n*.4);z=7+up;if(sn)z+=snowOn(o,smooth(.42,.6,N(x*.06,y*.2+3)+.05),x,y,N)*.5;return z} // gunwale
    if(t<.115||t>.965){z=6.6+up+boards(o,y+20,x,2.9,[170,116,66],seed+4,N,0);if(sn)z+=snowOn(o,.9,x,y,N)*.8;return z}
    // floor and sides
    var rib=Math.abs((x+3)%8.2-4.1)<.62?1:0;z=Math.max(1.5,6-(e-2.7)*1.9);
    if(z>1.6)set(o,146,98,58,.78+n*.35);else z+=boards(o,y+20,x,3,[164,118,76],seed,N,0);
    if(rib){z+=.7;blend(o,120,78,46,.6)}
    if(sn){var dr=smooth(.50,.64,patchy(N,x,y,.05)+(y>1?.13:-.10));z=z*(1-dr*.2)+snowOn(o,dr,x,y,N)*1.2}
    // seats, the live well, a coil of rope
    [[.27,5.6],[.53,5.6],[.87,6.4]].forEach(function(q){var c=x-q[0]*L;if(Math.abs(c)<q[1]*.5){z=6+boards(o,c+9,y,2.9,[196,146,92],seed+9,N,0);if(sn)z+=snowOn(o,smooth(.40,.54,patchy(N,x,y+q[0]*90,.09)),x,y,N)*1.3}});
    if(x>L*.60&&x<L*.71&&a<b-3.4){var ed=Math.min(x-L*.60,L*.71-x,b-3.4-a);set(o,150,104,62,.8+n*.35);z=5.4+(ed<.7?.5:0);if(Math.abs(y)<.35||ed>.7&&ed<1)blend(o,70,46,28,.7);if(sn)z+=snowOn(o,smooth(.5,.62,patchy(N,x+30,y,.07)),x,y,N)}
    if(!sn){var c=Math.hypot(x-L*.175,y*1.15);if(c<4.2&&c>1){set(o,206,188,150,.72+.4*Math.abs(Math.sin(c*3.1)));z=3.1+Math.abs(Math.sin(c*3.1))*.7}}
    // the pole, lying across the seats
    var pz=pole(x,y,L*.2,3.6,L*.93,4.6,.85,6.6);if(pz>z){z=pz;set(o,222,190,134,.95);if(x>L*.905)set(o,96,96,96,1)}
    return z},{top:10,fine:1.8})}

/* ---------- The Batten Kill: a sugarhouse ---------- */
/* Where the maple sap gets boiled down: faded red metal roof streaked with rust, a long vent along the ridge to let the steam out, and next spring's
   firewood stacked at the end. Roof is x 0 to 156, y 0 to 60 */
function sugarhouse(pp,seed,sn){var N=noise(seed+5),W=156,D=60,m=30,cx=78;
  return relief([-2,-2,182,64],pp,function(x,y,o){var z=NONE,d=Math.abs(y-m),h,s;
    if(x>=0&&x<=W&&y>=0&&y<=D){var wide=9.2,i=Math.floor(x/wide),f=x/wide-i,row=Math.floor(d/17+hash(i>>1,3,seed)),t=hash(i>>1,row,seed),n=N(x*.45+3,d*.04+7),g=N(x*.05+30,d*.07+4);
      set(o,176,62,48,.86+t*.16+(g-.5)*.34);blend(o,128,78,48,smooth(.58,.8,n*.75+g*.35)*.62);blend(o,218,160,140,smooth(.55,.8,g)*.18);
      if(Math.abs(d/17+hash(i>>1,3,seed)-row)<.03)blend(o,60,30,26,.5);var r=Math.min(f,1-f)*wide;h=r<.6?1*(1-r/.6):0;z=24-d*.42;if(d<1.3){h+=.8;set(o,136,48,40,1)}
      if(sn){s=patchy(N,x,y,.05);s=y<m?smooth(.2,.34,s):smooth(.36,.48,s-(D-y<9?.12:0));h=h*(1-s*.75)+snowOn(o,s,x,y,N)*1.3}z+=h}
    var qx=Math.abs(x-cx),qy=Math.abs(y-m);if(qx<23&&qy<7.5){if(qx<22&&qy<6.6){set(o,168,60,47,.85+N(x*.5,y*.2)*.25);z=35-qy*.55;if(Math.abs(x/7.4-Math.round(x/7.4))<.05)z+=.5;if(sn)z+=snowOn(o,y<m?.9:smooth(.35,.5,patchy(N,x,y,.09)),x,y,N)}else{set(o,206,198,180,.9);z=27}}
    if(x>W+3&&x<W+21&&y>8&&y<54){var fy=(y-8)/3.1,fi=Math.floor(fy),ff=(fy-fi-.5)*2,e0=hash(fi,4,seed)*1.6,half=x<W+12?0:1;z=9+Math.sqrt(Math.max(0,1-ff*ff))*1.5+hash(fi,2+half,seed)*.9;if(x<W+3+e0||x>W+21-e0||Math.abs(x-W-12)<.4)z=1;set(o,136,104,70,z<2?.4:.72+hash(fi,1+half*7,seed)*.42+(N(x*.4,y*2.6)-.5)*.3);if(sn&&z>2)z+=snowOn(o,smooth(.3,.5,patchy(N,x,y,.1)+.1),x,y,N)}
    return z},{top:37})}

/* The covered bridge at West Arlington, built in 1852, from photos: barn-red upright boards, square windows, a pale green standing-seam roof.
   From straight above it's nearly all roof. What gives it away is the foot or so of red wall that shows under the upstream eave, and its red in the water.
   x: 0 to 13 is that wall leaning into view, then the roof to 262. y runs the length of it, bank to bank. */
function bridge(pp,seed,len,sn){var N=noise(seed+3),E=13,W=262,mid=138,h2=124;
  return relief([-2,-6,W+6,len+12],pp,function(x,y,o){var z,n,g=N(x*.05+3,y*.03+9);if(y<-4||y>len+4)return NONE;
    if(x>=0&&x<E){if(y<0||y>len)return NONE;z=6+x*1.6;var i=Math.floor(y/9.5),t=hash(i,1,seed),f=y/9.5-i;n=N(y*.9+i*3,x*.2+i);
      set(o,176,50,42,.80+t*.20+(n-.5)*.34);blend(o,92,40,34,smooth(6,0,x)*.55);if(f<.06)blend(o,70,22,20,.75);
      for(var k=0;k<5;k++){var a=Math.abs(y-len*(k+.5)/5);if(a<20&&x>3.5&&x<9.5){if(a>17.5)set(o,214,206,190,1);else set(o,34,26,24,1);return z-1.5}}return z}
    if(x>W||x<0)return NONE;
    var d=Math.abs(x-mid),wide=18,j=Math.floor((y+4)/wide),q=(y+4)/wide-j,r=Math.min(q,1-q)*wide;n=N(x*.03+j*4,y*.4);z=64-d*.36;
    set(o,132,172,154,.92+hash(j,2,seed)*.10+(g-.5)*.16);blend(o,176,204,188,smooth(.55,.8,n)*.35);blend(o,122,104,74,smooth(.70,.9,N(x*.05+40,y*.09+4)*.7+(d/h2)*.25)*.5); // painted steel, rust starting at the eaves
    if(r<1)z+=1.8*(1-r);if(d<4){set(o,112,150,134,1);z+=1.6}else if(d<5)o[0]*=.8,o[1]*=.8,o[2]*=.8;
    if(sn){var s=N(x*.03,y*.018)*.5+N(x*.09+7,y*.03+2)*.12+(N(x*.3,y*.3+5)-.5)*.10+(x<mid?.26:.27)-smooth(h2-26,h2-2,d)*.34;s=smooth(.26,.38,s);z+=.5*s+snowOn(o,s,x*.35,y*.35,N)*.8}
    return z},{top:66,fine:1.2})}
/* A railroad crossing a creek on timbers. x 0 is the middle of the track, y runs along it from 0 to len; the creek is between y0 and y1.
   Ties on ballast on the land, then ties with daylight between them, a guard timber down each side, and the bents underneath sticking out */
function trestle(pp,seed,len,half,y0,y1,sn){var N=noise(seed+3),G=45,E=half+26;
  return relief([-E,0,E*2,len],pp,function(x,y,o){var z=NONE,a=Math.abs(x),wet=y>y0&&y<y1,P=25,i=Math.floor(y/P),f=(y/P-i)*P,j=(hash(i,2,seed)-.5)*6,e=half+j*.7,n=N(x*.06+4,y*.5+i*3),b,k;
    if(!wet){ // ballast, spilling off the shoulders
      b=half+10+(N(y*.05,3)-.5)*18-a;if(b>0){n=N(x*.5,y*.5);k=hash(x/3.2|0,y/3.2|0,seed);z=6*smooth(0,20,b)+n*1.6+k*1.3;set(o,140+k*34,134+k*28,126+k*22,.62+n*.5);blend(o,120,86,60,smooth(26,8,Math.abs(a-G))*.3);o[3]=smooth(0,7,b+(n-.5)*8);if(sn)z+=snowOn(o,smooth(.36,.55,patchy(N,x,y,.04)+.12),x,y,N)*1.4}}
    else{ // the caps of the bents, wider than the deck, and the braces
      k=(y-y0-14)/((y1-y0-28)/3);b=Math.abs(k-Math.round(k))*((y1-y0-28)/3);if(b<8.5&&a<half+20&&Math.round(k)>=0&&Math.round(k)<=3){z=5+Math.sqrt(72-b*b)*.3;set(o,92,78,64,.66+N(x*.05,b*.8+k)*.5);if(a>half+17.5)blend(o,60,50,42,.6)}
      if(Math.abs(a-G)<9){z=Math.max(z,8);if(z===8)set(o,78,66,54,.7+N(x*.8,y*.04)*.4)}}
    if(f<14.5&&a<e){var t=hash(i,1,seed);z=(wet?14:8)+t*.8+n*.5;set(o,124+t*26,110+t*20,94+t*14,.62+n*.5+(N(x*.03+i,y*1.3)-.5)*.3);if(f<1||f>13.5)z-=.8;blend(o,64,54,46,smooth(.6,.8,N(x*.09+i*5,y*.3))*.5);blend(o,110,70,44,smooth(14,4,Math.abs(a-G))*.4);if(sn)z+=snowOn(o,smooth(.34,.52,patchy(N,x,y,.05)+.06),x,y,N)*1.3}
    if(wet&&Math.abs(a-(half-9))<4.6){z=19;set(o,134,118,100,.72+N(x*.8,y*.05)*.45);if(Math.abs((y+30)%118-59)<.7)blend(o,46,38,32,.8);if(sn)z+=snowOn(o,smooth(.3,.5,N(y*.04,5)+.14),x,y,N)}
    b=Math.abs(a-G);if(b<5.2){if(b<2.3){z=(wet?14:8)+9;set(o,196,190,184,.86+N(y*.02,x)*.2);if(b>1.6)blend(o,120,84,62,.7)}else if(f<14.5||!wet){z=Math.max(z,(wet?14:8)+2.4);set(o,112,70,48,.8+N(y*.3,x)*.3)}else{z=(wet?14:8)+2;set(o,96,60,42,.8)}} // rust, and a bright line where the wheels run
    return z},{top:24,fine:1.2})}
/* A two-lane county road over the river: gray asphalt gone pale, yellow down the middle, concrete curbs with a steel rail. x 0 is the center line, y runs
   along it from 0 to len; it's over water between y0 and y1, and a gravel shoulder runs down each side where it isn't */
function road(pp,seed,len,half,y0,y1,sn){var N=noise(seed+3),E=half+34,G=half-15;
  return relief([-E,0,E*2,len],pp,function(x,y,o){var z=NONE,a=Math.abs(x),wet=y>y0&&y<y1,n=N(x*.05+4,y*.05+3),f=N(x*.9+5,y*.9+5),g=N(x*.012+9,y*.02+2),b,k,s;
    if(!wet){b=E-6-(N(y*.05,3)-.5)*16-a;if(b<0)return NONE;k=hash(x/2.6|0,y/2.6|0,seed);z=14*smooth(0,24,b);set(o,158+k*30,136+k*28,120+k*24,.62+f*.42);o[3]=smooth(0,8,b+(f-.5)*8);if(sn)z+=snowOn(o,.9,x,y,N)*1.4}
    if(wet&&a<half||a<G+6){
      z=15+f*.25;set(o,128,126,122,.86+(f-.5)*.26+(n-.5)*.12);blend(o,96,94,92,smooth(13,3,Math.abs(a-G*.5)-9)*.22); // where the tires run
      blend(o,84,82,80,smooth(.62,.68,g*.8+n*.2)*.35); // patches
      s=Math.abs(N(x*.05+31,y*.012+11)-.5);if(s<.007&&N(x*.02,y*.02+60)>.5)blend(o,46,44,44,.6); // tar
      if(a>2.2&&a<5.2)blend(o,222,170,52,.82-smooth(.5,.8,f)*.5);if(Math.abs(a-G+8)<1.7)blend(o,226,226,218,.8-smooth(.5,.8,f)*.5);
      if(wet&&(y-y0<5||y1-y<5)){set(o,54,52,50,1);z=14}
      if(sn){s=smooth(.40,.62,patchy(N,x*1.6,y*.35,.05)+smooth(G-34,G-4,a)*.42-smooth(34,12,Math.abs(a-G*.5))*.32-smooth(.9,.2,a/16)*.02);blend(o,170,178,186,.16);z+=snowOn(o,s*.8,x,y,N)*.35}}
    if(wet&&a>=G&&a<half){z=21+f*.3;set(o,196,190,178,.80+n*.2+(f-.5)*.16);k=(y-y0)/58;s=Math.abs(k-Math.round(k))*58;if(s<.7)blend(o,90,86,80,.7);blend(o,120,112,100,smooth(.60,.8,N(x*.3,y*.05+8))*.45);if(sn)z+=snowOn(o,smooth(.3,.46,patchy(N,x,y,.07)+.12),x,y,N)}
    // the rail, on past both ends of the bridge
    if(y>y0-74&&y<y1+74){k=y/27;s=Math.abs(k-Math.round(k))*27;if(Math.abs(a-half+7)<3.4){z=Math.max(z,28);b=(a-half+7)/3.4;set(o,184,190,192,.72+.34*Math.cos(b*5.4)+(N(x,y*.1)-.5)*.12);if(Math.abs((y+400)%81-40)<.5)blend(o,90,92,92,.8);if(sn)z+=snowOn(o,smooth(.3,.5,N(y*.05,4)+.12),x,y,N)}else if(s<2.4&&a>half-7&&a<half-1.5){z=Math.max(z,25);set(o,120,104,84,.9)}}
    return z},{top:29,fine:1.2})}
/* A low-water crossing, the Ozark kind: one long slab of concrete about a foot off the river, no rail, a row of curb blocks along each side to keep a wheel on it,
   and the noses of its piers poking out upstream. Floods go over the top of it, so it's stained and patched, and bare where the tires run */
function slab(pp,seed,len,half,y0,y1,sn){var N=noise(seed+3),E=half+34,G=half-4;
  return relief([-E,0,E*2,len],pp,function(x,y,o){var z=NONE,a=Math.abs(x),wet=y>y0&&y<y1,n=N(x*.05+4,y*.05+3),f=N(x*.9+5,y*.9+5),g=N(x*.022+9,y*.03+2),b,k,s;
    if(!wet){b=E-6-(N(y*.05,3)-.5)*20-a;if(b<0)return NONE;k=hash(x/2.6|0,y/2.6|0,seed);z=9*smooth(0,24,b);set(o,172+k*30,160+k*28,132+k*24,.62+f*.42);o[3]=smooth(0,8,b+(f-.5)*8);if(sn)z+=snowOn(o,.9,x,y,N)*1.4}
    if(wet){k=(y-y0)/60;s=Math.abs(k-Math.floor(k)-.5)*60;if(x<0&&s<8.5&&a<half+15-s*s*.19){z=7+f*.3;set(o,122,120,104,.7+n*.3)}
      b=half+(N(y*.09,7)-.5)*2.6+(N(y*.6,9)>.74?-2:0);
      if(a<b){z=12.5+f*.25-smooth(b-3,b,a)*1.5;set(o,186,180,162,.76+n*.24+(f-.5)*.24);
        blend(o,122,116,94,smooth(.50,.72,g*.75+n*.25)*.5);blend(o,92,104,66,smooth(half-20,half-2,a)*smooth(.42,.66,n)*.6); // silt left by high water, algae along the edge
        blend(o,212,206,190,smooth(12,3,Math.abs(a-half*.46))*.45); // where the tires run
        s=Math.abs(k-Math.round(k))*60;if(s<.8)blend(o,72,68,58,.8);s=Math.abs(N(x*.045+31,y*.03+11)-.5);if(s<.006&&N(x*.02,y*.02+60)>.45)blend(o,62,58,50,.65);
        if(sn){s=smooth(.42,.6,patchy(N,x,y,.05)+.20-smooth(12,3,Math.abs(a-half*.46))*.4);z+=snowOn(o,s,x,y,N)*.5}
        k=(y-y0+14)/36;s=(k-Math.floor(k))*36;if(a>half-11&&a<half-3.5&&s<24-hash(Math.floor(k),x>0?1:0,seed)*5&&hash(Math.floor(k),x>0?3:2,seed)>.08){z=18.5+f*.4;set(o,198,192,174,.82+n*.2);blend(o,120,112,88,smooth(.55,.8,N(x*.3,y*.12+8))*.5);if(sn)z+=snowOn(o,.9,x,y,N)}}
    }else if(a<G){z=11+f*.25;set(o,138,134,126,.82+(f-.5)*.3+(n-.5)*.14);blend(o,176,164,140,smooth(G-16,G,a+(n-.5)*14)*.8);if(sn)z+=snowOn(o,smooth(.42,.6,patchy(N,x,y,.05)+.12),x,y,N)*.4}
    return z},{top:20,fine:1.2})}
/* A steel bridge of the old kind: a worn deck, a low curb, and a riveted truss standing up along each side whose latticed rail throws its shadow across the
   planks. Laid out like road() */
function truss(pp,seed,len,half,y0,y1,sn){var N=noise(seed+3),E=half+30,T=half-7,steel=[164,166,162];
  return relief([-E,0,E*2,len],pp,function(x,y,o){var z=NONE,a=Math.abs(x),wet=y>y0&&y<y1,n=N(x*.05+4,y*.05+3),f=N(x*.8+5,y*.8+5),b,k,s;
    if(!wet){b=T+4-(N(y*.05,3)-.5)*12-a;if(b<0&&a>T+9)return NONE;if(b>=0){k=hash(x/2.4|0,y/2.4|0,seed);z=6*smooth(0,14,b)+f*.6;set(o,168+k*20,154+k*18,130+k*16,.78+f*.24+(n-.5)*.2);blend(o,128,114,92,smooth(13,4,Math.abs(a-T*.44))*.28);o[3]=smooth(0,8,b+(f-.5)*8);if(sn)z+=snowOn(o,smooth(.4,.6,patchy(N,x,y*.4,.05)+smooth(12,30,Math.abs(a-T*.44))*.4),x,y,N)*.6}}
    if(wet&&a<T+3){z=15+f*.2;set(o,132,127,118,.84+(f-.5)*.3+(n-.5)*.16);k=y/9;s=Math.abs(k-Math.round(k))*9;if(s<.5)blend(o,70,66,60,.4);blend(o,174,160,134,smooth(6,16,Math.abs(a-T*.44))*smooth(.4,.7,n+f*.2)*.4);blend(o,96,92,86,smooth(11,3,Math.abs(a-T*.44))*.3);
      // the lattice, thrown down on the deck by the sun
      s=x+T-9;if(s>0&&s<26){k=Math.min(Math.abs(((y+s*.9)/11)%1-.5),Math.abs(((y-s*.9+900)/11)%1-.5));if(k<.13||s>23.4||s<2)blend(o,34,38,42,.46)}
      if(sn){s=smooth(.42,.62,patchy(N,x*1.5,y*.35,.05)+smooth(12,28,Math.abs(a-T*.44))*.3);z+=snowOn(o,s*.85,x,y,N)*.4}
      if(a>T-9&&a<T-5){z=19;set(o,150,150,144,.86+f*.2)}}
    // top chord, wide plates riveted down both edges, posts every panel, and the ends sloping down to the bank
    b=Math.max(y0-14-y,y-y1-14);if(b<0&&Math.abs(a-T)<5.6){k=smooth(0,-46,b);z=20+k*24;s=(a-T)/5.6;set(o,steel[0],steel[1],steel[2],.82+(f-.5)*.16+n*.16);if(Math.abs(Math.abs(s)-.72)<.13&&Math.abs((y/3.6)%1-.5)<.22){z+=.6;blend(o,212,212,206,.5)}
      s=(y-y0)/52;s=Math.abs(s-Math.round(s))*52;if(s<.8)blend(o,60,62,62,.7);else if(s<7)z+=.8;blend(o,138,84,50,smooth(.64,.80,N(x*.4,y*.06+8))*.55);if(sn)z+=snowOn(o,smooth(.28,.46,patchy(N,x,y,.07)+.14),x,y,N)}
    else if(wet&&a>T+5&&a<T+13){s=(y-y0)/52;s=Math.abs(s-Math.round(s))*52;if(s<2.6){z=12;set(o,120,122,118,.8)}} // floor beams sticking out past it
    if(!wet&&Math.abs(a-T-3)<3&&(y>y0-84&&y<y0-8||y<y1+84&&y>y1+8)){z=17;set(o,186,190,190,.74+.3*Math.cos((a-T-3)*1.4));if(sn)z+=snowOn(o,.8,x,y,N)}
    return z},{top:44,fine:1.4})}
/* A granite wall from above. It broke along straight joints, so it stands in buttresses, blocks and columns, each higher than the one in front. x 0 to len,
   and the rock ends at line(x) by the water. back(x): how much of its front is missing there, so it can start small and grow */
function crag(pp,seed,len,deep,stone,o1){var N=noise(seed+3),line=o1.line,back=o1.back,lo=0,hi=0,q,A=[0,0,0,0],B=[0,0,0,0],D=[0,0,0,0];for(q=0;q<=len;q+=8){lo=Math.min(lo,line(q));hi=Math.max(hi,line(q))}
  // which block a point is in: its number, middle, and how close the nearest joint is. Joints run in two directions, and no row lines up with the next
  function cell(x,y,w,h,s,r){var g=y/h,j=Math.floor(g+(hash(Math.floor(g+.5),3,s)-.5)*.5),y0=(j-(hash(j,3,s)-.5)*.5)*h,y1=(j+1-(hash(j+1,3,s)-.5)*.5)*h,f=x/w+hash(j,5,s)*7,i=Math.floor(f+(hash(Math.floor(f+.5),j,s)-.5)*.72),x0=(i-(hash(i,j,s)-.5)*.72-hash(j,5,s)*7)*w,x1=(i+1-(hash(i+1,j,s)-.5)*.72-hash(j,5,s)*7)*w;
    r[0]=hash(i,j,s+2);r[1]=(x0+x1)/2;r[2]=(y0+y1)/2;r[3]=Math.min(x-x0,x1-x,y-y0,y1-y)}
  return relief([0,lo-4,len,deep+hi-lo+12],pp,function(x,y,o){var wb=(N(x*.10,y*.10+4)-.5)*7,wx=x*.95+y*.31+wb,wy=y*.95-x*.12+(N(x*.10+40,y*.10)-.5)*7,e,z,k,f=N(x*.5+5,y*.5+5),n=N(x*.04+9,y*.05+3),c,m;
    cell(wx,wy,118,74,seed,A);cell(wx,wy,44,35,seed+5,B);cell(wx,wy,17,15,seed+9,D);
    c=clamp(x+(B[1]-wx)*.9,0,len);e=deep+line(c)-back(c)-y-(B[2]-wy)*.8;if(e<-3)return NONE;
    z=6+Math.max(0,e)*.26+A[0]*24+B[0]*13+D[0]*(B[0]>.5?5:1.2)+((wx-B[1])*(hash(B[0]*999|0,1,seed)-.5)+(wy-B[2])*(hash(B[0]*999|0,2,seed)-.3))*.20+(f-.5)*1.1+(N(x*.16,y*.16)-.5)*2.4;
    m=B[0]*.6+A[0]*.4;k=.82+m*.24+(D[0]-.5)*.10+(f-.5)*.22;set(o,stone[0],stone[1]*(1+(D[0]-.5)*.05),stone[2]*(1-(n-.5)*.22),k);
    blend(o,176,150,138,smooth(.42,.72,N(x*.022+70,y*.026+9))*.75);blend(o,206,124,62,smooth(.60,.80,N(x*.05+20,y*.06+31)*.75+f*.25)*.34);blend(o,84,76,72,smooth(.62,.82,N(x*.11+3,y*.03+77))*.36);
    if(B[3]<1.2){z-=(1.2-B[3])*2;blend(o,66,52,46,(1-B[3]/1.2)*.42)}if(D[3]<.6&&B[0]>.5)blend(o,92,74,64,.32);
    if(o1.sn)z+=snowOn(o,smooth(.44,.58,patchy(N,x,y,.05)*.8+(m-.4)*.22+.02),x,y,N)*1.4;
    else{k=smooth(.66,.76,N(x*.03+50,y*.035+6)*.85+f*.15)*smooth(.62,.35,B[0]);if(k>0){blend(o,o1.green[0]*(.8+f*.4),o1.green[1]*(.8+f*.4),o1.green[2],k*.85)}}
    return Math.max(.4,z)},{top:62,fine:1.2})}
/* An open slope of weathered rock, cracked every which way, with grass and duff wherever there's a hole in it. o1.inside(x,y): above 0 is rock, how far in
   it is. Every piece is its own shape and leans its own way; a few long joints run right through and stay dark */
function outcrop(pp,seed,len,deep,stone,o1){var N=noise(seed+3),A=[0,0,0,0,0],B=[0,0,0,0,0],fall=o1.fall||0;
  function cell(x,y,w,h,s,r){var i=Math.floor(x/w),j=Math.floor(y/h),a,b,d1=1e9,d2=1e9,x1=0,y1=0,x2=0,y2=0,c=0;for(b=j-1;b<j+2;b++)for(a=i-1;a<i+2;a++){var px=(a+.08+hash(a,b,s)*.84)*w,py=(b+.08+hash(b,a,s+1)*.84)*h,dx=(x-px)/w,dy=(y-py)/h,d=Math.max(Math.abs(dx),Math.abs(dy))*.55+Math.sqrt(dx*dx+dy*dy)*.6;if(d<d1){d2=d1;x2=x1;y2=y1;d1=d;x1=px;y1=py;c=hash(a,b,s+7)}else if(d<d2){d2=d;x2=px;y2=py}}
    r[0]=c;r[1]=x-x1;r[2]=y-y1;r[3]=(d2-d1)*Math.min(w,h)*.8;r[4]=c*9999|0}
  return relief([0,0,len,deep],pp,function(x,y,o){var n=N(x*.028+9,y*.034+3),f=N(x*.5+5,y*.5+5),m=N(x*.13+4,y*.15+8),wx=x*.93+y*.37+(N(x*.05,y*.05+4)-.5)*22+(m-.5)*7,wy=y*.93-x*.37+(N(x*.05+40,y*.05)-.5)*22+(f-.5)*2,e,z,k,j;
    cell(wx,wy,38,52,seed,A);cell(wx,wy,14,17,seed+5,B);
    e=o1.inside(x+A[1]*-.35,y+A[2]*-.35)+(m-.5)*.16+(A[0]-.5)*.22;if(e<=0)return NONE;
    z=1+smooth(0,.35,e)*(4+A[0]*9)+fall*(y-deep*.5)+(A[1]*(hash(A[4],1,seed)-.5)+A[2]*(hash(A[4],2,seed)-.4))*.32;if(A[0]>.22)z+=B[0]*4.6+(B[1]*(hash(B[4],1,seed)-.5)+B[2]*(hash(B[4],2,seed)-.4))*.42;z+=(f-.5)*.8+(m-.5)*1.6;
    k=.90+A[0]*.14+(B[0]-.5)*.10+(f-.5)*.18+(n-.5)*.18;set(o,stone[0],stone[1]*(1+(B[0]-.5)*.04),stone[2]*(1-(n-.5)*.12),k);
    blend(o,198,168,146,smooth(.52,.74,N(x*.03+70,y*.03+9))*.55);blend(o,150,142,130,smooth(.58,.78,N(x*.06+20,y*.05+31))*.5); // pink feldspar, gray lichen
    if(A[3]<1.1){z-=(1.1-A[3])*1.4;blend(o,104,92,78,(1-A[3]/1.1)*.42)}if(B[3]<.6&&A[0]>.22)blend(o,140,124,106,(1-B[3]/.6)*.3)
    j=Math.abs(((x*.30+y*.95*.12+(N(x*.02,y*.05)-.5)*22)/21)%1-.5)*21;if(j<1.1&&N(x*.02+60,y*.012)>.52){z-=.8;blend(o,72,64,56,.42*(1-j/1.1))}
    if(o1.sn)z+=snowOn(o,smooth(.42,.56,patchy(N,x,y,.05)*.8+(A[0]-.4)*.2+.03),x,y,N)*1.4;
    else{k=smooth(.58,.68,N(x*.05+50,y*.06+6)*.85+f*.15)*smooth(3.4,1,A[3]);if(k>0){z-=k;blend(o,o1.green[0]*(.8+f*.4),o1.green[1]*(.8+f*.4),o1.green[2]*(.8+f*.4),k*.85)}}
    return Math.max(.4,z)},{top:16,fine:1.3})}
/* What's left of a seawall: river stones set in cement, seen from on top, cracked into lengths that have tipped toward the water. line(x): the bank */
function seawall(pp,seed,len,o1){var N=noise(seed+3),lo=1e9,hi=-1e9,q;for(q=0;q<=len;q+=6){lo=Math.min(lo,o1.line(q));hi=Math.max(hi,o1.line(q))}
  var J=[0],x0=0;while(x0<len){x0+=24+hash(J.length,4,seed)*52;J.push(x0)}
  return relief([-4,lo-14,len+8,hi-lo+34],pp,function(x,y,o){var i=0;while(i<J.length-2&&J[i+1]<x)i++;var a=J[i],b=Math.min(J[i+1],len),h1=hash(i,1,seed),h2=hash(i,2,seed);if(h1>.80&&i)return NONE; // that length is gone
    var mid=(a+b)/2,s=(o1.line(b)-o1.line(a))/Math.max(1,b-a)+(h2-.5)*.10,d=y-(o1.line(mid)+(x-mid)*s)+(h2-.5)*4,n=N(x*.12+4,y*.12+9),f=N(x*.6+5,y*.6+5),e=Math.min(x-a-1.2,b-x-1.2,d+6.5,7-d)-(N(x*.25+i*9,y*.25)-.5)*3.2;if(e<0)return NONE;
    var z=7+smooth(0,1.6,e)*1.4+(h1-.4)*3-d*(h2-.3)*.28,g=6.4,gx=Math.floor(x/g),gy=Math.floor(d/g),d1=99,id=0,k,j;for(j=gy-1;j<gy+2;j++)for(k=gx-1;k<gx+2;k++){var c=Math.hypot((k+.2+hash(k,j,seed)*.6)*g-x,(j+.2+hash(j,k,seed)*.6)*g-d);if(c<d1){d1=c;id=hash(k,j,seed+2)}}
    set(o,190,184,168,.80+n*.22+(f-.5)*.2);if(d1<2.5+id*.8){z+=Math.sqrt(1-Math.pow(d1/(2.5+id*.8),2))*1.5;set(o,146+id*38,138+id*30,126+id*24,.82+(f-.5)*.24)}
    if(o1.sn)z+=snowOn(o,smooth(.40,.56,patchy(N,x,y,.05)*.8+.1),x,y,N)*1.2;else blend(o,70,88,38,smooth(.52,.68,N(x*.06+30,y*.09+3)*.8+f*.2)*.7);
    return z},{top:12,fine:1.8})}
/* A steep bank of loose sand, seen from above. x along the river, y from the top of the picture down to line(x)+deep, the water. It fades into the grass at x 0,
   with a dark lip of sod where it broke off, thin beds of coarser stuff, and runnels straight down where the rain has been */
function sandbank(pp,seed,len,deep,o1){var N=noise(seed+3);
  return relief([0,0,len,deep+30],pp,function(x,y,o){var foot=deep+o1.line(x),n=N(x*.03+9,y*.03+3),m=N(x*.11+4,y*.09+8),f=N(x*.55+5,y*.55+5),up=foot-y,top=foot*1.5*Math.pow(smooth(8,330,x),.8)*(.86+N(x*.021+3,7)*.3)+(N(x*.09,4)-.5)*16+(N(x*.3,14)-.5)*5; // how far up the bare sand goes
    var e=top-up;if(up<-2-m*3||e<-3)return NONE;
    if(e<4&&up>4){set(o,58,44,28,.8+f*.4);o[3]=smooth(-3,0,e);return 16} // the lip, and the dark under it
    var run=N(x*.10+(n-.5)*3,y*.013+30),r2=N(x*.31+(m-.5)*2,y*.03+60),bed=Math.abs(((up*.9+(N(x*.008,3)-.5)*40)/24)%1-.5),t=up/Math.max(40,top),z=2+t*13+(run-.5)*2.6*smooth(0,60,up)+(r2-.5)*.7+(f-.5)*.14+(m-.5)*.7;
    set(o,216,186,136,.90+run*.12+(f-.5)*.09+(n-.5)*.16);blend(o,176,132,82,smooth(.62,.78,n)*.4+smooth(.10,.03,bed)*.22);blend(o,238,216,174,smooth(.55,.75,run)*.35);if(o1.tone)blend(o,o1.tone[0]*(.84+run*.22),o1.tone[1]*(.84+run*.22),o1.tone[2]*(.84+run*.22),.72);
    blend(o,120,92,54,smooth(16,0,up+(m-.5)*12)*.6); // damp at the foot
    blend(o,74,54,32,smooth(22,3,e)*(.35+m*.5));if(f>.84&&m>.60&&up<60){z+=.7;blend(o,150,136,112,.6)}
    if(o1.sn)z+=snowOn(o,smooth(.50,.74,patchy(N,x,y,.03)*.55+(1-run)*.30+smooth(50,6,up)*.18)*.8,x,y,N)*1.2;else{var k=smooth(.64,.80,N(x*.03+50,y*.04+6)*.7+m*.2+f*.12)*smooth(14,40,up);if(o1.tone)k*=smooth(.35,.62,f)*.7;if(k>0){z+=k*f*1.2;blend(o,o1.green[0]*(.8+f*.5),o1.green[1]*(.8+f*.5),o1.green[2]*(.8+f*.5),k*.8)}}
    o[3]=smooth(-3,2,up+m*3);return Math.max(.4,z)},{top:16,fine:1.3})}
/* A farm footbridge: two stringers, planks laid across, a curb along each side. x 0 is its middle, y runs across the creek */
function plank(pp,seed,len,half,sn){var N=noise(seed+3);
  return relief([-half-5,-2,half*2+10,len+4],pp,function(x,y,o){var z=NONE,i=Math.floor(y/9.4),f=y/9.4-i,e=half+(hash(i,7,seed)-.5)*4,a=Math.abs(x);if(y<0||y>len)return NONE;
    var gone=hash(i,4,seed)>.965; // a board that rotted out
    if(a<e&&f>.07&&!gone){z=9+boards(o,y,x,9.4,[168,156,138],seed+1,N,0)+hash(i,2,seed)*.7;if(hash(i,3,seed)>.93)blend(o,196,164,112,.7); // and one the farmer replaced
      if(Math.abs(a-half*.62)<.7&&Math.abs(Math.abs(f-.5)-.22)<.06)blend(o,58,48,42,.8);blend(o,110,112,84,smooth(.60,.78,N(x*.07+4,y*.05+2))*.4);
      var worn=smooth(half*.5,2,a)*.22;blend(o,206,196,176,worn);if(sn)z+=snowOn(o,smooth(.30,.5,patchy(N,x,y,.05)+smooth(4,half,a)*.22-worn*.6),x,y,N)*1.4}
    else if(Math.abs(a-half*.62)<3.4){z=4;set(o,92,78,62,.9)}
    if(Math.abs(a-(half-4))<2.7&&y>3&&y<len-3){var g=N(y*.12+3,x*.9+9);z=14.5+g*.6;set(o,150,138,120,.82+g*.36);if(Math.abs((y+20)%74-37)<.5)blend(o,50,42,36,.8);if(sn)z+=snowOn(o,smooth(.3,.5,N(y*.05,3)+.12),x,y,N)*1.2}
    return z},{top:17})}
/* What it stands on: fieldstone laid in mortar. x across, y toward the water */
function abutment(pp,seed,w,d,sn){var N=noise(seed+5);return relief([0,0,w,d],pp,function(x,y,o){var e=Math.min(x,w-x,d-y)-N(x*.12,y*.12)*3;if(e<0)return NONE;var row=Math.floor(y/8+N(x*.03,y*.02)*.6),fx=x/13+hash(row,1,seed)*3,c=Math.floor(fx),t=hash(c,row,seed),m=Math.min(Math.abs(fx-c),Math.abs(1-fx+c))*13,m2=Math.min(y/8%1,1-y/8%1)*8,j=Math.min(m,m2);
    set(o,146+t*22,142+t*16,132+t*8,.70+t*.36+(N(x*.4,y*.4)-.5)*.3);if(j<1)blend(o,186,180,166,.55);var z=9+smooth(0,2,j)*1.4+t*.8;if(sn&&t>.5)z+=snowOn(o,.7,x,y,N);return z},{top:12})}

/* ---------- Small things ---------- */
// A round hay bale on its side, a: which way its axis points
function bale(pp,seed,a,sn,col){var N=noise(seed+3),c=Math.cos(a),s=Math.sin(a),R=12,L=13.5;
  return relief([-20,-20,40,40],pp,function(x,y,o){var u=x*c+y*s,v=-x*s+y*c,n=N(u*.5+9,v*2.1+7),n2=N(u*1.6+3,v*.5+2),e=n*1.1+n2*.7-.9;if(Math.abs(u)>L+e*.8||Math.abs(v)>R+e*.5)return NONE;
    var z=4+Math.sqrt(Math.max(0,R*R-v*v))*1.05-smooth(L-2.2,L+.6,Math.abs(u))*3.4+e*.75;set(o,col[0],col[1],col[2],.72+n*.5+(n2-.5)*.3);
    var tw=Math.abs((u+40)%4.4-2.2);if(tw<.32){z-=.35;blend(o,236,226,196,.38)}
    if(sn)z+=snowOn(o,smooth(.34,.52,patchy(N,x,y,.1)*.6+smooth(R,2,Math.abs(v))*.36),x,y,N)*1.3;return z},{top:18})}
// A picnic table, a: which way it's turned
function table(pp,seed,a,sn){var N=noise(seed+3),c=Math.cos(a),s=Math.sin(a);
  return relief([-18,-18,36,36],pp,function(x,y,o){var u=x*c+y*s,v=-x*s+y*c,z=NONE;if(Math.abs(u)>14)return NONE;
    if(Math.abs(v)<6){z=boards(o,v+20,u,2.4,[158,134,106],seed,N,.05);z=z>NONE?8+z:NONE}else if(Math.abs(v)>8.4&&Math.abs(v)<12.6){z=boards(o,v+22.1,u,2.1,[146,122,96],seed+2,N,.05);z=z>NONE?4.6+z:NONE}
    if(z===NONE&&Math.abs(Math.abs(u)-9.5)<.8&&Math.abs(v)<12.6){set(o,92,76,60,1);return 3}
    if(z>0&&sn)z+=snowOn(o,smooth(.2,.36,N(x*.12+4,y*.12)+.08),x,y,N)*1.6;return z},{top:11,fine:1.8})}
// Flat stones fitted together. half: how far it reaches, shape(x,y) above zero inside
function flags(pp,seed,half,shape,sn){var N=noise(seed+3);
  return relief([-half,-half,half*2,half*2],pp,function(x,y,o){var e=shape(x,y);if(e<0)return NONE;var g=14,i0=Math.floor(x/g),j0=Math.floor(y/g),d1=99,d2=99,id=0;for(var j=j0-1;j<j0+2;j++)for(var i=i0-1;i<i0+2;i++){var d=Math.hypot((i+.2+hash(i,j,seed)*.6)*g-x,(j+.2+hash(i,j,seed+1)*.6)*g-y);if(d<d1){d2=d1;d1=d;id=hash(i,j,seed+2)}else if(d<d2)d2=d}
    var gap=d2-d1+(N(x*.5,y*.5)-.5)*.8,z;if(gap<1.1||e<.6){set(o,84,80,58,.8+N(x*.6,y*.6)*.4);z=.5}else{var n=N(x*.35+id*50,y*.35);set(o,158+id*26,152+id*16,136+id*4,.78+n*.34+(id-.5)*.12);z=1.7+smooth(1.1,2.6,gap)*.7+n*.35}
    if(sn)z+=snowOn(o,smooth(.50,.62,N(x*.07+5,y*.07+3)*.8+N(x*.3,y*.3)*.2+(gap<1.1?.09:0)),x,y,N)*.8;return z},{top:4})}
// A fence post, standing
function post(pp,seed,sn){var N=noise(seed+3);return relief([-3,-3,6,6],pp,function(x,y,o){var r=Math.hypot(x,y);if(r>2+N(x+5,y+5)*.3)return NONE;set(o,142,124,100,.7+.45*N(r*2.2+seed,4));if(sn&&r<1.8)set(o,244,248,252,1);return 10},{top:11,fine:2})}

/* Limestone that broke along its beds: steps going down toward the river, each split into blocks. x 0 to len, y 0 (uphill) to deep.
   stone: its color, n: how many steps, line(x): how far that part of the outcrop is shifted, moss and sn: how green or snowy the steps are */
function strata(pp,seed,len,deep,n,stone,o1){var N=noise(seed+3),line=o1.line||function(){return 0},drop=o1.drop||5,lo=0,hi=0,q;for(q=0;q<=len;q+=8){lo=Math.min(lo,line(q));hi=Math.max(hi,line(q))}
  // each step's own set of upright cracks
  var J=[],T=[0];for(q=0;q<n;q++)T.push(T[q]+(o1.big?[1.5,.55,1.05,.8][q%4]:.55+hash(q,9,seed)*.95));T=T.map(function(t){return t/T[n]}); // beds are thick and thin
  for(q=0;q<n;q++){var a=[],x=-20;while(x<len+30){a.push(x);x+=18+Math.pow(hash(a.length,q,seed),2)*110}a.push(x);J.push(a)}
  return relief([0,lo-4,len,deep+hi-lo+12],pp,function(x,y,o){y-=line(x);var z=0,k,near=9,front=9,wob=(N(x*.05+3,seed%9)-.5)*9,big=N(x*.03+9,y*.05+3),fine=N(x*.42+5,y*.62+5),top=0,tone=0;
    for(k=0;k<n;k++){var run=o1.runs||0,s0=run<0?-60:hash(k,5,seed)*Math.min(80,len*.2)+(run?k*34:0),s1=run>0?-60:hash(k,6,seed)*Math.min(80,len*.2)+(run?k*34:0), // runs: which end goes on out of the picture
        tap=smooth(0,run?110:26,Math.min(x-s0,len-s1-x)-N(y*.1+k,x*.03+7)*12);if(tap<=0)continue; // every bed runs out in its own place
      var a=J[k],i=0;while(i<a.length-2&&a[i+1]<x)i++;var c=Math.min(x-a[i],a[i+1]-x),edge=deep*(T[k]+(T[k+1]-T[k])*tap)+wob*(.7+k*.12)+(N(x*(o1.big?.008:.017)+k*3,k*7+2)-.5)*deep/n*(o1.big?.8:1.1)+(hash(i,k,seed+4)-.5)*Math.min(5,deep/n*.45)+(N(x*.13+k*9,k*5)-.5)*5+(N(x*.45+k*9,k*5)-.5)*1.6-smooth(1.3,0,c)*.8,t=edge-y;
      if(t>0){z+=drop*tap*smooth(0,1.3,t)*(.8+hash(k,2,seed)*.4);if(t<front){front=t;near=c;top=k;tone=hash(i,k,seed+8)}}}
    if(z<=.3)return NONE;
    var back=y+(N(x*.07+2,8)-.5)*12+(N(x*.4,y*.4)-.5)*5;if(back<0)return NONE;
    var crack=near<.55?1-near/.55:0,l=.92+tone*(o1.big?.24:.13)+(big-.5)*(o1.big?.16:.3)+(fine-.5)*(o1.big?.13:.26);set(o,stone[0]*(1+(big-.5)*.10),stone[1],stone[2]*(1-(big-.5)*.12),l);
    blend(o,66,62,54,smooth(1.6,.2,front)*.35+smooth(.62,.78,N(x*(o1.big?.16:.5)+3,y*.06+4))*(o1.big?.14:.22)); // stains run down over the edge
    z+=(fine-.5)*(o1.big?.2:.42)+(big-.5)*1.4+tone*.3-crack*.9;if(crack)blend(o,46,42,36,crack*.6);
    if(o1.sn){z+=snowOn(o,smooth(.44,.56,patchy(N,x,y,.05)*.75+smooth(1,6,front)*.24),x,y,N)*1.2}
    else{var ms=smooth(.55,.72,patchy(N,x+40,y,.06)+smooth(2,9,front)*.10)*(o1.moss||0);if(ms>0){blend(o,o1.green[0],o1.green[1],o1.green[2],ms*.85);z+=ms*(.5+fine)}}
    o[3]=smooth(0,5,back);return z},{top:Math.min(26,drop*2.6)})}

/* A snowbank that lasted into summer: a soft edge, cupped by the sun, gray with dust, wet ground around it */
function drift(pp,seed,w,h){var N=noise(seed+3);
  return relief([-w*1.5,-h*1.6,w*3,h*3.2],pp,function(x,y,o){var m=1-Math.hypot(x/w,y/h)+(N(x*.035+5,y*.06+5)-.5)*.95+(N(x*.14+2,y*.2+8)-.5)*.3;if(m<-.10)return NONE;if(m<.02){set(o,62,66,48,1);o[3]=smooth(-.10,.02,m)*.5;return 0}
    var cup=N(x*.22+3,y*.34+3),dirt=N(x*.07+20,y*.1+20);set(o,238,244,249,.97+cup*.05);blend(o,170,158,140,smooth(.5,.75,dirt)*.26+smooth(.2,.02,m)*.3);o[3]=smooth(.02,.07,m);return smooth(0,.5,m)*3.6+cup*.8},{top:6,fine:1.2})}

root.Built={relief:relief,cabin:cabin,dock:dock,boat:boat,sugarhouse:sugarhouse,bridge:bridge,plank:plank,truss:truss,trestle:trestle,road:road,slab:slab,crag:crag,outcrop:outcrop,sandbank:sandbank,seawall:seawall,abutment:abutment,bale:bale,table:table,flags:flags,post:post,strata:strata,drift:drift,smooth:smooth,hash:hash};
})(this);
