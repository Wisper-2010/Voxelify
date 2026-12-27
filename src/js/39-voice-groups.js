/* ─── Голос как в Discord, звонки в группах, несколько экранов ─── */
/* ================= #Голос как в Discord, звонки в группах, несколько экранов сразу, треки в чатах ================= */
/* #микрофон и звук как в Discord: «Не слышать» выключает и микрофон; нажатие на микрофон в этом режиме включает оба; Ctrl+Shift+M и Ctrl+Shift+D работают в звонке и голосовом канале */
function vxMuteTap() {
  if (ME.deaf) {
    ME.deaf = false;
    ME.mute = false;
  } else ME.mute = !ME.mute;
  CALL.mute = ME.mute;
  mePush();
}
function vxDeafTap() {
  ME.deaf = !ME.deaf;
  mePush();
}
/* #клавиши в звонке: микрофон, наушники и беруши. Меняются в Настройках и в настройках звонка, хранятся в VO.kb. Чтобы добавить клавишу: строка в KBA (ключ, значок, название, строка для списка «?», что сделать) и клавиша по умолчанию в VO.kb, файл 28 */
const KBA = [
  ['m', 'mic', 'Microphone', 'Microphone in a call', () => vxMuteTap()],
  ['d', 'head', 'Headphones', 'Headphones in a call', () => vxDeafTap()],
  ['e', 'ear', 'Earplugs', 'Earplugs in a call', () => vxEarTap()]
];
/* какую клавишу сейчас меняют */
let kbWait = '';
const kbName = c => String(c || '').replace(/^(Key|Digit|Numpad)/, '');
function kbHtml() {
  return `<div class="fld kbset"><span>${esc(tr('Keys in a call'))}</span><div class="rb wrap">${KBA.map(
    ([k, ic, n]) =>
      `<button class="tg${kbWait === k ? ' on' : ''}" data-kb="${k}">${ico(ic)} ${esc(tr(n))} <kbd>${esc(kbWait === k ? tr('Press a key') : kbName(VO.kb[k]))}</kbd></button>`
  ).join('')}</div></div>`;
}
function kbDraw() {
  document.querySelectorAll('.kbset').forEach(x => (x.outerHTML = kbHtml()));
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-kb]');
  if (!b && !kbWait) return;
  kbWait = b && kbWait !== b.dataset.kb ? b.dataset.kb : '';
  kbDraw();
});
addEventListener(
  'keydown',
  e => {
    const c = e.code;
    if (kbWait) {
      if (/^(Shift|Control|Alt|Meta)/.test(c) || !c) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (c !== 'Escape') {
        /* клавиша уже занята другим действием: они меняются местами */
        const o = Object.keys(VO.kb).find(k => VO.kb[k] === c);
        if (o) VO.kb[o] = VO.kb[kbWait];
        VO.kb[kbWait] = c;
        voSave();
      }
      kbWait = '';
      kbDraw();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || (VO.ptt && c === VO.key)) return;
    const g = e.target;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(g.tagName) || g.isContentEditable) return;
    const x = KBA.find(k => VO.kb[k[0]] === c);
    if (!x || !(inCall() || SVV.ch)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) x[4]();
  },
  true
);
$('callui').addEventListener(
  'click',
  e => {
    const b = e.target.closest('#clmute,#cldeaf');
    if (!b) return;
    e.stopPropagation();
    b.id === 'clmute' ? vxMuteTap() : vxDeafTap();
  },
  true
);
/* пока выключен звук, кнопка микрофона тоже показывает «выкл.», как в Discord */
const vxAsMuted = f =>
  function () {
    const m = ME.mute;
    if (ME.deaf) ME.mute = true;
    try {
      return f.apply(this, arguments);
    } finally {
      ME.mute = m;
    }
  };
callDraw = vxAsMuted(callDraw);
addEventListener(
  'keydown',
  e => {
    if (!(e.ctrlKey || e.metaKey) || !e.shiftKey || e.altKey || !(SVV.ch || CALL.pc)) return;
    const k = e.code;
    if (k === 'KeyM') {
      e.preventDefault();
      vxMuteTap();
    } else if (k === 'KeyD') {
      e.preventDefault();
      vxDeafTap();
    }
  },
  true
);

/* #звуки владельца, когда кто-то входит в мой голосовой канал или выходит (и когда я) */
function vxSnd(k) {
  try {
    const f = RM.snd && RM.snd[k];
    if (!f || FX.m) return;
    const x = new Audio(f);
    voEar(x);
    x.volume = Math.max(0, Math.min(1, ((+FX.v || 0) / 100) * 1.25));
    x.play().catch(() => {});
  } catch (e) {}
}
const VXIN = { key: '', set: null };
function vxWho(s) {
  const key = SVV.ch ? SVV.sid + '/' + SVV.ch + '/' + SVV.s : '';
  if (!key) {
    if (VXIN.key) vxSnd('leave');
    VXIN.key = '';
    VXIN.set = null;
    return;
  }
  if (SVV.sid !== s) return;
  const now = new Set(svvIn(s, SVV.ch).filter(u => u !== SV.uid));
  if (VXIN.key !== key) {
    VXIN.key = key;
    VXIN.set = now;
    vxSnd('join');
    return;
  }
  let j = false,
    l = false;
  for (const u of now) if (!VXIN.set.has(u)) j = true;
  for (const u of VXIN.set) if (!now.has(u)) l = true;
  VXIN.set = now;
  if (j) vxSnd('join');
  else if (l) vxSnd('leave');
}
/* звук выхода */
function svvLeaveSound(was) {
  if (was && VXIN.key) {
    VXIN.key = '';
    VXIN.set = null;
    vxSnd('leave');
  }
}

/* #звонки в группах: у группы один голосовой канал, vc. Трубка начинает звонок, остальным приходит вызов с «Принять» и «Отклонить». Отказ только на этот звонок: следующий снова зазвонит */
const GCH = 'vc',
  GC = { n: {}, dec: {}, on: '', tm: 0, asked: {} };
const gcIs = s => {
    const d = SV.d[s];
    return !!(d && d.g);
  },
  gcHas = s => !!((SV.d[s] || {}).ch || {})[GCH];
/* группы, созданные до этой версии, один раз получают голосовой канал от владельца */
setInterval(() => {
  if (!FB || !SV.uid) return;
  for (const s of SV.my || []) {
    const d = SV.d[s];
    if (!d || !d.g || d.own !== SV.uid || gcHas(s) || GC.asked[s]) continue;
    GC.asked[s] = 1;
    gcAdd(s).catch(() => {});
  }
}, 5000);
/* добавить группе голосовой канал (может только владелец) */
function gcAdd(s) {
  const ch = JSON.parse(JSON.stringify(SV.d[s].ch || {}));
  ch[GCH] = { n: tr('Call'), t: 'v', o: 99 };
  return svRef(s).update({ ch });
}
/* начать звонок в группе */
async function gcStart(s) {
  if (!gcHas(s)) {
    if ((SV.d[s] || {}).own !== SV.uid) {
      toast(tr('Ask the owner of the group to open it once: after that calls work here.'));
      return;
    }
    try {
      await gcAdd(s);
    } catch (e) {
      svErr(e);
      return;
    }
  }
  if (SVV.ch === GCH && SVV.sid === s) {
    svvStage();
    return;
  }
  const was = svvIn(s, GCH).filter(u => u !== SV.uid).length;
  await svvJoin(s, GCH);
  if (!was && SVV.ch === GCH && SVV.sid === s)
    for (const u of Object.keys(SV.mem[s] || {})) if (u !== SV.uid) pushTo(u, s, 'call');
}
function gcSeen(s) {
  if (!gcIs(s) || !gcHas(s)) return;
  /* строка группы в списке чатов показывает звонок */
  if (!$('chats').hidden) chfApply();
  const V = SV.v[s] || {},
    L = svvIn(s, GCH).filter(u => u !== SV.uid),
    toks = L.map(u => (V[u] || {}).s).filter(Boolean),
    prev = GC.n[s],
    mine = SVV.sid === s && SVV.ch === GCH;
  GC.n[s] = L.length;
  if (!L.length) {
    GC.dec[s] = new Set();
    if (GC.on === s) gcHide();
    gcHead();
    return;
  }
  if (mine) {
    if (GC.on === s) gcHide();
    gcHead();
    return;
  }
  gcHead();
  if (prev === undefined || GC.on === s) return; // первый взгляд после запуска только запоминает, что происходит
  const dec = GC.dec[s] || new Set();
  if (toks.some(t => dec.has(t))) return;
  if (prev === 0) gcRing(s, L[0]);
}
document.body.insertAdjacentHTML('beforeend', '<div id="gcr" role="alertdialog" aria-live="assertive" hidden></div>');
/* вам звонят в группе */
async function gcRing(s, u) {
  if (SVV.ch && SVV.sid === s && SVV.ch === GCH) return;
  GC.on = s;
  const d = SV.d[s] || {},
    who = (await userGet(u).catch(() => null)) || {},
    nm = who.name || who.handle || '';
  if (GC.on !== s) return;
  const R = $('gcr');
  R.innerHTML = `<div class="gcw"><span class="gcav">${ico('users')}</span><div class="gct"><b>${esc(d.n || tr('Group call'))}</b><small>${esc(nm ? trf('{name} is calling', { name: nm }) : tr('Incoming call'))}</small></div><div class="gcb"><button class="gcok" id="gcok">${ico('phone')}<span>${esc(tr('Accept the call'))}</span></button><button class="gcno" id="gcno">${ico('phoneoff')}<span>${esc(tr('Decline'))}</span></button></div></div>`;
  topLayer(R);
  R.hidden = false;
  void R.offsetWidth;
  R.classList.add('on');
  if (VO.ring) ringOn('in');
  if (!ntQuiet() && 'Notification' in window && Notification.permission === 'granted' && document.hidden)
    try {
      new Notification(tr('You are being called'), { body: d.n || tr('Group call'), icon: 'icon-192.png', tag: 'vxgc' }).onclick =
        () => focus();
    } catch (e) {}
  clearTimeout(GC.tm);
  GC.tm = setTimeout(() => {
    if (GC.on === s) gcHide();
  }, 35000);
  setTimeout(() => {
    const b = $('gcok');
    b && b.focus();
  }, 60);
}
function gcHide() {
  const R = $('gcr');
  GC.on = '';
  clearTimeout(GC.tm);
  if (!CALL.id) ringOff();
  R.classList.remove('on');
  R.hidden = true;
}
$('gcr').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  const s = GC.on;
  if (!s) {
    gcHide();
    return;
  }
  if (b.id === 'gcno') {
    const V = SV.v[s] || {};
    GC.dec[s] = new Set(
      svvIn(s, GCH)
        .map(u => (V[u] || {}).s)
        .filter(Boolean)
    );
    gcHide();
  } else if (b.id === 'gcok') {
    gcHide();
    showAnim($('svd'));
    if (SV.sid !== s)
      try {
        await svPick(s);
      } catch (e) {}
    await gcStart(s);
  }
});
/* Кнопки в шапке группы. Все шаги по порядку */
function gcHead() {
  gcHeadMain();
  /* слушать вместе и добавить друзей */
  gcHeadMore();
}
/* основа: трубка в шапке группы: начать, войти или открыть звонок */
function gcHeadMain() {
  const h = $('svh'),
    s = SV.sid;
  if (!h || !s || !gcIs(s) || $('svd').hidden) return;
  let b = h.querySelector('[data-gcall]');
  const gap = h.querySelector('.clgap');
  if (!gap) return;
  const n = svvIn(s, GCH).filter(u => u !== SV.uid).length,
    mine = SVV.sid === s && SVV.ch === GCH,
    l = mine ? 'Group call' : n ? 'Join the call' : 'Start a call';
  if (!b) {
    gap.insertAdjacentHTML('afterend', `<button class="g" data-gcall aria-label="" title="">${ico('phone')}</button><button class="g" data-gcvid aria-label="${esc(tr('Video call'))}" title="${esc(tr('Video call'))}">${ico('cam')}</button>`);
    b = h.querySelector('[data-gcall]');
  }
  b.setAttribute('aria-label', tr(l));
  b.setAttribute('title', tr(l));
  b.classList.toggle('gclive', !!n || mine);
  h.querySelector('[data-gcvid]').hidden = mine;
}
$('svd').addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-gcall],[data-gcvid]'),
      s = SV.sid;
    if (!b) return;
    e.stopPropagation();
    gcStart(s).then(() => {
      if (b.hasAttribute('data-gcvid') && SVV.sid === s && SVV.ch === GCH && !ME.cam) meCam(true);
    });
  },
  true
);

/* #несколько экранов сразу: каждый зритель сам выбирает, какой крупный; остальные маленькие рядом */
SVV.focus = '';
function svFocus() {
  const G = $('svsg');
  if (!G || $('svst').hidden || !SVV.ch) return;
  const K = [];
  for (const u of svvIn(SVV.sid, SVV.ch)) {
    const me = u === SV.uid,
      p = SVV.pcs.get(u),
      st = me ? { c: !!ME.cam, s: !!ME.scr } : p ? p.st : {};
    K.push([u + (st.c ? '-c' : '-a'), !!st.c]);
    if (st.s) K.push([u + '-s', true]);
  }
  [...G.children].forEach((f, i) => {
    const k = K[i];
    if (!k) return;
    f.dataset.k = k[0];
    f.classList.toggle('scr', k[0].endsWith('-s'));
    if (k[1] && !f.querySelector('.svfs'))
      f.insertAdjacentHTML(
        'beforeend',
        `<button class="g svfs" data-svfs aria-label="${esc(tr('Full screen'))}" title="${esc(tr('Full screen'))}">${ico('max')}</button>`
      );
    if (k[0].endsWith('-s') && !f.querySelector('.svsci'))
      f.insertAdjacentHTML('afterbegin', `<span class="svsci" aria-hidden="true">${ico('screen')}</span>`);
  });
  if (SVV.focus && !K.some(k => k[0] === SVV.focus && k[1])) SVV.focus = ''; // экран закончился: крупного больше нет
  G.classList.toggle('foc', !!SVV.focus);
  [...G.children].forEach(f => f.classList.toggle('big', !!SVV.focus && f.dataset.k === SVV.focus));
}
$('svsg').addEventListener(
  'click',
  e => {
    const f = e.target.closest('figure');
    if (!f) return;
    const v = f.querySelector('video');
    if (e.target.closest('[data-svfs]')) {
      e.stopPropagation();
      if (v && v.requestFullscreen) v.requestFullscreen().catch(() => {});
      return;
    }
    if (v) {
      e.stopPropagation();
      SVV.focus = SVV.focus === f.dataset.k ? '' : f.dataset.k;
      svFocus();
    }
  },
  true
);
$('svsg').addEventListener('dblclick', e => {
  const v = e.target.closest('video');
  if (v && v.requestFullscreen) v.requestFullscreen().catch(() => {});
});
/* #трек в чате: карточка, которую друг включает у себя. Трек из интернета идёт ссылкой; свой файл никогда не попадает в облако: когда друг нажимает ▶, он идёт прямо с устройства отправителя (WebRTC), поэтому отправитель должен быть в сети */
const SH = { id: '', ws: null, keys: new Set(), pcs: new Map(), busy: null };
try {
  SH.id = localStorage.getItem('voxelify-shid') || '';
} catch (e) {}
if (!/^voxelify-sh-[a-z0-9]{12}$/.test(SH.id)) {
  SH.id =
    'voxelify-sh-' +
    [...crypto.getRandomValues(new Uint8Array(12))].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');
  try {
    localStorage.setItem('voxelify-shid', SH.id);
  } catch (e) {}
}
try {
  JSON.parse(localStorage.getItem('voxelify-shk') || '[]').forEach(k => SH.keys.add(String(k)));
} catch (e) {}
const shSave = () => {
  try {
    localStorage.setItem('voxelify-shk', JSON.stringify([...SH.keys].slice(-300)));
  } catch (e) {}
};
const shSig = (ws, dst, type, payload) => {
  try {
    if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type, payload, dst }));
  } catch (e) {}
};
/* отправитель: держит дверь открытой, пока открыто приложение, и отдаёт только то, чем поделился */
function shHost() {
  if (SH.ws && SH.ws.readyState === 1) return Promise.resolve(true);
  if (SH.busy) return SH.busy;
  SH.busy = (async () => {
    try {
      const ws = await sigOpen(SH.id);
      ws.onmessage = e => {
        let m;
        try {
          m = JSON.parse(e.data);
        } catch (x) {
          return;
        }
        shIn(ws, m).catch(() => {});
      };
      ws.onclose = () => {
        clearInterval(ws._hb);
        if (SH.ws === ws) SH.ws = null;
      };
      SH.ws = ws;
      return true;
    } catch (e) {
      return false;
    } finally {
      SH.busy = null;
    }
  })();
  return SH.busy;
}
async function shIn(ws, m) {
  const src = m.src,
    pl = m.payload || {};
  if (m.type === 'OFFER' && pl.sdp) {
    if (SH.pcs.has(src) || SH.pcs.size >= 6) return;
    /* адреса друга приходят раньше, чем готов ретранслятор: копим их */
    const x = { pc: null, q: [] };
    SH.pcs.set(src, x);
    try {
      await turnGet();
    } catch (e) {}
    const pc = (x.pc = new RTCPeerConnection({ iceServers: ICE }));
    pc.onicecandidate = e => {
      if (e.candidate)
        shSig(ws, src, 'CANDIDATE', {
          candidate: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate,
          type: 'data',
          connectionId: 'vx'
        });
    };
    pc.onconnectionstatechange = () => {
      if (['failed', 'closed'].includes(pc.connectionState)) shDrop(src);
    };
    pc.ondatachannel = e => {
      const dc = e.channel;
      dc.binaryType = 'arraybuffer';
      dc.onmessage = y => {
        let r;
        try {
          r = JSON.parse(y.data);
        } catch (z) {
          return;
        }
        if (r && r.t === 'get') shServe(dc, String(r.k || '')).catch(() => {});
      };
      dc.onclose = () => shDrop(src);
    };
    await pc.setRemoteDescription(pl.sdp);
    for (const c of x.q.splice(0)) pc.addIceCandidate(c).catch(() => {});
    await pc.setLocalDescription(await pc.createAnswer());
    shSig(ws, src, 'ANSWER', { sdp: sdpOf(pc.localDescription), type: 'data', connectionId: 'vx', ...PJX });
    setTimeout(() => shDrop(src), 15 * 60000);
  } else if (m.type === 'CANDIDATE' && pl.candidate) {
    const x = SH.pcs.get(src);
    if (!x) return;
    x.pc && x.pc.remoteDescription ? x.pc.addIceCandidate(pl.candidate).catch(() => {}) : x.q.push(pl.candidate);
  }
}
function shDrop(id) {
  const x = SH.pcs.get(id);
  if (!x) return;
  SH.pcs.delete(id);
  try {
    x.pc.close();
  } catch (e) {}
}
/* отдать другу кусок моего файла */
async function shServe(dc, k) {
  const t = SH.keys.has(k) && tracks.find(x => String(x.id) === k);
  let b = null;
  if (t)
    try {
      b = t.blob || (await getBlob(t.id));
    } catch (e) {}
  if (!b || b.size > 300 * 1048576) {
    dcSend({ dc }, { t: 'no' });
    return;
  }
  dc.send(JSON.stringify({ t: 'fs', size: b.size, mime: b.type || 'audio/mpeg', ext: extOf(t) }));
  const CH = 16384;
  dc.bufferedAmountLowThreshold = 262144;
  for (let o = 0; o < b.size; o += CH) {
    if (dc.readyState !== 'open') return;
    if (dc.bufferedAmount > 1048576)
      await new Promise(r => {
        const f = () => {
            dc.removeEventListener('bufferedamountlow', f);
            clearTimeout(w);
            r();
          },
          w = setTimeout(f, 4000);
        dc.addEventListener('bufferedamountlow', f);
      });
    dc.send(await b.slice(o, o + CH).arrayBuffer());
  }
  dc.send(JSON.stringify({ t: 'fe' }));
}
setTimeout(() => {
  if (SH.keys.size) shHost();
}, 4000);
/* связь оборвалась, не было интернета или компьютер спал: подключаемся снова, пока не получится */
{
  let was = Date.now();
  const again = () => {
    if (SH.keys.size && !SH.ws) shHost();
  };
  setInterval(() => {
    const slept = Date.now() - was > 150000;
    was = Date.now();
    if (slept && SH.ws)
      try {
        SH.ws.close();
      } catch (e) {}
    again();
  }, 20000);
  addEventListener('online', () => setTimeout(again, 1000));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) again();
  });
}
/* друг: просит файл у устройства отправителя */
const SHF = new Map(),
  RCVMAX = 20;
/* полученные треки остаются на этом устройстве: второй раз они играют, даже если отправитель не в сети. Хранятся последние 20 */
async function rcvGet(key) {
  try {
    const r = await (await xfCache()).match('/vxrcv/' + encodeURIComponent(key));
    return r ? { blob: await r.blob(), ext: r.headers.get('x-ext') || 'mp3' } : null;
  } catch (e) {
    return null;
  }
}
async function rcvKeep(key, r) {
  try {
    const c = await xfCache();
    await c.put(
      '/vxrcv/' + encodeURIComponent(key),
      new Response(r.blob, { headers: { 'content-type': r.blob.type || 'audio/mpeg', 'x-ext': r.ext } })
    );
    const L = (await c.keys()).filter(q => new URL(q.url).pathname.startsWith('/vxrcv/'));
    for (const q of L.slice(0, Math.max(0, L.length - RCVMAX))) await c.delete(q);
  } catch (e) {}
}
/* взять трек с устройства друга. Первая попытка могла сорваться из-за сети: пробуем ещё раз */
async function shFetch(k, onp) {
  const key = k.h + '|' + k.i,
    have = SHF.get(key) || (await rcvGet(key));
  if (have) return have;
  try {
    return await shFetchOnce(k, key, onp);
  } catch (e) {
    if (e.message === 'gone') throw e;
    await new Promise(r => setTimeout(r, 1500));
    return shFetchOnce(k, key, onp);
  }
}
async function shFetchOnce(k, key, onp) {
  try {
    await turnGet();
  } catch (e) {}
  return new Promise(async (ok, no) => {
    let ws;
    try {
      ws = await sigOpen('voxelify-g-' + Math.random().toString(36).slice(2, 12));
    } catch (e) {
      no(new Error('net'));
      return;
    }
    const pc = new RTCPeerConnection({ iceServers: ICE }),
      q = [],
      parts = [];
    let meta = null,
      got = 0,
      done = false,
      ans = false,
      tm = 0;
    const end = (err, r) => {
      if (done) return;
      done = true;
      clearTimeout(tm);
      try {
        dc.close();
      } catch (x) {}
      try {
        pc.close();
      } catch (x) {}
      try {
        clearInterval(ws._hb);
        ws.close();
      } catch (x) {}
      err ? no(new Error(err)) : ok(r);
    };
    const wait = ms => {
      clearTimeout(tm);
      tm = setTimeout(() => end(meta || ans ? 'net' : 'offline'), ms);
    };
    wait(16000);
    ws.onmessage = e => {
      let m;
      try {
        m = JSON.parse(e.data);
      } catch (x) {
        return;
      }
      const pl = m.payload || {};
      if (m.type === 'ANSWER' && pl.sdp) {
        ans = true;
        wait(25000);
        pc.setRemoteDescription(pl.sdp)
          .then(() => {
            for (const c of q.splice(0)) pc.addIceCandidate(c).catch(() => {});
          })
          .catch(() => end('net'));
      } else if (m.type === 'CANDIDATE' && pl.candidate)
        pc.remoteDescription ? pc.addIceCandidate(pl.candidate).catch(() => {}) : q.push(pl.candidate);
      else if (m.type === 'EXPIRE' || m.type === 'ERROR') end('offline');
    };
    pc.onicecandidate = e => {
      if (e.candidate)
        shSig(ws, k.h, 'CANDIDATE', {
          candidate: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate,
          type: 'data',
          connectionId: 'vx'
        });
    };
    const dc = pc.createDataChannel('vx', { ordered: true });
    dc.binaryType = 'arraybuffer';
    dc.onopen = () => dc.send(JSON.stringify({ t: 'get', k: k.i }));
    dc.onmessage = e => {
      if (typeof e.data !== 'string') {
        parts.push(e.data);
        got += e.data.byteLength;
        if (meta) {
          wait(30000);
          onp && onp(Math.min(1, got / (meta.size || 1)));
        }
        return;
      }
      let m;
      try {
        m = JSON.parse(e.data);
      } catch (x) {
        return;
      }
      if (m.t === 'no') end('gone');
      else if (m.t === 'fs') {
        meta = m;
        wait(30000);
      } else if (m.t === 'fe' && meta) {
        const r = {
          blob: new Blob(parts, { type: String(meta.mime || 'audio/mpeg').slice(0, 60) }),
          ext:
            String(meta.ext || 'mp3')
              .replace(/[^a-z0-9]/gi, '')
              .slice(0, 5) || 'mp3'
        };
        SHF.set(key, r);
        while (SHF.size > 4) SHF.delete(SHF.keys().next().value);
        rcvKeep(key, r);
        end(null, r);
      }
    };
    try {
      await pc.setLocalDescription(await pc.createOffer());
      shSig(ws, k.h, 'OFFER', { sdp: sdpOf(pc.localDescription), type: 'data', connectionId: 'vx', ...PJX });
    } catch (e) {
      end('net');
    }
  });
}

/* #карточка */
const trkClean = k => {
  k = k && typeof k === 'object' ? k : {};
  return {
    t: String(k.t || '').slice(0, 120),
    a: String(k.a || '').slice(0, 80),
    d: Math.max(0, +k.d || 0),
    k: k.k === 'url' || k.k === 'p2p' ? k.k : '',
    u: /^https:\/\//.test(k.u || '') ? String(k.u).slice(0, 500) : '',
    h: /^voxelify-sh-[a-z0-9]{12}$/.test(k.h || '') ? k.h : '',
    i: String(k.i || '').slice(0, 40),
    r: /^[A-Z0-9]{4,10}$/.test(k.r || '') ? k.r : ''
  };
};
/* карточка трека в сообщении */
function trkCard(k, mid, w) {
  const a = [k.a, k.d ? fmt(k.d) : ''].filter(Boolean).join(' · '),
    at = `data-tm="${esc(mid)}" data-tw="${w}"`;
  const btn = k.r
    ? `<button class="tg on" data-trk="join" ${at}>${ico('users')} ${esc(tr('Listen together'))}</button>`
    : `<button class="tg on" data-trk="play" ${at}>${ico('play')} ${esc(tr('Play'))}</button>${k.k === 'p2p' ? `<button class="g" data-trk="lib" ${at} aria-label="${esc(tr('Add to library'))}" title="${esc(tr('Add to library'))}">${ico('plus')}</button>` : ''}`;
  return `<span class="trkc${k.r ? ' tog' : ''}"><span class="trki">${ico(k.r ? 'users' : 'note')}</span><span class="trkt"><b>${esc(k.t || tr('Track'))}</b>${a ? `<small>${esc(a)}</small>` : ''}${k.r ? `<small class="trkr">${esc(tr('Listen together'))} · ${esc(k.r)}</small>` : ''}</span><span class="trkb">${btn}</span><span class="trkp" hidden><i></i></span></span>`;
}
/* карточки треков */
function msgsTracks() {
  const box = $('chm');
  if (box)
    for (const m of SOC.msgs) {
      if (!m.trk || typeof m.trk !== 'object') continue;
      const el = box.querySelector(`.chm[data-mid="${CSS.escape(m.id)}"]`);
      if (!el || el.querySelector('.trkc')) continue;
      const tx = el.querySelector('.chtx');
      if (tx) {
        tx.outerHTML = trkCard(trkClean(m.trk), m.id, 'dm');
        el.classList.add('trkm');
      }
    }
}
/* карточки треков */
function svExtraTracks(box, list) {
  for (const m of list || []) {
    const k = m.file && m.file.trk;
    if (!k || typeof k !== 'object') continue;
    const el = box.querySelector(`[data-m="${CSS.escape(m.id)}"]`);
    if (!el || el.querySelector('.trkc')) continue;
    const tx = el.querySelector('.svtx');
    if (tx) tx.outerHTML = trkCard(trkClean(k), m.id, 'sv');
  }
}
const trkOf = (mid, w) => {
  if (w === 'dm') {
    const m = SOC.msgs.find(x => x.id === mid);
    return m && m.trk ? trkClean(m.trk) : null;
  }
  const m = [...(SV.msgs || []), ...(SV.thm || [])].find(x => x.id === mid);
  return m && m.file && m.file.trk ? trkClean(m.file.trk) : null;
};
/* получить трек из карточки */
async function trkGet(k, card) {
  if (k.h === SH.id) {
    const t = tracks.find(x => String(x.id) === k.i);
    if (t) return { own: t };
  }
  const P = card && card.querySelector('.trkp'),
    I = P && P.firstElementChild;
  if (P) {
    P.hidden = false;
    I.style.width = '0%';
  }
  card && card.classList.add('busy');
  try {
    return await shFetch(k, p => {
      if (I) I.style.width = Math.round(p * 100) + '%';
    });
  } catch (e) {
    const w = e && e.message;
    toast(
      tr(
        w === 'offline'
          ? 'The sender is offline. The file comes straight from their device: try again when they are online.'
          : w === 'gone'
            ? 'This track is no longer on the sender’s device.'
            : 'Couldn’t reach the connection server. Check the internet and try again.'
      )
    );
    return null;
  } finally {
    if (P) P.hidden = true;
    card && card.classList.remove('busy');
  }
}
document.addEventListener(
  'click',
  async e => {
    const b = e.target.closest('[data-trk]');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    const k = trkOf(b.dataset.tm, b.dataset.tw);
    if (!k) return;
    const card = b.closest('.trkc'),
      act = b.dataset.trk;
    if (act === 'join') {
      if (T && T.code === k.r) {
        showAnim($('tog'));
        togDraw();
        return;
      }
      if (T) togLeave(true);
      togJoin(k.r);
      showAnim($('tog'));
      return;
    }
    if (card && card.classList.contains('busy')) return;
    if (act === 'play' && k.k === 'url') {
      queue = [
        {
          id: 'trk:' + b.dataset.tm,
          name: k.t,
          artist: k.a,
          album: '',
          cover: null,
          stream: k.u,
          dur: k.d,
          size: 0,
          ct: 0,
          chat: 1
        }
      ];
      uq = [];
      play(0);
      return;
    }
    if (k.k !== 'p2p') return;
    const r = await trkGet(k, card);
    if (!r) return;
    if (r.own) {
      if (act === 'play') playNow(r.own);
      else toast(tr('Already in your library'));
      return;
    }
    if (act === 'play') {
      queue = [
        {
          id: 'trk:' + k.h + ':' + k.i,
          name: k.t,
          artist: k.a,
          album: '',
          cover: null,
          stream: URL.createObjectURL(r.blob),
          dur: k.d,
          size: r.blob.size,
          ct: 0,
          chat: 1
        }
      ];
      uq = [];
      play(0);
    } else if (act === 'lib') {
      if (tracks.some(t => t.name === k.t && t.size === r.blob.size)) {
        toast(tr('Already in your library'));
        return;
      }
      const n = (k.a ? k.a + ' - ' : '') + k.t,
        f = new File([r.blob], n.replace(/[\\/:*?"<>|]/g, '_').slice(0, 120) + '.' + r.ext, { type: r.blob.type });
      await addFiles([f]);
      toast(trf('“{n}” added to the library', { n: k.t }));
    }
  },
  true
);

/* #два действия с треком: «Поделиться в чате» и «Слушать вместе» */
/* выбрать трек для отправки в чат */
async function shPick(t, tog) {
  if (!myUid() || !FB) {
    toast(tr('Sign in with Google or e-mail to chat with friends'));
    return;
  }
  if (tog && T && T.role !== 'host') {
    toast(tr('Leave the room you are in first'));
    return;
  }
  const fr = Object.entries(SOC.fr || {})
      .filter(([, f]) => f.st === 'ok')
      .map(([id]) => pairOther(id, myUid())),
    gr = (SV.my || []).filter(s => SV.d[s] && SV.d[s].g);
  if (!fr.length && !gr.length) {
    toast(tr('Add friends first'));
    return;
  }
  const U = {};
  await Promise.all(
    fr.map(async u => {
      U[u] = (await userGet(u).catch(() => null)) || {};
    })
  );
  $('svq').querySelector('h2').textContent = tr(tog ? 'Listen together' : 'Share in a chat');
  $('svqb').innerHTML =
    `<div class="shtr">${ico('note')}<span><b>${esc(t.name || '')}</b>${t.artist ? `<small>${esc(t.artist)}</small>` : ''}</span></div>${tog ? `<p class="hint">${esc(tr('Friends join at the same moment of the song. You control the music; each person keeps their own volume.'))}</p>` : ''}<h4 class="shh">${esc(tr('Send to'))}</h4><div class="grl shl">${fr.map(u => `<button class="adcr" data-shu="${esc(u)}"><span>${avHtml({ name: U[u].name || U[u].handle, col: U[u].col, av: U[u].av }, 30)} <b>${esc(U[u].name || U[u].handle || '?')}</b></span>${ico('send')}</button>`).join('')}${gr.map(s => `<button class="adcr" data-shg="${esc(s)}"><span><span class="shgi">${ico('users')}</span> <b>${esc(SV.d[s].n || '')}</b></span>${ico('send')}</button>`).join('')}</div>`;
  showAnim($('svq'));
  $('svqb').onclick = async e => {
    const b = e.target.closest('[data-shu],[data-shg]');
    if (!b || b.disabled || b.classList.contains('done')) return;
    b.disabled = true;
    const ok = await shSend(t, tog, b.dataset.shu ? { u: b.dataset.shu } : { s: b.dataset.shg });
    b.disabled = false;
    if (ok) {
      b.classList.add('done');
      b.lastElementChild.outerHTML = ico('check');
      toast(trf('Sent to {name}', { name: b.querySelector('b').textContent }));
    }
  };
}
async function shCard(t, tog) {
  const n = String(t.name || '').slice(0, 120),
    ar = String(t.artist || '').slice(0, 80),
    d = Math.round(+t.dur || (queue[idx] === t ? a.duration : 0) || 0);
  if (tog) {
    if (!T) {
      await togHost();
      for (let i = 0; i < 48 && !(T && T.code); i++) await new Promise(r => setTimeout(r, 250));
    }
    if (!T || T.role !== 'host' || !T.code) return null;
    const cur = queue[idx];
    if (!cur || cur.id !== t.id) playNow(t);
    else if (a.paused) a.play().catch(() => {});
    return { t: n, a: ar, d, r: T.code };
  }
  const u = (typeof plSrc === 'function' && plSrc(t)) || (/^https:\/\//.test(t.stream || '') ? t.stream : '');
  if (u) return { t: n, a: ar, d, k: 'url', u: u.slice(0, 500) };
  if (!tracks.some(x => x.id === t.id)) {
    toast(tr('This track can’t be shared'));
    return null;
  }
  SH.keys.add(String(t.id));
  shSave();
  shHost();
  return { t: n, a: ar, d, k: 'p2p', h: SH.id, i: String(t.id) };
}
/* отправить трек в чат */
async function shSend(t, tog, to) {
  const k = await shCard(t, tog);
  if (!k) return false;
  const text = '🎵 ' + k.t + (k.a ? ' — ' + k.a : '');
  if (to.u) {
    const was = SOC.open;
    SOC.open = pairId(myUid(), to.u);
    try {
      return !!(await msgSend({ text, trk: k }));
    } finally {
      SOC.open = was;
    }
  }
  const d = SV.d[to.s],
    c =
      d &&
      Object.entries(d.ch || {})
        .filter(([, x]) => x.t === 't')
        .sort((x, y) => (x[1].o || 0) - (y[1].o || 0))[0];
  if (!c) return false;
  const o = { s: SV.sid, c: SV.cid, re: SV.re };
  SV.sid = to.s;
  SV.cid = c[0];
  SV.re = null;
  let p;
  try {
    p = svSend({ text, file: { n: k.t, size: 0, type: '', trk: k } });
  } finally {
    SV.sid = o.s;
    SV.cid = o.c;
    SV.re = o.re;
  }
  return !!(await p);
}

/* #совместное прослушивание: ведёт ведущий; «Разрешить всем управлять» открывает паузу, перемотку и смену. Громкость у каждого своя */
/* пауза или перемотка гостя терялась, если совпадала с обычной синхронизацией: теперь она отмечает только то, что действительно меняет */
function togSync() {
  if (!togGuest()) return;
  const st = T.last;
  if (!st || !st.tr || T.hold) return;
  const t = queue[idx];
  if (!t || !t.tg || t.tgk !== st.tr.key) return;
  if (!t.radio) {
    const r = +st.rate || 1,
      el = (Date.now() + (T.off || 0) - st.at) / 1000,
      target = st.pos + (st.playing ? el * r : 0);
    if (a.playbackRate !== r) a.playbackRate = r;
    if (isFinite(target) && a.readyState > 0 && Math.abs(a.currentTime - target) > 0.8)
      try {
        T.applyAt = Date.now();
        a.currentTime = Math.max(0, target);
      } catch (e) {}
  }
  const el = radioFb ? ra : a;
  if (st.playing) {
    if (el.paused) {
      T.applyAt = Date.now();
      el.play().catch(() => {});
    }
  } else if (!el.paused) {
    T.applyAt = Date.now();
    el.pause();
  }
}
a.addEventListener('seeked', () => {
  if (togGuest() && T.allow && !T.hold && Date.now() - (T.applyAt || 0) > 900 && queue[idx] && queue[idx].tg) {
    const p = T.peers.get(T.host);
    if (p) dcSend(p, { t: 'ctl', a: 'seek', v: a.currentTime });
  }
});
togData2 = (f =>
  function (p, m) {
    if (T && T.role === 'host' && m && m.t === 'hi' && T.allow)
      setTimeout(() => {
        if (T && T.allow) dcSend(p, { t: 'allow', v: true });
      }, 400); /* гость, вошедший позже, узнаёт, что управление открыто */
    if (T && T.role === 'host' && m && m.t === 'ctl' && m.a === 'seek') {
      if (p.ready && T.allow) {
        const v = +m.v;
        if (isFinite(v) && v >= 0)
          try {
            a.currentTime = v;
          } catch (e) {}
      }
      return true;
    }
    return f.apply(this, arguments);
  })(togData2);
