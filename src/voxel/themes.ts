/**
 * Temas do clipe de blocos: um por "clima" de música.
 * Cada tema tem dois céus (dia e noite) e as cenas alternam entre eles.
 */

export type Ceu = {
  topo: string;
  meio: string;
  base: string;
  astro: string;
  /** "sol" desenha raios; "lua" desenha estrelas */
  tipo: "sol" | "lua";
  luz: string;
  ambiente: number;
};

export type Particula = "petalas" | "coracoes" | "estrelas" | "confete" | "faiscas";

export type Tema = {
  nome: string;
  rotulo: string;
  dia: Ceu;
  noite: Ceu;
  grama: string;
  terra: string;
  agua: string;
  folha: string;
  tronco: string;
  flor: string[];
  /** cores das palavras em bloco, usadas em rodízio */
  letras: string[];
  contorno: string;
  balao: { fundo: string; borda: string; texto: string };
  particula: Particula;
  particulaCores: string[];
  /** ordem das cenas (a última linha sempre fecha com "final") */
  roteiro: TipoCena[];
};

export type TipoCena =
  | "horizonte"
  | "passeio"
  | "blocos"
  | "alto"
  | "ilha"
  | "final";

const ROTEIRO_PADRAO: TipoCena[] = [
  "horizonte",
  "passeio",
  "blocos",
  "alto",
  "ilha",
  "blocos",
  "passeio",
];

export const TEMAS: Record<string, Tema> = {
  romantico: {
    nome: "romantico",
    rotulo: "Romântico (pôr do sol rosa)",
    dia: { topo: "#f6a66b", meio: "#f7b98f", base: "#e9a3c4", astro: "#fff3c4", tipo: "sol", luz: "#ffd9b0", ambiente: 0.95 },
    noite: { topo: "#2a1a63", meio: "#5a3aa6", base: "#a56bd0", astro: "#e8e4ff", tipo: "lua", luz: "#b9a8ff", ambiente: 0.8 },
    grama: "#6aa644",
    terra: "#7a4a2b",
    agua: "#c78fd1",
    folha: "#f08cc0",
    tronco: "#5b3524",
    flor: ["#ff6fa8", "#ffd45c", "#ffffff"],
    letras: ["#ffffff", "#ff7ab8", "#ffd84d", "#8fe3ff"],
    contorno: "#3b1d52",
    balao: { fundo: "#fff1f6", borda: "#3b1d52", texto: "#3b1d52" },
    particula: "petalas",
    particulaCores: ["#ff8fc2", "#ffc2dd", "#ff5d8f"],
    roteiro: ROTEIRO_PADRAO,
  },
  sertanejo: {
    nome: "sertanejo",
    rotulo: "Sertanejo (campo dourado)",
    dia: { topo: "#f2b34a", meio: "#f7cf7a", base: "#f4e2b0", astro: "#fff8d6", tipo: "sol", luz: "#ffe2a8", ambiente: 1 },
    noite: { topo: "#14254f", meio: "#2e4a86", base: "#c9794a", astro: "#fff2c9", tipo: "lua", luz: "#ffd9a0", ambiente: 0.8 },
    grama: "#b7a03a",
    terra: "#8a5a2c",
    agua: "#5fa6c9",
    folha: "#5e8f2f",
    tronco: "#5c3a1e",
    flor: ["#ffcf3f", "#ffffff", "#e8632f"],
    letras: ["#fff6dc", "#ffcf3f", "#ff8a3d", "#ffffff"],
    contorno: "#4a2a12",
    balao: { fundo: "#fff7e0", borda: "#4a2a12", texto: "#4a2a12" },
    particula: "estrelas",
    particulaCores: ["#ffe9a8", "#ffffff", "#ffc24a"],
    roteiro: ["horizonte", "passeio", "alto", "blocos", "passeio", "ilha", "blocos"],
  },
  festa: {
    nome: "festa",
    rotulo: "Festa / funk / pop (neon)",
    dia: { topo: "#3a0ca3", meio: "#7209b7", base: "#f72585", astro: "#fff0ff", tipo: "lua", luz: "#ff9ef0", ambiente: 0.95 },
    noite: { topo: "#03045e", meio: "#3a0ca3", base: "#00b4d8", astro: "#d9fbff", tipo: "lua", luz: "#8ff3ff", ambiente: 0.9 },
    grama: "#27187e",
    terra: "#170a4a",
    agua: "#00b4d8",
    folha: "#f72585",
    tronco: "#3a0ca3",
    flor: ["#00f5d4", "#fee440", "#f15bb5"],
    letras: ["#00f5d4", "#fee440", "#f15bb5", "#ffffff"],
    contorno: "#10002b",
    balao: { fundo: "#10002b", borda: "#00f5d4", texto: "#ffffff" },
    particula: "confete",
    particulaCores: ["#00f5d4", "#fee440", "#f15bb5", "#9b5de5"],
    roteiro: ["blocos", "passeio", "ilha", "blocos", "alto", "passeio", "horizonte"],
  },
  gospel: {
    nome: "gospel",
    rotulo: "Gospel / louvor (céu claro)",
    dia: { topo: "#5aa9e6", meio: "#a8d5f2", base: "#fff4d6", astro: "#fffbe6", tipo: "sol", luz: "#fff3d0", ambiente: 1.05 },
    noite: { topo: "#1b2a6b", meio: "#5466c8", base: "#f2c6a0", astro: "#fff6d8", tipo: "sol", luz: "#ffe3b8", ambiente: 0.9 },
    grama: "#7cc47a",
    terra: "#8c6a45",
    agua: "#7fc8f8",
    folha: "#ffffff",
    tronco: "#7a5a3c",
    flor: ["#ffffff", "#ffe066", "#a8d5f2"],
    letras: ["#ffffff", "#ffe066", "#ffd0a8", "#d6ecff"],
    contorno: "#27406b",
    balao: { fundo: "#ffffff", borda: "#27406b", texto: "#27406b" },
    particula: "estrelas",
    particulaCores: ["#ffffff", "#ffe9a0", "#fff7d6"],
    roteiro: ["horizonte", "blocos", "ilha", "passeio", "alto", "blocos", "ilha"],
  },
  rock: {
    nome: "rock",
    rotulo: "Rock / trap (escuro com faíscas)",
    dia: { topo: "#1a0b0b", meio: "#5a1414", base: "#d1442a", astro: "#ffd0a8", tipo: "sol", luz: "#ff9a6b", ambiente: 0.8 },
    noite: { topo: "#050509", meio: "#1b1030", base: "#5a1a5e", astro: "#f1e6ff", tipo: "lua", luz: "#c79bff", ambiente: 0.7 },
    grama: "#3a3a44",
    terra: "#1f1f26",
    agua: "#3b1d5e",
    folha: "#b3202a",
    tronco: "#19191f",
    flor: ["#ff3b3b", "#ffb703", "#ffffff"],
    letras: ["#ffffff", "#ff3b3b", "#ffb703", "#c79bff"],
    contorno: "#000000",
    balao: { fundo: "#111116", borda: "#ff3b3b", texto: "#ffffff" },
    particula: "faiscas",
    particulaCores: ["#ffb703", "#ff5e3a", "#fff1c1"],
    roteiro: ["blocos", "passeio", "blocos", "ilha", "alto", "blocos", "horizonte"],
  },
  lofi: {
    nome: "lofi",
    rotulo: "Lo-fi / calmo (noite lilás)",
    dia: { topo: "#6d597a", meio: "#b56576", base: "#eaac8b", astro: "#fff1d6", tipo: "sol", luz: "#ffd6c0", ambiente: 0.9 },
    noite: { topo: "#1b1b3a", meio: "#3d3270", base: "#7a5ea8", astro: "#eef0ff", tipo: "lua", luz: "#b8b5ff", ambiente: 0.8 },
    grama: "#4f7a6a",
    terra: "#4a3b4f",
    agua: "#6a7fc1",
    folha: "#9d8df1",
    tronco: "#3a2e45",
    flor: ["#ffd6e0", "#c8b6ff", "#ffffff"],
    letras: ["#ffffff", "#c8b6ff", "#ffd6a5", "#a0e7e5"],
    contorno: "#1b1b3a",
    balao: { fundo: "#f4f0ff", borda: "#1b1b3a", texto: "#1b1b3a" },
    particula: "estrelas",
    particulaCores: ["#ffffff", "#c8b6ff", "#ffd6a5"],
    roteiro: ["horizonte", "ilha", "passeio", "alto", "blocos", "ilha", "passeio"],
  },
};

export const TEMA_PADRAO = "romantico";

export function temaPorNome(nome?: string | null): Tema {
  return TEMAS[(nome || "").toLowerCase()] ?? TEMAS[TEMA_PADRAO];
}
