
import React, { useMemo, useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const TAU = Math.PI * 2;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

function clamp(x, a = 0, b = 1) {
  return Math.max(a, Math.min(b, x));
}

function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function createRandom(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const vertexShader = `
attribute vec3 aStart;
attribute vec3 aColor;
attribute vec4 aSeed;
attribute float aSize;
attribute float aDelay;

uniform float uTime;
uniform float uPhase;
uniform float uRatio;
uniform float uReduced;

varying vec3 vColor;
varying float vAlpha;

void main() {
  float arrival = smoothstep(
    2.5 + aDelay,
    12.0 + aDelay,
    uPhase
  );

  float appear = smoothstep(
    aSeed.x * 2.0,
    2.8 + aSeed.x * 1.5,
    uPhase
  );

  if (uReduced > 0.5) {
    arrival = 1.0;
    appear = 1.0;
  }

  vec3 p = mix(aStart, position, arrival);

  float arc = sin(arrival * 3.14159265);
  float angle = aSeed.y * 6.2831853 + arrival * 3.8;

  p.xy += vec2(cos(angle), sin(angle))
    * arc * (0.35 + aSeed.z * 1.1);

  float drift = (1.0 - arrival) * 0.05;

  p += vec3(
    sin(uTime * 0.6 + aSeed.x * 30.0),
    cos(uTime * 0.5 + aSeed.y * 20.0),
    sin(uTime * 0.4 + aSeed.z * 17.0)
  ) * drift;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);

  gl_Position = projectionMatrix * mv;

  gl_PointSize = clamp(
    aSize * uRatio * 11.0 / max(1.0, -mv.z),
    1.0,
    10.0 * uRatio
  );

  vColor = aColor;

  vAlpha = appear * (
    0.72 + aSeed.w * 0.28
    + 0.05 * sin(uTime * 1.4 + aSeed.z * 35.0)
  );
}
`;

const fragmentShader = `
varying vec3 vColor;
varying float vAlpha;

void main() {
  float d = length(gl_PointCoord - vec2(0.5));

  if (d > 0.5) discard;

  float core = 1.0 - smoothstep(0.02, 0.25, d);
  float halo = 1.0 - smoothstep(0.08, 0.5, d);

  float alpha = (core * 0.95 + halo * 0.32) * vAlpha;

  gl_FragColor = vec4(vColor, clamp(alpha, 0.0, 1.0));

  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function buildRose(count) {
  const random = createRandom(92417);

  const positions = [];
  const colors = [];
  const starts = [];
  const seeds = [];
  const sizes = [];
  const delays = [];

  const meshPositions = [];
  const meshIndices = [];

  const color = hex => new THREE.Color(hex);

  const palette = {
    dark: color("#42001C"),
    wine: color("#82002F"),
    red: color("#E01A5A"),
    pink: color("#FF438C"),
    light: color("#FF92BD"),
    pearl: color("#FFE0EF"),
    greenDark: color("#103E28"),
    green: color("#28794A"),
    greenLight: color("#79D995"),
    greenRim: color("#C0F4C5")
  };

  const mixed = (a, b, t) =>
    a.clone().lerp(b, clamp(t));

  function addPoint(p, c, size, delay = 0) {
    positions.push(p.x, p.y, p.z);
    colors.push(c.r, c.g, c.b);

    const a = random() * TAU;
    const r = 3.2 + random() * 5.5;

    starts.push(
      Math.cos(a) * r,
      Math.sin(a) * r * 0.7,
      (random() - 0.5) * 5
    );

    seeds.push(
      random(), random(), random(), random()
    );

    sizes.push(size * (0.75 + random() * 0.5));
    delays.push(delay);
  }

  // The flower is built around its own vertical axis.
  // Tilt it towards the viewer to reveal the spiral.
  const tilt = 0.92;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);

  function transform(x, h, z) {
    return new THREE.Vector3(
      x,
      0.02 + h * ct - z * st,
      h * st + z * ct - 0.25
    );
  }

  // Each layer has a different radius, height and curl.
  // The centre is narrow and tightly rolled.
  const layers = [
    { n: 3, r: 0.18, h: 1.78, w: 1.38, curl: 0.035 },
    { n: 4, r: 0.42, h: 1.82, w: 1.16, curl: 0.075 },
    { n: 5, r: 0.70, h: 1.78, w: 1.00, curl: 0.13 },
    { n: 6, r: 1.00, h: 1.74, w: 0.90, curl: 0.22 },
    { n: 7, r: 1.32, h: 1.64, w: 0.82, curl: 0.33 },
    { n: 8, r: 1.58, h: 1.48, w: 0.76, curl: 0.44 }
  ];

  const petals = [];

  layers.forEach((layer, k) => {
    for (let j = 0; j < layer.n; j++) {
      petals.push({
        layer: k,
        r: layer.r * (0.94 + random() * 0.12),
        h: layer.h * (0.96 + random() * 0.08),
        w: layer.w,
        curl: layer.curl * (0.9 + random() * 0.2),
        angle: j * TAU / layer.n + k * GOLDEN
          + (random() - 0.5) * 0.12,
        twist: 0.25 + random() * 0.25,
        phase: random() * TAU,
        asym: (random() - 0.5) * 0.13
      });
    }
  });

  // u: left to right across the petal
  // v: base to upper edge
  function petalSurface(p, u, v) {
    const outer = p.layer / (layers.length - 1);
    const u2 = u * u;
    const v2 = v * v;
    const v4 = v2 * v2;
    const v8 = v4 * v4;

    const angle = p.angle
      + u * p.w * (0.40 + 0.60 * v)
      + p.twist * (1 - v);

    const shoulder = 1 - 0.22 * Math.pow(Math.abs(u), 2.2);

    let r = p.r * (0.08 + 0.92 * Math.pow(v, 1.38))
      * shoulder;

    // Turn the upper lip outward.
    r += p.curl * 0.68 * v8;

    // Irregular, organic petal contours.
    r += p.r * 0.03 * Math.sin(u * 7 + p.phase) * v4;
    r += p.r * 0.015 * Math.sin(u * 17 + p.phase) * v8;
    r -= p.r * 0.065 * u2 * v2;

    let h = p.h * Math.pow(v, 0.78);

    h -= (0.10 + outer * 0.17) * u2 * v2;
    h -= p.curl * 0.76 * v8;
    h += p.asym * u * v2;
    h += 0.05 * Math.sin(8 * u + p.phase) * v8;

    // Tiny folds run from the base towards the rim.
    h += 0.008 * Math.sin(21 * u + 4 * v + p.phase)
      * Math.sin(Math.PI * v);

    return transform(
      r * Math.cos(angle),
      h,
      r * Math.sin(angle)
    );
  }

  // Depth-only petal surfaces prevent the back of the
  // flower from showing through the front.
  const U = 30;
  const V = 22;

  for (const p of petals) {
    const offset = meshPositions.length / 3;

    for (let j = 0; j <= V; j++) {
      for (let i = 0; i <= U; i++) {
        const point = petalSurface(p, i / U * 2 - 1, j / V);

        meshPositions.push(point.x, point.y, point.z);
      }
    }

    for (let j = 0; j < V; j++) {
      for (let i = 0; i < U; i++) {
        const a = offset + j * (U + 1) + i;
        const b = a + 1;
        const c = a + U + 1;
        const d = c + 1;

        meshIndices.push(a, b, c, b, d, c);
      }
    }
  }

  const weights = petals.map(p => p.r + 0.08);
  const total = weights.reduce((a, b) => a + b, 0);
  const bloomBudget = Math.floor(count * 0.81);

  petals.forEach((p, index) => {
    const amount = Math.floor(
      bloomBudget * weights[index] / total
    );

    for (let i = 0; i < amount; i++) {
      let u = random() * 2 - 1;
      let v = Math.sqrt(random());

      const type = random();
      let rim = false;
      let vein = false;

      // Concentrate particles on the rolled petal edges.
      if (type < 0.22) {
        v = 0.974 + random() * 0.026;
        rim = true;
      } else if (type < 0.30) {
        u = (random() < 0.5 ? -1 : 1)
          * (0.97 + random() * 0.03);
        rim = true;
      } else if (type < 0.54) {
        const strand = Math.floor(random() * 12);
        u = -0.9 + strand * 0.164
          + 0.022 * Math.sin(v * 5 + p.phase)
          + (random() - 0.5) * 0.018;
        vein = true;
      }

      const point = petalSurface(p, u, v);

      const lip = smooth(0.78, 1, v);
      const edge = Math.pow(Math.abs(u), 5);

      const fold = 0.5 + 0.5 * Math.sin(
        u * 17 + v * 4 + p.phase
      );

      let c = mixed(
        palette.dark,
        palette.red,
        0.14 + v * 0.68
      );

      c = mixed(c, palette.pink, (0.12 + fold * 0.24) * v);
      c = mixed(c, palette.light, lip * 0.55 + edge * 0.13);

      if (rim) {
        c = mixed(
          palette.light,
          palette.pearl,
          random() * 0.55
        );
      }

      addPoint(
        point,
        c,
        rim ? 1.65 : vein ? 1.02 : 1.05,
        (8 - p.layer) * 0.09
      );
    }
  });

  // A tightly rolled spiral at the heart of the rose.
  for (let i = 0; i < count * 0.025; i++) {
    const t = random();
    const a = t * TAU * 2.8;
    const r = 0.012 + 0.15 * t;

    const point = transform(
      r * Math.cos(a),
      1.62 - 0.07 * t + random() * 0.025,
      r * Math.sin(a)
    );

    addPoint(
      point,
      mixed(palette.red, palette.light, random()),
      1.25,
      0.2
    );
  }

  // Curved stem.
  function stem(t) {
    return new THREE.Vector3(
      -0.06 - 0.20 * Math.sin(Math.PI * t) + 0.12 * t,
      0.06 - 2.52 * t,
      -0.25 - 0.10 * Math.sin(Math.PI * t)
    );
  }

  for (let i = 0; i < count * 0.055; i++) {
    const t = random();
    const p = stem(t);
    const a = random() * TAU;
    const r = 0.045 * Math.sqrt(random());

    p.x += r * Math.cos(a);
    p.z += r * Math.sin(a);

    addPoint(
      p,
      mixed(palette.greenDark, palette.greenLight, random() * 0.85),
      1.0,
      0.7
    );
  }

  // Leaves with a midrib, branching veins and serrated edges.
  const leaves = [
    { t: 0.29, dir: -1, len: 0.92, w: 0.27 },
    { t: 0.42, dir: 1, len: 1.08, w: 0.30 },
    { t: 0.61, dir: -1, len: 1.03, w: 0.29 },
    { t: 0.77, dir: 1, len: 0.83, w: 0.24 }
  ];

  function leafSurface(leaf, t, u) {
    const base = stem(leaf.t);
    const shape = Math.pow(
      Math.max(0, Math.sin(Math.PI * t)), 0.85
    );

    const serration = 1 + 0.045 * Math.sin(t * 48 * Math.PI);
    const width = leaf.w * shape * serration;

    return new THREE.Vector3(
      base.x + leaf.dir * leaf.len * t,
      base.y + 0.46 * t
        + 0.13 * Math.sin(Math.PI * t) + u * width,
      base.z + 0.17 * shape - 0.13 * Math.abs(u) * shape
    );
  }

  for (const leaf of leaves) {
    for (let i = 0; i < count * 0.11 / leaves.length; i++) {
      let t = random();
      let u = random() * 2 - 1;
      let highlight = false;
      const type = random();

      if (type < 0.17) {
        u = (random() - 0.5) * 0.035;
        highlight = true;
      } else if (type < 0.42) {
        const branch = Math.floor(random() * 8);
        u = (random() < 0.5 ? -1 : 1) * random();
        t = clamp(0.08 + branch * 0.1 + Math.abs(u) * 0.13);
        highlight = true;
      } else if (type < 0.55) {
        u = random() < 0.5 ? -1 : 1;
        highlight = true;
      }

      const p = leafSurface(leaf, t, u);

      const c = highlight
        ? mixed(palette.greenLight, palette.greenRim, random() * 0.6)
        : mixed(palette.greenDark, palette.green, random());

      addPoint(p, c, highlight ? 1.25 : 0.9, 0.9);
    }
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute("position",
    new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aColor",
    new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("aStart",
    new THREE.Float32BufferAttribute(starts, 3));
  geometry.setAttribute("aSeed",
    new THREE.Float32BufferAttribute(seeds, 4));
  geometry.setAttribute("aSize",
    new THREE.Float32BufferAttribute(sizes, 1));
  geometry.setAttribute("aDelay",
    new THREE.Float32BufferAttribute(delays, 1));

  const depth = new THREE.BufferGeometry();

  depth.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(meshPositions, 3)
  );

  depth.setIndex(meshIndices);

  return { geometry, depth };
}

export default function ParticleRose({
  count = 180000,
  clock,
  reduced = false,
  onReveal
}) {
  const group = useRef();
  const depthMesh = useRef();
  const material = useRef();

  const data = useMemo(() => buildRose(count), [count]);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uPhase: { value: 0 },
    uRatio: { value: 1 },
    uReduced: { value: 0 }
  }), []);

  useEffect(() => {
    return () => {
      data.geometry.dispose();
      data.depth.dispose();
    };
  }, [data]);

  useFrame((state) => {
    if (!material.current || !group.current) return;

    const phase = reduced ? 17 : clock.current.phase;
    const time = clock.current.elapsed;

    uniforms.uPhase.value = phase;
    uniforms.uTime.value = reduced ? 0 : time;
    uniforms.uRatio.value = state.gl.getPixelRatio();
    uniforms.uReduced.value = reduced ? 1 : 0;

    if (depthMesh.current) {
      depthMesh.current.visible = phase >= 14;
    }

    group.current.position.y = reduced
      ? 0
      : Math.sin(time * 0.55) * 0.018;
  });

  return (
    <group ref={group}>
      <mesh
        ref={depthMesh}
        geometry={data.depth}
        frustumCulled={false}
        renderOrder={-10}
      >
        <meshBasicMaterial
          colorWrite={false}
          depthWrite
          depthTest
          side={THREE.DoubleSide}
          polygonOffset
          polygonOffsetFactor={2}
          polygonOffsetUnits={2}
        />
      </mesh>

      <points
        geometry={data.geometry}
        frustumCulled={false}
        renderOrder={1}
        onClick={(event) => {
          event.stopPropagation();
          if (clock.current.phase >= 15 || reduced) {
            onReveal?.();
          }
        }}
      >
        <shaderMaterial
          ref={material}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          depthTest
          blending={THREE.NormalBlending}
        />
      </points>
    </group>
  );
}
