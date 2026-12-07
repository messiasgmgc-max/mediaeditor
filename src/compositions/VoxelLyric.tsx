import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  CalculateMetadataFunction,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { loadFont as carregarPixel } from "@remotion/google-fonts/PixelifySans";
import {
  Arvore,
  Lanterna,
  LinhaEmBlocos,
  Malha,
  PalavraBloco,
  PalavraNaLinha,
  Particulas,
  Personagem,
  Terreno,
} from "../voxel/parts";
import { Caixa, dentroDoCoracao, limitar, sorteio, suave } from "../voxel/geometry";
import { limparParaBlocos, medirPalavra } from "../voxel/pixelFont";
import { Ceu, Tema, temaPorNome } from "../voxel/themes";
import {
  Cena,
  DADOS_VAZIOS,
  DadosDaMusica,
  Linha,
  Palavra,
  cenaNoTempo,
  linhaNoTempo,
  planejarCenas,
  pulsoDaBatida,
} from "../voxel/lyricData";

/**
 * VoxelLyric — clipe de letra em mundo de blocos 3D.
 *
 * Serve para qualquer música: `npm run clipe -- caminho/da/musica.mp3` gera
 * `public/projects/<pasta>/lyric.json` (palavras com o tempo) e este componente
 * monta as cenas sozinho, no clima do tema escolhido.
 */

const { fontFamily: FONTE_PIXEL } = carregarPixel("normal", { weights: ["700"] });

export const VOXEL_LYRIC_FPS = 30;

export type VoxelLyricProps = {
  /** pasta dentro de public/projects */
  pasta: string;
  /** romantico | sertanejo | festa | gospel | rock | lofi */
  tema?: string;
  dados?: DadosDaMusica;
};

export const calcularVoxelLyric: CalculateMetadataFunction<VoxelLyricProps> = async ({ props }) => {
  let dados: DadosDaMusica = DADOS_VAZIOS;
  try {
    const r = await fetch(staticFile(`projects/${props.pasta}/lyric.json`));
    if (r.ok) dados = (await r.json()) as DadosDaMusica;
  } catch {
    // sem lyric.json: mostra o exemplo com o passo a passo
  }
  return {
    durationInFrames: Math.max(30, Math.ceil(dados.duracao * VOXEL_LYRIC_FPS)),
    fps: VOXEL_LYRIC_FPS,
    props: { ...props, dados },
  };
};

type V3 = [number, number, number];

const RAD = Math.PI / 180;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Distância da câmera para caber `largura` x `altura` na tela. */
const enquadrar = (largura: number, altura: number, fov: number, aspecto: number) => {
  const tg = Math.tan((fov * RAD) / 2);
  return Math.max(largura / 2 / (tg * aspecto), altura / 2 / tg);
};
const larguraVisivel = (d: number, fov: number, aspecto: number) =>
  2 * d * Math.tan((fov * RAD) / 2) * aspecto;

const Camera: React.FC<{ pos: V3; alvo: V3; fov: number; cima?: V3 }> = ({ pos, alvo, fov, cima = [0, 1, 0] }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.up.set(cima[0], cima[1], cima[2]);
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.fov = fov;
  camera.near = 0.1;
  camera.far = 400;
  camera.lookAt(alvo[0], alvo[1], alvo[2]);
  camera.updateProjectionMatrix();
  return null;
};

const palavrasDaLinha = (linha: Linha | null, t: number): PalavraNaLinha[] =>
  linha ? linha.palavras.map((p) => ({ texto: p.t, desde: t - p.s })) : [];

type PropsCena = {
  cena: Cena;
  t: number;
  tema: Tema;
  aspecto: number;
  pulso: number;
  bpm: number;
};

/** Vai e vem no ritmo da música (um ciclo a cada duas batidas). */
const gingado = (t: number, bpm: number) => Math.sin(((t * (bpm || 100)) / 60) * Math.PI);

/* ───────────────────────── Cenas ───────────────────────── */

const CenaHorizonte: React.FC<PropsCena> = ({ cena, t, tema, aspecto, pulso, bpm }) => {
  const tl = t - cena.inicio;
  const fov = 42;
  const d = enquadrar(3.7, 5.2, fov, aspecto) * (1 - pulso * 0.012);
  const k = suave(tl / Math.min(6, Math.max(2, cena.fim - cena.inicio)));
  const g = gingado(t, bpm);
  return (
    <>
      <Camera pos={[mix(-1.4, 0.5, k), mix(3.6, 2, k), d * mix(1.4, 1, k)]} alvo={[0, 1.9, 0]} fov={fov} />
      <Terreno forma="margem" tema={tema} />
      <Arvore tema={tema} semente={3} posicao={[-5.2, 0, 2]} />
      <Arvore tema={tema} semente={8} posicao={[6, 0, 1.2]} escala={0.85} />
      <Lanterna posicao={[-2.4, 0, 0.2]} brilho={pulso} />
      <Lanterna posicao={[2.4, 0, 0.2]} brilho={pulso} />
      <Personagem quem="teo" posicao={[-0.75, 0, 0.6]} pose={{ sentado: true, cabecaTomba: g * 0.09, cabecaGiro: 0.25, bracoE: -0.3, bracoD: -0.3 }} />
      <Personagem quem="lia" posicao={[0.75, 0, 0.6]} pose={{ sentado: true, cabecaTomba: -g * 0.09, cabecaGiro: -0.25, bracoE: -0.3, bracoD: -0.3 }} />
      <Particulas tipo={tema.particula} cores={tema.particulaCores} t={t} />
    </>
  );
};

const CenaPasseio: React.FC<PropsCena> = ({ cena, t, tema, aspecto, pulso }) => {
  const tl = t - cena.inicio;
  const fov = 40;
  const cx = Math.min(-7 + 1.5 * tl, 7);
  const andando = cx < 7;
  const passo = andando ? Math.sin(tl * 7) * 0.62 : 0;
  const quique = andando ? Math.abs(Math.sin(tl * 7)) * 0.7 : pulso * 1.2;
  const d = enquadrar(4.2, 6.6, fov, aspecto);
  const vis = larguraVisivel(d, fov, aspecto);
  const alvoY = aspecto < 1 ? 3 : 2.5;
  const topo = alvoY + (vis / aspecto / 2) * 0.8;
  const linha = linhaNoTempo(cena, t);
  return (
    <>
      <Camera pos={[cx + 1.3, alvoY - 0.1, d]} alvo={[cx + 0.3, alvoY, 0]} fov={fov} />
      <Terreno forma="campo" tema={tema} />
      {[-13, -9, -5, -1, 3, 7, 11].map((x, i) => (
        <Arvore key={x} tema={tema} semente={20 + i} posicao={[x + (i % 2), 0, -5.2 - (i % 3) * 1.3]} escala={0.62 + (i % 3) * 0.1} />
      ))}
      {[-10, -6, -2, 2, 6, 10].map((x) => (
        <Lanterna key={x} posicao={[x, 0, -1.5]} brilho={pulso} />
      ))}
      <Personagem quem="teo" posicao={[cx - 0.7, 0, 0]} giro={1.0} pose={{ passo }} pulinho={quique} />
      <Personagem quem="lia" posicao={[cx + 0.7, 0, 0.35]} giro={1.0} pose={{ passo: -passo }} pulinho={quique} />
      <LinhaEmBlocos
        palavras={palavrasDaLinha(linha, t)}
        cores={tema.letras}
        contorno={tema.contorno}
        larguraMax={vis * 0.86}
        porFileira={aspecto < 1 ? 9 : 18}
        celulaMax={0.16}
        posicao={[cx + 0.3, topo, -0.6]}
        ancora="topo"
        alturaMax={topo - 2.55}
      />
      <Particulas tipo={tema.particula} cores={tema.particulaCores} t={t} centro={[cx, 3.5, 0]} />
    </>
  );
};

const CenaBlocos: React.FC<PropsCena> = ({ cena, t, tema, aspecto, pulso, bpm }) => {
  const tl = t - cena.inicio;
  const fov = 38;
  const todas: Palavra[] = cena.linhas.flatMap((l) => l.palavras);
  let indice = -1;
  todas.forEach((p, i) => {
    if (t >= p.s) indice = i;
  });
  const atual = indice >= 0 ? todas[indice] : null;
  const desde = atual ? t - atual.s : -1;
  const soco = atual ? Math.exp(-desde * 5) * 0.1 : 0;
  const d = enquadrar(4.4, 7.4, fov, aspecto) * (1 - soco);
  const vis = larguraVisivel(d, fov, aspecto);
  const largura = atual ? Math.max(5, medirPalavra(limparParaBlocos(atual.t)).largura) : 5;
  const celula = Math.min(0.3, (vis * 0.86) / (largura + 1.5));
  const g = gingado(t, bpm);
  return (
    <>
      <Camera pos={[Math.sin(tl * 0.5) * 1.4, 2.4, d]} alvo={[0, 2.55, 0]} fov={fov} />
      <Terreno forma="campo" tema={tema} />
      <Arvore tema={tema} semente={31} posicao={[-4.6, 0, -3.6]} />
      <Arvore tema={tema} semente={32} posicao={[4.8, 0, -4.2]} escala={1.1} />
      <Arvore tema={tema} semente={33} posicao={[0.5, 0, -7]} escala={1.25} />
      <Lanterna posicao={[-2.2, 0, -0.8]} brilho={pulso} />
      <Lanterna posicao={[2.2, 0, -0.8]} brilho={pulso} />
      <Personagem quem="teo" posicao={[-0.8, 0, 0]} giro={0.2} pose={{ bracoE: -2.7 + g * 0.35, bracoD: -0.4, cabecaTomba: g * 0.1 }} pulinho={pulso * 1.6} />
      <Personagem quem="lia" posicao={[0.8, 0, 0]} giro={-0.2} pose={{ bracoD: -2.7 - g * 0.35, bracoE: -0.4, cabecaTomba: -g * 0.1 }} pulinho={pulso * 1.6} />
      {atual ? (
        <group position={[0, 3.25, -0.3]} rotation={[0, 0, (indice % 2 === 0 ? 1 : -1) * 0.07]}>
          <PalavraBloco
            key={indice}
            texto={atual.t}
            desde={desde}
            cor={tema.letras[indice % tema.letras.length]}
            contorno={tema.contorno}
            celula={celula}
          />
        </group>
      ) : null}
      <Particulas tipo={tema.particula} cores={tema.particulaCores} t={t} />
    </>
  );
};

const caixasAnelCoracao = (cor: string): Caixa[] => {
  const rnd = sorteio(77);
  const c: Caixa[] = [];
  for (let x = -5; x <= 5; x += 0.5) {
    for (let z = -5; z <= 5; z += 0.5) {
      const hx = x / 3.1;
      const hy = -z / 3.1 + 0.15;
      if (dentroDoCoracao(hx, hy) && !dentroDoCoracao(hx * 1.2, (hy - 0.05) * 1.2 + 0.05)) {
        c.push({ p: [x, 0.1 + rnd() * 0.12, z], s: [0.5, 0.3, 0.5], c: cor });
      }
    }
  }
  return c;
};

const CenaAlto: React.FC<PropsCena> = ({ cena, t, tema, aspecto, pulso }) => {
  const tl = t - cena.inicio;
  const dur = Math.max(2, cena.fim - cena.inicio);
  const fov = 40;
  const d = enquadrar(9, aspecto < 1 ? 13 : 10.5, fov, aspecto) * mix(1.14, 1, suave(tl / dur));
  const vis = larguraVisivel(d, fov, aspecto);
  const meiaAltura = vis / aspecto / 2;
  const alvoZ = -1.5;
  const topoZ = alvoZ - meiaAltura * 0.82;
  const rola = Math.sin(tl * 0.35) * 0.1;
  const linha = linhaNoTempo(cena, t);
  const deitado: V3 = [-Math.PI / 2, 0, 0];
  return (
    <>
      <Camera pos={[0, d, alvoZ + 0.001]} alvo={[0, 0, alvoZ]} fov={fov} cima={[Math.sin(rola), 0, -Math.cos(rola)]} />
      <group position={[0, 0, 2]} scale={[1.9, 1, 1.9]}>
        <Terreno forma="campo" tema={tema} />
      </group>
      <Malha chave={`anel-${tema.nome}`} caixas={() => caixasAnelCoracao(tema.flor[0])} />
      <Personagem quem="teo" posicao={[-0.78, 0.24, 1.05]} rotacao={deitado} pose={{ abrirE: 1.25, abrirD: 0.9, bracoE: 0, bracoD: 0, cabecaGiro: 0.2 }} pulinho={pulso * 0.5} />
      <Personagem quem="lia" posicao={[0.78, 0.24, 1.05]} rotacao={deitado} pose={{ abrirE: 0.9, abrirD: 1.25, bracoE: 0, bracoD: 0, cabecaGiro: -0.2 }} pulinho={pulso * 0.5} />
      <LinhaEmBlocos
        palavras={palavrasDaLinha(linha, t)}
        cores={tema.letras}
        contorno={tema.contorno}
        larguraMax={vis * 0.86}
        porFileira={aspecto < 1 ? 9 : 18}
        celulaMax={0.3}
        posicao={[0, 1.5, topoZ]}
        rotacao={deitado}
        ancora="topo"
        alturaMax={-3.6 - topoZ}
      />
    </>
  );
};

const CenaIlha: React.FC<PropsCena> = ({ cena, t, tema, aspecto, pulso, bpm }) => {
  const tl = t - cena.inicio;
  const dur = Math.max(2, cena.fim - cena.inicio);
  const fov = 40;
  const ang = -0.55 + tl * 0.2;
  const d = enquadrar(15, 13, fov, aspecto) * mix(1.22, 0.96, suave(tl / dur));
  const vis = larguraVisivel(d, fov, aspecto);
  const boia = Math.sin(t * 0.8) * 0.18;
  const linha = linhaNoTempo(cena, t);
  const g = gingado(t, bpm);
  return (
    <>
      <Camera pos={[Math.sin(ang) * d, 5.2, Math.cos(ang) * d]} alvo={[0, 1.9, 0]} fov={fov} />
      <group position={[0, boia, 0]}>
        <Terreno forma="coracao" tema={tema} />
        <Arvore tema={tema} semente={51} posicao={[-2.6, 0, -2.2]} escala={0.7} />
        <Arvore tema={tema} semente={52} posicao={[2.8, 0, -2.4]} escala={0.6} />
        <Lanterna posicao={[-1.8, 0, 1.6]} brilho={pulso} />
        <Lanterna posicao={[1.8, 0, 1.6]} brilho={pulso} />
        <Personagem quem="teo" posicao={[-0.7, 0, 0.6]} giro={ang + 0.25} pose={{ abrirD: 0.7, bracoD: 0, cabecaTomba: g * 0.08 }} pulinho={pulso} />
        <Personagem quem="lia" posicao={[0.7, 0, 0.6]} giro={ang - 0.25} pose={{ abrirE: 0.7, bracoE: 0, cabecaTomba: -g * 0.08 }} pulinho={pulso} />
      </group>
      <LinhaEmBlocos
        palavras={palavrasDaLinha(linha, t)}
        cores={tema.letras}
        contorno={tema.contorno}
        larguraMax={vis * 0.8}
        porFileira={aspecto < 1 ? 9 : 18}
        celulaMax={0.5}
        posicao={[0, 5.2, 0]}
        rotacao={[0, ang, 0]}
      />
      <Particulas tipo="estrelas" cores={["#ffffff", ...tema.particulaCores]} t={t} quantidade={90} centro={[0, 2, 0]} caixa={[44, 26, 44]} />
    </>
  );
};

const CenaFinal: React.FC<PropsCena> = ({ cena, t, tema, aspecto, pulso, bpm }) => {
  const tl = t - cena.inicio;
  const dur = Math.max(2, cena.fim - cena.inicio);
  const fov = 40;
  const d = enquadrar(5, 8, fov, aspecto) * mix(1.28, 1, suave(tl / dur));
  const vis = larguraVisivel(d, fov, aspecto);
  const alvoY = aspecto < 1 ? 3.1 : 2.7;
  const topo = alvoY + (vis / aspecto / 2) * 0.8;
  const linha = linhaNoTempo(cena, t);
  const g = gingado(t, bpm);
  return (
    <>
      <Camera pos={[Math.sin(tl * 0.3) * 1.3, alvoY + 0.25, d]} alvo={[0, alvoY, 0]} fov={fov} />
      <Terreno forma="palco" tema={tema} />
      <Personagem quem="teo" posicao={[-0.72, 0, 0]} giro={0.25} pose={{ abrirD: 0.75, bracoD: 0, abrirE: 2.4 + g * 0.2, bracoE: 0, cabecaTomba: g * 0.1 }} pulinho={pulso * 1.6} />
      <Personagem quem="lia" posicao={[0.72, 0, 0]} giro={-0.25} pose={{ abrirE: 0.75, bracoE: 0, abrirD: 2.4 - g * 0.2, bracoD: 0, cabecaTomba: -g * 0.1 }} pulinho={pulso * 1.6} />
      <LinhaEmBlocos
        palavras={palavrasDaLinha(linha, t)}
        cores={tema.letras}
        contorno={tema.contorno}
        larguraMax={vis * 0.86}
        porFileira={aspecto < 1 ? 9 : 18}
        celulaMax={0.2}
        posicao={[0, topo, -0.6]}
        ancora="topo"
        alturaMax={topo - 2.75}
      />
      <Particulas
        tipo={tema.particula === "petalas" ? "coracoes" : tema.particula}
        cores={tema.particulaCores}
        t={t}
        quantidade={70}
        centro={[0, 3, 0]}
        caixa={[12, 9, 8]}
      />
    </>
  );
};

const Mundo: React.FC<PropsCena & { ceu: Ceu }> = (p) => {
  const { cena, ceu, tema } = p;
  return (
    <>
      <ambientLight intensity={1.5 * ceu.ambiente} />
      <hemisphereLight args={[ceu.topo, tema.terra, 0.7]} />
      <directionalLight position={[5, 9, 7]} intensity={1.9} color={ceu.luz} />
      {cena.tipo === "horizonte" ? <CenaHorizonte {...p} /> : null}
      {cena.tipo === "passeio" ? <CenaPasseio {...p} /> : null}
      {cena.tipo === "blocos" ? <CenaBlocos {...p} /> : null}
      {cena.tipo === "alto" ? <CenaAlto {...p} /> : null}
      {cena.tipo === "ilha" ? <CenaIlha {...p} /> : null}
      {cena.tipo === "final" ? <CenaFinal {...p} /> : null}
    </>
  );
};

/* ───────────────────────── Camadas 2D ───────────────────────── */

const CeuDeFundo: React.FC<{ ceu: Ceu; t: number; pulso: number; alturaAstro: number }> = ({ ceu, t, pulso, alturaAstro }) => {
  const { width, height } = useVideoConfig();
  const lado = Math.min(width, height);
  const tam = lado * 0.17;
  const estrelas = useMemo(() => {
    const rnd = sorteio(9001);
    return Array.from({ length: 70 }, () => ({ x: rnd() * 100, y: rnd() * 70, s: 2 + rnd() * 5, f: rnd() * 6 }));
  }, []);
  const raio = tam * (1.05 + pulso * 0.05);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${ceu.topo} 0%, ${ceu.meio} 46%, ${ceu.base} 82%)` }}>
      {ceu.tipo === "lua"
        ? estrelas.map((e, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: `${e.x}%`,
                top: `${e.y}%`,
                width: e.s * (lado / 1080),
                height: e.s * (lado / 1080),
                background: "#ffffff",
                opacity: 0.35 + 0.6 * Math.abs(Math.sin(t * 1.4 + e.f)),
              }}
            />
          ))
        : null}
      <svg
        width={width}
        height={height}
        style={{ position: "absolute", inset: 0 }}
        viewBox={`0 0 ${width} ${height}`}
      >
        <g transform={`translate(${width / 2} ${height * alturaAstro})`}>
          {ceu.tipo === "sol"
            ? [1.5, 2.1, 2.8].map((k, i) => (
                <circle
                  key={i}
                  r={raio * k}
                  fill="none"
                  stroke={ceu.astro}
                  strokeOpacity={0.5 - i * 0.12}
                  strokeWidth={lado * (0.012 - i * 0.002)}
                  strokeDasharray={`${lado * 0.004} ${lado * (0.02 + i * 0.008)}`}
                  transform={`rotate(${t * (6 - i * 4)})`}
                />
              ))
            : null}
          <circle r={raio * 1.25} fill={ceu.astro} opacity={0.18} />
          {ceu.tipo === "sol" ? (
            <circle r={raio * 0.62} fill={ceu.astro} />
          ) : (
            <>
              <circle r={raio * 0.5} fill={ceu.astro} />
              <circle cx={raio * 0.2} cy={-raio * 0.14} r={raio * 0.42} fill={ceu.topo} opacity={0.9} />
            </>
          )}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

const Balao: React.FC<{ cena: Cena; t: number; tema: Tema }> = ({ cena, t, tema }) => {
  const { width, height } = useVideoConfig();
  const linha = linhaNoTempo(cena, t);
  if (!linha) return null;
  const ditas = linha.palavras.filter((p) => t >= p.s);
  if (ditas.length === 0) return null;
  const retrato = height > width;
  const desde = t - ditas[ditas.length - 1].s;
  const entrou = limitar((t - linha.palavras[0].s) / 0.18);
  const escala = (0.6 + 0.4 * suave(entrou)) * (1 + Math.exp(-desde * 11) * 0.07);
  const fonte = retrato ? width * 0.092 : height * 0.085;
  const borda = Math.round(fonte * 0.11);
  const lado = cena.linhas.indexOf(linha) % 2 === 0 ? -1 : 1;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-start", pointerEvents: "none" }}>
      <div
        style={{
          marginTop: height * (retrato ? 0.17 : 0.07),
          maxWidth: width * (retrato ? 0.84 : 0.6),
          transform: `translateX(${lado * width * 0.04}px) scale(${escala}) rotate(${lado * -1.5}deg)`,
          position: "relative",
          background: tema.balao.fundo,
          color: tema.balao.texto,
          border: `${borda}px solid ${tema.balao.borda}`,
          borderRadius: fonte * 0.42,
          boxShadow: `0 ${borda * 1.6}px 0 ${tema.balao.borda}55`,
          padding: `${fonte * 0.28}px ${fonte * 0.6}px`,
          fontFamily: FONTE_PIXEL,
          fontWeight: 700,
          fontSize: fonte,
          lineHeight: 1.12,
          textAlign: "center",
          textTransform: "uppercase",
          letterSpacing: fonte * 0.02,
        }}
      >
        {ditas.map((p) => p.t).join(" ")}
        <div
          style={{
            position: "absolute",
            left: `${50 + lado * 16}%`,
            bottom: -fonte * 0.36,
            width: fonte * 0.5,
            height: fonte * 0.5,
            background: tema.balao.fundo,
            borderRight: `${borda}px solid ${tema.balao.borda}`,
            borderBottom: `${borda}px solid ${tema.balao.borda}`,
            transform: "translateX(-50%) rotate(45deg)",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

const Abertura: React.FC<{ dados: DadosDaMusica; t: number; tema: Tema }> = ({ dados, t, tema }) => {
  const { width, height } = useVideoConfig();
  const primeira = dados.linhas[0]?.s ?? 99;
  const fim = Math.min(2.6, primeira - 0.25);
  if (fim < 0.9 || t > fim || !dados.titulo) return null;
  const k = Math.min(suave(t / 0.35), suave((fim - t) / 0.3));
  const base = Math.min(width, height);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: height * 0.13 }}>
      <div
        style={{
          opacity: k,
          transform: `translateY(${(1 - k) * 30}px)`,
          textAlign: "center",
          fontFamily: FONTE_PIXEL,
          fontWeight: 700,
          color: "#ffffff",
          textShadow: `0 ${base * 0.006}px 0 ${tema.contorno}, 0 0 ${base * 0.03}px ${tema.contorno}`,
          maxWidth: width * 0.86,
        }}
      >
        <div style={{ fontSize: base * 0.092, lineHeight: 1.05, textTransform: "uppercase" }}>{dados.titulo}</div>
        {dados.artista ? (
          <div style={{ fontSize: base * 0.05, marginTop: base * 0.012, opacity: 0.92 }}>{dados.artista}</div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/* ───────────────────────── Composição ───────────────────────── */

const ALTURA_ASTRO: Record<string, number> = {
  horizonte: 0.4,
  passeio: 0.24,
  blocos: 0.2,
  alto: 0.2,
  ilha: 0.16,
  final: 0.22,
};

export const VoxelLyric: React.FC<VoxelLyricProps> = ({ pasta, tema: temaPedido, dados: dadosProp }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const dados = dadosProp ?? DADOS_VAZIOS;
  const tema = temaPorNome(temaPedido ?? dados.tema);
  const cenas = useMemo(() => planejarCenas(dados, tema), [dados, tema]);
  const t = frame / fps;
  const cena = cenaNoTempo(cenas, t);
  const tl = t - cena.inicio;
  const pulso = pulsoDaBatida(dados, t);
  const ceu = cena.tipo === "ilha" || cena.noite ? tema.noite : tema.dia;
  const aspecto = width / height;
  const clarao = cena.indice > 0 ? Math.exp(-tl * 9) * 0.8 : 0;
  const apagar = limitar((t - (dados.duracao - 1)) / 0.9);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <CeuDeFundo ceu={ceu} t={t} pulso={pulso} alturaAstro={ALTURA_ASTRO[cena.tipo] ?? 0.22} />
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: [0, 2, 10], fov: 40 }}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
        gl={{ alpha: true, antialias: true }}
      >
        <Mundo cena={cena} t={t} tema={tema} aspecto={aspecto} pulso={pulso} bpm={dados.bpm} ceu={ceu} />
      </ThreeCanvas>
      {cena.tipo === "horizonte" ? <Balao cena={cena} t={t} tema={tema} /> : null}
      <Abertura dados={dados} t={t} tema={tema} />
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.32) 100%)",
          pointerEvents: "none",
        }}
      />
      {clarao > 0.01 ? <AbsoluteFill style={{ background: "#ffffff", opacity: clarao }} /> : null}
      {apagar > 0 ? <AbsoluteFill style={{ background: "#000000", opacity: apagar }} /> : null}
      {dados.audio ? <Audio src={staticFile(`projects/${pasta}/${dados.audio}`)} /> : null}
    </AbsoluteFill>
  );
};
