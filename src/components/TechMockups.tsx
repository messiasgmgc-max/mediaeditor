import React from "react";
import {
  Easing,
  OffthreadVideo,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FONTS, SPRING_BOUNCY, SPRING_SNAPPY, StudioTheme } from "../theme";

/**
 * Top progress pill & bar (huge retention booster for tutorials).
 */
export const StepBanner: React.FC<{
  stepNumber: number;
  totalSteps: number;
  label: string;
  theme: StudioTheme;
}> = ({ stepNumber, totalSteps, label, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: SPRING_SNAPPY });

  return (
    <div
      style={{
        position: "absolute",
        top: 135,
        left: 60,
        right: 60,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
        zIndex: 40,
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [-24, 0])}px)`,
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          padding: "10px 24px",
          borderRadius: 999,
          backgroundColor: "rgba(15, 20, 34, 0.88)",
          border: `2px solid ${theme.accent}`,
          boxShadow: `0 10px 30px rgba(0,0,0,0.45), 0 0 24px ${theme.accent}33`,
        }}
      >
        <span
          style={{
            fontFamily: FONTS.mono,
            fontWeight: 700,
            fontSize: 22,
            color: theme.highlight,
            letterSpacing: "0.06em",
          }}
        >
          PASSO {stepNumber}/{totalSteps}
        </span>
        <span style={{ color: "rgba(255,255,255,0.28)" }}>•</span>
        <span
          style={{
            fontFamily: FONTS.sans,
            fontWeight: 800,
            fontSize: 22,
            color: "#FFFFFF",
            letterSpacing: "0.03em",
            textTransform: "uppercase",
          }}
        >
          {label}
        </span>
      </div>

      {/* Step progress dots */}
      <div style={{ display: "flex", gap: 10 }}>
        {Array.from({ length: totalSteps }).map((_, i) => {
          const active = i + 1 === stepNumber;
          const done = i + 1 < stepNumber;
          return (
            <div
              key={i}
              style={{
                width: active ? 46 : 16,
                height: 8,
                borderRadius: 999,
                backgroundColor: active
                  ? theme.highlight
                  : done
                    ? theme.accent
                    : "rgba(255,255,255,0.2)",
                boxShadow: active ? `0 0 14px ${theme.highlight}88` : "none",
              }}
            />
          );
        })}
      </div>
    </div>
  );
};

/**
 * Animated PC <-> Wi-Fi <-> Tablet wireless second-monitor architecture diagram.
 */
export const WirelessMonitorDiagram: React.FC<{
  theme: StudioTheme;
  pcLabel?: string;
  tabletLabel?: string;
  badgeText?: string;
}> = ({
  theme,
  pcLabel = "SEU PC (APOLLO)",
  tabletLabel = "TABLET (ARTEMIS)",
  badgeText = "TELA VIRTUAL SEM FIO",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pcIn = spring({ frame: frame - 4, fps, config: SPRING_BOUNCY });
  const linkIn = spring({ frame: frame - 16, fps, config: SPRING_SNAPPY });
  const tabIn = spring({ frame: frame - 24, fps, config: SPRING_BOUNCY });

  const pulse = (frame % 45) / 45;
  const floatA = Math.sin(frame / 20) * 5;
  const floatB = Math.cos(frame / 22) * 5;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 36,
        width: "100%",
      }}
    >
      {/* PC Monitor Card */}
      <div
        style={{
          width: 780,
          backgroundColor: theme.cardBg,
          border: `3px solid ${theme.accent}`,
          borderRadius: 28,
          padding: "28px 34px",
          boxShadow: `0 24px 60px rgba(0,0,0,0.5), 0 0 36px ${theme.accent}33`,
          opacity: pcIn,
          transform: `translateY(${interpolate(pcIn, [0, 1], [-40, 0]) + floatA}px) scale(${interpolate(pcIn, [0, 1], [0.86, 1])})`,
          display: "flex",
          alignItems: "center",
          gap: 28,
        }}
      >
        <div
          style={{
            width: 118,
            height: 86,
            borderRadius: 16,
            border: `4px solid ${theme.accent}`,
            background: `linear-gradient(135deg, ${theme.accent}44, ${theme.bgSecondary})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: FONTS.mono,
            fontWeight: 700,
            fontSize: 28,
            color: "#FFFFFF",
          }}
        >
          PC 1
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div
            style={{
              fontFamily: FONTS.mono,
              fontWeight: 700,
              fontSize: 22,
              color: theme.accent,
            }}
          >
            SERVIDOR (HOST)
          </div>
          <div
            style={{
              fontFamily: FONTS.display,
              fontWeight: 700,
              fontSize: 38,
              color: "#FFFFFF",
            }}
          >
            {pcLabel}
          </div>
        </div>
      </div>

      {/* Animated Wireless Signal Connector */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
          opacity: linkIn,
        }}
      >
        <div
          style={{
            position: "relative",
            width: 8,
            height: 92,
            borderRadius: 999,
            backgroundColor: "rgba(255,255,255,0.14)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: `${pulse * 100 - 30}%`,
              height: 44,
              borderRadius: 999,
              background: `linear-gradient(to bottom, transparent, ${theme.highlight}, transparent)`,
              boxShadow: `0 0 18px ${theme.highlight}`,
            }}
          />
        </div>
        <div
          style={{
            padding: "8px 22px",
            borderRadius: 999,
            backgroundColor: `${theme.highlight}22`,
            border: `2px solid ${theme.highlight}`,
            fontFamily: FONTS.mono,
            fontWeight: 700,
            fontSize: 22,
            color: theme.highlight,
            letterSpacing: "0.06em",
          }}
        >
          ⚡ {badgeText}
        </div>
        <div
          style={{
            position: "relative",
            width: 8,
            height: 54,
            borderRadius: 999,
            backgroundColor: "rgba(255,255,255,0.14)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: `${((pulse + 0.45) % 1) * 100 - 30}%`,
              height: 36,
              borderRadius: 999,
              background: `linear-gradient(to bottom, transparent, ${theme.success}, transparent)`,
            }}
          />
        </div>
      </div>

      {/* Tablet Client Card */}
      <div
        style={{
          width: 780,
          backgroundColor: theme.cardBg,
          border: `3px solid ${theme.success}`,
          borderRadius: 28,
          padding: "28px 34px",
          boxShadow: `0 24px 60px rgba(0,0,0,0.5), 0 0 36px ${theme.success}33`,
          opacity: tabIn,
          transform: `translateY(${interpolate(tabIn, [0, 1], [40, 0]) + floatB}px) scale(${interpolate(tabIn, [0, 1], [0.86, 1])})`,
          display: "flex",
          alignItems: "center",
          gap: 28,
        }}
      >
        <div
          style={{
            width: 118,
            height: 86,
            borderRadius: 16,
            border: `4px solid ${theme.success}`,
            background: `linear-gradient(135deg, ${theme.success}44, ${theme.bgSecondary})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: FONTS.mono,
            fontWeight: 700,
            fontSize: 28,
            color: "#FFFFFF",
          }}
        >
          TELA 2
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div
            style={{
              fontFamily: FONTS.mono,
              fontWeight: 700,
              fontSize: 22,
              color: theme.success,
            }}
          >
            CLIENTE (ANDROID)
          </div>
          <div
            style={{
              fontFamily: FONTS.display,
              fontWeight: 700,
              fontSize: 38,
              color: "#FFFFFF",
            }}
          >
            {tabletLabel}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Animated GitHub Releases browser window with moving cursor clicking the download asset.
 */
export const GitHubReleaseMockup: React.FC<{
  theme: StudioTheme;
  repo: string;
  version: string;
  assets: Array<{ name: string; size: string; target?: boolean }>;
  clickAtFrame?: number;
  toastText?: string;
}> = ({
  theme,
  repo,
  version,
  assets,
  clickAtFrame = 42,
  toastText = "Download concluído ✓",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: SPRING_BOUNCY });
  const cursorMove = interpolate(frame, [10, clickAtFrame - 4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const clicked = frame >= clickAtFrame;
  const clickBounce = clicked
    ? spring({ frame: frame - clickAtFrame, fps, config: SPRING_SNAPPY })
    : 0;
  const toastEnter = clicked
    ? spring({ frame: frame - (clickAtFrame + 8), fps, config: SPRING_BOUNCY })
    : 0;

  const targetIdx = Math.max(
    0,
    assets.findIndex((a) => a.target)
  );

  const cursorX = interpolate(cursorMove, [0, 1], [680, 340]);
  const cursorY = interpolate(cursorMove, [0, 1], [480, 225 + targetIdx * 84]);

  return (
    <div
      style={{
        position: "relative",
        width: 920,
        backgroundColor: "#0D1117",
        border: `2px solid rgba(255,255,255,0.18)`,
        borderRadius: 26,
        overflow: "hidden",
        boxShadow: `0 30px 80px rgba(0,0,0,0.65), 0 0 40px ${theme.accent}25`,
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [60, 0])}px) scale(${interpolate(enter, [0, 1], [0.9, 1])})`,
      }}
    >
      {/* Browser top bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "18px 24px",
          backgroundColor: "#161B22",
          borderBottom: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        <span style={{ width: 14, height: 14, borderRadius: "50%", backgroundColor: "#FF5F56" }} />
        <span style={{ width: 14, height: 14, borderRadius: "50%", backgroundColor: "#FFBD2E" }} />
        <span style={{ width: 14, height: 14, borderRadius: "50%", backgroundColor: "#27C93F" }} />
        <div
          style={{
            marginLeft: 14,
            flex: 1,
            padding: "8px 18px",
            borderRadius: 10,
            backgroundColor: "#0D1117",
            fontFamily: FONTS.mono,
            fontSize: 20,
            color: "#8B949E",
            overflow: "hidden",
            whiteSpace: "nowrap",
          }}
        >
          github.com/{repo}/releases
        </div>
      </div>

      {/* Release header */}
      <div style={{ padding: "28px 32px 34px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
          <span
            style={{
              fontFamily: FONTS.display,
              fontWeight: 700,
              fontSize: 40,
              color: "#F0F6FC",
            }}
          >
            {version}
          </span>
          <span
            style={{
              padding: "6px 16px",
              borderRadius: 999,
              border: "2px solid #238636",
              backgroundColor: "rgba(35, 134, 54, 0.22)",
              color: "#3FB950",
              fontFamily: FONTS.mono,
              fontWeight: 700,
              fontSize: 20,
            }}
          >
            Latest
          </span>
        </div>

        <div
          style={{
            fontFamily: FONTS.sans,
            fontWeight: 700,
            fontSize: 22,
            color: "#8B949E",
            marginBottom: 14,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          Assets
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {assets.map((asset, i) => {
            const isHighlighted = asset.target && cursorMove > 0.85;
            return (
              <div
                key={asset.name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "18px 22px",
                  borderRadius: 14,
                  backgroundColor: isHighlighted
                    ? `${theme.accent}28`
                    : "#161B22",
                  border: isHighlighted
                    ? `2px solid ${theme.highlight}`
                    : "1px solid rgba(255,255,255,0.1)",
                  transform:
                    asset.target && clicked
                      ? `scale(${1 - 0.03 * (1 - clickBounce)})`
                      : "scale(1)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <span style={{ fontSize: 26 }}>{asset.target ? "📦" : "📄"}</span>
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontWeight: asset.target ? 700 : 500,
                      fontSize: 24,
                      color: asset.target ? theme.highlight : "#58A6FF",
                    }}
                  >
                    {asset.name}
                  </span>
                </div>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 20,
                    color: "#8B949E",
                  }}
                >
                  {asset.size}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Download toast */}
      {toastEnter > 0.01 && (
        <div
          style={{
            position: "absolute",
            top: 82,
            right: 24,
            padding: "16px 24px",
            borderRadius: 16,
            backgroundColor: "#14261D",
            border: `2px solid ${theme.success}`,
            boxShadow: "0 16px 40px rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            gap: 12,
            opacity: toastEnter,
            transform: `translateY(${interpolate(toastEnter, [0, 1], [-24, 0])}px)`,
          }}
        >
          <span style={{ fontSize: 26 }}>⬇️</span>
          <span
            style={{
              fontFamily: FONTS.sans,
              fontWeight: 700,
              fontSize: 24,
              color: theme.success,
            }}
          >
            {toastText}
          </span>
        </div>
      )}

      {/* Animated Pointer Cursor */}
      <svg
        width="44"
        height="44"
        viewBox="0 0 24 24"
        style={{
          position: "absolute",
          left: cursorX,
          top: cursorY,
          filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.75))",
          transform: clicked ? "scale(0.86)" : "scale(1)",
        }}
      >
        <path
          d="M4 2L20 12.5L12.5 14L9 21.5L4 2Z"
          fill="#FFFFFF"
          stroke="#090B12"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

/**
 * Animated Apollo Dashboard PIN Pairing mockup (localhost:47990).
 */
export const ApolloPinMockup: React.FC<{
  theme: StudioTheme;
  pinDigits?: string[];
  mode?: "dashboard" | "pin";
}> = ({ theme, pinDigits = ["4", "8", "2", "9"], mode = "pin" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: SPRING_BOUNCY });

  const paired = mode === "pin" && frame >= 78;
  const pairedAnim = paired
    ? spring({ frame: frame - 78, fps, config: SPRING_BOUNCY })
    : 0;

  return (
    <div
      style={{
        width: 920,
        backgroundColor: "#111622",
        border: `2px solid ${theme.cardBorder}`,
        borderRadius: 28,
        overflow: "hidden",
        boxShadow: `0 30px 80px rgba(0,0,0,0.6), 0 0 42px ${theme.accent}24`,
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [60, 0])}px) scale(${interpolate(enter, [0, 1], [0.9, 1])})`,
      }}
    >
      {/* Apollo navbar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "20px 30px",
          backgroundColor: "#171E2E",
          borderBottom: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              backgroundColor: theme.highlight,
              color: "#090B12",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 900,
              fontSize: 22,
            }}
          >
            ☀
          </div>
          <span
            style={{
              fontFamily: FONTS.display,
              fontWeight: 700,
              fontSize: 28,
              color: "#FFFFFF",
            }}
          >
            Apollo Web UI
          </span>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          {["Início", "PIN", "Apps", "Config"].map((tab) => {
            const active =
              (mode === "pin" && tab === "PIN") ||
              (mode === "dashboard" && tab === "Início");
            return (
              <span
                key={tab}
                style={{
                  padding: "6px 14px",
                  borderRadius: 10,
                  backgroundColor: active ? theme.accent : "transparent",
                  color: active ? "#FFFFFF" : "#94A3B8",
                  fontFamily: FONTS.sans,
                  fontWeight: 700,
                  fontSize: 20,
                }}
              >
                {tab}
              </span>
            );
          })}
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: "36px 38px 42px" }}>
        {mode === "dashboard" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <div
              style={{
                fontFamily: FONTS.display,
                fontWeight: 700,
                fontSize: 44,
                color: "#FFFFFF",
              }}
            >
              Olá, Apollo!
            </div>
            <div
              style={{
                padding: "18px 22px",
                borderRadius: 16,
                backgroundColor: "rgba(16, 185, 129, 0.14)",
                border: `2px solid ${theme.success}`,
                fontFamily: FONTS.mono,
                fontSize: 22,
                color: theme.success,
                fontWeight: 700,
              }}
            >
              ✓ Servidor ativo em https://localhost:47990
            </div>
            <div style={{ display: "flex", gap: 18 }}>
              {[
                { k: "Usuário", v: "Criado ✓" },
                { k: "Display Virtual", v: "Integrado ✓" },
                { k: "Clientes", v: "Pronto p/ parear" },
              ].map((box, idx) => {
                const bAnim = spring({
                  frame: frame - (14 + idx * 9),
                  fps,
                  config: SPRING_SNAPPY,
                });
                return (
                  <div
                    key={box.k}
                    style={{
                      flex: 1,
                      padding: "20px 18px",
                      borderRadius: 16,
                      backgroundColor: "rgba(255,255,255,0.05)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      opacity: bAnim,
                      transform: `translateY(${interpolate(bAnim, [0, 1], [20, 0])}px)`,
                    }}
                  >
                    <div
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 18,
                        color: "#94A3B8",
                      }}
                    >
                      {box.k}
                    </div>
                    <div
                      style={{
                        marginTop: 8,
                        fontFamily: FONTS.sans,
                        fontWeight: 800,
                        fontSize: 24,
                        color: "#FFFFFF",
                      }}
                    >
                      {box.v}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 26,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.sans,
                fontWeight: 700,
                fontSize: 28,
                color: "#CBD5E1",
              }}
            >
              Digite o PIN exibido no Tablet
            </div>

            <div style={{ display: "flex", gap: 22 }}>
              {pinDigits.map((digit, i) => {
                const digitFrame = 18 + i * 12;
                const shown = frame >= digitFrame;
                const dPop = shown
                  ? spring({
                      frame: frame - digitFrame,
                      fps,
                      config: SPRING_BOUNCY,
                    })
                  : 0;
                return (
                  <div
                    key={i}
                    style={{
                      width: 120,
                      height: 132,
                      borderRadius: 20,
                      backgroundColor: "#0B0F1A",
                      border: `3px solid ${shown ? theme.highlight : "rgba(255,255,255,0.18)"}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: FONTS.mono,
                      fontWeight: 700,
                      fontSize: 64,
                      color: theme.highlight,
                      boxShadow: shown
                        ? `0 0 28px ${theme.highlight}44`
                        : "none",
                      transform: `scale(${0.88 + 0.12 * dPop})`,
                    }}
                  >
                    {shown ? digit : "•"}
                  </div>
                );
              })}
            </div>

            <div
              style={{
                marginTop: 6,
                padding: "14px 32px",
                borderRadius: 16,
                backgroundColor: paired ? theme.success : theme.accent,
                color: paired ? "#090B12" : "#FFFFFF",
                fontFamily: FONTS.sans,
                fontWeight: 900,
                fontSize: 28,
                transform: `scale(${1 + 0.08 * pairedAnim})`,
                boxShadow: paired
                  ? `0 0 34px ${theme.success}66`
                  : `0 10px 30px ${theme.accent}44`,
              }}
            >
              {paired ? "✓ TABLET PAREADO COM SUCESSO!" : "ENVIAR PIN"}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Animated Tablet Settings Mockup (Artemis / Moonlight Profile settings).
 */
export const TabletSettingsMockup: React.FC<{
  theme: StudioTheme;
  items: Array<{
    title: string;
    subtitle: string;
    value?: string;
    toggle?: boolean;
    activateAtFrame?: number;
    highlight?: boolean;
  }>;
}> = ({ theme, items }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: SPRING_BOUNCY });

  return (
    <div
      style={{
        width: 920,
        backgroundColor: "#0E131F",
        border: `4px solid rgba(255,255,255,0.2)`,
        borderRadius: 34,
        padding: "28px 32px 34px",
        boxShadow: `0 30px 80px rgba(0,0,0,0.65), 0 0 40px ${theme.accent}24`,
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [55, 0])}px) scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingBottom: 18,
          marginBottom: 20,
          borderBottom: "1px solid rgba(255,255,255,0.12)",
        }}
      >
        <span
          style={{
            fontFamily: FONTS.display,
            fontWeight: 700,
            fontSize: 32,
            color: "#FFFFFF",
          }}
        >
          ← Configurações • Artemis
        </span>
        <span
          style={{
            fontFamily: FONTS.mono,
            fontSize: 20,
            color: theme.accent,
            fontWeight: 700,
          }}
        >
          PERFIL 1
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {items.map((item, idx) => {
          const rowAnim = spring({
            frame: frame - (8 + idx * 8),
            fps,
            config: SPRING_SNAPPY,
          });
          const toggleOn =
            item.toggle &&
            item.activateAtFrame !== undefined &&
            frame >= item.activateAtFrame;
          const toggleProg = toggleOn
            ? spring({
                frame: frame - (item.activateAtFrame ?? 0),
                fps,
                config: SPRING_BOUNCY,
              })
            : 0;

          const activeBorder =
            item.highlight || toggleOn
              ? `2px solid ${theme.highlight}`
              : "1px solid rgba(255,255,255,0.1)";

          return (
            <div
              key={item.title}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 18,
                padding: "18px 22px",
                borderRadius: 18,
                backgroundColor:
                  item.highlight || toggleOn
                    ? `${theme.highlight}18`
                    : "rgba(255,255,255,0.04)",
                border: activeBorder,
                opacity: rowAnim,
                transform: `translateX(${interpolate(rowAnim, [0, 1], [-30, 0])}px)`,
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span
                  style={{
                    fontFamily: FONTS.sans,
                    fontWeight: 800,
                    fontSize: 28,
                    color: item.highlight || toggleOn ? theme.highlight : "#FFFFFF",
                  }}
                >
                  {item.title}
                </span>
                <span
                  style={{
                    fontFamily: FONTS.sans,
                    fontWeight: 500,
                    fontSize: 20,
                    color: "#94A3B8",
                  }}
                >
                  {item.subtitle}
                </span>
              </div>

              {item.toggle ? (
                <div
                  style={{
                    width: 82,
                    minWidth: 82,
                    height: 44,
                    borderRadius: 999,
                    backgroundColor: toggleOn
                      ? theme.success
                      : "rgba(255,255,255,0.18)",
                    padding: 5,
                    display: "flex",
                    alignItems: "center",
                    boxShadow: toggleOn ? `0 0 20px ${theme.success}77` : "none",
                  }}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: "50%",
                      backgroundColor: "#FFFFFF",
                      transform: `translateX(${toggleProg * 38}px)`,
                    }}
                  />
                </div>
              ) : (
                item.value && (
                  <span
                    style={{
                      padding: "8px 16px",
                      borderRadius: 12,
                      backgroundColor: `${theme.accent}28`,
                      border: `1px solid ${theme.accent}`,
                      fontFamily: FONTS.mono,
                      fontWeight: 700,
                      fontSize: 22,
                      color: "#FFFFFF",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {item.value}
                  </span>
                )
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Framed showcase of a clean cropped slice from the user's real video (hiding old baked-in captions!).
 */
export const RealProofFrame: React.FC<{
  videoSrc: string;
  startFromFrame: number;
  theme: StudioTheme;
  badge?: string;
  caption?: string;
  /** Vertical crop offset percentage (0 = top, 50 = center) */
  objectPosition?: string;
  zoom?: number;
}> = ({
  videoSrc,
  startFromFrame,
  theme,
  badge = "DEMO REAL NO TABLET",
  caption,
  objectPosition = "50% 42%",
  zoom = 1.28,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: SPRING_BOUNCY });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 20,
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [50, 0])}px) scale(${interpolate(enter, [0, 1], [0.9, 1])})`,
      }}
    >
      <div
        style={{
          position: "relative",
          width: 880,
          height: 620,
          borderRadius: 30,
          overflow: "hidden",
          border: `4px solid ${theme.accent}`,
          boxShadow: `0 28px 70px rgba(0,0,0,0.65), 0 0 40px ${theme.accent}44`,
          backgroundColor: "#000000",
        }}
      >
        <OffthreadVideo
          src={videoSrc}
          startFrom={startFromFrame}
          muted
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition,
            transform: `scale(${zoom})`,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 20,
            left: 20,
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            padding: "8px 18px",
            borderRadius: 999,
            backgroundColor: "rgba(9, 11, 18, 0.84)",
            border: `2px solid ${theme.success}`,
            fontFamily: FONTS.mono,
            fontWeight: 700,
            fontSize: 20,
            color: theme.success,
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: "50%",
              backgroundColor: theme.success,
            }}
          />
          {badge}
        </div>
      </div>

      {caption && (
        <div
          style={{
            fontFamily: FONTS.sans,
            fontWeight: 700,
            fontSize: 28,
            color: theme.textMuted,
            textAlign: "center",
            maxWidth: 820,
          }}
        >
          {caption}
        </div>
      )}
    </div>
  );
};
