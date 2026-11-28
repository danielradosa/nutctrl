import { describe, expect, it } from 'vitest';
import { prune, toggleGroup, type Selection } from './selection';

const GROUPS: Record<string, number[]> = { letters: [0, 1, 2, 3, 4, 5], wasd: [0, 1, 2, 3], arrows: [6, 7], none: [] };
const fresh = (): Selection => ({ pick: new Set(), act: new Set(), keysOf: (g) => GROUPS[g] });

describe('group buttons are strict', () => {
  it('selects the keys of a group and switches only that button on', () => {
    const s = fresh();
    toggleGroup(s, 'letters');
    expect([...s.pick]).toEqual([0, 1, 2, 3, 4, 5]);
    expect([...s.act]).toEqual(['letters']);
  });

  it('deselects the keys of a group when it is pressed again', () => {
    const s = fresh();
    toggleGroup(s, 'letters');
    toggleGroup(s, 'letters');
    expect(s.pick.size).toBe(0);
    expect(s.act.size).toBe(0);
  });

  it('keeps keys that another pressed button still holds', () => {
    const s = fresh();
    toggleGroup(s, 'letters');
    toggleGroup(s, 'wasd');
    toggleGroup(s, 'wasd');
    expect([...s.pick]).toEqual([0, 1, 2, 3, 4, 5]);
    expect([...s.act]).toEqual(['letters']);
  });

  it('combines separate groups', () => {
    const s = fresh();
    toggleGroup(s, 'wasd');
    toggleGroup(s, 'arrows');
    expect([...s.pick].sort()).toEqual([0, 1, 2, 3, 6, 7]);
    toggleGroup(s, 'wasd');
    expect([...s.pick]).toEqual([6, 7]);
  });
});

describe('prune', () => {
  it('switches a button off once one of its keys is deselected', () => {
    const s = fresh();
    toggleGroup(s, 'letters');
    toggleGroup(s, 'arrows');
    s.pick.delete(2);
    prune(s);
    expect([...s.act]).toEqual(['arrows']);
  });

  it('switches off a button whose group has no keys left', () => {
    const s = fresh();
    s.act.add('none');
    prune(s);
    expect(s.act.size).toBe(0);
  });
});