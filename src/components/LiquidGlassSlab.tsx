import React from "react";
import {
  Easing,
  Img,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FONTS } from "../theme";

export interface CursorWaypoint {
  frame: number;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  click?: boolean;
}

export const APPLE_SPRING = { damping: 22, stiffness: 120, mass: 0.9 };

/**
 * Smooth cursor interpolator returning current (x, y) percentage and click focus pulse.
 * Shared by InteractiveCursor and LiquidGlassSlab so 3D tilt, spotlight, and pointer stay 100% locked.
 */
export function useCursorState(waypoints: CursorWaypoint[]) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  let curX = waypoints[0]?.x ?? 50;
  let curY = waypoints[0]?.y ?? 50;
  let lastClickFrame = -999;

  for (let i = 0; i < waypoints.length; i++) {
    const wp = waypoints[i];
    if (wp.click && frame >= wp.frame) {
      lastClickFrame = wp.frame;
    }
    if (i < waypoints.length - 1) {
      const next = waypoints[i + 1];
      if (frame >= wp.frame && frame <= next.frame) {
        const t = interpolate(frame, [wp.frame, next.frame], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.25, 1, 0.35, 1),
        });
        curX = wp.x + (next.x - wp.x) * t;
        curY = wp.y + (next.y - wp.y) * t;
      } else if (frame > next.frame) {
        curX = next.x;
        curY = next.y;
      }
    }
  }

  const sinceClick = frame - lastClickFrame;
  const clickFocus =
    sinceClick >= 0 && sinceClick <= 55
      ? interpolate(sinceClick, [0, 10, 42, 55], [0, 1, 0.85, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.22, 1, 0.36, 1),
        })
      : 0;

  return { curX, curY, sinceClick, clickFocus, fps };
}

/**
 * Floating 3D interactive cursor with soft cast drop-shadow and cyan click ripple.
 */
export const InteractiveCursor: React.FC<{ waypoints: CursorWaypoint[] }> = ({
  waypoints,
}) => {
  const { curX, curY, sinceClick, fps } = useCursorState(waypoints);

  const isClicking = sinceClick >= 0 && sinceClick <= 12;
  const clickScale = isClicking
    ? interpolate(sinceClick, [0, 4, 12], [1, 0.8, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 1;

  const rippleProg =
    sinceClick >= 0 && sinceClick <= 26
      ? spring({ frame: sinceClick, fps, config: { damping: 18, stiffness: 150 } })
      : 0;
  const rippleOpacity =
    sinceClick >= 0 && sinceClick <= 26
      ? interpolate(sinceClick, [0, 26], [0.95, 0])
      : 0;

  return (
    <div
      style={{
        position: "absolute",
        left: `${curX}%`,
        top: `${curY}%`,
        zIndex: 60,
        pointerEvents: "none",
      }}
    >
      {rippleOpacity > 0.01 && (
        <div
          style={{
            position: "absolute",
            left: -26,
            top: -26,
            width: 56,
            height: 56,
            borderRadius: "50%",
            border: "3.5px solid #38BDF8",
            boxShadow: "0 0 28px rgba(56, 189, 248, 0.9)",
            opacity: rippleOpacity,
            transform: `scale(${0.4 + rippleProg * 1.55})`,
          }}
        />
      )}
      <svg
        width="38"
        height="38"
        viewBox="0 0 24 24"
        style={{
          transform: `translate(-4px, -3px) scale(${clickScale})`,
          filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.75))",
        }}
      >
        <path
          d="M4 2L19.5 12.2L12.4 13.7L9.2 20.8L4 2Z"
          fill="#FFFFFF"
          stroke="#090B12"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

/**
 * Discreet Apple VisionOS / Samsung One UI Liquid Glass Surface.
 */
export const LiquidGlassCard: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
  accentGlow?: string;
  sheenDelay?: number;
  highlightBorder?: boolean;
  borderColor?: string;
}> = ({
  children,
  style,
  accentGlow,
  sheenDelay = 10,
  highlightBorder = false,
  borderColor,
}) => {
  const frame = useCurrentFrame();
  const sheenPos = interpolate(frame - sheenDelay, [0, 85], [-120, 220], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.quad),
  });

  const resolvedBorder = borderColor
    ? `1.5px solid ${borderColor}`
    : highlightBorder
      ? "1.5px solid rgba(96, 165, 250, 0.58)"
      : "1px solid rgba(255, 255, 255, 0.14)";

  return (
    <div
      style={{
        position: "relative",
        overflow: "hidden",
        background:
          "linear-gradient(155deg, rgba(20, 31, 56, 0.68) 0%, rgba(9, 15, 29, 0.78) 100%)",
        backdropFilter: "blur(28px) saturate(165%)",
        border: resolvedBorder,
        boxShadow: accentGlow
          ? `inset 0 1px 0 rgba(255,255,255,0.28), inset 0 -1px 0 rgba(255,255,255,0.05), 0 30px 80px rgba(0,0,0,0.52), 0 0 55px ${accentGlow}`
          : "inset 0 1px 0 rgba(255,255,255,0.24), inset 0 -1px 0 rgba(255,255,255,0.04), 0 28px 75px rgba(0,0,0,0.5)",
        borderRadius: 28,
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -60,
          bottom: -60,
          left: `${sheenPos}%`,
          width: "36%",
          background:
            "linear-gradient(105deg, transparent 0%, rgba(255,255,255,0.09) 50%, transparent 100%)",
          transform: "skewX(-18deg)",
          pointerEvents: "none",
          zIndex: 5,
        }}
      />
      {children}
    </div>
  );
};

/**
 * True 3D Floating Liquid Glass Display Slab:
 * Accepts either a real screenshot image URL (`imageSrc`) or custom React UI (`children`).
 * - Dynamically tilts in 3D (`rotateX`/`rotateY`) and pushes forward in Z following the live cursor.
 * - Renders a layered titanium-glass thickness bezel (`Z = -7px` & `-14px`).
 * - Renders a specular glass spotlight under the cursor with ZERO UI cropping.
 * - Floating URL badge and confirmation toast hover cleanly in front (`translateZ`).
 */
export const LiquidGlassSlab: React.FC<{
  imageSrc?: string;
  children?: React.ReactNode;
  aspectRatio?: string;
  screenSwitchFrame?: number;
  urlLabel?: string;
  waypoints?: CursorWaypoint[];
  accentGlow?: string;
  toastText?: string;
  toastShow?: boolean;
  isVertical?: boolean;
}> = ({
  imageSrc,
  children,
  aspectRatio = "16 / 10",
  screenSwitchFrame = 0,
  urlLabel,
  waypoints = [],
  accentGlow = "rgba(59, 130, 246, 0.34)",
  toastText,
  toastShow = false,
  isVertical = false,
}) => {
  const frame = useCurrentFrame();
  const { curX, curY, clickFocus, fps } = useCursorState(waypoints);

  const switchProg = spring({
    frame: Math.max(0, frame - screenSwitchFrame),
    fps,
    config: { damping: 20, stiffness: 150, mass: 0.9 },
  });

  const maxTiltY = isVertical ? 8.5 : 11.5;
  const maxTiltX = isVertical ? 5.2 : 6.8;
  const rotY = interpolate(curX, [0, 100], [maxTiltY, -maxTiltY]);
  const rotX = interpolate(curY, [0, 100], [-maxTiltX, maxTiltX]) + 2.5;

  const floatY = Math.sin(frame / 42) * 5;
  const slabShiftX =
    ((50 - curX) / 50) * (isVertical ? 8 : 18) * (0.35 + clickFocus * 0.65);
  const slabShiftY =
    ((50 - curY) / 50) * (isVertical ? 6 : 12) * (0.35 + clickFocus * 0.65);
  const clickPushZ = clickFocus * (isVertical ? 26 : 46);
  const switchTiltBoost = interpolate(switchProg, [0, 1], [8, 0]);
  const switchScale = interpolate(switchProg, [0, 1], [0.94, 1]);

  const toastAnim = toastShow
    ? spring({
        frame: Math.max(0, frame - screenSwitchFrame - 12),
        fps,
        config: APPLE_SPRING,
      })
    : 0;

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        perspective: 1600,
        padding: isVertical ? "22px 34px 34px" : "20px 26px 34px",
      }}
    >
      {/* Ambient floor reflection glow tracking the 3D slab */}
      <div
        style={{
          position: "absolute",
          left: "14%",
          right: "14%",
          bottom: 2,
          height: 46,
          borderRadius: "50%",
          background: accentGlow,
          filter: "blur(36px)",
          opacity: 0.78,
          transform: `translateX(${(curX - 50) * 0.4}px)`,
          pointerEvents: "none",
        }}
      />

      {/* True 3D Tilting Slab */}
      <div
        style={{
          position: "relative",
          width: "100%",
          aspectRatio,
          transformStyle: "preserve-3d",
          transform: `translate3d(${slabShiftX}px, ${floatY + slabShiftY}px, ${clickPushZ}px) rotateX(${rotX + switchTiltBoost * 0.45}deg) rotateY(${rotY - switchTiltBoost}deg) scale(${switchScale})`,
        }}
      >
        {/* Deep Glass Chassis Backplate (Z = -14px) */}
        <div
          style={{
            position: "absolute",
            inset: -4,
            borderRadius: 31,
            background:
              "linear-gradient(140deg, rgba(148,163,184,0.48) 0%, rgba(56,189,248,0.34) 45%, rgba(15,23,42,0.92) 100%)",
            transform: "translateZ(-14px)",
            boxShadow: `0 42px 96px rgba(0, 0, 0, 0.78), 0 0 70px ${accentGlow}`,
          }}
        />

        {/* Brushed Titanium Mid-Rim (Z = -7px) */}
        <div
          style={{
            position: "absolute",
            inset: -2,
            borderRadius: 29,
            background:
              "linear-gradient(160deg, rgba(226,232,240,0.52) 0%, rgba(71,85,105,0.42) 50%, rgba(30,41,59,0.88) 100%)",
            transform: "translateZ(-7px)",
          }}
        />

        {/* Main Viewport Frame — 100% Uncropped */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            borderRadius: 26,
            overflow: "hidden",
            backgroundColor: "#080D1B",
            border: "1.5px solid rgba(255, 255, 255, 0.28)",
            boxShadow:
              "inset 0 1.5px 0 rgba(255,255,255,0.46), inset 0 -1px 0 rgba(255,255,255,0.1)",
          }}
        >
          <div
            style={{
              position: "relative",
              width: "100%",
              height: "100%",
              opacity: interpolate(switchProg, [0, 0.35, 1], [0.55, 0.92, 1]),
            }}
          >
            {imageSrc ? (
              <Img
                src={imageSrc}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "fill",
                  display: "block",
                }}
              />
            ) : (
              children
            )}

            {/* Dynamic specular spotlight tracking the cursor */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: `radial-gradient(circle 340px at ${curX}% ${curY}%, rgba(147, 197, 253, ${0.18 + clickFocus * 0.16}) 0%, rgba(255, 255, 255, 0.03) 40%, transparent 72%)`,
                mixBlendMode: "screen",
                pointerEvents: "none",
              }}
            />

            {/* Soft edge vignette */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                boxShadow: "inset 0 0 28px rgba(4, 7, 15, 0.34)",
                pointerEvents: "none",
              }}
            />
          </div>

          {/* Diagonal top-left glass specular sheen */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(125deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.03) 26%, transparent 52%)",
              pointerEvents: "none",
              zIndex: 40,
            }}
          />
        </div>

        {/* 3D Floating Interactive Cursor (Z = +20px) */}
        {waypoints.length > 0 && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              transform: "translateZ(20px)",
              pointerEvents: "none",
              zIndex: 60,
            }}
          >
            <InteractiveCursor waypoints={waypoints} />
          </div>
        )}

        {/* Elevated URL Glass Pill above top-right corner */}
        {urlLabel && (
          <div
            style={{
              position: "absolute",
              top: -17,
              right: isVertical ? 16 : 24,
              padding: isVertical ? "5px 14px" : "6px 16px",
              borderRadius: 999,
              background:
                "linear-gradient(135deg, rgba(12, 22, 46, 0.92) 0%, rgba(7, 13, 28, 0.92) 100%)",
              backdropFilter: "blur(16px)",
              border: "1px solid rgba(147, 197, 253, 0.34)",
              boxShadow:
                "inset 0 1px 0 rgba(255,255,255,0.25), 0 12px 28px rgba(0,0,0,0.55)",
              fontFamily: FONTS.mono,
              fontSize: 13,
              color: "#BFDBFE",
              zIndex: 70,
              transform: "translateZ(28px)",
            }}
          >
            {urlLabel}
          </div>
        )}

        {/* Elevated 3D Confirmation Toast */}
        {toastShow && toastText && (
          <div
            style={{
              position: "absolute",
              bottom: -18,
              right: isVertical ? 14 : 26,
              padding: isVertical ? "11px 18px" : "14px 24px",
              borderRadius: 18,
              background:
                "linear-gradient(135deg, rgba(7, 34, 28, 0.95) 0%, rgba(10, 22, 36, 0.95) 100%)",
              backdropFilter: "blur(20px)",
              border: "1.5px solid rgba(52, 211, 153, 0.78)",
              boxShadow:
                "inset 0 1px 0 rgba(255,255,255,0.28), 0 22px 48px rgba(0,0,0,0.68), 0 0 32px rgba(52,211,153,0.34)",
              fontFamily: FONTS.sans,
              fontWeight: 700,
              fontSize: isVertical ? 18 : 21,
              color: "#34D399",
              zIndex: 75,
              transform: `translateZ(44px) scale(${0.92 + 0.08 * Math.min(1, toastAnim)})`,
            }}
          >
            {toastText}
          </div>
        )}
      </div>
    </div>
  );
};
