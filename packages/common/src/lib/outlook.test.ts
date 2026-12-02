import { friction, hostile, type OutlookFields } from './outlook';

const stance = (fields: Partial<OutlookFields> = {}): OutlookFields => ({
  continuity: 0,
  order: 0,
  reason: 0,
  ...fields
});

describe('outlook friction', () => {
  it('is 0 for the same stance and 100 for opposite poles', () => {
    const left = stance({ continuity: -100, order: -100, reason: -100 });
    const right = stance({ continuity: 100, order: 100, reason: 100 });

    expect(friction(left, left)).toBe(0);
    expect(friction(left, right)).toBe(100);
  });

  it('does not call a small disagreement hostility', () => {
    const hostilePair = hostile(
      stance({ continuity: 10 }),
      stance({ continuity: -10 })
    );

    expect(hostilePair).toBe(false);
  });

  it('is hostile when two axes are strongly opposed', () => {
    const pair = hostile(
      stance({ continuity: 80, order: 80 }),
      stance({ continuity: -80, order: -80 })
    );

    expect(pair).toBe(true);
  });

  it('is not hostile on a single polarized axis', () => {
    const pair = hostile(
      stance({ continuity: 80 }),
      stance({ continuity: -80 })
    );

    expect(pair).toBe(false);
  });

  it('does not make an uncommitted person the enemy of a polarized one', () => {
    const pair = hostile(
      stance(),
      stance({ continuity: 100, order: -100, reason: 100 })
    );

    expect(pair).toBe(false);
  });
});
