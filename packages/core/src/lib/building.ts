import {
  AxialHex,
  Character,
  GeoCoordinates,
  Hexagon,
  NogEvent,
  NogPage,
  RoomSight,
  logger
} from '@newordergame/common';
import { Namespace, Socket } from 'socket.io';
import characterAtWorldStore from './store/character-at-world-store';
import characterStore from './store/character-store';
import { getEncounterSocket } from './store/encounter-socket-store';
import { readBuildingSpeech } from './building-log';

const routes = new Map<string, AxialHex[]>();

type IndoorPlace = {
  room: RoomSight;
  ring: { lat: number; lon: number }[];
};

const places = new Map<number, IndoorPlace>();

export const rememberIndoorPlace = (
  buildingId: number,
  room: RoomSight | null | undefined,
  ring?: { lat: number; lon: number }[]
) => {
  if (!room) {
    return;
  }
  const previous = places.get(buildingId);
  places.set(buildingId, {
    room,
    ring: ring && ring.length ? ring : previous?.ring ?? []
  });
};

export const indoorPlace = (buildingId: number) => places.get(buildingId);

export const peopleInBuilding = (buildingId: number) => {
  return characterStore.getAll().flatMap((character) => {
    if (character.buildingId !== buildingId || !character.cell) {
      return [];
    }
    return [
      {
        characterId: character.characterId,
        nickname: character.nickname,
        cell: character.cell
      }
    ];
  });
};

export const publishBuilding = (
  buildingId: number,
  gameNamespace: Namespace
) => {
  const people = peopleInBuilding(buildingId);
  people.forEach((person) => {
    gameNamespace.to(person.characterId).emit(NogEvent.BUILDING_PRESENCE, {
      people
    });
  });
};

export const clearIndoorRoute = (characterId: string) => {
  routes.delete(characterId);
};

export const beginIndoorWalk = (
  character: Character,
  from: AxialHex,
  path: AxialHex[]
) => {
  if (!path.length) {
    clearIndoorRoute(character.characterId);
    return null;
  }
  const [first, ...rest] = path;
  const moved = takeStep(character, from, first);
  if (!moved) {
    return null;
  }
  if (rest.length) {
    routes.set(character.characterId, rest);
  } else {
    clearIndoorRoute(character.characterId);
  }
  return moved;
};

export const advanceIndoorSteps = (gameNamespace: Namespace) => {
  Array.from(routes.entries()).forEach(([characterId, path]) => {
    const character = characterStore.get(characterId);
    const next = path[0];
    if (
      !character?.cell ||
      !next ||
      Hexagon.axialDistance(character.cell, next) !== 1
    ) {
      clearIndoorRoute(characterId);
      return;
    }
    const rest = path.slice(1);
    if (rest.length) {
      routes.set(characterId, rest);
    } else {
      clearIndoorRoute(characterId);
    }
    const moved = takeStep(character, character.cell, next);
    if (!moved?.cell || moved.buildingId == null) {
      clearIndoorRoute(characterId);
      return;
    }
    publishBuilding(moved.buildingId, gameNamespace);
    gameNamespace
      .to(characterId)
      .emit(NogEvent.STEP_BUILDING_COMMIT, { cell: moved.cell });
  });
};

export const admitToBuilding = (
  character: Character,
  buildingId: number,
  door: AxialHex,
  exit: GeoCoordinates
) => {
  characterAtWorldStore.delete(character.characterId);
  const indoors: Character = {
    ...character,
    buildingId,
    cell: door,
    exit,
    page: NogPage.BUILDING
  };
  characterStore.set(character.characterId, indoors);
  return indoors;
};

export const leaveBuilding = (character: Character) => {
  if (character.buildingId == null || !character.exit) {
    return null;
  }
  const outside: Character = {
    ...character,
    coordinates: character.exit,
    buildingId: null,
    cell: null,
    exit: null,
    page: NogPage.WORLD
  };
  clearIndoorRoute(character.characterId);
  characterStore.set(character.characterId, outside);
  return outside;
};

export const handleEnterBuilding = (socket: Socket) => (buildingId: number) => {
  const characterId = socket.data.characterId;
  const character = characterId ? characterStore.get(characterId) : undefined;
  const atWorld = characterId
    ? characterAtWorldStore.get(characterId)
    : undefined;
  const encounterSocket = getEncounterSocket();

  if (
    typeof buildingId !== 'number' ||
    !character ||
    !atWorld ||
    character.encounterId ||
    !encounterSocket
  ) {
    socket.emit(NogEvent.ENTER_BUILDING_COMMIT, { room: null });
    return;
  }

  encounterSocket.emit(NogEvent.ENTER_BUILDING, {
    characterId: character.characterId,
    buildingId,
    coordinates: atWorld.coordinates
  });
};

export const handleEnterBuildingCommit =
  (gameNamespace: Namespace) =>
  (payload: {
    characterId?: string;
    buildingId?: number;
    room?: RoomSight | null;
    exit?: GeoCoordinates | null;
    ring?: { lat: number; lon: number }[];
  }) => {
    if (!payload?.characterId) {
      return;
    }
    const character = characterStore.get(payload.characterId);
    const atWorld = characterAtWorldStore.get(payload.characterId);
    const door = payload.room?.door;
    if (
      !character ||
      !atWorld ||
      !payload.room ||
      !door ||
      !payload.exit ||
      payload.buildingId == null
    ) {
      gameNamespace
        .to(payload.characterId)
        .emit(NogEvent.ENTER_BUILDING_COMMIT, { room: null });
      return;
    }

    rememberIndoorPlace(payload.buildingId, payload.room, payload.ring);
    admitToBuilding(character, payload.buildingId, door, payload.exit);
    publishBuilding(payload.buildingId, gameNamespace);
    gameNamespace.to(payload.characterId).emit(NogEvent.REDIRECT, {
      page: NogPage.BUILDING
    });
    logger.info(
      { characterId: payload.characterId, buildingId: payload.buildingId },
      'Entered building'
    );
  };

export const takeStep = (
  character: Character,
  from: AxialHex,
  to: AxialHex
) => {
  if (
    character.buildingId == null ||
    !character.cell ||
    character.cell.x !== from.x ||
    character.cell.y !== from.y
  ) {
    return null;
  }
  const moved: Character = { ...character, cell: to };
  characterStore.set(character.characterId, moved);
  return moved;
};

export const handleStepBuilding =
  (socket: Socket) => (to: { x?: number; y?: number }) => {
    const characterId = socket.data.characterId;
    const character = characterId ? characterStore.get(characterId) : undefined;
    const encounterSocket = getEncounterSocket();
    if (
      !character?.buildingId ||
      !character.cell ||
      !encounterSocket ||
      typeof to?.x !== 'number' ||
      typeof to?.y !== 'number'
    ) {
      return;
    }
    encounterSocket.emit(NogEvent.STEP_BUILDING, {
      characterId: character.characterId,
      buildingId: character.buildingId,
      from: character.cell,
      to: { x: to.x, y: to.y }
    });
  };

export const handleStepBuildingCommit =
  (gameNamespace: Namespace) =>
  (payload: {
    characterId?: string;
    buildingId?: number;
    from?: AxialHex;
    path?: AxialHex[];
  }) => {
    if (!payload?.characterId || !payload.from || !payload.path?.length) {
      return;
    }
    const character = characterStore.get(payload.characterId);
    if (!character || character.buildingId !== payload.buildingId) {
      return;
    }
    const moved = beginIndoorWalk(character, payload.from, payload.path);
    if (!moved?.cell || moved.buildingId == null) {
      return;
    }
    publishBuilding(moved.buildingId, gameNamespace);
    gameNamespace
      .to(payload.characterId)
      .emit(NogEvent.STEP_BUILDING_COMMIT, { cell: moved.cell });
    logger.info(
      { characterId: payload.characterId, cell: moved.cell },
      'Stepped inside'
    );
  };

export const handleExitBuilding = (socket: Socket) => () => {
  const characterId = socket.data.characterId;
  const character = characterId ? characterStore.get(characterId) : undefined;
  if (!character) {
    return;
  }
  const buildingId = character.buildingId;
  const outside = leaveBuilding(character);
  if (!outside || buildingId == null) {
    return;
  }
  publishBuilding(buildingId, socket.nsp);
  socket.emit(NogEvent.REDIRECT, { page: NogPage.WORLD });
  logger.info({ characterId: outside.characterId }, 'Left building');
};

export const handleInitBuildingPage = (socket: Socket) => () => {
  const characterId = socket.data.characterId;
  const character = characterId ? characterStore.get(characterId) : undefined;
  const encounterSocket = getEncounterSocket();
  if (!character?.buildingId || !encounterSocket) {
    socket.emit(NogEvent.INIT_BUILDING_PAGE, { room: null, cell: null });
    return;
  }
  encounterSocket.emit(NogEvent.DESCRIBE_BUILDING, {
    characterId: character.characterId,
    buildingId: character.buildingId
  });
};

export const handleDescribeBuilding =
  (gameNamespace: Namespace) =>
  (payload: {
    characterId?: string;
    room?: RoomSight | null;
    ring?: { lat: number; lon: number }[];
  }) => {
    if (!payload?.characterId) {
      return;
    }
    const character = characterStore.get(payload.characterId);
    if (character?.buildingId && payload.room) {
      rememberIndoorPlace(character.buildingId, payload.room, payload.ring);
    }
    gameNamespace.to(payload.characterId).emit(NogEvent.INIT_BUILDING_PAGE, {
      room: payload.room ?? null,
      cell: character?.cell ?? payload.room?.door ?? null,
      people: character?.buildingId
        ? peopleInBuilding(character.buildingId)
        : [],
      lines: character?.buildingId
        ? readBuildingSpeech(character.buildingId)
        : []
    });
  };
