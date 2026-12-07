import React from "react";
import { spring } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { V3 } from "./VoxelCharacter";

/** Presets de câmera do clipe voxel. Todos seguem o casal (`focus`). */
export type CameraPreset = "orbit" | "top_down_heart" | "vertical_pan" | "close_up";

export const CAMERA_PRESETS: CameraPreset[] = ["orbit", "top_down_heart", "vertical_pan", "close_up"];

export type CameraShot = { position: V3; target: V3; up: V3; fov: number };

export type CameraContext = {
  /** quadro dentro da cena */
  frame: number;
  fps: number;
  durationInFrames: number;
  /** centro do casal */
  focus: V3;
  /** largura / altura do vídeo */
  aspect: number;
  beat: number;
  hints: { orbitArc: number; panFromY: number; frontal: boolean };
};

const RAD = Math.PI / 180;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Distância para caber `largura` x `altura` na tela. */
const enquadrar = (largura: number, altura: number, fov: number, aspecto: number) => {
  const tg = Math.tan((fov * RAD) / 2);
  return Math.max(largura / 2 / (tg * aspecto), altura / 2 / tg);
};

export function cameraFor(preset: CameraPreset, ctx: CameraContext): CameraShot {
  const { frame, fps, durationInFrames, focus, aspect, beat, hints } = ctx;
  const t = frame / fps;
  // avanço da cena com entrada e saída suaves (mola sem quique esticada na duração)
  const e = spring({ frame, fps, config: { damping: 200 }, durationInFrames: Math.max(2, durationInFrames) });
  const pulso = 1 - beat * 0.012;
  // respiro de "câmera na mão", bem leve
  const mao: V3 = [Math.sin(t * 0.9) * 0.035, Math.sin(t * 1.3 + 1) * 0.025, 0];
  const [fx, fy, fz] = focus;
  let tipo = preset;
  if (hints.frontal && tipo === "top_down_heart") tipo = "close_up"; // a maquete tem teto

  if (tipo === "top_down_heart") {
    const fov = 40;
    const d = enquadrar(9, aspect < 1 ? 13 : 9.6, fov, aspect) * mix(1.16, 1, e) * pulso;
    const rola = Math.sin(t * 0.35) * 0.1;
    return { position: [fx, fy + d, fz + 0.001], target: [fx, fy, fz], up: [Math.sin(rola), 0, -Math.cos(rola)], fov };
  }

  if (tipo === "vertical_pan") {
    const fov = 38;
    const chegada = spring({ frame, fps, config: { damping: 200 }, durationInFrames: Math.max(2, Math.round(durationInFrames * 0.8)) });
    const d = (hints.frontal ? enquadrar(12, 5.4, fov, aspect) : enquadrar(6.4, 5.8, fov, aspect)) * pulso;
    const deY = hints.frontal ? hints.panFromY : fy + hints.panFromY;
    const y = mix(deY, fy + 1.6, chegada);
    const ang = hints.frontal ? Math.sin(t * 0.4) * 0.05 : mix(-0.3, 0.15, e);
    return {
      position: [fx + Math.sin(ang) * d + mao[0], y + (hints.frontal ? 0 : 0.5) + mao[1], fz + Math.cos(ang) * d],
      target: [fx, y, fz],
      up: [0, 1, 0],
      fov,
    };
  }

  if (tipo === "close_up") {
    const fov = 28;
    const d = enquadrar(hints.frontal ? 5 : 3.5, aspect < 1 ? 4.4 : 3.3, fov, aspect) * mix(1.12, 1, e) * pulso;
    const ang = mix(0.3, -0.22, e) * (hints.frontal ? 0.4 : 1);
    const alvoY = fy + (aspect < 1 ? 1.75 : 1.5);
    return {
      position: [fx + Math.sin(ang) * d + mao[0], alvoY + 0.25 + mao[1], fz + Math.cos(ang) * d],
      target: [fx, alvoY, fz],
      up: [0, 1, 0],
      fov,
    };
  }

  // orbit
  const fov = 40;
  const d = (hints.frontal ? enquadrar(12, 5.6, fov, aspect) : enquadrar(6.4, aspect < 1 ? 7 : 6, fov, aspect)) * mix(1.14, 1, e) * pulso;
  const ang = mix(-hints.orbitArc / 2, hints.orbitArc / 2, e);
  const alvoY = fy + (aspect < 1 ? 2.1 : 1.75);
  return {
    position: [fx + Math.sin(ang) * d + mao[0], alvoY + mix(1.5, 0.5, e) + mao[1], fz + Math.cos(ang) * d],
    target: [fx, alvoY, fz],
    up: [0, 1, 0],
    fov,
  };
}

/** Mistura duas tomadas (para emendar cenas no mesmo cenário sem corte). */
export function blendShots(de: CameraShot, para: CameraShot, k: number): CameraShot {
  const v = (a: V3, b: V3): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
  return { position: v(de.position, para.position), target: v(de.target, para.target), up: v(de.up, para.up), fov: mix(de.fov, para.fov, k) };
}

/** Base da câmera e tamanho do que ela enxerga na distância do alvo. */
export function shotFrame(shot: CameraShot, aspect: number) {
  const pos = new THREE.Vector3(...shot.position);
  const frente = new THREE.Vector3(...shot.target).sub(pos);
  const distancia = frente.length();
  frente.normalize();
  const direita = new THREE.Vector3().crossVectors(frente, new THREE.Vector3(...shot.up)).normalize();
  const cima = new THREE.Vector3().crossVectors(direita, frente).normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(direita, cima, frente.clone().negate()));
  const altura = 2 * distancia * Math.tan((shot.fov * RAD) / 2);
  return { frente, direita, cima, quaternion: [q.x, q.y, q.z, q.w] as [number, number, number, number], altura, largura: altura * aspect };
}

/** Aplica a tomada na câmera do canvas (e a exposição do tone mapping). */
export const VoxelCamera: React.FC<{ shot: CameraShot; exposure?: number }> = ({ shot, exposure = 1 }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  camera.up.set(shot.up[0], shot.up[1], shot.up[2]);
  camera.position.set(shot.position[0], shot.position[1], shot.position[2]);
  camera.fov = shot.fov;
  camera.near = 0.1;
  camera.far = 700;
  camera.lookAt(shot.target[0], shot.target[1], shot.target[2]);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  gl.toneMappingExposure = exposure;
  return null;
};
