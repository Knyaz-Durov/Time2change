import type { UserProfile } from './types';

export const DEFAULT_PROFILE: UserProfile = {
  height: 185, weight: 80, age: 20, sex: 'male', goal: 'maintain',
};

const profileRanges = { height: [100, 250], weight: [30, 300], age: [14, 100] } as const;

function inRange(value: unknown, [min, max]: readonly [number, number]): value is number {
  return typeof value === 'number' && value >= min && value <= max;
}

export function isValidProfile(value: unknown): value is UserProfile {
  if (!value || typeof value !== 'object') return false;
  const p = value as Record<string, unknown>;
  return inRange(p.height, profileRanges.height)
    && inRange(p.weight, profileRanges.weight)
    && inRange(p.age, profileRanges.age)
    && (p.sex === 'male' || p.sex === 'female')
    && (p.goal === 'gain' || p.goal === 'lose' || p.goal === 'maintain');
}

export function restoreProfile(value: unknown): UserProfile {
  const candidate = { ...DEFAULT_PROFILE, ...(value as object) };
  // Older releases could save an unfinished numeric field when sex or goal changed.
  const profile = {
    ...candidate,
    height: inRange(candidate.height, profileRanges.height) ? candidate.height : DEFAULT_PROFILE.height,
    weight: inRange(candidate.weight, profileRanges.weight) ? candidate.weight : DEFAULT_PROFILE.weight,
    age: inRange(candidate.age, profileRanges.age) ? candidate.age : DEFAULT_PROFILE.age,
  };
  if (!isValidProfile(profile)) throw new Error('Invalid saved profile');
  return profile;
}
