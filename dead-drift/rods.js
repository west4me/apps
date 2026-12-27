/* Dead Drift: the rod rack. Eight real rods from Will's Tackle Room (williamcunningham.me/tackle-room), and how each one fishes.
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
var BARS=['Reach','Soft touch','Power'];
function get(id){return RODS.filter(function(r){return r.id===id})[0]||RODS[0]}

/* The grip and the first foot of the blank, framed the way they're photographed on the site: the handle runs out of the picture */
var n=0;
function art(r){var L=r.look,id='rd'+(++n),h=L.fat/2,X=132,i,s='',B=L.blank,wells=L.shape==='wells',f=wells?13:h+2.5,m=wells?11:12.5,
  grip='M-4 '+(30-m)+'C40 '+(30-m-1)+' '+(wells?84:96)+' '+(30-(wells?9.5:m))+' '+X+' '+(30-f)+(wells?'q4 0 4 4V'+(26+f)+'q0 4-4 4':'V'+(30+f))+'C'+(wells?84:96)+' '+(30+(wells?9.5:m))+' 40 '+(30+m+1)+' -4 '+(30+m)+'Z',x0=wells?X+4:X;
  function shine(name,a,b,c){return'<linearGradient id="'+id+name+'" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset=".3" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient>'}
  function tube(x,w,k,fill,o){return'<rect x="'+x+'" y="'+(30-h*k)+'" width="'+w+'" height="'+h*k*2+'" fill="'+fill+'"'+(o||'')+'/>'}
  // cork rings and pits, or the grain of rosewood
  if(L.band)for(i=0;i<8;i++)s+='<rect x="'+(4+i*15)+'" y="10" width="8" height="40" fill="'+L.band+'" opacity=".75"/>';
  if(L.wood)for(i=0;i<9;i++)s+='<path d="M'+(i*17-10)+' '+(20+i*7%19)+'q18-4 44 1" fill="none" stroke="#3a1208" stroke-width="1.6" opacity=".45"/>';
  else{for(i=0;i<9;i++)s+='<path d="M'+(8+i*15)+' 8v44" stroke="#6b431c" stroke-width=".7" opacity=".45"/>';
    for(i=0;i<22;i++)s+='<path d="M'+(3+i*37%128)+' '+(20+i*13%21)+'h'+(2+i%4)+'" stroke="#4a2c10" stroke-width="'+(1+i%3*.4)+'" opacity=".6"/>'}
  var out='<svg class="rod" viewBox="0 0 320 60" aria-hidden="true"><defs>'+shine('b',B[0],B[1],B[0])+shine('g',L.grip[0],L.grip[1],L.grip[0])+shine('w',L.wrap,L.butt,L.wrap)+'<clipPath id="'+id+'c"><path d="'+grip+'"/></clipPath></defs>'+
    '<path d="M'+x0+' '+(30-h)+'L324 '+(30-h*.86)+'V'+(30+h*.86)+'L'+x0+' '+(30+h)+'Z" fill="url(#'+id+'b)"/>'+tube(x0,46,1.12,'url(#'+id+'w)');
  // tipping either side of the wrap, then the maker's writing
  out+=tube(x0+44,3,1.14,L.trim)+tube(x0+100,3,1.1,L.trim)+tube(x0+103,9,1.1,'url(#'+id+'w)');
  if(L.ink&&/^\d+$/.test(r.id))out+='<text x="'+(x0+73)+'" y="'+(30+Math.min(3.4,h*.7))+'" text-anchor="middle" font-family="Snell Roundhand,Segoe Script,cursive" font-style="italic" font-weight="700" font-size="'+Math.min(11,L.fat*1.05)+'" fill="'+L.ink+'">'+r.id+'</text>';
  out+='<path d="M'+x0+' '+(30-h*.45)+'L324 '+(30-h*.4)+'" stroke="'+B[2]+'" stroke-width="'+(h*.2).toFixed(2)+'" opacity=".75"/>'+
    '<path d="M'+(x0+14)+' '+(30+h*1.1)+'h3q1 6 5 6t5-6h3" fill="none" stroke="#9aa5ab" stroke-width="1.6"/>'+
    '<g clip-path="url(#'+id+'c)"><path d="'+grip+'" fill="url(#'+id+'g)"/>'+s+'</g>'+tube(x0-1,6,1.36,L.check,' rx="1" stroke="#6f7b80" stroke-width=".8"')+'</svg>';
  return out}
root.Rods={list:RODS,get:get,art:art,BARS:BARS};
})(typeof window==='undefined'?globalThis:window);
