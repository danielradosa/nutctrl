import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultMaps, layoutBoard } from '../board';
import { NUT75 } from '../boards/weikav-nut75';
import { GROUPS } from '../keycodes';
import { freshLight, type Light } from '../lighting';
import { Nut75Driver, openNut75 } from './nut75';
import { FACTORY_BASE, FACTORY_FN } from './nut75.factory';

const { keys } = layoutBoard(NUT75);
const at = (kc: string) => keys.findIndex((k) => k.kc === kc);
const bytes = (hex: string) => Uint8Array.from(hex.match(/../g)!, (b) => parseInt(b, 16));
const hex = (table: Uint8Array, slot: number) =>
  [...table.subarray(slot * 4, slot * 4 + 4)].map((b) => b.toString(16).padStart(2, '0')).join('');

// Answers like the real board: commands 0x2_ write the table that 0x1_ reads.
class FakeBoard extends EventTarget {
  opened = false;
  vendorId = 0x0c45;
  productId = 0xfef9;
  productName = 'NUT75 2.4G';
  collections = [{ usagePage: 0xff60, usage: 0x61 }];
  writes: number[] = [];
  drop = 0;
  forget = false;
  tables: Record<number, Uint8Array> = {
    0x10: bytes('4000000C450C0C884001000011001C00026001'.padEnd(96, '0')),
    0x12: bytes(FACTORY_BASE),
    0x13: bytes('0BFFFFFF000000000106030000000000'),
    0x14: new Uint8Array(512),
    0x16: bytes(FACTORY_FN),
  };

  async open() {
    this.opened = true;
  }

  async sendReport(_id: number, frame: Uint8Array) {
    if (this.drop-- > 0) return;
    const [, cmd, size, lo, hi] = frame;
    const start = lo | (hi << 8);
    const reply = frame.slice();
    reply[0] = 0x55;
    if (cmd >= 0x20) {
      this.writes.push(cmd);
      if (!this.forget) this.tables[cmd - 0x10].set(frame.subarray(8, 8 + size), start);
      if (cmd === 0x23 && frame[8] === 128) this.tables[0x13][0] = 20;
    } else {
      reply.set(this.tables[cmd].subarray(start, start + size), 8);
    }
    const event = Object.assign(new Event('inputreport'), { data: new DataView(reply.buffer) });
    queueMicrotask(() => this.dispatchEvent(event));
  }
}

function setup() {
  const board = new FakeBoard();
  return { board, driver: new Nut75Driver(board as unknown as HIDDevice) };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('reading a factory NUT75', () => {
  it('reports the firmware, connection and battery', async () => {
    const { driver } = setup();
    await driver.open();
    expect(driver.firmware).toBe('1.40');
    expect(driver.summary).toBe('2.4 GHz dongle, battery 96%, charging');
  });

  it('leaves the battery out when the power switch is off', async () => {
    const { board, driver } = setup();
    board.productId = 0x880c;
    board.tables[0x10][17] = 0;
    await driver.open();
    expect(driver.summary).toBe('USB cable');
  });

  it("matches the app's default keymap on both layers", async () => {
    expect(await setup().driver.readKeymap()).toEqual(defaultMaps(NUT75, keys));
  });

  it('reads the factory lights as a full-brightness wave', async () => {
    expect(await setup().driver.readLight()).toMatchObject({ fx: 'wave', bri: 100, keys: keys.map(() => null) });
  });

  it("says so when the board runs an effect the app doesn't have", async () => {
    const { board, driver } = setup();
    board.tables[0x13][0] = 5;
    expect(await driver.readLight()).toBeNull();
  });
});

describe('writing the keymap', () => {
  it('writes nothing when nothing changed', async () => {
    const { board, driver } = setup();
    await driver.writeKeymap(defaultMaps(NUT75, keys));
    expect(board.writes).toEqual([]);
  });

  it('changes only the slots of the remapped keys', async () => {
    const { board, driver } = setup();
    const map = defaultMaps(NUT75, keys);
    map[0][at('CAPS')] = 'LCTL';
    map[1][at('A')] = 'MUTE';
    await driver.writeKeymap(map);

    const base = bytes(FACTORY_BASE);
    base.set(bytes('0200e000'), 48 * 4);
    const fn = bytes(FACTORY_FN);
    fn.set(bytes('0200e000'), 48 * 4); // passes through to the new Caps
    fn.set(bytes('03e20000'), 49 * 4);
    expect(board.tables[0x12]).toEqual(base);
    expect(board.tables[0x16]).toEqual(fn);
    expect(await driver.readKeymap()).toEqual(map);
  });

  it('can write every keycode the app offers and read it back', async () => {
    const { driver } = setup();
    for (const code of GROUPS.flatMap((g) => g.ids).filter((id) => id !== 'TRNS' && id !== 'A')) {
      const map = defaultMaps(NUT75, keys);
      map[1][at('A')] = code;
      await driver.writeKeymap(map);
      expect((await driver.readKeymap())[1][at('A')]).toBe(code);
    }
  });

  it('writes nothing at all when one key is impossible', async () => {
    const { board, driver } = setup();
    const map = defaultMaps(NUT75, keys);
    map[0][at('A')] = 'B';
    map[1][at('B')] = 'NOPE';
    await expect(driver.writeKeymap(map)).rejects.toThrow('Nothing was written');
    expect(board.writes).toEqual([]);
  });

  it('notices when the board did not keep a change', async () => {
    const { board, driver } = setup();
    board.forget = true;
    const map = defaultMaps(NUT75, keys);
    map[0][at('A')] = 'B';
    await expect(driver.writeKeymap(map)).rejects.toThrow("didn't keep every change");
  });
});

describe('writing lights', () => {
  it('reads back what it wrote, for every effect and level', async () => {
    const { driver } = setup();
    for (const fx of ['off', 'static', 'perkey', 'breathe', 'wave', 'reactive'] as const) {
      for (const bri of [20, 40, 60, 80, 100]) {
        const light: Light = { ...freshLight(keys.length), fx, bri, color: '#0080ff', spd: 6 };
        await driver.writeLight(light);
        expect(await driver.readLight()).toEqual(light);
      }
    }
  });

  it("puts each key's colour on its own light", async () => {
    const { board, driver } = setup();
    const light: Light = { ...freshLight(keys.length), fx: 'perkey' };
    light.keys[at('ESC')] = '#ff0000';
    light.keys[at('RGHT')] = '#22c55e';
    await driver.writeLight(light);
    expect(hex(board.tables[0x14], 0)).toBe('00ff0000');
    expect(hex(board.tables[0x14], 91)).toBe('5b22c55e');
    expect((await driver.readLight())?.keys).toEqual(light.keys);
  });
});

describe('a wireless link that drops packets', () => {
  it('sends again', async () => {
    vi.useFakeTimers();
    const { board, driver } = setup();
    board.drop = 2;
    const open = driver.open();
    await vi.advanceTimersByTimeAsync(3000);
    await open;
    expect(driver.firmware).toBe('1.40');
  });

  it('gives up with advice when the keyboard sleeps', async () => {
    vi.useFakeTimers();
    const { board, driver } = setup();
    board.drop = Infinity;
    const open = expect(driver.open()).rejects.toThrow('Press a key on it to wake it');
    await vi.advanceTimersByTimeAsync(3000);
    await open;
  });
});

describe('finding the keyboard', () => {
  const plugIn = (...boards: FakeBoard[]) =>
    vi.stubGlobal('navigator', { hid: { getDevices: async () => boards, requestDevice: async () => boards } });

  it('opens a NUT75 that was allowed before', async () => {
    plugIn(new FakeBoard());
    expect((await openNut75(false))?.connected).toBe(true);
  });

  it('refuses another Weikav board with the same USB ID', async () => {
    plugIn(Object.assign(new FakeBoard(), { productName: 'NUT87 2.4G' }));
    await expect(openNut75(true)).rejects.toThrow("NUT87 2.4G isn't a NUT75");
    expect(await openNut75(false)).toBeNull();
  });

  it('stays quiet without USB access unless asked to connect', async () => {
    vi.stubGlobal('navigator', {});
    expect(await openNut75(false)).toBeNull();
    await expect(openNut75(true)).rejects.toThrow('Use Chrome, Edge or the desktop app');
  });
});