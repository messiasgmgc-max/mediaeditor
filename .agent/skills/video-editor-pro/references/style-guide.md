# Visual & Audio Style Guide (Fey / Goularte / Modern Human-First Explainers)

## 1. Human-First Hybrid Rule (CRITICAL)
- **Never erase the creator's humanity or crop their full-bleed frame.** Keep the creator's real video (`9:16` or `16:9`) **100% full-bleed edge-to-edge** — NEVER slap a giant opaque black wall across the bottom 30% that turns a vertical video into a cramped square!
- If the raw source already has burned-in captions (e.g. a re-edit of an already-posted TikTok), **do NOT layer duplicate captions or an opaque black box over them** — keep the full-bleed 9:16 video 100% intact and focus all motion design in the clean upper/mid creative space. Only render `<TikTokCaptions />` when editing clean/unsubtitled footage or voiceovers.
- **NEVER pin static circles/boxes onto handheld moving footage.** On handheld phone recordings, camera motion immediately breaks static circles. Use floating stickers, 3D cards, HUD pills, and compact floating panels instead — reserve pinned highlights strictly for locked screen recordings.
- **Exact word-level synchronization (MANDATORY).** Always inspect exact `startFrame` of every trigger word in `transcript.json` before placing any pop-up, sticker, or SFX — never approximate by segment start.

## 5. Sound Design Mixing Levels & Signature Foley
- **Voiceover (`voice_clean.mp3`)**: `volume={1.0}` (pre-normalized to `-14 LUFS`).
- **Organic Analog/Foley SFX (`sfx_analog/`)** — ALWAYS prefer `paper_slap`, `shutter_click`, `wood_tock`, `kalimba_warm`, `tape_stop`, `felt_marker`, `sub_pulse`, `retro_chime`, `velvet_air` over generic digital pop/whoosh/ding beeps!
- **Subtle tactile levels**: Keep SFX between **`0.12–0.24`** (never loud or jarring over speech).
- **Background music (optional)**: `0.06–0.10`.

## 2. Eclectic Module Palette (Mix & Match!)
Alternate across these distinct visual languages throughout a video:
1. **Paper Cutout / Brutalist Stickers** — Warm cream `#FFF8E7`, bold ink borders (`4–5px solid #111`), hard offset shadow (`10px 10px 0 #111`), scotch-tape strip, tilted angle.
2. **Hand-Drawn Marker Annotations** — Self-drawing SVG circles, curved arrows, underlines, and highlighter sweeps directly over the creator's live footage pointing at what their hand/cursor is referencing.
3. **3D Perspective Flip Badges** — True CSS `perspective` + `rotateY`/`rotateX` glossy cards with vibrant brand-specific palettes (solar orange, emerald mint, electric cobalt, crimson).
4. **Retro OS / Meme Popups** — Classic Windows 95 / terminal / CRT dialogs (`#C0C0C0` bevels, blue title bar) for jokes, plot twists, and comedic beats.
5. **Blueprint / Editorial Split-Screen** — Real video smoothly shrinks to the top half while a vibrant cobalt blueprint (`#0B3D91`), warm editorial paper (`#F4EFE6`), or neon HUD panel slides in below for diagrams, checklists, and comparisons.
6. **Frosted Glass Live Overlays** — Translucent `backdrop-filter` floating pills/toggles directly over the live video so the real screen/action breathes underneath.

## 2B. Flagship Product Presentation Style (Apple / Samsung Liquid Glass + Real 3D)
When creating **product presentations, SaaS demos, commercials, or animated pitches** (e.g. PhoneCenter, apps, websites):
- **Discreet Liquid Glass**: Ultra-refined translucent dark glass (`rgba(15, 23, 42, 0.52)`), `1px` specular light-catching edge highlights (`inset 0 1px 0 rgba(255,255,255,0.22)`), soft blurred depth, deep obsidian/navy studio backdrop (`#04070F → #0B1224`) with subtle ambient blue/indigo/emerald blooms — NEVER loud neon borders or cluttered stickers.
- **True 3D WebGL (`@remotion/three` + `@react-three/fiber`)**: Use deterministic `useCurrentFrame()` to drive silky metallic/glass 3D hardware (smartphones, laptops, translucent glass slabs, floating light orbs) with studio rim lighting.
- **Fluid Apple-Curve Motion**: Prefer smooth cubic-bezier easing (`Easing.bezier(0.22, 1, 0.36, 1)`) and critically damped springs (`damping: 22–28, stiffness: 120–160`) for effortless luxury glide instead of cartoonish bounce.
- **Bento Grids & REAL Product UI (MANDATORY)**: Whenever the user has a real local website/app codebase (e.g. Next.js / React), **ALWAYS run the real dev server and capture real high-resolution screenshots or recordings of the actual screens** instead of inventing lookalike mockups! Place the real screenshots inside sleek 3D hardware frames (3D iPhone / Liquid Glass Desktop Frame) and animate the cursor over the real buttons/sections.

## 3. Core Retention Principles
- **First 3 seconds decide everything**: Start immediately with real footage + bold overlay motion + crisp `thud`/`marker` SFX.
- **Dynamic camera**: Apply subtle zoom punches (`1.0 → 1.12`) on emphasis words and smooth framing shifts when transitioning between full-screen footage and split-screen.
- **Visual beat every 3–5 seconds**: Sync arrows, stickers, 3D badges, split-screens, or humor stamps to exact word timestamps in `transcript.json`.
- **Clean caption handling**: If source footage already has baked-in captions (e.g., from a previous TikTok export), cover that exact horizontal band cleanly with a dynamic frosted caption dock or split-screen panel so double captions never appear.

## 4. Safe Zones & Layout
### TikTok / Reels / YouTube Shorts (`1080x1920`)
- **Top margin**: Keep headers/step pills at `top: 64–140px`.
- **Bottom margin**: Place captions around `bottom: 220–260px`, leaving room for TikTok's bottom metadata bar and right-side action buttons (`right >= 120px` clear on lower-right).
- **Font sizes**: Punchy stickers `36–52px`, headlines `64–80px`, captions `48–56px`.

### YouTube (`1920x1080`)
- Full-bleed creator footage with side-panel split-screens (left/right 50/50), lower-third stickers, and animated annotations over the live screen.

## 5. Sound Design Mixing Levels
- **Voiceover (`voice_clean.mp3`)**: `volume={1.0}` (pre-normalized to `-14 LUFS`).
- **SFX (`SfxCue`)**: `0.28–0.48` (tactile, punchy, never louder than voice).
- **Background music (optional)**: `0.06–0.11`.
