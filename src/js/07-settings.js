/* ─── Настройки: предпросмотр, готовые стили, отмена, язык ─── */
/* Настройки */
const SW = [
  ['#c95cff', 'Violet'],
  ['#ff4fd8', 'Pink'],
  ['#3fdcff', 'Blue'],
  ['#3dff8f', 'Green'],
  ['#ff9a3d', 'Orange']
];
$('sw').innerHTML = SW.map(
  ([c, n]) => `<button class="dot" data-c="${c}" aria-label="${n}" style="background:${c}"></button>`
).join('');
function drawBgSw() {
  const cur = (cfg.bgc || (cfg.theme === 'light' ? BGL : BGD)).toLowerCase();
  $('bgsw').innerHTML = (cfg.theme === 'light' ? LIGHT : DARK)
    .map(c => `<button class="dot ${c === cur ? 'on' : ''}" data-c="${c}" aria-label="${c}" style="background:${c}"></button>`)
    .join('');
}
/* ниже дополнена 3 раза, все места: node tools/where.js syncSet */
function syncSet() {
  syncLook();
  $('uipick').hidden = cfg.ui !== 'custom';
  const st = tracks.find(x => x.id === scopeId);
  $('scopefld').hidden = !st;
  $('scn').textContent = st ? st.name : '';
  [...$('scopeseg').children].forEach(b => b.classList.toggle('on', b.dataset.s === scope));
  const now = sakLook(cfg);
  $('rbow').classList.toggle('on', !!now.rainbow);
  $('rbow').setAttribute('aria-pressed', !!now.rainbow);
  $('rspd').disabled = !now.rainbow;
  $('rspd').value = cfg.rspeed;
  if (document.activeElement !== $('hue')) $('hue').value = hexHue(now.acc);
  $('accp').style.setProperty('--c', now.acc);
  $('cubep').style.setProperty('--c', cfg.cubeC || '#ff6b9d');
  $('bgp').style.setProperty('--c', cfg.bgc || (cfg.theme === 'light' ? BGL : BGD));
  drawBgSw();
  $('glow').value = cfg.glow;
  for (const k in CTRL) {
    $(k).value = cfg[k];
    const n = $(NUMS[k]);
    if (document.activeElement !== n) n.value = +(+cfg[k]).toFixed(1);
  }
  document
    .querySelectorAll('.seg[data-k]')
    .forEach(s => s.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === cfg[s.dataset.k])));
  document.querySelectorAll('#sw .dot').forEach(d => d.classList.toggle('on', d.dataset.c === now.acc.toLowerCase()));
}
function restyle() {
  rainbowSync();
  applyTheme();
  applyLook();
  syncSet();
  i18n();
  $('logo').innerHTML = LOGO;
  const t = queue[idx];
  if (t) $('ns').textContent = sub(t);
  $('cov').innerHTML = t ? cover(t, $('ft').classList.contains('full') ? 320 : 48) : cube('·', 48);
  setSort();
  slChips();
  if (!$('lyr').hidden) lyrDraw();
  draw();
  hPush();
}
/* #правка настроек: всё применяется сразу. setEdit начинает правку (открыли страницу настроек), setDone заканчивает и сохраняет */
let snap = null;
const trackNow = () => {
  const q = queue[idx];
  return q ? tracks.find(x => x.id === q.id) || q : null;
};
function setNeon(t) {
  const own = (tracks.find(x => x.id === t.id) || t).neon || null;
  if (own || curNeon) {
    curNeon = own;
    applyTheme();
    rainbowSync();
  }
}
let noWarn = false;
try {
  noWarn = localStorage.getItem('voxelify-nowarn') === '1';
} catch (e) {} // «Больше не предупреждать» о громкости
let okMax = {}; // самый высокий уровень, уже подтверждённый как опасный (сохранённое большее значение считается подтверждённым)
function setEdit() {
  if (sheetOpen) return;
  statsUI();
  presetsUI();
  const lo = lookOff() || !!LKT;
  snap = { ...cfg };
  okMax = { ...cfg };
  const t = LKT || trackNow();
  scopeId = t ? t.id : null;
  scope = t && (LKT || t.neon || t.look) ? 'track' : 'global';
  LKT = null;
  if (scope === 'track') Object.assign(cfg, t.neon || {}, t.look || {});
  sheetOpen = true;
  lo ? restyle() : syncSet();
  hReset();
}
$('gear').onclick = () => {
  setTab('ctl');
  showAnim($('set'));
};
/* «Свой неон» меняет неон текущего трека, «Как везде» — общий (и при применении убирает собственный) */
$('scopeseg').onclick = e => {
  const b = e.target.closest('button[data-s]');
  if (!b || b.dataset.s === scope) return;
  scope = b.dataset.s;
  if (scope === 'global') Object.assign(cfg, pick(snap, LKALL));
  restyle();
};
function setDone() {
  if (!sheetOpen) return;
  const t = tracks.find(x => x.id === scopeId),
    own = t && scope === 'track';
  let ch = false; // поменялся вид самой песни
  if (own) {
    t.neon = pick(cfg, NEON);
    const lk = {};
    for (const k of LOOK) if (cfg[k] !== snap[k]) lk[k] = cfg[k];
    if (Object.keys(lk).length) t.look = lk;
    else delete t.look;
    Object.assign(cfg, pick(snap, LKALL));
    ch = true;
  } else if (t && (t.neon || t.look)) {
    delete t.neon;
    delete t.look;
    ch = true;
  }
  if (ch && trackNow() && trackNow().id === t.id) curNeon = t.neon || null;
  sheetOpen = false;
  persist();
  trackLook(trackNow());
  restyle();
  if (ch) saveMeta(t);
}
$('setx').onclick = () => hideAnim($('set'));
$('set').onclick = e => {
  if (e.target === $('set')) hideAnim($('set'));
};
$('hue').oninput = e => {
  sakOwn();
  cfg.acc = hsl2hex(+e.target.value, 100, cfg.theme === 'light' ? 46 : 68);
  cfg.rainbow = false;
  cfg.palette = false;
  restyle();
};
$('glow').oninput = e => {
  cfg.glow = +e.target.value;
  restyle();
};
$('sw').onclick = e => {
  const d = e.target.closest('.dot');
  if (d) {
    sakOwn();
    cfg.acc = d.dataset.c;
    cfg.rainbow = false;
    cfg.palette = false;
    restyle();
  }
};

$('bgsw').onclick = e => {
  const d = e.target.closest('.dot');
  if (d) {
    cfg.bgc = d.dataset.c;
    restyle();
  }
};
$('csize').oninput = e => {
  cfg.csize = +e.target.value;
  curKick();
};
$('csize').onchange = () => restyle();
$('cfx').onclick = e => {
  const b = e.target.closest('[data-cf]');
  if (!b) return;
  cfg[b.dataset.cf] = !cfg[b.dataset.cf];
  restyle();
};
/* готовые стили: одно нажатие меняет цвета, интерфейс, фон, шрифт, кнопки, обложки и курсор */
const STYLES = {
  neon: [
    'Neon night',
    {
      acc: '#c95cff',
      bgc: null,
      glow: 70,
      theme: 'dark',
      skin: 'voxel',
      bgtpl: '',
      rainbow: false,
      font: 'sys',
      bshape: 'round',
      bplay: 'fill',
      cstyle: 'cube',
      cur: 'ring',
      viz: 'off'
    }
  ],
  synth: [
    'Synthwave',
    {
      acc: '#ff4fd8',
      bgc: '#12001f',
      glow: 90,
      theme: 'dark',
      skin: 'glass',
      bgtpl: 'synth',
      bgvar: '0',
      rainbow: false,
      font: 'round',
      bshape: 'round',
      bplay: 'glow',
      cstyle: 'grad',
      cur: 'comet',
      viz: 'bars'
    }
  ],
  matrix: [
    'Matrix',
    {
      acc: '#3dff8f',
      bgc: '#000000',
      glow: 60,
      theme: 'dark',
      skin: 'terminal',
      bgtpl: 'matrix',
      bgvar: '0',
      rainbow: false,
      font: 'mono',
      bshape: 'square',
      bplay: 'outline',
      cstyle: 'grad',
      cur: 'pixel',
      viz: 'wave'
    }
  ],
  minimal: [
    'Minimal',
    {
      acc: '#3b82f6',
      bgc: null,
      glow: 0,
      theme: 'light',
      skin: 'flat',
      bgtpl: '',
      rainbow: false,
      font: 'sys',
      bshape: 'soft',
      bplay: 'fill',
      cstyle: 'grad',
      cur: 'off',
      viz: 'off'
    }
  ],
  sakura: [
    'Sakura',
    {
      acc: '#ff6fae',
      bgc: null,
      glow: 40,
      theme: 'light',
      skin: 'glass',
      bgtpl: 'sakura',
      bgvar: '0',
      rainbow: false,
      font: 'round',
      bshape: 'round',
      bplay: 'fill',
      cstyle: 'grad',
      cur: 'sparks',
      viz: 'off'
    }
  ],
  ocean: [
    'Ocean',
    {
      acc: '#3fdcff',
      bgc: '#03121f',
      glow: 65,
      theme: 'dark',
      skin: 'glass',
      bgtpl: 'water',
      bgvar: '0',
      rainbow: false,
      font: 'sys',
      bshape: 'round',
      bplay: 'glow',
      cstyle: 'cube',
      cur: 'trail',
      viz: 'wave'
    }
  ],
  cyber: [
    'Cyberpunk',
    {
      acc: '#fcee0a',
      bgc: '#0a0a12',
      glow: 85,
      theme: 'dark',
      skin: 'glass',
      bgtpl: 'synth',
      bgvar: '1',
      rainbow: false,
      nfx: 'beat',
      font: 'mono',
      bshape: 'square',
      bplay: 'glow',
      cstyle: 'grad',
      cur: 'cross',
      viz: 'bars'
    }
  ],
  vapor: [
    'Vaporwave',
    {
      acc: '#ff71ce',
      bgc: '#1a0b2e',
      glow: 80,
      theme: 'dark',
      skin: 'voxel',
      bgtpl: 'synth',
      bgvar: '2',
      rainbow: false,
      font: 'serif',
      bshape: 'soft',
      bplay: 'glow',
      cstyle: 'grad',
      cur: 'trail',
      viz: 'wave'
    }
  ],
  sunset: [
    'Sunset',
    {
      acc: '#ff8a3d',
      bgc: '#1c0d12',
      glow: 70,
      theme: 'dark',
      skin: 'glass',
      bgtpl: 'fire',
      bgvar: '0',
      rainbow: false,
      nfx: 'fire',
      font: 'round',
      bshape: 'round',
      bplay: 'glow',
      cstyle: 'grad',
      cur: 'comet',
      viz: 'bars'
    }
  ],
  forest: [
    'Forest',
    {
      acc: '#5ee07a',
      bgc: '#07140c',
      glow: 50,
      theme: 'dark',
      skin: 'flat',
      bgtpl: 'forest',
      bgvar: '1',
      rainbow: false,
      font: 'serif',
      bshape: 'soft',
      bplay: 'fill',
      cstyle: 'cube',
      cur: 'sparks',
      viz: 'off'
    }
  ],
  aurora: [
    'Northern lights',
    {
      acc: '#4dffc3',
      bgc: '#03101a',
      glow: 75,
      theme: 'dark',
      skin: 'glass',
      bgtpl: 'aurora',
      bgvar: '0',
      rainbow: false,
      font: 'sys',
      bshape: 'round',
      bplay: 'glow',
      cstyle: 'grad',
      cur: 'comet',
      viz: 'wave'
    }
  ],
  ice: [
    'Ice',
    {
      acc: '#9be7ff',
      bgc: '#06121c',
      glow: 60,
      theme: 'dark',
      skin: 'glass',
      bgtpl: 'snow',
      bgvar: '1',
      rainbow: false,
      nfx: 'frost',
      font: 'sys',
      bshape: 'round',
      bplay: 'glow',
      cstyle: 'grad',
      cur: 'trail',
      viz: 'wave'
    }
  ],
  arcade: [
    'Retro arcade',
    {
      acc: '#ffd23f',
      bgc: '#120a2a',
      glow: 70,
      theme: 'dark',
      skin: 'pixel',
      bgtpl: 'space',
      bgvar: '0',
      rainbow: false,
      font: 'mono',
      bshape: 'square',
      bplay: 'fill',
      cstyle: 'cube',
      cur: 'pixel',
      viz: 'cubes'
    }
  ],
  candy: [
    'Candy',
    {
      acc: '#ff5fa2',
      bgc: null,
      glow: 45,
      theme: 'light',
      skin: 'voxel',
      bgtpl: 'lava',
      bgvar: '1',
      rainbow: false,
      font: 'round',
      bshape: 'round',
      bplay: 'fill',
      cstyle: 'grad',
      cur: 'sparks',
      viz: 'cubes'
    }
  ],
  lava: [
    'Lava lamp',
    {
      acc: '#ff5a36',
      bgc: '#14060a',
      glow: 70,
      theme: 'dark',
      skin: 'glass',
      bgtpl: 'lava',
      bgvar: '0',
      rainbow: false,
      nfx: 'beat',
      font: 'round',
      bshape: 'round',
      bplay: 'glow',
      cstyle: 'grad',
      cur: 'comet',
      viz: 'off'
    }
  ],
  night: [
    'Night sakura',
    {
      acc: '#ff8fc8',
      bgc: '#0c0717',
      glow: 65,
      theme: 'dark',
      skin: 'glass',
      bgtpl: 'sakura',
      bgvar: '1',
      rainbow: false,
      font: 'serif',
      bshape: 'round',
      bplay: 'glow',
      cstyle: 'grad',
      cur: 'sparks',
      viz: 'off'
    }
  ],
  mono: [
    'Black and white',
    {
      acc: '#e8e8e8',
      bgc: '#000000',
      glow: 20,
      theme: 'dark',
      skin: 'flat',
      bgtpl: '',
      rainbow: false,
      font: 'sys',
      bshape: 'square',
      bplay: 'outline',
      cstyle: 'grad',
      cur: 'ring',
      viz: 'off'
    }
  ],
  party: [
    'Rainbow party',
    {
      acc: '#ff4fd8',
      bgc: null,
      glow: 100,
      theme: 'dark',
      skin: 'voxel',
      bgtpl: 'aurora',
      bgvar: '0',
      rainbow: true,
      rspeed: 40,
      font: 'round',
      bshape: 'round',
      bplay: 'glow',
      cstyle: 'grad',
      cur: 'sparks',
      viz: 'cubes'
    }
  ],
  midnight: [
    'Midnight',
    {
      'acc': '#7aa2ff',
      'bgc': '#070b18',
      'glow': 60,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'space',
      'bgvar': '1',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  obsidian: [
    'Obsidian',
    {
      'acc': '#a78bfa',
      'bgc': '#0b0b0f',
      'glow': 60,
      'theme': 'dark',
      'skin': 'flat',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  graphite: [
    'Graphite',
    {
      'acc': '#9ca3af',
      'bgc': '#111316',
      'glow': 15,
      'theme': 'dark',
      'skin': 'flat',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  wine: [
    'Wine',
    {
      'acc': '#ff4d6d',
      'bgc': '#1a0710',
      'glow': 60,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'serif',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  emerald: [
    'Emerald',
    {
      'acc': '#34d399',
      'bgc': '#04140e',
      'glow': 60,
      'theme': 'dark',
      'skin': 'voxel',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'round',
      'bplay': 'fill',
      'cstyle': 'cube',
      'cur': 'ring',
      'viz': 'off'
    }
  ],
  royal: [
    'Royal purple',
    {
      'acc': '#a855f7',
      'bgc': '#0e0820',
      'glow': 60,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'aurora',
      'bgvar': '1',
      'rainbow': false,
      'font': 'serif',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  coffee: [
    'Coffee',
    {
      'acc': '#d4a373',
      'bgc': '#17100b',
      'glow': 25,
      'theme': 'dark',
      'skin': 'flat',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'serif',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  ink: [
    'Ink',
    {
      'acc': '#60a5fa',
      'bgc': '#050a14',
      'glow': 60,
      'theme': 'dark',
      'skin': 'flat',
      'bgtpl': 'rain',
      'bgvar': '0',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  amethyst: [
    'Amethyst',
    {
      'acc': '#c084fc',
      'bgc': '#120a1c',
      'glow': 60,
      'theme': 'dark',
      'skin': 'voxel',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'fill',
      'cstyle': 'cube',
      'cur': 'ring',
      'viz': 'off'
    }
  ],
  ruby: [
    'Ruby',
    {
      'acc': '#ef4444',
      'bgc': '#140606',
      'glow': 60,
      'theme': 'dark',
      'skin': 'voxel',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'round',
      'bplay': 'fill',
      'cstyle': 'cube',
      'cur': 'ring',
      'viz': 'off'
    }
  ],
  sapphire: [
    'Sapphire',
    {
      'acc': '#3b82f6',
      'bgc': '#060c1e',
      'glow': 60,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'water',
      'bgvar': '1',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  gold: [
    'Black gold',
    {
      'acc': '#fbbf24',
      'bgc': '#0f0c04',
      'glow': 60,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'serif',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  paper: [
    'Paper',
    {
      'acc': '#2563eb',
      'bgc': '#f7f5f0',
      'glow': 35,
      'theme': 'light',
      'skin': 'flat',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'serif',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  milk: [
    'Milk',
    {
      'acc': '#8b5cf6',
      'bgc': '#fbf9ff',
      'glow': 35,
      'theme': 'light',
      'skin': 'glass',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  mint: [
    'Mint',
    {
      'acc': '#0f9f6e',
      'bgc': '#effaf5',
      'glow': 35,
      'theme': 'light',
      'skin': 'glass',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  peach: [
    'Peach',
    {
      'acc': '#ea580c',
      'bgc': '#fff4ec',
      'glow': 35,
      'theme': 'light',
      'skin': 'voxel',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'fill',
      'cstyle': 'cube',
      'cur': 'ring',
      'viz': 'off'
    }
  ],
  lavender: [
    'Lavender',
    {
      'acc': '#7c3aed',
      'bgc': '#f4f0ff',
      'glow': 35,
      'theme': 'light',
      'skin': 'glass',
      'bgtpl': 'sakura',
      'bgvar': '2',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  sky: [
    'Sky',
    {
      'acc': '#0284c7',
      'bgc': '#eef8ff',
      'glow': 35,
      'theme': 'light',
      'skin': 'glass',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  lemon: [
    'Lemon',
    {
      'acc': '#b45309',
      'bgc': '#fffbe6',
      'glow': 35,
      'theme': 'light',
      'skin': 'voxel',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'fill',
      'cstyle': 'cube',
      'cur': 'ring',
      'viz': 'off'
    }
  ],
  rose: [
    'Rose',
    {
      'acc': '#e11d48',
      'bgc': '#fff1f4',
      'glow': 35,
      'theme': 'light',
      'skin': 'glass',
      'bgtpl': 'sakura',
      'bgvar': '0',
      'rainbow': false,
      'font': 'serif',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  sand: [
    'Sand',
    {
      'acc': '#b45309',
      'bgc': '#faf4e8',
      'glow': 35,
      'theme': 'light',
      'skin': 'flat',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'serif',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  cloud: [
    'Cloud',
    {
      'acc': '#475569',
      'bgc': '#f5f7fa',
      'glow': 0,
      'theme': 'light',
      'skin': 'flat',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  npink: [
    'Neon pink',
    {
      'acc': '#ff2bd6',
      'bgc': '#0d0010',
      'glow': 100,
      'theme': 'dark',
      'skin': 'voxel',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'fill',
      'cstyle': 'cube',
      'cur': 'ring',
      'viz': 'bars'
    }
  ],
  acid: [
    'Acid',
    {
      'acc': '#b6ff00',
      'bgc': '#060a00',
      'glow': 90,
      'theme': 'dark',
      'skin': 'terminal',
      'bgtpl': 'matrix',
      'bgvar': '2',
      'rainbow': false,
      'font': 'mono',
      'bshape': 'square',
      'bplay': 'outline',
      'cstyle': 'grad',
      'cur': 'pixel',
      'viz': 'off'
    }
  ],
  eblue: [
    'Electric blue',
    {
      'acc': '#00e5ff',
      'bgc': '#00060d',
      'glow': 95,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'space',
      'bgvar': '2',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'wave'
    }
  ],
  laser: [
    'Laser',
    {
      'acc': '#ff1744',
      'bgc': '#0d0003',
      'glow': 100,
      'theme': 'dark',
      'skin': 'voxel',
      'bgtpl': 'synth',
      'bgvar': '1',
      'rainbow': false,
      'font': 'mono',
      'bshape': 'round',
      'bplay': 'fill',
      'cstyle': 'cube',
      'cur': 'ring',
      'viz': 'off',
      'nfx': 'beat'
    }
  ],
  toxic: [
    'Toxic',
    {
      'acc': '#39ff14',
      'bgc': '#020a02',
      'glow': 90,
      'theme': 'dark',
      'skin': 'pixel',
      'bgtpl': 'lava',
      'bgvar': '2',
      'rainbow': false,
      'font': 'mono',
      'bshape': 'square',
      'bplay': 'fill',
      'cstyle': 'cube',
      'cur': 'pixel',
      'viz': 'off'
    }
  ],
  holo: [
    'Hologram',
    {
      'acc': '#7df9ff',
      'bgc': '#0a0a1a',
      'glow': 90,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'aurora',
      'bgvar': '2',
      'rainbow': true,
      'font': 'sys',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off',
      'rspeed': 20
    }
  ],
  plasma: [
    'Plasma',
    {
      'acc': '#ff00ff',
      'bgc': '#0a0018',
      'glow': 100,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'lava',
      'bgvar': '1',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'cubes',
      'nfx': 'beat'
    }
  ],
  uv: [
    'Ultraviolet',
    {
      'acc': '#9d00ff',
      'bgc': '#07000f',
      'glow': 100,
      'theme': 'dark',
      'skin': 'voxel',
      'bgtpl': 'space',
      'bgvar': '0',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'round',
      'bplay': 'fill',
      'cstyle': 'cube',
      'cur': 'ring',
      'viz': 'off'
    }
  ],
  tokyo: [
    'Tokyo night',
    {
      'acc': '#ff3e9a',
      'bgc': '#0b0620',
      'glow': 85,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'rain',
      'bgvar': '1',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'wave'
    }
  ],
  desert: [
    'Desert',
    {
      'acc': '#e9a15b',
      'bgc': '#1a1008',
      'glow': 60,
      'theme': 'dark',
      'skin': 'flat',
      'bgtpl': 'fire',
      'bgvar': '1',
      'rainbow': false,
      'font': 'serif',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  jungle: [
    'Jungle',
    {
      'acc': '#4ade80',
      'bgc': '#031008',
      'glow': 60,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'forest',
      'bgvar': '2',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  glacier: [
    'Glacier',
    {
      'acc': '#a5f3fc',
      'bgc': '#04121a',
      'glow': 60,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'snow',
      'bgvar': '0',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off',
      'nfx': 'frost'
    }
  ],
  volcano: [
    'Volcano',
    {
      'acc': '#ff4500',
      'bgc': '#120402',
      'glow': 85,
      'theme': 'dark',
      'skin': 'voxel',
      'bgtpl': 'fire',
      'bgvar': '2',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'round',
      'bplay': 'fill',
      'cstyle': 'cube',
      'cur': 'ring',
      'viz': 'off',
      'nfx': 'fire'
    }
  ],
  stars: [
    'Starry night',
    {
      'acc': '#fde68a',
      'bgc': '#030617',
      'glow': 60,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'space',
      'bgvar': '1',
      'rainbow': false,
      'font': 'serif',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  rainy: [
    'Rainy day',
    {
      'acc': '#93c5fd',
      'bgc': '#0a1018',
      'glow': 30,
      'theme': 'dark',
      'skin': 'flat',
      'bgtpl': 'rain',
      'bgvar': '0',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  moss: [
    'Moss',
    {
      'acc': '#84cc16',
      'bgc': '#0b1206',
      'glow': 60,
      'theme': 'dark',
      'skin': 'flat',
      'bgtpl': 'forest',
      'bgvar': '0',
      'rainbow': false,
      'font': 'serif',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  reef: [
    'Coral reef',
    {
      'acc': '#ff7f6e',
      'bgc': '#02141a',
      'glow': 60,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'water',
      'bgvar': '2',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  storm: [
    'Thunderstorm',
    {
      'acc': '#e0e7ff',
      'bgc': '#05070f',
      'glow': 60,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'rain',
      'bgvar': '2',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off',
      'nfx': 'beat'
    }
  ],
  autumn: [
    'Autumn',
    {
      'acc': '#ea580c',
      'bgc': '#160a04',
      'glow': 60,
      'theme': 'dark',
      'skin': 'flat',
      'bgtpl': 'forest',
      'bgvar': '1',
      'rainbow': false,
      'font': 'serif',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  lagoon: [
    'Lagoon',
    {
      'acc': '#2dd4bf',
      'bgc': '#021414',
      'glow': 60,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'water',
      'bgvar': '0',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  meadow: [
    'Meadow',
    {
      'acc': '#16a34a',
      'bgc': '#f1fbef',
      'glow': 35,
      'theme': 'light',
      'skin': 'glass',
      'bgtpl': 'forest',
      'bgvar': '0',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  bit8: [
    '8-bit',
    {
      'acc': '#ff004d',
      'bgc': '#1d2b53',
      'glow': 60,
      'theme': 'dark',
      'skin': 'pixel',
      'bgtpl': 'space',
      'bgvar': '0',
      'rainbow': false,
      'font': 'mono',
      'bshape': 'square',
      'bplay': 'fill',
      'cstyle': 'cube',
      'cur': 'pixel',
      'viz': 'cubes'
    }
  ],
  gameboy: [
    'Game Boy',
    {
      'acc': '#9bbc0f',
      'bgc': '#0f380f',
      'glow': 20,
      'theme': 'dark',
      'skin': 'pixel',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'mono',
      'bshape': 'square',
      'bplay': 'fill',
      'cstyle': 'cube',
      'cur': 'pixel',
      'viz': 'off'
    }
  ],
  amber: [
    'Amber terminal',
    {
      'acc': '#ffb000',
      'bgc': '#0a0600',
      'glow': 60,
      'theme': 'dark',
      'skin': 'terminal',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'mono',
      'bshape': 'square',
      'bplay': 'outline',
      'cstyle': 'grad',
      'cur': 'pixel',
      'viz': 'off'
    }
  ],
  crt: [
    'Green screen',
    {
      'acc': '#33ff66',
      'bgc': '#000800',
      'glow': 60,
      'theme': 'dark',
      'skin': 'terminal',
      'bgtpl': 'matrix',
      'bgvar': '1',
      'rainbow': false,
      'font': 'mono',
      'bshape': 'square',
      'bplay': 'outline',
      'cstyle': 'grad',
      'cur': 'pixel',
      'viz': 'off'
    }
  ],
  vhs: [
    'VHS',
    {
      'acc': '#ff5ec4',
      'bgc': '#120818',
      'glow': 60,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'synth',
      'bgvar': '1',
      'rainbow': false,
      'font': 'mono',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'wave'
    }
  ],
  disco: [
    'Disco',
    {
      'acc': '#ffd700',
      'bgc': '#140024',
      'glow': 60,
      'theme': 'dark',
      'skin': 'voxel',
      'bgtpl': 'space',
      'bgvar': '2',
      'rainbow': true,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'fill',
      'cstyle': 'cube',
      'cur': 'ring',
      'viz': 'cubes',
      'rspeed': 30
    }
  ],
  groovy: [
    'Seventies',
    {
      'acc': '#ff8c00',
      'bgc': '#2a1200',
      'glow': 60,
      'theme': 'dark',
      'skin': 'voxel',
      'bgtpl': 'lava',
      'bgvar': '2',
      'rainbow': false,
      'font': 'serif',
      'bshape': 'round',
      'bplay': 'fill',
      'cstyle': 'cube',
      'cur': 'ring',
      'viz': 'off'
    }
  ],
  outrun: [
    'Outrun',
    {
      'acc': '#ff2975',
      'bgc': '#0b0221',
      'glow': 60,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'synth',
      'bgvar': '0',
      'rainbow': false,
      'font': 'mono',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'bars'
    }
  ],
  polaroid: [
    'Polaroid',
    {
      'acc': '#e76f51',
      'bgc': '#f6f1e7',
      'glow': 35,
      'theme': 'light',
      'skin': 'flat',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'serif',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  cotton: [
    'Cotton candy',
    {
      'acc': '#ec4899',
      'bgc': '#fdf2f8',
      'glow': 35,
      'theme': 'light',
      'skin': 'glass',
      'bgtpl': 'lava',
      'bgvar': '1',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  bubble: [
    'Bubblegum',
    {
      'acc': '#f472b6',
      'bgc': '#fff0f6',
      'glow': 35,
      'theme': 'light',
      'skin': 'voxel',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'fill',
      'cstyle': 'cube',
      'cur': 'ring',
      'viz': 'off'
    }
  ],
  pista: [
    'Pistachio',
    {
      'acc': '#65a30d',
      'bgc': '#f4fbe9',
      'glow': 35,
      'theme': 'light',
      'skin': 'glass',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  lilac: [
    'Lilac dream',
    {
      'acc': '#9370db',
      'bgc': '#f6f2ff',
      'glow': 35,
      'theme': 'light',
      'skin': 'glass',
      'bgtpl': 'aurora',
      'bgvar': '1',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  baby: [
    'Baby blue',
    {
      'acc': '#3b82f6',
      'bgc': '#f0f7ff',
      'glow': 35,
      'theme': 'light',
      'skin': 'glass',
      'bgtpl': 'water',
      'bgvar': '0',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  cream: [
    'Peach cream',
    {
      'acc': '#f97316',
      'bgc': '#fff6ef',
      'glow': 35,
      'theme': 'light',
      'skin': 'voxel',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'fill',
      'cstyle': 'cube',
      'cur': 'ring',
      'viz': 'off'
    }
  ],
  pnight: [
    'Pastel night',
    {
      'acc': '#ffb3d9',
      'bgc': '#1b1626',
      'glow': 50,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'sakura',
      'bgvar': '1',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  newyear: [
    'New Year',
    {
      'acc': '#ff3b3b',
      'bgc': '#06121c',
      'glow': 80,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'snow',
      'bgvar': '2',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  xtree: [
    'Christmas tree',
    {
      'acc': '#22c55e',
      'bgc': '#03140a',
      'glow': 60,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'snow',
      'bgvar': '1',
      'rainbow': false,
      'font': 'serif',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  winterng: [
    'Winter night',
    {
      'acc': '#bfdbfe',
      'bgc': '#050b18',
      'glow': 60,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'snow',
      'bgvar': '0',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off',
      'nfx': 'frost'
    }
  ],
  halloween: [
    'Halloween',
    {
      'acc': '#ff7518',
      'bgc': '#0d0612',
      'glow': 60,
      'theme': 'dark',
      'skin': 'voxel',
      'bgtpl': 'fire',
      'bgvar': '2',
      'rainbow': false,
      'font': 'mono',
      'bshape': 'round',
      'bplay': 'fill',
      'cstyle': 'cube',
      'cur': 'ring',
      'viz': 'off',
      'nfx': 'fire'
    }
  ],
  valentine: [
    'Valentine',
    {
      'acc': '#ff4d8d',
      'bgc': '#1a0612',
      'glow': 60,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': 'sakura',
      'bgvar': '1',
      'rainbow': false,
      'font': 'serif',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  summer: [
    'Summer',
    {
      'acc': '#f59e0b',
      'bgc': '#fffaf0',
      'glow': 35,
      'theme': 'light',
      'skin': 'glass',
      'bgtpl': 'water',
      'bgvar': '1',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  spring: [
    'Spring',
    {
      'acc': '#db2777',
      'bgc': '#fff7fb',
      'glow': 35,
      'theme': 'light',
      'skin': 'glass',
      'bgtpl': 'sakura',
      'bgvar': '0',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  nord: [
    'Nord',
    {
      'acc': '#88c0d0',
      'bgc': '#2e3440',
      'glow': 20,
      'theme': 'dark',
      'skin': 'flat',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  dracula: [
    'Dracula',
    {
      'acc': '#bd93f9',
      'bgc': '#282a36',
      'glow': 35,
      'theme': 'dark',
      'skin': 'flat',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'mono',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  monokai: [
    'Monokai',
    {
      'acc': '#a6e22e',
      'bgc': '#272822',
      'glow': 30,
      'theme': 'dark',
      'skin': 'flat',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'mono',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  gruvbox: [
    'Gruvbox',
    {
      'acc': '#fabd2f',
      'bgc': '#282828',
      'glow': 25,
      'theme': 'dark',
      'skin': 'flat',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'mono',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  onedark: [
    'One Dark',
    {
      'acc': '#61afef',
      'bgc': '#282c34',
      'glow': 25,
      'theme': 'dark',
      'skin': 'flat',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  catppuccin: [
    'Catppuccin',
    {
      'acc': '#cba6f7',
      'bgc': '#1e1e2e',
      'glow': 35,
      'theme': 'dark',
      'skin': 'glass',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'round',
      'bshape': 'round',
      'bplay': 'glow',
      'cstyle': 'grad',
      'cur': 'trail',
      'viz': 'off'
    }
  ],
  solar: [
    'Solarized',
    {
      'acc': '#b58900',
      'bgc': '#002b36',
      'glow': 20,
      'theme': 'dark',
      'skin': 'flat',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'mono',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  solarl: [
    'Solarized Light',
    {
      'acc': '#268bd2',
      'bgc': '#fdf6e3',
      'glow': 0,
      'theme': 'light',
      'skin': 'flat',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'mono',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ],
  github: [
    'GitHub Dark',
    {
      'acc': '#58a6ff',
      'bgc': '#0d1117',
      'glow': 15,
      'theme': 'dark',
      'skin': 'flat',
      'bgtpl': '',
      'bgvar': '0',
      'rainbow': false,
      'font': 'sys',
      'bshape': 'soft',
      'bplay': 'fill',
      'cstyle': 'grad',
      'cur': 'off',
      'viz': 'off'
    }
  ]
};
/* разделы, по которым разложены готовые стили */
const STCAT = {
  'midnight': 'dark',
  'obsidian': 'dark',
  'graphite': 'dark',
  'wine': 'dark',
  'emerald': 'dark',
  'royal': 'dark',
  'coffee': 'dark',
  'ink': 'dark',
  'amethyst': 'dark',
  'ruby': 'dark',
  'sapphire': 'dark',
  'gold': 'dark',
  'paper': 'light',
  'milk': 'light',
  'mint': 'light',
  'peach': 'light',
  'lavender': 'light',
  'sky': 'light',
  'lemon': 'light',
  'rose': 'light',
  'sand': 'light',
  'cloud': 'light',
  'npink': 'neon',
  'acid': 'neon',
  'eblue': 'neon',
  'laser': 'neon',
  'toxic': 'neon',
  'holo': 'neon',
  'plasma': 'neon',
  'uv': 'neon',
  'tokyo': 'neon',
  'desert': 'nature',
  'jungle': 'nature',
  'glacier': 'nature',
  'volcano': 'nature',
  'stars': 'nature',
  'rainy': 'nature',
  'moss': 'nature',
  'reef': 'nature',
  'storm': 'nature',
  'autumn': 'nature',
  'lagoon': 'nature',
  'meadow': 'nature',
  'bit8': 'retro',
  'gameboy': 'retro',
  'amber': 'retro',
  'crt': 'retro',
  'vhs': 'retro',
  'disco': 'retro',
  'groovy': 'retro',
  'outrun': 'retro',
  'polaroid': 'retro',
  'cotton': 'pastel',
  'bubble': 'pastel',
  'pista': 'pastel',
  'lilac': 'pastel',
  'baby': 'pastel',
  'cream': 'pastel',
  'pnight': 'pastel',
  'newyear': 'season',
  'xtree': 'season',
  'winterng': 'season',
  'halloween': 'season',
  'valentine': 'season',
  'summer': 'season',
  'spring': 'season',
  'nord': 'code',
  'dracula': 'code',
  'monokai': 'code',
  'gruvbox': 'code',
  'onedark': 'code',
  'catppuccin': 'code',
  'solar': 'code',
  'solarl': 'code',
  'github': 'code',
  'neon': 'neon',
  'synth': 'retro',
  'matrix': 'retro',
  'minimal': 'light',
  'sakura': 'pastel',
  'ocean': 'nature',
  'cyber': 'neon',
  'vapor': 'retro',
  'sunset': 'nature',
  'forest': 'nature',
  'aurora': 'nature',
  'ice': 'season',
  'arcade': 'retro',
  'candy': 'pastel',
  'lava': 'neon',
  'night': 'dark',
  'mono': 'dark',
  'party': 'neon'
};
$('presets').onclick = e => {
  const b = e.target.closest('[data-st]');
  if (!b) return;
  if (window.__fxReady) {
    bdg.f.themes = bdg.f.themes || {};
    bdg.f.themes[b.dataset.st] = 1;
    badgeFlag('themes', bdg.f.themes);
  }
  Object.assign(cfg, { nfx: '' }, STYLES[b.dataset.st][1]);
  clampCfg();
  restyle();
  toast(tr('Style applied'));
};
/* стиль в виде текста: скопировать, отправить другу, вставить обратно */
const STK = [
  'nfx',
  'acc',
  'bgc',
  'glow',
  'theme',
  'cube',
  'cubeC',
  'viz',
  'skin',
  'bgtpl',
  'bgvar',
  'bgs',
  'bgbeat',
  'bgdim',
  'bgbri',
  'bgblur',
  'rainbow',
  'rspeed',
  'bshape',
  'bsize',
  'uisz',
  'bplay',
  'font',
  'dens',
  'pstyle',
  'cstyle',
  'cur',
  'csize',
  'cshim',
  'cclick',
  'ctap',
  'hide',
  'hh'
];
const b64e = t => btoa(unescape(encodeURIComponent(t))),
  b64d = t => decodeURIComponent(escape(atob(t)));
$('stcopy').onclick = async () => {
  const o = {};
  STK.forEach(k => (o[k] = cfg[k]));
  const code = 'VOXSTYLE:' + b64e(JSON.stringify(o));
  try {
    await navigator.clipboard.writeText(code);
    toast(tr('Style copied. Send it to a friend: they paste it in Profile → Colors.'));
  } catch (e) {
    prompt(tr('Copy my style'), code);
  }
};
$('stpaste').onclick = async () => {
  let t = '';
  try {
    t = await navigator.clipboard.readText();
  } catch (e) {}
  if (!/^\s*VOXSTYLE:/.test(t)) t = prompt(tr('Paste the style code'), '') || '';
  try {
    const o = JSON.parse(b64d(t.trim().replace(/^VOXSTYLE:/, '')));
    let n = 0;
    STK.forEach(k => {
      if (k in o && (typeof o[k] === typeof DEF[k] || DEF[k] === null || o[k] === null)) {
        cfg[k] = o[k];
        n++;
      }
    });
    if (!n) throw 0;
    clampCfg();
    restyle();
    toast(tr('Style applied'));
  } catch (e) {
    if (t) toast(tr('This is not a style code'));
  }
};
$('hshow').onclick = e => {
  const b = e.target.closest('[data-hh]');
  if (!b) return;
  const h = new Set(
    String(cfg.hh || '')
      .split(',')
      .filter(Boolean)
  );
  h.has(b.dataset.hh) ? h.delete(b.dataset.hh) : h.add(b.dataset.hh);
  cfg.hh = [...h].join(',');
  restyle();
};
$('bshow').onclick = e => {
  const b = e.target.closest('[data-h]');
  if (!b) return;
  const h = new Set(
    String(cfg.hide || '')
      .split(',')
      .filter(Boolean)
  );
  h.has(b.dataset.h) ? h.delete(b.dataset.h) : h.add(b.dataset.h);
  cfg.hide = [...h].join(',');
  restyle();
};
/* ---------- Выбор языка: флаги нарисованы кодом, потому что Windows не показывает флаги-смайлики ---------- */
const LNGN = {
  en: 'English',
  fr: 'Français',
  ru: 'Русский',
  ja: '日本語',
  ko: '한국어',
  zh: '中文',
  hy: 'Հայերեն',
  es: 'Español',
  nl: 'Nederlands',
  ka: 'ქართული',
  ar: 'العربية'
};
const LNGF = (() => {
  const R = (x, y, w, h, c) => `<path fill="${c}" d="M${x} ${y}h${w}v${h}h-${w}z"/>`,
    H = (...c) => c.map((k, i) => R(0, ((i * 20) / 3).toFixed(2), 30, 6.7, k)).join(''),
    V = (...c) => c.map((k, i) => R(i * 10, 0, 10, 20, k)).join(''),
    st = (x, y, r, c, a = 0) => {
      let d = '';
      for (let i = 0; i < 10; i++) {
        const q = r * (i % 2 ? 0.382 : 1),
          t = ((i * 36 - 90 + a) * Math.PI) / 180;
        d += (i ? 'L' : 'M') + (x + q * Math.cos(t)).toFixed(2) + ' ' + (y + q * Math.sin(t)).toFixed(2);
      }
      return `<path fill="${c}" d="${d}z"/>`;
    },
    X = (x, y, s) => R(x - s / 2, y - s / 6, s, s / 3, '#e8112d') + R(x - s / 6, y - s / 2, s / 3, s, '#e8112d'),
    T = (x, y, a, b) =>
      `<g transform="translate(${x} ${y}) rotate(${a})" fill="#111">${b
        .map((k, i) => {
          const t = (i * 1.35 - 1.8).toFixed(2);
          return k ? R(-2.4, t, 4.8, 0.9, '#111') : R(-2.4, t, 2.1, 0.9, '#111') + R(0.3, t, 2.1, 0.9, '#111');
        })
        .join('')}</g>`;
  return {
    en:
      R(0, 0, 30, 20, '#012169') +
      '<path stroke="#fff" stroke-width="4" d="M0 0l30 20M30 0L0 20"/><path stroke="#c8102e" stroke-width="1.6" d="M0 0l30 20M30 0L0 20"/><path stroke="#fff" stroke-width="6.6" d="M15 0v20M0 10h30"/><path stroke="#c8102e" stroke-width="4" d="M15 0v20M0 10h30"/>',
    fr: V('#0055a4', '#fff', '#ef4135'),
    ru: H('#fff', '#0039a6', '#d52b1e'),
    ja: R(0, 0, 30, 20, '#fff') + '<circle cx="15" cy="10" r="6" fill="#bc002d"/>',
    ko:
      R(0, 0, 30, 20, '#fff') +
      '<g transform="rotate(33.7 15 10)"><circle cx="15" cy="10" r="5" fill="#0047a0"/><path fill="#cd2e3a" d="M10 10a5 5 0 0 1 10 0a2.5 2.5 0 0 1-5 0a2.5 2.5 0 0 0-5 0z"/></g>' +
      T(6, 4.2, -56, [1, 1, 1]) +
      T(24, 15.8, -56, [0, 0, 0]) +
      T(24, 4.2, 56, [0, 1, 0]) +
      T(6, 15.8, 56, [1, 0, 1]),
    zh:
      R(0, 0, 30, 20, '#de2910') +
      st(5, 5, 3, '#ffde00') +
      st(10, 2, 1, '#ffde00', 20) +
      st(12, 4, 1, '#ffde00', 45) +
      st(12, 7, 1, '#ffde00') +
      st(10, 9, 1, '#ffde00', 20),
    hy: H('#d90012', '#0033a0', '#f2a800'),
    es: R(0, 0, 30, 20, '#aa151b') + R(0, 5, 30, 10, '#f1bf00'),
    nl: H('#ae1c28', '#fff', '#21468b'),
    ka:
      R(0, 0, 30, 20, '#fff') +
      R(13, 0, 4, 20, '#e8112d') +
      R(0, 8, 30, 4, '#e8112d') +
      X(6.5, 4, 3.6) +
      X(23.5, 4, 3.6) +
      X(6.5, 16, 3.6) +
      X(23.5, 16, 3.6),
    ar: R(0, 0, 30, 20, '#fff') + R(0, 0, 30, 6.7, '#00732f') + R(0, 13.3, 30, 6.7, '#000') + R(0, 0, 8, 20, '#ff0000')
  };
})();
const lngFlag = l => `<svg class="lfl" viewBox="0 0 30 20" aria-hidden="true">${LNGF[l] || ''}</svg>`;
document.querySelector('.seg[data-k="lang"]').innerHTML = Object.keys(LNGN)
  .map(l => `<button data-v="${l}" aria-label="${LNGN[l]}" title="${LNGN[l]}">${lngFlag(l)}</button>`)
  .join('');
document.querySelectorAll('.seg[data-k]').forEach(
  s =>
    (s.onclick = e => {
      const b = e.target.closest('button');
      if (b) {
        cfg[s.dataset.k] = b.dataset.v;
        if (s.dataset.k === 'theme') cfg.bgc = null;
        if (s.dataset.k === 'nfx') sakOwn();
        restyle();
      }
    })
);
$('reset').onclick = () => {
  cfg = { ...DEF };
  restyle();
};
/* Отмена и возврат изменений: работает, пока открыта страница настроек */
let hist = [],
  hi = 0,
  hT = 0,
  hK = '',
  hLock = false;
const hSnap = () => ({ c: { ...cfg }, s: scope });
function hBtn() {
  const u = $('undo'),
    r = $('redo');
  if (!u) return;
  u.disabled = hi <= 0;
  r.disabled = hi >= hist.length - 1;
}
function hReset() {
  hist = [hSnap()];
  hi = 0;
  hK = '';
  hT = 0;
  hBtn();
}
function hPush() {
  if (!sheetOpen || hLock || !hist.length) return;
  const n = hSnap(),
    p = hist[hi];
  const ks = Object.keys(n.c).filter(k => n.c[k] !== p.c[k]);
  if (n.s !== p.s) ks.push('scope');
  if (!ks.length) return;
  const key = ks.join(),
    now = Date.now();
  if (hi > 0 && hi === hist.length - 1 && key === hK && now - hT < 700)
    hist[hi] = n; // одно движение ползунка — один шаг
  else {
    hist.length = hi + 1;
    hist.push(n);
    hi++;
    if (hist.length > 150) {
      hist.shift();
      hi--;
    }
  }
  hK = key;
  hT = now;
  hBtn();
  persist();
}
/* ползунки плавно едут к восстановленным значениям, а не прыгают */
function glide(before) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  document.querySelectorAll('#pset input[type=range]').forEach(i => {
    const from = before.get(i),
      to = +i.value;
    if (from === undefined || from === to) return;
    const t0 = performance.now(),
      D = 340,
      tok = (i._tw = {});
    i.value = from;
    (function f(t) {
      if (i._tw !== tok) return;
      const q = Math.min(1, (t - t0) / D),
        e = 1 - Math.pow(1 - q, 3);
      i.value = q < 1 ? from + (to - from) * e : to;
      if (q < 1) requestAnimationFrame(f);
    })(t0);
  });
}
function hGo(d) {
  if (!sheetOpen) return;
  const j = hi + d;
  if (j < 0 || j >= hist.length) return;
  const before = new Map([...document.querySelectorAll('#pset input[type=range]')].map(i => [i, +i.value]));
  hi = j;
  hLock = true;
  const h = hist[hi];
  cfg = { ...h.c };
  scope = h.s;
  hK = '';
  try {
    restyle();
  } finally {
    hLock = false;
  }
  hBtn();
  persist();
  glide(before);
  const b = $(d < 0 ? 'undo' : 'redo');
  b.classList.remove('spin-l', 'spin-r');
  void b.offsetWidth;
  b.classList.add(d < 0 ? 'spin-l' : 'spin-r');
  setTimeout(() => b.classList.remove('spin-l', 'spin-r'), 420);
}
$('undo').onclick = () => hGo(-1);
$('redo').onclick = () => hGo(1);
addEventListener('keydown', e => {
  if (!sheetOpen || !(e.ctrlKey || e.metaKey) || e.altKey) return;
  const tg = e.target;
  if (tg.closest && tg.closest('input[type=text],input[type=search],input[type=number],textarea')) return;
  const k = e.key.toLowerCase();
  if (k === 'z' && !e.shiftKey) {
    e.preventDefault();
    hGo(-1);
  } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
    e.preventDefault();
    hGo(1);
  }
});
