/* ─── Название и значок, меню по правой кнопке ─── */
/* #название и значок: переливы неона или один цвет (Настройки → Цвета) */
/* буквы идут за цветом своей панели: у белого интерфейса на тёмном фоне буквы тёмные */
function inkFix() {
  const r = document.documentElement,
    S = (k, v) => r.style.setProperty(k, v);
  let fix = false;
  try {
    if (/^#[0-9a-f]{6}$/i.test(cfg.uic || '')) {
      const pl = lum(cfg.uic) > 0.5,
        bl = lum(r.style.getPropertyValue('--bg').trim() || '#000000') > 0.5;
      if (pl !== bl) {
        fix = true;
        S('--ink', pl ? '#1d0b36' : '#f3eaff');
        S('--mute', pl ? '#6f5f91' : '#a898c9');
      }
    }
  } catch (e) {}
  const ink = r.style.getPropertyValue('--ink').trim();
  const lt = /^#[0-9a-f]{6}$/i.test(ink) ? lum(ink) < 0.5 : false;
  r.classList.toggle('lt', lt);
  r.classList.toggle('inkfix', fix);
  S('--tsh', lt ? '#ffffffcc' : '#000000b3');
}
applyTheme = (f =>
  function () {
    const x = f.apply(this, arguments);
    inkFix();
    return x;
  })(applyTheme);
/* ниже дополнена 2 раза, все места: node tools/where.js lookMarks */
function lookMarks() {
  inkFix();
  document.documentElement.classList.toggle('lone', cfg.lshim === 'one');
}
/* значок вкладки берёт тот же цвет */
let favImg = null,
  favLast = '';
const favMap = new Map();
function favHue() {
  const r = getComputedStyle(document.documentElement),
    ah = parseFloat(r.getPropertyValue('--ah'));
  const h = document.querySelector('header h1');
  const s = cfg.lshim === 'one' || !h ? 0 : parseFloat(getComputedStyle(h).getPropertyValue('--lsh')) || 0;
  return (((Math.round(((isNaN(ah) ? 270 : ah) - 270 + s) / 4) * 4) % 360) + 360) % 360;
}
/* #значки тем: рисуются кодом, пиксельные, как обычный значок с молнией. Сетка 32 на 32 точки.
   sky — небо сверху вниз, out — обводка, dots — точки по углам, at(i, j) — цвет точки рисунка, '' — мимо него */
const THI = {
  /* цветок: пять лепестков с вырезом на конце */
  sakura: {
    sky: ['#3a1140', '#4a1649', '#5e1c52', '#74245c', '#8a2d66'],
    out: '#6b1748',
    dots: ['#ffc9df', '#ff9dc6', '#ff7fb2'],
    at(i, j) {
      const dx = i - 15.5,
        dy = j - 16.3,
        r = Math.hypot(dx, dy),
        st = (Math.PI * 2) / 5,
        a = Math.atan2(dy, dx) + Math.PI / 2,
        n = Math.round(a / st),
        d = a - n * st,
        u = r * Math.cos(d),
        v = Math.abs(r * Math.sin(d));
      if (r < 1.9) return '#fff3b8';
      const in1 = ((u - 7.6) / 6.7) ** 2 + (v / 5.3) ** 2 <= 1;
      if (!in1 || (u > 11.4 && v < (u - 11.4) * 0.55)) return '';
      if (u > 4.3 && u < 6.3 && v < 1) return '#ffd34f';
      if (r < 4) return '#e8488a';
      if (r * Math.sin(st / 2 - Math.abs(d)) < 0.62) return '#d9447f';
      if (r < 7.4) return '#ff7fb2';
      const lit = -dx - dy > 3; // свет падает слева сверху
      return r < 10.4 ? (lit ? '#ffb9d6' : '#ff9dc6') : lit ? '#fff0f7' : '#ffc9df';
    }
  },
  /* снежинка: шесть лучей с веточками */
  snow: {
    sky: ['#0d2350', '#123066', '#19407c', '#235393', '#2f69a8'],
    out: '#0f2c5e',
    dots: ['#ffffff', '#bfe4ff', '#8ac6f5'],
    at(i, j) {
      const dx = i - 15.5,
        dy = j - 15.5,
        r = Math.hypot(dx, dy),
        st = Math.PI / 3,
        a = Math.atan2(dy, dx) + Math.PI / 2,
        d = a - Math.round(a / st) * st,
        u = r * Math.cos(d),
        v = Math.abs(r * Math.sin(d));
      if (r < 2.6) return '#ffffff';
      if (u < 13 && v < 1) return u > 8 ? '#ffffff' : '#d3edff';
      /* две пары веточек, концами наружу */
      if (v < 4.4 && Math.abs(u - v * 0.6 - 7.2) < 0.95) return '#a9dbff';
      return '';
    }
  },
  /* ёлка со звездой и шарами */
  newyear: {
    sky: ['#2a0d2e', '#3a1034', '#4d1438', '#641a3a', '#7c223b'],
    out: '#12301f',
    dots: ['#ffffff', '#ffe08a', '#ffb3bd'],
    at(i, j) {
      const x = Math.abs(i - 15.5);
      if (j >= 2 && j <= 6 && x + Math.abs(j - 4) * 1.1 < 3) return '#ffd54a';
      if (j >= 26 && j <= 28 && x < 2) return '#8a5a34';
      if (j < 6 || j > 25) return '';
      const t = j < 12 ? [6, 0.95, 0.6] : j < 19 ? [11, 1.05, 2] : [17, 1.05, 3.4];
      if (x > (j - t[0]) * t[1] + t[2]) return '';
      if ((i * 5 + j * 7) % 23 === 0) return ['#ff5d6c', '#ffd54a', '#7fd8ff'][(i + j) % 3];
      return i < 13 ? '#4fd08a' : i < 19 ? '#33b071' : '#238a58';
    }
  },
  /* тыква с улыбкой */
  spooky: {
    sky: ['#1a0d33', '#26103f', '#34134a', '#451850', '#581f52'],
    out: '#5a1f08',
    dots: ['#ffd54a', '#ffae42', '#ff8f3d'],
    at(i, j) {
      const x = i - 15.5,
        y = j - 18,
        ax = Math.abs(x);
      if (j >= 5 && j <= 9 && Math.abs(x - (8 - j) * 0.5) < 1.6) return '#5fae4a';
      if ((x / 12.6) ** 2 + (y / 9.6) ** 2 > 1) return '';
      /* глаза, нос, рот */
      if (y > -5 && y < 0 && Math.abs(ax - 5.5) < (y + 5) * 0.62) return '#ffe672';
      if (y >= 0.5 && y < 2.5 && ax < (y + 0.5) * 0.7) return '#ffe672';
      if (ax < 8 && y > 3.2 - ax * 0.12 && y < 6.6 - ax * 0.42 && !(Math.floor(ax) === 3 && y < 4.6)) return '#ffe672';
      return Math.abs(ax - 4.2) < 0.6 || Math.abs(ax - 9) < 0.6 ? '#d9621a' : x + y < -6 ? '#ffb05e' : '#ff8a30';
    }
  },
  /* солнце с полосами над водой */
  sunset: {
    sky: ['#3b1450', '#5c1c5c', '#86285f', '#b53d5c', '#de5f55'],
    out: '#a8325a',
    dots: ['#ffe9b0', '#ffc27a', '#ff9e6b'],
    at(i, j) {
      const x = i - 15.5;
      if (Math.hypot(x, j - 15) > 11.5) return '';
      if (j > 15 && (j - 15) % 3 === 0) return '';
      return j < 9 ? '#fff0b3' : j < 14 ? '#ffd873' : j < 19 ? '#ffab5e' : '#ff7f63';
    }
  },
  /* волна с пеной */
  ocean: {
    sky: ['#04283f', '#063a55', '#084d6b', '#0a617f', '#0d7692'],
    out: '#03445f',
    dots: ['#ffffff', '#b8f3ff', '#7ee3f5'],
    at(i, j) {
      const top = 17 - 9 * Math.exp(-(((i - 12) / 7.5) ** 2)) + 1.2 * Math.sin(i / 2.4);
      /* завиток гребня */
      if (Math.hypot(i - 19.5, j - 12.5) < 4.6 && Math.hypot(i - 19, j - 14) > 3.4 && j < 15) return '#ffffff';
      if (j < top || j > 28 || i < 2 || i > 29) return '';
      const d = j - top;
      return d < 1.6 ? '#ffffff' : d < 3.6 ? '#a6f0fb' : (j + Math.round(2 * Math.sin(i / 3))) % 5 === 0 ? '#7ee3f5' : d < 9 ? '#35c3de' : '#1a93b8';
    }
  },
  /* планета с кольцом */
  space: {
    sky: ['#0b0722', '#110a30', '#180e3f', '#20134f', '#2a1960'],
    out: '#1c0f45',
    dots: ['#ffffff', '#cfc0ff', '#8fd3ff'],
    at(i, j) {
      const x = i - 15.5,
        y = j - 15.5,
        u = x * 0.93 + y * -0.37,
        v = x * 0.37 + y * 0.93,
        q = Math.hypot(u / 14.2, v / 4.3),
        ring = q < 1 && q > 0.72,
        ball = Math.hypot(x, y) < 8.2;
      if (ring && (!ball || v > 0)) return q > 0.86 ? '#ffd9a0' : '#ffb37a';
      if (!ball) return '';
      return v < -4 ? '#cbb8ff' : v < -1 ? '#a48bff' : v < 3 ? '#8a6cf5' : '#6a4bd6';
    }
  },
  /* лист с прожилками */
  forest: {
    sky: ['#062417', '#09331f', '#0d4328', '#125433', '#18663e'],
    out: '#0a3a20',
    dots: ['#f4ffb8', '#c8f58a', '#9fe870'],
    at(i, j) {
      const x = i - 15.5,
        y = j - 15.5,
        u = (x - y) * 0.707, // вдоль листа: от черешка вправо вверх
        v = (x + y) * 0.707;
      if (u > -15 && u < -9 && Math.abs(v) < 1) return '#8a6a3a';
      if (u < -11 || u > 14) return '';
      const w = 8.2 * Math.sin((Math.PI * (u + 11)) / 25) ** 0.8;
      if (Math.abs(v) > w) return '';
      if (Math.abs(v) < 0.8) return '#e4ffc9';
      if ((((u - Math.abs(v) * 0.8) % 5) + 5) % 5 < 1) return '#b6f5a6';
      return v < 0 ? '#6fe39a' : '#3dbd74';
    }
  }
};
const thIcoU = {};
/* готовый значок темы: картинка 192×192 */
function thIco(k) {
  if (thIcoU[k]) return thIcoU[k];
  const { sky, out, dots, at } = THI[k],
    N = 32,
    K = 6,
    c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = c.height = N * K;
  const dot = (i, j, col) => {
    x.fillStyle = col;
    x.fillRect(i * K, j * K, K, K);
  };
  x.beginPath();
  x.roundRect(0, 0, N * K, N * K, 42);
  x.clip();
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const q = at(i, j);
      dot(
        i,
        j,
        q ||
          (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)
            ? out
            : sky[Math.max(0, Math.min(4, Math.floor(((j + 2.2 * Math.sin(i / 5)) / N) * 5)))])
      );
    }
  for (const [i, j] of [
    [4, 5],
    [26, 4],
    [27, 27],
    [3, 26]
  ]) {
    dot(i, j, dots[0]);
    dot(i + 1, j, dots[1]);
    dot(i, j + 1, dots[2]);
  }
  return (thIcoU[k] = c.toDataURL('image/png'));
}
/* поставить значок вкладки */
function favSet(u) {
  let l = document.querySelector('link[rel=icon]');
  if (!l) {
    l = document.createElement('link');
    l.rel = 'icon';
    document.head.appendChild(l);
  }
  l.href = u;
}
function favTint() {
  const th = thNow();
  if (th) {
    if (favLast !== th) favSet(thIco(th));
    favLast = th;
    return;
  }
  if (!favImg) {
    favImg = new Image();
    favImg.onload = favTint;
    favImg.src = 'icon-192.png';
    return;
  }
  if (!favImg.complete || !favImg.naturalWidth) return;
  const d = favHue();
  if (String(d) === favLast) return;
  favLast = String(d);
  let u = favMap.get(d);
  if (!u) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.drawImage(favImg, 0, 0, 64, 64);
    const im = x.getImageData(0, 0, 64, 64),
      p = im.data;
    if (d) icoTint(p, (d + 270) % 360);
    x.putImageData(im, 0, 0);
    u = c.toDataURL('image/png');
    if (favMap.size > 100) favMap.clear();
    favMap.set(d, u);
  }
  favSet(u);
}
restyle = (f =>
  function () {
    const x = f.apply(this, arguments);
    try {
      lookMarks();
      favTint();
    } catch (e) {}
    return x;
  })(restyle);
try {
  lookMarks();
  favTint();
} catch (e) {}
{
  const s = document.querySelector('.seg[data-k=lshim]');
  if (s)
    s.addEventListener('click', () =>
      setTimeout(() => {
        try {
          persist();
        } catch (e) {}
      }, 0)
    );
}
setInterval(() => {
  if (!document.hidden && cfg.lshim !== 'one')
    try {
      favTint();
    } catch (e) {}
}, 500);

/* #правая кнопка (или долгое нажатие) на важных кнопках: быстрый выбор, как в Telegram */
const ck = (on, l) => l + (on ? ' ✓' : '');
function rpSet(v) {
  for (let i = 0; i < 3 && repeat !== v; i++) $('rp').click();
}
function volTo(v) {
  const s = $('vl');
  if (!s) return;
  a.muted = false;
  s.value = v;
  s.dispatchEvent(new Event('input', { bubbles: true }));
}
/* меню по правой кнопке на кнопках плеера */
function playerMenu(id) {
  const vol = Math.round((a.muted ? 0 : a.volume) * 100);
  if (id === 'pp')
    return [
      { ic: a.paused ? 'play' : 'pause', l: tr(a.paused ? 'Play' : 'Pause'), f: () => $('pp').click() },
      {
        ic: 'undo',
        l: tr('From the start'),
        f: () => {
          try {
            a.currentTime = 0;
          } catch (e) {}
          if (a.paused) $('pp').click();
        }
      },
      {
        ic: 'stop',
        l: tr('Stop'),
        f: () => {
          try {
            a.pause();
            a.currentTime = 0;
          } catch (e) {}
        }
      }
    ];
  if (id === 'nx')
    return [
      { ic: 'next', l: tr('Next track'), f: () => $('nx').click() },
      ...(queue.length > 1
        ? [{ ic: 'shuffle', l: tr('Random track'), f: () => play(Math.floor(Math.random() * queue.length)) }]
        : []),
      { ic: 'queue', l: tr('Show the queue'), f: () => qOpen() }
    ];
  if (id === 'pv')
    return [
      { ic: 'prev', l: tr('Previous track'), f: () => $('pv').click() },
      {
        ic: 'undo',
        l: tr('From the start'),
        f: () => {
          try {
            a.currentTime = 0;
          } catch (e) {}
        }
      }
    ];
  if (id === 'rp')
    return [
      {
        lbl: tr('Repeat'),
        chips: [
          [0, 'Off'],
          [1, 'All'],
          [2, 'One']
        ].map(([v, n]) => ({ l: ck(repeat === v, tr(n)), f: () => rpSet(v) }))
      }
    ];
  if (id === 'sh')
    return [
      { ic: 'shuffle', l: ck(shuffle, tr('Shuffle')), f: () => $('sh').click() },
      ...(tracks.length > 1
        ? [
            {
              ic: 'disc',
              l: tr('Shuffle all music'),
              f: () => {
                queue = tracks.slice();
                uq = [];
                if (!shuffle) $('sh').click();
                play(Math.floor(Math.random() * queue.length));
              }
            }
          ]
        : [])
    ];
  if (id === 'mute' || id === 'vl')
    return [
      { ic: a.muted ? 'vol' : 'mute', l: tr(a.muted ? 'Sound on' : 'Sound off'), f: () => $('mute').click() },
      {
        lbl: tr('Volume'),
        chips: [25, 50, 75, 100].map(v => ({ l: ck(!a.muted && vol === v, v + '%'), f: () => volTo(v / 100) }))
      },
      /* на каком устройстве играть */
      ...(outCan() ? [{ sep: 1 }, { ic: 'vol', l: tr('Play on') + '…', f: outMenu }] : [])
    ];
  if (id === 'spd')
    return [
      {
        lbl: tr('Speed'),
        chips: [0.5, 0.75, 1, 1.25, 1.5, 2].map(v => ({ l: ck(Math.abs(speed - v) < 0.001, v + '×'), f: () => setSpeed(v) }))
      }
    ];
  return null;
}
/* меню звука в саундпаде */
function padMenu(el) {
  const own = el.dataset.padf;
  return [
    {
      lbl: tr('Effects volume'),
      chips: [25, 50, 75, 100].map(v => ({
        l: ck(!FX.m && Math.round(+FX.v) === v, v + '%'),
        f: () => {
          FX.v = v;
          FX.m = false;
          fxVolSet();
          if ($('vmd') && !$('vmd').hidden) vmDraw();
        }
      }))
    },
    {
      ic: FX.m ? 'vol' : 'mute',
      l: tr(FX.m ? 'Turn on the effects' : 'Mute the effects'),
      f: () => {
        FX.m = !FX.m;
        fxVolSet();
        if ($('vmd') && !$('vmd').hidden) vmDraw();
      }
    },
    ...(own ? [{ sep: 1 }, { ic: 'trash', l: tr('Delete'), danger: 1, f: () => padDel(own) }] : [])
  ];
}
/* написать или позвонить: только друзьям */
function personItems(uid) {
  const me = myUid();
  if (!me || uid === me) return [];
  const pid = pairId(me, uid),
    fr = SOC.fr && SOC.fr[pid] && SOC.fr[pid].st === 'ok';
  return fr
    ? [
        { ic: 'chat', l: tr('Send a message'), f: () => chatOpen(pid) },
        { ic: 'phone', l: tr('Start a call'), f: () => callStart(uid) }
      ]
    : [];
}
