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
/* #значок с сакурой: рисуется кодом, пиксельный, как обычный значок с молнией. Сетка 32 на 32 точки */
let sakIcoU = '';
function sakIco() {
  if (sakIcoU) return sakIcoU;
  const N = 32,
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
  /* вечернее небо: сверху темнее, снизу теплее */
  const SKY = ['#3a1140', '#4a1649', '#5e1c52', '#74245c', '#8a2d66'];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) dot(i, j, SKY[Math.max(0, Math.min(4, Math.floor(((j + 2.2 * Math.sin(i / 5)) / N) * 5)))]);
  /* цвет точки цветка: пять лепестков с вырезом на конце; '' — мимо цветка */
  const at = (i, j) => {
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
  };
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const q = at(i, j);
      if (q) dot(i, j, q);
      else if (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) dot(i, j, '#6b1748');
    }
  /* летящие лепестки по углам */
  for (const [i, j] of [
    [4, 5],
    [26, 4],
    [27, 27],
    [3, 26]
  ]) {
    dot(i, j, '#ffc9df');
    dot(i + 1, j, '#ff9dc6');
    dot(i, j + 1, '#ff7fb2');
  }
  return (sakIcoU = c.toDataURL('image/png'));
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
  if (sakOn()) {
    if (favLast !== 'sak') favSet(sakIco());
    favLast = 'sak';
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
