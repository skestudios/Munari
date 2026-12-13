// Electron shell for the single-file Munari app (app/munari.html, copied to app/index.html at build time).
// Security: no Node in the page, sandboxed renderer, and every link that leaves the app opens in the
// user's own browser. Remote component code never runs here; the app renders it in sandboxed iframes.
const { app, BrowserWindow, shell } = require('electron');
const path = require('node:path');

const external = url => { if (/^https:\/\//i.test(url)) shell.openExternal(url); };

function createWindow() {
  const win = new BrowserWindow({
    width: 430, height: 860, minWidth: 360, minHeight: 600,
    backgroundColor: '#f4f6f9', title: 'Munari',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { external(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) { e.preventDefault(); external(url); } });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
