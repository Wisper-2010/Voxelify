/* ─── Саундпад: свои звуки, громкость эффектов, передача друзьям ─── */
/* ================= #Саундпад с файлами владельца, своя громкость эффектов у каждого; передача на устройство с подтверждением сохранения ================= */
/* #свои звуки у друзей: нажатие уходит напрямую по каналу связи. Файл друг просит один раз, дальше играет из памяти.
   pfq — «играй звук h», pfg — «пришли его», pfc — кусок файла. Сервер звуки не видит */
const PNID = [...crypto.getRandomValues(new Uint8Array(8))].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join(''),
  PNMAX = 2300000,
  PNCH = 12000,
  PNSEC = 20;
const PNET = { c: new Map(), w: new Map(), at: new WeakMap(), out: new Set() };
const pnSend = (l, m) => {
  try {
    if (l && l.readyState === 'open') {
      l.send(JSON.stringify(m));
      return true;
    }
  } catch (e) {}
  return false;
};
/* с кем связь: звонок и голосовой канал, комната, «слушаем вместе» (гость шлёт ведущему, тот передаёт остальным) */
const pnLinks = {
  me: () => [...ME.peers.values()].map(p => p.dc),
  rm: () => [...RM.peers.values()].map(p => p.pd),
  tg: () =>
    !T ? [] : T.role === 'host' ? [...T.peers.values()].filter(p => p.ready).map(p => p.dc) : [(T.peers.get(T.host) || {}).dc]
};
async function pnBytes(h) {
  if (h.startsWith(PNID + ':')) {
    const id = h.slice(PNID.length + 1);
    if (!PADS.some(p => p.id === id)) return null;
    const b = await req(
      db
        .transaction('blobs')
        .objectStore('blobs')
        .get('pad:' + id)
    );
    return b ? b.arrayBuffer() : null;
  }
  return PNET.c.get(h) || null;
}
/* громкий файл приглушается, чтобы никого не оглушить; тихий не трогаем */
const PGAIN = new WeakMap();
function padGain(b) {
  let g = PGAIN.get(b);
  if (g) return g;
  const d = b.getChannelData(0),
    st = Math.max(1, Math.floor(d.length / 60000));
  let s = 0,
    n = 0;
  for (let i = 0; i < d.length; i += st) {
    const v = d[i] * d[i];
    if (v > 1e-6) {
      s += v;
      n++;
    }
  }
  g = n ? Math.min(1, 0.11 / Math.sqrt(s / n)) : 1;
  PGAIN.set(b, g);
  return g;
}
function pnPlayBuf(c, b, vol) {
  const s = c.createBufferSource(),
    g = c.createGain();
  g.gain.value = padGain(b) * vol;
  s.buffer = b;
  s.connect(g);
  g.connect(fxBus(c));
  s.start();
  s.stop(c.currentTime + PNSEC);
  return g;
}
async function pnPlay(h, vol) {
  if (ME.deaf || ME.ear || !vol) return;
  const x = PNET.c.get(h);
  if (!x) return;
  try {
    const c = djCtx();
    pnPlayBuf(c, await c.decodeAudioData(x.slice(0)), vol);
  } catch (e) {
    PNET.c.delete(h);
  }
}
/* своё нажатие: играем у себя и зовём друзей. Виртуальный кабель получает звук отдельно, в микрофон он не подмешивается: иначе друзья услышали бы его дважды */
let padHitAt = 0;
async function padHit(id, links) {
  if (Date.now() - padHitAt < 300 || !PADS.some(p => p.id === id)) return;
  padHitAt = Date.now();
  for (const l of new Set(links || [])) pnSend(l, { t: 'pfq', h: PNID + ':' + id });
  try {
    const c = djCtx();
    if (!padMem[id]) {
      const b = await pnBytes(PNID + ':' + id);
      if (!b) throw new Error('missing');
      padMem[id] = await c.decodeAudioData(b);
    }
    const g = pnPlayBuf(c, padMem[id], 1);
    if (VM.o.out && VM.dst && c === ctx) g.connect(VM.dst);
  } catch (e) {
    toast(tr('Couldn’t play this file'));
  }
}
async function pnServe(h, dc) {
  const k = h,
    on = PNET.out;
  let set = (dc._pn = dc._pn || new Set());
  if (set.has(k)) return;
  set.add(k);
  try {
    const x = await pnBytes(h);
    if (!x || x.byteLength > PNMAX) return;
    const u = new Uint8Array(x),
      n = Math.ceil(u.length / PNCH);
    for (let i = 0; i < n; i++) {
      let w = 0;
      while (dc.readyState === 'open' && dc.bufferedAmount > 400000 && w++ < 200) await new Promise(r => setTimeout(r, 50));
      if (!pnSend(dc, { t: 'pfc', h, i, n, d: btoa(String.fromCharCode(...u.subarray(i * PNCH, (i + 1) * PNCH))) })) return;
    }
  } catch (e) {
  } finally {
    set.delete(k);
  }
}
/* сообщение от друга. Принимаем только то, что сами просили, с ограничением размера и частоты */
function pnMsg(m, dc, o) {
  if (!m || !/^pf[qgc]$/.test(m.t)) return false;
  const h = String(m.h || '');
  if (!/^[a-z0-9]{8}:[a-z0-9]{1,16}$/.test(h)) return true;
  const vol = () => {
    const v = o && o.vol ? +o.vol() : 1;
    return v >= 0 ? Math.min(1, v) : 1;
  };
  if (m.t === 'pfg') {
    pnServe(h, dc);
    return true;
  }
  if (m.t === 'pfq') {
    const n = Date.now();
    if (n - (PNET.at.get(dc) || 0) < 250 || h.startsWith(PNID + ':')) return true;
    PNET.at.set(dc, n);
    if (PNET.c.has(h)) {
      pnPlay(h, vol());
      o && o.relay && o.relay(h);
      return true;
    }
    const w = PNET.w.get(h);
    if (w && n - w.t < 15000) return true;
    if (PNET.w.size > 8) for (const [k, x] of PNET.w) if (n - x.t > 15000) PNET.w.delete(k);
    if (PNET.w.size > 8) return true;
    PNET.w.set(h, { dc, P: [], n: 0, sz: 0, at: n, t: n, o });
    pnSend(dc, { t: 'pfg', h });
    return true;
  }
  const w = PNET.w.get(h);
  if (!w || w.dc !== dc) return true;
  const bad = () => {
    PNET.w.delete(h);
    return true;
  };
  if (
    m.i !== w.P.length ||
    !(m.n > 0 && m.n <= Math.ceil(PNMAX / PNCH)) ||
    (w.n && w.n !== m.n) ||
    typeof m.d !== 'string' ||
    m.d.length > PNCH * 1.4
  )
    return bad();
  try {
    const s = atob(m.d),
      u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    w.P.push(u);
    w.n = m.n;
    w.sz += u.length;
    w.t = Date.now();
  } catch (e) {
    return bad();
  }
  if (w.P.length === w.n) {
    PNET.w.delete(h);
    const u = new Uint8Array(w.sz);
    let p = 0;
    for (const x of w.P) {
      u.set(x, p);
      p += x.length;
    }
    if (PNET.c.size >= 24) PNET.c.delete(PNET.c.keys().next().value);
    PNET.c.set(h, u.buffer);
    if (Date.now() - w.at < 8000) pnPlay(h, vol());
    w.o && w.o.relay && w.o.relay(h);
  }
  return true;
}
/* «слушаем вместе»: ведущий передаёт звук гостя остальным, если открыл им саундпад */
togData2 = (f =>
  function (p, m) {
    if (T && m && /^pf[qgc]$/.test(m.t)) {
      const host = T.role === 'host';
      if (host && (!p.ready || (m.t === 'pfq' && !T.djg))) return true;
      pnMsg(
        m,
        p.dc,
        host
          ? {
              relay: h => {
                if (T) for (const q of T.peers.values()) if (q.ready && q.id !== p.id) pnSend(q.dc, { t: 'pfq', h });
              }
            }
          : null
      );
      return true;
    }
    return f.apply(this, arguments);
  })(togData2);
/* кнопки своих звуков для комнаты и «слушаем вместе» */
const padOwnBtns = at =>
  PADS.map(p => `<button class="vxpad" ${at}="${esc(p.id)}">${ico('note')}<small>${esc(p.n)}</small></button>`).join('') +
  `<button class="vxpad add" data-padnew>${ico('plus')}<small>${esc(tr('Own sound'))}</small></button>`;
const padNewGo = () => {
  vmOpen();
  setTimeout(() => {
    const f = $('padf');
    f && f.click();
  }, 120);
};
document.addEventListener('click', e => {
  if (e.target.closest && e.target.closest('[data-padnew]')) padNewGo();
});
function padRedraw() {
  try {
    const w = $('rmpadw');
    if (w && !w.hidden) w.innerHTML = rmPadHtml();
  } catch (e) {}
  try {
    tgxDraw();
  } catch (e) {}
}
/* #громкость эффектов: каждый сам решает, как громко слышать кнопки, свои и друзей */
let FX = { v: 80, m: false };
try {
  Object.assign(FX, JSON.parse(localStorage.getItem('voxelify-fx') || '{}'));
} catch (e) {}
const fxLvl = () => (FX.m ? 0 : Math.max(0, Math.min(100, +FX.v || 0)) / 100);
function fxBus(c) {
  if (c._fx) return c._fx;
  const g = c.createGain();
  g.gain.value = fxLvl();
  g.connect(c.destination);
  c._fx = g;
  return g;
}
function fxVolSet() {
  for (const c of [ctx, typeof uctx !== 'undefined' ? uctx : null])
    if (c && c._fx) c._fx.gain.setTargetAtTime(fxLvl(), c.currentTime, 0.02);
  try {
    localStorage.setItem('voxelify-fx', JSON.stringify(FX));
  } catch (e) {}
}
/* свои звуки: с той же громкостью эффектов; в звонки — только если включено «Играть в мои звонки» */
async function padPlay(id) {
  try {
    const c = djCtx();
    if (!padMem[id]) {
      const b = await req(
        db
          .transaction('blobs')
          .objectStore('blobs')
          .get('pad:' + id)
      );
      if (!b) throw new Error('missing');
      padMem[id] = await c.decodeAudioData(await b.arrayBuffer());
    }
    const s = c.createBufferSource(),
      g = c.createGain();
    g.gain.value = padGain(padMem[id]);
    s.buffer = padMem[id];
    s.connect(g);
    g.connect(fxBus(c));
    if ((VM.o.call || VM.o.out) && vmInit() && c === ctx) g.connect(VM.pad);
    s.start();
  } catch (e) {
    toast(tr('Couldn’t play this file'));
  }
}
/* старый путь «слышать кнопки самому» заменён громкостью эффектов, поэтому ничего не играет дважды */
vmApply = (f =>
  function () {
    f.apply(this, arguments);
    if (VM.mon)
      try {
        VM.mon.gain.setValueAtTime(0, ctx.currentTime);
      } catch (e) {}
  })(vmApply);
/* #панель саундпада */
let PADNEW = null;
vmDraw = (f =>
  function () {
    f.apply(this, arguments);
    const B = $('vmdb');
    if (!B || !B.querySelector('.vxpads')) return;
    {
      const h = $('vmh');
      if (h) h.remove();
    }
    if (!$('fxrow'))
      B.insertAdjacentHTML(
        'afterbegin',
        `<div class="fxrow" id="fxrow" role="group" aria-label="${esc(tr('Effects volume'))}"><label for="fxv">${esc(tr('Effects volume'))}</label><input type="range" id="fxv" min="0" max="100" step="1" value="${Math.round(+FX.v || 0)}" aria-valuetext="${Math.round(+FX.v || 0)}%"><output id="fxvv" for="fxv">${FX.m ? esc(tr('Off')) : Math.round(+FX.v || 0) + '%'}</output><button class="tg" id="fxm" aria-pressed="${FX.m}">${ico(FX.m ? 'mute' : 'vol')} ${esc(tr(FX.m ? 'Turn on the effects' : 'Mute the effects'))}</button><small class="hint">${esc(tr('Only for you: how loud you hear every pad, yours and friends’. Voices, music and the shared screen keep their volume.'))}</small></div>`
      );
    const add = $('padadd');
    if (add) add.querySelector('small').textContent = tr('Own sound');
    if (PADNEW && !$('padnm'))
      B.querySelector('.vxpads').insertAdjacentHTML(
        'afterend',
        `<form class="padname" id="padnmf"><label for="padnm">${esc(tr('Name of the sound'))}</label><input id="padnm" maxlength="24" value="${esc(PADNEW.name.replace(/\.[^.]+$/, '').slice(0, 24))}"><button class="tgbig">${esc(tr('Save'))}</button><button type="button" class="tg" id="padnx">${esc(tr('Cancel'))}</button></form>`
      );
  })(vmDraw);
$('vmdb').addEventListener('input', e => {
  if (e.target.id !== 'fxv') return;
  FX.v = +e.target.value;
  if (FX.m) FX.m = false;
  fxVolSet();
  $('fxvv').textContent = FX.v + '%';
  e.target.setAttribute('aria-valuetext', FX.v + '%');
  const m = $('fxm');
  m.setAttribute('aria-pressed', 'false');
  m.innerHTML = `${ico('vol')} ${esc(tr('Mute the effects'))}`;
});
$('vmdb').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'fxm') {
    FX.m = !FX.m;
    fxVolSet();
    b.setAttribute('aria-pressed', FX.m);
    b.innerHTML = `${ico(FX.m ? 'mute' : 'vol')} ${esc(tr(FX.m ? 'Turn on the effects' : 'Mute the effects'))}`;
    $('fxvv').textContent = FX.m ? tr('Off') : FX.v + '%';
  } else if (b.id === 'padnx') {
    PADNEW = null;
    vmDraw();
  }
});
/* «+ Свой звук»: выбрать файл, назвать, сохранить. Отмена выбора ничего не меняет */
$('vmdb').addEventListener(
  'change',
  e => {
    if (e.target.id !== 'padf') return;
    e.stopImmediatePropagation();
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (!/^audio\//.test(f.type) && !/\.(mp3|wav|ogg|opus|m4a|aac|flac|webm)$/i.test(f.name)) {
      toast(tr('Not an audio file'));
      return;
    }
    PADNEW = f;
    vmDraw();
    setTimeout(() => {
      const i = $('padnm');
      if (i) {
        i.focus();
        i.select();
      }
    }, 30);
  },
  true
);
$('vmdb').addEventListener('submit', async e => {
  if (e.target.id !== 'padnmf') return;
  e.preventDefault();
  const f = PADNEW,
    nm = ($('padnm').value || '').replace(/\s+/g, ' ').trim().slice(0, 24);
  if (!f) return;
  if (!nm) {
    toast(tr('Give the sound a name'));
    return;
  }
  const n0 = PADS.length;
  PADNEW = null;
  await padAdd(f);
  if (PADS.length > n0) {
    PADS[PADS.length - 1].n = nm;
    padSave();
    toast(trf('Added: {name}', { name: nm }));
  }
  vmDraw();
});
/* #передача на устройство: «доставлено» только после сохранения на той стороне; понятные причины; повтор */
/* получатель говорит «сохранено», только когда библиотека записала файлы */
function xfTake(ch, ui) {
  return new Promise((res, rej) => {
    let cur = null,
      parts = [],
      got = 0,
      tot = 0,
      cnt = 0,
      fin = false;
    const out = [];
    ch.onmessage = e => {
      if (typeof e.data === 'string') {
        let m = {};
        try {
          m = JSON.parse(e.data);
        } catch (x) {
          return;
        }
        if (m.k === 'n') {
          tot = +m.tot || 0;
          cnt = +m.c || 0;
        } else if (m.k === 'h') {
          cur = m;
          parts = [];
        } else if (m.k === 'e' && cur) {
          out.push({ meta: cur.meta || {}, blob: new Blob(parts, { type: cur.type || '' }), size: +cur.size || 0 });
          cur = null;
          parts = [];
        } else if (m.k === 'done') {
          fin = true;
          try {
            ch.send(JSON.stringify({ k: 'ok' }));
          } catch (x) {}
          res(out);
        }
      } else {
        parts.push(e.data);
        got += e.data.byteLength;
        ui && ui(got, tot, out.length, cnt);
      }
    };
    ch.onclose = () => {
      if (!fin) rej(new Error('closed'));
    };
  });
}
/* отправлять файл кусками, не забивая канал */
async function xfPump(ch, items, ui, needSaved) {
  const CH = 32768,
    W = () =>
      new Promise(r => {
        if (ch.bufferedAmount < 1 << 20) return r();
        ch.bufferedAmountLowThreshold = 256 << 10;
        ch.onbufferedamountlow = () => {
          ch.onbufferedamountlow = null;
          r();
        };
      });
  const L = [];
  let tot = 0,
    sent = 0,
    missing = 0;
  for (const it of items) {
    const x = await xfItem(it);
    if (x) {
      L.push(x);
      tot += x.blob.size;
    } else missing++;
  }
  if (!L.length) {
    const err = new Error('nothing');
    err.missing = missing;
    throw err;
  }
  let saved = null;
  const ok = new Promise((r, j) => {
    let t = setTimeout(() => j(new Error('noconfirm')), needSaved ? 180000 : 15000);
    ch.onmessage = e => {
      if (typeof e.data !== 'string') return;
      let m = {};
      try {
        m = JSON.parse(e.data);
      } catch (x) {
        return;
      }
      if (m.k === 'ok' && !needSaved) {
        clearTimeout(t);
        r(null);
      } else if (m.k === 'saved') {
        clearTimeout(t);
        r(m);
      }
    };
    ch.onclose = () => {
      clearTimeout(t);
      j(new Error(saved ? '' : 'closed'));
    };
  });
  ch.send(JSON.stringify({ k: 'n', c: L.length, tot }));
  for (let i = 0; i < L.length; i++) {
    const x = L[i];
    ch.send(JSON.stringify({ k: 'h', i, size: x.blob.size, type: x.blob.type, meta: x.meta }));
    for (let o = 0; o < x.blob.size; o += CH) {
      await W();
      if (ch.readyState !== 'open') throw new Error('closed');
      ch.send(await x.blob.slice(o, o + CH).arrayBuffer());
      sent += Math.min(CH, x.blob.size - o);
      ui && ui(sent, tot, i, L.length);
    }
    ch.send(JSON.stringify({ k: 'e', i }));
  }
  ch.send(JSON.stringify({ k: 'done' }));
  ui && ui(tot, tot, L.length - 1, L.length, true);
  saved = await ok;
  return needSaved ? saved : L.length;
}
const XFWHY = {
  closed: 'The connection broke during the transfer. Nothing half-done was saved. Press “Retry”.',
  timeout: 'Couldn’t connect to “{d}”: Voxelify is closed there, or the network doesn’t allow a direct connection.',
  noconfirm: '“{d}” got the files but didn’t confirm saving them. Press “Retry”.',
  nothing: 'The files are not on this device anymore.',
  full: '“{d}” has no room for own files (limit {n}). Online tracks don’t count.',
  space: 'Not enough space on “{d}”.'
};
/* отправка на своё устройство */
async function xfDevRun(id, job) {
  if (XF.cur) {
    setTimeout(() => {
      devDoc(DEV.id)
        .set({ xpk: { id, to: job.to, at: Date.now() } }, { merge: true })
        .catch(() => {});
    }, 8000);
    return;
  }
  const dn = (DEV.list[job.to] || {}).n || tr('Device');
  let o = null;
  job.err = '';
  try {
    o = await xfOffer();
    XF.cur = { id, pc: o.pc, ans: 0 };
    await devDoc(job.to).set({ xf: { id, from: DEV.id, fn: devName(), offer: o.sdp, at: Date.now() } }, { merge: true });
    xfUI(trf('Sending to “{d}”', { d: dn }), tr('Connecting…'), 0);
    await chOpen(o.ch);
    const r = await xfPump(
      o.ch,
      job.items,
      (s, t, i, c, fin) =>
        xfUI(
          trf('Sending to “{d}”', { d: dn }),
          fin ? trf('Saving on “{d}”…', { d: dn }) : `${i + 1}/${c} · ${xfMB(s)} / ${xfMB(t)}`,
          t ? s / t : 0
        ),
      true
    );
    if (r && r.err) {
      job.err = r.err;
      job.n = r.lim || 0;
      throw new Error(r.err);
    }
    delete XF.q[id];
    xqSave();
    xfUI(null);
    toast(
      trf('Delivered to “{d}”: saved {n}', { d: dn, n: (r && r.n) || 0 }) +
        (r && r.skip ? ' · ' + trf('already there: {n}', { n: r.skip }) : '')
    );
  } catch (e) {
    xfUI(null);
    const k = (e && e.message) || 'closed';
    job.err = XFWHY[k] ? k : 'closed';
    job.at = Date.now();
    xqSave();
    toast(trf(XFWHY[job.err], { d: dn, n: job.n || ownMax() }));
    if (!$('devs').hidden) devDraw();
  } finally {
    try {
      o && o.pc.close();
    } catch (e) {}
    XF.cur = null;
  }
}
/* приём на своём устройстве */
async function xfDevRecv(x) {
  const dn = x.fn || tr('Device');
  let A = null,
    ch = null;
  try {
    A = await xfAnswer(x.offer);
    await devDoc(x.from).set({ xfa: { id: x.id, answer: A.sdp, at: Date.now() } }, { merge: true });
    xfUI(trf('Receiving from “{d}”', { d: dn }), tr('Connecting…'), 0);
    ch = await Promise.race([A.chP, new Promise((r, j) => setTimeout(() => j(new Error('timeout')), 30000))]);
    const out = await xfTake(ch, (g, t, i, c) =>
      xfUI(trf('Receiving from “{d}”', { d: dn }), `${Math.min(i + 1, c)}/${c} · ${xfMB(g)} / ${xfMB(t)}`, t ? g / t : 0)
    );
    const bad = out.filter(o => o.size && o.blob.size !== o.size).length;
    if (bad) throw new Error('closed');
    xfUI(tr('Saving…'), '', 1);
    const n0 = ownN(),
      r = await xfSave(out),
      full = r.n + r.skip < out.length && ownN() >= ownMax();
    try {
      ch.send(
        JSON.stringify({ k: 'saved', n: r.n, skip: r.skip, err: full ? 'full' : '', lim: ownMax() === Infinity ? 0 : ownMax() })
      );
    } catch (e) {}
    xfUI(null);
    toast(
      r.n
        ? trf('Got from “{d}”: {n}', { d: dn, n: r.n }) + (r.skip ? ' · ' + trf('already here: {n}', { n: r.skip }) : '')
        : tr('Already in your library')
    );
  } catch (e) {
    xfUI(null);
    toast(
      trf(
        e && e.message === 'timeout'
          ? 'Couldn’t connect to “{d}”: Voxelify is closed there, or the network doesn’t allow a direct connection.'
          : 'The transfer from “{d}” broke off. Nothing half-done was saved.',
        { d: dn }
      )
    );
  } finally {
    setTimeout(() => {
      try {
        A && A.pc.close();
      } catch (e) {}
    }, 500);
  }
}
/* список ожидания показывает причину и даёт повторить */
devDraw = (f =>
  function () {
    f.apply(this, arguments);
    const b = $('devb');
    if (!b) return;
    const q = b.querySelector('.xfq');
    if (q) q.remove();
    const J = Object.entries(XF.q);
    if (!J.length || !myUid()) return;
    b.insertAdjacentHTML(
      'beforeend',
      `<div class="xfq">${J.map(([id, j]) => {
        const d = (DEV.list[j.to] || {}).n || tr('Device');
        return `<div class="xfqr"><span><b>${esc(trf('To “{d}”: {n}', { d, n: j.items.length }))}</b><small>${esc(j.err ? trf(XFWHY[j.err] || XFWHY.closed, { d, n: j.n || ownMax() }) : tr('Waiting: it goes as soon as the other device is online.'))}</small></span><button class="tg" data-xfr="${esc(id)}">${esc(tr('Retry'))}</button><button class="g" data-xfx="${esc(id)}" aria-label="${esc(tr('Cancel'))}">${ico('x')}</button></div>`;
      }).join('')}</div>`
    );
  })(devDraw);
$('devb').addEventListener('click', e => {
  const r = e.target.closest('[data-xfr]'),
    x = e.target.closest('[data-xfx]');
  if (r) {
    const id = r.dataset.xfr,
      j = XF.q[id];
    if (!j) return;
    j.err = '';
    xqSave();
    devDoc(j.to)
      .set({ xq: { id, from: DEV.id, fn: devName(), c: j.items.length, at: Date.now() } }, { merge: true })
      .then(
        () => toast(tr('Sending again…')),
        () => toast(tr('Couldn’t reach Google. Check the internet and try again.'))
      );
    delete XF.busy['s' + id];
    delete XF.busy['q' + id];
    devDraw();
  }
  if (x) {
    delete XF.q[x.dataset.xfx];
    xqSave();
    devDraw();
  }
});
/* #саундпад в комнате: те же свои звуки и громкость */
function rmPadHtml() {
  return `<div class="rmpadp" id="rmpadp" role="group" aria-label="${esc(tr('Soundpad'))}"><div class="vxpads sm">${padOwnBtns('data-rmpad')}</div>
 <div class="fxrow"><label for="rmfxv">${esc(tr('Effects volume'))}</label><input type="range" id="rmfxv" min="0" max="100" step="1" value="${Math.round(+FX.v || 0)}"><output id="rmfxvv">${FX.m ? esc(tr('Off')) : Math.round(+FX.v || 0) + '%'}</output><button class="tg" id="rmfxm" aria-pressed="${FX.m}">${ico(FX.m ? 'mute' : 'vol')} ${esc(tr(FX.m ? 'Turn on the effects' : 'Mute the effects'))}</button></div></div>`;
}
rmCallDraw = (f =>
  function () {
    f.apply(this, arguments);
    const bar = document.querySelector('#rmb0 .rmbar');
    if (!bar || $('rmpadb')) return;
    $('rmvolb').insertAdjacentHTML(
      'beforebegin',
      `<button class="rmbt" id="rmpadb" aria-haspopup="true" aria-expanded="false">${ico('pad')}<span>${esc(tr('Soundpad'))}</span></button>`
    );
    bar.insertAdjacentHTML('beforeend', `<div id="rmpadw" class="rmvolp" hidden></div>`);
  })(rmCallDraw);
$('rmb0').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'rmpadb') {
    const w = $('rmpadw');
    w.hidden = !w.hidden;
    b.setAttribute('aria-expanded', !w.hidden);
    if (!w.hidden) w.innerHTML = rmPadHtml();
  } else if (b.dataset.rmpad) padHit(b.dataset.rmpad, pnLinks.rm());
  else if (b.id === 'rmfxm') {
    FX.m = !FX.m;
    fxVolSet();
    $('rmpadw').innerHTML = rmPadHtml();
  }
});
$('rmb0').addEventListener('input', e => {
  if (e.target.id !== 'rmfxv') return;
  FX.v = +e.target.value;
  FX.m = false;
  fxVolSet();
  $('rmfxvv').textContent = FX.v + '%';
  const m = $('rmfxm');
  m.setAttribute('aria-pressed', 'false');
  m.innerHTML = `${ico('vol')} ${esc(tr('Mute the effects'))}`;
});

/* #всплывающий саундпад в звонках и голосовых каналах: список, одна громкость, никогда не пустая полоса */
document.body.insertAdjacentHTML('beforeend', '<div id="padpop" role="dialog" hidden></div>');
let PADPOP = { send: null, anchor: null };
function padPopHtml() {
  const O = PADS;
  const row = (attr, name, label) =>
    `<li><span>${esc(name)}</span><button class="g" ${attr} aria-label="${esc(trf('Play “{name}”', { name }))}">${ico('play')}</button></li>`;
  return `<div class="ppw" aria-label="${esc(tr('Soundpad'))}"><div class="pph"><b>${esc(tr('Soundpad'))}</b><button class="g" id="ppx" aria-label="${esc(tr('Close'))}">${ico('x')}</button></div>
 ${O.length ? `<ul class="ppl">${O.map(p => row(`data-ppo="${p.id}"`, p.n)).join('')}</ul>` : `<p class="ppe">${esc(tr('No sounds yet.'))}</p>`}
 <button class="tg ppadd" id="ppadd">${ico('plus')} ${esc(tr('Add sound'))}</button>
 <label class="ppv"><span>${esc(tr('Volume'))}</span><input type="range" id="ppvol" min="0" max="100" step="1" value="${FX.m ? 0 : Math.round(+FX.v || 0)}" aria-valuetext="${FX.m ? 0 : Math.round(+FX.v || 0)}%"><output id="ppvv">${FX.m ? 0 : Math.round(+FX.v || 0)}%</output></label></div>`;
}
function padPop(btn, send) {
  const P = $('padpop');
  if (!P.hidden && PADPOP.anchor === btn) {
    padPopHide();
    return;
  }
  PADPOP = { send, anchor: btn };
  P.innerHTML = padPopHtml();
  P.hidden = false;
  padPopPlace();
  setTimeout(() => {
    const f = P.querySelector('[data-ppo],#ppadd');
    f && f.focus();
  }, 30);
}
function padPopPlace() {
  const P = $('padpop'),
    b = PADPOP.anchor;
  if (!b || P.hidden) return;
  const r = b.getBoundingClientRect(),
    w = P.offsetWidth,
    h = P.offsetHeight,
    m = 8;
  let x = Math.min(Math.max(m, r.left), innerWidth - w - m),
    y = r.top - h - m;
  if (y < m) y = Math.min(innerHeight - h - m, r.bottom + m);
  P.style.left = x + 'px';
  P.style.top = Math.max(m, y) + 'px';
}
function padPopHide() {
  const P = $('padpop');
  if (P.hidden) return;
  P.hidden = true;
  const b = PADPOP.anchor;
  PADPOP = { send: null, anchor: null };
  b && b.focus && b.focus();
}
$('padpop').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  e.stopPropagation();
  if (b.id === 'ppx') padPopHide();
  else if (b.dataset.ppo) padHit(b.dataset.ppo, PADPOP.send ? PADPOP.send() : []);
  else if (b.id === 'ppadd') {
    padPopHide();
    padNewGo();
  }
});
$('padpop').addEventListener('input', e => {
  if (e.target.id !== 'ppvol') return;
  FX.v = +e.target.value;
  FX.m = false;
  fxVolSet();
  $('ppvv').textContent = FX.v + '%';
  e.target.setAttribute('aria-valuetext', FX.v + '%');
});
document.addEventListener(
  'pointerdown',
  e => {
    const P = $('padpop');
    if (P.hidden) return;
    if (P.contains(e.target) || (PADPOP.anchor && PADPOP.anchor.contains(e.target))) return;
    padPopHide();
  },
  true
);
document.addEventListener(
  'keydown',
  e => {
    if (e.key === 'Escape' && !$('padpop').hidden) {
      e.stopPropagation();
      padPopHide();
    }
  },
  true
);
addEventListener('resize', padPopPlace);
addEventListener('scroll', padPopPlace, true);
/* #смена языка обновляет и открытые окна; настоящий номер версии */
let TIL = null;
tiOpen = (f =>
  function (t) {
    TIL = t;
    return f.apply(this, arguments);
  })(tiOpen);
i18n = (f =>
  function () {
    const prev = i18nLang;
    const r = f.apply(this, arguments);
    if (prev === cfg.lang) return r;
    /* окна, которые при открытии пишут даты, языки и числа, рисуются заново на новом языке */
    try {
      if (!$('tid').hidden && TIL) tiOpen(TIL);
    } catch (e) {}
    try {
      if (!$('devs').hidden) devDraw();
    } catch (e) {}
    try {
      if ($('shd') && !$('shd').hidden) shopDraw();
    } catch (e) {}
    try {
      if ($('vmd') && !$('vmd').hidden) vmDraw();
    } catch (e) {}
    try {
      const P = $('padpop');
      if (!P.hidden) {
        P.innerHTML = padPopHtml();
        padPopPlace();
      }
    } catch (e) {}
    try {
      if (!$('rmv').hidden && RM.state !== 'call' && RM.state !== 'reconnecting') rmDraw();
    } catch (e) {}
    try {
      const w = $('rmpadw');
      if (w && !w.hidden) w.innerHTML = rmPadHtml();
    } catch (e) {}
    return r;
  })(i18n);
/* #понятные действия в звонке, «заглушить для меня», единое обращение на «вы» */
/* человека можно заглушить только для себя: его голос пропадает здесь, других это не касается, его микрофон включён */
function rpLocalMute(p, on) {
  if (!p) return;
  p.lm = !!on;
  if (p.au) p.au.muted = p.lm;
  const o = JSON.parse(localStorage.getItem('voxelify-lm') || '{}');
  if (p.lm) o[p.id] = 1;
  else delete o[p.id];
  try {
    localStorage.setItem('voxelify-lm', JSON.stringify(o));
  } catch (e) {}
}
setInterval(() => {
  let o = {};
  try {
    o = JSON.parse(localStorage.getItem('voxelify-lm') || '{}');
  } catch (e) {}
  for (const p of ME.peers.values()) {
    if (o[p.id] && !p.lm) p.lm = true;
    if (p.au && p.au.muted !== !!p.lm) p.au.muted = !!p.lm;
  }
}, 1500);
const pmBtn = (attr, on) =>
  `<button class="tg pmute" ${attr} aria-pressed="${!!on}">${ico(on ? 'mute' : 'vol')} ${esc(tr(on ? 'Unmute this person for me' : 'Mute this person for me'))}</button>`;
/* голосовой канал: окно человека */
function svvVolMute(u) {
  const p = SVV.pcs.get(u);
  if (!p) return;
  $('svqb').insertAdjacentHTML(
    'beforeend',
    `<div class="pmrow">${pmBtn('data-pmu="' + esc(u) + '"', p.lm)}<small class="hint">${esc(tr('Only you stop hearing them. Their microphone stays on for others.'))}</small></div>`
  );
}
if ($('svqb'))
  $('svqb').addEventListener('click', e => {
    const b = e.target.closest('[data-pmu]');
    if (!b) return;
    const p = SVV.pcs.get(b.dataset.pmu);
    rpLocalMute(p, !p.lm);
    b.outerHTML = pmBtn('data-pmu="' + esc(b.dataset.pmu) + '"', p.lm);
  });
/* звонок один на один: рядом с громкостью */
{
  const w = $('clvolw');
  if (w && !$('clpm')) {
    w.insertAdjacentHTML(
      'beforeend',
      `<button class="g" id="clpm" aria-pressed="false" aria-label="${esc(tr('Mute this person for me'))}" title="${esc(tr('Mute this person for me'))}">${ico('vol')}</button>`
    );
    $('clpm').onclick = () => {
      const p = CALL.p;
      if (!p) return;
      rpLocalMute(p, !p.lm);
      const b = $('clpm'),
        l = tr(p.lm ? 'Unmute this person for me' : 'Mute this person for me');
      b.setAttribute('aria-pressed', p.lm);
      b.setAttribute('aria-label', l);
      b.title = l;
      b.innerHTML = ico(p.lm ? 'mute' : 'vol');
    };
  }
}
/* голосовой чат комнаты: кнопка рядом с громкостью каждого */
togRoomDraw = (f =>
  function () {
    f.apply(this, arguments);
    document.querySelectorAll('#tgmem [data-vcv]').forEach(r => {
      const id = r.dataset.vcv,
        p = VC.pcs.get(id);
      if (!p || (r.nextElementSibling && r.nextElementSibling.dataset.vcm)) return;
      const l = tr(p.lm ? 'Unmute this person for me' : 'Mute this person for me');
      r.insertAdjacentHTML(
        'afterend',
        `<button class="g vcm" data-vcm="${esc(id)}" aria-pressed="${!!p.lm}" aria-label="${esc(l)}" title="${esc(l)}">${ico(p.lm ? 'mute' : 'vol')}</button>`
      );
    });
  })(togRoomDraw);
if ($('togb'))
  $('togb').addEventListener('click', e => {
    const b = e.target.closest('[data-vcm]');
    if (!b) return;
    const p = VC.pcs.get(b.dataset.vcm);
    if (!p) return;
    rpLocalMute(p, !p.lm);
    const l = tr(p.lm ? 'Unmute this person for me' : 'Mute this person for me');
    b.setAttribute('aria-pressed', p.lm);
    b.setAttribute('aria-label', l);
    b.title = l;
    b.innerHTML = ico(p.lm ? 'mute' : 'vol');
  });
/* Комнаты: кнопка у каждого человека и то же действие по правой кнопке */
function rmLocalMute(pid) {
  const P = RM.peers.get(pid);
  if (!P) return;
  P.lm = !P.lm;
  if (P.va) P.va.muted = P.lm;
  rmCallDraw();
  toast(trf(P.lm ? 'You don’t hear {name} anymore. Others still do.' : 'You hear {name} again.', { name: P.name }));
}
rmCallDraw = (f =>
  function () {
    f.apply(this, arguments);
    const ul = $('rmppl');
    if (!ul) return;
    ul.querySelectorAll('li[data-pid]').forEach(li => {
      const P = RM.peers.get(li.dataset.pid);
      if (!P || li.querySelector('[data-rmlm]')) return;
      if (P.va && P.va.muted !== !!P.lm) P.va.muted = !!P.lm;
      if (P.lm) {
        const s = li.querySelector('.rmpn small');
        if (s) s.insertAdjacentHTML('afterbegin', `${ico('mute')} ${esc(tr('muted by you'))} · `);
      }
      const l = tr(P.lm ? 'Unmute this person for me' : 'Mute this person for me');
      li.insertAdjacentHTML(
        'beforeend',
        `<button class="g rmlm" data-rmlm="${esc(P.pid)}" aria-pressed="${!!P.lm}" aria-label="${esc(l)}" title="${esc(l)}">${ico(P.lm ? 'mute' : 'vol')}</button>`
      );
    });
  })(rmCallDraw);
$('rmb0').addEventListener('click', e => {
  const b = e.target.closest('[data-rmlm]');
  if (b) rmLocalMute(b.dataset.rmlm);
});
$('rmb0').addEventListener('contextmenu', e => {
  const li = e.target.closest('#rmppl li[data-pid]');
  if (!li) return;
  const P = RM.peers.get(li.dataset.pid);
  if (!P) return;
  e.preventDefault();
  e.stopPropagation();
  showMenu(e.clientX, e.clientY, [
    {
      ic: P.lm ? 'vol' : 'mute',
      l: tr(P.lm ? 'Unmute this person for me' : 'Mute this person for me'),
      f: () => rmLocalMute(P.pid)
    },
    {
      ic: 'vol',
      l: tr('Voices of friends') + '…',
      f: () => {
        const v = $('rmvolp');
        if (v) v.hidden = false;
      }
    }
  ]);
});

/* подсказки (title) следуют за языком: раньше оставались на том, на котором были сделаны */
i18n = (f =>
  function () {
    const r = f.apply(this, arguments);
    document.querySelectorAll('[title]').forEach(e => {
      const o = e.__ot !== undefined ? e.__ot : (e.__ot = unTr(e.getAttribute('title')));
      if (o) e.setAttribute('title', tr(o));
    });
    return r;
  })(i18n);
new MutationObserver(ms => {
  if (cfg.lang === 'en' && !document.querySelector('[title][data-trd]')) return;
  for (const m of ms)
    for (const n of m.addedNodes) {
      if (n.nodeType !== 1) continue;
      for (const e of [n, ...n.querySelectorAll('[title]')])
        if (e.hasAttribute && e.hasAttribute('title') && e.__ot === undefined) {
          e.__ot = unTr(e.getAttribute('title'));
          e.setAttribute('title', tr(e.__ot));
        }
    }
}).observe(document.body, { childList: true, subtree: true });
/* #саундпад и меню открываются поверх окна звонка; меню как в Discord */
/* Окно звонка лежит на слое 350 (а во весь экран видно только его содержимое). Саундпад был на 80, меню на 96, поэтому открывались ПОД ним и торчал лишь край. Теперь оба выше, а во весь экран переезжают внутрь */
function topLayer(el) {
  if (!el) return;
  const fs = document.fullscreenElement,
    host = fs && fs !== document.documentElement ? fs : document.body;
  if (el.parentElement !== host) host.appendChild(el);
}
document.addEventListener('fullscreenchange', () => {
  hideMenu();
  padPopHide();
  topLayer(cm);
  topLayer($('padpop'));
});
/* Голосовая панель часто рисуется заново (кто говорит, состояние друзей). Всплывающее окно помнит кнопку по селектору, не теряет место, а повторное нажатие его закрывает, а не открывает снова */
let PADSEL = '',
  PADHID = { sel: '', at: 0 };
const padSel = b =>
  !b ? '' : b.id ? '#' + CSS.escape(b.id) : b.dataset && b.dataset.vv ? '#svvb [data-vv="' + b.dataset.vv + '"]' : '';
const padPop66 = padPop;
padPop = function (btn, send) {
  const P = $('padpop'),
    sel = padSel(btn);
  topLayer(P);
  if (P.hidden && sel && PADHID.sel === sel && Date.now() - PADHID.at < 400) return; // нажатие, которое только что его закрыло
  if (!P.hidden && sel && sel === PADSEL && PADPOP.anchor !== btn) {
    padPopHide();
    return;
  } // та же кнопка, нарисованная заново
  padPop66(btn, send);
  PADSEL = sel;
};
const padPopHide66 = padPopHide;
padPopHide = function () {
  if (!$('padpop').hidden) PADHID = { sel: PADSEL, at: Date.now() };
  padPopHide66();
};
padPopPlace = function () {
  const P = $('padpop');
  let b = PADPOP.anchor;
  if (!b || P.hidden) return;
  if (!b.isConnected && PADSEL) {
    const n = document.querySelector(PADSEL);
    if (n) b = n;
  }
  if (!b.isConnected) return;
  const r = b.getBoundingClientRect();
  if (!r.width && !r.height) return;
  const w = P.offsetWidth,
    h = P.offsetHeight,
    m = 8;
  let x = Math.min(Math.max(m, r.left + r.width / 2 - w / 2), innerWidth - w - m),
    y = r.top - h - m;
  if (y < m) y = Math.min(innerHeight - h - m, r.bottom + m);
  P.style.left = Math.max(m, x) + 'px';
  P.style.top = Math.max(m, y) + 'px';
};

/* #пункты меню: ползунок и галочка, кроме обычных */
let CMR = [],
  CMK = [];
function cmHtml(items) {
  cmActs = [];
  CMR = [];
  CMK = [];
  const btn = (f, inner, cls, dis) => {
    cmActs.push(f);
    return `<button role="menuitem" data-i="${cmActs.length - 1}"${cls ? ` class="${cls}"` : ''}${dis ? ' disabled' : ''}>${inner}</button>`;
  };
  const ic = it => `<span class="ic" aria-hidden="true">${ico(it.ic)}</span>`;
  return items
    .map(it => {
      if (it.sep) return '<div class="sep" role="separator"></div>';
      const one = it =>
          btn(
            it.f,
            `<span class="ic ic-${it.ic}" aria-hidden="true">${ico(it.ic)}</span><span title="${esc(it.l)}">${esc(it.s || it.l)}</span>`,
            it.on ? 'on' : '',
            it.dis
          ),
        small = it =>
          btn(
            it.f,
            `<span class="ic ic-${it.ic}" title="${esc(it.l)}" aria-label="${esc(it.l)}" role="img">${ico(it.ic)}</span>`,
            it.on ? 'on' : '',
            it.dis
          );
      if (it.quick) return `<div class="qk">${it.quick.map(small).join('')}</div>`;
      if (it.grid) return `<div class="lbl">${esc(it.lbl)}</div><div class="gr">${it.grid.map(one).join('')}</div>`;
      if (it.chips)
        return `<div class="lbl">${esc(it.lbl)}</div><div class="chips${it.emo ? ' emo' : ''}">${it.chips.map(c => btn(c.f, rxH(c.l))).join('')}</div>`;
      if (it.range) {
        CMR.push(it.range);
        const i = CMR.length - 1,
          v = Math.round(+it.range.v || 0);
        return `<div class="cmr"><label for="cmr${i}">${ic(it)}<span>${esc(it.l)}</span><output id="cmro${i}">${v}%</output></label><input type="range" id="cmr${i}" data-r="${i}" min="${it.range.min || 0}" max="${it.range.max || 100}" step="1" value="${v}" aria-valuetext="${v}%"></div>`;
      }
      if (it.check !== undefined) {
        CMK.push(it);
        return `<button role="menuitemcheckbox" aria-checked="${!!it.check}" data-k="${CMK.length - 1}">${ic(it)}<span>${esc(it.l)}</span><i class="cmck" aria-hidden="true">${ico('check')}</i></button>`;
      }
      return btn(
        it.f,
        `${ic(it)}<span>${esc(it.l)}</span>${it.h ? `<small>${esc(it.h)}</small>` : ''}`,
        (it.danger ? 'danger' : '') + (it.on ? ' on' : ''),
        it.dis
      );
    })
    .join('');
}
cm.addEventListener('input', e => {
  const r = e.target.closest('[data-r]');
  if (!r) return;
  const i = +r.dataset.r,
    v = +r.value,
    o = $('cmro' + i);
  if (o) o.textContent = v + '%';
  r.setAttribute('aria-valuetext', v + '%');
  try {
    CMR[i].f(v);
  } catch (x) {}
});
cm.addEventListener('click', e => {
  const b = e.target.closest('[data-k]');
  if (!b) return;
  const it = CMK[+b.dataset.k];
  if (!it) return;
  it.check = !it.check;
  b.setAttribute('aria-checked', it.check);
  try {
    it.f(it.check);
  } catch (x) {}
});

/* #человек в голосовом канале или в списке участников */
function svUserItems(u) {
  const s = SV.sid,
    d = svD() || {},
    m = (SV.mem[s] || {})[u],
    self = u === SV.uid,
    tAdm = d.own === u || svHas(m, (d.P || {}).adm),
    p = SVV.sid === s && SVV.pcs.get(u),
    inV = !!SVV.ch && SVV.sid === s;
  const it = [{ ic: 'user', l: tr('Profile'), f: () => pubOpen(u) }];
  if (!self) {
    const fs = frState(u);
    if (fs === 'ok') it.push({ ic: 'chat', l: tr('Message'), f: () => chatsOpen(u) });
    else if (!fs && myUid()) it.push({ ic: 'userplus', l: tr('Add friend'), f: () => frAdd(u) });
    if ($('svt'))
      it.push({
        ic: 'reply',
        l: tr('Mention'),
        f: () => {
          const t = $('svt');
          t.value += '@' + svU(u).handle + ' ';
          t.focus();
        }
      });
    if (p)
      it.push(
        { sep: 1 },
        { ic: 'vol', l: tr('Volume'), range: { v: p.vol == null ? 100 : p.vol, f: v => rpVol(p, v) } },
        {
          ic: 'mute',
          l: tr('Mute this person for me'),
          check: !!p.lm,
          f: on => {
            rpLocalMute(p, on);
            svDraw();
          }
        }
      );
  } else if (inV)
    it.push(
      { sep: 1 },
      { ic: 'micoff', l: tr('Turn off my microphone'), check: !!ME.mute, f: () => svvAct('mute') },
      { ic: 'headoff', l: tr('Mute everyone for me'), check: !!ME.deaf, f: () => svvAct('deaf') }
    );
  if (m && svCan('adm') && (svOwn() || !tAdm || self) && svRoles().length)
    it.push({ sep: 1 }, { ic: 'award', l: tr('Roles'), f: () => svUR(u) });
  if (!self && svCan('kick') && d.own !== u && (svOwn() || !tAdm)) {
    if ((SV.v[s] || {})[u])
      it.push({
        ic: 'phoneoff',
        l: tr('Disconnect from voice'),
        f: () =>
          svRef(s)
            .collection('v')
            .doc(u)
            .delete()
            .then(() => svLog('vdc', u))
            .catch(svErr)
      });
    if (m)
      it.push(
        svTo(s, u)
          ? { ic: 'timer', l: tr('Remove the timeout'), f: () => svToOff(u) }
          : { ic: 'timer', l: tr('Timeout'), f: () => reopen(svToItems(u)) },
        { sep: 1 },
        {
          ic: 'userx',
          l: tr('Kick'),
          danger: 1,
          f: () =>
            ask(
              'Kick this person from the server?',
              () =>
                svRef(s)
                  .collection('mem')
                  .doc(u)
                  .delete()
                  .then(() => svLog('kick', u))
                  .catch(svErr),
              'Kick',
              true
            )
        },
        { ic: 'x', l: tr('Ban'), danger: 1, f: () => svBanAsk(s, u) }
      );
  }
  /* заблокировать или разблокировать */
  if (u && !self && myUid()) it.push({ sep: 1 }, ...blkItems(u));
  return it;
}

/* #меню сообщения в канале по правой кнопке: реакции, ответ, потом то же, что у ⋯. false — сообщения уже нет */
function svMsgCtx(x, y, row) {
  const m = SV.msgs.find(q => q.id === row.dataset.m);
  if (!m) return false;
  showMenu(
    x,
    y,
    [
      { chips: SVRX.map(e => ({ l: e, f: () => svRx(m.id, e) })), lbl: tr('Reaction'), emo: 1 },
      /* у темы форума кнопки «Ответить» нет */
      ...(row.querySelector('[data-svm="re"]') ? [{ ic: 'reply', l: tr('Reply'), f: () => svReply(m) }] : []),
      { sep: 1 },
      ...svMsgItems(m)
    ],
    row
  );
  return true;
}

/* меню сейчас открывается нашим же событием: второй раз его разбирать не надо */
let CTXSYN = false;
/* Одно место решает, какое меню откроет правая кнопка (или долгое нажатие на телефоне) */
function ctxSpecial(x, y, tg, lp) {
  if (!tg || !tg.closest) return false;
  const sv = !$('svd').hidden;
  const pu = sv && tg.closest('[data-svu]');
  if (pu) {
    svUser(pu.dataset.svu, x, y, pu.closest('.svvu') || pu);
    return true;
  }
  const sm = sv && tg.closest('#svl [data-m]');
  if (sm) return svMsgCtx(x, y, sm);
  const dm = tg.closest('#chb2 .chm[data-mid]');
  if (dm) return dmMsgCtx(x, y, dm);
  /* долгое нажатие на телефоне: передаём меню, сделанным для правой кнопки (комнаты, слушать вместе, люди) */
  if (lp) {
    const o = tg.closest('#rmppl li[data-pid],#tgmem .tgm,[data-uid],[data-chp]');
    if (o) {
      CTXSYN = true;
      try {
        o.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y, view: window }));
      } finally {
        CTXSYN = false;
      }
      return true;
    }
  }
  return false;
}
addEventListener(
  'contextmenu',
  e => {
    const t = e.target;
    if (!t || !t.closest || t.closest('input,textarea,#cm')) return;
    if (Date.now() - lpFired < 900 && cmOpen) {
      if (t.closest('[data-svu],#svl [data-m],#chb2 .chm[data-mid]')) {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    } // Android после долгого нажатия присылает ещё и своё событие
    if (ctxSpecial(e.clientX, e.clientY, t, false)) {
      e.preventDefault();
      e.stopPropagation();
    }
  },
  true
);
