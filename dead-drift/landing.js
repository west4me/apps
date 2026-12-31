/* Dead Drift: painting what the landing needs. While you fight a trout, a worker paints its portrait and the view from where you're standing, so both are ready when it comes to the net. */
(function(root){
'use strict';
var P=root.Fish,worker=null,jobs={},n0=0,FILES=['sim','fishart','nature','scene','snap','view'];
function src(name){var s=document.querySelector('script[src^="'+name+'.js"]');return s?s.src:''}
function startWorker(){if(worker!==null)return;worker=false;
  try{if(!root.OffscreenCanvas||!root.Worker||!new OffscreenCanvas(1,1).getContext('2d'))return;
    // these are painted by the processor, off to the side, so a fish hitting never asks the graphics card for a pile of big pictures at once
    var code='var gc=OffscreenCanvas.prototype.getContext;OffscreenCanvas.prototype.getContext=function(t,o){return gc.call(this,t,Object.assign({willReadFrequently:true},o))};self.window=self;self.document={createElement:function(){return new OffscreenCanvas(1,1)}};importScripts.apply(self,'+JSON.stringify(FILES.map(src))+');onmessage=function(e){var a=e.data,b=null;try{b=(a.v?View.paint(a.v):Fish.paint.apply(null,a.a)).transferToImageBitmap()}catch(x){}postMessage({id:a.id,b:b},b?[b]:[])}';
    var w=new Worker(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));w.onmessage=function(e){var j=jobs[e.data.id];if(j){if(e.data.b)j.img=e.data.b;else j.lost=true}delete jobs[e.data.id]};
    w.onerror=function(){worker=false;for(var k in jobs)jobs[k].lost=true;jobs={}};worker=w}catch(e){worker=false}}
function send(j,m,give){startWorker();if(!worker){j.lost=true;return j}var id=++n0;jobs[id]=j;m.id=id;try{worker.postMessage(m,give||[])}catch(e){delete jobs[id];j.lost=true}return j}
// lit: finished, with light on it, for the landing. Otherwise it's a plain skin for the jump and the release, which light it themselves
function portrait(f,w,lit){var a=[Math.round(w),f.sp,f.seed,f.morph||'',f.len,!lit];return send({img:null,a:a},{a:a})}
// p: from View.plan. A job's img is filled in when it's done; lost means it never will be, and whoever needs it has to paint it
function view(p){return send({img:null,p:p},{v:p})}
root.Landing={portrait:portrait,view:view};
})(this);
