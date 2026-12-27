/* ─── Ещё нарисованные фоны: по одному-два для каждой темы и для обычного Voxelify ─── */
/* ================= #ещё фоны. Устроены как в файлах 51 и 51b, кисти берут оттуда же (VXK) ================= */
{
  const { TAU, cl, R, lin, hlin, rad, lay, put, glow, blob, poly, mkStars, drawStars, reflect, SAK, daySky, cirrus, mkPetals, drawPetals, sway } = VXK,
    { OX, wide, lput, hills, moon, spruce, house, windows, mkSnow, drawSnow, fog, mkBats, drawBats, dead, boughs } = VXK,
    SC = VXSC;

  /* полосы северного сияния: занавес из вертикальных лучей */
  const aurora = (c, w, h, t, E, cols) => {
    c.globalCompositeOperation = 'lighter';
    cols.forEach((col, i) => {
      const st = Math.max(5, w / 150);
      for (let x = -st; x < w + st; x += st) {
        const u = x / w,
          y = h * (0.2 + i * 0.07 + 0.07 * Math.sin(u * 5 + t * 0.16 + i * 2) + 0.03 * Math.sin(u * 13 - t * 0.23 + i)),
          k = 0.45 + 0.35 * Math.sin(u * 9 + t * 0.4 + i * 3) + 0.2 * Math.sin(u * 31 - t * 0.7);
        blob(c, x, y, st * 1.7, h * (0.13 + 0.05 * Math.sin(u * 7 + i)), col, cl(k, 0, 1) * (0.3 + E.b * 0.3));
      }
    });
    c.globalCompositeOperation = 'source-over';
  };

  /* ---------- сакура: мостик над ручьём ---------- */
  SC.sakurabridge = {
    fx: { bloom: 0.08, vig: 0.4 },
    init(w, h, rnd) {
      const U = Math.min(h, w * 1.05),
        wl = h * 0.72,
        s = { wl };
      s.sky = daySky(w, h, wl, [
        [0, '#4f9fdc'],
        [0.5, '#9fd3f0'],
        [1, '#fbe6ec']
      ]);
      s.cl = cirrus(w, h * 0.6, rnd, 0.9);
      s.far = wide(w, h, q => {
        hills(q, w, h, 0.69, 0.2, rnd, [[0, '#8fb6cf'], [1, '#c9dfe2']]);
        const g = hills(q, w, h, 0.71, 0.1, rnd, [[0, '#6fa06a'], [1, '#94bf78']], null, 0.3);
        /* цветущая роща */
        for (let i = 0; i < 46; i++) {
          const x = rnd() * (w + 60) - 30,
            r = U * (0.02 + rnd() * 0.03),
            y = g(x);
          q.fillStyle = '#4a3036';
          q.fillRect(x - r * 0.08, y - r, r * 0.16, r * 1.3);
          for (let k = 0; k < 3; k++)
            for (let j = 0; j < 34; j++) {
              const a = rnd() * TAU,
                d = Math.sqrt(rnd()) * r * (1.25 - k * 0.15);
              q.fillStyle = ['#e28bb0', '#f6b3cb', '#ffdce8'][k];
              q.beginPath();
              q.ellipse(x + Math.cos(a) * d * 1.15 + k * r * 0.1, y - r * 1.45 + Math.sin(a) * d * 0.8 - k * r * 0.12, r * 0.2, r * 0.15, a, 0, TAU);
              q.fill();
            }
        }
      });
      /* красный горбатый мостик */
      s.br = wide(w, h, q => {
        const x = w * 0.5,
          y = wl + h * 0.02,
          S = U * 0.42,
          top = u => y - S * 0.3 * (1 - u * u) - S * 0.02;
        q.fillStyle = hlin(q, x - S, x + S, [[0, '#8e1c2c'], [0.5, '#d33a42'], [1, '#97202f']]);
        q.beginPath();
        q.moveTo(x - S, y + S * 0.05);
        for (let i = 0; i <= 40; i++) q.lineTo(x + S * (i / 20 - 1), top(i / 20 - 1));
        q.lineTo(x + S, y + S * 0.05);
        q.quadraticCurveTo(x, y - S * 0.42, x - S, y + S * 0.05);
        q.fill();
        /* перила */
        q.strokeStyle = '#c22f3b';
        q.lineCap = 'round';
        for (const [dy, lw] of [[0.17, 0.026], [0.1, 0.014]]) {
          q.lineWidth = S * lw;
          q.beginPath();
          for (let i = 0; i <= 40; i++) q[i ? 'lineTo' : 'moveTo'](x + S * (i / 20 - 1), top(i / 20 - 1) - S * dy);
          q.stroke();
        }
        for (let i = 0; i <= 10; i++) {
          const u = i / 5 - 1;
          q.fillStyle = '#a82433';
          q.fillRect(x + S * u - S * 0.014, top(u) - S * 0.2, S * 0.028, S * 0.22);
          q.fillStyle = '#e8b64c';
          q.beginPath();
          q.arc(x + S * u, top(u) - S * 0.21, S * 0.022, 0, TAU);
          q.fill();
        }
      });
      s.near = wide(w, h, q => {
        const g = hills(q, w, h, 1.0, 0.2, rnd, [[0, '#6fa552'], [1, '#2f5a30']], u => 0.1 + 1.5 * Math.abs(u - 0.5) ** 1.3, 0.2);
        for (let i = 0; i < w / 2; i++) {
          const x = rnd() * w,
            y = g(x) + rnd() * h * 0.05,
            l = U * (0.012 + rnd() * 0.02);
          q.strokeStyle = ['#8cc364', '#5b9447', '#a9d77c'][i % 3];
          q.lineWidth = 1.3;
          q.beginPath();
          q.moveTo(x, y);
          q.quadraticCurveTo(x, y - l * 0.6, x + (rnd() - 0.5) * l, y - l);
          q.stroke();
        }
        for (let i = 0; i < w / 14; i++) {
          const x = rnd() * w;
          glow(q, x, g(x) + rnd() * h * 0.05, U * 0.008, 'rgba(255,214,228,1)', 1);
        }
      });
      s.b1 = boughs(w, h, U, rnd, SAK, [[1.04, 0.14, 2.95, 0.72, 0.026], [0.82, -0.06, 2.3, 0.35, 0.015]], 0.025, 0.75, '#2a191c');
      s.b2 = boughs(w, h, U, rnd, SAK, [[-0.04, 0.2, -0.05, 0.6, 0.024], [0.15, -0.06, 0.9, 0.36, 0.015]], 0.027, 0.75, '#2a191c');
      s.P = mkPetals(Math.round(cl(w / 22, 28, 66)), w, h);
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      const d = (t * 4) % w;
      put(c, s.sky, 0, 0);
      put(c, s.cl, -d, 0);
      put(c, s.cl, w - d, 0);
      glow(c, w * 0.75, h * 0.1, h * 0.6, 'rgba(255,246,220,.9)', 0.55 + E.b * 0.2);
      lput(c, s.far, E, 7);
      put(c, s.br, -OX - E.px * 13, 0);
      reflect(c, w, h, s.wl, 0.8, t * 0.7, 3);
      c.fillStyle = lin(c, s.wl, h, [[0, 'rgba(190,226,232,.25)'], [1, 'rgba(30,86,104,.6)']]);
      c.fillRect(0, s.wl, w, h - s.wl);
      put(c, s.br, -OX - E.px * 13, 0);
      lput(c, s.near, E, 20);
      sway(c, s.b1, -OX - E.px * 24, -60 - E.py * 6, w * 1.1, h * 0.1, Math.sin(t * 0.6) * 0.005 + E.beat * 0.003);
      sway(c, s.b2, -OX - E.px * 28, -60 - E.py * 7, -w * 0.1, h * 0.15, Math.sin(t * 0.7 + 2) * 0.006 + E.beat * 0.003);
      drawPetals(c, s.P, w, h, t, E);
    }
  };

  /* ---------- зима: домик у замёрзшего озера под сиянием ---------- */
  SC.snowcabin = {
    fx: { bloom: 0.18, vig: 0.5 },
    init(w, h, rnd) {
      const U = Math.min(h, w * 1.05),
        wl = h * 0.74,
        s = { wl, L: [] },
        hx = w * (w > h ? 0.7 : 0.62),
        S = U * 0.2;
      s.sky = daySky(w, h, wl, [
        [0, '#030817'],
        [0.5, '#0a2340'],
        [0.85, '#1b5068'],
        [1, '#4f97a4']
      ]);
      s.st = mkStars(cl((w * h) / 5000, 80, 340), w, h, 0.6, rnd);
      s.far = wide(w, h, q => {
        hills(q, w, h, 0.72, 0.34, rnd, [[0, '#cfe8f6'], [0.4, '#6c9dbd'], [1, '#2c5674']], u => 0.5 + 0.5 * Math.sin(u * 8 + 2), 1);
        const g = hills(q, w, h, 0.745, 0.05, rnd, [[0, '#d7ebf8'], [1, '#8fb4d0']], null, 0.3);
        for (let i = 0; i < 60; i++) {
          const x = rnd() * (w + 60) - 30;
          if (Math.abs(x - hx) > S * 0.9) spruce(q, x, g(x) + 3, U * (0.07 + rnd() * 0.09), '#1a3d52', '#0e2637', 'rgba(222,240,255,.9)', rnd);
        }
        house(q, hx, wl + 2, S, '#6a4030', '#eef7ff', s.L, rnd);
      });
      s.sm = [hx + S * 0.235, wl - S * 0.98, S];
      s.near = wide(w, h, q => {
        const g = hills(q, w, h, 1.0, 0.14, rnd, [[0, '#eaf6ff'], [1, '#7da3c6']], u => 0.15 + 1.5 * Math.abs(u - 0.5) ** 1.3, 0.15);
        for (const [x, k] of [[0.02, 0.7], [0.12, 0.46], [0.94, 0.4], [1.01, 0.6]]) spruce(q, x * w, g(x * w) + U * 0.02, U * k, '#143244', '#081a28', '#e2f0ff', rnd);
      });
      s.F = mkSnow(w, h, Math.round(cl((w * h) / 7000, 50, 200)));
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      put(c, s.sky, 0, 0);
      drawStars(c, s.st, t, E.hi);
      aurora(c, w, h, t, E, ['rgba(70,255,180,.75)', 'rgba(90,200,255,.6)', 'rgba(190,120,255,.5)']);
      lput(c, s.far, E, 8);
      const [x, y, S] = s.sm;
      for (let i = 0; i < 7; i++) {
        const k = (t * 0.1 + i / 7) % 1;
        glow(c, x - E.px * 8 + Math.sin(k * 5) * S * 0.12 + k * S * 0.4, y - k * S * 1.5, S * (0.07 + k * 0.25), 'rgba(210,230,245,.8)', 0.3 * (1 - k));
      }
      windows(c, s.L, t, E.px * 8, 'rgba(255,180,90,.9)', 0.6 + E.m * 0.35);
      reflect(c, w, h, s.wl, 0.7, t * 0.15, 1.2);
      c.fillStyle = lin(c, s.wl, h, [[0, 'rgba(190,228,244,.3)'], [1, 'rgba(20,60,92,.6)']]);
      c.fillRect(0, s.wl, w, h - s.wl);
      fog(c, w, s.wl + h * 0.02, h * 0.035, 'rgba(210,236,250,.7)', t, 0.25, 6);
      lput(c, s.near, E, 24);
      drawSnow(c, s.F, w, h, t, E);
    }
  };

  /* ---------- Новый год: снежный город, часы на башне и салют ---------- */
  SC.nycity = {
    fx: { bloom: 0.22, vig: 0.5 },
    init(w, h, rnd) {
      const U = Math.min(h, w * 1.05),
        s = { L: [], B: [], U, nx: 0, n: 0, tw: w * (w > h ? 0.3 : 0.5) };
      s.sky = daySky(w, h, h * 0.85, [
        [0, '#070720'],
        [0.5, '#231546'],
        [0.85, '#6d2c5c'],
        [1, '#d8705e']
      ]);
      s.st = mkStars(cl((w * h) / 8000, 50, 200), w, h, 0.5, rnd);
      const rows = [
        [0.72, 0.3, '#2c1c4e', 0.35, 0.05],
        [0.84, 0.32, '#1b1238', 0.5, 0.07]
      ];
      s.R = rows.map(([base, mx, col, lit, bw], i) =>
        wide(w, h, q => {
          let x = -OX;
          while (x < w + OX) {
            const ww = U * bw * (0.7 + rnd() * 0.9),
              hh = U * mx * (0.35 + rnd() * 0.65),
              y = h * base - hh;
            q.fillStyle = lin(q, y, h, [[0, col], [1, '#3b1f48']]);
            q.fillRect(x, y, ww, h - y);
            q.fillStyle = '#e8f0ff';
            q.fillRect(x - 1, y - U * 0.006, ww + 2, U * 0.01);
            const g = U * (i ? 0.014 : 0.01);
            for (let a = x + g * 0.8; a < x + ww - g; a += g * 1.6)
              for (let b = y + g * 1.4; b < h * 0.95; b += g * 2)
                if (rnd() < lit) {
                  q.fillStyle = ['#ffd58a', '#ffbf6b', '#fff0c8', '#9fd8ff'][(rnd() * 4) | 0];
                  q.globalAlpha = 0.5 + rnd() * 0.5;
                  q.fillRect(a, b, g * 0.75, g);
                }
            q.globalAlpha = 1;
            x += ww + (rnd() < 0.25 ? U * 0.02 : 1);
          }
        })
      );
      /* башня с часами */
      const T = (s.T = { x: s.tw, y: h * 0.88 - U * 0.5, r: U * 0.055 });
      s.tow = wide(w, h, q => {
        const a = U * 0.075,
          b = h * 0.88;
        q.fillStyle = hlin(q, T.x - a, T.x + a, [[0, '#4a2c52'], [0.5, '#7a4660'], [1, '#38204a']]);
        q.fillRect(T.x - a, T.y - a * 1.2, a * 2, b - T.y + h * 0.2);
        q.fillRect(T.x - a * 1.2, T.y - a * 1.35, a * 2.4, a * 0.25);
        q.fillRect(T.x - a * 1.2, T.y + a * 1.1, a * 2.4, a * 0.2);
        q.fillStyle = '#2f6a62';
        poly(q, [[T.x - a * 1.25, T.y - a * 1.3], [T.x, T.y - a * 3.6], [T.x + a * 1.25, T.y - a * 1.3]]);
        q.fill();
        q.fillStyle = '#eef5ff';
        poly(q, [[T.x - a * 0.5, T.y - a * 2.7], [T.x, T.y - a * 3.65], [T.x + a * 0.5, T.y - a * 2.7], [T.x + a * 0.15, T.y - a * 2.85], [T.x - a * 0.2, T.y - a * 2.6]]);
        q.fill();
        for (let i = 0; i < 4; i++)
          for (const d of [-0.5, 0.5]) {
            q.fillStyle = '#ffd58a';
            q.fillRect(T.x + d * a - a * 0.14, T.y + a * (1.9 + i * 1.1), a * 0.28, a * 0.6);
          }
        q.fillStyle = rad(q, T.x, T.y, T.r, [[0, '#fffbe6'], [1, '#ffd98c']]);
        q.beginPath();
        q.arc(T.x, T.y, T.r, 0, TAU);
        q.fill();
        q.strokeStyle = '#4a2430';
        q.lineWidth = T.r * 0.12;
        q.stroke();
        q.fillStyle = '#4a2430';
        for (let i = 0; i < 12; i++) {
          const u = (i / 12) * TAU;
          q.beginPath();
          q.arc(T.x + Math.cos(u) * T.r * 0.76, T.y + Math.sin(u) * T.r * 0.76, T.r * (i % 3 ? 0.04 : 0.075), 0, TAU);
          q.fill();
        }
      });
      s.near = wide(w, h, q => {
        const g = hills(q, w, h, 0.96, 0.05, rnd, [[0, '#eaf0ff'], [1, '#7f86c0']], null, 0.2);
        const n = Math.round(w / (U * 0.17));
        for (let i = 0; i < n; i++) {
          const x = w * ((i + 0.2 + rnd() * 0.6) / n);
          if (i % 2) spruce(q, x, g(x) + 6, U * (0.13 + rnd() * 0.08), '#1d4a44', '#0d2a2c', '#eaf2ff', rnd);
          else house(q, x, g(x) + U * 0.02, U * (0.1 + rnd() * 0.03), ['#7a3b44', '#4b3b6c', '#6a4a34'][(rnd() * 3) | 0], '#f2f7ff', s.L, rnd);
        }
        /* гирлянда через всю улицу */
        s.G = [];
        const C = ['255,96,96', '255,208,96', '110,220,140', '110,190,255', '255,140,220'],
          m = Math.max(2, Math.round(w / (U * 0.6)));
        q.strokeStyle = 'rgba(20,10,30,.9)';
        q.lineWidth = 1.4;
        for (let k = 0; k < m; k++) {
          const a = -OX + ((w + OX * 2) * k) / m,
            l = (w + OX * 2) / m;
          q.beginPath();
          for (let i = 0; i <= 14; i++) {
            const u = i / 14,
              X = a + l * u,
              Y = h * 0.045 + 4 * u * (1 - u) * U * 0.07;
            q[i ? 'lineTo' : 'moveTo'](X, Y);
            if (i % 2) s.G.push([X, Y + 5, C[(i + k * 3) % 5], i * 0.9 + k]);
          }
          q.stroke();
        }
      });
      s.F = mkSnow(w, h, Math.round(cl((w * h) / 6500, 60, 220)));
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      put(c, s.sky, 0, 0);
      drawStars(c, s.st, t, E.hi);
      /* салют: шары искр один за другим, под музыку чаще */
      if (t > s.nx) {
        s.nx = t + R(0.7, 1.7) - E.b * 0.5;
        const i = s.n++;
        s.B.push({ x: w * (0.12 + 0.76 * ((i * 0.618 + 0.1) % 1)), y: h * (0.12 + 0.3 * ((i * 0.37) % 1)), t, r: s.U * R(0.13, 0.24), n: 54, c: ['255,90,150', '120,210,255', '255,205,110', '150,255,180', '205,140,255'][i % 5], p: R(0, TAU) });
      }
      s.B = s.B.filter(b => t - b.t < 2.6);
      c.globalCompositeOperation = 'lighter';
      c.lineCap = 'round';
      for (const b of s.B) {
        const k = (t - b.t) / 2.6,
          r = b.r * (1 - (1 - Math.min(1, k * 1.5)) ** 3),
          a = (1 - k) ** 1.4;
        glow(c, b.x, b.y, b.r * 2.2, `rgba(${b.c},.8)`, 0.5 * Math.max(0, 1 - k * 2.5));
        for (let i = 0; i < b.n; i++) {
          const u = i * 2.4 + b.p,
            z = 1 - (2 * (i + 0.5)) / b.n,
            q = Math.sqrt(1 - z * z),
            dx = Math.cos(u) * q,
            dy = z,
            g = k * k * b.r * 0.6;
          c.strokeStyle = `rgba(${i % 4 ? b.c : '255,245,220'},${(a * 0.9).toFixed(2)})`;
          c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(b.x + dx * r * (0.72 + k * 0.2), b.y + dy * r * (0.72 + k * 0.2) + g * 0.8);
          c.lineTo(b.x + dx * r, b.y + dy * r + g);
          c.stroke();
        }
      }
      c.globalCompositeOperation = 'source-over';
      lput(c, s.R[0], E, 6);
      blob(c, w * 0.5, h * 0.75, w * 0.7, h * 0.1, 'rgba(255,150,140,.7)', 0.3);
      lput(c, s.R[1], E, 11);
      lput(c, s.tow, E, 14);
      const { x, y, r } = s.T,
        X = x - E.px * 14,
        Y = y - E.py * 3.5;
      glow(c, X, Y, r * 3.4, 'rgba(255,214,130,.8)', 0.4 + E.b * 0.4);
      /* стрелки: без пяти двенадцать, минутная идёт к полуночи */
      c.strokeStyle = '#4a2430';
      for (const [a, l, lw] of [[-0.05, 0.45, 0.11], [-0.5 + ((t * 0.01) % 0.5), 0.68, 0.07]]) {
        c.lineWidth = r * lw;
        c.beginPath();
        c.moveTo(X, Y);
        c.lineTo(X + Math.sin(a) * r * l, Y - Math.cos(a) * r * l);
        c.stroke();
      }
      lput(c, s.near, E, 22);
      windows(c, s.L, t, E.px * 22, 'rgba(255,186,96,.85)', 0.5 + E.m * 0.35);
      c.globalCompositeOperation = 'lighter';
      for (const [a, b, col, p] of s.G) glow(c, a - E.px * 22, b - E.py * 5, s.U * 0.02, `rgba(${col},.95)`, 0.4 + 0.6 * Math.max(0, Math.sin(t * 2 - p)) + E.beat * 0.4);
      c.globalCompositeOperation = 'source-over';
      drawSnow(c, s.F, w, h, t, E);
    }
  };

  /* ---------- Хэллоуин: ведьма над болотом ---------- */
  /* ведьма на метле, летит вправо; s — размер */
  const witch = (q, s) => {
    q.fillStyle = q.strokeStyle = '#0a0510';
    q.lineCap = 'round';
    q.lineWidth = s * 0.045;
    poly(q, [[-s * 0.75, s * 0.16], [s * 0.85, -s * 0.02]]);
    q.stroke();
    /* прутья метлы */
    for (let i = -4; i <= 4; i++) {
      q.lineWidth = s * 0.03;
      poly(q, [[-s * 0.68, s * 0.15], [-s * 1.15, s * (0.21 + i * 0.045)]]);
      q.stroke();
    }
    /* плащ, тело, ноги */
    q.beginPath();
    q.moveTo(s * 0.12, -s * 0.42);
    q.quadraticCurveTo(-s * 0.3, -s * 0.36, -s * 0.8, -s * 0.18);
    q.quadraticCurveTo(-s * 0.6, -s * 0.08, -s * 0.7, s * 0.02);
    q.quadraticCurveTo(-s * 0.4, -s * 0.02, -s * 0.35, s * 0.12);
    q.lineTo(s * 0.18, s * 0.08);
    q.quadraticCurveTo(s * 0.28, -s * 0.15, s * 0.12, -s * 0.42);
    q.fill();
    q.lineWidth = s * 0.07;
    poly(q, [[s * 0.05, s * 0.05], [s * 0.26, s * 0.22], [s * 0.12, s * 0.36], [s * 0.24, s * 0.4]]);
    q.stroke();
    q.lineWidth = s * 0.05;
    poly(q, [[s * 0.14, -s * 0.28], [s * 0.36, -s * 0.12], [s * 0.52, 0]]);
    q.stroke();
    /* голова, нос, шляпа */
    q.beginPath();
    q.arc(s * 0.2, -s * 0.5, s * 0.1, 0, TAU);
    q.fill();
    poly(q, [[s * 0.27, -s * 0.54], [s * 0.39, -s * 0.46], [s * 0.26, -s * 0.45]]);
    q.fill();
    q.beginPath();
    q.ellipse(s * 0.19, -s * 0.57, s * 0.24, s * 0.035, -0.12, 0, TAU);
    q.fill();
    q.beginPath();
    q.moveTo(s * 0.06, -s * 0.57);
    q.quadraticCurveTo(s * 0.1, -s * 0.8, -s * 0.12, -s * 0.98);
    q.quadraticCurveTo(s * 0.2, -s * 0.88, s * 0.32, -s * 0.6);
    q.fill();
  };
  SC.witchmoon = {
    fx: { bloom: 0.18, vig: 0.6 },
    init(w, h, rnd) {
      const U = Math.min(h, w * 1.05),
        wl = h * 0.8,
        s = { wl, mr: U * 0.24, Y: [] };
      s.sky = daySky(w, h, wl, [
        [0, '#080416'],
        [0.45, '#251048'],
        [0.8, '#5a2a78'],
        [1, '#a052a0']
      ]);
      s.st = mkStars(cl((w * h) / 8000, 50, 200), w, h, 0.55, rnd);
      s.mo = moon(s.mr, '#fdffdc', '#c9e88c', 'rgba(130,160,80,.35)', rnd);
      s.cl = cirrus(w, h * 0.6, rnd, 0.6);
      s.ws = U * 0.13;
      s.wi = lay(s.ws * 2.6, s.ws * 1.8);
      const q0 = s.wi.getContext('2d');
      q0.translate(s.ws * 1.3, s.ws * 1.15);
      witch(q0, s.ws);
      s.mid = wide(w, h, q => {
        hills(q, w, h, 0.79, 0.14, rnd, [[0, '#371a56'], [1, '#5c2d74']]);
        const g = hills(q, w, h, 0.81, 0.05, rnd, [[0, '#170a28'], [1, '#211036']]);
        q.strokeStyle = '#170a28';
        for (let i = 0; i < Math.round(w / (U * 0.16)); i++) {
          const x = rnd() * w;
          dead(q, x, g(x) + 4, -1.57 + (rnd() - 0.5) * 0.5, U * (0.14 + rnd() * 0.18), U * 0.012, rnd, 2);
        }
      });
      s.near = wide(w, h, q => {
        const g = hills(q, w, h, 1.0, 0.11, rnd, [[0, '#0d0618'], [1, '#040208']], u => 0.15 + 1.6 * Math.abs(u - 0.5) ** 1.2, 0.3);
        q.strokeStyle = '#080310';
        dead(q, w * 0.0, h, -1.3, U * 0.85, U * 0.055, rnd, 3);
        dead(q, w * 1.0, h, -1.85, U * 0.75, U * 0.05, rnd, 3);
        /* камыши */
        for (let i = 0; i < w / 16; i++) {
          const x = rnd() < 0.5 ? rnd() * w * 0.32 : w * (0.68 + rnd() * 0.32),
            l = U * (0.08 + rnd() * 0.13),
            y = g(x) + 8,
            b = (rnd() - 0.5) * l * 0.4;
          q.lineWidth = 1.7;
          q.beginPath();
          q.moveTo(x, y);
          q.quadraticCurveTo(x, y - l * 0.6, x + b, y - l);
          q.stroke();
          if (i % 2) {
            q.fillStyle = '#1a0c18';
            q.beginPath();
            q.ellipse(x + b * 0.9, y - l * 0.94, l * 0.035, l * 0.13, b / l, 0, TAU);
            q.fill();
          }
        }
        /* глаза в темноте */
        for (let i = 0; i < 9; i++) {
          const x = (i % 2 ? 0.02 + rnd() * 0.24 : 0.74 + rnd() * 0.24) * w;
          s.Y.push([x, g(x) + h * (0.02 + rnd() * 0.05), U * (0.006 + rnd() * 0.005), rnd() * 9, i % 3 ? '#ffd84a' : '#ff5a3c']);
        }
      });
      s.W = [...Array(24)].map(() => [rnd() * w, h * (0.8 + 0.18 * rnd()), rnd() * TAU, 0.5 + rnd()]);
      s.B = mkBats(Math.round(cl(w / 160, 4, 10)), w, h);
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      put(c, s.sky, 0, 0);
      drawStars(c, s.st, t, E.hi);
      const mx = w * 0.5 - E.px * 4,
        my = h * 0.38 - E.py * 2,
        d = (t * 6) % w;
      glow(c, mx, my, s.mr * 2.6, 'rgba(200,240,130,.75)', 0.45 + E.b * 0.35);
      put(c, s.mo, mx - s.mr - 2, my - s.mr - 2);
      c.globalAlpha = 0.25;
      put(c, s.cl, -d, h * 0.1);
      put(c, s.cl, w - d, h * 0.1);
      c.globalAlpha = 1;
      drawBats(c, s.B, w, t, E, '#0e0618');
      /* круг за кругом мимо луны */
      const L = w + s.ws * 5,
        wx = ((t * w * 0.035 + L * 0.25) % L) - s.ws * 2.5,
        wy = h * 0.36 + Math.sin(t * 0.7) * h * 0.04 + ((wx - w / 2) / w) ** 2 * h * 0.3;
      c.save();
      c.translate(wx - E.px * 9, wy);
      c.rotate(Math.sin(t * 0.7 + 1) * 0.08);
      put(c, s.wi, -s.ws * 1.3, -s.ws * 1.15);
      c.restore();
      lput(c, s.mid, E, 10);
      reflect(c, w, h, s.wl, 0.8, t * 0.5, 3);
      c.fillStyle = lin(c, s.wl, h, [[0, 'rgba(120,200,110,.16)'], [1, 'rgba(12,20,30,.75)']]);
      c.fillRect(0, s.wl, w, h - s.wl);
      fog(c, w, h * 0.81, h * 0.06, 'rgba(170,220,140,.6)', t, 0.24, 7);
      /* болотные огни */
      for (const [x, y, p, z] of s.W) glow(c, x + Math.sin(t * 0.4 + p) * 14 - E.px * 14, y + Math.cos(t * 0.6 + p) * 6, 9 * z, 'rgba(150,255,130,.9)', Math.max(0, Math.sin(t * 0.8 + p)) * 0.7 + E.hi * 0.2);
      lput(c, s.near, E, 24);
      for (const [x, y, r, p, col] of s.Y) {
        /* моргают */
        const k = Math.min(1, Math.abs(((t * 0.35 + p) % 3) - 0.12) * 9);
        for (const o of [-1.5, 1.5]) {
          c.fillStyle = col;
          c.beginPath();
          c.ellipse(x + o * r - E.px * 24, y - E.py * 6, r, r * 0.75 * k + 0.1, o * -0.12, 0, TAU);
          c.fill();
        }
        glow(c, x - E.px * 24, y - E.py * 6, r * 6, col, 0.25 * k);
      }
      fog(c, w, h * 0.99, h * 0.05, 'rgba(150,120,200,.6)', -t, 0.2, 6);
    }
  };

  /* ---------- закат: саванна ---------- */
  /* акация: кривой ствол и плоские шапки листвы */
  const acacia = (q, x, y, S, col, rnd) => {
    q.strokeStyle = q.fillStyle = col;
    q.lineCap = 'round';
    const lean = (rnd() - 0.5) * 0.3,
      fx = x + lean * S,
      fy = y - S * 0.45;
    q.lineWidth = S * 0.055;
    q.beginPath();
    q.moveTo(x, y);
    q.quadraticCurveTo(x - lean * S * 0.4, y - S * 0.25, fx, fy);
    q.stroke();
    for (let i = 0; i < 6; i++) {
      const u = i / 5 - 0.5,
        X = fx + u * S * 1.05,
        Y = y - S * (0.82 - Math.abs(u) * 0.24 + rnd() * 0.06);
      q.lineWidth = S * 0.022;
      q.beginPath();
      q.moveTo(fx, fy);
      q.quadraticCurveTo(fx + u * S * 0.35, Y + S * 0.18, X, Y);
      q.stroke();
      for (let j = 0; j < 11; j++) {
        q.beginPath();
        q.ellipse(X + (rnd() - 0.5) * S * 0.42, Y - rnd() * S * 0.06, S * (0.05 + rnd() * 0.07), S * (0.018 + rnd() * 0.02), 0, 0, TAU);
        q.fill();
      }
    }
  };
  /* жираф; f — куда смотрит: 1 вправо, -1 влево */
  const giraffe = (q, x, y, S, f, col) => {
    q.save();
    q.translate(x, y);
    q.scale(f * S, S);
    q.strokeStyle = q.fillStyle = col;
    q.lineCap = 'round';
    q.lineWidth = 0.032;
    for (const [a, b] of [[-0.17, -0.19], [-0.12, -0.1], [0.08, 0.06], [0.12, 0.15]]) {
      poly(q, [[a, -0.42], [(a + b) / 2 + 0.012, -0.2], [b, 0]]);
      q.stroke();
    }
    q.beginPath();
    q.moveTo(-0.21, -0.5);
    q.quadraticCurveTo(-0.05, -0.62, 0.1, -0.62);
    q.lineTo(0.27, -1.0);
    q.lineTo(0.33, -0.98);
    q.quadraticCurveTo(0.24, -0.7, 0.18, -0.42);
    q.quadraticCurveTo(0, -0.36, -0.2, -0.4);
    q.fill();
    q.beginPath();
    q.ellipse(0.355, -0.99, 0.075, 0.032, 0.35, 0, TAU);
    q.fill();
    q.lineWidth = 0.014;
    poly(q, [[0.3, -1.0], [0.285, -1.06]]);
    q.stroke();
    poly(q, [[-0.21, -0.48], [-0.25, -0.26]]);
    q.stroke();
    q.restore();
  };
  SC.savanna = {
    fx: { bloom: 0.16, vig: 0.5 },
    init(w, h, rnd) {
      const U = Math.min(h, w * 1.05),
        s = { r: U * 0.19 };
      s.sky = daySky(w, h, h * 0.76, [
        [0, '#53204e'],
        [0.4, '#c23c3a'],
        [0.75, '#ff8a34'],
        [1, '#ffd76a']
      ]);
      s.mo = moon(s.r, '#fffce0', '#ffc046', 'rgba(255,190,80,.12)', rnd);
      s.cl = cirrus(w, h * 0.65, rnd, 0.9);
      s.far = wide(w, h, q => {
        hills(q, w, h, 0.75, 0.1, rnd, [[0, '#b2462f'], [1, '#e2723a']]);
        const g = hills(q, w, h, 0.77, 0.03, rnd, [[0, '#7b2b26'], [1, '#a03e2a']], null, 0.2);
        for (let i = 0; i < w / (U * 0.13); i++) {
          const x = rnd() * w;
          acacia(q, x, g(x) + 2, U * (0.05 + rnd() * 0.05), '#6a2424', rnd);
        }
      });
      s.mid = wide(w, h, q => {
        const g = hills(q, w, h, 0.86, 0.05, rnd, [[0, '#4a1a1c'], [1, '#5e2420']], null, 0.2);
        acacia(q, w * 0.2, g(w * 0.2) + 4, U * 0.4, '#2c0d14', rnd);
        acacia(q, w * 0.9, g(w * 0.9) + 4, U * 0.27, '#2c0d14', rnd);
        giraffe(q, w * 0.58, g(w * 0.58) + 3, U * 0.24, 1, '#2c0d14');
        giraffe(q, w * 0.58 + U * 0.24, g(w * 0.58 + U * 0.24) + 3, U * 0.19, -1, '#2c0d14');
        giraffe(q, w * 0.58 - U * 0.2, g(w * 0.58 - U * 0.2) + 3, U * 0.13, 1, '#2c0d14');
      });
      s.near = wide(w, h, q => hills(q, w, h, 1.0, 0.07, rnd, [[0, '#200a10'], [1, '#0c0407']], null, 0.2));
      s.G = [...Array(Math.round(w / 3.2))].map(() => [rnd() * (w + 60) - 30, U * (0.04 + rnd() * 0.1), rnd() * TAU, (rnd() - 0.5) * 0.7]);
      s.B = [...Array(9)].map(() => ({ x: R(0, w), y: R(0.14, 0.46) * h, s: R(6, 14), v: R(12, 28), p: R(0, TAU) }));
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      const d = (t * 4) % w,
        x0 = w * 0.6 - E.px * 3,
        y0 = h * 0.58;
      put(c, s.sky, 0, 0);
      glow(c, x0, y0, s.r * 5, 'rgba(255,190,80,.8)', 0.55 + E.b * 0.35);
      put(c, s.mo, x0 - s.r - 2, y0 - s.r - 2);
      c.globalAlpha = 0.45;
      put(c, s.cl, -d, 0);
      put(c, s.cl, w - d, 0);
      c.globalAlpha = 1;
      for (const b of s.B) {
        b.x += b.v * E.dt;
        if (b.x > w + 20) b.x = -20;
        const f = Math.sin(t * 5 + b.p) * b.s * 0.4;
        c.strokeStyle = 'rgba(50,14,22,.9)';
        c.lineWidth = 1.7;
        c.beginPath();
        c.moveTo(b.x - b.s, b.y - f);
        c.quadraticCurveTo(b.x - b.s * 0.4, b.y - b.s * 0.35, b.x, b.y);
        c.quadraticCurveTo(b.x + b.s * 0.4, b.y - b.s * 0.35, b.x + b.s, b.y - f);
        c.stroke();
      }
      lput(c, s.far, E, 6);
      fog(c, w, h * 0.79, h * 0.045, 'rgba(255,190,110,.7)', t, 0.32, 6);
      lput(c, s.mid, E, 13);
      lput(c, s.near, E, 24);
      /* трава на ветру */
      c.strokeStyle = '#14060a';
      c.lineWidth = 1.7;
      c.beginPath();
      for (const [x, l, p, b] of s.G) {
        const k = b + Math.sin(t * 1.1 + x * 0.012 + p * 0.3) * 0.28 + E.beat * 0.1,
          X = x - E.px * 28;
        c.moveTo(X, h + 2);
        c.quadraticCurveTo(X, h - l * 0.7, X + l * k, h - l);
      }
      c.stroke();
    }
  };

  /* ---------- океан: коралловый риф ---------- */
  const fishy = (c, x, y, s, f, wag, col, fin) => {
    c.save();
    c.translate(x, y);
    c.scale(f * s, s);
    c.fillStyle = fin;
    c.beginPath();
    c.moveTo(-0.7, 0);
    c.lineTo(-1.35, -0.5 + wag);
    c.quadraticCurveTo(-1.1, 0, -1.35, 0.5 + wag);
    c.fill();
    c.beginPath();
    c.moveTo(-0.4, -0.3);
    c.quadraticCurveTo(0, -0.95, 0.35, -0.35);
    c.fill();
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(0, 0, 0.95, 0.5, 0, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)';
    c.beginPath();
    c.ellipse(0.2, 0, 0.11, 0.46, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#101820';
    c.beginPath();
    c.arc(0.6, -0.1, 0.09, 0, TAU);
    c.fill();
    c.restore();
  };
  SC.reef = {
    fx: { bloom: 0.12, vig: 0.5 },
    init(w, h, rnd) {
      const U = Math.min(h, w * 1.05),
        s = {};
      s.sky = daySky(w, h, h, [
        [0, '#7fe6ec'],
        [0.25, '#23a9cc'],
        [0.65, '#0b5c97'],
        [1, '#06305f']
      ]);
      /* коралл-куст: ветки из кружков */
      const coral = (q, x, y, a, l, wd, col, lv) => {
        const X = x + Math.cos(a) * l,
          Y = y + Math.sin(a) * l;
        q.strokeStyle = col;
        q.lineCap = 'round';
        q.lineWidth = wd;
        poly(q, [[x, y], [X, Y]]);
        q.stroke();
        if (!lv) {
          q.fillStyle = 'rgba(255,255,255,.4)';
          q.beginPath();
          q.arc(X, Y, wd * 0.4, 0, TAU);
          q.fill();
          return;
        }
        for (let i = 0; i < 2 + (rnd() < 0.5); i++) coral(q, X, Y, a + (rnd() - 0.5) * 1.3, l * (0.68 + rnd() * 0.2), wd * 0.75, col, lv - 1);
      };
      const row = (base, amp, k, stops, pal, n) =>
        wide(w, h, q => {
          const g = hills(q, w, h, base, amp, rnd, stops, u => 0.25 + 1.3 * Math.abs(u - 0.5), 0.4);
          for (let i = 0; i < n; i++) {
            const x = rnd() * (w + 40) - 20,
              y = g(x) + 4,
              S = U * k * (0.6 + rnd() * 0.7),
              col = pal[(rnd() * pal.length) | 0],
              z = rnd();
            if (z < 0.5) coral(q, x, y, -1.57 + (rnd() - 0.5) * 0.3, S * 0.4, S * 0.13, col, 3);
            else if (z < 0.75) {
              /* мозговик: шар с бороздками */
              q.fillStyle = rad(q, x - S * 0.2, y - S * 0.4, S * 0.9, [[0, '#ffffff'], [0.15, col], [1, '#1a1840']]);
              q.beginPath();
              q.arc(x, y, S * 0.5, Math.PI, 0);
              q.fill();
              q.strokeStyle = 'rgba(20,10,50,.25)';
              q.lineWidth = S * 0.03;
              for (let j = 1; j < 5; j++) {
                q.beginPath();
                q.ellipse(x, y, S * 0.1 * j, S * 0.49, 0, Math.PI, 0);
                q.stroke();
              }
            } else
              /* трубки */
              for (let j = 0; j < 5; j++) {
                const X = x + (j - 2) * S * 0.16,
                  H = S * (0.4 + rnd() * 0.6);
                q.fillStyle = hlin(q, X - S * 0.07, X + S * 0.07, [[0, col], [1, '#2a1a50']]);
                q.fillRect(X - S * 0.07, y - H, S * 0.14, H);
                q.fillStyle = '#1c1038';
                q.beginPath();
                q.ellipse(X, y - H, S * 0.07, S * 0.028, 0, 0, TAU);
                q.fill();
              }
          }
        });
      s.a = row(0.84, 0.2, 0.1, [[0, '#155f92'], [1, '#0d4a7c']], ['#4a86b8', '#6a78b8', '#3f9ab0'], Math.round(w / (U * 0.06)));
      s.b = row(0.93, 0.18, 0.15, [[0, '#0d4270'], [1, '#0a2c54']], ['#e0608c', '#e88a4a', '#8a62d0', '#d8b048'], Math.round(w / (U * 0.09)));
      s.d = row(1.02, 0.18, 0.24, [[0, '#0a2444'], [1, '#04101f']], ['#ff5f8f', '#ff9a4d', '#a56bff', '#ffd257', '#3fd0b0'], Math.round(w / (U * 0.17)));
      /* водоросли */
      s.K = [...Array(Math.round(w / (U * 0.11)))].map(() => {
        const x = rnd();
        return [(x < 0.5 ? x * 0.6 : 0.4 + x * 0.6) * w, U * (0.18 + rnd() * 0.36), rnd() * TAU, U * (0.008 + rnd() * 0.008), ['#1c7a62', '#2b9a6a', '#126154'][(rnd() * 3) | 0]];
      });
      s.F = [...Array(Math.round(cl(w / 52, 9, 26)))].map((_, i) => ({ x: R(0, w), y: R(0.18, 0.78) * h, s: U * R(0.012, 0.028), f: i % 3 ? 1 : -1, v: R(16, 42), p: R(0, TAU), c: [['#ff8a2b', '#ff6a1c'], ['#ffd83d', '#f2b01e'], ['#4a7dff', '#ffd83d'], ['#ff5f9a', '#c33fd0']][i % 4] }));
      s.B = [...Array(Math.round(cl(w / 24, 24, 60)))].map(() => [R(0, w), R(0, h), R(1.2, 5), R(0, TAU)]);
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      put(c, s.sky, 0, 0);
      /* лучи с поверхности */
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) {
        const x = w * ((i + 0.5) / 9) + Math.sin(t * 0.2 + i * 1.7) * w * 0.04,
          l = h * (0.6 + 0.25 * Math.sin(i * 2.1)),
          a = w * (0.012 + 0.01 * (i % 3));
        c.fillStyle = lin(c, 0, l, [[0, 'rgba(210,255,250,.42)'], [1, 'rgba(120,230,240,0)']]);
        c.globalAlpha = 0.3 + 0.25 * Math.sin(t * 0.5 + i * 2.3) + E.b * 0.3;
        poly(c, [[x - a, 0], [x + a, 0], [x + a * 3 - h * 0.16, l], [x - a * 3 - h * 0.16, l]]);
        c.fill();
      }
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
      const fish = (a, b) =>
        s.F.slice(a, b).forEach(f => {
          f.x += f.v * f.f * E.dt * (1 + E.b);
          if (f.x > w + 50) f.x = -50;
          if (f.x < -50) f.x = w + 50;
          fishy(c, f.x - E.px * 12, f.y + Math.sin(t * 0.8 + f.p) * 9, f.s, f.f, Math.sin(t * 9 + f.p) * 0.22, f.c[0], f.c[1]);
        }),
        n = s.F.length;
      lput(c, s.a, E, 6);
      blob(c, w * 0.5, h * 0.75, w * 0.8, h * 0.16, 'rgba(40,150,200,.7)', 0.35);
      fish(0, n >> 1);
      lput(c, s.b, E, 13);
      for (const [x, l, p, wd, col] of s.K) {
        c.strokeStyle = col;
        c.lineCap = 'round';
        const X = x - E.px * 18;
        for (let i = 0, px = X, py = h; i < 9; i++) {
          const u = (i + 1) / 9,
            nx = X + Math.sin(t * 0.8 + p + u * 3) * l * 0.13 * u,
            ny = h - l * u;
          c.lineWidth = wd * 2 * (1.15 - u);
          c.beginPath();
          c.moveTo(px, py);
          c.lineTo(nx, ny);
          c.stroke();
          px = nx;
          py = ny;
        }
      }
      fish(n >> 1, n);
      lput(c, s.d, E, 26);
      c.strokeStyle = 'rgba(225,255,255,.65)';
      c.lineWidth = 1;
      for (const b of s.B) {
        b[1] -= (14 + b[2] * 8) * E.dt * (1 + E.b);
        if (b[1] < -8) {
          b[1] = h + 8;
          b[0] = R(0, w);
        }
        const x = b[0] + Math.sin(t * 1.4 + b[3]) * 5 - E.px * b[2] * 5;
        c.beginPath();
        c.arc(x, b[1], b[2], 0, TAU);
        c.stroke();
        glow(c, x - b[2] * 0.3, b[1] - b[2] * 0.3, b[2] * 0.7, '#ffffff', 0.7);
      }
    }
  };

  /* ---------- космос: планета с кольцами над лунной пустыней ---------- */
  SC.ringworld = {
    fx: { bloom: 0.16, vig: 0.55 },
    init(w, h, rnd) {
      const U = Math.min(h, w * 1.05),
        r = U * 0.25,
        s = { r, nx: 3 };
      s.sky = daySky(w, h, h * 0.85, [
        [0, '#04030f'],
        [0.5, '#140b34'],
        [0.85, '#3a1c5e'],
        [1, '#6b3478']
      ]);
      s.st = mkStars(cl((w * h) / 2600, 140, 640), w, h, 0.85, rnd);
      s.nb = wide(w, h, q => {
        for (let i = 0; i < 42; i++) {
          const u = rnd();
          blob(q, u * w, h * (0.62 - u * 0.5) + (rnd() - 0.5) * h * 0.22, U * (0.08 + rnd() * 0.16), U * (0.05 + rnd() * 0.09), ['rgba(150,70,220,.7)', 'rgba(70,110,240,.6)', 'rgba(240,90,170,.5)'][i % 3], 0.2);
        }
      });
      /* полосатый шар */
      s.pl = lay(r * 2 + 4, r * 2 + 4);
      const q = s.pl.getContext('2d');
      q.translate(r + 2, r + 2);
      q.beginPath();
      q.arc(0, 0, r, 0, TAU);
      q.clip();
      const C = ['#f7d9a8', '#e8a86c', '#fbe6c4', '#c97a58', '#f0bd84', '#a85a52', '#f6cf9c'];
      q.rotate(-0.32);
      for (let y = -r, i = 0; y < r; i++) {
        const k = r * (0.05 + rnd() * 0.16);
        q.fillStyle = C[i % C.length];
        q.beginPath();
        q.moveTo(-r * 1.1, y);
        for (let x = -r * 1.1; x <= r * 1.1; x += r * 0.06) q.lineTo(x, y + Math.sin(x / r * 6 + i * 2) * r * 0.012 + (x / r) ** 2 * -r * 0.07);
        q.lineTo(r * 1.1, y + k + r * 0.2);
        q.lineTo(-r * 1.1, y + k + r * 0.2);
        q.fill();
        y += k;
      }
      q.rotate(0.32);
      q.fillStyle = rad(q, -r * 0.45, -r * 0.45, r * 1.75, [[0, 'rgba(255,250,230,.25)'], [0.45, 'rgba(40,10,50,.1)'], [0.85, 'rgba(12,4,34,.86)'], [1, 'rgba(6,2,20,.95)']]);
      q.fillRect(-r, -r, r * 2, r * 2);
      /* кольца: задняя и передняя половины — отдельно, шар между ними */
      s.rg = [0, 1].map(f => {
        const o = lay(r * 5, r * 5),
          k = o.getContext('2d');
        k.translate(r * 2.5, r * 2.5);
        k.rotate(-0.32);
        k.beginPath();
        k.rect(-r * 2.5, f ? 0 : -r * 2.5, r * 5, r * 2.5);
        k.clip();
        k.scale(1, 0.24);
        for (let a = 1.32; a < 2.25; a += 0.018) {
          const g = a > 1.82 && a < 1.89 ? 0.06 : 0.35 + 0.5 * Math.abs(Math.sin(a * 23) * Math.cos(a * 57));
          k.strokeStyle = `rgba(${a > 1.7 ? '214,176,232' : '255,222,180'},${g.toFixed(2)})`;
          k.lineWidth = r * 0.02;
          k.beginPath();
          k.arc(0, 0, r * a, 0, TAU);
          k.stroke();
        }
        /* тень шара на дальней половине */
        if (!f) {
          k.globalCompositeOperation = 'source-atop';
          k.fillStyle = rad(k, r * 1.1, -r * 1.5, r * 1.5, [[0, 'rgba(5,2,18,.92)'], [0.7, 'rgba(5,2,18,.8)'], [1, 'rgba(5,2,18,0)']]);
          k.fillRect(-r * 3, -r * 9, r * 6, r * 9);
        }
        return o;
      });
      s.m1 = moon(U * 0.04, '#e6f0ff', '#7f8fd0', 'rgba(60,70,130,.4)', rnd);
      s.m2 = moon(U * 0.02, '#ffd9c4', '#c4706a', 'rgba(110,40,50,.4)', rnd);
      s.U = U;
      const crater = (q, x, y, a) => {
        q.fillStyle = 'rgba(8,4,24,.5)';
        q.beginPath();
        q.ellipse(x, y, a, a * 0.26, 0, 0, TAU);
        q.fill();
        q.strokeStyle = 'rgba(220,180,240,.5)';
        q.lineWidth = Math.max(1, a * 0.06);
        q.beginPath();
        q.ellipse(x, y + a * 0.02, a, a * 0.26, 0, 0.15, Math.PI - 0.15);
        q.stroke();
      };
      s.far = wide(w, h, q => {
        hills(q, w, h, 0.84, 0.17, rnd, [[0, '#8a5aa6'], [1, '#4c2a72']], null, 1.1);
        hills(q, w, h, 0.88, 0.09, rnd, [[0, '#5c3a86'], [1, '#331b58']], null, 0.6);
      });
      s.near = wide(w, h, q => {
        const g = hills(q, w, h, 0.93, 0.06, rnd, [[0, '#3d2466'], [1, '#130a2a']], null, 0.3);
        for (let i = 0; i < w / 46; i++) {
          const x = rnd() * w,
            z = rnd();
          crater(q, x, g(x) + h * (0.012 + z * 0.09), U * (0.008 + z * 0.045));
        }
      });
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      const { r, U } = s,
        x = w * (w > h ? 0.62 : 0.52) - E.px * 7,
        y = h * 0.38 - E.py * 3 + Math.sin(t * 0.2) * 3;
      put(c, s.sky, 0, 0);
      lput(c, s.nb, E, 2);
      drawStars(c, s.st, t, E.hi);
      /* падающая звезда */
      const k = (t % 7) / 0.9,
        n = Math.floor(t / 7);
      if (k < 1) {
        const X = w * (0.1 + ((n * 0.37) % 0.6)) + k * w * 0.22,
          Y = h * (0.06 + ((n * 0.23) % 0.25)) + k * h * 0.13;
        c.globalAlpha = Math.sin(k * Math.PI);
        c.strokeStyle = hlin(c, X - w * 0.1, X, [[0, 'rgba(255,255,255,0)'], [1, '#ffffff']]);
        c.lineWidth = 2;
        poly(c, [[X - w * 0.1, Y - h * 0.06], [X, Y]]);
        c.stroke();
        c.globalAlpha = 1;
      }
      glow(c, x, y, r * 2.4, 'rgba(255,170,150,.55)', 0.35 + E.b * 0.4);
      put(c, s.rg[0], x - r * 2.5, y - r * 2.5);
      put(c, s.pl, x - r - 2, y - r - 2);
      put(c, s.rg[1], x - r * 2.5, y - r * 2.5);
      const a = t * 0.05 + 2.6;
      put(c, s.m1, x + Math.cos(a) * r * 2.7 - U * 0.04, y - r * 0.3 + Math.sin(a) * r * 0.7 - U * 0.04);
      put(c, s.m2, w * 0.13 - E.px * 5, h * 0.2);
      lput(c, s.far, E, 11);
      blob(c, w * 0.5, h * 0.88, w * 0.7, h * 0.05, 'rgba(210,130,230,.7)', 0.35 + E.b * 0.2);
      lput(c, s.near, E, 22);
    }
  };

  /* ---------- лес: бамбук ---------- */
  SC.bamboo = {
    fx: { bloom: 0.12, vig: 0.55 },
    init(w, h, rnd) {
      const U = Math.min(h, w * 1.05),
        s = {};
      s.sky = daySky(w, h, h, [
        [0, '#f2f7c0'],
        [0.35, '#b4d987'],
        [0.75, '#4f9460'],
        [1, '#1d5440']
      ]);
      const row = (n, wd, c0, c1, c2, leaf, edge) =>
        wide(w, h, q => {
          for (let i = 0; i < n; i++) {
            const u = (i + 0.1 + rnd() * 0.8) / n,
              x = edge ? (u < 0.5 ? u * 0.5 : 0.75 + (u - 0.5) * 0.52) * w : u * (w + 60) - 30,
              a = U * wd * (0.7 + rnd() * 0.6),
              lean = (rnd() - 0.5) * U * 0.09,
              seg = a * (4.5 + rnd() * 2.5);
            for (let y = h * 1.02 + rnd() * seg; y > -seg; y -= seg) {
              const X = x + lean * (1 - y / h);
              q.fillStyle = hlin(q, X - a / 2, X + a / 2, [[0, c1], [0.3, c0], [0.55, c1], [1, c2]]);
              q.fillRect(X - a / 2, y - seg, a, seg - a * 0.08);
              q.fillStyle = c0;
              q.fillRect(X - a * 0.57, y - a * 0.17, a * 1.14, a * 0.11);
              q.fillStyle = c2;
              q.fillRect(X - a * 0.57, y - a * 0.07, a * 1.14, a * 0.09);
              /* веточка с узкими листьями */
              if (y < h * 0.62 && rnd() < 0.62) {
                const d = rnd() < 0.5 ? -1 : 1;
                for (let j = 0; j < 7; j++) {
                  const L = a * (2 + rnd() * 2.2) * (edge ? 0.8 : 1),
                    an = d * (0.1 + rnd() * 0.5) + (d < 0 ? Math.PI : 0) + d * 0.35,
                    bx = X + d * a * (0.6 + j * 0.42),
                    by = y - a * 0.1 - j * a * 0.22 + rnd() * a * 0.4;
                  q.save();
                  q.translate(bx, by);
                  q.rotate(an);
                  q.fillStyle = leaf[(rnd() * leaf.length) | 0];
                  q.beginPath();
                  q.moveTo(0, 0);
                  q.quadraticCurveTo(L * 0.4, -L * 0.13, L, 0);
                  q.quadraticCurveTo(L * 0.4, L * 0.11, 0, 0);
                  q.fill();
                  q.restore();
                }
              }
            }
          }
        });
      const K = w / U;
      s.R = [
        row(Math.round(38 * K), 0.014, '#b9d98c', '#9cc67c', '#86b472', ['#a8cf80', '#94c074']),
        row(Math.round(20 * K), 0.026, '#94c768', '#69a552', '#437f45', ['#7db85c', '#5d9c4c', '#94c768']),
        row(Math.round(9 * K), 0.044, '#7cba4c', '#3f8338', '#1c5230', ['#5aa23e', '#3c8236', '#83c050']),
        row(6, 0.085, '#3f7f38', '#1d4f2a', '#0a2a1a', ['#2f6e33', '#1c5029', '#43883a'], 1)
      ];
      s.g = wide(w, h, q => {
        const g = hills(q, w, h, 0.99, 0.07, rnd, [[0, '#2f6a34'], [1, '#0a2416']], u => 0.3 + 1.2 * Math.abs(u - 0.5), 0.2);
        for (let i = 0; i < w; i++) {
          const x = rnd() * w,
            y = g(x) + rnd() * h * 0.05,
            l = U * (0.015 + rnd() * 0.04);
          q.strokeStyle = ['#4d9440', '#2c6a30', '#74b24c'][i % 3];
          q.lineWidth = 1.4;
          q.beginPath();
          q.moveTo(x, y);
          q.quadraticCurveTo(x, y - l * 0.6, x + (rnd() - 0.5) * l * 1.2, y - l);
          q.stroke();
        }
      });
      s.F = [...Array(Math.round(cl(w / 40, 16, 40)))].map(() => ({ x: R(0, w), y: R(0, h), s: R(4, 10), v: R(14, 32), p: R(0, TAU) }));
      s.D = [...Array(40)].map(() => [R(0, w), R(0.2, 0.95) * h, R(0, TAU), R(0.5, 1.4)]);
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      const lx = w * 0.45;
      put(c, s.sky, 0, 0);
      glow(c, lx, h * 0.22, h * 0.7, 'rgba(255,255,214,.95)', 0.75 + E.b * 0.25);
      s.R.forEach((l, i) => {
        if (i === 3) lput(c, s.g, E, 20);
        sway(c, l, -OX - E.px * (4 + i * 8), 0, w / 2, h * 1.1, Math.sin(t * 0.35 + i * 1.3) * 0.005 * (i + 1) * 0.6);
        if (i === 3) return;
        fog(c, w, h * (0.72 + i * 0.09), h * 0.12, 'rgba(236,250,196,.7)', i % 2 ? -t : t, 0.3 - i * 0.07, 6);
        if (i === 1) {
          c.globalCompositeOperation = 'lighter';
          for (let k = 0; k < 7; k++) {
            const x = w * (0.02 + k * 0.17) + Math.sin(t * 0.13 + k) * 14,
              a = w * (0.012 + 0.01 * (k % 3));
            c.fillStyle = lin(c, 0, h * 0.95, [[0, 'rgba(255,255,200,.45)'], [1, 'rgba(230,255,170,0)']]);
            c.globalAlpha = 0.32 + 0.2 * Math.sin(t * 0.4 + k * 1.9) + E.m * 0.25;
            poly(c, [[x - a, -5], [x + a, -5], [x + a * 3 + h * 0.25, h], [x - a * 2 + h * 0.25, h]]);
            c.fill();
          }
          c.globalAlpha = 1;
          c.globalCompositeOperation = 'source-over';
        }
      });
      /* падающие листья и пыльца */
      for (const f of s.F) {
        f.y += f.v * E.dt;
        f.x += Math.sin(t * 0.9 + f.p) * 16 * E.dt;
        if (f.y > h + 12) {
          f.y = -12;
          f.x = R(0, w);
        }
        c.save();
        c.translate(f.x - E.px * 24, f.y);
        c.rotate(Math.sin(t * 1.1 + f.p) * 0.9 + 0.6);
        c.fillStyle = f.s > 7 ? '#b9d858' : '#86b84a';
        c.beginPath();
        c.ellipse(0, 0, f.s, f.s * 0.2 * (0.4 + 0.6 * Math.abs(Math.cos(t * 1.6 + f.p))), 0, 0, TAU);
        c.fill();
        c.restore();
      }
      for (const [x, y, p, z] of s.D) glow(c, x + Math.sin(t * 0.3 + p) * 20, y + Math.cos(t * 0.24 + p) * 14, 4 * z, 'rgba(255,255,205,.95)', 0.3 + 0.5 * Math.max(0, Math.sin(t * z + p)) + E.hi * 0.3);
    }
  };

  /* ---------- лес: золотая осень ---------- */
  SC.autumnwood = {
    fx: { bloom: 0.12, vig: 0.5 },
    init(w, h, rnd) {
      const U = Math.min(h, w * 1.05),
        wl = h * 0.8,
        s = { wl };
      s.sky = daySky(w, h, wl, [
        [0, '#7fb2d8'],
        [0.5, '#f4d9a4'],
        [1, '#ffe9b8']
      ]);
      /* дерево: ствол и шапка из мазков листвы */
      const tree = (q, x, y, S, pal, bark) => {
        q.strokeStyle = bark;
        q.lineCap = 'round';
        const top = y - S * 0.62;
        q.lineWidth = S * 0.05;
        poly(q, [[x, y + 4], [x + S * 0.015, top]]);
        q.stroke();
        q.lineWidth = S * 0.022;
        for (const [a, b] of [[-0.2, 0.42], [0.19, 0.48], [-0.13, 0.58], [0.13, 0.62]]) {
          poly(q, [[x, y - S * (b - 0.14)], [x + a * S, y - S * (b + 0.08)]]);
          q.stroke();
        }
        if (bark === '#e9e4da') {
          q.fillStyle = '#3a332e';
          for (let i = 0; i < 9; i++) q.fillRect(x - S * 0.022 + rnd() * S * 0.02, y - S * (0.04 + rnd() * 0.45), S * 0.022, S * 0.008);
        }
        for (let k = 0; k < 3; k++)
          for (let i = 0; i < 120; i++) {
            const a = rnd() * TAU,
              r = Math.sqrt(rnd()),
              dx = Math.cos(a) * r * 0.3,
              dy = Math.sin(a) * r * 0.32,
              e = S * (0.012 + rnd() * 0.018);
            q.fillStyle = pal[Math.min(pal.length - 1, Math.max(0, Math.round(k + (dx + -dy) * 2.4 + rnd() - 0.5)))];
            q.globalAlpha = 0.85;
            q.beginPath();
            q.ellipse(x + dx * S * (1 - k * 0.08) + k * S * 0.02, y - S * 0.68 + dy * S * (1 - k * 0.08) - k * S * 0.02, e * 1.2, e * 0.8, a, 0, TAU);
            q.fill();
          }
        q.globalAlpha = 1;
      };
      const RED = ['#7c1f18', '#b5331f', '#e0562a', '#ff8a45'],
        ORG = ['#99460f', '#d06f1a', '#f09a2c', '#ffc65c'],
        GLD = ['#9a7414', '#d2a322', '#f2ca3c', '#ffe887'];
      s.far = wide(w, h, q => {
        hills(q, w, h, 0.79, 0.3, rnd, [[0, '#8fa3bd'], [1, '#d8c7ae']]);
        const g = hills(q, w, h, 0.8, 0.14, rnd, [[0, '#c98a4a'], [1, '#e2b062']]);
        for (let i = 0; i < 260; i++) {
          const x = rnd() * (w + 60) - 30;
          glow(q, x, g(x) + rnd() * h * 0.08, U * (0.014 + rnd() * 0.014), ['rgba(206,92,40,.95)', 'rgba(238,160,58,.95)', 'rgba(170,64,36,.95)', 'rgba(245,205,92,.95)'][i % 4], 0.9);
        }
      });
      s.mid = wide(w, h, q => {
        const g = hills(q, w, h, 0.815, 0.03, rnd, [[0, '#b87a32'], [1, '#8a4f22']], null, 0.2),
          n = Math.round((w / U) * 9);
        for (let i = 0; i < n; i++) {
          const x = w * ((i + 0.15 + rnd() * 0.7) / n);
          tree(q, x, g(x) + 3, U * (0.24 + rnd() * 0.14), [RED, ORG, GLD][(rnd() * 3) | 0], i % 3 ? '#4a2c1e' : '#e9e4da');
        }
      });
      s.near = wide(w, h, q => {
        const g = hills(q, w, h, 1.01, 0.18, rnd, [[0, '#a8642a'], [1, '#4a2414']], u => 0.1 + 1.6 * Math.abs(u - 0.5) ** 1.3, 0.2);
        for (const [x, k, p, b] of [[0.04, 0.85, ORG, '#38201a'], [0.17, 0.6, GLD, '#e9e4da'], [0.86, 0.62, RED, '#38201a'], [0.98, 0.9, GLD, '#e9e4da']]) tree(q, x * w, g(x * w) + 8, U * k, p, b);
        for (let i = 0; i < w * 1.3; i++) {
          const x = rnd() * w,
            y = g(x) + rnd() * h * 0.08;
          q.fillStyle = [...RED, ...ORG, ...GLD][(rnd() * 12) | 0];
          q.beginPath();
          q.ellipse(x, y, U * 0.006, U * 0.003, rnd() * 3, 0, TAU);
          q.fill();
        }
      });
      s.F = [...Array(Math.round(cl(w / 20, 30, 74)))].map((_, i) => ({ x: R(0, w), y: R(0, h), s: R(3, 7.5), v: R(18, 44), p: R(0, TAU), c: ['#e0562a', '#f09a2c', '#ffc65c', '#b5331f', '#f2ca3c'][i % 5] }));
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      put(c, s.sky, 0, 0);
      glow(c, w * 0.52, h * 0.42, h * 0.7, 'rgba(255,240,190,.95)', 0.7 + E.b * 0.25);
      lput(c, s.far, E, 6);
      fog(c, w, h * 0.74, h * 0.07, 'rgba(255,236,196,.8)', t, 0.34, 6);
      lput(c, s.mid, E, 12);
      reflect(c, w, h, s.wl, 0.85, t * 0.5, 2.6);
      c.fillStyle = lin(c, s.wl, h, [[0, 'rgba(255,214,150,.2)'], [1, 'rgba(50,44,70,.6)']]);
      c.fillRect(0, s.wl, w, h - s.wl);
      lput(c, s.near, E, 24);
      for (const f of s.F) {
        f.y += f.v * E.dt;
        f.x += (Math.sin(t * 0.8 + f.p) * 22 - 9 - E.beat * 40) * E.dt;
        if (f.y > h + 12) {
          f.y = -12;
          f.x = R(0, w * 1.1);
        }
        c.save();
        c.translate(f.x - E.px * f.s * 5, f.y);
        c.rotate(t * 0.7 + f.p);
        c.scale(1, 0.3 + 0.7 * Math.abs(Math.sin(t * 1.5 + f.p)));
        c.fillStyle = f.c;
        c.beginPath();
        c.moveTo(-f.s, 0);
        c.quadraticCurveTo(-f.s * 0.2, -f.s * 0.9, f.s, 0);
        c.quadraticCurveTo(-f.s * 0.2, f.s * 0.9, -f.s, 0);
        c.fill();
        c.restore();
      }
    }
  };

  /* ---------- Voxelify: неоновый эквалайзер ---------- */
  SC.equalizer = {
    fx: { bloom: 0.26, vig: 0.55 },
    init(w, h, rnd) {
      const n = Math.round(cl(w / 26, 18, 56)),
        s = { n, V: Array(n).fill(0.2), T: Array(n).fill(0.2), wl: h * 0.74, P: [...Array(n)].map(() => rnd() * TAU) };
      s.sky = daySky(w, h, s.wl, [
        [0, '#07030f'],
        [0.6, '#1c0a38'],
        [1, '#4a1668']
      ]);
      s.st = mkStars(cl((w * h) / 7000, 50, 220), w, h, 0.6, rnd);
      s.D = [...Array(46)].map(() => [R(0, w), R(0, h), R(0, TAU), R(0.5, 1.6)]);
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      const { n, wl } = s,
        cx = w / 2 - E.px * 5,
        cy = h * 0.4,
        r = Math.min(h, w) * (0.2 + E.b * 0.025);
      put(c, s.sky, 0, 0);
      drawStars(c, s.st, t, E.hi);
      /* пластинка-солнце за столбиками */
      glow(c, cx, cy, r * 2.8, 'rgba(190,80,255,.7)', 0.45 + E.b * 0.45);
      c.fillStyle = '#0c0518';
      c.beginPath();
      c.arc(cx, cy, r, 0, TAU);
      c.fill();
      c.lineWidth = 1;
      for (let i = 0; i < 16; i++) {
        c.strokeStyle = `rgba(200,140,255,${0.1 + 0.1 * (i % 3)})`;
        c.beginPath();
        c.arc(cx, cy, r * (0.42 + i * 0.035), 0, TAU);
        c.stroke();
      }
      /* блик бежит по кругу */
      for (const a of [t * 0.6, t * 0.6 + Math.PI]) {
        c.fillStyle = 'rgba(235,200,255,.13)';
        c.beginPath();
        c.moveTo(cx, cy);
        c.arc(cx, cy, r, a - 0.22, a + 0.22);
        c.fill();
      }
      c.fillStyle = hlin(c, cx - r * 0.36, cx + r * 0.36, [[0, '#ff4fd0'], [1, '#6ae0ff']]);
      c.beginPath();
      c.arc(cx, cy, r * 0.36, 0, TAU);
      c.fill();
      c.fillStyle = '#0c0518';
      c.beginPath();
      c.arc(cx, cy, r * 0.06, 0, TAU);
      c.fill();
      c.strokeStyle = 'rgba(255,120,230,.9)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(cx, cy, r, 0, TAU);
      c.stroke();
      /* столбики: в тишине дышат сами, с музыкой прыгают от баса к верхам */
      const st = (w + 40) / n,
        bw = st * 0.66,
        seg = Math.max(5, h * 0.016);
      for (let i = 0; i < n; i++) {
        const u = Math.abs(i / (n - 1) - 0.5) * 2,
          idle = 0.24 + 0.15 * Math.sin(t * 1.3 + i * 0.55) + 0.11 * Math.sin(t * 2.1 - i * 0.9 + s.P[i]),
          mus = (E.b * (1 - u) * 1.1 + E.m * (1 - Math.abs(u - 0.5) * 1.6) + E.hi * u) * (0.6 + 0.4 * Math.sin(t * 7 + s.P[i] * 5)),
          v = cl(idle * (1 - u * 0.35) + Math.max(0, mus) * 0.75, 0.05, 1);
        s.V[i] += (v - s.V[i]) * Math.min(1, E.dt * (v > s.V[i] ? 14 : 5));
        s.T[i] = Math.max(s.V[i], s.T[i] - E.dt * 0.25);
        const x = -20 + i * st + (st - bw) / 2 - E.px * 14,
          m = Math.round((s.V[i] * h * 0.5) / seg),
          hue = 318 - (i / n) * 130;
        for (let j = 0; j < m; j++) {
          c.fillStyle = `hsl(${hue + j * 1.5},100%,${54 + (j / Math.max(1, m)) * 20}%)`;
          c.fillRect(x, wl - (j + 1) * seg + 1.5, bw, seg - 3);
        }
        c.fillStyle = '#fff';
        c.fillRect(x, wl - Math.ceil((s.T[i] * h * 0.5) / seg) * seg - seg * 0.5, bw, 2);
      }
      reflect(c, w, h, wl, 0.7, t * 0.6, 3);
      c.fillStyle = lin(c, wl, h, [[0, 'rgba(120,30,170,.15)'], [1, 'rgba(8,2,18,.88)']]);
      c.fillRect(0, wl, w, h - wl);
      blob(c, w / 2, wl, w * 0.6, 3, 'rgba(255,170,250,.95)', 0.8);
      for (const [x, y, p, z] of s.D) glow(c, (((x + t * 7 * z) % w) + w) % w, y + Math.sin(t * 0.5 + p) * 18, 5 * z, z > 1 ? 'rgba(255,120,230,.9)' : 'rgba(110,225,255,.9)', 0.35 + 0.3 * Math.sin(t * z + p) + E.hi * 0.4);
    }
  };

  /* ---------- Voxelify: пещера кристаллов ---------- */
  SC.crystals = {
    fx: { bloom: 0.24, vig: 0.6 },
    init(w, h, rnd) {
      const U = Math.min(h, w * 1.05),
        wl = h * 0.76,
        s = { wl, L: [] };
      s.sky = daySky(w, h, h * 0.9, [
        [0, '#0a0520'],
        [0.5, '#1e1150'],
        [1, '#3a3a9a']
      ]);
      /* кристалл: шестигранник с двумя светлыми гранями; a — наклон */
      const cr = (q, x, y, S, a, hu, dim) => {
        const k = S * 0.13;
        q.save();
        q.translate(x, y);
        q.rotate(a);
        for (const [P, l0, l1] of [
          [[[-k, 0], [-k * 0.9, -S * 0.78], [0, -S], [-k * 0.2, -S * 0.7], [-k * 0.2, 0]], 60, 30],
          [[[-k * 0.25, 0], [-k * 0.25, -S * 0.7], [0, -S], [k * 0.5, -S * 0.72], [k * 0.5, 0]], 84, 48],
          [[[k * 0.45, 0], [k * 0.45, -S * 0.72], [0, -S], [k * 0.95, -S * 0.8], [k, 0]], 46, 20]
        ]) {
          q.fillStyle = lin(q, -S, 0, [[0, `hsl(${hu},95%,${l0 * dim}%)`], [1, `hsl(${hu + 25},85%,${l1 * dim * 0.8}%)`]]);
          poly(q, P);
          q.fill();
        }
        q.restore();
      };
      const bunch = (q, x, y, S, up, hu, dim, par) => {
        const n = 5 + ((rnd() * 4) | 0);
        for (let i = 0; i < n; i++) {
          const u = (i % 2 ? 1 : -1) * Math.ceil(i / 2) / n;
          cr(q, x + u * S * 0.55, y, S * (1 - Math.abs(u) * 1.1) * (0.7 + rnd() * 0.4), up ? Math.PI - u * 0.9 : u * 1.5, hu + (rnd() - 0.5) * 24, dim);
        }
        s.L.push([x, y + (up ? 1 : -1) * S * 0.4, S * 1.1, hu, rnd() * TAU, par]);
      };
      const H = [285, 190, 320, 210, 262];
      /* каменная стена с дырой посередине: o — насколько широк проход */
      const rock = (q, o, col, edge) => {
        for (const up of [1, 0]) {
          q.fillStyle = lin(q, up ? 0 : h, up ? h * 0.4 : h * 0.6, [[0, col], [1, edge]]);
          q.beginPath();
          q.moveTo(-OX, up ? -5 : h + 5);
          for (let x = -OX; x <= w + OX; x += U * 0.035) {
            const u = Math.abs(x / w - 0.5) * 2,
              k = h * (o + (up ? 0.34 : 0.17) * u ** 2.2 + (rnd() - 0.4) * 0.05);
            q.lineTo(x, up ? k : h - k * 0.8);
          }
          q.lineTo(w + OX, up ? -5 : h + 5);
          q.fill();
        }
      };
      s.a = wide(w, h, q => {
        rock(q, 0.13, '#150d3c', '#2c2470');
        for (let i = 0; i < Math.round((w / U) * 7); i++) bunch(q, rnd() * w, i % 3 ? h * 0.78 : h * (0.12 + rnd() * 0.04), U * (0.08 + rnd() * 0.08), !(i % 3), H[i % 5], 0.75, 7);
      });
      s.b = wide(w, h, q => {
        rock(q, 0.05, '#0c0726', '#1a1248');
        for (const [x, y, k, up, i] of [[0.1, 0.84, 0.32, 0, 0], [0.27, 0.9, 0.18, 0, 1], [0.76, 0.9, 0.2, 0, 2], [0.92, 0.84, 0.36, 0, 3], [0.16, 0.18, 0.2, 1, 3], [0.84, 0.17, 0.22, 1, 0], [0.55, 0.05, 0.14, 1, 4]]) bunch(q, x * w, y * h, U * k, up, H[i], 1, 18);
      });
      s.d = wide(w, h, q => {
        rock(q, -0.05, '#05030f', '#0b0620');
        for (const [x, y, k, up, i] of [[-0.01, 1.0, 0.34, 0, 2], [1.0, 1.02, 0.3, 0, 1]]) bunch(q, x * w, y * h, U * k, up, H[i], 0.7, 30);
      });
      s.D = [...Array(60)].map(() => [R(0, w), R(0, h), R(0, TAU), R(0.4, 1.5)]);
      s.drop = [...Array(6)].map((_, i) => [w * (0.25 + 0.1 * i + rnd() * 0.05), rnd() * 6, 0.35 + rnd() * 0.5]);
      return s;
    },
    scDraw(c, w, h, t, s, E) {
      const lit = par => {
        c.globalCompositeOperation = 'lighter';
        for (const [x, y, r, hu, p, q] of s.L)
          if (q === par) glow(c, x - E.px * q, y - E.py * q * 0.25, r * 1.5, `hsla(${hu},100%,65%,.8)`, 0.24 + 0.12 * Math.sin(t * 0.7 + p) + E.b * 0.4);
        c.globalCompositeOperation = 'source-over';
      };
      put(c, s.sky, 0, 0);
      glow(c, w * 0.5, h * 0.5, h * 0.6, 'rgba(110,150,255,.75)', 0.55 + E.b * 0.35);
      lput(c, s.a, E, 7);
      lit(7);
      reflect(c, w, h, s.wl, 0.85, t * 0.4, 2.2);
      c.fillStyle = lin(c, s.wl, h, [[0, 'rgba(90,120,255,.16)'], [1, 'rgba(8,4,40,.7)']]);
      c.fillRect(0, s.wl, w, h - s.wl);
      /* капли падают с потолка, по воде идут круги */
      for (const [x, p, z] of s.drop) {
        const k = ((t * 0.5 + p) % 6) / 0.5,
          y = s.wl + (h - s.wl) * z * 0.6;
        if (k < 1) glow(c, x, h * 0.1 + (y - h * 0.1) * k * k, 3, '#cfe4ff', 0.9);
        else if (k < 5) {
          c.strokeStyle = `rgba(190,215,255,${(0.5 * (1 - (k - 1) / 4)).toFixed(2)})`;
          c.lineWidth = 1.2;
          c.beginPath();
          c.ellipse(x, y, (k - 1) * h * 0.022, (k - 1) * h * 0.005, 0, 0, TAU);
          c.stroke();
        }
      }
      lput(c, s.b, E, 18);
      lit(18);
      for (const [x, y, p, z] of s.D) glow(c, x + Math.sin(t * 0.3 + p) * 24 - E.px * 14, (((y - t * 8 * z) % h) + h) % h, 4 * z, z > 1 ? 'rgba(255,170,255,.95)' : 'rgba(140,220,255,.95)', 0.3 + 0.5 * Math.max(0, Math.sin(t * z + p)) + E.hi * 0.4);
      lput(c, s.d, E, 30);
      lit(30);
    }
  };
}
