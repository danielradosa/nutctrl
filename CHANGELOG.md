# Changelog

All notable changes to NUTCTRL are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and version numbers follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Real NUT75 support over the 2.4 GHz dongle or USB cable: connect, read the keymap and lights from the board, and write
  them to it. Only keys you can edit are changed, and the keymap is read back to check it.
- Keycodes for the NUT75's built-in functions: Bluetooth, 2.4 GHz and USB switching, battery level, side and wheel
  lights, effect speed, Windows lock and more.

### Changed

- The board now matches the real NUT75: 81 keys, no Right Alt, Del at the end of the F row, and Home, End, Page Up and
  Page Down above the wheel. Saved configs are moved over.
- The Fn layer starts from the factory one. Fn with F1 to F12 is fixed by the keyboard and can't be remapped.

### Removed

- The "Lighting on / off" keycode, which the NUT75 doesn't have.

## [0.1.0] - 2026-11-28

The first release.

### Added

- Keymap editor for the Weikav NUT75 with two layers, Base and Fn. Keycodes are grouped, and a key on the Fn layer can
  pass through to whatever the Base layer has.
- Lighting effects: Off, One colour, Per key, Breathing, Wave and Reactive, with brightness and speed. Per-key colours
  come with quick-select sets (all keys, letters, numbers, F row, modifiers, arrows, WASD) and undo.
- Named configs saved on your computer, a built-in Empty config that is never overwritten, renaming, and copying a
  config out as JSON.
- Key tester: keys you press on your real keyboard light up on the board.
- Device page with a USB probe that lists what a connected HID device reports.
- Desktop app for macOS (Apple Silicon and Intel, as a disk image) and Windows (64-bit, with an installer).

### Known limitations

- NUTCTRL runs against a demo board kept in memory. It does not read from or write to a real keyboard yet.
- The desktop builds are not signed by Apple or Microsoft, so both systems warn before the first launch.

[Unreleased]: https://github.com/danielradosa/nutctrl/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/danielradosa/nutctrl/releases/tag/v0.1.0