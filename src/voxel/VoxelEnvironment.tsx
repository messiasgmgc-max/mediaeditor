import React, { useMemo } from "react";
import * as THREE from "three";
import { Camada, bloco, particula, tintaDe, voxelComposite, voxelFrames, voxelTexture } from "./assets";
import { dentroDoCoracao, sorteio } from "./geometry";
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
  | "diorama_rooms";

export const ENVIRONMENT_PRESETS: EnvironmentPreset[] = [
  "sunset_lake",
  "snow_aurora",
  "cherry_island",
  "aquarium_underwater",
  "diorama_rooms",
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
};

const GRAMA = tintaDe(bloco("grass_block_top"));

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
};

/** Plantas em "X" (duas placas cruzadas) e placas deitadas no chão. */
const PLANTAS = {
  cross: [
    "short_grass", "poppy", "dandelion", "oxeye_daisy", "cornflower", "azure_bluet", "allium", "pink_tulip",
    "tube_coral", "brain_coral", "bubble_coral", "kelp_plant", "kelp", "seagrass",
  ],
  flat: ["pink_petals", "lily_pad"],
};

const PARTICULAS = ["cherry_0", "cherry_4", "cherry_8", "bubble", "firefly", "flame", "generic_0", "heart"];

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
    ...PARTICULAS.map(particula),
    bloco("water_still"),
    bloco("campfire_fire"),
    CEU_ASTROS.sun,
    CEU_ASTROS.moon,
  ]),
].filter((c): c is string => Boolean(c));

const caixas = new Map<number, THREE.BoxGeometry>();
function caixaDeAltura(h: number): THREE.BoxGeometry {
  let g = caixas.get(h);
  if (!g) {
    g = new THREE.BoxGeometry(1, h, 1);
    g.translate(0, h / 2, 0); // a base do bloco fica na origem
    caixas.set(h, g);
  }
  return g;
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
  const mat = (caminho: string | undefined, mix?: Camada[]) => {
    const id = mix ? `mix:${nome}` : caminho!;
    let m = feito.get(id);
    if (!m) {
      const map = mix ? voxelComposite(`lado:${nome}`, mix) : voxelTexture(caminho!, q);
      m = new THREE.MeshStandardMaterial({
        map,
        color: def.tint ?? (mix ? "#ffffff" : tintaDe(caminho!)),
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
      feito.set(id, m);
    }
    return m;
  };
  const s = mat(lado, def.sideMix);
  const mats = [s, s, mat(def.top ?? def.all ?? lado), mat(def.bottom ?? def.top ?? def.all ?? lado), def.front ? mat(def.front) : s, s];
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
  const malha = useMemo(() => instanciar(caixaDeAltura(def.height ?? 1), posicoes, nome !== "cloud"), [def.height, nome, posicoes]);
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

const matsDePlanta = new Map<string, THREE.MeshStandardMaterial>();
function materialDaPlanta(nome: string, quadro: number): THREE.MeshStandardMaterial {
  const caminho = bloco(nome);
  const q = quadro % voxelFrames(caminho);
  const chave = `${nome}#${q}`;
  let m = matsDePlanta.get(chave);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      map: voxelTexture(caminho, q),
      color: tintaDe(caminho),
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      roughness: 1,
    });
    matsDePlanta.set(chave, m);
  }
  return m;
}

const CampoDePlantas: React.FC<{ chave: string; posicoes: V3[]; quadro: number }> = ({ chave, posicoes, quadro }) => {
  const [tipo, nome] = chave.split(":");
  const malha = useMemo(() => {
    const m = instanciar(tipo === "flat" ? geoChao : geoCruz, posicoes, false);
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
  planta(tipo: "cross" | "flat", nome: string, x: number, l: number, z: number) {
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

  pinheiro(x: number, l: number, z: number, h: number) {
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
  /** luzes pontuais quentes/frias do cenário */
  pontos: Array<{ posicao: V3; cor: string; forca: number; alcance: number }>;
};

/** y do piso de cada cômodo da maquete. */
export const DIORAMA_FLOORS = [1, 6, 11];

function construir(preset: EnvironmentPreset): Cena3D {
  const m = new Mundo();
  const rnd = sorteio(preset.length * 977 + 13);
  const pontos: Cena3D["pontos"] = [];
  let fogueira: Fogueira | undefined;

  if (preset === "sunset_lake") {
    const borda = (dx: number, dz: number) => (dz > 4 ? false : Math.abs(dx) <= 3 && dz >= 0 ? true : null);
    for (let x = -11; x <= 11; x++)
      for (let z = -8; z <= 5; z++) {
        const forca = borda(x, z);
        if (forca === false) continue;
        const d = (x / 9.2) ** 2 + ((z + 1) / 5.2) ** 2;
        if (!(forca || d <= 0.9 + acaso(x, z, 5) * 0.22)) continue;
        m.por("grass", x, 0, z);
        m.por("dirt", x, -1, z);
        const livre = !(Math.abs(x) < 5.5 && z > -0.5 && z < 4.5) && !(Math.abs(x) < 2.8 && z > -4);
        const r = acaso(x, z, 21);
        if (livre && r < 0.5) {
          const flores = ["poppy", "dandelion", "oxeye_daisy", "cornflower", "azure_bluet"];
          m.planta("cross", r < 0.3 ? "short_grass" : flores[Math.floor(acaso(x, z, 33) * flores.length)], x, 0, z);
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

  return { blocos: [...m.blocos.entries()], plantas: [...m.plantas.entries()], fogueira, pontos };
}

/* ───────────────────────── Configuração de cada preset ───────────────────────── */

type TipoParticula = "petals" | "snow" | "bubbles" | "fireflies" | "embers";

type Ambiente = {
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
    return new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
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
    const meio = caixaDeAltura(0.0625).clone().scale(0.5, 1, 0.5);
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
  const d = new THREE.Vector3(...amb.sol.dir).normalize();
  // sol muito baixo estica demais a sombra: a luz de sombra nunca desce de ~17 graus
  if (d.y < 0.3) d.setY(0.3).normalize();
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
};

export const VoxelEnvironment: React.FC<VoxelEnvironmentProps> = ({
  preset,
  time,
  beat = 0,
  focus = [0, 0, 0],
  lightScale = 1,
  fogScale = 1,
}) => {
  const amb = AMBIENTES[preset];
  const cena = useMemo(() => construir(preset), [preset]);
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
      <directionalLight position={amb.contra.dir} color={amb.contra.cor} intensity={amb.contra.forca} />
      {cena.pontos.map((p, i) => (
        <pointLight
          key={i}
          position={p.posicao}
          color={p.cor}
          intensity={p.forca * (cena.fogueira ? tremor : 1) * (0.85 + beat * 0.4)}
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
    </>
  );
};

/** Tamanho do coração de flores neste cenário (0 = não desenhar). */
export const heartScaleFor = (preset: EnvironmentPreset) => AMBIENTES[preset].coracao;
export const exposureFor = (preset: EnvironmentPreset) => AMBIENTES[preset].exposicao;
export const fogColorFor = (preset: EnvironmentPreset) => AMBIENTES[preset].nevoa.cor;
