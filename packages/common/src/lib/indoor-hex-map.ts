import { AxialHex, Hexagon, Indoor, OsmEntrance, WayOverpassElement } from '..';
import { chooseEntrance, ENTRANCE_ON_WALL_M } from './entrance';
import { CellActionPermission, CellElement } from './enums';
import { BoolHexMapLayer, BoolHexMapLayers, HexMap } from './hex-map';
import OverpassUtils from './utils/overpass-utils';

export class IndoorHexMap extends HexMap implements Indoor {
  constructor(
    id: string,
    readonly buildingId: string,
    readonly floorNumber: number,
    plainBuildingNodes: AxialHex[]
  ) {
    const xs = plainBuildingNodes.map((node) => node.x);
    const ys = plainBuildingNodes.map((node) => node.y);
    const maxX = xs.length ? Math.max(...xs) : -1;
    const maxY = ys.length ? Math.max(...ys) : -1;

    const exteriorWallsBoolHexMapLayer: BoolHexMapLayer =
      Hexagon.collectExteriorWallsBoolHexMap(plainBuildingNodes);
    const interiorBoolHexMapLayer: BoolHexMapLayer =
      Hexagon.collectInteriorBoolHexMap(
        { x: maxX, y: maxY },
        plainBuildingNodes,
        {
          exteriorWallsBoolHexMapLayer
        }
      );

    const maps: BoolHexMapLayers = {
      exteriorWallsBoolHexMapLayer,
      interiorBoolHexMapLayer
    };

    super(id, maxX, maxY, maps);
  }
}

// Fallback when OSM has no entrance on this footprint. The longest wall
// stands in for the street, and one cell in its middle is the door.
export const openFacadeDoor = (
  interior: IndoorHexMap,
  outline: AxialHex[],
  wallIndex: number
): AxialHex | null => {
  if (wallIndex < 0 || wallIndex + 1 >= outline.length) {
    return null;
  }
  const line = Hexagon.axialDrawLine(
    outline[wallIndex],
    outline[wallIndex + 1]
  );
  if (!line.length) {
    return null;
  }
  const door = line[Math.floor((line.length - 1) / 2)];
  const cell = interior.map[door.x]?.[door.y];
  if (!cell || cell.element !== CellElement.WALL) {
    return null;
  }
  cell.element = CellElement.GATEWAY;
  cell.actionPermission = CellActionPermission.PASS;
  return door;
};

const openEntranceDoor = (
  interior: IndoorHexMap,
  way: WayOverpassElement,
  entrance: OsmEntrance
): AxialHex | null => {
  const projected = OverpassUtils.projectOnFacade(way, entrance);
  if (!projected) {
    return null;
  }
  let bestX = 0;
  let bestY = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (let x = 0; x < interior.map.length; x += 1) {
    const column = interior.map[x];
    for (let y = 0; y < column.length; y += 1) {
      if (column[y].element !== CellElement.WALL) {
        continue;
      }
      const distance = Math.hypot(x - projected.x, y - projected.y);
      if (distance < bestDistance) {
        bestX = x;
        bestY = y;
        bestDistance = distance;
      }
    }
  }
  if (bestDistance > ENTRANCE_ON_WALL_M) {
    return null;
  }
  const cell = interior.map[bestX]?.[bestY];
  if (!cell) {
    return null;
  }
  cell.element = CellElement.GATEWAY;
  cell.actionPermission = CellActionPermission.PASS;
  return { x: bestX, y: bestY };
};

export type RoomCell = {
  x: number;
  y: number;
  element: CellElement;
};

export type RoomSight = {
  buildingId: number;
  width: number;
  height: number;
  door: AxialHex | null;
  cells: RoomCell[];
};

// The door cell and one step beside it. Farther than that is still inside.
export const standsBesideDoor = (
  cell: AxialHex | null,
  door: AxialHex | null
) => {
  if (!cell || !door) {
    return false;
  }
  return Hexagon.axialDistance(cell, door) <= 1;
};

export const stepInside = (
  room: RoomSight,
  from: AxialHex | null,
  to: AxialHex
): AxialHex | null => {
  if (!from) {
    return null;
  }
  const target = room.cells.find((cell) => cell.x === to.x && cell.y === to.y);
  if (
    !target ||
    (target.element !== CellElement.FLOOR &&
      target.element !== CellElement.GATEWAY)
  ) {
    return null;
  }
  if (Hexagon.axialDistance(from, to) !== 1) {
    return null;
  }
  return { x: to.x, y: to.y };
};

const NEIGHBORS = [
  { x: -1, y: -1 },
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 }
];

// Cells to visit after `from`, not including it. Empty when there is no way.
export const findIndoorPath = (
  room: RoomSight,
  from: AxialHex | null,
  to: AxialHex
): AxialHex[] => {
  if (!from) {
    return [];
  }
  if (from.x === to.x && from.y === to.y) {
    return [];
  }
  const open = new Set(
    room.cells
      .filter(
        (cell) =>
          cell.element === CellElement.FLOOR ||
          cell.element === CellElement.GATEWAY
      )
      .map((cell) => `${cell.x},${cell.y}`)
  );
  const goal = `${to.x},${to.y}`;
  if (!open.has(goal)) {
    return [];
  }
  const cameFrom = new Map<string, AxialHex | null>();
  const queue: AxialHex[] = [from];
  cameFrom.set(`${from.x},${from.y}`, null);
  let head = 0;
  while (head < queue.length) {
    const current = queue[head];
    head += 1;
    if (current.x === to.x && current.y === to.y) {
      break;
    }
    NEIGHBORS.forEach((step) => {
      const next = { x: current.x + step.x, y: current.y + step.y };
      const key = `${next.x},${next.y}`;
      if (cameFrom.has(key) || !open.has(key)) {
        return;
      }
      cameFrom.set(key, current);
      queue.push(next);
    });
  }
  if (!cameFrom.has(goal)) {
    return [];
  }
  const path: AxialHex[] = [];
  let cursor: AxialHex | null = to;
  while (cursor && !(cursor.x === from.x && cursor.y === from.y)) {
    path.push(cursor);
    cursor = cameFrom.get(`${cursor.x},${cursor.y}`) ?? null;
  }
  path.reverse();
  return path;
};

export const describeRoom = (
  way: WayOverpassElement,
  entrances: OsmEntrance[] = []
): RoomSight | null => {
  const outline = OverpassUtils.convertWayToAxialHex(way);
  if (!outline.length) {
    return null;
  }
  const interior = new IndoorHexMap(String(way.id), String(way.id), 0, outline);
  const entrance = chooseEntrance(way, entrances);
  const door =
    (entrance && openEntranceDoor(interior, way, entrance)) ||
    openFacadeDoor(
      interior,
      outline,
      OverpassUtils.determineLongestWallIndex(way)
    );
  const cells: RoomCell[] = [];
  interior.map.forEach((column, x) => {
    column.forEach((cell, y) => {
      if (cell.element === CellElement.VOID) {
        return;
      }
      cells.push({ x, y, element: cell.element });
    });
  });
  return {
    buildingId: way.id,
    width: interior.maxX + 1,
    height: interior.maxY + 1,
    door,
    cells
  };
};
