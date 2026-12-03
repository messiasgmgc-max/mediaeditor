/**
 * PhoneCenterLeads — vídeo de captação de leads (plano Intermediário, sem CRM).
 *
 * Regras de conteúdo (nada inventado):
 * - Telas: capturas reais de app.phonecenter.tech (/assinar, em HD) e prints reais
 *   do painel já sanitizados (screens_clean).
 * - Conversas de WhatsApp: textos copiados dos templates reais do bot em
 *   PAINELCELULAR/src/app/api/webhook/evolution (abater_divida, !checarimei,
 *   !broadcast). Só os nomes/valores são de exemplo, e o vídeo avisa isso.
 * - Preços, teste grátis e recursos: PAINELCELULAR/src/lib/planos-config.ts.
 */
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
import { LiquidGlassSlab, CursorWaypoint } from "../components/LiquidGlassSlab";
import {
  PHONECENTER_LEADS_ACTS,
  PHONECENTER_LEADS_VOICE_FRAMES,
  LeadWord,
} from "../data/phonecenter_leads_timeline";

export const PHONECENTER_LEADS_FRAMES = PHONECENTER_LEADS_VOICE_FRAMES + 100;

const C = {
  bg: "#040816",
  blue: "#3B82F6",
  sky: "#38BDF8",
  violet: "#8B5CF6",
  green: "#34D399",
  wa: "#25D366",
  text: "#F8FAFC",
  muted: "#94A3B8",
};

const HD = (f: string) => staticFile(`brands/phonecenter/screens_hd/${f}`);
const CLEAN = (f: string) => staticFile(`brands/phonecenter/screens_clean/${f}`);

// ── Timeline helpers ─────────────────────────────────────────────────────────
const act = (id: string) => {
  const a = PHONECENTER_LEADS_ACTS.find((x) => x.id === id);
  if (!a) throw new Error(`act ${id} não encontrado`);
  return a;
};
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");
/** Frame global em que a palavra `word` começa no ato `id` (n-ésima ocorrência). */
const wf = (id: string, word: string, nth = 0) => {
  const a = act(id);
  const hits = a.words.filter((w) => norm(w.w) === norm(word));
  return (hits[nth] ?? hits[0] ?? { s: a.startFrame }).s;
};

const SCENES = {
  s1: 0,
  s2: act("a02_sistema").startFrame - 12,
  s3: act("a03_passos").startFrame - 12,
  s4: act("a04_fiado").startFrame - 12,
  s5: act("a05_imei").startFrame - 12,
  s6: act("a06_broadcast").startFrame - 12,
  s7: act("a07_caderno").startFrame - 12,
  s8: act("a08_oferta").startFrame - 12,
  s9: act("a09_cta").startFrame - 12,
  end: PHONECENTER_LEADS_FRAMES,
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const EASE = Easing.bezier(0.22, 1, 0.36, 1);
const useSpringAt = (at: number, cfg = { damping: 16, stiffness: 140, mass: 0.8 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - at, fps, config: cfg });
};
const useVertical = () => {
  const { width, height } = useVideoConfig();
  return height > width;
};

// ── Sound ────────────────────────────────────────────────────────────────────
type SfxName =
  | "velvet_air"
  | "shutter_click"
  | "kalimba_warm"
  | "sub_pulse"
  | "wood_tock"
  | "retro_chime"
  | "paper_slap";
const Sfx: React.FC<{ name: SfxName; at: number; volume?: number }> = ({ name, at, volume = 0.18 }) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={70}>
    <Audio src={staticFile(`sfx_analog/${name}.wav`)} volume={volume * 0.4} />
  </Sequence>
);
const UiSfx: React.FC<{ name: "pop" | "pop_soft" | "whoosh" | "whoosh_fast" | "ding" | "click" | "type"; at: number; volume?: number }> = ({
  name,
  at,
  volume = 0.16,
}) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={70}>
    <Audio src={staticFile(`sfx/${name}.wav`)} volume={volume * 0.4} />
  </Sequence>
);

// ── Background ───────────────────────────────────────────────────────────────
const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = frame / 60;
  const orb = (x: number, y: number, r: number, color: string, phase: number) => (
    <div
      style={{
        position: "absolute",
        left: x * width + Math.sin(t * 0.35 + phase) * 80 - r,
        top: y * height + Math.cos(t * 0.3 + phase) * 60 - r,
        width: r * 2,
        height: r * 2,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${color} 0%, transparent 68%)`,
        filter: "blur(30px)",
      }}
    />
  );
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: "hidden" }}>
      {orb(0.18, 0.2, Math.max(width, height) * 0.35, "rgba(37,99,235,0.30)", 0)}
      {orb(0.85, 0.75, Math.max(width, height) * 0.32, "rgba(139,92,246,0.24)", 2)}
      {orb(0.55, 0.5, Math.max(width, height) * 0.2, "rgba(56,189,248,0.10)", 4)}
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.06) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          backgroundPosition: `0 ${(frame * 0.4) % 64}px`,
          maskImage: "radial-gradient(ellipse at center, black 20%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at center, black 20%, transparent 75%)",
        }}
      />
      <AbsoluteFill style={{ boxShadow: "inset 0 0 220px rgba(0,0,0,0.75)" }} />
    </AbsoluteFill>
  );
};

// ── Scene wrapper with cross-fade ────────────────────────────────────────────
const Scene: React.FC<{ from: number; to: number; children: React.ReactNode }> = ({ from, to, children }) => {
  const dur = to - from + 14;
  return (
    <Sequence from={from} durationInFrames={dur}>
      <SceneFade dur={dur}>{children}</SceneFade>
    </Sequence>
  );
};
const SceneFade: React.FC<{ dur: number; children: React.ReactNode }> = ({ dur, children }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [0, 16], [0, 1], { ...clamp, easing: EASE });
  const exit = interpolate(frame, [dur - 16, dur], [1, 0], clamp);
  return (
    <AbsoluteFill
      style={{
        opacity: enter * exit,
        transform: `scale(${interpolate(enter, [0, 1], [1.03, 1]) * interpolate(exit, [0, 1], [0.97, 1])})`,
        filter: `blur(${(1 - enter) * 10 + (1 - exit) * 8}px)`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

// ── Typography ───────────────────────────────────────────────────────────────
const Pill: React.FC<{ children: React.ReactNode; color?: string; at?: number; size?: number }> = ({
  children,
  color = C.sky,
  at = 0,
  size = 18,
}) => {
  const p = useSpringAt(at);
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        padding: `${size * 0.45}px ${size * 1.1}px`,
        borderRadius: 999,
        background: `${color}1F`,
        border: `1.5px solid ${color}77`,
        color,
        fontFamily: FONTS.mono,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        opacity: p,
        transform: `translateY(${(1 - p) * 14}px) scale(${0.9 + 0.1 * p})`,
        boxShadow: `0 0 28px ${color}33`,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </div>
  );
};

const Headline: React.FC<{
  lines: { text: React.ReactNode; at: number }[];
  size: number;
  align?: "center" | "left";
}> = ({ lines, size, align = "center" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ textAlign: align }}>
      {lines.map((l, i) => {
        const p = spring({ frame: frame - l.at, fps, config: { damping: 15, stiffness: 120, mass: 0.8 } });
        return (
          <div
            key={i}
            style={{
              fontFamily: FONTS.display,
              fontWeight: 700,
              fontSize: size,
              lineHeight: 1.04,
              letterSpacing: "-0.035em",
              color: C.text,
              opacity: interpolate(p, [0, 0.4], [0, 1], clamp),
              transform: `translateY(${(1 - p) * 40}px)`,
              filter: `blur(${(1 - Math.min(1, p)) * 6}px)`,
            }}
          >
            {l.text}
          </div>
        );
      })}
    </div>
  );
};
const Grad: React.FC<{ children: React.ReactNode; from?: string; to?: string }> = ({
  children,
  from = C.sky,
  to = C.violet,
}) => (
  <span
    style={{
      backgroundImage: `linear-gradient(90deg, ${from}, ${to})`,
      WebkitBackgroundClip: "text",
      backgroundClip: "text",
      color: "transparent",
    }}
  >
    {children}
  </span>
);

const Logo: React.FC<{ size?: number }> = ({ size = 72 }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: size * 0.24 }}>
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.28,
        backgroundColor: "#FFFFFF",
        padding: size * 0.12,
        boxShadow: "0 14px 36px rgba(37,99,235,0.5)",
      }}
    >
      <Img src={staticFile("brands/phonecenter/logosnome.png")} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
    </div>
    <div style={{ fontFamily: FONTS.display, fontWeight: 700, fontSize: size * 0.7, letterSpacing: "-0.03em", color: C.text }}>
      Phone<span style={{ color: C.blue }}>Center</span>
    </div>
  </div>
);

// ── Pan/zoom over a real screenshot (no cropping of content baked in) ────────
type Cam = { at: number; x: number; y: number; s: number };
/** Mostra uma imagem real dentro de um quadro e anima a câmera (x,y = foco 0..1, s = zoom). */
const PanZoom: React.FC<{ src: string; imgW: number; imgH: number; cams: Cam[] }> = ({ src, imgW, imgH, cams }) => {
  const frame = useCurrentFrame();
  const frames = cams.map((c) => c.at);
  const pick = (k: "x" | "y" | "s") =>
    cams.length === 1 ? cams[0][k] : interpolate(frame, frames, cams.map((c) => c[k]), { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const x = pick("x");
  const y = pick("y");
  const s = pick("s");
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          containerType: "size",
        }}
      >
        <Img
          src={src}
          style={{
            position: "absolute",
            width: `${100 * s}%`,
            left: `${(0.5 - x * s) * 100}%`,
            top: 0,
            transform: `translateY(calc(${50}cqh - ${y * 100}%))`,
            aspectRatio: `${imgW} / ${imgH}`,
          }}
        />
      </div>
    </div>
  );
};

// ── WhatsApp chat (texto dos templates reais do bot) ─────────────────────────
type Msg = { from: "me" | "bot"; text: string; at: number; time?: string };
/** Converte o markdown do WhatsApp (*negrito*, _itálico_, `mono`) em spans. */
const waFormat = (text: string) => {
  const parts: React.ReactNode[] = [];
  const re = /(\*[^*\n]+\*|_[^_\n]+_|`[^`\n]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const tok = m[0];
    const inner = tok.slice(1, -1);
    if (tok[0] === "*") parts.push(<b key={k++}>{inner}</b>);
    else if (tok[0] === "_") parts.push(<i key={k++} style={{ opacity: 0.85 }}>{inner}</i>);
    else parts.push(<span key={k++} style={{ fontFamily: FONTS.mono, fontSize: "0.92em" }}>{inner}</span>);
    last = m.index + tok.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
};

const ChatCard: React.FC<{
  title: string;
  subtitle: string;
  avatar?: string;
  messages: Msg[];
  width: number;
  height: number;
  fontSize: number;
  enterAt?: number;
}> = ({ title, subtitle, avatar = "PC", messages, width, height, fontSize, enterAt = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - enterAt, fps, config: { damping: 18, stiffness: 110 } });
  const visible = messages.filter((m) => frame >= m.at);
  const next = messages.find((m) => frame < m.at);
  const typing = next && next.from === "bot" && frame >= next.at - 40;
  return (
    <div
      style={{
        width,
        height,
        borderRadius: 38,
        overflow: "hidden",
        background: "#0B141A",
        border: "2px solid rgba(255,255,255,0.14)",
        boxShadow: "0 50px 120px rgba(0,0,0,0.7), 0 0 80px rgba(37,211,102,0.16), inset 0 1px 0 rgba(255,255,255,0.2)",
        display: "flex",
        flexDirection: "column",
        opacity: enter,
        transform: `perspective(1400px) rotateY(${(1 - enter) * -18}deg) translateY(${(1 - enter) * 60}px)`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "22px 26px", background: "#1F2C34" }}>
        <div
          style={{
            width: fontSize * 2.3,
            height: fontSize * 2.3,
            borderRadius: "50%",
            background: "linear-gradient(135deg,#2563EB,#7C3AED)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fff",
            fontFamily: FONTS.display,
            fontWeight: 700,
            fontSize: fontSize * 0.9,
          }}
        >
          {avatar}
        </div>
        <div>
          <div style={{ color: "#E9EDEF", fontFamily: FONTS.sans, fontWeight: 700, fontSize: fontSize * 1.05 }}>{title}</div>
          <div style={{ color: typing ? C.wa : "#8696A0", fontFamily: FONTS.sans, fontSize: fontSize * 0.78 }}>
            {typing ? "digitando…" : subtitle}
          </div>
        </div>
      </div>
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          gap: 14,
          padding: "22px 22px 26px",
          backgroundColor: "#0B141A",
          backgroundImage: "radial-gradient(rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      >
        {visible.map((m, i) => {
          const p = spring({ frame: frame - m.at, fps, config: { damping: 15, stiffness: 170, mass: 0.6 } });
          const me = m.from === "me";
          return (
            <div
              key={i}
              style={{
                alignSelf: me ? "flex-end" : "flex-start",
                maxWidth: "86%",
                background: me ? "#005C4B" : "#202C33",
                color: "#E9EDEF",
                borderRadius: 18,
                borderTopRightRadius: me ? 4 : 18,
                borderTopLeftRadius: me ? 18 : 4,
                padding: `${fontSize * 0.55}px ${fontSize * 0.8}px`,
                fontFamily: FONTS.sans,
                fontSize,
                lineHeight: 1.38,
                whiteSpace: "pre-wrap",
                boxShadow: "0 6px 18px rgba(0,0,0,0.35)",
                transformOrigin: me ? "bottom right" : "bottom left",
                transform: `scale(${0.85 + 0.15 * p}) translateY(${(1 - p) * 20}px)`,
                opacity: p,
              }}
            >
              {waFormat(m.text)}
              <div style={{ textAlign: "right", fontSize: fontSize * 0.62, color: "#8696A0", marginTop: 4 }}>
                {m.time ?? "14:32"} {me ? <span style={{ color: "#53BDEB" }}>✓✓</span> : null}
              </div>
            </div>
          );
        })}
        {typing && (
          <div
            style={{
              alignSelf: "flex-start",
              background: "#202C33",
              borderRadius: 18,
              borderTopLeftRadius: 4,
              padding: `${fontSize * 0.7}px ${fontSize}px`,
              display: "flex",
              gap: 8,
            }}
          >
            {[0, 1, 2].map((d) => (
              <div
                key={d}
                style={{
                  width: fontSize * 0.45,
                  height: fontSize * 0.45,
                  borderRadius: "50%",
                  background: "#8696A0",
                  opacity: 0.4 + 0.6 * Math.max(0, Math.sin(frame / 5 - d * 1.2)),
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const RealNote: React.FC<{ text: string; size: number }> = ({ text, size }) => (
  <div
    style={{
      fontFamily: FONTS.mono,
      fontSize: size,
      color: "#64748B",
      letterSpacing: "0.04em",
    }}
  >
    {text}
  </div>
);

// ── Captions (palavra por palavra, sincronizadas com a voz) ──────────────────
const DISPLAY_FIX: [RegExp, string][] = [[/^trezentos$/i, "300"]];
const buildChunks = () => {
  const chunks: { words: LeadWord[]; s: number; e: number }[] = [];
  for (const a of PHONECENTER_LEADS_ACTS) {
    let words: LeadWord[] = a.words.map((w) => {
      let t = w.w;
      for (const [re, rep] of DISPLAY_FIX) if (re.test(norm(t))) t = rep;
      return { ...w, w: t };
    });
    // "app ponto phone center ponto tec, barra assinar" → URL escrita
    const i0 = words.findIndex((w) => norm(w.w) === "app");
    const i1 = words.findIndex((w) => norm(w.w) === "assinar");
    if (i0 >= 0 && i1 > i0) {
      words = [
        ...words.slice(0, i0),
        { w: "app.phonecenter.tech/assinar", s: words[i0].s, e: words[i1].e },
        ...words.slice(i1 + 1),
      ];
    }
    let cur: LeadWord[] = [];
    words.forEach((w, i) => {
      cur.push(w);
      const gap = (words[i + 1]?.s ?? w.e + 99) - w.e;
      const endsSentence = /[.,:?!]$/.test(w.w) || gap > 10;
      if (cur.length >= 4 || endsSentence || i === words.length - 1 || w.w.length > 14) {
        chunks.push({ words: cur, s: cur[0].s, e: cur[cur.length - 1].e });
        cur = [];
      }
    });
  }
  return chunks;
};
const CHUNKS = buildChunks();

const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const vertical = useVertical();
  const idx = CHUNKS.findIndex((c, i) => frame >= c.s - 4 && frame < (CHUNKS[i + 1]?.s ?? c.e + 30) - 4 && frame < c.e + 30);
  if (idx < 0) return null;
  const chunk = CHUNKS[idx];
  const p = interpolate(frame, [chunk.s - 4, chunk.s + 6], [0, 1], clamp);
  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: vertical ? 250 : 54,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: vertical ? "4px 16px" : "2px 14px",
          maxWidth: vertical ? 940 : 1500,
          padding: vertical ? "16px 30px" : "12px 28px",
          borderRadius: 22,
          background: "rgba(2,6,23,0.72)",
          border: "1px solid rgba(148,163,184,0.18)",
          backdropFilter: "blur(12px)",
          opacity: p,
          transform: `translateY(${(1 - p) * 16}px)`,
        }}
      >
        {chunk.words.map((w, i) => {
          const active = frame >= w.s && frame < Math.min(w.e + 6, chunk.words[i + 1]?.s ?? Infinity);
          const spoken = frame >= w.s;
          return (
            <span
              key={i}
              style={{
                fontFamily: FONTS.display,
                fontWeight: 700,
                fontSize: vertical ? 58 : 44,
                letterSpacing: "-0.02em",
                color: active ? "#FDE047" : spoken ? C.text : "rgba(248,250,252,0.45)",
                transform: `scale(${active ? 1.08 : 1})`,
                textShadow: active ? "0 0 24px rgba(253,224,71,0.45)" : "none",
                display: "inline-block",
              }}
            >
              {w.w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ── Progress bar ─────────────────────────────────────────────────────────────
const Progress: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <div style={{ position: "absolute", left: 0, top: 0, height: 6, width: `${(frame / durationInFrames) * 100}%`, background: `linear-gradient(90deg, ${C.blue}, ${C.violet})`, boxShadow: `0 0 18px ${C.blue}` }} />
  );
};

// ════════════════════════════════════════════════════════════════════════════
// CENAS
// ════════════════════════════════════════════════════════════════════════════

/** 1 — Gancho: quanto de fiado você tem na rua? */
const S1Gancho: React.FC = () => {
  const frame = useCurrentFrame();
  const v = useVertical();
  const A = "a01_gancho";
  const tFiado = wf(A, "fiado");
  const tAgora = wf(A, "agora");
  const tPensar = wf(A, "pensar");
  const tVoce = wf(A, "voce", 1);
  // valor "embaralhando" — ninguém sabe o número de cabeça
  const scrambling = frame < tPensar;
  const seed = Math.floor(frame / 3);
  const fake = ((seed * 7919) % 90000) + 1000;
  const valor = scrambling ? `R$ ${fake.toLocaleString("pt-BR")},${String((seed * 37) % 100).padStart(2, "0")}` : "R$ ???";
  const card = useSpringAt(tFiado + 4);
  const shake = !scrambling ? Math.sin(frame * 1.4) * interpolate(frame, [tPensar, tPensar + 20], [10, 0], clamp) : 0;
  const swap = interpolate(frame, [tPensar + 40, tPensar + 56], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: v ? "0 70px" : "0 160px" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: v ? 56 : 38, marginTop: v ? -240 : -60 }}>
        <Pill at={6} size={v ? 24 : 18}>📱 Para dono de loja de celular</Pill>
        <div style={{ opacity: 1 - swap, position: swap >= 1 ? "absolute" : "relative" }}>
          <Headline
            size={v ? 108 : 104}
            lines={[
              { text: "Quanto você tem", at: 14 },
              { text: <>de <Grad from="#F87171" to="#FB923C">fiado na rua</Grad></>, at: tFiado },
              { text: "agora?", at: tAgora },
            ]}
          />
        </div>
        {swap > 0 && (
          <div style={{ opacity: swap, transform: `translateY(${(1 - swap) * 30}px)` }}>
            <Headline
              size={v ? 100 : 96}
              lines={[
                { text: "Se precisou pensar,", at: tPensar + 40 },
                { text: <Grad>esse vídeo é pra você.</Grad>, at: tVoce - 10 },
              ]}
            />
          </div>
        )}
        <div
          style={{
            opacity: card,
            transform: `translateY(${(1 - card) * 50}px) translateX(${shake}px) rotate(${-2 + card * 2}deg)`,
            padding: v ? "30px 44px" : "24px 40px",
            borderRadius: 28,
            background: "linear-gradient(135deg, rgba(127,29,29,0.35), rgba(15,23,42,0.85))",
            border: "1.5px solid rgba(248,113,113,0.55)",
            boxShadow: "0 30px 80px rgba(0,0,0,0.6), 0 0 60px rgba(248,113,113,0.25)",
            textAlign: "center",
          }}
        >
          <div style={{ fontFamily: FONTS.sans, fontWeight: 700, fontSize: v ? 30 : 24, color: "#FCA5A5" }}>Fiado a receber</div>
          <div style={{ fontFamily: FONTS.mono, fontWeight: 700, fontSize: v ? 92 : 76, color: scrambling ? "#FECACA" : "#F87171", letterSpacing: "-0.02em" }}>
            {valor}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** 2 — O sistema: telas reais do painel */
const S2Sistema: React.FC = () => {
  const frame = useCurrentFrame();
  const v = useVertical();
  const A = "a02_sistema";
  const base = SCENES.s2;
  const L = (g: number) => g - base;
  const tEstoque = L(wf(A, "estoque"));
  const logoP = useSpringAt(4);
  const shrink = interpolate(frame, [tEstoque - 20, tEstoque + 10], [0, 1], { ...clamp, easing: EASE });
  const cards = [
    { img: "aparelhos.png", label: "Estoque por IMEI", at: tEstoque, color: C.sky },
    { img: "vendas.png", label: "PDV com lucro na hora", at: L(wf(A, "pdv")), color: C.green },
    { img: "os.png", label: "Ordem de serviço", at: L(wf(A, "ordem")), color: "#FBBF24" },
    { img: "atacado.png", label: "Atacado e fiado", at: L(wf(A, "atacado")), color: C.violet },
  ];
  const tIphone = L(wf(A, "iphone"));
  const cw = v ? 900 : 560;
  const ch = cw * (640 / 1024);
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div
        style={{
          position: "absolute",
          top: interpolate(shrink, [0, 1], [v ? 820 : 430, v ? 150 : 46]),
          transform: `scale(${interpolate(shrink, [0, 1], [1.5, 0.82]) * logoP})`,
          opacity: logoP,
        }}
      >
        <Logo size={v ? 90 : 76} />
      </div>
      <div
        style={
          v
            ? { position: "absolute", top: 300, width: cw, height: 1300, perspective: 1800 }
            : {
                position: "absolute",
                top: 150,
                display: "grid",
                gridTemplateColumns: `repeat(2, ${cw}px)`,
                gap: 34,
                perspective: 1800,
              }
        }
      >
        {cards.map((c, i) => {
          const p = spring({ frame: frame - c.at, fps: 60, config: { damping: 16, stiffness: 120, mass: 0.9 } });
          const float = Math.sin((frame + i * 40) / 40) * 6;
          return (
            <div key={c.img} style={{ position: v ? "absolute" : "relative", ...(v ? { top: i * 225, left: 0 } : {}), opacity: Math.min(1, p * 1.4), transform: `translateY(${(1 - p) * 120 + float}px) rotateX(${(1 - p) * 35}deg) scale(${0.8 + 0.2 * p})` }}>
              <div
                style={{
                  width: cw,
                  height: ch,
                  borderRadius: 20,
                  overflow: "hidden",
                  border: `1.5px solid ${c.color}88`,
                  boxShadow: `0 30px 70px rgba(0,0,0,0.65), 0 0 50px ${c.color}30`,
                }}
              >
                <Img src={CLEAN(c.img)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
              <div style={{ position: "absolute", top: v ? 18 : 12, right: v ? 18 : 12 }}>
                <Pill at={c.at + 6} color={c.color} size={v ? 24 : 17}>{c.label}</Pill>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", top: v ? 1500 : 900 }}>
        {frame >= tIphone - 10 && <Pill at={tIphone - 10} color="#E2E8F0" size={v ? 26 : 20}>✦ Feito pra loja de iPhone</Pill>}
      </div>
    </AbsoluteFill>
  );
};

/** 3 — Do cadastro ao bot respondendo (seções reais da /assinar) */
const S3Passos: React.FC = () => {
  const frame = useCurrentFrame();
  const v = useVertical();
  const A = "a03_passos";
  const L = (g: number) => g - SCENES.s3;
  const tBot = L(wf(A, "bot"));
  const showBot = frame >= tBot - 6;
  const way: CursorWaypoint[] = showBot
    ? [
        { frame: tBot, x: 30, y: 60 },
        { frame: tBot + 60, x: 74, y: 55, click: true },
        { frame: tBot + 160, x: 70, y: 40 },
      ]
    : [
        { frame: 10, x: 15, y: 50 },
        { frame: L(wf(A, "cadastra")) + 10, x: 18, y: 62, click: true },
        { frame: L(wf(A, "vende")) + 10, x: 42, y: 62, click: true },
        { frame: tBot - 10, x: 64, y: 62 },
      ];
  const W = v ? 1040 : 1500;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", top: v ? 150 : 50, textAlign: "center" }}>
        <Headline
          size={v ? 76 : 64}
          lines={[{ text: showBot ? <>O bot responde <Grad from={C.wa} to={C.sky}>com o seu estoque</Grad></> : <>Cadastra. Vende. <Grad>Pronto.</Grad></>, at: showBot ? tBot : 8 }]}
        />
      </div>
      <div style={{ width: W, marginTop: v ? -40 : 90 }}>
        <LiquidGlassSlab
          isVertical={v}
          aspectRatio={showBot ? (v ? "1 / 1.05" : "2304 / 1174") : "2304 / 916"}
          screenSwitchFrame={showBot ? tBot - 6 : 0}
          urlLabel="app.phonecenter.tech/assinar"
          waypoints={way}
          accentGlow={showBot ? "rgba(37,211,102,0.32)" : "rgba(59,130,246,0.34)"}
          toastShow={showBot}
          toastText="✓ Bot no WhatsApp 24h"
        >
          {showBot ? (
            <PanZoom
              src={HD("sec_bot.png")}
              imgW={2304}
              imgH={1174}
              cams={
                v
                  ? [
                      { at: tBot, x: 0.27, y: 0.32, s: 2.0 },
                      { at: tBot + 120, x: 0.7, y: 0.45, s: 2.0 },
                    ]
                  : [
                      { at: tBot, x: 0.5, y: 0.5, s: 1 },
                      { at: tBot + 150, x: 0.62, y: 0.48, s: 1.25 },
                    ]
              }
            />
          ) : (
            <PanZoom
              src={HD("sec_passos.png")}
              imgW={2304}
              imgH={916}
              cams={[
                { at: 0, x: 0.5, y: 0.5, s: 1 },
                { at: tBot, x: 0.5, y: 0.55, s: 1.06 },
              ]}
            />
          )}
        </LiquidGlassSlab>
      </div>
    </AbsoluteFill>
  );
};

const PlanoTag: React.FC<{ at: number; v: boolean }> = ({ at, v }) => (
  <Pill at={at} color={C.violet} size={v ? 22 : 18}>★ Plano Intermediário</Pill>
);

/** Layout padrão das cenas de bot: título + chat (+ lado direito opcional) */
const BotSceneLayout: React.FC<{
  title: React.ReactNode;
  titleAt: number;
  chat: React.ReactNode;
  side?: React.ReactNode;
  note?: string;
}> = ({ title, titleAt, chat, side, note = "Resposta real do bot · nomes e valores de exemplo" }) => {
  const v = useVertical();
  if (v) {
    return (
      <AbsoluteFill style={{ alignItems: "center" }}>
        <div style={{ position: "absolute", top: 120, display: "flex", flexDirection: "column", alignItems: "center", gap: 22, textAlign: "center", padding: "0 50px" }}>
          <PlanoTag at={titleAt - 6} v />
          <Headline size={74} lines={[{ text: title, at: titleAt }]} />
        </div>
        <div style={{ position: "absolute", top: 420, display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          {chat}
          {side}
          <RealNote text={note} size={20} />
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 90, paddingBottom: 60 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        {chat}
        <RealNote text={note} size={15} />
      </div>
      <div style={{ width: 760, display: "flex", flexDirection: "column", gap: 28 }}>
        <div>
          <PlanoTag at={titleAt - 6} v={false} />
        </div>
        <Headline size={76} align="left" lines={[{ text: title, at: titleAt }]} />
        {side}
      </div>
    </AbsoluteFill>
  );
};

/** 4 — Fiado no WhatsApp (abater_divida — capabilities/clientes.ts) */
const S4Fiado: React.FC = () => {
  const v = useVertical();
  const A = "a04_fiado";
  const L = (g: number) => g - SCENES.s4;
  const tAbater = L(wf(A, "abater"));
  const tSaldo = L(wf(A, "saldo"));
  const tRecibo = L(wf(A, "comprovante"));
  const reply =
    "✅ *Abatimento registrado!*\n\n👤 João Celulares\n💵 Pago: R$ 300,00\n💳 Saldo: R$ 1.250,00 → *R$ 950,00*";
  const chat = (
    <ChatCard
      title="Phone Center · Bot"
      subtitle="online"
      width={v ? 900 : 640}
      height={v ? 760 : 760}
      fontSize={v ? 34 : 27}
      enterAt={4}
      messages={[
        { from: "me", text: "abater 300 do joão", at: tAbater },
        { from: "bot", text: reply, at: tSaldo - 6 },
      ]}
    />
  );
  const recibo = useSpringAt(tRecibo);
  const side = (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, alignItems: v ? "center" : "flex-start" }}>
      <div
        style={{
          opacity: recibo,
          transform: `translateY(${(1 - recibo) * 30}px) scale(${0.9 + 0.1 * recibo})`,
          padding: v ? "18px 28px" : "18px 26px",
          borderRadius: 20,
          background: "rgba(6,78,59,0.55)",
          border: `1.5px solid ${C.green}AA`,
          color: C.green,
          fontFamily: FONTS.sans,
          fontWeight: 700,
          fontSize: v ? 30 : 28,
          boxShadow: `0 0 40px ${C.green}33`,
        }}
      >
        🧾 Recibo do abatimento enviado ao cliente no WhatsApp
      </div>
      {!v && (
        <div style={{ width: 640, height: 400, borderRadius: 20, overflow: "hidden", border: "1.5px solid rgba(139,92,246,0.5)", boxShadow: "0 30px 70px rgba(0,0,0,0.6)", position: "relative" }}>
          <PanZoom src={CLEAN("atacado.png")} imgW={1024} imgH={640} cams={[{ at: 0, x: 0.6, y: 0.42, s: 1.35 }, { at: 400, x: 0.72, y: 0.48, s: 1.6 }]} />
        </div>
      )}
    </div>
  );
  return (
    <BotSceneLayout
      titleAt={8}
      title={
        <>
          O bot cuida do <Grad from="#FB923C" to="#F87171">fiado</Grad>
        </>
      }
      chat={chat}
      side={side}
    />
  );
};

/** 5 — !checarimei (route.ts, comando 13) */
const S5Imei: React.FC = () => {
  const v = useVertical();
  const A = "a05_imei";
  const L = (g: number) => g - SCENES.s5;
  const tChecar = L(wf(A, "checa"));
  const reply =
    "🛡️ *CONSULTA DE IMEI - BASE DE SEGURANÇA*\n\n🔢 *IMEI:* `356829104829102`\n🛡️ *Status de Impedimento:* 🟢 *NENHUMA RESTRIÇÃO ENCONTRADA (LIMPO)*\n✅ Aparelho verificado e liberado para negociação ou cadastro no estoque!";
  return (
    <BotSceneLayout
      titleAt={6}
      title={
        <>
          Checa o <Grad from={C.green} to={C.sky}>IMEI</Grad> antes de comprar
        </>
      }
      chat={
        <ChatCard
          title="Phone Center · Bot"
          subtitle="online"
          width={v ? 900 : 640}
          height={v ? 860 : 760}
          fontSize={v ? 33 : 26}
          enterAt={2}
          messages={[
            { from: "me", text: "!checarimei 356829104829102", at: tChecar },
            { from: "bot", text: reply, at: tChecar + 75 },
          ]}
        />
      }
    />
  );
};

/** 6 — !broadcast agora (route.ts, comando 14) */
const S6Broadcast: React.FC = () => {
  const frame = useCurrentFrame();
  const v = useVertical();
  const A = "a06_broadcast";
  const L = (g: number) => g - SCENES.s6;
  const tCmd = L(wf(A, "comando"));
  const tGrupos = L(wf(A, "grupos"));
  const tabela =
    "📢 *TABELA ATUALIZADA - SUA LOJA*\n\n⚫ iPhone 13 128GB Preto (89%) - R$ 2.150,00\n⚪ iPhone 13 Pro 256GB Prata (91%) - R$ 3.050,00\n\n🔵 iPhone 14 128GB Azul (95%) - R$ 2.890,00\n\n🔘 iPhone 15 Pro 256GB Titânio Natural (100%) - R$ 4.990,00\n\n📲 _Peça já o seu diretamente no privado!_";
  const ok = "✅ *BROADCAST TRANSMITIDO COM SUCESSO!*\n\n📡 Enviado para *3 de 3 grupo(s)* configurados.";
  const groups = ["Lojistas BH", "Atacado iPhone", "Revenda Parceiros"];
  const owner = (
    <ChatCard
      title="Phone Center · Bot"
      subtitle="online"
      width={v ? 900 : 560}
      height={v ? 470 : 560}
      fontSize={v ? 30 : 24}
      enterAt={2}
      messages={[
        { from: "me", text: "!broadcast agora", at: tCmd },
        { from: "bot", text: ok, at: tGrupos + 10 },
      ]}
    />
  );
  const gp = useSpringAt(tGrupos - 10);
  const group = (
    <div style={{ position: "relative", opacity: gp, transform: `translateY(${(1 - gp) * 60}px)` }}>
      <div style={{ display: "flex", gap: 10, marginBottom: 12, justifyContent: v ? "center" : "flex-start" }}>
        {groups.map((g, i) => {
          const p = spring({ frame: frame - (tGrupos + i * 8), fps: 60, config: { damping: 14, stiffness: 160 } });
          return (
            <div key={g} style={{ opacity: p, transform: `scale(${0.7 + 0.3 * p})`, padding: "8px 16px", borderRadius: 999, background: "rgba(37,211,102,0.14)", border: "1px solid rgba(37,211,102,0.5)", color: C.wa, fontFamily: FONTS.sans, fontWeight: 700, fontSize: v ? 22 : 18 }}>
              👥 {g}
            </div>
          );
        })}
      </div>
      <ChatCard
        title="👥 Lojistas BH"
        subtitle="grupo"
        avatar="LB"
        width={v ? 900 : 700}
        height={v ? 560 : 560}
        fontSize={v ? 27 : 22}
        enterAt={tGrupos - 10}
        messages={[{ from: "bot", text: tabela, at: tGrupos }]}
      />
    </div>
  );
  if (v) {
    return (
      <AbsoluteFill style={{ alignItems: "center" }}>
        <div style={{ position: "absolute", top: 110, display: "flex", flexDirection: "column", alignItems: "center", gap: 18, textAlign: "center" }}>
          <PlanoTag at={0} v />
          <Headline size={68} lines={[{ text: <>Seu estoque nos <Grad from={C.wa} to={C.sky}>grupos</Grad></>, at: 6 }]} />
        </div>
        <div style={{ position: "absolute", top: 330, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          {owner}
          {group}
          <RealNote text="Mensagens reais do bot · aparelhos e grupos de exemplo" size={19} />
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ position: "absolute", top: 50, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <PlanoTag at={0} v={false} />
        <Headline size={64} lines={[{ text: <>Um comando. Seu estoque nos <Grad from={C.wa} to={C.sky}>grupos</Grad>.</>, at: 6 }]} />
      </div>
      <div style={{ position: "absolute", top: 250, display: "flex", gap: 60, alignItems: "flex-end" }}>
        {owner}
        {group}
      </div>
      <div style={{ position: "absolute", top: 905 }}>
        <RealNote text="Mensagens reais do bot · aparelhos e grupos de exemplo" size={15} />
      </div>
    </AbsoluteFill>
  );
};

/** 7 — Caderno x Phone Center + migração do MercadoPhone */
const S7Caderno: React.FC = () => {
  const frame = useCurrentFrame();
  const v = useVertical();
  const A = "a07_caderno";
  const L = (g: number) => g - SCENES.s7;
  const tMP = L(wf(A, "mercadophone"));
  const mig = frame >= tMP - 8;
  const W = v ? 1040 : 1480;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", top: v ? 150 : 46, textAlign: "center", padding: "0 40px" }}>
        <Headline
          size={v ? 76 : 64}
          lines={[
            mig
              ? { text: <>Vem do MercadoPhone? <Grad from={C.green} to={C.sky}>A gente importa.</Grad></>, at: tMP - 8 }
              : { text: <>Chega de <Grad from="#F87171" to="#FB923C">caderno e planilha</Grad></>, at: 6 },
          ]}
        />
      </div>
      <div style={{ width: W, marginTop: v ? 40 : 90 }}>
        <LiquidGlassSlab
          isVertical={v}
          aspectRatio={mig ? (v ? "1 / 0.9" : "2048 / 832") : v ? "1 / 0.95" : "2048 / 1290"}
          screenSwitchFrame={mig ? tMP - 8 : 0}
          urlLabel="app.phonecenter.tech/assinar"
          accentGlow={mig ? "rgba(52,211,153,0.3)" : "rgba(248,113,113,0.25)"}
          toastShow={mig}
          toastText="✓ Prévia antes de gravar"
          waypoints={
            mig
              ? [
                  { frame: tMP, x: 70, y: 30 },
                  { frame: tMP + 90, x: 72, y: 62 },
                  { frame: tMP + 170, x: 20, y: 78, click: true },
                ]
              : [
                  { frame: 20, x: 50, y: 50 },
                  { frame: 80, x: 49, y: 52, click: true },
                  { frame: 160, x: 72, y: 40 },
                ]
          }
        >
          {mig ? (
            <PanZoom
              src={HD("sec_migracao.png")}
              imgW={2048}
              imgH={832}
              cams={
                v
                  ? [
                      { at: tMP, x: 0.3, y: 0.5, s: 1.7 },
                      { at: tMP + 150, x: 0.71, y: 0.5, s: 1.7 },
                    ]
                  : [
                      { at: tMP, x: 0.5, y: 0.5, s: 1 },
                      { at: tMP + 200, x: 0.5, y: 0.5, s: 1.08 },
                    ]
              }
            />
          ) : (
            <PanZoom
              src={HD("sec_caderno.png")}
              imgW={2048}
              imgH={1290}
              cams={
                v
                  ? [
                      { at: 0, x: 0.3, y: 0.55, s: 1.6 },
                      { at: tMP - 20, x: 0.68, y: 0.55, s: 1.6 },
                    ]
                  : [
                      { at: 0, x: 0.5, y: 0.5, s: 1 },
                      { at: tMP, x: 0.5, y: 0.52, s: 1.08 },
                    ]
              }
            />
          )}
        </LiquidGlassSlab>
      </div>
    </AbsoluteFill>
  );
};

/** 8 — Oferta: Intermediário 7 dias grátis (planos-config.ts) */
const S8Oferta: React.FC = () => {
  const frame = useCurrentFrame();
  const v = useVertical();
  const A = "a08_oferta";
  const L = (g: number) => g - SCENES.s8;
  const tInter = L(wf(A, "intermediario"));
  const tSete = L(wf(A, "sete"));
  const tCartao = L(wf(A, "cartao"));
  const tFid = L(wf(A, "fidelidade"));
  const tUsu = L(wf(A, "usuarios"));
  const cadastro = frame >= tCartao - 20;
  const stamp = useSpringAt(tSete, { damping: 10, stiffness: 200, mass: 0.7 });
  const W = v ? 1000 : 1150;
  const chips = [
    { t: "Sem cartão", at: tCartao },
    { t: "Sem fidelidade", at: tFid },
    { t: "Usuários sem limite", at: tUsu },
  ];
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ position: "absolute", top: v ? 120 : 40, textAlign: "center" }}>
        <Headline
          size={v ? 80 : 66}
          lines={[{ text: <>Intermediário <Grad from="#FDE047" to="#FB923C">liberado grátis</Grad></>, at: 8 }]}
        />
      </div>
      <div style={{ position: "absolute", top: v ? 330 : 150, width: W, left: v ? 40 : 120 }}>
        <LiquidGlassSlab
          isVertical={v}
          aspectRatio={v ? "1 / 1.08" : "1.45 / 1"}
          screenSwitchFrame={cadastro ? tCartao - 20 : 0}
          urlLabel="app.phonecenter.tech/assinar"
          accentGlow="rgba(139,92,246,0.4)"
          waypoints={
            cadastro
              ? [
                  { frame: tCartao - 10, x: 50, y: 30 },
                  { frame: tCartao + 50, x: 22, y: 61, click: true },
                  { frame: tUsu + 40, x: 40, y: 75 },
                ]
              : [
                  { frame: 10, x: 30, y: 60 },
                  { frame: tInter + 20, x: 50, y: 55, click: true },
                  { frame: tSete + 30, x: 52, y: 70 },
                ]
          }
        >
          {cadastro ? (
            <PanZoom
              src={HD("cadastro_topo.png")}
              imgW={1460}
              imgH={1200}
              cams={[
                { at: tCartao - 20, x: 0.5, y: 0.35, s: 1.0 },
                { at: tUsu + 60, x: 0.5, y: 0.42, s: 1.12 },
              ]}
            />
          ) : (
            <PanZoom
              src={HD("sec_planos.png")}
              imgW={2304}
              imgH={2514}
              cams={[
                { at: 0, x: 0.5, y: 0.25, s: 1.0 },
                { at: tInter, x: 0.5, y: 0.33, s: v ? 2.4 : 1.9 },
                { at: tCartao, x: 0.5, y: 0.46, s: v ? 2.4 : 1.9 },
              ]}
            />
          )}
        </LiquidGlassSlab>
        {/* Selo 7 dias grátis */}
        <div
          style={{
            position: "absolute",
            top: v ? -40 : -30,
            right: v ? -10 : -60,
            width: v ? 220 : 220,
            height: v ? 220 : 220,
            borderRadius: "50%",
            background: "radial-gradient(circle at 30% 30%, #FDE047, #F59E0B 70%)",
            boxShadow: "0 20px 60px rgba(245,158,11,0.55)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            transform: `scale(${stamp}) rotate(${(1 - stamp) * -40 + 10}deg)`,
            opacity: Math.min(1, stamp * 2),
            color: "#111827",
            fontFamily: FONTS.display,
            fontWeight: 700,
            textAlign: "center",
            zIndex: 100,
          }}
        >
          <div style={{ fontSize: 86, lineHeight: 0.9 }}>7</div>
          <div style={{ fontSize: 26, lineHeight: 1.05 }}>DIAS<br />GRÁTIS</div>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          ...(v ? { top: 1430, left: 0, right: 0, justifyContent: "center", flexWrap: "wrap" as const } : { top: 330, left: 1340, flexDirection: "column" as const }),
          display: "flex",
          gap: v ? 14 : 24,
        }}
      >
        {chips.map((c) => (
          <Pill key={c.t} at={c.at} color={C.green} size={v ? 24 : 26}>✓ {c.t}</Pill>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** 9 — CTA final */
const S9Cta: React.FC = () => {
  const frame = useCurrentFrame();
  const v = useVertical();
  const A = "a09_cta";
  const L = (g: number) => g - SCENES.s9;
  const tApp = L(wf(A, "app"));
  const tLibera = L(wf(A, "libera"));
  const url = "app.phonecenter.tech/assinar";
  const typed = Math.floor(interpolate(frame, [tApp, tApp + 90], [0, url.length], clamp));
  const btn = useSpringAt(tLibera - 10);
  const click = interpolate(frame, [tLibera + 30, tLibera + 36, tLibera + 44], [1, 0.94, 1], clamp);
  const pulse = 1 + Math.sin(frame / 9) * 0.015;
  const cursorP = interpolate(frame, [tLibera, tLibera + 30], [0, 1], { ...clamp, easing: EASE });
  const clicked = frame >= tLibera + 36;
  const bw = v ? 940 : 1100;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: v ? 46 : 32, marginTop: v ? -220 : -40 }}>
        <Logo size={v ? 100 : 84} />
        <Headline
          size={v ? 84 : 76}
          lines={[
            { text: "Teste o Intermediário", at: 6 },
            { text: <Grad from="#FDE047" to="#FB923C">7 dias grátis</Grad>, at: 14 },
          ]}
        />
        <div
          style={{
            fontFamily: FONTS.mono,
            fontWeight: 700,
            fontSize: v ? 50 : 52,
            color: "#BFDBFE",
            padding: v ? "20px 34px" : "18px 40px",
            borderRadius: 24,
            background: "rgba(15,23,42,0.85)",
            border: "1.5px solid rgba(147,197,253,0.45)",
            boxShadow: "0 0 50px rgba(59,130,246,0.3)",
            minWidth: v ? 900 : 980,
            textAlign: "center",
          }}
        >
          {url.slice(0, typed)}
          <span style={{ opacity: Math.floor(frame / 15) % 2 ? 1 : 0.15 }}>|</span>
        </div>
        <div style={{ position: "relative", opacity: btn, transform: `translateY(${(1 - btn) * 40}px) scale(${click * pulse})` }}>
          <Img src={HD("cta_button.png")} style={{ width: bw, display: "block", borderRadius: 40, boxShadow: "0 0 80px rgba(124,58,237,0.6)" }} />
          <div
            style={{
              position: "absolute",
              left: bw * 0.5 + interpolate(cursorP, [0, 1], [260, 120]),
              top: interpolate(cursorP, [0, 1], [220, 70]),
              fontSize: 64,
              opacity: cursorP,
              filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.6))",
            }}
          >
            👆
          </div>
        </div>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center", maxWidth: v ? 960 : 1400 }}>
          {["Sem cartão", "Sem fidelidade", "Usuários sem limite", "Cancela pelo painel"].map((t, i) => (
            <Pill key={t} at={20 + i * 8} color={C.green} size={v ? 22 : 20}>✓ {t}</Pill>
          ))}
        </div>
        {clicked && (
          <Pill at={tLibera + 36} color={C.wa} size={v ? 26 : 22}>✓ Loja liberada na hora</Pill>
        )}
      </div>
    </AbsoluteFill>
  );
};

// ════════════════════════════════════════════════════════════════════════════
export const PhoneCenterLeads: React.FC = () => {
  const frame = useCurrentFrame();
  const S = SCENES;
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <Background />
      <Scene from={S.s1} to={S.s2}><S1Gancho /></Scene>
      <Scene from={S.s2} to={S.s3}><S2Sistema /></Scene>
      <Scene from={S.s3} to={S.s4}><S3Passos /></Scene>
      <Scene from={S.s4} to={S.s5}><S4Fiado /></Scene>
      <Scene from={S.s5} to={S.s6}><S5Imei /></Scene>
      <Scene from={S.s6} to={S.s7}><S6Broadcast /></Scene>
      <Scene from={S.s7} to={S.s8}><S7Caderno /></Scene>
      <Scene from={S.s8} to={S.s9}><S8Oferta /></Scene>
      <Sequence from={S.s9}>
        <SceneFade dur={S.end - S.s9 + 40}><S9Cta /></SceneFade>
      </Sequence>
      <Captions />
      <Progress />

      {/* Áudio */}
      <Audio src={staticFile("projects/phonecenter_leads/voz4/voice_neural.mp3")} volume={1} />
      {/* Sem trilha sintética: só voz + efeitos discretos. Para usar uma música licenciada,
          coloque o arquivo em public/music e adicione um <Audio> aqui com volume ~0.06. */}
      <Sfx name="sub_pulse" at={wf("a01_gancho", "fiado")} volume={0.22} />
      <Sfx name="wood_tock" at={wf("a01_gancho", "pensar")} volume={0.2} />
      <Sfx name="velvet_air" at={S.s2} />
      {["estoque", "pdv", "ordem", "atacado"].map((w) => (
        <UiSfx key={w} name="pop_soft" at={wf("a02_sistema", w)} volume={0.14} />
      ))}
      <UiSfx name="whoosh" at={S.s3} volume={0.12} />
      <Sfx name="shutter_click" at={wf("a03_passos", "bot")} />
      <UiSfx name="whoosh" at={S.s4} volume={0.12} />
      <UiSfx name="pop" at={wf("a04_fiado", "abater")} volume={0.14} />
      <UiSfx name="ding" at={wf("a04_fiado", "saldo") - 6} volume={0.14} />
      <UiSfx name="whoosh" at={S.s5} volume={0.12} />
      <UiSfx name="pop" at={wf("a05_imei", "checa")} volume={0.14} />
      <UiSfx name="ding" at={wf("a05_imei", "checa") + 75} volume={0.14} />
      <UiSfx name="whoosh" at={S.s6} volume={0.12} />
      <UiSfx name="pop" at={wf("a06_broadcast", "comando")} volume={0.14} />
      <Sfx name="retro_chime" at={wf("a06_broadcast", "grupos")} volume={0.16} />
      <UiSfx name="whoosh" at={S.s7} volume={0.12} />
      <Sfx name="paper_slap" at={wf("a07_caderno", "mercadophone") - 8} volume={0.16} />
      <UiSfx name="whoosh" at={S.s8} volume={0.12} />
      <Sfx name="kalimba_warm" at={wf("a08_oferta", "sete")} volume={0.22} />
      <Sfx name="velvet_air" at={S.s9} />
      <UiSfx name="click" at={wf("a09_cta", "libera") + 36} volume={0.2} />
      <Sfx name="retro_chime" at={wf("a09_cta", "libera") + 40} volume={0.18} />
    </AbsoluteFill>
  );
};
