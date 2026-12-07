import * as THREE from "three";

/** Estampa pixelada de uma caixa (desenhos próprios, ver texturas.ts). */
export type Textura = "liso" | "grama" | "terra" | "folha" | "tronco" | "agua" | "ruido";

/** Um desenho 16x16 por tipo de face. O índice é o do material na malha. */
export const AZULEJOS = [
  "liso",
  "grama",
  "gramaLado",
  "terra",
  "folha",
  "troncoLado",
  "troncoTopo",
  "agua",
  "ruido",
] as const;
export type Azulejo = (typeof AZULEJOS)[number];

const IDX = Object.fromEntries(AZULEJOS.map((a, i) => [a, i])) as Record<Azulejo, number>;

/** Qual desenho vai em cada face (2 = de cima, 3 = de baixo, o resto são lados). */
function azulejoDaFace(tx: Textura | undefined, face: number): number {
  if (!tx || tx === "liso") return 0;
  if (tx === "grama") return face === 2 ? IDX.grama : face === 3 ? IDX.terra : IDX.gramaLado;
  if (tx === "tronco") return face === 2 || face === 3 ? IDX.troncoTopo : IDX.troncoLado;
  return IDX[tx];
}

/**
 * Uma caixa: centro, tamanho e cor. Com `tx`, a cor vira só um tom por cima da
 * estampa (branco = estampa pura).
 */
export type Caixa = {
  p: [number, number, number];
  s: [number, number, number];
  c: string;
  tx?: Textura;
};

const FACES: Array<{ n: [number, number, number]; v: number[][] }> = [
  { n: [1, 0, 0], v: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]] },
  { n: [-1, 0, 0], v: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]] },
  { n: [0, 1, 0], v: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]] },
  { n: [0, -1, 0], v: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]] },
  { n: [0, 0, 1], v: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]] },
  { n: [0, 0, -1], v: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]] },
];

/**
 * Junta várias caixas em uma única malha com cor por vértice, UV em "blocos"
 * (1 unidade = 1 estampa) e um grupo de material por estampa.
 */
export function geometriaDeCaixas(caixas: Caixa[]): THREE.BufferGeometry {
  const n = caixas.length;
  const pos = new Float32Array(n * 72);
  const nor = new Float32Array(n * 72);
  const cor = new Float32Array(n * 72);
  const uv = new Float32Array(n * 48);
  const idx = new Uint32Array(n * 36);
  const tinta = new THREE.Color();
  const g = new THREE.BufferGeometry();
  let v = 0;
  let i = 0;
  for (let az = 0; az < AZULEJOS.length; az++) {
    const inicio = i;
    for (const cx of caixas) {
      const metade = [cx.s[0] / 2, cx.s[1] / 2, cx.s[2] / 2];
      for (let f = 0; f < 6; f++) {
        if (azulejoDaFace(cx.tx, f) !== az) continue;
        const face = FACES[f];
        tinta.set(cx.c);
        const base = v / 3;
        // tamanho da face nos dois sentidos, em unidades do mundo
        const lado = (a: number[], b: number[]) =>
          Math.abs(a[0] - b[0]) * metade[0] + Math.abs(a[1] - b[1]) * metade[1] + Math.abs(a[2] - b[2]) * metade[2];
        const larg = lado(face.v[0], face.v[1]);
        const alt = lado(face.v[1], face.v[2]);
        // a estampa encosta no alto da face (a franja de grama fica em cima)
        const cantos = [[0, 1 - alt], [larg, 1 - alt], [larg, 1], [0, 1]];
        face.v.forEach((q, k) => {
          pos[v] = cx.p[0] + q[0] * metade[0];
          pos[v + 1] = cx.p[1] + q[1] * metade[1];
          pos[v + 2] = cx.p[2] + q[2] * metade[2];
          nor[v] = face.n[0];
          nor[v + 1] = face.n[1];
          nor[v + 2] = face.n[2];
          cor[v] = tinta.r;
          cor[v + 1] = tinta.g;
          cor[v + 2] = tinta.b;
          uv[(v / 3) * 2] = cantos[k][0];
          uv[(v / 3) * 2 + 1] = cantos[k][1];
          v += 3;
        });
        idx[i++] = base;
        idx[i++] = base + 1;
        idx[i++] = base + 2;
        idx[i++] = base;
        idx[i++] = base + 2;
        idx[i++] = base + 3;
      }
    }
    if (i > inicio) g.addGroup(inicio, i - inicio, az);
  }
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.BufferAttribute(cor, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

/** Sorteio determinístico: o mesmo quadro sai igual em todo render. */
export function sorteio(semente: number) {
  let a = semente >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mistura duas cores hex (0 = a, 1 = b). */
export function misturar(a: string, b: string, k: number): string {
  const ca = new THREE.Color(a);
  const cb = new THREE.Color(b);
  // mistura em sRGB, que é como o olho espera
  const sa = ca.getHexString();
  const sb = cb.getHexString();
  const canal = (s: string, o: number) => parseInt(s.slice(o, o + 2), 16);
  const m = (o: number) =>
    Math.round(canal(sa, o) + (canal(sb, o) - canal(sa, o)) * k)
      .toString(16)
      .padStart(2, "0");
  return `#${m(0)}${m(2)}${m(4)}`;
}

/** Dentro do coração? x e y em torno de -1.3..1.3. */
export function dentroDoCoracao(x: number, y: number): boolean {
  const a = x * x + y * y - 1;
  return a * a * a - x * x * y * y * y <= 0;
}

export const limitar = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** Entrada com "pulinho" (passa um pouco do ponto e volta). */
export function pulo(k: number): number {
  const x = limitar(k);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export const suave = (k: number) => {
  const x = limitar(k);
  return x * x * (3 - 2 * x);
};
