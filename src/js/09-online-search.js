/* ─── Поиск музыки в интернете, лицензии, альбом по ссылке ─── */
/* Поиск в интернете: свободная музыка из Internet Archive. Результат раскрывается (▾) до треков; ⬇ скачивает трек прямо в библиотеку */
const onR = $('onr'),
  offline = () => navigator.onLine === false,
  onMsg = t => {
    onR.innerHTML = `<p class="empty">${esc(t)}</p>`;
  };
class NetErr extends Error {}
async function net(url, ms) {
  const c = new AbortController(),
    tm = setTimeout(() => c.abort(), ms || 15000);
  let r;
  try {
    r = await fetch(url, { signal: c.signal });
  } catch (e) {
    throw new NetErr();
  } finally {
    clearTimeout(tm);
  }
  if (!r.ok) throw new Error('http ' + r.status);
  return r;
}
const onErr = e => tr(e instanceof NetErr || offline() ? 'No internet' : 'Search failed');
/* Источники: Audius (миллионы треков независимых авторов, целиком) и Internet Archive (свободная и общедоступная музыка) */
let onSrc = 'au',
  onPlId = 0,
  onFav = false;
try {
  onSrc = localStorage.getItem('voxelify-onsrc') || 'au';
} catch (e) {}
if (!['au', 'ov', 'ia'].includes(onSrc)) onSrc = 'au';
const AU = 'https://api.audius.co/v1',
  auArt = x => (x.artwork && (x.artwork['150x150'] || x.artwork['480x480'] || x.artwork['1000x1000'])) || '';
function onSync() {}
function plSelFill() {
  const sel = $('onpl');
  sel.innerHTML =
    `<option value="0">${esc(tr('No album'))}</option>` +
    pls.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('') +
    `<option value="new">＋ ${esc(tr('New album'))}</option>`;
  sel.value = plById(onPlId) ? String(onPlId) : '0';
}
safeUi();
$('onsafe').onclick = () => {
  cfg.safe = !safeOn();
  persist();
  safeUi();
  if ($('onq').value.trim()) onSearch();
};
$('onfv').onclick = () => {
  onFav = !onFav;
  $('onfv').classList.toggle('on', onFav);
  $('onfv').setAttribute('aria-pressed', onFav);
};
const onKeep = id => {
  if (onFav) {
    favs.add(id);
    saveFav();
  }
};
$('onpl').onchange = e => {
  const v = e.target.value;
  if (v === 'new') {
    e.target.value = plById(onPlId) ? String(onPlId) : '0';
    plNameDlg(null, p => {
      onPlId = p.id;
    });
  } else onPlId = +v;
};
const onKey = (t, a) =>
  norm(String(t || '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' '))
    .replace(/\b(official|audio|video|lyrics?|hd|hq|remaster(ed)?|full|version|mp3)\b/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '') +
  '|' +
  norm(String(a || '')).replace(/[^\p{L}\p{N}]+/gu, '');
const srcTag = n => `<span class="srct">${n}</span>`;
/* Лицензии. Можно использовать свободно, даже в коммерции: CC0, Public Domain Mark, CC BY, CC BY-SA. Для BY и BY-SA нужно указать автора. NC (не для коммерции), ND (без изменений) и «все права защищены» в безопасном режиме не показываются */
const LICOK = ['cc0', 'pdm', 'by', 'by-sa'];
function licInfo(raw, ver) {
  let s = String(raw || '')
    .toLowerCase()
    .trim();
  if (!s) return null;
  let code = null,
    v = ver ? String(ver) : '';
  if (/all rights reserved/.test(s)) return { code: 'arr', name: '© All rights reserved', url: '', ok: false };
  if (/publicdomain\/zero|\bcc0\b|cc-0/.test(s)) code = 'cc0';
  else if (/publicdomain\/mark|public domain|^pdm$|\bpdm\b/.test(s)) code = 'pdm';
  else {
    const m = s.match(/licenses\/([a-z-]+)\/(\d(?:\.\d)?)/);
    if (m) {
      code = m[1];
      v = v || m[2];
    } else {
      const w = s
        .replace(/attribution/g, 'by')
        .replace(/non-?commercial/g, 'nc')
        .replace(/share-?alike/g, 'sa')
        .replace(/no-?deriv\w*/g, 'nd');
      if (/^(by|by-sa|by-nc|by-nd|by-nc-sa|by-nc-nd)$/.test(w)) code = w;
      else if (/\bby\b/.test(w) && /(cc|creative|^by)/.test(w)) {
        code = 'by' + (/\bnc\b/.test(w) ? '-nc' : '') + (/\bsa\b/.test(w) ? '-sa' : /\bnd\b/.test(w) ? '-nd' : '');
      }
      const vm = s.match(/(\d\.\d)/);
      if (vm && !v) v = vm[1];
    }
  }
  if (!code) return null;
  const name = code === 'cc0' ? 'CC0' : code === 'pdm' ? tr('Public domain') : 'CC ' + code.toUpperCase() + (v ? ' ' + v : ''),
    url =
      code === 'cc0'
        ? 'https://creativecommons.org/publicdomain/zero/1.0/'
        : code === 'pdm'
          ? 'https://creativecommons.org/publicdomain/mark/1.0/'
          : 'https://creativecommons.org/licenses/' + code + '/' + (v || '4.0') + '/';
  return { code, name, url, ok: LICOK.includes(code) };
}
const licB = l =>
  l
    ? `<span class="licb ${l.ok ? 'ok' : 'no'}" title="${esc(l.ok ? (l.code === 'cc0' || l.code === 'pdm' ? tr('Free to use anywhere') : tr('Free to use anywhere, credit the author')) : tr('Personal listening only'))}">${esc(l.name)}</span>`
    : `<span class="licb no" title="${esc(tr('Personal listening only'))}">${esc(tr('License unknown'))}</span>`;
const auLic = x => licInfo(x.license),
  ovL = x => licInfo(x.license_url || x.license, x.license_version),
  iaL = x => licInfo([].concat(x.licenseurl || [])[0]);
function safeOn() {
  return cfg.safe !== false;
}
function safeUi() {
  const b = $('onsafe');
  if (!b) return;
  b.classList.toggle('on', safeOn());
  b.setAttribute('aria-pressed', safeOn());
}
const plTracks = pid => {
  const p = plById(pid);
  return p ? p.ids.map(i => tracks.find(t => t.id === i)).filter(Boolean) : [];
};
const credLine = t => {
  const L = t.lic;
  return `«${t.name}»${t.artist ? ' — ' + t.artist : ''} · ${L.name}${L.url ? ' (' + L.url + ')' : ''}${L.src ? ' · ' + L.src : ''}`;
};
async function creditsCopy(l) {
  const ok = l.filter(t => t.lic && t.lic.ok),
    bad = l.length - ok.length;
  if (!ok.length) {
    toast(tr('No tracks with a free license here. Find them in the internet search with “Only music free to reuse”.'));
    return;
  }
  const txt = tr('Music') + ':\n' + ok.map(credLine).join('\n');
  try {
    await navigator.clipboard.writeText(txt);
  } catch (e) {
    prompt(tr('Copy credits for a video'), txt);
    return;
  }
  toast(
    trf('Credits copied: {n}', { n: ok.length }) + (bad ? ' · ' + trf('{n} without a free license were skipped', { n: bad }) : '')
  );
}
/* Поделиться альбомом по ссылке. В ссылку попадает только музыка из интернета (номер Audius или адрес файла), свои файлы никогда */
const b64u = s =>
    btoa(unescape(encodeURIComponent(s)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, ''),
  ub64u = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
/* трек в коротком виде для ссылки */
const shareItem = t =>
  t.auid
    ? ['a', String(t.auid), t.name, t.artist || '']
    : t.srcu
      ? ['u', t.srcu, t.name, t.artist || '', (t.lic && t.lic.code) || '']
      : null;
/* сделать ссылку на альбом */
async function shareAlbum(pid) {
  const p = plById(pid);
  if (!p) return;
  const l = plTracks(pid),
    it = l.map(shareItem).filter(Boolean),
    skip = l.length - it.length;
  if (!it.length) {
    toast(tr('Only music found online can be shared. Your own files stay on your device.'));
    return;
  }
  const url =
      location.href.split('#')[0].split('?')[0] +
      '#alb=' +
      b64u(JSON.stringify({ v: 1, n: p.name, a: p.artist || '', t: it.slice(0, 100) })),
    note = skip ? ' · ' + trf('{n} own files are not included', { n: skip }) : '';
  try {
    if (navigator.share && matchMedia('(pointer:coarse)').matches) {
      await navigator.share({ title: trf('Album “{name}” in Voxelify', { name: p.name }), url });
      if (note) toast(note.slice(3));
    } else {
      await navigator.clipboard.writeText(url);
      toast(tr('Link copied') + note);
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
    prompt(tr('Share album'), url);
  }
}
/* принять альбом из ссылки */
async function takeAlbum() {
  const m = location.hash.match(/^#alb=([\w-]+)/);
  if (!m) return;
  try {
    history.replaceState(null, '', location.pathname + location.search);
  } catch (e) {}
  let d = null;
  try {
    d = JSON.parse(ub64u(m[1]));
  } catch (e) {}
  if (!d || !Array.isArray(d.t) || !d.t.length) {
    toast(tr('This album link is broken'));
    return;
  }
  d.t = d.t
    .filter(
      x =>
        Array.isArray(x) &&
        ((x[0] === 'a' && /^\w{1,40}$/.test(String(x[1]))) || (x[0] === 'u' && /^https:\/\//.test(String(x[1]))))
    )
    .slice(0, 100);
  if (!d.t.length) {
    toast(tr('This album link is broken'));
    return;
  }
  ask(
    trf('A friend shared the album “{name}” ({n} tracks). Download it into your library?', {
      name: String(d.n || '').slice(0, 60),
      n: d.t.length
    }),
    () => getShared(d),
    'Download'
  );
}
async function getShared(d) {
  if (offline()) {
    toast(tr('No internet'));
    return;
  }
  const p = plNew(
    String(d.n || '')
      .trim()
      .slice(0, 60) || tr('Album')
  );
  if (!p) return;
  if (d.a) p.artist = String(d.a).slice(0, 80);
  savePl();
  let n = 0,
    i = 0;
  for (const it of d.t) {
    i++;
    toast(trf('Downloading {i} of {n}…', { i, n: d.t.length }));
    let id = null;
    try {
      if (it[0] === 'a') {
        const ex = tracks.find(x => x.auid == it[1]);
        if (ex) id = ex.id;
        else {
          let x = null;
          try {
            x = (await (await net(AU + '/tracks/' + encodeURIComponent(it[1]) + '?app_name=Voxelify')).json()).data;
          } catch (e) {}
          id = await saveRemote(
            x && x.id
              ? auTrack(x)
              : {
                  auid: String(it[1]),
                  name: String(it[2] || 'track').slice(0, 200),
                  artist: String(it[3] || '').slice(0, 120),
                  stream: AU + '/tracks/' + encodeURIComponent(it[1]) + '/stream?app_name=Voxelify'
                },
            false
          );
        }
      } else {
        const ex = tracks.find(x => x.srcu === it[1]);
        if (ex) id = ex.id;
        else {
          const blob = await (await net(it[1], 60000)).blob();
          if (!blob.size || blob.size > 120 * 1048576) throw new Error('size');
          const title =
              String(it[2] || 'track')
                .replace(/[\\/:*?"<>|]+/g, ' ')
                .trim()
                .slice(0, 200) || 'track',
            ft = (String(it[1]).match(/\.(mp3|ogg|oga|opus|flac|wav|m4a)(\?|$)/i) || [, 'mp3'])[1].toLowerCase(),
            meta = { name: title, fn: title + '.' + ft, size: blob.size, added: Date.now(), srcu: it[1] };
          if (it[3]) meta.artist = String(it[3]).slice(0, 120);
          const L = it[4] && licInfo(it[4]);
          if (L) meta.lic = { code: L.code, name: L.name, url: L.url, ok: L.ok, src: it[1] };
          id = await putRaw(
            meta,
            new File([blob], meta.fn, { type: blob.type && /^audio/.test(blob.type) ? blob.type : 'audio/mpeg' })
          );
        }
      }
    } catch (e) {}
    if (id != null && plAdd(p.id, id) !== null) n++;
  }
  savePl();
  await refresh();
  openAlbums();
  plSelFill();
  toast(trf('Album saved: {name}', { name: p.name }) + ` (${n}/${d.t.length})`);
}
addEventListener('hashchange', takeAlbum);
async function copyCredit(t) {
  const l = t.lic || {};
  const txt = `«${t.name}»${t.artist ? ' — ' + t.artist : ''}${l.name ? ' · ' + l.name + (l.url ? ' (' + l.url + ')' : '') : ''}${l.src ? ' · ' + l.src : ''}`;
  try {
    await navigator.clipboard.writeText(txt);
  } catch (e) {
    prompt(tr('Copy credit for your video'), txt);
    return;
  }
  toast(tr('Credit copied') + ': ' + txt);
}
/* запрос к Audius (сам выбирает рабочий сервер) */
async function auFetch(q) {
  const d =
    (await (await net(AU + '/tracks/search?query=' + encodeURIComponent(q) + '&limit=25&app_name=Voxelify')).json()).data || [];
  return d.filter(x => x && x.id && x.is_streamable !== false);
}
/* ответ Audius в виде строк поиска */
function auRows(l, seen) {
  if (safeOn())
    l = l.filter(x => {
      const L = auLic(x);
      return L && L.ok;
    });
  l = l.filter(x => {
    const k = onKey(x.title, x.user && x.user.name);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  onR._a = l;
  return l
    .map(
      (x, i) =>
        `<div class="onitem"><div class="onrow">${auArt(x) ? `<img class="onart" src="${esc(auArt(x))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}<div class="onin"><b>${esc(x.title || '')}</b><small>${esc((x.user && x.user.name) || '')}${x.duration ? ' · ' + mmss(Math.round(x.duration)) : ''}</small></div>${licB(auLic(x))}${srcTag('Audius')}<button class="ondl au" data-au="${i}" aria-label="${esc(tr('Download to library'))}">${ico('dl')}</button></div></div>`
    )
    .join('');
}
async function auGet(btn) {
  if (btn.disabled) return;
  const x = onR._a && onR._a[+btn.dataset.au];
  if (!x) return;
  if (offline()) {
    toast(tr('No internet'));
    return;
  }
  btn.disabled = true;
  btn.textContent = '…';
  try {
    const blob = await (await net(AU + '/tracks/' + encodeURIComponent(x.id) + '/stream?app_name=Voxelify', 60000)).blob();
    if (!blob.size || blob.size > 120 * 1048576) throw new Error('size');
    const title = (x.title || 'track').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'track',
      meta = { name: title, fn: title + '.mp3', size: blob.size, added: Date.now(), auid: x.id };
    if (x.user && x.user.name) meta.artist = x.user.name;
    {
      const L = auLic(x);
      if (L)
        meta.lic = {
          code: L.code,
          name: L.name,
          url: L.url,
          ok: L.ok,
          src: x.permalink ? 'https://audius.co' + x.permalink : 'Audius'
        };
    }
    const art = x.artwork && (x.artwork['480x480'] || x.artwork['1000x1000'] || auArt(x));
    if (art) {
      try {
        meta.cover = await toCover(await (await net(art, 15000)).blob());
      } catch (e) {}
    }
    const id = await putRaw(
        meta,
        new File([blob], meta.fn, { type: blob.type && /^audio/.test(blob.type) ? blob.type : 'audio/mpeg' })
      ),
      pl = plById(onPlId);
    if (pl) plAdd(pl.id, id);
    onKeep(id);
    await refresh();
    btn.innerHTML = ico('check');
    btn.classList.add('done');
    toast(tr('Added:') + ' ' + title + (pl ? ' → ' + pl.name : '') + (onFav ? ' ♥' : ''));
  } catch (err) {
    btn.disabled = false;
    btn.innerHTML = ico('dl');
    toast(tr(err instanceof NetErr || offline() ? 'No internet' : 'Download failed'));
  }
}
/* Openverse (api.openverse.org): открытый поиск звука под Creative Commons. Ключ не нужен, до 20 результатов на странице. Длительность в миллисекундах */
const OV = 'https://api.openverse.org/v1/audio/',
  ovSecs = d => (!d ? 0 : d > 36000 ? Math.round(d / 1000) : Math.round(d));
async function ovFetch(q) {
  const lf = safeOn() ? '&license=' + LICOK.join(',') : '';
  let r;
  try {
    r = await net(OV + '?q=' + encodeURIComponent(q) + '&page_size=20&category=music' + lf);
  } catch (e) {
    if (e instanceof NetErr) throw e;
    r = await net(OV + '?q=' + encodeURIComponent(q) + '&page_size=20' + lf);
  }
  return ((await r.json()).results || []).filter(x => x && x.url && (!safeOn() || (ovL(x) || {}).ok));
}
function ovRows(l, seen) {
  l = l.filter(x => {
    const k = onKey(x.title, x.creator);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  onR._o = l;
  return l
    .map(
      (x, i) =>
        `<div class="onitem"><div class="onrow">${x.thumbnail ? `<img class="onart" src="${esc(x.thumbnail)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<div class="onin"><b>${esc(x.title || '')}</b><small>${esc([x.creator, ovSecs(x.duration) ? mmss(ovSecs(x.duration)) : '', x.source].filter(Boolean).join(' · '))}</small></div>${licB(ovL(x))}${x.foreign_landing_url ? `<a class="onlk" href="${esc(x.foreign_landing_url)}" target="_blank" rel="noopener" aria-label="${esc(tr('Open in browser'))}">${ico('ext')}</a>` : ''}${srcTag('Openverse')}<button class="ondl ov" data-ov="${i}" aria-label="${esc(tr('Download to library'))}">${ico('dl')}</button></div></div>`
    )
    .join('');
}
async function ovGet(btn) {
  if (btn.disabled) return;
  const x = onR._o && onR._o[+btn.dataset.ov];
  if (!x) return;
  if (offline()) {
    toast(tr('No internet'));
    return;
  }
  btn.disabled = true;
  btn.textContent = '…';
  try {
    const blob = await (await net(x.url, 60000)).blob();
    if (!blob.size || blob.size > 120 * 1048576) throw new Error('size');
    const ft = String(x.filetype || (x.url.match(/\.(mp3|ogg|oga|opus|flac|wav|m4a)(\?|$)/i) || [, 'mp3'])[1]).toLowerCase(),
      title = (x.title || 'track').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'track',
      meta = { name: title, fn: title + '.' + ft, size: blob.size, added: Date.now(), srcu: x.url };
    if (x.creator) meta.artist = x.creator;
    {
      const L = ovL(x);
      if (L)
        meta.lic = { code: L.code, name: L.name, url: L.url, ok: L.ok, src: x.foreign_landing_url || x.source || 'Openverse' };
    }
    if (x.thumbnail) {
      try {
        meta.cover = await toCover(await (await net(x.thumbnail, 15000)).blob());
      } catch (e) {}
    }
    const id = await putRaw(
        meta,
        new File([blob], meta.fn, {
          type: blob.type && /^audio/.test(blob.type) ? blob.type : 'audio/' + (ft === 'mp3' ? 'mpeg' : ft)
        })
      ),
      pl = plById(onPlId);
    if (pl) plAdd(pl.id, id);
    onKeep(id);
    await refresh();
    btn.innerHTML = ico('check');
    btn.classList.add('done');
    toast(tr('Added:') + ' ' + title + (pl ? ' → ' + pl.name : '') + (onFav ? ' ♥' : ''));
  } catch (err) {
    btn.disabled = false;
    btn.innerHTML = ico('dl');
    toast(
      tr(
        offline()
          ? 'No internet'
          : err instanceof NetErr
            ? 'This site does not allow direct download. Open it in the browser (↗).'
            : 'Download failed'
      )
    );
  }
}
/* Сервисы, где есть почти всё. Слушать дают только у себя, поэтому это ссылки на такой же поиск там */
const EXT = [
  ['YouTube Music', 'https://music.youtube.com/search?q=', 'https://music.youtube.com/'],
  ['Spotify', 'https://open.spotify.com/search/', 'https://open.spotify.com/'],
  ['Яндекс Музыка', 'https://music.yandex.ru/search?text=', 'https://music.yandex.ru/'],
  ['VK Музыка', 'https://vk.com/audio?q=', 'https://vk.com/audio'],
  ['SoundCloud', 'https://soundcloud.com/search?q=', 'https://soundcloud.com/'],
  ['Apple Music', 'https://music.apple.com/search?term=', 'https://music.apple.com/'],
  ['Deezer', 'https://www.deezer.com/search/', 'https://www.deezer.com/'],
  ['Bandcamp', 'https://bandcamp.com/search?q=', 'https://bandcamp.com/']
];
function extLinks() {
  const q = $('onq').value.trim(),
    e = encodeURIComponent(q);
  $('onexl').innerHTML = EXT.map(
    ([n, u, h]) =>
      `<a class="exl" href="${esc(q ? u + e : h)}" target="_blank" rel="noopener noreferrer">${esc(n)} ${ico('ext')}</a>`
  ).join('');
}
$('onq').addEventListener('input', extLinks);
extLinks();
async function iaFetch(q) {
  const r = await net(
    'https://archive.org/advancedsearch.php?q=' +
      encodeURIComponent(`(title:(${q}) OR creator:(${q})) AND mediatype:audio`) +
      '&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=licenseurl&rows=' +
      (safeOn() ? 80 : 25) +
      '&output=json&sort[]=' +
      encodeURIComponent('downloads desc')
  );
  return ((await r.json()).response.docs || []).filter(x => !safeOn() || (iaL(x) || {}).ok);
}
let onTok = 0;
/* Один поиск сразу по всем источникам. Одна и та же песня (те же название и исполнитель, без «(Official Audio)» и подобного) показана один раз: сначала Audius, потом Openverse, потом альбомы Internet Archive */
async function onSearch() {
  const q = $('onq')
    .value.replace(/[^\p{L}\p{N} ]+/gu, ' ')
    .trim();
  if (!q) return;
  if (offline()) return onMsg(tr('No internet'));
  onMsg(tr('Searching…'));
  const my = ++onTok;
  const [au, ov, ia] = await Promise.allSettled([auFetch(q), ovFetch(q), iaFetch(q)]);
  if (my !== onTok) return;
  if ([au, ov, ia].every(r => r.status === 'rejected')) return onMsg(onErr(au.reason));
  const seen = new Set(),
    A = au.status === 'fulfilled' ? auRows(au.value, seen) : '',
    O = ov.status === 'fulfilled' ? ovRows(ov.value, seen) : '';
  let d = ia.status === 'fulfilled' ? ia.value : [];
  d = d.filter(x => {
    const k = onKey(x.title || x.identifier, [].concat(x.creator || []).join(' '));
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  onR._d = d;
  onR._f = {};
  if (!A && !O && !d.length)
    return onMsg(tr(safeOn() ? 'Nothing free to reuse found. Turn off the filter to see everything.' : 'Nothing found.'));
  onR.innerHTML =
    A +
    O +
    d
      .map(
        (x, i) =>
          `<div class="onitem" data-i="${i}"><div class="onrow"><div class="onin onex"><b>${esc(x.title || x.identifier)}</b><small>${esc([].concat(x.creator || []).join(', '))}</small></div><a class="onlk" href="https://archive.org/details/${encodeURIComponent(x.identifier)}" target="_blank" rel="noopener" aria-label="${esc(tr('Open in browser'))}">${ico('ext')}</a>${licB(iaL(x))}${srcTag('Archive')}<button class="onex ontg" aria-label="${esc(tr('Show tracks'))}">${ico('chev')}</button></div><div class="ontr" hidden></div></div>`
      )
      .join('');
}
onR.onclick = async e => {
  const au = e.target.closest('.ondl[data-au]');
  if (au) {
    await auGet(au);
    return;
  }
  const ov = e.target.closest('.ondl[data-ov]');
  if (ov) {
    await ovGet(ov);
    return;
  }
  const dl = e.target.closest('.ondl');
  if (dl) {
    if (dl.disabled) return;
    const x = onR._d[+dl.dataset.i],
      f = onR._f[+dl.dataset.i][+dl.dataset.j];
    if (offline()) {
      toast(tr('No internet'));
      return;
    }
    if (+f.size > 120 * 1048576) {
      toast(tr('File is too large (max 120 MB)'));
      return;
    }
    dl.disabled = true;
    dl.textContent = '…';
    try {
      const r = await net(
          'https://archive.org/download/' +
            encodeURIComponent(x.identifier) +
            '/' +
            f.name.split('/').map(encodeURIComponent).join('/'),
          30000
        ),
        blob = await r.blob(),
        ext = (f.name.match(/\.\w+$/) || ['.mp3'])[0],
        base = (f.title || x.title || f.name.replace(/\.[^.]+$/, '')).replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'track';
      const nid = await putTrack(new File([blob], base + ext, { type: blob.type || 'audio/mpeg' }));
      {
        const L = iaL(x),
          nt = await getMetaById(nid);
        if (nt) {
          nt.srcu =
            'https://archive.org/download/' +
            encodeURIComponent(x.identifier) +
            '/' +
            f.name.split('/').map(encodeURIComponent).join('/');
          await saveMeta(nt);
        }
        if (L && nt) {
          nt.lic = { code: L.code, name: L.name, url: L.url, ok: L.ok, src: 'https://archive.org/details/' + x.identifier };
          if (!nt.artist && x.creator) nt.artist = [].concat(x.creator).join(', ');
          await saveMeta(nt);
        }
      }
      if (plById(onPlId)) plAdd(onPlId, nid);
      onKeep(nid);
      await refresh();
      dl.innerHTML = ico('check');
      toast(tr('Added:') + ' ' + base);
    } catch (err) {
      dl.disabled = false;
      dl.innerHTML = ico('dl');
      toast(tr(err instanceof NetErr || offline() ? 'No internet' : 'Download failed'));
    }
    return;
  }
  const ex = e.target.closest('.onex');
  if (!ex) return;
  const it = ex.closest('.onitem'),
    box = it.querySelector('.ontr'),
    i = +it.dataset.i;
  if (!box.hidden) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  if (box.dataset.ok) return;
  if (offline()) {
    box.innerHTML = `<p class="empty">${esc(tr('No internet'))}</p>`;
    return;
  }
  box.innerHTML = `<p class="empty">${esc(tr('Searching…'))}</p>`;
  try {
    const m = await (await net('https://archive.org/metadata/' + encodeURIComponent(onR._d[i].identifier))).json();
    let fs = (m.files || []).filter(f => /\.(mp3|m4a|ogg|opus|flac|wav)$/i.test(f.name));
    const mp = fs.filter(f => /\.mp3$/i.test(f.name));
    if (mp.length) fs = mp;
    fs = fs.slice(0, 60);
    onR._f[i] = fs;
    box.innerHTML = fs.length
      ? fs
          .map(
            (f, j) =>
              `<div class="onrow sub"><div class="onin"><b>${esc(f.title || f.name.replace(/\.[^.]+$/, ''))}</b><small>${f.size ? mb(+f.size) : ''}</small></div><button class="ondl" data-i="${i}" data-j="${j}" aria-label="${esc(tr('Download to library'))}">${ico('dl')}</button></div>`
          )
          .join('')
      : `<p class="empty">${esc(tr('Nothing found.'))}</p>`;
    box.dataset.ok = fs.length ? '1' : '';
  } catch (err) {
    box.innerHTML = `<p class="empty">${esc(onErr(err))}</p>`;
  }
};
$('onb').onclick = () => {
  plSelFill();
  onSync();
  $('on').hidden = false;
  $('onq').focus();
  if (offline()) onMsg(tr('No internet'));
};
$('onx').onclick = () => ($('on').hidden = true);
$('on').onclick = e => {
  if (e.target === $('on')) $('on').hidden = true;
};
$('ongo').onclick = onSearch;
$('onq').onkeydown = e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    onSearch();
  } else if (e.key === 'Escape') {
    e.stopPropagation();
    $('on').hidden = true;
  }
};
