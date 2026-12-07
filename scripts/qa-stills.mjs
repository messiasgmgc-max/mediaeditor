// Renderiza vários frames de QA com um único bundle.
// Uso: node scripts/qa-stills.mjs <CompositionId> <frame,frame,...> [outPrefix] [props.json]
import { readFileSync } from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const [id, framesArg, prefix = "qa", propsFile] = process.argv.slice(2);
const inputProps = propsFile ? JSON.parse(readFileSync(propsFile, "utf8")) : {};
const frames = framesArg.split(",").map(Number);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id, inputProps });
for (const frame of frames) {
  const output = path.resolve(`out/${prefix}_${id}_${frame}.png`);
  await renderStill({ serveUrl, composition, frame, output, inputProps, chromiumOptions: { gl: "angle" } });
  console.log(output);
}
