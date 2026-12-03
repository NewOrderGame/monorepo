import { SpeechMode } from '@newordergame/common';

// The meeting keeps what was said until the last person leaves.
// A reload asks for this list. A server restart clears it with the process.

const MAX_ENCOUNTER_LINES = 40;

export type EncounterSpeechLine = {
  speakerId: string;
  speakerName: string;
  mode: SpeechMode;
  text: string;
};

const linesByEncounter = new Map<string, EncounterSpeechLine[]>();

export const rememberEncounterSpeech = (
  encounterId: string,
  line: EncounterSpeechLine
) => {
  const current = linesByEncounter.get(encounterId) ?? [];
  const next = [...current, { ...line }].slice(-MAX_ENCOUNTER_LINES);
  linesByEncounter.set(encounterId, next);
};

export const readEncounterSpeech = (
  encounterId: string
): EncounterSpeechLine[] => {
  return [...(linesByEncounter.get(encounterId) ?? [])];
};

export const forgetEncounterSpeech = (encounterId: string) => {
  linesByEncounter.delete(encounterId);
};

export const clearEncounterSpeech = () => {
  linesByEncounter.clear();
};
