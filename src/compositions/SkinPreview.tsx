import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useVoxelAssets } from "../voxel/assets";
import { REST, VoxelCharacter, type Joints } from "../voxel/VoxelCharacter";

export type SkinPreviewProps = {
  leftSkin?: string;
  leftLabel?: string;
  rightSkin?: string;
  rightLabel?: string;
};

const PREVIEW_JOINTS_LEFT: Joints = {
  ...REST,
  headYaw: -0.1,
  headPitch: 0.03,
  armLPitch: 0.08,
  armRPitch: -0.06,
  armLRoll: 0.08,
  armRRoll: 0.08,
  legLPitch: 0.05,
  legRPitch: -0.05,
};

const PREVIEW_JOINTS_RIGHT: Joints = {
  ...REST,
  headYaw: 0.08,
  headPitch: 0.02,
  armLPitch: -0.05,
  armRPitch: 0.06,
  armLRoll: 0.06,
  armRRoll: 0.06,
  legLPitch: -0.04,
  legRPitch: 0.04,
};

const PreviewCamera: React.FC = () => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  camera.position.set(0, 1.38, 6.2);
  camera.fov = 30;
  camera.near = 0.1;
  camera.far = 100;
  camera.lookAt(0, 1.0, 0);
  camera.updateProjectionMatrix();
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.08;
  return null;
};

const Pedestal: React.FC<{ x: number; radius?: number }> = ({ x, radius = 0.62 }) => (
  <group position={[x, -0.04, 0]}>
    <mesh receiveShadow>
      <cylinderGeometry args={[radius, radius * 1.08, 0.08, 32]} />
      <meshStandardMaterial color="#2a3245" roughness={0.6} metalness={0.2} />
    </mesh>
    <mesh position={[0, 0.042, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[radius * 0.92, radius * 0.98, 32]} />
      <meshBasicMaterial color="#6782b8" transparent opacity={0.45} />
    </mesh>
  </group>
);

export const SkinPreview: React.FC<SkinPreviewProps> = ({
  leftSkin = "voxel-assets/entity/player/slim/lucy_gray.png",
  leftLabel = "LUCY GRAY · slim (3px)",
  rightSkin = "voxel-assets/entity/player/wide/snow_capitol.png",
  rightLabel = "SNOW CAPITOL · wide (4px)",
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const ready = useVoxelAssets([leftSkin, rightSkin]);

  // Frame 0 = ângulos 3/4 ideais para validação estática; ao longo do clipe gira 360°
  const spin = (frame / Math.max(1, durationInFrames)) * Math.PI * 2;

  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 50% 35%, #273149 0%, #151a27 62%, #0e121b 100%)",
        fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
      }}
    >
      {/* Cabeçalho discreto */}
      <div
        style={{
          position: "absolute",
          top: 28,
          left: 44,
          right: 44,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          zIndex: 10,
          pointerEvents: "none",
        }}
      >
        <div style={{ color: "#e8eefc", fontSize: 22, fontWeight: 700, letterSpacing: "0.08em" }}>
          VOXEL CHARACTER PREVIEW · UV 64×64 (THREE.NearestFilter)
        </div>
        <div
          style={{
            color: "#9cb0d8",
            fontSize: 15,
            fontWeight: 600,
            padding: "6px 14px",
            borderRadius: 999,
            background: "rgba(255,255,255,0.07)",
            border: "1px solid rgba(255,255,255,0.12)",
          }}
        >
          Frente 3/4 + Costas 3/4
        </div>
      </div>

      {ready && (
        <ThreeCanvas width={width} height={height} shadows dpr={1}>
          <PreviewCamera />

          {/* Iluminação clara de estúdio (sem estourar pixel-art) */}
          <ambientLight intensity={0.72} color="#ffffff" />
          <hemisphereLight args={["#eef4ff", "#3a4052", 0.75]} />
          <directionalLight
            position={[4, 6, 5]}
            intensity={1.35}
            color="#fff9ef"
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <directionalLight position={[-4.5, 4, 3.5]} intensity={0.68} color="#d9e8ff" />
          <directionalLight position={[0, 3.5, -5]} intensity={0.62} color="#ffe8d2" />

          {/* Chão sutil */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]} receiveShadow>
            <planeGeometry args={[24, 14]} />
            <meshStandardMaterial color="#181e2c" roughness={0.9} metalness={0.05} />
          </mesh>

          {/* Lado Esquerdo: Lucy Gray (Frente 3/4 + Costas 3/4) */}
          <Pedestal x={-2.15} />
          <VoxelCharacter
            skinPath={leftSkin}
            position={[-2.15, 0, 0.15]}
            yaw={0.45 + spin}
            joints={PREVIEW_JOINTS_LEFT}
          />
          <Pedestal x={-0.88} radius={0.5} />
          <VoxelCharacter
            skinPath={leftSkin}
            position={[-0.88, 0, -0.25]}
            yaw={Math.PI - 0.52 + spin}
            scale={0.92}
            joints={PREVIEW_JOINTS_LEFT}
          />

          {/* Lado Direito: Snow Capitol (Frente 3/4 + Costas 3/4) */}
          <Pedestal x={0.88} />
          <VoxelCharacter
            skinPath={rightSkin}
            position={[0.88, 0, 0.15]}
            yaw={-0.45 + spin}
            joints={PREVIEW_JOINTS_RIGHT}
          />
          <Pedestal x={2.15} radius={0.5} />
          <VoxelCharacter
            skinPath={rightSkin}
            position={[2.15, 0, -0.25]}
            yaw={Math.PI + 0.52 + spin}
            scale={0.92}
            joints={PREVIEW_JOINTS_RIGHT}
          />
        </ThreeCanvas>
      )}

      {/* Legendas inferiores */}
      <div
        style={{
          position: "absolute",
          bottom: 32,
          left: 60,
          right: 60,
          display: "flex",
          justifyContent: "space-between",
          zIndex: 10,
          pointerEvents: "none",
        }}
      >
        {[
          { title: leftLabel, path: leftSkin },
          { title: rightLabel, path: rightSkin },
        ].map((item) => (
          <div
            key={item.path}
            style={{
              width: "44%",
              textAlign: "center",
              padding: "14px 20px",
              borderRadius: 14,
              background: "rgba(15, 20, 32, 0.78)",
              border: "1px solid rgba(160, 185, 235, 0.22)",
              backdropFilter: "blur(10px)",
            }}
          >
            <div style={{ color: "#f4f7ff", fontSize: 22, fontWeight: 700, letterSpacing: "0.04em" }}>
              {item.title}
            </div>
            <div style={{ color: "#8fa4cc", fontSize: 14, marginTop: 4, fontFamily: "ui-monospace, Consolas, monospace" }}>
              {item.path}
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
