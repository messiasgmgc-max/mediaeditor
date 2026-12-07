import React, { useMemo } from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { voxelTexture } from "./assets";

/**
 * Personagem articulado no layout de skin 64x64 (camada base + camada externa
 * de roupa/cabelo). A geometria é sempre a mesma: trocar `skinPath` troca a
 * roupa/personagem. 1 pixel da skin = 1/16 de bloco, então ele mede 2 blocos.
 *
 * O personagem olha para +Z; o braço direito dele fica em -X.
 */

export type V3 = [number, number, number];
export type SkinModel = "wide" | "slim";

const PX = 1 / 16;

/* ───────────────────────── Geometria / UV ───────────────────────── */

/**
 * Caixa com o UV "desdobrado" da skin: (u, v) é o canto de cima à esquerda do
 * bloco de textura da peça; `folga` engorda a caixa (camada externa).
 */
function caixaDeSkin(w: number, h: number, d: number, u: number, v: number, folga = 0): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry((w + folga * 2) * PX, (h + folga * 2) * PX, (d + folga * 2) * PX);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  // ordem das faces do BoxGeometry: +x, -x, +y, -y, +z, -z
  const faces: Array<[number, number, number, number, boolean]> = [
    [u + d + w, v + d, d, h, false], // +x: lado esquerdo do personagem
    [u, v + d, d, h, false], //          -x: lado direito
    [u + d, v, w, d, false], //          +y: topo
    [u + d + w, v, w, d, true], //       -y: base (espelhada na vertical)
    [u + d, v + d, w, h, false], //      +z: frente
    [u + d + w + d, v + d, w, h, false], // -z: costas
  ];
  faces.forEach(([x, y, lw, lh, virar], f) => {
    const x0 = x / 64;
    const x1 = (x + lw) / 64;
    const cima = 1 - y / 64;
    const baixo = 1 - (y + lh) / 64;
    const [a, b] = virar ? [baixo, cima] : [cima, baixo];
    uv.setXY(f * 4, x0, a);
    uv.setXY(f * 4 + 1, x1, a);
    uv.setXY(f * 4 + 2, x0, b);
    uv.setXY(f * 4 + 3, x1, b);
  });
  uv.needsUpdate = true;
  return g;
}

type Peca = { base: THREE.BoxGeometry; capa: THREE.BoxGeometry };
type Pecas = { cabeca: Peca; tronco: Peca; bracoD: Peca; bracoE: Peca; pernaD: Peca; pernaE: Peca; braco: number };

const pecasPorModelo = new Map<SkinModel, Pecas>();

function pecasDe(modelo: SkinModel): Pecas {
  const prontas = pecasPorModelo.get(modelo);
  if (prontas) return prontas;
  const braco = modelo === "slim" ? 3 : 4;
  const peca = (w: number, h: number, d: number, u: number, v: number, cu: number, cv: number, folga: number): Peca => ({
    base: caixaDeSkin(w, h, d, u, v),
    capa: caixaDeSkin(w, h, d, cu, cv, folga),
  });
  const pecas: Pecas = {
    cabeca: peca(8, 8, 8, 0, 0, 32, 0, 0.5),
    tronco: peca(8, 12, 4, 16, 16, 16, 32, 0.25),
    bracoD: peca(braco, 12, 4, 40, 16, 40, 32, 0.25),
    bracoE: peca(braco, 12, 4, 32, 48, 48, 48, 0.25),
    pernaD: peca(4, 12, 4, 0, 16, 0, 32, 0.25),
    pernaE: peca(4, 12, 4, 16, 48, 0, 48, 0.25),
    braco,
  };
  pecasPorModelo.set(modelo, pecas);
  return pecas;
}

const materiais = new Map<string, { base: THREE.Material; capa: THREE.Material }>();

function materiaisDe(skinPath: string) {
  const prontos = materiais.get(skinPath);
  if (prontos) return prontos;
  const map = voxelTexture(skinPath);
  const par = {
    base: new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0 }),
    // camada externa: recorte por alfa (sem ordenar transparência) e visível por dentro
    capa: new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide }),
  };
  materiais.set(skinPath, par);
  return par;
}

/** `slim` (braço de 3px) quando o caminho da skin diz; senão `wide` (4px). */
export const modeloDaSkin = (skinPath: string): SkinModel => (/(^|[/_-])slim([/_.-]|$)/i.test(skinPath) ? "slim" : "wide");

/* ───────────────────────── Juntas e poses ───────────────────────── */

/** Ângulos em radianos. Positivo = para a frente (pitch) / para fora do corpo (roll). */
export type Joints = {
  /** positivo olha para cima */
  headPitch: number;
  /** positivo vira para a esquerda do personagem (+X) */
  headYaw: number;
  headRoll: number;
  armLPitch: number;
  armLRoll: number;
  armRPitch: number;
  armRRoll: number;
  legLPitch: number;
  legLRoll: number;
  legRPitch: number;
  legRRoll: number;
  /** inclina o corpo inteiro para trás (deitar = -PI/2 vira de barriga para cima) */
  rootPitch: number;
  /** achata/estica na vertical (aterrissagem do pulo) */
  stretch: number;
};

export const REST: Joints = {
  headPitch: 0,
  headYaw: 0,
  headRoll: 0,
  armLPitch: 0,
  armLRoll: 0.04,
  armRPitch: 0,
  armRRoll: 0.04,
  legLPitch: 0,
  legLRoll: 0,
  legRPitch: 0,
  legRRoll: 0,
  rootPitch: 0,
  stretch: 1,
};

export type PoseName =
  | "idle"
  | "sitting_swing"
  | "walking_holding_hands"
  | "looking_at_each_other"
  | "jumping"
  | "lying_heart";

export const POSES: PoseName[] = [
  "idle",
  "sitting_swing",
  "walking_holding_hands",
  "looking_at_each_other",
  "jumping",
  "lying_heart",
];

/** Onde o casal pode ficar em um cenário (ver VoxelEnvironment). */
export type StageAnchors = {
  /** centro do "palco": chão plano onde o casal fica em pé */
  stage: V3;
  /** beirada para sentar: ponto da borda (altura do assento) e para onde olham */
  seat: { position: V3; yaw: number };
  /** caminho do passeio */
  walk: { from: V3; to: V3 };
};

export type PoseContext = {
  /** segundos desde o começo da cena */
  t: number;
  fps: number;
  bpm: number;
  /** 1 no golpe da batida, cai até 0 */
  beat: number;
};

export type Placement = { position: V3; yaw: number; joints: Joints };
export type CoupleStaging = { a: Placement; b: Placement; focus: V3 };

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixV = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const suave = (k: number) => {
  const x = Math.min(1, Math.max(0, k));
  return x * x * (3 - 2 * x);
};

const mola = (frame: number, fps: number, damping: number, stiffness: number, mass = 1) =>
  spring({ frame, fps, config: { damping, stiffness, mass } });

/** Coloca os dois lado a lado: A à direita de quem anda (braço de dentro = esquerdo), B à esquerda. */
function ladoALado(centro: V3, yaw: number, meio: number): [V3, V3] {
  const ex = Math.cos(yaw);
  const ez = -Math.sin(yaw);
  return [
    [centro[0] - ex * meio, centro[1], centro[2] - ez * meio],
    [centro[0] + ex * meio, centro[1], centro[2] + ez * meio],
  ];
}

/**
 * Posição e juntas dos dois personagens para uma pose, num instante da cena.
 * Função pura do tempo: o mesmo quadro sai igual em qualquer render.
 */
export function stageCouple(pose: PoseName, anchors: StageAnchors, ctx: PoseContext): CoupleStaging {
  const { t, fps, bpm, beat } = ctx;
  const periodo = 60 / (bpm > 0 ? bpm : 100);
  const ginga = Math.sin((t / periodo) * Math.PI); // um vai e vem a cada duas batidas
  const A: Joints = { ...REST };
  const B: Joints = { ...REST };

  if (pose === "sitting_swing") {
    const { position, yaw } = anchors.seat;
    const frente: V3 = [Math.sin(yaw) * 0.16, -0.75, Math.cos(yaw) * 0.16];
    const base: V3 = [position[0] + frente[0], position[1] + frente[1], position[2] + frente[2]];
    const [pa, pb] = ladoALado(base, yaw, 0.56);
    const balanco = (fase: number) => 0.72 + Math.sin(t * 2.6 + fase) * 0.4;
    A.legLPitch = balanco(0);
    A.legRPitch = balanco(Math.PI);
    B.legLPitch = balanco(Math.PI * 0.5);
    B.legRPitch = balanco(Math.PI * 1.5);
    A.armRPitch = B.armLPitch = -0.2;
    A.armRRoll = B.armLRoll = 0.1;
    A.armLPitch = B.armRPitch = -0.1;
    A.armLRoll = B.armRRoll = 0.34; // mãos de dentro se encostam
    A.headYaw = 0.32 + ginga * 0.08;
    B.headYaw = -0.32 - ginga * 0.08;
    A.headRoll = ginga * 0.09;
    B.headRoll = -ginga * 0.09;
    A.headPitch = B.headPitch = 0.08;
    return {
      a: { position: pa, yaw: yaw + 0.1, joints: A },
      b: { position: pb, yaw: yaw - 0.1, joints: B },
      focus: [position[0], position[1] - 0.75, position[2]],
    };
  }

  if (pose === "walking_holding_hands") {
    const { from, to } = anchors.walk;
    const dx = to[0] - from[0];
    const dz = to[2] - from[2];
    const comprimento = Math.max(0.001, Math.hypot(dx, dz));
    const yaw = Math.atan2(dx, dz);
    const velocidade = 1.15;
    const u = Math.min(1, (t * velocidade) / comprimento);
    // desacelera no fim do caminho em vez de travar
    const andando = suave((comprimento - t * velocidade) / 0.8 + 0.001) * suave(t / 0.4);
    const centro = mixV(from, to, u);
    const fase = t * 6.4;
    const passo = Math.sin(fase) * 0.66 * andando;
    const quique = Math.abs(Math.sin(fase)) * 0.06 * andando;
    centro[1] += quique;
    const [pa, pb] = ladoALado(centro, yaw, 0.57);
    A.legLPitch = passo;
    A.legRPitch = -passo;
    B.legLPitch = passo;
    B.legRPitch = -passo;
    // braço de fora balança; o de dentro segura a mão do outro
    A.armRPitch = passo * 0.8;
    B.armLPitch = -passo * 0.8;
    A.armLRoll = B.armRRoll = 0.33;
    A.armLPitch = B.armRPitch = Math.sin(fase * 0.5) * 0.12 * andando;
    A.headYaw = 0.22 + Math.sin(t * 0.9) * 0.2;
    B.headYaw = -0.22 - Math.sin(t * 0.9 + 0.6) * 0.2;
    A.headRoll = ginga * 0.05;
    B.headRoll = -ginga * 0.05;
    return { a: { position: pa, yaw, joints: A }, b: { position: pb, yaw, joints: B }, focus: centro };
  }

  if (pose === "looking_at_each_other") {
    const c = anchors.stage;
    const tres4 = Math.PI / 2 - 0.38; // de frente um para o outro, mas ainda mostrando o rosto
    const aproxima = Math.sin(t * 0.8) * 0.03;
    A.headYaw = 0.38;
    B.headYaw = -0.38;
    A.headRoll = -0.06 + ginga * 0.06;
    B.headRoll = 0.06 + ginga * 0.06;
    A.headPitch = B.headPitch = 0.05;
    // mãos dadas à frente
    A.armLPitch = A.armRPitch = B.armLPitch = B.armRPitch = 0.74 + ginga * 0.05;
    A.armLRoll = B.armRRoll = -0.05;
    A.armRRoll = B.armLRoll = 0.02;
    return {
      a: { position: [c[0] - 0.56 + aproxima, c[1], c[2]], yaw: tres4, joints: A },
      b: { position: [c[0] + 0.56 - aproxima, c[1], c[2]], yaw: -tres4, joints: B },
      focus: c,
    };
  }

  if (pose === "jumping") {
    const c = anchors.stage;
    const ciclo = periodo * 2;
    const quadrosCiclo = ciclo * fps;
    const noCiclo = (((t % ciclo) + ciclo) % ciclo) * fps;
    const noAr = quadrosCiclo * 0.58;
    const q = Math.min(1, noCiclo / noAr);
    const altura = q < 1 ? 0.95 * 4 * q * (1 - q) : 0;
    // sobe com mola no impulso e solta com mola na aterrissagem
    const ar = mola(noCiclo, fps, 11, 170, 0.5) - mola(noCiclo - noAr, fps, 13, 190, 0.5);
    const amassa = 1 - 0.1 * Math.max(0, mola(noCiclo - noAr, fps, 6, 220, 0.4) - 1) * 4 - (q >= 1 ? 0.05 * (1 - suave((noCiclo - noAr) / 5)) : 0);
    for (const [j, sinal] of [[A, 1], [B, -1]] as Array<[Joints, number]>) {
      j.armLRoll = 0.25 + ar * 2.35;
      j.armRRoll = 0.25 + ar * 2.35;
      j.armLPitch = j.armRPitch = ar * 0.15;
      j.legLRoll = j.legRRoll = ar * 0.3;
      j.legLPitch = ar * 0.25;
      j.legRPitch = -ar * 0.25;
      j.headPitch = ar * 0.25;
      j.headRoll = sinal * ginga * 0.06;
      j.stretch = amassa + ar * 0.04;
    }
    return {
      a: { position: [c[0] - 0.66, c[1] + altura, c[2]], yaw: 0.14, joints: A },
      b: { position: [c[0] + 0.66, c[1] + altura, c[2]], yaw: -0.14, joints: B },
      focus: [c[0], c[1] + altura * 0.35, c[2]],
    };
  }

  if (pose === "lying_heart") {
    const c = anchors.stage;
    for (const j of [A, B]) {
      j.rootPitch = -Math.PI / 2;
      j.legLRoll = j.legRRoll = 0.12;
    }
    A.armLRoll = B.armRRoll = 0.72; // mãos dadas
    A.armRRoll = B.armLRoll = 1.15 + beat * 0.08;
    A.headYaw = 0.3 + ginga * 0.08;
    B.headYaw = -0.3 - ginga * 0.08;
    return {
      a: { position: [c[0] - 0.58, c[1] + 0.14, c[2] + 1], yaw: 0, joints: A },
      b: { position: [c[0] + 0.58, c[1] + 0.14, c[2] + 1], yaw: 0, joints: B },
      focus: c,
    };
  }

  // idle
  const c = anchors.stage;
  A.headRoll = ginga * 0.07;
  B.headRoll = -ginga * 0.07;
  A.headYaw = 0.2;
  B.headYaw = -0.2;
  A.armLRoll = B.armRRoll = 0.3;
  A.armRPitch = B.armLPitch = ginga * 0.12;
  return {
    a: { position: [c[0] - 0.57, c[1] + beat * 0.03, c[2]], yaw: 0.12, joints: A },
    b: { position: [c[0] + 0.57, c[1] + beat * 0.03, c[2]], yaw: -0.12, joints: B },
    focus: c,
  };
}

const mixJoints = (a: Joints, b: Joints, k: number): Joints => {
  const r = { ...b };
  (Object.keys(b) as Array<keyof Joints>).forEach((j) => {
    r[j] = mix(a[j], b[j], k);
  });
  return r;
};

/** Mistura duas marcações do casal (k vem de um `spring()`, pode passar um pouco de 1). */
export function blendStaging(de: CoupleStaging, para: CoupleStaging, k: number): CoupleStaging {
  const um = (x: Placement, y: Placement): Placement => ({
    position: mixV(x.position, y.position, k),
    yaw: mix(x.yaw, y.yaw, k),
    joints: mixJoints(x.joints, y.joints, k),
  });
  return { a: um(de.a, para.a), b: um(de.b, para.b), focus: mixV(de.focus, para.focus, k) };
}

/* ───────────────────────── Componentes ───────────────────────── */

const Parte: React.FC<{ peca: Peca; mats: { base: THREE.Material; capa: THREE.Material }; y: number }> = ({ peca, mats, y }) => (
  <group position={[0, y, 0]}>
    <mesh geometry={peca.base} material={mats.base} castShadow receiveShadow />
    <mesh geometry={peca.capa} material={mats.capa} castShadow />
  </group>
);

export type VoxelCharacterProps = {
  /** caminho dentro de public/, ex.: voxel-assets/entity/player/wide/steve.png */
  skinPath: string;
  /** largura do braço; por padrão sai do caminho da skin (`/slim/` = 3px) */
  model?: SkinModel;
  position?: V3;
  /** giro em torno de Y, em radianos (0 = olhando para +Z) */
  yaw?: number;
  scale?: number;
  /** juntas prontas (o casal usa isso). Sem `joints`, vale `pose`. */
  joints?: Joints;
  /** pose para um personagem sozinho; a troca de pose é interpolada com spring() */
  pose?: PoseName;
  previousPose?: PoseName;
  /** quadro em que a pose atual começou */
  poseStartFrame?: number;
  bpm?: number;
};

const SOLO: StageAnchors = {
  stage: [0.57, 0, 0],
  seat: { position: [0.56, 0.75, -0.16], yaw: 0 },
  walk: { from: [0.57, 0, 0], to: [0.57, 0, 0.001] },
};

export const VoxelCharacter: React.FC<VoxelCharacterProps> = ({
  skinPath,
  model,
  position = [0, 0, 0],
  yaw = 0,
  scale = 1,
  joints,
  pose = "idle",
  previousPose,
  poseStartFrame = 0,
  bpm = 100,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pecas = pecasDe(model ?? modeloDaSkin(skinPath));
  const mats = useMemo(() => materiaisDe(skinPath), [skinPath]);

  let j = joints;
  let pos = position;
  if (!j) {
    const ctx: PoseContext = { t: frame / fps, fps, bpm, beat: 0 };
    const atual = stageCouple(pose, SOLO, ctx).a;
    const k = previousPose ? mola(frame - poseStartFrame, fps, 14, 90) : 1;
    const de = previousPose ? stageCouple(previousPose, SOLO, ctx).a : atual;
    j = mixJoints(de.joints, atual.joints, k);
    pos = [position[0], position[1] + mix(de.position[1], atual.position[1], k), position[2]];
  }

  const ombro = (4 + pecas.braco / 2) * PX;
  return (
    <group position={pos} rotation={[j.rootPitch, yaw, 0, "YXZ"]} scale={[scale, scale * j.stretch, scale]}>
      <group position={[0, 24 * PX, 0]} rotation={[-j.headPitch, j.headYaw, j.headRoll, "YXZ"]}>
        <Parte peca={pecas.cabeca} mats={mats} y={4 * PX} />
      </group>
      <Parte peca={pecas.tronco} mats={mats} y={18 * PX} />
      <group position={[-ombro, 22 * PX, 0]} rotation={[-j.armRPitch, 0, -j.armRRoll]}>
        <Parte peca={pecas.bracoD} mats={mats} y={-4 * PX} />
      </group>
      <group position={[ombro, 22 * PX, 0]} rotation={[-j.armLPitch, 0, j.armLRoll]}>
        <Parte peca={pecas.bracoE} mats={mats} y={-4 * PX} />
      </group>
      <group position={[-2 * PX, 12 * PX, 0]} rotation={[-j.legRPitch, 0, -j.legRRoll]}>
        <Parte peca={pecas.pernaD} mats={mats} y={-6 * PX} />
      </group>
      <group position={[2 * PX, 12 * PX, 0]} rotation={[-j.legLPitch, 0, j.legLRoll]}>
        <Parte peca={pecas.pernaE} mats={mats} y={-6 * PX} />
      </group>
    </group>
  );
};

/** Os dois personagens já marcados (posição + juntas vindas de `stageCouple`). */
export const VoxelCouple: React.FC<{
  staging: CoupleStaging;
  character1Skin: string;
  character2Skin: string;
}> = ({ staging, character1Skin, character2Skin }) => (
  <>
    <VoxelCharacter skinPath={character1Skin} position={staging.a.position} yaw={staging.a.yaw} joints={staging.a.joints} />
    <VoxelCharacter skinPath={character2Skin} position={staging.b.position} yaw={staging.b.yaw} joints={staging.b.joints} />
  </>
);
