/* ─── Плеер: список треков, поиск, очередь, включить и следующий ─── */
/* Плеер: система проигрывания */
let tracks = [],
  queue = [],
  idx = -1,
  shuffle = false,
  repeat = 1,
  url = null;
let tab = 'all',
  favs = new Set();
try {
  favs = new Set(JSON.parse(localStorage.getItem('voxellify-fav') || '[]'));
} catch (e) {}
const saveFav = () => {
  try {
    localStorage.setItem('voxellify-fav', JSON.stringify([...favs]));
  } catch (e) {}
};
/* место песни в избранном: своё (ford), а пока его нет — как в общем списке */
const favK = t => (Number.isFinite(t.ford) ? t.ford : Number.isFinite(t.ord) ? t.ord : +t.added || 0);
/* сделать песню избранной и поставить в самый конец избранного */
function favEnd(id) {
  favs.add(id);
  saveFav();
  const t = tracks.find(x => x.id === id);
  if (!t) return;
  t.ford = tracks.reduce((m, x) => (x !== t && favs.has(x.id) ? Math.max(m, favK(x)) : m), 0) + 1;
  return saveMeta(t);
}
/* Плейлисты: [{id,name,ids:[номера треков]}], хранятся в localStorage, как и избранное. Вкладка «Плейлисты» — список; нажатие открывает */
let pls = [],
  plOpen = null;
try {
  pls = (JSON.parse(localStorage.getItem('voxelify-pl') || '[]') || []).filter(
    p => p && typeof p.name === 'string' && Array.isArray(p.ids)
  );
} catch (e) {}
const savePl = () => {
  try {
    localStorage.setItem('voxelify-pl', JSON.stringify(pls));
  } catch (e) {}
};
const plById = id => pls.find(p => p.id === id);
function plNew(name) {
  name = String(name || '')
    .trim()
    .slice(0, 60);
  if (!name) return null;
  let id = Date.now();
  while (plById(id)) id++;
  const p = { id, name, ids: [] };
  pls.push(p);
  savePl();
  return p;
}
const plHas = (pid, tid) => {
  const p = plById(pid);
  return !!p && p.ids.includes(tid);
};
function plAdd(pid, tid) {
  const p = plById(pid);
  if (!p || p.ids.includes(tid)) return false;
  p.ids.push(tid);
  savePl();
  return true;
}
function plRemove(pid, tid) {
  const p = plById(pid);
  if (!p) return;
  p.ids = p.ids.filter(i => i !== tid);
  savePl();
}
/* Поиск: каждое слово должно найтись в названии, исполнителе, альбоме, имени файла или тексте (регистр и знаки над буквами не важны) */
const norm = s =>
  (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ё/g, 'е');
const hc = new WeakMap();
const SORTS = [
  ['new', 'Added order'],
  ['az', 'A–Z'],
  ['artist', 'Artist']
];
let sortBy = 'new';
try {
  sortBy = localStorage.getItem('voxelify-sort') || 'new';
} catch (e) {}
const cmp = {
  new: (a, b) => a.added - b.added,
  az: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }),
  artist: (a, b) =>
    (a.artist || '~').localeCompare(b.artist || '~', undefined, { sensitivity: 'base' }) || a.name.localeCompare(b.name)
};
const shown = () => {
  if (pg && pg.k === 'smart') return smartList(pg.v);
  if (pg)
    return tracks
      .filter(t => (pg.k === 'artist' ? t.artist : t.album) === pg.v)
      .sort(pg.k === 'album' && sortBy === 'new' ? (x, y) => x.added - y.added : cmp[sortBy] || cmp.new);
  const q = norm($('q').value.trim()).split(/\s+/).filter(Boolean),
    pp = tab === 'pl' ? plById(plOpen) : null;
  return tracks
    .filter(t => {
      if (tab === 'pl' && !(pp && pp.ids.includes(t.id))) return false;
      if (tab === 'fav' && !favs.has(t.id)) return false;
      if (tab === 'all' && t.lk) return false;
      if (tab === 'lyr' && !t.lyrics) return false;
      if (!q.length) return true;
      let c = hc.get(t);
      if (!c) {
        c = { h: norm([t.name, t.artist, t.album, t.fn].join(' ')), l: norm(t.lyrics) };
        c.w = [...new Set(c.h.split(/[^\p{L}\p{N}]+/u).filter(Boolean))];
        hc.set(t, c);
      }
      return q.every(w => c.h.includes(w) || c.l.includes(w) || (w.length >= 5 && c.w.some(x => near(w, x))));
    })
    .sort(
      sortBy === 'new' && pp
        ? (x, y) => pp.ids.indexOf(x.id) - pp.ids.indexOf(y.id)
        : sortBy === 'new' && tab === 'fav'
          ? (x, y) => favK(x) - favK(y)
          : cmp[sortBy] || cmp.new
    );
};
const hl = s => {
  const ws = $('q')
    .value.trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(w => esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const e = esc(s);
  return ws.length ? e.replace(new RegExp('(' + ws.join('|') + ')', 'gi'), '<mark>$1</mark>') : e;
};
/* обложки без картинки: воксельный куб или градиент с первыми буквами (Настройки → Обложки без картинки) */
const cHue = t =>
  t.cubeC
    ? hexHue(t.cubeC)
    : cfg.cube === 'accent'
      ? hexHue(AC)
      : cfg.cube === 'custom'
        ? hexHue(cfg.cubeC || '#ff6b9d')
        : hue(t.name);
const iniOf = n =>
  (String(n).match(/[\p{L}\p{N}]+/gu) || ['♪'])
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase();
const gradC = (t, px) => cube('', px);
const cover = (t, px) =>
  t.cover
    ? `<img src="${t.cover}" width="${px}" height="${px}" alt="" style="border-radius:${Math.round(px / 5)}px;object-fit:cover">`
    : cfg.cstyle === 'vinyl'
      ? vinC(t, px)
      : cfg.cstyle === 'grad'
        ? gradC(t, px)
        : cube(t.name, px, t.cubeC);
const sub = t => (t.radio ? t.artist || tr('Radio') : (t.artist ? t.artist + ' · ' : '') + (t.dur ? fmt(t.dur) : mb(t.size)));
/* В словах от 5 букв прощается одна опечатка (и в начале более длинного слова тоже) */
function lev1(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i);
}
const near = (w, x) =>
  lev1(w, x) || (x.length > w.length && (lev1(w, x.slice(0, w.length)) || lev1(w, x.slice(0, w.length + 1))));
/* Под треком показывается первая строка текста с искомым словом */
function snip(t) {
  const q = norm($('q').value.trim()).split(/\s+/).filter(Boolean);
  if (!q.length || !t.lyrics) return '';
  for (const raw of t.lyrics.split(/\r?\n/)) {
    const line = raw
      .replace(/^(\s*\[[^\]]*\])+/, '')
      .replace(/<[^>]*>/g, '')
      .trim();
    if (line && q.some(w => norm(line).includes(w))) return line;
  }
  return '';
}
let recent = [];
try {
  recent = JSON.parse(localStorage.getItem('voxelify-recent') || '[]');
} catch (e) {}
const showRecent = () => {
  $('rs').innerHTML = recent.map(r => `<option value="${esc(r)}">`).join('');
};
const addRecent = q => {
  q = (q || '').trim();
  if (!q || cfg.track === 'none') return;
  recent = [q, ...recent.filter(x => x !== q)].slice(0, 8);
  try {
    localStorage.setItem('voxelify-recent', JSON.stringify(recent));
  } catch (e) {}
  showRecent();
};
/* Неоновая кнопка обратной связи (открывает Telegram автора) */
/* Значок Telegram (свой рисунок: синий круг, белый самолётик), открывает Telegram автора */
const TGSVG =
  '<svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true"><defs><linearGradient id="tgg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#37aee2"/><stop offset="1" stop-color="#1e96c8"/></linearGradient></defs><circle cx="24" cy="24" r="24" fill="url(#tgg)"/><path fill="#fff" d="M10.6 23.4 35.9 13.6c1.2-.5 2.2.3 1.8 1.9l-4.3 20.1c-.3 1.4-1.2 1.7-2.4 1.1l-6.2-4.6-3 2.9c-.3.3-.6.6-1.2.6l.4-6.3 11.5-10.4c.5-.5-.1-.7-.8-.3L17.6 27.6l-6.1-1.9c-1.3-.4-1.3-1.3-.9-2.3z"/></svg>';
const fbHtml = () =>
  `<a class="tgi" href="https://t.me/wssprr" target="_blank" rel="noopener noreferrer" aria-label="${esc(tr('Send feedback on Telegram'))}">${TGSVG}</a>`;
function setSort() {
  const s = SORTS.find(x => x[0] === sortBy) || SORTS[0];
  $('srt').innerHTML = ico('sort') + '<span class="sl"> ' + esc(tr(s[1])) + '</span>';
  $('srt').title = tr(s[1]);
}
const cntT = n => (cfg.lang === 'en' && n === 1 ? '1 track' : trf('{n} tracks', { n }));
const plHead = () => {
  const p = plById(plOpen);
  return `<div class="albh"><button class="g albk" data-plback="1" aria-label="${esc(tr('Back'))}">${ico('back')}</button><span class="ac">${plCover(p, 180)}</span><div class="ai"><small class="k">${esc(tr('Album'))}</small><h2>${esc(p.name)}</h2><small>${esc([p.artist, cntT(p.ids.length)].filter(Boolean).join(' · '))}</small><div class="ab"><button class="albpl" data-plplay="${p.id}" aria-label="${esc(tr('Play'))}">${ico('play')}</button><button class="g" data-plshuf="${p.id}" aria-label="${esc(tr('Shuffle'))}">${ico('shuffle')}</button><button class="g" data-plshare="${p.id}" aria-label="${esc(tr('Share album'))}">${ico('share')}</button><button class="g" data-plcred="${p.id}" aria-label="${esc(tr('Copy credits for a video'))}">${ico('copy')}</button><button class="g" data-plren="${p.id}" aria-label="${esc(tr('Edit album'))}">${ico('edit')}</button><button class="g" data-pldel="${p.id}" aria-label="${esc(tr('Delete'))}">${ico('trash')}</button></div></div></div>`;
};
const plCover = (p, px = 44) => {
  if (p.cover)
    return `<img src="${p.cover}" width="${px}" height="${px}" alt="" style="border-radius:${Math.round(px / 5)}px;object-fit:cover">`;
  const t = p.ids.map(i => tracks.find(x => x.id === i)).find(x => x && x.cover);
  return t ? cover(t, px) : cube(p.name, px);
};
const albCard = p =>
  `<div class="albc plrow" role="listitem" tabindex="0" data-pl="${p.id}"><div class="acw"><span class="ac">${plCover(p, 160)}</span><button class="albp" data-plplay="${p.id}" aria-label="${esc(tr('Play'))}">${ico('play')}</button></div><b>${esc(p.name)}</b><small>${esc([p.artist, cntT(p.ids.length)].filter(Boolean).join(' · '))}</small></div>`;
function drawPage() {
  const l = shown();
  if (!l.length) {
    if (pg.k === 'smart') {
      $('list').innerHTML =
        `<div class="pgh"><button class="g pgback" data-pgback="1" aria-label="${esc(tr('Back'))}">${ico('back')}</button></div><p class="empty">${esc(tr('Nothing here yet.'))}</p>`;
      return;
    }
    pg = null;
    draw();
    return;
  }
  $('cnt').hidden = true;
  const cur = queue[idx],
    f = l.find(t => t.cover) || l[0],
    tot = l.reduce((x, t) => x + (t.dur || 0), 0);
  const albums = pg.k === 'artist' ? [...new Set(l.map(t => t.album).filter(Boolean))] : [],
    artists = pg.k === 'album' ? [...new Set(l.map(t => t.artist).filter(Boolean))] : [];
  $('list').innerHTML =
    `<div class="pgh"><button class="g pgback" data-pgback="1" aria-label="${esc(tr('Back'))}">${ico('back')}</button><div class="pgc">${pg.k === 'smart' ? `<span class="smc">${ico(SMART[pg.v][1])}</span>` : cover(f, 168)}</div><div class="pgi"><small>${esc(tr(pg.k === 'artist' ? 'Artist' : pg.k === 'album' ? 'Album' : 'Smart playlist'))}</small><h2>${esc(pg.k === 'smart' ? tr(SMART[pg.v][0]) : pg.v)}</h2>
 <span>${artists.length ? artists.map(x => `<span class="lk" data-art="${esc(x)}">${esc(x)}</span>`).join(', ') + ' · ' : ''}${esc(cntT(l.length))}${tot ? ' · ' + (tot < 60 ? fmt(tot) : tot >= 3600 ? Math.floor(tot / 3600) + ' ' + tr('h') + ' ' + Math.round((tot % 3600) / 60) + ' ' + tr('min') : Math.round(tot / 60) + ' ' + tr('min')) : ''}</span>
 <div class="pgb"><button class="pgplay" data-pgplay="1">${ico('play')} ${esc(tr('Play'))}</button><button class="g" data-pgshuf="1" aria-label="${esc(tr('Shuffle'))}">${ico('shuffle')}</button></div></div></div>` +
    (albums.length
      ? `<h3 class="shh">${esc(tr('Albums'))}</h3><div class="shelf">${albums
          .map(al => {
            const t = l.find(x => x.album === al);
            return `<button class="tile" data-alb="${esc(al)}"><span class="tc">${cover(t, 48)}</span><span class="tn"><b>${esc(al)}</b><small>${esc(cntT(l.filter(x => x.album === al).length))}</small></span></button>`;
          })
          .join('')}</div><h3 class="shh">${esc(tr('Tracks'))}</h3>`
      : '') +
    l.map(t => rowH(t, cur)).join('');
}
/* ниже дополнена 2 раза, все места: node tools/where.js drawPl */
function drawPl() {
  $('cnt').hidden = true;
  const q = norm($('q').value.trim()),
    l = pls.filter(p => !q || norm(p.name + ' ' + (p.artist || '')).includes(q));
  const st = q ? '' : smartTiles(),
    tagA = [...new Set(tracks.map(t => t.album).filter(Boolean))]
      .filter(a => !q || norm(a).includes(q))
      .sort((a, b) => a.localeCompare(b))
      .slice(0, 60);
  $('list').innerHTML =
    `<div class="plbtns"><button class="plnew" id="plnew">${ico('plus')} ${esc(tr('New album'))}</button><button class="plimp" id="plimp">${ico('list')} ${esc(tr('Import M3U'))}</button></div>` +
    `<h3 class="shh">${esc(tr('My albums'))}</h3>` +
    (l.length
      ? `<div class="albg" role="list">${l.map(albCard).join('')}</div>`
      : pls.length
        ? `<p class="empty">${esc(tr('Nothing found.'))}</p>`
        : `<p class="empty">${esc(tr('No albums yet. Tap “New album”, then add tracks from a track’s menu.'))}</p>`) +
    (tagA.length
      ? `<h3 class="shh">${esc(tr('Albums from track tags'))}</h3><div class="albg">${tagA
          .map(a => {
            const ts = tracks.filter(x => x.album === a),
              t = ts.find(x => x.cover) || ts[0];
            return `<button class="albc" data-alb="${esc(a)}"><div class="acw"><span class="ac">${cover(t, 160)}</span></div><b>${esc(a)}</b><small>${esc([t.artist, cntT(ts.length)].filter(Boolean).join(' · '))}</small></button>`;
          })
          .join('')}</div>`
      : '') +
    (st ? `<h3 class="shh">${esc(tr('Smart playlists'))}</h3><div class="shelf">${st}</div>` : '');
  $('list').insertAdjacentHTML('beforeend', fbHtml());
}
let rowH = (
  t,
  cur
) => `<div class="row ${cur && cur.id === t.id ? 'cur' : ''}" role="listitem" tabindex="0" data-id="${t.id}"${matchMedia('(pointer:fine)').matches ? ' draggable="true"' : ''}>${cur && cur.id === t.id ? '<span class="eqb" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}${cover(t, 44)}
 <div class="n"><b>${favs.has(t.id) ? `<span class="fvi" title="${esc(tr('Favorite'))}">${ico('heart')}</span>` : ''}${hl(t.name)}</b><small>${t.neon ? `<span class="nd" style="color:${esc(t.neon.acc)}">✦</span> ` : ''}${t.artist ? `<span class="lk" data-art="${esc(t.artist)}">${hl(t.artist)}</span> · ` : ''}${t.album ? `<span class="lk" data-alb="${esc(t.album)}">${hl(t.album)}</span> · ` : ''}${t.dur ? fmt(t.dur) : mb(t.size)}</small>${(() => {
   const z = snip(t);
   return z ? `<small class="sn">♪ ${hl(z)}</small>` : '';
 })()}</div><button class="g more" data-more="${t.id}" aria-label="${tr('More')}" aria-haspopup="menu">${ico('more')}</button></div>`;
let pg = null;
/* умные плейлисты: наполняются сами по правилам */
const SMART = {
  free: ['Free for your videos', 'shield'],
  forgot: ['Favorites you forgot', 'heart'],
  week: ['Added this week', 'plus'],
  top: ['Most played', 'bars'],
  short: ['Under 3 minutes', 'next'],
  long: ['Longer than 6 minutes', 'moon'],
  fresh: ['Never played', 'spark']
};
/* треки для умного плейлиста по его правилу */
function smartList(k) {
  const now = Date.now(),
    H = t => lh[t.id];
  switch (k) {
    case 'forgot':
      return tracks.filter(t => favs.has(t.id) && (!H(t) || now - H(t).l > 30 * 864e5));
    case 'week':
      return tracks.filter(t => now - t.added < 7 * 864e5).sort((x, y) => y.added - x.added);
    case 'top':
      return tracks
        .filter(t => H(t))
        .sort((x, y) => H(y).n - H(x).n || H(y).l - H(x).l)
        .slice(0, 50);
    case 'short':
      return tracks.filter(t => t.dur && t.dur < 180);
    case 'long':
      return tracks.filter(t => t.dur >= 360);
    case 'fresh':
      return tracks.filter(t => !H(t));
    case 'free':
      return tracks.filter(t => t.lic && t.lic.ok);
  }
  return [];
}
/* плитки умных плейлистов на главной */
const smartTiles = () =>
  Object.keys(SMART)
    .map(k => {
      const n = smartList(k).length;
      return n
        ? `<button class="tile" data-smart="${k}"><span class="tc sm">${ico(SMART[k][1])}</span><span class="tn"><b>${esc(tr(SMART[k][0]))}</b><small>${esc(cntT(n))}</small></span></button>`
        : '';
    })
    .join(''); // открытая страница исполнителя или альбома: {k:artist или album, v:имя}
/* страница исполнителя или альбома */
function openPage(k, v) {
  pg = { k, v };
  $('q').value = '';
  draw();
  $('list').scrollTop = 0;
}
/* рисует список треков на экране заново. Ниже дополнена 2 раза, все места: node tools/where.js draw */
function draw() {
  if (pg) {
    drawPage();
    return;
  }
  if (tab === 'disc' && rv && !$('q').value.trim()) {
    if ($('rvc')) rvMark();
    else drawRadio();
    return;
  }
  if (tab === 'disc' && !$('q').value.trim()) {
    drawDisc();
    return;
  }
  if (tab === 'pl' && !plById(plOpen)) plOpen = null;
  if (tab === 'pl' && !plOpen) {
    drawPl();
    return;
  }
  const cur = queue[idx],
    l = shown(),
    qs = $('q').value.trim();
  $('cnt').hidden = !qs;
  if (qs) $('cnt').textContent = trf('{n} results', { n: l.length });
  const hr = new Date().getHours(),
    greet =
      tab === 'all' && !qs && tracks.length
        ? `<h2 class="greet">${esc(tr(hr < 5 ? 'Good night' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening'))}</h2>`
        : '';
  const shelf =
    greet +
    (tab === 'all' && !qs && tracks.length
      ? `<div class="shelf hshelf">${favs.size ? `<button class="tile" data-shelf="fav"><span class="tc fv">${ico('heart')}</span><span class="tn"><b>${esc(tr('Favorites'))}</b><small>${esc(cntT(favs.size))}</small></span></button>` : ''}${pls
          .slice(0, 7)
          .map(p => {
            const f = tracks.find(t => t.id === p.ids[0]);
            return `<button class="tile" data-shelf="${p.id}"><span class="tc">${f ? cover(f, 48) : ico('list')}</span><span class="tn"><b>${esc(p.name)}</b><small>${esc(cntT(p.ids.length))}</small></span></button>`;
          })
          .join('')}${smartTiles()}</div>${l.length ? `<h3 class="shh">${esc(tr('Tracks'))}</h3>` : ''}`
      : '');
  const home =
    tab === 'all' && !qs
      ? (Object.values(lh).reduce((x, v) => x + (v.n || 0), 0) >= 3
          ? `<button class="wrban" data-wr="1"><span>${ico('spark')}</span><b>${esc(tr('Your year in music'))} ${new Date().getFullYear()}</b><small>${esc(tr('Look'))} →</small></button>`
          : '') + homeShelves()
      : '';
  $('list').innerHTML =
    shelf.replace(/<h3 class="shh">[^<]*<\/h3>$/, '') +
    home +
    (home && l.length ? `<h3 class="shh">${esc(tr('Tracks'))}</h3>` : (shelf.match(/<h3 class="shh">[^<]*<\/h3>$/) || [''])[0]) +
    (l.length
      ? l.map(t => rowH(t, cur)).join('')
      : `<p class="empty">${tracks.length ? (tab === 'fav' && !$('q').value ? tr('Tap ♥ on a track to add it to favorites.') : tab === 'pl' && !$('q').value ? tr('This album is empty. Open a track’s menu and choose “Add to album”.') : tr('Nothing found.')) : `<button class="tgbig" id="emptyadd">${ico('plus')} ${esc(tr('Add music'))}</button>`}</p>`);
  $('list').insertAdjacentHTML('beforeend', fbHtml());
  if (tab === 'pl') $('list').insertAdjacentHTML('afterbegin', plHead());
}
/* пересобирает список (поиск, вкладка, порядок) и рисует его */
async function refresh() {
  tracks = (await listTracks()).sort((x, y) => x.added - y.added);
  {
    const live = new Set(tracks.map(t => t.id));
    uq = uq.filter(i => live.has(i));
    let ch = false;
    pls.forEach(p => {
      const n = p.ids.filter(i => live.has(i));
      if (n.length !== p.ids.length) {
        p.ids = n;
        ch = true;
      }
    });
    if (ch) savePl();
  } // удалённые треки уходят из плейлистов
  const c = queue[idx];
  if (c) {
    const q = shown(),
      k = q.findIndex(x => x.id === c.id);
    if (k >= 0) {
      queue = q;
      idx = k;
      nextIdx = -1;
      curLy = parseLrc(q[k].lyrics);
      lyOff = q[k].lyOff || 0;
    }
  }
  draw();
}
let tok = 0,
  done = 0,
  pre = null,
  nextIdx = -1,
  uq = [],
  remoteFail = 0; // uq: номера треков, которые человек поставил в очередь (играют раньше остального списка)
/* Следующий трек готовится, пока играет текущий, поэтому переход мгновенный (и при выключенном экране) */
function upcoming() {
  if (!queue.length) return -1;
  if (shuffle && queue.length > 1) {
    if (nextIdx < 0 || nextIdx === idx || nextIdx >= queue.length) {
      do {
        nextIdx = Math.floor(Math.random() * queue.length);
      } while (nextIdx === idx);
    }
    return nextIdx;
  }
  const n = idx + 1;
  return n < queue.length ? n : repeat === 1 ? 0 : -1;
}
async function preload() {
  const t = repeat === 2 ? null : uq.length ? tracks.find(x => x.id === uq[0]) : queue[upcoming()];
  if (!t || t.stream || (pre && pre.id === t.id)) return;
  const my = tok;
  try {
    const blob = await getBlob(t.id);
    if (my !== tok || !blob) return;
    if (pre) URL.revokeObjectURL(pre.url);
    pre = { id: t.id, url: URL.createObjectURL(blob) };
  } catch (e) {}
}
/* Радиостанции, чей сервер не разрешает эквалайзер (нет CORS), играют через второй, простой элемент звука */
const ra = new Audio();
ra.preload = 'none';
let radioFb = false;
/* остановить радио */
function raStop() {
  if (radioFb || ra.getAttribute('src')) {
    ra.pause();
    ra.removeAttribute('src');
    try {
      ra.load();
    } catch (e) {}
  }
  radioFb = false;
}
/* включить радиостанцию */
async function raPlay(t, my) {
  try {
    a.pause();
    a.removeAttribute('src');
    a.load();
  } catch (e) {}
  ra.src = t.stream;
  ra.volume = a.volume;
  ra.muted = a.muted;
  try {
    await ra.play();
  } catch (e) {
    return false;
  }
  if (my !== tok) {
    raStop();
    return false;
  }
  radioFb = true;
  setPP(true);
  return true;
}
ra.onplay = () => {
  if (radioFb) setPP(true);
};
ra.onpause = () => {
  if (radioFb) setPP(false);
};
/* играет ли сейчас музыка или радио */
const isPlaying = () => (radioFb ? !ra.paused : !!a.getAttribute('src') && !a.paused);
/* включить трек по номеру в очереди: взять файл, запустить, обновить экран. Ниже дополнена 3 раза, все места: node tools/where.js play */
async function play(i) {
  if (i < 0 || i >= queue.length) return;
  idx = i;
  nextIdx = -1;
  const t = queue[i],
    my = ++tok;
  raStop();
  if (xaKeep) xaKeep = false;
  else if (xaUrl) xaFade();
  if (window.__togReady && togGuest() && !t.tg && T.hold !== 'own') {
    T.hold = 'own';
    togBarUpd();
  }
  let u = null;
  if (pre && pre.id === t.id) {
    u = pre.url;
    pre = null;
  } else if (pre) {
    URL.revokeObjectURL(pre.url);
    pre = null;
  }
  try {
    if (!u && t.stream) u = t.stream;
    if (!u) {
      const blob = await getBlob(t.id);
      if (my !== tok) return;
      if (!blob) throw new Error('missing');
      u = URL.createObjectURL(blob);
    }
    /* ссылка на присланный трек живёт, пока он в очереди: иначе повтор и «назад» его не включат */
    if (url && url !== xaUrl && !queue.some(q => q.stream === url)) URL.revokeObjectURL(url);
    url = u;
    a.src = url;
    graph();
    if (ctx) ctx.resume();
    xfStart();
    await a.play();
  } catch (e) {
    if (my !== tok || (e && e.name === 'AbortError')) return;
    if (t.radio) {
      if (offline() || !(await raPlay(t, my))) {
        if (my === tok) toast(tr(offline() ? 'No internet' : 'This station is not available right now'));
        return;
      }
    } else {
      if (t.stream && !offline() && e && e.name !== 'NotAllowedError' && ++remoteFail < 5) {
        toast(tr('This track is unavailable, playing the next one'));
        setTimeout(() => {
          if (my === tok && (uq.length || upcoming() >= 0)) next(false);
        }, 900);
        return;
      }
      if (e && e.name === 'NotSupportedError' && (await vidFix(t)) && my === tok) return play(i);
      if (my !== tok) return;
      toast(
        tr(
          e && e.name === 'NotSupportedError'
            ? 'This browser doesn’t support this format'
            : e && e.name === 'NotAllowedError'
              ? 'Press ▶ again'
              : 'Couldn’t play this file'
        )
      );
    }
  }
  $('nt').textContent = t.name;
  $('ns').textContent = sub(t);
  $('savb').hidden = !t.stream || !!t.radio || !!t.tg || !!t.sg || !!t.ct;
  $('seek').disabled = !!t.radio;
  if (t.radio) {
    $('dur').textContent = tr('LIVE');
    $('cur').textContent = '';
    fetch(RB[rbHost] + '/json/url/' + encodeURIComponent(t.rbid)).catch(() => {});
  }
  if (window.__carReady) carUpd();
  $('cov').innerHTML = cover(t, $('ft').classList.contains('full') ? 320 : 48);
  document.title = t.name + ' · ' + appName();
  draw();
  if ('mediaSession' in navigator)
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.name,
      artist: t.artist || 'Voxelify',
      album: t.album || '',
      artwork: [
        t.cover
          ? { src: t.cover, sizes: '256x256', type: 'image/jpeg' }
          : { src: art(t.name, t.cubeC), sizes: '256x256', type: 'image/png' }
      ]
    });
  lyOff = t.lyOff || 0;
  curLy = parseLrc(t.lyrics);
  lyI = -1;
  if (!$('lyr').hidden) lyrDraw();
  setPal(t);
  setNeon(t);
  qDraw();
  counted = -1;
  preload();
  if (window.__togReady) togPush();
}
/* Трек закончился: переходим к следующему (один раз на трек, даже если сработали и ended, и проверка конца) */
/* история: трек считается прослушанным через 30 с (или половину короткого трека) */
let lh = {};
try {
  lh = JSON.parse(localStorage.getItem('voxelify-lh') || '{}') || {};
} catch (e) {}
let counted = -1;
const saveHist = () => {
  try {
    localStorage.setItem('voxelify-lh', JSON.stringify(lh));
  } catch (e) {}
};
function histTick() {
  if (cfg.track !== 'all') return;
  const t = queue[idx];
  if (!t || t.radio || t.tg || t.sg || t.ct || counted === tok || a.paused) return;
  if (a.currentTime >= Math.min(30, (isFinite(a.duration) && a.duration > 0 ? a.duration : 60) * 0.5)) {
    counted = tok;
    const h = lh[t.id] || { n: 0, l: 0 };
    h.n++;
    h.l = Date.now();
    lh[t.id] = h;
    saveHist();
  }
}
let shelfQ = {};
function cardsHtml(k, title, l) {
  if (!l.length) return '';
  shelfQ[k] = l;
  return `<h3 class="shh">${esc(tr(title))}</h3><div class="cards">${l.map(t => `<button class="card" data-cp="${t.id}" data-ck="${k}">${cover(t, 132)}<b>${esc(t.name)}</b><small>${esc(t.artist || (t.dur ? fmt(t.dur) : ''))}</small></button>`).join('')}</div>`;
}
function homeShelves() {
  shelfQ = {};
  const H = Object.keys(lh).length;
  if (!H) return '';
  const now = Date.now(),
    pl = tracks.filter(t => lh[t.id]);
  const rec = pl
      .slice()
      .sort((x, y) => lh[y.id].l - lh[x.id].l)
      .slice(0, 12),
    top = pl
      .filter(t => lh[t.id].n >= 2)
      .sort((x, y) => lh[y.id].n - lh[x.id].n || lh[y.id].l - lh[x.id].l)
      .slice(0, 12),
    old = pl
      .filter(t => now - lh[t.id].l > 14 * 864e5)
      .sort((x, y) => lh[x.id].l - lh[y.id].l)
      .slice(0, 12),
    nw = tracks
      .filter(t => !lh[t.id])
      .sort((x, y) => y.added - x.added)
      .slice(0, 12);
  const o =
    cardsHtml('rec', 'Recently played', rec) +
    cardsHtml('top', 'On repeat', top) +
    cardsHtml('old', 'Rediscover', old) +
    cardsHtml('new', 'Not played yet', nw);
  return o ? `<div class="hshelves">${o}</div>` : '';
}
/* плавные переходы: следующий трек начинается поверх уходящего (тот доигрывает на втором элементе и затихает) */
var xa = null,
  xaG = null,
  xaUrl = null,
  xaT = 0,
  xaKeep = false;
function xfMix(rem) {
  try {
    if (!xa) {
      xa = new Audio();
      xa.crossOrigin = 'anonymous';
      xa.preload = 'auto';
      const sN = ctx.createMediaElementSource(xa);
      xaG = ctx.createGain();
      sN.connect(xaG);
      xaG.connect(an);
    }
    xaEnd();
    xaUrl = url;
    xa.src = url;
    xa.currentTime = a.currentTime;
    xa.playbackRate = a.playbackRate;
    xa.preservesPitch = a.preservesPitch;
    xa.volume = a.volume;
    xa.muted = a.muted;
    const t0 = ctx.currentTime;
    xaG.gain.cancelScheduledValues(t0);
    xaG.gain.setValueAtTime(1, t0);
    xaG.gain.linearRampToValueAtTime(0.0001, t0 + rem);
    xa.play().catch(() => {});
    xaT = setTimeout(xaEnd, rem * 1000 + 500);
    return true;
  } catch (e) {
    return false;
  }
}
function xaEnd() {
  clearTimeout(xaT);
  if (!xa) return;
  try {
    xa.pause();
    xa.removeAttribute('src');
    xa.load();
  } catch (e) {}
  const u = xaUrl;
  xaUrl = null;
  if (u && u !== url && /^blob:/.test(u) && !queue.some(q => q.stream === u)) URL.revokeObjectURL(u);
}
function xaFade() {
  if (!xa || !xaUrl) return;
  try {
    const t0 = ctx.currentTime;
    xaG.gain.cancelScheduledValues(t0);
    xaG.gain.setValueAtTime(xaG.gain.value, t0);
    xaG.gain.linearRampToValueAtTime(0.0001, t0 + 0.25);
  } catch (e) {}
  clearTimeout(xaT);
  xaT = setTimeout(xaEnd, 320);
}
a.addEventListener('pause', () => {
  if (xaUrl && !a.ended) xaFade();
});
function xfTick() {
  if (!ctx || !fadeG) return;
  const d = a.duration,
    x = Math.min(+cfg.xf || 0, isFinite(d) ? d / 3 : 0);
  if (!x || !isFinite(d) || repeat === 2 || a.paused) return;
  const rem = d - a.currentTime,
    t0 = ctx.currentTime;
  if (rem <= x && rem > 0.05) {
    if (!xfOut) {
      xfOut = true;
      const t = queue[idx];
      if (rem > 0.6 && t && !t.radio && !(window.__togReady && togLock()) && (uq.length || upcoming() >= 0) && xfMix(rem)) {
        xaKeep = true;
        finish();
        return;
      }
      fadeG.gain.cancelScheduledValues(t0);
      fadeG.gain.setValueAtTime(Math.max(0.0001, fadeG.gain.value), t0);
      fadeG.gain.linearRampToValueAtTime(0.0001, t0 + rem);
    }
  } else if (xfOut && rem > x + 0.3) {
    xfOut = false;
    fadeG.gain.cancelScheduledValues(t0);
    fadeG.gain.setValueAtTime(1, t0);
  }
}
function xfStart() {
  if (!ctx || !fadeG) return;
  const t0 = ctx.currentTime,
    x = +cfg.xf || 0;
  fadeG.gain.cancelScheduledValues(t0);
  if (xfOut && x) {
    fadeG.gain.setValueAtTime(0.0001, t0);
    fadeG.gain.linearRampToValueAtTime(1, t0 + Math.min(x, 5));
  } else fadeG.gain.setValueAtTime(1, t0);
  xfOut = false;
}
