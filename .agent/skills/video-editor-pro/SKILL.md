---
name: video-editor-pro
description: >-
  MediaEditor (Lumina 3D Studio) — Professional local 3D, Liquid Glass, and motion
  graphics video production pipeline for 16:9 (YouTube/Keynote) and 9:16
  (TikTok/Reels/Shorts) using Remotion 4, Three.js, FFmpeg, and Faster-Whisper.
  Use whenever the user asks to edit a video, create a product/app presentation,
  animate a voiceover, render 3D/Liquid Glass showcases, add word-by-word captions,
  or master audio.
---

# Video Editor Pro — MediaEditor (Remotion 3D + Liquid Glass + Whisper + FFmpeg)

This skill produces high-retention, broadcast-ready 16:9 (`1920x1080`) and 9:16 (`1080x1920`) videos at 60fps using the 100% free, zero-watermark local studio at:

`C:\Users\Ivan\DESENV\mediaeditor` (GitHub: `https://github.com/messiasgmgc-max/mediaeditor`)

Read [style-guide.md](./references/style-guide.md) before designing scenes to match pacing, typography, safe zones, and sound design.

## End-to-End Production Workflow

### Step 1: Process Audio & Generate Word-Level Timestamps
Run the Python pipeline inside `pipeline/` to master voice audio (`-14 LUFS`, crisp presence/air, de-mud), optionally cut dead silences, and generate exact frame-synced word timestamps (`transcript.json`) and `subtitles.srt` via Faster-Whisper:

```powershell
Set-Location "C:\Users\Ivan\DESENV\mediaeditor\pipeline"
uv run python process_voice.py `
  --input "C:\path\to\raw_audio_or_video.mp4" `
  --out-dir "..\public\projects\<project_slug>" `
  --model small `
  --lang pt `
  --fps 60
```

- Pass `--cut-silence` when editing raw talking-head footage with pauses; omit it when preserving exact user pacing.
- Or generate a **100% free studio-grade PT-BR/EN neural narrator** (zero API key, calm pacing, exact 60fps word timings + `-14 LUFS` mastering) using `edge-tts`:
  ```powershell
  Set-Location "C:\Users\Ivan\DESENV\mediaeditor"
  uv run --project pipeline python pipeline/generate_neural_voice.py `
    --script acts.json --voice antonio --rate +0% --out-dir public/projects/<project_slug>
  ```
  (Presets: `antonio` = `pt-BR-AntonioNeural`, `thalita` = `pt-BR-ThalitaMultilingualNeural`, `francisca` = `pt-BR-FranciscaNeural`.)
- Generate/refresh copyright-free analog SFX & Keynote ambient-tech BGM anytime via:
  `npm run setup:audio`

### Step 2: Real System Captures & Privacy Blur (When Presenting Apps/Sites)
- Capture real screenshots from the running app/site rather than inventing fake UIs.
- Blur any sensitive store/customer/email/CNPJ info with:
  ```powershell
  uv run --project pipeline python pipeline/sanitize_screens.py --input raw.png --output clean.png --region x,y,w,h --sigma 12
  ```
- Present real screenshots inside `<LiquidGlassSlab />` (`src/components/LiquidGlassSlab.tsx`) so they float in 3D with cursor-tracking tilt, specular spotlight, floating 3D cursor, and zero UI cropping.

### Step 3: Build the Remotion Composition
Create `src/compositions/<ProjectName>.tsx` and register it in `src/Root.tsx`.

Core reusable components in `src/components/`:
- `IPhone16Pro3D` (`IPhone16ProStage`) — sculpted titanium 3D iPhone 16 Pro with exact 1:1 OLED screen (`780x1676`), Dynamic Island, and orbital halos.
- `LiquidGlassSlab` (`LiquidGlassSlab`, `LiquidGlassCard`, `InteractiveCursor`) — true 3D cursor-tracking Liquid Glass display slab with layered titanium rim and floating `translateZ` badges/toasts.
- `CreativeModules` — `PaperSticker`, `HandDrawnArrowCallout`, `HandDrawnCircle`, `FlipBrandCard3D`, `Win95ComedyPopup`, `BlueprintDock`, `ComicPlotTwistOverlay`, `FloatingHudPill`.
- `TikTokCaptions`, `SfxCue`, `MotionBackground`, `KineticText`, `FloatingCard`, `ExplainerVisuals`, `TechMockups`.

### Step 4: Mandatory Visual QA Before Full Render
1. Run `npm run typecheck`.
2. Render 3–6 representative still frames (`--gl=angle` for WebGL 3D scenes) and inspect them with `read_file`:
   ```powershell
   npx remotion still src/index.ts <CompositionId> out/qa_preview.png --frame=120 --gl=angle
   ```

### Step 5: Render Final 1080p 60fps MP4
```powershell
Set-Location "C:\Users\Ivan\DESENV\mediaeditor"
npx remotion render src/index.ts <CompositionId> out/<project_slug>.mp4 --codec=h264 --crf=18 --gl=angle --concurrency=6
```

- Interactive Remotion Studio preview: `npm run studio`
- MediaEditor Web Portal (`http://localhost:4173`): `npm run site`
