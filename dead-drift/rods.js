/* Dead Drift: the rod rack. Every rod in Will's Tackle Room (williamcunningham.me/tackle-room), and how each one fishes.
   rods/<id>.webp is a crop of its photo there. To add a rod: a photo, and a line in the list below.
   Nothing here draws on the river: angler.js uses the colors, and game.js, sim.js and fight.js use the numbers.
   The 8½ foot 5 weight is the yardstick. All its numbers are 1, and every other rod is measured against it:
     reach  longest cast                         pace  how quickly it loads; a slow rod leaves longer to reach in the air
     hush   how far a landing fly or line scares a trout (lower is quieter)       miss  how far a cast strays from where you aimed
     mend   how much line one mend moves          tip  rod length out over the water, in river units
     give   how well it cushions a light tippet   pull  how hard it leans on a trout                                             */
(function(root){
'use strict';
var GREEN={blank:['#07371f','#128052','rgba(182,246,206,.8)'],wrap:'#0a4a2e',butt:'#0b5a38',trim:'#7c1f2b',ink:'#e8d27a',cup:1},CORK=['#b98d5c','#e2bf8c'],BURL=['#7a4622','#b57a41'];
function look(o,p){var r={},k;for(k in o)r[k]=o[k];for(k in p)r[k]=p[k];return r}
var RODS=[
  {id:'4410',name:'8½ foot 5 weight',kind:'Winston graphite',tag:'No. 4410, about 1983',note:'Does a bit of everything. Not sure? Take this one.',
    reach:1,pace:1,hush:1,miss:1,mend:1,tip:74,give:1,pull:1,bars:[3,3,3],look:look(GREEN,{grip:CORK,shape:'wells',check:'#dfe5e8',seat:BURL,fat:9.5})},
  {id:'7926',name:'8 foot 3 weight',kind:'Winston graphite',tag:'No. 7926, winter of 1986–87',note:'Drops a small fly softly, and it’s easy on tippet.',
    reach:.86,pace:.95,hush:.75,miss:.8,mend:.92,tip:70,give:1.2,pull:.87,bars:[2,4,2],look:look(GREEN,{grip:CORK,shape:'cigar',check:'#dfe5e8',seat:BURL,fat:7.5})},
  {id:'44783',name:'7½ foot 2 weight',kind:'Winston IM6',tag:'No. 44783, about 1996',note:'The quietest graphite here. A big trout will take a while.',
    reach:.76,pace:1.05,hush:.6,miss:.75,mend:.82,tip:65,give:1.35,pull:.78,bars:[1,5,1],look:look(GREEN,{grip:['#b0793f','#dda866'],shape:'wells',check:'#aeb7bc',seat:['#5a2a14','#95522b'],fat:6.5})},
  {id:'9686',name:'9 foot 4 weight',kind:'Winston graphite, rosewood grip',tag:'No. 9686, about 1987',note:'Long and light. One mend moves a lot of line.',
    reach:1.02,pace:.95,hush:.88,miss:.95,mend:1.25,tip:78,give:1.1,pull:.92,bars:[3,4,2],look:look(GREEN,{grip:['#5c2312','#a4502b'],wood:1,shape:'cigar',check:'#d9b84a',seat:['#5c2312','#a4502b'],fat:8.5})},
  {id:'9168',name:'9½ foot 8 weight',kind:'Winston IM6',tag:'No. 9168, about 1987',note:'Throws the farthest and turns big trout. It lands hard and snaps tippet.',
    reach:1.18,pace:1.2,hush:1.45,miss:1.1,mend:1.25,tip:83,give:.85,pull:1.35,bars:[5,1,5],look:look(GREEN,{grip:CORK,shape:'wells',check:'#dfe5e8',seat:BURL,fat:12})},
  {id:'sf936',name:'9¼ foot 6 weight',kind:'Winston fiberglass',tag:'San Francisco, about 1976',note:'Slow, with a deep bend. It mends a lot of line and cushions tippet.',
    reach:1.04,pace:.76,hush:1.2,miss:1.15,mend:1.2,tip:80,give:1.25,pull:1.04,bars:[3,2,3],look:{blank:['#2e130c','#6e3322','rgba(255,206,170,.6)'],wrap:'#7a1826',butt:'#8c1a2a',trim:'#c9b38a',ink:'',grip:['#a8743f','#d6a468'],shape:'wells',check:'#c7ccd0',seat:['#16110f','#4a413c'],fat:11.5}},
  {id:'301',name:'7½ foot 4 weight',kind:'Winston Retro fiberglass',tag:'No. 301, about 2002',note:'Soft all the way down. It loads slowly and saves light tippet.',
    reach:.82,pace:.78,hush:.7,miss:.9,mend:.85,tip:65,give:1.5,pull:.9,bars:[2,4,2],look:{blank:['#4c1f15','#94503a','rgba(255,214,190,.7)'],wrap:'#c01622',butt:'#cf1a26',trim:'#f1e6dc',ink:'#1a1210',grip:CORK,shape:'cigar',check:'#c9cfd2',seat:BURL,fat:10}},
  {id:'thramer',name:'7½ foot 4 weight',kind:'A.J. Thramer bamboo',tag:'The one that isn’t a Winston',note:'Puts the fly right where you point it, and sets it down gently.',
    reach:.84,pace:.86,hush:.72,miss:.45,mend:.85,tip:65,give:1.15,pull:.96,bars:[2,4,3],look:{blank:['#7d4a1c','#dc9c50','rgba(255,240,200,.8)'],wrap:'#3a0f17',butt:'#4a121d',trim:'#d9a35e',ink:'',grip:['#8f8262','#c9a877'],band:'#7f8372',shape:'cigar',check:'#c9cfd2',seat:['#6b3418','#a5613a'],fat:9}}];
RODS.forEach(function(r){var m=/^(\d+)(.?) foot (\d+)/.exec(r.name);r.ft=+m[1]+({'½':.5,'¼':.25}[m[2]]||0);r.wt=+m[3]});
/* The rest get their numbers from their length, line weight and what they're made of, fitted to the eight above.
   mat: g graphite, i IM6 (quicker), s an early San Francisco graphite (slower), f fiberglass (slow, soft on tippet) */
var BROWN={blank:['#2e130c','#6e3322','rgba(255,206,170,.6)'],wrap:'#7a1826',butt:'#8c1a2a',trim:'#c9b38a',ink:'',grip:CORK,shape:'wells',check:'#c7ccd0',seat:['#16110f','#4a413c']};
function rod(id,ft,wt,mat,kind,tag,note,lk){var L=ft-8.5,W=wt-5,f=mat==='f',i=Math.floor(ft),d=function(x){return Math.round(x*100)/100},c=function(x){return Math.max(1,Math.min(5,Math.round(x)))},r={id:id,name:i+(ft-i===.5?'½':ft-i===.25?'¼':'')+' foot '+wt+' weight',kind:kind,tag:tag,note:note,ft:ft,wt:wt,
    reach:d(1+L*.1+W*.03-(f?.06:0)),pace:d((f?.77:mat==='i'?1.1:mat==='s'?.92:1)+W*.02),hush:d(Math.min(1.6,1+W*.13)),miss:d(1+W*.04+(f?.1:mat==='i'?-.04:0)),mend:d(1+L*.22),tip:Math.round(74+L*8.5),give:d(1-W*(W>0?.05:.1)+(f?.28:mat==='s'?.06:0)),pull:d(1+W*(W>0?.11:.07)-(f?.04:0)),
    look:look(f?BROWN:GREEN,look({grip:CORK,shape:'wells',check:'#dfe5e8',seat:BURL,fat:[6.5,7.5,8.5,9.5,10.3,11,12,12.8,13.5][wt-2]+(f?1:0)},lk||{}))};
  r.bars=[c((r.reach-.66)/.11),c((1.75-r.hush)/.24),c((r.pull-.68)/.12)];return r}
var CIGAR={shape:'cigar'},SF='San Francisco, about 1975';
RODS=RODS.concat([
  rod('8987',7,2,'g','Winston WT, custom built','No. 8987, 2001 or later','The shortest rod here. Made for creeks where you can touch both banks.',CIGAR),
  rod('3808',8,3,'g','Winston graphite','No. 3808, about 1983','Light and easy. Small dries land like they fell there.'),
  rod('scott',8,3,'i','Scott SAS 803 graphite','1997 to 2003','Quicker than the Winstons its size. Tidy on short casts.',{blank:['#1d1714','#574a41','rgba(226,214,204,.6)'],wrap:'#0c0b0b',butt:'#1a1817',trim:'#2f8fc4',ink:'',cup:0}),
  rod('8219',7.5,4,'g','Winston graphite','No. 8219, about 1987','Short and accurate. Good under trees.',CIGAR),
  rod('sfg864',8.5,4,'s','Winston graphite','San Francisco, unnumbered, about 1975','An early graphite. Eases a fly down and forgives a big headshake.',{shape:'cigar',cup:0}),
  rod('sfg864l',8.5,4,'s','Winston graphite','San Francisco label, about 1975','Relaxed and light. Give the back cast time to straighten.',{shape:'cigar',cup:0}),
  rod('fenwick',7.5,5,'f','Fenwick FF755 fiberglass','1986, bought in 1985','Slow and bendy. A small trout feels big on it.',{blank:['#5a2210','#b4552c','rgba(255,214,184,.7)'],wrap:'#6b3a26',butt:'#8a5038',trim:'#e7d9c6',fat:9.5}),
  rod('2839',8,5,'g','Winston graphite','No. 2839, about 1982','A short 5 weight with some backbone. Handy in the wind.'),
  rod('6774',8,5,'g','Winston graphite','No. 6774, about 1986','Compact and honest. It does what the 8½ does, a little closer in.',CIGAR),
  rod('9388',9,5,'g','Winston graphite, 3-piece','No. 9388, about 1987','A 5 weight with more reach. Mends well on wide water.'),
  rod('1332',8.5,6,'g','Winston graphite','No. 1332, about 1980','Turns over a dry and dropper without a fuss.'),
  rod('sfg866',8.5,6,'s','Winston graphite','San Francisco label, about 1975','An easygoing 6. Bigger flies, no hurry.',{shape:'cigar',cup:0}),
  rod('5670',9,6,'g','Winston graphite','No. 5670, 1985','Long casts, long mends, and enough rod to steer a good fish.',CIGAR),
  rod('9144',9,6,'g','Winston graphite, 3-piece','No. 9144, about 1987','Big river rod. It reaches the far seam.',CIGAR),
  rod('11687',9,6,'g','Winston graphite','No. 11687, about 1988','Steady at distance. A little loud on flat water.'),
  rod('sfg867',8.5,7,'s','Winston graphite','San Francisco label, about 1975','Strong but slow to load. Wait for it.',{cup:0}),
  rod('mt867',8.5,7,'g','Winston graphite','Early Montana, unnumbered','A lot of rod in a short length. Good for turning fish.',{shape:'cigar',cup:0}),
  rod('4630',9,7,'g','Winston graphite','No. 4630, about 1984','For wind, weight and fish that run. Light tippet won’t like it.',CIGAR),
  rod('11275',9,7,'i','Winston IM6 XD','No. 11275, about 1987','Quick and strong. It gets a line out there in a hurry.'),
  rod('sfg98',9,8,'s','Winston graphite','San Francisco label, about 1975','A steelhead rod having an easy day.',{cup:0}),
  rod('2742',9,8,'g','Winston graphite, 3-piece','No. 2742, about 1982','Big water and big trout. It lands with a slap.'),
  rod('sff99',9,9,'f','Winston fiberglass','San Francisco, before 1976','A heavy old glass rod. It bends to the cork and keeps pulling.',{grip:CORK}),
  rod('sfg99b',9,9,'s','Winston graphite, black reel seat','San Francisco label, about 1975','Far too much rod for trout, which is half the fun.',{cup:0,seat:['#111315','#3c4246']}),
  rod('sfg99g',9,9,'s','Winston graphite, gold reel seat','San Francisco label, about 1975','Same backbone as the black one, dressed up.',{cup:0,seat:['#8a6a1e','#e0bd58']}),
  rod('sff910',9,10,'f','Winston fiberglass','San Francisco, before 1977','Heavy glass. Slow, soft in the tip and strong down low.',{trim:'#d9b84a'}),
  rod('13165',9,10,'i','Winston IM6 XD','No. 13165, about 1987','The strongest rod on the rack. Sneaking up on anything is out.')]);
// lightest line first, then shortest
RODS.sort(function(a,b){return a.wt-b.wt||a.ft-b.ft});
var BARS=['Reach','Soft touch','Power'];
function get(id){var L=RODS.filter(function(r){return r.id===id});return L[0]||get('4410')}
function photo(r){return'<img class="rod" src="rods/'+r.id+'.webp?v=1" width="640" height="256" decoding="async" alt="">'}
root.Rods={list:RODS,get:get,photo:photo,BARS:BARS};
})(typeof window==='undefined'?globalThis:window);
