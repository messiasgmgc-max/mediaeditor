import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";

export interface IPhone16ProStageProps {
  /** 0..1 intensity of hero 3D iPhone centerpiece */
  heroPresence?: number;
  /** Accent tint shift across scenes */
  accentHex?: string;
  /** Customizable mobile screen brand header */
  brandName?: string;
  brandSubtitle?: string;
  brandInitials?: string;
  primaryMetricLabel?: string;
  primaryMetricValue?: string;
  ctaLabel?: string;
  filterPills?: [string, string, string];
  miniKpis?: [{ title: string; value: string }, { title: string; value: string }];
  featureRows?: [
    { name: string; sub: string; tag: string },
    { name: string; sub: string; tag: string },
    { name: string; sub: string; tag: string },
  ];
  dockLabels?: [string, string, string, string];
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/**
 * Generates an exact 1:1 aspect-ratio (780x1676 -> 0.4654, matching screenW=1.55 / screenH=3.33)
 * retina OLED CanvasTexture with Dynamic Island, iOS status bar, and clean Liquid Glass app UI.
 */
function createMobileScreenTexture(opts: {
  brandName: string;
  brandSubtitle: string;
  brandInitials: string;
  primaryMetricLabel: string;
  primaryMetricValue: string;
  ctaLabel: string;
  filterPills: [string, string, string];
  miniKpis: [{ title: string; value: string }, { title: string; value: string }];
  featureRows: [
    { name: string; sub: string; tag: string },
    { name: string; sub: string; tag: string },
    { name: string; sub: string; tag: string },
  ];
  dockLabels: [string, string, string, string];
}): THREE.CanvasTexture {
  const W = 780;
  const H = 1676;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const rrect = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
    };

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#050B18");
    bg.addColorStop(0.45, "#071024");
    bg.addColorStop(1, "#040814");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const topGlow = ctx.createRadialGradient(W * 0.5, 190, 20, W * 0.5, 190, 440);
    topGlow.addColorStop(0, "rgba(37, 99, 235, 0.26)");
    topGlow.addColorStop(1, "rgba(37, 99, 235, 0)");
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, W, 620);

    // iOS Status Bar + Dynamic Island
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "700 28px 'Inter', 'Segoe UI', sans-serif";
    ctx.fillText("9:41", 56, 76);

    ctx.fillStyle = "#000000";
    rrect(W / 2 - 114, 38, 228, 56, 28);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const lensGrad = ctx.createRadialGradient(W / 2 + 64, 66, 2, W / 2 + 64, 66, 13);
    lensGrad.addColorStop(0, "#38BDF8");
    lensGrad.addColorStop(0.45, "#1E3A8A");
    lensGrad.addColorStop(1, "#020617");
    ctx.fillStyle = lensGrad;
    ctx.beginPath();
    ctx.arc(W / 2 + 64, 66, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#F8FAFC";
    for (let i = 0; i < 4; i++) {
      const bh = 10 + i * 4;
      rrect(584 + i * 9, 76 - bh, 6, bh, 2);
      ctx.fill();
    }
    ctx.font = "700 23px 'Inter', 'Segoe UI', sans-serif";
    ctx.fillText("5G", 628, 75);
    ctx.strokeStyle = "rgba(248,250,252,0.78)";
    ctx.lineWidth = 2.4;
    rrect(672, 56, 46, 22, 6);
    ctx.stroke();
    ctx.fillStyle = "#34D399";
    rrect(676, 60, 36, 14, 3);
    ctx.fill();
    ctx.fillStyle = "rgba(248,250,252,0.78)";
    rrect(721, 62, 4, 10, 2);
    ctx.fill();

    // App Header
    const pcGrad = ctx.createLinearGradient(44, 132, 124, 212);
    pcGrad.addColorStop(0, "#2563EB");
    pcGrad.addColorStop(1, "#06B6D4");
    ctx.fillStyle = pcGrad;
    ctx.beginPath();
    ctx.arc(84, 172, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 30px 'Inter', 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(opts.brandInitials, 84, 183);
    ctx.textAlign = "left";

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 34px 'Inter', 'Segoe UI', sans-serif";
    ctx.fillText(opts.brandName, 142, 166);
    ctx.fillStyle = "#60A5FA";
    ctx.font = "600 22px 'Inter', 'Segoe UI', sans-serif";
    ctx.fillText(opts.brandSubtitle, 142, 198);

    ctx.fillStyle = "rgba(16, 185, 129, 0.14)";
    rrect(564, 146, 168, 52, 26);
    ctx.fill();
    ctx.strokeStyle = "rgba(52, 211, 153, 0.52)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#34D399";
    ctx.beginPath();
    ctx.arc(596, 172, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "700 23px 'Inter', 'Segoe UI', sans-serif";
    ctx.fillText("Online", 616, 180);

    // Filter Pills
    const pills = [
      { label: opts.filterPills[0], x: 44, w: 196, active: true },
      { label: opts.filterPills[1], x: 254, w: 215, active: false },
      { label: opts.filterPills[2], x: 483, w: 196, active: false },
    ];
    pills.forEach((p) => {
      ctx.fillStyle = p.active ? "#2563EB" : "rgba(30, 41, 59, 0.65)";
      rrect(p.x, 242, p.w, 60, 30);
      ctx.fill();
      ctx.strokeStyle = p.active ? "rgba(147, 197, 253, 0.5)" : "rgba(255,255,255,0.1)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = p.active ? "#FFFFFF" : "#CBD5E1";
      ctx.font = p.active ? "700 23px 'Inter', 'Segoe UI', sans-serif" : "600 22px 'Inter', 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(p.label, p.x + p.w / 2, 280);
    });
    ctx.textAlign = "left";

    // Hero KPI Card
    const cardGrad = ctx.createLinearGradient(44, 336, 736, 740);
    cardGrad.addColorStop(0, "rgba(15, 23, 42, 0.92)");
    cardGrad.addColorStop(1, "rgba(9, 15, 32, 0.96)");
    ctx.fillStyle = cardGrad;
    rrect(44, 336, 692, 396, 34);
    ctx.fill();
    ctx.strokeStyle = "rgba(59, 130, 246, 0.34)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#93C5FD";
    ctx.font = "700 23px 'Inter', 'Segoe UI', sans-serif";
    ctx.fillText(opts.primaryMetricLabel.toUpperCase(), 78, 398);

    ctx.fillStyle = "#040915";
    rrect(74, 426, 632, 134, 26);
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.38)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#67E8F9";
    ctx.font = "900 62px 'Inter', 'Segoe UI', sans-serif";
    ctx.fillText(opts.primaryMetricValue, 108, 514);

    // Mini sparkline
    ctx.strokeStyle = "#34D399";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(86, 674);
    ctx.lineTo(192, 652);
    ctx.lineTo(310, 664);
    ctx.lineTo(438, 622);
    ctx.lineTo(564, 634);
    ctx.lineTo(688, 590);
    ctx.stroke();

    // Two feature chips
    const drawMiniCard = (x: number, title: string, val: string, color: string) => {
      ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
      rrect(x, 764, 336, 168, 28);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = "#94A3B8";
      ctx.font = "700 21px 'Inter', 'Segoe UI', sans-serif";
      ctx.fillText(title, x + 28, 820);
      ctx.fillStyle = color;
      ctx.font = "900 44px 'Inter', 'Segoe UI', sans-serif";
      ctx.fillText(val, x + 28, 892);
    };
    drawMiniCard(44, opts.miniKpis[0].title, opts.miniKpis[0].value, "#38BDF8");
    drawMiniCard(400, opts.miniKpis[1].title, opts.miniKpis[1].value, "#34D399");

    // Emerald Action Button
    const ctaGrad = ctx.createLinearGradient(44, 968, 736, 1062);
    ctaGrad.addColorStop(0, "#10B981");
    ctaGrad.addColorStop(1, "#059669");
    ctx.fillStyle = ctaGrad;
    rrect(44, 968, 692, 92, 28);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 28px 'Inter', 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(opts.ctaLabel, W / 2, 1024);
    ctx.textAlign = "left";

    // Feature rows
    const rows = opts.featureRows;
    rows.forEach((row, idx) => {
      const ry = 1100 + idx * 116;
      ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
      rrect(44, ry, 692, 96, 24);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.09)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 25px 'Inter', 'Segoe UI', sans-serif";
      ctx.fillText(row.name, 74, ry + 42);
      ctx.fillStyle = "#94A3B8";
      ctx.font = "600 20px 'Inter', 'Segoe UI', sans-serif";
      ctx.fillText(row.sub, 74, ry + 74);

      ctx.fillStyle = "rgba(16, 185, 129, 0.16)";
      rrect(562, ry + 23, 148, 50, 16);
      ctx.fill();
      ctx.fillStyle = "#34D399";
      ctx.font = "800 20px 'Inter', 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(row.tag, 636, ry + 55);
      ctx.textAlign = "left";
    });

    // Bottom Dock
    ctx.fillStyle = "rgba(7, 13, 28, 0.96)";
    rrect(28, 1496, W - 56, 120, 34);
    ctx.fill();
    ctx.strokeStyle = "rgba(59, 130, 246, 0.34)";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    const navLabels = [opts.dockLabels[0], opts.dockLabels[1], "", opts.dockLabels[2], opts.dockLabels[3]];
    navLabels.forEach((lbl, idx) => {
      const nx = 96 + idx * 147;
      if (idx === 2) {
        const fabGrad = ctx.createLinearGradient(nx - 46, 1474, nx + 46, 1574);
        fabGrad.addColorStop(0, "#3B82F6");
        fabGrad.addColorStop(1, "#06B6D4");
        ctx.fillStyle = fabGrad;
        rrect(nx - 48, 1474, 96, 96, 28);
        ctx.fill();
        ctx.strokeStyle = "#071024";
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "900 32px 'Inter', 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("▶", nx + 3, 1534);
      } else {
        ctx.fillStyle = idx === 0 ? "#38BDF8" : "#94A3B8";
        ctx.beginPath();
        ctx.arc(nx, 1538, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "600 20px 'Inter', 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(lbl, nx, 1588);
      }
    });
    ctx.textAlign = "left";

    // iOS Home Indicator
    ctx.fillStyle = "rgba(248, 250, 252, 0.72)";
    rrect(W / 2 - 120, 1638, 240, 10, 5);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

const IPhone16ProMesh: React.FC<{
  frame: number;
  presence: number;
  isVertical: boolean;
  screenTex: THREE.Texture;
}> = ({ frame, presence, isVertical, screenTex }) => {
  const geometries = useMemo(() => {
    const W = 1.66;
    const H = 3.44;
    const R = 0.28;

    const bodyShape = createRoundedRectShape(W, H, R);
    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelSegments: 8,
      steps: 1,
      bevelSize: 0.042,
      bevelThickness: 0.042,
      curveSegments: 32,
    });
    bodyGeo.center();

    const bezelW = W - 0.015;
    const bezelH = H - 0.015;
    const bezelGeo = new THREE.ShapeGeometry(
      createRoundedRectShape(bezelW, bezelH, R - 0.008),
      32
    );

    const screenW = W - 0.11;
    const screenH = H - 0.11;
    const screenGeo = new THREE.ShapeGeometry(
      createRoundedRectShape(screenW, screenH, R - 0.055),
      32
    );
    const posAttr = screenGeo.attributes.position;
    const uvs = new Float32Array(posAttr.count * 2);
    for (let i = 0; i < posAttr.count; i++) {
      uvs[i * 2] = (posAttr.getX(i) + screenW / 2) / screenW;
      uvs[i * 2 + 1] = (posAttr.getY(i) + screenH / 2) / screenH;
    }
    screenGeo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));

    const backGlassGeo = new THREE.ShapeGeometry(
      createRoundedRectShape(W - 0.05, H - 0.05, R - 0.02),
      24
    );

    const camPlateGeo = new THREE.ExtrudeGeometry(
      createRoundedRectShape(0.76, 0.78, 0.16),
      {
        depth: 0.036,
        bevelEnabled: true,
        bevelSegments: 5,
        steps: 1,
        bevelSize: 0.016,
        bevelThickness: 0.016,
        curveSegments: 16,
      }
    );
    camPlateGeo.center();

    return { bodyGeo, bezelGeo, screenGeo, backGlassGeo, camPlateGeo };
  }, []);

  const rotY = -0.28 + Math.sin(frame / 68) * 0.36;
  const rotX = 0.05 + Math.cos(frame / 88) * 0.05;
  const floatY = Math.sin(frame / 46) * 0.12;

  const posX = isVertical
    ? interpolate(presence, [0.25, 1], [3.8, 0])
    : interpolate(presence, [0.25, 1], [4.9, 2.35]);
  const posY = isVertical
    ? interpolate(presence, [0.25, 1], [4.0, 1.08]) + floatY
    : floatY;
  const posZ = interpolate(presence, [0.25, 1], [-5.5, -1.35]);
  const scale = interpolate(presence, [0.25, 1], [0.42, isVertical ? 0.78 : 1.02]);

  return (
    <group
      position={[posX, posY, posZ]}
      rotation={[rotX, rotY, -0.04]}
      scale={[scale, scale, scale]}
    >
      <mesh geometry={geometries.bodyGeo}>
        <meshStandardMaterial color="#64748B" metalness={0.92} roughness={0.2} />
      </mesh>
      <mesh geometry={geometries.bezelGeo} position={[0, 0, 0.1035]}>
        <meshPhysicalMaterial
          color="#02040A"
          metalness={0.12}
          roughness={0.08}
          clearcoat={1}
          clearcoatRoughness={0.04}
        />
      </mesh>
      <mesh geometry={geometries.screenGeo} position={[0, 0, 0.1055]}>
        <meshPhysicalMaterial
          map={screenTex}
          emissiveMap={screenTex}
          emissive="#ffffff"
          emissiveIntensity={0.48 * Math.max(0.35, presence)}
          metalness={0.06}
          roughness={0.05}
          clearcoat={1}
          clearcoatRoughness={0.03}
        />
      </mesh>
      <mesh
        geometry={geometries.backGlassGeo}
        position={[0, 0, -0.103]}
        rotation={[0, Math.PI, 0]}
      >
        <meshPhysicalMaterial
          color="#111827"
          metalness={0.35}
          roughness={0.38}
          clearcoat={0.4}
        />
      </mesh>

      {/* Side Titanium Buttons */}
      <mesh position={[-0.885, 0.88, 0]}>
        <boxGeometry args={[0.032, 0.16, 0.06]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.95} roughness={0.18} />
      </mesh>
      <mesh position={[-0.885, 0.54, 0]}>
        <boxGeometry args={[0.032, 0.28, 0.06]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.95} roughness={0.18} />
      </mesh>
      <mesh position={[-0.885, 0.18, 0]}>
        <boxGeometry args={[0.032, 0.28, 0.06]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.95} roughness={0.18} />
      </mesh>
      <mesh position={[0.885, 0.44, 0]}>
        <boxGeometry args={[0.032, 0.42, 0.06]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.95} roughness={0.18} />
      </mesh>

      {/* Rear Triple-Camera Plateau */}
      <group position={[-0.36, 1.12, -0.12]}>
        <mesh geometry={geometries.camPlateGeo}>
          <meshPhysicalMaterial
            color="#1E293B"
            metalness={0.65}
            roughness={0.18}
            clearcoat={0.9}
          />
        </mesh>
        {[
          [-0.17, 0.18],
          [-0.17, -0.18],
          [0.17, 0.0],
        ].map(([cx, cy], idx) => (
          <group key={idx} position={[cx, cy, -0.045]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.145, 0.15, 0.045, 32]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.96} roughness={0.14} />
            </mesh>
            <mesh position={[0, 0, -0.024]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.11, 0.11, 0.01, 28]} />
              <meshPhysicalMaterial
                color="#09152B"
                metalness={0.9}
                roughness={0.04}
                clearcoat={1}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

const LiquidGlassOrbitals: React.FC<{ frame: number; accentHex: string }> = ({
  frame,
  accentHex,
}) => {
  const slabs = useMemo(
    () => [
      { pos: [-3.5, 1.6, -4.4] as [number, number, number], size: [1.65, 1.0, 0.07] as [number, number, number], speed: 0.007, phase: 0.2 },
      { pos: [3.7, -1.5, -4.7] as [number, number, number], size: [1.85, 1.05, 0.07] as [number, number, number], speed: -0.005, phase: 1.8 },
      { pos: [-2.7, -2.2, -3.9] as [number, number, number], size: [1.25, 0.82, 0.07] as [number, number, number], speed: 0.006, phase: 3.1 },
    ],
    []
  );

  const ringRotZ = frame * 0.0032;
  const ringRotX = 1.18 + Math.sin(frame / 110) * 0.09;

  return (
    <group>
      <mesh position={[0, 0, -5.8]} rotation={[ringRotX, 0.24, ringRotZ]}>
        <torusGeometry args={[3.45, 0.024, 24, 140]} />
        <meshStandardMaterial
          color={accentHex}
          emissive={accentHex}
          emissiveIntensity={1.5}
          metalness={0.85}
          roughness={0.12}
          transparent
          opacity={0.58}
        />
      </mesh>
      <mesh position={[0, 0, -6.3]} rotation={[ringRotX - 0.34, -0.34, -ringRotZ * 0.7]}>
        <torusGeometry args={[4.2, 0.014, 16, 140]} />
        <meshStandardMaterial
          color="#cbd5e1"
          emissive="#60a5fa"
          emissiveIntensity={0.55}
          transparent
          opacity={0.28}
        />
      </mesh>
      {slabs.map((s, idx) => (
        <mesh
          key={idx}
          position={[
            s.pos[0] + Math.sin(frame / 90 + s.phase) * 0.26,
            s.pos[1] + Math.cos(frame / 80 + s.phase) * 0.22,
            s.pos[2],
          ]}
          rotation={[
            0.22 + Math.sin(frame / 120 + s.phase) * 0.14,
            frame * s.speed + s.phase,
            0.1,
          ]}
        >
          <boxGeometry args={s.size} />
          <meshPhysicalMaterial
            color="#93c5fd"
            metalness={0.18}
            roughness={0.1}
            transparent
            opacity={0.15}
            clearcoat={1}
          />
        </mesh>
      ))}
    </group>
  );
};

export const IPhone16ProStage: React.FC<IPhone16ProStageProps> = ({
  heroPresence = 0.85,
  accentHex = "#3b82f6",
  brandName = "Lumina Studio",
  brandSubtitle = "3D Video Engine",
  brandInitials = "LS",
  primaryMetricLabel = "Render Engine • Full HD",
  primaryMetricValue = "60 FPS 3D",
  ctaLabel = "Exportar 16:9 & 9:16",
  filterPills = ["Visão Geral", "16:9 Keynote", "9:16 Reels"],
  miniKpis = [
    { title: "MOTOR 3D + VIDRO", value: "60 FPS" },
    { title: "MASTERIZAÇÃO", value: "-14 LUFS" },
  ],
  featureRows = [
    { name: "Keynote 3D • 16:9", sub: "1920×1080 • H.264 CRF 18", tag: "PRONTO" },
    { name: "Reels / TikTok • 9:16", sub: "1080×1920 • Legenda IA", tag: "PRONTO" },
    { name: "Pack SFX Analógico", sub: "48kHz Stereo • Sem Copyright", tag: "ATIVO" },
  ],
  dockLabels = ["Studio", "3D", "Áudio", "Render"],
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isVertical = height > width;

  const screenTex = useMemo(
    () =>
      createMobileScreenTexture({
        brandName,
        brandSubtitle,
        brandInitials,
        primaryMetricLabel,
        primaryMetricValue,
        ctaLabel,
        filterPills,
        miniKpis,
        featureRows,
        dockLabels,
      }),
    [
      brandName,
      brandSubtitle,
      brandInitials,
      primaryMetricLabel,
      primaryMetricValue,
      ctaLabel,
      filterPills,
      miniKpis,
      featureRows,
      dockLabels,
    ]
  );

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ fov: 36, position: [0, 0, 7.2] }}
        gl={{
          antialias: true,
          alpha: true,
          toneMapping: THREE.ACESFilmicToneMapping,
        }}
      >
        <ambientLight intensity={0.55} color="#dbeafe" />
        <directionalLight position={[5, 6, 6]} intensity={2.2} color="#ffffff" />
        <pointLight position={[-5, 3, 3]} intensity={2.8} color="#3b82f6" />
        <pointLight position={[4.5, -2.5, 3.5]} intensity={2.0} color="#34d399" />
        <pointLight position={[0, 4.5, -2]} intensity={1.8} color="#a5b4fc" />

        <LiquidGlassOrbitals frame={frame} accentHex={accentHex} />
        <IPhone16ProMesh
          frame={frame}
          presence={heroPresence}
          isVertical={isVertical}
          screenTex={screenTex}
        />
      </ThreeCanvas>
    </div>
  );
};
