/* ─── Звуковые эффекты, рингтон, мини-плеер, фокус ─── */
/* ================= #Звуковые эффекты, обрезка рингтона, мини-плеер, фокус, заявки в комнате, значки, темп ================= */
/* #Замедление с реверберацией, Nightcore, 8D */
var rvC = null,
  rvW = null,
  p8 = null,
  lfo = null,
  lfoG = null;
function fxRate() {
  return { slowed: 0.85, slow: 0.85, uslow: 0.7, nightcore: 1.25 }[cfg.sfx] || 1;
}
function fxGraph() {
  if (!ctx || rvW) return;
  try {
    const c = ctx,
      n = Math.floor(c.sampleRate * 2.8),
      b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    }
    rvC = c.createConvolver();
    rvC.buffer = b;
    rvW = c.createGain();
    rvW.gain.value = 0;
    gainN.connect(rvC);
    rvC.connect(rvW);
    rvW.connect(fadeG);
    p8 = c.createStereoPanner();
    fadeG.disconnect(an);
    fadeG.connect(p8);
    p8.connect(an);
    lfo = c.createOscillator();
    lfo.frequency.value = 0.11;
    lfoG = c.createGain();
    lfoG.gain.value = 0;
    lfo.connect(lfoG);
    lfoG.connect(p8.pan);
    lfo.start();
  } catch (e) {}
}
/* ниже дополнена 3 раза, все места: node tools/where.js fxApply */
function fxApply() {
  const k = fxRate(),
    r = speed * k;
  try {
    a.preservesPitch = k === 1;
    a.mozPreservesPitch = k === 1;
    a.webkitPreservesPitch = k === 1;
  } catch (e) {}
  if (Math.abs(a.playbackRate - r) > 0.001) a.playbackRate = r;
  a.defaultPlaybackRate = r;
  if (ctx) {
    fxGraph();
    if (rvW) {
      const t = ctx.currentTime;
      rvW.gain.setTargetAtTime({ slowed: 0.5, uslow: 0.9, reverb: 0.75 }[cfg.sfx] || 0, t, 0.08);
      lfoG.gain.setTargetAtTime(cfg.s8d ? 0.92 : 0, t, 0.25);
      if (!cfg.s8d) p8.pan.setTargetAtTime(0, t, 0.2);
    }
  }
  sfxUI();
}
function sfxUI() {
  const s = $('sfxseg');
  if (!s) return;
  [...s.children].forEach(b => b.classList.toggle('on', b.dataset.v === (cfg.sfx || '')));
  $('s8d').classList.toggle('on', !!cfg.s8d);
  $('s8d').setAttribute('aria-pressed', !!cfg.s8d);
}
function setSfx(v) {
  cfg.sfx = v;
  persist();
  graph();
  if (ctx && ctx.state === 'suspended') ctx.resume();
  fxApply();
  if (v) toast(tr({ slow: 'Slowed', slowed: 'Slowed + reverb', uslow: 'Ultra Slowed', reverb: 'Reverb' }[v] || 'Nightcore'));
}
function set8d(on) {
  cfg.s8d = on;
  persist();
  graph();
  fxApply();
  if (on) toast(tr('8D sound: best in headphones'));
}
$('sfxseg').onclick = e => {
  const b = e.target.closest('[data-v]');
  if (b) setSfx(b.dataset.v);
};
$('s8d').onclick = () => set8d(!cfg.s8d);
/* ряд «Эффект звука» для меню: встроенные, свои, 8D */
function sfxChips() {
  const mark = (n, on) => n + (on ? ' ✓' : '');
  return {
    lbl: tr('Sound effect'),
    chips: [
      ...[
        ['', 'Normal'],
        ['slow', 'Slowed'],
        ['uslow', 'Ultra Slowed'],
        ['reverb', 'Reverb'],
        ['nightcore', 'Nightcore']
      ].map(([k, n]) => ({ l: mark(tr(n), (cfg.sfx || '') === k), f: () => setSfx(k) })),
      ...mfxL().map(p => ({ l: mark(p.n, cfg.sfx === 'u:' + p.id), f: () => setSfx('u:' + p.id) })),
      { l: mark('8D', cfg.s8d), f: () => set8d(!cfg.s8d) }
    ]
  };
}

/* #Обрезка рингтона: выбрать кусок, послушать, сохранить в WAV или в библиотеку */
var cut = { t: null, buf: null, a: 0, b: 0, au: null, stopT: 0 };
/* открыть обрезку рингтона */
async function cutOpen(t) {
  cut.t = t;
  cut.buf = null;
  $('cutn').textContent = t.name;
  $('cutw').classList.add('ld');
  showAnim($('cut'));
  cutDraw();
  try {
    const blob = await getBlob(t.id);
    if (!blob) throw 0;
    const ab = await blob.arrayBuffer(),
      C = window.OfflineAudioContext || window.webkitOfflineAudioContext,
      oc = new C(2, 1, 44100);
    cut.buf = await new Promise((ok, no) => {
      const p = oc.decodeAudioData(ab, ok, no);
      if (p && p.then) p.then(ok, no);
    });
    const d = cut.buf.duration;
    cut.a = Math.min(d * 0.3, Math.max(0, d - 30));
    cut.b = Math.min(d, cut.a + 30);
    ['cuta', 'cutb'].forEach(i => {
      $(i).max = d.toFixed(2);
      $(i).step = '0.1';
    });
    $('cuta').value = cut.a;
    $('cutb').value = cut.b;
    $('cutw').classList.remove('ld');
    cutDraw();
  } catch (e) {
    hideAnim($('cut'));
    toast(tr('Couldn’t read this file'));
  }
}
/* волна звука и границы отрезка */
function cutDraw() {
  const c = $('cutc'),
    x = c.getContext('2d'),
    W = (c.width = c.clientWidth * 2 || 600),
    H = (c.height = 160);
  x.clearRect(0, 0, W, H);
  if (!cut.buf) {
    $('cutl').textContent = '';
    return;
  }
  const d = cut.buf.getChannelData(0),
    n = d.length,
    step = Math.max(1, Math.floor(n / W)),
    dur = cut.buf.duration,
    xa = (cut.a / dur) * W,
    xb = (cut.b / dur) * W;
  x.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--acc') || '#8b5cf6';
  for (let i = 0; i < W; i++) {
    let m = 0;
    for (let j = i * step, e = Math.min(n, j + step); j < e; j += 4) {
      const v = Math.abs(d[j]);
      if (v > m) m = v;
    }
    const h = Math.max(2, m * H * 0.92);
    x.globalAlpha = i >= xa && i <= xb ? 1 : 0.28;
    x.fillRect(i, (H - h) / 2, 1, h);
  }
  x.globalAlpha = 1;
  x.fillStyle = '#fff';
  x.fillRect(xa - 1, 0, 3, H);
  x.fillRect(xb - 1, 0, 3, H);
  $('cutl').textContent = fmt(cut.a) + ' – ' + fmt(cut.b) + ' · ' + (cut.b - cut.a).toFixed(1) + ' ' + tr('s');
}
$('cuta').oninput = e => {
  cut.a = Math.min(+e.target.value, cut.b - 0.5);
  e.target.value = cut.a;
  cutDraw();
};
$('cutb').oninput = e => {
  cut.b = Math.max(+e.target.value, cut.a + 0.5);
  e.target.value = cut.b;
  cutDraw();
};
$('cutc').onclick = e => {
  if (!cut.buf) return;
  const r = e.currentTarget.getBoundingClientRect(),
    v = ((e.clientX - r.left) / r.width) * cut.buf.duration;
  if (Math.abs(v - cut.a) < Math.abs(v - cut.b)) cut.a = Math.min(v, cut.b - 0.5);
  else cut.b = Math.max(v, cut.a + 0.5);
  $('cuta').value = cut.a;
  $('cutb').value = cut.b;
  cutDraw();
};
/* собрать выбранный отрезок в файл WAV */
function cutWav() {
  const B = cut.buf,
    sr = B.sampleRate,
    ch = Math.min(2, B.numberOfChannels),
    s0 = Math.floor(cut.a * sr),
    s1 = Math.floor(cut.b * sr),
    n = s1 - s0,
    fd = $('cutf').classList.contains('on') ? Math.min(Math.floor(sr * 0.6), Math.floor(n / 4)) : 0;
  const out = new DataView(new ArrayBuffer(44 + n * ch * 2)),
    w = (o, s) => {
      for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i));
    };
  w(0, 'RIFF');
  out.setUint32(4, 36 + n * ch * 2, true);
  w(8, 'WAVE');
  w(12, 'fmt ');
  out.setUint32(16, 16, true);
  out.setUint16(20, 1, true);
  out.setUint16(22, ch, true);
  out.setUint32(24, sr, true);
  out.setUint32(28, sr * ch * 2, true);
  out.setUint16(32, ch * 2, true);
  out.setUint16(34, 16, true);
  w(36, 'data');
  out.setUint32(40, n * ch * 2, true);
  const C = [...Array(ch)].map((_, i) => B.getChannelData(i));
  let o = 44;
  for (let i = 0; i < n; i++) {
    const g = fd ? Math.min(1, i / fd, (n - i) / fd) : 1;
    for (let c = 0; c < ch; c++) {
      const v = Math.max(-1, Math.min(1, C[c][s0 + i] * g));
      out.setInt16(o, v < 0 ? v * 32768 : v * 32767, true);
      o += 2;
    }
  }
  return new Blob([out], { type: 'audio/wav' });
}
const cutName = () =>
  String(cut.t.name)
    .replace(/[\\/:*?"<>|]+/g, '_')
    .slice(0, 60) +
  ' (' +
  tr('ringtone') +
  ').wav';
$('cutplay').onclick = () => {
  if (!cut.buf) return;
  cutStop();
  cut.au = new Audio(URL.createObjectURL(cutWav()));
  a.pause();
  cut.au.play().catch(() => {});
  $('cutplay').classList.add('on');
  cut.au.onended = cutStop;
};
function cutStop() {
  if (cut.au) {
    cut.au.pause();
    URL.revokeObjectURL(cut.au.src);
    cut.au = null;
  }
  $('cutplay').classList.remove('on');
}
$('cutf').onclick = () => {
  $('cutf').classList.toggle('on');
  $('cutf').setAttribute('aria-pressed', $('cutf').classList.contains('on'));
};
$('cutsave').onclick = () => {
  if (!cut.buf) return;
  const u = URL.createObjectURL(cutWav()),
    el = document.createElement('a');
  el.href = u;
  el.download = cutName();
  document.body.appendChild(el);
  el.click();
  el.remove();
  setTimeout(() => URL.revokeObjectURL(u), 30000);
  badgeFlag('cut');
  toast(tr('Saved. On Android: Settings → Sound → Ringtone → add from files.'));
};
$('cutadd').onclick = async () => {
  if (!cut.buf) return;
  const f = new File([cutWav()], cutName(), { type: 'audio/wav' });
  cutStop();
  hideAnim($('cut'));
  await addFiles([f], {});
  badgeFlag('cut');
};
$('cutx').onclick = () => {
  cutStop();
  hideAnim($('cut'));
};
$('cut').onclick = e => {
  if (e.target === $('cut')) {
    cutStop();
    hideAnim($('cut'));
  }
};
addEventListener('resize', () => {
  if (!$('cut').hidden) cutDraw();
});

/* #Мини-плеер поверх других окон (Document Picture-in-Picture: Chrome и Edge на компьютере) */
var pipW = null;
const pipOk = () => 'documentPictureInPicture' in window;
async function pipOpen() {
  if (!pipOk()) {
    toast(tr('The mini player works in Chrome and Edge on a computer'));
    return;
  }
  if (pipW) {
    pipW.focus();
    return;
  }
  try {
    pipW = await documentPictureInPicture.requestWindow({ width: 360, height: 132 });
  } catch (e) {
    toast(tr('The mini player works in Chrome and Edge on a computer'));
    return;
  }
  const d = pipW.document,
    cs = getComputedStyle(document.documentElement),
    v = k => cs.getPropertyValue(k).trim();
  const st = d.createElement('style');
  st.textContent = `:root{--acc:${v('--acc') || '#8b5cf6'};--bg:${v('--bg') || '#0d0718'};--ink:${v('--ink') || '#fff'};--mute:${v('--mute') || '#aaa'};--on:${v('--on') || '#fff'}}
 *{box-sizing:border-box}body{margin:0;height:100vh;background:radial-gradient(120% 140% at 0 0,color-mix(in srgb,var(--acc) 30%,transparent),transparent 60%),var(--bg);color:var(--ink);font:14px/1.3 system-ui,sans-serif;display:flex;align-items:center;gap:12px;padding:12px;overflow:hidden;user-select:none}
 #mc{flex:none;line-height:0;filter:drop-shadow(0 0 10px var(--acc))}#mc img,#mc svg{border-radius:12px}.mi{flex:1;min-width:0}.mi b,.mi small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mi small{color:var(--mute);font-size:12px}
 .mb{display:flex;gap:4px;margin-top:8px;align-items:center}button{border:0;border-radius:99px;background:transparent;color:var(--ink);width:34px;height:34px;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:18px}button:hover{background:rgba(255,255,255,.1)}
 #mpp{background:var(--acc);color:var(--on);width:40px;height:40px;box-shadow:0 0 14px -2px var(--acc)}#mbar{height:4px;border-radius:2px;background:rgba(255,255,255,.15);margin-top:8px;overflow:hidden}#mbar i{display:block;height:100%;width:0;background:var(--acc)}
  #mbg{position:fixed;inset:0;width:100%;height:100%;z-index:-1}.mi b,.mi small{text-shadow:0 1px 4px #000}`;
  d.head.appendChild(st);
  d.title = 'Voxelify';
  d.body.innerHTML = `<canvas id="mbg"></canvas><span id="mc"></span><div class="mi"><b id="mt"></b><small id="ma"></small><div id="mbar"><i></i></div><div class="mb"><button id="mpv" aria-label="${esc(tr('Previous'))}">${ico('prev')}</button><button id="mpp" aria-label="${esc(tr('Play'))}"></button><button id="mnx" aria-label="${esc(tr('Next'))}">${ico('next')}</button><button id="mfav" aria-label="${esc(tr('Favorites'))}">${ico('heart')}</button></div></div>`;
  d.getElementById('mpv').onclick = () => prev();
  d.getElementById('mnx').onclick = () => next();
  d.getElementById('mpp').onclick = () => $('pp').click();
  d.getElementById('mfav').onclick = () => {
    const t = queue[idx];
    if (!t || typeof t.id !== 'number') return;
    favs.has(t.id) ? favs.delete(t.id) : favs.add(t.id);
    saveFav();
    draw();
    pipUpd();
  };
  d.getElementById('mbar').onclick = e => {
    if (!isFinite(a.duration)) return;
    const r = e.currentTarget.getBoundingClientRect();
    a.currentTime = ((e.clientX - r.left) / r.width) * a.duration;
  };
  pipW.addEventListener('pagehide', () => {
    pipW = null;
  });
  pipUpd();
  mbgPip();
}
function pipUpd() {
  if (!pipW) return;
  const d = pipW.document,
    t = queue[idx],
    g = i => d.getElementById(i);
  if (!g('mt')) return;
  g('mt').textContent = t ? t.name : tr('Nothing playing');
  g('ma').textContent = t ? t.artist || sub(t) : '';
  g('mc').innerHTML = t ? cover(t, 84) : cube('·', 84);
  g('mpp').innerHTML = ico(isPlaying() ? 'pause' : 'play');
  {
    const on = !!(t && favs.has(t.id)),
      b = g('mfav'),
      v = b.querySelector('svg');
    b.style.color = on ? 'var(--acc)' : '';
    if (v) v.style.fill = on ? 'currentColor' : '';
  }
  pipBar();
}
function pipBar() {
  if (!pipW) return;
  const i = pipW.document.querySelector('#mbar i');
  if (i) i.style.width = (isFinite(a.duration) && a.duration > 0 ? (a.currentTime / a.duration) * 100 : 0) + '%';
}
['play', 'pause', 'loadedmetadata'].forEach(ev => {
  a.addEventListener(ev, pipUpd);
  ra.addEventListener(ev, pipUpd);
});
a.addEventListener('timeupdate', pipBar);
$('fppip').hidden = !pipOk();
$('fppip').onclick = pipOpen;

/* гость в комнате нажал «Играть»: просьба уходит хозяину */
a.addEventListener('play', () => {
  if (togGuest() && T.allow && !T.hold && Date.now() - (T.applyAt || 0) > 900 && T.last && !T.last.playing) togCtl('play');
});

/* #Таймер фокуса (помидор): музыка во время работы, пауза на отдых */
var foc = { work: 25, brk: 5, ph: 'work', end: 0, left: 25 * 60, run: false, mine: false };
try {
  const v = JSON.parse(localStorage.getItem('voxelify-focus') || 'null');
  if (v) {
    foc.work = +v.work || 25;
    foc.brk = +v.brk || 5;
    foc.left = foc.work * 60;
  }
} catch (e) {}
function focDay() {
  let d = { date: '', n: 0, min: 0, total: 0 };
  try {
    d = { ...d, ...JSON.parse(localStorage.getItem('voxelify-focusd') || '{}') };
  } catch (e) {}
  const today = new Date().toDateString();
  if (d.date !== today) {
    d.date = today;
    d.n = 0;
    d.min = 0;
  }
  return d;
}
function focSave() {
  try {
    localStorage.setItem('voxelify-focus', JSON.stringify({ work: foc.work, brk: foc.brk }));
  } catch (e) {}
}
/* звук конца этапа */
function focChime(n) {
  try {
    graph();
    const c = ctx || new AudioContext(),
      t0 = c.currentTime + 0.05;
    [0, 0.35, 0.7].slice(0, n || 2).forEach((d, i) => {
      const o = c.createOscillator(),
        g = c.createGain();
      o.frequency.value = [660, 880, 990][i];
      g.gain.setValueAtTime(0.0001, t0 + d);
      g.gain.exponentialRampToValueAtTime(0.25, t0 + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.6);
      o.connect(g);
      g.connect(c.destination);
      o.start(t0 + d);
      o.stop(t0 + d + 0.7);
    });
  } catch (e) {}
}
function focLeft() {
  return foc.run ? Math.max(0, (foc.end - Date.now()) / 1000) : foc.left;
}
function focUI() {
  const L = focLeft(),
    tot = (foc.ph === 'work' ? foc.work : foc.brk) * 60,
    m = Math.floor(L / 60),
    s = Math.floor(L % 60),
    txt = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  if ($('focsheet') && !$('foc').hidden) {
    $('foct').textContent = txt;
    $('focp').textContent = tr(foc.ph === 'work' ? 'Focus' : 'Break');
    $('focr').style.setProperty('--p', (1 - L / tot) * 100 + '%');
    $('foc').classList.toggle('brk', foc.ph === 'brk');
    $('focgo').innerHTML = ico(foc.run ? 'pause' : 'play') + ' ' + esc(tr(foc.run ? 'Pause' : 'Start'));
    const d = focDay();
    $('focd').textContent = trf('Today: {n} sessions, {m} min of focus', { n: d.n, m: d.min });
    [...$('focw').children].forEach(b => b.classList.toggle('on', +b.dataset.v === foc.work));
    [...$('focb').children].forEach(b => b.classList.toggle('on', +b.dataset.v === foc.brk));
  }
  const fb = $('focbar');
  fb.hidden = !foc.run && foc.left === foc.work * 60 && foc.ph === 'work';
  if (!fb.hidden)
    fb.innerHTML = `${ico('timer')} <b>${txt}</b> <span>${esc(tr(foc.ph === 'work' ? 'Focus' : 'Break'))}${foc.run ? '' : ' · ' + esc(tr('Paused'))}</span>`;
}
function focOpen() {
  showAnim($('foc'));
  focUI();
}
/* начать сосредоточенную работу */
function focStart() {
  if (foc.run) return;
  foc.run = true;
  foc.end = Date.now() + foc.left * 1000;
  if (foc.ph === 'work' && !isPlaying() && queue.length) $('pp').click();
  focUI();
}
function focPause() {
  if (!foc.run) return;
  foc.left = focLeft();
  foc.run = false;
  focUI();
}
function focReset() {
  foc.run = false;
  foc.ph = 'work';
  foc.left = foc.work * 60;
  focUI();
}
/* отсчёт таймера фокуса */
function focTick() {
  if (!foc.run) {
    return;
  }
  if (Date.now() < foc.end) {
    focUI();
    return;
  }
  if (foc.ph === 'work') {
    const d = focDay();
    d.n++;
    d.min += foc.work;
    try {
      localStorage.setItem('voxelify-focusd', JSON.stringify(d));
    } catch (e) {}
    badgeFlag('focus', (bdg.f.focus || 0) + 1);
    foc.mine = isPlaying();
    if (foc.mine) {
      a.pause();
      ra.pause();
    }
    focChime(2);
    foc.ph = 'brk';
    foc.end = Date.now() + foc.brk * 60000;
    toast(trf('Break: {m} min. Stretch, drink some water.', { m: foc.brk }));
  } else {
    focChime(3);
    foc.ph = 'work';
    foc.end = Date.now() + foc.work * 60000;
    if (foc.mine) $('pp').click();
    foc.mine = false;
    toast(tr('Back to focus'));
  }
  focUI();
}
setInterval(focTick, 500);
$('focgo').onclick = () => (foc.run ? focPause() : focStart());
$('focrs').onclick = focReset;
$('focsk').onclick = () => {
  if (!foc.run) focStart();
  foc.end = Date.now();
  focTick();
};
$('focw').onclick = e => {
  const b = e.target.closest('[data-v]');
  if (!b) return;
  foc.work = +b.dataset.v;
  focSave();
  if (!foc.run && foc.ph === 'work') foc.left = foc.work * 60;
  focUI();
};
$('focb').onclick = e => {
  const b = e.target.closest('[data-v]');
  if (!b) return;
  foc.brk = +b.dataset.v;
  focSave();
  if (!foc.run && foc.ph === 'brk') foc.left = foc.brk * 60;
  focUI();
};
$('focx').onclick = () => hideAnim($('foc'));
$('foc').onclick = e => {
  if (e.target === $('foc')) hideAnim($('foc'));
};
$('focbar').onclick = focOpen;

/* #Заявки в комнате: гости предлагают треки, ведущий может дать им управление */
var sugN = 0;
function togSuggest(t) {
  if (!togGuest() || !T.joined) {
    toast(tr('Join a room first'));
    return;
  }
  const p = T.peers.get(T.host);
  if (!p) return;
  const id = ++sugN,
    src = t.stream && !/^blob:/.test(t.stream) ? t.stream : null;
  T.sugs = T.sugs || new Map();
  if (!src) T.sugs.set(id, t);
  dcSend(p, {
    t: 'sug',
    id,
    tr: {
      name: String(t.name || ''),
      artist: String(t.artist || ''),
      cover: t.cover && t.cover.length < 60000 ? t.cover : null,
      src,
      dur: t.dur || 0
    }
  });
  toast(trf('Suggested “{name}” to the room', { name: t.name }));
}
function togSugDraw() {
  const b = $('tgsug');
  if (!b || !T) return;
  const l = T.role === 'host' ? T.sug || [] : [];
  $('tgsugh').hidden = b.hidden = !l.length;
  b.innerHTML = l
    .map(
      (s, i) =>
        `<div class="tgs"><span class="tgcv">${cover({ name: s.tr.name, cover: s.tr.cover }, 36)}</span><div class="tgmi"><b>${esc(s.tr.name)}</b><small>${esc(trf('from {name}', { name: s.from }))}${s.got != null ? ' · ' + esc(tr('Receiving the track…')) + ' ' + Math.round(s.got * 100) + '%' : ''}</small></div><button class="tg" data-sgok="${i}" aria-label="${esc(tr('Add to queue'))}">${ico('plus')}</button><button class="g" data-sgno="${i}" aria-label="${esc(tr('Remove'))}">${ico('x')}</button></div>`
    )
    .join('');
}
function sugTrack(s, stream, blob) {
  return {
    id: 'sg:' + s.pid + ':' + s.id,
    sg: 1,
    name: s.tr.name,
    artist: s.tr.artist,
    album: '',
    cover: s.tr.cover,
    stream,
    blob: blob || null,
    dur: s.tr.dur || 0,
    size: blob ? blob.size : 0
  };
}
function sugQueue(t) {
  if (!queue.length || idx < 0) {
    queue = [t];
    play(0);
  } else {
    queue.splice(idx + 1, 0, t);
    nextIdx = -1;
    if (!isPlaying()) play(idx + 1);
    else {
      qChanged();
    }
  }
  toast(trf('Added to the queue: {name}', { name: t.name }));
}
function sugAccept(i) {
  const s = T && T.sug && T.sug[i];
  if (!s) return;
  if (s.tr.src) {
    T.sug.splice(i, 1);
    sugQueue(sugTrack(s, s.tr.src));
    togSugDraw();
    return;
  }
  const p = T.peers.get(s.pid);
  if (!p) {
    T.sug.splice(i, 1);
    togSugDraw();
    return;
  }
  s.got = 0;
  s.want = 1;
  dcSend(p, { t: 'sgget', id: s.id });
  togSugDraw();
}
$('togb').addEventListener('click', e => {
  const ok = e.target.closest('[data-sgok]'),
    no = e.target.closest('[data-sgno]');
  if (ok) sugAccept(+ok.dataset.sgok);
  else if (no && T && T.sug) {
    T.sug.splice(+no.dataset.sgno, 1);
    togSugDraw();
  }
  const al = e.target.closest('#tgallow');
  if (al && T && T.role === 'host') {
    T.allow = !T.allow;
    togAll({ t: 'allow', v: T.allow });
    al.classList.toggle('on', T.allow);
    al.setAttribute('aria-pressed', T.allow);
    toast(tr(T.allow ? 'Guests can now pause and switch tracks' : 'Only you control the music'));
  }
});
/* части языка комнаты, добавленные для заявок и общего управления */
/* ниже дополнена 4 раза, все места: node tools/where.js togData2 */
function togData2(p, m) {
  if (!T) return false;
  if (T.role === 'host') {
    if (m.t === 'sug' && p.ready && m.tr && typeof m.tr === 'object') {
      T.sug = T.sug || [];
      if (T.sug.length >= 20) T.sug.shift();
      const tr0 = {
        name: String(m.tr.name || '').slice(0, 200),
        artist: String(m.tr.artist || '').slice(0, 200),
        cover: typeof m.tr.cover === 'string' && /^data:image\//.test(m.tr.cover) ? m.tr.cover : null,
        src: typeof m.tr.src === 'string' && /^https:\/\//.test(m.tr.src) ? m.tr.src : null,
        dur: +m.tr.dur || 0
      };
      T.sug.push({ id: +m.id, pid: p.id, from: p.prof.name, tr: tr0 });
      togSugDraw();
      toast(trf('{name} suggests “{track}”', { name: p.prof.name, track: tr0.name }));
      return true;
    }
    if (m.t === 'ctl' && p.ready && T.allow) {
      if (m.a === 'next') next();
      else if (m.a === 'prev') prev();
      else if (m.a === 'pause') {
        a.pause();
        ra.pause();
      } else if (m.a === 'play') {
        (radioFb ? ra : a).play().catch(() => {});
      }
      return true;
    }
    if (m.t === 'fs' && p.ready) {
      p.rx = { key: String(m.key), size: +m.size || 0, mime: String(m.mime || ''), parts: [], got: 0 };
      return true;
    }
    if (m.t === 'fe' && p.rx && p.rx.key === m.key) {
      const b = new Blob(p.rx.parts, { type: p.rx.mime || 'audio/mpeg' });
      p.rx = null;
      const id = +String(m.key).split(':')[1],
        i = (T.sug || []).findIndex(s => s.pid === p.id && s.id === id);
      if (i >= 0) {
        const s = T.sug[i];
        T.sug.splice(i, 1);
        sugQueue(sugTrack(s, URL.createObjectURL(b), b));
      }
      togSugDraw();
      return true;
    }
  } else {
    if (m.t === 'allow') {
      T.allow = !!m.v;
      togBarUpd();
      toast(tr(T.allow ? 'The host lets you control the music' : 'Only the host controls the music now'));
      return true;
    }
    if (m.t === 'sgget') {
      const t = T.sugs && T.sugs.get(+m.id);
      if (!t) return true;
      (async () => {
        let b = null;
        try {
          b = await getBlob(t.id);
        } catch (e) {}
        if (!b || b.size > 150 * 1048576) {
          toast(tr('This file is too large to send to the room'));
          return;
        }
        togSendFile(p, 'sg:' + m.id, b, () => !!T && T.peers.has(p.id));
      })();
      return true;
    }
  }
  return false;
}
function togBin(p, d) {
  if (T && T.role === 'host' && p.rx) {
    p.rx.parts.push(d);
    p.rx.got += d.byteLength;
    const id = +String(p.rx.key).split(':')[1],
      s = (T.sug || []).find(x => x.pid === p.id && x.id === id);
    if (s && p.rx.size) {
      s.got = p.rx.got / p.rx.size;
      clearTimeout(T.sgT);
      T.sgT = setTimeout(togSugDraw, 120);
    }
    return true;
  }
  return false;
}
function togCtl(a0) {
  if (!togGuest() || !T.allow) return false;
  const p = T.peers.get(T.host);
  if (p) dcSend(p, { t: 'ctl', a: a0 });
  return true;
}

/* #Значки */
const BADGES = [
  ['first', 'note', 'First track', 'Listen to your first track'],
  ['melo', 'bars', 'Music lover', '100 plays'],
  ['h10', 'timer', '10 hours', '10 hours of music'],
  ['h100', 'award', '100 hours', '100 hours of music'],
  ['owl', 'moon', 'Night owl', '2 hours of music between midnight and 5 am'],
  ['bird', 'alarm', 'Early bird', '2 hours of music between 5 and 9 am'],
  ['coll', 'disc', 'Collector', '100 tracks in the library'],
  ['alb', 'list', 'Album maker', '5 albums'],
  ['heart', 'heart', 'Big heart', '50 favorites'],
  ['dj', 'users', 'DJ', 'Host a listening room'],
  ['friend', 'share', 'Good company', 'Join a friend’s room'],
  ['style', 'palette', 'Stylist', 'Try 10 themes'],
  ['focus', 'timer', 'Deep focus', '10 focus sessions'],
  ['radio', 'fm', 'Radio fan', '5 favorite stations'],
  ['lyric', 'note', 'Lyricist', '10 tracks with lyrics'],
  ['maker', 'scissors', 'Ringtone maker', 'Cut your first ringtone']
];
var bdg = { e: {}, f: {} };
try {
  const v = JSON.parse(localStorage.getItem('voxelify-bdg') || 'null');
  if (v) bdg = { e: v.e || {}, f: v.f || {} };
} catch (e) {}
const bdgSave = () => {
  try {
    localStorage.setItem('voxelify-bdg', JSON.stringify(bdg));
  } catch (e) {}
};
function badgeFlag(k, n) {
  bdg.f[k] = n == null ? 1 : n;
  bdgSave();
  setTimeout(badgeCheck, 300);
}
/* какие значки уже заработаны */
function badgeHave() {
  const hr = (ls.sec || 0) / 3600,
    h = ls.h || [],
    /* сколько часов музыки пришлось на время суток с x до y */
    sum = (x, y) => {
      let s = 0;
      for (let i = x; i < y; i++) s += h[i] || 0;
      return s / 3600;
    },
    plays = Object.values(lh).reduce((x, v) => x + (v.n || 0), 0);
  return {
    first: plays >= 1,
    melo: plays >= 100,
    p1000: plays >= 1000,
    h10: hr >= 10,
    h100: hr >= 100,
    h500: hr >= 500,
    owl: sum(0, 5) >= 2,
    bird: sum(5, 9) >= 2,
    coll: tracks.length >= 100,
    t500: tracks.length >= 500,
    alb: pls.length >= 5,
    alb20: pls.length >= 20,
    heart: favs.size >= 50,
    dj: !!bdg.f.dj,
    friend: !!bdg.f.friend,
    style: Object.keys(bdg.f.themes || {}).length >= 10,
    focus: (bdg.f.focus || 0) >= 10,
    radio: rFav.length >= 5,
    lyric: tracks.filter(t => t.lyrics).length >= 10,
    maker: !!bdg.f.cut
  };
}
var bdgInit = false;
function badgeCheck() {
  if (cfg.track !== 'all' && bdgInit) return;
  const h = badgeHave(),
    fresh = [];
  for (const [k, , n] of BADGES)
    if (h[k] && !bdg.e[k]) {
      bdg.e[k] = Date.now();
      fresh.push(n);
    }
  if (fresh.length) {
    bdgSave();
    if (bdgInit) toast(trf('New badge: {name}', { name: fresh.map(tr).join(', ') }));
    if (!$('prof').hidden) profDraw();
    togProfPush();
  }
  bdgInit = true;
}

setInterval(badgeCheck, 30000);

/* #Темп (BPM): измеряется на устройстве в фоне, потом плейлисты «Бег», «Тренировка» и «Спокойное» */
async function bpmOf(blob) {
  const ab = await blob.arrayBuffer(),
    C = window.OfflineAudioContext || window.webkitOfflineAudioContext,
    oc = new C(1, 1, 22050);
  const buf = await new Promise((ok, no) => {
    const p = oc.decodeAudioData(ab, ok, no);
    if (p && p.then) p.then(ok, no);
  });
  const d = buf.getChannelData(0),
    sr = buf.sampleRate,
    len = Math.min(d.length, Math.floor(sr * 50)),
    s0 = Math.max(0, Math.floor((d.length - len) / 2));
  const hop = 256,
    N = Math.floor(len / hop),
    env = new Float32Array(N);
  let lp = 0,
    prev = 0;
  for (let i = 0; i < N; i++) {
    let e = 0;
    for (let j = 0; j < hop; j++) {
      const v = d[s0 + i * hop + j];
      lp += 0.12 * (v - lp);
      e += lp * lp;
    }
    e = Math.sqrt(e / hop);
    env[i] = Math.max(0, e - prev);
    prev = e;
  }
  let mean = 0;
  for (const v of env) mean += v;
  mean /= N || 1;
  for (let i = 0; i < N; i++) env[i] = Math.max(0, env[i] - mean);
  const fps = sr / hop;
  let best = 0,
    bl = 0;
  const sc = [];
  for (let bpm = 60; bpm <= 200; bpm += 0.5) {
    const lag = (fps * 60) / bpm,
      L = Math.floor(lag),
      fr = lag - L;
    let s = 0;
    for (let i = 0; i + L + 1 < N; i++) s += env[i] * (env[i + L] * (1 - fr) + env[i + L + 1] * fr);
    s /= N - L || 1;
    sc.push([bpm, s]);
    if (s > best) {
      best = s;
      bl = bpm;
    }
  }
  if (!best) return 0;
  let b = bl;
  const at = x => {
    let m = 0;
    for (const [k, v] of sc) if (Math.abs(k - x) <= 1.5 && v > m) m = v;
    return m;
  };
  if (b >= 150 && at(b / 2) > best * 0.6) b = b / 2;
  if (b < 85 && at(b * 2) > best * 0.6) b = b * 2;
  while (b < 70) b *= 2;
  while (b > 190) b /= 2;
  return Math.round(b);
}
var bpmBusy = false;
async function bpmTick() {
  if (bpmBusy || SAVER || document.hidden || !tracks.length) return;
  if (!a.paused && matchMedia('(pointer:coarse)').matches) return;
  const t = tracks.find(x => x.bpm === undefined && !x.stream && (x.size || 0) < 60 * 1048576);
  if (!t) return;
  bpmBusy = true;
  try {
    const b = await getBlob(t.id);
    t.bpm = b ? await bpmOf(b) : 0;
  } catch (e) {
    t.bpm = 0;
  }
  try {
    await saveMeta(t);
  } catch (e) {}
  bpmBusy = false;
}
setInterval(bpmTick, 4000);
SMART.run = ['Running (150+ BPM)', 'run'];
SMART.gym = ['Workout (118–148 BPM)', 'bars'];
SMART.calm = ['Calm (under 95 BPM)', 'drop'];
const smartList0 = smartList;
smartList = function (k) {
  if (k === 'run') return tracks.filter(t => t.bpm >= 150);
  if (k === 'gym') return tracks.filter(t => t.bpm >= 118 && t.bpm <= 148);
  if (k === 'calm') return tracks.filter(t => t.bpm > 0 && t.bpm < 95);
  return smartList0(k);
};

window.__fxReady = 1;
fxApply();
badgeCheck();
focUI();
