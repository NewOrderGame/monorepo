import characterStore from './store/character-store';
import moment from 'moment';
import {
  Character,
  Encounter,
  EncounterParticipant,
  GeoCoordinates,
  NogCharacterId,
  NogEncounterId,
  NogEvent,
  NogPage,
  logger
} from '@newordergame/common';
import encounterStore from './store/encounter-store';
import { Namespace, Socket } from 'socket.io';
import { createCharacterAtWorld } from './character-at-world';
import characterAtWorldStore from './store/character-at-world-store';
import { getCenter, getDistance } from 'geolib';
import {
  DISTANCE_ACCURACY,
  ENCOUNTER_COOL_DOWN_TIME,
  ENCOUNTER_DISTANCE
} from './constants';
import {
  getEncounterSocket,
  setEncounterSocket
} from './store/encounter-socket-store';
import { nanoid } from 'nanoid';
import { forgetEncounterSpeech, readEncounterSpeech } from './encounter-log';
import {
  dropDoorApproach,
  handleDescribeBuilding,
  handleEnterBuildingCommit,
  handleStepBuildingCommit
} from './building';

export const handleEncounterServiceConnection = (encounterSocket: Socket) => {
  const isEncounterService =
    encounterSocket.handshake.auth.encounterServiceSecret ===
    process.env.NOG_ENCOUNTER_SERVICE_SECRET;

  if (!isEncounterService) {
    return;
  }

  encounterSocket.emit(NogEvent.CONNECTED);
  logger.info('Encounter service connected');
  setEncounterSocket(encounterSocket);

  encounterSocket.on(
    NogEvent.LOOK_AROUND_COMMIT,
    (payload: { characterId?: string }) => {
      if (!payload?.characterId) {
        return;
      }
      encounterSocket.nsp
        .to(payload.characterId)
        .emit(NogEvent.LOOK_AROUND_COMMIT, payload);
      logger.info({ characterId: payload.characterId }, 'Look around');
    }
  );

  encounterSocket.on(
    NogEvent.ENTER_BUILDING_COMMIT,
    handleEnterBuildingCommit(encounterSocket.nsp)
  );

  encounterSocket.on(
    NogEvent.DESCRIBE_BUILDING,
    handleDescribeBuilding(encounterSocket.nsp)
  );

  encounterSocket.on(
    NogEvent.STEP_BUILDING_COMMIT,
    handleStepBuildingCommit(encounterSocket.nsp)
  );

  // encounterSocket.on(
  //   NogEvent.CREATE_ENCOUNTER_COMMIT,
  //   (coordinates: GeoCoordinates) => {
  //     const encounter = createEncounter();
  //   }
  // );
};

const admitParticipant = (encounter: Encounter, character: Character) => {
  const present = encounter.participants.some(
    (participant) => participant.characterId === character.characterId
  );
  if (present) {
    return false;
  }
  encounter.participants = [
    ...encounter.participants,
    {
      characterId: character.characterId,
      nickname: character.nickname
    }
  ];
  return true;
};

const publishEncounter = (encounter: Encounter, gameNamespace: Namespace) => {
  const lines = readEncounterSpeech(encounter.encounterId);
  const participants = encounter.participants.map((participant) => ({
    ...participant
  }));
  encounter.participants.forEach((participant) => {
    gameNamespace
      .to(participant.characterId)
      .emit(NogEvent.INIT_ENCOUNTER_PAGE, {
        participants,
        lines
      });
  });
};

const cooledDown = (character: Character, now: number) => {
  if (!character.encounterEndTime) {
    return true;
  }
  return (
    moment(character.encounterEndTime)
      .add(ENCOUNTER_COOL_DOWN_TIME, 'second')
      .diff(now) <= 0
  );
};

const clearCooldown = (character: Character) => {
  if (!character.encounterEndTime) {
    return;
  }
  character.encounterEndTime = null;
  characterStore.set(character.characterId, { ...character });
};

// Creating a meeting writes encounterId before the next tick pulls you in.
// If you are still on the map and already outside that spot, the link is
// stale and would block every later meeting.
export const releaseMissedEncounter = (characterId: NogCharacterId) => {
  const onMap = characterAtWorldStore.get(characterId);
  const character = characterStore.get(characterId);
  if (!onMap || !character?.encounterId) {
    return;
  }

  const encounter = encounterStore.get(character.encounterId);
  if (!encounter) {
    character.encounterId = null;
    characterStore.set(character.characterId, { ...character });
    return;
  }

  const distance = getDistance(
    {
      latitude: onMap.coordinates.lat,
      longitude: onMap.coordinates.lng
    },
    {
      latitude: encounter.coordinates.lat,
      longitude: encounter.coordinates.lng
    },
    DISTANCE_ACCURACY
  );
  if (distance <= ENCOUNTER_DISTANCE) {
    return;
  }

  encounter.participants = encounter.participants.filter(
    (participant) => participant.characterId !== character.characterId
  );
  character.encounterId = null;
  characterStore.set(character.characterId, { ...character });

  if (!encounter.participants.length) {
    encounterStore.delete(encounter.encounterId);
    forgetEncounterSpeech(encounter.encounterId);
    return;
  }

  encounterStore.set(encounter.encounterId, encounter);
  logger.info(
    {
      characterId: character.characterId,
      encounterId: encounter.encounterId
    },
    'Missed the meeting'
  );
};

export const dropFromEncounter = (
  characterId: NogCharacterId,
  gameNamespace: Namespace
) => {
  const character = characterStore.get(characterId);
  if (!character?.encounterId) {
    return;
  }
  const encounter = encounterStore.get(character.encounterId);
  character.encounterId = null;
  characterStore.set(character.characterId, { ...character });
  if (!encounter) {
    return;
  }

  encounter.participants = encounter.participants.filter(
    (participant) => participant.characterId !== characterId
  );
  if (!encounter.participants.length) {
    encounterStore.delete(encounter.encounterId);
    forgetEncounterSpeech(encounter.encounterId);
    return;
  }
  if (encounter.participants.length === 1) {
    const last = characterStore.get(encounter.participants[0].characterId);
    if (last) {
      exitEncounter({ encounter, characterA: last, gameNamespace });
    }
    return;
  }
  encounterStore.set(encounter.encounterId, encounter);
  publishEncounter(encounter, gameNamespace);
};

const returnToStreet = (character: Character) => {
  characterAtWorldStore.set(
    character.characterId,
    createCharacterAtWorld({ character })
  );
};

const releaseToWorld = (character: Character, gameNamespace: Namespace) => {
  character.encounterId = null;
  character.page = NogPage.WORLD;
  characterStore.set(character.characterId, { ...character });
  returnToStreet(character);
  gameNamespace.to(character.characterId).emit(NogEvent.REDIRECT, {
    page: NogPage.WORLD
  });
};

export const createEncounter = (
  participants: EncounterParticipant[],
  coordinates: GeoCoordinates
) => {
  return {
    encounterId: nanoid(),
    startTime: Date.now(),
    participants,
    coordinates,
    buildingId: null
    // units: Unit[];
    // weather: Weather;
  };
};

export const handleCharactersEncounter = (
  characterIdA: NogCharacterId,
  characterIdB: NogCharacterId
) => {
  const characterAtWorldA = characterAtWorldStore.get(characterIdA);
  const characterAtWorldB = characterAtWorldStore.get(characterIdB);

  if (!characterAtWorldA || !characterAtWorldB) {
    return;
  }

  if (characterAtWorldA.characterId === characterAtWorldB.characterId) {
    return;
  }

  const distance = getDistance(
    {
      latitude: characterAtWorldA.coordinates.lat,
      longitude: characterAtWorldA.coordinates.lng
    },
    {
      latitude: characterAtWorldB.coordinates.lat,
      longitude: characterAtWorldB.coordinates.lng
    },
    DISTANCE_ACCURACY
  );

  const characterA = characterStore.get(characterAtWorldA.characterId);
  const characterB = characterStore.get(characterAtWorldB.characterId);

  if (!characterA || !characterB) {
    logger.error('Character not found');
    return;
  }

  const now = moment().valueOf();
  const readyA = cooledDown(characterA, now);
  const readyB = cooledDown(characterB, now);
  if (readyA) {
    clearCooldown(characterA);
  }
  if (readyB) {
    clearCooldown(characterB);
  }

  if (characterA.encounterId || characterB.encounterId) {
    return;
  }

  if (distance <= ENCOUNTER_DISTANCE && readyA && readyB) {
    const encounterServiceSocket = getEncounterSocket();

    if (!encounterServiceSocket) {
      logger.error('Encounter service is missing');
      return;
    }

    logger.info(
      {
        characterAtWorldA: {
          characterId: characterAtWorldA.characterId,
          nickname: characterAtWorldA.nickname
        },
        characterAtWorldB: {
          characterId: characterAtWorldB.characterId,
          nickname: characterAtWorldB.nickname
        }
      },
      'Encounter'
    );
    const center = getCenter([
      characterAtWorldA.coordinates,
      characterAtWorldB.coordinates
    ]);

    if (!center) {
      logger.error('Could not find center');
      return;
    }

    const centerCoordinates = {
      lat: center.latitude,
      lng: center.longitude
    };

    encounterServiceSocket.emit(NogEvent.CREATE_ENCOUNTER, {
      characterIdA: characterA.characterId,
      characterIdB: characterB.characterId,
      coordinates: centerCoordinates
    });

    const encounter = createEncounter(
      [
        {
          characterId: characterA.characterId,
          nickname: characterA.nickname
        },
        {
          characterId: characterB.characterId,
          nickname: characterB.nickname
        }
      ],
      centerCoordinates
    );
    encounterStore.set(encounter.encounterId, encounter);
    characterStore.set(characterA.characterId, {
      ...characterA,
      encounterId: encounter.encounterId
    });
    characterStore.set(characterB.characterId, {
      ...characterB,
      encounterId: encounter.encounterId
    });
  }
};

export const handleCharacterJoinEncounter = (
  characterId: NogCharacterId,
  encounterId: NogEncounterId,
  gameNamespace: Namespace
) => {
  const characterAtWorld = characterAtWorldStore.get(characterId);
  const encounter = encounterStore.get(encounterId);

  if (!characterAtWorld || !encounter) {
    return;
  }

  const distance = getDistance(
    {
      latitude: characterAtWorld.coordinates.lat,
      longitude: characterAtWorld.coordinates.lng
    },
    {
      latitude: encounter.coordinates.lat,
      longitude: encounter.coordinates.lng
    },
    DISTANCE_ACCURACY
  );

  const character = characterStore.get(characterAtWorld.characterId);

  if (!character) {
    logger.error('Character not found');
    return;
  }

  let canEncounter: boolean = true;

  if (character.encounterEndTime) {
    const now = moment().valueOf();
    canEncounter =
      moment(character.encounterEndTime)
        .add(ENCOUNTER_COOL_DOWN_TIME, 'second')
        .diff(now) <= 0;
  }

  if (canEncounter && character.encounterEndTime) {
    character.encounterEndTime = null;
    characterStore.set(character.characterId, {
      ...character
    });
  }

  if (distance <= ENCOUNTER_DISTANCE && canEncounter) {
    logger.info(
      {
        characterAtWorld: {
          characterId: characterAtWorld.characterId,
          nickname: characterAtWorld.nickname
        },
        encounter: {
          characterId: encounter.encounterId
        }
      },
      'Encounter'
    );

    const joined = admitParticipant(encounter, character);
    character.page = NogPage.ENCOUNTER;
    character.encounterId = encounterId;
    character.coordinates = encounter.coordinates;
    characterStore.set(character.characterId, { ...character });
    encounterStore.set(encounterId, encounter);

    characterAtWorldStore.delete(characterAtWorld.characterId);
    dropDoorApproach(characterAtWorld.characterId);

    gameNamespace
      .to(characterAtWorld.characterId)
      .emit(NogEvent.REDIRECT, { page: NogPage.ENCOUNTER });

    if (joined) {
      publishEncounter(encounter, gameNamespace);
    }
  }
};

export const exitEncounter = ({
  encounter,
  characterA,
  gameNamespace
}: {
  encounter: Encounter;
  characterA: Character;
  gameNamespace: Namespace;
}) => {
  if (characterA) {
    characterA.encounterId = null;
    characterA.page = NogPage.WORLD;
    characterA.encounterEndTime = moment().valueOf();
    characterA.coordinates = encounter.coordinates;

    characterStore.set(characterA.characterId, {
      ...characterA
    });
    returnToStreet(characterA);

    encounter.participants = encounter.participants.filter(
      (participant) => participant.characterId !== characterA.characterId
    );

    if (!encounter.participants.length) {
      encounterStore.delete(encounter.encounterId);
      forgetEncounterSpeech(encounter.encounterId);
    } else {
      encounterStore.set(encounter.encounterId, encounter);
      publishEncounter(encounter, gameNamespace);
    }

    gameNamespace.to(characterA.characterId).emit(NogEvent.REDIRECT, {
      page: NogPage.WORLD
    });
  }
};

export const handleExitEncounter =
  (socket: Socket, gameNamespace: Namespace) => () => {
    if (!socket.data.characterId) {
      logger.error('There should be character ID');
    }
    const characterA = characterStore.get(socket.data.characterId);

    if (!characterA) {
      logger.error('Character A not found');
      return;
    }

    const encounter = encounterStore.get(characterA.encounterId as string);

    if (!encounter) {
      logger.info(
        { characterId: characterA.characterId },
        'Encounter already gone, returning to the world'
      );
      releaseToWorld(characterA, gameNamespace);
      return;
    }

    exitEncounter({ encounter, characterA, gameNamespace });
  };

export const handleInitEncounterPage =
  (socket: Socket, gameNamespace: Namespace, characterId: string) =>
  async () => {
    logger.info({ socketId: socket.id }, 'Encounter init');

    const character = characterStore.get(characterId);
    if (!character) {
      socket.emit(NogEvent.REDIRECT, {
        page: NogPage.CHARACTER
      });
      return;
    }

    if (character.page !== NogPage.ENCOUNTER) {
      return;
    }

    const encounter: Encounter | undefined = encounterStore.get(
      character.encounterId as string
    );
    if (!encounter) {
      logger.info(
        { characterId: character.characterId },
        'Encounter already gone, returning to the world'
      );
      releaseToWorld(character, gameNamespace);
      return;
    }

    if (admitParticipant(encounter, character)) {
      encounterStore.set(encounter.encounterId, encounter);
      publishEncounter(encounter, gameNamespace);
      return;
    }

    socket.emit(NogEvent.INIT_ENCOUNTER_PAGE, {
      participants: encounter.participants.map((participant) => ({
        ...participant
      })),
      lines: readEncounterSpeech(encounter.encounterId)
    });
  };
