/* Dead Drift: trees, rocks and logs, seen from straight above.
   Each one is built as a height map first (leaf clusters on boughs, twigs on branches, weathered stone, a tapered trunk) and then lit from the
   upper left with its own shadows, so the shading comes from the shape. Every seed gives a different individual. */
(function(root){
'use strict';
var S=root.Sim,clamp=S.clamp,NONE=-1e6,LX=-.52,LY=-.6,LZ=.61,TAU=6.28318;
function hex(h){return[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)]}
function mix(a,b,t){return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
function smooth(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}
function canvas(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c}
function speck(x,y,s){var a=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1442695041)|0;a=Math.imul(a^a>>>15,-2048144789);a=Math.imul(a^a>>>13,-1028477387);return((a^a>>>16)>>>0)/4294967296}

/* ---------- Height maps ---------- */
function field(n){var H=new Float32Array(n*n);H.fill(NONE);return{n:n,H:H,M:new Uint8Array(n*n)}}
// Raise a ball of leaves (or a twig, or a root) out of the field. rag roughens its edge; m says what it's made of.
function ball(f,x,y,r,z,m,rag,sd,flat){var n=f.n,x0=Math.max(0,x-r-1|0),x1=Math.min(n-1,x+r+1|0),y0=Math.max(0,y-r-1|0),y1=Math.min(n-1,y+r+1|0),i,j,rr=r*r;flat=flat||1;
  for(j=y0;j<=y1;j++)for(i=x0;i<=x1;i++){var dx=i+.5-x,dy=j+.5-y,q=rr-dx*dx-dy*dy;if(rag)q-=rr*rag*speck(i,j,sd);if(q<=0)continue;q=z+Math.sqrt(q)*flat;var k=j*n+i;if(q>f.H[k]){f.H[k]=q;f.M[k]=m}}}
// A tapered limb from a to b
function limb(f,ax,ay,bx,by,ra,rb,za,zb,m){var n=f.n,r=Math.max(ra,rb),x0=Math.max(0,Math.min(ax,bx)-r-1|0),x1=Math.min(n-1,Math.max(ax,bx)+r+1|0),y0=Math.max(0,Math.min(ay,by)-r-1|0),y1=Math.min(n-1,Math.max(ay,by)+r+1|0),vx=bx-ax,vy=by-ay,L=vx*vx+vy*vy||1;
  for(var j=y0;j<=y1;j++)for(var i=x0;i<=x1;i++){var px=i+.5-ax,py=j+.5-ay,t=clamp((px*vx+py*vy)/L,0,1),dx=px-vx*t,dy=py-vy*t,w=ra+(rb-ra)*t,q=w*w-dx*dx-dy*dy;if(q<=0)continue;q=za+(zb-za)*t+Math.sqrt(q);var k=j*n+i;if(q>f.H[k]){f.H[k]=q;f.M[k]=m}}}
/* Light it. col(k,light,x,y) gives the color; light runs from about 0 (deep shade) to 1 (full sun). */
function render(f,col,o){
  o=o||{};var n=f.n,H=f.H,c=canvas(n,n),g=c.getContext('2d'),im=g.createImageData(n,n),d=im.data,x,y,k,i,w=o.ao||Math.max(2,n*.07|0),I=new Float64Array((n+1)*(n+1)),C=new Uint32Array((n+1)*(n+1)),lo=1e9;
  for(k=0;k<H.length;k++)if(H[k]>NONE&&H[k]<lo)lo=H[k];
  for(y=0;y<n;y++){var s=0,q=0;for(x=0;x<n;x++){k=y*n+x;if(H[k]>NONE){s+=H[k];q++}I[(y+1)*(n+1)+x+1]=I[y*(n+1)+x+1]+s;C[(y+1)*(n+1)+x+1]=C[y*(n+1)+x+1]+q}}
  var st=o.steps||[1.5,3,5,8,12],sl=(o.slope||1)*LZ/Math.hypot(LX,LY),ux=LX/Math.hypot(LX,LY),uy=LY/Math.hypot(LX,LY),bump=o.bump||1;
  for(y=0;y<n;y++)for(x=0;x<n;x++){k=y*n+x;var h=H[k];if(h===NONE)continue;
    var l=x&&H[k-1]>NONE?H[k-1]:h-1,r=x<n-1&&H[k+1]>NONE?H[k+1]:h-1,u=y&&H[k-n]>NONE?H[k-n]:h-1,b=y<n-1&&H[k+n]>NONE?H[k+n]:h-1;
    var nx=clamp((l-r)*.5*bump,-3,3),ny=clamp((u-b)*.5*bump,-3,3),z=1/Math.sqrt(1+nx*nx+ny*ny),li=Math.max(0,(nx*LX+ny*LY+LZ)*z),sh=0;
    for(i=0;i<st.length;i++){var X=x+ux*st[i]|0,Y=y+uy*st[i]|0;if(X<0||Y<0||X>=n||Y>=n)break;var e=H[Y*n+X]-h-st[i]*sl;if(e>0)sh=Math.max(sh,Math.min(1,e/(1.2+st[i]*.25)))}
    var ax=Math.max(0,x-w),bx=Math.min(n,x+w+1),ay=Math.max(0,y-w),by=Math.min(n,y+w+1),cn=C[by*(n+1)+bx]-C[ay*(n+1)+bx]-C[by*(n+1)+ax]+C[ay*(n+1)+ax],av=(I[by*(n+1)+bx]-I[ay*(n+1)+bx]-I[by*(n+1)+ax]+I[ay*(n+1)+ax])/cn,
      ao=clamp(.5+(h-av)/(w*(o.aok||1.1)),0,1),L=(.2+.8*li*(1-.8*sh))*(.42+.58*ao);
    var p=col(k,L,x,y,z);if(!p)continue;i=k*4;d[i]=p[0];d[i+1]=p[1];d[i+2]=p[2];
    // soften the outline by how many neighbors are filled
    var a=0;for(var yy=-1;yy<2;yy++)for(var xx=-1;xx<2;xx++){X=x+xx;Y=y+yy;if(X>=0&&Y>=0&&X<n&&Y<n&&H[Y*n+X]>NONE)a++}d[i+3]=255*Math.min(1,a/7)*(p[3]===undefined?1:p[3])}
  g.putImageData(im,0,0);return c}

/* ---------- Leaves ---------- */
// Three colors for one tree: nudged lighter or darker, warmer or cooler, and a touch less candy-bright than the chart
function own(pal,r,k){var a=(r()-.5)*.34*k,b=(r()-.42)*24*k;return pal.map(function(h){var c=hex(h),m=(c[0]+c[1]+c[2])/3;c=mix(c,[m,m,m],.06);c=mix(c,a<0?[12,24,20]:[236,236,190],Math.abs(a));return[c[0]+b,c[1]+b*.25,c[2]-b*.5]})}
function tone(P,L){return L<.3?mix([P[0][0]*.5,P[0][1]*.5,P[0][2]*.55],P[0],L/.3):L<.58?mix(P[0],P[1],(L-.3)/.28):mix(P[1],P[2],clamp((L-.58)/.36,0,1))}
/* A broadleaf tree. Boughs of different sizes reach out unevenly from the trunk, each a heap of leaf clusters, with gaps where you see down to
   the limbs. o.m boughs, o.reach how far out, o.sz bough size, o.cl cluster size, o.open share of clusters missing, o.alt second palette */
function crown(R,seed,pp,pal,o){
  o=o||{};var r=S.rng(seed),pad=1.2,n=Math.round(2*R*pad*pp),K=R*pp,c0=n/2,f=field(n),i,j,k,m=(o.m||8)+(r()*3|0),B=[],ph=r()*TAU,lopx=(r()-.5)*.24,lopy=(r()-.5)*.24,sz=o.sz||.4,Ps=[],turn=r();
  B.push([lopx,lopy,sz*(1+r()*.25),.62]);
  for(i=0;i<m;i++){var a=ph+(i+(r()-.5)*.85)/m*TAU,q=(o.reach||.56)*(.62+r()*.58),s=sz*(.74+r()*.6);B.push([lopx+Math.cos(a)*q,lopy+Math.sin(a)*q,s,.5*(1-q*q)+r()*.16])}
  B.forEach(function(){Ps.push(own(o.alt&&r()<turn*.8?o.alt:pal,r,.55))});var base=own(pal,r,1);Ps=Ps.map(function(p){return p.map(function(c,k){return mix(c,base[k],.5)})});
  // limbs, seen through the gaps
  B.forEach(function(b,k){if(!k)return;var x=c0+b[0]*K,y=c0+b[1]*K;limb(f,c0,c0,x,y,K*.06,K*.025,-K*.1,b[3]*K*.55,200);for(j=0;j<3;j++){a=r()*TAU;limb(f,x,y,x+Math.cos(a)*b[2]*K*.7,y+Math.sin(a)*b[2]*K*.7,K*.022,K*.008,b[3]*K*.5,b[3]*K*.5,200)}});
  var fine=clamp((pp-1)/1.6,0,1),cl=(o.cl||.085)*(1.32-.32*fine),rag=(o.rag===undefined?.75:o.rag)*(.45+.55*fine);
  B.forEach(function(b,k){var cnt=Math.round(10+b[2]*b[2]/(cl*cl)*1.7);for(j=0;j<cnt;j++){if(r()<(o.open||.12))continue;var a=j*2.4+r()*.9,q=Math.sqrt((j+.3)/cnt)*(.92+r()*.24),s=cl*(.55+r()*r()*1.5),dz=Math.sqrt(Math.max(0,1-q*q))*b[2]*.8;
      ball(f,c0+(b[0]+Math.cos(a)*q*b[2])*K,c0+(b[1]+Math.sin(a)*q*b[2])*K,s*K,(b[3]+dz+(r()-.5)*.05)*K*.92,k+1,rag,seed+j,.7)}
    // stray sprays past the edge
    for(j=0;j<9;j++){a=r()*TAU;q=1.02+r()*.22;ball(f,c0+(b[0]+Math.cos(a)*q*b[2])*K,c0+(b[1]+Math.sin(a)*q*b[2])*K,cl*(.24+r()*.3)*K,b[3]*K*.8,k+1,rag,seed+j,.8)}});
  var N=root.Fish.noise(seed+3),bark=o.bark||[104,90,74],q2=.034*K;for(j=0;j<n;j++)for(i=0;i<n;i++){k=j*n+i;if(f.M[k]&&f.M[k]<200)f.H[k]+=(N(i/K*9+5,j/K*9+8)-.5)*q2*2.2+(speck(i,j,seed+9)-.5)*q2*1.5}
  return render(f,function(k,L,x,y){var m=f.M[k],e=speck(x,y,seed);if(m===200)return mix([bark[0]*.35,bark[1]*.35,bark[2]*.38],bark,clamp(L*1.25,0,1));
    var big=N(x/K*3.1+9,y/K*3.1+4);var du=(x+.5-c0)/K,dv=(y+.5-c0)/K;L=L*1.22+(du*LX+dv*LY)*.30+.05+(e-.5)*(.07+.1*fine)+(big-.5)*.14;var p=tone(Ps[m-1],L);if(o.bloom&&e>.72&&L>.3)p=mix(p,o.bloom,.85);if(o.snow){var s=smooth(.40,.6,L+(big-.5)*.5);p=mix(p,mix([186,204,222],[250,252,254],clamp(L*1.3,0,1)),s*.93)}return p},{bump:.8,slope:.75})}

/* ---------- Conifers ---------- */
/* A spruce, fir or cedar from above: uneven whorls of boughs, each a spine with twigs swept forward, stacked into a cone that leans a little.
   o.w bough width, o.br boughs a whorl, o.lay whorls, o.steep height of the cone */
function conifer(R,seed,pp,pal,o){
  o=o||{};var r=S.rng(seed),n=Math.round(2*R*1.16*pp),K=R*pp,c0=n/2,f=field(n),k,i,j,t,lay=o.lay||7,ax=(r()-.5)*.22,ay=(r()-.5)*.22,P=own(pal,r,.9),lop=[r()*TAU,.08+r()*.16],hi=o.steep||1.25,tw=o.w||.15;
  for(k=0;k<lay;k++){var lv=k/lay,reach=1-Math.pow(lv,.9)*.95,cnt=Math.max(4,Math.round((o.br||15)*(1-lv*.5)+r()*2)),off=r()*TAU;
    for(i=0;i<cnt;i++){if(r()<.07)continue;var a=off+(i+(r()-.5)*.75)/cnt*TAU,len=reach*(.72+r()*.36)*(1+Math.cos(a-lop[0])*lop[1]),bend=(r()-.5)*.5,cx=ax*lv,cy=ay*lv,x=c0+cx*K,y=c0+cy*K,st=Math.max(4,Math.round(len*K/Math.max(1.6,K*.036))),dl=len*K/st;
      for(j=0;j<st;j++){t=(j+1)/st;var h=a+bend*t;x+=Math.cos(h)*dl;y+=Math.sin(h)*dl;var z=(hi*(lv+(1-lv)*.0)+(.16*(1-t)-.06*t))*K*.62,w=tw*K*Math.min(1,t*4)*Math.pow(1.04-t,.65)*(.8+r()*.4)*(1-lv*.3);
        ball(f,x,y,Math.max(.8,K*.026),z+K*.03,2,.3,seed+j,1);
        for(var s=-1;s<2;s+=2){var ta=h+s*(.75+r()*.35),tl=w*(.8+r()*.5);limb(f,x,y,x+Math.cos(ta)*tl,y+Math.sin(ta)*tl,Math.max(.75,K*.024),Math.max(.5,K*.01),z+K*.01,z-K*.05,1+(i%3))}}}}
  ball(f,c0+ax*K,c0+ay*K,Math.max(1.2,K*.05),hi*K*.66,1,0,0,1.6);
  var N=root.Fish.noise(seed+3);
  return render(f,function(k,L,x,y){var e=speck(x,y,seed),b=N(x/K*4+9,y/K*4+4);var du=(x+.5-c0)/K,dv=(y+.5-c0)/K;L=L*1.2+(du*LX+dv*LY)*.18+(e-.5)*.12+(b-.5)*.12+(f.M[k]-2)*.018;var p=tone(P,L);if(o.snow){var s=smooth(.46,.64,L+(b-.5)*.8);p=mix(p,mix([178,198,220],[250,252,254],clamp(L*1.35,0,1)),s*.92)}return p},{bump:.75,slope:.7,ao:Math.max(2,n*.06|0),aok:1.5})}
/* A pine: long bare limbs off a trunk you can see, with needle tufts bunched at the ends */
function pine(R,seed,pp,pal,o){
  o=o||{};var r=S.rng(seed),n=Math.round(2*R*1.18*pp),K=R*pp,c0=n/2,f=field(n),i,j,P=own(pal,r,.9),cnt=(o.br||11)+(r()*4|0),ph=r()*TAU,ax=(r()-.5)*.2,ay=(r()-.5)*.2;
  function tuft(x,y,s,z,m){for(var i=0;i<7;i++){var a=r()*TAU,q=Math.sqrt(i/7)*s*.8;ball(f,x+Math.cos(a)*q,y+Math.sin(a)*q,s*(.34+r()*.3),z+(1-i/7)*s*.4,m,.95,seed+m+i,.8)}for(i=0;i<9;i++){a=i/9*TAU+r()*.5;var l=s*(.95+r()*.4);limb(f,x+Math.cos(a)*s*.4,y+Math.sin(a)*s*.4,x+Math.cos(a)*l,y+Math.sin(a)*l,Math.max(.6,s*.09),Math.max(.45,s*.03),z+s*.2,z-s*.1,m)}}
  for(i=0;i<cnt;i++){var up=i/cnt,a=ph+i*2.4+(r()-.5)*.6,len=(1-up*.72)*(.66+r()*.32),z=(.25+up*.75)*K*.7,x0=c0+ax*K*up,y0=c0+ay*K*up,x1=x0+Math.cos(a)*len*K,y1=y0+Math.sin(a)*len*K;
    limb(f,x0,y0,x1,y1,K*.035,K*.014,z-K*.1,z,200);var tn=5+(r()*4|0);
    for(j=0;j<tn;j++){var t=1-j*.115-r()*.08,sd=j?(j%2?1:-1)*(.07+r()*.13):0;if(t<.25)break;tuft(x0+(x1-x0)*t-Math.sin(a)*sd*K,y0+(y1-y0)*t+Math.cos(a)*sd*K,K*(o.tf||.135)*(.7+r()*.6),z+r()*K*.06,1+(i%4))}}
  tuft(c0+ax*K,c0+ay*K,K*.15,K*.78,2);
  return render(f,function(k,L,x,y){var m=f.M[k],e=speck(x,y,seed);if(m===200)return mix([46,30,22],o.bark||[158,106,74],clamp(L*1.2,0,1));var du=(x+.5-c0)/K,dv=(y+.5-c0)/K;L=L*1.12+(du*LX+dv*LY)*.24+.03+(e-.5)*.13+(m-2.5)*.03;var p=tone(P,L);if(o.snow)p=mix(p,mix([178,198,220],[250,252,254],clamp(L*1.35,0,1)),smooth(.42,.6,L+(speck(x>>2,y>>2,seed)-.5)*.3)*.94);return p},{bump:.75,slope:.75,aok:1.5})}

/* Big-leaved plants of the wet forest floor. Each leaf is a spread of overlapping lobes around a rib.
   o.n leaves, o.lobes: 1 for a long paddle (skunk cabbage), more for a maple shape on a long stalk (devil's club), o.dot a flower in the middle */
function rosette(R,seed,pp,pal,o){
  var r=S.rng(seed),n=Math.round(2*R*1.24*pp),K=R*pp,c0=n/2,f=field(n),i,j,k,P=own(pal,r,.7),ph=r()*TAU,lob=o.lobes||1;
  for(i=0;i<o.n;i++){var a=ph+i*2.4+(r()-.5)*.5,z=K*(.1+i/o.n*.45),L=K*(.72+r()*.32)*(1-i/o.n*.32),dx=Math.cos(a),dy=Math.sin(a),m=1+i%3;
    if(lob===1){var st=Math.max(5,L/Math.max(1,pp*.8)|0),bend=(r()-.5)*.5;for(j=0;j<=st;j++){var t=j/st,b=a+bend*t,w=K*.2*Math.sin(Math.min(1,.1+t*.92)*3.05);ball(f,c0+Math.cos(b)*L*t,c0+Math.sin(b)*L*t,Math.max(.8,w),z+Math.sin(t*3)*K*.12,m,.1,seed+i,.4)}}
    else{var q=.34+r()*.42,x=c0+dx*K*q*(i<2?.2:1),y=c0+dy*K*q*(i<2?.2:1),s=K*(.3+r()*.14);for(k=0;k<lob;k++){var g=a+(k/(lob-1)-.5)*4.2,l=s*(1-Math.abs(k/(lob-1)-.5)*.5);limb(f,x,y,x+Math.cos(g)*l,y+Math.sin(g)*l,s*.36,s*.08,z,z-K*.05,m)}}}
  if(o.dot)ball(f,c0,c0,K*.17,K*.7,9,0,0,1);
  return render(f,function(k,L,x,y){if(f.M[k]===9)return mix([150,110,10],[255,226,60],clamp(L*1.2,0,1));return tone(P,L*1.18+.04+(speck(x,y,seed)-.5)*.08+(f.M[k]-2)*.05)},{bump:.9,slope:.8,aok:1.4})}

/* ---------- Bare trees ---------- */
function bare(R,seed,pp,o){
  o=o||{};var r=S.rng(seed),n=Math.round(2*R*1.16*pp),K=R*pp,c0=n/2,f=field(n),col=hex(o.col||'#6d5d50'),dead=o.dead;
  function go(x,y,a,l,w,z,dp){var seg=2,i;for(i=0;i<seg;i++){var b=a+(r()-.5)*.55,ex=x+Math.cos(b)*l/seg,ey=y+Math.sin(b)*l/seg,w2=w*.82;limb(f,x,y,ex,ey,Math.max(.55,w),Math.max(.5,w2),z,z+l*.12,1);x=ex;y=ey;w=w2;z+=l*.1;a=b;
      if(dp>0&&r()<.75)go(x,y,a+(r()<.5?-1:1)*(.45+r()*.6),l*(.45+r()*.3),w*.6,z,dp-1)}
    if(dp>0){var k=r()<.7?2:3;for(i=0;i<k;i++)go(x,y,a+(i-(k-1)/2)*(.5+r()*.5),l*(.52+r()*.28),w*.68,z,dp-1)}}
  var m=(dead?3:4)+(r()*3|0),ph=r()*TAU;for(var i=0;i<m;i++)go(c0,c0,ph+(i+(r()-.5)*.7)/m*TAU,K*.4*(.7+r()*.55),K*(dead?.075:.062),0,dead?2:3);
  ball(f,c0,c0,K*.09,K*.04,1,0,0,1);
  return render(f,function(k,L,x,y){var e=speck(x,y,seed),p=mix([col[0]*.34,col[1]*.34,col[2]*.38],mix(col,[255,250,240],.22),clamp(L*1.25+(e-.5)*.12,0,1));if(o.snow&&L>.42)p=mix(p,[248,251,253],.82);return p},{steps:[1.5,3,5],ao:2,aok:3})}

/* ---------- Stone ---------- */
/* A boulder that has spent a few thousand years in a river: a lumpy, lopsided dome with worn planes, cracks and grain. form: round, block or slab.
   o.wet draws the dark band at the waterline, o.long lets it stretch (off for boulders the current has to flow around). */
function rock(R,seed,pp,base,o){
  o=o||{};var r=S.rng(seed),N=root.Fish.noise(seed+9),n=Math.round(2*R*1.24*pp),K=R*pp,f=field(n),i,x,y,q=r(),form=o.form||(q<.55?'round':q<.82?'block':'slab'),asp=o.long?.62+r()*.3:.82+r()*.14,th=r()*TAU,ct=Math.cos(th),sn=Math.sin(th),W=[],P=[],hgt=form==='slab'?.34:form==='block'?.56:.6;
  for(i=2;i<7;i++)W.push([i,(.13+r()*.1)/i*(form==='block'?1.25:1),r()*TAU]);
  var np=form==='round'?3:form==='block'?6:4;for(i=0;i<np;i++){var a=(i+r()*.8)/np*TAU;P.push([Math.cos(a),Math.sin(a),(form==='block'?.70:.80)+r()*.2,form==='slab'?2.4:.8+r()*.9])}
  var tx=(r()-.5)*.3,ty=(r()-.5)*.3,crk=r()<.6||R>20,ca=r()*TAU,cc=Math.cos(ca),cs=Math.sin(ca),co=(r()-.5)*.6,layer=form==='slab'||r()<.25,big=R>16;
  var X=new Float32Array(n*n);
  for(y=0;y<n;y++)for(x=0;x<n;x++){var u=(x+.5)/K-1.24,v=(y+.5)/K-1.24,px=u*ct+v*sn,py=(-u*sn+v*ct)/asp,d=Math.hypot(px,py);if(d>1.35)continue;var an=Math.atan2(py,px),rad=1;for(i=0;i<5;i++)rad+=W[i][1]*Math.cos(W[i][0]*an+W[i][2]);
    var g1=N(px*2.1+20,py*2.1+20),g2=N(px*5.2+11,py*5.2+31),g3=N(px*13+7,py*13+3);rad*=o.big?.95+(g1-.5)*.05+(g2-.5)*.03+(g3-.5)*.016:.93+(g2-.5)*.1+(g3-.5)*.05;var e=d/rad;if(e>=1)continue;
    var h=hgt*Math.pow(1-Math.pow(e,2.5),.58)*(1+tx*px+ty*py);
    for(i=0;i<np;i++){var pl=P[i],w=(pl[2]-px*pl[0]-py*pl[1])*pl[3]*hgt*1.5+.02,k=.09;if(w<h+k){var mm=Math.max(0,k-Math.abs(h-w))/k;h=Math.min(h,w)-mm*mm*k*.25}} // worn planes, softly joined
    if(o.big){var g4=N(u*R*.13+60,v*R*.13+9),g5=N(u*R*.42+5,v*R*.42+70),pit=smooth(.62,.74,N(u*R*.2+15,v*R*.2+44));h+=(g1-.5)*.10+(g2-.5)*.026+(g3-.5)*.012+((g4-.5)*3+(g5-.5)*.9-pit*.7)/R}else h+=(g1-.5)*.13+(g2-.5)*.065+(g3-.5)*.028; // the giants are worn smooth
    if(layer&&(!o.big||form==='slab'))h+=Math.sin((px*.4+py)*(form==='slab'?17:11)+g2*3)*.012;
    if(crk){var line=px*cc+py*cs-co+(g1-.5)*(o.big?.16:.5)+(g2-.5)*(o.big?.03:.12),br=Math.abs(line);if(br<(o.big?.011:.022))h-=o.big?.03*(1-br/.011):.07*(1-br/.022);else if(line>0)h-=.022}
    if(h<-.03)continue;if(h<.004)h=.004;f.H[y*n+x]=h*K;f.M[y*n+x]=1;X[y*n+x]=h/hgt}
  var L0=[];if(o.lichen!==0)for(i=0;i<(big?15:4);i++)L0.push([(r()-.5)*1.5,(r()-.5)*1.5,.03+r()*r()*.13,r()]);
  var cool=o.big?mix(base,[104,84,78],.26):mix(base,[70,86,104],.35),warm=mix(base,[232,220,196],.3);
  return render(f,function(k,L,x,y){var u=(x+.5)/K-1.24,v=(y+.5)/K-1.24,g1=N(u*2.6+40,v*2.6+20),g3=N(u*15+7,v*15+33),e=speck(x,y,seed),z=X[k];
    var b=mix(cool,warm,smooth(.2,.75,g1*.6+z*.45)),l=.40+L*1.14+(g3-.5)*.12;b=[b[0]*l,b[1]*l,b[2]*l];
    if(e>.93)b=mix(b,[245,240,228],.24);else if(e<.09)b=mix(b,[18,20,24],.24); // mineral flecks
    for(var i=0;i<L0.length;i++){var q=L0[i],dd=Math.hypot(u-q[0],v-q[1])/q[2]+(g3-.5)*1.1;if(dd<1&&z>.35)b=mix(b,q[3]<.7?(o.warm?[214,186,120]:[176,186,160]):[206,142,62],(dd>.55?.42:.24)*(q[3]<.7?1:.7))}
    if(o.moss){var ms=smooth(.52,.68,g1*.62+N(u*7+3,v*7+9)*.3+(.5-L)*.16)*o.moss;b=mix(b,mix([34,54,22],[128,150,66],clamp(L*1.1+(e-.5)*.3,0,1)),ms*.88)}
    if(o.snow){var s=smooth(.30,.42,z+(N(u*5,v*5)-.5)*.35);b=mix(b,mix([176,196,218],[251,253,255],clamp(L*1.35,0,1)),s)}
    if(o.wet&&z<.30)b=mix(b,[24,34,34],(.30-z)/.30*.6);
    return b},{bump:1.1,slope:.9,aok:1.6})}

/* ---------- Logs ---------- */
/* A drowned tree: root wad on the bank, a trunk that tapers and bends, broken limbs, weathered gray wood with bark still hanging on in places.
   Drawn already turned to its angle so the light stays right. Returns the canvas; its middle is the middle of the trunk. */
function log(len,w,an,seed,pp,o){
  o=o||{};var r=S.rng(seed),ext=len*1.22+w*5,n=Math.round(ext*pp),c0=n/2,f=field(n),ca=Math.cos(an),sa=Math.sin(an),i,segs=9,bend=(r()-.5)*len*.12,b2=(r()-.5)*len*.05,pts=[],W=w*pp;
  function at(s,t){var x=(s-.5)*len,y=Math.sin(s*3.1)*bend+Math.sin(s*6.3)*b2+(t||0);return[c0+(x*ca-y*sa)*pp,c0+(x*sa+y*ca)*pp]}
  function wid(s){return o.cut?W*(1-.3*s+.05*Math.sin(s*11+seed)):W*(1-.5*Math.pow(s,1.2))*(1+.35*Math.max(0,1-s*9))}
  // roots, splayed like fingers
  var rn=o.cut?0:8+(r()*4|0);for(i=0;i<rn;i++){var p=at(.02,(i/(rn-1)-.5)*w*1.7),a=an+3.1416+(i/(rn-1)-.5)*-2.5+(r()-.5)*.5,l=W*(1+r()*1.5),mx=p[0]+Math.cos(a)*l*.55,my=p[1]+Math.sin(a)*l*.55,a2=a+(r()-.5)*1.3;limb(f,p[0],p[1],mx,my,W*.34,W*.2,W*(r()*.7-.2),W*.1,3);limb(f,mx,my,mx+Math.cos(a2)*l*.6,my+Math.sin(a2)*l*.6,W*.19,W*.05,W*.1,-W*.1,3)}
  for(i=0;i<segs;i++){var s=i/segs,A=at(s),B=at(s+1/segs);limb(f,A[0],A[1],B[0],B[1],wid(s),wid(s+1/segs),0,0,1)}
  // broken limbs
  var ln=o.cut?1+(r()*2|0):3+(r()*4|0);for(i=0;i<ln;i++){s=.25+r()*.65;p=at(s);var sd=r()<.5?-1:1;a=an+sd*(.5+r()*.7);l=w*(o.cut?.7+r()*.6:1.6+r()*3.4)*pp;mx=p[0]+Math.cos(a)*l*.6;my=p[1]+Math.sin(a)*l*.6;a2=a+(r()-.5)*.7;limb(f,p[0],p[1],mx,my,wid(s)*.32,wid(s)*.2,W*.35,W*.5,2);limb(f,mx,my,mx+Math.cos(a2)*l*.5,my+Math.sin(a2)*l*.5,wid(s)*.18,W*.05,W*.5,W*.3,2);if(r()<.5)limb(f,mx,my,mx+Math.cos(a2-sd*.9)*l*.35,my+Math.sin(a2-sd*.9)*l*.35,wid(s)*.12,W*.04,W*.5,W*.4,2)}
  // splintered top
  for(i=0;i<5;i++){p=at(.985,(i-2)*w*.17);a=an+(r()-.5)*.35;l=W*(.4+r()*1.1);limb(f,p[0],p[1],p[0]+Math.cos(a)*l,p[1]+Math.sin(a)*l,W*.13,W*.03,W*.1,0,2)}
  var N=root.Fish.noise(seed+4),grain=new Float32Array(n*n),bk=new Float32Array(n*n),k,x,y;
  for(y=0;y<n;y++)for(x=0;x<n;x++){k=y*n+x;if(f.H[k]===NONE)continue;var dx=(x+.5-c0)/pp,dy=(y+.5-c0)/pp,al=dx*ca+dy*sa,ac=-dx*sa+dy*ca-(Math.sin((al/len+.5)*3.1)*bend),g1=N(al*.09+40,ac*1.25+30),g2=N(al*.2+4,ac*2.6+20),bz=N(al*.05+9,ac*.22+5)*.7+N(al*.3+3,ac*.6+8)*.3;
    grain[k]=f.M[k]===1?g1*.6+g2*.4:.42+N(dx*.9+5,dy*.9+60)*.3;bk[k]=f.M[k]===1?smooth(.5,.56,bz):0;f.H[k]+=(grain[k]-.5)*W*.2+(bk[k]?W*.1*(.6+N(al*.6,ac*.9+50)):0)}
  var wood=o.wood||[158,144,126],bark=o.bark||[88,68,50];
  return render(f,function(k,L,x,y){var dx=(x+.5-c0)/pp,dy=(y+.5-c0)/pp,s=(dx*ca+dy*sa)/len+.5,e=speck(x,y,seed),G=grain[k],b=mix(mix([92,78,62],wood,smooth(.25,.7,G)),bark,bk[k]*.9),l=.24+L*1.16+(e-.5)*.08;if(G<.27&&!bk[k])l*=.68;b=[b[0]*l,b[1]*l,b[2]*l];
    if(o.moss){var ms=smooth(.55,.7,N(dx*.12+70,dy*.12+3)+(speck(x>>1,y>>1,7)-.5)*.12)*o.moss;b=mix(b,mix([36,54,22],[124,146,62],clamp(L*1.15,0,1)),ms*.8)}
    if(o.snow&&L>.36)b=mix(b,mix([190,208,226],[251,253,255],clamp(L*1.4,0,1)),smooth(.36,.52,L)*.95*(o.dry?1:1-smooth(.62,.8,s)));
    var under=o.dry?0:smooth(.52,.9,s); // the far end lies in the water, unless it's dry: it darkens, then goes under
    if(under&&o.water)b=mix(b,[o.water[0]*.7,o.water[1]*.7,o.water[2]*.7],under*.62);return[b[0],b[1],b[2],1-under*.45]},{bump:1,slope:.8,aok:1.8,ao:Math.max(2,W*.9|0)})}

root.Nature={field:field,ball:ball,limb:limb,render:render,own:own,tone:tone,speck:speck,crown:crown,conifer:conifer,rosette:rosette,pine:pine,bare:bare,rock:rock,log:log};
})(this);
