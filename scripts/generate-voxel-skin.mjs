#!/usr/bin/env node
/**
 * generate-voxel-skin.mjs
 *
 * Ferramenta reutilizável para gerar texturas de personagens voxel (UV 64x64 RGBA)
 * compatíveis com `src/voxel/VoxelCharacter.tsx` (modelos `wide` 4px e `slim` 3px),
 * a partir de foto de referência (--photo) e/ou paleta JSON (--palette / --preset).
 *
 * Zero dependências externas no Node (encoder PNG RGBA nativo via `node:zlib`).
 * Quando `--photo` aponta para um JPG/PNG/WebP existente, usa Python/Pillow
 * (se disponível) para extrair automaticamente a paleta de cores real por região.
 *
 * Exemplos:
 *   node scripts/generate-voxel-skin.mjs \
 *     --photo public/temp/lucy_ref.jpg \
 *     --out public/voxel-assets/entity/player/slim/lucy_gray.png \
 *     --type slim \
 *     --preset lucy_gray
 *
 *   node scripts/generate-voxel-skin.mjs \
 *     --out public/voxel-assets/entity/player/wide/snow_capitol.png \
 *     --type wide \
 *     --palette '{"skin":"#e4be9e","hair":"#d5ba74","eyes":"#4d89b8","upper":"#e5e2db","lower":"#363a42","footwear":"#1d1f24","accent":"#8f1d27","hairStyle":"buzzcut","outfitStyle":"peacekeeper_white"}'
 *
 *   node scripts/generate-voxel-skin.mjs \
 *     --uv-sheet public/voxel-assets/entity/player/slim/lucy_gray.png,public/voxel-assets/entity/player/wide/snow_capitol.png \
 *     --uv-out out/uv-preview.png \
 *     --scale 8
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

/* ───────────────────────── Utilidades de Cor ───────────────────────── */

function clamp(v, lo = 0, hi = 255) {
  return Math.max(lo, Math.min(hi, Math.round(v)));
}

function parseHex(hex) {
  if (!hex || typeof hex !== "string") return [0, 0, 0, 0];
  let s = hex.trim().replace(/^#/, "");
  if (s.length === 3) s = s.split("").map((c) => c + c).join("");
  if (s.length === 6) s += "ff";
  if (s.length !== 8) throw new Error(`Cor hex inválida: ${hex}`);
  return [
    parseInt(s.slice(0, 2), 16),
    parseInt(s.slice(2, 4), 16),
    parseInt(s.slice(4, 6), 16),
    parseInt(s.slice(6, 8), 16),
  ];
}

function toHex(rgba) {
  return (
    "#" +
    rgba
      .slice(0, 3)
      .map((c) => clamp(c).toString(16).padStart(2, "0"))
      .join("")
  );
}

function mixRgb(a, b, k) {
  return [
    clamp(a[0] + (b[0] - a[0]) * k),
    clamp(a[1] + (b[1] - a[1]) * k),
    clamp(a[2] + (b[2] - a[2]) * k),
    clamp((a[3] ?? 255) + ((b[3] ?? 255) - (a[3] ?? 255)) * k),
  ];
}

/** Clareia (k > 0) ou escurece (k < 0) com leve temperatura natural de pixel art. */
function shade(hex, k) {
  const c = Array.isArray(hex) ? hex : parseHex(hex);
  if (k === 0) return c;
  // Sombras levemente frias, luzes levemente quentes para aspecto pixel-art vivo
  if (k < 0) {
    const target = [18, 14, 28, c[3]];
    return mixRgb(c, target, Math.min(1, -k));
  }
  const target = [255, 250, 240, c[3]];
  return mixRgb(c, target, Math.min(1, k));
}

/** Hash determinístico (0..1) por coordenada para micro-textura orgânica. */
function hash2(x, y, seed = 1337) {
  let n = Math.imul(x + 37, 374761393) + Math.imul(y + 91, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/* ───────────────────────── Encoder / Decoder PNG Nativo ───────────────────────── */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

export function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

export function decodePng(buf) {
  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = 6;
  const idats = [];
  while (offset < buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString("ascii", offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      colorType = data[9];
    } else if (type === "IDAT") {
      idats.push(data);
    } else if (type === "IEND") {
      break;
    }
    offset += 12 + len;
  }
  if (colorType !== 6 && colorType !== 2) {
    throw new Error(`decodePng suporta apenas RGB/RGBA (colorType=${colorType})`);
  }
  const bpp = colorType === 6 ? 4 : 3;
  const inflated = zlib.inflateSync(Buffer.concat(idats));
  const stride = width * bpp;
  const recon = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = inflated[y * (stride + 1)];
    const srcOff = y * (stride + 1) + 1;
    const dstOff = y * stride;
    for (let i = 0; i < stride; i++) {
      const x = inflated[srcOff + i];
      const a = i >= bpp ? recon[dstOff + i - bpp] : 0;
      const b = y > 0 ? recon[dstOff - stride + i] : 0;
      const c = y > 0 && i >= bpp ? recon[dstOff - stride + i - bpp] : 0;
      let val = x;
      if (filter === 1) val = (x + a) & 0xff;
      else if (filter === 2) val = (x + b) & 0xff;
      else if (filter === 3) val = (x + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) val = (x + paeth(a, b, c)) & 0xff;
      recon[dstOff + i] = val;
    }
  }
  if (bpp === 4) return { width, height, rgba: recon };
  const rgba = Buffer.alloc(width * height * 4);
  for (let i = 0, j = 0; i < recon.length; i += 3, j += 4) {
    rgba[j] = recon[i];
    rgba[j + 1] = recon[i + 1];
    rgba[j + 2] = recon[i + 2];
    rgba[j + 3] = 255;
  }
  return { width, height, rgba };
}

/* ───────────────────────── Canvas 64x64 ───────────────────────── */

class PixelCanvas {
  constructor(width = 64, height = 64) {
    this.width = width;
    this.height = height;
    this.data = Buffer.alloc(width * height * 4); // transparente por padrão
  }

  set(x, y, color) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const rgba = Array.isArray(color) ? color : parseHex(color);
    const o = (y * this.width + x) * 4;
    this.data[o] = clamp(rgba[0]);
    this.data[o + 1] = clamp(rgba[1]);
    this.data[o + 2] = clamp(rgba[2]);
    this.data[o + 3] = clamp(rgba[3] ?? 255);
  }

  get(x, y) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return [0, 0, 0, 0];
    const o = (y * this.width + x) * 4;
    return [this.data[o], this.data[o + 1], this.data[o + 2], this.data[o + 3]];
  }

  clear(x, y, w, h) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.set(x + dx, y + dy, [0, 0, 0, 0]);
      }
    }
  }

  rect(x, y, w, h, colorOrFn) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const c = typeof colorOrFn === "function" ? colorOrFn(dx, dy, w, h) : colorOrFn;
        if (c) this.set(x + dx, y + dy, c);
      }
    }
  }

  /**
   * Mapeia as 6 faces de uma caixa UV no padrão `VoxelCharacter.tsx`:
   *   top:    (u + d,         v,     w, d)   row 0 = costas (-Z), row d-1 = frente (+Z)
   *   bottom: (u + d + w,     v,     w, d)
   *   right:  (u,             v + d, d, h)   col 0 = costas (-Z), col d-1 = frente (+Z)
   *   front:  (u + d,         v + d, w, h)   col 0 = direita (-X), col w-1 = esquerda (+X)
   *   left:   (u + d + w,     v + d, d, h)   col 0 = frente (+Z), col d-1 = costas (-Z)
   *   back:   (u + d + w + d, v + d, w, h)   col 0 = esquerda (+X), col w-1 = direita (-X)
   */
  boxRegions(u, v, w, h, d) {
    return {
      top: { x: u + d, y: v, w, h: d },
      bottom: { x: u + d + w, y: v, w, h: d },
      right: { x: u, y: v + d, w: d, h },
      front: { x: u + d, y: v + d, w, h },
      left: { x: u + d + w, y: v + d, w: d, h },
      back: { x: u + d + w + d, y: v + d, w, h },
    };
  }

  fillRegion(reg, colorOrFn) {
    this.rect(reg.x, reg.y, reg.w, reg.h, colorOrFn);
  }

  toPng() {
    return encodePng(this.width, this.height, this.data);
  }
}

/* ───────────────────────── Extrator de Paleta via Foto (--photo) ───────────────────────── */

function extractPaletteFromPhoto(photoPath) {
  if (!photoPath || !fs.existsSync(photoPath)) return null;
  const pyCode = `
import json, sys
from PIL import Image

img = Image.open(sys.argv[1]).convert("RGB")
img.thumbnail((160, 160))
w, h = img.size

def avg_box(x0, y0, x1, y1):
    crop = img.crop((int(w*x0), int(h*y0), max(int(w*x0)+1, int(w*x1)), max(int(h*y0)+1, int(h*y1))))
    px = list(crop.getdata())
    # usa mediana para ignorar reflexos/fundo
    rs = sorted(p[0] for p in px)
    gs = sorted(p[1] for p in px)
    bs = sorted(p[2] for p in px)
    m = len(px) // 2
    return f"#{rs[m]:02x}{gs[m]:02x}{bs[m]:02x}"

palette = {
    "hair": avg_box(0.35, 0.06, 0.65, 0.20),
    "skin": avg_box(0.38, 0.24, 0.62, 0.42),
    "upper": avg_box(0.32, 0.52, 0.68, 0.72),
    "lower": avg_box(0.34, 0.74, 0.66, 0.90),
    "footwear": avg_box(0.34, 0.90, 0.66, 0.99),
}
print(json.dumps(palette))
`;
  try {
    const out = execFileSync("python", ["-c", pyCode, path.resolve(photoPath)], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return JSON.parse(out.trim());
  } catch (err) {
    console.warn(`[aviso] Não foi possível amostrar foto via Python/Pillow (${err.message}); usando paleta base/CLI.`);
    return null;
  }
}

/* ───────────────────────── Presets de Referência ───────────────────────── */

export const PRESETS = {
  default: {
    name: "Default Voxel",
    skin: "#d9ab8b",
    hair: "#3c281c",
    eyes: "#3b5e85",
    lips: "#be7e6e",
    upper: "#3c5473",
    blouse: "#e8e3d9",
    lower: "#2e3545",
    footwear: "#292220",
    accent: "#c99b49",
    hairStyle: "short",
    outfitStyle: "casual",
    eyeStyle: "classic",
    blush: false,
  },
  lucy_gray: {
    name: "Lucy Gray Baird",
    skin: "#d8a787",
    hair: "#2b1a13",
    hairHighlight: "#472c20",
    eyes: "#3b2316",
    lips: "#be6f6d",
    upper: "#2e2232",       // corpete escuro com amarração
    blouse: "#ede5d8",      // mangas/gola bufantes creme
    lower: "#3a2e38",
    footwear: "#4a3021",    // botas vintage marrom-escuras
    accent: "#cfa24c",      // detalhes dourados / colar / pulseira
    skirtColors: [
      "#c94b45", // coral vintage
      "#d89c3a", // mostarda dourada
      "#47896e", // verde-sálvia/petróleo
      "#4c7ca8", // azul-céu empoeirado
      "#794d82", // ameixa/violeta
    ],
    hairStyle: "long_wavy",
    outfitStyle: "rainbow_dress",
    eyeStyle: "expressive",
    blush: true,
  },
  snow_capitol: {
    name: "Coriolanus Snow (Buzzcut)",
    skin: "#e3bc9c",
    hair: "#d4b972",        // loiro raspado rente
    hairHighlight: "#e3cb89",
    eyes: "#4984b3",        // azul frio penetrante
    lips: "#c99782",
    upper: "#e5e3dc",       // túnica branca Peacekeeper da Capital
    blouse: "#f4f2ec",      // gola branca
    lower: "#34373e",       // calça tática grafite
    footwear: "#1c1e23",    // coturnos pretos
    accent: "#8f1d27",      // insígnia/faixa carmesim da Capital
    belt: "#272a30",        // cinturão e suspensório grafite
    buckle: "#b8bec8",      // fivela metálica prateada
    hairStyle: "buzzcut",
    outfitStyle: "peacekeeper_white",
    eyeStyle: "sharp",
    blush: false,
  },
  snow_academy: {
    name: "Coriolanus Snow (Capitol Academy)",
    skin: "#e3bc9c",
    hair: "#d4b972",
    hairHighlight: "#e3cb89",
    eyes: "#4984b3",
    lips: "#c99782",
    upper: "#871b26",       // blazer carmesim da Academia
    blouse: "#f2efe9",      // camisa social branca
    lower: "#24262c",       // calça social preta
    footwear: "#181a1f",
    accent: "#d6ad4e",      // botões e detalhes dourados
    belt: "#1d1f24",
    buckle: "#d6ad4e",
    hairStyle: "buzzcut",
    outfitStyle: "capitol_crimson",
    eyeStyle: "sharp",
    blush: false,
  },
};

/* ───────────────────────── Pintura das Partes UV 64x64 ───────────────────────── */

function paintSkinTexture(base, dx, dy, seed, amt = 0.08) {
  const n = (hash2(dx, dy, seed) - 0.5) * amt;
  return shade(base, n);
}

function paintHairPixel(p, dx, dy, seed, boost = 0) {
  const n = hash2(dx, dy, seed);
  const hi = p.hairHighlight || toHex(shade(p.hair, 0.18));
  if (n > 0.78 + boost * -0.2) return shade(hi, (n - 0.85) * 0.15);
  if (n < 0.22) return shade(p.hair, -0.22);
  return shade(p.hair, (n - 0.5) * 0.14 + boost * 0.08);
}

function paintHead(canvas, p) {
  const base = canvas.boxRegions(0, 0, 8, 8, 8);
  const hat = canvas.boxRegions(32, 0, 8, 8, 8);
  const skinBase = parseHex(p.skin);

  // 1) Preenche toda a cabeça base com pele sombreada
  for (const [key, reg] of Object.entries(base)) {
    const faceShade = key === "bottom" ? -0.14 : key === "top" ? 0.05 : 0;
    canvas.fillRegion(reg, (dx, dy) => {
      const edge = dx === 0 || dx === reg.w - 1 ? -0.05 : 0;
      const chin = (key === "front" || key === "left" || key === "right" || key === "back") && dy === reg.h - 1 ? -0.08 : 0;
      return shade(skinBase, faceShade + edge + chin + (hash2(dx, dy, key.length * 17) - 0.5) * 0.05);
    });
  }

  // 2) Rosto frontal (8x8 em base.front: x=8..15, y=8..15)
  const fx = base.front.x;
  const fy = base.front.y;
  const browColor = shade(p.hair, p.hairStyle === "buzzcut" ? -0.24 : 0.06);
  const sclera = parseHex("#f5f3ee");
  const iris = parseHex(p.eyes);
  const irisDark = shade(iris, -0.28);
  const irisGlow = shade(iris, 0.22);

  if (p.eyeStyle === "expressive") {
    // Olhos expressivos 2x2 (dy=3..4 no rosto -> y=11..12 na textura) com testa limpa em dy=2
    // Olho esquerdo do observador (dx=1..2)
    canvas.set(fx + 1, fy + 3, shade(sclera, -0.05));
    canvas.set(fx + 2, fy + 3, irisDark);
    canvas.set(fx + 1, fy + 4, sclera);
    canvas.set(fx + 2, fy + 4, irisGlow);

    // Olho direito do observador (dx=5..6)
    canvas.set(fx + 5, fy + 3, irisDark);
    canvas.set(fx + 6, fy + 3, shade(sclera, -0.05));
    canvas.set(fx + 5, fy + 4, irisGlow);
    canvas.set(fx + 6, fy + 4, sclera);
  } else {
    // Olhos nítidos estilo clássico/cinematográfico (sobrancelha em dy=3, olho em dy=4)
    canvas.set(fx + 1, fy + 3, browColor);
    canvas.set(fx + 2, fy + 3, shade(browColor, -0.1));
    canvas.set(fx + 5, fy + 3, shade(browColor, -0.1));
    canvas.set(fx + 6, fy + 3, browColor);

    // Olho esquerdo do observador: sclera em dx=1, íris em dx=2
    canvas.set(fx + 1, fy + 4, sclera);
    canvas.set(fx + 2, fy + 4, iris);
    // Olho direito do observador: íris em dx=5, sclera em dx=6
    canvas.set(fx + 5, fy + 4, iris);
    canvas.set(fx + 6, fy + 4, sclera);
  }

  // Nariz sutil (dy=5, dx=3..4)
  canvas.set(fx + 3, fy + 5, shade(skinBase, -0.09));
  canvas.set(fx + 4, fy + 5, shade(skinBase, -0.06));

  // Blush suave nas maçãs do rosto
  if (p.blush) {
    const blushCol = mixRgb(skinBase, parseHex("#d96b6b"), 0.28);
    canvas.set(fx + 1, fy + 5, blushCol);
    canvas.set(fx + 6, fy + 5, blushCol);
  }

  // Lábios (dy=6, dx=3..4)
  const lipColor = parseHex(p.lips || toHex(shade(skinBase, -0.18)));
  canvas.set(fx + 3, fy + 6, lipColor);
  canvas.set(fx + 4, fy + 6, shade(lipColor, -0.06));

  // 3) Cabelo (base + camada externa overlay)
  if (p.hairStyle === "buzzcut") {
    // CABELO RASPADO RENTE À CABEÇA: pintado direto na camada base (overlay transparente = zero volume!)
    const buzzPixel = (dx, dy, seed, density = 1.0) => {
      const n = hash2(dx, dy, seed);
      const hairC = paintHairPixel(p, dx, dy, seed, 0.05);
      // mistura sutil com o couro cabeludo para efeito raspado realista
      const scalpMix = 0.14 + (1 - density) * 0.55 + (n - 0.5) * 0.1;
      return mixRgb(hairC, shade(skinBase, -0.05), Math.max(0.05, Math.min(0.85, scalpMix)));
    };

    // Topo completo raspado
    canvas.fillRegion(base.top, (dx, dy) => {
      const border = dx === 0 || dx === 7 || dy === 7 ? 0.88 : 1.0;
      return buzzPixel(dx, dy, 401, border);
    });

    // Frente: linha de cabelo alta e limpa com leve fade nas têmporas
    for (let dx = 0; dx < 8; dx++) {
      canvas.set(fx + dx, fy + 0, buzzPixel(dx, 0, 402, 0.92));
      if (dx === 0 || dx === 7) {
        canvas.set(fx + dx, fy + 1, buzzPixel(dx, 1, 403, 0.72));
        canvas.set(fx + dx, fy + 2, buzzPixel(dx, 2, 404, 0.38));
      } else if (dx === 1 || dx === 6) {
        canvas.set(fx + dx, fy + 1, buzzPixel(dx, 1, 403, 0.45));
      }
    }

    // Lado direito (-X): col 0 = costas, col 7 = frente
    canvas.fillRegion(base.right, (dx, dy) => {
      if (dy <= 1) return buzzPixel(dx, dy, 410, 0.95);
      if (dy === 2) return buzzPixel(dx, dy, 410, dx <= 5 ? 0.82 : 0.48);
      if (dy === 3) return dx <= 4 ? buzzPixel(dx, dy, 410, 0.62) : null;
      if (dy === 4) return dx <= 2 ? buzzPixel(dx, dy, 410, 0.42) : null;
      return null;
    });

    // Lado esquerdo (+X): col 0 = frente, col 7 = costas
    canvas.fillRegion(base.left, (dx, dy) => {
      if (dy <= 1) return buzzPixel(dx, dy, 420, 0.95);
      if (dy === 2) return buzzPixel(dx, dy, 420, dx >= 2 ? 0.82 : 0.48);
      if (dy === 3) return dx >= 3 ? buzzPixel(dx, dy, 420, 0.62) : null;
      if (dy === 4) return dx >= 5 ? buzzPixel(dx, dy, 420, 0.42) : null;
      return null;
    });

    // Costas (-Z): fade militar limpo descendo até a nuca
    canvas.fillRegion(base.back, (dx, dy) => {
      if (dy <= 2) return buzzPixel(dx, dy, 430, 0.95);
      if (dy === 3) return buzzPixel(dx, dy, 430, 0.78);
      if (dy === 4) return buzzPixel(dx, dy, 430, dx >= 1 && dx <= 6 ? 0.55 : 0.35);
      if (dy === 5) return dx >= 1 && dx <= 6 ? buzzPixel(dx, dy, 430, 0.25) : null;
      return null;
    });
  } else if (p.hairStyle === "long_wavy") {
    // CABELO LONGO ONDULADO (Lucy Gray): base completa + camada externa 3D cheia de volume e ondas!
    // Base top, back, sides
    canvas.fillRegion(base.top, (dx, dy) => {
      const part = (dx === 3 || dx === 4) && dy >= 2 && dy <= 6 ? -0.18 : 0;
      return shade(paintHairPixel(p, dx, dy, 501), part);
    });
    canvas.fillRegion(base.back, (dx, dy) => {
      const wave = Math.sin(dy * 1.1 + dx * 0.7) * 0.1;
      return shade(paintHairPixel(p, dx, dy, 502), wave);
    });
    // Lado direito (-X): col 0 = costas, col 7 = frente
    canvas.fillRegion(base.right, (dx, dy) => {
      if (dy <= 1) return paintHairPixel(p, dx, dy, 503);
      if (dx <= 5) return paintHairPixel(p, dx, dy, 503);
      if (dx === 6 && (dy <= 2 || dy >= 5)) return paintHairPixel(p, dx, dy, 503);
      if (dx === 7 && dy <= 2) return paintHairPixel(p, dx, dy, 503);
      return null;
    });
    // Lado esquerdo (+X): col 0 = frente, col 7 = costas
    canvas.fillRegion(base.left, (dx, dy) => {
      if (dy <= 1) return paintHairPixel(p, dx, dy, 504);
      if (dx >= 2) return paintHairPixel(p, dx, dy, 504);
      if (dx === 1 && (dy <= 2 || dy >= 5)) return paintHairPixel(p, dx, dy, 504);
      if (dx === 0 && dy <= 2) return paintHairPixel(p, dx, dy, 504);
      return null;
    });
    // Base frente: franja repartida ao meio deixando a testa aberta e limpa
    for (let dx = 0; dx < 8; dx++) {
      canvas.set(fx + dx, fy + 0, paintHairPixel(p, dx, 0, 505));
      if (dx <= 1 || dx >= 6) canvas.set(fx + dx, fy + 1, paintHairPixel(p, dx, 1, 505));
      if (dx === 0 || dx === 7) {
        canvas.set(fx + dx, fy + 2, paintHairPixel(p, dx, 2, 505));
        canvas.set(fx + dx, fy + 3, paintHairPixel(p, dx, 3, 505));
      }
    }

    // OVERLAY EXTERNO DA CABEÇA (volume de cachos/ondas!)
    canvas.fillRegion(hat.top, (dx, dy) => {
      const part = (dx === 3 || dx === 4) && dy >= 2 && dy <= 6 ? -0.22 : 0;
      return shade(paintHairPixel(p, dx, dy, 511, 0.15), part);
    });
    canvas.fillRegion(hat.back, (dx, dy) => {
      const wave = Math.sin(dy * 1.2 + dx * 0.9) * 0.14;
      if (dy === 7 && (dx === 0 || dx === 7)) return null;
      return shade(paintHairPixel(p, dx, dy, 512, 0.12), wave);
    });
    // Overlay frente: mechas emoldurando o rosto
    canvas.fillRegion(hat.front, (dx, dy) => {
      if (dy === 0 && dx !== 3 && dx !== 4) return paintHairPixel(p, dx, dy, 513, 0.18);
      if (dy === 1 && (dx <= 1 || dx >= 6)) return paintHairPixel(p, dx, dy, 513, 0.15);
      if (dy >= 2 && dy <= 6 && (dx === 0 || dx === 7)) return paintHairPixel(p, dx, dy, 513, 0.1);
      if (dy === 7 && (dx === 0 || dx === 7)) return paintHairPixel(p, dx, dy, 513, 0.05);
      return null;
    });
    // Overlay lado direito (-X): col 0 = costas, col 7 = frente
    canvas.fillRegion(hat.right, (dx, dy) => {
      if (dy === 0) return paintHairPixel(p, dx, dy, 514, 0.14);
      if (dx <= 5 && dy <= 6) return paintHairPixel(p, dx, dy, 514, 0.1);
      if (dx <= 4 && dy === 7) return paintHairPixel(p, dx, dy, 514, 0.05);
      if (dx === 6 && (dy <= 1 || dy === 5 || dy === 6)) return paintHairPixel(p, dx, dy, 514, 0.1);
      if (dx === 7 && dy <= 2) return paintHairPixel(p, dx, dy, 514, 0.12);
      return null;
    });
    // Overlay lado esquerdo (+X): col 0 = frente, col 7 = costas
    canvas.fillRegion(hat.left, (dx, dy) => {
      if (dy === 0) return paintHairPixel(p, dx, dy, 515, 0.14);
      if (dx >= 2 && dy <= 6) return paintHairPixel(p, dx, dy, 515, 0.1);
      if (dx >= 3 && dy === 7) return paintHairPixel(p, dx, dy, 515, 0.05);
      if (dx === 1 && (dy <= 1 || dy === 5 || dy === 6)) return paintHairPixel(p, dx, dy, 515, 0.1);
      if (dx === 0 && dy <= 2) return paintHairPixel(p, dx, dy, 515, 0.12);
      return null;
    });
  } else {
    // Cabelo curto padrão com leve volume no topo
    canvas.fillRegion(base.top, (dx, dy) => paintHairPixel(p, dx, dy, 601));
    canvas.fillRegion(base.back, (dx, dy) => (dy <= 5 ? paintHairPixel(p, dx, dy, 602) : null));
    canvas.fillRegion(base.right, (dx, dy) => (dy <= 2 || (dx <= 3 && dy <= 4) ? paintHairPixel(p, dx, dy, 603) : null));
    canvas.fillRegion(base.left, (dx, dy) => (dy <= 2 || (dx >= 4 && dy <= 4) ? paintHairPixel(p, dx, dy, 604) : null));
    for (let dx = 0; dx < 8; dx++) {
      canvas.set(fx + dx, fy + 0, paintHairPixel(p, dx, 0, 605));
      if (dx === 0 || dx === 7 || dx === 1 || dx === 6) canvas.set(fx + dx, fy + 1, paintHairPixel(p, dx, 1, 605));
    }
    canvas.fillRegion(hat.top, (dx, dy) => (hash2(dx, dy, 610) > 0.25 ? paintHairPixel(p, dx, dy, 611, 0.15) : null));
    for (let dx = 1; dx < 7; dx++) canvas.set(hat.front.x + dx, hat.front.y + 0, paintHairPixel(p, dx, 0, 612, 0.15));
  }
}

function paintTorso(canvas, p) {
  const base = canvas.boxRegions(16, 16, 8, 12, 4);
  const ov = canvas.boxRegions(16, 32, 8, 12, 4);

  if (p.outfitStyle === "rainbow_dress") {
    const bodice = parseHex(p.upper);
    const blouse = parseHex(p.blouse || "#ede5d8");
    const accent = parseHex(p.accent || "#cfa24c");
    const skinC = parseHex(p.skin);
    const skirt = (p.skirtColors || ["#c94b45", "#d89c3a", "#47896e", "#4c7ca8", "#794d82"]).map(parseHex);

    // Topo/base do tronco
    canvas.fillRegion(base.top, (dx, dy) => (dx >= 2 && dx <= 5 ? paintSkinTexture(skinC, dx, dy, 701) : shade(blouse, -0.05)));
    canvas.fillRegion(base.bottom, (dx, dy) => shade(skirt[0], -0.25));

    // Frente do tronco: decote ombro-a-ombro creme + corpete escuro com amarração + início da saia arco-íris
    canvas.fillRegion(base.front, (dx, dy) => {
      if (dy === 0) return dx >= 2 && dx <= 5 ? shade(skinC, -0.04) : shade(blouse, 0.04);
      if (dy === 1) {
        if (dx >= 2 && dx <= 5) return dx === 3 || dx === 4 ? shade(skinC, -0.02) : shade(blouse, -0.04);
        return shade(blouse, -0.02);
      }
      if (dy === 2) {
        if (dx === 3 || dx === 4) return shade(accent, 0.05); // pingente / detalhe do decote
        return shade(blouse, -0.08);
      }
      if (dy >= 3 && dy <= 8) {
        // Corpete escuro com laço cruzado no centro
        const edge = dx === 0 || dx === 7 ? -0.18 : 0;
        const waist = dy === 8 ? -0.14 : 0;
        if ((dx === 3 || dx === 4) && dy >= 4 && dy <= 7) {
          return (dx + dy) % 2 === 0 ? shade(bodice, 0.32) : shade(bodice, -0.18);
        }
        return shade(bodice, edge + waist + (hash2(dx, dy, 702) - 0.5) * 0.08);
      }
      if (dy === 9) {
        // Cinto/faixa dourada-escura da cintura
        return dx === 3 || dx === 4 ? accent : shade(bodice, -0.25);
      }
      // Babado superior da saia arco-íris (dy=10..11)
      const band = skirt[(dx + (dy - 10) * 2) % skirt.length];
      return shade(band, dy === 11 ? -0.12 : 0.04);
    });

    // Laterais do tronco
    for (const sideKey of ["left", "right"]) {
      canvas.fillRegion(base[sideKey], (dx, dy) => {
        if (dy <= 1) return shade(blouse, -0.08);
        if (dy <= 8) return shade(bodice, -0.15 + (hash2(dx, dy, 705) - 0.5) * 0.08);
        if (dy === 9) return shade(bodice, -0.25);
        return shade(skirt[(dx + dy) % skirt.length], -0.1);
      });
    }

    // Costas do tronco
    canvas.fillRegion(base.back, (dx, dy) => {
      if (dy <= 1) return shade(blouse, -0.06);
      if (dy <= 8) return shade(bodice, -0.12 + (hash2(dx, dy, 706) - 0.5) * 0.08);
      if (dy === 9) return shade(bodice, -0.24);
      return shade(skirt[(dx + dy * 2) % skirt.length], -0.08);
    });

    // OVERLAY DO TRONCO: cabelo longo descendo nas costas + babado da gola e da cintura!
    canvas.fillRegion(ov.back, (dx, dy) => {
      // Cabelo ondulado caindo pelas costas (dy=0..6) com pontas irregulares
      const maxLen = dx === 0 || dx === 7 ? 3 : dx === 1 || dx === 6 ? 5 : dx === 3 || dx === 4 ? 7 : 6;
      if (dy < maxLen) {
        const wave = Math.sin(dy * 1.1 + dx * 0.8) * 0.12;
        return shade(paintHairPixel(p, dx, dy, 720, 0.1), wave);
      }
      if (dy === 11) return shade(skirt[(dx + 1) % skirt.length], 0.08);
      return null;
    });
    canvas.fillRegion(ov.front, (dx, dy) => {
      // Mechinhas de cabelo nos ombros
      if ((dx === 0 || dx === 7) && dy <= 2) return paintHairPixel(p, dx, dy, 721, 0.1);
      if (dy === 2 && (dx === 1 || dx === 6)) return shade(blouse, 0.08);
      // Cinto/detalhe do corpete
      if (dy === 9 && dx >= 2 && dx <= 5) return dx === 3 || dx === 4 ? shade(accent, 0.12) : shade(bodice, 0.12);
      // Babado saltado da saia
      if (dy === 11) return shade(skirt[(dx + 2) % skirt.length], 0.1);
      return null;
    });
    for (const sideKey of ["left", "right"]) {
      canvas.fillRegion(ov[sideKey], (dx, dy) => {
        if (dy === 11) return shade(skirt[(dx + 1) % skirt.length], 0.06);
        return null;
      });
    }
    return;
  }

  if (p.outfitStyle === "peacekeeper_white" || p.outfitStyle === "capitol_crimson") {
    const isCrimson = p.outfitStyle === "capitol_crimson";
    const coat = parseHex(p.upper);
    const shirt = parseHex(p.blouse || "#f4f2ec");
    const belt = parseHex(p.belt || "#272a30");
    const buckle = parseHex(p.buckle || "#b8bec8");
    const accent = parseHex(p.accent || "#8f1d27");
    const skinC = parseHex(p.skin);

    canvas.fillRegion(base.top, (dx, dy) => (dx >= 2 && dx <= 5 && dy >= 1 && dy <= 2 ? shade(skinC, -0.05) : shade(coat, 0.04)));
    canvas.fillRegion(base.bottom, () => shade(coat, -0.25));

    // Frente da túnica militar/uniforme da Capital
    canvas.fillRegion(base.front, (dx, dy) => {
      const sideShadow = dx === 0 || dx === 7 ? -0.1 : 0;
      const noise = (hash2(dx, dy, 801) - 0.5) * 0.05;
      if (dy === 0) {
        if (dx === 3 || dx === 4) return shade(skinC, -0.04);
        if (dx === 2 || dx === 5) return shade(shirt, -0.04);
        return shade(coat, sideShadow);
      }
      if (dy === 1) {
        if (dx === 3 || dx === 4) return isCrimson ? shirt : shade(belt, 0.14);
        if (dx === 2 || dx === 5) return isCrimson ? shade(accent, 0.05) : shade(coat, -0.1);
        return shade(coat, sideShadow + noise);
      }
      if (dy === 2) {
        if (dx === 3 || dx === 4) return isCrimson ? parseHex("#1e2026") : shade(coat, -0.09);
        return shade(coat, sideShadow + noise);
      }
      // Cinturão tático / cinto da cintura (dy=8..9)
      if (dy === 8) {
        if (dx === 3 || dx === 4) return buckle;
        return belt;
      }
      if (dy === 9 && !isCrimson) return shade(belt, -0.15);
      // Broche/insígnia carmesim da Capital no peito esquerdo (dy=3, dx=5..6)
      if (!isCrimson && dy === 3 && (dx === 5 || dx === 6)) {
        return dx === 5 ? accent : shade(accent, -0.18);
      }
      // Bolsos frontais discretos (dy=5..6, dx=1..2 e dx=5..6)
      if (!isCrimson && dy === 5 && (dx === 1 || dx === 2 || dx === 5 || dx === 6)) {
        return shade(coat, -0.14);
      }
      // Linha central limpa de fecho e botões metálicos
      if (dx === 4 && dy >= 3 && dy <= 7) {
        return dy % 2 === 1 ? (isCrimson ? accent : shade(buckle, -0.08)) : shade(coat, -0.1);
      }
      if (dx === 3 && dy >= 3 && dy <= 7) {
        return shade(coat, -0.06);
      }
      return shade(coat, sideShadow + noise + (dy >= 10 ? -0.08 : 0));
    });

    // Laterais
    for (const sideKey of ["left", "right"]) {
      canvas.fillRegion(base[sideKey], (dx, dy) => {
        if (dy === 8 || (!isCrimson && dy === 9)) return shade(belt, -0.08);
        return shade(coat, -0.12 + (hash2(dx, dy, 802) - 0.5) * 0.05);
      });
    }

    // Costas
    canvas.fillRegion(base.back, (dx, dy) => {
      if (dy === 0 && dx >= 2 && dx <= 5) return shade(coat, -0.16); // gola alta atrás
      if (dy === 8 || (!isCrimson && dy === 9)) return shade(belt, -0.08);
      const seam = dx === 3 || dx === 4 ? -0.06 : 0;
      return shade(coat, -0.08 + seam + (hash2(dx, dy, 803) - 0.5) * 0.05);
    });

    // OVERLAY DO TRONCO: lapelas, dragonas de ombro, fivela e barra do casaco em relevo 3D!
    canvas.fillRegion(ov.front, (dx, dy) => {
      if (dy === 0 && (dx === 0 || dx === 1 || dx === 6 || dx === 7)) return isCrimson ? accent : shade(belt, 0.12); // dragonas
      if (dy === 1 && (dx === 2 || dx === 5)) return isCrimson ? shade(coat, 0.1) : shade(coat, 0.05); // gola/lapela
      if (dy === 8) return dx === 3 || dx === 4 ? shade(buckle, 0.12) : shade(belt, 0.08);
      if (dy === 11 && dx !== 3 && dx !== 4) return shade(coat, -0.04); // barra aberta da túnica
      return null;
    });
    canvas.fillRegion(ov.back, (dx, dy) => {
      if (dy === 0 && (dx === 0 || dx === 1 || dx === 6 || dx === 7)) return isCrimson ? accent : shade(belt, 0.12);
      if (dy === 8) return shade(belt, 0.05);
      if (dy === 11) return shade(coat, -0.05);
      return null;
    });
    for (const sideKey of ["left", "right"]) {
      canvas.fillRegion(ov[sideKey], (dx, dy) => {
        if (dy === 0) return isCrimson ? accent : shade(belt, 0.12);
        if (dy === 8) return shade(belt, 0.05);
        return null;
      });
    }
    return;
  }

  // Estilo casual genérico (para uso com --photo qualquer)
  const upperC = parseHex(p.upper);
  const accentC = parseHex(p.accent || toHex(shade(upperC, 0.25)));
  const skinC = parseHex(p.skin);
  canvas.fillRegion(base.top, (dx, dy) => (dx >= 2 && dx <= 5 ? shade(skinC, -0.05) : upperC));
  canvas.fillRegion(base.bottom, () => shade(upperC, -0.25));
  for (const [k, reg] of Object.entries(base)) {
    if (k === "top" || k === "bottom") continue;
    canvas.fillRegion(reg, (dx, dy) => {
      if (k === "front" && dy === 0 && dx >= 2 && dx <= 5) return shade(skinC, -0.04);
      if (k === "front" && dy === 1 && (dx === 3 || dx === 4)) return accentC;
      const edge = dx === 0 || dx === reg.w - 1 ? -0.1 : 0;
      return shade(upperC, edge + (hash2(dx, dy, 880) - 0.5) * 0.08);
    });
  }
}

function paintArms(canvas, p, type) {
  const armW = type === "slim" ? 3 : 4;
  const arms = [
    { name: "R", base: canvas.boxRegions(40, 16, armW, 12, 4), ov: canvas.boxRegions(40, 32, armW, 12, 4) },
    { name: "L", base: canvas.boxRegions(32, 48, armW, 12, 4), ov: canvas.boxRegions(48, 48, armW, 12, 4) },
  ];
  const skinC = parseHex(p.skin);

  for (const arm of arms) {
    if (p.outfitStyle === "rainbow_dress") {
      const blouse = parseHex(p.blouse || "#ede5d8");
      const accent = parseHex(p.accent || "#cfa24c");
      const teal = parseHex((p.skirtColors && p.skirtColors[2]) || "#47896e");

      canvas.fillRegion(arm.base.top, () => shade(blouse, 0.04));
      canvas.fillRegion(arm.base.bottom, () => shade(skinC, -0.14));

      for (const side of ["front", "back", "left", "right"]) {
        canvas.fillRegion(arm.base[side], (dx, dy) => {
          if (dy <= 4) {
            const fold = dy === 4 ? -0.14 : (hash2(dx, dy, 901) - 0.5) * 0.07;
            return shade(blouse, fold);
          }
          // Braço e mão expostos (pele quente sombreada)
          const wristShade = dy >= 10 ? -0.06 : 0;
          return paintSkinTexture(skinC, dx, dy, 905, 0.06 + Math.abs(wristShade));
        });

        // Overlay: volume da manga bufante (dy=0..4) + pulseira no braço direito (dy=9)
        canvas.fillRegion(arm.ov[side], (dx, dy) => {
          if (dy >= 1 && dy <= 4) {
            if (dy === 4) return shade(blouse, -0.08);
            return shade(blouse, 0.05 + (hash2(dx, dy, 909) - 0.5) * 0.05);
          }
          if (arm.name === "R" && dy === 9) return dx % 2 === 0 ? accent : teal;
          return null;
        });
      }
      canvas.fillRegion(arm.ov.top, () => shade(blouse, 0.08));
    } else if (p.outfitStyle === "peacekeeper_white" || p.outfitStyle === "capitol_crimson") {
      const coat = parseHex(p.upper);
      const belt = parseHex(p.belt || "#272a30");
      const accent = parseHex(p.accent || "#8f1d27");
      const isCrimson = p.outfitStyle === "capitol_crimson";

      canvas.fillRegion(arm.base.top, () => shade(coat, 0.04));
      canvas.fillRegion(arm.base.bottom, () => shade(skinC, -0.14));

      for (const side of ["front", "back", "left", "right"]) {
        const isOuter = (arm.name === "R" && side === "right") || (arm.name === "L" && side === "left");
        canvas.fillRegion(arm.base[side], (dx, dy) => {
          if (dy >= 9) return paintSkinTexture(skinC, dx, dy, 920); // mãos
          if (dy === 8) return shade(isCrimson ? accent : belt, 0.04); // punho da manga
          if (isOuter && dy === 3) return accent; // braçadeira/faixa carmesim da Capital
          const s = (side === "left" || side === "right" ? -0.06 : 0) + (hash2(dx, dy, 921) - 0.5) * 0.05;
          return shade(coat, s);
        });

        // Overlay: ombreira e punho do uniforme
        canvas.fillRegion(arm.ov[side], (dx, dy) => {
          if (dy === 0 && isOuter) return isCrimson ? accent : shade(belt, 0.12);
          if (dy === 8) return shade(coat, -0.08);
          if (isOuter && dy === 3) return shade(accent, 0.08);
          return null;
        });
      }
    } else {
      const upperC = parseHex(p.upper);
      canvas.fillRegion(arm.base.top, () => upperC);
      canvas.fillRegion(arm.base.bottom, () => shade(skinC, -0.14));
      for (const side of ["front", "back", "left", "right"]) {
        canvas.fillRegion(arm.base[side], (dx, dy) =>
          dy <= 7 ? shade(upperC, (hash2(dx, dy, 930) - 0.5) * 0.08) : paintSkinTexture(skinC, dx, dy, 931),
        );
      }
    }
  }
}

function paintLegs(canvas, p) {
  const legs = [
    { name: "R", base: canvas.boxRegions(0, 16, 4, 12, 4), ov: canvas.boxRegions(0, 32, 4, 12, 4) },
    { name: "L", base: canvas.boxRegions(16, 48, 4, 12, 4), ov: canvas.boxRegions(0, 48, 4, 12, 4) },
  ];

  const bootC = parseHex(p.footwear);
  const skinC = parseHex(p.skin);

  for (const leg of legs) {
    if (p.outfitStyle === "rainbow_dress") {
      const skirt = (p.skirtColors || ["#c94b45", "#d89c3a", "#47896e", "#4c7ca8", "#794d82"]).map(parseHex);
      const lace = parseHex("#e5dccb");
      const stocking = parseHex("#362a2e");
      const lacesC = shade(bootC, 0.35);

      canvas.fillRegion(leg.base.top, () => shade(skirt[0], -0.15));
      canvas.fillRegion(leg.base.bottom, () => shade(bootC, -0.35));

      for (const side of ["front", "back", "left", "right"]) {
        canvas.fillRegion(leg.base[side], (dx, dy) => {
          // Camadas de babados arco-íris (dy=0..5)
          if (dy <= 5) {
            const tier = Math.floor(dy / 1.2);
            const colIdx = (tier + (dx >= 2 ? 1 : 0) + (leg.name === "L" ? 2 : 0)) % skirt.length;
            const pleat = (dx + dy) % 2 === 0 ? 0.06 : -0.12;
            return shade(skirt[colIdx], pleat);
          }
          // Barra de renda creme da saia (dy=6)
          if (dy === 6) return dx % 2 === 0 ? lace : shade(lace, -0.15);
          // Meia/perna (dy=7)
          if (dy === 7) return shade(stocking, (hash2(dx, dy, 950) - 0.5) * 0.08);
          // Botas de cadarço marrom vintage (dy=8..11)
          if (dy === 11) return shade(bootC, -0.35); // sola escura
          if (side === "front" && (dx === 1 || dx === 2) && (dy === 8 || dy === 9)) return lacesC;
          return shade(bootC, (dx === 0 || dx === 3 ? -0.12 : 0.04) + (hash2(dx, dy, 951) - 0.5) * 0.08);
        });

        // OVERLAY DAS PERNAS: volume dos babados da saia arco-íris (dy=0..6) + dobra da bota (dy=8)
        canvas.fillRegion(leg.ov[side], (dx, dy) => {
          if (dy <= 5) {
            const colIdx = (dy + (dx % 2) + (leg.name === "L" ? 1 : 0)) % skirt.length;
            // Recorte sutil de babado para parecer tecido solto
            if (dy === 5 && dx === 0) return null;
            return shade(skirt[colIdx], dy % 2 === 0 ? 0.1 : -0.06);
          }
          if (dy === 6 && dx % 2 === 1) return shade(lace, 0.06);
          if (dy === 8) return shade(bootC, 0.08);
          return null;
        });
      }
    } else {
      const pantsC = parseHex(p.lower);
      const beltC = parseHex(p.belt || toHex(shade(pantsC, -0.25)));

      canvas.fillRegion(leg.base.top, () => shade(pantsC, -0.1));
      canvas.fillRegion(leg.base.bottom, () => shade(bootC, -0.3));

      for (const side of ["front", "back", "left", "right"]) {
        const isInner = (leg.name === "R" && side === "left") || (leg.name === "L" && side === "right");
        canvas.fillRegion(leg.base[side], (dx, dy) => {
          // Calça (dy=0..7)
          if (dy <= 7) {
            const innerShade = isInner ? -0.12 : 0;
            // Joelheira sutil no Peacekeeper
            if (p.outfitStyle === "peacekeeper_white" && side === "front" && dy >= 4 && dy <= 5 && dx >= 1 && dx <= 2) {
              return shade(pantsC, -0.18);
            }
            return shade(pantsC, innerShade + (hash2(dx, dy, 960) - 0.5) * 0.07);
          }
          // Coturnos pretos (dy=8..11)
          if (dy === 11) return shade(bootC, -0.3);
          if (side === "front" && dy === 9 && (dx === 1 || dx === 2)) return shade(bootC, 0.16);
          return shade(bootC, (isInner ? -0.1 : 0.02) + (hash2(dx, dy, 961) - 0.5) * 0.06);
        });

        // Overlay: cano da bota + barra da túnica/bolso lateral
        canvas.fillRegion(leg.ov[side], (dx, dy) => {
          if (dy === 0 && p.outfitStyle === "peacekeeper_white") return shade(parseHex(p.upper), -0.08);
          if (dy === 8) return shade(bootC, 0.12);
          if (dy === 2 && !isInner && (side === "left" || side === "right") && p.outfitStyle === "peacekeeper_white") {
            return shade(beltC, 0.08);
          }
          return null;
        });
      }
    }
  }
}

export function generateSkinBuffer(palette, type = "wide") {
  const canvas = new PixelCanvas(64, 64);
  paintHead(canvas, palette);
  paintTorso(canvas, palette);
  paintArms(canvas, palette, type);
  paintLegs(canvas, palette);
  return canvas;
}

/* ───────────────────────── Gerador de Preview UV Ampliado (8x) ───────────────────────── */

function renderUvGridPreview(skinEntries, outPath, scale = 8) {
  const pad = 24;
  const gap = 32;
  const tile = 64 * scale;
  const totalW = pad * 2 + skinEntries.length * tile + Math.max(0, skinEntries.length - 1) * gap;
  const totalH = pad * 2 + tile;

  const canvas = new PixelCanvas(totalW, totalH);
  // Fundo escuro elegante de estúdio
  canvas.rect(0, 0, totalW, totalH, parseHex("#11151e"));

  skinEntries.forEach((entry, idx) => {
    const ox = pad + idx * (tile + gap);
    const oy = pad;
    const decoded = decodePng(fs.readFileSync(entry.file));

    // Quadriculado xadrez para evidenciar transparência das camadas overlay
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const bg = (x + y) % 2 === 0 ? [28, 34, 46, 255] : [22, 27, 38, 255];
        const o = (y * 64 + x) * 4;
        const r = decoded.rgba[o];
        const g = decoded.rgba[o + 1];
        const b = decoded.rgba[o + 2];
        const a = decoded.rgba[o + 3] / 255;
        const blended = [
          clamp(r * a + bg[0] * (1 - a)),
          clamp(g * a + bg[1] * (1 - a)),
          clamp(b * a + bg[2] * (1 - a)),
          255,
        ];
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            // Linha sutil de grade a cada 8px (limites UV)
            const isMajor = (x % 8 === 0 && sx === 0) || (y % 8 === 0 && sy === 0);
            const col = isMajor ? mixRgb(blended, [255, 255, 255, 255], 0.14) : blended;
            canvas.set(ox + x * scale + sx, oy + y * scale + sy, col);
          }
        }
      }
    }

    // Moldura fina ao redor de cada folha UV 64x64
    const borderCol = parseHex("#4b5973");
    for (let i = -1; i <= tile; i++) {
      canvas.set(ox + i, oy - 1, borderCol);
      canvas.set(ox + i, oy + tile, borderCol);
      canvas.set(ox - 1, oy + i, borderCol);
      canvas.set(ox + tile, oy + i, borderCol);
    }
  });

  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  fs.writeFileSync(path.resolve(outPath), canvas.toPng());
  console.log(`[uv-preview] Salvo (${totalW}x${totalH}, escala ${scale}x): ${path.resolve(outPath)}`);
}

/* ───────────────────────── Atualiza manifest.json automaticamente ───────────────────────── */

function syncManifestIfNeeded(outPath) {
  const absOut = path.resolve(outPath);
  const voxelRoot = path.resolve("public/voxel-assets");
  const manifestPath = path.join(voxelRoot, "manifest.json");
  if (!absOut.startsWith(voxelRoot) || !fs.existsSync(manifestPath)) return;

  const rel = "voxel-assets/" + path.relative(voxelRoot, absOut).replace(/\\/g, "/");
  const cat = rel.split("/")[1];
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8").replace(/^\uFEFF/, ""));
  if (!manifest[cat]) manifest[cat] = [];
  if (!manifest[cat].includes(rel)) {
    manifest[cat].push(rel);
    manifest[cat].sort();
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");
    console.log(`[manifest] Adicionado: ${rel}`);
  }
}

/* ───────────────────────── CLI ───────────────────────── */

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        args[k] = true;
      } else {
        args[k] = next;
        i++;
      }
    }
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));

  // Modo especial: gerar grid UV 8x lado a lado
  if (args["uv-sheet"]) {
    const files = String(args["uv-sheet"])
      .split(",")
      .map((f) => f.trim())
      .filter(Boolean)
      .map((file) => ({ file }));
    const out = args["uv-out"] || "out/uv-preview.png";
    const scale = Number(args.scale || 8);
    renderUvGridPreview(files, out, scale);
    return;
  }

  if (!args.out) {
    console.error("Uso: node scripts/generate-voxel-skin.mjs --out <saida.png> [--type wide|slim] [--photo <foto.jpg>] [--palette '<json>|arquivo.json'] [--preset lucy_gray|snow_capitol|snow_academy]");
    process.exit(1);
  }

  const outPath = args.out;
  const inferredType = /(^|[\\/])slim([\\/]|$)/i.test(outPath) ? "slim" : "wide";
  const type = (args.type || inferredType).toLowerCase();
  if (type !== "wide" && type !== "slim") {
    throw new Error(`--type deve ser 'wide' ou 'slim' (recebido: ${type})`);
  }

  // 1) Base do preset (se especificado ou inferido pelo nome do arquivo)
  let presetKey = args.preset || "default";
  if (!args.preset) {
    const baseName = path.basename(outPath, ".png").toLowerCase();
    if (PRESETS[baseName]) presetKey = baseName;
  }
  let palette = { ...PRESETS.default, ...(PRESETS[presetKey] || {}) };

  // 2) Se --photo for fornecido e existir, extrai cores da foto como camada intermediária
  if (args.photo) {
    if (fs.existsSync(args.photo)) {
      const extracted = extractPaletteFromPhoto(args.photo);
      if (extracted) {
        console.log(`[photo] Paleta extraída de ${args.photo}:`, extracted);
        palette = { ...palette, ...extracted };
      }
    } else {
      console.warn(`[photo] Arquivo não encontrado (${args.photo}); usando preset '${presetKey}' + --palette.`);
    }
  }

  // 3) Se --palette for fornecido (JSON inline ou caminho de arquivo), sobrescreve
  if (args.palette) {
    let raw = args.palette;
    if (fs.existsSync(raw)) raw = fs.readFileSync(raw, "utf8");
    const custom = JSON.parse(raw);
    palette = { ...palette, ...custom };
  }

  // 4) Gera o PNG 64x64 RGBA
  const canvas = generateSkinBuffer(palette, type);
  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  fs.writeFileSync(path.resolve(outPath), canvas.toPng());
  console.log(`[skin] Gerado (${type}, 64x64): ${path.resolve(outPath)}`);

  // 5) Sincroniza manifest.json se estiver em public/voxel-assets/
  syncManifestIfNeeded(outPath);

  // 6) Preview UV individual opcional
  if (args["uv-preview"]) {
    renderUvGridPreview([{ file: outPath }], args["uv-preview"], Number(args.scale || 8));
  }
}

main();
