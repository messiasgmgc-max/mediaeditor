import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONTS, SPRING_BOUNCY, SPRING_SNAPPY, StudioTheme } from "../theme";

interface HighlightSpanProps {
  children: React.ReactNode;
  theme: StudioTheme;
  delay?: number;
  color?: string;
  textColor?: string;
}

/**
 * Animated highlighter sweep behind key words (Vox / Fey / Goularte signature).
 */
export const HighlightSpan: React.FC<HighlightSpanProps> = ({
  children,
  theme,
  delay = 10,
  color,
  textColor,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const sweep = spring({
    frame: frame - delay,
    fps,
    config: { damping: 18, stiffness: 170, mass: 0.8 },
  });

  const bg = color ?? theme.highlight;
  const fg = textColor ?? theme.highlightText;

  return (
    <span
      style={{
        position: "relative",
        display: "inline-block",
        padding: "2px 14px",
        margin: "0 4px",
        zIndex: 1,
        color: sweep > 0.35 ? fg : theme.text,
      }}
    >
      <span
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: bg,
          borderRadius: 10,
          transformOrigin: "left center",
          transform: `scaleX(${Math.max(0, Math.min(1, sweep))}) rotate(-1deg)`,
          zIndex: -1,
          boxShadow: `0 6px 24px ${bg}55`,
        }}
      />
      {children}
    </span>
  );
};

interface KineticHeadlineProps {
  lines: Array<{
    text: string;
    highlight?: boolean;
    accentColor?: string;
  }>;
  theme: StudioTheme;
  badge?: string;
  subtitle?: string;
  fontSize?: number;
  align?: "center" | "left";
}

export const KineticHeadline: React.FC<KineticHeadlineProps> = ({
  lines,
  theme,
  badge,
  subtitle,
  fontSize = 84,
  align = "center",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const badgeAnim = spring({ frame, fps, config: SPRING_SNAPPY });
  const subDelay = 12 + lines.length * 7;
  const subAnim = spring({ frame: frame - subDelay, fps, config: SPRING_SNAPPY });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: align === "center" ? "center" : "flex-start",
        textAlign: align,
        gap: 20,
        maxWidth: "88%",
      }}
    >
      {badge && (
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            padding: "10px 22px",
            borderRadius: 999,
            backgroundColor: `${theme.accent}22`,
            border: `2px solid ${theme.accent}`,
            color: theme.isLight ? theme.accent : "#FFFFFF",
            fontFamily: FONTS.mono,
            fontWeight: 700,
            fontSize: Math.round(fontSize * 0.28),
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            opacity: badgeAnim,
            transform: `translateY(${interpolate(badgeAnim, [0, 1], [24, 0])}px) scale(${interpolate(badgeAnim, [0, 1], [0.85, 1])})`,
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: "50%",
              backgroundColor: theme.accent,
              boxShadow: `0 0 12px ${theme.accent}`,
            }}
          />
          {badge}
        </div>
      )}

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: align === "center" ? "center" : "flex-start",
          gap: 10,
        }}
      >
        {lines.map((line, i) => {
          const delay = 5 + i * 7;
          const anim = spring({
            frame: frame - delay,
            fps,
            config: SPRING_BOUNCY,
          });
          const y = interpolate(anim, [0, 1], [48, 0]);
          const scale = interpolate(anim, [0, 1], [0.9, 1]);

          return (
            <div
              key={i}
              style={{
                fontFamily: FONTS.display,
                fontWeight: 700,
                fontSize,
                lineHeight: 1.08,
                letterSpacing: "-0.03em",
                color: theme.text,
                opacity: anim,
                transform: `translateY(${y}px) scale(${scale})`,
              }}
            >
              {line.highlight ? (
                <HighlightSpan
                  theme={theme}
                  delay={delay + 8}
                  color={line.accentColor}
                >
                  {line.text}
                </HighlightSpan>
              ) : (
                line.text
              )}
            </div>
          );
        })}
      </div>

      {subtitle && (
        <div
          style={{
            fontFamily: FONTS.sans,
            fontWeight: 600,
            fontSize: Math.round(fontSize * 0.36),
            color: theme.textMuted,
            maxWidth: 920,
            lineHeight: 1.4,
            opacity: subAnim,
            transform: `translateY(${interpolate(subAnim, [0, 1], [22, 0])}px)`,
          }}
        >
          {subtitle}
        </div>
      )}
    </div>
  );
};
