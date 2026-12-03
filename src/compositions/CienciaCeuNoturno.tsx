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
import { loadFont as loadJakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";
import {
  CIENCIA_CEU_CHUNKS,
  CIENCIA_CEU_DURATION_FRAMES,
  type CaptionChunk,
} from "../data/ciencia_ceu_captions";
import {
  CIENCIA_CEU_LULA_CHUNKS,
  CIENCIA_CEU_LULA_DURATION_FRAMES,
} from "../data/ciencia_ceu_lula_captions";
import {
  LightBeamTravel3D,
  Planets3DStage,
  Supernova3DExplosion,
  WarpStarfield3D,
} from "../components/Space3DModules";

const { fontFamily: SANS } = loadJakarta("normal", {
  weights: ["500", "700", "800"],
  subsets: ["latin"],
});
const { fontFamily: MONO } = loadMono("normal", {
  weights: ["400", "600"],
  subsets: ["latin"],
});

export const CIENCIA_CEU_FRAMES = CIENCIA_CEU_DURATION_FRAMES;
export const CIENCIA_CEU_LULA_FRAMES = CIENCIA_CEU_LULA_DURATION_FRAMES;

export interface CienciaVariantConfig {
  audioSrc: string;
  bgmSrc: string;
  durationFrames: number;
  chunks: CaptionChunk[];
  s1End: number;
  s2End: number;
  s3End: number;
  s4End: number;
  sfxWarp: number;
  sfxPlanetReveal: number;
  sfxLightBeam: number;
  sfxSupernova: number;
  sfxAndromeda: number;
  sfxPillars: number;
}

const DEFAULT_CFG: CienciaVariantConfig = {
  audioSrc: "projects/ciencia_ceu_noturno/narration_cuda.mp3",
  bgmSrc: "projects/ciencia_ceu_noturno/sfx/cosmic_ambient_bgm.mp3",
  durationFrames: CIENCIA_CEU_DURATION_FRAMES,
  chunks: CIENCIA_CEU_CHUNKS,
  s1End: 530,
  s2End: 1030,
  s3End: 1812,
  s4End: 2650,
  sfxWarp: 332,
  sfxPlanetReveal: 715,
  sfxLightBeam: 1030,
  sfxSupernova: 1560,
  sfxAndromeda: 2010,
  sfxPillars: 2308,
};

const LULA_CFG: CienciaVariantConfig = {
  audioSrc: "projects/ciencia_ceu_noturno/narration_lula.mp3",
  bgmSrc: "projects/ciencia_ceu_noturno/sfx/cosmic_ambient_bgm_76s.mp3",
  durationFrames: CIENCIA_CEU_LULA_DURATION_FRAMES,
  chunks: CIENCIA_CEU_LULA_CHUNKS,
  s1End: 642,
  s2End: 1296,
  s3End: 2354,
  s4End: 3464,
  sfxWarp: 438,
  sfxPlanetReveal: 895,
  sfxLightBeam: 1296,
  sfxSupernova: 2098,
  sfxAndromeda: 2635,
  sfxPillars: 3045,
};

const ACCENT_WORDS = new Set([
  "mentindo",
  "planetas",
  "vênus",
  "júpiter",
  "sol",
  "espelho",
  "séculos",
  "passado",
  "explodiram",
  "morreram",
  "andrômeda",
  "trilhões",
  "nebulosas",
  "berçários",
  "máquina",
  "tempo",
  "universo",
]);

function normalizeWord(w: string) {
  return w
    .toLowerCase()
    .replace(/[.,!?:;…()"'-]/g, "")
    .trim();
}

/* ============================================================================
 * Clean Ciência Todo Dia Subtitle Bar (Minimal, Legible, Zero Clutter)
 * ============================================================================ */
const ScienceCaptions: React.FC<{ chunks: CaptionChunk[] }> = ({ chunks }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const active = chunks.find(
    (c) => frame >= c.startFrame - 2 && frame <= c.endFrame + 8
  );
  if (!active) return null;

  const entry = spring({
    frame: Math.max(0, frame - active.startFrame),
    fps,
    config: { damping: 24, stiffness: 260, mass: 0.7 },
  });
  const fadeOut = interpolate(
    frame,
    [active.endFrame + 2, active.endFrame + 8],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <div
      style={{
        position: "absolute",
        left: 64,
        right: 64,
        bottom: 245,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        opacity: Math.min(1, entry) * fadeOut,
        transform: `translateY(${(1 - entry) * 14}px)`,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "baseline",
          gap: "8px 14px",
          maxWidth: 940,
          textAlign: "center",
          padding: "16px 26px",
          borderRadius: 18,
          background:
            "radial-gradient(ellipse at center, rgba(4, 8, 18, 0.72) 0%, rgba(4, 8, 18, 0.36) 72%, rgba(4, 8, 18, 0) 100%)",
        }}
      >
        {active.words.map((w, idx) => {
          const isSpoken = frame >= w.startFrame - 1;
          const isCurrent =
            frame >= w.startFrame - 1 && frame <= w.endFrame + 2;
          const isKey = ACCENT_WORDS.has(normalizeWord(w.word));

          const color = isCurrent
            ? isKey
              ? "#FDE68A"
              : "#7DD3FC"
            : isSpoken
              ? isKey
                ? "#FEF3C7"
                : "#F8FAFC"
              : "rgba(226, 232, 240, 0.68)";

          return (
            <span
              key={`${active.startFrame}-${idx}`}
              style={{
                fontFamily: SANS,
                fontWeight: isKey || isCurrent ? 800 : 700,
                fontSize: 52,
                lineHeight: 1.24,
                letterSpacing: "-0.015em",
                color,
                transform: isCurrent ? "scale(1.045)" : "scale(1)",
                textShadow: isCurrent
                  ? isKey
                    ? "0 4px 24px rgba(253, 230, 138, 0.42), 0 2px 12px rgba(0,0,0,0.92)"
                    : "0 4px 22px rgba(125, 211, 252, 0.40), 0 2px 12px rgba(0,0,0,0.92)"
                  : "0 3px 14px rgba(0,0,0,0.94)",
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

/* ============================================================================
 * Minimal Scientific Telemetry Tag (Ciência Todo Dia Info Pill)
 * ============================================================================ */
const ScienceLabel: React.FC<{
  kicker: string;
  title: string;
  detail?: string;
  opacity: number;
  align?: "left" | "center";
  bottom?: number;
  top?: number;
}> = ({
  kicker,
  title,
  detail,
  opacity,
  align = "left",
  bottom,
  top,
}) => {
  if (opacity <= 0.01) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: 64,
        right: 64,
        ...(bottom !== undefined ? { bottom } : {}),
        ...(top !== undefined ? { top } : {}),
        display: "flex",
        justifyContent: align === "center" ? "center" : "flex-start",
        opacity,
        transform: `translateY(${(1 - opacity) * 14}px)`,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          padding: "14px 22px",
          borderRadius: 14,
          background: "rgba(6, 11, 22, 0.68)",
          border: "1px solid rgba(148, 163, 184, 0.24)",
          backdropFilter: "blur(10px)",
          textAlign: align,
          boxShadow: "0 16px 40px rgba(0, 0, 0, 0.45)",
        }}
      >
        <div
          style={{
            fontFamily: MONO,
            fontSize: 19,
            fontWeight: 600,
            letterSpacing: "0.14em",
            color: "#7DD3FC",
            textTransform: "uppercase",
            marginBottom: 4,
          }}
        >
          {kicker}
        </div>
        <div
          style={{
            fontFamily: SANS,
            fontSize: 32,
            fontWeight: 800,
            color: "#F8FAFC",
            letterSpacing: "-0.02em",
            lineHeight: 1.15,
          }}
        >
          {title}
        </div>
        {detail && (
          <div
            style={{
              fontFamily: MONO,
              fontSize: 20,
              color: "rgba(226, 232, 240, 0.78)",
              marginTop: 5,
            }}
          >
            {detail}
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * SCENE 1: O GANCHO (time-normalized so warp lands on "mentindo pra você")
 * ============================================================================ */
const Scene1Gancho: React.FC<{ duration: number }> = ({ duration }) => {
  const rawFrame = useCurrentFrame();
  // Normalize local timeline to 0..530 reference scale
  const frame = (rawFrame / duration) * 530;

  const warpT = interpolate(frame, [325, 520], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });
  const bgScale =
    interpolate(frame, [0, 325], [1.04, 1.16], { extrapolateRight: "clamp" }) +
    warpT * 1.45;
  const bgOpacity = interpolate(frame, [0, 18, 465, 525], [0, 1, 0.85, 0.15], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const blurPx = warpT * 5.5;

  const hookPillOp = interpolate(frame, [345, 370, 505, 528], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#02040a", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `scale(${bgScale})`,
          opacity: bgOpacity,
          filter: `contrast(1.16) saturate(1.12) brightness(0.92) blur(${blurPx}px)`,
        }}
      >
        <Img
          src={staticFile("projects/ciencia_ceu_noturno/media/pure_sky_3.jpg")}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          opacity: 0.24 * bgOpacity,
          mixBlendMode: "screen",
          transform: `scale(${1.12 + warpT * 0.9})`,
        }}
      >
        <OffthreadVideo
          src={staticFile(
            "projects/ciencia_ceu_noturno/media/clip_milkyway.mp4"
          )}
          muted
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </AbsoluteFill>

      <WarpStarfield3D localFrame={rawFrame} warpIntensity={warpT} />

      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 50% 42%, transparent 32%, rgba(2,4,10,0.72) 100%)",
        }}
      />

      <ScienceLabel
        kicker="OBSERVAÇÃO ASTRONÔMICA"
        title="O céu noturno é uma ilusão."
        detail="Nem tudo que brilha lá em cima é estrela."
        opacity={hookPillOp}
        align="center"
        top={235}
      />
    </AbsoluteFill>
  );
};

/* ============================================================================
 * SCENE 2: OS IMPOSTORES — PLANETAS (time-normalized 0..500 reference)
 * ============================================================================ */
const Scene2Planetas: React.FC<{ duration: number }> = ({ duration }) => {
  const rawFrame = useCurrentFrame();
  const frame = (rawFrame / duration) * 500;

  const show3D = frame >= 180;
  const zoomInA = interpolate(frame, [0, 155, 195], [1.0, 1.18, 2.8], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const beatAOp = interpolate(frame, [0, 10, 178, 202], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const beatBOp = interpolate(frame, [182, 206, 482, 500], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const venusOp = interpolate(frame, [235, 255, 325, 345], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const jupLabelOp = interpolate(frame, [205, 225, 322, 342], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const satLabelOp = interpolate(frame, [352, 372, 475, 495], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const sunBeamOp = interpolate(
    frame,
    [335, 380, 475, 498],
    [0, 0.55, 0.42, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  const twinkles = [
    { x: 185, y: 410, s: 5, f: 0.34 },
    { x: 860, y: 360, s: 6, f: 0.42 },
    { x: 240, y: 1120, s: 5, f: 0.38 },
    { x: 890, y: 1050, s: 6, f: 0.48 },
    { x: 160, y: 760, s: 4, f: 0.52 },
    { x: 920, y: 690, s: 5, f: 0.31 },
  ];

  const reticleScale = interpolate(
    frame,
    [18, 52, 160, 195],
    [1.45, 1.0, 0.96, 1.9],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#02040a", overflow: "hidden" }}>
      {frame < 208 && (
        <AbsoluteFill style={{ opacity: beatAOp }}>
          <AbsoluteFill
            style={{
              transform: `scale(${zoomInA})`,
              filter: "brightness(0.55) contrast(1.25)",
            }}
          >
            <OffthreadVideo
              src={staticFile(
                "projects/ciencia_ceu_noturno/media/clip_andromeda.mp4"
              )}
              muted
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </AbsoluteFill>

          {twinkles.map((st, idx) => {
            const flick =
              0.25 + 0.75 * Math.abs(Math.sin(rawFrame * st.f + idx * 1.9));
            return (
              <div
                key={idx}
                style={{
                  position: "absolute",
                  left: st.x,
                  top: st.y,
                  width: st.s,
                  height: st.s,
                  borderRadius: "50%",
                  background: "#dbeafe",
                  opacity: flick,
                  boxShadow: `0 0 ${st.s * 3}px rgba(147,197,253,${flick})`,
                }}
              />
            );
          })}

          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "46%",
              transform: `translate(-50%, -50%) scale(${interpolate(frame, [150, 195], [1, 2.6], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})`,
            }}
          >
            <div
              style={{
                width: 110,
                height: 110,
                borderRadius: "50%",
                background:
                  "radial-gradient(circle, rgba(254,243,199,0.95) 0%, rgba(253,224,71,0.36) 28%, rgba(253,224,71,0) 70%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: "50%",
                  background: "#ffffff",
                  boxShadow: "0 0 26px 8px rgba(254, 240, 138, 0.85)",
                }}
              />
            </div>

            <div
              style={{
                position: "absolute",
                inset: -52,
                borderRadius: "50%",
                border: "1.5px solid rgba(125, 211, 252, 0.55)",
                transform: `scale(${reticleScale})`,
                boxShadow: "inset 0 0 24px rgba(125, 211, 252, 0.12)",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: -86,
                width: 1.5,
                height: 24,
                background: "rgba(125, 211, 252, 0.7)",
                transform: "translateX(-50%)",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: "50%",
                bottom: -86,
                width: 1.5,
                height: 24,
                background: "rgba(125, 211, 252, 0.7)",
                transform: "translateX(-50%)",
              }}
            />
          </div>

          <ScienceLabel
            kicker="SINAL ÓPTICO ESTÁVEL"
            title="Brilho constante — não pisca"
            detail="Cintilação atmosférica reduzida · Disco planetário"
            opacity={interpolate(frame, [28, 48, 160, 178], [0, 1, 1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}
            align="center"
            top={240}
          />
        </AbsoluteFill>
      )}

      {show3D && (
        <AbsoluteFill style={{ opacity: beatBOp }}>
          <AbsoluteFill
            style={{
              background:
                "radial-gradient(circle at 68% 28%, rgba(251, 191, 36, 0.14) 0%, rgba(15, 23, 42, 0.4) 42%, #02040a 85%)",
            }}
          />

          <Planets3DStage localFrame={Math.max(0, frame - 185)} />

          <AbsoluteFill
            style={{
              opacity: sunBeamOp,
              pointerEvents: "none",
              background:
                "radial-gradient(ellipse 65% 42% at 92% 18%, rgba(254, 240, 138, 0.42) 0%, rgba(251, 191, 36, 0.12) 45%, transparent 75%)",
              mixBlendMode: "screen",
            }}
          />

          {venusOp > 0.01 && (
            <div
              style={{
                position: "absolute",
                top: 230,
                left: 64,
                display: "flex",
                alignItems: "center",
                gap: 18,
                padding: "12px 22px 12px 14px",
                borderRadius: 999,
                background: "rgba(6, 11, 22, 0.78)",
                border: "1px solid rgba(253, 230, 138, 0.32)",
                opacity: venusOp,
                transform: `translateX(${(1 - venusOp) * -28}px)`,
              }}
            >
              <div
                style={{
                  width: 78,
                  height: 78,
                  borderRadius: "50%",
                  overflow: "hidden",
                  border: "1.5px solid rgba(254, 240, 138, 0.45)",
                  background: "#000",
                }}
              >
                <Img
                  src={staticFile(
                    "projects/ciencia_ceu_noturno/media/venus_real.jpg"
                  )}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              </div>
              <div>
                <div
                  style={{
                    fontFamily: MONO,
                    fontSize: 16,
                    color: "#FDE68A",
                    letterSpacing: "0.14em",
                  }}
                >
                  PLANETA VIZINHO
                </div>
                <div
                  style={{
                    fontFamily: SANS,
                    fontSize: 28,
                    fontWeight: 800,
                    color: "#F8FAFC",
                  }}
                >
                  Vênus
                </div>
              </div>
            </div>
          )}

          <ScienceLabel
            kicker="PLANETA GASOSO · NASA/CASSINI"
            title="Júpiter"
            detail="11× maior que a Terra · Brilho por reflexão solar"
            opacity={jupLabelOp}
            bottom={450}
          />
          <ScienceLabel
            kicker="ESPELHO CÓSMICO · LUZ DO SOL"
            title="Saturno e seus anéis"
            detail="Gelo e rocha refletindo luz solar até seus olhos"
            opacity={satLabelOp}
            bottom={450}
          />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/* ============================================================================
 * SCENE 3: OS FANTASMAS — ESTRELAS DISTANTES (time-normalized 0..782)
 * ============================================================================ */
const Scene3Fantasmas: React.FC<{ duration: number }> = ({ duration }) => {
  const rawFrame = useCurrentFrame();
  const frame = (rawFrame / duration) * 782;

  const beatAOp = interpolate(frame, [0, 16, 442, 472], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const beatBOp = interpolate(frame, [450, 476, 762, 782], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const yearVal = Math.round(
    interpolate(frame, [120, 420], [2026, 1054], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.quad),
    })
  );
  const hudOp = interpolate(frame, [85, 115, 425, 452], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const snLocal = Math.max(0, frame - 460);
  const flashOp = interpolate(snLocal, [68, 74, 96], [0, 0.72, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const crabOp = interpolate(snLocal, [82, 145], [0, 0.92], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const crabScale = interpolate(snLocal, [82, 322], [1.34, 1.62], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#02040a", overflow: "hidden" }}>
      {frame < 476 && (
        <AbsoluteFill style={{ opacity: beatAOp }}>
          <AbsoluteFill
            style={{
              opacity: interpolate(
                frame,
                [0, 60, 260, 340],
                [0.35, 0.65, 0.62, 0.25],
                {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }
              ),
              transform: `scale(${interpolate(frame, [0, 460], [1.05, 1.48])}) translateX(${interpolate(frame, [0, 460], [-30, 55])}px)`,
              filter: "brightness(0.75) saturate(1.15)",
            }}
          >
            <Img
              src={staticFile(
                "projects/ciencia_ceu_noturno/media/nebula_carina.jpg"
              )}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </AbsoluteFill>

          <AbsoluteFill
            style={{
              opacity: interpolate(frame, [190, 290, 440], [0, 0.55, 0.45], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              mixBlendMode: "screen",
              transform: `scale(${interpolate(frame, [190, 460], [0.95, 1.42], { extrapolateLeft: "clamp" })})`,
            }}
          >
            <Img
              src={staticFile(
                "projects/ciencia_ceu_noturno/media/nebula_orion.jpg"
              )}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </AbsoluteFill>

          <LightBeamTravel3D localFrame={rawFrame} />

          {hudOp > 0.01 && (
            <div
              style={{
                position: "absolute",
                top: 230,
                left: 64,
                right: 64,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "16px 24px",
                borderRadius: 14,
                background: "rgba(4, 9, 20, 0.72)",
                border: "1px solid rgba(125, 211, 252, 0.28)",
                opacity: hudOp,
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: MONO,
                    fontSize: 17,
                    color: "#7DD3FC",
                    letterSpacing: "0.14em",
                  }}
                >
                  VELOCIDADE DA LUZ
                </div>
                <div
                  style={{
                    fontFamily: MONO,
                    fontSize: 28,
                    fontWeight: 600,
                    color: "#F8FAFC",
                    marginTop: 2,
                  }}
                >
                  299.792 km/s
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div
                  style={{
                    fontFamily: MONO,
                    fontSize: 17,
                    color: "#FDE68A",
                    letterSpacing: "0.14em",
                  }}
                >
                  OLHANDO PARA O PASSADO
                </div>
                <div
                  style={{
                    fontFamily: MONO,
                    fontSize: 36,
                    fontWeight: 600,
                    color: "#FEF3C7",
                    marginTop: 1,
                  }}
                >
                  ANO {yearVal}
                </div>
              </div>
            </div>
          )}
        </AbsoluteFill>
      )}

      {frame >= 450 && (
        <AbsoluteFill style={{ opacity: beatBOp }}>
          <AbsoluteFill
            style={{
              opacity: crabOp,
              transform: `scale(${crabScale}) rotate(${interpolate(snLocal, [80, 322], [-3, 3])}deg)`,
              filter: "contrast(1.18) saturate(1.18)",
            }}
          >
            <Img
              src={staticFile(
                "projects/ciencia_ceu_noturno/media/supernova_crab.jpg"
              )}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </AbsoluteFill>

          <Supernova3DExplosion localFrame={snLocal} />

          {flashOp > 0.01 && (
            <AbsoluteFill
              style={{
                opacity: flashOp,
                background:
                  "radial-gradient(circle at 50% 47%, #ffffff 0%, #bae6fd 35%, transparent 72%)",
                mixBlendMode: "screen",
              }}
            />
          )}

          <ScienceLabel
            kicker="REMANESCENTE DE SUPERNOVA · HUBBLE 2024"
            title="Nebulosa do Caranguejo (M1)"
            detail="Estrela morta há 6.500 anos-luz · Luz ainda viajando"
            opacity={interpolate(snLocal, [105, 130, 295, 318], [0, 1, 1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}
            top={235}
          />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/* ============================================================================
 * SCENE 4: AS GALÁXIAS E FÁBRICAS (time-normalized 0..838)
 * ============================================================================ */
const Scene4Galaxias: React.FC<{ duration: number }> = ({ duration }) => {
  const rawFrame = useCurrentFrame();
  const frame = (rawFrame / duration) * 838;

  const zoomP = interpolate(frame, [188, 315], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const androScale =
    interpolate(zoomP, [0, 1], [0.28, 1.18]) +
    interpolate(frame, [315, 515], [0, 0.14], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  const androBlur = interpolate(zoomP, [0, 0.85, 1], [11, 1.5, 0], {
    extrapolateRight: "clamp",
  });
  const androBright = interpolate(zoomP, [0, 1], [0.46, 1.08]);
  const androMaskRadius = interpolate(zoomP, [0, 1], [20, 95]);

  const beatAOp = interpolate(frame, [0, 18, 480, 516], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const beatBOp = interpolate(frame, [486, 522, 818, 838], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const pillarsLocal = Math.max(0, frame - 486);
  const pillarsScale = interpolate(pillarsLocal, [0, 352], [1.06, 1.24]);
  const pillarsY = interpolate(pillarsLocal, [0, 352], [28, -42]);

  const jwstStars = [
    { x: 760, y: 540, ph: 0.2 },
    { x: 310, y: 720, ph: 1.7 },
    { x: 640, y: 980, ph: 3.1 },
    { x: 460, y: 420, ph: 4.5 },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: "#02040a", overflow: "hidden" }}>
      {frame < 520 && (
        <AbsoluteFill style={{ opacity: beatAOp }}>
          <AbsoluteFill
            style={{
              opacity: interpolate(zoomP, [0, 0.7], [0.75, 0.12], {
                extrapolateRight: "clamp",
              }),
              transform: `scale(${1 + zoomP * 1.4})`,
              filter: "brightness(0.52)",
            }}
          >
            <OffthreadVideo
              src={staticFile(
                "projects/ciencia_ceu_noturno/media/clip_andromeda.mp4"
              )}
              muted
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </AbsoluteFill>

          <AbsoluteFill
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `scale(${androScale}) rotate(${interpolate(frame, [0, 510], [-8, 4])}deg)`,
              filter: `blur(${androBlur}px) brightness(${androBright}) contrast(1.14) saturate(1.12)`,
              WebkitMaskImage: `radial-gradient(ellipse ${androMaskRadius}% ${androMaskRadius * 0.72}% at 50% 50%, black 45%, transparent 100%)`,
              maskImage: `radial-gradient(ellipse ${androMaskRadius}% ${androMaskRadius * 0.72}% at 50% 50%, black 45%, transparent 100%)`,
            }}
          >
            <Img
              src={staticFile(
                "projects/ciencia_ceu_noturno/media/andromeda_m31.jpg"
              )}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </AbsoluteFill>

          {zoomP < 0.35 && (
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: 240,
                height: 170,
                transform: `translate(-50%, -50%) scale(${1 + zoomP * 2.2})`,
                borderRadius: "50%",
                border: "1.5px dashed rgba(148, 163, 184, 0.45)",
                opacity: interpolate(zoomP, [0, 0.35], [0.8, 0]),
              }}
            />
          )}

          <ScienceLabel
            kicker="GALÁXIA VIZINHA · MESSIER 31"
            title="Galáxia de Andrômeda"
            detail="~1 trilhão de estrelas · 2,5 milhões de anos-luz"
            opacity={interpolate(frame, [230, 260, 465, 492], [0, 1, 1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}
            top={235}
          />
        </AbsoluteFill>
      )}

      {frame >= 486 && (
        <AbsoluteFill style={{ opacity: beatBOp }}>
          <AbsoluteFill
            style={{
              transform: `scale(${pillarsScale}) translateY(${pillarsY}px)`,
              filter: "contrast(1.10) saturate(1.14)",
            }}
          >
            <Img
              src={staticFile(
                "projects/ciencia_ceu_noturno/media/pillars_jwst.jpg"
              )}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </AbsoluteFill>

          {jwstStars.map((st, idx) => {
            const p = 0.35 + 0.65 * Math.sin(rawFrame * 0.08 + st.ph) ** 2;
            return (
              <div
                key={idx}
                style={{
                  position: "absolute",
                  left: st.x,
                  top: st.y,
                  width: 34,
                  height: 34,
                  transform: `translate(-50%, -50%) scale(${0.7 + p * 0.45})`,
                  opacity: p * 0.72,
                  pointerEvents: "none",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: 0,
                    width: 1.5,
                    height: "100%",
                    background:
                      "linear-gradient(transparent, #e0f2fe, transparent)",
                    transform: "translateX(-50%)",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: 0,
                    height: 1.5,
                    width: "100%",
                    background:
                      "linear-gradient(90deg, transparent, #e0f2fe, transparent)",
                    transform: "translateY(-50%)",
                  }}
                />
              </div>
            );
          })}

          <ScienceLabel
            kicker="BERÇÁRIO ESTELAR · JAMES WEBB (JWST)"
            title="Pilares da Criação"
            detail="Nuvens de gás e poeira formando novas estrelas"
            opacity={interpolate(pillarsLocal, [28, 56, 315, 342], [0, 1, 1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}
            top={235}
          />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/* ============================================================================
 * SCENE 5: FECHAMENTO FILOSÓFICO — TOQUE PEDRO LOOS (time-normalized 0..523)
 * ============================================================================ */
const Scene5Fechamento: React.FC<{ duration: number }> = ({ duration }) => {
  const rawFrame = useCurrentFrame();
  const frame = (rawFrame / duration) * 523;

  const scale = interpolate(frame, [0, 523], [1.26, 1.02], {
    easing: Easing.out(Easing.quad),
  });
  const translateY = interpolate(frame, [0, 523], [-36, 10]);

  const fadeIn = interpolate(frame, [0, 26], [0, 1], {
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(frame, [492, 523], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const quoteOp = interpolate(frame, [300, 345, 488, 520], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#02040a",
        overflow: "hidden",
        opacity: fadeIn * fadeOut,
      }}
    >
      <AbsoluteFill
        style={{
          transform: `scale(${scale}) translateY(${translateY}px)`,
          filter: "contrast(1.12) saturate(1.08) brightness(0.96)",
        }}
      >
        <Img
          src={staticFile(
            "projects/ciencia_ceu_noturno/media/person_sky_2.jpg"
          )}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(2,4,10,0.58) 0%, rgba(2,4,10,0.08) 38%, rgba(2,4,10,0.18) 72%, rgba(2,4,10,0.72) 100%)",
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 255,
          left: 72,
          right: 72,
          textAlign: "center",
          opacity: quoteOp,
          transform: `translateY(${(1 - quoteOp) * 18}px)`,
        }}
      >
        <div
          style={{
            width: 56,
            height: 2,
            background: "linear-gradient(90deg, transparent, #FDE68A, transparent)",
            margin: "0 auto 20px",
          }}
        />
        <div
          style={{
            fontFamily: MONO,
            fontSize: 20,
            letterSpacing: "0.22em",
            color: "#7DD3FC",
            marginBottom: 10,
          }}
        >
          OLHE PARA CIMA
        </div>
        <div
          style={{
            fontFamily: SANS,
            fontSize: 44,
            fontWeight: 800,
            color: "#F8FAFC",
            lineHeight: 1.18,
            letterSpacing: "-0.02em",
            textShadow: "0 8px 34px rgba(0,0,0,0.85)",
          }}
        >
          Uma máquina do tempo
          <br />
          <span style={{ color: "#FDE68A" }}>do universo.</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * Top Minimal Chapter Header + Subtle Progress Bar
 * ============================================================================ */
const ScienceTopChrome: React.FC<{ cfg: CienciaVariantConfig }> = ({ cfg }) => {
  const frame = useCurrentFrame();
  const chapters = [
    { start: 0, end: cfg.s1End, code: "01", label: "O CÉU NOTURNO" },
    { start: cfg.s1End, end: cfg.s2End, code: "02", label: "OS IMPOSTORES · PLANETAS" },
    { start: cfg.s2End, end: cfg.s3End, code: "03", label: "OS FANTASMAS · LUZ DO PASSADO" },
    { start: cfg.s3End, end: cfg.s4End, code: "04", label: "GALÁXIAS & BERÇÁRIOS" },
    { start: cfg.s4End, end: cfg.durationFrames, code: "05", label: "MÁQUINA DO TEMPO" },
  ];
  const chapter =
    chapters.find((c) => frame >= c.start && frame < c.end) ??
    chapters[chapters.length - 1];
  const progress = Math.min(1, frame / cfg.durationFrames);

  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 4,
          background: "rgba(255,255,255,0.10)",
          zIndex: 50,
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${progress * 100}%`,
            background: "linear-gradient(90deg, #38bdf8, #fde68a)",
          }}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 92,
          left: 58,
          right: 58,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          zIndex: 45,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            padding: "8px 16px",
            borderRadius: 999,
            background: "rgba(4, 9, 20, 0.56)",
            border: "1px solid rgba(148, 163, 184, 0.22)",
            backdropFilter: "blur(8px)",
          }}
        >
          <span
            style={{
              fontFamily: MONO,
              fontSize: 17,
              fontWeight: 600,
              color: "#7DD3FC",
            }}
          >
            {chapter.code}
          </span>
          <span
            style={{
              width: 1,
              height: 14,
              background: "rgba(148, 163, 184, 0.35)",
            }}
          />
          <span
            style={{
              fontFamily: MONO,
              fontSize: 16,
              letterSpacing: "0.12em",
              color: "rgba(241, 245, 249, 0.90)",
            }}
          >
            {chapter.label}
          </span>
        </div>

        <div
          style={{
            fontFamily: MONO,
            fontSize: 16,
            letterSpacing: "0.14em",
            color: "rgba(203, 213, 225, 0.65)",
          }}
        >
          COSMOS · 4K
        </div>
      </div>
    </>
  );
};

/* ============================================================================
 * MASTER COMPOSITION: Ciência Todo Dia — "O Céu Noturno Está Mentindo"
 * ============================================================================ */
export const CienciaCeuNoturno: React.FC<{ variant?: "default" | "lula" }> = ({
  variant = "default",
}) => {
  const frame = useCurrentFrame();
  const cfg = variant === "lula" ? LULA_CFG : DEFAULT_CFG;

  const bgmVol = interpolate(
    frame,
    [0, 45, cfg.durationFrames - 220, cfg.durationFrames - 90, cfg.durationFrames],
    [0.08, 0.21, 0.21, 0.3, 0.02],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const d1 = cfg.s1End;
  const d2 = cfg.s2End - cfg.s1End;
  const d3 = cfg.s3End - cfg.s2End;
  const d4 = cfg.s4End - cfg.s3End;
  const d5 = cfg.durationFrames - cfg.s4End;

  return (
    <AbsoluteFill style={{ backgroundColor: "#02040a" }}>
      <Audio src={staticFile(cfg.audioSrc)} volume={1.0} />
      <Audio src={staticFile(cfg.bgmSrc)} volume={bgmVol} />

      <Sequence from={cfg.sfxWarp} durationInFrames={75}>
        <Audio
          src={staticFile(
            "projects/ciencia_ceu_noturno/sfx/sfx_space_whoosh.mp3"
          )}
          volume={0.28}
        />
      </Sequence>
      <Sequence from={cfg.sfxPlanetReveal} durationInFrames={45}>
        <Audio
          src={staticFile(
            "projects/ciencia_ceu_noturno/sfx/sfx_reveal_chime.mp3"
          )}
          volume={0.22}
        />
      </Sequence>
      <Sequence from={cfg.sfxLightBeam} durationInFrames={75}>
        <Audio
          src={staticFile(
            "projects/ciencia_ceu_noturno/sfx/sfx_space_whoosh.mp3"
          )}
          volume={0.26}
        />
      </Sequence>
      <Sequence from={cfg.sfxSupernova} durationInFrames={135}>
        <Audio
          src={staticFile(
            "projects/ciencia_ceu_noturno/sfx/sfx_supernova_boom.mp3"
          )}
          volume={0.34}
        />
      </Sequence>
      <Sequence from={cfg.sfxAndromeda} durationInFrames={45}>
        <Audio
          src={staticFile(
            "projects/ciencia_ceu_noturno/sfx/sfx_reveal_chime.mp3"
          )}
          volume={0.22}
        />
      </Sequence>
      <Sequence from={cfg.sfxPillars} durationInFrames={75}>
        <Audio
          src={staticFile(
            "projects/ciencia_ceu_noturno/sfx/sfx_space_whoosh.mp3"
          )}
          volume={0.24}
        />
      </Sequence>

      <Sequence from={0} durationInFrames={d1}>
        <Scene1Gancho duration={d1} />
      </Sequence>
      <Sequence from={cfg.s1End} durationInFrames={d2}>
        <Scene2Planetas duration={d2} />
      </Sequence>
      <Sequence from={cfg.s2End} durationInFrames={d3}>
        <Scene3Fantasmas duration={d3} />
      </Sequence>
      <Sequence from={cfg.s3End} durationInFrames={d4}>
        <Scene4Galaxias duration={d4} />
      </Sequence>
      <Sequence from={cfg.s4End} durationInFrames={d5}>
        <Scene5Fechamento duration={d5} />
      </Sequence>

      <ScienceTopChrome cfg={cfg} />
      <ScienceCaptions chunks={cfg.chunks} />
    </AbsoluteFill>
  );
};
