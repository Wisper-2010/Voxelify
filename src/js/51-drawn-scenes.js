/* ─── Нарисованные фоны: живые сцены из кода ─── */
/* ================= #Нарисованные фоны: живые сцены из кода, без картинок. Один холст за приложением. У сцены есть глубина: слои расходятся вслед за мышью (на телефоне плывут сами), яркое мягко светится, кадр завершают зерно и виньетка. Сцены слушают музыку: бас, середину, верх и удары. Без «Анимации фона», при экономии заряда или уменьшенном движении сцена рисуется один раз и стоит. На слабом устройстве картинка чуть мягче, зато плавная ================= */
{
  const cv = document.createElement('canvas');
  cv.id = 'vxsc';
  cv.setAttribute('aria-hidden', 'true');
  const g = cv.getContext('2d');
  let W = 0,
    H = 0,
    D = 1,
    Q = 1,
    T = 0,
    raf = 0,
    last = 0,
    K = '',
    S = null,
    fd = null,
    slow = 0,
    lastBeat = 0;
  const E = { px: 0, py: 0, tx: 0, ty: 0, cx: -1e4, cy: -1e4, mv: 0, b: 0, m: 0, hi: 0, beat: 0, avg: 0, dt: 0.025 };
  const E0 = { px: 0, py: 0, cx: -1e4, cy: -1e4, b: 0, m: 0, hi: 0, beat: 0, dt: 0.025 };
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const R = (a, b) => a + Math.random() * (b - a),
    TAU = Math.PI * 2,
    cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rng = seed => () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const off = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  };
  const lin = (c, y0, y1, stops) => {
    const gr = c.createLinearGradient(0, y0, 0, y1);
    stops.forEach(([o, col]) => gr.addColorStop(o, col));
    return gr;
  };
  const hlin = (c, x0, x1, stops) => {
    const gr = c.createLinearGradient(x0, 0, x1, 0);
    stops.forEach(([o, col]) => gr.addColorStop(o, col));
    return gr;
  };
  const rad = (c, x, y, r, stops) => {
    const gr = c.createRadialGradient(x, y, 0, x, y, Math.max(0.1, r));
    stops.forEach(([o, col]) => gr.addColorStop(o, col));
    return gr;
  };
  /* слой сцены в настоящем разрешении экрана: рисуется один раз, остаётся чётким и на плотных экранах. put кладёт его в обычных координатах */
  let LD = 1;
  const lay = (w, h) => {
    const o = off(w * LD, h * LD);
    o.lw = w;
    o.lh = h;
    o.getContext('2d').scale(LD, LD);
    return o;
  };
  const put = (c, o, x, y) => c.drawImage(o, x, y, o.lw || o.width, o.lh || o.height);
  /* плавный шум и его сумма из нескольких размеров: из них облака, туманности и полосы планеты. p — через сколько клеток узор повторяется по ширине */
  const noise = rnd => {
    const G = new Float32Array(4096);
    for (let i = 0; i < 4096; i++) G[i] = rnd();
    return (x, y, p) => {
      const xi = Math.floor(x),
        yi = Math.floor(y);
      let fx = x - xi,
        fy = y - yi;
      fx *= fx * (3 - 2 * fx);
      fy *= fy * (3 - 2 * fy);
      const a = ((xi % p) + p) % p,
        x0 = a & 63,
        x1 = ((a + 1) % p) & 63,
        y0 = (yi & 63) << 6,
        y1 = ((yi + 1) & 63) << 6,
        u = G[y0 + x0],
        v = G[y1 + x0];
      return (u + (G[y0 + x1] - u) * fx) * (1 - fy) + (v + (G[y1 + x1] - v) * fx) * fy;
    };
  };
  const fbm = (N, x, y, o, p) => {
    let v = 0,
      a = 0.5,
      s = 0;
    for (let i = 0; i < o; i++) {
      v += a * N(x, y, p);
      s += a;
      a *= 0.5;
      x = x * 2 + 16;
      y = y * 2 + 9;
      p *= 2;
    }
    return v / s;
  };
  const step = (a, b, v) => {
    v = cl((v - a) / (b - a), 0, 1);
    return v * v * (3 - 2 * v);
  };
  /* туманность или Млечный Путь: полоса газа под углом ang с тёмными прожилками. k — насколько полоса узкая, al — насколько яркая */
  const nebula = (w, h, rnd, ang, k, al) => {
    const nw = Math.round(Math.min(380, w / 3)),
      nh = Math.max(2, Math.round((nw * h) / w)),
      o = off(nw, nh),
      q = o.getContext('2d'),
      im = q.createImageData(nw, nh),
      d = im.data,
      N = noise(rnd),
      as = w / h,
      ca = Math.cos(ang),
      sa = Math.sin(ang),
      f = 4.4 / nh;
    for (let y = 0, i = 0; y < nh; y++)
      for (let x = 0; x < nw; x++, i += 4) {
        const X = (x / nw - 0.5) * as,
          Y = y / nh - 0.5,
          L = X * ca + Y * sa,
          A = Y * ca - X * sa,
          q1 = fbm(N, x * f, y * f, 2, 64),
          q2 = fbm(N, x * f + q1 * 3 + 7, y * f + q1 * 3 + 3, 5, 64),
          bd = Math.exp(-A * A * k);
        let v = cl((q2 - 0.3) * 2.3, 0, 1) * bd;
        v *= 1 - 0.8 * step(0.5, 0.64, fbm(N, L * 5 + q1 * 2 + 9, A * 13 + q1 * 3 + 20, 3, 64)) * Math.exp(-A * A * k * 3);
        const m = cl((q1 - 0.32) * 2.6, 0, 1),
          hot = cl((v - 0.5) * 2, 0, 1);
        d[i] = 45 + 150 * m + 60 * hot;
        d[i + 1] = 70 - 20 * m + 120 * hot;
        d[i + 2] = 200 + 20 * m + 35 * hot;
        d[i + 3] = 255 * Math.min(1, v * al);
      }
    q.putImageData(im, 0, 0);
    return o;
  };
  /* мягкие круглые огни рисуются из готовых картинок: намного дешевле нового градиента в каждом кадре */
  const GS = new Map(),
    sprite = col => {
      let o = GS.get(col);
      if (!o) {
        o = off(128, 128);
        const q = o.getContext('2d');
        q.fillStyle = rad(q, 64, 64, 64, [
          [0, col],
          [1, 'rgba(0,0,0,0)']
        ]);
        q.fillRect(0, 0, 128, 128);
        if (GS.size > 200) GS.clear();
        GS.set(col, o);
      }
      return o;
    };
  const glow = (c, x, y, r, col, a) => {
    if (r <= 0 || a <= 0) return;
    c.globalAlpha = Math.min(1, a);
    c.drawImage(sprite(col), x - r, y - r, r * 2, r * 2);
    c.globalAlpha = 1;
  };
  const blob = (c, x, y, rx, ry, col, a) => {
    if (rx <= 0 || a <= 0) return;
    c.globalAlpha = Math.min(1, a);
    c.drawImage(sprite(col), x - rx, y - ry, rx * 2, ry * 2);
    c.globalAlpha = 1;
  };
  const poly = (c, P) => {
    c.beginPath();
    P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  };
  /* звёзды: небо постоянное, каждая мерцает сама */
  const mkStars = (n, w, h, yMax, rnd) =>
    [...Array(Math.round(n))].map(() => ({
      x: rnd() * w,
      y: rnd() * h * yMax,
      s: rnd() < 0.1 ? 2 : rnd() < 0.3 ? 1.4 : 1,
      p: rnd() * TAU,
      v: 0.6 + rnd() * 2.2,
      c: rnd() < 0.15 ? '#ffd6f5' : rnd() < 0.3 ? '#c7d2ff' : '#f5edff'
    }));
  const drawStars = (c, L, t, hi) => {
    for (const s of L) {
      c.globalAlpha = (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * s.v + s.p))) * (1 + (hi || 0) * 0.4);
      c.fillStyle = s.c;
      c.fillRect(s.x, s.y, s.s, s.s);
      if (s.s > 1.9) {
        c.globalAlpha *= 0.35;
        c.fillRect(s.x - 2, s.y + 0.5, s.s + 4, 1);
        c.fillRect(s.x + 0.5, s.y - 2, 1, s.s + 4);
      }
    }
    c.globalAlpha = 1;
  };
  /* хребет холмов или гор из нескольких волн, каждый раз один и тот же */
  const ridge = (w, base, amp, rnd, shape, det) => {
    const P = [],
      st = Math.max(3, w / 220),
      p = [...Array(6)].map(() => rnd() * TAU),
      f = TAU / w,
      d = det == null ? 1 : det;
    for (let x = -st; x <= w + st; x += st) {
      const u =
        0.5 +
        0.24 * Math.sin(x * f * 1.3 + p[0]) +
        0.13 * Math.sin(x * f * 3.1 + p[1]) +
        0.07 * Math.sin(x * f * 7.3 + p[2]) +
        d * (0.045 * Math.sin(x * f * 17 + p[3]) + 0.022 * Math.sin(x * f * 43 + p[4]) + 0.01 * Math.sin(x * f * 97 + p[5]));
      P.push([x, base - amp * u * (shape ? shape(x / w) : 1)]);
    }
    return P;
  };
  const fillRidge = (q, P, bottom) => {
    q.beginPath();
    q.moveTo(P[0][0], bottom);
    for (const [x, y] of P) q.lineTo(x, y);
    q.lineTo(P[P.length - 1][0], bottom);
    q.closePath();
  };
  /* сосна с рваными ярусами */
  const pine = (q, x, y, hh, col) => {
    q.fillStyle = col;
    const wd = hh * 0.3,
      n = Math.max(6, Math.min(13, Math.round(hh / 9))),
      sd = Math.sin(x * 12.9898) * 43758.5453,
      rn = k => {
        const v = Math.sin(sd + k * 78.233) * 43758.5453;
        return v - Math.floor(v);
      };
    /* ель: тонкий ствол и ярусы свисающих лап с рваными краями, снизу широкие, вверху острие */
    q.fillRect(x - hh * 0.018, y - hh * 0.12, hh * 0.036, hh * 0.14);
    q.beginPath();
    q.moveTo(x, y - hh * 1.02);
    q.lineTo(x + hh * 0.03, y - hh * 0.86);
    q.lineTo(x - hh * 0.03, y - hh * 0.86);
    q.closePath();
    q.fill();
    for (let k = 0; k < n; k++) {
      const f = (k + 1) / n,
        yy = y - hh * 0.9 + hh * 0.82 * f,
        ww = wd * (0.18 + 0.82 * f) * (1 + 0.16 * (rn(k) - 0.5)),
        dr = hh * 0.05 * (0.6 + f),
        th = ((hh * 0.9) / n) * 1.5;
      for (const s of [-1, 1]) {
        const w2 = ww * (1 + 0.12 * (rn(k + s * 7) - 0.5));
        q.beginPath();
        q.moveTo(x, yy - th);
        q.quadraticCurveTo(x + s * w2 * 0.55, yy - th * 0.55, x + s * w2, yy + dr * 0.25);
        const m = 4 + Math.round(f * 4);
        for (let j = 1; j <= m; j++) {
          const u = 1 - j / m,
            px = x + s * w2 * u,
            py = yy + dr * Math.sin(u * Math.PI * 0.9) * 0.6 + (j % 2 ? dr * 0.45 : 0);
          q.lineTo(px, py);
        }
        q.lineTo(x, yy);
        q.closePath();
        q.fill();
      }
    }
    /* слабый свет сверху каждого яруса */
    q.save();
    q.strokeStyle = `rgba(235,225,255,${hh > 260 ? 0 : 0.07})`;
    q.lineWidth = Math.max(0.6, hh * 0.008);
    for (let k = 1; k < n; k += 2) {
      const f = (k + 1) / n,
        yy = y - hh * 0.9 + hh * 0.82 * f,
        ww = wd * (0.18 + 0.82 * f),
        th = ((hh * 0.9) / n) * 1.5;
      q.beginPath();
      q.moveTo(x, yy - th);
      q.quadraticCurveTo(x + ww * 0.55, yy - th * 0.55, x + ww * 0.95, yy);
      q.stroke();
    }
    q.restore();
    q.fillStyle = col;
  };
  /* пальма: изогнутый ствол с кольцами и длинные свисающие листья */
  const palm = (q, x, y, hh, lean, col, rnd) => {
    q.strokeStyle = col;
    q.fillStyle = col;
    q.lineCap = 'round';
    const tx = x + lean * hh,
      ty = y - hh,
      bx = u => x + (tx - x) * u + Math.sin(u * Math.PI) * lean * hh * 0.3,
      by = u => y - hh * u;
    for (let i = 0; i < 30; i++) {
      const f = i / 30,
        f2 = (i + 1) / 30;
      q.lineWidth = hh * 0.05 * (1 - f * 0.55);
      q.beginPath();
      q.moveTo(bx(f), by(f));
      q.lineTo(bx(f2), by(f2));
      q.stroke();
    }
    const n = 10;
    for (let k = 0; k < n; k++) {
      const a = -Math.PI / 2 + (k / (n - 1) - 0.5) * Math.PI * 1.35 + (rnd() - 0.5) * 0.25,
        L = hh * (0.4 + rnd() * 0.18),
        dr = 0.8 + rnd() * 0.6,
        pts = [];
      for (let j = 0; j <= 18; j++) {
        const u = j / 18;
        pts.push([tx + Math.cos(a) * L * u, ty + Math.sin(a) * L * u + dr * L * u * u * 0.55]);
      }
      q.lineWidth = hh * 0.013;
      poly(q, pts);
      q.stroke();
      q.lineWidth = hh * 0.0075;
      for (let j = 2; j < 18; j++) {
        const [p0, p1] = pts[j],
          [r0, r1] = pts[j + 1],
          dx = r0 - p0,
          dy = r1 - p1,
          l = Math.hypot(dx, dy) || 1,
          nx = -dy / l,
          ny = dx / l,
          len = L * 0.17 * Math.sin((Math.PI * j) / 18);
        q.beginPath();
        q.moveTo(p0, p1);
        q.lineTo(p0 + nx * len + (dx / l) * len * 0.5, p1 + ny * len + (dy / l) * len * 0.5 + len * 0.45);
        q.moveTo(p0, p1);
        q.lineTo(p0 - nx * len + (dx / l) * len * 0.5, p1 - ny * len + (dy / l) * len * 0.5 + len * 0.45);
        q.stroke();
      }
    }
    q.beginPath();
    q.arc(tx, ty + hh * 0.025, hh * 0.026, 0, TAU);
    q.arc(tx + hh * 0.035, ty + hh * 0.035, hh * 0.022, 0, TAU);
    q.arc(tx - hh * 0.03, ty + hh * 0.04, hh * 0.02, 0, TAU);
    q.fill();
  };
  /* тонкий яркий край на светлой стороне силуэта */
  const rim = (src, col, dx, dy) => {
    const z = src.lw ? src.width / src.lw : 1,
      o = off(src.width, src.height),
      q = o.getContext('2d');
    q.drawImage(src, 0, 0);
    q.globalCompositeOperation = 'source-in';
    q.fillStyle = col;
    q.fillRect(0, 0, o.width, o.height);
    const f = off(src.width, src.height),
      r = f.getContext('2d');
    r.drawImage(o, dx * z, dy * z);
    r.drawImage(src, 0, 0);
    f.lw = src.lw;
    f.lh = src.lh;
    return f;
  };
  /* отражение всего, что выше y0, в ряби воды под ним */
  const REF = off(1, 1);
  const reflect = (c, w, h, y0, a, t, amp) => {
    const cvs = c.canvas,
      K0 = cvs.width / w,
      sh = Math.min(y0, h - y0);
    if (sh < 2) return;
    const k = Math.min(1, K0) * 0.5,
      rw = Math.max(1, Math.round(w * k)),
      rh = Math.max(1, Math.ceil(sh * k));
    if (REF.width !== rw || REF.height !== rh) {
      REF.width = rw;
      REF.height = rh;
    }
    const q = REF.getContext('2d');
    q.globalCompositeOperation = 'copy';
    q.drawImage(cvs, 0, Math.max(0, Math.floor((y0 - sh) * K0)), cvs.width, Math.ceil(sh * K0), 0, 0, rw, rh);
    c.save();
    c.globalAlpha = a;
    const st = 3;
    for (let y = 0; y < sh; y += st) {
      const f = y / sh,
        dx = (Math.sin((y * 0.8) / (1 + f * 3) - t * 3.2) + 0.6 * Math.sin(y * 0.21 + t * 1.4)) * amp * (0.3 + f * 1.4),
        sy = Math.max(0, (sh - y - st) * k);
      c.drawImage(REF, 0, sy, rw, st * k, dx, y0 + y, w, st + 0.6);
    }
    c.restore();
  };
  /* последние штрихи кадра: мягкое свечение яркого, потом виньетка с зерном. Виньетка и зерно рисуются один раз на размер окна и дальше накладываются готовой картинкой */
  const BL = off(1, 1),
    VG = new Map(),
    GRN = (() => {
      const o = off(512, 512),
        q = o.getContext('2d'),
        d = q.createImageData(512, 512);
      for (let i = 0; i < d.data.length; i += 4) {
        const v = Math.random();
        d.data[i] = d.data[i + 1] = d.data[i + 2] = v < 0.5 ? 0 : 255;
        d.data[i + 3] = v < 0.5 ? v * 13 : (v - 0.5) * 9;
      }
      q.putImageData(d, 0, 0);
      return o;
    })();
  const vign = (W, H, v) => {
    const k = W + 'x' + H + ':' + v;
    let o = VG.get(k);
    if (!o) {
      o = off(W, H);
      const q = o.getContext('2d');
      q.fillStyle = rad(q, W / 2, H / 2, Math.hypot(W, H) * 0.6, [
        [0, 'rgba(0,0,0,0)'],
        [0.6, 'rgba(0,0,0,0)'],
        [1, `rgba(4,0,12,${v})`]
      ]);
      q.fillRect(0, 0, W, H);
      q.fillStyle = q.createPattern(GRN, 'repeat');
      q.fillRect(0, 0, W, H);
      if (VG.size > 2) VG.clear();
      VG.set(k, o);
    }
    return o;
  };
  const finish = (c, w, h, o) => {
    const cvs = c.canvas;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    if (o.bloom) {
      const fresh = BL._c !== c || !(c._fn = !c._fn);
      BL._c = c;
      const sw = Math.max(2, Math.round(cvs.width / 6)),
        sh = Math.max(2, Math.round(cvs.height / 6));
      if (BL.width !== sw || BL.height !== sh) {
        BL.width = sw;
        BL.height = sh;
      }
      const q = BL.getContext('2d');
      /* свечение плавное, поэтому считается через кадр */
      if (fresh) {
        q.globalCompositeOperation = 'copy';
        q.filter = 'brightness(.8) contrast(2.3) saturate(1.3) blur(3px)';
        q.drawImage(cvs, 0, 0, sw, sh);
        q.filter = 'none';
      }
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = o.bloom;
      c.drawImage(BL, 0, 0, cvs.width, cvs.height);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
    }
    c.drawImage(vign(cvs.width, cvs.height, o.vig == null ? 0.6 : o.vig), 0, 0);
    c.restore();
  };

  /* #сакура для дневных сцен. Цветок из пяти лепестков → пучок из цветков → ветка, усыпанная пучками. Пучки рисуются один раз, поэтому на ветке могут быть тысячи цветков */
  const SAK = [
      ['#7c2a4a', '#a44c6e', '#bd6c8b'],
      ['#a83e64', '#d07a98', '#e29db3'],
      ['#c25a7e', '#ec9fb6', '#f6c3cf'],
      ['#d57593', '#f8c4d1', '#ffebee']
    ],
    WEEP = [
      ['#6d1240', '#96245a', '#b33a70'],
      ['#8c1c50', '#c03c78', '#d95e92'],
      ['#a62a60', '#dc5a90', '#f088b0'],
      ['#c04076', '#f080aa', '#ffb8d0']
    ];
  const flower = (q, x, y, r, rot, sq, col) => {
    q.save();
    q.translate(x, y);
    q.rotate(rot);
    q.scale(1, sq);
    q.fillStyle = rad(q, 0, 0, r, [
      [0, col[0]],
      [0.22, col[1]],
      [0.6, col[2]],
      [1, col[2]]
    ]);
    for (let i = 0; i < 5; i++) {
      q.rotate(TAU / 5);
      q.beginPath();
      q.moveTo(0, 0);
      q.bezierCurveTo(-r * 0.62, -r * 0.35, -r * 0.5, -r * 0.98, -r * 0.13, -r);
      q.lineTo(0, -r * 0.86);
      q.lineTo(r * 0.13, -r);
      q.bezierCurveTo(r * 0.5, -r * 0.98, r * 0.62, -r * 0.35, 0, 0);
      q.fill();
    }
    q.fillStyle = col[0];
    for (let i = 0; i < 6; i++) {
      q.beginPath();
      q.arc(Math.cos(i * 1.05) * r * 0.26, Math.sin(i * 1.05) * r * 0.26, r * 0.055, 0, TAU);
      q.fill();
    }
    q.restore();
  };
  /* три набора пучков: в тени, обычные, на солнце. r — радиус пучка на экране */
  const mkTufts = (r, pal, rnd) =>
    [0, 1, 2].map(sh =>
      [...Array(7)].map(() => {
        const o = lay(r * 2.6, r * 2.6),
          q = o.getContext('2d'),
          L = [];
        q.translate(r * 1.3, r * 1.3);
        q.strokeStyle = '#5d3140';
        q.lineWidth = r * 0.03;
        for (let i = 0; i < 5; i++) {
          const a = rnd() * TAU,
            d = r * (0.85 + rnd() * 0.3);
          q.beginPath();
          q.moveTo(0, 0);
          q.lineTo(Math.cos(a) * d, Math.sin(a) * d);
          q.stroke();
          q.fillStyle = pal[1][0];
          q.beginPath();
          q.ellipse(Math.cos(a) * d, Math.sin(a) * d, r * 0.09, r * 0.06, a, 0, TAU);
          q.fill();
        }
        for (let i = 0; i < 15; i++) {
          const a = rnd() * TAU,
            d = Math.sqrt(rnd()) * r * 0.9;
          L.push([Math.cos(a) * d, Math.sin(a) * d * 0.9]);
        }
        L.sort((a, b) => b[1] - a[1]);
        L.forEach(([x, y], i) => {
          const k = cl(
            sh + (y < -r * 0.25 && rnd() < 0.7 ? 1 : 0) + (rnd() < 0.15 ? 1 : 0) - (y > r * 0.3 && rnd() < 0.7 ? 1 : 0),
            0,
            3
          );
          flower(q, x, y, r * (0.24 + rnd() * 0.09), rnd() * TAU, 0.55 + rnd() * 0.45, pal[k]);
        });
        return o;
      })
    );
  /* ветка с побегами. o: r — размер пучка, lv — сколько раз ветвится, from — с какой доли главной ветки идут цветы, den — густота, g — куда клонятся концы (больше нуля вниз), sh(x, y) — освещённость от 0 до 2 */
  const bough = (x, y, a, len, wd, rnd, o) => {
    const B = { S: [], F: [] },
      go = (x, y, a, len, wd, lv) => {
        const n = Math.max(6, Math.round(len / (o.r * 0.75))),
          st = len / n;
        let side = rnd() < 0.5 ? 1 : -1,
          bend = (rnd() - 0.5) * 0.12;
        for (let i = 0; i < n; i++) {
          const f = i / n,
            x0 = x,
            y0 = y,
            w0 = wd * (1 - 0.8 * f);
          bend = bend * 0.8 + (rnd() - 0.5) * 0.13;
          a += bend + (o.g || 0) * (0.3 + f) * Math.cos(a) * 0.05;
          x += Math.cos(a) * st;
          y += Math.sin(a) * st;
          B.S.push([x0, y0, x, y, w0]);
          if (lv < o.lv && f > 0.12 && rnd() < (lv ? 0.3 : 0.42)) {
            side = -side;
            go(x, y, a + side * (0.35 + rnd() * 0.65), len * (0.24 + rnd() * 0.3) * (1 - 0.35 * f), w0 * 0.6, lv + 1);
          }
          if (lv ? f > 0.2 : f > o.from) {
            const m = (o.den || 1) * (lv === o.lv ? 1.5 : 1) * (0.5 + f);
            for (let j = m; j > 0; j--)
              if (rnd() < j) {
                const d = o.r * (0.2 + rnd() * 0.95),
                  b = rnd() * TAU,
                  fx = x + Math.cos(b) * d,
                  fy = y + Math.sin(b) * d;
                B.F.push([
                  fx,
                  fy,
                  0.6 + rnd() * 0.6,
                  cl(Math.round((o.sh ? o.sh(fx, fy) : 1) + (rnd() - 0.5) * 1.5 - Math.sin(b) * 0.4), 0, 2)
                ]);
              }
          }
        }
      };
    go(x, y, a, len, wd, 0);
    return B;
  };
  const drawBough = (q, B, T, rnd, wood) => {
    const W = T[0][0].lw,
      fl = ([x, y, k, s]) => {
        const t = T[s][(rnd() * T[s].length) | 0],
          z = W * k;
        q.drawImage(t, x - z / 2, y - z / 2, z, z);
      };
    B.F.forEach(f => f[3] === 0 && fl(f));
    q.lineCap = 'round';
    for (const [c, k, up] of [
      [wood || '#241519', 1, 0],
      ['#5f4142', 0.34, 0.26]
    ]) {
      q.strokeStyle = c;
      for (const [x0, y0, x1, y1, w] of B.S) {
        if (up && w < 2) continue;
        q.lineWidth = Math.max(0.7, w * k);
        q.beginPath();
        q.moveTo(x0, y0 - w * up);
        q.lineTo(x1, y1 - w * up);
        q.stroke();
      }
    }
    B.F.forEach(f => f[3] === 1 && fl(f));
    B.F.forEach(f => f[3] === 2 && fl(f));
  };
  /* дневное небо и перистые облака. Облака бесшовные: могут плыть вбок без конца */
  const daySky = (w, h, hor, st) => {
    const o = lay(w, h),
      q = o.getContext('2d');
    q.fillStyle = lin(q, 0, hor, st);
    q.fillRect(0, 0, w, h);
    return o;
  };
  const cirrus = (w, h, rnd, al) => {
    const nw = Math.round(Math.min(1000, w)),
      nh = Math.max(2, Math.round((nw * h) / w)),
      o = off(nw, nh),
      q = o.getContext('2d'),
      im = q.createImageData(nw, nh),
      d = im.data,
      N = noise(rnd),
      as = h / w;
    for (let y = 0, i = 0; y < nh; y++)
      for (let x = 0; x < nw; x++, i += 4) {
        const X = (x / nw) * 4,
          Y = (y / nh) * as * 4,
          b = fbm(N, X, Y * 2 + 5, 3, 4),
          f = fbm(N, X * 2 + b * 2.4, Y * 9 + b * 5 + X * 0, 6, 8),
          v = step(0.42, 0.72, b) * step(0.36, 0.8, f);
        d[i] = d[i + 1] = d[i + 2] = 255;
        d[i + 3] = 255 * Math.min(1, v * al) * step(1, 0.75, y / nh);
      }
    q.putImageData(im, 0, 0);
    o.lw = w;
    o.lh = h;
    return o;
  };
  /* летящие лепестки: крутятся и переворачиваются, ближние крупнее и чуть размыты */
  const PET = ['#f7b3c8', '#ec7fa2', '#ffd6e1', '#df5f88'].map(col =>
    [0, 2.2].map(b => {
      const o = off(64, 64),
        q = o.getContext('2d');
      if (b) q.filter = `blur(${b}px)`;
      q.translate(32, 32);
      q.fillStyle = lin(q, -24, 24, [
        [0, '#fff0f4'],
        [0.35, col],
        [1, col]
      ]);
      q.beginPath();
      q.moveTo(0, 22);
      q.bezierCurveTo(-24, 8, -20, -20, -6, -23);
      q.lineTo(0, -16);
      q.lineTo(7, -22);
      q.bezierCurveTo(21, -16, 20, 10, 0, 22);
      q.fill();
      return o;
    })
  );
  const mkPetals = (n, w, h) =>
    [...Array(n)].map((_, i) => {
      const z = i < n * 0.08 ? R(1.7, 2.5) : R(0.35, 1.1);
      return {
        x: R(-0.1, 1.05) * w,
        y: R(0, h),
        z,
        a: R(0, TAU),
        va: R(-1.6, 1.6),
        f: R(0, TAU),
        vf: R(1, 3.4),
        c: PET[(Math.random() * 4) | 0][z > 1.6 ? 1 : 0]
      };
    });
  const drawPetals = (c, L, w, h, t, E) => {
    const dt = E.dt,
      wind = 26 + 16 * Math.sin(t * 0.23) + E.beat * 60 + E.b * 24;
    for (const p of L) {
      p.x -= (wind + Math.sin(t * 0.9 + p.f) * 18) * p.z * dt;
      p.y += (15 + 12 * Math.sin(t * 1.3 + p.f * 2)) * p.z * dt + 6 * dt;
      p.a += p.va * dt;
      p.f += p.vf * dt;
      if (p.y > h + 30 || p.x < -40) {
        p.x = R(0.1, 1.25) * w;
        p.y = p.x > w ? R(0, h * 0.8) : -30;
        if (p.x > w) p.x = w + 30;
      }
      const s = 12 * p.z;
      c.save();
      c.translate(p.x - E.px * 14 * p.z, p.y);
      c.rotate(p.a);
      c.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(p.f)));
      c.globalAlpha = p.z > 1.6 ? 0.8 : 0.95;
      c.drawImage(p.c, -s / 2, -s / 2, s, s);
      c.restore();
    }
    c.globalAlpha = 1;
  };
  /* слой покачивается на ветру: (cx, cy) — место, где ветка держится */
  const sway = (c, o, x, y, cx, cy, a) => {
    c.save();
    c.translate(cx, cy);
    c.rotate(a);
    c.translate(-cx, -cy);
    put(c, o, x, y);
    c.restore();
  };

  const SC = {
    /* #синтвейв: мерцающее полосатое солнце, город на горизонте, горы из линий, пальмы, бесконечная сетка */
    synth: {
      fx: { bloom: 0.55, vig: 0.55 },
      init(w, h, rnd) {
        const hz = h * (w > h ? 0.6 : 0.56),
          U = Math.min(w, h) / 100,
          X = w * 1.12;
        const CH = h * 0.1,
          city = lay(X, CH),
          q = city.getContext('2d');
        {
          let x = 0;
          while (x < X) {
            const bw = U * (1.2 + rnd() * 3.5),
              bh = CH * (0.15 + rnd() * 0.85);
            q.fillStyle = '#24083f';
            q.fillRect(x, CH - bh, bw, bh);
            q.fillStyle = 'rgba(255,190,240,.8)';
            for (let i = 0; i < (bw * bh) / (U * U * 1.6); i++)
              if (rnd() < 0.55) q.fillRect(x + rnd() * bw, CH - rnd() * bh, 1.3, 1.3);
            if (rnd() < 0.2) {
              q.fillStyle = '#24083f';
              q.fillRect(x + bw / 2 - 0.6, CH - bh - U * 2, 1.2, U * 2);
            }
            x += bw + rnd() * U * 0.6;
          }
        }
        const mk = (P, top, c1, c2, edge, wire) => {
          const o = lay(X, h),
            r = o.getContext('2d');
          fillRidge(r, P, hz + 2);
          r.fillStyle = lin(r, top, hz, [
            [0, c1],
            [1, c2]
          ]);
          r.fill();
          if (wire) {
            r.save();
            fillRidge(r, P, hz + 2);
            r.clip();
            r.strokeStyle = wire;
            r.lineWidth = 1;
            for (let k = 1; k < 7; k++) {
              r.globalAlpha = 1 - k / 8;
              r.beginPath();
              P.forEach(([x, y], i) => {
                const yy = y + ((hz - y) * k) / 7;
                i ? r.lineTo(x, yy) : r.moveTo(x, yy);
              });
              r.stroke();
            }
            r.globalAlpha = 0.6;
            for (let i = 0; i < P.length; i += 4) {
              r.beginPath();
              r.moveTo(P[i][0], P[i][1]);
              r.lineTo(P[i][0] + (P[i][0] - X / 2) * 0.15, hz);
              r.stroke();
            }
            r.restore();
          }
          r.strokeStyle = edge;
          r.lineWidth = 2;
          r.shadowColor = edge;
          r.shadowBlur = 10;
          poly(r, P);
          r.stroke();
          return o;
        };
        const A = Math.min(h, w * 0.9),
          m1 = mk(
            ridge(X, hz, A * 0.2, rnd, null, 1.3),
            hz - A * 0.2,
            '#3b0f63',
            '#1a0533',
            'rgba(255,110,220,.9)',
            'rgba(255,90,210,.45)'
          );
        const m2 = mk(
          ridge(X, hz, A * 0.3, rnd, u => Math.pow(Math.abs(u - 0.5) * 2, 1.6) + 0.05, 1.6),
          hz - A * 0.3,
          '#2a0848',
          '#0e021e',
          'rgba(180,120,255,.8)',
          'rgba(160,100,255,.35)'
        );
        const pl = lay(X, h),
          pq = pl.getContext('2d'),
          big = w > h ? Math.min(h * 0.62, w * 0.5) : w * 0.9;
        palm(pq, X * 0.02, h * 1.02, big, 0.22, '#07010f', rnd);
        palm(pq, X * 0.1, h * 1.03, big * 0.7, 0.12, '#07010f', rnd);
        palm(pq, X * 0.985, h * 1.02, big * 0.92, -0.24, '#07010f', rnd);
        if (w > h) palm(pq, X * 0.9, h * 1.04, big * 0.62, -0.1, '#07010f', rnd);
        return {
          hz,
          U,
          X,
          city,
          m1,
          m2,
          palms: rim(pl, 'rgba(255,90,200,.55)', -1.2, -0.6),
          st: mkStars((w * h) / 3500, w, h, 0.55, rnd),
          sun: null,
          sr: 0,
          ss: null,
          nss: 10
        };
      },
      scDraw(c, w, h, t, s, E) {
        const hz = s.hz,
          px = E.px,
          py = E.py,
          ox = (s.X - w) / 2;
        c.fillStyle = lin(c, 0, hz, [
          [0, '#04011a'],
          [0.4, '#180640'],
          [0.72, '#4c0f68'],
          [0.92, '#b0247f'],
          [1, '#ff5aa8']
        ]);
        c.fillRect(0, 0, w, hz + 2);
        c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 5; i++) {
          const y = hz * (0.5 + i * 0.1) + Math.sin(t * 0.25 + i) * 5;
          c.fillStyle = lin(c, y - 16, y + 16, [
            [0, 'rgba(255,80,180,0)'],
            [0.5, 'rgba(255,80,180,.06)'],
            [1, 'rgba(255,80,180,0)']
          ]);
          c.fillRect(0, y - 16, w, 32);
        }
        c.globalCompositeOperation = 'source-over';
        c.save();
        c.translate(-px * w * 0.006, -py * h * 0.004);
        drawStars(c, s.st, t, E.hi);
        c.restore();
        if (t > s.nss && !s.ss) {
          s.nss = t + R(5, 12);
          s.ss = { x: R(w * 0.2, w), y: R(0, hz * 0.4), k: 0 };
        }
        if (s.ss) {
          const m = s.ss;
          m.k += E.dt * 1.4;
          const x = m.x - m.k * w * 0.5,
            y = m.y + m.k * hz * 0.25;
          c.strokeStyle = hlin(c, x, x + w * 0.08, [
            [0, 'rgba(255,255,255,.95)'],
            [1, 'rgba(255,120,220,0)']
          ]);
          c.lineWidth = 1.6;
          c.globalAlpha = Math.sin(Math.min(1, m.k) * Math.PI);
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + w * 0.08, y - hz * 0.04);
          c.stroke();
          c.globalAlpha = 1;
          if (m.k > 1) s.ss = null;
        }
        const r = Math.min(w, h) * (w > h ? 0.2 : 0.26),
          sx = w / 2 - px * w * 0.012,
          sy = hz - r * 0.36 - py * h * 0.004;
        glow(c, sx, sy, r * 3.4, 'rgba(255,50,150,.55)', 0.75 + E.b * 0.25);
        glow(c, sx, sy, r * 1.7, 'rgba(255,190,110,.4)', 0.6 + E.beat * 0.3);
        if (s.sr !== Math.round(r)) {
          s.sr = Math.round(r);
          s.sun = off(s.sr * 2, s.sr * 2);
        }
        const q = s.sun.getContext('2d'),
          d = s.sun.width;
        q.globalCompositeOperation = 'source-over';
        q.clearRect(0, 0, d, d);
        q.fillStyle = lin(q, 0, d, [
          [0, '#fff6b0'],
          [0.35, '#ffc15a'],
          [0.6, '#ff6a6a'],
          [0.8, '#ff2f8e'],
          [1, '#b5129c']
        ]);
        q.beginPath();
        q.arc(d / 2, d / 2, d / 2, 0, TAU);
        q.fill();
        q.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 9; i++) {
          const f = ((i + t * 0.45) % 9) / 9,
            y = d * (0.45 + f * 0.55),
            th = d * (0.006 + f * f * 0.06);
          q.fillRect(0, y, d, th);
        }
        for (let y = 0; y < d; y += 2) {
          const f = y / d,
            dx = f > 0.55 ? Math.sin(y * 0.14 + t * 4.5) * (f - 0.55) * 5 : 0;
          c.drawImage(s.sun, 0, y, d, 2, sx - r + dx, sy - r + y, d, 2);
        }
        c.globalAlpha = 0.9;
        put(c, s.city, -ox - px * w * 0.01, hz - s.city.lh + 1);
        c.globalAlpha = 1;
        put(c, s.m1, -ox - px * w * 0.018, -py * h * 0.003);
        put(c, s.m2, -ox - px * w * 0.034, -py * h * 0.005);
        c.fillStyle = lin(c, hz, h, [
          [0, '#2c0743'],
          [0.25, '#14022c'],
          [1, '#040009']
        ]);
        c.fillRect(0, hz, w, h - hz);
        c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 16; i++) {
          const f = i / 16,
            y = hz + (h - hz) * Math.pow(f, 1.7) + 1,
            hh = Math.max(1, (h - hz) * 0.012 * (1 + f * 3)),
            ww = r * (1.05 + f * 1.6) * (0.85 + 0.15 * Math.sin(t * 2.2 + i));
          c.globalAlpha = (1 - f) * 0.4 * (0.65 + 0.35 * Math.sin(t * 3.1 + i * 1.3)) * (1 + E.b * 0.5);
          c.fillStyle = hlin(c, sx - ww, sx + ww, [
            [0, 'rgba(255,120,60,0)'],
            [0.5, 'rgba(255,150,90,.9)'],
            [1, 'rgba(255,60,160,0)']
          ]);
          c.fillRect(sx - ww, y, ww * 2, hh);
        }
        c.globalAlpha = 1;
        const vx = w / 2 - px * w * 0.035,
          gh = h - hz,
          pulse = 0.6 + E.beat * 0.5 + E.b * 0.2;
        c.lineWidth = 1.3;
        for (let i = -34; i <= 34; i++) {
          const a = (0.5 - Math.abs(i) / 80) * pulse;
          if (a <= 0) continue;
          c.strokeStyle = `rgba(255,60,214,${a.toFixed(3)})`;
          c.beginPath();
          c.moveTo(vx + i * w * 0.009, hz);
          c.lineTo(vx + i * w * 0.12, h);
          c.stroke();
        }
        for (let k = 0; k < 20; k++) {
          const z = ((k + t * 1.3) % 20) / 20,
            y = hz + gh * Math.pow(z, 2.4);
          c.strokeStyle = `rgba(255,70,220,${((0.12 + z * 0.8) * pulse).toFixed(3)})`;
          c.lineWidth = 0.6 + z * 2.2;
          c.beginPath();
          c.moveTo(0, y);
          c.lineTo(w, y);
          c.stroke();
        }
        c.fillStyle = lin(c, hz - 8, hz + 22, [
          [0, 'rgba(255,120,220,0)'],
          [0.35, 'rgba(255,140,220,.6)'],
          [1, 'rgba(255,120,220,0)']
        ]);
        c.fillRect(0, hz - 8, w, 30);
        c.globalCompositeOperation = 'source-over';
        put(c, s.palms, -ox - px * w * 0.06, -py * h * 0.012);
        if (!c._scan) {
          const o = off(1, 3),
            r2 = o.getContext('2d');
          r2.fillStyle = 'rgba(0,0,0,.5)';
          r2.fillRect(0, 2, 1, 1);
          c._scan = c.createPattern(o, 'repeat');
        }
        c.globalAlpha = 0.12;
        c.fillStyle = c._scan;
        c.fillRect(0, 0, w, h);
        c.globalAlpha = 1;
      }
    },

    /* #ночной неоновый город под дождём: три ряда башен с окнами, вывески, щит танцует под музыку, летающие машины, прожекторы, мокрая улица всё отражает */
    city: {
      fx: { bloom: 0.6, vig: 0.55 },
      init(w, h, rnd) {
        const U = Math.min(w, h) / 100,
          X = w * 1.14,
          y0 = h * 0.86;
        const rows = [
          {
            base: h * 0.68,
            lo: 0.08,
            hi: 0.3,
            c1: '#4a2c86',
            c2: '#2c1658',
            win: 0.34,
            ws: U * 0.3,
            haze: 'rgba(150,90,210,.5)',
            par: 0.012
          },
          {
            base: h * 0.78,
            lo: 0.1,
            hi: 0.36,
            c1: '#2e1656',
            c2: '#170a30',
            win: 0.26,
            ws: U * 0.45,
            haze: 'rgba(120,60,180,.25)',
            par: 0.028
          },
          { base: y0 + 1, lo: 0.06, hi: 0.38, c1: '#1a0a30', c2: '#07020f', win: 0.14, ws: U * 0.62, haze: null, par: 0.055 }
        ].map((r, ri) => {
          const o = lay(X, h),
            q = o.getContext('2d'),
            B = [],
            Wn = [],
            ant = [],
            signs = [],
            bills = [];
          let x = -U;
          while (x < X + U) {
            const bw = U * (4 + rnd() * 9) * (1 + ri * 0.35),
              bh = h * (r.lo + rnd() * (r.hi - r.lo));
            B.push({ x, w: bw, h: bh, top: r.base - bh, kind: rnd() });
            x += bw + (rnd() < 0.4 + ri * 0.1 ? U * (0.5 + rnd() * 3 * (1 + ri)) : 0);
          }
          for (const k of B) {
            const top = k.top;
            q.fillStyle = lin(q, top, r.base, [
              [0, r.c1],
              [1, r.c2]
            ]);
            q.fillRect(k.x, top, k.w, h - top);
            if (k.kind < 0.25) {
              q.fillRect(k.x + k.w * 0.2, top - U * 2 * (1 + ri), k.w * 0.6, U * 2 * (1 + ri));
              q.fillRect(k.x + k.w * 0.4, top - U * 4.5 * (1 + ri), k.w * 0.2, U * 2.5 * (1 + ri));
            } else if (k.kind < 0.4) {
              q.beginPath();
              q.moveTo(k.x, top);
              q.lineTo(k.x + k.w / 2, top - k.w * 0.5);
              q.lineTo(k.x + k.w, top);
              q.fill();
            } else if (k.kind < 0.55) {
              q.fillRect(k.x + k.w * 0.15, top - U * 1.6, U * 1.8, U * 1.6);
              q.fillRect(k.x + k.w * 0.15 + U * 0.2, top - U * 2.4, U * 1.4, U * 0.9);
            }
            q.fillStyle = 'rgba(255,120,230,.35)';
            q.fillRect(k.x, top, Math.max(1, U * 0.12), k.h * 0.75);
            q.fillStyle = 'rgba(200,150,255,.25)';
            q.fillRect(k.x, top, k.w, Math.max(1, U * 0.1));
            if (rnd() < 0.35)
              ant.push({
                x: k.x + k.w * 0.5,
                y: top - (k.kind < 0.25 ? U * 4.5 * (1 + ri) : k.kind < 0.4 ? k.w * 0.5 : 0) - U * 2,
                p: rnd() * TAU,
                l: U * 2
              });
            const cw = r.ws,
              ch = cw * 1.5,
              gx = cw * (1.8 + rnd() * 0.6),
              gy = ch * 1.7,
              lit = r.win * (rnd() < 0.3 ? 0.12 : 0.5 + rnd() * 1.1);
            if (rnd() < 0.2) {
              q.fillStyle = ['rgba(255,61,240,.55)', 'rgba(34,211,238,.5)', 'rgba(167,139,250,.55)'][Math.floor(rnd() * 3)];
              for (let xx = k.x + k.w * 0.2; xx < k.x + k.w * 0.85; xx += k.w * 0.22)
                q.fillRect(xx, top + k.h * 0.08, Math.max(1, U * 0.12), k.h * 0.8);
              continue;
            }
            for (let yy = top + gy * 0.8; yy < r.base - gy * 0.5; yy += gy)
              for (let xx = k.x + gx * 0.5; xx < k.x + k.w - gx * 0.5; xx += gx) {
                const v = rnd();
                if (v < lit) {
                  const col = rnd() < 0.6 ? '255,205,250' : rnd() < 0.5 ? '255,214,160' : '150,230,255';
                  if (rnd() < 0.08) Wn.push({ x: xx, y: yy, w: cw, h: ch, c: `rgb(${col})`, on: true });
                  else {
                    q.fillStyle = `rgba(${col},${(0.55 + rnd() * 0.45).toFixed(2)})`;
                    q.fillRect(xx, yy, cw, ch);
                  }
                } else {
                  q.fillStyle = 'rgba(10,4,25,.5)';
                  q.fillRect(xx, yy, cw, ch);
                }
              }
            if (ri > 0 && rnd() < 0.3 && k.h > h * 0.2)
              signs.push({
                x: k.x + (rnd() < 0.5 ? -U * 1.2 : k.w + U * 0.2),
                y: top + k.h * (0.15 + rnd() * 0.3),
                w: U * (0.9 + ri * 0.4),
                h: U * (6 + rnd() * 8) * (0.7 + ri * 0.3),
                c: ['#ff3df0', '#22d3ee', '#a78bfa', '#f472b6', '#facc15'][Math.floor(rnd() * 5)],
                p: rnd() * TAU,
                f: 0,
                n: 2 + Math.floor(rnd() * 4)
              });
            if (ri === 2 && bills.length < 2 && k.w > U * 10 && rnd() < 0.5)
              bills.push({ x: k.x + k.w * 0.12, y: top + k.h * 0.12, w: k.w * 0.76, h: Math.min(k.h * 0.3, k.w * 0.45) });
          }
          /* детали: тёмная сторона и карнизы для объёма, баки, кондиционеры и перила на крышах, пожарные лестницы и витрины в ближнем ряду */
          for (const k of B) {
            const top = k.top,
              base = r.base,
              s2 = 1 + ri * 0.5;
            q.fillStyle = 'rgba(0,0,0,.22)';
            q.fillRect(k.x + k.w * 0.74, top, k.w * 0.26, base - top);
            q.fillStyle = 'rgba(210,170,255,.05)';
            for (let yy = top + U * 3 * s2; yy < base; yy += U * 3 * s2) q.fillRect(k.x, yy, k.w, Math.max(1, U * 0.12));
            if (k.kind >= 0.55 && k.w > U * 5) {
              const rt = top,
                n = 1 + Math.floor(rnd() * 3);
              q.fillStyle = r.c1;
              for (let i = 0; i < n; i++) {
                const ax = k.x + k.w * (0.1 + rnd() * 0.7),
                  aw = U * (0.8 + rnd() * 1.4) * s2,
                  ah = U * (0.5 + rnd() * 0.7) * s2;
                q.fillRect(ax, rt - ah, aw, ah);
              }
              if (ri > 0 && rnd() < 0.55) {
                const tx = k.x + k.w * (0.2 + rnd() * 0.5),
                  tw = U * 1.7 * s2,
                  th = U * 2 * s2,
                  lg = U * 1.3 * s2;
                q.fillRect(tx + tw * 0.1, rt - lg, Math.max(1, U * 0.15), lg);
                q.fillRect(tx + tw * 0.8, rt - lg, Math.max(1, U * 0.15), lg);
                q.fillRect(tx, rt - lg - th, tw, th);
                q.beginPath();
                q.ellipse(tx + tw / 2, rt - lg - th, tw / 2, tw * 0.22, 0, Math.PI, TAU);
                q.fill();
                q.fillStyle = 'rgba(200,150,255,.18)';
                q.fillRect(tx, rt - lg - th, Math.max(1, U * 0.15), th);
                q.fillStyle = r.c1;
              }
              if (ri === 2) {
                q.fillStyle = 'rgba(30,14,55,1)';
                q.fillRect(k.x, rt - U * 1.1, k.w, Math.max(1, U * 0.14));
                for (let xx = k.x; xx <= k.x + k.w; xx += U * 1.6) q.fillRect(xx, rt - U * 1.1, Math.max(1, U * 0.14), U * 1.1);
              }
            }
            if (ri === 2 && k.w > U * 9 && k.h > h * 0.18 && rnd() < 0.45) {
              const fx = k.x + k.w * (rnd() < 0.5 ? 0.08 : 0.55),
                fw = k.w * 0.34,
                st = U * 3.4;
              q.strokeStyle = 'rgba(40,20,70,1)';
              q.lineWidth = Math.max(1, U * 0.16);
              for (let yy = top + U * 5; yy < base - U * 6; yy += st) {
                q.strokeRect(fx, yy, fw, U * 0.25);
                q.beginPath();
                q.moveTo(fx + fw * 0.15, yy + st);
                q.lineTo(fx + fw * 0.85, yy + U * 0.25);
                q.stroke();
                for (let xx = fx; xx <= fx + fw; xx += U * 0.7) {
                  q.beginPath();
                  q.moveTo(xx, yy);
                  q.lineTo(xx, yy - U * 0.9);
                  q.stroke();
                }
                q.beginPath();
                q.moveTo(fx, yy - U * 0.9);
                q.lineTo(fx + fw, yy - U * 0.9);
                q.stroke();
              }
            }
            if (ri === 2 && k.w > U * 6) {
              const c = ['255,61,240', '34,211,238', '250,204,21', '167,139,250', '244,114,182'][Math.floor(rnd() * 5)],
                sy = base - U * 3.2,
                sw = k.w * 0.8,
                sx = k.x + k.w * 0.1;
              q.fillStyle = lin(q, sy, sy + U * 2.6, [
                [0, `rgba(${c},.55)`],
                [1, `rgba(${c},.12)`]
              ]);
              q.fillRect(sx, sy, sw, U * 2.6);
              q.fillStyle = `rgba(${c},.9)`;
              q.fillRect(sx - U * 0.3, sy - U * 0.5, sw + U * 0.6, U * 0.5);
              q.fillStyle = 'rgba(10,4,25,.7)';
              for (let xx = sx + sw * 0.12; xx < sx + sw; xx += sw * 0.28)
                q.fillRect(xx, sy + U * 0.6, Math.max(1, U * 0.12), U * 2);
            }
          }
          if (r.haze) {
            q.globalCompositeOperation = 'source-atop';
            q.fillStyle = lin(q, r.base - h * r.hi, r.base, [
              [0, 'rgba(0,0,0,0)'],
              [1, r.haze]
            ]);
            q.fillRect(0, 0, X, h);
          }
          return { o, Wn, ant, signs, bills, par: r.par, ri };
        });
        const cl2 = off(w / 3, h / 4),
          cq = cl2.getContext('2d');
        for (let i = 0; i < 22; i++) {
          const x = rnd() * cl2.width,
            y = rnd() * cl2.height * 0.8,
            rr = (0.08 + rnd() * 0.18) * cl2.width;
          /* края стыкуются: облака бегут по кругу */ for (const x2 of [x - cl2.width, x, x + cl2.width]) {
            cq.fillStyle = rad(cq, x2, y, rr, [
              [0, 'rgba(120,70,170,.28)'],
              [1, 'rgba(120,70,170,0)']
            ]);
            cq.fillRect(x2 - rr, y - rr, rr * 2, rr * 2);
          }
        }
        return {
          U,
          X,
          y0,
          rows,
          clouds: cl2,
          st: mkStars((w * h) / 5000, w, h, 0.45, rnd),
          cars: [...Array(Math.max(6, Math.round(w / 160)))].map(() => ({
            y: h * (0.22 + rnd() * 0.38),
            x: rnd() * w,
            v: (rnd() < 0.5 ? -1 : 1) * (40 + rnd() * 120),
            z: 0.4 + rnd() * 0.8,
            c: rnd() < 0.5 ? '#ff4d6d' : '#7dd3fc'
          })),
          beams: [
            { x: w * 0.18, p: 0, c: '200,160,255' },
            { x: w * 0.72, p: 2.2, c: '255,140,230' }
          ],
          rain: [...Array(Math.round((w * h) / 3800))].map(() => ({
            x: rnd() * w,
            y: rnd() * h,
            l: U * (1 + rnd() * 2.2),
            v: 700 + rnd() * 400,
            z: 0.4 + rnd() * 0.6
          })),
          spl: [],
          fl: 0,
          nt: 0
        };
      },
      scDraw(c, w, h, t, s, E) {
        const px = E.px,
          py = E.py,
          U = s.U,
          y0 = s.y0,
          ox = (s.X - w) / 2,
          dt = E.dt;
        c.fillStyle = lin(c, 0, y0, [
          [0, '#04021a'],
          [0.45, '#1a0742'],
          [0.8, '#4f1368'],
          [1, '#8d2a83']
        ]);
        c.fillRect(0, 0, w, y0);
        c.save();
        c.translate(-px * w * 0.004, -py * h * 0.003);
        drawStars(c, s.st, t, E.hi);
        c.restore();
        const mr = U * 5.5,
          mx = w * 0.8 - px * w * 0.008,
          my = h * 0.15;
        glow(c, mx, my, mr * 5, 'rgba(255,170,240,.3)', 1);
        c.fillStyle = '#ffe8f7';
        c.beginPath();
        c.arc(mx, my, mr, 0, TAU);
        c.fill();
        c.fillStyle = '#1c0742';
        c.beginPath();
        c.arc(mx + mr * 0.45, my - mr * 0.2, mr * 0.92, 0, TAU);
        c.fill();
        c.globalAlpha = 0.9;
        const cx = -((t * 6) % w);
        c.drawImage(s.clouds, cx - px * w * 0.01, 0, w, h * 0.6);
        c.drawImage(s.clouds, cx + w - px * w * 0.01, 0, w, h * 0.6);
        c.globalAlpha = 1;
        if (s.fl > 0) {
          c.fillStyle = `rgba(220,190,255,${(s.fl * 0.12).toFixed(3)})`;
          c.fillRect(0, 0, w, y0);
          s.fl -= dt * 3;
        } else if (Math.random() < 0.0007) s.fl = 1;
        c.globalCompositeOperation = 'lighter';
        for (const bm of s.beams) {
          const a = -Math.PI / 2 + Math.sin(t * 0.28 + bm.p) * 0.55,
            L = h * 1.1,
            sp = 0.055,
            bx = bm.x - px * w * 0.03;
          c.globalAlpha = 0.55 + E.b * 0.3;
          c.fillStyle = lin(c, y0, y0 - L * 0.9, [
            [0, `rgba(${bm.c},.22)`],
            [1, `rgba(${bm.c},0)`]
          ]);
          c.beginPath();
          c.moveTo(bx, y0);
          c.lineTo(bx + Math.cos(a - sp) * L, y0 + Math.sin(a - sp) * L);
          c.lineTo(bx + Math.cos(a + sp) * L, y0 + Math.sin(a + sp) * L);
          c.fill();
        }
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
        if (t > s.nt) {
          s.nt = t + 0.35;
          for (const r of s.rows)
            for (let i = 0; i < 2; i++) {
              const k = r.Wn[Math.floor(Math.random() * r.Wn.length)];
              if (k) k.on = !k.on;
            }
        }
        s.rows.forEach((r, ri) => {
          const dx = -ox - px * w * r.par,
            dy = -py * h * r.par * 0.3;
          put(c, r.o, dx, dy);
          for (const k of r.Wn)
            if (k.on) {
              c.fillStyle = k.c;
              c.fillRect(k.x + dx, k.y + dy, k.w, k.h);
            }
          for (const a2 of r.ant) {
            const ax = a2.x + dx,
              ay = a2.y + dy;
            c.fillStyle = '#120625';
            c.fillRect(ax - 0.6, ay, 1.2, a2.l);
            if (Math.sin(t * 3 + a2.p) > 0.2) {
              glow(c, ax, ay, U * 1.8, 'rgba(255,77,109,.9)', 0.7);
              c.fillStyle = '#ff6b84';
              c.fillRect(ax - U * 0.18, ay - U * 0.18, U * 0.36, U * 0.36);
            }
          }
          for (const g2 of r.signs) {
            if (Math.random() < 0.003) g2.f = 10;
            const on = g2.f > 0 ? (g2.f-- % 3 === 0 ? 0.1 : 1) : (0.8 + 0.2 * Math.sin(t * 2 + g2.p)) * (1 + E.b * 0.35),
              gx = g2.x + dx,
              gy = g2.y + dy;
            glow(c, gx + g2.w / 2, gy + g2.h / 2, g2.h * 0.9, g2.c, on * 0.35);
            c.globalAlpha = Math.min(1, on);
            c.strokeStyle = g2.c;
            c.lineWidth = Math.max(1, U * 0.2);
            c.strokeRect(gx, gy, g2.w, g2.h);
            c.fillStyle = g2.c;
            for (let i = 0; i < g2.n; i++) {
              const yy = gy + g2.h * (0.12 + (i * 0.8) / g2.n),
                hh = (g2.h * 0.55) / g2.n;
              c.fillRect(gx + g2.w * 0.25, yy, g2.w * 0.5, hh * 0.35);
              c.fillRect(gx + g2.w * 0.45, yy, g2.w * 0.1, hh);
            }
            c.globalAlpha = 1;
          }
          for (const bl of r.bills) {
            const bx = bl.x + dx,
              by = bl.y + dy;
            c.fillStyle = '#0b0418';
            c.fillRect(bx, by, bl.w, bl.h);
            c.save();
            c.beginPath();
            c.rect(bx, by, bl.w, bl.h);
            c.clip();
            c.fillStyle = hlin(c, bx, bx + bl.w, [
              [0, '#3b0a64'],
              [(0.5 + 0.5 * Math.sin(t * 0.7)) * 0.8 + 0.1, '#ff3da8'],
              [1, '#2a0a5e']
            ]);
            c.globalAlpha = 0.55;
            c.fillRect(bx, by, bl.w, bl.h);
            c.globalAlpha = 1;
            const n = 14,
              bw = bl.w / n;
            for (let i = 0; i < n; i++) {
              const v = cl(
                0.15 +
                  0.35 * (0.5 + 0.5 * Math.sin(t * 3.3 + i * 0.9)) +
                  E.b * 0.4 * Math.abs(Math.sin(i * 1.7)) +
                  E.m * 0.35 * Math.abs(Math.cos(i * 2.3)),
                0,
                1
              );
              c.fillStyle = lin(c, by + bl.h, by + bl.h * (1 - v), [
                [0, '#22d3ee'],
                [1, '#f0abfc']
              ]);
              c.fillRect(bx + i * bw + bw * 0.18, by + bl.h * (1 - v), bw * 0.64, bl.h * v);
            }
            c.fillStyle = 'rgba(0,0,0,.25)';
            for (let y = by; y < by + bl.h; y += 3) c.fillRect(bx, y, bl.w, 1);
            c.restore();
            c.strokeStyle = 'rgba(255,140,230,.7)';
            c.lineWidth = 1.5;
            c.strokeRect(bx, by, bl.w, bl.h);
          }
          if (ri < 2)
            for (const car of s.cars) {
              if (ri === 0 ? car.z > 0.8 : car.z <= 0.8) continue;
              car.x += car.v * dt * car.z;
              if (car.x > w + 60) car.x = -60;
              if (car.x < -60) car.x = w + 60;
              const cx2 = car.x - px * w * 0.02 * car.z,
                cy = car.y + Math.sin(t + car.x * 0.01) * 2,
                L = U * 1.5 * car.z,
                dir = Math.sign(car.v);
              c.strokeStyle = hlin(c, cx2, cx2 - dir * L * 5, [
                [0, dir > 0 ? 'rgba(255,255,255,.9)' : car.c],
                [1, 'rgba(255,255,255,0)']
              ]);
              c.lineWidth = Math.max(1, U * 0.25 * car.z);
              c.beginPath();
              c.moveTo(cx2, cy);
              c.lineTo(cx2 - dir * L * 5, cy);
              c.stroke();
              glow(c, cx2, cy, U * 1.3 * car.z, dir > 0 ? 'rgba(255,255,255,.8)' : 'rgba(255,77,109,.8)', 0.6);
            }
        });
        glow(c, w * 0.5, y0, w * 0.6, 'rgba(255,61,240,.22)', 1);
        c.fillStyle = lin(c, y0, h, [
          [0, '#12051f'],
          [1, '#030008']
        ]);
        c.fillRect(0, y0, w, h - y0);
        reflect(c, w, h, y0, 0.5, t, 1.6);
        c.globalCompositeOperation = 'lighter';
        c.fillStyle = lin(c, y0, y0 + 6, [
          [0, 'rgba(255,120,230,.35)'],
          [1, 'rgba(255,120,230,0)']
        ]);
        c.fillRect(0, y0, w, 6);
        c.globalCompositeOperation = 'source-over';
        c.lineWidth = 1;
        c.strokeStyle = 'rgba(220,205,255,.32)';
        c.beginPath();
        for (const p of s.rain) {
          p.y += p.v * dt * p.z;
          p.x += p.v * dt * 0.12 * p.z;
          if (p.y > h) {
            if (Math.random() < 0.3 && s.spl.length < 60) s.spl.push({ x: p.x, y: y0 + Math.random() * (h - y0), k: 0 });
            p.y = -p.l;
            p.x = R(-60, w);
          }
          c.moveTo(p.x, p.y);
          c.lineTo(p.x - p.l * 0.12, p.y - p.l * p.z);
        }
        c.stroke();
        c.strokeStyle = 'rgba(230,215,255,.4)';
        for (let i = s.spl.length - 1; i >= 0; i--) {
          const p = s.spl[i];
          p.k += dt * 3;
          if (p.k > 1) {
            s.spl.splice(i, 1);
            continue;
          }
          c.globalAlpha = 1 - p.k;
          c.beginPath();
          c.ellipse(p.x, p.y, U * 1.2 * p.k, U * 0.3 * p.k, 0, 0, TAU);
          c.stroke();
        }
        c.globalAlpha = 1;
      }
    },

    /* #космос: туманность с прожилками, спиральная галактика, звёзды летят мимо, планета с тонкими кольцами и луной, кометы */
    space: {
      fx: { bloom: 0.5, vig: 0.5 },
      init(w, h, rnd) {
        const M = Math.min(w, h),
          n = nebula(w, h, rnd, -0.42, 3.4, 0.55),
          N = noise(rnd);
        const gs = Math.round(M * 0.42),
          gal = off(gs, gs),
          gq = gal.getContext('2d');
        gq.globalCompositeOperation = 'lighter';
        const GR = gs / 2;
        gq.fillStyle = rad(gq, GR, GR, GR * 0.95, [
          [0, 'rgba(200,160,255,.25)'],
          [0.5, 'rgba(140,110,240,.08)'],
          [1, 'rgba(120,100,240,0)']
        ]);
        gq.save();
        gq.translate(GR, GR);
        gq.scale(1, 0.55);
        gq.translate(-GR, -GR);
        gq.fillRect(0, 0, gs, gs);
        gq.restore();
        for (let i = 0; i < 7000; i++) {
          const arm = i % 3,
            rr = Math.pow(rnd(), 0.8) * GR * 0.95,
            f = rr / GR,
            ang = (arm * TAU) / 3 + f * 3.4 + (rnd() - 0.5) * (0.5 + 1.4 * (1 - f)) * (rnd() < 0.25 ? 2.5 : 1),
            x = GR + Math.cos(ang) * rr,
            y = GR + Math.sin(ang) * rr * 0.55;
          gq.fillStyle = f < 0.18 ? 'rgba(255,240,220,.35)' : f < 0.5 ? 'rgba(225,185,255,.28)' : 'rgba(150,165,255,.22)';
          const sz = rnd() < 0.04 ? 2 : 1;
          gq.fillRect(x, y, sz, sz);
        }
        gq.fillStyle = rad(gq, GR, GR, GR * 0.3, [
          [0, 'rgba(255,245,230,.95)'],
          [0.3, 'rgba(255,220,240,.45)'],
          [1, 'rgba(255,200,255,0)']
        ]);
        gq.fillRect(0, 0, gs, gs);
        /* поверхность планеты: полосы бурь, закрученные шумом; узор замкнут, поэтому вращается без шва */
        const tx = off(512, 256),
          tq = tx.getContext('2d'),
          im = tq.createImageData(512, 256),
          d = im.data;
        for (let y = 0, i = 0; y < 256; y++)
          for (let x = 0; x < 512; x++, i += 4) {
            const q1 = fbm(N, x / 64, y / 26, 4, 8),
              v = fbm(N, x / 128 + 30, y / 11 + q1 * 2.6, 3, 4),
              s = 0.5 + 0.5 * Math.sin(y * 0.085 + q1 * 5),
              a = cl(s * 0.6 + v * 0.75 - 0.15, 0, 1),
              b = cl((q1 - 0.55) * 3, 0, 1);
            d[i] = 70 + 150 * a + 30 * b;
            d[i + 1] = 32 + 95 * a * a + 50 * b;
            d[i + 2] = 120 + 95 * a + 25 * b;
            d[i + 3] = 255;
          }
        tq.putImageData(im, 0, 0);
        const pr = M * 0.19,
          sz = pr * 4.6,
          tilt = -0.32;
        /* кольца: десятки тонких дорожек со щелью; дальняя половина уходит в тень планеты */
        const ring = front => {
          const o = lay(sz, sz),
            q = o.getContext('2d');
          q.translate(sz / 2, sz / 2);
          q.rotate(tilt);
          q.beginPath();
          q.rect(-sz, front ? 0 : -sz, sz * 2, sz);
          q.clip();
          for (let i = 0; i < 54; i++) {
            const f = i / 53,
              k = 1.3 + f * 0.86,
              gap = k > 1.8 && k < 1.87,
              a = (gap ? 0.03 : 0.12 + 0.6 * N(i * 0.45, 3, 64)) * Math.min(1, f * 6, (1 - f) * 5);
            q.strokeStyle = `rgba(${240 - Math.round(f * 50)},${214 - Math.round(f * 60)},255,${a.toFixed(3)})`;
            q.lineWidth = pr * 0.0185;
            q.beginPath();
            q.ellipse(0, 0, pr * k, pr * k * 0.26, 0, 0, TAU);
            q.stroke();
          }
          if (!front) {
            q.globalCompositeOperation = 'destination-out';
            q.fillStyle = hlin(q, pr * 0.1, pr * 1.8, [
              [0, 'rgba(0,0,0,0)'],
              [0.35, 'rgba(0,0,0,.9)'],
              [0.75, 'rgba(0,0,0,.9)'],
              [1, 'rgba(0,0,0,0)']
            ]);
            q.fillRect(pr * 0.1, -sz, pr * 1.7, sz);
          }
          return o;
        };
        const shade = lay(sz, sz),
          q = shade.getContext('2d');
        q.translate(sz / 2, sz / 2);
        q.fillStyle = rad(q, -pr * 0.6, -pr * 0.55, pr * 2, [
          [0, 'rgba(255,240,255,.2)'],
          [0.28, 'rgba(0,0,0,0)'],
          [0.55, 'rgba(10,0,25,.55)'],
          [0.8, 'rgba(4,0,12,.92)'],
          [1, 'rgba(3,0,10,.98)']
        ]);
        q.beginPath();
        q.arc(0, 0, pr * 1.004, 0, TAU);
        q.fill();
        q.globalCompositeOperation = 'lighter';
        q.fillStyle = rad(q, -pr * 0.07, -pr * 0.06, pr * 1.2, [
          [0.72, 'rgba(190,130,255,0)'],
          [0.8, 'rgba(205,150,255,.4)'],
          [0.84, 'rgba(225,185,255,.5)'],
          [1, 'rgba(170,110,255,0)']
        ]);
        q.beginPath();
        q.arc(0, 0, pr * 1.3, 0, TAU);
        q.fill();
        return {
          n,
          gal,
          tx,
          pr,
          sz,
          tilt,
          rb: ring(false),
          rf: ring(true),
          shade,
          bk: [[], [], [], []],
          st: [...Array(Math.round(Math.min(420, (w * h) / 3200)))].map(() => ({
            x: (rnd() - 0.5) * 2,
            y: (rnd() - 0.5) * 2,
            z: rnd()
          })),
          bg: mkStars((w * h) / 2600, w, h, 1, rnd),
          cm: null,
          nx: 4
        };
      },
      scDraw(c, w, h, t, s, E) {
        const px = E.px,
          py = E.py,
          dt = E.dt,
          M = Math.min(w, h);
        c.fillStyle = '#030009';
        c.fillRect(0, 0, w, h);
        c.save();
        c.translate(w / 2 - px * w * 0.012, h / 2 - py * h * 0.01);
        c.rotate(Math.sin(t * 0.01) * 0.05);
        const z = 1.16 + Math.sin(t * 0.03) * 0.04;
        c.scale(z, z);
        c.drawImage(s.n, -w / 2, -h / 2, w, h);
        c.restore();
        c.save();
        c.translate(-px * w * 0.006, -py * h * 0.006);
        drawStars(c, s.bg, t, E.hi);
        c.restore();
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 0.85;
        c.translate(w * 0.22 - px * w * 0.02, h * 0.26 - py * h * 0.015);
        c.rotate(-0.5 + t * 0.01);
        c.drawImage(s.gal, -s.gal.width / 2, -s.gal.height / 2);
        c.restore();
        /* звёзды навстречу: собраны в четыре группы по яркости, каждая рисуется одним движением */
        const sp = (0.05 + E.b * 0.25 + E.beat * 0.15) * dt,
          vx = w / 2 + px * w * 0.05,
          vy = h / 2 + py * h * 0.04,
          F = Math.max(w, h) * 0.175,
          B = s.bk;
        for (const b of B) b.length = 0;
        for (const st of s.st) {
          const z0 = st.z;
          st.z -= sp;
          if (st.z < 0.03) {
            st.z = 1;
            st.x = (Math.random() - 0.5) * 2;
            st.y = (Math.random() - 0.5) * 2;
            continue;
          }
          const x1 = vx + (st.x / st.z) * F,
            y1 = vy + (st.y / st.z) * F;
          if (x1 < -10 || x1 > w + 10 || y1 < -10 || y1 > h + 10) {
            st.z = 1;
            continue;
          }
          B[Math.min(3, ((1 - st.z) * 4) | 0)].push(vx + (st.x / z0) * F, vy + (st.y / z0) * F, x1 + 0.4, y1);
        }
        c.strokeStyle = '#f3eaff';
        c.lineCap = 'round';
        B.forEach((b, i) => {
          c.globalAlpha = Math.min(1, 0.18 + i * 0.28);
          c.lineWidth = 0.8 + i * 0.45;
          c.beginPath();
          for (let k = 0; k < b.length; k += 4) {
            c.moveTo(b[k], b[k + 1]);
            c.lineTo(b[k + 2], b[k + 3]);
          }
          c.stroke();
        });
        c.globalAlpha = 1;
        const pr = s.pr,
          cx = w * 0.76 - px * w * 0.045,
          cy = h * 0.68 - py * h * 0.035,
          ma = t * 0.18,
          mx = cx + Math.cos(ma) * pr * 2.6,
          my = cy + Math.sin(ma) * pr * 0.5,
          mr = pr * 0.13,
          moon = () => {
            c.fillStyle = rad(c, mx - mr * 0.4, my - mr * 0.4, mr * 1.6, [
              [0, '#e4d5f3'],
              [0.6, '#7d5d99'],
              [1, '#1d0d2e']
            ]);
            c.beginPath();
            c.arc(mx, my, mr, 0, TAU);
            c.fill();
          };
        if (Math.sin(ma) < 0) moon();
        glow(c, cx, cy, pr * 2.3, 'rgba(150,80,245,.3)', 1 + E.b * 0.3);
        put(c, s.rb, cx - s.sz / 2, cy - s.sz / 2);
        c.save();
        c.beginPath();
        c.arc(cx, cy, pr, 0, TAU);
        c.clip();
        c.translate(cx, cy);
        c.rotate(s.tilt * 0.6);
        const o = (t * 9) % 512;
        c.drawImage(s.tx, -pr * 1.1 - (o * pr) / 128, -pr * 1.05, pr * 4, pr * 2.1);
        c.drawImage(s.tx, -pr * 1.1 - (o * pr) / 128 + pr * 4, -pr * 1.05, pr * 4, pr * 2.1);
        c.restore();
        put(c, s.shade, cx - s.sz / 2, cy - s.sz / 2);
        put(c, s.rf, cx - s.sz / 2, cy - s.sz / 2);
        if (Math.sin(ma) >= 0) moon();
        if (t > s.nx && !s.cm) {
          s.nx = t + R(5, 11);
          s.cm = { x: R(w * 0.4, w * 1.1), y: R(-20, h * 0.3), k: 0 };
        }
        if (s.cm) {
          const m = s.cm;
          m.k += dt * 0.55;
          const x = m.x - m.k * w * 0.8,
            y = m.y + m.k * h * 0.45,
            L = M * 0.32;
          c.globalCompositeOperation = 'lighter';
          c.globalAlpha = Math.max(0, 1 - m.k);
          c.fillStyle = hlin(c, x, x + L, [
            [0, 'rgba(255,255,255,.85)'],
            [0.25, 'rgba(205,170,255,.4)'],
            [1, 'rgba(150,90,255,0)']
          ]);
          const a = Math.atan2(-h * 0.45, w * 0.8),
            nx = -Math.sin(a),
            ny = Math.cos(a);
          c.beginPath();
          c.moveTo(x + nx * 1.2, y + ny * 1.2);
          c.lineTo(x + Math.cos(a) * L + nx * M * 0.014, y + Math.sin(a) * L + ny * M * 0.014);
          c.lineTo(x + Math.cos(a) * L - nx * M * 0.014, y + Math.sin(a) * L - ny * M * 0.014);
          c.lineTo(x - nx * 1.2, y - ny * 1.2);
          c.fill();
          const al = Math.max(0, 1 - m.k);
          glow(c, x, y, M * 0.02, 'rgba(255,255,255,.9)', al);
          c.globalCompositeOperation = 'source-over';
          if (m.k > 1.2) s.cm = null;
        }
      }
    },

    /* #северное сияние: мягкие занавеси света, снежные горы, лесной берег и озеро с небом. Сияние рисуется на маленьком холсте и растягивается: выходит мягче и втрое дешевле */
    aurora: {
      fx: { bloom: 0.5, vig: 0.5 },
      init(w, h, rnd) {
        const X = w * 1.12,
          y0 = h * (w > h ? 0.78 : 0.74);
        const strip = (c1, c2) => {
          const o = off(4, 256),
            q = o.getContext('2d');
          q.fillStyle = lin(q, 0, 256, [
            [0, 'rgba(0,0,0,0)'],
            [0.3, c2],
            [0.8, c1],
            [0.93, c1.replace(/[\d.]+\)$/, '1)')],
            [1, 'rgba(0,0,0,0)']
          ]);
          q.fillRect(0, 0, 4, 256);
          return o;
        };
        const mt = (P, c1, c2, snow) => {
          const o = lay(X, h),
            q = o.getContext('2d');
          fillRidge(q, P, y0 + 2);
          q.fillStyle = lin(q, y0 - h * 0.4, y0, [
            [0, c1],
            [1, c2]
          ]);
          q.fill();
          if (snow) {
            q.save();
            fillRidge(q, P, y0 + 2);
            q.clip();
            const top = Math.min(...P.map(p => p[1]));
            q.fillStyle = lin(q, top, top + h * 0.13, [
              [0, 'rgba(225,235,255,.72)'],
              [1, 'rgba(225,235,255,0)']
            ]);
            q.fillRect(0, 0, X, h);
            /* тёмные склоны: у каждой вершины правая сторона в тени */
            q.fillStyle = 'rgba(16,8,48,.42)';
            for (let i = 3; i < P.length - 3; i++) {
              const [x, y] = P[i];
              if (y < P[i - 1][1] && y <= P[i + 1][1] && y < P[i - 3][1] && y < P[i + 3][1]) {
                const dp = (y0 - y) * 0.75;
                q.beginPath();
                q.moveTo(x, y - 1);
                q.lineTo(x - dp * 0.1, y + dp * 0.35);
                q.lineTo(x + dp * 0.08, y + dp * 0.5);
                q.lineTo(x - dp * 0.05, y + dp);
                q.lineTo(x + dp * 0.95, y + dp);
                q.fill();
              }
            }
            q.restore();
          }
          q.strokeStyle = 'rgba(190,235,255,.4)';
          q.lineWidth = 1.2;
          poly(q, P);
          q.stroke();
          return o;
        };
        const A = Math.min(h, w * 0.9),
          m1 = mt(ridge(X, y0, A * 0.34, rnd, null, 1.5), '#4a4590', '#1b1544', true),
          m2 = mt(ridge(X, y0, A * 0.16, rnd, null, 1.2), '#231d50', '#0b0820', false);
        const sh = lay(X, h),
          sq = sh.getContext('2d');
        for (let x = -10; x < X + 10; x += 3 + rnd() * 9) {
          const hh = h * (0.03 + rnd() * 0.07) * (rnd() < 0.15 ? 1.6 : 1);
          pine(sq, x, y0 + 2, hh, '#05030d');
        }
        sq.fillStyle = '#05030d';
        sq.fillRect(0, y0, X, 4);
        return {
          X,
          y0,
          m1,
          m2,
          sh,
          bf: off(w / 3, y0 / 3),
          st: mkStars((w * h) / 3200, w, h, 0.75, rnd),
          A: [
            [strip('rgba(120,110,255,.5)', 'rgba(255,80,190,.22)'), 0.24, 3.1, 0.8],
            [strip('rgba(90,240,255,.6)', 'rgba(170,90,255,.3)'), 0.34, 1.7, 0.9],
            [strip('rgba(70,255,165,.8)', 'rgba(110,110,255,.32)'), 0.46, 0, 1]
          ],
          sn: [...Array(Math.round((w * h) / 9000))].map(() => ({
            x: rnd() * w,
            y: rnd() * h,
            v: 12 + rnd() * 30,
            s: rnd() * 1.6 + 0.6,
            p: rnd() * TAU
          }))
        };
      },
      scDraw(c, w, h, t, s, E) {
        const px = E.px,
          py = E.py,
          y0 = s.y0,
          ox = (s.X - w) / 2,
          dt = E.dt;
        c.fillStyle = lin(c, 0, y0, [
          [0, '#01020c'],
          [0.5, '#08102e'],
          [1, '#1c1a52']
        ]);
        c.fillRect(0, 0, w, y0);
        c.save();
        c.translate(-px * w * 0.004, -py * h * 0.003);
        drawStars(c, s.st, t, E.hi);
        c.restore();
        const b = s.bf,
          q = b.getContext('2d'),
          bw = b.width,
          bh = b.height,
          amp = 1 + E.m * 0.35 + E.b * 0.2,
          n = Math.ceil(bw / 3);
        q.globalCompositeOperation = 'source-over';
        q.globalAlpha = 1;
        q.clearRect(0, 0, bw, bh);
        q.globalCompositeOperation = 'lighter';
        for (const [st, bf, ph, g0] of s.A)
          for (let i = 0; i <= n; i++) {
            const u = i / n,
              y = bh * (bf + 0.09 * Math.sin(u * 4.6 + t * 0.16 + ph) + 0.035 * Math.sin(u * 12.7 - t * 0.29 + ph * 2)),
              fold = 0.5 + 0.5 * Math.sin(u * 9.2 + t * 0.21 + ph * 1.3),
              I = 0.5 + 0.5 * Math.sin(u * 69 + t * 0.8 + Math.sin(u * 13.8 + t * 0.33 + ph) * 3),
              J = 0.5 + 0.5 * Math.sin(u * 171 - t * 1.1 + ph * 5),
              a = (0.16 + 0.84 * I * I) * (0.65 + 0.35 * J) * (0.25 + 0.75 * fold) * g0;
            if (a < 0.03) continue;
            q.globalAlpha = Math.min(1, a);
            const L = bh * (0.24 + 0.2 * fold) * amp;
            q.drawImage(st, i * 3, y - L * 0.86, 3.6, L);
          }
        c.globalCompositeOperation = 'lighter';
        glow(c, w * 0.5 + Math.sin(t * 0.1) * w * 0.15, y0 * 0.5, w * 0.5, 'rgba(60,230,190,.1)', 1);
        c.globalCompositeOperation = 'lighter';
        c.drawImage(b, -px * w * 0.01 - 4, 0, w + 8, y0);
        c.globalCompositeOperation = 'source-over';
        put(c, s.m1, -ox - px * w * 0.015, -py * h * 0.004);
        put(c, s.m2, -ox - px * w * 0.03, -py * h * 0.006);
        put(c, s.sh, -ox - px * w * 0.05, 0);
        c.fillStyle = lin(c, y0, h, [
          [0, '#0a0c26'],
          [1, '#02020a']
        ]);
        c.fillRect(0, y0, w, h - y0);
        reflect(c, w, h, y0, 0.6, t, 1.2);
        c.globalCompositeOperation = 'lighter';
        c.fillStyle = '#a0ffdc';
        for (let i = 0; i < 14; i++) {
          const y = y0 + (h - y0) * ((i * 0.137 + t * 0.01) % 1),
            xx = ((i * 0.31) % 1) * w,
            ww = w * (0.04 + (i % 4) * 0.025);
          c.globalAlpha = 0.05 + 0.04 * Math.sin(t * 2 + i);
          c.fillRect(xx - ww, y, ww * 2, 1);
        }
        c.globalCompositeOperation = 'source-over';
        c.fillStyle = '#fff';
        for (const p of s.sn) {
          p.y += p.v * dt;
          p.x += Math.sin(t * 0.8 + p.p) * 0.25 - px * 0.2;
          if (p.y > h) {
            p.y = -4;
            p.x = Math.random() * w;
          }
          if (p.x < -5) p.x = w;
          if (p.x > w + 5) p.x = 0;
          c.globalAlpha = 0.35 + p.s * 0.2;
          c.fillRect(p.x, p.y, p.s, p.s);
        }
        c.globalAlpha = 1;
      }
    },

    /* #глубокий океан: свет с поверхности, световые узоры, водоросли, кораллы, косяки рыб, медузы, планктон */
    ocean: {
      fx: { bloom: 0.65, vig: 0.6 },
      init(w, h, rnd) {
        const X = w * 1.12,
          fy = h * 0.86,
          U = Math.min(w, h) / 100;
        const fl = lay(X, h),
          q = fl.getContext('2d'),
          P = ridge(X, fy, h * 0.1, rnd, null, 1.6);
        fillRidge(q, P, h + 2);
        q.fillStyle = lin(q, fy - h * 0.1, h, [
          [0, '#2a1458'],
          [1, '#07021a']
        ]);
        q.fill();
        /* дно: песок с рябью, полузарытые камни, кораллы, морские веера, губки, актинии, звёзды и ракушки */
        const yAt = x => {
          let b = P[0];
          for (const p of P) {
            if (p[0] > x) break;
            b = p;
          }
          return b[1];
        };
        q.save();
        fillRidge(q, P, h + 2);
        q.clip();
        for (let i = 0; i < (X * h) / 900; i++) {
          const x = rnd() * X,
            y = fy - h * 0.1 + rnd() * h * 0.3;
          q.fillStyle = rnd() < 0.5 ? 'rgba(150,110,220,.18)' : 'rgba(5,0,20,.35)';
          q.fillRect(x, y, 1.2, 1.2);
        }
        q.strokeStyle = 'rgba(170,140,240,.14)';
        q.lineWidth = 1;
        for (let i = 0; i < Math.round(X / 30); i++) {
          const x = rnd() * X,
            y = yAt(x) + h * (0.02 + rnd() * 0.1),
            l = U * (4 + rnd() * 8);
          q.beginPath();
          q.moveTo(x - l, y);
          q.quadraticCurveTo(x, y - U * 0.8, x + l, y);
          q.stroke();
        }
        q.restore();
        const rock = (x, r) => {
          const y = yAt(x) + r * 0.35;
          q.fillStyle = lin(q, y - r, y + r * 0.3, [
            [0, '#3b2470'],
            [1, '#120830']
          ]);
          q.beginPath();
          q.ellipse(x, y, r * 1.3, r, 0, Math.PI, TAU);
          q.fill();
          q.strokeStyle = 'rgba(190,160,255,.35)';
          q.lineWidth = 1.2;
          q.beginPath();
          q.ellipse(x, y, r * 1.3, r, 0, Math.PI * 1.15, Math.PI * 1.7);
          q.stroke();
          q.fillStyle = 'rgba(10,4,30,.45)';
          for (let k = 0; k < 6; k++) {
            q.beginPath();
            q.arc(x + (rnd() - 0.5) * r * 1.8, y - r * rnd() * 0.8, r * (0.05 + rnd() * 0.08), 0, TAU);
            q.fill();
          }
        };
        const dome = (x, r) => {
          const y = yAt(x) + r * 0.2,
            hu = 300 + rnd() * 40;
          q.fillStyle = rad(q, x - r * 0.3, y - r * 0.7, r * 1.5, [
            [0, `hsl(${hu} 55% 52%)`],
            [1, `hsl(${hu} 50% 20%)`]
          ]);
          q.beginPath();
          q.ellipse(x, y, r, r * 0.75, 0, Math.PI, TAU);
          q.fill();
          q.strokeStyle = `hsla(${hu} 60% 12% / .55)`;
          q.lineWidth = Math.max(1, r * 0.06);
          for (let k = 1; k < 5; k++) {
            q.beginPath();
            for (let a = Math.PI; a <= TAU; a += 0.15) {
              const rr = (r * k) / 5,
                wv = Math.sin(a * 9 + k) * r * 0.04;
              const X2 = x + Math.cos(a) * (rr + wv),
                Y2 = y + Math.sin(a) * (rr * 0.75 + wv);
              a === Math.PI ? q.moveTo(X2, Y2) : q.lineTo(X2, Y2);
            }
            q.stroke();
          }
        };
        const fan = (x, sz) => {
          const y = yAt(x) + U * 0.5,
            hu = 320 + rnd() * 30;
          q.lineCap = 'round';
          const br = (X1, Y1, a, l, wd, d) => {
            const X2 = X1 + Math.cos(a) * l,
              Y2 = Y1 + Math.sin(a) * l;
            q.strokeStyle = `hsl(${hu} ${50 + d * 6}% ${22 + d * 7}%)`;
            q.lineWidth = wd;
            q.beginPath();
            q.moveTo(X1, Y1);
            q.quadraticCurveTo((X1 + X2) / 2 + (rnd() - 0.5) * l * 0.3, (Y1 + Y2) / 2, X2, Y2);
            q.stroke();
            if (d < 5)
              for (let k = 0; k < 2; k++) br(X2, Y2, a + (k ? 0.32 : -0.32) + (rnd() - 0.5) * 0.25, l * 0.72, wd * 0.68, d + 1);
          };
          br(x, y, -Math.PI / 2 + (rnd() - 0.5) * 0.3, sz, U * 0.6, 0);
        };
        const tubes = x => {
          const n = 3 + Math.floor(rnd() * 3),
            hu = rnd() < 0.5 ? 285 : 20;
          for (let k = 0; k < n; k++) {
            const tx = x + (k - n / 2) * U * 1.3 + (rnd() - 0.5) * U * 0.5,
              th = U * (3 + rnd() * 5),
              tw = U * (0.9 + rnd() * 0.5),
              y = yAt(tx) + U * 0.4;
            q.fillStyle = lin(q, tx - tw, tx + tw, [
              [0, `hsl(${hu} 40% 18%)`],
              [0.4, `hsl(${hu} 45% 38%)`],
              [1, `hsl(${hu} 40% 15%)`]
            ]);
            q.beginPath();
            q.moveTo(tx - tw, y);
            q.lineTo(tx - tw * 1.05, y - th);
            q.lineTo(tx + tw * 1.05, y - th);
            q.lineTo(tx + tw, y);
            q.fill();
            q.fillStyle = `hsl(${hu} 45% 46%)`;
            q.beginPath();
            q.ellipse(tx, y - th, tw * 1.1, tw * 0.4, 0, 0, TAU);
            q.fill();
            q.fillStyle = '#0a0420';
            q.beginPath();
            q.ellipse(tx, y - th, tw * 0.75, tw * 0.24, 0, 0, TAU);
            q.fill();
          }
        };
        const anem = x => {
          const y = yAt(x) + U * 0.3,
            r = U * (1.2 + rnd() * 1),
            c = rnd() < 0.5 ? '125,211,252' : '244,114,182';
          q.fillStyle = `rgba(${c},.35)`;
          q.beginPath();
          q.ellipse(x, y, r * 0.9, r * 0.5, 0, Math.PI, TAU);
          q.fill();
          q.strokeStyle = `rgba(${c},.75)`;
          q.lineWidth = Math.max(1, U * 0.22);
          q.lineCap = 'round';
          for (let k = 0; k < 14; k++) {
            const a = -Math.PI * (0.1 + (0.8 * k) / 13),
              l = r * (1.4 + rnd() * 0.8),
              X2 = x + Math.cos(a) * l,
              Y2 = y - r * 0.3 + Math.sin(a) * l;
            q.beginPath();
            q.moveTo(x + Math.cos(a) * r * 0.5, y - r * 0.3);
            q.quadraticCurveTo(x + Math.cos(a) * l * 0.6 + (rnd() - 0.5) * r, y - r * 0.3 + Math.sin(a) * l * 0.7, X2, Y2);
            q.stroke();
            q.fillStyle = `rgba(${c},.95)`;
            q.beginPath();
            q.arc(X2, Y2, Math.max(0.8, U * 0.18), 0, TAU);
            q.fill();
          }
        };
        const star = x => {
          const y = yAt(x) + U * (1 + rnd() * 2),
            r = U * (0.8 + rnd() * 0.5),
            a0 = rnd() * TAU;
          q.fillStyle = '#b4507e';
          q.beginPath();
          for (let k = 0; k < 10; k++) {
            const a = a0 + (k * Math.PI) / 5,
              rr = k % 2 ? r * 0.38 : r;
            k
              ? q.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.6)
              : q.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.6);
          }
          q.closePath();
          q.fill();
        };
        const shell = x => {
          const y = yAt(x) + U * (1 + rnd() * 2.5),
            r = U * (0.6 + rnd() * 0.4);
          q.fillStyle = '#8f78c8';
          q.beginPath();
          q.moveTo(x, y);
          q.arc(x, y, r, Math.PI, TAU);
          q.fill();
          q.strokeStyle = 'rgba(30,15,60,.6)';
          q.lineWidth = 0.8;
          for (let k = 1; k < 5; k++) {
            const a = Math.PI + (k * Math.PI) / 5;
            q.beginPath();
            q.moveTo(x, y);
            q.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
            q.stroke();
          }
        };
        const n = Math.round(X / 70);
        for (let i = 0; i < n; i++) {
          const x = ((i + rnd() * 0.9) * X) / n,
            v = rnd();
          if (v < 0.18) rock(x, U * (2 + rnd() * 3.5));
          else if (v < 0.36) fan(x, h * (0.035 + rnd() * 0.035));
          else if (v < 0.52) dome(x, U * (2 + rnd() * 2.5));
          else if (v < 0.68) tubes(x);
          else if (v < 0.82) anem(x);
          else if (v < 0.91) star(x);
          else shell(x);
        }
        q.strokeStyle = 'rgba(200,170,255,.35)';
        q.lineWidth = 1.5;
        poly(q, P);
        q.stroke();
        return {
          X,
          fy,
          U,
          fl,
          K: [...Array(Math.round(X / 85))].map(() => ({
            x: rnd() * X,
            h: h * (0.15 + rnd() * 0.32),
            p: rnd() * TAU,
            w: U * (1.1 + rnd() * 1.1),
            d: rnd()
          })),
          F: [0, 1, 2].map(i => ({
            x: rnd() * w,
            y: h * (0.3 + rnd() * 0.4),
            v: (rnd() < 0.5 ? -1 : 1) * (20 + rnd() * 25),
            z: 0.5 + i * 0.3,
            f: [...Array(12 + Math.round(rnd() * 10))].map(() => ({
              ox: (rnd() - 0.5) * U * 22,
              oy: (rnd() - 0.5) * U * 9,
              p: rnd() * TAU
            }))
          })),
          J: [...Array(Math.max(4, Math.round((w * h) / 200000)))].map(() => ({
            x: rnd() * w,
            y: rnd() * h,
            r: U * (2 + rnd() * 3.5),
            p: rnd() * TAU,
            v: U * (0.6 + rnd() * 1.2),
            c: ['244,114,182', '168,85,247', '125,211,252'][Math.floor(rnd() * 3)]
          })),
          M: [...Array(Math.round((w * h) / 5000))].map(() => ({ x: rnd() * w, y: rnd() * h, v: 2 + rnd() * 6, p: rnd() * TAU })),
          B: [...Array(Math.round((w * h) / 16000))].map(() => ({
            x: rnd() * w,
            y: rnd() * h,
            r: 1 + rnd() * 3.5,
            v: 20 + rnd() * 45,
            p: rnd() * TAU
          }))
        };
      },
      scDraw(c, w, h, t, s, E) {
        const px = E.px,
          py = E.py,
          dt = E.dt,
          U = s.U,
          ox = (s.X - w) / 2;
        c.fillStyle = lin(c, 0, h, [
          [0, '#43229a'],
          [0.18, '#2a137a'],
          [0.55, '#110940'],
          [1, '#03010d']
        ]);
        c.fillRect(0, 0, w, h);
        c.globalCompositeOperation = 'lighter';
        c.fillStyle = '#d8c8ff';
        c.globalAlpha = 0.16;
        c.beginPath();
        c.moveTo(0, 0);
        for (let x = 0; x <= w + 20; x += 20)
          c.lineTo(x, Math.max(1, h * 0.02 + Math.sin(x * 0.02 + t * 1.3) * 4 + Math.sin(x * 0.007 - t * 0.6) * 6));
        c.lineTo(w + 20, 0);
        c.fill();
        for (let i = 0; i < 7; i++) {
          const x = w * (0.08 + i * 0.14) + Math.sin(t * 0.17 + i * 1.7) * w * 0.05 - px * w * 0.02,
            sp = w * 0.035 + Math.sin(t * 0.29 + i) * w * 0.015;
          c.globalAlpha = (0.09 + 0.06 * Math.sin(t * 0.45 + i * 2)) * (1 + E.b * 0.4);
          c.fillStyle = lin(c, 0, h * 0.9, [
            [0, 'rgba(210,195,255,.95)'],
            [0.6, 'rgba(190,170,255,.25)'],
            [1, 'rgba(190,170,255,0)']
          ]);
          c.beginPath();
          c.moveTo(x - sp * 0.4, 0);
          c.lineTo(x + sp * 0.4, 0);
          c.lineTo(x + sp * 3 + w * 0.05, h * 0.9);
          c.lineTo(x - sp * 1.8 + w * 0.05, h * 0.9);
          c.fill();
        }
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
        const fish = (f, dx, al) => {
          f.x += f.v * dt * f.z;
          if (f.x > w + U * 30) f.x = -U * 30;
          if (f.x < -U * 30) f.x = w + U * 30;
          const dir = Math.sign(f.v);
          c.fillStyle = `rgba(${f.z < 0.7 ? '60,30,110' : '20,8,40'},${al})`;
          for (const k of f.f) {
            const x = f.x + k.ox + dx * f.z,
              y = f.y + k.oy + Math.sin(t * 2 + k.p) * U * 0.8,
              sz = U * 0.9 * f.z,
              wg = Math.sin(t * 12 + k.p) * 0.3;
            c.beginPath();
            c.ellipse(x, y, sz, sz * 0.38, 0, 0, TAU);
            c.fill();
            c.beginPath();
            c.moveTo(x - dir * sz * 0.8, y);
            c.lineTo(x - dir * sz * 1.6, y - sz * (0.45 + wg));
            c.lineTo(x - dir * sz * 1.6, y + sz * (0.45 - wg));
            c.fill();
          }
        };
        fish(s.F[0], -px * w * 0.01, 0.55);
        /* водоросль: стебель и листья одной фигурой */
        const kelp = (k, dx, col) => {
          const x0 = k.x - ox + dx,
            yb = s.fy + h * 0.04,
            n = 12,
            X = [],
            Y = [];
          for (let i = 0; i <= n; i++) {
            const f = i / n;
            X.push(x0 + Math.sin(t * 0.7 + k.p + f * 2.2) * k.h * 0.09 * f - px * w * 0.01 * f);
            Y.push(yb - k.h * f);
          }
          c.fillStyle = col;
          c.beginPath();
          c.moveTo(X[0] - k.w * 0.6, Y[0]);
          for (let i = 1; i <= n; i++) c.lineTo(X[i] - k.w * (0.6 - (i / n) * 0.36), Y[i]);
          for (let i = n; i >= 0; i--) c.lineTo(X[i] + k.w * (0.6 - (i / n) * 0.36), Y[i]);
          for (let i = 1; i < n; i++) {
            const f = i / n,
              sd = i % 2 ? 1 : -1,
              lw = k.w * (2.9 - f * 1.2),
              a = 0.5 + Math.sin(t * 0.9 + i + k.p) * 0.16,
              ex = X[i] + sd * lw * 1.9 * Math.cos(a),
              ey = Y[i] - lw * 1.9 * Math.sin(a) * 0.6;
            c.moveTo(X[i], Y[i] + k.w * 0.3);
            c.quadraticCurveTo(X[i] + sd * lw, Y[i] + k.w * 0.9, ex, ey);
            c.quadraticCurveTo(X[i] + sd * lw * 0.7, Y[i] - k.w * 0.9, X[i], Y[i] - k.w * 0.3);
          }
          c.fill('nonzero');
        };
        for (const k of s.K) if (k.d < 0.5) kelp(k, -px * w * 0.02, '#1d0d40');
        put(c, s.fl, -ox - px * w * 0.03, -py * h * 0.01);
        c.globalCompositeOperation = 'lighter';
        c.lineWidth = 1.2;
        for (let i = 0; i < 6; i++) {
          c.strokeStyle = `rgba(190,160,255,${(0.08 + 0.05 * Math.sin(t + i)).toFixed(3)})`;
          c.beginPath();
          for (let x = 0; x <= w + 24; x += 24) {
            const y =
              s.fy +
              h * 0.02 +
              i * h * 0.021 +
              Math.sin(x * 0.02 + t * 1.1 + i * 1.7) * h * 0.008 +
              Math.sin(x * 0.05 - t * 0.8 + i) * h * 0.004;
            x ? c.lineTo(x, y) : c.moveTo(x, y);
          }
          c.stroke();
        }
        c.globalCompositeOperation = 'source-over';
        for (const k of s.K) if (k.d >= 0.5) kelp(k, -px * w * 0.04, '#0e0522');
        fish(s.F[1], -px * w * 0.03, 0.7);
        c.globalCompositeOperation = 'lighter';
        for (const j of s.J) {
          const pulse = 0.5 + 0.5 * Math.sin(t * 1.5 + j.p),
            r = j.r * (1 + pulse * 0.14 + E.b * 0.1);
          j.y -= j.v * (0.3 + pulse * 1.2) * dt * 6;
          j.x += Math.sin(t * 0.25 + j.p) * 0.2;
          if (j.y < -j.r * 6) {
            j.y = h + j.r * 2;
            j.x = R(0, w);
          }
          const jx = j.x - px * w * 0.03,
            jy = j.y;
          glow(c, jx, jy, r * 3.4, `rgba(${j.c},.3)`, 0.8 + E.b * 0.4);
          c.strokeStyle = `rgba(${j.c},.45)`;
          c.lineWidth = 1;
          c.beginPath();
          for (let k = -3; k <= 3; k++)
            for (let q = 0; q <= 11; q++) {
              const x = jx + k * r * 0.2 + Math.sin(t * 1.7 - q * 0.61 + k + j.p) * r * 0.28 * (q / 11),
                y = jy + r * 0.2 + q * r * 0.61;
              q ? c.lineTo(x, y) : c.moveTo(x, y);
            }
          c.stroke();
          for (let k = -1; k <= 1; k++) {
            c.fillStyle = `rgba(${j.c},.35)`;
            c.beginPath();
            for (let q = 0; q <= 10; q++) {
              const x = jx + k * r * 0.18 + Math.sin(t * 2.2 - q * 0.5 + k * 2 + j.p) * r * 0.12,
                y = jy + r * 0.15 + q * r * 0.22;
              q ? c.lineTo(x + r * 0.06, y) : c.moveTo(x, y);
            }
            for (let q = 10; q >= 0; q--) {
              const x = jx + k * r * 0.18 + Math.sin(t * 2.2 - q * 0.5 + k * 2 + j.p) * r * 0.12,
                y = jy + r * 0.15 + q * r * 0.22;
              c.lineTo(x - r * 0.06, y);
            }
            c.fill();
          }
          const bh = r * (0.78 - pulse * 0.14);
          c.fillStyle = rad(c, jx, jy - bh * 0.4, r * 1.2, [
            [0, 'rgba(255,245,255,.95)'],
            [0.45, `rgba(${j.c},.7)`],
            [1, `rgba(${j.c},.08)`]
          ]);
          c.beginPath();
          c.moveTo(jx - r, jy);
          c.ellipse(jx, jy, r, bh, 0, Math.PI, TAU);
          for (let q = 0; q <= 10; q++) {
            const x = jx + r - q * r * 0.2;
            c.lineTo(x, jy + (q % 2 ? r * 0.12 : 0));
          }
          c.fill();
          c.strokeStyle = 'rgba(255,230,255,.5)';
          c.lineWidth = 1;
          c.beginPath();
          c.ellipse(jx, jy, r, bh, 0, Math.PI, TAU);
          c.stroke();
        }
        for (const m of s.M) {
          m.y += m.v * dt;
          m.x += Math.sin(t * 0.5 + m.p) * 0.15;
          if (m.y > h) m.y = -2;
          const d = Math.hypot(m.x - E.cx, m.y - E.cy),
            near = d < U * 18 ? 1 - d / (U * 18) : 0,
            a = 0.25 + 0.25 * Math.sin(t * 2 + m.p) + near * 0.9 + E.hi * 0.3;
          c.globalAlpha = Math.min(1, a);
          c.fillStyle = near > 0 ? '#a5f3fc' : '#d8c8ff';
          c.fillRect(m.x, m.y, 1.6 + near * 1.5, 1.6 + near * 1.5);
        }
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
        fish(s.F[2], -px * w * 0.06, 0.9);
        c.strokeStyle = 'rgba(216,200,255,.5)';
        c.fillStyle = 'rgba(255,255,255,.6)';
        c.lineWidth = 1;
        c.beginPath();
        for (const p of s.B) {
          p.y -= p.v * dt;
          p.x += Math.sin(t * 2 + p.p) * 0.35;
          if (p.y < -8) {
            p.y = h + R(0, 30);
            p.x = R(0, w);
          }
          c.moveTo(p.x + p.r, p.y);
          c.arc(p.x, p.y, p.r, 0, TAU);
          c.fillRect(p.x - p.r * 0.4, p.y - p.r * 0.5, Math.max(1, p.r * 0.4), Math.max(1, p.r * 0.4));
        }
        c.stroke();
      }
    },

    /* #волшебный лес: луна за облаками, слои сосен в тумане, лунные лучи, светящиеся грибы, светлячки */
    forest: {
      fx: { bloom: 0.65, vig: 0.6 },
      init(w, h, rnd) {
        const X = w * 1.14;
        /* дальние сосны мельче, бледнее и стоят плотной стеной, вода отражает всё, что за ней */
        const L = [
          ['#5b63b8', 0.6, 0.17, 'rgba(150,170,250,.75)', 4],
          ['#454596', 0.65, 0.24, 'rgba(128,140,235,.55)', 6],
          ['#2f2a70', 0.7, 0.31, 'rgba(110,105,215,.4)', 9],
          ['#06020d', 0.95, 0.75, null, 14],
          ['#1d1548', 0.745, 0.36, 'rgba(90,80,190,.3)', 13]
        ].map(([col, base, hh, hz, gap], i) => {
          const o = lay(X, h),
            q = o.getContext('2d'),
            sh = i === 3 ? null : ridge(X, 1, 1, rnd, null, 1.6);
          for (let x = -20; x < X + 20; x += h * 0.0012 * gap * (0.6 + rnd() * 1.2)) {
            if (i === 3 && x > X * 0.16 && x < X * 0.84) {
              if (rnd() < 0.5) {
                q.fillStyle = col;
                q.beginPath();
                q.ellipse(x, h * base + h * 0.01, h * 0.04 * (0.5 + rnd()), h * 0.03, 0, Math.PI, TAU);
                q.fill();
              }
              continue;
            }
            const wave = sh ? 0.45 + 0.75 * (1 - sh[cl(Math.round((x / X) * (sh.length - 1)), 0, sh.length - 1)][1]) : 1,
              th = h * hh * (sh ? 0.62 + rnd() * 0.38 : 0.54 + rnd() * 0.72) * wave;
            pine(q, x, h * base + h * 0.02, th, col);
          }
          if (i === 3) {
            const G = ridge(X, h * base + h * 0.015, h * 0.03, rnd, null, 0.6);
            q.fillStyle = col;
            fillRidge(q, G, h + 2);
            q.fill();
            q.beginPath();
            for (let x = 0; x < X; x += 1.5 + rnd() * 3) {
              const y = h * base + h * 0.012,
                l = h * (0.012 + rnd() * rnd() * 0.05),
                b = (rnd() - 0.5) * l * 0.8;
              q.moveTo(x - 1, y);
              q.quadraticCurveTo(x + b * 0.2, y - l * 0.6, x + b, y - l);
              q.quadraticCurveTo(x + b * 0.3 + 1, y - l * 0.5, x + 1.2, y);
            }
            q.fill();
          }
          q.fillStyle = col;
          if (i === 3) q.fillRect(0, h * base + h * 0.005, X, h);
          else q.fillRect(0, h * base, X, h * 0.8 - h * base);
          if (hz) {
            q.globalCompositeOperation = 'source-atop';
            q.fillStyle = lin(q, h * (base - hh), h * base, [
              [0, 'rgba(0,0,0,0)'],
              [1, hz]
            ]);
            q.fillRect(0, 0, X, h);
          }
          return { o, base, par: [0.008, 0.014, 0.022, 0.06, 0.032][i] };
        });
        L.push(L.splice(3, 1)[0]);
        const U = Math.min(w, h) / 100;
        return {
          X,
          L,
          U,
          st: mkStars((w * h) / 5000, w, h, 0.5, rnd),
          MU: [...Array(Math.round(w / 70))].map(() => ({
            x: rnd() * w,
            y: h * (0.94 + rnd() * 0.05),
            s: U * (0.8 + rnd() * 1.4),
            c: rnd() < 0.5 ? '94,234,212' : '240,171,252',
            p: rnd() * TAU
          })),
          F: [...Array(Math.max(30, Math.round((w * h) / 26000)))].map(() => ({
            x: rnd() * w,
            y: h * (0.4 + rnd() * 0.55),
            vx: 0,
            vy: 0,
            p: rnd() * TAU,
            s: 0.8 + rnd() * 1.8
          })),
          SP: [...Array(70)].map(() => ({ x: rnd() * w, y: rnd() * h, v: 6 + rnd() * 14, p: rnd() * TAU })),
          CL: [...Array(4)].map(() => ({ x: rnd(), y: 0.1 + rnd() * 0.2, s: 0.12 + rnd() * 0.15, v: 0.006 + rnd() * 0.01 }))
        };
      },
      scDraw(c, w, h, t, s, E) {
        const px = E.px,
          py = E.py,
          dt = E.dt,
          U = s.U,
          ox = (s.X - w) / 2;
        c.fillStyle = lin(c, 0, h, [
          [0, '#060324'],
          [0.4, '#2a1a68'],
          [0.68, '#7a6ad0'],
          [1, '#120826']
        ]);
        c.fillRect(0, 0, w, h);
        c.save();
        c.translate(-px * w * 0.004, -py * h * 0.003);
        drawStars(c, s.st, t, E.hi);
        c.restore();
        const mx = w * 0.7 - px * w * 0.008,
          my = h * 0.2,
          mr = Math.min(w, h) * 0.085;
        glow(c, mx, my, mr * 6, 'rgba(233,213,255,.32)', 1);
        glow(c, mx, my, mr * 2.2, 'rgba(225,205,255,.3)', 1);
        c.fillStyle = rad(c, mx - mr * 0.3, my - mr * 0.3, mr * 1.4, [
          [0, '#d6c9ee'],
          [1, '#a895d2']
        ]);
        c.beginPath();
        c.arc(mx, my, mr, 0, TAU);
        c.fill();
        c.fillStyle = 'rgba(95,75,150,.4)';
        for (const [a, b, r] of [
          [-0.3, -0.2, 0.2],
          [0.25, 0.3, 0.14],
          [0.35, -0.35, 0.1],
          [-0.1, 0.4, 0.08]
        ]) {
          c.beginPath();
          c.arc(mx + mr * a, my + mr * b, mr * r, 0, TAU);
          c.fill();
        }
        for (const k of s.CL) {
          k.x += k.v * dt;
          if (k.x > 1.3) k.x = -0.3;
          const cx = k.x * w,
            cy = k.y * h,
            r = k.s * w;
          blob(c, cx, cy, r, r * 0.28, 'rgba(40,20,80,.7)', 1);
        }
        c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 6; i++) {
          const a = 1.95 + i * 0.11 + Math.sin(t * 0.1 + i) * 0.02,
            L = Math.hypot(w, h);
          c.globalAlpha = 0.016 + 0.012 * Math.sin(t * 0.4 + i * 1.7);
          c.fillStyle = 'rgba(230,215,255,1)';
          c.beginPath();
          c.moveTo(mx, my);
          c.lineTo(mx + Math.cos(a - 0.025) * L, my + Math.sin(a - 0.025) * L);
          c.lineTo(mx + Math.cos(a + 0.025) * L, my + Math.sin(a + 0.025) * L);
          c.fill();
        }
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
        const wl = h * 0.8;
        s.L.forEach((l, i) => {
          if (i === 4) {
            /* озеро: отражение леса и луны, лунная дорожка */
            c.fillStyle = '#0b0726';
            c.fillRect(0, wl, w, h - wl);
            reflect(c, w, h, wl, 0.62, t * 0.7, U * 0.22);
            c.fillStyle = lin(c, wl, h, [
              [0, 'rgba(150,150,255,.22)'],
              [0.25, 'rgba(20,10,60,.1)'],
              [1, 'rgba(6,2,20,.75)']
            ]);
            c.fillRect(0, wl, w, h - wl);
            c.globalCompositeOperation = 'lighter';
            for (let k = 0; k < 26; k++) {
              const f = k / 26,
                y = wl + (h - wl) * f,
                lw = mr * (0.35 + f * 1.3) * (0.55 + 0.45 * Math.sin(t * 1.7 + k * 2.4));
              blob(
                c,
                mx + Math.sin(t * 0.9 + k * 1.9) * mr * 0.25,
                y,
                lw,
                1 + f * 2.4,
                'rgba(230,215,255,.9)',
                0.5 * (1 - f * 0.6)
              );
            }
            c.globalCompositeOperation = 'source-over';
          }
          put(c, l.o, -ox - px * w * l.par, i === 4 ? -py * h * l.par * 0.4 : 0);
          if (i < 4)
            for (let k = 0; k < 3; k++) {
              const fx = ((t * (5 + i * 4) + k * w * 0.5) % (w * 1.6)) - w * 0.3,
                fy = h * (l.base + 0.005);
              blob(c, fx, fy, w * 0.42, h * 0.055, 'rgba(190,195,255,.6)', 0.4);
            }
        });
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'lighter';
        for (const m of s.MU) {
          const x = m.x - px * w * 0.07,
            a = 0.6 + 0.4 * Math.sin(t * 1.3 + m.p) + E.beat * 0.4;
          glow(c, x, m.y - m.s * 0.6, m.s * 4, `rgba(${m.c},.4)`, a);
          c.fillStyle = `rgba(${m.c},${Math.min(1, a).toFixed(2)})`;
          c.fillRect(x - m.s * 0.12, m.y - m.s * 0.6, m.s * 0.24, m.s * 0.6);
          c.beginPath();
          c.ellipse(x, m.y - m.s * 0.6, m.s * 0.5, m.s * 0.3, 0, Math.PI, TAU);
          c.fill();
        }
        for (const p of s.SP) {
          p.y -= p.v * dt;
          p.x += Math.sin(t + p.p) * 0.3;
          if (p.y < h * 0.3) {
            p.y = h;
            p.x = Math.random() * w;
          }
          c.globalAlpha = 0.3 + 0.3 * Math.sin(t * 3 + p.p);
          c.fillStyle = '#c4b5fd';
          c.fillRect(p.x, p.y, 1.4, 1.4);
        }
        c.globalAlpha = 1;
        for (const f of s.F) {
          const dx = E.cx - f.x,
            dy = E.cy - f.y,
            d = Math.hypot(dx, dy);
          if (d < U * 25 && d > 1) {
            f.vx += (dx / d) * 0.05;
            f.vy += (dy / d) * 0.05;
          }
          f.vx += R(-0.15, 0.15);
          f.vy += R(-0.12, 0.12);
          f.vx *= 0.96;
          f.vy *= 0.96;
          f.x += f.vx;
          f.y += f.vy;
          if (f.x < -10) f.x = w + 5;
          if (f.x > w + 10) f.x = -5;
          if (f.y < h * 0.3) f.vy += 0.05;
          if (f.y > h) f.vy -= 0.1;
          const a = (0.5 + 0.5 * Math.sin(t * f.s * 2 + f.p)) * (1 + E.b * 0.5);
          glow(c, f.x, f.y, U * 1.6, 'rgba(253,230,138,.9)', a * 0.45);
          c.globalAlpha = Math.min(1, a);
          c.fillStyle = '#fffbe0';
          c.fillRect(f.x - 1, f.y - 1, 2.4, 2.4);
        }
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
      }
    },

    /* #сад сакуры: солнечный день, аллея под цветущими деревьями. Деревья — четыре готовых рисунка, расставленные рядами: дальние меньше и бледнее */
    sakura: {
      fx: { bloom: 0.1, vig: 0.42 },
      init(w, h, rnd) {
        const hor = h * 0.62,
          cx = w * 0.5,
          ox = 40,
          X = w + ox * 2,
          s = { hor, ox };
        s.sky = daySky(w, h, hor, [
          [0, '#2c7cc0'],
          [0.45, '#66b0de'],
          [0.85, '#b9dcee'],
          [1, '#f2e3e8']
        ]);
        s.cl = cirrus(w, hor, rnd, 1.1);
        /* рисунки деревьев */
        const TH = h * 1.02,
          tf = mkTufts(TH * 0.024, SAK, rnd),
          TR = [0, 1, 2, 3].map(() => {
            const o = lay(TH * 1.35, TH),
              q = o.getContext('2d'),
              mx = TH * 0.675,
              all = { S: [], F: [] };
            let x = mx,
              y = TH,
              a = -Math.PI / 2 + (rnd() - 0.5) * 0.24;
            for (let i = 0; i < 12; i++) {
              const x0 = x,
                y0 = y;
              a += (rnd() - 0.5) * 0.16;
              x += Math.cos(a) * TH * 0.033;
              y += Math.sin(a) * TH * 0.033;
              all.S.push([x0, y0, x, y, TH * (0.068 - i * 0.0022 + (i ? 0 : 0.02))]);
            }
            const n = 7;
            for (let i = 0; i < n; i++) {
              const B = bough(
                x + (rnd() - 0.5) * TH * 0.02,
                y + rnd() * TH * 0.05,
                -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.3 + (rnd() - 0.5) * 0.2,
                TH * (0.42 + rnd() * 0.12),
                TH * 0.034,
                rnd,
                { r: TH * 0.024, lv: 2, from: 0.28, den: 1.3, g: 0.35, sh: (fx, fy) => 1.95 - (fy / TH) * 3 + (mx - fx) / TH }
              );
              all.S.push(...B.S);
              all.F.push(...B.F);
            }
            drawBough(q, all, tf, rnd, '#2b1a1e');
            return o;
          });
        /* земля: трава, дорожка, тени и ковёр лепестков */
        const gr = (s.gr = lay(X, h)),
          q = gr.getContext('2d'),
          gx = ox + cx;
        q.fillStyle = lin(q, hor, h, [
          [0, '#c4c3a2'],
          [0.12, '#93b06c'],
          [0.5, '#5f8f45'],
          [1, '#35602c']
        ]);
        q.fillRect(0, hor, X, h - hor);
        const pw = f => w * (0.012 + 0.27 * f);
        for (let i = 0; i < 5200; i++) {
          const f = Math.pow(rnd(), 0.75),
            y = hor + (h - hor) * f,
            l = 1.5 + 13 * f,
            x = rnd() * X;
          q.strokeStyle = `hsla(${84 + rnd() * 34},${38 + rnd() * 22}%,${26 + rnd() * 34}%,.5)`;
          q.lineWidth = 0.6 + f * 1.1;
          q.beginPath();
          q.moveTo(x, y);
          q.quadraticCurveTo(x, y - l * 0.7, x + (rnd() - 0.5) * l, y - l);
          q.stroke();
        }
        q.beginPath();
        q.moveTo(gx - pw(0), hor);
        for (let i = 0; i <= 20; i++) q.lineTo(gx - pw(i / 20) * (1 + Math.sin(i * 1.7) * 0.025), hor + ((h - hor) * i) / 20);
        for (let i = 20; i >= 0; i--) q.lineTo(gx + pw(i / 20) * (1 + Math.sin(i * 2.3) * 0.025), hor + ((h - hor) * i) / 20);
        q.closePath();
        q.fillStyle = lin(q, hor, h, [
          [0, '#f0dcd8'],
          [0.4, '#d9bfb6'],
          [1, '#a98f8a']
        ]);
        q.fill();
        /* ряды деревьев: f — близость, 0 далеко, 1 рядом */
        const row = (q, f, near) => {
          const k = 0.13 + 0.87 * f * f,
            y = hor + (h - hor) * (0.03 + 0.93 * Math.pow(f, 1.6)),
            zz = TH * k,
            L = [];
          for (const sd of [-1, 1])
            for (let j = 0; j < 9; j++) {
              const x = gx + sd * (w * (0.045 + 0.47 * Math.pow(f, 1.5)) + j * zz * 0.62 + rnd() * zz * 0.12);
              if (Math.abs(x - gx) > w * 0.62 + zz * 0.5 || (near && j)) break;
              L.push([x, (rnd() * 4) | 0, rnd() < 0.5]);
            }
          for (const [x, i, fl] of L) {
            blob(gr.getContext('2d'), x + zz * 0.1, y, zz * 0.62, zz * 0.075 + 2, 'rgba(24,44,36,.95)', 0.75);
            q.save();
            q.translate(x, y - zz * 0.985);
            if (fl) q.scale(-1, 1);
            q.drawImage(TR[i], -zz * 0.675, 0, zz * 1.35, zz);
            q.restore();
          }
        };
        const mid = (s.mid = lay(X, h)),
          m = mid.getContext('2d');
        for (let i = 0; i < 9; i++) {
          row(m, (i / 9) * 0.78);
          m.save();
          m.globalCompositeOperation = 'source-atop';
          m.fillStyle = `rgba(214,226,244,${0.16 - i * 0.017})`;
          m.fillRect(0, 0, X, h);
          m.restore();
        }
        s.near = lay(X, h);
        row(s.near.getContext('2d'), 1, 1);
        /* лепестки на земле */
        for (let i = 0; i < 6500; i++) {
          const f = Math.pow(rnd(), 0.8),
            y = hor + (h - hor) * f,
            r = 0.5 + 2.7 * f;
          q.globalAlpha = 0.55 + rnd() * 0.45;
          q.fillStyle = ['#ffd9e4', '#f6a9c1', '#fff0f4', '#e98aaa'][(rnd() * 4) | 0];
          q.beginPath();
          q.ellipse(rnd() * X, y, r, r * 0.45, rnd() * 3, 0, TAU);
          q.fill();
        }
        q.globalAlpha = 1;
        /* ветки над головой */
        const U = Math.min(h, w * 1.1),
          t2 = mkTufts(U * 0.026, SAK, rnd),
          top = (s.top = lay(X, h + 60)),
          tq = top.getContext('2d'),
          op = { r: U * 0.026, lv: 2, from: 0.05, den: 0.85, g: 0.7, sh: (x, y) => 1.7 - (y / h) * 2 };
        tq.translate(0, 60);
        for (const [x, y, a, l] of [
          [-0.03, 0.02, 0.2, 0.62],
          [-0.03, 0.2, -0.12, 0.4],
          [1.03, 0.01, 2.85, 0.66],
          [1.03, 0.22, 3.3, 0.38],
          [0.3, -0.06, 0.25, 0.4],
          [0.74, -0.06, 2.8, 0.4]
        ])
          drawBough(tq, bough(ox + x * w, y * h, a, l * U, U * 0.02, rnd, op), t2, rnd);
        s.P = mkPetals(Math.round(cl(w / 16, 34, 95)), w, h);
        return s;
      },
      scDraw(c, w, h, t, s, E) {
        const { px, py } = E,
          { ox, hor } = s;
        put(c, s.sky, 0, 0);
        const d = (t * 5) % w;
        put(c, s.cl, -d, 0);
        put(c, s.cl, w - d, 0);
        glow(c, w * 0.5, hor * 0.92, h * 0.5, 'rgba(255,244,226,.9)', 0.6 + E.b * 0.3);
        put(c, s.gr, -ox - px * 8, -py * 2);
        put(c, s.mid, -ox - px * 8, -py * 2);
        put(c, s.near, -ox - px * 20, -py * 4);
        /* солнце сквозь кроны */
        c.save();
        c.globalCompositeOperation = 'screen';
        for (let i = 0; i < 5; i++) {
          const x = w * (0.3 + i * 0.11) + Math.sin(t * 0.1 + i) * 14,
            r = w * (0.035 + 0.02 * (i % 2));
          c.globalAlpha = 0.09 + 0.05 * Math.sin(t * 0.4 + i * 2) + E.m * 0.06;
          c.fillStyle = lin(c, 0, h, [
            [0, 'rgba(255,240,214,.9)'],
            [1, 'rgba(255,240,214,0)']
          ]);
          poly(c, [
            [x, 0],
            [x + r, 0],
            [x + r * 2.4 - w * 0.12, h],
            [x - w * 0.12, h]
          ]);
          c.fill();
        }
        c.restore();
        sway(c, s.top, -ox - px * 34, -68 - py * 7, w / 2, -h, Math.sin(t * 0.55) * 0.004 + E.beat * 0.002);
        drawPetals(c, s.P, w, h, t, E);
      }
    },

    /* #гора Фудзи: снежная вершина под синим небом в раме из веток сакуры, справа внизу плакучая сакура */
    fuji: {
      fx: { bloom: 0.08, vig: 0.4 },
      init(w, h, rnd) {
        const hor = h * 0.955,
          U = Math.min(h, w * 1.05),
          ox = 40,
          X = w + ox * 2,
          s = { hor, ox };
        s.sky = daySky(w, h, hor, [
          [0, '#1f6cb0'],
          [0.4, '#4396d0'],
          [0.75, '#86bfe0'],
          [1, '#dfe6e8']
        ]);
        s.cl = cirrus(w, h * 0.9, rnd, 0.95);
        /* гора считается по точкам: склоны с оврагами от вершины, свет слева, снег спускается языками */
        const mw = Math.max(w * 1.16, h * 1.05),
          mh = Math.min(h * 0.35, mw * 0.25),
          z = Math.min(LD, 1.6),
          nw = Math.round(mw * z),
          nh = Math.round(mh * z),
          mo = (s.mo = off(nw, nh)),
          mq = mo.getContext('2d'),
          im = mq.createImageData(nw, nh),
          D = im.data,
          N = noise(rnd),
          C = 0.05,
          KK = 2.5,
          EE = Math.exp(-KK),
          mix = (a, b, k) => a + (b - a) * k;
        mo.lw = mw;
        mo.lh = mh;
        for (let x = 0; x < nw; x++) {
          const u = (x / nw - 0.5) * 2,
            au = Math.abs(u),
            d0 = Math.max(0, (au - C) / (1 - C)),
            hgt = (Math.exp(-KK * d0) - EE) / (1 - EE),
            top =
              1 -
              hgt * 0.965 +
              (fbm(N, u * 40 + 90, 3, 3, 64) - 0.5) * 0.03 * hgt +
              (au < C ? 0.02 * Math.cos((u / C) * 1.57) * (0.6 + 0.4 * Math.sin(u * 160)) : 0);
          for (let y = Math.max(0, Math.floor(top * nh) - 1); y < nh; y++) {
            const v = y / nh,
              i = (y * nw + x) * 4,
              al = cl(y - top * nh + 1, 0, 1);
            if (!al) continue;
            const dd = -Math.log(Math.max(1e-4, (1 - v) * (1 - EE) + EE)) / KK,
              sx = cl(u / (C + (1 - C) * dd), -1, 1),
              th = Math.asin(sx * 0.98),
              gq = fbm(N, th * 7 + 40, v * 1.6 + 4, 5, 64),
              g2 = fbm(N, th * 7 + 40.16, v * 1.6 + 4, 5, 64),
              ro = fbm(N, (x / nw) * 120, v * 34, 4, 64),
              L = cl(0.56 - 0.3 * sx + (g2 - gq) * 5.2 + (ro - 0.5) * 0.5, 0, 1),
              sl =
                0.47 + (gq - 0.5) * 1.15 + (g2 - gq) * 2.2 + (fbm(N, th * 38 + 9, v * 7, 3, 64) - 0.5) * 0.5 + (ro - 0.5) * 0.45,
              sn = (1 - step(sl - 0.07, sl + 0.05, v)) * 0.97,
              hz = 0.16 + 0.5 * v * v,
              fo = step(0.55, 0.85, v + (ro - 0.5) * 0.3);
            let r = mix(mix(40, 112, L), mix(26, 58, L), fo),
              g = mix(mix(46, 108, L), mix(50, 88, L), fo),
              b = mix(mix(76, 134, L), mix(62, 84, L), fo);
            const l2 = cl(L * 1.35, 0, 1);
            r = mix(r, mix(132, 255, l2), sn);
            g = mix(g, mix(156, 252, l2), sn);
            b = mix(b, mix(200, 250, l2), sn);
            const ha = hz * (1 - sn * 0.75);
            D[i] = mix(r, 122, ha);
            D[i + 1] = mix(g, 160, ha);
            D[i + 2] = mix(b, 196, ha);
            D[i + 3] = 255 * al;
          }
        }
        mq.putImageData(im, 0, 0);
        s.mx = w * 0.52 - mw / 2;
        s.my = hor - mh;
        /* предгорья и полоса леса */
        const fo = (s.fo = lay(X, h)),
          q = fo.getContext('2d');
        for (const [b, am, c0, c1] of [
          [0.965, 0.05, '#6f93ae', '#5c8094'],
          [0.985, 0.042, '#41636e', '#35545a']
        ]) {
          fillRidge(q, ridge(X, h * b, h * am, rnd), h);
          q.fillStyle = lin(q, h * (b - am), h, [
            [0, c0],
            [1, c1]
          ]);
          q.fill();
        }
        for (let k = 0; k < 3; k++)
          for (let x = 0; x < X; x += 5 + rnd() * 6)
            pine(q, x, h * (0.985 + k * 0.012), h * (0.018 + rnd() * 0.022), ['#27464a', '#1c363a', '#12272a'][k]);
        q.fillStyle = '#12272a';
        q.fillRect(0, h * 0.99, X, h * 0.02);
        /* ветки: задние темнее, передние на солнце */
        const tb = mkTufts(U * 0.021, SAK, rnd),
          tf = mkTufts(U * 0.025, SAK, rnd),
          mk = (L, T, r, den) => {
            const o = lay(X, h + 60),
              q = o.getContext('2d');
            q.translate(0, 60);
            for (const [x, y, a, l, wd] of L)
              drawBough(
                q,
                bough(ox + x * w, y * h, a, l * U, wd * U, rnd, {
                  r: r * U,
                  lv: 2,
                  from: 0.12,
                  den,
                  g: 0.32,
                  sh: (x, y) => 1.7 - (y / h) * 1.5
                }),
                T,
                rnd,
                '#2a191c'
              );
            return o;
          };
        s.b1 = mk(
          [
            [0.62, -0.04, 2.5, 0.5, 0.016],
            [1.03, 0.1, 3.0, 0.72, 0.022],
            [0.2, -0.05, 2.4, 0.3, 0.014],
            [0.85, -0.05, 2.2, 0.42, 0.016]
          ],
          tb,
          0.021,
          0.75
        );
        s.b2 = mk(
          [
            [-0.03, 0.09, -0.04, 0.72, 0.02],
            [-0.03, 0.42, -0.38, 0.62, 0.018],
            [-0.02, 0.24, 0.1, 0.3, 0.012]
          ],
          tf,
          0.025,
          0.72
        );
        s.b3 = mk(
          [
            [1.03, 0.36, 3.45, 0.85, 0.03],
            [1.03, 0.56, 3.36, 0.62, 0.024],
            [1.03, 0.2, 3.3, 0.55, 0.02]
          ],
          tf,
          0.025,
          0.72
        );
        /* плакучая сакура: тонкие плети с мелкими тёмно-розовыми цветами */
        const we = (s.we = lay(X, h)),
          wq = we.getContext('2d'),
          fl = WEEP.map(p =>
            [0, 1, 2].map(i => {
              const o = lay(24, 24);
              flower(o.getContext('2d'), 12, 12, 11, i, 1 - i * 0.2, p);
              return o;
            })
          );
        wq.lineCap = 'round';
        for (let i = 0; i < 58; i++) {
          const f = i / 58,
            x0 = ox + w - U * (0.02 + 0.36 * rnd()) + U * 0.06,
            dx = (ox + w - x0) / U,
            y0 = h * (0.6 + dx * 0.55 + rnd() * 0.1),
            ln = U * (0.16 + rnd() * 0.3),
            bn = -U * (0.02 + rnd() * 0.07);
          wq.strokeStyle = '#4a1a30';
          wq.lineWidth = 1;
          wq.beginPath();
          wq.moveTo(x0 + U * 0.05, y0);
          wq.quadraticCurveTo(x0 + bn, y0 - U * 0.02, x0 + bn, y0 + ln);
          wq.stroke();
          const n = Math.round(ln / (U * 0.0075));
          for (let j = 0; j < n; j++) {
            const u = j / n,
              v = 1 - u,
              x = v * v * (x0 + U * 0.05) + 2 * v * u * (x0 + bn) + u * u * (x0 + bn),
              y = v * v * y0 + 2 * v * u * (y0 - U * 0.02) + u * u * (y0 + ln),
              r = U * (0.0045 + rnd() * 0.0065),
              k = cl(Math.floor(f * 2.2 + rnd() * 1.8), 0, 3);
            wq.drawImage(fl[k][(rnd() * 3) | 0], x + (rnd() - 0.5) * U * 0.016 - r, y - r, r * 2, r * 2);
          }
        }
        s.P = mkPetals(Math.round(cl(w / 24, 26, 64)), w, h);
        return s;
      },
      scDraw(c, w, h, t, s, E) {
        const { px, py } = E,
          { ox } = s,
          d = (t * 4) % w;
        put(c, s.sky, 0, 0);
        put(c, s.cl, -d, 0);
        put(c, s.cl, w - d, 0);
        glow(c, w * 0.2, h * 0.86, h * 0.6, 'rgba(255,240,222,.8)', 0.35 + E.b * 0.25);
        put(c, s.mo, s.mx - px * 3, s.my);
        put(c, s.fo, -ox - px * 7, 0);
        const v = Math.sin(t * 0.5);
        sway(c, s.b1, -ox - px * 13, -65 - py * 4, w * 0.8, -h * 0.4, v * 0.003);
        sway(c, s.b3, -ox - px * 24, -60 - py * 6, w * 1.1, h * 0.35, Math.sin(t * 0.62 + 1) * 0.005 + E.beat * 0.003);
        sway(c, s.b2, -ox - px * 28, -60 - py * 7, -w * 0.1, h * 0.15, Math.sin(t * 0.7 + 2) * 0.006 + E.beat * 0.003);
        sway(c, s.we, -ox - px * 34, -py * 5, w, h * 0.5, Math.sin(t * 0.8) * 0.012);
        drawPetals(c, s.P, w, h, t, E);
      }
    },

    /* #чёрная дыра. При открытии один раз считается путь лучей света рядом с дырой: поэтому дальняя часть диска честно изгибается над ней и под ней, а сторона, что летит к нам, ярче. В кадре остаётся только повернуть готовый узор диска */
    blackhole: {
      fx: { bloom: 0.6, vig: 0.6 },
      init(w, h, rnd) {
        const hw = Math.min(w * 0.66, h * 0.98),
          hh = hw * 0.5,
          mw = Math.round(Math.min(440, hw)) & ~1,
          mh = mw >> 1,
          TX = 0.56,
          D0 = 18,
          el = 0.13,
          RI = 2.7,
          RO = 8.6,
          N = noise(rnd);
        const cvs = off(mw, mh),
          im = cvs.getContext('2d').createImageData(mw, mh),
          PX = [],
          HL = new Uint8Array(mw * mh),
          cy0 = D0 * Math.sin(el),
          cz0 = -D0 * Math.cos(el);
        const hit = (x, z, vx, vz, vl) => {
          const r = Math.hypot(x, z);
          if (r < RI || r > RO) return null;
          const bt = Math.sqrt(0.5 / (r - 1)),
            cs = (z * vx - x * vz) / (r * vl),
            de = Math.sqrt(1 - bt * bt) / (1 - bt * cs),
            f = (r - RI) / (RO - RI);
          return [
            Math.min(255, (f * 256) | 0),
            (Math.atan2(z, x) / TAU) * 1024 + 1024,
            Math.pow(RI / r, 1.5) * Math.min(1, f * 9) * Math.pow(1 - f, 0.7) * Math.pow(de, 1.9) * 1.15
          ];
        };
        for (let iy = 0; iy < mh; iy++)
          for (let ix = 0; ix < mw / 2; ix++) {
            const sx = (((ix + 0.5) / mw) * 2 - 1) * TX,
              sy = (1 - ((iy + 0.5) / mh) * 2) * TX * 0.5,
              l = Math.hypot(1, sx, sy);
            let x = 0,
              y = cy0,
              z = cz0,
              vx = sx / l,
              vy = (-Math.sin(el) + sy * Math.cos(el)) / l,
              vz = (Math.cos(el) + sy * Math.sin(el)) / l;
            const hx = y * vz - z * vy,
              hy = z * vx - x * vz,
              hz = x * vy - y * vx,
              h2 = hx * hx + hy * hy + hz * hz,
              A = [],
              B = [];
            let hole = 0,
              rm = 99;
            for (let k = 0; k < 220; k++) {
              const r2 = x * x + y * y + z * z,
                r = Math.sqrt(r2);
              if (r < rm) rm = r;
              if (r < 1.03) {
                hole = 1;
                break;
              }
              if (r > D0 + 1 && x * vx + y * vy + z * vz > 0) break;
              const d = r > 6 ? r * 0.13 : Math.max(0.03, r * 0.065),
                a = ((-1.5 * h2) / (r2 * r2 * r)) * d;
              vx += a * x;
              vy += a * y;
              vz += a * z;
              const x2 = x + vx * d,
                y2 = y + vy * d,
                z2 = z + vz * d;
              if (y * y2 < 0 && A.length < 2) {
                const f = y / (y - y2),
                  X = x + (x2 - x) * f,
                  Z = z + (z2 - z) * f,
                  vl = Math.hypot(vx, vy, vz),
                  p = hit(X, Z, vx, vz, vl),
                  m = hit(-X, Z, -vx, vz, vl);
                if (p) {
                  A.push(p);
                  B.push(m);
                }
              }
              x = x2;
              y = y2;
              z = z2;
            }
            if (!hole) {
              const f = step(1.52, 1.95, rm);
              for (const T of [A, B]) for (const q of T) q[2] *= f;
            }
            const i = iy * mw + ix,
              j = iy * mw + mw - 1 - ix;
            HL[i] = HL[j] = hole;
            for (const [o, T] of [
              [i, A],
              [j, B]
            ])
              if (T.length)
                PX.push(o, T[0][0], T[0][1], T[0][2], T[1] ? T[1][0] : 0, T[1] ? T[1][1] : 0, T[1] ? T[1][2] * 0.8 : 0);
          }
        for (let i = 0; i < HL.length; i++) if (HL[i]) im.data[i * 4 + 3] = 255;
        /* узор газа: длинные полосы вдоль вращения; цвет от тёмно-фиолетового через розовый к белому */
        const T = new Float32Array(256 * 1024);
        for (let r = 0; r < 256; r++)
          for (let p = 0; p < 1024; p++) {
            const v = fbm(N, p / 128 + r * 0.019, r * 0.13, 4, 8);
            T[r * 1024 + p] = 0.18 + 1.35 * step(0.28, 0.78, v);
          }
        const ST = [
            [0, 60, 10, 120, 0],
            [0.12, 110, 30, 170, 90],
            [0.35, 225, 60, 165, 205],
            [0.62, 255, 140, 130, 245],
            [0.85, 255, 215, 180, 255],
            [1, 255, 248, 235, 255]
          ],
          LT = new Uint8ClampedArray(1024);
        for (let i = 0; i < 256; i++) {
          const v = i / 255;
          let k = 0;
          while (k < 4 && v > ST[k + 1][0]) k++;
          const a = ST[k],
            b = ST[k + 1],
            f = (v - a[0]) / (b[0] - a[0]);
          for (let j = 0; j < 4; j++) LT[i * 4 + j] = a[j + 1] + (b[j + 1] - a[j + 1]) * f;
        }
        return {
          hw,
          hh,
          cvs,
          im,
          PX: new Float32Array(PX),
          HL,
          T,
          LT,
          OA: new Int32Array(256),
          OB: new Int32Array(256),
          RI,
          RO,
          M: Math.min(w, h),
          bg: nebula(w, h, rnd, 0.5, 2.2, 0.4),
          st: mkStars((w * h) / 2400, w, h, 1, rnd)
        };
      },
      scDraw(c, w, h, t, s, E) {
        const cx = w / 2 + E.px * w * 0.02,
          cy = h * 0.5 + E.py * h * 0.015,
          { PX, HL, T, LT, OA, OB } = s,
          d = s.im.data;
        c.fillStyle = '#020006';
        c.fillRect(0, 0, w, h);
        c.drawImage(s.bg, 0, 0, w, h);
        c.save();
        c.translate(E.px * w * 0.006, E.py * h * 0.006);
        drawStars(c, s.st, t, E.hi);
        c.restore();
        glow(c, cx, cy, s.M * 0.85, 'rgba(150,70,235,.2)', 1);
        glow(c, cx - s.hw * 0.1, cy, s.M * 0.45, 'rgba(255,110,130,.22)', 1 + E.b * 0.4);
        /* ближе к дыре газ вращается быстрее; две копии узора сменяют друг друга, чтобы полосы не закрутились в кашу */
        const P = 18,
          ta = t % P,
          tb = (t + P / 2) % P,
          wb = Math.abs((ta / P) * 2 - 1),
          wa = 1 - wb,
          G = (1 + E.b * 0.45 + E.beat * 0.35) * 185;
        for (let r = 0; r < 256; r++) {
          const o = 1.5 * Math.pow(s.RI / (s.RI + ((s.RO - s.RI) * r) / 256), 1.5) * 163;
          OA[r] = (ta * o) | 0;
          OB[r] = (tb * o + 400) | 0;
        }
        for (let i = 0; i < PX.length; i += 7) {
          const o = PX[i],
            r = PX[i + 1],
            p = PX[i + 2] | 0,
            r0 = r * 1024;
          let v = (T[r0 + ((p + OA[r]) & 1023)] * wa + T[r0 + ((p + OB[r]) & 1023)] * wb) * PX[i + 3];
          if (PX[i + 6]) {
            const r2 = PX[i + 4],
              p2 = PX[i + 5] | 0,
              q0 = r2 * 1024;
            v += (T[q0 + ((p2 + OA[r2]) & 1023)] * wa + T[q0 + ((p2 + OB[r2]) & 1023)] * wb) * PX[i + 6];
          }
          const l = Math.min(255, (v * G) | 0) * 4,
            j = o * 4;
          if (HL[o]) {
            const a = LT[l + 3] / 255;
            d[j] = LT[l] * a;
            d[j + 1] = LT[l + 1] * a;
            d[j + 2] = LT[l + 2] * a;
          } else {
            d[j] = LT[l];
            d[j + 1] = LT[l + 1];
            d[j + 2] = LT[l + 2];
            d[j + 3] = LT[l + 3];
          }
        }
        s.cvs.getContext('2d').putImageData(s.im, 0, 0);
        c.save();
        c.translate(cx, cy);
        c.rotate(-0.13 + Math.sin(t * 0.05) * 0.02);
        c.imageSmoothingQuality = 'high';
        c.drawImage(s.cvs, -s.hw, -s.hh, s.hw * 2, s.hh * 2);
        const rr = s.hw * 0.262;
        c.globalCompositeOperation = 'lighter';
        for (const [lw, al] of [
          [5, 0.16],
          [1.4, 0.8]
        ]) {
          c.strokeStyle = hlin(c, -rr, rr, [
            [0, `rgba(255,215,190,${al})`],
            [0.6, `rgba(255,130,190,${al * 0.6})`],
            [1, `rgba(170,90,255,${al * 0.35})`]
          ]);
          c.lineWidth = lw;
          c.beginPath();
          c.arc(0, 0, rr, 0, TAU);
          c.stroke();
        }
        c.restore();
      }
    },

    /* #ночная пустыня: Млечный Путь, дюны с лунной и теневой стороной, стоянка с костром, караван, падающие звёзды, песок на ветру */
    dunes: {
      fx: { bloom: 0.5, vig: 0.5 },
      init(w, h, rnd) {
        const X = w * 1.12,
          U = Math.min(w, h) / 100,
          mw = lay(w, h),
          q = mw.getContext('2d');
        q.drawImage(nebula(w, h, rnd, -0.5, 16, 0.62), 0, 0, w, h);
        q.save();
        q.translate(w / 2, h / 2);
        q.rotate(-0.5);
        for (let i = 0; i < 3800; i++) {
          q.fillStyle = `rgba(255,245,255,${(0.15 + rnd() * 0.6).toFixed(2)})`;
          q.fillRect(
            (rnd() - 0.5) * Math.hypot(w, h),
            (rnd() + rnd() + rnd() - 1.5) * h * 0.13,
            rnd() < 0.06 ? 1.7 : 0.9,
            rnd() < 0.06 ? 1.7 : 0.9
          );
        }
        q.restore();
        const du = [
          [0.75, 0.13, '#6b3f7c', '#2c1545', '#26103c', 0.012],
          [0.86, 0.16, '#4a2762', '#190a2c', '#170828', 0.028],
          [0.99, 0.2, '#2c1440', '#0a0414', '#0b0417', 0.05]
        ].map(([b, a, c1, c2, c3, par], n) => {
          const o = lay(X, h),
            r = o.getContext('2d'),
            P = ridge(X, h * b, Math.min(h, w * 0.9) * a, rnd, null, 0);
          fillRidge(r, P, h + 2);
          r.fillStyle = lin(r, h * (b - a), h * (b + 0.05), [
            [0, c1],
            [1, c2]
          ]);
          r.fill();
          r.save();
          fillRidge(r, P, h + 2);
          r.clip();
          /* рябь на песке идёт вдоль склона */
          r.lineWidth = 0.8;
          for (let k = 1; k < 26; k++) {
            r.strokeStyle = `rgba(255,205,240,${(0.075 * (1 - k / 26)).toFixed(3)})`;
            r.beginPath();
            P.forEach(([x, y], i) => {
              const yy = y + Math.pow(k, 1.25) * U * 0.55 + Math.sin(x * 0.05 + k * 1.7) * U * 0.18;
              i ? r.lineTo(x, yy) : r.moveTo(x, yy);
            });
            r.stroke();
          }
          /* от каждой вершины вниз змеится гребень: правее него тень */
          for (let i = 4; i < P.length - 4; i++) {
            const [x, y] = P[i];
            if (y < P[i - 1][1] && y <= P[i + 1][1] && y < P[i - 4][1] && y < P[i + 4][1]) {
              let j = i;
              while (j < P.length - 1 && P[j + 1][1] >= P[j][1]) j++;
              const [vx, vy] = P[j],
                H = h * 0.2;
              r.fillStyle = hlin(r, x - U * 2, vx + U * 8, [
                [0, c3],
                [1, c3 + '00']
              ]);
              r.beginPath();
              r.moveTo(x, y);
              r.bezierCurveTo(x + U * 5, y + H * 0.3, x - U * 9, y + H * 0.5, x + U * 2, y + H * 1.5);
              r.lineTo(vx + U * 10, y + H * 1.5);
              r.lineTo(vx + U * 8, vy);
              for (let k = j; k >= i; k--) r.lineTo(P[k][0], P[k][1]);
              r.fill();
            }
          }
          r.restore();
          r.strokeStyle = `rgba(255,205,240,${0.4 - n * 0.1})`;
          r.lineWidth = 1.4;
          poly(r, P);
          r.stroke();
          return { o, par, P };
        });
        const yAt = (P, x) => {
          let b = P[0];
          for (const p of P) {
            if (p[0] > x) break;
            b = p;
          }
          return b[1];
        };
        /* стоянка на ближней дюне: два шатра и место костра */
        const N = du[2],
          n = N.o.getContext('2d'),
          fx = X * 0.3,
          fy = yAt(N.P, fx) + U * 1.2;
        for (const [dx, sz] of [
          [-U * 13, 9],
          [U * 9, 7]
        ]) {
          const tx = fx + dx,
            ty = yAt(N.P, tx) + U * 1.2,
            s = U * sz * 0.5,
            to = Math.sign(-dx);
          n.fillStyle = '#07020e';
          n.beginPath();
          n.moveTo(tx - s * 1.25, ty);
          n.quadraticCurveTo(tx - s * 0.35, ty - s * 0.5, tx, ty - s * 1.35);
          n.quadraticCurveTo(tx + s * 0.35, ty - s * 0.5, tx + s * 1.25, ty);
          n.fill();
          n.fillStyle = 'rgba(255,150,80,.5)';
          n.beginPath();
          n.moveTo(tx + to * s * 1.2, ty);
          n.quadraticCurveTo(tx + to * s * 0.35, ty - s * 0.5, tx, ty - s * 1.3);
          n.quadraticCurveTo(tx + to * s * 0.16, ty - s * 0.5, tx + to * s * 0.5, ty);
          n.fill();
          n.strokeStyle = '#07020e';
          n.lineWidth = U * 0.18;
          n.beginPath();
          n.moveTo(tx, ty - s * 1.3);
          n.lineTo(tx, ty - s * 1.7);
          n.stroke();
        }
        return {
          X,
          U,
          mw,
          du,
          yAt,
          fx,
          fy,
          cr: X * 0.55,
          st: mkStars((w * h) / 2800, w, h, 0.85, rnd),
          S: [...Array(Math.round(w / 10))].map(() => ({
            x: rnd() * w,
            y: h * (0.8 + rnd() * 0.2),
            v: 30 + rnd() * 60,
            l: U * (0.5 + rnd() * 2)
          })),
          ss: null,
          nss: 3
        };
      },
      /* верблюд с поклажей; k — шаг ног */
      camel(c, x, y, u, k) {
        c.beginPath();
        c.ellipse(x, y - u * 2.5, u * 1.5, u * 0.62, 0, 0, TAU);
        c.ellipse(x - u * 0.1, y - u * 3.05, u * 0.75, u * 0.55, 0, 0, TAU);
        c.fill();
        c.lineWidth = u * 0.34;
        c.beginPath();
        c.moveTo(x + u * 1.3, y - u * 2.5);
        c.quadraticCurveTo(x + u * 2.1, y - u * 2.3, x + u * 2.15, y - u * 3.5);
        c.stroke();
        c.beginPath();
        c.ellipse(x + u * 2.45, y - u * 3.6, u * 0.5, u * 0.24, 0.15, 0, TAU);
        c.fill();
        c.lineWidth = u * 0.22;
        c.beginPath();
        for (const [lx, p] of [
          [-1.05, 0],
          [-0.7, 2.4],
          [0.75, 1.2],
          [1.05, 3.8]
        ]) {
          const d = Math.sin(k + p) * u * 0.42;
          c.moveTo(x + lx * u, y - u * 2.2);
          c.lineTo(x + lx * u + d * 0.4, y - u * 1.1);
          c.lineTo(x + lx * u + d, y);
        }
        c.moveTo(x - u * 1.45, y - u * 2.6);
        c.lineTo(x - u * 1.7, y - u * 1.7);
        c.stroke();
      },
      scDraw(c, w, h, t, s, E) {
        const px = E.px,
          py = E.py,
          dt = E.dt,
          U = s.U,
          ox = (s.X - w) / 2;
        c.fillStyle = lin(c, 0, h, [
          [0, '#02010d'],
          [0.45, '#140738'],
          [0.68, '#4a1560'],
          [0.8, '#8a2f78'],
          [1, '#1a0826']
        ]);
        c.fillRect(0, 0, w, h);
        c.save();
        c.translate(-px * w * 0.005, -py * h * 0.004);
        drawStars(c, s.st, t, E.hi);
        c.globalAlpha = 0.85 + E.m * 0.15;
        put(c, s.mw, 0, 0);
        c.globalAlpha = 1;
        c.restore();
        const mx = w * 0.18 - px * w * 0.008,
          my = h * 0.2,
          mr = U * 4;
        glow(c, mx, my, mr * 6, 'rgba(255,220,240,.3)', 1);
        c.fillStyle = '#f3e4f2';
        c.beginPath();
        c.arc(mx, my, mr, Math.PI * 0.42, Math.PI * 1.58, true);
        c.arc(mx - mr * 0.52, my, mr * 1.02, -Math.PI * 0.36, Math.PI * 0.36);
        c.fill();
        if (t > s.nss && !s.ss) {
          s.nss = t + R(2, 6);
          s.ss = { x: R(w * 0.3, w), y: R(0, h * 0.35), k: 0, a: R(0.35, 0.7) };
        }
        if (s.ss) {
          const m = s.ss;
          m.k += dt * 1.8;
          const L = U * 18,
            x = m.x - m.k * L * 1.6,
            y = m.y + m.k * L * m.a;
          c.globalAlpha = Math.sin(Math.min(1, m.k) * Math.PI);
          c.strokeStyle = hlin(c, x, x + L, [
            [0, 'rgba(255,255,255,1)'],
            [1, 'rgba(255,200,240,0)']
          ]);
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + L, y - L * m.a * 0.6);
          c.stroke();
          c.globalAlpha = 1;
          if (m.k > 1) s.ss = null;
        }
        s.du.forEach((d, i) => {
          const dx = -ox - px * w * d.par,
            dy = -py * h * d.par * 0.3;
          put(c, d.o, dx, dy);
          if (i === 0) {
            s.cr = (s.cr + dt * U * 0.55) % (s.X + U * 50);
            c.fillStyle = c.strokeStyle = '#150722';
            c.lineCap = 'round';
            for (let k = 0; k < 5; k++) {
              const x = s.cr - k * U * 6.2;
              if (x < 0 || x > s.X) continue;
              this.camel(c, x + dx, s.yAt(d.P, x) + dy + U * 0.25, U * 0.85, t * 2.2 + k * 1.7);
            }
          }
        });
        const d = s.du[2],
          fx = s.fx - ox - px * w * d.par,
          fy = s.fy - py * h * d.par * 0.3,
          fl = 0.75 + 0.15 * Math.sin(t * 9) + 0.1 * Math.sin(t * 23) + E.beat * 0.4;
        c.globalCompositeOperation = 'lighter';
        blob(c, fx, fy, U * 22, U * 7, 'rgba(255,120,50,.5)', fl * 0.8);
        glow(c, fx, fy - U * 1.4, U * 5, 'rgba(255,170,80,.8)', fl * 0.7);
        c.fillStyle = '#ffb45a';
        for (let k = -1; k <= 1; k++) {
          const H = U * (2.2 - Math.abs(k) * 0.8) * (0.8 + 0.3 * Math.sin(t * 11 + k * 2)),
            bx = fx + k * U * 0.6;
          c.beginPath();
          c.moveTo(bx - U * 0.45, fy);
          c.quadraticCurveTo(bx - U * 0.4, fy - H * 0.5, bx + Math.sin(t * 7 + k) * U * 0.3, fy - H);
          c.quadraticCurveTo(bx + U * 0.5, fy - H * 0.45, bx + U * 0.45, fy);
          c.fill();
        }
        for (let k = 0; k < 7; k++) {
          const f = (t * 0.35 + k * 0.143) % 1;
          c.globalAlpha = (1 - f) * 0.9;
          c.fillRect(fx + Math.sin(t * 2 + k * 2.3) * U * 1.6 * f, fy - U * 2 - f * U * 14, 1.5, 1.5);
        }
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
        c.strokeStyle = 'rgba(255,210,235,.2)';
        c.lineWidth = 1;
        c.beginPath();
        for (const p of s.S) {
          p.x += p.v * dt * (1 + E.b);
          p.y += Math.sin(t * 3 + p.x * 0.02) * 0.2;
          if (p.x > w + p.l) {
            p.x = -p.l;
            p.y = h * (0.8 + Math.random() * 0.2);
          }
          c.moveTo(p.x, p.y);
          c.lineTo(p.x - p.l, p.y);
        }
        c.stroke();
      }
    },

    /* #над облаками: сумерки, низкое солнце и море объёмных облаков в три слоя. Клубы считаются из шума один раз, свет падает на них со стороны солнца */
    clouds: {
      fx: { bloom: 0.26, vig: 0.45 },
      init(w, h, rnd) {
        const TW = Math.round(Math.max(w * 1.15, h * 1.3)),
          N = noise(rnd);
        const band = (top, hh, per, c1, c2, c3, dp = 1) => {
          const W0 = Math.round(TW / 3),
            H0 = Math.round(hh / 3),
            o = off(W0, H0),
            q = o.getContext('2d'),
            im = q.createImageData(W0, H0),
            d = im.data,
            sc = per / W0,
            puff = (x, y, n) => {
              let v = 0,
                a = 0.5,
                p = per;
              for (let i = 0; i < n; i++) {
                v += a * Math.abs(2 * N(x, y, p) - 1);
                a *= 0.5;
                x = x * 2 + 16;
                y = y * 2 + 9;
                p *= 2;
              }
              return v;
            };
          for (let y = 0, i = 0; y < H0; y++)
            for (let x = 0; x < W0; x++, i += 4) {
              const u = x * sc,
                v = y * sc * 1.25 + top * 37,
                lo = fbm(N, u, top * 91 + y * sc * 0.4, 2, per),
                b = puff(u, v, 5),
                dn = (y / H0) * 2.1 * dp - 0.62 + (lo - 0.5) * 1.5 + (b - 0.36) * 0.95;
              if (dn <= 0) {
                d[i] = c1[0];
                d[i + 1] = c1[1];
                d[i + 2] = c1[2];
                continue;
              }
              const up = puff(u + 0.05, v - 0.16, 3),
                li = cl(0.5 + (b - up) * 1.5, 0, 1) * Math.exp(-dn * 0.75),
                rim = 1 - step(0, 0.3, dn),
                k = cl(li * 1.5, 0, 1);
              for (let j = 0; j < 3; j++) {
                const m = c3[j] + (c2[j] - c3[j]) * k;
                d[i + j] = m + (c1[j] - m) * cl(rim * 0.75 + li * li * 0.55, 0, 1);
              }
              d[i + 3] = 255 * step(0, 0.14, dn);
            }
          q.putImageData(im, 0, 0);
          o.lw = TW;
          o.lh = hh;
          return o;
        };
        return {
          TW,
          st: mkStars((w * h) / 4500, w, h, 0.45, rnd),
          L: [
            [band(0.5, h * 0.45, 16, [255, 205, 205], [232, 130, 165], [126, 58, 130], 1.5), h * 0.52, 0.012, 5],
            [band(0.62, h * 0.4, 10, [255, 178, 205], [190, 92, 160], [78, 34, 104]), h * 0.6, 0.025, 11],
            [band(0.76, h * 0.48, 7, [236, 140, 196], [126, 56, 132], [34, 14, 56]), h * 0.69, 0.05, 20]
          ]
        };
      },
      scDraw(c, w, h, t, s, E) {
        const px = E.px,
          py = E.py,
          M = Math.min(w, h);
        c.fillStyle = lin(c, 0, h * 0.75, [
          [0, '#0b0628'],
          [0.35, '#371561'],
          [0.62, '#963a82'],
          [0.82, '#f0788f'],
          [1, '#ffb48c']
        ]);
        c.fillRect(0, 0, w, h);
        c.save();
        c.translate(-px * w * 0.004, 0);
        drawStars(c, s.st, t, E.hi);
        c.restore();
        const sx = w * 0.62 - px * w * 0.01,
          sy = h * 0.55,
          sr = M * 0.085 * (1 + E.b * 0.03);
        c.globalCompositeOperation = 'lighter';
        glow(c, sx, sy, M * 0.8, 'rgba(255,120,110,.4)', 1);
        glow(c, sx, sy, sr * 2.4, 'rgba(255,200,160,.35)', 1);
        c.save();
        c.translate(sx, sy);
        c.rotate(t * 0.012);
        c.fillStyle = rad(c, 0, 0, M * 0.75, [
          [0, 'rgba(255,190,150,.07)'],
          [1, 'rgba(255,150,150,0)']
        ]);
        c.beginPath();
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU,
            d = 0.09 + 0.04 * Math.sin(t * 0.4 + i * 2.1);
          c.moveTo(0, 0);
          c.lineTo(Math.cos(a - d) * M * 0.75, Math.sin(a - d) * M * 0.75);
          c.lineTo(Math.cos(a + d) * M * 0.75, Math.sin(a + d) * M * 0.75);
        }
        c.fill();
        c.restore();
        c.globalCompositeOperation = 'source-over';
        c.fillStyle = lin(c, sy - sr, sy + sr, [
          [0, '#ffdcae'],
          [1, '#ff8d80']
        ]);
        c.beginPath();
        c.arc(sx, sy, sr, 0, TAU);
        c.fill();
        for (const [o, y0, par, v] of s.L) {
          const x = -((t * v) % s.TW) - px * w * par,
            y = y0 - py * h * par * 0.5;
          for (let k = x > 0 ? -1 : 0; x + k * s.TW < w; k++) c.drawImage(o, x + k * s.TW, y, s.TW + 1, o.lh);
        }
        c.globalCompositeOperation = 'lighter';
        blob(c, sx, h * 0.62, w * 0.35, h * 0.1, 'rgba(255,140,120,.32)', 1);
        c.globalCompositeOperation = 'source-over';
      }
    }
  };

  /* #семь фонов нарисованы заново цельными сценами, с глубиной, как синтвейв и город */
  const FWC = ['255,80,190', '120,220,255', '255,210,110', '190,130,255', '120,255,190'];
  /* вспышка-шар: искры летят во все стороны объёмом. kd: 0 шар, 1 кольцо под наклоном, 2 золотая ива с длинными хвостами */
  const fwBurst = (s, x, y, rnd) => {
    const col = FWC[Math.floor(rnd() * FWC.length)],
      c2 = FWC[Math.floor(rnd() * FWC.length)],
      kd = rnd() < 0.18 ? 1 : rnd() < 0.3 ? 2 : 0,
      n = kd === 1 ? 70 : 100 + Math.floor(rnd() * 50),
      sp = s.U * (22 + rnd() * 16) * (kd === 2 ? 0.85 : 1),
      tl = rnd() * TAU,
      sq = 0.35 + rnd() * 0.5;
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU,
        z = rnd() * 2 - 1,
        r = kd === 1 ? 1 : Math.sqrt(1 - z * z) * (i % 3 ? 1 : 0.55),
        v = sp * (0.94 + rnd() * 0.12);
      let dx = Math.cos(a) * r,
        dy = kd === 1 ? Math.sin(a) * sq : i % 3 ? z : z * 0.55;
      if (kd === 1) [dx, dy] = [dx * Math.cos(tl) - dy * Math.sin(tl), dx * Math.sin(tl) + dy * Math.cos(tl)];
      s.P.push({
        x,
        y,
        vx: dx * v,
        vy: dy * v,
        l: 1,
        d: kd === 2 ? 0.24 : 0.36,
        n: kd === 2 ? 34 : 20,
        c: kd === 2 ? '255,205,120' : i % 3 ? col : c2,
        tr: []
      });
    }
    s.fl = { x, y, c: kd === 2 ? '255,205,120' : col, k: 1 };
  };
  const fwStep = (s, dt) => {
    const U = s.U;
    for (const p of s.P) {
      p.vy += U * 9 * dt;
      p.vx *= 1 - dt * 1.1;
      p.vy *= 1 - dt * 1.1;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.l -= dt * p.d;
      p.tr.push(p.x, p.y);
      if (p.tr.length > p.n) p.tr.splice(0, 2);
    }
    s.P = s.P.filter(p => p.l > 0);
    if (s.P.length > 1100) s.P.splice(0, s.P.length - 1100);
  };
  const MXCH = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン0123456789VXZ';
  Object.assign(SC, {
    /* неоновые волны: луна с кольцом над ночным морем, музыка лентами в небе, волны катятся к берегу */
    waves: {
      fx: { bloom: 0.6, vig: 0.55 },
      init(w, h, rnd) {
        const hz = h * 0.56,
          U = Math.min(w, h) / 100,
          X = w * 1.1,
          A = Math.min(h, w);
        const mt = lay(X, h),
          q = mt.getContext('2d'),
          P = ridge(X, hz, A * 0.17, rnd, u => 0.35 + 0.65 * Math.abs(Math.sin(u * Math.PI * 1.5)), 1.2);
        fillRidge(q, P, hz + 1);
        q.fillStyle = lin(q, hz - A * 0.17, hz, [
          [0, '#2a0a4a'],
          [1, '#12032a']
        ]);
        q.fill();
        q.strokeStyle = 'rgba(120,230,255,.75)';
        q.lineWidth = 1.5;
        q.shadowColor = '#6ef';
        q.shadowBlur = 8;
        poly(q, P);
        q.stroke();
        const m2 = lay(X, h),
          r = m2.getContext('2d'),
          P2 = ridge(X, hz, A * 0.08, rnd, null, 1);
        fillRidge(r, P2, hz + 1);
        r.fillStyle = '#0b0220';
        r.fill();
        r.strokeStyle = 'rgba(255,90,210,.6)';
        r.lineWidth = 1;
        poly(r, P2);
        r.stroke();
        return {
          hz,
          U,
          X,
          mt,
          m2,
          st: mkStars((w * h) / 3200, w, h, 0.5, rnd),
          R: [...Array(6)].map((_, i) => ({
            y: 0.16 + i * 0.045,
            a: U * (1.6 + rnd() * 2.6),
            f: 1 + rnd() * 2,
            s: 0.4 + rnd() * 0.8,
            p: rnd() * TAU,
            c: i % 2 ? '255,90,210' : '90,220,255'
          }))
        };
      },
      scDraw(c, w, h, t, s, E) {
        const hz = s.hz,
          px = E.px,
          py = E.py,
          U = s.U,
          ox = (s.X - w) / 2;
        c.fillStyle = lin(c, 0, hz, [
          [0, '#03011a'],
          [0.5, '#170540'],
          [0.85, '#5a1470'],
          [1, '#ff4fa0']
        ]);
        c.fillRect(0, 0, w, hz + 1);
        c.save();
        c.translate(-px * w * 0.005, -py * h * 0.004);
        drawStars(c, s.st, t, E.hi);
        c.restore();
        const mr = Math.min(w, h) * 0.11,
          mx = w * 0.5 - px * w * 0.01,
          my = hz - mr * 1.2;
        glow(c, mx, my, mr * 4, 'rgba(255,90,200,.45)', 0.8 + E.b * 0.2);
        glow(c, mx, my, mr * 1.8, 'rgba(120,230,255,.35)', 0.7);
        c.fillStyle = lin(c, my - mr, my + mr, [
          [0, '#ffe9ff'],
          [0.6, '#ff9ee0'],
          [1, '#c04bd8']
        ]);
        c.beginPath();
        c.arc(mx, my, mr, 0, TAU);
        c.fill();
        c.strokeStyle = 'rgba(255,230,255,.28)';
        c.lineWidth = 1;
        for (let i = 1; i < 4; i++) {
          c.beginPath();
          c.ellipse(mx, my, mr * (1.25 + i * 0.22), mr * (0.16 + i * 0.04), -0.15, 0, TAU);
          c.stroke();
        }
        c.globalCompositeOperation = 'lighter';
        c.lineWidth = 1.6;
        for (const r of s.R) {
          const y0 = h * r.y,
            amp = r.a * (1 + E.b * 1.5 + E.beat * 0.6);
          c.strokeStyle = `rgba(${r.c},.5)`;
          c.beginPath();
          const st = Math.max(10, w / 90);
          for (let x = 0; x <= w + st; x += st) {
            const u = x / w,
              y =
                y0 +
                Math.sin(u * TAU * r.f + t * r.s + r.p) * amp * Math.sin(u * Math.PI) +
                Math.sin(u * TAU * 3.3 - t * r.s * 1.7) * amp * 0.3;
            x ? c.lineTo(x, y) : c.moveTo(x, y);
          }
          c.stroke();
        }
        c.globalCompositeOperation = 'source-over';
        put(c, s.mt, -ox - px * w * 0.015, 0);
        put(c, s.m2, -ox - px * w * 0.028, 0);
        c.fillStyle = lin(c, hz, h, [
          [0, '#1a0436'],
          [0.4, '#0b0222'],
          [1, '#030010']
        ]);
        c.fillRect(0, hz, w, h - hz);
        c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 26; i++) {
          const f = i / 26,
            y = hz + (h - hz) * Math.pow(f, 1.6) + 2,
            ww = mr * (0.5 + f * 2.2) * (0.7 + 0.3 * Math.sin(t * 2.6 + i * 1.7));
          c.globalAlpha = (1 - f) * 0.5 * (0.6 + 0.4 * Math.sin(t * 3 + i));
          c.fillStyle = hlin(c, mx - ww, mx + ww, [
            [0, 'rgba(255,120,220,0)'],
            [0.5, 'rgba(255,200,240,.9)'],
            [1, 'rgba(120,220,255,0)']
          ]);
          c.fillRect(mx - ww, y, ww * 2, Math.max(1, (h - hz) * 0.006 * (1 + f * 3)));
        }
        c.globalAlpha = 1;
        const N = 16,
          mv = (t * 0.35) % 1,
          SX = Math.max(12, w / 80);
        for (let i = 0; i < N; i++) {
          const ff = Math.pow((i + mv) / N, 1.8),
            y0 = hz + (h - hz) * ff,
            amp = U * (0.3 + ff * 3) * (1 + E.b * 0.8),
            k = 0.004 / (0.2 + ff);
          c.strokeStyle = i % 2 ? `rgba(90,220,255,${0.12 + ff * 0.5})` : `rgba(255,90,210,${0.12 + ff * 0.5})`;
          c.lineWidth = 0.6 + ff * 2;
          c.beginPath();
          for (let x = 0; x <= w + SX; x += SX) {
            const y = y0 + Math.sin(x * k * 6 + t * 1.5 + i) * amp + Math.sin(x * k * 13 - t * 2.1) * amp * 0.4;
            x ? c.lineTo(x, y) : c.moveTo(x, y);
          }
          c.stroke();
        }
        c.globalCompositeOperation = 'source-over';
        glow(c, w / 2, hz, w * 0.5, 'rgba(255,80,180,.16)', 1);
      }
    },
    /* лавовая лампа: настоящая лампа на столе в тёмной комнате, капли сливаются и освещают стену */
    lava: {
      fx: { bloom: 0.7, vig: 0.7 },
      init(w, h, rnd) {
        const U = Math.min(w, h) / 100,
          cx = w * 0.5,
          base = h * 0.86,
          LH = Math.min(h * 0.62, w * 1.1),
          gw = LH * 0.2;
        const room = lay(w, h),
          q = room.getContext('2d');
        q.fillStyle = lin(q, 0, h, [
          [0, '#0d0420'],
          [0.7, '#1a0830'],
          [1, '#120522']
        ]);
        q.fillRect(0, 0, w, h);
        q.strokeStyle = 'rgba(255,255,255,.035)';
        q.lineWidth = 1;
        for (let x = 0; x < w; x += U * 9) {
          q.beginPath();
          q.moveTo(x, 0);
          q.lineTo(x, base);
          q.stroke();
        }
        const wx = w * 0.07,
          wy = h * 0.12,
          ww = Math.min(w * 0.22, h * 0.3),
          wh = ww * 1.25;
        q.fillStyle = lin(q, wy, wy + wh, [
          [0, '#140a3a'],
          [1, '#3a1060']
        ]);
        q.fillRect(wx, wy, ww, wh);
        for (let i = 0; i < 14; i++) {
          const sx = wx + rnd() * ww,
            sy = wy + rnd() * wh * 0.5;
          q.fillStyle = 'rgba(255,240,255,.8)';
          q.fillRect(sx, sy, 1.2, 1.2);
        }
        for (let i = 0; i < 30; i++) {
          const bx = wx + rnd() * ww,
            bh = wh * (0.15 + rnd() * 0.45),
            bw = ww * (0.05 + rnd() * 0.09);
          q.fillStyle = '#0a0318';
          q.fillRect(bx, wy + wh - bh, bw, bh);
          q.fillStyle = 'rgba(255,200,120,.65)';
          for (let k = 0; k < 6; k++) if (rnd() < 0.5) q.fillRect(bx + rnd() * bw, wy + wh - rnd() * bh, 1.5, 1.5);
        }
        q.strokeStyle = '#05010c';
        q.lineWidth = U * 1.2;
        q.strokeRect(wx, wy, ww, wh);
        q.beginPath();
        q.moveTo(wx + ww / 2, wy);
        q.lineTo(wx + ww / 2, wy + wh);
        q.moveTo(wx, wy + wh / 2);
        q.lineTo(wx + ww, wy + wh / 2);
        q.stroke();
        const sx = w * 0.72,
          sy = h * 0.36,
          sw = w * 0.24;
        q.fillStyle = '#07020f';
        q.fillRect(sx, sy, sw, U * 1.2);
        let bx = sx + U;
        while (bx < sx + sw * 0.66) {
          const bw = U * (1.2 + rnd() * 1.6),
            bh = U * (6 + rnd() * 5);
          q.fillStyle = ['#2a0c46', '#1c0836', '#3a0f50', '#140628'][Math.floor(rnd() * 4)];
          q.fillRect(bx, sy - bh, bw, bh);
          bx += bw + U * 0.25;
        }
        const pp = sx + sw * 0.84;
        q.fillStyle = '#0a0316';
        q.beginPath();
        q.moveTo(pp - U * 2.5, sy);
        q.lineTo(pp - U * 3, sy - U * 4);
        q.lineTo(pp + U * 3, sy - U * 4);
        q.lineTo(pp + U * 2.5, sy);
        q.fill();
        q.strokeStyle = '#0a0316';
        q.lineCap = 'round';
        q.lineWidth = U * 0.6;
        for (let k = 0; k < 7; k++) {
          const a = -Math.PI / 2 + (k - 3) * 0.38;
          q.beginPath();
          q.moveTo(pp, sy - U * 4);
          q.quadraticCurveTo(
            pp + Math.cos(a) * U * 5,
            sy - U * 4 + Math.sin(a) * U * 7,
            pp + Math.cos(a) * U * 9,
            sy - U * 1 + Math.sin(a) * U * 6
          );
          q.stroke();
        }
        q.fillStyle = lin(q, base, h, [
          [0, '#2a0f3e'],
          [0.15, '#150622'],
          [1, '#07020e']
        ]);
        q.fillRect(0, base, w, h - base);
        q.fillStyle = 'rgba(255,140,220,.14)';
        q.fillRect(0, base, w, 1.5);
        /* комната вокруг лампы: гирлянда, плакат, стол с монитором, колонка и наушники, пластинки, ковёр и спящий кот */
        {
          const D = '#0a0316',
            rim = (x1, y1, x2, y2) => {
              q.strokeStyle = 'rgba(255,120,200,.32)';
              q.lineWidth = Math.max(1, U * 0.25);
              q.beginPath();
              q.moveTo(x1, y1);
              q.lineTo(x2, y2);
              q.stroke();
            },
            wide = w > h * 1.05;
          /* гирлянда провисает под потолком */
          const lx0 = w * 0.3,
            lx1 = w * 0.97,
            ly = h * 0.05;
          q.strokeStyle = '#05010c';
          q.lineWidth = Math.max(1, U * 0.15);
          q.beginPath();
          for (let i = 0; i <= 40; i++) {
            const u = i / 40,
              x = lx0 + (lx1 - lx0) * u,
              y = ly + Math.sin(u * Math.PI * 3) ** 2 * h * 0.035;
            i ? q.lineTo(x, y) : q.moveTo(x, y);
          }
          q.stroke();
          for (let i = 0; i < 22; i++) {
            const u = (i + 0.5) / 22,
              x = lx0 + (lx1 - lx0) * u,
              y = ly + Math.sin(u * Math.PI * 3) ** 2 * h * 0.035 + U * 0.6,
              c = ['255,120,200', '120,220,255', '255,210,110', '190,130,255'][i % 4];
            q.fillStyle = rad(q, x, y, U * 2.2, [
              [0, `rgba(${c},.55)`],
              [1, `rgba(${c},0)`]
            ]);
            q.fillRect(x - U * 2.2, y - U * 2.2, U * 4.4, U * 4.4);
            q.fillStyle = `rgb(${c})`;
            q.beginPath();
            q.ellipse(x, y, U * 0.35, U * 0.5, 0, 0, TAU);
            q.fill();
          }
          /* плакат в стиле синтвейв */
          if (wide) {
            const px = w * 0.31,
              py = h * 0.16,
              pw = Math.min(w * 0.09, h * 0.17),
              ph = pw * 1.35;
            q.fillStyle = '#05010c';
            q.fillRect(px - U * 0.6, py - U * 0.6, pw + U * 1.2, ph + U * 1.2);
            q.fillStyle = lin(q, py, py + ph, [
              [0, '#1b0640'],
              [0.6, '#5a1470'],
              [1, '#12042a']
            ]);
            q.fillRect(px, py, pw, ph);
            q.save();
            q.beginPath();
            q.rect(px, py, pw, ph);
            q.clip();
            const scx = px + pw / 2,
              scy = py + ph * 0.55,
              sr = pw * 0.3;
            q.fillStyle = lin(q, scy - sr, scy + sr, [
              [0, '#ffd04a'],
              [1, '#ff3d8b']
            ]);
            q.beginPath();
            q.arc(scx, scy, sr, Math.PI, TAU);
            q.fill();
            q.fillStyle = '#3a0b5a';
            for (let k = 0; k < 4; k++) q.fillRect(scx - sr, scy - sr * (0.1 + k * 0.2), sr * 2, sr * 0.06 * (k + 1));
            q.strokeStyle = 'rgba(255,90,210,.7)';
            q.lineWidth = 1;
            for (let k = 0; k < 5; k++) {
              const y = scy + ph * 0.45 * (k / 5) ** 1.6;
              q.beginPath();
              q.moveTo(px, y);
              q.lineTo(px + pw, y);
              q.stroke();
            }
            for (let k = -4; k <= 4; k++) {
              q.beginPath();
              q.moveTo(scx + k * pw * 0.04, scy);
              q.lineTo(scx + k * pw * 0.3, py + ph);
              q.stroke();
            }
            q.restore();
          }
          /* ковёр */
          const ry = base + (h - base) * 0.5;
          q.fillStyle = 'rgba(70,20,90,.55)';
          q.beginPath();
          q.ellipse(cx, ry, w * 0.3, (h - base) * 0.32, 0, 0, TAU);
          q.fill();
          q.strokeStyle = 'rgba(255,120,200,.18)';
          q.lineWidth = Math.max(1, U * 0.3);
          for (const k of [0.8, 0.6]) {
            q.beginPath();
            q.ellipse(cx, ry, w * 0.3 * k, (h - base) * 0.32 * k, 0, 0, TAU);
            q.stroke();
          }
          /* стол справа: монитор, колонка и наушники */
          if (wide) {
            const dx0 = w * 0.68,
              dx1 = w * 0.97,
              dy = base - h * 0.16;
            q.fillStyle = D;
            q.fillRect(dx0, dy, dx1 - dx0, U * 1.4);
            q.fillRect(dx0 + U, dy, U * 1.2, base - dy);
            q.fillRect(dx1 - U * 2.2, dy, U * 1.2, base - dy);
            rim(dx0, dy, dx0, base);
            const mw = (dx1 - dx0) * 0.42,
              mh = mw * 0.58,
              mx = dx0 + (dx1 - dx0) * 0.32,
              my = dy - mh - U * 2.5;
            q.fillStyle = D;
            q.fillRect(mx - U * 0.8, my - U * 0.8, mw + U * 1.6, mh + U * 1.6);
            q.fillRect(mx + mw / 2 - U * 0.6, my + mh, U * 1.2, U * 2.5);
            q.fillRect(mx + mw / 2 - U * 3, dy - U * 0.6, U * 6, U * 0.6);
            q.fillStyle = lin(q, my, my + mh, [
              [0, '#140a3a'],
              [1, '#2a0c46']
            ]);
            q.fillRect(mx, my, mw, mh);
            for (let k = 0; k < 16; k++) {
              const bh = mh * (0.15 + 0.6 * Math.abs(Math.sin(k * 1.3 + 0.4))),
                bw = mw / 16;
              q.fillStyle = lin(q, my + mh, my + mh - bh, [
                [0, 'rgba(34,211,238,.8)'],
                [1, 'rgba(240,171,252,.8)']
              ]);
              q.fillRect(mx + k * bw + bw * 0.2, my + mh - bh - U * 0.4, bw * 0.6, bh);
            }
            q.fillStyle = 'rgba(120,200,255,.08)';
            q.beginPath();
            q.moveTo(mx, my + mh);
            q.lineTo(mx + mw, my + mh);
            q.lineTo(mx + mw * 1.2, dy);
            q.lineTo(mx - mw * 0.2, dy);
            q.fill();
            const spx = dx0 + U * 2,
              spw = U * 4,
              sph = U * 6.5;
            q.fillStyle = D;
            q.fillRect(spx, dy - sph, spw, sph);
            q.strokeStyle = 'rgba(255,120,200,.35)';
            q.lineWidth = Math.max(1, U * 0.25);
            q.beginPath();
            q.arc(spx + spw / 2, dy - sph * 0.32, spw * 0.32, 0, TAU);
            q.stroke();
            q.beginPath();
            q.arc(spx + spw / 2, dy - sph * 0.75, spw * 0.16, 0, TAU);
            q.stroke();
            rim(spx, dy - sph, spx, dy);
            const hx = dx1 - U * 7,
              hy = dy - U * 6;
            q.strokeStyle = D;
            q.lineWidth = U * 0.7;
            q.beginPath();
            q.arc(hx, hy, U * 2.6, Math.PI * 1.05, Math.PI * 1.95);
            q.stroke();
            q.fillStyle = D;
            q.beginPath();
            q.ellipse(hx - U * 2.5, hy + U * 0.4, U * 0.9, U * 1.3, 0, 0, TAU);
            q.fill();
            q.beginPath();
            q.ellipse(hx + U * 2.5, hy + U * 0.4, U * 0.9, U * 1.3, 0, 0, TAU);
            q.fill();
            q.fillRect(hx - U * 0.3, hy - U * 2.6, U * 0.6, dy - hy + U * 2.6);
            q.fillRect(hx - U * 1.8, dy - U * 0.5, U * 3.6, U * 0.5);
            /* пластинки у ножки стола */
            for (let k = 0; k < 3; k++) {
              const rx = dx0 - U * (3.5 + k * 1.6),
                rr = U * 4.2;
              q.fillStyle = k % 2 ? '#120524' : D;
              q.beginPath();
              q.ellipse(rx, base - rr, rr * 0.38, rr, -0.12, 0, TAU);
              q.fill();
              q.strokeStyle = 'rgba(255,120,200,.22)';
              q.lineWidth = 1;
              q.beginPath();
              q.ellipse(rx, base - rr, rr * 0.38, rr, -0.12, -1.2, 0.3);
              q.stroke();
            }
          }
          /* кот спит на подушке слева от лампы */
          {
            const kx = wide ? w * 0.24 : w * 0.2,
              ky = base + (h - base) * 0.28,
              k = U * (wide ? 3.2 : 2.6);
            q.fillStyle = '#2a0c46';
            q.beginPath();
            q.ellipse(kx, ky + k * 0.6, k * 3.1, k * 0.9, 0, 0, TAU);
            q.fill();
            q.fillStyle = D;
            q.beginPath();
            q.ellipse(kx, ky, k * 2.2, k * 1.15, 0, 0, TAU);
            q.fill();
            q.beginPath();
            q.arc(kx + k * 1.75, ky - k * 0.15, k * 0.85, 0, TAU);
            q.fill();
            q.beginPath();
            q.moveTo(kx + k * 1.2, ky - k * 0.75);
            q.lineTo(kx + k * 1.35, ky - k * 1.55);
            q.lineTo(kx + k * 1.75, ky - k * 0.95);
            q.fill();
            q.beginPath();
            q.moveTo(kx + k * 1.9, ky - k * 0.95);
            q.lineTo(kx + k * 2.35, ky - k * 1.5);
            q.lineTo(kx + k * 2.45, ky - k * 0.7);
            q.fill();
            q.strokeStyle = D;
            q.lineWidth = k * 0.45;
            q.lineCap = 'round';
            q.beginPath();
            q.moveTo(kx - k * 2, ky + k * 0.2);
            q.quadraticCurveTo(kx - k * 2.6, ky + k * 1.2, kx - k * 0.6, ky + k * 1);
            q.stroke();
            q.strokeStyle = 'rgba(255,120,200,.35)';
            q.lineWidth = Math.max(1, U * 0.25);
            q.beginPath();
            q.arc(kx, ky, k * 2.2, -1.1, 0.2);
            q.stroke();
            q.strokeStyle = 'rgba(255,200,240,.6)';
            q.lineWidth = Math.max(1, U * 0.18);
            q.beginPath();
            q.arc(kx + k * 1.95, ky - k * 0.2, k * 0.22, 0.2, Math.PI - 0.2);
            q.stroke();
          }
        }
        const G = [];
        for (let i = 0; i <= 40; i++) G.push(gw * (0.42 + 0.58 * Math.sin(Math.PI * (0.12 + (i / 40) * 0.76))));
        const bw2 = Math.max(8, Math.ceil((gw * 2.4) / 3)),
          bh2 = Math.max(8, Math.ceil((LH * 0.74) / 3));
        return {
          U,
          cx,
          base,
          LH,
          gw,
          G,
          room,
          B: [...Array(9)].map(() => ({ x: (rnd() - 0.5) * 0.6, r: 0.18 + rnd() * 0.3, v: 0.05 + rnd() * 0.07, p: rnd() * TAU })),
          L1: off(bw2, bh2),
          L2: off(bw2, bh2),
          bw2,
          bh2
        };
      },
      scDraw(c, w, h, t, s, E) {
        const { U, base, LH, gw, G } = s,
          x0 = s.cx - E.px * w * 0.01,
          gy0 = base - LH * 0.86,
          gy1 = base - LH * 0.12,
          gh = gy1 - gy0,
          pul = 1 + E.b * 0.25 + E.beat * 0.15;
        put(c, s.room, 0, 0);
        glow(c, x0, gy0 + gh * 0.5, LH * 1.1, 'rgba(255,60,170,.35)', 0.9 * pul);
        glow(c, x0, base, LH * 0.6, 'rgba(255,120,60,.3)', 0.8 * pul);
        const q1 = s.L1.getContext('2d'),
          q2 = s.L2.getContext('2d'),
          bw = s.bw2,
          bh = s.bh2;
        q1.filter = 'none';
        q1.globalCompositeOperation = 'source-over';
        q1.fillStyle = '#000';
        q1.fillRect(0, 0, bw, bh);
        q1.filter = `blur(${Math.max(2, bw * 0.07)}px)`;
        q1.fillStyle = '#fff';
        for (const b of s.B) {
          const yy = (0.5 + 0.46 * Math.sin(t * b.v * 2 + b.p)) * bh,
            xx = (0.5 + b.x * 0.45 + 0.06 * Math.sin(t * 0.6 + b.p * 2)) * bw,
            r = b.r * bw * 0.45 * (1 + E.b * 0.15);
          q1.beginPath();
          q1.arc(xx, yy, r, 0, TAU);
          q1.fill();
        }
        q1.beginPath();
        q1.ellipse(bw / 2, bh * 1.02, bw * 0.5, bh * 0.09, 0, 0, TAU);
        q1.fill();
        q1.filter = 'none';
        q2.globalCompositeOperation = 'copy';
        q2.filter = 'contrast(30)';
        q2.drawImage(s.L1, 0, 0);
        q2.filter = 'none';
        q2.globalCompositeOperation = 'multiply';
        q2.fillStyle = lin(q2, 0, bh, [
          [0, '#ffd04a'],
          [0.45, '#ff4f9a'],
          [1, '#ff2d55']
        ]);
        q2.fillRect(0, 0, bw, bh);
        c.save();
        c.beginPath();
        for (let i = 0; i <= 40; i++) c.lineTo(x0 + G[i], gy0 + (gh * i) / 40);
        for (let i = 40; i >= 0; i--) c.lineTo(x0 - G[i], gy0 + (gh * i) / 40);
        c.closePath();
        c.clip();
        c.fillStyle = lin(c, gy0, gy1, [
          [0, '#3a0b5a'],
          [1, '#7a1662']
        ]);
        c.fillRect(x0 - gw * 1.2, gy0, gw * 2.4, gh);
        c.globalCompositeOperation = 'lighter';
        c.drawImage(s.L2, x0 - gw * 1.2, gy0, gw * 2.4, gh);
        c.globalCompositeOperation = 'source-over';
        c.fillStyle = hlin(c, x0 - gw, x0 + gw, [
          [0, 'rgba(255,255,255,0)'],
          [0.22, 'rgba(255,255,255,.22)'],
          [0.3, 'rgba(255,255,255,0)'],
          [0.8, 'rgba(255,255,255,.06)'],
          [1, 'rgba(255,255,255,0)']
        ]);
        c.fillRect(x0 - gw, gy0, gw * 2, gh);
        c.restore();
        const cw = G[0],
          bw0 = G[40];
        c.fillStyle = hlin(c, x0 - cw, x0 + cw, [
          [0, '#2b2140'],
          [0.35, '#d9c8ff'],
          [0.55, '#6b5a90'],
          [1, '#1a1228']
        ]);
        c.beginPath();
        c.moveTo(x0 - cw, gy0 + 1);
        c.lineTo(x0 - cw * 0.55, gy0 - LH * 0.08);
        c.lineTo(x0 + cw * 0.55, gy0 - LH * 0.08);
        c.lineTo(x0 + cw, gy0 + 1);
        c.fill();
        c.fillStyle = hlin(c, x0 - bw0 * 1.35, x0 + bw0 * 1.35, [
          [0, '#1a1228'],
          [0.35, '#cdb8ff'],
          [0.55, '#5d4c84'],
          [1, '#120c1e']
        ]);
        c.beginPath();
        c.moveTo(x0 - bw0, gy1 - 1);
        c.lineTo(x0 + bw0, gy1 - 1);
        c.lineTo(x0 + bw0 * 1.35, base);
        c.lineTo(x0 - bw0 * 1.35, base);
        c.fill();
        c.globalCompositeOperation = 'lighter';
        blob(c, x0, base + U * 3, bw0 * 3, U * 3, 'rgba(255,90,170,.5)', 0.6 * pul);
        c.globalCompositeOperation = 'source-over';
      }
    },
    /* матрица: три глубины падающих знаков. Сначала рисуются все следы, потом все головы: видеокарте не нужно переключаться между картинками */
    matrix: {
      fx: { bloom: 0.5, vig: 0.6 },
      init(w, h, rnd) {
        const n = MXCH.length,
          K = Math.max(1, LD),
          atlas = (sz, col) => {
            const z = Math.ceil(sz * K),
              o = off(z * n, Math.ceil(z * 1.25)),
              q = o.getContext('2d');
            q.font = `600 ${z}px monospace`;
            q.textBaseline = 'top';
            q.fillStyle = col;
            for (let i = 0; i < n; i++) q.fillText(MXCH[i], i * z, 0);
            o.z = z;
            return o;
          };
        const L = [
          [12, 0.5, 0.45, 1.75, '#7c4bd8'],
          [17, 0.85, 0.75, 1.6, '#b06cff'],
          [26, 1, 1.15, 1.7, '#d79bff']
        ].map(([sz, al, sp, gap, col]) => {
          const cols = Math.ceil(w / (sz * gap));
          return {
            sz,
            al,
            A: atlas(sz, col),
            H: atlas(sz, '#f7ecff'),
            C: [...Array(cols)].map((_, i) => ({
              x: ((i + rnd() * 0.3) * w) / cols,
              y: rnd() * h * 1.5 - h * 0.3,
              v: (45 + rnd() * 90) * sp,
              len: 8 + Math.floor(rnd() * 14),
              g: [...Array(40)].map(() => Math.floor(rnd() * n))
            }))
          };
        });
        return { L, n };
      },
      scDraw(c, w, h, t, s, E) {
        c.fillStyle = lin(c, 0, h, [
          [0, '#04010c'],
          [0.6, '#0e0426'],
          [1, '#22083f']
        ]);
        c.fillRect(0, 0, w, h);
        glow(c, w / 2 - E.px * w * 0.02, h * 0.75, Math.max(w, h) * 0.6, 'rgba(140,60,255,.26)', 1 + E.b * 0.3);
        s.L.forEach((Ly, li) => {
          const sz = Ly.sz,
            z = Ly.A.z,
            zh = Ly.A.height,
            dh = sz * 1.25,
            dt = E.dt * (1 + E.b * 0.6),
            hd = [];
          c.save();
          c.translate(-E.px * w * 0.008 * (li + 1), 0);
          for (const col of Ly.C) {
            col.y += col.v * dt;
            if (col.y - col.len * sz > h) {
              col.y = -Math.random() * h * 0.3;
              col.len = 8 + Math.floor(Math.random() * 14);
            }
            if (Math.random() < 0.05) col.g[Math.floor(Math.random() * 40)] = Math.floor(Math.random() * s.n);
            const b0 = Math.floor(col.y / sz);
            if (col.y > -sz && col.y < h) hd.push(col.x, col.y, col.g[((b0 % 40) + 40) % 40]);
            for (let k = 1; k < col.len; k++) {
              const y = col.y - k * sz;
              if (y < -sz) break;
              if (y > h) continue;
              c.globalAlpha = Ly.al * (1 - k / col.len);
              c.drawImage(Ly.A, col.g[(((b0 - k) % 40) + 40) % 40] * z, 0, z, zh, col.x, y, sz, dh);
            }
          }
          if (li)
            for (let i = 0; i < hd.length; i += 3)
              glow(c, hd[i] + sz * 0.4, hd[i + 1] + sz * 0.55, sz * 1.5, 'rgba(190,120,255,.55)', Ly.al * (0.6 + E.beat * 0.4));
          c.globalAlpha = Ly.al;
          for (let i = 0; i < hd.length; i += 3) c.drawImage(Ly.H, hd[i + 2] * z, 0, z, zh, hd[i], hd[i + 1], sz, dh);
          c.restore();
        });
        c.globalAlpha = 1;
      }
    },
    /* неоновый тоннель: труба из панелей плавно изгибается впереди, кольца света бегут навстречу и вспыхивают в такт, на стенах горят окна, вдали туман */
    tunnel: {
      fx: { bloom: 0.6, vig: 0.6 },
      init(w, h, rnd) {
        return {
          n: 16,
          N: 30,
          run: 0,
          V: [...Array(512)].map(() => rnd()),
          S: [...Array(90)].map(() => ({
            a: rnd() * TAU,
            z: rnd(),
            v: 0.18 + rnd() * 0.4,
            c: rnd() < 0.5 ? '255,120,225' : '120,225,255'
          }))
        };
      },
      scDraw(c, w, h, t, s, E) {
        const { n, N } = s,
          M = Math.hypot(w, h) * 0.62;
        s.run += E.dt * (3.4 + E.b * 5);
        const base = Math.floor(s.run),
          fr = s.run - base,
          rot = Math.sin(t * 0.13) * 0.5,
          /* центр трубы на расстоянии z: изгиб растёт вдаль */
          bend = z => {
            const f = z * z * 2.2;
            return [
              w / 2 + E.px * w * 0.04 * (1 - z) + Math.sin(t * 0.21) * w * 0.13 * f,
              h / 2 + E.py * h * 0.04 * (1 - z) + Math.cos(t * 0.17) * h * 0.12 * f
            ];
          },
          ring = z => {
            const r = M / (z * 11 + 0.42),
              [x, y] = bend(z);
            return [...Array(n)].map((_, i) => {
              const a = rot + ((i + 0.5) / n) * TAU;
              return [x + Math.cos(a) * r, y + Math.sin(a) * r];
            });
          },
          RG = [...Array(N)].map((_, i) => ({ id: base + i, z: Math.max(0, (i - fr) / N), P: null }));
        RG.forEach(r => (r.P = ring(r.z)));
        const [ex, ey] = bend(1);
        c.fillStyle = '#05010f';
        c.fillRect(0, 0, w, h);
        glow(c, ex, ey, M * 0.42, 'rgba(150,70,255,.6)', 0.9);
        glow(c, ex, ey, M * 0.13, 'rgba(255,225,255,.95)', 0.85 + E.beat * 0.15);
        for (let k = N - 2; k >= 0; k--) {
          const A = RG[k],
            B = RG[k + 1],
            fog = Math.pow(A.z, 0.8),
            sec = (A.id >> 2) % 3;
          for (let i = 0; i < n; i++) {
            const j = (i + 1) % n,
              v = s.V[(A.id * 17 + i * 31) & 511],
              /* сверху темнее, снизу блестящий пол */
              up = 0.5 + 0.5 * Math.sin(rot + ((i + 1) / n) * TAU),
              l = 9 + v * 7 + up * 7 + fog * 24 + E.b * 5;
            c.fillStyle = `hsl(${268 + sec * 14 - up * 12},${62 - fog * 8}%,${l}%)`;
            c.beginPath();
            c.moveTo(A.P[i][0], A.P[i][1]);
            c.lineTo(A.P[j][0], A.P[j][1]);
            c.lineTo(B.P[j][0], B.P[j][1]);
            c.lineTo(B.P[i][0], B.P[i][1]);
            c.closePath();
            c.fill();
            /* окно на панели */
            if (v > 0.8) {
              const q = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u],
                a0 = q(A.P[i], B.P[i], 0.3),
                a1 = q(A.P[j], B.P[j], 0.3),
                b0 = q(A.P[i], B.P[i], 0.7),
                b1 = q(A.P[j], B.P[j], 0.7);
              c.fillStyle = v > 0.9 ? `rgba(110,225,255,${0.75 - fog * 0.4})` : `rgba(255,110,215,${0.75 - fog * 0.4})`;
              poly(c, [q(a0, a1, 0.2), q(a0, a1, 0.8), q(b0, b1, 0.8), q(b0, b1, 0.2)]);
              c.fill();
            }
          }
          /* шов между секциями */
          c.strokeStyle = `rgba(4,0,14,${0.55 * (1 - fog)})`;
          c.lineWidth = 0.6 + (1 - fog) * 2;
          poly(c, A.P);
          c.closePath();
          c.stroke();
          if (A.id % 4 === 0) {
            const col = (A.id >> 2) % 2 ? '110,225,255' : '255,95,210',
              a = (1 - fog * 0.55) * (0.75 + E.beat * 0.25);
            c.globalCompositeOperation = 'lighter';
            poly(c, A.P);
            c.closePath();
            for (const [lw, al] of [
              [16, 0.1],
              [8, 0.2],
              [2.6, 1]
            ]) {
              c.lineWidth = lw * (0.12 + Math.pow(1 - A.z, 2) * 1.5);
              c.strokeStyle = `rgba(${col},${a * al})`;
              c.stroke();
            }
            c.globalCompositeOperation = 'source-over';
          }
        }
        c.globalCompositeOperation = 'lighter';
        /* четыре световые линии вдоль трубы */
        for (let e = 0; e < 4; e++) {
          const i = (e * n) / 4;
          for (let k = 0; k < N - 1; k++) {
            const A = RG[k],
              B = RG[k + 1];
            c.strokeStyle = `rgba(${e % 2 ? '110,225,255' : '255,95,210'},${0.55 * (1 - A.z * 0.6)})`;
            c.lineWidth = 0.5 + Math.pow(1 - A.z, 2) * 3.4;
            c.beginPath();
            c.moveTo(...A.P[i]);
            c.lineTo(...B.P[i]);
            c.stroke();
          }
        }
        for (const p of s.S) {
          p.z -= E.dt * p.v * (1 + E.b * 2);
          if (p.z < 0.01) {
            p.z = 1;
            p.a = Math.random() * TAU;
          }
          const at = z => {
            const r = (M / (z * 11 + 0.42)) * 0.8,
              [x, y] = bend(z);
            return [x + Math.cos(p.a + rot) * r, y + Math.sin(p.a + rot) * r];
          };
          c.strokeStyle = `rgba(${p.c},${(1 - p.z) * 0.75})`;
          c.lineWidth = 0.8 + (1 - p.z) * 1.6;
          c.beginPath();
          c.moveTo(...at(p.z));
          c.lineTo(...at(p.z + 0.03));
          c.stroke();
        }
        c.globalCompositeOperation = 'source-over';
        glow(c, ex, ey, M * 0.2, 'rgba(210,150,255,.5)', 0.5 + E.beat * 0.3);
      }
    },

    /* дождь на окне: размытый ночной город за стеклом, капли оставляют следы, изредка молния */
    rain: {
      fx: { bloom: 0.6, vig: 0.6 },
      init(w, h, rnd) {
        const U = Math.min(w, h) / 100,
          bg = off(w, h),
          q = bg.getContext('2d');
        q.fillStyle = lin(q, 0, h, [
          [0, '#0a0420'],
          [0.55, '#2a0c48'],
          [0.75, '#4a1560'],
          [1, '#12051f']
        ]);
        q.fillRect(0, 0, w, h);
        q.filter = `blur(${Math.max(4, U * 1.4)}px)`;
        let x = -U * 4;
        while (x < w) {
          const bw = U * (4 + rnd() * 9),
            bh = h * (0.2 + rnd() * 0.45),
            y = h * 0.78 - bh;
          q.fillStyle = '#12062a';
          q.fillRect(x, y, bw, bh + h * 0.3);
          for (let i = 0; i < (bw * bh) / (U * U * 6); i++)
            if (rnd() < 0.6) {
              q.fillStyle = rnd() < 0.7 ? 'rgba(255,190,110,.8)' : 'rgba(140,200,255,.8)';
              q.fillRect(x + rnd() * bw, y + rnd() * bh, U * 0.6, U * 0.8);
            }
          x += bw + U * rnd() * 2;
        }
        q.filter = `blur(${Math.max(6, U * 2.5)}px)`;
        for (let i = 0; i < 70; i++) {
          q.fillStyle = `rgba(${['255,80,180', '255,180,90', '90,200,255', '180,120,255'][Math.floor(rnd() * 4)]},${(0.25 + rnd() * 0.4).toFixed(2)})`;
          q.beginPath();
          q.arc(rnd() * w, h * (0.55 + rnd() * 0.4), U * (1.5 + rnd() * 4), 0, TAU);
          q.fill();
        }
        q.filter = 'none';
        const dr = lay(w, h),
          r = dr.getContext('2d');
        for (let i = 0; i < (w * h) / 900; i++) {
          const x2 = rnd() * w,
            y = rnd() * h,
            z = U * (0.15 + Math.pow(rnd(), 3) * 1.2);
          r.fillStyle = 'rgba(10,0,25,.35)';
          r.beginPath();
          r.ellipse(x2, y + z * 0.15, z, z * 1.1, 0, 0, TAU);
          r.fill();
          r.fillStyle = 'rgba(255,220,255,.35)';
          r.beginPath();
          r.arc(x2 - z * 0.3, y - z * 0.35, z * 0.35, 0, TAU);
          r.fill();
          r.fillStyle = 'rgba(255,170,230,.16)';
          r.beginPath();
          r.arc(x2 + z * 0.2, y + z * 0.4, z * 0.5, 0, TAU);
          r.fill();
        }
        const fr = lay(w, h),
          f = fr.getContext('2d'),
          fw = U * 3;
        f.fillStyle = '#07020f';
        f.fillRect(0, 0, w, fw);
        f.fillRect(0, h - fw * 1.6, w, fw * 1.6);
        f.fillRect(0, 0, fw, h);
        f.fillRect(w - fw, 0, fw, h);
        f.fillRect(w * 0.5 - fw * 0.4, 0, fw * 0.8, h);
        f.fillRect(0, h * 0.42 - fw * 0.4, w, fw * 0.8);
        return {
          U,
          bg,
          dr,
          fr: rim(fr, 'rgba(255,120,220,.35)', 1, 1),
          R: [...Array(Math.round(w / 14))].map(() => ({
            x: rnd() * w,
            y: rnd() * h,
            v: U * (8 + rnd() * 25),
            z: U * (0.3 + rnd() * 0.5),
            tr: []
          })),
          fl: 0,
          nf: 8 + rnd() * 10
        };
      },
      scDraw(c, w, h, t, s, E) {
        const U = s.U,
          dt = E.dt;
        c.drawImage(s.bg, -E.px * w * 0.01, -E.py * h * 0.006, w * 1.02, h * 1.02);
        if (t > s.nf) {
          s.nf = t + 14 + Math.random() * 20;
          s.fl = 1;
        }
        if (s.fl > 0) {
          c.globalCompositeOperation = 'lighter';
          c.fillStyle = `rgba(200,170,255,${(s.fl * 0.3).toFixed(3)})`;
          c.fillRect(0, 0, w, h);
          c.globalCompositeOperation = 'source-over';
          s.fl -= dt * 2.5;
        }
        c.strokeStyle = 'rgba(220,200,255,.16)';
        c.lineWidth = 1;
        c.beginPath();
        for (let i = 0; i < 120; i++) {
          const x = (i * 97.3 + t * 40) % w,
            y = (i * 53.1 + t * (600 + (i % 5) * 80)) % h;
          c.moveTo(x, y);
          c.lineTo(x - 2, y + U * 2.5);
        }
        c.stroke();
        put(c, s.dr, 0, 0);
        c.lineCap = 'round';
        for (const d of s.R) {
          d.y += d.v * (0.4 + 0.6 * Math.abs(Math.sin(t * 0.7 + d.x))) * dt * (1 + E.b * 0.5);
          d.x += Math.sin(t * 2 + d.y * 0.05) * 0.15;
          d.tr.push([d.x, d.y]);
          if (d.tr.length > 26) d.tr.shift();
          if (d.y > h + U * 4) {
            d.y = -U * 3;
            d.x = Math.random() * w;
            d.tr = [];
          }
          if (d.tr.length > 1) {
            c.strokeStyle = 'rgba(255,210,250,.14)';
            c.lineWidth = d.z * 0.9;
            poly(c, d.tr);
            c.stroke();
          }
          c.fillStyle = 'rgba(15,0,30,.45)';
          c.beginPath();
          c.ellipse(d.x, d.y, d.z, d.z * 1.25, 0, 0, TAU);
          c.fill();
          c.fillStyle = 'rgba(255,230,255,.55)';
          c.beginPath();
          c.arc(d.x - d.z * 0.3, d.y - d.z * 0.4, d.z * 0.35, 0, TAU);
          c.fill();
        }
        c.fillStyle = lin(c, h * 0.7, h, [
          [0, 'rgba(200,170,255,0)'],
          [1, 'rgba(200,170,255,.12)']
        ]);
        c.fillRect(0, h * 0.7, w, h * 0.3);
        put(c, s.fr, 0, 0);
      }
    },
    /* салют: город у реки, мост с огнями, вспышки освещают небо и блестят в воде */
    fireworks: {
      fx: { bloom: 0.75, vig: 0.55 },
      init(w, h, rnd) {
        const U = Math.min(w, h) / 100,
          wl = h * 0.74,
          X = w * 1.06,
          city = lay(X, h),
          q = city.getContext('2d');
        let x = 0;
        while (x < X) {
          const bw = U * (2 + rnd() * 6),
            bh = h * (0.06 + Math.pow(rnd(), 2) * 0.3);
          q.fillStyle = rnd() < 0.5 ? '#0c0320' : '#120530';
          q.fillRect(x, wl - bh, bw, bh);
          if (rnd() < 0.15) q.fillRect(x + bw * 0.45, wl - bh - U * 4, bw * 0.1, U * 4);
          /* окна ровными рядами, у каждого дома свой свет */
          const wc = ['255,205,140', '190,215,255', '255,170,215'][Math.floor(rnd() * 3)],
            ws = U * (0.62 + rnd() * 0.3);
          for (let yy = wl - bh + U * 0.6; yy < wl - U * 0.5; yy += ws * 1.25)
            for (let xx = x + U * 0.45; xx < x + bw - U * 0.5; xx += ws)
              if (rnd() < 0.42) {
                q.fillStyle = `rgba(${wc},${(0.25 + rnd() * 0.65).toFixed(2)})`;
                q.fillRect(xx, yy, ws * 0.48, ws * 0.6);
              }
          x += bw + rnd() * U * 0.4;
        }
        const by = wl - h * 0.045;
        q.strokeStyle = '#05010d';
        q.lineWidth = U * 0.8;
        q.beginPath();
        q.moveTo(0, by);
        q.lineTo(X, by);
        q.stroke();
        q.lineWidth = Math.max(1, U * 0.25);
        for (let k = 0; k < 3; k++) {
          const a = X * (0.08 + k * 0.33),
            b = a + X * 0.26;
          q.beginPath();
          q.moveTo(a, by);
          q.quadraticCurveTo((a + b) / 2, by - h * 0.16, b, by);
          q.stroke();
          for (let i = 1; i < 12; i++) {
            const u = i / 12,
              xx = a + (b - a) * u,
              yy = by - (1 - Math.pow(2 * u - 1, 2)) * h * 0.08;
            q.beginPath();
            q.moveTo(xx, yy);
            q.lineTo(xx, by);
            q.stroke();
          }
        }
        q.fillStyle = 'rgba(255,120,220,.9)';
        for (let i = 0; i < 48; i++) q.fillRect((i / 48) * X, by - 1.5, 2, 2);
        const s = { U, wl, X, city, st: mkStars((w * h) / 4000, w, h, 0.6, rnd), P: [], K: [], nx: 0, fl: null };
        for (let i = 0; i < 3; i++) {
          fwBurst(s, w * (0.2 + rnd() * 0.6), h * (0.15 + rnd() * 0.3), rnd);
          fwStep(s, 0.05);
        }
        for (let i = 0; i < 14; i++) fwStep(s, 0.05);
        return s;
      },
      scDraw(c, w, h, t, s, E) {
        const dt = E.dt,
          wl = s.wl,
          ox = (s.X - w) / 2;
        c.fillStyle = lin(c, 0, wl, [
          [0, '#030112'],
          [0.55, '#1a0a52'],
          [1, '#7a2a86']
        ]);
        c.fillRect(0, 0, w, wl);
        drawStars(c, s.st, t, E.hi);
        if (s.fl && s.fl.k > 0) {
          glow(c, s.fl.x, s.fl.y, Math.max(w, h) * 0.5, `rgba(${s.fl.c},.25)`, s.fl.k);
          s.fl.k -= dt * 1.5;
        }
        if (t > s.nx || (E.beat > 0.6 && s.K.length < 3 && t > s.nx - 1)) {
          s.nx = t + 0.45 + Math.random() * 1.1;
          s.K.push({
            x: w * (0.1 + Math.random() * 0.8),
            y: wl,
            vy: -h * (0.6 + Math.random() * 0.3),
            ty: h * (0.12 + Math.random() * 0.33),
            tr: []
          });
        }
        c.globalCompositeOperation = 'lighter';
        for (const k of s.K) {
          k.y += k.vy * dt;
          k.vy *= 1 - dt * 0.4;
          k.tr.push([k.x + Math.sin(k.y * 0.05), k.y]);
          if (k.tr.length > 10) k.tr.shift();
          c.strokeStyle = 'rgba(255,220,180,.6)';
          c.lineWidth = 1.5;
          poly(c, k.tr);
          c.stroke();
          if (k.y <= k.ty) {
            fwBurst(s, k.x, k.y, Math.random);
            k.d = 1;
          }
        }
        s.K = s.K.filter(k => !k.d);
        fwStep(s, dt);
        /* хвост: сначала тусклая длинная часть, потом яркая короткая, на конце искра */
        for (const p of s.P) {
          const a = Math.min(1, p.l * 1.5),
            m = p.tr.length,
            hf = (m >> 2) * 2;
          for (const [i0, al, lw] of [
            [0, 0.28, 1.3],
            [hf, 0.85, 1.9]
          ]) {
            c.strokeStyle = `rgba(${p.c},${(a * al).toFixed(3)})`;
            c.lineWidth = lw;
            c.beginPath();
            for (let i = i0; i < m; i += 2) i > i0 ? c.lineTo(p.tr[i], p.tr[i + 1]) : c.moveTo(p.tr[i], p.tr[i + 1]);
            c.stroke();
          }
          const r = s.U * (0.55 + (Math.random() < 0.25 ? 0.5 : 0));
          c.globalAlpha = a;
          c.drawImage(sprite(`rgba(${p.c},.9)`), p.x - r, p.y - r, r * 2, r * 2);
          c.fillStyle = '#fff';
          c.fillRect(p.x - 0.8, p.y - 0.8, 1.6, 1.6);
          c.globalAlpha = 1;
        }
        c.globalCompositeOperation = 'source-over';
        c.fillStyle = lin(c, wl - h * 0.3, wl, [
          [0, 'rgba(120,60,160,0)'],
          [1, 'rgba(120,60,160,.2)']
        ]);
        c.fillRect(0, wl - h * 0.3, w, h * 0.3);
        put(c, s.city, -ox - E.px * w * 0.012, 0);
        c.fillStyle = '#05010d';
        c.fillRect(0, wl, w, h - wl);
        reflect(c, w, h, wl, 0.5, t, s.U * 0.25);
        c.fillStyle = lin(c, wl, h, [
          [0, 'rgba(5,1,13,0)'],
          [1, 'rgba(5,1,13,.7)']
        ]);
        c.fillRect(0, wl, w, h - wl);
      }
    },
    /* созвездия: звёздные фигуры над тёмными горами и соснами, Млечный Путь, падающие звёзды; точки по-прежнему собираются к мыши */
    plexus: {
      fx: { bloom: 0.6, vig: 0.6 },
      init(w, h, rnd) {
        const U = Math.min(w, h) / 100,
          X = w * 1.1,
          mw = lay(w, h),
          q = mw.getContext('2d');
        /* Млечный Путь: газ с тёмными прожилками и звёздная пыль вдоль него */
        q.imageSmoothingQuality = 'high';
        q.globalAlpha = 0.85;
        q.drawImage(nebula(w, h, rnd, -0.62, 16, 1.5), 0, 0, w, h);
        q.globalAlpha = 1;
        q.save();
        q.translate(w * 0.5, h * 0.5);
        q.rotate(-0.62);
        for (let i = 0; i < 6000; i++) {
          const b = rnd();
          q.fillStyle = `rgba(${b < 0.2 ? '255,205,235' : b < 0.45 ? '190,210,255' : '255,250,255'},${(0.12 + rnd() * rnd() * 0.85).toFixed(2)})`;
          const z = rnd() < 0.05 ? 1.9 : rnd() < 0.3 ? 1.2 : 0.8;
          q.fillRect((rnd() - 0.5) * Math.hypot(w, h) * 1.1, (rnd() + rnd() + rnd() - 1.5) * h * 0.2, z, z);
        }
        q.restore();
        const M = [
          [0.72, 0.2, '#3a2a78', '#7a4a9c', 0.012],
          [0.765, 0.13, '#1a1248', '#3a1f66', 0.024],
          [0.985, 0.075, '#07030f', '#030008', 0.05]
        ].map(([b, a, c1, c2, par], i) => {
          const o = lay(X, h),
            r = o.getContext('2d'),
            P = ridge(X, h * b, h * a, rnd, null, 1.4 + i * 0.3);
          fillRidge(r, P, i < 2 ? h * 0.78 : h + 2);
          r.fillStyle = lin(r, h * (b - a), i < 2 ? h * 0.78 : h, [
            [0, c1],
            [1, c2]
          ]);
          r.fill();
          if (i < 2) {
            r.strokeStyle = i ? 'rgba(150,120,255,.35)' : 'rgba(255,140,220,.45)';
            r.lineWidth = 1.2;
            poly(r, P);
            r.stroke();
          }
          if (i === 2)
            for (let k = 0; k < 46; k++) {
              const u = rnd(),
                e = Math.abs(u - 0.5) * 2;
              pine(r, u * X, h * 1.0, h * (0.07 + e * e * (0.12 + rnd() * 0.22)), '#040110');
            }
          return [o, par];
        });
        const nC = Math.round(cl(w / 260, 3, 7)),
          C = [...Array(nC)].map((_, i) => {
            const n = 4 + Math.floor(rnd() * 4),
              P = [];
            let x = w * (0.1 + (0.8 * (i + 0.5)) / nC) + (rnd() - 0.5) * w * 0.06,
              y = h * (0.1 + rnd() * 0.32);
            for (let k = 0; k < n; k++) {
              P.push({ x, y, s: 1.2 + rnd() * 1.6, p: rnd() * TAU });
              const a2 = rnd() * TAU,
                d = U * (4 + rnd() * 7);
              x += Math.cos(a2) * d;
              y += Math.sin(a2) * d * 0.7;
            }
            return { P, ph: rnd() * TAU };
          });
        return {
          U,
          X,
          mw,
          M,
          C,
          st: mkStars((w * h) / 2600, w, h, 0.8, rnd),
          D: [...Array(Math.round(cl((w * h) / 18000, 25, 80)))].map(() => ({
            x: rnd() * w,
            y: rnd() * h * 0.6,
            vx: (rnd() - 0.5) * 8,
            vy: (rnd() - 0.5) * 8
          })),
          ss: null,
          nss: 4
        };
      },
      scDraw(c, w, h, t, s, E) {
        const px = E.px,
          py = E.py,
          U = s.U,
          dt = E.dt,
          ox = (s.X - w) / 2;
        c.fillStyle = lin(c, 0, h, [
          [0, '#04021a'],
          [0.4, '#130a42'],
          [0.68, '#4a2182'],
          [0.78, '#a0508e'],
          [1, '#3a1050']
        ]);
        c.fillRect(0, 0, w, h);
        c.save();
        c.translate(-px * w * 0.004, -py * h * 0.003);
        drawStars(c, s.st, t, E.hi);
        c.globalAlpha = 0.9;
        c.drawImage(s.mw, 0, 0);
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'lighter';
        for (const k of s.C) {
          const a = 0.35 + 0.25 * Math.sin(t * 0.5 + k.ph) + E.b * 0.3;
          c.strokeStyle = `rgba(170,200,255,${(a * 0.6).toFixed(3)})`;
          c.lineWidth = 1;
          poly(
            c,
            k.P.map(p => [p.x, p.y])
          );
          c.stroke();
          for (const p of k.P) {
            const tw = 0.6 + 0.4 * Math.sin(t * 2 + p.p);
            glow(c, p.x, p.y, U * 1.6 * p.s * tw, 'rgba(220,200,255,.7)', 0.8);
            c.fillStyle = '#fff';
            c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
          }
        }
        const D2 = Math.pow(Math.min(w, h) * 0.12, 2);
        for (const p of s.D) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h * 0.65) p.vy *= -1;
        }
        if (E.cx > 0)
          for (const p of s.D) {
            const dx = p.x - E.cx,
              dy = p.y - E.cy,
              d2 = dx * dx + dy * dy;
            if (d2 < D2 * 2.2) {
              c.strokeStyle = `rgba(34,211,238,${((1 - d2 / (D2 * 2.2)) * 0.5).toFixed(3)})`;
              c.beginPath();
              c.moveTo(p.x, p.y);
              c.lineTo(E.cx, E.cy);
              c.stroke();
            }
          }
        for (let i = 0; i < s.D.length; i++)
          for (let j = i + 1; j < s.D.length; j++) {
            const a = s.D[i],
              b = s.D[j],
              dx = a.x - b.x,
              dy = a.y - b.y,
              d2 = dx * dx + dy * dy;
            if (d2 < D2) {
              c.strokeStyle = `rgba(200,150,255,${((1 - d2 / D2) * 0.22).toFixed(3)})`;
              c.beginPath();
              c.moveTo(a.x, a.y);
              c.lineTo(b.x, b.y);
              c.stroke();
            }
          }
        c.fillStyle = 'rgba(230,210,255,.8)';
        for (const p of s.D) c.fillRect(p.x - 0.8, p.y - 0.8, 1.6, 1.6);
        c.globalCompositeOperation = 'source-over';
        c.restore();
        if (t > s.nss && !s.ss) {
          s.nss = t + 3 + Math.random() * 6;
          s.ss = { x: w * (0.3 + Math.random() * 0.7), y: h * Math.random() * 0.3, k: 0 };
        }
        if (s.ss) {
          const m = s.ss;
          m.k += dt * 1.6;
          const L = U * 16,
            x = m.x - m.k * L * 2,
            y = m.y + m.k * L;
          c.strokeStyle = hlin(c, x, x + L, [
            [0, 'rgba(255,255,255,.9)'],
            [1, 'rgba(200,150,255,0)']
          ]);
          c.lineWidth = 1.5;
          c.globalAlpha = Math.sin(Math.min(1, m.k) * Math.PI);
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + L, y - L * 0.5);
          c.stroke();
          c.globalAlpha = 1;
          if (m.k > 1) s.ss = null;
        }
        s.M.forEach(([o, par], i) => {
          if (i === 2) {
            /* озеро повторяет небо и горы */
            const wl = h * 0.78;
            c.fillStyle = '#0a0524';
            c.fillRect(0, wl, w, h - wl);
            reflect(c, w, h, wl, 0.72, t * 0.6, U * 0.2);
            c.fillStyle = lin(c, wl, h, [
              [0, 'rgba(255,170,220,.16)'],
              [0.2, 'rgba(20,8,60,.12)'],
              [1, 'rgba(4,1,16,.6)']
            ]);
            c.fillRect(0, wl, w, h - wl);
          }
          put(c, o, -ox - px * w * par, i === 2 ? -py * h * par * 0.3 : 0);
        });
      }
    }
  });
  window.VXSC = SC;
  /* кисти для сцен тем (файл 51b) */
  window.VXK = { TAU, cl, R, lin, hlin, rad, lay, put, glow, blob, poly, mkStars, drawStars, ridge, fillRidge, palm, reflect, SAK, mkTufts, bough, drawBough, daySky, cirrus, mkPetals, drawPetals, sway };
  const isSc = k => typeof k === 'string' && k.startsWith('a-') && !!SC[k.slice(2)];
  const moving = () =>
    cfg.vbganim !== false && !document.hidden && !window.VXHID && !(typeof SAVER !== 'undefined' && SAVER) && !RM.matches;
  addEventListener(
    'pointermove',
    e => {
      if (e.pointerType === 'touch') return;
      E.tx = (e.clientX / innerWidth - 0.5) * 2;
      E.ty = (e.clientY / innerHeight - 0.5) * 2;
      E.cx = e.clientX;
      E.cy = e.clientY;
      E.mv = performance.now();
    },
    { passive: true }
  );
  /* у скрытого окна (запуск в трее) размер 0: рисуем крошечный холст, настоящий придёт с resize. Иначе ошибка остановила бы весь код ниже */
  function scSize() {
    const w = Math.max(16, innerWidth),
      h = Math.max(16, innerHeight);
    /* чёткость экрана, но не больше 4,2 млн точек: иначе видеокарте тяжело */
    D = Math.min(2, devicePixelRatio || 1, Math.max(1, Math.sqrt(4.2e6 / (w * h)))) * Q;
    if (w !== W || h !== H) S = null;
    W = w;
    H = h;
    cv.width = Math.round(W * D);
    cv.height = Math.round(H * D);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
  }
  function levels() {
    const now = performance.now();
    E.b *= 0.9;
    E.m *= 0.9;
    E.hi *= 0.86;
    E.beat *= 0.86;
    if (now - E.mv > 6000) {
      E.tx = Math.sin(T * 0.13) * 0.5;
      E.ty = Math.sin(T * 0.09) * 0.3;
    }
    E.px += (E.tx - E.px) * 0.05;
    E.py += (E.ty - E.py) * 0.05;
    try {
      if (typeof an !== 'undefined' && an && typeof a !== 'undefined' && a && !a.paused) {
        fd = fd || new Uint8Array(an.frequencyBinCount);
        an.getByteFrequencyData(fd);
        const av = (i, j) => {
          let v = 0;
          for (let k = i; k < j; k++) v += fd[k] || 0;
          return v / (j - i) / 255;
        };
        const b = av(1, 5),
          m = av(8, 30),
          hi = av(40, 90);
        E.b = Math.max(E.b, cl((b - 0.42) / 0.58, 0, 1));
        E.m = Math.max(E.m, cl((m - 0.3) / 0.6, 0, 1));
        E.hi = Math.max(E.hi, cl((hi - 0.15) / 0.5, 0, 1));
        if (b > E.avg * 1.22 + 0.05 && b > 0.5 && now - lastBeat > 260) {
          E.beat = 1;
          lastBeat = now;
        }
        E.avg = E.avg * 0.95 + b * 0.05;
      }
    } catch (e) {}
  }
  function scDraw() {
    const t0 = performance.now();
    if (!S) {
      LD = D;
      S = SC[K].init(W, H, rng(7));
    }
    g.setTransform(D, 0, 0, D, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.imageSmoothingEnabled = true;
    SC[K].scDraw(g, W, H, T, S, E);
    finish(g, W, H, SC[K].fx || {});
    return performance.now() - t0;
  }
  /* цикл кадров. Когда окно не в фокусе (вы в игре или в другой программе), сцена идёт реже. Если кадры опаздывают из-за процессора или видеокарты, картинка становится чуть мягче; не помогло — чёткость возвращается, значит тормозит не фон */
  let prev = 0,
    chk = null,
    lock = false;
  function scLoop(now) {
    raf = 0;
    if (!isSc(cfg.vbg) || !moving()) return;
    raf = requestAnimationFrame(scLoop);
    const gap = now - prev;
    prev = now;
    if (gap < 250) E.gap = (E.gap || 16) * 0.96 + gap * 0.04;
    if (now - last < (document.hasFocus() ? 31 : 47)) return;
    E.dt = Math.min(0.1, (now - last) / 1000) * cl(+cfg.vbgsp || 1, 0.25, 2);
    last = now;
    T += E.dt;
    levels();
    const ms = scDraw();
    E.ms = (E.ms || ms) * 0.95 + ms * 0.05;
    if (chk) {
      if (now > chk.t) {
        if (E.gap > chk.g * 0.92 && E.ms < 20) {
          lock = true;
          Q = chk.q;
          scSize();
          scDraw();
        }
        chk = null;
      }
    } else if (!lock && (E.gap > 27 || ms > 20)) {
      if (++slow > 40 && Q > 0.7) {
        chk = { t: now + 2500, g: E.gap, q: Q };
        Q = Math.max(0.7, Q - 0.15);
        slow = 0;
        scSize();
        scDraw();
      }
    } else slow = Math.max(0, slow - 1);
  }
  window.scStat = () => ({ scene: K, quality: Q, ms: +(E.ms || 0).toFixed(1), gap: +(E.gap || 0).toFixed(1) });
  function scSet() {
    const k = isSc(cfg.vbg) ? cfg.vbg.slice(2) : '',
      bg = $('vxbg');
    if (bg && cv.previousElementSibling !== bg) bg.after(cv);
    cv.hidden = !k;
    if (!k) {
      K = '';
      return;
    }
    if (k !== K) {
      K = k;
      S = null;
      BL._c = null;
      T = 8;
      slow = 0;
      chk = null;
      lock = false;
      E.gap = 16;
      if (Q < 1) {
        Q = 1;
        W = 0;
      }
    }
    if (!W) scSize();
    E.dt = 0.025;
    scDraw();
    if (moving() && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(scLoop);
    }
  }
  window.scSet =
    scSet; /* размер окна меняется много раз подряд: сначала холст просто тянется, заново сцена строится, когда окно остановилось. На телефоне полоса адреса меняет только высоту — сцена остаётся */
  let rzT = 0;
  addEventListener('resize', () => {
    if (!K) return;
    cv.style.width = innerWidth + 'px';
    cv.style.height = innerHeight + 'px';
    clearTimeout(rzT);
    if (matchMedia('(pointer:coarse)').matches && innerWidth === W && Math.abs(innerHeight - H) < H * 0.2) return;
    rzT = setTimeout(() => {
      scSize();
      scDraw();
    }, 160);
  });
  document.addEventListener('visibilitychange', scSet);
  RM.addEventListener('change', scSet);
  /* маленькая живая сцена для мини-плееров: свой холст и своё время, кадр рисуется, только когда его просят. Возвращает холст */
  window.scMini = () => {
    let k = '',
      st = null,
      big = null,
      t = 8;
    return (key, w, h, dt) => {
      const bw = 720,
        bh = Math.round((bw * h) / w);
      if (!SC[key]) return null;
      if (!big || big.height !== bh || key !== k) {
        big = off(bw, bh);
        k = key;
        st = null;
      }
      const q = big.getContext('2d'),
        ld = LD;
      LD = 1;
      try {
        if (!st) st = SC[k].init(bw, bh, rng(7));
        t += dt;
        q.setTransform(1, 0, 0, 1, 0, 0);
        q.globalAlpha = 1;
        q.globalCompositeOperation = 'source-over';
        SC[k].scDraw(q, bw, bh, t, st, { ...E0, b: E.b, m: E.m, hi: E.hi, beat: E.beat, dt: dt || 0.025 });
        finish(q, bw, bh, SC[k].fx || {});
      } catch (e) {}
      LD = ld;
      return big;
    };
  };
  /* маленький неподвижный кадр сцены для окна выбора */
  window.scThumb = (k, w, h) => {
    const z = k === 'matrix' ? 3 : w > h ? 760 / w : 560 / w,
      bw = Math.round(w * z),
      bh = Math.round(h * z),
      big = off(bw, bh),
      q = big.getContext('2d');
    const ld = LD;
    LD = 1;
    try {
      const st = SC[k].init(bw, bh, rng(7)),
        n = k === 'matrix' ? 60 : k === 'rain' || k === 'tunnel' ? 4 : 3;
      for (let i = 0; i < n; i++) {
        q.setTransform(1, 0, 0, 1, 0, 0);
        SC[k].scDraw(q, bw, bh, 8 + i * 0.025, st, E0);
      }
      finish(q, bw, bh, SC[k].fx || {});
    } catch (e) {}
    LD = ld;
    const c = off(w, h);
    c.getContext('2d').drawImage(big, 0, 0, w, h);
    return c.toDataURL('image/jpeg', 0.85);
  };
}
