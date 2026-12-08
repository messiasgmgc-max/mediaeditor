import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/**
 * Quinas arredondadas para os cubos do clipe voxel (blocos, letras e peças dos personagens).
 *
 * Parte de uma `BoxGeometry` de 1 segmento (com o UV que ela já tiver: skin desdobrada,
 * textura de bloco...) e devolve a mesma caixa com micro-chanfro nas arestas. Cada face
 * continua com o mesmo recorte de textura: o UV é reprojetado em plano por face, então o
 * pixel art não deforma e o chanfro pega o pixel da borda (que captura o brilho especular).
 * Os grupos de material (+x, -x, +y, -y, +z, -z) são mantidos.
 */

/** Raio padrão do chanfro (0.035 bloco) e segmentos do arco. */
export const BEVEL = 0.035;
export const BEVEL_SEGMENTS = 3;

/** Posição normalizada (0..1) dentro da face, na convenção do BoxGeometry: [a = u, b = v]. */
function noPlano(face: number, x: number, y: number, z: number, w: number, h: number, d: number): [number, number] {
  switch (face) {
    case 0:
      return [(d / 2 - z) / d, (y + h / 2) / h]; // +x
    case 1:
      return [(z + d / 2) / d, (y + h / 2) / h]; // -x
    case 2:
      return [(x + w / 2) / w, (d / 2 - z) / d]; // +y
    case 3:
      return [(x + w / 2) / w, (z + d / 2) / d]; // -y
    case 4:
      return [(x + w / 2) / w, (y + h / 2) / h]; // +z
    default:
      return [(w / 2 - x) / w, (y + h / 2) / h]; // -z
  }
}

const limitar01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Versão arredondada de uma caixa de 1 segmento. `raio` em unidades do mundo
 * (fica limitado a 45% do menor lado).
 */
export function arredondar(caixa: THREE.BoxGeometry, raio = BEVEL, segmentos = BEVEL_SEGMENTS): THREE.BufferGeometry {
  const { width: w, height: h, depth: d } = caixa.parameters;
  const r = Math.min(raio, Math.min(w, h, d) * 0.45);
  const geo = new RoundedBoxGeometry(w, h, d, segmentos, r);
  // UV dos 4 cantos de cada face na caixa original (ordem do BoxGeometry: a0b1, a1b1, a0b0, a1b0)
  const uvBase = caixa.getAttribute("uv") as THREE.BufferAttribute;
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const uv = geo.getAttribute("uv") as THREE.BufferAttribute;
  const porFace = pos.count / 6;
  for (let i = 0; i < pos.count; i++) {
    const face = Math.floor(i / porFace);
    const [a0, b0] = noPlano(face, pos.getX(i), pos.getY(i), pos.getZ(i), w, h, d);
    const a = limitar01(a0);
    const b = limitar01(b0);
    const c = face * 4;
    // interpolação bilinear entre os cantos (b = 1 em cima)
    const topoU = uvBase.getX(c) + (uvBase.getX(c + 1) - uvBase.getX(c)) * a;
    const topoV = uvBase.getY(c) + (uvBase.getY(c + 1) - uvBase.getY(c)) * a;
    const baseU = uvBase.getX(c + 2) + (uvBase.getX(c + 3) - uvBase.getX(c + 2)) * a;
    const baseV = uvBase.getY(c + 2) + (uvBase.getY(c + 3) - uvBase.getY(c + 2)) * a;
    uv.setXY(i, baseU + (topoU - baseU) * b, baseV + (topoV - baseV) * b);
  }
  uv.needsUpdate = true;
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

const cache = new Map<string, THREE.BufferGeometry>();

/** Cubo arredondado com o UV padrão de bloco (0..1 em cada face), guardado em cache. */
export function cuboArredondado(w = 1, h = 1, d = 1, raio = BEVEL, segmentos = BEVEL_SEGMENTS): THREE.BufferGeometry {
  const chave = `${w}|${h}|${d}|${raio}|${segmentos}`;
  let g = cache.get(chave);
  if (!g) {
    g = arredondar(new THREE.BoxGeometry(w, h, d), raio, segmentos);
    cache.set(chave, g);
  }
  return g;
}
