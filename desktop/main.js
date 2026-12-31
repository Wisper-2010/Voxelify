// Программа Voxelify для Windows, Mac и Linux: сам сайт в своём окне и то, что умеет только программа:
// мини-плеер у часов, медиаклавиши, рация при свёрнутом окне, кнопки на панели задач, запуск вместе с компьютером,
// открытие музыки двойным щелчком, палец друга поверх экрана и удалённое управление.
const { app, BrowserWindow, Tray, Menu, nativeImage, globalShortcut, ipcMain, shell, session, net, desktopCapturer, screen, dialog, powerMonitor } = require('electron');
const path = require('path'), fs = require('fs'), http = require('http'), crypto = require('crypto'), { execFile } = require('child_process');

const SITE = (!app.isPackaged && process.env.VX_SITE) || 'https://wisper-2010.github.io/Voxelify/'; // VX_SITE: местная копия сайта, только для проверок
const SITE_ORIGIN = new URL(SITE).origin;
const AUTH_HOSTS = [/(^|\.)firebaseapp\.com$/, /^accounts\.google\.com$/, /(^|\.)google\.com$/, /^github\.com$/, /(^|\.)discord\.com$/, /(^|\.)yandex\.(ru|com)$/, /(^|\.)workers\.dev$/];
const AUDIO = /\.(mp3|ogg|oga|opus|flac|wav|m4a|aac)$/i;

// Google не пускает программы со словом Electron в имени, поэтому представляемся обычным Chrome.
app.userAgentFallback = app.userAgentFallback.replace(/\s*Electron\/\S+/, '').replace(/\s*voxelify\/\S+/i, '');
// медиаклавиши ловит сама программа (работают из любого окна), а не ещё раз Chromium
app.commandLine.appendSwitch('disable-features', 'HardwareMediaKeyHandling,MediaSessionService');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// у проверочной копии свои данные, поэтому она не мешает установленной программе
if (!app.isPackaged && process.env.VX_TEST) app.setPath('userData', path.join(app.getPath('temp'), 'voxelify-test'));
if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

const APPID = 'io.github.wisper_2010.voxelify';
let win = null, tray = null, picker = null, fly = null, flyHid = 0, quitting = false, pending = [], pageReady = false, upReady = null;
let now = { playing: false, title: '', artist: '' }, full = {};

/* ---------- Настройки, которые помнятся между запусками ---------- */
const SF = () => path.join(app.getPath('userData'), 'desktop.json');
let st = { closeToTray: true, bounds: null, max: false };
try { st = Object.assign(st, JSON.parse(fs.readFileSync(SF(), 'utf8'))); } catch (e) {}
const save = () => { try { fs.writeFileSync(SF(), JSON.stringify(st)); } catch (e) {} };

const icon = name => {
  const p = path.join(__dirname, 'build', name);
  return fs.existsSync(p) ? nativeImage.createFromPath(p) : nativeImage.createEmpty();
};

/* ---------- Белые значки для кнопок на панели задач, нарисованы кодом ---------- */
function glyph(kind) {
  const S = 32, b = Buffer.alloc(S * S * 4);
  const put = (x, y) => { if (x < 0 || y < 0 || x >= S || y >= S) return; const i = (y * S + x) * 4; b[i] = b[i + 1] = b[i + 2] = 255; b[i + 3] = 255; };
  const rect = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y); };
  const tri = (x0, x1, dir) => { // треугольник от x0 до x1: вправо (dir 1) или влево (dir -1)
    const h = 10, cy = 16, w = x1 - x0;
    for (let x = 0; x <= w; x++) { const half = Math.round(h * (dir > 0 ? (w - x) : x) / w); for (let y = cy - half; y <= cy + half; y++) put(x0 + x, y); }
  };
  if (kind === 'play') tri(10, 24, 1);
  else if (kind === 'pause') { rect(9, 6, 13, 26); rect(19, 6, 23, 26); }
  else if (kind === 'next') { tri(6, 18, 1); rect(20, 6, 24, 26); }
  else if (kind === 'prev') { rect(8, 6, 12, 26); tri(14, 26, -1); }
  // Electron ждёт порядок BGRA, но для белого это одно и то же
  return nativeImage.createFromBitmap(b, { width: S, height: S, scaleFactor: 2 });
}

const cmd = k => { if (win && !win.isDestroyed()) win.webContents.send('vx-cmd', k); };
const sendVis = () => { if (win && !win.isDestroyed()) cmd(win.isVisible() && !win.isMinimized() ? 'vis:1' : 'vis:0'); };
const show = () => { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); };

/* ---------- Главное окно ---------- */
/* значок окна, панели задач и у часов. Панель задач Windows берёт его из файла .ico, поэтому свой значок пишем рядом с настройками */
function setIcons(img, own, ti) {
  if (process.platform === 'darwin') return;
  win.setIcon(img);
  if (tray) tray.setImage(own ? img.resize({ width: 32, height: 32 }) : ti);
  if (process.platform !== 'win32') return;
  try {
    let p = process.execPath, id = APPID;
    if (own) {
      const s = img.getSize(), png = img.toPNG(), h = Buffer.alloc(22);
      h.writeUInt16LE(1, 2); h.writeUInt16LE(1, 4); h[6] = s.width & 255; h[7] = s.height & 255; h.writeUInt16LE(1, 10); h.writeUInt16LE(32, 12); h.writeUInt32LE(png.length, 14); h.writeUInt32LE(22, 18);
      // Windows запоминает картинку по имени файла и новую в том же файле не замечает, поэтому у каждого значка своё имя
      const dir = app.getPath('userData'), k = crypto.createHash('sha256').update(png).digest('hex').slice(0, 10), name = 'icon-own-' + k + '.ico';
      p = path.join(dir, name);
      fs.writeFileSync(p, Buffer.concat([h, png]));
      for (const x of fs.readdirSync(dir)) if (/^icon-own.*\.ico$/.test(x) && x !== name) try { fs.unlinkSync(path.join(dir, x)); } catch (e) {}
      // у окна с именем ярлыка Windows показывает значок ярлыка, поэтому со значком темы имя другое, и у каждой темы своё.
      // Если Voxelify закреплён на панели, имя не меняем: иначе рядом появилась бы вторая кнопка
      if (!fs.existsSync(path.join(app.getPath('appData'), 'Microsoft/Internet Explorer/Quick Launch/User Pinned/TaskBar/Voxelify.lnk'))) id += '.t' + k;
    }
    win.setAppDetails({ appId: id, appIconPath: p, appIconIndex: 0, relaunchCommand: '"' + process.execPath + '"', relaunchDisplayName: 'Voxelify' });
    setTimeout(thumbar, 300);
  } catch (e) {}
}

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
  win.on('closed', () => { win = null; ptEnd(); });
  // звонки должны идти и в свёрнутом окне, поэтому Chromium его не усыпляет; живой фон останавливаем сами
  for (const ev of ['hide', 'minimize', 'show', 'restore']) win.on(ev, sendVis);

  const wc = win.webContents;
  // окна входа открываются внутри программы, любые другие ссылки — в обычном браузере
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
    if (!main || code === -3) return; // -3 = загрузку отменили
    wc.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`<body style="margin:0;height:100vh;display:grid;place-items:center;background:#120626;color:#f3e9ff;font:16px system-ui"><div style="text-align:center"><p style="font-size:42px;margin:0;text-shadow:0 0 18px #b040ff">Voxelify</p><p>Нет интернета · No internet</p><button onclick="location.href='${SITE}'" style="background:#ff4fd8;border:0;border-radius:12px;padding:10px 22px;font-weight:700;cursor:pointer">↻</button></div></body>`));
    setTimeout(() => { if (win && wc.getURL().startsWith('data:')) wc.loadURL(SITE); }, 15000);
  });
  wc.on('did-start-navigation', (_e, url, inPlace, main) => { if (main && !inPlace) { pageReady = false; grab = false; ctlEnd(); } });
  wc.on('render-process-gone', () => ctlEnd());
  wc.on('before-input-event', (e, i) => { // F11 — весь экран, Ctrl+R — обновить, F12 — инструменты разработчика
    if (i.type !== 'keyDown' || grab) return; // пока я управляю другом, эти клавиши уходят ему
    if (i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if ((i.control || i.meta) && i.key.toLowerCase() === 'r') { wc.reload(); e.preventDefault(); }
    else if (i.key === 'F12') { wc.toggleDevTools(); e.preventDefault(); }
  });
  wc.loadURL(SITE);
}

/* ---------- Разрешения: микрофон, камера, уведомления, показ экрана ---------- */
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
        ptEnd(); ptDisp = s0 && /^screen:/.test(s0.id) ? String(s0.display_id || 'main') : '';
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

/* ---------- Пальцы друзей поверх показанного экрана ---------- */
// Только пока показан весь экран. Окно не ловит щелчки и не попадает в саму запись.
let ptWin = null, ptDisp = '', ptLast = null, ptIdle = 0;
const ptDisplay = () => screen.getAllDisplays().find(x => String(x.id) === ptDisp) || screen.getPrimaryDisplay();
function ptEnd() { ctlEnd(); clearTimeout(ptIdle); ptLast = null; ptDisp = ''; const w = ptWin; ptWin = null; if (w && !w.isDestroyed()) w.destroy(); }
function ptOpen() {
  const d = ptDisplay();
  const w = ptWin = new BrowserWindow({ ...d.bounds, show: false, frame: false, transparent: true, backgroundColor: '#00000000', resizable: false, movable: false, minimizable: false, maximizable: false, focusable: false, skipTaskbar: true, hasShadow: false, alwaysOnTop: true, enableLargerThanScreen: true, title: 'Voxelify', webPreferences: { preload: path.join(__dirname, 'pointpre.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false } });
  w.setIgnoreMouseEvents(true); w.setAlwaysOnTop(true, 'screen-saver'); w.setContentProtection(true);
  w.webContents.on('will-navigate', e => e.preventDefault());
  w.webContents.once('did-finish-load', () => { if (w.isDestroyed()) return; w.vxOk = true; w.setBounds(d.bounds); w.showInactive(); if (ptLast) w.webContents.send('vx-pt', ptLast); });
  w.on('closed', () => { if (ptWin === w) ptWin = null; });
  w.loadFile(path.join(__dirname, 'point.html'));
}
ipcMain.on('vx-point', (e, m) => {
  if (!win || e.sender !== win.webContents) return;
  if (!m) return ptEnd();
  const x = +m.x, y = +m.y; if (!ptDisp || !(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return;
  ptLast = { by: String(m.by).slice(0, 80), name: String(m.name || '').slice(0, 40), hue: (+m.hue || 0) % 360, x, y, c: !!m.c };
  clearTimeout(ptIdle); ptIdle = setTimeout(() => { if (ptWin && !ptWin.isDestroyed()) ptWin.hide(); }, 4000);
  if (!ptWin) return ptOpen();
  if (ptWin.vxOk) { if (!ptWin.isVisible()) ptWin.showInactive(); ptWin.webContents.send('vx-pt', ptLast); }
});

/* ---------- Удалённое управление ----------
   Правила безопасности, которые держит сама программа, а не сайт:
   1) спрашивает хозяина своим окном, и по умолчанию выбран отказ;  2) работает, только пока показан весь экран;
   3) управляет один человек;  4) полоска «Вами управляет …» видна всё время;  5) F8, кнопка, блокировка экрана или конец показа сразу всё прекращают.
   Без человека за компьютером подключиться нельзя: разрешение каждый раз даётся заново. */
let ctl = null, ctlIn = null, ctlAsking = false, grab = false;
const ctlNo = new Map(); // кому отказали: полминуты не спрашиваем снова
ipcMain.handle('vx-ctl-ask', async (e, o) => {
  if (!win || e.sender !== win.webContents || process.platform !== 'win32' || !ptDisp || ctl || ctlAsking || !o) return false;
  const by = String(o.by || '').slice(0, 80), name = String(o.name || '?').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ').slice(0, 40), disp = ptDisp, ru = /^ru/.test(app.getLocale());
  if (!by || Date.now() - (ctlNo.get(by) || 0) < 30000) return false;
  try { ctlIn = ctlIn || require('./ctl.js'); } catch (x) { return false; }
  ctlAsking = true; let ok = false;
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 60000);
  try {
    if (!app.isPackaged && process.env.VX_TEST && global.vxCtlAnswer != null) ok = !!global.vxCtlAnswer; // автопроверка отвечает сама
    else { show(); win.setAlwaysOnTop(true); app.focus({ steal: true }); win.flashFrame(true); ok = (await dialog.showMessageBox(win, { type: 'question', title: 'Voxelify', noLink: true, defaultId: 0, cancelId: 0, signal: stop.signal,
      buttons: ru ? ['Не разрешать', 'Разрешить'] : ['Don’t allow', 'Allow'],
      message: ru ? name + ' просит управлять вашим компьютером' : name + ' asks to control your computer',
      detail: ru ? 'Этот человек сможет двигать мышь, нажимать клавиши и открывать любые ваши программы и файлы. Разрешайте, только если доверяете ему.\n\nОстановить можно в любой момент: F8 или кнопка на полоске сверху.' : 'This person will be able to move the mouse, press keys and open any of your programs and files. Allow only someone you trust.\n\nYou can stop it at any moment: F8 or the button on the strip at the top.' })).response === 1; }
  } catch (x) { ok = false; }
  clearTimeout(t); ctlAsking = false; if (win && !win.isDestroyed()) { win.setAlwaysOnTop(false); win.flashFrame(false); }
  if (!ok) { ctlNo.set(by, Date.now()); return false; }
  if (!win || ptDisp !== disp) return false; // пока думали, показ экрана закончился
  ctlStart(by, name); return true;
});
function ctlStart(by, name) {
  const d = ptDisplay(), r = screen.dipToScreenRect(null, d.bounds);
  ctl = { by, r, bar: null, key: '', keys: [] };
  // F8 должна работать, даже если друг в этот миг держит Shift, Ctrl или Alt, поэтому занимаем все сочетания
  for (const k of ['F8', 'Shift+F8', 'Control+F8', 'Alt+F8', 'Control+Shift+F8', 'Control+Alt+F8', 'Alt+Shift+F8', 'Control+Alt+Shift+F8']) { try { if (globalShortcut.register(k, () => ctlEnd())) { ctl.keys.push(k); ctl.key = ctl.key || k; } } catch (e) {} }
  const w = 430, b = ctl.bar = new BrowserWindow({ x: Math.round(d.bounds.x + (d.bounds.width - w) / 2), y: d.bounds.y + 6, width: w, height: 44, show: false, frame: false, transparent: true, backgroundColor: '#00000000', resizable: false, movable: false, minimizable: false, maximizable: false, focusable: false, skipTaskbar: true, hasShadow: false, alwaysOnTop: true, title: 'Voxelify', webPreferences: { preload: path.join(__dirname, 'ctlpre.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false } });
  b.setAlwaysOnTop(true, 'screen-saver'); b.webContents.on('will-navigate', e => e.preventDefault());
  b.webContents.once('did-finish-load', () => { if (!b.isDestroyed()) b.showInactive(); });
  b.on('closed', () => { if (ctl && ctl.bar === b) ctlEnd(); }); // без полоски управления не бывает
  b.loadFile(path.join(__dirname, 'ctl.html'), { query: { n: name, k: ctl.key.replace('Control', 'Ctrl'), l: app.getLocale() } });
}
function ctlEnd() {
  const c = ctl; if (!c) return; ctl = null;
  try { ctlIn.release(); } catch (e) {}
  for (const k of c.keys) globalShortcut.unregister(k);
  if (c.bar && !c.bar.isDestroyed()) c.bar.destroy();
  if (win && !win.isDestroyed()) win.webContents.send('vx-ctl-ended');
}
ipcMain.on('vx-ctl-end', e => { if (win && e.sender === win.webContents) ctlEnd(); });
ipcMain.on('vx-ctl-stop', e => { if (ctl && ctl.bar && e.sender === ctl.bar.webContents) ctlEnd(); });
ipcMain.on('vx-ctl-grab', (e, on) => { if (win && e.sender === win.webContents) grab = on === true; });
ipcMain.on('vx-ctl-in', (e, m) => {
  if (!ctl || !win || e.sender !== win.webContents || !m || m.by !== ctl.by || !ptDisp) return;
  const n = (v, lim) => (typeof v === 'number' && isFinite(v) ? Math.max(-lim, Math.min(lim, v)) : 0), r = ctl.r;
  const go = () => ctlIn.move(r.x + Math.max(0, n(m.x, 1)) * (r.width - 1), r.y + Math.max(0, n(m.y, 1)) * (r.height - 1));
  const code = typeof m.c === 'string' && /^[A-Za-z0-9]{1,20}$/.test(m.c) ? m.c : '', ch = typeof m.v === 'string' && [...m.v].length === 1 && m.v >= ' ' ? m.v : '';
  try {
    if (m.k === 'm') go();
    else if ((m.k === 'd' || m.k === 'u') && [0, 1, 2].includes(m.b)) { go(); ctlIn.btn(m.b, m.k === 'd'); }
    else if (m.k === 'w') ctlIn.wheel(n(m.x, 1200), n(m.y, 1200));
    else if (m.k === 'kd' && code && code !== 'F8') ctlIn.keyDown(code, ch);
    else if (m.k === 'ku' && code) ctlIn.keyUp(code);
    else if (m.k === 'up') ctlIn.release();
  } catch (x) { ctlEnd(); }
});

/* ---------- Значок у часов и его меню ---------- */
/* запуск вместе с компьютером. Windows находит запись только по той же команде, с которой её создали, поэтому args нужны и при чтении.
   Выключили запуск в диспетчере задач — тоже считается выключенным. На Linux Electron этого не умеет, там строки нет */
const LOGIN = { args: ['--hidden'] };
function loginOn() {
  const s = app.getLoginItemSettings(LOGIN), it = (s.launchItems || []).find(x => x.name === APPID);
  return !!s.openAtLogin && !(it && it.enabled === false);
}
function loginSet(on) { app.setLoginItemSettings({ ...LOGIN, openAtLogin: on }); trayMenu(); }

function trayMenu() {
  if (!tray) return;
  const login = loginOn(), ru = /^ru/.test(app.getLocale());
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
    { label: T('Мини-плеер', 'Mini player'), click: () => setTimeout(flyToggle, 50) },
    { label: T('Открыть Voxelify', 'Open Voxelify'), click: show },
    { label: T('Сворачивать в трей при закрытии', 'Keep running in the tray when closed'), type: 'checkbox', checked: st.closeToTray, click: m => { st.closeToTray = m.checked; save(); } },
    ...(process.platform === 'linux' ? [] : [{ label: T('Запускать вместе с компьютером', 'Start with the computer'), type: 'checkbox', checked: login, click: m => loginSet(m.checked) }]),
    { type: 'separator' },
    ...(upReady ? [{ label: T('Обновить и перезапустить', 'Update and restart'), click: upInstall }] : []),
    { label: T('Выйти', 'Quit'), click: () => { quitting = true; app.quit(); } }
  ]));
}
/* ---------- Самообновление ----------
   После запуска и каждые 6 часов программа ищет новую версию на GitHub, тихо скачивает
   и ставит её при выходе. В окне видно, сколько скачано, и кнопку «Перезапустить»; то же есть в меню у часов.
   Только Windows и Linux AppImage: на Mac для этого нужна платная подпись. */
let upAu = null; // остаётся пустым, где программа не умеет обновляться сама
function upStart() {
  if (!app.isPackaged || process.platform === 'darwin' || (process.platform === 'linux' && !process.env.APPIMAGE)) return;
  let au; try { au = require('electron-updater').autoUpdater; } catch (e) { return; }
  // человек везде видит 1.0.0; новее ли версия, решает номер сборки: он растёт с каждым выпуском
  try { au.currentVersion = new au.currentVersion.constructor(require('./package.json').vxBuild); } catch (e) { return; }
  au.logger = null; au.autoDownload = true; au.autoInstallOnAppQuit = true;
  // качаем файл целиком: по кусочкам с GitHub выходило почти 5 минут вместо нескольких секунд, и программу успевали закрыть раньше
  au.disableDifferentialDownload = true;
  au.on('error', () => {});
  let pct = -1; au.on('download-progress', p => { const n = Math.floor(p.percent || 0); if (n > pct) { pct = n; cmd('up:' + n); } });
  au.on('update-downloaded', () => {
    if (upReady) return;
    upReady = au; trayMenu(); cmd('up:ok');
    if (win && win.isVisible() && !win.isMinimized()) return; // окно открыто: там уже видна кнопка
    const ru = /^ru/.test(app.getLocale());
    try { tray.displayBalloon({ iconType: 'info', title: 'Voxelify', content: ru ? 'Обновление скачано. Оно установится, когда вы закроете программу, или сразу: значок в трее → «Обновить и перезапустить».' : 'An update is downloaded. It installs when you quit the program, or now: tray icon → "Update and restart".' }); } catch (e) {}
  });
  upAu = au;
  const check = () => { try { au.checkForUpdates().catch(() => {}); } catch (e) {} };
  setTimeout(check, 4000); setInterval(check, 6 * 3600e3);
}
/* кнопка «Обновить» в настройках: ответы описаны в preload.js (check) */
async function upCheck() {
  if (upReady) return 'ok';
  if (!app.isPackaged) return 'none';
  try {
    if (upAu) {
      const r = await upAu.checkForUpdates();
      if (!r) return 'err';
      if (!r.isUpdateAvailable) return 'none';
      if (r.downloadPromise) r.downloadPromise.catch(() => cmd('up:err'));
      return 'load';
    }
    const a = await net.fetch('https://github.com/Wisper-2010/Voxelify/releases/latest/download/latest.yml', { cache: 'no-store' });
    const n = a.ok && /^version: 1\.0\.(\d+)/m.exec(await a.text()), my = /^1\.0\.(\d+)$/.exec(require('./package.json').vxBuild || '');
    return !n || !my ? 'err' : +n[1] > +my[1] ? 'page' : 'none';
  } catch (e) { return 'err'; }
}
ipcMain.handle('vx-upcheck', e => win && e.sender === win.webContents ? upCheck() : 'none');
ipcMain.on('vx-update', e => { if (win && e.sender === win.webContents) upInstall(); });
function upInstall() { if (!upReady) return; quitting = true; try { upReady.quitAndInstall(true, true); } catch (e) { app.quit(); } }
/* ---------- Значок рядом с часами, а не под стрелкой ^ (Windows 11) ---------- */
// Windows хранит значки в HKCU\Control Panel\NotifyIconSettings; IsPromoted=1 показывает значок у часов.
// Делается один раз: если человек потом сам спрячет значок, он останется спрятанным.
function trayPromote(tries) {
  if (process.platform !== 'win32' || st.promoted || !app.isPackaged) return; // проверочный запуск настройки значка не трогает
  const base = 'HKCU\\Control Panel\\NotifyIconSettings', me = process.execPath.toLowerCase(), name = '\\' + path.basename(me);
  execFile('reg', ['query', base, '/s', '/v', 'ExecutablePath'], { windowsHide: true }, (err, out) => {
    let exact = '', loose = ''; // точный путь важнее; папка вида {GUID}\… сравнивается по имени файла
    for (const blk of String(out || '').split(/\r?\n\s*\r?\n/)) {
      const k = /^(HKEY_CURRENT_USER\\Control Panel\\NotifyIconSettings\\\d+)\s*$/m.exec(blk), p = /ExecutablePath\s+REG_SZ\s+(.+)/.exec(blk);
      if (k && p) { const v = p[1].trim().toLowerCase(); if (v === me) exact = k[1]; else if (/^\{[0-9a-f-]+\}\\/.test(v) && v.endsWith(name)) loose = k[1]; }
    }
    const key = exact || loose;
    if (!key) { if (tries > 0) setTimeout(() => trayPromote(tries - 1), 20000); else trayHint(); return; }
    execFile('reg', ['add', key, '/v', 'IsPromoted', '/t', 'REG_DWORD', '/d', '1', '/f'], { windowsHide: true }, e => { if (!e) { st.promoted = true; save(); } else trayHint(); });
  });
}
// если перенести значок не вышло, программа один раз подсказывает, как сделать это рукой
function trayHint() {
  if (process.platform !== 'win32' || st.hinted || !tray) return;
  st.hinted = true; save();
  const ru = /^ru/.test(app.getLocale());
  try { tray.displayBalloon({ iconType: 'info', title: 'Voxelify', content: ru ? 'Voxelify здесь. Перетащите значок из-под стрелки ^ на панель задач, чтобы он всегда был у часов.' : 'Voxelify is here. Drag the icon from under the ^ arrow onto the taskbar to keep it next to the clock.' }); } catch (e) {}
}

/* ---------- Мини-плеер у часов (левый щелчок по значку) ---------- */
const FW = 300, FH = 116;
function flyMake() {
  fly = new BrowserWindow({
    width: FW, height: FH, show: false, frame: false, transparent: true, resizable: false, movable: false, minimizable: false, maximizable: false,
    fullscreenable: false, skipTaskbar: true, alwaysOnTop: true, hasShadow: false, backgroundColor: '#00000000',
    webPreferences: { preload: path.join(__dirname, 'flypre.js'), contextIsolation: true, sandbox: true, spellcheck: false }
  });
  fly.setAlwaysOnTop(true, 'pop-up-menu');
  fly.loadFile(path.join(__dirname, 'flyout.html'), { query: { l: app.getLocale() } });
  fly.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  fly.webContents.on('will-navigate', e => e.preventDefault());
  fly.on('blur', flyHide);
  fly.on('closed', () => { fly = null; });
  fly.webContents.on('did-finish-load', () => flySend());
}
function flySend() { if (fly && !fly.isDestroyed()) fly.webContents.send('fly-state', Object.assign({}, full, now)); }
function flyHide() { if (fly && fly.isVisible()) { fly.hide(); flyHid = Date.now(); cmd('fly:0'); } }
function flyToggle() {
  if (fly && fly.isVisible()) { flyHide(); return; }
  if (Date.now() - flyHid < 250) return; // щелчок, который его закрыл, не должен тут же открыть снова
  if (!fly) flyMake();
  // ставим рядом со значком, в пределах рабочей области этого экрана
  const tb = tray.getBounds(), pt = tb.width ? { x: tb.x + tb.width / 2, y: tb.y + tb.height / 2 } : screen.getCursorScreenPoint();
  const wa = screen.getDisplayNearestPoint(pt).workArea;
  let x = Math.round(pt.x - FW / 2), y = pt.y > wa.y + wa.height / 2 ? wa.y + wa.height - FH - 6 : wa.y + 6;
  if (pt.x > wa.x + wa.width) x = wa.x + wa.width - FW - 6; // панель задач справа
  if (pt.x < wa.x) x = wa.x + 6; // панель задач слева
  x = Math.max(wa.x + 6, Math.min(x, wa.x + wa.width - FW - 6));
  fly.setBounds({ x, y, width: FW, height: FH });
  cmd('fly:1'); flySend();
  fly.show(); fly.focus();
}
// фон приложения в мини-плеере: сайт рисует маленькие кадры, пока окошко открыто
ipcMain.on('vx-flybg', (e, u) => {
  if (!win || e.sender !== win.webContents || !fly || !fly.isVisible()) return;
  if (typeof u === 'string' && u.length < 200000 && (!u || /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u))) fly.webContents.send('fly-bg', u);
});
ipcMain.on('fly-cmd', (e, k) => {
  if (!fly || e.sender !== fly.webContents) return;
  if (!/^(pp|next|prev|mute|deaf|seek:\d+(\.\d+)?|vol:[01](\.\d+)?|sk:-?(5|10)|btn:(sh|rp|spd|eqb|qb|lyb|slp))$/.test(k)) return;
  // скорость, звук, очередь, текст и таймер сна открываются в самом окне
  if (/^btn:(spd|eqb|qb|lyb|slp)$/.test(k)) { flyHide(); show(); }
  cmd(k);
});
// «Запускать вместе с компьютером» из настроек сайта: программа стартует сразу в значке у часов
ipcMain.handle('vx-login', (e, on) => {
  if (!win || e.sender !== win.webContents) return false;
  if (typeof on === 'boolean') loginSet(on);
  return loginOn();
});
/* ---------- Вход через Google в обычном браузере ----------
   Внутри программ Google входить не даёт. Поэтому программа открывает desk-login.html в обычном браузере
   и ждёт ответ на 127.0.0.1 с одноразовым кодом. Страница присылает сюда ключи входа, и сайт входит с ними.
   Ничего другого этот адрес не принимает. */
let gWait = null;
const gPage = (ru, ok) => `<!doctype html><meta charset="utf-8"><title>Voxelify</title><body style="margin:0;height:100vh;display:grid;place-items:center;background:#0d0618;color:#f3eaff;font:18px system-ui;text-align:center"><div><img src="${SITE}icon-192.png" alt="" width="96" height="96" style="border-radius:22px;box-shadow:0 0 28px #b040ff88"><p style="font-size:40px;margin:12px 0 0;text-shadow:0 0 18px #b040ff">Voxelify</p><p>${ok ? (ru ? 'Готово! Эту вкладку можно закрыть.' : 'Done! You can close this tab.') : (ru ? 'Вход устарел. Начните его в программе ещё раз.' : 'This sign-in has expired. Start it in the program again.')}</p></div></body>`;
ipcMain.handle('vx-google', e => {
  if (!win || e.sender !== win.webContents) return null;
  if (gWait) gWait(null);
  const state = crypto.randomBytes(24).toString('hex'), ru = /^ru/.test(app.getLocale());
  return new Promise(resolve => {
    let timer = null;
    const srv = http.createServer((q, r) => {
      const u = new URL(q.url, 'http://127.0.0.1');
      if (q.method === 'GET' && u.pathname === '/cb' && u.searchParams.get('s') === state && u.searchParams.get('id')) {
        const res = { idToken: u.searchParams.get('id').slice(0, 8000), accessToken: (u.searchParams.get('at') || '').slice(0, 4000) };
        r.writeHead(302, { Location: '/done' }); r.end(); // адрес с ключами входа не остаётся в истории браузера
        done(res); return;
      }
      if (q.method === 'GET' && u.pathname === '/done') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(gPage(ru, true)); return; }
      r.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }); r.end(gPage(ru, false));
    });
    const done = v => {
      if (!gWait) return; gWait = null; clearTimeout(timer);
      setTimeout(() => { try { srv.close(); } catch (x) {} }, 3000); // ещё успевает ответить на /done
      if (v) show(); resolve(v);
    };
    gWait = done;
    timer = setTimeout(() => done(null), 5 * 60000);
    srv.on('error', () => done(null));
    srv.listen(0, '127.0.0.1', () => {
      const url = SITE + 'desk-login.html?p=' + srv.address().port + '&s=' + state;
      if (!app.isPackaged && process.env.VX_TEST_NOOPEN) global.vxLastOpen = url; else shell.openExternal(url); // проверка читает адрес, а не открывает браузер
    });
  });
});
ipcMain.on('fly-open', e => { if (fly && e.sender === fly.webContents) { flyHide(); show(); } });
ipcMain.on('fly-hide', e => { if (fly && e.sender === fly.webContents) flyHide(); });

function thumbar() {
  if (process.platform !== 'win32' || !win) return;
  const ru = /^ru/.test(app.getLocale());
  win.setThumbarButtons([
    { tooltip: ru ? 'Назад' : 'Previous', icon: glyph('prev'), click: () => cmd('prev') },
    { tooltip: now.playing ? (ru ? 'Пауза' : 'Pause') : (ru ? 'Играть' : 'Play'), icon: glyph(now.playing ? 'pause' : 'play'), click: () => cmd('pp') },
    { tooltip: ru ? 'Вперёд' : 'Next', icon: glyph('next'), click: () => cmd('next') }
  ]);
}

/* ---------- Рация: клавиша «говорить» работает и при свёрнутом окне ---------- */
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

/* ---------- Музыка, открытая через программу двойным щелчком ---------- */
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

/* ---------- Запуск ---------- */
app.on('open-file', (e, f) => { e.preventDefault(); sendFiles([f]); }); // macOS
app.on('second-instance', (_e, argv) => { show(); sendFiles(filesFrom(argv.slice(1))); });

app.whenReady().then(() => {
  if (process.platform === 'win32') app.setAppUserModelId(APPID);
  permissions();
  createWindow(process.argv.includes('--hidden'));
  pending.push(...filesFrom(process.argv.slice(1)));

  const ti = icon(process.platform === 'darwin' ? 'tray.png' : 'icon.png').resize({ width: process.platform === 'darwin' ? 18 : 32, height: process.platform === 'darwin' ? 18 : 32 });
  tray = new Tray(ti);
  /* сайт просит другой значок (сакура на фоне с сакурой); пусто — обычный */
  ipcMain.on('vx-icon', (e, u) => {
    if (!win || e.sender !== win.webContents) return;
    const own = typeof u === 'string' && u.length < 300000 && /^data:image\/png;base64,/.test(u) ? nativeImage.createFromDataURL(u) : null, on = !!own && !own.isEmpty();
    setIcons(on ? own : icon('icon.png'), on, ti);
  });
  // левый щелчок — мини-плеер (на Mac значок всегда открывает меню, поэтому мини-плеер есть и там), двойной — само окно
  tray.on('click', flyToggle);
  tray.on('double-click', () => { flyHide(); show(); });
  trayMenu();
  powerMonitor.on('lock-screen', () => ctlEnd()); powerMonitor.on('suspend', () => ctlEnd());
  setTimeout(() => trayPromote(3), 4000);
  upStart();

  const reg = (acc, k) => { try { globalShortcut.register(acc, () => cmd(k)); } catch (e) {} };
  reg('MediaPlayPause', 'pp'); reg('MediaNextTrack', 'next'); reg('MediaPreviousTrack', 'prev');
  reg('CommandOrControl+Alt+M', 'mute'); reg('CommandOrControl+Alt+D', 'deaf');

  ipcMain.on('vx-ready', e => {
    if (!win || e.sender !== win.webContents) return;
    pageReady = true; thumbar(); sendVis(); if (upReady) cmd('up:ok');
    if (pending.length) { const p = pending.splice(0); sendFiles(p); }
  });
  ipcMain.on('vx-state', (e, s) => {
    if (!win || e.sender !== win.webContents || !s) return;
    const n = { playing: !!s.playing, title: String(s.title || '').slice(0, 120), artist: String(s.artist || '').slice(0, 120) };
    const changed = n.playing !== now.playing || n.title !== now.title || n.artist !== now.artist;
    now = n; if (changed) { trayMenu(); thumbar(); win.setTitle(now.title ? now.title + ' · Voxelify' : 'Voxelify'); }
    // подробности, которые нужны только мини-плееру
    const num = v => (typeof v === 'number' && isFinite(v) ? v : 0), c = s.call && typeof s.call === 'object' ? s.call : null;
    const cov = typeof s.cover === 'string' && s.cover.length < 400000 && /^(data:image\/(png|jpeg|webp);base64,|https:\/\/)/.test(s.cover) ? s.cover : '';
    full = { pos: num(s.pos), dur: num(s.dur), vol: Math.max(0, Math.min(1, num(s.vol))), cover: cov,
      acc: typeof s.acc === 'string' && /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\))$/i.test(s.acc.trim()) ? s.acc.trim() : '',
      call: c ? { mute: !!c.mute, deaf: c.deaf == null ? null : !!c.deaf } : null,
      shuf: !!s.shuf, rep: [0, 1, 2].includes(s.rep) ? s.rep : 0, spd: typeof s.spd === 'string' ? s.spd.slice(0, 6) : '', slp: !!s.slp };
    if (fly && fly.isVisible()) flySend();
  });
  ipcMain.on('vx-ptt', (e, c) => { if (win && e.sender === win.webContents) pttSetup(c); });
});

if (!app.isPackaged && process.env.VX_TEST) global.vxTest = { cmd, sendFiles, now: () => now, ptt: () => ({ pttKey, hook: !!hook }), tray: () => tray && tray.getToolTip ? tray.getToolTip() : '', flyOpen: () => flyToggle(), fly: () => !!(fly && fly.isVisible()), flyShot: p => fly.webContents.capturePage().then(i => fs.writeFileSync(p, i.toPNG())), full: () => full, ctl: () => ctl && { by: ctl.by, key: ctl.key, r: ctl.r, bar: !!(ctl.bar && ctl.bar.isVisible()), bounds: ctl.bar.getBounds() }, share: id => { ptDisp = id; } };

app.on('activate', () => { if (!win) createWindow(false); else show(); });
app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => { globalShortcut.unregisterAll(); try { if (hook) hook.uIOhook.stop(); } catch (e) {} });
app.on('window-all-closed', () => { if (process.platform !== 'darwin' || quitting) app.quit(); });
