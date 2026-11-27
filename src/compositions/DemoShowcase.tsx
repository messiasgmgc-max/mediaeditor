import React from "react";
import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { slide } from "@remotion/transitions/slide";
import { fade } from "@remotion/transitions/fade";
import { THEMES, StudioTheme } from "../theme";
import { MotionBackground } from "../components/MotionBackground";
import { KineticHeadline } from "../components/KineticText";
import { NewsHeadlineCard } from "../components/FloatingCard";
import {
  AnimatedBarChart,
  BigStatCounter,
  ComparisonSplit,
} from "../components/ExplainerVisuals";
import { CaptionChunk, TikTokCaptions } from "../components/TikTokCaptions";
import { SfxCue } from "../components/SfxCue";

export interface DemoShowcaseProps {
  themeKey?: keyof typeof THEMES;
}

const DEMO_CAPTIONS: CaptionChunk[] = [
  {
    text: "VOCÊ SÓ GRAVA A VOZ...",
    startFrame: 8,
    endFrame: 95,
    words: [
      { word: "VOCÊ", startFrame: 8, endFrame: 26 },
      { word: "SÓ", startFrame: 27, endFrame: 42 },
      { word: "GRAVA", startFrame: 43, endFrame: 66 },
      { word: "A VOZ...", startFrame: 67, endFrame: 95 },
    ],
  },
  {
    text: "E O DESIGN GANHA VIDA!",
    startFrame: 100,
    endFrame: 170,
    words: [
      { word: "E", startFrame: 100, endFrame: 112 },
      { word: "O", startFrame: 113, endFrame: 122 },
      { word: "DESIGN", startFrame: 123, endFrame: 145 },
      { word: "GANHA VIDA!", startFrame: 146, endFrame: 170 },
    ],
  },
  {
    text: "CARDS E DESTAQUES NO RITMO",
    startFrame: 185,
    endFrame: 320,
    words: [
      { word: "CARDS", startFrame: 185, endFrame: 215 },
      { word: "E", startFrame: 216, endFrame: 228 },
      { word: "DESTAQUES", startFrame: 229, endFrame: 272 },
      { word: "NO RITMO", startFrame: 273, endFrame: 320 },
    ],
  },
  {
    text: "DADOS QUE PRENDEM ATENÇÃO",
    startFrame: 345,
    endFrame: 485,
    words: [
      { word: "DADOS", startFrame: 345, endFrame: 378 },
      { word: "QUE", startFrame: 379, endFrame: 396 },
      { word: "PRENDEM", startFrame: 397, endFrame: 438 },
      { word: "ATENÇÃO", startFrame: 439, endFrame: 485 },
    ],
  },
  {
    text: "100% LOCAL E GRATUITO",
    startFrame: 515,
    endFrame: 640,
    words: [
      { word: "100%", startFrame: 515, endFrame: 550 },
      { word: "LOCAL", startFrame: 551, endFrame: 586 },
      { word: "E", startFrame: 587, endFrame: 598 },
      { word: "GRATUITO", startFrame: 599, endFrame: 640 },
    ],
  },
];

const CenterStage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill
    style={{
      justifyContent: "center",
      alignItems: "center",
      padding: "60px 64px 160px",
    }}
  >
    {children}
  </AbsoluteFill>
);

export const DemoShowcase: React.FC<DemoShowcaseProps> = ({
  themeKey = "goularteDark",
}) => {
  const { width, height } = useVideoConfig();
  const isVertical = height > width;
  const theme: StudioTheme = THEMES[themeKey];

  return (
    <AbsoluteFill>
      <MotionBackground theme={theme} gridStyle={isVertical ? "dots" : "lines"}>
        <TransitionSeries>
          {/* SCENE 1: KINETIC HOOK */}
          <TransitionSeries.Sequence durationInFrames={175}>
            <SfxCue name="thud" from={4} volume={0.5} />
            <SfxCue name="marker" from={22} volume={0.55} />
            <SfxCue name="pop_soft" from={34} volume={0.4} />
            <CenterStage>
              <KineticHeadline
                theme={theme}
                badge="VIDEO STUDIO • REMOTION"
                fontSize={isVertical ? 76 : 92}
                lines={[
                  { text: "VOCÊ FOCADO NO" },
                  { text: "ROTEIRO E VOZ", highlight: true },
                  { text: "A GENTE FAZ O MOTION" },
                ]}
                subtitle="Estilo Fey, Goularte & explicativos virais — 100% local, zero marca d'água."
              />
            </CenterStage>
          </TransitionSeries.Sequence>

          <TransitionSeries.Transition
            presentation={slide({ direction: "from-right" })}
            timing={linearTiming({ durationInFrames: 16 })}
          />

          {/* SCENE 2: NEWS / EVIDENCE CARD WITH HIGHLIGHTER */}
          <TransitionSeries.Sequence durationInFrames={175}>
            <SfxCue name="whoosh" from={0} volume={0.45} />
            <SfxCue name="pop" from={8} volume={0.45} />
            <SfxCue name="marker" from={26} volume={0.55} />
            <CenterStage>
              <NewsHeadlineCard
                theme={theme}
                compact={isVertical}
                source="ESTUDO DE RETENÇÃO"
                date="YOUTUBE & TIKTOK"
                headlineBefore="Vídeos com estímulos visuais a cada 3–5 segundos"
                headlineHighlight="dobram o tempo médio"
                headlineAfter="de retenção da audiência."
                snippet="Cards flutuantes, marca-texto animado e sound design sincronizado mantêm o cérebro preso na sua narrativa."
                delay={6}
                highlightDelay={20}
              />
            </CenterStage>
          </TransitionSeries.Sequence>

          <TransitionSeries.Transition
            presentation={fade()}
            timing={linearTiming({ durationInFrames: 14 })}
          />

          {/* SCENE 3: BIG STAT + ANIMATED BAR CHART */}
          <TransitionSeries.Sequence durationInFrames={175}>
            <SfxCue name="whoosh_fast" from={0} volume={0.4} />
            <SfxCue name="ding" from={46} volume={0.42} />
            <CenterStage>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: isVertical ? 48 : 34,
                  width: "100%",
                }}
              >
                <BigStatCounter
                  theme={theme}
                  from={0}
                  to={340}
                  prefix="+"
                  suffix="%"
                  label="Retenção Visual"
                  fontSize={isVertical ? 132 : 124}
                  accentColor={theme.highlight}
                />
                <AnimatedBarChart
                  theme={theme}
                  title="Engajamento por estilo de edição"
                  width={isVertical ? 900 : 980}
                  height={isVertical ? 360 : 280}
                  data={[
                    { label: "Só áudio", value: 25, displayValue: "25%" },
                    { label: "Cortes simples", value: 48, displayValue: "48%" },
                    { label: "Legenda", value: 66, displayValue: "66%" },
                    {
                      label: "Motion + SFX",
                      value: 96,
                      displayValue: "96%",
                      highlight: true,
                    },
                  ]}
                />
              </div>
            </CenterStage>
          </TransitionSeries.Sequence>

          <TransitionSeries.Transition
            presentation={slide({ direction: "from-bottom" })}
            timing={linearTiming({ durationInFrames: 16 })}
          />

          {/* SCENE 4: COMPARISON SPLIT */}
          <TransitionSeries.Sequence durationInFrames={175}>
            <SfxCue name="whoosh" from={0} volume={0.45} />
            <SfxCue name="pop" from={16} volume={0.45} />
            <SfxCue name="ding" from={48} volume={0.45} />
            <CenterStage>
              <ComparisonSplit
                theme={theme}
                vertical={isVertical}
                left={{
                  title: "JEITO DIFÍCIL",
                  positive: false,
                  points: [
                    "Horas brigando com keyframes",
                    "Assinaturas caras em dólar",
                    "Travar na hora de animar",
                  ],
                }}
                right={{
                  title: "SEU STUDIO LOCAL",
                  positive: true,
                  points: [
                    "Você grava a voz e o roteiro",
                    "Whisper + Motion + SFX automático",
                    "Exporta 1080p/4K sem marca d'água",
                  ],
                }}
              />
            </CenterStage>
          </TransitionSeries.Sequence>
        </TransitionSeries>

        {/* Synced Word-by-Word Captions Layer */}
        <Sequence from={0}>
          <TikTokCaptions
            captions={DEMO_CAPTIONS}
            theme={theme}
            bottomOffset={isVertical ? 230 : 44}
            fontSize={isVertical ? 54 : 44}
          />
        </Sequence>
      </MotionBackground>
    </AbsoluteFill>
  );
};
