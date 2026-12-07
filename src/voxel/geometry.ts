import * as THREE from "three";

/** Uma caixa colorida: centro, tamanho e cor. */
export type Caixa = {
  p: [number, number, number];
  s: [number, number, number];
  c: string;
};

const FACES: Array<{ n: [number, number, number]; v: number[][] }> = [
  { n: [1, 0, 0], v: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]] },
  { n: [-1, 0, 0], v: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]] },
  { n: [0, 1, 0], v: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]] },
  { n: [0, -1, 0], v: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]] },
  { n: [0, 0, 1], v: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]] },
  { n: [0, 0, -1], v: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]] },
];

/** Junta várias caixas em uma única malha com cor por vértice. */
export function geometriaDeCaixas(caixas: Caixa[]): THREE.BufferGeometry {
  const n = caixas.length;
  const pos = new Float32Array(n * 72);
  const nor = new Float32Array(n * 72);
  const cor = new Float32Array(n * 72);
  const idx = new Uint32Array(n * 36);
  const tinta = new THREE.Color();
  let v = 0;
  let i = 0;
  for (const cx of caixas) {
    tinta.set(cx.c);
    const hx = cx.s[0] / 2;
    const hy = cx.s[1] / 2;
    const hz = cx.s[2] / 2;
    for (const face of FACES) {
      const base = v / 3;
      for (const q of face.v) {
        pos[v] = cx.p[0] + q[0] * hx;
        pos[v + 1] = cx.p[1] + q[1] * hy;
        pos[v + 2] = cx.p[2] + q[2] * hz;
        nor[v] = face.n[0];
        nor[v + 1] = face.n[1];
        nor[v + 2] = face.n[2];
        cor[v] = tinta.r;
        cor[v + 1] = tinta.g;
        cor[v + 2] = tinta.b;
        v += 3;
      }
      idx[i++] = base;
      idx[i++] = base + 1;
      idx[i++] = base + 2;
      idx[i++] = base;
      idx[i++] = base + 2;
      idx[i++] = base + 3;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.BufferAttribute(cor, 3));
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
