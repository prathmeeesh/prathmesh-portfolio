"use client";
/* eslint-disable @next/next/no-img-element -- Local object URLs are intentionally never sent to an image optimisation server. */
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { quadToMatrix3d } from '../journeyPath';
const ModelEnvironment=dynamic(()=>import('./ModelEnvironment'),{ssr:false});

// Used only by the laboratory until a replacement is approved. No scroll or history ownership.
export default function SceneEnvironment({scene,variant='desktop',running=false,reduced=false,saveData=false,visible=true,intensity=.4,light=1,quality='balanced',distance=5,yaw=0}) {
  const frame=useRef(null),[size,setSize]=useState({w:0,h:0});
  useEffect(()=>{
    const observer=new ResizeObserver(([entry])=>setSize({w:entry.contentRect.width,h:entry.contentRect.height}));
    observer.observe(frame.current);return()=>observer.disconnect();
  },[]);
  const asset=scene.variants[variant]||scene.variants.desktop;
  const motion=running&&!reduced&&!saveData&&visible;
  const overlay=scene.layer;
  const quad=scene.anchors?.screen?.map(([x,y])=>[x*size.w,y*size.h]);
  // The overlay box is the live editor's own base (820 × 528.925 px), so a screen layer exported for the site maps 1:1.
  const layerStyle=quad ? {width:820,height:528.925,transformOrigin:'0 0',transform:quadToMatrix3d(820,528.925,quad)} : {inset:0};
  return <div className="environment-frame" ref={frame} data-testid="scene-environment" data-representation={scene.representation} data-running={String(motion)} style={{aspectRatio:`${asset.width}/${asset.height}`,background:'#080808'}}>
    <img className="environment-poster" src={scene.poster} alt={scene.accessibility.description} />
    {['video','hybrid'].includes(scene.representation)&&asset.video&&!reduced&&!saveData&&visible&&<VideoLayer src={asset.video} running={motion} />}
    {['layers','overlay'].includes(scene.representation)&&(overlay||asset.video)&&<div className="environment-overlay" style={{...layerStyle,opacity:intensity}}>{overlay&&<img src={overlay} alt="" />}{asset.video&&!reduced&&!saveData&&visible&&<VideoLayer src={asset.video} running={motion}/>}<span className="environment-layer-light" style={{animationPlayState:motion?'running':'paused',opacity:intensity*.2}} /></div>}
    {['model','hybrid'].includes(scene.representation)&&asset.model&&!reduced&&!saveData&&visible&&<ModelEnvironment src={asset.model} running={motion} quality={quality} light={light} distance={distance} yaw={yaw} />}
    <div className="environment-exposure" style={{opacity:Math.abs(light-1)*.12,background:light<1?'#000':'#fff'}} />
  </div>;
}

export function VideoLayer({src,running}) {
  const ref=useRef(null),[playing,setPlaying]=useState(false);
  // The effect owns the source, not JSX. In development React Strict Mode replays effects (setup → cleanup →
  // setup) without re-rendering: with `src` as a JSX attribute the cleanup removed it and nothing restored it,
  // so every laboratory video stayed empty (readyState 0). Setup now (re)attaches the source and cleanup
  // releases the decoder, on replacement as well as on unmount. Declared before the playback effect so play()
  // always sees the current source.
  useEffect(()=>{
    const video=ref.current;
    video.src=src;
    return()=>{video.pause();video.removeAttribute('src');video.load()};
  },[src]);
  useEffect(()=>{
    const video=ref.current;let disposed=false;
    if(running)video.play().catch(()=>{if(!disposed)setPlaying(false)});else video.pause();
    return()=>{disposed=true;video.pause()};
  },[running,src]);
  return <video ref={ref} muted playsInline loop preload="metadata" aria-hidden="true" className="environment-video" data-playing={String(playing)} style={{opacity:playing?1:0}} onPlaying={()=>setPlaying(true)} onEmptied={()=>setPlaying(false)} onError={()=>setPlaying(false)} />;
}
