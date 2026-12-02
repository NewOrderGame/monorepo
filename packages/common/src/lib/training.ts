// The player picks an act and a target. A law turns that target into
// a 0..100 opposition. This module never asks the player for a difficulty.
// One check moves only the skill or attribute it names.

export const SKILL_MIN = 0;
export const SKILL_MAX = 100;
export const SKILL_START = 20;
export const SKILL_GAIN_STEP = 0.1;
export const SKILL_TOTAL_CAP = 500;

export const ATTRIBUTE_MIN = 10;
export const ATTRIBUTE_MAX = 100;
export const ATTRIBUTE_START = 30;
export const ATTRIBUTE_GAIN_STEP = 1;
export const ATTRIBUTE_SUM_CAP = 200;

export const WHISPER_VOICE_FACTOR_CAP = 1.1;

const SUCCESS_SCALE = 15;
const GAIN_PEAK = 0.5;
const GAIN_SIGMA = 25;

export const ATTRIBUTE_NAMES = [
  'strength',
  'dexterity',
  'intelligence'
] as const;

export const SKILL_NAMES = [
  'hearing',
  'voice',
  'marksmanship',
  'melee',
  'lockpicking',
  'demolition'
] as const;

export type AttributeName = (typeof ATTRIBUTE_NAMES)[number];
export type SkillName = (typeof SKILL_NAMES)[number];

export type Attributes = Record<AttributeName, number>;
export type Skills = Record<SkillName, number>;

export type Power = {
  attributes: Attributes;
  skills: Skills;
  skillUsedAt: Record<SkillName, number>;
  useClock: number;
};

export type SkillCheck = {
  skill: SkillName;
  // The target's rating: their melee, the lock, the shot. Not a menu.
  opposition: number;
};

export type AttributeStrain = {
  attribute: AttributeName;
  // How hard the body was loaded. An empty hand is near 0.
  strain: number;
};

export type CheckResult = {
  power: Power;
  success: boolean;
  gained: boolean;
};

// 0..1. A lower roll succeeds, and a lower roll gains.
export type Roll = () => number;

export const createPower = (): Power => {
  const skills = {} as Skills;
  const skillUsedAt = {} as Record<SkillName, number>;

  SKILL_NAMES.forEach((name) => {
    skills[name] = SKILL_START;
    skillUsedAt[name] = 0;
  });

  return {
    attributes: {
      strength: ATTRIBUTE_START,
      dexterity: ATTRIBUTE_START,
      intelligence: ATTRIBUTE_START
    },
    skills,
    skillUsedAt,
    useClock: 0
  };
};

// Skill 50 hears the base range. 0 hears half of it, 100 hears half again.
export const hearingRangeFactor = (hearing: number): number => {
  return 0.5 + hearing / 100;
};

export const voiceProjectionFactor = (voice: number): number => {
  return 0.7 + (voice / 100) * 0.6;
};

// A strong voice must not turn a whisper into a shout.
export const whisperVoiceFactor = (voice: number): number => {
  return Math.min(voiceProjectionFactor(voice), WHISPER_VOICE_FACTOR_CAP);
};

// 0 at your ear, 100 at the edge of range. null: the sound did not arrive,
// so there is no check and no gain.
export const rangeEdge = (distance: number, range: number): number | null => {
  if (range <= 0 || distance > range) {
    return null;
  }
  return clamp((Math.max(0, distance) / range) * 100, SKILL_MIN, SKILL_MAX);
};

export const successChance = (skill: number, opposition: number): number => {
  const delta = skill - clamp(opposition, SKILL_MIN, SKILL_MAX);
  return 1 / (1 + Math.exp(-delta / SUCCESS_SCALE));
};

// Peaks when opposition equals the skill. A trivial target barely teaches.
export const gainChance = (skill: number, opposition: number): number => {
  const distance = clamp(opposition, SKILL_MIN, SKILL_MAX) - skill;
  const exponent = -(distance * distance) / (2 * GAIN_SIGMA * GAIN_SIGMA);
  return GAIN_PEAK * Math.exp(exponent);
};

export const resolveSkillCheck = (
  power: Power,
  check: SkillCheck,
  roll: Roll
): CheckResult => {
  const next = clonePower(power);
  next.useClock += 1;
  next.skillUsedAt[check.skill] = next.useClock;

  // First roll is success, second is the gain. A miss can still teach.
  const success =
    roll() < successChance(next.skills[check.skill], check.opposition);
  const gained = gainSkill(next, check, roll);

  return { power: next, success, gained };
};

export const resolveAttributeStrain = (
  power: Power,
  strain: AttributeStrain,
  roll: Roll
): CheckResult => {
  const next = clonePower(power);
  const success =
    roll() < successChance(next.attributes[strain.attribute], strain.strain);
  const gained = gainAttribute(next, strain, roll);

  return { power: next, success, gained };
};

const gainSkill = (power: Power, check: SkillCheck, roll: Roll): boolean => {
  const name = check.skill;
  if (power.skills[name] >= SKILL_MAX) {
    return false;
  }
  if (roll() >= gainChance(power.skills[name], check.opposition)) {
    return false;
  }

  // At the total cap, the least recently used other skill pays the tenth.
  const total = skillTotal(power.skills);
  if (roundTenth(total + SKILL_GAIN_STEP) > SKILL_TOTAL_CAP) {
    const victim = leastRecentlyUsed(power, name);
    if (!victim) {
      return false;
    }
    power.skills[victim] = roundTenth(power.skills[victim] - SKILL_GAIN_STEP);
  }

  power.skills[name] = roundTenth(
    Math.min(SKILL_MAX, power.skills[name] + SKILL_GAIN_STEP)
  );
  return true;
};

const gainAttribute = (
  power: Power,
  strain: AttributeStrain,
  roll: Roll
): boolean => {
  const name = strain.attribute;
  if (power.attributes[name] >= ATTRIBUTE_MAX) {
    return false;
  }
  if (roll() >= gainChance(power.attributes[name], strain.strain)) {
    return false;
  }

  // At the sum cap, the fullest unused attribute pays the point.
  const total = attributeTotal(power.attributes);
  if (total + ATTRIBUTE_GAIN_STEP > ATTRIBUTE_SUM_CAP) {
    const victim = fullestUnused(power.attributes, name);
    if (!victim) {
      return false;
    }
    power.attributes[victim] -= ATTRIBUTE_GAIN_STEP;
  }

  power.attributes[name] += ATTRIBUTE_GAIN_STEP;
  return true;
};

const leastRecentlyUsed = (power: Power, used: SkillName): SkillName | null => {
  let best: SkillName | null = null;

  SKILL_NAMES.forEach((name) => {
    if (name === used || power.skills[name] <= SKILL_MIN) {
      return;
    }
    if (
      best === null ||
      power.skillUsedAt[name] < power.skillUsedAt[best] ||
      (power.skillUsedAt[name] === power.skillUsedAt[best] &&
        SKILL_NAMES.indexOf(name) < SKILL_NAMES.indexOf(best))
    ) {
      best = name;
    }
  });

  return best;
};

const fullestUnused = (
  attributes: Attributes,
  used: AttributeName
): AttributeName | null => {
  let best: AttributeName | null = null;

  ATTRIBUTE_NAMES.forEach((name) => {
    if (name === used || attributes[name] <= ATTRIBUTE_MIN) {
      return;
    }
    if (best === null || attributes[name] > attributes[best]) {
      best = name;
    }
  });

  return best;
};

const skillTotal = (skills: Skills): number => {
  return roundTenth(
    SKILL_NAMES.reduce((total, name) => total + skills[name], 0)
  );
};

const attributeTotal = (attributes: Attributes): number => {
  return ATTRIBUTE_NAMES.reduce((total, name) => total + attributes[name], 0);
};

const clonePower = (power: Power): Power => {
  return {
    attributes: { ...power.attributes },
    skills: { ...power.skills },
    skillUsedAt: { ...power.skillUsedAt },
    useClock: power.useClock
  };
};

const roundTenth = (value: number): number => {
  return Math.round(value * 10) / 10;
};

const clamp = (value: number, min: number, max: number): number => {
  return Math.min(max, Math.max(min, value));
};
