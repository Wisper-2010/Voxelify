// Мост полоски удалённого управления: умеет только одно — остановить.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('vxCtl', { stop: () => ipcRenderer.send('vx-ctl-stop') });
