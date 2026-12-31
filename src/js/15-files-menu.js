/* ─── Добавление файлов, резервные копии, контекстное меню ─── */
/* #Добавление файлов: окно выбора, перетаскивание, файлы с текстами, резервные копии */
/* Куда попадают новые файлы: открыто избранное — в избранное, открыт плейлист — в него. Брошенные на вкладку «Избранное» или на плейлист попадают туда откуда угодно */
function addDest() {
  if (pg) return {};
  if (tab === 'fav') return { fav: true };
  if (tab === 'pl' && plOpen && plById(plOpen)) return { pl: plOpen };
  return {};
}
/* ниже дополнена 2 раза, все места: node tools/where.js addFiles */
async function addFiles(fs, dest) {
  dest = dest || addDest();
  let n = 0,
    k = 0,
    dup = 0;
  const big = fs.length > 12,
    got = [],
    bad = [];
  for (let f of fs) {
    if (big && ++k % 10 === 0) toast(trf('Adding… {n} of {m}', { n: k, m: fs.length }));
    const ext = (f.name.split('.').pop() || '').toLowerCase();
    try {
      if (ext === 'voxelify') await importBackup(f);
      else if (ext === 'lrc' || ext === 'txt') await attachLyrics(f);
      else if (
        /^(audio|video)\//.test(f.type) ||
        ['mp3', 'm4a', 'wav', 'ogg', 'flac', 'aac', 'opus'].includes(ext) ||
        VIDX.test(f.name)
      ) {
        if (isVid(f) || ext === 'm4a') {
          const s = await vidSound(f);
          if (!s) {
            bad.push(f.name);
            continue;
          }
          f = s;
        }
        const ex = tracks.find(t => t.fn === f.name && t.size === f.size); // такой файл уже есть в библиотеке: берём его и не копируем снова
        if (ex) {
          got.push(ex.id);
          dup++;
        } else {
          const id = await putTrack(f);
          if (id != null) got.push(id);
          n++;
        }
      }
    } catch (err) {
      toast(tr('Not enough space on the device'));
    }
  }
  const p = dest.pl && plById(dest.pl);
  if (dest.fav && got.length) {
    got.forEach(favEnd);
  }
  if (p) got.forEach(id => plAdd(p.id, id));
  if (n || (dup && (dest.fav || p)))
    toast(
      (n ? tr('Added:') + ' ' + n : tr('Already in your library')) +
        (dest.fav && got.length ? ' → ' + tr('Favorites') : p && got.length ? ' → ' + p.name : '')
    );
  else if (dup) toast(tr('Already in your library'));
  if (bad.length) toast(bad[0] + (bad.length > 1 ? ' +' + (bad.length - 1) : '') + ': ' + tr('This browser doesn’t support this format'));
  await refresh();
  return got;
}
/* куда можно бросить: вкладки «Избранное» и «Плейлисты», плейлист (строка или плитка). Годятся файлы с компьютера и треки из списка */
const ROWT = 'text/x-voxelify-track';
/* куда упадёт то, что тянут мышью */
function dropTgt(e) {
  const t = e.target && e.target.closest ? e.target : null;
  if (!t) return null;
  const fv = t.closest('#tabs [data-t=fav],.tile[data-shelf=fav]');
  if (fv) return { el: fv, fav: true };
  const pr = t.closest('.plrow[data-pl],.tile[data-shelf]');
  if (pr) {
    const id = +(pr.dataset.pl || pr.dataset.shelf);
    if (plById(id)) return { el: pr, pl: id };
  }
  if (tab === 'pl' && plOpen && t.closest('#list')) return { el: null, pl: plOpen };
  if (tab === 'fav' && t.closest('#list')) return { el: null, fav: true };
  const pt = t.closest('#albb');
  if (pt) return { el: pt, pick: true };
  return null;
}
/* песня, которую сейчас тянут мышью */
let dragT = null,
  dropEl = null,
  springT = 0,
  springEl = null;
function dropMark(d, files) {
  if (dropEl && (!d || d.el !== dropEl)) {
    dropEl.classList.remove('dropon');
    dropEl = null;
  }
  if (d && d.el) {
    d.el.classList.add('dropon');
    dropEl = d.el;
  }
  if (files) {
    const p = d && d.pl && plById(d.pl);
    $('dz').firstElementChild.textContent =
      d && d.fav ? tr('Drop to add to Favorites') : p ? trf('Drop to add to {name}', { name: p.name }) : tr('Drop files here');
  }
  // задержите над вкладкой на миг — она откроется, и можно бросить на плейлист внутри
  const tb = d && d.el && d.el.matches('#tabs [data-t],#albb') ? d.el : null;
  if (tb !== springEl) {
    clearTimeout(springT);
    springEl = tb;
    if (tb && !tb.classList.contains('on'))
      springT = setTimeout(() => {
        tb.click();
      }, 650);
  }
}
/* прикрепить файл с текстом к песне */
async function attachLyrics(f) {
  const base = norm(f.name.replace(/\.[^.]+$/, '')),
    t = tracks.find(x => norm(x.name) === base || norm((x.fn || '').replace(/\.[^.]+$/, '')) === base);
  if (!t) {
    toast(trf('No track matches {name}', { name: f.name }));
    return;
  }
  t.lyrics = await readText(f);
  hc.delete(t);
  await saveMeta(t);
  toast(trf('Lyrics added to {name}', { name: t.name }));
}
/* сохранить всю библиотеку в один файл */
async function exportBackup(share) {
  const ts = tracks.slice().sort((x, y) => x.added - y.added),
    parts = [],
    hd = [],
    ids = [];
  for (const t of ts) {
    const b = await getBlob(t.id);
    if (!b) continue;
    const m = { ...t };
    delete m.id;
    m.size = b.size;
    m.mime = b.type;
    hd.push(m);
    parts.push(b);
    ids.push(t.id);
  }
  const H = new TextEncoder().encode(
      JSON.stringify({
        v: 1,
        app: 'voxelify',
        tracks: hd,
        favs: ids.map((id, i) => (favs.has(id) ? i : -1)).filter(i => i >= 0),
        pls: pls.map(p => ({ name: p.name, ids: p.ids.map(id => ids.indexOf(id)).filter(i => i >= 0) })),
        cfg,
        lh: Object.fromEntries(ids.map((id, i) => [i, lh[id]]).filter(x => x[1])),
        ls: { ...ls, t: Object.fromEntries(ids.map((id, i) => [i, ls.t[id]]).filter(x => x[1])) }
      })
    ),
    len = new Uint8Array(4);
  new DataView(len.buffer).setUint32(0, H.length);
  const blob = new Blob([new TextEncoder().encode('VOXBK1\n'), len, H, ...parts], { type: 'application/octet-stream' }),
    el = document.createElement('a');
  const name = 'voxelify-backup-' + new Date().toISOString().slice(0, 10) + '.voxelify';
  if (share === true) {
    try {
      const file = new File([blob], name, { type: 'application/octet-stream' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Voxelify' });
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  el.href = URL.createObjectURL(blob);
  el.download = name;
  document.body.appendChild(el);
  el.click();
  el.remove();
  setTimeout(() => URL.revokeObjectURL(el.href), 60000);
  toast(tr(share === true ? 'File saved. Send it to the other device and open it there with “Import backup”.' : 'Backup saved'));
}
$('bexp').onclick = () => exportBackup(false);
$('bsend').onclick = () => exportBackup(true);
$('bimp').onclick = () => $('bfile').click();
$('bfile').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) await importBackup(f);
};

$('srt').onclick = () => {
  sortBy = SORTS[(SORTS.findIndex(x => x[0] === sortBy) + 1) % SORTS.length][0];
  try {
    localStorage.setItem('voxelify-sort', sortBy);
  } catch (e) {}
  setSort();
  draw();
};
$('q').onkeydown = e => {
  if (e.key === 'Escape') {
    e.target.value = '';
    draw();
  } else if (e.key === 'Enter') {
    const l = shown();
    if (l.length) {
      addRecent(e.target.value);
      queue = l;
      play(0);
      e.target.blur();
    }
  }
};
let dragN = 0;
/* файлы с компьютера. Обложка песни, которую тянут внутри приложения, для браузера тоже «файл» — её не считаем */
const hasFiles = e => !dragT && e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
addEventListener('dragenter', e => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  dragN++;
  $('dz').hidden = false;
});
addEventListener('dragover', e => {
  const row = e.dataTransfer && [...(e.dataTransfer.types || [])].includes(ROWT);
  if (!hasFiles(e) && !row) return;
  const d = dropTgt(e);
  if (hasFiles(e)) {
    e.preventDefault();
    dropMark(d, true);
  } else if (d) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    dropMark(d, false);
  } else dropMark(null, false);
});
addEventListener('dragleave', e => {
  if (!hasFiles(e)) return;
  if (--dragN <= 0) {
    dragN = 0;
    $('dz').hidden = true;
    dropMark(null, true);
  }
});
addEventListener('drop', async e => {
  const dt = e.dataTransfer,
    d = dropTgt(e);
  dropMark(null, true);
  clearTimeout(springT);
  springEl = null;
  const t = dt && [...(dt.types || [])].includes(ROWT) ? dragT : null;
  if (t) {
    e.preventDefault();
    dragDone();
    if (!d) return;
    /* песня из интернета сначала попадает в библиотеку */
    const rid = tracks.some(x => x.id === t.id) ? t.id : await saveRemote(t, !!d.fav);
    if (rid == null) return;
    if (d.fav) {
      if (tab === 'fav') ordMine();
      await favEnd(rid);
      draw();
      toast(tr('Added to favorites'));
    } else if (d.pl) {
      const p = plById(d.pl);
      if (plAdd(d.pl, rid)) {
        toast(trf('Added to {name}', { name: p.name }));
        draw();
      } else toast(tr('Already in this album'));
    } else if (d.pick) openPicker(rid);
    return;
  }
  if (!hasFiles(e)) return;
  e.preventDefault();
  dragN = 0;
  $('dz').hidden = true;
  const fs = await dropFiles(dt);
  if (d && d.pick) {
    const got = await addFiles(fs, {});
    if (got.length === 1) openPicker(got[0]);
    return;
  }
  addFiles(fs, d ? { fav: d.fav, pl: d.pl } : undefined);
});
/* песню можно тянуть мышью в избранное или в плейлист откуда угодно: из списка, с карточки, из очереди, из плеера */
function dragTrack(el) {
  if (!el || !el.closest) return null;
  const r = el.closest('#list .row[data-id]'),
    t = r ? tracks.find(x => x.id === +r.dataset.id) : ctxTrack(el)[0];
  return t && !t.radio ? t : null;
}
/* карточка и обложка в плеере становятся перетаскиваемыми, когда на них нажали */
document.addEventListener('pointerdown', e => {
  const b = e.pointerType === 'mouse' && e.target.closest('.card,.qrow,#cov');
  if (b && dragTrack(b)) b.draggable = true;
});
document.addEventListener('dragstart', e => {
  const t = !e.defaultPrevented && dragTrack(e.target);
  if (!t) return;
  dragT = t;
  e.dataTransfer.setData(ROWT, String(t.id));
  e.dataTransfer.effectAllowed = 'copyMove';
  document.documentElement.classList.add('rowdrag');
});
/* песню отпустили или передумали */
function dragDone() {
  dragT = null;
  rdId = 0;
  document.documentElement.classList.remove('rowdrag');
  dropMark(null, false);
  clearTimeout(springT);
  springEl = null;
}
document.addEventListener('dragend', dragDone);
/* список перерисовался во время переноса — тогда dragend не приходит, но мышь снова двигается сама по себе */
document.addEventListener('pointermove', () => dragT && dragDone(), { passive: true });
setSort();
/* Время текста: сдвиг всех строк шагами по 0,5 с (запоминается для трека) */
function lyOffSet(v) {
  const t = queue[idx];
  if (!t) return;
  t.lyOff = Math.round(v * 10) / 10;
  lyOff = t.lyOff;
  $('lyv').textContent = (lyOff > 0 ? '+' : '') + lyOff.toFixed(1) + ' s';
  lyI = -1;
  lyTick();
  clearTimeout(lySave);
  lySave = setTimeout(() => saveMeta(t), 400);
}
$('lym').onclick = () => lyOffSet(((queue[idx] && queue[idx].lyOff) || 0) - 0.5);
$('lyp').onclick = () => lyOffSet(((queue[idx] && queue[idx].lyOff) || 0) + 0.5);
/* Поиск текста в LRCLIB (свободная база) по желанию. Работает только по кнопке и отправляет введённые название и исполнителя */
let edRes = [];
$('tfind').onclick = async () => {
  const t = tracks.find(x => x.id === edId),
    ti = $('tti').value.trim(),
    ar = $('tar').value.trim(),
    box = $('tres');
  if (!t || !ti) return;
  box.innerHTML = `<small>${esc(tr('Searching…'))}</small>`;
  try {
    const ctl = new AbortController(),
      to = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(
      'https://lrclib.net/api/search?' +
        (ar ? 'track_name=' + encodeURIComponent(ti) + '&artist_name=' + encodeURIComponent(ar) : 'q=' + encodeURIComponent(ti)),
      { signal: ctl.signal }
    );
    clearTimeout(to);
    if (!r.ok) throw new Error('http');
    let L = (await r.json()).filter(x => x.syncedLyrics || x.plainLyrics);
    const d = await durOf(t);
    L.sort((x, y) => (d ? Math.abs(x.duration - d) - Math.abs(y.duration - d) : 0) || !!y.syncedLyrics - !!x.syncedLyrics);
    edRes = L = L.slice(0, 8);
    box.innerHTML = L.length
      ? L.map(
          (x, i) =>
            `<button data-i="${i}"><b>${esc(x.artistName || '')} — ${esc(x.trackName || '')}</b><br><small>${esc(x.albumName || '')} · ${fmt(x.duration)} · ${esc(tr(x.syncedLyrics ? 'synced' : 'plain'))}</small></button>`
        ).join('')
      : `<small>${esc(tr('No lyrics found'))}</small>`;
  } catch (e) {
    box.innerHTML = '';
    toast(tr('Lyrics search is not available here'));
  }
};
$('tres').onclick = e => {
  const b = e.target.closest('button[data-i]');
  if (!b) return;
  const x = edRes[+b.dataset.i];
  $('tly').value = x.syncedLyrics || x.plainLyrics || '';
  $('tres').innerHTML = '';
};
showRecent();
function askDelete(id) {
  ask('Delete?', async () => {
    const cur = queue[idx] && queue[idx].id === id;
    if (cur) {
      a.pause();
      a.removeAttribute('src');
      $('nt').textContent = 'Nothing playing';
      $('ns').textContent = 'Pick a track from the list';
      i18n();
    }
    const qi = queue.findIndex(x => x.id === id);
    if (qi >= 0) {
      queue.splice(qi, 1);
      idx = cur ? -1 : qi < idx ? idx - 1 : idx;
    }
    if (pre && pre.id === id) {
      URL.revokeObjectURL(pre.url);
      pre = null;
    }
    nextIdx = -1;
    await delTrack(id);
    favs.delete(id);
    saveFav();
    refresh();
  });
}
/* #Своё контекстное меню: правая кнопка или долгое нажатие на экране */
const cm = $('cm');
let cmActs = [],
  cmOpen = false,
  /* когда меню открылось и когда закрылось */
  cmAt = 0,
  cmShutAt = 0,
  cmRow = null,
  lpT = null,
  lpFired = 0;
const VIZ = ['cubes', 'bars', 'wave', 'mirror', 'peaks', 'ribbon', 'dots', 'off'],
  VIZN = {
    mirror: 'Mirror',
    peaks: 'Peaks',
    ribbon: 'Ribbon',
    dots: 'Dots',
    cubes: 'Cubes',
    bars: 'Bars',
    wave: 'Wave',
    off: 'Off'
  };
const extOf = t => {
  const m = (t.fn || '').match(/\.([a-z0-9]+)$/i);
  return m ? m[1].toLowerCase() : 'mp3';
};
async function downloadTrack(id) {
  const t = tracks.find(x => x.id === id),
    b = t && (await getBlob(id));
  if (!b) return;
  const nm = /\.[a-z0-9]+$/i.test(t.fn || '') ? t.fn : t.name + '.' + extOf(t),
    u = URL.createObjectURL(b),
    el = document.createElement('a');
  el.href = u;
  el.download = nm;
  document.body.appendChild(el);
  el.click();
  el.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
/* радио: почти бесконечная подборка — этот трек, его исполнитель и альбом, избранное и частое, потом остальное */
function radio(id) {
  const s0 = tracks.find(t => t.id === id);
  if (!s0) return;
  const mix = l =>
    l
      .map(v => [Math.random(), v])
      .sort((x, y) => x[0] - y[0])
      .map(x => x[1]);
  const rest = tracks.filter(t => t.id !== id),
    near = mix(rest.filter(t => (s0.artist && t.artist === s0.artist) || (s0.album && t.album === s0.album))),
    liked = mix(rest.filter(t => !near.includes(t) && (favs.has(t.id) || (lh[t.id] && lh[t.id].n >= 2)))),
    other = mix(rest.filter(t => !near.includes(t) && !liked.includes(t)));
  const out = [s0];
  while (near.length || liked.length || other.length) {
    for (const [l, c] of [
      [near, 2],
      [liked, 1],
      [other, 1]
    ])
      for (let k = 0; k < c && l.length; k++) out.push(l.shift());
  }
  queue = out;
  uq = [];
  if (shuffle) {
    shuffle = false;
    $('sh').classList.remove('on');
  }
  if (repeat !== 1) {
    repeat = 1;
    $('rp').classList.add('on');
    $('rp').innerHTML = ico('repeat');
  }
  play(0);
  toast(trf('Radio: {name}', { name: s0.name }));
}
function playNow(t) {
  queue = shown();
  let i = queue.findIndex(x => x.id === t.id);
  if (i < 0) {
    queue = [t];
    i = 0;
  }
  play(i);
}
function qChanged() {
  if (pre) {
    URL.revokeObjectURL(pre.url);
    pre = null;
  }
  preload();
  qDraw();
}
function playNext(id) {
  const t = tracks.find(x => x.id === id);
  if (!t) return;
  if (!a.src || !queue[idx]) {
    playNow(t);
    return;
  }
  if (queue[idx].id === id) return;
  uq = uq.filter(x => x !== id);
  uq.unshift(id);
  qChanged();
  toast(trf('Playing next: {name}', { name: t.name }));
}
function addQueue(id) {
  const t = tracks.find(x => x.id === id);
  if (!t) return;
  if (!a.src || !queue[idx]) {
    playNow(t);
    return;
  }
  uq.push(id);
  qChanged();
  toast(trf('Added to queue: {name}', { name: t.name }));
}
/* Окно очереди: сейчас играет, «далее в очереди» (порядок стрелками или мышью), потом остальной список */
const qRow = (t, attrs, btns) =>
  `<div class="qrow" ${attrs}>${cover(t, 40)}<div class="n"><b>${esc(t.name)}</b><small>${esc([t.artist, t.dur ? fmt(t.dur) : ''].filter(Boolean).join(' · '))}</small></div>${btns || ''}</div>`;
function qDraw() {
  if ($('qp').hidden) return;
  const c = queue[idx],
    ut = uq.map(id => tracks.find(x => x.id === id)).filter(Boolean);
  const rest = [];
  if (queue.length && !(repeat === 2)) {
    for (let k = 1; k < queue.length && rest.length < 60; k++) {
      const j = idx + k;
      if (j >= queue.length && repeat !== 1) break;
      rest.push(j % queue.length);
    }
  }
  $('qpl').innerHTML =
    (c ? `<h3>${esc(tr('Now playing'))}</h3>` + qRow(c, 'data-qnow="1"') : '') +
    (ut.length
      ? `<h3>${esc(tr('Next in queue'))}<button class="g qclr" data-qclr="1">${esc(tr('Clear'))}</button></h3>` +
        ut
          .map((t, i) =>
            qRow(
              t,
              `data-u="${i}" draggable="true"`,
              `<button class="g" data-up="${i}" aria-label="${esc(tr('Move up'))}" ${i ? '' : 'disabled'}>${ico('chev', 'up')}</button><button class="g" data-dn="${i}" aria-label="${esc(tr('Move down'))}" ${i < ut.length - 1 ? '' : 'disabled'}>${ico('chev')}</button><button class="g" data-rm="${i}" aria-label="${esc(tr('Remove'))}">${ico('x')}</button>`
            )
          )
          .join('')
      : '') +
    (rest.length
      ? `<h3>${esc(tr('Next from the list'))}${shuffle ? `<small>${esc(tr('Shuffle is on: the order is random'))}</small>` : ''}</h3>` +
        rest.map(j => qRow(queue[j], `data-ci="${j}"`)).join('')
      : '') +
    (!c && !ut.length ? `<p class="empty" data-vxm="broken">${esc(tr('Queue is empty'))}</p>` : '');
}
function qOpen() {
  $('qp').hidden = false;
  qDraw();
}
function qMove(i, j) {
  if (j < 0 || j >= uq.length || i === j) return;
  const [x] = uq.splice(i, 1);
  uq.splice(j, 0, x);
  qChanged();
}
function toggleFav(id) {
  if (favs.delete(id)) saveFav();
  else favEnd(id);
  draw();
}

/* кнопка ⋯ у трека: избранное, правка, удаление, играть следующим, добавить в плейлист (со списком плейлистов) */
function rowMenu(t) {
  return trackMenu(t);
} // кнопка ⋯ показывает то же меню, что и правая кнопка
/* Правая кнопка (или долгое нажатие) на треке: в списке, на карточке, в очереди и в плеере */
/* где открыто последнее меню: подменю встаёт на то же место */
let ctxXY = [0, 0];
const reopen = items => setTimeout(() => showMenu(ctxXY[0], ctxXY[1], items), 0);
/* Меню трека: правая кнопка, долгое нажатие, кнопка ⋯. Здесь собирается список пунктов, trackGroups раскладывает его по группам */
function trackMenu(t) {
  const info = { ic: 'info', l: tr('Track info'), f: () => tiOpen(t) };
  if (t.radio) return [info, ...radioMenu(t)];
  /* трек, добавленный ссылкой, тоже лежит в библиотеке: у него полное меню */
  const linked = t.ls && t._ls && typeof t.id === 'number',
    own = !t.stream || linked;
  return trackGroups([
    ...(t.tg
      ? []
      : [
          { ic: 'send', l: tr('Share in a chat') + '…', top: 1, f: () => shPick(t, false) },
          { ic: 'users', l: tr('Listen together') + '…', f: () => shPick(t, true) }
        ]),
    ...(!t.tg && myUid()
      ? [{ ic: 'pin', l: tr(pinHas(t) ? 'Unpin from profile' : 'Pin to profile'), f: () => pinToggle(t) }]
      : []),
    ...(tracks.some(x => x.id === t.id)
      ? [{ ic: 'send', l: tr('Send as a file'), f: () => sendOpen({ ts: [t], name: t.name }) }]
      : []),
    info,
    ...(xfOwn(t)
      ? [{ ic: 'devices', l: tr('Send to my device') + '…', s: tr('My devices') + '…', f: () => xfPick(['t:' + t.id]) }]
      : []),
    ...(own ? trackLibItems(t) : remoteMenu(t))
  ]);
}
/* пункты трека из библиотеки. s — короткая надпись для маленькой кнопки */
function trackLibItems(t) {
  const f = favs.has(t.id),
    inPl = tab === 'pl' && plOpen && plHas(plOpen, t.id);
  return [
    { ic: 'list', l: tr('Move to') + '…', f: () => reopen(moveMenu(t)) },
    { ic: 'heart', l: tr(f ? 'Remove from favorites' : 'Add to favorites'), on: f, f: () => toggleFav(t.id) },
    { ic: 'edit', l: tr('Edit') + '…', f: () => openEditor(t.id) },
    { ic: 'scissors', l: tr('Cut a ringtone') + '…', f: () => cutOpen(t) },
    ...roomItems(t),
    { ic: 'drop', l: tr('Own neon for this track') + '…', s: tr('Neon color') + '…', f: () => trackNeon(t) },
    { ic: 'brush', l: tr('Own look') + '…', f: () => lookFor(t) },
    ...(t.look
      ? [{ ic: 'x', l: tr('Use the common look'), f: () => lookReset(t) }]
      : t.neon
        ? [{ ic: 'x', l: tr('Use the common neon'), f: () => trackNeonReset(t) }]
        : []),
    { ic: 'next', l: tr('Play next'), f: () => playNext(t.id) },
    { ic: 'queue', l: tr('Add to queue'), f: () => addQueue(t.id) },
    { ic: 'radio', l: tr('Track radio'), f: () => radio(t.id) },
    ...(t.lic ? [{ ic: 'copy', l: tr('Copy credit for your video') + ' (' + t.lic.name + ')', f: () => copyCredit(t) }] : []),
    ...(t.artist ? [{ ic: 'user', l: tr('Go to artist'), f: () => openPage('artist', t.artist) }] : []),
    ...(inPl
      ? [
          {
            ic: 'minus',
            l: tr('Remove from album'),
            f: () => {
              const p = plById(plOpen);
              plRemove(plOpen, t.id);
              toast(trf('Removed from {name}', { name: p.name }));
              draw();
            }
          }
        ]
      : []),
    {
      ic: 'dl',
      l: trf('Download {ext} from library', { ext: '.' + extOf(t) }),
      s: tr('Download') + ' .' + extOf(t),
      f: () => downloadTrack(t.id)
    },
    cardItem(t),
    { ic: 'trash', l: tr('Delete from library'), danger: 1, f: () => askDelete(t.id) }
  ];
}
/* пункты для «Слушать вместе»: гость предлагает трек, все пополняют список комнаты */
function roomItems(t) {
  if (!window.__togReady || !T) return [];
  return [
    ...(togGuest() && T.joined ? [{ ic: 'send', l: tr('Suggest to the room'), f: () => togSuggest(t) }] : []),
    { ic: 'list', l: tr('Add to the room playlist'), f: () => cpAdd(t) }
  ];
}
/* Раскладка меню трека: ряд быстрых значков, эффекты звука, группа «Трек», группа «Поделиться», удаление в конце */
function trackGroups(L) {
  const QUICK = ['heart', 'next', 'queue', 'edit'],
    FIRST = ['info', 'drop', 'image', 'list', 'radio', 'scissors'],
    SHARE = ['users', 'send', 'devices', 'dl', 'share', 'copy'],
    q = [],
    a = [],
    s = [],
    d = [];
  for (const x of L) {
    if (x.sep) continue;
    if (x.danger) d.push(x);
    else if (x.top || (QUICK.includes(x.ic) && !q.some(y => y.ic === x.ic))) q.push(x);
    else if (SHARE.includes(x.ic)) s.push(x);
    else a.push(x);
  }
  /* порядок: как в списках выше, остальное следом */
  const at = (l, x) => (l.includes(x.ic) ? l.indexOf(x.ic) : 9),
    by = l => (x, y) => at(l, x) - at(l, y);
  q.sort(by(QUICK));
  a.sort(by(FIRST));
  return [
    ...(q.length ? [{ quick: q }] : []),
    sfxChips(),
    ...(a.length ? [{ lbl: tr('Track'), grid: a }] : []),
    ...(s.length ? [{ lbl: tr('Share'), grid: s }] : []),
    ...(d.length ? [{ sep: 1 }, ...d] : [])
  ];
}
/* трек из интернета (Для вас): сначала сохраняем, дальше он как любой другой */
/* пункты трека из интернета, которого в библиотеке нет */
function remoteMenu(t) {
  /* трек исполнителя Voxelify */
  if (t.ct) return [...ctPlayerItems(t), ...fplItems(t)];
  const keep = async fav => {
    const id = await saveRemote(t, fav);
    return id && tracks.find(x => x.id === id);
  };
  return [
    {
      ic: 'play',
      l: tr('Play'),
      f: () => {
        queue = [t];
        uq = [];
        play(0);
      }
    },
    ...roomItems(t),
    { ic: 'heart', l: tr('Save to favorites'), f: () => keep(true) },
    { ic: 'plus', l: tr('Save to library'), f: () => keep(false) },
    {
      ic: 'list',
      l: tr('Move to') + '…',
      f: async () => {
        const x = await keep(false);
        if (x) reopen(moveMenu(x));
      }
    },
    cardItem(t),
    ...fplItems(t)
  ];
}
/* «Переместить в…»: избранное или плейлист. Из открытого плейлиста трек уходит насовсем, в других местах добавляется */
function moveMenu(t) {
  const src = tab === 'pl' && plOpen && plHas(plOpen, t.id) ? plOpen : null;
  return [
    { ic: 'heart', l: tr('Favorites'), on: favs.has(t.id), f: () => moveTo(t, 'fav', src) },
    ...pls
      .filter(p => p.id !== src)
      .map(p => ({ ic: 'list', l: p.name, h: p.ids.includes(t.id) ? '✓' : '', f: () => moveTo(t, p.id, src) })),
    { sep: 1 },
    { ic: 'plus', l: tr('New album') + '…', f: () => plNameDlg(null, p => moveTo(t, p.id, src)) }
  ];
}
function moveTo(t, dest, src) {
  let name;
  if (dest === 'fav') {
    favEnd(t.id);
    name = tr('Favorites');
  } else {
    const p = plById(dest);
    if (!p) return;
    plAdd(p.id, t.id);
    name = p.name;
  }
  if (src && src !== dest) {
    plRemove(src, t.id);
    toast(trf('Moved to {name}', { name }));
  } else toast(trf('Added to {name}', { name }));
  draw();
}
let renId = null;
/* свой неон одного трека, из меню */
function trackNeon(t) {
  const had = t.neon,
    isCur = () => queue[idx] && queue[idx].id === t.id,
    mk = c => ({ ...pick(cfg, NEON), ...(had || {}), acc: c, rainbow: false, nfx: '', palette: false });
  pickColor((had && had.acc) || AC, {
    live: c => {
      if (isCur()) {
        curNeon = mk(c);
        applyTheme();
        rainbowSync();
      }
    },
    cancel: () => {
      if (isCur()) {
        curNeon = had || null;
        applyTheme();
        rainbowSync();
      }
    },
    ok: async c => {
      t.neon = mk(c);
      hc.delete(t);
      await saveMeta(t);
      if (isCur()) {
        curNeon = t.neon;
        applyTheme();
        rainbowSync();
      }
      draw();
      toast(tr('Neon set for this track'));
    }
  });
}
async function trackNeonReset(t) {
  delete t.neon;
  hc.delete(t);
  await saveMeta(t);
  if (queue[idx] && queue[idx].id === t.id) {
    curNeon = null;
    applyTheme();
    rainbowSync();
  }
  draw();
}
/* правая кнопка на визуализаторе */
function vizMenu() {
  return [
    {
      lbl: tr('Visualizer'),
      chips: VIZ.filter(v => v !== 'off')
        .map(v => ({
          l: tr(VIZN[v]) + (cfg.viz === v ? ' ✓' : ''),
          f: () => {
            cfg.viz = v;
            persist();
            applyAudio();
            syncSet();
          }
        }))
        .concat([
          {
            l: tr('Off'),
            f: () => {
              cfg.viz = 'off';
              persist();
              applyAudio();
              syncSet();
            }
          }
        ])
    },
    { sep: 1 },
    {
      ic: 'drop',
      l: tr('Own neon for the visualizer') + '…',
      f: () => {
        const p = cfg.vizc;
        pickColor(p || AC, {
          live: c => {
            cfg.vizc = c;
          },
          cancel: () => {
            cfg.vizc = p;
          },
          ok: c => {
            cfg.vizc = c;
            persist();
          }
        });
      }
    },
    ...(cfg.vizc
      ? [
          {
            ic: 'x',
            l: tr('Use the common neon'),
            f: () => {
              cfg.vizc = null;
              persist();
            }
          }
        ]
      : [])
  ];
}

/* Показать меню. x, y — место, row — строка, которую подсветить.
   items — список пунктов: {ic, l, f} — значок, надпись, действие; danger — красный; on — отмечен; {sep: 1} — черта.
   Есть ещё ползунок (range), галочка (check), ряд кнопок (chips) и группа (grid): смотрите cmHtml */
function showMenu(x, y, items, row) {
  hideMenu();
  /* меню должно быть выше любого окна, даже во весь экран */
  topLayer(cm);
  ctxXY = [x, y];
  cmAt = Date.now();
  cm.innerHTML = cmHtml(items);
  cm.hidden = false;
  cm.classList.remove('open');
  cm.style.visibility = 'hidden';
  /* не помещается справа или снизу — открывается в другую сторону */
  const w = cm.offsetWidth,
    h = cm.offsetHeight,
    vw = innerWidth,
    vh = innerHeight;
  let l = x,
    t = y;
  if (l + w > vw - 8) l = x - w;
  if (t + h > vh - 8) t = y - h;
  l = Math.max(8, Math.min(l, vw - w - 8));
  t = Math.max(8, Math.min(t, vh - h - 8));
  cm.style.left = l + 'px';
  cm.style.top = t + 'px';
  /* меню вырастает из места клика */
  cm.style.transformOrigin = `${x - l}px ${y - t}px`;
  cm.style.visibility = '';
  void cm.offsetWidth;
  cm.classList.add('open');
  cmOpen = true;
  if (row) {
    cmRow = row;
    row.classList.add('ctx');
  }
}
/* закрыть меню */
function hideMenu() {
  if (!cmOpen) return;
  cmShutAt = Date.now();
  cmOpen = false;
  cm.hidden = true;
  cm.classList.remove('open');
  if (cmRow) {
    cmRow.classList.remove('ctx');
    cmRow = null;
  }
}
/* меню альбома */
function plMenu(pid) {
  const p = plById(pid);
  return [
    { ic: 'play', l: tr('Play'), f: () => plPlay(pid, false) },
    { ic: 'shuffle', l: tr('Shuffle'), f: () => plPlay(pid, true) },
    { ic: 'share', l: tr('Share album'), f: () => shareAlbum(pid) },
    { ic: 'dl', l: tr('Export M3U playlist'), f: () => m3uExport(pid) },
    { ic: 'copy', l: tr('Copy credits for a video'), f: () => creditsCopy(plTracks(pid)) },
    { ic: 'edit', l: tr('Edit album') + '…', f: () => plNameDlg(pid) },
    ...(p ? [{ ic: 'send', l: tr('Send as a file'), f: () => sendOpen({ ts: plTracks(pid), pls: [p], name: p.name }) }] : []),
    { sep: 1 },
    { ic: 'trash', l: tr('Delete'), danger: 1, f: () => plDelAsk(pid) }
  ];
}
/* Правая кнопка или долгое нажатие: по месту tg решает, какое меню открыть. Первое подходящее место — ответ */
function openCtx(x, y, tg) {
  if (!tg || !tg.closest || tg.closest('#cm') || CTXSYN) return;
  const show = (items, row) => showMenu(x, y, items, row);
  let el;
  /* канал сервера */
  if ((el = tg.closest('#svc [data-svch]'))) return show(svChanItems(el.dataset.svch), el);
  /* название Voxelify */
  if (tg.closest('header h1')) return show(logoMenu());
  /* кнопки плеера */
  if ((el = tg.closest('#pp,#nx,#pv,#rp,#sh,#mute,#vl,#spd'))) return show(playerMenu(el.id));
  /* звук саундпада */
  if ((el = tg.closest('[data-padf],[data-dj],[data-rmpad]'))) return show(padMenu(el));
  /* закреплённый трек в своём профиле. Пальцем: пока держат, трек можно перетащить, меню откроется, когда отпустят (файл 43) */
  if ((el = pinCard(tg))) return PD.c && PD.touch ? undefined : show(pinMenu(+el.dataset.pin), el);
  /* друг в списке чатов */
  el = tg.closest('#chls [data-chm],#chls [data-chopen]');
  if (el && !tg.closest('[data-chp]')) {
    const uid = el.dataset.chm || pairOther(el.dataset.chopen, myUid()),
      L = personItems(uid);
    if (L.length) return show([...L, { ic: 'user', l: tr('Profile'), f: () => pubOpen(uid) }], el);
  }
  /* люди и сообщения */
  if (ctxSpecial(x, y, tg, !(window.event && window.event.type === 'contextmenu'))) return;
  /* визуализатор */
  if (tg.closest('#viz')) return show(vizMenu());
  /* трек: очередь, карточки, плеер */
  const [t, box] = ctxTrack(tg);
  if (t) return show(trackMenu(t), box);
  /* альбом */
  el = tg.closest('.tile[data-shelf]');
  if (el && plById(+el.dataset.shelf)) return show(plMenu(+el.dataset.shelf), el);
  if ((el = tg.closest('.plrow'))) return show(plMenu(+el.dataset.pl), el);
  if ((el = tg.closest('.albh')) && plOpen) return show(plMenu(plOpen), el);
  /* строка трека в списке */
  if ((el = tg.closest('.row'))) {
    const r = tracks.find(z => z.id === +el.dataset.id);
    if (r) show(trackMenu(r), el);
  }
}
/* какой трек под курсором вне общего списка: [трек, что подсветить] */
function ctxTrack(tg) {
  let el = tg.closest('.qrow'),
    t = null;
  /* очередь */
  if (el) {
    const d = el.dataset;
    if (d.qnow) t = queue[idx];
    else if (d.u != null) t = tracks.find(z => z.id === uq[+d.u]);
    else if (d.ci != null) t = queue[+d.ci];
    if (t) return [t, el];
  }
  /* карточка библиотеки */
  if ((el = tg.closest('.card[data-cp]')) && (t = tracks.find(z => z.id === +el.dataset.cp))) return [t, el];
  /* радиостанция */
  if ((el = tg.closest('.stc[data-st]')) && (t = rvL[+el.dataset.st])) return [t, el];
  /* карточки «Обзора» */
  if ((el = tg.closest('.rcard[data-rk]')) && (t = (discL[el.dataset.rk] || [])[+el.dataset.ri])) return [t, el];
  if ((el = tg.closest('[data-rrq]')) && (t = RRQ[+el.dataset.rrq])) return [t, el];
  /* то, что играет */
  if (tg.closest('#cov,#nt,#ns,#now .n')) return [queue[idx], null];
  return [null, null];
}
/* Меню браузера отключено везде, кроме полей ввода (там оно нужно для копирования и вставки) */
document.addEventListener('contextmenu', e => {
  if (e.target.closest('input[type=text],input[type=search],input[type=number],textarea')) return;
  e.preventDefault();
  if (e.pointerType === 'touch') lpFired = Date.now();
  if (Date.now() - lpFired < 900 && cmOpen) return;
  openCtx(e.clientX, e.clientY, e.target);
});
cm.addEventListener('click', e => {
  const b = e.target.closest('[data-i]');
  if (!b) return;
  const f = cmActs[+b.dataset.i];
  hideMenu();
  f && f();
});
document.addEventListener(
  'pointerdown',
  e => {
    if (cmOpen && !e.target.closest('#cm')) hideMenu();
  },
  true
);
['resize', 'blur'].forEach(ev => addEventListener(ev, hideMenu));
$('list').addEventListener('scroll', hideMenu, { passive: true });
addEventListener(
  'keydown',
  e => {
    if (!cmOpen) return;
    const its = [...cm.querySelectorAll('button')],
      n = its.length;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      hideMenu();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      const i = its.indexOf(document.activeElement),
        d = e.key === 'ArrowDown' ? 1 : n - 1;
      its[i < 0 ? (d === 1 ? 0 : n - 1) : (i + d) % n].focus();
    } else if (e.code === 'Space' && !cm.contains(document.activeElement)) {
      e.preventDefault();
      e.stopPropagation();
    } // Пока открыто меню, пробел не должен включать и останавливать музыку
    else if (e.key === 'Tab') hideMenu();
  },
  true
);
/* Долгое нажатие (в iOS нет события contextmenu; на Android браузер тоже его присылает, поэтому второе открытие пропускаем) */
document.addEventListener(
  'touchstart',
  e => {
    clearTimeout(lpT);
    if (e.touches.length !== 1) return;
    const p = e.touches[0],
      tg = e.target;
    if (tg.closest('input,textarea,select,#cm,#lyb2')) return;
    lpT = setTimeout(() => {
      if (cmOpen && Date.now() - cmAt < 900) return;
      lpFired = Date.now();
      openCtx(p.clientX, p.clientY, tg);
    }, 520);
  },
  { passive: true }
);
['touchend', 'touchmove', 'touchcancel'].forEach(ev => document.addEventListener(ev, () => clearTimeout(lpT), { passive: true }));
document.addEventListener(
  'click',
  e => {
    if (Date.now() - lpFired < 700 && !e.target.closest('#cm')) {
      e.stopPropagation();
      e.preventDefault();
    }
  },
  true
);
/* Радужный неон: пока включён, оттенок медленно идёт по кругу (примерно 14 обновлений в секунду хватает) */
let rbOn = false,
  rbLast = 0;
/* иней — ледяной мерцающий синий, огонь — дрожащий оранжево-жёлтый, в такт — неон вспыхивает вместе с басом */
/* var и объявление функции: fxC может понадобиться ещё при запуске (сохранённый эффект), раньше этой строки */
var fxLv = 0,
  fxBuf = null;
function hx(h, s, l) {
  return hsl2hex(((h % 360) + 360) % 360, Math.max(0, Math.min(100, s)), Math.max(0, Math.min(100, l)));
}
function fxC(k, base) {
  const t = performance.now() / 1000,
    lt = cfg.theme === 'light',
    r = Math.random;
  if (k === 'frost') {
    const gl = r() < 0.05 ? 1 : 0;
    return hx(
      197 + 9 * Math.sin(t * 0.9) + 6 * Math.sin(t * 2.6),
      62 + 22 * Math.sin(t * 1.3),
      (lt ? 42 : 79) + 5 * Math.sin(t * 1.9 + 1) + gl * (lt ? 6 : 12)
    );
  }
  if (k === 'fire') {
    const n = Math.sin(t * 2.3) * Math.sin(t * 0.71 + 1);
    return hx(22 + 15 * n + (r() - 0.5) * 9, 100, (lt ? 45 : 57) + 6 * Math.sin(t * 5.3) + (r() - 0.5) * 7);
  }
  if (k === 'beat') {
    let v = 0;
    if (an && !a.paused) {
      if (!fxBuf || fxBuf.length !== an.frequencyBinCount) fxBuf = new Uint8Array(an.frequencyBinCount);
      an.getByteFrequencyData(fxBuf);
      let sm = 0;
      const m = Math.max(3, Math.round(fxBuf.length * 0.06));
      for (let i = 1; i < m; i++) sm += fxBuf[i];
      v = Math.max(0, Math.min(1, (sm / (m - 1) - 95) / 140));
    }
    fxLv = fxLv || 0;
    fxLv = v > fxLv ? v : fxLv * 0.84;
    return hx(hexHue(base) + fxLv * 50, 100, (lt ? 40 : 58) + fxLv * (lt ? 14 : 24));
  }
  return base;
}
function rainbowTick(t) {
  if (!E().rainbow && !E().nfx) {
    rbOn = false;
    return;
  }
  requestAnimationFrame(rainbowTick);
  if (t - rbLast < (E().nfx === 'beat' ? 33 : 70)) return;
  const dt = rbLast ? (t - rbLast) / 1000 : 0;
  rbLast = t;
  rbH = (rbH + dt * cfg.rspeed) % 360;
  applyTheme(true);
}
function rainbowSync() {
  if ((E().rainbow || E().nfx) && !rbOn) {
    rbOn = true;
    rbLast = 0;
    requestAnimationFrame(rainbowTick);
  }
}
$('rbow').onclick = () => {
  cfg.rainbow = !thLook(cfg).rainbow;
  thOwn();
  if (cfg.rainbow) cfg.nfx = '';
  restyle();
};
document.querySelector('[data-k=nfx]').addEventListener('click', () => {
  if (cfg.nfx && cfg.rainbow) {
    cfg.rainbow = false;
    restyle();
  }
});
$('rspd').oninput = e => {
  cfg.rspeed = +e.target.value;
};
rainbowSync();
/* Заполнение ползунка: закрашенная часть идёт за значением (и когда его меняет код) */
/* заполнение идёт за значением: из кода, от руки или при смене границ; редкий обход ловит всё остальное */
{
  const rgP = i => {
      const mn = +i.min || 0,
        mx = +i.max || 100,
        p = mx > mn ? Math.max(0, Math.min(100, ((i.value - mn) / (mx - mn)) * 100)).toFixed(1) + '%' : '0%';
      if (i._p !== p) {
        i._p = p;
        i.style.setProperty('--p', p);
      }
    },
    IP = HTMLInputElement.prototype;
  for (const k of ['value', 'valueAsNumber', 'min', 'max']) {
    const d = Object.getOwnPropertyDescriptor(IP, k);
    if (!d || !d.set) continue;
    Object.defineProperty(IP, k, {
      configurable: true,
      enumerable: d.enumerable,
      get: d.get,
      set(v) {
        d.set.call(this, v);
        if (this.type === 'range') rgP(this);
      }
    });
  }
  const rgAll = () => document.querySelectorAll('input[type=range]').forEach(rgP);
  document.addEventListener(
    'input',
    e => {
      const i = e.target;
      if (i && i.type === 'range') rgP(i);
    },
    true
  );
  document.addEventListener('click', () => requestAnimationFrame(rgAll), true);
  setInterval(rgAll, 1000);
  rgAll();
}
requestAnimationFrame(loop);
i18n();
const appReady = initDB().then(refresh).then(bgLoad);
