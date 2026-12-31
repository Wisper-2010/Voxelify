/* ─── Громкость, скорость, звуки интерфейса, выбор цвета, редактор трека ─── */
/* Громкость, скорость, вкладки, визуализатор */
let vol = 0.9;
try {
  const v = localStorage.getItem('voxellify-vol');
  if (v !== null) vol = +v;
} catch (e) {}
a.volume = vol;
$('vl').value = vol;
const volIcon = () => {
  $('mute').innerHTML = ico(a.muted || a.volume === 0 ? 'mute' : a.volume < 0.5 ? 'vol1' : 'vol');
};
$('vl').oninput = e => {
  a.muted = false;
  a.volume = vol = +e.target.value;
  ra.muted = false;
  ra.volume = vol;
  try {
    localStorage.setItem('voxellify-vol', vol);
  } catch (x) {}
  volIcon();
  soundCheck();
};
$('mute').onclick = () => {
  a.muted = !a.muted;
  ra.muted = a.muted;
  volIcon();
};
volIcon();
/* Скорость: нажать кнопку и ввести любую (или выбрать готовую) */
const SPMIN = 0.1,
  SPMAX = 16,
  SPP = [0.5, 0.75, 1, 1.25, 1.5, 2, 3];
let speed = 1;
const fmtSp = v => +v.toFixed(2) + '×',
  clampSp = v => Math.min(SPMAX, Math.max(SPMIN, v));
function setSpeed(v) {
  const o = speed;
  speed = clampSp(v);
  a.defaultPlaybackRate = a.playbackRate = speed * (window.__fxReady ? fxRate() : 1);
  $('spd').textContent = fmtSp(speed);
  if (o !== speed) {
    const b = $('spd');
    b.classList.remove('pop');
    void b.offsetWidth;
    b.classList.add('pop');
  }
}
$('spp').innerHTML = SPP.map(v => `<button class="tg" data-v="${v}">${fmtSp(v)}</button>`).join('');
const spClose = () => hideAnim($('spm'));
$('spd').onclick = () => {
  $('spin').value = +speed.toFixed(2);
  $('sph').textContent = trf('Type a speed from {a} to {b}', { a: fmtSp(SPMIN), b: fmtSp(SPMAX) });
  showAnim($('spm'));
  $('spin').focus();
  $('spin').select();
};
$('spp').onclick = e => {
  const b = e.target.closest('button[data-v]');
  if (b) {
    setSpeed(+b.dataset.v);
    spClose();
  }
};
$('spok').onclick = () => {
  const v = parseFloat(String($('spin').value).replace(',', '.'));
  if (!isFinite(v) || v <= 0) {
    $('spin').focus();
    return;
  }
  if (v < SPMIN || v > SPMAX) toast(trf('Limited to {v}', { v: fmtSp(clampSp(v)) }));
  setSpeed(v);
  spClose();
};
$('spc').onclick = spClose;
$('spm').onclick = e => {
  if (e.target === $('spm')) spClose();
};
$('spm').onkeydown = e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    $('spok').click();
  } else if (e.key === 'Escape') {
    e.stopPropagation();
    spClose();
  }
};
$('tabs').onclick = e => {
  const b = e.target.closest('button');
  if (!b || !b.dataset.t) return;
  tab = b.dataset.t;
  pg = null;
  rv = false;
  $('albb').classList.remove('on');
  if (tab === 'pl') plOpen = null;
  document.querySelectorAll('#tabs button[data-t]').forEach(x => x.classList.toggle('on', x === b));
  draw();
};
/* Выше «опасного» уровня новое значение не действует, пока человек не подтвердит предупреждение */
function setLvl(k, v) {
  v = clampC(k, v);
  const safe = Math.max(CTRL[k].danger, okMax[k] !== undefined ? okMax[k] : 0);
  if (v <= safe || noWarn) {
    cfg[k] = v;
    restyle();
    return;
  }
  cfg[k] = Math.max(CTRL[k].min, Math.min(cfg[k], safe));
  restyle();
  if ($('ask').hidden)
    ask(
      'Dangerous! This level can cause severe distortion, damage your speakers and harm your hearing. Continue?',
      () => {
        if ($('askck').checked) {
          noWarn = true;
          try {
            localStorage.setItem('voxelify-nowarn', '1');
          } catch (e) {}
        }
        okMax[k] = CTRL[k].max;
        cfg[k] = v;
        restyle();
      },
      'Yes, I’m sure',
      true,
      () => restyle(),
      true
    );
}
Object.keys(CTRL).forEach(k => {
  $(k).oninput = e => {
    setLvl(k, e.target.value);
    soundCheck();
  };
  $(NUMS[k]).onchange = e => {
    const v = parseFloat(String(e.target.value).replace(',', '.'));
    if (isFinite(v)) {
      setLvl(k, v);
      soundCheck();
    } else restyle();
  };
});
$('boostmax').onclick = () => {
  setLvl('boost', CTRL.boost.max);
  soundCheck();
};
const vz = $('viz'),
  vx = vz.getContext('2d');
let vzIdle = false,
  vzF = null,
  vzT = null,
  vzPk = [];
/* кадр визуализатора: читает частоты и рисует столбики */
function loop() {
  if (!an || a.paused || cfg.viz === 'off' || SAVER || document.hidden || !vz.clientWidth) {
    if (!vzIdle) {
      vzIdle = true;
      vx.clearRect(0, 0, vz.width, vz.height);
    }
    setTimeout(() => requestAnimationFrame(loop), 200);
    return;
  }
  requestAnimationFrame(loop);
  vzIdle = false;
  const W = vz.clientWidth,
    H = vz.clientHeight || 44;
  if (vz.width !== W) vz.width = W;
  if (vz.height !== H) vz.height = H;
  vx.clearRect(0, 0, W, H);
  const mode = cfg.viz,
    hb = hexHue(cfg.vizc || AC),
    k = (+cfg.vzs || 100) / 100;
  vx.shadowBlur = cfg.glow / 6;
  if (mode === 'wave' || mode === 'ribbon') {
    if (!vzT || vzT.length !== an.fftSize) vzT = new Uint8Array(an.fftSize);
    const d = vzT;
    an.getByteTimeDomainData(d);
    const g = vx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, `hsl(${hb} 100% 65%)`);
    g.addColorStop(0.5, `hsl(${(hb + 55) % 360} 100% 68%)`);
    g.addColorStop(1, `hsl(${hb} 100% 65%)`);
    vx.lineWidth = 2.5;
    vx.lineJoin = 'round';
    vx.strokeStyle = g;
    vx.shadowColor = `hsl(${hb} 100% 60%)`;
    const Y = (i, q) => H / 2 + Math.max(-1, Math.min(1, ((d[i] - 128) / 128) * k * q)) * H * 0.46;
    vx.beginPath();
    for (let i = 0; i < d.length; i++) {
      const x = (i * W) / (d.length - 1);
      i ? vx.lineTo(x, Y(i, 1)) : vx.moveTo(x, Y(i, 1));
    }
    if (mode === 'ribbon') {
      for (let i = d.length - 1; i >= 0; i--) vx.lineTo((i * W) / (d.length - 1), Y(i, -1));
      vx.closePath();
      vx.globalAlpha = 0.35;
      vx.fillStyle = g;
      vx.fill();
      vx.globalAlpha = 1;
    }
    vx.stroke();
    return;
  }
  if (!vzF || vzF.length !== an.frequencyBinCount) vzF = new Uint8Array(an.frequencyBinCount);
  const d = vzF;
  an.getByteFrequencyData(d);
  const V = (i, n) => Math.min(1, (d[Math.floor((i * d.length * 0.75) / n)] / 255) * k),
    col = (i, s) => {
      vx.fillStyle = vx.shadowColor = `hsl(${(hb + i * s) % 360} 100% 65%)`;
    };
  if (mode === 'bars' || mode === 'peaks') {
    const n = Math.max(16, Math.floor(W / 9)),
      bw = W / n;
    for (let i = 0; i < n; i++) {
      const h = Math.max(2, V(i, n) * H);
      col(i, 3);
      vx.fillRect(i * bw + 1, H - h, bw - 2, h);
      if (mode === 'peaks') {
        vzPk[i] = Math.max(h, (vzPk[i] || 0) - H * 0.012);
        vx.fillRect(i * bw + 1, Math.max(0, H - vzPk[i] - 3), bw - 2, 2);
      }
    }
    return;
  }
  if (mode === 'mirror') {
    const n = Math.max(16, Math.floor(W / 9)),
      bw = W / n,
      c = n / 2;
    for (let i = 0; i < n; i++) {
      const j = Math.floor(Math.abs(i + 0.5 - c)),
        h = Math.max(2, V(j, c) * H);
      col(j, 5);
      vx.fillRect(i * bw + 1, (H - h) / 2, bw - 2, h);
    }
    return;
  }
  if (mode === 'dots') {
    const n = Math.max(14, Math.floor(W / 13)),
      st = W / n;
    for (let i = 0; i < n; i++) {
      const v = V(i, n);
      col(i, 4);
      vx.beginPath();
      vx.arc((i + 0.5) * st, H - 4 - v * (H - 9), 2 + v * Math.min(4, st / 3), 0, 7);
      vx.fill();
    }
    return;
  }
  const n = Math.max(12, Math.floor(W / 14)),
    bs = W / n - 3;
  for (let i = 0; i < n; i++) {
    const rows = Math.round((V(i, n) * H) / (bs + 3));
    col(i, 4);
    for (let r = 0; r < rows; r++) vx.fillRect(i * (bs + 3), H - (r + 1) * (bs + 3), bs, bs);
  }
}
/* Звуки интерфейса: короткие воксельные сигналы без файлов. Молчат, пока играет музыка. Свой звук (до 500 КБ) хранится в localStorage */
let uctx = null,
  customSnd = null,
  customAu = null;
try {
  customSnd = localStorage.getItem('voxelify-uisnd') || null;
} catch (e) {}
function setCustom(u) {
  customSnd = u;
  customAu = u ? new Audio(u) : null;
  if (customAu) customAu.volume = 0.6;
}
setCustom(customSnd);
const PENT = [523.25, 587.33, 659.25, 783.99, 880];
/* шум для щелчков интерфейса */
function noiseBurst(t, dur, vol, hp) {
  const n = Math.ceil(uctx.sampleRate * dur),
    b = uctx.createBuffer(1, n, uctx.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const sr = uctx.createBufferSource(),
    f = uctx.createBiquadFilter(),
    g = uctx.createGain();
  sr.buffer = b;
  f.type = 'highpass';
  f.frequency.value = hp;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  sr.connect(f);
  f.connect(g);
  g.connect(uctx.destination);
  sr.start(t);
}
/* короткий звук интерфейса по имени. Ниже дополнена 2 раза, все места: node tools/where.js uiPlay */
function uiPlay(force) {
  const m = force && cfg.ui === 'off' ? 'voxel' : cfg.ui;
  if (m === 'off') return;
  const q = !force && !a.paused ? 0.5 : 1; // пока играет музыка, звуки интерфейса тише, но не выключены
  if (m === 'custom' && customAu) {
    try {
      customAu.volume = 0.6 * q;
      customAu.currentTime = 0;
      const p = customAu.play();
      p && p.catch && p.catch(() => {});
    } catch (e) {}
    return;
  }
  try {
    uctx = uctx || new (window.AudioContext || window.webkitAudioContext)();
    const go = () => {
      try {
        const t = uctx.currentTime + 0.01,
          f = PENT[Math.floor(Math.random() * PENT.length)];
        const note = (type, f0, f1, dur, vol, at) => {
          const o = uctx.createOscillator(),
            g = uctx.createGain();
          o.type = type;
          o.frequency.setValueAtTime(f0, t + at);
          o.frequency.exponentialRampToValueAtTime(f1, t + at + dur);
          g.gain.setValueAtTime(0.0001, t + at);
          g.gain.exponentialRampToValueAtTime(vol * q, t + at + 0.005);
          g.gain.exponentialRampToValueAtTime(0.0001, t + at + dur);
          o.connect(g);
          g.connect(uctx.destination);
          o.start(t + at);
          o.stop(t + at + dur + 0.02);
        };
        if (m === 'soft') note('sine', f * 0.75, f * 0.7, 0.09, 0.12, 0);
        else if (m === 'pixel') {
          note('square', f, f, 0.045, 0.05, 0);
          note('square', f * 1.5, f * 1.5, 0.045, 0.05, 0.05);
          note('square', f * 2, f * 2, 0.07, 0.045, 0.1);
        } // 8-битное арпеджио
        else if (m === 'glass') {
          noiseBurst(t, 0.06, 0.35 * q, 5500);
          for (let i = 0; i < 7; i++)
            note(
              'sine',
              2600 + Math.random() * 6400,
              1500 + Math.random() * 3000,
              0.08 + Math.random() * 0.2,
              0.03 + Math.random() * 0.03,
              Math.random() * 0.14
            );
        } // осколки
        else {
          note('square', f, f / 2, 0.07, 0.06, 0);
          note('triangle', f / 4, f / 8, 0.08, 0.16, 0.005);
        } // воксели: писк чипа и удар блока
      } catch (e) {}
    };
    if (uctx.state === 'suspended') uctx.resume().then(go, go);
    else go();
  } catch (e) {}
}
document.addEventListener(
  'click',
  e => {
    const t =
      e.target.closest &&
      e.target.closest('button,[role=button],[role=menuitem],[role=listitem],a,select,summary,input[type=checkbox]');
    if (!t || t.disabled || t.id === 'uitest') return;
    uiPlay();
  },
  true
);
$('uitest').onclick = () => uiPlay(true);
$('uipick').onclick = () => $('uifile').click();
document.querySelector('.seg[data-k="ui"]').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b && b.dataset.v === 'custom' && !customSnd) $('uifile').click();
});
$('uifile').onchange = e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  if (f.size > 512000) {
    toast(tr('Sound is too large (max 500 KB)'));
    return;
  }
  const r = new FileReader();
  r.onload = () => {
    try {
      localStorage.setItem('voxelify-uisnd', r.result);
    } catch (x) {
      toast(tr('Not enough space on the device'));
      return;
    }
    setCustom(r.result);
    cfg.ui = 'custom';
    restyle();
    uiPlay(true);
  };
  r.readAsDataURL(f);
};
/* #выбор цвета. Одна палитра на всё приложение: квадрат — насыщенность и яркость, полоса — оттенок, готовые и недавние цвета, код, поля HSB и RGB. pickColor(hex,{live,ok,cancel}): live() во время движения, ok() по кнопке ОК, cancel() по «Отмене», Esc и нажатию мимо */
const hsv2rgb = (h, s, v) => {
  const f = n => {
    const k = (n + h / 60) % 6;
    return (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255;
  };
  return [f(5), f(3), f(1)];
};
/* и обратно */
const rgb2hsv = (r, g, b) => {
  r /= 255;
  g /= 255;
  b /= 255;
  const mx = Math.max(r, g, b),
    d = mx - Math.min(r, g, b);
  let h = 0;
  if (d) {
    h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return [h, mx ? d / mx : 0, mx];
};
/* цвет по оттенку, насыщенности и яркости сразу кодом */
const hsvHex = (h, s, v) => rgb2hex(hsv2rgb(h, s, v).map(Math.round));
/* готовые цвета: 12 оттенков от светлых к тёмным и ряд серых */
const COLS = [
  ...[
    [0.28, 1],
    [0.55, 1],
    [0.85, 1],
    [1, 0.78],
    [1, 0.5],
    [0.9, 0.27]
  ].flatMap(([s, v]) => Array.from({ length: 12 }, (_, i) => hsvHex(i * 30, s, v))),
  ...Array.from({ length: 12 }, (_, i) => hsvHex(0, 0, 1 - i / 11))
];
/* недавние цвета: одни и те же в настройках, профиле и редакторе */
const colLast = () => {
  const L = libR('voxelify-edcol', []);
  return Array.isArray(L) ? L.filter(x => /^#[0-9a-f]{6}$/.test(x)) : [];
};
function colKeep(c) {
  c = String(c).toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(c)) libW('voxelify-edcol', [c, ...colLast().filter(x => x !== c)].slice(0, 12));
}
/* клетки с цветами; нажатие ловит тот, кто их нарисовал, по data-c. a — ещё одна метка кнопки */
const colCells = (L, a) => L.map(c => `<button ${a || ''} data-c="${c}" style="--c:${c}" aria-label="${c}"></button>`).join('');
let cp = { h: 0, s: 0, v: 0 },
  cpCb = null,
  cpOrig = '#000000',
  cpCur = '#000000',
  cpRaf = 0;
/* перерисовать окно выбора цвета */
function cpDraw(fire) {
  const rgb = hsv2rgb(cp.h, cp.s, cp.v).map(Math.round),
    hx = rgb2hex(rgb);
  if (fire) cpCur = hx;
  $('cp').style.setProperty('--h', hsvHex(cp.h, 1, 1));
  $('cp').style.setProperty('--c', cpCur);
  $('cpsvk').style.left = cp.s * 100 + '%';
  $('cpsvk').style.top = (1 - cp.v) * 100 + '%';
  $('cphk').style.left = (cp.h / 360) * 100 + '%';
  const set = (id, v) => {
    if (document.activeElement !== $(id)) $(id).value = v;
  };
  set('cph1', Math.round(cp.h));
  set('cps1', Math.round(cp.s * 100));
  set('cpv1', Math.round(cp.v * 100));
  set('cpr1', rgb[0]);
  set('cpg1', rgb[1]);
  set('cpb1', rgb[2]);
  set('cpx', cpCur);
  if (fire && cpCb && cpCb.live && !cpRaf)
    cpRaf = requestAnimationFrame(() => {
      cpRaf = 0;
      cpCb && cpCb.live && cpCb.live(cpCur);
    });
}
function cpFromHex(hx) {
  const [h, s, v] = rgb2hsv(...hex2rgb(hx));
  if (s > 0 && v > 0) cp.h = h;
  cp.s = s;
  cp.v = v;
}
/* открыть выбор цвета; ответ приходит выбранным цветом или отменой */
function pickColor(init, o) {
  cpCb = o;
  cpOrig = cpCur = init;
  cp = { h: 0, s: 0, v: 0 };
  cpFromHex(init);
  $('cpo').style.setProperty('--c', init);
  const L = colLast();
  if (!$('cpgr').firstChild) $('cpgr').innerHTML = colCells(COLS);
  $('cprec').innerHTML = colCells(L);
  $('cprw').hidden = !L.length;
  topLayer($('cp'));
  $('cp').hidden = false;
  cpDraw(false);
  $('cpok').focus();
}
/* закрыть выбор цвета */
function cpClose(ok) {
  const o = cpCb;
  cpCb = null;
  cancelAnimationFrame(cpRaf);
  cpRaf = 0;
  $('cp').hidden = true;
  if (!o) return;
  if (ok) {
    colKeep(cpCur);
    o.ok && o.ok(cpCur);
  }
  else o.cancel && o.cancel();
}
function cpDrag(el, fn) {
  el.addEventListener('pointerdown', e => {
    e.preventDefault();
    try {
      el.setPointerCapture(e.pointerId);
    } catch (x) {}
    const mv = ev => {
      const r = el.getBoundingClientRect();
      fn(Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height)));
      cpDraw(true);
    };
    mv(e);
    el.onpointermove = mv;
    el.onpointerup = el.onpointercancel = () => {
      el.onpointermove = el.onpointerup = el.onpointercancel = null;
    };
  });
}
cpDrag($('cpsv'), (x, y) => {
  cp.s = x;
  cp.v = 1 - y;
});
cpDrag($('cph'), x => {
  cp.h = x * 359.9;
  /* у серого и чёрного оттенка не видно: сразу берём сочный */
  if (cp.s < 0.05 || cp.v < 0.05) cp.s = cp.v = 1;
});
/* готовые и недавние цвета */
$('cp').addEventListener('click', e => {
  const b = e.target.closest('.vtpg [data-c]');
  if (!b) return;
  cpFromHex(b.dataset.c);
  cpDraw(true);
  cpCur = b.dataset.c;
  cpDraw(false);
});
/* любое поле цвета в приложении открывает эту же палитру вместо маленькой браузерной. Поле получает те же события, что и раньше: input — пока выбирают, change — по кнопке ОК */
document.addEventListener(
  'click',
  e => {
    const t = e.target;
    if (!t.matches || !t.matches('input[type=color]') || t.disabled) return;
    e.preventDefault();
    const was = t.value,
      put = (c, ev) => {
        t.value = c;
        for (const k of ev) t.dispatchEvent(new Event(k, { bubbles: true }));
      };
    pickColor(was, {
      live: c => put(c, ['input']),
      ok: c => put(c, ['input', 'change']),
      cancel: () => t.value !== was && put(was, ['input'])
    });
  },
  true
);
const cpNum = (id, max, fn) => {
  $(id).addEventListener('input', e => {
    const v = parseFloat(e.target.value);
    if (!isFinite(v)) return;
    fn(Math.min(max, Math.max(0, v)));
    cpDraw(true);
  });
  $(id).addEventListener('change', () => setTimeout(() => cpDraw(false), 0));
};
cpNum('cph1', 360, v => (cp.h = v));
cpNum('cps1', 100, v => (cp.s = v / 100));
cpNum('cpv1', 100, v => (cp.v = v / 100));
['cpr1', 'cpg1', 'cpb1'].forEach(id =>
  cpNum(id, 255, () => {
    const c = ['cpr1', 'cpg1', 'cpb1'].map(i => Math.min(255, Math.max(0, parseFloat($(i).value) || 0)));
    cpFromHex(rgb2hex(c));
  })
);
$('cpx').addEventListener('input', e => {
  let v = e.target.value.replace(/[^0-9a-f]/gi, '').toLowerCase();
  if (v.length === 3) v = [...v].map(c => c + c).join('');
  if (v.length !== 6) return;
  cpFromHex('#' + v);
  cpDraw(true);
  cpCur = '#' + v;
  cpDraw(false);
});
$('cpx').addEventListener('change', () => setTimeout(() => cpDraw(false), 0));
$('cpo').onclick = () => {
  cpFromHex(cpOrig);
  cpDraw(true);
  cpCur = cpOrig;
  cpDraw(false);
};
$('cpok').onclick = () => cpClose(true);
$('cpc').onclick = () => cpClose(false);
$('cp').onclick = e => {
  if (e.target === $('cp')) cpClose(false);
};
$('cp').onkeydown = e => {
  if (e.key === 'Escape') {
    e.stopPropagation();
    cpClose(false);
  } else if (e.key === 'Enter' && !e.target.closest('button')) {
    e.preventDefault();
    cpClose(true);
  }
};
/* Настройки: цвет неона и фона открывают окно выбора (виден сразу; «Отмена» возвращает старый) */
$('accp').onclick = () => {
  const p = { acc: cfg.acc, rainbow: cfg.rainbow, palette: cfg.palette, sakown: cfg.sakown },
    ap = c => {
      thOwn();
      cfg.acc = c;
      cfg.rainbow = false;
      cfg.palette = false;
      restyle();
    };
  pickColor(thLook(cfg).acc, {
    live: ap,
    ok: ap,
    cancel: () => {
      Object.assign(cfg, p);
      restyle();
    }
  });
};
$('cubep').onclick = () => {
  const p = { c: cfg.cubeC, m: cfg.cube },
    ap = c => {
      cfg.cubeC = c;
      cfg.cube = 'custom';
      restyle();
    };
  pickColor(cfg.cubeC || '#ff6b9d', {
    live: ap,
    ok: ap,
    cancel: () => {
      cfg.cubeC = p.c;
      cfg.cube = p.m;
      restyle();
    }
  });
};
$('bgp').onclick = () => {
  const p = cfg.bgc,
    ap = c => {
      cfg.bgc = c;
      restyle();
    };
  pickColor(cfg.bgc || (cfg.theme === 'light' ? BGL : BGD), {
    live: ap,
    ok: ap,
    cancel: () => {
      cfg.bgc = p;
      restyle();
    }
  });
};
/* Редактор трека: собственный цвет неона одного трека */
function trackPick() {
  const t = tracks.find(x => x.id === edId);
  if (!t) return;
  const had = t.neon,
    isCur = () => queue[idx] && queue[idx].id === t.id,
    mk = c => ({ ...pick(cfg, NEON), ...(had || {}), acc: c, rainbow: false, palette: false });
  pickColor((had && had.acc) || cfg.acc, {
    live: c => {
      if (isCur()) {
        curNeon = mk(c);
        applyTheme();
        rainbowSync();
      }
    },
    cancel: () => {
      if (isCur()) {
        curNeon = had || null;
        applyTheme();
        rainbowSync();
      }
    },
    ok: async c => {
      t.neon = mk(c);
      await saveMeta(t);
      $('tnr').hidden = false;
      const b = $('tcust');
      if (b) b.style.setProperty('--c', c);
      if (isCur()) {
        curNeon = t.neon;
        applyTheme();
        rainbowSync();
      }
      draw();
      toast(tr('Neon set for this track'));
    }
  });
}
/* Оформление: скины (html[data-skin]), свой файл CSS, своя картинка или видео на фон. Файл фона лежит в IndexedDB (ключ bg), CSS — в localStorage */
let ucss = '',
  bgUrl = null,
  bgType = 'image',
  bgMem = null,
  bgShown = '';
try {
  ucss = localStorage.getItem('voxelify-ucss') || '';
} catch (e) {}
