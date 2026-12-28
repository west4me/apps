/* Dead Drift: backing up the logbook and moving it to another browser. No page in here, so it can also run in Node for testing.
   The logbook only lives in the browser you play in, so a backup is a small file you keep. Loading one ADDS it to the logbook that's already there:
   every catch on this device stays, bests and counts keep the larger number, and loading the same file twice changes nothing. */
(function(root){
'use strict';
var node=typeof require!=='undefined'&&typeof module!=='undefined',S=root.Sim||(node?require('./sim.js'):null),Q=root.Goals||(node?require('./goals.js'):null),APP='dead-drift',V=1;

/* ---------- Reading a file safely ----------
   A file can be cut short, edited, or not ours at all, and its words end up on the page. Only values the game knows how to show get through. */
function plain(o){return!!o&&typeof o==='object'&&!Array.isArray(o)}
function num(x,lo,hi){return typeof x==='number'&&isFinite(x)&&x>=lo&&x<=hi}
function isDay(d){return typeof d==='string'&&/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d)}
function words(t){return typeof t==='string'?t.replace(/[<>&"]/g,'').slice(0,60):''}
function has(o,k){return Object.prototype.hasOwnProperty.call(o,k)}
function each(o,f){if(plain(o))Object.keys(o).forEach(function(k){if(/^[\w-]{1,40}$/.test(k)&&k!=='__proto__')f(k,o[k])})}
function isFly(id){return S.FLIES.concat(S.NYMPHS).some(function(f){return f.id===id})}
function isGoalKey(k){return typeof k==='string'&&/^[a-z]+-\d{4}$/.test(k)&&has(Q.GOALS,Q.seasonIn(k))}
function clean(raw,know){var o={log:[],best:{},daily:{},tips:{},seen:{},legends:{},rods:{},goals:null,days:0,fights:0,rod:'',left:raw.left===true,sound:raw.sound!==false,buzz:raw.buzz!==false},lost=0;
  raw.log.forEach(function(c){if(!plain(c)||!know.kind(c.sp)||!num(c.len,1,80)||!isFly(c.fly)){lost++;return}
    var q={sp:c.sp,len:c.len,fly:c.fly,seed:num(c.seed,-1e15,1e15)?c.seed:7,day:isDay(c.day)?c.day:'',at:words(c.at),m:c.m==='albino'||c.m==='piebald'?c.m:'',rod:words(c.rod)};
    if(c.lg)q.lg=words(c.lg);if(c.daily)q.daily=1;if(typeof c.id==='string'&&/^\w{4,20}$/.test(c.id))q.id=c.id;o.log.push(q)});
  each(raw.best,function(k,v){if(know.kind(k)&&num(v,1,80))o.best[k]=v});
  each(raw.daily,function(k,v){if(isDay(k)&&num(v,0,1e5))o.daily[k]=v});
  each(raw.tips,function(k,v){if(num(v,0,1e6))o.tips[k]=v});
  each(raw.rods,function(k,v){if(know.rod(k)&&plain(v)&&num(v.n,0,1e6)&&num(v.best,0,80))o.rods[k]={n:v.n,best:v.best}});
  each(raw.legends,function(k,v){if(!has(S.LEGENDS,k)||!plain(v))return;var m={tries:num(v.tries,0,1e6)?v.tries:0};if(isDay(v.seen))m.seen=v.seen;if(isFly(v.burn))m.burn=v.burn;
    if(isDay(v.day)&&num(v.len,1,80)){m.day=v.day;m.len=v.len;if(isFly(v.fly))m.fly=v.fly}o.legends[k]=m});
  each(raw.seen,function(k,v){if(!know.animal(k))return;if(typeof v==='string'){o.seen[k]=words(v);return}
    if(plain(v)&&typeof v.at==='string'&&v.at&&has(S.SEASONS,v.s)&&isDay(v.day)&&['t','c','r','n','k','v'].every(function(x){return num(v[x],0,1e6)}))o.seen[k]={at:words(v.at),p:S.riverById(v.p)?v.p:'',s:v.s,t:v.t,c:v.c,r:v.r,n:v.n,k:v.k,v:v.v,day:v.day}});
  o.goals=book(raw.goals);['days','fights'].forEach(function(k){if(num(raw[k],0,1e6))o[k]=raw[k]});if(know.rod(raw.rod))o.rod=raw.rod;
  return{save:o,lost:lost}}
function book(b){if(!plain(b)||!isGoalKey(b.k))return null;var o={k:b.k,n:{},d:{},past:[]};
  Q.GOALS[Q.seasonIn(b.k)].forEach(function(q){var v=plain(b.n)?b.n[q.id]:0;if(plain(b.d)&&isDay(b.d[q.id])){o.d[q.id]=b.d[q.id];return}
    if(q.by||q.see){var m={};if(plain(v))Object.keys(v).slice(0,200).forEach(function(w){if(isDay(v[w])&&w!=='__proto__')m[w]=v[w]});if(Object.keys(m).length)o.n[q.id]=m}else if(num(v,1,1e4))o.n[q.id]=v});
  if(Array.isArray(b.past))b.past.forEach(function(p){if(Array.isArray(p)&&isGoalKey(p[0])&&num(p[1],1,Q.GOALS[Q.seasonIn(p[0])].length))o.past.push([p[0],Math.floor(p[1])])});
  return o}

/* ---------- The file ---------- */
function pack(save,day){return JSON.stringify({app:APP,v:V,day:day,save:save})}
// {save, day, lost: catches it couldn't read}, or null when the file isn't a logbook
function read(text,know){var f;try{f=JSON.parse(String(text).replace(/^\uFEFF/,''))}catch(e){return null}
  if(!plain(f)||f.app!==APP||!plain(f.save)||!Array.isArray(f.save.log))return null;
  var c=clean(f.save,know);return{save:c.save,lost:c.lost,day:isDay(f.day)?f.day:''}}

/* ---------- Putting two logbooks together ---------- */
// New catches carry an id. Older ones are told apart by everything written down about them
function mark(c){return c.id?'#'+c.id:[c.sp,c.len,c.fly,c.seed,c.day||'',c.at||'',c.m||'',c.lg||'',c.rod||''].join('|')}
function logs(a,b){var n={},out=a.slice(),add=0;a.forEach(function(c){var k=mark(c);n[k]=(n[k]||0)+1});
  b.forEach(function(c){var k=mark(c);if(n[k]>0){n[k]--;return}out.push(c);add++});
  if(add)out=out.map(function(c,i){return[c,i]}).sort(function(x,y){var p=x[0].day||'',q=y[0].day||'';return p<q?1:p>q?-1:x[1]-y[1]}).map(function(x){return x[0]}); // newest first
  return{log:out,add:add}}
function most(a,b){var o={},k;for(k in a)o[k]=a[k];for(k in b)o[k]=Math.max(+o[k]||0,b[k]);return o}
function bests(o,log){log.forEach(function(c){if(!(o[c.sp]>=c.len))o[c.sp]=c.len})}
function first(a,b){return!a?b:!b?a:a<b?a:b}
function legend(a,b){var o={},k;for(k in a)o[k]=a[k];o.tries=Math.max(a.tries||0,b.tries||0);
  var s=first(a.seen,b.seen),d=first(a.day,b.day);if(s)o.seen=s;if(d)o.day=d;if(!o.burn&&b.burn)o.burn=b.burn;if((b.len||0)>(a.len||0)){o.len=b.len;o.fly=b.fly}return o}
// Goals: finished in either is finished. A goal still being counted keeps the larger count, or everything both have ticked off
function goals(a,b,log,day){a=Q.open(a,day,log);var o={k:a.k,n:{},d:{},past:[]},all=[a,Q.open(b,day,log),Q.open(null,day,log)],past={};
  Q.GOALS[Q.seasonIn(a.k)].forEach(function(q){var d='',v,num=0,m={};all.forEach(function(g){if(g.k!==a.k)return;d=first(d,g.d[q.id]);v=g.n[q.id];if(typeof v==='number')num=Math.max(num,v);else for(var w in v)if(!m[w]||v[w]>m[w])m[w]=v[w]});
    if(d){o.d[q.id]=d;return}if(num)o.n[q.id]=num;else if(Object.keys(m).length)o.n[q.id]=m;
    if(o.n[q.id]&&Q.count(o,q,day)>=(q.n||1)){o.d[q.id]=day;delete o.n[q.id]}});
  all.forEach(function(g){g.past.forEach(function(p){if(order(p[0])<order(a.k))past[p[0]]=Math.max(past[p[0]]||0,p[1])})});
  o.past=Object.keys(past).sort(function(x,y){return order(x)-order(y)}).map(function(k){return[k,past[k]]});return o}
function order(k){return+k.split('-')[1]*4+['spring','summer','fall','winter'].indexOf(Q.seasonIn(k))}
/* Adds `from` to `into` and hands back a new logbook. Neither one is changed. add: how many catches were new. same: nothing was.
   A device that has never fished also takes the rod, hand, sound and vibration. One that has keeps its own. */
function merge(into,from,day){var a=JSON.parse(JSON.stringify(into)),b=JSON.parse(JSON.stringify(from)),fresh=!a.days&&!a.log.length,was,L=logs(a.log,b.log),k;
  a.goals=Q.open(a.goals,day,a.log);bests(a.best,a.log);was=JSON.stringify(sorted(a));
  a.goals=goals(a.goals,b.goals,L.log,day);a.log=L.log;a.best=most(a.best,b.best);a.daily=most(a.daily,b.daily);a.tips=most(a.tips,b.tips);a.days=Math.max(a.days||0,b.days);a.fights=Math.max(a.fights||0,b.fights);
  bests(a.best,L.log);
  for(k in b.legends)a.legends[k]=legend(a.legends[k]||{},b.legends[k]);
  for(k in b.seen)if(!a.seen[k]||typeof b.seen[k]==='object'&&(typeof a.seen[k]==='string'||b.seen[k].day>a.seen[k].day))a.seen[k]=b.seen[k];
  for(k in b.rods)if(!a.rods[k])a.rods[k]={n:0,best:0};
  for(k in a.rods){var r=a.rods[k],r2=b.rods[k]||{n:0,best:0};a.rods[k]={n:Math.max(r.n,r2.n,L.log.filter(function(c){return c.rod===k}).length),best:Math.max(r.best,r2.best)}}
  if(fresh)['rod','left','sound','buzz'].forEach(function(k){a[k]=b[k]});
  return{save:a,add:L.add,fresh:fresh,same:JSON.stringify(sorted(a))===was}}
// the same things in the same order, so two logbooks can be compared
function sorted(o){if(Array.isArray(o))return o.map(sorted);if(!plain(o))return o;var q={};Object.keys(o).sort().forEach(function(k){q[k]=sorted(o[k])});return q}

root.Book={pack:pack,read:read,merge:merge};
if(typeof module!=='undefined'&&module.exports)module.exports=root.Book;
})(typeof window==='undefined'?globalThis:window);
