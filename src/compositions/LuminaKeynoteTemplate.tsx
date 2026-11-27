import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FONTS } from "../theme";
import { IPhone16ProStage } from "../components/IPhone16Pro3D";
import {
  APPLE_SPRING,
  CursorWaypoint,
  LiquidGlassCard,
  LiquidGlassSlab,
} from "../components/LiquidGlassSlab";

export const LUMINA_KEYNOTE_DURATION_FRAMES = 600; // 10s @ 60fps flagship showcase template

const AnalogSfx: React.FC<{
  name: "velvet_air" | "shutter_click" | "kalimba_warm" | "sub_pulse" | "retro_chime";
  volume?: number;
}> = ({ name, volume = 0.25 }) => (
  <Audio src={staticFile(`sfx_analog/${name}.wav`)} volume={volume} />
);

const ActTransition: React.FC<{
  durationInFrames: number;
  children: React.ReactNode;
}> = ({ durationInFrames, children }) => {
  const frame = useCurrentFrame();
  const fadeIn = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    frame,
    [durationInFrames - 14, durationInFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  return (
    <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut) }}>
      {children}
    </AbsoluteFill>
  );
};

/**
 * Interactive Mock Dashboard inside the 3D Liquid Glass Slab (replace with `<LiquidGlassSlab imageSrc={staticFile("...")} />` for real site captures!)
 */
const DemoSaaSDashboardUI: React.FC = () => (
  <div
    style={{
      width: "100%",
      height: "100%",
      background: "linear-gradient(155deg, #071024 0%, #0A1530 60%, #050B18 100%)",
      display: "flex",
      fontFamily: FONTS.sans,
      color: "#F8FAFC",
    }}
  >
    {/* Sidebar */}
    <div
      style={{
        width: "21%",
        borderRight: "1px solid rgba(255,255,255,0.08)",
        padding: "24px 18px",
        display: "flex",
        flexDirection: "column",
        gap: 12,
        backgroundColor: "rgba(5, 10, 22, 0.55)",
      }}
    >
      <div style={{ fontWeight: 900, fontSize: 18, color: "#60A5FA", marginBottom: 14 }}>
        Lumina OS
      </div>
      {["Dashboard", "Projetos 3D", "Templates", "Áudio & IA", "Exportação"].map(
        (item, idx) => (
          <div
            key={item}
            style={{
              padding: "10px 14px",
              borderRadius: 12,
              fontSize: 14,
              fontWeight: idx === 1 ? 700 : 500,
              background:
                idx === 1
                  ? "linear-gradient(90deg, rgba(37,99,235,0.85), rgba(6,182,212,0.75))"
                  : "transparent",
              color: idx === 1 ? "#FFFFFF" : "#94A3B8",
            }}
          >
            {item}
          </div>
        )
      )}
    </div>

    {/* Main Content */}
    <div style={{ flex: 1, padding: "26px 30px", display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>Projetos em 3D & Liquid Glass</div>
          <div style={{ fontSize: 13, color: "#94A3B8", marginTop: 4 }}>
            Renderização local em 60fps • Sem marca d&apos;água
          </div>
        </div>
        <div
          style={{
            padding: "10px 20px",
            borderRadius: 12,
            background: "linear-gradient(135deg, #2563EB, #06B6D4)",
            fontWeight: 700,
            fontSize: 14,
            boxShadow: "0 8px 24px rgba(37,99,235,0.45)",
          }}
        >
          + Novo Vídeo 3D
        </div>
      </div>

      {/* KPI Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
        {[
          { label: "QUALIDADE", val: "1080p 60fps", color: "#38BDF8" },
          { label: "MOTOR 3D", val: "Three.js WebGL", color: "#A78BFA" },
          { label: "ÁUDIO", val: "-14 LUFS Pro", color: "#34D399" },
        ].map((kpi) => (
          <div
            key={kpi.label}
            style={{
              padding: "18px 20px",
              borderRadius: 18,
              backgroundColor: "rgba(15, 23, 42, 0.72)",
              border: "1px solid rgba(255,255,255,0.09)",
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", letterSpacing: 1 }}>
              {kpi.label}
            </div>
            <div style={{ fontSize: 22, fontWeight: 900, color: kpi.color, marginTop: 8 }}>
              {kpi.val}
            </div>
          </div>
        ))}
      </div>

      {/* Timeline preview card */}
      <div
        style={{
          flex: 1,
          borderRadius: 20,
          backgroundColor: "rgba(15, 23, 42, 0.65)",
          border: "1px solid rgba(59,130,246,0.22)",
          padding: "20px 22px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div style={{ fontSize: 14, fontWeight: 700, color: "#BFDBFE" }}>
          Timeline Inteligente • Sincronizada por Palavra
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ height: 18, borderRadius: 9, width: "86%", background: "linear-gradient(90deg, #2563EB, #38BDF8)" }} />
          <div style={{ height: 18, borderRadius: 9, width: "68%", background: "linear-gradient(90deg, #10B981, #34D399)" }} />
          <div style={{ height: 18, borderRadius: 9, width: "92%", background: "linear-gradient(90deg, #8B5CF6, #60A5FA)" }} />
        </div>
      </div>
    </div>
  </div>
);

export const LuminaKeynoteTemplate: React.FC<{
  brandName?: string;
  headline?: string;
  subheadline?: string;
  ctaTitle?: string;
  ctaButton?: string;
}> = ({
  brandName = "MediaEditor",
  headline = "Vídeos 3D e Liquid Glass com cara de Keynote.",
  subheadline = "Remotion + Three.js + Áudio Masterizado + Legendas IA",
  ctaTitle = "Clone e crie vídeos em minutos.",
  ctaButton = "git clone .../mediaeditor.git",
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isVertical = height > width;

  // Act timings (600 frames = 10s showcase)
  const ACT1_END = 210;
  const ACT2_END = 430;

  const heroPresence =
    frame < ACT1_END
      ? interpolate(frame, [0, 35, ACT1_END - 20, ACT1_END], [0.25, 1, 1, 0.25], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : frame >= ACT2_END
        ? interpolate(frame, [ACT2_END, ACT2_END + 30], [0.25, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        : 0.25;

  const waypoints: CursorWaypoint[] = [
    { frame: 10, x: 25, y: 55 },
    { frame: 65, x: 84, y: 14, click: true },
    { frame: 135, x: 52, y: 46, click: true },
    { frame: 190, x: 70, y: 74 },
  ];

  const heroSpring = spring({ frame, fps, config: APPLE_SPRING });
  const act3Spring = spring({
    frame: Math.max(0, frame - ACT2_END),
    fps,
    config: APPLE_SPRING,
  });

  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(circle at 22% 18%, #0F1E3F 0%, #070B17 52%, #03050C 100%)",
        fontFamily: FONTS.sans,
        color: "#F8FAFC",
      }}
    >
      {/* 3D WebGL Titanium iPhone + Liquid Glass Orbitals */}
      <IPhone16ProStage
        heroPresence={heroPresence}
        accentHex={frame >= ACT1_END && frame < ACT2_END ? "#06B6D4" : "#3B82F6"}
        brandName={brandName}
      />

      {/* Organic Analog SFX Cues */}
      <Sequence from={6} durationInFrames={50}>
        <AnalogSfx name="velvet_air" volume={0.28} />
      </Sequence>
      <Sequence from={ACT1_END + 65} durationInFrames={40}>
        <AnalogSfx name="shutter_click" volume={0.34} />
      </Sequence>
      <Sequence from={ACT1_END + 135} durationInFrames={40}>
        <AnalogSfx name="kalimba_warm" volume={0.28} />
      </Sequence>
      <Sequence from={ACT2_END + 8} durationInFrames={60}>
        <AnalogSfx name="retro_chime" volume={0.28} />
      </Sequence>

      {/* ACT 1: Hero + 3D iPhone 16 Pro */}
      <Sequence from={0} durationInFrames={ACT1_END}>
        <ActTransition durationInFrames={ACT1_END}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              justifyContent: isVertical ? "flex-end" : "center",
              padding: isVertical ? "0 68px 180px" : "0 110px",
              maxWidth: isVertical ? "100%" : "60%",
              transform: `translateY(${interpolate(heroSpring, [0, 1], [34, 0])}px)`,
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignSelf: isVertical ? "center" : "flex-start",
                padding: "9px 22px",
                borderRadius: 999,
                backgroundColor: "rgba(37, 99, 235, 0.16)",
                border: "1px solid rgba(96, 165, 250, 0.42)",
                color: "#93C5FD",
                fontWeight: 700,
                fontSize: isVertical ? 22 : 20,
                marginBottom: 24,
              }}
            >
              • {subheadline}
            </div>
            <div
              style={{
                fontSize: isVertical ? 68 : 78,
                fontWeight: 900,
                lineHeight: 1.04,
                letterSpacing: -2.2,
                textAlign: isVertical ? "center" : "left",
              }}
            >
              {headline}
            </div>
          </div>
        </ActTransition>
      </Sequence>

      {/* ACT 2: Interactive 3D Cursor-Tracking Liquid Glass Slab */}
      <Sequence from={ACT1_END} durationInFrames={ACT2_END - ACT1_END}>
        <ActTransition durationInFrames={ACT2_END - ACT1_END}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: isVertical ? "0 24px" : "0 160px",
              gap: 18,
            }}
          >
            <div
              style={{
                padding: "7px 20px",
                borderRadius: 999,
                backgroundColor: "rgba(6, 182, 212, 0.14)",
                border: "1px solid rgba(56, 189, 248, 0.42)",
                color: "#7DD3FC",
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: 1.2,
              }}
            >
              • PAINEL 3D LIQUID GLASS INTERATIVO
            </div>
            <div
              style={{
                fontSize: isVertical ? 44 : 48,
                fontWeight: 800,
                letterSpacing: -1.2,
                textAlign: "center",
              }}
            >
              Inclinação, luz e foco acompanhando o cursor.
            </div>
            <div style={{ width: "100%", maxWidth: isVertical ? 980 : 1240 }}>
              <LiquidGlassSlab
                urlLabel="lumina.studio/projetos"
                waypoints={waypoints}
                toastText="✓ Novo projeto 3D criado em 60fps!"
                toastShow={frame - ACT1_END >= 75}
                isVertical={isVertical}
              >
                <DemoSaaSDashboardUI />
              </LiquidGlassSlab>
            </div>
          </div>
        </ActTransition>
      </Sequence>

      {/* ACT 3: Finale CTA Card + 3D iPhone */}
      <Sequence from={ACT2_END} durationInFrames={LUMINA_KEYNOTE_DURATION_FRAMES - ACT2_END}>
        <ActTransition durationInFrames={LUMINA_KEYNOTE_DURATION_FRAMES - ACT2_END}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: isVertical ? "flex-end" : "center",
              justifyContent: isVertical ? "center" : "flex-start",
              padding: isVertical ? "0 56px 160px" : "0 110px",
            }}
          >
            <LiquidGlassCard
              highlightBorder
              accentGlow="rgba(59, 130, 246, 0.34)"
              style={{
                width: isVertical ? "100%" : 760,
                padding: isVertical ? "44px 38px" : "52px 54px",
                transform: `translateY(${interpolate(act3Spring, [0, 1], [30, 0])}px)`,
              }}
            >
              <div
                style={{
                  fontSize: 24,
                  fontWeight: 800,
                  color: "#60A5FA",
                  marginBottom: 14,
                }}
              >
                ✦ {brandName}
              </div>
              <div
                style={{
                  fontSize: isVertical ? 54 : 58,
                  fontWeight: 900,
                  lineHeight: 1.06,
                  letterSpacing: -1.6,
                  marginBottom: 24,
                }}
              >
                {ctaTitle}
              </div>
              <div
                style={{
                  display: "inline-flex",
                  padding: "18px 34px",
                  borderRadius: 18,
                  background: "linear-gradient(135deg, #10B981, #06B6D4)",
                  fontFamily: FONTS.mono,
                  fontSize: isVertical ? 22 : 24,
                  fontWeight: 800,
                  color: "#FFFFFF",
                  boxShadow: "0 16px 40px rgba(16, 185, 129, 0.38)",
                }}
              >
                {ctaButton}
              </div>
            </LiquidGlassCard>
          </div>
        </ActTransition>
      </Sequence>
    </AbsoluteFill>
  );
};
