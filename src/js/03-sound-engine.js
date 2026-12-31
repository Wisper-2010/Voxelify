/* ─── Обработка звука, цвета неона, уровни громкости ─── */
/* Система обработки звука: бас → высокие → усиление → анализатор (для визуализатора) */
let ctx = null,
  bassF,
  trebF,
  gainN,
  an,
  an2,
  eqF = [],
  compN,
  levG,
  fadeG,
  xfOut = false;
/* собирает цепочку звука один раз, при первом включении */
function graph() {
  if (ctx) return;
  try {
    const c = new (window.AudioContext || window.webkitAudioContext)(),
      s = c.createMediaElementSource(a);
    bassF = c.createBiquadFilter();
    bassF.type = 'lowshelf';
    bassF.frequency.value = 120;
    trebF = c.createBiquadFilter();
    trebF.type = 'highshelf';
    trebF.frequency.value = 4000;
    gainN = c.createGain();
    an = c.createAnalyser();
    an.fftSize = 256;
    s.connect(bassF);
    bassF.connect(trebF);
    eqF = EQF.map(f => {
      const b = c.createBiquadFilter();
      b.type = 'peaking';
      b.frequency.value = f;
      b.Q.value = 1.4;
      return b;
    });
    let last = trebF;
    eqF.forEach(b => {
      last.connect(b);
      last = b;
    }); // 10-полосный эквалайзер
    compN = c.createDynamicsCompressor();
    levG = c.createGain();
    fadeG = c.createGain();
    last.connect(compN);
    compN.connect(levG);
    levG.connect(gainN);
    gainN.connect(fadeG);
    fadeG.connect(an);
    an.connect(c.destination);
    an2 = c.createAnalyser();
    an2.fftSize = 1024;
    an2.smoothingTimeConstant = 0.3;
    an2.minDecibels = -85;
    an2.maxDecibels = -10;
    gainN.connect(an2);
    ctx = c;
    applyAudio();
  } catch (e) {
    ctx = null;
  }
}
let scT = 0;
/* проверка, что звук правда идёт; если нет, цепочка чинится */
function soundCheck() {
  clearTimeout(scT);
  scT = setTimeout(() => {
    if (!a.paused) return;
    try {
      graph();
      if (!ctx) return;
      applyAudio();
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime + 0.02,
        v = (a.muted ? 0 : a.volume) * 0.12; // проверочный тон проходит через бас, частоты и усиление и учитывает громкость
      [
        [90, 0.5],
        [1000, 0.35],
        [7000, 0.25]
      ].forEach(([f, k]) => {
        const o = ctx.createOscillator(),
          g = ctx.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * k), t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
        o.connect(g);
        g.connect(bassF);
        o.start(t);
        o.stop(t + 0.5);
      });
    } catch (e) {}
  }, 140);
}
const EQF = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const EQP = {
  flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  bass: [7, 6, 5, 3, 1, 0, 0, 0, 0, 0],
  vocal: [-2, -2, -1, 1, 3, 4, 4, 2, 0, -1],
  headphones: [4, 3, 1, 0, -1, 0, 1, 3, 4, 3],
  car: [6, 5, 3, 1, -1, 0, 1, 2, 3, 2],
  rock: [5, 4, 2, 0, -1, 0, 2, 3, 4, 4],
  electronic: [6, 5, 2, 0, -2, 1, 0, 2, 4, 5],
  classical: [4, 3, 2, 0, 0, 0, -1, 1, 3, 4],
  quiet: [-3, -2, -1, 0, 1, 2, 2, 1, 0, -1]
};
/* значения эквалайзера списком чисел */
const eqArr = () => {
  const v = String(cfg.eq || '')
    .split(',')
    .map(Number);
  return EQF.map((_, i) => (isFinite(v[i]) ? Math.max(-12, Math.min(12, v[i])) : 0));
};
/* переносит настройки звука (бас, эквалайзер, усиление) в цепочку */
function applyAudio() {
  $('viz').style.display = cfg.viz === 'off' ? 'none' : 'block';
  if (window.__fxReady) fxApply();
  if (!ctx) return;
  bassF.gain.value = cfg.bass;
  trebF.gain.value = cfg.treble;
  gainN.gain.value = cfg.boost / 100;
  const g = eqArr();
  eqF.forEach((b, i) => (b.gain.value = cfg.eqon ? g[i] : 0));
  if (compN) {
    const on = !!cfg.lev;
    compN.threshold.value = on ? -26 : 0;
    compN.knee.value = on ? 24 : 0;
    compN.ratio.value = on ? 5 : 1;
    compN.attack.value = 0.004;
    compN.release.value = 0.3;
    levG.gain.value = on ? 1.7 : 1;
  }
} // выравнивание громкости: мягкий компрессор поднимает тихое и сдерживает громкое
/* Помощники для цвета: смешивание, яркость, перевод HSL и HEX туда и обратно */
const hex2rgb = h => {
  h = h.replace('#', '');
  return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16));
};
const rgb2hex = a =>
  '#' +
  a
    .map(v =>
      Math.max(0, Math.min(255, Math.round(v)))
        .toString(16)
        .padStart(2, '0')
    )
    .join('');
const mix = (a, b, t) => {
  const x = hex2rgb(a),
    y = hex2rgb(b);
  return rgb2hex(x.map((v, i) => v + (y[i] - v) * t));
};
const lum = h => {
  const [r, g, b] = hex2rgb(h);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const hsl2hex = (h, s, l) => {
  s /= 100;
  l /= 100;
  const k = n => (n + h / 30) % 12,
    a = s * Math.min(l, 1 - l),
    f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgb2hex([f(0) * 255, f(8) * 255, f(4) * 255]);
};
const hexHue = h => {
  const [r, g, b] = hex2rgb(h).map(v => v / 255),
    mx = Math.max(r, g, b),
    d = mx - Math.min(r, g, b);
  if (!d) return 0;
  const H = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return Math.round((H * 60 + 360) % 360);
};
const BGD = '#0d0618',
  BGL = '#f3ecff',
  DARK = [BGD, '#0a1222', '#07150f', '#1a0911', '#141414'],
  LIGHT = [BGL, '#eaf2ff', '#eaf7ee', '#fff0f3', '#f4f4f4'];
try {
  const sv = JSON.parse(localStorage.getItem('voxellify-cfg') || '{}');
  if (!sv.lang) {
    const nl = (navigator.languages || [navigator.language || 'en'])
      .map(x => String(x).slice(0, 2).toLowerCase())
      .find(x => x === 'en' || LG[x]);
    if (nl) cfg.lang = nl;
  }
  Object.assign(cfg, sv);
  if (sv.bg && !sv.theme) cfg.theme = sv.bg === 'light' ? 'light' : 'dark';
  if (sv.hue !== undefined && !sv.acc) cfg.acc = hsl2hex(sv.hue, 100, 68);
  delete cfg.hue;
  delete cfg.bg;
} catch (e) {}
if (!['cubes', 'bars', 'wave', 'mirror', 'peaks', 'ribbon', 'dots', 'off'].includes(cfg.viz)) cfg.viz = 'cubes';
if (!['voxel', 'wood', 'stone', 'metal', 'soft', 'pixel', 'glass', 'custom', 'off'].includes(cfg.ui)) cfg.ui = 'off';
if (!['voxel', 'glass', 'terminal', 'pixel', 'flat', 'custom'].includes(cfg.skin)) cfg.skin = 'voxel';
cfg.bgon = !!cfg.bgon;
cfg.bgdim = Math.min(90, Math.max(0, +cfg.bgdim || 0));
cfg.bgblur = Math.min(24, Math.max(0, +cfg.bgblur || 0));
cfg.bgbri = cfg.bgbri == null || !isFinite(+cfg.bgbri) ? 100 : Math.min(400, Math.max(0, +cfg.bgbri));
/* Уровни звука (усиление в %, бас в дБ, частоты в дБ): у каждого ползунок и поле; выше «опасного» нужно подтверждение */
const CTRL = {
    boost: { min: 0, max: 1000, danger: 300 },
    bass: { min: -20, max: 20, danger: 10 },
    treble: { min: -20, max: 20, danger: 10 }
  },
  NUMS = { boost: 'boostn', bass: 'bassn', treble: 'treblen' };
const clampC = (k, v) => {
  v = parseFloat(v);
  return isFinite(v) ? Math.min(CTRL[k].max, Math.max(CTRL[k].min, v)) : DEF[k];
};
const clampCfg = () => {
  Object.keys(CTRL).forEach(k => (cfg[k] = clampC(k, cfg[k])));
  if (!['0', '1', '2'].includes(String(cfg.bgvar))) cfg.bgvar = '0';
  cfg.bgvar = String(cfg.bgvar);
};
clampCfg();
let AC = null,
  rbH = 0,
  PAL = null;
/* Цвет радуги по оттенку. На светлой теме жёлто-зелёные оттенки темнее, чтобы белый текст на кнопках читался */
const rbC = h => hsl2hex(h, 100, cfg.theme === 'light' ? 46 - 16 * Math.max(0, 1 - Math.abs(h - 100) / 90) : 68);
/* Неон отдельного трека: у него могут быть свои цвет, фон, свечение, радуга и палитра. E() — настройки, которые действуют прямо сейчас */
let curNeon = null,
  sheetOpen = false,
  scope = 'global',
  scopeId = null;
const NEON = ['acc', 'bgc', 'glow', 'rainbow', 'rspeed', 'palette', 'nfx'],
  pick = (o, ks) => Object.fromEntries(ks.map(k => [k, o[k]])),
  E = () => (sheetOpen || !curNeon ? thLook(cfg) : { ...cfg, ...curNeon }); // AC — цвет неона, который виден сейчас, rbH — текущий оттенок радуги
/* ================= #темы фонов: Sakurify, Snowify, Newyearify… ================= */
/* Тема меняет название в шапке, цвет, значок и добавляет движение поверх своей картинки. Настройки человека не меняются:
   цвет темы кладётся сверху, а на другом фоне возвращается прежний.
   n — название, acc — неон, bgc — фон окон, fx — что летит (файл 48), sc — её нарисованные фоны (файлы 51 и 51b), w — слова в имени файла, по которым тема ставится сама.
   Значок темы рисует thIco (файл 41) */
const THEMES = {
  sakura: { n: 'Sakurify', acc: '#ff86b7', bgc: '#1f0a1a', fx: 'petals', sc: ['sakura', 'fuji', 'sakuranight', 'sakuralake', 'sakurabridge'], w: /sakura|cherry|blossom|сакур|цветен/i },
  snow: { n: 'Snowify', acc: '#8ad4ff', bgc: '#081524', fx: 'snow', sc: ['snowvillage', 'winterwood', 'snowcabin', 'aurora'], w: /snow|winter|\bice\b|снег|снеж|зим|мороз/i },
  newyear: { n: 'Newyearify', acc: '#ff5d6c', bgc: '#1c090d', fx: 'snow', sc: ['xmastree', 'nycity', 'fireworks', 'snowvillage'], w: /new.?year|christmas|xmas|нов\S* ?год|рождеств|(^|[^а-яё])[её]лк/i },
  spooky: { n: 'Spookify', acc: '#ff8f3d', bgc: '#170b06', fx: 'motes', sc: ['pumpkins', 'graveyard', 'witchmoon'], w: /halloween|spooky|pumpkin|хэллоуин|хеллоуин|тыкв/i },
  sunset: { n: 'Sunsetify', acc: '#ff8a70', bgc: '#1d0b10', fx: 'dust', sc: ['sunsetsea', 'savanna', 'clouds', 'dunes'], w: /sunset|sunrise|закат|рассвет/i },
  ocean: { n: 'Oceanify', acc: '#45cfe8', bgc: '#04141c', fx: 'bubbles', sc: ['ocean', 'lagoon', 'reef', 'waves'], w: /ocean|\bsea\b|beach|океан|море|пляж/i },
  space: { n: 'Spacify', acc: '#a48bff', bgc: '#0a0719', fx: 'space', sc: ['space', 'ringworld', 'blackhole', 'plexus'], w: /space|galaxy|cosmos|космос|галактик/i },
  forest: { n: 'Forestify', acc: '#6fe39a', bgc: '#07150d', fx: 'flies', sc: ['forest', 'mistwood', 'bamboo', 'autumnwood'], w: /forest|jungle|\bnature|(^|[^а-яё])лес|джунгл|природ/i }
};
/* нарисованные фоны обычного Voxelify; часть из них есть и у тем */
const VXSCN = ['synth', 'city', 'space', 'aurora', 'ocean', 'forest', 'lava', 'matrix', 'tunnel', 'rain', 'fireworks', 'waves', 'blackhole', 'plexus', 'dunes', 'clouds', 'equalizer', 'crystals'];
/* сцены темы th ('' — обычный Voxelify) */
const thScn = th => (THEMES[th] ? THEMES[th].sc : VXSCN);
/* свои фоны: список ведёт файл 63, тут он нужен сразу при запуске, чтобы цвет не мигал */
var OWNL = null;
try {
  OWNL = JSON.parse(localStorage.getItem('voxelify-bgs') || 'null');
} catch (e) {}
/* какая тема у фона v: выбранная человеком (cfg.vbgth), иначе сама. '' — обычный Voxelify */
function thOf(v) {
  const m = cfg.vbgth && cfg.vbgth[v];
  if (m !== undefined) return THEMES[m] ? m : '';
  if (v === 'sakura') return 'sakura';
  /* сцена, которой нет в обычном Voxelify, всегда приходит со своей темой */
  if (/^a-/.test(v) && !VXSCN.includes(v.slice(2))) return Object.keys(THEMES).find(k => THEMES[k].sc.includes(v.slice(2))) || '';
  const o = (OWNL || []).find(x => x.id === v);
  return (o && Object.keys(THEMES).find(k => THEMES[k].w.test(o.name))) || '';
}
/* тема, которая стоит сейчас */
const thNow = () => (cfg.vbg ? thOf(cfg.vbg) : '');
/* как приложение называется сейчас */
const appName = () => (thNow() ? THEMES[thNow()].n : 'Voxelify');
/* красит ли тема приложение: нет, если человек сам выбрал цвет на этом фоне */
function thCol() {
  return !!thNow() && cfg.sakown !== cfg.vbg && !(sheetOpen && scope === 'track');
}
function thLook(c) {
  if (!thCol()) return c;
  const t = THEMES[thNow()];
  return { ...c, acc: t.acc, rainbow: false, nfx: '', palette: false, bgc: c.bgc || t.bgc };
}
/* человек сам выбрал цвет: на этом фоне больше не подменяем (выбрать фон или тему заново — цвет темы вернётся) */
function thOwn() {
  if (scope === 'global' && thNow()) cfg.sakown = cfg.vbg;
}
/* рядом с жёлтым лежит зелёный, поэтому все переливы от жёлтого идут в янтарную сторону */
function hueYel(h) {
  return h > 35 && h < 100;
}
/* ниже дополнена 3 раза, все места: node tools/where.js applyTheme */
function applyTheme(fast) {
  const e = E(),
    r = document.documentElement,
    g = e.glow / 100,
    S = (k, v) => r.style.setProperty(k, v),
    f = n => n.toFixed(2),
    base = false ? PAL.acc : e.acc,
    ac = (AC = e.rainbow ? rbC(rbH % 360) : e.nfx ? fxC(e.nfx, base) : base),
    al = x => `rgba(${hex2rgb(ac).join()},${x})`;
  const bg = false ? (cfg.theme === 'light' ? PAL.bgL : PAL.bgD) : e.bgc || (cfg.theme === 'light' ? BGL : BGD),
    lt = lum(bg) > 0.5; // тёмный или светлый текст выбирается по яркости фона
  S('--bg', bg);
  if (!fast) {
    let m = document.querySelector('meta[name=theme-color]');
    if (!m) {
      m = document.createElement('meta');
      m.name = 'theme-color';
      document.head.appendChild(m);
    }
    m.content = vxBar(bg, lt);
  }
  S('--panel', lt ? mix(bg, '#ffffff', 0.65) : mix(mix(bg, '#ffffff', 0.04), ac, 0.07));
  S('--line', mix(bg, ac, lt ? 0.2 : 0.22));
  S('--hover', mix(bg, ac, lt ? 0.12 : 0.14));
  S('--ink', lt ? '#1d0b36' : '#f3eaff');
  S('--trk', lt ? mix(bg, '#000000', 0.16) : mix(bg, '#ffffff', 0.2));
  S('--mute', lt ? '#6f5f91' : '#a898c9');
  S('--acc', ac);
  const own = thLook(cfg);
  S('--accg', curNeon && !sheetOpen ? (own.rainbow ? rbC(rbH % 360) : own.nfx ? fxC(own.nfx, own.acc) : own.acc) : ac);
  S('--acc2', hsl2hex((hexHue(ac) + (hueYel(hexHue(ac)) ? 332 : 55)) % 360, 100, lt ? 46 : 68));
  S('--ah', hexHue(ac));
  S('--on', (e.rainbow || e.nfx ? !lt : lum(ac) > 0.5) ? '#12041f' : '#ffffff'); // в радуге цвет текста зависит только от темы и не прыгает, пока меняется оттенок
  r.style.colorScheme = lt ? 'light' : 'dark';
  S('--halo', g ? al(f(0.3 * g)) : 'transparent');
  S('--glow-box', g ? `0 0 ${Math.round(4 + 22 * g)}px ${al(f(0.15 + 0.65 * g))}` : 'none');
  S('--glow-txt', g ? `0 0 ${Math.round(4 + 14 * g)}px ${al(f(0.2 + 0.7 * g))}` : 'none');
  S('--glow-fx', g ? `drop-shadow(0 0 ${Math.round(2 + 8 * g)}px ${al(f(0.2 + 0.5 * g))})` : 'none');
  if (!fast) applyAudio();
}
const LOGO =
  '<img src="data:image/png;base64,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" width="28" height="28" alt="" style="border-radius:7px">';
/* выбранный вручную цвет куба снова показывается */ const cube = (name, px) => {
  let h = 0;
  for (const ch of String(name || '')) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return `<img class="nocov catrec" src="art/c/${['vcat-purple', 'vcat-blue', 'vcat-pink', 'vcat-gold'][Math.abs(h) % 4]}.jpg" width="${px}" height="${px}" alt="" style="border-radius:${Math.round(px / 5)}px;object-fit:cover">`;
};
applyTheme();
$('logo').innerHTML = LOGO;
$('cov').innerHTML = cube('·', 48);
const fmt = s => (isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '0:00');
const mb = n => (n / 1048576).toFixed(1) + ' ' + tr('MB');
function toast(t) {
  const e = $('toast'),
    f = document.querySelector('footer');
  e.textContent = t;
  const dlg = document.querySelector(
    '#on:not([hidden]),#ted:not([hidden]),#ask:not([hidden]),#cp:not([hidden]),#sl:not([hidden]),#plp:not([hidden])'
  );
  if (f) e.style.setProperty('--tb', (dlg ? 16 : Math.max(16, innerHeight - f.getBoundingClientRect().top + 12)) + 'px');
  e.style.display = 'block';
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (e.style.display = 'none'), 2500);
}

function vxBar(bg, lt) {
  const x = /^#([0-9a-f]{6})$/i.exec(String(bg || ''));
  let h = -1;
  if (x) {
    const n = parseInt(x[1], 16),
      r = (n >> 16) / 255,
      g = ((n >> 8) & 255) / 255,
      b = (n & 255) / 255,
      M = Math.max(r, g, b),
      m = Math.min(r, g, b),
      d = M - m;
    h = d ? (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : -1;
  }
  return h >= 262 && h <= 330 ? bg : lt ? '#f6f0ff' : '#14051f';
}
