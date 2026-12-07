#!/usr/bin/env node
/**
 * Clipe de letra em blocos 3D para QUALQUER música.
 *
 *   npm run clipe -- "C:/musicas/minha.mp3" --tema sertanejo --titulo "Minha Música" --artista "Fulano"
 *
 * Opções:
 *   --tema      romantico | sertanejo | festa | gospel | rock | lofi   (padrão: romantico)
 *   --formato   9x16 | 16x9 | 1x1 | todos                              (padrão: 9x16)
 *   --letra     arquivo .txt com a letra, um verso por linha (o tempo vem da voz)
 *   --na-batida não ouve a voz: solta a letra do --letra no ritmo (bom para instrumental)
 *   --inicio / --fim   recorta um trecho, em segundos
 *   --lang      idioma da música (pt, en, es...). Padrão: descobre sozinho
 *   --modelo    small | medium | large-v3-turbo. "medium" entende melhor voz cantada
 *   --pasta     nome da pasta em public/projects (padrão: o nome do arquivo)
 *   --so-preparar   só gera o lyric.json (para revisar a letra antes de renderizar)
 *   --so-render     pula a preparação e renderiza a pasta que já existe
 *   --timeline  arquivo .json com o roteiro das cenas (cenário, skins, pose, câmera, versos).
 *               Sem ele, vale public/projects/<pasta>/timeline.json ou o roteiro automático do tema
 *   --skin1 / --skin2   skins do casal no roteiro automático (caminho dentro de public/)
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);

const opcoes = {};
const soltos = [];
const semValor = new Set(["na-batida", "so-preparar", "so-render"]);
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a.startsWith("--")) {
    const nome = a.slice(2);
    if (semValor.has(nome)) opcoes[nome] = true;
    else opcoes[nome] = args[++i];
  } else soltos.push(a);
}

const musica = soltos[0];
if (!musica && !opcoes["so-render"]) {
  console.log('Uso: npm run clipe -- "caminho/da/musica.mp3" [--tema romantico] [--formato 9x16] [--titulo "..."] [--artista "..."]');
  console.log("Temas: romantico, sertanejo, festa, gospel, rock, lofi");
  process.exit(1);
}

const slug = (texto) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "clipe";

const pasta = opcoes.pasta || slug(basename(musica || "clipe", extname(musica || "")));
const tema = opcoes.tema || "romantico";

const rodar = (cmd, lista) => {
  const r = spawnSync(cmd, lista, { cwd: raiz, stdio: "inherit", shell: false });
  if (r.error) {
    console.error(`Não consegui rodar ${cmd}: ${r.error.message}`);
    process.exit(1);
  }
  if (r.status !== 0) process.exit(r.status ?? 1);
};

if (!opcoes["so-render"]) {
  const prep = ["run", "--project", "pipeline", "python", "pipeline/prepare_lyric.py", "-i", resolve(musica), "--pasta", pasta, "--tema", tema];
  if (opcoes.titulo) prep.push("--titulo", opcoes.titulo);
  if (opcoes.artista) prep.push("--artista", opcoes.artista);
  if (opcoes.letra) prep.push("--letra", resolve(opcoes.letra));
  if (opcoes["na-batida"]) prep.push("--na-batida");
  if (opcoes.inicio) prep.push("--inicio", opcoes.inicio);
  if (opcoes.fim) prep.push("--fim", opcoes.fim);
  if (opcoes.lang) prep.push("--lang", opcoes.lang);
  if (opcoes.modelo) prep.push("--model", opcoes.modelo);
  rodar("uv", prep);
}

const lyric = join(raiz, "public", "projects", pasta, "lyric.json");
if (!existsSync(lyric)) {
  console.error(`Não achei ${lyric}. Rode sem --so-render primeiro.`);
  process.exit(1);
}
if (opcoes["so-preparar"]) {
  console.log(`\nPronto para revisar: ${lyric}`);
  console.log(`Depois: npm run clipe -- --so-render --pasta ${pasta} --tema ${tema}`);
  process.exit(0);
}

mkdirSync(join(raiz, "out"), { recursive: true });
const propsArquivo = join(raiz, "out", `clipe_${pasta}.props.json`);
const props = { pasta };
if (opcoes.tema) props.tema = tema;
if (opcoes.timeline) props.timeline = JSON.parse(readFileSync(resolve(opcoes.timeline), "utf8"));
if (opcoes.skin1) props.character1Skin = opcoes.skin1;
if (opcoes.skin2) props.character2Skin = opcoes.skin2;
writeFileSync(propsArquivo, JSON.stringify(props));

const formatos = opcoes.formato === "todos" ? ["9x16", "16x9", "1x1"] : [opcoes.formato || "9x16"];
const cli = join(raiz, "node_modules", "@remotion", "cli", "remotion-cli.js");
for (const formato of formatos) {
  const saida = join("out", `clipe_${pasta}_${formato}.mp4`);
  rodar(process.execPath, [
    cli,
    "render",
    "src/index.ts",
    `VoxelLyric${formato}`,
    saida,
    `--props=${propsArquivo}`,
    "--codec=h264",
    "--crf=18",
    "--gl=angle",
  ]);
  console.log(`\nClipe pronto: ${join(raiz, saida)}`);
}
