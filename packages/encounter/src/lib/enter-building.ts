import {
  AxialHex,
  GeoCoordinates,
  NogEvent,
  RoomSight,
  Utils,
  describeRoom,
  logger,
  stepInside,
  streetBesideDoor
} from '@newordergame/common';
import { Socket } from 'socket.io-client';

const rooms = new Map<number, RoomSight>();

const rememberRoom = (buildingId: number, room: RoomSight) => {
  rooms.set(buildingId, room);
};

const roomFor = async (buildingId: number) => {
  const cached = rooms.get(buildingId);
  if (cached) {
    return cached;
  }
  const way = await Utils.Overpass.getWay(buildingId);
  if (!way) {
    return null;
  }
  const entrances = await Utils.Overpass.getEntrancesNear(way);
  const room = describeRoom(way, entrances);
  if (room) {
    rememberRoom(buildingId, room);
  }
  return room;
};

const fail = (gameSocket: Socket, characterId: string) => {
  gameSocket.emit(NogEvent.ENTER_BUILDING_COMMIT, {
    characterId,
    buildingId: null,
    room: null,
    exit: null
  });
};

export const handleEnterBuilding =
  (gameSocket: Socket) =>
  async ({
    characterId,
    buildingId,
    coordinates
  }: {
    characterId: string;
    buildingId: number;
    coordinates: GeoCoordinates;
  }) => {
    try {
      const way = await Utils.Overpass.getWay(buildingId);
      const inside =
        way && Utils.Overpass.determineBuilding(coordinates, [way]);
      if (!way || !inside) {
        fail(gameSocket, characterId);
        return;
      }
      const entrances = await Utils.Overpass.getEntrancesNear(way);
      const room = describeRoom(way, entrances);
      if (room) {
        rememberRoom(buildingId, room);
      }
      const exit = room?.door ? streetBesideDoor(way, room.door) : null;
      if (!room?.door || !exit) {
        fail(gameSocket, characterId);
        return;
      }
      gameSocket.emit(NogEvent.ENTER_BUILDING_COMMIT, {
        characterId,
        buildingId,
        room,
        exit
      });
      logger.info({ characterId, buildingId }, 'Door is open');
    } catch (error) {
      logger.error({ error, characterId, buildingId }, 'Enter building failed');
      fail(gameSocket, characterId);
    }
  };

export const handleDescribeBuilding =
  (gameSocket: Socket) =>
  async ({
    characterId,
    buildingId
  }: {
    characterId: string;
    buildingId: number;
  }) => {
    try {
      const room = await roomFor(buildingId);
      gameSocket.emit(NogEvent.DESCRIBE_BUILDING, { characterId, room });
    } catch (error) {
      logger.error(
        { error, characterId, buildingId },
        'Describe building failed'
      );
      gameSocket.emit(NogEvent.DESCRIBE_BUILDING, { characterId, room: null });
    }
  };

export const handleStepBuilding =
  (gameSocket: Socket) =>
  async ({
    characterId,
    buildingId,
    from,
    to
  }: {
    characterId: string;
    buildingId: number;
    from: AxialHex;
    to: AxialHex;
  }) => {
    try {
      const room = await roomFor(buildingId);
      const cell = room ? stepInside(room, from, to) : null;
      gameSocket.emit(NogEvent.STEP_BUILDING_COMMIT, {
        characterId,
        buildingId,
        from,
        cell
      });
    } catch (error) {
      logger.error({ error, characterId, buildingId }, 'Step inside failed');
      gameSocket.emit(NogEvent.STEP_BUILDING_COMMIT, {
        characterId,
        buildingId,
        from,
        cell: null
      });
    }
  };
