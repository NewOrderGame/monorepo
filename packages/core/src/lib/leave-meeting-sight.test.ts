import { computeDestinationPoint } from 'geolib';
import {
  CharacterStats,
  DEFAULT_COORDINATES,
  NogEvent,
  NogPage
} from '@newordergame/common';
import { Namespace } from 'socket.io';
import { createCharacter } from './character';
import { createCharacterAtWorld } from './character-at-world';
import { exitEncounter } from './encounter';
import characterAtWorldStore from './store/character-at-world-store';
import characterStore from './store/character-store';
import encounterStore from './store/encounter-store';
import { tickWorld } from './world-engine';

jest.mock('./store/encounter-socket-store', () => ({
  getEncounterSocket: () => ({ emit: jest.fn() })
}));

const stats: CharacterStats = {
  outlook: { 0: 0, 1: 0, 2: 0 },
  speed: 4,
  sightRange: 100
};

const PEOPLE = 10;

const spot = (index: number) => {
  const point = computeDestinationPoint(DEFAULT_COORDINATES, index * 2, 90);
  return { lat: point.latitude, lng: point.longitude };
};

const seenBy = (emit: jest.Mock) => {
  const sight = new Map<string, string[]>();
  emit.mock.calls.forEach((call) => {
    if (call[0] !== NogEvent.CHARACTERS_IN_SIGHT) {
      return;
    }
    const payload = call[1] as {
      characterId: string;
      charactersInSight: { characterId: string }[];
    };
    sight.set(
      payload.characterId,
      payload.charactersInSight.map((person) => person.characterId).sort()
    );
  });
  return sight;
};

describe('leaving a meeting', () => {
  const emit = jest.fn();
  const to = jest.fn(() => ({ emit }));
  const gameNamespace = { to } as unknown as Namespace;

  beforeEach(() => {
    emit.mockClear();
    to.mockClear();
    characterStore.clear();
    characterAtWorldStore.clear();
    encounterStore.clear();
  });

  it('after leaving a meeting the people standing there are not seen', () => {
    const ids = Array.from({ length: PEOPLE }, (_, index) => `user-${index}`);

    ids.forEach((characterId, index) => {
      const character = createCharacter({
        characterId,
        nickname: characterId,
        stats
      });
      character.coordinates = spot(index);
      character.encounterEndTime = Date.now();
      characterStore.set(characterId, { ...character });
    });

    const leaver = characterStore.get('user-0');
    if (!leaver) {
      throw new Error('Leaver missing');
    }
    leaver.page = NogPage.ENCOUNTER;
    leaver.encounterId = 'meet';
    leaver.encounterEndTime = null;
    characterStore.set('user-0', { ...leaver });

    ids.slice(1).forEach((characterId) => {
      const character = characterStore.get(characterId);
      if (!character) {
        throw new Error('Bystander missing');
      }
      characterAtWorldStore.set(
        characterId,
        createCharacterAtWorld({ character })
      );
    });

    encounterStore.set('meet', {
      encounterId: 'meet',
      participants: [{ characterId: 'user-0', nickname: 'user-0' }],
      coordinates: spot(0),
      buildingId: null
    });

    const meeting = encounterStore.get('meet');
    const leaving = characterStore.get('user-0');
    if (!meeting || !leaving) {
      throw new Error('Meeting missing');
    }

    exitEncounter({
      encounter: meeting,
      characterA: leaving,
      gameNamespace
    });
    emit.mockClear();

    tickWorld(gameNamespace);

    const sight = seenBy(emit);
    ids.forEach((characterId) => {
      const others = ids.filter((id) => id !== characterId).sort();
      expect(sight.get(characterId)).toEqual(others);
    });
  });
});
