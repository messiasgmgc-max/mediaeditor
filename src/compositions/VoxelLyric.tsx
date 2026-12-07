import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  CalculateMetadataFunction,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { loadFont as carregarPixel } from "@remotion/google-fonts/PixelifySans";
import { useVoxelAssets } from "../voxel/assets";
import { limitar, suave } from "../voxel/geometry";
import { DADOS_VAZIOS, DadosDaMusica } from "../voxel/lyricData";
import { Tema, temaPorNome } from "../voxel/themes";
import {
  DEFAULT_SKINS,
  VoxelScene,
  VoxelTimeline,
  lyricTexturesFor,
  normalizeTimeline,
  sceneAt,
  timelineAssets,
  timelineEndFrame,
  timelineFromLyrics,
} from "../voxel/timeline";
import { CameraShot, VoxelCamera, blendShots, cameraFor, shotFrame } from "../voxel/VoxelCamera";
import { CoupleStaging, VoxelCouple, blendStaging, stageCouple } from "../voxel/VoxelCharacter";
import {
  ENVIRONMENT_ASSETS,
  HeartRing,
  VoxelEnvironment,
  anchorsFor,
  cameraHintsFor,
  exposureFor,
  heartScaleFor,
} from "../voxel/VoxelEnvironment";
import { VoxelTypography, lyricAt } from "../voxel/VoxelTypography";

/**
 * VoxelLyric — clipe de letra em mundo de blocos 3D, dirigido por uma timeline.
 *
 * Cada cena da timeline (`scenes[]`) escolhe cenário, skins, pose, câmera e os
 * versos em blocos daquele trecho da música. A timeline vem:
 *   1. da prop `timeline`; ou
 *   2. de `public/projects/<pasta>/timeline.json`; ou
 *   3. montada sozinha a partir do `lyric.json` (`npm run clipe -- musica.mp3`).
 *
 * Módulos: src/voxel/VoxelCharacter.tsx (personagem), VoxelEnvironment.tsx
 * (cenários e clima), VoxelTypography.tsx (letras em blocos), VoxelCamera.tsx
 * (câmeras) e timeline.ts (controle central).
 */

const { fontFamily: FONTE_PIXEL } = carregarPixel("normal", { weights: ["700"] });

export const VOXEL_LYRIC_FPS = 30;

export type VoxelLyricProps = {
  /** pasta dentro de public/projects */
  pasta: string;
  /** romantico | sertanejo | festa | gospel | rock | lofi: ordem das cenas da timeline automática */
  tema?: string;
  dados?: DadosDaMusica;
  /** roteiro completo do clipe; sem ela, sai do lyric.json */
  timeline?: VoxelTimeline;
  /** skins da timeline automática (caminhos dentro de public/) */
  character1Skin?: string;
  character2Skin?: string;
};

const buscarJson = async <T,>(caminho: string): Promise<T | null> => {
  try {
    const r = await fetch(staticFile(caminho));
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
};

export const calcularVoxelLyric: CalculateMetadataFunction<VoxelLyricProps> = async ({ props }) => {
  const lido = await buscarJson<DadosDaMusica>(`projects/${props.pasta}/lyric.json`);
  const dados = lido ?? DADOS_VAZIOS;
  const bruta = props.timeline ?? (await buscarJson<VoxelTimeline>(`projects/${props.pasta}/timeline.json`));
  const timeline = bruta ? normalizeTimeline(bruta) : undefined;
  // sem lyric.json, quem manda na duração é a timeline
  const quadros = lido || !timeline ? Math.ceil(dados.duracao * VOXEL_LYRIC_FPS) : timelineEndFrame(timeline);
  return {
    durationInFrames: Math.max(30, quadros),
    fps: VOXEL_LYRIC_FPS,
    props: { ...props, dados, timeline },
  };
};

/* ───────────────────────── Direção de cada quadro ───────────────────────── */

type Quadro = {
  scene: VoxelScene;
  staging: CoupleStaging;
  shot: CameraShot;
  /** 0 a 1: escurece na troca de cenário */
  corte: number;
};

/** Marca casal e câmera do quadro. Cenas seguidas no mesmo cenário emendam com spring(), sem corte. */
function dirigir(timeline: VoxelTimeline, frame: number, fps: number, aspecto: number, bpm: number, pulso: number): Quadro {
  const { scene, index } = sceneAt(timeline, frame);
  const local = Math.max(0, frame - scene.startFrame);
  const anterior = index > 0 ? timeline.scenes[index - 1] : null;
  const proxima = timeline.scenes[index + 1] ?? null;
  const mesmoLugar = (a: VoxelScene | null) =>
    Boolean(a) && a!.environmentPreset === scene.environmentPreset && (a!.room ?? 2) === (scene.room ?? 2);

  const ancoras = anchorsFor(scene.environmentPreset, scene.room);
  const dicas = cameraHintsFor(scene.environmentPreset, scene.room);
  const tomada = (s: VoxelScene, quadroLocal: number, foco: CoupleStaging["focus"]) =>
    cameraFor(s.cameraPreset, { frame: quadroLocal, fps, durationInFrames: s.durationInFrames, focus: foco, aspect: aspecto, beat: pulso, hints: dicas });

  let staging = stageCouple(scene.pose, ancoras, { t: local / fps, fps, bpm, beat: pulso });
  let shot = tomada(scene, local, staging.focus);
  let corte = 0;

  if (anterior && mesmoLugar(anterior)) {
    const antes = anterior.durationInFrames + local;
    const de = stageCouple(anterior.pose, ancoras, { t: antes / fps, fps, bpm, beat: pulso });
    staging = blendStaging(de, staging, spring({ frame: local, fps, config: { damping: 16, stiffness: 70 } }));
    const k = spring({ frame: local, fps, config: { damping: 200 }, durationInFrames: 36 });
    shot = blendShots(tomada(anterior, antes, de.focus), tomada(scene, local, staging.focus), k);
  } else if (anterior) {
    corte = 1 - local / 6;
  }
  if (proxima && !(proxima.environmentPreset === scene.environmentPreset && (proxima.room ?? 2) === (scene.room ?? 2))) {
    corte = Math.max(corte, 1 - (proxima.startFrame - frame) / 5);
  }
  return { scene, staging, shot, corte: limitar(corte) };
}

const Mundo: React.FC<{ quadro: Quadro; frame: number; fps: number; aspecto: number; pulso: number }> = ({
  quadro,
  frame,
  fps,
  aspecto,
  pulso,
}) => {
  const { scene, staging, shot } = quadro;
  const preset = scene.environmentPreset;
  const retrato = aspecto < 1;
  const visao = shotFrame(shot, aspecto);
  const verso = lyricAt(scene.lyrics3D, frame, scene.startFrame + scene.durationInFrames);
  // o verso fica no alto do quadro, de frente para a câmera e bem à frente do casal
  // (a meio caminho da câmera), para não entrar em árvore, teto ou parede
  const perto = 0.55;
  const dist = Math.hypot(shot.target[0] - shot.position[0], shot.target[1] - shot.position[1], shot.target[2] - shot.position[2]) * perto;
  const alturaVisivel = visao.altura * perto;
  const subir = alturaVisivel * (0.5 - (retrato ? 0.15 : 0.07));
  const posicao: [number, number, number] = [
    shot.position[0] + visao.frente.x * dist + visao.cima.x * subir,
    shot.position[1] + visao.frente.y * dist + visao.cima.y * subir,
    shot.position[2] + visao.frente.z * dist + visao.cima.z * subir,
  ];
  const coracao = scene.cameraPreset === "top_down_heart" ? heartScaleFor(preset) : 0;
  return (
    <>
      <VoxelCamera shot={shot} exposure={exposureFor(preset)} />
      <VoxelEnvironment preset={preset} time={frame / fps} beat={pulso} focus={staging.focus} />
      {coracao > 0 ? <HeartRing center={anchorsFor(preset, scene.room).stage} scale={coracao} /> : null}
      <VoxelCouple staging={staging} character1Skin={scene.character1Skin} character2Skin={scene.character2Skin} />
      {verso ? (
        <VoxelTypography
          key={`${verso.lyric.startFrame}-${verso.lyric.text}`}
          lyric={verso.lyric}
          endFrame={verso.endFrame}
          frame={frame}
          fps={fps}
          position={posicao}
          quaternion={visao.quaternion}
          maxWidth={visao.largura * perto * 0.84}
          maxHeight={alturaVisivel * (retrato ? 0.2 : 0.25)}
          charsPerRow={retrato ? 10 : 18}
          maxCell={0.3 * perto}
          beat={pulso}
          textures={lyricTexturesFor(preset)}
        />
      ) : null}
    </>
  );
};

/* ───────────────────────── Camadas 2D ───────────────────────── */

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

const pulsoDaBatida = (bpm: number, batida0: number, t: number) => {
  if (!bpm || bpm <= 0) return 0;
  const periodo = 60 / bpm;
  const fase = (((t - batida0) % periodo) + periodo) % periodo;
  return Math.exp((-fase / periodo) * 5);
};

export const VoxelLyric: React.FC<VoxelLyricProps> = ({
  pasta,
  tema: temaPedido,
  dados: dadosProp,
  timeline: timelineProp,
  character1Skin,
  character2Skin,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const dados = dadosProp ?? DADOS_VAZIOS;
  const tema: Tema = temaPorNome(temaPedido ?? dados.tema);
  const timeline = useMemo(
    () =>
      timelineProp
        ? normalizeTimeline(timelineProp)
        : timelineFromLyrics(dados, tema, fps, [character1Skin ?? DEFAULT_SKINS[0], character2Skin ?? DEFAULT_SKINS[1]]),
    [timelineProp, dados, tema, fps, character1Skin, character2Skin],
  );
  const texturas = useMemo(() => [...ENVIRONMENT_ASSETS, ...timelineAssets(timeline)], [timeline]);
  const prontas = useVoxelAssets(texturas);

  const t = frame / fps;
  const aspecto = width / height;
  const bpm = timeline.bpm ?? dados.bpm;
  const pulso = pulsoDaBatida(bpm, timeline.beatOffset ?? dados.batida0, t);
  const quadro = dirigir(timeline, frame, fps, aspecto, bpm, pulso);
  const apagar = Math.max(quadro.corte, limitar((frame - (durationInFrames - fps)) / (fps * 0.9)));

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {prontas ? (
        <ThreeCanvas
          width={width}
          height={height}
          shadows="soft"
          camera={{ position: [0, 2, 10], fov: 40 }}
          style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
          gl={{ antialias: true }}
        >
          <Mundo quadro={quadro} frame={frame} fps={fps} aspecto={aspecto} pulso={pulso} />
        </ThreeCanvas>
      ) : null}
      <Abertura dados={dados} t={t} tema={tema} />
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.34) 100%)",
          pointerEvents: "none",
        }}
      />
      {apagar > 0 ? <AbsoluteFill style={{ background: "#000000", opacity: apagar }} /> : null}
      {dados.audio ? <Audio src={staticFile(`projects/${pasta}/${dados.audio}`)} /> : null}
    </AbsoluteFill>
  );
};
