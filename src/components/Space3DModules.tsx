import React, { useEffect, useMemo, useState } from "react";
import { ThreeCanvas } from "@remotion/three";
import {
  continueRender,
  delayRender,
  interpolate,
  staticFile,
  useVideoConfig,
} from "remotion";
import * as THREE from "three";

// Deterministic PRNG for 100% reproducible Remotion frames
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Custom procedural radial Saturn ring texture (Cassini Division + Encke Gap) */
function createSaturnRingTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 64;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    for (let x = 0; x < W; x++) {
      const r = x / W; // 0 = inner edge, 1 = outer edge
      let alpha = 0;
      let lum = 200;
      let warm = 1.0;

      if (r > 0.04 && r < 0.22) {
        // C Ring (faint dusky inner ring)
        alpha = 0.18 + 0.14 * Math.sin(r * 110);
        lum = 148;
        warm = 0.88;
      } else if (r >= 0.22 && r < 0.56) {
        // B Ring (brightest, densest icy band)
        const ripples =
          0.16 * Math.sin(r * 240) +
          0.1 * Math.sin(r * 520) +
          0.06 * Math.cos(r * 85);
        alpha = Math.min(0.95, 0.72 + ripples);
        lum = 228 + Math.sin(r * 190) * 18;
        warm = 1.04;
      } else if (r >= 0.56 && r < 0.635) {
        // Cassini Division (iconic dark gap!)
        alpha = 0.06;
        lum = 70;
      } else if (r >= 0.635 && r < 0.91) {
        // A Ring (outer crisp ring with Encke Gap at ~0.84)
        if (r > 0.83 && r < 0.848) {
          alpha = 0.07;
        } else {
          const ripples = 0.12 * Math.sin(r * 310) + 0.07 * Math.cos(r * 140);
          alpha = Math.min(0.78, 0.58 + ripples);
          lum = 205 + Math.cos(r * 260) * 14;
          warm = 0.96;
        }
      } else if (r >= 0.94 && r < 0.965) {
        // F Ring (thin outer shepherd ring)
        alpha = 0.35;
        lum = 215;
      }

      const red = Math.min(255, Math.round(lum * warm));
      const green = Math.min(255, Math.round(lum * 0.93));
      const blue = Math.min(255, Math.round(lum * 0.76));
      ctx.fillStyle = `rgba(${red}, ${green}, ${blue}, ${Math.max(0, alpha)})`;
      ctx.fillRect(x, 0, 1, H);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Creates radial UV geometry for Three.js RingGeometry so 1D ring texture maps radially */
function createRadialRingGeometry(
  innerR: number,
  outerR: number,
  segments = 128
): THREE.RingGeometry {
  const geo = new THREE.RingGeometry(innerR, outerR, segments, 1);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const v3 = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const radius = v3.length();
    const u = (radius - innerR) / (outerR - innerR);
    uv.setXY(i, u, 0.5);
  }
  uv.needsUpdate = true;
  return geo;
}

/** Soft circular glow sprite texture for realistic stars & photons */
function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.22, "rgba(220,240,255,0.82)");
    g.addColorStop(0.55, "rgba(120,185,255,0.22)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic loaded texture hook with Remotion delayRender safety */
function useLoadedTexture(src: string): THREE.Texture | null {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    const handle = delayRender(`load-tex-${src}`);
    const loader = new THREE.TextureLoader();
    let mounted = true;
    loader.load(
      src,
      (loaded) => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.anisotropy = 8;
        if (mounted) {
          setTex(loaded);
        }
        continueRender(handle);
      },
      undefined,
      () => {
        continueRender(handle);
      }
    );
    return () => {
      mounted = false;
    };
  }, [src]);
  return tex;
}

/* ============================================================================
 * 1. WARP STARFIELD 3D (Scene 1: O Gancho — Entering Deep Space)
 * ============================================================================ */
const StarfieldInner: React.FC<{ localFrame: number; warpIntensity: number }> = ({
  localFrame,
  warpIntensity,
}) => {
  const count = 1200;
  const sprite = useMemo(() => createGlowSpriteTexture(), []);
  const { positions, colors } = useMemo(() => {
    const rng = mulberry32(202601);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [
      new THREE.Color("#dbeafe"), // blue-white
      new THREE.Color("#ffffff"), // pure white
      new THREE.Color("#fef3c7"), // warm yellow
      new THREE.Color("#93c5fd"), // cyan-blue
      new THREE.Color("#fed7aa"), // amber giant
    ];
    for (let i = 0; i < count; i++) {
      const spread = 14 + rng() * 26;
      const angle = rng() * Math.PI * 2;
      const rad = 0.6 + Math.pow(rng(), 0.72) * spread;
      pos[i * 3] = Math.cos(angle) * rad;
      pos[i * 3 + 1] = Math.sin(angle) * rad;
      pos[i * 3 + 2] = -rng() * 90;
      const c = palette[Math.floor(rng() * palette.length)];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    return { positions: pos, colors: col };
  }, []);

  // Move stars forward deterministically along Z with warp acceleration
  const animatedPositions = useMemo(() => {
    const out = new Float32Array(count * 3);
    const zTravel = localFrame * 0.055 + warpIntensity * warpIntensity * 34;
    for (let i = 0; i < count; i++) {
      const z0 = positions[i * 3 + 2];
      let z = ((z0 + zTravel) % 90 + 90) % 90 - 85;
      if (z > 5) z -= 90;
      out[i * 3] = positions[i * 3];
      out[i * 3 + 1] = positions[i * 3 + 1];
      out[i * 3 + 2] = z;
    }
    return out;
  }, [localFrame, warpIntensity, positions]);

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(animatedPositions, 3));
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return g;
  }, [animatedPositions, colors]);

  // Subtle velocity lines during high warp
  const streakLines = useMemo(() => {
    if (warpIntensity < 0.08) return null;
    const rng = mulberry32(99112);
    const nStreaks = 160;
    const pts = new Float32Array(nStreaks * 6);
    const streakLen = 0.4 + warpIntensity * 8.5;
    const zTravel = localFrame * 0.08 + warpIntensity * warpIntensity * 42;
    for (let i = 0; i < nStreaks; i++) {
      const angle = rng() * Math.PI * 2;
      const rad = 1.1 + rng() * 14;
      const x = Math.cos(angle) * rad;
      const y = Math.sin(angle) * rad;
      const zBase = -rng() * 75;
      const z = ((zBase + zTravel) % 75 + 75) % 75 - 70;
      pts[i * 6] = x;
      pts[i * 6 + 1] = y;
      pts[i * 6 + 2] = z;
      pts[i * 6 + 3] = x;
      pts[i * 6 + 4] = y;
      pts[i * 6 + 5] = z - streakLen;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    return g;
  }, [localFrame, warpIntensity]);

  return (
    <group rotation={[0, 0, localFrame * 0.0005]}>
      <points geometry={geo}>
        <pointsMaterial
          size={0.28 + warpIntensity * 0.14}
          map={sprite}
          vertexColors
          transparent
          opacity={0.92}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
      {streakLines && (
        <lineSegments geometry={streakLines}>
          <lineBasicMaterial
            color="#bae6fd"
            transparent
            opacity={Math.min(0.65, warpIntensity * 0.72)}
            blending={THREE.AdditiveBlending}
          />
        </lineSegments>
      )}
    </group>
  );
};

export const WarpStarfield3D: React.FC<{
  localFrame: number;
  warpIntensity: number;
}> = ({ localFrame, warpIntensity }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={{ position: [0, 0, 6], fov: 58 }}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      gl={{ alpha: true, antialias: true }}
    >
      <StarfieldInner localFrame={localFrame} warpIntensity={warpIntensity} />
    </ThreeCanvas>
  );
};

/* ============================================================================
 * 2. PLANETS 3D STAGE (Scene 2: Real NASA-Textured 3D Jupiter & Saturn)
 * ============================================================================ */
const AtmosphereRim: React.FC<{ radius: number; color: string; intensity?: number }> = ({
  radius,
  color,
  intensity = 0.72,
}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uIntensity: { value: intensity },
          uLightDir: { value: new THREE.Vector3(0.85, 0.35, 0.55).normalize() },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vWorldNormal;
          varying vec3 vViewDir;
          void main() {
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            vViewDir = normalize(cameraPosition - worldPos.xyz);
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uIntensity;
          uniform vec3 uLightDir;
          varying vec3 vNormal;
          varying vec3 vWorldNormal;
          varying vec3 vViewDir;
          void main() {
            float rim = pow(1.0 - max(dot(vWorldNormal, vViewDir), 0.0), 3.4);
            float sunSide = smoothstep(-0.25, 0.8, dot(vWorldNormal, uLightDir));
            float alpha = rim * (0.28 + 0.72 * sunSide) * uIntensity;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.FrontSide,
      }),
    [color, intensity]
  );

  return (
    <mesh material={mat}>
      <sphereGeometry args={[radius * 1.045, 48, 48]} />
    </mesh>
  );
};

const PlanetsInner: React.FC<{
  localFrame: number;
  jupiterTex: THREE.Texture | null;
  saturnTex: THREE.Texture | null;
}> = ({ localFrame, jupiterTex, saturnTex }) => {
  const ringTex = useMemo(() => createSaturnRingTexture(), []);
  const ringGeo = useMemo(() => createRadialRingGeometry(1.58, 3.05, 128), []);
  const bgSprite = useMemo(() => createGlowSpriteTexture(), []);

  // Subtle distant stars behind the 3D planets
  const bgStarsGeo = useMemo(() => {
    const rng = mulberry32(44102);
    const n = 450;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (rng() - 0.5) * 48;
      pos[i * 3 + 1] = (rng() - 0.5) * 65;
      pos[i * 3 + 2] = -14 - rng() * 25;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  // localFrame runs 0..310 (corresponding to Scene 2 frame 720..1030)
  // 0..155: Jupiter dramatic zoom-in & rotation
  // 155..310: Smooth orbital sweep to Saturn with golden sunlight reflection
  const sweepT = interpolate(localFrame, [132, 188], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const easeSweep = sweepT * sweepT * (3 - 2 * sweepT);

  // Jupiter scale-in (telescopic zoom lock)
  const jupScale = interpolate(localFrame, [0, 34, 150], [0.22, 1.05, 1.18], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const jupX = interpolate(easeSweep, [0, 1], [0.05, -7.2]);
  const jupY = interpolate(easeSweep, [0, 1], [0.35, 1.4]);
  const jupRotY = -0.75 + localFrame * 0.0055;

  // Saturn sweep-in
  const satScale = interpolate(easeSweep, [0, 1], [0.68, 1.02]);
  const satX = interpolate(easeSweep, [0, 1], [7.2, 0.0]);
  const satY = interpolate(easeSweep, [0, 1], [-0.8, 0.32]);
  const satRotY = localFrame * 0.0048;

  // Dynamic sunlight direction sweeping subtly to illustrate "refletindo a luz do Sol"
  const sunAngle = interpolate(localFrame, [0, 310], [0.55, 0.92]);
  const sunX = Math.cos(sunAngle) * 12;
  const sunY = 4.5;
  const sunZ = Math.sin(sunAngle) * 10;

  return (
    <>
      <ambientLight intensity={0.09} color="#93c5fd" />
      <directionalLight position={[sunX, sunY, sunZ]} intensity={3.1} color="#fff7ed" />
      <directionalLight position={[-8, -4, -6]} intensity={0.22} color="#38bdf8" />

      {/* Subtle distant background stars */}
      <points geometry={bgStarsGeo}>
        <pointsMaterial
          size={0.14}
          map={bgSprite}
          color="#e2e8f0"
          transparent
          opacity={0.7}
          depthWrite={false}
        />
      </points>

      {/* 3D JUPITER (NASA Cassini equirectangular texture) */}
      <group position={[jupX, jupY, 0]} scale={jupScale} rotation={[0.06, jupRotY, -0.05]}>
        <mesh>
          <sphereGeometry args={[1.65, 64, 64]} />
          <meshStandardMaterial
            map={jupiterTex}
            roughness={0.82}
            metalness={0.04}
          />
        </mesh>
        <AtmosphereRim radius={1.65} color="#fed7aa" intensity={0.62} />
      </group>

      {/* 3D SATURN (Real texture + 26.7° tilted Cassini Rings) */}
      <group position={[satX, satY, -0.4]} scale={satScale} rotation={[0.38, 0.14, -0.34]}>
        <mesh rotation={[0, satRotY, 0]}>
          <sphereGeometry args={[1.22, 64, 64]} />
          <meshStandardMaterial
            map={saturnTex}
            roughness={0.78}
            metalness={0.05}
          />
        </mesh>
        <AtmosphereRim radius={1.22} color="#fef08a" intensity={0.58} />
        <mesh geometry={ringGeo} rotation={[Math.PI / 2, 0, 0]}>
          <meshStandardMaterial
            map={ringTex}
            transparent
            opacity={0.95}
            roughness={0.65}
            metalness={0.08}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
    </>
  );
};

export const Planets3DStage: React.FC<{ localFrame: number }> = ({
  localFrame,
}) => {
  const { width, height } = useVideoConfig();
  const jupiterTex = useLoadedTexture(
    staticFile("projects/ciencia_ceu_noturno/media/tex_jupiter.jpg")
  );
  const saturnTex = useLoadedTexture(
    staticFile("projects/ciencia_ceu_noturno/media/tex_saturn.jpg")
  );

  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={{ position: [0, 0, 8.2], fov: 42 }}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      gl={{ alpha: true, antialias: true }}
    >
      <PlanetsInner
        localFrame={localFrame}
        jupiterTex={jupiterTex}
        saturnTex={saturnTex}
      />
    </ThreeCanvas>
  );
};

/* Soft radial volumetric glow ShaderMaterial (zero hard sphere edges!) */
function createVolumetricGlowMaterial(
  colorHex: string,
  power = 2.6,
  opacity = 0.85
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uPower: { value: power },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uPower;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float core = max(dot(vNormal, vViewDir), 0.0);
        float glow = pow(core, uPower);
        gl_FragColor = vec4(uColor, glow * uOpacity);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}

/* Soft hollow Fresnel shockwave shell (glowing rim, transparent center) */
function createShockwaveShellMaterial(
  colorHex: string,
  opacity = 0.75
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float rim = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 3.0);
        float softEdge = smoothstep(0.0, 0.25, max(dot(vNormal, vViewDir), 0.0));
        gl_FragColor = vec4(uColor, rim * softEdge * uOpacity * 2.2);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}

/* ============================================================================
 * 3. 3D PHOTON LIGHT BEAM FLYTHROUGH (Scene 3A: Light Traveling Through Space)
 * ============================================================================ */
const LightBeamInner: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  const sprite = useMemo(() => createGlowSpriteTexture(), []);
  const coreGlowMat = useMemo(
    () => createVolumetricGlowMaterial("#ffffff", 1.8, 1.0),
    []
  );
  const outerGlowMat = useMemo(
    () => createVolumetricGlowMaterial("#38bdf8", 3.4, 0.75),
    []
  );
  const warmHaloMat = useMemo(
    () => createVolumetricGlowMaterial("#fef08a", 4.2, 0.55),
    []
  );

  // Soft tapered beam shader (fades smoothly to 0 along length & edges)
  const beamMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColorCore: { value: new THREE.Color("#fef9c3") },
          uColorEdge: { value: new THREE.Color("#38bdf8") },
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            vUv = uv;
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vNormal = normalize(mat3(modelMatrix) * normal);
            vViewDir = normalize(cameraPosition - worldPos.xyz);
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          uniform vec3 uColorCore;
          uniform vec3 uColorEdge;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            // vUv.y = 1 at photon head, 0 at tail end
            float along = smoothstep(0.0, 0.92, vUv.y);
            float radial = pow(abs(dot(vNormal, vViewDir)), 1.6);
            vec3 col = mix(uColorEdge, uColorCore, pow(along * radial, 1.5));
            float alpha = along * along * radial * 0.78;
            gl_FragColor = vec4(col, alpha);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    []
  );

  const { starsPos, starsCol } = useMemo(() => {
    const rng = mulberry32(77331);
    const n = 950;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const r = 1.4 + Math.pow(rng(), 0.7) * 16;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = Math.sin(a) * r;
      pos[i * 3 + 2] = -rng() * 80;
      const blue = rng() > 0.45;
      col[i * 3] = blue ? 0.75 : 1.0;
      col[i * 3 + 1] = blue ? 0.92 : 0.91;
      col[i * 3 + 2] = blue ? 1.0 : 0.76;
    }
    return { starsPos: pos, starsCol: col };
  }, []);

  const movingStars = useMemo(() => {
    const out = new Float32Array(starsPos.length);
    const zShift = localFrame * 0.42;
    for (let i = 0; i < starsPos.length / 3; i++) {
      const z0 = starsPos[i * 3 + 2];
      const z = ((z0 + zShift) % 80 + 80) % 80 - 74;
      out[i * 3] = starsPos[i * 3];
      out[i * 3 + 1] = starsPos[i * 3 + 1];
      out[i * 3 + 2] = z;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(out, 3));
    g.setAttribute("color", new THREE.BufferAttribute(starsCol, 3));
    return g;
  }, [localFrame, starsPos, starsCol]);

  // Smooth diagonal relativistic flight across the nebula
  const photonX = -0.35 + Math.sin(localFrame * 0.018) * 0.65;
  const photonY = 0.22 + Math.cos(localFrame * 0.014) * 0.35;
  const pulse = 1 + 0.08 * Math.sin(localFrame * 0.22);

  // Sparkling quantum dust wake trailing behind the photon
  const trailGeo = useMemo(() => {
    const rng = mulberry32(5512);
    const n = 220;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const frac = i / n;
      const spread = 0.06 + frac * 0.95;
      const a = rng() * Math.PI * 2 + localFrame * 0.04;
      pos[i * 3] = photonX - frac * 2.8 + Math.cos(a) * spread * rng();
      pos[i * 3 + 1] = photonY + frac * 1.1 + Math.sin(a) * spread * rng();
      pos[i * 3 + 2] = 0.6 - frac * 18;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, [localFrame, photonX, photonY]);

  return (
    <group>
      {/* Streaming 3D space stars */}
      <points geometry={movingStars}>
        <pointsMaterial
          size={0.22}
          map={sprite}
          vertexColors
          transparent
          opacity={0.88}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Luminous Volumetric Photon Core & Diagonal Relativistic Beam */}
      <group position={[photonX, photonY, 0.6]} rotation={[0.08, -0.18, 0.24]}>
        {/* White-hot soft core */}
        <mesh scale={pulse} material={coreGlowMat}>
          <sphereGeometry args={[0.24, 32, 32]} />
        </mesh>
        {/* Warm inner aura */}
        <mesh scale={pulse * 1.45} material={warmHaloMat}>
          <sphereGeometry args={[0.45, 32, 32]} />
        </mesh>
        {/* Wide soft celestial cyan outer glow (zero hard edge!) */}
        <mesh scale={pulse * 1.85} material={outerGlowMat}>
          <sphereGeometry args={[0.82, 32, 32]} />
        </mesh>
        {/* Smoothly fading volumetric light-beam cone */}
        <mesh
          position={[0, 0, -9.2]}
          rotation={[Math.PI / 2, 0, 0]}
          material={beamMat}
        >
          <cylinderGeometry args={[0.06, 0.55, 18.4, 32, 1, true]} />
        </mesh>
      </group>

      {/* Sparkling photon wake particles */}
      <points geometry={trailGeo}>
        <pointsMaterial
          size={0.16}
          map={sprite}
          color="#bae6fd"
          transparent
          opacity={0.78}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
};

export const LightBeamTravel3D: React.FC<{ localFrame: number }> = ({
  localFrame,
}) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={{ position: [0.25, 0.1, 6.2], fov: 55 }}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      gl={{ alpha: true, antialias: true }}
    >
      <LightBeamInner localFrame={localFrame} />
    </ThreeCanvas>
  );
};

/* ============================================================================
 * 4. 3D SUPERNOVA EXPLOSION (Scene 3B: Star Collapse -> Volumetric Detonation)
 * ============================================================================ */
const SupernovaInner: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  const sprite = useMemo(() => createGlowSpriteTexture(), []);
  // Detonation happens right around localFrame = 72 (matches "explodiram"!)
  const detFrame = 72;
  const tSinceBoom = localFrame - detFrame;

  const starCoreMat = useMemo(
    () => createVolumetricGlowMaterial("#ffffff", 1.5, 1.0),
    []
  );
  const starAuraMat = useMemo(
    () => createVolumetricGlowMaterial("#38bdf8", 3.2, 0.85),
    []
  );

  // Deterministic 480 ejecta particles
  const ejectaMeta = useMemo(() => {
    const rng = mulberry32(10540704); // Year 1054 Crab Supernova!
    const dirs: [number, number, number, number, number][] = [];
    for (let i = 0; i < 480; i++) {
      const u = rng();
      const v = rng();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const speed = 0.45 + Math.pow(rng(), 0.55) * 1.45;
      const hueType = rng();
      dirs.push([
        Math.sin(phi) * Math.cos(theta),
        Math.sin(phi) * Math.sin(theta),
        Math.cos(phi),
        speed,
        hueType,
      ]);
    }
    return dirs;
  }, []);

  const ejectaGeo = useMemo(() => {
    const n = ejectaMeta.length;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const expand =
      tSinceBoom <= 0 ? 0.01 : Math.pow(tSinceBoom / 22, 0.68) * 1.85;

    for (let i = 0; i < n; i++) {
      const [dx, dy, dz, spd, ht] = ejectaMeta[i];
      const r = expand * spd;
      pos[i * 3] = dx * r;
      pos[i * 3 + 1] = dy * r;
      pos[i * 3 + 2] = dz * r;

      if (ht < 0.38) {
        col[i * 3] = 0.48;
        col[i * 3 + 1] = 0.86;
        col[i * 3 + 2] = 1.0;
      } else if (ht < 0.74) {
        col[i * 3] = 1.0;
        col[i * 3 + 1] = 0.88;
        col[i * 3 + 2] = 0.58;
      } else {
        col[i * 3] = 1.0;
        col[i * 3 + 1] = 0.44;
        col[i * 3 + 2] = 0.28;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [ejectaMeta, tSinceBoom]);

  // Star radius: unstable pulse -> sharp collapse -> explosive shockwave
  const preStarRadius =
    localFrame < detFrame - 14
      ? 0.92 + 0.08 * Math.sin(localFrame * 0.45)
      : localFrame < detFrame
        ? interpolate(localFrame, [detFrame - 14, detFrame], [0.95, 0.16])
        : 0.01;

  const shockScale =
    tSinceBoom > 0 ? Math.min(2.9, Math.pow(tSinceBoom / 18, 0.62) * 1.95) : 0.001;
  const shockOpacity =
    tSinceBoom > 0
      ? interpolate(tSinceBoom, [0, 8, 70, 145], [0.95, 0.72, 0.25, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  const ejectaOpacity =
    tSinceBoom > 0
      ? interpolate(tSinceBoom, [0, 10, 110, 195], [0, 0.96, 0.72, 0.22], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  const shellCyanMat = useMemo(
    () => createShockwaveShellMaterial("#7dd3fc", shockOpacity),
    [shockOpacity]
  );
  const shellGoldMat = useMemo(
    () => createShockwaveShellMaterial("#fde68a", shockOpacity * 0.8),
    [shockOpacity]
  );
  const remnantCoreMat = useMemo(
    () =>
      createVolumetricGlowMaterial(
        "#e0f2fe",
        2.6,
        interpolate(tSinceBoom, [0, 35, 160], [1.0, 0.75, 0.35], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      ),
    [tSinceBoom]
  );

  return (
    <group position={[0, 0.2, 0]} rotation={[0.25, localFrame * 0.004, 0.12]}>
      {/* Pre-explosion unstable blue-white supergiant (volumetric soft glow!) */}
      {localFrame < detFrame && (
        <>
          <mesh scale={preStarRadius * 1.1} material={starCoreMat}>
            <sphereGeometry args={[1, 48, 48]} />
          </mesh>
          <mesh scale={preStarRadius * 2.1} material={starAuraMat}>
            <sphereGeometry args={[1, 32, 32]} />
          </mesh>
        </>
      )}

      {/* Expanding Soft Volumetric 3D Shockwave Shells (zero hard edges!) */}
      {tSinceBoom > 0 && (
        <>
          <mesh scale={shockScale} material={shellCyanMat}>
            <sphereGeometry args={[1, 48, 48]} />
          </mesh>
          <mesh scale={shockScale * 0.78} material={shellGoldMat}>
            <sphereGeometry args={[1, 48, 48]} />
          </mesh>
          {/* Soft glowing pulsar/neutron-star core remnant */}
          <mesh
            scale={interpolate(tSinceBoom, [0, 22, 130], [1.6, 0.55, 0.38], {
              extrapolateRight: "clamp",
            })}
            material={remnantCoreMat}
          >
            <sphereGeometry args={[1, 32, 32]} />
          </mesh>
          {/* 3D Ejecta Debris Cloud */}
          <points geometry={ejectaGeo}>
            <pointsMaterial
              size={0.28}
              map={sprite}
              vertexColors
              transparent
              opacity={ejectaOpacity}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </points>
        </>
      )}
    </group>
  );
};

export const Supernova3DExplosion: React.FC<{ localFrame: number }> = ({
  localFrame,
}) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={{ position: [0, 0, 8.5], fov: 50 }}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      gl={{ alpha: true, antialias: true }}
    >
      <SupernovaInner localFrame={localFrame} />
    </ThreeCanvas>
  );
};
