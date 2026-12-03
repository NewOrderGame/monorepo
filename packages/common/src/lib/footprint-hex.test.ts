import { CellElement, IndoorHexMap, Utils, WayOverpassElement } from '..';

// OSM way 160116255, a hotel on Rishelievska in Odesa.
const hotel: WayOverpassElement = {
  type: 'way',
  id: 160116255,
  bounds: [],
  nodes: [],
  geometry: [
    { lat: 46.4850659, lon: 30.740311 },
    { lat: 46.4851569, lon: 30.7403212 },
    { lat: 46.4851674, lon: 30.7401561 },
    { lat: 46.4850807, lon: 30.7401436 },
    { lat: 46.4850659, lon: 30.740311 }
  ]
};

const count = (map: IndoorHexMap, element: CellElement) => {
  return map.map.flat().filter((cell) => cell.element === element).length;
};

describe('a building footprint', () => {
  it('turns an Odesa hotel outline into walls and a floor', () => {
    const outline = Utils.Overpass.convertWayToAxialHex(hotel);
    const interior = new IndoorHexMap('hotel', '160116255', 0, outline);

    expect(outline.length).toBe(hotel.geometry.length);
    expect(count(interior, CellElement.WALL)).toBeGreaterThan(0);
    expect(count(interior, CellElement.FLOOR)).toBeGreaterThan(0);
  });
});
