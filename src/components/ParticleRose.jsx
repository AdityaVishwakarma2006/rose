import React,{useEffect,useRef} from 'react';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {ParticleSystem,Dust} from './ParticleSystem';

function CameraMotion({timeline,reduced}){
 const {camera,size}=useThree();
 const base=useRef(10);
 useEffect(()=>{
   const aspect=size.width/size.height;
   // Fit the complete silhouette in both axes, with extra space for the overlay.
  const halfHeight=Math.max(3.35,2.05/Math.max(aspect,.25));
  base.current=halfHeight/Math.tan(camera.fov*Math.PI/360);
   camera.position.set(0,0,base.current);camera.updateProjectionMatrix();
 },[camera,size.width,size.height]);
 useFrame(()=>{
   const t=reduced?0:timeline.current.elapsed;
   camera.position.set(.14*Math.sin(t*.19),.05*Math.cos(t*.16),base.current+.08*Math.sin(t*.2));
  camera.lookAt(0,-.18,0);
 });
 return null;
}
export default function ParticleRose({timeline,quality,reduced,active}){
 return <Canvas
   frameloop={active&&!reduced?'always':'demand'}
   camera={{position:[0,0,7],fov:42,near:0.1,far:100}}
   dpr={[1,1.5]}
   gl={{antialias:true,alpha:true,powerPreference:'high-performance'}}
 >
   <CameraMotion timeline={timeline} reduced={reduced}/>
   <ParticleSystem count={quality.count} timeline={timeline} reduced={reduced}/>
   <Dust count={quality.mobile?180:420} timeline={timeline} reduced={reduced}/>
 </Canvas>;
}
