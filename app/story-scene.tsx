"use client";

import { Html, RoundedBox } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  NODE_SIZE,
  RELAY_PARTIES,
  loopCurveT,
  nearestNode,
  nodePosition,
  storyCurveT,
} from "../src/ui/relay";

const TRAIL_COUNT = 9;

function StudioEnvironment({ dark }: { dark: boolean }) {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = new THREE.Scene();
    env.add(new THREE.HemisphereLight(dark ? "#9aafc4" : "#ffffff", dark ? "#121418" : "#e4dfd6", 1.1));
    const key = new THREE.DirectionalLight("#ffffff", dark ? 1.6 : 2.1);
    key.position.set(3.5, 5.5, 4);
    env.add(key);
    const fill = new THREE.DirectionalLight(dark ? "#6d7c90" : "#f3efe6", 0.7);
    fill.position.set(-4, 1.5, 2);
    env.add(fill);
    const texture = pmrem.fromScene(env, 0.06).texture;
    scene.environment = texture;
    return () => {
      scene.environment = null;
      texture.dispose();
      pmrem.dispose();
    };
  }, [dark, gl, scene]);

  return null;
}

function RelayScene({
  progress,
  reduced,
  phone,
  dark,
  looping,
  highlight,
}: {
  progress: number;
  reduced: boolean;
  phone: boolean;
  dark: boolean;
  looping: boolean;
  highlight: number;
}) {
  const baton = useRef<THREE.Mesh>(null);
  const trail = useRef<Array<THREE.Mesh | null>>([]);
  const nodes = useRef<Array<THREE.Group | null>>([]);
  const current = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });
  const lookX = phone ? 0 : -1.55;
  const cameraGoal = useRef(new THREE.Vector3(lookX, 0.12, phone ? 10.1 : 11.4));
  const lookGoal = useRef(new THREE.Vector3(lookX, 0, 0));
  const { camera } = useThree();
  const segments = phone ? 28 : 72;
  const accent = dark ? "#ff7a3d" : "#ff5b1f";

  const points = useMemo(
    () => RELAY_PARTIES.map((_, index) => {
      const point = nodePosition(index);
      return new THREE.Vector3(point.x, point.y, point.z);
    }),
    [],
  );

  const curve = useMemo(() => new THREE.CatmullRomCurve3(points, true, "catmullrom", 0.42), [points]);
  const tube = useMemo(() => new THREE.TubeGeometry(curve, segments, phone ? 0.018 : 0.022, 8, true), [curve, phone, segments]);

  useEffect(() => {
    if (reduced || phone) return;
    function onMove(event: PointerEvent) {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [phone, reduced]);

  useFrame((state, delta) => {
    const damp = reduced ? 1 : 1 - Math.exp(-delta * 3.4);
    const target = reduced
      ? highlight / 4
      : looping
        ? loopCurveT(state.clock.elapsedTime)
        : storyCurveT(progress);
    current.current += (target - current.current) * damp;
    const t = ((current.current % 1) + 1) % 1;
    const point = curve.getPointAt(t);
    const next = curve.getPointAt((t + 0.018) % 1);
    if (baton.current) {
      baton.current.position.copy(point);
      baton.current.lookAt(next);
    }
    trail.current.forEach((mesh, index) => {
      if (!mesh) return;
      const back = ((t - (index + 1) * 0.016) % 1 + 1) % 1;
      const trailPoint = curve.getPointAt(back);
      const trailNext = curve.getPointAt((back + 0.018) % 1);
      mesh.position.copy(trailPoint);
      mesh.lookAt(trailNext);
    });

    const active = reduced || !looping ? highlight : nearestNode(t);
    nodes.current.forEach((group, index) => {
      if (!group) return;
      const goal = index === active ? 1.08 : 0.96;
      const nextScale = group.scale.x + (goal - group.scale.x) * damp;
      group.scale.setScalar(nextScale);
    });

    if (!reduced) {
      const drift = looping ? state.clock.elapsedTime : progress * 4;
      cameraGoal.current.set(
        lookX + Math.sin(drift * 0.18) * 0.16 + pointer.current.x * 0.2,
        0.1 + Math.cos(drift * 0.14) * 0.07 - pointer.current.y * 0.1,
        (phone ? 10.1 : 11.4) - (looping ? 0 : progress * 0.18),
      );
      camera.position.lerp(cameraGoal.current, damp);
      lookGoal.current.set(lookX + pointer.current.x * 0.05, pointer.current.y * -0.03, 0);
      camera.lookAt(lookGoal.current);
    } else {
      camera.position.set(lookX, 0.1, phone ? 10.1 : 11.4);
      camera.lookAt(lookX, 0, 0);
    }
  });

  return (
    <>
      <StudioEnvironment dark={dark} />
      <ambientLight intensity={dark ? 0.28 : 0.55} />
      <directionalLight position={[4, 6, 5]} intensity={dark ? 1.15 : 1.35} castShadow={!phone} />
      <hemisphereLight args={[dark ? "#243044" : "#ffffff", dark ? "#0b0c0e" : "#e7e1d6", 0.5]} />
      {!phone
        ? RELAY_PARTIES.map((party, index) => {
            const point = nodePosition(index);
            return (
              <mesh key={`${party.id}-glow`} rotation={[-Math.PI / 2, 0, 0]} position={[point.x, -2.15, point.z]}>
                <circleGeometry args={[0.72, 24]} />
                <meshBasicMaterial color={party.color} transparent opacity={dark ? 0.16 : 0.12} />
              </mesh>
            );
          })
        : null}
      {RELAY_PARTIES.map((party, index) => {
        const point = nodePosition(index);
        return (
          <group
            key={party.id}
            position={[point.x, point.y, point.z]}
            ref={(node) => {
              nodes.current[index] = node;
            }}
          >
            <RoundedBox
              args={[NODE_SIZE, NODE_SIZE, NODE_SIZE]}
              radius={0.34}
              smoothness={phone ? 3 : 6}
              castShadow={!phone}
            >
              <meshPhysicalMaterial
                color={party.color}
                roughness={0.22}
                metalness={0.04}
                clearcoat={0.85}
                clearcoatRoughness={0.18}
                transmission={phone ? 0 : 0.12}
                thickness={0.6}
                envMapIntensity={0.9}
              />
            </RoundedBox>
            <Html center distanceFactor={phone ? 9 : 7.4} position={[0, NODE_SIZE * 0.78, 0]} style={{ pointerEvents: "none" }}>
              <div className={`story-node-label ${dark ? "is-dark" : "is-light"}`}>
                <span className="story-node-dot" style={{ background: party.color }} />
                {party.label}
              </div>
            </Html>
          </group>
        );
      })}
      <mesh geometry={tube}>
        <meshStandardMaterial color={dark ? "#4a515a" : "#cfc9c0"} roughness={0.7} metalness={0.05} />
      </mesh>
      {Array.from({ length: TRAIL_COUNT }, (_, index) => (
        <mesh
          key={`trail-${index}`}
          ref={(node) => {
            trail.current[index] = node;
          }}
        >
          <capsuleGeometry args={[0.09, 0.28, phone ? 3 : 5, phone ? 8 : 12]} />
          <meshStandardMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={0.7}
            transparent
            opacity={0.42 * (1 - index / TRAIL_COUNT)}
            roughness={0.35}
          />
        </mesh>
      ))}
      <mesh ref={baton}>
        <capsuleGeometry args={[0.17, 0.58, phone ? 4 : 8, phone ? 10 : 16]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.15} roughness={0.22} />
      </mesh>
    </>
  );
}

export default function StoryScene({
  progress,
  looping,
  highlight,
  onReady,
}: {
  progress: number;
  looping: boolean;
  highlight: number;
  onReady: () => void;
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
        camera={{ position: [phone ? 0 : -1.55, 0.1, phone ? 10.1 : 11.4], fov: 34 }}
        gl={{ antialias: !phone, alpha: true }}
        shadows={!phone}
        onCreated={() => onReady()}
      >
        <group position={[phone ? 0 : 0.55, phone ? 0 : -0.08, 0]}>
          <RelayScene
            progress={progress}
            reduced={reduced}
            phone={phone}
            dark={dark}
            looping={looping && !reduced}
            highlight={highlight}
          />
        </group>
      </Canvas>
    </div>
  );
}
