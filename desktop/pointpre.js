// Мост прозрачного окна с пальцами друзей.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('vxPoint', { on: fn => ipcRenderer.on('vx-pt', (_e, m) => fn(m)) });
