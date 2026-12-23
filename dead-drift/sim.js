/* Dead Drift: river, line and trout. No drawing in here, so it can also run in Node for testing.
   World units: u runs downstream (0 to 1400), v runs across from the far bank (0) to the near bank (600). */
(function(root){
'use strict';
var U=1400,V=600,C=10,NX=U/C,NY=V/C;

function rng(seed){var a=seed>>>0;return function(){a=(a+0x6D2B79F5)|0;var t=Math.imul(a^(a>>>15),1|a);
  t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
function hash(str){var h=2166136261;for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function clamp(x,a,b){return x<a?a:x>b?b:x}
function lerp(a,b,t){return a+(b-a)*t}

/* ---------- River ---------- */
function makeRiver(seed){
  var r=rng(seed),p=[],i;
  for(i=0;i<8;i++)p.push(r()*6.283);
  var R={seed:seed,rocks:[]};
  R.far=function(u){return 74+16*Math.sin(u/190+p[0])+8*Math.sin(u/71+p[1])};
  R.near=function(u){return 512+12*Math.sin(u/230+p[2])+6*Math.sin(u/83+p[3])};
  var c0=.3+r()*.26,cw=.08+r()*.08;
  R.mid=function(u){return c0+cw*Math.sin(u/260+p[4])};      // where the fast tongue runs, 0 far to 1 near
  var n=4+Math.floor(r()*3),tries=0;
  while(R.rocks.length<n&&tries++<200){
    var u=230+r()*820,rad=15+r()*22,v=R.far(u)+45+r()*(R.near(u)-R.far(u)-190),ok=true;
    for(i=0;i<R.rocks.length;i++){var q=R.rocks[i];if(Math.hypot(q.u-u,(q.v-v)*1.6)<150)ok=false}
    if(ok)R.rocks.push({u:u,v:v,r:rad,s:r()*1000|0});
  }
  // Conductance: how easily water moves through each cell. Rocks and banks block it, wakes slow it.
  var K=new Float32Array(NX*NY),D=new Float32Array(NX*NY),x,y,k;
  for(y=0;y<NY;y++)for(x=0;x<NX;x++){
    var cu=(x+.5)*C,cv=(y+.5)*C,a=R.far(cu),b=R.near(cu),t=(cv-a)/(b-a),kk=1e-4,d=0;
    if(t>0&&t<1){
      var e=Math.min(1,Math.min(t,1-t)/.16),g=(t-R.mid(cu))/.17;
      d=e*(.42+.58*Math.exp(-g*g*.7));
      kk=e*(.36+1.05*Math.exp(-g*g))+.03;
      for(i=0;i<R.rocks.length;i++){
        var o=R.rocks[i],du=cu-o.u,dv=cv-o.v,dd=Math.hypot(du,dv);
        if(dd<o.r)kk=1e-4;
        else if(du>0){var L=o.r*6.5,w=o.r*(.85+du/L*.4),s=Math.exp(-(dv*dv)/(w*w))*Math.max(0,1-du/L);
          kk*=1-.8*s;d=Math.min(1,d+.35*s)}
      }
    }
    K[y*NX+x]=kk;D[y*NX+x]=d;
  }
  // Solve for the water surface, then read the current off its slope.
  var h=new Float64Array(NX*NY),E=new Float64Array(NX*NY),S=new Float64Array(NX*NY);
  function hm(a,b){return 2*a*b/(a+b)}
  for(y=0;y<NY;y++)for(x=0;x<NX;x++){k=y*NX+x;h[k]=1-(x+.5)/NX;
    E[k]=x<NX-1?hm(K[k],K[k+1]):0;S[k]=y<NY-1?hm(K[k],K[k+NX]):0}
  for(var it=0;it<420;it++)for(y=0;y<NY;y++)for(x=1;x<NX-1;x++){
    k=y*NX+x;var e1=E[k],w1=E[k-1],s1=S[k],n1=y?S[k-NX]:0,sum=e1+w1+s1+n1;
    var nh=(e1*h[k+1]+w1*h[k-1]+(s1?s1*h[k+NX]:0)+(n1?n1*h[k-NX]:0))/sum;
    h[k]+=1.86*(nh-h[k]);
  }
  var fu=new Float32Array(NX*NY),fv=new Float32Array(NX*NY),tot=0,cnt=0;
  for(y=0;y<NY;y++)for(x=0;x<NX;x++){
    k=y*NX+x;var xe=x<NX-1?E[k]*(h[k]-h[k+1]):null,xw=x?E[k-1]*(h[k-1]-h[k]):null;
    if(xe===null)xe=xw;if(xw===null)xw=xe;
    var ys=y<NY-1?S[k]*(h[k]-h[k+NX]):0,yn=y?S[k-NX]*(h[k-NX]-h[k]):0;
    fu[k]=(xe+xw)/2;fv[k]=(ys+yn)/2;if(K[k]>.01){tot+=fu[k];cnt++}
  }
  var m=48/(tot/cnt);for(k=0;k<fu.length;k++){fu[k]=clamp(fu[k]*m,-20,118);fv[k]=clamp(fv[k]*m,-60,60)}
  function samp(A,u,v){
    var gx=clamp(u/C-.5,0,NX-1.001),gy=clamp(v/C-.5,0,NY-1.001),x=gx|0,y=gy|0,a=gx-x,b=gy-y,k=y*NX+x;
    return (A[k]*(1-a)+A[k+1]*a)*(1-b)+(A[k+NX]*(1-a)+A[k+NX+1]*a)*b}
  R.flow=function(u,v,out){out.u=samp(fu,u,v);out.v=samp(fv,u,v);return out};
  R.speed=function(u,v){return Math.hypot(samp(fu,u,v),samp(fv,u,v))};
  R.depth=function(u,v){return samp(D,u,v)};
  R.wet=function(u,v,pad){pad=pad||0;if(v<R.far(u)+pad||v>R.near(u)-pad)return false;
    for(var i=0;i<R.rocks.length;i++)if(Math.hypot(u-R.rocks[i].u,v-R.rocks[i].v)<R.rocks[i].r+pad)return false;return true};
  return R;
}

/* ---------- Trout ---------- */
var SPECIES=['brown','rainbow','brook','cutthroat'];
function makeFish(R,seed){
  var r=rng(seed^0x5bd1e995),c=[],u,v;
  for(u=420;u<=980;u+=14)for(v=100;v<=470;v+=10){
    if(!R.wet(u,v,16))continue;
    var s=R.speed(u,v),f=Math.max(R.speed(u,v-28),R.speed(u,v+28));
    if(s<16||s>62)continue;
    c.push({u:u,v:v,q:(f-s)/40+R.depth(u,v)*.5+r()*.45});
  }
  c.sort(function(a,b){return b.q-a.q});
  var out=[],n=5+Math.floor(r()*3);
  for(var i=0;i<c.length&&out.length<n;i++){
    var ok=true;for(var j=0;j<out.length;j++)if(Math.abs(out[j].u-c[i].u)<75&&Math.abs(out[j].v-c[i].v)<46)ok=false;
    if(!ok)continue;
    var big=out.length===0,x=r(),len=big?16.5+r()*6.5:7.5+Math.pow(x,1.5)*9;
    var sp=big?(r()<.6?'brown':r()<.6?'rainbow':'cutthroat'):SPECIES[Math.floor(r()*4)];
    if(sp==='brook')len=Math.min(len,13.5);
    len=Math.round(len*4)/4;
    out.push({id:out.length,u:c[i].u,v:c[i].v,x:c[i].u,y:c[i].v,len:len,sp:sp,seed:(r()*1e6)|0,
      need:len<10.5?.3:len<14?.5:len<18?.65:.9,tol:len<10.5?24:len<14?20:len<18?17:15,
      state:'feed',t:0,down:0,refusals:0,ph:r()*6});
  }
  return out;
}

/* ---------- Fly line ---------- */
var N=40;
function makeLine(tip,target,reach,r){
  var pts=[],i,du=target.u-tip.u,dv=target.v-tip.v,D=Math.hypot(du,dv)||1,nx=-dv/D,ny=du/D;
  for(i=0;i<=N;i++){var s=i/N,b=Math.sin(Math.PI*Math.min(1,s/.95)),lead=s>.72?1:.35;
    var w=Math.sin(s*31+r()*.5)*(6*lead)*Math.min(1,(1-s)*9)*Math.min(1,s*6);
    pts.push({u:tip.u+du*s+nx*w+reach*b*Math.min(85,D*.28),v:tip.v+dv*s+ny*w})}
  var L=[];for(i=0;i<N;i++)L.push(Math.hypot(pts[i+1].u-pts[i].u,pts[i+1].v-pts[i].v)*(i>N*.7?1.45:1.1));
  return {p:pts,L:L,fed:1,drag:0,raw:0,mend:0,mt:0,mends:0};
}
var F={u:0,v:0};
function mend(line,dir){if(line.mt>0)return false;line.mend=dir;line.mt=.26;line.mends++;
  if(line.fed<1.24){line.fed*=1.07;for(var i=0;i<N;i++)line.L[i]*=1.07}return true}
function stepLine(line,R,tip,dt){
  var p=line.p,i,k,f=p[N];
  p[0].u=tip.u;p[0].v=tip.v;
  var ou=f.u,ov=f.v;R.flow(ou,ov,F);var wu=F.u,wv=F.v;
  var m=0;if(line.mt>0){m=line.mend*Math.min(dt,line.mt)/.26*66;line.mt-=dt}
  for(i=1;i<=N;i++){
    var q=p[i],air=i<4?i/4:1;R.flow(q.u,q.v,F);
    q.u+=F.u*dt*air;q.v+=F.v*dt*air;
    if(m){var s=i/N;q.u+=m*Math.pow(Math.max(0,Math.sin(Math.PI*Math.min(1,s/.86))),.8)}
  }
  for(k=0;k<34;k++)for(i=0;i<N;i++){
    var a=p[i],b=p[i+1],x=b.u-a.u,y=b.v-a.v,d=Math.sqrt(x*x+y*y),L=line.L[i];
    if(d>L){var c=(d-L)/d;if(i===0){b.u-=x*c;b.v-=y*c}else{c*=.5;a.u+=x*c;a.v+=y*c;b.u-=x*c;b.v-=y*c}}
  }
  var raw=Math.hypot((f.u-ou)/dt-wu,(f.v-ov)/dt-wv);
  line.raw=raw;line.drag+=(raw-line.drag)*Math.min(1,dt/.16);
}
function rodTip(ang,to){var du=to.u-ang.u,dv=to.v-ang.v,d=Math.hypot(du,dv)||1,l=Math.min(74,d*.9);
  return{u:ang.u+du/d*l,v:ang.v+dv/d*l}}

/* ---------- Insects and flies ---------- */
var FLIES=[
  {id:'adams',name:'Parachute Adams',size:16,note:'Gray body, white post. Looks a bit like everything.'},
  {id:'gnat',name:"Griffith’s Gnat",size:20,note:'Tiny peacock body wrapped in grizzly hackle.'},
  {id:'bwo',name:'Blue-Winged Olive',size:18,note:'Small olive body, upright dun-gray wing.'},
  {id:'pmd',name:'Pale Morning Dun',size:16,note:'Pale yellow body, light upright wing.'},
  {id:'march',name:'March Brown',size:12,note:'Big tan mayfly with mottled brown wings.'},
  {id:'trico',name:'Trico Spinner',size:22,note:'Tiny black body, clear wings lying flat.'},
  {id:'rusty',name:'Rusty Spinner',size:16,note:'Rust-colored body, clear wings lying flat.'},
  {id:'caddis',name:'Elk Hair Caddis',size:16,note:'Tan tent-shaped wing swept over the back.'},
  {id:'ocaddis',name:'October Caddis',size:10,note:'Large orange body under a tent wing.'},
  {id:'hopper',name:'Foam Hopper',size:8,note:'Big yellow foam body with kicking legs.'}];
var BUGS={
  midge:{name:'Midges',size:22,look:'Tiny dark specks in little clumps. You have to squint.',m:{gnat:1,trico:.6,bwo:.5,adams:.4}},
  bwo:{name:'Small mayflies',size:18,look:'Little sailboats. Upright gray wings, olive bodies.',m:{bwo:1,adams:.7,pmd:.55,gnat:.5}},
  march:{name:'Large mayflies',size:12,look:'Big tan mayflies with speckled brown wings standing up.',m:{march:1,adams:.65,rusty:.4}},
  pmd:{name:'Pale mayflies',size:16,look:'Butter-yellow bodies with light upright wings.',m:{pmd:1,adams:.6,bwo:.6,rusty:.5}},
  trico:{name:'Tiny spent spinners',size:22,look:'Tiny black mayflies, dead on the water with clear wings out flat.',m:{trico:1,gnat:.65,rusty:.45}},
  rusty:{name:'Spent spinners',size:16,look:'Rust-brown bodies, clear wings flat on the surface.',m:{rusty:1,trico:.5,pmd:.5,adams:.4}},
  caddis:{name:'Caddis',size:16,look:'Tan and moth-like. Wings folded like a pup tent.',m:{caddis:1,ocaddis:.5,adams:.45}},
  ocaddis:{name:'Big orange caddis',size:10,look:'Huge, tent-winged and pumpkin orange underneath.',m:{ocaddis:1,caddis:.6,hopper:.55}},
  hopper:{name:'Grasshoppers',size:8,look:'Wind is blowing hoppers in off the grass. Big, yellow, kicking.',m:{hopper:1,ocaddis:.6,caddis:.45}}};
var SEASONS={
  winter:{from:9,to:16.5,plan:[['midge',.3],['bwo',.74],['midge',1]]},
  spring:{from:8,to:19,plan:[['bwo',.33],['march',.68],['caddis',1]]},
  summer:{from:6,to:21,plan:[['trico',.26],['pmd',.5],['hopper',.76],['rusty',1]]},
  fall:{from:8.5,to:18,plan:[['midge',.28],['bwo',.62],['ocaddis',1]]}};
function match(bug,fly){var m=BUGS[bug].m[fly];return m===undefined?.2:m}
function hatchAt(season,t){var p=SEASONS[season].plan;for(var i=0;i<p.length;i++)if(t<p[i][1])return p[i][0];return p[p.length-1][0]}
function seasonOf(d){var m=d.getMonth();return m===11||m<2?'winter':m<5?'spring':m<8?'summer':'fall'}

/* What a trout thinks of the fly. Returns null for a take, or the reason it refused. */
function judge(fish,bug,fly,drag){
  if(drag>fish.tol)return'drag';
  if(match(bug,fly)<fish.need)return'fly';
  return null}

var api={U:U,V:V,N:N,rng:rng,hash:hash,clamp:clamp,lerp:lerp,makeRiver:makeRiver,makeFish:makeFish,makeLine:makeLine,mend:mend,
  stepLine:stepLine,rodTip:rodTip,FLIES:FLIES,BUGS:BUGS,SEASONS:SEASONS,match:match,hatchAt:hatchAt,seasonOf:seasonOf,judge:judge};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Sim=api;
})(this);
