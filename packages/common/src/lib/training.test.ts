import { describe, expect, it } from '@jest/globals';
import {
  createPower,
  gainChance,
  hearingRangeFactor,
  rangeEdge,
  resolveAttributeStrain,
  resolveSkillCheck,
  successChance,
  voiceProjectionFactor,
  whisperVoiceFactor,
  type Power
} from './training';

// 0 passes any chance above zero.
const always = (): number => 0;

describe('hearing and voice factors', () => {
  it('scales hearing around a skill of 50', () => {
    expect(hearingRangeFactor(0)).toBe(0.5);
    expect(hearingRangeFactor(20)).toBe(0.7);
    expect(hearingRangeFactor(50)).toBe(1);
    expect(hearingRangeFactor(100)).toBe(1.5);
  });

  it('scales voice and caps a whisper', () => {
    expect(voiceProjectionFactor(0)).toBeCloseTo(0.7);
    expect(voiceProjectionFactor(50)).toBeCloseTo(1);
    expect(voiceProjectionFactor(100)).toBeCloseTo(1.3);
    expect(whisperVoiceFactor(50)).toBeCloseTo(1);
    expect(whisperVoiceFactor(100)).toBeCloseTo(1.1);
  });

  it('turns a heard distance into opposition and refuses a sound past the range', () => {
    expect(rangeEdge(0, 12)).toBe(0);
    expect(rangeEdge(6, 12)).toBe(50);
    expect(rangeEdge(12, 12)).toBe(100);
    expect(rangeEdge(13, 12)).toBeNull();
  });
});

describe('check chances', () => {
  it('makes a master succeed against a weak target and a novice rarely succeed against a strong one', () => {
    expect(successChance(90, 10)).toBeGreaterThan(0.95);
    expect(successChance(10, 95)).toBeLessThan(0.05);
    expect(successChance(50, 50)).toBeCloseTo(0.5);
  });

  it('gains fastest when the opposition matches the current skill', () => {
    expect(gainChance(90, 10)).toBeLessThan(gainChance(90, 90));
    expect(gainChance(10, 95)).toBeLessThan(gainChance(10, 10));
    expect(gainChance(80, 0)).toBeLessThan(gainChance(80, 80));
  });
});

describe('resolveSkillCheck', () => {
  it('starts everyone at the same floor', () => {
    const power = createPower();

    expect(power.attributes).toEqual({
      strength: 30,
      dexterity: 30,
      intelligence: 30
    });
    expect(power.skills.hearing).toBe(20);
    expect(power.skills.melee).toBe(20);
    expect(power.skills.demolition).toBe(20);
  });

  it('raises melee against an equal defender and leaves the other skills alone', () => {
    const power = createPower();
    power.skills.marksmanship = 33;
    power.skills.demolition = 44;

    const result = resolveSkillCheck(
      power,
      { skill: 'melee', opposition: 20 },
      always
    );

    expect(result.success).toBe(true);
    expect(result.gained).toBe(true);
    expect(result.power.skills.melee).toBe(20.1);
    expect(result.power.skills.marksmanship).toBe(33);
    expect(result.power.skills.demolition).toBe(44);
    expect(result.power.attributes.strength).toBe(30);
    expect(power.skills.melee).toBe(20);
  });

  it('does not raise a skill when the gain roll misses', () => {
    // Success roll, then the gain roll. 0.99 misses a peak chance of 0.5.
    const rolls = [0, 0.99];
    const result = resolveSkillCheck(
      createPower(),
      { skill: 'melee', opposition: 20 },
      () => rolls.shift() ?? 1
    );

    expect(result.success).toBe(true);
    expect(result.power.skills.melee).toBe(20);
  });

  it('does not lower voice when hearing gains below the skill cap', () => {
    const result = resolveSkillCheck(
      createPower(),
      { skill: 'hearing', opposition: 20 },
      always
    );

    expect(result.power.skills.hearing).toBe(20.1);
    expect(result.power.skills.voice).toBe(20);
  });

  it('lowers the least recently used other skill at the skill total cap', () => {
    const result = resolveSkillCheck(
      cappedSkills(),
      { skill: 'hearing', opposition: 80 },
      always
    );

    expect(result.power.skills.hearing).toBe(80.1);
    expect(result.power.skills.voice).toBe(99.9);
    expect(result.power.skills.marksmanship).toBe(80);
    expect(result.power.skills.demolition).toBe(80);
  });
});

describe('resolveAttributeStrain', () => {
  it('lowers an unused attribute when a gain would pass the sum cap', () => {
    const power = createPower();
    power.attributes = { strength: 80, dexterity: 70, intelligence: 50 };

    const result = resolveAttributeStrain(
      power,
      { attribute: 'strength', strain: 80 },
      always
    );

    expect(result.gained).toBe(true);
    expect(result.power.attributes).toEqual({
      strength: 81,
      dexterity: 69,
      intelligence: 50
    });
  });

  it('does not train strength when the strain is on dexterity', () => {
    const result = resolveAttributeStrain(
      createPower(),
      { attribute: 'dexterity', strain: 30 },
      always
    );

    expect(result.power.attributes.dexterity).toBe(31);
    expect(result.power.attributes.strength).toBe(30);
  });

  it('does not train strength with a trivial load', () => {
    const power = createPower();
    power.attributes.strength = 80;

    const result = resolveAttributeStrain(
      power,
      { attribute: 'strength', strain: 0 },
      () => 0.5
    );

    expect(result.gained).toBe(false);
    expect(result.power.attributes.strength).toBe(80);
  });
});

// Sum is 500. voice was used longest ago, so the cap takes the tenth from it.
const cappedSkills = (): Power => {
  const power = createPower();
  power.skills = {
    hearing: 80,
    voice: 100,
    marksmanship: 80,
    melee: 80,
    lockpicking: 80,
    demolition: 80
  };
  power.skillUsedAt = {
    hearing: 0,
    voice: 1,
    marksmanship: 5,
    melee: 5,
    lockpicking: 5,
    demolition: 5
  };
  return power;
};
