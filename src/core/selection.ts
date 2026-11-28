export type GroupId = string;

export interface Selection {
  pick: Set<number>;
  act: Set<GroupId>;
  keysOf(g: GroupId): number[];
}

export const setGroup = (n: number): GroupId => `s${n}`;
export const colourGroup = (colour: string): GroupId => `c${colour}`;

export function allPicked(pick: Set<number>, ids: number[]): boolean {
  return ids.length > 0 && ids.every((i) => pick.has(i));
}

export function prune(s: Selection): void {
  for (const g of [...s.act]) if (!allPicked(s.pick, s.keysOf(g))) s.act.delete(g);
}

export function toggleGroup(s: Selection, g: GroupId): boolean {
  if (s.act.has(g)) {
    s.act.delete(g);
    const held = new Set<number>();
    for (const other of s.act) for (const i of s.keysOf(other)) held.add(i);
    for (const i of s.keysOf(g)) if (!held.has(i)) s.pick.delete(i);
    return false;
  }
  for (const i of s.keysOf(g)) s.pick.add(i);
  s.act.add(g);
  return true;
}