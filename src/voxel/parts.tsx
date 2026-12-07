import React, { useMemo } from "react";
import * as THREE from "three";
import {
  Caixa,
  dentroDoCoracao,
  geometriaDeCaixas,
  limitar,
  misturar,
  pulo,
  sorteio,
} from "./geometry";
import { glifo, limparParaBlocos, medirPalavra } from "./pixelFont";
import { materiaisDoTema } from "./texturas";
import { Particula, Tema } from "./themes";

type V3 = [number, number, number];

/** Malha de caixas coloridas (a geometria é montada uma vez por `chave`). */
export const Malha: React.FC<{
  chave: string;
  caixas: () => Caixa[];
  brilho?: boolean;
  /** com tema, as caixas que têm `tx` ganham a estampa pixelada */
  tema?: Tema;
}> = ({ chave, caixas, brilho, tema }) => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const geo = useMemo(() => geometriaDeCaixas(caixas()), [chave]);
  if (tema) return <mesh geometry={geo} material={materiaisDoTema(tema)} />;
  return (
    <mesh geometry={geo}>
      {brilho ? (
        <meshBasicMaterial vertexColors />
      ) : (
        <meshLambertMaterial vertexColors />
      )}
    </mesh>
  );
};

/* ───────────────────────── Palavras em bloco ───────────────────────── */

const geoLetra = new Map<string, { frente: THREE.BufferGeometry; fundo: THREE.BufferGeometry }>();

function geometriaDaLetra(ch: string) {
  const pronto = geoLetra.get(ch);
  if (pronto) return pronto;
  const g = glifo(ch);
  const frente: Caixa[] = [];
  const fundo: Caixa[] = [];
  for (const [x, y] of g ? g.celulas : []) {
    frente.push({ p: [x + 0.5, y + 0.5, 0.25], s: [1, 1, 1.3], c: "#ffffff" });
    fundo.push({ p: [x + 0.5, y + 0.5, -0.35], s: [1.42, 1.42, 1.1], c: "#ffffff" });
  }
  const par = { frente: geometriaDeCaixas(frente), fundo: geometriaDeCaixas(fundo) };
  geoLetra.set(ch, par);
  return par;
}

/**
 * Uma palavra feita de cubos, centrada em x. `desde` = segundos desde que a
 * palavra entrou (negativo = ainda não entrou). `celula` = tamanho do cubo.
 */
export const PalavraBloco: React.FC<{
  texto: string;
  cor: string;
  contorno: string;
  desde: number;
  celula: number;
  posicao?: V3;
  /** deslocamento em x já em células, quando a palavra faz parte de uma linha */
  inicioX?: number;
}> = ({ texto, cor, contorno, desde, celula, posicao = [0, 0, 0], inicioX }) => {
  const limpo = limparParaBlocos(texto);
  const medida = useMemo(() => medirPalavra(limpo), [limpo]);
  if (desde < 0 || medida.letras.length === 0) return null;
  const x0 = inicioX ?? -medida.largura / 2;
  return (
    <group position={posicao} scale={celula}>
      {medida.letras.map((letra, i) => {
        const k = pulo((desde - i * 0.035) / 0.26);
        if (k <= 0.001) return null;
        const par = geometriaDaLetra(letra.ch.toUpperCase());
        const queda = (1 - limitar((desde - i * 0.035) / 0.2)) * 3;
        const cx = x0 + letra.x + letra.glifo.largura / 2;
        return (
          <group key={i} position={[cx, 3.5 + queda, 0]} scale={k}>
            <group position={[-letra.glifo.largura / 2, -3.5, 0]}>
              <mesh geometry={par.fundo}>
                <meshLambertMaterial color={contorno} />
              </mesh>
              <mesh geometry={par.frente}>
                <meshLambertMaterial color={cor} emissive={cor} emissiveIntensity={0.42} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
};

export type PalavraNaLinha = { texto: string; desde: number };

/**
 * Um verso inteiro em blocos: quebra em fileiras, encolhe para caber em
 * `larguraMax` e cada palavra entra no seu tempo.
 */
export const LinhaEmBlocos: React.FC<{
  palavras: PalavraNaLinha[];
  cores: string[];
  contorno: string;
  larguraMax: number;
  /** quantas letras cabem em uma fileira */
  porFileira: number;
  celulaMax?: number;
  posicao?: V3;
  rotacao?: V3;
  /** "topo": a posição é o alto do texto e as fileiras descem (não sai da tela) */
  ancora?: "base" | "topo";
  /** altura que o verso pode ocupar; passando disso, as letras encolhem */
  alturaMax?: number;
}> = ({ palavras, cores, contorno, larguraMax, porFileira, celulaMax = 0.2, posicao = [0, 0, 0], rotacao = [0, 0, 0], ancora = "base", alturaMax }) => {
  const chave = palavras.map((p) => p.texto).join("|") + `|${porFileira}`;
  const arranjo = useMemo(() => {
    const fileiras: Array<{ itens: Array<{ i: number; x: number; larg: number }>; larg: number }> = [];
    let atual: { itens: Array<{ i: number; x: number; larg: number }>; larg: number; letras: number } = {
      itens: [],
      larg: 0,
      letras: 0,
    };
    palavras.forEach((p, i) => {
      const limpo = limparParaBlocos(p.texto);
      const m = medirPalavra(limpo);
      if (m.letras.length === 0) return;
      const n = Array.from(limpo).length;
      if (atual.itens.length > 0 && atual.letras + n + 1 > porFileira) {
        fileiras.push({ itens: atual.itens, larg: atual.larg });
        atual = { itens: [], larg: 0, letras: 0 };
      }
      const x = atual.itens.length > 0 ? atual.larg + 4 : 0;
      atual.itens.push({ i, x, larg: m.largura });
      atual.larg = x + m.largura;
      atual.letras += n + 1;
    });
    if (atual.itens.length > 0) fileiras.push({ itens: atual.itens, larg: atual.larg });
    const maior = fileiras.reduce((a, f) => Math.max(a, f.larg), 1);
    return { fileiras, maior };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  const altura = 11.5;
  const total = arranjo.fileiras.length;
  const celula = Math.min(
    celulaMax,
    larguraMax / arranjo.maior,
    alturaMax ? Math.max(0.02, alturaMax) / (Math.max(1, total) * altura) : Infinity,
  );
  return (
    <group position={posicao} rotation={rotacao}>
      {arranjo.fileiras.map((f, linha) =>
        f.itens.map((it) => (
          <PalavraBloco
            key={`${linha}-${it.i}`}
            texto={palavras[it.i].texto}
            desde={palavras[it.i].desde}
            cor={cores[it.i % cores.length]}
            contorno={contorno}
            celula={celula}
            inicioX={-f.larg / 2 + it.x}
            posicao={[0, (ancora === "topo" ? -(linha + 1) * altura + 2 : (total - 1 - linha) * altura) * celula, 0]}
          />
        )),
      )}
    </group>
  );
};

/* ───────────────────────── Personagens (originais) ───────────────────────── */

export type Pose = {
  /** balanço das pernas, em radianos */
  passo?: number;
  bracoE?: number;
  bracoD?: number;
  /** abre os braços para os lados */
  abrirE?: number;
  abrirD?: number;
  cabecaGiro?: number;
  cabecaTomba?: number;
  sentado?: boolean;
};

type Figurino = {
  pele: string;
  cabelo: string;
  blusa: string;
  manga: string;
  calca: string;
  tenis: string;
};

const FIGURINOS: Record<"teo" | "lia", Figurino> = {
  teo: { pele: "#e9b48a", cabelo: "#2b2440", blusa: "#ff8a3d", manga: "#ff8a3d", calca: "#4b5068", tenis: "#ffffff" },
  lia: { pele: "#8a5a44", cabelo: "#7b3fc4", blusa: "#ffffff", manga: "#ffffff", calca: "#22b3a6", tenis: "#ffd84d" },
};

const U = 1 / 12;

function caixasCabeca(quem: "teo" | "lia"): Caixa[] {
  const f = FIGURINOS[quem];
  const c: Caixa[] = [
    { p: [0, 4.5, 0], s: [10, 9, 9], c: f.pele },
    // olhos
    { p: [-2.4, 4.6, 4.55], s: [2, 2.2, 0.3], c: "#ffffff" },
    { p: [2.4, 4.6, 4.55], s: [2, 2.2, 0.3], c: "#ffffff" },
    { p: [-2.1, 4.4, 4.75], s: [1.1, 1.6, 0.3], c: "#20182c" },
    { p: [2.1, 4.4, 4.75], s: [1.1, 1.6, 0.3], c: "#20182c" },
    // bochechas e sorriso
    { p: [-3.7, 2.6, 4.55], s: [1.6, 0.9, 0.3], c: "#ff9aa8" },
    { p: [3.7, 2.6, 4.55], s: [1.6, 0.9, 0.3], c: "#ff9aa8" },
    { p: [0, 2.1, 4.55], s: [2.6, 0.7, 0.3], c: "#7a2334" },
    // cabelo: nuca
    { p: [0, 5, -4.6], s: [10.6, 8, 1.4], c: f.cabelo },
  ];
  if (quem === "teo") {
    c.push(
      // gorro amarelo com pompom
      { p: [0, 8.6, 0], s: [10.8, 3, 9.8], c: "#ffd23f" },
      { p: [0, 7.3, 0], s: [11.2, 1.1, 10.2], c: "#f2a900" },
      { p: [0, 10.9, 0], s: [2.6, 2.2, 2.6], c: "#ffffff" },
      // franja
      { p: [-2.5, 6.4, 4.7], s: [4.4, 1.2, 0.6], c: f.cabelo },
      // fones
      { p: [-5.6, 4.4, 0], s: [1.3, 3.6, 3.6], c: "#19c2b4" },
      { p: [5.6, 4.4, 0], s: [1.3, 3.6, 3.6], c: "#19c2b4" },
    );
  } else {
    c.push(
      { p: [0, 8.6, 0], s: [10.6, 1.8, 9.6], c: f.cabelo },
      { p: [0, 7.6, 4.7], s: [10.6, 1.6, 0.7], c: f.cabelo },
      // cabelo comprido dos lados
      { p: [-5.5, 2.4, -0.4], s: [1.4, 11, 8.4], c: f.cabelo },
      { p: [5.5, 2.4, -0.4], s: [1.4, 11, 8.4], c: f.cabelo },
      // laço
      { p: [2.2, 10.1, 1], s: [2.2, 2, 1.2], c: "#ff5fa2" },
      { p: [5, 10.1, 1], s: [2.2, 2, 1.2], c: "#ff5fa2" },
      { p: [3.6, 10.1, 1.2], s: [1, 1.2, 1.4], c: "#ffd1e3" },
    );
  }
  return c;
}

function caixasCorpo(quem: "teo" | "lia"): Caixa[] {
  const f = FIGURINOS[quem];
  const c: Caixa[] = [{ p: [0, 4, 0], s: [8, 8, 4.6], c: f.blusa }];
  if (quem === "teo") {
    c.push(
      { p: [0, 2.2, 2.35], s: [4.4, 2.2, 0.3], c: "#e86f1f" }, // bolso do moletom
      { p: [-1, 6.6, 2.35], s: [0.5, 2.4, 0.3], c: "#ffffff" },
      { p: [1, 6.6, 2.35], s: [0.5, 2.4, 0.3], c: "#ffffff" },
    );
  } else {
    c.push(
      { p: [0, 2.6, 0], s: [8.3, 5.2, 4.9], c: f.calca }, // jardineira
      { p: [-2.4, 6.4, 2.4], s: [1.2, 3.2, 0.3], c: f.calca },
      { p: [2.4, 6.4, 2.4], s: [1.2, 3.2, 0.3], c: f.calca },
      { p: [0, 3.6, 2.5], s: [2, 1.8, 0.3], c: "#ffd84d" },
    );
  }
  return c;
}

function caixasBraco(quem: "teo" | "lia"): Caixa[] {
  const f = FIGURINOS[quem];
  return [
    { p: [0, -2.6, 0], s: [2.7, 5.4, 2.9], c: f.manga },
    { p: [0, -6.6, 0], s: [2.5, 2.6, 2.7], c: f.pele },
  ];
}

function caixasPerna(quem: "teo" | "lia"): Caixa[] {
  const f = FIGURINOS[quem];
  return [
    { p: [0, -2.4, 0], s: [3.3, 4.8, 3.4], c: f.calca },
    { p: [0, -5.4, 0.4], s: [3.5, 1.5, 4.2], c: f.tenis },
  ];
}

/** Boneco de blocos próprio do MediaEditor (Téo e Lia). Altura ≈ 2 unidades. */
export const Personagem: React.FC<{
  quem: "teo" | "lia";
  posicao?: V3;
  giro?: number;
  pose?: Pose;
  pulinho?: number;
  rotacao?: V3;
}> = ({ quem, posicao = [0, 0, 0], giro = 0, pose = {}, pulinho = 0, rotacao }) => {
  const passo = pose.passo ?? 0;
  const sentado = pose.sentado ?? false;
  const quadril = sentado ? 1.6 : 6.2;
  return (
    <group position={posicao} rotation={rotacao ?? [0, giro, 0]}>
      <group scale={U} position={[0, pulinho, 0]}>
        {[-1, 1].map((lado) => (
          <group
            key={`perna${lado}`}
            position={[lado * 2.1, quadril, 0]}
            rotation={[sentado ? -1.45 : lado * passo, 0, 0]}
          >
            <Malha chave={`perna-${quem}`} caixas={() => caixasPerna(quem)} />
          </group>
        ))}
        <group position={[0, quadril, 0]}>
          <Malha chave={`corpo-${quem}`} caixas={() => caixasCorpo(quem)} />
          {[-1, 1].map((lado) => (
            <group
              key={`braco${lado}`}
              position={[lado * 5.4, 7.4, 0]}
              rotation={[
                (lado < 0 ? pose.bracoE : pose.bracoD) ?? -lado * passo * 0.8,
                0,
                lado * ((lado < 0 ? pose.abrirE : pose.abrirD) ?? 0.06),
              ]}
            >
              <Malha chave={`braco-${quem}`} caixas={() => caixasBraco(quem)} />
            </group>
          ))}
          <group
            position={[0, 8, 0]}
            rotation={[0, pose.cabecaGiro ?? 0, pose.cabecaTomba ?? 0]}
          >
            <Malha chave={`cabeca-${quem}`} caixas={() => caixasCabeca(quem)} />
          </group>
        </group>
      </group>
      {/* sombra de contato */}
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.55, 20]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.22} />
      </mesh>
    </group>
  );
};

/* ───────────────────────── Cenário ───────────────────────── */

export type FormaTerreno = "campo" | "margem" | "coracao" | "palco";

function caixasTerreno(forma: FormaTerreno, tema: Tema): Caixa[] {
  const rnd = sorteio(forma.length * 977 + tema.nome.length * 131);
  const c: Caixa[] = [];
  /** tom por cima da estampa: só escurece um pouco, bloco a bloco */
  const sombra = () => misturar("#ffffff", "#000000", rnd() * 0.16);
  const tom = (base: string) => {
    const r = rnd();
    return r < 0.5 ? misturar(base, "#000000", r * 0.16) : misturar(base, "#ffffff", (r - 0.5) * 0.2);
  };
  const flores = (x: number, z: number, chance: number) => {
    if (rnd() < chance) {
      const cor = tema.flor[Math.floor(rnd() * tema.flor.length)];
      const dx = (rnd() - 0.5) * 0.5;
      const dz = (rnd() - 0.5) * 0.5;
      c.push({ p: [x + dx, 0.14, z + dz], s: [0.06, 0.28, 0.06], c: "#3f7a2c" });
      c.push({ p: [x + dx, 0.32, z + dz], s: [0.2, 0.14, 0.2], c: cor });
    }
  };

  if (forma === "campo") {
    for (let x = -15; x <= 15; x++) {
      for (let z = -9; z <= 4; z++) {
        const morro = z < -5 && rnd() < 0.35 ? 1 : 0;
        c.push({ p: [x, -0.5 + morro, z], s: [1, 1, 1], c: sombra(), tx: "grama" });
        if (morro) c.push({ p: [x, -0.5, z], s: [1, 1, 1], c: sombra(), tx: "terra" });
        if (Math.abs(z) > 1.4) flores(x, z, 0.16);
      }
    }
    c.push({ p: [0, -1.6, -2.5], s: [31, 1.2, 14], c: "#ffffff", tx: "terra" });
  } else if (forma === "margem") {
    for (let x = -12; x <= 12; x++) {
      for (let z = -2; z <= 12; z++) {
        // beirada irregular
        if (z === -2 && rnd() < 0.45) continue;
        c.push({ p: [x, -0.5, z], s: [1, 1, 1], c: sombra(), tx: "grama" });
        if (z > 0.8 || Math.abs(x) > 2) flores(x, z, 0.14);
      }
    }
    c.push({ p: [0, -1.6, 5], s: [25, 1.2, 15], c: "#ffffff", tx: "terra" });
    // água até o horizonte
    c.push({ p: [0, -0.72, -32], s: [140, 0.3, 60], c: "#ffffff", tx: "agua" });
    for (let i = 0; i < 46; i++) {
      const x = (rnd() - 0.5) * 60;
      const z = -4 - rnd() * 40;
      c.push({ p: [x, -0.55, z], s: [1.2 + rnd() * 2.4, 0.06, 0.18], c: misturar(tema.agua, "#ffffff", 0.45) });
    }
  } else if (forma === "coracao") {
    const R = 6;
    for (let x = -8; x <= 8; x++) {
      for (let z = -8; z <= 8; z++) {
        const hx = (x / R) * 1.15;
        const hy = (-z / R) * 1.15 + 0.15;
        if (!dentroDoCoracao(hx, hy)) continue;
        const borda = !dentroDoCoracao(hx * 1.14, (hy - 0.05) * 1.14 + 0.05);
        c.push({ p: [x, -0.5, z], s: [1, 1, 1], c: borda ? tom(tema.flor[0]) : sombra(), tx: borda ? "ruido" : "grama" });
        if (!borda && Math.hypot(x, z) > 1.8) flores(x, z, 0.2);
        // miolo de terra afunilando
        if (dentroDoCoracao(hx * 1.3, hy * 1.3)) c.push({ p: [x, -1.5, z], s: [1, 1, 1], c: sombra(), tx: "terra" });
        if (dentroDoCoracao(hx * 1.9, hy * 1.9)) c.push({ p: [x, -2.5, z], s: [1, 1, 1], c: sombra(), tx: "terra" });
        if (dentroDoCoracao(hx * 3.2, hy * 3.2)) c.push({ p: [x, -3.5, z], s: [1, 1, 1], c: sombra(), tx: "terra" });
      }
    }
  } else {
    // palco: coração em dois degraus
    const cor = tema.flor[0];
    for (let x = -7; x <= 7; x++) {
      for (let z = -7; z <= 7; z++) {
        const hx = (x / 5) * 1.15;
        const hy = (-z / 5) * 1.15 + 0.15;
        if (dentroDoCoracao(hx, hy)) c.push({ p: [x, -0.75, z], s: [1, 0.5, 1], c: tom(misturar(cor, "#ffffff", 0.35)), tx: "ruido" });
        if (dentroDoCoracao(hx * 1.5, hy * 1.5)) c.push({ p: [x, -0.25, z], s: [1, 0.5, 1], c: tom(cor), tx: "ruido" });
      }
    }
  }
  return c;
}

export const Terreno: React.FC<{ forma: FormaTerreno; tema: Tema }> = ({ forma, tema }) => (
  <Malha tema={tema} chave={`terreno-${forma}-${tema.nome}`} caixas={() => caixasTerreno(forma, tema)} />
);

function caixasArvore(tema: Tema, semente: number): Caixa[] {
  const rnd = sorteio(semente * 7919 + 13);
  const c: Caixa[] = [{ p: [0, 1.6, 0], s: [0.7, 3.2, 0.7], c: "#ffffff", tx: "tronco" }];
  const r = 2.1;
  for (let x = -2; x <= 2; x++) {
    for (let y = -2; y <= 2; y++) {
      for (let z = -2; z <= 2; z++) {
        const d = Math.hypot(x, y * 1.25, z);
        if (d > r) continue;
        if (d > r - 0.9 && rnd() < 0.3) continue;
        const k = rnd();
        c.push({
          p: [x, 4.2 + y, z],
          s: [1, 1, 1],
          c: misturar("#ffffff", "#000000", k * 0.24),
          tx: "folha",
        });
      }
    }
  }
  return c;
}

export const Arvore: React.FC<{ tema: Tema; semente: number; posicao: V3; escala?: number }> = ({
  tema,
  semente,
  posicao,
  escala = 1,
}) => (
  <group position={posicao} scale={escala}>
    <Malha tema={tema} chave={`arvore-${tema.nome}-${semente}`} caixas={() => caixasArvore(tema, semente)} />
  </group>
);

export const Lanterna: React.FC<{ posicao: V3; brilho: number }> = ({ posicao, brilho }) => (
  <group position={posicao}>
    <Malha
      chave="lanterna-poste"
      caixas={() => [
        { p: [0, 0.6, 0], s: [0.16, 1.2, 0.16], c: "#3a2a22" },
        { p: [0, 1.62, 0], s: [0.56, 0.1, 0.56], c: "#3a2a22" },
        { p: [0, 1.16, 0], s: [0.56, 0.1, 0.56], c: "#3a2a22" },
      ]}
    />
    <mesh position={[0, 1.39, 0]} scale={1 + brilho * 0.12}>
      <boxGeometry args={[0.4, 0.4, 0.4]} />
      <meshBasicMaterial color={brilho > 0.5 ? "#fff3b0" : "#ffd166"} />
    </mesh>
  </group>
);

/* ───────────────────────── Partículas ───────────────────────── */

const geoCoracao = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const cel = glifo("♥");
    g = geometriaDeCaixas(
      (cel ? cel.celulas : []).map(([x, y]) => ({ p: [x - 2, y - 4, 0] as V3, s: [1, 1, 1] as V3, c: "#ffffff" })),
    );
    return g;
  };
})();

const geoCubo = new THREE.BoxGeometry(1, 1, 1);

/** Pétalas, corações, estrelas, confete ou faíscas, sempre determinísticos. */
export const Particulas: React.FC<{
  tipo: Particula;
  cores: string[];
  t: number;
  quantidade?: number;
  centro?: V3;
  caixa?: V3;
}> = ({ tipo, cores, t, quantidade = 44, centro = [0, 3.5, 0], caixa = [16, 8, 10] }) => {
  const sementes = useMemo(() => {
    const rnd = sorteio(4242 + quantidade);
    return Array.from({ length: quantidade }, () => [rnd(), rnd(), rnd(), rnd(), rnd()]);
  }, [quantidade]);
  const sobe = tipo === "coracoes" || tipo === "faiscas";
  const velocidade = tipo === "confete" ? 2.2 : tipo === "faiscas" ? 2.6 : tipo === "estrelas" ? 0.25 : 0.9;
  return (
    <group position={centro}>
      {sementes.map((s, i) => {
        const curso = (t * velocidade * (0.6 + s[3] * 0.8) + s[1] * caixa[1]) % caixa[1];
        const y = sobe ? curso - caixa[1] / 2 : caixa[1] / 2 - curso;
        const x = (s[0] - 0.5) * caixa[0] + Math.sin(t * 1.3 + s[4] * 20) * 0.5;
        const z = (s[2] - 0.5) * caixa[2];
        const cor = cores[i % cores.length];
        const pisca = tipo === "estrelas" ? 0.5 + 0.5 * Math.sin(t * 3 + s[4] * 30) : 1;
        if (tipo === "coracoes") {
          return (
            <mesh key={i} geometry={geoCoracao()} position={[x, y, z]} scale={0.045 + s[3] * 0.05} rotation={[0, 0, Math.sin(t * 2 + s[4] * 9) * 0.3]}>
              <meshBasicMaterial color={cor} />
            </mesh>
          );
        }
        const tam: V3 =
          tipo === "petalas"
            ? [0.2, 0.05, 0.14]
            : tipo === "confete"
              ? [0.16, 0.24, 0.03]
              : tipo === "faiscas"
                ? [0.07, 0.2, 0.07]
                : [0.11 * pisca + 0.03, 0.11 * pisca + 0.03, 0.11 * pisca + 0.03];
        return (
          <mesh
            key={i}
            geometry={geoCubo}
            position={[x, y, z]}
            scale={tam}
            rotation={tipo === "estrelas" ? [0, 0, 0] : [t * (1 + s[3] * 2) + s[4] * 6, t * 0.8 + s[0] * 6, s[2] * 6]}
          >
            <meshBasicMaterial color={cor} />
          </mesh>
        );
      })}
    </group>
  );
};
