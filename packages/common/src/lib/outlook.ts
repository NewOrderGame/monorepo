// Chosen at creation, not trained by use. The live character still stores
// the tuple Outlook. These fields replace it when the character screen changes.
// Hearing does not read them.

export const OUTLOOK_POLE = 100;
export const HOSTILE_FRICTION = 50;
export const COMMITTED = 25;

export type OutlookFields = {
  // -100 old, +100 new.
  continuity: number;
  // -100 chaos, +100 order.
  order: number;
  // -100 faith, +100 reason.
  reason: number;
};

const AXES = ['continuity', 'order', 'reason'] as const;

export const friction = (a: OutlookFields, b: OutlookFields): number => {
  const gap = AXES.reduce(
    (total, axis) => total + Math.abs(a[axis] - b[axis]),
    0
  );
  return gap / 6;
};

// A sign flicker is not a feud. Friction must be high, and at least one
// axis must be a committed opposite.
export const hostile = (a: OutlookFields, b: OutlookFields): boolean => {
  return (
    friction(a, b) >= HOSTILE_FRICTION &&
    AXES.some((axis) => committedOpposite(a[axis], b[axis]))
  );
};

const committedOpposite = (a: number, b: number): boolean => {
  return a * b < 0 && Math.abs(a) >= COMMITTED && Math.abs(b) >= COMMITTED;
};
