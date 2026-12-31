/* ─── Свои звуковые эффекты, сцены фона, вид сервера ─── */
/* #собственные звуковые эффекты: скорость, высота, реверберация, эхо, 8D; хранятся на устройстве */
const MFX = { ed: null, prev: '', saved: false, del: 0 };
const mfxLim = () => Infinity;
const mfxL = () => (Array.isArray(cfg.myfx) ? cfg.myfx : []);
const mfxCur = () => {
  const v = String(cfg.sfx || '');
  if (!v.startsWith('u:')) return null;
  if (MFX.ed && v === 'u:' + MFX.ed.id) return MFX.ed;
  return mfxL().find(p => 'u:' + p.id === v) || null;
};
fxRate = (f =>
  function () {
    const p = mfxCur();
    return p ? p.sp : f.apply(this, arguments);
  })(fxRate);
var mfxD = null;
function mfxNodes() {
  if (!ctx || mfxD || !rvW) return;
  try {
    const c = ctx,
      d = c.createDelay(2),
      fb = c.createGain(),
      w = c.createGain();
    d.delayTime.value = 0.33;
    fb.gain.value = 0.38;
    w.gain.value = 0;
    gainN.connect(d);
    d.connect(fb);
    fb.connect(d);
    d.connect(w);
    w.connect(fadeG);
    mfxD = { d, fb, w };
  } catch (e) {}
}
fxApply = (f =>
  function () {
    const r = f.apply(this, arguments),
      p = mfxCur();
    if (p)
      try {
        const kp = !!p.kp && p.sp !== 1;
        a.preservesPitch = kp;
        a.mozPreservesPitch = kp;
        a.webkitPreservesPitch = kp;
      } catch (e) {}
    if (ctx && rvW) {
      mfxNodes();
      const t = ctx.currentTime;
      if (p) {
        rvW.gain.cancelScheduledValues(t);
        rvW.gain.setTargetAtTime(p.rv / 100, t, 0.08);
        if (p.d8 && !cfg.s8d) {
          lfoG.gain.cancelScheduledValues(t);
          lfoG.gain.setTargetAtTime(0.92, t, 0.25);
        }
      }
      if (mfxD) {
        mfxD.w.gain.cancelScheduledValues(t);
        mfxD.w.gain.setTargetAtTime(p ? (p.ec / 100) * 0.7 : 0, t, 0.08);
      }
    }
    return r;
  })(fxApply);
setSfx = (f =>
  function (v) {
    if (!String(v || '').startsWith('u:')) return f.apply(this, arguments);
    cfg.sfx = v;
    persist();
    graph();
    if (ctx && ctx.state === 'suspended') ctx.resume();
    fxApply();
    const p = mfxCur();
    if (p) toast(p.n);
  })(setSfx);
/* кнопки в обоих рядах «Звуковой эффект»: ваши после встроенных, потом «+ Свой» */
function mfxSeg() {
  ['sfxseg', 'sfxseg2'].forEach(id => {
    const s = $(id);
    if (!s) return;
    s.querySelectorAll('.mfx,.mfxadd').forEach(b => b.remove());
    s.insertAdjacentHTML(
      'beforeend',
      mfxL()
        .map(
          p =>
            `<button class="mfx" data-v="u:${esc(p.id)}" title="${esc(tr('Press your effect again to change it.'))}">${esc(p.n)}</button>`
        )
        .join('') + `<button class="mfxadd" data-mfxadd>${esc(tr('+ Your own'))}</button>`
    );
    const fl = s.closest('.fld');
    if (fl && !fl.querySelector('.mfxh'))
      s.insertAdjacentHTML('afterend', `<small class="hint mfxh">${esc(tr('Press your effect again to change it.'))}</small>`);
  });
  sfxUI();
}
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest && e.target.closest('#sfxseg button,#sfxseg2 button');
    if (!b) return;
    if (b.hasAttribute('data-mfxadd')) {
      e.stopPropagation();
      mfxOpen(null);
      return;
    }
    const v = b.dataset.v || '';
    if (v.startsWith('u:') && cfg.sfx === v) {
      e.stopPropagation();
      mfxOpen(mfxL().find(p => 'u:' + p.id === v) || null);
    }
  },
  true
);
document.addEventListener(
  'contextmenu',
  e => {
    const b = e.target.closest && e.target.closest('#sfxseg .mfx,#sfxseg2 .mfx');
    if (!b) return;
    e.preventDefault();
    const p = mfxL().find(x => 'u:' + x.id === b.dataset.v);
    if (p) mfxOpen(p);
  },
  true
);
/* редактор: всё, что двигаете, слышно сразу */
vxDlg('mfxd', 'Your own effect', '');
/* открыть свой эффект */
function mfxOpen(p) {
  if (!p && mfxL().length >= mfxLim()) {
    toast(trf('You can save up to {n} effects. VIP, Premium and Legend give more.', { n: mfxLim() }));
    return;
  }
  MFX.prev = String(cfg.sfx || '');
  MFX.saved = false;
  MFX.del = 0;
  MFX.ed = p ? { ...p } : { id: Date.now().toString(36), n: '', sp: 0.85, kp: false, rv: 45, ec: 0, d8: false, nw: 1 };
  const E = MFX.ed,
    rng = (id, l, mn, mx, st, v) =>
      `<div class="fld"><span>${esc(tr(l))}</span><div class="rb nm"><input type="range" id="${id}" min="${mn}" max="${mx}" step="${st}" value="${v}" aria-label="${esc(tr(l))}"><span class="mfxv" id="${id}v"></span></div></div>`;
  $('mfxdb').innerHTML =
    `<label class="fld"><span>${esc(tr('Name'))}</span><input id="mfxn" class="num txt" maxlength="24" value="${esc(E.n)}" placeholder="${esc(trf('My effect {n}', { n: mfxL().length + 1 }))}" autocomplete="off"></label>` +
    rng('mfxsp', 'Speed', 0.5, 1.5, 0.01, E.sp) +
    `<div class="rb"><button id="mfxkp" class="tg" aria-pressed="false">${esc(tr('Keep the pitch'))}</button><button id="mfxd8" class="tg" aria-pressed="false">${esc(tr('8D sound'))}</button></div>` +
    rng('mfxrv', 'Reverb', 0, 100, 1, E.rv) +
    rng('mfxec', 'Echo', 0, 100, 1, E.ec) +
    `<div class="set-actions">${E.nw ? '' : `<button class="cancel danger" id="mfxdel">${esc(tr('Delete'))}</button>`}<button id="mfxok">${esc(tr('Save'))}</button></div>`;
  mfxSync();
  showAnim($('mfxd'));
  cfg.sfx = 'u:' + E.id;
  graph();
  if (ctx && ctx.state === 'suspended') ctx.resume();
  fxApply();
}
function mfxSync() {
  const E = MFX.ed;
  if (!E) return;
  $('mfxspv').textContent = (+E.sp).toFixed(2) + '×';
  $('mfxrvv').textContent = E.rv + '%';
  $('mfxecv').textContent = E.ec + '%';
  [
    ['mfxkp', 'kp'],
    ['mfxd8', 'd8']
  ].forEach(([i, k]) => {
    $(i).classList.toggle('on', !!E[k]);
    $(i).setAttribute('aria-pressed', !!E[k]);
  });
  $('mfxkp').disabled = +E.sp === 1;
}
$('mfxdb').addEventListener('input', e => {
  const E = MFX.ed;
  if (!E) return;
  const m = { mfxsp: 'sp', mfxrv: 'rv', mfxec: 'ec' }[e.target.id];
  if (!m) return;
  E[m] = +e.target.value;
  mfxSync();
  fxApply();
});
$('mfxdb').addEventListener('click', e => {
  const E = MFX.ed;
  if (!E) return;
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'mfxkp' || b.id === 'mfxd8') {
    const k = b.id === 'mfxkp' ? 'kp' : 'd8';
    E[k] = !E[k];
    mfxSync();
    fxApply();
    if (k === 'd8' && !E.d8 && !cfg.s8d && p8 && ctx) p8.pan.setTargetAtTime(0, ctx.currentTime, 0.2);
    return;
  }
  if (b.id === 'mfxdel') {
    if (!MFX.del) {
      MFX.del = 1;
      b.textContent = tr('Press again to delete');
      return;
    }
    cfg.myfx = mfxL().filter(p => p.id !== E.id);
    MFX.saved = true;
    cfg.sfx = '';
    MFX.ed = null;
    persist();
    vxHide('mfxd');
    mfxSeg();
    fxApply();
    return;
  }
  if (b.id === 'mfxok') {
    const n = $('mfxn').value.trim() || trf('My effect {n}', { n: mfxL().length + (E.nw ? 1 : 0) }),
      p = { id: E.id, n: n.slice(0, 24), sp: +(+E.sp).toFixed(2), kp: !!E.kp, rv: +E.rv, ec: +E.ec, d8: !!E.d8 };
    const L = mfxL().slice(),
      i = L.findIndex(x => x.id === p.id);
    if (i < 0) {
      if (L.length >= mfxLim()) {
        toast(trf('You can save up to {n} effects. VIP, Premium and Legend give more.', { n: mfxLim() }));
        return;
      }
      L.push(p);
    } else L[i] = p;
    cfg.myfx = L;
    cfg.sfx = 'u:' + p.id;
    MFX.saved = true;
    MFX.ed = null;
    persist();
    vxHide('mfxd');
    mfxSeg();
    fxApply();
    toast(tr('Effect saved'));
  }
});
$('mfxd').addEventListener('vxclose', () => {
  if (!MFX.saved) {
    cfg.sfx = MFX.prev;
    if (!cfg.s8d && p8 && ctx) p8.pan.setTargetAtTime(0, ctx.currentTime, 0.2);
  }
  MFX.ed = null;
  fxApply();
});
mfxSeg();
/* #сцены фона: ночной фиолетовый город и фиолетовый падающий код (другие появились позже) */
const VBOLD = BGT.slice().concat('wnight'),
  VBS = ['vcity', 'vmatrix'];
BGT.push(...VBS);
TPLN.vcity = 'City';
TPLN.vmatrix = 'Matrix';
for (const k in STYLES) {
  const v = STYLES[k][1];
  if (v && VBOLD.includes(v.bgtpl)) v.bgtpl = '';
}
if (VBOLD.includes(cfg.bgtpl)) {
  cfg.bgtpl = 'vcity';
  cfg.bgs = false;
  persist();
}
/* старый выбор сцен и зимнее настроение убраны */
function winterWant() {
  return false;
}
{
  const hide = el => {
    const f = el && el.closest('.fld');
    if (f) {
      f.hidden = true;
      f.classList.add('wngone');
    }
  };
  hide(document.querySelector('.seg[data-k="bgtpl"]'));
  hide($('bgsseg'));
  hide(document.querySelector('.seg[data-k="winter"]'));
  const at = document.querySelector('.seg[data-k="bgtpl"]').closest('.fld');
  at.insertAdjacentHTML(
    'afterend',
    `<div class="fld" id="vbfld"><span>${esc(tr('Background'))}</span><div class="seg" id="vbseg"><button data-v="">${esc(tr('None'))}</button><button data-v="vcity">${esc(tr('City'))}</button><button data-v="vmatrix">${esc(tr('Matrix'))}</button><button data-v="custom">${esc(tr('Your own'))}</button></div><small class="hint">${esc(tr('A purple city at night or purple falling code. Battery saver keeps it still.'))}</small></div>`
  );
}
function vbSync() {
  const s = $('vbseg');
  if (s)
    s.querySelectorAll('button').forEach(b =>
      b.classList.toggle('on', b.dataset.v === (cfg.bgtpl === 'custom' || VBS.includes(cfg.bgtpl) ? cfg.bgtpl : ''))
    );
}
$('vbseg').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  cfg.bgtpl = b.dataset.v;
  cfg.bgs = false;
  persist();
  bgShown = '-';
  applyLook();
  if (typeof syncUI === 'function')
    try {
      syncUI();
    } catch (x) {}
  vbSync();
};
applyLook = (f =>
  function () {
    if (VBOLD.includes(cfg.bgtpl)) cfg.bgtpl = 'vcity';
    const r = f.apply(this, arguments);
    try {
      vbSync();
    } catch (e) {}
    return r;
  })(applyLook);
syncLook = (f =>
  function () {
    const r = f.apply(this, arguments);
    if (VBS.includes(cfg.bgtpl)) {
      $('fvfld').hidden = true;
      $('fbfld').hidden = true;
    }
    return r;
  })(syncLook);
bgRender = (f =>
  function () {
    if (!VBS.includes(cfg.bgtpl) || (cfg.bgon && bgUrl)) return f.apply(this, arguments);
    const want = cfg.bgtpl + '|' + (SAVER ? 1 : 0);
    if (want === bgShown) return;
    bgShown = want;
    tplStop();
    $('bgl').innerHTML = '';
    (cfg.bgtpl === 'vmatrix' ? vbMatrix : vbCity)();
  })(bgRender);
saverUpd = (f =>
  function () {
    const o = SAVER,
      r = f.apply(this, arguments);
    if (o !== SAVER && VBS.includes(cfg.bgtpl) && window.__vbReady) {
      bgShown = '';
      bgRender();
    }
    return r;
  })(saverUpd);
/* размер холста: достаточно чёткий, но с пределом, чтобы телефоны не грелись */
function vbCanvas() {
  const c = document.createElement('canvas');
  $('bgl').appendChild(c);
  return c;
}
function vbQ(W, H) {
  const t = matchMedia('(pointer:coarse)').matches;
  return Math.max(0.5, Math.min(devicePixelRatio || 1, t ? 1.5 : 1.25, Math.sqrt((t ? 700000 : 1500000) / (W * H))));
}
const vbR = i => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/* город: фиолетовое небо, полосатая луна, три ряда башен с окнами, неон, летающие огни и река, которая всё отражает */
function vbCity() {
  const c = vbCanvas(),
    x = c.getContext('2d'),
    bk = document.createElement('canvas'),
    bx = bk.getContext('2d');
  let W = 0,
    H = 0,
    q = 1,
    last = 0,
    stars = [],
    wins = [],
    neon = [],
    tips = [],
    cars = [],
    WY = 0;
  function vcPaint() {
    const g = bx;
    WY = H * 0.86;
    const sky = g.createLinearGradient(0, 0, 0, WY);
    sky.addColorStop(0, '#05010c');
    sky.addColorStop(0.4, '#150630');
    sky.addColorStop(0.75, '#3a1166');
    sky.addColorStop(1, '#7a2aa8');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, WY);
    const hz = g.createRadialGradient(W * 0.5, WY, 0, W * 0.5, WY, Math.max(W, H) * 0.6);
    hz.addColorStop(0, 'rgba(255,110,230,.35)');
    hz.addColorStop(1, 'rgba(255,110,230,0)');
    g.fillStyle = hz;
    g.fillRect(0, 0, W, WY);
    for (let i = 0; i < (W * H) / 9000; i++) {
      g.globalAlpha = 0.2 + vbR(i + 40) * 0.4;
      g.fillStyle = '#e9d8ff';
      g.fillRect(vbR(i) * W, Math.pow(vbR(i + 9), 1.7) * WY * 0.6, 1, 1);
    }
    g.globalAlpha = 1;
    /* луна: большой диск с полосами в нижней половине */
    const mr = Math.max(28, Math.min(W, H) * 0.11),
      mx = W * 0.68,
      my = WY * 0.42,
      mg = g.createLinearGradient(0, my - mr, 0, my + mr);
    mg.addColorStop(0, '#ffd6f6');
    mg.addColorStop(0.55, '#d58cff');
    mg.addColorStop(1, '#8a3cff');
    const gl = g.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 3.2);
    gl.addColorStop(0, 'rgba(220,120,255,.35)');
    gl.addColorStop(1, 'rgba(220,120,255,0)');
    g.fillStyle = gl;
    g.fillRect(mx - mr * 3.2, my - mr * 3.2, mr * 6.4, mr * 6.4);
    g.save();
    g.beginPath();
    g.arc(mx, my, mr, 0, 6.3);
    g.clip();
    g.fillStyle = mg;
    g.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    g.fillStyle = '#2a0c4c';
    for (let i = 0; i < 6; i++) {
      const yy = my + mr * (0.12 + i * 0.16),
        hh = mr * (0.025 + i * 0.022);
      g.fillRect(mx - mr, yy, mr * 2, hh);
    }
    g.restore();
    /* башни */
    const row = (base, hmin, hmax, wmin, wmax, fill, lit, cols, seed, front) => {
      let px = -wmax * vbR(seed) * 0.8,
        i = 0;
      while (px < W) {
        const w = wmin + (wmax - wmin) * vbR(seed + i * 3.1),
          h = hmin + (hmax - hmin) * Math.pow(vbR(seed + i * 7.7), 1.3),
          top = base - h;
        g.fillStyle = fill;
        g.fillRect(px, top, w - 1, h + 2);
        if (vbR(seed + i * 5.3) > 0.55) {
          const sh = h * 0.12,
            sw = w * 0.5;
          g.fillRect(px + w * 0.25, top - sh, sw, sh + 1);
          if (front && vbR(seed + i * 2.9) > 0.4) {
            g.fillRect(px + w * 0.5 - 1, top - sh - h * 0.12, 2, h * 0.12);
            tips.push([px + w * 0.5, top - sh - h * 0.12, vbR(seed + i)]);
          }
        }
        const cw = Math.max(2.5, Math.min(w / 7, U * 0.011)),
          ch = cw * 1.5;
        for (let yy = top + ch; yy < base - ch; yy += ch * 1.8)
          for (let xx = px + cw; xx < px + w - cw * 1.5; xx += cw * 1.9) {
            const r = vbR(xx * 0.37 + yy * 1.13 + seed);
            if (r < lit) {
              const col = cols[Math.floor(vbR(xx + yy) * cols.length)];
              g.fillStyle = col;
              g.globalAlpha = 0.55 + (r / lit) * 0.45;
              g.fillRect(xx, yy, cw, ch * 0.8);
              g.globalAlpha = 1;
              if (front && r < lit * 0.12) wins.push([xx, yy, cw, ch * 0.8, col, vbR(xx * 3 + yy)]);
            }
          }
        if (front) {
          if (vbR(seed + i * 4.4) > 0.62)
            neon.push([
              px + w * 0.12,
              top + h * 0.15,
              Math.max(3, w * 0.07),
              h * 0.32,
              vbR(seed + i) > 0.5 ? '#ff5ce1' : '#a46bff',
              vbR(seed + i * 9)
            ]);
          g.strokeStyle = 'rgba(190,110,255,.55)';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(px, top + 0.5);
          g.lineTo(px + w - 1, top + 0.5);
          g.stroke();
        }
        px += w + (front ? w * 0.25 * vbR(seed + i * 1.9) : 0);
        i++;
      }
    };
    wins = [];
    neon = [];
    tips = [];
    const U = Math.min(W, H * 0.8);
    row(WY, H * 0.14, H * 0.34, U * 0.035, U * 0.08, '#2b0f52', 0.18, ['#6a3aa8', '#7d4bc2'], 11, false);
    const hf = g.createLinearGradient(0, WY - H * 0.3, 0, WY);
    hf.addColorStop(0, 'rgba(120,40,190,0)');
    hf.addColorStop(1, 'rgba(150,60,210,.35)');
    g.fillStyle = hf;
    g.fillRect(0, WY - H * 0.3, W, H * 0.3);
    row(WY, H * 0.2, H * 0.46, U * 0.045, U * 0.1, '#1a0836', 0.22, ['#b58cff', '#8f5cf0', '#e2a6ff'], 37, false);
    row(WY, H * 0.26, H * 0.62, U * 0.055, U * 0.13, '#0c0419', 0.28, ['#f0d9ff', '#ff8ad8', '#c08bff', '#ffc27a'], 71, true);
    /* река: тёмное зеркало башен */
    const wg = g.createLinearGradient(0, WY, 0, H);
    wg.addColorStop(0, '#150630');
    wg.addColorStop(1, '#04010a');
    g.fillStyle = wg;
    g.fillRect(0, WY, W, H - WY);
    const rh = Math.min(H - WY, WY * 0.5);
    g.save();
    g.globalAlpha = 0.32;
    g.translate(0, WY * 2);
    g.scale(1, -1);
    g.drawImage(bk, 0, (WY - rh) * q, W * q, rh * q, 0, WY - rh, W, rh);
    g.restore();
    g.fillStyle = 'rgba(4,1,10,.55)';
    for (let yy = WY + 2; yy < H; yy += 3 + (yy - WY) * 0.06) g.fillRect(0, yy, W, 1 + (yy - WY) * 0.025);
    g.fillStyle = 'rgba(230,150,255,.5)';
    g.fillRect(0, WY, W, 1);
  }
  function vcSize() {
    W = Math.max(200, innerWidth);
    H = Math.max(160, innerHeight);
    q = vbQ(W, H);
    for (const k of [c, bk]) {
      k.width = Math.round(W * q);
      k.height = Math.round(H * q);
    }
    x.setTransform(q, 0, 0, q, 0, 0);
    bx.setTransform(q, 0, 0, q, 0, 0);
    stars = Array.from({ length: Math.round((W * H) / 16000) }, (_, i) => ({
      x: vbR(i + 300) * W,
      y: Math.pow(vbR(i + 700), 1.8) * H * 0.45,
      p: vbR(i + 5) * 6.3,
      s: 0.5 + vbR(i + 8) * 1.6
    }));
    cars = Array.from({ length: 7 }, (_, i) => ({
      y: H * (0.3 + vbR(i + 60) * 0.32),
      v: (30 + vbR(i + 70) * 70) * (vbR(i + 80) > 0.5 ? 1 : -1),
      x: vbR(i + 90) * W,
      c: vbR(i + 95) > 0.5 ? '#ffb3f2' : '#c9b0ff'
    }));
    vcPaint();
    vcFrame(performance.now());
  }
  function vcFrame(now) {
    const t = now / 1000,
      dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    if (!W) return;
    x.drawImage(bk, 0, 0, W, H);
    for (const s of stars) {
      x.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(t * s.s * 0.5 + s.p));
      x.fillStyle = '#fff';
      x.fillRect(s.x, s.y, 1.4, 1.4);
    }
    x.globalAlpha = 1;
    /* дымка плывёт над башнями */
    const hz = x.createLinearGradient(0, 0, W, 0),
      o = (t * 0.02) % 1;
    hz.addColorStop(0, 'rgba(200,120,255,0)');
    hz.addColorStop((o + 0.2) % 1, 'rgba(200,120,255,.08)');
    hz.addColorStop(1, 'rgba(200,120,255,0)');
    x.fillStyle = hz;
    x.fillRect(0, WY - H * 0.35, W, H * 0.3);
    /* окна гаснут и загораются */
    for (const [wx, wy, ww, wh, col, p] of wins) {
      if (Math.sin(t * (0.15 + p * 0.3) + p * 40) > 0.55) {
        x.fillStyle = '#0c0419';
        x.fillRect(wx, wy, ww, wh);
      } else {
        x.fillStyle = col;
        x.fillRect(wx, wy, ww, wh);
      }
    }
    /* неоновые вывески */
    x.globalCompositeOperation = 'lighter';
    for (const [nx, ny, nw, nh, col, p] of neon) {
      const a = Math.sin(t * 9 + p * 30) > -0.92 ? 0.9 : 0.2;
      x.globalAlpha = a * 0.25;
      x.fillStyle = col;
      x.fillRect(nx - nw * 1.2, ny - nw * 1.2, nw * 3.4, nh + nw * 2.4);
      x.globalAlpha = a;
      x.fillRect(nx, ny, nw, nh);
      x.globalAlpha = a * 0.18;
      x.fillRect(nx, WY * 2 - ny - nh, nw, nh * 0.6);
    }
    x.globalAlpha = 1;
    /* огни на антеннах */
    for (const [ax, ay, p] of tips) {
      const on = Math.sin(t * 2.2 + p * 20) > 0.3;
      if (on) {
        x.fillStyle = 'rgba(255,80,190,.35)';
        x.beginPath();
        x.arc(ax, ay, 5, 0, 6.3);
        x.fill();
        x.fillStyle = '#ff7ad9';
        x.fillRect(ax - 1.2, ay - 1.2, 2.4, 2.4);
      }
    }
    /* летающие огни */
    for (const k of cars) {
      k.x += k.v * dt;
      if (k.x > W + 60) k.x = -60;
      if (k.x < -60) k.x = W + 60;
      const d = Math.sign(k.v),
        tr0 = x.createLinearGradient(k.x, 0, k.x - d * 46, 0);
      tr0.addColorStop(0, k.c);
      tr0.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalAlpha = 0.7;
      x.fillStyle = tr0;
      x.fillRect(Math.min(k.x, k.x - d * 46), k.y - 0.8, 46, 1.6);
      x.globalAlpha = 1;
      x.fillStyle = '#fff';
      x.fillRect(k.x - 1.2, k.y - 1.2, 2.4, 2.4);
    }
    x.globalCompositeOperation = 'source-over';
    /* рябь на реке */
    x.fillStyle = 'rgba(235,170,255,.28)';
    for (let i = 0; i < 26; i++) {
      const yy = WY + 4 + Math.pow(vbR(i + 200), 1.4) * (H - WY - 6),
        len = 12 + vbR(i + 210) * 50,
        xx = ((vbR(i + 220) * W + t * (8 + vbR(i + 230) * 14)) % (W + len)) - len;
      x.fillRect(xx, yy, len, 1);
    }
    const vg = x.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.35, W / 2, H * 0.5, Math.max(W, H) * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(6,0,16,.5)');
    x.fillStyle = vg;
    x.fillRect(0, 0, W, H);
  }
  const loop = now => {
    vcFrame(now);
    if (!SAVER) tplRaf = requestAnimationFrame(loop);
    else tplRaf = 0;
  };
  tplRz = () => {
    vcSize();
  };
  addEventListener('resize', tplRz);
  vcSize();
  if (!SAVER) tplRaf = requestAnimationFrame(loop);
}
/* матрица: падают столбцы фиолетового кода, у каждого яркая голова */
function vbMatrix() {
  const c = vbCanvas(),
    x = c.getContext('2d');
  let W = 0,
    H = 0,
    q = 1,
    fs = 16,
    cols = [],
    acc = 0,
    last = 0;
  const CH = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン01234567890VXLFY#$%+*<>=',
    pick = () => CH[(Math.random() * CH.length) | 0];
  function vmTick() {
    x.fillStyle = 'rgba(8,2,18,.13)';
    x.fillRect(0, 0, W, H);
    x.font = `700 ${fs}px ui-monospace,Consolas,monospace`;
    x.textAlign = 'center';
    for (let i = 0; i < cols.length; i++) {
      const k = cols[i];
      k.y += k.v;
      const row = Math.floor(k.y);
      if (row === k.r) continue;
      const px = i * fs + fs / 2;
      x.globalAlpha = k.b;
      x.fillStyle = k.b > 0.8 ? '#b98aff' : '#8a52f0';
      x.fillText(k.ch, px, k.r * fs);
      k.r = row;
      k.ch = pick();
      x.globalAlpha = Math.min(1, k.b + 0.2);
      x.fillStyle = '#f3e6ff';
      x.fillText(k.ch, px, row * fs);
      if (row * fs > H && Math.random() > 0.975) {
        k.y = k.r = -Math.floor(Math.random() * 20);
        k.v = 0.3 + Math.random() * 0.7;
        k.b = 0.45 + Math.random() * 0.55;
      }
    }
    x.globalAlpha = 1;
  }
  function vmSize() {
    W = Math.max(200, innerWidth);
    H = Math.max(160, innerHeight);
    q = vbQ(W, H);
    c.width = Math.round(W * q);
    c.height = Math.round(H * q);
    x.setTransform(q, 0, 0, q, 0, 0);
    fs = Math.round(Math.max(14, Math.min(22, W / 70)));
    x.fillStyle = '#080212';
    x.fillRect(0, 0, W, H);
    cols = Array.from({ length: Math.ceil(W / fs) }, () => {
      const y = -Math.floor((Math.random() * H) / fs);
      return { y, r: y, v: 0.3 + Math.random() * 0.7, b: 0.45 + Math.random() * 0.55, ch: pick() };
    });
    for (let i = 0; i < (SAVER ? 260 : 60); i++) vmTick();
  }
  const loop = now => {
    const dt = Math.min(0.1, last ? (now - last) / 1000 : 0);
    last = now;
    acc += dt;
    if (acc >= 1 / 24) {
      acc %= 1 / 24;
      vmTick();
    }
    if (!SAVER) tplRaf = requestAnimationFrame(loop);
    else tplRaf = 0;
  };
  tplRz = () => {
    vmSize();
  };
  addEventListener('resize', tplRz);
  vmSize();
  if (!SAVER) tplRaf = requestAnimationFrame(loop);
}
window.__vbReady = true;
bgShown = '';
applyLook();
/* #возможности у всех одинаковые: своя картинка на фон доступна каждому (делиться фоном с картинкой — только проверенным профилям) */
canPic = () => true;
cbPublish = (f =>
  async function () {
    if (cbEd && cbEd.k === 'image' && !(isFounder() || myMod().verified || ['dev', 'hadm'].includes(myStaff()))) {
      toast(tr('Sharing a background with a picture is for profiles with a check mark'));
      return;
    }
    return f.apply(this, arguments);
  })(cbPublish);
/* #вид сервера: что открывает статус владельца (VIP, Premium, Legend) */
const SVLK = { fx: { stars: 1, snow: 1, sparks: 2, aurora: 2, galaxy: 3 }, nm: { glow: 1, grad: 2, rainbow: 3 } },
  SVTN = ['', 'VIP', 'Premium', 'Legend'];
function svLvl(d) {
  if (!d) return 0;
  if (d.own === myUid()) return Math.max(myRank(), ['dev', 'hadm'].includes(myStaff()) ? 3 : 0);
  const m = (typeof MOD === 'object' && MOD[d.own]) || {};
  return ['dev', 'hadm'].includes(m.staff) ? 3 : tierRank(m);
}
function svLook(d) {
  const k = (d && d.lk) || {},
    L = svLvl(d),
    hex = v => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : ''),
    img = String(k.img || '');
  return {
    bc: hex(d && d.bc) || '#8b5cf6',
    g: L >= 1 ? hex(k.g) : '',
    fx: SVLK.fx[k.fx] && L >= SVLK.fx[k.fx] ? k.fx : '',
    nm: SVLK.nm[k.nm] && L >= SVLK.nm[k.nm] ? k.nm : '',
    img:
      L >= 2 &&
      k.own !== 0 &&
      /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(img) &&
      (L >= 3 || !img.startsWith('data:image/gif'))
        ? img
        : '',
    ac: L >= 2 ? hex(k.ac) : '',
    ring: L >= 3,
    /* готовая обложка; старое имя «снег» — это теперь деревня */
    pb: L >= 1 && VBN.includes(k.pb === 'snow' ? 'snowvillage' : k.pb) ? (k.pb === 'snow' ? 'snowvillage' : k.pb) : ''
  };
}
const svVars = o => `--bc:${o.bc};--bc2:${o.g || `color-mix(in srgb,${o.bc} 30%,#000)`}`;
/* баннер, цвет и название сервера */
function svDrawLook() {
  try {
    const d = svD(),
      c = $('svc'),
      V = $('svd');
    document.querySelectorAll('#svr [data-svs]').forEach(b => b.classList.toggle('svring', !!svLook(svD(b.dataset.svs)).ring));
    if (!d) {
      V.style.removeProperty('--acc');
      return;
    }
    const o = svLook(d),
      n = c && c.querySelector('.svn');
    if (o.ac) V.style.setProperty('--acc', o.ac);
    else V.style.removeProperty('--acc');
    if (n) {
      const want = svBanner(d);
      const old = c.querySelector(':scope>.svbn');
      if (!old || old.outerHTML !== want) {
        if (old) old.remove();
        n.insertAdjacentHTML('beforebegin', want);
      }
      n.classList.remove('nm-glow', 'nm-grad', 'nm-rainbow');
      if (o.nm) n.classList.add('nm-' + o.nm);
      n.setAttribute('style', svVars(o));
    }
  } catch (e) {}
}
/* настройки: вид меняет только владелец */
function svSetLook() {
  const B = $('svsb'),
    d = svD();
  if (!B || !d || $('sslk') || !svOwn() || d.g) return;
  const L = svLvl(d),
    k = d.lk || {},
    o = svLook(d),
    lk = n => (L < n ? ' lk' : ''),
    li = n => (L < n ? ico('lock') + ' ' : ''),
    hex = (v, z) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : z);
  const seg = (id, cur, L2) =>
    `<div class="seg" id="${id}">${L2.map(([v, n, need]) => `<button data-v="${v}" data-need="${need}" class="${(cur || '') === v ? 'on' : ''}${lk(need)}">${li(need)}${esc(tr(n))}</button>`).join('')}</div>`;
  const at = $('sspub') || B.querySelector('.svtop');
  at.insertAdjacentHTML(
    'afterend',
    `<div id="sslk"><h4>${esc(tr('Server look'))}</h4>${svBanner(d, 'prev')}
<div class="fld"><span>${esc(tr('Banner effect'))}</span>${seg('sslkfx', k.fx, [
      ['', 'None', 0],
      ['stars', 'Stars', 1],
      ['snow', 'Snow', 1],
      ['sparks', 'Sparks', 2],
      ['aurora', 'Northern lights', 2],
      ['galaxy', 'Galaxy', 3]
    ])}</div>
<div class="fld"><span>${esc(tr('Server name'))}</span>${seg('sslknm', k.nm, [
      ['', 'Plain', 0],
      ['glow', 'Glow', 1],
      ['grad', 'Gradient', 2],
      ['rainbow', 'Rainbow', 3]
    ])}</div>
<label class="fld${lk(1)}" data-need="1"><span>${li(1)}${esc(tr('Second banner color'))}</span><input type="color" id="sslkg" value="${esc(hex(k.g, '#1a1030'))}"></label>
<label class="fld${lk(2)}" data-need="2"><span>${li(2)}${esc(tr('Server accent color'))}</span><input type="color" id="sslkac" value="${esc(hex(k.ac, o.bc))}"></label>
<p class="hint">${esc(tr('The look depends on the owner’s status: VIP, Premium or Legend. Everything else on the server is the same for everyone.'))}</p></div>`
  );
}
const svLkSet = o => {
  const d = svD();
  if (!d) return;
  svUpd({ lk: { ...(d.lk || {}), ...o } });
};
$('svsb').addEventListener(
  'click',
  e => {
    const t = e.target.closest('#sslk [data-need]');
    if (!t) return;
    const need = +t.dataset.need,
      L = svLvl(svD());
    if (need > L) {
      e.preventDefault();
      e.stopPropagation();
      toast(trf('This comes with {name}.', { name: SVTN[need] }));
      return;
    }
    const b = e.target.closest('#sslkfx [data-v],#sslknm [data-v]');
    if (b) {
      e.stopPropagation();
      svLkSet({ [b.closest('#sslkfx') ? 'fx' : 'nm']: b.dataset.v });
      return;
    }
    if (e.target.closest('#sslkip')) {
      e.stopPropagation();
      $('sslkif').click();
      return;
    }
    if (e.target.closest('#sslkix')) {
      e.stopPropagation();
      svLkSet({ img: '' });
    }
  },
  true
);
$('svsb').addEventListener(
  'change',
  e => {
    const id = e.target.id;
    if (id === 'sslkg' || id === 'sslkac') {
      e.stopPropagation();
      svLkSet({ [id === 'sslkg' ? 'g' : 'ac']: e.target.value });
    } else if (id === 'sslkif') {
      e.stopPropagation();
      const f = e.target.files[0];
      e.target.value = '';
      if (f) svLkImg(f);
    }
  },
  true
);
async function svLkImg(f) {
  const L = svLvl(svD());
  if (L < 2) return;
  if (f.type === 'image/gif' && L >= 3 && f.size <= 180000) {
    const u = await new Promise(ok => {
      const r = new FileReader();
      r.onload = () => ok(r.result);
      r.readAsDataURL(f);
    });
    svLkSet({ img: u, own: 1 });
    return;
  }
  const u = URL.createObjectURL(f),
    im = new Image();
  try {
    await new Promise((ok, no) => {
      im.onload = ok;
      im.onerror = no;
      im.src = u;
    });
    const W = 720,
      H = 240,
      c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const x = c.getContext('2d'),
      s = Math.max(W / im.width, H / im.height);
    x.drawImage(im, (W - im.width * s) / 2, (H - im.height * s) / 2, im.width * s, im.height * s);
    let q = 0.82,
      d = c.toDataURL('image/jpeg', q);
    while (d.length > 160000 && q > 0.35) {
      q -= 0.1;
      d = c.toDataURL('image/jpeg', q);
    }
    svLkSet({ img: d, own: 1 });
  } catch (e) {
    toast(tr('Couldn’t open this picture'));
  } finally {
    URL.revokeObjectURL(u);
  }
}
/* #рисунки Voxelify Classic: начальный экран, кот на пустых экранах, наклейки с котом, значки статусов */
{
  const sp = $('vxsp');
  if (sp) {
    const go = () => {
      if (sp.classList.contains('out')) return;
      sp.classList.add('out');
      setTimeout(() => sp.remove(), 520);
    };
    setTimeout(go, Math.max(0, 900 - performance.now()));
    sp.addEventListener('pointerdown', go);
  }
}
/* на пустых экранах картинка кота; какая — зависит от надписи. Где надписи одинаковые, картинка указана прямо в разметке: data-vxm (mail, bench, house, broken) */
const VXM = {
  cable: ['No internet', 'Recommendations need the internet. Your library works offline.'],
  search: ['Nothing found.'],
  box: [
    'Nothing here yet.',
    'No albums yet. Tap “New album”, then add tracks from a track’s menu.',
    'This album is empty. Open a track’s menu and choose “Add to album”.',
    'Tap ♥ on a track to add it to favorites.'
  ]
};
function vxmKind(el) {
  if (el.matches('.chemp,.ntemp')) return 'sleep';
  if (el.querySelector('#emptyadd')) return 'box';
  const t = el.textContent.trim();
  for (const k in VXM) if (VXM[k].some(x => tr(x) === t)) return k;
  return '';
}
function vxmScan() {
  vxmQ = 0;
  document.querySelectorAll('.empty:not([data-vxm]),.chemp:not([data-vxm]),.ntemp:not([data-vxm])').forEach(el => {
    el.dataset.vxm = vxmKind(el);
  });
}
let vxmQ = 0;
new MutationObserver(() => {
  if (!vxmQ) vxmQ = requestAnimationFrame(vxmScan);
}).observe(document.body, { childList: true, subtree: true });
vxmScan();
/* наклейки с котом: бесплатны для всех, в чатах и профиле */
const VXST = [
    'jump',
    'cry',
    'sleep',
    'watch',
    'tangled',
    'shrug',
    'wave',
    'hug-heart',
    'wink',
    'shocked',
    'rolling-laugh',
    'shy',
    'dj',
    'hoodie',
    'vinyl',
    'keys',
    'sing',
    'drums',
    'map',
    'snowflake',
    'pumpkin',
    'birthday',
    'sakura',
    'crown',
    'note',
    'like',
    'popcorn',
    'coffee',
    'gaming',
    'vibe',
    'facepalm',
    'gift',
    'party',
    'typing',
    'guitar',
    'sax',
    'boombox',
    'selfie',
    'pizza',
    'trophy',
    'late',
    'waiting',
    'hug',
    'newyear',
    'fireworks',
    'snowman',
    'valentine',
    'flowers',
    'beach',
    'school',
    'umbrella',
    'ghost'
  ],
  VXEM = [
    'happy',
    'cry',
    'sleepy',
    'angry',
    'dizzy',
    'starstruck',
    'love',
    'surprised',
    'cool',
    'wink',
    'laugh',
    'sweat',
    'blush',
    'point-up',
    'thinking',
    'question',
    'singing',
    'smug',
    'neutral',
    'tongue',
    'sad',
    'nervous',
    'dead',
    'partyhat',
    'shh',
    'pleading',
    'evil',
    'yawn',
    'tears',
    'musiceyes',
    'stareyes',
    'fire',
    'glitch',
    'sick',
    'frozen',
    'suspicious',
    'iheart',
    'iflame',
    'ivinyl',
    'iheadphones',
    'inotes',
    'istar',
    'ibolt',
    'icrown',
    'ipaw'
  ],
  /* наклейки статусов: имя рисунка — статус, от которого они открыты */
  VXDN = {
    king: 'vip',
    coins: 'vip',
    car: 'vip',
    diamond: 'prem',
    knight: 'prem',
    unicorn: 'prem',
    angel: 'leg',
    throne: 'leg',
    wizard: 'leg'
  },
  STKT = {};
VXST.forEach(k => {
  STKR['vx_' + k] = S48(`<image href="art/s/${k}.png" width="48" height="48" preserveAspectRatio="xMidYMid meet"/>`);
  STKFREE.push('vx_' + k);
});
for (const k in VXDN) {
  STKR['vx_' + k] = S48(`<image href="art/s/${k}.png" width="48" height="48" preserveAspectRatio="xMidYMid meet"/>`);
  STKT['vx_' + k] = ['', VXDN[k]];
}
VXEM.forEach(k => {
  STKR['vxh_' + k] = S48(`<image href="art/e/${k}.png" width="48" height="48" preserveAspectRatio="xMidYMid meet"/>`);
  STKFREE.push('vxh_' + k);
});
/* значки статусов: корона (VIP), кристалл (Premium), крылатая корона (Legend) */
/* #групповой чат держит место: после любой перерисовки (голос, галочка, новое сообщение) верхнее сообщение там же */
function svAnc(L) {
  const top = L.getBoundingClientRect().top;
  for (const el of L.querySelectorAll(':scope>[data-m]')) {
    const r = el.getBoundingClientRect();
    if (r.bottom > top + 1) return { id: el.dataset.m, y: r.top - top };
  }
  return null;
}
/* запомнить место в ленте, чтобы она не прыгнула */
function svMsgsPlace() {
  const L = $('svl');
  let a = null,
    end = false;
  if (L && SV.cid && L._c === SV.cid && L.clientHeight && !SV.jump) {
    end = L.scrollHeight - L.scrollTop - L.clientHeight < 140;
    if (!end) a = svAnc(L);
  }
  return { L, a, end };
}
/* вернуться на это место */
function svMsgsPlaceBack(L, a, end) {
  if (a) {
    const el = L.querySelector(`:scope>[data-m="${CSS.escape(a.id)}"]`);
    if (el) {
      const d = el.getBoundingClientRect().top - L.getBoundingClientRect().top - a.y;
      if (Math.abs(d) > 1) L.scrollTop += d;
    }
  } else if (end) L.scrollTop = L.scrollHeight;
}
