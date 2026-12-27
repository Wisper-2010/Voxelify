/* ─── Метки из файла, палитра обложки, текст песни, режим для машины ─── */
/* #Чтение меток из файла: ID3v2 (mp3) и блоки MP4/M4A */
const u32 = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const syn = (b, i) => ((b[i] & 127) << 21) | ((b[i + 1] & 127) << 14) | ((b[i + 2] & 127) << 7) | (b[i + 3] & 127);
const ascii = (b, i, j) => String.fromCharCode(...b.slice(i, j));
function decTxt(b, enc) {
  const d =
    enc === 1
      ? b[0] === 0xfe && b[1] === 0xff
        ? 'utf-16be'
        : 'utf-16le'
      : enc === 2
        ? 'utf-16be'
        : enc === 3
          ? 'utf-8'
          : cfg.lang === 'ru'
            ? 'windows-1251'
            : 'iso-8859-1';
  return new TextDecoder(d)
    .decode(b)
    .replace(/^\uFEFF/, '')
    .replace(/\0[\s\S]*$/, '');
}
function termAt(b, i, enc) {
  if (enc === 1 || enc === 2) {
    for (; i + 1 < b.length; i += 2) if (!b[i] && !b[i + 1]) return i;
    return b.length;
  }
  for (; i < b.length; i++) if (!b[i]) return i;
  return b.length;
}
function id3Frame(id, fr, out) {
  const enc = fr[0],
    w = enc === 1 || enc === 2 ? 2 : 1;
  if (id === 'TIT2') out.title = decTxt(fr.slice(1), enc);
  else if (id === 'TPE1') out.artist = decTxt(fr.slice(1), enc);
  else if (id === 'TALB') out.album = decTxt(fr.slice(1), enc);
  else if (id === 'USLT') out.lyrics = decTxt(fr.slice(termAt(fr, 4, enc) + w), enc);
  else if (id === 'APIC' && !out.pic) {
    const me = termAt(fr, 1, 0),
      mime = ascii(fr, 1, me),
      de = termAt(fr, me + 2, enc);
    out.pic = new Blob([fr.slice(de + w)], { type: mime.includes('/') ? mime : 'image/jpeg' });
  }
}
/* метки mp3: название, исполнитель, обложка, текст */
async function readID3(file, out) {
  const h = new Uint8Array(await file.slice(0, 10).arrayBuffer());
  if (ascii(h, 0, 3) !== 'ID3' || h[3] < 3) return;
  const buf = new Uint8Array(await file.slice(10, 10 + syn(h, 6)).arrayBuffer());
  let p = 0;
  while (p + 10 <= buf.length) {
    const id = ascii(buf, p, p + 4);
    if (!/^[A-Z0-9]{4}$/.test(id)) break;
    const len = h[3] === 4 ? syn(buf, p + 4) : u32(buf, p + 4);
    if (!len || p + 10 + len > buf.length) break;
    id3Frame(id, buf.slice(p + 10, p + 10 + len), out);
    p += 10 + len;
  }
}
const boxes = (b, s, e) => {
  const r = [];
  while (s + 8 <= e) {
    const sz = u32(b, s);
    if (sz < 8 || s + sz > e) break;
    r.push({ t: ascii(b, s + 4, s + 8), s: s + 8, e: s + sz });
    s += sz;
  }
  return r;
};
function mp4Parse(m, out) {
  const f = (l, t) => l.find(x => x.t === t),
    T = new TextDecoder();
  const ud = f(boxes(m, 0, m.length), 'udta'),
    me = ud && f(boxes(m, ud.s, ud.e), 'meta'),
    il = me && f(boxes(m, me.s + 4, me.e), 'ilst');
  if (!il) return;
  for (const it of boxes(m, il.s, il.e)) {
    const d = f(boxes(m, it.s, it.e), 'data');
    if (!d) continue;
    const pay = m.slice(d.s + 8, d.e);
    if (it.t === '\xA9nam') out.title = T.decode(pay);
    else if (it.t === '\xA9ART') out.artist = T.decode(pay);
    else if (it.t === '\xA9alb') out.album = T.decode(pay);
    else if (it.t === '\xA9lyr') out.lyrics = T.decode(pay);
    else if (it.t === 'covr') out.pic = new Blob([pay], { type: pay[0] === 0x89 ? 'image/png' : 'image/jpeg' });
  }
}
/* метки mp4 и m4a */
async function readMP4(file, out) {
  let pos = 0;
  while (pos + 8 <= file.size) {
    const h = new Uint8Array(await file.slice(pos, pos + 16).arrayBuffer());
    let sz = u32(h, 0),
      hd = 8;
    const ty = ascii(h, 4, 8);
    if (sz === 1) {
      sz = u32(h, 8) * 4294967296 + u32(h, 12);
      hd = 16;
    } else if (!sz) sz = file.size - pos;
    if (sz < 8) break;
    if (ty === 'moov') {
      if (sz < 64e6) mp4Parse(new Uint8Array(await file.slice(pos + hd, pos + sz).arrayBuffer()), out);
      return;
    }
    pos += sz;
  }
}
/* сам понимает формат файла и читает метки */
async function readTags(file) {
  const out = {};
  try {
    const ext = file.name.split('.').pop().toLowerCase();
    if (['mp4', 'm4a', 'm4v', 'mov'].includes(ext)) await readMP4(file, out);
    else await readID3(file, out);
  } catch (e) {}
  return out;
}
/* уменьшает картинку до размера обложки */
async function toCover(blob) {
  const im = await createImageBitmap(blob),
    c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d'),
    s = Math.min(im.width, im.height);
  x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 256, 256);
  return c.toDataURL('image/jpeg', 0.85);
}
async function readText(f) {
  const b = await f.arrayBuffer();
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(b);
  } catch (e) {
    return new TextDecoder(cfg.lang === 'ru' ? 'windows-1251' : 'iso-8859-1').decode(b);
  }
}

/* #Палитра из обложки: 5 цветов методом k-средних на копии 32×32; за ними идут неон и фон */
const palCache = new Map();
function rgbHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const mx = Math.max(r, g, b),
    mn = Math.min(r, g, b),
    l = (mx + mn) / 2,
    d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1)),
    h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}
function palFromHue(h) {
  return {
    acc: hsl2hex(h, 100, 66),
    cols: [
      hsl2hex(h, 70, 62),
      hsl2hex((h + 30) % 360, 65, 55),
      hsl2hex((h + 330) % 360, 65, 55),
      hsl2hex(h, 55, 22),
      hsl2hex(h, 40, 12)
    ],
    bgD: hsl2hex(h, 55, 7),
    bgL: hsl2hex(h, 100, 96)
  };
}
function palFromPx(d) {
  const px = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) px.push([d[i], d[i + 1], d[i + 2]]);
  if (!px.length) return null;
  let cs = [0, 1, 2, 3, 4].map(i => px[Math.floor((i * px.length) / 5)].slice()),
    cnt = [];
  for (let it = 0; it < 8; it++) {
    const sm = cs.map(() => [0, 0, 0, 0]);
    for (const p of px) {
      let bi = 0,
        bd = 1e9;
      for (let i = 0; i < 5; i++) {
        const c = cs[i],
          dd = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2;
        if (dd < bd) {
          bd = dd;
          bi = i;
        }
      }
      const q = sm[bi];
      q[0] += p[0];
      q[1] += p[1];
      q[2] += p[2];
      q[3]++;
    }
    cnt = sm.map(q => q[3]);
    cs = cs.map((c, i) => (sm[i][3] ? sm[i].slice(0, 3).map(v => v / sm[i][3]) : c));
  }
  const cl = cs
    .map((c, i) => ({ c, n: cnt[i], h: rgbHsl(...c) }))
    .filter(o => o.n)
    .sort((a, b) => b.n - a.n);
  const vivid = cl
    .filter(o => o.h[1] > 0.25 && o.h[2] > 0.15 && o.h[2] < 0.9)
    .sort((a, b) => b.h[1] * Math.sqrt(b.n) - a.h[1] * Math.sqrt(a.n))[0];
  if (!vivid) return null;
  const dark = cl.slice().sort((a, b) => a.h[2] - b.h[2])[0],
    bh = dark.h[1] > 0.2 ? dark.h[0] : vivid.h[0];
  return {
    acc: hsl2hex(vivid.h[0], Math.max(70, vivid.h[1] * 100), 66),
    cols: cl.map(o => rgb2hex(o.c)),
    bgD: hsl2hex(bh, 55, 7),
    bgL: hsl2hex(bh, 100, 96)
  };
}
async function palFor(t, cov) {
  if (cov === undefined) cov = t.cover;
  const k = t.id + '|' + (cov ? cov.length + cov.slice(-24) : 0);
  if (palCache.has(k)) return palCache.get(k);
  let r = null;
  if (cov) {
    try {
      const im = new Image();
      im.src = cov;
      await im.decode();
      const c = document.createElement('canvas');
      c.width = c.height = 32;
      const x = c.getContext('2d');
      x.drawImage(im, 0, 0, 32, 32);
      r = palFromPx(x.getImageData(0, 0, 32, 32).data);
    } catch (e) {}
  }
  if (!r) r = palFromHue(hue(t.name));
  palCache.set(k, r);
  return r;
}
async function setPal(t) {
  const p = await palFor(t);
  if (!queue[idx] || queue[idx].id !== t.id) return;
  PAL = p;
  if (E().palette) applyTheme();
}

/* #Текст песни по времени (LRC). Активная строка в цвете неона, поэтому следует за темой и радугой */
let curLy = null,
  lyI = -1,
  lyOff = 0,
  lySave = null;
function parseLrc(txt) {
  if (!txt || !txt.trim()) return null;
  const L = [];
  let off = 0,
    timed = false;
  for (const raw of txt.split(/\r?\n/)) {
    const m = raw.match(/^\s*((?:\[\d+:\d+(?:[.:]\d+)?\])+)(.*)$/);
    if (m) {
      timed = true;
      const text = m[2].replace(/<\d+:\d+(?:[.:]\d+)?>/g, '').trim();
      for (const t of m[1].matchAll(/\[(\d+):(\d+)(?:[.:](\d+))?\]/g))
        L.push({ t: +t[1] * 60 + +t[2] + (t[3] ? +('0.' + t[3]) : 0), s: text });
    } else {
      const o = raw.match(/^\s*\[offset:\s*([+-]?\d+)\]/i);
      if (o) off = +o[1] / 1000;
      else if (!/^\s*\[[a-z]+:/i.test(raw) && raw.trim()) L.push({ t: null, s: raw.trim() });
    }
  }
  return timed
    ? {
        timed: true,
        lines: L.filter(x => x.t !== null)
          .map(x => ({ t: Math.max(0, x.t - off), s: x.s }))
          .sort((a, b) => a.t - b.t)
      }
    : { timed: false, lines: L };
}
/* караоке: текущая строка заполняется цветом, пока поётся (от её времени до времени следующей) */
let kRaf = 0;
function kLoop() {
  kRaf = 0;
  if ($('lyr').hidden || !curLy || !curLy.timed) return;
  const L = curLy.lines,
    p = $('lyb2').children[lyI];
  if (p && lyI >= 0) {
    const t0 = L[lyI].t,
      t1 = lyI + 1 < L.length ? L[lyI + 1].t : t0 + 4,
      t = a.currentTime + 0.15 - lyOff;
    p.style.setProperty(
      '--k',
      Math.max(0, Math.min(100, ((t - t0) / Math.max(0.3, Math.min(t1 - t0, 8))) * 100)).toFixed(1) + '%'
    );
  }
  if (!a.paused) kRaf = requestAnimationFrame(kLoop);
}
a.addEventListener('play', () => {
  if (!kRaf) kRaf = requestAnimationFrame(kLoop);
});
function lyrDraw() {
  if (!kRaf) kRaf = requestAnimationFrame(kLoop);
  const t = queue[idx];
  $('lyt').textContent = t ? t.name : '';
  $('lyb2').innerHTML =
    curLy && curLy.lines.length
      ? curLy.lines.map((l, i) => `<p data-i="${i}"${curLy.timed ? ' class="tl"' : ''}>${esc(l.s) || '♪'}</p>`).join('')
      : `<p class="none">${esc(tr('No lyrics yet. Open “Edit tags” to paste lyrics or load an .lrc file.'))}</p>${t ? `<button id="lye">${esc(tr('Edit tags'))}</button>` : ''}`;
  $('lyo').hidden = !(curLy && curLy.timed);
  $('lyv').textContent = (lyOff > 0 ? '+' : '') + lyOff.toFixed(1) + ' s';
  lyI = -1;
  lyTick();
}
function lyTick() {
  if (!curLy || !curLy.timed) {
    if ($('ml').textContent) $('ml').textContent = '';
    return;
  }
  const L = curLy.lines,
    t = a.currentTime + 0.15 - lyOff;
  let i = -1;
  for (let k = 0; k < L.length; k++) {
    if (L[k].t <= t) i = k;
    else break;
  }
  if (i === lyI) return;
  lyI = i;
  $('ml').textContent = i >= 0 ? L[i].s : '';
  if ($('lyr').hidden) return;
  const ps = $('lyb2').children;
  [...ps].forEach((p, k) => {
    p.classList.toggle('on', k === i);
    p.classList.toggle('past', k < i);
  });
  if (i >= 0 && ps[i])
    ps[i].scrollIntoView({
      block: 'center',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    });
}
$('lyb').onclick = () => {
  $('lyr').hidden = false;
  lyrDraw();
};
$('lyx').onclick = () => ($('lyr').hidden = true);
$('lyr').onclick = e => {
  if (e.target === $('lyr')) $('lyr').hidden = true;
};
$('lyfs').onclick = () => {
  const on = $('lyr').classList.toggle('big');
  try {
    localStorage.setItem('voxelify-karaoke', on ? '1' : '');
  } catch (e) {}
  lyI = -1;
  lyTick();
};
try {
  if (localStorage.getItem('voxelify-karaoke')) $('lyr').classList.add('big');
} catch (e) {}
$('lyb2').onclick = e => {
  const p = e.target.closest('p[data-i]');
  if (p && curLy && curLy.timed) a.currentTime = curLy.lines[+p.dataset.i].t;
  else if (e.target.id === 'lye' && queue[idx]) {
    $('lyr').hidden = true;
    openEditor(queue[idx].id);
  }
};

/* #Редактор меток: название, исполнитель, альбом, обложка, текст (хранится в библиотеке, сам файл не меняется) */
let edId = null,
  edCover; // edCover: undefined — не менялась, null — удалена, строка — новая обложка
/* открыть редактор меток трека */
async function openEditor(id) {
  const t = tracks.find(x => x.id === id);
  if (!t) return;
  edId = id;
  edCover = undefined;
  edCube = undefined;
  $('tti').value = t.name;
  $('tar').value = t.artist || '';
  $('tal').value = t.album || '';
  $('tly').value = t.lyrics || '';
  $('tres').innerHTML = '';
  $('tnr').hidden = !t.neon;
  edShow(t.cover);
  $('ted').hidden = false;
}
function edShow(cov) {
  const t = tracks.find(x => x.id === edId);
  if (!t) return;
  $('tcv').innerHTML = cov
    ? `<img src="${cov}" width="96" height="96" alt="" style="border-radius:16px;object-fit:cover">`
    : cube(t.name, 96, edCube === undefined ? t.cubeC : edCube);
  $('tcub').style.setProperty('--c', (edCube === undefined ? t.cubeC : edCube) || '#ff6b9d');
  $('tcubr').hidden = !(edCube === undefined ? t.cubeC : edCube);
  palFor(t, cov || null).then(p => {
    $('tpal').innerHTML =
      p.cols.map(c => `<button class="dot" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('') +
      `<button class="cdot" id="tcust" aria-label="Custom color" style="--c:${(t.neon && t.neon.acc) || cfg.acc}"></button>`;
  });
}
let edCube;
$('tcub').onclick = () => {
  const t = tracks.find(x => x.id === edId);
  if (!t) return;
  const was = edCube,
    cur = () => (edCube === undefined ? t.cubeC : edCube),
    ap = c => {
      edCube = c;
      edShow(edCover === undefined ? t.cover : edCover);
    };
  pickColor(cur() || '#ff6b9d', {
    live: ap,
    ok: ap,
    cancel: () => {
      edCube = was;
      edShow(edCover === undefined ? t.cover : edCover);
    }
  });
};
$('tcubr').onclick = () => {
  const t = tracks.find(x => x.id === edId);
  edCube = null;
  edShow(edCover === undefined ? t && t.cover : edCover);
};
$('tpick').onclick = () => $('tfile').click();
$('tclr').onclick = () => {
  edCover = null;
  edShow(null);
};
$('tfile').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    edCover = await toCover(f);
    edShow(edCover);
  } catch (x) {}
};
$('tlrc').onclick = () => $('tlf').click();
$('tlf').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) $('tly').value = await readText(f);
};
$('tpal').onclick = async e => {
  if (e.target.closest('#tcust')) return trackPick();
  const d = e.target.closest('.dot');
  if (!d) return;
  const t = tracks.find(x => x.id === edId);
  if (!t) return;
  const [h, sa] = rgbHsl(...hex2rgb(d.dataset.c));
  t.neon = {
    ...pick(cfg, NEON),
    acc: hsl2hex(h, Math.max(70, sa * 100), cfg.theme === 'light' ? 46 : 66),
    rainbow: false,
    palette: false
  };
  await saveMeta(t);
  $('tnr').hidden = false;
  const c = queue[idx];
  if (c && c.id === t.id) {
    curNeon = t.neon;
    applyTheme();
    rainbowSync();
  }
  draw();
  toast(tr('Neon set for this track'));
};
$('tnr').onclick = async () => {
  const t = tracks.find(x => x.id === edId);
  if (!t) return;
  delete t.neon;
  await saveMeta(t);
  $('tnr').hidden = true;
  const c = queue[idx];
  if (c && c.id === t.id) {
    curNeon = null;
    applyTheme();
    rainbowSync();
  }
  draw();
};
$('tx').onclick = $('tcancel').onclick = () => ($('ted').hidden = true);
$('ted').onclick = e => {
  if (e.target === $('ted')) $('ted').hidden = true;
};
$('tsave').onclick = async () => {
  const t = tracks.find(x => x.id === edId);
  if (!t) return;
  Object.assign(t, {
    name: $('tti').value.trim() || t.name,
    artist: $('tar').value.trim(),
    album: $('tal').value.trim(),
    lyrics: $('tly').value
  });
  if (edCover !== undefined) {
    if (edCover) t.cover = edCover;
    else delete t.cover;
  }
  if (edCube !== undefined) {
    if (edCube) t.cubeC = edCube;
    else delete t.cubeC;
  }
  hc.delete(t);
  await saveMeta(t);
  $('ted').hidden = true;
  await refresh();
  const c = queue[idx];
  if (c && c.id === edId) {
    $('nt').textContent = c.name;
    $('ns').textContent = sub(c);
    $('cov').innerHTML = cover(c, 48);
    curLy = parseLrc(c.lyrics);
    lyI = -1;
    setPal(c);
  }
};

/* #Телефоны: мини-плеер внизу; нажатие открывает плеер на весь экран (закрывают жест вниз, ⌄ или «Назад») */
const ft = $('ft'),
  mob = () => matchMedia('(max-width:700px)').matches;
function fpCover() {
  const c = queue[idx];
  if (c) $('cov').innerHTML = cover(c, ft.classList.contains('full') ? 320 : 48);
}
function openFull() {
  if (ft.classList.contains('full')) return;
  ft.classList.add('full');
  document.documentElement.classList.add('fpon');
  fpCover();
  try {
    history.pushState({ fp: 1 }, '');
  } catch (e) {}
}
function closeFull(pop) {
  if (!ft.classList.contains('full')) return;
  ft.classList.remove('full');
  document.documentElement.classList.remove('fpon');
  fpCover();
  if (!pop && history.state && history.state.fp)
    try {
      history.back();
    } catch (e) {}
}
ft.addEventListener('click', e => {
  if (!mob() || ft.classList.contains('full') || Date.now() - swiped < 500) return;
  if (e.target.closest('button,input,a,.lk')) return;
  openFull();
});
$('fpx').onclick = () => closeFull();
/* #Режим для машины: огромные кнопки, крупное название, жест по обложке — следующий или предыдущий трек, нажатие — пауза. Экран не гаснет */
let carWL = null;
function carUpd() {
  const c = $('car');
  if (!c || c.hidden) return;
  const t = queue[idx];
  $('carc').innerHTML = t
    ? t.radio
      ? `<span class="carr">${ico('fm')}</span>` +
        (t.logo ? `<img class="carl" src="${esc(t.logo)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : '')
      : cover(t, 480)
    : cube('Voxelify', 480);
  $('carn').textContent = t ? t.name : tr('Nothing playing');
  $('cara').textContent = t ? sub(t) : '';
  $('carpp').innerHTML = ico(isPlaying() ? 'pause' : 'play');
}
async function carOpen() {
  if (!$('car').hidden) return;
  hideMenu();
  $('car').hidden = false;
  document.documentElement.classList.add('caron');
  carUpd();
  try {
    history.pushState({ car: 1 }, '');
  } catch (e) {}
  try {
    carWL = await navigator.wakeLock.request('screen');
  } catch (e) {}
}
function carClose(pop) {
  if ($('car').hidden) return;
  $('car').hidden = true;
  document.documentElement.classList.remove('caron');
  try {
    carWL && carWL.release();
  } catch (e) {}
  carWL = null;
  if (!pop && history.state && history.state.car)
    try {
      history.back();
    } catch (e) {}
}
document.addEventListener('visibilitychange', async () => {
  if (!document.hidden && !$('car').hidden && !carWL)
    try {
      carWL = await navigator.wakeLock.request('screen');
    } catch (e) {}
});
function volStep(d) {
  a.muted = false;
  ra.muted = false;
  a.volume = vol = Math.round(Math.min(1, Math.max(0, vol + d)) * 100) / 100;
  ra.volume = vol;
  $('vl').value = vol;
  volIcon();
  try {
    localStorage.setItem('voxellify-vol', vol);
  } catch (e) {}
  toast(tr('Volume') + ': ' + Math.round(vol * 100) + '%');
}
$('carx').onclick = () => carClose();
$('fpcar').onclick = () => carOpen();
addEventListener('popstate', () => carClose(true));
$('carpp').onclick = () => $('pp').click();
$('carnx').onclick = () => next(false);
$('carpv').onclick = () => prev();
$('carvu').onclick = () => volStep(0.1);
$('carvd').onclick = () => volStep(-0.1);
{
  let sx = 0,
    sy = 0,
    st = 0;
  const cc = $('carc');
  cc.addEventListener('pointerdown', e => {
    sx = e.clientX;
    sy = e.clientY;
    st = Date.now();
  });
  cc.addEventListener('pointerup', e => {
    const dx = e.clientX - sx,
      dy = e.clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      dx < 0 ? next(false) : prev();
    } else if (Math.abs(dx) < 14 && Math.abs(dy) < 14 && Date.now() - st < 600) $('pp').click();
  });
}
addEventListener(
  'keydown',
  e => {
    if ($('car').hidden) return;
    if (e.key === 'Escape') {
      e.stopImmediatePropagation();
      carClose();
    }
  },
  true
);
window.__carReady = true;
addEventListener('popstate', () => closeFull(true));
addEventListener('keydown', e => {
  if (
    e.key === 'Escape' &&
    ft.classList.contains('full') &&
    !document.querySelector('#set:not([hidden]),#sl:not([hidden]),#lyr:not([hidden]),#ted:not([hidden])')
  )
    closeFull();
});
matchMedia('(max-width:700px)').addEventListener('change', e => {
  if (!e.matches) closeFull();
});
/* жесты: вниз — закрыть большой плеер; влево и вправо по мини-плееру или большой обложке — сменить трек */
let swiped = 0;
{
  let x0 = null,
    y0 = null,
    onCov = false;
  ft.addEventListener(
    'touchstart',
    e => {
      if (e.target.closest('input')) return;
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
      onCov = !!e.target.closest('#cov');
    },
    { passive: true }
  );
  ft.addEventListener(
    'touchend',
    e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0,
        dy = e.changedTouches[0].clientY - y0,
        full = ft.classList.contains('full');
      x0 = null;
      if (full && dy > 90 && Math.abs(dy) > Math.abs(dx)) {
        closeFull();
        return;
      }
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4 && (!full || onCov) && queue.length) {
        swiped = Date.now();
        if (dx < 0) next(false);
        else {
          if (a.currentTime > 3) a.currentTime = 0;
          prev();
        }
      }
    },
    { passive: true }
  );
}
