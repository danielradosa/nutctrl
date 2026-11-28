import type { Key } from './board';

export type Effect = 'off' | 'static' | 'perkey' | 'breathe' | 'wave' | 'reactive';

export const EFFECTS: [id: Effect, label: string][] = [
  ['off', 'Off'],
  ['static', 'One colour'],
  ['perkey', 'Per key'],
  ['breathe', 'Breathing'],
  ['wave', 'Wave'],
  ['reactive', 'Reactive'],
];

export interface Light {
  fx: Effect;
  color: string;
  bri: number;
  spd: number;
  keys: (string | null)[];
}

export const LIGHTS: [name: string, hex: string][] = [
  ['Red', '#ff2a2a'],
  ['Orange', '#ff8a00'],
  ['Yellow', '#ffd400'],
  ['Green', '#22c55e'],
  ['Cyan', '#00b7ff'],
  ['Blue', '#2f5bff'],
  ['Purple', '#a43cff'],
  ['White', '#ffffff'],
];

export const HEX = /^#[0-9a-f]{6}$/i;

function preset(c: string): string | undefined {
  return LIGHTS.find(([, hex]) => hex === c.toLowerCase())?.[0];
}

export function lightLabel(c: string): string {
  return preset(c) ?? c;
}

export function lightName(c: string | null | undefined): string {
  if (!c) return 'no light';
  return preset(c)?.toLowerCase() ?? c;
}

export function freshLight(keyCount: number): Light {
  return { fx: 'off', color: '#ff8a00', bri: 100, spd: 5, keys: Array<string | null>(keyCount).fill(null) };
}

export function copyLight(l: Light): Light {
  return { fx: l.fx, color: l.color, bri: l.bri, spd: l.spd, keys: l.keys.slice() };
}

export const usesColor = (fx: Effect): boolean => fx === 'static' || fx === 'breathe' || fx === 'reactive';
export const usesSpeed = (fx: Effect): boolean => fx === 'breathe' || fx === 'wave';

export function tally(keys: (string | null)[]): { color: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const c of keys) if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
  return [...counts].map(([color, count]) => ({ color, count })).sort((a, b) => b.count - a.count);
}

export interface KeySet {
  name: string;
  has(k: Key): boolean;
}

const MODIFIERS = ['LSFT', 'RSFT', 'LCTL', 'RCTL', 'LALT', 'RALT', 'LGUI', 'FN', 'CAPS'];
const ARROWS = ['UP', 'DOWN', 'LEFT', 'RGHT'];

export const QUICK_SETS: KeySet[] = [
  { name: 'All keys', has: () => true },
  { name: 'Letters', has: (k) => /^[A-Z]$/.test(k.kc) },
  { name: 'Numbers', has: (k) => /^[0-9]$/.test(k.kc) },
  { name: 'F row', has: (k) => /^F\d+$/.test(k.kc) },
  { name: 'Modifiers', has: (k) => MODIFIERS.includes(k.kc) },
  { name: 'Arrows', has: (k) => ARROWS.includes(k.kc) },
  { name: 'WASD', has: (k) => k.kc.length === 1 && 'WASD'.includes(k.kc) },
];