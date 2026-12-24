import { SvelteSet } from 'svelte/reactivity';
import { defaultMaps, layoutBoard } from '../core/board';
import { NUT75 } from '../core/boards/weikav-nut75';
import { EMPTY_NAME, copyMap, exportJson, nameProblem, nextName, same, type Config, type Store } from '../core/config';
import { DemoDriver } from '../core/drivers/demo';
import type { Driver } from '../core/drivers/driver';
import { Nut75Driver, openNut75 } from '../core/drivers/nut75';
import { fullName, groupOf } from '../core/keycodes';
import { QUICK_SETS, copyLight, freshLight, type Effect, type Light } from '../core/lighting';
import { prune, toggleGroup, type GroupId } from '../core/selection';
import { browserStorage, loadStore, saveStore } from '../core/storage';

export type View = 'keymap' | 'lighting' | 'device';
export const VIEWS: View[] = ['keymap', 'lighting', 'device'];

const UNDO_STEPS = 40;
const TEST_HINT = 'Press any key on your keyboard to test it.';

class App {
  readonly board = NUT75;
  readonly layout = layoutBoard(this.board);
  readonly keys = this.layout.keys;
  readonly defaults = defaultMaps(this.board, this.keys);
  readonly empty: Config = {
    name: EMPTY_NAME,
    map: copyMap(this.defaults),
    light: freshLight(this.keys.length),
  };
  readonly #demo = new DemoDriver(this.defaults, this.empty.light);
  driver = $state.raw<Driver>(this.#demo);
  busy = $state(false);
  readonly quickSets = QUICK_SETS.map((set) => this.keys.filter((k) => set.has(k)).map((k) => k.i));
  readonly #storage = browserStorage();
  readonly #byDom = new Map(this.keys.flatMap((k) => (k.dom ? [[k.dom, k.i] as const] : [])));

  store = $state<Store>(loadStore(this.#storage, this.board.id, this.defaults));
  map = $state<string[][]>([]);
  light = $state<Light>(freshLight(0));

  view = $state<View>('keymap');
  layer = $state(0);
  sel = $state<number | null>(null);
  group = $state(0);

  readonly pick = new SvelteSet<number>();
  readonly act = new SvelteSet<GroupId>();
  fresh = $state(false);
  last = $state<string | null | undefined>(undefined);
  #history = $state.raw<(string | null)[][]>([]);
  notice = $state('');

  naming = $state<null | 'new' | 'rename'>(null);
  nameDraft = $state('');
  flash = $state('');

  readonly hits = new SvelteSet<number>();
  lastKey = $state(TEST_HINT);

  constructor() {
    this.#loadDraft();
    this.readHash();
    const hid = globalThis.navigator?.hid;
    hid?.addEventListener('connect', () => this.connect(false));
    hid?.addEventListener('disconnect', ({ device }) => {
      if (!(this.driver instanceof Nut75Driver) || this.driver.device !== device) return;
      this.driver = this.#demo;
      this.flash = 'Keyboard disconnected.';
    });
    this.connect(false);
  }

  async #withBoard(work: () => Promise<string>): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      this.flash = await work();
    } catch (err) {
      this.flash = err instanceof Error ? err.message : String(err);
    } finally {
      this.busy = false;
    }
  }

  connect(ask: boolean): Promise<void> {
    return this.#withBoard(async () => {
      if (this.driver.connected) return this.flash;
      const driver = await openNut75(ask);
      if (!driver) return ask ? 'No keyboard chosen.' : this.flash;
      this.driver = driver;
      return 'NUT75 connected.';
    });
  }

  readBoard(): Promise<void> {
    return this.#withBoard(async () => {
      const map = await this.driver.readKeymap();
      const light = await this.driver.readLight();
      this.discard();
      this.map = map;
      if (!light)
        return "Keymap read. The keyboard runs a light effect NUTCTRL doesn't have, so lighting is unchanged.";
      this.light = light;
      return 'Read from the keyboard.';
    });
  }

  writeBoard(): Promise<void> {
    return this.#withBoard(async () => {
      await this.driver.writeKeymap(this.map);
      await this.driver.writeLight(this.light);
      return 'Written to the keyboard.';
    });
  }

  get onEmpty(): boolean {
    return this.store.current < 0;
  }

  get current(): Config {
    return this.onEmpty ? this.empty : this.store.configs[this.store.current];
  }

  readonly dirty = $derived(!same(this.map, this.light, this.current.map, this.current.light));

  get canUndo(): boolean {
    return this.#history.length > 0;
  }

  #loadDraft(): void {
    const c = this.current;
    this.map = copyMap(c.map);
    this.light = copyLight(c.light);
    this.pick.clear();
    this.act.clear();
    this.fresh = false;
    this.#history = [];
  }

  #persist(): void {
    saveStore(this.#storage, this.board.id, this.store);
  }

  save(): void {
    this.flash = '';
    if (this.onEmpty) {
      this.openNaming('new');
      return;
    }
    const c = this.current;
    c.map = copyMap(this.map);
    c.light = copyLight(this.light);
    this.#persist();
  }

  discard(): void {
    this.flash = '';
    this.naming = null;
    this.#loadDraft();
  }

  switchConfig(index: number): void {
    this.flash = '';
    this.store.current = index;
    this.naming = null;
    this.#persist();
    this.#loadDraft();
  }

  deleteConfig(): void {
    this.flash = '';
    if (this.onEmpty) return;
    this.store.configs.splice(this.store.current, 1);
    this.store.current = -1;
    this.#persist();
    this.#loadDraft();
  }

  openNaming(mode: 'new' | 'rename'): void {
    if (mode === 'rename' && this.onEmpty) return;
    this.flash = '';
    this.naming = mode;
    this.nameDraft = mode === 'rename' ? this.current.name : '';
  }

  closeNaming(): void {
    this.flash = '';
    this.naming = null;
  }

  submitName(): void {
    let name = this.nameDraft.trim();
    let problem: string;
    if (this.naming === 'rename') {
      problem = name ? nameProblem(name, this.store.configs, this.store.current) : 'Enter a name first.';
      if (!problem) this.current.name = name;
    } else {
      if (!name) name = nextName(this.store.configs);
      problem = nameProblem(name, this.store.configs, -1);
      if (!problem) {
        this.store.configs.push({ name, map: copyMap(this.map), light: copyLight(this.light) });
        this.store.current = this.store.configs.length - 1;
      }
    }
    if (problem) {
      this.flash = problem;
      return;
    }
    this.flash = '';
    this.naming = null;
    this.#persist();
  }

  exportJson(): string {
    return exportJson(this.board, this.current.name, this.map, this.light);
  }

  show(view: View): void {
    this.flash = '';
    this.view = view;
  }

  readHash(): void {
    const h = globalThis.location?.hash.slice(1) ?? '';
    if ((VIEWS as string[]).includes(h)) this.show(h as View);
  }

  selectKey(i: number): void {
    this.flash = '';
    this.sel = this.sel === i ? null : i;
    this.#openGroupOfSelected();
  }

  setLayer(layer: number): void {
    this.flash = '';
    this.layer = layer;
    this.#openGroupOfSelected();
  }

  setGroup(group: number): void {
    this.flash = '';
    this.group = group;
  }

  isFixed(i: number | null): boolean {
    return i != null && this.layer === 1 && this.board.fnFixed.includes(this.keys[i].kc);
  }

  assign(code: string): void {
    if (this.sel == null || this.isFixed(this.sel)) return;
    this.flash = '';
    this.map[this.layer][this.sel] = code;
  }

  resetKey(): void {
    if (this.sel == null) return;
    this.flash = '';
    this.map[this.layer][this.sel] = this.defaults[this.layer][this.sel];
    this.#openGroupOfSelected();
  }

  #openGroupOfSelected(): void {
    if (this.sel == null) return;
    const g = groupOf(this.map[this.layer][this.sel]);
    if (g >= 0) this.group = g;
  }

  setEffect(fx: Effect): void {
    this.flash = '';
    this.notice = '';
    this.light.fx = fx;
    this.clearSelection();
  }

  setColor(color: string): void {
    this.flash = '';
    this.light.color = color;
  }

  setBrightness(bri: number): void {
    this.flash = '';
    this.light.bri = bri;
  }

  setSpeed(spd: number): void {
    this.flash = '';
    this.light.spd = spd;
  }

  isLit(i: number): boolean {
    const lt = this.light;
    if (lt.bri <= 0 || lt.fx === 'off') return false;
    if (lt.fx === 'perkey') return !!lt.keys[i];
    if (lt.fx === 'reactive') return this.hits.has(i);
    return true;
  }

  get perKey(): boolean {
    return this.view === 'lighting' && this.light.fx === 'perkey';
  }

  ensurePerKey(): boolean {
    if (this.view !== 'lighting') return false;
    const lt = this.light;
    if (lt.fx === 'perkey') return true;
    const oneColour = lt.fx === 'static' || lt.fx === 'breathe' || lt.fx === 'reactive';
    if (oneColour && lt.keys.every((c) => !c)) lt.keys = lt.keys.map(() => lt.color);
    lt.fx = 'perkey';
    this.notice = 'Effect switched to Per key so you can colour single keys. Change Effect to go back.';
    return true;
  }

  groupKeys(g: GroupId): number[] {
    if (g[0] === 's') return this.quickSets[+g.slice(1)];
    const colour = g.slice(1);
    return this.light.keys.flatMap((c, i) => (c === colour ? [i] : []));
  }

  get #selection() {
    return { pick: this.pick, act: this.act, keysOf: (g: GroupId) => this.groupKeys(g) };
  }

  startFresh(): void {
    if (!this.fresh) return;
    this.pick.clear();
    this.act.clear();
    this.fresh = false;
  }

  togglePick(i: number, on: boolean): void {
    this.flash = '';
    if (on) this.pick.add(i);
    else this.pick.delete(i);
  }

  settle(): void {
    if (!this.pick.size) this.fresh = false;
    prune(this.#selection);
  }

  toggleGroup(g: GroupId): void {
    this.flash = '';
    if (!this.act.has(g)) this.startFresh();
    toggleGroup(this.#selection, g);
    this.settle();
  }

  clearSelection(): void {
    this.flash = '';
    this.pick.clear();
    this.act.clear();
    this.fresh = false;
  }

  applyColor(c: string | null, sameStep = false): boolean {
    if (!this.pick.size) return false;
    this.flash = '';
    const keys = this.light.keys;
    const changes = [...this.pick].some((i) => keys[i] !== c);
    const push = changes && !sameStep;
    if (push) this.#history = [...this.#history, keys.slice()].slice(-UNDO_STEPS);
    for (const i of this.pick) keys[i] = c;
    this.fresh = true;
    this.last = c;
    this.settle();
    return push;
  }

  undoColor(): void {
    const previous = this.#history.at(-1);
    if (!previous) return;
    this.flash = '';
    this.#history = this.#history.slice(0, -1);
    this.light.keys = previous;
    this.fresh = false;
    this.settle();
  }

  press(code: string): void {
    const i = this.#byDom.get(code);
    this.lastKey =
      'Last key: ' +
      (i == null ? `${code.replace(/^(Key|Digit)/, '')} (not on this board)` : fullName(this.keys[i].kc));
    if (i != null) this.hits.add(i);
  }

  release(code: string): void {
    const i = this.#byDom.get(code);
    if (i != null) this.hits.delete(i);
  }

  releaseAll(): void {
    this.hits.clear();
  }
}

export const app = new App();