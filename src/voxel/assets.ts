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

/** Texturas em tons de cinza que o jogo pinta por bioma: aqui, a cor de cada uma. */
export const TINTAS: Record<string, string> = {
  "voxel-assets/block/grass_block_top.png": "#86b84f",
  "voxel-assets/block/short_grass.png": "#86b84f",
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
