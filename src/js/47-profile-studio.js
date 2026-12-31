/* ─── Студия профиля, обложки, спрятанные коты ─── */
/* #студия профиля: редактор по вкладкам (Профиль, Внешность, Имя, Наклейки, Витрина), карточка всегда на виду, любой вид можно сохранить и надеть в одно нажатие, любое изменение отменить (↶ или Ctrl+Z) */
const PS = { tab: 'me', undo: [], looks: null, q: '' };
const PS_LOOK = ['col', 'cover', 'covimg', 'frame', 'frimg', 'stk', 'nst', 'nfont', 'avs'],
  PS_ALL = PS_LOOK.concat(['shw', 'song']);
const psSnap = keys => {
  const o = {};
  (keys || PS_ALL).forEach(k => {
    if (prof[k] !== undefined) o[k] = JSON.parse(JSON.stringify(prof[k]));
  });
  return o;
};
function psPut(o, keys) {
  (keys || PS_ALL).forEach(k => {
    if (o[k] === undefined) delete prof[k];
    else prof[k] = JSON.parse(JSON.stringify(o[k]));
  });
  profSave();
  profDraw();
  mebUpd();
  if (typeof togProfPush === 'function') togProfPush();
}
/* что показано на карточке: до 3 медалей и одна песня */
const psShw = d =>
  (Array.isArray(d && d.shw) ? d.shw : []).filter(k => typeof k === 'string' && BADGES.some(b => b[0] === k)).slice(0, 3);
const psSong = d => {
  const s = d && d.song;
  return s && typeof s === 'object' && typeof s.n === 'string' && s.n.trim()
    ? {
        n: s.n.slice(0, 80),
        a: typeof s.a === 'string' ? s.a.slice(0, 60) : '',
        au: /^[A-Za-z0-9]{1,24}$/.test(String(s.au || '')) ? String(s.au) : '',
        id: s.id
      }
    : null;
};
function psCardHtml(d, own) {
  const m = psShw(d),
    s = psSong(d);
  if (!m.length && !s) return '';
  const md = m
    .map(k => {
      const b = BADGES.find(x => x[0] === k);
      return `<span class="pcmd" title="${esc(tr(b[2]))}">${ico(b[1])}<small>${esc(tr(b[2]))}</small></span>`;
    })
    .join('');
  const can = s && (s.au || (own && s.id != null && tracks.some(t => t.id === s.id)));
  return `<div class="pcshow">${md ? `<div class="pcmds">${md}</div>` : ''}${s ? `<button class="pcsong${can ? '' : ' off'}" data-psong="1" data-au="${esc(s.au)}" data-n="${esc(s.n)}" data-a="${esc(s.a)}"${own && s.id != null ? ` data-id="${esc(String(s.id))}"` : ''}><span class="pcsv">${ico('disc')}</span><span class="pcst2"><small>${esc(tr('Profile song'))}</small><b>${esc(s.n)}${s.a ? ` <i>— ${esc(s.a)}</i>` : ''}</b></span>${can ? `<span class="pcsp">${ico('play')}</span>` : ''}</button>` : ''}</div>`;
}
function psCardAdd(card, d, own) {
  if (!card) return;
  card.querySelector('.pcshow')?.remove();
  const h = psCardHtml(d, own);
  if (!h) return;
  const inn = card.querySelector('.pcin') || card,
    st = inn.querySelector('.pcst');
  st ? st.insertAdjacentHTML('beforebegin', h) : inn.insertAdjacentHTML('beforeend', h);
}
/* песня в профиле играет по нажатию */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-psong]');
  if (!b) return;
  e.preventDefault();
  if (b.dataset.au) {
    const t = {
      id: 'au:' + b.dataset.au,
      auid: b.dataset.au,
      name: b.dataset.n,
      artist: b.dataset.a,
      stream: AU + '/tracks/' + encodeURIComponent(b.dataset.au) + '/stream?app_name=Voxelify',
      remote: 1
    };
    queue = [t];
    uq = [];
    play(0);
    return;
  }
  const t = b.dataset.id != null && tracks.find(x => String(x.id) === b.dataset.id);
  if (t) {
    playNow(t);
    return;
  }
  toast(tr('This song is only on the owner’s device'));
});
/* медали и песня есть и в облачной копии профиля */
fbPush = (f =>
  function () {
    const r = f.apply(this, arguments);
    clearTimeout(PS.pt);
    PS.pt = setTimeout(() => {
      const a = accCur();
      if (!a || !a.google || !FB) return;
      const s = psSong(prof);
      FB.db
        .collection('users')
        .doc(a.google.uid)
        .set(
          {
            ...('shw' in prof ? { shw: psShw(prof) } : {}),
            ...('song' in prof ? { song: s ? { n: s.n, a: s.a, au: s.au } : null } : {})
          },
          { merge: true }
        )
        .catch(() => {});
    }, 1500);
    return r;
  })(fbPush);

/* #студия вокруг редактора */
const PS_TABS = [
  ['me', 'user', 'Profile'],
  ['look', 'palette', 'Appearance'],
  ['name', 'edit', 'Name'],
  ['stk', 'smile', 'Stickers'],
  ['show', 'award', 'Showcase']
];
function psGroup(f) {
  if (f.querySelector('#pfnst,#pfnfont')) return 'name';
  if (f.querySelector('[data-stk]')) return 'stk';
  if (f.querySelector('#pfh,#pfn,#pfbio,#pfg,#pfstat')) return 'me';
  return 'look';
}
function psBuild() {
  const E = $('pedit');
  if (!E) return;
  if (!$('pstab'))
    E.insertAdjacentHTML(
      'afterbegin',
      `<div id="pstab" role="tablist">${PS_TABS.map(([k, i, n]) => `<button class="tg" role="tab" data-pst="${k}">${ico(i)}<span>${esc(tr(n))}</span></button>`).join('')}<button class="g" id="psund" aria-label="${esc(tr('Undo'))}" title="${esc(tr('Undo'))} (Ctrl+Z)">${ico('undo')}</button></div>`
    );
  /* каждое поле остаётся на месте (его кнопки обрабатываются там) и только помечено вкладкой, и добавленные позже тоже */
  E.querySelectorAll('.fld:not([data-psg])').forEach(f => {
    if (!f.closest('.set-actions')) f.dataset.psg = psGroup(f);
  });
  if (!$('pslooks')) {
    const f = E.querySelector('.fld[data-psg="look"]');
    (f ? f : $('pstab')).insertAdjacentHTML(
      f ? 'beforebegin' : 'afterend',
      `<div class="fld" id="pslooks" data-psg="look"></div>`
    );
  }
  if (!$('psmed')) {
    const sa = E.querySelector('.set-actions');
    const h = `<div class="fld" id="psmed" data-psg="show"></div><div class="fld" id="pssong" data-psg="show"></div>`;
    sa ? sa.insertAdjacentHTML('beforebegin', h) : E.insertAdjacentHTML('beforeend', h);
  }
}
function psStudio() {
  const E = $('pedit');
  if (!E) return;
  const on = !E.hidden;
  $('prof').classList.toggle('pstudio', on);
  if (!on) return;
  psBuild();
  E.dataset.pstab = PS.tab;
  E.querySelectorAll('[data-pst]').forEach(b => {
    const o = b.dataset.pst === PS.tab;
    b.classList.toggle('on', o);
    b.setAttribute('aria-selected', o);
  });
  $('psund').disabled = !PS.undo.length;
  if (PS.tab === 'look') psLooksDraw();
  if (PS.tab === 'show') {
    psMedDraw();
    psSongDraw();
  }
}
new MutationObserver(psStudio).observe($('pedit'), { attributes: true, attributeFilter: ['hidden'] });

/* Витрина: медали */
function psMedDraw() {
  const box = $('psmed');
  if (!box) return;
  const got = myBadges(),
    sel = psShw(prof);
  box.innerHTML = `<span>${esc(tr('Medals on the card'))}</span>${
    got.length
      ? `<div class="psmg">${got
          .map(k => {
            const b = BADGES.find(x => x[0] === k),
              i = sel.indexOf(k);
            return `<button class="psm${i >= 0 ? ' on' : ''}" data-psm="${k}" title="${esc(tr(b[3]))}">${ico(b[1])}<small>${esc(tr(b[2]))}</small>${i >= 0 ? `<i>${i + 1}</i>` : ''}</button>`;
          })
          .join('')}</div><small class="hint">${esc(tr('Tap up to 3 medals: everyone sees them on your card.'))}</small>`
      : `<small class="hint">${esc(tr('Medals appear here as you earn them by listening.'))}</small>`
  }`;
}
/* Витрина: песня */
function psSongDraw() {
  const box = $('pssong');
  if (!box) return;
  const s = psSong(prof),
    open = PS.pick;
  let h = `<span>${esc(tr('Profile song'))}</span><div class="rb">${s ? `<span class="pssn">${ico('disc')} <b>${esc(s.n)}</b>${s.a ? ` — ${esc(s.a)}` : ''}</span>` : ''}<button class="tg" data-pss="pick">${esc(tr(s ? 'Change' : 'Choose a song'))}</button>${s ? `<button class="tg" data-pss="rm">${esc(tr('Remove'))}</button>` : ''}</div><small class="hint">${esc(tr('Everyone who opens your profile sees it. Songs from “For you” can be played right from your profile.'))}</small>`;
  if (open) {
    const q = norm(PS.q || ''),
      l = tracks.filter(t => !q || norm(t.name + ' ' + (t.artist || '')).includes(q)).slice(0, 40);
    h += `<input type="search" id="pssq" class="num txt" placeholder="${esc(tr('Search your library'))}" value="${esc(PS.q || '')}" autocomplete="off"><div class="pssl">${l.length ? l.map(t => `<button data-pst2="${esc(String(t.id))}">${cover(t, 36)}<span><b>${esc(t.name)}</b><small>${esc(t.artist || '')}</small></span></button>`).join('') : `<p class="hint">${esc(tr(tracks.length ? 'Nothing found.' : 'Your library is empty'))}</p>`}</div>`;
  }
  box.innerHTML = h;
  if (open && $('pssq')) {
    $('pssq').oninput = e => {
      PS.q = e.target.value;
      const p = e.target.selectionStart;
      psSongDraw();
      const n = $('pssq');
      n.focus();
      try {
        n.setSelectionRange(p, p);
      } catch (x) {}
    };
  }
}

/* сохранённые виды: 3 места на этом устройстве */
const psLK = () => 'vx-looks:' + (prof.id || 'local');
function psLooks() {
  try {
    const v = JSON.parse(localStorage.getItem(psLK()) || 'null');
    return Array.isArray(v) ? v.concat([null, null, null]).slice(0, 3) : [null, null, null];
  } catch (e) {
    return [null, null, null];
  }
}
function psLooksSave(L) {
  try {
    localStorage.setItem(psLK(), JSON.stringify(L));
    return true;
  } catch (e) {
    toast(tr('Not enough space on the device'));
    return false;
  }
}
function psLooksDraw() {
  const box = $('pslooks');
  if (!box) return;
  const L = psLooks();
  box.innerHTML = `<span>${esc(tr('Saved looks'))}</span><div class="psls">${L.map((o, i) => (o ? `<div class="psl"><button class="pslw" data-psl="${i}" title="${esc(tr('Wear'))}"><span class="pslb" style="${covStyle({ ...o })}"></span>${avFr({ name: profName(), col: o.col || AC, av: prof.av || '', frame: o.frame || '', frimg: o.frimg }, 40)}<small>${esc(trf('Look {n}', { n: i + 1 }))}</small></button><button class="g pslx" data-pslsv="${i}" aria-label="${esc(tr('Save the current look here'))}" title="${esc(tr('Save the current look here'))}">${ico('check')}</button><button class="g pslx" data-pslrm="${i}" aria-label="${esc(tr('Clear'))}" title="${esc(tr('Clear'))}">${ico('x')}</button></div>` : `<div class="psl"><button class="pslw pslnew" data-pslsv="${i}">${ico('plus')}<small>${esc(tr('Save the current look here'))}</small></button></div>`)).join('')}<button id="pslcraft"><span class="nf-craft nst-craft">${esc(tr('Minecraft style'))}</span></button></div><small class="hint">${esc(tr('A look keeps your color, cover, frame, stickers and name style. Save up to 3 and switch between them in one tap.'))}</small>`;
}

/* нажатия внутри студии */
$('pedit').addEventListener('click', e => {
  const t = e.target;
  let b;
  if ((b = t.closest('[data-pst]'))) {
    PS.tab = b.dataset.pst;
    PS.pick = false;
    psStudio();
    return;
  }
  if (t.closest('#psund')) {
    psUndo();
    return;
  }
  if ((b = t.closest('[data-psm]'))) {
    const k = b.dataset.psm,
      s = psShw(prof),
      i = s.indexOf(k);
    if (i >= 0) s.splice(i, 1);
    else {
      if (s.length >= 3) {
        toast(tr('You can show up to 3 medals'));
        return;
      }
      s.push(k);
    }
    prof.shw = s;
    profSave();
    profDraw();
    return;
  }
  if ((b = t.closest('[data-pss]'))) {
    if (b.dataset.pss === 'pick') {
      PS.pick = !PS.pick;
      PS.q = '';
      psSongDraw();
      if (PS.pick && $('pssq')) $('pssq').focus();
    } else {
      delete prof.song;
      PS.pick = false;
      profSave();
      profDraw();
    }
    return;
  }
  if ((b = t.closest('[data-pst2]'))) {
    const tk = tracks.find(x => String(x.id) === b.dataset.pst2);
    if (!tk) return;
    prof.song = {
      n: String(tk.name || '').slice(0, 80),
      a: String(tk.artist || '').slice(0, 60),
      au: tk.auid ? String(tk.auid) : '',
      id: tk.id
    };
    PS.pick = false;
    profSave();
    profDraw();
    return;
  }
  if ((b = t.closest('[data-pslsv]'))) {
    const L = psLooks();
    L[+b.dataset.pslsv] = psSnap(PS_LOOK);
    if (psLooksSave(L)) {
      psLooksDraw();
      toast(tr('Look saved'));
    }
    return;
  }
  if ((b = t.closest('[data-pslrm]'))) {
    const L = psLooks();
    L[+b.dataset.pslrm] = null;
    psLooksSave(L);
    psLooksDraw();
    return;
  }
  if ((b = t.closest('[data-psl]'))) {
    const o = psLooks()[+b.dataset.psl];
    if (!o) return;
    psPut(o, PS_LOOK);
    toast(tr('Look applied'));
  }
});

/* отмена: каким был вид перед каждым нажатием (или переносом наклейки); у полей ввода свой Ctrl+Z */
{
  let before = null;
  const key = () => JSON.stringify(psSnap());
  $('prof').addEventListener(
    'pointerdown',
    e => {
      if (!$('prof').classList.contains('pstudio') || e.target.closest('#psund')) return;
      before = key();
    },
    true
  );
  const check = () => {
    if (before === null) return;
    const b = before;
    before = null;
    setTimeout(() => {
      if (key() !== b) {
        PS.undo.push(b);
        if (PS.undo.length > 40) PS.undo.shift();
        if ($('psund')) $('psund').disabled = false;
      }
    }, 60);
  };
  addEventListener('pointerup', check, true);
  addEventListener('pointercancel', check, true);
}
function psUndo() {
  const s = PS.undo.pop();
  if (!s) {
    toast(tr('Nothing to undo'));
    return;
  }
  psPut(JSON.parse(s));
  toast(tr('Undone'));
}
addEventListener(
  'keydown',
  e => {
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.code !== 'KeyZ') return;
    if (!$('prof').classList.contains('pstudio') || $('prof').hidden) return;
    const t = e.target;
    if (t && t.closest && t.closest('input:not([type=range]):not([type=color]),textarea,[contenteditable]')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    psUndo();
  },
  true
);
/* #нарисованные рамки (PXF) и обложки (PXC). Второе слово — кому открыто: пусто — всем, vip, prem, leg — от этого статуса и выше, иначе — медаль (до неё вещь показана секретом).
   Первые обложки рисует tools/covers/draw.js, блочные — tools/craft-art.js, рамки и обложки от Cassettes и Record shop режет tools/cut-pack8.js */
const PXF = {
  px2own: ['Your own frame', 'prem'],
  px2blocks: ['Grass blocks', ''],
  px2portal: ['Purple portal', ''],
  px2hp: ['Neon headphones', ''],
  px2donut: ['Sprinkles', ''],
  px2vinyl: ['Peeking cat', 'first'],
  px2neo: ['Marquee lights', 'style'],
  px2moon: ['Lunar city', 'owl'],
  px2orbit: ['Planet ring', 'h500'],
  px2astro: ['Space helmet', 't500'],
  px2lives: ['Retro game', 'melo'],
  px2pad: ['Controller', 'focus'],
  px2crys: ['Amethyst', 'alb20'],
  px2crown: ['Rune circle', 'p1000'],
  px2candy: ['Candy ring', 'heart'],
  px2tape: ['Cassettes', ''],
  px2eq: ['Equalizer ring', ''],
  px2piano: ['Piano keys', ''],
  px2guitar: ['Electric guitar', ''],
  px2cyber: ['Cyber circuit', ''],
  px2paw: ['Cat paws', ''],
  px2bloom: ['Sakura branch', ''],
  px2torii: ['Torii gate', ''],
  px2fan: ['Fan and ribbon', ''],
  px2kitty: ['Flower cat', ''],
  px2frost: ['Snowman', ''],
  px2scarf: ['Warm scarf', ''],
  px2flake: ['Ice crystals', ''],
  px2penguin: ['Penguin', ''],
  px2fir: ['Garland', ''],
  px2cane: ['Candy canes', ''],
  px2gifts: ['Gifts and stars', ''],
  px2santa: ['Santa hat', ''],
  px2pumpkin: ['Jack-o’-lanterns', ''],
  px2web: ['Bats and web', ''],
  px2witch: ['Witch’s potion', ''],
  px2palm: ['Palms at sunset', ''],
  px2cloud: ['Warm clouds', ''],
  px2dune: ['Desert cacti', ''],
  px2tide: ['Night sea', ''],
  px2reef: ['Reef fish', ''],
  px2octo: ['Octopus', ''],
  px2pearl: ['Pearls and shells', ''],
  px2hole: ['Black hole', ''],
  px2catnaut: ['Astronaut cat', ''],
  px2star: ['Constellations', ''],
  px2leaf: ['Golden autumn', ''],
  px2moss: ['Mushrooms and fireflies', ''],
  px2panda: ['Bamboo panda', ''],
  px2owl: ['Forest owl', ''],
  px2dragon: ['Purple dragon', ''],
  px2royal: ['Royal gold', 'vip'],
  px2lion: ['Golden lions', 'vip'],
  px2goldrec: ['Gold record', 'vip'],
  px2diamond: ['Diamond light', 'prem'],
  px2phoenix: ['Crystal phoenix', 'prem'],
  px2gem: ['Aurora gems', 'prem'],
  px2wings: ['Angel wings', 'leg'],
  px2serpent: ['Cosmic dragon', 'leg'],
  px2throne: ['Purple flame throne', 'leg'],
  px2guard: ['Cat guardian', 'leg'],
  px2rune: ['Rune storm', 'leg'],
  px2nova: ['Supernova', 'leg']
};
const PXC = {
  pxblocks: ['Blocky hills', ''],
  pxblocknight: ['Blocky night', ''],
  pxorecave: ['Ore cave', ''],
  pxcity: ['Night city', ''],
  pxsun: ['Sunset over the sea', ''],
  pxnotes: ['Notes', ''],
  pxpaws: ['Paws and hearts', ''],
  pxstars: ['Little stars', ''],
  pxtokyo: ['Night Tokyo', ''],
  pxtokyod: ['Day Tokyo', ''],
  pxmatrix: ['Matrix', ''],
  pxsynth: ['Synthwave', ''],
  pxsakura: ['Sakura', ''],
  pxgalaxy: ['Galaxy', ''],
  pxwaves: ['Waves', ''],
  pxaur: ['Northern lights', 'bird'],
  pxroof: ['Cats on the roof', 'radio'],
  pxsofa: ['Cosy evening', 'alb'],
  pxband: ['Cat band', 'friend'],
  pxstage: ['Concert', 'melo'],
  pxshelf: ['Record shelf', 'coll'],
  pxdj: ['DJ console', 'dj'],
  px2city: ['City under the moon', ''],
  px2stars: ['Star grid', ''],
  px2sun: ['Striped sunset', 'bird'],
  px2aur: ['Falling star', 'h500'],
  px2roof: ['Rooftop nap', 'radio'],
  px2stage: ['Paws in the air', 't500'],
  px2shelf: ['Tape wall', 'coll'],
  px2dj: ['Turntables', 'dj'],
  px2notes: ['Note pattern', 'first'],
  px2paws: ['Paw pattern', 'style'],
  px2shop: ['Record shop', ''],
  px2train: ['Night train', ''],
  px2cafe: ['Neon café', ''],
  px2arcade: ['Game arcade', ''],
  px2studio: ['Sound studio', ''],
  px2underwater: ['Under the sea', ''],
  px2gramophone: ['Gramophone', ''],
  px2festival: ['Night festival', ''],
  px2snow: ['Snowy evening', ''],
  px2palace: ['Golden palace', 'vip'],
  px2penthouse: ['Penthouse', 'vip'],
  px2cave: ['Crystal lake', 'prem'],
  px2castle: ['Sky castle', 'prem'],
  px2catking: ['Cosmic cat king', 'leg'],
  px2temple: ['White-gold dragon', 'leg']
};
/* открытые всем стоят в списках перед рамками статусов, вещи статусов — в самом конце. У обложек первые цвет профиля и «Ваша картинка» */
{
  const tier = k => (TIERS.includes(k) ? k : '');
  const sf = ['cvip', 'cprem', 'cleg'].map(k => [k, FRAMES[k]]).filter(x => x[1]);
  sf.forEach(([k]) => delete FRAMES[k]);
  for (const k in PXF) if (!tier(PXF[k][1])) FRAMES[k] = [PXF[k][0], ''];
  sf.forEach(([k, v]) => (FRAMES[k] = v));
  for (const k in PXF) if (tier(PXF[k][1])) FRAMES[k] = [...PXF[k]];
  const old = Object.keys(COVERS).filter(k => k && k !== 'img').map(k => [k, COVERS[k]]);
  old.forEach(([k]) => delete COVERS[k]);
  for (const [k, v] of old) COVERS[k] = v;
  for (const k in PXC) COVERS[k] = [PXC[k][0], tier(PXC[k][1]) || null];
}
/* рамки описаны — можно рисовать кнопку профиля */
window.__frReady = 1;
mebUpd();
const pxReq = (kind, k) => (kind === 'frm' ? PXF : kind === 'cov' ? PXC : STKT)[k];
/* для какого статуса вещь: vip, prem, leg или ничего */
const pxTier = (kind, k) => {
  const r = pxReq(kind, k);
  return r && TIERS.includes(r[1]) ? r[1] : '';
};
/* можно ли носить вещь статуса человеку с отметками m */
const pxTierOk = (m, kind, k) => {
  const t = pxTier(kind, k);
  return !t || tierRank(m) > TIERS.indexOf(t) || giftHas(m && m.gifts, kind, k);
};
unlocked = (f =>
  function (kind, k) {
    const r = pxReq(kind, k);
    if (pxTier(kind, k)) return isFounder() || pxTierOk(myMod(), kind, k) || giftHas(myGifts(), kind, k);
    if (r) return !r[1] || giftHas(myGifts(), kind, k) || !!bdg.e[r[1]] || (typeof isFounder === 'function' && isFounder());
    return f.apply(this, arguments);
  })(unlocked);
lockHint = (f =>
  function (kind, k) {
    const r = pxReq(kind, k);
    if (pxTier(kind, k)) return trf('For the status “{name}”', { name: tr(TIERN[r[1]]) });
    if (r) {
      const b = BADGES.find(x => x[0] === r[1]);
      return b ? trf('Earn the badge “{name}”', { name: tr(b[2]) }) : '';
    }
    return f.apply(this, arguments);
  })(lockHint);
/* вещь статуса видна всем, на ней написано название статуса; чужая — с замком */
const tierTile = (kind, simple, f) => k => {
  const t = pxTier(kind, k);
  return t
    ? simple(k)
        .replace('class="rwd', 'class="rwd dn')
        .replace('>', `><i class="rarc dn-${t}">${esc(tr(TIERN[t]))}</i>`)
    : f(k);
};
tileFr = tierTile('frm', tileFr38, tileFr);
tileCov = tierTile('cov', tileCov38, tileCov);
tileStk = tierTile('stk', tileStk38, tileStk);
/* #трек без картинки: пластинка и выглядывающий кот (и у тех, у кого был куб с нотой) */
VINC.splice(0, VINC.length, 'vcat-purple', 'vcat-blue', 'vcat-pink', 'vcat-gold');
try {
  if (!localStorage.getItem('vx-cov-cat')) {
    localStorage.setItem('vx-cov-cat', '1');
    if (cfg.cstyle === 'cube') {
      cfg.cstyle = 'vinyl';
      persist();
      if (typeof syncSet === 'function') syncSet();
      if (typeof draw === 'function') draw();
    }
  }
} catch (e) {}

/* #спрятанные коты иногда выглядывают из-за краёв списка: снизу, сбоку или вниз головой сверху. Поймайте курсором (или касанием), пока не спрятался; упущенный может выглянуть ещё раз в другом месте */
{
  const el = $('egg');
  el.innerHTML = '';
  el.classList.add('eggpk');
  const SIDES = ['b', 'b', 'l', 'r', 't'];
  let tries = 0,
    tm = 0;
  function place(side) {
    const L = $('list'),
      r = L
        ? L.getBoundingClientRect()
        : { left: 0, top: 0, right: innerWidth, bottom: innerHeight, width: innerWidth, height: innerHeight },
      s = 56,
      rnd = (a, b) => a + Math.random() * Math.max(0, b - a);
    el.dataset.side = side;
    el.style.width = el.style.height = s + 'px';
    if (side === 'b') {
      el.style.left = rnd(r.left + 12, r.right - s - 12) + 'px';
      el.style.top = r.bottom - s + 'px';
    } else if (side === 't') {
      el.style.left = rnd(r.left + 12, r.right - s - 12) + 'px';
      el.style.top = r.top + 'px';
    } else {
      el.style.top = rnd(r.top + 40, r.bottom - s - 40) + 'px';
      el.style.left = (side === 'l' ? r.left : r.right - s) + 'px';
    }
  }
  function duck(again) {
    el.classList.remove('up');
    clearTimeout(tm);
    tm = setTimeout(() => {
      el.hidden = true;
      if (again && tries < 2) tm = setTimeout(peek, 1500 + Math.random() * 2500);
    }, 450);
  }
  function peek() {
    if (SAVER || document.hidden) return;
    const got = eggsGot(),
      left = Object.keys(EGGS).filter(k => !got[k]);
    if (!left.length) return;
    const k = el.dataset.k && !got[el.dataset.k] && tries ? el.dataset.k : left[(Math.random() * left.length) | 0];
    tries++;
    el.dataset.k = k;
    el.innerHTML = `<span class="eggi">${STKR[EGGS[k][1]]}</span>`;
    place(SIDES[(Math.random() * SIDES.length) | 0]);
    el.classList.remove('up');
    el.hidden = false;
    void el.offsetWidth;
    el.classList.add('up');
    clearTimeout(tm);
    tm = setTimeout(() => duck(true), 3800);
  }
  eggShow = function () {
    eggPlan(false);
    if (!el.hidden) return;
    tries = 0;
    peek();
  };
  /* пойман: выскакивает из укрытия с обычными искрами */
  el.addEventListener(
    'click',
    () => {
      clearTimeout(tm);
      el.classList.remove('up');
    },
    true
  );
  addEventListener('resize', () => {
    if (!el.hidden) duck(false);
  });
}
/* #любая обложка без картинки — кот с пластинкой: настроек «Куб» и «Градиент» больше нет */
if (cfg.cstyle !== 'vinyl') {
  cfg.cstyle = 'vinyl';
  persist();
  if (typeof draw === 'function') draw();
} /* #набор основателя: пиксельная рамка с котом в короне, обложка, корона у имени и медаль. Кому можно, решается как раньше (только основатель и только аккаунт, отмеченный базой как владелец) */
IC.fdmedal = IC.crownb;
SPB.owner[0] = 'fdmedal';
/* #цвет профиля фиолетовый: новые профили начинают с него, а старые розовые (или без цвета) один раз перекрашиваются */
accNew = (f =>
  function (o) {
    return f({ ...(o || {}), col: (o && o.col) || '#8b5cf6' });
  })(accNew);
try {
  if (!localStorage.getItem('vx-pcol-purple')) {
    localStorage.setItem('vx-pcol-purple', '1');
    let ch = false;
    for (const a of ACC.list)
      if (!a.col || String(a.col).toLowerCase() === '#ec4899') {
        a.col = '#8b5cf6';
        ch = true;
      }
    if (!prof.col || String(prof.col).toLowerCase() === '#ec4899') {
      prof.col = '#8b5cf6';
      ch = true;
    }
    if (ch) {
      profSave();
      if (typeof mebUpd === 'function') mebUpd();
    }
  }
} catch (e) {}
/* #любимые треки в профиле: каждый с обложкой (или котом), ровной сеткой */
const pinImg = (k, own) => {
  let c = k.c;
  if (!c && own) {
    const t = tracks.find(x => pinIs(k, x));
    if (t && t.cover) c = t.cover;
  }
  return cover({ name: k.t, cover: c || null }, 96);
};
function pinsHtml(L, own, lim) {
  if (!L.length && !own) return '';
  const n = lim === Infinity ? '' : ` <em>${L.length}/${lim}</em>`;
  return `<div class="pins"><h4>${ico('pin')} ${esc(tr('Favourite tracks'))}${own && lim ? n : ''}</h4>${L.length ? `<div class="pinl stk neat">${L.map((k, i) => `<span class="pinc" data-pin="${i}"><button class="pinp" data-pinp="${i}" aria-label="${esc(tr('Play'))}: ${esc(k.t)}">${pinImg(k, own)}<span class="pinpl">${ico('play')}</span></button><span class="pint"><b>${esc(k.t)}</b>${k.a ? `<small>${esc(k.a)}</small>` : ''}</span>${own ? `<button class="g pinx" data-pinx="${i}" aria-label="${esc(tr('Unpin from profile'))}" title="${esc(tr('Unpin from profile'))}">${ico('x')}</button>` : ''}<span class="trkp" hidden><i></i></span></span>`).join('')}</div>` : `<p class="hint">${esc(tr(lim ? 'Open the menu of a track (⋯ or right click) and choose “Pin to profile”.' : 'Pinning tracks to your profile comes with VIP (3), Premium (4) and Legend (5).'))}</p>`}</div>`;
}
/* закреплённые раньше один раз берут обложку из библиотеки, чтобы её видели и друзья */
async function pinFill() {
  if (pinFill.busy || !prof || !Array.isArray(prof.pins) || !myUid()) return;
  pinFill.busy = true;
  let ch = false;
  try {
    for (const k of prof.pins) {
      if (!k || k.c) continue;
      const t = tracks.find(x => pinIs(k, x));
      if (!t || !/^(data:image\/|blob:)/.test(t.cover || '')) continue;
      k.c = await pinCover(t.cover);
      if (k.c) ch = true;
    }
  } finally {
    pinFill.busy = false;
  }
  if (ch) {
    profSave();
    pinRedraw();
  }
}
