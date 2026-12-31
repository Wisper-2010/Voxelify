// Мост между сайтом Voxelify и программой. Сайт видит только window.vxDesk и ничего больше.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('vxDesk', {
  platform: process.platform,
  version: '1.0.0',
  // команды от программы: pp, next, prev, mute, deaf, pttd, pttu; vis:0/1 — окно спрятано или видно; up:N и up:ok — обновление
  onCmd: fn => ipcRenderer.on('vx-cmd', (_e, k) => fn(k)),
  // музыка, открытая через программу (двойной щелчок или «Открыть с помощью»)
  onFiles: fn => ipcRenderer.on('vx-files', (_e, list) => fn(list)),
  // что сейчас играет: для значка у часов и панели задач
  state: s => ipcRenderer.send('vx-state', s),
  // значок окна и у часов: картинка PNG; пусто — обычный
  icon: u => ipcRenderer.send('vx-icon', String(u || '')),
  // фон приложения для мини-плеера у часов: кадр JPEG; пусто — без фона
  flybg: u => ipcRenderer.send('vx-flybg', String(u || '')),
  // клавиша рации, чтобы работала и при свёрнутом окне
  ptt: c => ipcRenderer.send('vx-ptt', c),
  // запуск вместе с компьютером: login() читает, login(true / false) меняет; оба возвращают, как стоит сейчас
  // (на Linux не умеет, поэтому там login нет и сайт прячет строку)
  login: process.platform === 'linux' ? undefined : on => ipcRenderer.invoke('vx-login', typeof on === 'boolean' ? on : undefined),
  // вход через Google в обычном браузере; возвращает { idToken, accessToken } или null
  google: () => ipcRenderer.invoke('vx-google'),
  // друг показывает пальцем на экран: { by, name, hue, x, y, c }; null — убрать
  point: m => ipcRenderer.send('vx-point', m),
  // удалённое управление: ask спрашивает хозяина экрана, input передаёт мышь и клавиши, grab — «я сейчас управляю другом»
  ctl: {
    ask: o => ipcRenderer.invoke('vx-ctl-ask', o),
    input: m => ipcRenderer.send('vx-ctl-in', m),
    end: () => ipcRenderer.send('vx-ctl-end'),
    grab: on => ipcRenderer.send('vx-ctl-grab', on),
    onEnd: fn => ipcRenderer.on('vx-ctl-ended', () => fn())
  },
  // поискать обновление сейчас: 'none' — нет, 'load' — скачивается, 'ok' — скачано, 'page' — скачать со страницы, 'err' — нет связи
  check: () => ipcRenderer.invoke('vx-upcheck'),
  // поставить скачанное обновление сейчас
  update: () => ipcRenderer.send('vx-update'),
  ready: () => ipcRenderer.send('vx-ready')
});
