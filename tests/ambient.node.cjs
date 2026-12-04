const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../src/app/components/code-to-experience/ambient.js'),'utf8').replace(/export /g,'');
const {ambientAllowed,createAmbientController}=vm.runInNewContext(source+';({ambientAllowed,createAmbientController})',{setTimeout,clearTimeout});
test('ambient policy excludes hidden, paused, reduced-motion and professional scenes',()=>{
 const state={hidden:false,reduced:false,paused:false,scene:0};
 assert.equal(ambientAllowed(state),true);
 for(const flag of ['hidden','reduced','paused','scrolling','disabled','saveData'])assert.equal(ambientAllowed({...state,[flag]:true}),false);
 for(const scene of [-1,9,10,11,undefined])assert.equal(ambientAllowed({...state,scene}),false);
 assert.equal(ambientAllowed({...state,scene:8}),true);
});
test('ambient controller reacts to background and preferences, and releases every observer',()=>{
 const listeners=new Map(),root={dataset:{ambientScene:'0',motion:'running'}};
 const target={hidden:false,matches:false,addEventListener(k,v){listeners.set(k,v)},removeEventListener(k){listeners.delete(k)}};
 let changed,disconnected=false;
 class Observer{constructor(cb){changed=cb}observe(){}disconnect(){disconnected=true}}
 const controller=createAmbientController(root,{document:target,media:target,MutationObserver:Observer});
 assert.equal(root.dataset.ambientRunning,'true');
 target.hidden=true;listeners.get('visibilitychange')();assert.equal(root.dataset.ambientRunning,'false');
 target.hidden=false;listeners.get('visibilitychange')();assert.equal(root.dataset.ambientRunning,'true');
 root.dataset.motion='paused';changed();assert.equal(root.dataset.ambientRunning,'false');
 root.dataset.motion='running';root.dataset.ambientScene='10';changed();assert.equal(root.dataset.ambientRunning,'false');
 root.dataset.ambientScene='1';target.matches=true;listeners.get('change')();assert.equal(root.dataset.ambientRunning,'false');
 controller.dispose();assert.equal(disconnected,true);assert.equal(listeners.size,0);
 target.matches=false;changed();assert.equal(root.dataset.ambientRunning,'false');
});
test('scrolling stops the settle-gated layers only; the settled state follows pause, visibility and chapter',()=>{
 const listeners=new Map(),root={dataset:{ambientScene:'0',motion:'running'}};
 const target={hidden:false,matches:false,addEventListener(k,v){listeners.set(k,v)},removeEventListener(k){listeners.delete(k)}};
 let changed;
 class Observer{constructor(cb){changed=cb}observe(){}disconnect(){}}
 const controller=createAmbientController(root,{document:target,media:target,MutationObserver:Observer});
 listeners.get('scroll')();
 assert.equal(root.dataset.ambientRunning,'false');assert.equal(root.dataset.ambientSettled,'true');
 root.dataset.motion='paused';changed();assert.equal(root.dataset.ambientSettled,'false');
 root.dataset.motion='running';root.dataset.ambientScene='10';changed();assert.equal(root.dataset.ambientSettled,'false');
 controller.dispose();
});
