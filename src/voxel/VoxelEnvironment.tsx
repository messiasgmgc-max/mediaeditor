import React, { useMemo } from "react";
import * as THREE from "three";
import { Camada, bloco, particula, tintaDe, voxelComposite, voxelFrames, voxelTexture } from "./assets";
import { dentroDoCoracao, sorteio } from "./geometry";
import { BEVEL, BEVEL_SEGMENTS, arredondar } from "./rounded";
import type { StageAnchors, V3 } from "./VoxelCharacter";

/**
 * Cenários e clima do clipe voxel. Cada preset monta blocos (instanciados),
 * plantas, céu, água, luzes, névoa e partículas. Tudo é função pura do tempo.
 *
 * Unidade = 1 bloco. A "camada 0" é o chão: o topo dela fica em y = 0.
 */

export type EnvironmentPreset =
  | "sunset_lake"
  | "snow_aurora"
  | "cherry_island"
  | "aquarium_underwater"
  | "diorama_rooms"
  | "golden_lake"
  | "stone_ruins"
  | "rain_forest"
  | "misty_hill"
  // FolkBalladClip v2: um cenário por verso
  | "mountain_cliff"
  | "ivy_wall"
  | "golden_hall"
  | "quartz_corridor"
  | "snow_city"
  | "rain_lake"
  | "fury_ruins"
  | "rubble_field"
  | "forest_edge"
  | "canopy"
  | "forest_floor"
  | "misty_forest"
  | "clearing_gold"
  | "clearing_shock"
  | "clearing_cold"
  | "clearing_dawn";

export const ENVIRONMENT_PRESETS: EnvironmentPreset[] = [
  "sunset_lake",
  "snow_aurora",
  "cherry_island",
  "aquarium_underwater",
  "diorama_rooms",
  "golden_lake",
  "stone_ruins",
  "rain_forest",
  "misty_hill",
  "mountain_cliff",
  "ivy_wall",
  "golden_hall",
  "quartz_corridor",
  "snow_city",
  "rain_lake",
  "fury_ruins",
  "rubble_field",
  "forest_edge",
  "canopy",
  "forest_floor",
  "misty_forest",
  "clearing_gold",
  "clearing_shock",
  "clearing_cold",
  "clearing_dawn",
];

/* ───────────────────────── Blocos ───────────────────────── */

type DefBloco = {
  all?: string;
  top?: string;
  side?: string;
  bottom?: string;
  /** face +Z (frente de fornalha, bancada...) */
  front?: string;
  /** lado feito de camadas (terra + franja de grama pintada) */
  sideMix?: Camada[];
  /** recorte por alfa (folhas, vidro) */
  cutout?: boolean;
  /** brilho próprio (lanterna do mar, pedra luminosa) */
  glow?: number;
  /** altura do bloco (camada de neve, tapete) */
  height?: number;
  tint?: string;
  /** tinta só do topo (grama de outro bioma) */
  topTint?: string;
  /** sem chanfro (blocos de fundo, longe da câmera: economiza triângulos) */
  liso?: boolean;
};

const GRAMA = tintaDe(bloco("grass_block_top"));
/** grama de floresta fria e úmida */
const GRAMA_ESCURA = "#5b8a3e";

const BLOCOS: Record<string, DefBloco> = {
  grass: {
    top: bloco("grass_block_top"),
    bottom: bloco("dirt"),
    sideMix: [{ caminho: bloco("grass_block_side") }, { caminho: bloco("grass_block_side_overlay"), tinta: GRAMA }],
  },
  dirt: { all: bloco("dirt") },
  stone: { all: bloco("stone") },
  cobblestone: { all: bloco("cobblestone") },
  sand: { all: bloco("sand") },
  gravel: { all: bloco("gravel") },
  snow: { all: bloco("snow") },
  snow_layer: { all: bloco("snow"), height: 0.125 },
  oak_log: { side: bloco("oak_log"), top: bloco("oak_log_top") },
  oak_leaves: { all: bloco("oak_leaves"), cutout: true },
  oak_planks: { all: bloco("oak_planks") },
  spruce_log: { side: bloco("spruce_log"), top: bloco("spruce_log_top") },
  spruce_leaves: { all: bloco("spruce_leaves"), cutout: true },
  spruce_planks: { all: bloco("spruce_planks") },
  cherry_log: { side: bloco("cherry_log"), top: bloco("cherry_log_top") },
  cherry_leaves: { all: bloco("cherry_leaves"), cutout: true },
  cherry_planks: { all: bloco("cherry_planks") },
  prismarine: { all: bloco("prismarine") },
  prismarine_bricks: { all: bloco("prismarine_bricks") },
  dark_prismarine: { all: bloco("dark_prismarine") },
  sea_lantern: { all: bloco("sea_lantern"), glow: 1.1 },
  glowstone: { all: bloco("glowstone"), glow: 0.9 },
  tube_coral: { all: bloco("tube_coral_block") },
  fire_coral: { all: bloco("fire_coral_block") },
  horn_coral: { all: bloco("horn_coral_block") },
  brain_coral: { all: bloco("brain_coral_block") },
  bubble_coral: { all: bloco("bubble_coral_block") },
  stone_bricks: { all: bloco("stone_bricks") },
  bricks: { all: bloco("bricks") },
  white_concrete: { all: bloco("white_concrete") },
  glass: { all: bloco("glass"), cutout: true },
  bookshelf: { side: bloco("bookshelf"), top: bloco("oak_planks") },
  furnace: { side: bloco("furnace_side"), top: bloco("furnace_top"), front: bloco("furnace_front_on") },
  crafting_table: { side: bloco("crafting_table_side"), top: bloco("crafting_table_top"), front: bloco("crafting_table_front"), bottom: bloco("oak_planks") },
  barrel: { side: bloco("barrel_side"), top: bloco("barrel_top") },
  jukebox: { side: bloco("jukebox_side"), top: bloco("jukebox_top") },
  red_wool: { all: bloco("red_wool") },
  pink_wool: { all: bloco("pink_wool") },
  white_wool: { all: bloco("white_wool") },
  bed_red: { all: bloco("red_wool"), height: 0.56 },
  bed_white: { all: bloco("white_wool"), height: 0.56 },
  carpet_red: { all: bloco("red_wool"), height: 0.0625 },
  carpet_pink: { all: bloco("pink_wool"), height: 0.0625 },
  campfire: { side: bloco("campfire_log_lit"), top: bloco("campfire_log_lit"), height: 0.44, glow: 0.5 },
  cloud: { all: bloco("white_concrete"), height: 0.5, glow: 0.35 },
  grass_dark: {
    top: bloco("grass_block_top"),
    topTint: GRAMA_ESCURA,
    bottom: bloco("dirt"),
    sideMix: [{ caminho: bloco("grass_block_side") }, { caminho: bloco("grass_block_side_overlay"), tinta: GRAMA_ESCURA }],
  },
  podzol: { top: bloco("podzol_top"), side: bloco("podzol_side"), bottom: bloco("dirt") },
  coarse_dirt: { all: bloco("coarse_dirt") },
  mossy_cobblestone: { all: bloco("mossy_cobblestone") },
  mossy_stone_bricks: { all: bloco("mossy_stone_bricks") },
  cracked_stone_bricks: { all: bloco("cracked_stone_bricks") },
  chiseled_stone_bricks: { all: bloco("chiseled_stone_bricks") },
  iron_bars: { all: bloco("iron_bars"), cutout: true },
  quartz_pillar: { side: bloco("quartz_pillar_side"), top: bloco("quartz_pillar_top") },
  quartz_block: { side: bloco("quartz_block_side"), top: bloco("quartz_block_top"), bottom: bloco("quartz_block_bottom") },
  red_concrete: { all: bloco("red_concrete") },
  snow_grass: { top: bloco("snow"), side: bloco("grass_block_snow"), bottom: bloco("dirt") },
  dark_oak_log: { side: bloco("dark_oak_log"), top: bloco("dark_oak_log_top") },
  dark_oak_planks: { all: bloco("dark_oak_planks") },
  andesite: { all: bloco("andesite") },
  tuff: { all: bloco("tuff") },
  moss_block: { all: bloco("moss_block") },
  polished_blackstone: { all: bloco("polished_blackstone") },
  stone_far: { all: bloco("stone"), liso: true },
  andesite_far: { all: bloco("andesite"), liso: true },
  grass_far: {
    top: bloco("grass_block_top"),
    bottom: bloco("dirt"),
    sideMix: [{ caminho: bloco("grass_block_side") }, { caminho: bloco("grass_block_side_overlay"), tinta: GRAMA }],
    liso: true,
  },
};

/** Plantas em "X" (duas placas cruzadas) e placas deitadas no chão. */
const PLANTAS = {
  cross: [
    "short_grass", "poppy", "dandelion", "oxeye_daisy", "cornflower", "azure_bluet", "allium", "pink_tulip",
    "tube_coral", "brain_coral", "bubble_coral", "kelp_plant", "kelp", "seagrass", "fern", "dead_bush", "torch",
  ],
  flat: ["pink_petals", "lily_pad"],
  /** placas coladas na face de um bloco (trepadeira no muro) */
  parede: ["vine"],
};

/** Plantas com luz própria (a tocha). */
const PLANTAS_QUE_BRILHAM: Record<string, number> = { torch: 1.8 };

const PARTICULAS = [
  "cherry_0", "cherry_4", "cherry_8", "bubble", "firefly", "flame", "generic_0", "heart",
  "glow", "leaf_0", "leaf_4", "leaf_8",
];

const CEU_ASTROS = {
  sun: "voxel-assets/environment/celestial/sun.png",
  moon: "voxel-assets/environment/celestial/moon/full_moon.png",
};

/** Todas as texturas que os cenários usam (para pré-carregar com useVoxelAssets). */
export const ENVIRONMENT_ASSETS: string[] = [
  ...new Set([
    ...Object.values(BLOCOS).flatMap((d) => [d.all, d.top, d.side, d.bottom, d.front, ...(d.sideMix ?? []).map((c) => c.caminho)]),
    ...PLANTAS.cross.map(bloco),
    ...PLANTAS.flat.map(bloco),
    ...PLANTAS.parede.map(bloco),
    ...PARTICULAS.map(particula),
    bloco("water_still"),
    bloco("campfire_fire"),
    CEU_ASTROS.sun,
    CEU_ASTROS.moon,
  ]),
].filter((c): c is string => Boolean(c));

const caixas = new Map<string, THREE.BufferGeometry>();
/**
 * Cubo do bloco com a base na origem. Blocos cheios ganham micro-chanfro (bevel 0.035,
 * 3 segmentos) que pega brilho nas arestas; recortados (folhas, grades, vidro) e os de
 * fundo (`liso`) continuam caixas simples.
 */
function caixaDeAltura(h: number, chanfro: boolean): THREE.BufferGeometry {
  const k = `${h}|${chanfro ? 1 : 0}`;
  let g = caixas.get(k);
  if (!g) {
    const caixa = new THREE.BoxGeometry(1, h, 1);
    g = chanfro ? arredondar(caixa, BEVEL, BEVEL_SEGMENTS) : caixa;
    g.translate(0, h / 2, 0); // a base do bloco fica na origem
    caixas.set(k, g);
  }
  return g;
}

/** Vento nas copas: deslocamento no vertex shader das folhas (mesmo uniform para todas). */
const VENTO = { uTempoV: { value: 0 }, uVento: { value: 0 } };
function balancarComOVento(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTempoV = VENTO.uTempoV;
    shader.uniforms.uVento = VENTO.uVento;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTempoV;\nuniform float uVento;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
#ifdef USE_INSTANCING
  vec3 baseV = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
#else
  vec3 baseV = vec3(0.0);
#endif
  float faseV = baseV.x * 0.37 + baseV.z * 0.29 + baseV.y * 0.53;
  float altoV = clamp(baseV.y * 0.1, 0.0, 1.2);
  transformed.x += (sin(uTempoV * 1.7 + faseV) * 0.07 + sin(uTempoV * 3.3 + faseV * 1.7) * 0.025) * uVento * (0.35 + altoV);
  transformed.z += cos(uTempoV * 1.3 + faseV * 1.3) * 0.05 * uVento * (0.35 + altoV);
  transformed.y += sin(uTempoV * 2.1 + faseV) * 0.015 * uVento;`,
      );
  };
  m.customProgramCacheKey = () => "folhas-ao-vento";
}

const matsDeBloco = new Map<string, THREE.MeshStandardMaterial[]>();
function materiaisDoBloco(nome: string, quadro: number): THREE.MeshStandardMaterial[] {
  const def = BLOCOS[nome];
  const lado = def.side ?? def.all ?? def.sideMix![0].caminho;
  const q = quadro % voxelFrames(lado);
  const chave = `${nome}#${q}`;
  const prontos = matsDeBloco.get(chave);
  if (prontos) return prontos;
  const feito = new Map<string, THREE.MeshStandardMaterial>();
  const mat = (caminho: string | undefined, mix?: Camada[], tinta?: string) => {
    const id = mix ? `mix:${nome}` : `${caminho!}#${tinta ?? ""}`;
    let m = feito.get(id);
    if (!m) {
      const map = mix ? voxelComposite(`lado:${nome}`, mix) : voxelTexture(caminho!, q);
      m = new THREE.MeshStandardMaterial({
        map,
        color: tinta ?? def.tint ?? (mix ? "#ffffff" : tintaDe(caminho!)),
        roughness: 0.94,
        metalness: 0,
        alphaTest: def.cutout ? 0.5 : 0,
        side: def.cutout ? THREE.DoubleSide : THREE.FrontSide,
      });
      if (def.glow) {
        m.emissive = new THREE.Color("#ffffff");
        m.emissiveMap = map;
        m.emissiveIntensity = def.glow;
      }
      if (def.cutout && nome.endsWith("leaves")) balancarComOVento(m);
      feito.set(id, m);
    }
    return m;
  };
  const s = mat(lado, def.sideMix);
  const mats = [
    s,
    s,
    mat(def.top ?? def.all ?? lado, undefined, def.topTint),
    mat(def.bottom ?? def.top ?? def.all ?? lado),
    def.front ? mat(def.front) : s,
    s,
  ];
  matsDeBloco.set(chave, mats);
  return mats;
}

function instanciar(geo: THREE.BufferGeometry, posicoes: V3[], sombra: boolean): THREE.InstancedMesh {
  const malha = new THREE.InstancedMesh(geo, undefined, posicoes.length);
  const m = new THREE.Matrix4();
  posicoes.forEach((p, i) => {
    m.makeTranslation(p[0], p[1], p[2]);
    malha.setMatrixAt(i, m);
  });
  malha.instanceMatrix.needsUpdate = true;
  malha.frustumCulled = false;
  malha.castShadow = sombra;
  malha.receiveShadow = true;
  return malha;
}

const CampoDeBlocos: React.FC<{ nome: string; posicoes: V3[]; quadro: number; brilho: number }> = ({ nome, posicoes, quadro, brilho }) => {
  const def = BLOCOS[nome];
  const malha = useMemo(
    () => instanciar(caixaDeAltura(def.height ?? 1, !def.cutout && !def.liso), posicoes, nome !== "cloud"),
    [def.height, def.cutout, def.liso, nome, posicoes],
  );
  const mats = materiaisDoBloco(nome, quadro);
  if (def.glow) mats.forEach((m) => (m.emissiveIntensity = def.glow! * brilho));
  malha.material = mats;
  return <primitive object={malha} />;
};

/* ───────────────────────── Plantas ───────────────────────── */

const geoCruz = (() => {
  const g = new THREE.BufferGeometry();
  const a = 0.5 * Math.SQRT1_2 * 1.25;
  const quad = (x: number, z: number) => [-x, 0, -z, x, 0, z, x, 1, z, -x, 1, -z];
  g.setAttribute("position", new THREE.Float32BufferAttribute([...quad(a, a), ...quad(a, -a)], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2));
  // normal para cima: a planta recebe a mesma luz do chão, sem lado escuro
  g.setAttribute("normal", new THREE.Float32BufferAttribute(Array.from({ length: 8 }, () => [0, 1, 0]).flat(), 3));
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  return g;
})();

const geoChao = (() => {
  const g = new THREE.PlaneGeometry(1, 1);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0.02, 0);
  return g;
})();

/** Placa vertical colada na face de um bloco (0..1 de altura a partir da base do bloco). */
const geoParede: Record<string, THREE.BufferGeometry> = (() => {
  const feita = (giro: number) => {
    const g = new THREE.PlaneGeometry(1, 1);
    g.translate(0, 0.5, 0.515);
    g.rotateY(giro);
    return g;
  };
  return { "parede+z": feita(0), "parede-z": feita(Math.PI), "parede+x": feita(Math.PI / 2), "parede-x": feita(-Math.PI / 2) };
})();

const matsDePlanta = new Map<string, THREE.MeshStandardMaterial>();
function materialDaPlanta(nome: string, quadro: number): THREE.MeshStandardMaterial {
  const caminho = bloco(nome);
  const q = quadro % voxelFrames(caminho);
  const chave = `${nome}#${q}`;
  let m = matsDePlanta.get(chave);
  if (!m) {
    const map = voxelTexture(caminho, q);
    m = new THREE.MeshStandardMaterial({
      map,
      color: tintaDe(caminho),
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      roughness: 1,
    });
    const brilho = PLANTAS_QUE_BRILHAM[nome];
    if (brilho) {
      m.emissive = new THREE.Color("#ffffff");
      m.emissiveMap = map;
      m.emissiveIntensity = brilho;
    }
    matsDePlanta.set(chave, m);
  }
  return m;
}

const CampoDePlantas: React.FC<{ chave: string; posicoes: V3[]; quadro: number }> = ({ chave, posicoes, quadro }) => {
  const [tipo, nome] = chave.split(":");
  const malha = useMemo(() => {
    const m = instanciar(tipo === "flat" ? geoChao : geoParede[tipo] ?? geoCruz, posicoes, false);
    return m;
  }, [tipo, posicoes]);
  malha.material = materialDaPlanta(nome, quadro);
  return <primitive object={malha} />;
};

/* ───────────────────────── Construção dos mundos ───────────────────────── */

const acaso = (x: number, z: number, s: number) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(s | 0, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

class Mundo {
  blocos = new Map<string, V3[]>();
  plantas = new Map<string, V3[]>();
  private cheio = new Map<string, string>();

  /** Bloco na camada `l` (a camada 0 tem o topo em y = 0). O primeiro a chegar fica. */
  por(nome: string, x: number, l: number, z: number, y?: number) {
    const k = `${x},${l},${z}`;
    if (this.cheio.has(k)) return;
    this.cheio.set(k, nome);
    const lista = this.blocos.get(nome) ?? [];
    lista.push([x, y ?? l - 1, z]);
    this.blocos.set(nome, lista);
  }

  tem(x: number, l: number, z: number) {
    return this.cheio.has(`${x},${l},${z}`);
  }

  encher(nome: string, x0: number, l0: number, z0: number, x1: number, l1: number, z1: number) {
    for (let x = x0; x <= x1; x++) for (let l = l0; l <= l1; l++) for (let z = z0; z <= z1; z++) this.por(nome, x, l, z);
  }

  /** Planta em cima da camada `l`. */
  planta(tipo: "cross" | "flat" | "parede+z" | "parede-z" | "parede+x" | "parede-x", nome: string, x: number, l: number, z: number) {
    const k = `${tipo}:${nome}`;
    const lista = this.plantas.get(k) ?? [];
    lista.push([x, l, z]);
    this.plantas.set(k, lista);
  }

  carvalho(x: number, l: number, z: number, h: number, s: number) {
    for (let i = 1; i <= h; i++) this.por("oak_log", x, l + i, z);
    for (let dy = -1; dy <= 2; dy++) {
      const r = dy <= 0 ? 2 : 1;
      for (let dx = -r; dx <= r; dx++)
        for (let dz = -r; dz <= r; dz++) {
          const canto = Math.abs(dx) === r && Math.abs(dz) === r;
          if (canto && (dy > 0 || acaso(x + dx, z + dz, s + dy) < 0.6)) continue;
          this.por("oak_leaves", x + dx, l + h + dy, z + dz);
        }
    }
  }

  /** Carvalho grande e solitário: copa larga e achatada, com dois galhos. */
  carvalhoGrande(x: number, l: number, z: number, h: number, s: number) {
    for (let i = 1; i <= h; i++) this.por("oak_log", x, l + i, z);
    this.por("oak_log", x + 1, l + h - 1, z);
    this.por("oak_log", x - 1, l + h, z + 1);
    for (let dy = -2; dy <= 2; dy++) {
      const raio = dy === 2 ? 2.1 : dy === -2 ? 2.6 : 3.6;
      const R = Math.ceil(raio);
      for (let dx = -R; dx <= R; dx++)
        for (let dz = -R; dz <= R; dz++) {
          const d = (dx * dx + dz * dz) / (raio * raio);
          if (d <= 0.9 + acaso(x + dx, z + dz, s + dy * 5) * 0.22) this.por("oak_leaves", x + dx, l + h + 1 + dy, z + dz);
        }
    }
  }

  pinheiro(x: number, l: number, z: number, h: number, neve = true) {
    for (let i = 1; i <= h; i++) this.por("spruce_log", x, l + i, z);
    const folhas: Array<[number, number, number]> = [[x, l + h + 1, z]];
    let r = 1;
    for (let cam = l + h; cam >= l + 3; cam--) {
      for (let dx = -r; dx <= r; dx++)
        for (let dz = -r; dz <= r; dz++) if (Math.abs(dx) + Math.abs(dz) <= r && (dx || dz)) folhas.push([x + dx, cam, z + dz]);
      r = r === 1 ? 2 : r === 2 && cam % 2 === 0 ? 3 : 1;
      if (cam - (l + 3) < 1 && r === 1) r = 2;
    }
    folhas.forEach(([fx, fl, fz]) => this.por("spruce_leaves", fx, fl, fz));
    if (!neve) return;
    // neve em cima de cada folha que está a céu aberto
    folhas.forEach(([fx, fl, fz]) => {
      if (!this.tem(fx, fl + 1, fz)) this.por("snow_layer", fx, fl + 1, fz);
    });
  }

  cerejeira(x: number, l: number, z: number, h: number, s: number, raio = 3.3) {
    for (let i = 1; i <= h; i++) this.por("cherry_log", x, l + i, z);
    const R = Math.ceil(raio);
    for (let dy = -1; dy <= 2; dy++)
      for (let dx = -R; dx <= R; dx++)
        for (let dz = -R; dz <= R; dz++) {
          const d = (dx / raio) ** 2 + (dz / raio) ** 2 + ((dy - 0.3) / 1.9) ** 2;
          if (d <= 0.82 + acaso(x + dx, z + dz, s + dy * 7) * 0.3) this.por("cherry_leaves", x + dx, l + h + 1 + dy, z + dz);
        }
  }

  /** Ilha flutuante: grama em cima, terra e pedra afinando para baixo. */
  ilha(cx: number, topo: number, cz: number, rx: number, rz: number, fundo: number, s: number, extra?: (dx: number, dz: number) => boolean | null) {
    const R = Math.ceil(Math.max(rx, rz)) + 1;
    for (let k = 0; k <= fundo; k++) {
      const f = 1 - Math.pow(k / (fundo + 0.6), 1.7);
      for (let dx = -R; dx <= R; dx++)
        for (let dz = -R; dz <= R; dz++) {
          const forca = k === 0 && extra ? extra(dx, dz) : null;
          if (forca === false) continue;
          const d = (dx / (rx * f)) ** 2 + (dz / (rz * f)) ** 2;
          if (forca || d <= 0.86 + acaso(cx + dx, cz + dz, s + k * 3) * 0.28) {
            this.por(k === 0 ? "grass" : k <= 2 ? "dirt" : "stone", cx + dx, topo - k, cz + dz);
          }
        }
    }
  }
}

type Fogueira = { posicao: V3 };
type Cena3D = {
  blocos: Array<[string, V3[]]>;
  plantas: Array<[string, V3[]]>;
  fogueira?: Fogueira;
  /** luzes pontuais quentes/frias do cenário (`tremula`: chama de tocha) */
  pontos: Array<{ posicao: V3; cor: string; forca: number; alcance: number; tremula?: boolean }>;
};

/** y do piso de cada cômodo da maquete. */
export const DIORAMA_FLOORS = [1, 6, 11];

/* ── Trilha da floresta (rain_forest): a corrida segue por ela ── */

/** Começo, rumo e lado (onde fica a câmera) da trilha; `s` = distância ao longo dela. */
export const TRILHA_FLORESTA = {
  origem: [-11, 0, -19] as V3,
  rumo: [0.5058, 0, 0.8627] as V3,
  lado: [0.8627, 0, -0.5058] as V3,
};
const ziguezague = (s: number) => Math.sin(s * 0.22) * 0.9;

/** Ponto da trilha a `s` blocos do começo (ela serpenteia um pouco). */
export function pontoDaTrilha(s: number): V3 {
  const { origem: o, rumo: r, lado: n } = TRILHA_FLORESTA;
  const w = ziguezague(s);
  return [o[0] + r[0] * s + n[0] * w, 0, o[2] + r[2] * s + n[2] * w];
}

/** Para onde a trilha aponta em `s` (giro em Y, 0 = +Z). */
export function rumoDaTrilha(s: number): number {
  const { rumo: r, lado: n } = TRILHA_FLORESTA;
  const dw = 0.22 * 0.9 * Math.cos(s * 0.22);
  return Math.atan2(r[0] + n[0] * dw, r[2] + n[2] * dw);
}

/** Distância ao longo da trilha (`s`) e de lado (`p`, positivo = lado da câmera). */
function naTrilha(x: number, z: number) {
  const { origem: o, rumo: r, lado: n } = TRILHA_FLORESTA;
  const dx = x - o[0];
  const dz = z - o[2];
  const s = dx * r[0] + dz * r[2];
  return { s, p: dx * n[0] + dz * n[2] - ziguezague(s) };
}

/* ── Colina nebulosa (misty_hill) ── */

/** Altura contínua do morro (topo plano de raio ~5,5 e encosta suave até o raio ~10,5). */
function alturaContinuaDoMorro(x: number, z: number) {
  const r = Math.hypot(x, z * 1.08);
  const k = Math.min(1, Math.max(0, (r - 2.5) / 9.5));
  return 4.4 * (1 - k * k * (3 - 2 * k));
}

/** Camada de grama do morro naquele bloco (o topo dela fica em y = camada). */
export const topoDoMorro = (x: number, z: number) => Math.round(alturaContinuaDoMorro(Math.round(x), Math.round(z)));

/** Altura do chão do morro num ponto qualquer (interpolada entre os degraus), para pisar nele. */
export function chaoDoMorro(x: number, z: number): number {
  const x0 = Math.floor(x);
  const z0 = Math.floor(z);
  const fx = x - x0;
  const fz = z - z0;
  const h = (a: number, b: number) => topoDoMorro(a, b);
  return (h(x0, z0) * (1 - fx) + h(x0 + 1, z0) * fx) * (1 - fz) + (h(x0, z0 + 1) * (1 - fx) + h(x0 + 1, z0 + 1) * fx) * fz;
}

/** Caminho de quem desce o morro e some entre as árvores. */
export const SAIDA_DO_MORRO = { de: [-1.6, 0, 0.1] as V3, para: [-4.8, 0, -12.5] as V3 };

type OpcoesLago = {
  flores: string[];
  /** chance de planta em cada bloco livre */
  chanceFlor: number;
  /** abaixo disto, a planta é capim em vez de flor */
  chanceCapim: number;
  /** onde pode ter flor (fora do palco do casal) */
  livre: (x: number, z: number) => boolean;
};

/** Ilha gramada à beira d'água, com margem distante recortando o horizonte. */
function lago(m: Mundo, rnd: () => number, o: OpcoesLago) {
  const borda = (dx: number, dz: number) => (dz > 4 ? false : Math.abs(dx) <= 3 && dz >= 0 ? true : null);
  for (let x = -11; x <= 11; x++)
    for (let z = -8; z <= 5; z++) {
      const forca = borda(x, z);
      if (forca === false) continue;
      const d = (x / 9.2) ** 2 + ((z + 1) / 5.2) ** 2;
      if (!(forca || d <= 0.9 + acaso(x, z, 5) * 0.22)) continue;
      m.por("grass", x, 0, z);
      m.por("dirt", x, -1, z);
      const livre = o.livre(x, z);
      const r = acaso(x, z, 21);
      if (livre && r < o.chanceFlor) {
        m.planta("cross", r < o.chanceCapim ? "short_grass" : o.flores[Math.floor(acaso(x, z, 33) * o.flores.length)], x, 0, z);
      } else if (!livre && r < 0.12) m.planta("cross", "short_grass", x, 0, z);
    }
  m.carvalho(-7, 0, -3, 5, 1);
  m.carvalho(7, 0, -2, 4, 2);
  m.carvalho(-2, 0, -5, 6, 3);
  // margem distante, só para recortar o horizonte contra o sol
  for (let x = -60; x <= 60; x++) {
    const alto = 1 + Math.floor(acaso(Math.floor(x / 3), 0, 9) * 3 + acaso(x, 1, 9) * 1.4);
    for (let l = -1; l < alto; l++) m.por(l === alto - 1 ? "grass" : "dirt", x, l, -46);
    if (x % 9 === 0) m.carvalho(x + Math.round(acaso(x, 2, 9) * 4), alto - 1, -46, 4 + Math.floor(acaso(x, 3, 9) * 3), x);
  }
  for (let i = 0; i < 16; i++) {
    const x = Math.round((rnd() - 0.5) * 26);
    const z = Math.round(6 + rnd() * 9);
    m.planta("flat", "lily_pad", x + 0.3, -0.86, z);
  }
}


/* ───────────────── Cenários do FolkBalladClip v2 (um por verso) ─────────────────
 * Cada um é pequeno: só o que a câmera daquele verso enxerga. O ponto de interesse
 * fica perto da origem (x = 0, z = 0) e o chão tem o topo em y = 0.
 */

/** y do chão do vale lá embaixo da encosta (mountain_cliff). */
export const VALE_Y = -16;
/** z da beirada da encosta: o planalto vai até aqui (inclusive). */
export const bordaDaEncosta = (x: number) => (acaso(Math.round(x), 0, 41) < 0.4 ? 1 : 0);

function encosta(m: Mundo) {
  for (let x = -20; x <= 20; x++) {
    const borda = bordaDaEncosta(x);
    const sangue = [-12, -7, -3, 2, 6, 11, 15].includes(x);
    for (let z = -14; z <= borda; z++) {
      const beira = z >= borda - 1;
      const pedra = acaso(x, z, 42) < (beira ? 0.3 : 0.1);
      m.por(sangue && z >= borda - (acaso(x, 3, 47) < 0.5 ? 1 : 0) ? "red_concrete" : pedra ? "stone" : "grass", x, 0, z);
      if (beira) m.por("dirt", x, -1, z - 1);
      if (Math.abs(x) > 2 && z < borda - 1 && acaso(x, z, 48) < 0.22) m.planta("cross", acaso(x, z, 49) < 0.8 ? "short_grass" : "poppy", x, 0, z);
    }
    // a falésia: uma parede de pedra até o vale, com ressaltos e o "sangue" escorrendo
    const escorre = sangue ? 3 + Math.floor(acaso(x, 1, 43) * 8) : 0;
    for (let l = -1; l >= VALE_Y + 1; l--) {
      const nome = -l <= escorre ? "red_concrete" : acaso(x, l, 45) < 0.22 ? "andesite" : acaso(x, l, 46) < 0.08 ? "cobblestone" : "stone";
      m.por(nome, x, l, borda);
      if (acaso(x, l, 44) < 0.16) m.por(-l <= escorre ? "red_concrete" : "stone", x, l, borda + 1);
    }
  }
  // vale: chão plano (ver AMBIENTES.chao) com bosques de carvalho e pedras
  for (let i = 0; i < 70; i++) {
    const x = Math.round((acaso(i, 1, 61) - 0.5) * 90);
    const z = Math.round(6 + acaso(i, 2, 61) * 60);
    if (Math.abs(x) < 6 && z < 12) continue;
    m.carvalho(x, VALE_Y, z, 4 + Math.floor(acaso(i, 3, 61) * 3), i + 100);
  }
  // serra no horizonte (blocos lisos: ficam longe)
  for (let x = -90; x <= 90; x++) {
    const h = 10 + Math.round(Math.sin(x * 0.06) * 6 + Math.sin(x * 0.17 + 1) * 3 + acaso(Math.floor(x / 2), 0, 62) * 2);
    for (let l = VALE_Y + 1; l <= VALE_Y + h; l++) m.por(l === VALE_Y + h ? "grass_far" : acaso(x, l, 63) < 0.3 ? "andesite_far" : "stone_far", x, l, 78);
  }
}

function muroComHera(m: Mundo) {
  for (let x = -20; x <= 20; x++) {
    const h = 4 + Math.floor(acaso(x, 0, 51) * 2.2) - (Math.abs(x - 10) < 2 ? 2 : 0);
    for (let l = 1; l <= h; l++)
      for (const z of [-2, -3]) {
        const r = acaso(x * 3 + l, z, 52);
        const escrito = z === -2 && l >= 2 && l <= 3 && acaso(x, l, 53) < 0.2;
        m.por(escrito ? "chiseled_stone_bricks" : r < 0.5 ? "stone_bricks" : r < 0.78 ? "cracked_stone_bricks" : "mossy_stone_bricks", x, l, z);
      }
    // hera descendo do topo
    if (acaso(x, 1, 54) < 0.55) {
      const desce = 1 + Math.floor(acaso(x, 2, 55) * (h - 0.5));
      for (let l = h; l > h - desce && l >= 1; l--) m.planta("parede+z", "vine", x, l - 1, -2);
    }
    for (let z = -1; z <= 10; z++) {
      m.por(z <= 0 ? (acaso(x, z, 56) < 0.6 ? "coarse_dirt" : "gravel") : "grass_dark", x, 0, z);
      if (z >= 1 && acaso(x, z, 57) < 0.34) m.planta("cross", acaso(x, z, 58) < 0.7 ? "short_grass" : acaso(x, z, 59) < 0.5 ? "fern" : "poppy", x, 0, z);
    }
    for (let z = -10; z <= -4; z++) m.por("grass_dark", x, 0, z);
  }
  m.carvalho(-13, 0, -7, 6, 61);
  m.carvalho(-4, 0, -8, 7, 62);
  m.carvalho(5, 0, -6, 6, 63);
  m.carvalho(14, 0, -8, 7, 64);
}

function salaoDourado(m: Mundo) {
  const flores = ["poppy", "dandelion", "short_grass", "short_grass", "oxeye_daisy"];
  for (let x = -22; x <= 22; x++)
    for (let z = -22; z <= 22; z++) {
      if (Math.abs(x) <= 6 && Math.abs(z) <= 6) {
        m.por(Math.abs(x) === 6 || Math.abs(z) === 6 ? "dark_oak_planks" : "oak_planks", x, 0, z);
        continue;
      }
      m.por("grass", x, 0, z);
      if (acaso(x, z, 71) < 0.3) m.planta("cross", flores[Math.floor(acaso(x, z, 72) * flores.length)], x, 0, z);
    }
  // pérgola: postes, vigas e ripas (as ripas desenham listras de sombra no piso)
  for (const a of [-6, -2, 2, 6])
    for (const b of [-6, 6])
      for (let l = 1; l <= 4; l++) {
        m.por("dark_oak_log", a, l, b);
        m.por("dark_oak_log", b, l, a);
      }
  for (let k = -6; k <= 6; k++) {
    m.por("dark_oak_log", k, 5, -6);
    m.por("dark_oak_log", k, 5, 6);
    m.por("dark_oak_log", -6, 5, k);
    m.por("dark_oak_log", 6, 5, k);
  }
  for (let x = -5; x <= 5; x += 2) for (let z = -5; z <= 5; z++) m.por("oak_planks", x, 6, z);
  m.carvalho(-15, 0, -12, 6, 73);
  m.carvalho(13, 0, -15, 7, 74);
  m.carvalho(17, 0, 9, 5, 75);
  m.carvalho(-16, 0, 13, 6, 76);
}

/** Corredor de quartzo: z vai de CORREDOR.fundo (parede iluminada) até CORREDOR.entrada. */
export const CORREDOR = { entrada: 5, fundo: -35 };

function corredorDeQuartzo(m: Mundo, pontos: Cena3D["pontos"]) {
  for (let z = CORREDOR.fundo + 1; z <= CORREDOR.entrada; z++) {
    const pilar = (((z - 2) % 4) + 4) % 4 === 0;
    for (let x = -4; x <= 4; x++) {
      m.por("quartz_block", x, 0, z);
      m.por("quartz_block", x, 8, z); // teto
    }
    for (let x = -1; x <= 1; x++) if (z <= CORREDOR.entrada - 1) m.por("carpet_red", x, 1, z);
    if (pilar) {
      for (const x of [-3, 3]) {
        for (let l = 1; l <= 6; l++) m.por("quartz_pillar", x, l, z);
        m.por("glowstone", x, 7, z);
      }
      if (z % 8 === 2) pontos.push({ posicao: [0, 6.6, z], cor: "#ffd9a0", forca: 7, alcance: 9 });
    }
    for (const x of [-4, 4])
      for (let l = 1; l <= 7; l++) {
        // janelas na parede +X entre os pilares: o sol entra em feixes
        const janela = x === 4 && l >= 3 && l <= 5 && (((z - 4) % 4) + 4) % 4 === 0;
        if (!janela) m.por("quartz_block", x, l, z);
      }
  }
  for (let x = -4; x <= 4; x++)
    for (let l = 0; l <= 8; l++) m.por(Math.abs(x) <= 1 && l >= 1 && l <= 4 ? "glowstone" : "quartz_block", x, l, CORREDOR.fundo);
  pontos.push({ posicao: [0, 2.5, CORREDOR.fundo + 1.5], cor: "#ffe2b0", forca: 14, alcance: 14 });
}

function cidadeNevada(m: Mundo, pontos: Cena3D["pontos"]) {
  for (let x = -24; x <= 24; x++) for (let z = -24; z <= 24; z++) m.por("snow", x, 0, z);
  const casa = (cx: number, cz: number, w: number, d: number, h: number) => {
    for (let x = cx; x < cx + w; x++)
      for (let z = cz; z < cz + d; z++) {
        const borda = x === cx || x === cx + w - 1 || z === cz || z === cz + d - 1;
        if (!borda) continue;
        const canto = (x === cx || x === cx + w - 1) && (z === cz || z === cz + d - 1);
        for (let l = 1; l <= h; l++) {
          const janela = !canto && l >= 2 && l <= 3 && (x + z) % 3 === 0;
          m.por(canto ? "spruce_log" : l === 1 ? "cobblestone" : janela ? "glowstone" : "spruce_planks", x, l, z);
        }
      }
    // telhado em degraus, coberto de neve
    for (let k = 0; k <= Math.ceil(d / 2); k++)
      for (let x = cx - 1; x <= cx + w; x++)
        for (const z of [cz + k - 1, cz + d - k]) {
          if (z < cz - 1 || z > cz + d) continue;
          m.por("spruce_planks", x, h + 1 + k, z);
          m.por("snow_layer", x, h + 2 + k, z);
        }
  };
  casa(-14, -14, 7, 6, 4);
  casa(-5, -16, 8, 6, 5);
  casa(5, -14, 7, 6, 4);
  casa(13, -6, 6, 7, 4);
  casa(-19, -4, 6, 7, 4);
  casa(-17, 8, 7, 6, 4);
  casa(11, 8, 7, 6, 5);
  for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6]] as Array<[number, number]>) {
    for (let l = 1; l <= 3; l++) m.por("spruce_log", x, l, z);
    m.por("glowstone", x, 4, z);
    pontos.push({ posicao: [x, 4.2, z], cor: "#ffb866", forca: 6, alcance: 8 });
  }
  m.pinheiro(-10, 0, 3, 7);
  m.pinheiro(9, 0, -1, 6);
  m.pinheiro(2, 0, -20, 8);
}

function margemChuvosa(m: Mundo, rnd: () => number) {
  for (let x = -18; x <= 18; x++) {
    const beira = Math.round(Math.sin(x * 0.35) * 0.8 + acaso(x, 0, 91) * 0.8);
    for (let z = -16; z <= beira; z++) {
      m.por(z >= -4 ? (acaso(x, z, 92) < 0.75 ? "gravel" : "andesite") : z >= -7 ? "coarse_dirt" : "grass_dark", x, 0, z);
      if (z >= -3 && z < beira && Math.abs(x) > 2 && acaso(x, z, 93) < 0.06) m.por("stone", x, 1, z);
      if (z < -5 && acaso(x, z, 94) < 0.25) m.planta("cross", acaso(x, z, 95) < 0.7 ? "short_grass" : "fern", x, 0, z);
    }
    for (let z = beira + 1; z <= beira + 4; z++) m.por("gravel", x, -1, z);
    if (x % 4 === 0) m.pinheiro(x + Math.round(acaso(x, 5, 96) * 2), 0, -11 - Math.round(acaso(x, 6, 96) * 3), 7 + Math.floor(acaso(x, 7, 96) * 4), false);
  }
  for (let x = -60; x <= 60; x++) {
    const alto = 1 + Math.floor(acaso(Math.floor(x / 3), 0, 97) * 3 + acaso(x, 1, 97) * 1.4);
    for (let l = -1; l < alto; l++) m.por(l === alto - 1 ? "grass_far" : "stone_far", x, l, 44);
    if (x % 7 === 0) m.pinheiro(x, alto - 1, 44, 5 + Math.floor(acaso(x, 3, 97) * 3), false);
  }
  for (let i = 0; i < 6; i++) m.planta("flat", "lily_pad", Math.round((rnd() - 0.5) * 20) + 0.3, -0.26, Math.round(3 + rnd() * 7));
}

function campoDeEscombros(m: Mundo) {
  for (let x = -18; x <= 18; x++)
    for (let z = -18; z <= 18; z++) {
      const r = acaso(x, z, 101);
      if (r < 0.07 && Math.hypot(x, z) > 2.5) {
        m.por("coarse_dirt", x, -1, z); // buraco
        continue;
      }
      m.por(r < 0.45 ? "coarse_dirt" : r < 0.7 ? "cobblestone" : r < 0.88 ? "gravel" : "cracked_stone_bricks", x, 0, z);
    }
  const pedras = ["cobblestone", "mossy_cobblestone", "stone_bricks", "cracked_stone_bricks"];
  for (let i = 0; i < 18; i++) {
    const ang = acaso(i, 0, 102) * Math.PI * 2;
    const d = 3.2 + acaso(i, 1, 102) * 11;
    const cx = Math.round(Math.cos(ang) * d);
    const cz = Math.round(Math.sin(ang) * d);
    const raio = 1 + acaso(i, 2, 102) * 1.4;
    for (let dx = -2; dx <= 2; dx++)
      for (let dz = -2; dz <= 2; dz++) {
        const alto = Math.round((raio - Math.hypot(dx, dz)) * 1.6 + acaso(cx + dx, cz + dz, 103));
        for (let l = 1; l <= alto; l++) m.por(pedras[Math.floor(acaso(cx + dx, l, cz + dz) * pedras.length)], cx + dx, l, cz + dz);
      }
  }
  // muros partidos
  const muros: Array<[number, number, number, number, boolean]> = [[-9, -6, 6, 4, true], [4, -9, 5, 3, false], [8, 3, 4, 2, true], [-11, 5, 5, 3, false], [-2, 9, 4, 2, true]];
  muros.forEach(([x0, z0, comp, alto, emX]) => {
    for (let k = 0; k < comp; k++) {
      const x = emX ? x0 + k : x0;
      const z = emX ? z0 : z0 + k;
      const h = Math.max(1, alto - Math.floor(acaso(x, z, 104) * 3));
      for (let l = 1; l <= h; l++) m.por(acaso(x, l, 105) < 0.5 ? "stone_bricks" : "cracked_stone_bricks", x, l, z);
    }
  });
  // grades tortas e uma coluna caída
  const grades: Array<[number, number, number, boolean]> = [[3, 4, 3, true], [-6, -2, 2, false], [6, -4, 3, false], [-4, 6, 3, true]];
  grades.forEach(([x0, z0, comp, emX]) => {
    for (let k = 0; k < comp; k++) for (let l = 1; l <= 1 + (k % 2); l++) m.por("iron_bars", emX ? x0 + k : x0, l, emX ? z0 : z0 + k);
  });
  for (let k = 0; k < 5; k++) m.por(k === 0 ? "chiseled_stone_bricks" : "stone_bricks", -3 + k, 1, -4);
}

function bordaDaFloresta(m: Mundo) {
  const flores = ["short_grass", "short_grass", "poppy", "dandelion", "azure_bluet"];
  for (let x = -26; x <= 26; x++)
    for (let z = -24; z <= 16; z++) {
      m.por(z < -1 ? (acaso(x, z, 111) < 0.5 ? "podzol" : "grass_dark") : "grass", x, 0, z);
      if (z >= 1 && acaso(x, z, 112) < 0.26) m.planta("cross", flores[Math.floor(acaso(x, z, 113) * flores.length)], x, 0, z);
      if (z < -1 && acaso(x, z, 114) < 0.18) m.planta("cross", "fern", x, 0, z);
    }
  for (let x = -24; x <= 24; x += 3)
    for (let z = -20; z <= -5; z += 3) {
      if (acaso(x, z, 115) < 0.14) continue;
      const jx = Math.round((acaso(x, z, 116) - 0.5) * 2);
      const jz = Math.round((acaso(x, z, 117) - 0.5) * 2);
      m.pinheiro(x + jx, 0, z + jz, 8 + Math.floor(acaso(x, z, 118) * 5), false);
    }
}

/** Corredor de voo entre as copas (canopy): a câmera voa em x ≈ 0; a Lucy corre em x = COPAS.trilhaX. */
export const COPAS = { trilhaX: 5.6 };

function entreAsCopas(m: Mundo) {
  for (let x = -20; x <= 20; x++)
    for (let z = -48; z <= 12; z++) {
      m.por(acaso(x, z, 121) < 0.55 ? "podzol" : "grass_dark", x, 0, z);
      if (Math.abs(x - COPAS.trilhaX) > 1 && acaso(x, z, 122) < 0.2) m.planta("cross", acaso(x, z, 123) < 0.6 ? "fern" : "short_grass", x, 0, z);
    }
  let i = 0;
  for (let z = 8; z >= -46; z -= 4) {
    for (const lado of [-1, 1]) {
      const x = lado * (3.5 + Math.round(acaso(z, lado, 124) * 1.4));
      const cereja = (i + (lado > 0 ? 1 : 0)) % 2 === 0;
      if (cereja) m.cerejeira(x, 0, z, 5 + Math.floor(acaso(z, lado, 125) * 2), i + 300, 3);
      else m.pinheiro(x, 0, z, 11 + Math.floor(acaso(z, lado, 126) * 4), false);
      // segunda fileira
      const x2 = lado * (9 + Math.round(acaso(z, lado, 127) * 4));
      if (acaso(z, lado, 128) < 0.7) {
        if (cereja) m.pinheiro(x2, 0, z + 2, 12 + Math.floor(acaso(z, lado, 129) * 3), false);
        else m.cerejeira(x2, 0, z + 2, 6, i + 500, 3.4);
      }
    }
    i++;
  }
}

function chaoDaFloresta(m: Mundo) {
  for (let x = -26; x <= 26; x++)
    for (let z = -12; z <= 8; z++) {
      const r = acaso(x, z, 131);
      m.por(r < 0.42 ? "moss_block" : r < 0.82 ? "podzol" : "grass_dark", x, 0, z);
      const pista = Math.abs(z) < 0.6;
      const p = acaso(x, z, 132);
      if (!pista && p < 0.5) m.planta("cross", p < 0.12 ? "poppy" : p < 0.3 ? "fern" : "short_grass", x, 0, z);
      else if (pista && p < 0.06) m.planta("cross", "short_grass", x, 0, z);
    }
  for (let x = -24; x <= 24; x += 4) {
    m.pinheiro(x + Math.round(acaso(x, 0, 133) * 2), 0, -6 - Math.round(acaso(x, 1, 133) * 5), 9 + Math.floor(acaso(x, 2, 133) * 4), false);
    if (acaso(x, 3, 133) < 0.5) m.pinheiro(x + 2, 0, -11, 11, false);
  }
}

function clareira(m: Mundo) {
  const flores = ["cornflower", "oxeye_daisy", "azure_bluet", "poppy", "short_grass", "short_grass"];
  for (let x = -30; x <= 30; x++)
    for (let z = -30; z <= 30; z++) {
      const r = Math.hypot(x, z);
      if (r > 30) continue;
      m.por(r < 9.5 ? "grass" : acaso(x, z, 141) < 0.5 ? "grass_dark" : "podzol", x, 0, z);
      if (r < 9 && r > 2.2 && acaso(x, z, 142) < 0.34) m.planta("cross", flores[Math.floor(acaso(x, z, 143) * flores.length)], x, 0, z);
      if (r >= 9.5 && acaso(x, z, 144) < 0.14) m.planta("cross", "fern", x, 0, z);
    }
  for (let x = -27; x <= 27; x += 4)
    for (let z = -27; z <= 27; z += 4) {
      const jx = x + Math.round((acaso(x, z, 145) - 0.5) * 2.4);
      const jz = z + Math.round((acaso(x, z, 146) - 0.5) * 2.4);
      const r = Math.hypot(jx, jz);
      if (r < 11.5 || r > 27 || acaso(x, z, 147) < 0.18) continue;
      if (acaso(x, z, 148) < 0.45) m.carvalho(jx, 0, jz, 5 + Math.floor(acaso(x, z, 149) * 3), x * 31 + z);
      else m.pinheiro(jx, 0, jz, 9 + Math.floor(acaso(x, z, 150) * 5), false);
    }
}

/** Qual construtor monta cada preset (cenários com a mesma base dividem os blocos). */
const BASE_DO_PRESET: Partial<Record<EnvironmentPreset, EnvironmentPreset>> = {
  fury_ruins: "stone_ruins",
  misty_forest: "rain_forest",
  clearing_shock: "clearing_gold",
  clearing_cold: "clearing_gold",
  clearing_dawn: "clearing_gold",
};
const construidos = new Map<EnvironmentPreset, Cena3D>();

function construir(pedido: EnvironmentPreset): Cena3D {
  const preset = BASE_DO_PRESET[pedido] ?? pedido;
  const pronta = construidos.get(preset);
  if (pronta) return pronta;
  const feita = construirBase(preset);
  construidos.set(preset, feita);
  return feita;
}

function construirBase(preset: EnvironmentPreset): Cena3D {
  const m = new Mundo();
  const rnd = sorteio(preset.length * 977 + 13);
  const pontos: Cena3D["pontos"] = [];
  let fogueira: Fogueira | undefined;

  if (preset === "sunset_lake") {
    lago(m, rnd, {
      flores: ["poppy", "dandelion", "oxeye_daisy", "cornflower", "azure_bluet"],
      chanceFlor: 0.5,
      chanceCapim: 0.3,
      livre: (x, z) => !(Math.abs(x) < 5.5 && z > -0.5 && z < 4.5) && !(Math.abs(x) < 2.8 && z > -4),
    });
  }

  if (preset === "golden_lake") {
    // campo de flores denso; só o cantinho do casal (beira da água) fica livre
    lago(m, rnd, {
      flores: ["poppy", "cornflower", "dandelion"],
      chanceFlor: 0.74,
      chanceCapim: 0.16,
      livre: (x, z) => !(x > -1.6 && x < 2.4 && z > 2.4) && !(Math.abs(x) < 1.2 && z > -1 && z <= 2.4),
    });
  }

  if (preset === "stone_ruins") {
    const tijolo = (x: number, l: number, z: number) => {
      const r = acaso(x * 3 + l, z * 5 - l, 111);
      return r < 0.5 ? "stone_bricks" : r < 0.76 ? "cracked_stone_bricks" : "mossy_stone_bricks";
    };
    // pilares: [x, z, altura, inteiro (com capitel e tocha)]
    const pilares: Array<[number, number, number, boolean]> = [
      [-5, -4, 7, true], [5, -4, 4, false], [-5, 1, 3, false], [5, 1, 6, true], [-5, 5, 2, false], [5, 5, 5, false],
    ];
    pilares.forEach(([x, z, h, inteiro]) => {
      for (let l = 1; l <= h; l++) m.por(tijolo(x, l, z), x, l, z);
      if (inteiro) {
        m.por("chiseled_stone_bricks", x, h + 1, z);
        m.planta("cross", "torch", x, h + 1, z);
        pontos.push({ posicao: [x, h + 1.7, z], cor: "#ffab55", forca: 6, alcance: 10, tremula: true });
      } else if (acaso(x, z, 112) < 0.7) m.por("cobblestone", x + (x > 0 ? -1 : 1), 1, z + 1); // entulho
    });
    // muro do fundo com portão e janelas de grade
    for (let x = -10; x <= 10; x++) {
      let h = 2 + Math.floor(acaso(x, 0, 103) * 3);
      if (Math.abs(x) <= 3) h += 3;
      if (Math.abs(x) >= 4 && Math.abs(x) <= 7) h = Math.max(h, 5);
      for (let l = 1; l <= h; l++) {
        const portao = Math.abs(x) <= 1 && l <= 4;
        const janela = (Math.abs(x) === 5 || Math.abs(x) === 6) && (l === 3 || l === 4);
        m.por(portao || janela ? "iron_bars" : l === 5 && Math.abs(x) <= 2 ? "chiseled_stone_bricks" : tijolo(x, l, -8), x, l, -8);
        if (!portao && !janela && acaso(x, l, 104) < 0.55) m.por("mossy_stone_bricks", x, l, -9);
      }
    }
    // muros laterais quebrados
    for (const x of [-11, 11])
      for (let z = -8; z <= -3; z++) {
        const h = 1 + Math.floor(acaso(x, z, 105) * 3.4);
        for (let l = 1; l <= h; l++) m.por(tijolo(x, l, z), x, l, z);
      }
    // coluna caída
    for (let x = 8; x <= 11; x++) m.por(acaso(x, 1, 106) < 0.5 ? "stone_bricks" : "cracked_stone_bricks", x, 1, 3);
    // luz quente atrás do portão: contorno nos dois
    pontos.push({ posicao: [0, 2.2, -9.5], cor: "#ffb466", forca: 7, alcance: 9 });
    // chão: pátio de tijolos no meio, mato e cascalho em volta
    for (let x = -18; x <= 18; x++)
      for (let z = -16; z <= 13; z++) {
        const r = acaso(x, z, 101);
        const patio = Math.abs(x) <= 6 && z >= -7 && z <= 5;
        if (patio) {
          m.por(r < 0.55 ? "stone_bricks" : r < 0.75 ? "cracked_stone_bricks" : r < 0.9 ? "mossy_stone_bricks" : "gravel", x, 0, z);
          continue;
        }
        if ((x / 18) ** 2 + (z / 15) ** 2 > 1 + acaso(x, z, 102) * 0.18) continue;
        const nome = r < 0.55 ? "grass" : r < 0.7 ? "coarse_dirt" : r < 0.82 ? "mossy_cobblestone" : r < 0.92 ? "gravel" : "cobblestone";
        m.por(nome, x, 0, z);
        const r2 = acaso(x, z, 107);
        const corredorDaCamera = Math.abs(x) < 3 && z > 5 && z < 10;
        if (nome === "grass" && !m.tem(x, 1, z) && !corredorDaCamera) {
          if (r2 < 0.3) m.planta("cross", "short_grass", x, 0, z);
          else if (r2 < 0.38) m.planta("cross", "fern", x, 0, z);
          else if (r2 < 0.42) m.planta("cross", "dead_bush", x, 0, z);
        }
      }
  }

  if (preset === "rain_forest") {
    // pinheiros altos (sem neve), fora do corredor da corrida e do lado da câmera
    for (let gx = -42; gx <= 36; gx += 3)
      for (let gz = -46; gz <= 32; gz += 3) {
        const x = gx + Math.floor(acaso(gx, gz, 203) * 2);
        const z = gz + Math.floor(acaso(gx, gz, 204) * 2);
        const { p, s } = naTrilha(x, z);
        if (p > -2.2 && p < 9) continue;
        // além disso a neblina já engoliu tudo: não vale o custo
        if (p < -30 || p > 16 || s < -14 || s > 48) continue;
        if (acaso(gx, gz, 205) < 0.2) continue;
        m.pinheiro(x, 0, z, 9 + Math.floor(acaso(gx, gz, 206) * 6), false);
      }
    for (let x = -42; x <= 36; x++)
      for (let z = -46; z <= 32; z++) {
        const { p, s } = naTrilha(x, z);
        if (p < -34 || p > 18 || s < -18 || s > 52) continue;
        const r = acaso(x, z, 201);
        const trilha = Math.abs(p) < 1.15;
        m.por(trilha ? (r < 0.55 ? "coarse_dirt" : "podzol") : r < 0.62 ? "grass_dark" : r < 0.9 ? "podzol" : "coarse_dirt", x, 0, z);
        // entre a trilha e a câmera (que corre ao lado dela) não há planta alta tapando a corrida
        if (trilha || m.tem(x, 1, z) || (p > 1.15 && p < 7.5)) continue;
        const r2 = acaso(x, z, 202);
        if (r2 < 0.2) m.planta("cross", "fern", x, 0, z);
        else if (r2 < 0.32) m.planta("cross", "short_grass", x, 0, z);
      }
  }

  if (preset === "misty_hill") {
    const H = topoDoMorro(0, 0);
    // carvalho solitário no topo, atrás de quem fica, do lado por onde ela sai
    m.carvalhoGrande(-4, H, -3, 6, 301);
    // bosque em volta do pé do morro, mais fechado para onde ela some
    const { de, para } = SAIDA_DO_MORRO;
    const longeDoCaminho = (x: number, z: number) => {
      const vx = para[0] - de[0];
      const vz = para[2] - de[2];
      const u = Math.max(0, Math.min(1.4, ((x - de[0]) * vx + (z - de[2]) * vz) / (vx * vx + vz * vz)));
      return Math.hypot(x - (de[0] + vx * u), z - (de[2] + vz * u)) > 2;
    };
    const bosque: Array<[number, number]> = [[-7.5, -12], [-1.5, -14], [-6, -16.5], [-3.2, -18.5], [-9, -9], [0.5, -17]];
    bosque.forEach(([x, z], i) => m.carvalho(Math.round(x), 0, Math.round(z), 4 + (i % 3), 310 + i));
    for (let gx = -28; gx <= 28; gx += 4)
      for (let gz = -30; gz <= 24; gz += 4) {
        const x = gx + Math.floor(acaso(gx, gz, 303) * 3);
        const z = gz + Math.floor(acaso(gx, gz, 304) * 3);
        if (Math.hypot(x, z) < 13 || !longeDoCaminho(x, z)) continue;
        if (acaso(gx, gz, 305) > (z < -6 ? 0.75 : 0.35)) continue;
        m.carvalho(x, 0, z, 4 + Math.floor(acaso(gx, gz, 306) * 3), gx * 31 + gz);
      }
    for (let x = -30; x <= 30; x++)
      for (let z = -32; z <= 28; z++) {
        if (x * x + z * z > 30 * 30) continue;
        const top = topoDoMorro(x, z);
        m.por("grass", x, top, z);
        for (let l = top - 1; l >= Math.max(-1, top - 2); l--) m.por("dirt", x, l, z);
        // onde a grua começa, rente ao chão, não pode ter capim na frente da lente
        if (m.tem(x, top + 1, z) || Math.hypot(x - 2, z - 4) < 2.4) continue;
        const r = acaso(x, z, 307);
        if (r < 0.2) m.planta("cross", "short_grass", x, top, z);
        else if (r < 0.225) m.planta("cross", "oxeye_daisy", x, top, z);
      }
  }

  if (preset === "snow_aurora") {
    for (let x = -24; x <= 24; x++)
      for (let z = -24; z <= 12; z++) {
        const d = Math.hypot(x, z);
        if (d > 7 && acaso(Math.floor(x / 2), Math.floor(z / 2), 4) < 0.16) m.por("snow", x, 1, z);
      }
    const arvores: Array<[number, number, number]> = [
      [-6, -3, 7], [-9, 2, 6], [6, -4, 8], [9, 1, 6], [-5, -9, 9], [5, -10, 7], [-11, -7, 8], [11, -8, 9],
      [-15, -1, 7], [15, -3, 8], [-9, -15, 9], [10, -16, 10], [-18, -10, 9], [18, -11, 8], [-2, -19, 8],
    ];
    arvores.forEach(([x, z, h]) => m.pinheiro(x, 0, z, h));
    // banco de troncos em frente à fogueira
    for (let x = -1; x <= 1; x++) m.por("spruce_log", x, 1, -1);
    fogueira = { posicao: [-2.6, 0, 1.3] };
    m.por("campfire", -2.6, 1, 1.3);
    pontos.push({ posicao: [-2.6, 0.95, 1.3], cor: "#ff8a3c", forca: 9, alcance: 16 });
  }

  if (preset === "cherry_island") {
    m.ilha(0, 0, 0, 7.2, 5.2, 6, 3, (dx, dz) => (dz > 5 ? false : Math.abs(dx) <= 3 && dz >= 0 ? true : null));
    m.cerejeira(-5, 0, -2, 4, 11);
    m.cerejeira(5, 0, -2, 5, 12, 3.6);
    m.ilha(-13, 3, -9, 3.2, 2.8, 4, 5);
    m.cerejeira(-13, 3, -9, 3, 13, 2.6);
    m.ilha(12, -3, -8, 2.8, 2.4, 3, 6);
    m.cerejeira(12, -3, -8, 3, 14, 2.4);
    m.ilha(17, 6, -20, 3.8, 3.2, 4, 7);
    m.cerejeira(17, 6, -20, 4, 15, 3);
    m.ilha(-20, -1, -22, 3, 3, 3, 8);
    for (let x = -7; x <= 7; x++)
      for (let z = -5; z <= 5; z++) {
        if (!m.tem(x, 0, z) || m.tem(x, 1, z)) continue;
        const r = acaso(x, z, 41);
        if (r < 0.34) m.planta("flat", "pink_petals", x, 0, z);
        else if (r < 0.46 && !(Math.abs(x) < 5 && z > 0)) m.planta("cross", r < 0.4 ? "pink_tulip" : "allium", x, 0, z);
      }
    // nuvens de blocos abaixo das ilhas
    const nuvens: Array<[number, number, number, number, number]> = [
      [-9, -9, 6, 7, 3], [10, -11, 9, 8, 3], [0, -14, -14, 10, 4], [-22, -6, -10, 6, 3], [24, -8, -16, 7, 3], [4, -12, 16, 6, 2],
    ];
    nuvens.forEach(([cx, l, cz, w, d]) => {
      for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) if (!((x === 0 || x === w - 1) && (z === 0 || z === d - 1))) m.por("cloud", cx + x, l, cz + z);
    });
  }

  if (preset === "aquarium_underwater") {
    // luzes embutidas no piso e banco de prismarinho
    [[-3, 2], [3, 2], [-6, -3], [6, -3]].forEach(([x, z]) => m.por("sea_lantern", x, 0, z));
    for (let x = -1; x <= 1; x++) m.por("prismarine_bricks", x, 1, -1);
    for (let x = -13; x <= 13; x++)
      for (let z = -12; z <= 8; z++) {
        const r = acaso(x, z, 51);
        m.por(r < 0.66 ? "sand" : r < 0.78 ? "gravel" : r < 0.93 ? "prismarine" : "dark_prismarine", x, 0, z);
      }
    // portal em ruínas ao fundo
    for (const x of [-4, 4]) {
      for (let l = 1; l <= 6; l++) m.por(l === 4 ? "sea_lantern" : "prismarine_bricks", x, l, -5);
    }
    for (let x = -5; x <= 5; x++) m.por(Math.abs(x) === 5 || x === 0 ? "dark_prismarine" : "prismarine_bricks", x, 7, -5);
    for (let x = -3; x <= 3; x += 3) m.por("dark_prismarine", x, 8, -5);
    for (let x = -12; x <= 12; x++) {
      const h = 1 + Math.floor(acaso(x, 0, 61) * 4);
      for (let l = 1; l <= h; l++) m.por(acaso(x, l, 62) < 0.75 ? "prismarine" : "dark_prismarine", x, l, -10);
    }
    const corais = ["tube_coral", "fire_coral", "horn_coral", "brain_coral", "bubble_coral"];
    const moitas: Array<[number, number]> = [[-8, 1], [-7, -4], [8, 0], [7, -5], [-10, -7], [10, -7], [-6, 5], [6.0, 5]];
    moitas.forEach(([cx, cz], i) => {
      const tipo = corais[i % corais.length];
      for (let dx = -1; dx <= 1; dx++)
        for (let dz = -1; dz <= 1; dz++) {
          const h = Math.floor(acaso(cx + dx, cz + dz, 70 + i) * 2.6) - (Math.abs(dx) + Math.abs(dz) > 1 ? 1 : 0);
          for (let l = 1; l <= h; l++) m.por(corais[(i + (l > 1 ? 1 : 0)) % corais.length], cx + dx, l, cz + dz);
          if (h >= 1 && acaso(cx + dx, cz + dz, 90) < 0.6 && ["tube_coral", "brain_coral", "bubble_coral"].includes(tipo)) {
            m.planta("cross", tipo, cx + dx, h, cz + dz);
          }
        }
    });
    for (let i = 0; i < 26; i++) {
      const x = Math.round((rnd() - 0.5) * 24);
      const z = Math.round(-11 + rnd() * 18);
      if (Math.abs(x) < 5 && z > -3) continue;
      if (m.tem(x, 1, z)) continue;
      if (rnd() < 0.45) {
        const h = 3 + Math.floor(rnd() * 7);
        for (let l = 0; l < h; l++) m.planta("cross", l === h - 1 ? "kelp" : "kelp_plant", x, l, z);
      } else m.planta("cross", "seagrass", x, 0, z);
    }
    pontos.push({ posicao: [-3, 0.6, 2], cor: "#a8f4ff", forca: 7, alcance: 9 });
    pontos.push({ posicao: [3, 0.6, 2], cor: "#a8f4ff", forca: 7, alcance: 9 });
    pontos.push({ posicao: [0, 4.2, -4.2], cor: "#8fe8ff", forca: 10, alcance: 12 });
  }

  if (preset === "diorama_rooms") {
    // base da maquete
    m.encher("grass", -7, 0, -6, 7, 0, 2);
    m.encher("dirt", -7, -1, -6, 7, -1, 2);
    m.encher("stone", -7, -2, -6, 7, -2, 2);
    const paredes = ["stone_bricks", "white_concrete", "cherry_planks"];
    const pisos = ["spruce_planks", "oak_planks", "cherry_planks"];
    // mobília primeiro (o primeiro bloco a chegar fica)
    m.por("furnace", -4, 2, -4);
    m.por("furnace", -3, 2, -4);
    m.por("crafting_table", -2, 2, -4);
    m.por("barrel", 4, 2, -4);
    m.por("barrel", 4, 3, -4);
    m.por("barrel", 3, 2, -4);
    m.encher("bookshelf", -4, 7, -4, -2, 9, -4);
    m.por("jukebox", 4, 7, -4);
    m.encher("red_wool", 1, 7, -4, 2, 7, -4);
    m.encher("carpet_pink", -1, 7, -3, 1, 7, -2);
    m.por("bed_white", -4, 12, -4);
    m.por("bed_red", -3, 12, -4);
    m.por("bed_red", -2, 12, -4);
    m.encher("bookshelf", 3, 12, -4, 4, 13, -4);
    m.encher("carpet_red", -1, 12, -3, 1, 12, -2);
    DIORAMA_FLOORS.forEach((piso, k) => {
      // luz no teto de cada cômodo
      m.por("glowstone", 0, piso + 4, -3);
      pontos.push({ posicao: [0, piso + 2.9, -2.6], cor: "#ffc27a", forca: 11, alcance: 9 });
      if (k > 0) m.encher("glass", -1, piso + 2, -5, 1, piso + 3, -5);
      m.encher(pisos[k], -4, piso, -4, 4, piso, -1);
      for (let l = piso; l <= piso + 4; l++) {
        m.por("oak_log", -5, l, -1);
        m.por("oak_log", 5, l, -1);
      }
      m.encher(paredes[k], -5, piso, -5, -5, piso + 4, -2);
      m.encher(paredes[k], 5, piso, -5, 5, piso + 4, -2);
      m.encher(paredes[k], -4, piso, -5, 4, piso + 4, -5);
    });
    // telhado em duas águas
    for (let i = 0; i <= 5; i++) m.encher(i === 0 ? "oak_planks" : "bricks", -6 + i, 16 + i, -6, 6 - i, 16 + i, 0);
    const flores = ["poppy", "dandelion", "oxeye_daisy", "short_grass", "short_grass"];
    for (let x = -7; x <= 7; x++)
      for (let z = 0; z <= 2; z++) if (acaso(x, z, 77) < 0.4) m.planta("cross", flores[Math.floor(acaso(x, z, 78) * flores.length)], x, 0, z);
  }

  if (preset === "mountain_cliff") encosta(m);
  if (preset === "ivy_wall") muroComHera(m);
  if (preset === "golden_hall") salaoDourado(m);
  if (preset === "quartz_corridor") corredorDeQuartzo(m, pontos);
  if (preset === "snow_city") cidadeNevada(m, pontos);
  if (preset === "rain_lake") margemChuvosa(m, rnd);
  if (preset === "rubble_field") campoDeEscombros(m);
  if (preset === "forest_edge") bordaDaFloresta(m);
  if (preset === "canopy") entreAsCopas(m);
  if (preset === "forest_floor") chaoDaFloresta(m);
  if (preset === "clearing_gold") clareira(m);

  return { blocos: [...m.blocos.entries()], plantas: [...m.plantas.entries()], fogueira, pontos };
}

/* ───────────────────────── Configuração de cada preset ───────────────────────── */

type TipoParticula = "petals" | "snow" | "bubbles" | "fireflies" | "embers" | "motes" | "leaves" | "sparks";

/** Bloom padrão (quem usa VoxelBloom pega o do cenário com `bloomFor`). */
const BLOOM_PADRAO = { strength: 0.3, radius: 0.5, threshold: 0.85 };

type Ambiente = {
  /** chuva em diagonal: quantas gotas e o vento (direção + velocidade da queda) */
  chuva?: { quantidade: number; vento: V3; cor: string };
  /** bancos de neblina baixos (sprites macios); `base` = y fixo no mundo (senão acompanha o foco) */
  neblinaBaixa?: { cor: string; quantidade: number; altura: number; opacidade: number; base?: number };
  bloom?: { strength: number; radius: number; threshold: number };
  /** força do vento nas copas (folhas balançando no shader); 0 = paradas */
  vento?: number;
  /** a luz de sombra nunca desce abaixo deste seno de elevação (padrão 0.3: sombras longas, mas não infinitas) */
  sombraMin?: number;
  /** meia largura da área com sombra em volta do foco (padrão 17); menor = sombra mais nítida */
  sombraRaio?: number;
  ceu: { zenite: string; horizonte: string; nadir: string; estrelas: number; aurora: number; halo: number };
  /** direção PARA o astro e cor/força da luz principal */
  sol: { dir: V3; cor: string; forca: number; astro: "sun" | "moon" | null; tamanho: number };
  /** contraluz de cor oposta (quente x fria) */
  contra: { dir: V3; cor: string; forca: number };
  ambiente: { cor: string; forca: number };
  hemisferio: { ceu: string; chao: string; forca: number };
  nevoa: { cor: string; densidade: number };
  agua?: { y: number; fundo: string };
  chao?: { textura: string; y: number };
  particulas: Array<{ tipo: TipoParticula; quantidade: number }>;
  /** abertura do arco da câmera em órbita (radianos) */
  arco: number;
  /** tamanho do coração de flores da câmera `top_down_heart` (0 = não cabe) */
  coracao: number;
  exposicao: number;
};

const AMBIENTES: Record<EnvironmentPreset, Ambiente> = {
  sunset_lake: {
    ceu: { zenite: "#2c3a86", horizonte: "#ff9a56", nadir: "#c8607a", estrelas: 0.25, aurora: 0, halo: 1 },
    sol: { dir: [0.3, 0.2, -1], cor: "#ffb25e", forca: 3.4, astro: "sun", tamanho: 30 },
    contra: { dir: [-0.5, 0.55, 1], cor: "#8aa2ff", forca: 0.85 },
    ambiente: { cor: "#8a6f9c", forca: 0.75 },
    hemisferio: { ceu: "#ffc08f", chao: "#4a3350", forca: 0.7 },
    nevoa: { cor: "#f39a62", densidade: 0.016 },
    agua: { y: -0.85, fundo: "#1d3f72" },
    particulas: [{ tipo: "fireflies", quantidade: 46 }],
    arco: 1.0,
    coracao: 1,
    exposicao: 1.05,
  },
  snow_aurora: {
    ceu: { zenite: "#040717", horizonte: "#16284f", nadir: "#0b1430", estrelas: 1, aurora: 1, halo: 0.35 },
    sol: { dir: [-0.45, 0.6, -0.7], cor: "#a9c2ff", forca: 2.3, astro: "moon", tamanho: 16 },
    contra: { dir: [0.6, 0.4, 1], cor: "#4f86b0", forca: 0.9 },
    ambiente: { cor: "#3f5590", forca: 1.7 },
    hemisferio: { ceu: "#4d94a6", chao: "#243060", forca: 1.1 },
    nevoa: { cor: "#131f42", densidade: 0.02 },
    chao: { textura: bloco("snow"), y: 0 },
    particulas: [{ tipo: "snow", quantidade: 260 }, { tipo: "embers", quantidade: 26 }],
    arco: 0.9,
    coracao: 1,
    exposicao: 1.3,
  },
  cherry_island: {
    ceu: { zenite: "#5d9cff", horizonte: "#ffd0e6", nadir: "#f7b4d6", estrelas: 0, aurora: 0, halo: 0.6 },
    sol: { dir: [0.45, 0.8, 0.5], cor: "#fff0dc", forca: 2.7, astro: "sun", tamanho: 18 },
    contra: { dir: [-0.6, 0.3, -0.7], cor: "#ff9fd0", forca: 0.7 },
    ambiente: { cor: "#ffd9ea", forca: 0.85 },
    hemisferio: { ceu: "#bfe0ff", chao: "#f29cc4", forca: 0.75 },
    nevoa: { cor: "#ffd3e7", densidade: 0.011 },
    particulas: [{ tipo: "petals", quantidade: 170 }],
    arco: 1.1,
    coracao: 0.92,
    exposicao: 1,
  },
  aquarium_underwater: {
    ceu: { zenite: "#3aa0e0", horizonte: "#0a3f7a", nadir: "#041a3c", estrelas: 0, aurora: 0, halo: 0.5 },
    sol: { dir: [0.15, 1, 0.3], cor: "#8fdcff", forca: 2.3, astro: null, tamanho: 0 },
    contra: { dir: [-0.5, 0.2, 1], cor: "#3f7fff", forca: 0.6 },
    ambiente: { cor: "#1f5f9a", forca: 1.15 },
    hemisferio: { ceu: "#6fd0ff", chao: "#0a2a5a", forca: 0.8 },
    nevoa: { cor: "#0a3f7a", densidade: 0.042 },
    chao: { textura: bloco("sand"), y: -0.03 },
    particulas: [{ tipo: "bubbles", quantidade: 120 }],
    arco: 0.9,
    coracao: 1,
    exposicao: 1.1,
  },
  diorama_rooms: {
    ceu: { zenite: "#cfe3f2", horizonte: "#f6e7d6", nadir: "#e8cfb8", estrelas: 0, aurora: 0, halo: 0 },
    sol: { dir: [0.5, 0.75, 1], cor: "#fff1de", forca: 2.2, astro: null, tamanho: 0 },
    contra: { dir: [-0.8, 0.3, 0.6], cor: "#bcd4ff", forca: 0.6 },
    ambiente: { cor: "#ffe9d6", forca: 0.8 },
    hemisferio: { ceu: "#ffffff", chao: "#c9a98a", forca: 0.6 },
    nevoa: { cor: "#f6e7d6", densidade: 0.006 },
    particulas: [],
    arco: 0.5,
    coracao: 0,
    exposicao: 1,
  },
  /** Lago ao pôr do sol: luz dourada baixa (#ffb347) atrás da ilha, contraluz fria na frente. */
  golden_lake: {
    ceu: { zenite: "#34407f", horizonte: "#ffb347", nadir: "#c9687a", estrelas: 0.12, aurora: 0, halo: 1.3 },
    sol: { dir: [0.28, 0.13, -1], cor: "#ffb347", forca: 3.7, astro: "sun", tamanho: 34 },
    contra: { dir: [-0.45, 0.5, 1], cor: "#7d93ff", forca: 0.8 },
    ambiente: { cor: "#9a7a8f", forca: 0.62 },
    hemisferio: { ceu: "#ffc98a", chao: "#46304e", forca: 0.72 },
    nevoa: { cor: "#f2a35e", densidade: 0.017 },
    agua: { y: -0.85, fundo: "#1d3f72" },
    particulas: [{ tipo: "fireflies", quantidade: 34 }],
    bloom: { strength: 0.42, radius: 0.55, threshold: 0.82 },
    arco: 0.9,
    coracao: 0,
    exposicao: 1.05,
  },
  /** Ruínas de pedra no crepúsculo: sol lateral baixo e quente, sombra fria, poeira dourada subindo. */
  stone_ruins: {
    ceu: { zenite: "#1d1838", horizonte: "#c8643c", nadir: "#2a1a26", estrelas: 0.3, aurora: 0, halo: 0.9 },
    sol: { dir: [1, 0.32, 0.22], cor: "#ffa14f", forca: 3.9, astro: "sun", tamanho: 24 },
    contra: { dir: [-1, 0.45, -0.35], cor: "#5e6fd8", forca: 0.75 },
    ambiente: { cor: "#3a2f4a", forca: 0.5 },
    hemisferio: { ceu: "#6a5a8a", chao: "#2a1e1a", forca: 0.55 },
    nevoa: { cor: "#5e3f42", densidade: 0.03 },
    chao: { textura: bloco("coarse_dirt"), y: -0.03 },
    particulas: [{ tipo: "motes", quantidade: 210 }],
    bloom: { strength: 0.45, radius: 0.6, threshold: 0.8 },
    arco: 0.7,
    coracao: 0,
    exposicao: 1.1,
  },
  /** Floresta de pinheiros na chuva: luz fria azulada, neblina densa, chuva em diagonal. */
  rain_forest: {
    ceu: { zenite: "#27354b", horizonte: "#5f7189", nadir: "#27303c", estrelas: 0, aurora: 0, halo: 0.2 },
    sol: { dir: [-0.35, 0.85, 0.35], cor: "#a9c0ff", forca: 1.6, astro: null, tamanho: 0 },
    contra: { dir: [0.6, 0.3, -0.8], cor: "#4c6a9e", forca: 0.65 },
    ambiente: { cor: "#3e5270", forca: 1.0 },
    hemisferio: { ceu: "#8fa8cc", chao: "#1d2622", forca: 0.8 },
    nevoa: { cor: "#5b6d86", densidade: 0.068 },
    chao: { textura: bloco("podzol_top"), y: -0.04 },
    chuva: { quantidade: 1300, vento: [10.5, -15, 4], cor: "#b9c8dc" },
    neblinaBaixa: { cor: "#8796ab", quantidade: 22, altura: 2.2, opacidade: 0.2, base: -0.2 },
    particulas: [],
    bloom: { strength: 0.5, radius: 0.55, threshold: 0.78 },
    arco: 0.8,
    coracao: 0,
    exposicao: 1.18,
  },
  /** Topo de colina com árvore solitária, neblina branca espessa e folhas ao vento. */
  misty_hill: {
    ceu: { zenite: "#c3ccd5", horizonte: "#eceff2", nadir: "#dfe4e8", estrelas: 0, aurora: 0, halo: 0.45 },
    sol: { dir: [-0.5, 0.45, -0.75], cor: "#fff1dc", forca: 1.7, astro: null, tamanho: 0 },
    contra: { dir: [0.6, 0.35, 0.8], cor: "#b8c6dc", forca: 0.8 },
    ambiente: { cor: "#dfe6ee", forca: 1.05 },
    hemisferio: { ceu: "#f4f6f8", chao: "#7c8a6c", forca: 0.9 },
    nevoa: { cor: "#e1e5e9", densidade: 0.05 },
    // mar de neblina no vale: o topo do morro (y = 4) fica de fora
    neblinaBaixa: { cor: "#f2f4f6", quantidade: 18, altura: 2.4, opacidade: 0.16, base: 0.2 },
    particulas: [{ tipo: "leaves", quantidade: 150 }],
    bloom: { strength: 0.18, radius: 0.5, threshold: 0.95 },
    arco: 0.7,
    coracao: 0,
    exposicao: 1,
  },
  /* ── FolkBalladClip v2: contraste alto, névoa só no horizonte, luz de recorte forte ── */
  mountain_cliff: {
    ceu: { zenite: "#3f73c9", horizonte: "#ffd7a6", nadir: "#6d7f99", estrelas: 0, aurora: 0, halo: 0.8 },
    sol: { dir: [0.75, 0.5, 0.45], cor: "#ffe0ae", forca: 3.6, astro: "sun", tamanho: 20 },
    contra: { dir: [-0.5, 0.5, -1], cor: "#9cc2ff", forca: 2.2 },
    ambiente: { cor: "#7f8fb4", forca: 0.32 },
    hemisferio: { ceu: "#bcd6ff", chao: "#4a3a28", forca: 0.55 },
    nevoa: { cor: "#c9dcef", densidade: 0.0065 },
    chao: { textura: bloco("grass_block_top"), y: VALE_Y },
    particulas: [],
    bloom: { strength: 0.32, radius: 0.5, threshold: 0.95 },
    vento: 0.5,
    sombraRaio: 13,
    arco: 0.8,
    coracao: 0,
    exposicao: 1,
  },
  ivy_wall: {
    ceu: { zenite: "#4a68b4", horizonte: "#ffc98e", nadir: "#7a6a70", estrelas: 0, aurora: 0, halo: 0.9 },
    sol: { dir: [1, 0.42, 0.62], cor: "#ffc98a", forca: 3.8, astro: "sun", tamanho: 22 },
    contra: { dir: [-1, 0.5, -0.4], cor: "#7f9cff", forca: 2.0 },
    ambiente: { cor: "#6a6a8a", forca: 0.3 },
    hemisferio: { ceu: "#c8d4ff", chao: "#3b3226", forca: 0.5 },
    nevoa: { cor: "#e0bc94", densidade: 0.009 },
    chao: { textura: bloco("grass_block_top"), y: -0.03 },
    particulas: [{ tipo: "motes", quantidade: 70 }],
    bloom: { strength: 0.35, radius: 0.5, threshold: 0.93 },
    vento: 0.6,
    sombraRaio: 12,
    arco: 0.8,
    coracao: 0,
    exposicao: 1,
  },
  golden_hall: {
    ceu: { zenite: "#2f3a7e", horizonte: "#ffb347", nadir: "#b8606e", estrelas: 0.1, aurora: 0, halo: 1.4 },
    sol: { dir: [-1, 0.2, -0.36], cor: "#ffb347", forca: 4.4, astro: "sun", tamanho: 32 },
    contra: { dir: [1, 0.4, 0.4], cor: "#6f86ff", forca: 1.9 },
    ambiente: { cor: "#6b4f5a", forca: 0.28 },
    hemisferio: { ceu: "#ffcf8a", chao: "#3a2630", forca: 0.5 },
    nevoa: { cor: "#f0a860", densidade: 0.009 },
    chao: { textura: bloco("grass_block_top"), y: -0.03 },
    particulas: [{ tipo: "motes", quantidade: 120 }],
    bloom: { strength: 0.5, radius: 0.6, threshold: 0.88 },
    vento: 0.4,
    sombraMin: 0.2,
    sombraRaio: 12,
    arco: 1,
    coracao: 0,
    exposicao: 1.05,
  },
  quartz_corridor: {
    ceu: { zenite: "#8fb4e8", horizonte: "#fff1de", nadir: "#d8c4b0", estrelas: 0, aurora: 0, halo: 0.4 },
    sol: { dir: [1, 0.58, 0.18], cor: "#fff0d6", forca: 3.4, astro: null, tamanho: 0 },
    contra: { dir: [0, 0.4, -1], cor: "#ffd6a0", forca: 1.8 },
    ambiente: { cor: "#a89a90", forca: 0.36 },
    hemisferio: { ceu: "#fff5ea", chao: "#5a2a2a", forca: 0.45 },
    nevoa: { cor: "#f3e8dc", densidade: 0.011 },
    particulas: [{ tipo: "motes", quantidade: 90 }],
    bloom: { strength: 0.5, radius: 0.55, threshold: 0.9 },
    sombraRaio: 26,
    arco: 0.5,
    coracao: 0,
    exposicao: 1.05,
  },
  snow_city: {
    ceu: { zenite: "#0b1a3a", horizonte: "#3d5d8f", nadir: "#18264a", estrelas: 0.7, aurora: 0, halo: 0.5 },
    sol: { dir: [-0.4, 0.75, -0.5], cor: "#a8c4ff", forca: 2.3, astro: "moon", tamanho: 14 },
    contra: { dir: [0.5, 0.4, 1], cor: "#ffb46a", forca: 1.7 },
    ambiente: { cor: "#2c406a", forca: 0.45 },
    hemisferio: { ceu: "#6d8fd0", chao: "#1a2238", forca: 0.6 },
    nevoa: { cor: "#1d2c4c", densidade: 0.012 },
    chao: { textura: bloco("snow"), y: -0.03 },
    particulas: [{ tipo: "snow", quantidade: 380 }],
    bloom: { strength: 0.55, radius: 0.55, threshold: 0.88 },
    sombraRaio: 14,
    arco: 0.8,
    coracao: 0,
    exposicao: 1.25,
  },
  rain_lake: {
    ceu: { zenite: "#3f4b5a", horizonte: "#8a96a4", nadir: "#2c343e", estrelas: 0, aurora: 0, halo: 0.25 },
    sol: { dir: [-0.35, 0.8, -0.45], cor: "#c8d6e8", forca: 2.0, astro: null, tamanho: 0 },
    contra: { dir: [0.4, 0.4, 1], cor: "#a8c2e2", forca: 1.9 },
    ambiente: { cor: "#4c5a6c", forca: 0.5 },
    hemisferio: { ceu: "#9aaabb", chao: "#2a2f33", forca: 0.6 },
    nevoa: { cor: "#6f7c8a", densidade: 0.013 },
    agua: { y: -0.25, fundo: "#1e2c3a" },
    chuva: { quantidade: 520, vento: [2.6, -14, 1.2], cor: "#c4d0de" },
    particulas: [],
    bloom: { strength: 0.35, radius: 0.5, threshold: 0.92 },
    sombraRaio: 12,
    arco: 0.6,
    coracao: 0,
    exposicao: 1.15,
  },
  fury_ruins: {
    ceu: { zenite: "#1a0405", horizonte: "#8a2008", nadir: "#200606", estrelas: 0, aurora: 0, halo: 0.9 },
    sol: { dir: [0.8, 0.35, 0.65], cor: "#ff4500", forca: 4.6, astro: null, tamanho: 0 },
    contra: { dir: [-1, 0.4, -0.5], cor: "#ffb347", forca: 2.8 },
    ambiente: { cor: "#3a0f0a", forca: 0.26 },
    hemisferio: { ceu: "#ff6a3a", chao: "#1a0505", forca: 0.42 },
    nevoa: { cor: "#3a0d08", densidade: 0.014 },
    chao: { textura: bloco("coarse_dirt"), y: -0.03 },
    particulas: [{ tipo: "sparks", quantidade: 160 }],
    bloom: { strength: 0.62, radius: 0.6, threshold: 0.82 },
    sombraRaio: 10,
    arco: 0.6,
    coracao: 0,
    exposicao: 1.1,
  },
  rubble_field: {
    ceu: { zenite: "#2c2a38", horizonte: "#9a8268", nadir: "#2a241f", estrelas: 0, aurora: 0, halo: 0.6 },
    sol: { dir: [0.7, 0.4, -0.6], cor: "#ffcf9a", forca: 3.2, astro: "sun", tamanho: 18 },
    contra: { dir: [-0.6, 0.4, 0.8], cor: "#7f9fd0", forca: 2.0 },
    ambiente: { cor: "#4a4550", forca: 0.32 },
    hemisferio: { ceu: "#a8a0b8", chao: "#2a221c", forca: 0.5 },
    nevoa: { cor: "#6d6258", densidade: 0.013 },
    chao: { textura: bloco("coarse_dirt"), y: -0.03 },
    particulas: [{ tipo: "motes", quantidade: 140 }],
    bloom: { strength: 0.38, radius: 0.55, threshold: 0.9 },
    sombraRaio: 12,
    arco: 0.6,
    coracao: 0,
    exposicao: 1.05,
  },
  forest_edge: {
    ceu: { zenite: "#5f86b8", horizonte: "#d2e0e6", nadir: "#5a6a5a", estrelas: 0, aurora: 0, halo: 0.5 },
    sol: { dir: [0.45, 0.85, 0.4], cor: "#fff4e0", forca: 3.2, astro: "sun", tamanho: 16 },
    contra: { dir: [-0.4, 0.5, -1], cor: "#b8d0ff", forca: 1.6 },
    ambiente: { cor: "#5a6a70", forca: 0.36 },
    hemisferio: { ceu: "#cfe0ff", chao: "#2f3a22", forca: 0.6 },
    nevoa: { cor: "#b8c8d0", densidade: 0.008 },
    chao: { textura: bloco("grass_block_top"), y: -0.03 },
    particulas: [],
    bloom: { strength: 0.3, radius: 0.5, threshold: 0.95 },
    vento: 0.7,
    sombraRaio: 16,
    arco: 0.6,
    coracao: 0,
    exposicao: 1,
  },
  canopy: {
    ceu: { zenite: "#6f9be0", horizonte: "#ffe4ee", nadir: "#7a6a70", estrelas: 0, aurora: 0, halo: 0.6 },
    sol: { dir: [0.35, 0.9, 0.3], cor: "#fff0c8", forca: 3.5, astro: "sun", tamanho: 16 },
    contra: { dir: [-0.4, 0.4, -1], cor: "#ffc8e4", forca: 1.8 },
    ambiente: { cor: "#6a5a6a", forca: 0.34 },
    hemisferio: { ceu: "#ffe0f0", chao: "#2e3a24", forca: 0.6 },
    nevoa: { cor: "#e8d8e4", densidade: 0.01 },
    chao: { textura: bloco("podzol_top"), y: -0.03 },
    particulas: [{ tipo: "petals", quantidade: 220 }, { tipo: "leaves", quantidade: 120 }],
    bloom: { strength: 0.35, radius: 0.55, threshold: 0.93 },
    vento: 1.1,
    sombraRaio: 14,
    arco: 0.6,
    coracao: 0,
    exposicao: 1.05,
  },
  forest_floor: {
    ceu: { zenite: "#4a6a8a", horizonte: "#ffd8a8", nadir: "#3a3a2a", estrelas: 0, aurora: 0, halo: 0.8 },
    sol: { dir: [-0.6, 0.45, 0.45], cor: "#ffd8a0", forca: 3.3, astro: "sun", tamanho: 18 },
    contra: { dir: [0.6, 0.4, -0.6], cor: "#ffcf8a", forca: 2.2 },
    ambiente: { cor: "#3a4a3a", forca: 0.3 },
    hemisferio: { ceu: "#c8e0b0", chao: "#202a18", forca: 0.5 },
    nevoa: { cor: "#8aa080", densidade: 0.015 },
    chao: { textura: bloco("podzol_top"), y: -0.03 },
    particulas: [{ tipo: "motes", quantidade: 60 }],
    bloom: { strength: 0.55, radius: 0.55, threshold: 0.85 },
    vento: 0.5,
    sombraRaio: 9,
    arco: 0.6,
    coracao: 0,
    exposicao: 1.05,
  },
  misty_forest: {
    ceu: { zenite: "#3a4658", horizonte: "#8f9cac", nadir: "#2a3038", estrelas: 0, aurora: 0, halo: 0.2 },
    sol: { dir: [-0.35, 0.8, 0.4], cor: "#b8ccff", forca: 2.2, astro: null, tamanho: 0 },
    contra: { dir: [0.6, 0.3, -0.8], cor: "#dfe8ff", forca: 2.4 },
    ambiente: { cor: "#3c4a5c", forca: 0.42 },
    hemisferio: { ceu: "#9fb0c8", chao: "#1c2420", forca: 0.55 },
    nevoa: { cor: "#7f8ea0", densidade: 0.03 },
    chao: { textura: bloco("podzol_top"), y: -0.04 },
    neblinaBaixa: { cor: "#9aa8ba", quantidade: 14, altura: 2.2, opacidade: 0.12, base: -0.2 },
    particulas: [],
    bloom: { strength: 0.5, radius: 0.55, threshold: 0.85 },
    vento: 0.6,
    sombraRaio: 12,
    arco: 0.6,
    coracao: 0,
    exposicao: 1.15,
  },
  clearing_gold: {
    ceu: { zenite: "#3a3f7a", horizonte: "#ffb347", nadir: "#a85a5a", estrelas: 0, aurora: 0, halo: 1.3 },
    sol: { dir: [0.9, 0.28, -0.5], cor: "#ffb347", forca: 4.4, astro: "sun", tamanho: 30 },
    contra: { dir: [-1, 0.4, 0.5], cor: "#ffd08a", forca: 2.4 },
    ambiente: { cor: "#6a4a40", forca: 0.32 },
    hemisferio: { ceu: "#ffcf8a", chao: "#3a2a20", forca: 0.55 },
    nevoa: { cor: "#e8a060", densidade: 0.011 },
    chao: { textura: bloco("grass_block_top"), y: -0.03 },
    particulas: [{ tipo: "motes", quantidade: 130 }],
    bloom: { strength: 0.6, radius: 0.6, threshold: 0.85 },
    vento: 0.5,
    sombraMin: 0.22,
    sombraRaio: 10,
    arco: 0.6,
    coracao: 0,
    exposicao: 1.08,
  },
  clearing_shock: {
    ceu: { zenite: "#070b24", horizonte: "#5a0a1a", nadir: "#0a0610", estrelas: 0.3, aurora: 0, halo: 0.5 },
    sol: { dir: [-0.8, 0.45, 0.4], cor: "#ff2a1a", forca: 3.6, astro: null, tamanho: 0 },
    contra: { dir: [1, 0.4, -0.4], cor: "#3a6aff", forca: 3.4 },
    ambiente: { cor: "#1a1030", forca: 0.3 },
    hemisferio: { ceu: "#3a2a6a", chao: "#100808", forca: 0.45 },
    nevoa: { cor: "#1a0f2a", densidade: 0.014 },
    chao: { textura: bloco("grass_block_top"), y: -0.03 },
    particulas: [],
    bloom: { strength: 0.7, radius: 0.6, threshold: 0.8 },
    vento: 1.2,
    sombraRaio: 10,
    arco: 0.6,
    coracao: 0,
    exposicao: 1.15,
  },
  clearing_cold: {
    ceu: { zenite: "#08121f", horizonte: "#1f4a5a", nadir: "#0a1218", estrelas: 0.6, aurora: 0, halo: 0.4 },
    sol: { dir: [0.3, 0.8, 0.5], cor: "#8fb0ff", forca: 2.6, astro: "moon", tamanho: 12 },
    contra: { dir: [-0.4, 0.4, -1], cor: "#60f0e0", forca: 3.0 },
    ambiente: { cor: "#1a2a40", forca: 0.4 },
    hemisferio: { ceu: "#4a6a9a", chao: "#101820", forca: 0.5 },
    nevoa: { cor: "#1a2a3a", densidade: 0.016 },
    chao: { textura: bloco("grass_block_top"), y: -0.03 },
    particulas: [{ tipo: "fireflies", quantidade: 40 }],
    bloom: { strength: 0.65, radius: 0.6, threshold: 0.82 },
    vento: 0.8,
    sombraRaio: 10,
    arco: 0.6,
    coracao: 0,
    exposicao: 1.2,
  },
  clearing_dawn: {
    ceu: { zenite: "#4a5f8a", horizonte: "#f2c8b0", nadir: "#5a5a6a", estrelas: 0.05, aurora: 0, halo: 0.9 },
    sol: { dir: [-0.6, 0.25, -0.8], cor: "#cfe0ff", forca: 2.8, astro: "sun", tamanho: 22 },
    contra: { dir: [0.6, 0.4, 0.8], cor: "#ffd6c0", forca: 1.8 },
    ambiente: { cor: "#50607a", forca: 0.42 },
    hemisferio: { ceu: "#b8c8e0", chao: "#2a3040", forca: 0.55 },
    nevoa: { cor: "#a8b4c4", densidade: 0.02 },
    chao: { textura: bloco("grass_block_top"), y: -0.03 },
    neblinaBaixa: { cor: "#dfe5ec", quantidade: 16, altura: 2.4, opacidade: 0.13, base: -0.2 },
    particulas: [{ tipo: "leaves", quantidade: 70 }],
    bloom: { strength: 0.6, radius: 0.6, threshold: 0.85 },
    vento: 0.7,
    sombraRaio: 14,
    arco: 0.6,
    coracao: 0,
    exposicao: 1.08,
  },
};

/** Onde o casal fica em cada cenário. `room` (0 a 2) só vale na maquete. */
export function anchorsFor(preset: EnvironmentPreset, room = 2): StageAnchors {
  switch (preset) {
    case "sunset_lake":
      return { stage: [0, 0, 1.6], seat: { position: [0, 0, 4.5], yaw: 0 }, walk: { from: [-1.6, 0, -2.8], to: [1.2, 0, 3.4] } };
    case "snow_aurora":
      return { stage: [1.3, 0, 3.4], seat: { position: [0, 1, -0.5], yaw: 0 }, walk: { from: [3.6, 0, -3], to: [1.4, 0, 4.6] } };
    case "cherry_island":
      return { stage: [0, 0, 1.8], seat: { position: [0, 0, 5.5], yaw: 0 }, walk: { from: [-1.4, 0, -2.6], to: [1.2, 0, 4.2] } };
    case "aquarium_underwater":
      return { stage: [0, 0, 1.4], seat: { position: [0, 1, -0.5], yaw: 0 }, walk: { from: [3, 0, -3.6], to: [1, 0, 4.6] } };
    case "diorama_rooms": {
      const y = DIORAMA_FLOORS[Math.min(2, Math.max(0, Math.round(room)))];
      return { stage: [0, y, -2.3], seat: { position: [0, y, -0.5], yaw: 0 }, walk: { from: [-2.8, y, -2.4], to: [2.8, y, -1.9] } };
    }
    case "golden_lake":
      return { stage: [0.4, 0, 3.4], seat: { position: [0, 0, 4.5], yaw: 0 }, walk: { from: [-0.4, 0, 0.4], to: [0.6, 0, 3.8] } };
    case "stone_ruins":
      return { stage: [0, 0, 0.85], seat: { position: [-3, 1, 3.5], yaw: 0 }, walk: { from: [0, 0, -5], to: [0, 0, 3.5] } };
    case "rain_forest":
      return { stage: pontoDaTrilha(12), seat: { position: pontoDaTrilha(12), yaw: rumoDaTrilha(12) }, walk: { from: pontoDaTrilha(3), to: pontoDaTrilha(30) } };
    case "misty_hill": {
      const y = topoDoMorro(0, 0);
      return { stage: [0, y, 0.5], seat: { position: [0, y, 0.5], yaw: Math.PI }, walk: { from: [SAIDA_DO_MORRO.de[0], y, SAIDA_DO_MORRO.de[2]], to: [0, y, 3] } };
    }
    default:
      // cenários do FolkBalladClip v2: o clipe marca cada personagem por conta própria
      return { stage: [0, 0, 0], seat: { position: [0, 0, 0], yaw: 0 }, walk: { from: [-1, 0, 0], to: [1, 0, 0] } };
  }
}

/** O que a câmera precisa saber do cenário. */
export function cameraHintsFor(preset: EnvironmentPreset, room = 2) {
  const diorama = preset === "diorama_rooms";
  return {
    orbitArc: AMBIENTES[preset].arco,
    /** altura de onde a câmera `vertical_pan` parte até chegar no casal */
    panFromY: diorama ? DIORAMA_FLOORS[0] + 1.6 : preset === "aquarium_underwater" ? 9 : 11,
    /** a maquete é vista sempre de frente e de longe o bastante para caber o cômodo */
    frontal: diorama,
    room,
  };
}

/* ───────────────────────── Céu ───────────────────────── */

const CEU_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const CEU_FRAG = /* glsl */ `
uniform vec3 uZenite, uHorizonte, uNadir, uSolDir, uSolCor;
uniform float uEstrelas, uAurora, uHalo, uTempo, uPulso;
varying vec3 vDir;
float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 cor = h > 0.0
    ? mix(uHorizonte, uZenite, pow(clamp(h * 1.35, 0.0, 1.0), 0.6))
    : mix(uHorizonte, uNadir, pow(clamp(-h * 2.2, 0.0, 1.0), 0.7));
  float s = max(dot(d, normalize(uSolDir)), 0.0);
  cor += uSolCor * (pow(s, 5.0) * 0.22 + pow(s, 48.0) * 0.55) * uHalo;
  // estrelas em grade (quadradinhas, como pixel art)
  float r = hash(floor(d * 360.0));
  float estrela = step(0.9986, r) * smoothstep(0.03, 0.3, h);
  cor += vec3(estrela * (0.55 + 0.45 * sin(uTempo * 2.2 + r * 900.0))) * uEstrelas;
  // aurora: cortinas em degraus
  if (uAurora > 0.0 && h > 0.04) {
    float az = floor(atan(d.x, -d.z) * 110.0) / 110.0;
    float hq = floor(h * 90.0) / 90.0;
    float onda = sin(az * 2.6 + uTempo * 0.22) * 0.11 + sin(az * 6.3 - uTempo * 0.35) * 0.05;
    float faixa = hq - 0.3 - onda;
    float cortina = exp(-faixa * faixa * 38.0) + 0.55 * exp(-(faixa - 0.2) * (faixa - 0.2) * 60.0);
    float raios = 0.5 + 0.5 * sin(az * 46.0 + sin(uTempo * 0.5 + az * 4.0) * 2.5);
    vec3 tom = mix(vec3(0.16, 1.0, 0.62), vec3(0.62, 0.36, 1.0), smoothstep(-0.05, 0.3, faixa));
    cor += tom * cortina * raios * uAurora * (0.5 + uPulso * 0.25) * smoothstep(0.04, 0.2, h);
  }
  gl_FragColor = vec4(cor, 1.0);
  #include <colorspace_fragment>
}`;

const geoCeu = new THREE.SphereGeometry(190, 48, 24);

const Ceu: React.FC<{ amb: Ambiente; tempo: number; pulso: number }> = ({ amb, tempo, pulso }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: CEU_VERT,
        fragmentShader: CEU_FRAG,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uZenite: { value: new THREE.Color(amb.ceu.zenite) },
          uHorizonte: { value: new THREE.Color(amb.ceu.horizonte) },
          uNadir: { value: new THREE.Color(amb.ceu.nadir) },
          uSolDir: { value: new THREE.Vector3(...amb.sol.dir).normalize() },
          uSolCor: { value: new THREE.Color(amb.sol.cor) },
          uEstrelas: { value: amb.ceu.estrelas },
          uAurora: { value: amb.ceu.aurora },
          uHalo: { value: amb.ceu.halo },
          uTempo: { value: 0 },
          uPulso: { value: 0 },
        },
      }),
    [amb],
  );
  mat.uniforms.uTempo.value = tempo;
  mat.uniforms.uPulso.value = pulso;
  const astro = useMemo(() => {
    if (!amb.sol.astro) return null;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: voxelTexture(CEU_ASTROS[amb.sol.astro]),
        blending: THREE.AdditiveBlending,
        fog: false,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    const d = new THREE.Vector3(...amb.sol.dir).normalize().multiplyScalar(170);
    sprite.position.copy(d);
    sprite.scale.set(amb.sol.tamanho, amb.sol.tamanho, 1);
    sprite.renderOrder = -1;
    return sprite;
  }, [amb]);
  return (
    <>
      <mesh geometry={geoCeu} material={mat} renderOrder={-2} frustumCulled={false} />
      {astro ? <primitive object={astro} /> : null}
    </>
  );
};

/* ───────────────────────── Água ───────────────────────── */

const AGUA_VERT = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
varying vec3 vMundo;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vMundo = w.xyz;
  vec4 mvPosition = viewMatrix * w;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const AGUA_FRAG = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform sampler2D uMapa;
uniform float uTempo;
uniform vec3 uSolDir, uSolCor, uFundo, uCeu;
varying vec3 vMundo;
float ondas(vec2 p) {
  return sin(p.x * 1.3 + uTempo * 1.1) * 0.5 + sin(p.y * 1.7 - uTempo * 0.9) * 0.5
       + sin((p.x + p.y) * 0.6 + uTempo * 0.6) + sin(p.x * 3.7 - p.y * 2.9 + uTempo * 1.7) * 0.3;
}
void main() {
  // ondas em degraus de 1/8 de bloco: o reflexo sai "pixelado"
  vec2 p = floor(vMundo.xz * 8.0) / 8.0;
  float e = 0.125;
  float h0 = ondas(p);
  vec3 n = normalize(vec3(-(ondas(p + vec2(e, 0.0)) - h0) / e * 0.07, 1.0, -(ondas(p + vec2(0.0, e)) - h0) / e * 0.07));
  vec3 V = normalize(cameraPosition - vMundo);
  float fresnel = pow(1.0 - max(dot(n, V), 0.0), 3.0);
  float estampa = texture2D(uMapa, vMundo.xz).g;
  vec3 cor = mix(uFundo * (0.5 + estampa * 0.9), uCeu, clamp(fresnel * 0.9 + 0.06, 0.0, 1.0));
  // reflexo especular do sol
  float sp = max(dot(reflect(-normalize(uSolDir), n), V), 0.0);
  cor += uSolCor * (pow(sp, 220.0) * 3.2 + pow(sp, 28.0) * 0.4);
  gl_FragColor = vec4(cor, 0.94);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

const geoPlano = (() => {
  const g = new THREE.PlaneGeometry(420, 420);
  g.rotateX(-Math.PI / 2);
  return g;
})();

const Agua: React.FC<{ amb: Ambiente; tempo: number }> = ({ amb, tempo }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: AGUA_VERT,
        fragmentShader: AGUA_FRAG,
        transparent: true,
        fog: true,
        uniforms: {
          ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
          uMapa: { value: null },
          uTempo: { value: 0 },
          uSolDir: { value: new THREE.Vector3(...amb.sol.dir).normalize() },
          uSolCor: { value: new THREE.Color(amb.sol.cor) },
          uFundo: { value: new THREE.Color(amb.agua!.fundo) },
          uCeu: { value: new THREE.Color(amb.ceu.horizonte) },
        },
      }),
    [amb],
  );
  mat.uniforms.uTempo.value = tempo;
  mat.uniforms.uMapa.value = voxelTexture(bloco("water_still"), Math.floor(tempo * 8), true);
  return <mesh geometry={geoPlano} material={mat} position={[0, amb.agua!.y, 0]} />;
};

const Chao: React.FC<{ textura: string; y: number }> = ({ textura, y }) => {
  const mat = useMemo(() => {
    const map = voxelTexture(textura, 0, true).clone();
    map.repeat.set(420, 420);
    map.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map, roughness: 0.95, color: tintaDe(textura) });
  }, [textura]);
  return <mesh geometry={geoPlano} material={mat} position={[0, y, 0]} receiveShadow />;
};

/* ───────────────────────── Partículas ───────────────────────── */

type DefParticula = {
  texturas: string[];
  tamanho: number;
  cor: string;
  brilha: boolean;
  caixa: V3;
  /** posição de uma partícula (dentro da caixa, relativa ao centro) */
  mover: (r: number[], t: number, caixa: V3) => V3;
};

const volta = (v: number, m: number) => ((v % m) + m) % m;

const DEFS_PARTICULA: Record<TipoParticula, DefParticula> = {
  petals: {
    texturas: ["cherry_0", "cherry_4", "cherry_8"],
    tamanho: 0.42,
    cor: "#ffffff",
    brilha: false,
    caixa: [26, 13, 20],
    mover: (r, t, c) => [
      (r[0] - 0.5) * c[0] + Math.sin(t * (0.5 + r[3]) + r[4] * 6.3) * 0.9 + t * 0.25,
      c[1] - volta(r[1] * c[1] + t * (0.7 + r[3] * 0.6), c[1]),
      (r[2] - 0.5) * c[2] + Math.cos(t * (0.4 + r[4]) + r[3] * 6.3) * 0.6,
    ],
  },
  snow: {
    texturas: ["generic_0"],
    tamanho: 0.3,
    cor: "#ffffff",
    brilha: false,
    caixa: [34, 16, 30],
    mover: (r, t, c) => [
      (r[0] - 0.5) * c[0] + Math.sin(t * (0.3 + r[3] * 0.5) + r[4] * 6.3) * 0.7,
      c[1] - volta(r[1] * c[1] + t * (0.9 + r[3] * 0.9), c[1]),
      (r[2] - 0.5) * c[2] + Math.cos(t * 0.3 + r[3] * 6.3) * 0.5,
    ],
  },
  bubbles: {
    texturas: ["bubble"],
    tamanho: 0.34,
    cor: "#d8f6ff",
    brilha: false,
    caixa: [24, 12, 18],
    mover: (r, t, c) => [
      (r[0] - 0.5) * c[0] + Math.sin(t * (1.2 + r[3]) + r[4] * 6.3) * 0.22,
      volta(r[1] * c[1] + t * (0.9 + r[3] * 1.1), c[1]),
      (r[2] - 0.5) * c[2] + Math.cos(t * (1 + r[4]) + r[3] * 6.3) * 0.22,
    ],
  },
  fireflies: {
    texturas: ["firefly"],
    tamanho: 0.5,
    cor: "#ffe9a0",
    brilha: true,
    caixa: [20, 3.4, 12],
    mover: (r, t, c) => [
      (r[0] - 0.5) * c[0] + Math.sin(t * (0.25 + r[3] * 0.4) + r[4] * 6.3) * 1.6,
      0.35 + r[1] * c[1] + Math.sin(t * (0.6 + r[4]) + r[3] * 6.3) * 0.35,
      (r[2] - 0.5) * c[2] + Math.cos(t * (0.2 + r[4] * 0.4) + r[3] * 6.3) * 1.6,
    ],
  },
  embers: {
    texturas: ["flame"],
    tamanho: 0.26,
    cor: "#ffb060",
    brilha: true,
    caixa: [0.7, 3.2, 0.7],
    mover: (r, t, c) => {
      const y = volta(r[1] * c[1] + t * (0.8 + r[3] * 0.8), c[1]);
      return [(r[0] - 0.5) * c[0] + Math.sin(t * 2 + r[4] * 6.3) * 0.12 * y, 0.4 + y, (r[2] - 0.5) * c[2] + Math.cos(t * 1.7 + r[3] * 6.3) * 0.12 * y];
    },
  },
  /** poeira dourada subindo devagar, balançando */
  motes: {
    texturas: ["glow", "generic_0"],
    tamanho: 0.25,
    cor: "#ffcf73",
    brilha: true,
    caixa: [18, 7, 14],
    mover: (r, t, c) => [
      (r[0] - 0.5) * c[0] + Math.sin(t * (0.35 + r[3] * 0.4) + r[4] * 6.3) * 0.6,
      volta(r[1] * c[1] + t * (0.28 + r[3] * 0.36), c[1]),
      (r[2] - 0.5) * c[2] + Math.cos(t * (0.3 + r[4] * 0.3) + r[3] * 6.3) * 0.6,
    ],
  },
  /** faíscas subindo rápido em volta do foco, tremulando */
  sparks: {
    texturas: ["flame", "glow"],
    tamanho: 0.2,
    cor: "#ff8a3a",
    brilha: true,
    caixa: [9, 6, 9],
    mover: (r, t, c) => {
      const y = volta(r[1] * c[1] + t * (1.6 + r[3] * 1.8), c[1]);
      return [
        (r[0] - 0.5) * c[0] + Math.sin(t * (3 + r[4] * 3) + r[3] * 6.3) * 0.18 * (0.4 + y * 0.3),
        y,
        (r[2] - 0.5) * c[2] + Math.cos(t * (2.6 + r[3] * 3) + r[4] * 6.3) * 0.18 * (0.4 + y * 0.3),
      ];
    },
  },
  /** folhas carregadas pelo vento (+X), rodopiando */
  leaves: {
    texturas: ["leaf_0", "leaf_4", "leaf_8"],
    tamanho: 0.34,
    cor: "#8fae55",
    brilha: false,
    caixa: [36, 9, 28],
    mover: (r, t, c) => [
      volta(r[0] * c[0] + t * (2.4 + r[3] * 1.8), c[0]) - c[0] / 2,
      0.4 + r[1] * c[1] + Math.sin(t * (1.4 + r[4]) + r[3] * 6.3) * 0.7,
      (r[2] - 0.5) * c[2] + Math.cos(t * (0.9 + r[3]) + r[4] * 6.3) * 0.9,
    ],
  },
};

/* ───────────────────────── Chuva e neblina baixa ───────────────────────── */

const geoGota = new THREE.BoxGeometry(0.022, 0.6, 0.022);

/**
 * Chuva em diagonal: gotas finas presas ao mundo (não andam junto com a câmera),
 * dentro de uma caixa que acompanha o `centro` e se repete nas bordas.
 */
const Chuva: React.FC<{ quantidade: number; vento: V3; cor: string; centro: V3; tempo: number; camera?: V3 }> = ({
  quantidade,
  vento,
  cor,
  centro,
  tempo,
  camera,
}) => {
  const { malha, sementes } = useMemo(() => {
    const rnd = sorteio(9001 + quantidade);
    const mat = new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.42, depthWrite: false, fog: true });
    const m = new THREE.InstancedMesh(geoGota, mat, quantidade);
    m.frustumCulled = false;
    return { malha: m, sementes: Array.from({ length: quantidade }, () => [rnd(), rnd(), rnd(), rnd()]) };
  }, [quantidade, cor]);
  const caixa: V3 = [30, 16, 30];
  const dir = new THREE.Vector3(...vento).normalize();
  const giro = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().negate());
  const esc = new THREE.Vector3(1, 1, 1);
  const pos = new THREE.Vector3();
  const mat4 = new THREE.Matrix4();
  // janela da caixa no mundo, em volta do centro
  const x0 = centro[0] - caixa[0] / 2;
  const z0 = centro[2] - caixa[2] / 2;
  sementes.forEach((r, i) => {
    const v = 0.85 + r[3] * 0.3;
    const queda = tempo * -vento[1] * v;
    const yRel = caixa[1] - volta(r[1] * caixa[1] + queda, caixa[1]);
    // anda em x/z na mesma proporção da queda: a gota desce na diagonal
    const wx = r[0] * caixa[0] * 4 + (queda * vento[0]) / -vento[1];
    const wz = r[2] * caixa[2] * 4 + (queda * vento[2]) / -vento[1];
    pos.set(x0 + volta(wx - x0, caixa[0]), centro[1] - 1 + yRel, z0 + volta(wz - z0, caixa[2]));
    // gota colada na lente vira uma barra branca enorme: some perto da câmera
    const perto = camera ? Math.hypot(pos.x - camera[0], pos.y - camera[1], pos.z - camera[2]) : 99;
    esc.setScalar(perto < 1.6 ? 0 : perto < 2.6 ? (perto - 1.6) : 1);
    malha.setMatrixAt(i, mat4.compose(pos, giro, esc));
  });
  malha.instanceMatrix.needsUpdate = true;
  return <primitive object={malha} />;
};

let texturaDeNevoa: THREE.Texture | null = null;
/** Mancha redonda e macia (gerada uma vez) para os bancos de neblina. */
function nevoaMacia(): THREE.Texture {
  if (texturaDeNevoa) return texturaDeNevoa;
  const tela = document.createElement("canvas");
  tela.width = tela.height = 128;
  const ctx = tela.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.45, "rgba(255,255,255,0.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  texturaDeNevoa = new THREE.CanvasTexture(tela);
  texturaDeNevoa.colorSpace = THREE.SRGBColorSpace;
  return texturaDeNevoa;
}

/** Bancos de neblina rente ao chão, derivando devagar com o vento. */
const NeblinaBaixa: React.FC<{ cor: string; quantidade: number; altura: number; opacidade: number; centro: V3; tempo: number }> = ({
  cor,
  quantidade,
  altura,
  opacidade,
  centro,
  tempo,
}) => {
  const bancos = useMemo(() => {
    const rnd = sorteio(4242 + quantidade);
    return Array.from({ length: quantidade }, () => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: nevoaMacia(), color: cor, transparent: true, opacity: opacidade, depthWrite: false, fog: true }),
      );
      const tamanho = 9 + rnd() * 9;
      s.scale.set(tamanho * 1.6, tamanho * 0.55, 1);
      return { s, r: [rnd(), rnd(), rnd(), rnd()] };
    });
  }, [cor, quantidade, opacidade]);
  const L = 44;
  bancos.forEach(({ s, r }) => {
    const wx = r[0] * L * 3 + tempo * (0.35 + r[3] * 0.3);
    const wz = r[2] * L * 3;
    s.position.set(centro[0] - L / 2 + volta(wx - (centro[0] - L / 2), L), centro[1] + r[1] * altura, centro[2] - L / 2 + volta(wz - (centro[2] - L / 2), L));
  });
  return (
    <>
      {bancos.map(({ s }, i) => (
        <primitive key={i} object={s} />
      ))}
    </>
  );
};

const Particulas: React.FC<{ tipo: TipoParticula; quantidade: number; centro: V3; tempo: number; pulso: number }> = ({
  tipo,
  quantidade,
  centro,
  tempo,
  pulso,
}) => {
  const def = DEFS_PARTICULA[tipo];
  const grupos = useMemo(() => {
    const rnd = sorteio(tipo.length * 131 + quantidade);
    return def.texturas.map((nome) => {
      const n = Math.ceil(quantidade / def.texturas.length);
      const sementes = Array.from({ length: n }, () => [rnd(), rnd(), rnd(), rnd(), rnd()]);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const mat = new THREE.PointsMaterial({
        map: voxelTexture(particula(nome)),
        color: def.cor,
        size: def.tamanho,
        sizeAttenuation: true,
        transparent: true,
        alphaTest: 0.2,
        depthWrite: false,
        blending: def.brilha ? THREE.AdditiveBlending : THREE.NormalBlending,
        toneMapped: !def.brilha,
      });
      const pontos = new THREE.Points(geo, mat);
      pontos.frustumCulled = false;
      return { pontos, sementes, geo, mat };
    });
  }, [def, quantidade, tipo]);
  grupos.forEach(({ sementes, geo, mat }) => {
    const pos = geo.getAttribute("position") as THREE.BufferAttribute;
    sementes.forEach((r, i) => {
      const p = def.mover(r, tempo, def.caixa);
      pos.setXYZ(i, centro[0] + p[0], centro[1] + p[1], centro[2] + p[2]);
    });
    pos.needsUpdate = true;
    if (def.brilha) mat.opacity = 0.75 + pulso * 0.25;
  });
  return (
    <>
      {grupos.map((g, i) => (
        <primitive key={i} object={g.pontos} />
      ))}
    </>
  );
};

/* ───────────────────────── Fogueira ───────────────────────── */

const Fogo: React.FC<{ posicao: V3; tempo: number }> = ({ posicao, tempo }) => {
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ alphaTest: 0.3, side: THREE.DoubleSide, toneMapped: false, fog: false }),
    [],
  );
  mat.map = voxelTexture(bloco("campfire_fire"), Math.floor(tempo * 10));
  return <mesh geometry={geoCruz} material={mat} position={[posicao[0], posicao[1] + 0.2, posicao[2]]} scale={[0.95, 1.05, 0.95]} />;
};

/* ───────────────────────── Coração de flores (câmera de cima) ───────────────────────── */

/** Anel em forma de coração feito de tapetes e pétalas, em volta do casal. */
export const HeartRing: React.FC<{ center: V3; scale?: number }> = ({ center, scale = 1 }) => {
  const { anel, petalas } = useMemo(() => {
    const anel: V3[] = [];
    const rosa: V3[] = [];
    const petalas: V3[] = [];
    for (let x = -5; x <= 5; x += 0.5)
      for (let z = -5; z <= 5; z += 0.5) {
        const hx = x / 3.3;
        const hy = -z / 3.3 + 0.15;
        if (!dentroDoCoracao(hx, hy)) continue;
        const miolo = dentroDoCoracao(hx * 1.22, (hy - 0.05) * 1.22 + 0.05);
        if (!miolo) (acaso(x * 2, z * 2, 3) < 0.5 ? anel : rosa).push([x, 0, z]);
        else if (acaso(x * 2, z * 2, 8) < 0.16 && Math.hypot(x, z) > 1.7) petalas.push([x, 0.01, z]);
      }
    const meio = caixaDeAltura(0.0625, false).clone().scale(0.5, 1, 0.5);
    return { anel: [instanciar(meio, anel, false), instanciar(meio, rosa, false)], petalas: instanciar(geoChao, petalas, false) };
  }, []);
  anel[0].material = materiaisDoBloco("carpet_red", 0);
  anel[1].material = materiaisDoBloco("carpet_pink", 0);
  petalas.material = materialDaPlanta("pink_petals", 0);
  return (
    <group position={center} scale={[scale, 1, scale]}>
      <primitive object={anel[0]} />
      <primitive object={anel[1]} />
      <primitive object={petalas} />
    </group>
  );
};

/* ───────────────────────── Luz principal com sombra ───────────────────────── */

const Sol: React.FC<{ amb: Ambiente; foco: V3; forca: number }> = ({ amb, foco, forca }) => {
  const raio = amb.sombraRaio ?? 17;
  const luz = useMemo(() => {
    const l = new THREE.DirectionalLight();
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera;
    c.left = -17;
    c.right = 17;
    c.top = 17;
    c.bottom = -17;
    c.near = 1;
    c.far = 130;
    c.updateProjectionMatrix();
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 0.04;
    l.shadow.radius = 4; // borda da sombra suave
    return l;
  }, []);
  const c = luz.shadow.camera;
  if (c.right !== raio) {
    c.left = c.bottom = -raio;
    c.right = c.top = raio;
    c.updateProjectionMatrix();
  }
  const d = new THREE.Vector3(...amb.sol.dir).normalize();
  // sol muito baixo estica demais a sombra: a luz de sombra nunca desce de ~17 graus
  const minimo = amb.sombraMin ?? 0.3;
  if (d.y < minimo) d.setY(minimo).normalize();
  luz.color.set(amb.sol.cor);
  luz.intensity = forca;
  luz.position.set(foco[0] + d.x * 60, foco[1] + d.y * 60, foco[2] + d.z * 60);
  luz.target.position.set(foco[0], foco[1], foco[2]);
  luz.target.updateMatrixWorld();
  return (
    <>
      <primitive object={luz} />
      <primitive object={luz.target} />
    </>
  );
};

/* ───────────────────────── Componente ───────────────────────── */

export type VoxelEnvironmentProps = {
  preset: EnvironmentPreset;
  /** segundos (anima água, fogo, partículas, aurora) */
  time: number;
  /** pulso da batida, 0 a 1: faz luzes e aurora respirarem com a música */
  beat?: number;
  /** ponto que a luz de sombra e as partículas acompanham (o casal) */
  focus?: V3;
  /** multiplica a luz principal (para escurecer/clarear um trecho da música) */
  lightScale?: number;
  /** multiplica a densidade da névoa */
  fogScale?: number;
  /** posição da câmera (a chuva não passa colada na lente; a luz de recorte vem do lado oposto) */
  camera?: V3;
  /** multiplica a luz de recorte */
  rimScale?: number;
};

export const VoxelEnvironment: React.FC<VoxelEnvironmentProps> = ({
  preset,
  time,
  beat = 0,
  focus = [0, 0, 0],
  lightScale = 1,
  fogScale = 1,
  camera,
  rimScale = 1,
}) => {
  const amb = AMBIENTES[preset];
  const cena = useMemo(() => construir(preset), [preset]);
  VENTO.uTempoV.value = time;
  VENTO.uVento.value = amb.vento ?? 0;
  // luz de recorte: com a câmera conhecida, vem de trás do foco na direção dela (contorna a silhueta)
  const recorte = useMemo(() => new THREE.DirectionalLight(), []);
  recorte.color.set(amb.contra.cor);
  recorte.intensity = amb.contra.forca * rimScale;
  if (camera) {
    const dx = focus[0] - camera[0];
    const dz = focus[2] - camera[2];
    const n = Math.hypot(dx, dz) || 1;
    recorte.position.set(focus[0] + (dx / n) * 20, focus[1] + 9, focus[2] + (dz / n) * 20);
  } else {
    recorte.position.set(focus[0] + amb.contra.dir[0] * 20, focus[1] + amb.contra.dir[1] * 20, focus[2] + amb.contra.dir[2] * 20);
  }
  recorte.target.position.set(focus[0], focus[1] + 1, focus[2]);
  recorte.target.updateMatrixWorld();
  const quadro = Math.floor(time * 6);
  const brilho = 1 + beat * 0.45;
  const tremor = 0.86 + 0.09 * Math.sin(time * 11.3) + 0.05 * Math.sin(time * 23.7 + 1.3);
  return (
    <>
      <fogExp2 attach="fog" args={[amb.nevoa.cor, amb.nevoa.densidade * fogScale]} />
      <Ceu amb={amb} tempo={time} pulso={beat} />
      <ambientLight color={amb.ambiente.cor} intensity={amb.ambiente.forca} />
      <hemisphereLight args={[amb.hemisferio.ceu, amb.hemisferio.chao, amb.hemisferio.forca]} />
      <Sol amb={amb} foco={focus} forca={amb.sol.forca * lightScale} />
      <primitive object={recorte} />
      <primitive object={recorte.target} />
      {cena.pontos.map((p, i) => (
        <pointLight
          key={i}
          position={p.posicao}
          color={p.cor}
          intensity={
            p.forca *
            (cena.fogueira ? tremor : p.tremula ? 0.88 + 0.08 * Math.sin(time * 9.7 + i * 2.1) + 0.04 * Math.sin(time * 21.3 + i) : 1) *
            (0.85 + beat * 0.4)
          }
          distance={p.alcance}
          decay={1.6}
        />
      ))}
      {cena.blocos.map(([nome, posicoes]) => (
        <CampoDeBlocos key={nome} nome={nome} posicoes={posicoes} quadro={quadro} brilho={brilho} />
      ))}
      {cena.plantas.map(([chave, posicoes]) => (
        <CampoDePlantas key={chave} chave={chave} posicoes={posicoes} quadro={quadro} />
      ))}
      {amb.agua ? <Agua amb={amb} tempo={time} /> : null}
      {amb.chao ? <Chao textura={amb.chao.textura} y={amb.chao.y} /> : null}
      {cena.fogueira ? <Fogo posicao={cena.fogueira.posicao} tempo={time} /> : null}
      {amb.particulas.map((p) => (
        <Particulas
          key={p.tipo}
          tipo={p.tipo}
          quantidade={p.quantidade}
          centro={p.tipo === "embers" && cena.fogueira ? cena.fogueira.posicao : [focus[0], Math.max(0, focus[1] - 1), focus[2]]}
          tempo={time}
          pulso={beat}
        />
      ))}
      {amb.chuva ? <Chuva {...amb.chuva} centro={focus} tempo={time} camera={camera} /> : null}
      {amb.neblinaBaixa ? (
        <NeblinaBaixa
          {...amb.neblinaBaixa}
          centro={[focus[0], amb.neblinaBaixa.base ?? Math.max(0, focus[1] - 1.5), focus[2]]}
          tempo={time}
        />
      ) : null}
    </>
  );
};

/** Bloom que combina com o cenário (para o VoxelBloom). */
export const bloomFor = (preset: EnvironmentPreset) => AMBIENTES[preset].bloom ?? BLOOM_PADRAO;

/** Tamanho do coração de flores neste cenário (0 = não desenhar). */
export const heartScaleFor = (preset: EnvironmentPreset) => AMBIENTES[preset].coracao;
export const exposureFor = (preset: EnvironmentPreset) => AMBIENTES[preset].exposicao;
export const fogColorFor = (preset: EnvironmentPreset) => AMBIENTES[preset].nevoa.cor;
