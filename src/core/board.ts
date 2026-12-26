import { PASS } from './keycodes';

export interface KeyDef {
  dom: string | null;
  kc: string;
  w: number;
}
export interface Gap {
  gap: number;
}
export interface Wheel {
  wheel: true;
}

export interface Board {
  id: string;
  name: string;
  layers: string[];
  rows: (KeyDef | Gap)[][];
  side: (KeyDef | Wheel)[];
  fnDefaults: Record<string, string>;
  fnFixed: string[];
}

export interface Key {
  i: number;
  kc: string;
  dom: string | null;
  w: number;
  x: number;
  col: number;
  row?: number;
  side: boolean;
}

export interface Layout {
  keys: Key[];
  rows: (Key | Gap)[][];
  side: (Key | Wheel)[];
  mainUnits: number;
}

export const isGap = (it: object): it is Gap => 'gap' in it;
export const isWheel = (it: object): it is Wheel => 'wheel' in it;

export function layoutBoard(board: Board): Layout {
  const keys: Key[] = [];
  let mainUnits = 0;

  const rows = board.rows.map((row, r) => {
    let x = 0;
    let col = 0;
    const out = row.map((it): Key | Gap => {
      if (isGap(it)) {
        x += it.gap;
        return it;
      }
      const key: Key = { i: keys.length, kc: it.kc, dom: it.dom, w: it.w, x, col: col++, row: r, side: false };
      keys.push(key);
      x += it.w;
      return key;
    });
    mainUnits = Math.max(mainUnits, x);
    return out;
  });

  let col = 0;
  const side = board.side.map((it): Key | Wheel => {
    if (isWheel(it)) return it;
    const key: Key = { i: keys.length, kc: it.kc, dom: it.dom, w: it.w, x: mainUnits, col: col++, side: true };
    keys.push(key);
    return key;
  });

  return { keys, rows, side, mainUnits };
}

export function where(k: Key): string {
  return k.side ? `right column, key ${k.col + 1}` : `row ${(k.row ?? 0) + 1}, key ${k.col + 1}`;
}

export function defaultMaps(board: Board, keys: Key[]): string[][] {
  return [keys.map((k) => k.kc), keys.map((k) => board.fnDefaults[k.kc] ?? PASS)];
}

export const K = (dom: string | null, kc: string, w = 1): KeyDef => ({ dom, kc, w });
export const G = (gap: number): Gap => ({ gap });
export const letters = (s: string): KeyDef[] => [...s].map((c) => K(`Key${c}`, c));
export const digits = (s: string): KeyDef[] => [...s].map((c) => K(`Digit${c}`, c));
export const fkeys = (from: number, to: number): KeyDef[] =>
  Array.from({ length: to - from + 1 }, (_, n) => K(`F${from + n}`, `F${from + n}`));