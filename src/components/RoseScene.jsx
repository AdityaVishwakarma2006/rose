
import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import ParticleRose from "./ParticleRose";

function Timeline({ clock, paused, reduced, onPhase }) {
  const lastPhase = useRef(-1);

  useFrame((state, delta) => {
    if (paused || reduced || document.hidden) return;

    const dt = Math.min(delta, 0.05);

    clock.current.elapsed += dt;
    clock.current.phase = Math.min(
      clock.current.elapsed, 24
    );

    const phase = clock.current.phase;

    // Update React only at meaningful milestones.
    const stage =
      phase >= 22 ? 5 :
      phase >= 20 ? 4 :
      phase >= 18 ? 3 :
      phase >= 16 ? 2 :
      phase >= 3 ? 1 : 0;

    if (stage !== lastPhase.current) {
      lastPhase.current = stage;
      onPhase(stage);
    }
  });

  return null;
}

function CameraMotion({ reduced }) {
  const { camera, size } = useThree();

  useFrame((state) => {
    const aspect = size.width / size.height;

    // Fit the entire rose on narrow screens.
    const distance = aspect < 0.85
      ? 8.0 / Math.max(aspect / 0.85, 0.5)
      : 8.0;

    camera.position.z +=
      (distance - camera.position.z) * 0.1;

    const x = reduced ? 0 : state.pointer.x * 0.045;
    const y = reduced ? 0 : state.pointer.y * 0.035;

    camera.position.x += (x - camera.position.x) * 0.025;
    camera.position.y += (y - camera.position.y) * 0.025;

    camera.lookAt(0, -0.08, 0);
  });

  return null;
}

function StarDust({ reduced }) {
  const points = useRef();

  const geometry = useMemo(() => {
    const count = 900;
    const positions = new Float32Array(count * 3);

    let seed = 8127;

    function random() {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (random() - 0.5) * 15;
      positions[i * 3 + 1] = (random() - 0.5) * 10;
      positions[i * 3 + 2] = -2 - random() * 5;
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.BufferAttribute(positions, 3)
    );

    return g;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state) => {
    if (!points.current || reduced) return;

    points.current.rotation.z =
      Math.sin(state.clock.elapsedTime * 0.035) * 0.025;
  });

  return (
    <points ref={points} geometry={geometry}>
      <pointsMaterial
        color="#E8A1C1"
        size={0.012}
        transparent
        opacity={0.45}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

export default function RoseScene({
  clock,
  paused,
  reduced,
  onPhase,
  onReveal,
  quality
}) {
  return (
    <Canvas
      camera={{
        position: [0, 0, 8.0],
        fov: 42,
        near: 0.1,
        far: 100
      }}
      dpr={[1, 1.5]}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance"
      }}
      frameloop={paused ? "demand" : "always"}
      onCreated={({ gl }) => {
        gl.setClearColor("#030103", 0);
      }}
    >
      <Timeline
        clock={clock}
        paused={paused}
        reduced={reduced}
        onPhase={onPhase}
      />

      <CameraMotion reduced={reduced} />

      <StarDust reduced={reduced} />

      <ParticleRose
        count={quality}
        clock={clock}
        reduced={reduced}
        onReveal={onReveal}
      />
    </Canvas>
  );
}
