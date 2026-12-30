/* Dead Drift: how a hooked trout fights. No drawing in here, so it can also run in Node for testing.
   Every trout has a temper: its species sets the leaning, its own seed bends that, and the water it's in decides what's worth trying.
   It strings together moves from that temper instead of following a script. The same few controls answer all of them, but not the same way:
     run     straight off with your line. Give it line, or lean on it if it's small or tired
     jump    in the air, sometimes twice. Just for show: nothing you do during one can lose the fish
     dig     head down in the deepest water close by, thumping. Pulling straight gains nothing; the rod low to one side, then the other, does
     charge  straight at you. The line goes slack unless you keep pulling
     circle  a wide swing around you. Rod the other way turns it
     thrash  rolling on top. Pull too hard on a good one and it breaks off
     cover   for a boulder or a log. Rod the other way, before it gets there */
(function(root){
'use strict';
var S=root.Sim,clamp=S.clamp,lerp=S.lerp;
/* The weights are how often it tries each move. speed: how fast it runs, grit: how long it lasts, rest: how long it sulks between moves,
   down: how much it likes to go with the current, leaps: most jumps in one fight. */
var TEMPER={
  rainbow:{run:1.1,jump:1.2,dig:.2,charge:.45,circle:.3,thrash:.25,cover:.6,speed:1.15,grit:1,rest:.8,down:.5,leaps:4},
  mccloud:{run:1,jump:1.2,dig:.2,charge:.5,circle:.4,thrash:.3,cover:.9,speed:1.15,grit:.95,rest:.65,down:.3,leaps:4},
  steelhead:{run:1.9,jump:1.3,dig:.35,charge:.55,circle:.3,thrash:.2,cover:.5,speed:1.4,grit:1.25,rest:.9,down:1,leaps:5},
  brown:{run:.6,jump:.22,dig:1.4,charge:.3,circle:.45,thrash:.4,cover:1.6,speed:.95,grit:1.15,rest:1.25,down:.3,leaps:2},
  brook:{run:.5,jump:.1,dig:1.2,charge:.3,circle:1,thrash:.9,cover:.9,speed:.9,grit:.9,rest:.7,down:.1,leaps:1},
  cutthroat:{run:.55,jump:.3,dig:.8,charge:.35,circle:.9,thrash:1.2,cover:.5,speed:.9,grit:1,rest:1.15,down:.4,leaps:2},
  cutbow:{run:1,jump:.9,dig:.5,charge:.4,circle:.5,thrash:.7,cover:.6,speed:1.1,grit:1.1,rest:.9,down:.5,leaps:3},
  tiger:{run:1,jump:.5,dig:.9,charge:1,circle:.6,thrash:.9,cover:1,speed:1.1,grit:1.15,rest:.45,down:.1,leaps:3},
  golden:{run:1.4,jump:.6,dig:.2,charge:.5,circle:.9,thrash:.5,cover:.5,speed:1.2,grit:.85,rest:.45,down:.2,leaps:2},
  dolly:{run:.7,jump:.1,dig:1.3,charge:.3,circle:.6,thrash:1.1,cover:.6,speed:.9,grit:1.05,rest:1,down:.5,leaps:1}};
var LIKE={apache:['cutthroat',{dig:1.1,cover:.9,rest:.9}],gila:['cutthroat',{cover:1.1,run:.7,rest:.8}],greenback:['cutthroat',{thrash:1.4,rest:.7}],coastal:['cutthroat',{jump:.8,cover:1.2,run:.8,speed:1.05,rest:.75}]};
Object.keys(LIKE).forEach(function(k){var o={},b=TEMPER[LIKE[k][0]],m;for(m in b)o[m]=b[m];for(m in LIKE[k][1])o[m]=LIKE[k][1][m];TEMPER[k]=o});
/* The old trout with names each have a way of going about it. first: how it answers the hook */
var LEGEND={
  'The Deacon':{first:'dig',dig:2.4,cover:1.6},'Old Marmalade':{first:'thrash',thrash:2,circle:1.6},'The Landlord':{first:'cover',cover:3.2,dig:1.4},
  'The Night Clerk':{first:'dig',dig:2.4,rest:1.5},'Freight Train':{first:'run',run:3.4,down:1.5,speed:1.35},'The Professor':{first:'charge',charge:2.2,circle:1.2},
  'The Widow':{first:'run',cover:2.6,charge:1.2},'The Duchess':{first:'jump',jump:2.6,leaps:6},'Nugget':{first:'circle',circle:2,jump:1.4,leaps:4},
  'Old Piney':{first:'cover',cover:2.2,jump:1.4},'The Ghost':{first:'charge',charge:2,cover:1.8},'Buttermilk':{first:'dig',dig:2,cover:2},
  'Old Brass':{first:'circle',circle:2,dig:1.4},'Ember':{first:'jump',jump:1.6,run:1.4,leaps:4},'The Mayor':{first:'thrash',thrash:2,circle:1.4},'Old Luck':{first:'run',run:3,jump:1.8,down:1.5,leaps:6}};
var MOVES=['run','jump','dig','charge','circle','thrash','cover'];
var F={u:0,v:0};
function angleOff(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b))}

function temper(f){var b=TEMPER[f.sp]||TEMPER.rainbow,o={},k,r=S.rng((f.seed^0x2f6e2b1)>>>0);r();for(k in b)o[k]=b[k];
  // no two alike: some moves come easily to this one and some never occur to it
  MOVES.forEach(function(m){o[m]*=.25+1.5*r()});o.grit*=.8+.45*r();o.speed*=.88+.24*r();o.rest*=.7+.6*r();o.down+=r()*.5-.2;o.first='';
  if(f.legend){var L=LEGEND[f.legend.name];for(k in L)o[k]=L[k];o.grit*=1.1}
  return o}

function start(f,rand){rand=rand||Math.random;var z={f:f,u:f.x,v:f.y,T:.35,stam:1,run:0,next:.2+rand()*.7,warn:0,slack:0,a:0,big:f.legend?2.1:clamp(f.len/15,.55,1.55),t:0,covers:0,jumps:0,
  kind:'',mt:0,side:0,sideT:-9,did:'',rand:rand,k:temper(f),h:0,way:null,pulse:0,bz:0,seen:{}};
  z.reel=f.len>=15||f.sp==='steelhead'||!!f.legend; // worth getting on the reel. Anything smaller is stripped in by hand
  if(f.sp==='steelhead')z.big=Math.max(z.big,1.85);
  z.size=clamp(f.len/15,.45,1.45);if(f.sp==='steelhead'||f.legend)z.size=Math.max(z.size,1.3);
  z.k.grit*=lerp(1.4,1.95,clamp((z.size-.45)/.75,0,1)); // a good trout has to be worn down, a little one gives up sooner
  z.first=z.k.first||pick(z,{});if(rand()<.2&&!z.k.first){z.first='';z.next=1.3+rand()*1.2} // some don't seem to know they're hooked yet
  return z}

/* What it tries next. e has what the water offers: cover, d (distance to you), deep (how much deeper it is close by) */
function pick(z,e){var k=z.k,o={},m,sum=0,x,tired=1-z.stam;
  MOVES.forEach(function(m){o[m]=k[m]});
  if(e.d!==undefined){
    o.run*=.35+.9*z.stam;o.jump*=z.jumps>=k.leaps||z.stam<.22?0:.5+.6*z.stam;o.dig*=.6+e.deep*1.6;o.charge*=e.d<150||z.stam<.3?0:e.d/180;o.circle*=e.d<110?.3:1;o.thrash*=.5+tired*1.5;
    o.cover*=e.cover&&z.covers<(z.f.legend?4:2)?1.3/(1+z.covers):0;
    if(z.did)o[z.did]*=z.did==='run'?.7:.45}                                                // rarely the same trick twice running
  else{o.cover=0;o.thrash*=.7}
  for(m in o)sum+=o[m];x=z.rand()*sum;for(m in o){x-=o[m];if(x<=0)return m}return'run'}

// Which way to go: off from you, with the current or not, toward deep water, and never onto the bank
function heading(z,e,love,out){var i,best=0,bs=-1e9,R=e.river,away=Math.atan2(z.v-e.ang.v,z.u-e.ang.u);
  for(i=0;i<16;i++){var a=i/16*6.2832+z.rand()*.3,c=Math.cos(a),s=Math.sin(a),q=0,j,ok=0;for(j=1;j<4;j++){var u=z.u+c*j*38,v=z.v+s*j*38;if(u<320||u>1070||!R.wet(u,v,10))break;ok++;q+=R.depth(u,v)/3}
    q=q*love+Math.cos(a-away)*out+c*z.k.down*.7+z.rand()*.9-(3-ok)*1.1;if(q>bs){bs=q;best=a}}
  return best}
function begin(z,m,e){var r=z.rand;z.kind=m;z.did=m;z.turned=false;z.way=null;z.mt=0;
  if(m==='cover'){z.cover=e.findCover(z);if(z.cover){z.covers++;z.warn=.6}else{z.kind='run';z.warn=.35}}
  else if(m==='jump'){z.jumps++;z.warn=.3}
  else if(m==='run')z.warn=r()<.35?.12:.4;
  else z.warn=.2;
  e.fx.warn(z)}
function go(z,e){var r=z.rand,m=z.kind,b=Math.sqrt(z.big);e.fx.move(z);
  if(m==='jump'){e.fx.leap(z);return true}
  if(m==='cover'){z.run=1;z.cs=clamp(Math.hypot(z.cover.u-z.u,z.cover.v-z.v)/(e.taught?2.3:3.4),42,150)*clamp(z.k.speed,.9,1.2)}
  else if(m==='run'){z.run=(.6+r()*1.15)*Math.max(b*.92,1)*(.5+.5*z.stam)*Math.sqrt(z.k.speed);z.push=.75+r()*.5;z.a=heading(z,e,.5,1);z.curl=(r()-.5)*1.1;z.head=Math.cos(z.a)}
  else if(m==='dig'){z.mt=(1.3+r()*1.8)*b;z.a=heading(z,e,2.2,.15);z.pulse=0}
  else if(m==='charge'){z.mt=.7+r()*.8;z.a=(r()-.5)*.7}
  else if(m==='circle'){z.mt=(1+r()*1.3)*b;z.a=r()<.5+z.k.down*.25?1:-1;if(z.u>1000)z.a=-1;if(z.u<390)z.a=1}
  else if(m==='thrash')z.mt=.7+r()*.8*b;
  return false}
function rest(z,quick){var r=z.rand;z.kind='';z.way=null;z.mt=z.run=0;z.next=quick?.1+r()*.3:(.5+r()*1.7)*z.k.rest*(1.35-.5*z.stam)}
// After a leap: some go straight back up
function landed(z){z.air=0;z.stam=Math.max(0,z.stam-.12/z.k.grit);z.slack=0;z.did='jump';rest(z);
  if(z.jumps<z.k.leaps&&z.stam>.3&&z.rand()<.16*z.k.jump*(z.f.legend?1.4:1)){z.kind='jump';z.jumps++;z.warn=.22}}

/* The rod over to one side (-1 upstream, 1 downstream). True if it did something */
function steer(z,d,e){var fresh=d!==z.side,since=z.t-z.sideT;if(since<.3)return'';z.side=d;z.sideT=z.t;
  if(z.cover){if(d!==(z.u<z.cover.u?-1:1))return'';z.cover=null;z.stuck=0;z.warn=0;z.stam=Math.max(0,z.stam-.16);z.T=Math.min(z.T,.5);rest(z);z.next=1.2+z.rand()*1.4;return'cover'}
  var c=z.kind==='circle'&&z.mt>0?z.a:z.run>0?Math.cos(z.a):0;
  if(c&&!z.turned&&(Math.abs(c)<.3||c*d<0)){z.turned=true;z.stam=Math.max(0,z.stam-.07/z.k.grit);z.T+=.14;if(z.run>0)z.run=Math.min(z.run*.5,.4);else z.mt=Math.min(z.mt,.2);return'turn'} // leaning on it costs some tension
  if(z.kind==='dig'&&z.mt>0&&fresh){z.mt-=1.1;z.stam=Math.max(0,z.stam-.05/z.k.grit);z.T+=.05;return'dig'}
  return''}

/* How far off it keeps itself. A fresh trout won't come near you, however hard you pull: it hangs out there and makes you wear it down,
   and what you gain comes a little at a time as it tires. Only a beaten one lets you bring it to the net. */
function room(z,net){return net-14+(z.far-net+14)*Math.pow(clamp((z.stam-.26)/.62,0,1),.7)}

/* One step. e: rod (give and pull, from rods.js), river, ang, hold (are you pulling), net (how close is close enough), taught (has turned a fish from cover before), findCover(z), fx.
   Returns '' while it goes on, 'land', or why it's gone: 'snap', 'slack', 'cover'. */
function step(z,e,dt){
  var hold=e.hold,give=e.rod?e.rod.give:1,pull=e.rod?e.rod.pull:1,fx=e.fx,k=z.k,R=e.river,dx=z.u-e.ang.u,dy=z.v-e.ang.v,d=Math.hypot(dx,dy)||1,su,sv;z.t+=dt;dx/=d;dy/=d;z.gain=(z.gain||0)+((z.d===undefined?0:(z.d-d)/Math.max(dt,.001))-(z.gain||0))*Math.min(1,dt*6);z.d=d;if(!z.far)z.far=clamp(d,175,300);
  var want=room(z,e.net),g=clamp((d-want)/40,0,1),out=clamp((want-12-d)/26,0,1); // g: how freely it can be brought closer, out: how badly it wants to be farther off
  // what it's doing
  if(z.run>0){if(!z.cover)z.run-=dt;z.stam-=dt*.12/z.big/k.grit*(.75+.6*z.T)*(hold?pull:1);if(z.run<=0)rest(z,z.stam>.45&&z.rand()<.12+.12*k.run)}
  else if(z.mt>0){z.mt-=dt;if(z.mt<=0)rest(z)}
  else if(z.warn>0){z.warn-=dt;if(z.warn<=0&&go(z,e))return''}
  else{z.next-=dt;if(z.next<=0&&z.stam>.16){var deep=0,i;for(i=0;i<8;i++)deep=Math.max(deep,R.depth(z.u+Math.cos(i*.785)*45,z.v+Math.sin(i*.785)*45));
      begin(z,z.first||pick(z,{d:d,deep:deep,cover:true}),e);z.first=''}else if(z.next<=0)z.next=9}
  // how hard that is on the line
  R.flow(z.u,z.v,F);var cur=clamp((dx*F.u+dy*F.v)/70,0,1),going=z.run>0,m=going||z.mt>0?z.kind:'',pow=z.size*(.45+.55*z.stam)*(z.push||1),goal;
  if(m==='cover')goal=hold?.8:.4;
  else if(m==='run')goal=hold?1.03+.21*pow+.08*cur:.18+.16*pow; // hold on through a whole run and any trout can break you off, not only a big one
  else if(m==='dig'){z.pulse+=dt*(5.2-Math.min(2.2,z.size*1.6));var th=Math.pow(Math.max(0,Math.sin(z.pulse*3.1416)),6);goal=hold?.52+.12*z.size+.45*th*z.size:.12+.1*th}
  else if(m==='charge')goal=hold?.3:0;
  else if(m==='circle')goal=hold?.5+.3*pow+.1*cur:.14;
  else if(m==='thrash')goal=hold?.52+.45*z.size:.16;
  else goal=hold?.42+.2*z.stam*z.big+.14*cur+.05*out:.05+.1*cur+.12*out;
  // a soft rod bends before the tippet has to take it; a stiff one doesn't
  if(hold)goal*=Math.pow(give,-.12);
  z.T+=(goal-z.T)*Math.min(1,dt/(goal>z.T?(m==='dig'?.3:m==='run'?.75:.85)*Math.sqrt(give):m==='charge'?.25:.4));
  // where that takes it
  var lean=hold&&z.t-z.sideT<2.5?z.side*20:0;
  if(m==='cover'){var cu=z.cover.u-z.u,cw=z.cover.v-z.v,cd=Math.hypot(cu,cw)||1,cs=z.cs*(hold?.8:1);su=cu/cd*cs;sv=cw/cd*cs;fx.line(z,dt,34);
    if(cd<z.cover.r+17){z.stuck=(z.stuck||0)+dt;if(z.stuck>.3)return'cover'}}
  else if(m==='run'){z.a+=z.curl*dt;var s=(56+66*z.stam)*k.speed*(hold?lerp(.72,.45,clamp(1.3-pow,0,1))/Math.sqrt(pull):1),nx=z.u+Math.cos(z.a)*40,ny=z.v+Math.sin(z.a)*40;if(!R.wet(nx,ny,8)||nx<310||nx>1080)z.a=heading(z,e,.5,.6);
    su=Math.cos(z.a)*s+F.u*.3;sv=Math.sin(z.a)*s+F.v*.3;fx.line(z,dt,24+18*k.speed)}
  else if(m==='dig'){var q=hold?16:26;su=Math.cos(z.a)*q-(hold?dx*9*g:0)+dx*out*18;sv=Math.sin(z.a)*q-(hold?dy*9*g:0)+dy*out*18;if(R.depth(z.u+Math.cos(z.a)*20,z.v+Math.sin(z.a)*20)<R.depth(z.u,z.v)-.04)z.a=heading(z,e,2.2,.15);z.stam-=hold?dt*.05/z.big/k.grit*pull:-dt*.02;fx.thump(z,th)}
  else if(m==='charge'){if(d<Math.max(95,want*.72))z.mt=0;var c=Math.cos(z.a),n=Math.sin(z.a),p=(88+34*z.stam)*k.speed;su=-(dx*c-dy*n)*p;sv=-(dx*n+dy*c)*p;z.way=Math.atan2(sv,su);if(hold)fx.reel(z,dt,24)}
  else if(m==='circle'){var tu=-dy,tv=dx;if(tu*z.a<0){tu=-tu;tv=-tv}p=(52+34*z.stam)*k.speed;var w=hold?-.22*g+.3*out:.2;su=(tu+dx*w)*p;sv=(tv+dy*w)*p;z.way=Math.atan2(sv,su);z.stam-=dt*.07/z.big/k.grit*(hold?1.2*pull:.5);if(z.u+su*.3<310||z.u+su*.3>1080||!R.wet(z.u+su*.3,z.v+sv*.3,8))z.a=-z.a}
  else if(m==='thrash'){su=Math.sin(z.t*17)*38+F.u*.5;sv=Math.cos(z.t*13)*30;z.stam-=dt*.09/z.big/k.grit;fx.thrash(z,dt)}
  else if(hold){p=(26+52*(1-z.stam)+12/z.big)*(1-.3*cur)*pull*g-out*(18+26*z.stam)/pull;
    var sw=Math.sin(z.t*1.15+z.f.seed%7)*30*(1-g)*z.stam;su=-dx*p-dy*sw;sv=-dy*p+dx*sw; // stopped, it swings back and forth on the end of the line
    if(out&&(z.v<R.far(z.u)+24||z.v>R.near(z.u)-22))su+=(dx<0?-1:1)*30*out; // up against the bank, it goes along it
    z.stam-=dt*(.095+.03*cur)/z.big/k.grit*pull;if(p>4)fx.reel(z,dt,3+p*.13)} // working against the current wears it out sooner
  else{su=dx*(6+30*out)+F.u*.3;sv=dy*(6+30*out)+F.v*.3;z.stam+=dt*.02}
  if(!m)su+=lean;
  z.stam=clamp(z.stam,0,1);
  su+=Math.sin(z.t*3.1)*12*(m?.5:1);sv+=Math.cos(z.t*2.3)*9*(m?.5:1);
  var nu=clamp(z.u+su*dt,300,1090),nv=clamp(z.v+sv*dt,R.far(z.u)+14,R.near(z.u)-10);
  if(R.dam)nu=Math.max(nu,R.dam(nv)+52); // no trout goes through a beaver dam
  R.rocks.forEach(function(o){var x=nu-o.u,y=nv-o.v,q=Math.hypot(x,y)||1;if(q<o.r+8){nu=o.u+x/q*(o.r+8);nv=o.v+y/q*(o.r+8)}});
  if(Math.abs(nu-z.u)+Math.abs(nv-z.v)>1e-4)z.h=Math.atan2(nv-z.v,nu-z.u);z.u=nu;z.v=nv;
  if(z.T>=1)return'snap';
  if(z.T<.13&&!going&&!hold)z.slack+=dt*(m==='charge'?1.9:1);else z.slack=Math.max(0,z.slack-dt*2);
  if(z.slack>2.1)return'slack';
  if(d<e.net+30&&!z.saw&&!m&&z.warn<=0){z.saw=1;if(z.size>.6&&z.rand()<.6)begin(z,'run',e)} // one last go when it gets a look at you
  if(d<e.net){if(z.stam<(z.size<.7?.5:.4)&&!going&&m!=='thrash')return'land';if(!m&&z.warn<=0){var x=z.rand();begin(z,x<.5?'run':x<.75?'thrash':'circle',e)}} // it sees you
  return''}

/* What the line under your thumb is telling you */
function word(z,hold){var on=z.run>0||z.mt>0||z.warn>0&&(z.kind==='run'||z.kind==='cover')?z.kind:'';
  if(z.slack>.8)return'Going slack';
  if(on==='run'){var c=z.head;return z.warn>0?'It’s off':c>.55?'Running downstream':c<-.55?'Running upstream':'Running across'}
  return on==='cover'?z.cover&&z.cover.log?'Heading for the log':'Heading for the boulder':on==='dig'?'Digging in deep':on==='charge'?'Coming right at you':on==='circle'?'Circling':on==='thrash'?'Thrashing on top':z.stam<.3?'Tiring':z.gain>14?'Coming in':hold&&z.t>2?'Won’t budge yet':'Line tension'}

root.Fight={start:start,step:step,steer:steer,landed:landed,word:word,temper:temper};
})(typeof window==='undefined'?globalThis:window);
