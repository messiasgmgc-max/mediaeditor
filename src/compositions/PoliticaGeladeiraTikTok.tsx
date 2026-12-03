import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FONTS } from "../theme";
import {
  POLITICA_GELADEIRA_CAPTIONS,
  POLITICA_GELADEIRA_DURATION_FRAMES,
} from "../data/politica_geladeira_captions";

export { POLITICA_GELADEIRA_DURATION_FRAMES };

const CRIMSON = "#EF4444";
const CRIMSON_BRIGHT = "#FF2E3B";
const CRIMSON_DARK = "#7F1D1D";
const PAPER = "#F4EFE6";
const INK = "#111116";
const AMBER = "#F59E0B";

const PUNCH_SPRING = { damping: 14, stiffness: 210, mass: 0.75 };
const SLAM_SPRING = { damping: 11, stiffness: 260, mass: 0.8 };

const Sfx: React.FC<{
  name:
    | "sub_pulse"
    | "paper_slap"
    | "shutter_click"
    | "wood_tock"
    | "felt_marker"
    | "tape_stop"
    | "velvet_air"
    | "retro_chime";
  from: number;
  volume?: number;
}> = ({ name, from, volume = 0.24 }) => (
  <Sequence from={from} durationInFrames={50}>
    <Audio src={staticFile(`sfx_analog/${name}.wav`)} volume={volume} />
  </Sequence>
);

/**
 * Dark investigative Diggo / Fey political dossier backdrop:
 * deep obsidian + breathing crimson vignette + subtle tactical grid + live REC broadcast header.
 */
const DarkPoliticalBackdrop: React.FC<{
  sceneTag: string;
  alertMode?: boolean;
}> = ({ sceneTag, alertMode = false }) => {
  const frame = useCurrentFrame();
  const pulse = 0.5 + 0.5 * Math.sin(frame / 18);
  const gridShift = (frame * 0.4) % 56;
  const recBlink = Math.floor(frame / 22) % 2 === 0;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#060508",
        backgroundImage: alertMode
          ? `radial-gradient(circle at 50% 35%, rgba(220, 38, 38, ${0.26 + pulse * 0.14}) 0%, rgba(20, 6, 10, 0.92) 55%, #050407 100%)`
          : `radial-gradient(circle at 50% 30%, rgba(185, 28, 28, ${0.18 + pulse * 0.08}) 0%, rgba(12, 8, 12, 0.94) 52%, #050407 100%)`,
        overflow: "hidden",
      }}
    >
      {/* Subtle tactical red/slate dossier grid */}
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(239, 68, 68, 0.065) 1px, transparent 1px), linear-gradient(90deg, rgba(239, 68, 68, 0.065) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          backgroundPosition: `${gridShift}px ${gridShift}px`,
        }}
      />

      {/* Subtle documentary CRT scanlines */}
      <AbsoluteFill
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 1px, transparent 1px, transparent 4px)",
          opacity: 0.45,
          pointerEvents: "none",
        }}
      />

      {/* Heavy dark editorial vignette */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 50% 45%, transparent 38%, rgba(0, 0, 0, 0.84) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Top Documentary Broadcast HUD (inside TikTok safe zone) */}
      <div
        style={{
          position: "absolute",
          top: 96,
          left: 56,
          right: 56,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1.5px solid rgba(239, 68, 68, 0.35)",
          paddingBottom: 16,
          zIndex: 50,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: "50%",
              backgroundColor: CRIMSON_BRIGHT,
              boxShadow: `0 0 18px ${CRIMSON_BRIGHT}`,
              opacity: recBlink ? 1 : 0.25,
            }}
          />
          <span
            style={{
              fontFamily: FONTS.mono,
              fontWeight: 800,
              fontSize: 22,
              letterSpacing: "0.14em",
              color: "#FCA5A5",
            }}
          >
            REC • {sceneTag}
          </span>
        </div>
        <div
          style={{
            padding: "5px 14px",
            borderRadius: 6,
            backgroundColor: "rgba(220, 38, 38, 0.2)",
            border: "1px solid rgba(239, 68, 68, 0.55)",
            fontFamily: FONTS.mono,
            fontWeight: 800,
            fontSize: 18,
            color: CRIMSON_BRIGHT,
          }}
        >
          DOSSIÊ #01
        </div>
      </div>
    </AbsoluteFill>
  );
};

const SceneWrap: React.FC<{
  dur: number;
  shakeAt?: number[];
  children: React.ReactNode;
}> = ({ dur, shakeAt = [], children }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [0, 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const exit = interpolate(frame, [dur - 10, dur], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Punchy Diggo/Fey camera impact shake on stamp slams!
  let sx = 0;
  let sy = 0;
  for (const hit of shakeAt) {
    const dt = frame - hit;
    if (dt >= 0 && dt < 14) {
      const mag = (1 - dt / 14) * 14;
      sx += Math.sin(dt * 2.8) * mag;
      sy += Math.cos(dt * 3.5) * mag * 0.7;
    }
  }

  return (
    <AbsoluteFill
      style={{
        opacity: enter * exit,
        transform: `translate(${sx}px, ${sy}px)`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/**
 * Brutalist Red Rubber Stamp that slams down onto screen with impact!
 */
const RedStamp: React.FC<{
  text: string;
  at: number;
  rotate?: number;
  color?: string;
  size?: number;
}> = ({ text, at, rotate = -9, color = CRIMSON_BRIGHT, size = 56 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at) return null;
  const p = spring({ frame: frame - at, fps, config: SLAM_SPRING });
  const scale = interpolate(p, [0, 1], [2.4, 1]);
  const opacity = interpolate(p, [0, 0.35, 1], [0, 1, 1]);

  return (
    <div
      style={{
        display: "inline-block",
        padding: "14px 36px",
        border: `6px solid ${color}`,
        borderRadius: 12,
        backgroundColor: "rgba(10, 4, 6, 0.82)",
        boxShadow: `0 0 42px ${color}66, inset 0 0 22px ${color}33`,
        fontFamily: FONTS.display,
        fontWeight: 900,
        fontSize: size,
        letterSpacing: "0.08em",
        color,
        textTransform: "uppercase",
        transform: `rotate(${rotate}deg) scale(${scale})`,
        opacity,
      }}
    >
      {text}
    </div>
  );
};

/**
 * Bold Diggo / Fey TikTok Word-by-Word Kinetic Red & White Captions.
 */
const DiggoRedCaptions: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const active = POLITICA_GELADEIRA_CAPTIONS.find(
    (c) => frame >= c.startFrame && frame <= c.endFrame
  );
  if (!active) return null;

  const pop = spring({
    frame: frame - active.startFrame,
    fps,
    config: { damping: 16, stiffness: 260, mass: 0.55 },
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 48,
        right: 48,
        bottom: 248,
        display: "flex",
        justifyContent: "center",
        zIndex: 95,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          padding: "18px 28px",
          borderRadius: 20,
          backgroundColor: "rgba(8, 5, 8, 0.88)",
          border: "2px solid rgba(239, 68, 68, 0.55)",
          boxShadow:
            "0 20px 54px rgba(0,0,0,0.85), 0 0 36px rgba(239, 68, 68, 0.25)",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "8px 20px",
          maxWidth: 960,
          transform: `scale(${interpolate(pop, [0, 1], [0.92, 1])})`,
        }}
      >
        {active.words.map((w, i) => {
          const isNow = frame >= w.startFrame && frame <= w.endFrame + 5;
          const spoken = frame >= w.startFrame;
          return (
            <span
              key={`${w.startFrame}-${i}`}
              style={{
                fontFamily: FONTS.display,
                fontWeight: 900,
                fontSize: isNow ? 56 : 50,
                lineHeight: 1.12,
                letterSpacing: "-0.02em",
                textTransform: "uppercase",
                color: isNow ? CRIMSON_BRIGHT : spoken ? "#FFFFFF" : "#9CA3AF",
                textShadow: isNow
                  ? "0 0 28px rgba(255, 46, 59, 0.85), 0 4px 12px rgba(0,0,0,0.95)"
                  : "0 4px 12px rgba(0,0,0,0.95)",
                transform: isNow ? "scale(1.06)" : "scale(1)",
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
// SCENE 1 (f0 -> f600): PRONUNCIAMENTO OFICIAL — Podium, Mics & Voice Waveform
// ============================================================================
const Scene01Pronunciamento: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const titleIn = spring({ frame: frame - 12, fps, config: PUNCH_SPRING });
  const bars = Array.from({ length: 22 });

  return (
    <SceneWrap dur={dur} shakeAt={[374]}>
      <Sfx name="sub_pulse" from={6} volume={0.28} />
      <Sfx name="paper_slap" from={374} volume={0.32} />

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: "200px 64px 430px",
          gap: 36,
        }}
      >
        {/* Breaking News Crimson Banner */}
        <div
          style={{
            padding: "12px 30px",
            backgroundColor: CRIMSON,
            borderRadius: 8,
            fontFamily: FONTS.mono,
            fontWeight: 900,
            fontSize: 28,
            letterSpacing: "0.14em",
            color: "#FFFFFF",
            boxShadow: "0 0 40px rgba(239, 68, 68, 0.65)",
            transform: `scale(${interpolate(titleIn, [0, 1], [0.8, 1])})`,
          }}
        >
          PRONUNCIAMENTO OFICIAL
        </div>

        {/* Custom Illustrated Broadcast Podium & Microphones SVG */}
        <div
          style={{
            width: 560,
            height: 430,
            borderRadius: 30,
            background: "linear-gradient(160deg, rgba(30,12,16,0.9), rgba(10,6,10,0.95))",
            border: "2px solid rgba(239, 68, 68, 0.45)",
            boxShadow: "0 30px 90px rgba(0,0,0,0.8), 0 0 60px rgba(220,38,38,0.22)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "32px 28px 24px",
            position: "relative",
          }}
        >
          {/* Live Audio Equalizer Bars */}
          <div style={{ display: "flex", alignItems: "center", gap: 9, height: 110 }}>
            {bars.map((_, idx) => {
              const speaking = frame >= 65;
              const h = speaking
                ? 18 + Math.abs(Math.sin(frame * 0.22 + idx * 0.72) * Math.cos(frame * 0.11 + idx * 0.4)) * 88
                : 12;
              return (
                <div
                  key={idx}
                  style={{
                    width: 11,
                    height: h,
                    borderRadius: 6,
                    background: `linear-gradient(180deg, #FF2E3B 0%, #991B1B 100%)`,
                    boxShadow: "0 0 12px rgba(255,46,59,0.5)",
                  }}
                />
              );
            })}
          </div>

          {/* Vector Podium + Dual Microphones */}
          <svg width="360" height="230" viewBox="0 0 360 230">
            {/* Left Mic */}
            <path d="M125 110 Q118 55 150 38" stroke="#94A3B8" strokeWidth="6" fill="none" strokeLinecap="round" />
            <ellipse cx="155" cy="35" rx="14" ry="10" fill="#1E293B" stroke="#EF4444" strokeWidth="3" />
            {/* Right Mic */}
            <path d="M235 110 Q242 55 210 38" stroke="#94A3B8" strokeWidth="6" fill="none" strokeLinecap="round" />
            <ellipse cx="205" cy="35" rx="14" ry="10" fill="#1E293B" stroke="#EF4444" strokeWidth="3" />
            {/* Podium Top */}
            <polygon points="55,112 305,112 285,134 75,134" fill="#27272A" stroke="#EF4444" strokeWidth="2.5" />
            {/* Podium Body */}
            <polygon points="84,134 276,134 260,224 100,224" fill="#141118" stroke="rgba(239,68,68,0.45)" strokeWidth="2" />
            {/* Official Seal */}
            <circle cx="180" cy="178" r="28" fill="rgba(239,68,68,0.16)" stroke="#EF4444" strokeWidth="3" />
            <text x="180" y="186" textAnchor="middle" fill="#FCA5A5" fontSize="22" fontWeight="900" fontFamily="sans-serif">BR</text>
          </svg>

          {/* Slamming URGENTE Stamp right on "me preocupa muito" */}
          <div style={{ position: "absolute", top: 155 }}>
            <RedStamp text="PREOCUPAÇÃO NACIONAL" at={374} rotate={-7} size={36} />
          </div>
        </div>
      </AbsoluteFill>
    </SceneWrap>
  );
};

// ============================================================================
// SCENE 2 (f600 -> f1360): BRASIL + ANIMATED 3D FRIDGE OPEN -> SLAM -> 5 MIN -> REOPEN
// ============================================================================
const Scene02Geladeira: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame(); // rel to f600
  const { fps } = useVideoConfig();

  // f808 = rel 208 ("abra a geladeira")
  // f1025 = rel 425 ("feche a geladeira")
  // f1096 = rel 496 ("cinco minutos depois")
  // f1165 = rel 565 ("abra de novo")
  // f1266 = rel 666 ("aparecido alguma coisa")
  const open1 = interpolate(frame, [195, 235], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.back(1.2)) });
  const close1 = interpolate(frame, [412, 434], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  const open2 = interpolate(frame, [555, 595], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.back(1.2)) });

  const doorOpenAmount = Math.max(0, Math.min(1, open1 - close1 + open2));
  const doorAngle = -doorOpenAmount * 108; // 3D door swing angle in deg!

  const showClock = frame >= 455 && frame < 570;
  const minsVal = showClock
    ? Math.min(5, Math.floor(interpolate(frame, [465, 545], [0, 5.99], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })))
    : 5;
  const showQuestion = frame >= 630;
  const qPop = showQuestion ? spring({ frame: frame - 630, fps, config: SLAM_SPRING }) : 0;

  return (
    <SceneWrap dur={dur} shakeAt={[432, 650]}>
      <Sfx name="velvet_air" from={195} volume={0.22} />
      <Sfx name="paper_slap" from={430} volume={0.34} />
      <Sfx name="wood_tock" from={496} volume={0.26} />
      <Sfx name="velvet_air" from={555} volume={0.24} />
      <Sfx name="shutter_click" from={650} volume={0.28} />

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: "190px 56px 430px",
          gap: 30,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.display,
            fontWeight: 900,
            fontSize: 48,
            color: "#FFFFFF",
            textAlign: "center",
            letterSpacing: "-0.02em",
          }}
        >
          {frame < 190 ? (
            <>
              NUM PAÍS DO TAMANHO DO <span style={{ color: CRIMSON_BRIGHT }}>BRASIL</span>
            </>
          ) : showClock ? (
            <>
              <span style={{ color: CRIMSON_BRIGHT }}>5 MINUTOS</span> DEPOIS...
            </>
          ) : showQuestion ? (
            <>
              ESPERANDO <span style={{ color: CRIMSON_BRIGHT }}>MILAGRE?</span>
            </>
          ) : (
            <>
              O CICLO DA <span style={{ color: CRIMSON_BRIGHT }}>GELADEIRA</span>
            </>
          )}
        </div>

        {/* 3D Animated Refrigerator */}
        <div
          style={{
            position: "relative",
            width: 440,
            height: 620,
            perspective: 1200,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          {/* Cold light glow spilling when door opens */}
          <div
            style={{
              position: "absolute",
              inset: -40,
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(56, 189, 248, 0.35) 0%, transparent 70%)",
              opacity: doorOpenAmount,
              filter: "blur(24px)",
            }}
          />

          {/* Fridge Interior Box (Empty Shelves!) */}
          <div
            style={{
              position: "relative",
              width: 340,
              height: 540,
              borderRadius: 28,
              background: "linear-gradient(180deg, #0F172A 0%, #1E293B 45%, #0F172A 100%)",
              border: "6px solid #334155",
              boxShadow: "inset 0 0 60px rgba(56, 189, 248, 0.28), 0 30px 70px rgba(0,0,0,0.85)",
              overflow: "hidden",
              padding: 22,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            {/* Interior cold ceiling LED */}
            <div
              style={{
                height: 12,
                borderRadius: 6,
                backgroundColor: "#E0F2FE",
                boxShadow: "0 6px 34px #38BDF8",
                opacity: 0.4 + doorOpenAmount * 0.6,
              }}
            />

            {/* 3 Empty Glass Shelves */}
            {[0, 1, 2].map((s) => (
              <div
                key={s}
                style={{
                  borderBottom: "4px solid rgba(148, 163, 184, 0.45)",
                  height: 105,
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "center",
                  paddingBottom: 10,
                }}
              >
                {s === 1 && (
                  <div
                    style={{
                      padding: "6px 18px",
                      borderRadius: 8,
                      border: `2px dashed ${CRIMSON_BRIGHT}`,
                      color: CRIMSON_BRIGHT,
                      fontFamily: FONTS.mono,
                      fontWeight: 900,
                      fontSize: 28,
                      letterSpacing: "0.14em",
                    }}
                  >
                    VAZIO
                  </div>
                )}
                {s === 2 && (
                  /* Lonely sad water bottle */
                  <svg width="42" height="72" viewBox="0 0 42 72">
                    <rect x="14" y="2" width="14" height="10" rx="3" fill="#EF4444" />
                    <rect x="8" y="14" width="26" height="54" rx="8" fill="rgba(56,189,248,0.25)" stroke="#7DD3FC" strokeWidth="2.5" />
                    <rect x="10" y="54" width="22" height="12" rx="4" fill="rgba(56,189,248,0.45)" />
                  </svg>
                )}
              </div>
            ))}
          </div>

          {/* 3D Swinging Fridge Door */}
          <div
            style={{
              position: "absolute",
              width: 340,
              height: 540,
              borderRadius: 28,
              background: "linear-gradient(155deg, #27272A 0%, #18181B 55%, #09090B 100%)",
              border: "3px solid rgba(239, 68, 68, 0.55)",
              boxShadow: "0 20px 60px rgba(0,0,0,0.9)",
              transformOrigin: "left center",
              transform: `rotateY(${doorAngle}deg)`,
              backfaceVisibility: "hidden",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: "36px 26px",
            }}
          >
            {/* Stainless Handle */}
            <div
              style={{
                position: "absolute",
                right: 22,
                top: 120,
                width: 14,
                height: 220,
                borderRadius: 8,
                background: "linear-gradient(180deg, #E2E8F0, #64748B)",
              }}
            />
            <div style={{ fontFamily: FONTS.mono, fontSize: 18, color: "#94A3B8", fontWeight: 700 }}>
              BR-FRIDGE 3000
            </div>
            <div
              style={{
                width: 120,
                height: 46,
                borderRadius: 8,
                backgroundColor: "#020617",
                border: "1.5px solid #EF4444",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: FONTS.mono,
                fontWeight: 900,
                fontSize: 22,
                color: CRIMSON_BRIGHT,
              }}
            >
              04°C
            </div>
          </div>

          {/* 5-Minute Countdown Overlay */}
          {showClock && (
            <div
              style={{
                position: "absolute",
                padding: "24px 44px",
                borderRadius: 24,
                backgroundColor: "rgba(9, 5, 8, 0.94)",
                border: `4px solid ${CRIMSON_BRIGHT}`,
                boxShadow: "0 0 60px rgba(255,46,59,0.6)",
                fontFamily: FONTS.mono,
                fontWeight: 900,
                fontSize: 82,
                color: CRIMSON_BRIGHT,
              }}
            >
              0{minsVal}:00
            </div>
          )}

          {/* Giant ??? floating out on second open */}
          {showQuestion && (
            <div
              style={{
                position: "absolute",
                fontFamily: FONTS.display,
                fontWeight: 900,
                fontSize: 148,
                color: CRIMSON_BRIGHT,
                textShadow: "0 0 45px rgba(255,46,59,0.9), 0 10px 24px rgba(0,0,0,0.9)",
                transform: `scale(${interpolate(qPop, [0, 1], [0.2, 1])}) rotate(-6deg)`,
              }}
            >
              ???
            </div>
          )}
        </div>
      </AbsoluteFill>
    </SceneWrap>
  );
};

// ============================================================================
// SCENE 3 (f1360 -> f1920): ARROZ PEDE DEMISSÃO -> FILÉ MIGNON ❌
// ============================================================================
const Scene03ArrozFile: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame(); // rel to f1360
  const { fps } = useVideoConfig();

  // f1687 = rel 327 ("arroz") | f1732 = rel 372 ("demissão") | f1847 = rel 487 ("filé")
  const showLetter = frame >= 285 && frame < 465;
  const showFile = frame >= 465;

  const cardIn = spring({ frame: frame - 10, fps, config: PUNCH_SPRING });
  const letterIn = showLetter ? spring({ frame: frame - 285, fps, config: PUNCH_SPRING }) : 0;
  const fileIn = showFile ? spring({ frame: frame - 465, fps, config: PUNCH_SPRING }) : 0;
  const slashProg = frame >= 505 ? spring({ frame: frame - 505, fps, config: SLAM_SPRING }) : 0;

  return (
    <SceneWrap dur={dur} shakeAt={[372, 505]}>
      <Sfx name="paper_slap" from={285} volume={0.28} />
      <Sfx name="paper_slap" from={372} volume={0.34} />
      <Sfx name="retro_chime" from={468} volume={0.25} />
      <Sfx name="tape_stop" from={505} volume={0.28} />

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: "200px 64px 430px",
          gap: 32,
        }}
      >
        {!showLetter && !showFile && (
          <div
            style={{
              width: "100%",
              display: "flex",
              flexDirection: "column",
              gap: 28,
              transform: `scale(${interpolate(cardIn, [0, 1], [0.88, 1])})`,
            }}
          >
            {[
              { n: "1ª ABERTURA", status: "SEM COMIDA", active: true },
              { n: "2ª ABERTURA", status: "CONTINUA SEM COMIDA", active: frame >= 150 },
            ].map((row) => (
              <div
                key={row.n}
                style={{
                  padding: "36px 38px",
                  borderRadius: 24,
                  backgroundColor: "rgba(18, 10, 14, 0.92)",
                  border: `3px solid ${row.active ? CRIMSON_BRIGHT : "rgba(255,255,255,0.12)"}`,
                  boxShadow: row.active ? "0 0 42px rgba(239,68,68,0.28)" : "none",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  opacity: row.active ? 1 : 0.3,
                }}
              >
                <span style={{ fontFamily: FONTS.mono, fontWeight: 800, fontSize: 32, color: "#E2E8F0" }}>
                  {row.n}
                </span>
                <span style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 34, color: CRIMSON_BRIGHT }}>
                  ❌ {row.status}
                </span>
              </div>
            ))}
          </div>
        )}

        {showLetter && (
          <div
            style={{
              position: "relative",
              width: 820,
              padding: "46px 48px",
              borderRadius: 12,
              backgroundColor: PAPER,
              color: INK,
              boxShadow: "0 30px 90px rgba(0,0,0,0.9), 12px 12px 0 #DC2626",
              transform: `rotate(-2deg) scale(${interpolate(letterIn, [0, 1], [0.82, 1])})`,
              display: "flex",
              flexDirection: "column",
              gap: 22,
            }}
          >
            <div style={{ fontFamily: FONTS.mono, fontWeight: 900, fontSize: 22, color: "#991B1B", letterSpacing: "0.12em" }}>
              DOCUMENTO OFICIAL • RH DA GELADEIRA
            </div>
            <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 54, lineHeight: 1.05, borderBottom: "4px solid #111", paddingBottom: 16 }}>
              CARTA DE DEMISSÃO
            </div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 30, lineHeight: 1.4, fontWeight: 600 }}>
              Venho por meio desta informar que eu, <strong>Arroz de Terça-Feira</strong>, estou me desligando da prateleira 2.
            </div>
            <div style={{ marginTop: 18, fontFamily: FONTS.mono, fontSize: 24, color: "#475569" }}>
              Ass: 🍚 Arroz Requentado
            </div>

            <div style={{ position: "absolute", right: 34, bottom: 26 }}>
              <RedStamp text="DEMITIDO" at={372} rotate={-14} size={58} />
            </div>
          </div>
        )}

        {showFile && (
          <div
            style={{
              position: "relative",
              width: 780,
              padding: "54px 44px",
              borderRadius: 32,
              background: "radial-gradient(circle, rgba(245,158,11,0.22) 0%, rgba(16,8,12,0.96) 75%)",
              border: "3px solid rgba(245, 158, 11, 0.65)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 24,
              transform: `scale(${interpolate(fileIn, [0, 1], [0.75, 1])})`,
            }}
          >
            {/* Custom Illustrated Filé Mignon SVG */}
            <svg width="320" height="210" viewBox="0 0 320 210">
              <ellipse cx="160" cy="118" rx="132" ry="74" fill="#7C2D12" stroke="#F59E0B" strokeWidth="5" />
              <ellipse cx="160" cy="102" rx="124" ry="64" fill="#9A3412" />
              <ellipse cx="160" cy="100" rx="108" ry="50" fill="#B45309" />
              {/* Grill marks */}
              <path d="M95 72 L135 128 M140 64 L182 132 M188 68 L225 124" stroke="#451A03" strokeWidth="10" strokeLinecap="round" />
              {/* Butter pat on top */}
              <rect x="142" y="82" width="38" height="28" rx="6" fill="#FDE047" transform="rotate(-12 160 96)" />
            </svg>
            <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 54, color: "#FDE68A" }}>
              FILÉ MIGNON?
            </div>

            {slashProg > 0.01 && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transform: `scale(${interpolate(slashProg, [0, 1], [2.2, 1])})`,
                }}
              >
                <span
                  style={{
                    fontFamily: FONTS.display,
                    fontWeight: 900,
                    fontSize: 280,
                    color: CRIMSON_BRIGHT,
                    textShadow: "0 0 60px rgba(255,46,59,0.95)",
                    lineHeight: 1,
                  }}
                >
                  ✕
                </span>
              </div>
            )}
          </div>
        )}
      </AbsoluteFill>
    </SceneWrap>
  );
};

// ============================================================================
// SCENE 4 (f1920 -> f2960): QUESTÃO MUITO SÉRIA — INFLAÇÃO, JUROS, GÁS & EXPECTATIVA 999%
// ============================================================================
const Scene04GraficoCrise: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame(); // rel to f1920
  const { fps } = useVideoConfig();

  // f2038 = rel 118 ("séria") | f2246 = rel 326 ("inflação") | f2334 = rel 414 ("juros")
  // f2497 = rel 577 ("gás") | f2636 = rel 716 ("expectativa")
  const showChart = frame >= 285;

  const bar1 = spring({ frame: Math.max(0, frame - 320), fps, config: PUNCH_SPRING });
  const bar2 = spring({ frame: Math.max(0, frame - 410), fps, config: PUNCH_SPRING });
  const bar3 = spring({ frame: Math.max(0, frame - 570), fps, config: PUNCH_SPRING });
  const bar4 = spring({ frame: Math.max(0, frame - 710), fps, config: SLAM_SPRING });

  const bars = [
    { label: "INFLAÇÃO", val: "+8,4%", h: 210 * bar1, show: frame >= 320, color: "#DC2626" },
    { label: "JUROS", val: "14,2%", h: 280 * bar2, show: frame >= 410, color: "#EF4444" },
    { label: "GÁS 🔥", val: "R$ 135", h: 350 * bar3, show: frame >= 570, color: "#F97316" },
    { label: "EXPECTATIVA", val: "999% 🚨", h: 590 * bar4, show: frame >= 710, color: "#FF2E3B", mega: true },
  ];

  return (
    <SceneWrap dur={dur} shakeAt={[118, 185, 714]}>
      <Sfx name="sub_pulse" from={118} volume={0.28} />
      <Sfx name="wood_tock" from={322} volume={0.25} />
      <Sfx name="wood_tock" from={412} volume={0.25} />
      <Sfx name="wood_tock" from={572} volume={0.25} />
      <Sfx name="paper_slap" from={712} volume={0.35} />

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: "200px 54px 430px",
          gap: 32,
        }}
      >
        {!showChart ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 36 }}>
            <div
              style={{
                fontFamily: FONTS.display,
                fontWeight: 900,
                fontSize: 64,
                color: "#FFFFFF",
                textAlign: "center",
                lineHeight: 1.06,
              }}
            >
              UMA QUESTÃO
            </div>
            <RedStamp text="MUITO SÉRIA" at={112} rotate={-4} size={74} />
            {frame >= 185 && <RedStamp text="MUITO SÉRIA MESMO" at={185} rotate={5} size={42} color={AMBER} />}
          </div>
        ) : (
          <div
            style={{
              width: "100%",
              borderRadius: 28,
              backgroundColor: "rgba(12, 7, 10, 0.92)",
              border: "2px solid rgba(239, 68, 68, 0.45)",
              padding: "36px 28px 34px",
              boxShadow: "0 30px 90px rgba(0,0,0,0.85)",
              display: "flex",
              flexDirection: "column",
              gap: 24,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontFamily: FONTS.mono, fontWeight: 800, fontSize: 24, color: "#FCA5A5" }}>
                ÍNDICE DE SOFRIMENTO DO BRASILEIRO
              </span>
              <span style={{ fontFamily: FONTS.mono, fontWeight: 900, fontSize: 22, color: CRIMSON_BRIGHT }}>
                ▲ ALTA HISTÓRICA
              </span>
            </div>

            <div
              style={{
                height: 640,
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "space-between",
                gap: 20,
                borderBottom: "3px solid rgba(255,255,255,0.25)",
                paddingBottom: 14,
                paddingTop: 20,
              }}
            >
              {bars.map((b) => (
                <div
                  key={b.label}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "flex-end",
                    height: "100%",
                    opacity: b.show ? 1 : 0.08,
                  }}
                >
                  <div
                    style={{
                      fontFamily: FONTS.mono,
                      fontWeight: 900,
                      fontSize: b.mega ? 30 : 25,
                      color: b.mega ? "#FEF08A" : "#FFFFFF",
                      marginBottom: 10,
                      textAlign: "center",
                    }}
                  >
                    {b.val}
                  </div>
                  <div
                    style={{
                      width: "100%",
                      height: Math.max(10, b.h),
                      borderRadius: "14px 14px 4px 4px",
                      background: b.mega
                        ? "linear-gradient(180deg, #FF2E3B 0%, #991B1B 100%)"
                        : `linear-gradient(180deg, ${b.color} 0%, #450A0A 100%)`,
                      border: b.mega ? "3px solid #FEF08A" : "2px solid rgba(255,255,255,0.2)",
                      boxShadow: b.mega ? "0 0 55px rgba(255,46,59,0.85)" : "0 10px 30px rgba(220,38,38,0.35)",
                    }}
                  />
                </div>
              ))}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", gap: 20 }}>
              {bars.map((b) => (
                <div
                  key={b.label}
                  style={{
                    flex: 1,
                    textAlign: "center",
                    fontFamily: FONTS.display,
                    fontWeight: 900,
                    fontSize: b.mega ? 22 : 23,
                    color: b.mega ? CRIMSON_BRIGHT : "#E2E8F0",
                  }}
                >
                  {b.label}
                </div>
              ))}
            </div>
          </div>
        )}
      </AbsoluteFill>
    </SceneWrap>
  );
};

// ============================================================================
// SCENE 5 (f2960 -> f3980): 8H TRABALHO + BOLETOS (IMPOSTO, ALUGUEL, ENERGIA) + SUPERMERCADO 404
// ============================================================================
const Scene05Boletos: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame(); // rel to f2960
  const { fps } = useVideoConfig();

  // f3235 = rel 275 ("8 horas") | f3379 = rel 419 ("imposto") | f3457 = rel 497 ("aluguel")
  // f3532 = rel 572 ("energia") | f3852 = rel 892 ("supermercado")
  const showMemoryError = frame >= 730;
  const clockHand = interpolate(frame, [160, 320], [0, 240], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const bills = [
    { title: "🧾 IMPOSTO", at: 415, rot: -4 },
    { title: "🏠 ALUGUEL", at: 492, rot: 3 },
    { title: "⚡ ENERGIA", at: 568, rot: -2 },
  ];

  return (
    <SceneWrap dur={dur} shakeAt={[415, 492, 568, 860]}>
      <Sfx name="wood_tock" from={275} volume={0.26} />
      <Sfx name="paper_slap" from={415} volume={0.3} />
      <Sfx name="paper_slap" from={492} volume={0.3} />
      <Sfx name="paper_slap" from={568} volume={0.3} />
      <Sfx name="tape_stop" from={850} volume={0.28} />

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: "200px 60px 430px",
          gap: 28,
        }}
      >
        {!showMemoryError ? (
          <>
            {/* Animated 8-Hour Clock Badge */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 28,
                padding: "24px 40px",
                borderRadius: 24,
                backgroundColor: "rgba(18, 10, 14, 0.92)",
                border: "2.5px solid rgba(239, 68, 68, 0.55)",
              }}
            >
              <svg width="96" height="96" viewBox="0 0 96 96">
                <circle cx="48" cy="48" r="42" fill="#09070C" stroke={CRIMSON_BRIGHT} strokeWidth="5" />
                <line x1="48" y1="48" x2="48" y2="20" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" transform={`rotate(${clockHand} 48 48)`} />
                <line x1="48" y1="48" x2="68" y2="48" stroke={CRIMSON_BRIGHT} strokeWidth="5" strokeLinecap="round" />
                <circle cx="48" cy="48" r="5" fill="#FFFFFF" />
              </svg>
              <div>
                <div style={{ fontFamily: FONTS.mono, fontSize: 22, color: "#FCA5A5", fontWeight: 800 }}>
                  JORNADA DO CIDADÃO
                </div>
                <div style={{ fontFamily: FONTS.display, fontSize: 64, fontWeight: 900, color: "#FFFFFF", lineHeight: 1 }}>
                  8 HORAS<span style={{ color: CRIMSON_BRIGHT }}>/DIA</span>
                </div>
              </div>
            </div>

            {/* Flying Red Bills */}
            <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 20 }}>
              {bills.map((b) => {
                if (frame < b.at) return null;
                const p = spring({ frame: frame - b.at, fps, config: SLAM_SPRING });
                return (
                  <div
                    key={b.title}
                    style={{
                      padding: "28px 36px",
                      borderRadius: 18,
                      backgroundColor: PAPER,
                      color: INK,
                      boxShadow: "0 20px 50px rgba(0,0,0,0.85), 8px 8px 0 #DC2626",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      transform: `rotate(${b.rot}deg) scale(${interpolate(p, [0, 1], [1.45, 1])})`,
                    }}
                  >
                    <span style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 44 }}>{b.title}</span>
                    <span
                      style={{
                        padding: "8px 20px",
                        border: `4px solid ${CRIMSON}`,
                        borderRadius: 8,
                        fontFamily: FONTS.mono,
                        fontWeight: 900,
                        fontSize: 28,
                        color: CRIMSON,
                      }}
                    >
                      VENCIDO / PAGO
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          /* Supermarket Memory Error 404 */
          <div
            style={{
              width: "100%",
              padding: "48px 44px",
              borderRadius: 28,
              backgroundColor: "rgba(15, 7, 10, 0.96)",
              border: `3px solid ${CRIMSON_BRIGHT}`,
              boxShadow: "0 0 70px rgba(239,68,68,0.35)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 24,
              textAlign: "center",
            }}
          >
            <div style={{ fontFamily: FONTS.mono, fontWeight: 900, fontSize: 26, color: CRIMSON_BRIGHT }}>
              ⚠ ERRO DE MEMÓRIA #404
            </div>
            <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 54, color: "#FFFFFF", lineHeight: 1.08 }}>
              O QUE EU COMPREI NO <span style={{ color: CRIMSON_BRIGHT }}>SUPERMERCADO?</span>
            </div>
            <div
              style={{
                width: "100%",
                padding: "24px 30px",
                borderRadius: 16,
                backgroundColor: "#090609",
                border: "1.5px dashed rgba(239,68,68,0.5)",
                fontFamily: FONTS.mono,
                fontSize: 28,
                color: "#FCA5A5",
                textAlign: "left",
                lineHeight: 1.7,
              }}
            >
              <div>🛒 CUPOM FISCAL ......... [ESQUECIDO]</div>
              <div>🥛 LEITE ............... [TALVEZ]</div>
              <div>🧀 QUEIJO .............. [MISTÉRIO]</div>
            </div>
          </div>
        )}
      </AbsoluteFill>
    </SceneWrap>
  );
};

// ============================================================================
// SCENE 6 (f3980 -> f4760): CPI DA GELADEIRA — RESPONSABILIDADE & ABSOLVIÇÃO
// ============================================================================
const Scene06Tribunal: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame(); // rel to f3980
  // f4172 = rel 192 ("responsabilidade") | f4459 = rel 479 ("a culpa não pode ser")
  const tilt = Math.sin(frame / 26) * 10;

  return (
    <SceneWrap dur={dur} shakeAt={[485]}>
      <Sfx name="sub_pulse" from={180} volume={0.25} />
      <Sfx name="paper_slap" from={485} volume={0.34} />

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: "200px 60px 430px",
          gap: 32,
        }}
      >
        <div
          style={{
            padding: "10px 26px",
            borderRadius: 8,
            border: "2px solid #EF4444",
            backgroundColor: "rgba(239, 68, 68, 0.16)",
            fontFamily: FONTS.mono,
            fontWeight: 900,
            fontSize: 26,
            color: "#FCA5A5",
            letterSpacing: "0.12em",
          }}
        >
          ⚖ CPI DA GELADEIRA VAZIA
        </div>

        <div
          style={{
            position: "relative",
            width: "100%",
            padding: "44px 40px",
            borderRadius: 28,
            backgroundColor: "rgba(16, 9, 13, 0.94)",
            border: "2.5px solid rgba(239, 68, 68, 0.5)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 28,
          }}
        >
          {/* Animated Justice Scale SVG */}
          <svg width="340" height="240" viewBox="0 0 340 240">
            <rect x="162" y="34" width="16" height="176" rx="4" fill="#94A3B8" />
            <rect x="106" y="204" width="128" height="18" rx="6" fill="#EF4444" />
            <g transform={`rotate(${tilt} 170 48)`}>
              <rect x="46" y="42" width="248" height="12" rx="6" fill="#E2E8F0" />
              <line x1="68" y1="54" x2="68" y2="128" stroke="#94A3B8" strokeWidth="4" />
              <path d="M32 128 Q68 164 104 128 Z" fill="#EF4444" />
              <line x1="272" y1="54" x2="272" y2="128" stroke="#94A3B8" strokeWidth="4" />
              <path d="M236 128 Q272 164 308 128 Z" fill="#34D399" />
            </g>
            <circle cx="170" cy="48" r="14" fill="#EF4444" />
          </svg>

          <div
            style={{
              fontFamily: FONTS.display,
              fontWeight: 900,
              fontSize: 44,
              color: "#FFFFFF",
              textAlign: "center",
              lineHeight: 1.15,
            }}
          >
            RÉU: QUEM ABRIU A GELADEIRA
          </div>

          <RedStamp text="INOCENTE!" at={485} rotate={-8} color="#34D399" size={68} />
        </div>
      </AbsoluteFill>
    </SceneWrap>
  );
};

// ============================================================================
// SCENE 7 (f4760 -> f5560): QUADRO DE INVESTIGAÇÃO — FALTA DE VERGONHA + LUPA
// ============================================================================
const Scene07Investigacao: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame(); // rel to f4760
  // f5068 = rel 308 ("vergonha") | f5304 = rel 544 ("investigar") | f5471 = rel 711 ("seriedade")
  const magX = Math.sin(frame / 28) * 140;
  const magY = Math.cos(frame / 22) * 55;

  return (
    <SceneWrap dur={dur} shakeAt={[305, 544]}>
      <Sfx name="paper_slap" from={305} volume={0.34} />
      <Sfx name="shutter_click" from={544} volume={0.3} />
      <Sfx name="sub_pulse" from={690} volume={0.28} />

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: "200px 54px 430px",
          gap: 28,
        }}
      >
        {/* Crossed-out Fake Cause */}
        <div
          style={{
            fontFamily: FONTS.display,
            fontWeight: 900,
            fontSize: 42,
            color: "#64748B",
            textDecoration: "line-through",
            textDecorationColor: CRIMSON_BRIGHT,
            textDecorationThickness: 6,
          }}
        >
          FALTA DE COMIDA
        </div>

        {/* Red-String Conspiracy Evidence Board */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: 540,
            borderRadius: 26,
            backgroundColor: "#120B0E",
            border: "3px solid rgba(239, 68, 68, 0.55)",
            boxShadow: "0 30px 90px rgba(0,0,0,0.9)",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 32,
          }}
        >
          {/* Animated Red Investigation Strings */}
          <svg
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
            viewBox="0 0 960 540"
          >
            <line x1="170" y1="120" x2="480" y2="270" stroke={CRIMSON_BRIGHT} strokeWidth="5" strokeDasharray="12 6" />
            <line x1="790" y1="120" x2="480" y2="270" stroke={CRIMSON_BRIGHT} strokeWidth="5" strokeDasharray="12 6" />
            <line x1="190" y1="430" x2="480" y2="270" stroke={CRIMSON_BRIGHT} strokeWidth="5" strokeDasharray="12 6" />
            <line x1="780" y1="430" x2="480" y2="270" stroke={CRIMSON_BRIGHT} strokeWidth="5" strokeDasharray="12 6" />
          </svg>

          {/* Pinned Suspect Polaroids */}
          {[
            { label: "SUSPEITO #1", pos: { top: 34, left: 34 }, rot: -6 },
            { label: "SUSPEITO #2", pos: { top: 34, right: 34 }, rot: 5 },
            { label: "COMEU DE MADRUGADA", pos: { bottom: 34, left: 34 }, rot: 4 },
            { label: 'O "NINGUÉM"', pos: { bottom: 34, right: 34 }, rot: -5 },
          ].map((pin) => (
            <div
              key={pin.label}
              style={{
                position: "absolute",
                ...pin.pos,
                padding: "16px 22px",
                backgroundColor: PAPER,
                color: INK,
                borderRadius: 6,
                fontFamily: FONTS.mono,
                fontWeight: 900,
                fontSize: 22,
                boxShadow: "0 12px 30px rgba(0,0,0,0.8)",
                transform: `rotate(${pin.rot}deg)`,
              }}
            >
              📌 {pin.label}
            </div>
          ))}

          {/* Center Giant Stamp: FALTA DE VERGONHA */}
          <RedStamp text="FALTA DE VERGONHA" at={305} rotate={-4} size={50} />

          {/* Scanning Magnifying Glass on "vamos investigar" */}
          {frame >= 540 && (
            <div
              style={{
                position: "absolute",
                transform: `translate(${magX}px, ${magY}px)`,
                pointerEvents: "none",
              }}
            >
              <svg width="210" height="210" viewBox="0 0 210 210">
                <circle cx="88" cy="88" r="64" fill="rgba(239,68,68,0.18)" stroke={CRIMSON_BRIGHT} strokeWidth="10" />
                <line x1="136" y1="136" x2="194" y2="194" stroke="#E2E8F0" strokeWidth="18" strokeLinecap="round" />
              </svg>
            </div>
          )}
        </div>
      </AbsoluteFill>
    </SceneWrap>
  );
};

// ============================================================================
// SCENE 8 (f5560 -> f6040): O MISTÉRIO DO ÚLTIMO PEDAÇO DE QUEIJO (CENA DO CRIME!)
// ============================================================================
const Scene08Queijo: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame(); // rel to f5560
  // f5846 = rel 286 ("queijo") | f5870 = rel 310 ("desaparece")
  const cheeseOpacity = interpolate(frame, [308, 355], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const tapeOffset = (frame * 4) % 420;

  return (
    <SceneWrap dur={dur} shakeAt={[310]}>
      <Sfx name="sub_pulse" from={280} volume={0.28} />
      <Sfx name="tape_stop" from={312} volume={0.32} />

      {/* Scrolling Crime Scene Tape */}
      <div
        style={{
          position: "absolute",
          top: 235,
          left: -120,
          right: -120,
          height: 58,
          backgroundColor: AMBER,
          color: "#09090B",
          display: "flex",
          alignItems: "center",
          transform: "rotate(-3deg)",
          boxShadow: "0 10px 35px rgba(0,0,0,0.8)",
          overflow: "hidden",
          zIndex: 40,
        }}
      >
        <div
          style={{
            whiteSpace: "nowrap",
            fontFamily: FONTS.mono,
            fontWeight: 900,
            fontSize: 28,
            letterSpacing: "0.1em",
            transform: `translateX(-${tapeOffset}px)`,
          }}
        >
          ⚠ CENA DO CRIME • ÚLTIMO PEDAÇO DE QUEIJO • NÃO ULTRAPASSE • ⚠ CENA DO CRIME • ÚLTIMO PEDAÇO DE QUEIJO • NÃO ULTRAPASSE •
        </div>
      </div>

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: "260px 64px 430px",
          gap: 30,
        }}
      >
        <div
          style={{
            width: 780,
            padding: "50px 44px",
            borderRadius: 28,
            backgroundColor: "rgba(14, 7, 10, 0.94)",
            border: `3px solid ${CRIMSON_BRIGHT}`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 26,
            position: "relative",
          }}
        >
          <div style={{ fontFamily: FONTS.mono, fontWeight: 900, fontSize: 26, color: "#FCA5A5", letterSpacing: "0.14em" }}>
            EVIDÊNCIA #001 • DESAPARECIDO
          </div>

          {/* Illustrated Yellow Cheese Wedge vanishing into Red Chalk Outline! */}
          <div style={{ position: "relative", width: 320, height: 240 }}>
            {/* Dashed Red Chalk Outline underneath */}
            <svg width="320" height="240" viewBox="0 0 320 240" style={{ position: "absolute", inset: 0 }}>
              <polygon
                points="40,170 280,170 280,95 160,36"
                fill="rgba(239,68,68,0.08)"
                stroke={CRIMSON_BRIGHT}
                strokeWidth="5"
                strokeDasharray="14 10"
              />
            </svg>
            {/* Actual Golden Cheese Wedge fading away on "desaparece" */}
            <svg
              width="320"
              height="240"
              viewBox="0 0 320 240"
              style={{ position: "absolute", inset: 0, opacity: cheeseOpacity }}
            >
              <polygon points="40,170 280,170 280,105 40,105" fill="#F59E0B" stroke="#92400E" strokeWidth="4" />
              <polygon points="40,105 280,105 160,36" fill="#FDE047" stroke="#B45309" strokeWidth="4" />
              <circle cx="115" cy="142" r="16" fill="#B45309" />
              <circle cx="195" cy="134" r="20" fill="#B45309" />
              <circle cx="242" cy="152" r="11" fill="#B45309" />
              <circle cx="160" cy="82" r="12" fill="#F59E0B" />
            </svg>
          </div>

          <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 48, color: "#FFFFFF", textAlign: "center" }}>
            ÚLTIMO PEDAÇO DE <span style={{ color: "#FDE047" }}>QUEIJO</span>
          </div>

          <RedStamp text="SUMIU SEM DEIXAR RASTRO" at={335} rotate={-5} size={34} />
        </div>
      </AbsoluteFill>
    </SceneWrap>
  );
};

// ============================================================================
// SCENE 9 (f6040 -> f6169): ENCERRAMENTO OFICIAL — BOA NOITE
// ============================================================================
const Scene09BoaNoite: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame, fps, config: PUNCH_SPRING });

  return (
    <SceneWrap dur={dur}>
      <Sfx name="sub_pulse" from={4} volume={0.28} />
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: "200px 64px 360px",
          gap: 24,
        }}
      >
        <div
          style={{
            padding: "10px 26px",
            borderRadius: 999,
            border: `2px solid ${CRIMSON_BRIGHT}`,
            color: "#FCA5A5",
            fontFamily: FONTS.mono,
            fontWeight: 800,
            fontSize: 24,
            letterSpacing: "0.14em",
          }}
        >
          PRONUNCIAMENTO ENCERRADO
        </div>
        <div
          style={{
            fontFamily: FONTS.display,
            fontWeight: 900,
            fontSize: 92,
            color: "#FFFFFF",
            textAlign: "center",
            lineHeight: 1.02,
            transform: `scale(${interpolate(p, [0, 1], [0.85, 1])})`,
          }}
        >
          BOA <span style={{ color: CRIMSON_BRIGHT }}>NOITE.</span>
        </div>
      </AbsoluteFill>
    </SceneWrap>
  );
};

// ============================================================================
// MAIN COMPOSITION — 1080x1920 @ 60fps (102.82s / 6169 frames)
// ============================================================================
export const PoliticaGeladeiraTikTok: React.FC = () => {
  const frame = useCurrentFrame();

  let sceneTag = "PRONUNCIAMENTO";
  let alertMode = false;
  if (frame >= 6040) sceneTag = "ENCERRAMENTO";
  else if (frame >= 5560) {
    sceneTag = "CENA DO CRIME";
    alertMode = true;
  } else if (frame >= 4760) {
    sceneTag = "INVESTIGAÇÃO";
    alertMode = true;
  } else if (frame >= 3980) sceneTag = "CPI DA GELADEIRA";
  else if (frame >= 2960) sceneTag = "JORNADA & BOLETOS";
  else if (frame >= 1920) {
    sceneTag = "CRISE NACIONAL";
    alertMode = true;
  } else if (frame >= 1360) sceneTag = "CASO DO ARROZ";
  else if (frame >= 600) sceneTag = "O MISTÉRIO";

  return (
    <AbsoluteFill style={{ backgroundColor: "#060508" }}>
      {/* Mastered Full Speech Audio */}
      <Audio
        src={staticFile("projects/politica_geladeira/audio_master.mp3")}
        volume={1.0}
      />

      {/* Dark Crimson Documentary Backdrop + Broadcast HUD */}
      <DarkPoliticalBackdrop sceneTag={sceneTag} alertMode={alertMode} />

      {/* 9 Custom-Illustrated Animated Scenes synced to exact speech frames */}
      <Sequence from={0} durationInFrames={600}>
        <Scene01Pronunciamento dur={600} />
      </Sequence>
      <Sequence from={600} durationInFrames={760}>
        <Scene02Geladeira dur={760} />
      </Sequence>
      <Sequence from={1360} durationInFrames={560}>
        <Scene03ArrozFile dur={560} />
      </Sequence>
      <Sequence from={1920} durationInFrames={1040}>
        <Scene04GraficoCrise dur={1040} />
      </Sequence>
      <Sequence from={2960} durationInFrames={1020}>
        <Scene05Boletos dur={1020} />
      </Sequence>
      <Sequence from={3980} durationInFrames={780}>
        <Scene06Tribunal dur={780} />
      </Sequence>
      <Sequence from={4760} durationInFrames={800}>
        <Scene07Investigacao dur={800} />
      </Sequence>
      <Sequence from={5560} durationInFrames={480}>
        <Scene08Queijo dur={480} />
      </Sequence>
      <Sequence from={6040} durationInFrames={129}>
        <Scene09BoaNoite dur={129} />
      </Sequence>

      {/* Diggo / Fey Kinetic Word-by-Word Red & White Captions */}
      <DiggoRedCaptions />
    </AbsoluteFill>
  );
};
