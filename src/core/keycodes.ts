export interface Keycode {
  label: string;
  name: string;
}

export interface KeycodeGroup {
  name: string;
  ids: string[];
}

type Entry = [id: string, label: string, name?: string];

export const KC: Record<string, Keycode> = {};
export const GROUPS: KeycodeGroup[] = [];

function group(name: string, list: Entry[]): void {
  GROUPS.push({
    name,
    ids: list.map(([id, label, full]) => {
      KC[id] = { label, name: full ?? label };
      return id;
    }),
  });
}

group('Letters, numbers', [
  ...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890'].map((c): Entry => [c, c]),
  ['GRV', '`', 'Backtick'],
  ['MINS', '-', 'Minus'],
  ['EQL', '=', 'Equals'],
  ['LBRC', '[', 'Left bracket'],
  ['RBRC', ']', 'Right bracket'],
  ['BSLS', '\\', 'Backslash'],
  ['SCLN', ';', 'Semicolon'],
  ['QUOT', "'", 'Quote'],
  ['COMM', ',', 'Comma'],
  ['DOT', '.', 'Period'],
  ['SLSH', '/', 'Slash'],
]);

group('Editing, navigation', [
  ['ESC', 'Esc', 'Escape'],
  ['TAB', 'Tab'],
  ['CAPS', 'Caps', 'Caps Lock'],
  ['BSPC', 'Bksp', 'Backspace'],
  ['ENT', 'Enter'],
  ['SPC', 'Space'],
  ['DEL', 'Del', 'Delete'],
  ['INS', 'Ins', 'Insert'],
  ['PSCR', 'PrtSc', 'Print Screen'],
  ['HOME', 'Home'],
  ['END', 'End'],
  ['PGUP', 'PgUp', 'Page Up'],
  ['PGDN', 'PgDn', 'Page Down'],
  ['UP', '↑', 'Arrow up'],
  ['DOWN', '↓', 'Arrow down'],
  ['LEFT', '←', 'Arrow left'],
  ['RGHT', '→', 'Arrow right'],
]);

group(
  'Function',
  Array.from({ length: 12 }, (_, i): Entry => [`F${i + 1}`, `F${i + 1}`]),
);

group('Modifiers', [
  ['LSFT', 'Shift', 'Left Shift'],
  ['RSFT', 'Shift', 'Right Shift'],
  ['LCTL', 'Ctrl', 'Left Ctrl'],
  ['RCTL', 'Ctrl', 'Right Ctrl'],
  ['LALT', 'Alt', 'Left Alt'],
  ['RALT', 'Alt', 'Right Alt'],
  ['LGUI', 'Super', 'Left Super (Win / Cmd)'],
  ['RGUI', 'Super', 'Right Super (Win / Cmd)'],
]);

group('Media', [
  ['MUTE', 'Mute'],
  ['VOLD', 'Vol−', 'Volume down'],
  ['VOLU', 'Vol+', 'Volume up'],
  ['MPRV', 'Prev', 'Previous track'],
  ['MPLY', 'Play', 'Play / pause'],
  ['MNXT', 'Next', 'Next track'],
  ['BRID', 'Scr−', 'Screen brightness down'],
  ['BRIU', 'Scr+', 'Screen brightness up'],
  ['MSTP', 'Stop', 'Stop playback'],
  ['MSEL', 'Player', 'Open media player'],
  ['MYCM', 'PC', 'Open My Computer'],
  ['WHOM', 'Web', 'Open browser home page'],
  ['MAIL', 'Mail', 'Open mail'],
]);

group('Lighting', [
  ['RGB_MOD', 'Effect', 'Next effect'],
  ['RGB_VAI', 'Led+', 'Lights brighter'],
  ['RGB_VAD', 'Led−', 'Lights dimmer'],
  ['RGB_SPI', 'Spd+', 'Effect faster'],
  ['RGB_SPD', 'Spd−', 'Effect slower'],
  ['SIDE_MOD', 'Side', 'Next side light effect'],
  ['KNOB_MOD', 'Knob', 'Wheel light mode'],
  ['KNOB_HUE', 'KnobC', 'Wheel light colour'],
  ['CHGLED', 'ChgL', 'Charging light on / off'],
]);

group('Keyboard', [
  ['BT1', 'BT1', 'Bluetooth 1 (hold 3 s to pair)'],
  ['BT2', 'BT2', 'Bluetooth 2 (hold 3 s to pair)'],
  ['BT3', 'BT3', 'Bluetooth 3 (hold 3 s to pair)'],
  ['RF24', '2.4G', '2.4 GHz dongle (hold 3 s to pair)'],
  ['WIRED', 'USB', 'USB cable mode'],
  ['BATT', 'Batt', 'Show battery level'],
  ['LOWPWR', 'Eco', 'Low power mode'],
  ['LATENCY', 'Fast', 'Low latency mode (hold 3 s)'],
  ['WINLOCK', 'WLock', 'Lock the Windows key'],
  ['WINMAC', 'OS', 'Windows / Mac mode (hold 3 s)'],
  ['RESET', 'Reset', 'Factory reset (hold 3 s)'],
]);

group('Layers, special', [
  ['FN', 'Fn', 'Hold for Fn layer'],
  ['TRNS', '▽', 'Pass through to Base'],
  ['NO', '✕', 'Disabled'],
]);

export const PASS = 'TRNS';

// Something the keyboard has on a key that the app has no name for, kept as its raw bytes: X0D00000C.
const RAW = /^X[0-9A-F]{8}$/;

export function label(code: string): string {
  return KC[code]?.label ?? (RAW.test(code) ? '•' : '?');
}

export function fullName(code: string): string {
  return KC[code]?.name ?? (RAW.test(code) ? `Built-in function ${code.slice(1)}` : code);
}

export function groupOf(code: string): number {
  return GROUPS.findIndex((g) => g.ids.includes(code));
}