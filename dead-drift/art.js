/* Dead Drift: drawings of flies and insects, built as SVG strings. */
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

root.Art={fly:fly,B:B};
})(this);
