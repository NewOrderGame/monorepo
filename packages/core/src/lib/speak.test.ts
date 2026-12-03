import { computeDestinationPoint } from 'geolib';
import { CharacterAtWorld, CharacterStats } from '@newordergame/common';
import {
  whoHearsInMeeting,
  whoHearsOnStreet,
  whoHearsStreetShoutInside
} from './speak';

const stats = (sightRange: number) => {
  return {
    sightRange,
    speed: 4,
    outlook: { 0: 0, 1: 0, 2: 0 }
  } as CharacterStats;
};

const person = (
  characterId: string,
  lat: number,
  lng: number,
  sightRange = 100
) => {
  return {
    characterId,
    nickname: characterId,
    coordinates: { lat, lng },
    stats: stats(sightRange)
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

describe('whoHearsInMeeting', () => {
  it('lets every other person in the meeting hear', () => {
    const heard = whoHearsInMeeting('a', [
      { characterId: 'a', nickname: 'A' },
      { characterId: 'b', nickname: 'B' }
    ]);

    expect(heard).toEqual([{ characterId: 'b', delivery: 'clear' }]);
  });
});

describe('whoHearsOnStreet', () => {
  const speakerAt = { lat: 46.4853, lng: 30.7406 };

  it('refuses talk and whisper on the street', () => {
    const { there } = metersAway(10);
    const speaker = person('a', speakerAt.lat, speakerAt.lng);
    const listener = person('b', there.lat, there.lng);

    expect(whoHearsOnStreet(speaker, [listener], 'talk')).toEqual([]);
    expect(whoHearsOnStreet(speaker, [listener], 'whisper')).toEqual([]);
  });

  it('carries a shout to someone who can see the speaker', () => {
    const near = metersAway(20);
    const far = metersAway(50);
    const speaker = person('a', speakerAt.lat, speakerAt.lng);
    const listener = person('b', near.there.lat, near.there.lng, 40);
    const beyond = person('c', far.there.lat, far.there.lng, 40);

    expect(
      whoHearsOnStreet(speaker, [speaker, listener, beyond], 'shout')
    ).toEqual([{ characterId: 'b', delivery: 'clear' }]);
  });
});

describe('whoHearsStreetShoutInside', () => {
  it('reaches someone inside when their sight gets to the shouter', () => {
    const { origin, there } = metersAway(20);
    const ring = [
      { lat: origin.lat, lon: origin.lng },
      { lat: origin.lat, lon: origin.lng + 0.0001 }
    ];

    expect(
      whoHearsStreetShoutInside(there, [
        { characterId: 'inside', sightRange: 40, ring },
        { characterId: 'deaf', sightRange: 10, ring }
      ])
    ).toEqual([{ characterId: 'inside', delivery: 'clear' }]);
  });
});
