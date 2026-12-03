import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FONTS } from "../theme";
import {
  POLITICA_V2_CAPTIONS,
  POLITICA_V2_DURATION_FRAMES,
} from "../data/politica_v2_captions";

export { POLITICA_V2_DURATION_FRAMES };

const RED = "#E11D2E";
const RED_BRIGHT = "#FF2B3A";
const PAPER = "#EFECE4";
const INK = "#121215";

const FAST_SPRING = { damping: 16, stiffness: 230, mass: 0.72 };
const SLAM_SPRING = { damping: 12, stiffness: 270, mass: 0.78 };

const media = (file: string) =>
  staticFile(`projects/politica_geladeira_v2/media/${file}`);

const Sfx: React.FC<{
  name:
    | "sub_pulse"
    | "paper_slap"
    | "shutter_click"
    | "wood_tock"
    | "felt_marker"
    | "tape_stop"
    | "velvet_air";
  from: number;
  volume?: number;
}> = ({ name, from, volume = 0.24 }) => (
  <Sequence from={from} durationInFrames={45}>
    <Audio src={staticFile(`sfx_analog/${name}.wav`)} volume={volume} />
  </Sequence>
);

/**
 * Full-bleed dark editorial real photograph with smooth Ken Burns zoom/pan,
 * moody JJ / ChronosVerse film contrast, and deep vignette.
 */
const EditorialPhotoBackdrop: React.FC<{
  file: string;
  dur: number;
  zoomFrom?: number;
  zoomTo?: number;
  panX?: [number, number];
  panY?: [number, number];
  grayscale?: number;
  brightness?: number;
  crimsonTint?: number;
}> = ({
  file,
  dur,
  zoomFrom = 1.04,
  zoomTo = 1.15,
  panX = [0, 0],
  panY = [0, 0],
  grayscale = 0.35,
  brightness = 0.56,
  crimsonTint = 0.22,
}) => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, dur], [zoomFrom, zoomTo], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const tx = interpolate(frame, [0, dur], panX, {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const ty = interpolate(frame, [0, dur], panY, {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#060608", overflow: "hidden" }}>
      <Img
        src={media(file)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `scale(${scale}) translate(${tx}px, ${ty}px)`,
          filter: `grayscale(${grayscale}) contrast(1.18) brightness(${brightness})`,
        }}
      />
      {/* Moody crimson-obsidian editorial color wash */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 42%, rgba(185, 28, 28, ${crimsonTint}) 0%, rgba(7, 6, 9, 0.72) 66%, rgba(4, 4, 6, 0.94) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * Real looping comedy reaction GIF (converted to crisp 30fps H.264 MP4)
 * mounted inside an authentic Fey / Jansen Moreira dark documentary frame.
 */
const ReactionClipFrame: React.FC<{
  file: string;
  caption?: string;
  width?: number;
  height?: number;
  rotate?: number;
  borderColor?: string;
}> = ({
  file,
  caption,
  width = 860,
  height = 540,
  rotate = -1.2,
  borderColor = "rgba(255,255,255,0.22)",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: FAST_SPRING });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        transform: `rotate(${rotate}deg) scale(${interpolate(pop, [0, 1], [0.86, 1])})`,
      }}
    >
      <div
        style={{
          width,
          height,
          borderRadius: 14,
          overflow: "hidden",
          border: `3px solid ${borderColor}`,
          boxShadow: "0 30px 90px rgba(0,0,0,0.9), 0 0 45px rgba(225,29,46,0.24)",
          backgroundColor: "#09090B",
          position: "relative",
        }}
      >
        <OffthreadVideo
          src={media(file)}
          muted
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
        {/* Subtle film border sheen */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            boxShadow: "inset 0 0 36px rgba(0,0,0,0.45)",
            pointerEvents: "none",
          }}
        />
      </div>
      {caption && (
        <div
          style={{
            marginTop: -18,
            padding: "8px 24px",
            borderRadius: 6,
            backgroundColor: RED,
            color: "#FFFFFF",
            fontFamily: FONTS.mono,
            fontWeight: 900,
            fontSize: 22,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            boxShadow: "0 10px 28px rgba(0,0,0,0.8)",
            zIndex: 10,
          }}
        >
          {caption}
        </div>
      )}
    </div>
  );
};

/**
 * Archival Newspaper / Paper Cutout Card (signature Fey & Jansen Moreira style).
 */
const PaperClipping: React.FC<{
  kicker: string;
  headline: string;
  highlightWord?: string;
  sub?: string;
  rotate?: number;
  width?: number;
}> = ({ kicker, headline, highlightWord, sub, rotate = -1.8, width = 880 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: FAST_SPRING });
  const markProg = interpolate(frame, [10, 32], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const parts = highlightWord ? headline.split(highlightWord) : [headline];

  return (
    <div
      style={{
        width,
        padding: "34px 40px",
        backgroundColor: PAPER,
        color: INK,
        borderRadius: 6,
        boxShadow: "0 28px 80px rgba(0,0,0,0.88), 10px 10px 0 rgba(225, 29, 46, 0.92)",
        transform: `rotate(${rotate}deg) translateY(${interpolate(enter, [0, 1], [45, 0])}px) scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
        opacity: enter,
        position: "relative",
      }}
    >
      {/* Translucent masking tape at top */}
      <div
        style={{
          position: "absolute",
          top: -16,
          left: "50%",
          width: 150,
          height: 30,
          backgroundColor: "rgba(255, 250, 235, 0.55)",
          transform: "translateX(-50%) rotate(-2deg)",
          boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
        }}
      />
      <div
        style={{
          fontFamily: FONTS.mono,
          fontWeight: 900,
          fontSize: 20,
          letterSpacing: "0.14em",
          color: RED,
          borderBottom: "2.5px solid #18181B",
          paddingBottom: 10,
          marginBottom: 16,
          textTransform: "uppercase",
        }}
      >
        {kicker}
      </div>
      <div
        style={{
          fontFamily: FONTS.display,
          fontWeight: 900,
          fontSize: 52,
          lineHeight: 1.08,
          letterSpacing: "-0.025em",
        }}
      >
        {parts.length === 2 ? (
          <>
            {parts[0]}
            <span
              style={{
                position: "relative",
                display: "inline-block",
                padding: "0 8px",
                color: "#FFFFFF",
              }}
            >
              <span
                style={{
                  position: "absolute",
                  inset: "2px 0",
                  width: `${markProg}%`,
                  backgroundColor: RED,
                  zIndex: 0,
                  borderRadius: 4,
                }}
              />
              <span style={{ position: "relative", zIndex: 1 }}>{highlightWord}</span>
            </span>
            {parts[1]}
          </>
        ) : (
          headline
        )}
      </div>
      {sub && (
        <div
          style={{
            marginTop: 14,
            fontFamily: FONTS.sans,
            fontWeight: 600,
            fontSize: 25,
            color: "#3F3F46",
          }}
        >
          {sub}
        </div>
      )}
    </div>
  );
};

/**
 * Framed real photo card (Polaroid / Archival Evidence Frame) with subtle tilt.
 */
const ArchivalPhotoCard: React.FC<{
  file: string;
  label: string;
  width?: number;
  height?: number;
  rotate?: number;
  crossedOut?: boolean;
}> = ({
  file,
  label,
  width = 820,
  height = 500,
  rotate = 1.4,
  crossedOut = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame, fps, config: FAST_SPRING });
  const xPop = crossedOut ? spring({ frame: Math.max(0, frame - 26), fps, config: SLAM_SPRING }) : 0;

  return (
    <div
      style={{
        width,
        padding: "16px 16px 26px",
        backgroundColor: "#141318",
        border: "2px solid rgba(255,255,255,0.16)",
        borderRadius: 10,
        boxShadow: "0 30px 85px rgba(0,0,0,0.92)",
        transform: `rotate(${rotate}deg) scale(${interpolate(p, [0, 1], [0.88, 1])})`,
        opacity: p,
        position: "relative",
      }}
    >
      <div style={{ width: "100%", height, overflow: "hidden", borderRadius: 6, position: "relative" }}>
        <Img
          src={media(file)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: `scale(${interpolate(frame, [0, 160], [1.02, 1.12], { extrapolateRight: "clamp" })})`,
            filter: crossedOut && frame >= 26 ? "grayscale(0.9) brightness(0.5)" : "contrast(1.08)",
          }}
        />
        {crossedOut && frame >= 26 && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `scale(${interpolate(xPop, [0, 1], [2.2, 1])})`,
            }}
          >
            <span
              style={{
                fontFamily: FONTS.display,
                fontWeight: 900,
                fontSize: 280,
                color: RED_BRIGHT,
                textShadow: "0 0 50px rgba(255,43,58,0.9)",
                lineHeight: 1,
              }}
            >
              ✕
            </span>
          </div>
        )}
      </div>
      <div
        style={{
          marginTop: 16,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "0 8px",
        }}
      >
        <span style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 32, color: "#F8FAFC", letterSpacing: "0.02em" }}>
          {label}
        </span>
        <span style={{ fontFamily: FONTS.mono, fontWeight: 700, fontSize: 18, color: RED_BRIGHT }}>
          ● ARQUIVO REAL
        </span>
      </div>
    </div>
  );
};

const Stamp: React.FC<{
  text: string;
  at: number;
  rotate?: number;
  color?: string;
  size?: number;
}> = ({ text, at, rotate = -9, color = RED_BRIGHT, size = 62 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at) return null;
  const p = spring({ frame: frame - at, fps, config: SLAM_SPRING });
  return (
    <div
      style={{
        display: "inline-block",
        padding: "12px 34px",
        border: `6px solid ${color}`,
        borderRadius: 10,
        backgroundColor: "rgba(8, 5, 7, 0.85)",
        boxShadow: `0 0 42px ${color}66`,
        fontFamily: FONTS.display,
        fontWeight: 900,
        fontSize: size,
        letterSpacing: "0.08em",
        color,
        textTransform: "uppercase",
        transform: `rotate(${rotate}deg) scale(${interpolate(p, [0, 1], [2.3, 1])})`,
      }}
    >
      {text}
    </div>
  );
};

const ImpactCut: React.FC<{
  dur: number;
  shakeAt?: number[];
  children: React.ReactNode;
}> = ({ dur, shakeAt = [], children }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [0, 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const exit = interpolate(frame, [dur - 6, dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  let sx = 0;
  let sy = 0;
  for (const hit of shakeAt) {
    const dt = frame - hit;
    if (dt >= 0 && dt < 12) {
      const mag = (1 - dt / 12) * 14;
      sx += Math.sin(dt * 3.1) * mag;
      sy += Math.cos(dt * 3.7) * mag * 0.7;
    }
  }

  return (
    <AbsoluteFill style={{ opacity: enter * exit, transform: `translate(${sx}px, ${sy}px)` }}>
      {children}
    </AbsoluteFill>
  );
};

/**
 * Clean JJ / ChronosVerse / Fey / Jansen Moreira Documentary Typography Captions:
 * bold white condensed + vivid crimson active word, heavy cinema shadow, NO clunky neon box!
 */
const EditorialCaptions: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const active = POLITICA_V2_CAPTIONS.find(
    (c) => frame >= c.startFrame && frame <= c.endFrame
  );
  if (!active) return null;

  const pop = spring({
    frame: frame - active.startFrame,
    fps,
    config: { damping: 18, stiffness: 280, mass: 0.5 },
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 54,
        right: 54,
        bottom: 245,
        display: "flex",
        justifyContent: "center",
        zIndex: 95,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "8px 18px",
          maxWidth: 960,
          transform: `translateY(${interpolate(pop, [0, 1], [12, 0])}px)`,
        }}
      >
        {active.words.map((w, idx) => {
          const isNow = frame >= w.startFrame && frame <= w.endFrame + 5;
          const spoken = frame >= w.startFrame;
          return (
            <span
              key={`${w.startFrame}-${idx}`}
              style={{
                fontFamily: FONTS.display,
                fontWeight: 900,
                fontSize: isNow ? 64 : 58,
                lineHeight: 1.08,
                letterSpacing: "-0.02em",
                textTransform: "uppercase",
                color: isNow ? RED_BRIGHT : spoken ? "#FFFFFF" : "rgba(255,255,255,0.68)",
                WebkitTextStroke: "2px rgba(0, 0, 0, 0.92)",
                textShadow: isNow
                  ? "0 6px 26px rgba(0,0,0,0.98), 0 0 32px rgba(255,43,58,0.65)"
                  : "0 6px 22px rgba(0,0,0,0.98)",
                display: "inline-block",
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// MAIN JJ / CHRONOSVERSE / FEY / JANSEN MOREIRA EDITORIAL VIDEO (5642f = 94.04s)
// ============================================================================
export const PoliticaGeladeiraEditorial: React.FC = () => {
  const frame = useCurrentFrame();

  // Subtle documentary analog grain/flicker + minimalist top editorial bar
  const flicker = 0.97 + 0.03 * Math.sin(frame * 0.7);
  const barTitle =
    frame < 620
      ? "BRASÍLIA • PRONUNCIAMENTO"
      : frame < 1420
        ? "CAPÍTULO I • A GELADEIRA"
        : frame < 1980
          ? "CAPÍTULO II • O ARROZ E O FILÉ"
          : frame < 2740
            ? "CAPÍTULO III • A CRISE"
            : frame < 3640
              ? "CAPÍTULO IV • OS BOLETOS"
              : frame < 4320
                ? "CAPÍTULO V • O JULGAMENTO"
                : frame < 5070
                  ? "CAPÍTULO VI • A INVESTIGAÇÃO"
                  : "ARQUIVO FINAL • O QUEIJO";

  return (
    <AbsoluteFill style={{ backgroundColor: "#050507", opacity: flicker }}>
      {/* Clean Audio — ALL 8 'antes' glitches surgically removed! */}
      <Audio
        src={staticFile("projects/politica_geladeira/audio_clean_no_antes.mp3")}
        volume={1.0}
      />

      {/* Subtle Documentary Foley SFX on key cuts & paper slaps */}
      <Sfx name="sub_pulse" from={4} volume={0.26} />
      <Sfx name="paper_slap" from={265} volume={0.28} />
      <Sfx name="velvet_air" from={620} volume={0.22} />
      <Sfx name="shutter_click" from={744} volume={0.26} />
      <Sfx name="wood_tock" from={946} volume={0.26} />
      <Sfx name="paper_slap" from={1450} volume={0.3} />
      <Sfx name="paper_slap" from={1499} volume={0.32} />
      <Sfx name="tape_stop" from={1640} volume={0.26} />
      <Sfx name="sub_pulse" from={1806} volume={0.26} />
      <Sfx name="shutter_click" from={2015} volume={0.24} />
      <Sfx name="shutter_click" from={2102} volume={0.24} />
      <Sfx name="shutter_click" from={2214} volume={0.24} />
      <Sfx name="paper_slap" from={2353} volume={0.32} />
      <Sfx name="paper_slap" from={3014} volume={0.28} />
      <Sfx name="paper_slap" from={3094} volume={0.28} />
      <Sfx name="paper_slap" from={3167} volume={0.28} />
      <Sfx name="sub_pulse" from={3640} volume={0.24} />
      <Sfx name="paper_slap" from={4038} volume={0.32} />
      <Sfx name="paper_slap" from={4591} volume={0.34} />
      <Sfx name="shutter_click" from={4826} volume={0.28} />
      <Sfx name="tape_stop" from={5345} volume={0.3} />
      <Sfx name="sub_pulse" from={5540} volume={0.26} />

      {/* BEAT 1 (0 -> 265): Congresso Nacional à Noite — ChronosVerse Opening */}
      <Sequence from={0} durationInFrames={265}>
        <ImpactCut dur={265}>
          <EditorialPhotoBackdrop
            file="podium_brasil.jpg"
            dur={265}
            zoomFrom={1.04}
            zoomTo={1.16}
            grayscale={0.45}
            brightness={0.62}
            crimsonTint={0.24}
          />
          <AbsoluteFill
            style={{
              justifyContent: "center",
              alignItems: "center",
              padding: "200px 64px 440px",
              textAlign: "center",
              gap: 18,
            }}
          >
            <div style={{ fontFamily: FONTS.mono, fontWeight: 800, fontSize: 24, letterSpacing: "0.26em", color: RED_BRIGHT }}>
              PRONUNCIAMENTO À NAÇÃO
            </div>
            <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 82, lineHeight: 1.0, color: "#FFFFFF", textShadow: "0 12px 40px rgba(0,0,0,0.9)" }}>
              A CRISE DA{" "}
              <span style={{ color: RED_BRIGHT }}>GELADEIRA</span>
            </div>
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 2 (265 -> 510): Newspaper Clipping — "me preocupa muito" */}
      <Sequence from={265} durationInFrames={245}>
        <ImpactCut dur={245} shakeAt={[47]}>
          <EditorialPhotoBackdrop
            file="podium_brasil.jpg"
            dur={245}
            zoomFrom={1.16}
            zoomTo={1.24}
            grayscale={0.85}
            brightness={0.3}
            crimsonTint={0.28}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px" }}>
            <PaperClipping
              kicker="EDIÇÃO EXTRA • BRASÍLIA"
              headline="Uma questão que sinceramente me preocupa muito."
              highlightWord="me preocupa muito."
              sub="Pronunciamento oficial sobre o drama doméstico brasileiro."
              rotate={-1.6}
            />
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 3 (510 -> 735): NASA Brazil Night Satellite — "num país do tamanho do Brasil" */}
      <Sequence from={510} durationInFrames={225}>
        <ImpactCut dur={225}>
          <EditorialPhotoBackdrop
            file="brasil_mapa.jpg"
            dur={225}
            zoomFrom={1.06}
            zoomTo={1.22}
            panX={[-15, 15]}
            grayscale={0.15}
            brightness={0.62}
            crimsonTint={0.2}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 64px 440px", gap: 18 }}>
            <div style={{ fontFamily: FONTS.mono, fontWeight: 800, fontSize: 24, letterSpacing: "0.22em", color: "#FCA5A5" }}>
              TERRITÓRIO NACIONAL • NASA ISS
            </div>
            <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 112, color: "#FFFFFF", letterSpacing: "-0.03em", textShadow: "0 12px 40px rgba(0,0,0,0.95)" }}>
              BRASIL
            </div>
            <div style={{ height: 5, width: 220, backgroundColor: RED_BRIGHT, boxShadow: "0 0 24px #FF2B3A" }} />
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 4 (735 -> 940): Real Fridge Disappointed GIF — "abra a geladeira, olha pra dentro, fecha" */}
      <Sequence from={735} durationInFrames={205}>
        <ImpactCut dur={205}>
          <EditorialPhotoBackdrop
            file="geladeira_vazia.jpg"
            dur={205}
            zoomFrom={1.08}
            zoomTo={1.18}
            grayscale={0.8}
            brightness={0.28}
            crimsonTint={0.22}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px" }}>
            <ReactionClipFrame
              file="gif_fridge.mp4"
              caption="1ª TENTATIVA • NADA"
              width={860}
              height={540}
              rotate={-1.2}
            />
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 5 (940 -> 1085): Real Vintage Clock — "e cinco minutos depois" */}
      <Sequence from={940} durationInFrames={145}>
        <ImpactCut dur={145}>
          <EditorialPhotoBackdrop
            file="relogio_escuro.jpg"
            dur={145}
            zoomFrom={1.06}
            zoomTo={1.26}
            grayscale={0.4}
            brightness={0.55}
            crimsonTint={0.28}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px", gap: 16 }}>
            <div style={{ fontFamily: FONTS.mono, fontWeight: 900, fontSize: 120, color: "#FFFFFF", textShadow: "0 12px 40px rgba(0,0,0,0.95)" }}>
              +05<span style={{ color: RED_BRIGHT }}>:00</span>
            </div>
            <div style={{ fontFamily: FONTS.mono, fontWeight: 800, fontSize: 28, letterSpacing: "0.2em", color: "#FCA5A5" }}>
              MINUTOS DEPOIS...
            </div>
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 6 (1085 -> 1280): Empty Fridge Photo + Confused Travolta GIF — "abre de novo esperando..." */}
      <Sequence from={1085} durationInFrames={195}>
        <ImpactCut dur={195}>
          <EditorialPhotoBackdrop
            file="geladeira_vazia.jpg"
            dur={195}
            zoomFrom={1.04}
            zoomTo={1.16}
            grayscale={0.2}
            brightness={0.65}
            crimsonTint={0.18}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px" }}>
            <ReactionClipFrame
              file="gif_travolta.mp4"
              caption="2ª TENTATIVA • CADÊ A COMIDA?"
              width={860}
              height={520}
              rotate={1.4}
            />
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 7 (1280 -> 1445): Real Empty Fridge Close-Up — "se não tinha comida na primeira vez" */}
      <Sequence from={1280} durationInFrames={165}>
        <ImpactCut dur={165}>
          <EditorialPhotoBackdrop
            file="geladeira_vazia.jpg"
            dur={165}
            zoomFrom={1.06}
            zoomTo={1.22}
            grayscale={0.5}
            brightness={0.48}
            crimsonTint={0.28}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px" }}>
            <ArchivalPhotoCard
              file="geladeira_vazia.jpg"
              label="REALIDADE DA PRATELEIRA"
              rotate={-1.5}
            />
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 8 (1445 -> 1605): Real White Rice + CARTA DE DEMISSÃO — "o arroz vai pedir demissão" */}
      <Sequence from={1445} durationInFrames={160}>
        <ImpactCut dur={160} shakeAt={[54]}>
          <EditorialPhotoBackdrop
            file="arroz.jpg"
            dur={160}
            zoomFrom={1.05}
            zoomTo={1.18}
            grayscale={0.75}
            brightness={0.34}
            crimsonTint={0.26}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px", gap: 22 }}>
            <ArchivalPhotoCard
              file="arroz.jpg"
              label="ARROZ DE ONTEM"
              width={780}
              height={420}
              rotate={-1.8}
            />
            <div style={{ marginTop: -90, zIndex: 20 }}>
              <Stamp text="PEDIU DEMISSÃO" at={52} rotate={-9} size={56} />
            </div>
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 9 (1605 -> 1745): Real Seared Filet Mignon -> Red X — "e aparecer um filé." */}
      <Sequence from={1605} durationInFrames={140}>
        <ImpactCut dur={140} shakeAt={[35]}>
          <EditorialPhotoBackdrop
            file="file_mignon.jpg"
            dur={140}
            zoomFrom={1.04}
            zoomTo={1.16}
            grayscale={0.25}
            brightness={0.45}
            crimsonTint={0.22}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px" }}>
            <ArchivalPhotoCard
              file="file_mignon.jpg"
              label="FILÉ MIGNON ESPONTÂNEO"
              width={840}
              height={500}
              rotate={1.5}
              crossedOut
            />
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 10 (1745 -> 1995): ChronosVerse Editorial Intertitle — "uma questão muito séria" */}
      <Sequence from={1745} durationInFrames={250}>
        <ImpactCut dur={250} shakeAt={[61]}>
          <EditorialPhotoBackdrop
            file="podium_brasil.jpg"
            dur={250}
            zoomFrom={1.1}
            zoomTo={1.24}
            grayscale={0.9}
            brightness={0.32}
            crimsonTint={0.34}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 64px 430px", gap: 28 }}>
            <PaperClipping
              kicker="ANÁLISE ECONÔMICA"
              headline="Uma questão muito séria."
              highlightWord="muito séria."
              sub="O impacto real no dia a dia do brasileiro."
              rotate={1.2}
            />
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 11 (1995 -> 2095): Real 100 Reais — "já enfrenta inflação" */}
      <Sequence from={1995} durationInFrames={100}>
        <ImpactCut dur={100}>
          <EditorialPhotoBackdrop
            file="dinheiro_real.jpg"
            dur={100}
            zoomFrom={1.06}
            zoomTo={1.2}
            grayscale={0.35}
            brightness={0.55}
            crimsonTint={0.3}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px", gap: 16 }}>
            <div style={{ fontFamily: FONTS.mono, fontWeight: 900, fontSize: 30, color: "#FCA5A5", letterSpacing: "0.2em" }}>
              FATOR #01
            </div>
            <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 102, color: "#FFFFFF", textShadow: "0 10px 40px rgba(0,0,0,0.95)" }}>
              INFLAÇÃO <span style={{ color: RED_BRIGHT }}>▲</span>
            </div>
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 12 (2095 -> 2205): Real Calculator & Bills — "enfrenta juros" */}
      <Sequence from={2095} durationInFrames={110}>
        <ImpactCut dur={110}>
          <EditorialPhotoBackdrop
            file="boletos_contas.jpg"
            dur={110}
            zoomFrom={1.06}
            zoomTo={1.2}
            grayscale={0.4}
            brightness={0.52}
            crimsonTint={0.3}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px", gap: 16 }}>
            <div style={{ fontFamily: FONTS.mono, fontWeight: 900, fontSize: 30, color: "#FCA5A5", letterSpacing: "0.2em" }}>
              FATOR #02
            </div>
            <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 106, color: "#FFFFFF", textShadow: "0 10px 40px rgba(0,0,0,0.95)" }}>
              JUROS <span style={{ color: RED_BRIGHT }}>▲</span>
            </div>
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 13 (2205 -> 2345): Real Blue Gas Flame — "enfrenta o preço do gás" */}
      <Sequence from={2205} durationInFrames={140}>
        <ImpactCut dur={140}>
          <EditorialPhotoBackdrop
            file="gas_cozinha.jpg"
            dur={140}
            zoomFrom={1.06}
            zoomTo={1.22}
            grayscale={0.1}
            brightness={0.68}
            crimsonTint={0.22}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px", gap: 16 }}>
            <div style={{ fontFamily: FONTS.mono, fontWeight: 900, fontSize: 30, color: "#FCA5A5", letterSpacing: "0.2em" }}>
              FATOR #03
            </div>
            <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 88, color: "#FFFFFF", textAlign: "center", textShadow: "0 10px 40px rgba(0,0,0,0.95)" }}>
              PREÇO DO <span style={{ color: RED_BRIGHT }}>GÁS</span>
            </div>
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 14 (2345 -> 2740): Real Fridge + Disappointed GIF — "a expectativa dentro da geladeira" */}
      <Sequence from={2345} durationInFrames={395}>
        <ImpactCut dur={395} shakeAt={[8]}>
          <EditorialPhotoBackdrop
            file="geladeira_vazia.jpg"
            dur={395}
            zoomFrom={1.06}
            zoomTo={1.22}
            grayscale={0.55}
            brightness={0.38}
            crimsonTint={0.32}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px", gap: 28 }}>
            <PaperClipping
              kicker="FATOR #04 • O PIOR DE TODOS"
              headline="A EXPECTATIVA dentro da geladeira."
              highlightWord="EXPECTATIVA"
              rotate={-1.4}
            />
            <ReactionClipFrame
              file="gif_fridge.mp4"
              width={720}
              height={400}
              rotate={1.6}
              borderColor={RED_BRIGHT}
            />
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 15 (2740 -> 3005): Real Office Desk + Clock — "trabalhar oito horas por dia" */}
      <Sequence from={2740} durationInFrames={265}>
        <ImpactCut dur={265}>
          <EditorialPhotoBackdrop
            file="trabalho_noite.jpg"
            dur={265}
            zoomFrom={1.05}
            zoomTo={1.18}
            grayscale={0.55}
            brightness={0.45}
            crimsonTint={0.26}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px", gap: 24 }}>
            <ArchivalPhotoCard
              file="relogio_escuro.jpg"
              label="JORNADA: 8 HORAS / DIA"
              width={820}
              height={470}
              rotate={-1.2}
            />
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 16 (3005 -> 3275): Rapid-Fire Real Bills Collage — IMPOSTO, ALUGUEL, ENERGIA */}
      <Sequence from={3005} durationInFrames={270}>
        <ImpactCut dur={270} shakeAt={[9, 89, 162]}>
          <EditorialPhotoBackdrop
            file="boletos_contas.jpg"
            dur={270}
            zoomFrom={1.05}
            zoomTo={1.18}
            grayscale={0.75}
            brightness={0.34}
            crimsonTint={0.32}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "190px 64px 430px", gap: 24 }}>
            {[
              { label: "01. IMPOSTO", at: 9, rot: -2.2 },
              { label: "02. ALUGUEL", at: 89, rot: 1.8 },
              { label: "03. ENERGIA", at: 162, rot: -1.4 },
            ].map((b) => {
              const rel = frame - 3005;
              if (rel < b.at) return null;
              return (
                <div
                  key={b.label}
                  style={{
                    width: "100%",
                    padding: "28px 36px",
                    backgroundColor: PAPER,
                    color: INK,
                    borderRadius: 8,
                    boxShadow: "0 20px 55px rgba(0,0,0,0.88), 8px 8px 0 #E11D2E",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    transform: `rotate(${b.rot}deg)`,
                  }}
                >
                  <span style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 48 }}>{b.label}</span>
                  <span style={{ fontFamily: FONTS.mono, fontWeight: 900, fontSize: 28, color: RED, border: `4px solid ${RED}`, padding: "6px 16px", borderRadius: 6 }}>
                    PAGO
                  </span>
                </div>
              );
            })}
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 17 (3275 -> 3640): Real Supermarket Aisle + Confused Travolta — "lembrar o que comprou no supermercado" */}
      <Sequence from={3275} durationInFrames={365}>
        <ImpactCut dur={365}>
          <EditorialPhotoBackdrop
            file="supermercado.jpg"
            dur={365}
            zoomFrom={1.05}
            zoomTo={1.2}
            grayscale={0.3}
            brightness={0.48}
            crimsonTint={0.22}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px", gap: 22 }}>
            <ReactionClipFrame
              file="gif_travolta.mp4"
              caption="O QUE EU COMPREI MESMO?"
              width={840}
              height={520}
              rotate={-1.4}
            />
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 18 (3640 -> 3915): Real Courtroom Gavel — "discutir esse tema com muita responsabilidade" */}
      <Sequence from={3640} durationInFrames={275}>
        <ImpactCut dur={275}>
          <EditorialPhotoBackdrop
            file="tribunal_martelo.jpg"
            dur={275}
            zoomFrom={1.05}
            zoomTo={1.2}
            grayscale={0.2}
            brightness={0.56}
            crimsonTint={0.24}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px" }}>
            <PaperClipping
              kicker="SESSÃO SOLENE • DEBATE NACIONAL"
              headline="Precisamos discutir com muita responsabilidade."
              highlightWord="muita responsabilidade."
              rotate={1.2}
            />
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 19 (3915 -> 4315): Real Empty Fridge + ABSOLVIDO Stamp — "a culpa não pode ser de quem abriu" */}
      <Sequence from={3915} durationInFrames={400}>
        <ImpactCut dur={400} shakeAt={[123]}>
          <EditorialPhotoBackdrop
            file="geladeira_vazia.jpg"
            dur={400}
            zoomFrom={1.04}
            zoomTo={1.18}
            grayscale={0.6}
            brightness={0.42}
            crimsonTint={0.26}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px", gap: 24 }}>
            <ArchivalPhotoCard
              file="geladeira_vazia.jpg"
              label="QUEM ABRIU A GELADEIRA"
              width={820}
              height={460}
              rotate={-1.4}
            />
            <div style={{ marginTop: -85, zIndex: 20 }}>
              <Stamp text="INOCENTE!" at={123} rotate={-7} color="#10B981" size={68} />
            </div>
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 20 (4315 -> 4570): Real Rice Crossed Out — "o problema não é a falta de comida" */}
      <Sequence from={4315} durationInFrames={255}>
        <ImpactCut dur={255}>
          <EditorialPhotoBackdrop
            file="arroz.jpg"
            dur={255}
            zoomFrom={1.06}
            zoomTo={1.2}
            grayscale={0.85}
            brightness={0.34}
            crimsonTint={0.28}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px" }}>
            <ArchivalPhotoCard
              file="arroz.jpg"
              label="FALTA DE COMIDA"
              width={820}
              height={470}
              rotate={1.5}
              crossedOut
            />
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 21 (4570 -> 4815): Shocked Reaction Meme + FALTA DE VERGONHA */}
      <Sequence from={4570} durationInFrames={245}>
        <ImpactCut dur={245} shakeAt={[21]}>
          <EditorialPhotoBackdrop
            file="geladeira_vazia.jpg"
            dur={245}
            zoomFrom={1.12}
            zoomTo={1.24}
            grayscale={0.9}
            brightness={0.24}
            crimsonTint={0.42}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px", gap: 26 }}>
            <ReactionClipFrame
              file="gif_shock.mp4"
              caption="COMEU E NÃO AVISOU"
              width={800}
              height={500}
              rotate={-1.6}
              borderColor={RED_BRIGHT}
            />
            <div style={{ marginTop: -50, zIndex: 20 }}>
              <Stamp text="FALTA DE VERGONHA" at={21} rotate={-5} size={50} />
            </div>
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 22 (4815 -> 5065): LEGENDARY CHARLIE DAY CONSPIRACY GIF — "vamos investigar com seriedade" */}
      <Sequence from={4815} durationInFrames={250}>
        <ImpactCut dur={250} shakeAt={[10]}>
          <EditorialPhotoBackdrop
            file="investigacao.jpg"
            dur={250}
            zoomFrom={1.06}
            zoomTo={1.22}
            grayscale={0.85}
            brightness={0.32}
            crimsonTint={0.34}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px", gap: 24 }}>
            <ReactionClipFrame
              file="gif_conspiracy.mp4"
              caption="INVESTIGAÇÃO COM SERIEDADE"
              width={880}
              height={540}
              rotate={1.2}
              borderColor={RED_BRIGHT}
            />
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 23 (5065 -> 5270): Brazil Satellite — "porque o Brasil não pode continuar sendo um país" */}
      <Sequence from={5065} durationInFrames={205}>
        <ImpactCut dur={205}>
          <EditorialPhotoBackdrop
            file="brasil_mapa.jpg"
            dur={205}
            zoomFrom={1.08}
            zoomTo={1.24}
            grayscale={0.25}
            brightness={0.55}
            crimsonTint={0.26}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px" }}>
            <PaperClipping
              kicker="CASO EM ABERTO • BRASIL"
              headline="O mistério que precisa de resposta."
              highlightWord="precisa de resposta."
              rotate={-1.2}
            />
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 24 (5270 -> 5535): Real Cheese Photo vanishing + Travolta — "o último pedaço de queijo desaparece" */}
      <Sequence from={5270} durationInFrames={265}>
        <ImpactCut dur={265} shakeAt={[75]}>
          <EditorialPhotoBackdrop
            file="queijo_fatia.jpg"
            dur={265}
            zoomFrom={1.04}
            zoomTo={1.22}
            grayscale={interpolate(frame - 5270, [65, 110], [0.1, 0.95], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
            brightness={interpolate(frame - 5270, [65, 110], [0.68, 0.25], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
            crimsonTint={0.28}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "180px 56px 430px", gap: 24 }}>
            <ArchivalPhotoCard
              file="queijo_fatia.jpg"
              label="EVIDÊNCIA #01 • ÚLTIMO QUEIJO"
              width={840}
              height={480}
              rotate={-1.4}
              crossedOut={frame - 5270 >= 75}
            />
            <div style={{ marginTop: -80, zIndex: 20 }}>
              <Stamp text="DESAPARECIDO" at={75} rotate={-7} size={56} />
            </div>
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* BEAT 25 (5535 -> 5642): Minimalist ChronosVerse / JJ Sign-off — "Muito obrigado e boa noite." */}
      <Sequence from={5535} durationInFrames={107}>
        <ImpactCut dur={107}>
          <EditorialPhotoBackdrop
            file="podium_brasil.jpg"
            dur={107}
            zoomFrom={1.12}
            zoomTo={1.18}
            grayscale={0.85}
            brightness={0.28}
            crimsonTint={0.32}
          />
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "200px 64px 360px", gap: 18 }}>
            <div style={{ fontFamily: FONTS.mono, fontWeight: 800, fontSize: 24, letterSpacing: "0.24em", color: "#FCA5A5" }}>
              FIM DO PRONUNCIAMENTO
            </div>
            <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 96, color: "#FFFFFF", letterSpacing: "-0.03em" }}>
              BOA NOITE<span style={{ color: RED_BRIGHT }}>.</span>
            </div>
          </AbsoluteFill>
        </ImpactCut>
      </Sequence>

      {/* Subtle Analog Documentary Top Header Bar */}
      <div
        style={{
          position: "absolute",
          top: 96,
          left: 56,
          right: 56,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1.5px solid rgba(255, 255, 255, 0.18)",
          paddingBottom: 14,
          zIndex: 80,
          pointerEvents: "none",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: "50%",
              backgroundColor: RED_BRIGHT,
              boxShadow: "0 0 14px #FF2B3A",
            }}
          />
          <span
            style={{
              fontFamily: FONTS.mono,
              fontWeight: 800,
              fontSize: 21,
              letterSpacing: "0.14em",
              color: "#E2E8F0",
            }}
          >
            {barTitle}
          </span>
        </div>
        <span
          style={{
            fontFamily: FONTS.mono,
            fontWeight: 700,
            fontSize: 19,
            color: "#FCA5A5",
          }}
        >
          {String(Math.floor(frame / 60 / 60)).padStart(2, "0")}:
          {String(Math.floor((frame / 60) % 60)).padStart(2, "0")}
        </span>
      </div>

      {/* Clean Documentary Word-by-Word White & Crimson Subtitles */}
      <EditorialCaptions />
    </AbsoluteFill>
  );
};
