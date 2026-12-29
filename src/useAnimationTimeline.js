import {useEffect,useRef,useState,useCallback} from 'react';
import {gsap} from 'gsap';
export function useAnimationTimeline(reduced){
 const current=useRef({phase:reduced?17:0,elapsed:0});
 const clock=useRef(null);
 const [phase,setPhase]=useState(reduced?17:0);
 const [formed,setFormed]=useState(reduced);
 const [paused,setPaused]=useState(false);
 const [visible,setVisible]=useState(!document.hidden);
 const last=useRef(false);
 useEffect(()=>{
   const onVisibility=()=>setVisible(!document.hidden);
   document.addEventListener('visibilitychange',onVisibility);
   return ()=>document.removeEventListener('visibilitychange',onVisibility);
 },[]);
 useEffect(()=>{
   if(reduced){current.current.phase=17;current.current.elapsed=0;setPhase(17);setFormed(true);return;}
   const state=current.current;state.phase=0;state.elapsed=0;last.current=false;setPhase(0);setFormed(false);
  const tween=gsap.to(state,{phase:24,duration:24,ease:'none',onUpdate:()=>{
     state.elapsed+=gsap.ticker.deltaRatio(60)/60;
     const nextPhase=Math.floor(state.phase);
     setPhase(old=>old===nextPhase?old:nextPhase);
     const next=state.phase>=12;
     if(next!==last.current){last.current=next;setFormed(next);}
   }});
   clock.current=tween;
   return ()=>{tween.kill();clock.current=null;};
 },[reduced]);
 useEffect(()=>{if(clock.current)clock.current.paused(paused||!visible);},[paused,visible,reduced]);
 const replay=useCallback(()=>{
   if(reduced){setFormed(true);return;}
  current.current.phase=0;current.current.elapsed=0;last.current=false;setPhase(0);setFormed(false);setPaused(false);
   clock.current?.restart();
 },[reduced]);
 return {current,phase,formed,paused,setPaused,visible,replay};
}
export function useQuality(){
 const measure=()=>{const mobile=window.innerWidth<768;return {mobile,count:mobile?65000:220000};};
 const [quality,setQuality]=useState(measure);
 useEffect(()=>{const update=()=>setQuality(old=>{const q=measure();return old.mobile===q.mobile&&old.count===q.count?old:q;});window.addEventListener('resize',update);return()=>window.removeEventListener('resize',update);},[]);
 return quality;
}
export function useReducedMotion(){
 const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 useEffect(()=>{const m=window.matchMedia('(prefers-reduced-motion: reduce)');const update=()=>setReduced(m.matches);m.addEventListener('change',update);return()=>m.removeEventListener('change',update);},[]);
 return reduced;
}
