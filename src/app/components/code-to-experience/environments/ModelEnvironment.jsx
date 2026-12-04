"use client";
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Component, useEffect, useState } from 'react';
import { AnimationMixer, Box3, LoadingManager, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { assertEmbeddedGltf } from './scenes';

function disposeAsset(asset) {
  const disposed=new Set();
  asset?.scene.traverse(node=>{
    for(const material of [node.material].flat().filter(Boolean)) {
      for(const value of Object.values(material))if(value?.isTexture&&!disposed.has(value)){disposed.add(value);value.dispose();value.source?.data?.close?.()}
      if(!disposed.has(material)){disposed.add(material);material.dispose()}
    }
    if(node.geometry&&!disposed.has(node.geometry)){disposed.add(node.geometry);node.geometry.dispose()}
  });
}

function validatePackage(buffer) {
  const view=new DataView(buffer),decoder=new TextDecoder();
  const json=view.byteLength>=20&&view.getUint32(0,true)===0x46546c67
    ? JSON.parse(decoder.decode(new Uint8Array(buffer,20,view.getUint32(12,true))).trim())
    : JSON.parse(decoder.decode(buffer));
  assertEmbeddedGltf(json);
}

function Model({src,running,light,distance,yaw,onFailure}) {
  const [asset,setAsset]=useState(null),{invalidate,camera,gl}=useThree();
  useEffect(()=>{
    let disposed=false,loaded;const abort=new AbortController();
    const manager=new LoadingManager();manager.setURLModifier(url=>{
      if(!/^(blob:|data:)/.test(url))throw new Error('External model resources are blocked.');return url;
    });
    fetch(src,{signal:abort.signal}).then(r=>r.arrayBuffer()).then(buffer=>{
      if(disposed)return;validatePackage(buffer);
      return new GLTFLoader(manager).parseAsync(buffer,'');
    }).then(result=>{
      if(!result)return;if(disposed){disposeAsset(result);return}loaded=result;
      const box=new Box3().setFromObject(result.scene),size=box.getSize(new Vector3()),centre=box.getCenter(new Vector3());
      result.scene.position.sub(centre);const wrapperScale=3/Math.max(size.x,size.y,size.z,.01);
      const mixer=new AnimationMixer(result.scene);for(const clip of result.animations)mixer.clipAction(clip).play();
      setAsset({...result,wrapperScale,mixer});invalidate();
    }).catch(error=>{if(!disposed&&error.name!=='AbortError')onFailure()});
    return()=>{disposed=true;abort.abort();if(loaded)disposeAsset(loaded)};
  },[src,invalidate,onFailure]);
  useEffect(()=>{camera.position.set(Math.sin(yaw)*distance,1.3,Math.cos(yaw)*distance);camera.lookAt(0,0,0);invalidate()},[camera,distance,yaw,light,running,invalidate]);
  useEffect(()=>{const canvas=gl.domElement;canvas.addEventListener('webglcontextlost',onFailure);return()=>canvas.removeEventListener('webglcontextlost',onFailure)},[gl,onFailure]);
  useEffect(()=>()=>{asset?.mixer.stopAllAction();if(asset)asset.mixer.uncacheRoot(asset.scene)},[asset]);
  useFrame(({gl:renderer},delta)=>{
    if(asset)renderer.domElement.dataset.assetReady='true';
    if(running&&asset?.animations.length){asset.mixer.update(Math.min(delta,.05));invalidate()}
  });
  return <><hemisphereLight intensity={light*2}/><directionalLight intensity={light*2.5} position={[3,5,4]}/>{asset&&<group scale={asset.wrapperScale}><primitive object={asset.scene}/></group>}</>;
}
class ModelBoundary extends Component {
  state={failed:false};static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed?<p className="environment-status" role="status">3D unavailable. Static poster retained.</p>:this.props.children}
}
export default function ModelEnvironment(props) {
  const [failed,setFailed]=useState(false);
  const [onFailure]=useState(()=>()=>setFailed(true));
  return failed?<p className="environment-status" role="status">Model unavailable. Use a self-contained GLB/glTF; poster retained.</p>:<ModelBoundary><div className="environment-model"><Canvas frameloop="demand" dpr={props.quality==='balanced'?1:1.5} camera={{fov:43}} gl={{alpha:true,antialias:props.quality!=='balanced'}} fallback={<p role="status">WebGL unavailable. Poster retained.</p>}><Model {...props} onFailure={onFailure}/></Canvas></div></ModelBoundary>;
}
