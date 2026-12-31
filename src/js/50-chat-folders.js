/* ─── Папки чатов, комментарии, команды, круглые видео ─── */
/* ================= #Чаты взрослеют: папки, каналы с комментариями, круглые видео, тихая отправка, команды через косую черту, «Слушает сейчас» с кнопкой входа и маленький плеер в каждом треке ================= */

/* #тихая отправка: правая кнопка (или долгое нажатие) на «Отправить». Друг получит сообщение без звука и уведомления */
let SIL = false;
pushTo = (f =>
  function () {
    if (SIL) return Promise.resolve();
    return f.apply(this, arguments);
  })(pushTo);
async function silSend(w) {
  SIL = true;
  try {
    if (w === 'dm') await chatSay();
    else await svSay();
  } finally {
    SIL = false;
  }
}
function silMenu(e, w) {
  const i = $(w === 'dm' ? 'chmsg' : 'svt');
  if (!i || !i.value.trim()) return;
  e.preventDefault();
  e.stopPropagation();
  showMenu(e.clientX, e.clientY, [{ ic: 'mute', l: tr('Send without sound'), f: () => silSend(w) }]);
}
$('chsend').addEventListener('contextmenu', e => silMenu(e, 'dm'));
$('svsend').addEventListener('contextmenu', e => silMenu(e, 'sv'));

/* #команды через косую черту в любом чате: отвечает плеер, отправляется только карточка трека */
const SLC = [
  ['/play', 'Play a track from your library and share it here', 'name'],
  ['/track', 'A card of the track playing now', ''],
  ['/poll', 'Quick poll: /poll question | answer | answer', ''],
  ['/roll', 'Roll a die: /roll, /roll 20 or /roll 2d6', ''],
  ['/slowed', 'Turn on the slowed sound', ''],
  ['/nightcore', 'Turn on nightcore', ''],
  ['/reverb', 'Turn on reverb', ''],
  ['/8d', '8D sound', ''],
  ['/normal', 'Normal sound', ''],
  ['/skip', 'Next track', ''],
  ['/prev', 'Previous track', ''],
  ['/pause', 'Pause or play', '']
];
async function slShare(t, w) {
  if (!t) return;
  try {
    const k = await shCard(t, false);
    if (!k) return;
    const text = '🎵 ' + k.t + (k.a ? ' — ' + k.a : '');
    if (w === 'dm') await msgSend({ text, trk: k });
    else await svSend({ text, file: { n: k.t, size: 0, type: '', trk: k } });
  } catch (e) {}
}
/* /np — прежнее имя /track: работает, но в подсказках не повторяется */
const slHas = c => c === '/np' || SLC.some(x => x[0] === c);
/* бросок: «» — от 1 до 100, «20» — от 1 до 20, «2d6» — два кубика по шесть граней */
function slRoll(q) {
  const d = q.match(/^(\d{1,2})?d(\d{1,4})$/i),
    k = d ? Math.min(10, Math.max(1, +(d[1] || 1))) : 1,
    n = d ? Math.max(2, +d[2]) : /^\d{1,6}$/.test(q) ? Math.max(2, +q) : 100,
    R = Array.from({ length: k }, () => 1 + (crypto.getRandomValues(new Uint32Array(1))[0] % n));
  return `🎲 ${k > 1 ? k : ''}d${n} → ${k > 1 ? R.join(' + ') + ' = ' + R.reduce((a, b) => a + b, 0) : R[0]}`;
}
/* опрос: вопрос и хотя бы два ответа уходят сразу, иначе открывается окно опроса с тем, что уже написано */
function slPoll(q, w) {
  const P = q
    .split('|')
    .map(x => x.trim())
    .filter(Boolean);
  if (P.length > 2) {
    const o = { poll: cxPoll({ q: P[0], o: P.slice(1) }) },
      text = '📊 ' + o.poll.q;
    return w === 'dm' ? msgSend({ text, ...o }) : svSend({ text, file: { n: '', size: 0, type: '', ...o } });
  }
  cxEdit(w, 'poll');
  if (P.length)
    setTimeout(() => {
      const I = $('cxrows') ? $('cxrows').querySelectorAll('input') : [];
      if ($('cxq')) $('cxq').value = P[0].slice(0, 200);
      if (P[1] && I[0]) I[0].value = P[1].slice(0, 80);
      const e = [...I].find(x => !x.value);
      if (e) e.focus();
    }, 60);
  return true;
}
/* выполнить команду; false — сообщение не ушло, и текст вернётся в поле */
async function slRun(v, w) {
  const m = v.trim().match(/^\/([a-z0-9]+)(?:\s+([\s\S]*))?$/i);
  if (!m) return false;
  const c = '/' + m[1].toLowerCase(),
    a = (m[2] || '').trim(),
    q = a.toLowerCase();
  if (!slHas(c)) return false;
  if (c === '/roll') return w === 'dm' ? msgSend({ text: slRoll(q) }) : svSend({ text: slRoll(q) });
  if (c === '/poll') return slPoll(a, w);
  if (c === '/play') {
    if (!q) {
      toast(tr('Write the name of a track after /play'));
      return true;
    }
    const L = tracks.filter(t => !t.radio),
      t =
        L.find(t => String(t.name || '').toLowerCase() === q) ||
        L.find(t => (String(t.name || '') + ' ' + String(t.artist || '')).toLowerCase().includes(q));
    if (!t) {
      toast(tr('Nothing found in your library'));
      return true;
    }
    playNow(t);
    await slShare(t, w);
    return true;
  }
  if (c === '/track' || c === '/np') {
    const t = queue[idx];
    if (!t) {
      toast(tr('Nothing is playing'));
      return true;
    }
    await slShare(t, w);
    return true;
  }
  if (c === '/slowed') setSfx('slow');
  else if (c === '/nightcore') setSfx('nightcore');
  else if (c === '/reverb') setSfx('reverb');
  else if (c === '/normal') {
    setSfx('');
    if (cfg.s8d) set8d(false);
  } else if (c === '/8d') set8d(!cfg.s8d);
  else if (c === '/skip') $('nx').click();
  else if (c === '/prev') $('pv').click();
  else if (c === '/pause') $('pp').click();
  return true;
}
function slTry(e, w) {
  const i = $(w === 'dm' ? 'chmsg' : 'svt');
  if (!i || !/^\/[a-z0-9]/i.test(i.value)) return;
  const v = i.value,
    m = v.trim().match(/^\/([a-z0-9]+)/i);
  if (!m || !slHas('/' + m[1].toLowerCase())) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  i.value = '';
  slHide();
  try {
    if (w === 'dm') micSwap();
    else svGrow();
  } catch (x) {}
  Promise.resolve(slRun(v, w)).then(ok => {
    if (ok === false && !i.value) i.value = v;
  });
}
$('chmsg').addEventListener(
  'keydown',
  e => {
    if (slKeys(e, 'dm')) return;
    if (e.key === 'Enter' && !e.shiftKey) slTry(e, 'dm');
  },
  true
);
$('chsend').addEventListener('click', e => slTry(e, 'dm'), true);
$('svt').addEventListener(
  'keydown',
  e => {
    if (slKeys(e, 'sv')) return;
    if (e.key === 'Enter' && !e.shiftKey && $('svmen').hidden) slTry(e, 'sv');
  },
  true
);
$('svsend').addEventListener('click', e => slTry(e, 'sv'), true);
/* список подсказок над полем */
document.body.insertAdjacentHTML('beforeend', '<div id="slcp" class="slcp" hidden></div>');
function slHide() {
  $('slcp').hidden = true;
}
function slShow(i, w) {
  const v = i.value;
  if (!/^\/[a-z0-9]*$/i.test(v)) {
    slHide();
    return;
  }
  const L = SLC.filter(x => x[0].startsWith(v.toLowerCase()));
  if (!L.length) {
    slHide();
    return;
  }
  const P = $('slcp'),
    r = i.getBoundingClientRect();
  P.innerHTML = L.map(
    ([c, d, a], k) =>
      `<button data-slc="${c}" data-slw="${w}"${k ? '' : ' class="on"'}><b>${c}</b>${a ? ` <em>${esc(tr(a))}</em>` : ''}<small>${esc(tr(d))}</small></button>`
  ).join('');
  P.hidden = false;
  P.style.left = Math.max(8, r.left) + 'px';
  P.style.width = Math.min(360, r.width + 60) + 'px';
  P.style.bottom = innerHeight - r.top + 6 + 'px';
}
/* стрелки выбирают команду, Tab и Enter вставляют её, Esc закрывает; true — клавиша уже обработана */
function slKeys(e, w) {
  const P = $('slcp');
  if (P.hidden || !['ArrowDown', 'ArrowUp', 'Tab', 'Enter', 'Escape'].includes(e.key) || e.isComposing) return false;
  const L = [...P.children],
    k = L.findIndex(b => b.classList.contains('on')),
    i = $(w === 'dm' ? 'chmsg' : 'svt'),
    c = L[k] && L[k].dataset.slc;
  /* команда уже набрана целиком: Enter её выполнит */
  if (e.key === 'Enter' && (e.shiftKey || !c || i.value.trim().toLowerCase() === c)) return false;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (e.key === 'Escape') slHide();
  else if (e.key === 'Tab' || e.key === 'Enter') slPut(c, w);
  else {
    const n = (k + (e.key === 'ArrowDown' ? 1 : L.length - 1)) % L.length;
    L.forEach((b, j) => b.classList.toggle('on', j === n));
    L[n].scrollIntoView({ block: 'nearest' });
  }
  return true;
}
/* команда в поле; если ей нужны слова, после неё пробел */
function slPut(c, w) {
  const i = $(w === 'dm' ? 'chmsg' : 'svt');
  if (!c) return;
  i.value = c + (c === '/play' || c === '/poll' ? ' ' : '');
  i.focus();
  slHide();
  try {
    if (w === 'dm') micSwap();
  } catch (x) {}
}
$('chmsg').addEventListener('input', e => slShow(e.target, 'dm'));
$('svt').addEventListener('input', e => slShow(e.target, 'sv'));
$('chmsg').addEventListener('blur', () => setTimeout(slHide, 150));
$('svt').addEventListener('blur', () => setTimeout(slHide, 150));
$('slcp').addEventListener('mousedown', e => e.preventDefault());
$('slcp').addEventListener('click', e => {
  const b = e.target.closest('[data-slc]');
  if (!b) return;
  const w = b.dataset.slw,
    i = $(w === 'dm' ? 'chmsg' : 'svt'),
    c = b.dataset.slc;
  slHide();
  if (c === '/play' || c === '/poll') {
    slPut(c, w);
    return;
  }
  i.value = c;
  slTry({ preventDefault() {}, stopImmediatePropagation() {} }, w);
});

/* #маленький плеер в каждом присланном треке: «Играть», «Замедлить», Nightcore, «Сохранить» и полоса */
trkCard = (f =>
  function (k, mid, w) {
    const h = f.apply(this, arguments);
    if (k.r) return h;
    const at = `data-tm="${esc(mid)}" data-tw="${w}"`;
    const x = `<button class="g trkfx" data-trkx="slow" ${at} title="${esc(tr('Slowed'))}">${esc(tr('Slowed'))}</button><button class="g trkfx" data-trkx="nc" ${at} title="${esc(tr('Nightcore'))}">${esc(tr('Nightcore'))}</button><button class="g" data-trkx="save" ${at} aria-label="${esc(tr('Save to library'))}" title="${esc(tr('Save to library'))}">${ico('heart')}</button>`;
    return h
      .replace(/<button class="g" data-trk="lib"[^>]*>[\s\S]*?<\/button>/, '')
      .replace(
        '<span class="trkp" hidden>',
        `<span class="trkx">${x}</span><span class="trkbar"><i></i></span><span class="trkp" hidden>`
      )
      .replace('<span class="trkc', '<span data-trkid="' + esc(trkQid(k, mid)) + '" class="trkc');
  })(trkCard);
function trkQid(k, mid) {
  return k.k === 'url' ? 'trk:' + mid : 'trk:' + k.h + ':' + k.i;
}
addEventListener(
  'click',
  async e => {
    const b = e.target.closest('[data-trkx]');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    const card = b.closest('.trkc'),
      act = b.dataset.trkx,
      pb = card && card.querySelector('[data-trk="play"]');
    if (!pb) return;
    if (act === 'slow' || act === 'nc') {
      setSfx(act === 'slow' ? 'slow' : 'nightcore');
      const cur = queue[idx];
      if (cur && cur.id === card.dataset.trkid) {
        if (a.paused) a.play().catch(() => {});
      } else pb.click();
      return;
    }
    const k = trkOf(b.dataset.tm, b.dataset.tw);
    if (!k) return;
    if (k.k === 'p2p') {
      const lib = document.createElement('button');
      lib.dataset.trk = 'lib';
      lib.dataset.tm = b.dataset.tm;
      lib.dataset.tw = b.dataset.tw;
      lib.hidden = true;
      card.appendChild(lib);
      lib.click();
      lib.remove();
      return;
    }
    const cur = queue[idx];
    if (!(cur && cur.id === card.dataset.trkid)) pb.click();
    let n = 0;
    const w = setInterval(() => {
      const s = $('savb');
      if (++n > 40 || (s && !s.hidden && queue[idx] && queue[idx].id === card.dataset.trkid)) {
        clearInterval(w);
        if (s && !s.hidden) s.click();
        else toast(tr('This track can’t be saved'));
      }
    }, 150);
  },
  true
);
setInterval(() => {
  const cur = queue[idx],
    id = cur && cur.id;
  document.querySelectorAll('.trkc[data-trkid]').forEach(c => {
    const on = !!id && c.dataset.trkid === id;
    c.classList.toggle('playing', on && !a.paused);
    const i = c.querySelector('.trkbar>i');
    if (i) i.style.width = on && a.duration ? Math.min(100, (a.currentTime / a.duration) * 100) + '%' : '0%';
    const p = c.querySelector('[data-trk="play"]');
    if (p) {
      const want = on && !a.paused ? 'pause' : 'play';
      if (p.dataset.ic !== want) {
        p.dataset.ic = want;
        p.innerHTML = ico(want) + ' ' + esc(tr(want === 'pause' ? 'Pause' : 'Play'));
      }
    }
  });
}, 400);
addEventListener(
  'click',
  e => {
    const p = e.target.closest('.trkc[data-trkid] [data-trk="play"]');
    if (!p) return;
    const c = p.closest('.trkc'),
      cur = queue[idx];
    if (cur && cur.id === c.dataset.trkid) {
      e.preventDefault();
      e.stopImmediatePropagation();
      a.paused ? a.play().catch(() => {}) : a.pause();
    }
  },
  true
);

/* #круглые видео: нажать круглую кнопку, до минуты, отправить */
const RV = { st: null, mr: null, ch: [], t0: 0, tm: 0, w: '' };
document.body.insertAdjacentHTML(
  'beforeend',
  `<div id="rvrec" hidden><div class="rvbox"><div class="rvc"><video id="rvv" playsinline muted autoplay></video><svg class="rvring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48"/></svg></div><b id="rvt">0:00</b><div class="rb"><button class="g" id="rvx" aria-label="${esc(tr('Cancel'))}">${ico('trash')}</button><button id="rvok">${ico('send')} ${esc(tr('Send'))}</button></div></div></div>`
);
$('chmic').insertAdjacentHTML(
  'beforebegin',
  `<button class="g" id="chrv" aria-label="${esc(tr('Round video message'))}" title="${esc(tr('Round video message'))}">${ico('cam')}</button>`
);
$('svmic').insertAdjacentHTML(
  'beforebegin',
  `<button class="g" id="svrv" aria-label="${esc(tr('Round video message'))}" title="${esc(tr('Round video message'))}">${ico('cam')}</button>`
);
$('chrv').onclick = () => rvStart('dm');
$('svrv').onclick = () => rvStart('sv');
{
  const sw = () => {
    $('chrv').hidden = $('chmic').hidden;
  };
  new MutationObserver(sw).observe($('chmic'), { attributes: true, attributeFilter: ['hidden'] });
  sw();
}
/* начать круглое видео */
async function rvStart(w) {
  if (RV.mr) return;
  if (!window.MediaRecorder || !navigator.mediaDevices) {
    toast(tr('This browser can’t record video'));
    return;
  }
  if (w === 'sv' && !(SV.cid && svWrite(SV.cid))) return;
  if (w === 'dm' && !SOC.open) return;
  try {
    RV.st = await micGet({
      video: { width: { ideal: 480 }, height: { ideal: 480 }, aspectRatio: { ideal: 1 }, facingMode: 'user' }
    });
  } catch (e) {
    toast(tr('No access to the camera'));
    return;
  }
  const ty =
    ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find(t =>
      MediaRecorder.isTypeSupported(t)
    ) || '';
  RV.w = w;
  RV.ch = [];
  RV.no = false;
  RV.mr = new MediaRecorder(RV.st, { ...(ty ? { mimeType: ty } : {}), videoBitsPerSecond: 360000, audioBitsPerSecond: 48000 });
  RV.mr.ondataavailable = e => {
    if (e.data && e.data.size) RV.ch.push(e.data);
  };
  RV.mr.onstop = () => rvDone();
  RV.mr.start(1000);
  RV.t0 = Date.now();
  $('rvv').srcObject = RV.st;
  $('rvv')
    .play()
    .catch(() => {});
  showAnim($('rvrec'));
  clearInterval(RV.tm);
  RV.tm = setInterval(() => {
    const s = (Date.now() - RV.t0) / 1000;
    $('rvt').textContent = fmt(s);
    $('rvrec').style.setProperty('--rv', Math.min(1, s / 60));
    if (s >= 60) RV.mr && RV.mr.state === 'recording' && RV.mr.stop();
  }, 200);
}
/* закончить запись */
function rvStop(no) {
  if (!RV.mr) return;
  RV.no = !!no;
  if (RV.mr.state === 'recording') RV.mr.stop();
  else rvDone();
}
async function rvDone() {
  clearInterval(RV.tm);
  const dur = Math.round((Date.now() - RV.t0) / 1000),
    mr = RV.mr;
  RV.mr = null;
  if (RV.st) RV.st.getTracks().forEach(t => t.stop());
  RV.st = null;
  $('rvv').srcObject = null;
  hideAnim($('rvrec'));
  if (RV.no || dur < 1 || !RV.ch.length) return;
  const type = ((mr && mr.mimeType) || 'video/webm').split(';')[0],
    b = new Blob(RV.ch, { type });
  RV.ch = [];
  if (b.size > FMAX) {
    toast(trf('Files up to {n} MB', { n: 5 }));
    return;
  }
  await rvSend(b, dur, RV.w);
}
$('rvx').onclick = () => rvStop(true);
$('rvok').onclick = () => rvStop(false);
/* отправить круглое видео */
async function rvSend(b, dur, w) {
  const f = new File([b], 'round-video.' + (/mp4/.test(b.type) ? 'mp4' : 'webm'), { type: b.type }),
    b64 = (await blobUrl64(f)).split(',')[1] || '',
    n = Math.max(1, Math.ceil(b64.length / FPART)),
    meta = { n: f.name, size: f.size, type: String(f.type).slice(0, 80), parts: n, rv: 1, dur };
  if (w === 'dm') {
    const id = SOC.open,
      u = myUid();
    if (!id || !u) return;
    const mid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      C = FB.db.collection('chats').doc(id);
    try {
      for (let i = 0; i < n; i++)
        await C.collection('f')
          .doc(mid + '_' + i)
          .set({ from: u, mid, i, d: b64.slice(i * FPART, (i + 1) * FPART), at: Date.now() });
      await msgSend({ file: { ...meta, mid } }, mid);
    } catch (e) {
      toast(tr('Not sent. You can only write to friends.'));
    }
    return;
  }
  const s = SV.sid,
    c = SV.cid;
  if (!s || !c) return;
  const mid = Date.now().toString(36) + svId(4),
    C = svRef(s).collection('c').doc(c).collection('f');
  try {
    for (let i = 0; i < n; i++)
      await C.doc(mid + '_' + i).set({ from: SV.uid, mid, i, d: b64.slice(i * FPART, (i + 1) * FPART), at: Date.now() });
    await svSend({ file: { ...meta, mid } });
  } catch (e) {
    svErr(e);
  }
}
/* как круглое видео выглядит в чате: круг, играет по нажатию */
const rvHtml = (m, w) =>
  `<span class="chfile rvm" data-rv="${esc(m.id)}" data-rw="${w}"><video playsinline preload="none"></video><span class="rvp">${ico('play')}</span><small>${fmt(+m.file.dur || 0)}</small></span>`;
/* круглые видео */
function msgsRound() {
  const box = $('chm');
  if (box)
    for (const m of SOC.msgs) {
      if (!m.file || !m.file.rv) continue;
      const el = box.querySelector(`.chm[data-mid="${CSS.escape(m.id)}"]`);
      const fe = el && el.querySelector('.chfile:not(.rvm)');
      if (fe) {
        fe.outerHTML = rvHtml(m, 'dm');
        el.classList.add('rvmsg');
      }
    }
}
/* круглые видео */
function svExtraRound(box, list) {
  for (const m of list || []) {
    if (!m.file || !m.file.rv) continue;
    const el = box.querySelector(`[data-m="${CSS.escape(m.id)}"]`);
    const fe = el && el.querySelector('.chfile:not(.rvm)');
    if (fe) fe.outerHTML = rvHtml(m, 'sv');
  }
}
document.addEventListener(
  'click',
  async e => {
    const c = e.target.closest('.rvm[data-rv]');
    if (!c) return;
    e.preventDefault();
    e.stopPropagation();
    const v = c.querySelector('video');
    if (v.src) {
      if (v.paused) {
        document.querySelectorAll('.rvm video').forEach(x => {
          if (x !== v) x.pause();
        });
        v.play().catch(() => {});
      } else v.pause();
      return;
    }
    const id = c.dataset.rv,
      m =
        c.dataset.rw === 'dm' ? SOC.msgs.find(x => x.id === id) : [...(SV.msgs || []), ...(SV.thm || [])].find(x => x.id === id);
    if (!m || c.classList.contains('busy')) return;
    c.classList.add('busy');
    try {
      const f = c.dataset.rw === 'dm' ? await fileGet(m) : await svFileGet(m);
      v.src = URL.createObjectURL(f);
      v.onplay = () => c.classList.add('on');
      v.onpause = v.onended = () => c.classList.remove('on');
      v.ontimeupdate = () => c.style.setProperty('--rv', v.duration ? v.currentTime / v.duration : 0);
      await v.play();
    } catch (x) {
      toast(tr('Couldn’t download the file. It may have been deleted.'));
    }
    c.classList.remove('busy');
  },
  true
);

/* #каналы: пишут только админы, под каждой записью комментируют все */
function svAnOk(c, s) {
  const x = ((svD(s) || {}).ch || {})[c];
  return !(x && x.an) || svCan('adm', s) || svCan('msg', s);
}
const svIsAn = (c, s) => !!(((svD(s) || {}).ch || {})[c] || {}).an;
const svCmtOk = c => svIsAn(c) && svSee(c) && !svNeedOk(SV.sid);
/* кнопка «Комментировать» */
function svExtraComments(box, list) {
  if (box !== $('svl') || !svIsAn(SV.cid)) return;
  for (const m of list || []) {
    if (+m.tn) continue;
    const el = box.querySelector(`[data-m="${CSS.escape(m.id)}"]`),
      d = el && el.querySelector(':scope>div:nth-child(2)');
    if (d && !d.querySelector('.svthb'))
      d.insertAdjacentHTML(
        'beforeend',
        `<button class="svthb" data-svth="${esc(m.id)}">${ico('chat')} ${esc(tr('Comment'))}</button>`
      );
  }
}
/* выключатель в редакторе канала */
function svChEdNews(c) {
  const add = () => {
    const B = $('svqb');
    if (!B || $('svchan') || !svD() || !svD().ch[c] || svD().ch[c].t !== 't' || !svCan('ch')) return;
    B.insertAdjacentHTML(
      'afterbegin',
      `<div id="svchan" data-c="${esc(c)}">${vxSw('svchansw', !!svD().ch[c].an, 'Channel', 'Only admins and people who manage messages post; everyone else comments under the posts')}</div>`
    );
  };
  add();
  if (RV.ob) RV.ob.disconnect();
  RV.ob = new MutationObserver(() => {
    if ($('svq').hidden) {
      RV.ob.disconnect();
      return;
    }
    add();
  });
  RV.ob.observe($('svqb'), { childList: true });
}
$('svqb').addEventListener(
  'click',
  e => {
    const b = e.target.closest('#svchansw');
    if (!b) return;
    e.stopPropagation();
    const c = b.closest('#svchan').dataset.c,
      d = svD();
    if (!d || !d.ch[c] || !svCan('ch')) return;
    const ch = JSON.parse(JSON.stringify(d.ch));
    ch[c].an = !ch[c].an;
    if (!ch[c].an) delete ch[c].an;
    svUpd({ ch }, 'channel', svChX(c, { ch })).then(() => {
      const x = $('svchan');
      if (x) x.remove();
      const B = $('svqb');
      if (B && !$('svq').hidden)
        B.insertAdjacentHTML(
          'afterbegin',
          `<div id="svchan" data-c="${esc(c)}">${vxSw('svchansw', !!svD().ch[c].an, 'Channel', 'Only admins and people who manage messages post; everyone else comments under the posts')}</div>`
        );
    });
  },
  true
);

/* #«Слушает сейчас» в личном чате: трек друга под именем, одно нажатие — к его музыке */
let LNH = { u: '', t: 0 };
async function lnHead() {
  const id = SOC.open;
  if (!id || $('chats').hidden) return;
  const u = pairOther(id, myUid()),
    s = $('chtt').querySelector('.chtop>span:last-child');
  if (!s) return;
  if (LNH.u !== u || Date.now() - LNH.t > 30000) {
    LNH = { u, t: Date.now() };
    delete USERC[u];
    await userGet(u);
    if (SOC.open !== id) return;
  }
  const c = USERC[u],
    l = lnOf(c && c.d);
  let b = s.querySelector('.chln');
  if (!l) {
    if (b) b.remove();
    return;
  }
  const txt = lnTxt(l) + ' · ' + tr(lnRoom(l) ? 'Join' : 'Listen');
  if (!b) {
    s.insertAdjacentHTML('beforeend', '<button class="chln"></button>');
    b = s.querySelector('.chln');
  }
  if (b.textContent !== txt) {
    b.textContent = txt;
    b.title = tr(lnRoom(l) ? 'Listen together with them' : 'Listen');
  }
  b._ln = l;
}
setInterval(() => {
  if (SOC.open && !$('chats').hidden) lnHead().catch(() => {});
}, 15000);
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest('.chln');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    if (lnRoom(b._ln)) lnJoin(lnRoom(b._ln));
    else lnPlay(b._ln);
  },
  true
);

/* #папки над списком чатов: Все, Личные, Серверы, Каналы, Избранные */
let CHF = libR('voxelify-chf', 'all'),
  CHFAV = [];
try {
  CHFAV = JSON.parse(localStorage.getItem('voxelify-chfav') || '[]')
    .filter(x => typeof x === 'string')
    .slice(0, 100);
} catch (e) {}
const favSave = () => {
    try {
      localStorage.setItem('voxelify-chfav', JSON.stringify(CHFAV));
    } catch (e) {}
  },
  favHas = k => CHFAV.includes(k);
/* добавить в сохранённое */
function favTog(k) {
  const i = CHFAV.indexOf(k);
  if (i >= 0) CHFAV.splice(i, 1);
  else CHFAV.unshift(k);
  favSave();
  toast(tr(i >= 0 ? 'Removed from favourites' : 'Added to favourites'));
  chatsDraw();
}
/* папки чатов */
const FOLD = [
  ['all', 'All'],
  ['dm', 'Personal'],
  ['gr', 'Groups'],
  ['an', 'Channels'],
  ['fav', 'Favourites']
];
if (CHF === 'sv') CHF = 'all';
/* в группе идёт звонок: сколько людей и показывает ли кто-то экран */
function chfCall(s) {
  const L = gcHas(s) ? svvIn(s, GCH) : [];
  return L.length
    ? actHtml([
        {
          i: L.some(u => svvShow((SV.v[s] || {})[u]) === 's') ? 'screen' : 'vol',
          t: trf('In the call: {n}', { n: L.length }),
          live: 1
        }
      ])
    : '';
}
function chfRows() {
  const sAt = s => Math.max(0, ...Object.values(SV.st[s] || {}).map(x => +x.at || 0)),
    my = (SV.my || []).filter(s => svD(s)).sort((a, b) => sAt(b) - sAt(a)),
    R = [];
  for (const s of my) {
    const d = svD(s),
      un = svUnS(s);
    R.push({
      k: 'sv:' + s,
      g: !!d.g,
      html: `<div class="chrow chsv" data-chsv="${esc(s)}" role="button" tabindex="0"><span class="chsvi">${svPic(d, 50)}</span><span class="chi"><b>${esc(d.n || '')}</b><small>${esc(d.g ? trf('{n} members', { n: Object.keys(SV.mem[s] || {}).length }) : tr('Server'))}${sAt(s) ? ' · ' + esc(hhmm(sAt(s))) : ''}</small>${chfCall(s)}</span>${un ? `<i class="undot${un > 1 ? ' men' : ''}"></i>` : ''}${favHas('sv:' + s) ? '<i class="chfavi">★</i>' : ''}</div>`
    });
    for (const [c, x] of Object.entries(d.ch || {}))
      if (x && x.an && x.t === 't' && svSee(c, s)) {
        const uc = svUnread(s, c);
        R.push({
          k: 'ch:' + s + '/' + c,
          an: 1,
          html: `<div class="chrow chsv" data-chsv="${esc(s)}" data-chc2="${esc(c)}" role="button" tabindex="0"><span class="chsvi chani">${ico('send')}</span><span class="chi"><b>${esc(x.n || '')}</b><small>${esc(d.n || '')}</small></span>${uc ? `<i class="undot${uc > 1 ? ' men' : ''}"></i>` : ''}${favHas('ch:' + s + '/' + c) ? '<i class="chfavi">★</i>' : ''}</div>`
        });
      }
  }
  return R;
}
function chfApply() {
  const box = $('chls');
  if (!box) return;
  box.querySelectorAll('.chfold,.chx2').forEach(x => x.remove());
  if (SOC.tab !== 'chats') {
    return;
  }
  const tb = box.querySelector('.chtabs');
  if (!tb) return;
  tb.insertAdjacentHTML(
    'afterend',
    `<div class="rb chfold">${FOLD.map(([k, n]) => `<button class="chip${CHF === k ? ' on' : ''}" data-chf="${k}">${esc(tr(n))}</button>`).join('')}</div>`
  );
  const list = box.querySelector('.chlist');
  if (!list) return;
  list.querySelectorAll('.chrow[data-chopen]').forEach(row => {
    const k = 'dm:' + row.dataset.chopen,
      show = CHF === 'all' || CHF === 'dm' || (CHF === 'fav' && favHas(k));
    row.classList.toggle('fhide', !show);
    row.querySelector('.chfavi') || !favHas(k) || row.insertAdjacentHTML('beforeend', '<i class="chfavi">★</i>');
  });
  const emp = list.querySelector('.chemp');
  if (emp) emp.classList.toggle('fhide', CHF !== 'all' && CHF !== 'dm');
  const R = chfRows().filter(x =>
    CHF === 'all' || CHF === 'gr' ? x.g : CHF === 'dm' ? false : CHF === 'an' ? x.an : (x.g || x.an) && favHas(x.k)
  );
  const none =
    CHF !== 'all' && CHF !== 'dm' && !R.length && !(CHF === 'fav' && list.querySelector('.chrow[data-chopen]:not(.fhide)'));
  list.insertAdjacentHTML(
    'beforeend',
    `<div class="chx2">${R.map(x => x.html).join('')}${none ? `<p class="hint chemp" data-vxm="house">${esc(tr(CHF === 'gr' ? 'Nothing found' : CHF === 'an' ? 'No channels yet. A server admin can make a channel in its settings.' : CHF === 'fav' ? 'Right click a chat (or hold it) and choose “Add to favourites”.' : 'You are not on any server yet.'))}</p>` : ''}</div>`
  );
}
$('chls').addEventListener(
  'click',
  e => {
    const f = e.target.closest('[data-chf]');
    if (f) {
      e.stopPropagation();
      CHF = f.dataset.chf;
      try {
        localStorage.setItem('voxelify-chf', CHF);
      } catch (x) {}
      chfApply();
      return;
    }
    const r = e.target.closest('[data-chsv]');
    if (r) {
      e.stopPropagation();
      const s = r.dataset.chsv,
        c = r.dataset.chc2;
      dmOff();
      svPick(s, c || undefined);
    }
  },
  true
);
$('chls').addEventListener('contextmenu', e => {
  const r = e.target.closest('.chrow[data-chopen],.chrow[data-chsv]');
  if (!r) return;
  e.preventDefault();
  const k = r.dataset.chopen
    ? 'dm:' + r.dataset.chopen
    : r.dataset.chc2
      ? 'ch:' + r.dataset.chsv + '/' + r.dataset.chc2
      : 'sv:' + r.dataset.chsv;
  showMenu(e.clientX, e.clientY, [
    { ic: 'heart', l: tr(favHas(k) ? 'Remove from favourites' : 'Add to favourites'), f: () => favTog(k) }
  ]);
});
/* #на широких экранах перемотка стоит в главном ряду: перемешать, −10, −5, назад, играть, вперёд, +5, +10, повтор. На телефоне ряд не поместится, там она отдельной строкой */
{
  const W = matchMedia('(min-width:701px)'),
    K = $('skr'),
    C = $('ctl'),
    B = [...K.querySelectorAll('.sk')];
  const put = () => {
    const wide = W.matches;
    document.documentElement.classList.toggle('skrow', wide);
    if (wide) {
      $('sh').after(B[0], B[1]);
      $('nx').after(B[2], B[3]);
    } else K.append(...B);
  };
  C.addEventListener('click', e => {
    const b = e.target.closest('.sk[data-s]');
    if (!b) return;
    skipBy(+b.dataset.s);
    b.classList.remove('hit');
    void b.offsetWidth;
    b.classList.add('hit');
  });
  W.addEventListener('change', put);
  put();
}
/* #кнопки перемотки без чисел: одна стрелка — 5 секунд, две — 10 */
IC.rew1 = '<path d="M16 19l-9-7 9-7z" fill="currentColor" stroke="none"/>';
IC.fwd1 = '<path d="M8 19l9-7-9-7z" fill="currentColor" stroke="none"/>';
document.querySelectorAll('.sk[data-s]').forEach(b => {
  const v = +b.dataset.s;
  b.innerHTML = ico(v < 0 ? (v < -5 ? 'rew' : 'rew1') : v > 5 ? 'fwd' : 'fwd1');
});
/* #фоны первыми в Настройках → Оформление */
{
  const p = $('plook'),
    f = $('vwfld'),
    a = $('vwafld');
  if (p && f && !$('vwh3')) {
    p.insertAdjacentHTML('afterbegin', `<h3 class="sgh" id="vwh3">${esc(tr('Background'))}</h3>`);
    $('vwh3').after(f);
    if (a) f.after(a);
  }
}
/* #глубина: картинка чуть идёт за мышью, движущийся слой над ней — чуть больше */
{
  let tx = 0,
    ty = 0,
    raf = 0;
  const ok = () =>
    cfg.vbganim !== false &&
    !!cfg.vbg &&
    matchMedia('(pointer:fine)').matches &&
    !(typeof SAVER !== 'undefined' && SAVER) &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const put = () => {
    raf = 0;
    const b = $('vxbg'),
      c = $('vxfx'),
      on = ok();
    if (b) b.style.translate = on ? `${tx.toFixed(1)}px ${ty.toFixed(1)}px` : '';
    if (c) c.style.translate = on ? `${(tx * 1.8).toFixed(1)}px ${(ty * 1.8).toFixed(1)}px` : '';
  };
  addEventListener(
    'pointermove',
    e => {
      if (e.pointerType !== 'mouse') return;
      tx = (e.clientX / innerWidth - 0.5) * -22;
      ty = (e.clientY / innerHeight - 0.5) * -14;
      if (!raf) raf = requestAnimationFrame(put);
    },
    { passive: true }
  );
  window.vwApply = (f =>
    function () {
      const r = f.apply(this, arguments);
      put();
      return r;
    })(window.vwApply);
}
