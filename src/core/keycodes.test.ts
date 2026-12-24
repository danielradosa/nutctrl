import { describe, expect, it } from 'vitest';
import { GROUPS, KC, fullName, groupOf, label } from './keycodes';

describe('keycodes', () => {
  it('lists every keycode in exactly one group', () => {
    const ids = GROUPS.flatMap((g) => g.ids);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.sort()).toEqual(Object.keys(KC).sort());
  });

  it('gives a short label and a full name', () => {
    expect(label('BSPC')).toBe('Bksp');
    expect(fullName('BSPC')).toBe('Backspace');
    expect(fullName('TAB')).toBe('Tab');
  });

  it('copes with a keycode it does not know', () => {
    expect(label('NOPE')).toBe('?');
    expect(groupOf('NOPE')).toBe(-1);
    expect(label('X0D00000C')).toBe('•');
    expect(fullName('X0D00000C')).toBe('Built-in function 0D00000C');
  });

  it('finds the group a keycode is in', () => {
    expect(GROUPS[groupOf('SPC')].name).toBe('Editing, navigation');
    expect(GROUPS[groupOf('LSFT')].name).toBe('Modifiers');
  });
});