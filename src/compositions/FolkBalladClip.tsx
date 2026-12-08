import React, { useMemo } from "react";
import { AbsoluteFill, Audio, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import TEMPOS from "../data/folkBalladTimestamps.json";
import { bloco, particula, skin, useVoxelAssets, voxelTexture } from "../voxel/assets";
import { limitar, suave } from "../voxel/geometry";
import { VoxelBloom } from "../voxel/VoxelBloom";
import { CameraShot, VoxelCamera, shotFrame } from "../voxel/VoxelCamera";
import { Joints, REST, Secondary, V3, VoxelCharacter, mixJoints, secondaryMotion } from "../voxel/VoxelCharacter";
import {
  COPAS,
  ENVIRONMENT_ASSETS,
  EnvironmentPreset,
  VoxelEnvironment,
  bloomFor,
  exposureFor,
  pontoDaTrilha,
  rumoDaTrilha,
} from "../voxel/VoxelEnvironment";
import { Lyric3D, VoxelTypography } from "../voxel/VoxelTypography";

/**
 * FolkBalladClip v3 — videoclipe em diorama voxel 3D, 30 fps. A mesma composição sai em
 * 16:9 (FolkBalladClip, 1920x1080) e em 9:16 para TikTok (FolkBalladClipTikTok, 1080x1920):
 * no vertical cada tomada é reenquadrada (gira para centrar os personagens, abre a lente e,
 * se ainda não couber, recua a câmera) e a letra quebra em mais linhas.
 *
 * Trilha: public/music/clip_final.mp3 — 0:18 da faixa até o "But you can't catch me now";
 * dali segue o 2º refrão (mesma linha), com a tag "now you can't catch me now" e o
 * instrumental que vem depois, para o final feliz.
 * Tempos: src/data/folkBalladTimestamps.json, extraídos da voz com Faster-Whisper
 * (pipeline/align_phrases.py). Cada palavra entra no quadro em que é cantada.
 *
 * Visual fofo: cabeção chibi com bochechas rosadas, passos com quique, letras almofadadas
 * com borda branca de adesivo, corações e gradação pastel.
 * Tudo é função pura do quadro: o mesmo quadro sai igual em qualquer render.
 */

export const FOLK_BALLAD_FPS = 30;
export const FOLK_BALLAD_FRAMES: number = TEMPOS.durationInFrames;

const LUCY = skin("slim", "lucy_gray");
const SNOW = skin("wide", "snow_capitol");
const TRILHA_SONORA = "music/clip_final.mp3";
const BPM = 95.75;

type Palavra = { word: string; startFrame: number; endFrame: number };
type Frase = { id: number; text: string; startFrame: number; endFrame: number; words: Palavra[] };
const FRASES = TEMPOS.phrases as Frase[];

const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixV = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const somaV = (...vs: V3[]): V3 => vs.reduce<V3>((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]);
const escV = (v: V3, k: number): V3 => [v[0] * k, v[1] * k, v[2] * k];
/** 0 → 1 → 0: liga em `a`, desliga em `b`, com rampas suaves */
const janela = (t: number, a: number, b: number, rampa: number) => suave((t - a) / rampa) * (1 - suave((t - b) / rampa));
const mola = (f: number, fps: number, damping: number, stiffness: number, mass = 1) =>
  spring({ frame: f, fps, config: { damping, stiffness, mass } });
/** avanço suave de uma tomada inteira (mola sem quique esticada na duração) */
const avanco = (f: number, fps: number, duracao: number) => spring({ frame: f, fps, config: { damping: 200 }, durationInFrames: Math.max(2, duracao) });

/** Respiro de câmera na mão. */
const mao = (t: number, forca: number): V3 => [
  (Math.sin(t * 0.9) * 0.035 + Math.sin(t * 2.3 + 1.1) * 0.012) * forca,
  (Math.sin(t * 1.3 + 1) * 0.025 + Math.sin(t * 3.1) * 0.01) * forca,
  Math.sin(t * 0.7 + 2) * 0.02 * forca,
];

/** Câmera inclinada (dutch angle): gira o "para cima" em volta da direção do olhar. */
function inclinado(position: V3, target: V3, roll: number): V3 {
  const frente = new THREE.Vector3(...target).sub(new THREE.Vector3(...position)).normalize();
  const direita = new THREE.Vector3().crossVectors(frente, new THREE.Vector3(0, 1, 0)).normalize();
  const cima = new THREE.Vector3().crossVectors(direita, frente).normalize();
  const u = cima.multiplyScalar(Math.cos(roll)).add(direita.multiplyScalar(Math.sin(roll)));
  return [u.x, u.y, u.z];
}

/* ───────────────────────── Corpo: poses e passadas ───────────────────────── */

/** Em pé, relaxado: cotovelos e joelhos levemente dobrados (nada de boneco travado). */
const parado = (): Joints => ({ ...REST, armLBend: 0.14, armRBend: 0.14, legLBend: 0.04, legRBend: 0.04, armLRoll: 0.06, armRRoll: 0.06 });

/**
 * Passada com joelho e cotovelo: o joelho dobra quando a perna volta para a frente
 * (balanço) e o cotovelo acompanha o braço. `k` = intensidade (0 = parado).
 */
function passada(fase: number, k: number, correr: boolean): { J: Joints; quique: number } {
  const J = parado();
  const A = correr ? 0.95 : 0.55;
  const sL = Math.sin(fase);
  const sR = -sL;
  const cL = Math.cos(fase);
  const cR = -cL;
  J.legLPitch = sL * A * k;
  J.legRPitch = sR * A * k;
  J.legLBend = (Math.max(0, cL) * (correr ? 1.55 : 0.8) + 0.06) * k + 0.04 * (1 - k);
  J.legRBend = (Math.max(0, cR) * (correr ? 1.55 : 0.8) + 0.06) * k + 0.04 * (1 - k);
  J.armLPitch = -sL * (correr ? 0.85 : 0.42) * k;
  J.armRPitch = -sR * (correr ? 0.85 : 0.42) * k;
  J.armLBend = correr ? mix(0.14, 1.35, k) : 0.14 + (0.12 + Math.max(0, -sL) * 0.3) * k;
  J.armRBend = correr ? mix(0.14, 1.35, k) : 0.14 + (0.12 + Math.max(0, -sR) * 0.3) * k;
  J.armLRoll = J.armRRoll = correr ? 0.13 : 0.07;
  J.rootPitch = (correr ? 0.17 : 0.03) * k;
  J.headPitch = (correr ? 0.13 : 0.01) * k;
  // fofo: o corpo estica no alto do passo e achata na pisada
  J.stretch = 1 + Math.cos(2 * fase) * (correr ? 0.045 : 0.03) * k;
  return { J, quique: Math.abs(cL) * (correr ? 0.13 : 0.055) * k };
}

/* ───────────────────────── Marcação de cada verso ───────────────────────── */

type Ator = { position: V3; yaw: number; joints: Joints; opacity?: number; tint?: string; glow?: number; escala?: number };

/** Corações (ou brilhos) que sobem: rajada num instante ou fluxo contínuo. Tempos em segundos da cena. */
type Emissor = {
  origem: V3;
  desde: number;
  ate?: number;
  /** por segundo (fluxo) */
  taxa?: number;
  /** quantos de uma vez */
  rajada?: number;
  espalha?: number;
  tamanho?: number;
  textura?: string;
};

type Marcacao = {
  lucy: Ator | null;
  snow: Ator | null;
  /** o que a luz de sombra e as partículas acompanham */
  foco: V3;
  shot: CameraShot;
  /** silhuetas translúcidas da Lucy */
  fantasmas?: Ator[];
  /** quadro (da cena) em que a Lucy se desfaz em pétalas, e onde */
  desfaz?: { quadro: number; origem: V3 };
  /** pegadas brilhantes: [x, z, quadro da cena em que o pé pisou] */
  pegadas?: Array<[number, number, number]>;
  coracoes?: Emissor[];
  /** pontos que o reenquadramento vertical precisa manter no quadro (padrão: os dois personagens) */
  enquadrar?: V3[];
  luz?: number;
  /** luz de preenchimento perto da lente (rosto em contraluz) */
  preenche?: { position: V3; color: string; intensity: number };
  exposicao?: number;
  nevoa?: number;
  recorte?: number;
};

type Diretor = (f: number, fps: number, duracao: number) => Marcacao;

/** 1 · "THERE'S BLOOD ON THE SIDE OF THE MOUNTAIN" — pés da Lucy na beira do penhasco; a câmera sobe e revela o vale. */
const c1Encosta: Diretor = (f, fps, dur) => {
  const t = f / fps;
  const x = -2.6 + 1.0 * t;
  const { J, quique } = passada((x + 2.6) * 4.6, 1, false);
  J.headPitch = -0.14;
  J.headYaw = -0.28 + Math.sin(t * 0.8) * 0.1; // olha para o vale (à direita dela)
  const lucy: Ator = { position: [x, quique, -0.55], yaw: Math.PI / 2, joints: J };
  const e = avanco(f, fps, dur);
  const arco = Math.sin(Math.PI * e);
  const position = somaV(mixV([x + 1.25, 0.3, 0.75], [x - 2.6, 4.6, -6.2], e), [0, arco * 1.6, arco * 2.2], mao(t, 0.6));
  const target = mixV([x, 0.2, -0.55], [x + 2.2, -7.5, 13], e);
  return { lucy, snow: null, foco: [x, 0, -1.5], enquadrar: [[x, 0.15, -0.55], [x, 1.2 * e, -0.55]], shot: { position, target, up: [0, 1, 0], fov: mix(34, 46, e) } };
};

/** 2 · "THERE'S WRITING ALL OVER THE WALL" — Snow passa a mão pelo muro; câmera desliza para a direita. */
const c2Muro: Diretor = (f, fps) => {
  const t = f / fps;
  const x = -1.6 + 0.62 * t;
  const { J, quique } = passada((x + 1.6) * 4.4, 0.75, false);
  // a parede fica à esquerda dele (-Z): a mão esquerda vai encostada nas pedras
  J.armLRoll = 0.62 + Math.sin(t * 2.2) * 0.03;
  J.armLPitch = 0.42;
  J.armLBend = 0.3;
  J.headYaw = 0.62 + Math.sin(t * 0.9) * 0.08; // lê as marcas
  J.headPitch = 0.04;
  J.headRoll = 0.05;
  const snow: Ator = { position: [x, quique, -0.82], yaw: Math.PI / 2, joints: J };
  const cx = -2.9 + 1.25 * t;
  return {
    lucy: null,
    snow,
    foco: [x, 0, -1.2],
    shot: { position: somaV([cx, 1.42, 3.1], mao(t, 0.5)), target: [cx + 0.5, 1.2, -1.6], up: [0, 1, 0], fov: 38 },
  };
};

/** 3 · "SHADOWS OF US ARE STILL DANCIN'" — os dois giram de mãos dadas; órbita rápida. */
const c3Danca: Diretor = (f, fps) => {
  const t = f / fps;
  const giro = 0.4 + t * 2.3;
  const R = 0.43;
  const pL: V3 = [Math.sin(giro) * R, 0, Math.cos(giro) * R];
  const yawL = Math.atan2(-pL[0], -pL[2]);
  const b = t * (BPM / 60) * Math.PI; // um passinho por batida
  const dancar = (lado: number): { J: Joints; quique: number } => {
    const J = parado();
    J.legLPitch = Math.sin(b) * 0.26;
    J.legRPitch = -Math.sin(b) * 0.26;
    J.legLBend = Math.max(0, Math.cos(b)) * 0.45 + 0.05;
    J.legRBend = Math.max(0, -Math.cos(b)) * 0.45 + 0.05;
    J.armLPitch = J.armRPitch = 0.95;
    J.armLRoll = J.armRRoll = -0.12;
    J.armLBend = J.armRBend = 0.32;
    J.rootPitch = -0.1; // inclinam para trás, segurando um ao outro no giro
    J.headRoll = lado * 0.14;
    J.headPitch = 0.08;
    return { J, quique: Math.abs(Math.sin(b)) * 0.045 };
  };
  const a = dancar(1);
  const s = dancar(-1);
  const ang = -0.6 - t * 1.7;
  return {
    lucy: { position: [pL[0], a.quique, pL[2]], yaw: yawL, joints: a.J },
    snow: { position: [-pL[0], s.quique, -pL[2]], yaw: yawL + Math.PI, joints: s.J },
    foco: [0, 0, 0],
    coracoes: [{ origem: [0, 1.7, 0], desde: 0.2, taxa: 2.2, espalha: 0.35, tamanho: 0.16 }],
    shot: { position: [Math.sin(ang) * 4.0, 1.45 + Math.sin(t * 1.2) * 0.15, Math.cos(ang) * 4.0], target: [0, 1.05, 0], up: [0, 1, 0], fov: 40 },
  };
};

/** 4 · "IN EVERY ROOM AND EVERY HALL" — Lucy vira as costas e some pelo corredor; Snow fica na entrada. */
const c4Corredor: Diretor = (f, fps, dur) => {
  const t = f / fps;
  const S = parado();
  const quer = mola(f - 30, fps, 18, 60);
  S.armRPitch = 0.38 * quer;
  S.armRBend = 0.14 + 0.2 * quer;
  S.headPitch = -0.05;
  const snow: Ator = { position: [1.0, 0, 3.3], yaw: Math.PI, joints: S };
  const vira = mola(f - 6, fps, 16, 120);
  const anda = Math.max(0, t - 0.7);
  const k = suave(anda / 0.35);
  const { J, quique } = passada(anda * 1.35 * 4.4, k, false);
  J.headYaw = 0.45 * janela(t, 1.9, 2.7, 0.3); // uma olhada de lado, sem parar
  const lucy: Ator = { position: [-0.3, quique, 1.6 - 1.35 * anda], yaw: mix(0, Math.PI, vira), joints: J };
  const e = avanco(f, fps, dur);
  return {
    lucy,
    snow,
    foco: [0, 0, -6],
    shot: { position: somaV(mixV([0.05, 1.6, 5.2], [0.15, 1.55, 4.7], e), mao(t, 0.4)), target: [-0.3, 1.25, -6], up: [0, 1, 0], fov: 44 },
  };
};

/** 5 · "THERE'S SNOW FALLIN' OVER THE CITY" — Snow olha para o céu; a câmera se afasta. */
const c5Neve: Diretor = (f, fps, dur) => {
  const t = f / fps;
  const S = parado();
  S.headPitch = 0.78 + Math.sin(t * 0.7) * 0.04;
  S.headYaw = Math.sin(t * 0.5) * 0.15;
  S.armLRoll = S.armRRoll = 0.28;
  S.armLPitch = S.armRPitch = 0.18;
  S.armLBend = S.armRBend = 0.32;
  S.spinePitch = -0.06;
  const e = avanco(f, fps, dur);
  return {
    lucy: null,
    snow: { position: [0, 0, 0], yaw: 0.35 + t * 0.08, joints: S },
    foco: [0, 0, 0],
    shot: { position: mixV([0.55, 1.25, 2.1], [2.2, 3.2, 10.8], e), target: mixV([0, 1.55, 0], [0, 1.9, 0], e), up: [0, 1, 0], fov: 40 },
  };
};

/** 6 · "YOU THOUGHT THAT IT WOULD WASH AWAY" — na margem, sob chuva fina, Snow dá um passo e estende a mão vazia. */
const c6Lago: Diretor = (f, fps, dur) => {
  const t = f / fps;
  const passo = mola(f - 10, fps, 15, 90);
  const ergue = Math.sin(Math.PI * limitar((f - 10) / 16));
  const S = parado();
  S.legRPitch = 0.45 * ergue;
  S.legRBend = 0.6 * ergue + 0.04;
  S.legLPitch = -0.15 * ergue;
  const estende = mola(f - 18, fps, 14, 70);
  S.armRPitch = mix(0.05, 1.38, estende) + Math.sin(t * 9) * 0.012 * estende; // a mão treme
  S.armRBend = mix(0.15, 0.08, estende);
  S.armRRoll = mix(0.06, -0.05, estende);
  S.armLBend = 0.6; // punho fechado, tenso
  S.armLRoll = 0.1;
  S.armLPitch = 0.1;
  S.spinePitch = 0.08 * estende;
  S.headPitch = -0.12;
  S.headRoll = 0.04;
  const e = avanco(f, fps, dur);
  return {
    lucy: null,
    snow: { position: [0.15, 0, -1.25 + 0.55 * passo], yaw: 0.05, joints: S },
    foco: [0, 0, -0.6],
    shot: { position: somaV(mixV([-2.4, 1.3, 2.7], [-1.55, 1.4, 1.75], e), mao(t, 0.5)), target: [0.05, 1.3, -0.9], up: [0, 1, 0], fov: 36 },
  };
};

/** 7 · "THE BITTER TASTE OF MY FURY" — corte seco: rosto da Lucy virando, olhar firme; zoom rápido. */
const c7Furia: Diretor = (f, fps) => {
  const t = f / fps;
  const vira = mola(f - 4, fps, 13, 160);
  const L = parado();
  L.headYaw = mix(1.25, 0.02, vira);
  L.headPitch = mix(0.05, -0.08, vira); // queixo baixo, olhar por cima
  L.headRoll = mix(0.1, 0, vira);
  const punch = mola(f - 14, fps, 15, 260, 0.6);
  const m = mao(t, 0.5);
  return {
    lucy: { position: [0, 0, 0.85], yaw: mix(0.6, 0.12, vira), joints: L },
    snow: null,
    foco: [0, 0.5, 0.85],
    enquadrar: [[0, 1.85, 0.85], [0.33, 1.85, 0.85], [-0.33, 1.85, 0.85]],
    preenche: { position: [0.35, 1.45, 2.2], color: "#ff8a4a", intensity: 7 },
    shot: { position: [0.14 + m[0], 1.8 + m[1], 2.5], target: [0, 1.72, 0.85], up: [0, 1, 0], fov: mix(38, 28, punch) },
  };
};

/** 8 · "AND ALL OF THE MESSES YOU MADE" — Snow cercado de escombros, olhando em volta; câmera inclinada. */
const c8Escombros: Diretor = (f, fps, dur) => {
  const t = f / fps;
  const S = parado();
  S.headYaw = 0.75 * Math.sin(t * 2.0 + 0.4);
  S.headPitch = -0.18 + 0.08 * Math.sin(t * 1.1);
  S.armLRoll = S.armRRoll = 0.22;
  S.armLBend = S.armRBend = 0.45;
  S.spinePitch = 0.06;
  S.legLPitch = Math.sin(t * 3) * 0.1;
  S.legRPitch = -Math.sin(t * 3) * 0.1;
  const e = avanco(f, fps, dur);
  const ang = mix(0.75, -0.35, e);
  const position: V3 = [Math.sin(ang) * 4.4, 2.1, Math.cos(ang) * 4.4];
  const target: V3 = [0, 1.1, 0];
  return {
    lucy: null,
    snow: { position: [0, 0, 0], yaw: 0.3 + 0.25 * Math.sin(t * 1.3), joints: S },
    foco: [0, 0, 0],
    shot: { position, target, up: inclinado(position, target, mix(0.24, 0.34, e)), fov: 40 },
  };
};

/** 9 · "YEAH, YOU THINK THAT YOU GOT AWAY" — visão de cima: Snow sozinho; um vulto corre entre as árvores atrás dele. */
const c9Borda: Diretor = (f, fps, dur) => {
  const t = f / fps;
  const S = parado();
  S.headPitch = -0.1 + Math.sin(t * 0.9) * 0.03;
  S.headYaw = Math.sin(t * 0.6) * 0.25;
  const corre = limitar((t - 0.5) / 2.6);
  const xL = -10 + 20 * corre;
  const indo = t > 0.5 && t < 3.1 ? 1 : 0;
  const { J, quique } = passada(xL * 1.9, indo, true);
  const e = avanco(f, fps, dur);
  return {
    lucy: indo ? { position: [xL, quique, -3.0], yaw: Math.PI / 2, joints: J, tint: "#121218" } : null,
    snow: { position: [0, 0, 1.5], yaw: 0.15, joints: S },
    foco: [0, 0, -1],
    enquadrar: [[0, 0, 1.5], [0, 2, 1.5], [0, 0, -3.5]],
    shot: { position: mixV([0.8, 12.5, 8.5], [0.3, 11.2, 7.6], e), target: [0, 0, -0.8], up: [0, 1, 0], fov: 40 },
  };
};

/** 10 · "I'M IN THE TREES, I'M IN THE BREEZE" — copas ao vento; a câmera voa entre os galhos e a Lucy aparece e some atrás dos troncos. */
const c10Copas: Diretor = (f, fps) => {
  const t = f / fps;
  const camZ = 7 - 5.4 * t;
  const camX = 0.3 * Math.sin(t * 1.4);
  const camY = 4.8 + 0.5 * Math.sin(t * 1.1) - 0.5 * t;
  const zL = 2.5 - 5.5 * t;
  const { J, quique } = passada((2.5 - zL) * 1.9, 1, true);
  J.headYaw = 0.35 * janela(t, 1.2, 2.0, 0.25); // olha para a câmera de relance
  return {
    lucy: { position: [COPAS.trilhaX, quique, zL], yaw: Math.PI, joints: J },
    snow: null,
    foco: [2.5, 0, camZ - 4],
    exposicao: 1.25,
    shot: { position: [camX, camY, camZ], target: [camX + 2.4, camY - 1.6, camZ - 6], up: [0.1 * Math.sin(t * 1.2), 1, 0], fov: 50 },
  };
};

/** 11 · "MY FOOTSTEPS ON THE GROUND" — rente ao chão da floresta: a cada passo da Lucy nasce uma pegada brilhante. */
const VEL_CHAO = 4.4;
const PASSO_CHAO = 2.0; // radianos de passada por bloco andado
const c11Chao: Diretor = (f, fps, dur) => {
  const t = f / fps;
  const dist = VEL_CHAO * t;
  const x = -6 + dist;
  const fase = dist * PASSO_CHAO;
  const { J, quique } = passada(fase, 1, true);
  // o pé pisa quando a perna está toda à frente: esquerda em π/2, direita em 3π/2 (+2πk)
  const pegadas: Array<[number, number, number]> = [];
  for (let k = 0; ; k++) {
    const faseK = Math.PI / 2 + k * Math.PI;
    if (faseK > fase) break;
    const d = faseK / PASSO_CHAO;
    pegadas.push([-6 + d + 0.28, k % 2 === 0 ? -0.13 : 0.13, Math.round((d / VEL_CHAO) * fps)]);
  }
  const e = avanco(f, fps, dur);
  return {
    lucy: { position: [x, quique, 0], yaw: Math.PI / 2, joints: J },
    snow: null,
    foco: [x, 0, 0],
    pegadas,
    shot: { position: [x + 1.9, 0.75 + 0.15 * e, 2.2], target: [x - 0.4, 0.5 + 0.1 * e, 0], up: [0, 1, 0], fov: 40 },
  };
};

/** 12 · "YOU'LL SEE MY FACE IN EVERY PLACE" — Snow vira a cabeça de um lado para o outro; silhuetas da Lucy surgem na névoa. */
const c12Nevoa: Diretor = (f, fps) => {
  const t = f / fps;
  const base = pontoDaTrilha(12);
  const yaw0 = rumoDaTrilha(12) + Math.PI; // de frente para o começo da trilha
  // olhadas bruscas: cada troca é uma mola dura
  const trocas: Array<[number, number]> = [[0.05, 1.0], [0.75, -1.1], [1.5, 0.9], [2.25, -1.2], [3.0, 0.35]];
  let cabeca = 0;
  let anterior = 0;
  trocas.forEach(([quando, alvo]) => {
    cabeca += (alvo - anterior) * mola(f - quando * fps, fps, 14, 230);
    anterior = alvo;
  });
  const S = parado();
  S.headYaw = cabeca * 0.75;
  S.headPitch = 0.05;
  S.armLPitch = S.armRPitch = 0.3;
  S.armLBend = S.armRBend = 0.7;
  S.armLRoll = S.armRRoll = 0.2;
  S.rootPitch = 0.03 * Math.sin(t * 5); // respiração ofegante
  const yawS = yaw0 + cabeca * 0.3;
  // a cada olhada, uma Lucy translúcida aparece atrás dele, do lado para onde ele olha
  const atras: V3 = [-Math.sin(yaw0), 0, -Math.cos(yaw0)];
  const esquerda: V3 = [Math.cos(yaw0), 0, -Math.sin(yaw0)];
  const fantasmas: Ator[] = trocas.slice(0, 4).map(([quando, alvo], i) => {
    const lado = Math.sign(alvo);
    const p = somaV(base, escV(atras, 5.5 + i * 0.8), escV(esquerda, lado * (2.6 + (i % 2) * 0.9)));
    return {
      position: p,
      yaw: Math.atan2(base[0] - p[0], base[2] - p[2]),
      joints: { ...parado(), headPitch: 0.04 },
      opacity: 0.5 * janela(t, quando + 0.12, quando + 0.68, 0.12),
      tint: "#d8e8ff",
      glow: 0.55,
    };
  });
  const ang = yaw0 + 0.45 + t * 0.22;
  return {
    lucy: null,
    snow: { position: base, yaw: yawS, joints: S },
    fantasmas,
    foco: base,
    shot: {
      position: somaV(base, [Math.sin(ang) * 3.0, 1.7, Math.cos(ang) * 3.0], mao(t, 1.6)),
      target: somaV(base, [0, 1.45, 0]),
      up: [0, 1, 0],
      fov: 42,
    },
  };
};

/* ── Clímax (clareira): marcações compartilhadas entre os quatro cortes ── */

const LUCY_CLIMAX: V3 = [0, 0, -0.78];
const SNOW_CLIMAX_Z = 1.25;

function lucyEstendendo(): Joints {
  const L = parado();
  L.armRPitch = 1.32;
  L.armRBend = 0.12;
  L.armRRoll = 0.05;
  L.headPitch = 0.04;
  return L;
}

function snowAvancando(avan: number): Joints {
  const S = parado();
  S.armLPitch = mix(0.9, 1.42, avan);
  S.armLBend = 0.1;
  S.spinePitch = 0.22 * avan;
  S.legLPitch = 0.55 * avan;
  S.legLBend = 0.35 * avan + 0.04;
  S.legRPitch = -0.35 * avan;
  S.headPitch = -0.05;
  return S;
}

function snowEmChoque(r: number): Joints {
  const S = snowAvancando(1);
  S.armLPitch = mix(1.42, 0.5, r); // a mão fecha no vazio e volta
  S.armLBend = mix(0.1, 1.25, r);
  S.armRPitch = mix(0.1, 2.35, r); // a outra mão vai à cabeça
  S.armRBend = mix(0.15, 1.95, r);
  S.armRRoll = mix(0.06, -0.25, r);
  S.spinePitch = mix(0.22, -0.18, r);
  S.headPitch = mix(-0.05, 0.18, r);
  S.headYaw = 0.2 * r;
  S.legRPitch = mix(-0.35, -0.4, r);
  S.legLPitch = mix(0.55, 0.1, r);
  S.legLBend = mix(0.39, 0.08, r);
  return S;
}

/** 13 · "YOU CAN" — falsa esperança: luz dourada, as mãos quase se tocam; dolly-in rápido. */
const c13Quase: Diretor = (f, fps, dur) => {
  const avan = mola(f, fps, 14, 220);
  const cam = mola(f, fps, 20, 260, 0.6);
  return {
    lucy: { position: LUCY_CLIMAX, yaw: 0, joints: lucyEstendendo() },
    snow: { position: [0, 0, mix(SNOW_CLIMAX_Z, 0.7, avan)], yaw: Math.PI, joints: snowAvancando(avan) },
    foco: [0, 0, 0],
    enquadrar: [[-0.36, 1.3, -0.05], [0, 1.85, LUCY_CLIMAX[2]], [0, 1.85, mix(SNOW_CLIMAX_Z, 0.7, avan)]],
    shot: { position: mixV([-3.9, 1.5, 0.45], [-2.5, 1.42, 0.08], cam), target: [-0.36, 1.36, -0.05], up: [0, 1, 0], fov: mix(36, 27, limitar(f / dur)) },
  };
};

/** 14 · "YOU CAN'T" — corte seco para vermelho/azul: a Lucy era miragem e vira pétalas; ele recua com a mão na cabeça. */
const c14Choque: Diretor = (f, fps) => {
  const r = mola(f - 4, fps, 12, 160);
  const e = mola(f, fps, 18, 200);
  const treme = 0.13 * Math.exp(-f / 10);
  const tremor: V3 = [Math.sin(f * 2.7) * treme, Math.sin(f * 3.3 + 1) * treme, Math.sin(f * 2.1 + 2) * treme];
  return {
    lucy: { position: LUCY_CLIMAX, yaw: 0, joints: lucyEstendendo(), opacity: 1 - limitar((f - 3) / 5) },
    snow: { position: [0, 0, mix(0.7, 1.35, r)], yaw: Math.PI, joints: snowEmChoque(r) },
    desfaz: { quadro: 3, origem: LUCY_CLIMAX },
    foco: [0, 0, 0.3],
    shot: {
      position: somaV(mixV([-2.5, 1.42, 0.08], [-3.6, 1.65, 0.9], e), tremor),
      target: mixV([-0.36, 1.36, -0.05], [0, 1.2, 0.3], e),
      up: inclinado([-1, 1.3, 0], [0, 1.2, 0], Math.sin(f * 1.9) * treme),
      fov: mix(27, 40, e),
    },
    exposicao: 1 + 0.6 * Math.exp(-f / 3),
  };
};

/** Ângulo (em volta do Snow) em que a câmera termina o "YOU CAN'T" e começa o giro. */
const SNOW_GIRO: V3 = [0, 0, 1.35];
const ANG_GIRO = Math.atan2(-3.6 - SNOW_GIRO[0], 0.9 - SNOW_GIRO[2]);

/** 15 · "CATCH ME" — paranoia: a câmera dá a volta inteira em volta dele; silhuetas sorriem entre os troncos. */
const c15Giro: Diretor = (f, fps, dur) => {
  const k = limitar(f / dur);
  const giro = suave(k) * TAU;
  const ang = ANG_GIRO + giro;
  const S = snowEmChoque(1);
  S.armRPitch = mix(2.35, 1.1, k);
  S.armRBend = mix(1.95, 0.9, k);
  S.headYaw = 0.8 * Math.sin(k * 10);
  S.spinePitch = -0.05;
  const fantasmas: Ator[] = [0, 1, 2, 3].map((i) => {
    const a = ANG_GIRO + Math.PI + (i + 0.5) * (Math.PI / 2);
    const p: V3 = [SNOW_GIRO[0] + Math.sin(a) * 7, 0, SNOW_GIRO[2] + Math.cos(a) * 7];
    // aparece quando a câmera passa do lado oposto (ela fica no fundo do quadro)
    const alinhado = Math.max(0, Math.cos(ang + Math.PI - a));
    return {
      position: p,
      yaw: Math.atan2(SNOW_GIRO[0] - p[0], SNOW_GIRO[2] - p[2]),
      joints: { ...parado(), headPitch: 0.06, armLRoll: 0.3, armRRoll: 0.3 },
      opacity: 0.42 * Math.pow(alinhado, 6),
      tint: "#5ee6ff",
      glow: 1.1,
    };
  });
  return {
    lucy: null,
    snow: { position: SNOW_GIRO, yaw: Math.PI + giro * 0.25, joints: S },
    fantasmas,
    foco: SNOW_GIRO,
    exposicao: 1.3,
    shot: {
      position: [SNOW_GIRO[0] + Math.sin(ang) * 3.4, 1.55, SNOW_GIRO[2] + Math.cos(ang) * 3.4],
      target: [SNOW_GIRO[0], 1.45, SNOW_GIRO[2]],
      up: inclinado([Math.sin(ang), 1.55, Math.cos(ang)], [0, 1.45, 0], Math.sin(k * Math.PI) * 0.12),
      fov: 42,
    },
  };
};

/** 16 · "NOW" — o giro trava num plano aberto subindo: Snow sozinho e derrotado no centro da clareira, luz fria da madrugada. */
const c16Agora: Diretor = (f, fps, dur) => {
  const t = f / fps;
  const cede = mola(f, fps, 20, 60);
  const derrota = parado();
  derrota.spinePitch = 0.36;
  derrota.headPitch = -0.5;
  derrota.armLPitch = derrota.armRPitch = 0.08;
  derrota.armLRoll = derrota.armRRoll = 0.02;
  derrota.armLBend = derrota.armRBend = 0.1;
  derrota.legLBend = derrota.legRBend = 0.18;
  derrota.rootPitch = 0.04 + Math.sin(t * 1.6) * 0.01;
  const de = snowEmChoque(1);
  de.armRPitch = 1.1;
  de.armRBend = 0.9;
  de.spinePitch = -0.05;
  const e = avanco(f, fps, dur);
  const inicio: V3 = [SNOW_GIRO[0] + Math.sin(ANG_GIRO) * 3.4, 1.55, SNOW_GIRO[2] + Math.cos(ANG_GIRO) * 3.4];
  return {
    lucy: null,
    snow: { position: SNOW_GIRO, yaw: Math.PI + TAU * 0.25, joints: mixJoints(de, derrota, cede) },
    foco: SNOW_GIRO,
    shot: {
      position: mixV(inicio, [SNOW_GIRO[0] - 2.2, 3.2, SNOW_GIRO[2] - 3.4], e),
      target: mixV([SNOW_GIRO[0], 2.2, SNOW_GIRO[2]], [SNOW_GIRO[0], 1.9, SNOW_GIRO[2]], e),
      up: [0, 1, 0],
      fov: mix(42, 46, e),
    },
    exposicao: 1.15,
  };
};


/* ── Final feliz: a tag "now you can't catch me now" e o instrumental ── */

/** Pose de derrota (cabeça baixa, ombros caídos). */
function derrotado(t: number): Joints {
  const J = parado();
  J.spinePitch = 0.32;
  J.headPitch = -0.45;
  J.armLPitch = J.armRPitch = 0.08;
  J.armLRoll = J.armRRoll = 0.02;
  J.armLBend = J.armRBend = 0.1;
  J.legLBend = J.legRBend = 0.16;
  J.rootPitch = 0.04 + Math.sin(t * 1.6) * 0.01;
  return J;
}

/** Risadinha: mão na boca e a cabeça balançando. */
function rindo(t: number, k: number, mao: "L" | "R" = "R"): Joints {
  const J = parado();
  const bob = Math.sin(t * 15) * 0.1 * k;
  if (mao === "R") {
    J.armRPitch = 2.05 * k;
    J.armRBend = 1.9 * k + 0.14;
    J.armRRoll = -0.35 * k;
  } else {
    J.armLPitch = 2.05 * k;
    J.armLBend = 1.9 * k + 0.14;
    J.armLRoll = -0.35 * k;
  }
  J.headRoll = 0.16 * k + bob;
  J.headPitch = 0.08 * k + Math.abs(bob) * 0.5;
  J.spinePitch = 0.08 * k;
  return J;
}

const NO_FIM: V3 = [0, 0, 1.0];

/**
 * 17a · "NOW YOU CAN'T" — a Lucy volta num estalo de brilhos atrás do Snow, cutuca o
 * ombro dele; ele dá um pulinho de susto, vira, vê a Lucy e solta coraçõezinhos; ela ri.
 */
const c17Volta: Diretor = (f, fps, dur) => {
  const t = f / fps;
  const S0 = NO_FIM;
  // Snow de frente para a câmera; a Lucy surge atrás, um pouco ao lado
  const surge = mola(f - 3, fps, 9, 170, 0.6);
  const chega = mola(f - 12, fps, 16, 120);
  const lucyPos: V3 = [S0[0] - 0.62, 0, S0[2] - mix(1.05, 0.6, chega)];
  const cutuca = janela(f, 16, 27, 2);
  const L = parado();
  L.armLPitch = 1.55 * cutuca + Math.sin(f * 1.3) * 0.18 * cutuca;
  L.armLBend = 0.25 * cutuca + 0.14;
  L.headRoll = 0.12;
  L.headPitch = 0.05;
  const riso = mola(f - 30, fps, 14, 140);
  const Lr = rindo(t, riso, "R");
  const lucyJ = mixJoints(L, Lr, riso);
  lucyJ.armLPitch = mix(L.armLPitch, 0.1, riso);
  const vaiCorrer = limitar((f - 50) / 6);
  const lucyYaw = mix(0, -Math.PI / 2, mola(f - 48, fps, 14, 150));
  // Snow: triste -> pulinho de susto -> vira -> alegria
  const susto = janela(f, 21, 30, 2);
  const pulo = Math.max(0, Math.sin(Math.PI * limitar((f - 21) / 9))) * 0.22;
  const vira = mola(f - 25, fps, 13, 150);
  const alegria = mola(f - 31, fps, 12, 130);
  const triste = derrotado(t);
  const assustado: Joints = { ...parado(), armLRoll: 0.75, armRRoll: 0.75, armLPitch: -0.2, armRPitch: -0.2, armLBend: 0.5, armRBend: 0.5, headPitch: 0.2, spinePitch: -0.08, legLBend: 0.5, legRBend: 0.5 };
  const feliz: Joints = { ...parado(), armLPitch: 0.5, armRPitch: 0.5, armLBend: 0.9, armRBend: 0.9, armLRoll: -0.15, armRRoll: -0.15, headRoll: -0.15, headPitch: 0.06, spinePitch: 0.04 };
  feliz.stretch = 1 + Math.sin(t * 12) * 0.02 * alegria;
  let snowJ = mixJoints(triste, assustado, limitar(susto * 1.4));
  if (f > 30) snowJ = mixJoints(assustado, feliz, alegria);
  return {
    lucy: { position: [lucyPos[0] - vaiCorrer * 0.4, 0, lucyPos[2]], yaw: lucyYaw, joints: lucyJ, escala: surge },
    snow: { position: [S0[0], pulo, S0[2]], yaw: mix(0, Math.PI, vira), joints: snowJ },
    foco: S0,
    coracoes: [
      { origem: [S0[0] - 0.62, 1.0, S0[2] - 1.05], desde: 0.1, rajada: 22, espalha: 1.1, tamanho: 0.12, textura: "glitter_2" },
      { origem: [S0[0], 2.25, S0[2]], desde: 1.1, rajada: 5, espalha: 0.45, tamanho: 0.2 },
    ],
    shot: {
      position: mixV([S0[0] - 1.6, 1.4, S0[2] + 3.3], [S0[0] - 1.25, 1.42, S0[2] + 2.7], avanco(f, fps, dur)),
      target: [S0[0] - 0.35, 1.3, S0[2] - 0.3],
      up: [0, 1, 0],
      fov: 40,
    },
    exposicao: 1.08,
  };
};

/** Centro da corrida em roda e o quadro (da cena) em que ele a alcança: no último "NOW". */
const RODA: V3 = [0, 0, 0];
const RAIO_RODA = 1.7;
const ALCANCA = 1420 - 1375;

/**
 * 17b · "CATCH ME NOW" — pega-pega em roda pela clareira; no "NOW" ele alcança, ela vira,
 * os dois se abraçam e giram, e estoura uma chuva de corações.
 */
function noAbraco(f: number, fps: number) {
  const tc = ALCANCA / fps;
  const t = f / fps;
  const omega = 2.3;
  const th = (tt: number) => 0.6 + omega * tt;
  const folga = (tt: number) => mix(1.5, 0.32, suave(limitar(tt / tc)));
  const naRoda = (a: number): V3 => [RODA[0] + Math.sin(a) * RAIO_RODA, 0, RODA[2] + Math.cos(a) * RAIO_RODA];
  const rumo = (a: number) => Math.atan2(Math.cos(a), -Math.sin(a));
  const tt = Math.min(t, tc);
  const pL = naRoda(th(tt));
  const pS = naRoda(th(tt) - folga(tt));
  const meio = mixV(pL, pS, 0.5);
  return { t, tc, pL, pS, meio, yawL: rumo(th(tt)), yawS: rumo(th(tt) - folga(tt)) };
}

const c17Pega: Diretor = (f, fps) => {
  const { t, tc, pL, pS, meio, yawL, yawS } = noAbraco(f, fps);
  const abraco = t < tc ? 0 : mola(f - ALCANCA, fps, 13, 150);
  // corrida
  const corridaL = passada(t * 9.5, 1, true);
  const corridaS = passada(t * 9.5 + 1.2, 1, true);
  corridaL.J.headYaw = 0.9 + Math.sin(t * 6) * 0.1; // olha para trás, rindo
  corridaL.J.headRoll = 0.12;
  corridaS.J.armLPitch = corridaS.J.armRPitch = 1.15; // braços esticados para pegar
  corridaS.J.armLBend = corridaS.J.armRBend = 0.25;
  // abraço girando: os dois de frente, braços em volta um do outro
  const linha = Math.atan2(pL[0] - pS[0], pL[2] - pS[2]);
  const giro = t < tc ? 0 : 3.4 * (1 - Math.exp(-(t - tc) * 1.6)) / 1.6;
  const ang = linha + giro;
  const meia = 0.21;
  // ele a ergue no "NOW" e a segura no alto durante o giro: ela de braços nos ombros dele,
  // balançando os pés; ele olha para cima. O rosto dela fica acima da cabeça dele.
  const abracoJ = (lado: number): Joints =>
    lado > 0
      ? { ...parado(), armLPitch: 0.95, armRPitch: 0.95, armLRoll: -0.35, armRRoll: -0.35, armLBend: 0.7, armRBend: 0.7, headRoll: 0.18, headPitch: -0.22, spinePitch: 0.04 }
      : { ...parado(), armLPitch: 1.35, armRPitch: 1.35, armLRoll: -0.45, armRRoll: -0.45, armLBend: 0.9, armRBend: 0.9, headRoll: -0.1, headPitch: 0.32, spinePitch: -0.04 };
  const ergue = t < tc ? 0 : mola(f - ALCANCA, fps, 12, 170) * 0.75;
  const lucyAb: V3 = [meio[0] + Math.sin(ang) * meia, ergue, meio[2] + Math.cos(ang) * meia];
  const snowAb: V3 = [meio[0] - Math.sin(ang) * meia, 0, meio[2] - Math.cos(ang) * meia];
  const lucyJ = mixJoints(corridaL.J, abracoJ(1), abraco);
  const noAlto = limitar(ergue * 3);
  lucyJ.legLBend = mix(lucyJ.legLBend ?? 0, 0.95 + Math.sin(t * 10) * 0.25, noAlto);
  lucyJ.legRBend = mix(lucyJ.legRBend ?? 0, 0.95 + Math.sin(t * 10 + Math.PI) * 0.25, noAlto);
  // câmera: roda aberta em volta da corrida; no abraço, vai para trás do ombro dele e gira
  // junto com o casal (o fundo é que roda), sempre de frente para o rosto dela, sem quique
  const angCam = -0.4 + t * 0.35;
  const longe: V3 = [RODA[0] + Math.sin(angCam) * 5.4, 2.5, RODA[2] + Math.cos(angCam) * 5.4];
  const kc = t < tc ? 0 : mola(f - ALCANCA, fps, 20, 90);
  // a chegada é em arco em volta do casal (em linha reta ela passaria rente às cabeças)
  const angLonge = Math.atan2(longe[0] - meio[0], longe[2] - meio[2]);
  const rLonge = Math.hypot(longe[0] - meio[0], longe[2] - meio[2]);
  const base = linha + Math.PI - 0.55 - angLonge;
  const angC = angLonge + (Math.atan2(Math.sin(base), Math.cos(base)) + giro) * kc;
  const rC = mix(rLonge, 4.8, kc);
  const camera: V3 = [meio[0] + Math.sin(angC) * rC, mix(longe[1], 2.45, kc), meio[2] + Math.cos(angC) * rC];
  const k = abraco;
  return {
    lucy: { position: mixV([pL[0], corridaL.quique, pL[2]], lucyAb, k), yaw: mix(yawL, ang + Math.PI, k), joints: lucyJ },
    snow: { position: mixV([pS[0], corridaS.quique, pS[2]], snowAb, k), yaw: mix(yawS, ang, k), joints: mixJoints(corridaS.J, abracoJ(-1), abraco) },
    foco: meio,
    coracoes: [
      { origem: [meio[0], 2.7, meio[2]], desde: tc + 0.05, rajada: 26, espalha: 1.6, tamanho: 0.22 },
      { origem: [meio[0], 2.8, meio[2]], desde: tc + 0.3, taxa: 6, espalha: 0.5, tamanho: 0.16 },
    ],
    shot: {
      position: camera,
      target: mixV([RODA[0], 0.9, RODA[2]], [meio[0], 1.75, meio[2]], kc),
      up: [0, 1, 0],
      fov: mix(44, 38, kc),
    },
    exposicao: 1.08,
  };
};

/** 18 · instrumental — sentados juntinhos olhando o sol baixo, de mãos dadas; a câmera dá a volta e sobe. */
const RUMO_SOL = Math.atan2(0.9, -0.5); // de frente para o sol da clareira dourada
const c18Fim: Diretor = (f, fps, dur) => {
  const t = f / fps;
  const frente: V3 = [Math.sin(RUMO_SOL), 0, Math.cos(RUMO_SOL)];
  const esquerda: V3 = [Math.cos(RUMO_SOL), 0, -Math.sin(RUMO_SOL)];
  const centro: V3 = [0, 0, 0];
  const sentado = (fase: number, lado: number): Joints => {
    const J = parado();
    J.legLPitch = 1.45 + Math.sin(t * 3.2 + fase) * 0.12;
    J.legRPitch = 1.45 + Math.sin(t * 3.2 + fase + 2.4) * 0.12;
    J.legLBend = J.legRBend = 0.08;
    // a mão do lado do outro desce entre os dois (de mãos dadas)
    if (lado > 0) {
      J.armRPitch = 0.35;
      J.armRRoll = -0.12;
      J.armLPitch = 0.55;
      J.armLBend = 0.6;
    } else {
      J.armLPitch = 0.35;
      J.armLRoll = -0.12;
      J.armRPitch = 0.55;
      J.armRBend = 0.6;
    }
    J.spinePitch = 0.05;
    return J;
  };
  // a Lucy deita a cabeça no ombro dele de vez em quando; os dois balançam juntinhos
  const encosta = mola(f - 20, fps, 16, 60);
  const L = sentado(0, 1);
  L.headRoll = -0.32 * encosta;
  L.headYaw = -0.15 * encosta;
  const S = sentado(1.3, -1);
  S.headRoll = 0.12 * encosta;
  S.headYaw = 0.12 * encosta;
  const balanca = Math.sin(t * 1.9) * 0.03;
  L.rootPitch = S.rootPitch = 0;
  const Y = -0.62; // quadril rente ao chão (pernas esticadas para a frente)
  const pS = somaV(centro, escV(esquerda, -0.28), [0, Y, 0]);
  const pL = somaV(centro, escV(esquerda, 0.28 - encosta * 0.04), [0, Y, 0]);
  L.headPitch = S.headPitch = 0.12 + balanca;
  // câmera: começa atrás dos dois, olhando o pôr do sol com eles; contorna pelo lado da Lucy e
  // termina de frente, nos rostos (bochechas, a cabeça dela no ombro dele) com a última chuva de corações
  const e = suave(limitar((f - 12) / Math.max(1, dur - 56)));
  const ang = RUMO_SOL + mix(Math.PI, 0.5, e);
  const raio = mix(5.4, 4.0, e);
  const position: V3 = [centro[0] + Math.sin(ang) * raio, mix(2.2, 1.1, e), centro[2] + Math.cos(ang) * raio];
  const olhar = mixV(somaV(centro, escV(frente, 3), [0, 1.3, 0]), [centro[0], 0.8, centro[2]], e);
  return {
    lucy: { position: pL, yaw: RUMO_SOL, joints: L },
    snow: { position: pS, yaw: RUMO_SOL, joints: S },
    foco: centro,
    coracoes: [
      { origem: [centro[0], 1.35, centro[2]], desde: 0.3, taxa: 3.2, espalha: 0.4, tamanho: 0.17 },
      { origem: [centro[0], 1.5, centro[2]], desde: (dur - 50) / fps, rajada: 16, espalha: 1.2, tamanho: 0.18 },
    ],
    enquadrar: [somaV(pS, [0, 0.7, 0]), somaV(pL, [0, 0.7, 0]), somaV(pS, [0, 2.15, 0]), somaV(pL, [0, 2.15, 0]), somaV(pS, escV(esquerda, -0.4)), somaV(pL, escV(esquerda, 0.4)), somaV(centro, escV(frente, 0.8))],
    shot: { position, target: olhar, up: [0, 1, 0], fov: mix(42, 40, e) },
    exposicao: 1.1,
  };
};

/* ───────────────────────── Os cortes ───────────────────────── */

type Cena = {
  preset: EnvironmentPreset;
  dirigir: Diretor;
  /** índice da frase em FRASES (sem frase = sem verso: o instrumental do fim) */
  frase?: number;
  /** fatia das palavras exibidas [de, até) — a tag do fim vira dois versos */
  palavras?: [number, number];
  /** quadro absoluto do corte (padrão: 1ª palavra menos `antes`) */
  inicio?: number;
  /** uma textura por palavra do verso, em rodízio */
  texturas: string[];
  /** borda do adesivo (padrão: branca) */
  contorno?: string;
  contornoTextura?: string;
  emissivo?: Record<string, number>;
  entrada?: Lyric3D["enter"];
  saida?: Lyric3D["exit"];
  /** "tela": no alto do quadro; "mundo": acima do Snow, girando com a câmera; "gigante": palavra enorme */
  texto?: "tela" | "mundo" | "gigante";
  /** altura do verso no quadro (fração da altura visível; negativo = embaixo). Padrão 0.43 (16:9) / 0.27 (9:16) */
  alto?: number;
  /** idem, só no 9:16 (padrão 0.27) */
  altoRetrato?: number;
  /** quadros de corte antes da primeira palavra (o plano novo já está no ar quando ela cai) */
  antes?: number;
};

const B = bloco;
/** texturas por palavra: `base` em todas, com destaques em posições escolhidas */
const tex = (n: number, base: string, destaques: Record<number, string> = {}) => Array.from({ length: n }, (_, i) => B(destaques[i] ?? base));

const CENAS: Cena[] = [
  { preset: "mountain_cliff", dirigir: c1Encosta, frase: 0, texturas: tex(8, "pink_concrete", { 1: "red_wool", 7: "lime_wool" }) },
  { preset: "ivy_wall", dirigir: c2Muro, frase: 1, texturas: tex(6, "light_blue_concrete", { 1: "lime_wool", 5: "yellow_wool" }) },
  { preset: "golden_hall", dirigir: c3Danca, frase: 2, texturas: tex(6, "yellow_concrete", { 0: "purple_wool", 5: "pink_wool" }) },
  { preset: "quartz_corridor", dirigir: c4Corredor, frase: 3, texturas: tex(6, "pink_concrete", { 2: "red_wool", 5: "red_wool" }) },
  { preset: "snow_city", dirigir: c5Neve, frase: 4, texturas: tex(6, "light_blue_wool", { 1: "cyan_wool", 5: "cyan_wool" }) },
  { preset: "rain_lake", dirigir: c6Lago, frase: 5, texturas: tex(7, "cyan_wool", { 5: "light_blue_concrete", 6: "light_blue_concrete" }) },
  { preset: "fury_ruins", dirigir: c7Furia, frase: 6, texturas: tex(6, "orange_wool", { 5: "red_wool" }), emissivo: { [B("red_wool")]: 0.45 } },
  { preset: "rubble_field", dirigir: c8Escombros, frase: 7, texturas: tex(7, "purple_wool", { 4: "magenta_wool", 6: "magenta_wool" }) },
  // vista do alto: no 16:9 o vulto corre na metade de cima, então o verso vai embaixo
  { preset: "forest_edge", dirigir: c9Borda, frase: 8, texturas: tex(7, "lime_concrete", { 6: "yellow_wool" }), alto: -0.27 },
  { preset: "canopy", dirigir: c10Copas, frase: 9, texturas: tex(8, "lime_wool", { 4: "pink_wool", 5: "pink_wool", 6: "pink_wool", 7: "pink_wool" }) },
  { preset: "forest_floor", dirigir: c11Chao, frase: 10, texturas: tex(5, "lime_wool", { 1: "glowstone", 4: "orange_wool" }), emissivo: { [B("glowstone")]: 1.0 } },
  { preset: "misty_forest", dirigir: c12Nevoa, frase: 11, texturas: tex(7, "light_blue_wool", { 3: "pink_wool", 6: "pink_wool" }), antes: 4 },
  {
    preset: "clearing_gold",
    dirigir: c13Quase,
    frase: 12,
    texturas: [B("gold_block"), B("glowstone")],
    emissivo: { [B("glowstone")]: 0.75, [B("gold_block")]: 0.3 },
    saida: "shatter",
    antes: 0,
  },
  { preset: "clearing_shock", dirigir: c14Choque, frase: 13, texturas: [B("red_wool")], emissivo: { [B("red_wool")]: 0.55 }, entrada: "impact", antes: 0 },
  {
    preset: "clearing_cold",
    dirigir: c15Giro,
    frase: 14,
    texturas: [B("prismarine"), B("sea_lantern")],
    emissivo: { [B("sea_lantern")]: 0.9, [B("prismarine")]: 0.35 },
    texto: "mundo",
    antes: 0,
  },
  {
    preset: "clearing_dawn",
    dirigir: c16Agora,
    frase: 15,
    // azul firme com borda rosa: na neblina branca da madrugada, o sea lantern sumia
    texturas: [B("blue_wool")],
    contorno: "#ff9ec4",
    emissivo: { [B("blue_wool")]: 0.3 },
    entrada: "impact",
    texto: "gigante",
    antes: 0,
  },
  { preset: "clearing_gold", dirigir: c17Volta, frase: 16, palavras: [0, 3], texturas: [B("pink_wool"), B("yellow_wool"), B("light_blue_wool")] },
  { preset: "clearing_gold", dirigir: c17Pega, frase: 16, palavras: [3, 6], texturas: [B("lime_wool"), B("magenta_wool"), B("pink_concrete")], alto: -0.25, altoRetrato: -0.22 },
  { preset: "clearing_gold", dirigir: c18Fim, inicio: 1462, texturas: [] },
];

const quadrosDasPalavras = (fr: Frase) => fr.text.split(/\s+/).map((_, k) => fr.words[Math.min(k, fr.words.length - 1)].startFrame);
const fatia = (c: Cena): [number, number] => c.palavras ?? [0, FRASES[c.frase!].text.split(/\s+/).length];

/** Quadro em que cada corte começa. */
const INICIOS = CENAS.map((c, i) => {
  if (c.inicio !== undefined) return c.inicio;
  if (i === 0) return 0;
  return quadrosDasPalavras(FRASES[c.frase!])[fatia(c)[0]] - (c.antes ?? 3);
});
const FIM_DA_CENA = (i: number) => (i < CENAS.length - 1 ? INICIOS[i + 1] : FOLK_BALLAD_FRAMES);

/** O verso de cada corte, com o quadro de cada palavra vindo do JSON (null = sem verso). */
const VERSOS: Array<Lyric3D | null> = CENAS.map((c, i) => {
  if (c.frase === undefined) return null;
  const fr = FRASES[c.frase];
  const [de, ate] = fatia(c);
  const wordFrames = quadrosDasPalavras(fr).slice(de, ate);
  const texto = fr.text.split(/\s+/).slice(de, ate).join(" ");
  const proximoCorte = FIM_DA_CENA(i);
  const fimDaFrase = ate < fr.text.split(/\s+/).length ? proximoCorte : fr.endFrame;
  let endFrame: number;
  if (c.saida === "shatter") endFrame = INICIOS[i + 1]; // estilhaça quando o próximo entra
  else endFrame = Math.max(wordFrames[wordFrames.length - 1] + 8, Math.min(fimDaFrase, proximoCorte - 6));
  return { text: texto, startFrame: wordFrames[0], endFrame, wordFrames, textures: c.texturas, enter: c.entrada, exit: c.saida };
});

/* ───────────────────────── Efeitos do clipe ───────────────────────── */

/** Lucy se desfazendo em pétalas e folhas (de cima para baixo), levadas pelo vento. */
const Desfazer: React.FC<{ origem: V3; segundos: number }> = ({ origem, segundos }) => {
  const grupos = useMemo(() => {
    const feito = (texturas: string[], cor: string, tamanho: number, n: number, semente: number) =>
      texturas.map((nome, g) => {
        const sementes = Array.from({ length: n }, (_, i) => {
          const r = (k: number) => {
            const v = Math.sin((i + 1) * 12.9898 + (g + 1) * 78.233 + k * 37.719 + semente) * 43758.5453;
            return v - Math.floor(v);
          };
          return [r(1), r(2), r(3), r(4), r(5), r(6)];
        });
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
        const mat = new THREE.PointsMaterial({ map: voxelTexture(particula(nome)), color: cor, size: tamanho, transparent: true, alphaTest: 0.2, depthWrite: false });
        const pontos = new THREE.Points(geo, mat);
        pontos.frustumCulled = false;
        return { pontos, geo, mat, sementes };
      });
    return [...feito(["cherry_0", "cherry_4", "cherry_8"], "#ffffff", 0.1, 70, 1), ...feito(["leaf_0", "leaf_4", "leaf_8"], "#9fc46a", 0.11, 40, 2)];
  }, []);
  grupos.forEach(({ geo, mat, sementes }) => {
    const pos = geo.getAttribute("position") as THREE.BufferAttribute;
    sementes.forEach((r, i) => {
      const h = r[1] * 1.85; // altura de onde a pétala sai (a cabeça se desfaz primeiro)
      const solta = (1 - h / 1.85) * 0.22;
      const tau = segundos - solta;
      if (tau < 0) {
        pos.setXYZ(i, 0, -999, 0);
        return;
      }
      const ang = r[0] * TAU;
      const raio = 0.12 + r[2] * 0.2;
      const v: V3 = [Math.cos(ang) * (2.2 + r[3] * 3.4), 0.8 + r[4] * 2.4, Math.sin(ang) * (2.2 + r[3] * 3.4)];
      const freio = (1 - Math.exp(-tau * 1.8)) / 1.8;
      pos.setXYZ(
        i,
        origem[0] + Math.cos(ang) * raio + v[0] * freio + 1.3 * tau + Math.sin(tau * 3 + r[5] * 6) * 0.15,
        origem[1] + h + v[1] * freio - 0.35 * tau * tau,
        origem[2] + Math.sin(ang) * raio + v[2] * freio + Math.cos(tau * 2.6 + r[5] * 6) * 0.15,
      );
    });
    pos.needsUpdate = true;
    mat.opacity = 1 - limitar((segundos - 1.4) / 0.8);
  });
  return (
    <>
      {grupos.map((g, i) => (
        <primitive key={i} object={g.pontos} />
      ))}
    </>
  );
};

/** Pegadas que acendem quando o pé pisa e apagam devagar (o Bloom faz o brilho). */
const geoPegada = new THREE.BoxGeometry(0.17, 0.025, 0.27);
const matsPegada: THREE.MeshStandardMaterial[] = [];
const Pegadas: React.FC<{ pegadas: Array<[number, number, number]>; quadro: number }> = ({ pegadas, quadro }) => (
  <>
    {pegadas.map(([x, z, q], i) => {
      if (!matsPegada[i]) matsPegada[i] = new THREE.MeshStandardMaterial({ color: "#3a2a10", emissive: new THREE.Color("#ffc65a"), emissiveIntensity: 0 });
      const idade = (quadro - q) / 30;
      const acende = limitar(idade / 0.08) * Math.exp(-Math.max(0, idade - 0.1) * 1.4);
      matsPegada[i].emissiveIntensity = 3.2 * acende;
      return <mesh key={i} geometry={geoPegada} material={matsPegada[i]} position={[x, 0.014, z]} rotation={[0, 0, 0]} />;
    })}
  </>
);

/** Corações (sprites de pixel) que nascem, dão um "pop", sobem balançando e somem. */
const matsCoracao = new Map<string, THREE.SpriteMaterial>();
const Coracoes: React.FC<{ emissores: Emissor[]; segundos: number }> = ({ emissores, segundos }) => {
  const sprites: React.ReactNode[] = [];
  emissores.forEach((e, ei) => {
    const nascimentos: number[] = [];
    if (e.rajada) for (let j = 0; j < e.rajada; j++) nascimentos.push(e.desde + j * 0.01);
    if (e.taxa) for (let tt = e.desde; tt <= Math.min(e.ate ?? 1e9, segundos); tt += 1 / e.taxa) nascimentos.push(tt);
    nascimentos.forEach((nasce, j) => {
      const tau = segundos - nasce;
      const r = (k: number) => {
        const v = Math.sin((j + 1) * 12.9898 + (ei + 1) * 78.233 + k * 37.719) * 43758.5453;
        return v - Math.floor(v);
      };
      const vida = 1.5 + r(1) * 0.9;
      if (tau < 0 || tau > vida) return;
      const ang = r(2) * TAU;
      const espalha = e.espalha ?? 0.5;
      const rajada = !!e.rajada;
      const vel = rajada ? espalha * (1.2 + r(3) * 1.6) : espalha * r(3) * 0.4;
      const freio = (1 - Math.exp(-tau * 3)) / 3;
      const sobe = rajada ? 1.1 + r(4) * 1.2 : 0.55 + r(4) * 0.45;
      const x = e.origem[0] + Math.cos(ang) * vel * (rajada ? freio : tau) + Math.sin(tau * 3.4 + r(5) * 6) * 0.08;
      const y = e.origem[1] + sobe * (rajada ? freio * 1.6 + tau * 0.25 : tau);
      const z = e.origem[2] + Math.sin(ang) * vel * (rajada ? freio : tau) + Math.cos(tau * 3.1 + r(6) * 6) * 0.08;
      const pop = limitar(tau / 0.1) * (1 + 0.35 * Math.sin(limitar(tau / 0.3) * Math.PI));
      const alfa = 1 - suave((tau - (vida - 0.45)) / 0.45);
      const tamanho = (e.tamanho ?? 0.2) * (0.75 + r(7) * 0.5) * pop;
      const chave = `${e.textura ?? "heart"}#${ei}#${j % 40}`;
      let mat = matsCoracao.get(chave);
      if (!mat) {
        mat = new THREE.SpriteMaterial({ map: voxelTexture(particula(e.textura ?? "heart")), transparent: true, depthWrite: false, alphaTest: 0.05 });
        matsCoracao.set(chave, mat);
      }
      mat.opacity = alfa;
      sprites.push(<sprite key={`${ei}-${j}`} position={[x, y, z]} scale={[tamanho, tamanho, 1]} material={mat} />);
    });
  });
  return <>{sprites}</>;
};

/* ───────────────────────── Reenquadramento vertical ───────────────────────── */

/**
 * No 9:16 a lente vê só um terço da largura do 16:9. Gira a câmera para centrar os pontos
 * importantes, abre a lente (até 1,45x) e, se ainda não couber, recua ao longo do olhar.
 */
function reenquadrar(shot: CameraShot, alvos: V3[], aspecto: number): CameraShot {
  if (aspecto >= 1) return shot;
  const pos = new THREE.Vector3(...shot.position);
  const alvo = new THREE.Vector3(...shot.target);
  const distancia = alvo.distanceTo(pos);
  const frente = alvo.clone().sub(pos).normalize();
  const direita = new THREE.Vector3().crossVectors(frente, new THREE.Vector3(...shot.up)).normalize();
  const cima = new THREE.Vector3().crossVectors(direita, frente).normalize();
  const tanV0 = Math.tan((shot.fov * RAD) / 2);
  const pontos = alvos.map((p) => new THREE.Vector3(...p).sub(pos)).filter((d) => d.dot(frente) > 0.3);
  if (pontos.length === 0) return { ...shot, fov: (2 * Math.atan(tanV0 * 1.3)) / RAD };
  const angulos = pontos.map((d) => Math.atan2(d.dot(direita), d.dot(frente)));
  const centro = (Math.min(...angulos) + Math.max(...angulos)) / 2;
  const giro = new THREE.Quaternion().setFromAxisAngle(cima, -centro);
  const frente2 = frente.clone().applyQuaternion(giro);
  const direita2 = direita.clone().applyQuaternion(giro);
  const MARGEM = 0.78;
  const meia = (Math.max(...angulos) - Math.min(...angulos)) / 2;
  const tanV = Math.max(tanV0 * 1.08, Math.min(Math.tan(meia) / MARGEM / aspecto, tanV0 * 1.45));
  const k = tanV * aspecto * MARGEM;
  let recuo = 0;
  pontos.forEach((d) => {
    recuo = Math.max(recuo, Math.abs(d.dot(direita2)) / k - d.dot(frente2));
  });
  recuo = Math.min(Math.max(0, recuo), 5);
  const pos2 = pos.clone().addScaledVector(frente2, -recuo);
  const alvo2 = pos2.clone().addScaledVector(frente2, distancia + recuo);
  return { position: [pos2.x, pos2.y, pos2.z], target: [alvo2.x, alvo2.y, alvo2.z], up: [cima.x, cima.y, cima.z], fov: (2 * Math.atan(tanV)) / RAD };
}

/* ───────────────────────── Mundo 3D ───────────────────────── */

/** Pretos pastel, um toque rosado e um pouco mais de cor: o "filtro fofo" do clipe todo. */
const GRADE_FOFA = { lift: [0.05, 0.035, 0.07] as [number, number, number], saturation: 1.1, tint: "#fff0f6", tintAmount: 0.35 };
const EXPOSICAO_FOFA = 1.12;

/** Atraso de cabelo/roupa de um personagem, olhando os quadros anteriores da mesma cena. */
function balanco(cena: number, local: number, fps: number, quem: "lucy" | "snow"): Secondary | undefined {
  const dur = FIM_DA_CENA(cena) - INICIOS[cena];
  const atual = CENAS[cena].dirigir(local, fps, dur)[quem];
  if (!atual) return undefined;
  return secondaryMotion(
    (q) => {
      const m = CENAS[cena].dirigir(Math.max(0, q), fps, dur)[quem];
      return m ?? atual;
    },
    local,
    fps,
  );
}

const Mundo: React.FC<{ indice: number; frame: number; fps: number; aspecto: number }> = ({ indice, frame, fps, aspecto }) => {
  const cena = CENAS[indice];
  const inicio = INICIOS[indice];
  const local = frame - inicio;
  const m = cena.dirigir(local, fps, FIM_DA_CENA(indice) - inicio);
  const retrato = aspecto < 1;
  const atores = [m.lucy, m.snow].filter((a): a is Ator => !!a && (a.opacity ?? 1) > 0.3 && (a.escala ?? 1) > 0.3);
  const corpo = (a: Ator): V3[] => {
    const [x, y, z] = a.position;
    const r = 0.42;
    return [[x, y + 0.1, z], [x, y + 2.1, z], [x + r, y + 1.3, z], [x - r, y + 1.3, z], [x, y + 1.3, z + r], [x, y + 1.3, z - r]];
  };
  const alvos = m.enquadrar ?? atores.flatMap(corpo);
  const shot = reenquadrar(m.shot, alvos, aspecto);
  const visao = shotFrame(shot, aspecto);

  // versos no ar neste quadro; nenhum sobra no corte seguinte (exceto o estilhaço do "YOU CAN", que é a transição)
  const versos = VERSOS.map((v, i) => ({ v, i })).filter(
    (x): x is { v: Lyric3D; i: number } =>
      !!x.v &&
      frame >= x.v.startFrame &&
      frame <= (x.v.endFrame ?? 0) + (x.v.exit === "shatter" ? 16 : 6) &&
      (x.v.exit === "shatter" || frame < FIM_DA_CENA(x.i)),
  );
  const ateOAlvo = Math.hypot(shot.target[0] - shot.position[0], shot.target[1] - shot.position[1], shot.target[2] - shot.position[2]);

  const texto = (v: Lyric3D, i: number) => {
    const c = CENAS[i];
    const modo = c.texto ?? "tela";
    const contorno = c.contorno ?? "#ffffff";
    if (modo === "mundo" && m.snow) {
      // acima do Snow, de frente para a câmera mas com atraso: o giro aparece em 3D
      const sobre: V3 = [m.snow.position[0], m.snow.position[1] + (retrato ? 2.75 : 2.5), m.snow.position[2]];
      const yaw = Math.atan2(shot.position[0] - sobre[0], shot.position[2] - sobre[2]) - 0.55 * Math.sin(limitar(local / 20) * Math.PI);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0));
      return (
        <VoxelTypography
          key={i}
          lyric={v}
          endFrame={v.endFrame!}
          frame={frame}
          fps={fps}
          position={sobre}
          quaternion={[q.x, q.y, q.z, q.w]}
          maxWidth={retrato ? 1.7 : 2.7}
          maxHeight={1.1}
          maxCell={0.2}
          charsPerRow={retrato ? 6 : 10}
          outline={contorno}
          emissive={c.emissivo}
          cute
        />
      );
    }
    const gigante = modo === "gigante";
    const dist = gigante ? 3.2 : Math.min(4.2, Math.max(0.8, ateOAlvo * 0.55));
    const alturaVisivel = 2 * dist * Math.tan((shot.fov * RAD) / 2);
    const alto = gigante ? (retrato ? 0.2 : 0.22) : retrato ? c.altoRetrato ?? 0.27 : c.alto ?? 0.43;
    const subir = alturaVisivel * alto;
    const posicao: V3 = [
      shot.position[0] + visao.frente.x * dist + visao.cima.x * subir,
      shot.position[1] + visao.frente.y * dist + visao.cima.y * subir,
      shot.position[2] + visao.frente.z * dist + visao.cima.z * subir,
    ];
    return (
      <VoxelTypography
        key={i}
        lyric={v}
        endFrame={v.endFrame!}
        frame={frame}
        fps={fps}
        position={posicao}
        quaternion={visao.quaternion}
        maxWidth={alturaVisivel * aspecto * (gigante ? (retrato ? 0.8 : 0.6) : retrato ? 0.9 : 0.84)}
        maxHeight={alturaVisivel * (gigante ? (retrato ? 0.26 : 0.36) : retrato ? 0.22 : 0.25)}
        charsPerRow={gigante ? 4 : retrato ? 9 : 18}
        maxCell={gigante ? 2 : retrato ? 0.2 : 0.165}
        outline={contorno}
        outlineTexture={c.contornoTextura}
        emissive={c.emissivo}
        castShadow={false}
        cute
      />
    );
  };

  const bloom = bloomFor(cena.preset);
  const personagem = (a: Ator, skinPath: string, quem?: "lucy" | "snow", extra: Partial<React.ComponentProps<typeof VoxelCharacter>> = {}) => (
    <VoxelCharacter
      skinPath={skinPath}
      position={a.position}
      yaw={a.yaw}
      joints={a.joints}
      opacity={a.opacity ?? 1}
      tint={a.tint}
      glow={a.glow}
      scale={a.escala ?? 1}
      secondary={quem ? balanco(indice, local, fps, quem) : undefined}
      cute
      {...extra}
    />
  );
  return (
    <>
      <VoxelCamera shot={shot} exposure={exposureFor(cena.preset) * (m.exposicao ?? 1) * EXPOSICAO_FOFA} />
      {m.preenche ? <pointLight position={m.preenche.position} color={m.preenche.color} intensity={m.preenche.intensity} distance={6} decay={2} /> : null}
      <VoxelEnvironment
        preset={cena.preset}
        time={frame / fps}
        focus={m.foco}
        lightScale={m.luz ?? 1}
        fogScale={m.nevoa ?? 1}
        rimScale={m.recorte ?? 1}
        camera={shot.position}
      />
      {m.lucy && (m.lucy.escala ?? 1) > 0.01 ? personagem(m.lucy, LUCY, "lucy", m.lucy.position[1] < -0.1 ? { ground: 0 } : {}) : null}
      {m.snow ? personagem(m.snow, SNOW, "snow", m.snow.position[1] < -0.1 ? { ground: 0 } : {}) : null}
      {(m.fantasmas ?? []).map((g, i) =>
        (g.opacity ?? 1) > 0.01 ? <React.Fragment key={`fantasma${i}`}>{personagem(g, LUCY, undefined, { contactShadow: 0, alive: false })}</React.Fragment> : null,
      )}
      {m.desfaz && local >= m.desfaz.quadro ? <Desfazer origem={m.desfaz.origem} segundos={(local - m.desfaz.quadro) / fps} /> : null}
      {m.pegadas ? <Pegadas pegadas={m.pegadas} quadro={local} /> : null}
      {m.coracoes ? <Coracoes emissores={m.coracoes} segundos={local / fps} /> : null}
      {versos.map(({ v, i }) => texto(v, i))}
      <VoxelBloom strength={bloom.strength} radius={bloom.radius} threshold={bloom.threshold} vignette={0.55} grade={GRADE_FOFA} />
    </>
  );
};

/* ───────────────────────── Composição ───────────────────────── */

export const FolkBalladClip: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const texturas = useMemo(
    () => [
      ...ENVIRONMENT_ASSETS,
      LUCY,
      SNOW,
      ...CENAS.flatMap((c) => [...c.texturas, ...(c.contornoTextura ? [c.contornoTextura] : [])]),
      ...["cherry_0", "cherry_4", "cherry_8", "leaf_0", "leaf_4", "leaf_8", "heart", "glitter_2"].map(particula),
    ],
    [],
  );
  const prontas = useVoxelAssets(texturas);

  const achou = INICIOS.findIndex((_, i) => frame < FIM_DA_CENA(i));
  const indice = achou < 0 ? CENAS.length - 1 : achou;
  // abre do preto em 6 quadros; no fim, clareia para um creme rosado enquanto a música some
  const preto = 1 - limitar(frame / 6);
  const creme = suave((frame - (durationInFrames - 34)) / 30);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {prontas ? (
        <ThreeCanvas
          width={width}
          height={height}
          shadows="percentage"
          camera={{ position: [0, 2, 10], fov: 40 }}
          style={{ position: "absolute", inset: 0, pointerEvents: "none", imageRendering: "pixelated" }}
          gl={{ antialias: true }}
        >
          <Mundo indice={indice} frame={frame} fps={fps} aspecto={width / height} />
        </ThreeCanvas>
      ) : null}
      {creme > 0 ? <AbsoluteFill style={{ background: "#fff1f5", opacity: creme }} /> : null}
      {preto > 0 ? <AbsoluteFill style={{ background: "#000000", opacity: preto }} /> : null}
      <Audio src={staticFile(TRILHA_SONORA)} />
    </AbsoluteFill>
  );
};
