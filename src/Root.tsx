import React from "react";
import { Composition } from "remotion";
import { DemoShowcase } from "./compositions/DemoShowcase";
import {
  LuminaKeynoteTemplate,
  LUMINA_KEYNOTE_DURATION_FRAMES,
} from "./compositions/LuminaKeynoteTemplate";

export const RemotionRoot: React.FC = () => {
  return (
    <>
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
