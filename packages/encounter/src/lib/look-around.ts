import {
  Character,
  GeoCoordinates,
  NogEvent,
  Utils,
  WayOverpassElement,
  describeRoom,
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
        const buildingId = wayBuilding.id;
        gameSocket.emit(NogEvent.LOOK_AROUND_COMMIT, {
          characterId,
          buildingId,
          room: describeRoom(wayBuilding)
        });
        logger.info({ characterId, buildingId }, 'Looking at the building');
      } else {
        gameSocket.emit(NogEvent.LOOK_AROUND_COMMIT, {
          characterId,
          buildingId: null,
          room: null
        });
        logger.info({ characterId, coordinates }, 'Looking around');
      }
    } catch (error) {
      logger.error({ error, coordinates, character });
    }
  };
