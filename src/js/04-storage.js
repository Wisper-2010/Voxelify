/* ─── Хранилище на устройстве, помощники, длина файлов ─── */
/* Хранилище: IndexedDB на устройстве; если недоступно, список живёт, пока открыта вкладка */
let db = null,
  mem = [],
  memId = 1;
const req = r =>
  new Promise((ok, no) => {
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
async function initDB() {
  try {
    const o = indexedDB.open('voxellify', 1);
    o.onupgradeneeded = () => {
      o.result.createObjectStore('meta', { keyPath: 'id', autoIncrement: true });
      o.result.createObjectStore('blobs');
    };
    db = await req(o);
  } catch (e) {
    db = null;
    toast(tr('Storage unavailable: tracks will be lost when you close the page'));
  }
}
function libKeyOf(x) {
  return x ? (x.google ? x.google.uid : x.id) : '';
}
function libKey() {
  try {
    const v = JSON.parse(localStorage.getItem('voxelify-accs') || 'null');
    return libKeyOf(v && (v.list || []).find(x => x.id === v.cur));
  } catch (e) {
    return '';
  }
}
function libCurK() {
  if (typeof LIB !== 'undefined' && LIB) return LIB.key;
  try {
    const v = JSON.parse(localStorage.getItem('voxelify-libk'));
    if (typeof v === 'string') return v;
  } catch (e) {}
  return libKey();
}
function libOwner(t) {
  if (typeof t.own === 'string') return t.own;
  try {
    let v = localStorage.getItem('voxelify-lib0');
    if (v === null) {
      v = libKey();
      localStorage.setItem('voxelify-lib0', v);
    }
    return v;
  } catch (e) {
    return libCurK();
  }
}
/* Escape сначала убирает указывающий палец, и только потом закрывает окна */
/* при удалённом управлении клавиши уходят другу раньше всех горячих клавиш */
for (const n of ['keydown', 'keyup'])
  addEventListener(
    n,
    e => {
      if (window.rcKey && rcKey(e)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true
  );
addEventListener(
  'keydown',
  e => {
    if (e.key === 'Escape' && window.vxPtEsc && vxPtEsc()) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  true
);
async function listTracks() {
  const k = libCurK();
  return (await listTracks00()).filter(t => libOwner(t) === k);
}
async function listTracks00() {
  if (!db) return mem.map(m => m.meta);
  return req(db.transaction('meta').objectStore('meta').getAll());
}
/* узнаёт длину звукового файла, не проигрывая его (0, если браузер не ответил за 5 с) */
function probeDur(blob) {
  return new Promise(res => {
    let u = null,
      tm = 0;
    const e = new Audio(),
      end = v => {
        clearTimeout(tm);
        e.onloadedmetadata = e.onerror = null;
        e.removeAttribute('src');
        if (u) URL.revokeObjectURL(u);
        res(v);
      };
    tm = setTimeout(() => end(0), 5000);
    e.preload = 'metadata';
    e.onloadedmetadata = () => end(isFinite(e.duration) && e.duration > 0 ? Math.round(e.duration) : 0);
    e.onerror = () => end(0);
    u = URL.createObjectURL(blob);
    e.src = u;
  });
}
/* треки, добавленные до этой версии, получают длину в фоне по одному */
async function backfillDur() {
  let ch = false;
  for (const t of tracks.slice()) {
    if (t.dur || t.durNo) continue;
    try {
      const b = await getBlob(t.id);
      if (!b) continue;
      const d = await probeDur(b);
      if (d) t.dur = d;
      else t.durNo = 1;
      hc.delete(t);
      await saveMeta(t);
      ch = true;
    } catch (e) {}
  }
  if (ch) draw();
}
/* ниже дополнена 2 раза, все места: node tools/where.js putRaw */
async function putRaw(meta, file) {
  meta.own = libCurK();
  if (!meta.dur && file) {
    try {
      const d = (file.orig && (await probeDur(file.orig))) || (await probeDur(file));
      if (d) meta.dur = d;
    } catch (e) {}
  }
  if (!db) {
    meta.id = memId++;
    mem.push({ meta, blob: file });
    return meta.id;
  }
  const t = db.transaction(['meta', 'blobs'], 'readwrite');
  const id = await req(t.objectStore('meta').add(meta));
  t.objectStore('blobs').put(file, id);
  await new Promise(r => (t.oncomplete = r));
  return id;
}
async function getMetaById(id) {
  if (!db) {
    const m = mem.find(x => x.meta.id === id);
    return m && m.meta;
  }
  const tx = db.transaction('meta');
  return req(tx.objectStore('meta').get(id));
}
async function saveMeta(t) {
  if (!db) {
    const m = mem.find(x => x.meta.id === t.id);
    if (m) m.meta = t;
    return;
  }
  const tx = db.transaction('meta', 'readwrite');
  tx.objectStore('meta').put(t);
  await new Promise(r => (tx.oncomplete = r));
}
async function putTrack(file) {
  const fn = file.name,
    meta = { name: fn.replace(/\.[^.]+$/, ''), fn, size: file.size, added: Date.now() };
  const tg = await readTags(file.orig || file);
  if (tg.title) meta.name = tg.title;
  if (tg.artist) meta.artist = tg.artist;
  if (tg.album) meta.album = tg.album;
  if (tg.lyrics) meta.lyrics = tg.lyrics;
  if (tg.pic) {
    try {
      meta.cover = await toCover(tg.pic);
    } catch (e) {}
  }
  return putRaw(meta, file);
}
async function getBlob(id) {
  if (!db) return mem.find(m => m.meta.id === id).blob;
  return req(db.transaction('blobs').objectStore('blobs').get(id));
}
/* удалить трек. Ниже дополнена 2 раза, все места: node tools/where.js delTrack */
async function delTrack(id) {
  if (!db) {
    mem = mem.filter(m => m.meta.id !== id);
    return;
  }
  const t = db.transaction(['meta', 'blobs'], 'readwrite');
  t.objectStore('meta').delete(id);
  t.objectStore('blobs').delete(id);
  await new Promise(r => (t.oncomplete = r));
}
