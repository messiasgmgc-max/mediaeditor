import React, { useMemo } from "react";
import { spring } from "remotion";
import * as THREE from "three";
import { bloco, tintaDe, voxelTexture } from "./assets";
import { limparParaBlocos, medirPalavra } from "./pixelFont";
import type { V3 } from "./VoxelCharacter";

/**
 * Letra da música em blocos 3D: cada célula da fonte 5x7 vira um cubo com a
 * textura de um bloco de `voxel-assets/block/` e profundidade real em Z.
 * Cada letra cai, quica e gira um pouco (spring) no quadro da sua palavra.
 */

export type Lyric3D = {
  /** o verso (as palavras são separadas por espaço) */
  text: string;
  /** quadro ABSOLUTO do vídeo em que a primeira palavra cai */
  startFrame: number;
  /** quadro em que o verso sai (padrão: começo do próximo verso ou fim da cena) */
  endFrame?: number;
  /** quadro absoluto de cada palavra, no tempo da música (padrão: uma a cada 4 quadros) */
  wordFrames?: number[];
  /** texturas dos blocos, uma por palavra em rodízio (caminhos de voxel-assets/block) */
  textures?: string[];
  /** multiplica o tamanho do verso */
  scale?: number;
};

export const DEFAULT_LYRIC_TEXTURES = [
  bloco("white_wool"),
  bloco("yellow_wool"),
  bloco("pink_wool"),
  bloco("light_blue_wool"),
  bloco("oak_planks"),
  bloco("prismarine"),
  bloco("grass_block_top"),
];

/** Texturas que os versos usam (para pré-carregar). */
export const lyricAssets = (lyrics: Lyric3D[] | undefined, padrao: string[] = DEFAULT_LYRIC_TEXTURES): string[] => [
  ...padrao,
  ...(lyrics ?? []).flatMap((l) => l.textures ?? []),
];

/** O verso da vez: o último que já começou e ainda não saiu. */
export function lyricAt(lyrics: Lyric3D[] | undefined, frame: number, sceneEndFrame: number): { lyric: Lyric3D; endFrame: number } | null {
  if (!lyrics) return null;
  const ordem = [...lyrics].sort((a, b) => a.startFrame - b.startFrame);
  for (let i = ordem.length - 1; i >= 0; i--) {
    const l = ordem[i];
    if (frame < l.startFrame - 1) continue;
    const endFrame = l.endFrame ?? (i < ordem.length - 1 ? ordem[i + 1].startFrame - 2 : sceneEndFrame);
    return frame <= endFrame + SAIDA ? { lyric: l, endFrame } : null;
  }
  return null;
}

const SAIDA = 8;
const PROFUNDIDADE = 2; // em células
const ALTURA_LINHA = 11; // 10 de letra (acento + corpo + cedilha) + 1 de respiro
const cubo = new THREE.BoxGeometry(1, 1, 1);

type Letra = {
  /** centro da letra na linha, em células */
  cx: number;
  cy: number;
  /** células relativas ao centro da letra */
  celulas: Array<[number, number]>;
  palavra: number;
  indice: number;
};

type Plano = { letras: Letra[]; largura: number; altura: number; palavras: number };

function planejar(texto: string, porFileira: number): Plano {
  const palavras = texto
    .split(/\s+/)
    .map(limparParaBlocos)
    .filter((p) => p.length > 0);
  // quebra em fileiras por quantidade de letras
  const fileiras: Array<Array<{ texto: string; palavra: number }>> = [[]];
  let usado = 0;
  palavras.forEach((p, i) => {
    if (usado > 0 && usado + 1 + p.length > porFileira) {
      fileiras.push([]);
      usado = 0;
    }
    fileiras[fileiras.length - 1].push({ texto: p, palavra: i });
    usado += (usado > 0 ? 1 : 0) + p.length;
  });
  const letras: Letra[] = [];
  let largura = 0;
  fileiras.forEach((fileira, f) => {
    const medidas = fileira.map((p) => medirPalavra(p.texto));
    const total = medidas.reduce((s, m) => s + m.largura, 0) + (fileira.length - 1) * 4;
    largura = Math.max(largura, total);
    let x = -total / 2;
    const base = -(f + 1) * ALTURA_LINHA + 2; // y do pé da letra (o topo do bloco fica em 0)
    fileira.forEach((p, i) => {
      medidas[i].letras.forEach((l, li) => {
        const meio = l.glifo.largura / 2;
        letras.push({
          cx: x + l.x + meio,
          cy: base + 3.5,
          celulas: l.glifo.celulas.map(([gx, gy]) => [gx + 0.5 - meio, gy - 3.5 + 0.5] as [number, number]),
          palavra: p.palavra,
          indice: li,
        });
      });
      x += medidas[i].largura + 4;
    });
  });
  return { letras, largura, altura: fileiras.length * ALTURA_LINHA, palavras: palavras.length };
}

const materiais = new Map<string, THREE.MeshStandardMaterial>();
function materialDe(caminho: string): THREE.MeshStandardMaterial {
  let m = materiais.get(caminho);
  if (!m) {
    const map = voxelTexture(caminho);
    m = new THREE.MeshStandardMaterial({
      map,
      color: tintaDe(caminho),
      roughness: 0.85,
      emissive: new THREE.Color("#ffffff"),
      emissiveMap: map,
      emissiveIntensity: 0.3, // um pouco de luz própria: o verso continua legível à noite
    });
    materiais.set(caminho, m);
  }
  return m;
}

const contornos = new Map<string, THREE.MeshBasicMaterial>();
function contornoDe(cor: string): THREE.MeshBasicMaterial {
  let m = contornos.get(cor);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color: cor, toneMapped: false });
    contornos.set(cor, m);
  }
  return m;
}

export type VoxelTypographyProps = {
  lyric: Lyric3D;
  /** quadro absoluto do vídeo */
  frame: number;
  fps: number;
  /** quadro em que o verso sai */
  endFrame: number;
  /** ponto do MEIO DE CIMA do bloco de texto, no mundo */
  position: V3;
  /** orientação do texto (em geral, a mesma da câmera, para ficar de frente) */
  quaternion: [number, number, number, number];
  /** espaço disponível, em unidades do mundo */
  maxWidth: number;
  maxHeight: number;
  /** tamanho máximo de um cubo */
  maxCell?: number;
  /** letras por fileira antes de quebrar o verso */
  charsPerRow?: number;
  beat?: number;
  /** texturas usadas quando o verso não traz as suas */
  textures?: string[];
  /** cor do contorno atrás das letras (null = sem contorno) */
  outline?: string | null;
};

export const VoxelTypography: React.FC<VoxelTypographyProps> = ({
  lyric,
  frame,
  fps,
  endFrame,
  position,
  quaternion,
  maxWidth,
  maxHeight,
  maxCell = 0.3,
  charsPerRow = 14,
  beat = 0,
  textures = DEFAULT_LYRIC_TEXTURES,
  outline = "#1c1233",
}) => {
  const lista = lyric.textures && lyric.textures.length > 0 ? lyric.textures : textures;
  const chaveTexturas = lista.join("|");
  const montagem = useMemo(() => {
    const plano = planejar(lyric.text, charsPerRow);
    const texturasDaLinha = chaveTexturas.split("|");
    // uma malha instanciada por textura + uma para o contorno
    const porTextura = new Map<string, Array<{ letra: Letra; celula: [number, number] }>>();
    plano.letras.forEach((letra) => {
      const caminho = texturasDaLinha[letra.palavra % texturasDaLinha.length];
      const grupo = porTextura.get(caminho) ?? [];
      letra.celulas.forEach((celula) => grupo.push({ letra, celula }));
      porTextura.set(caminho, grupo);
    });
    const malhas = [...porTextura.entries()].map(([caminho, celulas]) => {
      const frente = new THREE.InstancedMesh(cubo, materialDe(caminho), celulas.length);
      const fundo = new THREE.InstancedMesh(cubo, undefined, celulas.length);
      frente.frustumCulled = fundo.frustumCulled = false;
      return { celulas, frente, fundo };
    });
    return { plano, malhas };
  }, [lyric.text, charsPerRow, chaveTexturas]);

  const { plano, malhas } = montagem;
  if (plano.letras.length === 0) return null;
  const celula =
    Math.min(maxCell, maxWidth / (plano.largura + 2), maxHeight / plano.altura) * (lyric.scale ?? 1) * (1 + beat * 0.025);
  const t = frame / fps;
  const some = 1 - spring({ frame: frame - endFrame, fps, config: { damping: 200 }, durationInFrames: SAIDA });

  const mLetra = new THREE.Matrix4();
  const mCelula = new THREE.Matrix4();
  const mFinal = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const esc = new THREE.Vector3();
  const eixoZ = new THREE.Vector3(0, 0, 1);
  const transformar = new Map<Letra, THREE.Matrix4 | null>();

  const matrizDaLetra = (letra: Letra): THREE.Matrix4 | null => {
    if (transformar.has(letra)) return transformar.get(letra)!;
    const inicio = lyric.wordFrames?.[letra.palavra] ?? lyric.startFrame + letra.palavra * 4;
    const lf = frame - inicio - letra.indice * 1.2;
    let m: THREE.Matrix4 | null = null;
    if (lf >= 0 && some > 0.001) {
      const escala = spring({ frame: lf, fps, config: { damping: 11, stiffness: 180, mass: 0.6 } }) * some;
      // mola pouco amortecida "rebatida" no chão: a letra cai e quica
      const queda = Math.abs(1 - spring({ frame: lf, fps, config: { damping: 7, stiffness: 120, mass: 0.7 } })) * 7;
      const lado = (letra.palavra + letra.indice) % 2 === 0 ? 1 : -1;
      const giro =
        (1 - spring({ frame: lf, fps, config: { damping: 9, stiffness: 90 } })) * lado * 0.55 +
        Math.sin(t * 2.2 + letra.cx * 0.4) * 0.03;
      pos.set(letra.cx * celula, (letra.cy + queda) * celula, 0);
      quat.setFromAxisAngle(eixoZ, giro);
      esc.set(escala, escala, escala);
      m = new THREE.Matrix4().compose(pos, quat, esc);
    }
    transformar.set(letra, m);
    return m;
  };

  malhas.forEach(({ celulas, frente, fundo }) => {
    celulas.forEach(({ letra, celula: [x, y] }, i) => {
      const base = matrizDaLetra(letra);
      if (!base) {
        mFinal.makeScale(0, 0, 0);
        frente.setMatrixAt(i, mFinal);
        fundo.setMatrixAt(i, mFinal);
        return;
      }
      mLetra.copy(base);
      mCelula.makeScale(celula, celula, celula * PROFUNDIDADE).setPosition(x * celula, y * celula, 0);
      frente.setMatrixAt(i, mFinal.multiplyMatrices(mLetra, mCelula));
      mCelula.makeScale(celula * 1.38, celula * 1.38, celula * 0.6).setPosition(x * celula, y * celula, -celula * PROFUNDIDADE * 0.75);
      fundo.setMatrixAt(i, mFinal.multiplyMatrices(mLetra, mCelula));
    });
    frente.instanceMatrix.needsUpdate = true;
    fundo.instanceMatrix.needsUpdate = true;
    if (outline) fundo.material = contornoDe(outline);
  });

  return (
    <group position={position} quaternion={quaternion}>
      {malhas.map((m, i) => (
        <React.Fragment key={i}>
          <primitive object={m.frente} />
          {outline ? <primitive object={m.fundo} /> : null}
        </React.Fragment>
      ))}
    </group>
  );
};
