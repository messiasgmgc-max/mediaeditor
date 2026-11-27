import React from "react";
import {
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FONTS, SPRING_BOUNCY, SPRING_SNAPPY } from "../theme";

/**
 * STYLE 1: Brutalist Editorial Paper-Cutout Sticker with Scotch Tape.
 * Slaps right onto real video footage like a physical magazine cutout!
 */
export const PaperSticker: React.FC<{
  title: string;
  subtitle?: string;
  tag?: string;
  bg?: string;
  accent?: string;
  rotateDeg?: number;
  delay?: number;
  top?: number;
  left?: number;
  right?: number;
  bottom?: number;
  maxWidth?: number;
}> = ({
  title,
  subtitle,
  tag,
  bg = "#FFF8E7",
  accent = "#FF3B30",
  rotateDeg = -3,
  delay = 0,
  top,
  left,
  right,
  bottom,
  maxWidth = 760,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const slap = spring({
    frame: frame - delay,
    fps,
    config: { damping: 11, stiffness: 240, mass: 0.7 },
  });
  const wobble = Math.sin((frame - delay) / 18) * 0.9;

  return (
    <div
      style={{
        position: "absolute",
        top,
        left,
        right,
        bottom,
        maxWidth,
        zIndex: 30,
        opacity: slap,
        transform: `scale(${interpolate(slap, [0, 1], [1.45, 1])}) rotate(${rotateDeg + wobble}deg)`,
        transformOrigin: "center center",
      }}
    >
      {/* Translucent scotch tape piece on top */}
      <div
        style={{
          position: "absolute",
          top: -18,
          left: "50%",
          width: 150,
          height: 36,
          marginLeft: -75,
          backgroundColor: "rgba(255, 255, 255, 0.52)",
          border: "1px solid rgba(255,255,255,0.65)",
          transform: "rotate(2.5deg)",
          boxShadow: "0 2px 6px rgba(0,0,0,0.18)",
          zIndex: 2,
        }}
      />

      <div
        style={{
          backgroundColor: bg,
          border: "5px solid #121212",
          borderRadius: 14,
          padding: "24px 30px",
          boxShadow: "12px 12px 0px #121212",
          color: "#121212",
        }}
      >
        {tag && (
          <div
            style={{
              display: "inline-block",
              padding: "5px 14px",
              marginBottom: 10,
              backgroundColor: accent,
              color: "#FFFFFF",
              fontFamily: FONTS.mono,
              fontWeight: 700,
              fontSize: 20,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              borderRadius: 6,
            }}
          >
            {tag}
          </div>
        )}
        <div
          style={{
            fontFamily: FONTS.display,
            fontWeight: 700,
            fontSize: 44,
            lineHeight: 1.12,
            letterSpacing: "-0.02em",
            color: "#121212",
          }}
        >
          {title}
        </div>
        {subtitle && (
          <div
            style={{
              marginTop: 8,
              fontFamily: FONTS.sans,
              fontWeight: 700,
              fontSize: 24,
              color: "#44403C",
              lineHeight: 1.3,
            }}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * STYLE 2: Hand-Drawn SVG Marker Circle + Curved Arrow + Marker Label over real footage!
 */
export const HandDrawnArrowCallout: React.FC<{
  label: string;
  color?: string;
  x: number;
  y: number;
  arrowDirection?: "down-left" | "down-right" | "up-left" | "up-right";
  delay?: number;
}> = ({
  label,
  color = "#FFE600",
  x,
  y,
  arrowDirection = "down-right",
  delay = 4,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const draw = interpolate(frame - delay, [0, 22], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const labelPop = spring({
    frame: frame - (delay + 4),
    fps,
    config: SPRING_BOUNCY,
  });

  const paths: Record<string, { d: string; head: string }> = {
    "down-right": {
      d: "M 20 20 Q 120 15 155 115",
      head: "M 132 102 L 158 122 L 166 90",
    },
    "down-left": {
      d: "M 180 20 Q 80 15 45 115",
      head: "M 68 102 L 42 122 L 34 90",
    },
    "up-right": {
      d: "M 20 120 Q 110 125 155 25",
      head: "M 132 38 L 158 18 L 166 50",
    },
    "up-left": {
      d: "M 180 120 Q 90 125 45 25",
      head: "M 68 38 L 42 18 L 34 50",
    },
  };

  const p = paths[arrowDirection];
  const dashLen = 280;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        zIndex: 32,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "inline-block",
          padding: "10px 22px",
          borderRadius: 12,
          backgroundColor: color,
          color: "#090B12",
          border: "4px solid #090B12",
          boxShadow: "6px 6px 0 #090B12",
          fontFamily: FONTS.display,
          fontWeight: 700,
          fontSize: 32,
          transform: `scale(${labelPop}) rotate(-2deg)`,
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </div>

      <svg
        width="200"
        height="140"
        viewBox="0 0 200 140"
        style={{
          display: "block",
          marginTop: -6,
          filter: "drop-shadow(0 5px 8px rgba(0,0,0,0.65))",
        }}
      >
        <path
          d={p.d}
          fill="none"
          stroke={color}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={dashLen}
          strokeDashoffset={dashLen * (1 - draw)}
        />
        {draw > 0.72 && (
          <path
            d={p.head}
            fill="none"
            stroke={color}
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </div>
  );
};

/**
 * Animated hand-drawn marker circle highlighting an area directly on the user's real screen.
 */
export const HandDrawnCircle: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
  delay?: number;
}> = ({ x, y, width, height, color = "#FF3B30", delay = 6 }) => {
  const frame = useCurrentFrame();
  const draw = interpolate(frame - delay, [0, 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const perimeter = 2 * Math.PI * Math.sqrt(((width / 2) ** 2 + (height / 2) ** 2) / 2) + 80;

  return (
    <svg
      width={width + 24}
      height={height + 24}
      viewBox={`0 0 ${width + 24} ${height + 24}`}
      style={{
        position: "absolute",
        left: x - 12,
        top: y - 12,
        zIndex: 28,
        pointerEvents: "none",
        filter: `drop-shadow(0 0 14px ${color}99)`,
      }}
    >
      <ellipse
        cx={(width + 24) / 2}
        cy={(height + 24) / 2}
        rx={width / 2}
        ry={height / 2}
        fill="none"
        stroke={color}
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={perimeter}
        strokeDashoffset={perimeter * (1 - draw)}
        transform={`rotate(-3 ${(width + 24) / 2} ${(height + 24) / 2})`}
      />
    </svg>
  );
};

/**
 * STYLE 3: True 3D Flip Brand Emblem (different vivid palettes per app: Solar Orange Apollo, Mint Artemis).
 */
export const FlipBrandCard3D: React.FC<{
  icon: string;
  name: string;
  subtitle: string;
  chips: string[];
  gradientFrom: string;
  gradientTo: string;
  textColor?: string;
  delay?: number;
  top?: number;
}> = ({
  icon,
  name,
  subtitle,
  chips,
  gradientFrom,
  gradientTo,
  textColor = "#090B12",
  delay = 0,
  top = 185,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame: frame - delay,
    fps,
    config: { damping: 13, stiffness: 180, mass: 0.9 },
  });
  const rotY = interpolate(enter, [0, 1], [-85, 0]) + Math.sin(frame / 24) * 5;
  const rotX = Math.cos(frame / 30) * 3;
  const scale = interpolate(enter, [0, 1], [0.72, 1]);

  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 70,
        right: 70,
        display: "flex",
        justifyContent: "center",
        perspective: 1400,
        zIndex: 32,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 880,
          borderRadius: 32,
          padding: "30px 36px",
          background: `linear-gradient(135deg, ${gradientFrom}, ${gradientTo})`,
          border: "4px solid rgba(255,255,255,0.45)",
          boxShadow: `0 28px 65px rgba(0,0,0,0.55), 0 0 50px ${gradientFrom}66`,
          opacity: enter,
          transform: `rotateY(${rotY}deg) rotateX(${rotX}deg) scale(${scale})`,
          transformStyle: "preserve-3d",
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <div
            style={{
              width: 92,
              height: 92,
              borderRadius: 24,
              backgroundColor: "rgba(9,11,18,0.88)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 52,
              boxShadow: "0 12px 24px rgba(0,0,0,0.35)",
            }}
          >
            {icon}
          </div>
          <div>
            <div
              style={{
                fontFamily: FONTS.display,
                fontWeight: 700,
                fontSize: 64,
                lineHeight: 1,
                color: textColor,
                letterSpacing: "-0.03em",
              }}
            >
              {name}
            </div>
            <div
              style={{
                marginTop: 6,
                fontFamily: FONTS.mono,
                fontWeight: 700,
                fontSize: 22,
                color: textColor,
                opacity: 0.85,
              }}
            >
              {subtitle}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {chips.map((c, idx) => {
            const cAnim = spring({
              frame: frame - (delay + 12 + idx * 7),
              fps,
              config: SPRING_SNAPPY,
            });
            return (
              <span
                key={c}
                style={{
                  padding: "10px 18px",
                  borderRadius: 12,
                  backgroundColor: "rgba(9,11,18,0.86)",
                  color: "#FFFFFF",
                  fontFamily: FONTS.sans,
                  fontWeight: 800,
                  fontSize: 24,
                  opacity: cAnim,
                  transform: `translateY(${interpolate(cAnim, [0, 1], [16, 0])}px)`,
                }}
              >
                {c}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/**
 * STYLE 4: Authentic Retro Windows 95 Comedy Dialog Popup + Slamming Rubber Stamp!
 * Floats directly over the creator's real footage for comedic contrast.
 */
export const Win95ComedyPopup: React.FC<{
  titleBar: string;
  message: string;
  stampText: string;
  stampSub: string;
  stampAtFrame?: number;
}> = ({
  titleBar,
  message,
  stampText,
  stampSub,
  stampAtFrame = 135,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: SPRING_BOUNCY });
  const blocks = Math.min(18, Math.max(1, Math.floor(interpolate(frame, [10, 120], [1, 18], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  }))));
  const stamp = frame >= stampAtFrame
    ? spring({ frame: frame - stampAtFrame, fps, config: SPRING_BOUNCY })
    : 0;

  return (
    <div
      style={{
        position: "absolute",
        top: 320,
        left: 76,
        right: 76,
        zIndex: 35,
        opacity: enter,
        transform: `scale(${interpolate(enter, [0, 1], [0.75, 1])}) rotate(-1.5deg)`,
      }}
    >
      {/* Classic Win95 Grey Window */}
      <div
        style={{
          backgroundColor: "#C0C0C0",
          borderTop: "5px solid #FFFFFF",
          borderLeft: "5px solid #FFFFFF",
          borderRight: "5px solid #404040",
          borderBottom: "5px solid #404040",
          boxShadow: "14px 18px 40px rgba(0,0,0,0.65)",
          padding: 6,
        }}
      >
        {/* Classic Navy Title Bar */}
        <div
          style={{
            background: "linear-gradient(90deg, #000080, #1084D0)",
            padding: "12px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span
            style={{
              fontFamily: FONTS.mono,
              fontWeight: 700,
              fontSize: 24,
              color: "#FFFFFF",
            }}
          >
            ⚠️ {titleBar}
          </span>
          <div style={{ display: "flex", gap: 6 }}>
            {["_", "□", "✕"].map((btn) => (
              <span
                key={btn}
                style={{
                  width: 32,
                  height: 30,
                  backgroundColor: "#C0C0C0",
                  borderTop: "3px solid #FFF",
                  borderLeft: "3px solid #FFF",
                  borderRight: "3px solid #404040",
                  borderBottom: "3px solid #404040",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 900,
                  fontSize: 18,
                  color: "#000",
                }}
              >
                {btn}
              </span>
            ))}
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: "28px 26px 30px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 22,
              marginBottom: 24,
            }}
          >
            <span style={{ fontSize: 64 }}>📡</span>
            <div
              style={{
                fontFamily: FONTS.mono,
                fontWeight: 700,
                fontSize: 28,
                color: "#000000",
                lineHeight: 1.35,
              }}
            >
              {message}
            </div>
          </div>

          {/* Chunky Win95 segmented blue progress bar */}
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderTop: "4px solid #404040",
              borderLeft: "4px solid #404040",
              borderRight: "4px solid #FFFFFF",
              borderBottom: "4px solid #FFFFFF",
              padding: 6,
              display: "flex",
              gap: 6,
              height: 46,
            }}
          >
            {Array.from({ length: blocks }).map((_, idx) => (
              <div
                key={idx}
                style={{
                  width: 36,
                  height: "100%",
                  backgroundColor: "#000080",
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Vibrant Lime Brutalist Stamp Slamming Over Win95 Dialog */}
      {stamp > 0.01 && (
        <div
          style={{
            position: "absolute",
            inset: -10,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              backgroundColor: "#A3E635",
              color: "#090B12",
              border: "6px solid #090B12",
              boxShadow: "12px 12px 0 #090B12",
              borderRadius: 18,
              padding: "22px 36px",
              textAlign: "center",
              opacity: stamp,
              transform: `scale(${interpolate(stamp, [0, 1], [1.9, 1])}) rotate(-7deg)`,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.display,
                fontWeight: 700,
                fontSize: 48,
                lineHeight: 1.05,
              }}
            >
              {stampText}
            </div>
            <div
              style={{
                marginTop: 6,
                fontFamily: FONTS.mono,
                fontWeight: 700,
                fontSize: 24,
              }}
            >
              {stampSub}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * STYLE 5: Blueprint Architectural Panel (Cobalt Blue #0B3D91 with white drafting grid).
 * Slides in cleanly as a vibrant contrast split-screen while real video stays visible above!
 */
export const BlueprintDock: React.FC<{
  title: string;
  children: React.ReactNode;
  delay?: number;
  bgColor?: string;
  gridColor?: string;
}> = ({
  title,
  children,
  delay = 0,
  bgColor = "#0B3D91",
  gridColor = "rgba(255,255,255,0.14)",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const slideUp = spring({
    frame: frame - delay,
    fps,
    config: { damping: 16, stiffness: 190, mass: 0.85 },
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: 820,
        backgroundColor: bgColor,
        backgroundImage: `linear-gradient(to right, ${gridColor} 1px, transparent 1px), linear-gradient(to bottom, ${gridColor} 1px, transparent 1px)`,
        backgroundSize: "40px 40px",
        borderTop: "6px solid #FFE600",
        boxShadow: "0 -24px 60px rgba(0,0,0,0.65)",
        padding: "32px 54px 360px",
        zIndex: 25,
        transform: `translateY(${interpolate(slideUp, [0, 1], [860, 0])}px)`,
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 12,
          padding: "6px 16px",
          borderRadius: 8,
          backgroundColor: "#FFE600",
          color: "#090B12",
          fontFamily: FONTS.mono,
          fontWeight: 700,
          fontSize: 22,
          letterSpacing: "0.06em",
          marginBottom: 20,
        }}
      >
        📐 {title}
      </div>
      {children}
    </div>
  );
};

/**
 * STYLE 6: Comic / Manga Plot-Twist Slash Overlay right over live footage!
 */
export const ComicPlotTwistOverlay: React.FC<{
  bannerText: string;
  delay?: number;
}> = ({ bannerText, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const xAnim = spring({ frame: frame - delay, fps, config: SPRING_SNAPPY });
  const banner = spring({ frame: frame - (delay + 10), fps, config: SPRING_BOUNCY });

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 34,
        pointerEvents: "none",
      }}
    >
      {/* Dramatic crimson duotone tint over real monitor */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "rgba(185, 28, 28, 0.35)",
          mixBlendMode: "multiply",
          opacity: xAnim,
        }}
      />

      {/* Giant animated red hand-drawn X over his real monitor */}
      <svg
        viewBox="0 0 1080 1200"
        style={{
          position: "absolute",
          top: 180,
          left: 0,
          width: 1080,
          height: 1100,
          filter: "drop-shadow(0 12px 24px rgba(0,0,0,0.75))",
        }}
      >
        <line
          x1="190"
          y1="260"
          x2={190 + 700 * Math.min(1, xAnim * 1.35)}
          y2={260 + 540 * Math.min(1, xAnim * 1.35)}
          stroke="#FF2E63"
          strokeWidth="44"
          strokeLinecap="round"
        />
        <line
          x1="890"
          y1="260"
          x2={890 - 700 * Math.max(0, Math.min(1, (xAnim - 0.18) * 1.4))}
          y2={260 + 540 * Math.max(0, Math.min(1, (xAnim - 0.18) * 1.4))}
          stroke="#FF2E63"
          strokeWidth="44"
          strokeLinecap="round"
        />
      </svg>

      {/* Bold comic burst banner */}
      <div
        style={{
          position: "absolute",
          top: 960,
          left: 60,
          right: 60,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            backgroundColor: "#FFE600",
            color: "#090B12",
            border: "6px solid #090B12",
            boxShadow: "12px 12px 0 #FF2E63",
            borderRadius: 18,
            padding: "20px 36px",
            fontFamily: FONTS.display,
            fontWeight: 700,
            fontSize: 48,
            textAlign: "center",
            opacity: banner,
            transform: `scale(${interpolate(banner, [0, 1], [0.55, 1])}) rotate(-3deg)`,
          }}
        >
          {bannerText}
        </div>
      </div>
    </div>
  );
};

/**
 * STYLE 7: Sleek Floating Glass Chip (distinct coral/violet/emerald pills over live footage).
 */
export const FloatingHudPill: React.FC<{
  icon: string;
  text: string;
  accentColor: string;
  top?: number;
  left?: number;
  right?: number;
  delay?: number;
}> = ({ icon, text, accentColor, top, left, right, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - delay, fps, config: SPRING_BOUNCY });
  const floatY = Math.sin((frame - delay) / 18) * 5;

  return (
    <div
      style={{
        position: "absolute",
        top,
        left,
        right,
        zIndex: 31,
        display: "inline-flex",
        alignItems: "center",
        gap: 14,
        padding: "16px 26px",
        borderRadius: 20,
        backgroundColor: "rgba(10, 14, 24, 0.82)",
        backdropFilter: "blur(14px)",
        border: `3px solid ${accentColor}`,
        boxShadow: `0 16px 40px rgba(0,0,0,0.55), 0 0 26px ${accentColor}44`,
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [40, 0]) + floatY}px) scale(${interpolate(enter, [0, 1], [0.85, 1])})`,
      }}
    >
      <span style={{ fontSize: 34 }}>{icon}</span>
      <span
        style={{
          fontFamily: FONTS.display,
          fontWeight: 700,
          fontSize: 30,
          color: "#FFFFFF",
          whiteSpace: "nowrap",
        }}
      >
        {text}
      </span>
    </div>
  );
};
