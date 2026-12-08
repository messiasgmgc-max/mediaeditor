import React, { useMemo } from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { voxelSkinVariant, voxelTexture } from "./assets";
import { BEVEL, arredondar } from "./rounded";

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
 * `linha0` corta um pedaço da peça (braço/perna em duas partes): as faces de lado
 * pegam só as fileiras [linha0, linha0 + h) da textura; topo e base continuam os da peça.
 */
function caixaDeSkin(w: number, h: number, d: number, u: number, v: number, folga = 0, linha0 = 0): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry((w + folga * 2) * PX, (h + folga * 2) * PX, (d + folga * 2) * PX);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  const y = v + d + linha0;
  // ordem das faces do BoxGeometry: +x, -x, +y, -y, +z, -z
  const faces: Array<[number, number, number, number, boolean]> = [
    [u + d + w, y, d, h, false], // +x: lado esquerdo do personagem
    [u, y, d, h, false], //          -x: lado direito
    [u + d, v, w, d, false], //      +y: topo
    [u + d + w, v, w, d, true], //   -y: base (espelhada na vertical)
    [u + d, y, w, h, false], //      +z: frente
    [u + d + w + d, y, w, h, false], // -z: costas
  ];
  faces.forEach(([x, yy, lw, lh, virar], f) => {
    const x0 = x / 64;
    const x1 = (x + lw) / 64;
    const cima = 1 - yy / 64;
    const baixo = 1 - (yy + lh) / 64;
    const [a, b] = virar ? [baixo, cima] : [cima, baixo];
    uv.setXY(f * 4, x0, a);
    uv.setXY(f * 4 + 1, x1, a);
    uv.setXY(f * 4 + 2, x0, b);
    uv.setXY(f * 4 + 3, x1, b);
  });
  uv.needsUpdate = true;
  return g;
}

type Peca = { base: THREE.BufferGeometry; capa: THREE.BufferGeometry };
/** braço/perna em duas partes: de cima (ombro/quadril até cotovelo/joelho) e de baixo */
type Membro = { sup: Peca; inf: Peca };
type Pecas = { cabeca: Peca; tronco: Peca; bracoD: Membro; bracoE: Membro; pernaD: Membro; pernaE: Membro; braco: number };

const pecasPorModelo = new Map<SkinModel, Pecas>();

/** chanfro das peças (as menores ganham um raio menor, para não virar cilindro) */
const RAIO_GRANDE = BEVEL;
const RAIO_MEMBRO = 0.026;

function pecasDe(modelo: SkinModel): Pecas {
  const prontas = pecasPorModelo.get(modelo);
  if (prontas) return prontas;
  const braco = modelo === "slim" ? 3 : 4;
  const peca = (w: number, h: number, d: number, u: number, v: number, cu: number, cv: number, folga: number, raio: number, linha0 = 0): Peca => ({
    base: arredondar(caixaDeSkin(w, h, d, u, v, 0, linha0), raio),
    capa: arredondar(caixaDeSkin(w, h, d, cu, cv, folga, linha0), raio),
  });
  const membro = (w: number, u: number, v: number, cu: number, cv: number): Membro => ({
    sup: peca(w, 6, 4, u, v, cu, cv, 0.25, RAIO_MEMBRO, 0),
    inf: peca(w, 6, 4, u, v, cu, cv, 0.25, RAIO_MEMBRO, 6),
  });
  const pecas: Pecas = {
    cabeca: peca(8, 8, 8, 0, 0, 32, 0, 0.5, RAIO_GRANDE),
    tronco: peca(8, 12, 4, 16, 16, 16, 32, 0.25, RAIO_GRANDE),
    bracoD: membro(braco, 40, 16, 40, 32),
    bracoE: membro(braco, 32, 48, 48, 48),
    pernaD: membro(4, 0, 16, 0, 32),
    pernaE: membro(4, 16, 48, 0, 48),
    braco,
  };
  pecasPorModelo.set(modelo, pecas);
  return pecas;
}

type Mats = { base: THREE.Material; capa: THREE.Material; piscando: THREE.Material };
const materiais = new Map<string, Mats>();

/** Pele levemente acetinada: o chanfro pega um fio de brilho da luz principal. */
const PELE = { roughness: 0.62, metalness: 0 };

/** A textura do corpo: a skin original ou, no modo fofo, com as bochechas rosadas. */
const mapaDe = (skinPath: string, fofo: boolean) => (fofo ? voxelSkinVariant(skinPath, { blush: true }) : voxelTexture(skinPath));

function materiaisDe(skinPath: string, fofo = false): Mats {
  const chave = `${skinPath}|${fofo ? 1 : 0}`;
  const prontos = materiais.get(chave);
  if (prontos) return prontos;
  const map = mapaDe(skinPath, fofo);
  const par: Mats = {
    base: new THREE.MeshStandardMaterial({ map, ...PELE }),
    // camada externa: recorte por alfa (sem ordenar transparência) e visível por dentro
    capa: new THREE.MeshStandardMaterial({ map, ...PELE, alphaTest: 0.5, side: THREE.DoubleSide }),
    piscando: new THREE.MeshStandardMaterial({ map: voxelSkinVariant(skinPath, { blink: true, blush: fofo }), ...PELE }),
  };
  materiais.set(chave, par);
  return par;
}

/**
 * Variante dos materiais: translúcida (some aos poucos), tingida (vulto escuro) e/ou com
 * luz própria (silhueta fantasma que brilha na neblina).
 */
const materiaisVariantes = new Map<string, { base: THREE.MeshStandardMaterial; capa: THREE.MeshStandardMaterial }>();

function materiaisVariante(skinPath: string, translucido: boolean, tinta: string | undefined, brilho: number, fofo = false) {
  const chave = `${skinPath}|${translucido ? 1 : 0}|${tinta ?? ""}|${brilho > 0 ? 1 : 0}|${fofo ? 1 : 0}`;
  const prontos = materiaisVariantes.get(chave);
  if (prontos) return prontos;
  const map = mapaDe(skinPath, fofo);
  const extra = {
    ...PELE,
    color: tinta ?? "#ffffff",
    transparent: translucido,
    depthWrite: !translucido,
    ...(brilho > 0 ? { emissive: new THREE.Color(tinta ?? "#ffffff"), emissiveMap: map, emissiveIntensity: brilho } : {}),
  };
  const par = {
    base: new THREE.MeshStandardMaterial({ map, ...extra }),
    capa: new THREE.MeshStandardMaterial({ map, ...extra, alphaTest: 0.5, side: THREE.DoubleSide }),
  };
  materiaisVariantes.set(chave, par);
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
  /** cotovelo: positivo dobra o antebraço para a frente */
  armLBend?: number;
  armRBend?: number;
  /** joelho: positivo dobra a canela para trás */
  legLBend?: number;
  legRBend?: number;
  /** inclina só o tronco para a frente (curvar, se encolher) */
  spinePitch?: number;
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

export const mixJoints = (a: Joints, b: Joints, k: number): Joints => {
  const r = { ...b };
  const chaves = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof Joints>;
  chaves.forEach((j) => {
    r[j] = mix(a[j] ?? 0, b[j] ?? 0, k);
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

/* ───────────────────────── Movimento secundário ───────────────────────── */

/** Atraso do cabelo (camada externa da cabeça) e da roupa (camada externa do tronco), em radianos. */
export type Secondary = { hairPitch: number; hairRoll: number; clothPitch: number; clothRoll: number };

const SEM_BALANCO: Secondary = { hairPitch: 0, hairRoll: 0, clothPitch: 0, clothRoll: 0 };

/**
 * Cabelo e roupa seguem o corpo por uma mola (spring): o que o corpo fez nos últimos
 * quadros e a mola ainda não "alcançou" vira atraso, com o quique da própria mola.
 * `amostra(f)` devolve a marcação do personagem no quadro f (função pura do tempo).
 */
export function secondaryMotion(
  amostra: (frame: number) => { position: V3; yaw: number; joints: Joints },
  frame: number,
  fps: number,
  janela = 16,
): Secondary {
  const agora = amostra(frame);
  const fx = Math.sin(agora.yaw);
  const fz = Math.cos(agora.yaw);
  const sinais = (m: { position: V3; yaw: number; joints: Joints }) => [
    m.position[0] * fx + m.position[2] * fz, // para a frente
    m.position[1], // sobe/desce
    m.yaw + m.joints.headYaw, // giro da cabeça no mundo
    m.joints.headPitch + m.joints.rootPitch,
    m.yaw,
  ];
  const hist = Array.from({ length: janela + 1 }, (_, k) => sinais(k === 0 ? agora : amostra(frame - k)));
  const atraso = [0, 0, 0, 0, 0];
  for (let k = 0; k < janela; k++) {
    const falta = 1 - spring({ frame: k, fps, config: { damping: 7, stiffness: 140, mass: 0.55 } });
    for (let c = 0; c < atraso.length; c++) atraso[c] += (hist[k][c] - hist[k + 1][c]) * falta;
  }
  const [frente, sobe, giroCabeca, pitchCabeca, giro] = atraso;
  const lim = (v: number, m: number) => Math.max(-m, Math.min(m, v));
  return {
    hairPitch: lim(-frente * 0.5 + sobe * 0.9 - pitchCabeca * 0.35, 0.22),
    hairRoll: lim(giroCabeca * 0.3, 0.18),
    clothPitch: lim(-frente * 0.32 + sobe * 0.6, 0.16),
    clothRoll: lim(giro * 0.22, 0.12),
  };
}

/* ───────────────────────── Componentes ───────────────────────── */

const Parte: React.FC<{ peca: Peca; mats: { base: THREE.Material; capa: THREE.Material }; y: number; sombra?: boolean; base?: THREE.Material }> = ({
  peca,
  mats,
  y,
  sombra = true,
  base,
}) => (
  <group position={[0, y, 0]}>
    <mesh geometry={peca.base} material={base ?? mats.base} castShadow={sombra} receiveShadow />
    <mesh geometry={peca.capa} material={mats.capa} castShadow={sombra} />
  </group>
);

/** Braço ou perna com junta no meio (cotovelo/joelho). `dobra` > 0: cotovelo para a frente, joelho para trás. */
const ParteDupla: React.FC<{
  membro: Membro;
  mats: { base: THREE.Material; capa: THREE.Material };
  posicao: V3;
  pitch: number;
  roll: number;
  dobra: number;
  joelho: boolean;
  sombra: boolean;
}> = ({ membro, mats, posicao, pitch, roll, dobra, joelho, sombra }) => {
  // o ombro gira 2px abaixo do topo do braço; o quadril, no topo da perna
  const acima = joelho ? 0 : 2 * PX;
  return (
  <group position={posicao} rotation={[-pitch, 0, roll]}>
    <Parte peca={membro.sup} mats={mats} y={acima - 3 * PX} sombra={sombra} />
    <group position={[0, acima - 6 * PX, 0]} rotation={[joelho ? dobra : -dobra, 0, 0]}>
      <Parte peca={membro.inf} mats={mats} y={-3 * PX} sombra={sombra} />
    </group>
  </group>
  );
};

/** Sombra de contato macia sob os pés (gerada uma vez). */
let texturaDeContato: THREE.Texture | null = null;
function sombraDeContato(): THREE.Texture {
  if (texturaDeContato) return texturaDeContato;
  const tela = document.createElement("canvas");
  tela.width = tela.height = 128;
  const ctx = tela.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(0,0,0,1)");
  g.addColorStop(0.35, "rgba(0,0,0,0.75)");
  g.addColorStop(0.7, "rgba(0,0,0,0.25)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  texturaDeContato = new THREE.CanvasTexture(tela);
  return texturaDeContato;
}
const geoContato = (() => {
  const g = new THREE.PlaneGeometry(1, 1);
  g.rotateX(-Math.PI / 2);
  return g;
})();
const matsDeContato = new Map<number, THREE.MeshBasicMaterial>();
function materialDeContato(forca: number): THREE.MeshBasicMaterial {
  const k = Math.round(forca * 20) / 20;
  let m = matsDeContato.get(k);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ map: sombraDeContato(), transparent: true, opacity: k, depthWrite: false, fog: true });
    m.polygonOffset = true;
    m.polygonOffsetFactor = -2;
    matsDeContato.set(k, m);
  }
  return m;
}

/** Semente estável por skin (cada personagem pisca e respira no seu ritmo). */
const semente = (texto: string) => {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
};

/** Fechado agora? Piscadas a cada 2,6–4,6 s, de 4 quadros, às vezes em dupla. */
function piscandoNo(frame: number, fps: number, s: number): boolean {
  let t = s * 2.4;
  let n = 0;
  const agora = frame / fps;
  while (t <= agora + 0.2 && n < 400) {
    const inicio = t;
    const dupla = semente(`${s}:${n}`) < 0.18;
    for (const extra of dupla ? [0, 0.28] : [0]) {
      const q = (agora - inicio - extra) * fps;
      if (q >= 0 && q < 4) return q >= 0.5 && q < 3.5;
    }
    t += 2.6 + semente(`${n}:${s}`) * 2;
    n++;
  }
  return false;
}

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
  /** 1 = sólido; abaixo disso o personagem fica translúcido (some na neblina). 0 = não desenha. */
  opacity?: number;
  /** respira, pisca e inclina a cabeça para onde olha (padrão: sim) */
  alive?: boolean;
  /** atraso de cabelo e roupa (veja `secondaryMotion`) */
  secondary?: Secondary;
  /** multiplica a cor da skin (ex.: "#15151c" = vulto escuro) */
  tint?: string;
  /** luz própria (silhueta fantasma); com Bloom, ~1 já brilha */
  glow?: number;
  /** força da sombra de contato sob os pés (0 = sem); `ground` = y do chão (padrão: o dos pés) */
  contactShadow?: number;
  ground?: number;
  /** visual fofo: cabeça maior (proporção chibi) e bochechas rosadas */
  cute?: boolean;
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
  opacity = 1,
  alive = true,
  secondary = SEM_BALANCO,
  contactShadow = 0.55,
  ground,
  tint,
  glow = 0,
  cute = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pecas = pecasDe(model ?? modeloDaSkin(skinPath));
  const solidos = useMemo(() => materiaisDe(skinPath, cute), [skinPath, cute]);
  const sumindo = opacity < 0.999;
  const variante = sumindo || tint !== undefined || glow > 0;
  const mats = variante ? materiaisVariante(skinPath, sumindo, tint, glow, cute) : solidos;
  const cabecao = cute ? 1.3 : 1;
  if (variante) {
    const m = mats as ReturnType<typeof materiaisVariante>;
    m.base.opacity = m.capa.opacity = Math.max(0, opacity);
    if (glow > 0) m.base.emissiveIntensity = m.capa.emissiveIntensity = glow;
  }
  // translúcido demais não projeta sombra (a sombra sumiria depois do corpo)
  const sombra = opacity > 0.45;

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

  if (opacity <= 0.001) return null;

  // micro-animações: respiração, piscada, cabeça que acompanha o olhar
  const s = semente(skinPath);
  const t = frame / fps;
  const respira = alive ? Math.sin((t / 3.4) * Math.PI * 2 + s * 6.28) : 0;
  const peito = 1 + respira * 0.014;
  const sobePeito = respira * 0.012 * 12 * PX;
  const fechado = alive && !variante && piscandoNo(frame, fps, s);
  const rollCabeca = j.headRoll + (alive ? j.headYaw * 0.14 + Math.sin(t * 0.7 + s * 9) * 0.018 : 0);
  const pitchCabeca = j.headPitch + (alive ? respira * 0.012 : 0);

  const ombro = (4 + pecas.braco / 2) * PX;
  const chao = ground ?? position[1];
  const contato = contactShadow * Math.max(0, opacity) * Math.max(0, 1 - Math.max(0, pos[1] - chao) / 1.2);
  return (
    <>
      <group position={pos} rotation={[j.rootPitch, yaw, 0, "YXZ"]} scale={[scale, scale * j.stretch, scale]}>
        {/* tronco: pivô na cintura (respira e curva a partir dela) */}
        <group position={[0, 12 * PX, 0]} rotation={[j.spinePitch ?? 0, 0, 0]}>
          <group position={[0, 12 * PX + sobePeito, 0]} rotation={[-pitchCabeca, j.headYaw, rollCabeca, "YXZ"]} scale={cabecao}>
            <group position={[0, 4 * PX, 0]}>
              <mesh geometry={pecas.cabeca.base} material={fechado ? solidos.piscando : mats.base} castShadow={sombra} receiveShadow />
            </group>
            {/* cabelo/chapéu (camada externa) balança a partir da nuca */}
            <group position={[0, 8 * PX, -4 * PX]} rotation={[secondary.hairPitch, 0, secondary.hairRoll]}>
              <mesh geometry={pecas.cabeca.capa} material={mats.capa} position={[0, -4 * PX, 4 * PX]} castShadow={sombra} />
            </group>
          </group>
          <group scale={[peito, 1 + respira * 0.008, 1 + respira * 0.02]}>
            <mesh geometry={pecas.tronco.base} material={mats.base} position={[0, 6 * PX, 0]} castShadow={sombra} receiveShadow />
          </group>
          {/* roupa (camada externa do tronco) balança a partir dos ombros */}
          <group position={[0, 12 * PX, 0]} rotation={[secondary.clothPitch, 0, secondary.clothRoll]}>
            <mesh geometry={pecas.tronco.capa} material={mats.capa} position={[0, -6 * PX, 0]} scale={[peito, 1, 1 + respira * 0.02]} castShadow={sombra} />
          </group>
          <ParteDupla
            membro={pecas.bracoD}
            mats={mats}
            posicao={[-ombro, 10 * PX + sobePeito, 0]}
            pitch={j.armRPitch}
            roll={-j.armRRoll}
            dobra={j.armRBend ?? 0}
            joelho={false}
            sombra={sombra}
          />
          <ParteDupla
            membro={pecas.bracoE}
            mats={mats}
            posicao={[ombro, 10 * PX + sobePeito, 0]}
            pitch={j.armLPitch}
            roll={j.armLRoll}
            dobra={j.armLBend ?? 0}
            joelho={false}
            sombra={sombra}
          />
        </group>
        <ParteDupla
          membro={pecas.pernaD}
          mats={mats}
          posicao={[-2 * PX, 12 * PX, 0]}
          pitch={j.legRPitch}
          roll={-j.legRRoll}
          dobra={j.legRBend ?? 0}
          joelho
          sombra={sombra}
        />
        <ParteDupla
          membro={pecas.pernaE}
          mats={mats}
          posicao={[2 * PX, 12 * PX, 0]}
          pitch={j.legLPitch}
          roll={j.legLRoll}
          dobra={j.legLBend ?? 0}
          joelho
          sombra={sombra}
        />
      </group>
      {contato > 0.02 ? (
        <mesh
          geometry={geoContato}
          material={materialDeContato(contato)}
          position={[pos[0], chao + 0.012, pos[2]]}
          rotation={[0, yaw, 0]}
          scale={[0.95 * scale, 1, 0.72 * scale]}
          renderOrder={-1}
        />
      ) : null}
    </>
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
