import { layoutBoard } from '../board';
import { NUT75 } from '../boards/weikav-nut75';
import { PASS } from '../keycodes';
import type { Effect, Light } from '../lighting';
import type { Driver } from './driver';

// The NUT75's settings protocol, checked on a real board with firmware 1.40 over the 2.4 GHz dongle.
// A frame is 64 bytes: AA, command, size, address (low, high), 0, last, 0, then up to 56 bytes of data.
// The reply starts with 55 and repeats the command, size and address.
const CMD = {
  getInfo: 0x10,
  getBase: 0x12,
  getEffect: 0x13,
  getColours: 0x14,
  getFn: 0x16,
  setBase: 0x22,
  setEffect: 0x23,
  setColours: 0x24,
  setFn: 0x26,
};
const FRAME = 64;
const HEAD = 8;
const REPLY_MS = 600;
const TRIES = 4;

// Keymaps and colours are tables of 128 slots, 4 bytes each. The firmware keeps a check mark in the last slot.
const SLOTS = 128;
const TABLE = SLOTS * 4;

const DONGLE = { vendorId: 0x0c45, productId: 0xfef9, usagePage: 0xff60 };
const CABLE = { vendorId: 0x0c45, productId: 0x880c, usagePage: 0xff68 };

const run = (first: number, codes: string): [string, number][] => codes.split(' ').map((c, i) => [c, first + i]);

const SLOT_OF = new Map([
  ...run(0, 'ESC F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12'),
  ...run(16, 'GRV 1 2 3 4 5 6 7 8 9 0 MINS EQL'),
  ...run(32, 'TAB Q W E R T Y U I O P LBRC RBRC'),
  ...run(48, 'CAPS A S D F G H J K L SCLN QUOT BSLS'),
  ...run(64, 'LSFT Z X C V B N M COMM DOT SLSH RSFT ENT'),
  ...run(80, 'LCTL LGUI LALT SPC'),
  ...run(85, 'FN'),
  ...run(87, 'RCTL LEFT DOWN UP RGHT BSPC'),
  ...run(104, 'HOME PGUP DEL END PGDN'),
]);

const byte = (n: number): string => n.toString(16).toUpperCase().padStart(2, '0');

const HEX_OF = new Map<string, string>([
  ...[
    ...run(0x00, 'NO'),
    ...run(0x04, 'A B C D E F G H I J K L M N O P Q R S T U V W X Y Z'),
    ...run(0x1e, '1 2 3 4 5 6 7 8 9 0 ENT ESC BSPC TAB SPC MINS EQL LBRC RBRC BSLS'),
    ...run(0x33, 'SCLN QUOT GRV COMM DOT SLSH CAPS F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 PSCR'),
    ...run(0x49, 'INS HOME PGUP DEL END PGDN RGHT LEFT DOWN UP'),
    ...run(0xaf, 'FN'),
    ...run(0xe0, 'LCTL LSFT LALT LGUI RCTL RSFT RALT RGUI'),
  ].map(([code, usage]): [string, string] => [code, `0200${byte(usage)}00`]),
  ...[
    ...run(0x6f, 'BRIU BRID'),
    ...run(0xb5, 'MNXT MPRV MSTP'),
    ...run(0xcd, 'MPLY'),
    ...run(0xe2, 'MUTE'),
    ...run(0xe9, 'VOLU VOLD'),
    ...run(0x183, 'MSEL'),
    ...run(0x18a, 'MAIL'),
    ...run(0x194, 'MYCM'),
    ...run(0x223, 'WHOM'),
  ].map(([code, usage]): [string, string] => [code, `03${byte(usage & 255)}${byte(usage >> 8)}00`]),
  ...[
    ...run(0x01, 'RESET BT1 BT2 BT3 RF24'),
    ...run(0x07, 'BATT'),
    ...run(0x0b, 'RGB_MOD'),
    ...run(0x0d, 'RGB_VAI RGB_VAD RGB_SPI RGB_SPD LOWPWR'),
    ...run(0x16, 'WINLOCK SIDE_MOD'),
    ...run(0x1b, 'KNOB_MOD'),
    ...run(0x1d, 'KNOB_HUE'),
    ...run(0x52, 'WIRED'),
    ...run(0x6d, 'WINMAC'),
    ...run(0xe3, 'LATENCY'),
    ...run(0xe7, 'CHGLED'),
  ].map(([code, id]): [string, string] => [code, `0D0000${byte(id)}`]),
]);
const CODE_OF = new Map([...HEX_OF].map(([code, hex]) => [hex, code]));

function encode(code: string): string {
  const hex = HEX_OF.get(code) ?? /^X([0-9A-F]{8})$/.exec(code)?.[1];
  if (!hex) throw new Error(`The NUT75 can't do "${code}". Nothing was written.`);
  return hex;
}

const decode = (hex: string): string => CODE_OF.get(hex) ?? 'X' + hex;

const slotHex = (table: Uint8Array, slot: number): string =>
  [...table.subarray(slot * 4, slot * 4 + 4)].map(byte).join('');

const MODE_OF: Record<Effect, number> = { off: 0, static: 1, reactive: 2, breathe: 7, wave: 11, perkey: 128 };
// The board takes 128 for per-key colours but reports it as 20.
const PER_KEY_READ = 20;

// Brightness has five visible steps (2 to 6) and speed has six.
const toLevel = (bri: number): number => (bri > 0 ? 1 + Math.ceil(bri / 20) : 0);
const fromLevel = (level: number): number => Math.min(100, Math.max(0, (level - 1) * 20));
const toSpeed = (spd: number): number => Math.round(1 + ((spd - 1) * 5) / 9);
const fromSpeed = (speed: number): number => Math.min(10, Math.max(1, Math.round(1 + ((speed - 1) * 9) / 5)));

const KEYS = layoutBoard(NUT75).keys.map((k) => ({ kc: k.kc, slot: SLOT_OF.get(k.kc)! }));

export class Nut75Driver implements Driver {
  readonly id = 'nut75';
  readonly connected = true;
  readonly device: HIDDevice;
  summary = '';
  connection = '';
  firmware: string | null = null;

  constructor(device: HIDDevice) {
    this.device = device;
  }

  async open(): Promise<void> {
    if (!this.device.opened) await this.device.open();
    const info = await this.#read(CMD.getInfo, 48);
    this.firmware = `${+byte(info[9])}.${byte(info[8])}`;
    this.connection = this.device.productId === CABLE.productId ? 'USB cable' : '2.4 GHz dongle';
    // With the power switch off the battery is cut off: the board runs from the cable and reports 0%, charging.
    const battery = info[17] ? `, battery ${info[17]}%${info[18] ? ', charging' : ''}` : '';
    this.summary = this.connection + battery;
  }

  async readKeymap(): Promise<string[][]> {
    const base = await this.#read(CMD.getBase, TABLE);
    const fn = await this.#read(CMD.getFn, TABLE);
    return [
      KEYS.map(({ slot }) => decode(slotHex(base, slot))),
      KEYS.map(({ kc, slot }) => {
        if (NUT75.fnFixed.includes(kc)) return NUT75.fnDefaults[kc];
        const hex = slotHex(fn, slot);
        return hex === slotHex(base, slot) ? PASS : decode(hex);
      }),
    ];
  }

  async writeKeymap(map: string[][]): Promise<void> {
    // Encode both layers before sending anything, so a key the board can't do never leaves a half-written keymap.
    const base = KEYS.map(({ kc }, i) => encode(map[0][i] === PASS ? kc : map[0][i]));
    const fn = KEYS.map((_, i) => (map[1][i] === PASS ? base[i] : encode(map[1][i])));
    await this.#patch(
      CMD.getBase,
      CMD.setBase,
      KEYS.map(({ slot }, i) => [slot, base[i]]),
    );
    await this.#patch(
      CMD.getFn,
      CMD.setFn,
      KEYS.flatMap(({ kc, slot }, i) => (NUT75.fnFixed.includes(kc) ? [] : [[slot, fn[i]]])),
    );
  }

  async readLight(): Promise<Light | null> {
    const e = await this.#read(CMD.getEffect, 16);
    const mode = e[0] === PER_KEY_READ ? MODE_OF.perkey : e[0];
    const fx = (Object.keys(MODE_OF) as Effect[]).find((name) => MODE_OF[name] === mode);
    if (!fx) return null;
    const colours = await this.#read(CMD.getColours, TABLE);
    const colour = (rgb: string) => `#${rgb.toLowerCase()}`;
    return {
      fx,
      color: colour([...e.subarray(1, 4)].map(byte).join('')),
      bri: fromLevel(e[9]),
      spd: fromSpeed(e[10]),
      keys: KEYS.map(({ slot }) => {
        const rgb = slotHex(colours, slot).slice(2);
        return rgb === '000000' ? null : colour(rgb);
      }),
    };
  }

  async writeLight(light: Light): Promise<void> {
    if (light.fx === 'perkey') {
      const rgb = new Map(KEYS.map(({ slot }, i) => [slot, light.keys[i]?.slice(1).toUpperCase()]));
      await this.#patch(
        CMD.getColours,
        CMD.setColours,
        Array.from({ length: SLOTS }, (_, slot) => [slot, byte(slot) + (rgb.get(slot) ?? '000000')]),
      );
    }
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(light.color.slice(at, at + 2), 16));
    const rainbow = light.fx === 'wave' ? 1 : 0;
    await this.#write(
      CMD.setEffect,
      // prettier-ignore
      new Uint8Array([
        MODE_OF[light.fx], r, g, b, 255, 0, 0, 0,
        rainbow, toLevel(light.bri), toSpeed(light.spd), 0, 0, 0, 0xaa, 0x55,
      ]),
    );
  }

  // Changes only the given slots, so the wheel, macros and anything else set elsewhere stay as they are.
  async #patch(get: number, set: number, changes: (string | number)[][]): Promise<void> {
    const now = await this.#read(get, TABLE);
    const next = now.slice();
    for (const [slot, hex] of changes as [number, string][]) {
      next.set(
        [0, 2, 4, 6].map((at) => parseInt(hex.slice(at, at + 2), 16)),
        slot * 4,
      );
    }
    const same = (a: Uint8Array, b: Uint8Array) => a.every((v, i) => v === b[i] || i >= TABLE - 4);
    if (same(now, next)) return;
    await this.#write(set, next);
    if (!same(await this.#read(get, TABLE), next)) {
      throw new Error("The keyboard didn't keep every change. Write to it again.");
    }
  }

  async #read(cmd: number, size: number): Promise<Uint8Array> {
    const out = new Uint8Array(size);
    for (let at = 0; at < size; at += FRAME - HEAD) {
      const n = Math.min(FRAME - HEAD, size - at);
      out.set((await this.#ask(cmd, n, at, at + n === size)).subarray(HEAD, HEAD + n), at);
    }
    return out;
  }

  async #write(cmd: number, data: Uint8Array): Promise<void> {
    for (let at = 0; at < data.length; at += FRAME - HEAD) {
      const part = data.subarray(at, at + FRAME - HEAD);
      await this.#ask(cmd, part.length, at, at + part.length === data.length, part);
    }
  }

  async #ask(cmd: number, size: number, at: number, last: boolean, data?: Uint8Array): Promise<Uint8Array> {
    const frame = new Uint8Array(FRAME);
    frame.set([0xaa, cmd, size, at & 255, at >> 8, 0, last ? 1 : 0]);
    if (data) frame.set(data, HEAD);
    for (let i = 0; i < TRIES; i++) {
      const reply = this.#reply(cmd, at);
      await this.device.sendReport(0, frame);
      const got = await reply;
      if (got) return got;
    }
    throw new Error("The keyboard didn't answer. Press a key on it to wake it, then try again.");
  }

  #reply(cmd: number, at: number): Promise<Uint8Array | null> {
    return new Promise((resolve) => {
      const done = (reply: Uint8Array | null) => {
        clearTimeout(timer);
        this.device.removeEventListener('inputreport', listen);
        resolve(reply);
      };
      const listen = ({ data }: HIDInputReportEvent) => {
        const r = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
        if (r[0] === 0x55 && r[1] === cmd && (r[3] | (r[4] << 8)) === at) done(r);
      };
      const timer = setTimeout(done, REPLY_MS, null);
      this.device.addEventListener('inputreport', listen);
    });
  }
}

// ask: show the browser's device chooser. Without it, only a board that was allowed before is opened.
export async function openNut75(ask: boolean): Promise<Nut75Driver | null> {
  const hid = globalThis.navigator?.hid;
  if (!hid) {
    if (!ask) return null;
    throw new Error("This browser can't reach USB devices. Use Chrome, Edge or the desktop app.");
  }
  const filters = [CABLE, DONGLE];
  const found = ask ? await hid.requestDevice({ filters }) : await hid.getDevices();
  // Other Weikav boards share these IDs but number their keys differently, so the name has to match too.
  const boards = filters.flatMap((f) =>
    found.filter((d) => d.productId === f.productId && d.collections.some((c) => c.usagePage === f.usagePage)),
  );
  const nut75s = boards.filter((d) => d.productName.includes('NUT75'));
  if (ask && boards.length && !nut75s.length) throw new Error(`${boards[0].productName} isn't a NUT75.`);

  let problem: unknown;
  for (const device of nut75s) {
    const driver = new Nut75Driver(device);
    try {
      await driver.open();
      return driver;
    } catch (err) {
      problem = err;
    }
  }
  if (problem) throw problem;
  return null;
}