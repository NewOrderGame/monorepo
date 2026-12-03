import { getDistance } from 'geolib';
import { Namespace } from 'socket.io';
import {
  CharacterAtWorld,
  Delivery,
  NogEvent,
  SpeechMode
} from '@newordergame/common';
import characterAtWorldStore from './store/character-at-world-store';
import { logger } from '@newordergame/common';

const SPEECH_MODES: SpeechMode[] = ['whisper', 'talk', 'shout'];
const MAX_LINE = 200;

export type SpeechLine = {
  speakerId: string;
  speakerName: string;
  mode: SpeechMode;
  text: string;
  delivery: Exclude<Delivery, 'none'>;
};

// On the world map only a shout carries, and only to someone who can see
// the speaker. Whisper and talk wait for an encounter or a building.
export const whoHearsOnStreet = (
  speaker: CharacterAtWorld,
  others: CharacterAtWorld[],
  mode: SpeechMode
): { characterId: string; delivery: SpeechLine['delivery'] }[] => {
  if (mode !== 'shout') {
    return [];
  }
  return others.flatMap((listener) => {
    if (listener.characterId === speaker.characterId) {
      return [];
    }
    const distance = getDistance(speaker.coordinates, listener.coordinates);
    if (distance > listener.stats.sightRange) {
      return [];
    }
    return [{ characterId: listener.characterId, delivery: 'clear' as const }];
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
  if (mode !== 'shout') {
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
