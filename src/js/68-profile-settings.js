/* ─── Настройки в профиле: страницы, список разделов, вопрос о музыке ─── */
/* ================= #Настройки в профиле ================= */
/* Страница: ключ: [значок, название, какие поля на ней стоят, для кого]. Поля лежат в index.html (#setsrc) или их добавляют другие файлы;
   при запуске stBuild раскладывает их по страницам. Чтобы добавить настройку, допишите её селектор в нужную строку. 'in' — страница только для вошедших */
const STP = {
  acc: ['user', 'Account', ['#psacc', '#pslf', '#pslmf', '#cbkf'], 'in'],
  priv: ['lock', 'Privacy', ['#psl', '#psb', '#blkbt', 'a[href="privacy.html"]']],
  ntf: ['bell', 'Notifications and sounds', ['#setnt', '[data-k="ui"]']],
  bdg: ['award', 'Badges', ['#pbdg'], 'in'],
  bg: [
    'image',
    'Background',
    [
      '#vwseg',
      '#vwafld',
      '#vwadj',
      '#cbgo',
      '#fvfld',
      '#fbfld',
      '[data-k="winter"]',
      '[data-k="bgtpl"]',
      '#vbfld',
      '#bgsfld',
      '#dnfld',
      '#bgpick'
    ]
  ],
  col: [
    'palette',
    'Colors',
    [
      '#sttog',
      '#stbox',
      '.stcode',
      '#sw',
      '#neonck',
      '#lnsw',
      '#uisw',
      '#bgsw',
      '#glow',
      '[data-k="lshim"]',
      '[data-k="lico"]',
      '[data-k="lname"]',
      '[data-k="theme"]'
    ]
  ],
  ui: [
    'sliders',
    'Interface',
    [
      '[data-k="uisz"]',
      '[data-k="skin"]',
      '[data-k="font"]',
      '[data-k="dens"]',
      '[data-k="pstyle"]',
      '[data-k="bshape"]',
      '[data-k="bsize"]',
      '[data-k="bplay"]',
      '#bshow',
      '#hshow'
    ]
  ],
  cov: ['disc', 'Covers and visualizer', ['[data-k="cube"]', '[data-k="cstyle"]', '[data-k="viz"]']],
  cur: ['spark', 'Cursor and touches', ['[data-k="cur"]', '#csize', '#cfx', '#dmtog', '#dmstog']],
  snd: ['vol', 'Sound', ['#boost', '#bass', '#treble']],
  pow: ['battery', 'Battery saver', ['[data-k="saver"]']],
  data: ['folder', 'Data and memory', ['#genb', '#stats', '#bexp']],
  lang: ['globe', 'Language', ['[data-k="lang"]']],
  app: ['r_dev', 'App', ['#appfld', '#deskfld']]
};
/* Список разделов на главной профиля, по группам. Кроме страниц тут действия: редактор профиля, голос, мои устройства */
const STG = [
  ['me', 'acc', 'priv', 'ntf', 'bdg'],
  ['bg', 'col', 'ui', 'cov', 'cur'],
  ['snd', 'vo', 'pow'],
  ['dev', 'data', 'lang', 'app']
];
const STX = {
  me: ['edit', 'My profile', null, 'in'],
  vo: ['mic', 'Microphone and calls', null],
  dev: ['devices', 'My devices', null, 'in']
};
/* страницы, где у играющей песни может быть свой вид */
const STLOOK = ['bg', 'col', 'ui', 'cov', 'cur'];
/* какая страница открыта; '' — главная профиля */
var stPg = '';
/* что человек ответил на вопрос о музыке перед созданием профиля; null — ещё не спрашивали */
var lnAns = null;

/* переключатель «вкл / выкл» вместо кнопки: сама кнопка та же, меняется только вид */
function stSwitches() {
  for (const q of ['#psl', '#psb', '#dlogin', '#bshow .tg', '#hshow .tg', '#cfx .tg', '#dmtog', '#dmstog'])
    document.querySelectorAll('#pset ' + q).forEach(b => b.classList.add('stsw'));
}
/* разложить поля по страницам. Всё, что не названо в STP, попадает в «Интерфейс» или «Приложение», чтобы ничего не потерялось */
function stBuild() {
  const P = $('pset'),
    old = [...P.children],
    pg = {};
  for (const k in STP) {
    const d = (pg[k] = document.createElement('div'));
    d.className = 'stpg';
    d.dataset.p = k;
    d.hidden = true;
    P.append(d);
  }
  for (const k in STP)
    for (const q of STP[k][2]) {
      const e = document.querySelector(q);
      if (!e) continue;
      const f = e.matches('.fld,#vwadj,#sttog,#stbox,.stcode') ? e : e.closest('.fld') || e;
      if (f.parentElement !== pg[k]) pg[k].append(f);
    }
  const rest = (box, k) => box && [...box.children].forEach(f => !f.matches('.sgh:not(.stt)') && pg[k].append(f));
  rest($('plook'), 'ui');
  rest($('pgen'), 'app');
  /* удаление профиля и всех данных — в самом низу страниц */
  const dl = $('psdel').closest('.fld');
  pg.acc.insertAdjacentHTML(
    'beforeend',
    `<div class="stgr">${stRow('switch', 'users', 'Switch account')}${stRow('out', 'x', 'Sign out')}</div>`
  );
  pg.acc.append(dl);
  pg.snd.insertAdjacentHTML('beforeend', `<div class="stgr">${stRow('eq', 'sliders', 'Equalizer and effects')}</div>`);
  /* удаление данных отдельно от списка заблокированных */
  const del = document.createElement('div');
  del.className = 'fld';
  del.innerHTML = `<span>${esc(tr('Delete'))}</span><div class="rb wrap"></div>`;
  del.lastChild.append($('delhist'), $('delall'));
  pg.data.append(del);
  old.forEach(x => !x.classList.contains('stpg') && !x.childElementCount && x.remove());
  $('setsrc').remove();
  $('pmain').insertAdjacentHTML('beforebegin', '<div id="pstl"></div>');
  $('pctl').innerHTML =
    '<div id="micear"></div>' + kbHtml() + `<div class="stgr">${stRow('keys', 'r_help', 'Keyboard shortcuts')}</div>`;
  stSwitches();
}
/* строка раздела: значок, название, справа то, что стоит сейчас */
function stRow(k, ic, n, v) {
  return `<button class="strow" data-st="${k}"><span class="sti">${ico(ic)}</span><b>${esc(tr(n))}</b>${v || ''}</button>`;
}
/* что показать справа от названия раздела */
function stVal(k) {
  const on = q => {
      const b = document.querySelector('#pset ' + q + ' .on');
      return b ? b.textContent.trim() : '';
    },
    t =
      k === 'acc' && prof.handle
        ? '@' + prof.handle
        : k === 'lang'
          ? LNGN[cfg.lang]
          : k === 'bg'
            ? on('#vwseg')
            : k === 'pow'
              ? on('[data-k="saver"]')
              : '';
  return k === 'col' ? '<i class="stc"></i>' : t ? `<em>${esc(t)}</em>` : '';
}
/* главная профиля: список разделов. Стоит под карточкой, а без входа — под кнопками входа */
function stDraw(root) {
  const B = $('pstl'),
    L = loggedIn();
  $('pstund').hidden = !(stPg && STLOOK.concat('snd', 'pow').includes(stPg));
  B.hidden = !root;
  if (root) {
    const at = L ? $('ppins') || $('pcard') : $('pacc');
    if (B.previousElementSibling !== at) at.after(B);
    B.innerHTML = STG.map(
      g =>
        `<div class="stgr">${g
          .map(k => [k, STP[k] || STX[k]])
          .filter(([, x]) => L || x[3] !== 'in')
          .map(([k, x]) => stRow(k, x[0], x[1], stVal(k)))
          .join('')}</div>`
    ).join('');
  }
  document.querySelectorAll('#pset .stpg').forEach(p => (p.hidden = p.dataset.p !== stPg));
  /* без входа эти выключатели ни на что не влияют */
  for (const id of ['psl', 'psb']) $(id).closest('.fld').hidden = !L;
}
/* открыть страницу настроек; '' — главная профиля */
function stOpen(k) {
  accView = '';
  profEd = k === 'me' && loggedIn();
  stPg = STP[k] && (loggedIn() || STP[k][3] !== 'in') ? k : '';
  if (stPg) {
    setEdit();
    if (STLOOK.includes(k)) document.querySelector(`.stpg[data-p="${k}"]`).prepend($('scopefld'));
  } else setDone();
  profDraw();
  $('profb').scrollTop = 0;
  if ($('prof').hidden || $('prof').classList.contains('out')) showAnim($('prof'));
}
stBuild();

document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.strow');
  if (!b) return;
  const k = b.dataset.st;
  if (k === 'vo') voOpen();
  else if (k === 'dev') devsOpen();
  else if (k === 'eq') $('eqb').click();
  else if (k === 'keys') keysOpen();
  else if (k === 'dmic' || k === 'dear') devMenu(k === 'dmic', b);
  else if (k === 'out') ask('Sign out of this profile?', () => accOut(), 'Sign out');
  else if (k === 'switch') {
    stPg = '';
    setDone();
    accView = 'switch';
    profDraw();
  } else stOpen(k);
});
/* стрелка «назад»: со страницы, из редактора или из окна входа — на главную профиля */
$('pstbk').onclick = () => {
  const b = !stPg && ($('pcback') || $('paback'));
  if (accView && b) b.click();
  else stOpen('');
};
/* окно закрыли любым способом: правка заканчивается и сохраняется */
new MutationObserver(() => {
  if (!$('prof').hidden) return;
  stPg = '';
  setDone();
}).observe($('prof'), { attributes: true, attributeFilter: ['hidden'] });

/* #вопрос перед созданием профиля: показывать ли другим, что играет. Потом меняется в «Конфиденциальности» */
function lnAskHtml() {
  return `<div class="acch lnask"><span class="accic">${ico('note')}</span><h3>${esc(tr('Show the music you listen to?'))}</h3><p>${esc(
    tr('People will see the song on your profile and can play it too. You can change this in Privacy.')
  )}</p></div><div class="set-actions"><button class="cancel" data-lna="0">${esc(tr('Don’t show'))}</button><button data-lna="1">${esc(tr('Yes, show'))}</button></div>`;
}
