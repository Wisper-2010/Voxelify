/* ─── Статистика, «Год в музыке», неоновый курсор ─── */
/* #Статистика в настройках */
const hm = sec => {
  sec = Math.round(sec);
  const h = Math.floor(sec / 3600),
    m = Math.round((sec % 3600) / 60);
  return h ? `${h} ${tr('h')} ${m} ${tr('min')}` : `${m} ${tr('min')}`;
};
async function statsUI() {
  const lib = tracks.reduce((x, t) => x + (t.dur || 0), 0),
    plays = Object.values(lh).reduce((x, v) => x + (v.n || 0), 0);
  let used = '';
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const e = await navigator.storage.estimate();
      used = (e.usage / 1048576).toFixed(e.usage > 1073741824 ? 0 : 1) + ' ' + tr('MB');
    }
  } catch (e) {}
  const rows = [
    ['Tracks', tracks.length],
    ['Library length', hm(lib)],
    ['Favorites', favs.size],
    ['Albums', pls.length],
    ['Listened', hm(ls.sec)],
    ['Plays', plays],
    ...(used ? [['Space used', used]] : [])
  ];
  $('stats').innerHTML = rows.map(([k, v]) => `<div><b>${esc(String(v))}</b><small>${esc(tr(k))}</small></div>`).join('');
}
/* #«Мой год в музыке»: истории рисуются на холсте 1080×1920, каждую можно сохранить картинкой */
const WRF =
  'system-ui,-apple-system,"Segoe UI",Roboto,' +
  '"PingFang SC","Hiragino Sans","Hiragino Kaku Gothic ProN","Microsoft YaHei","Yu Gothic UI","Meiryo","Malgun Gothic","Apple SD Gothic Neo","Noto Sans CJK SC","Noto Sans SC","Noto Sans JP","Noto Sans KR","Noto Sans Armenian","Noto Sans Georgian","Sylfaen","Noto Sans Arabic","Geeza Pro","Tahoma",sans-serif';
/* считает цифры для «Года в музыке» */
function wrData() {
  const pl = tracks.filter(t => lh[t.id]),
    top = pl.slice().sort((x, y) => lh[y.id].n - lh[x.id].n || lh[y.id].l - lh[x.id].l),
    arts = {};
  pl.forEach(t => {
    if (t.artist) arts[t.artist] = (arts[t.artist] || 0) + lh[t.id].n;
  });
  const parts = [
    ['Morning', 5, 12],
    ['Afternoon', 12, 18],
    ['Evening', 18, 24],
    ['Night', 0, 5]
  ]
    .map(([k, x, y]) => [k, ls.h.slice(x, y).reduce((p, q) => p + q, 0)])
    .sort((x, y) => y[1] - x[1]);
  return {
    top,
    topA: Object.entries(arts)
      .sort((x, y) => y[1] - x[1])
      .slice(0, 5),
    plays: pl.reduce((x, t) => x + lh[t.id].n, 0),
    min: Math.round(ls.sec / 60),
    part: parts[0][1] > 0 ? parts[0][0] : '',
    year: new Date().getFullYear()
  };
}
function wrImg(t) {
  return new Promise(r => {
    if (!t || !t.cover) return r(null);
    const im = new Image();
    im.onload = () => r(im);
    im.onerror = () => r(null);
    im.src = t.cover;
  });
}
function wrText(x, txt, X, Y, maxW, lh2, maxL) {
  const w = String(txt).split(/\s+/);
  let line = '',
    n = 0;
  for (let i = 0; i < w.length; i++) {
    const tt = line ? line + ' ' + w[i] : w[i];
    if (x.measureText(tt).width > maxW && line) {
      if (++n >= maxL) {
        let l = line;
        while (x.measureText(l + '…').width > maxW && l.length > 1) l = l.slice(0, -1);
        x.fillText(l + '…', X, Y);
        return Y + lh2;
      }
      x.fillText(line, X, Y);
      Y += lh2;
      line = w[i];
    } else line = tt;
  }
  if (line) x.fillText(line, X, Y);
  return Y + lh2;
}
async function wrArt(x, t, X, Y, S) {
  const im = await wrImg(t);
  x.save();
  const r = S * 0.08;
  x.beginPath();
  x.roundRect ? x.roundRect(X, Y, S, S, r) : x.rect(X, Y, S, S);
  x.clip();
  if (im) x.drawImage(im, X, Y, S, S);
  else {
    const h = cHue(t),
      g = x.createLinearGradient(X, Y, X + S, Y + S);
    g.addColorStop(0, `hsl(${h} 78% 60%)`);
    g.addColorStop(1, `hsl(${(h + 55) % 360} 72% 30%)`);
    x.fillStyle = g;
    x.fillRect(X, Y, S, S);
    x.fillStyle = 'rgba(255,255,255,.93)';
    x.font = `800 ${S * 0.38}px ${WRF}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(iniOf(t.name), X + S / 2, Y + S / 2);
    x.textAlign = 'left';
    x.textBaseline = 'alphabetic';
  }
  x.restore();
}
let wrI = 0,
  wrS = [];
/* список историй «Года в музыке» */
function wrSlides(d) {
  const S = [];
  S.push('intro');
  if (d.min > 0 || d.plays) S.push('min');
  if (d.top.length) S.push('top1');
  if (d.top.length > 1) S.push('top5');
  if (d.topA.length) S.push('arts');
  if (d.part) S.push('time');
  S.push('lib', 'end');
  return S;
}
/* рисует одну историю */
async function wrDraw() {
  const c = $('wrc'),
    x = c.getContext('2d'),
    d = wrData(),
    k = wrS[wrI],
    W = 1080,
    H = 1920,
    h0 = hexHue(AC);
  const bg = x.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, `hsl(${(h0 + wrI * 38) % 360} 70% 34%)`);
  bg.addColorStop(1, `hsl(${(h0 + wrI * 38 + 70) % 360} 65% 10%)`);
  x.fillStyle = bg;
  x.fillRect(0, 0, W, H);
  x.globalAlpha = 0.12;
  for (let i = 0; i < 9; i++) {
    x.fillStyle = '#fff';
    x.beginPath();
    x.arc((i * 263 + wrI * 97) % W, (i * 419 + wrI * 151) % H, 90 + i * 24, 0, 7);
    x.fill();
  }
  x.globalAlpha = 1;
  x.fillStyle = 'rgba(255,255,255,.75)';
  x.font = `700 40px ${WRF}`;
  x.fillText('VOXELIFY · ' + d.year, 90, 150);
  x.fillStyle = '#fff';
  const big = (t, y, s) => {
      x.font = `900 ${s}px ${WRF}`;
      return wrText(x, t, 90, y, W - 180, s * 1.05, 3);
    },
    mid = (t, y, s, a) => {
      x.font = `${a || 700} ${s || 52}px ${WRF}`;
      return wrText(x, t, 90, y, W - 180, (s || 52) * 1.25, 3);
    };
  if (k === 'intro') {
    big(tr('Your year in music'), 760, 150);
    mid(tr('Tap to see what you listened to'), 1250, 46, 500);
  } else if (k === 'min') {
    mid(tr('You listened to music for'), 520);
    x.font = `900 300px ${WRF}`;
    x.fillText(d.min.toLocaleString(), 80, 900);
    mid(tr('minutes'), 1010, 80, 800);
    mid(trf('That is {n} plays', { n: d.plays }), 1250, 50, 500);
  } else if (k === 'top1') {
    const t = d.top[0];
    mid(tr('Your #1 track'), 340, 56);
    await wrArt(x, t, 190, 440, 700);
    x.fillStyle = '#fff';
    let y = big(t.name, 1300, 96);
    if (t.artist) y = mid(t.artist, y + 10, 56, 500);
    mid(trf('Played {n} times', { n: lh[t.id].n }), y + 40, 48, 500);
  } else if (k === 'top5') {
    mid(trf('Your top {n}', { n: Math.min(5, d.top.length) }), 340, 72, 900);
    let y = 470;
    for (let i = 0; i < Math.min(5, d.top.length); i++) {
      const t = d.top[i];
      x.fillStyle = 'rgba(255,255,255,.6)';
      x.font = `900 72px ${WRF}`;
      x.fillText(String(i + 1), 90, y + 125);
      await wrArt(x, t, 170, y, 180);
      x.fillStyle = '#fff';
      x.font = `800 54px ${WRF}`;
      wrText(x, t.name, 390, y + 80, 600, 60, 1);
      x.fillStyle = 'rgba(255,255,255,.7)';
      x.font = `500 40px ${WRF}`;
      x.fillText(trf('{n} plays', { n: lh[t.id].n }), 390, y + 145);
      y += 250;
    }
  } else if (k === 'arts') {
    mid(tr('Your favorite artists'), 340, 72, 900);
    let y = 520;
    d.topA.forEach(([n, c], i) => {
      x.fillStyle = i ? '#fff' : '#ffe066';
      x.font = `900 ${i ? 70 : 96}px ${WRF}`;
      wrText(x, i + 1 + '. ' + n, 90, y, W - 180, 90, 1);
      x.fillStyle = 'rgba(255,255,255,.7)';
      x.font = `500 40px ${WRF}`;
      x.fillText(trf('{n} plays', { n: c }), 130, y + 60);
      y += i ? 190 : 230;
    });
  } else if (k === 'time') {
    mid(tr('Your time is'), 360, 56);
    big(tr(d.part).toLowerCase(), 500, 150);
    const mx = Math.max(...ls.h, 1),
      bw = 36;
    for (let i = 0; i < 24; i++) {
      const hh = (ls.h[i] / mx) * 560;
      x.fillStyle = `rgba(255,255,255,${0.35 + (0.65 * ls.h[i]) / mx})`;
      x.fillRect(90 + i * 38, 1500 - hh, bw - 6, Math.max(4, hh));
    }
    x.fillStyle = 'rgba(255,255,255,.7)';
    x.font = `500 36px ${WRF}`;
    ['0', '6', '12', '18', '23'].forEach((l, j) => x.fillText(l, 90 + [0, 6, 12, 18, 23][j] * 38, 1560));
  } else if (k === 'lib') {
    mid(tr('Your library'), 340, 72, 900);
    const lib = tracks.reduce((p, t) => p + (t.dur || 0), 0);
    [
      [tracks.length, 'tracks'],
      [favs.size, 'in Favorites'],
      [pls.length, 'albums'],
      lib >= 3600 ? [Math.round((lib / 3600) * 10) / 10, 'hours of music'] : [Math.round(lib / 60), 'minutes of music']
    ].forEach(([v, l], i) => {
      x.fillStyle = '#fff';
      x.font = `900 170px ${WRF}`;
      x.fillText(String(v), 90, 620 + i * 300);
      x.fillStyle = 'rgba(255,255,255,.75)';
      x.font = `600 50px ${WRF}`;
      x.fillText(tr(l), 90, 690 + i * 300);
    });
  } else if (k === 'end') {
    big(tr('Thanks for listening'), 820, 130);
    mid('Voxelify', 1250, 60, 800);
  }
  $('wrbars').innerHTML = wrS.map((_, i) => `<i class="${i <= wrI ? 'on' : ''}"></i>`).join('');
}
/* открыть «Год в музыке» */
function wrOpen() {
  const d = wrData();
  if (d.plays < 3) {
    toast(tr('Listen to a few more tracks: your year in music needs at least 3 plays.'));
    return;
  }
  wrS = wrSlides(d);
  wrI = 0;
  $('wr').hidden = false;
  wrDraw();
  $('wrshare').hidden = !(navigator.canShare && navigator.share);
}
const wrGo = n => {
  wrI = Math.max(0, Math.min(wrS.length - 1, wrI + n));
  wrDraw();
};
const wrBlob = () => new Promise(r => $('wrc').toBlob(r, 'image/png'));
/* #Неоновый курсор (мышь и тачпад) и неоновые касания (экраны). Один холст поверх всего; обычный курсор скрыт, только пока включён неоновый */
const CU = {
  x: -200,
  y: -200,
  rx: -200,
  ry: -200,
  rr: 14,
  pts: [],
  sp: [],
  rip: [],
  hov: false,
  down: false,
  last: 0,
  raf: 0,
  seen: false
};
const ccv = document.createElement('canvas');
ccv.id = 'curc';
ccv.setAttribute('aria-hidden', 'true');
document.body.appendChild(ccv);
const cg = ccv.getContext('2d');
let cDpr = 1;
function cSize() {
  cDpr = Math.min(2, devicePixelRatio || 1);
  ccv.width = Math.round(innerWidth * cDpr);
  ccv.height = Math.round(innerHeight * cDpr);
}
cSize();
addEventListener('resize', cSize);
const fineP = matchMedia('(pointer:fine)'),
  rmQ = matchMedia('(prefers-reduced-motion: reduce)');
const curOn = () => !!cfg.cur && cfg.cur !== 'off' && !(typeof SAVER !== 'undefined' && SAVER);
/* включить или выключить неоновый курсор по настройке */
function curApply() {
  document.documentElement.classList.toggle('ccur', curOn() && CU.seen);
  document.documentElement.dataset.cur = cfg.cur || 'off';
}
function curKick() {
  CU.last = performance.now();
  if (!CU.raf) CU.raf = requestAnimationFrame(curFrame);
}
const curCol = (t, dh, l, a) => {
  const y = hueYel(hexHue(AC)),
    h =
      (hexHue(AC) +
        (cfg.cshim ? (y ? -15 - Math.sin(t / 650) * 15 : Math.sin(t / 650) * 38) : 0) +
        (y ? -(Math.abs(dh || 0) % 60) * 0.5 : dh || 0) +
        360) %
      360;
  return `hsla(${h} 100% ${l || 66}% / ${a == null ? 1 : a})`;
};
const PIX = [
  'X..........',
  'XX.........',
  'XoX........',
  'XooX.......',
  'XoooX......',
  'XooooX.....',
  'XoooooX....',
  'XooooooX...',
  'XoooooooX..',
  'XooooooooX.',
  'XoooooXXXXX',
  'XooXooX....',
  'XoX.XooX...',
  'XX..XooX...',
  'X....XooX..',
  '.....XooX..',
  '......XX...'
];
document.addEventListener(
  'pointermove',
  e => {
    if (e.pointerType !== 'mouse' || !fineP.matches) return;
    if (e.target && e.target.tagName === 'IFRAME') return;
    CU.seen = true;
    if (!document.documentElement.classList.contains('ccur')) curApply();
    const fx = CU.x < -100;
    CU.x = e.clientX;
    CU.y = e.clientY;
    if (fx) {
      CU.rx = CU.x;
      CU.ry = CU.y;
    }
    const now = performance.now();
    if (curOn()) {
      CU.pts.push([CU.x, CU.y, now]);
      if (CU.pts.length > 40) CU.pts.shift();
      if (cfg.cur === 'sparks' && !rmQ.matches)
        for (let i = 0; i < 2; i++)
          CU.sp.push({
            x: CU.x,
            y: CU.y,
            vx: (Math.random() - 0.5) * 2.2,
            vy: (Math.random() - 0.5) * 2.2 - 0.6,
            l: 1,
            d: 0.018 + Math.random() * 0.02,
            h: (Math.random() - 0.5) * 80,
            r: 1 + Math.random() * 2.2
          });
    }
    const t = e.target && e.target.closest ? e.target : null;
    CU.hov = !!(t && t.closest('button,a,select,label,[role=button],.row,.tile,.card,.qrow,.lk,input[type=range]'));
    curKick();
  },
  { passive: true }
);
document.addEventListener(
  'pointerdown',
  e => {
    const touch = e.pointerType !== 'mouse';
    if (touch ? cfg.ctap : curOn() && cfg.cclick) {
      CU.rip.push({ x: e.clientX, y: e.clientY, t: performance.now(), big: touch });
      if (!rmQ.matches)
        for (let i = 0; i < (touch ? 14 : 9); i++) {
          const a = Math.random() * 6.28,
            v = 1.5 + Math.random() * (touch ? 4 : 3);
          CU.sp.push({
            x: e.clientX,
            y: e.clientY,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v,
            l: 1,
            d: 0.03 + Math.random() * 0.02,
            h: (Math.random() - 0.5) * 90,
            r: 1.2 + Math.random() * 2
          });
        }
    }
    if (!touch) CU.down = true;
    curKick();
  },
  { passive: true }
);
document.addEventListener(
  'pointerup',
  () => {
    CU.down = false;
    curKick();
  },
  { passive: true }
);
/* спрятать нарисованный курсор: мышь ушла со страницы или на чужое окно внутри неё (YouTube). Там курсор обычный, и наш остался бы вторым */
function curAway() {
  CU.x = CU.y = CU.rx = CU.ry = -200;
  CU.pts = [];
  curKick();
}
document.documentElement.addEventListener('mouseleave', curAway);
document.addEventListener(
  'pointerover',
  e => {
    if (e.target && e.target.tagName === 'IFRAME') curAway();
  },
  { passive: true }
);
/* один кадр курсора: стрелка, хвост и вспышки */
function curFrame(now) {
  CU.raf = 0;
  const W = innerWidth,
    H = innerHeight,
    s = +cfg.csize || 1,
    k = cfg.cur,
    on = curOn() && CU.seen && fineP.matches && CU.x > -100 && !document.documentElement.classList.contains('ptov');
  cg.setTransform(cDpr, 0, 0, cDpr, 0, 0);
  cg.clearRect(0, 0, W, H);
  cg.lineCap = cg.lineJoin = 'round';
  // круги и вспышки (клик и касание)
  CU.rip = CU.rip.filter(r => {
    const p = Math.max(0, (now - r.t) / (r.big ? 650 : 450));
    if (p >= 1) return false;
    const R = (r.big ? 64 : 38) * s * (1 - Math.pow(1 - p, 3));
    cg.shadowBlur = 18;
    cg.shadowColor = curCol(now);
    cg.strokeStyle = curCol(now, 0, 66, 1 - p);
    cg.lineWidth = (r.big ? 3.5 : 2.5) * (1 - p) + 0.5;
    cg.beginPath();
    cg.arc(r.x, r.y, R, 0, 6.283);
    cg.stroke();
    if (r.big) {
      cg.strokeStyle = curCol(now, 40, 70, (1 - p) * 0.6);
      cg.beginPath();
      cg.arc(r.x, r.y, R * 0.6, 0, 6.283);
      cg.stroke();
    }
    return true;
  });
  // искры
  CU.sp = CU.sp.filter(q => {
    q.x += q.vx;
    q.y += q.vy;
    q.vy += 0.05;
    q.l -= q.d;
    if (q.l <= 0) return false;
    cg.shadowBlur = 10;
    cg.shadowColor = curCol(now, q.h);
    cg.fillStyle = curCol(now, q.h, 70, q.l);
    cg.beginPath();
    cg.arc(q.x, q.y, q.r * s * q.l + 0.3, 0, 6.283);
    cg.fill();
    return true;
  });
  if (on) {
    const col = curCol(now),
      x = CU.x,
      y = CU.y;
    cg.shadowColor = col;
    cg.shadowBlur = 16 * s;
    CU.pts = CU.pts.filter(p => now - p[2] < (k === 'comet' ? 260 : 380));
    const ease = rmQ.matches ? 1 : 0.22;
    CU.rx += (x - CU.rx) * ease;
    CU.ry += (y - CU.ry) * ease;
    CU.rr += ((CU.hov ? 24 : 15) * (CU.down ? 0.8 : 1) - CU.rr) * 0.25;
    if (k === 'ring') {
      cg.strokeStyle = col;
      cg.lineWidth = 2 * s;
      cg.beginPath();
      cg.arc(CU.rx, CU.ry, CU.rr * s, 0, 6.283);
      cg.stroke();
      if (CU.hov) {
        cg.fillStyle = curCol(now, 0, 66, 0.12);
        cg.fill();
      }
      cg.fillStyle = '#fff';
      cg.beginPath();
      cg.arc(x, y, 2.6 * s, 0, 6.283);
      cg.fill();
      cg.fillStyle = col;
      cg.beginPath();
      cg.arc(x, y, 1.6 * s, 0, 6.283);
      cg.fill();
    } else if (k === 'trail') {
      const P = CU.pts;
      for (let i = 1; i < P.length; i++) {
        const f = i / P.length;
        cg.strokeStyle = curCol(now, (1 - f) * -60, 66, f);
        cg.lineWidth = (1 + 6 * f) * s;
        cg.beginPath();
        cg.moveTo(P[i - 1][0], P[i - 1][1]);
        cg.lineTo(P[i][0], P[i][1]);
        cg.stroke();
      }
      cg.fillStyle = '#fff';
      cg.beginPath();
      cg.arc(x, y, (CU.hov ? 5 : 3.5) * s, 0, 6.283);
      cg.fill();
    } else if (k === 'sparks') {
      cg.fillStyle = col;
      cg.beginPath();
      cg.arc(x, y, (CU.hov ? 6 : 4) * s, 0, 6.283);
      cg.fill();
      cg.fillStyle = '#fff';
      cg.beginPath();
      cg.arc(x, y, 1.8 * s, 0, 6.283);
      cg.fill();
    } else if (k === 'comet') {
      const P = CU.pts;
      for (let i = 0; i < P.length; i++) {
        const f = (i + 1) / P.length;
        cg.fillStyle = curCol(now, (1 - f) * 50, 62, f * 0.8);
        cg.beginPath();
        cg.arc(P[i][0], P[i][1], (1.5 + 6 * f) * s, 0, 6.283);
        cg.fill();
      }
      cg.fillStyle = '#fff';
      cg.beginPath();
      cg.arc(x, y, (CU.hov ? 7.5 : 6) * s, 0, 6.283);
      cg.fill();
      cg.strokeStyle = col;
      cg.lineWidth = 2 * s;
      cg.stroke();
    } else if (k === 'cross') {
      const g = (CU.hov ? 7 : 4) * s,
        L = g + 9 * s;
      cg.strokeStyle = col;
      cg.lineWidth = 2 * s;
      cg.beginPath();
      cg.moveTo(x - L, y);
      cg.lineTo(x - g, y);
      cg.moveTo(x + g, y);
      cg.lineTo(x + L, y);
      cg.moveTo(x, y - L);
      cg.lineTo(x, y - g);
      cg.moveTo(x, y + g);
      cg.lineTo(x, y + L);
      cg.stroke();
      cg.save();
      cg.translate(x, y);
      cg.rotate(rmQ.matches ? 0 : now / 900);
      const d = (CU.hov ? 13 : 10) * s;
      cg.strokeStyle = curCol(now, 40, 70, 0.8);
      cg.lineWidth = 1.4 * s;
      cg.strokeRect(-d / 2, -d / 2, d, d);
      cg.restore();
      cg.fillStyle = '#fff';
      cg.fillRect(x - 1 * s, y - 1 * s, 2 * s, 2 * s);
    } else if (k === 'pixel') {
      const z = Math.max(1, Math.round(2 * s));
      cg.shadowBlur = 10 * s;
      for (let r = 0; r < PIX.length; r++)
        for (let c = 0; c < PIX[r].length; c++) {
          const ch = PIX[r][c];
          if (ch === '.') continue;
          cg.fillStyle = ch === 'X' ? col : CU.hov ? curCol(now, 0, 85) : '#0b0614';
          cg.fillRect(Math.round(x) + c * z, Math.round(y) + r * z, z, z);
        }
    }
    cg.shadowBlur = 0;
  }
  const busy =
    CU.sp.length ||
    CU.rip.length ||
    (on &&
      (now - CU.last < 900 ||
        Math.abs(CU.rx - CU.x) + Math.abs(CU.ry - CU.y) > 0.5 ||
        CU.pts.length ||
        cfg.cshim ||
        k === 'cross'));
  if (busy) CU.raf = requestAnimationFrame(curFrame);
}
window.__curReady = true;
curApply();
