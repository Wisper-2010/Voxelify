/* ─── Выбор фона, блокировка и жалобы, черновики ─── */
/* плитка фона: сама картинка-кнопка и крестик поверх неё */
const vwTile = (v, name, cls) =>
  `<div class="vwt ${cls}"><button data-v="${esc(v)}"><span>${esc(name)}</span></button><button class="vwx" data-x="${esc(v)}" aria-label="${esc(tr('Remove') + ': ' + name)}">${ico('x')}</button></div>`;
/* какие встроенные фоны человек убрал: cfg.vbgoff = 'a-city,a-lava' */
const vwOff = () => (cfg.vbgoff ? cfg.vbgoff.split(',') : []);
/* что поставить вместо удалённого фона: в обычном Voxelify город, а если убран и он или стоит тема — первый оставшийся */
function vwFree() {
  const off = vwOff(),
    th = thNow(),
    L = [...document.querySelectorAll('#vwseg .vwt.sc button[data-v]')]
      .map(b => b.dataset.v)
      .filter(v => !off.includes(v) && thScn(th).includes(v.slice(2)));
  return !th && L.includes('a-city') ? 'a-city' : L[0] || '';
}
/* поставить фон. Нарисованный остаётся в той теме, что открыта; свой помнит собственную тему */
function vwSet(v) {
  const th = thNow();
  if (/^a-/.test(v) && thOf(v) !== th) cfg.vbgth = { ...cfg.vbgth, [v]: th };
  cfg.vbg = v;
  cfg.sakown = '';
}
/* выбрать тему. Свой фон остаётся и получает её; вместо нарисованного встаёт фон этой темы — тот, что стоял в ней в прошлый раз, или главный (первый в её списке sc) */
function vwTheme(th) {
  const old = thNow();
  if (th === old && cfg.vbg) {
    /* та же тема ещё раз: вернуть её цвет */
    cfg.sakown = '';
    return;
  }
  cfg.vbgwas = { ...cfg.vbgwas, [old]: cfg.vbg };
  if (/^own/.test(cfg.vbg || '')) {
    cfg.vbgth = { ...cfg.vbgth, [cfg.vbg]: th };
    cfg.sakown = '';
    return;
  }
  const was = cfg.vbgwas[th],
    off = vwOff(),
    L = [...document.querySelectorAll('#vwseg .vwt.sc button[data-v]')].map(b => b.dataset.v).filter(v => thScn(th).includes(v.slice(2)) && !off.includes(v)),
    own = /^own/.test(was || '') && (OWNL || []).some(x => x.id === was) && thOf(was) === th,
    v = own || L.includes(was) || (!th && was === '') ? was : !th && L.includes('a-city') ? 'a-city' : 'a-' + (thScn(th).find(k => L.includes('a-' + k)) || thScn(th)[0]);
  if (/^a-/.test(v)) cfg.vbgth = { ...cfg.vbgth, [v]: th };
  cfg.vbg = v;
  cfg.sakown = '';
}
/* порядок плиток: cfg.vbgord — список, который человек составил перетаскиванием. Новый свой фон встаёт в начало, новый нарисованный — в конец */
let vwDrag = null;
function vwSort() {
  const s = $('vwseg'),
    ord = cfg.vbgord || [];
  if (!s || vwDrag) return;
  const L = [...s.querySelectorAll('.vwt')],
    base = [...L].sort((a, b) => (a.classList.contains('own') ? 0 : 1) - (b.classList.contains('own') ? 0 : 1) || (+a.dataset.n || 0) - (+b.dataset.n || 0)),
    at = d => {
      const i = ord.indexOf(d.firstElementChild.dataset.v);
      return i >= 0 ? i : d.classList.contains('own') ? -1 : 999;
    },
    want = base.map((d, i) => [d, at(d), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]);
  if (want.some(([d], i) => d !== L[i])) s.append(...want.map(x => x[0]));
}
/* какие плитки видны: у темы — её фоны и свои фоны с этой темой, в обычном Voxelify — его фоны и все свои. Стоящий сейчас фон виден всегда */
function vwShow() {
  const th = thNow(),
    off = vwOff(),
    mine = v => (/^own/.test(v) ? !th || thOf(v) === th : thScn(th).includes(v.slice(2)) && !off.includes(v));
  document.querySelectorAll('#vwseg .vwt').forEach(d => {
    const v = d.firstElementChild.dataset.v;
    d.hidden = v !== cfg.vbg && !mine(v);
  });
  const no = document.querySelector('#vwseg > button[data-v=""]');
  if (no) no.hidden = !!th;
}
/* перетаскивание: мышью сразу, пальцем — подержать. Соседние плитки расступаются, порядок сохраняется */
{
  const s = $('vwseg');
  let p = null, // нажатая плитка: {d, id, x, y, on, t}
    ate = 0; // после перетаскивания нажатие не считается выбором
  const place = () => {
    const d = p.d;
    d.style.transform = '';
    const r = d.getBoundingClientRect();
    d.style.transform = `translate(${p.cx - p.dx - r.left}px,${p.cy - p.dy - r.top}px) scale(1.06)`;
  };
  const start = () => {
    const r = p.d.getBoundingClientRect();
    p.on = true;
    p.dx = p.x - r.left;
    p.dy = p.y - r.top;
    vwDrag = p.d;
    p.d.classList.add('mv');
    s.classList.add('mving');
    if (p.touch && navigator.vibrate) navigator.vibrate(12);
    /* у края окна список прокручивается сам */
    let sc = s.parentElement;
    while (sc && !(sc.scrollHeight > sc.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
    p.iv = setInterval(() => {
      if (!p || !sc) return;
      const q = sc.getBoundingClientRect(),
        k = p.cy < q.top + 46 ? -9 : p.cy > q.bottom - 46 ? 9 : 0;
      if (k) {
        sc.scrollTop += k;
        move();
      }
    }, 16);
    place();
  };
  const move = () => {
    const o = document.elementFromPoint(p.cx, p.cy),
      to = o && o.closest('#vwseg .vwt');
    if (to && to !== p.d) {
      const L = [...s.querySelectorAll('.vwt')];
      to[L.indexOf(p.d) < L.indexOf(to) ? 'after' : 'before'](p.d);
    }
    place();
  };
  const end = ok => {
    if (!p) return;
    const q = p;
    clearTimeout(q.t);
    clearInterval(q.iv);
    p = null;
    if (!q.on) return;
    ate = Date.now();
    vwDrag = null;
    q.d.style.transform = '';
    q.d.classList.remove('mv');
    s.classList.remove('mving');
    if (!ok) {
      vwSort();
      return;
    }
    cfg.vbgord = [...s.querySelectorAll('.vwt')].map(d => d.firstElementChild.dataset.v);
    persist();
    hPush();
  };
  s.addEventListener('pointerdown', e => {
    const d = e.target.closest('.vwt');
    if (!d || e.button || e.target.closest('.vwx') || p) return;
    p = { d, id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, touch: e.pointerType === 'touch' };
    if (p.touch) p.t = setTimeout(() => p && !p.on && start(), 380);
  });
  addEventListener('pointermove', e => {
    if (!p || e.pointerId !== p.id) return;
    p.cx = e.clientX;
    p.cy = e.clientY;
    if (!p.on) {
      if (Math.hypot(p.cx - p.x, p.cy - p.y) < 7) return;
      /* палец поехал раньше времени — это прокрутка */
      if (p.touch) return end();
      start();
    }
    move();
  });
  addEventListener('pointerup', e => p && e.pointerId === p.id && end(true));
  addEventListener('pointercancel', e => p && e.pointerId === p.id && end());
  s.addEventListener('touchmove', e => p && p.on && e.preventDefault(), { passive: false });
  s.addEventListener('contextmenu', e => p && p.touch && e.preventDefault());
  s.addEventListener('dragstart', e => e.preventDefault());
  addEventListener(
    'keydown',
    e => {
      if (e.key !== 'Escape' || !p || !p.on) return;
      e.stopPropagation();
      end();
    },
    true
  );
  s.addEventListener(
    'click',
    e => {
      if (Date.now() - ate > 250) return;
      e.stopPropagation();
      e.preventDefault();
    },
    true
  );
}
/* #выбор фона показывает нарисованные сцены; старые картинки ушли. У кого была картинка, один раз получает ближайшую сцену */
{
  const SCL = [
    ['a-synth', 'Synthwave'],
    ['a-city', 'Neon city'],
    ['a-space', 'Space'],
    ['a-aurora', 'Northern lights'],
    ['a-ocean', 'Deep ocean'],
    ['a-forest', 'Magic forest'],
    ['a-sakura', 'Sakura garden'],
    ['a-fuji', 'Mount Fuji'],
    ['a-lava', 'Lava lamp'],
    ['a-matrix', 'Matrix'],
    ['a-tunnel', 'Neon tunnel'],
    ['a-rain', 'Rain on the window'],
    ['a-fireworks', 'Fireworks'],
    ['a-waves', 'Neon waves'],
    ['a-blackhole', 'Black hole'],
    ['a-plexus', 'Constellations'],
    ['a-dunes', 'Desert night'],
    ['a-clouds', 'Above the clouds'],
    ['a-sakuranight', 'Sakura at night'],
    ['a-sakuralake', 'Pink lake'],
    ['a-snowvillage', 'Snowy village'],
    ['a-winterwood', 'Winter forest'],
    ['a-xmastree', 'Christmas tree'],
    ['a-pumpkins', 'Pumpkin hill'],
    ['a-graveyard', 'Old graveyard'],
    ['a-sunsetsea', 'Sunset by the sea'],
    ['a-lagoon', 'Moonlit lagoon'],
    ['a-mistwood', 'Misty forest'],
    ['a-sakurabridge', 'Bridge in the garden'],
    ['a-snowcabin', 'Cabin by the lake'],
    ['a-nycity', 'New Year city'],
    ['a-witchmoon', 'Witch’s swamp'],
    ['a-savanna', 'Savanna'],
    ['a-reef', 'Coral reef'],
    ['a-ringworld', 'Ringed planet'],
    ['a-bamboo', 'Bamboo grove'],
    ['a-autumnwood', 'Golden autumn'],
    ['a-equalizer', 'Neon equalizer'],
    ['a-crystals', 'Crystal cave']
  ];
  const MAP = {
    city: 'a-city',
    cyber: 'a-city',
    matrix: 'a-matrix',
    synth: 'a-synth',
    arcade: 'a-synth',
    space: 'a-space',
    snow: 'a-aurora',
    sakura: 'a-sakura',
    ocean: 'a-ocean',
    forest: 'a-forest',
    isles: 'a-lava',
    room: 'a-lava'
  };
  const mig = () => {
    if (MAP[cfg.vbg]) {
      cfg.vbg = MAP[cfg.vbg];
      try {
        persist();
      } catch (e) {}
    }
  };
  mig();
  const s = $('vwseg');
  if (s) {
    s.querySelectorAll('button[data-v]').forEach(b => {
      if (b.dataset.v) b.hidden = true;
    });
    s.insertAdjacentHTML('beforeend', SCL.map(([k, n]) => vwTile(k, tr(n), 'sc')).join(''));
    s.querySelectorAll('.vwt.sc').forEach((d, i) => (d.dataset.n = i + 1));
    $('stats')
      .closest('.fld')
      .insertAdjacentHTML('beforebegin', `<div class="fld" id="vwbackf" hidden><span>${esc(tr('Background'))}</span><div class="rb"><button class="tg" id="vwback"></button></div></div>`);
    /* крестик убирает встроенный фон из выбора, кнопка в «Система → Данные и память» возвращает все убранные */
    s.addEventListener('click', e => {
      const x = e.target.closest('.vwt.sc .vwx');
      if (!x) return;
      cfg.vbgoff = [...vwOff(), x.dataset.x].join();
      if (cfg.vbg === x.dataset.x) vwSet(vwFree());
      persist();
      applyLook();
    });
    $('vwback').onclick = () => {
      cfg.vbgoff = '';
      persist();
      applyLook();
    };
    /* миниатюры рисуются по одной, с передышкой, чтобы настройки открывались плавно. Плитки другой темы ждут, пока её откроют */
    let busy = false;
    const thumbs = () => {
      if (busy) return;
      const b = [...s.querySelectorAll('.vwt.sc:not([hidden]) button[data-v]')].find(x => !x.style.backgroundImage);
      if (!b || !s.offsetWidth) return;
      busy = true;
      setTimeout(() => {
        busy = false;
        if (vwDrag) return setTimeout(thumbs, 400);
        if (!b.style.backgroundImage) b.style.backgroundImage = `url(${scThumb(b.dataset.v.slice(2), 300, 200)})`;
        thumbs();
      }, 90);
    };
    window.vwThumbs = thumbs;
    if (window.IntersectionObserver) new IntersectionObserver(e => e.some(x => x.isIntersecting) && setTimeout(thumbs, 260)).observe(s);
    else setInterval(thumbs, 1500);
  }
  window.vwApply = (f =>
    function () {
      mig();
      const r = f.apply(this, arguments),
        off = vwOff().filter(v => VXSC[v.slice(2)]);
      vwShow();
      vwSort();
      if (window.vwThumbs) vwThumbs();
      if ($('vwback')) {
        $('vwbackf').hidden = !off.length;
        $('vwback').textContent = trf('Bring back removed backgrounds: {n}', { n: off.length });
      }
      scSet();
      return r;
    })(window.vwApply);
  vwApply();
}
/* #блокировка и жалобы на людей. Блокировка убирает дружбу и не даёт новых заявок, поэтому сообщения и звонки тоже прекращаются; сообщения такого человека на серверах сворачиваются в строку, которую можно открыть. Список лежит в облаке (читает только владелец) и на устройстве */
const BLK = { l: {}, uid: '', ld: false, sh: new Set() };
const isBlk = u => !!(u && BLK.l[u]);
const blkKey = () => 'vx-blk-' + (BLK.uid || '');
function blkSave() {
  try {
    localStorage.setItem(blkKey(), JSON.stringify(BLK.l));
  } catch (e) {}
}
async function blkLoad() {
  const u = myUid();
  if (!u) {
    BLK.uid = '';
    BLK.l = {};
    return;
  }
  if (BLK.uid !== u) {
    BLK.uid = u;
    BLK.ld = false;
    try {
      BLK.l = JSON.parse(localStorage.getItem(blkKey()) || '{}') || {};
    } catch (e) {
      BLK.l = {};
    }
  }
  if (BLK.ld || !window.FB || !FB.db) return;
  BLK.ld = true;
  try {
    const q = await FB.db.collection('blocks').where('u', '==', u).get(),
      L = {};
    q.docs.forEach(d => {
      const x = d.data();
      if (x.to) L[x.to] = x.at || 1;
    });
    for (const k in BLK.l)
      if (!L[k])
        try {
          await FB.db
            .collection('blocks')
            .doc(u + '_' + k)
            .set({ u, to: k, at: BLK.l[k] });
        } catch (e) {
          L[k] = BLK.l[k];
        }
    BLK.l = { ...L, ...BLK.l };
    blkSave();
    blkRefresh();
  } catch (e) {
    BLK.ld = false;
  }
}
setInterval(() => {
  if (myUid() !== BLK.uid || !BLK.ld) blkLoad();
}, 4000);
function blkRefresh() {
  try {
    if (typeof SV !== 'undefined' && SV.sid && $('svl')) svDraw();
  } catch (e) {}
  try {
    if (!$('pub').hidden) frBtns();
  } catch (e) {}
  if (!$('blkdl').hidden) blkListDraw();
}
async function blkSet(to, on) {
  const u = myUid();
  if (!u) {
    toast(tr('Sign in to block people'));
    return;
  }
  if (!to || to === u) return;
  if (on) BLK.l[to] = Date.now();
  else delete BLK.l[to];
  blkSave();
  blkRefresh();
  toast(tr(on ? 'Blocked' : 'Unblocked'));
  const R = FB.db.collection('blocks').doc(u + '_' + to);
  try {
    if (on) await R.set({ u, to, at: Date.now() });
    else await R.delete();
  } catch (e) {}
  if (on) {
    try {
      await FB.db.collection('fr').doc(pairId(u, to)).delete();
    } catch (e) {}
    try {
      blkRefresh();
    } catch (e) {}
  }
}
const blkItems = to => [
  { ic: 'warn', l: tr('Report'), danger: 1, f: () => userReport(to) },
  isBlk(to)
    ? { ic: 'userx', l: tr('Unblock'), f: () => blkSet(to, false) }
    : {
        ic: 'userx',
        l: tr('Block'),
        danger: 1,
        f: () =>
          ask(
            'Block this person? They will be removed from your friends and won’t be able to write to you, call you or send friend requests.',
            () => blkSet(to, true),
            'Block',
            true
          )
      }
];

$('pubb').addEventListener('click', e => {
  const b = e.target.closest('[data-fr="more"],[data-blk]');
  if (!b) return;
  const to = pubUid;
  if (b.dataset.blk) {
    blkSet(to, false);
    return;
  }
  const q = b.getBoundingClientRect();
  showMenu(q.left, q.bottom, blkItems(to));
});

/* сообщения заблокированных на серверах сворачиваются в одну строку */
function svExtraBlocked(box, list) {
  for (const m of list || []) {
    const el = box.querySelector(`[data-m="${CSS.escape(m.id)}"]`);
    if (!el) continue;
    const on = isBlk(m.from) && !BLK.sh.has(m.id);
    el.classList.toggle('blkd', on);
    const ph = el.querySelector(':scope>.blkph');
    if (on && !ph)
      el.insertAdjacentHTML(
        'afterbegin',
        `<button class="blkph" data-blksh="${esc(m.id)}">${ico('userx')}<span>${esc(tr('Message from a blocked person'))}</span><u>${esc(tr('Show'))}</u></button>`
      );
    else if (!on && ph) ph.remove();
  }
}
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-blksh]');
    if (!b) return;
    e.stopPropagation();
    e.preventDefault();
    BLK.sh.add(b.dataset.blksh);
    const el = b.parentElement;
    if (el) el.classList.remove('blkd');
    b.remove();
  },
  true
);

/* жалоба на человека: причина, при желании слова и сразу блокировка */
const URR = [
  ['spam', 'Spam or ads'],
  ['abuse', 'Insults or harassment'],
  ['fake', 'Pretends to be someone else'],
  ['scam', 'Scam or fraud'],
  ['nsfw', 'Inappropriate name, picture or profile'],
  ['other', 'Something else']
];
vxDlg(
  'urd',
  'Report a person',
  `<p class="hint" id="urdwho"></p><div class="urrl" role="radiogroup">${URR.map(([k, l], i) => `<label class="urr"><input type="radio" name="urr" value="${k}"${i ? '' : ' checked'}><span>${esc(tr(l))}</span></label>`).join('')}</div><textarea id="urdt" maxlength="300" rows="3" placeholder="${esc(tr('What happened? (optional)'))}"></textarea><label class="urr"><input type="checkbox" id="urdblk"><span>${esc(tr('Also block this person'))}</span></label><div class="rb"><button class="tgbig" id="urdgo">${esc(tr('Send the report'))}</button></div>`
);
let URTO = '';
async function userReport(to) {
  const u = myUid();
  if (!u) {
    toast(tr('Sign in to block people'));
    return;
  }
  URTO = to;
  const d = (await userGet(to)) || {};
  $('urdwho').textContent = (d.name || '?') + (d.handle ? ' · @' + d.handle : '');
  $('urdt').value = '';
  $('urdblk').checked = false;
  const c = $('urdblk').closest('label');
  c.hidden = isBlk(to);
  const f = document.querySelector('#urd input[name=urr]');
  if (f) f.checked = true;
  showAnim($('urd'));
}
$('urdgo').addEventListener('click', async () => {
  const to = URTO,
    u = myUid();
  if (!to || !u) return;
  const k = (document.querySelector('#urd input[name=urr]:checked') || {}).value || 'other',
    l = (URR.find(x => x[0] === k) || URR[5])[1],
    t = $('urdt').value.trim().slice(0, 300);
  const b = $('urdgo');
  b.disabled = true;
  try {
    await FB.db
      .collection('reports')
      .add({ kind: 'user', from: to, by: u, why: k, reason: (l + (t ? ': ' + t : '')).slice(0, 400), at: Date.now() });
    vxHide('urd');
    toast(tr('Thanks! The administration will look at it.'));
    if ($('urdblk').checked) blkSet(to, true);
  } catch (e) {
    toast(tr('Not allowed.'));
  }
  b.disabled = false;
});

/* настройки: список заблокированных */
vxDlg('blkdl', 'Blocked people', '<div id="blkl"></div>');
async function blkListDraw() {
  const B = $('blkl'),
    ids = Object.keys(BLK.l).sort((a, b) => BLK.l[b] - BLK.l[a]);
  if (!ids.length) {
    B.innerHTML = `<p class="hint">${esc(tr('You haven’t blocked anyone.'))}</p>`;
    return;
  }
  B.innerHTML = '<div class="tgwait"><span class="spin"></span></div>';
  const U = {};
  await Promise.all(ids.map(async u => (U[u] = (await userGet(u)) || {})));
  B.innerHTML = ids
    .map(
      u =>
        `<div class="blkr" data-u="${esc(u)}"><button class="g blkav" data-blkp="${esc(u)}">${ico('user')}</button><span class="blkn"><b>${esc(U[u].name || '?')}</b>${U[u].handle ? `<small>@${esc(U[u].handle)}</small>` : ''}</span><button class="tg" data-blkoff="${esc(u)}">${esc(tr('Unblock'))}</button></div>`
    )
    .join('');
}
$('blkl').addEventListener('click', e => {
  const o = e.target.closest('[data-blkoff]'),
    p = e.target.closest('[data-blkp]');
  if (o) blkSet(o.dataset.blkoff, false);
  else if (p) {
    vxHide('blkdl');
    pubOpen(p.dataset.blkp);
  }
});
$('blkbt').addEventListener('click', () => {
  if (!myUid()) {
    toast(tr('Sign in to block people'));
    return;
  }
  blkLoad();
  showAnim($('blkdl'));
  blkListDraw();
});
/* #нарисованные фоны: яркость, скорость и сцена вслед за музыкой. С «Менять вместе с музыкой» слушаются первые секунды трека: бодрому — бодрая сцена, тихому — спокойная */
{
  const CALM = ['aurora', 'ocean', 'space', 'clouds', 'dunes', 'sakura', 'fuji', 'rain', 'forest', 'plexus'],
    /* дневные сцены: неон их не перекрашивает, иначе небо станет зелёным */
    DAY = ['a-sakura', 'a-fuji', 'a-sakuralake', 'a-mistwood', 'a-sakurabridge', 'a-bamboo', 'a-autumnwood'],
    HOT = ['synth', 'city', 'tunnel', 'fireworks', 'waves', 'lava', 'matrix', 'blackhole'];
  const isSc = () => typeof cfg.vbg === 'string' && /^a-[a-z]+$/.test(cfg.vbg),
    cv = () => $('vxsc');
  const look = () => {
    const c = cv(),
      br = +cfg.vbgbr || 1;
    document.documentElement.classList.toggle('vxday', DAY.includes(cfg.vbg));
    /* свой фон может быть светлым: под подписями появляется подложка (файл стилей 09) */
    document.documentElement.classList.toggle('vxown', /^own/.test(cfg.vbg || ''));
    if (c)
      c.style.filter =
        (br !== 1 ? `brightness(${br}) ` : '') +
        /* у фонов темы свои цвета, неон их не перекрашивает */
        (cfg.vbgneon === false || DAY.includes(cfg.vbg) || thNow() ? '' : 'hue-rotate(calc((var(--ah) - 270)*1deg))');
  };
  const at = $('vwafld') || $('vwfld');
  if (at && !$('vwadj')) {
    at.insertAdjacentHTML(
      'afterend',
      `<div id="vwadj"><div class="fld"><span>${esc(tr('Background brightness'))}</span><input type="range" id="vwbr" min="0.3" max="1.5" step="0.05" aria-label="${esc(tr('Background brightness'))}"></div>
  <div class="fld"><span>${esc(tr('Background speed'))}</span><input type="range" id="vwsp" min="0.25" max="2" step="0.05" aria-label="${esc(tr('Background speed'))}"></div>
  <div class="fld"><span>${esc(tr('Background follows the neon'))}</span><div class="seg" id="vwneon"><button data-v="1">${esc(tr('On'))}</button><button data-v="0">${esc(tr('Off'))}</button></div></div><div class="fld"><span>${esc(tr('Change with the music'))}</span><div class="seg" id="vwauto"><button data-v="1">${esc(tr('On'))}</button><button data-v="0">${esc(tr('Off'))}</button></div><small class="hint">${esc(tr('On each new track the background picks a calm or a lively scene to match it.'))}</small></div></div>`
    );
    const br = $('vwbr'),
      sp = $('vwsp'),
      au = $('vwauto');
    const ui = () => {
      $('vwadj').hidden = !isSc();
      br.value = +cfg.vbgbr || 1;
      sp.value = +cfg.vbgsp || 1;
      au.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === (cfg.vbgauto ? '1' : '0')));
      $('vwneon')
        .querySelectorAll('button')
        .forEach(b => b.classList.toggle('on', b.dataset.v === (cfg.vbgneon === false ? '0' : '1')));
    };
    $('vwneon').onclick = e => {
      const b = e.target.closest('button[data-v]');
      if (!b) return;
      cfg.vbgneon = b.dataset.v === '1';
      persist();
      look();
      ui();
    };
    br.oninput = () => {
      cfg.vbgbr = +br.value;
      look();
    };
    sp.oninput = () => {
      cfg.vbgsp = +sp.value;
    };
    br.onchange = sp.onchange = () => persist();
    au.onclick = e => {
      const b = e.target.closest('button[data-v]');
      if (!b) return;
      cfg.vbgauto = b.dataset.v === '1';
      persist();
      ui();
      if (cfg.vbgauto) AUTO.src = '';
    };
    window.vwApply = (f =>
      function () {
        const r = f.apply(this, arguments);
        look();
        ui();
        return r;
      })(window.vwApply);
    ui();
    look();
  }
  /* слушаем: шаг в четверть секунды первые двенадцать секунд трека, потом ничего до следующего */
  const AUTO = { src: '', n: 0, e: 0, pk: 0, prev: 0 };
  setInterval(() => {
    if (!cfg.vbgauto || (LKA && 'vbg' in LKA) || sheetOpen || !isSc() || document.hidden) return;
    try {
      if (typeof a === 'undefined' || !a || a.paused || typeof an === 'undefined' || !an) return;
      const src = a.currentSrc || a.src || '';
      if (src !== AUTO.src) {
        Object.assign(AUTO, { src, n: 0, e: 0, pk: 0, prev: 0 });
        return;
      }
      if (AUTO.n < 0) return;
      const fd = new Uint8Array(an.frequencyBinCount);
      an.getByteFrequencyData(fd);
      const av = (i, j) => {
        let v = 0;
        for (let k = i; k < j; k++) v += fd[k] || 0;
        return v / (j - i) / 255;
      };
      const b = av(1, 5),
        m = av(8, 30);
      AUTO.e += b * 0.6 + m * 0.4;
      if (b - AUTO.prev > 0.12) AUTO.pk++;
      AUTO.prev = b;
      if (++AUTO.n >= 48) {
        const e = AUTO.e / AUTO.n,
          lively = e > 0.46 || AUTO.pk >= 14,
          th = thNow(),
          /* у темы мало фонов, поэтому в ней просто берём другой её фон */
          L = (th ? thScn(th) : (lively ? HOT : CALM).filter(k => VXSCN.includes(k))).filter(k => 'a-' + k !== cfg.vbg && !vwOff().includes('a-' + k) && VXSC[k]);
        AUTO.n = -1;
        if (L.length) {
          vwSet('a-' + L[Math.floor(Math.random() * L.length)]);
          persist();
          applyLook();
        }
      }
    } catch (e) {}
  }, 250);
}
/* #серверы: черновик в каждом канале, линия «новые сообщения», сохранённое, заглушённые каналы и серверы. Всё на устройстве, в облако ничего нового не пишется */
Object.assign(IC, {
  bmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  belloff: '<path d="M18 8a6 6 0 0 0-9.3-5M6 8c0 7-3 9-3 9h13M13.7 21a2 2 0 0 1-3.4 0M3 3l18 18"/>'
});
/* начатый текст ждёт в канале, пока вы не вернётесь */
const svDrK = () => (SV.sid && SV.cid ? SV.sid + '/' + SV.cid : '');
function svDr(k, v) {
  const o = libR('voxelify-svdr', {});
  if (v === undefined) return (k && o[k]) || '';
  if (!k) return '';
  if (String(v).trim()) o[k] = String(v).slice(0, 2000);
  else delete o[k];
  const ks = Object.keys(o);
  if (ks.length > 100) delete o[ks[0]];
  libW('voxelify-svdr', o);
  return v;
}
let svDrT = 0;
$('svt').addEventListener('input', () => {
  if (SV.ed) return;
  const k = svDrK(),
    v = $('svt').value;
  clearTimeout(svDrT);
  svDrT = setTimeout(() => svDr(k, v), 300);
});
/* линия над первым сообщением, пришедшим без вас */
SV.nl = null;
/* откуда начинаются новые сообщения */
function svChanMark(c) {
  const s = SV.sid;
  SV.nl = { k: s + '/' + c, at: svSeen(s, c), go: 1 };
  clearTimeout(svDrT);
}
/* вернуть черновик */
function svChanDraft() {
  const t = $('svt');
  t.value = svDr(svDrK());
  svGrow();
}
/* линия «Новые сообщения» */
function svMsgsNewLine() {
  const L = $('svl'),
    n = SV.nl;
  if (!L) return;
  L.querySelectorAll('.svnew').forEach(x => x.remove());
  if (!n || !n.at || n.k !== SV.sid + '/' + SV.cid) return;
  const m = SV.msgs.find(x => (+x.at || 0) > n.at && x.from !== SV.uid);
  if (!m) return;
  const el = L.querySelector(`[data-m="${CSS.escape(m.id)}"]`);
  if (!el) return;
  el.insertAdjacentHTML('beforebegin', `<div class="svnew" role="separator"><span>${esc(tr('New messages'))}</span></div>`);
  if (n.go) {
    n.go = 0;
    if (!SV.jump) el.previousElementSibling.scrollIntoView({ block: 'center' });
  }
}
/* после отправки: убрать линию «Новые сообщения» и, если ушёл текст, черновик */
function svSendClean(draft, text) {
  SV.nl = null;
  $('svl')
    .querySelectorAll('.svnew')
    .forEach(x => x.remove());
  if (text) {
    clearTimeout(svDrT);
    svDr(draft, '');
  }
}

/* сохранённые сообщения: личный список на устройстве, открывается из меню сервера */
const svBmK = () => 'voxelify-svbm:' + SV.uid,
  svBm = () => libR(svBmK(), []),
  svBmAt = (s, c, id) => svBm().findIndex(b => b.s === s && b.c === c && b.id === id);
/* сохранить сообщение сервера */
function svBmTog(m) {
  const s = SV.sid,
    c = SV.cid;
  let L = svBm();
  const i = L.findIndex(b => b.s === s && b.c === c && b.id === m.id);
  if (i >= 0) {
    L.splice(i, 1);
    toast(tr('Removed from saved'));
  } else {
    L.unshift({
      s,
      c,
      id: m.id,
      from: m.from,
      n: String(svU(m.from).name || '').slice(0, 40),
      at: +m.at || 0,
      t: String(m.text || (m.img ? tr('Photo') : m.file ? m.file.n : m.voice ? tr('Voice message') : tr('sticker'))).slice(0, 300)
    });
    L = L.slice(0, 200);
    toast(tr('Saved'));
  }
  libW(svBmK(), L);
  if (SV.pane === 'bm') svBmDraw();
}
function svBmOpen() {
  SV.pane = 'bm';
  svDraw();
  const P = $('svp');
  P.hidden = false;
  P.dataset.th = '';
  svBmDraw();
}
/* сохранённые сообщения */
function svBmDraw() {
  const P = $('svp');
  if (SV.pane !== 'bm' || !P) return;
  const L = svBm().filter(b => svD(b.s));
  P.innerHTML = `<div class="svn"><b>${esc(tr('Saved messages'))}</b><button class="g" data-sva="px" aria-label="${esc(tr('Close'))}">${ico('x')}</button></div><div class="svml">${
    L.map(b => {
      const d = svD(b.s),
        ch = (d.ch || {})[b.c],
        k = esc(b.s + '/' + b.c + '/' + b.id);
      return `<div class="svbm"><button class="svbmg" data-bmgo="${k}"><small>${esc(d.n)} · #${esc(ch ? ch.n : '?')} · ${esc(hhmm(b.at))}</small><b>${esc(b.n || '')}</b><p>${esc(b.t)}</p></button><button class="g" data-bmx="${k}" aria-label="${esc(tr('Remove'))}">${ico('x')}</button></div>`;
    }).join('') || `<p class="hint">${esc(tr('Save a message from its menu to find it here later.'))}</p>`
  }</div>`;
}
$('svp').addEventListener(
  'click',
  async e => {
    const b = e.target.closest('[data-bmgo],[data-bmx]');
    if (!b) return;
    e.stopPropagation();
    const [s, c, id] = (b.dataset.bmgo || b.dataset.bmx).split('/');
    if (b.dataset.bmx) {
      const L = svBm(),
        i = L.findIndex(x => x.s === s && x.c === c && x.id === id);
      if (i >= 0) {
        L.splice(i, 1);
        libW(svBmK(), L);
      }
      svBmDraw();
      return;
    }
    const d = svD(s);
    if (!d || !(d.ch || {})[c] || !svSee(c, s)) {
      toast(tr('Not allowed.'));
      return;
    }
    if (SV.sid !== s) await svPick(s, c);
    else if (SV.cid !== c) svChan(c);
    SV.view = 'msg';
    SV.jump = id;
    SV.pane = innerWidth <= 700 ? '' : 'bm';
    svDraw();
    if (SV.msgs.some(m => m.id === id)) svMsgs();
    else
      setTimeout(() => {
        if (SV.jump === id && SV.sid === s && SV.cid === c && !SV.msgs.some(m => m.id === id)) {
          SV.lim = 200;
          svListen();
        }
      }, 1500);
  },
  true
);

/* заглушённые каналы и серверы: без точки, пока вас не упомянут */
const svMuL = () => libR('voxelify-svmu:' + SV.uid, {});
function svMutedCh(s, c) {
  return svNtf(s, c) !== 'a';
}

/* заглушённые каналы и черновики */
function svDrawMuted() {
  const C = $('svc');
  if (!C || !SV.sid) return;
  const o = svMuL(),
    dr = libR('voxelify-svdr', {});
  C.querySelectorAll('[data-svch]').forEach(b => {
    const c = b.dataset.svch,
      k = SV.sid + '/' + c;
    b.classList.toggle('mu', !!(o[SV.sid + '/*'] || o[k]));
    if (dr[k] && c !== SV.cid && !b.querySelector('.svdri')) {
      const em = b.querySelector('em');
      (em ? em : b.lastChild).insertAdjacentHTML(
        em ? 'beforebegin' : 'afterend',
        `<small class="svdri" title="${esc(tr('Draft'))}">${ico('edit')}</small>`
      );
    }
  });
  const n = C.querySelector('.svn button');
  if (n && o[SV.sid + '/*'] && !n.querySelector('.svmui'))
    n.insertAdjacentHTML('beforeend', ` <span class="svmui" title="${esc(tr('Muted'))}">${ico('belloff')}</span>`);
}
