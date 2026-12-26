/* ─── Перенос музыки на другое устройство, плавающие карточки, порядок треков ─── */
/* #библиотека живёт только на устройстве: никакого списка треков в облаке */
async function libPush() {}
async function libPull() {}
try {
  LIB.ghost = [];
  libGh();
} catch (e) {}
/* список, который аккаунт раньше хранил в облаке, один раз удаляет приложение самого владельца */
setInterval(async () => {
  let k = '';
  try {
    if (!cbkCan()) return;
    k = 'voxelify-libgone:' + myUid();
    if (localStorage.getItem(k)) return;
    localStorage.setItem(k, '1');
    await libDoc().delete();
  } catch (e) {
    try {
      if (k) localStorage.removeItem(k);
    } catch (x) {}
  }
}, 8000);

/* #музыка уходит на другое устройство одним файлом: отправьте как угодно и откройте в Voxelify */
const onceId = () => {
  const b = crypto.getRandomValues(new Uint8Array(18)),
    A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  return [...b].map(x => A[x % 62]).join('') + Date.now().toString(36);
};
async function vxPack(ts, o) {
  const parts = [],
    hd = [],
    ids = [];
  let sk = 0;
  for (const t of ts) {
    let b = null;
    try {
      b = await getBlob(t.id);
    } catch (e) {}
    if (!b || !b.size) {
      sk++;
      continue;
    }
    const m = { ...t };
    delete m.id;
    delete m.own;
    m.size = b.size;
    m.mime = b.type;
    hd.push(m);
    parts.push(b);
    ids.push(t.id);
  }
  if (!hd.length) return null;
  const H = { v: 1, app: 'voxelify', tracks: hd, favs: ids.map((id, i) => (favs.has(id) ? i : -1)).filter(i => i >= 0) };
  if (o.pls)
    H.pls = o.pls
      .filter(Boolean)
      .map(p => ({ name: p.name, ids: p.ids.map(id => ids.indexOf(id)).filter(i => i >= 0) }))
      .filter(p => p.ids.length);
  if (o.once) H.once = o.once;
  const h = new TextEncoder().encode(JSON.stringify(H)),
    len = new Uint8Array(4);
  new DataView(len.buffer).setUint32(0, h.length);
  return {
    blob: new Blob([new TextEncoder().encode('VOXBK1\n'), len, h, ...parts], { type: 'application/octet-stream' }),
    n: hd.length,
    sk
  };
}
/* одноразовый файл: в облаке только метка «этот файл открыли» (случайное имя и время), о музыке ничего */
async function onceUse(id) {
  const fb = await fbInit();
  if (!fb) throw new Error('net');
  const r = fb.db.collection('once').doc(id);
  const to = p => Promise.race([p, new Promise((_, j) => setTimeout(() => j(new Error('net')), 12000))]);
  try {
    await to(r.set({ at: Date.now() }));
    return true;
  } catch (e) {
    if (e && e.message === 'net') throw e;
    try {
      const d = await to(r.get());
      if (d.exists) return false;
    } catch (x) {}
    throw new Error('net');
  }
}
importBackup = (f =>
  async function (file) {
    try {
      const head = new Uint8Array(await file.slice(0, 11).arrayBuffer());
      if (new TextDecoder().decode(head.slice(0, 7)) === 'VOXBK1\n') {
        const hl = new DataView(head.buffer).getUint32(7),
          H = JSON.parse(new TextDecoder().decode(await file.slice(11, 11 + hl).arrayBuffer()));
        if (H && typeof H.once === 'string' && /^[A-Za-z0-9]{20,40}$/.test(H.once)) {
          if (!(await onceUse(H.once))) {
            toast(tr('This file was already opened once. Ask for a new one.'));
            return;
          }
        }
      }
    } catch (e) {
      if (e && e.message === 'net') {
        toast(tr('Connect to the internet to open this one-time file.'));
        return;
      }
    }
    return f.apply(this, arguments);
  })(importBackup);
/* файл .voxelify открывается как музыка: бросить, выбрать в «Добавить файлы», поделиться в Voxelify или двойной щелчок */
addFiles = (f =>
  async function (fs, ...r) {
    const L = [...(fs || [])],
      vx = L.filter(x => /\.voxelify$/i.test((x && x.name) || '')),
      rest = L.filter(x => !vx.includes(x));
    for (const x of vx) await importBackup(x);
    if (rest.length || !vx.length) return f.call(this, rest, ...r);
  })(addFiles);
/* окно отправки */
vxDlg('vxsend', 'Send music as a file', '');
let SEND = { ts: [], pls: null, name: '', busy: false };
function sendOpen(o) {
  SEND = { ts: o.ts || [], pls: o.pls || null, name: o.name || tr('All music'), busy: false };
  $('vxsendb').innerHTML =
    `<p class="sdw">${ico('send')} <b>${esc(SEND.name)}</b> <small>${esc(trf('Tracks: {n}', { n: SEND.ts.length }))}</small></p>${vxSw('sdonce', false, 'Opens only once', 'After the first opening the file stops working, even if it was copied. Opening it needs the internet.')}<p class="hint">${esc(tr('Send the file in any messenger or by cable. On the other device open it with Voxelify, and the music is there.'))}</p><div class="set-actions">${navigator.canShare ? `<button id="sdshare" class="tgbig">${ico('share')} ${esc(tr('Send'))}</button>` : ''}<button id="sdsave" class="tg">${ico('dl')} ${esc(tr('Save the file'))}</button></div>`;
  topLayer($('vxsend'));
  showAnim($('vxsend'));
}
$('vxsendb').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'sdonce') {
    const on = b.getAttribute('aria-checked') !== 'true';
    b.setAttribute('aria-checked', String(on));
    const s = b.querySelector('.adsw');
    if (s) s.classList.toggle('on', on);
    return;
  }
  if ((b.id !== 'sdshare' && b.id !== 'sdsave') || SEND.busy) return;
  SEND.busy = true;
  b.disabled = true;
  toast(tr('Packing…'));
  try {
    const once = $('sdonce').getAttribute('aria-checked') === 'true' ? onceId() : '';
    const P = await vxPack(SEND.ts, { pls: SEND.pls, once });
    if (!P) {
      toast(tr('These tracks have no files on this device'));
      return;
    }
    const base =
        String(SEND.name)
          .toLowerCase()
          .replace(/[^a-z0-9а-яё]+/gi, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 40) || 'music',
      name = 'voxelify-' + base + (once ? '-once' : '') + '.voxelify';
    const file = new File([P.blob], name, { type: 'application/octet-stream' });
    if (b.id === 'sdshare' && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Voxelify' });
      } catch (x) {
        if (x && x.name === 'AbortError') return;
        throw x;
      }
    } else {
      const el = document.createElement('a');
      el.href = URL.createObjectURL(P.blob);
      el.download = name;
      document.body.appendChild(el);
      el.click();
      el.remove();
      setTimeout(() => URL.revokeObjectURL(el.href), 60000);
    }
    toast(
      P.sk
        ? trf('File ready: {n} tracks, {s} without a file were skipped', { n: P.n, s: P.sk })
        : trf('File ready: {n} tracks', { n: P.n })
    );
    vxHide('vxsend');
  } catch (x) {
    toast(tr('Could not make the file'));
  } finally {
    SEND.busy = false;
    b.disabled = false;
  }
});
if ($('bsend')) $('bsend').onclick = () => sendOpen({ ts: tracks.slice(), pls, name: tr('All music') });
/* #любимые треки приклеены к профилю: своя картинка трека, нажатие играет */
async function pinCover(c) {
  if (typeof c !== 'string' || !/^(data:image\/|blob:|https:)/.test(c)) return '';
  try {
    const im = await createImageBitmap(await (await fetch(c)).blob()),
      x = document.createElement('canvas');
    x.width = x.height = 96;
    const s = Math.min(im.width, im.height);
    x.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 96, 96);
    let u = x.toDataURL('image/jpeg', 0.72);
    if (u.length > 8900) u = x.toDataURL('image/jpeg', 0.5);
    return u.length > 8900 ? '' : u;
  } catch (e) {
    return '';
  }
}
const PINR = [-6, 4, -2, 7, -4, 3, -7, 5];
/* какая наклейка играет: она выпрямляется и светится, второе нажатие — пауза */
const pinKey = k => (k.k === 'url' ? 'pin:' + k.u : 'pin:' + k.h + ':' + k.i);
function pinSrc(el) {
  return el.closest('#ppins') ? prof : el.closest('#pubpins') ? pubD : null;
}
function pinMark() {
  const cur = queue[idx] && queue[idx].id,
    on = !a.paused;
  document.querySelectorAll('#ppins .pinc,#pubpins .pinc').forEach(c => {
    const s = pinSrc(c),
      k = s && pinsOf(s)[+c.dataset.pin],
      m = !!k && pinKey(k) === cur;
    c.classList.toggle('on', m && on);
    c.classList.toggle('cur', m);
    const p = c.querySelector('.pinpl');
    if (p) p.innerHTML = ico(m && on ? 'pause' : 'play');
  });
}
setInterval(pinMark, 700);
addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-pinp]');
    if (!b) return;
    const c = b.closest('.pinc');
    if (!c || !c.classList.contains('cur')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    $('pp').click();
    setTimeout(pinMark, 60);
  },
  true
);
/* один курсор везде: средняя кнопка не превращает его в колесо прокрутки */
document.addEventListener(
  'mousedown',
  e => {
    if (e.button === 1) e.preventDefault();
  },
  true
);
/* окно закрывается только удержанием пустого места вокруг (или крестиком, или Esc): случайный клик не губит работу */
const bdIs = el => {
  if (!el || el.parentElement !== document.body || el.hidden || el.id === 'cm') return false;
  const s = getComputedStyle(el);
  if (s.position !== 'fixed') return false;
  const r = el.getBoundingClientRect();
  return r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.9;
};
const BD = { t: 0, el: null, ok: null, done: 0, hint: 0 };
function bdStop() {
  clearTimeout(BD.t);
  if (BD.el) BD.el.classList.remove('bdhold');
  BD.el = null;
}
addEventListener(
  'pointerdown',
  e => {
    bdStop();
    if (e.button !== 0 || !bdIs(e.target)) return;
    const el = e.target;
    BD.el = el;
    el.classList.add('bdhold');
    BD.t = setTimeout(() => {
      bdStop();
      BD.done = Date.now();
      BD.ok = el;
      try {
        navigator.vibrate && navigator.vibrate(15);
      } catch (x) {}
      el.click();
      BD.ok = null;
    }, 450);
  },
  true
);
addEventListener('pointerup', bdStop, true);
addEventListener('pointercancel', bdStop, true);
addEventListener(
  'pointermove',
  e => {
    if (BD.el && e.target !== BD.el) bdStop();
  },
  true
);
addEventListener(
  'click',
  e => {
    if (BD.ok === e.target || !bdIs(e.target)) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (Date.now() - BD.done > 1500 && Date.now() - BD.hint > 4000) {
      BD.hint = Date.now();
      toast(tr('Hold the empty space to close, or press ×'));
    }
  },
  true
);
addEventListener(
  'contextmenu',
  e => {
    if (bdIs(e.target)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  true
);

/* свой порядок: перетащите трек куда хотите (в альбоме — внутри альбома) */
SORTS[0][1] = 'My order';
try {
  setSort();
} catch (e) {}
const ordK = t => (Number.isFinite(t.ord) ? t.ord : +t.added || 0);
cmp.new = (a, b) => ordK(a) - ordK(b);
const ordCan = () => !pg && ['all', 'fav', 'pl'].includes(tab) && !$('q').value.trim();
/* #плавающие карточки (как «Отправка…»): перетащить, выбросить за окно или скрыть крестиком; Ctrl+Z возвращает последнюю */
const FLW = { st: [] };
const flwKey = el => 'voxelify-flw:' + el.id;
function flwPos(el) {
  try {
    return JSON.parse(localStorage.getItem(flwKey(el)) || 'null');
  } catch (e) {
    return null;
  }
}
function flwPlace(el, x, y) {
  const r = el.getBoundingClientRect();
  x = Math.max(4, Math.min(x, innerWidth - r.width - 4));
  y = Math.max(4, Math.min(y, innerHeight - r.height - 4));
  Object.assign(el.style, { left: x + 'px', top: y + 'px', bottom: 'auto', right: 'auto', transform: 'none' });
}
function flwHome(el) {
  const p = flwPos(el);
  if (p) {
    el.style.left = '0px';
    requestAnimationFrame(() => flwPlace(el, p[0] * innerWidth, p[1] * innerHeight));
  } else Object.assign(el.style, { left: '', top: '', bottom: '', right: '', transform: '' });
}
function flwGone(el) {
  el.classList.add('flgone');
  FLW.st = FLW.st.filter(x => x !== el);
  FLW.st.push(el);
  toast(tr(fineP.matches ? 'Hidden. Ctrl+Z brings it back' : 'Hidden'));
}
function flwBack() {
  for (let el = FLW.st.pop(); el; el = FLW.st.pop()) {
    if (el.hidden || !el.classList.contains('flgone')) continue;
    el.classList.remove('flgone');
    flwHome(el);
    return true;
  }
  return false;
}
function floatify(el) {
  if (!el || el.dataset.flw) return;
  el.dataset.flw = 1;
  el.classList.add('flw');
  el.insertAdjacentHTML(
    'beforeend',
    `<button class="g flx" type="button" aria-label="${esc(tr('Close'))}" title="${esc(tr('Close'))}">${ico('x')}</button>`
  );
  el.querySelector('.flx').addEventListener('click', e => {
    e.stopPropagation();
    flwGone(el);
  });
  /* работа карточки кончилась — она прячется сама и больше не ждёт Ctrl+Z */
  new MutationObserver(() => {
    if (el.hidden) {
      el.classList.remove('flgone');
      FLW.st = FLW.st.filter(x => x !== el);
    } else if (!el.classList.contains('flgone')) flwHome(el);
  }).observe(el, { attributes: true, attributeFilter: ['hidden'] });
  let D = null;
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('.flx,a,input')) return;
    const r = el.getBoundingClientRect();
    D = { dx: e.clientX - r.left, dy: e.clientY - r.top, x0: e.clientX, y0: e.clientY, mv: false };
    try {
      el.setPointerCapture(e.pointerId);
    } catch (x) {}
  });
  el.addEventListener('pointermove', e => {
    if (!D) return;
    if (!D.mv && Math.hypot(e.clientX - D.x0, e.clientY - D.y0) < 5) return;
    D.mv = true;
    el.classList.add('fldrag');
    Object.assign(el.style, {
      left: e.clientX - D.dx + 'px',
      top: e.clientY - D.dy + 'px',
      bottom: 'auto',
      right: 'auto',
      transform: 'none'
    });
    el.classList.toggle('flout', flwOut(el));
  });
  const up = () => {
    if (!D) return;
    const mv = D.mv;
    D = null;
    el.classList.remove('fldrag');
    if (!mv) return;
    if (el.classList.contains('flout')) {
      el.classList.remove('flout');
      flwGone(el);
      return;
    }
    const r = el.getBoundingClientRect();
    flwPlace(el, r.left, r.top);
    const q = el.getBoundingClientRect();
    try {
      localStorage.setItem(flwKey(el), JSON.stringify([q.left / innerWidth, q.top / innerHeight]));
    } catch (x) {}
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  /* двойной щелчок возвращает её на обычное место */
  el.addEventListener('dblclick', () => {
    try {
      localStorage.removeItem(flwKey(el));
    } catch (x) {}
    flwHome(el);
  });
}
/* выброшена: внутри окна осталось меньше 60% карточки */
function flwOut(el) {
  const r = el.getBoundingClientRect(),
    w = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)),
    h = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
  return w * h < r.width * r.height * 0.6;
}
addEventListener(
  'keydown',
  e => {
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.code !== 'KeyZ') return;
    if (e.target && e.target.closest && e.target.closest('input,textarea,[contenteditable]')) return;
    if (sheetOpen) return;
    if (flwBack()) e.preventDefault();
  },
  true
);
addEventListener('resize', () => {
  document.querySelectorAll('.flw').forEach(el => {
    if (!el.hidden && !el.classList.contains('flgone') && el.style.top) flwHome(el);
  });
});
floatify($('xfbar'));

/* #название и значок: по умолчанию неподвижны; правая кнопка (или Настройки → Цвета): переливы, цвет неона, свой цвет, без значка */
const LMODES = ['def', 'shim', 'one', 'col'];
try {
  if (!localStorage.getItem('voxelify-lshim2')) {
    localStorage.setItem('voxelify-lshim2', '1');
    if (cfg.lshim === 'shim') {
      cfg.lshim = 'def';
      persist();
    }
  }
} catch (e) {}
if (!LMODES.includes(cfg.lshim)) cfg.lshim = 'def';
if (!/^#[0-9a-f]{6}$/i.test(cfg.lcol || '')) cfg.lcol = '#ff5fa2';
if (cfg.lico !== 'off') cfg.lico = 'on';
function lHue(h) {
  const n = parseInt(String(h).slice(1), 16),
    r = ((n >> 16) & 255) / 255,
    g = ((n >> 8) & 255) / 255,
    b = (n & 255) / 255,
    mx = Math.max(r, g, b),
    mn = Math.min(r, g, b),
    d = mx - mn;
  if (!d) return 0;
  let x = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return Math.round((x * 60 + 360) % 360);
}
lookMarks = (f =>
  function () {
    f.apply(this, arguments);
    const r = document.documentElement,
      m = cfg.lshim;
    r.classList.toggle('ldef', m === 'def');
    r.classList.toggle('lcol', m === 'col');
    r.classList.toggle('lnoi', cfg.lico === 'off');
    r.style.setProperty('--lcol', cfg.lcol);
    r.style.setProperty('--lcolh', String(lHue(cfg.lcol) - 270));
    const c = $('lcolin');
    if (c && c.value !== cfg.lcol) c.value = cfg.lcol;
    const w = $('lcolw');
    if (w) w.hidden = m !== 'col';
  })(lookMarks);
favHue = (f =>
  function () {
    const m = cfg.lshim;
    if (m === 'def') return 0;
    if (m === 'col') return (((Math.round((lHue(cfg.lcol) - 270) / 4) * 4) % 360) + 360) % 360;
    return f();
  })(favHue);
/* вид названия и значка */
function lookSet(k, v) {
  cfg[k] = v;
  restyle();
  persist();
}
document.body.insertAdjacentHTML('beforeend', '<input type="color" id="lcolp" hidden aria-hidden="true" tabindex="-1">');
const lcolPick = () => {
  const p = $('lcolp');
  p.value = cfg.lcol;
  p.click();
};
$('lcolp').addEventListener('input', e => {
  cfg.lcol = e.target.value;
  cfg.lshim = 'col';
  restyle();
});
$('lcolp').addEventListener('change', () => persist());
{
  const c = $('lcolin');
  if (c) {
    c.addEventListener('input', e => {
      cfg.lcol = e.target.value;
      cfg.lshim = 'col';
      restyle();
    });
    c.addEventListener('change', () => persist());
  }
  const s = document.querySelector('.seg[data-k=lico]');
  if (s)
    s.addEventListener('click', () =>
      setTimeout(() => {
        try {
          persist();
        } catch (e) {}
      }, 0)
    );
}
/* меню по правой кнопке на названии */
function logoMenu() {
  const m = cfg.lshim,
    on = v => (m === v ? ' ✓' : '');
  return [
    { ic: 'x', l: tr('Default') + on('def'), f: () => lookSet('lshim', 'def') },
    { ic: 'drop', l: tr('Shimmer') + on('shim'), f: () => lookSet('lshim', 'shim') },
    { ic: 'drop', l: tr('Neon color') + on('one'), f: () => lookSet('lshim', 'one') },
    { ic: 'edit', l: tr('My color') + '…' + on('col'), f: lcolPick },
    { sep: 1 },
    {
      ic: cfg.lico === 'off' ? 'plus' : 'minus',
      l: tr(cfg.lico === 'off' ? 'Show the icon' : 'Hide the icon'),
      f: () => lookSet('lico', cfg.lico === 'off' ? 'on' : 'off')
    },
    {
      ic: cfg.lname === 'off' ? 'plus' : 'minus',
      l: tr(cfg.lname === 'off' ? 'Show the name' : 'Hide the name'),
      f: () => lookSet('lname', cfg.lname === 'off' ? 'on' : 'off')
    }
  ];
}
try {
  lookMarks();
  favLast = '';
  favTint();
} catch (e) {}
/* #«Замедление с реверберацией» убрано, другие эффекты остались */
if (cfg.sfx === 'slowed') {
  cfg.sfx = '';
  try {
    persist();
    fxApply();
  } catch (e) {}
}
fxSet = (f =>
  function (v) {
    if (v && v.sfx === 'slowed') v = { ...v, sfx: '' };
    return f.call(this, v);
  })(fxSet);

/* #где играет музыка: колонки, наушники, Bluetooth (Chrome и Edge на компьютере) */
const OUT = { id: '', on: null };
try {
  OUT.id = localStorage.getItem('voxelify-out') || '';
} catch (e) {}
const outCan = () => !!((window.AudioContext && AudioContext.prototype.setSinkId) || HTMLMediaElement.prototype.setSinkId);
async function outApply() {
  if (!outCan()) return;
  try {
    if (ctx && ctx.setSinkId) {
      if (OUT.on !== ctx || ctx.sinkId !== OUT.id) {
        await ctx.setSinkId(OUT.id);
        OUT.on = ctx;
      }
    }
    /* ra — радио, которое играет мимо эквалайзера */
    for (const x of [a, ra]) if (x.setSinkId && x.sinkId !== OUT.id) await x.setSinkId(OUT.id);
  } catch (e) {
    OUT.id = '';
    try {
      localStorage.removeItem('voxelify-out');
    } catch (x) {}
    toast(tr('This device is not available'));
  }
}
async function outSet(id, name) {
  OUT.id = id || '';
  try {
    OUT.id ? localStorage.setItem('voxelify-out', OUT.id) : localStorage.removeItem('voxelify-out');
  } catch (e) {}
  OUT.on = null;
  await outApply();
  if (OUT.id === (id || '')) toast(trf('Playing on: {d}', { d: name || tr('Default device') }));
}
async function outMenu() {
  if (!outCan() || !navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
    toast(tr('Choosing a device works in Chrome and Edge on a computer'));
    return;
  }
  let L = [];
  try {
    L = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audiooutput');
  } catch (e) {}
  const named = L.some(d => d.label),
    it = [{ ic: 'vol', l: tr('Default device') + (OUT.id === '' ? ' ✓' : ''), f: () => outSet('') }];
  if (named)
    L.filter(d => d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications').forEach(d =>
      it.push({ ic: 'vol', l: d.label + (OUT.id === d.deviceId ? ' ✓' : ''), f: () => outSet(d.deviceId, d.label) })
    );
  else
    it.push(
      { sep: 1 },
      {
        ic: 'mic',
        l: tr('Show my speakers and headphones'),
        f: async () => {
          try {
            const s = await navigator.mediaDevices.getUserMedia({ audio: true });
            s.getTracks().forEach(t => t.stop());
            outMenu();
          } catch (e) {
            toast(tr('Allow the microphone once: then the browser shows the names of your devices'));
          }
        }
      }
    );
  reopen(it);
}
/* звуковая цепочка может запуститься позже (при первом воспроизведении): выбранное устройство подхватится */
play = (f =>
  async function () {
    const r = await f.apply(this, arguments);
    if (OUT.id) outApply();
    return r;
  })(play);
if (OUT.id) setTimeout(outApply, 1500);

/* #название тоже можно скрыть (правая кнопка на нём или Настройки → Цвета) */
if (cfg.lname !== 'off') cfg.lname = 'on';
lookMarks = (f =>
  function () {
    f.apply(this, arguments);
    document.documentElement.classList.toggle('lnon', cfg.lname === 'off');
  })(lookMarks);
{
  const s = document.querySelector('.seg[data-k=lname]');
  if (s)
    s.addEventListener('click', () =>
      setTimeout(() => {
        try {
          persist();
        } catch (e) {}
      }, 0)
    );
}
try {
  lookMarks();
} catch (e) {}
/* #свой порядок перетаскиванием: мышью просто тяните; на телефоне подержите и ведите пальцем */
/* включить сортировку «Мой порядок» */
function ordMine() {
  if (sortBy === 'new') return;
  sortBy = 'new';
  try {
    localStorage.setItem('voxelify-sort', sortBy);
  } catch (e) {}
  setSort();
}
async function ordDrop(id, tid, after) {
  if (id === tid) return;
  ordMine();
  const pp = tab === 'pl' ? plById(plOpen) : null;
  if (pp) {
    const L = pp.ids,
      i = L.indexOf(id);
    if (i < 0) return;
    L.splice(i, 1);
    const j = L.indexOf(tid);
    if (j < 0) {
      L.splice(i, 0, id);
      return;
    }
    L.splice(j + (after ? 1 : 0), 0, id);
    savePl();
    draw();
    return;
  }
  const l = shown().filter(x => x.id !== id);
  let j = l.findIndex(x => x.id === tid);
  if (j < 0) return;
  if (after) j++;
  const me = tracks.find(x => x.id === id);
  if (!me) return;
  /* порядок избранного живёт отдельно от общего списка */
  const P = l[j - 1],
    N = l[j],
    K = tab === 'fav' ? favK : ordK;
  me[tab === 'fav' ? 'ford' : 'ord'] = P && N ? (K(P) + K(N)) / 2 : P ? K(P) + 1 : N ? K(N) - 1 : K(me);
  await saveMeta(me);
  draw();
}
const rdRow = el => el && el.closest && el.closest('#list .row[data-id]');
function rdMark(row, after) {
  document.querySelectorAll('#list .rdb,#list .rda').forEach(r => r.classList.remove('rdb', 'rda'));
  if (row) row.classList.add(after ? 'rda' : 'rdb');
}
const rdAfter = (row, y) => {
  const r = row.getBoundingClientRect();
  return y > r.top + r.height / 2;
};
/* мышь: строку уже можно тянуть (в избранное или альбом); брошенная на другую строку встаёт туда */
let rdId = 0;
/* песню уже в этом списке переставляют на место; чужая для избранного или альбома просто добавляется в конец */
const rdHere = id => ordCan() && (tab === 'fav' ? favs.has(id) : tab !== 'pl' || plHas(plOpen, id));
document.addEventListener(
  'dragstart',
  e => {
    const r = rdRow(e.target);
    rdId = r ? +r.dataset.id : 0;
  },
  true
);
document.addEventListener(
  'dragend',
  () => {
    rdId = 0;
    rdMark(null);
  },
  true
);
document.addEventListener(
  'dragover',
  e => {
    if (!rdId || !rdHere(rdId)) return;
    const r = rdRow(e.target);
    if (!r || +r.dataset.id === rdId) {
      rdMark(null);
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    try {
      e.dataTransfer.dropEffect = 'move';
    } catch (x) {}
    rdMark(r, rdAfter(r, e.clientY));
  },
  true
);
document.addEventListener(
  'drop',
  e => {
    if (!rdId || !rdHere(rdId)) return;
    const r = rdRow(e.target);
    if (!r || +r.dataset.id === rdId) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const id = rdId,
      after = rdAfter(r, e.clientY);
    rdId = 0;
    rdMark(null);
    document.documentElement.classList.remove('rowdrag');
    ordDrop(id, +r.dataset.id, after);
  },
  true
);
/* касание: долгое нажатие, как и раньше, открывает меню; если вести палец, не отпуская, меню закроется и трек поедет */
const RT = {};
document.addEventListener(
  'touchstart',
  e => {
    RT.row = RT.fav = RT.over = null;
    if (e.touches.length !== 1) return;
    const r = rdRow(e.target);
    if (!r || e.target.closest('button')) return;
    const p = e.touches[0];
    Object.assign(RT, {
      row: r,
      x: p.clientX,
      y: p.clientY,
      armed: false,
      on: false,
      t: setTimeout(() => {
        RT.armed = true;
      }, 500)
    });
  },
  { passive: true }
);
document.addEventListener(
  'touchmove',
  e => {
    if (!RT.row) return;
    const p = e.touches[0],
      d = Math.hypot(p.clientX - RT.x, p.clientY - RT.y);
    if (!RT.armed) {
      if (d > 8) {
        clearTimeout(RT.t);
        RT.row = null;
      }
      return;
    }
    e.preventDefault();
    if (!RT.on) {
      if (d < 10) return;
      RT.on = true;
      hideMenu();
      RT.row.classList.add('rdlift');
      try {
        navigator.vibrate && navigator.vibrate(12);
      } catch (x) {}
    }
    RT.row.style.transform = `translateY(${p.clientY - RT.y}px)`;
    RT.row.style.pointerEvents = 'none';
    const el = document.elementFromPoint(p.clientX, p.clientY),
      u = ordCan() ? rdRow(el) : null,
      fv = el && el.closest('#tabs [data-t=fav],.tile[data-shelf=fav]');
    RT.row.style.pointerEvents = '';
    if (RT.fav !== fv) {
      RT.fav && RT.fav.classList.remove('dropon');
      fv && fv.classList.add('dropon');
      RT.fav = fv;
    }
    RT.over = u && u !== RT.row ? u : null;
    RT.after = RT.over ? rdAfter(RT.over, p.clientY) : false;
    rdMark(RT.over, RT.after);
    const L = $('list').getBoundingClientRect();
    if (p.clientY < L.top + 40) $('list').scrollTop -= 8;
    else if (p.clientY > L.bottom - 40) $('list').scrollTop += 8;
  },
  { passive: false }
);
const rtEnd = () => {
  clearTimeout(RT.t);
  const r = RT.row;
  if (!r) return;
  RT.row = null;
  if (!RT.on) return;
  r.classList.remove('rdlift');
  r.style.transform = '';
  rdMark(null);
  lpFired = Date.now();
  if (RT.fav) {
    /* отпустили над «Избранным» */
    RT.fav.classList.remove('dropon');
    favEnd(+r.dataset.id);
    draw();
    toast(tr('Added to favorites'));
  } else if (RT.over) ordDrop(+r.dataset.id, +RT.over.dataset.id, RT.after);
};
document.addEventListener('touchend', rtEnd);
document.addEventListener('touchcancel', rtEnd);
/* #плавное воспроизведение на телефонах */
/* 1) эхо (реверберация) включается в звук, только когда используется: даже без дела оно сильно грузило процессор, и слабые телефоны заикались */
let rvOn = true;
fxApply = (f =>
  function () {
    const r = f.apply(this, arguments);
    try {
      if (ctx && rvC && gainN) {
        const need = ['uslow', 'reverb', 'slowed'].includes(cfg.sfx) || fxN('fxrv') > 0;
        if (need && !rvOn) {
          gainN.connect(rvC);
          rvOn = true;
        } else if (!need && rvOn) {
          try {
            gainN.disconnect(rvC);
          } catch (e) {}
          rvOn = false;
        }
      }
    } catch (e) {}
    return r;
  })(fxApply);
/* 2) на телефоне музыка играет прямо из файла, минуя обработку, пока не включены эффект, эквалайзер и подобное (визуализатор тогда отдыхает). Включение эффекта сразу переключает цепочку */
const audLite = matchMedia('(pointer:coarse)');
function audNeed() {
  let g = [];
  try {
    g = eqArr();
  } catch (e) {}
  return (
    ['uslow', 'reverb', 'slowed'].includes(cfg.sfx) ||
    !!cfg.s8d ||
    !!+cfg.bass ||
    !!+cfg.treble ||
    (+cfg.boost || 100) !== 100 ||
    (cfg.eqon && g.some(v => +v)) ||
    !!cfg.lev ||
    (+cfg.xf || 0) > 0 ||
    ['fxrv', 'fxpt', 'fxbb'].some(k => {
      try {
        return fxN(k) !== 0;
      } catch (e) {
        return false;
      }
    })
  );
}
let audSkip = false;
graph = (f =>
  function () {
    if (!ctx && audSkip && audLite.matches && !audNeed()) return;
    return f.apply(this, arguments);
  })(graph);
/* 3) трек из интернета сначала загружается целиком и играет без остановок; следующий грузится, пока играет этот */
async function stBlob(src, ms) {
  const ac = new AbortController(),
    tm = setTimeout(() => ac.abort(), ms || 25000);
  try {
    const r = await fetch(src, { signal: ac.signal });
    if (!r.ok) return null;
    const n = +r.headers.get('content-length') || 0;
    if (n > 40 * 1048576) {
      ac.abort();
      return null;
    }
    const b = await r.blob();
    if (!b.size || b.size > 40 * 1048576) return null;
    return URL.createObjectURL(b);
  } catch (e) {
    return null;
  } finally {
    clearTimeout(tm);
  }
}
const stOk = t => t && t.stream && !t.radio && /^https:/.test(t.stream);
let stTok = 0;
play = (f =>
  async function (i) {
    const t = queue[i],
      my = ++stTok;
    if (stOk(t) && !(pre && pre.id === t.id) && !offline()) {
      const tm = setTimeout(() => {
        if (my === stTok) toast(tr('Loading…'));
      }, 500);
      const u = await stBlob(t.stream);
      clearTimeout(tm);
      if (my !== stTok) {
        if (u) URL.revokeObjectURL(u);
        return;
      }
      if (u) {
        if (pre) URL.revokeObjectURL(pre.url);
        pre = { id: t.id, url: u };
      }
    }
    audSkip = true;
    try {
      return await f.apply(this, arguments);
    } finally {
      audSkip = false;
    }
  })(play);
const nextOf = () => (repeat === 2 ? null : uq.length ? tracks.find(x => x.id === uq[0]) : queue[upcoming()]);
preload = (f =>
  function () {
    const r = f.apply(this, arguments);
    try {
      const t = nextOf();
      if (stOk(t) && !(pre && pre.id === t.id) && !offline())
        stBlob(t.stream, 60000).then(u => {
          if (!u) return;
          if (nextOf() !== t || (pre && pre.id === t.id) || queue[idx] === t) {
            URL.revokeObjectURL(u);
            return;
          }
          if (pre) URL.revokeObjectURL(pre.url);
          pre = { id: t.id, url: u };
        });
    } catch (e) {}
    return r;
  })(preload);
/* #саундпад: звук играет по нажатию на имя, без отдельной кнопки */
padPopHtml = (f =>
  function () {
    return f
      .apply(this, arguments)
      .replace(
        /<li><span>([\s\S]*?)<\/span><button class="g" (data-pp[bo]="[^"]*") aria-label="[^"]*">[\s\S]*?<\/button><\/li>/g,
        '<li><button class="pprow" $2>$1</button></li>'
      );
  })(padPopHtml);
