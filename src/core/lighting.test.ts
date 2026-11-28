import { describe, expect, it } from 'vitest';
import { layoutBoard } from './board';
import { NUT75 } from './boards/weikav-nut75';
import { QUICK_SETS, copyLight, freshLight, lightLabel, lightName, tally } from './lighting';

const { keys } = layoutBoard(NUT75);
const setSize = (name: string) => keys.filter((k) => QUICK_SETS.find((s) => s.name === name)!.has(k)).length;

describe('lighting', () => {
  it('starts with lights off at full brightness', () => {
    expect(freshLight(82)).toMatchObject({ fx: 'off', bri: 100 });
    expect(freshLight(82).keys).toEqual(Array(82).fill(null));
  });

  it('copies without sharing the per-key list', () => {
    const a = freshLight(3);
    const b = copyLight(a);
    b.keys[0] = '#ffffff';
    expect(a.keys[0]).toBeNull();
  });

  it('names colours', () => {
    expect(lightLabel('#22C55E')).toBe('Green');
    expect(lightLabel('#123456')).toBe('#123456');
    expect(lightName('#22c55e')).toBe('green');
    expect(lightName(null)).toBe('no light');
  });

  it('counts colours in use, most used first', () => {
    expect(tally(['#a', null, '#b', '#b', null])).toEqual([
      { color: '#b', count: 2 },
      { color: '#a', count: 1 },
    ]);
  });

  it('has the expected quick-select sets on the NUT75', () => {
    expect(setSize('All keys')).toBe(82);
    expect(setSize('Letters')).toBe(26);
    expect(setSize('Numbers')).toBe(10);
    expect(setSize('F row')).toBe(12);
    expect(setSize('Modifiers')).toBe(9);
    expect(setSize('Arrows')).toBe(4);
    expect(setSize('WASD')).toBe(4);
  });
});