/* Dead Drift: the season's goals. No page or game state in here, so the bookkeeping can also run in Node for testing.
   There are ten small goals for each real season of the year, and any river counts, in any season you pick to fish. Six earn that season's patch and all ten
   turn its edge gold. When the season turns, the count starts over and the patches stay in the logbook.
   What's kept: k (season and year), n (progress by goal: a number, or {what: the last day it counted}), d (the day each was finished), past ([k, how many]). */
(function(root){
'use strict';
var S=root.Sim||(typeof require!=='undefined'?require('./sim.js'):null),PATCH=6;

/* ---------- The goals ----------
   t: the goal, h: where to look, n: how many (1 if left out). Then one of
     ok(e)      this catch counts
     by(e)      count different answers, not catches. With week, only the last seven days
     trip(list) worked out from everything caught since you started fishing today
     see        kinds of wildlife
   e is one catch: sp, len, fly, lg (legend's name), at (river's name), day, plus deep, creek, daily, night, rain, snow, gray and thick (the peak of a hatch) */
function size(e){var f=S.FLIES.concat(S.NYMPHS).filter(function(f){return f.id===e.fly})[0];return f?f.size:0}
function kinds(L){var o={};L.forEach(function(e){o[e.sp]=1});return Object.keys(o).length}
function species(){var a=arguments;return function(e){return[].indexOf.call(a,e.sp)>=0?e.sp:''}}
var TODAY={id:'today',t:'Today’s water on five different days',h:'Land at least one trout each time.',n:5,by:function(e){return e.daily?e.day:''}},
  LEGEND={id:'legend',t:'Land a legend',h:'The Legends page says when each one feeds.',ok:function(e){return e.lg}},
  WEEK={id:'week',t:'Five species in one week',h:'The river list says who lives where.',n:5,week:1,by:function(e){return e.sp}},
  WILD={id:'wild',t:'See five kinds of wildlife',h:'Watch the banks and the sky.',n:5,see:1};
var GOALS={
  winter:[
    {id:'small',t:'Five trout on a size 18 or smaller',h:'Midge season. The Griffith’s Gnat is a 20.',n:5,ok:function(e){return size(e)>=18}},
    {id:'brownnymph',t:'A brown trout on a nymph',h:'Hang a dropper under your dry.',ok:function(e){return e.sp==='brown'&&e.deep}},
    WILD,
    {id:'rivers',t:'Trout from four different rivers',h:'Today’s water is a different one each day.',n:4,by:function(e){return e.at}},
    {id:'snow',t:'A trout while it’s snowing',h:'Pick winter and wait for a flurry.',ok:function(e){return e.snow}},
    {id:'trip',t:'Four trout in one day',h:'Small ones in slow water add up.',n:4,trip:function(L){return L.length}},
    TODAY,WEEK,
    {id:'big',t:'A trout 18 inches or longer',h:'Look for a nose, not a splash.',ok:function(e){return e.len>=18}},
    LEGEND],
  spring:[
    {id:'thick',t:'Three trout in the thick of a hatch',h:'At the peak of a hatch, big fish get careless.',n:3,ok:function(e){return e.thick}},
    {id:'creeks',t:'Trout from three different creeks',h:'They’re at the bottom of the river list.',n:3,by:function(e){return e.creek?e.at:''}},
    WILD,
    {id:'rain',t:'A trout in the rain',h:'Showers bring olives, and bold fish.',ok:function(e){return e.rain}},
    {id:'nymphs',t:'Five trout on a nymph',h:'Hang a dropper under your dry.',n:5,ok:function(e){return e.deep}},
    TODAY,WEEK,
    {id:'big',t:'A trout 18 inches or longer',h:'Look for a nose, not a splash.',ok:function(e){return e.len>=18}},
    {id:'steelhead',t:'A steelhead',h:'They run up Eagle Creek in spring.',ok:function(e){return e.sp==='steelhead'}},
    LEGEND],
  summer:[
    {id:'land',t:'A 12-inch trout on a hopper or an ant',h:'Windy afternoons, close to the grass.',ok:function(e){return e.len>=12&&(e.fly==='hopper'||e.fly==='ant')}},
    {id:'golden',t:'A golden trout',h:'South Fork Kern River.',ok:function(e){return e.sp==='golden'}},
    {id:'dark',t:'Three trout after dark',h:'Pick Night, or stay late in summer.',n:3,ok:function(e){return e.night}},
    {id:'southwest',t:'An Apache trout and a Gila trout',h:'West Fork Black River and Willow Creek.',n:2,by:species('apache','gila')},
    {id:'mouse',t:'A trout on the mouse',h:'After dark. Let it swing and leave a wake.',ok:function(e){return e.fly==='mouse'}},
    {id:'trip',t:'Five trout in one day',h:'Small ones in slow water add up.',n:5,trip:function(L){return L.length}},
    TODAY,
    {id:'cutts',t:'Three kinds of cutthroat',h:'Slough Creek, Herman Gulch and Eagle Creek.',n:3,by:species('cutthroat','greenback','coastal')},
    {id:'big',t:'A trout 20 inches or longer',h:'Henrys Fork grows them, and night brings them out.',ok:function(e){return e.len>=20}},
    LEGEND],
  fall:[
    {id:'gray',t:'Three trout under gray skies',h:'Low light makes them bold.',n:3,ok:function(e){return e.gray}},
    {id:'brooks',t:'Brook trout from two different rivers',h:'Try the Rapidan and the Au Sable.',n:2,by:function(e){return e.sp==='brook'?e.at:''}},
    WILD,
    {id:'ocaddis',t:'A trout on the October Caddis',h:'Late in a fall day, on the Madison or Eagle Creek.',ok:function(e){return e.fly==='ocaddis'}},
    {id:'nymphs',t:'Five trout on a nymph',h:'Hang a dropper under your dry.',n:5,ok:function(e){return e.deep}},
    {id:'trip',t:'Three species in one day',h:'Start on today’s water, then drive somewhere new.',n:3,trip:kinds},
    TODAY,WEEK,
    {id:'brown',t:'A brown trout 18 inches or longer',h:'They’re on the move before they spawn.',ok:function(e){return e.sp==='brown'&&e.len>=18}},
    {id:'legends',t:'Land two different legends',h:'The Legends page says when each one feeds.',n:2,by:function(e){return e.lg||''}}]};

/* ---------- Dates ---------- days are written 2026-12-27 */
function date(day){var p=day.split('-');return new Date(+p[0],p[1]-1,+p[2],12)}
function keyOf(day){var d=date(day),s=S.seasonOf(d);return s+'-'+(d.getFullYear()-(s==='winter'&&d.getMonth()<2?1:0))} // January belongs to the winter that began in December
function seasonIn(k){return k.split('-')[0]}
function name(k){var p=k.split('-'),y=+p[1];return p[0].charAt(0).toUpperCase()+p[0].slice(1)+' '+y+(p[0]==='winter'?'–'+String((y+1)%100).padStart(2,'0'):'')}
function last(k){return{winter:'February',spring:'May',summer:'August',fall:'November'}[seasonIn(k)]}
function ago(a,b){return Math.round((date(b)-date(a))/864e5)}

/* ---------- Keeping count ---------- */
function plain(o){return!!o&&typeof o==='object'&&!Array.isArray(o)}
function finished(b){return GOALS[seasonIn(b.k)].filter(function(q){return b.d[q.id]}).length}
// Trout from today's water are marked daily; before they were, that water had no name (at).
// The book for today. A new one, or a new season, starts with whatever the logbook already shows was caught since the season began
function open(b,day,log){var k=keyOf(day),ok=plain(b)&&typeof b.k==='string'&&GOALS[seasonIn(b.k)]&&plain(b.n)&&plain(b.d)&&Array.isArray(b.past);
  if(ok&&b.k===k)return b;
  var n={k:k,n:{},d:{},past:ok?b.past.slice():[]};if(ok){var c=finished(b);if(c)n.past.push([b.k,c])}
  (log||[]).slice().reverse().forEach(function(c){if(!c||typeof c.day!=='string'||!/^\d{4}-\d\d-\d\d$/.test(c.day)||keyOf(c.day)!==k)return;var o=S.RIVERS.filter(function(r){return r.name===c.at})[0];
    land(n,{sp:c.sp,len:c.len,fly:c.fly,lg:c.lg,at:c.at||'',day:c.day,creek:!!(o&&o.creek),daily:!!c.daily||!c.at,deep:S.NYMPHS.some(function(f){return f.id===c.fly}),night:c.fly==='mouse'})});
  return n}
function count(b,q,day){var v=b.n[q.id];if(b.d[q.id])return q.n||1;if(!v)return 0;if(typeof v==='number')return v;return Object.keys(v).filter(function(x){return!q.week||!day||ago(v[x],day)<7}).length}
function mark(b,q,what,day){if(b.d[q.id])return false;
  if(typeof what==='number')b.n[q.id]=Math.max(what,q.trip?b.n[q.id]||0:0);else{var o=plain(b.n[q.id])?b.n[q.id]:(b.n[q.id]={});o[what]=day}
  if(count(b,q,day)<(q.n||1))return false;b.d[q.id]=day;delete b.n[q.id];return true}
// Both return the goals this finished. trip is everything caught since you started fishing, this one included
function land(b,e,trip){return GOALS[seasonIn(b.k)].filter(function(q){if(b.d[q.id])return false;
  if(q.ok)return!!q.ok(e)&&mark(b,q,(b.n[q.id]||0)+1,e.day);if(q.by){var w=q.by(e);return!!w&&mark(b,q,w,e.day)}return!!(q.trip&&trip)&&mark(b,q,q.trip(trip),e.day)})}
function see(b,id,day){return GOALS[seasonIn(b.k)].filter(function(q){return q.see&&mark(b,q,id,day)})}
function list(b,day){return GOALS[seasonIn(b.k)].map(function(q){return{id:q.id,t:q.t,h:q.h,n:count(b,q,day),of:q.n||1,day:b.d[q.id]||''}})}
// The one you're closest to
function next(b,day){return list(b,day).filter(function(q){return!q.day}).sort(function(x,y){return y.n/y.of-x.n/x.of})[0]||null}

/* ---------- The patches ----------
   A sewn badge for each season: a round scene with a stitched edge. state: '' (not yet: just the outline), 'got' or 'gold' */
var ART={
  winter:{sky:'#a9cfd6',far:'#5f8fa3',near:'#eef5f6',water:'#1d5567',edge:'#17414d',ink:'#fff'},
  spring:{sky:'#f3dfa6',far:'#7fa667',near:'#3f7a4e',water:'#2f8285',edge:'#23573f',ink:'#fff'},
  summer:{sky:'#f7b655',far:'#c8643c',near:'#7c3a3a',water:'#1f6b78',edge:'#6a2b36',ink:'#fff'},
  fall:{sky:'#f0c983',far:'#a8552b',near:'#d98a2f',water:'#2c5f63',edge:'#5b2f1c',ink:'#fff'}};
var MOTIF={
  winter:'<path d="M60 20v25M49.200 26.200l21.600 12.600M49.200 38.800l21.600-12.600M56 22.500l4 3.500 4-3.500M56 42.500l4-3.500 4 3.500" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>',
  spring:'<path d="M49 47c8 1 17-1 25-7M50 47l-13 3M50 47l-12-2" fill="none" stroke="#2b3a2a" stroke-width="2.200" stroke-linecap="round"/><path d="M53 47c9 1.500 15-1 20-6" fill="none" stroke="#2b3a2a" stroke-width="4.500" stroke-linecap="round"/><path d="M66 43C55 38 51 27 54 18c9 4 15 14 15 23z" fill="#fff" stroke="#2b3a2a" stroke-width="2"/><path d="M65 41c-4-6-7-12-9-19M67 39c-1-6-4-11-8-16" stroke="#2b3a2a" stroke-width="1"/>',
  summer:'<circle cx="60" cy="45" r="13" fill="#fff3c9"/><path d="M60 26v-7M43 33l-5-5M77 33l5-5M39 45h-7M81 45h7" stroke="#fff3c9" stroke-width="3" stroke-linecap="round"/>',
  fall:'<path d="M60 48c-9 0-16-6-17-15 5 0 8 1 10 3 0-7 3-12 7-17 4 5 7 10 7 17 2-2 5-3 10-3-1 9-8 15-17 15z" fill="#b5331f"/><path d="M60 26v29M60 42l-9-5M60 42l9-5" fill="none" stroke="#f7ddb0" stroke-width="1.800" stroke-linecap="round"/>'};
var uid=0;
function patch(k,state){var s=seasonIn(k),a=ART[s],id='gp'+(++uid),nm=name(k),edge=state==='gold'?'#ffd23f':a.edge,p='<svg class="patch" viewBox="0 0 120 120" role="img" aria-label="'+nm+' patch'+(state==='gold'?', gold edge':state?'':', not earned yet')+'">';
  if(!state)return p+'<circle cx="60" cy="60" r="55" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="7 5.340"/><g class="ghost" stroke="currentColor" fill="none" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"><path d="M18 62l19-18 11 10 14-17 17 17 9-7 14 15M17 72c14-6 24 6 43 0s29-6 43 0M23 84c12-5 20 5 37 0s25-5 37 0"/></g></svg>';
  return p+'<defs><clipPath id="'+id+'c"><circle cx="60" cy="60" r="43"/></clipPath></defs>'+
    '<circle cx="60" cy="60" r="55" fill="'+a.edge+'"/><circle cx="60" cy="60" r="56" fill="none" stroke="'+edge+'" stroke-width="6"/><circle cx="60" cy="60" r="56" fill="none" stroke="'+(state==='gold'?'#a87800':'#fff')+'" stroke-opacity="'+(state==='gold'?.75:.3)+'" stroke-width="6" stroke-dasharray="1.200 2.300"/>'+
    '<g clip-path="url(#'+id+'c)"><path d="M0 0h120v120H0z" fill="'+a.sky+'"/><path d="M10 72l25-24 12 10 13-14 18 19 9-7 24 18v20H10z" fill="'+a.far+'"/>'+(s==='winter'?'<path d="M35 48l-9 9 6-1 4 4 5-4 6 2zM60 44l-9 10 5-1 5 5 4-4 6 2z" fill="#fff"/>':'')+
    '<path d="M10 74c18-9 30-9 48-2s34 4 52-4v40H10z" fill="'+a.near+'"/><path d="M50 73c14 6 4 10-6 15s-16 10-20 20h62c4-12-2-17-10-21s-10-9-26-14z" fill="'+a.water+'"/><path d="M52 82h12M44 90h13M66 91h11M52 98h18" stroke="#fff" stroke-opacity=".65" stroke-width="1.800" stroke-linecap="round"/>'+MOTIF[s]+'</g>'+
    '<circle cx="60" cy="60" r="43" fill="none" stroke="'+(state==='gold'?'#ffd23f':'#fff')+'" stroke-width="1.800"/></svg>'}

root.Goals={GOALS:GOALS,count:count,PATCH:PATCH,open:open,land:land,see:see,list:list,next:next,finished:finished,keyOf:keyOf,seasonIn:seasonIn,name:name,last:last,patch:patch};
if(typeof module!=='undefined'&&module.exports)module.exports=root.Goals;
})(typeof window==='undefined'?globalThis:window);
