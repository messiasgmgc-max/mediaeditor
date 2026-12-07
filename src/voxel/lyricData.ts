import { TipoCena, Tema } from "./themes";

/** Uma palavra cantada, com o tempo em segundos. */
export type Palavra = { t: string; s: number; e: number };

/** Uma linha da letra (um verso curto). */
/** `cena` força a cena dali em diante: uma do roteiro (TipoCena) ou o nome de um cenário (ex.: "snow_aurora"). */
export type Linha = { s: number; e: number; palavras: Palavra[]; cena?: TipoCena | string };

/** O arquivo `public/projects/<pasta>/lyric.json`, gerado por pipeline/prepare_lyric.py. */
export type DadosDaMusica = {
  titulo: string;
  artista: string;
  audio: string;
  duracao: number;
  bpm: number;
  /** segundo em que cai a primeira batida */
  batida0: number;
  tema?: string;
  linhas: Linha[];
};

export type Cena = {
  tipo: TipoCena | string;
  inicio: number;
  fim: number;
  linhas: Linha[];
  /** cenas pares usam o céu de dia; ímpares, o de noite */
  noite: boolean;
  indice: number;
};

const ANTECIPA = 0.35;
const DURACAO_ALVO = 3.6;

/**
 * Divide a música em cenas: junta versos vizinhos até dar uns 5 segundos e
 * segue o roteiro do tema. O último grupo vira a cena "final".
 */
export function planejarCenas(dados: DadosDaMusica, tema: Tema): Cena[] {
  const linhas = dados.linhas.filter((l) => l.palavras.length > 0);
  if (linhas.length === 0) {
    return [
      { tipo: "horizonte", inicio: 0, fim: dados.duracao, linhas: [], noite: false, indice: 0 },
    ];
  }

  const grupos: Linha[][] = [];
  let atual: Linha[] = [];
  for (const linha of linhas) {
    const forcada = Boolean(linha.cena);
    if (atual.length > 0) {
      const dur = atual[atual.length - 1].e - atual[0].s;
      const pausa = linha.s - atual[atual.length - 1].e;
      if (forcada || dur >= DURACAO_ALVO || pausa > 2.5) {
        grupos.push(atual);
        atual = [];
      }
    }
    atual.push(linha);
  }
  if (atual.length > 0) grupos.push(atual);

  const cenas: Cena[] = grupos.map((grupo, i) => {
    const pedida = grupo[0].cena;
    const ultimo = i === grupos.length - 1 && grupos.length > 1;
    const tipo: TipoCena | string =
      pedida ?? (ultimo ? "final" : tema.roteiro[i % tema.roteiro.length]);
    return {
      tipo,
      inicio: i === 0 ? 0 : Math.max(0, grupo[0].s - ANTECIPA),
      fim: 0,
      linhas: grupo,
      noite: i % 2 === 1,
      indice: i,
    };
  });
  cenas.forEach((c, i) => {
    c.fim = i < cenas.length - 1 ? cenas[i + 1].inicio : dados.duracao;
  });
  return cenas;
}

export function cenaNoTempo(cenas: Cena[], t: number): Cena {
  for (let i = cenas.length - 1; i >= 0; i--) {
    if (t >= cenas[i].inicio) return cenas[i];
  }
  return cenas[0];
}

/** A linha "da vez": a última que já começou (fica na tela até a próxima). */
export function linhaNoTempo(cena: Cena, t: number): Linha | null {
  let achada: Linha | null = null;
  for (const l of cena.linhas) {
    if (t >= l.s - 0.08) achada = l;
  }
  return achada;
}

/** Força da batida agora: 1 no golpe, cai rápido até 0. */
export function pulsoDaBatida(dados: DadosDaMusica, t: number): number {
  if (!dados.bpm || dados.bpm <= 0) return 0;
  const periodo = 60 / dados.bpm;
  const fase = (((t - dados.batida0) % periodo) + periodo) % periodo;
  return Math.exp((-fase / periodo) * 5);
}

/** Música de exemplo usada quando a pasta ainda não tem lyric.json. */
export const DADOS_VAZIOS: DadosDaMusica = {
  titulo: "Sua música aqui",
  artista: "MediaEditor",
  audio: "",
  duracao: 8,
  bpm: 100,
  batida0: 0,
  linhas: [
    {
      s: 1,
      e: 3.2,
      palavras: [
        { t: "Prepare", s: 1, e: 1.5 },
        { t: "a", s: 1.5, e: 1.7 },
        { t: "música", s: 1.7, e: 3.2 },
      ],
    },
    {
      s: 4,
      e: 7,
      palavras: [
        { t: "npm", s: 4, e: 4.5 },
        { t: "run", s: 4.5, e: 5 },
        { t: "clipe", s: 5, e: 7 },
      ],
    },
  ],
};
