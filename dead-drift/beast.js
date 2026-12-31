/* Dead Drift: the bodies of the animals. Each one is a rough sculpture in real inches (x: toward the nose, y: to its side, z: up off the ground),
   made of tapering tubes: a trunk, a neck, four legs that reach the ground, a feather at a time for a wing. render() looks at it from straight above,
   works out which way every point faces, and lights it with the same sun as the rocks and trees, so it stands on the ground with a true shadow.
   wildlife.js decides what an animal does; build[kind](A,a) here turns that pose into tubes. */
(function(root){
'use strict';
var TAU=6.283185,SUN=[-.467,-.539,.70],LEAN=[.62,.72]; // LEAN: how far a shadow falls for each inch of height
function rng(s){return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function mix(a,b,t){return a+(b-a)*t}
function cl(x,a,b){return x<a?a:x>b?b:x}
function sm(x){x=cl(x,0,1);return x*x*(3-2*x)}
function hex(h){var n=parseInt(h.substr(1),16);return[n>>16,n>>8&255,n&255]}

/* ---------- Coats and feathers ---------- */
/* c: a color, or stops along the tube [how far, color on top, color down the sides]; fur: how deep the hair is; hair: how fine; shag: how ragged the edge;
   pat: 'feather' rows, 'vane' one feather, 'patch', 'band', 'bar', 'spot', 'scute'; p: that pattern's color; gloss: wet or glassy */
function mat(o){var N=48,st=typeof o.c==='string'?[[0,o.c]]:o.c,D=new Float32Array(N*3),Q=new Float32Array(N*3),i,j,k;
  for(i=0;i<N;i++){var s=i/(N-1);for(j=0;j<st.length-1&&st[j+1][0]<s;j++);var a=st[j],b=st[j+1]||a,t=b===a?0:cl((s-a[0])/(b[0]-a[0]),0,1),p=hex(a[1]),q=hex(b[1]),r=hex(a[2]||o.side||a[1]),u=hex(b[2]||o.side||b[1]);for(k=0;k<3;k++){D[i*3+k]=mix(p[k],q[k],t);Q[i*3+k]=mix(r[k],u[k],t)}}
  return{D:D,Q:Q,N:N,fur:o.fur===undefined?.5:o.fur,hair:o.hair||5,shag:o.shag||0,vary:o.vary===undefined?.35:o.vary,pat:o.pat||'',p:o.p?hex(o.p):null,ps:o.ps||1,gloss:o.gloss||0,sa:o.sa===undefined?.55:o.sa,sb:o.sb===undefined?.95:o.sb,seed:o.seed||0,wild:o.wild||0}}

/* Hair, laid along x and tiled, with the slope of its surface */
var TX=256,hairH,hairX,hairY,lump;
function weave(){var q=rng(77),n,i,j,x,y;hairH=new Float32Array(TX*TX);hairX=new Float32Array(TX*TX);hairY=new Float32Array(TX*TX);lump=new Float32Array(TX*TX);
  for(n=0;n<5200;n++){var x0=q()*TX,y0=q()*TX,l=12+q()*30,sl=(q()-.5)*.34,v=.35+q()*.65,cv=(q()-.5)*.012;for(i=0;i<l;i++){x=(x0+i)&255;var yy=y0+sl*i+cv*i*i,f=v*Math.sin(i/l*3.1416);for(j=0;j<2;j++){y=(Math.floor(yy)+j)&255;var w=f*(j?yy-Math.floor(yy):1-yy+Math.floor(yy)),k=y*TX+x;if(w>hairH[k])hairH[k]=w}}}
  for(y=0;y<TX;y++)for(x=0;x<TX;x++){hairX[y*TX+x]=hairH[y*TX+(x+1&255)]-hairH[y*TX+(x-1&255)];hairY[y*TX+x]=hairH[(y+1&255)*TX+x]-hairH[(y-1&255)*TX+x]}
  [32,16,8].forEach(function(c,o){var g=[],m=TX/c;for(i=0;i<m*m;i++)g.push(q());for(y=0;y<TX;y++)for(x=0;x<TX;x++){var a=x/c|0,b=y/c|0,u=sm(x/c-a),w=sm(y/c-b),a1=(a+1)%m,b1=(b+1)%m;lump[y*TX+x]+=mix(mix(g[b*m+a],g[b*m+a1],u),mix(g[b1*m+a],g[b1*m+a1],u),w)*[.5,.3,.2][o]}})}

/* ---------- From tubes to a lit picture ---------- */
var cap=0,CP,tA,tH,tX,tY,tS,tN,tG,box=[0,0,0,0],H,GX,GY,SS,NN,AA,SG,BW,BH; // height, slope, place along and across the tube, coverage, which piece
function room(n){if(n<=cap)return;cap=n*1.3|0;H=new Float32Array(cap);GX=new Float32Array(cap);GY=new Float32Array(cap);SS=new Float32Array(cap);NN=new Float32Array(cap);AA=new Float32Array(cap);SG=new Int32Array(cap);CP=new Uint8Array(cap);tA=new Float32Array(cap);tH=new Float32Array(cap);tX=new Float32Array(cap);tY=new Float32Array(cap);tS=new Float32Array(cap);tN=new Float32Array(cap);tG=new Int32Array(cap)}
// a tube's stations, eased into a smooth curve: [x,y,z,half width,half height,how far along 0-1,inches along]
function curve(T){var p=T.p,n=p.length,o=[],i,j,k,m=n>2?T.n||3:1,L=0;
  for(i=0;i<n-1;i++){var a=p[i?i-1:0],b=p[i],c=p[i+1],d=p[i+2<n?i+2:n-1];for(j=0;j<m;j++){var t=j/m,q=[];for(k=0;k<5;k++)q.push(m===1?b[k]:.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t));if(q[3]<.02)q[3]=.02;if(q[4]<.02)q[4]=.02;o.push(q)}}
  o.push(p[n-1].slice(0,5));for(i=0;i<o.length;i++){if(i)L+=Math.hypot(o[i][0]-o[i-1][0],o[i][1]-o[i-1][1],o[i][2]-o[i-1][2]);o[i][6]=L}for(i=0;i<o.length;i++)o[i][5]=L?o[i][6]/L:0;return o}
function canvas(w,h){if(typeof document==='undefined')return new OffscreenCanvas(w,h);var c=document.createElement('canvas');c.width=w;c.height=h;return c}
function fit(c,w,h){if(!c)return canvas(w,h);if(c.width<w||c.height<h||c.width>w*1.9+40){c.width=w;c.height=h}return c}
/* b: how softly a tube melts into what's under it; quiet: it lends its shape but not its color (a muscle under the skin); flat: cut off square, not rounded, at the ends;
   e0: how far its rounded tail end sticks out, so its colors can run right to the back of it */
/* o.pic keeps the canvas between calls. k: picture dots to an inch. wet: a waterline at z=0, below which things sink into the green */
function render(o,tubes,hd,k,wet){if(!hairH)weave();var c=Math.cos(hd),s=Math.sin(hd),P=[],i,j,x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,sx0=1e9,sy0=1e9,sx1=-1e9,sy1=-1e9;
  tubes.forEach(function(T){var q=curve(T);q.forEach(function(p){var x=(p[0]*c-p[1]*s)*k,y=(p[0]*s+p[1]*c)*k,z=p[2]*k,w=p[3]*k+T.m.shag*k+1.5;p[0]=x;p[1]=y;p[2]=z;p[3]*=k;p[4]*=k;if(x-w<x0)x0=x-w;if(x+w>x1)x1=x+w;if(y-w<y0)y0=y-w;if(y+w>y1)y1=y+w;
      var X=x+Math.max(0,z)*LEAN[0],Y=y+Math.max(0,z)*LEAN[1];if(X-w<sx0)sx0=X-w;if(X+w>sx1)sx1=X+w;if(Y-w<sy0)sy0=Y-w;if(Y+w>sy1)sy1=Y+w});P.push(q)});
  x0=Math.floor(x0);y0=Math.floor(y0);BW=Math.ceil(x1)-x0+1;BH=Math.ceil(y1)-y0+1;if(!(BW*BH<900000))return null;room(BW*BH);var n=BW*BH;for(i=0;i<n;i++)AA[i]=0;
  var seg=[];tubes.forEach(function(T,t){var q=P[t];T.len=q[q.length-1][6];box[0]=BW;box[1]=BH;box[2]=box[3]=-1;for(j=0;j<q.length-1;j++)cone(q[j],q[j+1],T,seg,x0,y0,k,j>0,j<q.length-2);lay(T,k)});
  var pc=o.pic||(o.pic={});pc.c=fit(pc.c,BW,BH);var g=pc.g&&pc.g.canvas===pc.c?pc.g:pc.g=pc.c.getContext('2d',{willReadFrequently:true}),im=g.createImageData(BW,BH);shadeAll(im.data,seg,k,wet);g.clearRect(0,0,pc.c.width,pc.c.height);g.putImageData(im,0,0);pc.x=x0;pc.y=y0;pc.w=BW;pc.h=BH;pc.k=k;
  // the shadow, painted small so that it comes out soft
  if(!o.noShade){var f=Math.min(1,.62/k*1.0+.12),r=1.2;sx0=Math.floor(sx0*f)-2;sy0=Math.floor(sy0*f)-2;var w=Math.ceil(sx1*f)-sx0+3,h=Math.ceil(sy1*f)-sy0+3;pc.s=fit(pc.s,w,h);g=pc.sg&&pc.sg.canvas===pc.s?pc.sg:pc.sg=pc.s.getContext('2d',{willReadFrequently:true});g.clearRect(0,0,pc.s.width,pc.s.height);g.lineCap='round';g.strokeStyle='#07140f';
    P.forEach(function(q,t){if(tubes[t].dry)return;for(j=0;j<q.length-1;j++){var a=q[j],b=q[j+1];if(wet&&a[2]+a[4]<0&&b[2]+b[4]<0)continue;g.lineWidth=Math.max(.5,(a[3]+b[3])*f*.96);g.beginPath();g.moveTo((a[0]+Math.max(0,a[2])*LEAN[0])*f-sx0,(a[1]+Math.max(0,a[2])*LEAN[1])*f-sy0);g.lineTo((b[0]+Math.max(0,b[2])*LEAN[0])*f-sx0,(b[1]+Math.max(0,b[2])*LEAN[1])*f-sy0+.01);g.stroke()}});pc.sx=sx0;pc.sy=sy0;pc.sw=w;pc.sh=h;pc.sk=k*f}
  return pc}
/* One length of a tube, onto a sheet of its own. ja, jb: whether another length joins it at either end. Just past a joint it runs straight on; further out (the outside
   of a bend) a rounded end fills the gap, and gives way to anything better */
function cone(a,b,T,seg,ox,oy,k,ja,jb){var ax=a[0]-ox,ay=a[1]-oy,dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy,L=Math.sqrt(L2),M=T.m,sh=M.shag*k,mw=Math.max(a[3],b[3],.6)+sh+1,x0=Math.max(0,Math.floor(Math.min(ax,ax+dx)-mw)),x1=Math.min(BW-1,Math.ceil(Math.max(ax,ax+dx)+mw)),y0=Math.max(0,Math.floor(Math.min(ay,ay+dy)-mw)),y1=Math.min(BH-1,Math.ceil(Math.max(ay,ay+dy)+mw)),x,y,id=seg.length,flat=T.flat,cx=L>.001?dx/L:1,cy=L>.001?dy/L:0,sz=L>.6?(b[2]-a[2])/L:0,sr=L>.6?(b[4]-a[4])/L:0;
  sz=cl(sz,-1.6,1.6);sr=cl(sr,-1.2,1.2);seg.push({m:M,x:cx,y:cy,w:(a[3]+b[3])/2/k,T:T.len||1,e:T.e0||0,sd:T.sd||0});if(x0<box[0])box[0]=x0;if(y0<box[1])box[1]=y0;if(x1>box[2])box[2]=x1;if(y1>box[3])box[3]=y1;
  for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++){var px=x-ax,py=y-ay,t=L2>.001?(px*dx+py*dy)/L2:a[2]>b[2]?0:1,ov=t<0?-t*L:t>1?(t-1)*L:0,cp=ov>0&&(t<0?ja:jb)?ov>.5+a[3]*.13?2:1:0;if(flat&&ov>.7)continue;if(cp===1&&ov>L*.6)cp=2;var back=t<0?t*L/k:t>1?(t-1)*L/k:0;if(cp!==1)t=t<0?0:t>1?1:t;else back=0;
    var ex=px-dx*t,ey=py-dy*t,d=ex*ex+ey*ey,w=a[3]+(b[3]-a[3])*t;if(d>(w+sh+1)*(w+sh+1))continue;d=Math.sqrt(d);var S=a[6]+(b[6]-a[6])*t+back,side=cx*ey-cy*ex<0?-1:1,ww=w<.55?.55:w;
    if(sh)ww+=sh*(hairH[((S*7+(side>0?90:0))&255)*TX+((d*3/k)&255)]*1.5-.45);
    var cv=ww-d+.5;if(cv<=0)continue;if(cv>1)cv=1;if(w<.55)cv*=w/.55;var i=y*BW+x,A=tA[i],n=d/ww;if(n>.985)n=.985;var r=Math.sqrt(1-n*n),hr=a[4]+(b[4]-a[4])*t,h=a[2]+(b[2]-a[2])*t+hr*r;
    if(A>0){if(A>cv)cv=A;if(A>.5&&(cp>CP[i]||cp===CP[i]&&h<=tH[i])){tA[i]=cv;continue}}
    var sl=-hr*n/(ww*r);if(sl<-2.6)sl=-2.6;var gl=sz+sr*r,gx=gl*cx,gy=gl*cy;if(d>.001){gx+=sl*ex/d;gy+=sl*ey/d}
    tA[i]=cv;tH[i]=h;tX[i]=gx;tY[i]=gy;tS[i]=S;tN[i]=cl((cx*py-cy*px)/ww,-1,1);tG[i]=id;CP[i]=cp}}
// that sheet laid over the rest of the body
function lay(T,k){var x,y,i,bl=(T.b||0)*k,quiet=T.quiet;for(y=box[1];y<=box[3];y++)for(x=box[0],i=y*BW+x;x<=box[2];x++,i++){var cv=tA[i];if(cv<=0)continue;tA[i]=0;var A=AA[i],h=tH[i];
    if(A<=0){AA[i]=cv;H[i]=h;GX[i]=tX[i];GY[i]=tY[i];SS[i]=tS[i];NN[i]=tN[i];SG[i]=tG[i];continue}
    var df=h-H[i];if(bl&&A>.5&&cv>.5&&df<bl&&df>-bl){var u=.5+.5*df/bl;H[i]=H[i]*(1-u)+h*u+bl*u*(1-u)*.5;GX[i]+=(tX[i]-GX[i])*u;GY[i]+=(tY[i]-GY[i])*u;if(!quiet&&u+(hairH[((y*5)&255)*TX+((x*3)&255)]-.4)*.5>.5){SS[i]=tS[i];NN[i]=tN[i];SG[i]=tG[i]}}
    else if(df>0&&cv>.45||A<.45&&cv>A){H[i]=h;GX[i]=tX[i];GY[i]=tY[i];if(!quiet||A<.5){SS[i]=tS[i];NN[i]=tN[i];SG[i]=tG[i]}}
    AA[i]=1-(1-A)*(1-cv)}}
function soft(x,y){var a=Math.floor(x),b=Math.floor(y),u=x-a,w=y-b;a&=255;b&=255;var a1=a+1&255,b1=(b+1&255)*TX;b*=TX;return(lump[b+a]*(1-u)+lump[b+a1]*u)*(1-w)+(lump[b1+a]*(1-u)+lump[b1+a1]*u)*w}
function shadeAll(D,seg,k,wet){var x,y,i,n=0,q=Math.hypot(SUN[0],SUN[1]),ux=SUN[0]/q,uy=SUN[1]/q,up=SUN[2]/q,st=Math.max(1.5,k*1.1);
  for(y=0;y<BH;y++)for(x=0;x<BW;x++,n++){var A=AA[n];if(A<=0)continue;var G=seg[SG[n]],M=G.m,S=SS[n],N=NN[n],an=N<0?-N:N,h=H[n],gx=GX[n],gy=GY[n],W=N*G.w,s=G.e?(S+G.e)/(G.T+G.e)+N*N*.05+(lump[((W*4+90|0)&255)*TX+((S*4+M.seed*37+99|0)&255)]-.5)*.07:S/G.T,v;if(s<0)s=0;if(s>1)s=1;var li=(s*(M.N-1)+.5|0)*3,m=an<M.sa?0:an>M.sb?1:(an-M.sa)/(M.sb-M.sa);
    var hf=M.hair<k*1.05?M.hair:k*1.05,hi=((W*hf*1.25+S*N*.5+400+G.sd*31|0)&255)*TX+((S*hf+N*N*4+400+G.sd*57|0)&255),lu=lump[((W*5+120+G.sd*17|0)&255)*TX+((S*5+M.seed*37+G.sd*9|0)&255)]-.5;
    if(M.wild)m=cl(m+(lu+hairH[hi]*.3-.1)*M.wild,0,1);
    var r=M.D[li]+(M.Q[li]-M.D[li])*m,g=M.D[li+1]+(M.Q[li+1]-M.D[li+1])*m,b=M.D[li+2]+(M.Q[li+2]-M.D[li+2])*m,al=1+M.vary*(lu*.7+(hairH[hi]-.42)*.75),f=M.fur*1.15,tx=G.x,ty=G.y,dk=1;
    if(f){var ga=-hairX[hi]*f*.7,gb=-hairY[hi]*f;gx+=ga*tx-gb*ty;gy+=ga*ty+gb*tx}
    if(M.pat==='feather'){ // rows of overlapping rounded tips
      var ps=M.ps,row=-S/ps,ri=Math.floor(row),co=W/ps*1.25+(ri&1?.5:0),ci=Math.floor(co),fx=row-ri,fy=(co-ci-.5)*2,e=fx-(1-fy*fy*.75)*.78;if(e>0){ri++;co=W/ps*1.25+(ri&1?.5:0);fy=(co-Math.floor(co)-.5)*2;fx=row-ri+0;e=fx+1-1-(1-fy*fy*.75)*.78;}
      var ed=-e;v=ed<.17?1-ed/.17:0;al*=1-.12*(1-cl(ed*1.6,0,1));if(M.p){r+=(M.p[0]-r)*v*.8;g+=(M.p[1]-g)*v*.8;b+=(M.p[2]-b)*v*.8}else dk*=1-.32*v;var tl=.30*M.fur*2;gx+=tl*tx*(-1)*(v>.5?-1.6:.35);gy+=tl*ty*(-1)*(v>.5?-1.6:.35);if((fy<0?-fy:fy)<.09&&ed>.2)dk*=.92}
    else if(M.pat==='vane'){v=an>.80?(an-.80)/.2:0;dk*=1-.24*v;if(an<.10)dk*=.84;dk*=1-.10*Math.sin((S*2.2-an*2.4)*3)*M.vary;if(M.p&&(S*.9/M.ps-an*.35)%1<.42){r=M.p[0];g=M.p[1];b=M.p[2]}}
    else if(M.pat==='patch'){v=soft(S*1.15+M.seed*57,W*1.35+M.seed*91+300);v=cl((v-.5)*30,0,1);r+=(M.p[0]-r)*v;g+=(M.p[1]-g)*v;b+=(M.p[2]-b)*v}
    else if(M.pat==='band'){v=Math.sin((S+an*an*.7)*TAU/M.ps);if(v>.35){r+=(M.p[0]-r)*.7;g+=(M.p[1]-g)*.7;b+=(M.p[2]-b)*.7}gx+=Math.cos((S+an*an*.7)*TAU/M.ps)*-.45*tx;gy+=Math.cos((S+an*an*.7)*TAU/M.ps)*-.45*ty}
    else if(M.pat==='scute'){var px1=S/M.ps,qy1=W/M.ps*1.1+(Math.floor(px1)&1?.5:0);v=Math.min(Math.abs(px1-Math.floor(px1)-.5),Math.abs(qy1-Math.floor(qy1)-.5));v=.5-Math.max(Math.abs(px1-Math.floor(px1)-.5),Math.abs(qy1-Math.floor(qy1)-.5));if(v<.10)dk*=.72;else dk*=.94+.35*v}
    else if(M.pat==='ring'){v=cl(Math.sin(S*TAU/M.ps+lu)*3,0,1);r+=(M.p[0]-r)*v;g+=(M.p[1]-g)*v;b+=(M.p[2]-b)*v}
    else if(M.pat==='bar'){v=lump[((N*22+G.sd*7+200|0)&255)*TX+((S*M.ps+G.sd*21|0)&255)];v=cl((v-.52)*12,0,1)*(an>.22&&s>.15&&s<.78?1:0)*.75;r+=(M.p[0]-r)*v;g+=(M.p[1]-g)*v;b+=(M.p[2]-b)*v}
    else if(M.pat==='spot'){var qx=S/M.ps,qy=W/M.ps,ix=Math.floor(qx),iy=Math.floor(qy),h1=Math.abs(Math.sin(ix*127.1+iy*311.7+G.sd)*43758.5)%1,h2=h1*57.3%1,ddx=qx-ix-.3-.4*h1,ddy=qy-iy-.3-.4*h2;v=ddx*ddx+ddy*ddy<.05+.05*h2&&h1>.3&&an<.86?.72:0;r+=(M.p[0]-r)*v;g+=(M.p[1]-g)*v;b+=(M.p[2]-b)*v}
    // how squarely it faces the sun, and whether something taller stands in the way
    var nl=1/Math.sqrt(1+gx*gx+gy*gy),dl=(-gx*SUN[0]-gy*SUN[1]+SUN[2])*nl;dl=(dl+.16)/1.16;if(dl<0)dl=0;var sh=1;if(dl>.04)for(i=1;i<6;i++){var X=x+ux*i*st+.5|0,Y=y+uy*i*st+.5|0;if(X<0||Y<0||X>=BW||Y>=BH)break;var j=Y*BW+X;if(AA[j]>.4){var o=H[j]-h-i*st*up-k*.5;if(o>0){v=o/(k*.9);if(v>1)v=1;if(1-v*.78<sh)sh=1-v*.78}}}
    var am=.27+.25*nl,sn=.72*dl*sh,R=(am*.94+sn*1.05)*al*dk,Gg=(am+sn)*al*dk,B=(am*1.13+sn*.90)*al*dk,sp=0;
    if(M.gloss){var hz=SUN[2]+1,hl=1/Math.sqrt(SUN[0]*SUN[0]+SUN[1]*SUN[1]+hz*hz),hh=(-gx*SUN[0]-gy*SUN[1]+hz)*nl*hl;hh*=hh;hh*=hh;hh*=hh;hh*=hh;sp=hh*hh*M.gloss*150*sh}
    r=r*R+sp;g=g*Gg+sp;b=b*B+sp;
    if(wet&&h<k*.25){var dp=-h/k;if(dp<0){A*=1-dp;if(A<=.0)A=0;r=r*.7+255*.10;g=g*.7+255*.12;b=b*.7+255*.12}else{v=1-Math.exp(-dp/wet);r+=(26-r)*v;g+=(54-g)*v;b+=(58-b)*v;A*=.92*Math.exp(-dp/(wet*2.2))}}
    i=n*4;D[i]=r;D[i+1]=g;D[i+2]=b;D[i+3]=A*255}}
/* Paint it. drop: how high above the ground it is, for the shadow; fade: how solid it looks */
function show(g,pc,u,v,un,fade){if(!pc)return;var f=un/pc.k;if(fade<1)g.globalAlpha=fade;g.drawImage(pc.c,0,0,pc.w,pc.h,u+pc.x*f,v+pc.y*f,pc.w*f,pc.h*f);g.globalAlpha=1}
function cast(g,pc,u,v,un,al){if(!pc||!pc.s)return;var f=un/pc.sk;g.globalAlpha=al;g.drawImage(pc.s,0,0,pc.sw,pc.sh,u+pc.sx*f,v+pc.sy*f,pc.sw*f,pc.sh*f);g.globalAlpha=1}
root.Beast={render:render,show:show,cast:cast,mat:mat,mix:mix,cl:cl,sm:sm,rng:rng,lean:LEAN,build:{}};
})(typeof self!=='undefined'?self:this);
