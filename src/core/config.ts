import type { Board } from './board';
import { HEX, copyLight, type Light } from './lighting';

export interface Config {
  name: string;
  map: string[][];
  light: Light;
}

export interface Store {
  current: number;
  configs: Config[];
}

export const EMPTY_NAME = 'Empty';

export const CONFIG_VERSION = 0;

export function copyMap(map: string[][]): string[][] {
  return map.map((layer) => layer.slice());
}

export function copyConfig(c: Config): Config {
  return { name: c.name, map: copyMap(c.map), light: copyLight(c.light) };
}

export function same(aMap: string[][], aLight: Light, bMap: string[][], bLight: Light): boolean {
  const sig = (m: string[][], l: Light) => JSON.stringify([m, l.fx, l.color, l.bri, l.spd, l.keys]);
  return sig(aMap, aLight) === sig(bMap, bLight);
}

export function validConfig(c: unknown, keyCount: number, layerCount: number): c is Config {
  if (!c || typeof c !== 'object') return false;
  const { name, map, light } = c as Partial<Config>;
  return (
    typeof name === 'string' &&
    Array.isArray(map) &&
    map.length === layerCount &&
    map.every((layer) => Array.isArray(layer) && layer.length === keyCount) &&
    !!light &&
    Array.isArray(light.keys) &&
    light.keys.length === keyCount &&
    HEX.test(light.color ?? '')
  );
}

export function nameProblem(name: string, configs: Config[], except: number): string {
  const n = name.toLowerCase();
  if (n === EMPTY_NAME.toLowerCase()) return 'Empty is the built-in one. Pick another name.';
  if (configs.some((c, i) => i !== except && c.name.toLowerCase() === n)) {
    return 'Another config already has that name. Pick another.';
  }
  return '';
}

export function nextName(configs: Config[]): string {
  let k = configs.length + 1;
  let name: string;
  do name = `Config ${k++}`;
  while (nameProblem(name, configs, -1));
  return name;
}

export function exportJson(board: Board, name: string, map: string[][], light: Light): string {
  return JSON.stringify(
    {
      app: 'nutctrl',
      version: CONFIG_VERSION,
      board: board.id,
      name,
      layers: board.layers.map((layerName, i) => ({ name: layerName, keys: map[i] })),
      lighting: light,
    },
    null,
    1,
  );
}