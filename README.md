# NUTCTRL

Keyboard configuration app, starting with the Weikav NUT75.

It runs in the browser or as a desktop app. You can remap keys on two layers, set lighting effects and per-key colours,
keep named configs, and write them to the keyboard. Without a keyboard it works as a demo board.

## Connecting a NUT75

Plug in the 2.4 GHz dongle or the USB cable (Bluetooth can't change settings), then press Connect keyboard. Browsers need
to be Chrome or Edge. Nothing on the keyboard changes until you press Write to board. If it doesn't answer, press a key
to wake it and try again.

## Download

Desktop builds for macOS (Apple Silicon and Intel) and Windows are on the
[Releases](https://github.com/danielradosa/nutctrl/releases) page. They are not signed by Apple or Microsoft yet, so
the first launch needs one extra step:

- macOS: open the disk image and drag NUTCTRL into Applications. When macOS refuses to open it, go to System Settings >
  Privacy & Security and choose Open Anyway.
- Windows: run the installer. If SmartScreen stops it, choose More info, then Run anyway.

Changes in each version are listed in [CHANGELOG.md](CHANGELOG.md).