const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/app/components/code-to-experience/environments/scenes.js'),'utf8').replace(/^import[^\n]+\n/,'').replace(/export /g,'');
const {validateLocalAsset,assertEmbeddedGltf}=vm.runInNewContext(source+';({validateLocalAsset,assertEmbeddedGltf})',{PHOTO_SIZE:{width:1086,height:1448},PHOTO_SCREEN_QUAD:[],CAMERA_FOV:43});
test('creative inputs accept bounded browser exports and reject raw, executable and oversized files',()=>{
 for(const [name,kind] of [['scene.glb','model'],['scene.gltf','model'],['loop.webm','video'],['layer.avif','image']])assert.doesNotThrow(()=>validateLocalAsset({name,size:1024},kind));
 for(const [name,kind,size] of [['studio.blend','model',1024],['image.svg','image',1024],['clip.mp4','video',25*1024*1024],['secret.env','image',12]])assert.throws(()=>validateLocalAsset({name,size},kind));
});
test('3D resources are self-contained and cannot fetch private or external URIs',()=>{
 assert.doesNotThrow(()=>assertEmbeddedGltf({buffers:[{byteLength:12}],images:[{uri:'data:image/png;base64,AA=='}]}));
 for(const uri of ['https://example.com/private.png','file:///private.txt','/api/secrets','textures/image.png','javascript:alert(1)'])assert.throws(()=>assertEmbeddedGltf({images:[{uri}]}));
});
