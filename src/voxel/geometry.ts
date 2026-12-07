/** Utilitários do clipe voxel: sorteio determinístico e curvas. */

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

/** Dentro do coração? x e y em torno de -1.3..1.3. */
export function dentroDoCoracao(x: number, y: number): boolean {
  const a = x * x + y * y - 1;
  return a * a * a - x * x * y * y * y <= 0;
}

export const limitar = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export const suave = (k: number) => {
  const x = limitar(k);
  return x * x * (3 - 2 * x);
};
