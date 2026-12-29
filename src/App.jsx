import React,{useState,useEffect,useRef} from 'react';
import RosePoem from './components/RosePoem';
import ParticleRose from './components/ParticleRose';
import {useAnimationTimeline,useQuality,useReducedMotion} from './useAnimationTimeline';
import './styles/global.css';

function Icon({name}){
 const paths={replay:'M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5',full:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5',eye:'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',pause:'M8 5v14m8-14v14',play:'M8 5l11 7-11 7Z'};
 return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}
export default function App(){
 const reduced=useReducedMotion(), quality=useQuality(), timeline=useAnimationTimeline(reduced);
 const [showText,setShowText]=useState(true),[full,setFull]=useState(false),[error,setError]=useState('');
 const hero=useRef(null);
 useEffect(()=>{const change=()=>setFull(Boolean(document.fullscreenElement));document.addEventListener('fullscreenchange',change);return()=>document.removeEventListener('fullscreenchange',change);},[]);
 const fullscreen=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(hero.current?.requestFullscreen)await hero.current.requestFullscreen();else setError('Fullscreen is not supported on this browser.');}catch{setError('Fullscreen is unavailable in this browser.');}};
 const replay=()=>{hero.current?.scrollIntoView({behavior:reduced?'instant':'smooth'});timeline.replay();};
 return <>
  <main>
   <section className="hero" ref={hero} aria-label="Interactive particle rose">
    <div className="atmosphere" aria-hidden="true"/>
    <div className="canvas" aria-hidden="true"><ParticleRose timeline={timeline.current} quality={quality} reduced={reduced} active={timeline.visible&&!timeline.paused}/></div>
    <header className="brand"><span className="brand-mark">✧</span> THE ART OF BECOMING</header>
    <div className={'hero-copy '+(showText&&timeline.formed?'shown':'')} aria-hidden={!(showText&&timeline.formed)}>
      
<h1>For Annu, my moonlight.</h1>

<p>
  A thousand scattered stars,
  gathered into one eternal rose.
</p>

    </div>
  <RosePoem visible={showText && timeline.phase >= 16}/>
    <div className="controls" aria-label="Animation controls">
      <button onClick={replay} title="Replay animation" aria-label="Replay animation"><Icon name="replay"/></button>
      {!reduced&&<button onClick={()=>timeline.setPaused(!timeline.paused)} title={timeline.paused?'Play':'Pause'} aria-label={timeline.paused?'Play animation':'Pause animation'}><Icon name={timeline.paused?'play':'pause'}/></button>}
      <button onClick={()=>setShowText(!showText)} title={showText?'Hide text':'Show text'} aria-label={showText?'Hide text':'Show text'} aria-pressed={!showText}><Icon name="eye"/></button>
      <button onClick={fullscreen} title={full?'Exit fullscreen':'Fullscreen'} aria-label={full?'Exit fullscreen':'Fullscreen'}><Icon name="full"/></button>
    </div>
    {error&&<p className="notice" role="status">{error}</p>}
   </section>
   <section className="closing">
    <div className="eyebrow">A PARTICLE STUDY</div>
    
<h2>
  Even in the darkest night,
  you remain my most beautiful light.
</h2>

<p>
  Every particle finds its way back to you.
  Just as every beautiful thought
  still finds its way back to you.
</p>

    <button className="replay" onClick={replay}><Icon name="replay"/> Replay the bloom</button>
   </section>
  </main>
  <footer><span>© 2026 — A ROSE MADE OF LIGHT</span><span>AN INTERACTIVE PARTICLE STUDY</span></footer>
 </>;
}
