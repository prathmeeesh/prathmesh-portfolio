const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/app/components/code-to-experience/quality.js'),'utf8').replace(/export /g,'');
const {measuredQuality,probeQuality}=vm.runInNewContext(source+';({measuredQuality,probeQuality})');
test('automatic cap stays light for insufficient or delayed samples',()=>{
 assert.equal(measuredQuality([]),'low');assert.equal(measuredQuality(Array(60).fill(16.7)),'auto');assert.equal(measuredQuality([...Array(54).fill(16.7),...Array(6).fill(40)]),'low');
});
test('quality sampling is bounded and removes its visibility subscription on disposal',()=>{
 const callbacks=new Map(),listeners=new Map();let id=0,reports=0,result;
 const env={document:{hidden:false,addEventListener:(n,f)=>listeners.set(n,f),removeEventListener:n=>listeners.delete(n)},requestAnimationFrame:f=>(callbacks.set(++id,f),id),cancelAnimationFrame:i=>callbacks.delete(i)};
 const dispose=probeQuality(value=>{reports++;result=value},env);
 for(let i=1;i<=65;i++){const entry=callbacks.entries().next().value;if(!entry)break;callbacks.delete(entry[0]);entry[1](i*16.7)}
 assert.equal(reports,1);assert.equal(result,'auto');assert.equal(callbacks.size,0);dispose();assert.equal(listeners.size,0);
});
