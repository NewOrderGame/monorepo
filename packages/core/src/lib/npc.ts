import { getDistance as computeDistance } from 'geolib';
import { nanoid } from 'nanoid';
import { Socket } from 'socket.io';
import {
  Character,
  GeoCoordinates,
  logger,
  NogCharacterId,
  NogEvent,
  NogPage
} from '@newordergame/common';
import { BOT_ASK_INTERVAL, DISTANCE_ACCURACY } from './constants';
import { createCharacterAtWorld } from './character-at-world';
import { dropFromEncounter } from './encounter';
import characterAtWorldStore from './store/character-at-world-store';
import characterStore from './store/character-store';
import { getNpcSocket, setNpcSocket } from './store/npc-socket-store';

let askedAt = 0;

// God will choose when a bot appears, where, and who they are.
// Until then one stranger steps out of a wall, walks to another, and is gone.
export const considerBot = () => {
  const npcSocket = getNpcSocket();
  if (!npcSocket) {
    return;
  }
  const all = characterAtWorldStore.getAll();
  if (all.some((character) => character.isNpc)) {
    return;
  }
  const player = all.find((character) => !character.isNpc);
  if (!player) {
    return;
  }
  if (Date.now() - askedAt < BOT_ASK_INTERVAL) {
    return;
  }
  askedAt = Date.now();
  npcSocket.emit(NogEvent.CREATE_NPC, {
    coordinates: player.coordinates,
    sightRange: player.stats.sightRange
  });
};

export const handleNpcServiceConnection = (npcSocket: Socket) => {
  const isNpcService =
    npcSocket.handshake.auth.npcServiceSecret ===
    process.env.NOG_NPC_SERVICE_SECRET;

  if (!isNpcService) {
    return;
  }

  logger.info('NPC service connected');
  setNpcSocket(npcSocket);

  npcSocket.on(NogEvent.CREATE_NPC, (coordinates: GeoCoordinates) => {
    const character: Character = {
      characterId: `NPC-${nanoid()}` as NogCharacterId,
      nickname: 'Stranger',
      coordinates,
      connected: true,
      encounterId: null,
      encounterEndTime: null,
      buildingId: null,
      cell: null,
      exit: null,
      page: NogPage.WORLD,
      stats: {
        sightRange: 80,
        speed: 4,
        outlook: {
          0: Math.round(Math.random() * 200 - 100),
          1: Math.round(Math.random() * 200 - 100),
          2: Math.round(Math.random() * 200 - 100)
        }
      }
    };
    const npc = createCharacterAtWorld({ character, isNpc: true });
    characterStore.set(character.characterId, character);
    characterAtWorldStore.set(npc.characterId, npc);
    npcSocket.join(npc.characterId);
    npcSocket.emit(NogEvent.INIT_NPC, [npc]);
    logger.info({ characterId: npc.characterId, coordinates }, 'Bot spawned');
  });

  npcSocket.on(NogEvent.DESTROY_NPC, (characterIds: unknown) => {
    if (!Array.isArray(characterIds)) {
      return;
    }
    const gone: { characterId: string }[] = [];
    characterIds.forEach((characterId) => {
      if (typeof characterId !== 'string') {
        return;
      }
      dropFromEncounter(characterId, npcSocket.nsp);
      characterStore.delete(characterId);
      characterAtWorldStore.delete(characterId);
      npcSocket.leave(characterId);
      gone.push({ characterId });
      logger.info({ characterId }, 'Bot left');
    });
    if (gone.length) {
      npcSocket.emit(NogEvent.DESTROY_NPC, gone);
    }
  });

  npcSocket.on(
    NogEvent.MOVE_NPC_AT_WORLD,
    ({
      coordinates,
      characterId
    }: {
      coordinates: GeoCoordinates;
      characterId: string;
    }) => {
      const characterAtWorld = characterAtWorldStore.get(characterId);
      if (!characterAtWorld) {
        return;
      }
      characterAtWorldStore.set(characterId, {
        ...characterAtWorld,
        movesTo: coordinates
      });
      const distance = computeDistance(
        characterAtWorld.coordinates,
        coordinates,
        DISTANCE_ACCURACY
      );
      npcSocket.emit(NogEvent.MOVE_NPC_AT_WORLD, {
        coordinates,
        characterId,
        duration: distance / characterAtWorld.stats.speed,
        distance
      });
    }
  );
};

export const forgetNpcService = () => {
  setNpcSocket(null);
};
