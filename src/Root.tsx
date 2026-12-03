import React from "react";
import { Composition } from "remotion";
import { DemoShowcase } from "./compositions/DemoShowcase";
import {
  PhoneCenterLeads,
  PHONECENTER_LEADS_FRAMES,
} from "./compositions/PhoneCenterLeads";
import {
  LuminaKeynoteTemplate,
  LUMINA_KEYNOTE_DURATION_FRAMES,
} from "./compositions/LuminaKeynoteTemplate";
import {
  PhoneCenter10Cenas,
  PHONECENTER_10CENAS_DURATION_FRAMES,
} from "./compositions/PhoneCenter10Cenas";
import {
  PoliticaGeladeiraTikTok,
  POLITICA_GELADEIRA_DURATION_FRAMES,
} from "./compositions/PoliticaGeladeiraTikTok";
import {
  PoliticaGeladeiraEditorial,
  POLITICA_V2_DURATION_FRAMES,
} from "./compositions/PoliticaGeladeiraEditorial";
import {
  AstroGeekAndroidAd,
  ASTROGEEK_ANDROID_AD_FRAMES,
} from "./compositions/AstroGeekAndroidAd";
import {
  CienciaCeuNoturno,
  CIENCIA_CEU_FRAMES,
  CIENCIA_CEU_LULA_FRAMES,
} from "./compositions/CienciaCeuNoturno";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="PhoneCenterLeads9x16"
        component={PhoneCenterLeads}
        durationInFrames={PHONECENTER_LEADS_FRAMES}
        fps={60}
        width={1080}
        height={1920}
      />
      <Composition
        id="PhoneCenterLeads16x9"
        component={PhoneCenterLeads}
        durationInFrames={PHONECENTER_LEADS_FRAMES}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="AstroGeekAndroidAd"
        component={AstroGeekAndroidAd}
        durationInFrames={ASTROGEEK_ANDROID_AD_FRAMES}
        fps={60}
        width={1080}
        height={1350}
      />
      <Composition
        id="CienciaCeuNoturnoLula"
        component={CienciaCeuNoturno}
        durationInFrames={CIENCIA_CEU_LULA_FRAMES}
        fps={60}
        width={1080}
        height={1920}
        defaultProps={{ variant: "lula" as const }}
      />
      <Composition
        id="CienciaCeuNoturno"
        component={CienciaCeuNoturno}
        durationInFrames={CIENCIA_CEU_FRAMES}
        fps={60}
        width={1080}
        height={1920}
        defaultProps={{ variant: "default" as const }}
      />
      <Composition
        id="PoliticaGeladeiraEditorial"
        component={PoliticaGeladeiraEditorial}
        durationInFrames={POLITICA_V2_DURATION_FRAMES}
        fps={60}
        width={1080}
        height={1920}
      />
      <Composition
        id="PoliticaGeladeiraTikTok"
        component={PoliticaGeladeiraTikTok}
        durationInFrames={POLITICA_GELADEIRA_DURATION_FRAMES}
        fps={60}
        width={1080}
        height={1920}
      />
      <Composition
        id="PhoneCenter10Cenas16x9"
        component={PhoneCenter10Cenas}
        durationInFrames={PHONECENTER_10CENAS_DURATION_FRAMES}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="PhoneCenter10Cenas9x16"
        component={PhoneCenter10Cenas}
        durationInFrames={PHONECENTER_10CENAS_DURATION_FRAMES}
        fps={60}
        width={1080}
        height={1920}
      />
      <Composition
        id="LuminaKeynote16x9"
        component={LuminaKeynoteTemplate}
        durationInFrames={LUMINA_KEYNOTE_DURATION_FRAMES}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="LuminaKeynote9x16"
        component={LuminaKeynoteTemplate}
        durationInFrames={LUMINA_KEYNOTE_DURATION_FRAMES}
        fps={60}
        width={1080}
        height={1920}
      />
      <Composition
        id="DemoShowcase"
        component={DemoShowcase}
        durationInFrames={654}
        fps={60}
        width={1920}
        height={1080}
        defaultProps={{ themeKey: "goularteDark" as const }}
      />
      <Composition
        id="DemoShowcaseTikTok"
        component={DemoShowcase}
        durationInFrames={654}
        fps={60}
        width={1080}
        height={1920}
        defaultProps={{ themeKey: "feyClean" as const }}
      />
    </>
  );
};
