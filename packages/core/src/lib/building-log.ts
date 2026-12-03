import { SpeechMode } from '@newordergame/common';

const MAX_BUILDING_LINES = 40;

export type BuildingSpeechLine = {
  speakerId: string;
  speakerName: string;
  mode: SpeechMode;
  text: string;
};

const linesByBuilding = new Map<number, BuildingSpeechLine[]>();

export const rememberBuildingSpeech = (
  buildingId: number,
  line: BuildingSpeechLine
) => {
  const current = linesByBuilding.get(buildingId) ?? [];
  linesByBuilding.set(
    buildingId,
    [...current, { ...line }].slice(-MAX_BUILDING_LINES)
  );
};

export const readBuildingSpeech = (buildingId: number) => {
  return [...(linesByBuilding.get(buildingId) ?? [])];
};
