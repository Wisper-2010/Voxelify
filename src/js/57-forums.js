/* ─── Форумы, медленный режим, бан с причиной, журнал, живой статус ─── */
/* #каналы-форумы: записи с заголовком, метками, обложкой и треком; порядок по новизне или активности, фильтр меток. Запись — обычное сообщение (первая строка — заголовок, дальше текст, ссылка на трек и #метки), поэтому работают поиск, закрепление и ветка, и старые версии её показывают */
const FOTAGS = ['#playlist', '#question', '#release', '#idea'],
  TAGRX = /(^|\s)#([\p{L}\p{N}_]{2,24})/gu;
const SVFO = {
  s: (() => {
    try {
      return localStorage.getItem('vx-fos') || 'act';
    } catch (e) {
      return 'act';
    }
  })(),
  t: '',
  c: ''
};
const foTags = t => [...new Set([...String(t || '').matchAll(TAGRX)].map(x => x[2].toLowerCase()))];
const foDef = () => FOTAGS.map(k => tr(k).replace(/^#/, '').toLowerCase());
function foChips() {
  const used = new Map();
  for (const m of SV.msgs || []) for (const t of foTags(m.text)) used.set(t, (used.get(t) || 0) + 1);
  return {
    used,
    list: [...new Set([...foDef(), ...[...used.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t)])].slice(0, 16)
  };
}
/* заголовок записи: первая строка без меток */
const foTitle = m => svFoTitle(m).replace(TAGRX, ' ').trim() || svFoTitle(m);
/* разобрать запись на части: заголовок, текст, ссылка на трек, метки. Собирает их обратно окно foNew */
function foParse(m) {
  const L = String(m.text || '').split('\n'),
    ti = L.shift() || '',
    tail = re => (L.length && re.test(L[L.length - 1].trim()) ? L.pop().trim() : ''),
    tg = tail(/^(#[\p{L}\p{N}_]{2,24}\s*)+$/u),
    tk = tail(/^https?:\/\/\S+$/);
  return { ti, body: L.join('\n').trim(), tk, tags: foTags(tg), all: foTags(m.text) };
}
function foDraw(L) {
  const top = L.scrollTop;
  SV.grow = false;
  if (SVFO.c !== SV.cid) {
    SVFO.c = SV.cid;
    SVFO.t = '';
    L._top = 0;
  } else L._top = top;
  const { used, list: chips } = foChips(),
    can = svWrite(SV.cid);
  let P = (SV.msgs || []).map(m => ({ m, tg: foTags(m.text) })).filter(x => !SVFO.t || x.tg.includes(SVFO.t));
  P.sort(
    (a, b) =>
      !!b.m.pin - !!a.m.pin ||
      (SVFO.s === 'new'
        ? (+b.m.at || 0) - (+a.m.at || 0)
        : Math.max(+b.m.tl || 0, +b.m.at || 0) - Math.max(+a.m.tl || 0, +a.m.at || 0))
  );
  const bar = `<div class="fobar">${can ? `<button type="button" class="fonew" data-fo="new">${ico('plus')}<span>${esc(tr('New post'))}</span></button>` : ''}<div class="fosort" role="tablist"><button type="button" role="tab" aria-selected="${SVFO.s === 'new'}" data-fo="s:new" class="${SVFO.s === 'new' ? 'on' : ''}">${esc(tr('Newest'))}</button><button type="button" role="tab" aria-selected="${SVFO.s === 'act'}" data-fo="s:act" class="${SVFO.s === 'act' ? 'on' : ''}">${esc(tr('Active'))}</button></div></div>
  <div class="fotags"><button type="button" data-fo="t:" class="${SVFO.t ? '' : 'on'}">${esc(tr('All'))}</button>${chips.map(t => `<button type="button" data-fo="t:${esc(t)}" class="${SVFO.t === t ? 'on' : ''}">#${esc(t)}${used.get(t) ? `<i>${used.get(t)}</i>` : ''}</button>`).join('')}</div>`;
  const posts = P.map(({ m, tg }) => {
    const u = svU(m.from),
      lines = splMask(m.text).split('\n'),
      title = foTitle(m),
      rest = lines
        .slice(1)
        .join(' ')
        .replace(/https?:\/\/\S+/g, ' ')
        .replace(TAGRX, ' ')
        .replace(/[*_~`|>]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 200),
      cov = m.img && /^data:image\/(jpeg|png|webp);base64,/.test(m.img) ? m.img : '',
      lk = lpUrl(m.text),
      last = Math.max(+m.tl || 0, +m.at || 0);
    return `<article class="svfo fopost${m.pin ? ' pin' : ''}" data-m="${esc(m.id)}"><button type="button" class="svfoc" data-svth="${esc(m.id)}"><span class="svfob"><span class="fomet">${svAv(m.from, 22)}<b>${esc(u.name || u.handle || '')}</b><small>${esc(hhmm(m.at))}</small></span><b class="fott">${m.pin ? ico('pin') : ''}${esc(title)}</b>${rest ? `<p>${esc(rest)}</p>` : ''}${tg.length ? `<span class="fotg">${tg.map(t => `<i>#${esc(t)}</i>`).join('')}</span>` : ''}</span>${cov ? `<span class="focv"><img src="${cov}" alt="" loading="lazy"></span>` : ''}</button>${lk ? lpCard(lk, false) : ''}<div class="fofoot"><span class="${+m.tn ? 'on' : ''}">${ico('chat')} ${+m.tn || 0}</span>${+m.tl ? `<small>${esc(tr('Active'))} · ${esc(hhmm(last))}</small>` : ''}</div><button class="g svfom" data-svm="more" aria-label="${esc(tr('More'))}">⋯</button></article>`;
  }).join('');
  L.innerHTML =
    bar +
    (posts || `<p class="hint chemp">${esc(tr('Nothing found'))}</p>`) +
    (SV.msgs.length >= SV.lim ? `<button class="tg svmore" data-sva="more">${esc(tr('Earlier messages'))}</button>` : '');
  L.scrollTop = L._top;
  L.querySelectorAll('.vxlp.ld').forEach(lpWatch);
}
document.addEventListener(
  'click',
  e => {
    const b = e.target.closest && e.target.closest('#svl [data-fo]');
    if (!b) return;
    e.stopPropagation();
    const v = b.dataset.fo;
    if (v === 'new') {
      foNew();
      return;
    }
    if (v.startsWith('s:')) {
      SVFO.s = v.slice(2);
      try {
        localStorage.setItem('vx-fos', SVFO.s);
      } catch (x) {}
      svMsgs();
      return;
    }
    if (v.startsWith('t:')) {
      SVFO.t = v.slice(2);
      svMsgs();
    }
  },
  true
);
/* Новая запись: заголовок, текст, метки, обложка и ссылка на трек. С ed — правка своей записи (обложка остаётся прежней) */
function foNew(ed) {
  if (!SV.cid || !svWrite(SV.cid)) return;
  const wait = ed ? 0 : svSlowLeft();
  if (wait > 0) {
    toast(trf('Slow mode: wait {t}', { t: svSlT(wait) }));
    return;
  }
  const P = ed ? foParse(ed) : null,
    T = new Set(P ? P.tags : SVFO.t ? [SVFO.t] : []);
  let cov = '';
  const { list } = foChips();
  vxq2Open(
    ed ? 'Edit' : 'New post',
    `<div class="fonw"><input id="fot" class="num txt" maxlength="120" placeholder="${esc(tr('Title'))}" aria-label="${esc(tr('Title'))}"><textarea id="fob" class="num txt" rows="4" maxlength="1500" placeholder="${esc(tr('Text'))}" aria-label="${esc(tr('Text'))}"></textarea>
  <h4 class="grh">${esc(tr('Tags'))}<small id="fotn"></small></h4><div class="fotags fopick" id="fopk"></div>
  <div class="foat">${ed ? '' : `<button type="button" class="focvb" id="focvb" aria-label="${esc(tr('Cover'))}">${ico('image')}<span>${esc(tr('Cover'))}</span></button><input type="file" id="focf" accept="image/*" hidden>`}<input id="fotk" class="num txt" maxlength="500" inputmode="url" placeholder="${esc(tr('Track link'))}" aria-label="${esc(tr('Track link'))}"></div>
  <div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Cancel'))}</button><button id="fopub">${esc(tr(ed ? 'Save' : 'Publish'))}</button></div></div>`,
    true
  );
  if (P) {
    $('fot').value = P.ti;
    $('fob').value = P.body;
    $('fotk').value = P.tk;
  }
  const B = $('vxq2b'),
    pk = () => {
      const all = [...new Set([...list, ...T])];
      $('fopk').innerHTML =
        all
          .map(
            t =>
              `<button type="button" data-ft="${esc(t)}" class="${T.has(t) ? 'on' : ''}" aria-pressed="${T.has(t)}">#${esc(t)}</button>`
          )
          .join('') + `<input id="foct" class="num txt" maxlength="25" placeholder="#" aria-label="${esc(tr('Tags'))}">`;
      $('fotn').textContent = T.size + '/5';
    };
  pk();
  const addTag = v => {
    v = String(v || '')
      .toLowerCase()
      .replace(/^#+/, '')
      .replace(/[^\p{L}\p{N}_]/gu, '')
      .slice(0, 24);
    if (v.length < 2) return;
    if (!T.has(v) && T.size >= 5) {
      toast('5/5');
      return;
    }
    T.add(v);
    pk();
    const i = $('foct');
    if (i) i.focus();
  };
  B.onclick = async e => {
    let x;
    if ((x = e.target.closest('[data-ft]'))) {
      const t = x.dataset.ft;
      if (T.has(t)) T.delete(t);
      else if (T.size < 5) T.add(t);
      pk();
      return;
    }
    if (e.target.closest('#focvb')) {
      $('focf').click();
      return;
    }
    if (!e.target.closest('#fopub')) return;
    const ti = $('fot').value.replace(/\s+/g, ' ').trim(),
      bo = $('fob').value.trim(),
      tk = $('fotk').value.trim();
    if (!ti) {
      $('fot').focus();
      return;
    }
    if (tk && !/^https?:\/\/\S+$/.test(tk)) {
      $('fotk').focus();
      return;
    }
    const extra = $('foct') && $('foct').value;
    if (extra) addTag(extra);
    /* если не помещается, укорачиваем текст, а не метки */
    const end = [tk, [...T].map(t => '#' + t).join(' ')].filter(Boolean).join('\n'),
      text = [ti, bo.slice(0, Math.max(0, 1998 - ti.length - end.length)), end].filter(Boolean).join('\n'),
      btn = $('fopub');
    btn.disabled = true;
    SV.re = null;
    try {
      if (ed) {
        if (await svEditSave(ed, text)) vxHide('vxq2');
      } else if (await svSend({ text, ...(cov ? { img: cov } : {}) })) {
        vxHide('vxq2');
        SVFO.s = 'new';
        svMsgs();
      }
    } finally {
      btn.disabled = false;
    }
  };
  B.onkeydown = e => {
    if (e.target.id === 'foct' && (e.key === 'Enter' || e.key === ',' || e.key === ' ')) {
      e.preventDefault();
      addTag(e.target.value);
    }
  };
  B.onchange = async e => {
    if (e.target.id !== 'focf') return;
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const im = await imgShrink(f, 1280, 560000);
    if (!im) {
      toast(tr('This picture can’t be sent'));
      return;
    }
    cov = im;
    $('focvb').innerHTML = `<img src="${im}" alt="">`;
    $('focvb').classList.add('on');
  };
  setTimeout(() => $('fot').focus(), 60);
}

/* #медленный режим: неоновое кольцо с секундами прямо в поле ввода */
function svSlChip() {
  clearInterval(SV.slc);
  const t = $('svt'),
    old = $('svslc');
  const sl = SV.sid && SV.cid ? svSlow() : 0;
  if (!t || !sl) {
    if (old) old.remove();
    return;
  }
  let c = old;
  if (!c) {
    t.insertAdjacentHTML(
      'afterend',
      '<span id="svslc" aria-live="polite"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/><circle class="v" cx="18" cy="18" r="15"/></svg><b></b></span>'
    );
    c = $('svslc');
  }
  const k = SV.sid + '/' + SV.cid,
    f = () => {
      const left = svSlWait(sl, k, SV.msgs),
        n = Math.ceil(left);
      c.classList.toggle('on', left > 0);
      c.querySelector('b').textContent = !n ? '' : n < 60 ? n : svSlT(n);
      c.querySelector('.v').style.strokeDashoffset = String(94.25 * (1 - left / sl));
      c.title = n ? trf('Slow mode: wait {t}', { t: svSlT(n) }) : trf('Message · slow mode: {t}', { t: svSlN(sl) });
      if (left <= 0) clearInterval(SV.slc);
    };
  f();
  SV.slc = setInterval(f, 250);
}
/* #бан с причиной; причина и дата видны в списке забаненных */
function svBanAsk(s, u) {
  const n = svU(u).name || '?';
  vxq2Open(
    'Ban',
    `<p class="svbnq">${ico('warn', 'wn')} ${esc(tr('Ban this person on the server?'))} <b>${esc(n)}</b></p><input id="svbr" class="num txt" maxlength="200" placeholder="${esc(tr('Reason'))}" aria-label="${esc(tr('Reason'))}"><div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Cancel'))}</button><button id="svbok" class="danger">${esc(tr('Ban'))}</button></div>`
  );
  setTimeout(() => $('svbr') && $('svbr').focus(), 60);
  const go = async () => {
    const x = $('svbr').value.replace(/\s+/g, ' ').trim().slice(0, 200),
      b = $('svbok');
    b.disabled = true;
    try {
      const B = FB.db.batch();
      B.set(svRef(s).collection('ban').doc(u), { by: SV.uid, at: Date.now(), ...(x ? { x } : {}) });
      B.delete(svRef(s).collection('mem').doc(u));
      await B.commit();
      svLog('ban', u, x);
      vxHide('vxq2');
      toast(tr('Banned'));
    } catch (e) {
      svErr(e);
      b.disabled = false;
    }
  };
  $('vxq2b').onclick = e => {
    if (e.target.closest('#svbok')) go();
  };
  $('vxq2b').onkeydown = e => {
    if (e.target.id === 'svbr' && e.key === 'Enter') {
      e.preventDefault();
      go();
    }
  };
}
/* #список забаненных: в настройках сервера (id — место) и отдельным окном для тех, кто может выгонять, но не менять настройки */
async function svBansDraw(id) {
  const s = SV.sid;
  try {
    const q = await svRef(s).collection('ban').limit(100).get(),
      L = await Promise.all(q.docs.map(async x => [x.id, (await userGet(x.id)) || {}, x.data() || {}]));
    if ($(id) && SV.sid === s)
      $(id).innerHTML =
        L.sort((a, b) => (+b[2].at || 0) - (+a[2].at || 0))
          .map(
            ([u, x, d]) =>
              `<div class="rprow svbnr"><span><b>${esc(x.name || u)}</b><small>${d.x ? esc(d.x) + ' · ' : ''}${d.at ? esc(hhmm(d.at)) : ''}</small></span><button class="tg" data-ss="ub" data-u="${esc(u)}">${esc(tr('Unban'))}</button></div>`
          )
          .join('') || `<p class="hint">${esc(tr('Nothing found'))}</p>`;
  } catch (e) {
    if ($(id)) $(id).innerHTML = `<p class="hint">${esc(tr('Not allowed.'))}</p>`;
  }
}
function svBansOpen() {
  vxq2Open('Banned people', '<div id="svbl"><div class="tgwait"><span class="spin"></span></div></div>');
  $('vxq2b').onclick = e => {
    const b = e.target.closest('[data-ss="ub"]');
    if (b) svUnban(b.dataset.u, 'svbl');
  };
  svBansDraw('svbl');
}
/* разбанить и обновить список */
async function svUnban(u, id) {
  try {
    await svRef(SV.sid).collection('ban').doc(u).delete();
    svLog('unban', u);
    svBansDraw(id);
  } catch (e) {
    svErr(e);
  }
}
/* удалить сообщения канала разом; запись в журнале одна */
async function svWipe(s, c, ids) {
  try {
    const B = FB.db.batch();
    for (const id of ids) B.delete(svMRef(id, s, c));
    await B.commit();
    svLog('purge', String(ids.length), '#' + ((svD(s).ch || {})[c] || {}).n);
    toast(trf('Deleted: {n}', { n: ids.length }));
    return true;
  } catch (e) {
    svErr(e);
    return false;
  }
}
/* #очистить канал: сколько последних сообщений и чьи */
function svClear(c) {
  const s = SV.sid,
    who = Object.keys(SV.mem[s] || {})
      .map(u => [u, svU(u).name || svU(u).handle || '?'])
      .sort((a, b) => a[1].localeCompare(b[1]))
      .slice(0, 300);
  let n = 25;
  vxq2Open(
    'Clear messages',
    `<p class="svbnq">#${esc(((svD(s).ch || {})[c] || {}).n || '')}</p><div class="fld"><span>${esc(tr('How many'))}</span><div class="rb wrap" id="svcln">${[10, 25, 50, 100].map(v => `<button type="button" class="tg${v === n ? ' on' : ''}" data-n="${v}">${v}</button>`).join('')}</div></div><label class="fld"><span>${esc(tr('Author'))}</span><select id="svclu" class="num txt"><option value="">${esc(tr('Everyone'))}</option>${who.map(([u, l]) => `<option value="${esc(u)}">${esc(l)}</option>`).join('')}</select></label><div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Cancel'))}</button><button id="svclk" class="danger">${esc(tr('Delete'))}</button></div>`
  );
  $('vxq2b').onclick = async e => {
    const t = e.target.closest('[data-n]');
    if (t) {
      n = +t.dataset.n;
      $('svcln')
        .querySelectorAll('.tg')
        .forEach(b => b.classList.toggle('on', b === t));
      return;
    }
    const k = e.target.closest('#svclk');
    if (!k) return;
    const u = $('svclu').value;
    k.disabled = true;
    try {
      /* сообщения одного человека ищем среди двухсот последних */
      const q = await svRef(s)
          .collection('c')
          .doc(c)
          .collection('m')
          .orderBy('at', 'desc')
          .limit(u ? 200 : n)
          .get(),
        ids = q.docs
          .filter(d => !u || d.data().from === u)
          .slice(0, n)
          .map(d => d.id);
      if (!ids.length) toast(tr('Nothing found'));
      else if (await svWipe(s, c, ids)) return vxHide('vxq2');
    } catch (x) {
      svErr(x);
    }
    k.disabled = false;
  };
}
/* от выбранного сообщения до самого нового */
async function svPurge(id) {
  const s = SV.sid,
    c = SV.cid,
    m = SV.msgs.find(x => x.id === id);
  if (!m || !svCan('msg')) return;
  const L = SV.msgs.filter(x => +x.at >= +m.at).slice(-100);
  if (!L.length) return;
  ask(
    trf('Delete {n} messages, from this one to the newest?', { n: L.length }),
    () =>
      svWipe(
        s,
        c,
        L.map(x => x.id)
      ),
    'Delete',
    true
  );
}
/* #журнал действий: фильтр по видам */
const LOGF = [
    ['', 'All'],
    ['m', 'Messages'],
    ['u', 'Members'],
    ['c', 'Channels and settings']
  ],
  LOGG = {
    del: 'm',
    purge: 'm',
    pin: 'm',
    amod: 'm',
    kick: 'u',
    ban: 'u',
    unban: 'u',
    timeout: 'u',
    untime: 'u',
    roles: 'u',
    vdc: 'u',
    channel: 'c',
    chadd: 'c',
    chdel: 'c',
    radd: 'c',
    rdel: 'c',
    settings: 'c',
    webhook: 'c',
    hked: 'c',
    hkdel: 'c',
    sticker: 'c',
    skdel: 'c',
    event: 'c'
  };
let LOGK = '';
function svLogF() {
  const B = $('svlogl');
  if (!B || !B.querySelector('.svlog')) return;
  if (!$('svlogf'))
    B.insertAdjacentHTML(
      'beforebegin',
      `<div class="fotags" id="svlogf">${LOGF.map(([k, l]) => `<button type="button" data-lf="${k}">${esc(tr(l))}</button>`).join('')}</div>`
    );
  $('svlogf')
    .querySelectorAll('[data-lf]')
    .forEach(b => b.classList.toggle('on', b.dataset.lf === LOGK));
  let n = 0;
  B.querySelectorAll('.svlog').forEach(r => {
    const on = !LOGK || LOGG[r.dataset.a] === LOGK;
    r.hidden = !on;
    n += on;
  });
  let e = B.querySelector('.svlogn');
  if (!n) {
    if (!e) B.insertAdjacentHTML('beforeend', `<p class="hint chemp svlogn">${esc(tr('Nothing found'))}</p>`);
  } else if (e) e.remove();
}
$('svp').addEventListener(
  'click',
  e => {
    const b = e.target.closest('#svlogf [data-lf]');
    if (!b) return;
    e.stopPropagation();
    LOGK = b.dataset.lf;
    svLogF();
  },
  true
);

/* #живой статус: эмодзи, текст, когда исчезнет сам и как вас видно (в сети, не беспокоить, невидимка) */
const STEMO = [
  ...['🎧', '🎵', '🎶', '🎸', '🎹', '🥁', '🎤', '💿'], // музыка
  ...['😀', '😂', '😎', '🥰', '🥳', '🤩', '🤔', '😴', '😭', '😡', '🤯', '🤒'], // настроение
  ...['🎮', '📚', '💼', '🏃', '🚗', '✈️', '🏠', '💤'], // чем занят
  ...['🔥', '✨', '💜', '⚡', '🌙', '🌈', '🌸', '❄️', '🎄', '🎉', '👑', '🚀'], // просто красивые
  ...['☕', '🍕', '🍿', '🐱', '🐶', '🦊', '👾', '💀']
];
const STCLR = [
  ['0', 'Don’t clear'],
  ['30', '30 minutes'],
  ['60', '1 hour'],
  ['240', '4 hours'],
  ['d', 'Today']
];
const stExp = k => {
  if (k === 'd') {
    const t = new Date();
    t.setHours(23, 59, 59, 999);
    return +t;
  }
  return +k ? Date.now() + +k * 60000 : 0;
};
/* действует ли ещё статус */
const stLive = p => !!p && (!+p.stx || +p.stx > Date.now());
/* отправить статус в облако */
function stPush() {
  const a = accCur();
  if (!a || !a.google || !FB) return;
  FB.db
    .collection('users')
    .doc(a.google.uid)
    .set(
      { status: String(prof.status || '').slice(0, 60), ste: String(prof.ste || '').slice(0, 8), stx: +prof.stx || 0 },
      { merge: true }
    )
    .catch(() => {});
}
function stCheck() {
  if (+prof.stx && +prof.stx <= Date.now()) {
    prof.status = '';
    prof.ste = '';
    prof.stx = 0;
    prof.stc = '0';
    profSave();
    stPush();
    if (!$('prof').hidden) profDraw();
  }
}
setInterval(stCheck, 30000);
setTimeout(stCheck, 3000);
{
  const i = $('pfstat');
  if (i) {
    const L = i.closest('label') || i.parentNode;
    i.insertAdjacentHTML('beforebegin', '<span class="pfstw"><button type="button" class="g" id="pfste"></button></span>');
    const w = L.querySelector('.pfstw');
    w.appendChild(i);
    L.insertAdjacentHTML(
      'afterend',
      `<div class="gric" id="pfstel" hidden></div><div class="fld"><span>${esc(tr('Clear after'))}</span><div class="rb wrap" id="pfstx"></div></div><div class="fld"><span>${esc(tr('Show me as'))}</span><div class="rb wrap" id="pfpres"></div></div>`
    );
  }
}
function stEdUI() {
  const b = $('pfste');
  if (!b) return;
  ['pfstx', 'pfpres'].forEach(id => {
    const f = $(id) && $(id).closest('.fld');
    if (f) f.dataset.psg = 'me';
  });
  b.innerHTML = prof.ste ? esc(prof.ste) : ico('smile');
  b.setAttribute('aria-label', tr('Emoji'));
  b.title = tr('Emoji');
  const L = $('pfstel');
  if (!L.firstChild)
    L.innerHTML =
      STEMO.map(e => `<button type="button" data-ste="${e}">${e}</button>`).join('') +
      `<button type="button" data-ste="" aria-label="${esc(tr('Remove'))}">${ico('x')}</button>`;
  L.querySelectorAll('[data-ste]').forEach(x => x.classList.toggle('on', !!x.dataset.ste && x.dataset.ste === prof.ste));
  const k = prof.stc || '0',
    left = +prof.stx > Date.now() ? prof.stx : 0;
  $('pfstx').innerHTML = STCLR.map(
    ([v, l]) =>
      `<button class="tg${k === v ? ' on' : ''}" data-stx="${v}">${esc(tr(l))}${k === v && left ? ` <small>${esc(hhmm(left))}</small>` : ''}</button>`
  ).join('');
  $('pfpres').innerHTML = Object.entries(SVP)
    .map(
      ([v, l]) =>
        `<button class="tg${SV.st0 === v ? ' on' : ''}" data-pres="${v}"><i class="svdot ${v}"><i></i></i>${esc(tr(l))}</button>`
    )
    .join('');
}
const stTouch = () => {
  prof.stx = prof.status || prof.ste ? stExp(prof.stc || '0') : 0;
  profSave();
  stPush();
  profDraw();
};
$('prof').addEventListener(
  'click',
  e => {
    const t = e.target.closest('#pfste,[data-ste],[data-stx],[data-pres]');
    if (!t) return;
    e.stopPropagation();
    if (t.id === 'pfste') {
      $('pfstel').hidden = !$('pfstel').hidden;
      return;
    }
    if (t.dataset.ste != null) {
      prof.ste = t.dataset.ste;
      $('pfstel').hidden = true;
      stTouch();
      return;
    }
    if (t.dataset.stx != null) {
      prof.stc = t.dataset.stx;
      stTouch();
      return;
    }
    svSetSt(t.dataset.pres);
    stEdUI();
  },
  true
);
$('prof').addEventListener('change', e => {
  if (e.target.id === 'pfstat') setTimeout(stTouch, 0);
});

/* #чужой профиль: в сети, отошёл или не беспокоить; невидимку и ушедших не показываем */
async function pubPres() {
  const u = pubUid,
    h = $('pubb').querySelector('.pch');
  if (!h || !FB || !u || u === myUid() || !myUid()) return;
  try {
    const d = await FB.db.collection('pres').doc(u).get(),
      p = d.exists ? d.data() : null;
    if (!p || !h.isConnected || p.st === 'off' || !SVP[p.st] || Date.now() - (+p.at || 0) > 600000) return;
    h.insertAdjacentHTML('afterend', `<p class="pcpres"><i class="svdot ${p.st}"><i></i></i>${esc(tr(SVP[p.st]))}</p>`);
  } catch (e) {}
}
/* #чужой профиль: общие серверы и друзья */
const MUT = { u: '', t: 'sv', sv: null, fr: null };
async function muLoad(uid) {
  MUT.u = uid;
  MUT.sv = null;
  MUT.fr = null;
  muDraw();
  const me = myUid();
  if (!me || !FB) return;
  try {
    let my = SV.my && SV.my.length ? SV.my : null;
    if (!my) {
      const d = await FB.db.collection('mysv').doc(me).get();
      my = d.exists && Array.isArray(d.data().l) ? d.data().l.slice(0, 50) : [];
    }
    const out = [];
    await Promise.all(
      my.map(async s => {
        try {
          let inS = SV.mem[s] ? !!SV.mem[s][uid] : (await svRef(s).collection('mem').doc(uid).get()).exists;
          if (!inS) return;
          let d = SV.d[s];
          if (!d) {
            const x = await svRef(s).get();
            d = x.exists ? x.data() : null;
          }
          if (d) out.push([s, d]);
        } catch (e) {}
      })
    );
    if (MUT.u === uid) {
      MUT.sv = out.sort((a, b) => String(a[1].n).localeCompare(String(b[1].n)));
      muDraw();
    }
  } catch (e) {
    if (MUT.u === uid) {
      MUT.sv = [];
      muDraw();
    }
  }
  /* список друзей мог ещё не прийти: ждём до четырёх секунд */
  if (SOC.uid !== me) socStart();
  for (let i = 0; i < 20 && !SOC.ready; i++) await new Promise(r => setTimeout(r, 200));
  if (MUT.u !== uid) return;
  const fr = Object.entries(SOC.fr)
      .filter(([, f]) => f.st === 'ok')
      .map(([id]) => pairOther(id, me))
      .filter(x => x && x !== uid)
      .slice(0, 80),
    both = [];
  for (let i = 0; i < fr.length; i += 10)
    await Promise.all(
      fr.slice(i, i + 10).map(async x => {
        try {
          const d = await FB.db.collection('fr').doc(pairId(x, uid)).get();
          if (d.exists && d.data().st === 'ok') both.push([x, (await userGet(x)) || {}]);
        } catch (e) {}
      })
    );
  if (MUT.u === uid) {
    MUT.fr = both;
    muDraw();
  }
}
function muDraw() {
  const B = $('pubmu');
  if (!B) return;
  const n = k => (MUT[k] ? ` <i>${MUT[k].length}</i>` : ''),
    L = MUT[MUT.t];
  B.innerHTML = `<div class="fosort pubmut" role="tablist"><button type="button" role="tab" data-mut="sv" class="${MUT.t === 'sv' ? 'on' : ''}" aria-selected="${MUT.t === 'sv'}">${esc(tr('Servers in common'))}${n('sv')}</button><button type="button" role="tab" data-mut="fr" class="${MUT.t === 'fr' ? 'on' : ''}" aria-selected="${MUT.t === 'fr'}">${esc(tr('Friends in common'))}${n('fr')}</button></div>
 <div class="pubmul">${L == null ? '<div class="tgwait"><span class="spin"></span></div>' : L.length ? L.map(([id, d]) => (MUT.t === 'sv' ? `<button type="button" class="pubmur" data-mus="${esc(id)}"><span class="svpic">${svPic(d, 30)}</span><b>${esc(d.n || '?')}</b></button>` : `<button type="button" class="pubmur" data-muf="${esc(id)}">${avHtml({ name: d.name || d.handle, col: d.col, av: d.av }, 30)}<b>${esc(d.name || d.handle || '?')}</b>${d.handle ? `<small>@${esc(d.handle)}</small>` : ''}</button>`)).join('') : `<p class="hint chemp">${esc(tr('Nothing found'))}</p>`}</div>`;
}
/* «Общие серверы» и «Общие друзья» в чужом профиле */
function pubMutual() {
  const me = myUid();
  if (!me || !pubUid || pubUid === me || !fbOn()) return;
  $('pubb').insertAdjacentHTML('beforeend', '<div id="pubmu"></div>');
  if (MUT.u !== pubUid) muLoad(pubUid);
  else muDraw();
}
$('pub').addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-mut],[data-mus],[data-muf]');
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.mut) {
      MUT.t = b.dataset.mut;
      muDraw();
    } else if (b.dataset.mus) {
      hideAnim($('pub'));
      svOpen(b.dataset.mus);
    } else {
      MUT.u = '';
      pubOpen(b.dataset.muf);
    }
  },
  true
);
