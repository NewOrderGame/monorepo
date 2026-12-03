import { pickWallMidpoint, pickWallWithin } from './wall';

const square = [
  { lat: 0, lon: 0 },
  { lat: 0, lon: 1 },
  { lat: 1, lon: 1 },
  { lat: 1, lon: 0 },
  { lat: 0, lon: 0 }
];

describe('pickWallMidpoint', () => {
  it('returns the middle of a chosen wall', () => {
    const random = jest
      .fn<number, []>()
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0);

    const point = pickWallMidpoint([{ geometry: square }], random);

    expect(point?.lat).toBeCloseTo(0, 5);
    expect(point?.lng).toBeCloseTo(0.5, 5);
  });

  it('skips a wall outside sight and keeps one nearby', () => {
    const near = [
      { lat: 0, lon: 0 },
      { lat: 0, lon: 0.0002 },
      { lat: 0.0002, lon: 0.0002 },
      { lat: 0.0002, lon: 0 },
      { lat: 0, lon: 0 }
    ];
    const far = [
      { lat: 1, lon: 1 },
      { lat: 1, lon: 1.0002 },
      { lat: 1.0002, lon: 1.0002 },
      { lat: 1.0002, lon: 1 },
      { lat: 1, lon: 1 }
    ];
    const random = jest
      .fn<number, []>()
      .mockReturnValueOnce(0.9)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0);

    const point = pickWallWithin(
      [{ geometry: near }, { geometry: far }],
      { lat: 0, lng: 0 },
      100,
      random
    );

    expect(point?.lat).toBeCloseTo(0, 3);
    expect(point?.lng).toBeLessThan(0.001);
  });

  it('returns nothing when every wall is outside sight', () => {
    const far = [
      { lat: 1, lon: 1 },
      { lat: 1, lon: 1.0002 },
      { lat: 1.0002, lon: 1.0002 },
      { lat: 1.0002, lon: 1 },
      { lat: 1, lon: 1 }
    ];

    expect(
      pickWallWithin([{ geometry: far }], { lat: 0, lng: 0 }, 100, () => 0)
    ).toBeNull();
  });

  it('returns nothing when there is no wall', () => {
    expect(pickWallMidpoint([], () => 0)).toBeNull();
    expect(
      pickWallMidpoint([{ geometry: [{ lat: 1, lon: 1 }] }], () => 0)
    ).toBeNull();
  });
});
