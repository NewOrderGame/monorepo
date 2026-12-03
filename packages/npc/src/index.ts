import { io } from 'socket.io-client';
import {
  CharacterAtWorld,
  GeoCoordinates,
  logger,
  NogEvent,
  Utils
} from '@newordergame/common';
import { pickWallWithin } from './lib/wall';

if (!process.env.NOG_CORE_URL) {
  throw new Error('Environment variable NOG_CORE_URL is missing');
}

const game = io(`${process.env.NOG_CORE_URL}/game`, { autoConnect: false });
game.auth = { npcServiceSecret: process.env.NOG_NPC_SERVICE_SECRET };

const bots = new Map<string, CharacterAtWorld>();
const pending = new Set<string>();
const departures = new Map<string, NodeJS.Timeout>();

const forgetLocal = (characterId: string) => {
  const timer = departures.get(characterId);
  if (timer) {
    clearTimeout(timer);
  }
  departures.delete(characterId);
  pending.delete(characterId);
  bots.delete(characterId);
};

const placeOnWall = async (coordinates: GeoCoordinates, sightRange: number) => {
  const data = await Utils.Overpass.getBuildingsInSight(
    coordinates,
    sightRange
  );
  const ways = (data?.elements ?? []).filter(
    (element: { type?: string }) => element.type === 'way'
  );
  return pickWallWithin(ways, coordinates, sightRange);
};

logger.info('Connecting NPC service...');
game.connect();

game.on(NogEvent.CONNECT, () => {
  logger.info('NPC service connecting');
});

game.on(NogEvent.DISCONNECT, () => {
  bots.forEach((bot) => forgetLocal(bot.characterId));
  logger.info('NPC service disconnected');
});

game.on(NogEvent.CONNECTED, () => {
  logger.info('NPC service connected');
});

game.on(NogEvent.INIT_NPC, (list: CharacterAtWorld[]) => {
  list.forEach((bot) => bots.set(bot.characterId, bot));
});

game.on(NogEvent.DESTROY_NPC, (list: { characterId: string }[]) => {
  list.forEach((npc) => forgetLocal(npc.characterId));
});

game.on(
  NogEvent.CREATE_NPC,
  async (request: { coordinates: GeoCoordinates; sightRange?: number }) => {
    try {
      const point = await placeOnWall(
        request.coordinates,
        request.sightRange ?? 100
      );
      if (!point) {
        logger.info('No building wall for a bot');
        return;
      }
      game.emit(NogEvent.CREATE_NPC, point);
    } catch (error) {
      logger.error(error, 'Could not place a bot on a wall');
    }
  }
);

game.on(
  NogEvent.MOVE_NPC_AT_WORLD,
  ({
    characterId,
    coordinates,
    duration
  }: {
    characterId: string;
    coordinates: GeoCoordinates;
    duration: number;
  }) => {
    const bot = bots.get(characterId);
    if (!bot) {
      return;
    }
    pending.delete(characterId);
    const previous = departures.get(characterId);
    if (previous) {
      clearTimeout(previous);
    }
    bots.set(characterId, { ...bot, movesTo: coordinates });
    const timer = setTimeout(
      () => {
        departures.delete(characterId);
        game.emit(NogEvent.DESTROY_NPC, [characterId]);
      },
      duration * 1000 + 1000
    );
    departures.set(characterId, timer);
  }
);

const walkToWall = async (bot: CharacterAtWorld) => {
  const point = await placeOnWall(bot.coordinates, bot.stats.sightRange);
  if (!point) {
    pending.delete(bot.characterId);
    return;
  }
  game.emit(NogEvent.MOVE_NPC_AT_WORLD, {
    characterId: bot.characterId,
    coordinates: point
  });
};

setInterval(() => {
  bots.forEach((bot) => {
    if (bot.movesTo || pending.has(bot.characterId)) {
      return;
    }
    pending.add(bot.characterId);
    walkToWall(bot).catch((error) => {
      pending.delete(bot.characterId);
      logger.error(error, 'Could not choose the next wall');
    });
  });
}, 1000);
