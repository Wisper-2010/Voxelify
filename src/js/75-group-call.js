/* ─── Звонок над чатом группы, чем занят человек, быстрые реакции, своя панель ─── */
/* ================= #звонок над чатом: видно, кто говорит, даже если вы не в звонке. Войти можно голосом или с видео, стрим открывается одной кнопкой ================= */

/* #что показывает человек в голосовом канале. Правила базы не пускают новые поля, поэтому метка спрятана в дробной части времени: ,25 — экран, ,5 — камера */
const svvShow = x => {
  const f = x ? (+x.at || 0) % 1 : 0;
  return f === 0.25 ? 's' : f === 0.5 ? 'c' : '';
};
const svvAt = () => Date.now() + (ME.scr ? 0.25 : ME.cam ? 0.5 : 0);

/* #чем занят человек: экран, голосовой канал или группа, песня. d — профиль, если он уже загружен */
function actOf(u, d) {
  const L = [];
  for (const s of SV.my || []) {
    const x = (SV.v[s] || {})[u];
    if (!x || !svD(s) || !svvIn(s, x.ch).includes(u) || !svSee(x.ch, s)) continue;
    const k = u === SV.uid ? (ME.scr ? 's' : ME.cam ? 'c' : '') : svvShow(x);
    L.push({ i: k === 's' ? 'screen' : k === 'c' ? 'cam' : 'vol', t: k === 's' ? tr('Showing the screen') : svD(s).n || '', live: k === 's' });
    break;
  }
  const l = lnOf(d || svU(u));
  if (l) L.push({ i: 'note', t: l.t + (l.a ? ' — ' + l.a : '') });
  return L;
}
const actHtml = L => L.map(a => `<span class="act${a.live ? ' live' : ''}">${ico(a.i)}<span>${esc(a.t)}</span></span>`).join('');

/* #панель звонка */
$('svh').insertAdjacentHTML('afterend', '<div id="gcp" hidden></div>');
function gcPan() {
  const P = $('gcp'),
    s = SV.sid,
    L = s && gcIs(s) && gcHas(s) && !(SVV.sid === s && SVV.ch === GCH) ? svvIn(s, GCH) : [];
  P.hidden = !L.length;
  /* пока видна панель, вторая кнопка звонка в шапке не нужна */
  $('svh').classList.toggle('gcpon', !!L.length);
  if (!L.length) {
    P._h = P.innerHTML = '';
    return;
  }
  const V = SV.v[s] || {},
    /* одна плитка: человек или его экран */
    tile = u =>
      `<div class="gcpt" title="${esc(svU(u).name || '')}">${svAv(u, 64)}<b>${esc(svU(u).name || '')}${svvShow(V[u]) === 'c' ? ico('cam') : ''}</b></div>`,
    scr = u =>
      `<div class="gcpt scr"><button class="stwb" type="button" data-gcp="s" data-u="${esc(u)}">${esc(tr('Watch the stream'))}</button><b>${ico('screen')}${esc(svU(u).name || '')}</b></div>`,
    h =
      `<div class="gcpl">${L.map(u => tile(u) + (svvShow(V[u]) === 's' ? scr(u) : '')).join('')}</div>` +
      `<div class="gcpb"><button data-gcp="v">${ico('cam')}<span>${esc(tr('Join with video'))}</span></button><button data-gcp="a">${ico('phone')}<span>${esc(tr('Join by voice'))}</span></button></div>`;
  if (P._h !== h) P.innerHTML = P._h = h;
}
$('gcp').addEventListener('click', async e => {
  const b = e.target.closest('[data-gcp]');
  if (!b || b.disabled) return;
  const s = SV.sid,
    k = b.dataset.gcp,
    u = b.dataset.u;
  b.disabled = true;
  try {
    await gcStart(s);
  } finally {
    b.disabled = false;
  }
  if (SVV.sid !== s || SVV.ch !== GCH) return;
  if (k === 'v' && !ME.cam) meCam(true);
  if (k !== 's') return;
  /* стрим откроется, как только соединение будет готово */
  const t0 = Date.now(),
    w = setInterval(() => {
      const p = SVV.pcs.get(u);
      if (SVV.sid !== s || SVV.ch !== GCH || Date.now() - t0 > 20000) clearInterval(w);
      else if (p && p.st && p.st.s && p.pc.connectionState === 'connected') {
        clearInterval(w);
        stWatch(p.id, u + '-s', true);
      }
    }, 300);
});

/* #значок на сервере или группе слева: там говорят или показывают экран */
function svDrawLive() {
  $('svr')
    .querySelectorAll('.svi[data-svs]')
    .forEach(b => {
      const s = b.dataset.svs,
        L = svChs(s, 'v').flatMap(([c]) => svvIn(s, c)),
        k = !L.length ? '' : L.some(u => (u === SV.uid ? ME.scr : svvShow((SV.v[s] || {})[u]) === 's')) ? 'screen' : 'vol';
      if (k) b.insertAdjacentHTML('beforeend', `<em class="svlv">${ico(k)}</em>`);
    });
}

/* #участники группы видны сразу, если хватает места. Закрыли — в следующий раз не откроются */
const grPane = s => (gcIs(s) && innerWidth > 1100 && !libR('voxelify-grx', false) ? 'mem' : '');
function grPaneSave() {
  if (gcIs(SV.sid)) libW('voxelify-grx', SV.pane !== 'mem');
}

/* #быстрые реакции на сообщении: три последние ваши */
let RXQ = libR('voxelify-rxq', []);
const rxqL = () => [...new Set([...(Array.isArray(RXQ) ? RXQ : []), '👍', '❤️', '🔥'])].filter(x => SVRX.includes(x)).slice(0, 3);
function rxqAdd(e) {
  if (rxqL().includes(e)) return;
  RXQ = [e, ...rxqL()].slice(0, 3);
  libW('voxelify-rxq', RXQ);
}
const rxqHtml = a =>
  rxqL()
    .map(e => `<button class="g rxq" ${a}="q" data-e="${e}" aria-label="${esc(tr('Reaction'))} ${e}">${rxH(e)}</button>`)
    .join('');
/* кнопки у личного сообщения */
const dmAc = m =>
  `<span class="chac">${rxqHtml('data-chac')}<button class="g" data-chac="re" aria-label="${esc(tr('Reply'))}" title="${esc(tr('Reply'))}">${ico('reply')}</button>${dmCanEd(m) ? `<button class="g" data-chac="ed" aria-label="${esc(tr('Edit'))}" title="${esc(tr('Edit'))}">${ico('edit')}</button>` : ''}<button class="g" data-chac="more" aria-label="${esc(tr('More'))}" title="${esc(tr('More'))}">⋯</button></span>`;
$('chb2').addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-chac]');
    if (!b) return;
    e.stopPropagation();
    const row = b.closest('[data-mid]'),
      m = row && SOC.msgs.find(q => q.id === row.dataset.mid),
      r = b.getBoundingClientRect(),
      k = b.dataset.chac;
    if (!m) return;
    if (k === 'q') dmRx(m, b.dataset.e);
    else if (k === 'ed') dmEdStart(m);
    else if (k === 're') {
      dmReSet(m);
      $('chmsg').focus();
    } else dmMsgCtx(r.left, r.bottom, row);
  },
  true
);

/* #своя панель: имя, статус, микрофон, наушники, настройки. Одна и та же под каналами и под списком чатов */
function meBar(all) {
  const m = ME.mute || ME.deaf,
    b = (k, i, l, on) =>
      `<button class="g${on ? ' off' : ''}" data-sva="${k}" aria-label="${esc(tr(l))}" title="${esc(tr(l))}">${ico(i)}</button>`,
    /* стрелка: выбрать микрофон или наушники */
    ar = (k, l) => `<button class="g mear" data-sva="${k}" aria-label="${esc(tr(l))}" title="${esc(tr(l))}">${ico('chev')}</button>`;
  return (
    `${svDot(SV.uid)}<button data-sva="pres"><b>${esc(profName())}</b><small>${esc(tr(SVP[SV.st0 || 'on']))}</small></button>` +
    /* в голосовом канале эти кнопки уже есть строкой выше */
    (all || !SVV.ch
      ? b('mic', m ? 'micoff' : 'mic', m ? 'Turn on my microphone' : 'Turn off my microphone', m) +
        ar('dmic', 'Microphone') +
        b('head', ME.deaf ? 'headoff' : 'head', ME.deaf ? 'Unmute everyone for me' : 'Mute everyone for me', ME.deaf) +
        (earCan() ? ar('dear', 'Headphones') : '')
      : '') +
    b('vo', 'gear', 'Voice settings')
  );
}
$('chlst').insertAdjacentHTML('beforeend', '<div class="svme" id="chme"></div>');
function chMeDraw() {
  const B = $('chme');
  if (!SV.uid || $('chats').hidden) return;
  const h = meBar(true);
  if (B._h !== h) B.innerHTML = B._h = h;
}
/* нажатия на свою панель: k — что делает кнопка, b — она сама, чтобы меню открылось рядом */
function meBarAct(k, b) {
  if (k === 'mic') vxMuteTap();
  else if (k === 'head') vxDeafTap();
  else if (k === 'vo') voOpen();
  else if (k === 'dmic' || k === 'dear') return devMenu(k === 'dmic', b);
  else if (k === 'pres') return svPresMenu(b.getBoundingClientRect());
  svDraw();
}
$('chme').addEventListener('click', e => {
  const b = e.target.closest('[data-sva]');
  if (b) meBarAct(b.dataset.sva, b);
});
