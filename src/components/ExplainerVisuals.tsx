import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONTS, SPRING_BOUNCY, SPRING_SNAPPY, StudioTheme } from "../theme";

interface BigStatCounterProps {
  theme: StudioTheme;
  from?: number;
  to: number;
  prefix?: string;
  suffix?: string;
  label: string;
  sublabel?: string;
  durationFrames?: number;
  delay?: number;
  accentColor?: string;
  fontSize?: number;
}

export const BigStatCounter: React.FC<BigStatCounterProps> = ({
  theme,
  from = 0,
  to,
  prefix = "",
  suffix = "",
  label,
  sublabel,
  durationFrames = 42,
  delay = 4,
  accentColor,
  fontSize = 148,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame: frame - delay, fps, config: SPRING_BOUNCY });
  const progress = interpolate(frame - delay, [0, durationFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const currentVal = Math.round(from + (to - from) * progress);
  const formatted = currentVal.toLocaleString("pt-BR");
  const color = accentColor ?? theme.accent;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        gap: 12,
        opacity: enter,
        transform: `scale(${interpolate(enter, [0, 1], [0.78, 1])}) translateY(${interpolate(enter, [0, 1], [30, 0])}px)`,
      }}
    >
      <div
        style={{
          fontFamily: FONTS.display,
          fontWeight: 700,
          fontSize,
          lineHeight: 1,
          letterSpacing: "-0.04em",
          color,
          textShadow: theme.isLight ? "none" : `0 0 42px ${color}66`,
        }}
      >
        {prefix}
        {formatted}
        {suffix}
      </div>
      <div
        style={{
          fontFamily: FONTS.sans,
          fontWeight: 800,
          fontSize: Math.round(fontSize * 0.28),
          color: theme.text,
          textTransform: "uppercase",
          letterSpacing: "0.05em",
        }}
      >
        {label}
      </div>
      {sublabel && (
        <div
          style={{
            fontFamily: FONTS.sans,
            fontWeight: 500,
            fontSize: Math.round(fontSize * 0.19),
            color: theme.textMuted,
          }}
        >
          {sublabel}
        </div>
      )}
    </div>
  );
};

export interface BarDatum {
  label: string;
  value: number;
  displayValue: string;
  highlight?: boolean;
}

interface AnimatedBarChartProps {
  theme: StudioTheme;
  title?: string;
  data: BarDatum[];
  delay?: number;
  width?: number;
  height?: number;
}

export const AnimatedBarChart: React.FC<AnimatedBarChartProps> = ({
  theme,
  title,
  data,
  delay = 8,
  width = 920,
  height = 360,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  return (
    <div
      style={{
        width,
        backgroundColor: theme.cardBg,
        border: `2px solid ${theme.cardBorder}`,
        borderRadius: 28,
        padding: "32px 38px",
        boxShadow: theme.isLight
          ? "0 20px 50px rgba(0,0,0,0.1)"
          : "0 24px 60px rgba(0,0,0,0.5)",
      }}
    >
      {title && (
        <div
          style={{
            fontFamily: FONTS.display,
            fontWeight: 700,
            fontSize: 30,
            color: theme.text,
            marginBottom: 28,
          }}
        >
          {title}
        </div>
      )}
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-around",
          height,
          gap: 24,
          paddingTop: 32,
        }}
      >
        {data.map((item, idx) => {
          const anim = spring({
            frame: frame - (delay + idx * 7),
            fps,
            config: SPRING_SNAPPY,
          });
          const barPx = Math.max(12, Math.round((item.value / maxVal) * (height - 84) * anim));
          const barColor = item.highlight ? theme.highlight : theme.accent;

          return (
            <div
              key={item.label}
              style={{
                flex: 1,
                height: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "flex-end",
                gap: 12,
              }}
            >
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontWeight: 700,
                  fontSize: 24,
                  color: item.highlight ? theme.highlight : theme.text,
                  opacity: anim,
                }}
              >
                {item.displayValue}
              </div>
              <div
                style={{
                  width: "76%",
                  height: barPx,
                  borderRadius: "16px 16px 6px 6px",
                  backgroundColor: barColor,
                  boxShadow: item.highlight ? `0 0 32px ${barColor}66` : "none",
                }}
              />
              <div
                style={{
                  fontFamily: FONTS.sans,
                  fontWeight: 700,
                  fontSize: 22,
                  color: theme.textMuted,
                  textAlign: "center",
                }}
              >
                {item.label}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface ComparisonSide {
  title: string;
  points: string[];
  positive?: boolean;
}

interface ComparisonSplitProps {
  theme: StudioTheme;
  left: ComparisonSide;
  right: ComparisonSide;
  vertical?: boolean;
  delay?: number;
}

export const ComparisonSplit: React.FC<ComparisonSplitProps> = ({
  theme,
  left,
  right,
  vertical = false,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const renderCard = (side: ComparisonSide, sideDelay: number, fromX: number) => {
    const enter = spring({ frame: frame - sideDelay, fps, config: SPRING_BOUNCY });
    const accent = side.positive ? theme.success : theme.danger;

    return (
      <div
        style={{
          flex: 1,
          backgroundColor: theme.cardBg,
          border: `3px solid ${accent}`,
          borderRadius: 28,
          padding: vertical ? "30px 34px" : "40px 42px",
          boxShadow: theme.isLight
            ? "0 20px 50px rgba(0,0,0,0.1)"
            : `0 24px 60px rgba(0,0,0,0.5), 0 0 36px ${accent}22`,
          opacity: enter,
          transform: `translateX(${interpolate(enter, [0, 1], [fromX, 0])}px) scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            padding: "8px 18px",
            borderRadius: 999,
            backgroundColor: `${accent}24`,
            color: accent,
            fontFamily: FONTS.mono,
            fontWeight: 700,
            fontSize: vertical ? 22 : 24,
            marginBottom: 22,
          }}
        >
          <span>{side.positive ? "✓" : "✕"}</span>
          <span>{side.title}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {side.points.map((pt, i) => {
            const ptAnim = spring({
              frame: frame - (sideDelay + 10 + i * 7),
              fps,
              config: SPRING_SNAPPY,
            });
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 14,
                  fontFamily: FONTS.sans,
                  fontWeight: 600,
                  fontSize: vertical ? 28 : 30,
                  lineHeight: 1.35,
                  color: theme.text,
                  opacity: ptAnim,
                  transform: `translateY(${interpolate(ptAnim, [0, 1], [16, 0])}px)`,
                }}
              >
                <span style={{ color: accent, fontWeight: 900 }}>
                  {side.positive ? "▸" : "•"}
                </span>
                <span>{pt}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: vertical ? "column" : "row",
        gap: vertical ? 28 : 36,
        width: vertical ? "88%" : "86%",
        maxWidth: 1480,
      }}
    >
      {renderCard(left, delay, -60)}
      {renderCard(right, delay + 14, 60)}
    </div>
  );
};

interface StepTimelineProps {
  theme: StudioTheme;
  steps: Array<{ title: string; detail: string }>;
  delay?: number;
  compact?: boolean;
}

export const StepTimeline: React.FC<StepTimelineProps> = ({
  theme,
  steps,
  delay = 4,
  compact = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: compact ? 20 : 24,
        width: compact ? "88%" : "78%",
        maxWidth: 1120,
      }}
    >
      {steps.map((step, i) => {
        const anim = spring({
          frame: frame - (delay + i * 12),
          fps,
          config: SPRING_BOUNCY,
        });
        return (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 24,
              backgroundColor: theme.cardBg,
              border: `2px solid ${theme.cardBorder}`,
              borderRadius: 22,
              padding: compact ? "22px 28px" : "26px 34px",
              opacity: anim,
              transform: `translateX(${interpolate(anim, [0, 1], [-50, 0])}px)`,
            }}
          >
            <div
              style={{
                width: 60,
                height: 60,
                minWidth: 60,
                borderRadius: 16,
                backgroundColor: theme.accent,
                color: theme.accentText,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: FONTS.display,
                fontWeight: 700,
                fontSize: 30,
              }}
            >
              {i + 1}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div
                style={{
                  fontFamily: FONTS.display,
                  fontWeight: 700,
                  fontSize: compact ? 30 : 34,
                  color: theme.text,
                }}
              >
                {step.title}
              </div>
              <div
                style={{
                  fontFamily: FONTS.sans,
                  fontWeight: 500,
                  fontSize: compact ? 22 : 24,
                  color: theme.textMuted,
                }}
              >
                {step.detail}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
