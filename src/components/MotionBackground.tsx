import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { StudioTheme } from "../theme";

interface MotionBackgroundProps {
  theme: StudioTheme;
  gridStyle?: "lines" | "dots";
  cameraDrift?: boolean;
  children?: React.ReactNode;
}

export const MotionBackground: React.FC<MotionBackgroundProps> = ({
  theme,
  gridStyle = "lines",
  cameraDrift = true,
  children,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const panX = (frame * 0.45) % 64;
  const panY = (frame * 0.35) % 64;

  const orb1X = Math.sin(frame / 75) * (width * 0.08);
  const orb1Y = Math.cos(frame / 90) * (height * 0.06);
  const orb2X = Math.cos(frame / 85) * (width * 0.07);
  const orb2Y = Math.sin(frame / 65) * (height * 0.07);

  const subtleScale = cameraDrift ? 1 + Math.sin(frame / 180) * 0.015 : 1;

  const gridBg =
    gridStyle === "dots"
      ? `radial-gradient(${theme.gridColor} 2px, transparent 2px)`
      : `linear-gradient(to right, ${theme.gridColor} 1px, transparent 1px),
         linear-gradient(to bottom, ${theme.gridColor} 1px, transparent 1px)`;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.bg,
        overflow: "hidden",
      }}
    >
      {/* Ambient glowing orbs */}
      <div
        style={{
          position: "absolute",
          top: -height * 0.15 + orb1Y,
          left: -width * 0.1 + orb1X,
          width: width * 0.7,
          height: width * 0.7,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${theme.glowPrimary} 0%, transparent 70%)`,
          filter: "blur(60px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -height * 0.2 + orb2Y,
          right: -width * 0.12 + orb2X,
          width: width * 0.65,
          height: width * 0.65,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${theme.glowSecondary} 0%, transparent 70%)`,
          filter: "blur(70px)",
        }}
      />

      {/* Moving subtle grid */}
      <AbsoluteFill
        style={{
          backgroundImage: gridBg,
          backgroundSize: "64px 64px",
          backgroundPosition: `${panX}px ${panY}px`,
        }}
      />

      {/* Vignette */}
      <AbsoluteFill
        style={{
          background: theme.isLight
            ? "radial-gradient(circle at center, transparent 58%, rgba(20,20,20,0.12) 100%)"
            : "radial-gradient(circle at center, transparent 48%, rgba(0,0,0,0.62) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Foreground content with optional subtle camera breathing */}
      <AbsoluteFill
        style={{
          transform: `scale(${subtleScale})`,
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
