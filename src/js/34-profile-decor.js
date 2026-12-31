/* ─── Свет от обложки, колокольчик, нарядные рамки ─── */
/* ================= #Свет от обложки, трек дня, мелкая доводка ================= */
/* #подсказки кнопок тоже следуют за языком */
function ttI18n() {
  document.querySelectorAll('[title]').forEach(e => {
    const o = e.dataset.t0 || (K.includes(e.title) ? e.title : '');
    if (!o) return;
    e.dataset.t0 = o;
    e.title = tr(o);
  });
}
const i18n59 = i18n;
i18n = function () {
  i18n59();
  try {
    ttI18n();
  } catch (e) {}
};
setTimeout(ttI18n, 500);

/* #плеер светится цветом обложки */
var AMB = { k: '', c: '' };
function ambOf(src) {
  return new Promise(res => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = c.height = 12;
        const x = c.getContext('2d');
        x.drawImage(im, 0, 0, 12, 12);
        const d = x.getImageData(0, 0, 12, 12).data;
        let r = 0,
          g = 0,
          b = 0,
          n = 0;
        for (let i = 0; i < d.length; i += 4) {
          const m = Math.max(d[i], d[i + 1], d[i + 2]),
            l = Math.min(d[i], d[i + 1], d[i + 2]);
          if (m < 30 || m - l < 25) continue;
          r += d[i];
          g += d[i + 1];
          b += d[i + 2];
          n++;
        }
        res(n ? `rgb(${(r / n) | 0},${(g / n) | 0},${(b / n) | 0})` : '');
      } catch (e) {
        res('');
      }
    };
    im.onerror = () => res('');
    im.src = src;
  });
}
setInterval(async () => {
  const t = queue[idx],
    img = $('cov') && $('cov').querySelector('img'),
    k = t ? t.id + '|' + (img ? img.src.length : 0) : '';
  if (k === AMB.k) return;
  AMB.k = k;
  const c = img && img.src ? await ambOf(img.src) : '';
  document.documentElement.style.setProperty('--amb', c || 'var(--acc)');
  document.documentElement.classList.toggle('amb', !!t);
}, 1500);

/* #трек дня: один забытый трек из библиотеки, весь день один и тот же */
function totd() {
  if (tracks.length < 5) return null;
  const day = Math.floor(Date.now() / 864e5),
    old = tracks.filter(t => !lh[t.id] || Date.now() - (+lh[t.id].l || 0) > 7 * 864e5),
    L = old.length ? old : tracks;
  let h = (day * 2654435761) >>> 0;
  return L[h % L.length];
}
const drawDisc59 = drawDisc;
drawDisc = function () {
  drawDisc59();
  const head = document.querySelector('#list .dhead'),
    t = totd();
  if (!head || !t || document.getElementById('totd')) return;
  head.insertAdjacentHTML(
    'afterend',
    `<section id="totd"><div class="totdc"><span class="totdcv">${cover(t, 84)}</span><div><small>${ico('spark')} ${esc(tr('Track of the day'))}</small><b>${esc(t.name)}</b><span>${esc(t.artist || tr('From your library'))}</span></div><button class="totdp" aria-label="${esc(tr('Play'))}">${ico('play')}</button></div></section>`
  );
  document.querySelector('#totd .totdp').onclick = () => {
    const i = tracks.indexOf(t);
    queue = tracks.slice();
    uq = [];
    play(Math.max(0, i));
  };
};
/* ================= #Колокольчик, системные уведомления ================= */
if (!IC.bell) IC.bell = '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>';
if (!IC.calendar) IC.calendar = '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>';
/* «Не беспокоить»: молчат уведомления и мелодия звонка */
function ntQuiet() {
  return SV.st0 === 'dnd';
}
/* #системные уведомления, пока Voxelify в фоне; soft — без звука */
async function sysNote(title, body, tag, soft) {
  if (ntQuiet() || !('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return;
  try {
    const g = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration());
    NT.n = { title, body: String(body || '').slice(0, 140), tag: tag || 'vx', at: Date.now() };
    const o = {
      body: NT.n.body,
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      tag: tag || 'vx',
      renotify: !soft,
      silent: !!soft
    };
    if (g) await g.showNotification(title, o);
    else new Notification(title, o);
  } catch (e) {}
}
var NT = { seen: libR('voxelify-ntseen', 0), last: {} };
const socUpd60 = socUpd;
socUpd = function () {
  socUpd60();
  const u = myUid();
  if (!u) return;
  for (const [id, c] of Object.entries(SOC.chats)) {
    const l = c.last;
    if (!l || l.from === u) continue;
    const k = id + '|' + l.at;
    if (NT.last[id] === undefined) {
      NT.last[id] = k;
      continue;
    }
    if (NT.last[id] === k) continue;
    NT.last[id] = k;
    userGet(l.from).then(d =>
      sysNote(d ? d.name || '@' + d.handle : 'Voxelify', l.call === 'miss' ? tr('Missed call') : msgPrev(l), 'dm' + id)
    );
  }
  ntBadge();
};
/* уведомление с сервера, пока Voxelify в фоне: упоминание — со звуком, обычное сообщение — тихое и только на уровне «Все сообщения» */
async function svPingNote(s, c, x) {
  const men = svUnread(s, c) === 2,
    lv = svNtf(s, c),
    d = svD(s);
  if (d && document.hidden && !ntQuiet() && lv !== 'x' && (men || lv === 'a')) {
    const u = (await userGet(x.from)) || {},
      ch = ((d.ch || {})[c] || {}).n || '';
    /* заголовок: кто и где, под ним само сообщение */
    const t = (await svPingTxt(s, c, x)) || (men ? tr('mentioned you') : trf('New message in #{c}', { c: ch }));
    sysNote((u.name || '?') + ' · ' + d.n + (d.g ? '' : ' #' + ch), t, 'sv' + s + '/' + c, !men && !d.g);
  }
  ntBadge();
}
/* push пришёл, а Voxelify открыт в фоне: сервис-воркер спрашивает последнее уведомление, чтобы показать его слова, а не второе такое же */
if (navigator.serviceWorker)
  navigator.serviceWorker.addEventListener('message', e => {
    const p = e.ports && e.ports[0];
    if (!p || !e.data || e.data.vx !== 'note') return;
    const go = n => {
      const x = NT.n && Date.now() - NT.n.at < 20000 && NT.n.title.startsWith(e.data.n) ? NT.n : null;
      if (x || !n) p.postMessage(x);
      else setTimeout(() => go(n - 1), 300);
    };
    go(6);
  });
/* #колокольчик: всё новое в одном месте. Стоит в углу окна чатов, туда его переносит файл 43 */
$('chb').insertAdjacentHTML(
  'beforebegin',
  `<button class="g" id="ntb" hidden aria-label="${esc(tr('Notifications'))}">${ico('bell')}<i class="chbn" hidden></i></button>`
);
vxDlg('ntd', 'Notifications', '');
function ntItems() {
  const u = myUid(),
    L = [];
  if (!u) return L;
  for (const [id, f] of Object.entries(SOC.fr))
    if (f.st === 'req' && f.by !== u) L.push({ k: 'req', at: +f.at || 0, uid: f.by, id });
  for (const [id, c] of Object.entries(SOC.chats)) {
    const l = c.last;
    if (!l || l.from === u || !SOC.fr[id] || SOC.fr[id].st !== 'ok') continue;
    const un = (+l.at || 0) > (+c['r_' + u] || 0);
    if (l.call === 'miss' && Date.now() - (+l.at || 0) < 3 * 864e5) L.push({ k: 'miss', at: +l.at, uid: l.from, id, un });
    else if (un) L.push({ k: 'dm', at: +l.at, uid: l.from, id, txt: msgPrev(l) });
  }
  for (const s of SV.my || [])
    for (const [c, x] of Object.entries(SV.st[s] || {}))
      if (svD(s) && svUnread(s, c) === 2) L.push({ k: 'men', at: +x.at, uid: x.from, s, c });
  for (const s in SV.ev || {})
    for (const e of SV.ev[s] || [])
      if ((e.go || {})[u] && e.at > Date.now() && e.at - Date.now() < 864e5) L.push({ k: 'ev', at: e.at, s, n: e.n });
  return L.sort((a, b) => b.at - a.at).slice(0, 40);
}
function ntBadge() {
  const b = $('ntb');
  if (!b) return;
  b.hidden = !myUid() || !fbOn();
  const n = ntItems().filter(x => x.k !== 'ev' && (x.k !== 'miss' || x.un)).length,
    i = b.querySelector('.chbn');
  i.hidden = !n;
  i.textContent = n > 9 ? '9+' : n;
  if (!$('ntd').hidden) ntDraw();
}
setInterval(ntBadge, 4000);
async function ntDraw() {
  const B = $('ntdb'),
    L = ntItems(),
    U = {};
  await Promise.all([...new Set(L.map(x => x.uid).filter(Boolean))].map(async u => (U[u] = (await userGet(u)) || {})));
  const nm = u => esc((U[u] || {}).name || '@' + ((U[u] || {}).handle || '?'));
  const perm = 'Notification' in window ? Notification.permission : 'denied',
    push = typeof pushCan === 'function' && pushCan();
  let on = false;
  try {
    const g = push && (await navigator.serviceWorker.getRegistration());
    on = !!(g && (await g.pushManager.getSubscription()));
  } catch (e) {}
  const card =
    perm === 'granted' && (on || !push)
      ? ''
      : `<div class="ntcard">${ico('bell')}<div><b>${esc(tr(perm === 'denied' ? 'Notifications are blocked' : 'Turn on notifications'))}</b><small>${esc(tr(perm === 'denied' ? 'Allow them for this site in the browser settings (the lock next to the address).' : 'Messages, mentions and calls, even when Voxelify is closed.'))}</small></div>${perm !== 'denied' ? `<button class="tgbig" id="nton">${esc(tr('Turn on'))}</button>` : ''}</div>`;
  const row = x => {
    const t = hhmm(x.at);
    if (x.k === 'req')
      return `<div class="ntr">${ico('userplus')}<span><b>${nm(x.uid)}</b> ${esc(tr('wants to be your friend'))}<small>${t}</small></span><button class="tg on" data-nty="${esc(x.uid)}">${esc(tr('Accept'))}</button></div>`;
    if (x.k === 'dm')
      return `<button class="ntr" data-ntc="${esc(x.uid)}">${ico('chat')}<span><b>${nm(x.uid)}</b> ${esc(x.txt || '')}<small>${t}</small></span></button>`;
    if (x.k === 'miss')
      return `<div class="ntr${x.un ? ' un' : ''}">${ico('phoneoff')}<span><b>${nm(x.uid)}</b> ${esc(tr('Missed call'))}<small>${t}</small></span><button class="tg on" data-ntcall="${esc(x.uid)}">${ico('phone')} ${esc(tr('Call back'))}</button></div>`;
    if (x.k === 'men') {
      const d = svD(x.s);
      return `<button class="ntr" data-nts="${esc(x.s)}" data-ntch="${esc(x.c)}">${ico('server')}<span><b>${nm(x.uid)}</b> ${esc(tr('mentioned you'))} · ${esc(d ? d.n : '')} #${esc(((d && d.ch) || {})[x.c] ? d.ch[x.c].n : '')}<small>${t}</small></span></button>`;
    }
    const d = svD(x.s);
    return `<button class="ntr" data-nts="${esc(x.s)}">${ico('calendar')}<span><b>${esc(x.n)}</b> ${esc(d ? d.n : '')}<small>${esc(new Date(x.at).toLocaleString(cfg.lang, { weekday: 'short', hour: '2-digit', minute: '2-digit' }))}</small></span></button>`;
  };
  B.innerHTML = L.length ? L.map(row).join('') : `<p class="hint ntemp">${esc(tr('Empty'))}</p>`;
}
$('ntb').onclick = () => {
  showAnim($('ntd'));
  ntDraw();
};
$('ntdb').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'nton') {
    const ok = await Notification.requestPermission();
    if (ok === 'granted' && typeof pushSet === 'function' && pushCan()) await pushSet(true);
    toast(tr(ok === 'granted' ? 'Notifications are on' : 'Notifications are blocked'));
    ntDraw();
  } else if (b.dataset.nty) frAdd(b.dataset.nty);
  else if (b.dataset.ntc) {
    vxHide('ntd');
    chatsOpen(b.dataset.ntc);
  } else if (b.dataset.ntcall) {
    vxHide('ntd');
    callStart(b.dataset.ntcall);
  } else if (b.dataset.nts) {
    vxHide('ntd');
    svOpen(b.dataset.nts, b.dataset.ntch || undefined);
  }
});
/* тот же выключатель в основных настройках */
{
  const f = $('delall').closest('.fld');
  f.insertAdjacentHTML(
    'beforebegin',
    `<div class="fld"><span>${esc(tr('Notifications'))}</span><div class="rb"><button class="tg" id="setnt">${ico('bell')} ${esc(tr('Set up notifications'))}</button></div></div>`
  );
  $('setnt').onclick = () => {
    showAnim($('ntd'));
    ntDraw();
  };
}
/* мягкая подсказка один раз после входа */
setTimeout(() => {
  if (myUid() && 'Notification' in window && Notification.permission === 'default' && !libR('voxelify-nthint', 0)) {
    libW('voxelify-nthint', 1);
    toast(tr('Open Chats and tap the bell to turn on notifications'));
  }
}, 20000);
/* звонки легко найти: в списке друзей кнопка звонка у каждого, в чатах — перезвонить на пропущенный (сделано в колокольчике) */

/* ================= #Нарядные рамки по редкости ================= */
/* открыта ли вещь: r — за что её дают (пасхалки, значок, статус) */
function custOk(r) {
  if (!r || isFounder()) return true;
  const eg = Object.keys(eggsGot()).length,
    R = myRank();
  return r === 'eggs2'
    ? eg >= 2
    : r === 'eggs3'
      ? eg >= 3
      : r === 'eggsall'
        ? eg >= Object.keys(EGGS).length
        : r === 'h10'
          ? !!bdg.e.h10
          : r === 'melo'
            ? !!bdg.e.melo
            : r === 'style'
              ? !!bdg.e.style
              : r === 'snow'
                ? !!eggsGot().snow || winterSeason()
                : r === 'night'
                  ? (ls.h || []).slice(0, 5).reduce((a, b) => a + b, 0) >= 3600
                  : r === 'vip'
                    ? R >= 1
                    : r === 'prem'
                      ? R >= 2
                      : r === 'leg'
                        ? R >= 3
                        : r === 'friend'
                          ? !!myMod().friend
                          : false;
}
function custHint(r) {
  return r === 'vip' || r === 'prem' || r === 'leg'
    ? trf('For the status “{name}”', { name: tr(TIERN[r]) })
    : r === 'eggs2'
      ? trf('Find {n} easter eggs', { n: 2 })
      : r === 'eggs3'
        ? trf('Find {n} easter eggs', { n: 3 })
        : r === 'eggsall'
          ? tr('Find all easter eggs')
          : r === 'h10'
            ? tr('Listen to 10 hours of music')
            : r === 'melo'
              ? tr('Earn the badge “Music lover”')
              : r === 'style'
                ? tr('Earn the badge “Stylist”')
                : r === 'snow'
                  ? tr('Find the easter egg in the snow, or come back in winter')
                  : r === 'night'
                    ? tr('Listen to an hour of music after midnight')
                    : r === 'friend'
                      ? tr('Only friends of the creator')
                      : tr('Only the creator');
}
(function () {
  if (document.getElementById('ornd')) return;
  const g = (id, st) =>
      `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${st.map((c, i) => `<stop offset="${(i / (st.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join('')}</linearGradient>`,
    r = (id, a, b, c) =>
      `<radialGradient id="${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
  const d = document.createElement('div');
  d.innerHTML = `<svg id="ornd" width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true"><defs>${g('oG', ['#fff6c4', '#ffd34f', '#b8790f', '#ffe08a', '#8a5600'])}${g('oS', ['#ffffff', '#d5deea', '#7d8ca3', '#eef3fa', '#56647a'])}${g('oB', ['#ffe1c0', '#d08a4a', '#7a3e12', '#e6a46a', '#4f260a'])}${g('oI', ['#ffffff', '#bfeaff', '#4fb3e8', '#dff6ff', '#2a7bb8'])}${g('oP', ['#fff0f6', '#ffb3d1', '#d9578f', '#ffd6e7', '#a3326a'])}${g('oF', ['#fff3b0', '#ffb84f', '#ff6a1f', '#d4200a'])}${g('oW', ['#3a0006', '#7a0a12', '#2a0004'])}${g('oV', ['#f4e9ff', '#b98aff', '#5b21b6', '#e0ccff', '#3b0a80'])}
 ${r('oRu', '#ffd0d0', '#e0112b', '#4a000c')}${r('oSa', '#d6e8ff', '#2563eb', '#0a1f5c')}${r('oEm', '#d0ffe4', '#10b981', '#03402a')}${r('oAm', '#f0d6ff', '#a21caf', '#3b0640')}${r('oTo', '#fff6c4', '#ff9f1c', '#7a3a00')}${r('oIc', '#ffffff', '#7dd3fc', '#0c4a6e')}</defs></svg>`;
  document.body.appendChild(d.firstChild);
})();
/* рисунки рамок по частям: камни, корона, крылья */
const OA = (a, R) => {
  const t = (a * Math.PI) / 180;
  return [+(50 + R * Math.sin(t)).toFixed(2), +(50 - R * Math.cos(t)).toFixed(2)];
};
const oGem = (x, y, c, s) =>
  `<circle cx="${x}" cy="${y}" r="${s}" fill="url(#o${c})" stroke="#2a1600" stroke-width=".8"/><circle cx="${x - s * 0.35}" cy="${y - s * 0.38}" r="${s * 0.32}" fill="#fff" opacity=".85"/>`;
const oRing = (m, w, extra) =>
  `<circle cx="50" cy="50" r="${53 + (w - 7) / 2}" fill="none" stroke="#1a0d00" stroke-width="${w + 2}" opacity=".55"/><circle cx="50" cy="50" r="${53 + (w - 7) / 2}" fill="none" stroke="url(#o${m})" stroke-width="${w}"/><circle cx="50" cy="50" r="50.6" fill="none" stroke="#fff" stroke-width=".7" opacity=".55"/>${extra || ''}`;
const oRivets = (n, R, m) => {
  let h = '';
  for (let i = 0; i < n; i++) {
    const [x, y] = OA((i * 360) / n + 180 / n, R);
    h += `<circle cx="${x}" cy="${y}" r="1.9" fill="url(#o${m})" stroke="#2a1600" stroke-width=".5"/>`;
  }
  return h;
};
const oCrown = (m, gem, y0) => {
  y0 = y0 || -1;
  return `<g transform="translate(0 ${y0})"><path d="M31 2 L28 -15 L39 -7 L50 -22 L61 -7 L72 -15 L69 2 Z" fill="url(#o${m})" stroke="#2a1600" stroke-width="1"/><rect x="30" y="0" width="40" height="6" rx="2" fill="url(#o${m})" stroke="#2a1600" stroke-width="1"/>${oGem(28, -15, gem, 2.4)}${oGem(50, -22, gem, 3)}${oGem(72, -15, gem, 2.4)}${oGem(50, 3, 'Ru', 2)}${oGem(40, 3, 'Sa', 1.5)}${oGem(60, 3, 'Sa', 1.5)}</g>`;
};
const oRibbon = (c, m) =>
  `<path d="M14 101 L28 97 L28 109 L14 112 L20 106 Z M86 101 L72 97 L72 109 L86 112 L80 106 Z" fill="${c}" stroke="#2a0000" stroke-width=".8"/><path d="M26 95 Q50 101 74 95 L74 108 Q50 114 26 108 Z" fill="${c}" stroke="url(#o${m})" stroke-width="1.6"/>`;
const oLaurel = (m, from, to, step) => {
  let h = '';
  const leaf = (x, y, rot) =>
    `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="2.6" transform="rotate(${rot.toFixed(1)} ${x} ${y})" fill="url(#o${m})" stroke="#1e2a10" stroke-width=".5"/>`;
  for (let a = from, i = 0; a <= to; a += step, i++) {
    const R = i % 2 ? 57 : 62,
      [x, y] = OA(a, R),
      rot = a + (i % 2 ? -25 : 25);
    h += leaf(x, y, rot) + leaf(100 - x, y, 180 - rot);
  }
  return h;
};
const oWing = (fill, stroke, cls, feather) => {
  const p = feather
    ? 'M3 44 C-6 30 -20 14 -30 -8 C-26 6 -27 14 -31 20 C-24 18 -22 24 -30 32 C-21 31 -18 38 -25 46 C-15 45 -12 52 -17 60 C-9 58 -3 60 3 62 Z'
    : 'M3 42 C-8 24 -20 10 -30 -6 C-25 8 -27 16 -32 22 C-24 21 -20 26 -26 36 C-18 34 -14 39 -19 49 C-11 46 -6 51 3 58 Z';
  return `<path class="${cls}" d="${p}" fill="${fill}" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round"/>`;
};
const oWings = (fill, stroke, feather, ribs) => {
  const w = `<g class="owing">${oWing(fill, stroke, '', feather)}${ribs ? `<path d="M3 46 L-28 -2 M3 48 L-30 22 M3 52 L-25 38 M3 56 L-18 50" stroke="${ribs}" stroke-width="1" fill="none" opacity=".8"/>` : ''}</g>`;
  return `<g>${w}</g><g transform="translate(100 0) scale(-1 1)">${w}</g>`;
};
const ORN = {
  o_bronze: [
    'Bronze crest',
    'common',
    '',
    () =>
      oRing('B', 7, oRivets(10, 53, 'S')) +
      `<path d="M40 100 L60 100 L60 108 Q50 116 40 108 Z" fill="url(#oB)" stroke="#2a1600" stroke-width="1"/>${oGem(50, 105, 'To', 2.6)}`
  ],
  o_silver: [
    'Silver laurel',
    'rare',
    'eggs2',
    () => oLaurel('S', 200, 330, 13) + oRing('S', 6) + oRibbon('#1e3a8a', 'S') + oGem(50, -3, 'Sa', 3.4)
  ],
  o_knight: [
    'Knight’s oath',
    'rare',
    'h10',
    () =>
      `<g stroke="#1b2230" stroke-width=".8"><g transform="rotate(45 50 50)"><rect x="47.5" y="-22" width="5" height="128" rx="2" fill="url(#oS)"/><rect x="40" y="96" width="20" height="4" rx="1.5" fill="url(#oG)"/><rect x="48" y="100" width="4" height="12" fill="#5a2a0a"/>${oGem(50, 114, 'Ru', 2.6)}</g><g transform="rotate(-45 50 50)"><rect x="47.5" y="-22" width="5" height="128" rx="2" fill="url(#oS)"/><rect x="40" y="96" width="20" height="4" rx="1.5" fill="url(#oG)"/><rect x="48" y="100" width="4" height="12" fill="#5a2a0a"/>${oGem(50, 114, 'Ru', 2.6)}</g></g>` +
      oRing('S', 7, oRivets(8, 53, 'G')) +
      `<path d="M40 -10 L60 -10 L60 0 Q50 9 40 0 Z" fill="url(#oSa)" stroke="url(#oG)" stroke-width="1.6"/><path d="M50 -8 L50 4 M44 -3 L56 -3" stroke="#fff6c4" stroke-width="1.4"/>`
  ],
  o_royal: [
    'Royal crown',
    'epic',
    'melo',
    () =>
      oRing('G', 8) +
      oGem(50, 103, 'Ru', 3.4) +
      oGem(-3, 50, 'Sa', 3) +
      oGem(103, 50, 'Sa', 3) +
      oGem(...OA(225, 53), 'Em', 2.2) +
      oGem(...OA(135, 53), 'Em', 2.2) +
      oRibbon('#8a0a1e', 'G') +
      oCrown('G', 'Ru')
  ],
  o_frost: [
    'Frost throne',
    'epic',
    'snow',
    () => {
      let h = '';
      for (let a = -80; a <= 80; a += 16) {
        const L = a % 32 === 0 ? 16 : 10,
          [x1, y1] = OA(a - 5, 55),
          [x2, y2] = OA(a + 5, 55),
          [xt, yt] = OA(a, 55 + L);
        h += `<path d="M${x1} ${y1} L${xt} ${yt} L${x2} ${y2} Z" fill="url(#oI)" stroke="#0c4a6e" stroke-width=".6" opacity=".95"/>`;
      }
      return (
        `<g class="obob">${h}</g>` +
        oRing('I', 7) +
        oGem(50, -6, 'Ic', 4) +
        `<g stroke="#e0f7ff" stroke-width="1.3" stroke-linecap="round"><path d="M50 98 v14 M44 101 l12 8 M56 101 l-12 8"/></g>` +
        oGem(50, 105, 'Ic', 2.2)
      );
    }
  ],
  o_sakura: [
    'Sakura empress',
    'epic',
    'style',
    () => {
      const fl = (x, y, s) => {
        let h = '';
        for (let i = 0; i < 5; i++)
          h += `<ellipse cx="${x}" cy="${y - s}" rx="${s * 0.62}" ry="${s}" transform="rotate(${i * 72} ${x} ${y})" fill="#ffc2da" stroke="#d9578f" stroke-width=".5"/>`;
        return h + `<circle cx="${x}" cy="${y}" r="${s * 0.45}" fill="#ffd84f"/>`;
      };
      return (
        oLaurel('P', 205, 320, 23) +
        oRing('P', 7) +
        fl(...OA(315, 58), 6.5) +
        fl(...OA(45, 58), 6.5) +
        fl(...OA(330, 64), 4) +
        fl(...OA(30, 64), 4) +
        fl(50, 104, 6) +
        `<g class="opet"><ellipse cx="10" cy="20" rx="2.6" ry="1.6" fill="#ffb3d1"/><ellipse cx="92" cy="8" rx="2.2" ry="1.4" fill="#ffb3d1"/><ellipse cx="104" cy="70" rx="2.6" ry="1.6" fill="#ffc8dd"/></g>`
      );
    }
  ],
  o_dragon: [
    'Dragon wings',
    'legendary',
    'prem',
    () =>
      oWings('url(#oW)', 'url(#oG)', false, '#ffb34f') +
      oRing('G', 8) +
      `<path d="M30 6 C22 -8 22 -18 28 -26 C30 -16 34 -8 40 -1 Z M70 6 C78 -8 78 -18 72 -26 C70 -16 66 -8 60 -1 Z" fill="url(#oG)" stroke="#2a1600" stroke-width="1"/>` +
      oGem(50, -5, 'To', 4.2) +
      oGem(50, 105, 'Ru', 3.6) +
      oGem(-3, 50, 'Ru', 2.4) +
      oGem(103, 50, 'Ru', 2.4)
  ],
  o_phoenix: [
    'Phoenix',
    'legendary',
    'eggsall',
    () =>
      oWings('url(#oF)', '#7a1500', true, '#fff3b0') +
      `<path d="M38 100 C40 114 46 122 50 128 C54 122 60 114 62 100 Z" fill="url(#oF)" stroke="#7a1500" stroke-width="1"/>` +
      oRing('F', 7) +
      oGem(50, -4, 'To', 3.8) +
      `<g class="oemb"><circle cx="20" cy="96" r="1.6" fill="#ffd34f"/><circle cx="80" cy="100" r="1.3" fill="#ff8a3d"/><circle cx="50" cy="118" r="1.8" fill="#ffb34f"/><circle cx="8" cy="70" r="1.2" fill="#ffd34f"/><circle cx="94" cy="76" r="1.5" fill="#ff8a3d"/></g>`
  ],
  o_emperor: [
    'Emperor',
    'mythic',
    'leg',
    () => {
      let rays = '';
      for (let i = 0; i < 16; i++) {
        const [x1, y1] = OA(i * 22.5 - 3, 52),
          [x2, y2] = OA(i * 22.5 + 3, 52),
          [xt, yt] = OA(i * 22.5, i % 2 ? 72 : 80);
        rays += `<path d="M${x1} ${y1} L${xt} ${yt} L${x2} ${y2} Z"/>`;
      }
      return (
        `<g class="ospin" fill="#ffd84f" opacity=".45">${rays}</g>` +
        oWings('url(#oV)', 'url(#oG)', true, '#fff6c4') +
        oRing('G', 9, `<circle cx="50" cy="50" r="58.5" fill="none" stroke="url(#oV)" stroke-width="2.2"/>`) +
        oGem(-4, 50, 'Am', 3.2) +
        oGem(104, 50, 'Am', 3.2) +
        oGem(...OA(225, 54), 'Sa', 2.4) +
        oGem(...OA(135, 54), 'Sa', 2.4) +
        oRibbon('#4b1190', 'G') +
        oGem(50, 103, 'Am', 3.4) +
        oCrown('G', 'Am', -3)
      );
    }
  ]
};
/* у платных и особых рамок тоже свои орнаменты */
const ORNX = {
  vip: ['rare', () => oLaurel('S', 200, 330, 13) + oRing('S', 6) + oGem(50, -3, 'Em', 3.4) + oRibbon('#065f46', 'S')],
  prem: [
    'epic',
    () => oRing('G', 8) + oGem(-3, 50, 'Am', 3) + oGem(103, 50, 'Am', 3) + oRibbon('#4b1190', 'G') + oCrown('G', 'Am')
  ],
  leg: ['legendary', () => ORN.o_dragon[3]().replace(/url\(#oW\)/g, 'url(#oV)')],
  founder: [
    'mythic',
    () =>
      ORN.o_emperor[3]()
        .replace(/'Am'|url\(#oAm\)/g, 'url(#oRu)')
        .replace(/#4b1190/g, '#8a0a1e')
  ]
};
const RARN = { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary', mythic: 'Mythic' };
for (const k in ORN) FRAMES[k] = [ORN[k][0], ORN[k][2] ? 'orn' : ''];
const ornCache = {};
function ornSvg(k) {
  if (ornCache[k]) return ornCache[k];
  const o = ORN[k] ? [ORN[k][1], ORN[k][3]] : ORNX[k];
  if (!o) return '';
  return (ornCache[k] = `<svg class="oorn r-${o[0]}" viewBox="-30 -30 160 160" aria-hidden="true">${o[1]()}</svg>`);
}
function ornRar(k) {
  return ORN[k] ? ORN[k][1] : ORNX[k] ? ORNX[k][0] : '';
}
unlocked = (f =>
  function (kind, k) {
    if (kind === 'frm' && ORN[k]) return custOk(ORN[k][2]);
    return f.apply(this, arguments);
  })(unlocked);
lockHint = (f =>
  function (kind, k) {
    if (kind === 'frm' && ORN[k]) return custHint(ORN[k][2]);
    return f.apply(this, arguments);
  })(lockHint);
tileFr = (f =>
  function (k) {
    const r = ornRar(k);
    if (!r) return f(k);
    const h = ORN[k] ? tileFr38(k) : f(k);
    return h
      .replace(/^<button class="rwd/, `<button class="rwd rar rar-${r}`)
      .replace(/<small>/, `<i class="rarc">${esc(tr(RARN[r]))}</i><small>`);
  })(tileFr);
/* место рамки в редакторе: чем реже, тем раньше. h — готовая кнопка рамки */
const RARORD = ['mythic', 'legendary', 'epic', 'rare', 'common'];
function frRank(h) {
  /* «Без рамки» и своя рамка — всегда первые */
  if (h.includes('data-frm=""')) return -2;
  if (h.includes('data-frm="px2own"')) return -1;
  const m = /rar-(\w+)/.exec(h);
  return m ? RARORD.indexOf(m[1]) : 9;
}
/* #точнее угадывается язык, сведения о треке по нажатию на название */
if (!IC.chart) IC.chart = '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>';
if (!IC.info) IC.info = '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>';
/* известные исполнители, чьи имена пишутся латиницей */
const LGART = {
  ja: [
    'yoasobi',
    'ado',
    'lisa',
    'aimer',
    'radwimps',
    'one ok rock',
    'kenshi yonezu',
    'yonezu kenshi',
    'eve',
    'king gnu',
    'official hige dandism',
    'official髭男dism',
    'mrs. green apple',
    'mrs green apple',
    'vaundy',
    'zutomayo',
    'zutto mayonaka de iinoni',
    'aimyon',
    'perfume',
    'babymetal',
    'x japan',
    'utada hikaru',
    'hikaru utada',
    'hatsune miku',
    'kana-boon',
    'fujii kaze',
    'creepy nuts',
    'tatsuro yamashita',
    'mariya takeuchi',
    'reol',
    'milet',
    'yorushika',
    'uru',
    'spyair',
    'asian kung-fu generation',
    "l'arc~en~ciel",
    'sawano hiroyuki',
    'hiroyuki sawano',
    'yuki kajiura',
    'kalafina',
    'claris',
    'scandal',
    'man with a mission',
    'hoshimachi suisei',
    'tuyu',
    'mafumafu',
    'ayase',
    'ikura',
    'lilas ikuta',
    'kanaria',
    'deco*27',
    'pinocchiop',
    'kairiki bear',
    'wowaka',
    'supercell',
    'ryo',
    'sumika',
    'back number',
    'mrs.green apple',
    'kana hanazawa',
    'hanazawa kana',
    'maaya sakamoto',
    'nana mizuki',
    'luna haruna',
    'minami',
    'eir aoi',
    'aoi eir',
    'asca',
    'reona',
    'yama',
    'natori',
    'imase',
    'tani yuuki',
    'yuuri',
    'kocchi no kento',
    'vocaloid',
    'gumi',
    'kagamine rin',
    'kagamine len',
    'megurine luka',
    'kaf',
    'rib',
    'ali project',
    'granrodeo',
    'oldcodex',
    'fripside',
    'ziyoou-vachi',
    'chanmina',
    'xg'
  ],
  ko: [
    'bts',
    'blackpink',
    'twice',
    'stray kids',
    'newjeans',
    'new jeans',
    'le sserafim',
    'aespa',
    'itzy',
    'seventeen',
    'exo',
    'red velvet',
    'ive',
    '(g)i-dle',
    'g)i-dle',
    'i-dle',
    'nmixx',
    'txt',
    'tomorrow x together',
    'enhypen',
    'ateez',
    'iu',
    'big bang',
    'bigbang',
    'psy',
    'mamamoo',
    'monsta x',
    'got7',
    'shinee',
    'nct',
    'nct 127',
    'nct dream',
    'kep1er',
    'babymonster',
    'illit',
    'kiss of life',
    'zerobaseone',
    'riize',
    'treasure',
    "girls' generation",
    'snsd',
    'apink',
    'oh my girl',
    'loona',
    'dreamcatcher',
    'everglow',
    'stayc',
    'fromis_9',
    'wonder girls',
    '2ne1',
    'sistar',
    'g-dragon',
    'taeyeon',
    'jennie',
    'lisa (blackpink)',
    'rosé',
    'jisoo',
    'jungkook',
    'jimin',
    'v (bts)',
    'suga',
    'agust d',
    'rm',
    'j-hope',
    'jin',
    'zico',
    'jay park',
    'epik high',
    'dean',
    'crush',
    'heize',
    'bol4',
    'akmu',
    'day6',
    'the boyz',
    'cravity',
    'p1harmony',
    'xdinary heroes'
  ],
  ru: [
    'zemfira',
    'земфира',
    'kino',
    'mumiy troll',
    't.a.t.u.',
    'tatu',
    'little big',
    'monetochka',
    'morgenshtern',
    'oxxxymiron',
    'miyagi',
    'andy panda',
    'scriptonite',
    'skriptonit',
    'feduk',
    'basta',
    'zivert',
    'alekseev',
    'polina gagarina',
    'dima bilan',
    'leningrad',
    'splean',
    'splin',
    'bi-2',
    'lumen',
    'nautilus pompilius',
    'aria',
    'kish',
    'korol i shut',
    'molchat doma',
    'shortparis',
    'ic3peak',
    'buerak',
    'grechka',
    'pharaoh',
    'face',
    'instasamka',
    'lsp',
    'mukka',
    'shaman',
    'mot',
    'egor kreed',
    'jony',
    'hammali',
    'navai',
    'macan',
    'dzharakhov',
    'klava koka',
    'mary gu',
    'mona',
    "ramil'"
  ],
  es: [
    'bad bunny',
    'j balvin',
    'rosalía',
    'rosalia',
    'karol g',
    'shakira',
    'daddy yankee',
    'ozuna',
    'anuel aa',
    'rauw alejandro',
    'feid',
    'peso pluma',
    'myke towers',
    'nicky jam',
    'maluma',
    'enrique iglesias',
    'manu chao',
    'quevedo',
    'bizarrap',
    'aitana',
    'c. tangana',
    'juanes',
    'mana',
    'maná',
    'soda stereo',
    'luis fonsi',
    'camilo',
    'sebastián yatra',
    'sebastian yatra',
    'tini',
    'emilia',
    'duki',
    'young miko'
  ],
  fr: [
    'stromae',
    'aya nakamura',
    'angèle',
    'angele',
    'indila',
    'zaz',
    'édith piaf',
    'edith piaf',
    'christine and the queens',
    'jul',
    'pnl',
    'ninho',
    'orelsan',
    'damso',
    'gims',
    'maître gims',
    'vianney',
    'louane',
    'mylène farmer',
    'mylene farmer',
    'dadju',
    'soprano',
    'nekfeu',
    'booba',
    'tayc',
    'kendji girac',
    'céline dion',
    'celine dion',
    'm. pokora'
  ],
  de: [
    'rammstein',
    'kraftwerk',
    'nena',
    'tokio hotel',
    'apache 207',
    'helene fischer',
    'herbert grönemeyer',
    'die toten hosen',
    'die ärzte',
    'capital bra',
    'cro',
    'sido',
    'bushido',
    'mark forster',
    'lea',
    'juju',
    'ufo361',
    'luciano',
    'kontra k',
    'scooter'
  ],
  pt: [
    'anitta',
    'ludmilla',
    'pabllo vittar',
    'marília mendonça',
    'marilia mendonca',
    'jorge & mateus',
    'henrique e juliano',
    'gusttavo lima',
    'tom jobim',
    'caetano veloso',
    'gilberto gil',
    'seu jorge',
    'mc kevinho',
    'alok',
    'ana castela',
    'matuê',
    'luan santana',
    'xamã'
  ],
  it: [
    'måneskin',
    'maneskin',
    'laura pausini',
    'eros ramazzotti',
    'andrea bocelli',
    'mahmood',
    'blanco',
    'sfera ebbasta',
    'annalisa',
    'elodie',
    'tiziano ferro',
    'gianni morandi',
    'adriano celentano',
    'zucchero',
    'vasco rossi',
    'ultimo',
    'marco mengoni',
    'jovanotti',
    'lazza',
    'geolier',
    'ghali'
  ],
  tr: [
    'tarkan',
    'sezen aksu',
    'mabel matiz',
    'ezhel',
    'semicenk',
    'mustafa sandal',
    'hadise',
    'uzi',
    'motive',
    'sertab erener',
    'manga',
    'duman',
    'ayla çelik',
    'edis',
    'zeynep bastık',
    'reynmen'
  ],
  hy: [
    'sirusho',
    'iveta mukuchyan',
    'arthur meschian',
    'tata simonyan',
    'aram mp3',
    'rosa linn',
    'brunette',
    'sevak',
    'harout pamboukjian',
    'erik karapetyan',
    'sofi mkheyan',
    'mihran tsarukyan',
    'spitakci hayko',
    'arame'
  ]
};
const LGMAP = new Map();
for (const l in LGART) for (const n of LGART[l]) LGMAP.set(n, l);
const KSUR = new Set([
  'kim',
  'lee',
  'park',
  'choi',
  'jung',
  'jeong',
  'kang',
  'cho',
  'yoon',
  'jang',
  'lim',
  'han',
  'shin',
  'seo',
  'kwon',
  'hwang',
  'ahn',
  'song',
  'yoo',
  'hong',
  'jeon',
  'moon',
  'yang',
  'son',
  'bae',
  'baek',
  'heo',
  'nam',
  'noh',
  'kwak',
  'byun',
  'min',
  'ryu',
  'woo',
  'ji',
  'gong',
  'ha',
  'jin',
  'oh',
  'ko',
  'go',
  'do'
]);
const NOTJA = new Set([
  'maria',
  'mario',
  'anna',
  'sara',
  'rosa',
  'nina',
  'dana',
  'tina',
  'gina',
  'lara',
  'luna',
  'nora',
  'mia',
  'ana',
  'diana',
  'juana',
  'juan',
  'ramona',
  'romano',
  'simone',
  'monica',
  'tamara',
  'tomas',
  'dino',
  'gino',
  'rita',
  'ida',
  'paolo',
  'pablo',
  'diego',
  'sofia',
  'elena',
  'marina',
  'pamela',
  'sabrina',
  'camila',
  'carina',
  'carmen',
  'bonita',
  'amore',
  'romeo',
  'toni',
  'tony',
  'marco',
  'franco',
  'bianca',
  'fabio',
  'dante',
  'enzo',
  'emilia',
  'aurora',
  'gloria',
  'selena',
  'santana',
  'mariah',
  'kesha',
  'ke',
  'dara',
  'zara',
  'daria',
  'dima',
  'nikita',
  'misha',
  'sasha',
  'masha',
  'dasha',
  'tanya',
  'vera',
  'yana',
  'alina',
  'polina',
  'kira',
  'mira',
  'tima',
  'timati',
  'oleg',
  'ivan',
  'zemfira',
  'nadia',
  'luca',
  'matteo',
  'lorenzo',
  'andrea',
  'giorgia',
  'paola',
  'fiorella',
  'mariana',
  'adriana',
  'liliana',
  'susana',
  'manu',
  'kali',
  'bobo',
  'dodo',
  'papa',
  'mama',
  'yaya',
  'obama',
  'kamala',
  'hamada',
  'banana',
  'panama',
  'tokio',
  'toto',
  'bono',
  'meme'
]);
const romajiW = w =>
  !NOTJA.has(w) &&
  w.length >= 3 &&
  /^(?:(?:kk|ss|tt|pp|cch|tch)?(?:sh|ch|ts|ky|gy|ny|hy|by|py|my|ry|j|[kgszjtdnhfbpmrwy])?[aiueo]{1,2}n?)+$/.test(w) &&
  !/(?:wu|yi|ye|wi|we|ti|tu|si|zi|hu)(?![a-z])/.test(w) &&
  !/[aeiou]{3}/.test(w);
const koreanW = w =>
  /^(?:[a-z]*(?:eo|eu|ae|yeo|yu|hy|oo|ung|eon|eun|hyun|jin|min|soo|woo|hoon|seok|jae|hee|bin|won|joon|jun|sung|young|yeon|ah|hyo|ji)[a-z]*)$/.test(
    w
  );
/* язык песни по имени исполнителя */
function artLang(s) {
  const a = String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();
  if (!a) return '';
  const parts = a
    .split(/\s*(?:,|&|\bfeat\.?|\bft\.?|\bx\b|\/|;|\bи\b|\band\b)\s*/)
    .map(x => x.trim())
    .filter(Boolean);
  for (const p of [a, ...parts]) {
    const l = LGMAP.get(p) || LGMAP.get(p.replace(/\s*\(.*?\)\s*/g, ''));
    if (l) return l;
  }
  for (const p of parts) {
    const w = p
      .replace(/[^a-z\s-]/g, ' ')
      .split(/[\s]+/)
      .filter(Boolean);
    if (!w.length || w.length > 3) continue;
    const ww = w.flatMap(x => x.split('-'));
    if (w.some(x => x.includes('-')) && ww.length >= 3 && ww.every(x => x.length <= 6) && w.some(x => KSUR.has(x))) return 'ko';
    if (
      w.length >= 2 &&
      (KSUR.has(w[0]) || KSUR.has(w[w.length - 1])) &&
      w.filter(x => !KSUR.has(x)).every(x => koreanW(x.replace(/-/g, '')))
    )
      return 'ko';
    if (w.length >= 2 && ww.every(romajiW) && ww.some(x => x.length >= 5)) return 'ja';
  }
  return '';
}
trackLang = (f =>
  function (t) {
    if (!t) return '';
    if (t.lang) return t.lang;
    const s = [t.name, t.artist, t.album].filter(Boolean).join(' ');
    if (/[ōūŌŪ]/.test(s)) return 'ja';
    const byScript = f(t);
    if (byScript && byScript !== 'en') return byScript;
    return artLang(t.artist) || byScript;
  })(trackLang);
/* плеер больше не показывает язык: он в сведениях о треке */
const TILANGS = [
  'ja',
  'ko',
  'zh',
  'en',
  'ru',
  'uk',
  'es',
  'pt',
  'fr',
  'de',
  'it',
  'pl',
  'tr',
  'ar',
  'hy',
  'ka',
  'hi',
  'th',
  'el',
  'vi',
  'id'
];
/* собрать эти сведения */
async function tiDetails(t) {
  const o = {};
  if (!t || t.stream || t.radio) return o;
  let b = null;
  try {
    b = await getBlob(t.id);
  } catch (e) {}
  if (!b) return o;
  o.size = b.size;
  o.mime = b.type || '';
  try {
    const u = new Uint8Array(await b.slice(0, Math.min(b.size, 262144)).arrayBuffer()),
      s4 = i => String.fromCharCode(u[i], u[i + 1], u[i + 2], u[i + 3]);
    if (s4(0) === 'fLaC') {
      const i = 18;
      o.sr = (u[i] << 12) | (u[i + 1] << 4) | (u[i + 2] >> 4);
      o.ch = ((u[i + 2] >> 1) & 7) + 1;
      o.bits = (((u[i + 2] & 1) << 4) | (u[i + 3] >> 4)) + 1;
      o.kind = 'FLAC';
    } else if (s4(0) === 'RIFF' && s4(8) === 'WAVE') {
      let p = 12;
      while (p + 8 < u.length) {
        const id = s4(p),
          n = u[p + 4] | (u[p + 5] << 8) | (u[p + 6] << 16) | (u[p + 7] << 24);
        if (id === 'fmt ') {
          o.ch = u[p + 10] | (u[p + 11] << 8);
          o.sr = (u[p + 12] | (u[p + 13] << 8) | (u[p + 14] << 16) | (u[p + 15] << 24)) >>> 0;
          o.bits = u[p + 22] | (u[p + 23] << 8);
          break;
        }
        p += 8 + n + (n & 1);
      }
      o.kind = 'WAV';
    } else if (s4(0) === 'OggS') {
      const txt = String.fromCharCode(...u.slice(0, 80));
      const i = txt.indexOf('OpusHead');
      if (i >= 0) {
        o.ch = u[i + 9];
        o.sr = 48000;
        o.kind = 'Opus';
      } else {
        const j = txt.indexOf('vorbis');
        if (j >= 0) {
          o.ch = u[j + 10];
          o.sr = (u[j + 11] | (u[j + 12] << 8) | (u[j + 13] << 16) | (u[j + 14] << 24)) >>> 0;
          o.kind = 'Vorbis';
        }
      }
    } else if (s4(4) === 'ftyp') {
      o.kind = /^M4A|^mp42|^isom|^M4V|^dash/.test(s4(8)) ? 'AAC (MP4)' : s4(8);
    } else {
      let p = 0;
      if (s4(0).slice(0, 3) === 'ID3')
        p = 10 + (((u[6] & 127) << 21) | ((u[7] & 127) << 14) | ((u[8] & 127) << 7) | (u[9] & 127));
      for (let i = p; i < u.length - 4; i++) {
        if (u[i] === 255 && (u[i + 1] & 0xe0) === 0xe0) {
          const v = (u[i + 1] >> 3) & 3,
            l = (u[i + 1] >> 1) & 3,
            si = (u[i + 2] >> 2) & 3;
          if (v === 1 || l === 0 || si === 3 || u[i + 2] >> 4 === 15 || u[i + 2] >> 4 === 0) continue;
          o.sr = [[11025, 12000, 8000], null, [22050, 24000, 16000], [44100, 48000, 32000]][v][si];
          o.ch = u[i + 3] >> 6 === 3 ? 1 : 2;
          o.kind = 'MP3' + (l === 1 ? '' : ' (layer ' + (4 - l) + ')');
          const fr = String.fromCharCode(...u.slice(i, i + 200));
          o.vbr = /Xing|VBRI/.test(fr);
          break;
        }
      }
    }
  } catch (e) {}
  return o;
}
function tiRow(l, v) {
  return v === '' || v == null ? '' : `<div class="tir"><span>${esc(tr(l))}</span><b>${v}</b></div>`;
}
function tiSrc(t) {
  return t.radio
    ? tr('Radio')
    : t.tg
      ? tr('Listening together')
      : t.auid
        ? 'Audius'
        : t.srcu && /archive\.org/.test(t.srcu)
          ? 'Internet Archive'
          : t.srcu || t.stream
            ? tr('Online track')
            : tr('Your file');
}
/* сведения о треке */
async function tiOpen(t) {
  if (!t) return;
  if (!$('tid')) vxDlg('tid', 'Track info', '', false);
  const B = $('tidb');
  const cov = t.cover
    ? `<img src="${esc(t.cover)}" width="84" height="84" alt="">`
    : t.logo
      ? `<img src="${esc(t.logo)}" width="84" height="84" alt="">`
      : cube(t.name || '·', 84, t.cubeC);
  const draw = d => {
    const ext = String(t.fn || '')
        .split('.')
        .pop()
        .toUpperCase(),
      vid = /^video\//.test(d.mime || '') || /^(MP4|WEBM|MKV|MOV)$/.test(ext),
      dur = t.dur || (queue[idx] === t && isFinite(a.duration) ? a.duration : 0),
      kbps = d.size && dur ? Math.round((d.size * 8) / dur / 1000) : 0,
      h = lh[t.id] || {},
      auto = (() => {
        const x = t.lang;
        t.lang = '';
        const r = trackLang(t);
        t.lang = x;
        return r;
      })(),
      cur = t.lang || auto,
      own = !t.radio && !t.tg && tracks.includes(t);
    B.innerHTML = `<div class="tihd"><span class="ticv">${cov}</span><div><b>${esc(t.name || '')}</b><span>${esc(t.artist || tr('Unknown artist'))}</span>${t.album ? `<small>${esc(t.album)}</small>` : ''}</div></div>
  <div class="tisec"><h4>${ico('globe')} ${esc(tr('Language'))}</h4>${own ? `<select id="tilang" aria-label="${esc(tr('Language'))}"><option value="">${esc(tr('Automatically'))}${auto ? ' · ' + esc(langName(auto)) : ''}</option>${TILANGS.map(k => `<option value="${k}"${t.lang === k ? ' selected' : ''}>${esc(langName(k))}</option>`).join('')}</select><p class="hint">${esc(tr(t.lang ? 'You chose the language yourself.' : 'Guessed from the title and the artist. Wrong? Pick the right one.'))}</p>` : `<p>${cur ? esc(langName(cur)) : '—'}</p>`}</div>
  <div class="tisec"><h4>${ico('note')} ${esc(tr('File'))}</h4>${tiRow('Source', esc(tiSrc(t)))}${tiRow('Type', esc(tr(vid ? 'Video, only the sound plays' : 'Audio')))}${tiRow('Format', esc(d.kind || (ext && ext.length < 6 ? ext : '') || (d.mime || '').split('/')[1] || ''))}${tiRow('MIME type', d.mime ? esc(d.mime) : '')}${tiRow('File size', d.size ? esc(mb(d.size)) : '')}${tiRow('Duration', dur ? fmt(dur) : '')}${tiRow('Bitrate', kbps ? esc(kbps + ' ' + tr('kbps') + (d.vbr ? ' (VBR)' : '')) : '')}${tiRow('Sample rate', d.sr ? esc((d.sr / 1000).toFixed(d.sr % 1000 ? 1 : 0) + ' ' + tr('kHz')) : '')}${tiRow('Channels', d.ch ? esc(d.ch === 1 ? tr('Mono') : d.ch === 2 ? tr('Stereo') : String(d.ch)) : '')}${tiRow('Bit depth', d.bits ? esc(d.bits + ' ' + tr('bit')) : '')}${tiRow('File name', t.fn ? esc(t.fn) : '')}</div>
  <div class="tisec"><h4>${ico('chart')} ${esc(tr('Statistics'))}</h4>${tiRow('Added', t.added ? esc(new Date(t.added).toLocaleString(cfg.lang || undefined, { dateStyle: 'medium', timeStyle: 'short' })) : '')}${tiRow('Plays', String(+h.n || 0))}${tiRow('Last played', h.l ? esc(new Date(h.l).toLocaleString(cfg.lang || undefined, { dateStyle: 'medium', timeStyle: 'short' })) : '')}${tiRow('In favorites', esc(tr(favs.has(t.id) ? 'Yes' : 'No')))}${tiRow('Lyrics', esc(tr(t.lyrics ? 'Yes' : 'No')))}</div>
  ${own ? `<div class="tibt"><button class="tgbig" id="tied">${ico('edit')} ${esc(tr('Edit'))}</button></div>` : ''}`;
    const sel = $('tilang');
    if (sel)
      sel.onchange = async () => {
        t.lang = sel.value;
        try {
          hc && hc.delete && hc.delete(t);
        } catch (e) {}
        try {
          await saveMeta(t);
        } catch (e) {}
        toast(tr('Language saved'));
        draw(d);
      };
    const ed = $('tied');
    if (ed)
      ed.onclick = () => {
        vxHide('tid');
        openEditor(t.id);
      };
  };
  draw({});
  showAnim($('tid'));
  const d = await tiDetails(t);
  if (!$('tid').hidden) draw(d);
}
/* нажатие на название в плеере → сведения; есть и в меню ⋯ трека */
document.addEventListener(
  'click',
  e => {
    const n = e.target.closest && e.target.closest('#nt');
    if (!n) return;
    const t = queue[idx];
    if (!t) return;
    e.preventDefault();
    e.stopPropagation();
    tiOpen(t);
  },
  true
);
/* #поддержать Voxelify (Boosty, DonationAlerts) */
const DONL = [
  ['boosty', 'Boosty', 'https://boosty.to/wisperplay2010', 'Subscribe or send any amount'],
  ['da', 'DonationAlerts', 'https://www.donationalerts.com/r/wisper_228', 'A one-time donation with a message']
];
const dnLogo = {
  boosty:
    '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M5.3 14.2 9.6 2h5.5l-1.6 4.6h3.8c3.3 0 5 2.6 4 5.7-1.2 3.6-4.7 6.7-9.2 6.7-4.8 0-7.9-1.8-6.8-4.8Zm6.4 2c1.9 0 3.6-1.6 4.1-3.3.4-1.4-.4-2.4-1.8-2.4h-2.1l-1.5 4.2c-.2.7.3 1.5 1.3 1.5Z"/></svg>',
  da: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.6-9.3-9.4C1.4 8 3.6 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.7 1.2-1.6 2.8-2.7 4.8-2.7 3.6 0 5.8 3.5 4.5 7.1C19.5 16.4 12 21 12 21Z"/></svg>'
};
const dnHtml = small =>
  `<div class="dnbx${small ? ' sm' : ''}"><div class="dnhd">${ico('heart')}<div><b>${esc(tr('Support Voxelify'))}</b><small>${esc(tr('Voxelify has no ads. Your support pays for the servers and new features.'))}</small></div></div><div class="dnbt">${DONL.map(([k, n, u, d]) => `<a class="dnb dn-${k}" href="${u}" target="_blank" rel="noopener noreferrer">${dnLogo[k]}<span><b>${n}</b><small>${esc(tr(d))}</small></span>${ico('ext')}</a>`).join('')}</div></div>`;
if (!IC.ext) IC.ext = '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>';
vxDlg('dnd', 'Support Voxelify', '', false);
function dnOpen() {
  $('dndb').innerHTML =
    dnHtml() +
    `<p class="hint dnft">${esc(tr('Want VIP, Premium or Legend? They are in the shop.'))} <button class="lnk" id="dnshop">${esc(tr('Open the shop'))}</button></p>`;
  $('dnshop').onclick = () => {
    vxHide('dnd');
    shopOpen();
  };
  showAnim($('dnd'));
}
{
  const h = $('hubsh');
  if (h && !$('hubdn')) {
    h.insertAdjacentHTML(
      'beforebegin',
      `<button id="hubdn">${ico('heart')}${esc(tr('Support Voxelify'))}<small>Boosty · DonationAlerts</small></button>`
    );
    $('hubdn').onclick = () => {
      hideAnim($('prof'));
      dnOpen();
    };
  }
}
shopDraw = (f =>
  function () {
    const r = f.apply(this, arguments);
    const B = $('shdb');
    if (B && !B.querySelector('.dnbx')) B.insertAdjacentHTML('afterbegin', dnHtml(true));
    return r;
  })(shopDraw);
