import { useEffect, useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";

/**
 * Texturas de `public/voxel-assets` (lista completa em manifest.json).
 *
 * Todo caminho é relativo a `public/` e passa por `staticFile()`. As imagens são
 * carregadas ANTES de montar o canvas (`useVoxelAssets`), então dentro da cena
 * `voxelTexture()` é síncrono e o quadro nunca sai com textura faltando.
 * Toda textura usa `THREE.NearestFilter` (pixel art sem borrão).
 */

const imagens = new Map<string, HTMLImageElement>();
const pendentes = new Map<string, Promise<void>>();
const texturas = new Map<string, THREE.Texture>();

function carregarImagem(caminho: string): Promise<void> {
  if (imagens.has(caminho)) return Promise.resolve();
  const andamento = pendentes.get(caminho);
  if (andamento) return andamento;
  const promessa = new Promise<void>((ok, erro) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imagens.set(caminho, img);
      ok();
    };
    img.onerror = () => erro(new Error(`Textura não encontrada: public/${caminho} (confira voxel-assets/manifest.json)`));
    img.src = staticFile(caminho);
  });
  pendentes.set(caminho, promessa);
  return promessa;
}

/** Carrega as imagens e segura o render até todas chegarem. */
export function useVoxelAssets(caminhos: string[]): boolean {
  const chave = [...new Set(caminhos)].sort().join("|");
  const [prontas, setProntas] = useState<string | null>(() =>
    chave.split("|").every((c) => !c || imagens.has(c)) ? chave : null,
  );
  useEffect(() => {
    const lista = chave.split("|").filter(Boolean);
    if (lista.every((c) => imagens.has(c))) {
      setProntas(chave);
      return;
    }
    const espera = delayRender(`Carregando ${lista.length} texturas voxel`);
    let vivo = true;
    let solto = false;
    const soltar = () => {
      if (!solto) continueRender(espera);
      solto = true;
    };
    Promise.all(lista.map(carregarImagem))
      .then(() => {
        if (vivo) setProntas(chave);
        soltar();
      })
      .catch((e) => cancelRender(e));
    return () => {
      vivo = false;
      soltar();
    };
  }, [chave]);
  return prontas === chave;
}

function imagemDe(caminho: string): HTMLImageElement {
  const img = imagens.get(caminho);
  if (!img) throw new Error(`Textura "${caminho}" usada antes de carregar: inclua o caminho em useVoxelAssets().`);
  return img;
}

function configurar(t: THREE.Texture, repetir: boolean): THREE.Texture {
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = repetir ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}

/** Quantos quadros tem a tira de animação (blocos animados são tiras verticais). */
export function voxelFrames(caminho: string): number {
  const img = imagemDe(caminho);
  const tira = caminho.includes("/block/") && img.height > img.width && img.height % img.width === 0;
  return tira ? img.height / img.width : 1;
}

/**
 * Textura pronta para usar. Em tiras animadas (água, fogo, prismarinho, lanterna
 * do mar) `quadro` escolhe o quadro; ele dá a volta sozinho.
 */
export function voxelTexture(caminho: string, quadro = 0, repetir = false): THREE.Texture {
  const total = voxelFrames(caminho);
  const q = ((Math.floor(quadro) % total) + total) % total;
  const chave = `${caminho}#${q}#${repetir ? 1 : 0}`;
  const pronta = texturas.get(chave);
  if (pronta) return pronta;
  const img = imagemDe(caminho);
  let t: THREE.Texture;
  if (total === 1) {
    t = new THREE.Texture(img);
  } else {
    const tela = document.createElement("canvas");
    tela.width = img.width;
    tela.height = img.width;
    tela.getContext("2d")!.drawImage(img, 0, q * img.width, img.width, img.width, 0, 0, img.width, img.width);
    t = new THREE.CanvasTexture(tela);
  }
  texturas.set(chave, configurar(t, repetir));
  return t;
}

export type Camada = { caminho: string; tinta?: string };

/**
 * Empilha camadas em uma textura só (ex.: lado da grama = terra + franja
 * cinza pintada de verde). `tinta` multiplica a camada, como o jogo faz.
 */
export function voxelComposite(chave: string, camadas: Camada[]): THREE.Texture {
  const pronta = texturas.get(`mix:${chave}`);
  if (pronta) return pronta;
  const lado = imagemDe(camadas[0].caminho).width;
  const tela = document.createElement("canvas");
  tela.width = tela.height = lado;
  const ctx = tela.getContext("2d")!;
  for (const camada of camadas) {
    const img = imagemDe(camada.caminho);
    const aux = document.createElement("canvas");
    aux.width = aux.height = lado;
    const c = aux.getContext("2d")!;
    c.drawImage(img, 0, 0, lado, lado, 0, 0, lado, lado);
    if (camada.tinta) {
      c.globalCompositeOperation = "multiply";
      c.fillStyle = camada.tinta;
      c.fillRect(0, 0, lado, lado);
      c.globalCompositeOperation = "destination-in";
      c.drawImage(img, 0, 0, lado, lado, 0, 0, lado, lado);
    }
    ctx.drawImage(aux, 0, 0);
  }
  const t = configurar(new THREE.CanvasTexture(tela), false);
  texturas.set(`mix:${chave}`, t);
  return t;
}

/**
 * Textura recortada (folhas) com um fundo sólido no lugar dos furos: para usar
 * a estampa em blocos cheios, como as letras 3D, sem enxergar através deles.
 */
export function voxelOnColor(caminho: string, fundo: string): THREE.Texture {
  const chave = `fundo:${caminho}#${fundo}`;
  const pronta = texturas.get(chave);
  if (pronta) return pronta;
  const img = imagemDe(caminho);
  const lado = img.width;
  const tela = document.createElement("canvas");
  tela.width = tela.height = lado;
  const ctx = tela.getContext("2d")!;
  ctx.fillStyle = fundo;
  ctx.fillRect(0, 0, lado, lado);
  ctx.drawImage(img, 0, 0, lado, lado, 0, 0, lado, lado);
  const t = configurar(new THREE.CanvasTexture(tela), false);
  texturas.set(chave, t);
  return t;
}

/**
 * A mesma skin com os olhos fechados (para o personagem piscar). Acha os olhos nas
 * fileiras 3-4 do rosto (pixels que fogem do tom de pele), pinta a pálpebra com a
 * cor da pele e deixa um risco de cílios escuro embaixo.
 */
export function voxelSkinBlink(caminho: string): THREE.Texture {
  return voxelSkinVariant(caminho, { blink: true });
}

/** A skin com bochechas rosadas (2 pixels sob cada olho), para o visual fofo. */
export function voxelSkinBlush(caminho: string): THREE.Texture {
  return voxelSkinVariant(caminho, { blush: true });
}

/**
 * Variantes do rosto pintadas num canvas: `blink` fecha os olhos (fileiras 3-4: pálpebra
 * da cor da pele e um risco de cílios embaixo); `blush` pinta as bochechas de rosa na
 * fileira 5, logo abaixo dos olhos, só onde o pixel é pele (cabelo e boca ficam).
 */
export function voxelSkinVariant(caminho: string, opcoes: { blink?: boolean; blush?: boolean }): THREE.Texture {
  const chave = `rosto:${opcoes.blink ? "b" : ""}${opcoes.blush ? "r" : ""}:${caminho}`;
  const pronta = texturas.get(chave);
  if (pronta) return pronta;
  const img = imagemDe(caminho);
  const tela = document.createElement("canvas");
  tela.width = img.width;
  tela.height = img.height;
  const ctx = tela.getContext("2d")!;
  ctx.drawImage(img, 0, 0);
  const k = img.width / 64; // skins HD (128, 256...) mantêm a proporção
  const px = ctx.getImageData(8 * k, 8 * k, 8 * k, 8 * k);
  const ler = (x: number, y: number): [number, number, number, number] => {
    const i = ((y * k) * px.width + x * k) * 4;
    return [px.data[i], px.data[i + 1], px.data[i + 2], px.data[i + 3]];
  };
  const pintar = (x: number, y: number, c: [number, number, number]) => {
    for (let dy = 0; dy < k; dy++)
      for (let dx = 0; dx < k; dx++) {
        const i = ((y * k + dy) * px.width + x * k + dx) * 4;
        px.data[i] = c[0];
        px.data[i + 1] = c[1];
        px.data[i + 2] = c[2];
        px.data[i + 3] = 255;
      }
  };
  // tom de pele: mediana das fileiras acima e abaixo dos olhos
  const amostras: Array<[number, number, number]> = [];
  for (const y of [1, 2, 5, 6])
    for (let x = 1; x <= 6; x++) {
      const c = ler(x, y);
      if (c[3] > 200) amostras.push([c[0], c[1], c[2]]);
    }
  const lum = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  amostras.sort((a, b) => lum(a) - lum(b));
  const pele = amostras[Math.floor(amostras.length / 2)] ?? [200, 160, 130];
  const distancia = (c: number[]) => Math.hypot(c[0] - pele[0], c[1] - pele[1], c[2] - pele[2]);
  const longe = (c: number[]) => distancia(c) > 55;
  if (opcoes.blush) {
    const rosa = [255, 120, 150];
    for (const x of [1, 2, 5, 6]) {
      const c = ler(x, 5);
      if (c[3] < 200 || distancia(c) > 70) continue;
      const forca = x === 1 || x === 6 ? 0.62 : 0.4; // mais forte na maçã do rosto
      pintar(x, 5, [0, 1, 2].map((i) => Math.round(c[i] + (rosa[i] - c[i]) * forca)) as [number, number, number]);
    }
  }
  if (opcoes.blink) {
    const cilio: [number, number, number] = [pele[0] * 0.48, pele[1] * 0.42, pele[2] * 0.4].map(Math.round) as [number, number, number];
    for (let x = 1; x <= 6; x++) {
      const olhoEmCima = longe(ler(x, 3));
      const olhoEmBaixo = longe(ler(x, 4));
      if (olhoEmCima) pintar(x, 3, pele);
      if (olhoEmBaixo || olhoEmCima) pintar(x, 4, cilio);
    }
  }
  ctx.putImageData(px, 8 * k, 8 * k);
  const t = configurar(new THREE.CanvasTexture(tela), false);
  texturas.set(chave, t);
  return t;
}

/** Texturas em tons de cinza que o jogo pinta por bioma: aqui, a cor de cada uma. */
export const TINTAS: Record<string, string> = {
  "voxel-assets/block/grass_block_top.png": "#86b84f",
  "voxel-assets/block/short_grass.png": "#86b84f",
  "voxel-assets/block/fern.png": "#5b8a3c",
  "voxel-assets/block/vine.png": "#4f8f2f",
  "voxel-assets/block/oak_leaves.png": "#5f9a35",
  "voxel-assets/block/spruce_leaves.png": "#7fb08a",
  "voxel-assets/block/lily_pad.png": "#3f8f2f",
  "voxel-assets/block/water_still.png": "#3f76e4",
};

export const tintaDe = (caminho: string): string => TINTAS[caminho] ?? "#ffffff";

/** Atalhos de caminho (todos conferidos em voxel-assets/manifest.json). */
export const bloco = (nome: string) => `voxel-assets/block/${nome}.png`;
export const particula = (nome: string) => `voxel-assets/particle/${nome}.png`;
export const skin = (modelo: "wide" | "slim", nome: string) => `voxel-assets/entity/player/${modelo}/${nome}.png`;
