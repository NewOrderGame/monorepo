import { hear, type Footprint, type Mouth, type SpeechFloor } from './speech';

const ear = (
  spot: Mouth['spot'],
  skill: Partial<Pick<Mouth, 'hearing' | 'voice' | 'condition'>> = {}
): Mouth => ({
  hearing: 50,
  voice: 50,
  condition: 1,
  ...skill,
  spot
});

const outdoor = (x: number, y = 0): Mouth['spot'] => ({
  kind: 'outdoor',
  at: { x, y }
});

const indoor = (
  buildingId: string,
  at: { x: number; y: number },
  hex: { q: number; r: number },
  floor = 1
): Mouth['spot'] => ({
  kind: 'indoor',
  buildingId,
  floor,
  hex,
  at
});

const rect = (
  id: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): Footprint => ({
  id,
  ring: [
    { x: x0, y: y0 },
    { x: x1, y: y0 },
    { x: x1, y: y1 },
    { x: x0, y: y1 }
  ]
});

const none: Footprint[] = [];
const noFloors: SpeechFloor[] = [];

describe('outdoor speech', () => {
  it('carries talk to 12 m and drops it at 13 m', () => {
    expect(
      hear({
        speaker: ear(outdoor(0)),
        listener: ear(outdoor(12)),
        mode: 'talk',
        footprints: none,
        floors: noFloors
      })
    ).toBe('clear');
    expect(
      hear({
        speaker: ear(outdoor(0)),
        listener: ear(outdoor(13)),
        mode: 'talk',
        footprints: none,
        floors: noFloors
      })
    ).toBe('none');
  });

  it('stops talk when a building stands on the segment', () => {
    const wall = rect('block', 4, -1, 6, 1);
    expect(
      hear({
        speaker: ear(outdoor(0)),
        listener: ear(outdoor(10)),
        mode: 'talk',
        footprints: [wall],
        floors: noFloors
      })
    ).toBe('none');
  });

  it('carries a whisper to 1.5 m and drops it at 2 m', () => {
    expect(
      hear({
        speaker: ear(outdoor(0)),
        listener: ear(outdoor(1.5)),
        mode: 'whisper',
        footprints: none,
        floors: noFloors
      })
    ).toBe('clear');
    expect(
      hear({
        speaker: ear(outdoor(0)),
        listener: ear(outdoor(2)),
        mode: 'whisper',
        footprints: none,
        floors: noFloors
      })
    ).toBe('none');
  });

  it('does not carry a shout through a building to the street behind it', () => {
    const block = rect('block', 10, -5, 20, 5);
    expect(
      hear({
        speaker: ear(outdoor(0)),
        listener: ear(outdoor(30)),
        mode: 'shout',
        footprints: [block],
        floors: noFloors
      })
    ).toBe('none');
  });
});

describe('skills, condition, and weather', () => {
  it('lets an ordinary voice reach 12 m and a deaf ear miss it', () => {
    const speaker = ear(outdoor(0));
    const heard = hear({
      speaker,
      listener: ear(outdoor(12)),
      mode: 'talk',
      footprints: none,
      floors: noFloors
    });
    const missed = hear({
      speaker,
      listener: ear(outdoor(12), { hearing: 0 }),
      mode: 'talk',
      footprints: none,
      floors: noFloors
    });

    expect(heard).toBe('clear');
    expect(missed).toBe('none');
  });

  it('lets a sharp ear hear talk at 18 m but not at 19 m', () => {
    const speaker = ear(outdoor(0));
    expect(
      hear({
        speaker,
        listener: ear(outdoor(18), { hearing: 100 }),
        mode: 'talk',
        footprints: none,
        floors: noFloors
      })
    ).toBe('clear');
    expect(
      hear({
        speaker,
        listener: ear(outdoor(19), { hearing: 100 }),
        mode: 'talk',
        footprints: none,
        floors: noFloors
      })
    ).toBe('none');
  });

  it('caps a whisper so a strong voice cannot throw it across the street', () => {
    const skilled = { hearing: 100, voice: 100 };
    expect(
      hear({
        speaker: ear(outdoor(0), skilled),
        listener: ear(outdoor(2), skilled),
        mode: 'whisper',
        footprints: none,
        floors: noFloors
      })
    ).toBe('clear');
    expect(
      hear({
        speaker: ear(outdoor(0), skilled),
        listener: ear(outdoor(3), skilled),
        mode: 'whisper',
        footprints: none,
        floors: noFloors
      })
    ).toBe('none');
  });

  it('lets weather shorten talk and leaves a whisper alone', () => {
    expect(
      hear({
        speaker: ear(outdoor(0)),
        listener: ear(outdoor(12)),
        mode: 'talk',
        footprints: none,
        floors: noFloors,
        weather: 0.5
      })
    ).toBe('none');
    expect(
      hear({
        speaker: ear(outdoor(0)),
        listener: ear(outdoor(1.5)),
        mode: 'whisper',
        footprints: none,
        floors: noFloors,
        weather: 0.5
      })
    ).toBe('clear');
  });
});

describe('indoors and across one shell', () => {
  const front = rect('front', 10, 0, 20, 10);
  const behind = rect('behind', 24, 0, 34, 10);

  it('hears a whisper two hexes away, not three, and not through a wall', () => {
    const speaker = ear(indoor('front', { x: 15, y: 5 }, { q: 0, r: 0 }));
    const two = ear(indoor('front', { x: 15, y: 5 }, { q: 2, r: 0 }));
    const three = ear(indoor('front', { x: 15, y: 5 }, { q: 3, r: 0 }));
    const around = ear(indoor('front', { x: 15, y: 5 }, { q: 1, r: 0 }));
    const wall: SpeechFloor = {
      buildingId: 'front',
      floor: 1,
      blocked: [
        { a: { q: 0, r: 0 }, b: { q: 1, r: 0 } },
        { a: { q: 0, r: 0 }, b: { q: 1, r: -1 } },
        { a: { q: 0, r: 0 }, b: { q: 0, r: -1 } },
        { a: { q: 0, r: 0 }, b: { q: -1, r: 0 } },
        { a: { q: 0, r: 0 }, b: { q: -1, r: 1 } },
        { a: { q: 0, r: 0 }, b: { q: 0, r: 1 } }
      ]
    };

    expect(
      hear({
        speaker,
        listener: two,
        mode: 'whisper',
        footprints: [front],
        floors: noFloors
      })
    ).toBe('clear');
    expect(
      hear({
        speaker,
        listener: three,
        mode: 'whisper',
        footprints: [front],
        floors: noFloors
      })
    ).toBe('none');
    expect(
      hear({
        speaker,
        listener: around,
        mode: 'whisper',
        footprints: [front],
        floors: [wall]
      })
    ).toBe('none');
  });

  it('lets a shout fill the floor and stay muffled on the near pavement', () => {
    const speaker = ear(indoor('front', { x: 15, y: 5 }, { q: 0, r: 0 }));
    const otherRoom = ear(indoor('front', { x: 16, y: 5 }, { q: 1, r: 0 }));
    const door: SpeechFloor = {
      buildingId: 'front',
      floor: 1,
      blocked: [{ a: { q: 0, r: 0 }, b: { q: 1, r: 0 } }]
    };
    const pavement = ear(outdoor(15, -40));
    const tooFar = ear(outdoor(15, -41));

    expect(
      hear({
        speaker,
        listener: otherRoom,
        mode: 'shout',
        footprints: [front],
        floors: [door]
      })
    ).toBe('clear');
    expect(
      hear({
        speaker,
        listener: pavement,
        mode: 'shout',
        footprints: [front, behind],
        floors: noFloors
      })
    ).toBe('muffled');
    expect(
      hear({
        speaker,
        listener: tooFar,
        mode: 'shout',
        footprints: [front],
        floors: noFloors
      })
    ).toBe('none');
  });

  it('enters the near building and does not enter the one behind it', () => {
    const speaker = ear(outdoor(0, 5));
    const insideFront = ear(indoor('front', { x: 15, y: 5 }, { q: 0, r: 0 }));
    const insideBehind = ear(indoor('behind', { x: 28, y: 5 }, { q: 0, r: 0 }));

    expect(
      hear({
        speaker,
        listener: insideFront,
        mode: 'shout',
        footprints: [front, behind],
        floors: noFloors
      })
    ).toBe('muffled');
    expect(
      hear({
        speaker,
        listener: insideBehind,
        mode: 'shout',
        footprints: [front, behind],
        floors: noFloors
      })
    ).toBe('none');
  });

  it('does not carry a shout into the building across the street', () => {
    const speaker = ear(indoor('front', { x: 15, y: 5 }, { q: 0, r: 0 }));
    const across = ear(indoor('behind', { x: 28, y: 5 }, { q: 0, r: 0 }));

    expect(
      hear({
        speaker,
        listener: across,
        mode: 'shout',
        footprints: [front, behind],
        floors: noFloors
      })
    ).toBe('none');
  });
});
