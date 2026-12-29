"use client";

import { RoundedBox } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const PARTIES = [
  { id: "patient", color: "#e8735a", angle: Math.PI * 0.15 },
  { id: "clinic", color: "#2fbf84", angle: Math.PI * 0.65 },
  { id: "insurer", color: "#4c8df6", angle: Math.PI * 1.15 },
  { id: "regulator", color: "#9b6fd6", angle: Math.PI * 1.65 },
] as const;

function nodePosition(angle: number): THREE.Vector3 {
  return new THREE.Vector3(Math.cos(angle) * 1.7, Math.sin(angle * 1.4) * 0.18, Math.sin(angle) * 1.7);
}

function RelayScene({
  progress,
  reduced,
  phone,
  dark,
  looping,
}: {
  progress: number;
  reduced: boolean;
  phone: boolean;
  dark: boolean;
  looping: boolean;
}) {
  const baton = useRef<THREE.Mesh>(null);
  const current = useRef(0);
  const cameraGoal = useRef(new THREE.Vector3(0, 1.5, 6.4));
  const { camera } = useThree();
  const segments = phone ? 24 : 64;

  const curve = useMemo(() => {
    const points = PARTIES.map((party) => nodePosition(party.angle));
    return new THREE.CatmullRomCurve3(points, true, "catmullrom", 0.35);
  }, []);

  const tube = useMemo(() => new THREE.TubeGeometry(curve, segments, 0.015, 8, true), [curve, segments]);

  useFrame((state, delta) => {
    const target = looping && !reduced ? (state.clock.elapsedTime * 0.08) % 1 : progress;
    const damp = reduced ? 1 : 1 - Math.exp(-delta * 4);
    current.current += (target - current.current) * damp;
    const point = curve.getPointAt(((current.current % 1) + 1) % 1);
    if (baton.current) {
      baton.current.position.copy(point);
      const next = curve.getPointAt(((current.current + 0.02) % 1 + 1) % 1);
      baton.current.lookAt(next);
    }
    if (!reduced) {
      cameraGoal.current.set(Math.sin(progress * Math.PI) * 0.45, 1.45 + progress * 0.2, 6.4 - progress * 0.3);
      camera.position.lerp(cameraGoal.current, damp);
      camera.lookAt(0, 0, 0);
    }
  });

  return (
    <>
      <color attach="background" args={[dark ? "#0b0c0e" : "#f6f5f2"]} />
      <ambientLight intensity={dark ? 0.35 : 0.7} />
      <directionalLight position={[3, 5, 4]} intensity={dark ? 1.1 : 1.3} castShadow={!phone} />
      <hemisphereLight args={[dark ? "#1b2430" : "#ffffff", dark ? "#0b0c0e" : "#e8e4dc", 0.55]} />
      {PARTIES.map((party) => {
        const position = nodePosition(party.angle);
        return (
          <RoundedBox
            key={party.id}
            args={[0.62, 0.62, 0.62]}
            radius={0.18}
            smoothness={phone ? 2 : 4}
            position={position}
            castShadow={!phone}
          >
            <meshStandardMaterial color={party.color} roughness={0.38} metalness={0.08} />
          </RoundedBox>
        );
      })}
      <mesh geometry={tube}>
        <meshStandardMaterial color={dark ? "#3a3f46" : "#d9d6d0"} roughness={0.8} />
      </mesh>
      <mesh ref={baton}>
        <capsuleGeometry args={[0.11, 0.36, phone ? 3 : 6, phone ? 8 : 12]} />
        <meshStandardMaterial color={dark ? "#ff7a3d" : "#ff5b1f"} emissive={dark ? "#ff7a3d" : "#ff5b1f"} emissiveIntensity={0.55} roughness={0.3} />
      </mesh>
    </>
  );
}

export default function StoryScene({
  progress,
  looping,
}: {
  progress: number;
  looping: boolean;
}) {
  const host = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [phone, setPhone] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phoneMedia = window.matchMedia("(max-width: 767px)");
    const sync = () => {
      setReduced(media.matches);
      setPhone(phoneMedia.matches);
      setDark(document.documentElement.getAttribute("data-theme") === "dark");
    };
    sync();
    media.addEventListener("change", sync);
    phoneMedia.addEventListener("change", sync);
    const themeObserver = new MutationObserver(sync);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const onVis = () => setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    const node = host.current;
    const observer = node
      ? new IntersectionObserver((entries) => setVisible(entries.some((entry) => entry.isIntersecting)), { threshold: 0.05 })
      : null;
    if (node && observer) observer.observe(node);
    return () => {
      media.removeEventListener("change", sync);
      phoneMedia.removeEventListener("change", sync);
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      observer?.disconnect();
    };
  }, []);

  const running = visible && pageVisible && !reduced;

  return (
    <div ref={host} className="story-canvas-host" aria-hidden="true">
      <Canvas
        aria-hidden="true"
        dpr={[1, 2]}
        frameloop={running ? "always" : "demand"}
        camera={{ position: [0, 1.5, 6.4], fov: 42 }}
        gl={{ antialias: !phone, alpha: false }}
        shadows={!phone}
      >
        <RelayScene progress={progress} reduced={reduced} phone={phone} dark={dark} looping={looping && !reduced} />
      </Canvas>
    </div>
  );
}
