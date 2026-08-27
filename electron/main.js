/**
 * Electron main process.
 * Boots the Express server internally, then opens a desktop window
 * pointing at it — so the app runs standalone, no browser needed.
 */
const { app, BrowserWindow, dialog, shell } = require('electron');
const path = require('path');
const net = require('net');
const fs = require('fs');

let mainWindow;

// Config file lives in the app's writable userData folder (NOT inside the
// read-only app.asar archive), so it survives reinstalls/updates and the
// person running the installed app can actually find and edit it.
const envPath = path.join(app.getPath('userData'), '.env');

// First run: no .env yet, so create one from the bundled template and stop
// here — the person needs to fill in their real MySQL password before the
// app can do anything useful. Much friendlier than crashing with a cryptic
// "connection failed" or "secretOrPrivateKey must have a value" error.
function ensureEnvFile() {
  if (fs.existsSync(envPath)) return true;

  const templatePath = path.join(__dirname, '..', 'server', '.env.example');
  fs.mkdirSync(path.dirname(envPath), { recursive: true });
  fs.copyFileSync(templatePath, envPath);

  dialog.showMessageBoxSync({
    type: 'info',
    title: 'First-Time Setup Required',
    message: 'A configuration file has been created for you.',
    detail:
      `Before the app can start, open this file and fill in your MySQL password and a random JWT secret:\n\n${envPath}\n\n` +
      `The folder containing it will open now. After editing and saving the file, start this app again.`,
    buttons: ['OK']
  });

  shell.showItemInFolder(envPath);
  return false;
}

// Prevent the app from being launched twice at once. If someone double-clicks
// the icon while it's already running (the most common cause of "port already
// in use" errors), this just brings the existing window to the front instead
// of trying to start a second server on the same port.
const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  // Quick check for whether the port is free before we actually try to bind
  // the real server to it, so a taken port shows a clear message instead of
  // an ugly "Uncaught Exception" crash dialog.
  function isPortFree(port) {
    return new Promise((resolve) => {
      const tester = net.createServer()
        .once('error', () => resolve(false))
        .once('listening', () => tester.close(() => resolve(true)))
        .listen(port, '127.0.0.1');
    });
  }

  async function startServer() {
    if (!ensureEnvFile()) {
      app.quit();
      return false;
    }
    require('dotenv').config({ path: envPath });
    const port = process.env.PORT || 5000;

    const free = await isPortFree(port);
    if (!free) {
      dialog.showErrorBox(
        'Port Already in Use',
        `Port ${port} is already being used by another program — most likely another copy of this app is already ` +
        `running.\n\nCheck for an existing "Malanta Farm Management System" window (it may be minimized), or open ` +
        `Task Manager and end any leftover "node" or "electron" processes, then try again.`
      );
      app.quit();
      return false;
    }

    // Uploaded files (employee photos, receipts) must live in a real writable
    // folder, not inside the read-only app.asar archive the code runs from.
    const uploadDir = path.join(app.getPath('userData'), 'uploads');
    fs.mkdirSync(uploadDir, { recursive: true });
    process.env.UPLOAD_DIR = uploadDir;

    // Requiring this runs app.listen() inside server/app.js as a side effect.
    require('../server/app.js');
    return true;
  }

  function createWindow() {
    const port = process.env.PORT || 5000;
    mainWindow = new BrowserWindow({
      width: 1400,
      height: 900,
      minWidth: 1024,
      minHeight: 700,
      icon: path.join(__dirname, '..', 'client', 'assets', 'images', 'icon.ico'),
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true
      },
      show: false
    });

    mainWindow.loadURL(`http://localhost:${port}`);
    mainWindow.once('ready-to-show', () => mainWindow.show());
    mainWindow.setMenuBarVisibility(false);

    mainWindow.on('closed', () => { mainWindow = null; });
  }

  app.whenReady().then(async () => {
    const started = await startServer();
    if (!started) return;

    // Give the server a moment to finish binding before loading the URL
    setTimeout(createWindow, 800);

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
