import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONTS, SPRING_BOUNCY, StudioTheme } from "../theme";
import { HighlightSpan } from "./KineticText";

interface FloatingCardProps {
  theme: StudioTheme;
  delay?: number;
  tiltDeg?: number;
  maxWidth?: number;
  glowColor?: string;
  children: React.ReactNode;
}

export const FloatingCard: React.FC<FloatingCardProps> = ({
  theme,
  delay = 0,
  tiltDeg = -1.5,
  maxWidth = 980,
  glowColor,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame: frame - delay,
    fps,
    config: SPRING_BOUNCY,
  });

  const floatY = Math.sin((frame - delay) / 22) * 5;
  const scale = interpolate(enter, [0, 1], [0.84, 1]);
  const translateY = interpolate(enter, [0, 1], [80, 0]) + floatY;
  const rot = interpolate(enter, [0, 1], [tiltDeg * 3.5, tiltDeg]);

  const glow = glowColor ?? theme.accent;

  return (
    <div
      style={{
        width: "100%",
        maxWidth,
        backgroundColor: theme.cardBg,
        border: `2px solid ${theme.cardBorder}`,
        borderRadius: 28,
        padding: "36px 42px",
        boxShadow: theme.isLight
          ? `0 24px 60px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.06)`
          : `0 28px 70px rgba(0,0,0,0.55), 0 0 40px ${glow}26`,
        backdropFilter: "blur(16px)",
        opacity: enter,
        transform: `perspective(1200px) translateY(${translateY}px) scale(${scale}) rotate(${rot}deg)`,
      }}
    >
      {children}
    </div>
  );
};

interface NewsHeadlineCardProps {
  theme: StudioTheme;
  source: string;
  date: string;
  headlineBefore: string;
  headlineHighlight: string;
  headlineAfter?: string;
  snippet?: string;
  delay?: number;
  highlightDelay?: number;
  compact?: boolean;
}

/**
 * Simulated investigative / news article card with animated yellow highlighter sweep.
 */
export const NewsHeadlineCard: React.FC<NewsHeadlineCardProps> = ({
  theme,
  source,
  date,
  headlineBefore,
  headlineHighlight,
  headlineAfter = "",
  snippet,
  delay = 0,
  highlightDelay = 18,
  compact = false,
}) => {
  return (
    <FloatingCard
      theme={theme}
      delay={delay}
      tiltDeg={-1.2}
      maxWidth={compact ? 880 : 1080}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 22,
          paddingBottom: 16,
          borderBottom: `1px solid ${theme.cardBorder}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 14,
              height: 14,
              borderRadius: "50%",
              backgroundColor: theme.danger,
              boxShadow: `0 0 14px ${theme.danger}`,
            }}
          />
          <span
            style={{
              fontFamily: FONTS.mono,
              fontWeight: 700,
              fontSize: compact ? 22 : 24,
              color: theme.accent,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
            }}
          >
            {source}
          </span>
        </div>
        <span
          style={{
            fontFamily: FONTS.mono,
            fontSize: compact ? 18 : 20,
            color: theme.textMuted,
          }}
        >
          {date}
        </span>
      </div>

      <div
        style={{
          fontFamily: FONTS.display,
          fontWeight: 700,
          fontSize: compact ? 44 : 52,
          lineHeight: 1.24,
          color: theme.text,
          letterSpacing: "-0.02em",
        }}
      >
        {headlineBefore}{" "}
        <HighlightSpan theme={theme} delay={delay + highlightDelay}>
          {headlineHighlight}
        </HighlightSpan>{" "}
        {headlineAfter}
      </div>

      {snippet && (
        <div
          style={{
            marginTop: 22,
            fontFamily: FONTS.sans,
            fontSize: compact ? 24 : 26,
            lineHeight: 1.5,
            color: theme.textMuted,
          }}
        >
          {snippet}
        </div>
      )}
    </FloatingCard>
  );
};

interface SocialPostCardProps {
  theme: StudioTheme;
  author: string;
  handle: string;
  avatarInitials: string;
  avatarColor?: string;
  body: string;
  highlightPhrase?: string;
  likes?: string;
  views?: string;
  delay?: number;
  highlightDelay?: number;
  compact?: boolean;
}

/**
 * Animated Tweet / X / Social comment card (classic commentary video asset).
 */
export const SocialPostCard: React.FC<SocialPostCardProps> = ({
  theme,
  author,
  handle,
  avatarInitials,
  avatarColor = "#8B5CF6",
  body,
  highlightPhrase,
  likes = "48,2 mil",
  views = "1,9 mi",
  delay = 0,
  highlightDelay = 16,
  compact = false,
}) => {
  const renderBody = () => {
    if (!highlightPhrase || !body.includes(highlightPhrase)) {
      return body;
    }
    const [before, after] = body.split(highlightPhrase);
    return (
      <>
        {before}
        <HighlightSpan theme={theme} delay={delay + highlightDelay}>
          {highlightPhrase}
        </HighlightSpan>
        {after}
      </>
    );
  };

  return (
    <FloatingCard
      theme={theme}
      delay={delay}
      tiltDeg={1.4}
      maxWidth={compact ? 880 : 980}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 24 }}>
        <div
          style={{
            width: 68,
            height: 68,
            borderRadius: "50%",
            backgroundColor: avatarColor,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: FONTS.display,
            fontWeight: 700,
            fontSize: 28,
            color: "#FFFFFF",
            boxShadow: `0 8px 24px ${avatarColor}66`,
          }}
        >
          {avatarInitials}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                fontFamily: FONTS.sans,
                fontWeight: 800,
                fontSize: 30,
                color: theme.text,
              }}
            >
              {author}
            </span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 26,
                height: 26,
                borderRadius: "50%",
                backgroundColor: "#38BDF8",
                color: "#090B12",
                fontWeight: 900,
                fontSize: 16,
              }}
            >
              ✓
            </span>
          </div>
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 22,
              color: theme.textMuted,
            }}
          >
            {handle}
          </span>
        </div>
      </div>

      <div
        style={{
          fontFamily: FONTS.sans,
          fontWeight: 600,
          fontSize: compact ? 34 : 38,
          lineHeight: 1.38,
          color: theme.text,
        }}
      >
        {renderBody()}
      </div>

      <div
        style={{
          display: "flex",
          gap: 36,
          marginTop: 28,
          paddingTop: 18,
          borderTop: `1px solid ${theme.cardBorder}`,
          fontFamily: FONTS.mono,
          fontSize: 22,
          color: theme.textMuted,
        }}
      >
        <span>♥ {likes}</span>
        <span>👁 {views} views</span>
      </div>
    </FloatingCard>
  );
};
