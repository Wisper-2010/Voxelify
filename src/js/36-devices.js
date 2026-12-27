/* ─── Музыка между своими устройствами и в чатах ─── */
/* #музыка идёт прямо с устройства на устройство; сервер только знакомит */
const XF = { busy: {}, q: {}, cur: null, rules: null };
try {
  XF.q = JSON.parse(localStorage.getItem('voxelify-xq') || '{}') || {};
} catch (e) {}
const xqSave = () => {
  try {
    localStorage.setItem('voxelify-xq', JSON.stringify(XF.q));
  } catch (e) {}
};
const xfId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const FDEL = () => firebase.firestore.FieldValue.delete();
/* файлы из чатов остаются только на устройстве отправителя */
const xfCache = () => caches.open('vx-share');
async function shareKeep(blob, meta) {
  const sid = xfId(),
    c = await xfCache();
  await c.put(
    '/vxshare/' + sid,
    new Response(blob, {
      headers: {
        'content-type': blob.type || 'application/octet-stream',
        'x-meta': encodeURIComponent(JSON.stringify(meta || {}))
      }
    })
  );
  return sid;
}
async function shareGet(sid) {
  try {
    const c = await xfCache(),
      r = await c.match('/vxshare/' + sid);
    if (!r) return null;
    let meta = {};
    try {
      meta = JSON.parse(decodeURIComponent(r.headers.get('x-meta') || '{}'));
    } catch (e) {}
    return { blob: await r.blob(), meta };
  } catch (e) {
    return null;
  }
}
async function xfItem(it) {
  const k = it.slice(0, 2),
    id = it.slice(2);
  if (k === 's:') return shareGet(id);
  if (k === 't:') {
    const t = tracks.find(x => String(x.id) === id);
    if (!t) return null;
    let b = null;
    try {
      b = await getBlob(t.id);
    } catch (e) {}
    if (!b) return null;
    const m = { ...t };
    delete m.id;
    delete m.own;
    delete m.durNo;
    return { blob: b, meta: m };
  }
  return null;
}
/* соединение: одно предложение, один ответ, данные идут напрямую */
function iceDone(pc) {
  return new Promise(r => {
    if (pc.iceGatheringState === 'complete') return r();
    const t = setTimeout(r, 4000);
    pc.addEventListener('icegatheringstatechange', () => {
      if (pc.iceGatheringState === 'complete') {
        clearTimeout(t);
        r();
      }
    });
  });
}
async function xfOffer() {
  try {
    await turnGet();
  } catch (e) {}
  const pc = new RTCPeerConnection({ iceServers: ICE }),
    ch = pc.createDataChannel('f', { ordered: true });
  ch.binaryType = 'arraybuffer';
  await pc.setLocalDescription(await pc.createOffer());
  await iceDone(pc);
  return { pc, ch, sdp: pc.localDescription.sdp };
}
async function xfAnswer(sdp) {
  try {
    await turnGet();
  } catch (e) {}
  const pc = new RTCPeerConnection({ iceServers: ICE }),
    chP = new Promise(
      r =>
        (pc.ondatachannel = e => {
          const ch = e.channel;
          ch.binaryType = 'arraybuffer';
          ch._q = [];
          ch.onmessage = m => {
            if (ch._q) ch._q.push(m);
          };
          r(ch);
        })
    );
  await pc.setRemoteDescription({ type: 'offer', sdp });
  await pc.setLocalDescription(await pc.createAnswer());
  await iceDone(pc);
  return { pc, chP, sdp: pc.localDescription.sdp };
}
const chOpen = ch =>
  new Promise((r, j) => {
    if (ch.readyState === 'open') return r();
    const t = setTimeout(() => j(new Error('timeout')), 30000);
    ch.onopen = () => {
      clearTimeout(t);
      r();
    };
    ch.onclose = () => {
      clearTimeout(t);
      j(new Error('closed'));
    };
  });
async function xfSave(out) {
  let n = 0,
    skip = 0,
    full = false;
  for (const x of out) {
    const m = { ...(x.meta || {}) };
    delete m.id;
    delete m.own;
    const fn = m.fn || (m.name || 'track') + '.' + (x.blob.type.split('/')[1] || 'mp3').replace('mpeg', 'mp3');
    if (tracks.find(t => t.fn === fn && t.size === x.blob.size)) {
      skip++;
      continue;
    }
    if (ownN() >= ownMax()) {
      full = true;
      break;
    }
    m.fn = fn;
    m.size = x.blob.size;
    m.added = Date.now();
    delete m.durNo;
    try {
      await putRaw(m, new File([x.blob], fn, { type: x.blob.type }));
    } catch (e) {
      toast(tr('Not enough space on the device'));
      break;
    }
    n++;
  }
  await refresh();
  if (full)
    toast(
      trf(
        'Without a subscription you can keep {n} of your own files. Online tracks from Audius and the Internet Archive are free and without a limit. Open the shop?',
        { n: ownMax() }
      )
    );
  return { n, skip };
}
/* карточка хода передачи */
document.body.insertAdjacentHTML(
  'beforeend',
  '<div id="xfbar" hidden role="status"><span class="xfi"></span><span class="xft"><b></b><small></small></span><i class="xfp"><i></i></i></div>'
);
function xfUI(title, sub, p) {
  const B = $('xfbar');
  if (title === null) {
    B.hidden = true;
    return;
  }
  B.hidden = false;
  B.querySelector('.xfi').innerHTML = ico('devices');
  B.querySelector('b').textContent = title;
  B.querySelector('small').textContent = sub || '';
  B.querySelector('.xfp>i').style.width = Math.round((p || 0) * 100) + '%';
}
const xfMB = n => (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + ' ' + tr('MB');
/* ================= #Мои устройства: нажмите на устройство — музыка уйдёт туда (сразу или когда оба в сети) ================= */
const devDoc = id => devCol().doc(id);
async function xfDevSend(to, items) {
  items = [...new Set(items)].slice(0, 500);
  if (!items.length) {
    toast(tr('Nothing to send'));
    return;
  }
  const id = xfId(),
    d = DEV.list[to] || {};
  XF.q[id] = { to, items, at: Date.now() };
  xqSave();
  try {
    await devDoc(to).set({ xq: { id, from: DEV.id, fn: devName(), c: items.length, at: Date.now() } }, { merge: true });
    const on = Date.now() - (+d.at || 0) < 120000;
    toast(
      on
        ? trf('Sending to “{d}”…', { d: d.n || tr('Device') })
        : trf('“{d}” is offline. The music goes there as soon as both devices are online with Voxelify open.', {
            d: d.n || tr('Device')
          })
    );
  } catch (e) {
    toast(tr('Couldn’t reach Google. Check the internet and try again.'));
  }
}
devUI = (f =>
  function () {
    f.apply(this, arguments);
    try {
      xfDevTick();
    } catch (e) {}
  })(devUI);
setInterval(() => {
  try {
    xfDevTick();
  } catch (e) {}
}, 5000);
/* что отправлять: трек, плейлист, избранное, всё */
const xfOwn = t => t && !t.stream && !t.radio && !t.srcu && !t.auid && !t.ls && typeof t.id === 'number';
devDraw = (f =>
  function () {
    f.apply(this, arguments);
    const b = $('devb'),
      L = devLive();
    if (!b || !myUid()) return;
    const rows = [...b.querySelectorAll('.devr:not(.me)')];
    rows.forEach((r, i) => {
      const id = L[i] && L[i][0];
      if (!id || r.querySelector('[data-xfs]')) return;
      r.insertAdjacentHTML(
        'beforeend',
        `<button class="tg xfsb" data-xfs="${esc(id)}">${ico('upload')} ${esc(tr('Send music'))}</button>`
      );
    });
    const qn = Object.keys(XF.q).length;
    if (qn && !b.querySelector('.xfq'))
      b.insertAdjacentHTML(
        'beforeend',
        `<p class="hint xfq">${esc(trf('Waiting to send: {n}. It goes as soon as the other device is online.', { n: qn }))} <button class="lnk" id="xfqx">${esc(tr('Cancel'))}</button></p>`
      );
  })(devDraw);
$('devb').addEventListener('click', e => {
  const b = e.target.closest('[data-xfs]');
  if (b) {
    const id = b.dataset.xfs,
      own = tracks.filter(xfOwn),
      fv = own.filter(t => favs.has(t.id)),
      r = b.getBoundingClientRect(),
      mk = L => L.map(t => 't:' + t.id);
    showMenu(r.left, r.bottom + 4, [
      { ic: 'note', l: trf('All my files ({n})', { n: own.length }), f: () => xfDevSend(id, mk(own)) },
      { ic: 'heart', l: trf('Favorites ({n})', { n: fv.length }), f: () => xfDevSend(id, mk(fv)) },
      ...pls.map(p => {
        const L = own.filter(t => p.ids.includes(t.id));
        return { ic: 'list', l: `${p.name} (${L.length})`, f: () => xfDevSend(id, mk(L)) };
      }),
      ...(queue[idx] && xfOwn(queue[idx])
        ? [{ ic: 'play', l: tr('The track that is playing'), f: () => xfDevSend(id, ['t:' + queue[idx].id]) }]
        : [])
    ]);
    return;
  }
  if (e.target.closest('#xfqx')) {
    XF.q = {};
    xqSave();
    devDraw();
  }
});
/* ================= #Музыка в чатах и каналах: хранится только у отправителя, друг берёт её прямо с его устройства ================= */
async function xfRulesOk() {
  if (XF.rules !== null) return XF.rules;
  try {
    const r = FB.db.collection('xf').doc('probe_' + myUid());
    await r.set({ a: myUid(), b: myUid(), by: myUid(), ad: DEV.id, bd: DEV.id, s: '', st: 'probe', at: Date.now() });
    await r.delete();
    XF.rules = true;
  } catch (e) {
    XF.rules = false;
  }
  return XF.rules;
}
async function xfShareMsg(f) {
  if (!FB || !myUid() || !(isAud(f.type) || isAud(f.name)) || f.size > 300 * 1048576 || !('caches' in window)) return null;
  if (!(await xfRulesOk())) return null;
  const sid = await shareKeep(f, { name: f.name.replace(/\.[^.]+$/, ''), fn: f.name });
  return {
    n: String(f.name).slice(0, 120),
    size: f.size,
    type: String(f.type || '').slice(0, 80),
    parts: 0,
    mid: 'p2p_' + sid,
    p2p: { u: myUid(), d: DEV.id, s: sid }
  };
}
fileSend = (f0 =>
  async function (f) {
    const m = f && (await xfShareMsg(f));
    if (!m) return f0.apply(this, arguments);
    await msgSend({ file: m });
  })(fileSend);
const XFG = {};
async function xfPull(p, name) {
  if (XFG[p.s]) return XFG[p.s];
  const had = await rcvGet('f|' + p.s);
  if (had) return (XFG[p.s] = new File([had.blob], name || 'track', { type: had.blob.type }));
  if (p.u === myUid() && p.d === DEV.id) {
    const x = await shareGet(p.s);
    if (x) return (XFG[p.s] = new File([x.blob], name || 'track', { type: x.blob.type }));
  }
  const ref = FB.db.collection('xf').doc(xfId());
  let A = null,
    un = null;
  xfUI(tr('Getting the file from the sender'), tr('Connecting…'), 0);
  try {
    await ref.set({ a: p.u, ad: p.d, s: p.s, b: myUid(), bd: DEV.id, by: myUid(), st: 'req', at: Date.now() });
    const offer = await new Promise((r, j) => {
      const t = setTimeout(() => j(new Error('offline')), 25000);
      un = ref.onSnapshot(
        s => {
          const d = s.data();
          if (d && d.st === 'offer' && d.offer) {
            clearTimeout(t);
            r(d.offer);
          }
        },
        () => {}
      );
    });
    un && un();
    A = await xfAnswer(offer);
    await ref.update({ st: 'ans', answer: A.sdp });
    const ch = await Promise.race([A.chP, new Promise((r, j) => setTimeout(() => j(new Error('timeout')), 30000))]);
    const out = await xfTake(ch, (g, t) =>
      xfUI(tr('Getting the file from the sender'), `${xfMB(g)} / ${xfMB(t)}`, t ? g / t : 0)
    );
    xfUI(null);
    const x = out[0];
    if (!x) throw new Error('empty');
    rcvKeep('f|' + p.s, { blob: x.blob, ext: '' });
    return (XFG[p.s] = new File([x.blob], name || x.meta.fn || 'track', { type: x.blob.type }));
  } catch (e) {
    xfUI(null);
    try {
      un && un();
    } catch (x) {}
    if (e && e.message === 'offline')
      toast(tr('The sender is offline. Music in chats goes straight from the sender’s device: try again when they are online.'));
    throw e;
  } finally {
    ref.delete().catch(() => {});
    try {
      A && A.pc.close();
    } catch (e) {}
  }
}
fileGet = (f0 =>
  async function (m) {
    return m && m.file && m.file.p2p ? xfPull(m.file.p2p, m.file.n) : f0.apply(this, arguments);
  })(fileGet);
/* устройство отправителя раздаёт файлы, которыми поделилось. Часы у людей расходятся, поэтому запас по времени большой */
const XFS = { uid: '', un: null };
function xfServe() {
  const u = myUid();
  if (u === XFS.uid) return;
  if (XFS.un) {
    try {
      XFS.un();
    } catch (e) {}
    XFS.un = null;
  }
  XFS.uid = u;
  if (!u || !FB) return;
  XFS.un = FB.db
    .collection('xf')
    .where('a', '==', u)
    .onSnapshot(
      s => {
        s.docs.forEach(d => {
          const x = d.data();
          if (x.st === 'req' && x.ad === DEV.id && !XF.busy['p' + d.id] && Math.abs(Date.now() - (+x.at || 0)) < 900000) {
            XF.busy['p' + d.id] = 1;
            xfServeOne(d.ref, x).finally(() =>
              setTimeout(() => {
                delete XF.busy['p' + d.id];
              }, 60000)
            );
          }
        });
      },
      () => {}
    );
}
async function xfServeOne(ref, x) {
  let o = null,
    un = null;
  try {
    if (!(await shareGet(x.s))) return;
    o = await xfOffer();
    await ref.update({ st: 'offer', offer: o.sdp });
    const ans = await new Promise((r, j) => {
      const t = setTimeout(() => j(new Error('timeout')), 30000);
      un = ref.onSnapshot(
        s => {
          const d = s.data();
          if (d && d.st === 'ans' && d.answer) {
            clearTimeout(t);
            r(d.answer);
          }
        },
        () => {}
      );
    });
    un && un();
    await o.pc.setRemoteDescription({ type: 'answer', sdp: ans });
    await chOpen(o.ch);
    await xfPump(o.ch, ['s:' + x.s]);
  } catch (e) {
  } finally {
    try {
      un && un();
    } catch (e) {}
    try {
      o && o.pc.close();
    } catch (e) {}
  }
}
setInterval(() => {
  if (fbOn() && FB) xfServe();
}, 3000);
/* #каждый статус снова на 1 месяц: VIP 100 ₽, Premium 200 ₽, Legend 500 ₽ */
SHDEF.p = { vip: [100, 1.2, 'm'], prem: [200, 2.4, 'm'], leg: [500, 6, 'm'] };
{
  const q = HLQ.find(x => x[0] === 'month');
  if (q) q[1] = 'What happens when the month ends?';
}
hlA = (f =>
  function (k) {
    if (k === 'month')
      return `<p>${esc(tr('VIP, Premium and Legend last a month. When it ends, the status, its frame and its background go away; everything else stays.'))}</p><p>${esc(tr('To extend, buy the same status again: press “Extend”. The new month is added to the time you have left.'))}</p>`;
    return f(k);
  })(hlA);
/* #«в сети» больше не зависит от часов устройств; спящий телефон получает сигнал */
const DSEEN = { raw: {}, loc: {} };
devUI = (f =>
  function () {
    const now = Date.now();
    for (const [id, d] of Object.entries(DEV.list)) {
      if (id === DEV.id || !d) continue;
      const r = +d.at || 0;
      if (DSEEN.raw[id] === undefined) {
        DSEEN.raw[id] = r;
        DSEEN.loc[id] = Math.min(now, r);
      } else if (r !== DSEEN.raw[id]) {
        DSEEN.raw[id] = r;
        DSEEN.loc[id] = now;
      }
      d.at = DSEEN.loc[id];
    }
    return f.apply(this, arguments);
  })(devUI);
/* пульс идёт, пока страница открыта, даже если ничего не меняется */
setInterval(() => {
  if (DEV.uid && FB && document.visibilityState === 'visible')
    devCol()
      .doc(DEV.id)
      .set({ at: Date.now(), n: devName() }, { merge: true })
      .catch(() => {});
}, 25000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && DEV.uid && FB) {
    devCol()
      .doc(DEV.id)
      .set({ at: Date.now() }, { merge: true })
      .catch(() => {});
    setTimeout(() => {
      try {
        xfDevTick();
      } catch (e) {}
    }, 1500);
  }
});
xfDevSend = (f =>
  async function (to, items) {
    const d = DEV.list[to] || {},
      on = Date.now() - (+d.at || 0) < 120000;
    await f.apply(this, arguments);
    if (!on && items && items.length) {
      const A = AUTH3();
      if (A.worker && A.vapid) {
        pushTo(myUid());
        toast(
          trf('Voxelify on “{d}” is closed or in the background. I sent it a notification: tap it, and the music arrives.', {
            d: d.n || tr('Device')
          })
        );
      } else
        toast(
          trf('Voxelify on “{d}” is closed or in the background. Open it there, and the music arrives by itself.', {
            d: d.n || tr('Device')
          })
        );
    }
  })(xfDevSend);
/* #отправка на устройство больше не ждёт «в сети»; в выборе видно, какое устройство действительно здесь */
const devAgo = id => {
  const t = DSEEN.loc[id] || +(DEV.list[id] || {}).at || 0;
  return t ? Math.max(0, Math.round((Date.now() - t) / 1000)) : 1e9;
};
function devStatus(id) {
  const s = devAgo(id);
  return s < 120
    ? '● ' + tr('online')
    : s < 3600
      ? trf('{m} min ago', { m: Math.max(1, Math.round(s / 60)) })
      : s < 86400
        ? trf('{h} h ago', { h: Math.round(s / 3600) })
        : trf('{d} d ago', { d: Math.round(s / 86400) });
}
/* проверить, не ждёт ли отправка другое устройство */
async function xfDevTick() {
  if (!DEV.uid || !FB) return;
  const me = DEV.list[DEV.id] || {};
  if (me.xq && me.xq.id && !XF.busy['q' + me.xq.id] && Date.now() - (+me.xq.at || 0) < 14 * 864e5) {
    const q = me.xq;
    XF.busy['q' + q.id] = 1;
    devDoc(q.from)
      .set({ xpk: { id: q.id, to: DEV.id, at: Date.now() } }, { merge: true })
      .catch(() => {});
    setTimeout(() => {
      delete XF.busy['q' + q.id];
    }, 20000);
  }
  if (me.xpk && XF.q[me.xpk.id] && !XF.busy['s' + me.xpk.id]) {
    const pk = me.xpk,
      job = XF.q[pk.id];
    XF.busy['s' + pk.id] = 1;
    devDoc(DEV.id)
      .set({ xpk: FDEL() }, { merge: true })
      .catch(() => {});
    xfDevRun(pk.id, job).finally(() => {
      delete XF.busy['s' + pk.id];
    });
  }
  if (me.xf && me.xf.offer && !XF.busy['r' + me.xf.id]) {
    const x = me.xf;
    XF.busy['r' + x.id] = 1;
    devDoc(DEV.id)
      .set({ xf: FDEL(), xq: FDEL() }, { merge: true })
      .catch(() => {});
    xfDevRecv(x).finally(() => {
      setTimeout(() => {
        delete XF.busy['r' + x.id];
      }, 5000);
    });
  }
  if (me.xfa && XF.cur && me.xfa.id === XF.cur.id && !XF.cur.ans) {
    XF.cur.ans = 1;
    devDoc(DEV.id)
      .set({ xfa: FDEL() }, { merge: true })
      .catch(() => {});
    try {
      await XF.cur.pc.setRemoteDescription({ type: 'answer', sdp: me.xfa.answer });
    } catch (e) {}
  }
}
/* выбрать музыку для отправки на устройство */
function xfPick(items) {
  const L = devLive();
  if (!myUid()) {
    toast(tr('Sign in with Google or e-mail on each device, and you can see and control the music on all of them.'));
    return;
  }
  if (!L.length) {
    toast(tr('Open Voxelify on your phone or computer with the same account, and it will appear here.'));
    return;
  }
  const nm = {};
  L.forEach(([, d]) => {
    const n = d.n || tr('Device');
    nm[n] = (nm[n] || 0) + 1;
  });
  const S = L.slice().sort((x, y) => devAgo(x[0]) - devAgo(y[0]));
  const r = ctxXY && ctxXY[0] ? ctxXY : [innerWidth / 2, innerHeight / 2];
  showMenu(
    r[0],
    r[1],
    S.map(([id, d]) => {
      const n = d.n || tr('Device');
      return {
        ic: 'devices',
        l: n + (nm[n] > 1 ? ' #' + id.slice(-3) : '') + ' · ' + devStatus(id),
        f: () => xfDevSend(id, items)
      };
    })
  );
}
devDraw = (f =>
  function () {
    f.apply(this, arguments);
    const b = $('devb'),
      L = devLive();
    if (!b || !myUid()) return;
    const rows = [...b.querySelectorAll('.devr:not(.me)')];
    rows.forEach((r, i) => {
      const id = L[i] && L[i][0];
      const sm = r.querySelector('.dvt small');
      if (id && sm && !sm.querySelector('.dvst'))
        sm.insertAdjacentHTML('beforeend', ` <span class="dvst">· ${esc(devStatus(id))}</span>`);
    });
    if (!b.querySelector('.dvcl') && L.some(([id]) => devAgo(id) > 7 * 86400))
      b.insertAdjacentHTML(
        'beforeend',
        `<button class="lnk dvcl" id="dvcl">${esc(tr('Remove devices not seen for a week'))}</button>`
      );
  })(devDraw);
$('devb').addEventListener('click', async e => {
  if (!e.target.closest('#dvcl')) return;
  for (const [id] of devLive())
    if (devAgo(id) > 7 * 86400)
      await devDoc(id)
        .delete()
        .catch(() => {});
  toast(tr('Done'));
});
/* #одна кнопка на телефоне забирает всю музыку с компьютера */
const xfKey = t => (t.fn || t.name || '') + '|' + (+t.size || 0);
async function xfGrab(from) {
  const d = DEV.list[from] || {},
    dn = d.n || tr('Device'),
    id = xfId();
  try {
    await devDoc(from).set(
      { xreq: { id, to: DEV.id, fn: devName(), have: tracks.filter(xfOwn).map(xfKey).slice(0, 1500), at: Date.now() } },
      { merge: true }
    );
    if (devAgo(from) >= 120) {
      const A = AUTH3();
      if (A.worker && A.vapid) pushTo(myUid());
    }
    toast(trf('Asked “{d}” for the music. If Voxelify is closed there, open it, and everything arrives.', { d: dn }));
  } catch (e) {
    toast(tr('Couldn’t reach Google. Check the internet and try again.'));
  }
}
xfDevTick = (f =>
  async function () {
    await f.apply(this, arguments);
    if (!DEV.uid || !FB) return;
    const me = DEV.list[DEV.id] || {};
    /* компьютер: кто-то просит всю мою музыку */
    if (me.xreq && me.xreq.id && !XF.busy['g' + me.xreq.id]) {
      const g = me.xreq;
      XF.busy['g' + g.id] = 1;
      devDoc(DEV.id)
        .set({ xreq: FDEL() }, { merge: true })
        .catch(() => {});
      const have = new Set(g.have || []),
        items = tracks
          .filter(xfOwn)
          .filter(t => !have.has(xfKey(t)))
          .map(t => 't:' + t.id);
      if (!items.length)
        devDoc(g.to)
          .set({ xmsg: { t: 'none', fn: devName(), at: Date.now() } }, { merge: true })
          .catch(() => {});
      else {
        XF.q[g.id] = { to: g.to, items, at: Date.now() };
        xqSave();
        devDoc(g.to)
          .set({ xq: { id: g.id, from: DEV.id, fn: devName(), c: items.length, at: Date.now() } }, { merge: true })
          .catch(() => {});
        toast(trf('“{d}” takes your music: {n}', { d: g.fn || tr('Device'), n: items.length }));
      }
    }
    /* телефон: короткий ответ */
    if (me.xmsg && !XF.busy['m' + me.xmsg.at]) {
      XF.busy['m' + me.xmsg.at] = 1;
      devDoc(DEV.id)
        .set({ xmsg: FDEL() }, { merge: true })
        .catch(() => {});
      if (me.xmsg.t === 'none') toast(trf('All the music from “{d}” is already here.', { d: me.xmsg.fn || tr('Device') }));
    }
  })(xfDevTick);
devDraw = (f =>
  function () {
    f.apply(this, arguments);
    const b = $('devb'),
      L = devLive();
    if (!b || !myUid() || !L.length) return;
    const rows = [...b.querySelectorAll('.devr:not(.me)')];
    rows.forEach((r, i) => {
      const id = L[i] && L[i][0];
      if (id && !r.querySelector('[data-xgr]'))
        r.insertAdjacentHTML(
          'beforeend',
          `<button class="tg xfsb" data-xgr="${esc(id)}">${ico('dl')} ${esc(tr('Take all'))}</button>`
        );
    });
    b.querySelectorAll('.dvst').forEach(s => {
      if (s.textContent.includes('●')) s.remove();
    });
    if (!b.querySelector('.xgrab')) {
      const best = L.slice().sort((x, y) => devAgo(x[0]) - devAgo(y[0]))[0];
      b.insertAdjacentHTML(
        'afterbegin',
        `<button class="tgbig xgrab" data-xgr="${esc(best[0])}">${ico('dl')} ${esc(trf('Take all music from “{d}”', { d: best[1].n || tr('Device') }))}</button>`
      );
    }
  })(devDraw);
$('devb').addEventListener('click', e => {
  const b = e.target.closest('[data-xgr]');
  if (b) xfGrab(b.dataset.xgr);
});
/* та же кнопка в настройках, рядом с резервной копией */
{
  const s = $('bsend');
  if (s && !$('bgrab')) {
    s.insertAdjacentHTML(
      'afterend',
      ` <button id="bgrab" class="tg"><i data-i="dl"></i> ${esc(tr('Take music from my other device'))}</button>`
    );
    $('bgrab').onclick = () => {
      devsOpen();
    };
  }
}
/* #устройство, потерявшее вход в облако, говорит об этом и входит снова в одно нажатие */
DEV.err = '';
function devStart() {
  const u = myUid();
  if (u === DEV.uid) return;
  if (DEV.unsub) {
    try {
      DEV.unsub();
    } catch (e) {}
    DEV.unsub = null;
  }
  DEV.uid = u;
  DEV.list = {};
  DEV.err = '';
  devUI();
  if (!u || !FB) return;
  DEV.unsub = devCol().onSnapshot(
    s => {
      DEV.err = '';
      DEV.list = {};
      s.docs.forEach(d => {
        DEV.list[d.id] = d.data();
      });
      const me = DEV.list[DEV.id];
      if (me && me.cmd && +me.cmd.at > DEV.seen) {
        DEV.seen = +me.cmd.at;
        try {
          localStorage.setItem('voxelify-devseen', DEV.seen);
        } catch (e) {}
        if (Date.now() - me.cmd.at < 60000) devCmd(me.cmd);
      }
      devUI();
    },
    e => {
      DEV.err = (e && e.code) || 'error';
      setTimeout(() => {
        if (DEV.err) DEV.uid = '';
      }, 30000);
      if (!$('devs').hidden) devDraw();
    }
  );
  devPush(true);
}
function cloudState() {
  if (!myUid()) return '';
  if (!fbOn()) return '';
  if (!FB) return 'nofb';
  const cu = FB.auth && FB.auth.currentUser;
  if (!cu) return 'out';
  if (cu.uid !== myUid()) return 'other';
  if (DEV.err) return 'err';
  return '';
}
async function cloudFix() {
  const st = cloudState(),
    a = accCur(),
    pv = (a && a.google && a.google.prov) || '';
  if (st === 'nofb') {
    const fb = await fbInit();
    if (fb) {
      DEV.uid = '';
      devStart();
      setTimeout(() => devsOpen(), 1500);
    }
    return;
  }
  if (pv === 'GitHub') return wkSignIn('github');
  if (pv === 'Discord') return wkSignIn('discord');
  if (pv === 'Yandex') return wkSignIn('yandex');
  if (pv === 'e-mail') {
    hideAnim($('devs'));
    showAnim($('prof'));
    profEd = false;
    accView = 'switch';
    profDraw();
    return;
  }
  await gSignIn();
  DEV.uid = '';
  setTimeout(() => {
    devStart();
    devsOpen();
  }, 2500);
}
devDraw = (f =>
  function () {
    f.apply(this, arguments);
    const b = $('devb');
    if (!b) return;
    const st = cloudState();
    const old = b.querySelector('.clwarn');
    if (old) old.remove();
    if (!st) return;
    const msg = {
      nofb: 'This device is not connected to the cloud right now, so it doesn’t see your other devices.',
      out: 'On this device the sign-in to the cloud ran out, so your other devices don’t see it. Sign in again with the same account.',
      other:
        'This device is signed in to the cloud with another account. Sign in again with the account you use on your other devices.',
      err: 'The cloud doesn’t answer this device. Sign in again, and it will see your other devices.'
    }[st];
    b.insertAdjacentHTML(
      'afterbegin',
      `<div class="clwarn">${ico('shield')}<div><b>${esc(tr('No connection with your other devices'))}</b><small>${esc(tr(msg))}${DEV.err ? ' (' + esc(DEV.err) + ')' : ''}</small><button class="tgbig" id="clfix">${esc(tr(st === 'nofb' ? 'Connect' : 'Sign in again'))}</button></div></div>`
    );
    $('clfix').onclick = cloudFix;
  })(devDraw);
/* то же предупреждение появляется само один раз, если передача музыки не может работать */
setInterval(() => {
  const st = cloudState();
  if (st && st !== 'nofb' && !sessionStorage.getItem('vx-clw') && Object.keys(XF.q || {}).length) {
    try {
      sessionStorage.setItem('vx-clw', '1');
    } catch (e) {}
    toast(tr('No connection with your other devices'));
  }
}, 15000);
/* #безопасный импорт копии, настоящая проверка повторов, без утечек в durOf */
/* читает и проверяет всю копию до любой записи: заголовок, размер каждого трека, каждый звуковой блок */
async function bkRead(f) {
  if (!f || f.size < 11) throw new Error('bad');
  const head = new Uint8Array(await f.slice(0, 11).arrayBuffer());
  if (new TextDecoder().decode(head.slice(0, 7)) !== 'VOXBK1\n') throw new Error('bad');
  const hl = new DataView(head.buffer).getUint32(7);
  if (!hl || 11 + hl > f.size) throw new Error('cut');
  let H;
  try {
    H = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await f.slice(11, 11 + hl).arrayBuffer()));
  } catch (e) {
    throw new Error('cut');
  }
  if (!H || typeof H !== 'object' || !Array.isArray(H.tracks)) throw new Error('bad');
  let off = 11 + hl;
  const B = [];
  for (const m of H.tracks) {
    const sz = m && m.size;
    if (!m || typeof m !== 'object' || !Number.isSafeInteger(sz) || sz < 0) throw new Error('bad');
    if (off + sz > f.size) throw new Error('cut');
    B.push({ off, size: sz });
    off += sz;
  }
  return { H, B };
}
/* два файла — один трек, только если совпали все байты */
async function sameBytes(a, b) {
  if (!a || !b || a.size !== b.size) return false;
  const S = 1 << 20;
  for (let o = 0; o < a.size; o += S) {
    const [x, y] = await Promise.all([a.slice(o, o + S).arrayBuffer(), b.slice(o, o + S).arrayBuffer()]),
      u = new Uint8Array(x),
      v = new Uint8Array(y);
    for (let i = 0; i < u.length; i++) if (u[i] !== v[i]) return false;
  }
  return true;
}
async function bkDup(m, blob) {
  for (const x of tracks) {
    if (x.size !== m.size || (x.name !== m.name && !(m.fn && x.fn === m.fn))) continue;
    let b = null;
    try {
      b = await getBlob(x.id);
    } catch (e) {}
    if (b && (await sameBytes(b, blob))) return x;
  }
  return null;
}
async function importBackup(f) {
  let R;
  try {
    R = await bkRead(f);
  } catch (e) {
    toast(tr(e && e.message === 'cut' ? 'The backup is damaged or cut short. Nothing was imported.' : 'Not a Voxelify backup'));
    return false;
  }
  const { H, B } = R;
  try {
    let n = 0,
      sk = 0;
    const ids = [];
    for (let i = 0; i < H.tracks.length; i++) {
      const m = H.tracks[i],
        blob = f.slice(B[i].off, B[i].off + B[i].size, m.mime || '');
      const dup = await bkDup(m, blob);
      if (dup) {
        sk++;
        ids.push(dup.id);
        continue;
      }
      const meta = { ...m };
      delete meta.mime;
      ids.push(await putRaw(meta, blob));
      n++;
    }
    (H.favs || []).forEach(i => {
      if (ids[i] != null) favs.add(ids[i]);
    });
    saveFav();
    (H.pls || []).forEach(q => {
      let p = pls.find(z => z.name === q.name) || plNew(q.name);
      if (p)
        (q.ids || []).forEach(i => {
          if (ids[i] != null) plAdd(p.id, ids[i]);
        });
    });
    if (H.lh) {
      Object.entries(H.lh).forEach(([i, v]) => {
        const id = ids[+i];
        if (id != null && v && !lh[id]) lh[id] = v;
      });
      saveHist();
    }
    if (H.ls && typeof H.ls.sec === 'number' && H.ls.sec > ls.sec) {
      const tt = {};
      Object.entries(H.ls.t || {}).forEach(([i, v]) => {
        const id = ids[+i];
        if (id != null) tt[id] = v;
      });
      ls = { ...ls, ...H.ls, t: { ...ls.t, ...tt } };
      saveStats();
    }
    if (H.cfg) {
      Object.assign(cfg, H.cfg);
      clampCfg();
      persist();
      if (snap) snap = { ...cfg };
      restyle();
    }
    await refresh();
    toast(trf('Imported {n}, skipped {s} duplicates', { n, s: sk }));
    return true;
  } catch (e) {
    toast(tr('Not a Voxelify backup'));
    return false;
  }
}
/* длина трека: временный адрес и таймер освобождаются при удаче, ошибке чтения и по времени */
function durOf(t) {
  return new Promise(res => {
    let u = null,
      tm = 0,
      au = null,
      done = false;
    const end = v => {
      if (done) return;
      done = true;
      clearTimeout(tm);
      if (au) {
        au.onloadedmetadata = au.onerror = null;
        try {
          au.removeAttribute('src');
          au.load();
        } catch (e) {}
      }
      if (u) {
        URL.revokeObjectURL(u);
        u = null;
      }
      res(v);
    };
    (async () => {
      try {
        const b = await getBlob(t.id);
        if (!b) return end(0);
        au = new Audio();
        au.preload = 'metadata';
        au.onloadedmetadata = () => end(isFinite(au.duration) ? au.duration : 0);
        au.onerror = () => end(0);
        tm = setTimeout(() => end(0), 4000);
        u = URL.createObjectURL(b);
        au.src = u;
      } catch (e) {
        end(0);
      }
    })();
  });
}
/* #тишина. Звуков интерфейса нет, проверка звука играет только по кнопке «Слушать» */
/* 1. щелчки интерфейса и звуки «секретного достижения» убраны (функция осталась, чтобы старые вызовы ничего не ломали) */
uiPlay = function () {};
if (cfg.ui !== 'off') {
  cfg.ui = 'off';
  persist();
}
{
  const u = $('uitest');
  const f = u && u.closest('.fld');
  if (f) f.hidden = true;
}
if (typeof vmDraw === 'function')
  vmDraw = (f =>
    function () {
      const r = f.apply(this, arguments);
      const b = $('vmdb');
      if (b)
        b.querySelectorAll('h4').forEach(h => {
          if (h.textContent === tr('Interface clicks')) h.remove();
        });
      return r;
    })(vmDraw);
/* 2. проверочный тон: больше не на каждое движение громкости или эквалайзера, только по «Слушать» */
const soundTone = soundCheck;
soundCheck = function () {};
{
  const bm = $('boostmax');
  if (bm && !$('eqtest')) {
    bm.insertAdjacentHTML('afterend', ` <button id="eqtest" class="tg">${ico('play')} ${esc(tr('Listen'))}</button>`);
    $('eqtest').onclick = () => {
      if (isPlaying()) {
        toast(tr('The music is playing: listen to the changes in it.'));
        return;
      }
      soundTone();
    };
  }
}
/* 3. пустая библиотека: одна кнопка */
document.addEventListener('click', e => {
  if (e.target.closest && e.target.closest('#emptyadd')) $('file').click();
});
