import { AxialHex, Hexagon, Indoor, WayOverpassElement } from '..';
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

// The longest wall is the street edge for now. One cell in its middle
// is the door. A real street side can replace this later.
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

export const describeRoom = (way: WayOverpassElement): RoomSight | null => {
  const outline = OverpassUtils.convertWayToAxialHex(way);
  if (!outline.length) {
    return null;
  }
  const interior = new IndoorHexMap(String(way.id), String(way.id), 0, outline);
  const door = openFacadeDoor(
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
