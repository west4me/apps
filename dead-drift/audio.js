/* Dead Drift: every sound is made here with Web Audio. No recordings, no downloads.
   Water is thousands of tiny bubble chirps over soft noise, which is how real streams make sound. */
(function(root){
'use strict';
function make(Ctx,isOn){
  var ac=null,dry,wet,clicks,water,waterF,wind,noise,rain=null,scene={season:'winter',t:0,speed:48},next={},live=true,reelT=0,made={},R=Math.random;
  function rnd(a,b){return a+R()*(b-a)}
  function buf(sec,ch){return ac.createBuffer(ch||1,Math.round(ac.sampleRate*sec),ac.sampleRate)}

  /* ----- Water ----- */
  function waterBuffer(sec,done){
    var b=buf(sec,2),sr=ac.sampleRate,n=b.length;
    function side(c){
      var d=b.getChannelData(c),lo=0,mid=0,i,k,sw=R()*6,x=Math.round(sr*.3),tail=new Float32Array(x);
      for(i=0;i<n+x;i++){var w=R()*2-1;lo+=(w-lo)*.035;mid+=(w-mid)*.22;
        var a=1+.25*Math.sin(6.283*i/n*3+sw)+.15*Math.sin(6.283*i/n*7+sw*2);a=(lo*.62+(mid-lo)*.055)*a;if(i<n)d[i]=a;else tail[i-n]=a}
      for(i=0;i<x;i++)d[i]=d[i]*Math.sqrt(i/x)+tail[i]*Math.sqrt(1-i/x); // blend the ends so the loop has no seam
      var count=Math.round(sec*210);
      for(k=0;k<count;k++){ // one bubble: a short sine that rises a little as it dies
        var big=R(),f=big<.12?rnd(260,600):big<.6?rnd(600,1500):rnd(1500,4200),len=Math.min(.16,14/f+.006),m=Math.round(len*sr),s=Math.floor(R()*n),
          amp=(.03+.15*Math.pow(R(),4))*Math.pow(700/f,.35),ph=R()*6.283,rise=rnd(.05,.5);
        for(i=0;i<m;i++){var q=i/m;ph+=6.283*f*(1+rise*q)/sr;d[(s+i)%n]+=Math.sin(ph)*amp*Math.min(1,i/24)*Math.exp(-5*q)*(1-q)}}}
    side(0);later(function(){side(1);done(b)})}
  function later(f){if(Ctx.sync)f();else setTimeout(f,40)}
  function impulse(){var b=buf(1.9,2);for(var c=0;c<2;c++){var d=b.getChannelData(c),lp=0;for(var i=0;i<d.length;i++){var q=i/d.length;lp+=((R()*2-1)-lp)*(.5-.38*q);d[i]=lp*Math.pow(1-q,3.2)*(i<ac.sampleRate*.012?0:1)}}return b}

  function init(){
    if(ac||!isOn())return;try{ac=new Ctx()}catch(e){return}
    var comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;comp.attack.value=.004;comp.release.value=.2;var master=ac.createGain();master.gain.value=2.1;comp.connect(master);master.connect(ac.destination);
    dry=ac.createGain();dry.gain.value=.9;dry.connect(comp);clicks=ac.createGain();clicks.gain.value=1.6;clicks.connect(dry);
    wet=ac.createConvolver();wet.buffer=impulse();var wg=ac.createGain();wg.gain.value=.9;wet.connect(wg);wg.connect(comp);
    noise=buf(3);var d=noise.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=R()*2-1;
    // two water loops of different lengths, so the pattern never lines up the same way twice
    water=ac.createGain();water.gain.value=0;waterF=ac.createBiquadFilter();waterF.type='lowpass';waterF.frequency.value=3200;waterF.connect(water);water.connect(dry);
    [6.7,4.3].forEach(function(s,i){function go(){waterBuffer(s,function(b){var n=ac.createBufferSource(),g=ac.createGain();n.buffer=b;n.loop=true;g.gain.setValueAtTime(0,ac.currentTime);g.gain.linearRampToValueAtTime(i?.75:.9,ac.currentTime+(Ctx.sync?.02:1.4));n.connect(g);g.connect(waterF);n.start()})}
      if(Ctx.sync)go();else setTimeout(go,60+i*260)});
    wind=ac.createGain();wind.gain.value=0;var wf=ac.createBiquadFilter();wf.type='bandpass';wf.frequency.value=380;wf.Q.value=.6;var ws=ac.createBufferSource();ws.buffer=noise;ws.loop=true;ws.connect(wf);wf.connect(wind);wind.connect(dry);ws.start();
    rain=ac.createGain();rain.gain.value=0;var rf=ac.createBiquadFilter();rf.type='highpass';rf.frequency.value=1500;var rl=ac.createBiquadFilter();rl.type='lowpass';rl.frequency.value=7200;var rs=ac.createBufferSource();rs.buffer=noise;rs.loop=true;rs.playbackRate.value=.93;rs.connect(rf);rf.connect(rl);rl.connect(rain);rain.connect(dry);rs.start();
    settle(1.5)}
  function settle(tc){if(!ac)return;var k=scene.speed/48,t=ac.currentTime;water.gain.setTargetAtTime(.3*Math.pow(k,1.5),t,tc);waterF.frequency.setTargetAtTime(2300+1900*k*k,t,tc)}

  /* ----- Building blocks ----- */
  function out(pan,far,t0){ // far 0 is beside you, 1 is across the valley
    var p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();if(p.pan)p.pan.value=Math.max(-1,Math.min(1,pan||0));
    var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=14000-10500*far;p.connect(lp);
    var a=ac.createGain(),b=ac.createGain();a.gain.value=1-.62*far;b.gain.value=.12+.6*far;lp.connect(a);a.connect(dry);lp.connect(b);b.connect(wet);return p}
  function fx(pan,far){var o=out(pan,far),g=ac.createGain();g.gain.value=1.9;g.connect(o);return g}
  function env(t,at,dur,peak,to){var g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+at);g.gain.exponentialRampToValueAtTime(.0001,t+dur);g.connect(to);return g}
  function sine(t,fs,dur,peak,to,type,at){var o=ac.createOscillator();o.type=type||'sine';o.frequency.setValueAtTime(fs[0],t);
    for(var i=1;i<fs.length;i++)o.frequency.linearRampToValueAtTime(fs[i],t+dur*i/(fs.length-1));o.connect(env(t,at||.012,dur,peak,to));o.start(t);o.stop(t+dur+.03);return o}
  function hiss(t,dur,peak,fs,q,to,type,at){var s=ac.createBufferSource();s.buffer=noise;s.loop=true;var f=ac.createBiquadFilter();f.type=type||'bandpass';f.Q.value=q;f.frequency.setValueAtTime(fs[0],t);
    for(var i=1;i<fs.length;i++)f.frequency.exponentialRampToValueAtTime(fs[i],t+dur*i/(fs.length-1));s.connect(f);f.connect(env(t,at||.004,dur,peak,to));s.start(t,R()*2);s.stop(t+dur+.03)}
  function drops(t,n,span,lo,hi,peak,to){for(var i=0;i<n;i++){var f=rnd(lo,hi),u=Math.pow(R(),1.7)*span;sine(t+u,[f,f*rnd(1.15,1.7)],rnd(.025,.075),peak*rnd(.3,1),to,'sine',.003)}}

  /* ----- Animals ----- */
  var calls={
    chickadee:function(t,o){if(R()<.5){sine(t,[3950,3900],.36,.05,o,'sine',.04);sine(t+.42,[3420,3380],.2,.045,o,'sine',.03);sine(t+.65,[3420,3360],.26,.045,o,'sine',.03)}
      else{sine(t,[7400,6200],.06,.025,o);sine(t+.09,[6800,5600],.06,.025,o);for(var i=0,n=3+(R()*3|0);i<n;i++)[3300,3750,4200].forEach(function(f){sine(t+.2+i*.17,[f*1.04,f],.13,.016,o,'triangle')})}},
    cardinal:function(t,o){var n=3+(R()*3|0),i;for(i=0;i<n;i++)sine(t+i*.34,[4100,2300],.27,.05,o,'sine',.03);for(i=0;i<5;i++)sine(t+n*.34+i*.14,[2100,3100],.1,.04,o)},
    robin:function(t,o){var x=t;for(var i=0,n=5+(R()*4|0);i<n;i++){var f=rnd(2000,3000),k=2+(R()*2|0);for(var j=0;j<k;j++){sine(x,[f*rnd(.9,1.1),f*rnd(1.05,1.3),f*rnd(.85,1.1)],.13,.04,o,'sine',.02);x+=.15}x+=rnd(.18,.4)}},
    thrush:function(t,o){var b=rnd(1700,2100);sine(t,[b,b],.26,.04,o,'sine',.03);sine(t+.28,[b*1.33,b*1.33],.2,.04,o,'sine',.02);for(var i=0;i<11;i++){sine(t+.5+i*.045,[b*2.02,b*2.2],.042,.022,o);sine(t+.51+i*.045,[b*1.5,b*1.42],.04,.018,o)}},
    crow:function(t,o){for(var i=0,n=2+(R()*3|0);i<n;i++){var x=t+i*rnd(.5,.62),f=rnd(430,500),b1=ac.createBiquadFilter(),b2=ac.createBiquadFilter();b1.type=b2.type='bandpass';b1.frequency.value=1250;b1.Q.value=1.6;b2.frequency.value=2300;b2.Q.value=2.2;b1.connect(o);b2.connect(o);
        [1,1.013,.52].forEach(function(m){sine(x,[f*m*.86,f*m*1.08,f*m*.8],.3,.1,b1,'sawtooth',.03);sine(x,[f*m*.86,f*m*1.08,f*m*.8],.3,.05,b2,'sawtooth',.03)});hiss(x,.28,.05,[1500,1200],1,o,'bandpass',.03)}},
    woodpecker:function(t,o){var n=17+(R()*8|0),x=t;for(var i=0;i<n;i++){hiss(x,.035,.32*(1-i/n*.7),[1150,900],5,o,'bandpass',.001);sine(x,[620,430],.03,.12*(1-i/n*.7),o,'sine',.001);x+=.052+i*.0009}},
    owl:function(t,o){[[0,.2],[.34,.12],[.52,.32],[1.35,.36],[2.05,.42]].forEach(function(h,i){sine(t+h[0],[298,318,300],h[1],.13,o,'sine',.05);sine(t+h[0],[596,636,600],h[1],.018,o,'sine',.05)})},
    geese:function(t,o,pan){if(o.pan){o.pan.setValueAtTime(-.9,t);o.pan.linearRampToValueAtTime(.9,t+9)}var x=t;while(x<t+8.5){var a=Math.sin((x-t)/8.5*3.14),f=rnd(330,420),b=ac.createBiquadFilter();b.type='bandpass';b.frequency.value=rnd(900,1300);b.Q.value=1.4;b.connect(o);
        sine(x,[f,f],.12,.07*a+.004,b,'sawtooth',.015);sine(x+.12,[f*1.55,f*1.38],.22,.1*a+.004,b,'sawtooth',.012);x+=rnd(.16,.6)}},
    peepers:function(t,o){for(var k=0;k<5;k++){var f=rnd(2750,3150),x=t+R(),gap=rnd(.75,1.15),v=rnd(.014,.045),p=out(rnd(-.9,.9),rnd(.4,.8));while(x<t+9){sine(x,[f*.97,f*1.03],.13,v,p,'sine',.02);x+=gap*rnd(.92,1.08)}}},
    crickets:function(t,o){for(var k=0;k<4;k++){var f=rnd(4200,4900),x=t+R(),gap=rnd(.48,.7),v=rnd(.008,.024),p=out(rnd(-.9,.9),rnd(.15,.5));while(x<t+9){for(var j=0;j<3;j++)sine(x+j*.036,[f,f*.995],.03,v,p,'sine',.008);x+=gap*rnd(.95,1.05)}}},
    cicada:function(t,o){var g=ac.createGain(),am=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain(),D=rnd(6,9);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.05,t+D*.45);g.gain.linearRampToValueAtTime(.055,t+D*.75);g.gain.linearRampToValueAtTime(.0001,t+D);
      l.type='square';l.frequency.setValueAtTime(62,t);l.frequency.linearRampToValueAtTime(84,t+D*.6);l.frequency.linearRampToValueAtTime(50,t+D);am.gain.value=.5;lg.gain.value=.42;l.connect(lg);lg.connect(am.gain);
      var s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=noise;s.loop=true;f.type='bandpass';f.frequency.value=5200;f.Q.value=5;s.connect(f);f.connect(am);am.connect(g);g.connect(o);s.start(t);l.start(t);s.stop(t+D+.1);l.stop(t+D+.1)},
    bee:function(t,o){if(o.pan){var d=R()<.5?-1:1;o.pan.setValueAtTime(-d,t);o.pan.linearRampToValueAtTime(d,t+2.6)}var b=ac.createBiquadFilter();b.type='lowpass';b.frequency.value=1100;b.connect(o);var g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.05,t+1.3);g.gain.linearRampToValueAtTime(.0001,t+2.6);g.connect(b);
      [1,1.02].forEach(function(m){var s=ac.createOscillator();s.type='sawtooth';s.frequency.setValueAtTime(212*m,t);s.frequency.linearRampToValueAtTime(226*m,t+1.2);s.frequency.linearRampToValueAtTime(190*m,t+2.6);s.connect(g);s.start(t);s.stop(t+2.7)})}};
  // the rainforest coast: a varied thrush holds one long, eerie note at a time; ravens croak and knock; bald eagles chitter
  calls.varied=function(t,o){for(var i=0,x=t,n=2+(R()*2|0);i<n;i++){var f=rnd(2500,4100);sine(x,[f,f],1.5,.034,o,'sine',.35);sine(x,[f*1.013,f*1.013],1.5,.026,o,'sine',.35);x+=rnd(3.4,5)}};
  calls.raven=function(t,o){var knock=R()<.3,i,x,n=knock?3:2+(R()*2|0),b=ac.createBiquadFilter();b.type='bandpass';b.frequency.value=knock?900:820;b.Q.value=1.3;b.connect(o);for(i=0;i<n;i++){x=t+i*(knock?.16:rnd(.55,.7));if(knock){sine(x,[620,980,700],.09,.12,b,'triangle',.006);continue}var f=rnd(175,215);[1,1.02,1.5].forEach(function(m){sine(x,[f*m*.9,f*m*1.06,f*m*.82],.34,.11,b,'sawtooth',.035)});hiss(x,.3,.05,[900,700],1,o,'bandpass',.03)}};
  calls.eagle=function(t,o){for(var i=0,x=t,n=8+(R()*4|0);i<n;i++){var f=2900-i*rnd(20,70);sine(x,[f*.86,f*1.08,f*.9],.1,.045,o,'sine',.015);x+=i<2?.24:.115+i*.006}};
  var NIGHT=[['crickets',0,1,[8,8.6],.3],['owl',0,1,[16,38],.8],['peepers',0,.5,[8,8.6],.7]];
  var COAST={night:[['owl',0,1,[20,46],.85],['varied',0,.16,[24,40],.7]],
    winter:[['raven',0,.95,[20,50],.6],['chickadee',.05,.8,[16,40],.3],['eagle',.1,.8,[45,95],.6]],spring:[['varied',0,1,[14,32],.55],['raven',.05,.95,[26,60],.6],['chickadee',.1,.8,[20,46],.35],['eagle',.1,.85,[45,95],.6]],
    summer:[['varied',0,.4,[18,40],.6],['varied',.7,1,[14,30],.6],['raven',.1,.9,[28,64],.6],['eagle',.05,.9,[30,70],.55]],fall:[['raven',0,.95,[18,44],.55],['eagle',.05,.9,[28,64],.55],['chickadee',.1,.8,[20,46],.35]]};
  /* who you hear: [call, first hour, last hour as a share of the day, seconds between, distance] */
  var CAST={
    winter:[['chickadee',0,.85,[7,20],.25],['crow',.05,.9,[22,55],.75],['woodpecker',.1,.75,[26,60],.6],['owl',.84,1,[14,26],.8]],
    spring:[['robin',0,.8,[8,20],.35],['chickadee',.05,.7,[14,34],.3],['cardinal',0,.7,[14,34],.4],['woodpecker',.1,.7,[30,70],.6],['peepers',.76,1,[8,8.6],.5],['owl',.88,1,[18,34],.8]],
    summer:[['robin',0,.4,[9,22],.4],['cardinal',0,.55,[16,38],.4],['thrush',.55,.95,[11,24],.5],['bee',.2,.7,[25,60],.02],['cicada',.36,.74,[12,24],.5],['crickets',.72,1,[8,8.6],.3],['owl',.9,1,[18,34],.8]],
    fall:[['crow',0,.9,[18,45],.7],['chickadee',0,.8,[12,30],.3],['woodpecker',.1,.7,[34,75],.6],['crickets',.7,1,[8,8.6],.35],['owl',.86,1,[16,30],.8]]};
  var LOUD={chickadee:1.3,cardinal:1.3,robin:1.6,thrush:2,crow:2.2,woodpecker:1.6,owl:1.4,geese:4,varied:2,raven:2,eagle:1.7,cicada:4.5,bee:1.5};
  function sing(name,far,when){var t=when||ac.currentTime+.05,o=out(rnd(-.8,.8),far*rnd(.8,1.15)),g=ac.createGain();g.gain.value=LOUD[name]||1;g.connect(o);g.pan=o.pan;calls[name](t,g)}

  return{
    init:init,calls:calls,sing:sing,ctx:function(){return ac},
    scene:function(season,t,speed,land){if(season!==scene.season||land!==scene.land||speed!==scene.speed){next={}}scene={season:season,t:t,speed:speed||48,land:land};settle(1)},
    rain:function(k){if(!ac||!isOn()||ac.state!=='running')return;rain.gain.setTargetAtTime(.042*k,ac.currentTime,.8);if(k>.1&&R()<k*.22)drops(ac.currentTime+.02,3,.12,900,3400,.02,out(rnd(-.9,.9),rnd(.1,.6)))},
    call:function(n){if(ac&&isOn()&&ac.state==='running'&&calls[n])sing(n,.55)},
    tick:function(dt,t){if(!ac||!isOn()||ac.state!=='running')return;scene.t=t;var now=ac.currentTime;
      if(!next.wind||now>next.wind){next.wind=now+rnd(5,11);wind.gain.setTargetAtTime(rnd(.0,.055)*(scene.season==='winter'||scene.season==='fall'?1.5:1),now,2.6)}
      (scene.land==='tongass'?COAST[scene.season]:scene.season==='night'?NIGHT:CAST[scene.season]).forEach(function(c){if(t<c[1]||t>c[2])return;if(next[c[0]]===undefined){next[c[0]]=now+rnd(.2,.8)*c[3][0];return}
        if(now>=next[c[0]]){next[c[0]]=now+rnd(c[3][0],c[3][1]);sing(c[0],c[4])}})},
    rise:function(len,pan){if(!ac||!isOn())return;var t=ac.currentTime,k=len/20,o=fx(pan,.12);sine(t,[330-90*k,820-260*k],.07+.05*k,.1+.09*k,o,'sine',.004);hiss(t,.09+.1*k,.05+.09*k,[1700-500*k,700],1.1,o);drops(t+.04,2+Math.round(k*7),.2+.2*k,700,2600,.045,o)},
    plip:function(pan){if(!ac||!isOn())return;var t=ac.currentTime,o=fx(pan,.08);sine(t,[1300,2100],.035,.05,o,'sine',.003);hiss(t,.03,.02,[3000,2000],1,o)},
    cast:function(){if(!ac||!isOn())return;var t=ac.currentTime,o=fx(0,0);[[0,.3,.07],[.54,.28,.085]].forEach(function(s){hiss(t+s[0],s[1],s[2],[420,2300,650],1.7,o,'bandpass',s[1]*.55)});hiss(t+.86,.24,.05,[900,3400],1.2,o,'bandpass',.1)},
    strip:function(){if(!ac||!isOn())return;var o=fx(0,0);hiss(ac.currentTime,.34,.022,[1500,3000,1800],1.4,o,'bandpass',.12)}, // line drawn over the cork
    swish:function(){if(!ac||!isOn())return;var t=ac.currentTime,o=fx(0,0);hiss(t,.24,.06,[500,1900,700],1.6,o,'bandpass',.11);hiss(t+.05,.26,.04,[4200,1800],.8,o);drops(t+.1,5,.25,900,3000,.02,o)},
    take:function(pan,len){if(!ac||!isOn())return;var t=ac.currentTime,k=(len||12)/20,o=fx(pan,.08);sine(t,[260-60*k,620-180*k],.1,.2+.1*k,o,'sine',.004);hiss(t,.2+.25*k,.16+.18*k,[2600,600],.7,o);hiss(t,.12,.12*k,[300,140],.8,o,'lowpass');drops(t+.06,8+Math.round(14*k),.45+.4*k,600,3200,.07,o)},
    splash:function(pan,len){if(!ac||!isOn())return;var t=ac.currentTime,k=(len||12)/20,o=fx(pan,.1);hiss(t,.14+.2*k,.07+.12*k,[2100,550],.7,o);drops(t+.03,4+Math.round(9*k),.35,600,3000,.05,o)},
    snap:function(){if(!ac||!isOn())return;var t=ac.currentTime,o=fx(0,0);hiss(t,.018,.5,[3800,2500],.6,o,'bandpass',.001);sine(t,[1900,700],.05,.12,o,'triangle',.001);hiss(t+.03,.3,.05,[2600,500],1.2,o,'bandpass',.03)},
    land:function(){if(!ac||!isOn())return;var t=ac.currentTime,o=fx(0,0);hiss(t,.4,.2,[1500,420],.7,o);drops(t+.05,26,1.1,500,2800,.07,o);hiss(t+.35,.3,.08,[1900,600],.8,o)},
    reel:function(dt,rate){if(!ac||!isOn())return;reelT-=dt;if(reelT>0)return;reelT=1/rate*rnd(.93,1.07);var t=ac.currentTime,o=clicks,fast=rate>20; // a click-pawl: a dry tick with a little metal in it
      hiss(t,.012,fast?.2:.13,[fast?3600:2500,1700],1.6,o,'bandpass',.0008);sine(t,[fast?2350:1750,fast?2200:1650],.02,.035,o,'triangle',.0008)},
    // the thin metal trill a male broad-tailed hummingbird's wings make, swelling and gone
    hummer:function(pan){if(!ac||!isOn()||ac.state!=='running')return;var t=ac.currentTime+.02,o=fx(pan,.2),i,n=34;for(i=0;i<n;i++){var k=Math.sin((i+.5)/n*3.1416);sine(t+i*.031,[4700+rnd(-90,90),5150+rnd(-90,90)],.022,.012*k,o,'sine',.004)}},
    geyser:function(k,pan){if(!ac||!isOn()||ac.state!=='running')return;var t=ac.currentTime+.02,i,o=fx(pan,.35); // it gurgles, then roars and patters back down
      if(k==='warn'){for(i=0;i<9;i++)sine(t+i*.27+rnd(0,.12),[rnd(120,170),rnd(230,330)],.1,.03+i*.004,o,'sine',.01);return}
      hiss(t,6.4,.10,[900,2600,700],.6,o,'bandpass',.5);hiss(t,5.6,.10,[170,120],.8,o,'lowpass',.4);drops(t+.5,46,6.4,700,2800,.03,o)},
    inch:function(k){if(!ac||!isOn())return;var t=ac.currentTime,o=clicks;hiss(t,.012,.10,[2600,1700],1.6,o,'bandpass',.0008);sine(t,[700+700*k,680+680*k],.03,.05,o,'triangle',.001)}, // a mark goes by on the ruler
    wake:function(){if(ac&&live&&isOn()&&!document.hidden&&ac.state!=='running')ac.resume()},
    pause:function(p){live=!p;if(ac)p?ac.suspend():isOn()&&ac.resume()},
    changed:function(){if(isOn()){init();if(ac&&live)ac.resume()}else if(ac)ac.suspend()}}
}
root.DriftAudio=make;
})(this);
