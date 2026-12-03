import { computeDestinationPoint } from 'geolib';
import {
  CharacterStats,
  DEFAULT_COORDINATES,
  NogEvent,
  NogPage
} from '@newordergame/common';
import { Namespace, Socket } from 'socket.io';
import { createCharacter } from './character';
import { createCharacterAtWorld } from './character-at-world';
import {
  exitEncounter,
  handleCharacterJoinEncounter,
  handleCharactersEncounter,
  handleInitEncounterPage,
  releaseMissedEncounter
} from './encounter';
import {
  clearEncounterSpeech,
  readEncounterSpeech,
  rememberEncounterSpeech
} from './encounter-log';
import { handleSpeak } from './speak';
import characterAtWorldStore from './store/character-at-world-store';
import characterStore from './store/character-store';
import encounterStore from './store/encounter-store';

jest.mock('./store/encounter-socket-store', () => ({
  getEncounterSocket: () => ({ emit: jest.fn() })
}));

const stats: CharacterStats = {
  outlook: { 0: 0, 1: 0, 2: 0 },
  speed: 4,
  sightRange: 100
};

const roomsOf = (eventName: string, to: jest.Mock, emit: jest.Mock) => {
  return to.mock.calls
    .map((call, index) => ({
      room: call[0] as string,
      event: emit.mock.calls[index]?.[0] as string
    }))
    .filter((call) => call.event === eventName)
    .map((call) => call.room);
};

describe('joining an encounter that is already open', () => {
  const emit = jest.fn();
  const to = jest.fn(() => ({ emit }));
  const gameNamespace = { to } as unknown as Namespace;

  beforeEach(() => {
    emit.mockClear();
    to.mockClear();
    characterStore.clear();
    characterAtWorldStore.clear();
    encounterStore.clear();
    clearEncounterSpeech();

    const staying = createCharacter({
      characterId: 'a',
      nickname: 'raptorok',
      stats
    });
    staying.page = NogPage.ENCOUNTER;
    staying.encounterId = 'meet-1';
    characterStore.set('a', { ...staying });

    const arriving = createCharacter({
      characterId: 'b',
      nickname: 'Artemko',
      stats
    });
    characterAtWorldStore.set(
      'b',
      createCharacterAtWorld({ character: arriving })
    );

    encounterStore.set('meet-1', {
      encounterId: 'meet-1',
      participants: [{ characterId: 'a', nickname: 'raptorok' }],
      coordinates: DEFAULT_COORDINATES,
      buildingId: null
    });
  });

  it('adds the newcomer and lets them hear the person already there', () => {
    handleCharacterJoinEncounter('b', 'meet-1', gameNamespace);

    expect(
      encounterStore
        .get('meet-1')
        ?.participants.map((person) => person.nickname)
    ).toEqual(['raptorok', 'Artemko']);
    expect(characterAtWorldStore.get('b')).toBeUndefined();

    handleSpeak(gameNamespace, 'a', 'talk', 'still here');

    expect(readEncounterSpeech('meet-1')).toEqual([
      {
        speakerId: 'a',
        speakerName: 'raptorok',
        mode: 'talk',
        text: 'still here'
      }
    ]);
    expect(roomsOf(NogEvent.SPEECH, to, emit)).toEqual(
      expect.arrayContaining(['a', 'b'])
    );
  });

  it('does not add the same person twice', () => {
    handleCharacterJoinEncounter('b', 'meet-1', gameNamespace);
    const back = characterStore.get('b');
    if (!back) {
      throw new Error('Arriving character missing');
    }
    characterAtWorldStore.set('b', createCharacterAtWorld({ character: back }));

    handleCharacterJoinEncounter('b', 'meet-1', gameNamespace);

    expect(encounterStore.get('meet-1')?.participants).toHaveLength(2);
  });

  it('sends the meeting lines when the page opens again', async () => {
    rememberEncounterSpeech('meet-1', {
      speakerId: 'a',
      speakerName: 'raptorok',
      mode: 'talk',
      text: 'before the reload'
    });
    const socket = {
      id: 'sock',
      emit: jest.fn(),
      data: {}
    } as unknown as Socket;

    await handleInitEncounterPage(socket, gameNamespace, 'a')();

    expect(socket.emit).toHaveBeenCalledWith(NogEvent.INIT_ENCOUNTER_PAGE, {
      participants: [{ characterId: 'a', nickname: 'raptorok' }],
      lines: [
        {
          speakerId: 'a',
          speakerName: 'raptorok',
          mode: 'talk',
          text: 'before the reload'
        }
      ]
    });
  });

  it('sends a character back to the world when the meeting is already gone', async () => {
    const staying = characterStore.get('a');
    if (!staying) {
      throw new Error('Staying character missing');
    }
    staying.encounterId = 'gone';
    characterStore.set('a', { ...staying });
    encounterStore.clear();

    const socket = {
      id: 'sock',
      emit: jest.fn(),
      data: { characterId: 'a' }
    } as unknown as Socket;

    await handleInitEncounterPage(socket, gameNamespace, 'a')();

    expect(characterStore.get('a')?.page).toBe(NogPage.WORLD);
    expect(characterStore.get('a')?.encounterId).toBeNull();
    expect(roomsOf(NogEvent.REDIRECT, to, emit)).toEqual(['a']);
  });

  it('forgets the lines when the last person leaves', () => {
    rememberEncounterSpeech('meet-1', {
      speakerId: 'a',
      speakerName: 'raptorok',
      mode: 'talk',
      text: 'bye'
    });
    const staying = characterStore.get('a');
    const encounter = encounterStore.get('meet-1');
    if (!staying || !encounter) {
      throw new Error('Meeting missing');
    }

    exitEncounter({ encounter, characterA: staying, gameNamespace });

    expect(encounterStore.get('meet-1')).toBeUndefined();
    expect(readEncounterSpeech('meet-1')).toEqual([]);
  });
});

describe('a meeting that did not catch both people', () => {
  beforeEach(() => {
    characterStore.clear();
    characterAtWorldStore.clear();
    encounterStore.clear();
    clearEncounterSpeech();
  });

  const stand = (characterId: string, nickname: string) => {
    const character = createCharacter({ characterId, nickname, stats });
    characterAtWorldStore.set(
      characterId,
      createCharacterAtWorld({ character })
    );
    return character;
  };

  it('does not start while either person is still cooling down', () => {
    stand('a', 'raptorok');
    const cooling = stand('b', 'Artemko');
    cooling.encounterEndTime = Date.now();
    characterStore.set('b', { ...cooling });

    handleCharactersEncounter('a', 'b');

    expect(encounterStore.getAll()).toEqual([]);
    expect(characterStore.get('a')?.encounterId).toBeNull();
    expect(characterStore.get('b')?.encounterId).toBeNull();
  });

  it('drops the link when the person is still on the map and far from it', () => {
    const walker = stand('a', 'Artemko');
    walker.encounterId = 'meet-far';
    characterStore.set('a', { ...walker });
    const away = computeDestinationPoint(DEFAULT_COORDINATES, 200, 0);
    encounterStore.set('meet-far', {
      encounterId: 'meet-far',
      participants: [{ characterId: 'a', nickname: 'Artemko' }],
      coordinates: { lat: away.latitude, lng: away.longitude },
      buildingId: null
    });

    releaseMissedEncounter('a');

    expect(characterStore.get('a')?.encounterId).toBeNull();
    expect(encounterStore.get('meet-far')).toBeUndefined();
  });

  it('keeps the link while the person can still step in', () => {
    const walker = stand('a', 'Artemko');
    walker.encounterId = 'meet-near';
    characterStore.set('a', { ...walker });
    encounterStore.set('meet-near', {
      encounterId: 'meet-near',
      participants: [{ characterId: 'a', nickname: 'Artemko' }],
      coordinates: DEFAULT_COORDINATES,
      buildingId: null
    });

    releaseMissedEncounter('a');

    expect(characterStore.get('a')?.encounterId).toBe('meet-near');
    expect(encounterStore.get('meet-near')?.participants).toHaveLength(1);
  });
});
