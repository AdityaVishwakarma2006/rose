
import React, {
  useMemo,
  useRef,
  useEffect
} from "react";

import {
  useFrame,
  useThree
} from "@react-three/fiber";

import * as THREE from "three";

import {
  makeRose,
  makeDust
} from "./RoseGeometry";

import vertexShader from "../shaders/particleVertex.glsl?raw";
import fragmentShader from "../shaders/particleFragment.glsl?raw";

export function ParticleSystem({
  count = 180000,
  timeline,
  reduced
}) {
  const materialRef = useRef();
  const depthRef = useRef();

  const { gl } = useThree();

  const data = useMemo(
    () => makeRose(count),
    [count]
  );

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uPhase: { value: 0 },
    uPixelRatio: { value: 1 }
  }), []);

  // ======================================
  // PARTICLE GEOMETRY
  // ======================================

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();

    g.setAttribute(
      "position",
      new THREE.BufferAttribute(data.positions, 3)
    );

    g.setAttribute(
      "aColor",
      new THREE.BufferAttribute(data.colors, 3)
    );

    g.setAttribute(
      "aStart",
      new THREE.BufferAttribute(data.starts, 3)
    );

    g.setAttribute(
      "aSeed",
      new THREE.BufferAttribute(data.seeds, 4)
    );

    g.setAttribute(
      "aSize",
      new THREE.BufferAttribute(data.sizes, 1)
    );

    return g;
  }, [data]);

  // ======================================
  // INVISIBLE PETAL DEPTH MESH
  // ======================================

  const depthGeometry = useMemo(() => {
    const g = new THREE.BufferGeometry();

    g.setAttribute(
      "position",
      new THREE.BufferAttribute(
        data.meshPositions,
        3
      )
    );

    g.setIndex(
      new THREE.BufferAttribute(
        data.meshIndices,
        1
      )
    );

    return g;
  }, [data]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      depthGeometry.dispose();
    };
  }, [geometry, depthGeometry]);

  // ======================================
  // ANIMATION
  // ======================================

  useFrame(() => {
    if (!materialRef.current) return;

    const phase = reduced
      ? 17
      : timeline.current.phase;

    const elapsed = reduced
      ? 0
      : timeline.current.elapsed;

    uniforms.uPhase.value = phase;
    uniforms.uTime.value = elapsed;

    uniforms.uPixelRatio.value =
      gl.getPixelRatio();

    // Depth occlusion is enabled only when
    // the particles have reached their petals.
    //
    // During formation, all particles
    // remain visible in free space.

    if (depthRef.current) {
      depthRef.current.visible = phase >= 15.5;
    }
  });

  return (
    <>
      {/* Invisible depth-writing petals */}

      <mesh
        ref={depthRef}
        geometry={depthGeometry}
        frustumCulled={false}
        renderOrder={-10}
      >
        <meshBasicMaterial
          colorWrite={false}
          depthWrite={true}
          depthTest={true}
          side={THREE.DoubleSide}
          polygonOffset
          polygonOffsetFactor={2}
          polygonOffsetUnits={2}
        />
      </mesh>

      {/* Glowing rose particles */}

      <points
        geometry={geometry}
        frustumCulled={false}
        renderOrder={1}
      >
        <shaderMaterial
          ref={materialRef}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          depthTest={true}
          blending={THREE.NormalBlending}
        />
      </points>
    </>
  );
}

// ========================================
// BACKGROUND DUST
// ========================================

const dustVertex = `
attribute vec3 aColor;
attribute float aSize;

uniform float uTime;
uniform float uRatio;

varying vec3 vColor;
varying float vAlpha;

void main() {
  vec3 p = position;

  p.x += .12 * sin(
    uTime * .15 + position.y
  );

  p.y += .10 * cos(
    uTime * .18 + position.x
  );

  vec4 mv = modelViewMatrix * vec4(p, 1.0);

  gl_Position = projectionMatrix * mv;

  gl_PointSize = clamp(
    aSize * uRatio,
    1.0,
    4.0
  );

  vColor = aColor;

  vAlpha = .12 + .08 * sin(
    position.x * 4.0 + uTime * .4
  );
}
`;

export function Dust({
  timeline,
  count = 1200,
  reduced
}) {
  const { gl } = useThree();

  const geometry = useMemo(() => {
    const d = makeDust(count);

    const g = new THREE.BufferGeometry();

    g.setAttribute(
      "position",
      new THREE.BufferAttribute(d.positions, 3)
    );

    g.setAttribute(
      "aColor",
      new THREE.BufferAttribute(d.colors, 3)
    );

    g.setAttribute(
      "aSize",
      new THREE.BufferAttribute(d.sizes, 1)
    );

    return g;
  }, [count]);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uRatio: { value: 1 }
  }), []);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  useFrame(() => {
    uniforms.uTime.value = reduced
      ? 0
      : timeline.current.elapsed;

    uniforms.uRatio.value =
      gl.getPixelRatio();
  });

  return (
    <points
      geometry={geometry}
      frustumCulled={false}
    >
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={dustVertex}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
