/**
 * Fonte de blocos 5x7 própria do MediaEditor (com acentos do português).
 * Cada letra vira uma grade de células; quem desenha decide se a célula é um
 * cubo 3D (BlockWord) ou um quadrado.
 *
 * Grade de cada letra: 10 linhas = 2 de acento em cima + 7 do corpo + 1 embaixo
 * (cedilha). A linha 0 é a de cima.
 */

const BASE: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["###", ".#.", ".#.", ".#.", ".#.", ".#.", "###"],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  "!": ["#", "#", "#", "#", "#", ".", "#"],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  ".": [".", ".", ".", ".", ".", ".", "#"],
  ",": ["..", "..", "..", "..", "..", ".#", "#."],
  "'": ["#", "#", ".", ".", ".", ".", "."],
  "-": ["...", "...", "...", "###", "...", "...", "..."],
  "&": [".##..", "#..#.", "#..#.", ".##..", "#.#.#", "#..#.", ".##.#"],
  "♥": [".#.#.", "#####", "#####", "#####", ".###.", "..#..", "....."],
};

const ACENTO: Record<string, [string, string]> = {
  agudo: ["...#.", "..#.."],
  grave: [".#...", "..#.."],
  circ: ["..#..", ".#.#."],
  til: [".#..#", "#.##."],
  trema: [".#.#.", "....."],
};

const COMPOSTAS: Record<string, [string, keyof typeof ACENTO | "cedilha"]> = {
  Á: ["A", "agudo"], À: ["A", "grave"], Â: ["A", "circ"], Ã: ["A", "til"],
  É: ["E", "agudo"], Ê: ["E", "circ"], È: ["E", "grave"],
  Í: ["I", "agudo"], Ì: ["I", "grave"],
  Ó: ["O", "agudo"], Ô: ["O", "circ"], Õ: ["O", "til"], Ò: ["O", "grave"],
  Ú: ["U", "agudo"], Ü: ["U", "trema"], Ù: ["U", "grave"],
  Ñ: ["N", "til"],
  Ç: ["C", "cedilha"],
};

export type Glifo = {
  /** células acesas: x cresce para a direita, y cresce para CIMA (0 = pé da letra) */
  celulas: Array<[number, number]>;
  largura: number;
};

const cache = new Map<string, Glifo>();

const centrar = (linha: string, largura: number) => {
  if (linha.length === largura) return linha;
  if (linha.length > largura) {
    const ini = Math.floor((linha.length - largura) / 2);
    return linha.slice(ini, ini + largura);
  }
  const falta = largura - linha.length;
  const esq = Math.floor(falta / 2);
  return ".".repeat(esq) + linha + ".".repeat(falta - esq);
};

export function glifo(caractere: string): Glifo | null {
  const ch = caractere.toUpperCase();
  const pronto = cache.get(ch);
  if (pronto) return pronto;

  let corpo = BASE[ch];
  let cima: string[] = ["", ""];
  let baixo = "";
  if (!corpo) {
    const comp = COMPOSTAS[ch];
    if (!comp) return null;
    corpo = BASE[comp[0]];
    if (comp[1] === "cedilha") baixo = "..#..";
    else cima = [...ACENTO[comp[1]]];
  }
  const largura = corpo[0].length;
  const linhas = [
    centrar(cima[0] || ".".repeat(largura), largura),
    centrar(cima[1] || ".".repeat(largura), largura),
    ...corpo,
    centrar(baixo || ".".repeat(largura), largura),
  ];
  const celulas: Array<[number, number]> = [];
  linhas.forEach((linha, i) => {
    // linha 8 (última do corpo) fica em y = 0; a cedilha em y = -1
    const y = 8 - i;
    for (let x = 0; x < linha.length; x++) {
      if (linha[x] === "#") celulas.push([x, y]);
    }
  });
  const g = { celulas, largura };
  cache.set(ch, g);
  return g;
}

export type LetraPosicionada = { ch: string; x: number; glifo: Glifo };

/** Posiciona as letras de uma palavra lado a lado. Unidade = 1 célula. */
export function medirPalavra(texto: string): {
  letras: LetraPosicionada[];
  largura: number;
} {
  const letras: LetraPosicionada[] = [];
  let x = 0;
  for (const ch of Array.from(texto)) {
    if (ch === " ") {
      x += 3;
      continue;
    }
    const g = glifo(ch);
    if (!g) continue;
    letras.push({ ch, x, glifo: g });
    x += g.largura + 1;
  }
  return { letras, largura: Math.max(0, x - 1) };
}

/** Tira o que a fonte não sabe desenhar (emoji, aspas curvas etc.). */
export function limparParaBlocos(texto: string): string {
  return Array.from(texto.toUpperCase())
    .map((ch) => (ch === "’" || ch === "`" ? "'" : ch))
    .filter((ch) => ch === " " || glifo(ch) !== null)
    .join("")
    .trim();
}
