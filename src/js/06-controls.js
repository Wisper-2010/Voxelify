/* ─── Кнопки плеера, альбомы, перемотка, горячие клавиши ─── */
/* время прослушивания (всего и по часам дня), хранится на этом устройстве */
let ls = { sec: 0, h: Array(24).fill(0), t: {}, since: Date.now() };
try {
  const v = JSON.parse(localStorage.getItem('voxelify-stats') || 'null');
  if (v && typeof v.sec === 'number') ls = { ...ls, ...v };
} catch (e) {}
let lsLast = null,
  lsSave = 0;
/* записать время прослушивания в память устройства */
const saveStats = () => {
  if (window.__wiping) return;
  try {
    localStorage.setItem('voxelify-stats', JSON.stringify(ls));
  } catch (e) {}
};
/* раз в секунду добавляет прослушанное время */
function statTick() {
  if (cfg.track !== 'all') {
    lsLast = null;
    return;
  }
  const t = queue[idx];
  if (!t || a.paused) {
    lsLast = null;
    return;
  }
  const c = a.currentTime;
  if (lsLast && lsLast[0] === tok) {
    const d = c - lsLast[1];
    if (d > 0 && d < 2) {
      ls.sec += d;
      ls.h[new Date().getHours()] += d;
      if (!t.tg && !t.sg && !t.ct) ls.t[t.id] = (ls.t[t.id] || 0) + d;
    }
  }
  lsLast = [tok, c];
  if (Date.now() - lsSave > 15000) {
    lsSave = Date.now();
    saveStats();
  }
}
addEventListener('pagehide', saveStats);
/* трек доиграл: решить, что дальше */
function finish() {
  if (done === tok) return;
  done = tok;
  next(true);
}
/* следующий трек (очередь, перемешивание, повтор). auto — трек доиграл сам: в конце списка музыка остановится.
   Кнопка > на последнем треке включает первый */
function next(auto) {
  if (window.__togReady && togLock()) {
    if (!auto && !togCtl('next')) toast(trf('{name} chooses the music', { name: togHostName() }));
    return;
  }
  if (!queue.length) return;
  if (auto && repeat === 2) {
    done = 0;
    a.currentTime = 0;
    a.play();
    return;
  }
  if (uq.length) {
    let t = null;
    while (uq.length && !t) {
      const id = uq.shift();
      t = tracks.find(x => x.id === id);
    }
    if (t) {
      queue.splice(idx + 1, 0, t);
      play(idx + 1);
      qDraw();
      return;
    }
  }
  const n = upcoming();
  if (n < 0 && auto) {
    a.pause();
    return;
  }
  play(Math.max(0, n));
}
/* предыдущий трек или начало текущего; на первом треке — последний */
function prev() {
  if (window.__togReady && togLock()) {
    if (!togCtl('prev')) toast(trf('{name} chooses the music', { name: togHostName() }));
    return;
  }
  if (a.currentTime > 3) {
    a.currentTime = 0;
    return;
  }
  play(idx > 0 ? idx - 1 : queue.length - 1);
}
$('list').onclick = async e => {
  if (e.target.closest('#plimp')) {
    $('m3uf').click();
    return;
  }
  if (e.target.closest('[data-rvback]')) {
    rv = false;
    draw();
    return;
  }
  if (e.target.closest('[data-radio]')) {
    rv = true;
    rvQ = '';
    draw();
    $('list').scrollTop = 0;
    return;
  }
  if (e.target.closest('[data-rvretry]')) {
    rvLoad();
    return;
  }
  {
    const rt = e.target.closest('[data-rt]');
    if (rt) {
      rvTag = rt.dataset.rt;
      rvQ = '';
      $('rvq').value = '';
      rvLoad();
      return;
    }
    const sf = e.target.closest('[data-stf]');
    if (sf) {
      const t = rvL[+sf.dataset.stf];
      if (t) {
        rToggle(t);
        sf.classList.toggle('on', rIsFav(t.rbid));
        if (rvTag === 'fav' && !rvQ) rvLoad();
      }
      return;
    }
    const st = e.target.closest('[data-st]');
    if (st) {
      const i = +st.dataset.st,
        t = rvL[i];
      if (!t) return;
      const c = queue[idx];
      if (c && c.id === t.id && (radioFb || a.getAttribute('src'))) {
        $('pp').click();
        setTimeout(rvMark, 60);
        return;
      }
      queue = rvL.slice();
      uq = [];
      if (shuffle) {
        shuffle = false;
        $('sh').classList.remove('on');
      }
      play(i);
      return;
    }
  }
  const rc = e.target.closest('[data-rk]');
  if (rc) {
    const l = discL[rc.dataset.rk] || [],
      i = +rc.dataset.ri,
      t = l[i];
    if (!t) return;
    if (e.target.closest('[data-rs]')) {
      saveRemote(t, false);
      return;
    }
    queue = l.slice();
    uq = [];
    play(i);
    return;
  }
  if (e.target.closest('[data-wave]')) {
    wave();
    return;
  }
  if (e.target.closest('[data-genres]')) {
    genOpen(false);
    return;
  }
  if (e.target.closest('[data-retry]')) {
    draw();
    return;
  }
  if (e.target.closest('[data-wr]')) {
    wrOpen();
    return;
  }
  const sm = e.target.closest('[data-smart]');
  if (sm) {
    pg = { k: 'smart', v: sm.dataset.smart };
    $('q').value = '';
    draw();
    $('list').scrollTop = 0;
    return;
  }
  const ar = e.target.closest('[data-art]');
  if (ar) {
    openPage('artist', ar.dataset.art);
    return;
  }
  const al = e.target.closest('[data-alb]');
  if (al) {
    openPage('album', al.dataset.alb);
    return;
  }
  if (e.target.closest('[data-pgback]')) {
    pg = null;
    draw();
    return;
  }
  if (e.target.closest('[data-pgplay]')) {
    queue = shown();
    if (shuffle) {
      shuffle = false;
      $('sh').classList.remove('on');
    }
    play(0);
    return;
  }
  if (e.target.closest('[data-pgshuf]')) {
    queue = shown();
    shuffle = true;
    $('sh').classList.add('on');
    play(Math.floor(Math.random() * queue.length));
    return;
  }
  const cp = e.target.closest('[data-cp]');
  if (cp) {
    const l = shelfQ[cp.dataset.ck] || [];
    const i = l.findIndex(t => t.id === +cp.dataset.cp);
    if (i >= 0) {
      queue = l.slice();
      play(i);
    }
    return;
  }
  const shb = e.target.closest('[data-shelf]');
  if (shb) {
    const v = shb.dataset.shelf;
    document.querySelector(`#tabs [data-t=${v === 'fav' ? 'fav' : 'pl'}]`).click();
    if (v !== 'fav') {
      plOpen = +v;
      draw();
    }
    $('list').scrollTop = 0;
    return;
  }
  const r = e.target.closest('.row');
  if (!r || r.classList.contains('plr')) return;
  const id = +r.dataset.id;
  const mb_ = e.target.closest('[data-more]');
  if (mb_) {
    const t = tracks.find(z => z.id === id);
    if (t) {
      const q = mb_.getBoundingClientRect();
      showMenu(q.right - 8, q.bottom + 4, rowMenu(t), r);
    }
    return;
  }
  const lk = e.target.closest('[data-q]');
  if (lk) {
    $('q').value = lk.dataset.q;
    draw();
    return;
  }
  if (e.target.closest('[data-edit]')) {
    openEditor(id);
    return;
  }
  if (e.target.closest('[data-fav]')) {
    toggleFav(id);
    return;
  }
  if (e.target.closest('[data-del]')) {
    askDelete(id);
    return;
  }
  addRecent($('q').value);
  queue = shown();
  play(queue.findIndex(t => t.id === id));
};
/* плейлисты: окна и нажатия */
function plPlay(pid, shuf) {
  const p = plById(pid);
  if (!p) return;
  const l = p.ids.map(i => tracks.find(t => t.id === i)).filter(Boolean);
  if (!l.length) {
    toast(tr('This album is empty. Open a track’s menu and choose “Add to album”.'));
    return;
  }
  queue = l;
  if (shuf && !shuffle) {
    shuffle = true;
    $('sh').classList.add('on');
  }
  play(shuf ? Math.floor(Math.random() * l.length) : 0);
}
let pldMode = null,
  pldAfter = null;
let pldCov;
/* открыть окно плейлиста */
function pldShow() {
  const p = pldMode && plById(pldMode),
    c = pldCov === undefined ? p && p.cover : pldCov;
  $('pldcv').innerHTML = c
    ? `<img src="${c}" width="72" height="72" alt="">`
    : p
      ? plCover({ ...p, cover: null }, 72)
      : cube($('pldn').value || 'album', 72);
  $('pldclr').hidden = !c;
}
$('pldpick').onclick = () => $('pldf').click();
$('pldclr').onclick = () => {
  pldCov = null;
  pldShow();
};
$('pldf').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    pldCov = await toCover(f);
    pldShow();
  } catch (x) {}
};
/* окно «Название плейлиста» */
function plNameDlg(id, after) {
  pldMode = id;
  pldAfter = after || null;
  pldCov = undefined;
  $('pldx').hidden = $('plda').hidden = false;
  $('pldt').textContent = tr(id ? 'Edit album' : 'New album');
  $('pldn').value = id ? plById(id).name : '';
  $('plda').value = id ? plById(id).artist || '' : '';
  pldShow();
  showAnim($('pld'));
  $('pldn').focus();
  $('pldn').select();
}
const pldClose = () => {
  renId = null;
  hideAnim($('pld'));
};
$('pldok').onclick = async () => {
  const n = $('pldn').value.trim();
  if (!n) {
    $('pldn').focus();
    return;
  }
  if (renId !== null) {
    const t = tracks.find(x => x.id === renId);
    renId = null;
    pldClose();
    if (t) {
      t.name = n.slice(0, 200);
      hc.delete(t);
      await saveMeta(t);
      if (queue[idx] && queue[idx].id === t.id) {
        $('nt').textContent = t.name;
        document.title = t.name + ' · ' + appName();
      }
      draw();
      toast(tr('Renamed'));
    }
    return;
  }
  const ar = $('plda').value.trim().slice(0, 80),
    setA = p => {
      if (ar) p.artist = ar;
      else delete p.artist;
      if (pldCov !== undefined) {
        if (pldCov) p.cover = pldCov;
        else delete p.cover;
      }
    };
  if (pldMode) {
    const p = plById(pldMode);
    if (p) {
      p.name = n.slice(0, 60);
      setA(p);
      savePl();
    }
  } else {
    const p = plNew(n);
    if (p) {
      setA(p);
      savePl();
    }
    if (p && pldAfter) pldAfter(p);
  }
  pldClose();
  draw();
  plSelFill();
};
$('pldc').onclick = pldClose;
$('pld').onclick = e => {
  if (e.target === $('pld')) pldClose();
};
$('pldn').oninput = () => {
  if (!pldMode && !pldCov) pldShow();
};
$('plda').onkeydown = $('pldn').onkeydown = e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    $('pldok').click();
  } else if (e.key === 'Escape') {
    e.stopPropagation();
    pldClose();
  }
};
/* спросить перед удалением плейлиста */
function plDelAsk(pid) {
  ask('Delete album? The tracks stay in your library.', () => {
    const i0 = pls.findIndex(p => p.id === pid),
      p0 = pls[i0],
      o0 = plOpen === pid;
    pls = pls.filter(p => p.id !== pid);
    if (plOpen === pid) plOpen = null;
    if (onPlId === pid) onPlId = 0;
    savePl();
    draw();
    plSelFill();
    plUndo(i0, p0, o0);
  });
}
let plpTid = null;
/* список плейлистов в окне «Добавить в плейлист» */
function plpDraw() {
  $('plpl').innerHTML = pls
    .map(
      p =>
        `<button data-p="${p.id}" class="${p.ids.includes(plpTid) ? 'on' : ''}"><span class="ck" aria-hidden="true">${ico('check')}</span><span>${esc(p.name)}</span><small>${p.ids.length}</small></button>`
    )
    .join('');
}
/* открыть окно «Добавить в плейлист» */
function openPicker(tid) {
  plpTid = tid;
  plpDraw();
  $('plpn').value = '';
  showAnim($('plp'));
}
$('plpl').onclick = e => {
  const b = e.target.closest('button[data-p]');
  if (!b) return;
  const pid = +b.dataset.p,
    p = plById(pid);
  if (!p) return;
  if (p.ids.includes(plpTid)) {
    plRemove(pid, plpTid);
    toast(trf('Removed from {name}', { name: p.name }));
  } else {
    plAdd(pid, plpTid);
    toast(trf('Added to {name}', { name: p.name }));
  }
  b.classList.toggle('on', p.ids.includes(plpTid));
  b.querySelector('small').textContent = p.ids.length;
  draw();
};
$('plpa').onclick = () => {
  const p = plNew($('plpn').value);
  if (!p) {
    $('plpn').focus();
    return;
  }
  plAdd(p.id, plpTid);
  toast(trf('Added to {name}', { name: p.name }));
  $('plpn').value = '';
  plpDraw();
  draw();
  plSelFill();
};
$('plpn').onkeydown = e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    $('plpa').click();
  } else if (e.key === 'Escape') {
    e.stopPropagation();
    hideAnim($('plp'));
  }
};
$('plpx').onclick = () => hideAnim($('plp'));
$('plp').onclick = e => {
  if (e.target === $('plp')) hideAnim($('plp'));
};
$('list').addEventListener('click', e => {
  const d = e.target.closest(
    'button[data-plplay],button[data-plshuf],button[data-plren],button[data-pldel],button[data-plback],button[data-plshare],button[data-plcred]'
  );
  if (d) {
    e.stopPropagation();
    const g = k => +d.dataset[k];
    if (d.dataset.plback !== undefined) {
      plOpen = null;
      draw();
      $('list').scrollTop = 0;
    } else if (d.dataset.plplay) plPlay(g('plplay'), false);
    else if (d.dataset.plshuf) plPlay(g('plshuf'), true);
    else if (d.dataset.plshare) shareAlbum(g('plshare'));
    else if (d.dataset.plcred) creditsCopy(plTracks(g('plcred')));
    else if (d.dataset.plren) plNameDlg(g('plren'));
    else if (d.dataset.pldel) plDelAsk(g('pldel'));
    return;
  }
  if (e.target.closest('.plnew')) {
    plNameDlg(null);
    return;
  }
  const r = e.target.closest('.plrow');
  if (r) {
    plOpen = +r.dataset.pl;
    draw();
    $('list').scrollTop = 0;
  }
});
$('list').onkeydown = e => {
  if (e.key === 'Enter' && (e.target.classList.contains('row') || e.target.classList.contains('albc'))) e.target.click();
};
/* Альбомы живут за своей кнопкой в шапке, а не среди вкладок */
function openAlbums() {
  tab = 'pl';
  pg = null;
  rv = false;
  plOpen = null;
  document.querySelectorAll('#tabs button[data-t]').forEach(x => x.classList.remove('on'));
  $('albb').classList.add('on');
  draw();
  $('list').scrollTop = 0;
}
$('albb').onclick = openAlbums;
$('q').oninput = () => {
  pg = null;
  draw();
};
$('add').onclick = () => $('file').click();
$('file').onchange = async e => {
  const fs = [...e.target.files];
  e.target.value = '';
  await addFiles(fs);
};
/* сразу целая папка (вместе с вложенными) */
if (!('webkitdirectory' in $('fold'))) $('addf').hidden = true;
$('addf').onclick = () => $('fold').click();
$('fold').onchange = async e => {
  const fs = [...e.target.files].sort((x, y) =>
    (x.webkitRelativePath || x.name).localeCompare(y.webkitRelativePath || y.name, undefined, { numeric: true })
  );
  e.target.value = '';
  await addFiles(fs);
};
async function dropFiles(dt) {
  const items = [...(dt.items || [])].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
  if (!items.length || !items.some(x => x.isDirectory)) return [...dt.files];
  const out = [],
    walk = async en => {
      if (en.isFile) {
        await new Promise(r =>
          en.file(f => {
            out.push(f);
            r();
          }, r)
        );
      } else if (en.isDirectory) {
        const rd = en.createReader();
        let ch;
        do {
          ch = await new Promise(r => rd.readEntries(r, () => r([])));
          for (const c of ch) await walk(c);
        } while (ch.length);
      }
    };
  for (const en of items) await walk(en);
  return out.sort((x, y) => x.name.localeCompare(y.name, undefined, { numeric: true }));
}
$('pp').onclick = () => {
  if (radioFb) {
    ra.paused ? ra.play() : ra.pause();
    return;
  }
  if (!a.src) {
    queue = shown();
    play(0);
  } else a.paused ? a.play() : a.pause();
};
$('nx').onclick = () => next(false);
$('pv').onclick = prev;
$('sh').onclick = e => {
  shuffle = !shuffle;
  e.currentTarget.classList.toggle('on', shuffle);
};
$('rp').onclick = e => {
  repeat = (repeat + 1) % 3;
  e.currentTarget.classList.toggle('on', repeat > 0);
  e.currentTarget.innerHTML = ico(repeat === 2 ? 'repeat1' : 'repeat');
};
$('rp').classList.add('on');
const setPP = on => {
  $('pp').innerHTML = ico(on ? 'pause' : 'play');
  if (window.__carReady) carUpd();
  document.documentElement.classList.toggle('playing', !!on);
};
a.onplay = () => {
  setPP(true);
  remoteFail = 0;
};
a.onpause = () => {
  if (!seekHold) setPP(false);
};
a.onended = finish;
a.ontimeupdate = () => {
  histTick();
  xfTick();
  statTick();
  if (isFinite(a.duration) && a.duration > 0 && !a.paused && a.currentTime >= a.duration - 0.05) finish();
  lyTick();
  $('seek').value = a.currentTime;
  $('cur').textContent = isFinite(a.duration) ? fmt(a.currentTime) : '';
  const pc = (isFinite(a.duration) && a.duration > 0 ? (a.currentTime / a.duration) * 100 : 0) + '%';
  $('ft').style.setProperty('--p', pc);
  $('car').style.setProperty('--p', pc);
  if ('mediaSession' in navigator && navigator.mediaSession.setPositionState && isFinite(a.duration))
    try {
      navigator.mediaSession.setPositionState({
        duration: a.duration,
        position: Math.min(a.currentTime, a.duration),
        playbackRate: a.playbackRate || 1
      });
    } catch (e) {}
};
a.onloadedmetadata = () => {
  const live = !isFinite(a.duration);
  $('seek').disabled = live;
  if (!live) $('seek').max = a.duration;
  $('dur').textContent = live ? tr('LIVE') : fmt(a.duration);
  const t = queue[idx];
  if (t && !t.dur && isFinite(a.duration) && a.duration > 0) {
    t.dur = Math.round(a.duration);
    hc.delete(t);
    if (typeof t.id === 'number') saveMeta(t);
    draw();
  }
}; // запомнить длину, чтобы показать её в списке
$('seek').oninput = e => (a.currentTime = e.target.value);
/* пока тянут полосу перемотки, звук стоит; отпустили — продолжается (если играл) */
let seekHold = false;
{
  const sk = $('seek'),
    hold = () => {
      if (seekHold || a.paused || !a.src) return;
      seekHold = true;
      a.pause();
    },
    release = () => {
      if (!seekHold) return;
      seekHold = false;
      a.play().catch(() => setPP(false));
    };
  sk.addEventListener('pointerdown', hold);
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  addEventListener('blur', release);
}
/* кнопки перемотки: ±5 с и ±10 с */
function skipBy(d) {
  if (!a.src) return;
  const m = isFinite(a.duration) ? a.duration : Infinity;
  a.currentTime = Math.max(0, Math.min(m, a.currentTime + d));
}
$('skr').onclick = e => {
  const b = e.target.closest('button[data-s]');
  if (!b) return;
  skipBy(+b.dataset.s);
  b.classList.remove('hit');
  void b.offsetWidth;
  b.classList.add('hit');
};
/* Обложка для экрана блокировки: куб, нарисованный на холсте и сохранённый в PNG */
function art(name, cc) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d'),
    h = cc ? hexHue(cc) : cfg.cube === 'accent' ? hexHue(AC) : cfg.cube === 'custom' ? hexHue(cfg.cubeC || '#ff6b9d') : hue(name),
    k = 256 / 48;
  x.fillStyle = '#0d0618';
  x.fillRect(0, 0, 256, 256);
  [
    [
      [
        [24, 4],
        [42, 14],
        [24, 24],
        [6, 14]
      ],
      `hsl(${h} 75% 70%)`
    ],
    [
      [
        [6, 14],
        [24, 24],
        [24, 44],
        [6, 34]
      ],
      `hsl(${h} 65% 48%)`
    ],
    [
      [
        [42, 14],
        [24, 24],
        [24, 44],
        [42, 34]
      ],
      `hsl(${h} 60% 34%)`
    ]
  ].forEach(([p, col]) => {
    x.fillStyle = col;
    x.beginPath();
    p.forEach(([u, v], i) => x[i ? 'lineTo' : 'moveTo'](u * k, v * k));
    x.fill();
  });
  return c.toDataURL('image/png');
}
if ('mediaSession' in navigator) {
  const m = navigator.mediaSession,
    H = (k, f) => {
      try {
        m.setActionHandler(k, f);
      } catch (e) {}
    };
  H('play', () => (radioFb ? ra.play() : a.play()));
  H('pause', () => (radioFb ? ra.pause() : a.pause()));
  H('nexttrack', () => next(false));
  H('previoustrack', prev);
  H('seekbackward', () => skipBy(-10));
  H('seekforward', () => skipBy(10));
  H('seekto', e => {
    a.currentTime = e.seekTime;
  });
}
/* Горячие клавиши: пробел, ←/→ ±10 с, ↑/↓ громкость, M без звука, N/P следующий и предыдущий трек */
document.onkeydown = e => {
  const k = e.code,
    tg = e.target;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) || tg.isContentEditable) return;
  if (/^(BUTTON|A)$/.test(tg.tagName) && tg.offsetParent && (k === 'Space' || k === 'Enter')) return; // кнопка в фокусе сохраняет пробел и Enter; буквы всё равно работают
  if (k === 'Slash' && !e.shiftKey && e.key !== '?') {
    e.preventDefault();
    $('q').focus();
    return;
  }
  if (k === 'Space') {
    e.preventDefault();
    $('pp').click();
  } else if (k === 'ArrowRight') skipBy(e.shiftKey ? 5 : 10);
  else if (k === 'ArrowLeft') skipBy(e.shiftKey ? -5 : -10);
  else if (k === 'ArrowUp' || k === 'ArrowDown') {
    e.preventDefault();
    a.muted = false;
    a.volume = vol = Math.min(1, Math.max(0, vol + (k === 'ArrowUp' ? 0.05 : -0.05)));
    $('vl').value = vol;
    volIcon();
  } else if (k === 'KeyM') $('mute').click();
  else if (k === 'KeyN') next(false);
  else if (k === 'KeyP') prev();
  else if (e.ctrlKey || e.metaKey || e.altKey) return;
  else if (k === 'KeyL') {
    const t = queue[idx];
    if (t && t.stream) {
      saveRemote(t, true);
    } else if (t) {
      toggleFav(t.id);
      toast(tr(favs.has(t.id) ? 'Added to favorites' : 'Removed from favorites'));
    }
  } else if (k === 'KeyS') $('sh').click();
  else if (k === 'KeyR') $('rp').click();
  else if (k === 'KeyQ') qOpen();
  else if (k === 'KeyE') $('eqb').click();
  else if (k === 'KeyK') $('lyb').click();
  else if (k === 'KeyI' && window.__fxReady) pipOpen();
  else if (k === 'KeyF') {
    if (mob()) ft.classList.contains('full') ? closeFull() : openFull();
    else if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
  } else if (/^Digit\d$/.test(k) && isFinite(a.duration)) {
    a.currentTime = (a.duration * +k.slice(5)) / 10;
  } else if (e.key === '?' || (k === 'Slash' && e.shiftKey)) {
    keysOpen();
  }
};
/* клавиша «?»: список горячих клавиш */
const KEYS = [
  ['Space', 'Play / pause'],
  ['← →', '10 seconds back / forward (Shift: 5 s)'],
  ['N  P', 'Next / previous track'],
  ['↑ ↓', 'Volume'],
  ['M', 'Mute'],
  ['L', 'Like the current track'],
  ['S', 'Shuffle'],
  ['R', 'Repeat'],
  ['Q', 'Queue'],
  ['E', 'Sound and equalizer'],
  ['K', 'Lyrics'],
  ['F', 'Full screen'],
  ['I', 'Mini player'],
  ['0 … 9', 'Jump to 0 % … 90 % of the track'],
  ['/', 'Search'],
  ['?', 'This list']
];
function keysOpen() {
  $('keyl').innerHTML = [...KEYS, ...KBA.map(([k, , , d]) => [kbName(VO.kb[k]), d])]
    .map(
      ([k, d]) =>
        `<div class="krow"><span>${k
          .split(' ')
          .filter(Boolean)
          .map(x => (x === '…' ? '…' : `<kbd>${esc(x)}</kbd>`))
          .join(' ')}</span><small>${esc(tr(d))}</small></div>`
    )
    .join('');
  $('keys').hidden = false;
}
