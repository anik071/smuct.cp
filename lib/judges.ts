import { siCodechef, siCodeforces, siLeetcode } from 'simple-icons';
import type { Judge } from './types';

export type JudgeMeta = {
  id: Judge;
  name: string;
  /** Brand colour from Simple Icons, or a neutral tone when no official icon exists */
  hex: string;
  /** Official icon path (Simple Icons, 24x24) when one exists */
  path?: string;
  monogram: string;
  hasRating: boolean;
  profileUrl: (handle: string) => string;
};

export const JUDGES: JudgeMeta[] = [
  {
    id: 'codeforces',
    name: 'Codeforces',
    hex: `#${siCodeforces.hex}`,
    path: siCodeforces.path,
    monogram: 'CF',
    hasRating: true,
    profileUrl: (h) => `https://codeforces.com/profile/${encodeURIComponent(h)}`,
  },
  {
    id: 'atcoder',
    name: 'AtCoder',
    hex: '#222222',
    monogram: 'AC',
    hasRating: true,
    profileUrl: (h) => `https://atcoder.jp/users/${encodeURIComponent(h)}`,
  },
  {
    id: 'codechef',
    name: 'CodeChef',
    hex: `#${siCodechef.hex}`,
    path: siCodechef.path,
    monogram: 'CC',
    hasRating: true,
    profileUrl: (h) => `https://www.codechef.com/users/${encodeURIComponent(h)}`,
  },
  {
    id: 'leetcode',
    name: 'LeetCode',
    hex: `#${siLeetcode.hex}`,
    path: siLeetcode.path,
    monogram: 'LC',
    hasRating: true,
    profileUrl: (h) => `https://leetcode.com/u/${encodeURIComponent(h)}/`,
  },
  {
    id: 'vjudge',
    name: 'VJudge',
    hex: '#3b6bb5',
    monogram: 'VJ',
    hasRating: false,
    profileUrl: (h) => `https://vjudge.net/user/${encodeURIComponent(h)}`,
  },
];

export const judgeMeta = (id: string) => JUDGES.find((j) => j.id === id);

export const PLATFORM_LABEL: Record<string, string> = {
  codeforces: 'Codeforces',
  atcoder: 'AtCoder',
  codechef: 'CodeChef',
  leetcode: 'LeetCode',
  vjudge: 'VJudge',
  local: 'Local',
  other: 'Other',
};

/** Codeforces rank colour class for a rating */
export function cfClass(rating: number | null | undefined) {
  if (rating == null) return '';
  if (rating < 1200) return 'cf-newbie';
  if (rating < 1400) return 'cf-pupil';
  if (rating < 1600) return 'cf-specialist';
  if (rating < 1900) return 'cf-expert';
  if (rating < 2100) return 'cf-cm';
  if (rating < 2400) return 'cf-master';
  return 'cf-gm';
}
