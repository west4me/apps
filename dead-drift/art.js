/* Dead Drift: flies and the insects they copy, painted on a canvas. Everything faces left, hook eye first.
   B holds the colors; the tiny versions drifting on the river (game.js) use the same ones. */
(function(root){
'use strict';
var S=root.Sim;
var B={
  adams:{b:'#8b9096',rib:'#6d7278',tail:'#7a5a3c',post:'#ffffff',hk:'#8a6a48',th:9},
  gnat:{b:'#3f5a45',rib:'#2b3f31',hk:'#6b7076',palmer:1,th:9},
  bwo:{b:'#7f8a4a',rib:'#5f6a35',tail:'#8a9199',wing:'#8e98a3',hk:'#8a9199',th:7},
  pmd:{b:'#e8d071',rib:'#c9ac48',tail:'#cbb98a',wing:'#d5dade',hk:'#cdb97e',th:8},
  march:{b:'#b08a5a',rib:'#7d5c36',tail:'#6b4a2b',wing:'#a98d6a',mott:1,hk:'#7d5c36',th:11},
  trico:{b:'#22252a',rib:'#45494f',tail:'#c9ced4',spent:1,th:7},
  rusty:{b:'#a4512c',rib:'#7a3518',tail:'#c9ced4',spent:1,th:8},
  caddis:{b:'#a88b5c',rib:'#83693f',tent:'#c8a878',hk:'#8a5f34',palmer:1,th:9},
  ocaddis:{b:'#e07a2a',rib:'#b3561a',tent:'#a87645',hk:'#8a4d22',palmer:1,th:13},
  hopper:{b:'#e3bd3f',rib:'#c0962a',tent:'#c98f4a',legs:1,th:15},
  mouse:{b:'#5b4634',rib:'#3c2d20',th:15},
  drake:{b:'#c3b04e',rib:'#7c6a2c',tail:'#5c4a2c',wing:'#6f6a58',mott:1,hk:'#5c4a2c',th:12},
  stone:{b:'#23262b',rib:'#4a4f56',tent:'#5d656d',th:7},
  sally:{b:'#ecd648',rib:'#c4a92c',tent:'#efe6a4',th:8},
  ant:{b:'#17191c',rib:'#17191c',ant:1,th:9},
  midge:{b:'#2b2f35',rib:'#4b5058',spent:1,th:5},
  zebra:{b:'#23262b',rib:'#c3ccd2',bead:'#d5dce0',th:5},
  ptail:{b:'#8a4f2c',rib:'#c98048',bead:'#d9a441',th:8},
  hare:{b:'#a88a5e',rib:'#d9b24a',bead:'#d9a441',th:11},
  pupa:{b:'#7f9a48',rib:'#5c7432',bead:'#4a3a2c',th:9},
  stonen:{b:'#3a3029',rib:'#6b5644',bead:'#2a221c',th:13},
  scud:{b:'#8f9384',rib:'#c9cfc4',bead:'#6d7264',th:8}};
function hex(h){return[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)]}
function mix(a,b,t){return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
function css(c,a){return'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+(a===undefined?1:a)+')'}
var bend=0,MARK={}; // where each hook's eye and bend end up in the picture, so a tippet can be tied to them
var WHITE=[255,255,255],BLACK=[14,16,18],Y=98; // Y: the hook shank

/* The flies you tie on: few, solid shapes, so each one still reads at thumb size */
function tie(g,id,r,alive){
  var INK=[29,40,46],i;g.lineCap=g.lineJoin='round';
  function P(d){return new Path2D(d)}
  function shade(p,col,y0,y1){var G=g.createLinearGradient(0,y0,0,y1);G.addColorStop(0,css(mix(col,WHITE,.3)));G.addColorStop(.45,css(col));G.addColorStop(1,css(mix(col,BLACK,.3)));g.fillStyle=G;g.fill(p)}
  function line(p,w,col,a){g.lineWidth=w;g.strokeStyle=css(col,a);g.stroke(p)}
  function hook(e){bend=e;var p=P('M54 '+Y+'H'+e+'c24 0 27 38 2 38c-11 0 -17 -6 -19 -15');line(p,5.4,[62,72,79]);g.save();g.translate(-.4,-1);line(p,1.8,[176,188,194]);g.restore();p=new Path2D();p.ellipse(48,Y+1,6.5,5.2,.2,0,7);line(p,4,[62,72,79])}
  // tapered body, fat at the front, with clear bands
  function body(x0,x1,h0,h1,col,rib,n){var p=P('M'+x0+' '+Y+'C'+x0+' '+(Y-h0*1.35)+' '+(x0+(x1-x0)*.35)+' '+(Y-h0*1.1)+' '+x1+' '+(Y-h1)+'Q'+(x1+5)+' '+Y+' '+x1+' '+(Y+h1)+'C'+(x0+(x1-x0)*.35)+' '+(Y+h0*1.1)+' '+x0+' '+(Y+h0*1.35)+' '+x0+' '+Y+'Z');
    shade(p,col,Y-h0,Y+h0);g.save();g.clip(p);for(i=1;i<n;i++){var x=x0+(x1-x0)*(i+.3)/n;line(P('M'+(x-3)+' '+(Y-h0-3)+'q7 '+(h0+3)+' 1 '+(h0*2+6)),3.2,rib,.9)}g.restore()}
  function tail(x,len,col,n,sp){for(i=0;i<n;i++){var a=-.16+(i/(n-1)-.5)*sp;line(P('M'+(x-8)+' '+Y+'L'+(x+Math.cos(a)*len)+' '+(Y+Math.sin(a)*len)),3,i%2?mix(col,WHITE,.25):col)}}
  // hackle: a ragged burst of stout fibers, seen from the side (tall) or from above a post (flat)
  function burst(cx,cy,rx,ry,col,alt,n){var p=new Path2D(),k,a,q;for(k=0;k<=n*2;k++){a=k/n*3.14159;q=k%2?.7:.93+r()*.12;p[k?'lineTo':'moveTo'](cx+Math.cos(a)*rx*q,cy+Math.sin(a)*ry*q)}p.closePath();g.fillStyle=css(mix(col,BLACK,.14));g.fill(p);
    for(k=0;k<n;k++){a=k/n*6.28318;line(P('M'+(cx+Math.cos(a)*rx*.12)+' '+(cy+Math.sin(a)*ry*.12)+'L'+(cx+Math.cos(a)*rx*.88)+' '+(cy+Math.sin(a)*ry*.88)),2.5,k%2?alt:mix(col,WHITE,.12))}}
  function head(x,col){var p=P('M55 '+(Y-3)+'Q'+(x-4)+' '+(Y-9)+' '+(x+3)+' '+(Y-8)+'V'+(Y+8)+'Q'+(x-4)+' '+(Y+9)+' 55 '+(Y+3)+'Z');shade(p,col,Y-8,Y+8)}
  function wing(d,col,veins,mott,low){var p=P(d);shade(p,col,low?Y+30:Y-84,low?Y+110:Y+10);g.save();g.clip(p);veins.forEach(function(v){line(P(v),2,mix(col,BLACK,.34),.6)});(mott||[]).forEach(function(m){g.fillStyle='rgba(92,58,32,.85)';g.beginPath();g.ellipse(m[0],m[1],m[2],m[2]*.62,.5,0,7);g.fill()});g.restore();line(p,2.4,mix(col,INK,.62))}
  function mayfly(col,rib,w,hk,alt,tl,k,mott){hook(172);tail(176,56,tl,4,.36);
    wing('M98 '+(Y-4)+'C92 '+(Y-40)+' 104 '+(Y-80*k)+' 132 '+(Y-82*k)+'C152 '+(Y-70*k)+' 136 '+(Y-26)+' 112 '+(Y-4)+'Z',mix(w,BLACK,.16),['M104 '+Y+'Q112 '+(Y-40)+' 132 '+(Y-80)]);
    body(84,178,12*k,5,col,rib,7);
    wing('M88 '+(Y-4)+'C74 '+(Y-38)+' 78 '+(Y-82*k)+' 106 '+(Y-86*k)+'C130 '+(Y-76*k)+' 120 '+(Y-28)+' 103 '+(Y-4)+'Z',w,['M94 '+Y+'Q90 '+(Y-44)+' 98 '+(Y-82),'M97 '+Y+'Q102 '+(Y-44)+' 112 '+(Y-80)],mott);
    burst(90,Y,19,36,hk,alt,17);head(70,mix(col,BLACK,.35))}
  function spinner(col,rib,k){hook(160);tail(164,74,[196,206,212],3,.6);
    var w=[226,236,241];wing('M92 '+(Y-6)+'C66 '+(Y-30)+' 66 '+(Y-76)+' 98 '+(Y-82)+'C128 '+(Y-78)+' 128 '+(Y-34)+' 112 '+(Y-6)+'Z',w,['M100 '+Y+'Q88 '+(Y-46)+' 92 '+(Y-80),'M103 '+Y+'Q104 '+(Y-46)+' 110 '+(Y-78)]);
    wing('M92 '+(Y+6)+'C66 '+(Y+26)+' 62 '+(Y+62)+' 92 '+(Y+68)+'C122 '+(Y+66)+' 126 '+(Y+30)+' 112 '+(Y+6)+'Z',w,['M100 '+Y+'Q86 '+(Y+36)+' 86 '+(Y+66),'M103 '+Y+'Q102 '+(Y+36)+' 104 '+(Y+66)],0,1);
    body(104,166,8*k,4,col,rib,6);var p=new Path2D();p.ellipse(94,Y,24,13.5*k,0,0,7);shade(p,col,Y-14,Y+14);head(70,mix(col,BLACK,.3))}
  function sedge(col,rib,w,tip,hk,k){var e=170*k;hook(e-4);body(78,e,13*k,9,col,rib,7);for(i=0;i<9;i++){var x=92+i*(e-98)/9;line(P('M'+x+' '+(Y+7)+'l'+(4+r()*3)+' '+(7+r()*4)),3,hk)}
    var X=e+52,p='M84 '+(Y-8)+'C104 '+(Y-34*k)+' '+(X-60)+' '+(Y-52*k)+' '+X+' '+(Y-50*k)+'l-7 9l10 4l-9 8l9 6l-10 7l6 8C'+(X-60)+' '+(Y-4)+' 120 '+(Y+2)+' 84 '+(Y+2)+'Z',q=P(p);
    shade(q,w,Y-50*k,Y);g.save();g.clip(q);var T=g.createLinearGradient(X-62,0,X-6,0);T.addColorStop(0,css(tip,0));T.addColorStop(1,css(tip));g.fillStyle=T;g.fillRect(X-62,0,90,Y+20);for(i=0;i<6;i++)line(P('M90 '+(Y-6)+'Q'+(X-90)+' '+(Y-30*k+i*5)+' '+(X+6)+' '+(Y-46*k+i*9)),2,mix(w,BLACK,.36),.65);g.restore();line(q,2.4,mix(w,INK,.62));
    burst(84,Y-1,18,33*k,hk,mix(hk,WHITE,.3),17);head(68,mix(w,BLACK,.25))}
  // stonefly: slim, two short tails, wings lying flat along the back
  function flat(col,rib,w,hk,k){hook(172);[-7,9].forEach(function(y){line(P('M176 '+Y+'L232 '+(Y+y)),3.2,mix(col,BLACK,.2))});[-1,1].forEach(function(q){line(P('M66 '+(Y-6)+'Q42 '+(Y-22+q*6)+' 24 '+(Y-20+q*14)),2.8,mix(col,BLACK,.2))});body(76,184,11*k,7,col,rib,9);
    var p=P('M88 '+(Y-6)+'C110 '+(Y-30*k)+' 200 '+(Y-30*k)+' 236 '+(Y-14)+'Q242 '+(Y-6)+' 230 '+(Y-3)+'C190 '+(Y+2)+' 130 '+(Y+2)+' 88 '+(Y-1)+'Z');shade(p,w,Y-30,Y+2);g.save();g.clip(p);for(i=0;i<4;i++)line(P('M92 '+(Y-6)+'Q160 '+(Y-26+i*7)+' 236 '+(Y-13+i*3)),2,mix(w,BLACK,.36),.65);g.restore();line(p,2.4,mix(w,INK,.62));burst(88,Y,15,28*k,hk,mix(hk,WHITE,.3),15);head(68,mix(col,BLACK,.25))}
  function bead(col){var p=new Path2D();p.ellipse(70,Y,12,11.5,0,0,7);shade(p,col,Y-12,Y+12);line(p,2,mix(col,INK,.6));g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.ellipse(66,Y-5,3.4,2.4,-.4,0,7);g.fill()}
  function lump(x,rx,ry,col){var p=new Path2D();p.ellipse(x,Y-2,rx,ry,0,0,7);shade(p,col,Y-ry,Y+ry)}
  ({
    zebra:function(){hook(166);body(76,172,10,8,[42,46,52],[206,214,220],9);bead([214,222,227])},
    ptail:function(){hook(172);tail(176,44,[128,70,36],4,.34);body(84,178,12,5,[146,82,44],[214,136,70],8);for(i=0;i<5;i++)line(P('M'+(92+i*7)+' '+(Y+8)+'l'+(10+i*3)+' '+(20+r()*5)),3,[112,60,32]);lump(100,25,17,[118,64,36]);line(P('M80 '+(Y-12)+'Q100 '+(Y-24)+' 124 '+(Y-11)),5,[70,38,24]);bead([224,170,66])},
    hare:function(){hook(174);tail(178,34,[150,116,74],5,.5);body(84,180,15,7,[182,148,100],[230,190,84],7);for(i=0;i<26;i++){var x=80+r()*76,d=i%2?1:-1;line(P('M'+x+' '+(Y+d*9)+'l'+(5+r()*9)+' '+d*(8+r()*12)),2.4,i%3?[128,94,58]:[206,176,130])}lump(100,28,20,[156,120,76]);line(P('M78 '+(Y-14)+'Q100 '+(Y-28)+' 128 '+(Y-13)),6,[84,60,40]);bead([224,170,66])},
    pupa:function(){hook(166);body(82,176,18,8,[142,172,76],[94,120,48],7);for(i=0;i<13;i++){var y=-1+i/6;line(P('M92 '+(Y+y*8)+'Q112 '+(Y+y*30)+' '+(140+r()*22)+' '+(Y+y*32)),2.6,i%2?[104,80,56]:[150,122,88])}lump(92,17,17,[92,68,48]);head(70,[62,46,34])},
    stonen:function(){hook(190);[-12,14].forEach(function(y){line(P('M196 '+Y+'L246 '+(Y+y)),4,[74,58,46])});[-1,1].forEach(function(q){line(P('M70 '+Y+'Q46 '+(Y+q*14)+' 26 '+(Y+q*22)),3.2,[74,58,46])});
      [[96,-6],[120,2],[146,10]].forEach(function(q){line(P('M'+q[0]+' '+(Y+8)+'q'+q[1]+' 26 '+(q[1]*2-8)+' 44'),4,[196,140,78])});body(82,200,17,8,[74,60,50],[128,102,78],9);lump(98,22,20,[58,46,38]);lump(124,18,18,[66,52,42]);bead([52,44,38])},
    scud:function(){hook(172);var i,x,c=[146,151,134],p=P('M62 '+(Y+5)+'C64 '+(Y-20)+' 98 '+(Y-35)+' 130 '+(Y-33)+'C170 '+(Y-31)+' 200 '+(Y-8)+' 205 '+(Y+27)+'Q198 '+(Y+33)+' 190 '+(Y+27)+'C180 '+(Y+9)+' 160 '+(Y+7)+' 138 '+(Y+8)+'C108 '+(Y+12)+' 76 '+(Y+15)+' 62 '+(Y+5)+'Z');
      line(P('M66 '+(Y-2)+'Q48 '+(Y-20)+' 28 '+(Y-20)+'M67 '+(Y+4)+'Q46 '+(Y+22)+' 30 '+(Y+27)+'M198 '+(Y+27)+'L212 '+(Y+45)+'M192 '+(Y+27)+'L199 '+(Y+47)),3,[118,122,106]);
      for(i=0;i<15;i++){x=80+i*7;line(P('M'+x+' '+(Y+5)+'l'+(-7+i*.9+r()*3)+' '+(19+r()*9-Math.abs(i-6)*.7)),2.8,i%3?[118,122,104]:[196,200,184])}
      shade(p,c,Y-34,Y+30);g.save();g.clip(p);line(P('M66 '+(Y-10)+'C80 '+(Y-26)+' 104 '+(Y-30)+' 130 '+(Y-29)+'C164 '+(Y-27)+' 192 '+(Y-8)+' 199 '+(Y+22)),7,[226,232,226],.62);
      [[84,-2],[100,-1],[117,0],[134,1],[151,4],[167,8],[181,15]].forEach(function(q){line(P('M'+(q[0]+q[1]*.6)+' '+(Y-44)+'Q'+(q[0]+5+q[1]*.2)+' '+(Y-14)+' '+(q[0]-q[1]*1.1)+' '+(Y+34)),2.6,[92,97,84],.85)});g.restore();line(p,2,mix(c,INK,.6));
      g.fillStyle='#14171a';g.beginPath();g.arc(75,Y-5,4.2,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(73.800,Y-6.500,1.400,0,7);g.fill()},
    adams:function(){hook(172);tail(176,56,[122,82,50],5,.34);body(66,178,13,5,[146,154,161],[96,104,111],8);var p=P('M91 '+(Y-8)+'L86 '+(Y-62)+'Q100 '+(Y-72)+' 114 '+(Y-62)+'L107 '+(Y-8)+'Z');shade(p,[250,252,252],Y-90,Y+30);line(P('M96 '+(Y-30)+'L94 '+(Y-60)+'M102 '+(Y-30)+'L105 '+(Y-60)),2,[170,182,190],.8);burst(99,Y-19,54,15,[150,98,56],[84,66,54],13);p=P('M93 '+(Y-20)+'L90 '+(Y-40)+'H110L106 '+(Y-20)+'Z');shade(p,[250,252,252],Y-60,Y-10);head(68,[60,66,71])},
    gnat:function(){hook(166);var top='',bot='',n=15,x;for(i=0;i<n;i++){x=68+i*7.2;var q=31-Math.abs(i-6)*.9+r()*4;top+='L'+(x+5)+' '+(Y-q)+'L'+(x+6.5)+' '+(Y-15);bot='L'+(x+6.5)+' '+(Y+15)+'L'+(x+5)+' '+(Y+q)+bot}
      var p=P('M68 '+(Y-10)+top+'L178 '+Y+bot+'L68 '+(Y+10)+'Z');g.fillStyle=css([150,160,166]);g.fill(p);for(i=0;i<n;i++){x=68+i*7.2;line(P('M'+x+' '+(Y-8)+'l4.5 -15M'+x+' '+(Y+8)+'l4.5 15'),2.2,[74,84,91])}
      body(70,172,13,9,[44,136,94],[20,62,50],7);head(68,[42,50,54])},
    bwo:function(){mayfly([134,152,66],[84,98,40],[146,163,178],[122,134,144],[164,176,185],[122,134,144],1)},
    pmd:function(){mayfly([242,210,92],[202,156,50],[232,238,240],[222,184,108],[242,216,152],[206,170,96],1)},
    march:function(){mayfly([186,138,86],[112,72,40],[206,172,124],[122,78,44],[176,124,78],[112,72,40],1.08,[[92,34,6],[104,22,6],[108,42,5.5],[90,56,5],[104,62,5]])},
    drake:function(){mayfly([204,186,84],[112,92,38],[142,136,112],[96,76,44],[186,164,96],[84,64,38],1.1,[[92,30,6],[106,20,6],[112,40,6],[90,52,5],[104,60,5]])},
    stone:function(){flat([44,48,54],[104,112,120],[120,130,140],[60,66,74],.9)},
    sally:function(){flat([240,216,76],[196,162,40],[246,236,176],[214,186,84],1)},
    ant:function(){hook(172);var p=new Path2D();p.ellipse(146,Y-4,34,22,.05,0,7);shade(p,[40,43,49],Y-30,Y+20);p=new Path2D();p.ellipse(84,Y-3,21,17,0,0,7);shade(p,[40,43,49],Y-24,Y+16);line(P('M100 '+Y+'H116'),9,[40,43,49]);
      wing('M108 '+(Y-6)+'C126 '+(Y-52)+' 178 '+(Y-84)+' 212 '+(Y-72)+'C222 '+(Y-52)+' 160 '+(Y-18)+' 112 '+(Y-3)+'Z',[222,232,238],['M112 '+(Y-6)+'Q160 '+(Y-50)+' 208 '+(Y-68),'M114 '+(Y-5)+'Q164 '+(Y-34)+' 204 '+(Y-58)]);
      burst(110,Y,13,30,[60,64,70],[120,126,132],13);g.fillStyle='rgba(255,255,255,.75)';[[136,Y-14,11,4],[78,Y-11,7,3]].forEach(function(q){g.beginPath();g.ellipse(q[0],q[1],q[2],q[3],-.12,0,7);g.fill()})},
    trico:function(){spinner([48,53,60],[104,112,121],1)},
    rusty:function(){spinner([190,84,44],[120,46,20],1.08)},
    caddis:function(){sedge([178,150,98],[122,96,56],[222,192,144],[128,86,50],[158,98,52],1)},
    ocaddis:function(){sedge([238,130,42],[178,78,18],[192,140,84],[92,56,30],[136,72,36],1.14)},
    mouse:function(){var fur=[134,104,74],dk=[88,64,44],i,k;if(alive)line(P('M84 '+(Y+20)+'L70 '+(Y+48)+'M100 '+(Y+24)+'L98 '+(Y+52)+'M168 '+(Y+24)+'L182 '+(Y+50)+'M184 '+(Y+20)+'L206 '+(Y+40)),6,[196,140,112]);else hook(212);
      line(P('M196 '+(Y-6)+'C226 '+(Y-14)+' 236 '+(Y+14)+' 268 '+(Y-10)),6,[176,120,92]);
      var top='',n=20;for(i=0;i<=n;i++){var a=3.1416+i/n*3.1416,x=138+Math.cos(a)*76,y=Y+8+Math.sin(a)*58,q=alive?1:i%2?1:.86+r()*.06;top+=(i?'L':'M')+(138+(x-138)*q)+' '+(Y+8+(y-Y-8)*q)}
      var p=P(top+'C214 '+(Y+26)+' 180 '+(Y+30)+' 138 '+(Y+28)+'C92 '+(Y+30)+' 62 '+(Y+24)+' 50 '+(Y+8)+'Z');shade(p,fur,Y-52,Y+30);
      for(i=0;i<(alive?14:34);i++){k=r();x=78+r()*122;y=Y-34*Math.sin((x-62)/152*3.14)*(1-k)+14*k;line(P('M'+x+' '+y+'l'+(9+r()*7)+' '+(3+r()*4)),2.6,i%3?dk:mix(fur,WHITE,.28),.8)}
      p=P('M66 '+(Y-22)+'C54 '+(Y-54)+' 86 '+(Y-60)+' 92 '+(Y-32)+'Z');shade(p,[196,140,112],Y-56,Y-20);line(p,3,dk);
      g.fillStyle='#14100c';g.beginPath();g.arc(70,Y-6,5.6,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(68.4,Y-8,1.9,0,7);g.fill();
      line(P('M56 '+(Y+8)+'L34 '+(Y-4)+'M56 '+(Y+11)+'L32 '+(Y+12)+'M56 '+(Y+14)+'L36 '+(Y+26)),2.4,[60,46,34])},
    hopper:function(){hook(196);
      line(P('M106 '+(Y+8)+'L88 '+(Y+34)+'L70 '+(Y+44)+'M116 '+(Y+8)+'L124 '+(Y+36)+'L112 '+(Y+50)),5,[150,84,30]);
      var p=P('M64 '+(Y-2)+'C64 '+(Y-22)+' 92 '+(Y-22)+' 120 '+(Y-20)+'L214 '+(Y-10)+'Q226 '+Y+' 214 '+(Y+9)+'L110 '+(Y+18)+'C80 '+(Y+20)+' 64 '+(Y+14)+' 64 '+(Y-2)+'Z');shade(p,[240,200,66],Y-20,Y+18);g.save();g.clip(p);for(i=0;i<5;i++)line(P('M'+(122+i*20)+' '+(Y-22)+'q8 22 0 44'),3,[190,138,32],.9);g.restore();
      p=P('M100 '+(Y-20)+'C130 '+(Y-38)+' 200 '+(Y-36)+' 238 '+(Y-16)+'C206 '+(Y-6)+' 140 '+(Y-6)+' 100 '+(Y-10)+'Z');shade(p,[206,158,96],Y-36,Y-6);line(P('M112 '+(Y-18)+'Q170 '+(Y-30)+' 226 '+(Y-17)+'M116 '+(Y-14)+'Q170 '+(Y-18)+' 214 '+(Y-13)),2,[124,82,42],.7);line(p,2.4,[92,62,36]);
      p=P('M66 '+(Y-2)+'C64 '+(Y-34)+' 96 '+(Y-34)+' 108 '+(Y-24)+'L106 '+(Y-6)+'Q84 '+(Y+2)+' 66 '+(Y-2)+'Z');shade(p,[214,160,82],Y-32,Y);line(p,2.2,[92,62,36]);
      line(P('M192 '+(Y-54)+'L222 '+(Y+26)+'L234 '+(Y+30)),5.5,[150,84,30]);p=P('M128 '+(Y+4)+'C136 '+(Y-22)+' 170 '+(Y-52)+' 192 '+(Y-60)+'Q200 '+(Y-54)+' 192 '+(Y-46)+'C180 '+(Y-22)+' 158 '+(Y+4)+' 138 '+(Y+10)+'Z');shade(p,[222,136,48],Y-60,Y+10);line(P('M148 '+(Y-10)+'l8 5M160 '+(Y-24)+'l8 5M172 '+(Y-37)+'l7 5'),3,[128,66,20]);line(p,2.4,[92,50,20]);
      g.fillStyle='#1c2226';g.beginPath();g.arc(78,Y-15,5.4,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(76.4,Y-17,1.8,0,7);g.fill()}
  })[id]()}

function paint(id,natural,K){
  var c=document.createElement('canvas');c.width=320*K;c.height=192*K;var g=c.getContext('2d'),r=S.rng(S.hash(id+(natural?'n':'f'))),o=B[id],i;
  g.scale(K,K);g.lineCap=g.lineJoin='round';
  function v(col,n){var t=(r()-.5)*(n||.3);return t<0?mix(col,BLACK,-t):mix(col,WHITE,t)}
  // one hair: root, tip, sideways bow; drawn thick then thin so it tapers
  function hair(x,y,X,Yy,bow,w,col,a){var mx=(x+X)/2+(Yy-y)*bow,my=(y+Yy)/2-(X-x)*bow,hx=(x+2*mx+X)/4,hy=(y+2*my+Yy)/4;g.strokeStyle=css(col,a);g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+mx)/2,(y+my)/2,hx,hy);g.stroke();g.lineWidth=w*.55;g.beginPath();g.moveTo(hx,hy);g.quadraticCurveTo((mx+X)/2,(my+Yy)/2,X,Yy);g.stroke()}
  // a wing: outline given as points from base, up the front edge, round the tip and back
  function wing(P,col,al,o2){o2=o2||{};function shape(){g.beginPath();g.moveTo(P[0][0],P[0][1]);g.bezierCurveTo(P[1][0],P[1][1],P[2][0],P[2][1],P[3][0],P[3][1]);g.bezierCurveTo(P[4][0],P[4][1],P[5][0],P[5][1],P[0][0]+(o2.b||7),P[0][1]);g.closePath()}
    var b=P[0],t=P[3],G=g.createLinearGradient(b[0],b[1],t[0],t[1]);G.addColorStop(0,css(mix(col,BLACK,.3),al));G.addColorStop(.5,css(col,al));G.addColorStop(1,css(mix(col,WHITE,.35),al*.92));shape();g.fillStyle=G;g.fill();g.save();shape();g.clip();
    var n=o2.n||46,dx=t[0]-b[0],dy=t[1]-b[1],L=Math.hypot(dx,dy),A=Math.atan2(dy,dx);
    for(var k=0;k<n;k++){var a=A+(k/(n-1)-.5)*(o2.fan||1.15),l=L*1.25;hair(b[0]+(o2.b||7)*k/n,b[1],b[0]+Math.cos(a)*l,b[1]+Math.sin(a)*l,(k/(n-1)-.5)*-.22,o2.vein?1:.9,o2.vein?mix(col,BLACK,.55):v(col,.6),o2.vein?.55:.5)}
    if(o2.vein)for(k=1;k<9;k++){g.strokeStyle=css(mix(col,BLACK,.5),.28);g.lineWidth=.8;g.beginPath();g.arc(b[0],b[1],L*k/9,A-1,A+1);g.stroke()}
    if(o2.mott)for(k=0;k<34;k++){a=A+(r()-.5)*1;l=L*(.25+r()*.75);g.fillStyle=css(o2.mott,.5+r()*.3);g.beginPath();g.ellipse(b[0]+Math.cos(a)*l,b[1]+Math.sin(a)*l,2+r()*3,1.3+r()*1.6,a+1.5,0,7);g.fill()}
    g.restore();shape();g.strokeStyle=css(mix(col,BLACK,.45),.6);g.lineWidth=1.2;g.stroke()}
  var b=hex(o.b),rb=hex(o.rib);
  if(natural&&id!=='mouse')insect();else tie(g,id,r,natural);

  /* The real thing */
  function insect(){
    function legs(L,col,w){L.forEach(function(P){g.strokeStyle=css(mix(col,BLACK,.35));g.lineWidth=w;g.beginPath();P.forEach(function(p,q){q?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])});g.stroke();g.strokeStyle=css(mix(col,WHITE,.25),.6);g.lineWidth=w*.4;g.stroke()})}
    // smooth, ringed abdomen that curves up at the tail
    function abdomen(x0,x1,h0,h1,col,rib,lift,n){for(var k=n-1;k>=0;k--){var t=k/n,x=x0+(x1-x0)*(t+.5/n),h=h0+(h1-h0)*t,y=Y-lift*t*t,G=g.createLinearGradient(0,y-h,0,y+h);G.addColorStop(0,css(mix(col,WHITE,.45)));G.addColorStop(.4,css(col));G.addColorStop(1,css(mix(col,BLACK,.5)));g.fillStyle=G;g.beginPath();g.ellipse(x,y,(x1-x0)/n*.72,h,-lift*t/90,0,7);g.fill();g.strokeStyle=css(mix(rib,BLACK,.2),.8);g.lineWidth=1.5;g.beginPath();g.ellipse(x,y,(x1-x0)/n*.62,h*.96,-lift*t/90,-1.3,1.3);g.stroke()}}
    function thorax(x,rx,ry,col){var G=g.createRadialGradient(x-rx*.3,Y-ry*.6,1,x,Y,rx*1.2);G.addColorStop(0,css(mix(col,WHITE,.5)));G.addColorStop(.45,css(col));G.addColorStop(1,css(mix(col,BLACK,.55)));g.fillStyle=G;g.beginPath();g.ellipse(x,Y-2,rx,ry,0,0,7);g.fill()}
    function face(x,q,col,eye){thorax(x,q,q*.92,col);g.fillStyle=eye;g.beginPath();g.ellipse(x-q*.15,Y-3-q*.2,q*.56,q*.62,0,0,7);g.fill();g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.arc(x-q*.35,Y-3-q*.5,q*.15,0,7);g.fill()}
    var W={bwo:['#7d8893',84],pmd:['#cfd8d3',86],march:['#a98a5e',86],drake:['#857d62',86]}[id];
    if(W){var big=id==='march'?1.18:id==='drake'?1.24:1,h=W[1];[-1,0,1].forEach(function(k){if(k||big>1)hair(196*big,Y-26,196*big+74,Y-52+k*17,.06*k-.04,1.5,mix(b,BLACK,.45),.95)});
      wing([[104,Y-9],[92,Y-h*.6],[116,Y-h*1.03],[148,Y-h],[172,Y-h*.72],[146,Y-18]],mix(hex(W[0]),BLACK,.12),.6,{b:20,n:15,vein:1,fan:1.25,mott:id==='march'?[84,56,32]:0});
      abdomen(112,200*big,9.5*big,3.6,b,rb,26,10);wing([[98,Y-9],[80,Y-h*.58],[98,Y-h*1.02],[132,Y-h*1.02],[160,Y-h*.72],[138,Y-18]],hex(W[0]),.8,{b:22,n:16,vein:1,fan:1.25,mott:id==='march'?[84,56,32]:0});
      legs([[[92,Y+6],[72,Y+24],[52,Y+22],[42,Y+36]],[[98,Y+8],[92,Y+34],[80,Y+58],[72,Y+61]],[[112,Y+7],[128,Y+32],[126,Y+60],[134,Y+63]]],mix(b,hex('#8a6a3c'),.4),2.4);thorax(101,20*big,13.5*big,mix(b,BLACK,.12));face(75,9.5*big,mix(b,BLACK,.1),id==='pmd'?'#8a4a24':'#3a2a20')}
    else if(id==='trico'||id==='rusty'){[0,1,2].forEach(function(k){if(k<2||id==='trico')hair(190,Y-3,272,Y-24+k*20,.05*(k-1),1.4,hex('#aeb8c0'),.95)});
      function sw(P,a){wing(P,hex('#dfe9ef'),a,{b:18,n:15,vein:1,fan:1.1})}sw([[98,Y-6],[66,Y-34],[70,Y-84],[104,Y-88],[136,Y-78],[128,Y-28]],.62);abdomen(114,194,8,3.8,b,rb,4,10);legs([[[92,Y+7],[74,Y+24],[58,Y+24]],[[108,Y+8],[122,Y+30],[138,Y+36]]],mix(b,BLACK,.1),2);sw([[96,Y+5],[56,Y+20],[50,Y+60],[82,Y+72],[118,Y+70],[126,Y+26]],.72);thorax(102,20,13,mix(b,BLACK,.25));face(77,9,mix(b,BLACK,.2),id==='rusty'?'#6b2414':'#15171a')}
    else if(id==='ant'){legs([[[92,Y+6],[74,Y+34],[58,Y+52]],[[108,Y+7],[106,Y+40],[96,Y+60]],[[114,Y+6],[134,Y+38],[154,Y+58]]],hex('#1c1e22'),3);[-1,1].forEach(function(q){hair(64,Y-10,38,Y-40+q*7,.2,2,hex('#25282d'),1);hair(38,Y-40+q*7,22,Y-24+q*7,.1,2,hex('#25282d'),1)});
      wing([[112,Y-9],[140,Y-60],[196,Y-76],[238,Y-54],[226,Y-30],[150,Y-10]],hex('#dfe7ec'),.6,{b:8,n:12,vein:1,fan:.8});thorax(162,40,24,b);thorax(106,17,14,b);thorax(74,17,15,b);g.fillStyle='rgba(255,255,255,.55)';[[150,Y-16,15,4],[102,Y-11,6,2.4],[70,Y-10,5,2.4]].forEach(function(p){g.beginPath();g.ellipse(p[0],p[1],p[2],p[3],-.1,0,7);g.fill()})}
    else if(id==='stone'||id==='sally'){[-1,1].forEach(function(q){hair(70,Y-7,22,Y-24+q*13,.08*q,1.7,mix(b,BLACK,.35),1);hair(200,Y-2,250,Y-6+q*9,.05*q,1.7,mix(b,BLACK,.3),1)});abdomen(108,208,8.5,5,b,rb,0,11);
      legs([[[90,Y+6],[70,Y+26],[50,Y+28],[42,Y+38]],[[102,Y+8],[96,Y+36],[82,Y+56]],[[116,Y+7],[140,Y+32],[150,Y+56]]],mix(b,BLACK,.25),2.4);thorax(98,20,11,mix(b,BLACK,.12));face(74,9.5,mix(b,BLACK,.18),'#15171a');
      wing([[94,Y-9],[122,Y-26],[210,Y-26],[244,Y-7],[220,Y+3],[140,Y+3]],hex(id==='stone'?'#767f88':'#efe9b4'),.88,{b:0,n:14,vein:1,fan:.45})}
    else if(id==='midge'){[[-1,86],[1,84]].forEach(function(q){for(i=0;i<20;i++){var t=i/20,x=78-t*34,y=Y-8-t*16+q[0]*4;hair(x,y,x-5-r()*7,y-8+r()*16,0,.8,hex('#6d747c'),.8)}hair(80,Y-7,44,Y-26+q[0]*4,.05,1.4,hex('#3d434a'),1)});
      legs([[[92,Y+5],[70,Y-24],[34,Y+42]],[[98,Y+6],[96,Y+34],[82,Y+64]],[[108,Y+6],[140,Y+22],[164,Y+62]],[[106,Y+4],[134,Y-18],[196,Y+44]]],hex('#4a5058'),1.8);abdomen(110,214,6,4,b,rb,-4,11);wing([[108,Y-7],[126,Y-34],[176,Y-34],[204,Y-20],[190,Y-6],[150,Y-3]],hex('#d5dee5'),.72,{b:8,n:12,vein:1,fan:.7});thorax(98,17,14,hex('#33383f'));face(80,7.5,hex('#23272c'),'#0e1012')}
    else if(id==='hopper'){var gr=hex('#c6b23e');[-1,1].forEach(function(k){hair(66,Y-16,26,Y-46+k*7,.12*k,2,hex('#6a5320'),1)});abdomen(112,240,15,7,hex('#d6c04a'),hex('#8a7422'),8,11);
      legs([[[92,Y+8],[72,Y+34],[58,Y+52],[46,Y+54]],[[108,Y+10],[116,Y+40],[104,Y+62]]],hex('#a88b34'),4);
      var G=g.createLinearGradient(0,Y-26,0,Y+4);G.addColorStop(0,'#c9a466');G.addColorStop(1,'#7d5c30');g.fillStyle=G;g.beginPath();g.moveTo(100,Y-16);g.bezierCurveTo(140,Y-30,220,Y-26,262,Y-8);g.bezierCurveTo(220,Y+2,150,Y+3,104,Y+1);g.closePath();g.fill();for(i=0;i<24;i++){g.fillStyle='rgba(70,46,22,.5)';g.beginPath();g.ellipse(125+r()*118,Y-16+r()*14,2+r()*3.4,1+r()*1.5,.1,0,7);g.fill()}
      g.strokeStyle='#6b5420';g.lineWidth=5;g.beginPath();g.moveTo(204,Y-64);g.lineTo(256,Y+46);g.lineTo(268,Y+48);g.stroke();g.fillStyle='#8f8030';g.beginPath();g.moveTo(134,Y+6);g.bezierCurveTo(144,Y-20,182,Y-60,204,Y-68);g.bezierCurveTo(210,Y-62,184,Y-22,146,Y+12);g.closePath();g.fill();g.strokeStyle='#55491a';g.lineWidth=1.4;for(i=0;i<8;i++){g.beginPath();g.moveTo(148+i*6.5,Y-4-i*7.4);g.lineTo(157+i*6,Y-1-i*7.4);g.stroke()}for(i=0;i<9;i++){g.lineWidth=1.3;g.beginPath();g.moveTo(218+i*4,Y-34+i*8.4);g.lineTo(225+i*4,Y-36+i*8.4);g.stroke()}
      thorax(98,25,19,hex('#b7a23a'));g.fillStyle=css(gr);g.beginPath();g.moveTo(60,Y-22);g.quadraticCurveTo(80,Y-28,86,Y-16);g.lineTo(86,Y+12);g.quadraticCurveTo(66,Y+18,58,Y+6);g.closePath();g.fill();g.fillStyle='#3a2a16';g.beginPath();g.ellipse(71,Y-12,5,7,.1,0,7);g.fill();g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.arc(69,Y-15,1.5,0,7);g.fill()}
    else{var k=id==='ocaddis'?1.16:1;[-1,1].forEach(function(q){hair(72,Y-10,20-k*8,Y-58+q*12,.1*q,1.7,mix(hex('#6b5030'),BLACK,.1),1)});abdomen(104,186*k,11*k,6,b,rb,-2,9);
      legs([[[90,Y+7],[70,Y+28],[52,Y+30],[42,Y+40]],[[98,Y+9],[94,Y+38],[80,Y+60]],[[112,Y+9],[134,Y+34],[136,Y+62],[146,Y+64]]],hex(id==='ocaddis'?'#a5642c':'#9a7c4c'),2.6);thorax(94,18*k,13*k,mix(b,BLACK,.3));face(74,9*k,mix(b,BLACK,.35),'#1d1712');
      wing([[88,Y-12],[120,Y-46*k],[190*k,Y-44*k],[236*k,Y-6],[214*k,Y+10],[140,Y+8]],hex(id==='ocaddis'?'#a3703c':'#b9986a'),.97,{b:-2,n:20,vein:1,fan:.75,mott:id==='ocaddis'?[84,48,22]:[104,78,46]})}}
  return c}

// Trim the empty edges so every pattern fills its frame, and ink its outline so pale wings and dark bodies both stand out
function framed(id,natural,w,h){var K=3,c=paint(id,natural,K),W=c.width,H=c.height,d=c.getContext('2d').getImageData(0,0,W,H).data,x,y,a=W,b=H,e=0,f=0,q;
  for(y=0;y<H;y+=2)for(x=0;x<W;x+=2)if(d[(y*W+x)*4+3]>40){if(x<a)a=x;if(x>e)e=x;if(y<b)b=y;if(y>f)f=y}
  a-=3;b-=3;e+=5;f+=5;var k=Math.min((w-w*.05)/(e-a),(h-w*.05)/(f-b)),o=document.createElement('canvas'),g=o.getContext('2d'),X=(w-(e-a)*k)/2,Z=(h-(f-b)*k)/2,L=w*(natural?.004:.0085);o.width=w;o.height=h;g.imageSmoothingQuality='high';
  function put(dx,dy){g.drawImage(c,a,b,e-a,f-b,X+dx,Z+dy,(e-a)*k,(f-b)*k)}
  if(!natural)MARK[id]={eye:[(X+(42*K-a)*k)/w,(Z+(Y*K-b)*k)/h],bend:[(X+((bend+5)*K-a)*k)/w,(Z+((Y+38)*K-b)*k)/h]};
  var m=document.createElement('canvas'),mg=m.getContext('2d');m.width=w;m.height=h;mg.imageSmoothingQuality='high';mg.drawImage(c,a,b,e-a,f-b,X,Z,(e-a)*k,(f-b)*k);mg.globalCompositeOperation='source-in';mg.fillStyle='#eef3f4';mg.fillRect(0,0,w,h);
  for(q=0;q<16;q++)put(Math.cos(q*.3927)*L,Math.sin(q*.3927)*L);g.globalCompositeOperation='source-in';g.fillStyle='#1d282e';g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';g.drawImage(m,0,0);g.drawImage(m,0,0);put(0,0);c.width=c.height=0;return o}

/* As an <img>. Painted once at twice its size and kept. */
var cache={};
function url(id,natural){var k=id+(natural?'n':'');if(!cache[k]){var c=framed(id,natural,natural?640:400,natural?384:300);cache[k]=c.toDataURL();c.width=c.height=0}return cache[k]}
function fly(id,natural){return'<img class="fly" src="'+url(id,natural)+'" width="160" height="'+(natural?96:120)+'" alt="" draggable="false">'}
// What's on your line: the dry, and the nymph hanging off its hook bend
function rig(dry,nymph,label){var o='<svg class="rig" viewBox="0 0 200 134" role="img" aria-label="'+label+'">',a=url(dry),d=MARK[dry],b,n;
  if(!nymph)return o+'<image href="'+a+'" x="16" y="4" width="168" height="126"/></svg>';
  b=url(nymph);n=MARK[nymph];var x0=2+d.bend[0]*116,y0=d.bend[1]*87,x1=98+n.eye[0]*100,y1=58+n.eye[1]*75;
  return o+'<image href="'+a+'" x="2" y="0" width="116" height="87"/><g class="hang"><path d="M'+x0+' '+y0+'C'+(x0-5)+' '+(y0+24)+' '+(x1-26)+' '+(y1+10)+' '+x1+' '+y1+'" fill="none" stroke="#52666d" stroke-width="1.600" stroke-linecap="round"/><image href="'+b+'" x="98" y="58" width="100" height="75"/></g></svg>'}
root.Art={fly:fly,rig:rig,B:B,paint:paint,framed:framed};
})(this);
