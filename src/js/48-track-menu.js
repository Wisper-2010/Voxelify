/* ─── Стрелки, установка, движение поверх фона ─── */

/* #основатель может носить у имени сколько угодно значков */
const eqMax = (m, own) => ((own ? isFounder() : !!(m && m.role === 'owner')) ? 40 : 3);
function eqOf(d, m, own) {
  m = m || {};
  const sp = Object.keys(SPB)
      .filter(k => spHas(m, k))
      .map(k => 's:' + k),
    ok = x =>
      typeof x === 'string' &&
      (x.startsWith('s:')
        ? sp.includes(x)
        : x.startsWith('b:') && BADGES.some(b => 'b:' + b[0] === x) && (!own || badgeOn(x.slice(2))));
  return (d && Array.isArray(d.eq) ? [...new Set(d.eq)].filter(ok) : sp).slice(0, eqMax(m, own));
}
function eqTog(id) {
  const m = myMod(),
    on = eqOf(prof, m, true),
    i = on.indexOf(id);
  if (i >= 0) on.splice(i, 1);
  else {
    if (on.length >= eqMax(m, true)) {
      toast(tr('Only 3 badges fit. Take one off first.'));
      return;
    }
    on.push(id);
  }
  prof.eq = on;
  profSave();
  profDraw();
  togProfPush();
}

/* #стрелки: ← → 10 секунд назад и вперёд (с Shift 5), ↑ ↓ скорость (с Shift шаг больше). И когда в фокусе ползунок плеера */
addEventListener(
  'keydown',
  e => {
    const k = e.code;
    if (!/^Arrow(Left|Right|Up|Down)$/.test(k) || e.ctrlKey || e.metaKey || e.altKey || cmOpen || !$('wr').hidden) return;
    const tg = e.target;
    if (
      tg &&
      (tg.isContentEditable ||
        /^(TEXTAREA|SELECT)$/.test(tg.tagName) ||
        (tg.tagName === 'INPUT' && (tg.type !== 'range' || tg.closest('.sheet,[role=dialog],#set,#eqd'))))
    )
      return;
    if (tg && tg.closest && tg.closest('[role=menu],[role=listbox],[role=tablist],#wr,#vxsp')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (k === 'ArrowRight' || k === 'ArrowLeft') {
      skipBy((k === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 5 : 10));
      return;
    }
    const st = e.shiftKey ? 0.25 : 0.05;
    setSpeed(Math.round((speed + (k === 'ArrowUp' ? st : -st)) * 100) / 100);
    toast(tr('Playback speed') + ': ' + fmtSp(speed));
  },
  true
);
{
  const r = KEYS.find(x => x[0] === '↑ ↓');
  if (r) r[1] = 'Playback speed';
}
/* #Настройки → Приложение: кнопка установки есть всегда. Где браузер умеет сам — спрашивает сразу, в других короткая подсказка. Внутри установленного приложения так и написано */
{
  const ua = navigator.userAgent,
    fld = $('appfld'),
    btn = $('inst'),
    hint = $('ioshint');
  const how = () =>
    isIOS
      ? 'On iPhone: tap Share, then “Add to Home Screen”.'
      : /Firefox\//.test(ua)
        ? 'Firefox can’t install sites as apps. Open Voxelify in Chrome or Edge and press this button there.'
        : /SamsungBrowser\//.test(ua)
          ? 'Samsung Internet: open the menu ≡ → “Add page to” → “Home screen”.'
          : /Android|Mobi/i.test(ua)
            ? 'Open the browser menu (⋮) and choose “Install app” or “Add to Home screen”.'
            : /YaBrowser\//.test(ua)
              ? 'Yandex Browser: open the menu ≡ → “Install Voxelify”, or click the install icon in the address bar.'
              : /OPR\//.test(ua)
                ? 'Opera can’t install sites as apps on a computer. Open Voxelify in Chrome or Edge and press this button there.'
                : /Edg\//.test(ua)
                  ? 'Edge: open the menu ⋯ → “Apps” → “Install this site as an app”.'
                  : /Safari\//.test(ua) && !/Chrome|Chromium/.test(ua)
                    ? 'In Safari: File → Add to Dock.'
                    : 'Chrome: click the install icon at the right of the address bar, or open the menu ⋮ → “Cast, save and share” → “Install page as app”.';
  const hasPwa = !isIOS && !/Firefox\/|OPR\//.test(ua) && !(/Safari\//.test(ua) && !/Chrome|Chromium/.test(ua));
  let done = false;
  /* установлено (из браузера или программа): видно «✓ Установлено»; на компьютере приложение из браузера предлагает и программу */
  const DESKU = 'https://github.com/Wisper-2010/Voxelify/releases/latest',
    deskGo = () => window.open(DESKU, '_blank', 'noopener');
  const deskOffer = () => {
    if (window.vxDesk || /Android|Mobi|iPhone|iPad/i.test(ua) || isIOS || $('deskget')) return;
    const g = document.createElement('button');
    g.id = 'deskget';
    g.className = 'tg';
    g.textContent = tr('Desktop program');
    g.title = tr('Tray, mini player and start with the computer');
    g.onclick = () => {
      if (!/Windows/.test(ua)) {
        deskGo();
        return;
      }
      if (!$('deskd')) {
        vxDlg(
          'deskd',
          'Desktop program',
          `<p>${esc(tr('Windows may say “Unknown publisher”: the program has no paid signature yet. Press “More info”, then “Run anyway”.'))}</p><div class="rb"><button class="tgbig" id="deskgo">${esc(tr('Download'))}</button></div>`
        );
        $('deskgo').onclick = () => {
          vxHide('deskd');
          deskGo();
        };
      }
      showAnim($('deskd'));
    };
    btn.after(g);
  };
  const apkOffer = () => {
    if (window.vxDesk || standalone || !/Android/i.test(ua) || $('apkget')) return;
    const g = document.createElement('a');
    g.id = 'apkget';
    g.className = 'tg';
    g.href = 'app/Voxelify.apk';
    g.download = 'Voxelify.apk';
    g.textContent = tr('Download') + ' APK';
    g.style.cssText = 'display:inline-flex;align-items:center;text-decoration:none;padding:8px 14px';
    btn.after(g);
  };
  function instUi() {
    fld.hidden = false;
    apkOffer();
    deskOffer();
    if (standalone || done || window.vxDesk) {
      btn.hidden = false;
      btn.disabled = true;
      btn.classList.add('instd');
      btn.textContent = '✓ ' + tr('Installed');
      hint.textContent =
        tr('Voxelify is installed on this device.') +
        (standalone ? '' : ' ' + tr('Open it from the Start menu, the Dock or your list of apps.'));
      hint.hidden = false;
      return;
    }
    btn.hidden = false;
    if (!dip && !hint.dataset.shown) hint.hidden = true;
  }
  btn.onclick = async () => {
    if (dip) {
      const d = dip;
      dip = null;
      d.prompt();
      try {
        const c = await d.userChoice;
        if (c && c.outcome === 'accepted') done = true;
      } catch (e) {}
      instUi();
      return;
    }
    hint.textContent =
      tr(how()) +
      (hasPwa && !/Android|Mobi/i.test(ua)
        ? ' ' +
          tr(
            'If Voxelify is already installed, the browser shows “Open in app” instead — look for it in the Start menu or among your apps.'
          )
        : '');
    hint.hidden = false;
    hint.dataset.shown = '1';
  };
  addEventListener('beforeinstallprompt', () => setTimeout(instUi, 0));
  addEventListener('appinstalled', () => {
    done = true;
    setTimeout(instUi, 0);
  });
  if (navigator.getInstalledRelatedApps)
    navigator
      .getInstalledRelatedApps()
      .then(a => {
        if (a && a.length && !dip) {
          done = true;
          instUi();
        }
      })
      .catch(() => {});
  instUi();
}
/* #фоны оживают: поверх картинки свое лёгкое движение (звёзды, дождь, лепестки, снег, пузыри, светлячки…). Один маленький холст, около 30 кадров в секунду; стоит, когда приложение скрыто, при экономии заряда или уменьшенном движении. Настройки → Анимация фона выключает */
{
  const cv = document.createElement('canvas');
  cv.id = 'vxfx';
  cv.setAttribute('aria-hidden', 'true');
  const g = cv.getContext('2d');
  const FOG = {
    city: 'rgba(196,160,255,.2)',
    synth: 'rgba(244,114,182,.14)',
    forest: 'rgba(190,242,200,.15)',
    snow: 'rgba(255,255,255,.2)',
    isles: 'rgba(255,220,250,.18)',
    sakura: 'rgba(255,200,230,.15)',
    room: 'rgba(253,231,199,.09)'
  };
  const KIND = {
    city: 'stars',
    synth: 'stars',
    space: 'space',
    snow: 'snow',
    cyber: 'rain',
    matrix: 'code',
    sakura: 'petals',
    ocean: 'bubbles',
    forest: 'flies',
    isles: 'motes',
    room: 'dust',
    arcade: 'arcade'
  };
  /* что летит сейчас. На своей картинке — движение её темы; на своём видео и на нарисованных фонах его не добавляем, они и так движутся.
     Снег не идёт дважды, если уже включено «Зимнее настроение» */
  const kindNow = () => {
    const o = (OWNL || []).find(x => x.id === cfg.vbg),
      k = KIND[cfg.vbg] || (o && o.kind === 'image' && thNow() ? THEMES[thNow()].fx : '');
    return k === 'snow' && snowOn ? '' : k;
  };
  const GL = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン01';
  let W = 0,
    H = 0,
    D = 1,
    P = [],
    K = '',
    raf = 0,
    last = 0,
    T = 0,
    next = 0,
    fl = 0,
    Z = 1.5;
  const R = (a, b) => a + Math.random() * (b - a),
    pick = s => s[(Math.random() * s.length) | 0];
  const on = () =>
    cfg.vbganim !== false &&
    !!cfg.vbg &&
    !!kindNow() &&
    !document.hidden &&
    !(typeof SAVER !== 'undefined' && SAVER) &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches;
  function size() {
    D = Math.min(2, devicePixelRatio || 1);
    W = innerWidth;
    H = innerHeight;
    cv.width = Math.round(W * D);
    cv.height = Math.round(H * D);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    Z = Math.max(1.5, Math.min(3, Math.min(W, H) / 330));
  }
  const N = (per, max) => Math.min(max, Math.round((W * H) / per));
  function spawn(k, init) {
    switch (k) {
      case 'stars':
      case 'space':
        return { x: R(0, W), y: R(0, H * (k === 'space' ? 1 : 0.42)), s: R(1, 2.6) | 0 || 1, ph: R(0, 6.3), sp: R(0.8, 2.4) };
      case 'snow':
        return { x: R(0, W), y: init ? R(0, H) : R(-20, -4), s: R(1.5, 3.5) | 0, v: R(25, 60), ph: R(0, 6.3) };
      case 'rain':
        return { x: R(-H * 0.2, W), y: init ? R(0, H) : R(-60, -10), l: R(10, 22), v: R(650, 900) };
      case 'code':
        return {
          x: (R(0, W / 22) | 0) * 22 + 4,
          y: init ? R(-H, H) : R(-H * 0.6, -20),
          v: R(60, 140),
          n: R(6, 16) | 0,
          c: [...Array(16)].map(() => pick(GL))
        };
      case 'petals':
        return {
          x: R(-40, W),
          y: init ? R(0, H) : R(-30, -6),
          s: R(3, 6),
          v: R(30, 70),
          vx: R(10, 40),
          a: R(0, 6.3),
          va: R(-2, 2),
          ph: R(0, 6.3),
          c: pick(['#f9a8d4', '#f0abfc', '#fbcfe8', '#e879f9'])
        };
      case 'bubbles':
        return { x: R(0, W), y: init ? R(0, H) : H + R(4, 40), r: R(1.5, 5), v: R(20, 55), ph: R(0, 6.3) };
      case 'flies':
        return { x: R(0, W), y: R(H * 0.2, H), vx: R(-15, 15), vy: R(-10, 10), ph: R(0, 6.3), sp: R(1, 2.5) };
      case 'motes':
        return {
          x: R(0, W),
          y: init ? R(0, H) : H + 5,
          v: R(6, 18),
          vx: R(-6, 10),
          s: R(1, 2.5),
          ph: R(0, 6.3),
          c: pick(['#fbcfe8', '#e9d5ff', '#ffffff'])
        };
      case 'dust':
        return { x: R(0, W), y: R(0, H), vx: R(-5, 5), vy: R(-6, 3), s: R(1, 2), ph: R(0, 6.3) };
      case 'arcade':
        return {
          x: R(0, W),
          y: init ? R(0, H) : H + 5,
          v: R(15, 40),
          s: R(2, 4) | 0,
          ph: R(0, 6.3),
          c: pick(['#f472b6', '#22d3ee', '#a78bfa'])
        };
    }
  }
  function count(k) {
    return {
      stars: N(9000, 160),
      space: N(7000, 220),
      snow: N(6000, 220),
      rain: N(5000, 260),
      code: N(30000, 40),
      petals: N(22000, 60),
      bubbles: N(16000, 80),
      flies: N(30000, 40),
      motes: N(14000, 90),
      dust: N(16000, 70),
      arcade: N(18000, 70)
    }[k];
  }
  function reset() {
    K = kindNow() || '';
    P = [];
    if (!K) return;
    const n = count(K);
    for (let i = 0; i < n; i++) P.push(spawn(K, true));
    next = T + R(2, 6);
  }
  const sq = (x, y, s, c, a) => {
    s = Math.max(1, Math.round(s * Z));
    g.globalAlpha = Math.min(1, a * 1.3);
    g.fillStyle = c;
    g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
  };
  function step(dt) {
    g.setTransform(D, 0, 0, D, 0, 0);
    g.clearRect(0, 0, W, H);
    g.globalAlpha = 1;
    for (const p of P) {
      switch (K) {
        case 'stars':
        case 'space':
          sq(p.x, p.y, p.s, '#f3e8ff', 0.25 + 0.6 * (0.5 + 0.5 * Math.sin(T * p.sp + p.ph)));
          break;
        case 'snow':
          p.y += p.v * dt;
          p.x += Math.sin(T * 0.8 + p.ph) * 12 * dt;
          if (p.y > H + 5) Object.assign(p, spawn(K));
          sq(p.x, p.y, p.s, '#ffffff', 0.75);
          break;
        case 'rain':
          p.y += p.v * dt;
          p.x += p.v * 0.18 * dt;
          if (p.y > H) Object.assign(p, spawn(K));
          g.globalAlpha = 0.4;
          g.strokeStyle = '#d8c8ff';
          g.lineWidth = Z * 0.8;
          g.beginPath();
          g.moveTo(p.x, p.y);
          g.lineTo(p.x - p.l * Z * 0.18, p.y - p.l * Z);
          g.stroke();
          break;
        case 'code':
          p.y += p.v * dt;
          if (p.y - p.n * 18 > H) Object.assign(p, spawn(K));
          g.font = 'bold ' + Math.round(10 * Z) + 'px monospace';
          for (let i = 0; i < p.n; i++) {
            if (Math.random() < 0.02) p.c[i] = pick(GL);
            g.globalAlpha = i ? 0.32 * (1 - i / p.n) : 0.7;
            g.fillStyle = i ? '#a855f7' : '#f5d0fe';
            g.fillText(p.c[i], p.x, p.y - i * 18);
          }
          break;
        case 'petals':
          p.y += p.v * dt;
          p.x += (p.vx + Math.sin(T * 1.3 + p.ph) * 25) * dt;
          p.a += p.va * dt;
          if (p.y > H + 10 || p.x > W + 20) Object.assign(p, spawn(K));
          g.save();
          g.translate(p.x, p.y);
          g.rotate(p.a);
          g.globalAlpha = 0.85;
          g.fillStyle = p.c;
          g.fillRect((-p.s * Z) / 2, (-p.s * Z) / 4, p.s * Z, (p.s * Z) / 2);
          g.restore();
          break;
        case 'bubbles':
          p.y -= p.v * dt;
          p.x += Math.sin(T * 2 + p.ph) * 8 * dt;
          if (p.y < -10) Object.assign(p, spawn(K));
          g.globalAlpha = 0.5;
          g.strokeStyle = '#c4b5fd';
          g.lineWidth = 1;
          g.beginPath();
          g.arc(p.x, p.y, p.r * Z, 0, 6.3);
          g.stroke();
          sq(p.x - p.r * 0.4, p.y - p.r * 0.5, 1, '#ffffff', 0.7);
          break;
        case 'flies':
          p.vx += R(-20, 20) * dt;
          p.vy += R(-20, 20) * dt;
          p.vx *= 0.98;
          p.vy *= 0.98;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.x < -10) p.x = W + 5;
          if (p.x > W + 10) p.x = -5;
          if (p.y < H * 0.1) p.vy += 5 * dt;
          if (p.y > H + 10) p.y = H * 0.3;
          {
            const a = 0.5 + 0.5 * Math.sin(T * p.sp + p.ph);
            sq(p.x - 3, p.y - 3, 7, '#fde68a', 0.12 * a);
            sq(p.x - 1, p.y - 1, 3, '#fef9c3', 0.9 * a);
          }
          break;
        case 'motes':
          p.y -= p.v * dt;
          p.x += p.vx * dt;
          if (p.y < -5 || p.x > W + 5) Object.assign(p, spawn(K));
          sq(p.x, p.y, p.s | 0 || 1, p.c, 0.3 + 0.4 * (0.5 + 0.5 * Math.sin(T * 1.5 + p.ph)));
          break;
        case 'dust':
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) Object.assign(p, spawn(K));
          sq(p.x, p.y, p.s | 0 || 1, '#fde7c7', 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(T + p.ph)));
          break;
        case 'arcade':
          p.y -= p.v * dt;
          if (p.y < -5) Object.assign(p, spawn(K));
          sq(p.x, p.y, p.s, p.c, 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(T * 3 + p.ph)));
          break;
      }
    }
    /* дополнения: комета в космосе и над дорогой, лучи под водой, мигание неона в зале автоматов */
    if ((K === 'space' || K === 'stars') && T > next) {
      next = T + R(5, 11);
      P.cm = { x: R(W * 0.4, W + 50), y: R(-20, H * 0.25), t: 0 };
    }
    const cm = P.cm;
    if (cm) {
      cm.t += dt;
      const x = cm.x - cm.t * 520,
        y = cm.y + cm.t * 260,
        gr = g.createLinearGradient(x, y, x + 90, y - 45);
      gr.addColorStop(0, 'rgba(255,255,255,.9)');
      gr.addColorStop(1, 'rgba(168,85,247,0)');
      g.globalAlpha = Math.max(0, 1 - cm.t / 1.4);
      g.strokeStyle = gr;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 90, y - 45);
      g.stroke();
      if (cm.t > 1.4) P.cm = null;
    }
    if (K === 'bubbles')
      for (let i = 0; i < 3; i++) {
        const x = W * (0.3 + i * 0.2) + Math.sin(T * 0.3 + i) * W * 0.04,
          gr = g.createLinearGradient(0, 0, 0, H * 0.8);
        gr.addColorStop(0, 'rgba(196,181,253,.10)');
        gr.addColorStop(1, 'rgba(196,181,253,0)');
        g.globalAlpha = 0.6 + 0.4 * Math.sin(T * 0.7 + i * 2);
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(x - 20, 0);
        g.lineTo(x + 20, 0);
        g.lineTo(x + 90, H * 0.8);
        g.lineTo(x - 10, H * 0.8);
        g.fill();
      }
    if (K === 'arcade') {
      if (Math.random() < 0.004) fl = 1;
      if (fl > 0) {
        fl = Math.max(0, fl - dt * 3);
        g.globalAlpha = fl * 0.08;
        g.fillStyle = '#f0abfc';
        g.fillRect(0, 0, W, H);
      }
    }
    {
      const c = FOG[cfg.vbg];
      if (c)
        for (let i = 0; i < 5; i++) {
          const w = W * 0.6,
            x = ((T * (9 + i * 4) + i * W * 0.41) % (W + w * 2)) - w,
            y = H * (0.56 + 0.1 * (i % 3)) + Math.sin(T * 0.25 + i) * 14,
            gr = g.createRadialGradient(x, y, 0, x, y, w * 0.5);
          gr.addColorStop(0, c);
          gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.globalAlpha = 1;
          g.fillStyle = gr;
          g.save();
          g.translate(x, y);
          g.scale(1, 0.3);
          g.translate(-x, -y);
          g.beginPath();
          g.arc(x, y, w * 0.5, 0, 6.3);
          g.fill();
          g.restore();
        }
    }
    g.globalAlpha = 1;
  }
  function vfxLoop(now) {
    raf = 0;
    if (!on()) {
      g.clearRect(0, 0, cv.width, cv.height);
      return;
    }
    raf = requestAnimationFrame(vfxLoop);
    if (now - last < 32) return;
    const dt = Math.min(0.1, (now - last) / 1000 || 0.03);
    last = now;
    T += dt;
    step(dt);
  }
  function vfxSet() {
    const bg = $('vxbg');
    if (bg && cv.previousElementSibling !== bg) bg.after(cv);
    cv.hidden = !on();
    if (bg) bg.classList.toggle('vkb', on());
    if (kindNow() !== K || !P.length) {
      size();
      reset();
    }
    if (on() && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(vfxLoop);
    }
    if (!on()) g.clearRect(0, 0, cv.width, cv.height);
  }
  window.vfxSet = vfxSet;
  addEventListener('resize', () => {
    size();
    reset();
  });
  document.addEventListener('visibilitychange', vfxSet);
  window.vwApply = (f =>
    function () {
      const r = f.apply(this, arguments);
      vfxSet();
      return r;
    })(window.vwApply);
  /* выключатель под выбором фона */
  const at = $('vwfld');
  if (at && !$('vwafld'))
    at.insertAdjacentHTML(
      'afterend',
      `<div class="fld" id="vwafld"><span>${esc(tr('Background animation'))}</span><div class="seg" id="vwaseg"><button data-v="1">${esc(tr('On'))}</button><button data-v="0">${esc(tr('Off'))}</button></div></div>`
    );
  const segUi = () => {
    const s = $('vwaseg');
    if (s)
      s.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === (cfg.vbganim === false ? '0' : '1')));
  };
  window.vwApply = (f =>
    function () {
      const r = f.apply(this, arguments);
      segUi();
      return r;
    })(window.vwApply);
  $('vwaseg').addEventListener('click', e => {
    const b = e.target.closest('button[data-v]');
    if (!b) return;
    cfg.vbganim = b.dataset.v === '1';
    persist();
    segUi();
    vfxSet();
  });
  segUi();
  vfxSet();
}

/* #цвет карточки профиля (Внешность → Цвет карточки): любой, первым предложен синий; «Авто» — как раньше */
const CBG_BLUE = '#2563eb',
  cbgOk = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '');
function cbgPaint(card, d) {
  if (!card) return;
  const c = cbgOk(d && d.cbg);
  card.classList.toggle('cbg', !!c);
  if (c) card.style.setProperty('--cbg', c);
  else card.style.removeProperty('--cbg');
}
{
  const f = $('pfsw') && $('pfsw').closest('.fld');
  if (f && !$('pfcbg'))
    f.insertAdjacentHTML(
      'afterend',
      `<div class="fld" id="pfcbg"><span>${esc(tr('Card color'))}</span><div class="sws"><div id="pfcbsw"></div><button class="cdot" id="pfcbp" aria-label="${esc(tr('Custom color'))}"></button></div></div>`
    );
}
function cbgSw() {
  const s = $('pfcbsw');
  if (!s) return;
  const c = (cbgOk(prof.cbg) || '').toLowerCase(),
    L = [CBG_BLUE, ...PCOL.filter(x => x !== CBG_BLUE)];
  s.innerHTML =
    `<button class="dot cbgauto${c ? '' : ' on'}" data-cb="" aria-label="${esc(tr('Auto'))}" title="${esc(tr('Auto'))}"></button>` +
    L.map(
      x => `<button class="dot${x === c ? ' on' : ''}" data-cb="${x}" style="background:${x}" aria-label="${x}"></button>`
    ).join('');
  $('pfcbp').style.setProperty('--c', c || CBG_BLUE);
}
const cbgSet = c => {
  prof.cbg = cbgOk(c);
  profSave();
  profDraw();
  if (typeof mebUpd === 'function') mebUpd();
  if (typeof togProfPush === 'function') togProfPush();
};
$('pfcbsw').addEventListener('click', e => {
  const b = e.target.closest('[data-cb]');
  if (b) cbgSet(b.dataset.cb);
});
$('pfcbp').onclick = () => {
  const p = prof.cbg;
  pickColor(cbgOk(prof.cbg) || CBG_BLUE, {
    live: c => cbgPaint($('pcard'), { cbg: c }),
    ok: c => cbgSet(c),
    cancel: () => {
      prof.cbg = p;
      profDraw();
    }
  });
};
if (typeof PS_LOOK !== 'undefined' && !PS_LOOK.includes('cbg')) PS_LOOK.push('cbg');

/* #большие рамки всегда внутри карточки: если рамка вылезает, аватар сдвигается ровно настолько, сколько нужно. Видимая часть каждой рамки измеряется один раз (прозрачные края не в счёт) */
const FRBOX = {};
function frBox(url) {
  if (FRBOX[url] !== undefined) return FRBOX[url];
  FRBOX[url] = null;
  const im = new Image();
  im.onload = () => {
    try {
      const s = 64,
        c = document.createElement('canvas');
      c.width = c.height = s;
      const x = c.getContext('2d');
      x.drawImage(im, 0, 0, s, s);
      const d = x.getImageData(0, 0, s, s).data;
      let l = s,
        r = -1,
        t = s,
        b = -1;
      for (let y = 0; y < s; y++)
        for (let i = 0; i < s; i++)
          if (d[(y * s + i) * 4 + 3] > 40) {
            if (i < l) l = i;
            if (i > r) r = i;
            if (y < t) t = y;
            if (y > b) b = y;
          }
      FRBOX[url] = r < 0 ? { l: 0, r: 1, t: 0, b: 1 } : { l: l / s, r: (r + 1) / s, t: t / s, b: (b + 1) / s };
      frFitAll();
    } catch (e) {
      FRBOX[url] = { l: 0, r: 1, t: 0, b: 1 };
    }
  };
  im.src = url;
  return null;
}
/* рамка не помещается — аватар уменьшается вместе с ней вокруг своего центра, место у него то же */
function frFit(card) {
  const f = card && card.querySelector('.pcin>.avf');
  if (!f) return;
  f.style.marginInlineStart = '';
  f.style.marginTop = '';
  f.style.transform = '';
  f.style.transformOrigin = '';
  const cs = getComputedStyle(f),
    k = parseFloat(cs.getPropertyValue('--k')),
    cx = parseFloat(cs.getPropertyValue('--cx')),
    cy = parseFloat(cs.getPropertyValue('--cy')),
    u = (cs.getPropertyValue('--fi').match(/url\(["']?([^"')]+)/) || [])[1];
  if (!(k > 0) || !u) return;
  const bx = frBox(u);
  if (!bx) return;
  const fr = f.getBoundingClientRect(),
    cr = card.getBoundingClientRect(),
    w = fr.width;
  if (!w) return;
  const mx = fr.left + w / 2 - cr.left,
    my = fr.top + w / 2 - cr.top,
    mr = cr.right - (fr.left + w / 2),
    L = k * w * (cx - bx.l),
    Tp = k * w * (cy - bx.t),
    Rt = k * w * (bx.r - cx);
  const s = Math.min(1, (mx - 4) / L, (my - 4) / Tp, (mr - 4) / Rt);
  if (s < 1) {
    f.style.transformOrigin = '50% 50%';
    f.style.transform = `scale(${Math.max(0.5, s).toFixed(3)})`;
  }
}
function frFitAll() {
  setTimeout(() => document.querySelectorAll('.pcard').forEach(frFit), 0);
}
addEventListener('resize', frFitAll);
frFitAll();
/* #чат сервера: автор не из списка участников (вышел или дальше первых 200) показывался как «…». Теперь такие ищутся один раз отдельно, и чат рисуется заново с именем и аватаром */
{
  const asked = new Set();
  const who = () => {
    const L = [...new Set((SV.msgs || []).map(m => m && m.from).concat((SV.pins || []).map(m => m && m.from)))]
      .filter(u => u && typeof u === 'string' && !(SV.us && SV.us[u]) && !asked.has(u))
      .slice(0, 40);
    if (!L.length) return;
    L.forEach(u => asked.add(u));
    const s = SV.sid,
      c = SV.cid;
    Promise.all(
      L.map(async u => {
        let d = null;
        try {
          d = await userGet(u);
        } catch (e) {
          asked.delete(u);
          return;
        }
        SV.us = SV.us || {};
        SV.us[u] = d || { handle: '?', name: tr('Deleted profile') };
      })
    ).then(() => {
      if (SV.sid === s && SV.cid === c) {
        svMsgs();
        if (SV.pane) svPane();
      }
    });
  };
  svMsgs = (f =>
    function () {
      const r = f.apply(this, arguments);
      who();
      return r;
    })(svMsgs);
}
