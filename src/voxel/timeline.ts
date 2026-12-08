import { skin, bloco } from "./assets";
import { Cena, DadosDaMusica, planejarCenas } from "./lyricData";
import type { Tema } from "./themes";
import { CAMERA_PRESETS, CameraPreset } from "./VoxelCamera";
import { POSES, PoseName } from "./VoxelCharacter";
import { ENVIRONMENT_PRESETS, EnvironmentPreset } from "./VoxelEnvironment";
import { DEFAULT_LYRIC_TEXTURES, Lyric3D, lyricAssets } from "./VoxelTypography";

/**
 * Controle central do clipe voxel: uma lista de cenas, cada uma dizendo o
 * cenário, as skins, a pose, a câmera e os versos em blocos daquele trecho da
 * música. Chega por props (`timeline`), por `public/projects/<pasta>/timeline.json`
 * ou é montada sozinha a partir do `lyric.json`.
 */
export type VoxelScene = {
  /** quadro do vídeo em que a cena começa */
  startFrame: number;
  durationInFrames: number;
  environmentPreset: EnvironmentPreset;
  /** caminho da skin dentro de public/, ex.: voxel-assets/entity/player/wide/steve.png */
  character1Skin: string;
  character2Skin: string;
  pose: PoseName;
  cameraPreset: CameraPreset;
  /** versos em blocos 3D (quadros absolutos do vídeo) */
  lyrics3D?: Lyric3D[];
  /** só na maquete (`diorama_rooms`): cômodo do casal, 0 = térreo, 2 = último andar */
  room?: number;
};

export type VoxelTimeline = {
  scenes: VoxelScene[];
  /** batidas por minuto e segundo da primeira batida (quando não há lyric.json) */
  bpm?: number;
  beatOffset?: number;
};

export const DEFAULT_SKINS: [string, string] = [skin("wide", "steve"), skin("slim", "alex")];

type Receita = Pick<VoxelScene, "environmentPreset" | "pose" | "cameraPreset" | "room">;

/** Cenas do roteiro dos temas (`src/voxel/themes.ts`) e do `"cena"` do lyric.json. */
const RECEITAS: Record<string, Receita> = {
  horizonte: { environmentPreset: "sunset_lake", pose: "sitting_swing", cameraPreset: "orbit" },
  passeio: { environmentPreset: "cherry_island", pose: "walking_holding_hands", cameraPreset: "orbit" },
  blocos: { environmentPreset: "aquarium_underwater", pose: "jumping", cameraPreset: "close_up" },
  alto: { environmentPreset: "snow_aurora", pose: "lying_heart", cameraPreset: "top_down_heart" },
  ilha: { environmentPreset: "diorama_rooms", pose: "looking_at_each_other", cameraPreset: "vertical_pan", room: 2 },
  final: { environmentPreset: "snow_aurora", pose: "jumping", cameraPreset: "orbit" },
  // o nome de um cenário também vale como cena
  sunset_lake: { environmentPreset: "sunset_lake", pose: "looking_at_each_other", cameraPreset: "close_up" },
  snow_aurora: { environmentPreset: "snow_aurora", pose: "sitting_swing", cameraPreset: "orbit" },
  cherry_island: { environmentPreset: "cherry_island", pose: "sitting_swing", cameraPreset: "orbit" },
  aquarium_underwater: { environmentPreset: "aquarium_underwater", pose: "walking_holding_hands", cameraPreset: "orbit" },
  diorama_rooms: { environmentPreset: "diorama_rooms", pose: "sitting_swing", cameraPreset: "vertical_pan", room: 1 },
  golden_lake: { environmentPreset: "golden_lake", pose: "sitting_swing", cameraPreset: "orbit" },
  stone_ruins: { environmentPreset: "stone_ruins", pose: "looking_at_each_other", cameraPreset: "close_up" },
  rain_forest: { environmentPreset: "rain_forest", pose: "walking_holding_hands", cameraPreset: "orbit" },
  misty_hill: { environmentPreset: "misty_hill", pose: "idle", cameraPreset: "orbit" },
};

/** Blocos das letras que combinam com cada cenário. */
const TEXTURAS_DO_CENARIO: Partial<Record<EnvironmentPreset, string[]>> = {
  sunset_lake: [bloco("white_wool"), bloco("yellow_wool"), bloco("oak_planks"), bloco("pink_wool")],
  snow_aurora: [bloco("white_wool"), bloco("light_blue_wool"), bloco("yellow_wool"), bloco("prismarine")],
  cherry_island: [bloco("white_wool"), bloco("pink_wool"), bloco("yellow_wool"), bloco("light_blue_wool")],
  aquarium_underwater: [bloco("white_wool"), bloco("prismarine"), bloco("yellow_wool"), bloco("light_blue_wool")],
  diorama_rooms: [bloco("oak_planks"), bloco("pink_wool"), bloco("light_blue_wool"), bloco("yellow_wool")],
  golden_lake: [bloco("red_concrete"), bloco("moss_block"), bloco("yellow_wool"), bloco("white_wool")],
  stone_ruins: [bloco("gold_block"), bloco("polished_blackstone"), bloco("white_wool"), bloco("yellow_wool")],
  rain_forest: [bloco("prismarine"), bloco("sea_lantern"), bloco("white_wool"), bloco("light_blue_wool")],
  misty_hill: [bloco("cherry_leaves"), bloco("oak_planks"), bloco("white_wool"), bloco("yellow_wool")],
};

export const lyricTexturesFor = (preset: EnvironmentPreset) => TEXTURAS_DO_CENARIO[preset] ?? TEXTURAS_DO_CENARIO.sunset_lake!;

function versosDaCena(cena: Cena, fps: number, fimDaCena: number): Lyric3D[] {
  return cena.linhas.map((linha, i) => {
    const proxima = cena.linhas[i + 1];
    const fim = proxima ? proxima.s - 0.12 : Math.min(fimDaCena - 0.1, linha.e + 1.6);
    return {
      text: linha.palavras.map((p) => p.t).join(" "),
      startFrame: Math.round(linha.s * fps),
      endFrame: Math.max(Math.round(linha.e * fps), Math.round(fim * fps)),
      wordFrames: linha.palavras.map((p) => Math.round(p.s * fps)),
    };
  });
}

/** Monta a timeline sozinha: agrupa os versos em cenas e segue o roteiro do tema. */
export function timelineFromLyrics(dados: DadosDaMusica, tema: Tema, fps: number, skins: [string, string] = DEFAULT_SKINS): VoxelTimeline {
  const cenas = planejarCenas(dados, tema);
  return {
    bpm: dados.bpm,
    beatOffset: dados.batida0,
    scenes: cenas.map((cena) => {
      const receita = RECEITAS[cena.tipo] ?? RECEITAS.horizonte;
      const startFrame = Math.round(cena.inicio * fps);
      return {
        ...receita,
        startFrame,
        durationInFrames: Math.max(1, Math.round(cena.fim * fps) - startFrame),
        character1Skin: skins[0],
        character2Skin: skins[1],
        lyrics3D: versosDaCena(cena, fps, cena.fim),
      };
    }),
  };
}

const umDe = <T extends string>(valor: unknown, lista: T[], campo: string, i: number): T => {
  if (typeof valor === "string" && (lista as string[]).includes(valor)) return valor as T;
  throw new Error(`timeline.scenes[${i}].${campo} = ${JSON.stringify(valor)} não existe. Opções: ${lista.join(", ")}`);
};

/** Confere a timeline que veio de fora (JSON/props), preenche o que falta e ordena. */
export function normalizeTimeline(bruta: VoxelTimeline): VoxelTimeline {
  if (!bruta || !Array.isArray(bruta.scenes) || bruta.scenes.length === 0) {
    throw new Error("timeline.scenes precisa ter pelo menos uma cena");
  }
  const scenes = bruta.scenes
    .map((s, i): VoxelScene => {
      if (!Number.isFinite(s.startFrame) || !Number.isFinite(s.durationInFrames) || s.durationInFrames <= 0) {
        throw new Error(`timeline.scenes[${i}] precisa de startFrame e durationInFrames (em quadros)`);
      }
      return {
        ...s,
        environmentPreset: umDe(s.environmentPreset, ENVIRONMENT_PRESETS, "environmentPreset", i),
        pose: umDe(s.pose ?? "idle", POSES, "pose", i),
        cameraPreset: umDe(s.cameraPreset ?? "orbit", CAMERA_PRESETS, "cameraPreset", i),
        character1Skin: s.character1Skin || DEFAULT_SKINS[0],
        character2Skin: s.character2Skin || DEFAULT_SKINS[1],
      };
    })
    .sort((a, b) => a.startFrame - b.startFrame);
  return { ...bruta, scenes };
}

/** A cena do quadro: a última que já começou. */
export function sceneAt(timeline: VoxelTimeline, frame: number): { scene: VoxelScene; index: number } {
  let index = 0;
  timeline.scenes.forEach((s, i) => {
    if (frame >= s.startFrame) index = i;
  });
  return { scene: timeline.scenes[index], index };
}

export const timelineEndFrame = (timeline: VoxelTimeline) =>
  timeline.scenes.reduce((fim, s) => Math.max(fim, s.startFrame + s.durationInFrames), 0);

/** Texturas que a timeline pede além das dos cenários (skins e blocos das letras). */
export function timelineAssets(timeline: VoxelTimeline): string[] {
  return [
    ...new Set(
      timeline.scenes.flatMap((s) => [
        s.character1Skin,
        s.character2Skin,
        ...lyricTexturesFor(s.environmentPreset),
        ...lyricAssets(s.lyrics3D, DEFAULT_LYRIC_TEXTURES),
      ]),
    ),
  ];
}
