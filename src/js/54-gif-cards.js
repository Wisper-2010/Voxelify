/* ─── Чужой экран вблизи, GIF, трек картинкой, напоминания, статистика ─── */
/* #чужой экран вблизи: колесо приближает место под мышью, нажатие колеса — 2× и обратно, левая кнопка двигает картинку. Работает в голосовых каналах, звонках и комнатах */
const VZ = new WeakMap(),
  VZSEL = '#svsg video,#callui video,.rmstage video';
function vzSet(v, z, mx, my) {
  const st = VZ.get(v) || { z: 1, x: 0, y: 0 },
    b = v.parentElement.getBoundingClientRect(),
    w = b.width,
    h = b.height;
  z = Math.max(1, Math.min(6, z));
  if (mx == null) {
    mx = w / 2;
    my = h / 2;
  }
  const k = z / st.z;
  let x = mx - (mx - st.x) * k,
    y = my - (my - st.y) * k;
  x = Math.min(0, Math.max(w - w * z, x));
  y = Math.min(0, Math.max(h - h * z, y));
  if (z <= 1.001) {
    z = 1;
    x = 0;
    y = 0;
  }
  const n = { z, x, y };
  VZ.set(v, n);
  v.style.transformOrigin = '0 0';
  v.style.transform = z > 1 ? `translate(${x}px,${y}px) scale(${z})` : '';
  v.parentElement.classList.toggle('vzon', z > 1);
  vzTag(v, z);
}
function vzTag(v, z) {
  const p = v.parentElement;
  let t = p.querySelector(':scope>.vztag');
  if (!t) {
    p.insertAdjacentHTML('beforeend', '<span class="vztag" aria-live="polite"></span>');
    t = p.querySelector(':scope>.vztag');
  }
  t.textContent = Math.round(z * 100) + '%';
  t.classList.add('on');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('on'), z > 1 ? 1400 : 600);
}
/* приблизить чужой экран в точке под мышью */
const vzAt = e => {
  const v = e.target.closest && e.target.closest(VZSEL);
  if (!v || !v.parentElement) return null;
  /* в голосовом канале только экран или картинка, открытая крупно, чтобы колесо прокручивало камеры */
  if (v.closest('#svsg') && !v.parentElement.querySelector('.svsci') && !v.parentElement.classList.contains('big')) return null;
  const b = v.parentElement.getBoundingClientRect();
  return { v, mx: e.clientX - b.left, my: e.clientY - b.top };
};
document.addEventListener(
  'wheel',
  e => {
    const a = vzAt(e);
    if (!a) return;
    const z = (VZ.get(a.v) || { z: 1 }).z;
    if (z <= 1 && e.deltaY > 0) return;
    e.preventDefault();
    vzSet(a.v, z * Math.pow(1.0015, -e.deltaY), a.mx, a.my);
  },
  { passive: false }
);
document.addEventListener('mousedown', e => {
  if (e.button !== 1) return;
  const a = vzAt(e);
  if (!a) return;
  e.preventDefault();
  const z = (VZ.get(a.v) || { z: 1 }).z;
  vzSet(a.v, z > 1 ? 1 : 2, a.mx, a.my);
});
document.addEventListener('auxclick', e => {
  if (e.button === 1 && vzAt(e)) e.preventDefault();
});
let VZD = null;
document.addEventListener(
  'pointerdown',
  e => {
    if (e.button !== 0 || e.pointerType !== 'mouse') return;
    const a = vzAt(e);
    if (!a) return;
    const s = VZ.get(a.v);
    if (!s || s.z <= 1) return;
    VZD = { v: a.v, x0: e.clientX, y0: e.clientY, sx: s.x, sy: s.y, mv: 0 };
    e.preventDefault();
  },
  true
);
addEventListener('pointermove', e => {
  if (!VZD) return;
  const d = VZD,
    s = VZ.get(d.v);
  if (!s) return;
  const dx = e.clientX - d.x0,
    dy = e.clientY - d.y0;
  if (Math.abs(dx) + Math.abs(dy) > 4) d.mv = 1;
  const b = d.v.parentElement.getBoundingClientRect();
  s.x = Math.min(0, Math.max(b.width - b.width * s.z, d.sx + dx));
  s.y = Math.min(0, Math.max(b.height - b.height * s.z, d.sy + dy));
  d.v.style.transform = `translate(${s.x}px,${s.y}px) scale(${s.z})`;
});
addEventListener('pointerup', () => {
  if (!VZD) return;
  const mv = VZD.mv;
  VZD = null;
  if (mv) {
    const k = e => {
      e.stopPropagation();
      e.preventDefault();
    };
    document.addEventListener('click', k, { capture: true, once: true });
    setTimeout(() => document.removeEventListener('click', k, true), 50);
  }
});
/* новая картинка или другой размер начинают снова с целого экрана */
addEventListener('resize', () =>
  document.querySelectorAll(VZSEL).forEach(v => {
    if ((VZ.get(v) || { z: 1 }).z > 1) vzSet(v, 1);
  })
);
/* #GIF: поиск (GIPHY или Tenor через наш воркер), отправка, любимые на этом устройстве */
const GIFRX = /^https:\/\/(media\d*\.giphy\.com|i\.giphy\.com|media\.tenor\.com)\/[\w./-]+$/;
const gifOn = () => {
  try {
    return !!AUTH3().worker && !!(JSON.parse(localStorage.getItem('voxelify-wkc') || '{}') || {}).gif;
  } catch (e) {
    return false;
  }
};
const gifSaved = () => libR('voxelify-gifs', []).filter(x => x && GIFRX.test(x.u));
function gifSave(g) {
  let L = gifSaved();
  const i = L.findIndex(x => x.u === g.u);
  if (i >= 0) {
    L.splice(i, 1);
    toast(tr('Removed from saved GIFs'));
  } else {
    L.unshift({ u: g.u, p: g.p || g.u, w: +g.w || 0, h: +g.h || 0 });
    L = L.slice(0, 100);
    toast(tr('GIF saved'));
  }
  libW('voxelify-gifs', L);
  const P = $('gifp');
  if (P && !P.hidden && GIFS.q === '') gifDraw();
}
/* ссылка со страницы GIPHY или прямая ссылка на картинку: такую GIF можно отправить и без поиска */
const gifLink = q => {
  const u = q.split('?')[0],
    g = u.match(/^https:\/\/(?:www\.)?giphy\.com\/gifs\/(?:[\w-]*-)?([A-Za-z0-9]{6,40})\/?$/);
  return g ? `https://media.giphy.com/media/${g[1]}/giphy.gif` : GIFRX.test(u) ? u : '';
};
const GIFS = { q: '', r: [], next: '', busy: 0, w: '', seq: 0 };
/* найти GIF */
async function gifLoad(more) {
  const q = GIFS.q,
    seq = ++GIFS.seq,
    link = gifLink(q);
  if (!more) {
    GIFS.r = link ? [{ u: link, p: link }] : [];
    GIFS.next = '';
  }
  if (link || !gifOn()) {
    GIFS.busy = 0;
    gifDraw();
    return;
  }
  GIFS.busy = 1;
  gifDraw();
  try {
    const r = await fetch(
      AUTH3().worker.replace(/\/$/, '') +
        '/gif?q=' +
        encodeURIComponent(q) +
        '&lang=' +
        encodeURIComponent(cfg.lang || 'en') +
        (more && GIFS.next ? '&pos=' + encodeURIComponent(GIFS.next) : ''),
      { signal: AbortSignal.timeout(8000) }
    );
    if (seq !== GIFS.seq) return;
    const j = r.ok ? await r.json() : { r: [] };
    GIFS.r = [...GIFS.r, ...(j.r || []).filter(x => GIFRX.test(x.u))];
    GIFS.next = j.next || '';
  } catch (e) {
    if (seq === GIFS.seq) toast(tr('Couldn’t reach the GIF search'));
  }
  if (seq === GIFS.seq) {
    GIFS.busy = 0;
    gifDraw();
  }
}
const gifTile = (g, i, src) =>
  `<button class="gift" data-gi="${i}" data-gs="${src}" style="aspect-ratio:${g.w && g.h ? (g.w / g.h).toFixed(3) : '1'}"><img src="${esc(g.p || g.u)}" alt="" loading="lazy"><i class="gifst${gifSaved().some(x => x.u === g.u) ? ' on' : ''}" data-gst="1" title="${esc(tr('Save GIF'))}">★</i></button>`;
/* окно GIF */
async function gifDraw() {
  const P = $('gifp');
  if (!P || P.hidden) return;
  const B = P.querySelector('.gifb');
  if (!B) return;
  const S = gifSaved(),
    my = await ownGet('mygif'),
    on = gifOn();
  P.querySelector('.gift0').innerHTML = pkTabs('gif', GIFS.w);
  B.innerHTML =
    (GIFS.q === ''
      ? `<b>${esc(tr('My GIFs'))}</b><div class="svskg gifmy">${stkPlus('data-gown', tr('Add a GIF'))}${my.map(x => stkBtn(x, `data-gmy="${esc(x.id)}"`, `data-gmx="${esc(x.id)}"`)).join('')}</div>`
      : '') +
    (GIFS.q === '' && S.length
      ? `<b>${esc(tr('Saved GIFs'))}</b><div class="gifg">${S.map((g, i) => gifTile(g, i, 's')).join('')}</div>${on ? `<b>${esc(tr('Popular'))}</b>` : ''}`
      : '') +
    `<div class="gifg">${GIFS.r.map((g, i) => gifTile(g, i, 'r')).join('')}</div>` +
    (GIFS.busy
      ? '<p class="hint">…</p>'
      : !GIFS.r.length && (on || GIFS.q)
        ? `<p class="hint">${esc(tr('Nothing found'))}</p>`
        : GIFS.next
          ? `<button class="tg gifmore" data-gmore="1">${esc(tr('More'))}</button>`
          : '') +
    (on ? `<small class="hint gifby">${esc(tr('GIFs come from GIPHY or Tenor'))}</small>` : '');
}
/* w: sv — сервер или группа, dm — личный чат */
function gifOpen(btn, w) {
  let P = $('gifp');
  if (!P) {
    document.body.insertAdjacentHTML(
      'beforeend',
      `<div id="gifp" role="dialog" aria-label="GIF" hidden><div class="gift0"></div><div class="gifh"><input id="gifq" class="num txt" type="search" maxlength="60" autocomplete="off"><button class="g" id="gifx">${ico('x')}</button></div><div class="gifb"></div></div>`
    );
    P = $('gifp');
    let tm = 0;
    $('gifq').addEventListener('input', () => {
      clearTimeout(tm);
      tm = setTimeout(() => {
        GIFS.q = $('gifq').value.trim();
        gifLoad(false);
      }, 350);
    });
    $('gifx').onclick = () => {
      P.hidden = true;
    };
    P.addEventListener('click', async e => {
      const own = e.target.closest('[data-gown]'),
        x = e.target.closest('[data-gmx]'),
        y = e.target.closest('[data-gmy]');
      if (own) ownAdd('mygif', gifDraw);
      else if (x) {
        await ownDel('mygif', x.dataset.gmx);
        gifDraw();
      } else if (y) {
        const g = (await ownGet('mygif')).find(q => q.id === y.dataset.gmy);
        P.hidden = true;
        if (g) ownSend(GIFS.w, g.d, 'gif');
      }
      const m = e.target.closest('[data-gmore]');
      if (m) {
        gifLoad(true);
        return;
      }
      const t = e.target.closest('.gift');
      if (!t) return;
      const g = (t.dataset.gs === 's' ? gifSaved() : GIFS.r)[+t.dataset.gi];
      if (!g) return;
      if (e.target.closest('[data-gst]')) {
        gifSave(g);
        e.target.closest('[data-gst]').classList.toggle('on');
        return;
      }
      P.hidden = true;
      GIFS.w === 'sv' ? svSend({ gif: g.u }) : msgSend({ gif: g.u });
    });
    document.addEventListener(
      'pointerdown',
      e => {
        if (!P.hidden && !P.contains(e.target) && !e.target.closest('[data-gifopen],[data-emob]')) P.hidden = true;
      },
      true
    );
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !P.hidden) P.hidden = true;
    });
  }
  GIFS.w = w;
  $('gifq').placeholder = tr(gifOn() ? 'Search GIFs' : 'GIPHY link');
  P.hidden = false;
  const r = btn.getBoundingClientRect(),
    pw = Math.min(380, innerWidth - 16);
  P.style.width = pw + 'px';
  P.style.left = popX(r, pw) + 'px';
  P.style.height = Math.min(460, r.top - 16) + 'px';
  P.style.top = Math.max(8, r.top - Math.min(460, r.top - 16) - 8) + 'px';
  if (!GIFS.r.length || GIFS.q !== $('gifq').value.trim()) {
    GIFS.q = $('gifq').value.trim();
    gifLoad(false);
  } else gifDraw();
  if (matchMedia('(pointer:fine)').matches) setTimeout(() => $('gifq').focus(), 30);
}
/* кнопка GIF рядом с наклейками, на серверах и в личных чатах */
{
  const add = (id, nid, w) => {
    const b = $(id);
    if (!b || $(nid)) return;
    b.insertAdjacentHTML(
      'afterend',
      `<button class="g gifbtn" id="${nid}" data-gifopen="1" aria-label="GIF" title="GIF">GIF</button>`
    );
    $(nid).onclick = e => {
      e.stopPropagation();
      const P = $('gifp');
      if (P && !P.hidden) {
        P.hidden = true;
        return;
      }
      gifOpen($(nid), w);
    };
  };
  add('svstk', 'svgif', 'sv');
  add('chstk', 'chgif', 'dm');
}
/* GIF в сообщении: сама картинка и звезда, чтобы сохранить */
const gifMsg = u =>
  `<span class="chgifm"><img src="${esc(u)}" alt="GIF" loading="lazy"><button class="g gifsv${gifSaved().some(x => x.u === u) ? ' on' : ''}" data-gifsv="${esc(u)}" aria-label="${esc(tr('Save GIF'))}" title="${esc(tr('Save GIF'))}">★</button></span>`;
/* GIF */
function svMsgsGifs() {
  const L = $('svl');
  if (!L) return;
  for (const m of SV.msgs) {
    if (!m.gif || !GIFRX.test(m.gif)) continue;
    const el = L.querySelector(`[data-m="${CSS.escape(m.id)}"]`),
      tx = el && el.querySelector('.svtx');
    if (tx) tx.outerHTML = gifMsg(m.gif);
  }
}
/* GIF */
function msgsGifs() {
  const box = $('chm');
  if (!box) return;
  for (const m of SOC.msgs || []) {
    if (!m.gif || !GIFRX.test(m.gif)) continue;
    const el = box.querySelector(`[data-mid="${CSS.escape(m.id)}"]`),
      tx = el && el.querySelector('.chtx');
    if (!tx) continue;
    el.classList.add('bare');
    tx.outerHTML = gifMsg(m.gif);
  }
}
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-gifsv]');
    if (!b) return;
    e.stopPropagation();
    const u = b.dataset.gifsv;
    if (!GIFRX.test(u)) return;
    const img = b.parentElement.querySelector('img');
    gifSave({ u, p: u, w: img && img.naturalWidth, h: img && img.naturalHeight });
    b.classList.toggle('on');
  },
  true
);
/* #одно маленькое окно для новых функций ниже */
vxDlg('vxq2', 'Voxelify', '');
function vxq2Open(t, h, wide) {
  const D = $('vxq2');
  D.querySelector('h2').textContent = tr(t);
  D.querySelector('.vxs').classList.toggle('w', !!wide);
  const B = $('vxq2b');
  B.onclick = B.oninput = B.onchange = null;
  B.innerHTML = h || '';
  showAnim(D);
  return D;
}

/* #трек картинкой: карточка 1080×1920 для историй и мессенджеров */
const tcardImg = src =>
  new Promise(r => {
    if (!src) return r(null);
    const i = new Image();
    if (/^https?:/i.test(src) && !src.startsWith(location.origin)) i.crossOrigin = 'anonymous';
    i.onload = () => r(i);
    i.onerror = () => r(null);
    i.src = src;
  });
function tcardRR(x, X, Y, w, h, r) {
  x.beginPath();
  x.moveTo(X + r, Y);
  x.arcTo(X + w, Y, X + w, Y + h, r);
  x.arcTo(X + w, Y + h, X, Y + h, r);
  x.arcTo(X, Y + h, X, Y, r);
  x.arcTo(X, Y, X + w, Y, r);
  x.closePath();
}
/* строки по ширине; последняя кончается на …, если текст длиннее */
function tcardLines(x, s, w, n) {
  const L = [];
  let l = '';
  for (const p of String(s || '')
    .split(/\s+/)
    .filter(Boolean)) {
    const t = l ? l + ' ' + p : p;
    if (!l || x.measureText(t).width <= w) l = t;
    else {
      L.push(l);
      l = p;
    }
  }
  if (l) L.push(l);
  const cut = q => {
    while (q.length > 1 && x.measureText(q + '…').width > w) q = q.slice(0, -1);
    return q + '…';
  };
  const R = L.slice(0, n).map(q => (x.measureText(q).width > w ? cut(q) : q));
  if (L.length > n) R[n - 1] = cut(R[n - 1].replace(/…$/, ''));
  return R;
}
/* нет обложки: пластинка в цвете акцента */
function tcardVinyl(x, X, Y, S, acc) {
  const g = x.createLinearGradient(X, Y, X + S, Y + S);
  g.addColorStop(0, acc);
  g.addColorStop(1, '#1a0b2e');
  x.fillStyle = g;
  x.fillRect(X, Y, S, S);
  const cx = X + S / 2,
    cy = Y + S / 2,
    R = S * 0.4;
  x.fillStyle = '#0b0612';
  x.beginPath();
  x.arc(cx, cy, R, 0, 7);
  x.fill();
  x.strokeStyle = 'rgba(255,255,255,.07)';
  x.lineWidth = 2;
  for (let r = R * 0.42; r < R; r += R / 14) {
    x.beginPath();
    x.arc(cx, cy, r, 0, 7);
    x.stroke();
  }
  x.fillStyle = acc;
  x.beginPath();
  x.arc(cx, cy, R * 0.34, 0, 7);
  x.fill();
  x.fillStyle = '#0b0612';
  x.beginPath();
  x.arc(cx, cy, R * 0.05, 0, 7);
  x.fill();
}
/* нарисовать карточку трека 1080×1920 */
async function tcardMake(t) {
  const W = 1080,
    H = 1920,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d'),
    F = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  const acc = (getComputedStyle(document.documentElement).getPropertyValue('--acc') || '').trim() || '#a855f7',
    im = await tcardImg(t.cover),
    logo = await tcardImg('icon-192.png');
  x.fillStyle = '#0d0718';
  x.fillRect(0, 0, W, H);
  if (im) {
    const s = document.createElement('canvas');
    s.width = 18;
    s.height = 32;
    const y = s.getContext('2d'),
      k = Math.max(18 / im.width, 32 / im.height);
    y.drawImage(im, (18 - im.width * k) / 2, (32 - im.height * k) / 2, im.width * k, im.height * k);
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    x.drawImage(s, -60, -60, W + 120, H + 120);
  } else {
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, acc);
    g.addColorStop(1, '#120624');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
  }
  let g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(8,4,20,.30)');
  g.addColorStop(0.5, 'rgba(8,4,20,.42)');
  g.addColorStop(1, 'rgba(8,4,20,.90)');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  const S = 800,
    X = (W - S) / 2,
    Y = 330;
  x.textAlign = 'center';
  x.fillStyle = 'rgba(255,255,255,.8)';
  x.font = `600 40px ${F}`;
  x.fillText(tr('Now playing'), W / 2, Y - 80);
  x.save();
  x.shadowColor = acc;
  x.shadowBlur = 110;
  x.fillStyle = '#000';
  tcardRR(x, X, Y, S, S, 56);
  x.fill();
  x.restore();
  x.save();
  tcardRR(x, X, Y, S, S, 56);
  x.clip();
  if (im) {
    const k = Math.max(S / im.width, S / im.height);
    x.drawImage(im, X + (S - im.width * k) / 2, Y + (S - im.height * k) / 2, im.width * k, im.height * k);
  } else tcardVinyl(x, X, Y, S, acc);
  x.restore();
  let y = Y + S + 140;
  x.fillStyle = '#fff';
  x.font = `800 76px ${F}`;
  for (const l of tcardLines(x, t.name || t.title || '', W - 160, 2)) {
    x.fillText(l, W / 2, y);
    y += 92;
  }
  x.font = `500 48px ${F}`;
  x.fillStyle = 'rgba(255,255,255,.72)';
  for (const l of tcardLines(x, t.artist || '', W - 200, 1)) x.fillText(l, W / 2, y + 6);
  /* маленький эквалайзер в цвете акцента */
  x.fillStyle = acc;
  const bw = 14,
    gap = 10,
    n = 9,
    bx0 = W / 2 - (n * bw + (n - 1) * gap) / 2,
    by = y + 90;
  for (let i = 0; i < n; i++) {
    const h = 18 + Math.round(46 * Math.abs(Math.sin(i * 1.7 + 0.6)));
    tcardRR(x, bx0 + i * (bw + gap), by - h, bw, h, 7);
    x.fill();
  }
  x.font = `800 56px ${F}`;
  const bt = 'Voxelify',
    tw = x.measureText(bt).width,
    lg = 76,
    bx = W / 2 - (tw + lg + 22) / 2,
    bl = H - 150;
  if (logo) {
    x.save();
    tcardRR(x, bx, bl - lg + 16, lg, lg, 20);
    x.clip();
    x.drawImage(logo, bx, bl - lg + 16, lg, lg);
    x.restore();
  }
  x.textAlign = 'left';
  x.fillStyle = '#fff';
  x.fillText(bt, bx + lg + 22, bl);
  return c;
}
async function tcardOpen(t) {
  if (!t) return;
  vxq2Open('Track card', '<div class="tcard"><div class="tgwait"><span class="spin"></span></div></div>');
  let b = null;
  try {
    const c = await tcardMake(t);
    b = await new Promise(r => c.toBlob(r, 'image/png'));
  } catch (e) {
    b = null;
  }
  if (!b) {
    vxHide('vxq2');
    toast(tr('Couldn’t make the picture'));
    return;
  }
  const u = URL.createObjectURL(b),
    nm =
      'voxelify-' +
      (String(t.name || t.title || 'track')
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40) || 'track') +
      '.png',
    f = new File([b], nm, { type: 'image/png' });
  let sh = false;
  try {
    sh = !!(navigator.canShare && navigator.canShare({ files: [f] }));
  } catch (e) {}
  $('vxq2b').innerHTML =
    `<div class="tcard"><img src="${u}" alt=""></div><div class="set-actions">${sh ? `<button class="cancel" id="tcsh">${ico('share')} ${esc(tr('Share'))}</button>` : ''}<button id="tcdl">${ico('dl')} ${esc(tr('Save picture'))}</button></div>`;
  $('tcdl').onclick = () => {
    const a = document.createElement('a');
    a.href = u;
    a.download = nm;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast(tr('Saved'));
  };
  if (sh)
    $('tcsh').onclick = async () => {
      try {
        await navigator.share({ files: [f], title: t.name || t.title || 'Voxelify' });
      } catch (e) {}
    };
  $('vxq2').addEventListener('vxclose', () => setTimeout(() => URL.revokeObjectURL(u), 2000), { once: true });
}
/* пункт «Карточка трека» для всех меню трека */
const cardItem = t => ({ ic: 'image', l: tr('Track card'), f: () => tcardOpen(t) });
/* #«Напомнить» о сообщении: хранится на устройстве, появляется в выбранное время */
const RMDK = 'voxelify-rmd',
  RMDQ = [];
const rmdL = () => {
    const a = libR(RMDK, []);
    return Array.isArray(a) ? a : [];
  },
  rmdW = a => libW(RMDK, a.slice(-50));
const RMDT = [
  ['In 20 minutes', 12e5],
  ['In 1 hour', 36e5],
  ['In 3 hours', 108e5],
  ['Tomorrow morning', -1]
];
function rmdAt(ms) {
  if (ms > 0) return Date.now() + ms;
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(9, 0, 0, 0);
  return d.getTime();
}
const rmdTxt = m =>
  String(
    splMask(m.text) ||
      (m.img && !m.stk
        ? '[' + tr('Photo') + ']'
        : m.voice
          ? '[' + tr('Voice message') + ']'
          : m.gif || m.stk === 'gif'
            ? 'GIF'
            : m.stk || m.sk || m.ask
              ? '[' + tr('Sticker') + ']'
              : m.file
                ? '[' + tr('File') + ']'
                : '')
  ).slice(0, 300);
function rmdNew(o) {
  vxq2Open(
    'Remind me',
    `<p class="hint">${esc(tr('A reminder about this message will pop up on this device.'))}</p><blockquote class="rmdq">${o.who ? `<b>${esc(o.who)}</b>` : ''}<span>${esc(o.text || '…')}</span></blockquote><div class="rb wrap rmdb">${RMDT.map(([l], i) => `<button class="tg" data-rmdt="${i}">${ico('alarm')} ${esc(tr(l))}</button>`).join('')}</div><label class="fld"><span>${esc(tr('Or pick a time'))}</span><input id="rmdw" type="datetime-local" class="num txt" min="${svLatDl(Date.now() + 6e4)}"></label><div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Cancel'))}</button><button id="rmdok">${esc(tr('Remind'))}</button></div>`
  );
  const go = when => {
    if (!(when > Date.now() + 30000)) {
      toast(tr('Pick a time in the future'));
      return;
    }
    const a = rmdL();
    a.push({ ...o, id: svId(8), when });
    rmdW(a);
    vxHide('vxq2');
    toast(trf('I’ll remind you {t}', { t: svLatWhen(when) }));
    if ('Notification' in window && Notification.permission === 'default')
      try {
        Notification.requestPermission();
      } catch (e) {}
  };
  $('vxq2b').onclick = e => {
    const b = e.target.closest('[data-rmdt]');
    if (b) go(rmdAt(RMDT[+b.dataset.rmdt][1]));
  };
  $('rmdok').onclick = () => {
    const v = $('rmdw').value;
    if (!v) {
      toast(tr('Pick a time in the future'));
      return;
    }
    go(new Date(v).getTime());
  };
}
/* наступившие ждут в очереди и показываются по одному; пропущенное — при следующем открытии */
function rmdTick() {
  const a = rmdL(),
    now = Date.now(),
    due = a.filter(x => x && x.when <= now);
  if (due.length) {
    rmdW(a.filter(x => x && x.when > now));
    RMDQ.push(...due);
  }
  rmdShow();
}
function rmdShow() {
  if (!RMDQ.length || !$('vxq2').hidden) return;
  const x = RMDQ.shift();
  if ('Notification' in window && Notification.permission === 'granted' && document.hidden)
    try {
      new Notification('Voxelify', {
        body: tr('Reminder') + ': ' + String(x.text || '').slice(0, 140),
        icon: 'icon-192.png',
        tag: 'vxrmd' + x.id
      }).onclick = () => focus();
    } catch (e) {}
  vxq2Open(
    'Reminder',
    `${x.where ? `<p class="hint">${esc(x.where)}</p>` : ''}<blockquote class="rmdq">${x.who ? `<b>${esc(x.who)}</b>` : ''}<span>${esc(x.text || '…')}</span></blockquote><div class="set-actions"><button class="cancel" id="rmdsn">${ico('alarm')} ${esc(tr('In 20 minutes'))}</button><button id="rmdgo">${esc(tr('Open'))}</button></div>`
  );
  $('rmdgo').onclick = () => {
    vxHide('vxq2');
    if (x.k === 'sv' && x.sid) svOpen(x.sid, x.c);
    else if (x.u) chatsOpen(x.u);
  };
  $('rmdsn').onclick = () => {
    const a = rmdL();
    a.push({ ...x, when: Date.now() + 12e5 });
    rmdW(a);
    vxHide('vxq2');
  };
  $('vxq2').addEventListener('vxclose', () => setTimeout(rmdShow, 400), { once: true });
}
setInterval(rmdTick, 20000);
setTimeout(rmdTick, 6000);
/* пункт меню: сообщения сервера (и ⋯, и правая кнопка идут сюда) и личные чаты */
/* «Напомнить» о сообщении сервера. Место запоминается сразу, окно откроется по нажатию */
function svRmdFn(m) {
  const s = SV.sid,
    c = SV.cid,
    d = svD(s) || {},
    ch = (d.ch || {})[c] || {};
  return () =>
    rmdNew({
      k: 'sv',
      sid: s,
      c,
      mid: m.id,
      text: rmdTxt(m),
      who: /^hk:/.test(m.from || '') ? '' : svU(m.from).name || '',
      where: (d.g ? '' : (d.n || '') + ' · ') + '#' + (ch.n || '')
    });
}
/* #статистика сервера для владельца и админов: сообщения в день, активные люди, занятые каналы, время в голосе. Каждое приложение считает своё и добавляет раз в минуту (одна запись, а не по одной на сообщение) */
const SSTQ = {};
let SSTV = null;
const sstDay = (t = Date.now()) => {
  const d = new Date(t);
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
};
function sstAdd(s, c, k, n) {
  const d = svD(s);
  if (!s || !c || !SV.uid || !n || !d || d.g) return;
  const q = (SSTQ[s + '|' + c + '|' + sstDay()] = SSTQ[s + '|' + c + '|' + sstDay()] || { n: 0, v: 0 });
  q[k] += n;
}
async function sstFlush() {
  if (!FB || !SV.uid) return;
  const inc = firebase.firestore.FieldValue.increment;
  for (const k of Object.keys(SSTQ)) {
    const q = SSTQ[k];
    delete SSTQ[k];
    const [s, c, d] = k.split('|'),
      o = { d: +d, c };
    if (q.n) {
      o.n = inc(Math.min(q.n, 200));
      o.u = { [SV.uid]: inc(Math.min(q.n, 200)) };
    }
    if (q.v) o.v = { [SV.uid]: inc(Math.min(q.v, 600)) };
    try {
      await svRef(s)
        .collection('stat')
        .doc(d + '_' + c)
        .set(o, { merge: true });
    } catch (e) {}
  }
}
function sstVoice(end) {
  if (!SSTV) return;
  const m = Math.floor((Date.now() - SSTV.at) / 6e4);
  if (m > 0) {
    sstAdd(SSTV.s, SSTV.c, 'v', m);
    SSTV.at += m * 6e4;
  }
  if (end || SVV.ch !== SSTV.c || SVV.sid !== SSTV.s) SSTV = null;
}
/* время входа для статистики сервера */
function svvJoinTime(s, c) {
  if (SVV.sid === s && SVV.ch === c && !(SSTV && SSTV.s === s && SSTV.c === c)) SSTV = { s, c, at: Date.now() };
}
setInterval(() => {
  sstVoice(false);
  sstFlush();
}, 60000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    sstVoice(false);
    sstFlush();
  }
});
/* окно */
const sstHm = m =>
  m >= 60
    ? m % 60
      ? trf('{h} h {m} min', { h: Math.floor(m / 60), m: m % 60 })
      : trf('{h} h', { h: m / 60 })
    : trf('{m} min', { m });
async function sstOpen() {
  const s = SV.sid,
    d = svD(s);
  if (!d) return;
  vxq2Open('Server stats', '<div class="tgwait"><span class="spin"></span></div>', true);
  const days = [...Array(7)].map((_, i) => sstDay(Date.now() - (6 - i) * 864e5));
  let L = [];
  try {
    const q = await svRef(s).collection('stat').where('d', '>=', days[0]).limit(500).get();
    L = q.docs.map(x => x.data());
  } catch (e) {
    $('vxq2b').innerHTML = `<p class="hint">${esc(tr('Not allowed.'))}</p>`;
    return;
  }
  if (SV.sid !== s || $('vxq2').hidden) return;
  const per = {},
    ch = {},
    ppl = {},
    vo = {};
  for (const x of L) {
    const n = +x.n || 0;
    per[x.d] = (per[x.d] || 0) + n;
    if ((d.ch || {})[x.c]) ch[x.c] = (ch[x.c] || 0) + n;
    for (const [u, k] of Object.entries(x.u || {})) ppl[u] = (ppl[u] || 0) + (+k || 0);
    for (const [u, k] of Object.entries(x.v || {})) vo[u] = (vo[u] || 0) + (+k || 0);
  }
  const tot = days.reduce((a, k) => a + (per[k] || 0), 0),
    vm = Object.values(vo).reduce((a, b) => a + b, 0),
    act = new Set([...Object.keys(ppl), ...Object.keys(vo)]).size,
    mx = Math.max(1, ...days.map(k => per[k] || 0));
  const top = (o, n) =>
    Object.entries(o)
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n);
  const wd = k =>
    new Date(Math.floor(k / 1e4), (Math.floor(k / 100) % 100) - 1, k % 100).toLocaleDateString(cfg.lang, { weekday: 'short' });
  const list = (t, R, f) =>
    `<div class="sstl"><h4>${esc(tr(t))}</h4>${R.length ? R.map(([k, v], i) => `<div class="sstr"><i>${i + 1}</i><span>${f(k)}</span><b>${esc(String(v))}</b></div>`).join('') : `<small class="hint">${esc(tr('Nothing yet.'))}</small>`}</div>`;
  $('vxq2b').innerHTML =
    `<p class="hint">${esc(tr('The last 7 days. Counting started with this update, so the first days may be empty.'))}</p>
 <div class="sstt"><div><b>${esc(String(tot))}</b><small>${esc(tr('Messages'))}</small></div><div><b>${esc(String(act))}</b><small>${esc(tr('Active people'))}</small></div><div><b>${esc(sstHm(vm))}</b><small>${esc(tr('In voice'))}</small></div><div><b>${esc(String(Object.keys(SV.mem[s] || {}).length))}</b><small>${esc(tr('Members'))}</small></div></div>
 <div class="sstg" role="img" aria-label="${esc(tr('Messages a day'))}">${days.map(k => `<div title="${esc(String(per[k] || 0))}"><span><i style="height:${Math.round(((per[k] || 0) / mx) * 100)}%"></i></span><small>${esc(wd(k))}</small><b>${esc(String(per[k] || 0))}</b></div>`).join('')}</div>
 <div class="sstc">${list('Busiest channels', top(ch, 5), k => '# ' + esc((d.ch[k] || {}).n || ''))}${list('Write the most', top(ppl, 5), u => esc(svU(u).name || '…'))}${list(
   'Talk the most',
   top(vo, 5).map(([u, m]) => [u, sstHm(m)]),
   u => esc(svU(u).name || '…')
 )}</div>`;
}
/* #вопросы при входе: новичок отвечает и получает роли, привязанные к ответам. Такие роли становятся «на выбор», поэтому прав нести не могут */
const onbBad = s => {
  const P = (svD(s) || {}).P || {};
  return new Set([].concat(P.adm || [], P.ch || [], P.kick || [], P.msg || []));
};
function onbEd() {
  const s = SV.sid,
    d = svD(s);
  if (!d) return;
  const bad = onbBad(s),
    R = svRoles(s).filter(([r]) => !bad.has(r));
  let Q = JSON.parse(JSON.stringify(d.onb || []));
  vxq2Open('Questions on joining', '', true);
  const B = $('vxq2b');
  const draw = () => {
    B.innerHTML =
      `<p class="hint">${esc(tr('New members answer these when they join and get the roles tied to their answers. Up to 3 questions.'))}</p>` +
      (R.length ? '' : `<p class="hint">${esc(tr('Add a role without permissions first: answers give roles.'))}</p>`) +
      Q.map(
        (q, i) =>
          `<div class="onbq"><div class="rb"><input class="num txt" data-oq="${i}" maxlength="100" placeholder="${esc(tr('Question'))}" value="${esc(q.q)}"><button class="g" data-oqx="${i}" aria-label="${esc(tr('Delete'))}">${ico('trash')}</button></div>` +
          q.o
            .map(
              (o, j) =>
                `<div class="rb onbo"><input class="num txt" data-ot="${i}.${j}" maxlength="40" placeholder="${esc(tr('Answer'))}" value="${esc(o.t)}"><select class="num txt" data-or="${i}.${j}" aria-label="${esc(tr('Role'))}">${R.map(([r, x]) => `<option value="${esc(r)}"${o.r === r ? ' selected' : ''}>${esc(x.n)}</option>`).join('')}</select><button class="g" data-oox="${i}.${j}" aria-label="${esc(tr('Delete'))}">${ico('x')}</button></div>`
            )
            .join('') +
          (q.o.length < 6 && R.length
            ? `<button class="tg" data-oo="${i}">${ico('plus')} ${esc(tr('Add an answer'))}</button>`
            : '') +
          `</div>`
      ).join('') +
      (Q.length < 3 && R.length ? `<button class="tg" id="onbadd">${ico('plus')} ${esc(tr('Add a question'))}</button>` : '') +
      `<div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Cancel'))}</button><button id="onbok">${esc(tr('Save'))}</button></div>`;
  };
  draw();
  const ij = v => v.split('.').map(Number);
  B.oninput = e => {
    const t = e.target;
    if (t.dataset.oq) Q[+t.dataset.oq].q = t.value;
    else if (t.dataset.ot) {
      const [i, j] = ij(t.dataset.ot);
      Q[i].o[j].t = t.value;
    }
  };
  B.onchange = e => {
    const t = e.target;
    if (t.dataset.or) {
      const [i, j] = ij(t.dataset.or);
      Q[i].o[j].r = t.value;
    }
  };
  B.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'onbadd') {
      Q.push({ q: '', o: [{ t: '', r: R[0][0] }] });
      draw();
      const I = B.querySelectorAll('[data-oq]');
      if (I.length) I[I.length - 1].focus();
    } else if (b.dataset.oqx) {
      Q.splice(+b.dataset.oqx, 1);
      draw();
    } else if (b.dataset.oo) {
      Q[+b.dataset.oo].o.push({ t: '', r: R[0][0] });
      draw();
    } else if (b.dataset.oox) {
      const [i, j] = ij(b.dataset.oox);
      Q[i].o.splice(j, 1);
      draw();
    } else if (b.id === 'onbok') {
      const onb = Q.map(q => ({
        q: String(q.q).trim().slice(0, 100),
        o: q.o
          .map(o => ({ t: String(o.t).trim().slice(0, 40), r: o.r }))
          .filter(o => o.t && (d.roles || {})[o.r] && !bad.has(o.r))
          .slice(0, 6)
      }))
        .filter(q => q.q && q.o.length)
        .slice(0, 3);
      const pick = [...new Set([...(d.pick || []), ...onb.flatMap(q => q.o.map(o => o.r))])].slice(0, 20);
      b.disabled = true;
      await svUpd({ onb, pick });
      vxHide('vxq2');
      toast(tr('Saved'));
    }
  };
}
/* окно приветствия: вопросы над «Начать общение»; ответы становятся ролями при закрытии */
/* вопросы при входе */
function svWelAsk(s) {
  const d = svD(s),
    ok = new Set(svPickL(s).map(([r]) => r)),
    Q = ((d && d.onb) || []).map(q => ({ q: q.q, o: (q.o || []).filter(o => ok.has(o.r)) })).filter(q => q.q && q.o.length),
    k = $('svwelb').querySelector('.svwel>[data-vxx]');
  if (!Q.length || !k) return;
  const pk = $('svwpk');
  if (pk) pk.remove();
  k.insertAdjacentHTML(
    'beforebegin',
    `<div class="onbj">${Q.map(q => `<div class="onbjq"><b>${esc(q.q)}</b><div class="rb wrap">${q.o.map(o => `<button class="tg" data-onr="${esc(o.r)}" aria-pressed="false">${esc(o.t)}</button>`).join('')}</div></div>`).join('')}</div>`
  );
  const B = $('svwelb').querySelector('.onbj');
  B.onclick = e => {
    const b = e.target.closest('[data-onr]');
    if (!b) return;
    const on = !b.classList.contains('on');
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
  };
  k.addEventListener('click', async () => {
    const pick = [...new Set([...B.querySelectorAll('[data-onr].on')].map(b => b.dataset.onr))],
      m = svMe(s);
    if (!pick.length || !m) return;
    const r = [...new Set([...(m.r || []), ...pick])].slice(0, 20);
    try {
      await svRef(s).collection('mem').doc(SV.uid).update({ r });
      m.r = r;
      svDraw();
      toast(tr('Roles added'));
    } catch (x) {
      svErr(x);
    }
  });
}
/* настройки сервера: статистика и вопросы, под ролями */
/* статистика и вопросы при входе */
function svSetStats() {
  const B = $('svsb'),
    d = svD(),
    s = SV.sid;
  if (!B || !d || d.g || $('sstb') || !svCan('adm', s)) return;
  const ra = B.querySelector('[data-ss="ra"]');
  if (!ra) return;
  const n = (d.onb || []).length;
  ra.insertAdjacentHTML(
    'afterend',
    `<h4>${esc(tr('Members'))}</h4><div class="rb wrap"><button class="tg" id="sstb">${ico('chart')} ${esc(tr('Server stats'))}</button><button class="tg" id="onbb">${ico('list')} ${esc(tr('Questions on joining'))}${n ? ` · ${n}` : ''}</button></div>`
  );
  $('sstb').onclick = sstOpen;
  $('onbb').onclick = onbEd;
}
