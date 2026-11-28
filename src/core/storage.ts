import { validConfig, type Config, type Store } from './config';

export const STORE_KEY = 'nutctrl.v5';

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
    return loadOldStore(kv, boardId, defaults, valid) ?? { current: -1, configs: [] };
  } catch {}
  return { current: -1, configs: [] };
}

const OLD_STORE_KEY = 'nutctrl.v4';
const OLD_DEFAULT_BRIGHTNESS = 80;

function loadOldStore(
  kv: KeyValue | undefined,
  boardId: string,
  defaults: string[][],
  valid: (c: unknown) => c is Config,
): Store | null {
  const old = JSON.parse(kv?.getItem(OLD_STORE_KEY) ?? 'null');
  if (!old || old.board !== boardId || !Array.isArray(old.configs)) return null;
  const untouched = (c: Config) =>
    JSON.stringify(c.map) === JSON.stringify(defaults) && c.light.fx === 'off' && c.light.keys.every((k) => !k);
  const keep: Config[] = old.configs.filter((c: unknown) => valid(c) && !untouched(c));
  for (const c of keep) if (c.light.bri === OLD_DEFAULT_BRIGHTNESS) c.light.bri = 100;
  return { current: keep.indexOf(old.configs[old.current | 0]), configs: keep };
}

export function saveStore(kv: KeyValue | undefined, boardId: string, store: Store): void {
  try {
    kv?.setItem(STORE_KEY, JSON.stringify({ board: boardId, current: store.current, configs: store.configs }));
  } catch {}
}