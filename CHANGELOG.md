# Changelog

All notable changes to NUTCTRL are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and version numbers follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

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