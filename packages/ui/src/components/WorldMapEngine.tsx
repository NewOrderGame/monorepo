import {
  divIcon,
  icon,
  LeafletMouseEvent,
  Map as LeafletMap,
  Marker,
  marker,
  ZoomPanOptions
} from 'leaflet';
import { useMap, useMapEvents } from 'react-leaflet';
import { useEffect } from 'react';
import { Connection, useConnection } from '../lib/connection';
import {
  GeoCoordinates,
  NogEvent,
  CharacterInSight,
  EncounterInSight,
  SpeechMode
} from '@newordergame/common';
import logger from '../lib/utils/logger';
import { speechHoldMs } from '../lib/speech-hold';
import { bindPinWalk, forgetSightPins, syncSightPins } from './sight-pins';

export const WorldMapEngine = () => {
  const map = useMap();
  const connection = useConnection();

  useMapEvents({
    click(event: LeafletMouseEvent) {
      requestMove(connection, event.latlng);
    }
  });

  useAddConnectionSocketsEventListeners(connection, map);

  return null;
};

const useAddConnectionSocketsEventListeners = (
  connection: Connection,
  map: LeafletMap
) => {
  useEffect(() => {
    connection.gameSocket.on(
      NogEvent.MOVE_CHARACTER_AT_WORLD,
      handleMoveCharacterAtWorld(map)
    );

    connection.gameSocket.on(
      NogEvent.ENCOUNTERS_IN_SIGHT,
      handleEncountersInSight(connection, map)
    );

    connection.gameSocket.on(
      NogEvent.CHARACTERS_IN_SIGHT,
      handleCharactersInSight(connection, map)
    );

    const onSpeech = handleSpeech(map);
    connection.gameSocket.on(NogEvent.SPEECH, onSpeech);

    return () => {
      connection.gameSocket.off(NogEvent.MOVE_CHARACTER_AT_WORLD);
      connection.gameSocket.off(NogEvent.CHARACTERS_IN_SIGHT);
      connection.gameSocket.off(NogEvent.ENCOUNTERS_IN_SIGHT);
      connection.gameSocket.off(NogEvent.SPEECH, onSpeech);
      clearBuildingShouts();
      charactersInSight = forgetSightPins(charactersInSight);
      encountersInSight = forgetSightPins(encountersInSight);
    };
  }, [connection, map]);
};

let charactersInSight: (CharacterInSight & { pin: Marker })[] = [];
const requestMove = (connection: Connection, coordinates: GeoCoordinates) => {
  logger.info({ coordinates }, 'Request movement');
  connection.gameSocket.emit(NogEvent.MOVE_CHARACTER_AT_WORLD, coordinates);
};

const handleCharactersInSight =
  (connection: Connection, map: LeafletMap) =>
  (event: { characterId: string; charactersInSight: CharacterInSight[] }) => {
    charactersInSight = syncSightPins<CharacterInSight, Marker>(
      charactersInSight,
      event.charactersInSight,
      (character) => character.characterId,
      (character) => character.coordinates,
      (character) => {
        const pin = marker(character.coordinates, {
          icon: character.isEnemy ? enemyCharacterIcon : otherCharacterIcon,
          bubblingMouseEvents: false,
          keyboard: false
        }).addTo(map);
        bindPinWalk(pin, (coordinates) => requestMove(connection, coordinates));
        showLine(pin, character.characterId);
        return pin;
      },
      (character, pin) => {
        const icon = character.isEnemy
          ? enemyCharacterIcon
          : otherCharacterIcon;
        if (pin.options.icon !== icon) {
          pin.setIcon(icon);
        }
        showLine(pin, character.characterId);
      }
    );
  };

type Spoken = { text: string; mode: SpeechMode; timer: number };
const spoken = new Map<string, Spoken>();

const buildingShouts = new Map<string, { pin: Marker; timer: number }>();

const clearBuildingShouts = () => {
  buildingShouts.forEach((shout) => {
    window.clearTimeout(shout.timer);
    shout.pin.remove();
  });
  buildingShouts.clear();
};

const showAboveBuilding = (
  map: LeafletMap,
  speakerId: string,
  coordinates: GeoCoordinates,
  text: string,
  mode: SpeechMode
) => {
  const previous = buildingShouts.get(speakerId);
  if (previous) {
    window.clearTimeout(previous.timer);
    previous.pin.remove();
  }
  const pin = marker(coordinates, {
    icon: divIcon({ className: 'building-shout', iconSize: [0, 0] }),
    interactive: false,
    keyboard: false
  }).addTo(map);
  pin
    .bindTooltip(text, {
      permanent: true,
      direction: 'top',
      className: `speech-overhead speech-${mode}`
    })
    .openTooltip();
  const timer = window.setTimeout(() => {
    pin.remove();
    buildingShouts.delete(speakerId);
  }, speechHoldMs(text));
  buildingShouts.set(speakerId, { pin, timer });
};

const handleSpeech =
  (map: LeafletMap) =>
  (event: {
    speakerId: string;
    mode: SpeechMode;
    text: string;
    encounterId?: string;
    buildingId?: number;
    coordinates?: GeoCoordinates;
  }) => {
    if (event.buildingId != null && event.coordinates) {
      showAboveBuilding(
        map,
        event.speakerId,
        event.coordinates,
        event.text,
        event.mode
      );
    }
    if (event.encounterId) {
      rememberEncounterLine(event.encounterId, event.text, event.mode);
    }
    const previous = spoken.get(event.speakerId);
    if (previous) {
      window.clearTimeout(previous.timer);
    }
    const timer = window.setTimeout(() => {
      spoken.delete(event.speakerId);
      const found = charactersInSight.find(
        (character) => character.characterId === event.speakerId
      );
      found?.pin.unbindTooltip();
    }, speechHoldMs(event.text));
    spoken.set(event.speakerId, { text: event.text, mode: event.mode, timer });
    const found = charactersInSight.find(
      (character) => character.characterId === event.speakerId
    );
    if (found) {
      showLine(found.pin, event.speakerId);
    }
  };

const showLine = (pin: Marker, characterId: string) => {
  const line = spoken.get(characterId);
  if (!line) {
    return;
  }
  pin.unbindTooltip();
  pin.bindTooltip(line.text, {
    permanent: true,
    direction: 'top',
    offset: [0, -28],
    className: `speech-overhead speech-${line.mode}`
  });
};

let encountersInSight: (EncounterInSight & { pin: Marker })[] = [];
const handleEncountersInSight =
  (connection: Connection, map: LeafletMap) =>
  (encounters: EncounterInSight[]) => {
    encountersInSight = syncSightPins<EncounterInSight, Marker>(
      encountersInSight,
      encounters,
      (encounter) => encounter.encounterId,
      (encounter) => encounter.coordinates,
      (encounter) => {
        const pin = marker(encounter.coordinates, {
          icon: encounterIcon,
          bubblingMouseEvents: false,
          keyboard: false
        }).addTo(map);
        bindPinWalk(pin, (coordinates) => requestMove(connection, coordinates));
        showEncounterLine(pin, encounter.encounterId);
        return pin;
      },
      (encounter, pin) => {
        showEncounterLine(pin, encounter.encounterId);
      }
    );
  };

const encounterLines = new Map<string, Spoken>();

const rememberEncounterLine = (
  encounterId: string,
  text: string,
  mode: SpeechMode
) => {
  const previous = encounterLines.get(encounterId);
  if (previous) {
    window.clearTimeout(previous.timer);
  }
  const timer = window.setTimeout(() => {
    encounterLines.delete(encounterId);
    const found = encountersInSight.find(
      (encounter) => encounter.encounterId === encounterId
    );
    found?.pin.unbindTooltip();
  }, speechHoldMs(text));
  encounterLines.set(encounterId, { text, mode, timer });
  const found = encountersInSight.find(
    (encounter) => encounter.encounterId === encounterId
  );
  if (found) {
    showEncounterLine(found.pin, encounterId);
  }
};

const showEncounterLine = (pin: Marker, encounterId: string) => {
  const line = encounterLines.get(encounterId);
  if (!line) {
    return;
  }
  pin.unbindTooltip();
  pin.bindTooltip(line.text, {
    permanent: true,
    direction: 'top',
    offset: [0, -24],
    className: `speech-overhead speech-${line.mode}`
  });
};

const handleMoveCharacterAtWorld =
  (map: LeafletMap) =>
  ({
    coordinates,
    duration,
    distance
  }: {
    coordinates: GeoCoordinates;
    duration: number;
    distance: number;
  }) => {
    logger.info({ coordinates, distance }, 'Commit movement');
    map.flyTo(coordinates, 18, {
      ...zoomPanOptions,
      duration
    });
  };

const otherCharacterIcon = icon({
  iconUrl: 'other-character.png',
  iconSize: [62, 62]
});

const enemyCharacterIcon = icon({
  iconUrl: 'enemy-character.png',
  iconSize: [62, 62]
});

const encounterIcon = icon({
  iconUrl: 'encounter.png',
  iconSize: [44, 40]
});

const zoomPanOptions: ZoomPanOptions = {
  animate: true,
  easeLinearity: 1
};
