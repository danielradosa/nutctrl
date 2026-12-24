import { describe, expect, it } from 'vitest';
import { defaultMaps, layoutBoard } from './board';
import { NUT75 } from './boards/weikav-nut75';
import type { Store } from './config';
import { freshLight } from './lighting';
import { STORE_KEY, loadStore, saveStore, type KeyValue } from './storage';

const { keys } = layoutBoard(NUT75);
const load = (kv?: KeyValue) => loadStore(kv, NUT75.id, defaultMaps(NUT75, keys));

function memory(initial: Record<string, string> = {}): KeyValue & { data: Record<string, string> } {
  const data = { ...initial };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
}

const store = (): Store => ({
  current: 0,
  configs: [{ name: 'Work', map: defaultMaps(NUT75, keys), light: freshLight(keys.length) }],
});

// The key order and Fn layer that 0.1.0 saved.
const V5_KEYS = [
  ...'ESC F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 GRV 1 2 3 4 5 6 7 8 9 0 MINS EQL BSPC'.split(' '),
  ...'TAB Q W E R T Y U I O P LBRC RBRC BSLS CAPS A S D F G H J K L SCLN QUOT ENT'.split(' '),
  ...'LSFT Z X C V B N M COMM DOT SLSH RSFT UP LCTL LGUI LALT SPC RALT FN RCTL LEFT DOWN'.split(' '),
  ...'DEL HOME PGUP PGDN END RGHT'.split(' '),
];
const V5_FN: Record<string, string> = {
  ...{ F1: 'BRID', F2: 'BRIU', F7: 'MPRV', F8: 'MPLY', F9: 'MNXT', F10: 'MUTE', F11: 'VOLD', F12: 'VOLU' },
  ...{ UP: 'RGB_VAI', DOWN: 'RGB_VAD', RGHT: 'RGB_MOD', LEFT: 'RGB_TOG', FN: 'FN' },
};
const v5Config = (name: string) => ({
  name,
  map: [V5_KEYS.slice(), V5_KEYS.map((kc) => V5_FN[kc] ?? 'TRNS')],
  light: freshLight(V5_KEYS.length),
});

describe('storage', () => {
  it('starts on Empty with nothing saved', () => {
    expect(load(memory())).toEqual({ current: -1, configs: [] });
    expect(load(undefined)).toEqual({ current: -1, configs: [] });
  });

  it('gives back what was saved', () => {
    const kv = memory();
    saveStore(kv, NUT75.id, store());
    expect(load(kv)).toEqual(store());
  });

  it('ignores data it cannot read', () => {
    expect(load(memory({ [STORE_KEY]: '{not json' }))).toEqual({ current: -1, configs: [] });
  });

  it('ignores configs saved for another board', () => {
    const kv = memory();
    saveStore(kv, 'some-other-board', store());
    expect(load(kv)).toEqual({ current: -1, configs: [] });
  });

  it('ignores configs with the wrong number of keys', () => {
    const kv = memory();
    const s = store();
    s.configs[0].map[0].pop();
    saveStore(kv, NUT75.id, s);
    expect(load(kv).configs).toEqual([]);
  });

  it('falls back to a config that exists when the saved index is out of range', () => {
    const kv = memory();
    saveStore(kv, NUT75.id, { ...store(), current: 9 });
    expect(load(kv).current).toBe(0);
  });

  it('carries over configs from the first prototype, without its untouched default', () => {
    const untouched = v5Config('Default');
    const mine = { ...v5Config('WASD'), light: { ...freshLight(V5_KEYS.length), fx: 'perkey', bri: 80 } };
    const kv = memory({ 'nutctrl.v4': JSON.stringify({ board: NUT75.id, current: 1, configs: [untouched, mine] }) });
    const loaded = load(kv);
    expect(loaded.configs.map((c) => c.name)).toEqual(['WASD']);
    expect(loaded.current).toBe(0);
    expect(loaded.configs[0].light.bri).toBe(100);
  });

  it('prefers current data over data from the first prototype', () => {
    const kv = memory({ 'nutctrl.v4': JSON.stringify({ board: NUT75.id, current: 0, configs: [] }) });
    saveStore(kv, NUT75.id, store());
    expect(load(kv)).toEqual(store());
  });

  it('moves configs from 0.1.0 to the real key order, keeping what was changed', () => {
    const old = v5Config('Work');
    old.map[0][V5_KEYS.indexOf('CAPS')] = 'LCTL';
    old.map[1][V5_KEYS.indexOf('HOME')] = 'MUTE';
    old.light.keys[V5_KEYS.indexOf('DEL')] = '#ff2a2a';
    const kv = memory({ 'nutctrl.v5': JSON.stringify({ board: NUT75.id, current: 0, configs: [old] }) });

    const want = store();
    const at = (kc: string) => keys.findIndex((k) => k.kc === kc);
    want.configs[0].map[0][at('CAPS')] = 'LCTL';
    want.configs[0].map[1][at('HOME')] = 'MUTE';
    want.configs[0].light.keys[at('DEL')] = '#ff2a2a';
    expect(load(kv)).toEqual(want);
    expect(kv.data['nutctrl.v5']).toBeDefined();
  });

  it('does not throw when storage is blocked', () => {
    const blocked: KeyValue = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(load(blocked)).toEqual({ current: -1, configs: [] });
    expect(() => saveStore(blocked, NUT75.id, store())).not.toThrow();
  });
});