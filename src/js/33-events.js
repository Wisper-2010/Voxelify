/* ─── События, журнал, автомодерация, группы, приглашения ─── */
/* ================= #События, журнал действий, автомодерация, группы, плейлист сервера, подключение к чужой музыке ================= */
/* #журнал действий: что делали модераторы */
function svLog(a, t, x) {
  const s = SV.sid;
  if (!s || !FB) return;
  svRef(s)
    .collection('log')
    .add({ by: SV.uid, a, t: t || '', x: String(x || '').slice(0, 200), at: Date.now() })
    .catch(() => {});
}
const LOGA = {
  kick: 'kicked {t}',
  ban: 'banned {t}',
  vdc: 'disconnected {t} from voice',
  del: 'deleted a message of {t}',
  pin: 'pinned or unpinned a message',
  roles: 'changed the roles of {t}',
  settings: 'changed the server settings',
  channel: 'changed a channel',
  chadd: 'added a channel',
  chdel: 'deleted a channel',
  radd: 'added a role',
  rdel: 'deleted a role',
  event: 'created an event',
  amod: 'auto-moderation stopped a message of {t}',
  unban: 'unbanned {t}',
  timeout: 'put {t} in a timeout',
  untime: 'removed the timeout of {t}',
  purge: 'deleted {t} messages at once',
  webhook: 'created a webhook',
  hked: 'changed a webhook',
  hkdel: 'deleted a webhook',
  sticker: 'added a sticker',
  skdel: 'removed a sticker'
};
/* поля сервера и канала словами: журнал хранит короткие имена */
const LOGN = {
  ch: 'Channels',
  chp: 'Only these roles see it',
  cho: 'Only these roles write',
  cats: 'Categories',
  roles: 'Roles',
  P: 'Role rights',
  n: 'Name',
  ic: 'Picture',
  rules: 'Server rules',
  rq: 'Server rules',
  ds: 'About the server',
  emo: 'Emoji',
  am: 'Auto-moderation',
  pub: 'Public server',
  lk: 'Server look',
  mu: 'Music',
  wel: 'Greeting',
  welc: 'Greeting',
  onb: 'Greeting',
  bc: 'Banner color',
  pick: 'Pick roles',
  tp: 'Topic',
  sl: 'Slow mode',
  cat: 'Category',
  fo: 'Forum',
  an: 'Channel',
  lim: 'People limit',
  o: 'Order'
};
/* старые записи: снятие тайм-аута и удаление вебхука или стикера отличались только чертой в подробностях */
const LOGOLD = { timeout: 'untime', webhook: 'hkdel', sticker: 'skdel' };
/* одна строка журнала */
function svLogRow(x) {
  const old = x.x === '—' && LOGOLD[x.a],
    a = old || x.a,
    who = u => (/^hk:/.test(u) ? tr('Webhook') : u && u.length > 8 ? svU(u).name || '?' : u);
  let t = old ? '' : String(x.x || '');
  if (a === 'settings' || a === 'channel')
    t = [...new Set(t.split(', ').map(k => (Object.hasOwn(LOGN, k) ? tr(LOGN[k]) : k)))].join(', ');
  const at = new Date(+x.at || 0).toLocaleString(document.documentElement.lang || undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
  return `<div class="svlog" data-a="${esc(a)}"><b>${esc(who(x.by) || '?')}</b> ${esc(trf(LOGA[a] || a, { t: who(x.t) }))}${t ? `<small>${esc(t)}</small>` : ''}<em>${esc(at)}</em></div>`;
}
/* Журнал действий. Все шаги по порядку */
async function svLogOpen() {
  /* сначала без фильтра */
  LOGK = '';
  await svLogOpenMain();
  /* кнопки фильтра */
  svLogF();
}
/* основа: журнал действий */
async function svLogOpenMain() {
  SV.pane = 'log';
  svDraw();
  const P = $('svp'),
    s = SV.sid;
  P.hidden = false;
  P.dataset.th = '';
  P.innerHTML = `<div class="svn"><b>${esc(tr('Audit log'))}</b><button class="g" data-sva="px" aria-label="${esc(tr('Close'))}">${ico('x')}</button></div><div class="svml" id="svlogl"><div class="tgwait"><span class="spin"></span></div></div>`;
  try {
    const q = await svRef(s).collection('log').orderBy('at', 'desc').limit(80).get(),
      L = q.docs.map(d => d.data());
    await Promise.all(
      [...new Set(L.flatMap(x => [x.by, x.t]).filter(u => u && u.length > 8 && !/^hk:/.test(u)))].map(async u => {
        SV.us = SV.us || {};
        if (!SV.us[u]) SV.us[u] = (await userGet(u)) || {};
      })
    );
    $('svlogl').innerHTML = L.map(svLogRow).join('') || `<p class="hint chemp">${esc(tr('Nothing found'))}</p>`;
  } catch (e) {
    $('svlogl').innerHTML = `<p class="hint">${esc(tr('Not allowed.'))}</p>`;
  }
}

/* #события */
SV.ev = {};
SV.evn = libR('voxelify-evn', {});
/* события сервера */
function svOnEvents(s, was) {
  if (was || !SV.un[s]) return;
  SV.un[s].push(
    svRef(s)
      .collection('ev')
      .where('at', '>', Date.now() - 6 * 3600e3)
      .orderBy('at')
      .limit(20)
      .onSnapshot(
        q => {
          SV.ev[s] = q.docs.map(d => ({ id: d.id, ...d.data() }));
          if (SV.sid === s && SV.pane === 'ev') svEvDraw();
        },
        () => {}
      )
  );
}
function svEvOpen() {
  SV.pane = 'ev';
  svDraw();
  const P = $('svp');
  P.hidden = false;
  P.dataset.th = '';
  svEvDraw();
}
function svEvDraw() {
  const P = $('svp'),
    s = SV.sid,
    L = (SV.ev[s] || []).filter(e => e.at > Date.now() - 3 * 3600e3);
  if (SV.pane !== 'ev') return;
  P.innerHTML = `<div class="svn"><b>${esc(tr('Events'))}</b>${svCan('ch') ? `<button class="g" data-eva="new" aria-label="${esc(tr('New event'))}">${ico('plus')}</button>` : ''}<button class="g" data-sva="px" aria-label="${esc(tr('Close'))}">${ico('x')}</button></div><div class="svml">${
    L.map(e => {
      const go = Object.keys(e.go || {}),
        me = !!(e.go || {})[SV.uid],
        live = e.at <= Date.now();
      return `<div class="svev${live ? ' live' : ''}"><small>${esc(live ? tr('Going on now') : new Date(e.at).toLocaleString(cfg.lang, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</small><b>${esc(e.n)}</b>${e.ds ? `<p>${esc(e.ds)}</p>` : ''}<div class="rb"><button class="tg${me ? ' on' : ''}" data-evgo="${esc(e.id)}">${ico(me ? 'check' : 'plus')} ${esc(tr(me ? 'I’m going' : 'I’ll go'))}</button><span class="hint">${esc(trf('Going: {n}', { n: go.length }))}</span>${svCan('ch') ? `<button class="g" data-evx="${esc(e.id)}" aria-label="${esc(tr('Delete'))}">${ico('trash')}</button>` : ''}</div></div>`;
    }).join('') || `<p class="hint">${esc(tr('No events planned.'))}</p>`
  }</div>`;
}
$('svp').addEventListener(
  'click',
  async e => {
    const b = e.target.closest('[data-eva],[data-evgo],[data-evx]');
    if (!b) return;
    e.stopPropagation();
    const R = svRef(SV.sid).collection('ev');
    if (b.dataset.eva) {
      $('svq').querySelector('h2').textContent = tr('New event');
      const t = new Date(Date.now() + 864e5);
      t.setMinutes(0, 0, 0);
      const v = new Date(t - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
      $('svqb').innerHTML =
        `<label class="fld"><span>${esc(tr('Name'))}</span><input id="evn" class="num txt" maxlength="60" data-sug placeholder="${esc(tr('Listening to the new album'))}"></label><label class="fld"><span>${esc(tr('When'))}</span><input id="evt" type="datetime-local" class="num txt" value="${v}"></label><label class="fld"><span>${esc(tr('About'))}</span><textarea id="evd" class="num txt" rows="2" maxlength="300"></textarea></label><div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Cancel'))}</button><button id="evok">${esc(tr('Create'))}</button></div>`;
      showAnim($('svq'));
      $('evok').onclick = async () => {
        const n = $('evn').value.trim(),
          at = new Date($('evt').value).getTime();
        if (!n || !at || at < Date.now() - 6e4) {
          toast(tr('Pick a name and a time in the future'));
          return;
        }
        try {
          await R.add({ n: n.slice(0, 60), at, ds: $('evd').value.trim().slice(0, 300), by: SV.uid, go: { [SV.uid]: true } });
          svLog('event', '', n);
          vxHide('svq');
        } catch (x) {
          svErr(x);
        }
      };
    } else if (b.dataset.evgo) {
      const ev = (SV.ev[SV.sid] || []).find(x => x.id === b.dataset.evgo);
      if (!ev) return;
      const on = !(ev.go || {})[SV.uid];
      try {
        await R.doc(ev.id).update({ ['go.' + SV.uid]: on ? true : firebase.firestore.FieldValue.delete() });
      } catch (x) {
        svErr(x);
      }
    } else ask('Delete this event?', () => R.doc(b.dataset.evx).delete().catch(svErr));
  },
  true
);
/* напоминание за 15 минут для тех, кто идёт */
setInterval(() => {
  const now = Date.now();
  for (const s in SV.ev)
    for (const e of SV.ev[s] || []) {
      if (!(e.go || {})[SV.uid] || SV.evn[e.id]) continue;
      if (e.at - now < 15 * 6e4 && e.at - now > -30 * 6e4) {
        SV.evn[e.id] = 1;
        libW('voxelify-evn', SV.evn);
        const d = svD(s),
          t = trf('“{n}” starts soon on {s}', { n: e.n, s: d ? d.n : '' });
        eggGlow(t, new Date(e.at).toLocaleTimeString(cfg.lang, { hour: '2-digit', minute: '2-digit' }));
        if ('Notification' in window && Notification.permission === 'granted' && document.hidden)
          try {
            new Notification('Voxelify', { body: t, icon: 'icon-192.png' });
          } catch (x) {}
      }
    }
}, 30000);

/* #автомодерация: проверка перед отправкой; на тех, кто управляет сообщениями, не действует */
SV.flood = [];
function svAmod(o) {
  const d = svD(),
    am = (d && d.am) || {};
  if (!o.text || svCan('msg')) return '';
  const t = String(o.text).toLowerCase(),
    w = (am.w || []).find(x => x && t.includes(String(x).toLowerCase()));
  if (w) return tr('This message has a word that is not allowed on this server.');
  if (am.ln && /https?:\/\/|www\.|\.(ru|com|net|gg|io)\b/i.test(t)) {
    const m = svMe();
    if (!m || Date.now() - (+m.at || 0) < 864e5) return tr('New members can’t send links during their first day.');
  }
  if (am.fl !== false) {
    const now = Date.now();
    SV.flood = SV.flood.filter(x => now - x.at < 60000);
    if (SV.flood.filter(x => x.t === t).length >= 2) return tr('Slow down: the same message again.');
    SV.flood.push({ t, at: now });
  }
  return '';
}
/* автомодерация и журнал */
function svSetAutomod() {
  const B = $('svsb'),
    d = svD();
  if (!B || !d || $('ssam')) return;
  const am = d.am || {};
  const x = $('ssrl');
  (x ? x.closest('h4') || x : B.querySelector('.svtop')).insertAdjacentHTML('afterend', '');
  B.insertAdjacentHTML(
    'beforeend',
    `<div id="ssam"><h4>${esc(tr('Auto-moderation'))}</h4><textarea id="ssamw" class="num txt" rows="2" maxlength="1000" placeholder="${esc(tr('Forbidden words, separated by commas'))}">${esc((am.w || []).join(', '))}</textarea>${vxSw('ssamln', !!am.ln, 'No links from new members', 'During the first day on the server')}${vxSw('ssamfl', am.fl !== false, 'Stop repeating messages', 'The same message three times a minute')}<p class="hint">${esc(tr('Those who manage messages are not limited.'))}</p><h4>${esc(tr('Audit log'))}</h4><button class="tg" id="sslog">${ico('list')} ${esc(tr('Open the audit log'))}</button></div>`
  );
}
$('svsb').addEventListener(
  'change',
  e => {
    if (e.target.id !== 'ssamw') return;
    e.stopPropagation();
    const w = [
      ...new Set(
        e.target.value
          .split(/[,\n]/)
          .map(x => x.trim().toLowerCase())
          .filter(x => x.length > 1)
      )
    ].slice(0, 100);
    svUpd({ am: { ...(svD().am || {}), w } });
  },
  true
);
$('svsb').addEventListener(
  'click',
  e => {
    const b = e.target.closest('#ssamln,#ssamfl,#sslog');
    if (!b) return;
    e.stopPropagation();
    const am = { ...(svD().am || {}) };
    if (b.id === 'sslog') {
      vxHide('svs');
      svLogOpen();
      return;
    }
    if (b.id === 'ssamln') am.ln = !am.ln;
    else am.fl = am.fl === false;
    svUpd({ am });
  },
  true
);

/* #группы: маленький закрытый чат на 3–10 друзей, устроен как сервер с одним каналом */
/* Окно новой группы. Все шаги по порядку */
async function grMake() {
  /* значок пока не выбран */
  GRI.ic = '';
  GRI.e = '';
  await grMakeMain();
  /* выбор значка */
  grIcDraw();
}
/* основа: окно новой группы */
async function grMakeMain() {
  const fr = Object.entries(SOC.fr)
    .filter(([, f]) => f.st === 'ok')
    .map(([id]) => pairOther(id, myUid()));
  if (!fr.length) {
    toast(tr('Add friends first'));
    return;
  }
  const U = {};
  await Promise.all(fr.map(async u => (U[u] = (await userGet(u)) || {})));
  const pick = new Set();
  $('svq').querySelector('h2').textContent = tr('New group');
  $('svqb').innerHTML =
    `<div class="grtop"><span class="grbig" id="gricv"></span><input id="grn" class="num txt" maxlength="40" placeholder="${esc(tr('Group name'))}"></div><div class="gric" id="gricl"></div><h4 class="grh">${esc(tr('Friends'))}<small id="grcnt">0/14</small></h4><div class="grl">${fr.map(u => `<button class="adcr" data-gu="${esc(u)}" role="switch" aria-checked="false"><span>${avHtml({ name: U[u].name || U[u].handle, col: U[u].col, av: U[u].av }, 30)} <b>${esc(U[u].name || U[u].handle || '?')}</b></span><i class="adsw"></i></button>`).join('')}</div><div class="set-actions"><button class="cancel" data-vxx>${esc(tr('Cancel'))}</button><button id="grok">${esc(tr('Create'))}</button></div>`;
  showAnim($('svq'));
  $('svqb').onclick = async e => {
    const b = e.target.closest('[data-gu]');
    if (b) {
      const u = b.dataset.gu;
      pick.has(u) ? pick.delete(u) : pick.size < 14 ? pick.add(u) : toast(tr('Up to 15 people in a group'));
      if ($('grcnt')) $('grcnt').textContent = pick.size + '/14';
      b.setAttribute('aria-checked', pick.has(u));
      b.querySelector('.adsw').classList.toggle('on', pick.has(u));
      return;
    }
    if (e.target.closest('#grok')) {
      if (!pick.size) {
        toast(tr('Pick at least one friend'));
        return;
      }
      const n = (
        $('grn').value.trim() ||
        [...pick]
          .map(u => U[u].name)
          .concat(profName())
          .join(', ')
      ).slice(0, 40);
      vxHide('svq');
      await grCreate(n, [...pick], GRI.ic);
    }
  };
}
/* создать группу */
async function grCreate(n, friends, ic) {
  if (!myUid()) return;
  const s = svId(14),
    at = Date.now(),
    c = svId(6),
    d = {
      n,
      ic: ic || '',
      own: SV.uid || myUid(),
      at,
      g: true,
      ch: { [c]: { n: tr('chat'), t: 't', o: 1 } },
      roles: {},
      P: { adm: [], ch: [], kick: [], msg: [] },
      chp: {},
      cho: {}
    };
  try {
    svStart();
    const B = FB.db.batch();
    B.set(svRef(s), d);
    B.set(svRef(s).collection('mem').doc(myUid()), { r: [], at });
    await B.commit();
    SV.my = [...SV.my, s];
    await FB.db.collection('mysv').doc(myUid()).set({ l: SV.my });
    const code = svId(10);
    await FB.db.collection('svinv').doc(code).set({ sid: s, n, by: myUid(), at });
    const url = location.origin + location.pathname + '#sv=' + code,
      was = SOC.open;
    for (const u of friends) {
      SOC.open = pairId(myUid(), u);
      await msgSend({ text: trf('Join my group “{n}”: {url}', { n, url }) });
    }
    SOC.open = was;
    svOn(s);
    showAnim($('svd'));
    svPick(s);
    toast(tr('Group created'));
  } catch (e) {
    svErr(e);
  }
}
/* группа выглядит проще сервера */
function svDrawGroup() {
  const d = svD();
  $('svd').classList.toggle('grp', !!(d && d.g));
  if (d && d.g) {
    const h = $('svc').querySelector('.svn button');
    if (h) h.innerHTML = `${ico('users')} ${esc(d.n)} <small>⌄</small>`;
    /* один канал: в шапке чата имя группы, а не «чат» */
    const b = $('svh').querySelector(':scope > b'),
      i = b && b.previousElementSibling;
    if (b && svChs(SV.sid, 't').length === 1) {
      b.textContent = d.n;
      if (i && i.matches('.i,svg')) i.outerHTML = ico('users');
    }
  }
}

/* #плейлист сервера: треки из интернета, все могут добавлять и включать */
SV.pl = {};
const plSrc = t =>
  t
    ? t.auid
      ? AU + '/tracks/' + encodeURIComponent(t.auid) + '/stream?app_name=Voxelify'
      : /^https:\/\//.test(t.srcu || '')
        ? t.srcu
        : /^https:\/\//.test(t.stream || '') && !t.radio
          ? t.stream
          : ''
    : '';
async function svPlOpen() {
  SV.pane = 'pl';
  svDraw();
  const P = $('svp'),
    s = SV.sid;
  P.hidden = false;
  P.dataset.th = '';
  P.innerHTML = `<div class="svn"><b>${esc(tr('Server playlist'))}</b><button class="g" data-sva="px" aria-label="${esc(tr('Close'))}">${ico('x')}</button></div><div class="rb wrap svplb"><button class="tg on" data-plq="add">${ico('plus')} ${esc(tr('Add what plays now'))}</button><button class="tg" data-plq="play">${ico('play')} ${esc(tr('Play'))}</button>${SVV.ch && SVV.sid === s ? `<button class="tg" data-plq="room">${ico('users')} ${esc(tr('For everyone in voice'))}</button>` : ''}</div><div class="svml" id="svpll"><div class="tgwait"><span class="spin"></span></div></div>`;
  try {
    const q = await svRef(s).collection('pl').orderBy('at').limit(200).get();
    SV.pl[s] = q.docs.map(d => ({ id: d.id, ...d.data() }));
    svPlDraw();
  } catch (e) {
    $('svpll').innerHTML = `<p class="hint">${esc(tr('Not allowed.'))}</p>`;
  }
}
function svPlDraw() {
  const L = SV.pl[SV.sid] || [],
    B = $('svpll');
  if (!B) return;
  B.innerHTML =
    L.map(
      (t, i) =>
        `<div class="svplr"><button class="svplp" data-pli="${i}"><b>${esc(t.t)}</b><small>${esc((t.a || '') + ' · ' + (svU(t.by).name || ''))}</small></button>${t.by === SV.uid || svCan('msg') ? `<button class="g" data-plx="${esc(t.id)}" aria-label="${esc(tr('Remove'))}">${ico('x')}</button>` : ''}</div>`
    ).join('') || `<p class="hint">${esc(tr('Empty. Play an online track (Audius, Internet Archive) and add it here.'))}</p>`;
}
const plQueue = (L, i) => {
  queue = L.map(t => ({
    id: 'sp:' + t.id,
    name: t.t,
    artist: t.a || '',
    album: '',
    cover: null,
    stream: t.u,
    dur: 0,
    size: 0,
    ct: 0,
    remote: 1
  }));
  uq = [];
  play(i || 0);
};
$('svp').addEventListener(
  'click',
  async e => {
    const b = e.target.closest('[data-plq],[data-pli],[data-plx]');
    if (!b) return;
    e.stopPropagation();
    const s = SV.sid,
      L = SV.pl[s] || [];
    if (b.dataset.plq === 'add') {
      const t = queue[idx],
        u = plSrc(t);
      if (!t || !u) {
        toast(tr('Only online tracks can be shared. Your own files stay on your device.'));
        return;
      }
      if (L.some(x => x.u === u)) {
        toast(tr('Already in the playlist'));
        return;
      }
      try {
        await svRef(s)
          .collection('pl')
          .add({ t: String(t.name || '').slice(0, 100), a: String(t.artist || '').slice(0, 80), u, by: SV.uid, at: Date.now() });
        svPlOpen();
      } catch (x) {
        svErr(x);
      }
    } else if (b.dataset.plq === 'play') {
      if (L.length) plQueue(L, 0);
    } else if (b.dataset.plq === 'room') {
      if (!L.length) return;
      plQueue(L, 0);
      await svvMusic();
    } else if (b.dataset.pli) plQueue(L, +b.dataset.pli);
    else if (b.dataset.plx) {
      try {
        await svRef(s).collection('pl').doc(b.dataset.plx).delete();
        svPlOpen();
      } catch (x) {
        svErr(x);
      }
    }
  },
  true
);

/* #«Слушает…» с комнатой: нажатие подключает к музыке */
setInterval(() => {
  if (T && T.role === 'host' && T.code && LN.k && LN.r !== T.code) {
    LN.r = T.code;
    LN.k = '';
  }
  if (!T && LN.r) {
    LN.r = '';
    LN.k = '';
  }
}, 5000);
document.addEventListener(
  'click',
  e => {
    const sm = e.target.closest('small.ln,.lnplay,[data-lnr]');
    if (!sm) return;
    const row = e.target.closest('[data-svu]'),
      l = lnOf(row ? svU(row.dataset.svu) : pubD);
    if (!l) return;
    e.stopPropagation();
    e.preventDefault();
    if ('lnr' in sm.dataset) lnJoin(lnRoom(l));
    else lnPlay(l);
  },
  true
);
/* ================= #Приглашения друзей за награду, публичные серверы ================= */
/* #приглашения: в ссылке видно, кто позвал; три вошедших друга дают рамку */
{
  const m = location.hash.match(/^#ref=([A-Za-z0-9-]{10,64})$/);
  if (m) {
    try {
      if (!localStorage.getItem('voxelify-ref')) localStorage.setItem('voxelify-ref', m[1]);
    } catch (e) {}
    history.replaceState(null, '', location.pathname + location.search);
  }
}
FRAMES.ref = ['Friend magnet', 'ref'];
var REF = { n: +libR('voxelify-refn', 0), at: 0 };
const unlocked57 = unlocked;
unlocked = function (kind, k) {
  if (kind === 'frm' && k === 'ref') return isFounder() || REF.n >= 3 || giftHas(myGifts(), 'frm', 'ref');
  return unlocked57(kind, k);
};
const lockHint57 = lockHint;
lockHint = function (kind, k) {
  return kind === 'frm' && k === 'ref' ? trf('Invite 3 friends ({n}/3)', { n: Math.min(3, REF.n) }) : lockHint57(kind, k);
};
async function refSync() {
  const u = myUid();
  if (!u || !FB || !cbkCan()) return;
  try {
    const r = localStorage.getItem('voxelify-ref');
    if (r && r !== u && !localStorage.getItem('voxelify-refd:' + u)) {
      localStorage.setItem('voxelify-refd:' + u, '1');
      await FB.db
        .collection('refs')
        .doc(u)
        .set({ by: r, at: Date.now() })
        .catch(() => {});
    }
  } catch (e) {}
  if (Date.now() - REF.at < 600000) return;
  REF.at = Date.now();
  try {
    const q = await FB.db.collection('refs').where('by', '==', u).limit(50).get(),
      n = q.size;
    if (n > REF.n && n >= 3 && REF.n < 3)
      eggGlow(tr('Three friends came with your link!'), tr('The “Friend magnet” frame is yours.'));
    REF.n = n;
    libW('voxelify-refn', n);
  } catch (e) {}
}
setInterval(refSync, 60000);
setTimeout(refSync, 6000);
async function refShare() {
  const u = myUid();
  if (!u) {
    toast(tr('Sign in to invite friends'));
    return;
  }
  const url = location.origin + location.pathname + '#ref=' + u;
  $('svq').querySelector('h2').textContent = tr('Invite friends');
  $('svqb').innerHTML =
    `<p class="hint">${esc(trf('When 3 friends sign in with your link, you get the “Friend magnet” frame. Now: {n} of 3.', { n: Math.min(3, REF.n) }))}</p><input class="num txt" readonly value="${esc(url)}"><div class="set-actions">${navigator.share ? `<button class="cancel" id="refsh">${esc(tr('Share'))}</button>` : ''}<button id="refcp">${esc(tr('Copy link'))}</button></div>`;
  showAnim($('svq'));
  $('refcp').onclick = () =>
    navigator.clipboard
      ? navigator.clipboard
          .writeText(url)
          .then(() => toast(tr('Copied')))
          .catch(() => toast(url))
      : toast(url);
  const s = $('refsh');
  if (s) s.onclick = () => navigator.share({ title: 'Voxelify', text: tr('Music and friends without ads'), url }).catch(() => {});
}
$('hubsh').insertAdjacentHTML(
  'beforebegin',
  `<button id="hubref">${ico('userplus')}${esc(tr('Invite friends'))}<small>${esc(tr('A frame for 3 friends'))}</small></button>`
);
$('hubref').onclick = () => {
  hideAnim($('prof'));
  refShare();
};

/* #публичные серверы: описание, цвет и место в каталоге */
/* публикация в каталоге */
function svSetPublic() {
  const B = $('svsb'),
    d = svD();
  if (!B || !d || $('sspub') || !svOwn() || d.g) return;
  const ds = $('ssds');
  (ds || B.querySelector('.svtop')).insertAdjacentHTML(
    'afterend',
    `<div id="sspub">${svPubBox(d)}<label class="fld"><span>${esc(tr('Banner color'))}</span><input type="color" id="ssbc" value="${esc(/^#[0-9a-f]{6}$/i.test(d.bc || '') ? d.bc : '#8b5cf6')}"></label></div>`
  );
}
$('svsb').addEventListener(
  'click',
  e => {
    const b = e.target.closest('#sspubsw');
    if (!b) return;
    e.stopPropagation();
    const d = svD();
    if (!d.pub && !(d.ds || '').trim()) {
      toast(tr('Write a few words “About the server” first'));
      return;
    }
    svUpd({ pub: !d.pub });
  },
  true
);
$('svsb').addEventListener(
  'change',
  e => {
    if (e.target.id === 'ssbc') {
      e.stopPropagation();
      svUpd({ bc: e.target.value });
    }
  },
  true
);
vxDlg('svcat', 'Public servers', '', true);
/* каталог публичных серверов: поиск по имени, описанию и меткам; метки нажимаются; сначала самые большие */
async function svCatOpen() {
  showAnim($('svcat'));
  const B = $('svcatb');
  B.innerHTML = '<div class="tgwait"><span class="spin"></span></div>';
  try {
    if (!FB) await fbInit();
    const q = await FB.db.collection('sv').where('pub', '==', true).limit(200).get(),
      L = q.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(x => !x.g)
        .sort((a, b) => (+b.mc || 0) - (+a.mc || 0) || (b.at || 0) - (a.at || 0));
    const cnt = {};
    L.forEach(x => svTagsOf(x).forEach(t => (cnt[t] = (cnt[t] || 0) + 1)));
    const top = Object.keys(cnt)
      .sort((a, b) => cnt[b] - cnt[a])
      .slice(0, 14);
    B.innerHTML = `<input id="svcq" class="num txt" placeholder="${esc(tr('Search by name or tag'))}">${top.length ? `<div class="svctg">${top.map(t => `<button class="chip" data-svt="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : ''}<div class="svcg">${
      L.map(x => {
        const tg = svTagsOf(x);
        return `<div class="svcc" data-n="${esc((x.n + ' ' + (x.ds || '') + ' ' + tg.map(t => '#' + t).join(' ')).toLowerCase())}" style="--bc:${esc(/^#[0-9a-f]{6}$/i.test(x.bc || '') ? x.bc : '#8b5cf6')}"><div class="svcbn"></div><span class="svi">${svPic(x, 52)}</span><b>${esc(x.n)}</b>${+x.mc ? `<small class="svcm">${ico('users')} ${esc(trf('{n} members', { n: nfmt(+x.mc) }))}</small>` : ''}<p>${esc(x.ds || '')}</p>${tg.length ? `<div class="svctg">${tg.map(t => `<button class="chip" data-svt="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : ''}<button class="tgbig" data-svj="${esc(x.id)}">${esc(tr(SV.my.includes(x.id) ? 'Open' : 'Join'))}</button></div>`;
      }).join('') || `<p class="hint">${esc(tr('No public servers yet. Make yours public in its settings.'))}</p>`
    }</div>`;
  } catch (e) {
    B.innerHTML = `<p class="hint">${esc(tr('Couldn’t reach Google. Check the internet and try again.'))}</p>`;
  }
}
$('svcatb').addEventListener('input', e => {
  if (e.target.id !== 'svcq') return;
  const q = e.target.value.trim().toLowerCase();
  $('svcatb')
    .querySelectorAll('.svcc')
    .forEach(c => (c.hidden = !!q && !c.dataset.n.includes(q)));
});
$('svcatb').addEventListener('click', async e => {
  const b = e.target.closest('[data-svj]');
  if (!b) return;
  const s = b.dataset.svj,
    u = myUid();
  if (!u) {
    toast(tr('Sign in to use servers'));
    return;
  }
  if (SV.my.includes(s)) {
    vxHide('svcat');
    svOpen(s);
    return;
  }
  b.disabled = true;
  try {
    svStart();
    await svRef(s).collection('mem').doc(u).set({ r: [], at: Date.now() });
    SV.my = [...new Set([...SV.my, s])].slice(0, 50);
    await FB.db.collection('mysv').doc(u).set({ l: SV.my });
    svOn(s);
    vxHide('svcat');
    showAnim($('svd'));
    const t0 = Date.now(),
      w = setInterval(() => {
        if (svD(s) && SV.mem[s]) {
          clearInterval(w);
          svPick(s);
        } else if (Date.now() - t0 > 8000) clearInterval(w);
      }, 150);
  } catch (x) {
    b.disabled = false;
    toast(
      tr(
        x && x.code === 'permission-denied'
          ? 'You can’t join this server'
          : 'Couldn’t reach Google. Check the internet and try again.'
      )
    );
  }
});
/* описание сервера и кнопка каталога */
function svDrawAbout() {
  const c = $('svc'),
    e = c && c.querySelector('.svemp');
  if (e && !e.querySelector('[data-svcat]'))
    e.insertAdjacentHTML('beforeend', `<button class="tg" data-svcat="1">${ico('globe')} ${esc(tr('Public servers'))}</button>`);
  const d = svD();
  if (d && d.ds && c && !c.querySelector('.svdsc')) {
    const n = c.querySelector('.svn');
    if (n)
      n.insertAdjacentHTML(
        'afterend',
        `<p class="svdsc" style="--bc:${esc(/^#[0-9a-f]{6}$/i.test(d.bc || '') ? d.bc : '#8b5cf6')}">${esc(d.ds)}</p>`
      );
  }
}
$('svd').addEventListener(
  'click',
  e => {
    if (e.target.closest('[data-svcat]')) {
      e.stopPropagation();
      svCatOpen();
    }
  },
  true
);
/* ================= #Ещё медленные эффекты, язык музыки, предел своих файлов, треки из интернета ссылками ================= */
/* #язык трека: угадывается по буквам названия и исполнителя */
function trackLang(t) {
  if (!t) return '';
  const s = [t.name, t.artist, t.album].filter(Boolean).join(' ');
  if (!s) return '';
  if (/[぀-ヿ]/.test(s)) return 'ja';
  if (/[가-힯ᄀ-ᇿ]/.test(s)) return 'ko';
  if (/[一-鿿]/.test(s)) return 'zh';
  if (/[іїєґ]/i.test(s)) return 'uk';
  if (/[а-яё]/i.test(s)) return 'ru';
  if (/[؀-ۿ]/.test(s)) return 'ar';
  if (/[԰-֏]/.test(s)) return 'hy';
  if (/[Ⴀ-ჿ]/.test(s)) return 'ka';
  if (/[ऀ-ॿ]/.test(s)) return 'hi';
  if (/[฀-๿]/.test(s)) return 'th';
  if (/[Ͱ-Ͽ]/.test(s)) return 'el';
  if (/[ñ¿¡]/i.test(s)) return 'es';
  if (/[ãõ]/i.test(s)) return 'pt';
  if (/[çœàèùâêîôû]/i.test(s)) return 'fr';
  if (/[áíóú]/i.test(s)) return 'es';
  if (/[äöüß]/i.test(s)) return 'de';
  if (/[ąćęłńśźż]/i.test(s)) return 'pl';
  if (/[ğışİ]/.test(s)) return 'tr';
  if (/[a-z]/i.test(s)) return 'en';
  return '';
}
const langName = k => {
  try {
    return new Intl.DisplayNames([cfg.lang || 'en'], { type: 'language' }).of(k);
  } catch (e) {
    return k;
  }
};
$('ns').insertAdjacentHTML('afterend', '<small id="vlang" hidden></small>');
setInterval(() => {
  const t = queue[idx],
    k = t && !t.radio ? trackLang(t) : '',
    e = $('vlang');
  if (e._k === k) return;
  e._k = k;
  e.hidden = !k;
  if (k) {
    e.textContent = langName(k);
    e.title = tr('Language of the music');
  }
}, 1000);
/* языки вашей библиотеки: каждая песня считается один раз */
function langStats() {
  const c = {};
  let all = 0;
  for (const t of tracks) {
    if (!t || t.radio) continue;
    const k = trackLang(t);
    if (!k) continue;
    c[k] = (c[k] || 0) + 1;
    all++;
  }
  return { all, L: Object.entries(c).sort((a, b) => b[1] - a[1]) };
}
/* «Языки вашей музыки» в профиле. Рисуются один раз и только если треков с языком хотя бы три */
function profLangs() {
  if ($('plang')) return;
  const { all, L } = langStats();
  if (all < 3) return;
  const pc = n => Math.round((n / all) * 100);
  $('pview').insertAdjacentHTML(
    'beforeend',
    `<div id="plang"><h4>${esc(tr('Languages of your music'))}</h4>${L.slice(0, 5)
      .map(
        ([k, n], i) =>
          `<div class="plg${i ? '' : ' top'}"><span>${esc(langName(k))}</span><i style="--w:${pc(n)}%"></i><em>${pc(n)}%</em></div>`
      )
      .join('')}</div>`
  );
}
/* любимый язык раз в день уходит в профиль, чтобы команда видела, что нравится людям */
setInterval(() => {
  const a = accCur();
  if (!a || !a.google || !FB || !cbkCan()) return;
  const { all, L } = langStats();
  if (all < 10) return;
  const k = L[0][0],
    o = libR('voxelify-flp', {});
  if (o.k === k && Date.now() - (o.at || 0) < 864e5) return;
  libW('voxelify-flp', { k, at: Date.now() });
  FB.db
    .collection('users')
    .doc(a.google.uid)
    .update({ fl: k })
    .catch(() => {});
}, 60000);
const adcDraw58 = adcDraw;
adcDraw = function () {
  adcDraw58();
  if (ADC.uid || $('adcfl')) return;
  const c = {};
  for (const x of ADC.list) if (x.d && x.d.fl) c[x.d.fl] = (c[x.d.fl] || 0) + 1;
  const L = Object.entries(c)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  if (!L.length) return;
  const h = $('adcl').querySelector('.hint');
  if (h)
    h.insertAdjacentHTML(
      'afterend',
      `<p class="hint" id="adcfl">${esc(tr('Favorite languages'))}: ${L.map(([k, n]) => esc(langName(k)) + ' ' + n).join(' · ')}</p>`
    );
};

/* #свои файлы: без ограничений для всех */
const ownN = () => tracks.filter(t => !t.auid && !t.srcu && !t.ls).length,
  ownMax = () => Infinity;
const addFiles58 = addFiles;
addFiles = async function (fs, dest) {
  const L = [...(fs || [])],
    au = L.filter(f => isAud(f.type) || isAud(f.name) || VIDX.test(f.name || '')),
    free = ownMax() - ownN();
  if (au.length > free) {
    const keep = new Set(au.slice(0, Math.max(0, free)));
    const out = L.filter(f => !au.includes(f) || keep.has(f));
    ask(
      trf(
        'Without a subscription you can keep {n} of your own files. Online tracks from Audius and the Internet Archive are free and without a limit. Open the shop?',
        { n: ownMax() }
      ),
      () => shopOpen(),
      'Open the shop'
    );
    if (!out.length) return;
    return addFiles58(out, dest);
  }
  return addFiles58(L, dest);
};

/* #треки из интернета: хранится только ссылка, без файла */
const AUS = id => AU + '/tracks/' + encodeURIComponent(id) + '/stream?app_name=Voxelify';
const putRaw58 = putRaw;
putRaw = async function (meta, file) {
  const link = meta.auid ? AUS(meta.auid) : /^https:\/\//.test(meta.srcu || '') ? meta.srcu : '';
  if (link && !meta.keep) {
    meta.ls = link;
    if (file && !meta.size) meta.size = file.size;
    if (file && !meta.dur) {
      try {
        const d = await probeDur(file);
        if (d) meta.dur = d;
      } catch (e) {}
    }
    return putRaw58(meta, null);
  }
  return putRaw58(meta, file);
};
const play58 = play;
play = async function (i) {
  const t = queue[i];
  if (t && t.ls && !t.stream) {
    if (offline()) {
      toast(tr('This track plays from the Internet'));
      return;
    }
    t.stream = /\/tracks\/[^/]+\/stream/.test(t.ls) && t.auid ? AUS(t.auid) : t.ls;
    t._ls = 1;
  }
  const r = await play58(i);
  if (t && t._ls) $('savb').hidden = true;
  return r;
};
saveRemote = (f =>
  async function (t, fav) {
    if (!t || t.radio || !t.stream || !t.auid) return f(t, fav);
    const ex = tracks.find(x => x.auid === t.auid);
    if (ex) {
      if (fav && !favs.has(ex.id)) {
        favEnd(ex.id);
        draw();
      }
      toast(tr('Already in your library'));
      return ex.id;
    }
    const title = String(t.name || 'track').slice(0, 200),
      meta = { name: title, fn: title + '.mp3', size: 0, added: Date.now(), auid: t.auid };
    if (t.artist) meta.artist = t.artist;
    {
      const L = licInfo(t.license);
      if (L) meta.lic = { code: L.code, name: L.name, url: L.url, ok: L.ok, src: 'Audius' };
    }
    if (t.dur) meta.dur = t.dur;
    if (t.genre) meta.album = t.genre;
    if (t.art) {
      try {
        meta.cover = await toCover(await (await net(t.art, 15000)).blob());
      } catch (e) {}
    }
    const id = await putRaw(meta, null);
    if (fav) {
      favs.add(id);
      saveFav();
    }
    await refresh();
    toast(trf('Saved to library: {name}', { name: title }) + (fav ? ' ♥' : ''));
    return id;
  })(saveRemote);
