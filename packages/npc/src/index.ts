import { io } from 'socket.io-client';
import { computeDestinationPoint } from 'geolib';
import {
  CharacterAtWorld,
  CharacterInSight,
  GeoCoordinates,
  logger,
  NogEvent
} from '@newordergame/common';

if (!process.env.NOG_CORE_URL) {
  throw new Error('Environment variable NOG_CORE_URL is missing');
}

const SPAWN_DISTANCE = 35;

const game = io(`${process.env.NOG_CORE_URL}/game`, { autoConnect: false });
game.auth = { npcServiceSecret: process.env.NOG_NPC_SERVICE_SECRET };

const bots = new Map<string, CharacterAtWorld>();

logger.info('Connecting NPC service...');
game.connect();

game.on(NogEvent.CONNECT, () => {
  logger.info('NPC service connecting');
});

game.on(NogEvent.DISCONNECT, () => {
  bots.clear();
  logger.info('NPC service disconnected');
});

game.on(NogEvent.CONNECTED, () => {
  logger.info('NPC service connected');
});

game.on(NogEvent.INIT_NPC, (list: CharacterAtWorld[]) => {
  list.forEach((bot) => bots.set(bot.characterId, bot));
});

game.on(
  NogEvent.CHARACTERS_IN_SIGHT,
  ({
    characterId,
    charactersInSight
  }: {
    characterId: string;
    charactersInSight: CharacterInSight[];
  }) => {
    const bot = bots.get(characterId);
    if (!bot) {
      return;
    }
    bots.set(characterId, { ...bot, charactersInSight });
  }
);

game.on(NogEvent.CREATE_NPC, (request: { coordinates: GeoCoordinates }) => {
  const bearing = Math.random() * 360;
  const point = computeDestinationPoint(
    request.coordinates,
    SPAWN_DISTANCE,
    bearing
  );
  game.emit(NogEvent.CREATE_NPC, {
    lat: point.latitude,
    lng: point.longitude
  });
});

setInterval(() => {
  bots.forEach((bot) => {
    const seen = bot.charactersInSight ?? [];
    if (!seen.length || bot.movesTo) {
      return;
    }
    const closest = seen.reduce((best, next) =>
      next.distance < best.distance ? next : best
    );
    game.emit(NogEvent.MOVE_NPC_AT_WORLD, {
      characterId: bot.characterId,
      coordinates: closest.coordinates
    });
    bots.set(bot.characterId, { ...bot, movesTo: closest.coordinates });
  });
}, 1000);
