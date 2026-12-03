import { computeDestinationPoint } from 'geolib';
import { CharacterAtWorld } from '@newordergame/common';
import { whoHearsOnStreet } from './speak';

const person = (characterId: string, lat: number, lng: number) => {
  return {
    characterId,
    nickname: characterId,
    coordinates: { lat, lng }
  } as CharacterAtWorld;
};

const metersAway = (meters: number) => {
  const origin = { lat: 46.4853, lng: 30.7406 };
  const point = computeDestinationPoint(origin, meters, 0);
  return {
    origin,
    there: { lat: point.latitude, lng: point.longitude }
  };
};

describe('whoHearsOnStreet', () => {
  const speakerAt = { lat: 46.4853, lng: 30.7406 };

  it('lets a nearby person hear talk and not a whisper', () => {
    const { there } = metersAway(10);
    const speaker = person('a', speakerAt.lat, speakerAt.lng);
    const listener = person('b', there.lat, there.lng);

    expect(whoHearsOnStreet(speaker, [speaker, listener], 'talk')).toEqual([
      { characterId: 'b', delivery: 'clear' }
    ]);
    expect(whoHearsOnStreet(speaker, [listener], 'whisper')).toEqual([]);
  });

  it('drops talk past 12 m and still carries a shout', () => {
    const { there } = metersAway(20);
    const speaker = person('a', speakerAt.lat, speakerAt.lng);
    const listener = person('b', there.lat, there.lng);

    expect(whoHearsOnStreet(speaker, [listener], 'talk')).toEqual([]);
    expect(whoHearsOnStreet(speaker, [listener], 'shout')).toEqual([
      { characterId: 'b', delivery: 'clear' }
    ]);
  });
});
