import {
  Character,
  GeoCoordinates,
  NogEvent,
  OsmEntrance,
  STREET_LOOK_RADIUS_M,
  Utils,
  WayOverpassElement,
  describeRoom,
  describeStreet,
  logger
} from '@newordergame/common';
import { Socket } from 'socket.io-client';

export const handleLookAround =
  (gameSocket: Socket) =>
  async ({
    characterId,
    coordinates,
    character
  }: {
    characterId: string;
    coordinates: GeoCoordinates;
    character: Character;
  }) => {
    try {
      const buildingsInSight = await Utils.Overpass.getBuildingsInSight(
        coordinates,
        character.stats.sightRange
      );
      const wayBuilding: WayOverpassElement | null =
        Utils.Overpass.determineBuilding(
          coordinates,
          buildingsInSight?.elements
        );

      if (wayBuilding) {
        let entrances: OsmEntrance[] = [];
        try {
          entrances = await Utils.Overpass.getEntrancesNear(wayBuilding);
        } catch (error) {
          logger.error(
            { error, buildingId: wayBuilding.id },
            'Entrance lookup failed'
          );
        }
        const room = describeRoom(wayBuilding, entrances);
        if (room) {
          const buildingId = wayBuilding.id;
          gameSocket.emit(NogEvent.LOOK_AROUND_COMMIT, {
            characterId,
            buildingId,
            room,
            street: null
          });
          logger.info({ characterId, buildingId }, 'Looking at the building');
          return;
        }
      }

      const streetData = await Utils.Overpass.getStreetInSight(
        coordinates,
        STREET_LOOK_RADIUS_M
      );
      const street = describeStreet(coordinates, streetData?.elements);
      gameSocket.emit(NogEvent.LOOK_AROUND_COMMIT, {
        characterId,
        buildingId: null,
        room: null,
        street
      });
      logger.info({ characterId, lines: street.length }, 'Looking around');
    } catch (error) {
      logger.error({ error, coordinates, character });
      gameSocket.emit(NogEvent.LOOK_AROUND_COMMIT, {
        characterId,
        buildingId: null,
        room: null,
        street: null
      });
    }
  };
