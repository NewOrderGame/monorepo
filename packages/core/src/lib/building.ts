import {
  AxialHex,
  Character,
  GeoCoordinates,
  NogEvent,
  NogPage,
  RoomSight,
  logger
} from '@newordergame/common';
import { Namespace, Socket } from 'socket.io';
import characterAtWorldStore from './store/character-at-world-store';
import characterStore from './store/character-store';
import { getEncounterSocket } from './store/encounter-socket-store';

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

    admitToBuilding(character, payload.buildingId, door, payload.exit);
    gameNamespace.to(payload.characterId).emit(NogEvent.REDIRECT, {
      page: NogPage.BUILDING
    });
    logger.info(
      { characterId: payload.characterId, buildingId: payload.buildingId },
      'Entered building'
    );
  };

export const handleExitBuilding = (socket: Socket) => () => {
  const characterId = socket.data.characterId;
  const character = characterId ? characterStore.get(characterId) : undefined;
  if (!character) {
    return;
  }
  const outside = leaveBuilding(character);
  if (!outside) {
    return;
  }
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
  (payload: { characterId?: string; room?: RoomSight | null }) => {
    if (!payload?.characterId) {
      return;
    }
    const character = characterStore.get(payload.characterId);
    gameNamespace.to(payload.characterId).emit(NogEvent.INIT_BUILDING_PAGE, {
      room: payload.room ?? null,
      cell: character?.cell ?? payload.room?.door ?? null
    });
  };
