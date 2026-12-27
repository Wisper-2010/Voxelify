/* ─── Подробные сцены и ночная поездка ─── */
/* ================= #Подробные сцены. Неподвижное рисуется один раз в слои, каждый кадр — только движущееся. Здесь лишь объявления function и var: сохранённый фон запускается раньше, чем выполнится эта часть ================= */
var VXS;
function vxsHas(n) {
  return /^(fire|water|rain|snow|forest|space|aurora|sakura|matrix|lava)$/.test(n);
}
function vxsInit() {
  if (!VXS) VXS = { p: new Uint8Array(512), sp: {}, tx: {} };
  else return;
  const R = drvRnd(99),
    a = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = (R() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  for (let i = 0; i < 512; i++) VXS.p[i] = a[i & 255];
}
function vxsN(x, y) {
  const X = Math.floor(x),
    Y = Math.floor(y),
    fx = x - X,
    fy = y - Y,
    u = fx * fx * (3 - 2 * fx),
    v = fy * fy * (3 - 2 * fy),
    p = VXS.p,
    h = (i, j) => p[(p[i & 255] + j) & 255] / 255,
    a = h(X, Y),
    b = h(X + 1, Y),
    c = h(X, Y + 1),
    d = h(X + 1, Y + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function vxsF(x, y, o) {
  let s = 0,
    a = 0.5,
    n = 0;
  for (let i = 0; i < o; i++) {
    s += a * vxsN(x, y);
    n += a;
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 5.7;
    a *= 0.5;
  }
  return s / n;
}
function vxsR(x, y, o) {
  let s = 0,
    a = 0.5,
    n = 0;
  for (let i = 0; i < o; i++) {
    s += a * (1 - Math.abs(vxsN(x, y) * 2 - 1));
    n += a;
    x = x * 2.07 + 9.2;
    y = y * 2.07 + 3.3;
    a *= 0.5;
  }
  return s / n;
}
function vxsH(h, s, l, a) {
  return `hsla(${((h % 360) + 360) % 360} ${s}% ${l}% / ${a == null ? 1 : a})`;
}
function vxsC(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}
function vxsT0(c) {
  return c[0] === '#'
    ? (c.length === 4 ? '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c.slice(0, 7)) + '00'
    : c.startsWith('hsla')
      ? c.replace(/\/[^)]*\)/, '/ 0)')
      : c.startsWith('rgba')
        ? c.replace(/,[^,]*\)$/, ',0)')
        : 'rgba(0,0,0,0)';
}
function vxsV(x, y0, y1, st) {
  const g = x.createLinearGradient(0, y0, 0, y1);
  st.forEach(([p, c], i) => g.addColorStop(p, c === 'rgba(0,0,0,0)' ? vxsT0((st[i + 1] || st[i - 1])[1]) : c));
  return g;
}
function vxsG(x, cx, cy, r, c, a) {
  if (r <= 0) return;
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, c);
  g.addColorStop(1, vxsT0(c));
  const o = x.globalAlpha;
  x.globalAlpha = o * (a == null ? 1 : a);
  x.fillStyle = g;
  x.fillRect(cx - r, cy - r, r * 2, r * 2);
  x.globalAlpha = o;
}
/* нарисованный слой, обновляется только при смене размера или цвета */
function vxsL(S, k, f) {
  const e = S.L[k];
  if (e && e.hk === S.hk && e.W === S.W && e.H === S.H && e.q === S.q) return e.c;
  const c = vxsC(S.W * S.q, S.H * S.q),
    g = c.getContext('2d');
  g.setTransform(S.q, 0, 0, S.q, 0, 0);
  f(g);
  S.L[k] = { c, hk: S.hk, W: S.W, H: S.H, q: S.q };
  return c;
}
function vxsP(S, x, k, f) {
  x.drawImage(vxsL(S, k, f), 0, 0, S.W, S.H);
}
/* маленькая текстура по точкам: f(u,v) → [r,g,b,a] */
function vxsT(k, w, h, f) {
  if (VXS.tx[k]) return VXS.tx[k];
  const ks = Object.keys(VXS.tx);
  if (ks.length > 14) delete VXS.tx[ks[0]];
  const c = vxsC(w, h),
    g = c.getContext('2d'),
    im = g.createImageData(w, h),
    d = im.data;
  for (let y = 0, o = 0; y < h; y++)
    for (let x = 0; x < w; x++, o += 4) {
      const r = f(x / w, y / h);
      d[o] = r[0];
      d[o + 1] = r[1];
      d[o + 2] = r[2];
      d[o + 3] = r[3];
    }
  g.putImageData(im, 0, 0);
  return (VXS.tx[k] = c);
}
function vxsStars(x, W, H, n, seed, hue) {
  const R = drvRnd(seed);
  for (let i = 0; i < n; i++) {
    const X = R() * W,
      Y = R() * H,
      m = R(),
      r = 0.35 + m * m * m * 1.3;
    x.fillStyle = vxsH(hue + (R() - 0.5) * 120, m > 0.8 ? 70 : 25, 86 + R() * 12, 0.25 + R() * 0.7);
    x.beginPath();
    x.arc(X, Y, r, 0, 7);
    x.fill();
    if (m > 0.975) {
      vxsG(x, X, Y, r * 6, vxsH(hue + R() * 40, 70, 85), 0.35);
      x.globalAlpha = 0.5;
      x.fillRect(X - r * 6, Y - 0.25, r * 12, 0.5);
      x.fillRect(X - 0.25, Y - r * 6, 0.5, r * 12);
      x.globalAlpha = 1;
    }
  }
}
function vxsTw(x, S, n, h0, hue) {
  for (let i = 0; i < n; i++) {
    const a = Math.pow(Math.abs(Math.sin(S.ts * (0.4 + (i % 7) * 0.13) + i * 2.1)), 3);
    x.globalAlpha = a * 0.9;
    x.fillStyle = vxsH(hue, 40, 96);
    const r = 0.7 + (i % 5) * 0.22;
    x.beginPath();
    x.arc((i * 97.31 * 7) % S.W, (i * 61.7 * 13) % (S.H * h0), r, 0, 7);
    x.fill();
  }
  x.globalAlpha = 1;
}
/* луна с морями и кратерами */
function vxsMoon(x, S, cx, cy, r, hue, k) {
  vxsG(x, cx, cy, r * 5, vxsH(hue, 80, 75), 0.28);
  vxsG(x, cx, cy, r * 2.2, vxsH(hue, 70, 88), 0.4);
  const t = vxsT('moon', 160, 160, (u, v) => {
    const a = u * 2 - 1,
      b = v * 2 - 1,
      d = a * a + b * b;
    if (d > 1) return [0, 0, 0, 0];
    const z = Math.sqrt(1 - d),
      n = vxsF((a * 2.3) / (0.6 + z * 0.4) + 5, (b * 2.3) / (0.6 + z * 0.4) + 9, 5),
      sea = Math.max(0, Math.min(1, (n - 0.5) * 6)),
      cr = vxsR(a * 6 + 3, b * 6 + 1, 3),
      L = (0.8 + 0.2 * z) * (1 - sea * 0.3) * (0.88 + cr * 0.16);
    return [248 * L, 244 * L, 236 * L, 255 * Math.min(1, (1 - Math.sqrt(d)) * 45)];
  });
  x.drawImage(t, cx - r, cy - r, r * 2, r * 2);
  x.globalAlpha = 0.16;
  x.fillStyle = vxsH(hue, 80, 60);
  x.beginPath();
  x.arc(cx, cy, r, 0, 7);
  x.fill();
  x.globalAlpha = 1;
}
/* горы: каждый блок затенён шумом хребта и светлой стороной, снег лежит высоко */
function vxsMount(x, S, yb, hh, seed, o) {
  const W = S.W,
    n = 256,
    R = drvRnd(seed);
  let p = [0.3 + R() * 0.3, 0.3 + R() * 0.3];
  for (let s = 0; s < 8; s++) {
    const q = [];
    for (let i = 0; i < p.length - 1; i++) q.push(p[i], (p[i] + p[i + 1]) / 2 + (R() - 0.5) * o.rough * Math.pow(0.54, s));
    q.push(p[p.length - 1]);
    p = q;
  }
  const hAt = X => {
      const u = Math.max(0, Math.min(n - 0.001, (X / W) * n)),
        i = u | 0;
      return Math.max(0.03, p[i] + (p[i + 1] - p[i]) * (u - i)) * (o.env ? o.env(X / W) : 1);
    },
    st = Math.max(1.6, W / 760);
  for (let X = 0; X < W; X += st) {
    const h = hAt(X) * hh,
      top = yb - h,
      sl = ((hAt(X + st * 3) - hAt(X - st * 3)) * hh) / (st * 6);
    for (let Y = top; Y < yb; Y += st * 1.5) {
      const d = (Y - top) / hh,
        rg = vxsR(((X / W) * S.W) / 90 + seed, Y / 55 + d * 1.5, 4),
        rg2 = vxsR((((X + 3) / W) * S.W) / 90 + seed, Y / 55 + d * 1.5, 4),
        lit = Math.max(0, Math.min(1, 0.5 + (rg2 - rg) * 9 - sl * 0.55 * o.dir)),
        sn = (yb - Y) / hh > o.snow - 0.2 + vxsF(X / 26 + seed, Y / 20, 4) * 0.42 - rg * 0.16,
        c = sn ? o.sn : o.rk;
      x.fillStyle = vxsH(c[0], c[1], c[2] + lit * c[3] + (1 - Math.min(1, ((yb - Y) / hh) * 1.6)) * (o.haze || 0));
      x.fillRect(X, Y, st + 0.6, st * 1.5 + 0.6);
    }
  }
  return hAt;
}
/* хвойные деревья с отдельными ветками */
function vxsPine(i, snow) {
  const k = 'pine' + i + (snow ? 's' : '');
  if (VXS.sp[k]) return VXS.sp[k];
  const R = drvRnd(i * 31 + 7),
    c = vxsC(200, 380),
    x = c.getContext('2d'),
    cx = 100;
  x.lineCap = 'round';
  x.fillStyle = '#161b20';
  x.beginPath();
  x.moveTo(cx - 0.5, 10);
  x.lineTo(cx - 4, 378);
  x.lineTo(cx + 4, 378);
  x.lineTo(cx + 0.5, 10);
  x.fill();
  const N = 40 + i * 3;
  for (let b = 0; b < N; b++) {
    const p = b / N,
      y = 12 + Math.pow(p, 1.08) * 346,
      len = (5 + p * 80) * (0.66 + R() * 0.5) * (1 - (0.2 * Math.max(0, p - 0.86)) / 0.14);
    for (const sd of [-1, 1]) {
      const ex = cx + sd * len,
        ey = y + len * (0.26 + 0.14 * R()),
        my = y + len * 0.02,
        n = Math.max(4, (len / 3.1) | 0);
      for (let j = 1; j <= n; j++) {
        const u = j / n,
          X = cx + (ex - cx) * u,
          Y = y * (1 - u) * (1 - u) + my * 2 * u * (1 - u) + ey * u * u,
          l = (7 + len * 0.12) * (1 - u * 0.55);
        x.lineWidth = 1.5;
        x.strokeStyle = sd > 0 && R() < 0.45 ? '#46545c' : R() < 0.35 ? '#29323a' : '#141b22';
        x.beginPath();
        x.moveTo(X, Y);
        x.lineTo(X + sd * l * 0.45 + (R() - 0.5) * 3, Y + l * (0.75 + R() * 0.4));
        x.stroke();
        if (snow && R() < 0.62) {
          x.strokeStyle = sd > 0 ? '#f4f8ff' : '#b9c6da';
          x.lineWidth = 2.1;
          x.beginPath();
          x.moveTo(X - sd * 2.4, Y - 0.6);
          x.lineTo(X + sd * 2.8, Y + 0.9);
          x.stroke();
        }
      }
    }
  }
  return (VXS.sp[k] = c);
}
/* деревья с кроной */
function vxsTree(i, hue, kind) {
  const k = 'tree' + i + hue + kind;
  if (VXS.sp[k]) return VXS.sp[k];
  const R = drvRnd(i * 57 + 3),
    c = vxsC(320, 380),
    x = c.getContext('2d'),
    tips = [];
  x.lineCap = 'round';
  const br = (X, Y, a, l, w, d) => {
    const X2 = X + Math.cos(a) * l,
      Y2 = Y + Math.sin(a) * l;
    x.strokeStyle = kind === 'night' ? '#1a1216' : '#2b1c18';
    x.lineWidth = w;
    x.beginPath();
    x.moveTo(X, Y);
    x.quadraticCurveTo((X + X2) / 2 + (R() - 0.5) * l * 0.2, (Y + Y2) / 2, X2, Y2);
    x.stroke();
    if (d >= 3) tips.push([X2, Y2]);
    if (d < 6)
      for (let q = 0; q < (d < 2 ? 3 : 2); q++)
        br(
          X2,
          Y2,
          a + (q - (d < 2 ? 1 : 0.5)) * (0.55 + R() * 0.35) + (R() - 0.5) * 0.3,
          l * (0.68 + R() * 0.14),
          w * 0.62,
          d + 1
        );
  };
  br(160, 378, -Math.PI / 2, 88, 15, 0);
  for (const [X, Y] of tips)
    for (let j = 0; j < 7; j++) {
      const a = R() * 7,
        r = R() * 17,
        px = X + Math.cos(a) * r,
        py = Y + Math.sin(a) * r * 0.8,
        lt = Math.max(0, Math.min(1, 0.5 + (px - 160) / 260 + (190 - py) / 420));
      x.fillStyle = vxsH(
        hue + (R() - 0.5) * 34,
        kind === 'pink' ? 72 : 82,
        (kind === 'night' ? 18 : kind === 'pink' ? 62 : 30) + lt * (kind === 'pink' ? 28 : 30) + R() * 6,
        0.86
      );
      x.beginPath();
      x.ellipse(px, py, 2.2 + R() * 3.3, 1.6 + R() * 2, R() * 3, 0, 7);
      x.fill();
    }
  return (VXS.sp[k] = c);
}
/* ряд деревьев на склоне, подкрашен дымкой по расстоянию */
function vxsRow(S, k, o) {
  return vxsL(S, k, g => {
    const R = drvRnd(o.seed),
      W = S.W;
    if (o.ground) {
      g.beginPath();
      g.moveTo(0, S.H);
      for (let i = 0; i <= W; i += 4) g.lineTo(i, o.y(i));
      g.lineTo(W, S.H);
      g.fillStyle = o.ground;
      g.fill();
    }
    const L = [];
    for (let X = -o.gap; X < W + o.gap; X += o.gap * (0.55 + R() * 0.9)) L.push([X, R(), R(), R()]);
    L.sort((a, b) => a[1] - b[1]);
    for (const [X, a, b, c] of L) {
      if (o.skip && o.skip(X)) continue;
      const im = o.sprite(Math.floor(b * 4) % 4, c),
        h = o.h * (0.62 + a * 0.6),
        w = ((h * im.width) / im.height) * (0.85 + c * 0.3);
      g.save();
      g.translate(X, o.y(X) + h * 0.03);
      if (c > 0.5) g.scale(-1, 1);
      g.drawImage(im, -w / 2, -h, w, h);
      g.restore();
    }
    if (o.tint) {
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = typeof o.tint === 'function' ? o.tint(g) : o.tint;
      g.fillRect(0, 0, W, S.H);
      g.globalCompositeOperation = 'source-over';
    }
  });
}
function vxsFog(x, S, y, hh, col, a, sp, seed) {
  const t = vxsT('fog', 256, 64, (u, v) => {
    const s = Math.sin(u * 6.283),
      c = Math.cos(u * 6.283),
      n = vxsF(c * 1.6 + 3, s * 1.6 + v * 2.5 + 7, 4),
      e = Math.sin(v * 3.1416);
    return [255, 255, 255, Math.max(0, n - 0.32) * 1.9 * e * e * 255];
  });
  const W = S.W * 1.6,
    o = (((S.t * sp + seed * 131) % W) + W) % W;
  x.save();
  x.globalAlpha = a;
  for (let i = -1; i < 2; i++) x.drawImage(t, o + i * W - (W - S.W), y - hh / 2, W + 1, hh);
  x.globalCompositeOperation = 'source-atop';
  x.restore();
}
function vxsVig(x, S, a) {
  x.fillStyle = vxsV(x, S.H * 0.7, S.H, [
    [0, 'rgba(0,0,0,0)'],
    [1, `rgba(0,0,0,${a})`]
  ]);
  x.fillRect(0, S.H * 0.7, S.W, S.H * 0.3);
}
/* #лес */
function vxsForest(x, S) {
  const { W, H, V, h, t, ts, B, pw, fk } = S,
    au = V === 1,
    m = Math.min(W, H),
    sw = B ? 0.2 + pw + fk : 1,
    fh = au ? 24 : h + 20;
  vxsP(S, x, 'sky', g => {
    g.fillStyle = vxsV(
      g,
      0,
      H * 0.85,
      au
        ? [
            [0, vxsH(h - 5, 55, 9)],
            [0.45, vxsH(h + 10, 50, 24)],
            [0.75, vxsH(350, 58, 46)],
            [1, vxsH(32, 88, 64)]
          ]
        : [
            [0, vxsH(h - 10, 60, V === 2 ? 4 : 6)],
            [0.55, vxsH(h + 10, 55, V === 2 ? 10 : 17)],
            [1, vxsH(h + 35, 55, V === 2 ? 20 : 38)]
          ]
    );
    g.fillRect(0, 0, W, H);
    if (!au) vxsStars(g, W, H * 0.55, V === 2 ? 420 : 240, 5, h + 30);
    if (V !== 2) vxsMoon(g, S, W * 0.76, H * 0.22, H * 0.09, h + 40);
    vxsMount(g, S, H * 0.66, H * 0.3, 4, {
      rough: 0.9,
      dir: 1,
      snow: 0.82,
      rk: [fh, 38, au ? 30 : 9, 9],
      sn: [fh, 25, au ? 62 : 30, 10],
      haze: au ? 14 : 10
    });
  });
  if (!au) vxsTw(x, S, 26, 0.45, h + 40);
  if (V !== 2) {
    x.save();
    x.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 8; k++) {
      const a = 1.35 + k * 0.17 + Math.sin(t * 0.12 + k) * 0.03,
        X = W * 0.76,
        Y = H * 0.22,
        L = H * 0.8,
        g = x.createRadialGradient(X, Y, H * 0.1, X, Y, L);
      g.addColorStop(0, vxsH(h + 40, 60, 85, 0.0));
      g.addColorStop(0.35, vxsH(h + 40, 60, 85, (0.035 + 0.02 * Math.sin(t * 0.4 + k * 2)) * (1 + fk * 0.5)));
      g.addColorStop(1, vxsH(h + 40, 60, 85, 0));
      x.fillStyle = g;
      for (const w of [0.05, 0.1, 0.16]) {
        x.beginPath();
        x.moveTo(X, Y);
        x.lineTo(X + Math.cos(a - w / 2) * L, Y + Math.sin(a - w / 2) * L);
        x.lineTo(X + Math.cos(a + w / 2) * L, Y + Math.sin(a + w / 2) * L);
        x.fill();
      }
    }
    x.restore();
  }
  const rows = [
    [0.62, 0.15, 0.012, [fh, au ? 45 : 30, au ? 38 : 21], 0.9],
    [0.69, 0.23, 0.018, [fh, au ? 45 : 32, au ? 28 : 15], 0.82],
    [0.78, 0.34, 0.026, [fh - 5, 45, au ? 18 : 9], 0.66]
  ];
  rows.forEach(([y0, hh, gp, c, tA], i) => {
    const yy = X => H * y0 - Math.sin((X / W) * (4 + i * 1.7) + i * 2) * H * 0.035 - Math.sin((X / W) * 13 + i) * H * 0.008;
    x.save();
    x.translate(Math.sin(t * 0.5 + i) * sw * (i + 1) * 0.5, 0);
    x.drawImage(
      vxsRow(S, 'r' + i, {
        seed: 11 + i,
        y: yy,
        gap: Math.max(9, m * gp * 2.1),
        h: H * hh,
        ground: vxsH(c[0], c[1], c[2] - 2),
        sprite: (k, z) => (au && z > 0.42 ? vxsTree(k, [14, 30, 44, 24][k], 'day') : vxsPine(k)),
        tint: vxsH(c[0], c[1], c[2], au ? tA * 0.55 : tA)
      }),
      0,
      0,
      W,
      H
    );
    x.restore();
    vxsFog(x, S, H * (y0 + 0.06), H * 0.2, '', au ? 0.2 : 0.16, 5 + i * 4, i * 3);
  });
  const gl = vxsL(S, 'front', g => {
    const R = drvRnd(77);
    g.fillStyle = vxsV(g, H * 0.84, H, [
      [0, vxsH(fh, 40, au ? 9 : 5)],
      [1, vxsH(fh, 40, 3)]
    ]);
    g.beginPath();
    g.moveTo(0, H);
    for (let X = 0; X <= W; X += 5) g.lineTo(X, H * 0.875 + Math.sin((X / W) * 5) * H * 0.02);
    g.lineTo(W, H);
    g.fill();
    for (let i = 0; i < W * 0.9; i++) {
      const X = R() * W,
        y = H * 0.885 + Math.sin((X / W) * 5) * H * 0.02 + R() * H * 0.02,
        l = H * (0.012 + R() * 0.035),
        b = (R() - 0.5) * l;
      g.strokeStyle = vxsH(fh + R() * 30, au ? 55 : 35, (au ? 9 : 5) + R() * 10, 0.9);
      g.lineWidth = 0.7 + R();
      g.beginPath();
      g.moveTo(X, y);
      g.quadraticCurveTo(X + b * 0.2, y - l * 0.7, X + b, y - l);
      g.stroke();
    }
    for (let f = 0; f < W / 46; f++) {
      const X = R() * W,
        y = H * 0.9,
        L = H * (0.05 + R() * 0.05);
      for (let k = 0; k < 9; k++) {
        const a = -Math.PI * (0.1 + (0.8 * k) / 8),
          dx = Math.cos(a) * L,
          dy = Math.sin(a) * L * 0.8;
        g.strokeStyle = vxsH(fh + 15, 35, au ? 12 : 8);
        g.lineWidth = 1;
        for (let j = 1; j < 12; j++) {
          const u = j / 12,
            px = X + dx * u,
            py = y + dy * u + u * u * L * 0.45,
            l = L * 0.16 * (1 - u);
          g.beginPath();
          g.moveTo(px - l * 0.7, py - l);
          g.lineTo(px, py);
          g.lineTo(px + l * 0.7, py - l);
          g.stroke();
        }
      }
    }
    if (V === 2)
      for (let k = 0; k < 9; k++) {
        const X = R() * W,
          y = H * (0.9 + R() * 0.03),
          r = m * (0.008 + R() * 0.012);
        g.fillStyle = '#cfe';
        g.fillRect(X - r * 0.18, y - r * 1.6, r * 0.36, r * 1.6);
        g.fillStyle = vxsV(g, y - r * 2.4, y - r * 1.3, [
          [0, vxsH(h + 130, 90, 72)],
          [1, vxsH(h + 110, 80, 38)]
        ]);
        g.beginPath();
        g.ellipse(X, y - r * 1.4, r, r * 0.85, 0, Math.PI, 7);
        g.fill();
      }
  });
  x.drawImage(gl, 0, 0, W, H);
  {
    const ox = W * 0.13,
      oy = H * 0.585,
      u = m * 0.022,
      bl = ts % 6 < 0.14,
      tn = Math.sin(ts * 0.4) * 0.25;
    x.fillStyle = vxsH(fh, 30, 4);
    x.fillRect(ox - u * 4, oy + u * 1.25, u * 9, u * 0.32);
    x.beginPath();
    x.ellipse(ox, oy + u * 0.3, u * 0.95, u * 1.25, 0, 0, 7);
    x.fill();
    x.beginPath();
    x.arc(ox + tn * u, oy - u * 0.65, u * 0.82, 0, 7);
    x.fill();
    for (const s of [-1, 1]) {
      x.beginPath();
      x.moveTo(ox + tn * u + s * u * 0.75, oy - u * 0.85);
      x.lineTo(ox + tn * u + s * u * 0.7, oy - u * 1.7);
      x.lineTo(ox + tn * u + s * u * 0.25, oy - u * 1.25);
      x.fill();
      if (!bl) {
        vxsG(x, ox + tn * u + s * u * 0.32, oy - u * 0.65, u * 0.7, '#ffb52e', 0.5);
        x.fillStyle = '#ffd45c';
        x.beginPath();
        x.arc(ox + tn * u + s * u * 0.32, oy - u * 0.65, u * 0.22, 0, 7);
        x.fill();
        x.fillStyle = '#120a04';
        x.beginPath();
        x.arc(ox + tn * u * 1.2 + s * u * 0.32, oy - u * 0.65, u * 0.1, 0, 7);
        x.fill();
      }
    }
  }
  if (au) {
    for (let i = 0; i < 70; i++) {
      const z = 0.4 + (i % 7) / 9,
        X =
          ((((((i * 0.61803) % 1) * W * 1.1 + Math.sin(t * 0.9 + i) * 30 + t * (14 + (i % 9) * 3) * z) % (W * 1.1)) + W * 1.1) %
            (W * 1.1)) -
          W * 0.05,
        Y =
          ((((((i * i * 0.7548) % 1) * H * 1.08 + t * (22 + (i % 5) * 7) * z) % (H * 1.08)) + H * 1.08) % (H * 1.08)) - H * 0.04,
        r = m * 0.0065 * z;
      x.save();
      x.translate(X, Y);
      x.rotate(t * (1 + (i % 3)) * 0.7 + i);
      x.scale(1, 0.35 + 0.6 * Math.abs(Math.sin(t * 1.7 + i)));
      x.fillStyle = vxsH(12 + (i % 5) * 10, 90, 38 + (i % 4) * 8, 0.92);
      x.beginPath();
      x.moveTo(-r * 1.6, 0);
      x.quadraticCurveTo(0, -r * 1.3, r * 1.6, 0);
      x.quadraticCurveTo(0, r * 1.3, -r * 1.6, 0);
      x.fill();
      x.restore();
    }
  } else {
    x.save();
    x.globalCompositeOperation = 'lighter';
    const n = V === 2 ? 64 : 30;
    for (let i = 0; i < n; i++) {
      const X = W * (0.5 + 0.5 * Math.sin(i * 2.4 + t * 0.07 * (1 + (i % 4)))) + Math.sin(t * 0.6 + i) * m * 0.04,
        Y = H * (0.64 + 0.22 * Math.sin(i * 1.7 + t * 0.11 * (1 + (i % 3)))) + Math.cos(t * 0.8 + i * 2) * m * 0.02,
        a = Math.pow(Math.max(0, Math.sin(t * 1.5 + i * 1.9)), 2) * (B ? Math.min(1, 0.25 + pw + fk * 0.5) : 1),
        r = m * (0.006 + (i % 4) * 0.0022);
      vxsG(x, X, Y, r * 4.2, vxsH(h + 70, 100, 66), a * 0.6);
      x.globalAlpha = a;
      x.fillStyle = vxsH(h + 60, 100, 90);
      x.beginPath();
      x.arc(X, Y, r * 0.32, 0, 7);
      x.fill();
      x.globalAlpha = 1;
    }
    x.restore();
  }
  vxsVig(x, S, 0.5);
}
/* #снег */
function vxsSnow(x, S) {
  const { W, H, V, h, t, ts, B, pw, fk } = S,
    m = Math.min(W, H),
    pet = V === 2,
    gy = X => H * 0.83 + Math.sin((X / W) * 4 + 1) * H * 0.022;
  vxsP(S, x, 'bg', g => {
    g.fillStyle = vxsV(
      g,
      0,
      H * 0.8,
      V === 1
        ? [
            [0, vxsH(h, 22, 30)],
            [1, vxsH(h + 10, 25, 66)]
          ]
        : [
            [0, vxsH(h - 5, 60, 5)],
            [0.5, vxsH(h + 5, 52, 15)],
            [1, vxsH(h + 25, 50, 36)]
          ]
    );
    g.fillRect(0, 0, W, H);
    if (V !== 1) {
      vxsStars(g, W, H * 0.6, 320, 8, h + 20);
      vxsMoon(g, S, W * 0.22, H * 0.24, H * 0.11, h + 20);
    }
    vxsMount(g, S, H * 0.68, H * 0.42, 9, {
      rough: 1,
      dir: -1,
      snow: 0.34,
      rk: [h + 10, 28, V === 1 ? 42 : 12, 12],
      sn: [h + 10, 38, V === 1 ? 70 : 36, 28],
      haze: V === 1 ? 18 : 10,
      env: u => 0.55 + 0.45 * Math.abs(u - 0.4) * 2
    });
    vxsMount(g, S, H * 0.72, H * 0.2, 23, {
      rough: 0.85,
      dir: -1,
      snow: 0.3,
      rk: [h + 12, 26, V === 1 ? 38 : 10, 9],
      sn: [h + 10, 36, V === 1 ? 66 : 32, 24],
      haze: 8
    });
  });
  if (V !== 1) vxsTw(x, S, 22, 0.45, h + 20);
  [
    [0.685, 0.075, 0.011, V === 1 ? 0.75 : 0.62],
    [0.735, 0.13, 0.018, V === 1 ? 0.55 : 0.4],
    [0.79, 0.21, 0.032, V === 1 ? 0.35 : 0.16]
  ].forEach(([y0, hh, gp, ta], i) => {
    const yy = X => H * y0 - Math.sin((X / W) * (3 + i * 1.6) + i * 2) * H * 0.028;
    x.drawImage(
      vxsRow(S, 'r' + i, {
        seed: 31 + i,
        y: yy,
        gap: Math.max(8, m * gp * 2),
        h: H * hh,
        ground: vxsH(h + 10, 32, (V === 1 ? 62 : 24) + i * (V === 1 ? 8 : 13)),
        sprite: k => vxsPine(k, !pet),
        skip: X => i === 2 && Math.abs(X / W - 0.5) < 0.33,
        tint: vxsH(h + 12, 36, V === 1 ? 68 : 24, ta)
      }),
      0,
      0,
      W,
      H
    );
    vxsFog(x, S, H * (y0 + 0.03), H * 0.1, '', V === 1 ? 0.5 : 0.22, 6 + i * 5, i * 2);
  });
  const gr = vxsL(S, 'ground', g => {
    const R = drvRnd(5);
    g.beginPath();
    g.moveTo(0, H);
    for (let X = 0; X <= W; X += 3) g.lineTo(X, gy(X));
    g.lineTo(W, H);
    g.closePath();
    g.fillStyle = vxsV(g, H * 0.8, H, [
      [0, vxsH(h + 5, 42, V === 1 ? 88 : 80)],
      [0.4, vxsH(h + 8, 42, V === 1 ? 78 : 60)],
      [1, vxsH(h + 12, 42, V === 1 ? 60 : 34)]
    ]);
    g.fill();
    g.save();
    g.clip();
    for (let i = 0; i < 60; i++) {
      const X = R() * W,
        y = H * (0.84 + R() * 0.16),
        w = W * (0.05 + R() * 0.14);
      g.globalAlpha = 0.16;
      g.fillStyle = R() < 0.5 ? '#fff' : vxsH(h + 15, 50, 40);
      g.beginPath();
      g.ellipse(X, y, w, H * 0.006 + R() * H * 0.006, 0, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 16; i++) {
      const u = i / 16,
        X = W * 0.5 + Math.sin(u * 3) * W * 0.12 + (i % 2 ? 1 : -1) * m * 0.008,
        y = H * (0.86 + u * 0.14);
      g.fillStyle = vxsH(h + 15, 45, 30, 0.35);
      g.beginPath();
      g.ellipse(X, y, m * 0.006 * (1 + u), m * 0.003 * (1 + u), 0, 0, 7);
      g.fill();
    }
    for (let i = 0; i < W * 0.35; i++) {
      g.fillStyle = `rgba(255,255,255,${R() * 0.8})`;
      g.fillRect(R() * W, H * 0.84 + R() * H * 0.16, 0.9, 0.9);
    }
    g.restore();
  });
  const cab = (hx, s, fl) => {
    const u = m * 0.075 * s,
      yb = gy(hx) + u * 0.18,
      f = 0.82 + 0.18 * Math.sin(ts * 5 + hx) * Math.sin(ts * 3.1);
    x.save();
    x.translate(hx, yb);
    if (fl) x.scale(-1, 1);
    x.fillStyle = vxsV(x, -u, 0, [
      [0, '#4a2c1c'],
      [1, '#27150d']
    ]);
    x.fillRect(-u, -u, u * 2, u);
    x.strokeStyle = '#1a0d07';
    x.lineWidth = Math.max(0.5, u * 0.025);
    for (let k = 1; k < 7; k++) {
      x.beginPath();
      x.moveTo(-u, (-u * k) / 7);
      x.lineTo(u, (-u * k) / 7);
      x.stroke();
    }
    x.fillStyle = '#38211a';
    x.beginPath();
    x.moveTo(-u, -u);
    x.lineTo(0, -u * 1.75);
    x.lineTo(u, -u);
    x.fill();
    x.fillStyle = '#3d2a28';
    x.fillRect(u * 0.42, -u * 1.95, u * 0.26, u * 0.75);
    x.fillStyle = '#fff';
    x.fillRect(u * 0.38, -u * 2, u * 0.34, u * 0.1);
    x.fillStyle = vxsV(x, -u * 1.95, -u * 0.9, [
      [0, '#ffffff'],
      [1, vxsH(h + 10, 45, 76)]
    ]);
    x.beginPath();
    x.moveTo(-u * 1.25, -u * 0.88);
    x.quadraticCurveTo(-u * 0.5, -u * 1.6, 0, -u * 1.95);
    x.quadraticCurveTo(u * 0.5, -u * 1.6, u * 1.25, -u * 0.88);
    x.lineTo(u * 1.15, -u * 0.8);
    x.quadraticCurveTo(u * 0.4, -u * 1.4, 0, -u * 1.7);
    x.quadraticCurveTo(-u * 0.4, -u * 1.4, -u * 1.15, -u * 0.8);
    x.fill();
    x.strokeStyle = '#e8f2ff';
    for (let k = 0; k < 11; k++) {
      x.lineWidth = u * 0.03;
      x.beginPath();
      x.moveTo(-u * 1.1 + k * u * 0.22, -u * 0.86);
      x.lineTo(-u * 1.1 + k * u * 0.22, -u * 0.86 + u * (0.06 + 0.1 * Math.abs(Math.sin(k * 3.7))));
      x.stroke();
    }
    for (const wx of [-0.62, 0.2]) {
      x.fillStyle = vxsV(x, -u * 0.72, -u * 0.3, [
        [0, `rgba(255,236,170,${f})`],
        [1, `rgba(255,170,60,${f})`]
      ]);
      x.fillRect(wx * u, -u * 0.72, u * 0.42, u * 0.42);
      x.strokeStyle = '#23130b';
      x.lineWidth = u * 0.045;
      x.strokeRect(wx * u, -u * 0.72, u * 0.42, u * 0.42);
      x.beginPath();
      x.moveTo(wx * u + u * 0.21, -u * 0.72);
      x.lineTo(wx * u + u * 0.21, -u * 0.3);
      x.moveTo(wx * u, -u * 0.51);
      x.lineTo(wx * u + u * 0.42, -u * 0.51);
      x.stroke();
    }
    x.fillStyle = '#1c0f09';
    x.fillRect(-u * 0.16, -u * 0.56, u * 0.26, u * 0.56);
    x.restore();
    vxsG(x, hx, yb - u * 0.4, u * 2.4, '#ffae4a', 0.3 * f);
    x.save();
    x.globalCompositeOperation = 'lighter';
    x.translate(hx, yb + u * 0.12);
    x.scale(1, 0.22);
    vxsG(x, 0, 0, u * 1.9, '#ffa63f', 0.38 * f);
    x.restore();
    for (let k = 0; k < 9; k++) {
      const q = (ts * 0.16 + k / 9) % 1;
      x.globalAlpha = 0.2 * (1 - q);
      x.fillStyle = vxsH(h, 20, 86);
      x.beginPath();
      x.arc(
        hx + (fl ? -1 : 1) * u * 0.55 + Math.sin(ts * 0.5 + k) * u * 0.15 * q + q * u * 0.7,
        yb - u * 2 - q * u * 2.1,
        u * (0.1 + q * 0.34),
        0,
        7
      );
      x.fill();
    }
    x.globalAlpha = 1;
  };
  x.drawImage(gr, 0, 0, W, H);
  cab(W * 0.1, 1, 0);
  cab(W * 0.9, 0.8, 1);
  if (!pet) {
    const sx = W * 0.5 + W * 0.2 * Math.sin(ts * 0.12),
      u = m * 0.0085,
      sy = gy(sx) + H * 0.02 - Math.abs(Math.sin(ts * 2.6)) * u * 0.8,
      b = (X, Y, r) => {
        const g = x.createRadialGradient(X + r * 0.35, Y - r * 0.4, r * 0.1, X, Y, r);
        g.addColorStop(0, '#fff');
        g.addColorStop(0.6, vxsH(h + 5, 30, 88));
        g.addColorStop(1, vxsH(h + 10, 40, 60));
        x.fillStyle = g;
        x.beginPath();
        x.arc(X, Y, r, 0, 7);
        x.fill();
      };
    x.fillStyle = 'rgba(10,10,40,.3)';
    x.beginPath();
    x.ellipse(sx, gy(sx) + H * 0.022 + u * 3, u * 7, u * 1.2, 0, 0, 7);
    x.fill();
    x.strokeStyle = '#4a2d1b';
    x.lineWidth = u * 0.55;
    x.lineCap = 'round';
    const wv = Math.sin(ts * 2.6) * u * 2;
    x.beginPath();
    x.moveTo(sx - u * 4, sy - u * 7);
    x.lineTo(sx - u * 9, sy - u * 10 + wv);
    x.lineTo(sx - u * 10.5, sy - u * 11.6 + wv);
    x.moveTo(sx + u * 4, sy - u * 7);
    x.lineTo(sx + u * 9, sy - u * 10 - wv);
    x.lineTo(sx + u * 10.6, sy - u * 11.4 - wv);
    x.stroke();
    b(sx, sy - u * 1.5, u * 5.2);
    b(sx, sy - u * 7.6, u * 3.9);
    b(sx, sy - u * 12.4, u * 2.8);
    x.fillStyle = '#d8324b';
    x.beginPath();
    x.ellipse(sx, sy - u * 10.2, u * 3, u * 0.9, 0, 0, 7);
    x.fill();
    x.fillRect(sx + u * 1.1, sy - u * 10.2, u * 1.2, u * 3.6);
    x.fillStyle = '#1b1620';
    x.fillRect(sx - u * 2.9, sy - u * 15.1, u * 5.8, u * 0.8);
    x.fillRect(sx - u * 1.9, sy - u * 18.6, u * 3.8, u * 3.6);
    x.fillStyle = '#b3263c';
    x.fillRect(sx - u * 1.9, sy - u * 15.9, u * 3.8, u * 0.8);
    x.fillStyle = '#15101a';
    for (const [X, Y, r] of [
      [-0.95, -12.9, 0.33],
      [0.95, -12.9, 0.33],
      [0, -8.4, 0.36],
      [0, -6.6, 0.36],
      [0, -2.2, 0.42]
    ]) {
      x.beginPath();
      x.arc(sx + X * u, sy + Y * u, r * u, 0, 7);
      x.fill();
    }
    x.fillStyle = '#ff8a2b';
    x.beginPath();
    x.moveTo(sx, sy - u * 12.5);
    x.lineTo(sx + u * 2.7, sy - u * 11.9);
    x.lineTo(sx, sy - u * 11.6);
    x.fill();
  }
  const n = Math.round((V === 1 ? 420 : pet ? 110 : 300) * Math.min(1, 0.45 + W / 1800) * (B ? Math.min(1, 0.25 + pw) : 1)),
    sp = V === 1 ? 2.6 : pet ? 0.8 : 1;
  for (let i = 0; i < n; i++) {
    const z = 0.25 + (((i * 7) % 10) / 10) * 0.9,
      X =
        ((((i * 153.7 + t * (V === 1 ? 130 : 12) * z + Math.sin(t * 0.7 + i) * 18 * z) % (W * 1.06)) + W * 1.06) % (W * 1.06)) -
        W * 0.03,
      Y = ((((i * 89.9 + t * (26 + z * 52) * sp) % (H * 1.04)) + H * 1.04) % (H * 1.04)) - H * 0.02;
    if (pet) {
      const r = m * 0.008 * z;
      x.save();
      x.translate(X, Y);
      x.rotate(t * 1.2 + i);
      x.scale(1, 0.4 + 0.5 * Math.abs(Math.sin(t + i)));
      x.fillStyle = vxsH(h + (i % 4) * 8, 80, 74 + (i % 3) * 6, 0.6 + z * 0.35);
      x.beginPath();
      x.moveTo(0, -r * 1.3);
      x.quadraticCurveTo(r * 1.2, 0, 0, r * 1.3);
      x.quadraticCurveTo(-r * 1.2, 0, 0, -r * 1.3);
      x.fill();
      x.restore();
    } else if (z > 1.02) {
      vxsG(x, X, Y, m * 0.011 * z, '#fff', 0.5);
    } else {
      x.globalAlpha = 0.3 + z * 0.6;
      x.fillStyle = '#fff';
      x.beginPath();
      x.arc(X, Y, 0.5 + z * 1.5, 0, 7);
      x.fill();
      x.globalAlpha = 1;
    }
  }
  if (V === 1) {
    vxsFog(x, S, H * 0.45, H * 0.8, '', 0.3, 90, 2);
    vxsFog(x, S, H * 0.6, H * 0.6, '', 0.3, 150, 5);
  }
  vxsVig(x, S, 0.35);
}
/* #дождь */
function vxsRain(x, S) {
  const { W, H, V, h, t, ts, B, pw, fk, hit } = S,
    m = Math.min(W, H),
    by = H * 0.8,
    st = S.s;
  vxsP(S, x, 'sky', g => {
    g.fillStyle = vxsV(g, 0, by, [
      [0, vxsH(h - 5, 50, 6)],
      [0.6, vxsH(h + 8, 48, 14)],
      [1, vxsH(h + 25, 50, 26)]
    ]);
    g.fillRect(0, 0, W, H);
  });
  const cl = vxsT('cloud', 320, 140, (u, v) => {
    const s = Math.sin(u * 6.283),
      c = Math.cos(u * 6.283),
      n = vxsF(c * 1.3 + 9, s * 1.3 + v * 4, 5),
      k = Math.max(0, n - 0.36) * 2.6 * Math.pow(Math.sin(Math.min(1, 0.35 + v * 0.65) * 3.1416), 1.2);
    return [150, 146, 170, Math.min(1, k) * 210];
  });
  x.save();
  x.globalAlpha = 0.55;
  const cw = W * 1.5,
    co = (t * 5) % cw;
  for (let i = -1; i < 2; i++) x.drawImage(cl, co + i * cw, -H * 0.05, cw + 1, H * 0.5);
  x.globalAlpha = 0.4;
  const c2 = (t * 9) % cw;
  for (let i = -1; i < 2; i++) x.drawImage(cl, cw - c2 + i * cw - cw * 0.5, -H * 0.02, cw + 1, H * 0.36);
  x.restore();
  if (V !== 2 && (B ? hit && pw > (V === 1 ? 0.25 : 0.5) : Math.random() < (V === 1 ? 0.012 : 0.0025))) {
    st.fl = 1;
    const p = [];
    let X = W * (0.12 + Math.random() * 0.76),
      Y = H * 0.08;
    while (Y < by * 0.86) {
      p.push([X, Y]);
      X += (Math.random() - 0.5) * W * 0.05;
      Y += H * (0.02 + Math.random() * 0.03);
    }
    st.bolt = p;
  }
  st.fl = (st.fl || 0) * 0.9;
  if (st.fl > 0.04) {
    x.fillStyle = vxsH(h + 10, 60, 88, st.fl * 0.3);
    x.fillRect(0, 0, W, by);
    if (st.bolt && st.fl > 0.3) {
      x.save();
      x.lineJoin = 'round';
      x.shadowColor = vxsH(h + 20, 100, 75);
      x.shadowBlur = m * 0.03;
      for (const [w, c] of [
        [m * 0.006, vxsH(h + 20, 100, 80, 0.5)],
        [m * 0.0022, '#fff']
      ]) {
        x.lineWidth = w;
        x.strokeStyle = c;
        x.beginPath();
        st.bolt.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
        x.stroke();
        x.lineWidth = w * 0.5;
        x.beginPath();
        st.bolt.forEach((p, i) => {
          if (i % 4 === 2) {
            x.moveTo(p[0], p[1]);
            x.lineTo(p[0] + (i % 8 < 4 ? 1 : -1) * W * 0.04, p[1] + H * 0.05);
            x.lineTo(p[0] + (i % 8 < 4 ? 1 : -1) * W * 0.055, p[1] + H * 0.1);
          }
        });
        x.stroke();
      }
      x.restore();
    }
  }
  const city = vxsL(S, 'city', g => {
    const R = drvRnd(19),
      sg = [];
    for (let L = 0; L < 3; L++) {
      let X = -W * 0.03;
      const bwK = Math.max(1, 700 / W);
      while (X < W * 1.03) {
        const bw = W * (0.034 + R() * 0.045) * bwK * (1 + L * 0.16),
          bh = H * [0.22 + R() * 0.34, 0.14 + R() * 0.24, 0.07 + R() * 0.12][L],
          y = by - bh,
          lt = [17, 10, 5][L],
          ty = R();
        g.fillStyle = vxsV(g, y, by, [
          [0, vxsH(h + 5, 40, lt)],
          [1, vxsH(h + 20, 42, lt + 8)]
        ]);
        g.fillRect(X, y, bw, bh);
        if (ty > 0.66 && L < 2) {
          g.fillRect(X + bw * 0.2, y - H * 0.02, bw * 0.6, H * 0.02);
          g.fillRect(X + bw * 0.36, y - H * 0.036, bw * 0.28, H * 0.018);
        }
        if (ty < 0.24) {
          g.fillRect(X + bw * 0.12, y - H * 0.014, bw * 0.2, H * 0.014);
          g.fillRect(X + bw * 0.6, y - H * 0.022, bw * 0.12, H * 0.022);
        }
        if (ty > 0.5 && ty < 0.62) {
          g.fillRect(X + bw * 0.49, y - H * 0.075, Math.max(0.8, bw * 0.025), H * 0.075);
          st.ant = st.ant || [];
          sg.push([X + bw * 0.5, y - H * 0.075]);
        }
        g.fillStyle = 'rgba(255,255,255,.05)';
        g.fillRect(X, y, Math.max(0.6, bw * 0.03), bh);
        g.fillStyle = 'rgba(0,0,0,.22)';
        g.fillRect(X + bw * 0.72, y, bw * 0.28, bh);
        const cw2 = Math.max(2, m * 0.0052),
          ch = cw2 * 1.5,
          warm = R();
        for (let wy = y + ch; wy < by - ch; wy += ch * 1.75) {
          if (R() < 0.1) continue;
          for (let wx = X + cw2; wx < X + bw - cw2; wx += cw2 * 1.75) {
            const r = R();
            if (r > 0.6) {
              g.fillStyle = vxsH(
                r > 0.95 ? h + 170 : r > 0.92 ? h : 38 + warm * 14,
                r > 0.92 ? 85 : 72,
                (L === 0 ? 48 : 60) + R() * 22,
                L === 0 ? 0.5 : 0.88
              );
              g.fillRect(wx, wy, cw2, ch);
              if (r > 0.8 && L > 0) {
                g.fillStyle = 'rgba(20,8,20,.45)';
                g.fillRect(wx, wy + ch * 0.5, cw2 * (0.3 + R() * 0.5), ch * 0.5);
              }
            } else {
              g.fillStyle = 'rgba(0,0,0,.18)';
              g.fillRect(wx, wy, cw2, ch);
            }
          }
        }
        if (L === 1 && R() > 0.55) {
          const sh2 = [h + 150, h - 50, 190, 330][(R() * 4) | 0],
            sx = X + bw * (0.12 + R() * 0.5),
            sy = y + bh * 0.15,
            sw = Math.max(4, bw * 0.2),
            shh = bh * 0.42;
          g.save();
          g.shadowColor = vxsH(sh2, 100, 60);
          g.shadowBlur = m * 0.03 * S.q;
          g.strokeStyle = vxsH(sh2, 100, 70);
          g.lineWidth = Math.max(1, m * 0.002);
          g.strokeRect(sx, sy, sw, shh);
          g.fillStyle = vxsH(sh2, 100, 76);
          for (let k = 0; k < 5; k++) {
            const yy = sy + shh * (0.1 + k * 0.18),
              s = sw * 0.6;
            g.fillRect(sx + sw * 0.2, yy, s, Math.max(1, shh * 0.02));
            g.fillRect(sx + sw * 0.2, yy + shh * 0.08, s, Math.max(1, shh * 0.02));
            g.fillRect(sx + sw * (0.2 + R() * 0.45), yy, Math.max(1, sw * 0.1), shh * 0.1);
          }
          g.restore();
        }
        X += bw + (L === 0 ? R() * W * 0.008 : 0);
      }
      g.fillStyle = vxsV(g, by - H * 0.34, by, [
        [0, 'rgba(0,0,0,0)'],
        [1, vxsH(h + 22, 42, 46, 0.24 - L * 0.06)]
      ]);
      g.fillRect(0, by - H * 0.34, W, H * 0.34);
    }
    S.L.ant = sg;
  });
  x.drawImage(city, 0, 0, W, H);
  if (Array.isArray(S.L.ant))
    for (const [X, Y] of S.L.ant) {
      const a = Math.max(0, Math.sin(ts * 2.2 + X));
      vxsG(x, X, Y, m * 0.016, '#ff2d4a', a);
    }
  x.save();
  x.beginPath();
  x.rect(0, by, W, H - by);
  x.clip();
  x.fillStyle = vxsH(h, 45, 4);
  x.fillRect(0, by, W, H - by);
  const n = 26,
    sh = (H - by) / n;
  x.globalAlpha = 0.62;
  for (let k = 0; k < n; k++) {
    const sy = by - (k + 1) * sh * 1.9;
    if (sy < 0) break;
    x.globalAlpha = 0.62 * (1 - (k / n) * 0.75);
    x.drawImage(
      city,
      0,
      sy * S.q,
      W * S.q,
      sh * 1.9 * S.q,
      Math.sin(ts * 2.3 + k * 0.9) * (1 + k * 0.35) * m * 0.0022,
      by + k * sh,
      W,
      sh + 0.6
    );
  }
  x.globalAlpha = 1;
  x.fillStyle = vxsV(x, by, H, [
    [0, vxsH(h, 50, 6, 0.1)],
    [1, vxsH(h, 50, 3, 0.7)]
  ]);
  x.fillRect(0, by, W, H - by);
  for (let k = 0; k < 11; k++) {
    const d = k % 2 ? 1 : -1,
      lane = k % 2,
      X =
        (((((k * 0.137 + 0.05) * W * 1.3 + d * ts * W * (0.035 + 0.02 * (k % 3))) % (W * 1.3)) + W * 1.3) % (W * 1.3)) - W * 0.15,
      Y = by + (H - by) * (lane ? 0.34 : 0.16),
      u = m * (lane ? 0.018 : 0.012),
      c = d > 0 ? '#ff3048' : '#fff2cf';
    x.fillStyle = '#07050c';
    x.beginPath();
    x.ellipse(X, Y - u * 0.55, u * 1.9, u * 0.62, 0, 0, 7);
    x.fill();
    x.beginPath();
    x.ellipse(X, Y - u * 1.05, u * 1.05, u * 0.5, 0, 0, 7);
    x.fill();
    x.globalCompositeOperation = 'lighter';
    vxsG(x, X - d * u * 1.6, Y - u * 0.5, u * 2, c, 0.6);
    x.save();
    x.translate(X - d * u * 1.6, Y);
    x.scale(0.22, 1);
    vxsG(x, 0, u * 1.6, u * 4.4, c, 0.34);
    x.restore();
    x.globalCompositeOperation = 'source-over';
  }
  for (let k = 0; k < 26; k++) {
    const q = (ts * (0.7 + (k % 4) * 0.18) + k * 0.37) % 1,
      X = (k * 211.7 + Math.floor(ts * 0.8 + k * 0.37) * 97) % W,
      Y = by + (H - by) * (0.1 + ((k * 53) % 80) / 100);
    x.globalAlpha = (1 - q) * 0.45 * (B ? Math.min(1, 0.2 + pw) : 1);
    x.strokeStyle = vxsH(h, 60, 88);
    x.lineWidth = 0.8;
    x.beginPath();
    x.ellipse(X, Y, q * m * 0.028, q * m * 0.008, 0, 0, 7);
    x.stroke();
  }
  x.restore();
  x.globalAlpha = 1;
  const amt = (V === 1 ? 1.5 : V === 2 ? 0.4 : 1) * (B ? Math.min(1, 0.12 + pw * 1.1) : 1),
    ws = V === 1 ? 0.32 : 0.1;
  x.lineCap = 'round';
  for (let L = 0; L < 3; L++) {
    const N = Math.round([260, 180, 80][L] * amt * Math.min(1, 0.5 + W / 1600)),
      l = H * [0.03, 0.055, 0.1][L],
      sp = H * [0.9, 1.35, 2][L] * (V === 2 ? 0.6 : 1);
    x.strokeStyle = vxsH(h, 55, 86, [0.22, 0.32, 0.3][L]);
    x.lineWidth = [0.6, 0.95, 1.7][L];
    x.beginPath();
    for (let i = 0; i < N; i++) {
      const X = ((((i * 173.3 + L * 57 - ts * sp * ws) % (W * 1.2)) + W * 1.2) % (W * 1.2)) - W * 0.1,
        Y = ((i * 97.7 + ts * sp * (0.85 + (i % 7) * 0.05)) % (H * 1.15)) - H * 0.1;
      x.moveTo(X, Y);
      x.lineTo(X - l * ws, Y + l);
    }
    x.stroke();
  }
  if (!st.gd) st.gd = [];
  const gd = st.gd,
    mx = V === 2 ? 14 : W < 600 ? 22 : 40;
  if (gd.length < mx && Math.random() < 0.2)
    gd.push({ x: Math.random() * W, y: Math.random() * H * 0.75, r: m * (0.003 + Math.random() * 0.008), v: 0 });
  st.gd = gd.filter(d => {
    if (Math.random() < 0.012) d.v = m * (0.002 + Math.random() * 0.006);
    d.y += d.v;
    d.v *= 0.97;
    return d.y < H;
  });
  for (const d of st.gd) {
    x.save();
    x.beginPath();
    x.ellipse(d.x, d.y, d.r * 0.85, d.r * (1 + (d.v / m) * 60), 0, 0, 7);
    x.clip();
    x.translate(d.x, d.y);
    x.scale(1, -1);
    const w2 = m * 0.16;
    x.globalAlpha = 0.8;
    x.drawImage(
      city,
      Math.max(0, Math.min((W - w2) * S.q, (d.x - w2 / 2) * S.q)),
      by * 0.62 * S.q,
      w2 * S.q,
      w2 * S.q,
      -d.r * 1.6,
      -d.r * 1.8,
      d.r * 3.2,
      d.r * 3.6
    );
    x.restore();
    x.fillStyle = 'rgba(255,255,255,.75)';
    x.beginPath();
    x.arc(d.x - d.r * 0.3, d.y - d.r * 0.42, d.r * 0.17, 0, 7);
    x.fill();
    x.strokeStyle = 'rgba(0,0,0,.3)';
    x.lineWidth = 0.6;
    x.beginPath();
    x.ellipse(d.x, d.y, d.r * 0.85, d.r, 0, 0.3, 2.8);
    x.stroke();
  }
  vxsVig(x, S, 0.4);
}
/* #космос */
function vxsSpace(x, S) {
  const { W, H, V, h, t, ts, B, pw, fk, hit, dt } = S,
    m = Math.min(W, H),
    st = S.s,
    hk = S.hk,
    hu = hk * 24;
  x.fillStyle = vxsH(hu, 60, 2.5);
  x.fillRect(0, 0, W, H);
  const neb = vxsT('neb' + hk + V, 300, 190, (u, v) => {
    const a = u * 4.2,
      b = v * 2.7,
      w1 = vxsF(a + 3, b + 1, 4),
      w2 = vxsF(a + 8.3, b + 2.8, 4),
      n = vxsF(a + w1 * 2.6, b + w2 * 2.6, 5),
      d = vxsF(a * 2.2 + w2 * 3, b * 2.2 + w1 * 3 + 9, 4),
      band = V === 2 ? 1 : Math.exp(-Math.pow((v - 0.5 + (u - 0.5) * 0.62) * 3.1, 2)),
      k = Math.pow(Math.max(0, n - 0.3) * 1.75, 2.1) * (V === 2 ? 1.55 : 0.45 + band * 1.15) * (1 - Math.max(0, d - 0.52) * 2.6),
      c1 = h2r(hu + 20, 85, 55),
      c2 = h2r(hu + 95, 85, 58),
      c3 = h2r(hu - 45, 80, 60),
      q = Math.max(0, Math.min(1, w1 * 1.9 - 0.5)),
      r = Math.max(0, Math.min(1, w2 * 2.2 - 0.75));
    return [0, 1, 2].map(i => (c1[i] * (1 - q) + c2[i] * q) * (1 - r) + c3[i] * r).concat(Math.max(0, Math.min(1, k)) * 255);
  });
  const dr = Math.sin(ts * 0.02) * W * 0.03;
  x.globalAlpha = V === 1 ? 0.45 : 1;
  x.drawImage(neb, -W * 0.06 + dr, -H * 0.06, W * 1.12, H * 1.12);
  x.globalAlpha = 1;
  if (V !== 1) {
    x.drawImage(
      vxsL(S, 'stars', g => {
        vxsStars(g, W, H, Math.round((W * H) / 1500), 3, hu + 30);
        const R = drvRnd(12);
        for (let i = 0; i < Math.round((W * H) / 2600); i++) {
          const u = R(),
            X = u * W,
            Y = H * (0.5 - (u - 0.5) * 0.62) + (R() + R() + R() - 1.5) * H * 0.2;
          g.fillStyle = `rgba(255,250,245,${R() * 0.5})`;
          g.fillRect(X, Y, 0.8, 0.8);
        }
      }),
      0,
      0,
      W,
      H
    );
    vxsTw(x, S, 34, 1, hu + 30);
  }
  if (V === 1) {
    if (!st.w)
      st.w = Array.from({ length: W < 600 ? 200 : 380 }, () => ({
        x: (Math.random() - 0.5) * 2,
        y: (Math.random() - 0.5) * 2,
        z: Math.random()
      }));
    const sp = (B ? 0.06 + pw * 1.1 + fk * 0.8 : 0.5) * dt,
      cx = W / 2,
      cy = H / 2;
    vxsG(x, cx, cy, m * 0.7, vxsH(hu + 30, 90, 60), 0.22 + fk * 0.2);
    x.lineCap = 'round';
    for (const p of st.w) {
      const z0 = p.z;
      p.z -= sp;
      if (p.z < 0.02) {
        p.x = (Math.random() - 0.5) * 2;
        p.y = (Math.random() - 0.5) * 2;
        p.z = 1;
        continue;
      }
      const k = (1 / p.z) * 0.45,
        k0 = (1 / Math.min(1, z0 + sp * 1.6)) * 0.45,
        X = cx + p.x * W * k,
        Y = cy + p.y * H * k;
      if (X < -40 || X > W + 40 || Y < -40 || Y > H + 40) {
        p.z = 1;
        continue;
      }
      x.strokeStyle = vxsH(hu + p.x * 60 + 30, 75, 82, Math.min(1, (1 - p.z) * 1.3));
      x.lineWidth = (1 - p.z) * 2.2 + 0.3;
      x.beginPath();
      x.moveTo(cx + p.x * W * k0, cy + p.y * H * k0);
      x.lineTo(X, Y);
      x.stroke();
    }
    return;
  }
  const planet = (id, cx, cy, r, hue, ring, spd) => {
    const tw = 256,
      th = 128,
      tx = vxsT('pl' + id + hk, tw, th, (u, v) => {
        const s = Math.sin(u * 6.283) * 1.5,
          c = Math.cos(u * 6.283) * 1.5,
          w = vxsF(c + 5, s + v * 3, 4),
          b = vxsF(v * 9 + w * 1.3, 2 + w, 4),
          n = vxsF(c * 2 + b * 2, s * 2 + v * 8, 4),
          q = Math.max(0, Math.min(1, b * 2.2 - 0.6)),
          sp2 = Math.exp(-(Math.pow((u - 0.32) * 8, 2) + Math.pow((v - 0.64) * 13, 2))),
          A = h2r(hue, 62, 34),
          Bc = h2r(hue + 40, 72, 70),
          D = h2r(hue - 30, 70, 52);
        return [0, 1, 2]
          .map(i => (A[i] + (Bc[i] - A[i]) * q) * (0.75 + n * 0.5) * (1 - sp2 * 0.55) + D[i] * sp2 * 0.75)
          .concat(255);
      }),
      sz = Math.max(48, Math.min(220, Math.round(r * 2 * S.q * 0.75)));
    let P = st['p' + id];
    if (!P || P.sz !== sz || P.hk !== hk) {
      const c = vxsC(sz, sz),
        g = c.getContext('2d'),
        im = g.createImageData(sz, sz),
        src = tx.getContext('2d').getImageData(0, 0, tw, th).data,
        map = new Int32Array(sz * sz).fill(-1),
        lon = new Float32Array(sz * sz),
        li = new Float32Array(sz * sz);
      for (let y = 0; y < sz; y++)
        for (let X = 0; X < sz; X++) {
          const a = (X / sz) * 2 - 1,
            b = (y / sz) * 2 - 1,
            d = a * a + b * b;
          if (d > 1) continue;
          const z = Math.sqrt(1 - d),
            ca = 0.94,
            sa = 0.34,
            a2 = a * ca + b * sa,
            b2 = b * ca - a * sa,
            o = y * sz + X;
          lon[o] = Math.atan2(a2, z) / 6.283 + 0.5;
          map[o] = Math.min(th - 1, Math.floor((Math.asin(Math.max(-1, Math.min(1, b2))) / Math.PI + 0.5) * th));
          li[o] = Math.max(0.02, Math.min(1.15, (a * 0.62 - b * 0.5 + z * 0.6) * 1.05 + 0.06)) * (0.82 + 0.18 * z);
        }
      P = st['p' + id] = { c, g, im, src, map, lon, li, sz, hk, f: 0 };
    }
    if (P.f++ % 2 === 0) {
      const D = P.im.data,
        off = ts * spd;
      for (let o = 0, q = 0; o < P.map.length; o++, q += 4) {
        const v = P.map[o];
        if (v < 0) {
          D[q + 3] = 0;
          continue;
        }
        const u = (((((P.lon[o] + off) % 1) + 1) % 1) * tw) | 0,
          k = (v * tw + u) * 4,
          L = P.li[o];
        D[q] = P.src[k] * L;
        D[q + 1] = P.src[k + 1] * L;
        D[q + 2] = P.src[k + 2] * L;
        D[q + 3] = 255;
      }
      P.g.putImageData(P.im, 0, 0);
    }
    vxsG(x, cx, cy, r * 1.45, vxsH(hue + 30, 90, 65), 0.28);
    const rg = (a0, a1) => {
      if (!ring) return;
      x.save();
      x.translate(cx, cy);
      x.rotate(-0.36);
      x.scale(1, 0.24);
      for (let k = 0; k < 26; k++) {
        const rr = r * (1.32 + k * 0.042);
        if (k === 15 || k === 16) continue;
        x.strokeStyle = vxsH(hue + 20 + k * 2, 45, 60 + Math.sin(k * 2.7) * 18, 0.12 + 0.5 * Math.abs(Math.sin(k * 1.9 + 1)));
        x.lineWidth = r * 0.045;
        x.beginPath();
        x.arc(0, 0, rr, a0, a1);
        x.stroke();
      }
      x.restore();
    };
    rg(Math.PI, Math.PI * 2);
    x.drawImage(P.c, cx - r, cy - r, r * 2, r * 2);
    const at = x.createRadialGradient(cx - r * 0.07, cy + r * 0.06, r * 0.93, cx - r * 0.01, cy + r * 0.01, r * 1.08);
    at.addColorStop(0, vxsH(hue + 30, 95, 74, 0));
    at.addColorStop(0.62, vxsH(hue + 30, 95, 74, 0.5));
    at.addColorStop(1, vxsH(hue + 30, 95, 74, 0));
    x.save();
    x.fillStyle = at;
    x.globalCompositeOperation = 'lighter';
    x.beginPath();
    x.arc(cx, cy, r * 1.1, 0, 7);
    x.fill();
    x.restore();
    rg(0, Math.PI);
  };
  if (V === 0) {
    const px = W * 0.18,
      py = H * 0.76,
      r = Math.min(H * 0.28, W * 0.34),
      a = ts * 0.12,
      mx = px + Math.cos(a) * r * 1.75,
      my = py + Math.sin(a) * r * 0.42,
      mo = () => {
        vxsMoon2(x, mx, my, r * 0.13);
      };
    if (Math.sin(a) < 0) mo();
    planet('a', px, py, r, hu + 15, false, 0.008);
    if (Math.sin(a) >= 0) mo();
  } else {
    planet('b', W * 0.78, H * 0.3, Math.min(H * 0.15, W * 0.17), hu + 60, true, 0.012);
    planet('c', W * 0.14, H * 0.72, m * 0.045, hu - 40, false, 0.03);
  }
  for (let i = 0; i < 26; i++) {
    const X = ((i * 131.7 + ts * (2 + (i % 4))) % (W * 1.1)) - W * 0.05,
      Y = H * (0.86 - 0.42 * (X / W)) + Math.sin(i * 5.1) * H * 0.07,
      r = m * (0.0012 + ((i * 7) % 10) * 0.0006);
    x.save();
    x.translate(X, Y);
    x.rotate(ts * 0.3 * (i % 2 ? 1 : -1) + i);
    x.fillStyle = vxsH(hu + 20, 14, 30 + (i % 5) * 7);
    x.beginPath();
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * 6.283,
        q = r * (0.7 + 0.5 * Math.abs(Math.sin(k * 3.1 + i)));
      x[k ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q * 0.8);
    }
    x.fill();
    x.restore();
  }
  if (!st.sh && (B ? hit && pw > 0.4 : Math.random() < 0.006))
    st.sh = { x: Math.random() * W * 0.8, y: Math.random() * H * 0.4, k: 0 };
  if (st.sh) {
    const s = st.sh;
    s.k += dt;
    const X = s.x + s.k * W * 0.5,
      Y = s.y + s.k * W * 0.22,
      g = x.createLinearGradient(X - W * 0.12, Y - W * 0.053, X, Y);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, '#fff');
    x.strokeStyle = g;
    x.lineWidth = 1.6;
    x.globalAlpha = Math.max(0, 1 - s.k * 1.3);
    x.beginPath();
    x.moveTo(X - W * 0.12, Y - W * 0.053);
    x.lineTo(X, Y);
    x.stroke();
    vxsG(x, X, Y, m * 0.012, '#fff', 0.9);
    x.globalAlpha = 1;
    if (s.k > 0.8) st.sh = null;
  }
}
/* луна для сцен */
function vxsMoon2(x, cx, cy, r) {
  const t = vxsT('rock', 96, 96, (u, v) => {
    const a = u * 2 - 1,
      b = v * 2 - 1,
      d = a * a + b * b;
    if (d > 1) return [0, 0, 0, 0];
    const z = Math.sqrt(1 - d),
      n = vxsF(a * 4 + 2, b * 4 + 6, 4),
      cr = vxsR(a * 7, b * 7 + 4, 3),
      L = Math.max(0.04, a * 0.62 - b * 0.5 + z * 0.6) * (0.55 + n * 0.6) * (0.8 + cr * 0.3);
    return [190 * L, 184 * L, 178 * L, 255 * Math.min(1, (1 - Math.sqrt(d)) * 24)];
  });
  x.drawImage(t, cx - r, cy - r, r * 2, r * 2);
}
/* #северное сияние */
function vxsAurora(x, S) {
  const { W, H, V, h, t, ts, B, pw, fk, hit, dt } = S,
    m = Math.min(W, H),
    st = S.s,
    hz = V === 1 ? H * 0.56 : H * 0.74,
    ab = B ? 0.22 + 0.8 * pw + fk * 0.4 : 1;
  vxsP(S, x, 'bg', g => {
    g.fillStyle = vxsV(g, 0, H, [
      [0, vxsH(h - 10, 70, 3)],
      [0.5, vxsH(h + 5, 62, 8)],
      [0.8, vxsH(h + 20, 55, 17)],
      [1, vxsH(h + 20, 50, 10)]
    ]);
    g.fillRect(0, 0, W, H);
    vxsStars(g, W, hz, Math.round((W * H) / 2200), 15, h + 20);
    const mw = vxsT('milky', 220, 120, (u, v) => {
      const n = vxsF(u * 5 + 1, v * 3 + 4, 5),
        e = Math.exp(-Math.pow((v - 0.5 + (u - 0.5) * 0.4) * 3.4, 2));
      return [220, 225, 255, Math.max(0, n - 0.3) * e * 190];
    });
    g.drawImage(mw, 0, 0, W, hz);
  });
  vxsTw(x, S, 34, 0.6, h + 20);
  /* занавеси: тонкие лучи вдоль извилистой линии, рисуются маленькими и растягиваются */
  const cw = Math.min(240, Math.max(120, Math.round(W / 5))),
    ch = 120,
    odd = (st.f = (st.f || 0) + 1) % 2;
  if (!st.ac || st.ac.width !== cw) {
    st.ac = vxsC(cw, ch);
  }
  const a = st.ac.getContext('2d'),
    nL = odd ? (V === 2 ? 4 : 3) : 0;
  if (odd) a.clearRect(0, 0, cw, ch);
  a.globalCompositeOperation = 'lighter';
  for (let L = 0; L < nL; L++)
    for (let i = 0; i < cw; i++) {
      const u = i / cw,
        y =
          ch * (0.42 + 0.09 * L) +
          Math.sin(u * (3.2 + L) + t * (0.16 + 0.05 * L) + L * 2.1) * ch * 0.15 +
          Math.sin(u * 9.3 - t * 0.31 + L) * ch * 0.045,
        ray = vxsN(u * 46 + L * 9 + Math.sin(t * 0.1) * 2, t * 0.5 + L * 5),
        br = vxsN(u * 5 + t * 0.12 + L * 3, t * 0.08 + 9),
        I = Math.pow(br, 1.4) * (0.35 + 0.65 * ray) * ab * (V === 2 ? 1.15 : 0.95),
        len = ch * (0.3 + 0.32 * vxsN(u * 8 + L, t * 0.15)) * (0.7 + 0.3 * ray),
        hue = h + L * (V === 2 ? 48 : 26) + ray * 14,
        g = a.createLinearGradient(0, y - len, 0, y + ch * 0.07);
      g.addColorStop(0, vxsH(hue + 70, 90, 55, 0));
      g.addColorStop(0.55, vxsH(hue + 35, 95, 58, I * 0.28));
      g.addColorStop(0.88, vxsH(hue, 100, 66, I * 0.75));
      g.addColorStop(1, vxsH(hue, 100, 75, 0));
      a.fillStyle = g;
      a.fillRect(i, y - len, 1.2, len + ch * 0.07);
    }
  a.globalCompositeOperation = 'source-over';
  x.save();
  x.globalCompositeOperation = 'lighter';
  x.imageSmoothingEnabled = true;
  x.drawImage(st.ac, 0, -H * 0.03, W, hz * 1.02);
  x.globalAlpha = 0.3;
  x.drawImage(st.ac, -W * 0.03, -H * 0.06, W * 1.06, hz * 1.1);
  x.restore();
  const mt = vxsL(S, 'mt', g => {
    vxsMount(g, S, hz + 1, H * 0.26, 3, {
      rough: 1,
      dir: 1,
      snow: 0.42,
      rk: [h + 10, 32, 7, 8],
      sn: [h + 5, 42, 24, 24],
      haze: 6,
      env: u => 0.45 + 0.55 * Math.abs(u - 0.55) * 1.8
    });
    vxsMount(g, S, hz + 1, H * 0.13, 41, {
      rough: 0.9,
      dir: 1,
      snow: 0.7,
      rk: [h + 8, 32, 4, 6],
      sn: [h + 5, 38, 17, 14],
      haze: 4
    });
  });
  x.drawImage(mt, 0, 0, W, H);
  const tr = vxsRow(S, 'tr', {
    seed: 8,
    y: X => hz + (V === 1 ? H * 0.012 : H * 0.05) + Math.sin((X / W) * 5) * H * 0.012,
    gap: Math.max(7, m * 0.03),
    h: H * (V === 1 ? 0.09 : 0.17),
    ground: V === 1 ? null : vxsH(h + 10, 38, 5),
    sprite: k => vxsPine(k, true),
    skip: X => V === 1 && X > W * 0.3 && X < W * 0.72,
    tint: vxsH(h + 5, 42, 5, 0.5)
  });
  if (V === 1) {
    x.drawImage(tr, 0, 0, W, H);
    x.save();
    x.beginPath();
    x.rect(0, hz, W, H - hz);
    x.clip();
    x.fillStyle = vxsV(x, hz, H, [
      [0, vxsH(h + 10, 55, 11)],
      [1, vxsH(h, 60, 3)]
    ]);
    x.fillRect(0, hz, W, H - hz);
    const n = 26,
      sh = (H - hz) / n;
    if (!st.rf || st.rf.width !== Math.round(W / 2)) st.rf = vxsC(W / 2, hz / 2);
    const rg = st.rf.getContext('2d');
    rg.drawImage(S.c, 0, 0, W * S.q, hz * S.q, 0, 0, st.rf.width, st.rf.height);
    for (let k = 0; k < n; k++) {
      const rh = st.rf.height;
      x.globalAlpha = 0.75 - (0.45 * k) / n;
      x.drawImage(
        st.rf,
        0,
        Math.max(0, rh * (1 - (k + 1) / n)),
        st.rf.width,
        rh / n,
        Math.sin(ts * 1.3 + k * 0.8) * m * 0.0016 * (1 + k * 0.2) - W * 0.015,
        hz + k * sh,
        W * 1.03,
        sh + 0.8
      );
    }
    x.globalAlpha = 1;
    for (let k = 0; k < 34; k++) {
      const u = (k * 0.0731 + ts * 0.006) % 1,
        Y = hz + (H - hz) * u * u,
        X = (k * 173.1) % W;
      x.globalAlpha = 0.1 * (1 - u * 0.5);
      x.fillStyle = vxsH(h + 20, 90, 82);
      x.fillRect(X, Y, W * (0.03 + 0.09 * u), 0.6 + u);
    }
    x.restore();
  } else {
    x.drawImage(tr, 0, 0, W, H);
    const gl = vxsL(S, 'snowg', g => {
      const R = drvRnd(4),
        y = X => hz + H * 0.09 + Math.sin((X / W) * 4) * H * 0.014;
      g.beginPath();
      g.moveTo(0, H);
      for (let X = 0; X <= W; X += 4) g.lineTo(X, y(X));
      g.lineTo(W, H);
      g.fillStyle = vxsV(g, hz + H * 0.07, H, [
        [0, vxsH(h + 5, 42, 27)],
        [1, vxsH(h + 10, 45, 9)]
      ]);
      g.fill();
      for (let i = 0; i < W * 0.4; i++) {
        g.fillStyle = `rgba(255,255,255,${R() * 0.6})`;
        g.fillRect(R() * W, hz + H * 0.1 + R() * H * 0.16, 0.8, 0.8);
      }
    });
    x.drawImage(gl, 0, 0, W, H);
    x.save();
    x.globalCompositeOperation = 'overlay';
    x.globalAlpha = 0.6 * ab;
    x.fillStyle = vxsV(x, hz + H * 0.06, H, [
      [0, vxsH(h + 20, 90, 55)],
      [1, 'rgba(0,0,0,0)']
    ]);
    x.fillRect(0, hz + H * 0.06, W, H);
    x.restore();
    const tx = W * 0.24,
      ty = hz + H * 0.105,
      u = m * 0.05,
      f = 0.8 + 0.2 * Math.sin(ts * 7) * Math.sin(ts * 4.3);
    vxsG(x, tx, ty - u * 0.4, u * 2.8, '#ff9d3c', 0.34 * f);
    const gr = x.createRadialGradient(tx, ty - u * 0.2, 0, tx, ty - u * 0.2, u * 1.2);
    gr.addColorStop(0, `rgba(255,216,130,${f})`);
    gr.addColorStop(1, '#8a3a12');
    x.fillStyle = gr;
    x.beginPath();
    x.moveTo(tx - u, ty);
    x.quadraticCurveTo(tx - u * 0.5, ty - u * 0.7, tx, ty - u * 1.25);
    x.quadraticCurveTo(tx + u * 0.5, ty - u * 0.7, tx + u, ty);
    x.fill();
    x.strokeStyle = '#4a1d08';
    x.lineWidth = u * 0.035;
    for (const k of [-0.5, 0, 0.45]) {
      x.beginPath();
      x.moveTo(tx, ty - u * 1.25);
      x.lineTo(tx + u * k * 1.3, ty);
      x.stroke();
    }
    x.fillStyle = '#2b1206';
    x.beginPath();
    x.moveTo(tx + u * 0.1, ty);
    x.lineTo(tx + u * 0.22, ty - u * 0.75);
    x.lineTo(tx + u * 0.46, ty);
    x.fill();
  }
  if (!st.sh && (B ? hit && pw > 0.45 : Math.random() < 0.004))
    st.sh = { x: Math.random() * W * 0.7, y: Math.random() * H * 0.2, k: 0 };
  if (st.sh) {
    const s = st.sh;
    s.k += dt;
    const X = s.x + s.k * W * 0.45,
      Y = s.y + s.k * W * 0.17,
      g = x.createLinearGradient(X - W * 0.1, Y - W * 0.038, X, Y);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, '#fff');
    x.strokeStyle = g;
    x.lineWidth = 1.4;
    x.globalAlpha = Math.max(0, 1 - s.k * 1.4);
    x.beginPath();
    x.moveTo(X - W * 0.1, Y - W * 0.038);
    x.lineTo(X, Y);
    x.stroke();
    x.globalAlpha = 1;
    if (s.k > 0.75) st.sh = null;
  }
  vxsVig(x, S, 0.4);
}
/* #сакура */
function vxsSakura(x, S) {
  const { W, H, V, h, t, ts, B, pw, fk } = S,
    m = Math.min(W, H),
    nt = V === 1,
    wind = (V === 2 ? 2.2 : 0.8) + fk * 1.6,
    hz = H * 0.7;
  vxsL(S, 'bg', g => {
    g.fillStyle = vxsV(
      g,
      0,
      hz,
      nt
        ? [
            [0, '#0b0a24'],
            [0.5, '#251b4d'],
            [1, '#6b3a78']
          ]
        : [
            [0, '#8fb8e8'],
            [0.35, '#d9c6ea'],
            [0.7, '#ffd3dc'],
            [1, '#ffe9d2']
          ]
    );
    g.fillRect(0, 0, W, H);
    if (nt) {
      vxsStars(g, W, H * 0.6, 300, 6, 300);
      vxsMoon(g, S, W * 0.78, H * 0.2, H * 0.07, 320);
    } else {
      vxsG(g, W * 0.72, H * 0.3, H * 0.5, '#fff3d8', 0.85);
      vxsG(g, W * 0.72, H * 0.3, H * 0.13, '#ffffff', 1);
    }
    const cl = vxsT('wisp', 240, 80, (u, v) => {
      const n = vxsF(u * 5 + 2, v * 9 + 1, 5),
        e = Math.sin(v * 3.1416);
      return [255, 255, 255, Math.max(0, n - 0.45) * 3 * e * 255];
    });
    g.globalAlpha = nt ? 0.18 : 0.6;
    g.drawImage(cl, 0, H * 0.06, W, H * 0.26);
    g.globalAlpha = nt ? 0.12 : 0.45;
    g.drawImage(cl, -W * 0.2, H * 0.22, W * 1.3, H * 0.2);
    g.globalAlpha = 1;
    /* Фудзи: гладкий конус со снежными языками */
    const px = W * 0.47,
      top = H * 0.31,
      bw = Math.max(W * 0.42, H * 0.5),
      st = Math.max(1.5, W / 800);
    for (let X = px - bw; X < px + bw; X += st) {
      const d = Math.abs(X - px) / bw,
        yt = top + (hz - top) * Math.pow(d, 0.62) * 1 + (d < 0.055 ? -0 : 0);
      const y0 = Math.max(top + H * 0.004 * vxsN(X / 9, 3), yt - H * 0.03 * Math.max(0, 0.055 - d) * 0);
      for (let Y = y0; Y < hz; Y += st * 1.6) {
        const k = (Y - top) / (hz - top),
          a = (X - px) / Math.max(8, Y - top + H * 0.05),
          rg = vxsR(a * 5.2 + 3, k * 1.4, 4),
          lit = Math.max(0, Math.min(1, 0.52 + (vxsR(a * 5.2 + 3.06, k * 1.4, 4) - rg) * 7 + ((X - px) / bw) * 0.5)),
          sn = k < 0.3 + 0.2 * rg - 0.08 * vxsN(a * 14, k * 6) && k < 0.48;
        g.fillStyle = sn
          ? nt
            ? vxsH(255, 30, 42 + lit * 34)
            : vxsH(330 - lit * 20, 38, 80 + lit * 18)
          : nt
            ? vxsH(262, 30, 12 + lit * 10 + k * 8)
            : vxsH(285 - k * 30, 24, 50 + lit * 13 + k * 20);
        g.fillRect(X, Y, st + 0.6, st * 1.6 + 0.6);
      }
    }
    g.fillStyle = vxsV(g, hz - H * 0.2, hz, [
      [0, 'rgba(0,0,0,0)'],
      [1, nt ? 'rgba(120,70,130,.75)' : 'rgba(255,226,226,.95)']
    ]);
    g.fillRect(0, hz - H * 0.2, W, H * 0.2);
    const R = drvRnd(2);
    for (let L = 0; L < 2; L++) {
      g.fillStyle = nt ? ['#33204f', '#1d1233'][L] : ['#b592b8', '#8f7198'][L];
      g.beginPath();
      g.moveTo(0, hz + 2);
      for (let X = 0; X <= W; X += 4) g.lineTo(X, hz - H * (0.03 + 0.03 * L) * (0.5 + vxsF(X / 90 + L * 7, L, 3)));
      g.lineTo(W, hz + 2);
      g.fill();
    }
    /* пагода на дальнем берегу */
    const bx = W * 0.86,
      u = m * 0.032;
    g.fillStyle = nt ? '#150b1f' : '#6d3038';
    for (let k = 0; k < 5; k++) {
      const y = hz - H * 0.02 - k * u * 1.15,
        w = u * (1.75 - k * 0.2);
      g.fillStyle = nt ? '#1b0e22' : '#7d3a38';
      g.fillRect(bx - w * 0.55, y - u * 0.75, w * 1.1, u * 0.75);
      if (nt) {
        g.fillStyle = '#ffc46b';
        for (let q = -1; q < 2; q++) g.fillRect(bx + q * w * 0.32 - u * 0.1, y - u * 0.52, u * 0.2, u * 0.34);
      }
      g.fillStyle = nt ? '#0d0714' : '#4a2530';
      g.beginPath();
      g.moveTo(bx - w * 1.18, y - u * 0.6);
      g.quadraticCurveTo(bx - w * 0.6, y - u * 0.85, bx, y - u * 1.25);
      g.quadraticCurveTo(bx + w * 0.6, y - u * 0.85, bx + w * 1.18, y - u * 0.6);
      g.quadraticCurveTo(bx, y - u * 0.78, bx - w * 1.18, y - u * 0.6);
      g.fill();
    }
    g.fillRect(bx - u * 0.05, hz - H * 0.02 - u * 7.4, u * 0.1, u * 1.7);
  });
  const tr = vxsRow(S, 'trees', {
      seed: 21,
      y: X => hz + H * 0.004,
      gap: Math.max(12, m * 0.05),
      h: H * 0.1,
      sprite: k => vxsTree(k, nt ? 320 : 338, nt ? 'night' : 'pink'),
      skip: X => X > W * 0.25 && X < W * 0.62,
      tint: nt ? 'rgba(46,22,66,.42)' : 'rgba(255,228,236,.3)'
    }),
    still = vxsL(S, 'still', g => {
      g.drawImage(S.L.bg.c, 0, 0, W, H);
      g.drawImage(tr, 0, 0, W, H);
      g.save();
      g.beginPath();
      g.rect(0, hz, W, H);
      g.clip();
      g.fillStyle = nt ? '#1b1238' : '#d9c9e2';
      g.fillRect(0, hz, W, H);
      g.globalAlpha = 0.6;
      g.translate(0, hz * 2);
      g.scale(1, -0.74);
      g.translate(0, hz * 0.35);
      g.drawImage(S.L.bg.c, 0, 0, W, H);
      g.drawImage(tr, 0, 0, W, H);
      g.restore();
    });
  x.drawImage(still, 0, 0, W, H);
  if (nt) vxsTw(x, S, 24, 0.5, 300);
  /* озеро */
  x.save();
  x.beginPath();
  x.rect(0, hz, W, H - hz);
  x.clip();
  const n = 24,
    sh = (H - hz) / n;
  for (let k = 0; k < n; k++)
    x.drawImage(
      still,
      0,
      (hz + k * sh) * S.q,
      W * S.q,
      Math.max(1, sh * S.q),
      Math.sin(ts * 1.1 + k * 0.75) * m * 0.0018 * (1 + k * 0.22) - W * 0.015,
      hz + k * sh,
      W * 1.03,
      sh + 0.8
    );
  x.fillStyle = vxsV(x, hz, H, [
    [0, 'rgba(0,0,0,0)'],
    [1, nt ? 'rgba(12,6,30,.75)' : 'rgba(120,90,150,.4)']
  ]);
  x.fillRect(0, hz, W, H - hz);
  for (let k = 0; k < 26; k++) {
    const u = (k * 0.083 + ts * 0.005) % 1,
      Y = hz + (H - hz) * u * u;
    x.globalAlpha = 0.22;
    x.fillStyle = '#fff';
    x.fillRect((k * 181.3) % W, Y, W * (0.02 + 0.08 * u), 0.5 + u * 0.9);
  }
  x.restore();
  x.globalAlpha = 1;
  /* ворота тории в воде */
  {
    const tx = W * 0.2,
      ty = hz + (H - hz) * 0.3,
      u = m * 0.115,
      c = nt ? '#8d1f2c' : '#d93a35',
      d = nt ? '#4a0f1d' : '#8f1f24',
      T = s => {
        x.fillStyle = c;
        for (const q of [-1, 1]) {
          x.beginPath();
          x.moveTo(tx + q * u * 0.66, ty);
          x.lineTo(tx + q * u * 0.56, ty - s * u * 1.5);
          x.lineTo(tx + q * u * 0.45, ty - s * u * 1.5);
          x.lineTo(tx + q * u * 0.53, ty);
          x.fill();
        }
        x.fillRect(tx - u * 0.8, ty - s * u * 1.12 - (s < 0 ? u * 0.1 : 0), u * 1.6, u * 0.1);
        x.fillStyle = d;
        x.fillRect(tx - u * 0.06, ty - s * u * 1.4 - (s < 0 ? u * 0.28 : 0), u * 0.12, u * 0.28);
        x.fillStyle = c;
        x.beginPath();
        x.moveTo(tx - u * 1.02, ty - s * u * 1.6);
        x.quadraticCurveTo(tx, ty - s * u * 1.45, tx + u * 1.02, ty - s * u * 1.6);
        x.lineTo(tx + u * 0.95, ty - s * u * 1.45);
        x.quadraticCurveTo(tx, ty - s * u * 1.33, tx - u * 0.95, ty - s * u * 1.45);
        x.fill();
        x.fillStyle = nt ? '#12080f' : '#3a1a1c';
        x.beginPath();
        x.moveTo(tx - u * 1.12, ty - s * u * 1.7);
        x.quadraticCurveTo(tx, ty - s * u * 1.53, tx + u * 1.12, ty - s * u * 1.7);
        x.lineTo(tx + u * 1.04, ty - s * u * 1.59);
        x.quadraticCurveTo(tx, ty - s * u * 1.45, tx - u * 1.04, ty - s * u * 1.59);
        x.fill();
      };
    x.save();
    x.globalAlpha = 0.32;
    x.beginPath();
    x.rect(0, ty, W, H - ty);
    x.clip();
    x.translate(Math.sin(ts * 1.2) * 1.5, 0);
    T(-0.75);
    x.restore();
    T(1);
    x.globalAlpha = 0.35;
    x.strokeStyle = '#fff';
    x.lineWidth = 1;
    for (const q of [-1, 1])
      for (let k = 0; k < 2; k++) {
        x.beginPath();
        x.ellipse(tx + q * u * 0.6, ty, u * (0.14 + 0.1 * ((ts * 0.4 + k * 0.5) % 1)), u * 0.03, 0, 0, 7);
        x.stroke();
      }
    x.globalAlpha = 1;
  }
  if (!nt)
    for (let i = 0; i < 5; i++) {
      const X = ((i * 0.21 * W + ts * (9 + i * 2)) % (W * 1.2)) - W * 0.1,
        Y = H * (0.17 + 0.035 * i) + Math.sin(ts + i) * 4,
        f = Math.sin(ts * 5 + i * 2),
        u = m * 0.011 * (1 - 0.08 * i);
      x.strokeStyle = 'rgba(60,40,70,.75)';
      x.lineWidth = 1.4;
      x.beginPath();
      x.moveTo(X - u * 1.6, Y - f * u * 0.7);
      x.quadraticCurveTo(X - u * 0.6, Y - u * 0.4, X, Y);
      x.quadraticCurveTo(X + u * 0.6, Y - u * 0.4, X + u * 1.6, Y - f * u * 0.7);
      x.stroke();
    }
  /* ближние ветки с цветами из пяти лепестков */
  const br = vxsL(S, 'branch', g => {
    const R = drvRnd(7),
      fl = [];
    g.lineCap = 'round';
    const gw = (X, Y, a, l, w, d) => {
      const X2 = X + Math.cos(a) * l,
        Y2 = Y + Math.sin(a) * l,
        mx = (X + X2) / 2 + (R() - 0.5) * l * 0.22,
        my = (Y + Y2) / 2 + (R() - 0.5) * l * 0.22;
      for (const [o, c] of [
        [0, nt ? '#120a10' : '#2c1a1c'],
        [-0.24, nt ? '#3a2430' : '#6b4844']
      ]) {
        g.strokeStyle = c;
        g.lineWidth = o ? w * 0.3 : w;
        g.beginPath();
        g.moveTo(X, Y + o * w);
        g.quadraticCurveTo(mx, my + o * w, X2, Y2 + o * w);
        g.stroke();
      }
      if (d > 1)
        for (let k = 0; k < (d > 3 ? 6 : 3); k++) {
          const u = R();
          fl.push([
            X + (X2 - X) * u + (R() - 0.5) * m * 0.03,
            Y + (Y2 - Y) * u + (R() - 0.5) * m * 0.03,
            m * (0.007 + R() * 0.0075),
            R()
          ]);
        }
      if (d < 6 && l > m * 0.012) {
        gw(X2, Y2, a + (R() - 0.5) * 0.6 - 0.1, l * (0.74 + R() * 0.12), w * 0.68, d + 1);
        if (R() < 0.85) gw(X2, Y2, a + (R() < 0.5 ? -1 : 1) * (0.45 + R() * 0.45), l * (0.55 + R() * 0.2), w * 0.55, d + 1);
      }
    };
    gw(-W * 0.02, H * 0.03, 0.3, Math.max(W * 0.14, m * 0.2), m * 0.03, 0);
    gw(W * 1.02, H * 0.1, Math.PI - 0.22, Math.max(W * 0.12, m * 0.17), m * 0.026, 0);
    gw(W * 0.62, -H * 0.02, Math.PI * 0.6, m * 0.16, m * 0.016, 1);
    for (const [X, Y, r, q] of fl) {
      const a0 = q * 6.283,
        hu = 334 + q * 18,
        bk = q < 0.3;
      for (let k = 0; k < 5; k++) {
        const a = a0 + k * 1.2566,
          px = X + Math.cos(a) * r * 0.62,
          py = Y + Math.sin(a) * r * 0.62;
        g.save();
        g.translate(px, py);
        g.rotate(a);
        const gr = g.createLinearGradient(-r * 0.6, 0, r * 0.6, 0);
        gr.addColorStop(0, vxsH(hu, 80, (nt ? 52 : 68) - (bk ? 12 : 0)));
        gr.addColorStop(1, vxsH(hu, 85, (nt ? 74 : 90) - (bk ? 14 : 0)));
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(-r * 0.5, 0);
        g.bezierCurveTo(-r * 0.3, -r * 0.62, r * 0.5, -r * 0.6, r * 0.5, -r * 0.12);
        g.lineTo(r * 0.36, 0);
        g.lineTo(r * 0.5, r * 0.12);
        g.bezierCurveTo(r * 0.5, r * 0.6, -r * 0.3, r * 0.62, -r * 0.5, 0);
        g.fill();
        g.restore();
      }
      g.strokeStyle = vxsH(340, 75, 45, 0.7);
      g.lineWidth = 0.5;
      for (let k = 0; k < 6; k++) {
        const a = a0 + k * 1.05;
        g.beginPath();
        g.moveTo(X, Y);
        g.lineTo(X + Math.cos(a) * r * 0.42, Y + Math.sin(a) * r * 0.42);
        g.stroke();
        g.fillStyle = '#ffd76a';
        g.fillRect(X + Math.cos(a) * r * 0.42 - 0.5, Y + Math.sin(a) * r * 0.42 - 0.5, 1.1, 1.1);
      }
    }
  });
  x.save();
  x.translate(Math.sin(t * 0.9) * m * 0.002 * wind, Math.sin(t * 0.7) * m * 0.0015 * wind);
  x.drawImage(br, 0, 0, W, H);
  x.restore();
  if (nt)
    [
      [0.16, 0.3],
      [0.84, 0.27],
      [0.6, 0.2]
    ].forEach(([a, b], i) => {
      const X = W * a + Math.sin(t * 0.9 + i) * m * 0.006 * wind,
        Y = H * b,
        u = m * 0.024,
        f = 0.85 + 0.15 * Math.sin(ts * 4 + i * 2);
      x.strokeStyle = '#2a1620';
      x.lineWidth = 1;
      x.beginPath();
      x.moveTo(W * a, Y - u * 4);
      x.lineTo(X, Y - u * 1.2);
      x.stroke();
      vxsG(x, X, Y, u * 5, '#ff9a4a', 0.4 * f);
      const g = x.createRadialGradient(X, Y, 0, X, Y, u * 1.3);
      g.addColorStop(0, '#fff0b8');
      g.addColorStop(0.6, '#ff7a3a');
      g.addColorStop(1, '#a3231f');
      x.fillStyle = g;
      x.beginPath();
      x.ellipse(X, Y, u * 0.95, u * 1.15, 0, 0, 7);
      x.fill();
      x.strokeStyle = 'rgba(90,15,15,.5)';
      for (let k = -2; k < 3; k++) {
        x.beginPath();
        x.ellipse(X, Y + k * u * 0.4, u * Math.sqrt(Math.max(0.05, 1 - k * k * 0.17)) * 0.94, u * 0.12, 0, 0, 7);
        x.stroke();
      }
      x.fillStyle = '#1a0c12';
      x.fillRect(X - u * 0.4, Y - u * 1.3, u * 0.8, u * 0.2);
      x.fillRect(X - u * 0.4, Y + u * 1.1, u * 0.8, u * 0.2);
      x.fillRect(X - 0.7, Y + u * 1.3, 1.4, u * 0.8);
    });
  const N = Math.round((V === 2 ? 170 : 70) * Math.min(1, 0.5 + W / 1600) * (B ? Math.min(1, 0.35 + pw) : 1));
  for (let i = 0; i < N; i++) {
    const z = 0.45 + ((i * 7) % 10) / 12,
      X =
        ((((((i * 0.61803) % 1) * W * 1.1 + t * (18 + (i % 6) * 5) * wind * z + Math.sin(t * 1.3 + i) * 20) % (W * 1.1)) +
          W * 1.1) %
          (W * 1.1)) -
        W * 0.05,
      Y = ((((((i * i * 0.7548) % 1) * H * 1.06 + t * (20 + (i % 5) * 6) * z) % (H * 1.06)) + H * 1.06) % (H * 1.06)) - H * 0.03,
      r = m * 0.0085 * z;
    x.save();
    x.translate(X, Y);
    x.rotate(t * (0.8 + (i % 3) * 0.4) + i);
    x.scale(1, 0.35 + 0.6 * Math.abs(Math.sin(t * 1.6 + i)));
    x.fillStyle = vxsH(336 + (i % 4) * 6, 82, (nt ? 70 : 80) + (i % 3) * 5, 0.6 + z * 0.35);
    x.beginPath();
    x.moveTo(-r, 0);
    x.bezierCurveTo(-r * 0.5, -r * 0.9, r * 0.9, -r * 0.8, r, -r * 0.12);
    x.lineTo(r * 0.75, 0);
    x.lineTo(r, r * 0.12);
    x.bezierCurveTo(r * 0.9, r * 0.8, -r * 0.5, r * 0.9, -r, 0);
    x.fill();
    x.restore();
  }
  vxsVig(x, S, nt ? 0.45 : 0.18);
}
/* #вода: 0 — риф, 1 — ночной океан, 2 — бассейн сверху */
function vxsCau(S) {
  const st = S.s,
    w = 150,
    h2 = 94;
  if (!st.cau) {
    st.cau = vxsC(w, h2);
    st.ci = st.cau.getContext('2d').createImageData(w, h2);
  }
  if ((st.cf = (st.cf || 0) + 1) % 2) return st.cau;
  const d = st.ci.data,
    t = S.t * 0.55;
  for (let y = 0, o = 0; y < h2; y++)
    for (let X = 0; X < w; X++, o += 4) {
      const u = (((X / w) * 2) % 1) * 6.2832 - 250,
        v = ((((y / h2) * 2 * S.H) / S.W) % 1) * 6.2832 - 250;
      let a = u,
        b = v,
        c = 1;
      for (let n = 1; n < 5; n++) {
        const q = t * 1.1 * (1 - 3.5 / n),
          a2 = a,
          b2 = b;
        a = u + Math.cos(q - a2) + Math.sin(q + b2);
        b = v + Math.sin(q - b2) + Math.cos(q + a2);
        c += 1 / Math.hypot(u / (Math.sin(a + q) / 0.005), v / (Math.cos(b + q) / 0.005));
      }
      const k = Math.min(1, Math.pow(Math.abs(1.17 - Math.pow(c / 4, 1.4)), 8)) * 255;
      d[o] = d[o + 1] = d[o + 2] = 255;
      d[o + 3] = k;
    }
  st.cau.getContext('2d').putImageData(st.ci, 0, 0);
  return st.cau;
}
/* сцена «Вода» */
function vxsWater(x, S) {
  const { W, H, V, h, t, ts, B, pw, fk } = S,
    m = Math.min(W, H),
    st = S.s,
    act = B ? 0.25 + pw * 0.9 + fk * 0.4 : 1;
  if (V === 2) {
    vxsP(S, x, 'pool', g => {
      const tl = Math.max(20, m * 0.06);
      for (let Y = 0; Y < H; Y += tl)
        for (let X = 0; X < W; X += tl) {
          const n = vxsN(X * 0.13, Y * 0.17);
          g.fillStyle = vxsH(h + n * 10 - 5, 62, 52 + n * 13);
          g.fillRect(X + 0.8, Y + 0.8, tl - 1.6, tl - 1.6);
          g.fillStyle = 'rgba(255,255,255,.12)';
          g.fillRect(X + 0.8, Y + 0.8, tl - 1.6, tl * 0.08);
        }
      g.strokeStyle = vxsH(h, 50, 78, 0.35);
      g.lineWidth = 1.4;
      g.beginPath();
      for (let X = 0; X < W; X += tl) {
        g.moveTo(X, 0);
        g.lineTo(X, H);
      }
      for (let Y = 0; Y < H; Y += tl) {
        g.moveTo(0, Y);
        g.lineTo(W, Y);
      }
      g.stroke();
      g.fillStyle = vxsH(h, 80, 22, 0.75);
      for (const u of [0.25, 0.75]) {
        g.fillRect(W * u - tl * 0.5, 0, tl, H);
      }
      g.fillStyle = vxsV(g, 0, H, [
        [0, vxsH(h, 80, 40, 0.1)],
        [1, vxsH(h + 5, 85, 18, 0.6)]
      ]);
      g.fillRect(0, 0, W, H);
    });
    const L = vxsL(S, 'pool', () => {}),
      n = Math.round(H / 7),
      sh = H / n;
    for (let k = 0; k < n; k++)
      x.drawImage(
        L,
        0,
        k * sh * S.q,
        W * S.q,
        sh * S.q,
        Math.sin(t * 1.6 + k * 0.33) * m * 0.005 * act + Math.sin(t * 0.9 + k * 0.11) * m * 0.004 * act,
        k * sh,
        W,
        sh + 0.8
      );
    const c = vxsCau(S);
    x.save();
    x.globalCompositeOperation = 'overlay';
    x.globalAlpha = 0.95;
    x.drawImage(c, 0, 0, W, H);
    x.globalCompositeOperation = 'lighter';
    x.globalAlpha = 0.22 + fk * 0.15;
    x.drawImage(c, 0, 0, W, H);
    x.restore();
    for (let i = 0; i < 3; i++) {
      const X = W * (0.5 + 0.4 * Math.sin(t * 0.09 * (1 + i * 0.3) + i * 2.1)),
        Y = H * (0.45 + 0.33 * Math.cos(t * 0.08 + i * 2.7)),
        u = m * (0.085 - 0.012 * i),
        a = t * 0.2 + i;
      x.save();
      x.translate(X + u * 0.35, Y + u * 0.4);
      x.globalAlpha = 0.25;
      x.fillStyle = vxsH(h, 80, 12);
      x.beginPath();
      x.arc(0, 0, u, 0, 7);
      x.fill();
      x.restore();
      x.save();
      x.translate(X, Y);
      x.rotate(a);
      for (let k = 0; k < 8; k++) {
        x.fillStyle = k % 2 ? '#fff' : ['#ff4f6d', '#ffc33d', '#41c8ff'][i];
        x.beginPath();
        x.arc(0, 0, u, k * 0.785, (k + 1) * 0.785 + 0.01);
        x.arc(0, 0, u * 0.5, (k + 1) * 0.785 + 0.01, k * 0.785, true);
        x.fill();
      }
      x.rotate(-a);
      const g = x.createRadialGradient(-u * 0.3, -u * 0.35, u * 0.2, 0, 0, u * 1.05);
      g.addColorStop(0, 'rgba(255,255,255,.35)');
      g.addColorStop(0.6, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,.38)');
      x.fillStyle = g;
      x.beginPath();
      x.arc(0, 0, u, 0, 7);
      x.arc(0, 0, u * 0.5, 0, 7, true);
      x.fill();
      x.restore();
    }
    return;
  }
  if (V === 1) {
    const hz = H * 0.46;
    vxsP(S, x, 'sea', g => {
      g.fillStyle = vxsV(g, 0, hz, [
        [0, vxsH(h - 5, 60, 5)],
        [0.6, vxsH(h + 5, 52, 14)],
        [1, vxsH(h + 25, 52, 32)]
      ]);
      g.fillRect(0, 0, W, hz + 1);
      vxsStars(g, W, hz * 0.85, 260, 4, h + 20);
      vxsMoon(g, S, W * 0.5, H * 0.2, m * 0.07, h + 20);
      const cl = vxsT('cl2', 260, 90, (u, v) => {
        const n = vxsF(u * 6 + 4, v * 7, 5);
        return [190, 200, 230, Math.max(0, n - 0.46) * 3.2 * Math.sin(v * 3.14) * 220];
      });
      g.globalAlpha = 0.4;
      g.drawImage(cl, 0, hz * 0.5, W, hz * 0.46);
      g.globalAlpha = 1;
      g.fillStyle = vxsH(h, 40, 4);
      g.beginPath();
      g.moveTo(W * 0.8, hz + 2);
      for (let X = W * 0.8; X <= W; X += 3)
        g.lineTo(X, hz - H * 0.07 * Math.pow((X - W * 0.8) / (W * 0.2), 0.7) * (0.7 + 0.5 * vxsF(X / 20, 2, 3)));
      g.lineTo(W, hz + 2);
      g.fill();
      const lx = W * 0.91,
        ly = hz - H * 0.05,
        u = m * 0.013;
      g.fillStyle = '#d9d4cf';
      g.beginPath();
      g.moveTo(lx - u, ly);
      g.lineTo(lx - u * 0.6, ly - u * 6);
      g.lineTo(lx + u * 0.6, ly - u * 6);
      g.lineTo(lx + u, ly);
      g.fill();
      g.fillStyle = '#b6283a';
      for (const k of [1, 3]) {
        g.fillRect(lx - u * (0.95 - k * 0.07), ly - u * (k + 1) * 1.0, u * (1.9 - k * 0.14), u);
      }
      g.fillStyle = '#17131c';
      g.fillRect(lx - u * 0.8, ly - u * 6.3, u * 1.6, u * 0.3);
      g.fillRect(lx - u * 0.5, ly - u * 7.3, u, u);
      g.beginPath();
      g.moveTo(lx - u * 0.7, ly - u * 7.3);
      g.lineTo(lx, ly - u * 8.2);
      g.lineTo(lx + u * 0.7, ly - u * 7.3);
      g.fill();
    });
    vxsTw(x, S, 20, 0.36, h + 20);
    const lx = W * 0.91,
      ly = hz - H * 0.05 - m * 0.0885,
      a = ts * 0.5;
    x.save();
    x.globalCompositeOperation = 'lighter';
    for (const o of [0, Math.PI]) {
      const k = Math.cos(a + o);
      if (Math.sin(a + o) > -0.2) {
        x.globalAlpha = 0.22;
        const g = x.createLinearGradient(lx, ly, lx + k * W * 0.7, ly);
        g.addColorStop(0, '#fff3c4');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g;
        x.beginPath();
        x.moveTo(lx, ly);
        x.lineTo(lx + k * W * 0.7, ly - H * 0.05);
        x.lineTo(lx + k * W * 0.7, ly + H * 0.05);
        x.fill();
      }
    }
    vxsG(x, lx, ly, m * 0.04, '#fff3c4', 0.5 + 0.5 * Math.max(0, Math.sin(a)));
    x.restore();
    x.fillStyle = vxsV(x, hz, H, [
      [0, vxsH(h + 20, 50, 22)],
      [0.3, vxsH(h + 5, 62, 13)],
      [1, vxsH(h - 5, 70, 5)]
    ]);
    x.fillRect(0, hz, W, H - hz);
    const N = W < 600 ? 20 : 26;
    for (let k = 0; k < N; k++) {
      const u = k / N,
        y = hz + (H - hz) * Math.pow(u, 1.75),
        am = (H - hz) * (0.004 + 0.036 * u * u) * act,
        wl = W * (0.03 + 0.2 * u) * Math.max(1, 500 / W);
      const st2 = Math.max(6, W / 84),
        f = X =>
          y +
          Math.sin((X / wl) * 6.283 + t * (1.3 - 0.5 * u) + k * 1.9) * am +
          Math.sin((X / wl) * 2.1 - t * 0.8 + k) * am * 0.7 +
          Math.sin((X / wl) * 14 + t * 2 + k) * am * 0.16;
      const yb2 = Math.min(H, hz + (H - hz) * Math.pow((k + 4) / N, 1.75) + am * 3);
      x.beginPath();
      x.moveTo(0, yb2);
      for (let X = 0; X < W + st2; X += st2) x.lineTo(X, f(X));
      x.lineTo(W + st2, yb2);
      x.closePath();
      x.fillStyle = vxsH(h + 12 - u * 12, 60, 15 - 9 * u + Math.sin(k * 2.3) * 1.6, 0.9);
      x.fill();
      x.save();
      x.globalCompositeOperation = 'lighter';
      const mw = W * (0.035 + 0.16 * u);
      for (let j = 0; j < (W < 600 ? 8 : 13); j++) {
        const q = vxsN(k * 3.1 + j * 1.7, t * 1.6 + j) - 0.5,
          X = W * 0.5 + q * mw * 2.4,
          Y = f(X),
          l = W * (0.006 + 0.035 * u) * vxsN(j + t * 2, k),
          al = Math.max(0, vxsN(j * 2 + k, t * 2.2) - 0.3) * 1.2;
        x.globalAlpha = al * (0.95 - 0.35 * u);
        x.fillStyle = vxsH(h + 25, 60, 88);
        x.beginPath();
        x.ellipse(X, Y, l, Math.max(0.5, am * 0.2 + 0.4), 0, 0, 7);
        x.fill();
      }
      x.restore();
      if (u > 0.45) {
        x.globalAlpha = 0.16 * u;
        x.strokeStyle = '#eaf6ff';
        x.lineWidth = 0.8 + u;
        x.beginPath();
        let pn = false;
        for (let X = 0; X <= W; X += st2 * 0.6) {
          const c = Math.sin((X / wl) * 6.283 + t * (1.3 - 0.5 * u) + k * 1.9);
          if (c < -0.72) {
            x[pn ? 'lineTo' : 'moveTo'](X, f(X));
            pn = true;
          } else pn = false;
        }
        x.stroke();
        x.globalAlpha = 1;
      }
    }
    {
      const bx = W * (0.3 + 0.04 * Math.sin(ts * 0.05)),
        by = hz + (H - hz) * 0.07 + Math.sin(t * 1.1) * m * 0.003,
        u = m * 0.03,
        r = Math.sin(t * 0.9) * 0.05;
      x.save();
      x.translate(bx, by);
      x.rotate(r);
      x.fillStyle = '#0b0710';
      x.beginPath();
      x.moveTo(-u * 1.2, 0);
      x.quadraticCurveTo(0, u * 0.55, u * 1.3, -u * 0.1);
      x.lineTo(u * 1.05, -u * 0.12);
      x.lineTo(-u * 1.05, -u * 0.12);
      x.fill();
      x.fillRect(-u * 0.04, -u * 2.3, u * 0.08, u * 2.2);
      x.fillStyle = '#d8cfe6';
      x.beginPath();
      x.moveTo(u * 0.08, -u * 2.2);
      x.quadraticCurveTo(u * 1.05, -u * 1.1, u * 0.95, -u * 0.25);
      x.lineTo(u * 0.08, -u * 0.25);
      x.fill();
      x.fillStyle = '#a79fbd';
      x.beginPath();
      x.moveTo(-u * 0.08, -u * 2);
      x.quadraticCurveTo(-u * 0.75, -u * 1, -u * 0.8, -u * 0.25);
      x.lineTo(-u * 0.08, -u * 0.25);
      x.fill();
      x.restore();
      vxsG(x, bx, by - u * 0.3, u * 0.7, '#ffcf7a', 0.7);
    }
    vxsVig(x, S, 0.45);
    return;
  }
  /* риф */
  vxsP(S, x, 'deep', g => {
    g.fillStyle = vxsV(g, 0, H, [
      [0, vxsH(h + 12, 72, 62)],
      [0.3, vxsH(h + 6, 74, 40)],
      [0.7, vxsH(h, 76, 22)],
      [1, vxsH(h - 6, 72, 11)]
    ]);
    g.fillRect(0, 0, W, H);
    vxsG(g, W * 0.55, -H * 0.1, H * 0.8, vxsH(h + 15, 90, 88), 0.75);
    for (let L = 0; L < 3; L++) {
      g.fillStyle = vxsH(h, 60, 27 - L * 6, 0.55);
      g.beginPath();
      g.moveTo(0, H);
      for (let X = 0; X <= W; X += 4)
        g.lineTo(X, H * (0.62 + L * 0.08) - H * 0.16 * vxsF(X / (W * 0.13) + L * 9, L * 3, 4) + H * 0.06);
      g.lineTo(W, H);
      g.fill();
    }
  });
  x.save();
  x.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 9; k++) {
    const X = W * (-0.05 + k * 0.14) + Math.sin(t * 0.22 + k * 1.7) * W * 0.05,
      w = W * (0.02 + 0.018 * (k % 3));
    x.globalAlpha = (0.028 + 0.022 * Math.sin(t * 0.5 + k * 2.3)) * act;
    x.fillStyle = vxsV(x, 0, H * 0.85, [
      [0, vxsH(h + 18, 90, 88)],
      [1, 'rgba(0,0,0,0)']
    ]);
    for (const q of [0.35, 0.7, 1.1, 1.6]) {
      x.beginPath();
      x.moveTo(X - w * 0.3 * q, -5);
      x.lineTo(X + w * 0.3 * q, -5);
      x.lineTo(X + w * (0.5 + 1.9 * q) + W * 0.1, H * 0.85);
      x.lineTo(X + w * (0.5 - 1.9 * q) + W * 0.1, H * 0.85);
      x.fill();
    }
  }
  x.restore();
  const fish = (X, Y, u, d, hue, kind) => {
    const w = Math.sin(ts * 9 + X * 0.05) * 0.28;
    x.save();
    x.translate(X, Y);
    x.scale(d, 1);
    x.fillStyle = vxsH(hue, 85, kind ? 42 : 50);
    x.beginPath();
    x.moveTo(-u * 0.75, 0);
    x.lineTo(-u * 1.35, -u * 0.5 + w * u);
    x.quadraticCurveTo(-u * 1.12, 0, -u * 1.35, u * 0.5 + w * u);
    x.fill();
    x.beginPath();
    x.moveTo(-u * 0.3, -u * 0.4);
    x.quadraticCurveTo(0, -u * 0.95, u * 0.35, -u * 0.4);
    x.fill();
    const g = x.createLinearGradient(0, -u * 0.6, 0, u * 0.6);
    g.addColorStop(0, vxsH(hue, 90, kind ? 58 : 66));
    g.addColorStop(0.6, vxsH(hue - 8, 90, 48));
    g.addColorStop(1, vxsH(hue + 20, 60, 82));
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(u, 0);
    x.quadraticCurveTo(u * 0.3, -u * 0.68, -u * 0.8, -u * 0.06);
    x.quadraticCurveTo(u * 0.3, u * 0.68, u, 0);
    x.fill();
    if (kind) {
      x.fillStyle = 'rgba(255,255,255,.92)';
      for (const q of [0.42, -0.12]) {
        x.beginPath();
        x.ellipse(u * q, 0, u * 0.09, u * (0.42 - 0.08 * Math.abs(q)), 0, 0, 7);
        x.fill();
      }
    }
    x.fillStyle = '#fff';
    x.beginPath();
    x.arc(u * 0.62, -u * 0.1, u * 0.12, 0, 7);
    x.fill();
    x.fillStyle = '#0a0a12';
    x.beginPath();
    x.arc(u * 0.65, -u * 0.1, u * 0.065, 0, 7);
    x.fill();
    x.restore();
  };
  for (let s = 0; s < 3; s++) {
    const d = s % 2 ? -1 : 1,
      cx = ((s * 0.37 * W + ts * W * (0.02 + 0.008 * s)) % (W * 1.5)) - W * 0.25,
      CX = d > 0 ? cx : W - cx,
      CY = H * (0.28 + 0.14 * s) + Math.sin(ts * 0.3 + s) * H * 0.04;
    for (let i = 0; i < (W < 600 ? 9 : 16); i++)
      fish(
        CX + Math.cos(i * 2.4) * m * 0.13 * (0.4 + (i % 5) / 5) + Math.sin(ts * 1.2 + i) * 4,
        CY + Math.sin(i * 2.4) * m * 0.055 * (0.5 + (i % 4) / 4) + Math.cos(ts + i * 1.3) * 3,
        m * (0.008 + 0.002 * (i % 3)),
        d,
        [h + 180, h + 40, 50][s],
        0
      );
  }
  const bed = vxsL(S, 'bed', g => {
    const R = drvRnd(14),
      y = X => H * 0.87 + Math.sin((X / W) * 6) * H * 0.012 + vxsF(X / 70, 3, 3) * H * 0.02;
    g.beginPath();
    g.moveTo(0, H);
    for (let X = 0; X <= W; X += 4) g.lineTo(X, y(X));
    g.lineTo(W, H);
    g.fillStyle = vxsV(g, H * 0.86, H, [
      [0, vxsH(38, 36, 52)],
      [0.3, vxsH(32, 28, 32)],
      [1, vxsH(h, 45, 12)]
    ]);
    g.fill();
    for (let i = 0; i < W * 0.8; i++) {
      g.fillStyle = `rgba(${R() < 0.5 ? '255,240,210' : '30,30,50'},${R() * 0.25})`;
      g.fillRect(R() * W, H * 0.88 + R() * H * 0.12, 1.2, 0.9);
    }
    for (let i = 0; i < Math.max(7, W / 95); i++) {
      const X = R() * W,
        Y = y(X) + H * 0.012,
        u = m * (0.03 + R() * 0.045),
        hu = [h + 150, h + 190, 330, 20, 50, 285][(R() * 6) | 0],
        ty = R();
      if (ty < 0.34) {
        const b = (a, c, ang, l, w, d) => {
          const X2 = a + Math.cos(ang) * l,
            Y2 = c + Math.sin(ang) * l,
            gr = g.createLinearGradient(a, c, X2, Y2);
          gr.addColorStop(0, vxsH(hu, 60, 24 + d * 5));
          gr.addColorStop(1, vxsH(hu, 75, 36 + d * 7));
          g.strokeStyle = gr;
          g.lineCap = 'round';
          g.lineWidth = w;
          g.beginPath();
          g.moveTo(a, c);
          g.lineTo(X2, Y2);
          g.stroke();
          if (d < 4)
            for (let q = 0; q < 2 + (R() < 0.4 ? 1 : 0); q++) b(X2, Y2, ang + (R() - 0.5) * 1.3, l * 0.74, w * 0.76, d + 1);
          else {
            g.fillStyle = vxsH(hu, 80, 78);
            g.beginPath();
            g.arc(X2, Y2, w * 0.75, 0, 7);
            g.fill();
          }
        };
        b(X, Y, -Math.PI / 2 + (R() - 0.5) * 0.3, u * 0.62, u * 0.2, 0);
      } else if (ty < 0.62) {
        for (let k = 0; k < 7; k++) {
          const px = X + (k - 3) * u * 0.28,
            hh = u * (0.8 + R() * 0.9),
            w = u * 0.17,
            gr = g.createLinearGradient(px - w, 0, px + w, 0);
          gr.addColorStop(0, vxsH(hu, 65, 30));
          gr.addColorStop(0.6, vxsH(hu, 75, 55));
          gr.addColorStop(1, vxsH(hu, 65, 34));
          g.fillStyle = gr;
          g.beginPath();
          g.moveTo(px - w * 0.7, Y);
          g.lineTo(px - w, Y - hh);
          g.lineTo(px + w, Y - hh);
          g.lineTo(px + w * 0.7, Y);
          g.fill();
          g.fillStyle = vxsH(hu, 50, 18);
          g.beginPath();
          g.ellipse(px, Y - hh, w, w * 0.4, 0, 0, 7);
          g.fill();
          g.strokeStyle = vxsH(hu, 80, 72);
          g.lineWidth = 1.2;
          g.stroke();
        }
      } else {
        const gr = g.createRadialGradient(X - u * 0.3, Y - u * 0.7, u * 0.1, X, Y - u * 0.3, u);
        gr.addColorStop(0, vxsH(hu, 65, 66));
        gr.addColorStop(1, vxsH(hu, 60, 24));
        g.fillStyle = gr;
        g.beginPath();
        g.ellipse(X, Y - u * 0.25, u, u * 0.72, 0, Math.PI, 7);
        g.fill();
        g.strokeStyle = vxsH(hu, 60, 28, 0.7);
        g.lineWidth = 1;
        for (let k = 0; k < 26; k++) {
          const a = Math.PI + R() * Math.PI,
            rr = R();
          g.beginPath();
          g.arc(X + Math.cos(a) * u * rr * 0.85, Y - u * 0.28 + Math.sin(a) * u * rr * 0.6, u * 0.06, 0, 5);
          g.stroke();
        }
      }
    }
  });
  x.drawImage(bed, 0, 0, W, H);
  const c = vxsCau(S);
  x.save();
  x.beginPath();
  x.rect(0, H * 0.82, W, H * 0.18);
  x.clip();
  x.globalCompositeOperation = 'overlay';
  x.globalAlpha = 0.8 * act;
  x.drawImage(c, 0, H * 0.8, W, H * 0.26);
  x.restore();
  x.lineCap = 'round';
  for (let i = 0; i < Math.max(10, W / 60); i++) {
    const X = (i * 79.3 + ((i * 37) % 50)) % W,
      b = H * 0.9,
      l = H * (0.1 + (((i * 53) % 100) / 100) * 0.17),
      hu = 135 + (i % 4) * 16,
      seg = 12;
    x.strokeStyle = vxsH(hu, 55, 16 + (i % 5) * 5, 0.95);
    for (let k = 0; k < seg; k++) {
      const u = k / seg,
        f = v => X + Math.sin(t * 1.05 + i * 1.7 + v * 3) * l * 0.16 * v * act;
      x.lineWidth = m * 0.011 * (1 - u * 0.8);
      x.beginPath();
      x.moveTo(f(u), b - l * u);
      x.lineTo(f(u + 1 / seg), b - l * (u + 1 / seg));
      x.stroke();
    }
  }
  for (let i = 0; i < 4; i++) {
    const d = i % 2 ? -1 : 1,
      p = ((ts * W * 0.035 * (1 + i * 0.25) + i * W * 0.4) % (W * 1.4)) - W * 0.2;
    fish(
      d > 0 ? p : W - p,
      H * (0.52 + 0.085 * i) + Math.sin(ts * 0.9 + i * 2) * H * 0.018,
      m * (0.026 + 0.006 * (i % 2)),
      d,
      i % 2 ? 28 : h + 170,
      i % 2
    );
  }
  {
    const jx = W * (0.75 + 0.06 * Math.sin(ts * 0.13)),
      jy = H * (0.36 + 0.05 * Math.sin(ts * 0.21)),
      p = Math.sin(ts * 1.5) * 0.5 + 0.5,
      u = m * 0.055;
    x.save();
    x.globalCompositeOperation = 'lighter';
    vxsG(x, jx, jy, u * 2.6, vxsH(h + 90, 90, 65), 0.3 + fk * 0.3);
    for (let k = 0; k < 9; k++) {
      x.strokeStyle = vxsH(h + 80 + k * 5, 80, 74, 0.35);
      x.lineWidth = k % 3 ? 1 : 2.2;
      x.beginPath();
      x.moveTo(jx + (k - 4) * u * 0.2, jy);
      for (let q = 1; q < 9; q++)
        x.lineTo(jx + (k - 4) * u * 0.2 + Math.sin(ts * 1.8 + k + q * 0.7) * u * 0.13, jy + q * u * 0.3 * (1 - 0.1 * p));
      x.stroke();
    }
    const g = x.createRadialGradient(jx, jy - u * 0.3, u * 0.05, jx, jy, u);
    g.addColorStop(0, vxsH(h + 90, 90, 85, 0.65));
    g.addColorStop(1, vxsH(h + 80, 80, 55, 0.25));
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(jx - u * (0.95 + 0.1 * p), jy + u * 0.08);
    x.bezierCurveTo(
      jx - u,
      jy - u * (1.15 - 0.15 * p),
      jx + u,
      jy - u * (1.15 - 0.15 * p),
      jx + u * (0.95 + 0.1 * p),
      jy + u * 0.08
    );
    for (let k = 0; k < 8; k++)
      x.quadraticCurveTo(jx + u * (0.84 - k * 0.24), jy + u * (k % 2 ? -0.02 : 0.22), jx + u * (0.72 - k * 0.24), jy + u * 0.06);
    x.fill();
    x.restore();
  }
  for (let i = 0; i < 34; i++) {
    const q = (t * (0.05 + (i % 5) * 0.014) + i * 0.173) % 1,
      X = ((i * 113.7) % W) + Math.sin(t * 2 + i) * 4,
      Y = H * 0.92 - q * H,
      r = m * (0.0018 + (i % 4) * 0.0013) * (0.7 + q * 0.6);
    x.globalAlpha = 0.55;
    x.strokeStyle = '#fff';
    x.lineWidth = 0.8;
    x.beginPath();
    x.arc(X, Y, r, 0, 7);
    x.stroke();
    x.fillStyle = '#fff';
    x.beginPath();
    x.arc(X - r * 0.35, Y - r * 0.35, r * 0.22, 0, 7);
    x.fill();
  }
  x.globalAlpha = 1;
  vxsVig(x, S, 0.4);
}
/* #огонь: лагерь у гор, пламя идёт за музыкой */
function vxsFire(x, S) {
  const { W, H, V, h, ts, B, pw, fk, hit } = S,
    m = Math.min(W, H),
    st = S.s,
    p = B ? pw : 0.62 + 0.1 * Math.sin(ts * 1.7) * Math.sin(ts * 0.63 + 1),
    blue = V === 1,
    c0 = blue ? 205 : 22,
    by = S.by,
    gl = p * 0.8 + fk * 0.35 + 0.06;
  vxsP(S, x, 'night', g => {
    g.fillStyle = vxsV(g, 0, H, [
      [0, '#05060f'],
      [0.5, blue ? '#0a1428' : '#120d1c'],
      [1, blue ? '#0d1d33' : '#23130f']
    ]);
    g.fillRect(0, 0, W, H);
    vxsStars(g, W, H * 0.6, Math.round((W * H) / 3200), 9, blue ? 210 : 30);
    vxsMount(g, S, by, H * 0.36, 13, {
      rough: 1,
      dir: 1,
      snow: 0.62,
      rk: [blue ? 215 : 250, 24, 6, 6],
      sn: [blue ? 210 : 240, 26, 16, 14],
      haze: 4
    });
  });
  vxsTw(x, S, 24, 0.5, blue ? 210 : 40);
  const tr = vxsRow(S, 'tr', {
    seed: 6,
    y: X => by - H * 0.01 + Math.sin((X / W) * 4) * H * 0.01,
    gap: Math.max(10, m * 0.045),
    h: H * 0.3,
    ground: '#0a0708',
    sprite: k => vxsPine(k),
    skip: X => X > W * 0.3 && X < W * 0.7,
    tint: blue ? 'rgba(6,10,20,.5)' : 'rgba(30,12,8,.45)'
  });
  x.drawImage(tr, 0, 0, W, H);
  x.save();
  x.globalCompositeOperation = 'lighter';
  x.save();
  x.translate(W / 2, by);
  x.scale(Math.max(1, W / H) * 1.1, 1);
  vxsG(x, 0, 0, H * (0.45 + 0.45 * p + 0.12 * fk), vxsH(c0, 100, 50), 0.1 + 0.34 * gl);
  x.restore();
  x.restore();
  vxsP(S, x, 'floor', g => {
    const R = drvRnd(3);
    g.fillStyle = vxsV(g, by - H * 0.03, H, [
      [0, '#1c120f'],
      [0.3, '#0f0a0a'],
      [1, '#050405']
    ]);
    g.beginPath();
    g.moveTo(0, H);
    for (let X = 0; X <= W; X += 4) g.lineTo(X, by - H * 0.012 + vxsF(X / 60, 2, 3) * H * 0.02);
    g.lineTo(W, H);
    g.fill();
    for (let i = 0; i < W * 0.5; i++) {
      g.fillStyle = `rgba(${90 + R() * 60},${60 + R() * 40},${40 + R() * 30},${R() * 0.25})`;
      g.fillRect(R() * W, by + R() * (H - by), 1.6, 1);
    }
  });
  /* сам огонь: много мягких языков */
  const wide = Math.min(W * 0.46, m * 0.75),
    hh = Math.min(H, wide * 1.55) * (0.1 + 0.66 * p + 0.14 * fk) * (V === 2 ? 0.45 : 1),
    n = W < 600 ? 26 : 44,
    tx = vxsT('flame' + (blue ? 1 : 0), 48, 96, (u, v) => {
      const a = (u - 0.5) * 2,
        w = Math.pow(Math.sin(Math.min(1, v * 1.08) * 3.0), 0.75) * (0.25 + 0.75 * v),
        d = Math.abs(a) / Math.max(0.05, w),
        k = Math.max(0, 1 - d),
        e = k * k * (3 - 2 * k) * Math.min(1, v * 2.2) * Math.min(1, (1 - v) * 4);
      const q = Math.min(1, e * 1.2);
      return blue
        ? [255 * Math.pow(q, 3.4) * 0.6, 255 * Math.pow(q, 1.5) * 0.7 + 14, 255, e * 200]
        : [255, 255 * Math.pow(q, 1.5) * 0.78 + 18, 255 * Math.pow(q, 4) * 0.45, e * 200];
    });
  const stone = (X, Y, r, i) => {
    const g = x.createRadialGradient(X, Y - r * 0.5, r * 0.1, X, Y, r * 1.1);
    g.addColorStop(0, vxsH(c0, 30 + 30 * gl, 14 + 22 * gl));
    g.addColorStop(1, '#0b0809');
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(X, Y, r, r * 0.68, Math.sin(i) * 0.3, 0, 7);
    x.fill();
  };
  const fw = wide * 0.36;
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i / 8) * Math.PI;
    stone(W / 2 + Math.cos(a) * fw * 1.35, by + H * 0.012 + Math.sin(a) * fw * 0.2, fw * 0.15, i);
  }
  const log = (X, Y, l, a, r) => {
    x.save();
    x.translate(X, Y);
    x.rotate(a);
    x.fillStyle = vxsV(x, -r, r, [
      [0, vxsH(c0, 55, 10 + 16 * gl)],
      [0.5, '#1c0f0a'],
      [1, '#070404']
    ]);
    x.beginPath();
    x.roundRect ? x.roundRect(-l, -r, l * 2, r * 2, r * 0.8) : x.rect(-l, -r, l * 2, r * 2);
    x.fill();
    x.strokeStyle = 'rgba(0,0,0,.5)';
    x.lineWidth = 1;
    for (let k = 0; k < 5; k++) {
      x.beginPath();
      x.moveTo(-l * 0.9, -r * 0.6 + k * r * 0.3);
      x.lineTo(l * 0.9, -r * 0.55 + k * r * 0.3 + Math.sin(k * 3) * r * 0.15);
      x.stroke();
    }
    x.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 7; k++) {
      x.globalAlpha = (0.25 + 0.6 * vxsN(k * 3 + a * 9, ts * 1.3)) * Math.min(1, 0.3 + gl);
      x.strokeStyle = vxsH(c0 + (blue ? 0 : 8), 100, 58);
      x.lineWidth = r * 0.14;
      x.beginPath();
      x.moveTo(-l * 0.8 + k * l * 0.25, -r * 0.3);
      x.lineTo(-l * 0.72 + k * l * 0.25, r * 0.35);
      x.stroke();
    }
    x.globalAlpha = 1;
    x.fillStyle = vxsH(c0, 60, 26);
    x.beginPath();
    x.ellipse(l * 0.97, 0, r * 0.4, r * 0.92, 0, 0, 7);
    x.fill();
    x.restore();
  };
  log(W / 2 - fw * 0.1, by - fw * 0.06, fw * 0.95, -0.16, fw * 0.12);
  log(W / 2 + fw * 0.12, by - fw * 0.12, fw * 0.9, 0.2, fw * 0.115);
  x.save();
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const X = W / 2 + (vxsN(i * 7.1, 3) - 0.5) * fw * 2.1,
      Y = by + fw * (0.02 + 0.1 * vxsN(i * 3.3, 9)),
      a = (0.35 + 0.65 * vxsN(i * 2, ts * 1.1)) * Math.min(1, 0.35 + gl);
    vxsG(x, X, Y, fw * 0.12, vxsH(c0, 100, 52), a * 0.8);
  }
  if (hh > H * 0.02) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.399,
        r0 = Math.sqrt((i + 0.5) / n),
        k = 1 - r0 * 0.75,
        ph = ts * (1.4 + vxsN(i, 1) * 1.2) + i * 1.7,
        life = ph % 1,
        X = W / 2 + Math.cos(a) * fw * 0.78 * r0 + Math.sin(ts * 2.1 + i) * fw * 0.05,
        hgt = hh * k * (0.55 + 0.75 * vxsN(i * 1.3, ts * 1.9)) * (0.75 + 0.35 * Math.sin(life * 3.14)),
        w = fw * (0.46 + 0.36 * vxsN(i * 5, ts * 0.8)) * (V === 2 ? 0.8 : 1),
        sw = Math.sin(ts * 3.1 + i * 0.9) * w * 0.16 + Math.sin(ts * 1.3 + i) * w * 0.2;
      x.globalAlpha = 0.42 * (0.5 + 0.5 * vxsN(i * 9, ts * 2.4));
      x.save();
      x.translate(X, by + fw * 0.06);
      x.transform(1, 0, (sw / hgt) * -1, 1, 0, 0);
      x.drawImage(tx, -w / 2, -hgt, w, hgt);
      x.restore();
    }
    x.globalAlpha = 1;
    vxsG(x, W / 2, by - hh * 0.16, fw * 0.9, blue ? '#bfe6ff' : '#ffe9a8', 0.28 * gl);
  }
  if (!st.em) st.em = [];
  const want = (V === 2 ? 3 : 1) * (p * p * 1.6 + fk * 5) * (W < 600 ? 0.6 : 1);
  if (p > 0.04)
    for (let k = 0; k < want || (Math.random() < want - Math.floor(want) && k < 1); k++) {
      if (st.em.length > (V === 2 ? 260 : 120)) break;
      st.em.push({
        x: W / 2 + (Math.random() - 0.5) * fw * 1.5,
        y: by - Math.random() * hh * 0.4,
        vx: (Math.random() - 0.5) * m * 0.002 * (1 + fk * 2),
        vy: -m * (0.0025 + Math.random() * 0.005) * (0.6 + p + fk),
        l: 1,
        s: 0.6 + Math.random() * 1.5
      });
      if (k > 6) break;
    }
  st.em = st.em.filter(e => {
    e.x += e.vx + Math.sin(ts * 3 + e.y * 0.03) * m * 0.0009;
    e.y += e.vy;
    e.vy *= 0.994;
    e.l -= 0.006 + Math.random() * 0.012;
    return e.l > 0 && e.y > -9;
  });
  for (const e of st.em) {
    vxsG(x, e.x, e.y, e.s * 4, vxsH(c0 + 6, 100, 55), e.l * 0.5);
    x.globalAlpha = Math.min(1, e.l * 1.5);
    x.fillStyle = vxsH(c0 + 20, 100, 70 + e.l * 18);
    x.fillRect(e.x - e.s * 0.5, e.y - e.s * 0.5, e.s, e.s * 1.3);
    x.globalAlpha = 1;
  }
  x.restore();
  for (let k = 0; k < 10; k++) {
    const q = (ts * 0.07 + k / 10) % 1;
    vxsG(
      x,
      W / 2 + Math.sin(ts * 0.4 + k * 2) * fw * 0.5 * q + q * W * 0.05,
      by - hh * 0.8 - q * H * 0.5,
      fw * (0.35 + q * 0.8),
      '#a59ca2',
      0.1 * (1 - q) * Math.min(1, p * 2)
    );
  }
  x.globalAlpha = 1;
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI;
    stone(W / 2 + Math.cos(a) * fw * 1.4, by + H * 0.02 + Math.sin(a) * fw * 0.22, fw * 0.165, i + 9);
  }
  {
    const X = W / 2 + fw * 2.1,
      Y = by + H * 0.01,
      u = m * 0.034;
    x.fillStyle = '#0b0708';
    x.beginPath();
    x.ellipse(X, Y - u * 0.5, u * 1.1, u * 0.75, 0, 0, 7);
    x.fill();
    x.beginPath();
    x.ellipse(X - u * 0.6, Y - u * 1.5, u * 0.5, u * 0.58, -0.2, 0, 7);
    x.fill();
    x.fillRect(X - u * 0.75, Y - u * 0.9, u * 0.6, u * 0.6);
    x.beginPath();
    x.moveTo(X - u * 0.95, Y - u * 1.8);
    x.lineTo(X - u * 1.02, Y - u * 2.4);
    x.lineTo(X - u * 0.62, Y - u * 2);
    x.moveTo(X - u * 0.4, Y - u * 2);
    x.lineTo(X - u * 0.2, Y - u * 2.4);
    x.lineTo(X - u * 0.15, Y - u * 1.75);
    x.fill();
    x.strokeStyle = '#0b0708';
    x.lineWidth = u * 0.22;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(X + u * 0.9, Y - u * 0.2);
    x.quadraticCurveTo(X + u * 1.8, Y - u * 0.3, X + u * (1.6 + 0.12 * Math.sin(ts * 1.4)), Y - u * 1);
    x.stroke();
    x.globalCompositeOperation = 'lighter';
    x.strokeStyle = vxsH(c0, 100, 58, 0.6 * Math.min(1, gl));
    x.lineWidth = u * 0.08;
    x.beginPath();
    x.arc(X - u * 0.6, Y - u * 1.5, u * 0.5, 2.3, 3.9);
    x.stroke();
    x.beginPath();
    x.ellipse(X, Y - u * 0.5, u * 1.1, u * 0.75, 0, 2.4, 3.8);
    x.stroke();
    if (ts % 5 > 0.15) {
      x.fillStyle = vxsH(c0 + 25, 100, 66);
      x.beginPath();
      x.arc(X - u * 0.85, Y - u * 1.55, u * 0.08, 0, 7);
      x.arc(X - u * 0.6, Y - u * 1.58, u * 0.08, 0, 7);
      x.fill();
    }
    x.globalCompositeOperation = 'source-over';
  }
}
/* #матрица: три глубины знаков над далёким городом из кода */
function vxsMatrix(x, S) {
  const { W, H, V, h, t, ts, B, pw, fk, hit, dt } = S,
    m = Math.min(W, H),
    st = S.s,
    sp = (V === 2 ? 0.5 : 1) * (B ? 0.25 + pw * 1.2 + fk * 0.8 : 1),
    gk = 'gl' + S.hk + V;
  const ch =
    V === 1
      ? '01'
      : 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン0123456789Z:・"=*+-<>¦｜';
  let at = st.at;
  if (!at || st.ak !== gk) {
    const c = vxsC(32 * Math.min(32, ch.length), 32 * Math.ceil(ch.length / 32) * 4),
      g = c.getContext('2d');
    g.font = '700 25px "MS Gothic","Noto Sans Mono CJK JP",ui-monospace,monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const rows = Math.ceil(ch.length / 32);
    for (let b = 0; b < 4; b++)
      for (let i = 0; i < ch.length; i++) {
        const X = (i % 32) * 32 + 16,
          Y = (((i / 32) | 0) + b * rows) * 32 + 17;
        g.shadowColor = vxsH(h, 100, 55);
        g.shadowBlur = b === 3 ? 12 : b === 2 ? 6 : 0;
        g.fillStyle = b === 3 ? vxsH(h, 70, 93) : vxsH(h, 100, [32, 50, 66][b]);
        g.fillText(ch[i], X, Y);
        if (b === 3) g.fillText(ch[i], X, Y);
      }
    at = st.at = { c, rows };
    st.ak = gk;
  }
  vxsP(S, x, 'bg', g => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    g.fillStyle = vxsV(g, 0, H, [
      [0, vxsH(h, 100, 3)],
      [0.6, vxsH(h, 100, 5)],
      [1, '#000']
    ]);
    g.fillRect(0, 0, W, H);
    const R = drvRnd(8);
    g.font = '7px ui-monospace,monospace';
    for (let X = -10; X < W;) {
      const bw = m * (0.05 + R() * 0.08),
        bh = H * (0.1 + R() * R() * 0.42);
      for (let Y = H * 0.84 - bh; Y < H * 0.84; Y += 8)
        for (let cx = X; cx < X + bw - 6; cx += 7) {
          if (R() < 0.8) {
            g.fillStyle = vxsH(h, 100, 20 + R() * 22, 0.3 + (0.5 * (Y - (H * 0.84 - bh))) / bh);
            g.fillText(ch[(R() * ch.length) | 0], cx, Y);
          }
        }
      X += bw + R() * 8;
    }
    g.fillStyle = vxsV(g, H * 0.7, H, [
      [0, 'rgba(0,0,0,0)'],
      [1, '#000']
    ]);
    g.fillRect(0, H * 0.7, W, H * 0.3);
  });
  vxsG(x, W / 2, H * 0.5, H * 0.8, vxsH(h, 100, 40), 0.16 + fk * 0.12);
  const LV =
    V === 2
      ? [
          [12, 0.45],
          [20, 0.85],
          [34, 1]
        ]
      : [
          [11, 0.42],
          [16, 0.8],
          [26, 1]
        ];
  LV.forEach(([fs, al], L) => {
    const n = Math.ceil(W / fs),
      k = 'c' + L;
    if (!st[k] || st[k].length !== n)
      st[k] = Array.from({ length: n }, (_, i) => ({
        y: Math.random() * H * 1.5,
        v: 0.55 + Math.random() * 0.9,
        l: (8 + Math.random() * 16) | 0,
        s: (Math.random() * 999) | 0,
        on: Math.random() < [0.92, 0.75, 0.26][L]
      }));
    const c = st[k];
    x.globalAlpha = al;
    for (let i = 0; i < n; i++) {
      const d = c[i];
      if (!d.on) continue;
      d.y += dt * sp * d.v * H * (0.28 + 0.16 * L);
      if (d.y - d.l * fs > H) {
        d.y = -Math.random() * H * 0.4;
        d.v = 0.55 + Math.random() * 0.9;
        d.s = (Math.random() * 999) | 0;
        d.l = (8 + Math.random() * 16) | 0;
        d.on = Math.random() < [0.92, 0.75, 0.26][L];
      }
      const r0 = Math.floor(d.y / fs);
      for (let j = 0; j < d.l; j++) {
        const r = r0 - j,
          Y = r * fs;
        if (Y < -fs || Y > H) continue;
        const fl = r * 7 + d.s + ((ts * (j ? 1.6 : 9) + r * 0.37 + d.s) | 0) * 13,
          gi = ((fl * 2654435761) >>> 0) % ch.length,
          u = j / d.l,
          b = j === 0 ? 3 : u < 0.3 ? 2 : u < 0.65 ? 1 : 0;
        x.globalAlpha = al * (1 - u * 0.85);
        x.drawImage(
          at.c,
          (gi % 32) * 32,
          (((gi / 32) | 0) + b * at.rows) * 32,
          32,
          32,
          i * fs - fs * 0.12,
          Y - fs * 0.12,
          fs * 1.24,
          fs * 1.24
        );
      }
    }
  });
  x.globalAlpha = 1;
  if (hit && pw > 0.4) st.gl = 5;
  if (st.gl > 0) {
    st.gl--;
    for (let k = 0; k < 4; k++) {
      const Y = Math.random() * H,
        hh = 2 + Math.random() * H * 0.02;
      x.drawImage(S.c, 0, Y * S.q, W * S.q, hh * S.q, (Math.random() - 0.5) * W * 0.03, Y, W, hh);
    }
  }
  x.fillStyle = 'rgba(0,0,0,.16)';
  for (let Y = (ts * 14) % 4; Y < H; Y += 4) x.fillRect(0, Y, W, 1.4);
  const g = x.createRadialGradient(W / 2, H / 2, m * 0.35, W / 2, H / 2, Math.max(W, H) * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,.72)');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
}
/* #лавовая лампа: светящийся воск в стеклянной лампе на полке */
function vxsLava(x, S) {
  const { W, H, V, h, t, ts, B, pw, fk } = S,
    m = Math.min(W, H),
    st = S.s,
    amp = B ? 0.3 + pw + fk * 0.6 : 1,
    lamp = true,
    lw = Math.min(W > H ? W * 0.4 : W * 0.7, H * 0.46),
    lx = (W - lw) / 2,
    top = lamp ? H * 0.06 : 0,
    bot = lamp ? H * 0.8 : H;
  vxsP(S, x, 'room', g => {
    g.fillStyle = vxsV(g, 0, H, [
      [0, vxsH(h, 42, 5)],
      [1, vxsH(h + 20, 46, 10)]
    ]);
    g.fillRect(0, 0, W, H);
    if (lamp) {
      const R = drvRnd(6);
      for (let k = 0; k < Math.ceil(W / 70); k++) {
        g.fillStyle = `rgba(0,0,0,${0.05 + R() * 0.1})`;
        g.fillRect(k * 70, 0, 1.5, H * 0.8);
      }
      g.fillStyle = vxsV(g, H * 0.84, H, [
        [0, '#3b2114'],
        [0.08, '#24130b'],
        [1, '#0d0704']
      ]);
      g.fillRect(0, H * 0.84, W, H * 0.16);
      for (let i = 0; i < 60; i++) {
        g.strokeStyle = `rgba(0,0,0,${R() * 0.3})`;
        g.lineWidth = 0.5 + R();
        g.beginPath();
        const Y = H * (0.85 + R() * 0.15);
        g.moveTo(0, Y);
        g.bezierCurveTo(W * 0.3, Y + R() * 6, W * 0.6, Y - R() * 6, W, Y);
        g.stroke();
      }
      const bk = (X, d) => {
        let cx = X;
        for (let i = 0; i < 9; i++) {
          const w = m * (0.018 + R() * 0.022),
            hh = m * (0.15 + R() * 0.09),
            hu = h + R() * 300;
          if (d < 0 ? cx + w > lx - m * 0.05 : cx + w > W) break;
          g.fillStyle = vxsH(hu, 38, 16 + R() * 12);
          g.fillRect(cx, H * 0.84 - hh, w, hh);
          g.fillStyle = 'rgba(255,255,255,.12)';
          g.fillRect(cx, H * 0.84 - hh, w * 0.14, hh);
          g.fillStyle = vxsH(hu + 30, 60, 45, 0.7);
          g.fillRect(cx + w * 0.2, H * 0.84 - hh * 0.82, w * 0.6, hh * 0.04);
          g.fillRect(cx + w * 0.2, H * 0.84 - hh * 0.2, w * 0.6, hh * 0.03);
          cx += w + 1;
        }
      };
      bk(Math.max(8, lx - m * 0.42), -1);
      const vx = lx + lw + m * 0.2;
      if (vx + m * 0.15 < W) {
        const r = m * 0.11,
          vy = H * 0.84 - r * 0.75;
        g.fillStyle = '#17110f';
        g.fillRect(vx - r * 1.25, H * 0.84 - r * 0.34, r * 2.5, r * 0.34);
        g.save();
        g.translate(vx, H * 0.84 - r * 0.4);
        g.scale(1, 0.26);
        g.fillStyle = '#08070a';
        g.beginPath();
        g.arc(0, 0, r, 0, 7);
        g.fill();
        for (let k = 0; k < 9; k++) {
          g.strokeStyle = 'rgba(255,255,255,.07)';
          g.lineWidth = 1;
          g.beginPath();
          g.arc(0, 0, r * (0.4 + k * 0.065), 0, 7);
          g.stroke();
        }
        g.fillStyle = vxsH(h + 40, 80, 55);
        g.beginPath();
        g.arc(0, 0, r * 0.32, 0, 7);
        g.fill();
        g.restore();
      }
    }
  });
  x.save();
  x.globalCompositeOperation = 'lighter';
  vxsG(x, W / 2, H * 0.5, Math.max(lw, H) * 0.85, vxsH(h, 100, 50), 0.2 + fk * 0.12);
  if (lamp) {
    x.save();
    x.translate(W / 2, H * 0.86);
    x.scale(1, 0.2);
    vxsG(x, 0, 0, lw * 1.3, vxsH(h + 10, 100, 55), 0.45);
    x.restore();
  }
  x.restore();
  const bw = lamp ? 132 : Math.min(150, Math.round(W / 5)),
    bh = lamp ? Math.round((bw * (bot - top)) / lw) : Math.round((bw * H) / W),
    shp = v =>
      lamp
        ? (0.3 + 0.7 * Math.pow(Math.sin(Math.min(1, 0.12 + v * 0.62) * 2.55), 0.9)) * (v > 0.82 ? 1 - (v - 0.82) * 1.1 : 1)
        : 1;
  if (!st.b)
    st.b = Array.from({ length: 11 }, (_, i) => ({
      p: i * 2.1,
      y: (i * 0.37) % 1,
      r: 0.085 + ((i * 7) % 5) * 0.018,
      s: 0.5 + ((i * 3) % 4) * 0.22,
      c: V === 2 && i % 2
    }));
  if (!st.lc || st.lc.width !== bw || st.lc.height !== bh) {
    st.lc = vxsC(bw, bh);
    st.li = st.lc.getContext('2d').createImageData(bw, bh);
  }
  const bs = st.b.map((b, i) => {
    const cy = 0.5 + 0.5 * Math.sin(t * 0.11 * b.s * amp + b.p + Math.sin(t * 0.05 + i)),
      v = 0.06 + 0.86 * cy,
      wd = shp(v) * 0.5;
    return {
      x: (0.5 + Math.sin(t * 0.17 * b.s + b.p * 3) * Math.max(0, wd - 0.17) * 0.8) * bw,
      y: v * bh,
      r: b.r * bw * (1 + fk * 0.12) * (V === 1 ? 0.62 : 0.95),
      c: b.c
    };
  });
  const d = st.li.data,
    A1 = h2r(h + 12, 100, 60),
    A2 = h2r(h - 18, 100, 40),
    A3 = h2r(h + 190, 95, 60),
    A4 = h2r(h + 160, 95, 38);
  for (let y = 0, o = 0; y < bh; y++) {
    const v = y / bh,
      hf = shp(v) * 0.5 * bw,
      base = v > 0.86 ? Math.pow((v - 0.86) / 0.14, 1.6) * 1.5 : 0,
      cap = v < 0.05 ? (0.05 - v) * 16 : 0;
    for (let X = 0; X < bw; X++, o += 4) {
      const ed = hf - Math.abs(X - bw / 2);
      if (ed < 0) {
        d[o + 3] = 0;
        continue;
      }
      let f = base + cap,
        gx = 0,
        gy = base ? -0.02 : 0,
        c = 0;
      for (const b of bs) {
        const dx = X - b.x,
          dy = (y - b.y) * 0.92,
          r2 = dx * dx + dy * dy + 2,
          q0 = (b.r * b.r) / r2,
          q = q0 * q0;
        f += q;
        if (b.c) c += q;
        const k = (q * 4) / r2;
        gx += dx * k;
        gy += dy * k;
      }
      const al = Math.min(1, ed / 2.2) * 255,
        two = V === 2 && c > f * 0.5,
        P = two ? A3 : A1,
        Q = two ? A4 : A2,
        heat = 0.35 + 0.65 * v;
      if (f > 1) {
        const l = Math.hypot(gx, gy) + 1e-4,
          nz = Math.min(1, Math.sqrt(Math.max(0, 1 - 1 / Math.sqrt(f))) * 1.25),
          nx = (gx / l) * (1 - nz),
          ny = (gy / l) * (1 - nz),
          df = Math.max(0, 0.42 + ny * 0.5 + nz * 0.28),
          sp = Math.pow(Math.max(0, -nx * 0.55 - ny * 0.5 + nz * 0.62), 14) * 150,
          rim = Math.min(1, (f - 1) * 2);
        d[o] = Math.min(255, (Q[0] + (P[0] - Q[0]) * df) * (0.6 + heat * 0.75) * (0.75 + 0.25 * rim) + sp);
        d[o + 1] = Math.min(255, (Q[1] + (P[1] - Q[1]) * df) * (0.6 + heat * 0.75) * (0.75 + 0.25 * rim) + sp + heat * 18);
        d[o + 2] = Math.min(255, (Q[2] + (P[2] - Q[2]) * df) * (0.6 + heat * 0.75) * (0.75 + 0.25 * rim) + sp);
        d[o + 3] = al;
      } else {
        const g2 = Math.max(0, f - 0.2) * 0.8,
          k = 0.1 + 0.2 * v + g2 * 0.45;
        d[o] = P[0] * k;
        d[o + 1] = P[1] * k;
        d[o + 2] = P[2] * k;
        d[o + 3] = al * (lamp ? 0.92 : 0.75);
      }
    }
  }
  st.lc.getContext('2d').putImageData(st.li, 0, 0);
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.drawImage(st.lc, lx, top, lw, bot - top);
  for (let i = 0; i < (V === 1 ? 46 : 16); i++) {
    const q = (t * (0.03 + (i % 4) * 0.012) * amp + i * 0.173) % 1,
      v = 1 - q,
      X = lx + lw * (0.5 + (((i * 0.618) % 1) - 0.5) * shp(v) * 0.8),
      Y = top + (bot - top) * v,
      r = m * (V === 1 ? 0.0035 + (i % 5) * 0.002 : 0.0018);
    x.globalAlpha = 0.5;
    x.strokeStyle = vxsH(h + 30, 90, 88);
    x.lineWidth = 0.9;
    x.beginPath();
    x.arc(X, Y, r, 0, 7);
    x.stroke();
    x.fillStyle = '#fff';
    x.beginPath();
    x.arc(X - r * 0.35, Y - r * 0.35, r * 0.22, 0, 7);
    x.fill();
  }
  x.globalAlpha = 1;
  if (lamp) {
    x.save();
    x.beginPath();
    for (let k = 0; k <= 30; k++) {
      const v = k / 30;
      x[k ? 'lineTo' : 'moveTo'](W / 2 - (shp(v) * lw) / 2, top + (bot - top) * v);
    }
    for (let k = 30; k >= 0; k--) {
      const v = k / 30;
      x.lineTo(W / 2 + (shp(v) * lw) / 2, top + (bot - top) * v);
    }
    x.closePath();
    x.strokeStyle = 'rgba(255,255,255,.22)';
    x.lineWidth = 1.6;
    x.stroke();
    x.clip();
    for (const [p, w, a] of [
      [0.16, 0.07, 0.2],
      [0.27, 0.02, 0.14],
      [0.83, 0.035, 0.1]
    ]) {
      x.beginPath();
      for (let k = 2; k <= 28; k++) {
        const v = k / 30,
          X = W / 2 + (p - 0.5) * shp(v) * lw;
        x[k > 2 ? 'lineTo' : 'moveTo'](X, top + (bot - top) * v);
      }
      x.strokeStyle = `rgba(255,255,255,${a})`;
      x.lineWidth = lw * w;
      x.lineCap = 'round';
      x.stroke();
    }
    x.restore();
    const mt = (y0, y1, w0, w1) => {
      const g = x.createLinearGradient(W / 2 - w1, 0, W / 2 + w1, 0);
      [
        [0, '#1c1a20'],
        [0.18, '#8f8a98'],
        [0.32, '#e9e4f0'],
        [0.45, '#6f6a78'],
        [0.75, '#34313a'],
        [0.9, '#9a95a4'],
        [1, '#17151b']
      ].forEach(([a, c]) => g.addColorStop(a, c));
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(W / 2 - w0, y0);
      x.lineTo(W / 2 + w0, y0);
      x.lineTo(W / 2 + w1, y1);
      x.lineTo(W / 2 - w1, y1);
      x.fill();
    };
    const s1 = (shp(1) * lw) / 2,
      s0 = (shp(0) * lw) / 2;
    mt(top - H * 0.05, top + H * 0.012, s0 * 0.6, s0 * 1.04);
    mt(bot - H * 0.006, bot + H * 0.025, s1 * 1.05, s1 * 0.8);
    mt(bot + H * 0.025, H * 0.865, s1 * 0.72, s1 * 1.25);
    x.save();
    x.globalCompositeOperation = 'lighter';
    x.globalAlpha = 0.5;
    vxsG(x, W / 2, bot, s1 * 1.3, vxsH(h + 20, 100, 60), 0.7);
    x.restore();
  } else {
    x.save();
    x.globalCompositeOperation = 'lighter';
    for (const [p, w] of [
      [0.07, 0.04],
      [0.9, 0.025]
    ]) {
      const g = x.createLinearGradient(W * p, 0, W * (p + w), 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, 'rgba(255,255,255,.14)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g;
      x.fillRect(W * p, 0, W * w, H);
    }
    x.restore();
  }
  vxsVig(x, S, 0.35);
}
/* выбирает сцену и рисует её кадр */
function vxsDraw(name, x, S) {
  vxsInit();
  if (name !== 'fire') {
    S.by = 0;
  } else {
    const ft = document.querySelector('footer'),
      r = ft && !ft.classList.contains('full') ? ft.getBoundingClientRect().top : 0;
    S.by = r > S.H * 0.55 ? Math.min(S.H * 0.9, r - S.H * 0.02) : S.H * 0.82;
  }
  const hk = Math.round(S.h / 24),
    n = performance.now();
  if (S.hk === undefined || S.s.hn === undefined || (hk !== S.s.hk && n - S.s.hn > 2500)) {
    S.s.hk = hk;
    S.s.hn = n;
  }
  S.hk = S.s.hk;
  if (name === 'fire') {
    const b = Math.round(S.by / 12);
    if (S.s.byk !== b) {
      S.s.byk = b;
      S.L = {};
      S.s.Lr = S.L;
    }
  }
  ({
    forest: vxsForest,
    snow: vxsSnow,
    rain: vxsRain,
    space: vxsSpace,
    aurora: vxsAurora,
    sakura: vxsSakura,
    water: vxsWater,
    fire: vxsFire,
    matrix: vxsMatrix,
    lava: vxsLava
  })[name](x, S);
}
/* ================= #Ночная поездка (Synthwave и неоновая сетка) в настоящей перспективе ================= */
var DRV;
function drvRnd(sd) {
  return () => {
    sd |= 0;
    sd = (sd + 0x6d2b79f5) | 0;
    let q = Math.imul(sd ^ (sd >>> 15), 1 | sd);
    q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q;
    return ((q ^ (q >>> 14)) >>> 0) / 4294967296;
  };
}
/* пальма картинкой: изогнутый ствол с кольцами и перистые листья, свет со стороны солнца */
function drvPalm(seed) {
  const R = drvRnd(seed),
    c = document.createElement('canvas');
  c.width = 360;
  c.height = 480;
  const x = c.getContext('2d'),
    bx = 180,
    by = 476,
    lean = (R() - 0.5) * 70,
    tx = bx + lean,
    ty = 165 + R() * 25,
    q = (p, a, b, d) => (1 - p) * (1 - p) * a + 2 * p * (1 - p) * b + p * p * d,
    cx = bx - lean * 0.35,
    cy = (by + ty) / 2;
  for (let i = 0; i <= 110; i++) {
    const p = i / 110,
      X = q(p, bx, cx, tx),
      Y = q(p, by, cy, ty),
      w = (p < 0.06 ? 13 - p * 60 : 9.5 - p * 4.2) + (i % 5 === 0 ? 1.2 : 0),
      g = x.createLinearGradient(X - w, 0, X + w, 0);
    g.addColorStop(0, '#0a0413');
    g.addColorStop(0.6, i % 5 === 0 ? '#2a1430' : '#1b0c24');
    g.addColorStop(1, i % 5 === 0 ? '#d9628c' : '#8a3767');
    x.fillStyle = g;
    x.fillRect(X - w, Y - 3, w * 2, 5);
  }
  const n = 15 + Math.floor(R() * 4),
    L = [];
  for (let k = 0; k < n; k++) L.push([-Math.PI * (0.02 + (0.96 * (k + 0.5)) / n) + (R() - 0.5) * 0.22, 105 + R() * 48, R()]);
  L.push([0.25, 90, 0.5], [Math.PI - 0.25, 90, 0.5]);
  L.sort((a, b) => Math.abs(Math.cos(b[0])) - Math.abs(Math.cos(a[0])));
  for (const [a, len, r] of L) {
    const dx = Math.cos(a),
      dy = Math.sin(a),
      ex = tx + dx * len,
      ey = ty + dy * len * 0.62 + len * (0.34 + 0.3 * Math.abs(dx)),
      mx = tx + dx * len * 0.55,
      my = ty + dy * len * 0.95 - 10,
      lit = dx > 0.15,
      N = 44;
    for (let i = 2; i <= N; i++) {
      const p = i / N,
        X = q(p, tx, mx, ex),
        Y = q(p, ty, my, ey),
        X2 = q(Math.min(1, p + 0.02), tx, mx, ex),
        Y2 = q(Math.min(1, p + 0.02), ty, my, ey),
        ta = Math.atan2(Y2 - Y, X2 - X),
        l = (1 - Math.pow(Math.abs(p - 0.42) / 0.62, 2)) * 30 * (0.8 + R() * 0.35) + 3;
      for (const sd of [-1, 1]) {
        const la = ta + sd * (1.02 - 0.45 * p) + 0.12 * (R() - 0.5),
          gx = X + Math.cos(la) * l,
          gy = Y + Math.sin(la) * l + l * 0.28;
        x.strokeStyle = lit && sd < 0 ? (R() < 0.45 ? '#b5487c' : '#4a1d4c') : R() < 0.2 ? '#34163f' : '#140820';
        x.lineWidth = 1.9 - p * 0.8;
        x.beginPath();
        x.moveTo(X, Y);
        x.quadraticCurveTo(X + Math.cos(la) * l * 0.6, Y + Math.sin(la) * l * 0.6, gx, gy);
        x.stroke();
      }
    }
    x.strokeStyle = lit ? '#d9628c' : '#2a1233';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(tx, ty);
    x.quadraticCurveTo(mx, my, ex, ey);
    x.stroke();
  }
  x.fillStyle = '#1d0c22';
  for (let k = 0; k < 4; k++) {
    x.beginPath();
    x.arc(tx - 9 + k * 6, ty + 6 + (k % 2) * 5, 5, 0, 7);
    x.fill();
  }
  return c;
}
/* горы: каждый раз один и тот же хребет, высоты 0..1 */
function drvHills() {
  const mk = (sd, rough) => {
    const R = drvRnd(sd);
    let p = [0.35, 0.35 + R() * 0.2];
    for (let s = 0; s < 8; s++) {
      const o = [];
      for (let i = 0; i < p.length - 1; i++) o.push(p[i], (p[i] + p[i + 1]) / 2 + (R() - 0.5) * rough * Math.pow(0.56, s));
      o.push(p[p.length - 1]);
      p = o;
    }
    return p.map(v => Math.max(0.04, Math.min(1, v)));
  };
  return [mk(5, 0.95), mk(21, 0.8)];
}
/* o: road (пройденный путь), P (палитра), city, palms 0..1, fk (удар), bare (сзади картинка, неба нет) */
function drvScene(x, W, H, t, o) {
  const P = o.P,
    hz = H * 0.6,
    fk = o.fk || 0,
    cxm = W / 2,
    m = Math.min(W, H);
  if (!DRV) DRV = { palms: [1, 2, 3, 4].map(i => drvPalm(i * 37)), hills: drvHills() };
  const A = (a, f) => {
      const s = x.globalAlpha;
      x.globalAlpha = s * a;
      f();
      x.globalAlpha = s;
    },
    LG = (y0, y1, st) => {
      const g = x.createLinearGradient(0, y0, 0, y1);
      st.forEach(([p, c]) => g.addColorStop(p, c));
      return g;
    };
  /* небо */
  if (!o.bare) {
    x.fillStyle = LG(0, hz, [
      [0, P.top],
      [0.5, P.mid],
      [0.86, P.low],
      [1, P.hot]
    ]);
    x.fillRect(0, 0, W, hz + 1);
  }
  for (let i = 0; i < 90; i++) {
    const sx = (i * 73.13) % W,
      sy = (i * i * 7.31) % (hz * 0.62);
    A((0.25 + 0.6 * Math.abs(Math.sin(t * 0.8 + i * 1.7))) * (1 - sy / (hz * 0.75)), () => {
      const r = i % 11 ? Math.max(0.6, m / 700) : Math.max(1, m / 380);
      x.fillStyle = '#fff';
      x.fillRect(sx, sy, r, r);
    });
  }
  const sr = H * 0.22,
    sy = hz - sr * 0.35;
  if (!o.city) {
    A(0.55 + fk * 0.2, () => {
      const g = x.createRadialGradient(cxm, sy, sr * 0.6, cxm, sy, sr * 2.5);
      g.addColorStop(0, P.glow);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, W, hz);
    });
    x.save();
    x.beginPath();
    x.arc(cxm, sy, sr * (1 + fk * 0.03), 0, 7);
    x.rect(0, 0, 0, 0);
    x.clip();
    x.fillStyle = LG(sy - sr, sy + sr * 0.4, [
      [0, P.sun1],
      [1, P.sun2]
    ]);
    let y = sy - sr * 1.05,
      band = 0;
    const stripes = [
      [sy - sr * 0.12, 0.03],
      [sy + sr * 0.02, 0.045],
      [sy + sr * 0.16, 0.06],
      [sy + sr * 0.29, 0.075]
    ];
    for (const [sy0, th] of stripes) {
      x.fillRect(cxm - sr * 1.1, y, sr * 2.2, sy0 - y);
      y = sy0 + sr * th;
      band++;
    }
    if (y < hz) x.fillRect(cxm - sr * 1.1, y, sr * 2.2, hz - y);
    x.restore();
    for (let k = 0; k < 7; k++) {
      const cy = hz * (0.5 + 0.065 * k),
        w = W * (0.1 + 0.07 * ((k * 37) % 5)),
        X = (((k * 0.31 + 0.1) * W * 1.3 + (t * (1.5 + k * 0.5) * W) / 900) % (W + w * 2)) - w;
      A(0.13 + 0.02 * k, () => {
        const g = x.createLinearGradient(X - w, 0, X + w, 0);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.5, k % 2 ? P.glow : P.low);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g;
        x.fillRect(X - w, cy, w * 2, H * 0.006 + (k % 3));
      });
    }
  }
  /* горы, два хребта с дымкой между ними */
  DRV.hills.forEach((hl, L) => {
    const hh = H * (L ? 0.1 : 0.19),
      sh = o.bend * W * (L ? 0.05 : 0.03),
      n = hl.length - 1;
    x.beginPath();
    x.moveTo(-W * 0.1, hz + 1);
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        gap = o.city ? 1 : Math.min(1, Math.abs(u - 0.5) * 3.4 + (L ? 0.16 : 0.08));
      x.lineTo(u * W * 1.2 - W * 0.1 - sh, hz - hl[i] * hh * gap);
    }
    x.lineTo(W * 1.1, hz + 1);
    x.closePath();
    x.fillStyle = LG(
      hz - hh,
      hz,
      L
        ? [
            [0, P.hill2],
            [1, P.hill2b]
          ]
        : [
            [0, P.hill1],
            [1, P.hill1b]
          ]
    );
    x.fill();
    A(L ? 0.75 : 0.35, () => {
      x.strokeStyle = P.glow;
      x.lineWidth = Math.max(0.7, m / 800);
      x.stroke();
    });
  });
  if (o.city) {
    const R = drvRnd(3);
    for (let L = 0; L < 3; L++) {
      let X = -W * 0.06 - o.bend * W * (0.02 + 0.02 * L);
      while (X < W * 1.06) {
        const bw = W * (0.018 + R() * 0.036) * (1 + L * 0.25),
          u = Math.abs((X + bw / 2) / W - 0.5) * 2,
          bh = H * (0.05 + R() * 0.15 + (1 - u) * (1 - u) * 0.3 * (R() * 0.6 + 0.4)) * (L === 0 ? 1.15 : L === 1 ? 0.85 : 0.5),
          by = hz - bh;
        x.fillStyle = LG(by, hz, [
          [0, ['#1c1038', '#130a2a', '#0a0518'][L]],
          [1, ['#4a1c62', '#2c1248', '#170a2a'][L]]
        ]);
        x.fillRect(X, by, bw, bh + 1);
        const r1 = R();
        if (L < 2 && r1 > 0.8) {
          x.fillRect(X + bw * 0.46, by - H * 0.04, Math.max(1, bw * 0.06), H * 0.04);
          if (Math.sin(t * 2.4 + X) > 0) {
            x.fillStyle = '#ff3b5c';
            x.fillRect(X + bw * 0.46 - 1, by - H * 0.04 - 1, 2, 2);
          }
        }
        const cs = Math.max(1.6, W / 330),
          sd = R();
        for (let wy = by + cs * 1.4; wy < hz - cs; wy += cs * 2)
          for (let wx = X + cs * 0.8; wx < X + bw - cs; wx += cs * 1.8) {
            const v = Math.sin(wx * 12.9 + wy * 78.2 + sd * 99) * 43758.5,
              f = v - Math.floor(v);
            if (f > 0.62) {
              A((L === 0 ? 0.35 : 0.75) * (f > 0.97 ? 0.5 + 0.5 * Math.sin(t * 3 + f * 99) : 1), () => {
                x.fillStyle = f > 0.86 ? P.line : f > 0.74 ? '#ffd9a0' : P.glow;
                x.fillRect(wx, wy, cs, cs * 1.15);
              });
            }
          }
        if (L === 1 && r1 < 0.16) {
          A(0.8 + 0.2 * Math.sin(t * 5 + X), () => {
            x.shadowColor = P.line;
            x.shadowBlur = m / 60;
            x.fillStyle = r1 < 0.08 ? P.line : P.sun1;
            x.fillRect(X + bw * 0.3, by + bh * 0.12, Math.max(2, bw * 0.16), bh * 0.35);
            x.shadowBlur = 0;
          });
        }
        X += bw + W * 0.002;
      }
    }
  }
  A(0.55 + fk * 0.3, () => {
    x.fillStyle = LG(hz - H * 0.06, hz + H * 0.015, [
      [0, 'rgba(0,0,0,0)'],
      [0.8, P.glow],
      [1, 'rgba(0,0,0,0)']
    ]);
    x.fillRect(0, hz - H * 0.06, W, H * 0.075);
  });
  /* земля */
  x.fillStyle = LG(hz, H, [
    [0, P.gnd1],
    [0.25, P.gnd2],
    [1, '#030107']
  ]);
  x.fillRect(0, hz, W, H - hz);
  const F = H * 0.9,
    cam = 1.25,
    bend = z => o.bend * W * 0.0011 * z * z * 0.05,
    SX = (X, z) => cxm + (X * F) / z / 1.6 + bend(z),
    SY = z => hz + ((cam * F) / z) * 0.42,
    zN = (cam * F * 0.42) / (H - hz),
    zF = 60;
  const strip = (x0, x1, z0, z1, col) => {
    x.fillStyle = col;
    x.beginPath();
    x.moveTo(SX(x0, z0), SY(z0));
    x.lineTo(SX(x1, z0), SY(z0));
    x.lineTo(SX(x1, z1), SY(z1));
    x.lineTo(SX(x0, z1), SY(z1));
    x.fill();
  };
  const poly = (x0, x1, col) => {
    x.fillStyle = col;
    x.beginPath();
    const Z = [];
    for (let i = 0; i <= 22; i++) Z.push(zN * Math.pow(zF / zN, i / 22));
    Z.forEach((z, i) => x[i ? 'lineTo' : 'moveTo'](SX(x0, z), SY(z)));
    Z.reverse().forEach(z => x.lineTo(SX(x1, z), SY(z)));
    x.fill();
  };
  x.save();
  x.strokeStyle = P.line;
  x.lineWidth = Math.max(0.7, m / 900);
  for (let k = 1; k < 20; k++) {
    const z = Math.max(zN, k * 2 - (o.road % 2)),
      a = Math.max(0, 0.5 - z / 46);
    if (a <= 0) continue;
    A(a, () => {
      x.beginPath();
      x.moveTo(0, SY(z));
      x.lineTo(W, SY(z));
      x.stroke();
    });
  }
  A(0.28, () => {
    for (const sd of [-1, 1])
      for (let k = 0; k < 9; k++) {
        x.beginPath();
        for (let i = 0; i <= 8; i++) {
          const z = zN * Math.pow(zF / zN, i / 8);
          x[i ? 'lineTo' : 'moveTo'](SX(sd * (5 + k * k * 0.7 + k * 1.4), z), SY(z));
        }
        x.stroke();
      }
  });
  x.restore();
  const hw = 3.1;
  poly(
    -hw,
    hw,
    LG(hz, H, [
      [0, P.road1],
      [0.3, '#120b1c'],
      [1, '#07040d']
    ])
  );
  /* небо, отражённое в мокром асфальте */
  x.save();
  x.beginPath();
  x.moveTo(SX(-hw, zN), H);
  x.lineTo(SX(-hw, zF), SY(zF));
  x.lineTo(SX(hw, zF), SY(zF));
  x.lineTo(SX(hw, zN), H);
  x.clip();
  x.globalCompositeOperation = 'lighter';
  A(0.3 + fk * 0.1, () => {
    const g = x.createRadialGradient(cxm, hz, 0, cxm, hz, H * 0.36);
    g.addColorStop(0, P.sun2);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.save();
    x.translate(cxm, hz);
    x.scale(0.5, 1);
    x.translate(-cxm, -hz);
    x.fillRect(0, hz, W * 2, H - hz);
    x.restore();
  });
  for (let k = 0; k < 16; k++) {
    const u = (k * 0.137 + o.road * 0.012) % 1,
      yy = hz + (H - hz) * u * u;
    A(0.07 * (1 - u), () => {
      x.fillStyle = P.sun1;
      x.fillRect(cxm - W * (0.02 + 0.06 * u) + Math.sin(k * 9 + t) * W * 0.006, yy, W * (0.04 + 0.12 * u), 1 + u * 2);
    });
  }
  x.restore();
  x.save();
  x.shadowColor = P.line;
  x.shadowBlur = m / 55;
  poly(-hw - 0.02, -hw + 0.1, P.line);
  poly(hw - 0.1, hw + 0.02, P.line);
  x.restore();
  for (let k = 0; k < 26; k++) {
    const z0 = k * 2.4 - (o.road % 2.4) + zN * 0.2,
      z1 = z0 + 1.1;
    if (z1 < zN || z0 > zF * 0.7) continue;
    A(Math.max(0.1, 1 - z0 / 42), () => strip(-0.07, 0.07, Math.max(zN, z0), z1, '#ffe9c2'));
  }
  /* пальмы и фонари вдоль дороги, сначала дальние; каждый сохраняет свой вид, пока проезжает */
  const step = o.city ? 5 : 3.4 - 1.2 * o.palms,
    first = Math.floor(o.road / step),
    vis = Math.floor((zF * 0.75) / step);
  for (let k = vis; k >= 0; k--) {
    const id = first + k + 1,
      z = id * step - o.road;
    if (z < zN * 0.62) continue;
    const fog = Math.min(1, Math.max(0, (zF * 0.75 - z) / 22)),
      near = Math.min(1, (z - zN * 0.62) / (zN * 0.5)),
      s = F / z / 1.6,
      y = SY(z);
    for (const sd of [-1, 1]) {
      const R = drvRnd(id * 2 + (sd > 0 ? 1 : 0) + 7),
        a = R(),
        b = R(),
        c = R(),
        X = sd * (hw + 1.15 + a * 1.9);
      if (o.city && (id + (sd > 0 ? 1 : 0)) % 2 === 0) {
        const px = SX(sd * (hw + 0.5), z),
          h2 = s * 2.5,
          w = Math.max(0.8, s * 0.05);
        A(fog * near, () => {
          x.strokeStyle = '#1a1026';
          x.lineWidth = w;
          x.beginPath();
          x.moveTo(px, y);
          x.lineTo(px, y - h2);
          x.quadraticCurveTo(px, y - h2 - s * 0.25, px - sd * s * 0.7, y - h2 - s * 0.25);
          x.stroke();
          const lx = px - sd * s * 0.7,
            ly = y - h2 - s * 0.22,
            r = s * 0.8,
            g = x.createRadialGradient(lx, ly, 0, lx, ly, r);
          g.addColorStop(0, '#fff1cf');
          g.addColorStop(0.12, P.sun1);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          x.globalCompositeOperation = 'lighter';
          x.globalAlpha *= 0.7;
          x.fillStyle = g;
          x.fillRect(lx - r, ly - r, r * 2, r * 2);
          x.globalAlpha *= 0.45;
          x.save();
          x.translate(px - sd * s * 0.7, y);
          x.scale(1, 0.18);
          const g2 = x.createRadialGradient(0, 0, 0, 0, 0, s * 1.2);
          g2.addColorStop(0, P.sun1);
          g2.addColorStop(1, 'rgba(0,0,0,0)');
          x.fillStyle = g2;
          x.fillRect(-s * 1.2, -s * 1.2, s * 2.4, s * 2.4);
          x.restore();
          x.globalCompositeOperation = 'source-over';
        });
        continue;
      }
      if (b > 0.35 + 0.65 * o.palms) continue;
      const px = SX(X, z),
        ph = s * (3.1 + c * 1.5),
        pw = ph * 0.75,
        im = DRV.palms[Math.floor(c * 4) % 4],
        sway = Math.sin(t * 1.1 + id * 1.9 + sd) * 0.018 * (1 + fk * 2);
      A(fog * near * 0.5, () => {
        x.fillStyle = '#000';
        x.beginPath();
        x.ellipse(px + sd * s * 0.12, y, s * 0.6, s * 0.07, 0, 0, 7);
        x.fill();
      });
      A(fog * near, () => {
        x.save();
        x.translate(px, y + s * 0.03);
        x.transform(sd > 0 ? -1 : 1, 0, sway, 1, 0, 0);
        x.drawImage(im, -pw / 2, -ph, pw, ph);
        x.restore();
      });
    }
  }
  /* машина впереди и одна навстречу */
  {
    const z = 7.4 + Math.sin(t * 0.23) * 1.5,
      X = 1.35 + Math.sin(t * 0.31) * 0.18,
      s = F / z / 1.6,
      px = SX(X, z),
      y = SY(z) + Math.sin(t * 23) * s * 0.002,
      u = s * 0.95;
    x.save();
    x.translate(px, y);
    A(0.6, () => {
      x.fillStyle = '#000';
      x.beginPath();
      x.ellipse(0, 0, u * 0.95, u * 0.09, 0, 0, 7);
      x.fill();
    });
    x.fillStyle = '#05030a';
    x.fillRect(-u * 0.74, -u * 0.2, u * 0.24, u * 0.2);
    x.fillRect(u * 0.5, -u * 0.2, u * 0.24, u * 0.2);
    x.fillStyle = LG(-u * 0.78, -u * 0.08, [
      [0, '#3b1f52'],
      [0.45, '#1c0f2c'],
      [1, '#0a0612']
    ]);
    x.beginPath();
    x.moveTo(-u * 0.8, -u * 0.12);
    x.lineTo(-u * 0.82, -u * 0.36);
    x.quadraticCurveTo(-u * 0.78, -u * 0.5, -u * 0.6, -u * 0.52);
    x.lineTo(-u * 0.44, -u * 0.78);
    x.quadraticCurveTo(0, -u * 0.86, u * 0.44, -u * 0.78);
    x.lineTo(u * 0.6, -u * 0.52);
    x.quadraticCurveTo(u * 0.78, -u * 0.5, u * 0.82, -u * 0.36);
    x.lineTo(u * 0.8, -u * 0.12);
    x.closePath();
    x.fill();
    x.fillStyle = LG(-u * 0.78, -u * 0.5, [
      [0, P.low],
      [1, '#1a0b2a']
    ]);
    x.beginPath();
    x.moveTo(-u * 0.5, -u * 0.54);
    x.lineTo(-u * 0.38, -u * 0.75);
    x.quadraticCurveTo(0, -u * 0.8, u * 0.38, -u * 0.75);
    x.lineTo(u * 0.5, -u * 0.54);
    x.closePath();
    x.fill();
    x.fillStyle = '#0d0716';
    x.fillRect(-u * 0.72, -u * 0.44, u * 1.44, u * 0.15);
    x.shadowColor = '#ff2b4e';
    x.shadowBlur = (m / 28) * (1 + fk);
    x.fillStyle = '#ff3355';
    x.fillRect(-u * 0.7, -u * 0.42, u * 0.42, u * 0.09);
    x.fillRect(u * 0.28, -u * 0.42, u * 0.42, u * 0.09);
    x.shadowBlur = 0;
    x.fillStyle = '#d8d2e8';
    x.fillRect(-u * 0.15, -u * 0.27, u * 0.3, u * 0.09);
    x.globalCompositeOperation = 'lighter';
    A(0.32 + fk * 0.2, () => {
      for (const sx of [-0.49, 0.49]) {
        const g = x.createLinearGradient(0, 0, 0, u * 0.9);
        g.addColorStop(0, '#ff2b4e');
        g.addColorStop(1, 'rgba(255,43,78,0)');
        x.fillStyle = g;
        x.fillRect(sx * u - u * 0.16, u * 0.02, u * 0.32, u * 0.9);
      }
    });
    x.restore();
  }
  {
    const per = 64,
      z = per - ((o.road * 2.1) % per);
    if (z > zN && z < 46) {
      const s = F / z / 1.6,
        px = SX(-1.45, z),
        y = SY(z);
      x.save();
      x.globalCompositeOperation = 'lighter';
      A(Math.min(1, (46 - z) / 12), () => {
        for (const dx of [-0.42, 0.42]) {
          const lx = px + dx * s,
            ly = y - s * 0.33,
            r = s * 0.5 + m * 0.012,
            g = x.createRadialGradient(lx, ly, 0, lx, ly, r);
          g.addColorStop(0, '#fff');
          g.addColorStop(0.18, '#fff3d0');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          x.fillStyle = g;
          x.fillRect(lx - r, ly - r, r * 2, r * 2);
        }
      });
      x.restore();
    }
  }
  x.fillStyle = LG(H * 0.8, H, [
    [0, 'rgba(0,0,0,0)'],
    [1, 'rgba(0,0,0,.45)']
  ]);
  x.fillRect(0, H * 0.8, W, H * 0.2);
}
function drvHsl(h, s, l) {
  return `hsl(${((h % 360) + 360) % 360} ${s}% ${l}%)`;
}
function drvPal(h, city) {
  return {
    top: drvHsl(h - 35, 70, city ? 5 : 7),
    mid: drvHsl(h - 15, 65, city ? 13 : 20),
    low: drvHsl(h + 25, 72, city ? 30 : 42),
    hot: drvHsl(h + 70, 90, city ? 46 : 62),
    glow: drvHsl(h + 45, 95, 62),
    line: drvHsl(h, 100, 66),
    sun1: drvHsl(50, 100, 68),
    sun2: drvHsl(h + 55, 100, 60),
    hill1: drvHsl(h - 10, 50, 20),
    hill1b: drvHsl(h + 25, 60, 34),
    hill2: drvHsl(h - 20, 55, 9),
    hill2b: drvHsl(h + 5, 55, 17),
    gnd1: drvHsl(h + 20, 60, 20),
    gnd2: drvHsl(h - 15, 60, 7),
    road1: drvHsl(h + 25, 40, 24)
  };
}
/* та же дорога в «Свой фон → Неоновая сетка» в цветах человека */
const cbDraw42 = cbDraw;
cbDraw = function (x, W, H, t, s, st) {
  if (s.k !== 'grid') return cbDraw42(x, W, H, t, s, st);
  const hx = h => {
      const [r, g, b] = cbRgb(h).map(v => v / 255),
        mx = Math.max(r, g, b),
        mn = Math.min(r, g, b),
        d = mx - mn;
      return d ? 60 * (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0;
    },
    mix = (h, k) =>
      `rgb(${cbRgb(h)
        .map(v => Math.round(v * k))
        .join(',')})`,
    [c1, c2, c3] = s.c;
  drvScene(x, W, H, t, {
    road: (t * 4.2 * s.sp) / 5 + 500,
    bend: Math.sin(t * 0.09) * 0.8,
    palms: s.dn / 10,
    fk: 0,
    city: false,
    P: { ...drvPal(hx(c2), false), top: mix(c1, 0.12), mid: mix(c1, 0.4), low: c2, glow: c2, line: c1, sun1: c3, sun2: c2 }
  });
};
/* #консоль простым списком людей */
ADC.f = 'all';
const ADCF = { all: 'Everyone', new: 'New here', ver: 'With a check mark', adm: 'Admins', ban: 'Banned people', scam: 'SCAM' };
/* «5 минут назад» из времени */
function agoT(ts) {
  ts = +ts || 0;
  if (!ts) return '';
  const s = (ts - Date.now()) / 1000,
    U = [
      ['year', 31536e3],
      ['month', 2592e3],
      ['week', 604800],
      ['day', 86400],
      ['hour', 3600],
      ['minute', 60]
    ];
  try {
    const f = new Intl.RelativeTimeFormat(cfg.lang, { numeric: 'auto' });
    for (const [u, n] of U) if (Math.abs(s) >= n) return f.format(Math.round(s / n), u);
    return f.format(0, 'minute');
  } catch (e) {
    return new Date(ts).toLocaleDateString();
  }
}
const adcWho = m =>
  m.role === 'owner'
    ? tr('that’s you')
    : m.ban
      ? m.reason
        ? trf('banned: {r}', { r: m.reason })
        : tr('banned')
      : m.scam
        ? 'SCAM'
        : m.staff && ROLEN[m.staff]
          ? tr(ROLEN[m.staff])
          : m.role === 'admin'
            ? tr('admin')
            : m.vip && ROLEN[m.vip]
              ? tr(ROLEN[m.vip])
              : '';
/* рисует консоль. Ниже дополнена 4 раза, все места: node tools/where.js adcDraw */
function adcDraw() {
  $('adcsheet').classList.toggle('one', !!ADC.uid);
  if (ADC.uid) {
    adcCard();
    return;
  }
  const q = $('adcq').value.trim().toLowerCase().replace(/^@/, ''),
    M = u => ADC.mod[u] || {},
    wk = Date.now() - 7 * 864e5,
    F = {
      all: () => 1,
      new: x => (+x.d.updated || 0) > wk && !M(x.uid).role,
      ver: x => M(x.uid).verified,
      adm: x => M(x.uid).role,
      ban: x => M(x.uid).ban,
      scam: x => M(x.uid).scam
    };
  const L = ADC.list
    .filter(
      x =>
        (q || F[ADC.f](x)) &&
        (!q ||
          String(x.d.name || '')
            .toLowerCase()
            .includes(q) ||
          String(x.d.handle || '')
            .toLowerCase()
            .includes(q) ||
          x.uid.toLowerCase() === q)
    )
    .sort((a, b) => (+b.d.updated || 0) - (+a.d.updated || 0));
  $('adcl').innerHTML =
    `<div class="adcf">${Object.entries(ADCF)
      .map(([k, n]) => {
        const c = ADC.list.filter(F[k]).length;
        return k === 'all' || c || k === ADC.f
          ? `<button class="${!q && ADC.f === k ? 'on' : ''}" data-adcf="${k}">${esc(tr(n))} <i>${c}${k === 'all' && ADC.full ? '+' : ''}</i></button>`
          : '';
      })
      .join('')}</div>` +
    (L.length
      ? `<div class="adcp">${L.slice(0, 80)
          .map(x => {
            const d = x.d,
              m = M(x.uid),
              w = adcWho(m);
            return `<button data-uid="${esc(x.uid)}" class="${m.ban ? 'off' : ''}">${avFr(fdStrip({ name: d.name || d.handle, col: d.col, av: d.av, frame: d.frame }, m), 40)}<span><b>${esc(d.name || d.handle || '?')}${withTag(d, false, () => modTags(m))}</b><small>@${esc(d.handle || '')}${w ? ' · ' + esc(w) : ''}</small></span><em>${esc(agoT(d.updated))}</em></button>`;
          })
          .join('')}</div>`
      : `<p class="adcn">${esc(tr(q ? 'Nobody by that name. Check the spelling or try the @username.' : 'Nobody here yet.'))}</p>`);
}
$('adcl').addEventListener('click', e => {
  const b = e.target.closest('[data-adcf]');
  if (!b) return;
  ADC.f = b.dataset.adcf;
  $('adcq').value = '';
  adcDraw();
});
/* карточка выбранного человека. Ниже дополнена 6 раз, все места: node tools/where.js adcCard */
function adcCard() {
  const x = adcUser();
  if (!x) {
    ADC.uid = '';
    adcDraw();
    return;
  }
  $('adcsheet').classList.add('one');
  const d = x.d || {},
    m = ADC.mod[x.uid] || {},
    self = myUid() === x.uid,
    nm = d.name || d.handle || '?',
    sw = (k, on, t, s) =>
      `<button class="adcr" data-adc="${k}" role="switch" aria-checked="${!!on}"><span><b>${esc(tr(t))}</b><small>${esc(tr(s))}</small></span><i class="adsw${on ? ' on' : ''}"></i></button>`,
    ln = (k, t, s, c) =>
      `<button class="adcr${c || ''}" data-adc="${k}"><span><b>${esc(tr(t))}</b>${s ? `<small>${esc(tr(s))}</small>` : ''}</span><i class="adchv" aria-hidden="true">›</i></button>`;
  let h = `<button class="adcb" data-adc="back">${ico('back')} ${esc(tr('All people'))}</button><div class="adch">${avFr(fdStrip({ name: nm, col: d.col, av: d.av, frame: d.frame }, m), 68)}<div><b>${esc(nm)}${modTags(m)}</b><small>@${esc(d.handle || '')}</small><small>${esc(trf('Followers: {f} · tracks: {t}', { f: +d.fol || 0, t: ADC.tracks.length }))}${d.updated ? ' · ' + esc(trf('profile changed {d}', { d: agoT(d.updated) })) : ''}</small></div></div>${d.status ? `<p class="adcq">${esc(d.status)}</p>` : ''}${d.bio ? `<p class="adcq">${esc(d.bio)}</p>` : ''}`;
  if (ADC.ed) {
    h += `<label class="fld"><span>${esc(tr('Username'))}</span><div class="hdl"><b>@</b><input id="adc_h" maxlength="20" value="${esc(d.handle || '')}" autocomplete="off" autocapitalize="off" spellcheck="false"></div></label><label class="fld"><span>${esc(tr('Name'))}</span><input id="adc_n" class="num txt" maxlength="20" value="${esc(d.name || '')}"></label><label class="fld"><span>${esc(tr('Status'))}</span><input id="adc_s" class="num txt" maxlength="60" value="${esc(d.status || '')}"></label><label class="fld"><span>${esc(tr('About me'))}</span><textarea id="adc_b" maxlength="160" rows="2">${esc(d.bio || '')}</textarea></label><div class="set-actions"><button class="cancel" data-adc="edx">${esc(tr('Cancel'))}</button><button data-adc="eds">${esc(tr('Save'))}</button></div>`;
    $('adcl').innerHTML = h;
    return;
  }
  h += `<div id="adcinf"></div><div class="adcg">${ln('open', 'Open profile')}${ln('edit', 'Edit profile', 'Name, @username, status and bio')}${ln('uid', 'Copy ID')}</div>`;
  h += `<div class="adcg">${sw('ver', m.verified, 'Check mark', 'Shows this is a real person; lets them use their own picture as a background')}${self ? '' : sw('admin', ADC.adm, 'Administrator', 'Can ban people and delete profiles and tracks') + sw('scam', m.scam, 'SCAM mark', 'A red warning on the profile that everyone sees')}</div>`;
  const rs = [
    ['rav', 'Remove photo', d.av],
    ['rcov', 'Remove cover', d.cover],
    ['rstk', 'Remove stickers', (d.stk || []).length],
    ['rfrm', 'Remove frame', d.frame],
    ['rname', 'Reset name and bio', d.name || d.bio || d.status]
  ].filter(r => r[2]);
  if (rs.length)
    h += `<h4>${esc(tr('If something on the profile is inappropriate'))}</h4><div class="adcg">${rs.map(r => ln(r[0], r[1])).join('')}</div>`;
  h +=
    `<h4>${esc(tr('Tracks'))}</h4>` +
    (ADC.tracks.length
      ? `<div class="adcg">${ADC.tracks.map(t => `<div class="adcr st"><span><b>${esc(t.title || '')}</b><small>♥ ${+t.likes || 0}${t.at ? ' · ' + esc(agoT(t.at)) : ''}</small></span><button class="g" data-adct="${esc(t.id)}" aria-label="${esc(tr('Delete'))}">${ico('trash')}</button></div>`).join('')}${ADC.tracks.length > 1 ? ln('trk', 'Delete all tracks', '', ' red') : ''}</div>`
      : `<p class="adcn l">${esc(tr('Hasn’t published anything.'))}</p>`);
  if (!self)
    h += `<h4>${esc(tr(m.ban ? 'This person is banned' : 'If nothing else helps'))}</h4><div class="adcg">${m.ban ? ln('ban', 'Lift the ban', m.reason ? '' : '') + (m.reason ? `<p class="adcq in">${esc(m.reason)}</p>` : '') : `<input id="adc_r" maxlength="120" placeholder="${esc(tr('What for? They will see this'))}">${ln('ban', 'Ban', 'Can’t publish, like, follow or change the profile', ' red')}`}${ln('del', 'Delete profile', 'The @username becomes free. Marks and the ban stay with the account', ' red')}</div><div id="adban"></div>`;
  $('adcl').innerHTML = h;
  adcInfDraw();
}
const adcOpen42 = adcOpen;
adcOpen = async function () {
  ADC.f = 'all';
  $('adcsheet').classList.remove('one');
  await adcOpen42();
};
addEventListener('keydown', e => {
  if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyK' && adcOwner()) {
    e.preventDefault();
    $('adc').hidden ? adcOpen() : hideAnim($('adc'));
  }
});
