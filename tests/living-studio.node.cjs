const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dir=path.join(__dirname,'../src/app/components/code-to-experience');
const scenes=fs.readFileSync(path.join(dir,'environments/scenes.js'),'utf8').replace(/^import[^\n]+\n/,'').replace(/export /g,'');
const {LIVING_STUDIO}=vm.runInNewContext(scenes+';({LIVING_STUDIO})',{PHOTO_SIZE:{width:1086,height:1448},PHOTO_SCREEN_QUAD:[],CAMERA_FOV:43});
const source=fs.readFileSync(path.join(dir,'livingStudio.js'),'utf8').replace(/^import[^\n]+\n/m,'').replace(/export /g,'');
const {livingWanted,candidates,createLivingStudio}=vm.runInNewContext(source+';({livingWanted,candidates,createLivingStudio})',{LIVING_STUDIO});

function fakeVideo(canPlay=()=> 'probably'){
 const listeners=new Map(),attrs=new Map();
 return {dataset:{},plays:0,pauses:0,loads:0,muted:false,listeners,
  get src(){return attrs.get('src')??''},set src(v){attrs.set('src',v)},
  hasAttribute:k=>attrs.has(k),removeAttribute:k=>attrs.delete(k),load(){this.loads++},
  canPlayType:canPlay,play(){this.plays++;return Promise.resolve()},pause(){this.pauses++},
  addEventListener(k,f){listeners.set(k,f)},removeEventListener(k){listeners.delete(k)},fire(k){listeners.get(k)?.()}};
}
function harness({saveData=false}={}){
 const root={dataset:{ambientRunning:'false',studioLive:'false'}};
 const docListeners=new Map(),mq={matches:false,listeners:new Map(),addEventListener(k,f){this.listeners.set(k,f)},removeEventListener(k){this.listeners.delete(k)}};
 let changed,disconnected=false;
 class Observer{constructor(cb){changed=cb}observe(){}disconnect(){disconnected=true}}
 const environment={document:{hidden:false,addEventListener:(k,f)=>docListeners.set(k,f),removeEventListener:k=>docListeners.delete(k)},
  matchMedia:()=>mq,navigator:{connection:{saveData}},MutationObserver:Observer};
 const full=fakeVideo(),screen=fakeVideo();
 const studio=createLivingStudio(root,{full,screen,environment});
 return {root,full,screen,studio,mq,docListeners,environment,set:(k,v)=>{root.dataset[k]=v;changed()},disconnected:()=>disconnected};
}

test('the living studio plays only when ambient motion is allowed and the studio is on screen',()=>{
 const on={ambientRunning:true,studioLive:true,hidden:false,lowData:false};
 assert.equal(livingWanted(on),true);
 for(const [k,v] of [['ambientRunning',false],['studioLive',false],['hidden',true],['lowData',true]])assert.equal(livingWanted({...on,[k]:v}),false);
 assert.deepEqual([...candidates(LIVING_STUDIO.video.desktop,()=> 'maybe')],[LIVING_STUDIO.video.desktop.webm,LIVING_STUDIO.video.desktop.mp4]);
 assert.deepEqual([...candidates(LIVING_STUDIO.video.desktop,t=>t.startsWith('video/mp4')?'maybe':'')],[LIVING_STUDIO.video.desktop.mp4]);
});

test('sources attach on first need, pause with the director or ambient state, and fall back to the poster',()=>{
 const h=harness();
 assert.equal(h.full.src,'');assert.equal(h.root.dataset.studio,'poster');            // nothing downloads before it is wanted
 assert.equal(h.full.muted,true);
 h.set('ambientRunning','true');assert.equal(h.full.src,'');                         // studio not live yet
 h.set('studioLive','true');assert.equal(h.full.src,LIVING_STUDIO.video.desktop.webm);assert.equal(h.full.plays,1);
 assert.equal(h.root.dataset.studio,'loading');
 h.full.fire('playing');assert.equal(h.full.dataset.ready,'true');assert.equal(h.root.dataset.studio,'playing');
 h.set('studioLive','false');assert.equal(h.root.dataset.studio,'paused');assert.ok(h.full.pauses>0);
 h.set('studioLive','true');assert.equal(h.full.plays,2);assert.equal(h.full.src,LIVING_STUDIO.video.desktop.webm);   // resumes, no reload
 h.set('ambientRunning','false');assert.equal(h.root.dataset.studio,'paused');          // Pause Motion, scrolling or hidden
 h.set('ambientRunning','true');
 h.mq.matches=true;h.mq.listeners.get('change')();assert.equal(h.full.src,LIVING_STUDIO.video.mobile.webm);  // portrait variant
 h.full.fire('error');assert.equal(h.full.src,LIVING_STUDIO.video.mobile.mp4);
 h.full.fire('error');assert.equal(h.full.hasAttribute('src'),false);assert.equal(h.root.dataset.studioMode,'screen');
 assert.equal(h.screen.src,LIVING_STUDIO.screenLayer.webm);
 h.screen.fire('error');h.screen.fire('error');assert.equal(h.root.dataset.studioMode,'poster');assert.equal(h.root.dataset.studio,'poster');
 h.studio.dispose();assert.equal(h.disconnected(),true);assert.equal(h.docListeners.size,0);assert.equal(h.full.listeners.size,0);
});

test('data saver keeps the poster only',()=>{
 const h=harness({saveData:true});h.set('ambientRunning','true');h.set('studioLive','true');
 assert.equal(h.full.src,'');assert.equal(h.root.dataset.studio,'poster');
});

test('on capable devices the studio keeps playing through a scroll, never when motion is paused or off screen',()=>{
 const scrolling={ambientRunning:false,ambientSettled:true,capable:true,studioLive:true,hidden:false,lowData:false};
 assert.equal(livingWanted(scrolling),true);
 for(const [k,v] of [['capable',false],['ambientSettled',false],['studioLive',false],['hidden',true],['lowData',true]])assert.equal(livingWanted({...scrolling,[k]:v}),false);
});
