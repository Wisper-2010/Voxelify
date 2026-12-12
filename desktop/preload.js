// The bridge between the Voxelify site and the desktop program. The site only sees window.vxDesk.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('vxDesk', {
  platform: process.platform,
  version: '1.0.0',
  // commands from the program: pp, next, prev, mute, deaf, pttd, pttu
  onCmd: fn => ipcRenderer.on('vx-cmd', (_e, k) => fn(k)),
  // audio files opened with the program (double click or "Open with")
  onFiles: fn => ipcRenderer.on('vx-files', (_e, list) => fn(list)),
  // what is playing, for the tray and the taskbar
  state: s => ipcRenderer.send('vx-state', s),
  // push-to-talk key, so it works while the window is in the background
  ptt: c => ipcRenderer.send('vx-ptt', c),
  ready: () => ipcRenderer.send('vx-ready')
});
