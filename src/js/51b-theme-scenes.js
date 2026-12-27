/* ─── Нарисованные фоны тем: сакура, зима, Новый год, Хэллоуин, закат, океан, лес ─── */
/* ================= #фоны тем. Сцены устроены так же, как в файле 51, и берут оттуда кисти (VXK). Какая сцена у какой темы — поле sc в THEMES (файл 03) ================= */
{
  const { TAU, cl, R, lin, hlin, rad, lay, put, glow, blob, poly, mkStars, drawStars, ridge, fillRidge, palm, reflect } = VXK,
    { SAK, mkTufts, bough, drawBough, daySky, cirrus, mkPetals, drawPetals, sway } = VXK,
    SC = VXSC,
    OX = 40; // запас слоя по бокам: слои ходят вслед за мышью

  /* ---------- общие кисти ---------- */
  /* слой шире экрана; рисуем в обычных координатах */
  const wide = (w, h, fn) => {
    const o = lay(w + OX * 2, h),
      q = o.getContext('2d');
    q.translate(OX, 0);
    fn(q);
    return o;
  };
  /* положить такой слой; p — на сколько точек он ходит за мышью */
  const lput = (c, o, E, p) => put(c, o, -OX - E.px * p, -E.py * p * 0.25);
  /* холмы от края до края; возвращает высоту земли в точке x */
  const hills = (q, w, h, base, amp, rnd, stops, shape, det) => {
    const P = ridge(w + OX * 2, h * base, h * amp, rnd, shape, det).map(([x, y]) => [x - OX, y]);
    fillRidge(q, P, h + 2);
    q.fillStyle = lin(q, h * (base - amp), h * Math.min(1, base + 0.12), stops);
    q.fill();
    const st = P[1][0] - P[0][0];
    return x => P[cl(Math.round((x - P[0][0]) / st), 0, P.length - 1)][1];
  };
  /* луна с пятнами */
  const moon = (r, c0, c1, spot, rnd) => {
    const o = lay(r * 2 + 4, r * 2 + 4),
      q = o.getContext('2d');
    q.translate(r + 2, r + 2);
    q.beginPath();
    q.arc(0, 0, r, 0, TAU);
    q.clip();
    q.fillStyle = rad(q, -r * 0.3, -r * 0.3, r * 1.7, [
      [0, c0],
      [1, c1]
    ]);
    q.fillRect(-r, -r, r * 2, r * 2);
    for (let i = 0; i < 26; i++) {
      const a = rnd() * TAU,
        d = Math.sqrt(rnd()) * r,
        s = r * (0.05 + rnd() * rnd() * 0.3);
      q.fillStyle = rad(q, Math.cos(a) * d, Math.sin(a) * d, s, [
        [0, spot],
        [0.7, spot],
        [1, 'rgba(0,0,0,0)']
      ]);
      q.fillRect(-r, -r, r * 2, r * 2);
    }
    return o;
  };
  /* ель ярусами, на каждом лежит снег (snow = '' — без снега) */
  const spruce = (q, x, y, hh, col, dark, snow, rnd) => {
    const n = 8,
      T = [];
    q.fillStyle = '#1c1216';
    q.fillRect(x - hh * 0.022, y - hh * 0.12, hh * 0.044, hh * 0.13);
    for (let k = n; k >= 1; k--) {
      const f = k / n,
        yb = y - hh * 0.07 - hh * 0.8 * (1 - f),
        yt = yb - hh * (0.14 + 0.1 * f),
        ww = hh * 0.27 * (0.16 + 0.84 * f) * (0.93 + rnd() * 0.14),
        m = 5 + Math.round(f * 5);
      T.push([yb, ww]);
      q.save();
      q.beginPath();
      q.moveTo(x, yt);
      q.quadraticCurveTo(x + ww * 0.4, yb - (yb - yt) * 0.3, x + ww, yb);
      for (let j = 1; j <= m; j++) {
        const x1 = x + ww - (2 * ww * j) / m;
        q.quadraticCurveTo(x1 + ww / m, yb + hh * 0.035 * (0.6 + rnd() * 0.8), x1, yb - (j < m ? hh * 0.008 : 0));
      }
      q.quadraticCurveTo(x - ww * 0.4, yb - (yb - yt) * 0.3, x, yt);
      q.fillStyle = lin(q, yt, yb + hh * 0.03, [
        [0, dark],
        [1, col]
      ]);
      q.fill();
      if (snow) {
        q.clip();
        q.fillStyle = snow;
        q.beginPath();
        q.moveTo(x - ww, yt);
        const ph = rnd() * TAU;
        for (let j = 0; j <= 14; j++) {
          const u = -1 + j / 7;
          q.lineTo(x + ww * u, yb - hh * (0.05 - 0.034 * Math.abs(u)) + Math.sin(j * 1.9 + ph) * hh * 0.011);
        }
        q.lineTo(x + ww, yt);
        q.fill();
      }
      q.restore();
    }
    return T;
  };
  /* домик со светом в окнах; светящиеся окна складываются в L */
  const house = (q, x, y, s, wall, roof, L, rnd) => {
    const hw = s * 0.5,
      hh = s * 0.52;
    q.fillStyle = lin(q, y - hh, y, [
      [0, wall],
      [1, '#120c1c']
    ]);
    q.fillRect(x - hw, y - hh, s, hh + s * 0.06);
    q.fillStyle = '#1b1320';
    q.fillRect(x + hw * 0.35, y - hh - s * 0.42, s * 0.12, s * 0.3);
    q.fillStyle = roof;
    q.fillRect(x + hw * 0.31, y - hh - s * 0.45, s * 0.16, s * 0.05);
    poly(q, [
      [x - hw - s * 0.1, y - hh + s * 0.04],
      [x, y - hh - s * 0.44],
      [x + hw + s * 0.1, y - hh + s * 0.04]
    ]);
    q.fill();
    const wd = (a, b, ww, wh) => {
      q.fillStyle = '#ffd98a';
      q.fillRect(a, b, ww, wh);
      q.fillStyle = 'rgba(70,30,20,.75)';
      q.fillRect(a + ww * 0.46, b, ww * 0.08, wh);
      q.fillRect(a, b + wh * 0.46, ww, wh * 0.08);
      L.push([a + ww / 2, b + wh / 2, s * 0.32, rnd() * TAU]);
    };
    wd(x - hw * 0.72, y - hh * 0.72, s * 0.18, s * 0.19);
    wd(x + hw * 0.32, y - hh * 0.72, s * 0.18, s * 0.19);
    q.fillStyle = '#3a1f22';
    q.fillRect(x - s * 0.08, y - hh * 0.62, s * 0.16, hh * 0.66);
    q.fillStyle = '#ffd98a';
    q.fillRect(x - s * 0.04, y - hh - s * 0.2, s * 0.08, s * 0.1);
  };
  /* тёплый свет окон, чуть дрожит */
  const windows = (c, L, t, dx, col, k) => {
    c.globalCompositeOperation = 'lighter';
    for (const [x, y, r, p] of L) glow(c, x - dx, y, r * (1 + 0.06 * Math.sin(t * 3 + p)), col, k * (0.85 + 0.15 * Math.sin(t * 1.7 + p * 3)));
    c.globalCompositeOperation = 'source-over';
  };
  /* снег трёх глубин */
  const mkSnow = (w, h, n) =>
    [...Array(n)].map((_, i) => ({ x: R(0, w), y: R(0, h), z: i < n * 0.07 ? R(2.6, 4) : R(0.5, 1.7), p: R(0, TAU), v: R(0.4, 1.3) }));
  const drawSnow = (c, L, w, h, t, E) => {
    c.fillStyle = '#fff';
    for (const s of L) {
      s.y += (14 + 22 * s.z) * E.dt * (1 + E.b * 0.5);
      s.x += (Math.sin(t * s.v + s.p) * 12 - 5 - E.beat * 30) * s.z * 0.6 * E.dt;
      if (s.y > h + 6) {
        s.y = -6;
        s.x = R(0, w);
      }
      if (s.x < -6) s.x = w + 5;
      if (s.x > w + 6) s.x = -5;
      const x = s.x - E.px * 8 * s.z;
      if (s.z > 2.5) glow(c, x, s.y, s.z * 2.4, 'rgba(255,255,255,.9)', 0.5);
      else {
        c.globalAlpha = 0.35 + s.z * 0.35;
        c.beginPath();
        c.arc(x, s.y, s.z, 0, TAU);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  };
  /* полосы тумана плывут вбок */
  const fog = (c, w, y, r, col, t, k, n) => {
    for (let i = 0; i < n; i++) {
      const x = ((((i + 0.37 * (i % 3)) / n) * 1.5 * w + t * (6 + (i % 4) * 3)) % (w * 1.5)) - w * 0.25;
      blob(c, x, y + Math.sin(t * 0.2 + i * 2) * r * 0.15, r * (2.4 + (i % 3) * 0.6), r, col, k);
    }
  };
  /* летучая мышь; f — взмах крыла */
  const bat = (c, x, y, s, f, col) => {
    const u = Math.sin(f) * s * 0.45;
    c.fillStyle = col;
    c.beginPath();
    for (const d of [1, -1]) {
      c.moveTo(x, y - s * 0.12);
      c.quadraticCurveTo(x + d * s * 0.5, y - s * 0.35 - u, x + d * s, y - u);
      c.quadraticCurveTo(x + d * s * 0.72, y - u * 0.5, x + d * s * 0.62, y + s * 0.16 - u * 0.4);
      c.quadraticCurveTo(x + d * s * 0.42, y - s * 0.02, x + d * s * 0.3, y + s * 0.18);
      c.quadraticCurveTo(x + d * s * 0.15, y + s * 0.02, x, y + s * 0.24);
    }
    c.fill();
    c.beginPath();
    c.moveTo(x - s * 0.1, y - s * 0.08);
    c.lineTo(x - s * 0.08, y - s * 0.28);
    c.lineTo(x, y - s * 0.16);
    c.lineTo(x + s * 0.08, y - s * 0.28);
    c.lineTo(x + s * 0.1, y - s * 0.08);
    c.fill();
  };
  const mkBats = (n, w, h) => [...Array(n)].map(() => ({ x: R(0, w), y: R(0.08, 0.45) * h, s: R(7, 20), v: R(22, 60), p: R(0, TAU) }));
  const drawBats = (c, L, w, t, E, col) => {
    for (const b of L) {
      b.x += b.v * E.dt * (1 + E.b);
      if (b.x > w + 40) b.x = -40;
      bat(c, b.x - E.px * b.s * 0.8, b.y + Math.sin(t * 0.9 + b.p) * b.s * 1.4, b.s, t * 11 + b.p, col);
    }
  };
  /* голое кривое дерево */
  const dead = (q, x, y, a, len, wd, rnd, lv) => {
    const n = 7;
    q.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x0 = x,
        y0 = y;
      a += (rnd() - 0.5) * 0.42;
      x += (Math.cos(a) * len) / n;
      y += (Math.sin(a) * len) / n;
      q.lineWidth = Math.max(0.7, wd * (1 - (0.75 * i) / n));
      q.beginPath();
      q.moveTo(x0, y0);
      q.lineTo(x, y);
      q.stroke();
      if (lv && i > 1) dead(q, x, y, a + (i % 2 ? 1 : -1) * (0.5 + rnd() * 0.6), len * (0.34 + rnd() * 0.24), wd * 0.45, rnd, lv - 1);
    }
  };

  /* ---------- сакура ---------- */
  /* ветки рамкой по краям экрана: [x, y, угол, длина, толщина] в долях */
  const boughs = (w, h, U, rnd, pal, L, r, den, wood) => {
    const T = mkTufts(U * r, pal, rnd),
      o = lay(w + OX * 2, h + 60),
      q = o.getContext('2d');
    q.translate(OX, 60);
    for (const [x, y, a, l, wd] of L)
      drawBough(q, bough(x * w, y * h, a, l * U, wd * U, rnd, { r: r * U, lv: 2, from: 0.1, den, g: 0.35, sh: (a, b) => 1.6 - (b / h) * 1.4 }), T, rnd, wood);
    return o;
  };
  /* пагода: ярусы с загнутыми крышами */
  const pagoda = (q, x, y, s, col, L, rnd) => {
    for (let k = 0; k < 5; k++) {
      const f = 1 - k * 0.14,
        yy = y - s * 0.19 * k,
        ww = s * 0.17 * f,
        rw = s * 0.33 * f;
      q.fillStyle = col;
      q.fillRect(x - ww, yy - s * 0.13, ww * 2, s * 0.14);
      q.beginPath();
      q.moveTo(x - rw, yy - s * 0.125);
      q.quadraticCurveTo(x - rw * 0.55, yy - s * 0.13, x - ww * 0.75, yy - s * 0.2);
      q.lineTo(x + ww * 0.75, yy - s * 0.2);
      q.quadraticCurveTo(x + rw * 0.55, yy - s * 0.13, x + rw, yy - s * 0.125);
      q.quadraticCurveTo(x, yy - s * 0.085, x - rw, yy - s * 0.125);
      q.fill();
      q.fillStyle = '#ffc47a';
      for (let i = -1; i <= 1; i++) q.fillRect(x + i * ww * 0.6 - ww * 0.16, yy - s * 0.075, ww * 0.32, s * 0.055);
      L.push([x, yy - s * 0.05, s * 0.16 * f, rnd() * TAU]);
    }
    q.fillStyle = col;
    q.fillRect(x - s * 0.008, y - s * 1.16, s * 0.016, s * 0.22);
  };
  /* бумажный фонарик на нитке */
  const lamp = (r, c0, c1) => {
    const o = lay(r * 3, r * 4),
      q = o.getContext('2d');
    q.translate(r * 1.5, r * 2);
    q.fillStyle = '#2a0d1c';
    q.fillRect(-r * 0.42, -r * 1.22, r * 0.84, r * 0.2);
    q.fillRect(-r * 0.42, r * 1.02, r * 0.84, r * 0.2);
    q.fillRect(-r * 0.03, r * 1.2, r * 0.06, r * 0.6);
    q.fillStyle = rad(q, 0, 0, r * 1.15, [
      [0, c0],
      [1, c1]
    ]);
    q.beginPath();
    q.ellipse(0, 0, r * 0.95, r * 1.08, 0, 0, TAU);
    q.fill();
    q.strokeStyle = 'rgba(110,10,50,.35)';
    q.lineWidth = Math.max(0.6, r * 0.04);
    for (let i = -3; i <= 3; i++) {
      const y = i * r * 0.27;
      q.beginPath();
      q.ellipse(0, y, r * 0.95 * Math.sqrt(1 - (y / (r * 1.09)) ** 2), r * 0.07, 0, 0, Math.PI);
      q.stroke();
    }
    return o;
  };
  const NSAK = [
    ['#3d1238', '#6a2756', '#83386a'],
    ['#6b2352', '#a44a7c', '#c06a98'],
    ['#97386c', '#dc7fae', '#eda6c8'],
    ['#c05a8c', '#f7b3d2', '#ffdcec']
  ];
  /* сакура ночью: огромная розовая луна, пагода у воды, фонарики качаются на ветках */
  SC.sakuranight = {
    fx: { bloom: 0.2, vig: 0.5 },
    init(w, h, rnd) {
      const U = Math.min(h, w * 1.05),
        wl = h * 0.8,
        s = { wl, L: [], mr: U * 0.21 };
      s.sky = daySky(w, h, wl, [
        [0, '#0c0522'],
        [0.4, '#2c0f45'],
        [0.75, '#7a2a64'],
        [1, '#e0739c']
      ]);
      s.st = mkStars(cl((w * h) / 7000, 60, 240), w, h, 0.55, rnd);
      s.mo = moon(s.mr, '#fff1f4', '#ffb9d2', 'rgba(214,120,164,.3)', rnd);
      s.cl = cirrus(w, h * 0.7, rnd, 0.45);
      s.far = wide(w, h, q => {
        hills(q, w, h, 0.8, 0.2, rnd, [[0, '#7c3568'], [1, '#b4567f']]);
        hills(q, w, h, 0.81, 0.11, rnd, [[0, '#4d1c50'], [1, '#6e2b62']]);
      });
      s.mid = wide(w, h, q => {
        const g = hills(q, w, h, 0.81, 0.045, rnd, [[0, '#260c34'], [1, '#2e1039']], u => 0.4 + 1.4 * Math.abs(u - 0.45));
        pagoda(q, w * 0.24, g(w * 0.24) + 4, U * 0.36, '#1d0828', s.L, rnd);
        for (let i = 0; i < 26; i++) {
          const x = rnd() * w,
            r = U * (0.012 + rnd() * 0.02);
          for (let j = 0; j < 9; j++) glow(q, x + (rnd() - 0.5) * r * 3, g(x) - r * rnd() * 2, r, ['rgba(150,60,110,.9)', 'rgba(205,104,150,.9)'][j % 2], 0.9);
        }
      });
      s.b1 = boughs(w, h, U, rnd, NSAK, [[1.04, 0.16, 3.0, 0.8, 0.026], [0.86, -0.06, 2.4, 0.4, 0.016]], 0.024, 0.75, '#160811');
      s.b2 = boughs(w, h, U, rnd, NSAK, [[-0.04, 0.1, 0.12, 0.78, 0.026], [-0.03, 0.34, -0.2, 0.5, 0.018]], 0.027, 0.75, '#160811');
      const r = U * 0.032;
      s.lp = lamp(r, '#fff0c8', '#ff6f8f');
      s.lr = r;
      s.lamps = [[0.1, 0.17, 0.13], [0.23, 0.2, 0.2], [0.36, 0.17, 0.1], [0.72, 0.13, 0.17], [0.85, 0.16, 0.1], [0.94, 0.18, 0.2]].map(([x, y, l]) => [x * w, y * h, l * U, rnd() * TAU]);
      s.P = mkPetals(Math.round(cl(w / 24, 26, 60)), w, h);
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      put(c, s.sky, 0, 0);
      drawStars(c, s.st, t, E.hi);
      const mx = w * 0.62 - E.px * 4,
        my = h * 0.36 - E.py * 2;
      glow(c, mx, my, s.mr * 2.6, 'rgba(255,150,195,.75)', 0.5 + E.b * 0.3);
      put(c, s.mo, mx - s.mr - 2, my - s.mr - 2);
      const d = (t * 5) % w;
      c.globalAlpha = 0.5;
      put(c, s.cl, -d, h * 0.08);
      put(c, s.cl, w - d, h * 0.08);
      c.globalAlpha = 1;
      lput(c, s.far, E, 6);
      lput(c, s.mid, E, 11);
      windows(c, s.L, t, E.px * 11, 'rgba(255,170,90,.8)', 0.5 + E.m * 0.3);
      reflect(c, w, h, s.wl, 0.75, t * 0.6, 3);
      c.fillStyle = lin(c, s.wl, h, [[0, 'rgba(255,150,190,.18)'], [1, 'rgba(20,4,34,.72)']]);
      c.fillRect(0, s.wl, w, h - s.wl);
      sway(c, s.b1, -OX - E.px * 20, -60 - E.py * 5, w * 1.1, h * 0.1, Math.sin(t * 0.6) * 0.005);
      for (const [x, y, l, p] of s.lamps) {
        const a = Math.sin(t * 0.8 + p) * 0.07 + E.beat * 0.03,
          x0 = x - E.px * 25,
          X = x0 + Math.sin(a) * l,
          Y = y + Math.cos(a) * l;
        c.strokeStyle = 'rgba(40,10,30,.9)';
        c.lineWidth = 1.2;
        poly(c, [[x0, y - h * 0.06], [X, Y - s.lr]]);
        c.stroke();
        put(c, s.lp, X - s.lr * 1.5, Y - s.lr * 2);
        glow(c, X, Y, s.lr * 4.4, 'rgba(255,130,120,.7)', 0.38 + E.b * 0.4 + 0.05 * Math.sin(t * 2 + p));
      }
      sway(c, s.b2, -OX - E.px * 28, -60 - E.py * 7, -w * 0.1, h * 0.15, Math.sin(t * 0.7 + 2) * 0.006 + E.beat * 0.003);
      drawPetals(c, s.P, w, h, t, E);
    }
  };
  /* розовое озеро: рассвет, красные ворота-тории в воде, горы и ветки сакуры */
  SC.sakuralake = {
    fx: { bloom: 0.08, vig: 0.4 },
    init(w, h, rnd) {
      const U = Math.min(h, w * 1.05),
        wl = h * 0.7,
        s = { wl };
      s.sky = daySky(w, h, wl, [
        [0, '#8f6fb8'],
        [0.4, '#dd8fb9'],
        [0.75, '#ffb9c4'],
        [1, '#ffe3d2']
      ]);
      s.cl = cirrus(w, h * 0.7, rnd, 0.9);
      s.far = wide(w, h, q => {
        hills(q, w, h, 0.7, 0.3, rnd, [[0, '#a97bb0'], [0.6, '#dc9dbd'], [1, '#f7c3cc']], u => 0.45 + 0.9 * Math.exp(-(((u - 0.7) / 0.2) ** 2)));
        hills(q, w, h, 0.705, 0.13, rnd, [[0, '#9a628f'], [1, '#cc86a6']]);
        const g = hills(q, w, h, 0.71, 0.045, rnd, [[0, '#7d3f68'], [1, '#9c5478']], u => 0.4 + 1.5 * Math.abs(u - 0.5));
        /* деревья на том берегу */
        for (let i = 0; i < 60; i++) {
          const x = rnd() * (w + 60) - 30,
            r = U * (0.012 + rnd() * 0.022);
          for (let j = 0; j < 10; j++)
            glow(q, x + (rnd() - 0.5) * r * 3, g(x) - r * rnd() * 1.8, r, ['rgba(226,120,162,.95)', 'rgba(250,176,200,.95)', 'rgba(255,214,226,.95)'][j % 3], 0.85);
        }
      });
      /* ворота-тории стоят в воде */
      s.tor = wide(w, h, q => {
        const x = w * 0.5,
          y = wl + h * 0.045,
          S = U * 0.3,
          col = hlin(q, x - S / 2, x + S / 2, [[0, '#a3202f'], [0.5, '#dd3b3f'], [1, '#b02433']]);
        for (const d of [-1, 1]) {
          q.fillStyle = col;
          poly(q, [[x + d * S * 0.36, y], [x + d * S * 0.31, y - S * 0.8], [x + d * S * 0.37, y - S * 0.8], [x + d * S * 0.43, y]]);
          q.fill();
          q.fillStyle = '#34131c';
          q.fillRect(x + d * S * 0.395 - S * 0.045, y - S * 0.07, S * 0.09, S * 0.07);
        }
        q.fillStyle = col;
        q.fillRect(x - S * 0.46, y - S * 0.62, S * 0.92, S * 0.06);
        q.fillRect(x - S * 0.03, y - S * 0.8, S * 0.06, S * 0.2);
        q.beginPath();
        q.moveTo(x - S * 0.56, y - S * 0.88);
        q.quadraticCurveTo(x, y - S * 0.76, x + S * 0.56, y - S * 0.88);
        q.lineTo(x + S * 0.52, y - S * 0.76);
        q.quadraticCurveTo(x, y - S * 0.68, x - S * 0.52, y - S * 0.76);
        q.fill();
        q.fillStyle = '#34131c';
        q.beginPath();
        q.moveTo(x - S * 0.6, y - S * 0.95);
        q.quadraticCurveTo(x, y - S * 0.82, x + S * 0.6, y - S * 0.95);
        q.lineTo(x + S * 0.56, y - S * 0.875);
        q.quadraticCurveTo(x, y - S * 0.755, x - S * 0.56, y - S * 0.875);
        q.fill();
      });
      s.b1 = boughs(w, h, U, rnd, SAK, [[1.04, 0.2, 3.05, 0.75, 0.026], [0.8, -0.06, 2.3, 0.35, 0.015]], 0.024, 0.75, '#2a191c');
      s.b2 = boughs(w, h, U, rnd, SAK, [[-0.04, 0.06, 0.1, 0.72, 0.024], [-0.03, 0.5, -0.4, 0.45, 0.018]], 0.027, 0.75, '#2a191c');
      s.P = mkPetals(Math.round(cl(w / 22, 28, 66)), w, h);
      /* лепестки, упавшие на воду */
      s.F = [...Array(90)].map(() => [rnd() * w, wl + (h - wl) * (0.12 + 0.88 * rnd()), 0.5 + rnd(), rnd() * TAU]);
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      const d = (t * 4) % w;
      put(c, s.sky, 0, 0);
      put(c, s.cl, -d, 0);
      put(c, s.cl, w - d, 0);
      glow(c, w * 0.28 - E.px * 3, h * 0.5, h * 0.5, 'rgba(255,240,214,.9)', 0.6 + E.b * 0.25);
      lput(c, s.far, E, 7);
      put(c, s.tor, -OX - E.px * 12, 0);
      reflect(c, w, h, s.wl, 0.85, t * 0.5, 2.4);
      c.fillStyle = lin(c, s.wl, h, [[0, 'rgba(255,226,224,.28)'], [0.4, 'rgba(214,130,170,.18)'], [1, 'rgba(110,60,120,.55)']]);
      c.fillRect(0, s.wl, w, h - s.wl);
      /* ножки ворот под водой не видны: отражение начинается от берега, поэтому кладём ворота ещё раз поверх */
      put(c, s.tor, -OX - E.px * 12, 0);
      for (const [x, y, z, p] of s.F) {
        const k = (y - s.wl) / (h - s.wl);
        c.fillStyle = `rgba(255,205,220,${(0.45 + 0.4 * k).toFixed(2)})`;
        c.beginPath();
        c.ellipse(((x - t * (3 + 9 * k)) % w + w) % w, y + Math.sin(t + p) * 1.2, (1.4 + 3 * k) * z, (0.6 + 1.2 * k) * z, 0, 0, TAU);
        c.fill();
      }
      sway(c, s.b1, -OX - E.px * 22, -60 - E.py * 6, w * 1.1, h * 0.1, Math.sin(t * 0.6) * 0.005 + E.beat * 0.003);
      sway(c, s.b2, -OX - E.px * 28, -60 - E.py * 7, -w * 0.1, h * 0.15, Math.sin(t * 0.7 + 2) * 0.006 + E.beat * 0.003);
      drawPetals(c, s.P, w, h, t, E);
    }
  };

  /* ---------- зима и Новый год ---------- */
  /* зимняя ночь: небо, луна, горы и деревня на склоне; из неё сделаны две сцены */
  const winter = (w, h, rnd, U) => {
    const s = { L: [], sm: [], mr: U * 0.075 };
    s.sky = daySky(w, h, h * 0.8, [
      [0, '#050b22'],
      [0.45, '#0f2450'],
      [0.8, '#2f5a92'],
      [1, '#7fb0d6']
    ]);
    s.st = mkStars(cl((w * h) / 5500, 80, 320), w, h, 0.6, rnd);
    s.mo = moon(s.mr, '#ffffff', '#cfe2ff', 'rgba(140,170,215,.35)', rnd);
    s.far = wide(w, h, q => {
      hills(q, w, h, 0.72, 0.36, rnd, [[0, '#dcecff'], [0.35, '#7fa4d0'], [1, '#355a8e']], u => 0.6 + 0.4 * Math.sin(u * 9 + 1), 1.1);
      hills(q, w, h, 0.76, 0.2, rnd, [[0, '#a9c8ea'], [1, '#33578c']], null, 0.8);
    });
    s.mid = wide(w, h, q => {
      const g = hills(q, w, h, 0.82, 0.13, rnd, [[0, '#b9d4f2'], [1, '#6489bd']], null, 0.3);
      for (let i = 0; i < 46; i++) {
        const x = rnd() * (w + 60) - 30;
        spruce(q, x, g(x) + 3, U * (0.045 + rnd() * 0.05), '#1d3a5c', '#142a48', 'rgba(222,236,255,.85)', rnd);
      }
      const n = Math.round(cl(w / 190, 3, 8));
      for (let i = 0; i < n; i++) {
        const x = w * ((i + 0.3 + rnd() * 0.4) / n),
          S = U * (0.06 + rnd() * 0.03),
          y = g(x) + S * 0.32;
        house(q, x, y, S, ['#5a3440', '#3f3357', '#4d3a30'][i % 3], '#eaf4ff', s.L, rnd);
        s.sm.push([x + S * 0.235, y - S * 0.98, S, rnd() * 9]);
      }
    });
    s.F = mkSnow(w, h, Math.round(cl((w * h) / 5200, 70, 260)));
    return s;
  };
  const winterSky = (c, w, h, t, s, E, mx) => {
    put(c, s.sky, 0, 0);
    drawStars(c, s.st, t, E.hi);
    glow(c, mx, h * 0.2, s.mr * 6, 'rgba(190,220,255,.7)', 0.45 + E.b * 0.25);
    put(c, s.mo, mx - s.mr - 2, h * 0.2 - s.mr - 2);
    lput(c, s.far, E, 5);
    lput(c, s.mid, E, 11);
    windows(c, s.L, t, E.px * 11, 'rgba(255,186,96,.85)', 0.55 + E.m * 0.35);
    /* дым из труб */
    for (const [x, y, S, p] of s.sm)
      for (let i = 0; i < 6; i++) {
        const k = (t * 0.12 + i / 6 + p) % 1;
        glow(c, x - E.px * 11 + Math.sin(k * 5 + p) * S * 0.2 + k * S * 0.5, y - k * S * 1.8, S * (0.08 + k * 0.32), 'rgba(205,220,245,.8)', 0.3 * (1 - k));
      }
  };
  /* снежная деревня */
  SC.snowvillage = {
    fx: { bloom: 0.16, vig: 0.5 },
    init(w, h, rnd) {
      const U = Math.min(h, w * 1.05),
        s = winter(w, h, rnd, U);
      s.near = wide(w, h, q => {
        const g = hills(q, w, h, 0.97, 0.12, rnd, [[0, '#eaf4ff'], [1, '#7ea0d0']], u => 0.3 + 1.2 * Math.abs(u - 0.5) * 1.6, 0.15);
        for (const [x, k] of [[0.03, 0.62], [0.13, 0.42], [0.22, 0.28], [0.8, 0.3], [0.89, 0.46], [0.99, 0.66]])
          spruce(q, x * w, g(x * w) + U * 0.02, U * k, '#183450', '#0c1d33', '#e6f1ff', rnd);
      });
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      winterSky(c, w, h, t, s, E, w * 0.7 - E.px * 3);
      blob(c, w * 0.5, h * 0.84, w * 0.7, h * 0.07, 'rgba(190,215,250,.8)', 0.35);
      lput(c, s.near, E, 24);
      drawSnow(c, s.F, w, h, t, E);
    }
  };
  /* новогодняя ёлка: огоньки бегут по гирляндам и вспыхивают в такт, под ёлкой подарки */
  SC.xmastree = {
    fx: { bloom: 0.22, vig: 0.5 },
    init(w, h, rnd) {
      const U = Math.min(h, w * 1.35),
        s = winter(w, h, rnd, Math.min(h, w * 1.05)),
        C = ['255,96,96', '255,208,96', '110,220,140', '110,190,255', '255,140,220'],
        tx = w * (w > h ? 0.72 : 0.5),
        th = U * 0.74,
        ty = h * 0.95;
      Object.assign(s, { G: [], tx, top: ty - th * 0.98, th });
      s.near = wide(w, h, q => {
        const g = hills(q, w, h, 0.98, 0.1, rnd, [[0, '#f0f7ff'], [1, '#86a6d6']], u => 0.6 + 0.8 * Math.abs(u - 0.5), 0.15);
        for (const [x, k] of [[0.02, 0.42], [0.11, 0.3], [0.98, 0.34]]) spruce(q, x * w, g(x * w) + 8, U * k, '#183450', '#0c1d33', '#e6f1ff', rnd);
        const T = spruce(q, tx, ty, th, '#1c6a4c', '#0b3327', 'rgba(238,247,255,.9)', rnd);
        /* гирлянды провисают поперёк ярусов, шары висят на концах лап */
        T.forEach(([yb, ww], k) => {
          const n = Math.max(3, Math.round(ww / (U * 0.021)));
          for (let i = 0; i <= n; i++) {
            const u = (i / n) * 2 - 1;
            s.G.push([tx + u * ww * 0.86, yb - th * 0.03 + (1 - u * u) * th * 0.028, C[(i + k) % 5], i * 0.5 + k * 1.3]);
          }
          for (let i = 0; i < 2 + ww / (U * 0.05); i++) {
            const x = tx + (rnd() * 2 - 1) * ww * 0.8,
              y = yb - th * 0.01 - rnd() * th * 0.03,
              r = U * 0.0095,
              col = C[(rnd() * 5) | 0];
            q.fillStyle = rad(q, x - r * 0.35, y - r * 0.35, r * 1.4, [[0, '#fff'], [0.3, `rgb(${col})`], [1, 'rgb(60,16,40)']]);
            q.beginPath();
            q.arc(x, y, r, 0, TAU);
            q.fill();
          }
        });
        /* подарки */
        [[-0.2, 0.11, '#c8324c', '#ffd66b'], [-0.09, 0.08, '#2f7fd0', '#ffffff'], [0.07, 0.1, '#7a45d0', '#ffd66b'], [0.18, 0.075, '#2f9d63', '#ff8fa6']].forEach(([dx, k, a, b]) => {
          const S = U * k,
            x = tx + dx * U - S / 2,
            y = ty + U * 0.028 - S * 0.8;
          q.fillStyle = lin(q, y, y + S * 0.8, [[0, a], [1, '#26122e']]);
          q.fillRect(x, y, S, S * 0.8);
          q.fillStyle = a;
          q.fillRect(x - S * 0.05, y - S * 0.06, S * 1.1, S * 0.2);
          q.fillStyle = b;
          q.fillRect(x + S * 0.42, y - S * 0.06, S * 0.16, S * 0.86);
          q.strokeStyle = b;
          q.lineWidth = S * 0.07;
          for (const d of [-1, 1]) {
            q.beginPath();
            q.ellipse(x + S * (0.5 + d * 0.15), y - S * 0.14, S * 0.14, S * 0.08, d * 0.5, 0, TAU);
            q.stroke();
          }
        });
      });
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      const dx = E.px * 20;
      winterSky(c, w, h, t, s, E, w * 0.24 - E.px * 3);
      glow(c, s.tx - dx, s.top + s.th * 0.6, s.th * 0.75, 'rgba(255,200,120,.5)', 0.3 + E.b * 0.3);
      lput(c, s.near, E, 20);
      c.globalCompositeOperation = 'lighter';
      const oy = -E.py * 5;
      for (const [x, y, col, p] of s.G) {
        const a = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.2 - p)) + E.beat * 0.5;
        glow(c, x - dx, y + oy, s.th * 0.024, `rgba(${col},.95)`, a);
        glow(c, x - dx, y + oy, s.th * 0.008, '#ffffff', a);
      }
      /* звезда на верхушке */
      const X = s.tx - dx,
        Y = s.top + oy - s.th * 0.012,
        r = s.th * 0.045 * (1 + E.beat * 0.15);
      glow(c, X, Y, r * 4.5, 'rgba(255,214,110,.9)', 0.6 + 0.15 * Math.sin(t * 2) + E.b * 0.3);
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#ffe9a6';
      poly(c, [...Array(10)].map((_, i) => [X + Math.sin((i * Math.PI) / 5) * r * (i % 2 ? 0.42 : 1), Y - Math.cos((i * Math.PI) / 5) * r * (i % 2 ? 0.42 : 1)]));
      c.fill();
      drawSnow(c, s.F, w, h, t, E);
    }
  };

  /* ---------- Хэллоуин ---------- */
  /* тыква: корка дольками и светящаяся рожица. Рожица — отдельный слой, чтобы свет дрожал */
  const pumpkin = (q, f, x, y, r, k) => {
    q.save();
    q.translate(x, y);
    for (const i of [-3, 3, -2, 2, -1, 1, 0]) {
      q.fillStyle = rad(q, i * r * 0.24 - r * 0.1, -r * 0.35, r * 1.2, [
        [0, i % 2 ? '#e8751c' : '#ff9434'],
        [0.6, '#b4480f'],
        [1, '#4c1609']
      ]);
      q.beginPath();
      q.ellipse(i * r * 0.23, 0, r * (0.42 - Math.abs(i) * 0.03), r * (0.8 - Math.abs(i) * 0.045), 0, 0, TAU);
      q.fill();
    }
    q.fillStyle = '#3d4a1e';
    poly(q, [[-r * 0.1, -r * 0.7], [-r * 0.03, -r * 1.05], [r * 0.16, -r * 1.12], [r * 0.12, -r * 0.7]]);
    q.fill();
    q.restore();
    for (const [c, fill, z] of [[q, '#2a0a04', 1.1], [f, '#ffcf5a', 1]]) {
      c.save();
      c.translate(x, y);
      c.scale(r * z, r * z);
      c.fillStyle = fill;
      for (const d of [-1, 1]) {
        poly(c, k ? [[d * 0.5, -0.36], [d * 0.14, -0.1], [d * 0.48, -0.06]] : [[d * 0.32, -0.38], [d * 0.12, -0.08], [d * 0.52, -0.08]]);
        c.fill();
      }
      poly(c, [[-0.07, 0.1], [0, -0.03], [0.07, 0.1]]);
      c.fill();
      poly(c, [[-0.6, 0.14], [-0.4, 0.24], [-0.3, 0.17], [-0.2, 0.3], [0, 0.27], [0.2, 0.3], [0.3, 0.17], [0.4, 0.24], [0.6, 0.14], [0.42, 0.44], [0.22, 0.5], [0.13, 0.4], [-0.02, 0.54], [-0.2, 0.48], [-0.42, 0.42]]);
      c.fill();
      c.restore();
    }
  };
  /* дом с привидениями на холме */
  const manor = (q, x, y, S, col, L, rnd) => {
    q.fillStyle = col;
    const box = (a, ww, hh, rh) => {
      q.fillRect(x + a * S - (ww * S) / 2, y - hh * S, ww * S, hh * S + 8);
      poly(q, [
        [x + (a - ww * 0.62) * S, y - hh * S + 1],
        [x + a * S, y - (hh + rh) * S],
        [x + (a + ww * 0.62) * S, y - hh * S + 1]
      ]);
      q.fill();
    };
    box(0, 0.5, 0.42, 0.22);
    box(-0.3, 0.2, 0.62, 0.3);
    box(0.29, 0.17, 0.5, 0.26);
    box(0.06, 0.13, 0.7, 0.2);
    for (const [a, b] of [[-0.3, 0.5], [-0.3, 0.26], [-0.1, 0.27], [0.06, 0.6], [0.13, 0.27], [0.29, 0.38], [0.29, 0.16]]) {
      const X = x + a * S,
        Y = y - b * S,
        r = S * 0.028;
      q.fillStyle = '#ffc24d';
      q.beginPath();
      q.arc(X, Y, r, Math.PI, 0);
      q.lineTo(X + r, Y + r * 2);
      q.lineTo(X - r, Y + r * 2);
      q.fill();
      q.fillStyle = col;
      q.fillRect(X - r * 0.1, Y - r, r * 0.2, r * 3);
      L.push([X, Y + r * 0.6, S * 0.1, rnd() * TAU]);
    }
    q.fillStyle = col;
  };
  SC.pumpkins = {
    fx: { bloom: 0.2, vig: 0.6 },
    init(w, h, rnd) {
      const U = Math.min(h, w * 1.05),
        s = { L: [], K: [], mr: U * 0.2 };
      s.sky = daySky(w, h, h * 0.85, [
        [0, '#0b0418'],
        [0.4, '#2a0d33'],
        [0.75, '#7c2a24'],
        [1, '#e8752a']
      ]);
      s.st = mkStars(cl((w * h) / 9000, 50, 180), w, h, 0.5, rnd);
      s.mo = moon(s.mr, '#fff2c4', '#ff9d3c', 'rgba(196,92,28,.35)', rnd);
      s.cl = cirrus(w, h * 0.6, rnd, 0.6);
      s.mid = wide(w, h, q => {
        hills(q, w, h, 0.8, 0.14, rnd, [[0, '#4a1830'], [1, '#6c2526']]);
        const g = hills(q, w, h, 0.86, 0.26, rnd, [[0, '#1c0a1c'], [1, '#241018']], u => 0.12 + 1.1 * Math.exp(-(((u - 0.66) / 0.15) ** 2)), 0.4);
        manor(q, w * 0.66, g(w * 0.66) + 8, U * 0.34, '#140713', s.L, rnd);
        q.strokeStyle = '#140713';
        dead(q, w * 0.43, g(w * 0.43) + 6, -1.4, U * 0.22, U * 0.014, rnd, 2);
        dead(q, w * 0.88, g(w * 0.88) + 6, -1.8, U * 0.2, U * 0.012, rnd, 2);
      });
      s.face = lay(w + OX * 2, h);
      const f = s.face.getContext('2d');
      f.translate(OX, 0);
      s.near = wide(w, h, q => {
        const g = hills(q, w, h, 0.99, 0.12, rnd, [[0, '#1b0b12'], [1, '#080306']], u => 0.5 + Math.abs(u - 0.5), 0.3);
        q.strokeStyle = '#0a0408';
        dead(q, w * 0.02, h, -1.25, U * 0.72, U * 0.045, rnd, 3);
        const n = Math.round(cl(w / 130, 4, 11));
        [...Array(n)]
          .map((_, i) => [w * ((i + 0.2 + rnd() * 0.6) / n), rnd()])
          .sort((a, b) => a[1] - b[1])
          .forEach(([x, z], i) => {
            const r = U * (0.032 + z * 0.045),
              y = g(x) + r * (0.1 + z * 0.5);
            pumpkin(q, f, x, y, r, i % 2);
            s.K.push([x, y, r, rnd() * TAU]);
          });
        /* трава */
        q.strokeStyle = '#0c0509';
        q.lineWidth = 1.4;
        for (let i = 0; i < w / 5; i++) {
          const x = rnd() * w,
            y = h + 2,
            l = U * (0.02 + rnd() * 0.05);
          q.beginPath();
          q.moveTo(x, y);
          q.quadraticCurveTo(x, y - l * 0.7, x + (rnd() - 0.5) * l, y - l);
          q.stroke();
        }
      });
      s.B = mkBats(Math.round(cl(w / 130, 5, 12)), w, h);
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      put(c, s.sky, 0, 0);
      drawStars(c, s.st, t, E.hi);
      const mx = w * 0.62 - E.px * 4,
        my = h * 0.35;
      glow(c, mx, my, s.mr * 2.7, 'rgba(255,140,50,.8)', 0.5 + E.b * 0.35);
      put(c, s.mo, mx - s.mr - 2, my - s.mr - 2);
      const d = (t * 6) % w;
      c.globalAlpha = 0.28;
      put(c, s.cl, -d, h * 0.12);
      put(c, s.cl, w - d, h * 0.12);
      c.globalAlpha = 1;
      lput(c, s.mid, E, 10);
      windows(c, s.L, t, E.px * 10, 'rgba(255,170,60,.85)', 0.55 + E.m * 0.4);
      drawBats(c, s.B, w, t, E, '#12060f');
      fog(c, w, h * 0.86, h * 0.07, 'rgba(255,150,90,.6)', t, 0.22, 7);
      lput(c, s.near, E, 24);
      /* свечи внутри тыкв */
      c.globalAlpha = cl(0.8 + 0.1 * Math.sin(t * 7) + 0.1 * Math.sin(t * 11.3) + E.beat * 0.2, 0, 1);
      lput(c, s.face, E, 24);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'lighter';
      for (const [x, y, r, p] of s.K)
        glow(c, x - E.px * 24, y - E.py * 6, r * 2.3, 'rgba(255,140,30,.8)', 0.32 + 0.07 * Math.sin(t * 6 + p) + 0.05 * Math.sin(t * 10 + p * 2) + E.b * 0.35);
      c.globalCompositeOperation = 'source-over';
      fog(c, w, h * 0.99, h * 0.06, 'rgba(255,170,120,.5)', -t, 0.16, 6);
    }
  };
  /* старое кладбище: зелёный туман, могильные камни, привидения */
  SC.graveyard = {
    fx: { bloom: 0.16, vig: 0.65 },
    init(w, h, rnd) {
      const U = Math.min(h, w * 1.05),
        s = { mr: U * 0.1 };
      s.sky = daySky(w, h, h * 0.85, [
        [0, '#07061a'],
        [0.45, '#151c3a'],
        [0.8, '#2c5350'],
        [1, '#79a884']
      ]);
      s.st = mkStars(cl((w * h) / 9000, 50, 180), w, h, 0.5, rnd);
      s.mo = moon(s.mr, '#f6ffe9', '#bfe0b8', 'rgba(110,150,120,.35)', rnd);
      s.cl = cirrus(w, h * 0.6, rnd, 0.7);
      const stone = (q, x, y, S, k) => {
        q.save();
        q.translate(x, y);
        q.rotate((rnd() - 0.5) * 0.22);
        q.fillStyle = lin(q, -S, 0, [[0, k ? '#51606a' : '#2c3a45'], [1, k ? '#141b22' : '#16222a']]);
        if (rnd() < 0.3) {
          q.fillRect(-S * 0.08, -S * 1.15, S * 0.16, S * 1.25);
          q.fillRect(-S * 0.32, -S * 0.88, S * 0.64, S * 0.16);
        } else {
          q.beginPath();
          q.moveTo(-S * 0.36, S * 0.1);
          q.lineTo(-S * 0.36, -S * 0.6);
          q.arc(0, -S * 0.6, S * 0.36, Math.PI, 0);
          q.lineTo(S * 0.36, S * 0.1);
          q.fill();
          q.strokeStyle = 'rgba(8,12,16,.7)';
          q.lineWidth = S * 0.045;
          for (let i = 0; i < 3; i++) poly(q, [[-S * 0.2, -S * (0.62 - i * 0.14)], [S * (0.2 - (i % 2) * 0.09), -S * (0.62 - i * 0.14)]]), q.stroke();
        }
        q.restore();
      };
      s.mid = wide(w, h, q => {
        hills(q, w, h, 0.78, 0.15, rnd, [[0, '#24424a'], [1, '#3a6660']]);
        const g = hills(q, w, h, 0.86, 0.12, rnd, [[0, '#132129'], [1, '#1d3334']], null, 0.3);
        /* часовня */
        const x = w * 0.3,
          y = g(x) + 6,
          S = U * 0.2;
        q.fillStyle = '#0e1820';
        q.fillRect(x - S * 0.3, y - S * 0.5, S * 0.6, S * 0.55);
        poly(q, [[x - S * 0.38, y - S * 0.48], [x, y - S * 0.85], [x + S * 0.38, y - S * 0.48]]);
        q.fill();
        q.fillRect(x + S * 0.18, y - S * 0.95, S * 0.2, S);
        poly(q, [[x + S * 0.13, y - S * 0.93], [x + S * 0.28, y - S * 1.45], [x + S * 0.43, y - S * 0.93]]);
        q.fill();
        q.fillStyle = '#c8f2a0';
        q.beginPath();
        q.arc(x - S * 0.02, y - S * 0.38, S * 0.07, Math.PI, 0);
        q.lineTo(x + S * 0.05, y - S * 0.2);
        q.lineTo(x - S * 0.09, y - S * 0.2);
        q.fill();
        q.strokeStyle = '#0e1820';
        dead(q, w * 0.62, g(w * 0.62) + 6, -1.6, U * 0.3, U * 0.02, rnd, 2);
        for (let i = 0; i < w / 46; i++) {
          const a = rnd() * w;
          stone(q, a, g(a) + U * 0.012, U * (0.022 + rnd() * 0.018), 0);
        }
      });
      s.near = wide(w, h, q => {
        const g = hills(q, w, h, 0.99, 0.09, rnd, [[0, '#0d161a'], [1, '#04070a']], null, 0.3);
        const n = Math.round(cl(w / 150, 4, 10));
        for (let i = 0; i < n; i++) {
          const a = w * ((i + 0.2 + rnd() * 0.6) / n);
          stone(q, a, g(a) + U * 0.03, U * (0.08 + rnd() * 0.07), 1);
        }
        q.strokeStyle = '#05090c';
        dead(q, w * 0.98, h, -1.85, U * 0.78, U * 0.05, rnd, 3);
      });
      /* привидение с волнистым подолом */
      const r = (s.gr = U * 0.05);
      s.gh = lay(r * 3, r * 4);
      const q = s.gh.getContext('2d');
      q.translate(r * 1.5, r * 1.5);
      q.fillStyle = lin(q, -r, r * 2.2, [[0, 'rgba(240,255,238,.95)'], [0.6, 'rgba(200,245,215,.6)'], [1, 'rgba(180,240,205,0)']]);
      q.beginPath();
      q.moveTo(-r * 0.8, r * 2);
      q.lineTo(-r * 0.8, 0);
      q.arc(0, 0, r * 0.8, Math.PI, 0);
      q.lineTo(r * 0.8, r * 2);
      for (let i = 0; i < 4; i++) q.quadraticCurveTo(r * (0.6 - i * 0.4), r * (i % 2 ? 2.3 : 1.6), r * (0.4 - i * 0.4), r * 2);
      q.fill();
      q.fillStyle = '#16242a';
      for (const d of [-1, 1]) {
        q.beginPath();
        q.ellipse(d * r * 0.28, -r * 0.1, r * 0.11, r * 0.17, 0, 0, TAU);
        q.fill();
      }
      q.beginPath();
      q.ellipse(0, r * 0.32, r * 0.12, r * 0.18, 0, 0, TAU);
      q.fill();
      s.G = [...Array(Math.round(cl(w / 330, 2, 5)))].map((_, i, A) => [((i + 0.5) / A.length) * w, h * (0.6 + rnd() * 0.16), 0.6 + rnd() * 0.7, rnd() * TAU]);
      s.B = mkBats(Math.round(cl(w / 200, 3, 8)), w, h);
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      put(c, s.sky, 0, 0);
      drawStars(c, s.st, t, E.hi);
      const mx = w * 0.72 - E.px * 4;
      glow(c, mx, h * 0.24, s.mr * 5, 'rgba(190,240,180,.7)', 0.5 + E.b * 0.3);
      put(c, s.mo, mx - s.mr - 2, h * 0.24 - s.mr - 2);
      const d = (t * 7) % w;
      c.globalAlpha = 0.3;
      put(c, s.cl, -d, h * 0.05);
      put(c, s.cl, w - d, h * 0.05);
      c.globalAlpha = 1;
      drawBats(c, s.B, w, t, E, '#0a1016');
      lput(c, s.mid, E, 11);
      fog(c, w, h * 0.83, h * 0.08, 'rgba(170,230,185,.7)', t, 0.24, 7);
      for (const [x, y, k, p] of s.G) {
        const X = x + Math.sin(t * 0.17 + p) * w * 0.1 - E.px * 17,
          Y = y + Math.sin(t * 0.8 + p) * s.gr * 0.7,
          a = 0.45 + 0.3 * Math.sin(t * 0.35 + p) + E.b * 0.3;
        glow(c, X, Y, s.gr * 3 * k, 'rgba(180,255,200,.6)', a * 0.5);
        c.globalAlpha = cl(a, 0.08, 1);
        c.drawImage(s.gh, X - s.gr * 1.5 * k, Y - s.gr * 1.5 * k, s.gr * 3 * k, s.gr * 4 * k);
        c.globalAlpha = 1;
      }
      lput(c, s.near, E, 24);
      fog(c, w, h * 0.98, h * 0.08, 'rgba(160,225,180,.6)', -t, 0.2, 6);
    }
  };

  /* ---------- закат и океан ---------- */
  /* море до горизонта с пальмами. o: sky — цвета неба, body — солнце или луна, sea, isle, palm — цвета, stars, night */
  const sea = o => ({
    fx: { bloom: 0.16, vig: 0.5 },
    init(w, h, rnd) {
      const U = Math.min(h, w * 1.05),
        hz = h * 0.6,
        s = { hz, r: U * o.r };
      s.sky = daySky(w, h, hz, o.sky);
      s.st = o.stars ? mkStars(cl((w * h) / 6000, 60, 260), w, h, 0.45, rnd) : [];
      s.mo = moon(s.r, o.body[0], o.body[1], o.body[2], rnd);
      s.cl = cirrus(w, h * 0.55, rnd, 1);
      /* кучевые облака у горизонта: снизу подсвечены */
      s.cu = wide(w, h, q => {
        for (let i = 0; i < 7; i++) {
          const x = rnd() * w,
            y = hz - h * (0.05 + rnd() * 0.2),
            r = U * (0.025 + rnd() * 0.035);
          for (let j = 0; j < 22; j++) {
            const u = rnd() * 2 - 1,
              v = rnd() * (1 - Math.abs(u));
            blob(q, x + u * r * 5, y - v * r * 1.5, r * (0.8 + rnd() * 0.5), r * 0.62, v > 0.35 ? o.cloud[0] : o.cloud[1], 0.4);
          }
        }
      });
      s.isle = wide(w, h, q => {
        const g = hills(q, w, h, 0.603, 0.12, rnd, o.isle, u => Math.max(0, Math.exp(-(((u - o.ix) / 0.12) ** 2)) * 1.3 - 0.04));
        for (let i = 0; i < 16; i++) {
          const x = w * (o.ix + (rnd() - 0.5) * 0.3);
          if (g(x) < hz - h * 0.02) palm(q, x, g(x) + 4, U * (0.035 + rnd() * 0.02), (rnd() - 0.5) * 0.4, o.isle[0][1], rnd);
        }
      });
      s.shore = wide(w, h, q => {
        hills(q, w, h, 1.0, 0.15, rnd, o.shore, u => 0.2 + 1.5 * Math.abs(u - 0.52) ** 1.4, 0.15);
      });
      /* пальмы: каждая — свой слой, качается у корня */
      s.palms = [[0.03, 0.72, 0.22], [0.13, 0.5, 0.34], [0.95, 0.66, -0.26], [0.86, 0.42, -0.1]].map(([x, k, l], i) => [
        wide(w, h, q => palm(q, x * w, h * 0.99, U * k, l, o.palm, rnd)),
        x * w,
        i * 1.7
      ]);
      s.W = [...Array(70)].map(() => [rnd(), rnd(), rnd() * TAU]);
      s.B = o.stars ? [] : [...Array(7)].map(() => ({ x: R(0, w), y: R(0.18, 0.42) * h, s: R(6, 13), v: R(10, 24), p: R(0, TAU) }));
      s.M = o.night ? [...Array(60)].map(() => [rnd() * w, h * (0.72 + 0.26 * rnd()), rnd() * TAU, 0.6 + rnd()]) : [];
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      const { hz, r } = s,
        bx = w * o.bx - E.px * 3,
        by = hz - r * o.by;
      put(c, s.sky, 0, 0);
      drawStars(c, s.st, t, E.hi);
      glow(c, bx, by, r * 6, o.glow, 0.6 + E.b * 0.35);
      put(c, s.mo, bx - r - 2, by - r - 2);
      const d = (t * 4) % w;
      c.globalAlpha = o.ca;
      put(c, s.cl, -d, 0);
      put(c, s.cl, w - d, 0);
      c.globalAlpha = 1;
      put(c, s.cu, -OX - E.px * 5, 0);
      for (const b of s.B) {
        b.x -= b.v * E.dt;
        if (b.x < -20) b.x = w + 20;
        const f = Math.sin(t * 5 + b.p) * b.s * 0.4;
        c.strokeStyle = 'rgba(60,18,40,.85)';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(b.x - b.s, b.y - f);
        c.quadraticCurveTo(b.x - b.s * 0.4, b.y - b.s * 0.35, b.x, b.y);
        c.quadraticCurveTo(b.x + b.s * 0.4, b.y - b.s * 0.35, b.x + b.s, b.y - f);
        c.stroke();
      }
      put(c, s.isle, -OX - E.px * 7, 0);
      /* вода повторяет небо, по ней бежит дорожка света */
      c.fillStyle = o.sea[2];
      c.fillRect(0, hz, w, h - hz);
      reflect(c, w, h, hz, 0.8, t * 0.8, 5);
      c.fillStyle = lin(c, hz, h, [[0, o.sea[0]], [0.35, o.sea[1]], [1, o.sea[2]]]);
      c.globalAlpha = 0.72;
      c.fillRect(0, hz, w, h - hz);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'lighter';
      for (const [a, b, p] of s.W) {
        const k = b * b,
          y = hz + 2 + k * (h - hz) * 0.8,
          sp = r * (0.7 + k * 2.6),
          x = bx + (a * 2 - 1) * sp + Math.sin(t * 0.6 + p) * 5,
          l = r * (0.12 + k * 0.75);
        blob(c, x, y, l, 1 + k * 3.4, o.glit, (0.35 + 0.65 * Math.sin(t * 2.3 + p) ** 2) * (0.75 + E.b * 0.5));
      }
      c.globalCompositeOperation = 'source-over';
      /* волны к берегу */
      for (let i = 0; i < 5; i++) {
        const k = (t * 0.05 + i / 5) % 1,
          y = hz + (h - hz) * (0.12 + 0.72 * k * k);
        c.strokeStyle = o.foam;
        c.globalAlpha = Math.sin(k * Math.PI) * 0.45;
        c.lineWidth = 0.6 + k * 2.6;
        c.beginPath();
        for (let x = 0; x <= w + 12; x += 12) {
          const yy = y + Math.sin(x * 0.012 + i * 2 + t * 0.5) * (1 + k * 6) + Math.sin(x * 0.04 - t) * k * 2;
          x ? c.lineTo(x, yy) : c.moveTo(x, yy);
        }
        c.stroke();
      }
      c.globalAlpha = 1;
      /* светящийся планктон */
      for (const [x, y, p, z] of s.M) glow(c, x - E.px * 12, y, 5 * z, 'rgba(110,255,240,.9)', Math.max(0, Math.sin(t * 1.1 + p)) * (0.5 + E.hi * 0.6));
      lput(c, s.shore, E, 18);
      for (const [l, x, p] of s.palms) sway(c, l, -OX - E.px * 24, 0, x - E.px * 24, h, Math.sin(t * 0.55 + p) * 0.008 + E.beat * 0.004);
    }
  });
  SC.sunsetsea = sea({
    r: 0.115,
    bx: 0.52,
    by: 0.55,
    ix: 0.2,
    ca: 0.55,
    sky: [[0, '#2c1450'], [0.35, '#8a2f6c'], [0.68, '#f0665a'], [0.9, '#ffb35c'], [1, '#ffe09a']],
    body: ['#fffbe0', '#ffc65a', 'rgba(255,214,120,.2)'],
    glow: 'rgba(255,170,90,.8)',
    cloud: ['rgba(150,70,120,.8)', 'rgba(255,164,110,.85)'],
    isle: [[0, '#5c2347'], [1, '#8b3a50']],
    sea: ['#ffb070', '#a8416a', '#2a1240'],
    glit: 'rgba(255,226,150,.95)',
    foam: '#ffe6c8',
    shore: [[0, '#3a1530'], [1, '#160818']],
    palm: '#170716'
  });
  SC.lagoon = sea({
    r: 0.07,
    bx: 0.6,
    by: 3.6,
    ix: 0.28,
    ca: 0.3,
    stars: 1,
    night: 1,
    sky: [[0, '#03101f'], [0.4, '#073448'], [0.78, '#128093'], [1, '#7fe3dc']],
    body: ['#ffffff', '#d3fbff', 'rgba(130,190,200,.35)'],
    glow: 'rgba(150,240,245,.7)',
    cloud: ['rgba(30,110,130,.7)', 'rgba(130,225,225,.6)'],
    isle: [[0, '#06303a'], [1, '#0d5560']],
    sea: ['#5fd9d3', '#0d7f93', '#04263a'],
    glit: 'rgba(210,255,250,.9)',
    foam: '#d8fffb',
    shore: [[0, '#0a3a44'], [1, '#031419']],
    palm: '#031218'
  });

  /* ---------- лес ---------- */
  /* хвойный лес в тумане: четыре ряда елей, между ними дымка и лучи. o: sky, L — цвета рядов от дальнего к ближнему, fog, ray, snow, fly */
  const wood = o => ({
    fx: { bloom: 0.14, vig: 0.55 },
    init(w, h, rnd) {
      const U = Math.min(h, w * 1.05),
        s = {};
      s.sky = daySky(w, h, h * 0.78, o.sky);
      s.st = o.snow ? mkStars(cl((w * h) / 7000, 50, 220), w, h, 0.45, rnd) : [];
      s.R = o.L.map(([col, dark, snow, ground], i) =>
        wide(w, h, q => {
          const base = 0.72 + i * 0.09,
            k = [0.2, 0.32, 0.52, 0.95][i],
            g = hills(q, w, h, base, 0.06, rnd, [[0, ground], [1, dark]], null, 0.3),
            n = Math.round((w / U) * [34, 20, 11, 4][i]);
          for (let j = 0; j < n; j++) {
            let x = w * ((j + 0.2 + rnd() * 0.6) / n);
            /* передний ряд расступается: середина открыта */
            if (i === 3) x = j % 2 ? w * (0.84 + rnd() * 0.2) : w * (rnd() * 0.2 - 0.04);
            else if (i === 2 && Math.abs(x / w - 0.5) < 0.14) continue;
            spruce(q, x, g(x) + U * 0.015 + (i === 3 ? U * 0.1 : 0), U * k * (0.7 + rnd() * 0.45), col, dark, o.snow ? snow : '', rnd);
          }
        })
      );
      /* тропинка света на поляне и цветы */
      s.F = o.snow ? mkSnow(w, h, Math.round(cl((w * h) / 6000, 60, 220))) : [];
      s.fl = o.snow ? [] : [...Array(Math.round(cl(w / 26, 22, 60)))].map(() => [R(0, w), R(0.35, 0.97) * h, R(0, TAU), R(0.5, 1.5)]);
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      const lx = w * 0.56 - E.px * 4,
        ly = h * 0.2;
      put(c, s.sky, 0, 0);
      drawStars(c, s.st, t, E.hi);
      glow(c, lx, ly, h * 0.55, o.light, 0.6 + E.b * 0.3);
      glow(c, lx, ly, h * 0.075, '#ffffff', 0.95);
      s.R.forEach((l, i) => {
        lput(c, l, E, 5 + i * 8);
        if (i === 3) return;
        fog(c, w, h * (0.7 + i * 0.09), h * 0.09, o.fog, i % 2 ? -t : t, 0.3 - i * 0.05, 6);
        if (i === 1) {
          /* косые лучи сквозь ветви */
          c.globalCompositeOperation = 'lighter';
          for (let k = 0; k < 7; k++) {
            const a = -0.62 + k * 0.21 + Math.sin(t * 0.11 + k) * 0.02,
              l2 = h * 0.95,
              ww = h * (0.03 + 0.012 * (k % 3));
            c.fillStyle = lin(c, ly, ly + l2, [[0, o.ray], [1, 'rgba(0,0,0,0)']]);
            c.globalAlpha = 0.3 + 0.2 * Math.sin(t * 0.4 + k * 1.9) + E.m * 0.25;
            poly(c, [[lx - 3, ly], [lx + 3, ly], [lx + Math.tan(a) * l2 + ww, ly + l2], [lx + Math.tan(a) * l2 - ww, ly + l2]]);
            c.fill();
          }
          c.globalAlpha = 1;
          c.globalCompositeOperation = 'source-over';
        }
      });
      if (o.snow) drawSnow(c, s.F, w, h, t, E);
      /* пыльца и мотыльки в лучах */
      for (const f of s.fl) {
        f[0] += Math.sin(t * 0.5 + f[2]) * 9 * E.dt;
        f[1] += Math.cos(t * 0.37 + f[2] * 2) * 7 * E.dt;
        glow(c, f[0] - E.px * 20, f[1], 6 * f[3], 'rgba(236,255,160,.95)', 0.25 + 0.6 * Math.max(0, Math.sin(t * 1.2 * f[3] + f[2])) + E.hi * 0.3);
      }
    }
  });
  SC.winterwood = wood({
    snow: 1,
    sky: [[0, '#071331'], [0.4, '#1c3f78'], [0.75, '#7ba6d8'], [1, '#d6e8fa']],
    light: 'rgba(205,228,255,.85)',
    ray: 'rgba(180,212,255,.32)',
    fog: 'rgba(205,226,255,.75)',
    L: [
      ['#5f86b8', '#4b70a4', 'rgba(205,224,250,.7)', '#a9c6ea'],
      ['#3a6194', '#284a7a', 'rgba(214,231,253,.85)', '#b8d2f0'],
      ['#214268', '#132c4c', '#e2eefd', '#cfe2f8'],
      ['#102640', '#081628', '#d4e4f8', '#a8c4e6']
    ]
  });
  SC.mistwood = wood({
    sky: [[0, '#0d2b22'], [0.35, '#27583f'], [0.7, '#6fa066'], [1, '#c3dc95']],
    light: 'rgba(244,240,170,.55)',
    ray: 'rgba(240,250,170,.24)',
    fog: 'rgba(222,245,190,.7)',
    L: [
      ['#79ac78', '#649a6b', '', '#9cc78a'],
      ['#417a50', '#2f6343', '', '#6fa565'],
      ['#1f5136', '#123a27', '', '#3f7a45'],
      ['#0c2b1e', '#061811', '', '#12382a']
    ]
  });
  /* кисти для файла 51c */
  Object.assign(VXK, { OX, wide, lput, hills, moon, spruce, house, windows, mkSnow, drawSnow, fog, mkBats, drawBats, dead, boughs });
}
