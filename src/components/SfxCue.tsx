import React from "react";
import { Audio, Sequence, staticFile } from "remotion";

export type LegacySfxName =
  | "pop"
  | "pop_soft"
  | "whoosh"
  | "whoosh_fast"
  | "click"
  | "ding"
  | "thud"
  | "riser"
  | "type"
  | "marker";

export type AnalogSfxName =
  | "paper_slap"
  | "shutter_click"
  | "wood_tock"
  | "kalimba_warm"
  | "tape_stop"
  | "felt_marker"
  | "sub_pulse"
  | "retro_chime"
  | "velvet_air";

export type SfxName = LegacySfxName | AnalogSfxName;

const ANALOG_SET = new Set<string>([
  "paper_slap",
  "shutter_click",
  "wood_tock",
  "kalimba_warm",
  "tape_stop",
  "felt_marker",
  "sub_pulse",
  "retro_chime",
  "velvet_air",
]);

interface SfxCueProps {
  name: SfxName;
  from?: number;
  /** Keep SFX subtle & tactile (recommended 0.14–0.24 over voiceover) */
  volume?: number;
  playbackRate?: number;
}

export const SfxCue: React.FC<SfxCueProps> = ({
  name,
  from = 0,
  volume = 0.18,
  playbackRate = 1,
}) => {
  const folder = ANALOG_SET.has(name) ? "sfx_analog" : "sfx";
  const audio = (
    <Audio
      src={staticFile(`${folder}/${name}.wav`)}
      volume={volume}
      playbackRate={playbackRate}
    />
  );

  if (from > 0) {
    return <Sequence from={from}>{audio}</Sequence>;
  }
  return audio;
};
