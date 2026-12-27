/* ─── Обложки с котом, рамки, баннеры, пасхалки, курсор-лапка ─── */
/* #обложки треков без картинки: виниловая пластинка одного из четырёх цветов */
const VINC = ['purple', 'blue', 'pink', 'gold'];
function vinC(t, px) {
  let h = 0;
  for (const ch of String(t.id || t.name || '')) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return `<img src="art/c/${VINC[Math.abs(h) % 4]}.jpg" width="${px}" height="${px}" alt="" loading="lazy" style="border-radius:${Math.round(px / 5)}px;object-fit:cover">`;
}
/* #пиксельные рамки статусов: открываются тем же статусом, что рамки VIP, Premium и Legend */
const FRC = { cvip: 'vip', cprem: 'prem', cleg: 'leg' };

unlocked = (f =>
  function (kind, k) {
    if (kind === 'frm' && FRC[k]) return f.call(this, kind, FRC[k]);
    return f.apply(this, arguments);
  })(unlocked);
lockHint = (f =>
  function (kind, k) {
    if (kind === 'frm' && FRC[k]) return f.call(this, kind, FRC[k]);
    return f.apply(this, arguments);
  })(lockHint);
/* #обложки серверов. Готовые (с VIP) — это нарисованные фоны приложения, кадр рисуется прямо на устройстве. С Premium можно загрузить свою картинку, с Legend и GIF.
   В базе: lk.pb — имя готовой, lk.img — своя, lk.own = 0 — своя загружена, но показывается готовая */
const VBN = [
  'city', 'synth', 'equalizer', 'crystals', 'space', 'ringworld', 'blackhole', 'aurora', 'fireworks',
  'sakura', 'fuji', 'sakuranight', 'sakuralake', 'sakurabridge', 'snowvillage', 'winterwood', 'snowcabin', 'xmastree', 'nycity',
  'pumpkins', 'graveyard', 'witchmoon', 'sunsetsea', 'savanna', 'dunes', 'clouds', 'ocean', 'lagoon', 'reef', 'waves',
  'forest', 'mistwood', 'bamboo', 'autumnwood', 'lava'
];
/* кадр готовой обложки; второй раз не рисуется */
const SVCV = {};
const svCov = k => SVCV[k] || (SVCV[k] = scThumb(k, 720, 240));
function svBanner(d, cls) {
  const o = svLook(d),
    src = o.img || (o.pb ? svCov(o.pb) : '');
  return `<div class="svbn${cls ? ' ' + cls : ''}${o.fx ? ' fx-' + o.fx : ''}" style="${svVars(o)}">${src ? `<img src="${src}" alt="">` : ''}${o.fx ? '<i></i><i></i>' : ''}</div>`;
}
/* выбор обложки в настройках сервера: плюс, своя картинка, «без обложки» и готовые */
function svSetBanners() {
  const S = $('sslk'),
    d = svD();
  if (!S || !d || $('sslkpb')) return;
  const L = svLvl(d),
    k = d.lk || {},
    o = svLook(d),
    /* v — что выбрано: 'own', '' или имя готовой */
    cur = o.img ? 'own' : o.pb,
    name = v => document.querySelector(`#vwseg [data-v="a-${v}"] span`)?.textContent || v,
    tile = (v, need, n, bg) =>
      `<div class="svcv" data-need="${need}"><button data-v="${v}" class="${cur === v ? 'on' : ''}${L < need ? ' lk' : ''}"${bg ? ` style="background-image:url(${bg})"` : ''} title="${esc(n)}"><span>${L < need ? ico('lock') + ' ' : ''}${esc(n)}</span></button>${v === 'own' ? `<button class="vwx" id="sslkix" aria-label="${esc(tr('Remove'))}">${ico('x')}</button>` : ''}</div>`,
    img = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(k.img || '') ? k.img : '';
  S.querySelector('.fld').insertAdjacentHTML(
    'beforebegin',
    `<div class="fld"><span>${esc(tr('Server cover'))}</span><div id="sslkpb"><div class="svcv add" data-need="2"><button id="sslkip" class="${L < 2 ? 'lk' : ''}"><b>${ico(L < 2 ? 'lock' : 'plus')}</b><span>${esc(tr('Upload a picture'))}</span></button></div>${img ? tile('own', 2, tr('Your picture'), img) : ''}${tile('', 0, tr('None'))}${VBN.map(v => tile(v, 1, name(v), SVCV[v])).join('')}</div><input type="file" id="sslkif" accept="image/*" hidden></div>`
  );
  svCovers();
}
/* кадры дорисовываются по одному, чтобы настройки не замирали */
function svCovers() {
  clearTimeout(svCovers.t);
  svCovers.t = setTimeout(() => {
    const b = $('svs').hidden ? null : [...document.querySelectorAll('#sslkpb [data-v]')].find(x => VBN.includes(x.dataset.v) && !x.style.backgroundImage);
    if (!b) return;
    b.style.backgroundImage = `url(${svCov(b.dataset.v)})`;
    svCovers();
  }, 60);
}
$('svsb').addEventListener(
  'click',
  e => {
    const b = e.target.closest('#sslkpb [data-v]');
    if (!b) return;
    e.stopPropagation();
    const d = svD(),
      v = b.dataset.v;
    if (!d || +b.parentNode.dataset.need > svLvl(d)) return;
    svLkSet(v === 'own' ? { own: 1 } : { pb: v, own: 0 });
  },
  true
);
/* #старые украшения профиля убраны: рамки, обложки, наклейки. Остались пиксельные рамки статусов, рамка за приглашение 3 друзей (обещанная награда), наклейки с котом, обложка в цвете профиля или своя картинка */
const FROK = k =>
    /^px2[a-z]+$/.test(k || '') ||
    !k ||
    k === 'cvip' ||
    k === 'cprem' ||
    k === 'cleg' ||
    k === 'vip' ||
    k === 'prem' ||
    k === 'leg' ||
    k === 'founder' ||
    k === 'ref',
  COVOK = k => /^px2?[a-z]+$/.test(k || '') || !k || k === 'img' || k === 'founder',
  STKOK = k => /^vxh?_/.test(k) || /^fd(crown|gem|vox|wings)$/.test(k);
/* скрыты из всех списков; имена остались, чтобы старые сообщения с наклейкой её показывали */
const hideKeys = (o, ok) => {
  for (const k of Object.keys(o)) if (!ok(k)) Object.defineProperty(o, k, { enumerable: false });
};
hideKeys(FRAMES, FROK);
hideKeys(COVERS, COVOK);
hideKeys(STKR, STKOK);
/* ваш профиль один раз расстаётся с ними */
{
  let ch = false;
  if (!FROK(prof.frame)) {
    prof.frame = '';
    ch = true;
  }
  if (!COVOK(prof.cover)) {
    prof.cover = '';
    ch = true;
  }
  if (Array.isArray(prof.stk) && prof.stk.some(s => !s || !STKOK(s.k))) {
    prof.stk = prof.stk.filter(s => s && STKOK(s.k));
    ch = true;
  }
  if (ch)
    try {
      profSave();
    } catch (e) {}
}
/* #фонов пока нет: новые появятся позже */
{
  const off = () => {
    if (cfg.bgtpl || cfg.bgon) {
      cfg.bgtpl = '';
      cfg.bgon = false;
      persist();
    }
  };
  off();
  bgRender = (f =>
    function () {
      off();
      return f.apply(this, arguments);
    })(bgRender);
  for (const el of [$('vbfld'), $('bgpick') && $('bgpick').closest('.fld')])
    if (el) {
      el.hidden = true;
      el.classList.add('wngone');
    }
  bgShown = '-';
  applyLook();
}
/* #один вид: тёмная тема, интерфейс Voxel (или свой файл CSS); готовых стилей нет */
{
  const OLDSK = ['glass', 'terminal', 'pixel', 'flat'],
    fix = () => {
      let ch = false;
      if (cfg.theme !== 'dark') {
        cfg.theme = 'dark';
        ch = true;
      }
      if (OLDSK.includes(cfg.skin)) {
        cfg.skin = 'voxel';
        ch = true;
      }
      if (ch) persist();
    };
  fix();
  applyTheme = (f =>
    function () {
      fix();
      return f.apply(this, arguments);
    })(applyTheme);
  applyLook = (f =>
    function () {
      fix();
      return f.apply(this, arguments);
    })(applyLook);
  const th = document.querySelector('.seg[data-k="theme"]');
  if (th) {
    const fl = th.closest('.fld');
    if (fl) {
      fl.hidden = true;
      fl.classList.add('wngone');
    }
  }
  /* дневной и ночной стиль брался из готовых стилей и ушёл вместе с ними */
  DN.on = false;
  for (const el of [$('sttog'), $('stbox'), document.querySelector('.stcode'), $('dnfld')])
    if (el) {
      el.hidden = true;
      el.classList.add('wngone');
    }
  try {
    restyle();
  } catch (e) {
    applyLook();
  }
}
/* #пасхалки: иногда где-нибудь выглядывает голова кота; поймали — она становится наклейкой */
{
  const EH = {
    synth: 'cool',
    snow: 'sleepy',
    forest: 'thinking',
    sakura: 'blush',
    fire: 'angry',
    water: 'cry',
    rain: 'sweat',
    space: 'starstruck',
    aurora: 'love',
    matrix: 'wink',
    lava: 'dizzy'
  };
  for (const k in EH) if (EGGS[k]) EGGS[k][1] = 'vxh_' + EH[k];
  const egH = Object.values(EGGS).map(e => e[1]);
  for (let i = STKFREE.length - 1; i >= 0; i--) if (egH.includes(STKFREE[i])) STKFREE.splice(i, 1);
  /* остальные головы дают значки */
  const BH = {
    happy: 'first',
    laugh: 'friend',
    singing: 'lyric',
    smug: 'dj',
    surprised: 'h10',
    question: 'focus',
    'point-up': 'coll'
  };
  for (const h in BH) {
    const k = 'vxh_' + h;
    STKBADGE[k] = BH[h];
    const i = STKFREE.indexOf(k);
    if (i >= 0) STKFREE.splice(i, 1);
  }
}
eggShow = function () {
  const el = $('egg');
  eggPlan(false);
  if (SAVER || document.hidden || !el.hidden) return;
  const got = eggsGot(),
    left = Object.keys(EGGS).filter(k => !got[k]);
  if (!left.length) return;
  const k = left[(Math.random() * left.length) | 0];
  el.innerHTML = STKR[EGGS[k][1]];
  el.dataset.k = k;
  el.style.left = 8 + Math.random() * 78 + 'vw';
  el.style.top = 18 + Math.random() * 50 + 'vh';
  el.hidden = false;
  clearTimeout(eggHide);
  eggHide = setTimeout(() => {
    el.hidden = true;
  }, 10000);
};
function eggFound(k, x, y) {
  eggBurst(x, y);
  if (!EGGS[k]) return;
  if (eggsGot()[k]) {
    toast(tr('You already found this one'));
    return;
  }
  eggDev[k] = Date.now();
  try {
    localStorage.setItem('voxelify-eggs', JSON.stringify(eggDev));
  } catch (e) {}
  if (loggedIn()) {
    prof.eggs = { ...(prof.eggs || {}), [k]: Date.now() };
    profSave();
  }
  toast(
    trf('You caught the cat ({n}/{m})! A new sticker is in your profile.', {
      n: Object.keys(eggsGot()).length,
      m: Object.keys(EGGS).length
    })
  );
  if (!$('prof').hidden) profDraw();
}
/* #что нового: показывается один раз */
{
  const NK = 'vx-new-classic';
  let seen = true;
  try {
    seen = !!localStorage.getItem(NK);
  } catch (e) {}
  /* всплывающее «Что нового» выключено */
  if (false)
    setTimeout(() => {
      if ($('vxnew')) return;
      const L = [
        'Meet the Voxelify cat: new stickers, badges and pictures on empty screens',
        'Tracks without a picture get a vinyl record cover',
        'Group chats keep your place when you vote in a poll or tick a list',
        'A new loading screen on computers',
        'A cleaner look: one dark theme, the old styles and decorations are gone',
        'Now and then the cat peeks out: catch it to unlock a sticker',
        'Backgrounds: a purple night city and a matrix',
        'A new frame with three cats for inviting 3 friends'
      ];
      document.body.insertAdjacentHTML(
        'beforeend',
        `<div id="vxnew" role="dialog" aria-modal="true" aria-labelledby="vxnewh"><div class="vxnc"><img src="art/s/wave.png" alt=""><h3 id="vxnewh">${esc(tr('What’s new in Voxelify'))}</h3><ul>${L.map(t => `<li>${esc(tr(t))}</li>`).join('')}</ul><button id="vxnewok">${esc(tr('Great'))}</button></div></div>`
      );
      const D = $('vxnew'),
        close = () => {
          try {
            localStorage.setItem(NK, '1');
          } catch (e) {}
          D.classList.add('out');
          document.removeEventListener('keydown', esc0);
          setTimeout(() => D.remove(), 300);
        },
        esc0 = e => {
          if (e.key === 'Escape') close();
        };
      $('vxnewok').onclick = close;
      D.addEventListener('click', e => {
        if (e.target === D) close();
      });
      document.addEventListener('keydown', esc0);
      $('vxnewok').focus({ preventScroll: true });
    }, 1800);
}
/* #курсор-лапка: стрелка, а над тем, что нажимается, — указывающая лапа */
{
  const CI = { a: new Image(), p: new Image() };
  CI.a.src = 'art/k/arrow.png';
  CI.p.src = 'art/k/paw.png';
  const sg = document.querySelector('.seg[data-k="cur"]'),
    off = sg && sg.querySelector('[data-v="off"]');
  if (off && !sg.querySelector('[data-v="cat"]'))
    off.insertAdjacentHTML('afterend', `<button data-v="cat">${esc(tr('Cat paw'))}</button>`);
  /* старое кольцо по умолчанию один раз становится лапкой */
  try {
    if (!localStorage.getItem('vx-cur-sys')) {
      localStorage.setItem('vx-cur-sys', '1');
      localStorage.setItem('vx-cur-cat', '1');
      if (cfg.cur === 'cat') {
        cfg.cur = 'off';
        persist();
        try {
          syncSet();
        } catch (e) {}
      }
    }
  } catch (e) {}
  try {
    if (!localStorage.getItem('vx-cur-cat')) {
      localStorage.setItem('vx-cur-cat', '1');
      if (cfg.cur === 'ring') {
        cfg.cur = 'cat';
        persist();
        try {
          syncSet();
        } catch (e) {}
      }
    }
  } catch (e) {}
  curFrame = (f =>
    function (now) {
      f(now);
      if (
        cfg.cur !== 'cat' ||
        !(curOn() && CU.seen && fineP.matches && CU.x > -100) ||
        document.documentElement.classList.contains('ptov')
      )
        return;
      const z = Math.round(48 * (+cfg.csize || 1)),
        im = CU.hov ? CI.p : CI.a,
        hx = CU.hov ? 60 / 128 : 25 / 128,
        hy = CU.hov ? 6 / 128 : 14 / 128;
      if (!im.complete || !im.naturalWidth) return;
      cg.setTransform(cDpr, 0, 0, cDpr, 0, 0);
      cg.shadowBlur = 0;
      cg.imageSmoothingEnabled = false;
      cg.drawImage(im, Math.round(CU.x - hx * z), Math.round(CU.y - hy * z), z, z);
    })(curFrame);
}
