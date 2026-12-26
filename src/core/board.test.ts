import { describe, expect, it } from 'vitest';
import { defaultMaps, layoutBoard, where } from './board';
import { NUT75 } from './boards/weikav-nut75';
import { KC, PASS, label } from './keycodes';

const layout = layoutBoard(NUT75);
const byCode = (kc: string) => layout.keys.find((k) => k.kc === kc)!;

describe('the NUT75 layout', () => {
  it('has 81 keys, numbered in order', () => {
    expect(layout.keys).toHaveLength(81);
    expect(layout.keys.map((k) => k.i)).toEqual([...Array(81).keys()]);
  });

  it('is 15 units wide, with every row filling that width', () => {
    expect(layout.mainUnits).toBe(15);
    for (const row of NUT75.rows) {
      const width = row.reduce((sum, it) => sum + ('gap' in it ? it.gap : it.w), 0);
      expect(width).toBe(15);
    }
  });

  it('only uses keycodes the app knows', () => {
    for (const k of layout.keys) expect(KC[k.kc], k.kc).toBeDefined();
    for (const code of Object.values(NUT75.fnDefaults)) expect(label(code), code).not.toBe('?');
  });

  it('places keys from the left edge, counting gaps', () => {
    expect(byCode('ESC').x).toBe(0);
    expect(byCode('F1').x).toBe(1.25);
    expect(byCode('Q').x).toBe(1.5);
    expect(byCode('RGHT')).toMatchObject({ side: true, x: 15 });
  });

  it('describes where a key is', () => {
    expect(where(byCode('Q'))).toBe('row 3, key 2');
    expect(where(byCode('RGHT'))).toBe('right column, key 5');
  });

  it('puts the wheel between Page Down and the right arrow', () => {
    const column = layout.side.map((it) => ('wheel' in it ? 'wheel' : it.kc));
    expect(column.slice(-3)).toEqual(['PGDN', 'wheel', 'RGHT']);
  });
});

describe('default keymaps', () => {
  const [base, fn] = defaultMaps(NUT75, layout.keys);

  it('has one keycode per key on each layer', () => {
    expect(base).toHaveLength(81);
    expect(fn).toHaveLength(81);
  });

  it('passes through on Fn wherever nothing is assigned', () => {
    expect(fn[byCode('F7').i]).toBe('MPRV');
    expect(fn[byCode('A').i]).toBe(PASS);
  });
});