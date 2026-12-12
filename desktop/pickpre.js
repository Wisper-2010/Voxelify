// Bridge for the "What to share" window used by screen sharing.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('vxPick', {
  onSources: fn => ipcRenderer.on('vx-sources', (_e, list, lang) => fn(list, lang)),
  choose: (id, audio) => ipcRenderer.send('vx-pick', id, audio)
});
