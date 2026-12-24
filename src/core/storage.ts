import { validConfig, type Config, type Store } from './config';
import { KC, PASS } from './keycodes';

export const STORE_KEY = 'nutctrl.v6';

export interface KeyValue {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function browserStorage(): KeyValue | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

export function loadStore(kv: KeyValue | undefined, boardId: string, defaults: string[][]): Store {
  const valid = (c: unknown) => validConfig(c, defaults[0].length, defaults.length);
  try {
    const s = JSON.parse(kv?.getItem(STORE_KEY) ?? 'null');
    if (s && s.board === boardId && Array.isArray(s.configs) && s.configs.every(valid)) {
      const current = Math.min(Math.max(-1, s.current | 0), s.configs.length - 1);
      return { current, configs: s.configs };
    }
    return loadV5(kv, boardId, defaults) ?? loadOldStore(kv, boardId, defaults) ?? { current: -1, configs: [] };
  } catch {}
  return { current: -1, configs: [] };
}

// Up to 0.1.0 the board had a Right Alt key the real NUT75 lacks, a different key order and a made-up Fn layer.
const V5_KEY_COUNT = 82;
const V5_SIDE = ['DEL', 'HOME', 'PGUP', 'PGDN', 'END', 'RGHT'];
const V5_FN: Record<string, string> = {
  F1: 'BRID',
  F2: 'BRIU',
  UP: 'RGB_VAI',
  DOWN: 'RGB_VAD',
  RGHT: 'RGB_MOD',
  LEFT: 'RGB_TOG',
  FN: 'FN',
};

const validV5 = (c: unknown): c is Config => validConfig(c, V5_KEY_COUNT, 2);

function fromV5(c: Config, defaults: string[][]): Config {
  const codes = defaults[0];
  const main = codes.filter((kc) => !V5_SIDE.includes(kc));
  const order = [...main.flatMap((kc) => (kc === 'FN' ? ['RALT', 'FN'] : [kc])), ...V5_SIDE];
  const from = codes.map((kc) => order.indexOf(kc));
  const base = codes.map((kc, i) => (KC[c.map[0][from[i]]] ? c.map[0][from[i]] : kc));
  const fn = codes.map((kc, i) => {
    const code = c.map[1][from[i]];
    const untouched = code === (V5_FN[kc] ?? PASS) || /^F\d/.test(kc);
    return untouched || !KC[code] ? defaults[1][i] : code;
  });
  return { ...c, map: [base, fn], light: { ...c.light, keys: from.map((i) => c.light.keys[i]) } };
}

function loadV5(kv: KeyValue | undefined, boardId: string, defaults: string[][]): Store | null {
  const s = JSON.parse(kv?.getItem('nutctrl.v5') ?? 'null');
  if (!s || s.board !== boardId || !Array.isArray(s.configs) || !s.configs.every(validV5)) return null;
  const current = Math.min(Math.max(-1, s.current | 0), s.configs.length - 1);
  return { current, configs: s.configs.map((c: Config) => fromV5(c, defaults)) };
}

const OLD_STORE_KEY = 'nutctrl.v4';
const OLD_DEFAULT_BRIGHTNESS = 80;

function loadOldStore(kv: KeyValue | undefined, boardId: string, defaults: string[][]): Store | null {
  const old = JSON.parse(kv?.getItem(OLD_STORE_KEY) ?? 'null');
  if (!old || old.board !== boardId || !Array.isArray(old.configs)) return null;
  const untouched = (c: Config) =>
    JSON.stringify(c.map) === JSON.stringify(defaults) && c.light.fx === 'off' && c.light.keys.every((k) => !k);
  const all: (Config | null)[] = old.configs.map((c: unknown) => (validV5(c) ? fromV5(c, defaults) : null));
  const keep = all.filter((c) => c !== null && !untouched(c)) as Config[];
  for (const c of keep) if (c.light.bri === OLD_DEFAULT_BRIGHTNESS) c.light.bri = 100;
  return { current: keep.indexOf(all[old.current | 0] as Config), configs: keep };
}

export function saveStore(kv: KeyValue | undefined, boardId: string, store: Store): void {
  try {
    kv?.setItem(STORE_KEY, JSON.stringify({ board: boardId, current: store.current, configs: store.configs }));
  } catch {}
}