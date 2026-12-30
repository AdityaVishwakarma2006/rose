
import React, {
  useState,
  useEffect,
  useRef,
  useCallback
} from "react";

import RoseScene from "./components/RoseScene";
import "./App.css";

const STANZAS = [
  [
    "In scattered sparks, beneath the night,",
    "I built for you a rose of light.",
    "Each little star, each glowing hue,",
    "Was born from thoughts of only you."
  ],
  [
    "Your smile, Annu, my sweetest song,",
    "Has made my lonely nights less long.",
    "And in your eyes, so warm and true,",
    "I found a world I never knew."
  ],
  [
    "I do not ask for skies so blue,",
    "Just quiet moments spent with you.",
    "To hold your hand, to share my days,",
    "To love you in a thousand ways."
  ],
  [
    "So here I stand, my heart in view,",
    "With all my love, I ask of you.",
    "Will you be mine, my one, my muse,",
    "The special soul I'd always choose?"
  ]
];

const OPENING = "For the girl who became my entire world.";

function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  useEffect(() => {
    const media = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const update = () => setReduced(media.matches);
    media.addEventListener("change", update);

    return () => media.removeEventListener("change", update);
  }, []);

  return reduced;
}

function Stanza({ index, visible }) {
  return (
    <div className={`stanza ${visible ? "is-visible" : ""}`}>
      {STANZAS[index].map((line, i) => (
        <span key={i}>{line}</span>
      ))}
    </div>
  );
}

function Icon({ name }) {
  const paths = {
    replay: (
      <>
        <path d="M3 12a9 9 0 1 0 3-6.7" />
        <path d="M3 4v6h6" />
      </>
    ),
    fullscreen: (
      <>
        <path d="M8 3H3v5M16 3h5v5" />
        <path d="M3 16v5h5M21 16v5h-5" />
      </>
    ),
    text: (
      <>
        <path d="M4 6h16M12 6v13M8 19h8" />
      </>
    ),
    music: (
      <>
        <path d="M9 18V5l11-2v13" />
        <ellipse cx="6" cy="18" rx="3" ry="2" />
        <ellipse cx="17" cy="16" rx="3" ry="2" />
      </>
    ),
    pause: (
      <>
        <path d="M8 5v14M16 5v14" />
      </>
    ),
    close: (
      <>
        <path d="M5 5l14 14M19 5L5 19" />
      </>
    ),
    heart: (
      <path d="M12 21s-9-5.5-9-12a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6.5-9 12-9 12z" />
    )
  };

  return (
    <svg
      viewBox="0 0 24 24"
      width="19"
      height="19"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function Control({ icon, label, onClick, active = false }) {
  return (
    <button
      type="button"
      className={`control ${active ? "active" : ""}`}
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      <Icon name={icon} />
    </button>
  );
}

export default function App() {
  const reduced = useReducedMotion();

  const clock = useRef({ phase: 0, elapsed: 0 });
  const heroRef = useRef(null);
  const audioRef = useRef(null);
  const dialogRef = useRef(null);

  const [stage, setStage] = useState(reduced ? 5 : 0);
  const [showText, setShowText] = useState(true);
  const [letterOpen, setLetterOpen] = useState(false);
  const [nameReveal, setNameReveal] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [musicError, setMusicError] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  const [cycle, setCycle] = useState(0);

  const mobile = window.innerWidth < 768;
  const quality = mobile ? 65000 : 190000;

  const replay = useCallback(() => {
    clock.current.phase = 0;
    clock.current.elapsed = 0;

    setStage(reduced ? 5 : 0);
    setLetterOpen(false);
    setNameReveal(false);
    setShowText(true);
    setCycle(c => c + 1);

    heroRef.current?.scrollIntoView({
      behavior: reduced ? "instant" : "smooth",
      block: "start"
    });
  }, [reduced]);

  const openLetter = useCallback(() => {
    setLetterOpen(true);
  }, []);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);

    document.addEventListener(
      "visibilitychange", onVisibility
    );

    return () => document.removeEventListener(
      "visibilitychange", onVisibility
    );
  }, []);

  useEffect(() => {
    const onFullscreen = () => {
      setFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener(
      "fullscreenchange", onFullscreen
    );

    return () => document.removeEventListener(
      "fullscreenchange", onFullscreen
    );
  }, []);

  useEffect(() => {
    if (letterOpen && !dialogRef.current?.open) {
      dialogRef.current?.showModal();
    } else if (!letterOpen && dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }, [letterOpen]);

  // Secret keyboard Easter egg: type ANNU.
  useEffect(() => {
    let typed = "";

    function onKey(event) {
      if (event.target instanceof HTMLElement &&
          ["INPUT", "TEXTAREA"].includes(event.target.tagName)) {
        return;
      }

      if (event.key === "Escape") {
        setNameReveal(false);
        setLetterOpen(false);
      }

      if (event.key.length !== 1) return;

      typed = (typed + event.key.toUpperCase()).slice(-4);

      if (typed === "ANNU") {
        setNameReveal(true);
        typed = "";
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!nameReveal) return;

    const timer = setTimeout(() => setNameReveal(false), 4500);
    return () => clearTimeout(timer);
  }, [nameReveal]);

  async function toggleMusic() {
    const audio = audioRef.current;
    if (!audio) return;

    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }

    try {
      await audio.play();
      setPlaying(true);
      setMusicError(false);
    } catch {
      setMusicError(true);
      setPlaying(false);
    }
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (heroRef.current?.requestFullscreen) {
        await heroRef.current.requestFullscreen();
      } else {
        setMusicError(false);
      }
    } catch {
      // Fullscreen may be restricted by the browser.
    }
  }

  return (
    <main>
      <audio
        ref={audioRef}
        src="/music/piano.mp3"
        loop
        preload="none"
        onEnded={() => setPlaying(false)}
      />

      <section
        ref={heroRef}
        className={`hero ${!showText ? "text-hidden" : ""}`}
        aria-label="A rose for Annu"
      >
        <div className="atmosphere" aria-hidden="true" />

        <div className="hero-brand">
          <span className="brand-star">✧</span>
          THE ART OF BECOMING
          <span className="brand-star">✧</span>
        </div>

        <div className={`opening ${stage === 0 ? "opening-on" : ""}`}>
          <span className="opening-small">A DEDICATION</span>
          <p>{OPENING}</p>
        </div>

        <div className={`moon ${stage >= 1 ? "moon-on" : ""}`}
          aria-hidden="true" />

        <div className="rose-canvas">
          <RoseScene
            key={cycle}
            clock={clock}
            paused={hidden || letterOpen}
            reduced={reduced}
            onPhase={setStage}
            onReveal={openLetter}
            quality={quality}
          />
        </div>

        <div className={`poem-layout ${stage >= 2 ? "poem-on" : ""}`}>
          <div className="poem-column left">
            <Stanza index={0} visible={stage >= 2} />
            <Stanza index={1} visible={stage >= 3} />
          </div>

          <div className="poem-column right">
            <Stanza index={2} visible={stage >= 4} />
            <Stanza index={3} visible={stage >= 5} />

            <div className={`signature ${stage >= 5 ? "signature-on" : ""}`}>
              Forever yours,<br />
              <strong>Adu ♡</strong>
            </div>
          </div>
        </div>

        <div className={`rose-caption ${stage >= 2 ? "caption-on" : ""}`}>
          <h1>A rose, made of light.</h1>
          <p>A thousand little moments. One beautiful becoming.</p>
        </div>

        {stage >= 5 && showText && (
          <button
            className="secret-hint"
            type="button"
            onClick={openLetter}
          >
            <span>✧</span> A secret within the rose
          </button>
        )}

        <div className="controls" aria-label="Animation controls">
          <Control
            icon="replay"
            label="Replay animation"
            onClick={replay}
          />

          <Control
            icon="fullscreen"
            label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
            onClick={toggleFullscreen}
            active={fullscreen}
          />

          <Control
            icon="text"
            label={showText ? "Hide text" : "Show text"}
            onClick={() => setShowText(v => !v)}
            active={!showText}
          />

          <Control
            icon={playing ? "pause" : "music"}
            label={playing ? "Pause piano" : "Play piano"}
            onClick={toggleMusic}
            active={playing}
          />
        </div>

        {musicError && (
          <p className="music-notice" role="status">
            Add your piano recording to public/music/piano.mp3
          </p>
        )}

        <div className="scroll-cue" aria-hidden="true">
          <span>↓</span>
        </div>

        {nameReveal && (
          <div className="name-reveal" aria-live="polite">
            <span>✧</span>
            ANNU
            <span>✧</span>
          </div>
        )}
      </section>

      <section className="closing">
        <div className="closing-star">✧</div>

        <p className="eyebrow">THE FINAL CONFESSION</p>

        <h2>Will you be my forever, Annu?</h2>

        <p className="closing-copy">
          My favourite person, my partner in every adventure,
          and the most beautiful part of my world.
        </p>

        <div className="closing-line" />

        <p className="closing-signature">
          With all my love,<br />
          <span>Adu ♡</span>
        </p>

        <button className="letter-button" onClick={openLetter}>
          <Icon name="heart" />
          Open my letter
        </button>

        <button className="replay-link" onClick={replay}>
          <Icon name="replay" />
          Bloom again
        </button>
      </section>

      <footer className="footer">
        <span>© 2026 — A ROSE MADE OF LIGHT</span>
        <span>AN INTERACTIVE PARTICLE STUDY</span>
      </footer>

      <dialog
        ref={dialogRef}
        className="love-letter"
        onClose={() => setLetterOpen(false)}
        onClick={event => {
          if (event.target === event.currentTarget) {
            setLetterOpen(false);
          }
        }}
      >
        <button
          className="letter-close"
          aria-label="Close letter"
          onClick={() => setLetterOpen(false)}
        >
          <Icon name="close" />
        </button>

        <div className="letter-inner">
          <div className="letter-ornament">✧ ♡ ✧</div>

          <p className="eyebrow">A LETTER FOR YOU</p>

          <h2>My dearest Annu,</h2>

          <p>
            If I could gather every little light in the universe
            and give it a shape, I would make you a rose.
            Not because it could ever be as beautiful as you,
            but because some feelings deserve to become something
            we can see.
          </p>

          <p>
            You are the person I want beside me in every adventure,
            every quiet moment, and every chapter that is yet
            to be written.
          </p>

          <p>
            And if you ever wonder how special you are to me,
            remember that among all the stars, all the stories,
            and all the possibilities in this world,
            my heart would still choose you.
          </p>

          <p>
            So, my beautiful Annu, will you be my special one?
          </p>

          <div className="letter-signature">
            Forever yours,<br />
            Adu ♡
          </div>
        </div>
      </dialog>
    </main>
  );
}
