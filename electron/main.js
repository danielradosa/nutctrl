import { app, BrowserWindow, dialog, session } from 'electron';
import { join } from 'node:path';

const page = join(import.meta.dirname, '..', 'dist', 'index.html');

function deviceLabel(device) {
  const id = `${device.vendorId.toString(16).padStart(4, '0')}:${device.productId.toString(16).padStart(4, '0')}`;
  return device.name ? `${device.name} (${id})` : `USB device ${id}`;
}

async function chooseHidDevice(devices) {
  if (devices.length === 0) return undefined;
  const labels = devices.map(deviceLabel);
  const owner = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0];
  const { response } = await dialog.showMessageBox(owner, {
    type: 'question',
    message: 'Choose a USB device',
    buttons: [...labels, 'Cancel'],
    cancelId: labels.length,
    noLink: true,
  });
  return devices[response]?.deviceId;
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 880,
    minWidth: 760,
    minHeight: 560,
    show: false,
    backgroundColor: '#f3f5f7',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true },
  });
  window.once('ready-to-show', () => window.show());
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event) => event.preventDefault());
  window.loadFile(page);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const window = BrowserWindow.getAllWindows()[0];
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.focus();
  });

  app.whenReady().then(() => {
    // Lets a Weikav board reconnect on its own. Any other device still has to be chosen in the dialog.
    session.defaultSession.setDevicePermissionHandler(
      ({ deviceType, device }) => deviceType === 'hid' && device.vendorId === 0x0c45,
    );
    session.defaultSession.on('select-hid-device', (event, details, callback) => {
      event.preventDefault();
      chooseHidDevice(details.deviceList).then(callback, () => callback());
    });
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}