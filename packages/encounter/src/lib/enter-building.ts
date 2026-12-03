import {
  AxialHex,
  GeoCoordinates,
  NogEvent,
  RoomSight,
  Utils,
  describeRoom,
  findIndoorPath,
  logger,
  streetBesideDoor
} from '@newordergame/common';
import { Socket } from 'socket.io-client';

type CachedBuilding = {
  room: RoomSight;
  ring: { lat: number; lon: number }[];
};

const buildings = new Map<number, CachedBuilding>();

const rememberBuilding = (
  buildingId: number,
  way: { geometry: { lat: number; lon: number }[] },
  room: RoomSight
) => {
  buildings.set(buildingId, {
    room,
    ring: way.geometry.map((point) => ({ lat: point.lat, lon: point.lon }))
  });
};

const placeFor = async (buildingId: number) => {
  const cached = buildings.get(buildingId);
  if (cached) {
    return cached;
  }
  const way = await Utils.Overpass.getWay(buildingId);
  if (!way) {
    return null;
  }
  const entrances = await Utils.Overpass.getEntrancesNear(way);
  const room = describeRoom(way, entrances);
  if (!room) {
    return null;
  }
  rememberBuilding(buildingId, way, room);
  return buildings.get(buildingId) ?? null;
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
        rememberBuilding(buildingId, way, room);
      }
      const exit = room?.door ? streetBesideDoor(way, room.door) : null;
      if (!room?.door || !exit) {
        fail(gameSocket, characterId);
        return;
      }
      const place = buildings.get(buildingId);
      gameSocket.emit(NogEvent.ENTER_BUILDING_COMMIT, {
        characterId,
        buildingId,
        room,
        exit,
        ring: place?.ring ?? []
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
      const place = await placeFor(buildingId);
      gameSocket.emit(NogEvent.DESCRIBE_BUILDING, {
        characterId,
        room: place?.room ?? null,
        ring: place?.ring ?? []
      });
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
      const place = await placeFor(buildingId);
      const path = place ? findIndoorPath(place.room, from, to) : [];
      gameSocket.emit(NogEvent.STEP_BUILDING_COMMIT, {
        characterId,
        buildingId,
        from,
        path
      });
    } catch (error) {
      logger.error({ error, characterId, buildingId }, 'Step inside failed');
      gameSocket.emit(NogEvent.STEP_BUILDING_COMMIT, {
        characterId,
        buildingId,
        from,
        path: []
      });
    }
  };
