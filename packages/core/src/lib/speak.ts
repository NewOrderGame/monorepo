import { getDistance } from 'geolib';
import { Namespace } from 'socket.io';
import {
  CharacterAtWorld,
  Delivery,
  EncounterParticipant,
  NogEvent,
  NogPage,
  SpeechMode,
  buildingInSight,
  hearsInside,
  pointOnBuilding,
  logger
} from '@newordergame/common';
import characterAtWorldStore from './store/character-at-world-store';
import characterStore from './store/character-store';
import encounterStore from './store/encounter-store';
import { rememberEncounterSpeech } from './encounter-log';
import { rememberBuildingSpeech } from './building-log';
import { indoorPlace, peopleInBuilding } from './building';

const SPEECH_MODES: SpeechMode[] = ['whisper', 'talk', 'shout'];
const MAX_LINE = 200;

export type SpeechLine = {
  speakerId: string;
  speakerName: string;
  mode: SpeechMode;
  text: string;
  delivery: Exclude<Delivery, 'none'>;
  encounterId?: string;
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

// Someone inside hears a street shout when their own sight reaches the
// shouter, measured from the building they are standing in.
export const whoHearsStreetShoutInside = (
  shouter: { lat: number; lng: number },
  indoors: {
    characterId: string;
    sightRange: number;
    ring: { lat: number; lon: number }[];
  }[]
) => {
  return indoors.flatMap((listener) => {
    if (!buildingInSight(listener.ring, shouter, listener.sightRange)) {
      return [];
    }
    return [{ characterId: listener.characterId, delivery: 'clear' as const }];
  });
};

// An encounter is still one tight spot, so whisper and talk reach everyone
// in it. Hex distance comes later. A shout also reaches the street.
export const whoHearsInMeeting = (
  speakerId: string,
  participants: EncounterParticipant[]
): { characterId: string; delivery: SpeechLine['delivery'] }[] => {
  return participants
    .filter((participant) => participant.characterId !== speakerId)
    .map((participant) => ({
      characterId: participant.characterId,
      delivery: 'clear' as const
    }));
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
  const character = characterStore.get(characterId);
  if (!character) {
    return;
  }

  const payload = (delivery: SpeechLine['delivery']): SpeechLine => ({
    speakerId: character.characterId,
    speakerName: character.nickname,
    mode,
    text: line,
    delivery
  });

  const tell = (id: string, delivery: SpeechLine['delivery']) => {
    namespace.to(id).emit(NogEvent.SPEECH, payload(delivery));
  };

  if (character.page === NogPage.ENCOUNTER && character.encounterId) {
    const encounter = encounterStore.get(character.encounterId);
    if (!encounter) {
      return;
    }
    rememberEncounterSpeech(encounter.encounterId, {
      speakerId: character.characterId,
      speakerName: character.nickname,
      mode,
      text: line
    });
    tell(character.characterId, 'clear');
    whoHearsInMeeting(character.characterId, encounter.participants).forEach(
      (heard) => tell(heard.characterId, heard.delivery)
    );
    if (mode === 'shout') {
      const mouth = {
        characterId: character.characterId,
        coordinates: encounter.coordinates,
        stats: character.stats
      } as CharacterAtWorld;
      whoHearsOnStreet(mouth, characterAtWorldStore.getAll(), 'shout').forEach(
        (heard) =>
          namespace.to(heard.characterId).emit(NogEvent.SPEECH, {
            ...payload(heard.delivery),
            encounterId: encounter.encounterId
          })
      );
    }
    logger.info({ characterId, mode, place: 'encounter' }, 'Spoke');
    return;
  }

  if (
    character.page === NogPage.BUILDING &&
    character.buildingId != null &&
    character.cell
  ) {
    const place = indoorPlace(character.buildingId);
    rememberBuildingSpeech(character.buildingId, {
      speakerId: character.characterId,
      speakerName: character.nickname,
      mode,
      text: line
    });
    tell(character.characterId, 'clear');
    if (place) {
      peopleInBuilding(character.buildingId).forEach((person) => {
        if (
          person.characterId === character.characterId ||
          !hearsInside(place.room, character.cell!, person.cell, mode)
        ) {
          return;
        }
        tell(person.characterId, 'clear');
      });
      if (mode === 'shout') {
        characterAtWorldStore.getAll().forEach((listener) => {
          if (
            !buildingInSight(
              place.ring,
              listener.coordinates,
              listener.stats.sightRange
            )
          ) {
            return;
          }
          const above =
            pointOnBuilding(place.ring) ?? character.exit ?? undefined;
          namespace.to(listener.characterId).emit(NogEvent.SPEECH, {
            ...payload('clear'),
            buildingId: character.buildingId,
            coordinates: above
          });
        });
      }
    }
    logger.info({ characterId, mode, place: 'building' }, 'Spoke');
    return;
  }

  const speaker = characterAtWorldStore.get(characterId);
  if (!speaker || mode !== 'shout') {
    return;
  }

  tell(speaker.characterId, 'clear');
  whoHearsOnStreet(speaker, characterAtWorldStore.getAll(), mode).forEach(
    (heard) => tell(heard.characterId, heard.delivery)
  );
  const indoors = characterStore.getAll().flatMap((listener) => {
    if (listener.buildingId == null) {
      return [];
    }
    const place = indoorPlace(listener.buildingId);
    if (!place?.ring.length) {
      return [];
    }
    return [
      {
        characterId: listener.characterId,
        sightRange: listener.stats.sightRange,
        ring: place.ring
      }
    ];
  });
  whoHearsStreetShoutInside(speaker.coordinates, indoors).forEach((heard) =>
    namespace.to(heard.characterId).emit(NogEvent.SPEECH, {
      ...payload(heard.delivery),
      street: true
    })
  );

  logger.info(
    { characterId: speaker.characterId, mode, place: 'street' },
    'Spoke'
  );
};

const isMode = (mode: unknown): mode is SpeechMode => {
  return SPEECH_MODES.includes(mode as SpeechMode);
};
