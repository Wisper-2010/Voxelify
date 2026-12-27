/* ─── Основа: взять элемент, значки, настройки человека ─── */
const $ = id => document.getElementById(id),
  a = $('a');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/* Значки: один набор простых одноцветных рисунков SVG (линии, как у Feather) вместо эмодзи. Берут цвет текста, поэтому их красят неон и радуга */
const F = 'fill="currentColor" stroke="none"',
  IC = {
    play: `<path d="M7 4.5v15l12.5-7.5z" ${F}/>`,
    pause: `<rect x="6" y="4.5" width="4" height="15" rx="1" ${F}/><rect x="14" y="4.5" width="4" height="15" rx="1" ${F}/>`,
    prev: `<path d="M18 5v14L8.5 12z" ${F}/><path d="M6 5v14"/>`,
    next: `<path d="M6 5v14l9.5-7z" ${F}/><path d="M18 5v14"/>`,
    shuffle:
      '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>',
    repeat:
      '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
    repeat1:
      '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/><path d="M10.5 10.5l1.5-1v5.5"/>',
    rew: `<path d="M11 19l-9-7 9-7z" ${F}/><path d="M22 19l-9-7 9-7z" ${F}/>`,
    fwd: `<path d="M13 19l9-7-9-7z" ${F}/><path d="M2 19l9-7-9-7z" ${F}/>`,
    vol: `<path d="M11 5L6 9H2v6h4l5 4z" ${F}/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>`,
    vol1: `<path d="M11 5L6 9H2v6h4l5 4z" ${F}/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>`,
    mute: `<path d="M11 5L6 9H2v6h4l5 4z" ${F}/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>`,
    globe:
      '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    note: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    undo: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
    redo: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    edit: '<path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
    trash:
      '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>',
    car: '<path d="M5 17h14M3 17v-4l2.2-5.2A2 2 0 0 1 7 6.5h10a2 2 0 0 1 1.8 1.3L21 13v4"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/><path d="M3 13h18"/>',
    share:
      '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="13.5" x2="15.4" y2="17.5"/><line x1="15.4" y1="6.5" x2="8.6" y2="10.5"/>',
    fm: '<rect x="2" y="8" width="20" height="13" rx="2"/><path d="M6 8l12-5"/><circle cx="16" cy="14.5" r="3"/><line x1="5.5" y1="12" x2="10" y2="12"/><line x1="5.5" y1="15" x2="10" y2="15"/><line x1="5.5" y1="18" x2="10" y2="18"/>',
    battery:
      '<rect x="2" y="7" width="17" height="10" rx="2"/><line x1="22" y1="11" x2="22" y2="13"/><line x1="6" y1="10" x2="6" y2="14"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    heart:
      '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
    dl: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    ext: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    chev: '<polyline points="6 9 12 15 18 9"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    sort: '<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>',
    rainbow: '<path d="M2 18a10 10 0 0 1 20 0"/><path d="M6 18a6 6 0 0 1 12 0"/><path d="M10 18a2 2 0 0 1 4 0"/>',
    drop: '<path d="M12 2.7l5.66 5.65a8 8 0 1 1-11.31 0z"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
    minus: '<line x1="5" y1="12" x2="19" y2="12"/>',
    bars: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    queue:
      '<line x1="3" y1="6" x2="15" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="11" y2="18"/><path d="M16 14.5v7l5.5-3.5z" fill="currentColor" stroke="none"/>',
    more: `<circle cx="5" cy="12" r="1.9" ${F}/><circle cx="12" cy="12" r="1.9" ${F}/><circle cx="19" cy="12" r="1.9" ${F}/>`,
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    disc: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/>',
    search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    sliders:
      '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
    max: '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>',
    folder:
      '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/>',
    radio:
      '<circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/>',
    spark:
      '<path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
    users:
      '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    alarm: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3L2 6"/><path d="M22 6l-3-3"/>',
    palette:
      '<circle cx="13.5" cy="6.5" r="1.2"/><circle cx="17.5" cy="10.5" r="1.2"/><circle cx="8.5" cy="7.5" r="1.2"/><circle cx="6.5" cy="12.5" r="1.2"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.5-.75 1.5-1.5 0-.4-.15-.75-.4-1.03-.25-.28-.4-.62-.4-1.02 0-.83.67-1.45 1.5-1.45H16c3.3 0 6-2.7 6-6C22 5.96 17.5 2 12 2z"/>',
    snow: '<line x1="12" y1="2" x2="12" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="4.9" y1="4.9" x2="19.1" y2="19.1"/><line x1="19.1" y1="4.9" x2="4.9" y2="19.1"/><polyline points="9 3.5 12 6 15 3.5"/><polyline points="9 20.5 12 18 15 20.5"/><polyline points="3.5 9 6 12 3.5 15"/><polyline points="20.5 9 18 12 20.5 15"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    scissors:
      '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/>',
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="8" y1="22" x2="16" y2="22"/>',
    pip: '<rect x="2" y="4" width="20" height="16" rx="2"/><rect x="12" y="11" width="8" height="7" rx="1"/>',
    timer:
      '<circle cx="12" cy="14" r="8"/><line x1="12" y1="14" x2="12" y2="10"/><line x1="10" y1="2" x2="14" y2="2"/><line x1="12" y1="2" x2="12" y2="6"/>',
    award: '<circle cx="12" cy="8" r="6"/><polyline points="8.2 13.4 7 22 12 19 17 22 15.8 13.4"/>',
    run: '<circle cx="14" cy="4" r="2"/><path d="M6 21l3-6 3 2v5"/><path d="M9 15l2-6 4 3 3 1"/><path d="M11 9l-4 1-2 3"/>',
    obs: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M8 13v-2M11 13V9M14 13v-3M17 13v-1"/>',
    crown: '<path d="M4 18L2.5 7.5 8 11l4-6.5L16 11l5.5-3.5L20 18z"/><path d="M5 21h14"/>',
    book: '<path d="M12 6c-2.2-1.6-5-2-9-2v14c4 0 6.8.4 9 2 2.2-1.6 5-2 9-2V4c-4 0-6.8.4-9 2z"/><path d="M12 6v14"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    verified:
      '<path d="M12 2l2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z" fill="#3b9cff" stroke="#3b9cff"/><path d="M8 12.2l2.6 2.6L16.2 9" stroke="#fff" stroke-width="2.2"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/>',
    upload:
      '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    image:
      '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
    crownb:
      '<defs><linearGradient id="vxgo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset=".5" stop-color="#ff6ad5"/><stop offset="1" stop-color="#7c4dff"/></linearGradient></defs><path d="M12 1.5l8.5 3.2v6.1c0 5.2-3.6 9.6-8.5 11.7-4.9-2.1-8.5-6.5-8.5-11.7V4.7z" fill="url(#vxgo)" stroke="#fff6" stroke-width=".8"/><path d="M7.2 15.2l-.9-5.6 3 2.4L12 7l2.7 5 3-2.4-.9 5.6z" fill="#fff" stroke="none"/><rect x="7.4" y="15.8" width="9.2" height="1.6" rx=".6" fill="#fff" stroke="none"/>',
    shieldb:
      '<defs><linearGradient id="vxga" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9be7ff"/><stop offset=".55" stop-color="#3b9cff"/><stop offset="1" stop-color="#6d4dff"/></linearGradient></defs><path d="M12 1.5l8.5 3.2v6.1c0 5.2-3.6 9.6-8.5 11.7-4.9-2.1-8.5-6.5-8.5-11.7V4.7z" fill="url(#vxga)" stroke="#fff6" stroke-width=".8"/><path d="M12 6.5l1.6 3.3 3.6.5-2.6 2.5.6 3.6L12 14.7l-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill="#fff" stroke="none"/>',
    warn: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>'
  };
/* картинка значка по имени: ico('play') */
const ico = (n, c) =>
  `<svg class="i${c ? ' ' + c : ''}" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${IC[n] || ''}</svg>`;
document.querySelectorAll('i[data-i]').forEach(e => (e.outerHTML = ico(e.dataset.i))); // кнопки в разметке ниже содержат заготовки i data-i с именем значка
/* фоторедактор (файл 74): пока он открыт, его клавиши и вставка фото важнее остальных, поэтому слушаем первыми */
addEventListener('keydown', e => typeof edKey === 'function' && edKey(e), true);
addEventListener('paste', e => typeof edPasteEv === 'function' && edPasteEv(e), true);
/* цвет обложки без картинки: одно и то же название всегда даёт один оттенок */
const hue = s => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};
/* настройки по умолчанию; то, что выбрал человек, лежит в cfg */
const DEF = {
  sakown: '', // фон с темой, на котором человек сам выбрал другой цвет
  safe: true,
  saver: 'auto',
  winter: 'auto',
  sfx: '',
  s8d: false,
  acc: '#8b5cf6',
  bgc: null,
  glow: 60,
  theme: 'dark',
  cube: 'track',
  cubeC: '#ff6b9d',
  viz: 'off',
  vzh: 44,
  vzs: 100,
  fxrv: 0,
  fxpt: 0,
  fxbb: 0,
  uiv: 100,
  uip: 0,
  uil: 100,
  uim: true,
  cbk: true,
  ui: 'off',
  bgtpl: '',
  bgvar: '0',
  bgs: false,
  bgbeat: 'on',
  skin: 'voxel',
  bgon: false,
  bgdim: 45,
  bgbri: 100,
  bgblur: 0,
  boost: 100,
  bass: 0,
  treble: 0,
  rainbow: false,
  rspeed: 14,
  palette: false,
  lang: 'en',
  bshape: 'round',
  bsize: 'm',
  uisz: 'm',
  bplay: 'fill',
  hide: '',
  eq: '0,0,0,0,0,0,0,0,0,0',
  eqp: 'flat',
  eqon: true,
  lev: false,
  xf: 0,
  cstyle: 'vinyl',
  genres: '',
  track: 'all',
  nfx: '',
  vizc: null,
  font: 'sys',
  dens: 'cozy',
  pstyle: 'card',
  hh: '',
  cur: 'neon',
  csize: 1,
  cshim: true,
  cclick: true,
  ctap: true
};
let cfg = { ...DEF };
/* вид песни временный: в память всегда пишутся общие настройки (LKB), а не вид играющей песни (LKA) */
var LKA = null,
  LKB = null;
function lookSave() {
  let c = cfg;
  if (LKB) {
    const o = {};
    for (const k of Object.keys(LKA))
      if (cfg[k] !== LKA[k]) {
        delete LKA[k];
        delete LKB[k];
      } else o[k] = LKB[k];
    c = { ...cfg, ...o };
  }
  if (sheetOpen && scope === 'track' && snap) c = { ...c, ...pick(snap, LKALL) };
  return c;
}
const persist = () => {
  try {
    localStorage.setItem('voxellify-cfg', JSON.stringify(lookSave()));
  } catch (e) {}
};
