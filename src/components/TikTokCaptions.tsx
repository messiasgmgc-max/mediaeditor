import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONTS, StudioTheme } from "../theme";

export interface WordTimestamp {
  word: string;
  startFrame: number;
  endFrame: number;
}

export interface CaptionChunk {
  text: string;
  startFrame: number;
  endFrame: number;
  words: WordTimestamp[];
}

interface TikTokCaptionsProps {
  captions: CaptionChunk[];
  theme: StudioTheme;
  /** Offset from bottom in pixels (TikTok safe zone ~280px, YouTube lower third ~70px) */
  bottomOffset?: number;
  fontSize?: number;
  uppercase?: boolean;
}

/**
 * High-retention word-by-word animated captions synced directly with Faster-Whisper transcript.json.
 */
export const TikTokCaptions: React.FC<TikTokCaptionsProps> = ({
  captions,
  theme,
  bottomOffset = 260,
  fontSize = 62,
  uppercase = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const activeChunk = captions.find(
    (c) => frame >= c.startFrame && frame <= c.endFrame + 4
  );

  if (!activeChunk) return null;

  const chunkPop = spring({
    frame: frame - activeChunk.startFrame,
    fps,
    config: { damping: 14, stiffness: 260, mass: 0.6 },
  });

  return (
    <div
      style={{
        position: "absolute",
        left: "6%",
        right: "6%",
        bottom: bottomOffset,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        pointerEvents: "none",
        zIndex: 50,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "12px 24px",
          padding: "16px 32px",
          borderRadius: 20,
          backgroundColor: "rgba(9, 11, 18, 0.78)",
          backdropFilter: "blur(8px)",
          border: "1px solid rgba(255,255,255,0.12)",
          transform: `scale(${0.92 + 0.08 * chunkPop})`,
        }}
      >
        {activeChunk.words.map((w, idx) => {
          const isCurrent = frame >= w.startFrame && frame <= w.endFrame;
          const isSpoken = frame > w.endFrame;
          const wordPop = isCurrent
            ? spring({
                frame: frame - w.startFrame,
                fps,
                config: { damping: 14, stiffness: 300, mass: 0.5 },
              })
            : 0;

          const scale = isCurrent ? 1 + 0.08 * wordPop : 1;

          return (
            <span
              key={`${w.word}-${idx}`}
              style={{
                display: "inline-block",
                padding: "0 4px",
                fontFamily: FONTS.sans,
                fontWeight: 900,
                fontSize,
                lineHeight: 1.15,
                textTransform: uppercase ? "uppercase" : "none",
                color: isCurrent
                  ? theme.highlight
                  : isSpoken
                    ? "#FFFFFF"
                    : "rgba(255,255,255,0.72)",
                transform: `scale(${scale})`,
                textShadow:
                  "0 4px 0 rgba(0,0,0,0.95), 0 8px 20px rgba(0,0,0,0.75)",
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
