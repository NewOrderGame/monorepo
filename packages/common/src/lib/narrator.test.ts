import {
  narrationBrief,
  narrationRequest,
  NARRATION_INSTRUCTIONS,
  resolveUtterance,
  sideOf,
  NarrationScene
} from './narrator';

const street: NarrationScene = {
  place: 'street',
  perceived: [
    {
      id: 'opera',
      name: 'Odesa Opera',
      kind: 'building',
      distanceM: 40
    },
    {
      id: 'wall-1',
      name: 'a wall',
      kind: 'wall',
      distanceM: 6,
      side: 'right'
    },
    {
      id: 'stranger',
      name: 'Stranger',
      kind: 'person',
      distanceM: 8,
      side: 'ahead'
    }
  ]
};

describe('a narration brief', () => {
  it('keeps measured facts and leaves out an empty body', () => {
    const brief = narrationBrief({
      scene: street,
      ruling: resolveUtterance({ action: 'look' }, street)
    });

    expect(brief.perceived).toEqual([
      {
        id: 'opera',
        name: 'Odesa Opera',
        kind: 'building',
        distanceM: 40
      },
      {
        id: 'wall-1',
        name: 'a wall',
        kind: 'wall',
        distanceM: 6,
        side: 'right'
      },
      {
        id: 'stranger',
        name: 'Stranger',
        kind: 'person',
        distanceM: 8,
        side: 'ahead'
      }
    ]);
    expect(brief).not.toHaveProperty('body');
    expect(brief).not.toHaveProperty('held');
    expect(brief).not.toHaveProperty('weather');
    expect(JSON.stringify(brief.perceived[0])).not.toMatch(/праворуч|ahead/);
  });

  it('includes a body, a held item, and the weather when the laws have them', () => {
    const brief = narrationBrief({
      scene: {
        ...street,
        body: [{ part: 'right_leg', condition: 'injured' }],
        held: [{ id: 'stick', name: 'stick', where: 'hand' }],
        weather: 'drizzle'
      },
      ruling: { outcome: 'allow', action: 'look', reason: 'look' }
    });

    expect(brief.body).toEqual([{ part: 'right_leg', condition: 'injured' }]);
    expect(brief.held).toEqual([{ id: 'stick', name: 'stick', where: 'hand' }]);
    expect(brief.weather).toBe('drizzle');
  });

  it('asks for Ukrainian second person, present, and a refusal that does not move the world', () => {
    const request = narrationRequest({
      scene: street,
      ruling: resolveUtterance(
        { action: 'unsupported', text: 'I fly' },
        street
      ),
      attempt: 'I fly'
    });

    expect(request.instructions).toBe(NARRATION_INSTRUCTIONS);
    expect(request.instructions).toMatch(/другої особи/);
    expect(request.instructions).toMatch(/теперішньому часі/);
    expect(request.instructions).toMatch(/не змінюй стан світу/);
    expect(request.brief.outcome).toBe('refuse');
    expect(request.brief.attempt).toBe('I fly');
  });
});

describe('which way a fact sits', () => {
  it('names the side from heading and bearing', () => {
    expect(sideOf(0, 10)).toBe('ahead');
    expect(sideOf(0, 90)).toBe('right');
    expect(sideOf(0, 180)).toBe('behind');
    expect(sideOf(0, 270)).toBe('left');
  });
});

describe('an utterance meets the laws', () => {
  it('allows a look', () => {
    expect(resolveUtterance({ action: 'look' }, street)).toEqual({
      outcome: 'allow',
      action: 'look',
      reason: 'look'
    });
  });

  it('refuses a flight to space without moving anyone', () => {
    expect(
      resolveUtterance(
        { action: 'unsupported', text: 'I fly to space' },
        street
      )
    ).toEqual({
      outcome: 'refuse',
      action: 'unsupported',
      reason: 'no-such-action'
    });
  });

  it('refuses an attack on someone who is not in the snapshot', () => {
    expect(
      resolveUtterance({ action: 'attack', targetId: 'merchant' }, street)
    ).toEqual({
      outcome: 'refuse',
      action: 'attack',
      targetId: 'merchant',
      reason: 'target-unseen'
    });
  });

  it('refuses an attack on a wall', () => {
    expect(
      resolveUtterance({ action: 'attack', targetId: 'wall-1' }, street)
    ).toEqual({
      outcome: 'refuse',
      action: 'attack',
      targetId: 'wall-1',
      reason: 'not-a-body'
    });
  });

  it('refuses an attack while no combat law exists', () => {
    expect(
      resolveUtterance({ action: 'attack', targetId: 'stranger' }, street)
    ).toEqual({
      outcome: 'refuse',
      action: 'attack',
      targetId: 'stranger',
      reason: 'no-combat-law'
    });
  });

  it('allows an attack when a combat law is present and the person is seen', () => {
    expect(
      resolveUtterance({ action: 'attack', targetId: 'stranger' }, street, {
        combat: true
      })
    ).toEqual({
      outcome: 'allow',
      action: 'attack',
      targetId: 'stranger',
      reason: 'attack'
    });
  });
});
