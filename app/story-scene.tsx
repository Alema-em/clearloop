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

const BATON_FRONT = 0.92;
const TRAIL_SPAN = 0.14;
const TRAIL_AMBER = "#e0a24a";

function partyTone(hex: string, dark: boolean): string {
  const color = new THREE.Color(hex);
  if (dark) color.offsetHSL(0, -0.12, 0.02);
  return `#${color.getHexString()}`;
}

function StudioEnvironment({ dark }: { dark: boolean }) {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = new THREE.Scene();
    env.add(new THREE.HemisphereLight(dark ? "#9aafc4" : "#ffffff", dark ? "#121418" : "#e4dfd6", 1.1));
    const key = new THREE.DirectionalLight("#ffffff", dark ? 1.35 : 1.7);
    key.position.set(3.5, 5.5, 4);
    env.add(key);
    const fill = new THREE.DirectionalLight(dark ? "#6d7c90" : "#f3efe6", 0.55);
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

function BatonTrail({
  curve,
  tRef,
  phone,
}: {
  curve: THREE.CatmullRomCurve3;
  tRef: { current: number };
  phone: boolean;
}) {
  const mesh = useRef<THREE.Mesh>(null);
  const samples = phone ? 16 : 28;
  const radial = phone ? 5 : 7;
  const scratch = useMemo(
    () => ({
      points: Array.from({ length: samples }, () => new THREE.Vector3()),
      curve: null as THREE.CatmullRomCurve3 | null,
    }),
    [samples],
  );
  const geometry = useMemo(() => new THREE.BufferGeometry(), []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        side: THREE.DoubleSide,
        uniforms: { uColor: { value: new THREE.Color(TRAIL_AMBER) } },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          varying vec2 vUv;
          void main() {
            float fade = pow(max(1.0 - vUv.x, 0.0), 1.85);
            gl_FragColor = vec4(uColor, fade * 0.55);
          }
        `,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(() => {
    const t = ((tRef.current % 1) + 1) % 1;
    for (let index = 0; index < samples; index += 1) {
      const along = index / (samples - 1);
      const back = ((t - along * TRAIL_SPAN) % 1 + 1) % 1;
      const point = curve.getPointAt(back);
      point.z += BATON_FRONT;
      scratch.points[index].copy(point);
    }
    scratch.curve = new THREE.CatmullRomCurve3(scratch.points, false, "catmullrom", 0.2);
    const next = new THREE.TubeGeometry(scratch.curve, samples - 1, phone ? 0.055 : 0.07, radial, false);
    geometry.copy(next);
    next.dispose();
    if (mesh.current) mesh.current.geometry = geometry;
  });

  return <mesh ref={mesh} geometry={geometry} material={material} renderOrder={3} frustumCulled={false} />;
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
  const baton = useRef<THREE.Group>(null);
  const batonLight = useRef<THREE.PointLight>(null);
  const nodes = useRef<Array<THREE.Group | null>>([]);
  const current = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });
  const lookX = phone ? 0 : -1.55;
  const cameraGoal = useRef(new THREE.Vector3(lookX, 0.12, phone ? 10.1 : 11.4));
  const lookGoal = useRef(new THREE.Vector3(lookX, 0, 0));
  const { camera } = useThree();
  const segments = phone ? 24 : 64;
  const accent = dark ? "#ff7a3d" : "#ff5b1f";
  const nodeSize = phone ? NODE_SIZE * 1.12 : NODE_SIZE;
  const radius = nodeSize * 0.3;

  const points = useMemo(
    () => RELAY_PARTIES.map((_, index) => {
      const point = nodePosition(index);
      return new THREE.Vector3(point.x, point.y, point.z);
    }),
    [],
  );

  const curve = useMemo(() => new THREE.CatmullRomCurve3(points, true, "catmullrom", 0.42), [points]);
  const tube = useMemo(() => new THREE.TubeGeometry(curve, segments, phone ? 0.026 : 0.034, phone ? 6 : 8, true), [curve, phone, segments]);
  const lineMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uColor: { value: new THREE.Color(dark ? "#ffffff" : "#0e0f11") },
          uOpacity: { value: dark ? 0.3 : 0.35 },
          uT: { value: 0 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uOpacity;
          uniform float uT;
          varying vec2 vUv;
          void main() {
            float dist = abs(vUv.x - uT);
            dist = min(dist, 1.0 - dist);
            float glow = smoothstep(0.22, 0.0, dist);
            gl_FragColor = vec4(uColor, uOpacity + glow * 0.28);
          }
        `,
      }),
    [dark],
  );

  useEffect(() => {
    return () => lineMaterial.dispose();
  }, [lineMaterial]);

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
    lineMaterial.uniforms.uT.value = t;
    const point = curve.getPointAt(t);
    const next = curve.getPointAt((t + 0.018) % 1);
    point.z += BATON_FRONT;
    next.z += BATON_FRONT;
    if (baton.current) {
      baton.current.position.copy(point);
      baton.current.lookAt(next);
    }
    if (batonLight.current) {
      batonLight.current.position.copy(point);
    }

    const active = reduced || !looping ? highlight : nearestNode(t);
    nodes.current.forEach((group, index) => {
      if (!group) return;
      const goal = index === active ? 1.04 : 0.97;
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
      <ambientLight intensity={dark ? 0.34 : 0.62} />
      <directionalLight position={[4, 6, 5]} intensity={dark ? 0.95 : 1.1} castShadow={false} />
      <hemisphereLight args={[dark ? "#243044" : "#ffffff", dark ? "#0b0c0e" : "#e7e1d6", 0.55]} />
      <pointLight ref={batonLight} color={accent} intensity={dark ? 0.7 : 0.55} distance={1.6} decay={2} />
      {!phone
        ? RELAY_PARTIES.map((party, index) => {
            const point = nodePosition(index);
            return (
              <mesh key={`${party.id}-glow`} rotation={[-Math.PI / 2, 0, 0]} position={[point.x, -2.15, point.z]}>
                <circleGeometry args={[0.62, 20]} />
                <meshBasicMaterial color={party.color} transparent opacity={dark ? 0.14 : 0.1} />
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
              args={[nodeSize, nodeSize, nodeSize]}
              radius={radius}
              smoothness={phone ? 4 : 6}
            >
              <meshPhysicalMaterial
                color={partyTone(party.color, dark)}
                roughness={0.4}
                metalness={0.04}
                clearcoat={0.22}
                clearcoatRoughness={0.45}
                sheen={0.35}
                sheenRoughness={0.55}
                sheenColor={partyTone(party.color, dark)}
                envMapIntensity={0.32}
                transmission={0}
              />
            </RoundedBox>
            <Html center distanceFactor={phone ? 6.2 : 7.4} position={[0, nodeSize * 0.82, 0]} style={{ pointerEvents: "none" }}>
              <div className={`story-node-label ${dark ? "is-dark" : "is-light"}${phone ? " is-phone" : ""}`}>
                <span className="story-node-dot" style={{ background: party.color }} />
                {party.label}
              </div>
            </Html>
          </group>
        );
      })}
      <mesh geometry={tube} material={lineMaterial} />
      <BatonTrail curve={curve} tRef={current} phone={phone} />
      <group ref={baton}>
        <mesh renderOrder={4}>
          <capsuleGeometry args={[0.13, 0.46, phone ? 3 : 6, phone ? 8 : 14]} />
          <meshStandardMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={0.85}
            roughness={0.22}
            toneMapped={false}
          />
        </mesh>
        <mesh renderOrder={3}>
          <capsuleGeometry args={[0.17, 0.5, phone ? 3 : 5, phone ? 8 : 12]} />
          <meshBasicMaterial
            color={accent}
            transparent
            opacity={0.18}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      </group>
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
    onVis();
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
        dpr={phone ? [1, 1.5] : [1, 2]}
        frameloop={running ? "always" : "demand"}
        camera={{ position: [phone ? 0 : -1.55, 0.1, phone ? 10.1 : 11.4], fov: 34 }}
        gl={{ antialias: !phone, alpha: true }}
        shadows={false}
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
