import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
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
  InteractiveCursor,
  LiquidGlassCard,
  LiquidGlassSlab,
} from "../components/LiquidGlassSlab";
import {
  PHONECENTER_10CENAS_CAPTIONS,
  PHONECENTER_10CENAS_DURATION_FRAMES,
} from "../data/phonecenter_10cenas_captions";

export { PHONECENTER_10CENAS_DURATION_FRAMES };

// Exact real pricing & trial values read directly from PAINELCELULAR/src/lib/planos-config.ts
const REAL_PLANS = {
  trialDays: 7,
  entradaMensal: "R$ 99,90",
  entradaAnual: "R$ 79,90",
  intermediarioMensal: "R$ 189,00",
  avancadoMensal: "R$ 299,00",
  realUrl: "app.phonecenter.tech/criar-loja",
  realBaseUrl: "app.phonecenter.tech",
};

const AnalogSfx: React.FC<{
  name: "velvet_air" | "shutter_click" | "kalimba_warm" | "sub_pulse" | "wood_tock" | "retro_chime";
  from: number;
  volume?: number;
}> = ({ name, from, volume = 0.16 }) => (
  <Sequence from={from} durationInFrames={55}>
    <Audio src={staticFile(`sfx_analog/${name}.wav`)} volume={volume} />
  </Sequence>
);

const SceneFade: React.FC<{
  durationInFrames: number;
  children: React.ReactNode;
}> = ({ durationInFrames, children }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const exit = interpolate(frame, [durationInFrames - 14, durationInFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.quad),
  });
  return (
    <AbsoluteFill
      style={{
        opacity: enter * exit,
        transform: `translateY(${interpolate(enter, [0, 1], [16, 0])}px)`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

const PhoneCenterBrandBadge: React.FC<{ size?: number }> = ({ size = 72 }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 16 }}>
    <div
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        backgroundColor: "#FFFFFF",
        padding: Math.round(size * 0.12),
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow:
          "0 14px 36px rgba(37, 99, 235, 0.45), inset 0 1px 0 rgba(255,255,255,0.9)",
      }}
    >
      <Img
        src={staticFile("brands/phonecenter/logosnome.png")}
        style={{ width: "100%", height: "100%", objectFit: "contain" }}
      />
    </div>
    <div
      style={{
        fontFamily: FONTS.display,
        fontWeight: 800,
        fontSize: Math.round(size * 0.68),
        letterSpacing: "-0.03em",
        color: "#FFFFFF",
      }}
    >
      Phone<span style={{ color: "#3B82F6" }}>Center</span>
    </div>
  </div>
);

const SceneHeader: React.FC<{
  badge: string;
  title: string;
  accent: string;
  isVertical: boolean;
}> = ({ badge, title, accent, isVertical }) => (
  <div style={{ textAlign: "center", padding: isVertical ? "0 20px" : 0 }}>
    <div
      style={{
        display: "inline-block",
        padding: "6px 18px",
        borderRadius: 999,
        backgroundColor: `${accent}20`,
        border: `1px solid ${accent}66`,
        fontFamily: FONTS.mono,
        fontWeight: 700,
        fontSize: isVertical ? 19 : 16,
        color: accent,
        letterSpacing: "0.08em",
        marginBottom: 8,
      }}
    >
      ● {badge}
    </div>
    <div
      style={{
        fontFamily: FONTS.display,
        fontWeight: 800,
        fontSize: isVertical ? 42 : 40,
        lineHeight: 1.1,
        color: "#FFFFFF",
        letterSpacing: "-0.03em",
      }}
    >
      {title}
    </div>
  </div>
);

const FeaturePillsRow: React.FC<{
  items: { label: string; active: boolean; color?: string }[];
  isVertical: boolean;
}> = ({ items, isVertical }) => (
  <div
    style={{
      display: "flex",
      justifyContent: "center",
      flexWrap: "wrap",
      gap: isVertical ? 10 : 12,
    }}
  >
    {items.map((it) => {
      const c = it.color ?? "#38BDF8";
      return (
        <span
          key={it.label}
          style={{
            padding: isVertical ? "9px 16px" : "8px 18px",
            borderRadius: 14,
            backgroundColor: it.active ? `${c}28` : "rgba(15, 23, 42, 0.76)",
            border: it.active ? `1.5px solid ${c}` : "1px solid rgba(255,255,255,0.12)",
            fontFamily: FONTS.sans,
            fontWeight: 700,
            fontSize: isVertical ? 19 : 17,
            color: it.active ? "#FFFFFF" : "#94A3B8",
            boxShadow: it.active ? `0 8px 24px ${c}30` : "none",
          }}
        >
          {it.label}
        </span>
      );
    })}
  </div>
);

/**
 * Word-by-word synced PT-BR captions floating cleanly at the bottom safe zone.
 */
const SyncedSubtitleBar: React.FC<{ isVertical: boolean }> = ({ isVertical }) => {
  const frame = useCurrentFrame();
  const active = PHONECENTER_10CENAS_CAPTIONS.find(
    (c) => frame >= c.startFrame && frame <= c.endFrame
  );
  if (!active) return null;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: isVertical ? 128 : 26,
        display: "flex",
        justifyContent: "center",
        padding: isVertical ? "0 44px" : "0 140px",
        pointerEvents: "none",
        zIndex: 90,
      }}
    >
      <div
        style={{
          padding: isVertical ? "14px 26px" : "10px 26px",
          borderRadius: 18,
          backgroundColor: "rgba(4, 9, 22, 0.84)",
          backdropFilter: "blur(18px)",
          border: "1px solid rgba(148, 163, 184, 0.24)",
          boxShadow: "0 14px 40px rgba(0, 0, 0, 0.55)",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: isVertical ? "4px 10px" : "4px 8px",
          maxWidth: isVertical ? 960 : 1280,
        }}
      >
        {active.words.map((w, idx) => {
          const isCurrent = frame >= w.startFrame && frame <= w.endFrame + 4;
          const isSpoken = frame >= w.startFrame;
          return (
            <span
              key={`${w.startFrame}-${idx}`}
              style={{
                fontFamily: FONTS.sans,
                fontWeight: isCurrent ? 800 : 600,
                fontSize: isVertical ? 31 : 25,
                lineHeight: 1.25,
                color: isCurrent ? "#38BDF8" : isSpoken ? "#FFFFFF" : "#94A3B8",
                textShadow: isCurrent ? "0 0 18px rgba(56, 189, 248, 0.6)" : "none",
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

// ============================================================================
// CENA 1: Gancho (f0 -> f496 | dur 496) — /assinar Hero + ConversaWhatsApp3D
// ============================================================================
const Cena01Gancho: React.FC<{ isVertical: boolean; dur: number }> = ({ isVertical, dur }) => {
  const frame = useCurrentFrame();
  const showBot = frame >= 315; // "seu estoque responde no WhatsApp na hora" (f321)

  const waypoints: CursorWaypoint[] = [
    { frame: 18, x: 26, y: 40 },
    { frame: 145, x: 74, y: 46 },
    { frame: 255, x: 18, y: 84, click: true },
    { frame: 330, x: 76, y: 56 },
    { frame: 410, x: 76, y: 66, click: true },
  ];

  return (
    <SceneFade durationInFrames={dur}>
      <AnalogSfx name="sub_pulse" from={6} volume={0.18} />
      <AnalogSfx name="velvet_air" from={312} volume={0.15} />
      <AnalogSfx name="kalimba_warm" from={394} volume={0.18} />

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: isVertical ? "90px 24px 230px" : "24px 120px 88px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: isVertical ? 1020 : 1380,
            display: "flex",
            flexDirection: "column",
            gap: isVertical ? 24 : 16,
          }}
        >
          <SceneHeader
            badge={showBot ? "BOT NO WHATSAPP 24H" : "PHONE CENTER"}
            title={
              showBot
                ? "Seu estoque responde no WhatsApp na hora."
                : "Pare de perder vendas procurando preço em tabelas."
            }
            accent={showBot ? "#34D399" : "#60A5FA"}
            isVertical={isVertical}
          />
          <LiquidGlassSlab
            imageSrc={staticFile(
              `brands/phonecenter/screens_clean/${showBot ? "assinar_whatsapp3d.png" : "assinar_hero.png"}`
            )}
            aspectRatio="1024 / 538"
            screenSwitchFrame={showBot ? 315 : 0}
            urlLabel={`${REAL_PLANS.realBaseUrl}/assinar`}
            waypoints={waypoints}
            accentGlow={showBot ? "rgba(16, 185, 129, 0.36)" : "rgba(59, 130, 246, 0.36)"}
            toastShow={frame >= 394}
            toastText="⚡ Estoque e preço respondidos em 2 segundos!"
            isVertical={isVertical}
          />
        </div>
      </AbsoluteFill>
    </SceneFade>
  );
};

// ============================================================================
// CENA 2: Apresentação (f496 -> f968 | dur 472) — logocnome.png -> DashboardTab
// ============================================================================
const Cena02Apresentacao: React.FC<{ isVertical: boolean; dur: number }> = ({ isVertical, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const showDash = frame >= 150; // "loja de celulares: estoque, vendas, assistência e fiscal"
  const logoSpring = spring({ frame: frame - 4, fps, config: APPLE_SPRING });

  const waypoints: CursorWaypoint[] = [
    { frame: 165, x: 45, y: 36 },
    { frame: 235, x: 9.5, y: 44, click: true },
    { frame: 280, x: 9.5, y: 23, click: true },
    { frame: 325, x: 9.5, y: 50, click: true },
    { frame: 375, x: 64, y: 42 },
  ];

  return (
    <SceneFade durationInFrames={dur}>
      <AnalogSfx name="velvet_air" from={4} volume={0.15} />
      <AnalogSfx name="kalimba_warm" from={150} volume={0.17} />

      {!showDash ? (
        <AbsoluteFill
          style={{
            justifyContent: "center",
            alignItems: "center",
            padding: isVertical ? "0 48px 180px" : "0 120px 60px",
          }}
        >
          <LiquidGlassCard
            highlightBorder
            accentGlow="rgba(59, 130, 246, 0.38)"
            style={{
              padding: isVertical ? "54px 44px" : "58px 76px",
              borderRadius: 36,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 26,
              maxWidth: isVertical ? 940 : 1060,
              opacity: logoSpring,
              transform: `scale(${interpolate(logoSpring, [0, 1], [0.9, 1])})`,
            }}
          >
            <PhoneCenterBrandBadge size={isVertical ? 94 : 104} />
            <div
              style={{
                fontFamily: FONTS.display,
                fontWeight: 700,
                fontSize: isVertical ? 38 : 36,
                color: "#E2E8F0",
                textAlign: "center",
              }}
            >
              O sistema completo para sua loja de celulares.
            </div>
          </LiquidGlassCard>
        </AbsoluteFill>
      ) : (
        <AbsoluteFill
          style={{
            justifyContent: "center",
            alignItems: "center",
            padding: isVertical ? "80px 24px 230px" : "24px 130px 88px",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: isVertical ? 1020 : 1320,
              display: "flex",
              flexDirection: "column",
              gap: isVertical ? 22 : 14,
            }}
          >
            <SceneHeader
              badge="DASHBOARD EM TEMPO REAL"
              title="Estoque, vendas, assistência e fiscal em um só lugar."
              accent="#38BDF8"
              isVertical={isVertical}
            />
            <LiquidGlassSlab
              imageSrc={staticFile("brands/phonecenter/screens_clean/dashboard.png")}
              aspectRatio="16 / 10"
              screenSwitchFrame={150}
              urlLabel={`${REAL_PLANS.realBaseUrl}/dashboard`}
              waypoints={waypoints}
              accentGlow="rgba(56, 189, 248, 0.36)"
              isVertical={isVertical}
            />
            <FeaturePillsRow
              isVertical={isVertical}
              items={[
                { label: "📱 Estoque", active: frame >= 231, color: "#60A5FA" },
                { label: "💰 Vendas", active: frame >= 278, color: "#34D399" },
                { label: "🔧 Assistência", active: frame >= 318, color: "#A78BFA" },
                { label: "🧾 Fiscal", active: frame >= 359, color: "#F472B6" },
              ]}
            />
          </div>
        </AbsoluteFill>
      )}
    </SceneFade>
  );
};

// ============================================================================
// CENA 3: Estoque por IMEI (f968 -> f1632 | dur 664) — AparelhosTab + EtiquetasTab
// ============================================================================
const Cena03Estoque: React.FC<{ isVertical: boolean; dur: number }> = ({ isVertical, dur }) => {
  const frame = useCurrentFrame();
  const showEtiquetas = frame >= 490; // "e imprima etiquetas na térmica ou em A4" (f1458)

  const waypoints: CursorWaypoint[] = [
    { frame: 12, x: 45, y: 48 },
    { frame: 88, x: 25, y: 31, click: true },  // "+ Novo Aparelho"
    { frame: 245, x: 35, y: 58 },              // capacidade, cor, saúde bateria
    { frame: 395, x: 42, y: 31, click: true }, // "Conferir Estoque"
    { frame: 515, x: 88, y: 28, click: true }, // "Gerar Etiquetas" on etiquetas.png
  ];

  return (
    <SceneFade durationInFrames={dur}>
      <AnalogSfx name="velvet_air" from={0} volume={0.14} />
      <AnalogSfx name="shutter_click" from={88} volume={0.15} />
      <AnalogSfx name="shutter_click" from={395} volume={0.15} />
      <AnalogSfx name="shutter_click" from={515} volume={0.16} />
      <AnalogSfx name="kalimba_warm" from={525} volume={0.17} />

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: isVertical ? "80px 24px 230px" : "24px 130px 88px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: isVertical ? 1020 : 1320,
            display: "flex",
            flexDirection: "column",
            gap: isVertical ? 22 : 14,
          }}
        >
          <SceneHeader
            badge={
              showEtiquetas
                ? "ETIQUETAS DE ESTOQUE • TÉRMICA & A4"
                : "ESTOQUE GERAL POR IMEI"
            }
            title={
              showEtiquetas
                ? "Imprima etiquetas na térmica ou em A4."
                : "Cada aparelho controlado por IMEI, cor e bateria."
            }
            accent={showEtiquetas ? "#06B6D4" : "#60A5FA"}
            isVertical={isVertical}
          />
          <LiquidGlassSlab
            imageSrc={staticFile(
              `brands/phonecenter/screens_clean/${showEtiquetas ? "etiquetas.png" : "aparelhos.png"}`
            )}
            aspectRatio="16 / 10"
            screenSwitchFrame={showEtiquetas ? 490 : 0}
            urlLabel={`${REAL_PLANS.realBaseUrl}/${showEtiquetas ? "etiquetas" : "aparelhos"}`}
            waypoints={waypoints}
            accentGlow={showEtiquetas ? "rgba(6, 182, 212, 0.36)" : "rgba(96, 165, 250, 0.36)"}
            toastShow={frame >= 400}
            toastText={
              showEtiquetas
                ? "🏷️ Etiquetas térmicas (rolo) e A4 com código de barras e IMEI!"
                : "📷 Conferência de Estoque pela câmera e scanner!"
            }
            isVertical={isVertical}
          />
        </div>
      </AbsoluteFill>
    </SceneFade>
  );
};

// ============================================================================
// CENA 4: Vendas e PDV (f1632 -> f2456 | dur 824) — VendasTab + Fiscal Focus NFe
// ============================================================================
const Cena04PDV: React.FC<{ isVertical: boolean; dur: number }> = ({ isVertical, dur }) => {
  const frame = useCurrentFrame();
  const showFiscal = frame >= 565; // "emita NFC-e ou NF-e" (f2199)

  const waypoints: CursorWaypoint[] = [
    { frame: 15, x: 42, y: 42 },
    { frame: 70, x: 60, y: 16, click: true },  // "+ Nova Venda"
    { frame: 230, x: 76, y: 42 },              // lucro líquido & trade-in
    { frame: 375, x: 52, y: 24, click: true }, // venda por texto/áudio IA
    { frame: 595, x: 93, y: 39, click: true }, // "Ativar Emissão" Focus NFe
  ];

  let toastText = "💰 Lucro líquido calculado automaticamente no PDV";
  if (frame >= 695) toastText = "📄 NFC-e / NF-e emitida e Recibo PDF enviado no WhatsApp!";
  else if (frame >= 585) toastText = "🧾 Emissão Fiscal Focus NFe (NFC-e e NF-e)";
  else if (frame >= 375) toastText = "🎙️ Registro de venda por texto ou áudio com IA";
  else if (frame >= 220) toastText = "🔄 Trade-in: aparelho do cliente entra direto no estoque";

  return (
    <SceneFade durationInFrames={dur}>
      <AnalogSfx name="velvet_air" from={0} volume={0.14} />
      <AnalogSfx name="shutter_click" from={70} volume={0.15} />
      <AnalogSfx name="wood_tock" from={375} volume={0.15} />
      <AnalogSfx name="shutter_click" from={595} volume={0.16} />
      <AnalogSfx name="kalimba_warm" from={695} volume={0.18} />

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: isVertical ? "80px 24px 230px" : "24px 130px 88px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: isVertical ? 1020 : 1320,
            display: "flex",
            flexDirection: "column",
            gap: isVertical ? 22 : 14,
          }}
        >
          <SceneHeader
            badge={
              showFiscal
                ? "EMISSÃO FISCAL • FOCUS NFE & RECIBO PDF"
                : "PDV INTELIGENTE • LUCRO LÍQUIDO & IA"
            }
            title={
              showFiscal
                ? "Emita NFC-e ou NF-e e envie o recibo no WhatsApp."
                : "Lucro líquido na hora, trade-in e venda por IA."
            }
            accent={showFiscal ? "#EC4899" : "#34D399"}
            isVertical={isVertical}
          />
          <LiquidGlassSlab
            imageSrc={staticFile(
              `brands/phonecenter/screens_clean/${showFiscal ? "fiscal.png" : "vendas.png"}`
            )}
            aspectRatio="16 / 10"
            screenSwitchFrame={showFiscal ? 565 : 0}
            urlLabel={`${REAL_PLANS.realBaseUrl}/${showFiscal ? "configuracoes • Fiscal" : "vendas"}`}
            waypoints={waypoints}
            accentGlow={showFiscal ? "rgba(236, 72, 153, 0.36)" : "rgba(52, 211, 153, 0.36)"}
            toastShow={frame >= 78}
            toastText={toastText}
            isVertical={isVertical}
          />
        </div>
      </AbsoluteFill>
    </SceneFade>
  );
};

// ============================================================================
// CENA 5: Bot do WhatsApp (f2456 -> f3177 | dur 721) — ConfiguracoesTab + Comandos Reais
// ============================================================================
const Cena05WhatsAppBot: React.FC<{ isVertical: boolean; dur: number }> = ({ isVertical, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const msg1 = frame >= 85;  // "!estoque / !vender / !cadastrar / !os"
  const msg2 = frame >= 340; // "vendi o 13 pro pro Lucas por 2500"
  const msg3 = frame >= 490; // "foto da etiqueta que a IA lê para você"

  const waypoints: CursorWaypoint[] = [
    { frame: 12, x: 46, y: 62 },
    { frame: 85, x: 85, y: 74, click: true }, // "+ Adicionar & Vincular ao Bot"
    { frame: 340, x: 64, y: 58 },
  ];

  return (
    <SceneFade durationInFrames={dur}>
      <AnalogSfx name="velvet_air" from={0} volume={0.14} />
      <AnalogSfx name="shutter_click" from={85} volume={0.15} />
      <AnalogSfx name="kalimba_warm" from={344} volume={0.17} />
      <AnalogSfx name="kalimba_warm" from={494} volume={0.18} />

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: isVertical ? "74px 24px 225px" : "24px 86px 88px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: isVertical ? 1020 : 1560,
            display: "flex",
            flexDirection: "column",
            gap: isVertical ? 20 : 16,
          }}
        >
          <SceneHeader
            badge="BOT NO WHATSAPP 24H NA NUVEM"
            title="Consulte estoque, venda falando natural ou por foto da etiqueta."
            accent="#34D399"
            isVertical={isVertical}
          />

          <div
            style={{
              display: "flex",
              flexDirection: isVertical ? "column" : "row",
              gap: isVertical ? 18 : 24,
              alignItems: "center",
            }}
          >
            <div style={{ flex: 1.35, width: "100%" }}>
              <LiquidGlassSlab
                imageSrc={staticFile("brands/phonecenter/screens_clean/whatsapp_bot.png")}
                aspectRatio="16 / 10"
                urlLabel={`${REAL_PLANS.realBaseUrl}/configuracoes`}
                waypoints={waypoints}
                accentGlow="rgba(16, 185, 129, 0.38)"
                toastShow={msg1}
                toastText="✓ Copiloto WhatsApp ativo 24h na nuvem"
                isVertical={isVertical}
              />
            </div>

            <LiquidGlassCard
              highlightBorder
              borderColor="rgba(52, 211, 153, 0.45)"
              accentGlow="rgba(16, 185, 129, 0.22)"
              style={{
                flex: 0.95,
                width: "100%",
                padding: isVertical ? "20px 22px" : "22px 22px",
                borderRadius: 26,
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div style={{ fontFamily: FONTS.mono, fontWeight: 700, fontSize: 15, color: "#34D399" }}>
                💬 COMANDOS REAIS DO BOT NO WHATSAPP
              </div>

              {msg1 && (
                <div
                  style={{
                    padding: "11px 15px",
                    borderRadius: 15,
                    backgroundColor: "rgba(30, 41, 59, 0.85)",
                    border: "1px solid rgba(52, 211, 153, 0.35)",
                    fontFamily: FONTS.mono,
                    fontSize: isVertical ? 18 : 15,
                    color: "#A7F3D0",
                    opacity: spring({ frame: frame - 85, fps, config: APPLE_SPRING }),
                  }}
                >
                  !estoque • !vender • !cadastrar • !os
                </div>
              )}

              {msg2 && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    opacity: spring({ frame: frame - 340, fps, config: APPLE_SPRING }),
                  }}
                >
                  <div
                    style={{
                      alignSelf: "flex-end",
                      padding: "10px 15px",
                      borderRadius: 15,
                      backgroundColor: "#005C4B",
                      fontFamily: FONTS.sans,
                      fontSize: isVertical ? 19 : 16,
                      color: "#FFFFFF",
                    }}
                  >
                    &ldquo;vendi o 13 pro pro Lucas por 2500&rdquo;
                  </div>
                  <div
                    style={{
                      alignSelf: "flex-start",
                      padding: "10px 15px",
                      borderRadius: 15,
                      backgroundColor: "#1E2A32",
                      border: "1px solid rgba(52, 211, 153, 0.4)",
                      fontFamily: FONTS.sans,
                      fontSize: isVertical ? 18 : 15,
                      color: "#F8FAFC",
                    }}
                  >
                    <strong style={{ color: "#34D399" }}>🤖 Bot:</strong> Venda registrada no PDV e aparelho baixado do estoque!
                  </div>
                </div>
              )}

              {msg3 && (
                <div
                  style={{
                    padding: "11px 15px",
                    borderRadius: 15,
                    backgroundColor: "rgba(37, 99, 235, 0.24)",
                    border: "1px solid rgba(96, 165, 250, 0.48)",
                    fontFamily: FONTS.sans,
                    fontSize: isVertical ? 18 : 15,
                    color: "#FFFFFF",
                    opacity: spring({ frame: frame - 490, fps, config: APPLE_SPRING }),
                  }}
                >
                  <strong style={{ color: "#93C5FD" }}>📷 Foto da Etiqueta (OCR IA):</strong> Modelo, IMEI, cor e capacidade cadastrados na hora!
                </div>
              )}
            </LiquidGlassCard>
          </div>
        </div>
      </AbsoluteFill>
    </SceneFade>
  );
};

// ============================================================================
// CENA 6: Atacado e fiado (f3177 -> f3680 | dur 503) — AtacadoTab
// ============================================================================
const Cena06Atacado: React.FC<{ isVertical: boolean; dur: number }> = ({ isVertical, dur }) => {
  const frame = useCurrentFrame();

  const waypoints: CursorWaypoint[] = [
    { frame: 14, x: 40, y: 38 },
    { frame: 110, x: 53, y: 25, click: true }, // "+ Nova Venda Atacado"
    { frame: 310, x: 72, y: 44, click: true }, // Abatimento / Fiado
  ];

  return (
    <SceneFade durationInFrames={dur}>
      <AnalogSfx name="velvet_air" from={0} volume={0.14} />
      <AnalogSfx name="shutter_click" from={110} volume={0.15} />
      <AnalogSfx name="kalimba_warm" from={312} volume={0.17} />

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: isVertical ? "80px 24px 230px" : "24px 130px 88px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: isVertical ? 1020 : 1320,
            display: "flex",
            flexDirection: "column",
            gap: isVertical ? 22 : 14,
          }}
        >
          <SceneHeader
            badge="ATACADO & CONTROLE DE FIADO"
            title="Venda em lote, saldo devedor e extrato no WhatsApp."
            accent="#F59E0B"
            isVertical={isVertical}
          />
          <LiquidGlassSlab
            imageSrc={staticFile("brands/phonecenter/screens_clean/atacado.png")}
            aspectRatio="16 / 10"
            urlLabel={`${REAL_PLANS.realBaseUrl}/atacado`}
            waypoints={waypoints}
            accentGlow="rgba(245, 158, 11, 0.36)"
            toastShow={frame >= 312}
            toastText="✓ Abatimento registrado • Extrato enviado no WhatsApp!"
            isVertical={isVertical}
          />
          <FeaturePillsRow
            isVertical={isVertical}
            items={[
              { label: "📦 Venda em Lote", active: frame >= 20, color: "#F59E0B" },
              { label: "💳 Baixa de Fiado (!abater / !saldo)", active: frame >= 150, color: "#34D399" },
              { label: "📲 Extrato Automático WhatsApp", active: frame >= 340, color: "#38BDF8" },
            ]}
          />
        </div>
      </AbsoluteFill>
    </SceneFade>
  );
};

// ============================================================================
// CENA 7: Assistência e clientes (f3680 -> f4100 | dur 420) — OS, Peças, Clientes, Garantias
// ============================================================================
const Cena07Assistencia: React.FC<{ isVertical: boolean; dur: number }> = ({ isVertical, dur }) => {
  const frame = useCurrentFrame();

  let screenFile = "os.png";
  let aspectRatio = "16 / 10";
  let screenSwitchFrame = 0;
  let urlPath = "/os";
  let badge = "ORDENS DE SERVIÇO";
  let accent = "#A78BFA";

  if (frame >= 225) {
    screenFile = "garantias.png";
    aspectRatio = "1024 / 538";
    screenSwitchFrame = 225;
    urlPath = "/garantias";
    badge = "CONTROLE DE GARANTIAS";
    accent = "#34D399";
  } else if (frame >= 155) {
    screenFile = "clientes.png";
    aspectRatio = "1024 / 538";
    screenSwitchFrame = 155;
    urlPath = "/clientes";
    badge = "HISTÓRICO DE CLIENTES";
    accent = "#38BDF8";
  } else if (frame >= 80) {
    screenFile = "pecas.png";
    aspectRatio = "1024 / 538";
    screenSwitchFrame = 80;
    urlPath = "/pecas";
    badge = "ESTOQUE DE PEÇAS";
    accent = "#F59E0B";
  }

  const waypoints: CursorWaypoint[] = [
    { frame: 10, x: 32, y: 18, click: true },
    { frame: 80, x: 9.5, y: 74, click: true },
    { frame: 155, x: 9.5, y: 55, click: true },
    { frame: 225, x: 52, y: 38, click: true },
  ];

  return (
    <SceneFade durationInFrames={dur}>
      <AnalogSfx name="velvet_air" from={0} volume={0.13} />
      <AnalogSfx name="wood_tock" from={80} volume={0.14} />
      <AnalogSfx name="wood_tock" from={155} volume={0.14} />
      <AnalogSfx name="kalimba_warm" from={225} volume={0.16} />

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: isVertical ? "80px 24px 230px" : "24px 130px 88px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: isVertical ? 1020 : 1340,
            display: "flex",
            flexDirection: "column",
            gap: isVertical ? 22 : 14,
          }}
        >
          <SceneHeader
            badge={badge}
            title="OS, peças, clientes e garantias no mesmo sistema."
            accent={accent}
            isVertical={isVertical}
          />
          <LiquidGlassSlab
            imageSrc={staticFile(`brands/phonecenter/screens_clean/${screenFile}`)}
            aspectRatio={aspectRatio}
            screenSwitchFrame={screenSwitchFrame}
            urlLabel={`${REAL_PLANS.realBaseUrl}${urlPath}`}
            waypoints={waypoints}
            accentGlow={`${accent}44`}
            isVertical={isVertical}
          />
          <FeaturePillsRow
            isVertical={isVertical}
            items={[
              { label: "🔧 OS", active: screenFile === "os.png", color: "#A78BFA" },
              { label: "🧩 Peças", active: screenFile === "pecas.png", color: "#F59E0B" },
              { label: "👥 Clientes", active: screenFile === "clientes.png", color: "#38BDF8" },
              { label: "🛡️ Garantias", active: screenFile === "garantias.png", color: "#34D399" },
            ]}
          />
        </div>
      </AbsoluteFill>
    </SceneFade>
  );
};

// ============================================================================
// CENA 8: Taxas e upgrade (f4100 -> f4634 | dur 534) — TaxasMaquininha + CalculadoraUpgrade
// ============================================================================
const Cena08TaxasUpgrade: React.FC<{ isVertical: boolean; dur: number }> = ({ isVertical, dur }) => {
  const frame = useCurrentFrame();
  const showUpgrade = frame >= 280; // "E avalie o usado dele na troca..." (f4384)

  const waypoints: CursorWaypoint[] = [
    { frame: 18, x: 46, y: 24 },
    { frame: 155, x: 78, y: 54, click: true }, // "Copiar WhatsApp" on taxas_maquininha.png
    { frame: 310, x: 76, y: 22 },
    { frame: 405, x: 76, y: 20, click: true }, // "Copiar Link" / "Abrir Página" on calculadora_upgrade.png
  ];

  return (
    <SceneFade durationInFrames={dur}>
      <AnalogSfx name="velvet_air" from={0} volume={0.14} />
      <AnalogSfx name="shutter_click" from={155} volume={0.16} />
      <AnalogSfx name="shutter_click" from={405} volume={0.16} />
      <AnalogSfx name="kalimba_warm" from={415} volume={0.17} />

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: isVertical ? "80px 24px 230px" : "24px 120px 88px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: isVertical ? 1020 : 1380,
            display: "flex",
            flexDirection: "column",
            gap: isVertical ? 22 : 14,
          }}
        >
          <SceneHeader
            badge={
              showUpgrade
                ? "CALCULADORA UPGRADE & LINKS PÚBLICOS"
                : "SIMULADOR DE TAXAS • 1X A 24X"
            }
            title={
              showUpgrade
                ? "Avalie o usado na troca com links públicos de upgrade."
                : "Simule de 1x a 24x e copie direto para o WhatsApp."
            }
            accent={showUpgrade ? "#34D399" : "#38BDF8"}
            isVertical={isVertical}
          />
          <LiquidGlassSlab
            imageSrc={staticFile(
              `brands/phonecenter/screens_clean/${showUpgrade ? "calculadora_upgrade.png" : "taxas_maquininha.png"}`
            )}
            aspectRatio="1024 / 538"
            screenSwitchFrame={showUpgrade ? 280 : 0}
            urlLabel={`${REAL_PLANS.realBaseUrl}/${showUpgrade ? "calculadora-upgrade" : "taxas-maquininha"}`}
            waypoints={waypoints}
            accentGlow={showUpgrade ? "rgba(52, 211, 153, 0.36)" : "rgba(56, 189, 248, 0.36)"}
            toastShow={showUpgrade ? frame >= 408 : frame >= 160}
            toastText={
              showUpgrade
                ? "🔗 Link público de avaliação & coleta de motoboy pronto!"
                : "📲 Simulação 1x a 24x copiada para o WhatsApp!"
            }
            isVertical={isVertical}
          />
        </div>
      </AbsoluteFill>
    </SceneFade>
  );
};

// ============================================================================
// CENA 9: Planos e teste grátis (f4634 -> f5543 | dur 909) — /assinar Planos + MercadoPhone
// ============================================================================
const Cena09Planos: React.FC<{ isVertical: boolean; dur: number }> = ({ isVertical, dur }) => {
  const frame = useCurrentFrame();
  const showImport = frame >= 650; // "Vem do MercadoPhone? Importamos seu estoque com prévia." (f5289)

  const waypoints: CursorWaypoint[] = [
    { frame: 25, x: 50, y: 22 },
    { frame: 160, x: 56, y: 22, click: true }, // Toggle Mensal / Trimestral / Anual
    { frame: 330, x: 25, y: 50, click: true }, // Plano Entrada R$ 99,90/mês
    { frame: 510, x: 50, y: 64 },              // Usuários sem limite
    { frame: 740, x: 55, y: 39, click: true }, // "↓ Importar" MercadoPhone on aparelhos.png
  ];

  return (
    <SceneFade durationInFrames={dur}>
      <AnalogSfx name="velvet_air" from={0} volume={0.14} />
      <AnalogSfx name="wood_tock" from={160} volume={0.15} />
      <AnalogSfx name="kalimba_warm" from={330} volume={0.18} />
      <AnalogSfx name="shutter_click" from={740} volume={0.16} />

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: isVertical ? "80px 24px 230px" : "24px 120px 88px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: isVertical ? 1020 : 1380,
            display: "flex",
            flexDirection: "column",
            gap: isVertical ? 20 : 14,
          }}
        >
          <SceneHeader
            badge={
              showImport
                ? "MIGRAÇÃO MERCADOPHONE COM PRÉVIA"
                : `${REAL_PLANS.trialDays} DIAS GRÁTIS • SEM CARTÃO • SEM FIDELIDADE`
            }
            title={
              showImport
                ? "Vem do MercadoPhone? Importamos com prévia antes de gravar."
                : `Planos a partir de ${REAL_PLANS.entradaMensal}/mês • Usuários sem limite.`
            }
            accent={showImport ? "#34D399" : "#60A5FA"}
            isVertical={isVertical}
          />
          <LiquidGlassSlab
            imageSrc={staticFile(
              `brands/phonecenter/screens_clean/${showImport ? "aparelhos.png" : "assinar_planos.png"}`
            )}
            aspectRatio={showImport ? "16 / 10" : "1024 / 538"}
            screenSwitchFrame={showImport ? 650 : 0}
            urlLabel={`${REAL_PLANS.realBaseUrl}/${showImport ? "aparelhos • Importar" : "assinar#planos"}`}
            waypoints={waypoints}
            accentGlow={showImport ? "rgba(52, 211, 153, 0.36)" : "rgba(96, 165, 250, 0.36)"}
            toastShow={showImport ? frame >= 745 : frame >= 335}
            toastText={
              showImport
                ? "🔄 Estoque, clientes e histórico de vendas com prévia!"
                : `✓ Entrada ${REAL_PLANS.entradaMensal}/mês (${REAL_PLANS.entradaAnual}/mês no anual) • Usuários ∞`
            }
            isVertical={isVertical}
          />
        </div>
      </AbsoluteFill>
    </SceneFade>
  );
};

// ============================================================================
// CENA 10: Chamada para ação (f5543 -> f5861 | dur 318) — Logo + Criar Loja Grátis + URL Real
// ============================================================================
const Cena10CTA: React.FC<{ isVertical: boolean; dur: number }> = ({ isVertical, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = spring({ frame: frame - 8, fps, config: APPLE_SPRING });
  const clicked = frame >= 115; // "Crie sua loja grátis" (f5645)
  const btnPop = clicked ? spring({ frame: frame - 115, fps, config: APPLE_SPRING }) : 0;

  const waypoints: CursorWaypoint[] = [
    { frame: 20, x: 75, y: 88 },
    { frame: 115, x: isVertical ? 50 : 32, y: 74, click: true },
  ];

  return (
    <SceneFade durationInFrames={dur}>
      <AnalogSfx name="sub_pulse" from={6} volume={0.18} />
      <AnalogSfx name="shutter_click" from={115} volume={0.16} />
      <AnalogSfx name="retro_chime" from={122} volume={0.22} />

      <AbsoluteFill
        style={{
          justifyContent: isVertical ? "flex-end" : "center",
          alignItems: isVertical ? "center" : "flex-start",
          padding: isVertical ? "120px 52px 230px" : "60px 110px 90px",
        }}
      >
        <LiquidGlassCard
          highlightBorder
          accentGlow={`rgba(59, 130, 246, ${clicked ? 0.45 : 0.3})`}
          style={{
            position: "relative",
            width: "100%",
            maxWidth: isVertical ? 940 : 960,
            padding: isVertical ? "44px 36px" : "50px 56px",
            borderRadius: 36,
            display: "flex",
            flexDirection: "column",
            alignItems: isVertical ? "center" : "flex-start",
            textAlign: isVertical ? "center" : "left",
            gap: 22,
            opacity: cardIn,
            transform: `scale(${interpolate(cardIn, [0, 1], [0.93, 1])})`,
          }}
        >
          <PhoneCenterBrandBadge size={isVertical ? 76 : 74} />

          <div
            style={{
              fontFamily: FONTS.display,
              fontWeight: 800,
              fontSize: isVertical ? 58 : 62,
              lineHeight: 1.06,
              letterSpacing: "-0.035em",
              color: "#FFFFFF",
            }}
          >
            Crie sua loja grátis e{" "}
            <span
              style={{
                background: "linear-gradient(95deg, #60A5FA, #34D399)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              comece hoje.
            </span>
          </div>

          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: isVertical ? 25 : 23,
              color: "#CBD5E1",
            }}
          >
            {REAL_PLANS.trialDays} dias grátis • Sem cartão • Sem fidelidade • A partir de {REAL_PLANS.entradaMensal}/mês
          </div>

          <div
            style={{
              marginTop: 6,
              padding: isVertical ? "20px 42px" : "18px 42px",
              borderRadius: 20,
              background: clicked
                ? "linear-gradient(95deg, #10B981 0%, #0EA5E9 100%)"
                : "linear-gradient(95deg, #2563EB 0%, #4F46E5 55%, #0EA5E9 100%)",
              boxShadow: clicked
                ? "0 18px 52px rgba(16, 185, 129, 0.55)"
                : "0 18px 48px rgba(37, 99, 235, 0.5)",
              fontFamily: FONTS.display,
              fontWeight: 800,
              fontSize: isVertical ? 30 : 28,
              color: "#FFFFFF",
              transform: `scale(${1 + 0.05 * btnPop})`,
            }}
          >
            {clicked ? "✓ Loja Grátis Liberada!" : "Criar Loja Grátis →"}
          </div>

          <div
            style={{
              padding: "8px 18px",
              borderRadius: 999,
              backgroundColor: "rgba(15, 23, 42, 0.86)",
              border: "1px solid rgba(147, 197, 253, 0.35)",
              fontFamily: FONTS.mono,
              fontWeight: 700,
              fontSize: isVertical ? 23 : 21,
              color: "#93C5FD",
            }}
          >
            https://{REAL_PLANS.realUrl}
          </div>

          <InteractiveCursor waypoints={waypoints} />
        </LiquidGlassCard>
      </AbsoluteFill>
    </SceneFade>
  );
};

// ============================================================================
// MAIN 10-SCENE COMPOSITION (~97.7s / 5861 frames @ 60fps)
// ============================================================================
export const PhoneCenter10Cenas: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isVertical = height > width;

  // Sculpted 3D iPhone 16 Pro Titanium shines cleanly on Finale (Cena 10) and subtly orbits behind scenes
  const heroPresence =
    frame >= 5543
      ? interpolate(frame, [5543, 5588], [0.25, 0.98], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0.25;

  const accentHex =
    frame >= 2456 && frame < 3177
      ? "#10b981"
      : frame >= 3177 && frame < 3680
        ? "#f59e0b"
        : frame >= 4100 && frame < 4634
          ? "#06b6d4"
          : "#3b82f6";

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#04070F",
        backgroundImage:
          "radial-gradient(circle at 18% 15%, rgba(37, 99, 235, 0.24) 0%, transparent 48%), radial-gradient(circle at 82% 82%, rgba(99, 102, 241, 0.18) 0%, transparent 50%), radial-gradient(circle at 50% 50%, rgba(15, 23, 42, 0.9) 0%, #04070F 100%)",
        overflow: "hidden",
      }}
    >
      {/* Mastered PT-BR Neural Voiceover (-14 LUFS) */}
      <Audio
        src={staticFile("projects/phonecenter_10cenas/voice_neural.mp3")}
        volume={1.0}
      />

      {/* Custom 48kHz Stereo Keynote Ambient-Tech Underscore */}
      <Audio
        src={staticFile("projects/phonecenter_10cenas/keynote_bgm.wav")}
        volume={0.19}
      />

      {/* Sculpted 3D iPhone 16 Pro Titanium + Liquid Glass Orbitals (100% Real PhoneCenter Data) */}
      <IPhone16ProStage
        heroPresence={heroPresence}
        accentHex={accentHex}
        brandName="PhoneCenter"
        brandSubtitle="Gestão Inteligente"
        brandInitials="PC"
        primaryMetricLabel="Plano Entrada • Sem Fidelidade"
        primaryMetricValue={REAL_PLANS.entradaMensal}
        ctaLabel="Criar Loja Grátis"
        filterPills={["Estoque IMEI", "PDV & Lucro", "WhatsApp Bot"]}
        miniKpis={[
          { title: "TESTE GRÁTIS", value: "7 DIAS" },
          { title: "USUÁRIOS", value: "ILIMITADOS" },
        ]}
        featureRows={[
          { name: "Bot WhatsApp 24h", sub: "!estoque • !vender • IA natural", tag: "ONLINE" },
          { name: "Estoque por IMEI", sub: "Câmera • Etiquetas térmica & A4", tag: "ATIVO" },
          { name: "PDV, OS & Fiscal", sub: "Trade-in • NFC-e / NF-e • Recibo", tag: "INCLUSO" },
        ]}
        dockLabels={["Painel", "PDV", "Estoque", "Taxas"]}
      />

      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at center, transparent 54%, rgba(2, 6, 18, 0.64) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* 10 Grounded Real-UI Scenes synced to exact voice timestamps */}
      <Sequence from={0} durationInFrames={496}>
        <Cena01Gancho isVertical={isVertical} dur={496} />
      </Sequence>
      <Sequence from={496} durationInFrames={472}>
        <Cena02Apresentacao isVertical={isVertical} dur={472} />
      </Sequence>
      <Sequence from={968} durationInFrames={664}>
        <Cena03Estoque isVertical={isVertical} dur={664} />
      </Sequence>
      <Sequence from={1632} durationInFrames={824}>
        <Cena04PDV isVertical={isVertical} dur={824} />
      </Sequence>
      <Sequence from={2456} durationInFrames={721}>
        <Cena05WhatsAppBot isVertical={isVertical} dur={721} />
      </Sequence>
      <Sequence from={3177} durationInFrames={503}>
        <Cena06Atacado isVertical={isVertical} dur={503} />
      </Sequence>
      <Sequence from={3680} durationInFrames={420}>
        <Cena07Assistencia isVertical={isVertical} dur={420} />
      </Sequence>
      <Sequence from={4100} durationInFrames={534}>
        <Cena08TaxasUpgrade isVertical={isVertical} dur={534} />
      </Sequence>
      <Sequence from={4634} durationInFrames={909}>
        <Cena09Planos isVertical={isVertical} dur={909} />
      </Sequence>
      <Sequence from={5543} durationInFrames={318}>
        <Cena10CTA isVertical={isVertical} dur={318} />
      </Sequence>

      {/* Word-by-Word Synced PT-BR Subtitles */}
      <SyncedSubtitleBar isVertical={isVertical} />
    </AbsoluteFill>
  );
};
