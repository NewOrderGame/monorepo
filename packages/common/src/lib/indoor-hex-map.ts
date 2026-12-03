import { AxialHex, Hexagon, Indoor } from '..';
import { BoolHexMapLayer, BoolHexMapLayers, HexMap } from './hex-map';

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
