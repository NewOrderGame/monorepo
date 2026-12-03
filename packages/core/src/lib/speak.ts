import { getDistance } from 'geolib';
import { Namespace } from 'socket.io';
import {
  CharacterAtWorld,
  Delivery,
  hear,
  NogEvent,
  SpeechMode
} from '@newordergame/common';
import characterAtWorldStore from './store/character-at-world-store';
import { logger } from '@newordergame/common';

const SPEECH_MODES: SpeechMode[] = ['whisper', 'talk', 'shout'];
const MAX_LINE = 200;

// Hearing and voice are not on the character yet. Skill 50 is the base range.
const EAR = { hearing: 50, voice: 50, condition: 1 };

export type SpeechLine = {
  speakerId: string;
  speakerName: string;
  mode: SpeechMode;
  text: string;
  delivery: Exclude<Delivery, 'none'>;
};

export const whoHearsOnStreet = (
  speaker: CharacterAtWorld,
  others: CharacterAtWorld[],
  mode: SpeechMode
): { characterId: string; delivery: SpeechLine['delivery'] }[] => {
  return others.flatMap((listener) => {
    if (listener.characterId === speaker.characterId) {
      return [];
    }
    const distance = getDistance(speaker.coordinates, listener.coordinates);
    const delivery = hear({
      mode,
      footprints: [],
      floors: [],
      speaker: {
        ...EAR,
        spot: { kind: 'outdoor', at: { x: 0, y: 0 } }
      },
      listener: {
        ...EAR,
        spot: { kind: 'outdoor', at: { x: distance, y: 0 } }
      }
    });
    if (delivery === 'none') {
      return [];
    }
    return [{ characterId: listener.characterId, delivery }];
  });
};

export const handleSpeak = (
  namespace: Namespace,
  characterId: string,
  mode: unknown,
  text: unknown
) => {
  if (!isMode(mode) || typeof text !== 'string') {
    return;
  }
  const line = text.trim().slice(0, MAX_LINE);
  if (!line) {
    return;
  }
  const speaker = characterAtWorldStore.get(characterId);
  if (!speaker) {
    return;
  }

  const payload = (delivery: SpeechLine['delivery']): SpeechLine => ({
    speakerId: speaker.characterId,
    speakerName: speaker.nickname,
    mode,
    text: line,
    delivery
  });

  // The speaker always hears their own line. The world still chooses the rest.
  namespace.to(speaker.characterId).emit(NogEvent.SPEECH, payload('clear'));

  whoHearsOnStreet(speaker, characterAtWorldStore.getAll(), mode).forEach(
    (heard) => {
      namespace
        .to(heard.characterId)
        .emit(NogEvent.SPEECH, payload(heard.delivery));
    }
  );

  logger.info({ characterId: speaker.characterId, mode }, 'Spoke');
};

const isMode = (mode: unknown): mode is SpeechMode => {
  return SPEECH_MODES.includes(mode as SpeechMode);
};
