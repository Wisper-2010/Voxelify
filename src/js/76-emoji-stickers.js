/* ─── Эмодзи, свои стикеры, GIF с устройства, Tab вводит серую подсказку ─── */
/* ================= #Tab: в пустом поле вводит серый рекомендованный текст ================= */
/* работает в полях с пометкой data-sug; значение пометки (если есть) важнее серого текста */
document.addEventListener('keydown', e => {
  const t = e.target;
  if (e.key !== 'Tab' || e.shiftKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  if (!t.dataset || t.dataset.sug === undefined || t.value || t.readOnly || t.disabled) return;
  const v = t.dataset.sug || t.placeholder;
  if (!v) return;
  e.preventDefault();
  /* так ввод считается обычным: работает Ctrl+Z, а поле сохраняется как всегда */
  if (!document.execCommand('insertText', false, v)) {
    t.value = v;
    t.dispatchEvent(new Event('input', { bubbles: true }));
    t.addEventListener('blur', () => t.dispatchEvent(new Event('change', { bubbles: true })), { once: true });
  }
});

/* ================= #окошко над кнопкой: общее для эмодзи и стикеров ================= */
/* левый край окошка: от кнопки вправо, а если не влезает — влево от неё */
const popX = (r, w) => (r.left + w <= innerWidth - 8 ? Math.max(8, r.left) : Math.max(8, Math.min(innerWidth - w - 8, r.right - w)));
/* место окошка: над кнопкой и не за краем экрана */
function popAt(p, btn, w) {
  const r = btn.getBoundingClientRect(),
    ww = Math.min(w, innerWidth - 16);
  p.style.width = ww + 'px';
  p.style.left = popX(r, ww) + 'px';
  p.style.maxHeight = Math.max(200, Math.min(420, r.top - 16)) + 'px';
  p.style.top = Math.max(8, r.top - p.offsetHeight - 8) + 'px';
}
/* открыть окошко id у кнопки btn; второе нажатие закрывает. Возвращает окошко или null */
function popOpen(id, btn, label) {
  let p = $(id);
  if (!p) {
    p = document.createElement('div');
    p.id = id;
    p.className = 'pkp';
    p.hidden = true;
    p.setAttribute('role', 'dialog');
    document.body.appendChild(p);
  }
  if (!p.hidden && p._btn === btn) {
    p.hidden = true;
    return null;
  }
  p.setAttribute('aria-label', label);
  p._btn = btn;
  p.hidden = false;
  return p;
}
document.addEventListener(
  'pointerdown',
  e => {
    for (const p of document.querySelectorAll('.pkp:not([hidden])'))
      if (!p.contains(e.target) && !(p._btn && p._btn.contains(e.target))) p.hidden = true;
  },
  true
);
document.addEventListener(
  'keydown',
  e => {
    const p = e.key === 'Escape' && document.querySelector('.pkp:not([hidden])');
    if (!p) return;
    e.stopImmediatePropagation();
    p.hidden = true;
  },
  true
);
/* на телефоне у поля одна кнопка, а эмодзи, стикеры и GIF — вкладки внутри окошка */
const PKT = [
  ['emo', 'Emoji'],
  ['stk', 'Stickers'],
  ['gif', 'GIF']
];
const pkTabs = (cur, w) =>
  w
    ? `<div class="pktabs">${PKT.map(([k, n]) => `<button type="button" class="${k === cur ? 'on' : ''}" data-pkt="${k}" data-pkw="${w}">${esc(k === 'gif' ? n : tr(n))}</button>`).join('')}</div>`
    : '';
document.addEventListener('click', e => {
  const b = e.target.closest('[data-pkt]');
  if (!b || b.classList.contains('on')) return;
  const w = b.dataset.pkw,
    btn = document.querySelector(`[data-emob="${w === 'sv' ? 'svt' : 'chmsg'}"]`);
  for (const id of ['emop', 'stkp', 'gifp']) if ($(id)) $(id).hidden = true;
  if (b.dataset.pkt === 'emo') emoOpen(btn);
  else if (b.dataset.pkt === 'stk') stkPick(btn, w);
  else gifOpen(btn, w);
});

/* ================= #эмодзи: обычные, недавние и эмодзи сервера ================= */
const EMOS = [
  // лица
  '😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 😉 😊 😇 🥰 😍 🤩 😘 😗 😚 😙 🥲 😋 😛 😜 🤪 😝 🤑 🤗 🤭 🤫 🤔 🤐 🤨 😐 😑 😶 😏 😒 🙄 😬 🤥 😌 😔 😪 🤤 😴 😷 🤒 🤕 🤢 🤮 🤧 🥵 🥶 🥴 😵 🤯 🤠 🥳 😎 🤓 🧐 😕 😟 🙁 😮 😯 😲 😳 🥺 😦 😧 😨 😰 😥 😢 😭 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬 😈 👿 💀 💩 🤡 👻 👽 👾 🤖',
  // руки и люди
  '👋 🤚 ✋ 🖖 👌 🤌 🤏 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 👐 🤲 🤝 🙏 ✍️ 💅 🤳 💪 👂 👀 🧠 👅 👄 👶 🧒 🧑 👴 👵 🙅 🙆 🤷 🤦 🙋 🏃 💃 🕺',
  // сердца
  '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💋 💯 💢 💥 💫 💦 💨 💬 💤',
  // музыка и дела
  '🎵 🎶 🎧 🎤 🎸 🎹 🥁 🎷 🎺 🎻 📻 🔊 🔇 💿 🎬 🎮 🕹️ 🎲 🎯 🎨 📸 💻 📱 ⌨️ 📚 ✏️ 💡 🔔 ⏰ 💰 🎁 🎈 🎉 🎊 🏆 🥇 ⚽ 🏀 🎾 🏐 🏓 🛹 🚲 🚗 ✈️ 🚀 🏠 🔥 ⭐ 🌟 ✨ ⚡',
  // животные и природа
  '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐔 🐧 🐦 🦉 🐺 🦄 🐝 🦋 🐢 🐍 🐙 🐬 🐳 🦈 🌸 🌹 🌻 🍀 🌲 🌵 🍁 🌍 🌙 ☀️ ⛅ 🌧️ ⛈️ ❄️ ☃️ 🌊 🌈',
  // еда
  '🍏 🍎 🍌 🍉 🍇 🍓 🍒 🍑 🍍 🥝 🍅 🥑 🌽 🥕 🍞 🧀 🍳 🥞 🍔 🍟 🍕 🌭 🌮 🍜 🍣 🍦 🍩 🍪 🎂 🍰 🍫 🍬 🍿 ☕ 🍵 🥤 🧃',
  // знаки
  '✅ ❌ ❓ ❗ ⚠️ 🚫 ➕ ➖ ♻️ 🔞 🆗 🆒 🆕 🔝 ▶️ ⏸️ ⏭️ 🔁 🔀 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪'
].map(s => s.split(' '));
/* недавние: последние двадцать четыре */
const emoLast = () => libR('voxelify-emol', []).filter(x => typeof x === 'string');
/* окошко эмодзи у кнопки; она знает, в какое поле писать */
function emoOpen(btn) {
  const to = btn.dataset.emob,
    w = to === 'svt' ? 'sv' : to === 'chmsg' ? 'dm' : '',
    p = popOpen('emop', btn, tr('Emoji'));
  if (!p) return;
  const E = to === 'svt' || to === 'svtht' ? svEmo() : {},
    one = x => `<button type="button" data-emo="${esc(x)}">${esc(x)}</button>`,
    own = Object.entries(E)
      .filter(([, u]) => svSkOk(u))
      .map(([n, u]) => `<button type="button" data-emo=":${esc(n)}:" title=":${esc(n)}:"><img src="${u}" alt=":${esc(n)}:"></button>`),
    last = emoLast().filter(x => x[0] !== ':' || E[x.slice(1, -1)]),
    S = [
      ...(last.length
        ? [
            [
              ico('timer'),
              last.map(x => (x[0] === ':' ? own.find(h => h.includes(`data-emo="${esc(x)}"`)) || '' : one(x))).join('')
            ]
          ]
        : []),
      ...(own.length ? [[`<img src="${Object.values(E).find(svSkOk)}" alt="">`, own.join('')]] : []),
      ...EMOS.map(L => [L[0], L.map(one).join('')])
    ];
  p.innerHTML = `${pkTabs('emo', w)}<nav class="emon">${S.map(([i], k) => `<button type="button" data-emog="${k}">${i}</button>`).join('')}</nav><div class="emob">${S.map(([, h], k) => `<div data-emos="${k}">${h}</div>`).join('')}</div>`;
  popAt(p, btn, 340);
  p.onclick = e => {
    const g = e.target.closest('[data-emog]'),
      b = e.target.closest('[data-emo]');
    if (g) {
      const B = p.querySelector('.emob');
      B.scrollTop = p.querySelector(`[data-emos="${g.dataset.emog}"]`).offsetTop - B.offsetTop;
    } else if (b) {
      emoPut($(to), b.dataset.emo);
      libW('voxelify-emol', [b.dataset.emo, ...emoLast().filter(x => x !== b.dataset.emo)].slice(0, 24));
    }
  };
}
/* вставить эмодзи туда, где стоит курсор */
function emoPut(t, x) {
  if (!t) return;
  if (t.maxLength > 0 && t.value.length + x.length > t.maxLength) return;
  t.setRangeText(x, t.selectionStart, t.selectionEnd, 'end');
  t.dispatchEvent(new Event('input', { bubbles: true }));
  /* на телефоне клавиатура не выскакивает поверх окошка */
  if (matchMedia('(pointer:fine)').matches) t.focus();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-emob]');
  if (!b) return;
  e.preventDefault();
  emoOpen(b);
});

/* ================= #свои стикеры и GIF: лежат на устройстве, картинка едет внутри сообщения ================= */
const OWNMAX = 60,
  OWNS = {};
/* k: mystk — стикеры, mygif — гифки */
async function ownGet(k) {
  if (OWNS[k]) return OWNS[k];
  let L = null;
  try {
    L = db && (await req(db.transaction('blobs').objectStore('blobs').get(k)));
  } catch (e) {}
  return (OWNS[k] = (Array.isArray(L) ? L : []).filter(x => x && svSkOk(x.d)));
}
async function ownPut(k, L) {
  OWNS[k] = L;
  try {
    const t = db.transaction('blobs', 'readwrite');
    t.objectStore('blobs').put(L, k);
  } catch (e) {
    toast(tr('Couldn’t save on this device'));
  }
}
/* отправить свой стикер (k = own) или гифку (k = gif): w — личный чат dm или сервер sv */
const ownSend = (w, d, k) => (w === 'sv' ? svSend({ img: d, stk: k }) : msgSend({ ask: d, stk: k }));
/* добавить своё: выбрать файл, подогнать размер, запомнить */
function ownAdd(k, then) {
  stkFile(async d => {
    const L = await ownGet(k);
    if (L.length >= OWNMAX) {
      toast(trf('You can keep up to {n}', { n: OWNMAX }));
      return;
    }
    await ownPut(k, [{ id: svId(8), d }, ...L]);
    then();
  }, k === 'mygif');
}
const ownDel = async (k, id) => ownPut(k, (await ownGet(k)).filter(x => x.id !== id));
/* выбрать картинку и получить её готовой к отправке; gif — только живые */
function stkFile(cb, gif) {
  const f = document.createElement('input');
  f.type = 'file';
  f.accept = gif ? 'image/gif,image/webp' : 'image/*';
  f.onchange = async () => {
    const x = f.files[0];
    if (!x) return;
    toast(tr('Preparing the picture…'));
    const d = await stkData(x, gif ? 320 : 240).catch(() => '');
    if (svSkOk(d)) cb(d, x.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 24));
    else toast(tr('This picture can’t be used'));
  };
  f.click();
}
const blobUrl = b =>
  new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = no;
    r.readAsDataURL(b);
  });
/* живой файл, который и так влезает, не трогаем; большой GIF или WebP пережимаем по кадрам; обычную картинку уменьшаем */
async function stkData(f, side) {
  const live = /^image\/(gif|webp)$/.test(f.type);
  if (live && f.size <= SKSZ) return blobUrl(f);
  if (live) {
    const g = await gifSmall(f, side);
    if (g) return g;
  }
  const im = await createImageBitmap(f),
    c = document.createElement('canvas');
  for (let m = 320; m >= 80; m *= 0.7) {
    const k = Math.min(1, m / Math.max(im.width, im.height));
    c.width = Math.max(1, Math.round(im.width * k));
    c.height = Math.max(1, Math.round(im.height * k));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const d = c.toDataURL('image/webp', 0.9);
    if (d.length <= 400000) return d;
  }
  return '';
}

/* ================= #пережать GIF: меньше размер и кадров, общая палитра, одинаковые точки прозрачны ================= */
async function gifSmall(f, side) {
  if (!('ImageDecoder' in window)) return '';
  const buf = await f.arrayBuffer();
  /* каждый заход меньше прежнего, пока не влезет */
  for (const [k, fps] of [
    [1, 12],
    [0.8, 10],
    [0.62, 8],
    [0.48, 6],
    [0.36, 5]
  ]) {
    const F = await gifFrames(buf, f.type, Math.round(side * k), fps);
    if (!F || F.list.length < 2) return '';
    const out = gifMake(F);
    if (out.length <= SKSZ) return blobUrl(new Blob([out], { type: 'image/gif' }));
    await new Promise(r => setTimeout(r));
  }
  return '';
}
/* кадры нужного размера; лишние пропускаем, их время достаётся соседним. Длиннее восьми секунд не берём */
async function gifFrames(buf, type, side, fps) {
  const D = new ImageDecoder({ data: buf, type }),
    c = document.createElement('canvas'),
    x = c.getContext('2d', { willReadFrequently: true }),
    list = [];
  try {
    await D.tracks.ready;
    await D.completed;
    const n = D.tracks.selectedTrack.frameCount;
    let t = 0,
      next = 0;
    for (let i = 0; i < n && t < 8000; i++) {
      const { image: v } = await D.decode({ frameIndex: i }),
        ms = (v.duration || 100000) / 1000;
      if (!c.dataset.on) {
        const k = Math.min(1, side / Math.max(v.displayWidth, v.displayHeight));
        c.width = Math.max(1, Math.round(v.displayWidth * k));
        c.height = Math.max(1, Math.round(v.displayHeight * k));
        c.dataset.on = 1;
      }
      if (t >= next || !list.length) {
        x.clearRect(0, 0, c.width, c.height);
        x.drawImage(v, 0, 0, c.width, c.height);
        list.push({ p: x.getImageData(0, 0, c.width, c.height).data, ms: 0 });
        next = t + 1000 / fps - 5;
      }
      list[list.length - 1].ms += ms;
      t += ms;
      v.close();
    }
  } finally {
    D.close();
  }
  return { w: c.width, h: c.height, list };
}
/* палитра: делим коробку цветов пополам, пока не станет 255 */
function gifPal(list) {
  const H = new Uint32Array(32768);
  for (const f of list)
    for (let i = 0; i < f.p.length; i += 12) if (f.p[i + 3] > 127) H[((f.p[i] >> 3) << 10) | ((f.p[i + 1] >> 3) << 5) | (f.p[i + 2] >> 3)]++;
  const all = [];
  for (let i = 0; i < 32768; i++) if (H[i]) all.push(i);
  const ch = (v, a) => (v >> (10 - a * 5)) & 31,
    box = L => {
      let a = 0,
        w = -1,
        n = 0;
      for (let k = 0; k < 3; k++) {
        let lo = 31,
          hi = 0;
        for (const v of L) {
          const q = ch(v, k);
          if (q < lo) lo = q;
          if (q > hi) hi = q;
        }
        if (hi - lo > w) {
          w = hi - lo;
          a = k;
        }
      }
      for (const v of L) n += H[v];
      return { L, a, s: w * Math.sqrt(n), n };
    };
  const B = all.length ? [box(all)] : [];
  while (B.length < 255) {
    let k = -1;
    B.forEach((b, i) => {
      if (b.L.length > 1 && (k < 0 || b.s > B[k].s)) k = i;
    });
    if (k < 0) break;
    const b = B[k];
    b.L.sort((p, q) => ch(p, b.a) - ch(q, b.a));
    let s = 0,
      m = 0;
    while (m < b.L.length - 1 && s < b.n / 2) s += H[b.L[m++]];
    m = Math.max(1, m);
    B.splice(k, 1, box(b.L.slice(0, m)), box(b.L.slice(m)));
  }
  const pal = B.map(b => [0, 1, 2].map(a => Math.min(255, Math.round((b.L.reduce((s, v) => s + ch(v, a) * H[v], 0) / b.n) * 8.226)))),
    M = new Uint8Array(32768);
  B.forEach((b, i) => b.L.forEach(v => (M[v] = i + 1)));
  /* цвета, которых не было среди проверенных точек: ближайший из палитры */
  const near = v => {
    let best = 1,
      d = 1e9;
    pal.forEach((p, i) => {
      const q = (p[0] - ch(v, 0) * 8) ** 2 + (p[1] - ch(v, 1) * 8) ** 2 + (p[2] - ch(v, 2) * 8) ** 2;
      if (q < d) {
        d = q;
        best = i + 1;
      }
    });
    return best;
  };
  return { pal, at: v => M[v] || (M[v] = near(v)) };
}
/* собрать файл GIF; номер 0 — прозрачный */
function gifMake({ w, h, list }) {
  const P = gifPal(list),
    out = [],
    u16 = n => out.push(n & 255, (n >> 8) & 255),
    clear = list.some(f => {
      for (let i = 3; i < f.p.length; i += 4) if (f.p[i] < 128) return true;
      return false;
    });
  out.push(...[71, 73, 70, 56, 57, 97]);
  u16(w);
  u16(h);
  out.push(0xf7, 0, 0, 0, 0, 0);
  for (let i = 0; i < 255; i++) out.push(...(P.pal[i] || [0, 0, 0]));
  out.push(33, 255, 11, ...[...'NETSCAPE2.0'].map(x => x.charCodeAt(0)), 3, 1, 0, 0, 0);
  let was = null;
  for (const f of list) {
    const px = new Uint8Array(w * h);
    for (let i = 0, j = 0; i < px.length; i++, j += 4) {
      if (f.p[j + 3] < 128) continue;
      /* почти не изменилось с прошлого кадра: оставляем прозрачным, файл выходит меньше */
      if (!clear && was && Math.abs(f.p[j] - was[j]) + Math.abs(f.p[j + 1] - was[j + 1]) + Math.abs(f.p[j + 2] - was[j + 2]) < 18) {
        f.p[j] = was[j];
        f.p[j + 1] = was[j + 1];
        f.p[j + 2] = was[j + 2];
        continue;
      }
      px[i] = P.at(((f.p[j] >> 3) << 10) | ((f.p[j + 1] >> 3) << 5) | (f.p[j + 2] >> 3));
    }
    was = f.p;
    out.push(33, 249, 4, ((clear ? 2 : 1) << 2) | 1);
    u16(Math.max(2, Math.round(f.ms / 10)));
    out.push(0, 0, 44, 0, 0, 0, 0);
    u16(w);
    u16(h);
    out.push(0, 8);
    gifLzw(px, out);
  }
  out.push(59);
  return new Uint8Array(out);
}
/* сжатие LZW, как велит формат GIF */
function gifLzw(px, out) {
  let D = new Map(),
    size = 9,
    next = 258,
    acc = 0,
    bits = 0,
    blk = [];
  const byte = b => {
      blk.push(b);
      if (blk.length === 255) {
        out.push(255);
        for (const q of blk) out.push(q);
        blk = [];
      }
    },
    put = c => {
      acc |= c << bits;
      bits += size;
      while (bits >= 8) {
        byte(acc & 255);
        acc >>>= 8;
        bits -= 8;
      }
    };
  put(256);
  let cur = px[0];
  for (let i = 1; i < px.length; i++) {
    const k = (cur << 8) | px[i],
      v = D.get(k);
    if (v !== undefined) {
      cur = v;
      continue;
    }
    put(cur);
    if (next < 4096) {
      if (next === 1 << size && size < 12) size++;
      D.set(k, next++);
    } else {
      put(256);
      D = new Map();
      size = 9;
      next = 258;
    }
    cur = px[i];
  }
  put(cur);
  put(257);
  if (bits > 0) byte(acc & 255);
  if (blk.length) out.push(blk.length, ...blk);
  out.push(0);
}

/* ================= #окошко стикеров: мои и стикеры сервера ================= */
const stkBtn = (x, a, del) =>
  `<span class="svskw"><button type="button" class="svskb" ${a} aria-label="${esc(x.n || tr('Sticker'))}" title="${esc(x.n || '')}"><img src="${x.d}" alt="" loading="lazy"></button>${del ? `<button type="button" class="stkx" ${del} aria-label="${esc(tr('Delete'))}">${ico('x')}</button>` : ''}</span>`;
const stkPlus = (a, l) =>
  `<button type="button" class="svskb add" ${a} aria-label="${esc(l)}" title="${esc(l)}">${ico('plus')}</button>`;
/* встроенные стикеры Voxelify: в сообщение уходит только имя рисунка. Закрытые (за медаль или статус) не показываются */
const stkVx = () =>
  Object.keys(STKR).filter(k => /^vxh?_/.test(k) && unlocked('stk', k));
/* w: dm — личный чат (мои и наборы всех моих серверов), sv — сервер или группа (мои и набор этого сервера) */
async function stkPick(btn, w) {
  const p = popOpen('stkp', btn, tr('Stickers'));
  if (!p) return;
  const s = SV.sid,
    group = w === 'sv' && (svD(s) || {}).g,
    draw = async () => {
      const my = await ownGet('mystk'),
        G =
          w === 'sv'
            ? group
              ? []
              : [[s, await svSkList(s)]]
            : (
                await Promise.all(
                  (SV.my || [])
                    .filter(x => svD(x) && !svD(x).g)
                    .slice(0, 10)
                    .map(async x => [x, await svSkList(x)])
                )
              ).filter(([, L]) => L.length),
        may = w === 'sv' && !group && svSkMay(s);
      p.innerHTML =
        pkTabs('stk', w) +
        `<div class="svskp"><b>${esc(tr('My stickers'))}</b><div class="svskg">${stkPlus('data-sown', tr('Add a sticker'))}${my.map(x => stkBtn(x, `data-smy="${esc(x.id)}"`, `data-smx="${esc(x.id)}"`)).join('')}</div>${G.filter(
          ([, L]) => L.length || may
        )
          .map(
            ([x, L]) =>
              `<b>${esc(svD(x).n || tr('Server stickers'))}</b><div class="svskg">${may && L.length < SKMAX ? stkPlus('data-ssv', tr('Add a sticker')) : ''}${L.map(k => stkBtn(k, `data-ssk="${esc(x + '/' + k.id)}"`, may ? `data-ssx="${esc(k.id)}"` : '')).join('')}</div>`
          )
          .join('')}<b>Voxelify</b><div class="svskg">${stkVx()
          .map(k => `<button type="button" class="svskb" data-svx="${k}" aria-label="${esc(tr('Sticker'))}">${STKR[k]}</button>`)
          .join('')}</div></div>`;
      popAt(p, btn, 340);
    };
  p.innerHTML = '';
  p.onclick = async e => {
    const g = q => e.target.closest(q);
    let b;
    if (g('[data-sown]')) ownAdd('mystk', () => (p.hidden ? 0 : draw()));
    else if (g('[data-ssv]')) {
      p.hidden = true;
      svSkAdd();
    } else if ((b = g('[data-smx]'))) {
      await ownDel('mystk', b.dataset.smx);
      draw();
    } else if ((b = g('[data-ssx]'))) {
      p.hidden = true;
      const id = b.dataset.ssx;
      ask('Delete this sticker from the server?', () => svSkDel(s, id), 'Delete', true);
    } else if ((b = g('[data-smy]'))) {
      const x = (await ownGet('mystk')).find(q => q.id === b.dataset.smy);
      p.hidden = true;
      if (x) ownSend(w, x.d, 'own');
    } else if ((b = g('[data-svx]'))) {
      p.hidden = true;
      w === 'sv' ? svSend({ stk: b.dataset.svx }) : msgSend({ stk: b.dataset.svx });
    } else if ((b = g('[data-ssk]'))) {
      const [sid, id] = b.dataset.ssk.split('/'),
        x = (SV.sk[sid] || {})[id];
      p.hidden = true;
      if (w === 'sv') svSend({ sk: id });
      else if (x && svSkOk(x.d)) msgSend({ ask: x.d, stk: 'own' });
    }
  };
  await draw();
}

/* #градиенты значков. У всех копий значка градиент называется одинаково, и браузер берёт первый на странице. Если он оказался в закрытом меню,
   заливка пропадала у всех остальных. Поэтому в самом начале страницы лежит по одному экземпляру, и он никогда не скрывается */
{
  const by = new Map(),
    e = document.createElement('div');
  for (const x of [...Object.values(IC), ...Object.values(STKR), TGSVG])
    for (const d of String(x).matchAll(/<(linearGradient|radialGradient|clipPath) id="([^"]+)"[\s\S]*?<\/\1>/g)) by.set(d[2], d[0]);
  e.innerHTML = `<svg id="vxgrad" width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true"><defs>${[...by.values()].join('')}</defs></svg>`;
  document.body.prepend(e.firstChild);
}
