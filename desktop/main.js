// Voxelify for Windows, Mac and Linux: the live site in its own window, plus what only a program can do —
// a tray mini player, media keys, push to talk while the window is in the background, taskbar buttons,
// start with the computer and opening audio files with a double click.
const { app, BrowserWindow, Tray, Menu, nativeImage, globalShortcut, ipcMain, shell, session, desktopCapturer, screen } = require('electron');
const path = require('path'), fs = require('fs');

const SITE = (!app.isPackaged && process.env.VX_SITE) || 'https://wisper-2010.github.io/Voxelify/'; // VX_SITE: a local copy, for testing only
const SITE_ORIGIN = new URL(SITE).origin;
const AUTH_HOSTS = [/(^|\.)firebaseapp\.com$/, /^accounts\.google\.com$/, /(^|\.)google\.com$/, /^github\.com$/, /(^|\.)discord\.com$/, /(^|\.)yandex\.(ru|com)$/, /(^|\.)workers\.dev$/];
const AUDIO = /\.(mp3|ogg|oga|opus|flac|wav|m4a|aac)$/i;

// Google refuses sign-in in apps that say "Electron", so the program introduces itself as plain Chrome.
app.userAgentFallback = app.userAgentFallback.replace(/\s*Electron\/\S+/, '').replace(/\s*voxelify\/\S+/i, '');
// media keys are handled by the program itself (so they work from any window), not twice by Chromium
app.commandLine.appendSwitch('disable-features', 'HardwareMediaKeyHandling,MediaSessionService');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

let win = null, tray = null, picker = null, quitting = false, pending = [], pageReady = false;
let now = { playing: false, title: '', artist: '' };

/* ---------- settings kept between launches ---------- */
const SF = () => path.join(app.getPath('userData'), 'desktop.json');
let st = { closeToTray: true, bounds: null, max: false };
try { st = Object.assign(st, JSON.parse(fs.readFileSync(SF(), 'utf8'))); } catch (e) {}
const save = () => { try { fs.writeFileSync(SF(), JSON.stringify(st)); } catch (e) {} };

const icon = name => {
  const p = path.join(__dirname, 'build', name);
  return fs.existsSync(p) ? nativeImage.createFromPath(p) : nativeImage.createEmpty();
};

/* ---------- small white icons for the taskbar buttons, drawn in code ---------- */
function glyph(kind) {
  const S = 32, b = Buffer.alloc(S * S * 4);
  const put = (x, y) => { if (x < 0 || y < 0 || x >= S || y >= S) return; const i = (y * S + x) * 4; b[i] = b[i + 1] = b[i + 2] = 255; b[i + 3] = 255; };
  const rect = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y); };
  const tri = (x0, x1, dir) => { // a triangle from x0 to x1 pointing right (dir 1) or left (dir -1)
    const h = 10, cy = 16, w = x1 - x0;
    for (let x = 0; x <= w; x++) { const half = Math.round(h * (dir > 0 ? (w - x) : x) / w); for (let y = cy - half; y <= cy + half; y++) put(x0 + x, y); }
  };
  if (kind === 'play') tri(10, 24, 1);
  else if (kind === 'pause') { rect(9, 6, 13, 26); rect(19, 6, 23, 26); }
  else if (kind === 'next') { tri(6, 18, 1); rect(20, 6, 24, 26); }
  else if (kind === 'prev') { rect(8, 6, 12, 26); tri(14, 26, -1); }
  // the bitmap is RGBA; Electron wants BGRA, which is the same for white
  return nativeImage.createFromBitmap(b, { width: S, height: S, scaleFactor: 2 });
}

const cmd = k => { if (win && !win.isDestroyed()) win.webContents.send('vx-cmd', k); };
const show = () => { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); };

/* ---------- the window ---------- */
function createWindow(hidden) {
  const b = st.bounds, area = screen.getPrimaryDisplay().workArea;
  const ok = b && b.width > 400 && b.height > 300 && b.x < area.x + area.width && b.y < area.y + area.height;
  win = new BrowserWindow({
    width: ok ? b.width : Math.min(1280, area.width), height: ok ? b.height : Math.min(820, area.height),
    x: ok ? b.x : undefined, y: ok ? b.y : undefined, minWidth: 360, minHeight: 480,
    show: false, backgroundColor: '#120626', title: 'Voxelify', icon: icon('icon.png'), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false, spellcheck: false }
  });
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'viewMenu' }, { role: 'windowMenu' }]) : null);
  if (st.max) win.maximize();
  win.once('ready-to-show', () => { if (!hidden) win.show(); });
  const keep = () => { if (!win.isMaximized() && !win.isMinimized() && !win.isFullScreen()) st.bounds = win.getBounds(); st.max = win.isMaximized(); save(); };
  win.on('resize', keep); win.on('move', keep); win.on('maximize', keep); win.on('unmaximize', keep);
  win.on('close', e => { if (!quitting && st.closeToTray && tray) { e.preventDefault(); win.hide(); } });
  win.on('closed', () => { win = null; });

  const wc = win.webContents;
  // sign-in windows open inside the program; any other link opens in the usual browser
  wc.setWindowOpenHandler(({ url }) => {
    let u; try { u = new URL(url); } catch (e) { return { action: 'deny' }; }
    if (AUTH_HOSTS.some(r => r.test(u.hostname))) return { action: 'allow', overrideBrowserWindowOptions: { width: 520, height: 700, autoHideMenuBar: true, backgroundColor: '#ffffff', parent: win, webPreferences: { contextIsolation: true, sandbox: true } } };
    if (/^https?:$/.test(u.protocol) || u.protocol === 'mailto:') shell.openExternal(url);
    return { action: 'deny' };
  });
  wc.on('will-navigate', (e, url) => {
    let u; try { u = new URL(url); } catch (x) { e.preventDefault(); return; }
    if (url.startsWith(SITE) || AUTH_HOSTS.some(r => r.test(u.hostname))) return;
    e.preventDefault(); if (/^https?:$/.test(u.protocol)) shell.openExternal(url);
  });
  wc.on('did-fail-load', (_e, code, _d, url, main) => {
    if (!main || code === -3) return; // -3 = cancelled
    wc.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`<body style="margin:0;height:100vh;display:grid;place-items:center;background:#120626;color:#f3e9ff;font:16px system-ui"><div style="text-align:center"><p style="font-size:42px;margin:0;text-shadow:0 0 18px #b040ff">Voxelify</p><p>Нет интернета · No internet</p><button onclick="location.href='${SITE}'" style="background:#ff4fd8;border:0;border-radius:12px;padding:10px 22px;font-weight:700;cursor:pointer">↻</button></div></body>`));
    setTimeout(() => { if (win && wc.getURL().startsWith('data:')) wc.loadURL(SITE); }, 15000);
  });
  wc.on('did-start-navigation', (_e, url, inPlace, main) => { if (main && !inPlace) pageReady = false; });
  wc.on('before-input-event', (e, i) => { // F11 full screen, Ctrl+R reload, F12 tools
    if (i.type !== 'keyDown') return;
    if (i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if ((i.control || i.meta) && i.key.toLowerCase() === 'r') { wc.reload(); e.preventDefault(); }
    else if (i.key === 'F12') { wc.toggleDevTools(); e.preventDefault(); }
  });
  wc.loadURL(SITE);
}

/* ---------- microphone, camera, notifications and screen sharing ---------- */
function permissions() {
  const s = session.defaultSession, ours = u => { try { return new URL(u).origin === SITE_ORIGIN; } catch (e) { return false; } };
  const OK = ['media', 'notifications', 'clipboard-sanitized-write', 'clipboard-read', 'fullscreen', 'display-capture', 'pointerLock', 'speaker-selection', 'idle-detection', 'background-sync', 'persistent-storage'];
  s.setPermissionRequestHandler((wc, p, cb, d) => cb(OK.includes(p) && ours(d.requestingUrl || wc.getURL())));
  s.setPermissionCheckHandler((wc, p, origin) => OK.includes(p) && ours(origin || (wc && wc.getURL()) || ''));
  s.setDisplayMediaRequestHandler((req, cb) => {
    desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 360, height: 202 }, fetchWindowIcons: false }).then(src => {
      if (picker) { try { picker.close(); } catch (e) {} }
      let done = false;
      const finish = (id, audio) => {
        if (done) return; done = true;
        const s0 = src.find(x => x.id === id);
        try { if (!s0) cb(); else cb(audio && process.platform === 'win32' ? { video: s0, audio: 'loopback' } : { video: s0 }); } catch (e) { try { cb(); } catch (x) {} }
        if (picker && !picker.isDestroyed()) picker.close();
      };
      picker = new BrowserWindow({ width: 820, height: 560, parent: win, modal: !!win, show: false, autoHideMenuBar: true, backgroundColor: '#120626', title: 'Voxelify', icon: icon('icon.png'), webPreferences: { preload: path.join(__dirname, 'pickpre.js'), contextIsolation: true, sandbox: true } });
      picker.loadFile(path.join(__dirname, 'picker.html'));
      picker.webContents.once('did-finish-load', () => {
        picker.webContents.send('vx-sources', src.map(x => ({ id: x.id, name: x.name, thumb: x.thumbnail.toDataURL() })), /^ru/.test(app.getLocale()) ? 'ru' : 'en');
        picker.show();
      });
      const onPick = (_e, id, audio) => finish(id, audio);
      ipcMain.once('vx-pick', onPick);
      picker.on('closed', () => { ipcMain.removeListener('vx-pick', onPick); picker = null; finish('', false); });
    }).catch(() => { try { cb(); } catch (e) {} });
  });
}

/* ---------- tray mini player ---------- */
function trayMenu() {
  if (!tray) return;
  const login = app.getLoginItemSettings().openAtLogin, ru = /^ru/.test(app.getLocale());
  const T = (r, e) => ru ? r : e;
  const line = now.title ? (now.title + (now.artist ? ' — ' + now.artist : '')).slice(0, 60) : T('Ничего не играет', 'Nothing playing');
  tray.setToolTip('Voxelify' + (now.title ? '\n' + line : ''));
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: line, enabled: false },
    { type: 'separator' },
    { label: now.playing ? T('Пауза', 'Pause') : T('Играть', 'Play'), click: () => cmd('pp') },
    { label: T('Вперёд', 'Next'), click: () => cmd('next') },
    { label: T('Назад', 'Previous'), click: () => cmd('prev') },
    { type: 'separator' },
    { label: T('Микрофон в звонке  (Ctrl+Alt+M)', 'Microphone in a call  (Ctrl+Alt+M)'), click: () => cmd('mute') },
    { label: T('Звук в звонке  (Ctrl+Alt+D)', 'Sound in a call  (Ctrl+Alt+D)'), click: () => cmd('deaf') },
    { type: 'separator' },
    { label: T('Открыть Voxelify', 'Open Voxelify'), click: show },
    { label: T('Сворачивать в трей при закрытии', 'Keep running in the tray when closed'), type: 'checkbox', checked: st.closeToTray, click: m => { st.closeToTray = m.checked; save(); } },
    { label: T('Запускать вместе с компьютером', 'Start with the computer'), type: 'checkbox', checked: login, click: m => { app.setLoginItemSettings({ openAtLogin: m.checked, args: ['--hidden'] }); trayMenu(); } },
    { type: 'separator' },
    { label: T('Выйти', 'Quit'), click: () => { quitting = true; app.quit(); } }
  ]));
}
function thumbar() {
  if (process.platform !== 'win32' || !win) return;
  const ru = /^ru/.test(app.getLocale());
  win.setThumbarButtons([
    { tooltip: ru ? 'Назад' : 'Previous', icon: glyph('prev'), click: () => cmd('prev') },
    { tooltip: now.playing ? (ru ? 'Пауза' : 'Pause') : (ru ? 'Играть' : 'Play'), icon: glyph(now.playing ? 'pause' : 'play'), click: () => cmd('pp') },
    { tooltip: ru ? 'Вперёд' : 'Next', icon: glyph('next'), click: () => cmd('next') }
  ]);
}

/* ---------- push to talk with the window in the background ---------- */
let hook = null, pttKey = 0, pttDown = false;
function uioKey(code) {
  if (!hook) return 0;
  const K = hook.UiohookKey, m = /^Key([A-Z])$/.exec(code) || /^Digit(\d)$/.exec(code) || /^(F\d{1,2})$/.exec(code);
  if (m) return K[m[1]] || 0;
  const map = { Space: 'Space', ControlLeft: 'Ctrl', ControlRight: 'CtrlRight', ShiftLeft: 'Shift', ShiftRight: 'ShiftRight', AltLeft: 'Alt', AltRight: 'AltRight', MetaLeft: 'Meta', MetaRight: 'MetaRight', Backquote: 'Backquote', CapsLock: 'CapsLock', Tab: 'Tab', Enter: 'Enter', Escape: 'Escape', Backspace: 'Backspace', Minus: 'Minus', Equal: 'Equal', BracketLeft: 'BracketLeft', BracketRight: 'BracketRight', Backslash: 'Backslash', Semicolon: 'Semicolon', Quote: 'Quote', Comma: 'Comma', Period: 'Period', Slash: 'Slash', Insert: 'Insert', Delete: 'Delete', Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown', ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight' };
  const n = /^Numpad(\d)$/.exec(code);
  if (n) return K['Numpad' + n[1]] || 0;
  return map[code] ? (K[map[code]] || 0) : 0;
}
function pttSetup(c) {
  if (!c || !c.on) { pttKey = 0; return; }
  if (!hook) {
    try {
      hook = require('uiohook-napi');
      hook.uIOhook.on('keydown', e => { if (pttKey && e.keycode === pttKey && !pttDown && win && !win.isFocused()) { pttDown = true; cmd('pttd'); } });
      hook.uIOhook.on('keyup', e => { if (pttKey && e.keycode === pttKey && pttDown) { pttDown = false; cmd('pttu'); } });
      hook.uIOhook.start();
    } catch (e) { hook = null; return; }
  }
  pttKey = uioKey(String(c.key || ''));
}

/* ---------- audio files opened with the program ---------- */
function filesFrom(argv) { return argv.filter(a => AUDIO.test(a) && fs.existsSync(a)); }
function sendFiles(list) {
  if (!list.length) return;
  if (!win || !pageReady) { pending.push(...list); return; }
  const out = [];
  for (const f of list.slice(0, 50)) {
    try { const s = fs.statSync(f); if (s.size > 300 * 1024 * 1024) continue; out.push({ name: path.basename(f), data: fs.readFileSync(f), mtime: s.mtimeMs }); } catch (e) {}
  }
  if (out.length) win.webContents.send('vx-files', out);
  show();
}

/* ---------- start ---------- */
app.on('open-file', (e, f) => { e.preventDefault(); sendFiles([f]); }); // macOS
app.on('second-instance', (_e, argv) => { show(); sendFiles(filesFrom(argv.slice(1))); });

app.whenReady().then(() => {
  if (process.platform === 'win32') app.setAppUserModelId('io.github.wisper_2010.voxelify');
  permissions();
  createWindow(process.argv.includes('--hidden'));
  pending.push(...filesFrom(process.argv.slice(1)));

  const ti = icon(process.platform === 'darwin' ? 'tray.png' : 'icon.png').resize({ width: process.platform === 'darwin' ? 18 : 32, height: process.platform === 'darwin' ? 18 : 32 });
  tray = new Tray(ti);
  tray.on('click', () => { if (win && win.isVisible() && win.isFocused()) win.hide(); else show(); });
  trayMenu();

  const reg = (acc, k) => { try { globalShortcut.register(acc, () => cmd(k)); } catch (e) {} };
  reg('MediaPlayPause', 'pp'); reg('MediaNextTrack', 'next'); reg('MediaPreviousTrack', 'prev');
  reg('CommandOrControl+Alt+M', 'mute'); reg('CommandOrControl+Alt+D', 'deaf');

  ipcMain.on('vx-ready', e => {
    if (!win || e.sender !== win.webContents) return;
    pageReady = true; thumbar();
    if (pending.length) { const p = pending.splice(0); sendFiles(p); }
  });
  ipcMain.on('vx-state', (e, s) => {
    if (!win || e.sender !== win.webContents || !s) return;
    const n = { playing: !!s.playing, title: String(s.title || '').slice(0, 120), artist: String(s.artist || '').slice(0, 120) };
    const changed = n.playing !== now.playing || n.title !== now.title || n.artist !== now.artist;
    now = n; if (changed) { trayMenu(); thumbar(); win.setTitle(now.title ? now.title + ' · Voxelify' : 'Voxelify'); }
  });
  ipcMain.on('vx-ptt', (e, c) => { if (win && e.sender === win.webContents) pttSetup(c); });
});

if (!app.isPackaged && process.env.VX_TEST) global.vxTest = { cmd, sendFiles, now: () => now, ptt: () => ({ pttKey, hook: !!hook }), tray: () => tray && tray.getToolTip ? tray.getToolTip() : '' };

app.on('activate', () => { if (!win) createWindow(false); else show(); });
app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => { globalShortcut.unregisterAll(); try { if (hook) hook.uIOhook.stop(); } catch (e) {} });
app.on('window-all-closed', () => { if (process.platform !== 'darwin' || quitting) app.quit(); });
