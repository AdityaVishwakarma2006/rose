# A Rose Made of Light

A procedural, real-time particle art installation. No image, video, texture or model is used to construct the rose. The reference video is not bundled.

## Run locally

Install Node.js 20.19+ or 22.12+ and npm. From this directory:

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. For a production build:

```sh
npm run build
npm run preview
```

Deploy the `dist` directory to a static host, or use Vercel with Vite preset, build command `npm run build`, output directory `dist`.

## Experience

The 24-second loop starts with drifting sparks, gathers them into layered petals, a curved stem and three leaves, then holds the bloom before fading into the next cycle. Controls replay, pause, toggle the text and enter fullscreen. The closing section also offers replay. Fullscreen requires browser support and a user gesture. Reduced-motion preference displays the completed rose without animation. The page pauses its timeline when hidden. WebGL support is required. Fonts use Google Fonts when available, with local serif and sans-serif fallbacks.

## Implementation

- `src/components/RoseGeometry.js`: deterministic parametric petal, stem and leaf sampling; no external assets.
- `src/components/ParticleSystem.jsx`: GPU point rendering, sparse local filaments and ambient dust.
- `src/shaders/`: curved convergence, twinkle, point halos and staggered timing.
- `src/components/ParticleRose.jsx`: responsive perspective camera and R3F canvas.
- `src/useAnimationTimeline.js`: GSAP timeline, visibility, quality and motion preferences.
- `src/App.jsx`, `src/styles/`: accessible controls, editorial layout and responsive styling.

Desktop uses up to 52,000 particles; mobile and lower-core devices use fewer. Point halos use additive shader blending rather than a separate full-screen bloom pass. The visual is an original procedural interpretation, not a frame-for-frame copy. Browser performance varies by GPU.
