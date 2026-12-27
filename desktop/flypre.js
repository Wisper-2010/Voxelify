// Мостик для окошка у часов: получает, что сейчас играет, и отправляет команды плееру.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('vxFly', {
  onState: fn => ipcRenderer.on('fly-state', (_e, s) => fn(s)),
  onBg: fn => ipcRenderer.on('fly-bg', (_e, u) => fn(u)),
  cmd: k => ipcRenderer.send('fly-cmd', String(k)),
  open: () => ipcRenderer.send('fly-open'),
  hide: () => ipcRenderer.send('fly-hide')
});
