import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadSpaceGrotesk } from "@remotion/google-fonts/SpaceGrotesk";
import { loadFont as loadJetBrainsMono } from "@remotion/google-fonts/JetBrainsMono";

const inter = loadInter("normal", {
  weights: ["400", "600", "700", "800", "900"],
  subsets: ["latin"],
});

const spaceGrotesk = loadSpaceGrotesk("normal", {
  weights: ["600", "700"],
  subsets: ["latin"],
});

const jetBrainsMono = loadJetBrainsMono("normal", {
  weights: ["500", "700"],
  subsets: ["latin"],
});

export const FONTS = {
  sans: inter.fontFamily,
  display: spaceGrotesk.fontFamily,
  mono: jetBrainsMono.fontFamily,
};

export interface StudioTheme {
  name: string;
  bg: string;
  bgSecondary: string;
  gridColor: string;
  glowPrimary: string;
  glowSecondary: string;
  text: string;
  textMuted: string;
  cardBg: string;
  cardBorder: string;
  accent: string;
  accentText: string;
  highlight: string;
  highlightText: string;
  danger: string;
  success: string;
  isLight?: boolean;
}

export const THEMES: Record<"goularteDark" | "feyClean" | "editorialPaper", StudioTheme> = {
  goularteDark: {
    name: "Goularte Dark",
    bg: "#090B12",
    bgSecondary: "#111624",
    gridColor: "rgba(148, 163, 184, 0.08)",
    glowPrimary: "rgba(139, 92, 246, 0.28)",
    glowSecondary: "rgba(14, 165, 233, 0.22)",
    text: "#F8FAFC",
    textMuted: "#94A3B8",
    cardBg: "rgba(18, 24, 38, 0.88)",
    cardBorder: "rgba(148, 163, 184, 0.22)",
    accent: "#8B5CF6",
    accentText: "#FFFFFF",
    highlight: "#FACC15",
    highlightText: "#090B12",
    danger: "#F43F5E",
    success: "#10B981",
  },
  feyClean: {
    name: "Fey Clean",
    bg: "#0C1018",
    bgSecondary: "#151C2B",
    gridColor: "rgba(255, 255, 255, 0.06)",
    glowPrimary: "rgba(56, 189, 248, 0.24)",
    glowSecondary: "rgba(250, 204, 21, 0.16)",
    text: "#FFFFFF",
    textMuted: "#9CA3AF",
    cardBg: "rgba(20, 27, 42, 0.92)",
    cardBorder: "rgba(255, 255, 255, 0.15)",
    accent: "#38BDF8",
    accentText: "#090B12",
    highlight: "#FDE047",
    highlightText: "#090B12",
    danger: "#FB7185",
    success: "#34D399",
  },
  editorialPaper: {
    name: "Editorial Paper",
    bg: "#F4EFE6",
    bgSecondary: "#EAE2D3",
    gridColor: "rgba(20, 20, 20, 0.07)",
    glowPrimary: "rgba(250, 204, 21, 0.22)",
    glowSecondary: "rgba(225, 29, 72, 0.12)",
    text: "#141414",
    textMuted: "#57534E",
    cardBg: "rgba(255, 255, 255, 0.94)",
    cardBorder: "rgba(20, 20, 20, 0.14)",
    accent: "#E11D48",
    accentText: "#FFFFFF",
    highlight: "#FFE600",
    highlightText: "#141414",
    danger: "#DC2626",
    success: "#059669",
    isLight: true,
  },
};

export const SPRING_SNAPPY = {
  damping: 15,
  stiffness: 220,
  mass: 0.75,
};

export const SPRING_BOUNCY = {
  damping: 11,
  stiffness: 180,
  mass: 0.85,
};

export const SPRING_SMOOTH = {
  damping: 22,
  stiffness: 120,
  mass: 1,
};
