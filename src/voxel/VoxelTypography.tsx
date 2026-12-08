import React, { useMemo } from "react";
import { spring } from "remotion";
import * as THREE from "three";
import { bloco, tintaDe, voxelOnColor, voxelTexture } from "./assets";
import { limparParaBlocos, medirPalavra } from "./pixelFont";
import { cuboArredondado } from "./rounded";
import type { V3 } from "./VoxelCharacter";

/**
 * Letra da música em blocos 3D: cada célula da fonte 5x7 vira um cubo de quinas
 * arredondadas com a textura de um bloco de `voxel-assets/block/`, fundo em Z e
 * acabamento acetinado (pega o brilho da luz principal e o contorno da luz de recorte).
 *
 * Tempo rígido: cada palavra entra NO quadro dela (`wordFrames`) com uma mola de
 * 6–8 quadros e o verso inteiro sai NO `endFrame` (6 quadros), antes do próximo.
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
  /** entrada: "drop" cai e quica (padrão); "impact" vem de perto da lente, grande, e bate no lugar */
  enter?: "drop" | "impact";
  /** saída: "pop" encolhe e sobe (padrão); "shatter" se desfaz em blocos que caem girando */
  exit?: "pop" | "shatter";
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
    if (frame < l.startFrame) continue;
    const endFrame = l.endFrame ?? (i < ordem.length - 1 ? ordem[i + 1].startFrame - SAIDA : sceneEndFrame);
    return frame <= endFrame + (l.exit === "shatter" ? SAIDA_ESTILHACO : SAIDA) ? { lyric: l, endFrame } : null;
  }
  return null;
}

/** quadros da saída (o "shatter" usa SAIDA_ESTILHACO) */
const SAIDA = 6;
const SAIDA_ESTILHACO = 16;
const PROFUNDIDADE = 3; // em células
const ALTURA_LINHA = 11; // 10 de letra (acento + corpo + cedilha) + 1 de respiro
/** célula da letra: cubo de quinas arredondadas com profundidade real (a escala é uniforme) */
const cubo = cuboArredondado(1, 1, PROFUNDIDADE, 0.16, 3);
/** modo fofo: células "fofinhas", quase almofadas */
const cuboFofo = cuboArredondado(1, 1, PROFUNDIDADE * 0.8, 0.32, 4);
const placa = cuboArredondado(1, 1, 1, 0.2, 2);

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

const BRILHO_PADRAO = 0.22;

/** Folhas têm furos: na letra (bloco cheio) eles ganham um fundo escuro do mesmo tom. */
const FUNDO_DAS_FOLHAS: Record<string, string> = {
  [bloco("cherry_leaves")]: "#9c4f6e",
  [bloco("spruce_leaves")]: "#2c4632",
};
const fundoDe = (caminho: string) => (/_leaves\.png$/.test(caminho) ? FUNDO_DAS_FOLHAS[caminho] ?? "#3a3a3a" : null);

const materiais = new Map<string, THREE.MeshStandardMaterial>();
function materialDe(caminho: string): THREE.MeshStandardMaterial {
  let m = materiais.get(caminho);
  if (!m) {
    const fundo = fundoDe(caminho);
    const map = fundo ? voxelOnColor(caminho, fundo) : voxelTexture(caminho);
    m = new THREE.MeshStandardMaterial({
      map,
      color: tintaDe(caminho),
      // acetinado: pega um fio de brilho nas quinas arredondadas
      roughness: 0.35,
      metalness: 0.1,
      emissive: new THREE.Color("#ffffff"),
      emissiveMap: map,
      emissiveIntensity: BRILHO_PADRAO, // um pouco de luz própria: o verso continua legível à noite
    });
    materiais.set(caminho, m);
  }
  return m;
}

/** placa de contorno atrás das letras (também arredondada, pega a luz de recorte) */
const contornos = new Map<string, THREE.MeshStandardMaterial>();
function contornoDe(cor: string, adesivo = false): THREE.MeshStandardMaterial {
  const chave = `${cor}|${adesivo ? 1 : 0}`;
  let m = contornos.get(chave);
  if (!m) {
    // adesivo: a borda fica clara mesmo na sombra (luz própria leve, sem virar lâmpada)
    m = new THREE.MeshStandardMaterial({
      color: cor,
      roughness: adesivo ? 0.7 : 0.5,
      metalness: adesivo ? 0 : 0.05,
      ...(adesivo ? { emissive: new THREE.Color(cor), emissiveIntensity: 0.42 } : {}),
    });
    contornos.set(chave, m);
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
  /** luz própria por textura (caminho -> intensidade; padrão 0.22). Com Bloom, acima de ~1 a letra brilha. */
  emissive?: Record<string, number>;
  /** placa de trás com a textura de um bloco (em vez da cor sólida de `outline`) */
  outlineTexture?: string;
  /** projeta sombra no cenário (desligue para texto preso à lente: a sombra dele cai no chão como uma legenda fantasma) */
  castShadow?: boolean;
  /** visual fofo: letras almofadadas, borda grossa de adesivo, entrada com quique e balanço contínuo */
  cute?: boolean;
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
  emissive,
  outlineTexture,
  castShadow = true,
  cute = false,
}) => {
  const lista = lyric.textures && lyric.textures.length > 0 ? lyric.textures : textures;
  const chaveTexturas = lista.join("|");
  // os materiais são compartilhados por textura: o brilho é reposto a cada quadro
  [...lista, ...(outlineTexture ? [outlineTexture] : [])].forEach((caminho) => {
    materialDe(caminho).emissiveIntensity = emissive?.[caminho] ?? BRILHO_PADRAO;
  });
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
      const frente = new THREE.InstancedMesh(cute ? cuboFofo : cubo, materialDe(caminho), celulas.length);
      const fundo = new THREE.InstancedMesh(placa, undefined, celulas.length);
      frente.frustumCulled = fundo.frustumCulled = false;
      frente.castShadow = true;
      return { celulas, frente, fundo };
    });
    return { plano, malhas };
  }, [lyric.text, charsPerRow, chaveTexturas, cute]);

  const { plano, malhas } = montagem;
  if (plano.letras.length === 0) return null;
  const celula =
    Math.min(maxCell, maxWidth / (plano.largura + 2), maxHeight / plano.altura) * (lyric.scale ?? 1) * (1 + beat * 0.025);
  const t = frame / fps;
  const estilhaca = lyric.exit === "shatter";
  const depois = frame - endFrame;
  // saída: mola curta (sem quique) a partir do endFrame
  const some = estilhaca ? 1 : 1 - spring({ frame: depois, fps, config: { damping: 200 }, durationInFrames: SAIDA });
  const sobe = estilhaca ? 0 : (1 - some) * 3;
  const impacto = lyric.enter === "impact";

  const mLetra = new THREE.Matrix4();
  const mCelula = new THREE.Matrix4();
  const mFinal = new THREE.Matrix4();
  const mPeca = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const quatPeca = new THREE.Quaternion();
  const esc = new THREE.Vector3();
  const eixoZ = new THREE.Vector3(0, 0, 1);
  const euler = new THREE.Euler();
  const transformar = new Map<Letra, THREE.Matrix4 | null>();

  const matrizDaLetra = (letra: Letra): THREE.Matrix4 | null => {
    if (transformar.has(letra)) return transformar.get(letra)!;
    const inicio = lyric.wordFrames?.[letra.palavra] ?? lyric.startFrame + letra.palavra * 4;
    // as letras de uma palavra entram quase juntas (meio quadro entre elas): a palavra fecha em ~7 quadros
    const lf = frame - inicio - letra.indice * 0.5;
    let m: THREE.Matrix4 | null = null;
    if (lf >= 0 && some > 0.001) {
      const lado = (letra.palavra + letra.indice) % 2 === 0 ? 1 : -1;
      let escala: number;
      let queda = 0;
      let frente = 0;
      let giro: number;
      if (impacto) {
        // vem grande e perto da lente e bate no lugar (mola dura, 6-8 quadros)
        const k = spring({ frame: lf, fps, config: { damping: 12, stiffness: 340, mass: 0.5 } });
        escala = (1 + (1 - k) * 1.8) * some;
        frente = (1 - k) * 14;
        giro = (1 - k) * lado * 0.25;
      } else if (cute) {
        // pula de baixo como uma bolha: cresce com sobra (mola frouxa) e quica duas vezes
        const k = spring({ frame: lf, fps, config: { damping: 8, stiffness: 260, mass: 0.5 } });
        escala = k * some;
        queda = -Math.abs(1 - spring({ frame: lf, fps, config: { damping: 6, stiffness: 240, mass: 0.5 } })) * 2.2;
        giro = (1 - Math.min(1, k)) * lado * 0.6;
      } else {
        const k = spring({ frame: lf, fps, config: { damping: 13, stiffness: 300, mass: 0.45 } });
        escala = k * some;
        // cai de 4 células e quica uma vez
        queda = Math.abs(1 - spring({ frame: lf, fps, config: { damping: 9, stiffness: 280, mass: 0.5 } })) * 4;
        giro = (1 - k) * lado * 0.5;
      }
      giro += Math.sin(t * 2.2 + letra.cx * 0.4) * (cute ? 0.06 : 0.025);
      // fofo: as letras boiam numa onda e "respiram" (estica e achata de leve)
      const onda = cute ? Math.sin(t * 4.2 - letra.cx * 0.35) : 0;
      pos.set(letra.cx * celula, (letra.cy + queda + sobe + onda * 0.28) * celula, frente * celula);
      quat.setFromAxisAngle(eixoZ, giro);
      esc.set(escala * (1 - onda * 0.03), escala * (1 + onda * 0.04), escala);
      m = new THREE.Matrix4().compose(pos, quat, esc);
    }
    transformar.set(letra, m);
    return m;
  };

  // estilhaço: cada célula ganha um empurrão, gira e cai com gravidade
  const segDepois = Math.max(0, depois) / fps;
  const estilhaco = (x: number, y: number, i: number, mBase: THREE.Matrix4, profundo: number, escalaPeca: [number, number, number]) => {
    const r1 = Math.sin(i * 12.9898 + x * 78.233) * 43758.5453;
    const r2 = Math.sin(i * 39.3468 + y * 11.135) * 24634.6345;
    const r3 = Math.sin(i * 73.156 + x * 52.235 + y) * 12345.678;
    const a = r1 - Math.floor(r1);
    const b = r2 - Math.floor(r2);
    const c = r3 - Math.floor(r3);
    const vx = (a - 0.5) * 16 + x * 1.1;
    const vy = 4 + b * 8;
    const vz = (c - 0.6) * 6;
    const tt = segDepois;
    const encolhe = Math.max(0, 1 - Math.max(0, tt - 0.1) / 0.32);
    euler.set((a - 0.5) * 14 * tt, (b - 0.5) * 14 * tt, (c - 0.5) * 10 * tt);
    quatPeca.setFromEuler(euler);
    pos.set((x + vx * tt) * celula, (y + vy * tt - 0.5 * 46 * tt * tt) * celula, (profundo + vz * tt) * celula);
    esc.set(celula * escalaPeca[0] * encolhe, celula * escalaPeca[1] * encolhe, celula * escalaPeca[2] * encolhe);
    mPeca.compose(pos, quatPeca, esc);
    return mFinal.multiplyMatrices(mBase, mPeca);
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
      if (estilhaca && depois >= 0) {
        frente.setMatrixAt(i, estilhaco(x, y, i, mLetra, 0, [1, 1, 1]));
        mFinal.makeScale(0, 0, 0);
        fundo.setMatrixAt(i, mFinal);
        return;
      }
      mCelula.makeScale(celula, celula, celula).setPosition(x * celula, y * celula, 0);
      frente.setMatrixAt(i, mFinal.multiplyMatrices(mLetra, mCelula));
      const borda = cute ? 1.85 : 1.38;
      mCelula.makeScale(celula * borda, celula * borda, celula * 0.6).setPosition(x * celula, y * celula, -celula * PROFUNDIDADE * 0.62);
      fundo.setMatrixAt(i, mFinal.multiplyMatrices(mLetra, mCelula));
    });
    frente.instanceMatrix.needsUpdate = true;
    fundo.instanceMatrix.needsUpdate = true;
    frente.castShadow = castShadow;
    if (outlineTexture) fundo.material = materialDe(outlineTexture);
    else if (outline) fundo.material = contornoDe(outline, cute);
  });

  return (
    <group position={position} quaternion={quaternion}>
      {malhas.map((m, i) => (
        <React.Fragment key={i}>
          <primitive object={m.frente} />
          {outline || outlineTexture ? <primitive object={m.fundo} /> : null}
        </React.Fragment>
      ))}
    </group>
  );
};
