import * as THREE from "three";
import { AZULEJOS, Azulejo, misturar, sorteio } from "./geometry";
import { Tema } from "./themes";

/**
 * Estampas pixeladas 16x16 do MediaEditor. São desenhadas aqui mesmo, por
 * código, com as cores de cada tema: nenhum arquivo de textura de terceiros.
 */

const N = 16;
type Pintor = (x: number, y: number) => string;

const rgb = (hex: string): [number, number, number] => {
  const s = new THREE.Color(hex).getHexString();
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
};

/** y = 0 é a fileira de cima da estampa. */
function textura(pintor: Pintor): THREE.DataTexture {
  const dados = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const [r, g, b] = rgb(pintor(x, y));
      const o = ((N - 1 - y) * N + x) * 4;
      dados[o] = r;
      dados[o + 1] = g;
      dados[o + 2] = b;
      dados[o + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(dados, N, N, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** Grade 16x16 de números 0..1, sempre igual para a mesma semente. */
function grade(semente: number): number[][] {
  const rnd = sorteio(semente);
  return Array.from({ length: N }, () => Array.from({ length: N }, () => rnd()));
}

/** Clareia (k > 0) ou escurece (k < 0) uma cor. */
const tom = (cor: string, k: number) => (k >= 0 ? misturar(cor, "#ffffff", k) : misturar(cor, "#000000", -k));

function pintores(tema: Tema): Record<Exclude<Azulejo, "liso">, Pintor> {
  const a = grade(101);
  const b = grade(202);
  const c = grade(303);

  const grama: Pintor = (x, y) => {
    const r = a[y][x];
    if (b[y][x] > 0.93) return tom(tema.grama, 0.3); // folhinha clara
    if (r < 0.22) return tom(tema.grama, -0.2);
    return tom(tema.grama, (r - 0.55) * 0.22);
  };

  const terra: Pintor = (x, y) => {
    const r = b[y][x];
    // pedrinhas: manchas de 2 pontos
    if (c[y][x & ~1] > 0.94) return tom(tema.terra, 0.26);
    if (c[y & ~1][x] < 0.05) return tom(tema.terra, -0.3);
    return tom(tema.terra, (r - 0.5) * 0.26);
  };

  const gramaLado: Pintor = (x, y) => {
    const franja = 2 + Math.floor(a[0][x] * 3.2);
    if (y < franja) return y === franja - 1 ? tom(tema.grama, -0.18) : grama(x, y);
    return terra(x, y);
  };

  const folha: Pintor = (x, y) => {
    const r = c[y][x];
    if (r < 0.2) return tom(tema.folha, -0.38); // vão escuro entre as folhas
    if (r > 0.88) return tom(tema.folha, 0.28);
    return tom(tema.folha, (a[y][x] - 0.5) * 0.24);
  };

  const troncoLado: Pintor = (x, y) => {
    const veio = a[1][x];
    if (veio < 0.28 && b[y][x] > 0.25) return tom(tema.tronco, -0.3);
    if (b[y][x] > 0.95) return tom(tema.tronco, -0.42); // nó
    return tom(tema.tronco, (veio - 0.5) * 0.22 + (c[y][x] - 0.5) * 0.08);
  };

  const troncoTopo: Pintor = (x, y) => {
    const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    if (d > 6.6) return tom(tema.tronco, -0.12 + (a[y][x] - 0.5) * 0.1);
    const miolo = misturar(tema.tronco, "#f0d9a8", 0.55);
    return d > 3.6 && d < 4.6 ? tom(miolo, -0.22) : d < 1 ? tom(miolo, -0.3) : tom(miolo, (b[y][x] - 0.5) * 0.1);
  };

  const agua: Pintor = (x, y) => {
    const onda = (y + Math.floor(Math.sin((x / N) * Math.PI * 2) * 1.4 + 1.5)) % 5 === 0;
    if (onda && a[y][x] > 0.3) return tom(tema.agua, 0.22);
    return tom(tema.agua, (b[y][x] - 0.5) * 0.12);
  };

  const ruido: Pintor = (x, y) => tom("#ffffff", -a[y][x] * 0.16 - (c[y][x] > 0.9 ? 0.1 : 0));

  return { grama, gramaLado, terra, folha, troncoLado, troncoTopo, agua, ruido };
}

const prontos = new Map<string, THREE.Material[]>();

/** Um material por estampa, na ordem de AZULEJOS (é o índice do grupo na malha). */
export function materiaisDoTema(tema: Tema): THREE.Material[] {
  const feito = prontos.get(tema.nome);
  if (feito) return feito;
  const p = pintores(tema);
  const lista = AZULEJOS.map((nome) =>
    nome === "liso"
      ? new THREE.MeshLambertMaterial({ vertexColors: true })
      : new THREE.MeshLambertMaterial({ vertexColors: true, map: textura(p[nome]) }),
  );
  prontos.set(tema.nome, lista);
  return lista;
}
