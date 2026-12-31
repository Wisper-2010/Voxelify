/* ─── Живые фоны и визуализатор ─── */
/* Живые фоны: рисуются на ходу без файлов в цвете текущего неона (AC), поэтому радуга красит и их */
const BGT = ['fire', 'water', 'rain', 'snow', 'forest', 'space', 'aurora', 'sakura', 'synth', 'matrix', 'lava'];
let tplRaf = 0,
  tplRz = null;
const h2r = (h, s, l) => {
  h = ((h % 360) + 360) % 360;
  s /= 100;
  l /= 100;
  const k = n => (n + h / 30) % 12,
    A = s * Math.min(l, 1 - l),
    f = n => l - A * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [(f(0) * 255) | 0, (f(8) * 255) | 0, (f(4) * 255) | 0];
};
/* остановить живой фон */
function tplStop() {
  cancelAnimationFrame(tplRaf);
  tplRaf = 0;
  if (tplRz) {
    removeEventListener('resize', tplRz);
    tplRz = null;
  }
}
const NM = {
  rain1: 1.8,
  rain2: 0.45,
  snow1: 3,
  snow2: 0.6,
  space1: 1.4,
  space2: 0.6,
  forest1: 3,
  forest2: 4,
  sakura2: 2.6,
  lava1: 2.2
};
/* запустить живой фон */
function tplStart(name, pic, V) {
  V = +V || 0;
  const c = document.createElement('canvas'),
    x = c.getContext('2d');
  $('bgl').appendChild(c);
  let W,
    H,
    fire,
    img,
    pts = [];
  const t0 = performance.now(),
    N = Math.round(
      ({ space: 520, snow: 210, rain: 460, forest: 30, sakura: 90, synth: 110, lava: 9 }[name] || 0) * (NM[name + V] || 1)
    );
  const kq =
    name === 'water'
      ? 5
      : name === 'fire'
        ? Math.max(4, Math.round(innerHeight / 150))
        : name === 'lava'
          ? 4
          : name === 'sakura' || name === 'synth' || name === 'matrix'
            ? 2
            : 4;
  const Q =
    ({ rain: 2.5, snow: 2.5, forest: 2.5, space: 2.5, aurora: 2.2, sakura: 1.5, synth: innerWidth < 700 ? 2.2 : 1.3 }[name] ||
      1) * (navigator.deviceMemory && navigator.deviceMemory <= 2 ? 0.65 : 1);
  const NS = !pic && vxsHas(name) && !cfg.bgs,
    SX = { s: {}, L: {} },
    touch = matchMedia('(pointer:coarse)').matches;
  let qk = 1,
    slow = 0,
    qn = 1;
  tplRz = () => {
    if (NS) {
      W = Math.max(160, innerWidth);
      H = Math.max(90, innerHeight);
      qn = Math.max(
        0.35,
        Math.min(devicePixelRatio || 1, touch ? 1.5 : 1.25, Math.sqrt((touch ? 620000 : 1250000) / (W * H))) * qk
      );
      c.width = Math.round(W * qn);
      c.height = Math.round(H * qn);
      x.setTransform(qn, 0, 0, qn, 0, 0);
      SX.L = {};
      return;
    }
    W = Math.max(160, Math.round(innerWidth / kq));
    H = Math.max(90, Math.round(innerHeight / kq));
    const q = Math.max(1, Math.min(Q, 2200 / W));
    c.width = Math.round(W * q);
    c.height = Math.round(H * q);
    x.setTransform(q, 0, 0, q, 0, 0);
    if (name === 'fire' || name === 'water' || name === 'lava') {
      fire = new Float32Array(W * H);
      img = x.createImageData(W, H);
    }
    pts = Array.from({ length: N }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      z: 0.3 + Math.random() * 0.7,
      p: Math.random() * 6.28
    }));
    sceneInit();
  };
  addEventListener('resize', tplRz);
  let br = [],
    bl = [],
    lan = [],
    drops = [],
    mc = null,
    mx = null,
    mAcc = 0,
    city = [];
  /* постоянные случайные числа, чтобы ветки и город каждый раз были одинаковыми */
  const srand = sd => () => {
    sd |= 0;
    sd = (sd + 0x6d2b79f5) | 0;
    let q = Math.imul(sd ^ (sd >>> 15), 1 | sd);
    q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q;
    return ((q ^ (q >>> 14)) >>> 0) / 4294967296;
  };
  function sceneInit() {
    if (name === 'sakura') {
      const R = srand(7);
      br = [];
      bl = [];
      lan = []; // две ветки вишни из верхних углов
      const grow = (x0, y0, ang, len, w, d) => {
        const x1 = x0 + Math.cos(ang) * len,
          y1 = y0 + Math.sin(ang) * len;
        br.push([x0, y0, x1, y1, w, d]);
        if (d > 5 || len < H * 0.03) {
          for (let k = 0; k < 4; k++)
            bl.push([x1 + (R() - 0.5) * len * 0.9, y1 + (R() - 0.5) * len * 0.7, (0.55 + R() * 0.6) * H * 0.014, R(), d]);
          return;
        }
        if (d > 2 && R() < 0.55)
          for (let k = 0; k < 3; k++)
            bl.push([
              x0 + (x1 - x0) * R() + (R() - 0.5) * 8,
              y0 + (y1 - y0) * R() + (R() - 0.5) * 8,
              (0.5 + R() * 0.5) * H * 0.012,
              R(),
              d
            ]);
        if (d === 2 && lan.length < 3 && R() < 0.5) lan.push([x1, y1, R()]);
        grow(x1, y1, ang + (R() - 0.5) * 0.7 - 0.18, len * (0.7 + R() * 0.12), w * 0.7, d + 1);
        if (R() < 0.8) grow(x1, y1, ang + (R() - 0.5) * 1.1 + 0.55, len * (0.58 + R() * 0.15), w * 0.6, d + 1);
      };
      grow(-W * 0.02, H * 0.05, 0.32, W * 0.17, H * 0.028, 0);
      grow(W * 1.02, H * 0.12, Math.PI - 0.3, W * 0.15, H * 0.024, 0);
      grow(W * 0.66, -H * 0.02, Math.PI * 0.62, H * 0.22, H * 0.016, 2);
    }
    if (name === 'matrix') {
      const fs = V === 2 ? 14 : 10;
      drops = Array.from({ length: Math.ceil(W / fs) }, () => (Math.random() * -H) / fs);
      mc = document.createElement('canvas');
      mc.width = W;
      mc.height = H;
      mx = mc.getContext('2d');
    }
    if (name === 'synth') {
      const R = srand(3);
      city = [];
      let cx = 0;
      while (cx < W) {
        const bw = W * (0.025 + R() * 0.05),
          bh = H * (0.06 + R() * 0.2);
        city.push([cx, bw, bh, R()]);
        cx += bw + W * 0.004;
      }
    }
    if (name === 'lava') {
      mc = document.createElement('canvas');
      mc.width = W;
      mc.height = H;
      mx = mc.getContext('2d');
    }
    if (name === 'lava')
      pts.forEach((b, i) => {
        b.x = W * (0.15 + 0.7 * Math.random());
        b.y = H * Math.random();
        b.r = H * (0.065 + Math.random() * 0.06);
        b.s = 0.15 + Math.random() * 0.35;
        b.c = V === 2 && i % 2;
      });
  }
  tplRz();
  const grad = (a, b) => {
    if (pic) return;
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
  };
  const pine = (px, py, ph, pw, sw) => {
    x.fillRect(px - pw * 0.08, py - ph * 0.15, pw * 0.16, ph * 0.2);
    for (let k = 0; k < 3; k++) {
      const yy = py - ph * 0.15 - k * ph * 0.27,
        ww = pw * (1 - k * 0.25);
      x.beginPath();
      x.moveTo(px - ww / 2, yy);
      x.lineTo(px + (sw * (k + 1)) / 3, yy - ph * 0.45);
      x.lineTo(px + ww / 2, yy);
      x.fill();
    }
  };
  const moon = (cx, cy, r, hh, cold) => {
    const g = x.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 4);
    g.addColorStop(0, `hsla(${hh} 100% ${cold ? 88 : 80}% / .55)`);
    g.addColorStop(1, 'transparent');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    x.fillStyle = `hsl(${hh} ${cold ? 30 : 40}% 94%)`;
    x.beginPath();
    x.arc(cx, cy, r, 0, 6.3);
    x.fill();
    x.fillStyle = `hsla(${hh} 25% 60% / .28)`;
    [
      [-0.3, -0.2, 0.25],
      [0.25, 0.1, 0.2],
      [-0.1, 0.35, 0.15]
    ].forEach(([a, b, c]) => {
      x.beginPath();
      x.arc(cx + a * r, cy + b * r, c * r, 0, 6.3);
      x.fill();
    });
  };
  let sh = null,
    em = [],
    fl = 0,
    fp = 0,
    fk = 0,
    fa = 0,
    fbT = 0,
    fAcc = 0,
    fLast = performance.now(),
    fpal = null,
    fbn = 0,
    fFD = null,
    fTD = null,
    tm = 0;

  /* дополнительные детали поверх каждой сцены: дым, лучи, пузыри, рыбы, город, дома, сова, спутник, ворота, отражения */
  const XS = { sm: [], bu: [], fish: null, gd: [], sat: null, com: null, bird: [], gl: 0, tri: null };
  const xr = srand(11),
    XR = Array.from({ length: 64 }, () => xr());
  const extra = (t, ts, h, pw, fk, hit, B, dt) => {
    const R = XR,
      act = B ? Math.min(1, 0.15 + pw) : 1;
    if (name === 'fire') {
      if (pw > 0.15 && XS.sm.length < 26 && Math.random() < pw * 0.5)
        XS.sm.push({ x: W * (0.15 + Math.random() * 0.7), y: H * 0.55, r: H * 0.03, a: 0.18 * pw }); // дым над пламенем
      XS.sm = XS.sm.filter(s => {
        s.y -= H * 0.0035;
        s.x += Math.sin(t + s.y * 0.05) * 0.3;
        s.r += 0.25;
        s.a *= 0.985;
        return s.a > 0.01 && s.y > -s.r;
      });
      for (const s of XS.sm) {
        const g = x.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
        g.addColorStop(0, `rgba(60,52,50,${s.a})`);
        g.addColorStop(1, 'transparent');
        x.fillStyle = g;
        x.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
      }
    } else if (name === 'water') {
      x.save();
      x.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 5; k++) {
        const cx = W * (0.12 + k * 0.2) + Math.sin(t * 0.25 + k) * W * 0.04,
          w2 = W * (0.03 + 0.02 * R[k]),
          g = x.createLinearGradient(0, 0, 0, H * 0.9);
        g.addColorStop(0, `hsla(${h + 20} 80% 85% / ${(0.05 + 0.05 * Math.sin(t * 0.4 + k * 2)) * (V === 1 ? 0.6 : 1)})`);
        g.addColorStop(1, 'transparent');
        x.fillStyle = g;
        x.beginPath();
        x.moveTo(cx - w2 * 0.4, 0);
        x.lineTo(cx + w2 * 0.4, 0);
        x.lineTo(cx + w2 * 2.2 + W * 0.08, H * 0.9);
        x.lineTo(cx - w2 * 0.6 + W * 0.08, H * 0.9);
        x.fill();
      }
      x.restore(); // лучи света с поверхности
      if (XS.bu.length < 30 && Math.random() < 0.25 * act)
        XS.bu.push({ x: Math.random() * W, y: H + 2, r: 0.6 + Math.random() * 1.8, s: 0.25 + Math.random() * 0.5 });
      XS.bu = XS.bu.filter(b => {
        b.y -= b.s * (H / 160) * (0.5 + act);
        b.x += Math.sin(t * 2 + b.y * 0.1) * 0.2;
        return b.y > -3;
      });
      x.strokeStyle = `hsla(${h + 20} 80% 92% / .55)`;
      x.lineWidth = 0.6;
      for (const b of XS.bu) {
        x.beginPath();
        x.arc(b.x, b.y, b.r, 0, 6.3);
        x.stroke();
      } // пузыри
      if (!XS.fish && Math.random() < 0.004 * (V === 1 ? 2 : 1))
        XS.fish = {
          x: -W * 0.1,
          y: H * (0.35 + Math.random() * 0.45),
          s: W * (0.0012 + Math.random() * 0.001),
          z: 0.6 + Math.random() * 0.6,
          d: Math.random() < 0.5
        };
      if (XS.fish) {
        const f = XS.fish;
        f.x += W * 0.07 * dt * f.z;
        const X = f.d ? f.x : W - f.x,
          dir = f.d ? 1 : -1,
          L = H * 0.05 * f.z,
          Y = f.y + Math.sin(t * 3) * 2;
        x.fillStyle = `hsla(${h} 60% 10% / .55)`;
        x.beginPath();
        x.ellipse(X, Y, L, L * 0.38, 0, 0, 6.3);
        x.fill();
        x.beginPath();
        x.moveTo(X - dir * L * 0.9, Y);
        x.lineTo(X - dir * L * 1.5, Y - L * 0.4 + Math.sin(t * 12) * L * 0.1);
        x.lineTo(X - dir * L * 1.5, Y + L * 0.4 + Math.sin(t * 12) * L * 0.1);
        x.fill();
        if (f.x > W * 1.15) XS.fish = null;
      }
    } // мимо проплывает рыба
    else if (name === 'rain') {
      const by = H * 0.83;
      for (let L = 0; L < 3; L++) {
        let cx = -W * 0.02,
          k = L * 17;
        const lt = [15, 9, 4][L];
        while (cx < W) {
          const bw = W * (0.03 + 0.045 * R[k % 64]) * (1 + L * 0.2),
            bh =
              H *
              (L === 0 ? 0.16 + 0.3 * R[(k + 7) % 64] : L === 1 ? 0.09 + 0.2 * R[(k + 7) % 64] : 0.03 + 0.09 * R[(k + 7) % 64]),
            yy = by - bh,
            g = x.createLinearGradient(0, yy, 0, by);
          g.addColorStop(0, `hsl(${h + 8} 45% ${lt}%)`);
          g.addColorStop(1, `hsl(${h + 18} 45% ${lt + (L === 2 ? 1 : 7)}%)`);
          x.fillStyle = g;
          x.fillRect(cx, yy, bw + 0.4, bh);
          if (R[(k + 3) % 64] > 0.7) {
            x.fillRect(cx + bw * 0.3, yy - H * 0.015, bw * 0.25, H * 0.015);
            if (L < 2) {
              x.fillRect(cx + bw * 0.62, yy - H * 0.05, 0.5, H * 0.05);
              if (((ts * 1.3 + k) | 0) % 2) {
                x.fillStyle = 'hsl(0 100% 62%)';
                x.fillRect(cx + bw * 0.62 - 0.4, yy - H * 0.05 - 0.6, 1.3, 1.3);
              }
            }
          }
          for (let wy = yy + 2.5; wy < by - 2; wy += 2.8)
            for (let wx = cx + 1.6; wx < cx + bw - 1.6; wx += 2.1) {
              const v = Math.sin(wx * 13.1 + wy * 7.7 + k) * 4375.5,
                f = v - Math.floor(v);
              if (f > 0.74) {
                x.fillStyle = `hsla(${f > 0.94 ? h + 170 : f > 0.9 ? h : 42} ${f > 0.9 ? 90 : 80}% ${72 - L * 4}% / ${(L === 0 ? 0.3 : 0.62) * (f > 0.985 ? 0.4 + 0.6 * Math.abs(Math.sin(ts * 2 + wx)) : 1)})`;
                x.fillRect(wx, wy, 1.05, 1.5);
              }
            }
          if (L === 1 && R[(k + 11) % 64] > 0.78) {
            const sh2 = h + (R[(k + 5) % 64] > 0.5 ? 150 : -40),
              fl2 = R[(k + 9) % 64] > 0.8 && Math.sin(ts * 17) > 0.6 ? 0.35 : 1;
            x.save();
            x.shadowColor = `hsl(${sh2} 100% 60%)`;
            x.shadowBlur = 14;
            x.fillStyle = `hsla(${sh2} 100% 68% / ${0.9 * fl2})`;
            x.fillRect(cx + bw * 0.2, yy + bh * 0.2, Math.max(1.4, bw * 0.14), bh * 0.38);
            x.restore();
          }
          cx += bw + W * 0.002;
          k++;
        }
        const hz2 = x.createLinearGradient(0, by - H * 0.28, 0, by);
        hz2.addColorStop(0, 'transparent');
        hz2.addColorStop(1, `hsla(${h + 20} 45% 45% / ${0.2 - L * 0.05})`);
        x.fillStyle = hz2;
        x.fillRect(0, by - H * 0.28, W, H * 0.28);
      }
      x.save();
      x.beginPath();
      x.rect(0, by, W, H - by);
      x.clip();
      x.fillStyle = `hsl(${h} 45% 4%)`;
      x.fillRect(0, by, W, H - by);
      x.globalAlpha = 0.5;
      x.translate(0, by * 2);
      x.scale(1, -1);
      for (let k = 0; k < 12; k++) {
        const y0 = by - (((k + 1) * (H - by)) / 12) * 1.6;
        x.drawImage(
          c,
          0,
          (y0 * c.height) / H,
          c.width,
          (((H - by) / 12) * 1.6 * c.height) / H,
          Math.sin(t * 2.2 + k * 1.3) * (0.4 + k * 0.22),
          by - ((k + 1) * (H - by)) / 12,
          W,
          (H - by) / 12 + 0.4
        );
      }
      x.restore();
      for (let k = 0; k < 9; k++) {
        const hx =
            ((((R[k] * W + ts * (k % 2 ? -1 : 1) * W * (0.02 + 0.02 * R[k + 9])) % (W * 1.2)) + W * 1.2) % (W * 1.2)) - W * 0.1,
          hy = by + (H - by) * (0.12 + 0.2 * (k % 2)),
          red = k % 2;
        x.fillStyle = red ? 'hsla(355 100% 60% / .9)' : 'hsla(48 100% 85% / .9)';
        x.fillRect(hx, hy, 1.3, 0.9);
        x.fillRect(hx + 2.6, hy, 1.3, 0.9);
        const g = x.createLinearGradient(0, hy, 0, hy + H * 0.06);
        g.addColorStop(0, red ? 'hsla(355 100% 60% / .4)' : 'hsla(48 100% 80% / .35)');
        g.addColorStop(1, 'transparent');
        x.fillStyle = g;
        x.fillRect(hx - 0.4, hy, 5, H * 0.06);
      }
      if (XS.gd.length < (V === 1 ? 24 : 12) && Math.random() < 0.06)
        XS.gd.push({ x: Math.random() * W, y: Math.random() * H * 0.6, r: 0.8 + Math.random() * 1.6, v: 0 }); // капли стекают по стеклу
      XS.gd = XS.gd.filter(d => {
        if (Math.random() < 0.02 * act) d.v = 0.6 + Math.random() * 1.2;
        d.y += d.v;
        d.v *= 0.96;
        return d.y < H;
      });
      for (const d of XS.gd) {
        x.fillStyle = `hsla(${h} 60% 85% / .35)`;
        x.beginPath();
        x.ellipse(d.x, d.y, d.r * 0.8, d.r, 0, 0, 6.3);
        x.fill();
        x.fillStyle = 'rgba(255,255,255,.5)';
        x.fillRect(d.x - d.r * 0.3, d.y - d.r * 0.5, 0.6, 0.6);
      }
    } else if (name === 'snow') {
      const gy = i => H * 0.84 + Math.sin((i / W) * 4 + 1) * H * 0.02;
      for (const [hx, s] of [
        [W * 0.08, 1],
        [W * 0.9, 0.85]
      ]) {
        const u = H * 0.06 * s,
          yb = gy(hx) + u * 0.15; // домики с тёплыми окнами и дымом из труб
        x.fillStyle = `hsl(${h} 25% 16%)`;
        x.fillRect(hx - u * 0.8, yb - u, u * 1.6, u);
        x.fillStyle = V === 2 ? `hsl(${h} 25% 30%)` : 'hsl(0 0% 96%)';
        x.beginPath();
        x.moveTo(hx - u, yb - u);
        x.lineTo(hx, yb - u * 1.75);
        x.lineTo(hx + u, yb - u);
        x.fill();
        x.fillStyle = `hsl(${h} 25% 14%)`;
        x.fillRect(hx + u * 0.35, yb - u * 1.7, u * 0.22, u * 0.5);
        const fl = 0.8 + 0.2 * Math.sin(ts * 4 + hx);
        x.fillStyle = `hsla(40 100% 65% / ${fl})`;
        x.fillRect(hx - u * 0.5, yb - u * 0.7, u * 0.38, u * 0.35);
        x.fillRect(hx + u * 0.12, yb - u * 0.7, u * 0.38, u * 0.35);
        const wg = x.createRadialGradient(hx, yb - u * 0.5, 0, hx, yb - u * 0.5, u * 1.6);
        wg.addColorStop(0, `hsla(40 100% 60% / ${0.22 * fl})`);
        wg.addColorStop(1, 'transparent');
        x.fillStyle = wg;
        x.fillRect(hx - u * 1.6, yb - u * 2.1, u * 3.2, u * 3.2);
        for (let k = 0; k < 4; k++) {
          const sy = yb - u * 1.8 - ((ts * 6 + k * 9) % 36) * u * 0.06,
            a2 = 0.18 * (1 - ((ts * 6 + k * 9) % 36) / 36);
          x.fillStyle = `hsla(${h} 20% 80% / ${a2})`;
          x.beginPath();
          x.arc(hx + u * 0.46 + Math.sin(ts + k) * u * 0.2, sy, u * (0.12 + ((ts * 6 + k * 9) % 36) * 0.01), 0, 6.3);
          x.fill();
        }
      }
    } else if (name === 'forest') {
      if (V !== 1) {
        for (let i = 0; i < 40; i++) {
          x.fillStyle = `hsla(${h + 40} 50% 95% / ${(0.2 + 0.5 * Math.abs(Math.sin(ts * 0.6 + i))) * (V === 2 ? 1 : 0.7)})`;
          x.fillRect(R[i] * W, R[(i + 20) % 64] * H * 0.32, 0.55, 0.55);
        }
      } // звёзды над деревьями
      const ox = W * 0.12,
        oy = H * 0.5,
        u = H * 0.03,
        bl = ts % 7 < 0.15;
      x.fillStyle = `hsl(${h} 50% 4%)`;
      x.fillRect(ox - u * 2.2, oy + u * 1.1, u * 4.4, u * 0.35);
      x.beginPath();
      x.ellipse(ox, oy, u * 0.9, u * 1.2, 0, 0, 6.3);
      x.fill();
      x.beginPath();
      x.moveTo(ox - u * 0.8, oy - u * 0.8);
      x.lineTo(ox - u * 0.55, oy - u * 1.5);
      x.lineTo(ox - u * 0.2, oy - u * 1);
      x.moveTo(ox + u * 0.8, oy - u * 0.8);
      x.lineTo(ox + u * 0.55, oy - u * 1.5);
      x.lineTo(ox + u * 0.2, oy - u * 1);
      x.fill(); // сова на ветке
      if (!bl) {
        x.fillStyle = `hsl(${45 + fk * 20} 100% ${60 + fk * 20}%)`;
        x.beginPath();
        x.arc(ox - u * 0.35, oy - u * 0.45, u * 0.2, 0, 6.3);
        x.arc(ox + u * 0.35, oy - u * 0.45, u * 0.2, 0, 6.3);
        x.fill();
      }
      if (V === 2)
        for (let k = 0; k < 6; k++) {
          const mx2 = W * (0.2 + k * 0.13),
            my2 = H * 0.97,
            gl = 0.5 + 0.5 * Math.sin(ts * 1.5 + k * 2);
          const g = x.createRadialGradient(mx2, my2, 0, mx2, my2, H * 0.05);
          g.addColorStop(0, `hsla(${h + 120} 100% 70% / ${0.35 * gl})`);
          g.addColorStop(1, 'transparent');
          x.fillStyle = g;
          x.fillRect(mx2 - H * 0.05, my2 - H * 0.05, H * 0.1, H * 0.1);
          x.fillStyle = `hsla(${h + 120} 100% 75% / ${0.6 + 0.4 * gl})`;
          x.beginPath();
          x.ellipse(mx2, my2 - 1.5, 2.2, 1.2, 0, Math.PI, 6.3);
          x.fill();
        }
    } // светящиеся грибы
    else if (name === 'space') {
      if (V === 0) {
        const px = W * 0.18,
          py = H * 0.78,
          r = H * 0.28,
          a2 = ts * 0.25,
          mx2 = px + Math.cos(a2) * r * 1.55,
          my2 = py + Math.sin(a2) * r * 0.35;
        if (Math.sin(a2) < 0 || mx2 < px - r || mx2 > px + r) {
          x.fillStyle = `hsl(${h + 30} 15% 70%)`;
          x.beginPath();
          x.arc(mx2, my2, r * 0.09, 0, 6.3);
          x.fill();
          x.fillStyle = 'rgba(0,0,0,.45)';
          x.beginPath();
          x.arc(mx2 + r * 0.03, my2 + r * 0.02, r * 0.08, 0, 6.3);
          x.fill();
        }
      } // луна вокруг планеты
      if (V === 2) {
        const px = W * 0.8,
          py = H * 0.3,
          r = H * 0.1;
        x.save();
        x.translate(px, py);
        x.rotate(-0.35);
        x.strokeStyle = `hsla(${h + 60} 70% 75% / .55)`;
        x.lineWidth = 2;
        x.beginPath();
        x.ellipse(0, 0, r * 2, r * 0.45, 0, Math.PI, 6.3);
        x.stroke();
        const g = x.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
        g.addColorStop(0, `hsl(${h + 60} 60% 70%)`);
        g.addColorStop(1, `hsl(${h + 40} 60% 18%)`);
        x.fillStyle = g;
        x.beginPath();
        x.arc(0, 0, r, 0, 6.3);
        x.fill();
        x.beginPath();
        x.ellipse(0, 0, r * 2, r * 0.45, 0, 0, Math.PI);
        x.stroke();
        x.restore();
      } // планета с кольцами
      if (!XS.sat && Math.random() < 0.003) XS.sat = { x: -5, y: H * (0.1 + Math.random() * 0.4) };
      if (XS.sat) {
        const s = XS.sat;
        s.x += W * 0.0009;
        s.y += H * 0.0002;
        x.fillStyle = 'hsl(0 0% 85%)';
        x.fillRect(s.x - 1, s.y - 0.5, 2, 1);
        x.fillStyle = `hsl(${h + 180} 60% 60%)`;
        x.fillRect(s.x - 3.5, s.y - 0.4, 2, 0.8);
        x.fillRect(s.x + 1.5, s.y - 0.4, 2, 0.8);
        if (((ts * 2) | 0) % 2) {
          x.fillStyle = 'hsl(0 100% 65%)';
          x.fillRect(s.x, s.y - 1.5, 1, 1);
        }
        if (s.x > W + 5) XS.sat = null;
      }
    } // спутник с мигающим огоньком
    else if (name === 'sakura') {
      const tx = W * 0.13,
        ty = H * 0.94,
        u = H * 0.12,
        c = V === 1 ? 'hsl(350 60% 22%)' : 'hsl(355 75% 45%)';
      x.fillStyle = c;
      x.fillRect(tx - u * 0.55, ty - u, u * 0.09, u);
      x.fillRect(tx + u * 0.46, ty - u, u * 0.09, u);
      x.fillRect(tx - u * 0.7, ty - u * 0.82, u * 1.4, u * 0.07); // ворота тории в тумане
      x.beginPath();
      x.moveTo(tx - u * 0.85, ty - u * 1.02);
      x.quadraticCurveTo(tx, ty - u * 0.92, tx + u * 0.85, ty - u * 1.02);
      x.lineTo(tx + u * 0.8, ty - u * 0.94);
      x.quadraticCurveTo(tx, ty - u * 0.86, tx - u * 0.8, ty - u * 0.94);
      x.fill();
      if (V === 0) {
        if (XS.bird.length < 5 && Math.random() < 0.006)
          XS.bird.push({ x: -5, y: H * (0.12 + Math.random() * 0.2), s: 0.3 + Math.random() * 0.3, p: Math.random() * 6 });
        XS.bird = XS.bird.filter(b => {
          b.x += b.s * (W / 300);
          return b.x < W + 5;
        });
        x.strokeStyle = 'hsla(330 25% 30% / .7)';
        x.lineWidth = 0.8;
        for (const b of XS.bird) {
          const f = Math.sin(ts * 8 + b.p) * 1.6;
          x.beginPath();
          x.moveTo(b.x - 3, b.y - f);
          x.quadraticCurveTo(b.x - 1.5, b.y - 1, b.x, b.y);
          x.quadraticCurveTo(b.x + 1.5, b.y - 1, b.x + 3, b.y - f);
          x.stroke();
        }
      }
    } // птицы
    else if (name === 'synth') {
      if (!XS.com && (B ? hit && pw > 0.5 : Math.random() < 0.003))
        XS.com = { x: Math.random() * W * 0.6, y: Math.random() * H * 0.2, k: 0 };
      if (XS.com) {
        const s = XS.com;
        s.k++;
        s.x += W * 0.006;
        s.y += H * 0.004;
        const g = x.createLinearGradient(s.x - W * 0.05, s.y - H * 0.036, s.x, s.y);
        g.addColorStop(0, 'transparent');
        g.addColorStop(1, '#fff');
        x.strokeStyle = g;
        x.lineWidth = 1.2;
        x.beginPath();
        x.moveTo(s.x - W * 0.05, s.y - H * 0.036);
        x.lineTo(s.x, s.y);
        x.stroke();
        if (s.k > 35) XS.com = null;
      }
    } // падающая звезда
    else if (name === 'matrix') {
      x.fillStyle = 'rgba(0,0,0,.18)';
      for (let y = 0; y < H; y += 2) x.fillRect(0, y, W, 0.6); // полосы старого экрана
      if (hit && pw > 0.4) XS.gl = 4;
      if (XS.gl > 0) {
        XS.gl--;
        for (let k = 0; k < 3; k++) {
          const yy = Math.random() * H,
            hh = 1 + Math.random() * 4;
          x.drawImage(x.canvas, 0, yy, W, hh, (Math.random() - 0.5) * 8, yy, W, hh);
        }
      }
    } // помехи в такт
    else if (name === 'lava') {
      x.save();
      x.globalCompositeOperation = 'lighter';
      for (const [p, w2] of [
        [0.08, 0.035],
        [0.88, 0.02]
      ]) {
        const g = x.createLinearGradient(W * p, 0, W * (p + w2), 0);
        g.addColorStop(0, 'transparent');
        g.addColorStop(0.5, 'rgba(255,255,255,.07)');
        g.addColorStop(1, 'transparent');
        x.fillStyle = g;
        x.fillRect(W * p, 0, W * w2, H);
      }
      x.restore(); // отражения на стекле
      if (XS.bu.length < 16 && Math.random() < 0.1 * act)
        XS.bu.push({ x: W * (0.2 + Math.random() * 0.6), y: H + 2, r: 0.5 + Math.random() * 1.2, s: 0.2 + Math.random() * 0.4 });
      XS.bu = XS.bu.filter(b => {
        b.y -= b.s * (H / 200);
        return b.y > -3;
      });
      x.fillStyle = `hsla(${h + 30} 100% 85% / .45)`;
      for (const b of XS.bu) {
        x.beginPath();
        x.arc(b.x, b.y, b.r, 0, 6.3);
        x.fill();
      }
    } else if (name === 'aurora') {
      if (V !== 1) {
        const base = i => H * 0.82 - Math.abs(Math.sin((i / W) * 5 + 1)) * H * 0.1 - Math.sin((i / W) * 17) * H * 0.015;
        x.fillStyle = `hsl(${h} 40% 3%)`;
        for (let i = W * 0.03; i < W; i += W * 0.045) {
          const hh = H * (0.06 + 0.05 * R[(i | 0) % 64]);
          pine(i, base(i) + 3, hh, hh * 0.55, 0);
        }
      } // сосны вдоль хребта
      if (!XS.com && (B ? hit && pw > 0.45 : Math.random() < 0.004))
        XS.com = { x: Math.random() * W * 0.6, y: Math.random() * H * 0.2, k: 0 };
      if (XS.com) {
        const s = XS.com;
        s.k++;
        s.x += 3.2;
        s.y += 1.3;
        x.strokeStyle = `hsla(${h + 60} 100% 92% / ${1 - s.k / 34})`;
        x.lineWidth = 1;
        x.beginPath();
        x.moveTo(s.x - 20, s.y - 8);
        x.lineTo(s.x, s.y);
        x.stroke();
        if (s.k > 34) XS.com = null;
      }
    }
  };
  const loop = () => {
    tplRaf = requestAnimationFrame(loop);
    if (SAVER && performance.now() - fLast < 1000) return;
    if (NS && performance.now() - fLast < (touch ? 30 : 19)) return;
    if (!NS && cfg.bgs && performance.now() - fLast < 33) return;
    const now = performance.now(),
      dt = Math.min(0.1, (now - fLast) / 1000),
      ts = (now - t0) / 1000,
      h = hexHue(AC);
    fLast = now;
    x.clearRect(0, 0, W, H);
    /* Общее для всех фонов: pw — сила музыки 0..1 (громкость и бас), fk — удар бочки, hit — удар в этом кадре. С «Реакцией на ритм» тишина замирает (нет огня и дождя), тихая музыка — мягкое движение, сильный бас — полная мощь */
    const B = cfg.bgbeat !== 'off';
    let tg = 1,
      hit = false;
    if (!B) {
      if (name === 'fire') tg = 0.6 + 0.1 * Math.sin(ts * 1.7) * Math.sin(ts * 0.63 + 1);
    } else {
      let lv = 0,
        bs = 0;
      if (an2 && ctx && ctx.state === 'running' && !a.paused && a.readyState > 1) {
        fFD = fFD || new Uint8Array(an2.frequencyBinCount);
        fTD = fTD || new Float32Array(an2.fftSize);
        an2.getFloatTimeDomainData(fTD);
        let s = 0;
        for (let k = 0; k < fTD.length; k++) s += fTD[k] * fTD[k];
        lv = Math.pow(Math.max(0, Math.min(1, (20 * Math.log10(Math.sqrt(s / fTD.length) + 1e-6) + 46) / 36)), 1.3); // громкость: −46 дБ = 0, −10 дБ = 1
        an2.getByteFrequencyData(fFD);
        const bh = ctx.sampleRate / an2.fftSize;
        let m = 0,
          c = 0;
        for (let k = Math.max(1, Math.round(35 / bh)); k <= Math.round(170 / bh); k++) {
          m += fFD[k];
          c++;
        } // басовая полоса примерно 35–170 Гц
        bs = Math.max(0, Math.min(1, (m / Math.max(1, c) - 90) / 130));
      }
      tg = Math.min(1, lv * (0.7 + 0.4 * bs)); // громкость задаёт основу, сильный бас её поднимает
      const fx = bs - fa;
      fa += (bs - fa) * Math.min(1, dt * 3.5);
      if (fx > 0.07 && bs > 0.25 && now - fbT > 110) {
        fk = Math.min(1, 0.6 + fx * 3);
        fbT = now;
        fbn = 4;
        hit = true;
      }
    } // удар бочки: бас выше своего недавнего среднего
    fk *= Math.exp(-dt * 6);
    tg = Math.min(1, tg + fk * 0.4);
    if (tg < 0.04) tg = 0;
    fp += (tg - fp) * (1 - Math.exp(-dt * (tg > fp ? 28 : 2.4)));
    if (fp < 0.01 && !tg) fp = 0;
    tm += dt * (B ? Math.min(1.5, fp * 1.4 + fk * 0.6) : 1); // часы сцены: замедляются и останавливаются вместе с музыкой
    const pw = fp,
      t = name === 'fire' ? ts : tm;
    if (NS) {
      Object.assign(SX, { W, H, V, h, t, ts, B, pw, fk, hit, dt, q: qn, c });
      const t1 = performance.now();
      vxsDraw(name, x, SX);
      const ms = performance.now() - t1;
      slow = slow * 0.92 + ms * 0.08;
      if (slow > (touch ? 24 : 17) && qk > 0.5 && ts > 4) {
        qk *= 0.82;
        slow = 0;
        tplRz();
      }
    } // подробные сцены
    else if (name === 'fire') {
      // огонь: поле тепла поднимается, качается и остывает; сила идёт за музыкой (тишина — нет огня, удар баса — вспышка)
      const ft = document.querySelector('footer'),
        off = Math.max(
          0,
          Math.min(
            Math.round(H * 0.45),
            ft ? Math.round(((innerHeight - ft.getBoundingClientRect().top) / innerHeight) * H) : Math.round(H * 0.2)
          )
        ),
        by = H - 1 - off; // огонь горит на верхнем крае панели плеера
      const live = fp > 0,
        hr = Math.max(6, (by + 1) * (0.06 + 0.74 * Math.pow(fp, 1.25)) * (V === 2 ? 0.38 : 1)),
        S = live ? Math.min(255, 140 + fp * 115 + fk * 45) : 0,
        cool = live ? ((S - 18) * 2) / hr : 9;
      fAcc += dt;
      let st = 0;
      while (fAcc >= 1 / 60 && st < 3) {
        fAcc -= 1 / 60;
        st++;
        for (let i = 0; i < W; i++) {
          // ряд топлива: языки тепла вдоль низа
          const sn =
            0.5 + (0.5 * (Math.sin(i * 0.37 + t * 9) + Math.sin(i * 0.13 - t * 6.1) + Math.sin(i * 0.71 + t * 13.7))) / 3;
          let v = live ? S * Math.max(0, Math.min(1, (sn + fp * 0.6 - 0.42) * 1.9 + Math.random() * 0.2)) : 0;
          if (fbn > 0 && live && sn + fk * 0.5 > 0.5) v = Math.max(v, S * (0.8 + Math.random() * 0.2)); // огненный шар в такт
          for (let y = by - 2; y < H; y++) fire[y * W + i] = y < by ? v * 0.9 : y < by + 2 ? v : S * 0.8;
        }
        if (fbn > 0) fbn--;
        for (let y = 0; y < by - 2; y++) {
          const o = (y + 1) * W,
            o2 = (y + 2) * W,
            wd = Math.round(Math.sin(t * 1.4 + y * 0.045) * 1.3 + Math.sin(t * 0.7 - y * 0.02) * 0.8);
          for (let i = 0; i < W; i++) {
            const sx = Math.min(W - 1, Math.max(0, i + wd + (((Math.random() * 3) | 0) - 1))),
              l = sx > 0 ? sx - 1 : sx,
              r = sx < W - 1 ? sx + 1 : sx;
            const cm =
                0.45 +
                0.75 * (0.5 + 0.5 * Math.sin(i * 0.33 + y * 0.12 - t * 9) * Math.sin(i * 0.19 - y * 0.05 + t * 3.3)) +
                Math.random() * 0.4, // остывание меняется плавно: вертикальные языки пламени
              h = (fire[o + l] + fire[o + sx] + fire[o + r] + fire[o2 + sx]) * 0.25 - cool * cm;
            fire[y * W + i] = h > 0 ? h : 0;
          }
        }
      }
      if (!fpal) {
        fpal = new Uint8ClampedArray(1024);
        for (let k = 0; k < 256; k++) {
          const e = k / 255;
          {
            const R = Math.min(255, e * 2.7 * 255),
              G = Math.max(0, Math.min(255, (e - 0.26) * 2.2 * 255)),
              Bl = Math.max(0, Math.min(255, (e - 0.72) * 3.6 * 255));
            fpal[k * 4] = V === 1 ? Bl : R;
            fpal[k * 4 + 1] = V === 1 ? G * 0.9 + R * 0.1 : G;
            fpal[k * 4 + 2] = V === 1 ? R : Bl;
          }
          fpal[k * 4 + 3] = Math.min(255, Math.pow(e * 1.7, 1.3) * 255);
        }
      }
      const d = img.data;
      for (let k = 0, n = W * H; k < n; k++) {
        const q = Math.min(255, fire[k] | 0) * 4,
          o = k * 4;
        d[o] = fpal[q];
        d[o + 1] = fpal[q + 1];
        d[o + 2] = fpal[q + 2];
        d[o + 3] = fpal[q + 3];
      }
      x.putImageData(img, 0, 0);
      x.globalCompositeOperation = 'lighter';
      const ga = fp * 0.18 + fk * 0.22;
      if (ga > 0.005) {
        x.save();
        x.translate(W / 2, by);
        x.scale(Math.max(1, W / H) * 1.3, 1);
        const gl = x.createRadialGradient(0, 0, 0, 0, 0, H * (0.5 + 0.6 * fp));
        gl.addColorStop(0, V === 1 ? `rgba(40,120,255,${ga})` : `rgba(255,110,25,${ga})`);
        gl.addColorStop(1, V === 1 ? 'rgba(0,60,255,0)' : 'rgba(255,60,0,0)');
        x.fillStyle = gl;
        x.fillRect(-H * 3, -H * 2, H * 6, H * 2 + 2);
        x.restore();
      } // свечение, вспышки на ударах
      for (
        let k = fp > 0.05 ? Math.round((fp * fp * 1.6 + fk * 5) * (V === 2 ? 3 : 1)) : 0;
        k > 0 && em.length < (V === 2 ? 220 : 90);
        k--
      )
        em.push({
          x: Math.random() * W,
          y: by - Math.random() * H * 0.05,
          vx: (Math.random() - 0.5) * (0.5 + fk * 1.6),
          vy: -(0.7 + Math.random() * 1.5) * (0.5 + fp * 1.1 + fk * 0.9),
          l: 1
        }); // искры
      em = em.filter(p => {
        p.x += p.vx + Math.sin(t * 3 + p.y * 0.1) * 0.2;
        p.y += p.vy;
        p.vy *= 0.995;
        return (p.l -= (0.011 + Math.random() * 0.02) * (V === 2 ? 0.45 : 1)) > 0 && p.y > -4;
      });
      for (const p of em) {
        x.fillStyle = `hsla(${(V === 1 ? 205 : 28) + p.l * 22} 100% ${55 + p.l * 20}% / ${Math.min(0.9, p.l * 1.2)})`;
        x.fillRect(p.x | 0, p.y | 0, 1, 1);
      }
      x.globalCompositeOperation = 'source-over';
    } else if (name === 'water') {
      // освещённая вода: сумма волн, нормали, блики и световые узоры, рисуется по точкам
      const cA = h2r(h, 75, V === 1 ? 5 : 8),
        cB = h2r(h, 80, V === 1 ? 33 : V === 2 ? 58 : 46),
        cH = h2r(h, 55, V === 2 ? 97 : 94),
        fs = V === 1 ? 0.5 : V === 2 ? 1.7 : 1,
        wa = V === 1 ? 1.7 : V === 2 ? 0.6 : 1,
        al = pic ? 170 : 255,
        am = B ? 0.08 + 0.92 * pw + fk * 0.5 : 1,
        d = img.data,
        Wv = [
          [0.9, 0.4, 1.3, 0.5],
          [-0.6, 0.8, 1.7, 0.35],
          [0.3, -1.1, 2.1, 0.25],
          [1.4, 0.2, 2.9, 0.15]
        ];
      let o = 0;
      for (let py = 0; py < H; py++) {
        const v = py / H,
          yy = (py / W) * 18 * fs * (0.4 + v);
        for (let px = 0; px < W; px++, o += 4) {
          const xx = (px / W) * 18 * fs;
          let dx = 0,
            dy = 0;
          for (let k = 0; k < 4; k++) {
            const w = Wv[k],
              c = Math.cos((xx * w[0] + yy * w[1]) * 2.2 + t * w[2]) * w[3] * am * wa;
            dx += c * w[0];
            dy += c * w[1];
          }
          const il = 1 / Math.sqrt(1 + dx * dx + dy * dy),
            diff = Math.max(0, (-dx * 0.4 - dy * 0.5) * il + 0.77 * il),
            sp = Math.pow(Math.max(0, (-dx * 0.3 - dy * 0.55) * il + 0.78 * il), 48) * (0.4 + v);
          const cs =
              Math.pow(1 - Math.abs(Math.sin(xx * 2.1 + dx * 3 + t * 0.7) * Math.sin(yy * 2.3 + dy * 3 - t * 0.6)), 9) *
              0.55 *
              (V === 2 ? 1.6 : 1) *
              (0.3 + v * 0.7),
            m = Math.min(1, 0.15 + diff * 0.45 + v * 0.45),
            b = Math.min(1, sp + cs);
          let r = cA[0] + (cB[0] - cA[0]) * m,
            g = cA[1] + (cB[1] - cA[1]) * m,
            bl = cA[2] + (cB[2] - cA[2]) * m;
          d[o] = r + (cH[0] - r) * b;
          d[o + 1] = g + (cH[1] - g) * b;
          d[o + 2] = bl + (cH[2] - bl) * b;
          d[o + 3] = al;
        }
      }
      x.putImageData(img, 0, 0);
    } else if (name === 'rain') {
      grad(`hsl(${h} 50% 7%)`, `hsl(${h + 20} 55% 20%)`);
      if (V !== 2 && (B ? hit && pw > (V === 1 ? 0.3 : 0.5) : Math.random() < (V === 1 ? 0.02 : 0.003))) fl = 1;
      fl *= 0.9;
      if (fl > 0.05) {
        x.fillStyle = `hsla(${h + 10} 80% 85% / ${fl * 0.4})`;
        x.fillRect(0, 0, W, H);
      } // молния
      const act = B ? Math.round(pts.length * Math.min(1, pw * 1.1)) : pts.length;
      for (let pi = 0; pi < act; pi++) {
        const p = pts[pi],
          sp = p.z * H * 0.03 * (B ? 0.45 + pw * 0.8 : 1) * (V === 2 ? 0.6 : 1);
        p.y += sp;
        p.x -= p.z * (V === 1 ? 2.4 : 0.7);
        if (p.y > H * 0.97) {
          if (em.length < 60 && Math.random() < 0.5) em.push({ x: p.x, y: H * 0.97, r: 0 });
          p.y = -10;
          p.x = Math.random() * W * 1.2;
        }
        x.strokeStyle = `hsla(${h} 85% 82% / ${(0.15 + p.z * 0.45) * (V === 2 ? 0.7 : 1)})`;
        x.lineWidth = 0.14 + p.z * 0.3;
        x.beginPath();
        x.moveTo(p.x, p.y);
        x.lineTo(p.x + (V === 1 ? 3.4 : 1.4) * p.z, p.y - sp * 1.9);
        x.stroke();
      }
      em = em.filter(q => (q.r += 0.5) < 9);
      x.lineWidth = 0.8;
      for (const q of em) {
        x.strokeStyle = `hsla(${h} 90% 85% / ${0.5 * (1 - q.r / 9)})`;
        x.beginPath();
        x.ellipse(q.x, q.y, q.r * 1.6, q.r * 0.4, 0, 0, 6.3);
        x.stroke();
      }
      const g2 = x.createLinearGradient(0, H * 0.7, 0, H);
      g2.addColorStop(0, 'transparent');
      g2.addColorStop(1, `hsla(${h + 20} 50% 60% / .25)`);
      x.fillStyle = g2;
      x.fillRect(0, H * 0.7, W, H * 0.3);
    } else if (name === 'snow') {
      grad(`hsl(${h} 45% 8%)`, `hsl(${h + 25} 50% 24%)`);
      if (V !== 1) moon(W * 0.22, H * 0.24, H * 0.11, h + 20, true);
      else {
        x.fillStyle = `hsla(${h} 30% 88% / ${0.14 + 0.05 * Math.sin(t * 0.7)})`;
        x.fillRect(0, 0, W, H);
      } // метель: белая дымка
      const act = B ? Math.round(pts.length * Math.min(1, pw * 1.1)) : pts.length;
      for (let pi = 0; pi < act; pi++) {
        const p = pts[pi];
        p.y += p.z * H * 0.004 * (B ? 0.3 + pw * 1.3 : 1) * (V === 1 ? 2.6 : V === 2 ? 0.7 : 1);
        p.x += Math.sin(t + p.p) * 0.25 + Math.sin(t * 0.3) * 0.5 * p.z + fk * p.z * 1.5 + (V === 1 ? p.z * 2.4 : 0);
        if (p.y > H) {
          p.y = -3;
          p.x = Math.random() * W;
        }
        if (p.x > W + 3) p.x = -3;
        if (V === 2) {
          x.save();
          x.translate(p.x, p.y);
          x.rotate(p.p + t * 0.8 * p.z);
          x.scale(1, 0.5);
          x.fillStyle = `hsla(${h} 85% 80% / ${0.5 + p.z * 0.45})`;
          x.beginPath();
          x.arc(0, 0, 1.4 + p.z * 2.6, 0, 6.3);
          x.fill();
          x.restore();
        } // лепесток
        else {
          x.fillStyle = `hsla(${h} 60% 92% / ${0.4 + p.z * 0.5})`;
          x.beginPath();
          x.arc(p.x, p.y, 0.25 + p.z * p.z * 1.05, 0, 6.3);
          x.fill();
        }
      }
      if (!pic)
        for (let L = 0; L < 3; L++) {
          const yb = i =>
              H * (0.62 + L * 0.075) -
              Math.sin((i / W) * (3 + L * 1.7) + L * 2) * H * 0.05 -
              Math.sin((i / W) * 13 + L) * H * 0.012,
            lt = V === 2 ? [16, 20, 24][L] : [22, 36, 56][L];
          x.beginPath();
          x.moveTo(0, H);
          for (let i = 0; i <= W; i += 3) x.lineTo(i, yb(i));
          x.lineTo(W, H);
          x.closePath();
          x.fillStyle = `hsl(${h + 10} ${32 - L * 4}% ${lt}%)`;
          x.fill();
          for (let i = 3; i < W; i += [6, 9, 14][L]) {
            const r = Math.abs(Math.sin(i * 12.9898 + L * 7)),
              ph = H * [0.05, 0.085, 0.13][L] * (0.55 + r * 0.7),
              px = i + Math.sin(i * 5.1) * 3,
              py = yb(px) + 2;
            if (Math.sin(i * 0.7 + L * 3) < -0.55) continue;
            x.fillStyle = `hsl(${h + 15} 30% ${[14, 13, 10][L]}%)`;
            pine(px, py, ph, ph * 0.46, 0);
            if (V !== 2) {
              x.fillStyle = `hsla(${h} 40% 94% / .75)`;
              for (let k = 0; k < 3; k++) {
                const yy = py - ph * (0.15 + k * 0.27),
                  w2 = ph * 0.46 * (1 - k * 0.25);
                x.beginPath();
                x.moveTo(px - w2 * 0.5, yy);
                x.lineTo(px, yy - ph * 0.45);
                x.lineTo(px + w2 * 0.06, yy - ph * 0.3);
                x.lineTo(px - w2 * 0.22, yy - ph * 0.06);
                x.fill();
              }
            }
          }
        } // дальние хребты
      const gy = i => H * 0.84 + Math.sin((i / W) * 4 + 1) * H * 0.02;
      x.beginPath();
      x.moveTo(0, H);
      for (let i = 0; i <= W; i += 3) x.lineTo(i, gy(i));
      x.lineTo(W, H);
      x.closePath();
      x.fillStyle = V === 2 ? `hsl(${h} 30% 24%)` : `hsl(${h} 40% 90%)`;
      x.fill();
      if (V !== 2) {
        const ga = ts * 0.16,
          sx = W * 0.5 + W * 0.27 * Math.cos(ga),
          dp = Math.sin(ga),
          dr = -Math.sin(ga) >= 0 ? 1 : -1,
          u = H * 0.012 * (1 + dp * 0.18),
          sy = gy(sx) + H * 0.01 + dp * H * 0.035 - H * 0.05 - Math.abs(Math.sin(ts * 3.2)) * 0.5 * u,
          sw = Math.sin(ts * 3.2) * 2 * u,
          c = (cx, cy, r, f) => {
            x.fillStyle = f;
            x.beginPath();
            x.arc(cx, cy, r, 0, 6.3);
            x.fill();
          },
          sn = `hsl(${h} 30% 97%)`;
        x.strokeStyle = 'hsl(25 40% 25%)';
        x.lineWidth = 1.2;
        x.beginPath();
        x.moveTo(sx - 5 * u, sy - 9 * u);
        x.lineTo(sx - 9 * u, sy - 12 * u + sw);
        x.moveTo(sx + 5 * u, sy - 9 * u);
        x.lineTo(sx + 9 * u, sy - 12 * u - sw);
        x.stroke();
        c(sx, sy - 4 * u, 5 * u, sn);
        c(sx, sy - 10 * u, 3.7 * u, sn);
        c(sx, sy - 15 * u, 2.7 * u, sn);
        x.fillStyle = `hsl(${h + 180} 90% 55%)`;
        x.fillRect(sx - 2.8 * u, sy - 13 * u, 5.6 * u, 1.1 * u);
        x.fillRect(sx + 1.2 * u, sy - 13 * u, 1.2 * u, 3 * u);
        x.fillStyle = 'hsl(0 0% 12%)';
        x.fillRect(sx - 2.3 * u, sy - 19 * u, 4.6 * u, 1.2 * u);
        x.fillRect(sx - 1.6 * u, sy - 22.5 * u, 3.2 * u, 3.6 * u);
        c(sx - u + dr * 0.4 * u, sy - 15.6 * u, 0.28 * u, '#111');
        c(sx + u + dr * 0.4 * u, sy - 15.6 * u, 0.28 * u, '#111');
        c(sx, sy - 10.5 * u, 0.4 * u, '#111');
        c(sx, sy - 8.5 * u, 0.4 * u, '#111');
        c(sx, sy - 4.5 * u, 0.4 * u, '#111');
        x.fillStyle = 'hsl(25 100% 55%)';
        x.beginPath();
        x.moveTo(sx, sy - 15 * u);
        x.lineTo(sx + dr * 2.4 * u, sy - 14.6 * u);
        x.lineTo(sx, sy - 14.2 * u);
        x.fill();
      }
    } else if (name === 'forest') {
      const swy = B ? 0.12 + 0.88 * pw + fk * 0.8 : 1;
      grad(`hsl(${h} 60% ${V === 2 ? 5 : 8}%)`, `hsl(${h + 40} 70% ${V === 2 ? 16 : V === 1 ? 26 : 30}%)`);
      if (V !== 2) moon(W * 0.76, H * 0.22, H * 0.09, h + 40, false);
      for (let L = 0; L < 3; L++) {
        const base = H * (0.6 + L * 0.12),
          hy = i => base - Math.sin((i / W) * (4 + L * 2) + L) * H * 0.05 - Math.sin((i / W) * 11 + L) * H * 0.015;
        x.beginPath();
        x.moveTo(0, H);
        for (let i = 0; i <= W; i += 3) x.lineTo(i, hy(i));
        x.lineTo(W, H);
        x.closePath();
        x.fillStyle = x.strokeStyle = `hsl(${h + (V === 1 ? 25 : 60) - L * 15} ${V === 1 ? 65 : 55}% ${6 + L * 5}%)`;
        x.fill();
        const gap = [11, 15, 20][L],
          ph = [H * 0.2, H * 0.28, H * 0.4][L];
        for (let i = gap / 2; i < W; i += gap)
          pine(
            i + Math.sin(i * 7.3) * 3,
            hy(i) + 2,
            ph * (0.7 + 0.5 * Math.abs(Math.sin(i * 12.99 + L))),
            ph * 0.5,
            ((Math.sin(t * 1.2 + i + L) * 1.4 * (L + 1)) / 2) * swy
          );
      }
      for (let F = 0; F < 2; F++) {
        const y0 = H * (0.66 + F * 0.1),
          g = x.createLinearGradient(0, y0 - H * 0.08, 0, y0 + H * 0.08);
        g.addColorStop(0, 'transparent');
        g.addColorStop(0.5, `hsla(${h + 40} 40% 55% / ${0.12 + 0.05 * Math.sin(t * 0.4 + F * 2)})`);
        g.addColorStop(1, 'transparent');
        x.fillStyle = g;
        x.fillRect(Math.sin(t * 0.1 + F) * 8 - 8, y0 - H * 0.08, W + 16, H * 0.16);
      } // плывущий туман
      for (const p of pts) {
        p.x += Math.sin(t * 0.6 + p.p) * 0.15;
        p.y += Math.cos(t * 0.5 + p.p) * 0.1;
        if (V === 1) {
          p.y += (0.18 + p.z * 0.32) * (B ? 0.12 + pw * 0.9 + fk : 1);
          p.x += Math.sin(t * 1.3 + p.p) * 0.35;
          if (p.y > H) {
            p.y = -4;
            p.x = Math.random() * W;
          }
          if (p.x > W) p.x = 0;
          if (p.x < 0) p.x = W; // осень: падающие листья
          x.save();
          x.translate(p.x, p.y);
          x.rotate(p.p + t * p.z * 1.5);
          x.scale(1, 0.55);
          x.fillStyle = `hsla(${h + 15 + p.z * 45} 85% ${45 + p.z * 15}% / .88)`;
          x.beginPath();
          x.arc(0, 0, 1.6 + p.z * 1.8, 0, 6.3);
          x.fill();
          x.restore();
          continue;
        }
        const b = Math.max(0, Math.sin(t * 2 + p.p)) * (B ? Math.min(1, 0.15 + pw + fk * 0.4) : 1);
        x.fillStyle = `hsla(${h + 60} 100% 75% / ${b})`;
        x.shadowColor = `hsl(${h + 60} 100% 70%)`;
        x.shadowBlur = V === 2 ? 11 : 6;
        x.beginPath();
        x.arc(p.x, H * 0.5 + (p.y % (H * 0.5)), V === 2 ? 1.8 : 1.2, 0, 6.3);
        x.fill();
        x.shadowBlur = 0;
      }
    } else if (name === 'space') {
      const na = B ? 0.35 + 0.65 * pw + fk * 0.5 : 1;
      grad(`hsl(${h} 70% 4%)`, `hsl(${h + 30} 70% 10%)`);
      const nn = V === 2 ? 8 : 3;
      for (let i = 0; i < nn; i++) {
        const cx = W * (V === 2 ? (i + 0.5) / nn : 0.2 + i * 0.3) + Math.sin(t * 0.1 + i) * W * 0.05,
          cy = H * (0.3 + 0.2 * Math.sin(i * 2)),
          g = x.createRadialGradient(cx, cy, 0, cx, cy, H * (V === 2 ? 0.95 : 0.7));
        g.addColorStop(0, `hsla(${h + i * (V === 2 ? 25 : 35)} 90% 50% / ${(V === 2 ? 0.32 : 0.2) * na})`);
        g.addColorStop(1, 'transparent');
        x.fillStyle = g;
        x.fillRect(0, 0, W, H);
      }
      if (V !== 1) {
        x.save();
        x.translate(W / 2, H / 2);
        x.rotate(-0.5);
        const mw = x.createLinearGradient(0, -H * 0.25, 0, H * 0.25);
        mw.addColorStop(0, 'transparent');
        mw.addColorStop(0.5, `hsla(${h + 20} 60% 75% / .13)`);
        mw.addColorStop(1, 'transparent');
        x.fillStyle = mw;
        x.fillRect(-W, -H * 0.25, W * 2, H * 0.5);
        x.restore();
      } // млечный путь
      for (const p of pts) {
        if (V === 1) {
          // сверхскорость: звёзды уносятся от центра
          const cx = W / 2,
            cy = H / 2,
            k = p.z * (B ? 0.004 + pw * 0.05 + fk * 0.04 : 0.02);
          let dx = p.x - cx,
            dy = p.y - cy;
          if (Math.abs(dx) + Math.abs(dy) < 2) {
            dx = (Math.random() - 0.5) * 8;
            dy = (Math.random() - 0.5) * 8;
            p.x = cx + dx;
            p.y = cy + dy;
          }
          const ox = p.x,
            oy = p.y;
          p.x += dx * k;
          p.y += dy * k;
          if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) {
            p.x = cx + (Math.random() - 0.5) * 8;
            p.y = cy + (Math.random() - 0.5) * 8;
            continue;
          }
          x.strokeStyle = `hsla(${h + 30} 50% 96% / ${0.4 + p.z * 0.6})`;
          x.lineWidth = 0.5 + p.z;
          x.beginPath();
          x.moveTo(ox - dx * k * 2, oy - dy * k * 2);
          x.lineTo(p.x, p.y);
          x.stroke();
          continue;
        }
        p.x -= p.z * 0.12 * (B ? pw * 2 : 1);
        if (p.x < 0) p.x = W;
        const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * p.z * 2 + p.p)),
          big = p.z > 0.94;
        x.fillStyle = `hsla(${h + 30} 40% 96% / ${tw})`;
        if (big) {
          x.shadowColor = `hsl(${h + 30} 100% 85%)`;
          x.shadowBlur = 6;
          x.beginPath();
          x.arc(p.x, p.y, 0.65, 0, 6.3);
          x.fill();
          if (p.z > 0.965) {
            x.fillRect(p.x - 2.6, p.y - 0.12, 5.2, 0.24);
            x.fillRect(p.x - 0.12, p.y - 2.6, 0.24, 5.2);
          }
          x.shadowBlur = 0;
        } else {
          const q = p.z > 0.7 ? 0.75 : 0.45;
          x.fillRect(p.x, p.y, q, q);
        }
      }
      if (V === 0) {
        const px = W * 0.18,
          py = H * 0.78,
          r = H * 0.28,
          g = x.createRadialGradient(px + r * 0.35, py - r * 0.35, r * 0.1, px, py, r);
        g.addColorStop(0, `hsl(${h + 20} 60% 62%)`);
        g.addColorStop(0.6, `hsl(${h} 55% 28%)`);
        g.addColorStop(1, `hsl(${h} 60% 4%)`);
        x.fillStyle = g;
        x.beginPath();
        x.arc(px, py, r, 0, 6.3);
        x.fill();
        const rim = x.createRadialGradient(px, py, r * 0.96, px, py, r * 1.08);
        rim.addColorStop(0, `hsla(${h + 30} 100% 70% / .5)`);
        rim.addColorStop(1, 'transparent');
        x.fillStyle = rim;
        x.beginPath();
        x.arc(px, py, r * 1.08, 0, 6.3);
        x.fill();
        x.save();
        x.beginPath();
        x.arc(px, py, r, 0, 6.3);
        x.clip();
        x.translate(px, py);
        x.rotate(-0.3);
        for (let k = 0; k < 15; k++) {
          const yy = -r + k * r * 0.14,
            a2 = 0.05 + 0.09 * Math.abs(Math.sin(k * 2.3));
          x.fillStyle = `hsla(${h + (k % 2 ? 45 : -15)} 70% ${k % 3 ? 70 : 25}% / ${a2})`;
          x.beginPath();
          x.moveTo(-r, yy);
          for (let i = -r; i <= r; i += r / 14) x.lineTo(i, yy + Math.sin((i / r) * 5 + k * 1.7 + ts * 0.12) * r * 0.018);
          for (let i = r; i >= -r; i -= r / 14) x.lineTo(i, yy + r * 0.1 + Math.sin((i / r) * 6 + k + ts * 0.1) * r * 0.02);
          x.fill();
        }
        x.fillStyle = `hsla(${h + 60} 80% 72% / .35)`;
        x.beginPath();
        x.ellipse(((ts * r * 0.03) % (r * 2.6)) - r * 1.3, r * 0.28, r * 0.16, r * 0.075, 0, 0, 6.3);
        x.fill();
        x.restore();
        const nt = x.createRadialGradient(px + r * 0.55, py - r * 0.5, r * 0.3, px + r * 0.1, py - r * 0.1, r * 1.25);
        nt.addColorStop(0, 'transparent');
        nt.addColorStop(0.55, 'transparent');
        nt.addColorStop(1, 'rgba(0,0,0,.82)');
        x.fillStyle = nt;
        x.beginPath();
        x.arc(px, py, r, 0, 6.3);
        x.fill();
      } // планета с атмосферой
      if (!sh && (B ? hit && pw > 0.4 : Math.random() < 0.007))
        sh = { x: Math.random() * W * 0.8, y: Math.random() * H * 0.4, k: 0 };
      if (sh) {
        sh.k++;
        sh.x += 4;
        sh.y += 1.8;
        const g = x.createLinearGradient(sh.x - 30, sh.y - 13, sh.x, sh.y);
        g.addColorStop(0, 'transparent');
        g.addColorStop(1, `hsl(${h + 30} 100% 92%)`);
        x.strokeStyle = g;
        x.lineWidth = 1.5;
        x.beginPath();
        x.moveTo(sh.x - 30, sh.y - 13);
        x.lineTo(sh.x, sh.y);
        x.stroke();
        if (sh.k > 45) sh = null;
      }
    } else if (name === 'sakura') {
      const night = V === 1,
        storm = V === 2,
        wind = (storm ? 1.6 : 0.5) + Math.sin(t * 0.35) * 0.4 + fk * 2.5; // вишня в цвету: небо, Фудзи, две цветущие ветки, падающие лепестки
      grad(night ? 'hsl(245 45% 9%)' : 'hsl(335 70% 88%)', night ? 'hsl(305 35% 20%)' : 'hsl(25 85% 88%)');
      if (night) {
        for (let i = 0; i < 60; i++) {
          x.fillStyle = `hsla(0 0% 100% / ${0.25 + 0.55 * Math.abs(Math.sin(t * 0.7 + i))})`;
          x.fillRect((i * 67.3) % W, (i * 31.7) % (H * 0.55), 1.2, 1.2);
        }
        moon(W * 0.78, H * 0.2, H * 0.07, 320, true);
      } else {
        const g = x.createRadialGradient(W * 0.72, H * 0.3, 0, W * 0.72, H * 0.3, H * 0.42);
        g.addColorStop(0, 'hsla(20 100% 97% / .95)');
        g.addColorStop(0.25, 'hsla(15 100% 85% / .55)');
        g.addColorStop(1, 'transparent');
        x.fillStyle = g;
        x.fillRect(0, 0, W, H);
      }
      const my = H * 0.78;
      x.fillStyle = night ? 'hsl(260 30% 16%)' : 'hsl(320 28% 72%)';
      x.beginPath();
      x.moveTo(W * 0.18, my);
      x.lineTo(W * 0.44, H * 0.42);
      x.lineTo(W * 0.5, H * 0.4);
      x.lineTo(W * 0.56, H * 0.43);
      x.lineTo(W * 0.84, my);
      x.fill(); // Фудзи
      x.fillStyle = night ? 'hsl(240 30% 80%)' : 'hsl(330 50% 97%)';
      x.beginPath();
      x.moveTo(W * 0.39, H * 0.48);
      x.lineTo(W * 0.44, H * 0.42);
      x.lineTo(W * 0.5, H * 0.4);
      x.lineTo(W * 0.56, H * 0.43);
      x.lineTo(W * 0.61, H * 0.49);
      x.lineTo(W * 0.56, H * 0.47);
      x.lineTo(W * 0.52, H * 0.5);
      x.lineTo(W * 0.48, H * 0.47);
      x.lineTo(W * 0.44, H * 0.5);
      x.fill();
      const mist = x.createLinearGradient(0, my - H * 0.12, 0, H);
      mist.addColorStop(0, 'transparent');
      mist.addColorStop(0.5, night ? 'hsla(300 30% 30% / .5)' : 'hsla(340 60% 92% / .8)');
      mist.addColorStop(1, night ? 'hsl(300 30% 14%)' : 'hsl(345 55% 86%)');
      x.fillStyle = mist;
      x.fillRect(0, my - H * 0.12, W, H);
      const sw = (d, xx) => Math.sin(t * 1.1 + xx * 0.02) * d * 0.35 * (1 + fk * 2) * (storm ? 1.8 : 1);
      x.lineCap = 'round';
      x.strokeStyle = night ? 'hsl(330 25% 8%)' : 'hsl(345 25% 22%)';
      for (const [x0, y0, x1, y1, w, d] of br) {
        x.lineWidth = Math.max(0.8, w);
        x.beginPath();
        x.moveTo(x0 + sw(d - 1, x0), y0);
        x.lineTo(x1 + sw(d, x1), y1);
        x.stroke();
      }
      for (const [bx, by, r, c, d] of bl) {
        const X = bx + sw(d, bx),
          hue = 335 + c * 18,
          li = night ? 62 + c * 14 : 84 - c * 14;
        x.fillStyle = `hsl(${hue} 85% ${li}%)`;
        for (let k = 0; k < 5; k++) {
          const a2 = k * 1.2566 + c * 3;
          x.beginPath();
          x.arc(X + Math.cos(a2) * r * 0.55, by + Math.sin(a2) * r * 0.55, r * 0.55, 0, 6.3);
          x.fill();
        }
        x.fillStyle = night ? 'hsl(50 100% 75%)' : 'hsl(340 80% 55%)';
        x.beginPath();
        x.arc(X, by, r * 0.22, 0, 6.3);
        x.fill();
      }
      if (night)
        for (const [lx, ly, c] of lan) {
          const X = lx + sw(3, lx),
            Y = ly + H * 0.05,
            f = 0.75 + 0.25 * Math.sin(t * 3 + c * 9) + fk * 0.3,
            g = x.createRadialGradient(X, Y, 0, X, Y, H * 0.09);
          g.addColorStop(0, `hsla(25 100% 65% / ${0.5 * f})`);
          g.addColorStop(1, 'transparent');
          x.fillStyle = g;
          x.fillRect(X - H * 0.1, Y - H * 0.1, H * 0.2, H * 0.2);
          x.strokeStyle = 'hsl(330 20% 30%)';
          x.lineWidth = 1;
          x.beginPath();
          x.moveTo(lx + sw(2, lx), ly);
          x.lineTo(X, Y - H * 0.025);
          x.stroke();
          x.fillStyle = `hsl(${8 + c * 20} 90% ${50 + f * 12}%)`;
          x.beginPath();
          x.ellipse(X, Y, H * 0.018, H * 0.026, 0, 0, 6.3);
          x.fill();
        }
      const act = B ? Math.max(Math.round(pts.length * 0.25), Math.round(pts.length * Math.min(1, 0.3 + pw))) : pts.length;
      for (let i = 0; i < act; i++) {
        const q = pts[i];
        q.y += (0.25 + q.z * 0.55) * (B ? 0.35 + pw * 0.9 + fk : 1) * (storm ? 1.5 : 1);
        q.x += wind * q.z + Math.sin(t * 1.7 + q.p) * 0.5;
        if (q.y > H + 4) {
          q.y = -4;
          q.x = Math.random() * W * 1.2 - W * 0.2;
        }
        if (q.x > W + 6) q.x = -6;
        x.save();
        x.translate(q.x, q.y);
        x.rotate(q.p + t * (0.8 + q.z));
        x.scale(1, 0.55 + 0.45 * Math.sin(t * 2 + q.p));
        x.fillStyle = `hsla(${338 + q.z * 12} 85% ${night ? 70 : 86 - q.z * 8}% / ${0.65 + q.z * 0.35})`;
        x.beginPath();
        x.moveTo(0, -2.6 * q.z - 1);
        x.quadraticCurveTo(2.4 * q.z + 1, 0, 0, 2.6 * q.z + 1);
        x.quadraticCurveTo(-2.4 * q.z - 1, 0, 0, -2.6 * q.z - 1);
        x.fill();
        x.restore();
      }
    } else if (name === 'synth') {
      XS.road = (XS.road || 500) + dt * (B ? 0.4 + pw * 8 + fk * 5 : 5);
      drvScene(x, W, H, ts, {
        road: XS.road,
        bend: Math.sin(XS.road * 0.011) * 0.9,
        palms: V === 2 ? 1 : V === 1 ? 0.35 : 0.62,
        city: V === 1,
        fk,
        bare: !!pic,
        P: drvPal(h, V === 1)
      });
    } // ночная поездка
    else if (name === 'matrix') {
      const fs = V === 2 ? 14 : 10,
        step = (V === 2 ? 0.11 : 0.055) / (B ? 0.25 + pw * 1.2 + fk * 0.8 : 1); // цифровой дождь, сцена хранит следы на своём холсте
      mAcc += dt;
      if (mAcc > Math.min(0.6, step)) {
        mAcc = 0;
        mx.fillStyle = 'rgba(0,0,0,.09)';
        mx.fillRect(0, 0, W, H);
        mx.font = `${fs}px ui-monospace,monospace`;
        mx.textBaseline = 'top';
        for (let i = 0; i < drops.length; i++) {
          const y = drops[i] * fs,
            ch =
              V === 1
                ? Math.random() < 0.5
                  ? '0'
                  : '1'
                : String.fromCharCode(Math.random() < 0.85 ? 0x30a0 + Math.random() * 96 : 48 + Math.random() * 10);
          mx.fillStyle = `hsl(${h} 100% ${55 + Math.random() * 15}%)`;
          mx.fillText(ch, i * fs, y - fs);
          mx.fillStyle = `hsl(${h} 60% 92%)`;
          mx.fillText(ch, i * fs, y);
          drops[i] += 1;
          if (y > H && Math.random() > 0.975 - fk * 0.1) drops[i] = Math.random() * -8;
        }
      }
      if (!pic) {
        x.fillStyle = '#000';
        x.fillRect(0, 0, W, H);
      }
      x.drawImage(mc, 0, 0);
      const g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, `hsla(${h} 100% 50% / .06)`);
      g.addColorStop(1, 'transparent');
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
    } else if (name === 'lava') {
      const amp = B ? 0.25 + pw + fk * 0.6 : 1;
      grad(`hsl(${h} 55% 7%)`, `hsl(${h + 20} 60% 12%)`); // лавовая лампа: мягкие капли поднимаются, сливаются и тонут
      for (const b of pts) {
        b.y -= b.s * Math.sin(t * 0.4 + b.p) * amp * (H / 220);
        if (b.y < -b.r) b.y = H + b.r;
        if (b.y > H + b.r) b.y = -b.r;
        b.x += Math.sin(t * 0.3 + b.p * 3) * 0.12;
      }
      if (V === 1) {
        for (const b of pts) {
          const r = b.r * 0.45 * (1 + fk * 0.15),
            g = x.createRadialGradient(b.x - r * 0.3, b.y - r * 0.3, r * 0.1, b.x, b.y, r);
          g.addColorStop(0, `hsla(${h + 30} 100% 85% / .9)`);
          g.addColorStop(0.6, `hsla(${h} 100% 55% / .45)`);
          g.addColorStop(1, `hsla(${h} 100% 50% / .05)`);
          x.fillStyle = g;
          x.beginPath();
          x.arc(b.x, b.y, r, 0, 6.3);
          x.fill();
        }
      } else {
        const d = img.data,
          c1 = h2r(h, 100, 55),
          c2 = h2r(h + 35, 100, 68),
          c3 = h2r(h + 180, 100, 58),
          c4 = h2r(h + 210, 100, 70);
        for (let py = 0, o = 0; py < H; py++)
          for (let px = 0; px < W; px++, o += 4) {
            let f = 0,
              f2 = 0;
            for (const b of pts) {
              const dx = px - b.x,
                dy = py - b.y,
                v = (b.r * b.r * (1 + fk * 0.25)) / (dx * dx + dy * dy + 1);
              if (b.c) f2 += v;
              else f += v;
            }
            const tot = f + f2;
            if (tot > 1) {
              const k = Math.min(1, (tot - 1) * 1.3),
                A = f2 > f ? c3 : c1,
                Bc = f2 > f ? c4 : c2;
              d[o] = A[0] + (Bc[0] - A[0]) * k;
              d[o + 1] = A[1] + (Bc[1] - A[1]) * k;
              d[o + 2] = A[2] + (Bc[2] - A[2]) * k;
              d[o + 3] = 255;
            } else if (tot > 0.5) {
              const k = (tot - 0.5) / 0.5,
                A = f2 > f ? c3 : c1;
              d[o] = A[0];
              d[o + 1] = A[1];
              d[o + 2] = A[2];
              d[o + 3] = k * k * 190;
            } else d[o + 3] = 0;
          }
        mx.putImageData(img, 0, 0);
        x.drawImage(mc, 0, 0);
      }
    } else {
      const ab = B ? 0.1 + 0.9 * pw + fk * 0.5 : 1;
      grad(`hsl(${h} 60% 4%)`, `hsl(${h + 30} 60% 10%)`);
      for (let i = 0; i < 70; i++) {
        x.fillStyle = `hsla(0 0% 100% / ${0.8 * (0.3 + 0.7 * Math.abs(Math.sin(t * 0.8 + i)))})`;
        x.fillRect((i * 53.7) % W, (i * 29.3) % (H * 0.6), i % 9 ? 0.5 : 0.9, i % 9 ? 0.5 : 0.9);
      }
      for (let L = 0; L < (V === 2 ? 5 : 3); L++) {
        const top = i =>
          H * (V === 1 ? 0.24 : 0.28) +
          Math.sin((i / W) * (3 + L) + t * (0.2 + L * 0.06) * (V === 2 ? 2.2 : 1) + L * 2) * H * 0.1 +
          Math.sin((i / W) * 9 - t * 0.35) * H * 0.025; // занавеси из лучей света
        for (let i = 0; i < W; i += 3) {
          const y = top(i),
            len = H * (0.22 + 0.12 * Math.abs(Math.sin(i * 0.07 + t * 0.5 + L))) * (B ? 0.55 + 0.45 * Math.min(1, ab) : 1),
            a =
              (0.12 + 0.28 * Math.abs(Math.sin(i * 0.31 + t * 0.9 + L * 2))) *
              (0.7 + 0.3 * Math.sin(t * 0.6 + i * 0.02)) *
              ab *
              (V === 2 ? 1.4 : 1),
            g = x.createLinearGradient(0, y - len * 0.1, 0, y + len);
          g.addColorStop(0, `hsla(${h + L * (V === 2 ? 45 : 30)} 100% 70% / ${a})`);
          g.addColorStop(1, 'transparent');
          x.fillStyle = g;
          x.fillRect(i, y - len * 0.1, 3, len * 1.1);
        }
      }
      if (V === 1) {
        const ly = H * 0.52; // озеро: горы на берегу и небо, отражённое в воде
        x.fillStyle = `hsl(${h} 40% 3%)`;
        x.beginPath();
        x.moveTo(0, ly);
        for (let i = 0; i <= W; i += 4)
          x.lineTo(i, ly - Math.abs(Math.sin((i / W) * 5 + 1)) * H * 0.1 - Math.sin((i / W) * 17) * H * 0.015);
        x.lineTo(W, ly);
        x.fill();
        x.save();
        x.beginPath();
        x.rect(0, ly, W, H - ly);
        x.clip();
        x.fillStyle = `hsl(${h} 50% 5%)`;
        x.fillRect(0, ly, W, H - ly);
        x.globalAlpha = 0.55;
        x.translate(0, ly * 2);
        x.scale(1, -1);
        x.drawImage(c, 0, 0, W, H);
        x.restore();
        for (let k = 0; k < 26; k++) {
          const yy = ly + ((k * 37 + t * 6) % (H - ly)),
            a2 = 0.05 + 0.04 * Math.sin(t + k);
          x.fillStyle = `hsla(${h + 20} 80% 80% / ${a2})`;
          x.fillRect((k * 91) % W, yy, W * 0.12, 0.7);
        }
      } else {
        x.fillStyle = `hsl(${h} 40% 3%)`;
        x.beginPath();
        x.moveTo(0, H);
        for (let i = 0; i <= W; i += 4)
          x.lineTo(i, H * 0.82 - Math.abs(Math.sin((i / W) * 5 + 1)) * H * 0.1 - Math.sin((i / W) * 17) * H * 0.015);
        x.lineTo(W, H);
        x.fill();
      }
    }
    if (!pic && !NS) extra(t, ts, h, pw, fk, hit, B, dt);
  };
  try {
    loop();
  } catch (e) {
    console.warn('background', e);
  }
}
/* показать фон, выбранный в настройках. Ниже дополнена 2 раза, все места: node tools/where.js bgRender */
function bgRender() {
  const tp = BGT.includes(cfg.bgtpl) ? cfg.bgtpl : '',
    pic = cfg.bgon && bgUrl ? bgUrl : '',
    want = pic || tp ? pic + '|' + tp + '|' + cfg.bgvar + '|' + (cfg.bgs ? 1 : 0) : '';
  if (want === bgShown) return;
  bgShown = want;
  tplStop();
  const box = $('bgl');
  box.innerHTML = '';
  if (!want) return;
  if (pic) {
    const m = document.createElement(bgType === 'video' ? 'video' : 'img');
    m.src = pic;
    m.alt = '';
    if (bgType === 'video') {
      m.muted = true;
      m.loop = true;
      m.autoplay = true;
      m.playsInline = true;
      m.setAttribute('playsinline', '');
      const p = m.play && m.play();
      p && p.catch && p.catch(() => {});
    }
    box.appendChild(m);
  }
  if (tp) tplStart(tp, !!pic, +cfg.bgvar || 0);
}
const HIDE = ['skr', 'sh', 'rp', 'vol', 'spd', 'eqb', 'qb', 'lyb', 'slp'];
let SAVER = false,
  lowBat = false;
/* фон замирает, когда приложение скрыто или включена экономия */
function saverUpd() {
  SAVER = cfg.saver === 'on' || (cfg.saver !== 'off' && lowBat);
  document.documentElement.classList.toggle('saver', SAVER);
}
try {
  navigator.getBattery &&
    navigator
      .getBattery()
      .then(b => {
        const f = () => {
          lowBat = b.level <= 0.2 && !b.charging;
          saverUpd();
        };
        f();
        b.addEventListener('levelchange', f);
        b.addEventListener('chargingchange', f);
      })
      .catch(() => {});
} catch (e) {}
/* применить внешний вид: шрифт, скругления, кнопки, скин */
function applyLook() {
  const r = document.documentElement;
  saverUpd();
  if (window.__winReady) winterUpd();
  if (window.__trackPrev !== undefined && window.__trackPrev !== cfg.track && cfg.track === 'none') {
    try {
      recent = [];
      localStorage.removeItem('voxelify-recent');
    } catch (e) {}
  }
  window.__trackPrev = cfg.track;
  r.dataset.skin = cfg.skin;
  r.dataset.bshape = cfg.bshape;
  r.dataset.bsize = cfg.bsize;
  r.dataset.uisz = cfg.uisz || 'm';
  r.dataset.bplay = cfg.bplay;
  r.dataset.font = cfg.font;
  r.dataset.dens = cfg.dens;
  r.dataset.pstyle = cfg.pstyle;
  if (window.__curReady) curApply();
  if ($('csize')) $('csize').value = cfg.csize;
  document.querySelectorAll('#cfx [data-cf]').forEach(b => {
    b.classList.toggle('on', !!cfg[b.dataset.cf]);
    b.setAttribute('aria-pressed', !!cfg[b.dataset.cf]);
  });
  {
    const h = String(cfg.hh || '').split(',');
    ['greet', 'tiles', 'wr', 'shelves'].forEach(k => {
      r.classList.toggle('hh-' + k, h.includes(k));
      const b = document.querySelector(`#hshow [data-hh=${k}]`);
      if (b) {
        b.classList.toggle('on', !h.includes(k));
        b.setAttribute('aria-pressed', !h.includes(k));
      }
    });
  }
  {
    const h = String(cfg.hide || '').split(',');
    HIDE.forEach(k => {
      r.classList.toggle('h-' + k, h.includes(k));
      const b = document.querySelector(`#bshow [data-h=${k}]`);
      if (b) {
        b.classList.toggle('on', !h.includes(k));
        b.setAttribute('aria-pressed', !h.includes(k));
      }
    });
  }
  let st = $('ucss');
  if (!st) {
    st = document.createElement('style');
    st.id = 'ucss';
    document.head.appendChild(st);
  }
  const css = cfg.skin === 'custom' ? ucss.replace(/@import[^;]*;?/gi, '') : '';
  if (st.textContent !== css) st.textContent = css;
  r.classList.toggle('hasbg', !!((cfg.bgon && bgUrl) || BGT.includes(cfg.bgtpl)));
  {
    const b = cfg.bgbri / 100;
    r.style.setProperty('--bgbri', b);
    r.style.setProperty(
      '--bgdim',
      (cfg.bgdim / 100) * (b > 1 ? Math.max(0, 2 - b) : 1) * (cfg.bgtpl === 'fire' && !(cfg.bgon && bgUrl) ? 0.5 : 1)
    );
  }
  r.style.setProperty('--bgblur', cfg.bgblur + 'px');
  bgRender();
}
const BGV = {
  fire: ['Blue fire', 'Embers'],
  water: ['Ocean', 'Pool'],
  rain: ['Storm', 'Drizzle'],
  snow: ['Blizzard', 'Petals'],
  forest: ['Autumn', 'Fireflies'],
  space: ['Warp speed', 'Nebula'],
  aurora: ['Lake', 'Vivid'],
  sakura: ['Night', 'Petal storm'],
  synth: ['Neon city', 'Palms'],
  matrix: ['Binary', 'Slow'],
  lava: ['Bubbles', 'Two colors']
};
/* показать текущий внешний вид в окне настроек. Ниже дополнена 3 раза, все места: node tools/where.js syncLook */
function syncLook() {
  $('fbfld').hidden = !BGT.includes(cfg.bgtpl);
  $('fvfld').hidden = !BGT.includes(cfg.bgtpl);
  {
    const v = BGV[cfg.bgtpl],
      b = $('fvseg').children;
    if (v) {
      b[0].textContent = tr('Classic');
      b[1].textContent = tr(v[0]);
      b[2].textContent = tr(v[1]);
    }
  }
  $('bgclr').hidden = !bgUrl;
  $('bgdim').value = cfg.bgdim;
  $('bgbri').value = cfg.bgbri;
  $('bgbriv').textContent = cfg.bgbri + '%';
  $('bgblur').value = cfg.bgblur;
}
/* достать свой фон из хранилища */
async function bgLoad() {
  let b = null;
  try {
    b = db ? await req(db.transaction('blobs').objectStore('blobs').get('bg')) : bgMem;
  } catch (e) {}
  if (bgUrl) {
    URL.revokeObjectURL(bgUrl);
    bgUrl = null;
    bgShown = '';
  }
  if (b) {
    bgUrl = URL.createObjectURL(b);
    bgType = (b.type || '').startsWith('video') ? 'video' : 'image';
  }
  applyLook();
}
/* положить свой фон в хранилище */
async function bgSave(file) {
  if (db) {
    const t = db.transaction('blobs', 'readwrite');
    file ? t.objectStore('blobs').put(file, 'bg') : t.objectStore('blobs').delete('bg');
    await new Promise(r => (t.oncomplete = r));
  } else bgMem = file;
  await bgLoad();
}
$('bgpick').onclick = () => $('bgfile').click();
$('bgfile').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  if (!/^(image|video)\//.test(f.type)) {
    toast(tr('Not an image or video'));
    return;
  }
  if (f.size > 41943040) {
    toast(tr('File is too large (max 40 MB)'));
    return;
  }
  try {
    await bgSave(f);
  } catch (x) {
    toast(tr('Not enough space on the device'));
    return;
  }
  cfg.bgon = true;
  restyle();
};
$('bgclr').onclick = async () => {
  cfg.bgon = false;
  await bgSave(null);
  restyle();
};
$('bgbri').oninput = e => {
  cfg.bgbri = +e.target.value;
  restyle();
};
$('bgdim').oninput = e => {
  cfg.bgdim = +e.target.value;
  restyle();
};
$('bgblur').oninput = e => {
  cfg.bgblur = +e.target.value;
  restyle();
};
const CSSTPL = `/* Voxelify: your own interface.
   Settings > Appearance > Interface > Custom > Choose CSS file.
   Colors come from CSS variables, so the neon color, theme and glow keep working:
   --bg page   --panel panels   --ink text   --mute secondary text
   --line borders   --hover hover   --acc neon   --on text on neon */
body{font-family:Georgia,serif}
button:not(.dot):not(.cdot){border-radius:6px}
.row{border-radius:4px}
footer{border-top:3px double var(--acc)}
#pp{border-radius:14px}
`;
$('csspick').onclick = () => $('cssfile').click();
$('csstpl').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([CSSTPL], { type: 'text/css' }));
  a.download = 'voxelify-theme.css';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('cssfile').onchange = e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  if (f.size > 204800) {
    toast(tr('CSS is too large (max 200 KB)'));
    return;
  }
  const r = new FileReader();
  r.onload = () => {
    const t = String(r.result);
    try {
      localStorage.setItem('voxelify-ucss', t);
    } catch (x) {
      toast(tr('Not enough space on the device'));
      return;
    }
    ucss = t;
    cfg.skin = 'custom';
    restyle();
  };
  r.readAsText(f);
};
document.querySelector('.seg[data-k="skin"]').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b && b.dataset.v === 'custom' && !ucss) $('cssfile').click();
});
