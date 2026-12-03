export enum NogPage {
  ROOT = '',
  CHARACTER = 'character',
  WORLD = 'world',
  ENCOUNTER = 'encounter',
  BUILDING = 'building'
}

export enum NogNamespace {
  AUTH = 'auth',
  WORLD = 'world',
  ENCOUNTER = 'encounter'
}

export enum NogEvent {
  CONNECTION = 'connection',
  CONNECT = 'connect',
  CONNECTED = 'connected',
  DISCONNECT = 'disconnect',

  REDIRECT = 'redirect',

  INIT_ENCOUNTER_PAGE = 'init-encounter-page',
  INIT_WORLD_PAGE = 'init-world-page',
  INIT_BUILDING_PAGE = 'init-building-page',

  CREATE_CHARACTER = 'create-character',
  MOVE_CHARACTER_AT_WORLD = 'move-character-at-world',
  ENCOUNTERS_IN_SIGHT = 'encounters-in-sight',
  CHARACTERS_IN_SIGHT = 'characters-in-sight',

  EXIT_ENCOUNTER = 'exit-encounter',
  EXIT_BUILDING = 'exit-building',
  DESCRIBE_BUILDING = 'describe-building',
  BUILDING_PRESENCE = 'building-presence',

  ENTER_BUILDING = 'enter-building',
  ENTER_BUILDING_COMMIT = 'enter-building-commit',
  STEP_BUILDING = 'step-building',
  STEP_BUILDING_COMMIT = 'step-building-commit',

  LOOK_AROUND = 'look-around',
  LOOK_AROUND_COMMIT = 'look-around-commit',

  CREATE_ENCOUNTER = 'create-encounter',
  CREATE_ENCOUNTER_COMMIT = 'create-encounter-commit',

  SPEAK = 'speak',
  SPEECH = 'speech',

  INIT_NPC = 'init-npc',
  DESTROY_NPC = 'destroy-npc',
  CREATE_NPC = 'create-npc',
  MOVE_NPC_AT_WORLD = 'move-npc-at-world'
}

export enum CellActionPermission {
  NONE,
  INTERACT,
  PASS,
  STAY,
  ACCESS_INVENTORY,
  MODIFY_EQUIPMENT,
  RESEARCH,
  ALL
}

export enum CellElement {
  'VOID' = 'void',
  'GATEWAY' = 'gateway',

  'WALL' = 'wall',
  'POST' = 'post',
  'WATER' = 'water',
  'ROCK' = 'rock',
  'TREE' = 'tree',
  'BUSH' = 'bush',
  'FURNITURE' = 'furniture',

  'FLOOR' = 'floor',
  'CARPET' = 'carpet',
  'TILE' = 'tile',
  'LAND' = 'land',
  'PATH' = 'path',
  'ROAD' = 'road',
  'RAILWAY' = 'railway',
  'PUDDLE' = 'puddle',
  'VEGETATION' = 'vegetation',

  'PIT' = 'pit',
  'HOLE' = 'hole'
}

export enum HexDirectionNumeric {
  'N0',
  'N1',
  'N2',
  'N3',
  'N4',
  'N5'
}

export enum HexDirectionAngle {
  'A0',
  'A60',
  'A120',
  'A180',
  'A240',
  'A300'
}

export enum HexDirectionClock {
  'C12',
  'C2',
  'C4',
  'C6',
  'C8',
  'C10'
}

export enum HexDirectionDescriptive {
  'TOP',
  'TOP_RIGHT',
  'BOTTOM_RIGHT',
  'BOTTOM',
  'BOTTOM_LEFT',
  'TOP_LEFT'
}

export enum HexDirectionPov {
  'FRONT',
  'FRONT_RIGHT',
  'BACK_RIGHT',
  'BACK',
  'BACK_LEFT',
  'FRONT_LEFT'
}

export enum HexDirectionCardinal {
  'N',
  'NE',
  'SE',
  'S',
  'SW',
  'NW'
}
