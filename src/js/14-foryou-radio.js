/* ─── «Для вас», интернет-радио, подсказки, таймер сна ─── */
/* #«Для вас»: бесплатные рекомендации из Audius (без рекламы и аккаунта). При первом запуске приложение спрашивает жанры; «Пропустить» показывает популярное */
const GEN = [
  'Pop',
  'Hip-Hop/Rap',
  'Electronic',
  'Rock',
  'Lo-Fi',
  'House',
  'Techno',
  'Trap',
  'Drum & Bass',
  'Dubstep',
  'R&B/Soul',
  'Alternative',
  'Metal',
  'Punk',
  'Jazz',
  'Classical',
  'Ambient',
  'Soundtrack',
  'Folk',
  'Latin',
  'Reggae',
  'Funk',
  'Country',
  'Blues',
  'Acoustic',
  'Experimental',
  'Trance',
  'Deep House',
  'Disco',
  'Downtempo',
  'Future Bass',
  'World'
];
const recC = {},
  discL = {};
let discTok = 0;
const auTrack = x => ({
  license: x.license || '',
  id: 'au:' + x.id,
  auid: x.id,
  name: x.title || '',
  artist: (x.user && x.user.name) || '',
  dur: Math.round(x.duration || 0) || 0,
  cover: auArt(x) || '',
  art: (x.artwork && (x.artwork['480x480'] || x.artwork['1000x1000'])) || auArt(x) || '',
  stream: AU + '/tracks/' + encodeURIComponent(x.id) + '/stream?app_name=Voxelify',
  remote: 1,
  genre: x.genre || ''
});
async function auList(path, key) {
  const c = recC[key];
  if (c && Date.now() - c.t < 30 * 60e3) return c.l;
  const d = (await (await net(AU + path + (path.includes('?') ? '&' : '?') + 'app_name=Voxelify')).json()).data || [];
  const seen = new Set(),
    l = d.filter(x => x && x.id && x.is_streamable !== false && !seen.has(x.id) && seen.add(x.id)).map(auTrack);
  recC[key] = { t: Date.now(), l };
  return l;
}
const genres = () =>
  String(cfg.genres || '')
    .split('|')
    .filter(g => GEN.includes(g));
function topArtists() {
  const c = {};
  tracks.forEach(t => {
    if (t.artist && !t.auid) c[t.artist] = (c[t.artist] || 0) + 1 + ((lh[t.id] && lh[t.id].n) || 0);
  });
  return Object.entries(c)
    .sort((x, y) => y[1] - x[1])
    .slice(0, 2)
    .map(x => x[0]);
}
function discShelves() {
  const S = [['trend', tr('Trending now'), '/tracks/trending?time=week']];
  genres()
    .slice(0, 6)
    .forEach(g =>
      S.push(['g:' + g, trf('Popular in {g}', { g: tr(g) }), '/tracks/trending?time=month&genre=' + encodeURIComponent(g)])
    );
  topArtists().forEach(n =>
    S.push([
      'a:' + n,
      trf('Because you listen to {name}', { name: n }),
      '/tracks/search?query=' + encodeURIComponent(n) + '&limit=20'
    ])
  );
  S.push(['fresh', tr('Fresh finds'), '/tracks/trending/underground?limit=30']);
  return S;
}
function discCards(k) {
  const cur = queue[idx];
  return discL[k]
    .map(
      (t, i) =>
        `<div class="card rcard${cur && cur.id === t.id ? ' on' : ''}" data-rk="${esc(k)}" data-ri="${i}" role="button" tabindex="0">${cover(t, 132)}<b>${esc(t.name)}</b><small>${esc(t.artist)}</small><button class="g cadd" data-rs="1" aria-label="${esc(tr('Save to library'))}">${ico('plus')}</button></div>`
    )
    .join('');
}
/* #Интернет-радио (radio-browser.info): десятки тысяч бесплатных станций без ключа и аккаунта. Только https, потому что и сайт https */
const RB = ['https://de1.api.radio-browser.info', 'https://nl1.api.radio-browser.info', 'https://at1.api.radio-browser.info'];
/* найти рабочий сервер каталога радиостанций */
let rbHost = 0,
  rv = false,
  rvQ = '',
  rvTag = 'top',
  rvL = [],
  rvTok = 0,
  rFav = [];
try {
  rFav = (JSON.parse(localStorage.getItem('voxelify-radio') || '[]') || []).filter(x => x && x.rbid && x.stream);
} catch (e) {}
const RTAGS = [
  ['top', 'Popular'],
  ['fav', 'My stations'],
  ['local', 'My country'],
  ['pop', 'Pop'],
  ['rock', 'Rock'],
  ['electronic', 'Electronic'],
  ['lofi', 'Lo-Fi'],
  ['chillout', 'Chillout'],
  ['jazz', 'Jazz'],
  ['classical', 'Classical'],
  ['hip hop', 'Hip-Hop/Rap'],
  ['dance', 'Dance'],
  ['ambient', 'Ambient'],
  ['metal', 'Metal'],
  ['80s', '80s'],
  ['news', 'News']
];
/* запрос к каталогу радиостанций */
async function rbGet(q) {
  let err;
  for (let k = 0; k < RB.length; k++) {
    const h = (rbHost + k) % RB.length;
    try {
      const r = await net(
        RB[h] + '/json/stations/search?' + (q ? q + '&' : '') + 'limit=60&hidebroken=true&order=clickcount&reverse=true',
        12000
      );
      const j = await r.json();
      rbHost = h;
      return Array.isArray(j) ? j : [];
    } catch (e) {
      err = e;
      if (e instanceof NetErr && offline()) break;
    }
  }
  throw err;
}
const rbTrack = x => ({
  id: 'rb:' + x.stationuuid,
  rbid: x.stationuuid,
  name:
    String(x.name || '')
      .trim()
      .slice(0, 90) || 'Radio',
  artist: [
    x.country,
    String(x.tags || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
      .slice(0, 2)
      .join(', ')
  ]
    .filter(Boolean)
    .join(' · '),
  logo: /^https:\/\//.test(x.favicon || '') ? x.favicon : '',
  stream: x.url_resolved || x.url,
  home: /^https?:\/\//.test(x.homepage || '') ? x.homepage : '',
  radio: 1,
  remote: 1
});
const rIsFav = id => rFav.some(x => x.rbid === id),
  rSave = () => {
    try {
      localStorage.setItem('voxelify-radio', JSON.stringify(rFav));
    } catch (e) {}
  };
/* добавить станцию в избранное или убрать */
function rToggle(t) {
  if (rIsFav(t.rbid)) {
    rFav = rFav.filter(x => x.rbid !== t.rbid);
    toast(trf('Removed from {name}', { name: tr('My stations') }));
  } else {
    rFav.unshift({
      id: t.id,
      rbid: t.rbid,
      name: t.name,
      artist: t.artist,
      logo: t.logo,
      stream: t.stream,
      home: t.home,
      radio: 1,
      remote: 1
    });
    toast(trf('Added to {name}', { name: tr('My stations') }));
  }
  rSave();
}
const rCC = () =>
  (
    (navigator.language || '').split('-')[1] ||
    { ru: 'RU', fr: 'FR', ja: 'JP', ko: 'KR', zh: 'CN', es: 'ES', nl: 'NL', hy: 'AM', ka: 'GE', ar: 'EG' }[cfg.lang] ||
    'US'
  ).toUpperCase();
function stCard(t, i) {
  const c = queue[idx],
    on = c && c.id === t.id;
  return `<div class="albc stc${on ? ' on' : ''}" role="button" tabindex="0" data-st="${i}"><div class="acw"><span class="ac stl">${ico('fm')}${t.logo ? `<img src="${esc(t.logo)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span><button class="albp" data-stp="${i}" aria-label="${esc(tr('Play'))}">${ico(on && isPlaying() ? 'pause' : 'play')}</button></div><b>${esc(t.name)}</b><small>${esc(t.artist || tr('Radio'))}</small><button class="g stfav${rIsFav(t.rbid) ? ' on' : ''}" data-stf="${i}" aria-label="${esc(tr('My stations'))}">${ico('heart')}</button></div>`;
}
/* вкладка с радиостанциями */
function drawRadio() {
  $('cnt').hidden = true;
  $('list').innerHTML =
    `<div class="dhead rvh"><button class="g" data-rvback="1" aria-label="${esc(tr('Back'))}">${ico('back')}</button><div><h2 class="greet">${esc(tr('Radio'))}</h2><small>${esc(tr('Free internet radio from radio-browser.info'))}</small></div></div><div class="rvq"><input type="search" id="rvq" placeholder="${esc(tr('Station name'))}" aria-label="${esc(tr('Station name'))}" enterkeyhint="search" value="${esc(rvQ)}"></div><div class="rvt" role="tablist">${RTAGS.map(([k, n]) => `<button class="gch" data-rt="${esc(k)}">${esc(tr(n))}</button>`).join('')}</div><div class="albg rvc" id="rvc" role="list"></div>`;
  let qt = 0;
  $('rvq').oninput = e => {
    clearTimeout(qt);
    qt = setTimeout(() => {
      rvQ = e.target.value.trim();
      rvLoad();
    }, 450);
  };
  $('rvq').onkeydown = e => {
    if (e.key === 'Enter') {
      clearTimeout(qt);
      rvQ = e.target.value.trim();
      rvLoad();
    }
  };
  rvLoad();
}
function rvMark() {
  document.querySelectorAll('.stc[data-st]').forEach(el => {
    const t = rvL[+el.dataset.st],
      c = queue[idx],
      on = !!(t && c && c.id === t.id);
    el.classList.toggle('on', on);
    const b = el.querySelector('.albp');
    if (b) b.innerHTML = ico(on && isPlaying() ? 'pause' : 'play');
  });
}
/* свежие рекомендации для «Для вас» */
function rvLoad() {
  const box = $('rvc');
  if (!box) return;
  const my = ++rvTok;
  document.querySelectorAll('[data-rt]').forEach(b => b.classList.toggle('on', !rvQ && b.dataset.rt === rvTag));
  if (rvTag === 'fav' && !rvQ) {
    rvL = rFav.slice();
    box.innerHTML = rvL.length
      ? rvL.map(stCard).join('')
      : `<p class="empty">${esc(tr('No stations yet. Tap the heart on a station to keep it here.'))}</p>`;
    return;
  }
  if (offline()) {
    box.innerHTML = `<p class="empty">${esc(tr('No internet'))}</p>`;
    return;
  }
  box.innerHTML = `<div class="dload">${esc(tr('Loading…'))}</div>`;
  rbGet(
    rvQ
      ? 'name=' + encodeURIComponent(rvQ)
      : rvTag === 'top'
        ? ''
        : rvTag === 'local'
          ? 'countrycode=' + rCC()
          : 'tag=' + encodeURIComponent(rvTag)
  )
    .then(l => {
      if (my !== rvTok) return;
      const seen = new Set();
      rvL = l
        .filter(x => {
          const u = x && (x.url_resolved || x.url),
            k = String((x && x.name) || '')
              .trim()
              .toLowerCase();
          if (!u || !/^https:\/\//.test(u) || x.hls == 1 || !k || seen.has(k)) return false;
          seen.add(k);
          return true;
        })
        .slice(0, 48)
        .map(rbTrack);
      box.innerHTML = rvL.length ? rvL.map(stCard).join('') : `<p class="empty">${esc(tr('Nothing found.'))}</p>`;
    })
    .catch(() => {
      if (my !== rvTok) return;
      box.innerHTML = `<div class="dload">${esc(tr("Couldn't load. Check the internet and try again."))} <button class="tg" data-rvretry="1">${esc(tr('Try again'))}</button></div>`;
    });
}
/* меню станции */
function radioMenu(t) {
  return [
    {
      ic: 'play',
      l: tr('Play'),
      f: () => {
        const i = rvL.findIndex(x => x.id === t.id);
        if (i >= 0) {
          queue = rvL.slice();
          play(i);
        } else {
          queue = [t];
          uq = [];
          play(0);
        }
      }
    },
    {
      ic: 'heart',
      l: tr(rIsFav(t.rbid) ? 'Remove from My stations' : 'Add to My stations'),
      on: rIsFav(t.rbid),
      f: () => {
        rToggle(t);
        rvMark();
        if (rv && rvTag === 'fav' && !rvQ) rvLoad();
      }
    },
    ...(t.home ? [{ ic: 'ext', l: tr('Station website'), f: () => open(t.home, '_blank', 'noopener') }] : [])
  ];
}
/* вкладка «Для вас» целиком. Ниже дополнена 4 раза, все места: node tools/where.js drawDisc */
function drawDisc() {
  $('cnt').hidden = true;
  const my = ++discTok,
    S = discShelves(),
    sec = k => [...document.querySelectorAll('.dsec')].find(x => x.dataset.dk === k);
  $('list').innerHTML =
    `<div class="dhead"><div><h2 class="greet">${esc(tr('For you'))}</h2><small>${esc(tr('Free music without ads, streamed from Audius'))}</small></div><div class="dbtn"><button class="pgplay" data-wave="1">${ico('radio')} ${esc(tr('My wave'))}</button><button class="tg" data-radio="1">${ico('fm')} ${esc(tr('Radio'))}</button><button class="tg" data-genres="1">${esc(tr('Genres'))}</button></div></div>` +
    (offline()
      ? `<p class="empty">${esc(tr('Recommendations need the internet. Your library works offline.'))}</p>`
      : S.map(
          ([k, t]) =>
            `<section class="dsec" data-dk="${esc(k)}"><h3 class="shh">${esc(t)}</h3><div class="cards">${discL[k] ? discCards(k) : `<div class="dload">${esc(tr('Loading…'))}</div>`}</div></section>`
        ).join(''));
  if (offline()) return;
  S.forEach(([k, , path]) => {
    if (discL[k]) return;
    auList(path, k)
      .then(l => {
        discL[k] = l.slice(0, 24);
        if (my !== discTok || tab !== 'disc') return;
        const el = sec(k);
        if (el) {
          if (!discL[k].length) el.remove();
          else el.querySelector('.cards').innerHTML = discCards(k);
        }
      })
      .catch(() => {
        if (my !== discTok || tab !== 'disc') return;
        const el = sec(k);
        if (el)
          el.querySelector('.cards').innerHTML =
            `<div class="dload">${esc(tr("Couldn't load. Check the internet and try again."))} <button class="tg" data-retry="1">${esc(tr('Try again'))}</button></div>`;
      });
  });
}
/* «Моя волна»: всё, что нашли рекомендации, одной длинной очередью */
async function wave() {
  if (offline()) {
    toast(tr('Recommendations need the internet. Your library works offline.'));
    return;
  }
  toast(tr('Loading…'));
  const ls = await Promise.all(
    discShelves().map(([k, , p]) =>
      discL[k]
        ? Promise.resolve(discL[k])
        : auList(p, k)
            .then(l => (discL[k] = l.slice(0, 24)))
            .catch(() => [])
    )
  );
  const seen = new Set(),
    pool = [];
  ls.flat().forEach(t => {
    if (t && !seen.has(t.id) && !tracks.some(x => x.auid === t.auid)) {
      seen.add(t.id);
      pool.push(t);
    }
  });
  if (!pool.length) {
    toast(tr("Couldn't load. Check the internet and try again."));
    return;
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  queue = pool;
  uq = [];
  if (shuffle) {
    shuffle = false;
    $('sh').classList.remove('on');
  }
  play(0);
  if (tab === 'disc') draw();
}
/* сохранить трек из интернета: скачать в библиотеку (можно сразу в избранное) */
/* ниже дополнена 3 раза, все места: node tools/where.js saveRemote */
async function saveRemote(t, fav) {
  if (t && t.radio) {
    rToggle(t);
    return;
  }
  if (!t || !t.stream) return;
  const ex = tracks.find(x => x.auid === t.auid);
  if (ex) {
    if (fav && !favs.has(ex.id)) {
      favs.add(ex.id);
      saveFav();
      draw();
    }
    toast(tr('Already in your library'));
    return ex.id;
  }
  if (offline()) {
    toast(tr('No internet'));
    return;
  }
  toast(tr('Saving…'));
  try {
    const blob = await (await net(t.stream, 60000)).blob();
    if (!blob.size || blob.size > 120 * 1048576) throw new Error('size');
    const title = (t.name || 'track').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'track',
      meta = { name: title, fn: title + '.mp3', size: blob.size, added: Date.now(), auid: t.auid };
    if (t.artist) meta.artist = t.artist;
    {
      const L = licInfo(t.license);
      if (L) meta.lic = { code: L.code, name: L.name, url: L.url, ok: L.ok, src: 'Audius' };
    }
    if (t.dur) meta.dur = t.dur;
    if (t.genre) meta.album = t.genre;
    if (t.art) {
      try {
        meta.cover = await toCover(await (await net(t.art, 15000)).blob());
      } catch (e) {}
    }
    const id = await putRaw(
      meta,
      new File([blob], meta.fn, { type: blob.type && /^audio/.test(blob.type) ? blob.type : 'audio/mpeg' })
    );
    if (fav) {
      favs.add(id);
      saveFav();
    }
    await refresh();
    toast(trf('Saved to library: {name}', { name: title }) + (fav ? ' ♥' : ''));
    return id;
  } catch (e) {
    toast(tr(e instanceof NetErr || offline() ? 'No internet' : 'Download failed'));
  }
}
$('savb').onclick = () => saveRemote(queue[idx], true);
/* «Какую музыку вы любите?» */
let genSel = new Set(),
  genFirst = false;
function genOpen(first) {
  genFirst = !!first;
  genSel = new Set(genres());
  genUI();
  $('gen').hidden = false;
}
function genUI() {
  $('genl').innerHTML = GEN.map(
    g =>
      `<button class="gch${genSel.has(g) ? ' on' : ''}" data-g="${esc(g)}" aria-pressed="${genSel.has(g)}">${esc(tr(g))}</button>`
  ).join('');
  $('genok').textContent = tr('Show recommendations') + (genSel.size ? ` (${genSel.size})` : '');
}
$('genl').onclick = e => {
  const b = e.target.closest('[data-g]');
  if (!b) return;
  const g = b.dataset.g;
  genSel.has(g) ? genSel.delete(g) : genSel.add(g);
  genUI();
};
const genDone = () => {
  try {
    localStorage.setItem('voxelify-onb', '1');
  } catch (e) {}
  $('gen').hidden = true;
};
$('genok').onclick = () => {
  cfg.genres = [...genSel].join('|');
  persist();
  Object.keys(discL).forEach(k => delete discL[k]);
  genDone();
  hideAnim($('prof'));
  document.querySelector('#tabs [data-t=disc]').click();
};
$('genskip').onclick = () => {
  genDone();
  if (!genFirst) return;
  document.querySelector('#tabs [data-t=disc]').click();
};
function lngOpen() {
  const L = Object.entries(LNGN);
  $('lngl').innerHTML = L.map(
    ([v, n]) =>
      `<button class="gch lch${v === cfg.lang ? ' on' : ''}" data-l="${v}" lang="${v}" ${v === 'ar' ? 'dir="rtl"' : ''}>${lngFlag(v)}${esc(n)}</button>`
  ).join('');
  $('lng').hidden = false;
}
$('lngl').onclick = e => {
  const b = e.target.closest('[data-l]');
  if (!b) return;
  cfg.lang = b.dataset.l;
  persist();
  restyle();
  [...$('lngl').children].forEach(x => x.classList.toggle('on', x === b));
};
$('lngok').onclick = () => {
  persist();
  $('lng').hidden = true;
  genOpen(true);
};
$('genb').onclick = () => genOpen(false);
/* приватность: забыть историю или стереть всё, что приложение хранит на устройстве */
function forgetHistory() {
  lh = {};
  saveHist();
  ls = { sec: 0, h: Array(24).fill(0), t: {}, since: Date.now() };
  saveStats();
  recent = [];
  try {
    localStorage.removeItem('voxelify-recent');
  } catch (e) {}
  if (typeof showRecent === 'function') showRecent();
  draw();
  statsUI();
}
$('delhist').onclick = () =>
  ask(
    'Delete the listening history, statistics and recent searches?',
    () => {
      forgetHistory();
      toast(tr('History deleted'));
    },
    'Delete',
    true
  );
$('delall').onclick = () =>
  ask(
    'Delete all data? Music, playlists, favorites, history and settings will be removed from this device. This cannot be undone.',
    async () => {
      window.__wiping = true;
      try {
        a.pause();
      } catch (e) {}
      try {
        Object.keys(localStorage)
          .filter(k => /^vox/.test(k))
          .forEach(k => localStorage.removeItem(k));
      } catch (e) {}
      try {
        if (db) db.close();
        await new Promise(r => {
          const q = indexedDB.deleteDatabase('voxellify');
          q.onsuccess = q.onerror = q.onblocked = () => r();
        });
      } catch (e) {}
      try {
        if ('caches' in window) await caches.delete('voxelify-share');
      } catch (e) {}
      location.reload();
    },
    'Delete',
    true
  );

/* #Подсказки: при наведении мышью кнопка показывает своё имя */
{
  const tp = document.createElement('div');
  tp.id = 'tip';
  tp.setAttribute('role', 'tooltip');
  document.body.appendChild(tp);
  let tt = null,
    el = null;
  const hide = () => {
    clearTimeout(tt);
    tt = null;
    el = null;
    tp.classList.remove('on');
  };
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const b = e.target.closest('button[aria-label],a[aria-label]');
    if (b === el) return;
    hide();
    if (!b) return;
    const txt = b.getAttribute('aria-label');
    if (!txt || b.textContent.trim() === txt) return;
    el = b;
    tt = setTimeout(() => {
      if (!el) return;
      tp.textContent = txt;
      tp.classList.add('on');
      const r = el.getBoundingClientRect(),
        w = tp.offsetWidth,
        h = tp.offsetHeight;
      let x = r.left + r.width / 2 - w / 2,
        y = r.top - h - 8;
      if (y < 6) y = r.bottom + 8;
      x = Math.max(6, Math.min(innerWidth - w - 6, x));
      tp.style.left = x + 'px';
      tp.style.top = y + 'px';
    }, 380);
  });
  document.addEventListener('pointerout', e => {
    if (el && !el.contains(e.relatedTarget)) hide();
  });
  addEventListener('scroll', hide, true);
  document.addEventListener('pointerdown', hide);
}

/* #Таймер сна: за последние 10 секунд громкость плавно уходит, потом пауза */
const PRE = [300, 600, 900, 1800, 3600, 5400, 7200, 10800, 14400, 21600]; // в секундах: от 5 минут до 6 часов
let slEnd = 0,
  slt = null,
  slSet = 0;
const fmtT = x =>
  x < 60 ? `${x} ${tr('s')}` : x < 3600 ? `${+(x / 60).toFixed(1)} ${tr('min')}` : `${+(x / 3600).toFixed(1)} ${tr('h')}`;
const mmss = x =>
  x >= 3600
    ? Math.floor(x / 3600) + ':' + String(Math.floor(x / 60) % 60).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0')
    : Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0');
function slChips() {
  $('slg').innerHTML = PRE.map(
    x => `<button class="tg${slEnd && slSet === x ? ' on' : ''}" data-s="${x}">${fmtT(x)}</button>`
  ).join('');
}
function sleepUI() {
  const r = slEnd ? Math.max(0, Math.ceil((slEnd - Date.now()) / 1000)) : 0,
    t =
      ico('moon') +
      (slEnd
        ? ' ' +
          (r < 60
            ? r + 's'
            : r < 3600
              ? Math.ceil(r / 60) + 'm'
              : r < 86400
                ? Math.floor(r / 3600) + 'h' + String(Math.ceil((r % 3600) / 60) % 60).padStart(2, '0')
                : r < SLU.y
                  ? Math.ceil(r / 86400) + 'd'
                  : Math.round(r / SLU.y) + 'y')
        : '');
  if ($('slp')._h !== t) {
    $('slp')._h = t;
    $('slp').innerHTML = t;
  }
  $('slp').classList.toggle('on', !!slEnd);
  if (!$('sl').hidden) {
    $('slst').textContent = slEnd
      ? trf('Stopping in {t}', {
          t:
            r >= 86400
              ? (r >= SLU.y ? Math.floor(r / SLU.y) + ' ' + tr('y.') + ' ' : '') +
                Math.floor((r % SLU.y) / 86400) +
                ' ' +
                tr('d.') +
                ' ' +
                mmss(r % 86400)
              : mmss(r)
        })
      : tr('Sleep timer off');
    slChips();
  }
}
function stopSleep() {
  clearInterval(slt);
  slEnd = 0;
  a.volume = vol;
  sleepUI();
}
/* свои единицы: месяц — 30,44 дня, год — 365,25 дня, век — 100 лет (шутка, но таймер и правда столько идёт) */
const SLU = { s: 1, m: 60, h: 3600, d: 86400, w: 604800, mo: 2629800, y: 31557600, c: 3155760000 };
/* завести таймер сна */
function startSleep(sec, lbl) {
  sec = Math.max(1, Math.min(SLU.c * 99, Math.round(sec)));
  clearInterval(slt);
  a.volume = vol;
  slSet = sec;
  slEnd = Date.now() + sec * 1000;
  slt = setInterval(sleepTick, 500);
  sleepUI();
  toast(trf('Stopping in {t}', { t: lbl || fmtT(sec) }));
}
/* отсчёт таймера сна и плавное затихание */
function sleepTick() {
  const r = slEnd - Date.now();
  if (r <= 0) {
    stopSleep();
    a.pause();
    ra.pause();
    toast(tr('Sleep timer: paused'));
    return;
  }
  if (r < 10000) a.volume = (vol * r) / 10000;
  sleepUI();
}
const EQN = {
  flat: 'Flat',
  bass: 'Bass',
  vocal: 'Vocal',
  headphones: 'Headphones',
  car: 'Car',
  rock: 'Rock',
  electronic: 'Electronic',
  classical: 'Classical',
  quiet: 'Quiet room',
  custom: 'Custom'
};
/* ползунки эквалайзера */
function eqUI() {
  const g = eqArr();
  $('eqon').classList.toggle('on', !!cfg.eqon);
  $('eqon').setAttribute('aria-pressed', !!cfg.eqon);
  $('eqsheet').classList.toggle('eqoff', !cfg.eqon);
  $('eqpre').innerHTML = Object.keys(EQN)
    .filter(k => k !== 'custom' || cfg.eqp === 'custom')
    .map(k => `<button class="${cfg.eqp === k ? 'on' : ''}" data-p="${k}">${esc(tr(EQN[k]))}</button>`)
    .join('');
  if (!$('eqbands').children.length)
    $('eqbands').innerHTML = EQF.map(
      (f, i) =>
        `<label class="eqband"><span class="eqv" id="eqv${i}"></span><input type="range" min="-12" max="12" step="1" data-b="${i}" aria-label="${f < 1000 ? f + ' ' + tr('Hz') : f / 1000 + ' ' + tr('kHz')}"><small>${f < 1000 ? f : f / 1000 + 'k'}</small></label>`
    ).join('');
  g.forEach((v, i) => {
    const r = $('eqbands').querySelector(`[data-b="${i}"]`);
    if (+r.value !== v) r.value = v;
    $('eqv' + i).textContent = (v > 0 ? '+' : '') + v;
  });
  $('xf').value = +cfg.xf || 0;
  $('xfv').textContent = +cfg.xf ? cfg.xf + ' ' + tr('s') : tr('Off');
  $('levb').classList.toggle('on', !!cfg.lev);
  $('levb').setAttribute('aria-pressed', !!cfg.lev);
}
/* запомнить свой набор эквалайзера */
const eqSave = () => {
  applyAudio();
  persist();
  eqUI();
};
$('eqb').onclick = () => {
  $('eqd').hidden = false;
  eqUI();
};
$('eqx').onclick = () => ($('eqd').hidden = true);
$('eqd').onclick = e => {
  if (e.target === $('eqd')) $('eqd').hidden = true;
};
$('eqpre').onclick = e => {
  const b = e.target.closest('[data-p]');
  if (!b || !EQP[b.dataset.p]) return;
  cfg.eqp = b.dataset.p;
  cfg.eq = EQP[cfg.eqp].join(',');
  cfg.eqon = true;
  eqSave();
};
$('eqbands').oninput = e => {
  const r = e.target.closest('[data-b]');
  if (!r) return;
  const g = eqArr();
  g[+r.dataset.b] = +r.value;
  cfg.eq = g.join(',');
  cfg.eqp = Object.keys(EQP).find(k => EQP[k].join(',') === cfg.eq) || 'custom';
  cfg.eqon = true;
  eqSave();
};
$('eqon').onclick = () => {
  cfg.eqon = !cfg.eqon;
  eqSave();
};
$('eqreset').onclick = () => {
  cfg.eq = EQP.flat.join(',');
  cfg.eqp = 'flat';
  eqSave();
};
$('xf').oninput = e => {
  cfg.xf = +e.target.value;
  eqSave();
};
$('levb').onclick = () => {
  cfg.lev = !cfg.lev;
  eqSave();
};
$('wrb').onclick = wrOpen;
$('wrx').onclick = () => ($('wr').hidden = true);
$('wrprev').onclick = () => wrGo(-1);
$('wrnext').onclick = () => wrGo(1);
$('wrc').onclick = e => {
  const r = e.currentTarget.getBoundingClientRect();
  wrGo(e.clientX - r.left < r.width / 3 ? -1 : 1);
};
addEventListener('keydown', e => {
  if ($('wr').hidden) return;
  if (e.key === 'ArrowRight') wrGo(1);
  else if (e.key === 'ArrowLeft') wrGo(-1);
  else if (e.key === 'Escape') $('wr').hidden = true;
});
$('wrsave').onclick = async () => {
  const b = await wrBlob(),
    u = URL.createObjectURL(b),
    el = document.createElement('a');
  el.href = u;
  el.download = `voxelify-${new Date().getFullYear()}-${wrI + 1}.png`;
  document.body.appendChild(el);
  el.click();
  el.remove();
  setTimeout(() => URL.revokeObjectURL(u), 30000);
};
$('wrshare').onclick = async () => {
  try {
    const f = new File([await wrBlob()], `voxelify-${new Date().getFullYear()}.png`, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: 'Voxelify' });
    else $('wrsave').click();
  } catch (e) {}
};
$('keyx').onclick = () => ($('keys').hidden = true);
$('keys').onclick = e => {
  if (e.target === $('keys')) $('keys').hidden = true;
};
$('qb').onclick = qOpen;
$('qpx').onclick = () => ($('qp').hidden = true);
$('qp').onclick = e => {
  if (e.target === $('qp')) $('qp').hidden = true;
};
$('qpl').onclick = e => {
  const g = k => {
    const b = e.target.closest(`[data-${k}]`);
    return b ? +b.dataset[k] : null;
  };
  let v;
  if (e.target.closest('[data-qclr]')) {
    uq = [];
    qChanged();
    return;
  }
  if ((v = g('up')) !== null) {
    qMove(v, v - 1);
    return;
  }
  if ((v = g('dn')) !== null) {
    qMove(v, v + 1);
    return;
  }
  if ((v = g('rm')) !== null) {
    uq.splice(v, 1);
    qChanged();
    return;
  }
  if ((v = g('u')) !== null) {
    const id = uq.splice(v, 1)[0],
      t = tracks.find(x => x.id === id);
    if (t) {
      queue.splice(idx + 1, 0, t);
      play(idx + 1);
    }
    qChanged();
    return;
  }
  if ((v = g('ci')) !== null) {
    play(v);
    setTimeout(qDraw, 50);
  }
};
{
  let dragI = -1;
  $('qpl').addEventListener('dragstart', e => {
    const r = e.target.closest('[data-u]');
    if (!r) return;
    dragI = +r.dataset.u;
    e.dataTransfer.effectAllowed = 'move';
    try {
      e.dataTransfer.setData('text/plain', String(dragI));
    } catch (x) {}
    r.classList.add('drag');
  });
  $('qpl').addEventListener('dragover', e => {
    if (dragI < 0) return;
    const r = e.target.closest('[data-u]');
    if (r) {
      e.preventDefault();
      document.querySelectorAll('#qpl .over').forEach(x => x.classList.remove('over'));
      r.classList.add('over');
    }
  });
  $('qpl').addEventListener('drop', e => {
    const r = e.target.closest('[data-u]');
    if (r && dragI >= 0) {
      e.preventDefault();
      qMove(dragI, +r.dataset.u);
    }
    dragI = -1;
  });
  $('qpl').addEventListener('dragend', () => {
    dragI = -1;
    document.querySelectorAll('#qpl .over,#qpl .drag').forEach(x => x.classList.remove('over', 'drag'));
  });
}
$('slp').onclick = () => {
  $('sl').hidden = false;
  sleepUI();
};
$('slx').onclick = () => ($('sl').hidden = true);
$('sl').onclick = e => {
  if (e.target === $('sl')) $('sl').hidden = true;
};
$('slg').onclick = e => {
  const b = e.target.closest('button[data-s]');
  if (b) {
    startSleep(+b.dataset.s);
    $('sl').hidden = true;
  }
};
try {
  const c = JSON.parse(localStorage.getItem('voxelify-sleep') || 'null');
  if (c) {
    $('slv').value = c.v;
    $('slu').value = c.u;
  }
} catch (e) {}
$('slgo').onclick = () => {
  const v = +$('slv').value,
    u = $('slu').value;
  if (!(v > 0)) return;
  try {
    localStorage.setItem('voxelify-sleep', JSON.stringify({ v, u }));
  } catch (e) {}
  startSleep(v * (SLU[u] || 60), v + ' ' + $('slu').selectedOptions[0].textContent);
  $('sl').hidden = true;
};
$('sloff').onclick = () => {
  stopSleep();
  toast(tr('Sleep timer off'));
};
$('slalm').onclick = () => {
  $('sl').hidden = true;
  almOpen();
};
slChips();
