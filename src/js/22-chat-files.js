/* ─── Голосовые сообщения, файлы в чатах, цвета ─── */
/* ================= #Голосовые сообщения, файлы в чатах, музыка на всех устройствах, цвет контура и интерфейса, выключатель неона ================= */
Object.assign(IC, {
  clip: '<path d="M20 11.5l-7.8 7.8a5 5 0 0 1-7.1-7.1l8.5-8.5a3.4 3.4 0 0 1 4.8 4.8l-8.4 8.4a1.7 1.7 0 0 1-2.4-2.4l7.7-7.7"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
  devices:
    '<rect x="2.5" y="4" width="13" height="10" rx="1.5"/><path d="M5.5 18h7M9 14v4"/><rect x="16.5" y="8" width="5" height="12" rx="1.2"/>',
  cast: '<path d="M3 17a4 4 0 0 1 4 4M3 13a8 8 0 0 1 8 8M3 9a12 12 0 0 1 12 12"/><path d="M3 6V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/>'
});

/* #цвет контура, цвет интерфейса, неон вкл. и выкл. */
const applyTheme37 = applyTheme;
applyTheme = function (fast) {
  applyTheme37(fast);
  const r = document.documentElement,
    S = (k, v) => r.style.setProperty(k, v),
    hx = v => /^#[0-9a-f]{6}$/i.test(v || '');
  if (hx(cfg.uic)) {
    S('--panel', cfg.uic);
    S('--hover', mix(cfg.uic, AC, 0.16));
  }
  if (hx(cfg.lnc)) S('--line', cfg.lnc);
  const off = cfg.neonOn === false;
  r.classList.toggle('noneon', off);
  if (off) {
    S('--halo', 'transparent');
    S('--glow-box', 'none');
    S('--glow-txt', 'none');
    S('--glow-fx', 'none');
  }
};
const LNC = ['#8b5cf6', '#ec4899', '#22d3ee', '#22c55e', '#f59e0b', '#ef4444', '#ffffff', '#64748b', '#1e293b'],
  UIC = ['#140a24', '#1a1a2e', '#0f172a', '#111827', '#1c1917', '#052e2b', '#2a0f1f', '#f5f3ff', '#ffffff'];
{
  const f = $('sw') && $('sw').closest('.fld');
  if (f)
    f.insertAdjacentHTML(
      'afterend',
      `<div class="fld"><span>${esc(tr('Neon'))}</span><label class="neonck"><input type="checkbox" id="neonck"><span class="nck">${ico('check')}</span><span>${esc(tr('Neon glow'))}</span></label><small class="hint">${esc(tr('Turn it off for a clean interface without glow. Turn it on and the outlines and buttons light up.'))}</small></div>
<div class="fld"><span>${esc(tr('Outline color'))}</span><div class="sws"><div id="lnsw"></div><button class="cdot" id="lncp" aria-label="${esc(tr('Custom color'))}"></button><button class="tg" id="lnauto">${esc(tr('Auto'))}</button></div></div>
<div class="fld"><span>${esc(tr('Interface color'))}</span><div class="sws"><div id="uisw"></div><button class="cdot" id="uicp" aria-label="${esc(tr('Custom color'))}"></button><button class="tg" id="uiauto">${esc(tr('Auto'))}</button></div><small class="hint">${esc(tr('The color of panels, windows and the player.'))}</small></div>`
    );
}
function colSync() {
  if (!$('neonck')) return;
  $('neonck').checked = cfg.neonOn !== false;
  const dots = (L, cur) =>
    L.map(
      c => `<button class="dot ${c === cur ? 'on' : ''}" data-c="${c}" aria-label="${c}" style="background:${c}"></button>`
    ).join('');
  $('lnsw').innerHTML = dots(LNC, cfg.lnc);
  $('uisw').innerHTML = dots(UIC, cfg.uic);
  const cs = getComputedStyle(document.documentElement);
  $('lncp').style.setProperty('--c', cfg.lnc || cs.getPropertyValue('--line').trim());
  $('uicp').style.setProperty('--c', cfg.uic || cs.getPropertyValue('--panel').trim());
  $('lnauto').classList.toggle('on', !cfg.lnc);
  $('uiauto').classList.toggle('on', !cfg.uic);
}
const syncSet37 = syncSet;
syncSet = function () {
  syncSet37();
  colSync();
};
$('neonck').onchange = e => {
  cfg.neonOn = e.target.checked;
  restyle();
};
$('lnsw').onclick = e => {
  const d = e.target.closest('.dot');
  if (d) {
    cfg.lnc = d.dataset.c;
    restyle();
  }
};
$('uisw').onclick = e => {
  const d = e.target.closest('.dot');
  if (d) {
    cfg.uic = d.dataset.c;
    restyle();
  }
};
$('lnauto').onclick = () => {
  cfg.lnc = '';
  restyle();
};
$('uiauto').onclick = () => {
  cfg.uic = '';
  restyle();
};
$('lncp').onclick = () => {
  const p = cfg.lnc,
    ap = c => {
      cfg.lnc = c;
      restyle();
    };
  pickColor(cfg.lnc || '#8b5cf6', {
    live: ap,
    ok: ap,
    cancel: () => {
      cfg.lnc = p;
      restyle();
    }
  });
};
$('uicp').onclick = () => {
  const p = cfg.uic,
    ap = c => {
      cfg.uic = c;
      restyle();
    };
  pickColor(cfg.uic || '#140a24', {
    live: ap,
    ok: ap,
    cancel: () => {
      cfg.uic = p;
      restyle();
    }
  });
};

/* #голосовые сообщения */
const REC = { mr: null, chunks: [], t0: 0, tm: 0, stream: null, cancel: false };
function recMime() {
  const L = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm'];
  try {
    return L.find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
  } catch (e) {
    return '';
  }
}
async function recStart() {
  if (REC.mr) return;
  if (!window.MediaRecorder) {
    toast(tr('This browser can’t record voice messages'));
    return;
  }
  try {
    REC.stream = await micGet();
  } catch (e) {
    toast(tr('No access to the microphone. Allow it in the browser settings.'));
    return;
  }
  const mime = recMime();
  REC.mr = new MediaRecorder(REC.stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 24000 });
  REC.chunks = [];
  REC.cancel = false;
  REC.mr.ondataavailable = e => {
    if (e.data && e.data.size) REC.chunks.push(e.data);
  };
  REC.mr.onstop = recDone;
  REC.mr.start(250);
  REC.t0 = Date.now();
  $('chsay').classList.add('rec');
  $('chrec').hidden = false;
  const f = () => {
    const s = (Date.now() - REC.t0) / 1000;
    $('chrect').textContent = fmt(s);
    if (s >= 120) recStop();
  };
  f();
  REC.tm = setInterval(f, 250);
}
function recStop(cancel) {
  if (!REC.mr) return;
  REC.cancel = !!cancel;
  try {
    REC.mr.stop();
  } catch (e) {
    recDone();
  }
}
async function recDone() {
  clearInterval(REC.tm);
  const dur = Math.round((Date.now() - REC.t0) / 1000),
    mime = (REC.mr && REC.mr.mimeType) || 'audio/webm';
  if (REC.stream) REC.stream.getTracks().forEach(t => t.stop());
  REC.mr = null;
  REC.stream = null;
  $('chsay').classList.remove('rec');
  $('chrec').hidden = true;
  if (REC.cancel || dur < 1 || !REC.chunks.length) return;
  const b = new Blob(REC.chunks, { type: mime.split(';')[0] });
  REC.chunks = [];
  const url = await blobUrl64(b);
  if (url.length > 590000) {
    toast(tr('The voice message is too long'));
    return;
  }
  msgSend({ voice: url, dur });
}
function blobUrl64(b) {
  return new Promise(res => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => res('');
    r.readAsDataURL(b);
  });
}
/* прослушивание голосовых: по одному, с полосой */
const VP = { a: null, id: '' };
function vmPlay(id) {
  const m = SOC.msgs.find(x => x.id === id);
  if (!m || !m.voice) return;
  if (VP.id === id && VP.a) {
    VP.a.paused ? VP.a.play().catch(() => {}) : VP.a.pause();
    vmUI();
    return;
  }
  if (VP.a) {
    VP.a.pause();
  }
  VP.id = id;
  VP.a = new Audio(m.voice);
  VP.a.ontimeupdate = vmUI;
  VP.a.onpause = vmUI;
  VP.a.onplay = vmUI;
  VP.a.onended = () => {
    VP.id = '';
    vmUI();
  };
  if (!a.paused) {
    a.pause();
    VP.resume = true;
  } else VP.resume = false;
  VP.a.play().catch(() => toast(tr('Couldn’t play the file')));
  vmUI();
}
function vmUI() {
  document.querySelectorAll('[data-vm]').forEach(b => {
    const on = b.dataset.vm === VP.id && VP.a && !VP.a.paused,
      row = b.closest('.chvm');
    b.innerHTML = ico(on ? 'pause' : 'play');
    const p = row && row.querySelector('.vmbar i');
    if (p)
      p.style.width =
        (b.dataset.vm === VP.id && VP.a && VP.a.duration && isFinite(VP.a.duration)
          ? (VP.a.currentTime / VP.a.duration) * 100
          : 0) + '%';
  });
  if (VP.a && VP.a.ended && VP.resume) a.play().catch(() => {});
}
function vmBars(id) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
  let x = '';
  for (let i = 0; i < 28; i++) {
    h = (h * 1103515245 + 12345) | 0;
    x += `<b style="height:${25 + (Math.abs(h >> 8) % 75)}%"></b>`;
  }
  return x;
}

/* #файлы в чатах: режутся на куски, каждый влезает в одну запись облака */
const FMAX = 5 * 1048576,
  FPART = 450000;
async function fileSend(f) {
  if (!f) return;
  if (f.size > FMAX) {
    toast(trf('Files up to {n} MB', { n: 5 }));
    return;
  }
  const id = SOC.open,
    u = myUid();
  if (!id || !u) return;
  const b64 = (await blobUrl64(f)).split(',')[1] || '',
    n = Math.max(1, Math.ceil(b64.length / FPART)),
    mid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    C = FB.db.collection('chats').doc(id);
  const st = $('chup');
  st.hidden = false;
  try {
    for (let i = 0; i < n; i++) {
      st.textContent = trf('Sending “{n}”… {p}%', { n: f.name, p: Math.round((i / n) * 100) });
      await C.collection('f')
        .doc(mid + '_' + i)
        .set({ from: u, mid, i, d: b64.slice(i * FPART, (i + 1) * FPART), at: Date.now() });
    }
    st.textContent = trf('Sending “{n}”… {p}%', { n: f.name, p: 100 });
    await msgSend(
      { file: { n: String(f.name).slice(0, 120), size: f.size, type: String(f.type || '').slice(0, 80), parts: n, mid } },
      mid
    );
  } catch (e) {
    toast(tr('Not sent. You can only write to friends.'));
  }
  st.hidden = true;
}
const FILES = {};
async function fileGet(m) {
  const k = m.file.mid;
  if (FILES[k]) return FILES[k];
  const C = FB.db.collection('chats').doc(SOC.open).collection('f');
  const parts = await Promise.all(Array.from({ length: m.file.parts }, (_, i) => C.doc(k + '_' + i).get()));
  if (parts.some(p => !p.exists)) throw new Error('missing');
  const bin = atob(parts.map(p => p.data().d).join('')),
    u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return (FILES[k] = new File([u8], m.file.n || 'file', { type: m.file.type || 'application/octet-stream' }));
}
async function fileAct(mid, act) {
  const m = SOC.msgs.find(x => x.id === mid);
  if (!m || !m.file) return;
  const b = document.querySelector(`[data-fa][data-fm="${CSS.escape(mid)}"]`);
  if (b) b.classList.add('busy');
  try {
    const f = await fileGet(m);
    if (act === 'dl') {
      const u = URL.createObjectURL(f),
        l = document.createElement('a');
      l.href = u;
      l.download = f.name;
      document.body.appendChild(l);
      l.click();
      l.remove();
      setTimeout(() => URL.revokeObjectURL(u), 30000);
      window.__lastDl = f.name;
    } else if (act === 'play') {
      queue = [
        {
          id: 'f:' + mid,
          name: f.name.replace(/\.[^.]+$/, ''),
          artist: '',
          album: '',
          cover: null,
          stream: URL.createObjectURL(f),
          dur: 0,
          size: f.size,
          ct: 0,
          chat: 1
        }
      ];
      uq = [];
      play(0);
    } else if (act === 'lib') {
      if (tracks.some(t => t.name === f.name.replace(/\.[^.]+$/, '') && t.size === f.size)) toast(tr('Already in your library'));
      else if (!fileAct.busy) {
        fileAct.busy = 1;
        try {
          await addFiles([f]);
          toast(trf('“{n}” added to the library', { n: f.name }));
        } finally {
          fileAct.busy = 0;
        }
      }
    }
  } catch (e) {
    /* «отправитель не в сети» уже показано */
    if (!(e && e.message === 'offline')) toast(tr('Couldn’t download the file. It may have been deleted.'));
  }
  if (b) b.classList.remove('busy');
}
const isAud = t => /^(audio|video)\//.test(t || '') || /\.(mp3|m4a|aac|wav|ogg|opus|flac|mp4)$/i.test(t || '');
const kb = n => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

/* #строка ввода чата: микрофон, скрепка, полоса записи */
$('chpic').insertAdjacentHTML(
  'afterend',
  `<button class="g" id="chfile" aria-label="${esc(tr('Send a file'))}">${ico('clip')}</button><input type="file" id="chff" hidden>`
);
$('chsend').insertAdjacentHTML(
  'afterend',
  `<button class="g" id="chmic" aria-label="${esc(tr('Record a voice message'))}">${ico('mic')}</button><div id="chrec" hidden><i class="recdot"></i><span id="chrect">0:00</span><button class="g" id="chrecx" aria-label="${esc(tr('Cancel'))}">${ico('trash')}</button><button id="chrecok" aria-label="${esc(tr('Send'))}">${ico('send')}</button></div>`
);
$('chsay').insertAdjacentHTML('beforebegin', '<small class="hint" id="chup" hidden></small>');
$('chfile').onclick = () => $('chff').click();
$('chff').onchange = e => {
  const f = e.target.files[0];
  e.target.value = '';
  fileSend(f);
};
$('chmic').onclick = recStart;
$('chrecx').onclick = () => recStop(true);
$('chrecok').onclick = () => recStop(false);
/* поле и кнопка отправки меняются местами с микрофоном, как в мессенджерах */
const micSwap = () => {
  const has = !!$('chmsg').value.trim();
  $('chsend').hidden = !has;
  $('chmic').hidden = has;
};
$('chmsg').addEventListener('input', micSwap);
micSwap();
/* перетащить файл в открытый чат */
$('chsheet').addEventListener('dragover', e => {
  if (SOC.open) {
    e.preventDefault();
    $('chsheet').classList.add('drop');
  }
});
$('chsheet').addEventListener('dragleave', () => $('chsheet').classList.remove('drop'));
$('chsheet').addEventListener('drop', e => {
  $('chsheet').classList.remove('drop');
  if (!SOC.open) return;
  e.preventDefault();
  const f = e.dataTransfer.files[0];
  if (f) /^image\//.test(f.type) ? imgShrink(f, 1280, 560000).then(img => (img ? msgSend({ img }) : fileSend(f))) : fileSend(f);
});

/* голосовые сообщения и файлы */
function msgsFiles() {
  const box = $('chm');
  if (!box) return;
  SOC.msgs.forEach(m => {
    const el = box.querySelector(`.chm[data-mid="${CSS.escape(m.id)}"]`);
    if (!el || el.querySelector('.chvm,.chfile')) return;
    if (m.voice && /^data:audio\/[\w.+-]+;base64,/.test(m.voice)) {
      el.classList.remove('bare');
      el.firstElementChild.outerHTML = `<span class="chvm"><button class="vmb" data-vm="${esc(m.id)}" aria-label="${esc(tr('Play'))}">${ico('play')}</button><span class="vmw">${vmBars(m.id)}<span class="vmbar"><i></i></span></span><small class="vmd">${fmt(+m.dur || 0)}</small></span>`;
    } else if (m.file && m.file.mid) {
      const f = m.file,
        aud = isAud(f.type) || isAud(f.n);
      el.classList.remove('bare');
      el.firstElementChild.outerHTML = `<span class="chfile"><span class="fic">${ico(aud ? 'note' : 'file')}</span><span class="fin"><b>${esc(f.n || 'file')}</b><small>${kb(+f.size || 0)}</small></span><span class="fbt">${aud ? `<button class="g" data-fa="play" data-fm="${esc(m.id)}" aria-label="${esc(tr('Play'))}">${ico('play')}</button><button class="g" data-fa="lib" data-fm="${esc(m.id)}" aria-label="${esc(tr('Add to library'))}">${ico('plus')}</button>` : ''}<button class="g" data-fa="dl" data-fm="${esc(m.id)}" aria-label="${esc(tr('Download'))}">${ico('dl')}</button></span></span>`;
    }
  });
  vmUI();
}
$('chb2').addEventListener('click', e => {
  const v = e.target.closest('[data-vm]');
  if (v) {
    vmPlay(v.dataset.vm);
    return;
  }
  const f = e.target.closest('[data-fa]');
  if (f) fileAct(f.dataset.fm, f.dataset.fa);
});
/* остановить запись и голосовое */
function chatCloseMedia() {
  if (REC.mr) recStop(true);
  if (VP.a) {
    VP.a.pause();
    VP.a = null;
    VP.id = '';
  }
}

/* #музыка на всех устройствах: видно, где что играет, можно управлять и перевести музыку сюда */
const DEV = { id: '', name: '', list: {}, unsub: null, uid: '', last: '', lastAt: 0, seen: 0 };
try {
  DEV.id = localStorage.getItem('voxelify-dev') || '';
  if (!DEV.id) {
    DEV.id = 'd' + Math.random().toString(36).slice(2, 10);
    localStorage.setItem('voxelify-dev', DEV.id);
  }
  DEV.name = localStorage.getItem('voxelify-devname') || '';
} catch (e) {
  DEV.id = 'd' + Math.random().toString(36).slice(2, 10);
}
function devAuto() {
  const u = navigator.userAgent;
  const os = /iPhone/.test(u)
    ? 'iPhone'
    : /iPad/.test(u)
      ? 'iPad'
      : /Android/.test(u)
        ? /Mobile/.test(u)
          ? tr('Android phone')
          : tr('Android tablet')
        : /Windows/.test(u)
          ? 'Windows'
          : /Mac OS X/.test(u)
            ? 'Mac'
            : /Linux/.test(u)
              ? 'Linux'
              : tr('Device');
  const br = window.vxDesk
    ? tr('Voxelify program')
    : /Edg\//.test(u)
      ? 'Edge'
      : /OPR\//.test(u)
        ? 'Opera'
        : /YaBrowser/.test(u)
          ? 'Yandex'
          : /Firefox\//.test(u)
            ? 'Firefox'
            : /Chrome\//.test(u)
              ? 'Chrome'
              : /Safari\//.test(u)
                ? 'Safari'
                : '';
  return os + (br ? ' · ' + br : '');
}
const devName = () => DEV.name || devAuto();
const devCol = () => FB.db.collection('dev').doc(DEV.uid).collection('l');
function devNow() {
  const t = queue[idx],
    ra = typeof radioFb !== 'undefined' && radioFb;
  let tr0 = null;
  if (t) {
    const src = t.stream && !/^blob:/.test(t.stream) ? t.stream : null;
    tr0 = {
      name: String(t.name || '').slice(0, 200),
      artist: String(t.artist || '').slice(0, 200),
      src,
      radio: !!t.radio,
      cid: t.ct ? t.cid : '',
      key: t.size ? String(t.size) : '',
      dur: +t.dur || 0
    };
  }
  return { n: devName(), t: tr0, pos: t ? (ra ? 0 : +a.currentTime || 0) : 0, pl: !!t && isPlaying(), at: Date.now() };
}
function devPush(force) {
  const u = myUid();
  if (!u || !FB || !fbOn() || u !== DEV.uid) return;
  const d = devNow(),
    k = JSON.stringify([d.n, d.t && d.t.name, d.pl]);
  if (!force && k === DEV.last && Date.now() - DEV.lastAt < 20000) return;
  DEV.last = k;
  DEV.lastAt = Date.now();
  devCol()
    .doc(DEV.id)
    .set(d, { merge: true })
    .catch(() => {});
}
try {
  DEV.seen = +localStorage.getItem('voxelify-devseen') || 0;
} catch (e) {}
setInterval(() => {
  if (!fbOn()) return;
  if (myUid() !== DEV.uid) {
    if (FB || !myUid()) devStart();
  } else devPush();
}, 2000);
['play', 'pause', 'loadedmetadata'].forEach(ev => a.addEventListener(ev, () => setTimeout(() => devPush(), 300)));
addEventListener('pagehide', () => {
  if (DEV.uid && FB)
    devCol()
      .doc(DEV.id)
      .set({ pl: false, at: Date.now() }, { merge: true })
      .catch(() => {});
});
/* приходит команда с другого моего устройства */
async function devCmd(c) {
  const x = c.a;
  if (x === 'pause') {
    a.pause();
    try {
      ra.pause();
    } catch (e) {}
  } else if (x === 'play') {
    (typeof radioFb !== 'undefined' && radioFb ? ra : a).play().catch(() => toast(tr('Press ▶ to continue')));
  } else if (x === 'next') next();
  else if (x === 'prev') prev();
  else if (x === 'take' && c.t) {
    const ok = await devPlay(c.t, +c.pos || 0, +c.sent || Date.now(), c.pl !== false);
    if (ok) toast(trf('Moved here from “{d}”', { d: c.from || '' }));
  }
  devPush(true);
}
/* играть то, что играло другое устройство, с той же секунды */
async function devPlay(t, pos, at, go) {
  const el = Math.max(0, (Date.now() - at) / 1000),
    p = pos + (go ? el + 0.4 : 0);
  let it = null;
  DEV.seek = { p, go, until: Date.now() + 9000, t0: Date.now() };
  if (t.cid) {
    it = {
      id: 'ct:' + t.cid,
      ct: 1,
      cid: t.cid,
      name: t.name,
      artist: t.artist,
      cover: null,
      stream: t.src,
      auid: 'ct:' + t.cid,
      dur: t.dur,
      likes: 0
    };
  } else if (t.src) {
    it = {
      id: 'dv:' + Date.now(),
      name: t.name,
      artist: t.artist,
      album: '',
      cover: null,
      stream: t.src,
      radio: t.radio ? 1 : undefined,
      dur: t.dur
    };
  } else {
    const n = String(t.name || '').toLowerCase(),
      ar = String(t.artist || '').toLowerCase();
    const m =
      tracks.find(x => t.key && String(x.size) === t.key && String(x.name || '').toLowerCase() === n) ||
      tracks.find(x => String(x.name || '').toLowerCase() === n && (!ar || String(x.artist || '').toLowerCase() === ar)) ||
      tracks.find(x => String(x.name || '').toLowerCase() === n);
    if (m) {
      queue = tracks.slice();
      const i = queue.findIndex(x => x.id === m.id);
      play(i);
      await devSeek();
      return true;
    }
    toast(trf('“{t}” is a file on the other device. Add it here too, and it will pick up.', { t: t.name }));
    return false;
  }
  queue = [it];
  uq = [];
  if (t.radio) DEV.seek = null;
  play(0);
  if (!t.radio) await devSeek();
  return true;
}
/* перемотать на другом устройстве */
function devSeek() {
  return new Promise(res => {
    const t0 = Date.now(),
      f = () => {
        const s = DEV.seek;
        if (!s) {
          res();
          return;
        }
        if (Date.now() > s.until) {
          DEV.seek = null;
          res();
          return;
        }
        if (a.readyState >= 1 && isFinite(a.duration) && a.duration > 0) {
          const want = s.p + ((Date.now() - s.t0) / 1000) * (s.go ? 1 : 0);
          if (s.p >= a.duration - 1) {
            DEV.seek = null;
            res();
            return;
          }
          if (Math.abs(a.currentTime - want) > 1.2) {
            try {
              a.currentTime = want;
            } catch (e) {}
            s.tries = (s.tries || 0) + 1;
            if (s.tries < 6) {
              setTimeout(f, 400);
              return;
            }
          } else if (!s.ok) {
            s.ok = 1;
            setTimeout(f, 700);
            return;
          }
          DEV.seek = null;
          if (!s.go) a.pause();
          res();
        } else setTimeout(f, 120);
      };
    setTimeout(f, 150);
  });
}
/* отправить команду другому устройству */
function devSend(to, cmd) {
  if (!DEV.uid) return;
  devCol()
    .doc(to)
    .set({ cmd: { ...cmd, at: Date.now(), from: devName() } }, { merge: true })
    .catch(() => toast(tr('Not allowed.')));
}
async function devHere(id) {
  const d = DEV.list[id];
  if (!d || !d.t) return;
  const ok = await devPlay(d.t, +d.pos || 0, +d.at || Date.now(), true);
  if (ok) {
    devSend(id, { a: 'pause' });
    toast(trf('Now playing here. “{d}” is paused.', { d: d.n || '' }));
  }
}
function devThere(id) {
  const n = devNow();
  if (!n.t) {
    toast(tr('Nothing is playing here'));
    return;
  }
  if (!n.t.src && !n.t.cid) toast(tr('If this file isn’t on that device, add it there too.'));
  devSend(id, { a: 'take', t: n.t, pos: n.pos, sent: Date.now(), pl: true });
  a.pause();
}
/* какие мои устройства сейчас в сети */
const devLive = () =>
  Object.entries(DEV.list)
    .filter(([id, d]) => id !== DEV.id && d && Date.now() - (+d.at || 0) < 14 * 864e5)
    .sort((x, y) => (+y[1].at || 0) - (+x[1].at || 0));
/* полоса над плеером: «играет на телефоне» */
/* ниже дополнена 2 раза, все места: node tools/where.js devUI */
function devUI() {
  const bar = $('devbar');
  if (bar) {
    const p = devLive().find(([, d]) => d.pl && d.t && Date.now() - (+d.at || 0) < 120000);
    const hid = !p || sessionStorage.getItem('vx-devx') === p[0] + (p[1].t && p[1].t.name);
    bar.hidden = hid;
    if (!hid) {
      const [id, d] = p;
      bar.innerHTML = `<span class="dvi">${ico('devices')}</span><span class="dvt"><small>${esc(trf('Playing on “{d}”', { d: d.n || tr('Device') }))}</small><b>${esc(d.t.name)}${d.t.artist ? ' — ' + esc(d.t.artist) : ''}</b></span><button class="tg on" data-dv="here" data-id="${esc(id)}">${esc(tr('Listen here'))}</button><button class="g" data-dv="pause" data-id="${esc(id)}" aria-label="${esc(tr('Pause'))}">${ico('pause')}</button><button class="g" data-dv="x" data-id="${esc(id)}" aria-label="${esc(tr('Hide'))}">${ico('x')}</button>`;
    }
  }
  if (!$('devs').hidden) devDraw();
}
document.body.insertAdjacentHTML(
  'beforeend',
  `<div id="devbar" hidden role="status"></div><div id="devs" hidden><div id="devsheet" role="dialog" aria-label="${esc(tr('My devices'))}"><div class="sh"><h2>${esc(tr('My devices'))}</h2><button class="g" id="devx" aria-label="${esc(tr('Close'))}">${ico('x')}</button></div><div id="devb"></div></div></div>`
);
$('togbar').after($('devbar'));
/* ниже дополнена 5 раз, все места: node tools/where.js devDraw */
function devDraw() {
  const b = $('devb'),
    L = devLive();
  if (!myUid()) {
    b.innerHTML = `<p class="hint">${esc(tr('Sign in with Google or e-mail on each device, and you can see and control the music on all of them.'))}</p>`;
    return;
  }
  const me = devNow();
  b.innerHTML =
    `<div class="devr me"><span class="dvi">${ico('devices')}</span><span class="dvt"><b>${esc(me.n)} <span class="tgb you">${esc(tr('this device'))}</span></b><small>${me.t ? esc(me.t.name) : esc(tr('Nothing is playing'))}</small></span><button class="g" id="devren" aria-label="${esc(tr('Rename'))}">${ico('edit')}</button></div>` +
    (L.length
      ? L.map(([id, d]) => {
          const fresh = Date.now() - (+d.at || 0) < 120000,
            on = fresh && d.pl;
          return `<div class="devr"><span class="dvi${on ? ' on' : ''}">${ico('devices')}</span><span class="dvt"><b>${esc(d.n || tr('Device'))}</b><small>${d.t ? (on ? '▶ ' : '') + esc(d.t.name) + (d.t.artist ? ' — ' + esc(d.t.artist) : '') : esc(tr('Nothing is playing'))} · ${fresh ? esc(tr('online')) : esc(hhmm(d.at))}</small></span>
  <span class="dvb">${d.t ? `<button class="g" data-dv="prev" data-id="${esc(id)}" aria-label="${esc(tr('Previous'))}">${ico('prev')}</button><button class="g" data-dv="${on ? 'pause' : 'play'}" data-id="${esc(id)}" aria-label="${esc(tr(on ? 'Pause' : 'Play'))}">${ico(on ? 'pause' : 'play')}</button><button class="g" data-dv="next" data-id="${esc(id)}" aria-label="${esc(tr('Next'))}">${ico('next')}</button><button class="tg" data-dv="here" data-id="${esc(id)}">${esc(tr('Listen here'))}</button>` : ''}<button class="tg" data-dv="there" data-id="${esc(id)}">${ico('cast')} ${esc(tr('Play there'))}</button></span></div>`;
        }).join('')
      : `<p class="hint chemp">${ico('devices')}<br>${esc(tr('Open Voxelify on your phone or computer with the same account, and it will appear here.'))}</p>`) +
    `<p class="hint">${esc(tr('Online tracks (Voxelify, Audius, radio) continue from the same second. Your own files continue if the same file is in the library on the other device.'))}</p>`;
}
function devsOpen() {
  showAnim($('devs'));
  devDraw();
}
$('devx').onclick = () => hideAnim($('devs'));
$('devs').onclick = e => {
  if (e.target === $('devs')) hideAnim($('devs'));
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-dv]');
  if (!b) return;
  const id = b.dataset.id,
    k = b.dataset.dv;
  if (k === 'here') devHere(id);
  else if (k === 'there') devThere(id);
  else if (k === 'x') {
    const d = DEV.list[id];
    try {
      sessionStorage.setItem('vx-devx', id + (d && d.t && d.t.name));
    } catch (e2) {}
    devUI();
  } else devSend(id, { a: k });
});
$('devb').addEventListener('click', e => {
  if (e.target.closest('#devren')) {
    const v = prompt(tr('Name of this device'), devName());
    if (v !== null) {
      DEV.name = v.trim().slice(0, 40);
      try {
        localStorage.setItem('voxelify-devname', DEV.name);
      } catch (e2) {}
      devPush(true);
      devDraw();
    }
  }
});
applyTheme();
window.__devReady = 1;
