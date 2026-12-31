/* ─── Аккаунты, вход через Google и Firebase, награды, пасхалки ─── */
/* ================= #Аккаунты (на этом устройстве или через Google и Firebase), награды, пасхалки ================= */
/* #награды: наклейки (и неоновые маски), рамки аватара, обложки профиля */
const S48 = b => `<svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true">${b}</svg>`;
/* наклейки и условия, за что они открываются */
const STKR = {
  star: S48(
    '<path d="M24 4l5.9 12.9 14.1 1.6-10.5 9.6 2.9 13.9L24 35l-12.4 7 2.9-13.9L4 18.5l14.1-1.6z" fill="#ffd84f" stroke="#fff3" stroke-width="1.5"/>'
  ),
  bolt: S48('<path d="M28 3L9 27h12l-3 18 21-26H27z" fill="#ffe14f" stroke="#ff9d00" stroke-width="2" stroke-linejoin="round"/>'),
  heart: S48(
    '<path d="M24 42S5 30.5 5 17.5C5 11 10 6 16 6c3.6 0 6.4 1.8 8 4.5C25.6 7.8 28.4 6 32 6c6 0 11 5 11 11.5C43 30.5 24 42 24 42z" fill="#ff4f8b"/>'
  ),
  note: S48(
    '<path d="M18 8l22-4v26" fill="none" stroke="#b07cff" stroke-width="4" stroke-linecap="round"/><path d="M18 8v28" stroke="#b07cff" stroke-width="4" stroke-linecap="round"/><circle cx="12" cy="36" r="7" fill="#b07cff"/><circle cx="34" cy="30" r="7" fill="#b07cff"/>'
  ),
  crown: S48(
    '<path d="M6 36L4 14l11 9 9-15 9 15 11-9-2 22z" fill="#ffc83d" stroke="#e89b00" stroke-width="2" stroke-linejoin="round"/><rect x="6" y="36" width="36" height="6" rx="2" fill="#e89b00"/><circle cx="24" cy="27" r="3" fill="#ff4f6d"/>'
  ),
  sun: S48(
    '<defs><linearGradient id="sgs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe45c"/><stop offset="1" stop-color="#ff2f92"/></linearGradient><clipPath id="sgc"><circle cx="24" cy="24" r="19"/></clipPath></defs><g clip-path="url(#sgc)"><rect width="48" height="48" fill="url(#sgs)"/><rect y="27" width="48" height="2" fill="#2a0a3d"/><rect y="32" width="48" height="2.6" fill="#2a0a3d"/><rect y="37.5" width="48" height="3.2" fill="#2a0a3d"/></g>'
  ),
  moon: S48(
    '<path d="M30 5a19 19 0 1 0 13 30A16 16 0 0 1 30 5z" fill="#fdf1c7"/><circle cx="22" cy="30" r="2.5" fill="#e8d9a3"/><circle cx="16" cy="19" r="1.8" fill="#e8d9a3"/>'
  ),
  umbrella: S48(
    '<path d="M4 24a20 20 0 0 1 40 0c-3-3-7-3-10 0-3-3-7-3-10 0-3-3-7-3-10 0-3-3-7-3-10 0z" fill="#4fb8ff"/><path d="M24 24v14a4 4 0 0 1-8 0" fill="none" stroke="#dfe8ff" stroke-width="3" stroke-linecap="round"/>'
  ),
  flame: S48(
    '<path d="M24 44c-9 0-15-6-15-14 0-7 5-11 7-17 2 4 4 6 6 7 0-6 3-12 8-16 0 8 9 13 9 25 0 9-6 15-15 15z" fill="#ff6a1f"/><path d="M24 44c-5 0-8-3-8-8 0-4 3-6 4-10 2 3 3 4 5 5 1-3 2-5 4-7 1 5 4 7 4 12 0 5-4 8-9 8z" fill="#ffd34f"/>'
  ),
  fish: S48(
    '<path d="M4 24c6-10 20-14 30-6l8-6v24l-8-6C24 38 10 34 4 24z" fill="#2fd4c4"/><circle cx="14" cy="22" r="2.6" fill="#08323a"/><path d="M22 18c2 4 2 8 0 12" fill="none" stroke="#08323a" stroke-width="2" opacity=".4"/>'
  ),
  mushroom: S48(
    '<path d="M5 24C5 12 14 5 24 5s19 7 19 19z" fill="#ff4848"/><circle cx="15" cy="15" r="3" fill="#fff"/><circle cx="27" cy="11" r="2.4" fill="#fff"/><circle cx="34" cy="19" r="3.2" fill="#fff"/><path d="M17 24h14l2 18H15z" fill="#fbe8d0"/>'
  ),
  ufo: S48(
    '<path d="M17 19a7 7 0 0 1 14 0" fill="#8ff7c2" opacity=".9"/><ellipse cx="24" cy="22" rx="20" ry="7" fill="#b9c3d6"/><ellipse cx="24" cy="20" rx="12" ry="3" fill="#e6ecf7"/><circle cx="12" cy="23" r="1.6" fill="#ffd84f"/><circle cx="24" cy="25" r="1.6" fill="#ffd84f"/><circle cx="36" cy="23" r="1.6" fill="#ffd84f"/><path d="M16 29l-5 15h26l-5-15z" fill="#8ff7c2" opacity=".35"/>'
  ),
  crystal: S48(
    '<path d="M24 3l14 13-14 29L10 16z" fill="#6ff2ff"/><path d="M24 3l-14 13h28z" fill="#c7fbff"/><path d="M24 3l-5 13 5 29 5-29z" fill="#3fc8ff" opacity=".7"/>'
  ),
  blossom: S48(
    '<g fill="#ffb3d1">' +
      [0, 72, 144, 216, 288].map(a => `<ellipse cx="24" cy="12" rx="7" ry="10" transform="rotate(${a} 24 24)"/>`).join('') +
      '</g><circle cx="24" cy="24" r="5" fill="#ffd84f"/>'
  ),
  rabbit: S48(
    '<ellipse cx="17" cy="12" rx="4.5" ry="11" fill="#f2f2f2"/><ellipse cx="31" cy="12" rx="4.5" ry="11" fill="#f2f2f2"/><ellipse cx="17" cy="13" rx="2" ry="7" fill="#ffc2d6"/><ellipse cx="31" cy="13" rx="2" ry="7" fill="#ffc2d6"/><circle cx="24" cy="31" r="13" fill="#f7f7f7"/><circle cx="19" cy="29" r="2" fill="#2b2b2b"/><circle cx="29" cy="29" r="2" fill="#2b2b2b"/><ellipse cx="24" cy="34" rx="2.4" ry="1.6" fill="#ff8fb0"/>'
  ),
  lamp: S48(
    '<path d="M18 6h12l6 30H12z" fill="#7a2bff" opacity=".85"/><circle cx="22" cy="18" r="4" fill="#ff5a36"/><circle cx="27" cy="27" r="5" fill="#ff8a3d"/><circle cx="21" cy="31" r="3" fill="#ff5a36"/><path d="M12 36h24l-3 8H15z" fill="#c0c6d4"/><rect x="17" y="2" width="14" height="5" rx="2" fill="#c0c6d4"/>'
  ),
  visor: S48(
    '<defs><linearGradient id="svg1" x1="0" x2="1"><stop offset="0" stop-color="#00e5ff"/><stop offset="1" stop-color="#ff2bd6"/></linearGradient></defs><path d="M3 18c6-3 36-3 42 0l-2 12c-3 3-12 3-15 0l-4-4-4 4c-3 3-12 3-15 0z" fill="#14081f" stroke="url(#svg1)" stroke-width="2.5"/><path d="M8 21h14M26 21h14" stroke="url(#svg1)" stroke-width="2" stroke-linecap="round" opacity=".9"/>'
  ),
  catears: S48(
    '<path d="M4 30L10 4l14 16z" fill="#ff6fae"/><path d="M44 30L38 4 24 20z" fill="#ff6fae"/><path d="M9 24l3-13 7 8z" fill="#ffd1e6"/><path d="M39 24l-3-13-7 8z" fill="#ffd1e6"/>'
  ),
  horns: S48(
    '<path d="M6 34C2 20 6 8 14 4c-2 8 0 16 6 22z" fill="#ff3b3b"/><path d="M42 34c4-14 0-26-8-30 2 8 0 16-6 22z" fill="#ff3b3b"/>'
  ),
  halo: S48(
    '<ellipse cx="24" cy="24" rx="19" ry="7" fill="none" stroke="#ffe27a" stroke-width="5"/><ellipse cx="24" cy="24" rx="19" ry="7" fill="none" stroke="#fff6c9" stroke-width="1.5"/>'
  )
};
/* обложки профиля */
const COVERS = {
  '': ['Profile color', null],
  sunset: ['Sunset', null],
  ocean: ['Ocean', null],
  grid: ['Synthwave grid', 'synth'],
  stars: ['Starfield', 'space'],
  aurora: ['Northern lights', 'aurora'],
  sakura: ['Sakura', 'sakura'],
  matrix: ['Code rain', 'matrix'],
  fire: ['Fire', 'fire'],
  waves: ['Waves', 'water'],
  rainy: ['Rainy glass', 'rain'],
  snowy: ['Snowfall', 'snow'],
  forest: ['Forest', 'forest'],
  lava: ['Lava lamp', 'lava'],
  img: ['Your picture', null]
};
/* рамки аватара */
const FRAMES = {
  '': ['No frame', ''],
  neon: ['Neon ring', ''],
  double: ['Double ring', ''],
  rainbow: ['Rainbow', 'tracks100'],
  gold: ['Gold', 'h10'],
  pixel: ['Pixel', 'style'],
  fire: ['Fire ring', 'eggs5'],
  ice: ['Ice ring', 'ice'],
  cosmic: ['Cosmic', 'eggsall']
};
/* пасхалки */
const EGGS = {
  synth: ['Synthwave', 'sun', 'grid'],
  snow: ['Snow', 'moon', 'snowy'],
  forest: ['Forest', 'mushroom', 'forest'],
  sakura: ['Sakura', 'blossom', 'sakura'],
  fire: ['Fire', 'flame', 'fire'],
  water: ['Water', 'fish', 'waves'],
  rain: ['Rain', 'umbrella', 'rainy'],
  space: ['Space', 'ufo', 'stars'],
  aurora: ['Aurora', 'crystal', 'aurora'],
  matrix: ['Matrix', 'rabbit', 'matrix'],
  lava: ['Lava lamp', 'lamp', 'lava']
};
const STKFREE = ['star', 'bolt', 'heart', 'note', 'crown'],
  STKBADGE = { visor: 'dj', horns: 'owl', halo: 'bird', catears: 'heart' };
var eggDev = {};
try {
  eggDev = JSON.parse(localStorage.getItem('voxelify-eggs') || '{}') || {};
} catch (e) {}
function eggsGot() {
  return { ...eggDev, ...((prof && prof.eggs) || {}) };
}
function distinctPlayed() {
  return Object.keys(lh).length;
}
/* открыта ли вещь у этого человека (награда, статус, основатель). Ниже дополнена 10 раз, все места: node tools/where.js unlocked */
function unlocked(kind, k) {
  const eg = eggsGot(),
    ne = Object.keys(eg).length;
  if (kind === 'stk') {
    if (STKFREE.includes(k)) return true;
    if (STKBADGE[k]) return !!bdg.e[STKBADGE[k]];
    const e = Object.keys(EGGS).find(x => EGGS[x][1] === k);
    return !!(e && eg[e]);
  }
  if (kind === 'cov') {
    const e = COVERS[k] && COVERS[k][1];
    return !e || !!eg[e];
  }
  if (kind === 'frm') {
    const r = FRAMES[k] && FRAMES[k][1];
    if (!r) return true;
    if (r === 'tracks100') return distinctPlayed() >= 100;
    if (r === 'h10') return !!bdg.e.h10;
    if (r === 'style') return !!bdg.e.style;
    if (r === 'eggs5') return ne >= 5;
    if (r === 'eggsall') return ne >= Object.keys(EGGS).length;
    if (r === 'ice') return !!eg.snow || winterSeason();
  }
  return false;
}
/* Вид обложки профиля: рисунок, своя картинка или переход цвета профиля */
function covStyle(p) {
  let k = p.cover || '';
  if (k === 'founder') return 'background:#1a0f2e url(art/c/founder.svg) center/cover no-repeat';
  /* рисунка px2… больше нет — берём похожий px… (так вместо убранного «Кошачьего трио» видна «Кошачья группа») */
  if (!PXC[k] && /^px2/.test(k)) k = k.replace('px2', 'px');
  if (PXC[k]) return `background:#1a0f2e url(art/c/${k}.jpg) center/cover no-repeat`;
  if (k === 'img' && p.covimg && /^data:image\//.test(p.covimg)) return `background:url("${p.covimg}") center/cover`;
  const c = /^#[0-9a-f]{6}$/i.test(p.col || '') ? p.col : '#8b5cf6';
  return `background:linear-gradient(120deg,${c},color-mix(in srgb,${c} 35%,#000))`;
}
/* Аватар вместе с рамкой, px — размер. Сами рамки-картинки описаны в CSS: класс f-имя */
function avFr(p, px) {
  let k = (p && p.frame) || '';
  /* рамки статусов бывают двух видов, рисуются одинаково */
  k = FRC[k] || k;
  const st = ['vip', 'prem', 'leg'].includes(k);
  /* незнакомая или убранная рамка — просто без рамки */
  if (!st && k !== 'founder' && k !== 'ref' && !PXF[k]) k = '';
  /* своя рамка человека: без картинки её нет */
  if (k === 'px2own' && !frOwnOk(p.frimg)) k = '';
  return `<span class="avf${st ? ' orn' : ''}${k ? ' f-' + k : ''}" style="--fr:${Math.max(3, Math.round(px / 18))}px${k === 'px2own' ? `;--fi:url(${p.frimg})` : ''}">${avHtml(p, px)}${st ? ornSvg(k) : ''}</span>`;
}

/* #аккаунты */
var ACC = { cur: null, list: [] },
  accView = '',
  pendG = null,
  profEd = false;
try {
  const v = JSON.parse(localStorage.getItem('voxelify-accs') || 'null');
  if (v && Array.isArray(v.list)) ACC = { cur: v.cur || null, list: v.list };
} catch (e) {}
const TRL = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'c',
  ч: 'ch',
  ш: 'sh',
  щ: 'sch',
  ы: 'y',
  э: 'e',
  ю: 'yu',
  я: 'ya'
};
function handleFrom(s) {
  let h = String(s || '')
    .toLowerCase()
    .split('')
    .map(c => (TRL[c] !== undefined ? TRL[c] : c))
    .join('')
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_.]/g, '')
    .replace(/^[._]+|[._]+$/g, '')
    .slice(0, 20);
  if (h.length < 3) h = 'listener' + Math.floor(1000 + Math.random() * 9000);
  return h;
}
const hOk = h => /^[a-z0-9_.]{3,20}$/.test(h) && !/^[._]|[._]$|\.\./.test(h);
function accSave() {
  try {
    localStorage.setItem('voxelify-accs', JSON.stringify(ACC));
  } catch (e) {
    toast(tr('Not enough space on the device'));
  }
}
function accCur() {
  return ACC.list.find(a => a.id === ACC.cur) || null;
}
const BLANK = () => ({ name: '', bio: '', col: '', av: '', genre: '' });
/* ниже дополнена 2 раза, все места: node tools/where.js accUse */
function accUse(id) {
  const a = ACC.list.find(x => x.id === id);
  ACC.cur = a ? a.id : null;
  prof = a || BLANK();
  accSave();
  if (window.__modReady) {
    ADM = false;
    if (a && a.google) meLoad();
  }
  try {
    localStorage.setItem('voxelify-prof', JSON.stringify(a || {}));
  } catch (e) {}
  mebUpd();
  togProfPush();
}
function accNew(o) {
  let id = 'l' + Date.now().toString(36);
  while (ACC.list.some(a => a.id === id)) id += 'x';
  const a = {
    id,
    handle: o.handle,
    name: o.name || '',
    bio: '',
    col: o.col || PCOL[Math.floor(Math.random() * PCOL.length)],
    av: o.av || '',
    genre: '',
    cover: '',
    frame: 'neon',
    stk: [],
    eggs: { ...eggDev },
    google: o.google || null,
    sb: true,
    sl: true,
    made: Date.now()
  };
  ACC.list.push(a);
  return a;
}
/* первый запуск после этого обновления: старый единственный профиль становится первым аккаунтом */
if (!ACC.list.length && (prof.name || prof.av || prof.bio)) {
  const a = accNew({ handle: handleFrom(prof.name), name: prof.name });
  Object.assign(a, { bio: prof.bio || '', col: prof.col || a.col, av: prof.av || '', genre: prof.genre || '' });
  ACC.cur = a.id;
  accSave();
}
prof = accCur() || BLANK();
function loggedIn() {
  return !!accCur();
}
/* #Firebase (только если в firebase-config.js есть ключи) */
var FB = null,
  fbBusy = null;
window.VX_AUTH = window.VX_AUTH || {
  github: true,
  discord: false,
  yandex: false,
  worker: 'https://voxelify.wisperplay2010.workers.dev',
  turn: false,
  vapid: ''
}; // сервисы входа, ретранслятор, уведомления — смотри auth-worker
/* настроено ли облако */
const fbOn = () => !!(window.VX_FIREBASE && window.VX_FIREBASE.apiKey);
/* подгрузить скрипт один раз */
function loadJs(u) {
  return new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = u;
    s.onload = ok;
    s.onerror = () => no(new Error('load ' + u));
    document.head.appendChild(s);
  });
}
/* подключить Firebase при первой надобности */
async function fbInit() {
  if (FB) return FB;
  if (!fbOn()) return null;
  if (fbBusy) return fbBusy;
  fbBusy = (async () => {
    if (!window.firebase || !firebase.auth) {
      for (const m of ['app', 'auth', 'firestore'])
        await loadJs('https://www.gstatic.com/firebasejs/10.12.2/firebase-' + m + '-compat.js');
    }
    if (!firebase.apps.length) firebase.initializeApp(window.VX_FIREBASE);
    FB = { auth: firebase.auth(), db: firebase.firestore() };
    FB.auth.onAuthStateChanged(u => {
      fbUser(u).catch(e => toast(tr('Google sign-in failed') + ': ' + ((e && e.message) || e)));
    });
    try {
      await FB.auth.getRedirectResult();
    } catch (e) {}
    return FB;
  })();
  try {
    return await fbBusy;
  } catch (e) {
    fbBusy = null;
    toast(tr('Couldn’t reach Google. Check the internet and try again.'));
    return null;
  }
}
/* вход через Google */
async function gSignIn() {
  const fb = await fbInit();
  if (!fb) return;
  const pr = new firebase.auth.GoogleAuthProvider();
  try {
    pr.setCustomParameters({ prompt: 'select_account' });
  } catch (e) {}
  try {
    sessionStorage.setItem('vx-gwant', '1');
  } catch (e) {}
  try {
    await fb.auth.signInWithPopup(pr);
  } catch (e) {
    const c = (e && e.code) || '';
    if (/popup-blocked|operation-not-supported|web-storage/.test(c)) await fb.auth.signInWithRedirect(pr);
    else if (!/popup-closed|cancelled-popup/.test(c)) toast(tr('Google sign-in failed') + (c ? ' (' + c + ')' : ''));
  }
}
const fbDoc = a => ({
  handle: a.handle,
  nl: String(a.name || '').toLowerCase(),
  name: String(a.name || '').slice(0, 20),
  bio: a.bio || '',
  col: a.col || '',
  av: a.av || '',
  genre: a.genre || '',
  cover: a.cover || '',
  covimg: a.cover === 'img' ? a.covimg || '' : '',
  frame: a.frame || '',
  frimg: a.frame === 'px2own' ? a.frimg || '' : '',
  stk: a.stk || [],
  eggs: a.eggs || {},
  sx: a.sx || {},
  sb: a.sb !== false,
  sl: a.sl !== false,
  lb: a.lb !== false,
  nst: a.nst || '',
  nfont: a.nfont || '',
  avs: a.avs || '',
  ...(Array.isArray(a.eq) ? { eq: a.eq.slice(0, 40) } : {}),
  status: String(a.status || '').slice(0, 60),
  cbg: /^#[0-9a-f]{6}$/i.test(a.cbg || '') ? a.cbg : '',
  pins: Array.isArray(a.pins) ? a.pins.slice(0, 60) : [],
  updated: Date.now()
});
/* мой профиль в облаке */
const fbMe = u => {
    const p = (u.providerData && u.providerData[0] && u.providerData[0].providerId) || '';
    return {
      uid: u.uid,
      email: u.emailVerified ? u.email || '' : '',
      prov:
        p === 'google.com'
          ? 'Google'
          : p === 'github.com'
            ? 'GitHub'
            : p === 'password'
              ? 'e-mail'
              : /^discord-/.test(u.uid)
                ? 'Discord'
                : /^yandex-/.test(u.uid)
                  ? 'Yandex'
                  : ''
    };
  },
  mailOnly = u => (u.providerData || []).length > 0 && u.providerData.every(p => p.providerId === 'password');
/* вход выполнен или закончен: загрузить всё нужное */
async function fbUser(u) {
  if (!u) return;
  let want = false;
  try {
    want = sessionStorage.getItem('vx-gwant') === '1';
    sessionStorage.removeItem('vx-gwant');
  } catch (e) {}
  const mine = ACC.list.find(a => a.google && a.google.uid === u.uid);
  let link = null;
  try {
    link = sessionStorage.getItem('vx-glink');
    sessionStorage.removeItem('vx-glink');
  } catch (e) {}
  const la = link && !mine ? ACC.list.find(a => a.id === link && !a.google) : null;
  if (!want && !(mine && ACC.cur === mine.id)) {
    if (mine && window.__modReady) meLoad();
    return;
  }
  if (u.emailVerified === false && mailOnly(u) && window.__ctReady) {
    pendMail = u;
    if (la) pendLinkId = la.id;
    accView = 'verify';
    profDraw();
    return;
  }
  const snap = await FB.db.collection('users').doc(u.uid).get();
  if (snap.exists) {
    const d = snap.data() || {},
      a = mine || la || accNew({ handle: d.handle, name: d.name });
    a.cloud = true;
    a.handleAt = d.handleAt && d.handleAt.toMillis ? d.handleAt.toMillis() : 0;
    Object.assign(a, {
      handle: d.handle,
      name: d.name || '',
      bio: d.bio || '',
      col: d.col || a.col,
      av: d.av || '',
      genre: d.genre || '',
      cover: d.cover || '',
      covimg: d.covimg || '',
      frame: d.frame || '',
      frimg: d.frimg || a.frimg || '',
      stk: Array.isArray(d.stk) ? d.stk : [],
      eggs: { ...(d.eggs || {}), ...(a.eggs || {}) },
      sx: { ...(d.sx || {}), ...(a.sx || {}) },
      nst: d.nst || a.nst || '',
      nfont: d.nfont || a.nfont || '',
      avs: d.avs || a.avs || '',
      ...(Array.isArray(d.eq) ? { eq: d.eq.slice(0, 40) } : {}),
      status: d.status || a.status || '',
      cbg: d.cbg || a.cbg || '',
      sb: d.sb !== false,
      sl: d.sl !== false,
      ...(psSong(d) ? { song: d.song } : a.song ? { song: a.song } : {}),
      ...(Array.isArray(d.shw) && d.shw.length ? { shw: d.shw } : Array.isArray(a.shw) ? { shw: a.shw } : {}),
      google: fbMe(u)
    });
    accUse(a.id);
    accView = '';
    profDraw();
    toast(trf('Signed in as @{h}', { h: a.handle }));
    fbPush();
  } else if (la) {
    try {
      await fbClaim(la.handle, u.uid, null);
      la.google = fbMe(u);
      la.cloud = false;
      accUse(la.id);
      accView = '';
      profDraw();
      fbPush();
      toast(tr('Google account linked'));
    } catch (x) {
      pendG = { ...fbMe(u), name: la.name || '', photo: '', link: la.id };
      accView = 'create';
      profDraw();
      toast(trf('@{h} is already taken', { h: la.handle }));
    }
  } else {
    if (window.__modReady && !canMake()) {
      FB.auth.signOut().catch(() => {});
      return;
    }
    pendG = { ...fbMe(u), name: u.displayName || '', photo: u.photoURL || '' };
    accView = 'create';
    profDraw();
  }
}
/* занять @ник; двух одинаковых не бывает */
async function fbClaim(h, uid, old) {
  await FB.db.runTransaction(async tx => {
    const r = FB.db.collection('handles').doc(h),
      s = await tx.get(r);
    if (s.exists && (s.data() || {}).uid !== uid) throw new Error('taken');
    tx.set(r, { uid });
    if (old && old !== h) tx.delete(FB.db.collection('handles').doc(old));
  });
}
var fbPt = 0,
  fbWarned = 0;
/* отправить профиль в облако */
function fbPush() {
  const a = accCur();
  if (!a || !a.google || !FB) return;
  clearTimeout(fbPt);
  fbPt = setTimeout(() => {
    const d = fbDoc(a);
    if (!a.cloud) d.handleAt = firebase.firestore.FieldValue.serverTimestamp();
    FB.db
      .collection('users')
      .doc(a.google.uid)
      .set(d, { merge: true })
      .then(() => {
        if (!a.cloud) {
          a.cloud = true;
          a.handleAt = Date.now();
          accSave();
        }
      })
      .catch(() => {
        if (window.__modReady && myMod().ban && Date.now() - fbWarned > 60000) {
          fbWarned = Date.now();
          toast(tr('Your account is banned: changes are not saved to the cloud'));
        }
      });
  }, 1200);
}
/* #окно профиля */
function stkHtml(p, ed) {
  return (p.stk || [])
    .filter(s => s && STKR[s.k] && STKOK(s.k))
    .map(
      (s, i) =>
        `<span class="pstk" data-si="${i}" style="left:${+s.x || 50}%;top:${+s.y || 50}%;--sc:${+s.s || 1};--rt:${+s.r || 0}deg">${STKR[s.k]}</span>`
    )
    .join('');
}
/* карточка профиля */
function profCard() {
  const p = profPub(),
    plays = Object.values(lh).reduce((x, h) => x + (h.n || 0), 0),
    mins = Math.round((ls.sec || 0) / 60),
    t = queue[idx];
  return `<div class="pcbn" style="${covStyle(prof)}"></div><div class="pcin">${avFr({ ...p, frimg: prof.frimg }, 84)}<div class="pcn"><b>${esc(p.name)}</b>${withTag(prof, true, () => modTags(myMod()))}${p.genre ? `<span class="pcg">${esc(p.genre)}</span>` : ''}</div>${myMod().ban ? `<p class="mban">${esc(tr('Your account is banned'))}${myMod().reason ? ': ' + esc(myMod().reason) : ''}</p>` : ''}${myMod().scam ? `<p class="mban scam">${esc(tr('Marked as SCAM by the administration'))}</p>` : ''}${window.__modReady && (ADM === 'owner' || ADM === 'admin') ? `<p class="madm">${ico(ADM === 'owner' ? 'crownb' : 'shieldb')} ${esc(tr(ADM === 'owner' ? 'Lead developer' : 'Administrator'))}</p>` : ''}${prof.handle ? `<div class="pch">@${esc(prof.handle)}</div>` : ''}
 ${p.bio ? `<p class="pcb">${esc(p.bio)}</p>` : ''}<div class="pcst"><span><b>${tracks.length}</b>${esc(tr('Tracks'))}</span><span><b>${plays}</b>${esc(tr('Plays'))}</span>${mins < 60 ? `<span><b>${mins}</b>${esc(tr('min'))}</span>` : `<span><b>${(mins / 60).toLocaleString(cfg.lang || undefined, { maximumFractionDigits: mins < 600 ? 1 : 0 })}</b>${esc(tr('Hours'))}</span>`}<span><b>${favs.size}</b>${esc(tr('Favorites'))}</span></div>
 ${t && isPlaying() && prof.sl !== false ? `<div class="pcnow">${ico('note')} <span>${esc(t.name)}${t.artist ? ' — ' + esc(t.artist) : ''}</span></div>` : ''}</div>${stkHtml(prof)}`;
}
function tileCov(k) {
  const on = unlocked('cov', k);
  return `<button class="rwd cov${(prof.cover || '') === k ? ' sel' : ''}${on ? '' : ' lk'}" data-cov="${k}" title="${esc(on ? tr(COVERS[k][0]) : lockHint('cov', k))}"><span class="rwc" style="${k === 'img' && !prof.covimg ? 'background:repeating-linear-gradient(45deg,#ffffff14 0 6px,transparent 6px 12px)' : covStyle({ ...prof, cover: k })}">${k === 'img' ? ico('plus') : ''}</span><small>${esc(tr(COVERS[k][0]))}</small>${on ? '' : `<i class="lkc">${ico('lock')}</i>`}</button>`;
}
function tileFr(k) {
  const on = unlocked('frm', k);
  return `<button class="rwd${(prof.frame || '') === k ? ' sel' : ''}${on ? '' : ' lk'}" data-frm="${k}" title="${esc(on ? tr(FRAMES[k][0]) : lockHint('frm', k))}">${k === 'px2own' && !prof.frimg ? `<span class="frnew">${ico('plus')}</span>` : avFr({ ...profPub(), frame: k, frimg: prof.frimg }, 40)}<small>${esc(tr(FRAMES[k][0]))}</small>${on ? '' : `<i class="lkc">${ico('lock')}</i>`}</button>`;
}
function tileStk(k) {
  const on = unlocked('stk', k);
  return `<button class="rwd stk${on ? '' : ' lk'}" data-stk="${k}" title="${esc(on ? '' : lockHint('stk', k))}"><span class="rws">${STKR[k]}</span>${on ? '' : `<i class="lkc">${ico('lock')}</i>`}</button>`;
}
/* Какая часть окна «Профиль» видна: вход и аккаунты, просмотр, редактор или страница настроек (stPg, файл 68) */
function profScreens() {
  /* вышли из профиля, пока была открыта страница только для вошедших */
  if (stPg && !loggedIn() && STP[stPg][3] === 'in') {
    stPg = '';
    setDone();
  }
  const L = loggedIn(),
    av = accView,
    acc = !!(av || !L) && !stPg,
    root = !av && !profEd && !stPg;
  $('pacc').hidden = !acc;
  $('pmain').hidden = acc;
  $('pstbk').hidden = root;
  $('proft').textContent = tr(
    stPg ? STP[stPg][1] : { create: 'Create a profile', switch: 'Switch account' }[av] || (L && profEd ? 'My profile' : 'Profile')
  );
  $('pview').hidden = profEd || !!stPg;
  $('pedit').hidden = !profEd || !!stPg;
  $('pset').hidden = !stPg;
  $('pcard').hidden = !!stPg;
  $('pcard').classList.toggle('ed', profEd);
  if (acc) accDraw();
  if (L) {
    profRewards();
    if (profEd) profEdit();
    if (root) {
      myTracksDraw();
      reportsDraw();
    }
  }
  stDraw(root);
  if (stPg) profSettings(L);
}
/* под значками: сколько секретов найдено */
function profRewards() {
  $('pcol').innerHTML = isFounder()
    ? ''
    : `<p class="hint">${esc(
        trf('Secrets found: {n} of {m}.', { n: Object.keys(eggsGot()).length, m: Object.keys(EGGS).length }) +
          ' ' +
          trf('Secret achievements: {n} of {m}.', {
            n: Object.keys(sxGot()).filter(k => SXK[k]).length,
            m: Object.keys(SXK).length
          })
      )}</p>`;
}
/* то же в редакторе. Рамки стоят по редкости */
function profEdit() {
  $('pfcov').innerHTML = Object.keys(COVERS).map(tileCov).join('');
  $('pffr').innerHTML = Object.keys(FRAMES)
    .map(tileFr)
    .sort((a, b) => frRank(a) - frRank(b))
    .join('');
  $('pfst').innerHTML = Object.keys(STKR).map(tileStk).join('');
  if (document.activeElement !== $('pfh')) $('pfh').value = prof.handle || '';
}
/* настройки профиля: вход, что видят друзья */
function profSettings(L) {
  $('pslmf').hidden = !fbOn() || !!prof.google;
  /* без входа объяснение про аккаунт не показывается */
  $('psacc').classList.toggle('vxhh', !prof.google);
  if (!L) return;
  $('pslf').hidden = !fbOn() || !!prof.google;
  $('psb').classList.toggle('on', prof.sb !== false);
  $('psl').classList.toggle('on', prof.sl !== false);
  $('psacc').textContent = prof.google
    ? trf('Signed in: {email}', { email: [prof.google.prov || 'Google', prof.google.email].filter(Boolean).join(' · ') })
    : tr('This profile is stored only on this device. It has its own music library.');
}
/* окно аккаунтов. Ниже дополнена 2 раза, все места: node tools/where.js accDraw */
function accDraw() {
  const b = $('pacc'),
    cur = accCur();
  if (accView === 'create') {
    /* сначала вопрос о музыке, потом сама анкета */
    if (lnAns === null) {
      b.innerHTML = lnAskHtml();
      return;
    }
    const g = pendG;
    b.innerHTML = `<div class="acch"><span class="accic">${ico('user')}</span><h3>${esc(tr('Create a profile'))}</h3><p>${esc(tr(g ? 'Pick a username. It is how friends find you.' : 'Your profile lives on this device. You can add Google sign-in later.'))}</p></div>
  ${g ? `<div class="gacc">${ico('globe')} <span>${esc(g.email || g.name || g.prov || '')}</span></div>` : ''}
  <label class="fld"><span>${esc(tr('Username'))}</span><div class="hdl"><b>@</b><input id="pch" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(handleFrom(g ? g.name || g.email.split('@')[0] : ''))}"></div><small class="hint" id="pchs">${esc(tr('3–20 characters: Latin letters, digits, _ and a dot'))}</small></label>
  <label class="fld"><span>${esc(tr('Name'))}</span><input id="pcn" class="num txt" maxlength="20" autocomplete="off" placeholder="${esc(tr('How everyone will see you'))}" value="${esc(g ? String(g.name || '').slice(0, 20) : '')}"></label>
  <div class="set-actions"><button class="cancel" id="pcback">${esc(tr('Back'))}</button><button id="pcok">${esc(tr('Create'))}</button></div>`;
    return;
  }
  const rows = ACC.list
    .map(
      a =>
        `<button class="accrow${cur && a.id === cur.id ? ' on' : ''}" data-acc="${esc(a.id)}">${avFr({ name: a.name || a.handle, col: a.col, av: a.av, frame: a.frame, frimg: a.frimg }, 40)}<span><b>${esc(a.name || a.handle)}</b><small>@${esc(a.handle)}</small></span>${cur && a.id === cur.id ? ico('check') : ''}</button>`
    )
    .join('');
  b.innerHTML = `
  ${fbOn() ? `<button class="gbtn" id="pgg">${ico('globe')} ${esc(tr('Sign in with Google'))}</button>` : ''}
  <button class="tgbig" id="pnew">${ico('plus')} ${esc(tr(ACC.list.length ? 'Add a profile on this device' : 'Create a profile on this device'))}</button>
  ${ACC.list.length ? `<h3 class="sgh">${esc(tr('Profiles on this device'))}</h3><div class="accl">${rows}</div>` : ''}
  ${accView === 'switch' ? `<div class="set-actions"><button class="cancel" id="paback">${esc(tr('Back'))}</button></div>` : ''}`;
}
/* свободен ли @ник */
function hCheck(h, el, self) {
  h = String(h || '').toLowerCase();
  if (!hOk(h)) {
    el.textContent = tr('3–20 characters: Latin letters, digits, _ and a dot');
    el.classList.add('bad');
    return false;
  }
  if (ACC.list.some(a => a.handle === h && a !== self)) {
    el.textContent = trf('@{h} is already used on this device', { h });
    el.classList.add('bad');
    return false;
  }
  el.textContent = trf('@{h} is free', { h });
  el.classList.remove('bad');
  return true;
}
$('pacc').addEventListener('input', e => {
  if (e.target.id === 'pch') {
    e.target.dataset.own = '1';
    const v = e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, '');
    if (v !== e.target.value) e.target.value = v;
    hCheck(v, $('pchs'));
  } else if (e.target.id === 'pcn') {
    const h = $('pch');
    if (h && !h.dataset.own && e.target.value.trim().length >= 2) {
      h.value = handleFrom(e.target.value);
      hCheck(h.value, $('pchs'));
    }
  }
});
$('pacc').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  const r = e.target.closest('[data-acc]');
  if (r) {
    accUse(r.dataset.acc);
    accView = '';
    profEd = false;
    profDraw();
    toast(trf('Hi, {name}!', { name: profName() }));
    return;
  }
  if (b.dataset.lna) {
    lnAns = b.dataset.lna === '1';
    profDraw();
    return;
  }
  if (b.id === 'pnew') {
    if (window.__modReady && !canMake()) return;
    pendG = null;
    lnAns = null;
    accView = 'create';
    profDraw();
    setTimeout(() => {
      const i = $('pch');
      if (i) {
        i.focus();
        i.select();
      }
    }, 50);
  } else if (b.id === 'pgg') gSignIn();
  else if (b.id === 'paback' || b.id === 'pcback') {
    accView = b.id === 'pcback' && loggedIn() ? 'switch' : b.id === 'pcback' && ACC.list.length ? '' : '';
    if (b.id === 'pcback' && pendG) {
      pendG = null;
      if (FB) FB.auth.signOut().catch(() => {});
    }
    profDraw();
  } else if (b.id === 'pcok') {
    const h = $('pch').value.toLowerCase(),
      n = $('pcn').value.trim().slice(0, 20);
    if (!hCheck(h, $('pchs'))) return;
    if (pendG) {
      b.disabled = true;
      try {
        await fbClaim(h, pendG.uid, null);
      } catch (x) {
        b.disabled = false;
        $('pchs').textContent =
          x && x.message === 'taken'
            ? trf('@{h} is already taken', { h })
            : tr('Couldn’t reach Google. Check the internet and try again.');
        $('pchs').classList.add('bad');
        return;
      }
    }
    if (pendG && pendG.link) {
      const la = ACC.list.find(x => x.id === pendG.link);
      if (la) {
        la.handle = h;
        la.google = { uid: pendG.uid, email: pendG.email, prov: pendG.prov };
        la.cloud = false;
        pendG = null;
        accUse(la.id);
        accView = '';
        profDraw();
        fbPush();
        toast(tr('Google account linked'));
        return;
      }
    }
    const a = accNew({
      handle: h,
      name: n || h,
      google: pendG ? { uid: pendG.uid, email: pendG.email, prov: pendG.prov } : null
    });
    a.sl = lnAns !== false;
    lnAns = null;
    if (window.__modReady) madeInc();
    if (pendG && pendG.photo && /^https:\/\//.test(pendG.photo)) avFromUrl(pendG.photo, a);
    pendG = null;
    accUse(a.id);
    accView = '';
    profEd = false;
    profDraw();
    fbPush();
    toast(trf('Profile @{h} created', { h }));
  }
});
function avFromUrl(u, a) {
  const im = new Image();
  im.crossOrigin = 'anonymous';
  im.onload = () => {
    try {
      const S = 160,
        c = document.createElement('canvas');
      c.width = c.height = S;
      const m = Math.min(im.width, im.height);
      c.getContext('2d').drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, S, S);
      a.av = c.toDataURL('image/jpeg', 0.82);
      accSave();
      if (a === prof) {
        profDraw();
        mebUpd();
        fbPush();
      }
    } catch (e) {}
  };
  im.src = u;
}
/* выйти из аккаунта. Ниже дополнена 2 раза, все места: node tools/where.js accOut */
function accOut() {
  const a = accCur();
  if (a && a.google && FB) FB.auth.signOut().catch(() => {});
  ACC.cur = null;
  prof = BLANK();
  accSave();
  try {
    localStorage.setItem('voxelify-prof', '{}');
  } catch (e) {}
  profEd = false;
  accView = '';
  mebUpd();
  profDraw();
  togProfPush();
  toast(tr('You signed out'));
}
$('pfdone').onclick = () => {
  profEd = false;
  profDraw();
};
$('pslink').onclick = () => {
  try {
    sessionStorage.setItem('vx-glink', prof.id);
  } catch (e) {}
  gSignIn();
};
$('pfh').addEventListener('input', e => {
  const v = e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, '');
  if (v !== e.target.value) e.target.value = v;
  hCheck(v, $('pfhs'), prof);
});
$('pfh').addEventListener('change', async e => {
  const h = e.target.value.toLowerCase(),
    old = prof.handle;
  if (h === old) return;
  if (!hCheck(h, $('pfhs'), prof)) {
    e.target.value = old;
    return;
  }
  if (prof.google && prof.handleAt && Date.now() - prof.handleAt < 7 * 864e5) {
    const d = Math.ceil((prof.handleAt + 7 * 864e5 - Date.now()) / 864e5);
    toast(trf('The username can be changed once a week. Try again in {n} d.', { n: d }));
    e.target.value = old;
    return;
  }
  if (prof.google) {
    if (!FB) await fbInit();
    try {
      await FB.db.runTransaction(async tx => {
        const r = FB.db.collection('handles').doc(h),
          s = await tx.get(r);
        if (s.exists && (s.data() || {}).uid !== prof.google.uid) throw new Error('taken');
        tx.set(r, { uid: prof.google.uid });
        if (old) tx.delete(FB.db.collection('handles').doc(old));
        tx.update(FB.db.collection('users').doc(prof.google.uid), {
          handle: h,
          handleAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      });
      prof.handleAt = Date.now();
    } catch (x) {
      $('pfhs').textContent =
        x && x.message === 'taken'
          ? trf('@{h} is already taken', { h })
          : tr('Couldn’t reach Google. Check the internet and try again.');
      $('pfhs').classList.add('bad');
      e.target.value = old;
      return;
    }
  }
  prof.handle = h;
  profSave();
  profCardDraw();
  toast(trf('Username changed to @{h}', { h }));
});
$('psb').onclick = () => {
  prof.sb = prof.sb === false;
  profSave();
  profDraw();
  togProfPush();
};
$('psl').onclick = () => {
  prof.sl = prof.sl === false;
  profSave();
  profDraw();
};
$('psdel').onclick = () => {
  if (window.__modReady && prof.google && (myMod().ban || myMod().scam)) {
    toast(tr('A banned or SCAM-marked profile can’t be deleted'));
    return;
  }
  ask('Delete this profile? Your music stays; the profile, its covers and stickers are removed from this device.', async () => {
    const a = accCur();
    if (!a) return;
    if (a.google && (FB || (await fbInit()))) {
      try {
        await FB.db.collection('users').doc(a.google.uid).delete();
        await FB.db.collection('handles').doc(a.handle).delete();
      } catch (e) {}
      FB.auth.signOut().catch(() => {});
    }
    ACC.list = ACC.list.filter(x => x !== a);
    ACC.cur = null;
    prof = BLANK();
    accSave();
    accView = '';
    mebUpd();
    profDraw();
    toast(tr('Profile deleted'));
  });
};
/* выбор обложек, рамок и наклеек; перетаскивание наклеек по карточке */
$('profb').addEventListener('click', e => {
  const t = e.target.closest('[data-cov],[data-frm],[data-stk]');
  if (!t || !loggedIn()) return;
  const kind = t.dataset.cov !== undefined ? 'cov' : t.dataset.frm !== undefined ? 'frm' : 'stk',
    k = t.dataset.cov ?? t.dataset.frm ?? t.dataset.stk;
  if (!unlocked(kind, k)) {
    toast(lockHint(kind, k));
    return;
  }
  if (kind === 'cov') {
    if (k === 'img') {
      $('pfcf').click();
      return;
    }
    prof.cover = k;
  } else if (kind === 'frm') {
    /* своя рамка: первое нажатие надевает готовую, следующее — выбор картинки */
    if (k === 'px2own' && (!prof.frimg || prof.frame === k)) {
      frOwnPick();
      return;
    }
    prof.frame = k;
    mebUpd();
  }
  else {
    prof.stk = prof.stk || [];
    if (prof.stk.length >= 8) {
      toast(tr('Up to 8 stickers'));
      return;
    }
    prof.stk.push({ k, x: 20 + Math.random() * 60, y: 15 + Math.random() * 30, s: 1, r: Math.round(Math.random() * 30 - 15) });
    if (!profEd) {
      profEd = true;
      toast(tr('Drag the sticker anywhere on the card'));
    }
  }
  profSave();
  profDraw();
  togProfPush();
});
$('pfcovp').onclick = () => $('pfcf').click();
$('pfcf').onchange = e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const im = new Image(),
    u = URL.createObjectURL(f);
  im.onload = () => {
    const W = 720,
      H = 240,
      c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const k = Math.max(W / im.width, H / im.height),
      w = im.width * k,
      h = im.height * k;
    c.getContext('2d').drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
    URL.revokeObjectURL(u);
    prof.covimg = c.toDataURL('image/jpeg', 0.78);
    prof.cover = 'img';
    profSave();
    profDraw();
  };
  im.onerror = () => {
    URL.revokeObjectURL(u);
    toast(tr('Couldn’t open this picture'));
  };
  im.src = u;
};
{
  let drag = null,
    stTap = null;
  $('pcard').addEventListener('pointerdown', e => {
    const s = e.target.closest('.pstk');
    if (!s || !profEd) return;
    e.preventDefault();
    const r = $('pcard').getBoundingClientRect();
    drag = { i: +s.dataset.si, el: s, r, x0: e.clientX, y0: e.clientY, mv: false };
    s.setPointerCapture(e.pointerId);
  });
  $('pcard').addEventListener('pointermove', e => {
    if (!drag) return;
    if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) > 4) drag.mv = true;
    if (!drag.mv) return;
    const x = Math.max(0, Math.min(100, ((e.clientX - drag.r.left) / drag.r.width) * 100)),
      y = Math.max(0, Math.min(100, ((e.clientY - drag.r.top) / drag.r.height) * 100));
    drag.el.style.left = x + '%';
    drag.el.style.top = y + '%';
    const s = prof.stk[drag.i];
    if (s) {
      s.x = +x.toFixed(1);
      s.y = +y.toFixed(1);
    }
  });
  $('pcard').addEventListener('pointerup', e => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.mv) {
      profSave();
      togProfPush();
      return;
    }
    stTap = d;
  });
  $('pcard').addEventListener('click', e => {
    const d = stTap;
    stTap = null;
    if (!d || !profEd) return;
    const s = prof.stk[d.i];
    if (!s) return;
    showMenu(e.clientX, e.clientY, [
      {
        ic: 'plus',
        l: tr('Bigger'),
        f: () => {
          s.s = Math.min(2.4, (+s.s || 1) + 0.25);
          profSave();
          profDraw();
        }
      },
      {
        ic: 'minus',
        l: tr('Smaller'),
        f: () => {
          s.s = Math.max(0.5, (+s.s || 1) - 0.25);
          profSave();
          profDraw();
        }
      },
      {
        ic: 'undo',
        l: tr('Rotate'),
        f: () => {
          s.r = ((+s.r || 0) + 20) % 360;
          profSave();
          profDraw();
        }
      },
      { sep: 1 },
      {
        ic: 'trash',
        l: tr('Remove'),
        danger: 1,
        f: () => {
          prof.stk.splice(d.i, 1);
          profSave();
          profDraw();
        }
      }
    ]);
  });
}

/* #пасхалки в живых фонах */
const EGGHOT = {
  synth: V => (V !== '1' ? { x: 0.5, y: 0.6 - 0.22 * 0.35, r: 0.22, h: 1 } : null),
  snow: V => (V !== '1' ? { x: 0.22, y: 0.24, r: 0.11, h: 1 } : null),
  forest: V => (V !== '2' ? { x: 0.76, y: 0.22, r: 0.09, h: 1 } : null),
  sakura: V => (V === '1' ? { x: 0.78, y: 0.2, r: 0.07, h: 1 } : { x: 0.72, y: 0.3, r: 0.1, h: 1 })
};
function eggBg() {
  return document.documentElement.classList.contains('hasbg') && !(cfg.bgon && bgUrl) && EGGS[cfg.bgtpl] ? cfg.bgtpl : '';
}
function eggBurst(x, y) {
  const b = document.createElement('div');
  b.className = 'eggb';
  b.style.left = x + 'px';
  b.style.top = y + 'px';
  for (let i = 0; i < 14; i++) {
    const s = document.createElement('i');
    s.style.setProperty('--a', (i / 14) * 360 + 'deg');
    s.style.setProperty('--d', 40 + Math.random() * 50 + 'px');
    s.style.background = ['#ffd84f', '#ff4fd8', '#4fd8ff', '#4fff9a'][i % 4];
    b.appendChild(s);
  }
  document.body.appendChild(b);
  setTimeout(() => b.remove(), 900);
}
document.addEventListener('click', e => {
  const k = eggBg();
  if (!k || !EGGHOT[k]) return;
  if (
    e.target.closest(
      'button,a,input,textarea,select,label,[role=dialog],.row,.card,.tile,.albc,.stc,.rcard,.pst,footer,#cm,#togbar,#focbar,#egg'
    )
  )
    return;
  const h = EGGHOT[k](String(cfg.bgvar));
  if (!h) return;
  const W = innerWidth,
    H = innerHeight,
    dx = e.clientX - h.x * W,
    dy = e.clientY - h.y * H;
  if (Math.hypot(dx, dy) <= h.r * H * 1.05) eggFound(k, e.clientX, e.clientY);
});
/* в других фонах прячется светящаяся мелочь, которая иногда появляется */
var eggT = 0,
  eggHide = 0;
function eggPlan(first) {
  clearTimeout(eggT);
  eggT = setTimeout(eggShow, (first ? 25 : 55) * 1000 + Math.random() * 50000);
}
function eggShow() {
  const k = eggBg(),
    el = $('egg');
  eggPlan(false);
  if (!k || (EGGHOT[k] && EGGHOT[k](String(cfg.bgvar))) || SAVER || document.hidden || eggsGot()[k]) return;
  el.innerHTML = STKR[EGGS[k][1]];
  el.dataset.k = k;
  el.style.left = 8 + Math.random() * 78 + 'vw';
  el.style.top = 18 + Math.random() * 50 + 'vh';
  el.hidden = false;
  clearTimeout(eggHide);
  eggHide = setTimeout(() => {
    el.hidden = true;
  }, 10000);
}
$('egg').onclick = e => {
  const el = $('egg');
  el.hidden = true;
  eggFound(el.dataset.k, e.clientX, e.clientY);
};
eggPlan(true);

/* #горизонтальные ряды можно тянуть мышью («Для вас», полки, вкладки) */
{
  let dg = null,
    gl = null,
    gr = 0;
  const hx = el => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (n.scrollWidth > n.clientWidth + 4) {
        const o = getComputedStyle(n).overflowX;
        if (o === 'auto' || o === 'scroll') return n;
      }
    }
    return null;
  };
  document.addEventListener(
    'pointerdown',
    e => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('input,textarea,select,[draggable=true]:not(.card)')) return;
      glStop();
      const s = hx(e.target);
      if (!s) return;
      dg = { s, x: e.clientX, y: e.clientY, l: s.scrollLeft, mv: false, h: [] };
    },
    true
  );
  /* ряд мягко догоняет мышь, а после отпускания катится по инерции */
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  function glStop() {
    if (gl) gl.s.classList.remove('glidex');
    gl = null;
    cancelAnimationFrame(gr);
    gr = 0;
  }
  function glStep(now) {
    gr = 0;
    const g = gl;
    if (!g) return;
    if (!g.s.isConnected) {
      glStop();
      return;
    }
    const dt = Math.min(50, Math.max(1, now - g.at));
    g.at = now;
    if (g.free) {
      g.t += g.v * dt;
      g.v *= Math.pow(0.95, dt / 16.7);
    }
    const max = g.s.scrollWidth - g.s.clientWidth,
      rtl = getComputedStyle(g.s).direction === 'rtl',
      lo = rtl ? -max : 0,
      hi = rtl ? 0 : max;
    if (g.t < lo || g.t > hi) {
      g.t = Math.max(lo, Math.min(hi, g.t));
      if (g.free) g.v = 0;
    }
    g.p += (g.t - g.p) * (calm.matches ? 1 : 1 - Math.pow(0.6, dt / 16.7));
    g.s.scrollLeft = g.p;
    if (g.free && Math.abs(g.v) < 0.02 && Math.abs(g.t - g.p) < 0.5) {
      glStop();
      return;
    }
    gr = requestAnimationFrame(glStep);
  }
  addEventListener(
    'wheel',
    () => {
      if (gl && gl.free) glStop();
    },
    { passive: true, capture: true }
  );
  document.addEventListener(
    'pointermove',
    e => {
      if (!dg) return;
      const d = e.clientX - dg.x;
      dg.up = Math.abs(e.clientY - dg.y) > Math.abs(d);
      if (!dg.mv && Math.abs(d) > 6) {
        dg.mv = true;
        dg.s.classList.add('dragx', 'glidex');
        gl = { s: dg.s, p: dg.l, t: dg.l, v: 0, free: false, at: performance.now() };
        gr = requestAnimationFrame(glStep);
      }
      if (dg.mv) {
        if (gl) gl.t = dg.l - d;
        dg.h.push([performance.now(), e.clientX]);
        if (dg.h.length > 12) dg.h.shift();
        e.preventDefault();
      }
    },
    true
  );
  document.addEventListener(
    'pointerup',
    () => {
      if (!dg) return;
      const was = dg.mv,
        s = dg.s,
        n = performance.now(),
        h = dg.h.filter(q => n - q[0] < 110);
      dg = null;
      s.classList.remove('dragx');
      if (was && gl) {
        const a = h[0],
          b = h[h.length - 1];
        gl.free = true;
        gl.v =
          !calm.matches && a && b && b[0] - a[0] > 8 && n - b[0] < 60
            ? Math.max(-4, Math.min(4, -(b[1] - a[1]) / (b[0] - a[0])))
            : 0;
      }
      if (was) {
        const kill = ev => {
          ev.stopPropagation();
          ev.preventDefault();
        };
        document.addEventListener('click', kill, { capture: true, once: true });
        setTimeout(() => document.removeEventListener('click', kill, { capture: true }), 50);
      }
    },
    true
  );
  document.addEventListener(
    'dragstart',
    e => {
      /* вбок — крутим ряд, вверх или вниз — несём саму песню */
      if (!dg) return;
      if (dg.mv || !dg.up) e.preventDefault();
      else dg = null;
    },
    true
  );
}

/* #готовые темы: по умолчанию свёрнуты */
function stFold(open) {
  $('stbox').hidden = !open;
  $('sttog').setAttribute('aria-expanded', open);
  $('sttog').classList.toggle('open', open);
  try {
    localStorage.setItem('vx-stopen', open ? '1' : '');
  } catch (e) {}
  if (open) presetsUI();
}
$('sttog').onclick = () => stFold($('stbox').hidden);
try {
  if (localStorage.getItem('vx-stopen')) stFold(true);
} catch (e) {}

window.__accReady = 1;
mebUpd();
