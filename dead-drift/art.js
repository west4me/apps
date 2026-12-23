/* Dead Drift: drawings of flies, insects and trout, built as SVG strings. */
(function(root){
'use strict';
var HOOK='<path d="M28 52 H104 C126 52 128 80 108 80 C98 80 95 74 97 68" fill="none" stroke="#4a4f55" stroke-width="3" stroke-linecap="round"/><circle cx="25" cy="50" r="4" fill="none" stroke="#4a4f55" stroke-width="2.6"/>';
var B={
  adams:{b:'#8b9096',rib:'#72777d',tail:'#7a5a3c',post:'#ffffff',hk:'#8a6a48',th:9},
  gnat:{b:'#3f5a45',rib:'#2b3f31',hk:'#6b7076',palmer:1,th:9},
  bwo:{b:'#7f8a4a',rib:'#5f6a35',tail:'#8a9199',wing:'#8e98a3',hk:'#8a9199',th:7},
  pmd:{b:'#e8d071',rib:'#c9ac48',tail:'#cbb98a',wing:'#d5dade',hk:'#cdb97e',th:8},
  march:{b:'#b08a5a',rib:'#7d5c36',tail:'#6b4a2b',wing:'#a98d6a',mott:1,hk:'#7d5c36',th:11},
  trico:{b:'#22252a',rib:'#45494f',tail:'#c9ced4',spent:1,th:7},
  rusty:{b:'#a4512c',rib:'#7a3518',tail:'#c9ced4',spent:1,th:8},
  caddis:{b:'#a88b5c',rib:'#83693f',tent:'#c8a878',hk:'#8a5f34',palmer:1,th:9},
  ocaddis:{b:'#e07a2a',rib:'#b3561a',tent:'#a87645',hk:'#8a4d22',palmer:1,th:13},
  hopper:{b:'#e3bd3f',rib:'#c0962a',tent:'#c98f4a',legs:1,th:15},
  midge:{b:'#2b2f35',rib:'#4b5058',spent:1,th:5}};
function body(o){var s='<path d="M36 '+(48-o.th*.45)+' C60 '+(47-o.th)+' 84 '+(48-o.th*.8)+' 104 50 C84 '+(53+o.th*.5)+' 60 '+(53+o.th*.7)+' 36 '+(52+o.th*.45)+'Z" fill="'+o.b+'"/>';
  for(var i=0;i<5;i++){var x=52+i*10,h=o.th*(1-i*.14);s+='<path d="M'+x+' '+(49-h*.75)+' q3 '+h*.7+' 0 '+h*1.3+'" stroke="'+o.rib+'" stroke-width="2" fill="none"/>'}return s}
function hackle(o,x0,x1,n,len){var s='<g stroke="'+o.hk+'" stroke-width="1.5" stroke-linecap="round" opacity=".9">';
  for(var i=0;i<n;i++){var x=x0+(x1-x0)*i/(n-1),d=(i%3-1)*4;s+='<path d="M'+x+' 50 L'+(x+d-1)+' '+(50-len)+'M'+x+' 50 L'+(x-d+1)+' '+(50+len*.8)+'"/>'}return s+'</g>'}
function fly(id,natural){
  var o=B[id],s='<svg viewBox="0 0 160 96" aria-hidden="true" focusable="false">';
  if(!natural)s+=HOOK;
  if(o.tail)s+='<g stroke="'+o.tail+'" stroke-width="1.6" stroke-linecap="round"><path d="M102 50 L148 38M102 50 L151 47M102 50 L147 56"/></g>';
  if(o.spent)s+='<g fill="#dfe8ee" stroke="#93a3af" stroke-width="1.3"><path d="M50 48 C36 20 58 6 70 12 C74 28 62 42 56 48Z"/><path d="M50 52 C40 76 58 90 68 84 C72 70 62 58 56 52Z" opacity=".8"/></g>';
  if(o.wing)s+='<path d="M46 48 C40 22 54 4 76 6 C80 24 70 42 60 48Z" fill="'+o.wing+'" stroke="#5d656d" stroke-width="1.4"/>'+(o.mott?'<g fill="#6b4a2b"><circle cx="58" cy="20" r="2.6"/><circle cx="67" cy="15" r="2.2"/><circle cx="62" cy="30" r="2.4"/><circle cx="53" cy="33" r="2"/><circle cx="70" cy="25" r="2"/></g>':'<path d="M52 44 C52 28 60 16 72 9M57 45 C62 34 68 24 74 16" stroke="#5d656d" stroke-width="1" fill="none" opacity=".6"/>');
  s+=body(o);
  if(o.tent)s+='<path d="M42 44 C70 16 112 18 134 34 C116 42 80 48 44 50Z" fill="'+o.tent+'" stroke="#5a4126" stroke-width="1.4"/><path d="M52 43 C78 30 104 27 126 33M50 46 C80 38 104 35 122 37" stroke="#5a4126" stroke-width="1" fill="none" opacity=".55"/>';
  if(o.post)s+='<path d="M50 48 L46 14 C52 8 60 8 64 14 L58 48Z" fill="'+o.post+'" stroke="#8b9096" stroke-width="1.4"/>';
  if(o.legs)s+='<g fill="none" stroke="#7a4a1c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M70 54 L98 30 L122 72"/><path d="M52 55 L44 72 L38 84M60 56 L58 72 L54 84"/></g>';
  if(o.hk&&!natural)s+=o.palmer?hackle(o,40,92,13,15):hackle(o,44,60,8,21);
  if(natural)s+='<circle cx="35" cy="50" r="'+(o.th*.55+1)+'" fill="'+o.rib+'"/><g stroke="'+o.rib+'" stroke-width="1.6" stroke-linecap="round" fill="none"><path d="M46 53 l-6 14 -6 4M56 54 l0 14 -4 5M66 54 l6 13 0 6"/></g>';
  else s+='<path d="M30 46 L38 45 L38 55 L30 54Z" fill="#26292d"/>';
  return s+'</svg>'}

var SP={
  brown:{name:'Brown trout',back:'#6d5527',side:'#c79a45',belly:'#f0dca6',fin:'#a87b35'},
  rainbow:{name:'Rainbow trout',back:'#4f6654',side:'#b9c7bd',belly:'#f0f3ef',fin:'#8d9c8d'},
  brook:{name:'Brook trout',back:'#33483a',side:'#5d7a62',belly:'#e8853a',fin:'#df6a2a'},
  cutthroat:{name:'Cutthroat trout',back:'#75692f',side:'#d6b559',belly:'#f3dfa0',fin:'#c78f45'}};
var BODY='M18 72 C34 46 80 28 138 28 C200 28 256 48 296 63 C308 66 308 83 296 86 C256 100 204 116 142 116 C82 116 36 100 18 80 C14 77 14 75 18 72Z';
var uid=0;
function trout(sp,seed,opts){
  opts=opts||{};var o=SP[sp],r=root.Sim.rng(seed),id='t'+(++uid),i,x,y,s;
  s='<svg viewBox="0 0 360 144" role="img" aria-label="'+o.name+'"><defs><clipPath id="'+id+'"><path d="'+BODY+'"/></clipPath></defs>';
  // fins behind the body
  s+='<g fill="'+o.fin+'" stroke="'+o.back+'" stroke-width="1.5" stroke-linejoin="round">'+
    '<path d="M296 63 C318 50 334 34 346 28 C340 52 336 64 336 74 C336 86 340 100 346 120 C332 110 316 98 296 86Z"/>'+
    '<path d="M136 30 C144 8 160 4 172 6 C178 18 184 28 190 36Z"/><path d="M254 50 C262 36 272 34 276 38 C274 46 272 52 268 56Z"/>'+
    '<path d="M186 110 C192 128 204 136 214 134 C214 122 212 112 208 106Z"/><path d="M244 100 C250 118 262 126 272 122 C270 110 268 100 262 94Z"/></g>';
  if(sp==='brook')s+='<g stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"><path d="M187 112 C192 127 203 135 213 134M245 102 C250 117 261 125 271 122"/></g>';
  s+='<g clip-path="url(#'+id+')"><path d="'+BODY+'" fill="'+o.side+'"/><path d="M0 0 H360 V54 C280 60 180 40 100 46 C60 50 30 62 0 76Z" fill="'+o.back+'"/>'+
    '<path d="M0 90 C60 98 160 100 240 92 C280 88 320 82 360 80 V144 H0Z" fill="'+o.belly+'"/>';
  if(sp==='rainbow')s+='<path d="M52 66 C120 58 220 64 304 70 L304 80 C220 80 120 80 52 80Z" fill="#d9617a" opacity=".85"/>';
  if(sp==='cutthroat')s+='<path d="M60 68 C130 62 220 66 300 72 L300 78 C220 78 130 78 60 78Z" fill="#d98a5a" opacity=".55"/>';
  if(sp==='brook'){s+='<g stroke="#b9c58a" stroke-width="2.4" stroke-linecap="round" fill="none">';
    for(i=0;i<34;i++){x=78+r()*210;y=32+r()*22;s+='<path d="M'+x.toFixed(0)+' '+y.toFixed(0)+' q4 -4 8 0 t7 1"/>'}s+='</g>'}
  var used=[];
  for(i=0;i<(sp==='brown'?46:sp==='brook'?26:74);i++){
    x=sp==='cutthroat'?90+Math.pow(r(),.55)*208:66+r()*230;y=34+r()*(sp==='brown'?54:sp==='brook'?50:46);
    if(sp==='brown'&&used.some(function(q){return Math.hypot(q[0]-x,q[1]-y)<11}))continue;used.push([x,y]);
    if(sp==='brown'){var red=r()<.26&&y>58,c=red?'#c8371f':'#33260f';s+='<circle cx="'+x.toFixed(0)+'" cy="'+y.toFixed(0)+'" r="'+(red?3.2:3.6)+'" fill="'+c+'" stroke="#eccf8c" stroke-width="1.6"/>'}
    else if(sp==='brook')s+='<circle cx="'+x.toFixed(0)+'" cy="'+(y+14).toFixed(0)+'" r="'+(r()<.35?2.4:3)+'" fill="'+(r()<.35?'#d9442e':'#d8cf7c')+'"/>';
    else s+='<circle cx="'+x.toFixed(0)+'" cy="'+y.toFixed(0)+'" r="'+(1.5+r()*1).toFixed(1)+'" fill="#20281f"/>'}
  s+='<path d="M0 0 H64 C76 40 76 100 60 144 H0Z" fill="'+o.back+'" opacity=".28"/></g>';
  s+='<path d="M64 48 C76 62 76 90 62 102" fill="none" stroke="'+o.back+'" stroke-width="2.6" stroke-linecap="round"/>'+
    '<path d="M17 77 C30 82 42 83 50 82" fill="none" stroke="#2b2416" stroke-width="2.4" stroke-linecap="round"/>'+
    '<circle cx="44" cy="64" r="7" fill="#e9c45a"/><circle cx="44" cy="64" r="4.2" fill="#14130f"/>'+
    '<path d="M76 92 C92 94 106 104 112 114 C96 116 82 110 74 100Z" fill="'+o.fin+'" stroke="'+o.back+'" stroke-width="1.5"/>';
  if(sp==='cutthroat')s+='<path d="M34 92 C46 98 54 100 62 100" stroke="#e0402a" stroke-width="5" stroke-linecap="round" fill="none"/>';
  return s+'</svg>'}
root.Art={fly:fly,trout:trout,SP:SP,B:B};
})(this);
