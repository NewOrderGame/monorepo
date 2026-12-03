import { NogPage } from '@newordergame/common';
import { admitToBuilding, leaveBuilding } from './building';
import { createCharacter } from './character';
import { createCharacterAtWorld } from './character-at-world';
import { determinePage } from './determine-page';
import characterAtWorldStore from './store/character-at-world-store';
import characterStore from './store/character-store';

const stats = {
  outlook: { 0: 0, 1: 0, 2: 0 },
  speed: 4,
  sightRange: 100
};

describe('a building presence', () => {
  afterEach(() => {
    characterStore.clear();
    characterAtWorldStore.clear();
  });

  it('hides the character and remembers the door', () => {
    const character = createCharacter({
      characterId: 'indoors',
      nickname: 'Artemko',
      stats
    });
    characterAtWorldStore.set(
      character.characterId,
      createCharacterAtWorld({ character })
    );
    const exit = { lat: 46.48, lng: 30.74 };
    const door = { x: 2, y: 3 };

    const indoors = admitToBuilding(character, 160116255, door, exit);

    expect(characterAtWorldStore.get('indoors')).toBeUndefined();
    expect(indoors.page).toBe(NogPage.BUILDING);
    expect(indoors.buildingId).toBe(160116255);
    expect(indoors.cell).toEqual(door);
    expect(indoors.exit).toEqual(exit);
    expect(determinePage(indoors)).toBe(NogPage.BUILDING);
  });

  it('returns to the street beside the door', () => {
    const character = createCharacter({
      characterId: 'leaving',
      nickname: 'Artemko',
      stats
    });
    const exit = { lat: 46.481, lng: 30.741 };
    admitToBuilding(character, 10, { x: 1, y: 1 }, exit);

    const outside = leaveBuilding(characterStore.get('leaving')!);

    expect(outside?.page).toBe(NogPage.WORLD);
    expect(outside?.coordinates).toEqual(exit);
    expect(outside?.buildingId).toBeNull();
    expect(outside?.cell).toBeNull();
    expect(characterAtWorldStore.get('leaving')).toBeUndefined();
    expect(determinePage(outside!)).toBe(NogPage.WORLD);
  });
});
