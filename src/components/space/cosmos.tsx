import { useMemo, useRef, useState, useEffect } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { Html, Line, Ring } from "@react-three/drei";
import * as THREE from "three";
import earthTextureUrl from "@/assets/earth-day.jpg";
import moonTextureUrl from "@/assets/moon.jpg";
import { GALAXIES, PLANETS, SATELLITE_CLASSES, SKY_OBJECTS, type Galaxy, type Planet, type SkyObject } from "@/lib/space-data";

/* ------------------------------------------------------------------ utils */

export type Quality = "low" | "high";

export function detectQuality(): Quality {
  if (typeof window === "undefined") return "high";
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 4;
  const cores = navigator.hardwareConcurrency ?? 4;
  const small = window.innerWidth < 900;
  return mem <= 4 || cores <= 4 || small ? "low" : "high";
}

function radialTexture(stops: [number, string][], size = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  if (!g) return new THREE.Texture();
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => grad.addColorStop(o, col));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

export function useSpriteTexture(color: string, soft = 0.35) {
  return useMemo(
    () =>
      radialTexture([
        [0, color],
        [soft, color.replace(")", " / 45%)").replace("rgb", "rgba")],
        [1, "rgba(0,0,0,0)"],
      ]),
    [color, soft],
  );
}

function starTexture() {
  return radialTexture([
    [0, "rgba(255,255,255,1)"],
    [0.25, "rgba(255,255,255,0.65)"],
    [1, "rgba(255,255,255,0)"],
  ], 64);
}

/* ------------------------------------------------------------- camera rig */

export function CameraDolly({
  from,
  to,
  lookAt = [0, 0, 0],
  duration = 4,
}: {
  from: [number, number, number];
  to: [number, number, number];
  lookAt?: [number, number, number];
  duration?: number;
}) {
  const t = useRef(0);
  const a = useMemo(() => new THREE.Vector3(...from), [from]);
  const b = useMemo(() => new THREE.Vector3(...to), [to]);
  const target = useMemo(() => new THREE.Vector3(...lookAt), [lookAt]);
  useFrame((state, delta) => {
    t.current = Math.min(1, t.current + delta / duration);
    const e = 1 - Math.pow(1 - t.current, 3);
    state.camera.position.lerpVectors(a, b, e);
    state.camera.lookAt(target);
  });
  return null;
}

/** cinematic descent: eases position and look-at target, then holds a slow drift */
export function CameraFlyTo({
  from,
  to,
  lookFrom = [0, 0, 0],
  lookTo = [0, 0, 0],
  duration = 6,
  drift = 0.04,
}: {
  from: [number, number, number];
  to: [number, number, number];
  lookFrom?: [number, number, number];
  lookTo?: [number, number, number];
  duration?: number;
  drift?: number;
}) {
  const t = useRef(0);
  const a = useMemo(() => new THREE.Vector3(...from), [from]);
  const b = useMemo(() => new THREE.Vector3(...to), [to]);
  const la = useMemo(() => new THREE.Vector3(...lookFrom), [lookFrom]);
  const lb = useMemo(() => new THREE.Vector3(...lookTo), [lookTo]);
  const look = useMemo(() => new THREE.Vector3(), []);
  const pos = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => {
    t.current = 0;
  }, [from, to]);
  useFrame((state, delta) => {
    t.current = Math.min(1, t.current + delta / duration);
    const e = t.current < 1 ? 1 - Math.pow(1 - t.current, 4) : 1;
    pos.lerpVectors(a, b, e);
    look.lerpVectors(la, lb, e);
    if (t.current >= 1 && drift > 0) {
      pos.y += Math.sin(state.clock.elapsedTime * drift * Math.PI) * 0.03;
    }
    state.camera.position.copy(pos);
    state.camera.lookAt(look);
  });
  return null;
}


/** free-look orbit driven by pointer drag, used in explorable scenes */
export function OrbitLook({ radius, height = 0, speed = 0.03 }: { radius: number; height?: number; speed?: number }) {
  const angle = useRef(0);
  const pitch = useRef(0.25);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const dist = useRef(radius);

  useEffect(() => {
    const down = (e: PointerEvent) => (drag.current = { x: e.clientX, y: e.clientY });
    const up = () => (drag.current = null);
    const move = (e: PointerEvent) => {
      if (!drag.current) return;
      angle.current -= (e.clientX - drag.current.x) * 0.005;
      pitch.current = THREE.MathUtils.clamp(pitch.current + (e.clientY - drag.current.y) * 0.004, -1.2, 1.2);
      drag.current = { x: e.clientX, y: e.clientY };
    };
    const wheel = (e: WheelEvent) => {
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      dist.current = THREE.MathUtils.clamp(dist.current * Math.exp(dy * 0.0012), radius * 0.35, radius * 2.6);
    };
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointermove", move);
    window.addEventListener("wheel", wheel, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("wheel", wheel);
    };
  }, [radius]);

  useFrame((state, delta) => {
    if (!drag.current) angle.current += delta * speed;
    const d = dist.current;
    const y = height + Math.sin(pitch.current) * d * 0.8;
    state.camera.position.lerp(
      new THREE.Vector3(Math.sin(angle.current) * d, y, Math.cos(angle.current) * d),
      0.06,
    );
    state.camera.lookAt(0, height * 0.2, 0);
  });
  return null;
}

/* ---------------------------------------------------------------- starfield */

export function Starfield({ count = 6000, radius = 320, twinkle = true }: { count?: number; radius?: number; twinkle?: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const tex = useMemo(starTexture, []);
  const { positions, colors, sizes } = useMemo(() => {
    const p = new Float32Array(count * 3);
    const c = new Float32Array(count * 3);
    const s = new Float32Array(count);
    const palette = [
      new THREE.Color("#cfe0ff"), // blue giant
      new THREE.Color("#ffffff"), // white dwarf
      new THREE.Color("#ffd7b0"), // sun-like
      new THREE.Color("#ff9c78"), // red giant
      new THREE.Color("#9fd8ff"),
    ];
    for (let i = 0; i < count; i++) {
      // clustered distribution: some stars in clusters, some scattered
      const cluster = i % 7 === 0;
      const r = radius * (cluster ? 0.35 + Math.random() * 0.2 : Math.cbrt(Math.random()));
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      p[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      p[i * 3 + 1] = r * Math.cos(phi) * (cluster ? 0.4 : 1);
      p[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      const col = palette[Math.floor(Math.random() * palette.length)] ?? palette[1]!;
      c[i * 3] = col.r;
      c[i * 3 + 1] = col.g;
      c[i * 3 + 2] = col.b;
      s[i] = Math.random() < 0.05 ? 2.4 : 0.6 + Math.random() * 0.9;
    }
    return { positions: p, colors: c, sizes: s };
  }, [count, radius]);

  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * 0.005;
    if (twinkle) {
      const m = ref.current.material as THREE.PointsMaterial;
      m.opacity = 0.75 + Math.sin(state.clock.elapsedTime * 1.6) * 0.12;
    }
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        <bufferAttribute attach="attributes-size" args={[sizes, 1]} />
      </bufferGeometry>
      <pointsMaterial
        size={1.4}
        sizeAttenuation
        map={tex}
        vertexColors
        transparent
        opacity={0.85}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/* ------------------------------------------------------------------ nebula */

export function NebulaField({ quality = "high" }: { quality?: Quality }) {
  const clouds = useMemo(() => {
    const colors = ["rgba(120,90,255,0.55)", "rgba(255,90,160,0.45)", "rgba(60,200,255,0.45)", "rgba(255,170,90,0.4)", "rgba(90,255,200,0.35)"];
    const n = quality === "low" ? 9 : 18;
    return Array.from({ length: n }, (_, i) => ({
      key: i,
      color: colors[i % colors.length] ?? colors[0]!,
      position: [
        (Math.random() - 0.5) * 340,
        (Math.random() - 0.5) * 200,
        (Math.random() - 0.5) * 340,
      ] as [number, number, number],
      scale: 60 + Math.random() * 130,
      rot: Math.random() * Math.PI,
    }));
  }, [quality]);

  const textures = useMemo(
    () =>
      clouds.map((c) =>
        radialTexture([
          [0, c.color],
          [0.45, c.color.replace(/[\d.]+\)$/, "0.18)")],
          [1, "rgba(0,0,0,0)"],
        ], 256),
      ),
    [clouds],
  );

  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.004;
  });

  return (
    <group ref={group}>
      {clouds.map((c, i) => (
        <sprite key={c.key} position={c.position} scale={[c.scale, c.scale, 1]}>
          <spriteMaterial
            map={textures[i] ?? null}
            transparent
            opacity={0.5}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}
    </group>
  );
}

export function CosmicDust({ count = 900 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) p[i] = (Math.random() - 0.5) * 160;
    return p;
  }, [count]);
  useFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.rotation.x += delta * 0.01;
    ref.current.rotation.y -= delta * 0.008;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.35} color="#8fa8d8" transparent opacity={0.35} depthWrite={false} />
    </points>
  );
}

export function ShootingStars({ count = 4 }: { count?: number }) {
  const group = useRef<THREE.Group>(null);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        key: i,
        offset: Math.random() * 12,
        dur: 5 + Math.random() * 7,
        start: new THREE.Vector3((Math.random() - 0.5) * 200, 40 + Math.random() * 60, -120 - Math.random() * 80),
        dir: new THREE.Vector3(-0.6 - Math.random(), -0.5, 1.2),
      })),
    [count],
  );
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((state) => {
    seeds.forEach((s, i) => {
      const m = refs.current[i];
      if (!m) return;
      const t = ((state.clock.elapsedTime + s.offset) % s.dur) / s.dur;
      m.position.copy(s.start).addScaledVector(s.dir, t * 220);
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(t * Math.PI) * 0.9;
    });
  });
  return (
    <group ref={group}>
      {seeds.map((s, i) => (
        <mesh
          key={s.key}
          ref={(el) => {
            refs.current[i] = el;
          }}
        >
          <sphereGeometry args={[0.5, 6, 6]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------- warp launch */

export function WarpTunnel({ speed = 1 }: { speed?: number }) {
  const ref = useRef<THREE.Points>(null);
  const count = 2600;
  const positions = useMemo(() => {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 4 + Math.random() * 70;
      const a = Math.random() * Math.PI * 2;
      p[i * 3] = Math.cos(a) * r;
      p[i * 3 + 1] = Math.sin(a) * r;
      p[i * 3 + 2] = -Math.random() * 500;
    }
    return p;
  }, []);
  useFrame((_, delta) => {
    const pts = ref.current;
    if (!pts) return;
    const arr = pts.geometry.getAttribute("position") as THREE.BufferAttribute;
    const a = arr.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const zi = i * 3 + 2;
      a[zi] = (a[zi] ?? 0) + delta * 130 * speed;
      if ((a[zi] ?? 0) > 20) a[zi] = -480;
    }
    arr.needsUpdate = true;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={1.1} color="#dce9ff" transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

/* ---------------------------------------------------------------- galaxies */

function galaxyPoints(kind: Galaxy["kind"], count: number, color: string) {
  const p = new Float32Array(count * 3);
  const c = new Float32Array(count * 3);
  const base = new THREE.Color(color);
  const core = new THREE.Color("#fff3d0");
  for (let i = 0; i < count; i++) {
    let x = 0,
      y = 0,
      z = 0;
    const rand = Math.random();
    if (kind === "elliptical") {
      const r = Math.pow(rand, 0.6) * 6;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      x = r * Math.sin(ph) * Math.cos(th) * 1.4;
      y = r * Math.cos(ph) * 0.8;
      z = r * Math.sin(ph) * Math.sin(th);
    } else if (kind === "irregular") {
      x = (Math.random() - 0.5) * 10;
      y = (Math.random() - 0.5) * 3;
      z = (Math.random() - 0.5) * 8;
      if (Math.random() > 0.6) x += 3;
    } else {
      const arms = kind === "barred" ? 2 : 4;
      const arm = Math.floor(Math.random() * arms);
      const r = Math.pow(rand, 0.55) * 7;
      const barred = kind === "barred" && r < 2.4;
      const spin = barred ? 0 : r * 0.6;
      const angle = (arm / arms) * Math.PI * 2 + spin;
      const spread = (Math.random() - 0.5) * (barred ? 0.4 : 0.55) * (1 + r * 0.12);
      x = Math.cos(angle) * r + spread * 2;
      z = Math.sin(angle) * r + spread * 2;
      if (barred) {
        x = Math.cos((arm / arms) * Math.PI * 2) * r * 1.6;
        z = spread * 1.2;
      }
      y = (Math.random() - 0.5) * (0.5 + 1.6 / (1 + r));
    }
    p[i * 3] = x;
    p[i * 3 + 1] = y;
    p[i * 3 + 2] = z;
    const dist = Math.sqrt(x * x + y * y + z * z);
    const col = core.clone().lerp(base, THREE.MathUtils.clamp(dist / 6, 0, 1));
    c[i * 3] = col.r;
    c[i * 3 + 1] = col.g;
    c[i * 3 + 2] = col.b;
  }
  return { p, c };
}

export function GalaxyModel({
  galaxy,
  count = 9000,
  onSelect,
  selected,
}: {
  galaxy: Galaxy;
  count?: number;
  onSelect?: (g: Galaxy) => void;
  selected?: boolean;
}) {
  const ref = useRef<THREE.Points>(null);
  const tex = useMemo(starTexture, []);
  const { p, c } = useMemo(() => galaxyPoints(galaxy.kind, count, galaxy.color), [galaxy, count]);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.06;
  });
  return (
    <group position={galaxy.position} scale={galaxy.scale} rotation={[0.4, galaxy.position[0] * 0.02, 0.15]}>
      <points ref={ref}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[p, 3]} />
          <bufferAttribute attach="attributes-color" args={[c, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.28} map={tex} vertexColors transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.(galaxy);
        }}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "auto")}
      >
        <sphereGeometry args={[7.5, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <Html center distanceFactor={90} position={[0, 6, 0]}>
        <button
          onClick={() => onSelect?.(galaxy)}
          className={`whitespace-nowrap rounded-full border px-3 py-1 font-mono text-[10px] tracking-[0.2em] uppercase transition-colors ${
            selected ? "border-primary bg-primary/25 text-foreground" : "border-border bg-background/50 text-muted-foreground hover:text-foreground"
          }`}
        >
          {galaxy.name}
        </button>
      </Html>
    </group>
  );
}

export function GalaxyCluster({ onSelect, selected }: { onSelect: (g: Galaxy) => void; selected?: string }) {
  return (
    <>
      {GALAXIES.map((g) => (
        <GalaxyModel key={g.id} galaxy={g} onSelect={onSelect} selected={selected === g.id} count={6000} />
      ))}
    </>
  );
}

/* --------------------------------------------------------------- milky way */

export function MilkyWay({ highlight = true }: { highlight?: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const tex = useMemo(starTexture, []);
  const { p, c } = useMemo(() => galaxyPoints("spiral", 26000, "#8fb6ff"), []);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.03;
  });
  return (
    <group rotation={[0.5, 0, 0.1]} scale={3.2}>
      <points ref={ref}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[p, 3]} />
          <bufferAttribute attach="attributes-color" args={[c, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.16} map={tex} vertexColors transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      <mesh>
        <sphereGeometry args={[1.1, 24, 24]} />
        <meshBasicMaterial color="#ffe6b0" transparent opacity={0.55} />
      </mesh>
      {highlight && (
        <>
          <Html center position={[0, 1.6, 0]} distanceFactor={40}>
            <span className="label-eyebrow whitespace-nowrap text-[9px] text-[color:var(--saffron)]">Galactic Center</span>
          </Html>
          <mesh position={[4.6, 0, 2.4]}>
            <sphereGeometry args={[0.12, 12, 12]} />
            <meshBasicMaterial color="#7ee8ff" />
          </mesh>
          <Html center position={[4.6, 0.8, 2.4]} distanceFactor={40}>
            <span className="whitespace-nowrap rounded-full border border-primary/60 bg-background/70 px-2 py-0.5 font-mono text-[9px] tracking-[0.2em] uppercase">
              You are here · Solar System
            </span>
          </Html>
        </>
      )}
    </group>
  );
}

/* ----------------------------------------------------------- solar system */

function PlanetBody({
  planet,
  onSelect,
  selected,
  timeScale,
}: {
  planet: Planet;
  onSelect: (p: Planet) => void;
  selected: boolean;
  timeScale: number;
}) {
  const orbitRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Mesh>(null);
  const earthTex = useLoader(THREE.TextureLoader, earthTextureUrl);
  useFrame((state, delta) => {
    if (orbitRef.current) orbitRef.current.rotation.y += delta * planet.speed * 0.12 * timeScale;
    if (spinRef.current) spinRef.current.rotation.y += delta * 0.35;
    void state;
  });

  return (
    <group ref={orbitRef} rotation={[0, Math.random() * 0, 0]}>
      <group position={[planet.orbit, 0, 0]} rotation={[0, 0, planet.tilt ?? 0]}>
        <mesh
          ref={spinRef}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(planet);
          }}
          onPointerOver={() => (document.body.style.cursor = "pointer")}
          onPointerOut={() => (document.body.style.cursor = "auto")}
        >
          <sphereGeometry args={[planet.radius, 48, 48]} />
          {planet.id === "earth" ? (
            <meshStandardMaterial map={earthTex} roughness={0.85} metalness={0.05} />
          ) : (
            <meshStandardMaterial color={planet.color} roughness={0.85} metalness={0.08} />
          )}
        </mesh>
        {planet.atmosphere && (
          <mesh scale={1.09}>
            <sphereGeometry args={[planet.radius, 32, 32]} />
            <meshBasicMaterial color={planet.atmosphere} transparent opacity={0.16} side={THREE.BackSide} />
          </mesh>
        )}
        {planet.ring && (
          <mesh rotation={[Math.PI / 2.1, 0, 0]}>
            <ringGeometry args={[planet.radius * planet.ring.inner * 0.6, planet.radius * planet.ring.outer * 0.6, 96]} />
            <meshBasicMaterial color={planet.ring.color} side={THREE.DoubleSide} transparent opacity={0.55} />
          </mesh>
        )}
        <Html center position={[0, planet.radius + 0.9, 0]} distanceFactor={60}>
          <button
            onClick={() => onSelect(planet)}
            className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[10px] tracking-[0.18em] uppercase transition-colors ${
              selected ? "border-primary bg-primary/25 text-foreground" : "border-border/70 bg-background/45 text-muted-foreground hover:text-foreground"
            }`}
          >
            {planet.glyph} {planet.name}
          </button>
        </Html>
      </group>
    </group>
  );
}

function Belt({ radius, width, count, color }: { radius: number; width: number; count: number; color: string }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = radius + (Math.random() - 0.5) * width;
      p[i * 3] = Math.cos(a) * r;
      p[i * 3 + 1] = (Math.random() - 0.5) * width * 0.18;
      p[i * 3 + 2] = Math.sin(a) * r;
    }
    return p;
  }, [radius, width, count]);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.02;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.16} color={color} transparent opacity={0.7} depthWrite={false} />
    </points>
  );
}

export function Sun() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (ref.current) ref.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 0.8) * 0.012);
  });
  return (
    <group>
      <mesh ref={ref}>
        <sphereGeometry args={[3, 48, 48]} />
        <meshBasicMaterial color="#ffd27a" />
      </mesh>
      <mesh scale={1.35}>
        <sphereGeometry args={[3, 32, 32]} />
        <meshBasicMaterial color="#ff9b3d" transparent opacity={0.18} side={THREE.BackSide} />
      </mesh>
      <pointLight intensity={800} distance={400} decay={2} color="#fff2d4" />
    </group>
  );
}

export function SolarSystemScene({
  onSelect,
  selected,
  timeScale = 1,
  quality = "high",
}: {
  onSelect: (p: Planet) => void;
  selected?: string;
  timeScale?: number;
  quality?: Quality;
}) {
  return (
    <group>
      <Sun />
      {PLANETS.map((p) => (
        <group key={p.id}>
          <Ring args={[p.orbit - 0.02, p.orbit + 0.02, 128]} rotation={[-Math.PI / 2, 0, 0]}>
            <meshBasicMaterial color="#6f8dc9" transparent opacity={0.16} side={THREE.DoubleSide} />
          </Ring>
          <PlanetBody planet={p} onSelect={onSelect} selected={selected === p.id} timeScale={timeScale} />
        </group>
      ))}
      <Belt radius={25.5} width={3.2} count={quality === "low" ? 900 : 2600} color="#b6a58a" />
      <Belt radius={62} width={7} count={quality === "low" ? 700 : 2000} color="#8fa8d8" />
    </group>
  );
}

/* --------------------------------------------------------- earth + moon */

export function latLonToVec(lat: number, lon: number, r: number) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta),
  );
}

/** rotation.y that brings a longitude around to face the camera (+Z) */
export function focusRotationY(lon: number) {
  const theta = (lon + 180) * (Math.PI / 180);
  return -Math.atan2(-Math.cos(theta), Math.sin(theta));
}

function GlobeMarker({
  position,
  label,
  color,
  radius,
  pulse = false,
}: {
  position: THREE.Vector3;
  label: string;
  color: string;
  radius: number;
  pulse?: boolean;
}) {
  const halo = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!halo.current || !pulse) return;
    const t = state.clock.elapsedTime;
    const s = 1 + ((t * 0.6) % 1) * 2.4;
    halo.current.scale.setScalar(s);
    (halo.current.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - ((t * 0.6) % 1));
  });
  return (
    <group position={position} up={[0, 1, 0]}>
      <mesh>
        <sphereGeometry args={[radius * (pulse ? 0.028 : 0.02), 12, 12]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {pulse && (
        <mesh ref={halo} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), position.clone().normalize())}>
          <ringGeometry args={[radius * 0.03, radius * 0.045, 40]} />
          <meshBasicMaterial color={color} transparent opacity={0.5} side={THREE.DoubleSide} />
        </mesh>
      )}
      <Html center distanceFactor={pulse ? 6 : 12} position={[0, radius * (pulse ? 0.12 : 0.09), 0]}>
        <span
          className={`whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[9px] tracking-[0.18em] uppercase ${
            pulse
              ? "border-[color:var(--saffron)] bg-background/85 text-foreground shadow-[0_0_18px_rgba(255,159,67,0.5)]"
              : "border-[color:var(--saffron)]/60 bg-background/70"
          }`}
        >
          {label}
        </span>
      </Html>
    </group>
  );
}

export function EarthGlobe({
  radius = 2,
  markers = [],
  clouds = true,
  spin = true,
  focusLon,
}: {
  radius?: number;
  markers?: { lat: number; lon: number; label: string; color?: string; pulse?: boolean }[];
  clouds?: boolean;
  spin?: boolean;
  focusLon?: number;
}) {
  const tex = useLoader(THREE.TextureLoader, earthTextureUrl);
  const globe = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const g = globe.current;
    if (!g) return;
    if (spin) {
      g.rotation.y += delta * 0.045;
    } else if (focusLon !== undefined) {
      const target = focusRotationY(focusLon);
      let d = ((target - g.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (d < -Math.PI) d += Math.PI * 2;
      g.rotation.y += d * Math.min(1, delta * 1.6);
    }
  });
  const toVec = latLonToVec;
  return (
    <group>
      <group ref={globe}>
        <mesh>
          <sphereGeometry args={[radius, 64, 64]} />
          <meshStandardMaterial map={tex} roughness={0.9} metalness={0.02} />
        </mesh>
        {clouds && (
          <mesh scale={1.015}>
            <sphereGeometry args={[radius, 48, 48]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.14} roughness={1} />
          </mesh>
        )}
        {markers.map((m) => (
          <GlobeMarker
            key={m.label}
            position={toVec(m.lat, m.lon, radius * 1.01)}
            label={m.label}
            color={m.color ?? "#ff9f43"}
            radius={radius}
            pulse={m.pulse ?? false}
          />
        ))}
      </group>

      <mesh scale={1.055}>
        <sphereGeometry args={[radius, 48, 48]} />
        <meshBasicMaterial color="#5fa8ff" transparent opacity={0.16} side={THREE.BackSide} />
      </mesh>
      <mesh scale={1.14}>
        <sphereGeometry args={[radius, 32, 32]} />
        <meshBasicMaterial color="#2f6fd0" transparent opacity={0.07} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

export function MoonBody({ distance = 9, radius = 0.55 }: { distance?: number; radius?: number }) {
  const tex = useLoader(THREE.TextureLoader, moonTextureUrl);
  const orbit = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (orbit.current) orbit.current.rotation.y += delta * 0.12;
  });
  return (
    <group ref={orbit}>
      <mesh position={[distance, 0.4, 0]}>
        <sphereGeometry args={[radius, 32, 32]} />
        <meshStandardMaterial map={tex} roughness={1} />
      </mesh>
      <Html center position={[distance, radius + 0.9, 0]} distanceFactor={26}>
        <span className="label-eyebrow whitespace-nowrap text-[9px]">Moon · 384,400 km</span>
      </Html>
    </group>
  );
}

export function SatelliteSwarm({
  onSelectIss,
  showLabels = true,
  earthRadius = 2,
}: {
  onSelectIss?: () => void;
  showLabels?: boolean;
  earthRadius?: number;
}) {
  const groups = useRef<(THREE.Group | null)[]>([]);
  useFrame((state) => {
    SATELLITE_CLASSES.forEach((_, i) => {
      const g = groups.current[i];
      if (g) g.rotation.y = state.clock.elapsedTime * (SATELLITE_CLASSES[i]?.speed ?? 0.3);
    });
  });
  return (
    <group>
      {SATELLITE_CLASSES.map((cls, i) => {
        const r = earthRadius * cls.altitude;
        const pts: [number, number, number][] = Array.from({ length: 90 }, (_, k) => {
          const a = (k / 89) * Math.PI * 2;
          return [Math.cos(a) * r, 0, Math.sin(a) * r];
        });
        return (
          <group key={cls.id} rotation={[THREE.MathUtils.degToRad(cls.inclination), 0, 0]}>
            <Line points={pts} color={cls.color} transparent opacity={0.28} lineWidth={1} />
            <group
              ref={(el) => {
                groups.current[i] = el;
              }}
            >
              {Array.from({ length: cls.count }, (_, k) => {
                const a = (k / cls.count) * Math.PI * 2;
                return (
                  <group key={k} position={[Math.cos(a) * r, 0, Math.sin(a) * r]}>
                    <mesh
                      onClick={(e) => {
                        e.stopPropagation();
                        if (cls.id === "iss") onSelectIss?.();
                      }}
                    >
                      <boxGeometry args={[0.09, 0.05, 0.22]} />
                      <meshBasicMaterial color={cls.color} />
                    </mesh>
                    {showLabels && k === 0 && (
                      <Html center distanceFactor={22} position={[0, 0.35, 0]}>
                        <span className="whitespace-nowrap font-mono text-[8px] tracking-[0.18em] uppercase text-muted-foreground">
                          {cls.label}
                        </span>
                      </Html>
                    )}
                  </group>
                );
              })}
            </group>
          </group>
        );
      })}
    </group>
  );
}

/* --------------------------------------------------------------- night sky */

export function NightSkyDome({
  onSelect,
  selected,
  starCount,
}: {
  onSelect: (o: SkyObject) => void;
  selected?: string;
  starCount: number;
}) {
  const tex = useMemo(starTexture, []);
  const positions = useMemo(() => {
    const p = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const az = Math.random() * Math.PI * 2;
      const alt = Math.random() * Math.PI * 0.5;
      const r = 60;
      p[i * 3] = r * Math.cos(alt) * Math.sin(az);
      p[i * 3 + 1] = r * Math.sin(alt);
      p[i * 3 + 2] = r * Math.cos(alt) * Math.cos(az);
    }
    return p;
  }, [starCount]);

  const place = (az: number, alt: number, r = 52) => {
    const a = THREE.MathUtils.degToRad(az);
    const e = THREE.MathUtils.degToRad(alt);
    return [r * Math.cos(e) * Math.sin(a), r * Math.sin(e), r * Math.cos(e) * Math.cos(a)] as [number, number, number];
  };

  return (
    <group>
      <points key={starCount}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.55} map={tex} color="#dce9ff" transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>

      {/* horizon ring + cardinal directions */}
      <Ring args={[59, 60, 128]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshBasicMaterial color="#5f7fbf" transparent opacity={0.35} side={THREE.DoubleSide} />
      </Ring>
      {[
        { d: "N", az: 0 },
        { d: "E", az: 90 },
        { d: "S", az: 180 },
        { d: "W", az: 270 },
      ].map((c) => (
        <Html key={c.d} center position={place(c.az, 2, 58)} distanceFactor={90}>
          <span className="font-mono text-xs tracking-[0.3em] text-primary/80">{c.d}</span>
        </Html>
      ))}

      {SKY_OBJECTS.map((o) => {
        const pos = place(o.az, o.alt);
        const size = THREE.MathUtils.clamp(1.6 - o.mag * 0.22, 0.5, 3.2);
        return (
          <group key={o.id} position={pos}>
            <mesh
              onClick={(e) => {
                e.stopPropagation();
                onSelect(o);
              }}
              onPointerOver={() => (document.body.style.cursor = "pointer")}
              onPointerOut={() => (document.body.style.cursor = "auto")}
            >
              <sphereGeometry args={[size * 0.35, 16, 16]} />
              <meshBasicMaterial color={o.color} />
            </mesh>
            <sprite scale={[size * 3, size * 3, 1]}>
              <spriteMaterial map={tex} color={o.color} transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} />
            </sprite>
            <Html center distanceFactor={110} position={[0, size + 1.4, 0]}>
              <button
                onClick={() => onSelect(o)}
                className={`whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] tracking-[0.16em] uppercase transition-colors ${
                  selected === o.id ? "border-primary bg-primary/25 text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {o.name}
              </button>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

/* ------------------------------------------------------- mission trajectory */

export function MissionTrajectory({
  destination,
  progress,
}: {
  destination: "orbit" | "moon" | "mars" | "l1" | "suborbital";
  progress: number;
}) {
  const target = useMemo(() => {
    switch (destination) {
      case "moon":
        return new THREE.Vector3(9, 1.5, 0);
      case "mars":
        return new THREE.Vector3(14, -2, -6);
      case "l1":
        return new THREE.Vector3(-11, 3, 4);
      default:
        return new THREE.Vector3(3.6, 1.2, 0);
    }
  }, [destination]);

  const curve = useMemo(() => {
    const start = new THREE.Vector3(0, 2.05, 0);
    const mid = start.clone().lerp(target, 0.5).add(new THREE.Vector3(0, 3.4, 3.2));
    return new THREE.QuadraticBezierCurve3(start, mid, target);
  }, [target]);

  const points = useMemo(() => curve.getPoints(120).map((v) => [v.x, v.y, v.z] as [number, number, number]), [curve]);
  const shown = Math.max(2, Math.floor(points.length * progress));
  const craft = curve.getPoint(THREE.MathUtils.clamp(progress, 0, 1));

  return (
    <group>
      <Line points={points} color="#3f5f8f" transparent opacity={0.35} lineWidth={1} />
      <Line points={points.slice(0, shown)} color="#ff9f43" lineWidth={2} />
      <mesh position={craft}>
        <sphereGeometry args={[0.12, 12, 12]} />
        <meshBasicMaterial color="#ffd9a0" />
      </mesh>
      {destination !== "orbit" && (
        <mesh position={target}>
          <sphereGeometry args={[destination === "l1" ? 0.2 : 0.55, 24, 24]} />
          <meshStandardMaterial color={destination === "moon" ? "#cfcfcf" : destination === "mars" ? "#c1552e" : "#ffd27a"} emissive={destination === "l1" ? "#ffd27a" : "#000000"} />
        </mesh>
      )}
    </group>
  );
}

/* -------------------------------------------------------------- fade helper */

export function useProgress(duration: number, active: boolean) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / (duration * 1000));
      setV(p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [duration, active]);
  return v;
}
