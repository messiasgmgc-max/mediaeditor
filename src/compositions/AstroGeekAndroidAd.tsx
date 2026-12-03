import React, { useMemo } from "react";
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
import transcriptData from "../../public/projects/astrogeek_android_ad/transcript_neural.json";

export const ASTROGEEK_ANDROID_AD_FRAMES = transcriptData.durationInFrames; // 1817 frames @ 60fps (~30.3s)

// Brand palette extracted directly from @astrogeekbh Instagram feed
const BRAND = {
  bg: "#050508",
  bgDeep: "#020205",
  purple: "#C06CFF",
  purpleVivid: "#A855F7",
  purpleDeep: "#7E22CE",
  magenta: "#E879F9",
  emerald: "#22C55E",
  danger: "#EF4444",
  white: "#FFFFFF",
  textMuted: "rgba(255, 255, 255, 0.72)",
  glassBg: "rgba(15, 23, 34, 0.72)",
  glassBorder: "rgba(192, 108, 255, 0.28)",
  pillBg: "rgba(15, 32, 40, 0.94)",
  pillBorder: "rgba(255, 255, 255, 0.16)",
  font: "'Inter', 'Montserrat', 'Segoe UI', system-ui, sans-serif",
};

interface WordTiming {
  word: string;
  startFrame: number;
  endFrame: number;
}

const ALL_WORDS: WordTiming[] = transcriptData.acts.flatMap((act) =>
  act.words.map((w) => ({
    word: w.word,
    startFrame: w.startFrame,
    endFrame: w.endFrame,
  }))
);

// Exact vector recreation of @astrogeekbh's ringed-planet logo
const AstroGeekLogo: React.FC<{ scale?: number }> = ({ scale = 1 }) => {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        transform: `scale(${scale})`,
        transformOrigin: "center",
      }}
    >
      <svg width="96" height="62" viewBox="0 0 120 78" fill="none">
        {/* Back arc of ring */}
        <ellipse
          cx="60"
          cy="40"
          rx="52"
          ry="14"
          transform="rotate(-18 60 40)"
          stroke="#FFFFFF"
          strokeWidth="4.5"
          opacity="0.92"
        />
        {/* Planet body */}
        <circle cx="60" cy="39" r="24" fill="#FFFFFF" />
        {/* Dark cutout band for tilted ring foreground */}
        <path
          d="M 14 55 C 36 48, 84 32, 106 24"
          stroke="#050508"
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* Foreground ring */}
        <path
          d="M 10 56 C 34 49, 86 31, 110 23"
          stroke="#FFFFFF"
          strokeWidth="5"
          strokeLinecap="round"
        />
        {/* Tiny stars inside/around planet */}
        <circle cx="52" cy="30" r="2.2" fill="#050508" />
        <circle cx="65" cy="26" r="1.6" fill="#050508" />
        <circle cx="68" cy="48" r="2" fill="#050508" />
        <circle cx="96" cy="14" r="2.5" fill={BRAND.purple} />
        <circle cx="22" cy="22" r="2" fill="#FFFFFF" opacity="0.85" />
      </svg>
      <div
        style={{
          fontFamily: BRAND.font,
          fontSize: 32,
          fontWeight: 900,
          letterSpacing: "0.06em",
          lineHeight: 1,
          marginTop: 4,
          display: "flex",
          gap: 7,
        }}
      >
        <span style={{ color: BRAND.white }}>ASTRO</span>
        <span style={{ color: BRAND.purple }}>GEEK</span>
      </div>
      <div
        style={{
          fontFamily: BRAND.font,
          fontSize: 10.5,
          fontWeight: 600,
          letterSpacing: "0.22em",
          color: "rgba(255,255,255,0.72)",
          marginTop: 5,
        }}
      >
        CELULARES E INFORMÁTICA
      </div>
    </div>
  );
};

// Signature @astrogeekbh dark-glass WhatsApp pill
const WhatsAppPill: React.FC<{ scale?: number; pulse?: boolean }> = ({
  scale = 1,
  pulse = false,
}) => {
  const frame = useCurrentFrame();
  const glow = pulse ? 0.45 + 0.35 * Math.sin(frame * 0.16) : 0.2;
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 12,
        padding: "12px 26px",
        borderRadius: 999,
        background: BRAND.pillBg,
        border: `1.5px solid ${pulse ? "rgba(192, 108, 255, 0.65)" : BRAND.pillBorder}`,
        boxShadow: `0 10px 30px rgba(0,0,0,0.6), 0 0 ${pulse ? 32 : 12}px rgba(168,85,247,${glow})`,
        transform: `scale(${scale})`,
      }}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <rect
          x="6"
          y="2"
          width="12"
          height="20"
          rx="2.5"
          stroke={BRAND.purple}
          strokeWidth="2"
        />
        <circle cx="12" cy="18" r="1" fill={BRAND.purple} />
      </svg>
      <span
        style={{
          fontFamily: BRAND.font,
          fontSize: 24,
          fontWeight: 800,
          letterSpacing: "0.03em",
          color: BRAND.white,
        }}
      >
        31 99358-6377
      </span>
    </div>
  );
};

// Studio cosmic dark backdrop with drifting purple blooms & lens flares
const AstroStudioBackdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const driftX = Math.sin(frame * 0.015) * 45;
  const driftY = Math.cos(frame * 0.012) * 35;

  const stars = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        x: ((i * 197 + 43) % 100) + "%",
        y: ((i * 311 + 19) % 100) + "%",
        size: 2 + (i % 3),
        phase: i * 0.7,
      })),
    []
  );

  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.bg, overflow: "hidden" }}>
      {/* Top-right purple studio bloom */}
      <div
        style={{
          position: "absolute",
          top: -180 + driftY,
          right: -160 + driftX,
          width: 760,
          height: 760,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(168,85,247,0.34) 0%, rgba(126,34,206,0.12) 45%, transparent 72%)",
          filter: "blur(36px)",
        }}
      />
      {/* Bottom-left violet bloom */}
      <div
        style={{
          position: "absolute",
          bottom: -220 - driftY,
          left: -180 - driftX,
          width: 720,
          height: 720,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(192,108,255,0.28) 0%, rgba(88,28,135,0.1) 48%, transparent 72%)",
          filter: "blur(42px)",
        }}
      />
      {/* Subtle anamorphic horizontal lens flare */}
      <div
        style={{
          position: "absolute",
          top: "44%",
          left: 0,
          right: 0,
          height: 2,
          background:
            "linear-gradient(90deg, transparent 5%, rgba(192,108,255,0.28) 35%, rgba(255,255,255,0.55) 50%, rgba(192,108,255,0.28) 65%, transparent 95%)",
          opacity: 0.35 + 0.15 * Math.sin(frame * 0.04),
          filter: "blur(1px)",
        }}
      />
      {/* Subtle starfield */}
      {stars.map((s, idx) => (
        <div
          key={idx}
          style={{
            position: "absolute",
            left: s.x,
            top: s.y,
            width: s.size,
            height: s.size,
            borderRadius: "50%",
            backgroundColor: idx % 3 === 0 ? BRAND.purple : "#FFFFFF",
            opacity: 0.18 + 0.25 * Math.sin(frame * 0.05 + s.phase),
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

// Sleek 3D-tilted Android Smartphone Mockup (Cracked / Low Battery / Restored states)
const AndroidPhoneVisual: React.FC<{
  mode: "damaged" | "restored";
  crackProgress?: number;
  batteryFlash?: number;
  scale?: number;
}> = ({ mode, crackProgress = 1, batteryFlash = 0, scale = 1 }) => {
  const frame = useCurrentFrame();
  const floatY = Math.sin(frame * 0.055) * 10;
  const tiltY = Math.sin(frame * 0.03) * 6;

  return (
    <div
      style={{
        perspective: 1100,
        transform: `scale(${scale}) translateY(${floatY}px)`,
      }}
    >
      <div
        style={{
          width: 340,
          height: 620,
          borderRadius: 42,
          background:
            "linear-gradient(145deg, #272733 0%, #12121A 50%, #09090D 100%)",
          padding: 12,
          boxShadow:
            mode === "restored"
              ? "0 30px 70px rgba(0,0,0,0.85), 0 0 60px rgba(168,85,247,0.38), inset 0 1px 1px rgba(255,255,255,0.3)"
              : "0 30px 70px rgba(0,0,0,0.85), 0 0 45px rgba(239,68,68,0.22), inset 0 1px 1px rgba(255,255,255,0.2)",
          border: "2px solid rgba(255,255,255,0.16)",
          transform: `rotateY(${tiltY}deg) rotateX(4deg)`,
          position: "relative",
        }}
      >
        {/* Inner OLED Android Display */}
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: 32,
            background:
              mode === "restored"
                ? "linear-gradient(165deg, #160B2E 0%, #090D1C 55%, #071A15 100%)"
                : "linear-gradient(165deg, #16121A 0%, #09090D 100%)",
            position: "relative",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          }}
        >
          {/* Android Punch-hole Camera */}
          <div
            style={{
              position: "absolute",
              top: 16,
              width: 14,
              height: 14,
              borderRadius: "50%",
              backgroundColor: "#000000",
              border: "1.5px solid rgba(255,255,255,0.18)",
            }}
          />

          {mode === "damaged" ? (
            <>
              {/* Low Battery Warning Icon */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 14,
                  opacity: 0.85 + 0.15 * Math.sin(frame * 0.25),
                  transform: `scale(${1 + batteryFlash * 0.08})`,
                }}
              >
                <svg width="110" height="170" viewBox="0 0 110 170" fill="none">
                  <rect
                    x="37"
                    y="6"
                    width="36"
                    height="12"
                    rx="4"
                    fill="#EF4444"
                  />
                  <rect
                    x="15"
                    y="20"
                    width="80"
                    height="140"
                    rx="16"
                    stroke="#EF4444"
                    strokeWidth="6"
                    fill="rgba(239,68,68,0.08)"
                  />
                  {/* Low red charge bar */}
                  <rect
                    x="25"
                    y="128"
                    width="60"
                    height="22"
                    rx="6"
                    fill="#EF4444"
                  />
                  {/* Lightning bolt */}
                  <path
                    d="M61 52 L42 90 H56 L49 116 L68 78 H54 L61 52 Z"
                    fill="#EF4444"
                  />
                </svg>
                <div
                  style={{
                    fontFamily: BRAND.font,
                    fontSize: 30,
                    fontWeight: 900,
                    color: "#EF4444",
                    letterSpacing: "0.04em",
                  }}
                >
                  8% CRÍTICO
                </div>
              </div>

              {/* Spiderweb Glass Crack Overlay */}
              <svg
                width="316"
                height="596"
                viewBox="0 0 316 596"
                fill="none"
                style={{
                  position: "absolute",
                  inset: 0,
                  opacity: crackProgress,
                  pointerEvents: "none",
                }}
              >
                {/* Impact point upper-right */}
                <circle cx="220" cy="175" r="5" fill="rgba(255,255,255,0.75)" />
                <path
                  d="M220 175 L316 110 M220 175 L290 30 M220 175 L155 40 M220 175 L70 130 M220 175 L40 260 M220 175 L130 350 M220 175 L240 420 M220 175 L316 290"
                  stroke="rgba(255,255,255,0.68)"
                  strokeWidth="2.2"
                />
                {/* Concentric fracture rings */}
                <path
                  d="M190 155 L215 140 L245 150 L255 180 L238 210 L205 212 L185 188 Z"
                  stroke="rgba(255,255,255,0.5)"
                  strokeWidth="1.5"
                />
                <path
                  d="M155 130 L205 105 L270 120 L290 185 L265 255 L195 268 L140 220 Z"
                  stroke="rgba(255,255,255,0.35)"
                  strokeWidth="1.2"
                />
              </svg>
            </>
          ) : (
            <>
              {/* Restored 100% Display */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 18,
                }}
              >
                <div
                  style={{
                    width: 112,
                    height: 112,
                    borderRadius: "50%",
                    background:
                      "radial-gradient(circle, rgba(34,197,94,0.28) 0%, rgba(34,197,94,0.06) 70%)",
                    border: "3px solid #22C55E",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 0 36px rgba(34,197,94,0.45)",
                  }}
                >
                  <svg width="56" height="56" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M5 13l4 4L19 7"
                      stroke="#22C55E"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div
                  style={{
                    fontFamily: BRAND.font,
                    fontSize: 34,
                    fontWeight: 900,
                    color: BRAND.white,
                    textAlign: "center",
                    lineHeight: 1.1,
                  }}
                >
                  COMO NOVO
                </div>
                <div
                  style={{
                    fontFamily: BRAND.font,
                    fontSize: 20,
                    fontWeight: 700,
                    color: "#22C55E",
                    padding: "6px 18px",
                    borderRadius: 999,
                    background: "rgba(34,197,94,0.14)",
                    border: "1px solid rgba(34,197,94,0.4)",
                  }}
                >
                  100% RESTAURADO
                </div>
              </div>
              {/* Specular glass sheen */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background:
                    "linear-gradient(125deg, rgba(255,255,255,0.14) 0%, transparent 40%, transparent 100%)",
                  pointerEvents: "none",
                }}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// Dynamic Word-by-Word Captions synced to transcript_neural.json
const WordCaptions: React.FC = () => {
  const frame = useCurrentFrame();
  // Hide captions during Act 4 CTA so closing lockup stays ultra-clean
  if (frame < 18 || frame > 1390) return null;

  // Group words into chunks of 4 words
  const chunkSize = 4;
  const activeIdx = ALL_WORDS.findIndex(
    (w, i) =>
      frame >= w.startFrame &&
      (i === ALL_WORDS.length - 1 || frame < ALL_WORDS[i + 1].startFrame)
  );
  if (activeIdx === -1) return null;

  const chunkStart = Math.floor(activeIdx / chunkSize) * chunkSize;
  const chunk = ALL_WORDS.slice(chunkStart, chunkStart + chunkSize);

  return (
    <div
      style={{
        position: "absolute",
        bottom: 132,
        left: 56,
        right: 56,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "inline-flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "8px 12px",
          padding: "14px 26px",
          borderRadius: 20,
          background: "rgba(8, 8, 14, 0.82)",
          border: "1px solid rgba(192, 108, 255, 0.3)",
          boxShadow: "0 12px 32px rgba(0,0,0,0.65)",
        }}
      >
        {chunk.map((w, idx) => {
          const isCurrent = chunkStart + idx === activeIdx;
          return (
            <span
              key={`${chunkStart}-${idx}`}
              style={{
                fontFamily: BRAND.font,
                fontSize: 34,
                fontWeight: 900,
                color: isCurrent ? BRAND.purple : BRAND.white,
                transform: isCurrent ? "scale(1.06)" : "scale(1)",
                textShadow: isCurrent
                  ? "0 0 18px rgba(192,108,255,0.65)"
                  : "0 2px 6px rgba(0,0,0,0.8)",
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

// ACT 1: THE HOOK (0 -> 390)
const Act1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleEnter = spring({
    frame,
    fps,
    config: { damping: 20, stiffness: 150 },
  });
  const phoneEnter = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  // Crack appears sharply right when narrator says "quebrou" (f65)
  const crackProgress = interpolate(frame, [58, 72], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const impactShake =
    frame >= 62 && frame <= 78 ? Math.sin(frame * 2.2) * 8 : 0;

  // Battery warning pulse right on "bateria" (f102)
  const batteryFlash = interpolate(frame, [98, 114, 130], [0, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const fadeOut = interpolate(frame, [370, 390], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        opacity: fadeOut,
        padding: "74px 64px 220px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      {/* Top Category Pill */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          padding: "10px 22px",
          borderRadius: 999,
          background: "rgba(168, 85, 247, 0.16)",
          border: "1px solid rgba(192, 108, 255, 0.45)",
          transform: `translateY(${(1 - titleEnter) * -24}px)`,
          opacity: titleEnter,
        }}
      >
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            backgroundColor: BRAND.purple,
            boxShadow: `0 0 12px ${BRAND.purple}`,
          }}
        />
        <span
          style={{
            fontFamily: BRAND.font,
            fontSize: 20,
            fontWeight: 800,
            letterSpacing: "0.08em",
            color: BRAND.white,
          }}
        >
          ASSISTÊNCIA TÉCNICA ANDROID • BH E REGIÃO
        </span>
      </div>

      {/* Headline matching AstroGeek's signature white + purple split */}
      <div
        style={{
          textAlign: "center",
          transform: `translateY(${(1 - titleEnter) * 30}px)`,
          opacity: titleEnter,
        }}
      >
        <div
          style={{
            fontFamily: BRAND.font,
            fontSize: 78,
            fontWeight: 900,
            lineHeight: 1.03,
            letterSpacing: "-0.03em",
            color: BRAND.white,
          }}
        >
          Tela <span style={{ color: BRAND.purple }}>quebrada</span>
          <br />
          ou bateria <span style={{ color: BRAND.purple }}>viciada?</span>
        </div>
      </div>

      {/* Center 3D Android Phone */}
      <div
        style={{
          transform: `translateX(${impactShake}px) scale(${0.78 + phoneEnter * 0.22})`,
          opacity: phoneEnter,
        }}
      >
        <AndroidPhoneVisual
          mode="damaged"
          crackProgress={crackProgress}
          batteryFlash={batteryFlash}
          scale={0.94}
        />
      </div>
    </AbsoluteFill>
  );
};

// ACT 2: SERVICES (390 -> 895, local frame 0 -> 505)
const Act2Services: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerEnter = spring({
    frame,
    fps,
    config: { damping: 20, stiffness: 140 },
  });

  const services = [
    {
      title: "Troca de Tela",
      desc: "Display de alta qualidade com encaixe perfeito",
      delay: 24,
      icon: "📱",
    },
    {
      title: "Troca de Bateria",
      desc: "Recupere a carga e autonomia de fábrica",
      delay: 75,
      icon: "🔋",
    },
    {
      title: "Conector & Placa",
      desc: "Reparo técnico avançado e componentes",
      delay: 130,
      icon: "⚡",
    },
  ];

  const brands = ["SAMSUNG", "XIAOMI", "MOTOROLA", "LG", "ASUS"];
  const brandEnter = spring({
    frame: Math.max(0, frame - 210),
    fps,
    config: { damping: 20, stiffness: 130 },
  });

  const fadeOut = interpolate(frame, [485, 505], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        opacity: fadeOut,
        padding: "76px 60px 220px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {/* Header */}
      <div
        style={{
          textAlign: "center",
          opacity: headerEnter,
          transform: `translateY(${(1 - headerEnter) * 24}px)`,
        }}
      >
        <div
          style={{
            fontFamily: BRAND.font,
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: "0.14em",
            color: BRAND.purple,
            marginBottom: 10,
          }}
        >
          ESPECIALISTAS EM REPARO
        </div>
        <div
          style={{
            fontFamily: BRAND.font,
            fontSize: 66,
            fontWeight: 900,
            lineHeight: 1.05,
            letterSpacing: "-0.025em",
            color: BRAND.white,
          }}
        >
          Seu Android <span style={{ color: BRAND.purple }}>como novo</span>
        </div>
      </div>

      {/* Middle Split: Restored Phone + 3 Liquid Glass Service Cards */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 36,
        }}
      >
        {/* Left: Restored Android Phone */}
        <div style={{ flex: "0 0 310px", display: "flex", justifyContent: "center" }}>
          <AndroidPhoneVisual mode="restored" scale={0.84} />
        </div>

        {/* Right: 3 Staggered Liquid Glass Cards */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: 22,
          }}
        >
          {services.map((svc, idx) => {
            const p = spring({
              frame: Math.max(0, frame - svc.delay),
              fps,
              config: { damping: 20, stiffness: 140 },
            });
            return (
              <div
                key={idx}
                style={{
                  background: BRAND.glassBg,
                  border: `1.5px solid ${BRAND.glassBorder}`,
                  borderRadius: 24,
                  padding: "24px 26px",
                  boxShadow:
                    "0 16px 40px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.18)",
                  transform: `translateX(${(1 - p) * 60}px)`,
                  opacity: p,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    marginBottom: 8,
                  }}
                >
                  <span style={{ fontSize: 32 }}>{svc.icon}</span>
                  <span
                    style={{
                      fontFamily: BRAND.font,
                      fontSize: 32,
                      fontWeight: 900,
                      color: BRAND.white,
                    }}
                  >
                    {svc.title}
                  </span>
                </div>
                <div
                  style={{
                    fontFamily: BRAND.font,
                    fontSize: 21,
                    fontWeight: 500,
                    color: BRAND.textMuted,
                    lineHeight: 1.3,
                  }}
                >
                  {svc.desc}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Brand Compatibility Pills */}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          flexWrap: "wrap",
          gap: 14,
          opacity: brandEnter,
          transform: `translateY(${(1 - brandEnter) * 20}px)`,
        }}
      >
        {brands.map((b) => (
          <div
            key={b}
            style={{
              padding: "10px 22px",
              borderRadius: 999,
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.14)",
              fontFamily: BRAND.font,
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: "0.08em",
              color: BRAND.white,
            }}
          >
            {b}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ACT 3: THE UNBEATABLE OFFER (895 -> 1395, local frame 0 -> 500)
const Act3Offer: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const card1 = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140 },
  });
  // Second card pops right when narrator says "cobrimos qualquer orçamento válido" (~f180 local)
  const card2 = spring({
    frame: Math.max(0, frame - 165),
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  const fadeOut = interpolate(frame, [480, 500], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        opacity: fadeOut,
        padding: "96px 64px 230px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 38,
      }}
    >
      {/* Hero Purple Offer Card */}
      <div
        style={{
          width: "100%",
          borderRadius: 34,
          background:
            "linear-gradient(135deg, #7E22CE 0%, #A855F7 55%, #C06CFF 100%)",
          padding: "46px 42px",
          textAlign: "center",
          boxShadow:
            "0 28px 70px rgba(168,85,247,0.42), inset 0 2px 2px rgba(255,255,255,0.35)",
          transform: `scale(${0.84 + card1 * 0.16})`,
          opacity: card1,
        }}
      >
        <div
          style={{
            display: "inline-block",
            padding: "8px 20px",
            borderRadius: 999,
            background: "rgba(5, 5, 8, 0.32)",
            fontFamily: BRAND.font,
            fontSize: 20,
            fontWeight: 800,
            letterSpacing: "0.1em",
            color: BRAND.white,
            marginBottom: 18,
          }}
        >
          ⚡ ECONOMIA GARANTIDA
        </div>
        <div
          style={{
            fontFamily: BRAND.font,
            fontSize: 72,
            fontWeight: 900,
            lineHeight: 1.02,
            letterSpacing: "-0.03em",
            color: BRAND.white,
            textShadow: "0 4px 20px rgba(0,0,0,0.3)",
          }}
        >
          MELHOR PREÇO
          <br />
          DA REGIÃO
        </div>
      </div>

      {/* Price Match Guarantee Card */}
      <div
        style={{
          width: "100%",
          borderRadius: 30,
          background: BRAND.glassBg,
          border: `2px solid ${BRAND.purple}`,
          padding: "40px 38px",
          textAlign: "center",
          boxShadow:
            "0 24px 60px rgba(0,0,0,0.75), 0 0 40px rgba(192,108,255,0.22)",
          transform: `translateY(${(1 - card2) * 50}px) scale(${0.92 + card2 * 0.08})`,
          opacity: card2,
        }}
      >
        <div
          style={{
            fontFamily: BRAND.font,
            fontSize: 48,
            fontWeight: 900,
            lineHeight: 1.12,
            color: BRAND.white,
          }}
        >
          COBRIMOS QUALQUER
          <br />
          <span style={{ color: BRAND.purple }}>ORÇAMENTO VÁLIDO!</span>
        </div>
        <div
          style={{
            fontFamily: BRAND.font,
            fontSize: 22,
            fontWeight: 600,
            color: BRAND.textMuted,
            marginTop: 18,
          }}
        >
          *Consulte informações e condições pelo WhatsApp
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ACT 4: CTA CLOSING LOCKUP (1395 -> 1817, local frame 0 -> 422)
const Act4Cta: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 130 },
  });
  const btnScale = 1 + 0.03 * Math.sin(frame * 0.14);

  return (
    <AbsoluteFill
      style={{
        padding: "110px 64px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 44,
        opacity: enter,
        transform: `scale(${0.92 + enter * 0.08})`,
      }}
    >
      <AstroGeekLogo scale={1.55} />

      <div
        style={{
          textAlign: "center",
          marginTop: 14,
        }}
      >
        <div
          style={{
            fontFamily: BRAND.font,
            fontSize: 64,
            fontWeight: 900,
            lineHeight: 1.08,
            letterSpacing: "-0.025em",
            color: BRAND.white,
          }}
        >
          Peça seu <span style={{ color: BRAND.purple }}>orçamento</span>
          <br />
          rápido agora!
        </div>
      </div>

      {/* Signature WhatsApp Pill */}
      <WhatsAppPill scale={1.32} pulse />

      {/* Action Button */}
      <div
        style={{
          padding: "22px 48px",
          borderRadius: 999,
          background:
            "linear-gradient(135deg, #9333EA 0%, #C06CFF 100%)",
          boxShadow: "0 18px 46px rgba(168,85,247,0.5)",
          transform: `scale(${btnScale})`,
          fontFamily: BRAND.font,
          fontSize: 30,
          fontWeight: 900,
          letterSpacing: "0.04em",
          color: BRAND.white,
        }}
      >
        CLIQUE E CHAME NO WHATSAPP →
      </div>

      <div
        style={{
          fontFamily: BRAND.font,
          fontSize: 22,
          fontWeight: 600,
          color: BRAND.textMuted,
          letterSpacing: "0.04em",
        }}
      >
        @astrogeekbh • Telas, Baterias e Componentes
      </div>
    </AbsoluteFill>
  );
};

// Persistent subtle AstroGeek footer in Acts 1-3
const PersistentBrandFooter: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame >= 1385) return null;
  const opacity = interpolate(frame, [0, 20, 1365, 1385], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        bottom: 34,
        left: 56,
        right: 56,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        opacity,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <AstroGeekLogo scale={0.55} />
      </div>
      <WhatsAppPill scale={0.86} />
    </div>
  );
};

export const AstroGeekAndroidAd: React.FC = () => {
  const frame = useCurrentFrame();
  const bgmVolume = interpolate(
    frame,
    [0, 30, ASTROGEEK_ANDROID_AD_FRAMES - 60, ASTROGEEK_ANDROID_AD_FRAMES],
    [0, 0.075, 0.075, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.ease }
  );

  return (
    <AbsoluteFill style={{ backgroundColor: BRAND.bg }}>
      <AstroStudioBackdrop />

      {/* Mastered Neural Voiceover */}
      <Audio
        src={staticFile("projects/astrogeek_android_ad/voice_neural.mp3")}
        volume={1.0}
      />

      {/* Ambient Tech BGM */}
      <Audio
        src={staticFile("projects/phonecenter_10cenas/keynote_bgm.wav")}
        volume={bgmVolume}
      />

      {/* Organic Analog SFX synced to exact trigger words */}
      <Sequence from={62} durationInFrames={45}>
        <Audio src={staticFile("sfx_analog/paper_slap.wav")} volume={0.22} />
      </Sequence>
      <Sequence from={102} durationInFrames={45}>
        <Audio src={staticFile("sfx_analog/sub_pulse.wav")} volume={0.2} />
      </Sequence>
      <Sequence from={390} durationInFrames={45}>
        <Audio src={staticFile("sfx_analog/velvet_air.wav")} volume={0.2} />
      </Sequence>
      <Sequence from={465} durationInFrames={40}>
        <Audio src={staticFile("sfx_analog/shutter_click.wav")} volume={0.18} />
      </Sequence>
      <Sequence from={895} durationInFrames={50}>
        <Audio src={staticFile("sfx_analog/sub_pulse.wav")} volume={0.24} />
      </Sequence>
      <Sequence from={1060} durationInFrames={60}>
        <Audio src={staticFile("sfx_analog/retro_chime.wav")} volume={0.22} />
      </Sequence>
      <Sequence from={1395} durationInFrames={60}>
        <Audio src={staticFile("sfx_analog/kalimba_warm.wav")} volume={0.22} />
      </Sequence>

      {/* 4 Visual Acts */}
      <Sequence from={0} durationInFrames={390}>
        <Act1Hook />
      </Sequence>
      <Sequence from={390} durationInFrames={505}>
        <Act2Services />
      </Sequence>
      <Sequence from={895} durationInFrames={500}>
        <Act3Offer />
      </Sequence>
      <Sequence from={1395} durationInFrames={ASTROGEEK_ANDROID_AD_FRAMES - 1395}>
        <Act4Cta />
      </Sequence>

      {/* Word-level synced captions & persistent brand footer */}
      <WordCaptions />
      <PersistentBrandFooter />
    </AbsoluteFill>
  );
};
