import {
  GeoCoordinates,
  NogEvent,
  RoomSight,
  Utils,
  describeRoom,
  logger,
  streetBesideDoor
} from '@newordergame/common';
import { Socket } from 'socket.io-client';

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
      const way = await Utils.Overpass.getWay(buildingId);
      const entrances = way ? await Utils.Overpass.getEntrancesNear(way) : [];
      const room: RoomSight | null = way ? describeRoom(way, entrances) : null;
      gameSocket.emit(NogEvent.DESCRIBE_BUILDING, { characterId, room });
    } catch (error) {
      logger.error(
        { error, characterId, buildingId },
        'Describe building failed'
      );
      gameSocket.emit(NogEvent.DESCRIBE_BUILDING, { characterId, room: null });
    }
  };
