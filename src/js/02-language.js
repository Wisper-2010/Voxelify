/* ─── Язык интерфейса: словарь и функция tr() ─── */
/* Языки. Ключи — английские фразы, в каждом массиве переводы в том же порядке. Чтобы добавить язык, нужны массив в LG и кнопка в настройках */
/* @словарь */
/* у списка ключей есть указатель: K.indexOf и K.push работают как обычно, только быстрее */
{
  const M = new Map(),
    AP = Array.prototype;
  K.forEach((k, i) => {
    if (!M.has(k)) M.set(k, i);
  });
  K.indexOf = function (k, f) {
    if (f) return AP.indexOf.call(this, k, f);
    const i = M.get(k);
    return i === undefined ? -1 : i;
  };
  K.push = function (...a) {
    for (const k of a) {
      if (!M.has(k)) M.set(k, this.length);
      AP.push.call(this, k);
    }
    return this.length;
  };
}
const RTL = ['ar'];
const TREMPTY = new Set([
    'Tap ♥ on a track to add it to favorites.',
    'Nothing here yet. Tap “Add files” and choose mp3 or mp4. For video, only the audio plays.',
    'No lyrics yet. Open “Edit tags” to paste lyrics or load an .lrc file.',
    'Queue is empty',
    'No tracks',
    'Open a track’s menu and choose “Add to the room playlist”.',
    'Nobody',
    'Empty',
    'Empty. Play an online track (Audius, Internet Archive) and add it here.',
    'No pads yet: their sound files are not added.',
    'No one is listening right now',
    'Save a message from its menu to find it here later.',
    'This server has no stickers of its own yet.',
    'Your servers have no stickers of their own yet.',
    'Medals appear here as you earn them by listening.',
    'No lyrics found',
    'No tracks in this text',
    'Messages are seen only by the people in this room and are deleted with it.',
    'You haven’t blocked anyone.',
    'No copies yet.',
    'No events planned.',
    'No favorites yet',
    'No friends yet. Find people in the search with @ and press “Add friend”.',
    'No ideas yet.',
    'No new requests.',
    'No one found.',
    'No one found. Only profiles linked to Google or e-mail can be found.',
    'No orders yet.',
    'No playlists with friends yet. Make one in the albums tab.',
    'No public servers yet. Make yours public in its settings.',
    'No replies yet.',
    'No reports.',
    'No reports. All quiet.',
    'No servers yet.',
    'No sounds yet.',
    'No stations yet. Tap the heart on a station to keep it here.',
    'Nothing here yet.',
    'Nothing saved yet. Make a background and press “Save to my backgrounds”.',
    'Nothing yet.',
    'Nothing is pinned.',
    'No channels here yet.',
    'No channels yet. A server admin can make a channel in its settings.',
    'No albums yet. Tap “New album”, then add tracks from a track’s menu.',
    'No playlists yet. Tap “New playlist”, then add tracks from a track’s menu.',
    'Nothing found in your library',
    'No tracks found in this playlist',
    'No messages yet. Say hi!',
    'Nobody here yet. Listen to music, and you will be the first.',
    'No tracks with a free license here. Find them in the internet search with “Only music free to reuse”.',
    'Nothing found.'
  ]),
  tr = s => {
    if (TREMPTY.has(s)) s = 'Nothing found';
    if (cfg.lang === 'en') return s;
    const i = K.indexOf(s);
    return (i < 0 ? 0 : (LG[cfg.lang] || [])[i]) || s;
  };
const trf = (k, o) => tr(k).replace(/\{(\w+)\}/g, (m, x) => o[x]); // перевод с {подстановками}
/* уже вставленный перевод возвращается к английскому ключу, чтобы смена языка его тоже затронула */
let i18nLang = 'en';
const i18nRev = {};
function unTr(v) {
  if (i18nLang === 'en') return v;
  let R = i18nRev[i18nLang];
  if (!R) {
    R = i18nRev[i18nLang] = new Map();
    const T = LG[i18nLang] || [];
    K.forEach((k, i) => {
      if (T[i] && !R.has(T[i])) R.set(T[i], k);
    });
  }
  const m = v.match(/^(\s*)([\s\S]*?)(\s*)$/);
  return R.has(m[2]) ? m[1] + R.get(m[2]) + m[3] : v;
}
/* в собранной странице каждый язык лежит в своём файле и докачивается при выборе */
const LNGX = {};
function lngLoad(l) {
  LNGX[l] = 1;
  const e = document.createElement('script');
  e.src = VXLF[l];
  e.onload = () => {
    if (window.VXLG && VXLG[l] && window.VXLH === VXLK) {
      LG[l] = VXLG[l];
      restyle();
    }
  };
  e.onerror = () => {
    setTimeout(() => {
      delete LNGX[l];
    }, 5000);
  };
  document.head.appendChild(e);
}
/* ниже дополнена 3 раза, все места: node tools/where.js i18n */
function i18n() {
  if (cfg.lang !== 'en' && !LG[cfg.lang] && window.VXLF && VXLF[cfg.lang]) {
    if (!LNGX[cfg.lang]) lngLoad(cfg.lang);
    return;
  }
  document.documentElement.lang = cfg.lang;
  document.documentElement.dir = RTL.includes(cfg.lang) ? 'rtl' : 'ltr';
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    if (/^(SCRIPT|STYLE)$/.test(n.parentNode.tagName)) continue;
    if (n.__o === undefined) n.__o = unTr(n.nodeValue);
    const m = n.__o.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (m[2]) n.nodeValue = m[1] + tr(m[2]) + m[3];
  }
  document.querySelectorAll('[aria-label],[placeholder]').forEach(e =>
    ['aria-label', 'placeholder'].forEach(k => {
      if (!e.hasAttribute(k)) return;
      const o = e.__oa || (e.__oa = {});
      if (o[k] === undefined) o[k] = unTr(e.getAttribute(k));
      e.setAttribute(k, tr(o[k]));
    })
  );
  i18nLang = cfg.lang;
}
