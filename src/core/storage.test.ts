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
    const untouched = store().configs[0];
    const mine = { ...store().configs[0], name: 'WASD', light: { ...freshLight(keys.length), fx: 'perkey', bri: 80 } };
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