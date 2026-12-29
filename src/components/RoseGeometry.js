
import * as THREE from "three";

const TAU = Math.PI * 2;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

export function makeRose(count = 180000) {
  let seed = 73421;

  function rand() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const clamp = (x, a = 0, b = 1) =>
    Math.max(a, Math.min(b, x));

  const mix = (a, b, t) => a + (b - a) * t;

  function smooth(a, b, x) {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }

  function color(hex) {
    const c = new THREE.Color(hex);
    return [c.r, c.g, c.b];
  }

  function blend(a, b, t) {
    t = clamp(t);
    return [
      mix(a[0], b[0], t),
      mix(a[1], b[1], t),
      mix(a[2], b[2], t)
    ];
  }

  const C = {
    black: color("#26000E"),
    shadow: color("#59001E"),
    wine: color("#96002F"),
    crimson: color("#D41450"),
    rose: color("#FF367F"),
    pink: color("#FF78AC"),
    rim: color("#FFB4D1"),
    pearl: color("#FFE0ED"),

    greenDark: color("#092B1C"),
    green: color("#23683D"),
    greenLight: color("#64C887"),
    greenRim: color("#B4F4BD")
  };

  const positions = [];
  const colors = [];
  const seeds = [];
  const sizes = [];
  const starts = [];

  const meshPositions = [];
  const meshIndices = [];

  function addParticle(x, y, z, c, size) {
    positions.push(x, y, z);
    colors.push(...c);

    seeds.push(rand(), rand(), rand(), rand());

    sizes.push(size * (0.72 + rand() * 0.55));

    const angle = rand() * TAU;
    const radius = 3.5 + rand() * 5;

    starts.push(
      Math.cos(angle) * radius,
      Math.sin(angle) * radius * 0.7,
      (rand() - 0.5) * 7
    );
  }

  // ==========================================
  // ROSE STRUCTURE
  // ==========================================
  //
  // A tightly rolled central bud surrounded by
  // progressively larger, overlapping petals.
  //
  // Each petal has its own:
  // radius, height, curvature, curl and rotation.
  //
  // Unlike a radial flower, the outer petals
  // form a deep, asymmetric cup.
  // ==========================================

  const layers = [
    {
      n: 4, r: 0.22, h: 1.72,
      curl: 0.04, width: 1.32
    },
    {
      n: 5, r: 0.52, h: 1.70,
      curl: 0.08, width: 1.08
    },
    {
      n: 6, r: 0.84, h: 1.62,
      curl: 0.15, width: 0.93
    },
    {
      n: 7, r: 1.18, h: 1.50,
      curl: 0.25, width: 0.78
    },
    {
      n: 8, r: 1.52, h: 1.38,
      curl: 0.36, width: 0.68
    }
  ];

  const petals = [];

  layers.forEach((layer, k) => {
    for (let j = 0; j < layer.n; j++) {
      petals.push({
        layer: k,

        radius:
          layer.r * (0.94 + rand() * 0.12),

        height:
          layer.h * (0.96 + rand() * 0.08),

        angle:
          j * TAU / layer.n +
          k * GOLDEN +
          (rand() - 0.5) * 0.12,

        width: layer.width,

        curl:
          layer.curl * (0.85 + rand() * 0.3),

        twist:
          0.28 + rand() * 0.25,

        phase: rand() * TAU,

        asym:
          (rand() - 0.5) * 0.12
      });
    }
  });

  // ==========================================
  // FLOWER COORDINATE TRANSFORMATION
  // ==========================================
  //
  // The rose is viewed from slightly above.
  // Its opening faces the viewer.
  //
  // This exposes the spiral while preserving
  // the upright silhouette of a real rose.
  // ==========================================

  const tilt = 0.75;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);

  function transform(x, y, z) {
    return [
      x,

      0.10 + y * ct - z * st,

      y * st + z * ct - 0.25
    ];
  }

  // ==========================================
  // INDIVIDUAL CURVED PETAL
  // ==========================================
  //
  // u: -1 to 1 across the petal.
  // v:  0 to 1 from base to lip.
  //
  // The surface widens from the base, curls
  // outward at the lip and wraps around the bud.
  // ==========================================

  function surface(p, u, v) {
    const outer = p.layer / (layers.length - 1);

    const u2 = u * u;
    const v2 = v * v;
    const v4 = v2 * v2;
    const v8 = v4 * v4;

    const angle =
      p.angle +
      u * p.width * (0.45 + 0.55 * v) +
      p.twist * (1 - v);

    // Rounded, overlapping petal shoulders.
    const shoulder =
      1 - 0.23 * Math.pow(Math.abs(u), 2.2);

    // The petal grows outward from a narrow base.
    let r =
      p.radius *
      (0.10 + 0.90 * Math.pow(v, 1.35)) *
      shoulder;

    // Roll the upper edge outward.
    r += p.curl * 0.65 * v8;

    // Slightly irregular natural petal contours.
    r +=
      p.radius *
      0.025 *
      Math.sin(u * 6 + p.phase) *
      v4;

    r +=
      p.radius *
      0.012 *
      Math.sin(u * 15 + p.phase) *
      v8;

    // The sides wrap inward around the bud.
    r -=
      p.radius *
      0.08 *
      u2 *
      v2;

    // Vertical growth of the petal.
    let h =
      p.height *
      Math.pow(v, 0.78);

    // Outer petals are shorter at the sides.
    h -=
      (0.11 + outer * 0.16) *
      u2 *
      v2;

    // The lip folds backward.
    h -= p.curl * 0.70 * v8;

    // Natural asymmetry.
    h += p.asym * u * v2;

    // Soft undulations along the rim.
    h +=
      0.055 *
      Math.sin(7 * u + p.phase) *
      v8;

    // Subtle veins and surface folds.
    h +=
      0.009 *
      Math.sin(22 * u + 4 * v + p.phase) *
      Math.sin(Math.PI * v);

    const x = r * Math.cos(angle);
    const z = r * Math.sin(angle);

    return transform(x, h, z);
  }

  // ==========================================
  // PETAL SHADING
  // ==========================================
  //
  // Dark interiors and bright edges are essential.
  // Uniformly glowing particles create a cloud.
  // ==========================================

  function petalColor(p, u, v, rim) {
    const lip = smooth(0.82, 1, v);
    const edge = Math.pow(Math.abs(u), 5);

    const fold =
      0.5 +
      0.5 * Math.sin(
        u * 17 + v * 4 + p.phase
      );

    let c = blend(
      C.shadow,
      C.crimson,
      0.24 + v * 0.72
    );

    c = blend(
      c,
      C.rose,
      0.12 + fold * 0.28 * v
    );

    c = blend(
      c,
      C.pink,
      lip * 0.62 + edge * 0.13
    );

    if (rim) {
      c = blend(
        C.pink,
        C.pearl,
        0.15 + rand() * 0.48
      );
    }

    return c;
  }

  // ==========================================
  // REAL OCCLUSION GEOMETRY
  // ==========================================
  //
  // These invisible curved surfaces write depth.
  // They prevent rear petals from shining through
  // the front petals.
  //
  // This is the key difference between a rose
  // and a transparent cloud of pink particles.
  // ==========================================

  const U = 32;
  const V = 24;

  for (const p of petals) {
    const offset = meshPositions.length / 3;

    for (let j = 0; j <= V; j++) {
      for (let i = 0; i <= U; i++) {
        const u = i / U * 2 - 1;
        const v = j / V;

        const point = surface(p, u, v);

        meshPositions.push(...point);
      }
    }

    for (let j = 0; j < V; j++) {
      for (let i = 0; i < U; i++) {
        const a = offset + j * (U + 1) + i;
        const b = a + 1;
        const c = a + U + 1;
        const d = c + 1;

        meshIndices.push(
          a, b, c,
          b, d, c
        );
      }
    }
  }

  // ==========================================
  // PARTICLE DISTRIBUTION
  // ==========================================

  const bloomBudget = Math.floor(count * 0.82);

  const weights = petals.map(
    p => p.radius + 0.08
  );

  const totalWeight = weights.reduce(
    (a, b) => a + b, 0
  );

  petals.forEach((p, index) => {
    const amount = Math.floor(
      bloomBudget * weights[index] / totalWeight
    );

    for (let i = 0; i < amount; i++) {
      let u = rand() * 2 - 1;
      let v = Math.sqrt(rand());

      const type = rand();

      let rim = false;
      let vein = false;

      // Dense, luminous rolled petal edges.
      if (type < 0.30) {
        v = 0.978 + rand() * 0.022;
        rim = true;
      }

      // Curved side boundaries.
      else if (type < 0.39) {
        u =
          (rand() < 0.5 ? -1 : 1) *
          (0.975 + rand() * 0.025);

        rim = true;
      }

      // Fine organic petal striations.
      else if (type < 0.68) {
        const strand = Math.floor(rand() * 11);

        u =
          -0.9 +
          strand * 0.18 +
          0.025 * Math.sin(v * 5 + p.phase);

        u += (rand() - 0.5) * 0.018;

        vein = true;
      }

      const point = surface(p, u, v);

      const c = petalColor(p, u, v, rim);

      addParticle(
        ...point,
        c,
        rim ? 1.55 : vein ? 0.95 : 0.85
      );
    }
  });

  // ==========================================
  // TIGHTLY ROLLED CENTRAL ROSEBUD
  // ==========================================

  const budCount = Math.floor(count * 0.025);

  for (let i = 0; i < budCount; i++) {
    const t = rand();
    const v = rand();

    const angle = t * TAU * 2.8;

    const r =
      0.012 +
      0.14 * t +
      0.015 * v;

    const x = r * Math.cos(angle);
    const z = r * Math.sin(angle);

    const h =
      1.52 +
      0.055 * v -
      0.06 * t;

    const point = transform(x, h, z);

    const c = blend(
      C.crimson,
      C.rim,
      0.25 + v * 0.6
    );

    addParticle(...point, c, 1.1);
  }

  // ==========================================
  // NATURALLY CURVED STEM
  // ==========================================

  function stem(t) {
    return [
      -0.10 -
      0.22 * Math.sin(Math.PI * t) +
      0.12 * t,

      0.08 - 2.65 * t,

      -0.25 -
      0.10 * Math.sin(Math.PI * t)
    ];
  }

  const stemCount = Math.floor(count * 0.055);

  for (let i = 0; i < stemCount; i++) {
    const t = rand();
    const p = stem(t);

    const a = rand() * TAU;
    const r = 0.048 * Math.sqrt(rand());

    const c = blend(
      C.greenDark,
      C.greenLight,
      rand() * 0.85
    );

    addParticle(
      p[0] + r * Math.cos(a),
      p[1],
      p[2] + r * Math.sin(a),
      c,
      1.05
    );
  }

  // ==========================================
  // LEAVES WITH CENTRAL AND BRANCHING VEINS
  // ==========================================

  const leaves = [
    { t: 0.29, dir: -1, len: 0.90, w: 0.27 },
    { t: 0.43, dir:  1, len: 1.12, w: 0.31 },
    { t: 0.62, dir: -1, len: 1.02, w: 0.29 },
    { t: 0.77, dir:  1, len: 0.82, w: 0.24 }
  ];

  function leafSurface(leaf, t, u) {
    const p = stem(leaf.t);

    const shape = Math.pow(
      Math.max(0, Math.sin(Math.PI * t)),
      0.85
    );

    const serration =
      1 + 0.055 * Math.sin(t * 42 * Math.PI);

    const width = leaf.w * shape * serration;

    return [
      p[0] + leaf.dir * leaf.len * t,

      p[1] +
      0.44 * t +
      0.15 * Math.sin(Math.PI * t) +
      u * width,

      p[2] +
      0.17 * shape -
      0.13 * Math.abs(u) * shape
    ];
  }

  const leafCount = Math.floor(
    count * 0.10 / leaves.length
  );

  for (const leaf of leaves) {
    for (let i = 0; i < leafCount; i++) {
      let t = rand();
      let u = rand() * 2 - 1;

      const type = rand();
      let highlight = false;

      if (type < 0.17) {
        u = (rand() - 0.5) * 0.035;
        highlight = true;
      }

      else if (type < 0.42) {
        const branch = Math.floor(rand() * 8);

        u =
          (rand() < 0.5 ? -1 : 1) * rand();

        t = clamp(
          0.08 +
          branch * 0.10 +
          Math.abs(u) * 0.13
        );

        highlight = true;
      }

      else if (type < 0.55) {
        u = rand() < 0.5 ? -1 : 1;
        highlight = true;
      }

      const p = leafSurface(leaf, t, u);

      const c = highlight
        ? blend(C.greenLight, C.greenRim, rand() * 0.6)
        : blend(C.greenDark, C.green, rand());

      addParticle(
        ...p,
        c,
        highlight ? 1.2 : 0.9
      );
    }
  }

  return {
    positions: new Float32Array(positions),
    colors: new Float32Array(colors),
    seeds: new Float32Array(seeds),
    sizes: new Float32Array(sizes),
    starts: new Float32Array(starts),

    // Used by the depth-only petal mesh.
    meshPositions: new Float32Array(meshPositions),
    meshIndices: new Uint32Array(meshIndices)
  };
}

// ==========================================
// BACKGROUND DUST
// ==========================================

export function makeDust(count = 1200) {
  const positions = [];
  const colors = [];
  const sizes = [];

  for (let i = 0; i < count; i++) {
    positions.push(
      (Math.random() - 0.5) * 14,
      (Math.random() - 0.5) * 10,
      -2 - Math.random() * 5
    );

    colors.push(
      0.40 + Math.random() * 0.30,
      0.10 + Math.random() * 0.15,
      0.22 + Math.random() * 0.20
    );

    sizes.push(0.3 + Math.random() * 0.9);
  }

  return {
    positions: new Float32Array(positions),
    colors: new Float32Array(colors),
    sizes: new Float32Array(sizes)
  };
}
