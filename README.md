<div align="center">

# ✦ MediaEditor
### Estúdio Próprio de Vídeos 3D, Liquid Glass & Motion Design

![Remotion 4](https://img.shields.io/badge/Remotion-4.0-3b82f6?style=for-the-badge&logo=react&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-WebGL_3D-06b6d4?style=for-the-badge&logo=threedotjs&logoColor=white)
![FFmpeg](https://img.shields.io/badge/FFmpeg-60fps_H.264-10b981?style=for-the-badge&logo=ffmpeg&logoColor=white)
![Faster-Whisper](https://img.shields.io/badge/Faster--Whisper-Legendas_IA-8b5cf6?style=for-the-badge&logo=python&logoColor=white)

Crie apresentações estilo **Apple / Samsung Keynote**, reels virais em **9:16**, vídeos de YouTube em **16:9**, demonstrações reais de sistemas em placas **3D Liquid Glass** e narrações masterizadas — **100% local, gratuito e sem marca d'água**.

<br />

![MediaEditor 3D Liquid Glass Preview](./docs/preview_3d_keynote.png)

</div>

---

## ⚡ Início Rápido (Clone em qualquer lugar)

```bash
git clone https://github.com/messiasgmgc-max/mediaeditor.git
cd mediaeditor
npm install
```

### 🎬 Abrir o Estúdio Visual (Timeline ao vivo no navegador)
```bash
npm run studio
```

### 🌐 Abrir o Site / Portal Web do MediaEditor
```bash
npm run site
# http://localhost:4173
```

### 🚀 Renderizar em Full HD 60fps
```bash
# Apresentação Keynote 3D em 16:9 (1920x1080)
npm run render:keynote:16x9

# Apresentação Keynote 3D em 9:16 (1080x1920 — Reels / TikTok / Shorts)
npm run render:keynote:9x16

# Demo Explainer Cinético
npm run render:demo
npm run render:demo:9x16
```

---

## ✨ Recursos Incluídos

| Módulo | O que faz | Arquivo |
|---|---|---|
| **iPhone 16 Pro 3D** | Modelo esculpido em Three.js com titânio chanfrado, câmeras Pro, moldura OLED preta concêntrica, Dynamic Island e proporção exata 1:1 | `src/components/IPhone16Pro3D.tsx` |
| **Painel 3D Liquid Glass** | Transforma qualquer tela/sistema real em uma placa 3D flutuante que inclina, ilumina e dá foco seguindo o cursor ao vivo (sem cortes!) | `src/components/LiquidGlassSlab.tsx` |
| **Templates Keynote** | Composições prontas em 16:9 e 9:16 com transição suave, badges em `translateZ` e SFX analógicos sincronizados | `src/compositions/LuminaKeynoteTemplate.tsx` |
| **Módulos Criativos Híbridos** | Stickers de papel, setas desenhadas à mão, cards 3D giratórios, popups retrô e HUDs em vidro para edições sobre vídeo real | `src/components/CreativeModules.tsx` |
| **Legendas IA Palavra por Palavra** | Destaque dinâmico sincronizado ao frame exato da fala para TikTok, Reels e Shorts | `src/components/TikTokCaptions.tsx` |
| **Narrador Neural Gratuito (IA)** | Vozes neurais PT-BR/EN de estúdio (`AntonioNeural`, `ThalitaMultilingualNeural`) sem API key, com pausas entre atos, controle de velocidade, masterização `-14 LUFS` e timestamps por palavra em 60fps | `pipeline/generate_neural_voice.py` |
| **Masterização de Voz + Whisper** | Equalização vocal brilhante e definida (`-14 LUFS`), corte opcional de silêncio e transcrição automática em JSON + SRT | `pipeline/process_voice.py` |
| **SFX Analógicos & Trilha Keynote** | Gerador procedural de foley orgânico (`velvet_air`, `shutter_click`, `kalimba_warm`, `sub_pulse`) e trilha ambiente 48kHz sem copyright | `pipeline/generate_analog_sfx.py` · `pipeline/compose_keynote_bgm.py` |
| **Blur de Privacidade** | Ocultação automática com blur gaussiano em regiões sensíveis de prints reais antes da animação 3D | `pipeline/sanitize_screens.py` |
| **Portal Web Próprio** | Site Liquid Glass interativo com cards 3D e gerador de comandos de render pronto para rodar local ou publicar | `web/` |

---

## 🗂️ Estrutura do Repositório

```text
mediaeditor/
├── src/
│   ├── components/
│   │   ├── IPhone16Pro3D.tsx         # iPhone 16 Pro Titanium 3D (WebGL)
│   │   ├── LiquidGlassSlab.tsx       # Painel 3D Liquid Glass com rastreio de cursor
│   │   ├── CreativeModules.tsx       # Overlays híbridos e motion graphics
│   │   ├── TikTokCaptions.tsx        # Legendas dinâmicas palavra por palavra
│   │   └── SfxCue.tsx                # Disparador de efeitos sonoros
│   ├── compositions/
│   │   ├── LuminaKeynoteTemplate.tsx # Template Keynote 3D (16:9 e 9:16)
│   │   └── DemoShowcase.tsx          # Template Explainer cinético
│   ├── Root.tsx                      # Registro das composições
│   └── theme.ts                      # Temas visuais e tipografia
├── pipeline/                         # Scripts Python (uv + FFmpeg + Faster-Whisper)
├── web/                              # Site próprio Liquid Glass + Gerador CLI
├── public/
│   ├── sfx_analog/                   # Pack de SFX orgânicos pronto para uso
│   └── sfx/                          # Pack de SFX rápidos de UI/motion
├── .agent/skills/video-editor-pro/   # Skill pronta para agentes Antigravity
└── scripts/serve-site.mjs            # Servidor local zero-dependência do site
```

---

## 🎵 Clipe de letra em blocos 3D (para qualquer música)

Composição `VoxelLyric` (`src/compositions/VoxelLyric.tsx`): a letra cai palavra por palavra, no tempo da
música, em blocos 3D texturizados, dentro de um mundo voxel com dois personagens articulados. O clipe é dirigido
por uma **timeline** (`scenes[]`): cada cena escolhe cenário, skins, pose, câmera e versos. Sem timeline, ela é
montada sozinha a partir da letra, seguindo o roteiro do tema.

```bash
npm run clipe:demo                      # gera uma musiquinha de exemplo e renderiza o clipe dela

npm run clipe -- "C:/musicas/minha.mp3" --tema sertanejo --titulo "Minha Música" --artista "Fulano"
```

O comando ouve a voz com o Faster-Whisper (tempo de cada palavra), descobre o BPM, grava
`public/projects/<pasta>/lyric.json` e renderiza em `out/clipe_<pasta>_<formato>.mp4`.

| Opção | Para quê |
|---|---|
| `--tema` | `romantico`, `sertanejo`, `festa` (funk/pop), `gospel`, `rock` (rock/trap), `lofi` |
| `--formato` | `9x16` (padrão), `16x9`, `1x1` ou `todos` |
| `--letra letra.txt` | usa a sua letra, um verso por linha; o Whisper só dá o tempo (corrige palavra ouvida errada) |
| `--na-batida` | não ouve a voz: solta a letra do `--letra` no ritmo (instrumental) |
| `--inicio 42 --fim 78` | recorta um trecho da música, em segundos |
| `--modelo medium` | entende melhor voz cantada (mais lento na primeira vez) |
| `--so-preparar` / `--so-render` | para revisar o `lyric.json` antes de renderizar |

Para ajustar na mão: edite o `lyric.json` (texto e tempo de cada palavra; `"cena": "snow_aurora"` em uma linha
força o cenário dali em diante) e rode `npm run clipe -- --so-render --pasta <pasta>`. O tema (`src/voxel/themes.ts`)
define a ordem das cenas do roteiro automático.

**Timeline (controle central).** Para dirigir cena a cena, passe `--timeline arquivo.json` ou salve o arquivo como
`public/projects/<pasta>/timeline.json` (exemplo pronto: `docs/voxel_timeline_exemplo.json`):

```bash
npm run clipe -- --so-render --pasta clipe_demo --timeline docs/voxel_timeline_exemplo.json
```

| Campo da cena | Valores |
|---|---|
| `startFrame`, `durationInFrames` | em quadros (30 fps) |
| `environmentPreset` | `sunset_lake`, `snow_aurora`, `cherry_island`, `aquarium_underwater`, `diorama_rooms` |
| `character1Skin`, `character2Skin` | caminho de uma skin 64x64 dentro de `public/` (ex.: `voxel-assets/entity/player/wide/steve.png`); `/slim/` no caminho usa braço de 3px |
| `pose` | `idle`, `sitting_swing`, `walking_holding_hands`, `looking_at_each_other`, `jumping`, `lying_heart` |
| `cameraPreset` | `orbit`, `top_down_heart`, `vertical_pan`, `close_up` |
| `lyrics3D[]` | `text`, `startFrame` (quadro absoluto), `wordFrames[]`, `endFrame`, `textures[]` (PNGs de `voxel-assets/block/`) |
| `room` | só em `diorama_rooms`: andar do casal (0 a 2) |

Cenas seguidas no mesmo cenário emendam pose e câmera com `spring()`, sem corte. Módulos em `src/voxel/`:
`VoxelCharacter.tsx` (rig e poses), `VoxelEnvironment.tsx` (cenários, luz, névoa, partículas), `VoxelTypography.tsx`
(letras em blocos), `VoxelCamera.tsx` e `timeline.ts`. Texturas vêm de `public/voxel-assets` (ver `manifest.json`).
Use só músicas que você tem direito de publicar.

---

## 📲 Vídeo de captação Phone Center (plano Intermediário)

Composição `PhoneCenterLeads` (`src/compositions/PhoneCenterLeads.tsx`), 9:16 e 16:9, ~70s a 60fps:
gancho do fiado → painel real → bot no WhatsApp → fiado (`abater`), `!checarimei`, `!broadcast` →
caderno x sistema e migração do MercadoPhone → **Intermediário 7 dias grátis, sem cartão** → CTA `app.phonecenter.tech/assinar`.

Nada é inventado: as telas são capturas reais (`public/brands/phonecenter/screens_hd` e `screens_clean`), os
textos do bot são os templates do PAINELCELULAR (só nomes/valores são de exemplo, e o vídeo avisa) e os preços
vêm de `src/lib/planos-config.ts`. O CRM (plano Avançado) fica de fora.

```bash
npm run capture:phonecenter          # recaptura as seções da /assinar em HD (Chrome + playwright-core)
npm run qa:stills -- PhoneCenterLeads9x16 300,1300,2330,3500,4150 qa_leads/v
npm run render:leads:9x16
npm run render:leads:16x9
```

Narração: `public/projects/phonecenter_leads/acts.json` → `pipeline/generate_neural_voice.py`; a linha do tempo
das palavras fica em `src/data/phonecenter_leads_timeline.ts` e todas as animações sincronizam pela palavra falada.

---

## 🎙️ Pipeline de Áudio, Voz IA e Privacidade

Requer **FFmpeg** e **[uv](https://docs.astral.sh/uv/)** (Python gerenciado automaticamente):

```bash
# 1. Regenerar pack de SFX analógicos + trilha Keynote 48kHz livre de direitos
npm run setup:audio

# 2. Gerar narração neural gratuita (PT-BR) com pausas calmas e timestamps 60fps
npm run voices   # lista vozes PT-BR disponíveis (antonio, thalita, francisca)
uv run --project pipeline python pipeline/generate_neural_voice.py \
  --text "Conheça o MediaEditor. Vídeos em 3D e Liquid Glass com ritmo de estúdio." \
  --voice antonio --rate +0% --out-dir public/projects/meu_video

# 3. Masterizar sua própria voz (-14 LUFS) e gerar legendas + timestamps em 60fps
uv run --project pipeline python pipeline/process_voice.py \
  --input caminho/para/voz.mp3 \
  --out-dir public/projects/meu_video \
  --model small --lang pt --fps 60

# 4. Aplicar blur gaussiano em dados sensíveis de prints reais
uv run --project pipeline python pipeline/sanitize_screens.py \
  --input raw.png --output clean.png --region 220,10,180,44 --sigma 12
```

---

## 🤖 Integração Direta com Antigravity

Este repositório já inclui a skill completa em [`.agent/skills/video-editor-pro/SKILL.md`](./.agent/skills/video-editor-pro/SKILL.md). Basta abrir o projeto como workspace (ou clonar em qualquer máquina) e pedir diretamente ao agente:

> *"Crie uma apresentação 16:9 e 9:16 do meu sistema com Liquid Glass 3D, iPhone 3D, áudio masterizado e SFX analógicos."*

---

## 📜 Licença

Uso pessoal e comercial livre para seus projetos e vídeos.
