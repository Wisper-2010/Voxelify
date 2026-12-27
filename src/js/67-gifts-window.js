/* ─── Окно «Выдать донат» ─── */
/* ================= #выдать донат: одно окно для основателя. Открывается из профиля, меню человека, консоли и магазина ================= */
const DNG = { uid: '', tier: 'vip', term: '1', busy: false };
const dngName = m => {
  const t = tierOf(m);
  return t
    ? tr(TIERN[t]) + ' · ' + (+m.vipTo ? trf('Until {d}', { d: new Date(+m.vipTo).toLocaleDateString(cfg.lang) }) : tr('Forever'))
    : tr('None');
};
async function dngOpen(uid) {
  if (ADM !== 'owner' || !uid) return;
  const [m, u] = await Promise.all([modGet(uid, true), userGet(uid)]);
  DNG.uid = uid;
  DNG.m = m || {};
  DNG.u = u || {};
  DNG.tier = tierOf(DNG.m) || 'vip';
  DNG.term = '1';
  vxq2Open('Give a donor status', '');
  dngDraw();
  $('vxq2b').onclick = e => {
    const b = e.target.closest('button');
    if (!b || DNG.busy) return;
    if (b.dataset.dt) {
      DNG.tier = b.dataset.dt;
      dngDraw();
    } else if (b.dataset.dl) {
      DNG.term = b.dataset.dl;
      dngDraw();
    } else if (b.id === 'dngok') dngSave(true);
    else if (b.id === 'dngno') dngSave(false);
  };
}
function dngDraw() {
  const u = DNG.u,
    m = DNG.m,
    n = u.name || u.handle || '?',
    on = (a, b) => `class="tg${a === b ? ' on' : ''}" aria-pressed="${a === b}"`;
  $('vxq2b').innerHTML =
    `<div class="dngp">${avHtml({ name: n, col: u.col, av: u.av }, 48)}<div><b>${esc(n)}</b><small>@${esc(u.handle || '')}</small><small>${esc(trf('Now: {s}', { s: dngName(m) }))}</small></div></div>
  <h4>${esc(tr('Status'))}</h4><div class="dngr">${TIERS.map(k => `<button type="button" ${on(k, DNG.tier)} data-dt="${k}">${esc(tr(TIERN[k]))}</button>`).join('')}</div>
  <h4>${esc(tr('For how long'))}</h4><div class="dngr">${[
    ['1', '1 month'],
    ['3', '3 months'],
    ['0', 'Forever']
  ]
    .map(([k, l]) => `<button type="button" ${on(k, DNG.term)} data-dl="${k}">${esc(tr(l))}</button>`)
    .join('')}</div>
  <div class="set-actions">${m.vip ? `<button type="button" id="dngno" class="danger">${esc(tr('Take the status away'))}</button>` : ''}<button type="button" id="dngok">${esc(tr('Give'))}</button></div>`;
}
/* статус и срок пишутся одной записью; отказ базы пробуется ещё раз со свежим ключом входа */
async function dngSave(give) {
  const uid = DNG.uid,
    m = DNG.m,
    n = +DNG.term,
    base = tierOf(m) === DNG.tier && +m.vipTo > Date.now() ? +m.vipTo : Date.now(),
    o = give ? { vip: DNG.tier, vipTo: n ? base + n * 31 * 864e5 : 0 } : { vip: '', vipTo: 0 },
    w = () =>
      FB.db
        .collection('mod')
        .doc(uid)
        .set({ ...o, by: myUid(), at: Date.now() }, { merge: true });
  DNG.busy = true;
  $('vxq2b')
    .querySelectorAll('button')
    .forEach(b => (b.disabled = true));
  try {
    try {
      await w();
    } catch (e) {
      if (!(e && e.code === 'permission-denied') || !FB.auth.currentUser) throw e;
      await FB.auth.currentUser.getIdToken(true);
      await w();
    }
    MOD[uid] = { ...(MOD[uid] || {}), ...o };
    if (ADC.mod && ADC.mod[uid]) Object.assign(ADC.mod[uid], o);
    delete USERC[uid];
    vxHide('vxq2');
    toast(give ? trf('Status given: {s}', { s: dngName(o) }) : tr('Status taken away'));
    if (!$('adc').hidden && ADC.uid === uid) adcCard();
    if (!$('pub').hidden && pubUid === uid) pubDraw();
  } catch (e) {
    toast(
      tr(
        e && e.code === 'permission-denied'
          ? 'The server didn’t confirm that this is the founder’s account. Sign out and sign in again.'
          : 'Couldn’t reach Google. Check the internet and try again.'
      )
    );
    dngDraw();
  }
  DNG.busy = false;
}
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest && e.target.closest('[data-dng]');
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.dng) dngOpen(b.dataset.dng);
    else {
      vxHide('shd');
      adcOpen();
    }
  },
  true
);
/* консоль: вместо списка без срока */
adcCard = (f =>
  function () {
    const r = f.apply(this, arguments),
      s = $('adcvi'),
      x = adcUser(),
      l = s && s.closest('.fld');
    if (l && x)
      l.outerHTML = `<button class="adcr" data-dng="${esc(x.uid)}"><span><b>${esc(tr('Give a donor status'))}</b><small>${esc(trf('Now: {s}', { s: dngName(ADC.mod[x.uid] || {}) }))}</small></span><i class="adchv" aria-hidden="true">›</i></button>`;
    return r;
  })(adcCard);
/* магазин: выдать без заявки, выбрав человека в консоли */
shopDraw = (f =>
  function () {
    const r = f.apply(this, arguments),
      o = $('shord');
    if (ADM === 'owner' && o && !$('shdb').querySelector('[data-dng]'))
      o.insertAdjacentHTML(
        'beforebegin',
        `<button class="tg on" data-dng="">${ico('crown')} ${esc(tr('Give a donor status'))}</button>`
      );
    return r;
  })(shopDraw);
if (fbOn() && accCur() && accCur().google) meLoad();

if (fbOn() && ACC.list.some(a => a.google)) fbInit();

/* файлы снаружи: «Поделиться → Voxelify» на Android (сервис-воркер держит их минуту) и «Открыть с помощью → Voxelify» на компьютере */
async function playAdded(fs) {
  const before = new Set(tracks.map(t => t.id));
  await addFiles(fs);
  const nt = tracks.filter(t => !before.has(t.id));
  if (nt.length) {
    queue = nt;
    uq = [];
    play(0);
  }
}
async function takeShared() {
  if (!/[?&]shared=1/.test(location.search)) return;
  try {
    history.replaceState(null, '', location.pathname);
  } catch (e) {}
  if (!('caches' in window)) return;
  try {
    const c = await caches.open('voxelify-share'),
      fs = [];
    for (const k of await c.keys()) {
      const r = await c.match(k);
      if (r) {
        const b = await r.blob();
        fs.push(new File([b], decodeURIComponent(r.headers.get('x-name') || 'track'), { type: b.type }));
      }
      await c.delete(k);
    }
    if (fs.length) await playAdded(fs);
  } catch (e) {}
}
appReady
  .catch(() => {})
  .then(takeShared)
  .then(takeAlbum);
/* первый запуск: сначала язык (по-английски), потом любимая музыка */
appReady
  .catch(() => {})
  .then(() => {
    let seen = true;
    try {
      seen = !!localStorage.getItem('voxelify-onb');
    } catch (e) {}
    if (!seen && !/[?&]shared=1/.test(location.search)) setTimeout(lngOpen, 450);
  });
if ('launchQueue' in window)
  launchQueue.setConsumer(async p => {
    if (!p.files || !p.files.length) return;
    try {
      const fs = await Promise.all(p.files.map(h => h.getFile()));
      await appReady.catch(() => {});
      await playAdded(fs);
    } catch (e) {}
  });
/* #место для кнопки обновления (#newb — новая версия сайта, #upd — программы): в шапке между названием и «Добавить файлы».
   На узком экране там нет места, поэтому она остаётся поверх страницы */
function updPlace(e) {
  if (updWide.matches) $('add').before(e);
  else document.body.append(e);
}
var updWide = matchMedia('(min-width: 1000px)');
updWide.addEventListener('change', () => ['newb', 'upd'].forEach(i => $(i) && updPlace($(i))));
/* PWA: подключаем сервис-воркер (работает на https и localhost, не на file) */
setTimeout(backfillDur, 2500); // длина треков, добавленных до этой версии
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  /* #вышла новая версия: раз в 15 минут и при возвращении в окно страница смотрит номер в sw.js на сайте. Он больше её собственного (VXB, ставит tools/build.js) — появляется кнопка «Обновить». Пока идёт звонок или общая комната, кнопка ждёт */
  let at = Date.now(),
    now = 0,
    no = 0;
  try {
    no = +sessionStorage.getItem('vx-upd') || 0;
  } catch (e) {}
  const updBusy = () => inCall() || !!SVV.ch || !!T;
  const updShow = () => {
    const n = now;
    if (n <= (window.VXB || n) || n <= no || updBusy() || $('newb')) return;
    document.body.insertAdjacentHTML(
      'beforeend',
      `<div id="newb" role="status"><b>${esc(tr('A new version is out'))}</b><button class="tg on" id="newgo">${esc(tr('Update'))}</button><button class="g" id="newx" aria-label="${esc(tr('Close'))}">${ico('x')}</button></div>`
    );
    /* обновили или закрыли: про эту же версию больше не напоминаем, пока окно не откроют заново */
    const end = () => {
      no = n;
      try {
        sessionStorage.setItem('vx-upd', n);
      } catch (e) {}
      $('newb').remove();
    };
    updPlace($('newb'));
    $('newx').onclick = end;
    $('newgo').onclick = () => {
      end();
      location.reload();
    };
  };
  const updAsk = async force => {
    if (document.hidden && !force) return;
    if (force || Date.now() - at > 3e5) {
      at = Date.now();
      /* с заголовком range сервис-воркер пропускает запрос мимо сохранённого; номер стоит в начале файла */
      const r = await fetch('sw.js', { cache: 'no-store', headers: { range: 'bytes=0-2999' } });
      if (!r.ok) throw new Error('sw.js ' + r.status);
      now = +(/-b(\d+)'/.exec(await r.text()) || [])[1] || now;
    }
    updShow();
  };
  const upd = f => updAsk(f).catch(() => {});
  document.addEventListener('visibilitychange', () => upd());
  setInterval(() => upd(Date.now() - at > 9e5), 60000);

  /* #кнопка «Обновить»: Настройки → Система → Приложение. Ищет сразу и новую сборку программы, и новую версию сайта; ответ пишет под собой.
     Состояния: ask — ищет, none — ничего нового, site — есть новый сайт, но идёт звонок (второе нажатие обновит), load — программа скачивается,
     ok — скачана, page — программа не умеет обновляться сама (Mac, .deb), открывается страница загрузки, err — нет связи */
  const D = window.vxDesk;
  if (!D || D.check) {
    const SAY = {
      ask: 'Looking for a new version…',
      none: 'No new version found',
      site: 'A new version is out',
      page: 'A new version is out',
      load: 'Downloading the update',
      ok: 'The update is ready',
      err: 'Couldn’t reach the server. Check the internet and try again.'
    };
    const f = document.createElement('div');
    f.className = 'fld';
    f.id = 'updfld';
    f.innerHTML = '<span>Voxelify v1.0.0</span><div class="rb"><button class="tg" id="updask"></button></div><small class="hint" id="updsay" role="status" hidden></small>';
    $('appfld').after(f);
    const b = $('updask');
    let st = '',
      pct = '',
      last = ''; // последнее слово программы (ok может прийти раньше ответа на нажатие)
    const draw = () => {
      b.textContent = tr(st === 'ok' ? 'Restart the program' : st === 'page' ? 'Download' : 'Update');
      b.disabled = st === 'ask' || st === 'load';
      $('updsay').hidden = !st;
      $('updsay').textContent = st ? tr(SAY[st]) + (st === 'load' ? pct : '') : '';
    };
    const say = v => {
      st = v;
      draw();
    };
    /* что ответила программа: v — проценты, 'ok' или 'err' */
    window.updProg = v => {
      last = v;
      if (st !== 'load') return;
      if (isNaN(v)) return say(v);
      pct = ' ' + v + '%';
      draw();
    };
    b.onclick = async () => {
      if (st === 'ok') return D.update();
      if (st === 'page') return window.open('https://github.com/Wisper-2010/Voxelify/releases/latest', '_blank', 'noopener');
      if (st === 'site') return location.reload();
      pct = last = '';
      say('ask');
      const [prog, site] = await Promise.all([
        D ? D.check().catch(() => 'err') : 'none',
        updAsk(true).then(
          () => (now > (window.VXB || now) ? 'site' : 'none'),
          () => 'err'
        )
      ]);
      if (prog !== 'none' && prog !== 'err') return say(prog === 'load' && isNaN(last) ? last : prog);
      if (site === 'site' && !updBusy()) return location.reload();
      say(site === 'site' ? 'site' : prog === 'err' || site === 'err' ? 'err' : 'none');
    };
    document.addEventListener('click', e => {
      if (e.target.closest('[data-k=lang]')) setTimeout(draw, 50);
    });
    draw();
  }
}
