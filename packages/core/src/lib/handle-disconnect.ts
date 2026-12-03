import { Namespace, Socket } from 'socket.io';
import characterStore from './store/character-store';
import { logger } from '@newordergame/common';
import characterAtWorldStore from './store/character-at-world-store';
import { setEncounterSocket } from './store/encounter-socket-store';
import { setNpcSocket } from './store/npc-socket-store';
import { dropDoorApproach } from './building';

export const handleDisconnect = async (
  socket: Socket,
  gameNamespace: Namespace
) => {
  if (!socket) {
    throw new Error('Socket is missing');
  }
  const character = characterStore.get(socket.data?.characterId);
  const characterAtWorld = characterAtWorldStore.get(socket.data?.characterId);

  if (character) {
    const matchingSockets = await gameNamespace
      .in(character.characterId)
      .allSockets();
    const isDisconnected = matchingSockets.size === 0;
    if (isDisconnected) {
      characterStore.set(character.characterId, {
        ...character,
        connected: false
      });
    }

    logger.info(
      {
        characterId: character.characterId,
        nickname: character.nickname
      },
      'Disconnected character'
    );
  } else {
    logger.info('Disconnected without character ID');
  }

  if (characterAtWorld) {
    dropDoorApproach(characterAtWorld.characterId);
    characterAtWorldStore.delete(characterAtWorld.characterId);
  }

  const isLocationSiteBuilderService =
    socket.handshake?.auth.encounterServiceSecret ===
    process.env.NOG_ENCOUNTER_SERVICE_SECRET;
  if (isLocationSiteBuilderService) {
    setEncounterSocket(null);
    logger.warn('Location Site service disconnected', {
      namespaceName: gameNamespace.name
    });
  }

  const isNpcService =
    socket.handshake?.auth.npcServiceSecret ===
    process.env.NOG_NPC_SERVICE_SECRET;
  if (isNpcService) {
    setNpcSocket(null);
    logger.warn('NPC service disconnected');
  }
};
